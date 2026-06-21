Component({
  properties: {
    data: { type: Object, value: { categories: [], values: [], average: 0 } },
    title: { type: String, value: '' }, height: { type: Number, value: 360 }
  },
  observers: {
    'data.values': function(vals) {
      if (vals && vals.length > 0) this.drawBar();
    }
  },
  methods: {
    drawBar() {
      const { categories, values, average } = this.properties.data;
      const query = this.createSelectorQuery();
      query.select('#barCanvas').fields({ node: true, size: true }).exec((res) => {
        if (!res[0] || !res[0].node) return;
        const canvas = res[0].node;
        const ctx = canvas.getContext('2d');
        const dpr = wx.getSystemInfoSync().pixelRatio;
        const W = Math.max(320, categories.length * 60);
        const H = 280;
        canvas.width = W * dpr; canvas.height = H * dpr; ctx.scale(dpr, dpr);
        ctx.clearRect(0, 0, W, H);
        const pad = { top: 20, right: 20, bottom: 40, left: 50 };
        const cW = W - pad.left - pad.right, cH = H - pad.top - pad.bottom;
        const maxVal = Math.max(...values, average || 0) * 1.15 || 1;
        // 网格线
        ctx.strokeStyle = '#F0E0D6'; ctx.lineWidth = 1;
        for (let i = 0; i <= 4; i++) {
          const y = pad.top + cH * (i / 4);
          ctx.beginPath(); ctx.moveTo(pad.left, y); ctx.lineTo(W - pad.right, y); ctx.stroke();
          ctx.fillStyle = '#BCAAA4'; ctx.font = '10px sans-serif'; ctx.textAlign = 'right';
          ctx.fillText('¥' + Math.round(maxVal * (1 - i/4)), pad.left - 4, y + 4);
        }
        // 柱状图
        const barW = Math.min(36, cW / values.length * 0.6);
        const gap = cW / values.length;
        values.forEach((v, i) => {
          const x = pad.left + gap * i + (gap - barW) / 2;
          const barH = (v / maxVal) * cH;
          const y = pad.top + cH - barH;
          ctx.fillStyle = '#FF8C69';
          ctx.beginPath(); ctx.roundRect(x, y, barW, barH, [4, 4, 0, 0]); ctx.fill();
          // 标签
          ctx.fillStyle = '#8D6E63'; ctx.font = '10px sans-serif'; ctx.textAlign = 'center';
          ctx.fillText(v, x + barW/2, y - 4);
          if (i < categories.length) {
            ctx.fillText(categories[i], x + barW/2, H - pad.bottom + 16);
          }
        });
        // 平均线
        if (average) {
          const avgY = pad.top + cH * (1 - average / maxVal);
          ctx.strokeStyle = '#EF5350'; ctx.lineWidth = 1.5; ctx.setLineDash([6, 4]);
          ctx.beginPath(); ctx.moveTo(pad.left, avgY); ctx.lineTo(W - pad.right, avgY); ctx.stroke();
          ctx.setLineDash([]);
          ctx.fillStyle = '#EF5350'; ctx.font = '10px sans-serif'; ctx.textAlign = 'left';
          ctx.fillText('日均¥'+average, W - pad.right - 60, avgY - 4);
        }
      });
    }
  }
});