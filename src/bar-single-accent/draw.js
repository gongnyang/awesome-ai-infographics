/* 순위 막대: 강조 막대를 두껍게 키워 그 안에 몫(%)을, 나머지 막대는 안에 이름·값. 킷 v1.1 */
VIZ.define({
  schema: { rows: { min: 1, max: 12, sort: 'value', row: { label: 'text', value: 'num' } } },
  draw(ctx, d) {
    const { W, H } = ctx;
    const rows = d.rows.map((r) => ({ label: r.label, value: Math.max(0, r.value) }));
    const n = rows.length, fi = ctx.focus(rows);
    const total = rows.reduce((s, r) => s + r.value, 0);
    const max = d.max > 0 ? d.max : ctx.extent(rows.map((r) => r.value), { zero: true })[1];
    const gap = ctx.clamp(H * 0.022, 5, 10);
    const fh = fi < 0 ? 0 : n === 1 ? H : ctx.clamp(H * 0.5, 60, 280);
    const rest = fi < 0 ? n : n - 1;
    const rh = rest ? Math.min(56, (H - fh - gap * (n - 1) - (fi < 0 ? 0 : gap)) / rest) : 0;
    const used = fh + rh * rest + gap * (n - 1) + (fi < 0 ? 0 : gap);
    const rad = parseFloat(ctx.css('--mark-radius')) || 0;
    let y = Math.max(0, (H - used) / 2), rank = 0;
    const bars = [], late = [];
    rows.forEach((r, i) => {
      const w = Math.max(r.value > 0 ? 2 : 0, Math.min(r.value, max) / max * W);
      if (i === fi) {
        const g = ctx.focusFill(ctx.svg, { x: 0, y, w, h: fh, r: rad * 2 }, { dir: 'x' });
        const share = ctx.div(r.value * 100, total);
        const num = d.show === 'value'
          ? { value: r.value, unit: d.unit || '' }
          : { value: share, unit: '%', digits: 0, sub: `${ctx.fmt(r.value)}, 전체 ${ctx.fmt(total)} 가운데` };
        const t = ctx.numberIn(ctx.svg, { box: { x: 0, y, w, h: fh }, label: r.label, on: g, ...num });
        bars.push(g); late.push(t.g);
        y += fh + gap * 1.5;
      } else {
        const box = { x: 0, y, w, h: rh };
        const step = Math.min(rank, 4) + 1;
        bars.push(ctx.el('rect', { class: ctx.step(rank), x: 0, y, width: w, height: rh, rx: rad }));
        late.push(ctx.labelIn(ctx.svg, { box, label: r.label, value: r.value, step, digits: 0 }).g);
        rank += 1; y += rh + gap;
      }
    });
    const grown = ctx.enter(bars, { kind: 'grow', delay: 200, stagger: Math.min(110, 900 / n), duration: 620 });
    ctx.enter(late, { kind: 'fade', delay: grown ? grown - 200 : 0, duration: 420 });
  }
});
