/* 띠 선: 축 없는 띠 선이 오른쪽 끝 칸(강조 면) 경계에서 끝 점이 되고, 끝 점 바로 오른쪽 칸 안에 마지막 값. 선 아래 옅은 면은 판 바닥까지. 킷 v1.1 */
VIZ.define({
  schema: { rows: { min: 2, max: 120, row: { label: 'text', value: 'num' } } },
  fields: { endLabel: 'text?', deltaText: 'text?' },
  draw(ctx, d) {
    const { W, H } = ctx;
    const rows = d.rows, n = rows.length;
    const fs = ctx.fs(16);
    const vals = rows.map((r) => r.value);
    const [lo, hi] = ctx.extent(vals);
    const first = vals[0], last = vals[n - 1];
    // 끝 칸: 판 오른쪽 세로 전체. 좁은 판에서는 더 넓게
    const tileW = W < 640 ? W * 0.44 : ctx.clamp(W * 0.3, 250, 400);
    const tileX = W - tileW;
    const rad = parseFloat(ctx.css('--mark-radius')) || 0;
    const dotR = ctx.clamp(H * 0.016, 4.5, 8);
    // 띠: 판 높이의 가운데 띠에 선, 위아래 여백
    const top = H * 0.16, bot = H - Math.max(fs * 3.2, H * 0.22);
    const x = ctx.point(n, [fs * 0.4, tileX]);
    const y = ctx.linear([lo, hi], [bot, top]);
    const P = rows.map((r, i) => [x(i), y(r.value)]);
    const ye = P[n - 1][1];
    const area = ctx.el('path', { class: ctx.step(4), d: `M${P[0][0]},${H} L${P.map((q) => q.join(',')).join(' L')} L${tileX},${H} Z` });
    const face = ctx.focusFill(ctx.svg, { x: tileX, y: 0, w: tileW, h: H, r: rad * 2 }, { dir: 'x' });
    const ln = ctx.el('polyline', { class: 'viz-line is-focus', points: P.map((q) => q.join(',')).join(' ') });
    const dot = ctx.el('g', null);
    ctx.el('circle', { class: 'viz-dot', cx: tileX, cy: ye, r: dotR * 1.25 }, dot);
    ctx.el('circle', { class: 'viz-dot-on', cx: tileX, cy: ye, r: dotR * 0.6 }, dot);
    // 끝 점 바로 오른쪽: 숫자 기준선이 끝 점 높이 근처에 오도록 칸 안 상자를 잡음
    const bh = Math.min(H, Math.max(tileW * 0.78, H * 0.5));
    const box = { x: tileX + dotR, y: ctx.clamp(ye - bh * 0.7, 0, H - bh), w: tileW - dotR, h: bh };
    const pct = first ? ctx.div((last - first) * 100, Math.abs(first)) : 0;
    const sub = d.deltaText || (first ? `${rows[0].label} ${ctx.fmt(first)}에서 ${pct >= 0 ? '+' : '−'}${Math.round(Math.abs(pct))}%` : '');
    const label = d.endLabel || rows[n - 1].label;
    let num = null;
    for (const o of [{ label, sub }, { label }, {}]) {
      const r = ctx.numberIn(ctx.svg, { box, value: last, unit: d.unit || '', on: face, out: 'none', align: 'bl', ...o, sub: o.sub || undefined, label: o.label || undefined });
      if (r.g) { num = r; break; }
    }
    if (!num) num = { g: ctx.text(ctx.svg, ctx.fmt(last), { x: tileX + dotR * 2, y: ctx.clamp(ye, fs, H - fs), size: ctx.fs(18), cls: 'viz-in-name on-focus', maxW: tileW - dotR * 3, keep: false }) };
    // 첫 점: 이름·값을 옅은 면 안 바닥에(바깥 축 대신). 가장 낮은·높은 점은 점만
    const late = [ctx.el('circle', { class: 'viz-dot', cx: P[0][0], cy: P[0][1], r: 4 })];
    const startTxt = `${rows[0].label} ${ctx.fmt(first)}`;
    if (ctx.measure(startTxt, { size: fs, cls: 'viz-label' }) < tileX - fs) late.push(ctx.text(ctx.svg, startTxt, { x: P[0][0] + fs * 0.4, y: H - fs * 1.2, size: fs, cls: 'viz-label', keep: false }));
    let mi = 0, ma = 0;
    vals.forEach((v, i) => { if (i < n - 1) { if (v < vals[mi]) mi = i; if (v > vals[ma]) ma = i; } });
    [...new Set([mi, ma])].forEach((i) => { if (i > 0) late.push(ctx.el('circle', { class: 'viz-dot', cx: P[i][0], cy: P[i][1], r: 3.5 })); });
    // 등장: 끝 칸 → 숫자 → 선·면
    const t1 = ctx.enter(face, { kind: 'grow', axis: 'x', delay: 120, duration: 600 });
    ctx.enter(num.g, { kind: 'fade', delay: t1 - 100, dx: -10, duration: 450 });
    const t2 = ctx.enter(ln, { kind: 'draw', delay: 200, duration: 1100 });
    ctx.enter([area, ...late], { kind: 'fade', delay: 500, duration: 700 });
    ctx.enter(dot, { kind: 'fade', delay: t2 - 100, duration: 300 });
  }
});
