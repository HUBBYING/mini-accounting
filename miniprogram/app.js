/**
 * 咪来记账 - 应用入口
 * 猫咪主题记账微信小程序
 */

const storage = require('./utils/storage');
const Theme = require('./theme');

App({
  /**
   * 全局数据
   */
  globalData: {
    // 用户信息
    userInfo: null,
    isLoggedIn: false,
    openid: '',

    // 云环境
    envId: '',

    // 当前查看周期（统计/流水页共享）
    currentPeriod: {
      type: 'month',
      startDate: '',
      endDate: ''
    },

    // 分类缓存
    categories: Theme.defaultCategories,

    // 今日账目统计（快速展示）
    todayStats: {
      totalAmount: 0,
      recordCount: 0
    },

    // 猫咪寄语（每次启动随机选一条）
    dailyGreeting: ''
  },

  /**
   * 应用启动
   */
  onLaunch: function () {
    this.initCloud();
    this.checkLoginStatus();
    this.loadCategories();
    this.setDailyGreeting();
  },

  /**
   * 初始化云开发
   */
  initCloud: function () {
    if (!wx.cloud) {
      console.error('云开发不可用，请使用基础库 2.2.3 或以上');
      return;
    }
    wx.cloud.init({
      env: this.globalData.envId || '',
      traceUser: true
    });
  },

  /**
   * 检查登录状态
   */
  checkLoginStatus: function () {
    const cachedUser = storage.getUserInfo();
    if (cachedUser && cachedUser._id) {
      this.globalData.userInfo = cachedUser;
      this.globalData.isLoggedIn = true;
      this.globalData.openid = cachedUser._openid || '';

      // 刷新用户数据
      wx.cloud.callFunction({
        name: 'userManager',
        data: { action: 'login' }
      }).then(res => {
        if (res.result && res.result.success) {
          this.globalData.userInfo = res.result.data;
          this.globalData.isLoggedIn = true;
          storage.setUserInfo(res.result.data);
        }
      }).catch(err => {
        console.log('云端登录刷新失败，使用缓存:', err);
      });
    }
  },

  /**
   * 加载分类数据
   */
  loadCategories: function () {
    const custom = storage.get('customCategories', []);
    if (custom.length > 0) {
      this.globalData.categories = [
        ...Theme.defaultCategories,
        ...custom
      ];
    }
  },

  /**
   * 设置每日猫咪问候语
   */
  setDailyGreeting: function () {
    const greetings = [
      '喵~今天也要好好记账哦！',
      '新的一天，和猫咪一起管理钱包吧~',
      '喵呜~早起的猫咪有鱼吃，记账的猫咪有钱花！',
      '欢迎回来喵！继续坚持记账吧~',
      '喵嘿嘿~猫咪在这里等你一整天了！'
    ];
    const idx = new Date().getDate() % greetings.length;
    this.globalData.dailyGreeting = greetings[idx];
  },

  /**
   * 获取随机猫咪鼓励语
   */
  getEncouragement: function (amount, category) {
    const pool = Theme.encouragements;
    // 大额消费用提醒语气
    let filtered = pool;
    if (amount > 500) {
      filtered = pool.filter(e => e.includes('提醒') || e.includes('理性') || e.includes('习惯'));
    } else if (amount < 50) {
      filtered = pool.filter(e => e.includes('点赞') || e.includes('开心') || e.includes('骄傲'));
    }
    const idx = Math.floor(Math.random() * filtered.length);
    return filtered[idx] || pool[Math.floor(Math.random() * pool.length)];
  },

  /**
   * 计算用户猫咪等级
   */
  calcCatLevel: function (totalRecords) {
    const levels = Theme.catLevels;
    let currentLevel = levels[0];
    for (let i = levels.length - 1; i >= 0; i--) {
      if (totalRecords >= levels[i].minRecords) {
        currentLevel = levels[i];
        break;
      }
    }
    return currentLevel;
  },

  /**
   * 更新今日统计
   */
  updateTodayStats: function (amount, isAdd) {
    const stats = this.globalData.todayStats;
    if (isAdd) {
      stats.totalAmount += amount;
      stats.recordCount += 1;
    } else {
      stats.totalAmount -= amount;
      stats.recordCount = Math.max(0, stats.recordCount - 1);
    }
  }
});