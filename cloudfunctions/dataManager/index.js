/**
 * 咪来记账 - dataManager 云函数
 * 数据导出导入
 */

const cloud = require('wx-server-sdk');
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();
const _ = db.command;

exports.main = async (event, context) => {
  const { action } = event;
  const wxContext = cloud.getWXContext();
  const openid = wxContext.OPENID;

  switch (action) {
    case 'exportRecords':
      return await exportRecords(openid);
    case 'importRecords':
      return await importRecords(event, openid);
    case 'getExportHistory':
      return await getExportHistory(openid);
    default:
      return { success: false, error: `未知操作: ${action}` };
  }
};

/**
 * 导出消费记录为 CSV
 */
async function exportRecords(openid) {
  try {
    const records = await db.collection('records')
      .where({ _openid: openid, isDeleted: false })
      .orderBy('recordDate', 'desc')
      .limit(10000)
      .get();

    if (records.data.length === 0) {
      return { success: false, error: '没有可导出的记录喵~' };
    }

    // 生成 CSV 内容
    const headers = ['日期', '时间', '分类', '金额', '描述', '备注', '输入方式'];
    const csvRows = [headers.join(',')];

    records.data.forEach(r => {
      const row = [
        r.recordDate || '',
        r.recordTime || '',
        `"${r.category || ''}"`,
        r.amount || 0,
        `"${(r.description || '').replace(/"/g, '""')}"`,
        `"${(r.note || '').replace(/"/g, '""')}"`,
        r.inputType || 'text'
      ];
      csvRows.push(row.join(','));
    });

    const csvContent = csvRows.join('\n');
    const fileName = `咪来记账_导出_${new Date().toISOString().slice(0, 10)}.csv`;

    // 上传到云存储
    const uploadResult = await cloud.uploadFile({
      cloudPath: `exports/${openid}/${Date.now()}_${fileName}`,
      fileContent: Buffer.from(csvContent, 'utf-8')
    });

    // 记录导出历史
    await db.collection('export_logs').add({
      data: {
        _openid: openid,
        fileId: uploadResult.fileID,
        fileName,
        fileSize: csvContent.length,
        recordCount: records.data.length,
        format: 'csv',
        createdAt: new Date()
      }
    });

    return {
      success: true,
      fileId: uploadResult.fileID,
      fileName,
      recordCount: records.data.length,
      message: `喵~导出成功！共${records.data.length}条记录`
    };
  } catch (err) {
    console.error('exportRecords error:', err);
    return { success: false, error: err.message };
  }
}

/**
 * 导入消费记录
 */
async function importRecords(event, openid) {
  const { fileId } = event;

  if (!fileId) {
    return { success: false, error: '请选择要导入的文件' };
  }

  try {
    // 下载文件
    const downloadResult = await cloud.downloadFile({
      fileID: fileId
    });

    const content = downloadResult.fileContent.toString('utf-8');
    const lines = content.split('\n').filter(l => l.trim());

    if (lines.length < 2) {
      return { success: false, error: '文件格式不正确，没有找到数据喵~' };
    }

    // 解析 CSV
    const headers = lines[0].split(',');
    const dateIdx = headers.findIndex(h => h.trim() === '日期');
    const categoryIdx = headers.findIndex(h => h.trim() === '分类');
    const amountIdx = headers.findIndex(h => h.trim() === '金额');
    const descIdx = headers.findIndex(h => h.trim() === '描述');
    const noteIdx = headers.findIndex(h => h.trim() === '备注');

    if (dateIdx < 0 || amountIdx < 0 || categoryIdx < 0) {
      return { success: false, error: '文件缺少必要字段（日期/金额/分类）喵~' };
    }

    let imported = 0;
    let skipped = 0;

    for (let i = 1; i < lines.length; i++) {
      const cols = parseCSVLine(lines[i]);

      const recordDate = cols[dateIdx]?.trim();
      const category = cols[categoryIdx]?.trim()?.replace(/"/g, '');
      const amount = parseFloat(cols[amountIdx]?.trim());
      const description = cols[descIdx >= 0 ? descIdx : 3]?.trim()?.replace(/"/g, '') || '';
      const note = cols[noteIdx >= 0 ? noteIdx : 5]?.trim()?.replace(/"/g, '') || '';

      if (!recordDate || isNaN(amount) || !category) {
        skipped++;
        continue;
      }

      // 检查重复
      const dup = await db.collection('records')
        .where({
          _openid: openid,
          recordDate,
          category,
          amount: Math.round(amount * 100) / 100,
          description
        })
        .count();

      if (dup.total > 0) {
        skipped++;
        continue;
      }

      // 写入
      await db.collection('records').add({
        data: {
          _openid: openid,
          amount: Math.round(amount * 100) / 100,
          category,
          description,
          note,
          recordDate,
          recordTime: '',
          inputType: 'import',
          isDeleted: false,
          createdAt: new Date(),
          updatedAt: new Date()
        }
      });

      imported++;
    }

    // 更新用户总数
    if (imported > 0) {
      const userResult = await db.collection('users').where({ _openid: openid }).get();
      if (userResult.data.length > 0) {
        await db.collection('users').doc(userResult.data[0]._id).update({
          data: {
            totalRecords: _.inc(imported),
            updatedAt: new Date()
          }
        });
      }
    }

    return {
      success: true,
      imported,
      skipped,
      total: lines.length - 1,
      message: `喵~导入完成！成功${imported}条，跳过${skipped}条（重复或格式错误）`
    };
  } catch (err) {
    console.error('importRecords error:', err);
    return { success: false, error: err.message };
  }
}

/**
 * 获取导出历史
 */
async function getExportHistory(openid) {
  try {
    const result = await db.collection('export_logs')
      .where({ _openid: openid })
      .orderBy('createdAt', 'desc')
      .limit(20)
      .get();

    return { success: true, data: result.data };
  } catch (err) {
    console.error('getExportHistory error:', err);
    return { success: false, error: err.message };
  }
}

/**
 * 解析 CSV 行（处理引号内的逗号）
 */
function parseCSVLine(line) {
  const result = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const char = line[i];
    if (char === '"') {
      inQuotes = !inQuotes;
    } else if (char === ',' && !inQuotes) {
      result.push(current);
      current = '';
    } else {
      current += char;
    }
  }
  result.push(current);
  return result;
}