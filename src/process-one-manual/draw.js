/* 과정 한 줄: 사람 손이 드는 단계 하나를 강조 판으로 키워 그 안에 걸리는 시간, 나머지는 선 위 정거장. 킷 v1.1 */
VIZ.define({
  schema: { rows: { min: 2, max: 7, row: { label: 'text', who: 'text?', time: 'text?' } } },
  draw(ctx, d) {
    const { W, H } = ctx;
    const rows = d.rows, n = rows.length, fs = ctx.fs(16);
    const fi = ctx.focus(rows, undefined, { fallback: 0 });
    const pw = fi < 0 ? 0 : ctx.clamp(W * 0.38, 150, 520), ph = ctx.clamp(H * 0.86, 90, 420);
    const gap = fs * 0.8, slot = (W - pw - (fi < 0 ? 0 : gap * 2)) / Math.max(1, fi < 0 ? n : n - 1);
    const ly = H / 2;
    const rad = parseFloat(ctx.css('--mark-radius')) || 0;
    ctx.el('line', { class: 'viz-axis', x1: 0, x2: W, y1: ly, y2: ly });
    let x = 0;
    const late = [];
    rows.forEach((r, i) => {
      if (i === fi) {
        const box = { x: x + gap, y: ly - ph / 2, w: pw, h: ph };
        const face = ctx.focusFill(ctx.svg, { ...box, r: rad * 2 + 4 }, { dir: 'y' });
        const m = /^(\D*?)\s*([\d.,]+)\s*(\D*)$/.exec(r.time || '');
        const res = ctx.numberIn(ctx.svg, { box, label: r.label, sub: r.who, pre: m ? m[1] : '', value: m ? m[2] : (r.time || ''), unit: m ? m[3] : '', on: face, out: 'none' });
        late.push(face);
        if (res.g) late.push(res.g);
        else ctx.text(ctx.svg, r.label, { x: box.x + box.w / 2, y: ly, size: fs, cls: 'viz-in-name on-focus', anchor: 'middle', maxW: pw - 8 });
        x += pw + gap * 2;
        return;
      }
      const cx = x + slot / 2, mw = slot - fs * 0.5;
      late.push(ctx.el('circle', { class: 'viz-dot', cx, cy: ly, r: Math.max(4, fs * 0.35) }));
      if (r.time) late.push(ctx.text(ctx.svg, r.time, { x: cx, y: ly - fs * 1.4, size: ctx.fs(fs * 1.15), cls: 'viz-value', anchor: 'middle', maxW: mw }));
      late.push(ctx.text(ctx.svg, r.label, { x: cx, y: ly + fs * 1.5, size: fs, cls: 'viz-label is-focus', anchor: 'middle', maxW: mw }));
      if (r.who && ph > fs * 6) late.push(ctx.text(ctx.svg, r.who, { x: cx, y: ly + fs * 2.9, size: ctx.fs(fs * 0.85), cls: 'viz-tick', anchor: 'middle', maxW: mw }));
      x += slot;
    });
    ctx.enter(late, { kind: 'fade', delay: 200, stagger: 90, duration: 480, dy: 8 });
  }
});
