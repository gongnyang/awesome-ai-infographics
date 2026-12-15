/* 시작 = 100 지수 선: 계열마다 첫 값으로 나눠 100에서 출발시킴. 100에서 가장 멀리 간 선은 끝이 꼬리표 판으로 이어지고
   그 판 안에 끝 지수. 그 선과 100 사이는 옅은 면. 나머지 선은 끝에 이름과 지수만. 킷 v1.2 */
VIZ.define({
  schema: { rows: { min: 1, max: 6, row: { label: 'text', values: 'list' } } },
  fields: { periods: 'list?', baseText: 'text?' },
  draw(ctx, d) {
    const { W, H } = ctx;
    const fs = ctx.fs(15);
    // 지수로 바꿈: 첫 값이 0 이하이거나 숫자가 아니면 그 계열은 뺌
    const series = d.rows.map((r) => {
      const v = (r.values || []).map((q) => (typeof q === 'number' ? q : Number(q)));
      if (!v.length || !(v[0] > 0) || v.some((q) => !isFinite(q))) return null;
      return { label: r.label, raw: v, idx: v.map((q) => q / v[0] * 100) };
    }).filter(Boolean);
    if (!series.length) { ctx.empty('첫 값이 0보다 큰 계열이 없음'); return; }
    const n = Math.max(...series.map((s) => s.idx.length));
    const periods = Array.isArray(d.periods) ? d.periods.map((p) => String(p)) : [];
    const pl = (i) => (periods[i] !== undefined ? periods[i] : String(i + 1));
    const lastOf = (s) => s.idx[s.idx.length - 1];
    let fi = ctx.focus(series.map((s) => ({ label: s.label, value: Math.abs(lastOf(s) - 100) })), undefined, { fallback: 'max' });
    if (fi < 0) fi = 0;
    const F = series[fi];

    // 판: 왼쪽 100 눈금 칸, 선 구역, 오른쪽 꼬리표 판
    const t100 = ctx.measure('100', { size: fs, cls: 'viz-tick' });
    const x0 = t100 + fs * 0.8, xE = W * (ctx.narrow ? 0.6 : 0.63);
    const plotTop = fs * 0.6, bot = H - fs * 2.2;
    const all = series.flatMap((s) => s.idx).concat([100]);
    const [lo, hi] = ctx.extent(all);
    const pad = (hi - lo) * 0.06;
    const x = ctx.point(n, [x0, xE]);
    const y = ctx.linear([lo - pad, hi + pad], [bot, plotTop]);
    const y100 = y(100);
    const ptsOf = (s) => s.idx.map((v, i) => `${x(i)},${y(v)}`).join(' ');

    // 100 기준선과 눈금
    const base = ctx.el('line', { class: 'viz-ref', x1: x0, x2: xE, y1: y100, y2: y100 });
    const baseT = ctx.text(ctx.svg, '100', { x: x0 - fs * 0.5, y: y100, size: fs, cls: 'viz-tick', anchor: 'end' });

    // 강조 선과 100 사이 옅은 면
    const m = F.idx.length;
    const soft = ctx.focusFill(ctx.svg, { d: `M${x(0)},${y100} ` + F.idx.map((v, i) => `L${x(i)},${y(v)}`).join(' ') + ` L${x(m - 1)},${y100} Z` }, { dir: 'y', soft: true });

    // 꼬리표 판: 왼쪽 뾰족한 끝이 강조 선 끝점을 가리킴
    const xEndF = x(m - 1), yEndF = y(lastOf(F));
    const notch = ctx.clamp(W * 0.022, 14, 30), xB = xE + notch + fs * 0.4;
    const bh = ctx.clamp(H * 0.5, fs * 6, bot - plotTop), bw = W - xB;
    const bT = ctx.clamp(yEndF - bh * 0.3, plotTop, bot - bh), bB = bT + bh;
    const r = Math.min(parseFloat(ctx.css('--mark-radius')) * 2 || 0, bh / 5, bw / 5);
    const k = Math.min(notch * 0.8, bh / 4);
    const yN = ctx.clamp(yEndF, bT + r + k, bB - r - k);
    const tipX = xEndF + 7;
    const fd = `M${xB + r},${bT} H${W - r} A${r},${r} 0 0 1 ${W},${bT + r} V${bB - r} A${r},${r} 0 0 1 ${W - r},${bB} H${xB + r} A${r},${r} 0 0 1 ${xB},${bB - r}` +
      ` V${yN + k} L${tipX},${yEndF} L${xB},${yN - k} V${bT + r} A${r},${r} 0 0 1 ${xB + r},${bT} Z`;
    const face = ctx.focusFill(ctx.svg, { d: fd }, { dir: 'x' });

    // 선: 강조 선은 맨 위
    const others = series.filter((s) => s !== F);
    const lines = others.map((s) => ctx.el('polyline', { class: 'viz-line', points: ptsOf(s) }));
    const lineF = ctx.el('polyline', { class: 'viz-line is-focus', points: ptsOf(F) });
    const late = [];
    others.forEach((s) => late.push(ctx.el('circle', { class: 'viz-dot', cx: x(s.idx.length - 1), cy: y(lastOf(s)), r: 4 })));
    late.push(ctx.el('circle', { class: 'viz-dot', cx: xEndF, cy: yEndF, r: 5 }));

    // 판 안 숫자: 끝 지수
    const box = { x: xB, y: bT, w: bw, h: bh };
    const sub = d.baseText !== undefined ? d.baseText : `${pl(0)} = 100`;
    const num = ctx.numberIn(ctx.svg, { box, value: lastOf(F), digits: 0, label: F.label, sub: sub || undefined, align: 'bl', on: face, out: 'none' });

    // 나머지 선 끝 이름: 판 위·아래 빈 칸으로 나눠 겹침 풀기
    const placed = [];
    if (num.g) placed.push(num.g);
    const lh = fs * 1.35, lx = x(n - 1) + fs * 0.7, lmax = W - lx - fs * 0.3;
    const items = others.map((s) => ({ s, y: y(lastOf(s)), h: lh }));
    const up = items.filter((it) => it.y < (bT + bB) / 2), dn = items.filter((it) => it.y >= (bT + bB) / 2);
    ctx.dodge(up, { lo: plotTop, hi: bT - fs * 0.3 });
    ctx.dodge(dn, { lo: bB + fs * 0.3, hi: bot + fs * 0.5 });
    const bandHit = (t) => { const b = t.getBBox(); return b.x + b.width > xB && b.y < bB && b.y + b.height > bT; };
    const hit = (a, b) => { const A = a.getBBox(), B = b.getBBox(); return A.x < B.x + B.width && B.x < A.x + A.width && A.y < B.y + B.height && B.y < A.y + A.height; };
    items.forEach((it) => {
      const t = ctx.text(ctx.svg, `${it.s.label} ${ctx.fmt(lastOf(it.s), { unit: false, digits: 0 })}`, { x: lx, y: it.y, size: fs, cls: 'viz-label', maxW: lmax });
      if (bandHit(t) || placed.some((q) => hit(t, q))) t.remove(); else { placed.push(t); late.push(t); }
    });

    // 기간 눈금: 처음·끝·연도가 바뀌는 기간을 먼저, 나머지는 빈 자리에만
    const order = Array.from({ length: n }, (_, i) => i)
      .map((i) => ({ i, p: i === 0 || i === n - 1 ? 0 : /\d/.test(pl(i)) && /년/.test(pl(i)) ? 1 : 2 }))
      .sort((a, b) => a.p - b.p || a.i - b.i);
    const ticks = [];
    const near = (a, b) => { const A = a.getBBox(), B = b.getBBox(), g = fs * 0.8; return A.x < B.x + B.width + g && B.x < A.x + A.width + g; };
    order.forEach(({ i }) => {
      const t = ctx.text(ctx.svg, pl(i), { x: x(i), y: H - fs * 0.8, size: fs, cls: i === n - 1 ? 'viz-label is-focus' : 'viz-tick', anchor: 'middle' });
      if (ticks.some((q) => near(t, q)) || placed.some((q) => hit(t, q))) t.remove(); else ticks.push(t);
    });

    const t1 = ctx.enter([base, baseT], { kind: 'fade', delay: 50, duration: 400 });
    const t2 = ctx.enter([...lines, lineF], { kind: 'draw', delay: t1, duration: 1100 });
    ctx.enter(soft, { kind: 'fade', delay: t2 - 500, duration: 500 });
    const t3 = ctx.enter(face, { kind: 'fade', dx: -12, delay: t2 - 100, duration: 500 });
    ctx.enter([...late, num.g].filter(Boolean), { kind: 'fade', delay: t3 - 200, duration: 450 });
  }
});
