/**
 * 咪来记账 - 格式化工具
 */

/**
 * 金额格式化
 * @param {number} amount - 金额
 * @param {string} symbol - 货币符号，默认 ¥
 * @param {number} decimals - 小数位数，默认 2
 * @returns {string}
 */
function formatMoney(amount, symbol = '¥', decimals = 2) {
  if (amount == null || isNaN(amount)) return `${symbol}0.00`;
  const num = Number(amount);
  const sign = num < 0 ? '-' : '';
  return `${sign}${symbol}${Math.abs(num).toFixed(decimals)}`;
}

/**
 * 日期格式化
 * @param {Date|string|number} date - 日期
 * @param {string} pattern - 格式模板，默认 YYYY-MM-DD
 * @returns {string}
 */
function formatDate(date, pattern = 'YYYY-MM-DD') {
  if (!date) return '';
  const d = new Date(date);
  if (isNaN(d.getTime())) return '';

  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  const hour = String(d.getHours()).padStart(2, '0');
  const minute = String(d.getMinutes()).padStart(2, '0');
  const second = String(d.getSeconds()).padStart(2, '0');
  const weekDays = ['日', '一', '二', '三', '四', '五', '六'];
  const weekDay = weekDays[d.getDay()];

  return pattern
    .replace('YYYY', year)
    .replace('YY', String(year).slice(-2))
    .replace('MM', month)
    .replace('DD', day)
    .replace('HH', hour)
    .replace('mm', minute)
    .replace('ss', second)
    .replace('W', weekDay);
}

/**
 * 获取日期的星期
 * @param {Date|string} date
 * @returns {string} '周一','周二'等
 */
function getWeekDay(date) {
  const weekDays = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
  const d = new Date(date);
  return weekDays[d.getDay()];
}

/**
 * 计算相对时间
 * @param {Date|string} date
 * @returns {string}
 */
function formatRelativeTime(date) {
  if (!date) return '';
  const now = new Date();
  const target = new Date(date);
  const diff = now - target;
  const seconds = Math.floor(diff / 1000);
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);

  if (seconds < 60) return '刚刚';
  if (minutes < 60) return `${minutes}分钟前`;
  if (hours < 24) return `${hours}小时前`;
  if (days === 1) return '昨天';
  if (days === 2) return '前天';
  if (days < 7) return `${days}天前`;
  if (days < 30) return `${Math.floor(days / 7)}周前`;
  if (days < 365) return `${Math.floor(days / 30)}个月前`;
  return formatDate(date);
}

/**
 * 格式化周期标签
 * @param {string} period - day|week|month|year
 * @param {string} value - 周期值
 * @returns {string}
 */
function formatPeriod(period, value) {
  const today = formatDate(new Date());
  switch (period) {
    case 'day': return value === today ? '今天' : value;
    case 'week': return '本周';
    case 'month': return '本月';
    case 'year': return '本年';
    default: return value;
  }
}

/**
 * 文本截断
 * @param {string} text
 * @param {number} maxLen
 * @returns {string}
 */
function truncateText(text, maxLen = 20) {
  if (!text) return '';
  return text.length > maxLen ? text.slice(0, maxLen) + '...' : text;
}

/**
 * 计算百分比
 * @param {number} value
 * @param {number} total
 * @returns {string} 百分比字符串，如 '25.5%'
 */
function toPercent(value, total) {
  if (!total || total === 0) return '0%';
  const percent = (value / total) * 100;
  return percent >= 10 ? `${Math.round(percent)}%` : `${percent.toFixed(1)}%`;
}

/**
 * 格式化数字（加千分位）
 * @param {number} num
 * @returns {string}
 */
function formatNumber(num) {
  if (num == null || isNaN(num)) return '0';
  return Number(num).toLocaleString('zh-CN');
}

module.exports = {
  formatMoney,
  formatDate,
  getWeekDay,
  formatRelativeTime,
  formatPeriod,
  truncateText,
  toPercent,
  formatNumber
};