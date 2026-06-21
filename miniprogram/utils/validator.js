/**
 * 咪来记账 - 输入校验工具
 */

/**
 * 校验并提取金额
 * @param {string} text - 输入文本
 * @returns {{amount: number|null, raw: string}}
 */
function validateAmount(text) {
  if (!text) return { amount: null, raw: '' };
  // 匹配金额：数字 + 可选的小数点 + 可选的单位（元/块）
  const patterns = [
    /(\d+\.?\d*)\s*元/,
    /(\d+\.?\d*)\s*块/,
    /￥(\d+\.?\d*)/,
    /¥(\d+\.?\d*)/,
    /(\d+\.?\d{1,2})\s*(?!月|日|点|:|时|分|秒|年)/
  ];
  for (const pattern of patterns) {
    const match = text.match(pattern);
    if (match) {
      const amount = parseFloat(match[1]);
      if (!isNaN(amount) && amount > 0 && amount < 10000000) {
        return { amount: Math.round(amount * 100) / 100, raw: match[0] };
      }
    }
  }
  return { amount: null, raw: '' };
}

/**
 * 校验手机号
 * @param {string} phone
 * @returns {boolean}
 */
function validatePhone(phone) {
  return /^1[3-9]\d{9}$/.test(phone);
}

/**
 * 校验日期格式
 * @param {string} dateStr - YYYY-MM-DD
 * @returns {boolean}
 */
function validateDate(dateStr) {
  if (!dateStr) return false;
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return false;
  const parts = dateStr.split('-');
  if (parts.length !== 3) return false;
  const [year, month, day] = parts.map(Number);
  return year >= 2000 && year <= 2100 &&
         month >= 1 && month <= 12 &&
         day >= 1 && day <= 31 &&
         d.getFullYear() === year &&
         d.getMonth() + 1 === month &&
         d.getDate() === day;
}

/**
 * 输入清理（防注入）
 * @param {string} text
 * @returns {string}
 */
function sanitizeInput(text) {
  if (!text) return '';
  return text
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#x27;')
    .replace(/\$/g, '')
    .trim();
}

module.exports = {
  validateAmount,
  validatePhone,
  validateDate,
  sanitizeInput
};