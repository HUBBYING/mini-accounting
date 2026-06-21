/**
 * 咪来记账 - statistics 云函数
 * 统计聚合查询、图表数据、AI消费建议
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
    case 'getSummary':
      return await getSummary(event, openid);
    case 'getCategoryBreakdown':
      return await getCategoryBreakdown(event, openid);
    case 'getTrend':
      return await getTrend(event, openid);
    case 'getBudgetStatus':
      return await getBudgetStatus(event, openid);
    case 'getAIAdvice':
      return await getAIAdvice(event, openid);
    default:
      return { success: false, error: `未知操作: ${action}` };
  }
};

/**
 * 获取统计概览
 */
async function getSummary(event, openid) {
  const { startDate, endDate, period = 'month' } = event;

  try {
    const conditions = {
      _openid: openid,
      isDeleted: false,
      recordDate: _.gte(startDate).and(_.lte(endDate))
    };

    const records = await db.collection('records')
      .where(conditions)
      .field({ amount: true, recordDate: true, category: true })
      .get();

    const data = records.data;
    const totalAmount = Math.round(data.reduce((s, r) => s + r.amount, 0) * 100) / 100;
    const recordCount = data.length;
    const days = getDaysBetween(startDate, endDate) || 1;
    const avgDaily = Math.round((totalAmount / days) * 100) / 100;

    // 计算环比（前一周期）
    const prevStart = getPrevPeriodStart(startDate, endDate, period);
    const prevEnd = startDate;
    let prevTotal = 0;
    if (prevStart) {
      const prevRecords = await db.collection('records')
        .where({
          _openid: openid,
          isDeleted: false,
          recordDate: _.gte(prevStart).and(_.lt(startDate))
        })
        .field({ amount: true })
        .get();
      prevTotal = Math.round(prevRecords.data.reduce((s, r) => s + r.amount, 0) * 100) / 100;
    }

    const changeRate = prevTotal > 0
      ? Math.round(((totalAmount - prevTotal) / prevTotal) * 10000) / 100
      : 0;

    return {
      success: true,
      data: {
        totalAmount,
        recordCount,
        avgDaily,
        prevTotal,
        changeRate,
        startDate,
        endDate,
        period
      }
    };
  } catch (err) {
    console.error('getSummary error:', err);
    return { success: false, error: err.message };
  }
}

/**
 * 获取分类支出占比
 */
async function getCategoryBreakdown(event, openid) {
  const { startDate, endDate } = event;

  try {
    const result = await db.collection('records')
      .aggregate()
      .match({
        _openid: openid,
        isDeleted: false,
        recordDate: _.gte(startDate).and(_.lte(endDate))
      })
      .group({
        _id: '$category',
        total: $.sum('$amount'),
        count: $.sum(1)
      })
      .sort({ total: -1 })
      .end();

    const colors = {
      '餐饮': '#FF8C69', '交通': '#42A5F5', '购物': '#AB47BC',
      '娱乐': '#FFA726', '住房': '#78909C', '医疗': '#EF5350',
      '教育': '#66BB6A', '宠物': '#EC407A', '其他': '#BDBDBD'
    };

    const allTotal = result.list.reduce((s, r) => s + r.total, 0);
    const data = result.list.map(item => ({
      name: item._id,
      value: Math.round(item.total * 100) / 100,
      count: item.count,
      percentage: allTotal > 0 ? Math.round((item.total / allTotal) * 10000) / 100 : 0,
      color: colors[item._id] || '#BDBDBD'
    }));

    return { success: true, data, total: Math.round(allTotal * 100) / 100 };
  } catch (err) {
    console.error('getCategoryBreakdown error:', err);
    return { success: false, error: err.message };
  }
}

/**
 * 获取消费趋势
 */
async function getTrend(event, openid) {
  const { startDate, endDate, period = 'month' } = event;

  try {
    const records = await db.collection('records')
      .where({
        _openid: openid,
        isDeleted: false,
        recordDate: _.gte(startDate).and(_.lte(endDate))
      })
      .field({ amount: true, recordDate: true })
      .orderBy('recordDate', 'asc')
      .get();

    const dateMap = {};
    records.data.forEach(r => {
      const key = getDateKey(r.recordDate, period);
      if (!dateMap[key]) dateMap[key] = 0;
      dateMap[key] += r.amount;
    });

    const entries = Object.entries(dateMap).sort((a, b) => a[0].localeCompare(b[0]));
    const dates = entries.map(e => e[0]);
    const values = entries.map(e => Math.round(e[1] * 100) / 100);

    // 3点移动平均趋势线
    const trend = values.map((v, i) => {
      const start = Math.max(0, i - 1);
      const end = Math.min(values.length, i + 2);
      const slice = values.slice(start, end);
      return Math.round((slice.reduce((s, val) => s + val, 0) / slice.length) * 100) / 100;
    });

    const total = Math.round(values.reduce((s, v) => s + v, 0) * 100) / 100;
    const avg = values.length > 0
      ? Math.round((total / values.length) * 100) / 100
      : 0;

    return { success: true, data: { dates, values, trend, total, avg } };
  } catch (err) {
    console.error('getTrend error:', err);
    return { success: false, error: err.message };
  }
}

/**
 * 获取预算状态
 */
async function getBudgetStatus(event, openid) {
  const month = event.month || new Date().toISOString().slice(0, 7);

  try {
    const budget = await db.collection('budgets')
      .where({ _openid: openid, month, category: 'total' })
      .get();

    if (budget.data.length === 0) {
      return {
        success: true,
        data: {
          hasBudget: false,
          budget: 0,
          spent: 0,
          remaining: 0,
          percent: 0,
          isOverBudget: false,
          message: '喵~还没有设置月度预算哦，去设置页面设置一个吧！'
        }
      };
    }

    const b = budget.data[0];
    const percent = b.amount > 0 ? Math.round((b.spent / b.amount) * 100) : 0;
    const remaining = b.amount - b.spent;
    const daysLeft = getDaysRemainingInMonth(month);
    const dailyAvg = daysLeft > 0 ? Math.round((remaining / daysLeft) * 100) / 100 : remaining;

    let message = '';
    if (b.isOverBudget) {
      message = `喵呜！本月预算已超支${formatMoney(b.spent - b.amount)}，需要注意控制消费哦！`;
    } else if (percent >= 80) {
      message = `喵~预算已使用${percent}%，还剩${formatMoney(remaining)}，日均可用${formatMoney(dailyAvg)}~`;
    } else if (percent >= 50) {
      message = `喵~预算用了${percent}%，节奏不错，继续保持哦！`;
    } else {
      message = `喵~预算只用了${percent}%，您是个节俭的小猫咪呢！`;
    }

    return {
      success: true,
      data: {
        hasBudget: true,
        budget: b.amount,
        spent: b.spent,
        remaining,
        percent,
        isOverBudget: b.isOverBudget,
        dailyAvg,
        daysLeft,
        message
      }
    };
  } catch (err) {
    console.error('getBudgetStatus error:', err);
    return { success: false, error: err.message };
  }
}

/**
 * 获取AI消费建议
 */
async function getAIAdvice(event, openid) {
  const { startDate, endDate } = event;

  try {
    // 获取当前周期数据
    const current = await db.collection('records')
      .where({
        _openid: openid,
        isDeleted: false,
        recordDate: _.gte(startDate).and(_.lte(endDate))
      })
      .get();

    // 计算当前天数
    const days = getDaysBetween(startDate, endDate) || 1;

    // 获取上月同期数据
    const prevStart = getPrevPeriodStart(startDate, endDate, 'month');
    const prevRecords = prevStart ? await db.collection('records')
      .where({
        _openid: openid,
        isDeleted: false,
        recordDate: _.gte(prevStart).and(_.lt(startDate))
      })
      .get() : { data: [] };

    const advice = [];

    // 分类对比
    const currentByCat = {};
    current.data.forEach(r => {
      if (!currentByCat[r.category]) currentByCat[r.category] = 0;
      currentByCat[r.category] += r.amount;
    });

    const prevByCat = {};
    prevRecords.data.forEach(r => {
      if (!prevByCat[r.category]) prevByCat[r.category] = 0;
      prevByCat[r.category] += r.amount;
    });

    // 找最大变化
    let maxIncrease = { cat: '', rate: 0 };
    let maxDecrease = { cat: '', rate: 0 };

    Object.keys(currentByCat).forEach(cat => {
      const cur = currentByCat[cat];
      const prev = prevByCat[cat] || 0;
      if (prev > 0) {
        const rate = Math.round(((cur - prev) / prev) * 100);
        if (rate > maxIncrease.rate) maxIncrease = { cat, rate };
        if (rate < maxDecrease.rate) maxDecrease = { cat, rate };
      }
    });

    // 生成建议
    if (maxIncrease.rate > 20) {
      advice.push({
        type: 'warning',
        message: `喵~这个月"${maxIncrease.cat}"支出比上月多了${maxIncrease.rate}%呢！小猫咪提醒您注意控制~`,
        category: maxIncrease.cat
      });
    }

    if (maxDecrease.rate < -10) {
      advice.push({
        type: 'good',
        message: `喵~"${maxDecrease.cat}"支出比上月少了${Math.abs(maxDecrease.rate)}%，节省有道！猫咪给您点赞！`,
        category: maxDecrease.cat
      });
    }

    // 日均消费趋势
    const totalCurrent = current.data.reduce((s, r) => s + r.amount, 0);
    const totalPrev = prevRecords.data.reduce((s, r) => s + r.amount, 0);
    const prevDays = getDaysBetween(prevStart, startDate) || 1;
    const currentDaily = totalCurrent / days;
    const prevDaily = totalPrev / prevDays;

    if (currentDaily > prevDaily * 1.1) {
      advice.push({
        type: 'tip',
        message: `喵~近期日均消费${formatMoney(currentDaily)}，比上期多了${formatMoney(currentDaily - prevDaily)}，可以留意一下日常开支哦~`
      });
    }

    // 高频分类
    const sorted = Object.entries(currentByCat).sort((a, b) => b[1] - a[1]);
    if (sorted.length > 0 && sorted[0][1] > totalCurrent * 0.4) {
      advice.push({
        type: 'tip',
        message: `喵~您最大的支出是"${sorted[0][0]}"占了${Math.round((sorted[0][1]/totalCurrent)*100)}%，可以考虑是否有些消费可以优化~`
      });
    }

    // 如果没特别建议，给鼓励
    if (advice.length === 0) {
      advice.push({
        type: 'good',
        message: '喵~您这个月的消费很均衡，猫咪觉得您是个理财小能手！继续加油哦~'
      });
    }

    return { success: true, data: { advice, totalCurrent, totalPrev, days } };
  } catch (err) {
    console.error('getAIAdvice error:', err);
    return { success: false, error: err.message };
  }
}

// ===== 辅助函数 =====

function getDateKey(dateStr, period) {
  const d = new Date(dateStr);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');

  switch (period) {
    case 'day': return `${month}-${day}`;
    case 'week': {
      const dayOfWeek = d.getDay() || 7;
      const monday = new Date(d);
      monday.setDate(d.getDate() - dayOfWeek + 1);
      return `${String(monday.getMonth() + 1).padStart(2, '0')}-${String(monday.getDate()).padStart(2, '0')}`;
    }
    case 'month': return `${year}-${month}`;
    case 'year': return `${year}`;
    default: return `${year}-${month}-${day}`;
  }
}

function getDaysBetween(start, end) {
  const s = new Date(start);
  const e = new Date(end);
  return Math.ceil((e - s) / (1000 * 60 * 60 * 24)) + 1;
}

function getPrevPeriodStart(startDate, endDate, period) {
  const s = new Date(startDate);
  const e = new Date(endDate);
  const diff = e - s;
  const prevEnd = new Date(s.getTime() - 1000 * 60 * 60 * 24);
  const prevStart = new Date(prevEnd.getTime() - diff);
  return prevStart.toISOString().slice(0, 10);
}

function getDaysRemainingInMonth(month) {
  const [year, mon] = month.split('-').map(Number);
  const lastDay = new Date(year, mon, 0).getDate();
  const today = new Date();
  const currentDay = (today.getFullYear() === year && today.getMonth() + 1 === mon)
    ? today.getDate()
    : 1;
  return lastDay - currentDay + 1;
}

function formatMoney(amount) {
  return `¥${Math.abs(amount).toFixed(2)}`;
}