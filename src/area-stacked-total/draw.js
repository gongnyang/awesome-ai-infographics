/* 쌓은 면 총량 + 층: 가장 크게 불어난 층을 맨 위에 올려 그 윗변이 곧 총량 선이 되게 하고, 그 층의 불어난 끝 쪽 면 안에 늘어난 양.
   나머지 층 이름·값은 층 안 끝, 총량은 선 끝점에 붙임. 킷 v1.2 */
VIZ.define({
  schema: { rows: { min: 2, max: 36, row: { label: 'text', values: 'list' } } },
  fields: { series: 'list?', totalText: 'text?' },
  draw(ctx, d) {
    const { W, H } = ctx;
    const fs = ctx.fs(15);
    const rows = d.rows, n = rows.length;
    const nl = Math.min(6, Math.max(1, ...rows.map((r) => r.values.length)));
    const names = Array.from({ length: nl }, (_, k) => {
      const s = Array.isArray(d.series) ? d.series[k] : undefined;
      return typeof s === 'string' || typeof s === 'number' ? String(s) : `층 ${k + 1}`;
    });
    const V = rows.map((r) => names.map((_, k) => { const x = Number(r.values[k]); return Number.isFinite(x) && r.values[k] !== null ? Math.max(0, x) : 0; }));
    const tot = V.map((v) => v.reduce((a, b) => a + b, 0));
    if (!(Math.max(...tot) > 0)) return ctx.empty('값이 모두 0');
    // 강조 층: focus 이름, 없으면 처음보다 가장 많이 늘어난 층
    let f = d.focus !== undefined ? names.indexOf(String(d.focus)) : -1;
    if (f < 0) f = names.reduce((b, _, k) => (V[n - 1][k] - V[0][k] > V[n - 1][b] - V[0][b] ? k : b), 0);
    const order = names.map((_, k) => k).filter((k) => k !== f).concat([f]);  // 아래부터, 강조 층이 맨 위

    const unit = d.unit || '';
    const fmt0 = (v) => ctx.fmt(v, { unit: false, digits: 0 });
    const top = fs * 2.7, base = H - fs * 2.1;
    const x = ctx.point(n, [0, W]);
    const y = ctx.linear([0, Math.max(...tot) * 1.02], [base, top]);
    // 층 경계: lo[k][i], hi[k][i]
    const lo = {}, hi = {};
    const acc = new Array(n).fill(0);
    order.forEach((k) => { lo[k] = acc.slice(); V.forEach((v, i) => { acc[i] += v[k]; }); hi[k] = acc.slice(); });
    const band = (k) => 'M' + rows.map((_, i) => `${x(i).toFixed(1)},${y(hi[k][i]).toFixed(1)}`).join('L')
      + 'L' + rows.map((_, j) => { const i = n - 1 - j; return `${x(i).toFixed(1)},${y(lo[k][i]).toFixed(1)}`; }).join('L') + 'Z';

    const others = order.slice(0, -1).map((k, j) => ctx.el('path', { class: ctx.step(Math.min(4, j + 1)), d: band(k) }));
    const face = ctx.focusFill(ctx.svg, { d: band(f) }, { dir: 'x' });
    const totLine = ctx.el('polyline', { class: 'viz-line is-focus', points: rows.map((_, i) => `${x(i)},${y(tot[i])}`).join(' ') });

    // 강조 층 안 숫자 상자: 끝 쪽에서 가장 큰 사각
    let box = null, best = 0;
    for (let k = 0; k < n - 1; k++) {
      let t = -Infinity, b = Infinity;
      for (let i = k; i < n; i++) { t = Math.max(t, y(hi[f][i])); b = Math.min(b, y(lo[f][i])); }
      const bx = { x: x(k), y: t, w: x(n - 1) - x(k), h: b - t };
      if (bx.h <= 0) continue;
      const s = Math.min(bx.w / 3.4, bx.h);
      if (s > best) { best = s; box = bx; }
    }
    const grow = V[n - 1][f] - V[0][f], tgrow = tot[n - 1] - tot[0];
    const label = names[f];
    const sub = tgrow > 0 && grow > 0 ? `늘어난 ${fmt0(tgrow)}${unit} 가운데 ${Math.round(ctx.div(grow * 100, tgrow))}%` : `${rows[0].label}보다`;
    let num = null;
    if (box) {
      const base0 = { box, value: grow, sign: true, digits: 0, unit, on: face, out: 'none', align: 'br' };
      for (const t of [{ label, sub }, { label }, {}]) { num = ctx.numberIn(ctx.svg, { ...base0, ...t }); if (num.g) break; }
    }
    const nb = num && num.g ? (num.block || num.box) : null;
    const hitB = (A, B) => A && B && A.x < B.x + B.w && B.x < A.x + A.w && A.y < B.y + B.h && B.y < A.y + A.h;
    const bb = (t) => { const r = t.getBBox(); return { x: r.x, y: r.y, w: r.width, h: r.height }; };

    // 강조 층 시작 값: 면 왼쪽 끝 안
    const late = [];
    {
      const h0 = y(lo[f][0]) - y(hi[f][0]), cy = (y(lo[f][0]) + y(hi[f][0])) / 2, sz = fs;
      if (h0 >= sz * 1.35) {
        const tx = fs * 0.7;
        const t = ctx.text(ctx.svg, `${rows[0].label} ${fmt0(V[0][f])}`, { x: tx, y: cy, size: sz, cls: 'viz-in-label ' + ctx.onClass(face, tx, cy), keep: false });
        if (hitB(bb(t), nb)) t.remove(); else late.push(t);
      }
    }
    // 나머지 층: 층 안 끝에 이름·값
    const k0 = Math.max(0, n - 1 - Math.max(2, Math.round(n * 0.3)));
    order.slice(0, -1).forEach((k, j) => {
      let t = -Infinity, b = Infinity;
      for (let i = k0; i < n; i++) { t = Math.max(t, y(hi[k][i])); b = Math.min(b, y(lo[k][i])); }
      const bx = { x: x(k0), y: t, w: x(n - 1) - x(k0), h: b - t };
      if (bx.h <= 4) return;
      const r = ctx.labelIn(ctx.svg, { box: bx, label: names[k], value: V[n - 1][k], digits: 0, step: Math.min(4, j + 1) + 1, layout: 'row', out: 'none' });
      if (r.inside) late.push(r.g); else r.g.remove();
    });

    // 총량: 선 처음과 끝점에 붙임
    const placed = [];
    const endT = ctx.text(ctx.svg, `${d.totalText || '합계'} ${fmt0(tot[n - 1])}${unit}`, { x: x(n - 1), y: y(tot[n - 1]) - fs * 1.05, size: ctx.fs(fs * 1.1), cls: 'viz-label is-focus', anchor: 'end', maxW: W * 0.5 });
    placed.push(endT); late.push(endT);
    const startT = ctx.text(ctx.svg, `${rows[0].label} ${fmt0(tot[0])}${unit}`, { x: x(0), y: y(tot[0]) - fs * 1.05, size: fs, cls: 'viz-label', anchor: 'start', maxW: W * 0.4 });
    if (placed.some((q) => hitB(bb(startT), bb(q)))) startT.remove(); else { placed.push(startT); late.push(startT); }
    late.push(ctx.el('circle', { class: 'viz-dot', cx: x(n - 1), cy: y(tot[n - 1]), r: 4.5 }));
    late.push(ctx.el('circle', { class: 'viz-dot', cx: x(0), cy: y(tot[0]), r: 3.5 }));

    // 기간 눈금
    const tw = Math.max(...rows.map((r) => ctx.measure(r.label, { size: fs, cls: 'viz-label is-focus' }))) + fs;
    const every = Math.max(1, Math.ceil(tw / Math.max(1, x(1) - x(0))));
    const ticks = [];
    rows.forEach((r, i) => {
      if ((n - 1 - i) % every) return;
      const anchor = i === 0 ? 'start' : i === n - 1 ? 'end' : 'middle';
      const t = ctx.text(ctx.svg, r.label, { x: x(i), y: H - fs * 0.75, size: fs, cls: i === n - 1 ? 'viz-label is-focus' : 'viz-tick', anchor });
      if (ticks.some((q) => hitB(bb(t), bb(q)))) t.remove(); else ticks.push(t);
    });

    const t1 = ctx.enter(others, { kind: 'fade', delay: 60, stagger: 70, duration: 380 });
    const t2 = ctx.enter(face, { kind: 'fade', delay: t1 - 200, duration: 450 });
    ctx.enter(totLine, { kind: 'draw', delay: t2 - 300, duration: 500 });
    const t3 = ctx.enter(num && num.g, { kind: 'fade', delay: t2 - 100, duration: 380, dy: 8 });
    ctx.enter([...late, ...ticks], { kind: 'fade', delay: Math.max(t2, t3) - 300, duration: 360 });
  }
});
