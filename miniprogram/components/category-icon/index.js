const Theme = require('../../theme');
Component({
  properties: {
    category: { type: String, value: '' },
    size: { type: String, value: 'md' },
    showLabel: { type: Boolean, value: false }
  },
  data: { iconName: '', label: '' },
  observers: {
    'category': function(val) {
      const cat = Theme.defaultCategories.find(c => c.name === val);
      this.setData({ iconName: cat ? cat.icon : 'other', label: val || '其他' });
    }
  }
});