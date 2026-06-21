const format = require('../../utils/format');
Component({
  properties: {
    defaultPeriod: { type: String, value: 'month' }
  },
  data: {
    currentPeriod: 'month',
    periodLabel: '',
    startDate: '',
    endDate: ''
  },
  lifetimes: {
    attached() {
      this.setPeriod(this.properties.defaultPeriod);
    }
  },
  methods: {
    onSelectPeriod(e) {
      const period = e.currentTarget.dataset.period;
      this.setPeriod(period);
    },
    setPeriod(period) {
      const now = new Date();
      let startDate, endDate, label;
      switch (period) {
        case 'day':
          startDate = endDate = format.formatDate(now);
          label = `📅 ${startDate}`;
          break;
        case 'week': {
          const day = now.getDay() || 7;
          const mon = new Date(now); mon.setDate(now.getDate() - day + 1);
          const sun = new Date(mon); sun.setDate(mon.getDate() + 6);
          startDate = format.formatDate(mon); endDate = format.formatDate(sun);
          label = `🗓 ${startDate} ~ ${endDate}`;
          break;
        }
        case 'month':
          startDate = `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}-01`;
          endDate = format.formatDate(now);
          label = `📊 ${now.getFullYear()}年${now.getMonth()+1}月`;
          break;
        case 'year':
          startDate = `${now.getFullYear()}-01-01`; endDate = format.formatDate(now);
          label = `📈 ${now.getFullYear()}年`;
          break;
      }
      this.setData({ currentPeriod: period, periodLabel: label, startDate, endDate });
      this.triggerEvent('change', { period, startDate, endDate });
    }
  }
});