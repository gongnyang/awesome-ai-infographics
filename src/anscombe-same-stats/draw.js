/* 같은 통계, 다른 모양(앤스컴 콰르텟): 자료마다 흰 면 칸(가는 테) 하나에 작은 남색 점과 그 자료의 최소제곱 회귀선. 칸은 모두 같은 눈금.
   칸마다 평균점(x 평균, y 평균)을 흰 고리 + 남색 심으로 찍음. 회귀선은 모두 이 점을 지남.
   네 칸 아래 캡슐 받침 하나가 강조 표식이고 그 안에 네 자료가 같은 상관계수와 딸린 글(같은 평균·기울기).
   아랫줄 칸의 평균점에서 받침으로 선을 내림(칸 안은 가는 점선, 칸 밖은 받침으로 들어오는 그라디언트).
   accent 칸은 회귀선에서 가장 멀리 벗어난 점에 주의 고리. 킷 v1.4 */
VIZ.define({
  schema: { rows: { min: 1, max: 6, row: { label: 'text', x: 'list', y: 'list' } } },
  fields: { accent: 'text?', statLabel: 'text?', sameText: 'text?' },
  draw(ctx, d) {
    const { W, H } = ctx;
    const fs = ctx.fs(15), hs = ctx.fs(16);
    const fin = (v) => typeof v === 'number' && isFinite(v);

    // 자료별 점과 통계
    const sets = d.rows.map((r) => {
      const pts = [];
      const nn = Math.min(r.x.length, r.y.length, 60);
      for (let i = 0; i < nn; i++) if (fin(r.x[i]) && fin(r.y[i])) pts.push({ x: r.x[i], y: r.y[i] });
      const n = pts.length;
      const mx = ctx.div(pts.reduce((s, p) => s + p.x, 0), n), my = ctx.div(pts.reduce((s, p) => s + p.y, 0), n);
      const sxx = pts.reduce((s, p) => s + (p.x - mx) * (p.x - mx), 0);
      const syy = pts.reduce((s, p) => s + (p.y - my) * (p.y - my), 0);
      const sxy = pts.reduce((s, p) => s + (p.x - mx) * (p.y - my), 0);
      const b = ctx.div(sxy, sxx), a = my - b * mx;
      const rr = sxx > 0 && syy > 0 ? sxy / Math.sqrt(sxx * syy) : NaN;
      pts.forEach((p) => { p.res = Math.abs(p.y - (a + b * p.x)); });
      return { label: r.label, pts, n, mx, my, b, a, r: rr, ok: n >= 2 && sxx > 0 };
    });
    const n = sets.length;
    const good = sets.filter((s) => s.ok);

    // 같은 값 판정: 자료 사이 차이가 값 크기의 1%(최소 0.01) 이하면 같음
    const same = (vals) => {
      const v = vals.filter(fin);
      if (v.length < 1) return false;
      const lo = Math.min(...v), hi = Math.max(...v);
      return hi - lo <= Math.max(0.01, Math.abs((lo + hi) / 2) * 0.01);
    };
    const mean = (vals) => ctx.div(vals.reduce((s, v) => s + v, 0), vals.length);
    const f2 = (v) => ctx.fmt(v, { unit: false, digits: 2 });
    const rs = good.map((s) => s.r).filter(fin);
    let value = null;
    if (rs.length) value = same(rs) ? mean(rs) : `${f2(Math.min(...rs))}–${f2(Math.max(...rs))}`;
    const parts = [];
    if (good.length && same(good.map((s) => s.mx))) parts.push(`x 평균 ${f2(mean(good.map((s) => s.mx)))}`);
    if (good.length && same(good.map((s) => s.my))) parts.push(`y 평균 ${f2(mean(good.map((s) => s.my)))}`);
    if (good.length && same(good.map((s) => s.b))) parts.push(`기울기 ${f2(mean(good.map((s) => s.b)))}`);
    const allSame = rs.length && same(rs);
    const label = d.statLabel || (allSame ? '상관계수 r' : '상관계수 r 범위');
    const tail = d.sameText === undefined ? (good.length > 1 ? '모두 같음' : '') : d.sameText;
    const sub = parts.length ? `${parts.join(' · ')}${tail ? ' ' + tail : ''}` : undefined;

    // 공통 눈금
    const allP = sets.flatMap((s) => s.pts);
    if (!allP.length) { ctx.empty('점이 없음'); return; }
    const tx = ctx.ticks(...ctx.extent(allP.map((p) => p.x)), 4);
    const ty = ctx.ticks(...ctx.extent(allP.map((p) => p.y)), 4);
    const tf = (v) => ctx.fmt(v, { unit: false, digits: 1 });
    const yTickW = Math.max(...ty.values.map((v) => ctx.measure(tf(v), { size: fs, cls: 'viz-tick' }))) + fs * 0.7;
    const head1 = hs * 1.7, head2 = hs * 2.9, tickH = fs * 1.75, gapX = fs * 1.1, gapY = fs * 0.5;

    // 받침 캡슐(판 넓이 4분의 1 이하)과 칸 배치: 한 줄 | 두 줄 | 세 줄 중 칸이 가장 정사각에 가까운 것
    const capH = ctx.clamp(H * 0.2, fs * 3.4, H * 0.24);
    const capGap = fs * 1.5;
    const plan = (cols) => {
      const rowsN = Math.ceil(n / cols);
      const aw = W - yTickW, ah = H - capH - capGap;
      const cw = (aw - gapX * (cols - 1)) / cols;
      const ch = (ah - gapY * (rowsN - 1)) / rowsN;
      const two = sets.some((s) => ctx.measure(s.label, { size: hs, cls: 'viz-label' }) > cw);
      const headH = two ? head2 : head1;
      const bh = ch - headH - tickH;
      if (cw < fs * 4 || bh < fs * 2.6) return null;
      return { cols, rowsN, cw, ch, bh, two, headH, score: Math.min(cw, bh * 1.25) };
    };
    const cands = [n, Math.ceil(n / 2), Math.ceil(n / 3)].filter((c, i, a) => c >= 1 && a.indexOf(c) === i).map(plan).filter(Boolean);
    if (!cands.length) { ctx.empty('칸이 너무 좁음'); return; }
    const L = cands.reduce((m, c) => (c.score > m.score ? c : m));

    // 강조 표식: 칸 아래 캡슐 받침, 숫자는 그 안
    const capBox = { x: 0, y: H - capH, w: W, h: capH, r: Math.min(capH / 2, 18) };
    const face = ctx.focusFill(ctx.svg, capBox, { dir: 'x' });
    const inner = { x: capBox.r * 0.8, y: capBox.y, w: W - capBox.r * 1.6, h: capH };
    const num = value === null ? null : ctx.numberIn(ctx.svg, { box: inner, value, digits: 2, label, sub, on: face, out: 'none', shrink: true });

    // 칸
    const boxes = [], dots = [], lines = [], nodes = [], late = [], links = [], rings = [];
    const pad = ctx.clamp(L.bh * 0.06, 6, fs * 0.9);
    const rDot = ctx.clamp(Math.min(L.cw, L.bh) * 0.024, 3, 5.5);
    const ai = d.accent !== undefined && d.accent !== '' ? sets.findIndex((s) => s.label === d.accent) : -1;
    const halo = (t) => { t.style.paintOrder = 'stroke'; t.style.stroke = 'var(--bg)'; t.style.strokeWidth = '4px'; t.style.strokeLinejoin = 'round'; return t; };
    sets.forEach((s, i) => {
      const col = i % L.cols, row = Math.floor(i / L.cols);
      const cx = yTickW + col * (L.cw + gapX), cy = row * (L.ch + gapY);
      const bx = cx, by = cy + L.headH, bw = L.cw, bh = L.bh;
      boxes.push(ctx.el('rect', { class: 'viz-box', x: bx + 0.5, y: by + 0.5, width: bw - 1, height: bh - 1, rx: 8 }));
      const px0 = bx + pad, px1 = bx + bw - pad, py0 = by + bh - pad, py1 = by + pad;
      const X = ctx.linear([tx.lo, tx.hi], [px0, px1]);
      const Y = ctx.linear([ty.lo, ty.hi], [py0, py1]);
      late.push(ctx.text(ctx.svg, s.label, { x: bx, y: cy + (L.two ? hs * 1.25 : hs * 0.7), size: hs, cls: i === ai ? 'viz-label is-focus' : 'viz-label', maxW: L.cw, lines: L.two ? 2 : 1, lineHeight: 1.15, keep: false }));
      s.pts.forEach((p) => {
        const c = ctx.el('circle', { class: 'viz-core', cx: X(p.x), cy: Y(p.y), r: rDot });
        c.style.fillOpacity = '.62';
        dots.push(c);
      });
      if (s.ok) {
        // 회귀선: 칸 눈금 범위 안으로 자름
        let xa = tx.lo, xb = tx.hi;
        const yAt = (x) => s.a + s.b * x;
        if (s.b !== 0) {
          const xLo = (ty.lo - s.a) / s.b, xHi = (ty.hi - s.a) / s.b;
          xa = Math.max(xa, Math.min(xLo, xHi)); xb = Math.min(xb, Math.max(xLo, xHi));
        }
        if (xb > xa) {
          const ln = ctx.el('line', { class: 'viz-pipe r1', x1: X(xa), y1: Y(yAt(xa)), x2: X(xb), y2: Y(yAt(xb)) });
          ln.style.strokeWidth = '2px';
          lines.push(ln);
        }
        // 평균점: 흰 고리 + 남색 심. 아랫줄 칸은 여기서 받침으로 선을 내림
        const mxp = X(s.mx), myp = Y(s.my), rr = rDot * 1.7;
        if (row === L.rowsN - 1 || i + L.cols >= n) {
          const inside = ctx.el('line', { class: 'viz-pipe r3 is-dash', x1: mxp, y1: myp + rr, x2: mxp, y2: by + bh });
          inside.style.strokeWidth = '1.25px';
          links.push(inside);
          const out = ctx.el('line', { class: 'viz-pipe', x1: mxp, y1: by + bh, x2: mxp, y2: capBox.y + 1 });
          out.style.stroke = ctx.focusStroke({ x1: mxp, y1: by + bh, x2: mxp, y2: capBox.y });
          out.style.strokeWidth = '2px';
          links.push(out);
        }
        const nd = ctx.el('g');
        ctx.el('circle', { class: 'viz-node', cx: mxp, cy: myp, r: rr }, nd);
        ctx.el('circle', { class: 'viz-core', cx: mxp, cy: myp, r: rr * 0.42 }, nd);
        nodes.push(nd);
        if (i === ai && s.pts.length) {
          const far = s.pts.reduce((m, p) => (p.res > m.res ? p : m));
          const c = ctx.el('circle', { class: 'viz-warn is-line', cx: X(far.x), cy: Y(far.y), r: rDot * 2.1 });
          c.style.strokeWidth = '2px';
          rings.push(c);
        }
      }
      // 가로 눈금(칸마다, 받침으로 가는 선 위에 바탕색 테), 세로 눈금(첫 열만)
      let lastR = -1e9;
      tx.values.forEach((v) => {
        const t = tf(v), w = ctx.measure(t, { size: fs, cls: 'viz-tick' });
        const left = ctx.clamp(X(v) - w / 2, bx, bx + bw - w);
        if (left < lastR + fs * 0.35) return;
        lastR = left + w;
        late.push(halo(ctx.text(ctx.svg, t, { x: left, y: by + bh + tickH * 0.55, size: fs, cls: 'viz-tick', keep: false })));
      });
      if (col === 0) {
        let lastY = -1e9;
        ty.values.slice().reverse().forEach((v) => {
          const yy = Y(v);
          if (yy < lastY + fs * 1.2) return;
          lastY = yy;
          late.push(ctx.text(ctx.svg, tf(v), { x: bx - fs * 0.5, y: yy, size: fs, cls: 'viz-tick', anchor: 'end', keep: false }));
        });
      }
    });

    // 겹 순서: 칸 → 점 → 회귀선 → 연결선 → 평균점 → 고리 → 받침 → 숫자 → 글자
    const svg = ctx.svg;
    boxes.concat(dots, lines, links, nodes, rings, [face, num && num.g], late).forEach((el) => { if (el) svg.appendChild(el); });

    // 등장: 받침 → 숫자 → 칸·점 → 회귀선 → 평균점·연결선 → 글자
    const t0 = ctx.enter(face, { kind: 'grow', axis: 'x', origin: 'left', delay: 80, duration: 520 });
    ctx.enter(num && num.g, { kind: 'fade', delay: Math.max(0, t0 - 160), dy: 8, duration: 420 });
    ctx.enter(boxes, { kind: 'fade', delay: 60, duration: 300 });
    const td = ctx.enter(dots, { kind: 'fade', delay: t0 - 100, stagger: Math.min(8, 400 / Math.max(1, dots.length)), duration: 260 });
    const tl = ctx.enter(lines, { kind: 'draw', delay: td - 150, stagger: 90, duration: 520 });
    ctx.enter(links, { kind: 'draw', delay: tl - 200, duration: 420 });
    ctx.enter(nodes.concat(rings), { kind: 'fade', delay: tl - 200, duration: 320 });
    ctx.enter(late, { kind: 'fade', delay: t0 - 100, duration: 360 });
  }
});
