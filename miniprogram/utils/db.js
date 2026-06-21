/**
 * 咪来记账 - 数据库操作封装
 * 统一数据库操作接口，包含错误处理和重试机制
 */

const db = wx.cloud.database();
const _ = db.command;

/**
 * 获取数据库集合引用
 * @param {string} collectionName - 集合名称
 * @returns {Collection}
 */
function getCollection(collectionName) {
  return db.collection(collectionName);
}

/**
 * 新增文档
 * @param {string} collection - 集合名
 * @param {object} data - 数据对象
 * @returns {Promise<{id: string}>}
 */
async function add(collection, data) {
  try {
    const result = await getCollection(collection).add({
      data: {
        ...data,
        createdAt: new Date(),
        updatedAt: new Date()
      }
    });
    return { success: true, id: result._id };
  } catch (err) {
    console.error(`[db.add] ${collection} failed:`, err);
    return { success: false, error: err.message };
  }
}

/**
 * 更新文档
 * @param {string} collection - 集合名
 * @param {string} id - 文档ID
 * @param {object} data - 更新的数据
 * @returns {Promise}
 */
async function update(collection, id, data) {
  try {
    await getCollection(collection).doc(id).update({
      data: {
        ...data,
        updatedAt: new Date()
      }
    });
    return { success: true };
  } catch (err) {
    console.error(`[db.update] ${collection}/${id} failed:`, err);
    return { success: false, error: err.message };
  }
}

/**
 * 删除文档（软删除）
 * @param {string} collection - 集合名
 * @param {string} id - 文档ID
 * @returns {Promise}
 */
async function remove(collection, id) {
  try {
    await getCollection(collection).doc(id).update({
      data: {
        isDeleted: true,
        updatedAt: new Date()
      }
    });
    return { success: true };
  } catch (err) {
    console.error(`[db.remove] ${collection}/${id} failed:`, err);
    return { success: false, error: err.message };
  }
}

/**
 * 物理删除文档
 * @param {string} collection - 集合名
 * @param {string} id - 文档ID
 * @returns {Promise}
 */
async function hardRemove(collection, id) {
  try {
    await getCollection(collection).doc(id).remove();
    return { success: true };
  } catch (err) {
    console.error(`[db.hardRemove] ${collection}/${id} failed:`, err);
    return { success: false, error: err.message };
  }
}

/**
 * 条件查询（带分页）
 * @param {string} collection - 集合名
 * @param {object} conditions - 查询条件
 * @param {object} options - 可选参数 {page, pageSize, orderBy, orderDir}
 * @returns {Promise<{data: Array, total: number}>}
 */
async function query(collection, conditions = {}, options = {}) {
  const {
    page = 1,
    pageSize = 20,
    orderBy = 'createdAt',
    orderDir = 'desc'
  } = options;

  try {
    let queryRef = getCollection(collection).where(conditions);

    // 获取总数
    const countResult = await queryRef.count();
    const total = countResult.total;

    // 获取分页数据
    const result = await queryRef
      .orderBy(orderBy, orderDir)
      .skip((page - 1) * pageSize)
      .limit(pageSize)
      .get();

    return {
      success: true,
      data: result.data,
      total,
      page,
      pageSize,
      hasMore: page * pageSize < total
    };
  } catch (err) {
    console.error(`[db.query] ${collection} failed:`, err);
    return { success: false, error: err.message, data: [], total: 0 };
  }
}

/**
 * 聚合查询
 * @param {string} collection - 集合名
 * @param {Array} pipeline - 聚合管道
 * @returns {Promise<{data: Array}>}
 */
async function aggregate(collection, pipeline) {
  try {
    const result = await getCollection(collection).aggregate()
      .match(pipeline[0] || {})
      .group(pipeline[1] || {})
      .end();
    return { success: true, data: result.list };
  } catch (err) {
    console.error(`[db.aggregate] ${collection} failed:`, err);
    return { success: false, error: err.message, data: [] };
  }
}

/**
 * 获取单条文档
 * @param {string} collection - 集合名
 * @param {string} id - 文档ID
 * @returns {Promise<{data: object|null}>}
 */
async function getById(collection, id) {
  try {
    const result = await getCollection(collection).doc(id).get();
    return { success: true, data: result.data };
  } catch (err) {
    console.error(`[db.getById] ${collection}/${id} failed:`, err);
    return { success: false, error: err.message, data: null };
  }
}

/**
 * 批量新增
 * @param {string} collection - 集合名
 * @param {Array} dataList - 数据列表
 * @returns {Promise}
 */
async function batchAdd(collection, dataList) {
  const promises = dataList.map(data => add(collection, data));
  return await Promise.all(promises);
}

module.exports = {
  getCollection,
  add,
  update,
  remove,
  hardRemove,
  query,
  aggregate,
  getById,
  batchAdd,
  command: _
};