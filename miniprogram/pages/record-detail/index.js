Page({
  data: { record: {} },
  onLoad(options) {
    const id = options.id;
    if (id) this.loadRecord(id);
  },
  async loadRecord(id) {
    try {
      const res = await wx.cloud.callFunction({ name: 'accounting', data: { action: 'getRecords', page: 1, pageSize: 1 } });
      if (res.result?.data) {
        const record = res.result.data.find(r => r._id === id);
        if (record) this.setData({ record });
      }
    } catch (e) { console.error(e); }
  },
  onEdit() {
    wx.showModal({ title: '编辑记录', content: '请在记账页面重新输入这笔消费喵~', showCancel: false });
  },
  onDelete() {
    wx.showModal({
      title: '喵~确认删除？', content: '删除后数据不可恢复哦！', confirmColor: '#EF5350',
      success: async (res) => {
        if (res.confirm) {
          try {
            await wx.cloud.callFunction({ name: 'accounting', data: { action: 'deleteRecord', id: this.data.record._id } });
            wx.showToast({ title: '删除成功喵~', icon: 'success' });
            setTimeout(() => wx.navigateBack(), 1500);
          } catch (e) { wx.showToast({ title: '删除失败', icon: 'error' }); }
        }
      }
    });
  }
});