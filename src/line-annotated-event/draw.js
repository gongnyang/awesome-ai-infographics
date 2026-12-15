/* 선 + 사건: 기준점(사건 앞 바닥) 높이와 선 사이 늘어난 몫을 강조 면으로, 그 안에 늘어난 양. 킷 v1.1 */
VIZ.define({
  schema: { rows: { min: 2, max: 60, row: { label: 'text', value: 'num' } },
            events: { min: 0, max: 3, row: { at: 'text|num', text: 'text' } } },
  fields: { from: 'text|num?', deltaText: 'text?' },
  draw(ctx, d) {
    const { W, H } = ctx;
    const rows = d.rows, n = rows.length, fs = ctx.fs(15);
    const idx = (at) => (typeof at === 'number' ? (at >= 0 && at < n ? at : -1) : rows.findIndex((r) => r.label === String(at)));
    const evs = d.events.map((e) => ({ i: idx(e.at), text: e.text })).filter((e) => e.i >= 0);
    const e0 = evs.length ? evs[0].i : n - 1;
    let p = d.from !== undefined ? idx(d.from) : -1;
    if (p < 0) p = rows.slice(0, Math.max(1, e0)).reduce((b, r, i, a) => (r.value < a[b].value ? i : b), 0);
    const vals = rows.map((r) => r.value);
    const [lo, hi] = ctx.extent(vals);
    const top = fs * 2.6, bot = H - fs * 2.2;
    const x = ctx.point(n, [fs * 0.6, W - fs * 0.6]);
    const y = ctx.linear([lo - (hi - lo) * 0.12, hi + (hi - lo) * 0.04], [bot, top]);
    const P = rows.map((r, i) => [x(i), y(r.value)]);
    const yb = P[p][1];
    const seg = (a, b) => P.slice(a, b + 1).map((q) => q.join(',')).join(' ');
    // 늘어난 몫 면
    const tops = P.map((q) => Math.min(q[1], yb));
    const area = `M${x(p)},${yb} ` + P.slice(p).map((q, j) => `L${q[0]},${tops[p + j]}`).join(' ') + ` L${x(n - 1)},${yb} Z`;
    const face = ctx.focusFill(ctx.svg, { d: area }, { dir: 'y' });
    // 늘어난 양을 넣을 사각: 오른쪽 끝까지 가장 크게
    let box = null, best = -1;
    for (let k = p + 1; k < n - 1; k++) {
      const t = Math.max(...tops.slice(k)), b = { x: x(k), y: t, w: x(n - 1) - x(k), h: yb - t };
      const s = Math.min(b.w / 3.2, b.h);
      if (s > best) { best = s; box = b; }
    }
    const lineA = ctx.el('polyline', { class: 'viz-line', points: seg(0, p) });
    const lineB = ctx.el('polyline', { class: 'viz-line is-focus', points: seg(p, n - 1) });
    // 사건
    const endTxt = `${rows[n - 1].label} ${ctx.fmt(rows[n - 1].value, { unit: false, digits: 1 })}`;
    const endW = ctx.measure(endTxt, { size: fs, cls: 'viz-label is-focus' });
    const late = [], evT = [];
    evs.forEach((e) => {
      late.push(ctx.el('line', { class: 'viz-ref', x1: x(e.i), x2: x(e.i), y1: fs * 1.6, y2: bot }));
      evT.push(ctx.text(ctx.svg, `${rows[e.i].label} ${e.text}`, { x: x(e.i) + 8, y: fs * 0.9, size: fs, cls: 'viz-label is-focus', maxW: Math.max(20, W - endW - x(e.i) - 24) }));
    });
    // 끝점·기준점 값은 점에 붙임
    late.push(ctx.el('circle', { class: 'viz-dot', cx: P[p][0], cy: P[p][1], r: 4 }));
    late.push(ctx.el('circle', { class: 'viz-dot', cx: P[n - 1][0], cy: P[n - 1][1], r: 4.5 }));
    const endT = ctx.text(ctx.svg, endTxt, { x: P[n - 1][0], y: P[n - 1][1] - fs * 1.1, size: fs, cls: 'viz-label is-focus', anchor: 'end', maxW: W * 0.45 });
    late.push(endT);
    const pv = ctx.text(ctx.svg, `${rows[p].label} ${ctx.fmt(rows[p].value, { unit: false, digits: 1 })}`, { x: P[p][0], y: P[p][1] + fs * 1.1, size: fs, cls: 'viz-label', anchor: 'middle', maxW: W * 0.45 });
    const hit = (a, b) => { const A = a.getBBox(), B = b.getBBox(); return A.x < B.x + B.width && B.x < A.x + A.width && A.y < B.y + B.height && B.y < A.y + A.height; };
    const placed = [endT];
    evT.forEach((t) => { if (placed.some((q) => hit(t, q))) t.remove(); else { placed.push(t); late.push(t); } });
    if (p === n - 1 || placed.some((q) => hit(pv, q))) pv.remove(); else { late.push(pv); placed.push(pv); }  // 겹치면 기준점 이름표를 뺌
    // 달 이름
    const tw = Math.max(...rows.map((r) => ctx.measure(r.label, { size: fs, cls: 'viz-tick' }))) + fs;
    const every = Math.max(1, Math.ceil(tw / Math.max(1, x(1) - x(0))));
    rows.forEach((r, i) => {
      if (i % every) return;
      const t = ctx.text(ctx.svg, r.label, { x: x(i), y: H - fs * 0.8, size: fs, cls: 'viz-tick', anchor: 'middle' });
      if (placed.some((q) => hit(t, q))) t.remove();  // 점에 붙은 이름표가 먼저
    });
    // 늘어난 양
    const num = box && ctx.numberIn(ctx.svg, { box, value: rows[n - 1].value - rows[p].value, sign: true, digits: 1, unit: d.unit || '', sub: d.deltaText, align: 'br', on: face, out: 'none' });
    const t1 = ctx.enter(lineA, { kind: 'draw', delay: 150, duration: 900 });
    const t2 = ctx.enter(lineB, { kind: 'draw', delay: t1, duration: 700 });
    ctx.enter(face, { kind: 'fade', delay: t2, duration: 500 });
    ctx.enter([...late, num && num.g].filter(Boolean), { kind: 'fade', delay: t2 + 200, duration: 450 });
  }
});
