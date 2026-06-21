/**
 * 咪来记账 - 猫咪对话气泡组件
 * 支持文本消息和记账确认卡片
 */

const Theme = require('../../theme');

Component({
  properties: {
    // 气泡文本内容
    content: {
      type: String,
      value: ''
    },
    // 气泡类型：cat(猫咪/左) | user(用户/右)
    type: {
      type: String,
      value: 'cat'
    },
    // 解析后的记账数据（确认卡片使用）
    parsedData: {
      type: Object,
      value: null
    },
    // 状态：normal | parsing | confirming | confirmed | error | cancelled
    status: {
      type: String,
      value: 'normal'
    }
  },

  data: {
    categoryColor: '',
    categoryIcon: ''
  },

  observers: {
    'parsedData': function (data) {
      if (data && data.category) {
        this.setData({
          categoryColor: Theme.categoryColors[data.category] || '#BDBDBD',
          categoryIcon: this.getCategoryIcon(data.category)
        });
      }
    }
  },

  methods: {
    /**
     * 确认记账
     */
    onConfirm() {
      this.triggerEvent('confirm', this.properties.parsedData);
    },

    /**
     * 取消记账
     */
    onCancel() {
      this.triggerEvent('cancel', this.properties.parsedData);
    },

    /**
     * 编辑后确认
     */
    onEdit() {
      this.triggerEvent('edit', this.properties.parsedData);
    },

    /**
     * 根据分类名获取图标
     */
    getCategoryIcon(category) {
      const cat = Theme.defaultCategories.find(c => c.name === category);
      return cat ? cat.icon : 'other';
    }
  }
});