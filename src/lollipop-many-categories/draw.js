/* 정렬 롤리팝: 큰 순으로 늘어선 점 줄. 강조 점 줄기는 오른쪽 빈 자리에 매단 강조 판으로 이어지고 그 안에 값. 킷 v1.1 */
VIZ.define({
  schema: { rows: { min: 1, max: 20, row: { label: 'text', value: 'num' } } },
  fields: { sub: 'text?' },
  draw(ctx, d) {
    const { W, H } = ctx;
    const fi0 = ctx.focus(d.rows);
    const rows = d.rows.map((r, i) => ({ label: r.label, value: Math.max(0, r.value), f: i === fi0 }))
      .sort((a, b) => b.value - a.value);
    const n = rows.length, fi = rows.findIndex((r) => r.f);
    const rh = H / n;
    const floor = Math.ceil(11.5 / (ctx.scale || 1));
    const fs = Math.max(floor, Math.min(ctx.fs(16), rh * 0.74));
    const nameW = Math.min(W * 0.24, Math.max(...rows.map((r) => ctx.measure(r.label, { size: fs, cls: r.f ? 'viz-label is-focus' : 'viz-label' }))));
    const x0 = nameW + fs * 0.9;
    const max = Math.max(...rows.map((r) => r.value)) || 1;
    const span = Math.max(10, (W - x0) * 0.6);
    const X = (v) => x0 + (Math.min(v, max) / max) * span;
    const cy = (i) => rh * (i + 0.5);
    const dr = ctx.clamp(rh * 0.2, 3, 6.5);
    const vtxt = (r) => ctx.fmt(r.value, { digits: 0 });
    const vend = (r) => X(r.value) + dr + fs * 0.45 + ctx.measure(vtxt(r), { size: fs, cls: 'viz-value' });

    // 강조 판 자리: 강조 줄 아래로 매달고, 판에 걸치는 줄의 값 글자보다 오른쪽에서 시작
    let face = null, num = null, panel = null, dotIn = false;
    const stemT = ctx.clamp(rh * 0.26, 4, 9);
    const stemPath = (x1) => (fi < 0 ? '' : `M${x0},${cy(fi) - stemT / 2} H${x1} V${cy(fi) + stemT / 2} H${x0} Z`);
    const rr = (x, y, w, h, r) => `M${x + r},${y} H${x + w - r} A${r},${r} 0 0 1 ${x + w},${y + r} V${y + h - r} A${r},${r} 0 0 1 ${x + w - r},${y + h} H${x + r} A${r},${r} 0 0 1 ${x},${y + h - r} V${y + r} A${r},${r} 0 0 1 ${x + r},${y} Z`;
    if (fi >= 0) {
      const vx = X(rows[fi].value);
      const yt = rh * fi + rh * 0.1;
      const ph = Math.min(H - yt, Math.max(H * 0.6, rh * 3));
      let px0 = vx - rh * 0.5;
      rows.forEach((r, i) => {
        if (i === fi || rh * (i + 1) <= yt || rh * i >= yt + ph) return;
        px0 = Math.max(px0, vend(r) + fs * 0.8);
      });
      dotIn = px0 <= vx - dr * 2;
      const rad = Math.min(parseFloat(ctx.css('--mark-radius')) * 2 || 0, ph / 4, (W - px0) / 4);
      if (W - px0 > fs * 6 && ph > fs * 3) panel = { x: px0, y: yt, w: W - px0, h: ph, r: rad, vx };
    }
    if (panel) {
      face = ctx.focusFill(ctx.svg, { d: stemPath(dotIn ? panel.vx : panel.vx) + ' ' + rr(panel.x, panel.y, panel.w, panel.h, panel.r) }, { dir: 'x' });
      const inset = dotIn ? panel.vx + dr * 2.5 - panel.x : 0;
      const box = { x: panel.x + inset, y: panel.y, w: panel.w - inset, h: panel.h };
      const ratio = parseFloat(ctx.css('--num-unit-ratio')) || 0.4;
      const nmin = Math.max(ctx.fs(36), Math.ceil(11.5 / (ctx.scale || 1) / ratio));
      const rank = fi + 1;
      const sub = d.sub || `${n}개 가운데 ${rank}위`;
      for (const t of [{ label: rows[fi].label, sub }, { label: rows[fi].label }, {}]) {
        const r = ctx.numberIn(ctx.svg, { box, value: rows[fi].value, unit: d.unit || '', digits: 0, on: face, out: 'none', min: nmin, ...t });
        if (r.g) { num = r; break; }
      }
      if (!num) { face.remove(); face = null; panel = null; }
    }
    if (fi >= 0 && !face) face = ctx.focusFill(ctx.svg, { d: stemPath(X(rows[fi].value)) }, { dir: 'x' });

    // 점 줄
    const stems = [], late = [];
    rows.forEach((r, i) => {
      const y = cy(i), x = X(r.value);
      late.push(ctx.text(ctx.svg, r.label, { x: 0, y, size: fs, cls: r.f ? 'viz-label is-focus' : 'viz-label', maxW: nameW, keep: false }));
      if (r.f) {
        late.push(ctx.el('circle', { class: panel && dotIn ? 'on-focus' : 'viz-dot', cx: x, cy: y, r: dr * 1.25 }));
        if (!panel) late.push(ctx.text(ctx.svg, vtxt(r), { x: x + dr * 1.25 + fs * 0.45, y, size: fs, cls: 'viz-value is-focus', keep: false }));
        return;
      }
      stems.push(ctx.el('line', { class: 'viz-axis', x1: x0, x2: x, y1: y, y2: y }));
      late.push(ctx.el('circle', { class: 'viz-dot', cx: x, cy: y, r: dr }));
      late.push(ctx.text(ctx.svg, vtxt(r), { x: x + dr + fs * 0.45, y, size: fs, cls: 'viz-value', keep: false }));
    });

    const t1 = ctx.enter(stems, { kind: 'grow', delay: 100, stagger: Math.min(40, 600 / n), duration: 500 });
    const t2 = ctx.enter(late, { kind: 'fade', delay: 200, duration: 400 });
    const t3 = ctx.enter(face, { kind: 'grow', delay: Math.max(t1, t2) - 200, duration: 650 });
    ctx.enter(num && num.g, { kind: 'fade', delay: t3 - 150, duration: 450 });
  }
});
