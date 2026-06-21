/**
 * 咪来记账 - accounting 云函数
 * 记账核心：AI解析 + 记录CRUD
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
    case 'parseRecord':
      return await parseRecord(event, openid);
    case 'createRecord':
      return await createRecord(event, openid);
    case 'updateRecord':
      return await updateRecord(event, openid);
    case 'deleteRecord':
      return await deleteRecord(event, openid);
    case 'getRecords':
      return await getRecords(event, openid);
    case 'recognizeVoice':
      return await recognizeVoice(event, openid);
    default:
      return { success: false, error: `未知操作: ${action}` };
  }
};

/**
 * AI解析记账文本
 */
async function parseRecord(event, openid) {
  const { text, inputHash } = event;

  if (!text) {
    return { success: false, error: '输入为空' };
  }

  // 1. 检查缓存
  if (inputHash) {
    const cacheResult = await db.collection('ai_cache')
      .where({ inputHash })
      .get();

    if (cacheResult.data.length > 0) {
      const cached = cacheResult.data[0];
      // 更新命中次数
      await db.collection('ai_cache').doc(cached._id).update({
        data: {
          hitCount: _.inc(1),
          lastHitAt: new Date()
        }
      });
      return {
        success: true,
        data: cached.parsed,
        source: 'cache'
      };
    }
  }

  // 2. 规则引擎解析（云端增强版）
  const parsed = parseByRules(text);

  // 3. 缓存结果
  if (parsed.amount && inputHash) {
    try {
      await db.collection('ai_cache').add({
        data: {
          inputHash,
          input: text,
          parsed,
          hitCount: 1,
          createdAt: new Date(),
          lastHitAt: new Date()
        }
      });
    } catch (e) {
      // 缓存写入失败不阻塞主流程
      console.log('Cache write failed:', e);
    }
  }

  return {
    success: true,
    data: parsed,
    source: 'rule'
  };
}

/**
 * 规则引擎解析（云端增强版）
 */
function parseByRules(text) {
  let category = '其他';
  let amount = null;
  let description = text.slice(0, 20);
  let date = null;
  let time = '';
  let note = '';
  let confidence = 0.3;

  // 提取金额
  const amountPatterns = [
    /(\d+\.?\d*)\s*元/,
    /(\d+\.?\d*)\s*块/,
    /￥(\d+\.?\d*)/,
    /¥(\d+\.?\d*)/,
    /(\d+\.?\d{1,2})\s*(?!月|日|点|:|时|分|秒|年)/
  ];
  for (const pat of amountPatterns) {
    const m = text.match(pat);
    if (m) {
      const v = parseFloat(m[1]);
      if (!isNaN(v) && v > 0 && v < 10000000) {
        amount = Math.round(v * 100) / 100;
        break;
      }
    }
  }
  if (amount) confidence = 0.5;

  // 分类匹配
  const rules = [
    { keys: ['饭','餐','外卖','菜','吃','烧烤','火锅','奶茶','咖啡','水果','零食','面包','蛋糕','早餐','午餐','晚餐','宵夜','食堂','小吃'], cat: '餐饮' },
    { keys: ['打车','滴滴','地铁','公交','加油','停车','高铁','机票','火车','单车','共享','骑行','顺风车','过路费'], cat: '交通' },
    { keys: ['买','购','淘宝','京东','拼多多','衣服','鞋','包','手机','电脑','电器','化妆品','护肤品','日用','超市'], cat: '购物' },
    { keys: ['电影','KTV','游戏','旅游','门票','演唱会','剧本杀','密室','桌游','温泉','按摩','SPA'], cat: '娱乐' },
    { keys: ['房租','水电','物业','网费','房贷','暖气','天然气','燃气'], cat: '住房' },
    { keys: ['药','医院','看病','挂号','体检','诊所','牙医','检查'], cat: '医疗' },
    { keys: ['书','课程','培训','考试','学费','网课','文具'], cat: '教育' },
    { keys: ['猫粮','猫砂','猫罐','猫','狗粮','宠物','驱虫','疫苗','猫条','逗猫棒','猫抓板'], cat: '宠物' }
  ];

  for (const rule of rules) {
    if (rule.keys.some(k => text.includes(k))) {
      category = rule.cat;
      confidence = Math.max(confidence, 0.7);
      break;
    }
  }

  // 提取日期
  const datePat = /(\d{4}-\d{2}-\d{2})/;
  const dateMatch = text.match(datePat);
  if (dateMatch) {
    date = dateMatch[1];
  } else if (text.includes('昨天')) {
    const d = new Date(); d.setDate(d.getDate() - 1);
    date = `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
  } else if (text.includes('前天')) {
    const d = new Date(); d.setDate(d.getDate() - 2);
    date = `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
  } else {
    const now = new Date();
    date = `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}-${String(now.getDate()).padStart(2,'0')}`;
  }

  // 提取时间
  const timePat = /(\d{1,2}:\d{2})/;
  const timeMatch = text.match(timePat);
  if (timeMatch) time = timeMatch[1];

  // 提取备注
  const noteIdx = text.indexOf('备注');
  if (noteIdx > -1) {
    note = text.slice(noteIdx + 2).trim().slice(0, 50);
  }

  if (amount) confidence = Math.max(confidence, 0.6);

  return { category, amount, description, note, date, time, confidence };
}

/**
 * 创建消费记录
 */
async function createRecord(event, openid) {
  const { amount, category, description, note, recordDate, recordTime, inputType } = event;

  if (!amount || !category) {
    return { success: false, error: '缺少金额或分类' };
  }

  try {
    // 先获取或创建用户
    const userResult = await db.collection('users').where({ _openid: openid }).get();
    let userId = '';
    if (userResult.data.length === 0) {
      const newUser = await db.collection('users').add({
        data: {
          _openid: openid,
          nickName: '咪来记账用户',
          avatarUrl: '',
          catLevel: 1,
          totalRecords: 0,
          consecutiveDays: 0,
          createdAt: new Date(),
          updatedAt: new Date(),
          settings: {
            monthlyBudget: 0,
            themeColor: 'warm-orange',
            voiceEnabled: true,
            reminderEnabled: false,
            reminderThreshold: 0.8,
            currencySymbol: '¥',
            firstDayOfMonth: 1
          }
        }
      });
      userId = newUser._id;
    } else {
      userId = userResult.data[0]._id;
    }

    // 创建记录
    const record = {
      _openid: openid,
      userId,
      amount: Math.round(Number(amount) * 100) / 100,
      category: category || '其他',
      description: description || '',
      note: note || '',
      recordDate: recordDate || new Date().toISOString().slice(0, 10),
      recordTime: recordTime || '',
      inputType: inputType || 'text',
      isDeleted: false,
      createdAt: new Date(),
      updatedAt: new Date()
    };

    const result = await db.collection('records').add({ data: record });

    // 更新用户统计
    await db.collection('users').doc(userId).update({
      data: {
        totalRecords: _.inc(1),
        updatedAt: new Date()
      }
    });

    // 更新预算
    if (userId) {
      const month = record.recordDate.slice(0, 7);
      const budgetResult = await db.collection('budgets')
        .where({ _openid: openid, month, category: 'total' })
        .get();

      if (budgetResult.data.length > 0) {
        await db.collection('budgets').doc(budgetResult.data[0]._id).update({
          data: {
            spent: _.inc(record.amount),
            isOverBudget: budgetResult.data[0].spent + record.amount > budgetResult.data[0].amount,
            updatedAt: new Date()
          }
        });
      }
    }

    return {
      success: true,
      id: result._id,
      message: getEncouragement(record.amount, record.category)
    };
  } catch (err) {
    console.error('createRecord error:', err);
    return { success: false, error: err.message };
  }
}

/**
 * 更新消费记录
 */
async function updateRecord(event, openid) {
  const { id, ...updates } = event;
  if (!id) return { success: false, error: '缺少记录ID' };

  try {
    // 获取原记录
    const original = await db.collection('records').doc(id).get();
    if (!original.data || original.data._openid !== openid) {
      return { success: false, error: '记录不存在或无权限' };
    }

    const allowedFields = ['amount', 'category', 'description', 'note', 'recordDate', 'recordTime'];
    const data = {};
    allowedFields.forEach(f => {
      if (updates[f] !== undefined) data[f] = updates[f];
    });
    data.updatedAt = new Date();

    await db.collection('records').doc(id).update({ data });

    // 调整预算
    if (updates.amount && updates.amount !== original.data.amount) {
      const diff = updates.amount - original.data.amount;
      const month = (updates.recordDate || original.data.recordDate).slice(0, 7);
      const budgetResult = await db.collection('budgets')
        .where({ _openid: openid, month, category: 'total' })
        .get();

      if (budgetResult.data.length > 0) {
        await db.collection('budgets').doc(budgetResult.data[0]._id).update({
          data: {
            spent: _.inc(diff),
            updatedAt: new Date()
          }
        });
      }
    }

    return { success: true };
  } catch (err) {
    console.error('updateRecord error:', err);
    return { success: false, error: err.message };
  }
}

/**
 * 删除消费记录（软删除）
 */
async function deleteRecord(event, openid) {
  const { id } = event;
  if (!id) return { success: false, error: '缺少记录ID' };

  try {
    const original = await db.collection('records').doc(id).get();
    if (!original.data || original.data._openid !== openid) {
      return { success: false, error: '记录不存在或无权限' };
    }

    await db.collection('records').doc(id).update({
      data: { isDeleted: true, updatedAt: new Date() }
    });

    // 更新统计
    const userResult = await db.collection('users').where({ _openid: openid }).get();
    if (userResult.data.length > 0) {
      await db.collection('users').doc(userResult.data[0]._id).update({
        data: { totalRecords: _.inc(-1), updatedAt: new Date() }
      });
    }

    // 调整预算
    const month = original.data.recordDate.slice(0, 7);
    const budgetResult = await db.collection('budgets')
      .where({ _openid: openid, month, category: 'total' })
      .get();

    if (budgetResult.data.length > 0) {
      await db.collection('budgets').doc(budgetResult.data[0]._id).update({
        data: { spent: _.inc(-original.data.amount), updatedAt: new Date() }
      });
    }

    return { success: true };
  } catch (err) {
    console.error('deleteRecord error:', err);
    return { success: false, error: err.message };
  }
}

/**
 * 查询消费记录
 */
async function getRecords(event, openid) {
  const {
    date,        // YYYY-MM-DD 单日查询
    startDate, endDate, // 日期范围
    category,
    page = 1,
    pageSize = 20,
    orderBy = 'createdAt',
    orderDir = 'desc'
  } = event;

  try {
    const conditions = { _openid: openid, isDeleted: false };

    if (date) {
      conditions.recordDate = date;
    } else if (startDate && endDate) {
      conditions.recordDate = _.gte(startDate).and(_.lte(endDate));
    }

    if (category && category !== '全部') {
      conditions.category = category;
    }

    const countResult = await db.collection('records').where(conditions).count();
    const total = countResult.total;

    const result = await db.collection('records')
      .where(conditions)
      .orderBy(orderBy, orderDir)
      .skip((page - 1) * pageSize)
      .limit(pageSize)
      .get();

    // 计算日总额
    const dayTotal = result.data.reduce((sum, r) => sum + r.amount, 0);

    return {
      success: true,
      data: result.data,
      dayTotal: Math.round(dayTotal * 100) / 100,
      total,
      page,
      pageSize,
      hasMore: page * pageSize < total
    };
  } catch (err) {
    console.error('getRecords error:', err);
    return { success: false, error: err.message, data: [] };
  }
}

/**
 * 获取随机鼓励语
 */
/**
 * 语音识别（云端方案）
 * 方案1：微信云开发 AI 开放能力
 * 方案2：第三方API（百度/讯飞）
 */
async function recognizeVoice(event, openid) {
  const { fileId } = event;
  if (!fileId) return { success: false, error: '语音文件ID为空' };

  try {
    // 方案1：尝试微信云开发语音识别
    // 注：需要在云开发控制台开通 AI 能力
    // 当前返回友好提示
    return {
      success: true,
      text: '',
      message: '语音识别需要安装微信同声传译插件。请在小程序后台添加插件：wx069ba97219f66d99',
      needPlugin: true,
      pluginAppId: 'wx069ba97219f66d99'
    };
  } catch (err) {
    console.error('recognizeVoice error:', err);
    return { success: false, error: err.message };
  }
}

function getEncouragement(amount, category) {
  const pool = [
    '喵~记账成功！今天也是精打细算的小猫咪呢！',
    '喵呜~已记下这笔消费，猫咪管家为您守护钱包！',
    '喵~收到！离财务自由的小鱼干又近了一步！',
    '喵嘿嘿~记好啦！坚持记账的您比猫咪还可爱！',
    '喵嗷~记账完成！猫咪觉得您今天的花销很合理呢~',
    '喵~已记录！理性消费才能买更多小鱼干哦~'
  ];
  return pool[Math.floor(Math.random() * pool.length)];
}