/**
 * 咪来记账 - AI 解析调用封装
 * 包含缓存查询、云函数调用、规则引擎降级
 */

const storage = require('./storage');

/**
 * 计算输入文本的简单哈希（用作缓存key）
 * @param {string} text
 * @returns {string} 16位十六进制哈希
 */
function hashInput(text) {
  let hash = 0;
  for (let i = 0; i < text.length; i++) {
    const char = text.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash; // Convert to 32bit integer
  }
  // 取绝对值并转16进制，不足16位则补0
  const hex = Math.abs(hash).toString(16).padStart(8, '0');
  return hex.slice(0, 16);
}

/**
 * 调用云函数进行 AI 解析
 * @param {string} text - 用户输入的消费描述
 * @returns {Promise<object>} 解析结果
 */
async function parseRecord(text) {
  if (!text || !text.trim()) {
    return { success: false, error: '输入为空', data: null };
  }

  // 首先尝试规则引擎进行快速本地解析
  const ruleResult = ruleEngineParse(text);
  if (ruleResult.confidence >= 0.8) {
    return { success: true, data: ruleResult, source: 'rule' };
  }

  // 调用云函数进行 AI 解析
  try {
    const result = await wx.cloud.callFunction({
      name: 'accounting',
      data: {
        action: 'parseRecord',
        text: text.trim(),
        inputHash: hashInput(text.trim())
      }
    });

    if (result.result && result.result.success) {
      return {
        success: true,
        data: result.result.data,
        source: 'ai'
      };
    }

    // AI 解析失败，降级到规则引擎
    if (ruleResult.amount) {
      return { success: true, data: ruleResult, source: 'rule' };
    }

    return {
      success: false,
      error: result.result?.error || '解析失败',
      data: ruleResult
    };
  } catch (err) {
    console.error('[ai.parseRecord] cloud function call failed:', err);
    // 网络错误，降级到规则引擎
    if (ruleResult.amount) {
      return { success: true, data: ruleResult, source: 'rule' };
    }
    return {
      success: false,
      error: '网络错误，请稍后重试喵~',
      data: ruleResult
    };
  }
}

/**
 * 规则引擎解析（本地降级方案）
 * @param {string} text
 * @returns {object}
 */
function ruleEngineParse(text) {
  const validator = require('./validator');
  const { amount } = validator.validateAmount(text);

  const result = {
    category: '其他',
    amount: amount,
    description: text.slice(0, 20),
    note: '',
    date: formatToday(),
    time: '',
    confidence: amount ? 0.7 : 0.3
  };

  if (!text) return result;

  // 分类匹配规则（按优先级）
  const rules = [
    { keys: ['饭', '餐', '外卖', '菜', '吃', '烧烤', '火锅', '奶茶', '咖啡', '水果', '零食', '面包', '蛋糕', '早餐', '午餐', '晚餐', '宵夜', '食堂', '小吃'], cat: '餐饮' },
    { keys: ['打车', '滴滴', '地铁', '公交', '加油', '停车', '高铁', '机票', '火车', '单车', '共享', '骑行', '顺风车', '过路费'], cat: '交通' },
    { keys: ['买', '购', '淘宝', '京东', '拼多多', '衣服', '鞋', '包', '手机', '电脑', '电器', '化妆品', '护肤品', '日用', '超市'], cat: '购物' },
    { keys: ['电影', 'KTV', '游戏', '旅游', '门票', '演唱会', '剧本杀', '密室', '桌游', '温泉', '按摩', 'SPA'], cat: '娱乐' },
    { keys: ['房租', '水电', '物业', '网费', '房贷', '暖气', '天然气', '燃气'], cat: '住房' },
    { keys: ['药', '医院', '看病', '挂号', '体检', '诊所', '牙医', '检查'], cat: '医疗' },
    { keys: ['书', '课程', '培训', '考试', '学费', '网课', '文具'], cat: '教育' },
    { keys: ['猫粮', '猫砂', '猫罐', '猫', '狗粮', '宠物', '驱虫', '疫苗', '猫条', '逗猫棒', '猫抓板'], cat: '宠物' }
  ];

  for (const rule of rules) {
    if (rule.keys.some(k => text.includes(k))) {
      result.category = rule.cat;
      result.confidence = Math.max(result.confidence, 0.75);
      break;
    }
  }

  // 日期提取
  const datePatterns = [
    /(\d{4}-\d{2}-\d{2})/,
    /(\d{1,2})月(\d{1,2})[日号]/,
    /昨天/, /前天/, /今天/
  ];
  for (const pattern of datePatterns) {
    const match = text.match(pattern);
    if (match) {
      if (match[0] === '昨天') {
        const d = new Date(); d.setDate(d.getDate() - 1);
        result.date = formatDateObj(d);
      } else if (match[0] === '前天') {
        const d = new Date(); d.setDate(d.getDate() - 2);
        result.date = formatDateObj(d);
      } else if (match[0] === '今天') {
        result.date = formatToday();
      } else if (match[1] && match[2]) {
        // 月日格式
        result.date = `${new Date().getFullYear()}-${match[1].padStart(2, '0')}-${match[2].padStart(2, '0')}`;
      } else {
        result.date = match[1] || result.date;
      }
      break;
    }
  }

  // 备注提取
  const noteIdx = text.indexOf('备注');
  if (noteIdx > -1) {
    result.note = text.slice(noteIdx + 2).trim().slice(0, 50);
  }

  return result;
}

function formatToday() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function formatDateObj(d) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

module.exports = {
  parseRecord,
  hashInput,
  ruleEngineParse
};