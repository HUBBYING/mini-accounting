const format = require('../../utils/format');
const Theme = require('../../theme');
Page({
  data: {
    records: [], dayTotal: 0, categories: Theme.defaultCategories,
    selectedCategory: '全部', currentDate: '', isLoading: false,
    page: 1, hasMore: true, toastShow: false, toastMessage: '', toastType: ''
  },
  onLoad() { this.setData({ currentDate: format.formatDate(new Date()) }); this.loadRecords(); },
  onShow() { this.loadRecords(); },
  onPeriodChange(e) { this.setData({ currentDate: e.detail.startDate, page: 1, records: [] }); this.loadRecords(); },
  onFilterChange(e) { this.setData({ selectedCategory: e.currentTarget.dataset.cat, page: 1, records: [] }); this.loadRecords(); },
  onFilterAll() { this.setData({ selectedCategory: '全部', page: 1, records: [] }); this.loadRecords(); },
  async loadRecords() {
    this.setData({ isLoading: true });
    try {
      const res = await wx.cloud.callFunction({
        name: 'accounting',
        data: { action: 'getRecords', date: this.data.currentDate, category: this.data.selectedCategory === '全部' ? undefined : this.data.selectedCategory, page: this.data.page, pageSize: 20 }
      });
      if (res.result && res.result.success) {
        const newRecords = this.data.page === 1 ? res.result.data : [...this.data.records, ...res.result.data];
        this.setData({ records: newRecords, dayTotal: res.result.dayTotal || 0, hasMore: res.result.hasMore, isLoading: false });
      }
    } catch (e) { console.error(e); this.setData({ isLoading: false }); }
  },
  onLoadMore() { if (!this.data.hasMore || this.data.isLoading) return; this.setData({ page: this.data.page + 1 }, () => this.loadRecords()); },
  onRecordTap(e) {
    const record = e.detail.record;
    wx.navigateTo({ url: `/pages/record-detail/index?id=${record._id}` });
  }
});