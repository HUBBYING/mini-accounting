/**
 * 咪来记账 - 本地存储封装
 * 统一处理序列化/反序列化，错误兜底
 */

/**
 * 同步写入
 * @param {string} key
 * @param {*} value
 */
function set(key, value) {
  try {
    wx.setStorageSync(key, JSON.stringify(value));
  } catch (err) {
    console.error(`[storage.set] ${key} failed:`, err);
    // 降级：直接存储原值
    try { wx.setStorageSync(key, value); } catch (e) {}
  }
}

/**
 * 同步读取
 * @param {string} key
 * @param {*} defaultValue
 * @returns {*}
 */
function get(key, defaultValue = null) {
  try {
    const raw = wx.getStorageSync(key);
    if (raw === '' || raw === undefined) return defaultValue;
    return JSON.parse(raw);
  } catch (err) {
    const raw = wx.getStorageSync(key);
    return raw !== '' && raw !== undefined ? raw : defaultValue;
  }
}

/**
 * 异步写入
 * @param {string} key
 * @param {*} value
 * @returns {Promise}
 */
function setAsync(key, value) {
  return new Promise((resolve) => {
    wx.setStorage({
      key,
      data: JSON.stringify(value),
      success: () => resolve(true),
      fail: (err) => {
        console.error(`[storage.setAsync] ${key} failed:`, err);
        resolve(false);
      }
    });
  });
}

/**
 * 异步读取
 * @param {string} key
 * @returns {Promise<*>}
 */
function getAsync(key) {
  return new Promise((resolve) => {
    wx.getStorage({
      key,
      success: (res) => {
        try {
          resolve(JSON.parse(res.data));
        } catch (e) {
          resolve(res.data);
        }
      },
      fail: () => resolve(null)
    });
  });
}

/**
 * 删除存储项
 * @param {string} key
 */
function remove(key) {
  try {
    wx.removeStorageSync(key);
  } catch (err) {
    console.error(`[storage.remove] ${key} failed:`, err);
  }
}

/**
 * 清除所有存储
 */
function clear() {
  try {
    wx.clearStorageSync();
  } catch (err) {
    console.error('[storage.clear] failed:', err);
  }
}

/**
 * 获取缓存的用户信息
 * @returns {object}
 */
function getUserInfo() {
  return get('userInfo', null);
}

/**
 * 缓存用户信息
 * @param {object} info
 */
function setUserInfo(info) {
  set('userInfo', info);
}

module.exports = {
  set, get, setAsync, getAsync,
  remove, clear,
  getUserInfo, setUserInfo
};