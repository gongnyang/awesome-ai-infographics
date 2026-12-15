/* 작은 그림 여러 장: 작은 패널은 모두 같은 눈금. 꺾인 한 지점은 왼쪽 큰 패널로 키우고 세로 눈금을 그 계열 값 범위로
   늘림(이름 옆에 '세로 눈금 확대'). 기준 달 높이와 꺾인 선 사이 잃은 몫을 강조 면으로, 그 안에 기준 달 대비 끝 달 증감률.
   나머지 패널은 이름과 끝 값을 머리 줄에. 킷 v1.2 */
VIZ.define({
  schema: { rows: { min: 2, max: 16, row: { label: 'text', values: 'list' } } },
  fields: { cols: 'list?', from: 'text|num?' },
  draw(ctx, d) {
    const { W, H } = ctx;
    const fs = ctx.fs(15);
    const nt = Math.min(36, Math.max(2, ...d.rows.map((r) => r.values.length)));
    const cols = Array.from({ length: nt }, (_, j) => {
      const c = Array.isArray(d.cols) ? d.cols[j] : undefined;
      return typeof c === 'string' || typeof c === 'number' ? String(c) : `${j + 1}`;
    });
    const fin = (v) => v !== null && v !== '' && v !== undefined && Number.isFinite(Number(v));
    const rows = d.rows.map((r) => ({ label: r.label, v: cols.map((_, j) => (fin(r.values[j]) ? Number(r.values[j]) : null)) }))
      .filter((r) => r.v.filter((x) => x !== null).length >= 2);
    if (rows.length < 2) return ctx.empty('값이 두 개 이상인 계열이 둘 이상 필요함');
    const lastOf = (r) => { for (let j = nt - 1; j >= 0; j--) if (r.v[j] !== null) return j; return -1; };
    const peakOf = (r) => r.v.reduce((b, x, j) => (x !== null && (b < 0 || x > r.v[b]) ? j : b), -1);
    // 강조: focus 이름, 없으면 최고점 대비 끝 값이 가장 많이 빠진 계열
    let fi = typeof d.focus === 'string' ? rows.findIndex((r) => r.label === d.focus) : -1;
    if (fi < 0) {
      let worst = Infinity;
      rows.forEach((r, i) => { const pk = r.v[peakOf(r)], e = r.v[lastOf(r)]; const q = ctx.div(e - pk, Math.abs(pk) || 1); if (q < worst) { worst = q; fi = i; } });
    }
    const F = rows[fi], fe = lastOf(F);
    let p = typeof d.from === 'number' ? (Number.isInteger(d.from) && d.from >= 0 && d.from < nt ? d.from : -1) : cols.indexOf(String(d.from));
    if (p < 0 || F.v[p] === null || p >= fe) p = peakOf(F);
    if (p >= fe) p = F.v.findIndex((x) => x !== null);
    const all = [];
    rows.forEach((r) => r.v.forEach((x) => { if (x !== null) all.push(x); }));
    let [lo, hi] = ctx.extent(all);
    if (!(hi > lo)) { lo -= 1; hi += 1; }
    const others = rows.filter((_, i) => i !== fi);
    const m = others.length;

    // 판 나누기: 왼쪽 큰 패널, 오른쪽에 나머지 격자(빈 칸이 적고 패널이 가로로 긴 쪽)
    const gut = fs * 1.3;
    const fw = Math.round(W * (W > H * 1.6 ? 0.46 : 0.5));
    const Wr = W - fw - gut;
    let gc = 1, gr = m, sc = Infinity;
    for (let c = 1; c <= m; c++) {
      const r = Math.ceil(m / c), asp = (Wr / c) / (H / r), s = Math.abs(Math.log(asp / 1.9)) + 0.5 * (c * r - m);
      if (s < sc) { sc = s; gc = c; gr = r; }
    }
    const pw = (Wr - gut * (gc - 1)) / gc, ph = (H - gut * 0.8 * (gr - 1)) / gr;

    const f1 = (v) => { const t = ctx.fmt(v, { unit: false, digits: 1 }); return /[.,]\d$/.test(t) || Math.abs(v) >= 100 ? t : t + '.0'; };
    const lineIn = (r, b, cls, area, dom) => {  // 패널 b 안에 선. dom이 없으면 모든 패널 같은 눈금
      const x = (j) => b.x + (b.w * j) / (nt - 1);
      const y = ctx.linear(dom || [lo - (hi - lo) * 0.04, hi + (hi - lo) * 0.04], [b.y + b.h, b.y]);
      const pts = []; r.v.forEach((v, j) => { if (v !== null) pts.push([x(j), y(v)]); });
      const g = ctx.el('g');
      if (area) ctx.el('path', { class: area, d: `M${pts[0][0]},${b.y + b.h} L${pts.map((q) => q.join(',')).join(' L')} L${pts[pts.length - 1][0]},${b.y + b.h} Z` }, g);
      ctx.el('polyline', { class: cls, points: pts.map((q) => q.join(',')).join(' ') }, g);
      return { g, x, y };
    };

    // 작은 패널
    const small = [], heads = [];
    const hs = fs, rowH = hs * 1.5;
    others.forEach((r, k) => {
      const c = k % gc, rr = Math.floor(k / gc);
      const px = fw + gut + c * (pw + gut), py = rr * (ph + gut * 0.8);
      const b = { x: px, y: py + rowH, w: pw, h: ph - rowH };
      if (b.h < 6 || b.w < 12) return;
      const L = lineIn(r, b, 'viz-line', ctx.step(4));
      small.push(L.g);
      const e = lastOf(r), vt = f1(r.v[e]);
      const vw = ctx.measure(vt, { size: hs, cls: 'viz-value' });
      heads.push(ctx.text(ctx.svg, vt, { x: px + pw, y: py + rowH * 0.45, size: hs, cls: 'viz-value', anchor: 'end', keep: false }));
      heads.push(ctx.text(ctx.svg, r.label, { x: px, y: py + rowH * 0.45, size: hs, cls: 'viz-label', maxW: Math.max(10, pw - vw - hs * 0.6), keep: false }));
    });

    // 큰 패널(강조)
    const fH = fs * 1.25, tickH = fs * 1.8, fRow = fH * 1.6;
    const fb = { x: 0, y: fRow, w: fw, h: H - fRow - tickH };
    // 큰 패널만 세로 눈금을 그 계열 값 범위로 늘림(같은 눈금이면 위쪽 절반이 빔). 위 여백은 기준 달 이름 자리
    const fv = F.v.filter((x) => x !== null);
    let [flo, fhi] = ctx.extent(fv);
    if (!(fhi > flo)) { flo -= 1; fhi += 1; }
    const zoom = (fhi - flo) < (hi - lo) * 0.8;
    const fdom = zoom ? [flo - (fhi - flo) * 0.06, fhi + (fhi - flo) * 0.16] : undefined;
    const FL = lineIn(F, fb, 'viz-line is-focus', ctx.step(3), fdom);
    const yb = FL.y(F.v[p]);
    // 잃은 몫: 기준 달 높이 아래로 내려간 선과 기준선 사이
    const seg = []; for (let j = p; j <= fe; j++) if (F.v[j] !== null) seg.push([FL.x(j), FL.y(F.v[j])]);
    const bots = seg.map((q) => Math.max(q[1], yb));
    const area = `M${seg[0][0]},${yb} ` + seg.map((q, k) => `L${q[0]},${bots[k]}`).join(' ') + ` L${seg[seg.length - 1][0]},${yb} Z`;
    const face = ctx.focusFill(ctx.svg, { d: area }, { dir: 'y' });
    const lineTop = ctx.el('polyline', { class: 'viz-line is-focus', points: seg.map((q) => q.join(',')).join(' ') });
    let box = null, best = -1;
    for (let k = 1; k < seg.length - 1; k++) {
      const bb = Math.min(...bots.slice(k)), bx = { x: seg[k][0], y: yb, w: seg[seg.length - 1][0] - seg[k][0], h: bb - yb };
      const s = Math.min(bx.w / 3.2, bx.h);
      if (bx.h > 0 && s > best) { best = s; box = bx; }
    }
    const chg = ctx.div((F.v[fe] - F.v[p]) * 100, Math.abs(F.v[p]) || 1);
    let res = null;
    if (box) {
      const base = { box, value: chg, unit: '%', digits: 0, sign: true, on: face, out: 'none', align: 'tr' };
      res = ctx.numberIn(ctx.svg, { ...base, label: `${cols[p]} 대비 ${cols[fe]}` });
      if (!res.g) res = ctx.numberIn(ctx.svg, { ...base, min: ctx.fs(22) });
    }
    // 큰 패널 머리: 이름과 끝 값(굵게)
    const late = [];
    const ev = f1(F.v[fe]);
    const evw = ctx.measure(ev, { size: fH, cls: 'viz-value is-focus' });
    late.push(ctx.text(ctx.svg, ev, { x: fw, y: fRow * 0.42, size: fH, cls: 'viz-value is-focus', anchor: 'end', weight: 700, keep: false }));
    const nameT = ctx.text(ctx.svg, F.label, { x: 0, y: fRow * 0.42, size: fH, cls: 'viz-label is-focus', weight: 700, maxW: Math.max(10, fw - evw - fs), keep: false });
    late.push(nameT);
    if (zoom) {
      // 눈금이 다름을 이름 옆에 적음
      const zx = nameT.vizW + fs * 0.6, zt = '세로 눈금 확대', zw = ctx.measure(zt, { size: fs, cls: 'viz-tick' });
      if (zx + zw <= fw - evw - fs) late.push(ctx.text(ctx.svg, zt, { x: zx, y: fRow * 0.42, size: fs, cls: 'viz-tick', keep: false }));
    }
    // 기준 달 점과 값
    late.push(ctx.el('circle', { class: 'viz-dot', cx: FL.x(p), cy: yb, r: 4.5 }));
    const bt = `${cols[p]} ${f1(F.v[p])}`;
    const btT = ctx.text(ctx.svg, bt, { x: ctx.clamp(FL.x(p), fw * 0.25, fw * 0.75), y: yb - fs * 1.05, size: fs, cls: 'viz-label is-focus', anchor: 'middle', maxW: fw * 0.5, keep: false });
    if (yb - fs * 1.6 < fRow) btT.remove(); else late.push(btT);
    // 달 이름: 처음, 기준, 끝
    const placed = [];
    const hit = (A, B) => A.x < B.x + B.width + 6 && B.x < A.x + A.width + 6;
    [0, nt - 1, p].filter((j, k, arr) => arr.indexOf(j) === k).forEach((j) => {
      const t = ctx.text(ctx.svg, cols[j], { x: FL.x(j), y: H - tickH * 0.45, size: fs, cls: j === p ? 'viz-tick is-focus' : 'viz-tick', anchor: j === 0 ? 'start' : j === nt - 1 ? 'end' : 'middle', maxW: fw / 3 - fs, keep: false });
      const bb = t.getBBox();
      if (bb.x < -1 || bb.x + bb.width > fw + 1 || placed.some((q) => hit(bb, q))) t.remove(); else { placed.push(bb); late.push(t); }
    });

    const t1 = ctx.enter(FL.g, { kind: 'fade', delay: 100, duration: 500 });
    ctx.enter(small, { kind: 'fade', delay: 150, stagger: 50, duration: 420 });
    const t2 = ctx.enter(face, { kind: 'fade', delay: t1, duration: 500 });
    ctx.enter(lineTop, { kind: 'draw', delay: t1 - 200, duration: 600 });
    ctx.enter([res && res.g].filter(Boolean), { kind: 'fade', delay: t2 - 100, duration: 420, dy: 6 });
    ctx.enter([...late, ...heads], { kind: 'fade', delay: 300, duration: 420 });
  }
});
