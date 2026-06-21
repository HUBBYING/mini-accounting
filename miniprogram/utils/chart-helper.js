/**
 * 咪来记账 - 图表数据转换工具
 * 将消费记录转换为各种图表所需的数据格式
 */

const Theme = require('../theme');

/**
 * 转换为饼图数据
 * @param {Array} records - 消费记录数组
 * @returns {Array} [{name, value, color}]
 */
function toPieData(records) {
  if (!records || records.length === 0) return [];

  const categoryMap = {};
  records.forEach(r => {
    const cat = r.category || '其他';
    if (!categoryMap[cat]) {
      categoryMap[cat] = 0;
    }
    categoryMap[cat] += r.amount || 0;
  });

  return Object.entries(categoryMap)
    .map(([name, value]) => ({
      name,
      value: Math.round(value * 100) / 100,
      color: Theme.categoryColors[name] || '#BDBDBD'
    }))
    .sort((a, b) => b.value - a.value);
}

/**
 * 转换为柱状图数据
 * @param {Array} records - 消费记录
 * @param {string} period - day|week|month
 * @returns {object} {categories: [], values: [], average: number}
 */
function toBarData(records, period = 'week') {
  if (!records || records.length === 0) {
    return { categories: [], values: [], average: 0 };
  }

  const dateMap = {};
  records.forEach(r => {
    const key = getDateKey(r.recordDate, period);
    if (!dateMap[key]) {
      dateMap[key] = 0;
    }
    dateMap[key] += r.amount || 0;
  });

  const entries = Object.entries(dateMap).sort((a, b) => a[0].localeCompare(b[0]));
  const values = entries.map(e => Math.round(e[1] * 100) / 100);
  const average = values.length > 0
    ? Math.round((values.reduce((s, v) => s + v, 0) / values.length) * 100) / 100
    : 0;

  return {
    categories: entries.map(e => e[0]),
    values,
    average,
    total: Math.round(values.reduce((s, v) => s + v, 0) * 100) / 100
  };
}

/**
 * 转换为折线图数据
 * @param {Array} records
 * @param {string} period - day|week|month|year
 * @returns {object} {dates: [], values: [], trendLine: []}
 */
function toLineData(records, period = 'month') {
  if (!records || records.length === 0) {
    return { dates: [], values: [], trendLine: [] };
  }

  const dateMap = {};
  records.forEach(r => {
    const key = getDateKey(r.recordDate, period);
    if (!dateMap[key]) {
      dateMap[key] = 0;
    }
    dateMap[key] += r.amount || 0;
  });

  const entries = Object.entries(dateMap).sort((a, b) => a[0].localeCompare(b[0]));
  const dates = entries.map(e => e[0]);
  const values = entries.map(e => Math.round(e[1] * 100) / 100);

  // 简单移动平均趋势线 (3日移动平均)
  const trendLine = values.map((v, i) => {
    const start = Math.max(0, i - 1);
    const end = Math.min(values.length, i + 2);
    const slice = values.slice(start, end);
    return Math.round((slice.reduce((s, val) => s + val, 0) / slice.length) * 100) / 100;
  });

  return { dates, values, trendLine };
}

/**
 * 获取图表色板（猫咪主题）
 * @param {number} count - 需要的颜色数量
 * @returns {Array<string>}
 */
function getChartColors(count = 9) {
  const baseColors = [
    '#FF8C69', '#42A5F5', '#AB47BC', '#FFA726',
    '#78909C', '#EF5350', '#66BB6A', '#EC407A', '#BDBDBD'
  ];
  if (count <= baseColors.length) {
    return baseColors.slice(0, count);
  }
  // 超过9种颜色，循环使用并调整亮度
  const result = [...baseColors];
  for (let i = baseColors.length; i < count; i++) {
    const base = baseColors[i % baseColors.length];
    result.push(adjustBrightness(base, 1 + Math.floor(i / baseColors.length) * 0.2));
  }
  return result;
}

/**
 * 计算环比变化率
 * @param {number} current - 当前值
 * @param {number} previous - 上一周期值
 * @returns {{rate: number, direction: string}}
 */
function calcChangeRate(current, previous) {
  if (!previous || previous === 0) {
    return { rate: 0, direction: 'flat' };
  }
  const rate = Math.round(((current - previous) / previous) * 10000) / 100;
  return {
    rate,
    direction: rate > 0 ? 'up' : rate < 0 ? 'down' : 'flat'
  };
}

/**
 * 获取日期分组键值
 * @param {string} dateStr
 * @param {string} period
 * @returns {string}
 */
function getDateKey(dateStr, period) {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');

  switch (period) {
    case 'day':
      return `${month}-${day}`;
    case 'week': {
      // 获取周一日期作为本周键值
      const dayOfWeek = d.getDay() || 7;
      const monday = new Date(d);
      monday.setDate(d.getDate() - dayOfWeek + 1);
      return `${String(monday.getMonth() + 1).padStart(2, '0')}-${String(monday.getDate()).padStart(2, '0')}`;
    }
    case 'month':
      return `${year}-${month}`;
    case 'year':
      return `${year}`;
    default:
      return `${year}-${month}-${day}`;
  }
}

/**
 * 调整颜色亮度
 * @param {string} hex - 十六进制颜色
 * @param {number} factor - 亮度因子 (>1 变亮, <1 变暗)
 * @returns {string}
 */
function adjustBrightness(hex, factor) {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);

  const adjust = (c) => Math.min(255, Math.max(0, Math.round(c * factor)));

  return '#' +
    adjust(r).toString(16).padStart(2, '0') +
    adjust(g).toString(16).padStart(2, '0') +
    adjust(b).toString(16).padStart(2, '0');
}

module.exports = {
  toPieData,
  toBarData,
  toLineData,
  getChartColors,
  calcChangeRate,
  getDateKey
};