Component({
  properties: {
    budget: { type: Number, value: 0 },
    spent: { type: Number, value: 0 },
    showPaw: { type: Boolean, value: true }
  },
  data: {
    percent: 0, remaining: 0, dailyAvg: 0,
    pawLeft: 0, pawAnimating: false
  },
  observers: {
    'budget, spent': function(budget, spent) {
      if (!budget || budget <= 0) {
        this.setData({ percent: 0, remaining: 0, dailyAvg: 0, pawLeft: 0 });
        return;
      }
      const percent = Math.min(100, Math.round((spent / budget) * 100));
      const remaining = budget - spent;
      const now = new Date();
      const lastDay = new Date(now.getFullYear(), now.getMonth()+1, 0).getDate();
      const daysLeft = lastDay - now.getDate() + 1;
      const dailyAvg = daysLeft > 0 ? Math.round((remaining / daysLeft) * 100) / 100 : remaining;
      this.setData({ percent, remaining, dailyAvg, pawLeft: percent, pawAnimating: true });
      setTimeout(() => this.setData({ pawAnimating: false }), 600);
    }
  }
});