const Theme = require('../../theme');
Component({
  properties: {
    record: { type: Object, value: {} },
    showDate: { type: Boolean, value: true },
    editable: { type: Boolean, value: true }
  },
  data: { categoryColor: '', categoryIcon: '' },
  observers: {
    'record.category': function(cat) {
      if (cat) {
        this.setData({
          categoryColor: Theme.categoryColors[cat] || '#BDBDBD',
          categoryIcon: (Theme.defaultCategories.find(c => c.name === cat) || {}).icon || 'other'
        });
      }
    }
  },
  methods: {
    onTap() { if (this.properties.editable) this.triggerEvent('tap', { record: this.properties.record }); },
    onLongPress() { this.triggerEvent('longpress', { record: this.properties.record }); }
  }
});