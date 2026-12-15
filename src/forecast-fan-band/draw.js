/* 예측 띠(팬 차트): 실적선 끝점에서 벌어지는 80% 구간을 강조 면으로, 그 바깥 95% 구간은 빗금. 면 안 가장 넓은 오른쪽에
   가운데 선 끝 추정값, 면 끝 위·아래 가장자리 안쪽에 상한·하한. 실적선 끝점 값은 점에 붙임. 킷 v1.2 */
VIZ.define({
  schema: { rows: { min: 2, max: 40, row: { label: 'text', value: 'num' } } },
  draw(ctx, d) {
    const { W, H } = ctx;
    const fs = ctx.fs(15);
    const fin = (v) => v !== null && v !== '' && v !== undefined && Number.isFinite(Number(v));
    const rows = d.rows.map((r) => {
      const o = { label: r.label, year: typeof r.year === 'string' || typeof r.year === 'number' ? String(r.year) : '', value: r.value, band: false };
      if (fin(r.lo) && fin(r.hi)) {
        o.band = true;
        o.lo = Math.min(Number(r.lo), Number(r.hi), r.value);
        o.hi = Math.max(Number(r.lo), Number(r.hi), r.value);
        o.lo2 = fin(r.lo2) ? Math.min(Number(r.lo2), o.lo) : o.lo;
        o.hi2 = fin(r.hi2) ? Math.max(Number(r.hi2), o.hi) : o.hi;
      }
      return o;
    });
    const n = rows.length;
    const fi = rows.findIndex((r) => r.band);
    if (fi < 0) return ctx.empty('예측 구간(lo, hi)이 있는 행이 없음');
    // 예측 이후 행은 모두 예측으로 봄. 구간이 빠진 행은 가운데 값으로 닫음
    for (let i = fi; i < n; i++) if (!rows[i].band) Object.assign(rows[i], { band: true, lo: rows[i].value, hi: rows[i].value, lo2: rows[i].value, hi2: rows[i].value });
    const a = fi - 1;  // 실적 끝점(없으면 -1)
    if (a >= 0) Object.assign(rows[a], { lo: rows[a].value, hi: rows[a].value, lo2: rows[a].value, hi2: rows[a].value });
    const s0 = Math.max(0, a);
    const all = [];
    rows.forEach((r) => { all.push(r.value); if (r.band) all.push(r.lo2, r.hi2); });
    let [lo, hi] = ctx.extent(all);
    if (!(hi > lo)) { lo -= 1; hi += 1; }

    const head = fs * 2.2, tickH = fs * 3.1;
    const top = head, bot = H - tickH;
    // 예측 구간에 판 폭의 절반 가까이를 줌(띠가 주인공). 실적은 왼쪽에 고르게
    const L = fs * 0.8, R = W - fs * 0.8, xa = a >= 1 && n - 1 > a ? L + (R - L) * ctx.clamp(0.52, 0.3, 1 - 1 / (n - a)) : null;
    const x = xa === null ? ctx.point(n, [L, R]) : (i) => (i <= a ? L + (xa - L) * i / a : xa + (R - xa) * (i - a) / (n - 1 - a));
    const y = ctx.linear([lo - (hi - lo) * 0.06, hi + (hi - lo) * 0.03], [bot, top]);
    const yHi = (i) => y(rows[i].hi), yLo = (i) => y(rows[i].lo);
    const fx = []; for (let i = s0; i < n; i++) fx.push(i);
    const edge = (key) => fx.map((i) => `${x(i)},${y(rows[i][key])}`);
    const loop = (k1, k2) => `M${edge(k1).join(' L')} L${edge(k2).reverse().join(' L')} Z`;

    // 95% 빗금(80% 면 바깥 위·아래)
    const defs = ctx.el('defs');
    const pat = ctx.el('pattern', { id: 'fan-hatch', patternUnits: 'userSpaceOnUse', width: 7, height: 7, patternTransform: 'rotate(45)' }, defs);
    const hl = ctx.el('line', { class: 'viz-line is-focus', x1: 0, y1: 0, x2: 0, y2: 7 }, pat);
    hl.style.strokeWidth = '1.6px';
    const hatch = ctx.el('g');
    hatch.setAttribute('opacity', '0.55');
    ctx.el('path', { d: loop('hi', 'hi2'), fill: 'url(#fan-hatch)' }, hatch);
    ctx.el('path', { d: loop('lo2', 'lo'), fill: 'url(#fan-hatch)' }, hatch);
    // 80% 면
    const face = ctx.focusFill(ctx.svg, { d: loop('hi', 'lo') }, { dir: 'x' });

    // 숫자 상자: 오른쪽 끝까지 이어지는 면 안 가장 큰 사각. 위·아래 가장자리 안쪽 띠는 상한·하한 몫
    const ls = fs;
    const loT = `하한 ${ctx.fmt(rows[n - 1].lo, { unit: false, digits: 1 })}`, hiT = `상한 ${ctx.fmt(rows[n - 1].hi, { unit: false, digits: 1 })}`;
    const lw = Math.max(ctx.measure(loT, { size: ls, cls: 'viz-in-sub' }), ctx.measure(hiT, { size: ls, cls: 'viz-in-sub' })) + fs;
    const at = (f, xx) => {  // 경로 위 xx 에서의 y(선형 보간)
      for (let k = s0; k < n - 1; k++) if (xx >= x(k) && xx <= x(k + 1)) return f(k) + (f(k + 1) - f(k)) * ctx.div(xx - x(k), x(k + 1) - x(k));
      return f(n - 1);
    };
    const xr = x(n - 1) - fs * 0.5, xl = xr - lw;
    const hiY = at(yHi, xl) + ls * 0.95, loY = at(yLo, xl) - ls * 0.75;
    const showEdge = n - 1 > s0 && loY - hiY > ls * 3;
    const findBox = (withEdge) => {
      let box = null, best = -1;
      for (let k = s0; k < n - 1; k++) {
        let t = Math.max(...fx.filter((i) => i >= k).map(yHi)), b = Math.min(...fx.filter((i) => i >= k).map(yLo));
        if (withEdge) { t = Math.max(t, hiY + ls * 0.6); b = Math.min(b, loY - ls * 0.6); }
        const bx = { x: x(k), y: t, w: x(n - 1) - x(k), h: b - t };
        if (bx.h <= 0) continue;
        const sc = Math.min(bx.w / 3.4, bx.h);
        if (sc > best) { best = sc; box = bx; }
      }
      return box;
    };
    const last = rows[n - 1];
    const lab = ctx.clip(`${last.label} 추정`, fs * 9, { size: fs, cls: 'viz-in-sub' });
    const place = (box, sub) => {
      if (!box) return null;
      const base = { box, value: last.value, digits: 1, unit: d.unit || '', on: face, out: 'none' };
      // 이름은 숫자 앞(가운데 선이 끝나는 자리)에 붙임: 선 → 이름 → 추정값
      let r = ctx.numberIn(ctx.svg, { ...base, pre: lab, align: 'bl', sub });
      if (!r.g) r = ctx.numberIn(ctx.svg, { ...base, label: lab, align: 'br', sub });
      return r.g ? r : null;
    };
    let withE = showEdge;
    let res = withE ? place(findBox(true)) : null;
    if (!res) { withE = false; res = place(findBox(false), n - 1 > s0 ? `${hiT} · ${loT}` : undefined); }
    if (!res) { const bx = findBox(false); res = bx ? ctx.numberIn(ctx.svg, { box: bx, value: last.value, digits: 1, unit: d.unit || '', on: face, out: 'none', min: ctx.fs(20) }) : null; }
    const edgeT = [];
    if (withE) {
      edgeT.push(ctx.text(ctx.svg, hiT, { x: xr, y: hiY, size: ls, cls: 'viz-in-sub ' + ctx.onClass(face, xr, hiY), anchor: 'end', keep: false }));
      edgeT.push(ctx.text(ctx.svg, loT, { x: xr, y: loY, size: ls, cls: 'viz-in-sub ' + ctx.onClass(face, xr, loY), anchor: 'end', keep: false }));
    }
    // 가운데 선: 실적 끝점에서 숫자 앞까지(점선)
    const midEnd = res && res.g && res.block ? Math.max(x(s0), res.block.x - fs * 0.6) : x(n - 1);
    const midPts = [];
    for (let i = s0; i < n; i++) { if (x(i) <= midEnd) midPts.push([x(i), y(rows[i].value)]); else { const p = midPts[midPts.length - 1]; if (p) { const r = ctx.div(midEnd - p[0], x(i) - p[0]); midPts.push([midEnd, p[1] + (y(rows[i].value) - p[1]) * r]); } break; } }
    const mid = midPts.length > 1 ? ctx.el('polyline', { class: 'viz-ref', points: midPts.map((p) => p.join(',')).join(' ') }) : null;
    // 실적선과 끝점
    const late = [];
    const act = a >= 0 ? ctx.el('polyline', { class: 'viz-line', points: rows.slice(0, a + 1).map((r, i) => `${x(i)},${y(r.value)}`).join(' ') }) : null;
    if (a >= 0) {
      late.push(ctx.el('circle', { class: 'viz-dot', cx: x(a), cy: y(rows[a].value), r: 4.5 }));
      const tt = `${rows[a].year ? rows[a].year + '년 ' : ''}${rows[a].label} 실적 ${ctx.fmt(rows[a].value, { unit: false, digits: 1 })}`;
      late.push(ctx.text(ctx.svg, tt, { x: x(a) - fs * 0.6, y: y(rows[a].value) - fs * 1.1, size: fs, cls: 'viz-label is-focus', anchor: 'end', maxW: Math.max(40, x(a) - fs) }));
    }
    // 구간 이름(실적·예측)
    if (a >= 1) late.push(ctx.text(ctx.svg, '실적', { x: x(0), y: fs * 0.8, size: fs, cls: 'viz-label' }));
    late.push(ctx.text(ctx.svg, '예측 · 면 80% 구간, 빗금 95% 구간', { x: x(s0) + (a >= 0 ? fs * 0.4 : 0), y: fs * 0.8, size: fs, cls: 'viz-label is-focus', maxW: Math.max(40, W - x(s0) - fs) }));
    // 분기 이름과 해
    const tw = Math.max(...rows.map((r) => ctx.measure(r.label, { size: fs, cls: 'viz-tick' }))) + fs;
    const every = Math.max(1, Math.ceil(tw / Math.max(1, Math.min(...rows.slice(1).map((_, i) => x(i + 1) - x(i))))));
    const ticks = [];
    const hit = (A, B) => A.x < B.x + B.width + 4 && B.x < A.x + A.width + 4 && A.y < B.y + B.height && B.y < A.y + A.height;
    const placed = late.map((t) => t.getBBox());
    const put = (t) => { const bb = t.getBBox(); if (placed.some((q) => hit(bb, q))) t.remove(); else { placed.push(bb); ticks.push(t); } };
    let prevYear = null;
    rows.forEach((r, i) => {
      if (i % every === 0) {
        const nx = Math.min(n - 1, i + every), mw = Math.max(fs * 2, (nx > i ? x(nx) - x(i) : fs * 4) - fs * 0.6);
        put(ctx.text(ctx.svg, r.label, { x: x(i), y: H - fs * 2.1, size: fs, cls: i >= fi ? 'viz-tick is-focus' : 'viz-tick', anchor: 'middle', maxW: mw }));
      }
      if (r.year && r.year !== prevYear) {
        let nx = n; for (let k = i + 1; k < n; k++) if (rows[k].year !== r.year) { nx = k; break; }
        const mw = Math.max(fs * 2, (nx < n ? x(nx) : W) - x(i) - fs * 0.6);
        put(ctx.text(ctx.svg, `${r.year}년`, { x: x(i), y: H - fs * 0.7, size: fs, cls: 'viz-label', anchor: 'start', maxW: mw }));
      }
      prevYear = r.year;
    });

    const t1 = ctx.enter(act, { kind: 'draw', delay: 120, duration: 900 });
    const t2 = ctx.enter([face, hatch], { kind: 'grow', axis: 'x', delay: t1, duration: 700 });
    ctx.enter(mid, { kind: 'draw', delay: t1, duration: 700 });
    ctx.enter([res && res.g, ...edgeT].filter(Boolean), { kind: 'fade', delay: t2 - 150, duration: 450, dy: 6 });
    ctx.enter([...late, ...ticks], { kind: 'fade', delay: Math.max(0, t1 - 400), duration: 450 });
  }
});
