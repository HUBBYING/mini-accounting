Component({
  properties: {
    data: { type: Object, value: { dates: [], values: [], trendLine: [] } },
    title: { type: String, value: '' }, height: { type: Number, value: 360 }
  },
  observers: {
    'data.values': function(vals) { if (vals && vals.length > 0) this.drawLine(); }
  },
  methods: {
    drawLine() {
      const { dates, values, trendLine } = this.properties.data;
      const query = this.createSelectorQuery();
      query.select('#lineCanvas').fields({ node: true, size: true }).exec((res) => {
        if (!res[0] || !res[0].node) return;
        const canvas = res[0].node;
        const ctx = canvas.getContext('2d');
        const dpr = wx.getSystemInfoSync().pixelRatio;
        const W = Math.max(320, dates.length * 50);
        const H = 260;
        canvas.width = W * dpr; canvas.height = H * dpr; ctx.scale(dpr, dpr);
        ctx.clearRect(0, 0, W, H);
        const pad = { top: 20, right: 20, bottom: 40, left: 50 };
        const cW = W - pad.left - pad.right, cH = H - pad.top - pad.bottom;
        const maxVal = Math.max(...values, ...trendLine) * 1.2 || 100;
        // 网格线
        ctx.strokeStyle = '#F0E0D6'; ctx.lineWidth = 1;
        for (let i = 0; i <= 4; i++) {
          const y = pad.top + cH * (i / 4);
          ctx.beginPath(); ctx.moveTo(pad.left, y); ctx.lineTo(W - pad.right, y); ctx.stroke();
          ctx.fillStyle = '#BCAAA4'; ctx.font = '10px sans-serif'; ctx.textAlign = 'right';
          ctx.fillText('¥' + Math.round(maxVal * (1 - i/4)), pad.left - 4, y + 4);
        }
        // 折线图
        const drawLine = (vals, color, dashed = false) => {
          ctx.beginPath(); ctx.strokeStyle = color; ctx.lineWidth = 2;
          if (dashed) ctx.setLineDash([5, 5]);
          const gap = cW / Math.max(1, vals.length - 1);
          vals.forEach((v, i) => {
            const x = pad.left + gap * i;
            const y = pad.top + cH * (1 - v / maxVal);
            i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
          });
          ctx.stroke(); ctx.setLineDash([]);
          // 数据点
          vals.forEach((v, i) => {
            const x = pad.left + gap * i;
            const y = pad.top + cH * (1 - v / maxVal);
            ctx.beginPath(); ctx.fillStyle = color; ctx.arc(x, y, 3, 0, Math.PI * 2); ctx.fill();
          });
        };
        if (values.length > 0) drawLine(values, '#FF8C69');
        if (trendLine.length > 0) drawLine(trendLine, '#FFA726', true);
        // 底部标签
        ctx.fillStyle = '#8D6E63'; ctx.font = '10px sans-serif'; ctx.textAlign = 'center';
        const gap = cW / Math.max(1, dates.length - 1);
        dates.forEach((d, i) => {
          ctx.save();
          ctx.translate(pad.left + gap * i, H - pad.bottom + 14);
          ctx.rotate(-Math.PI / 4);
          ctx.fillText(d, 0, 0);
          ctx.restore();
        });
      });
    }
  }
});