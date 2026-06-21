/**
 * 咪来记账 - 分类数据管理
 */

const Theme = require('../theme');

/**
 * 获取所有预设分类
 * @returns {Array}
 */
function getDefaultCategories() {
  return Theme.defaultCategories;
}

/**
 * 获取所有分类（预设 + 自定义）
 * 自定义分类优先从本地缓存读取（性能优化），同时可从数据库加载
 * @returns {Array}
 */
function getAllCategories() {
  const defaults = Theme.defaultCategories;
  // 从本地缓存读取自定义分类
  const storage = require('./storage');
  const customs = storage.get('customCategories', []);
  return [...defaults, ...customs];
}

/**
 * 按分类名称查找
 * @param {string} name
 * @returns {object|null}
 */
function getCategoryByName(name) {
  const all = getAllCategories();
  return all.find(c => c.name === name) || null;
}

/**
 * 获取分类颜色
 * @param {string} name
 * @returns {string}
 */
function getCategoryColor(name) {
  const cat = getCategoryByName(name);
  return cat ? cat.color : '#BDBDBD';
}

/**
 * 获取分类图标路径
 * @param {string} iconName
 * @returns {string}
 */
function getCategoryIconPath(iconName) {
  return `/images/categories/${iconName}.png`;
}

/**
 * 添加自定义分类
 * @param {string} name
 * @param {string} icon
 * @param {string} color
 */
function addCustomCategory(name, icon = 'other', color = '#BDBDBD') {
  const storage = require('./storage');
  const customs = storage.get('customCategories', []);
  // 检查是否已存在
  if (customs.find(c => c.name === name)) return false;
  customs.push({ name, icon, color, isCustom: true });
  storage.set('customCategories', customs);
  return true;
}

/**
 * 移除自定义分类
 * @param {string} name
 */
function removeCustomCategory(name) {
  const storage = require('./storage');
  const customs = storage.get('customCategories', []);
  const filtered = customs.filter(c => c.name !== name);
  storage.set('customCategories', filtered);
}

module.exports = {
  getDefaultCategories,
  getAllCategories,
  getCategoryByName,
  getCategoryColor,
  getCategoryIconPath,
  addCustomCategory,
  removeCustomCategory
};