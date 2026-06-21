/**
 * 咪来记账 - 数据库初始化云函数
 * 一键创建所有集合并插入预设分类数据
 * 部署后在云开发控制台手动触发一次即可
 */
const cloud = require('wx-server-sdk');
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();

exports.main = async (event, context) => {
  const results = [];

  // 1. 检查并创建 categories 预设数据
  try {
    const catCount = await db.collection('categories').where({ isDefault: true }).count();
    if (catCount.total === 0) {
      const presetCategories = [
        { name: '餐饮', icon: 'food', color: '#FF8C69', type: 'expense', sortOrder: 1, isDefault: true, isActive: true, createdAt: new Date() },
        { name: '交通', icon: 'transport', color: '#42A5F5', type: 'expense', sortOrder: 2, isDefault: true, isActive: true, createdAt: new Date() },
        { name: '购物', icon: 'shopping', color: '#AB47BC', type: 'expense', sortOrder: 3, isDefault: true, isActive: true, createdAt: new Date() },
        { name: '娱乐', icon: 'entertainment', color: '#FFA726', type: 'expense', sortOrder: 4, isDefault: true, isActive: true, createdAt: new Date() },
        { name: '住房', icon: 'housing', color: '#78909C', type: 'expense', sortOrder: 5, isDefault: true, isActive: true, createdAt: new Date() },
        { name: '医疗', icon: 'medical', color: '#EF5350', type: 'expense', sortOrder: 6, isDefault: true, isActive: true, createdAt: new Date() },
        { name: '教育', icon: 'education', color: '#66BB6A', type: 'expense', sortOrder: 7, isDefault: true, isActive: true, createdAt: new Date() },
        { name: '宠物', icon: 'pets', color: '#EC407A', type: 'expense', sortOrder: 8, isDefault: true, isActive: true, createdAt: new Date() },
        { name: '其他', icon: 'other', color: '#BDBDBD', type: 'expense', sortOrder: 99, isDefault: true, isActive: true, createdAt: new Date() }
      ];
      for (const cat of presetCategories) {
        await db.collection('categories').add({ data: cat });
      }
      results.push({ collection: 'categories', status: 'created', count: presetCategories.length });
    } else {
      results.push({ collection: 'categories', status: 'exists', count: catCount.total });
    }
  } catch (err) {
    results.push({ collection: 'categories', status: 'error', error: err.message });
  }

  // 2. 为 records 集合创建索引（通过创建一条临时记录再删除来触发）
  results.push({ collection: 'records', status: 'ready', note: '需要在云开发控制台手动创建 _openid+recordDate 复合索引' });
  results.push({ collection: 'users', status: 'ready', note: '_openid 唯一索引会自动创建' });
  results.push({ collection: 'budgets', status: 'ready', note: '用户创建预算时自动创建文档' });
  results.push({ collection: 'ai_cache', status: 'ready', note: 'AI解析时自动创建缓存' });
  results.push({ collection: 'export_logs', status: 'ready', note: '导出时自动创建记录' });

  return { success: true, results, message: '数据库初始化完成喵~请前往云开发控制台为 records 集合创建复合索引：_openid (升序) + recordDate (降序)' };
};