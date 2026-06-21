Component({
  properties: {
    data: { type: Array, value: [] }, title: { type: String, value: '' },
    height: { type: Number, value: 380 }, showLegend: { type: Boolean, value: true }
  },
  data: { canvasWidth: 300, canvasHeight: 300 },
  observers: {
    'data': function(data) { if (data && data.length > 0) this.drawPie(data); }
  },
  methods: {
    drawPie(data) {
      const query = this.createSelectorQuery();
      query.select('#pieCanvas').fields({ node: true, size: true }).exec((res) => {
        if (!res[0] || !res[0].node) return;
        const canvas = res[0].node;
        const ctx = canvas.getContext('2d');
        const dpr = wx.getSystemInfoSync().pixelRatio;
        canvas.width = res[0].width * dpr;
        canvas.height = res[0].height * dpr;
        ctx.scale(dpr, dpr);
        const W = res[0].width, H = res[0].height;
        const cx = W / 2, cy = H / 2, outerR = Math.min(W, H) / 2 - 20, innerR = outerR * 0.55;
        ctx.clearRect(0, 0, W, H);
        const total = data.reduce((s, d) => s + d.value, 0);
        if (total === 0) return;
        let startAngle = -Math.PI / 2;
        data.forEach(item => {
          const angle = (item.value / total) * Math.PI * 2;
          ctx.beginPath();
          ctx.arc(cx, cy, outerR, startAngle, startAngle + angle);
          ctx.arc(cx, cy, innerR, startAngle + angle, startAngle, true);
          ctx.closePath();
          ctx.fillStyle = item.color || '#BDBDBD';
          ctx.fill();
          // 百分比标签
          const midAngle = startAngle + angle / 2;
          const labelR = outerR + (innerR ? 0 : 30);
          const lx = cx + Math.cos(midAngle) * labelR * 0.75;
          const ly = cy + Math.sin(midAngle) * labelR * 0.75;
          const pct = Math.round((item.value / total) * 100);
          if (pct >= 5) {
            ctx.fillStyle = '#5D4037';
            ctx.font = '11px sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText(pct + '%', lx, ly);
          }
          startAngle += angle;
        });
      });
    }
  }
});