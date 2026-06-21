const Theme = require('../../theme');
const app = getApp();

Page({
  data: {
    userAvatar: '/images/common/default-avatar.png',
    userName: '咪来记账用户',
    isLoggedIn: false,
    catLevel: Theme.catLevels[0],
    totalRecords: 0,
    levelProgress: 0,
    needRecords: 10
  },
  onLoad() { this.loadUserData(); },
  onShow() { this.loadUserData(); },
  loadUserData() {
    const userInfo = app.globalData.userInfo;
    if (userInfo) {
      const catLevel = app.calcCatLevel(userInfo.totalRecords || 0);
      const nextLevelIdx = Math.min(catLevel.level, Theme.catLevels.length - 1);
      const nextLevel = nextLevelIdx < Theme.catLevels.length - 1 ? Theme.catLevels[nextLevelIdx + 1] : null;
      const needRecords = nextLevel ? nextLevel.minRecords - (userInfo.totalRecords || 0) : 0;
      const currentMin = catLevel.minRecords;
      const nextMin = nextLevel ? nextLevel.minRecords : currentMin + 100;
      const progress = nextMin > currentMin ? Math.min(100, Math.round(((userInfo.totalRecords - currentMin) / (nextMin - currentMin)) * 100)) : 100;
      this.setData({
        userAvatar: userInfo.avatarUrl || '/images/common/default-avatar.png',
        userName: userInfo.nickName || '咪来记账用户',
        isLoggedIn: true,
        catLevel,
        totalRecords: userInfo.totalRecords || 0,
        levelProgress: progress,
        needRecords
      });
    }
  },
  async onLogin() {
    wx.getUserProfile({
      desc: '用于设置您的猫咪昵称和头像',
      success: async (res) => {
        const userInfo = res.userInfo;
        this.setData({ userAvatar: userInfo.avatarUrl, userName: userInfo.nickName });
        try {
          const result = await wx.cloud.callFunction({ name: 'userManager', data: { action: 'login' } });
          if (result.result?.success) {
            app.globalData.userInfo = result.result.data;
            app.globalData.isLoggedIn = true;
            await wx.cloud.callFunction({ name: 'userManager', data: { action: 'updateProfile', nickName: userInfo.nickName, avatarUrl: userInfo.avatarUrl } });
            this.loadUserData();
          }
        } catch (e) { console.error('Login error:', e); }
      }
    });
  },
  onChooseAvatar() { /* 微信最新版本头像获取可在此扩展 */ },
  async onExport() {
    wx.showLoading({ title: '喵~导出中...' });
    try {
      const res = await wx.cloud.callFunction({ name: 'dataManager', data: { action: 'exportRecords' } });
      wx.hideLoading();
      if (res.result?.success) {
        wx.showModal({ title: '导出成功喵~', content: `已导出${res.result.recordCount}条记录，文件ID: ${res.result.fileId}`, confirmText: '知道了', showCancel: false });
      } else {
        wx.showToast({ title: res.result?.error || '导出失败', icon: 'error' });
      }
    } catch (e) { wx.hideLoading(); wx.showToast({ title: '导出失败', icon: 'error' }); }
  },
  onImport() {
    wx.showModal({ title: '导入数据', content: '请将之前导出的CSV文件通过云存储导入喵~\n\n功能开发中...', showCancel: false });
  },
  onAbout() {
    wx.showModal({
      title: '🐱 咪来记账',
      content: '一只可爱的猫咪记账助手\n记录每一笔喵生，让理财变得有趣！\n\n版本: 1.0.0\n主题: 猫咪暖心记账',
      showCancel: false,
      confirmText: '喵~知道了'
    });
  }
});