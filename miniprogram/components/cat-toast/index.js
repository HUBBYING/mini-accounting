Component({
  properties: {
    show: { type: Boolean, value: false },
    message: { type: String, value: '' },
    type: { type: String, value: 'success' },
    duration: { type: Number, value: 2500 }
  },
  observers: {
    'show': function(val) {
      if (val) {
        setTimeout(() => {
          this.triggerEvent('close');
        }, this.properties.duration);
      }
    }
  }
});