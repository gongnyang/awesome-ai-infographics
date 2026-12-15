/* 반응 지수 등고선: 직사각 관측 격자에서 같은 값 고리(등고선)를 뽑아, 고리 안쪽마다 남색 잉크를 아주 옅게 겹쳐 칠하고
   가는 남색 선으로 고리를 그음. 20점마다 굵은 주곡선 + 선 위 값 이름표(봉우리에서 왼쪽 위로 사다리꼴로 놓음).
   가장 높은 칸에 흰 고리 마디를 찍고, 거기서 내린 가는 줄기와 숫자 받침이 한 몸인 강조 표식 안에 최댓값.
   둘째 봉우리는 마디와 작은 이름표만. 축은 0-1 정규화 눈금.
   등고선 계산: d3-contour 7.9.2(d3 번들 v7.9.2, ISC, Copyright 2010-2026 Mike Bostock)의 marching squares,
   고리 잇기(stitch), 선형 보간(smoothLinear)을 옮겨 줄여 씀. 구멍은 evenodd 칠로 처리. 킷 v1.4 */
VIZ.define({
  schema: { rows: { min: 2, max: 80, row: { values: 'list' } } },
  fields: { step: 'num?', xName: 'text?', yName: 'text?', peakLabel: 'text?', secondLabel: 'text?' },
  draw(ctx, d) {
    const grid = d.rows.map((r) => r.values), dx = grid[0].length, dy = grid.length;
    if (dx < 2 || dx > 80 || grid.some((r) => !Array.isArray(r) || r.length !== dx || !r.every(Number.isFinite))) return ctx.empty('직사각 관측 격자가 필요함');
    const { W, H, svg } = ctx;
    const fs = ctx.fs(15);
    const unit = d.unit === undefined ? '점' : String(d.unit);
    const values = grid.flat();
    const vmin = Math.min(...values), vmax = Math.max(...values);
    if (!(vmax > vmin)) return ctx.empty('값이 모두 같음');

    // ---- d3-contour(ISC) 옮김: marching squares + 고리 잇기 ----
    const CASES = [[], [[[1, 1.5], [0.5, 1]]], [[[1.5, 1], [1, 1.5]]], [[[1.5, 1], [0.5, 1]]], [[[1, 0.5], [1.5, 1]]],
      [[[1, 1.5], [0.5, 1]], [[1, 0.5], [1.5, 1]]], [[[1, 0.5], [1, 1.5]]], [[[1, 0.5], [0.5, 1]]], [[[0.5, 1], [1, 0.5]]],
      [[[1, 1.5], [1, 0.5]]], [[[0.5, 1], [1, 0.5]], [[1.5, 1], [1, 1.5]]], [[[1.5, 1], [1, 0.5]]], [[[0.5, 1], [1.5, 1]]],
      [[[1, 1.5], [1.5, 1]]], [[[0.5, 1], [1, 1.5]]], []];
    const above = (v, t) => v >= t;
    const smooth1 = (x, v0, v1, t) => { const a = t - v0, b = v1 - v0, q = a / b; return isFinite(q) ? x + q - 0.5 : x; };
    function isorings(t, cb) {
      const byStart = [], byEnd = [];
      let x, y, t0, t1, t2, t3;
      const index = (p) => p[0] * 2 + p[1] * (dx + 1) * 4;
      const stitch = (line) => {
        const start = [line[0][0] + x, line[0][1] + y], end = [line[1][0] + x, line[1][1] + y];
        const si = index(start), ei = index(end);
        let f, g;
        if ((f = byEnd[si])) {
          if ((g = byStart[ei])) {
            delete byEnd[f.end]; delete byStart[g.start];
            if (f === g) { f.ring.push(end); cb(f.ring); }
            else byStart[f.start] = byEnd[g.end] = { start: f.start, end: g.end, ring: f.ring.concat(g.ring) };
          } else { delete byEnd[f.end]; f.ring.push(end); byEnd[f.end = ei] = f; }
        } else if ((f = byStart[ei])) {
          if ((g = byEnd[si])) {
            delete byStart[f.start]; delete byEnd[g.end];
            if (f === g) { f.ring.push(end); cb(f.ring); }
            else byStart[g.start] = byEnd[f.end] = { start: g.start, end: f.end, ring: g.ring.concat(f.ring) };
          } else { delete byStart[f.start]; f.ring.unshift(start); byStart[f.start = si] = f; }
        } else byStart[si] = byEnd[ei] = { start: si, end: ei, ring: [start, end] };
      };
      x = y = -1;
      t1 = above(values[0], t);
      CASES[t1 << 1].forEach(stitch);
      while (++x < dx - 1) { t0 = t1; t1 = above(values[x + 1], t); CASES[t0 | t1 << 1].forEach(stitch); }
      CASES[t1 << 0].forEach(stitch);
      while (++y < dy - 1) {
        x = -1;
        t1 = above(values[y * dx + dx], t); t2 = above(values[y * dx], t);
        CASES[t1 << 1 | t2 << 2].forEach(stitch);
        while (++x < dx - 1) {
          t0 = t1; t1 = above(values[y * dx + dx + x + 1], t);
          t3 = t2; t2 = above(values[y * dx + x + 1], t);
          CASES[t0 | t1 << 1 | t2 << 2 | t3 << 3].forEach(stitch);
        }
        CASES[t1 | t2 << 3].forEach(stitch);
      }
      x = -1;
      t2 = values[y * dx] >= t;
      CASES[t2 << 2].forEach(stitch);
      while (++x < dx - 1) { t3 = t2; t2 = above(values[y * dx + x + 1], t); CASES[t2 << 2 | t3 << 3].forEach(stitch); }
      CASES[t2 << 3].forEach(stitch);
    }
    function contour(t) {
      const polys = [];
      isorings(t, (ring) => {
        ring.forEach((p) => {
          const px = p[0], py = p[1], xt = px | 0, yt = py | 0, v1 = values[yt * dx + xt];
          if (px > 0 && px < dx && xt === px) p[0] = smooth1(px, values[yt * dx + xt - 1], v1, t);
          if (py > 0 && py < dy && yt === py) p[1] = smooth1(py, values[(yt - 1) * dx + xt], v1, t);
        });
        polys.push([ring]);   // 구멍 고리도 같은 경로에 넣고 evenodd 칠로 뚫음(원본의 구멍 배정 단계 생략)
      });
      return polys;
    }
    // ---- 옮김 끝 ----

    // 판 나눔: 왼쪽 눈금 열, 아래 눈금 줄
    const left = fs * 3.2, right = W - fs * 0.4, top = fs * 0.9, bottom = H - fs * 1.7;
    const pw = right - left, ph = bottom - top;
    const PX = (gx) => left + ctx.clamp((gx - 0.5) / (dx - 1), -0.02, 1.02) * pw;
    const PY = (gy) => top + ctx.clamp((gy - 0.5) / (dy - 1), -0.02, 1.02) * ph;
    const pathOf = (polys) => polys.map((pg) => pg.map((ring) => 'M' + ring.map((p) => PX(p[0]).toFixed(1) + ',' + PY(p[1]).toFixed(1)).join('L') + 'Z').join('')).join('');

    // 등고선 값: step(기본 10) 배수
    const step = Number.isFinite(d.step) && d.step > 0 ? d.step : Math.max(1e-9, ctx.niceStep(vmax - vmin, 10));
    const levels = [];
    for (let t = (Math.floor(vmin / step) + 1) * step; t < vmax && levels.length < 24; t += step) levels.push(+t.toPrecision(12));
    const major = (t) => Math.abs(t / (step * 2) - Math.round(t / (step * 2))) < 1e-6;

    // 봉우리: 최댓값 칸, 둘째 봉우리는 최댓값 칸에서 먼 곳의 국소 최대
    let pk = 0; values.forEach((v, i) => { if (v > values[pk]) pk = i; });
    const pkx = pk % dx, pky = Math.floor(pk / dx);
    let sk = -1;
    for (let j = 1; j < dy - 1; j++) for (let i = 1; i < dx - 1; i++) {
      const v = grid[j][i];
      if (Math.hypot(i - pkx, j - pky) < Math.max(dx, dy) * 0.25) continue;
      if (v < grid[j][i - 1] || v < grid[j][i + 1] || v < grid[j - 1][i] || v < grid[j + 1][i]) continue;
      if (v > vmin + (vmax - vmin) * 0.25 && (sk < 0 || v > values[sk])) sk = j * dx + i;
    }
    const P = { x: PX(pkx + 0.5), y: PY(pky + 0.5) };

    const clipId = 'cl-clip';
    const cp = ctx.el('clipPath', { id: clipId });
    ctx.el('rect', { x: left, y: top, width: pw, height: ph }, cp);

    const fills = ctx.el('g', { 'clip-path': `url(#${clipId})` });
    const lines = ctx.el('g', { 'clip-path': `url(#${clipId})` });
    const late = [];
    const geo = [];
    levels.forEach((t, k) => {
      const polys = contour(t);
      if (!polys.length) return;
      const dd = pathOf(polys);
      // 잡음 격자(고리 수백 개)는 칠 없이 선만: 그리기 부담을 줄임
      if (polys.length <= 120) {
        const f = ctx.el('path', { d: dd, 'fill-rule': 'evenodd' }, fills);
        f.style.fill = 'var(--ink-ramp-2)';
        f.style.fillOpacity = String(0.055 + 0.004 * k);
      }
      const ln = ctx.el('path', { d: dd, class: major(t) ? 'viz-pipe r2' : 'viz-pipe r4' }, lines);
      ln.style.strokeWidth = major(t) ? '1.4px' : '1px';
      geo.push({ t, polys });
    });

    // 주곡선 값 이름표: 봉우리에서 왼쪽 위로 뻗는 선과 만나는 고리 점
    const dir = [-0.9, -0.44];
    const labelSize = ctx.fs(14);
    const placed = [];
    geo.filter((g) => major(g.t)).forEach((g) => {
      let best = null;
      g.polys.forEach((pg) => pg.forEach((ring) => ring.length >= 8 && ring.forEach((p) => {
        const x = PX(p[0]), y = PY(p[1]);
        const vx = x - P.x, vy = y - P.y, along = vx * dir[0] + vy * dir[1];
        if (along <= fs) return;
        const off = Math.abs(vx * dir[1] - vy * dir[0]);
        if (x < left + fs || x > right - fs || y < top + fs * 0.6 || y > bottom - fs * 0.6) return;
        if (!best || off < best.off) best = { x, y, off };
      })));
      if (!best || best.off > fs * 3.5) return;
      if (placed.some((q) => Math.hypot(q.x - best.x, q.y - best.y) < fs * 1.5)) return;
      placed.push(best);
      const tx = ctx.text(svg, ctx.fmt(g.t, { unit: false, digits: 0 }), { x: best.x, y: best.y, size: labelSize, cls: 'viz-value', anchor: 'middle', keep: false });
      tx.style.paintOrder = 'stroke'; tx.style.stroke = 'var(--bg)'; tx.style.strokeWidth = '5px'; tx.style.strokeLinejoin = 'round';
      late.push(tx);
    });

    // 테두리와 축 눈금
    const frame = ctx.el('rect', { class: 'viz-hair', x: left, y: top, width: pw, height: ph, rx: 2 });
    const tickVals = [0, 0.25, 0.5, 0.75, 1];
    tickVals.forEach((v) => {
      const s = String(v);
      late.push(ctx.text(svg, s, { x: left + v * pw, y: bottom + fs * 0.95, size: fs, cls: 'viz-tick', anchor: v === 0 ? 'start' : v === 1 ? 'end' : 'middle', keep: false }));
      late.push(ctx.text(svg, s, { x: left - fs * 0.45, y: bottom - v * ph, size: fs, cls: 'viz-tick', anchor: 'end', keep: false }));
    });
    const xn = d.xName === undefined ? '온도 →' : d.xName, yn = d.yName === undefined ? '농도 ↑' : d.yName;
    if (xn) {
      // 이름: 0.75와 1 눈금 사이 같은 줄. 자리가 없으면 0.75 눈금 이름을 비움
      const xw = ctx.measure(xn, { size: fs, cls: 'viz-label' }), tw = ctx.measure('0.75', { size: fs, cls: 'viz-tick' });
      if (pw * 0.25 - tw / 2 - ctx.measure('1', { size: fs, cls: 'viz-tick' }) > xw + fs * 0.8) late.push(ctx.text(svg, xn, { x: left + pw * 0.875, y: bottom + fs * 0.95, size: fs, cls: 'viz-label', anchor: 'middle', keep: false }));
      else {
        const i75 = late.findIndex((t) => t.textContent === '0.75' && +t.getAttribute('y') > bottom);
        if (i75 >= 0) late.splice(i75, 1)[0].remove();
        late.push(ctx.text(svg, xn, { x: left + pw * 0.75, y: bottom + fs * 0.95, size: fs, cls: 'viz-label', anchor: 'middle', keep: false }));
      }
    }
    if (yn) {
      const yt = ctx.text(svg, yn, { x: left + fs * 0.6, y: top + fs * 0.95, size: fs, cls: 'viz-label', keep: false });
      yt.style.paintOrder = 'stroke'; yt.style.stroke = 'var(--bg)'; yt.style.strokeWidth = '5px'; yt.style.strokeLinejoin = 'round';
      late.push(yt);
    }

    // 둘째 봉우리: 마디 + 이름표
    if (sk >= 0) {
      const sx = PX((sk % dx) + 0.5), sy = PY(Math.floor(sk / dx) + 0.5);
      const nd = ctx.el('g');
      ctx.el('circle', { class: 'viz-node', cx: sx, cy: sy, r: 6 }, nd);
      ctx.el('circle', { class: 'viz-core', cx: sx, cy: sy, r: 2.5 }, nd);
      late.push(nd);
      const sl = (d.secondLabel === undefined ? '둘째 봉우리 ' : d.secondLabel) + ctx.fmt(values[sk], { unit, digits: 0 });
      const tx = ctx.text(svg, sl, { x: sx, y: sy + fs * 1.3, size: fs, cls: 'viz-label', anchor: 'middle', keep: false });
      tx.style.paintOrder = 'stroke'; tx.style.stroke = 'var(--bg)'; tx.style.strokeWidth = '5px'; tx.style.strokeLinejoin = 'round';
      late.push(tx);
    }

    // 강조: 최댓값 칸에서 내린 줄기 + 받침. 받침은 봉우리 아래 낮은 쪽(판 아래)에
    const plH = ctx.clamp(ph * 0.19, fs * 3.2, fs * 4.6);
    const plW = Math.min(fs * 15, pw * 0.42);
    const plx = ctx.clamp(P.x - plW / 2, left + fs * 0.4, right - plW - fs * 0.4);
    const ply = bottom - plH - fs * 0.5;
    const sw = ctx.clamp(fs * 0.45, 6, 9);
    const sy0 = P.y;
    let face, num;
    if (ply - sy0 > fs * 1.2) {
      face = ctx.focusFill(svg, { stem: { x: P.x - sw / 2, y: sy0, w: sw, h: ply - sy0 }, plinth: { x: plx, y: ply, w: plW, h: plH }, side: 'bottom', r: 12, fillet: 10 }, { dir: 'y' });
    } else {
      face = ctx.focusFill(svg, { x: plx, y: Math.max(top, P.y - plH / 2), w: plW, h: plH, r: 12 }, { dir: 'x' });
      face.vizPlinth = { x: plx, y: Math.max(top, P.y - plH / 2), w: plW, h: plH };
    }
    const pl = d.peakLabel === undefined ? '최고 반응 지수' : d.peakLabel;
    num = ctx.numberIn(svg, { box: face.vizPlinth, value: vmax, unit, digits: 1, label: pl || undefined, sub: `온도 ${(pkx / (dx - 1)).toFixed(2)} · 농도 ${(1 - pky / (dy - 1)).toFixed(2)}`, on: face, out: 'none', kind: 'diagram', shrink: true });
    if (!num.g) num = ctx.numberIn(svg, { box: face.vizPlinth, value: vmax, unit, digits: 1, on: face, out: 'none', min: ctx.fs(16) });
    const pn = ctx.el('g');
    ctx.el('circle', { class: 'viz-node', cx: P.x, cy: P.y, r: 8 }, pn);
    ctx.el('circle', { class: 'viz-on-dot', cx: P.x, cy: P.y, r: 3.2 }, pn).style.fill = 'var(--mark-focus)';

    // 겹 순서
    [cp, fills, lines, frame].concat(late, [face, num && num.g, pn]).forEach((e) => { if (e) svg.appendChild(e); });

    const t0 = ctx.enter([fills, lines], { kind: 'fade', duration: 520 });
    const t1 = ctx.enter(face, { kind: 'grow', axis: 'y', origin: 'top', delay: Math.max(0, t0 - 200), duration: 480 });
    ctx.enter([num && num.g, pn], { kind: 'fade', delay: t1 - 150, duration: 360 });
    ctx.enter(late.concat([frame]), { kind: 'fade', delay: 120, duration: 360 });
  }
});
