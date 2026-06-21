Page({
  data: {
    monthlyBudget: 0, reminderEnabled: false, reminderThreshold: 80,
    themeColor: 'warm-orange', cacheSize: '0 KB'
  },
  onLoad() { this.loadSettings(); this.calcCacheSize(); },
  onShow() { this.loadSettings(); },
  loadSettings() {
    const userInfo = getApp().globalData.userInfo;
    if (userInfo && userInfo.settings) {
      const s = userInfo.settings;
      this.setData({
        monthlyBudget: s.monthlyBudget || 0,
        reminderEnabled: s.reminderEnabled || false,
        reminderThreshold: Math.round((s.reminderThreshold || 0.8) * 100),
        themeColor: s.themeColor || 'warm-orange'
      });
    }
  },
  onBudgetInput(e) { this.setData({ monthlyBudget: Number(e.detail.value) || 0 }); },
  async onBudgetSave() {
    try {
      await wx.cloud.callFunction({ name: 'userManager', data: { action: 'updateSettings', settings: { monthlyBudget: this.data.monthlyBudget } } });
      wx.showToast({ title: '预算已保存喵~', icon: 'success' });
    } catch (e) { wx.showToast({ title: '保存失败', icon: 'error' }); }
  },
  async onReminderToggle(e) {
    const val = e.detail.value;
    this.setData({ reminderEnabled: val });
    await this.saveSetting('reminderEnabled', val);
  },
  async onThresholdChange(e) {
    const val = e.detail.value;
    this.setData({ reminderThreshold: val });
    await this.saveSetting('reminderThreshold', val / 100);
  },
  async saveSetting(key, val) {
    try { await wx.cloud.callFunction({ name: 'userManager', data: { action: 'updateSettings', settings: { [key]: val } } }); }
    catch (e) { console.error('Save setting error:', e); }
  },
  onThemeChange(e) {
    const theme = e.currentTarget.dataset.theme;
    this.setData({ themeColor: theme });
    this.saveSetting('themeColor', theme);
    wx.showToast({ title: '主题已切换喵~', icon: 'success' });
  },
  calcCacheSize() {
    try {
      const res = wx.getStorageInfoSync();
      const kb = Math.round(res.currentSize);
      this.setData({ cacheSize: kb < 1024 ? `${kb} KB` : `${(kb/1024).toFixed(1)} MB` });
    } catch (e) {}
  },
  onExport() { wx.navigateTo({ url: '/pages/profile/index' }); },
  onImport() { wx.showModal({ title: '导入数据', content: '请将CSV文件上传到云存储后使用文件ID导入喵~', showCancel: false }); },
  onClearCache() {
    wx.showModal({
      title: '清除缓存', content: '确定要清除本地缓存吗？不会影响您的记账数据喵~', confirmColor: '#EF5350',
      success: (res) => {
        if (res.confirm) { wx.clearStorageSync(); this.calcCacheSize(); wx.showToast({ title: '缓存已清除喵~', icon: 'success' }); }
      }
    });
  }
});