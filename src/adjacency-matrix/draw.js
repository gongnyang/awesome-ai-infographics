/* 인접 행렬: 노드 × 노드 칸을 짙기로 칠하고(같은 영역끼리 이웃하게 정렬), 대각선 밖 짙은 칸 덩어리를 강조 면으로 덮은 뒤
   옅은 깔때기로 오른쪽 큰 확대 면에 이어 그 덩어리의 칸 값과 합계를 크게 넣음. 킷 v1.2 */
VIZ.define({
  schema: { rows: { min: 2, max: 40, row: { label: 'text', values: 'list' } } },
  fields: { groups: 'list?', block: 'any?' },
  draw(ctx, d) {
    const { W, H } = ctx;
    const fs = ctx.fs(16);
    const n = d.rows.length;
    const labels = d.rows.map((r) => r.label);
    const at = (s) => labels.indexOf(String(s));
    const V = d.rows.map((r) => labels.map((_, j) => {
      const raw = Array.isArray(r.values) ? r.values[j] : null;
      const x = Number(raw);
      return raw === null || raw === undefined || raw === '' || !Number.isFinite(x) ? null : Math.max(0, x);
    }));
    let total = 0, max = 0;
    V.forEach((row, i) => row.forEach((v, j) => { if (v === null || i === j) return; total += v; if (v > max) max = v; }));
    if (!(max > 0)) return ctx.empty('대각선 밖 칸 값이 모두 0');

    // 덩어리: block 지정(행 시작·끝, 열 시작·끝 이름), 없거나 틀리면 대각선과 안 겹치는 칸 묶음 가운데 합이 가장 큰 것
    const sumOf = (r0, r1, c0, c1) => { let s = 0; for (let i = r0; i <= r1; i++) for (let j = c0; j <= c1; j++) if (i !== j && V[i][j] !== null) s += V[i][j]; return s; };
    let B = null;
    const bk = d.block && typeof d.block === 'object' ? d.block : null;
    if (bk && Array.isArray(bk.rows) && Array.isArray(bk.cols)) {
      const r0 = at(bk.rows[0]), r1 = at(bk.rows[1] !== undefined ? bk.rows[1] : bk.rows[0]);
      const c0 = at(bk.cols[0]), c1 = at(bk.cols[1] !== undefined ? bk.cols[1] : bk.cols[0]);
      if (r0 >= 0 && r1 >= r0 && c0 >= 0 && c1 >= c0 && (r1 < c0 || c1 < r0)) B = { r0, r1, c0, c1 };
    }
    if (!B) {
      const sz = Math.max(1, Math.min(3, Math.floor(n / 2)));
      let best = -1;
      for (let r0 = 0; r0 + sz <= n; r0++) for (let c0 = 0; c0 + sz <= n; c0++) {
        const r1 = r0 + sz - 1, c1 = c0 + sz - 1;
        if (!(r1 < c0 || c1 < r0)) continue;
        const s = sumOf(r0, r1, c0, c1);
        if (s > best) { best = s; B = { r0, r1, c0, c1 }; }
      }
    }
    if (!B) return ctx.empty('대각선 밖 덩어리가 없음');
    const bSum = sumOf(B.r0, B.r1, B.c0, B.c1);
    const nr = B.r1 - B.r0 + 1, nc = B.c1 - B.c0 + 1;

    // 영역 묶음(머리 이름)
    const groups = [];
    (Array.isArray(d.groups) ? d.groups : []).forEach((g) => {
      if (!g || typeof g !== 'object') return;
      const a = at(g.from), b = at(g.to);
      if (a < 0 || b < a || typeof g.name !== 'string') return;
      if (groups.some((q) => !(b < q.a || a > q.b))) return;
      groups.push({ name: g.name, a, b });
    });
    const groupOf = (i) => groups.find((g) => i >= g.a && i <= g.b);
    const nameSpan = (a, b) => { const g = groupOf(a); return g && g === groupOf(b) && g.a <= a && g.b >= b ? g.name : (a === b ? labels[a] : `${labels[a]}–${labels[b]}`); };

    // 판 나눔: 왼쪽 행렬(행 이름 + 칸), 오른쪽 확대 면
    const ls = fs, lsF = ctx.fs(fs * 1.06);
    const gapF = ctx.clamp(W * 0.05, fs * 1.5, fs * 4);
    let hd = groups.length ? fs * 2 : fs * 0.5;
    let gw = ctx.clamp(Math.max(...labels.map((s, i) => ctx.measure(s, { size: i >= B.r0 && i <= B.r1 ? lsF : ls, cls: 'viz-label is-focus' }))) + fs * 0.8, fs * 3, W * 0.17);
    let side = Math.max(fs * 4, Math.min(H - hd, (W - gw) * 0.5));
    // 좁은 판: 확대 면 자리가 모자라면 이름을 빼고 행렬만(덩어리 이름은 확대 면이 말함)
    const compact = W - gw - side - gapF < fs * 13 || side / n < lsF * 1.05;
    if (compact) { hd = 0; gw = 0; side = Math.max(fs * 4, Math.min(H, W * 0.55)); }
    const cell = side / n, gap = ctx.clamp(cell * 0.08, 1, 3);
    const mx = gw, my = compact ? (H - side) / 2 : hd;
    const rad = Math.min(parseFloat(ctx.css('--mark-radius')) || 0, cell * 0.25);
    const vsz = ctx.fs(Math.min(fs * 0.9, cell * 0.5));
    const showVal = cell >= vsz * 1.25;
    const cx = (j) => mx + j * cell, cy = (i) => my + i * cell;

    // 덩어리 사각형과 확대 면 자리
    const bx = cx(B.c0) + gap / 2, by = cy(B.r0) + gap / 2, bw = nc * cell - gap, bh = nr * cell - gap;
    const pX = mx + side + gapF, pW = W - pX;
    const pH = ctx.clamp(H * 0.8, Math.min(H, bh * 1.2), H);
    const pY = ctx.clamp(by + bh / 2 - pH / 2, 0, H - pH);

    // 1) 깔때기(옅은 면): 덩어리 오른쪽 끝 → 확대 면 왼쪽
    const funnel = ctx.focusFill(ctx.svg, { d: `M${bx + bw} ${by}L${pX} ${pY}L${pX} ${pY + pH}L${bx + bw} ${by + bh}Z` }, { soft: true, dir: 'x' });

    // 2) 칸
    const cells = [], vals = [];
    V.forEach((row, i) => row.forEach((v, j) => {
      const inB = i >= B.r0 && i <= B.r1 && j >= B.c0 && j <= B.c1;
      if (inB) return;
      const x = cx(j) + gap / 2, y = cy(i) + gap / 2, w = cell - gap;
      if (i === j) { cells.push(ctx.el('rect', { class: 'viz-row', x, y, width: w, height: w, rx: rad })); return; }
      const q = v ? Math.sqrt(v / max) : 0;
      const k = v ? ctx.clamp(4 - Math.floor(q * 5), 0, 4) : 4;
      cells.push(ctx.el('rect', { class: ctx.step(k), x, y, width: w, height: w, rx: rad, opacity: v ? 1 : 0.55 }));
      if (!showVal || !v) return;
      const t = ctx.fmt(v, { unit: false, digits: 0 });
      if (ctx.measure(t, { size: vsz, cls: 'viz-in-value' }) > w - 2) return;
      vals.push(ctx.text(ctx.svg, t, { x: x + w / 2, y: y + w / 2, size: vsz, cls: 'viz-in-value on-s' + (k + 1), anchor: 'middle', keep: false }));
    }));

    // 3) 덩어리 강조 면 + 칸 값
    const bface = ctx.focusFill(ctx.svg, { x: bx, y: by, w: bw, h: bh, r: rad * 1.5 }, { dir: 'x' });
    for (let i = B.r0; i <= B.r1; i++) for (let j = B.c0; j <= B.c1; j++) {
      const v = V[i][j];
      if (!showVal || !v) continue;
      const t = ctx.fmt(v, { unit: false, digits: 0 }), x = cx(j) + cell / 2, y = cy(i) + cell / 2;
      if (ctx.measure(t, { size: vsz, cls: 'viz-in-value' }) > cell - gap - 2) continue;
      vals.push(ctx.text(ctx.svg, t, { x, y, size: vsz, cls: 'viz-in-value ' + ctx.onClass(bface, x, y), anchor: 'middle', keep: false }));
    }

    // 4) 확대 면: 덩어리 칸을 크게(이름·값), 왼쪽에 합계
    const face = ctx.focusFill(ctx.svg, { x: pX, y: pY, w: pW, h: pH, r: Math.max(rad * 2, fs * 0.4) }, { dir: 'x' });
    const pad = ctx.clamp(Math.min(pW, pH) * 0.07, 10, 28);
    const ms = ctx.fs(fs * 0.95), mv = ctx.fs(fs * 1.25);
    const rowW = Math.max(...Array.from({ length: nr }, (_, k) => ctx.measure(labels[B.r0 + k], { size: ms, cls: 'viz-in-sub' })));
    const colW = Math.max(...Array.from({ length: nc }, (_, k) => ctx.measure(labels[B.c0 + k], { size: ms, cls: 'viz-in-sub' })));
    const mcell = Math.max(colW + ms * 0.8, mv * 2.6);
    const gridW = rowW + ms * 0.8 + mcell * nc, gridH = ms * 1.8 + mcell * 0.78 * nr;
    const mini = [];
    let numBox = { x: pX, y: pY, w: pW, h: pH };
    const gridFits = gridW <= pW * 0.56 && gridH <= pH - pad * 2;
    if (gridFits) {
      const gx = pX + pW - pad - gridW, gy = pY + pad;
      const ch = mcell * 0.78;
      for (let k = 0; k < nc; k++) {
        const x = gx + rowW + ms * 0.8 + mcell * (k + 0.5);
        mini.push(ctx.text(ctx.svg, labels[B.c0 + k], { x, y: gy + ms * 0.7, size: ms, cls: 'viz-in-sub ' + ctx.onClass(face, x, gy), anchor: 'middle', keep: false }));
      }
      for (let r = 0; r < nr; r++) {
        const y = gy + ms * 1.8 + ch * (r + 0.5);
        mini.push(ctx.text(ctx.svg, labels[B.r0 + r], { x: gx + rowW, y, size: ms, cls: 'viz-in-sub ' + ctx.onClass(face, gx, y), anchor: 'end', keep: false }));
        for (let k = 0; k < nc; k++) {
          const v = V[B.r0 + r][B.c0 + k], x0 = gx + rowW + ms * 0.8 + mcell * k;
          const tile = ctx.el('rect', { x: x0 + 2, y: y - ch / 2 + 2, width: mcell - 4, height: ch - 4, rx: Math.min(6, ch * 0.15), opacity: v ? (0.1 + 0.22 * Math.sqrt(v / max)).toFixed(3) : 0.05 });
          tile.style.fill = 'var(--on-focus)';
          mini.push(tile);
          if (v !== null) mini.push(ctx.text(ctx.svg, ctx.fmt(v, { unit: false, digits: 0 }), { x: x0 + mcell / 2, y, size: mv, cls: 'viz-in-value ' + ctx.onClass(face, x0 + mcell / 2, y), anchor: 'middle', keep: false }));
        }
      }
      numBox = { x: pX, y: pY, w: pW - gridW - pad, h: pH };
    }
    const base = { box: numBox, value: bSum, digits: 0, unit: d.unit || '', on: face, out: 'none', align: 'bl' };
    let res = ctx.numberIn(ctx.svg, { ...base, label: `${nameSpan(B.r0, B.r1)} → ${nameSpan(B.c0, B.c1)}`, sub: total ? `전체 호출의 ${Math.round(ctx.div(bSum * 100, total))}%` : undefined });
    if (!res.g) res = ctx.numberIn(ctx.svg, { ...base, min: ctx.fs(20) });
    if (!res.g) res = ctx.numberIn(ctx.svg, { ...base, label: undefined, unit: '', min: ctx.fs(20) });   // 단위가 너무 길면 숫자만

    // 5) 행 이름, 영역 이름(열 머리). 좁은 판에서는 뺌
    const heads = [];
    if (!compact) {
      const roomy = cell >= lsF * 1.05;
      labels.forEach((s, i) => {
        const f = i >= B.r0 && i <= B.r1, sz = f ? lsF : ls;
        if (!roomy) return;
        heads.push(ctx.text(ctx.svg, s, { x: mx - fs * 0.5, y: cy(i) + cell / 2, size: sz, cls: f ? 'viz-label is-focus' : 'viz-label', anchor: 'end', maxW: gw - fs * 0.6 }));
      });
      if (!roomy) heads.push(ctx.text(ctx.svg, nameSpan(B.r0, B.r1), { x: mx - fs * 0.5, y: (cy(B.r0) + cy(B.r1 + 1)) / 2, size: lsF, cls: 'viz-label is-focus', anchor: 'end', maxW: gw - fs * 0.6 }));
      // 열 머리: 덩어리 열의 영역 먼저, 겹치지 않고 글자가 다 들어가는 것만(덩어리 열 영역은 이웃 폭까지 씀)
      const used = [];
      groups.map((g) => ({ g, f: !(g.b < B.c0 || g.a > B.c1) })).sort((p, q) => q.f - p.f).forEach(({ g, f }) => {
        const sz = f ? lsF : ls, cls = f ? 'viz-label is-focus' : 'viz-label';
        const w = ctx.measure(g.name, { size: sz, cls }), span = (g.b - g.a + 1) * cell - gap;
        if (!f && w > span) return;
        const c = ctx.clamp(cx(g.a) + (g.b - g.a + 1) * cell / 2, mx + w / 2, mx + side - w / 2);
        const r = { x0: c - w / 2 - fs * 0.3, x1: c + w / 2 + fs * 0.3 };
        if (used.some((q) => r.x0 < q.x1 && q.x0 < r.x1)) return;
        used.push(r);
        heads.push(ctx.text(ctx.svg, g.name, { x: c, y: hd * 0.45, size: sz, cls, anchor: 'middle', keep: false }));
      });
    }

    const t0 = ctx.enter(cells, { kind: 'fade', delay: 40, stagger: Math.min(3, 400 / Math.max(1, cells.length)), duration: 300 });
    const t1 = ctx.enter(bface, { kind: 'fade', delay: 200, duration: 420 });
    const t2 = ctx.enter(funnel, { kind: 'fade', delay: t1 - 120, duration: 420 });
    const t3 = ctx.enter(face, { kind: 'fade', delay: t2 - 300, duration: 480, dx: -12 });
    ctx.enter(res && res.g, { kind: 'fade', delay: t3 - 200, duration: 380, dy: 8 });
    ctx.enter(mini, { kind: 'fade', delay: t3 - 160, duration: 380 });
    ctx.enter([...vals, ...heads], { kind: 'fade', delay: Math.min(t0, 700) - 160, duration: 360 });
  }
});
