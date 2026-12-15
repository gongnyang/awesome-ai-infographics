/* 집단 밀도 곡선 겹침(KDE): 집단 2-4개의 표본을 가우스 커널로 부드럽게 펴 같은 가로 눈금 위에 겹쳐 그림. 곡선마다 아래 넓이는 1.
   강조 쌍(focus, compare)은 두 곡선 가운데 낮은 쪽을 따라 겹친 넓이를 강조 면으로 칠하고, 그 면 안쪽에 겹친 몫(%)을 넣음.
   나머지 집단은 옅은 톤 면 + 가는 남색 선, 강조 쌍 곡선은 짙은 남색 선. 봉우리마다 흰 고리 + 남색 심, 집단 이름은 봉우리 위나 바깥 어깨. 킷 v1.4 */
VIZ.define({
  schema: { rows: { min: 2, max: 4, row: { label: 'text', values: 'list' } } },
  fields: { compare: 'text?', xLabel: 'text?', focusLabel: 'text?', sub: 'text?', bandwidth: 'num+?' },
  draw(ctx, d) {
    const { W, H } = ctx;
    if (W < 120 || H < 90) return ctx.empty('그릴 자리가 너무 좁음');
    const fs = ctx.fs(16), ls = ctx.fs(18);
    const clean = (a) => (Array.isArray(a) ? a : []).map(Number).filter((v) => Number.isFinite(v) && Math.abs(v) < 1e8);

    // 집단: 표본 3개 이상만
    const rows = d.rows.map((r) => ({ label: String(r.label), v: clean(r.values) })).filter((r) => r.v.length >= 3);
    if (rows.length < 2) return ctx.empty('표본이 3개 이상인 집단이 2개보다 적음');
    const all = [].concat(...rows.map((r) => r.v));
    const lo0 = Math.min(...all), hi0 = Math.max(...all);
    if (!(hi0 > lo0)) return ctx.empty('값이 모두 같음');

    // 실버만 폭: 0.9 × min(표준편차, 사분범위/1.34) × n^(−1/5)
    const q = (s, p) => { const k = (s.length - 1) * p, a = Math.floor(k); return s[a] + (s[Math.min(s.length - 1, a + 1)] - s[a]) * (k - a); };
    rows.forEach((r) => {
      const s = r.v.slice().sort((a, b) => a - b), n = s.length, m = s.reduce((a, b) => a + b, 0) / n;
      const sd = Math.sqrt(s.reduce((a, b) => a + (b - m) ** 2, 0) / Math.max(1, n - 1));
      const iqr = (q(s, 0.75) - q(s, 0.25)) / 1.34;
      const spread = Math.min(sd, iqr > 0 ? iqr : sd) || sd || (hi0 - lo0) * 0.1;
      r.bw = d.bandwidth > 0 ? d.bandwidth : Math.max(0.9 * spread * Math.pow(n, -0.2), (hi0 - lo0) * 0.01);
      r.mean = m;
    });
    const padV = Math.max(...rows.map((r) => r.bw)) * 2.2;
    const tk = ctx.ticks(lo0 - padV, hi0 + padV, Math.max(3, Math.floor(W / (fs * 6))));
    const lo = Math.max(tk.lo, lo0 - padV * 1.4), hi = Math.min(tk.hi, hi0 + padV * 1.4);
    const G = 220, xs = Array.from({ length: G + 1 }, (_, k) => lo + (hi - lo) * k / G);
    rows.forEach((r) => {
      const c = 1 / (r.bw * Math.sqrt(2 * Math.PI) * r.v.length);
      r.f = xs.map((x) => { let s = 0; for (const v of r.v) { const z = (x - v) / r.bw; if (z > -6 && z < 6) s += Math.exp(-0.5 * z * z); } return s * c; });
      let pk = 0; r.f.forEach((y, k) => { if (y > r.f[pk]) pk = k; });
      r.pk = pk;
    });

    // 강조 쌍: focus와 compare. 없으면 겹친 넓이가 가장 큰 쌍
    const dx = (hi - lo) / G;
    const overlap = (a, b) => a.f.reduce((s, y, k) => s + Math.min(y, b.f[k]), 0) * dx;
    let fi = d.focus !== undefined ? rows.findIndex((r) => r.label === String(d.focus)) : -1;
    let ci = d.compare !== undefined ? rows.findIndex((r) => r.label === String(d.compare)) : -1;
    if (fi < 0 || ci < 0 || fi === ci) {
      let best = -1;
      for (let i = 0; i < rows.length; i++) for (let j = 0; j < i; j++) {
        if (fi >= 0 && i !== fi && j !== fi) continue;
        const o = overlap(rows[i], rows[j]);
        if (o > best) { best = o; ci = j; fi = i; }
      }
    }
    const share = ctx.clamp(overlap(rows[fi], rows[ci]), 0, 1);

    // 판: 위는 이름표 자리, 아래는 눈금 줄
    const L = fs * 0.4, R = W - fs * 0.4, T = ls * 2.2, B = H - fs * 2.2;
    if (B - T < 50) return ctx.empty('그릴 자리가 너무 좁음');
    const X = ctx.linear([lo, hi], [L, R]);
    const ymax = Math.max(...rows.map((r) => r.f[r.pk])) || 1;
    const Y = (y) => B - (y / ymax) * (B - T);
    const pathOf = (f) => f.map((y, k) => `${k ? 'L' : 'M'}${X(xs[k]).toFixed(1)} ${Y(y).toFixed(1)}`).join('');
    const areaOf = (f) => `${pathOf(f)}L${R.toFixed(1)} ${B}L${L.toFixed(1)} ${B}Z`;

    // 나머지 집단(뒤) → 강조 쌍 두 곡선(옅은 면 + 선) → 겹친 넓이(강조 면)
    const back = ctx.el('g'), pairG = ctx.el('g'), lines = [];
    rows.forEach((r, i) => {
      if (i === fi || i === ci) return;
      const ar = ctx.el('path', { class: 'viz-cap', d: areaOf(r.f) }, back);
      ar.style.stroke = 'none';
      const ln = ctx.el('path', { class: 'viz-pipe r4', d: pathOf(r.f) }, back);
      ln.style.strokeWidth = '1.25px';
    });
    [ci, fi].forEach((i) => {
      const ar = ctx.el('path', { d: areaOf(rows[i].f) }, pairG);
      ar.style.fill = 'var(--ink-ramp-5)';
      ar.style.fillOpacity = '0.55';
    });
    const mn = rows[fi].f.map((y, k) => Math.min(y, rows[ci].f[k]));
    const face = ctx.focusFill(ctx.svg, { d: areaOf(mn) }, { dir: 'y' });
    [ci, fi].forEach((i) => {
      const ln = ctx.el('path', { class: i === fi ? 'viz-pipe r1' : 'viz-pipe r2', d: pathOf(rows[i].f) });
      ln.style.strokeWidth = i === fi ? '2px' : '1.75px';
      lines.push(ln);
    });
    // 봉우리: 흰 고리 + 남색 심(강조 면 위면 면 위 점)
    const peaks = [];
    rows.forEach((r, i) => {
      const pair = i === fi || i === ci, rr = ctx.clamp(fs * (pair ? 0.42 : 0.34), 4, 8);
      const px = X(xs[r.pk]), py = Y(r.f[r.pk]);
      const g = ctx.el('g');
      ctx.el('circle', { class: 'viz-node', cx: px, cy: py, r: rr }, g);
      ctx.el('circle', { class: 'viz-core', cx: px, cy: py, r: rr * 0.42 }, g);
      g.vizAt = { x: px - rr, y: py - rr, w: rr * 2, h: rr * 2 };
      peaks.push(g);
    });

    // 겹친 면 안 사각: 높이 h에서 낮은 곡선이 h 이상인 구간(봉우리 둘레)
    let mp = 0; mn.forEach((y, k) => { if (y > mn[mp]) mp = k; });
    const boxAt = (frac) => {
      const lev = mn[mp] * frac;
      let a = mp, b = mp;
      while (a > 0 && mn[a - 1] >= lev) a--;
      while (b < G && mn[b + 1] >= lev) b++;
      const xa = X(xs[a]) + 3, xb = X(xs[b]) - 3;
      return { x: xa, y: Y(lev), w: Math.max(0, xb - xa), h: B - Y(lev) };
    };
    const label = d.focusLabel === undefined ? '겹친 넓이' : d.focusLabel;
    const sub = d.sub !== undefined ? d.sub : `${rows[ci].label} · ${rows[fi].label}`;
    // 높이 몇 단계에서 넣어 보고, 이름을 지키며 숫자가 가장 큰 자리(덜어 낸 글이 있으면 점수를 깎음)
    let num = null, score = -1;
    [0.86, 0.66, 0.48, 0.32].forEach((fr) => {
      const box = boxAt(fr);
      if (box.w < fs * 3) return;
      const res = ctx.numberIn(ctx.svg, { box, value: share * 100, digits: 0, unit: '%', label, sub, on: face, out: 'none', align: 'bl', min: ctx.fs(18) });
      if (!res.g) return;
      const sc = res.size * (res.dropped.indexOf('label') >= 0 ? 0.6 : res.dropped.indexOf('sub') >= 0 ? 0.85 : 1);
      if (sc > score) { if (num) num.g.remove(); num = res; score = sc; } else res.g.remove();
    });

    // 집단 이름: 봉우리 위 → 바깥 어깨 순으로 빈 자리
    const placed = (num && num.block ? [num.block] : []).concat(peaks.map((g) => g.vizAt));
    const hit = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
    const late = [];
    const halo = (t) => { t.style.paintOrder = 'stroke'; t.style.stroke = 'var(--bg)'; t.style.strokeWidth = '4px'; t.style.strokeLinejoin = 'round'; return t; };
    const order = [fi, ci, ...rows.map((_, i) => i).filter((i) => i !== fi && i !== ci)];
    order.forEach((i) => {
      const r = rows[i], pair = i === fi || i === ci, s = pair ? ls : fs, cls = pair ? 'viz-label is-focus' : 'viz-label';
      const w = Math.min(ctx.measure(r.label, { size: s, cls }), W * 0.4);
      const px = X(xs[r.pk]), py = Y(r.f[r.pk]);
      const shoulder = (side, frac) => {
        const lev = r.f[r.pk] * frac;
        let k = r.pk;
        while (k > 0 && k < G && r.f[k] >= lev) k += side;
        const ex = X(xs[k]) + side * fs * 0.5;
        return { x: side > 0 ? ex : ex - w, y: Y(lev) - s * 0.6, w, h: s * 1.2 };
      };
      const cands = [{ x: px - w / 2, y: py - s * 1.75, w, h: s * 1.2 }];
      const outer = i === ci ? (X(xs[r.pk]) <= X(xs[rows[fi].pk]) ? -1 : 1) : (i === fi ? (X(xs[r.pk]) < X(xs[rows[ci].pk]) ? -1 : 1) : 1);
      [0.7, 0.45].forEach((fr) => { cands.push(shoulder(outer, fr)); cands.push(shoulder(-outer, fr)); });
      const ok = cands.find((b) => b.x >= 0 && b.x + b.w <= W && b.y >= 0 && b.y + b.h <= B && !placed.some((p) => hit(p, b)));
      if (!ok) return;
      placed.push(ok);
      late.push(halo(ctx.text(ctx.svg, r.label, { x: ok.x, y: ok.y + ok.h / 2, size: s, cls, maxW: w + 1, keep: false })));
    });

    // 가로 눈금(글자만)과 가로 이름
    const xl = d.xLabel ? String(d.xLabel) : '';
    const xlw = xl ? Math.min(ctx.measure(xl, { size: fs, cls: 'viz-label' }), W * 0.5) : 0;
    if (xl) late.push(ctx.text(ctx.svg, xl, { x: R, y: H - fs * 0.75, size: fs, cls: 'viz-label', anchor: 'end', maxW: xlw + 1, keep: false }));
    let lastR = -1e9;
    tk.values.forEach((v) => {
      if (v < lo || v > hi) return;
      const t = ctx.fmt(v, { unit: false, digits: tk.step < 1 ? 1 : 0 });
      const tw = ctx.measure(t, { size: fs, cls: 'viz-tick' });
      const left = ctx.clamp(X(v) - tw / 2, 0, W - tw);
      if (left < lastR + fs || (xl && left + tw > R - xlw - fs)) return;
      lastR = left + tw;
      late.push(ctx.text(ctx.svg, t, { x: left, y: H - fs * 0.75, size: fs, cls: 'viz-tick', keep: false }));
    });

    // 등장: 뒤 집단 → 쌍 곡선 → 겹친 면 → 숫자 → 글자
    const t1 = ctx.enter([back, pairG], { kind: 'fade', dy: 10, duration: 500, stagger: 120 });
    ctx.enter(lines, { kind: 'draw', delay: 100, duration: 900 });
    const t2 = ctx.enter(face, { kind: 'grow', axis: 'y', delay: t1 - 100, duration: 520 });
    ctx.enter(num && num.g, { kind: 'fade', delay: t2 - 150, dy: 8, duration: 380 });
    ctx.enter(late.concat(peaks), { kind: 'fade', delay: t1 - 200, duration: 350 });
  }
});
