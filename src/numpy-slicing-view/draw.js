/* NumPy 슬라이스의 뷰와 복사(정밀 표식). 원본 배열은 흰 면 칸, 자른 구간은 가는 테 캡슐(복사 쪽은 점선 윤곽).
   오른쪽에 같은 줄 높이로 뷰 v·복사본 c 띠. v[0] 대입은 행 사이 홈을 따라 원본 칸으로 되돌아가는 그라디언트 관,
   그 원본 칸 하나가 강조 면이고 안에 바뀐 값. 복사본은 아래 홈의 점선 관으로 한 번 복사만 받고 원본은 그대로.
   판 아래에는 평평한 메모리 버퍼(원본·뷰가 같이 쓰는 25칸 + 복사본 전용 칸). 킷 v1.4 */
VIZ.define({
  schema: { rows: { min: 2, max: 6, row: { label: 'text', values: 'list' } } },
  fields: { viewRow: 'num', copyRow: 'num', startCol: 'num', stopCol: 'num', replacement: 'num' },
  draw(ctx, d) {
    const { svg, W, H } = ctx;
    const R = d.rows.length;
    const C = Math.min(6, Math.max(...d.rows.map((r) => (Array.isArray(r.values) ? r.values.length : 0))));
    const { viewRow: vr, copyRow: cr, startCol: c0, stopCol: c1, replacement: rep } = d;
    if (!(C >= 2) || ![vr, cr, c0, c1].every(Number.isInteger) || vr === cr || Math.min(vr, cr, c0) < 0 ||
        Math.max(vr, cr) >= R || c1 <= c0 || c1 > C || !Number.isFinite(rep)) return ctx.empty('배열 범위 확인');
    const cell = (i, j) => { const v = d.rows[i].values[j]; return Number.isFinite(v) ? v : null; };
    const fmtV = (v) => (v === null ? '–' : ctx.fmt(v, { unit: false }));
    const fs = ctx.fs(15), fsS = ctx.fs(13);
    const K = c1 - c0;
    const narrow = W < 560;

    // 자리: 위 머리, 가운데 배열 + 오른쪽 띠, 아래 메모리 버퍼
    const headH = fs * 2.3, colIdxH = fs * 1.5;
    const showBuf = H >= fs * 22;
    const bufH = showBuf ? fs * 4.4 : 0;
    const idxW = fs * 1.6;
    const linkW = narrow ? fs * 1.6 : fs * 3.2;
    const tailW = narrow ? 0 : fs * 0.5;
    let ch = (H - headH - colIdxH - bufH - fs * 0.6) / R;
    let cw = (W - idxW - linkW - tailW) / (C + K * 0.92);
    cw = Math.min(cw, ch * 1.6);
    ch = Math.min(ch, cw * 0.95, fs * 6.5);
    if (cw < fs * 1.9 || ch < fs * 1.5) return ctx.empty('판이 좁아 배열 칸을 못 그림');
    const oy = Math.max(0, (H - (headH + colIdxH + R * ch + bufH + fs * 0.6)) / 2);
    const gx = idxW, gy = oy + headH + colIdxH;
    const gp = ctx.clamp(Math.min(cw, ch) * 0.12, 4, 9);
    const xOf = (j) => gx + j * cw, yOf = (i) => gy + i * ch;
    const gR = gx + C * cw, gB = gy + R * ch;
    const sx = gR + linkW, scw = cw * 0.92;
    const rad = ctx.clamp(ch * 0.14, 3, 8);
    const vS = ctx.clamp(ch * 0.36, fs, fs * 1.6);

    const cells = [], caps = [], strips = [], pipes = [], labels = [], buf = [];

    // 머리
    labels.push(ctx.text(svg, '원본 a', { x: gx, y: oy + headH * 0.62, size: ctx.fs(17), cls: 'viz-label' }));
    labels.push(ctx.text(svg, `a.shape (${R}, ${C})`, { x: gx + ctx.measure('원본 a', { size: ctx.fs(17), cls: 'viz-label' }) + fs * 0.7, y: oy + headH * 0.62, size: fsS, cls: 'viz-tick viz-mono' }));
    for (let j = 0; j < C; j++) labels.push(ctx.text(svg, String(j), { x: xOf(j) + cw / 2, y: gy - fs * 0.7, size: fsS, cls: j >= c0 && j < c1 ? 'viz-label viz-mono' : 'viz-tick viz-mono', anchor: 'middle' }));
    for (let i = 0; i < R; i++) labels.push(ctx.text(svg, String(i), { x: idxW - fs * 0.6, y: yOf(i) + ch / 2, size: fsS, cls: i === vr || i === cr ? 'viz-label viz-mono' : 'viz-tick viz-mono', anchor: 'end' }));

    // 칸: 흰 면 + 값. 강조 칸(a[vr, c0])은 비움
    const inBox = (x, y, w, h) => ({ x: x + gp, y: y + gp, w: w - gp * 2, h: h - gp * 2 });
    for (let i = 0; i < R; i++) for (let j = 0; j < C; j++) {
      if (i === vr && j === c0) continue;
      const b = inBox(xOf(j), yOf(i), cw, ch), g = ctx.el('g');
      const inSl = j >= c0 && j < c1 && (i === vr || i === cr);
      // 자른 구간: 뷰 쪽은 옅은 톤 칸, 복사 쪽은 점선 테 칸
      const r = ctx.el('rect', { class: inSl && i === vr ? 'viz-cap' : 'viz-box', x: b.x, y: b.y, width: b.w, height: b.h, rx: rad }, g);
      if (inSl && i === cr) r.style.strokeDasharray = '3 3';
      const t = fmtV(cell(i, j));
      if (ctx.measure(t, { size: vS, cls: 'viz-in-value' }) <= b.w - 4) ctx.text(g, t, { x: b.x + b.w / 2, y: b.y + b.h / 2, size: vS, cls: 'viz-in-value on-bg', anchor: 'middle', keep: false });
      cells.push(g);
    }

    // 오른쪽 띠: 뷰 v(같은 줄), 복사본 c(같은 줄)
    const strip = (i, name, code, isView) => {
      const y = yOf(i);
      const vals = Array.from({ length: K }, (_, k) => cell(i, c0 + k));
      vals[0] = rep;
      for (let k = 0; k < K; k++) {
        const b = inBox(sx + k * scw, y, scw, ch), g = ctx.el('g');
        const r = ctx.el('rect', { class: isView ? 'viz-box is-lift' : 'viz-box', x: b.x, y: b.y, width: b.w, height: b.h, rx: rad }, g);
        if (!isView) r.style.strokeDasharray = '3 3';
        const t = fmtV(vals[k]);
        if (ctx.measure(t, { size: vS, cls: 'viz-in-value' }) <= b.w - 4) ctx.text(g, t, { x: b.x + b.w / 2, y: b.y + b.h / 2, size: vS, cls: k === 0 ? 'viz-in-value on-bg is-focus' : 'viz-in-value on-bg', anchor: 'middle', keep: false });
        strips.push(g);
      }
      // 이름(띠 위, 홈 위쪽 칸 자리). 좁으면 코드만
      const compact = ch < fs * 2.8;
      const ly = y - (compact ? fs * 0.6 : fs * 1.9);
      if (!narrow && !compact) labels.push(ctx.text(svg, `${isView ? 'v' : 'c'}[0] = ${fmtV(rep)}`, { x: sx + K * scw - gp, y: y - fs * 0.5, size: fsS, cls: isView ? 'viz-label is-focus viz-mono' : 'viz-tick viz-mono', anchor: 'end' }));
      const nm = ctx.measure(name, { size: fs, cls: 'viz-label' });
      if (!narrow) labels.push(ctx.text(svg, name, { x: sx + gp, y: ly, size: fs, cls: isView ? 'viz-label is-focus' : 'viz-label' }));
      labels.push(ctx.text(svg, code, { x: sx + gp + (narrow ? 0 : nm + fs * 0.6), y: ly, size: fsS, cls: 'viz-tick viz-mono', maxW: W - sx - gp - (narrow ? 0 : nm + fs * 0.6) }));
    };
    strip(vr, '뷰', `v = a[${vr}, ${c0}:${c1}]`, true);
    strip(cr, '복사본', `c = a[${cr}, ${c0}:${c1}].copy()`, false);

    // 강조: 원본 a[vr, c0] 칸
    const fb = { x: xOf(c0) + gp * 0.6, y: yOf(vr) + gp * 0.6, w: cw - gp * 1.2, h: ch - gp * 1.2 };
    const face = ctx.focusFill(svg, { ...fb, r: rad }, { dir: 'y' });
    const num = ctx.numberIn(svg, { box: fb, value: rep, on: face, align: 'center', kind: 'diagram', out: 'none', min: ctx.fs(12), max: Math.max(ctx.fs(18), fb.h * 0.62) });
    if (!num.g) num.g = ctx.text(svg, fmtV(rep), { x: fb.x + fb.w / 2, y: fb.y + fb.h / 2, size: Math.min(vS, fb.h * 0.8), cls: 'viz-in-value ' + ctx.onClass(face, fb.x + fb.w / 2, fb.y + fb.h / 2), anchor: 'middle' });

    // 뷰 쓰기 → 원본: v[0] 위에서 행 사이 홈(vr-1 과 vr 사이)을 따라 a[vr, c0] 위로 내려오는 관
    const ah = ctx.fs(9);
    const gutT = yOf(vr);           // 홈: 강조 행 위쪽 틈
    const vx = sx + scw / 2, fx = xOf(c0) + cw / 2;
    const vTop = yOf(vr) + gp;
    const rr = Math.min(gp * 1.4, 10);
    const wd = `M${vx},${vTop - 2}L${vx},${gutT + rr}Q${vx},${gutT} ${vx - rr},${gutT}L${fx + rr},${gutT}Q${fx},${gutT} ${fx},${gutT + rr}L${fx},${fb.y - ah * 0.8 - 1}`;
    const wp = ctx.el('path', { class: 'viz-pipe', d: wd });
    wp.style.stroke = ctx.focusStroke({ x1: vx, y1: 0, x2: fx, y2: 0 });
    wp.style.strokeWidth = 2.6;
    pipes.push(wp);
    pipes.push(ctx.arrowHead(svg, { x: fx, y: fb.y - 1, dir: 'down', size: ah, cls: 'viz-arrow is-focus', fill: wp.style.stroke }));

    // 복사: 자른 구간 아래 홈을 따라 복사본 띠 밑으로 들어가는 점선 관
    const gutB = yOf(cr + 1);
    const cx0 = xOf(c0 + Math.floor((K - 1) / 2)) + cw / 2, cx1 = sx + K * scw / 2;
    const cd = `M${cx0},${yOf(cr) + ch - gp}L${cx0},${gutB - rr}Q${cx0},${gutB} ${cx0 + rr},${gutB}L${cx1 - rr},${gutB}Q${cx1},${gutB} ${cx1},${gutB - rr}L${cx1},${yOf(cr) + ch - gp + ah * 0.8 + 1}`;
    pipes.push(ctx.el('path', { class: 'viz-pipe r3 is-dash', d: cd }));
    pipes.push(ctx.arrowHead(svg, { x: cx1, y: yOf(cr) + ch - gp + 1, dir: 'up', size: ah, cls: 'viz-arrow' }));
    if (!narrow) {
      const t0 = cell(cr, c0);
      labels.push(ctx.text(svg, `원본 a[${cr}, ${c0}]은 ${fmtV(t0)} 그대로`, { x: sx + gp, y: gutB + fs * 1.35, size: fsS, cls: 'viz-tick', maxW: W - sx - gp }));
    }

    // 메모리 버퍼: 원본 R×C 칸이 한 줄로. 뷰 칸은 심, 강조 칸 자리는 굵은 심. 오른쪽에 복사본 전용 칸
    if (showBuf) {
      const by = gB + fs * 2.2, bh = fs * 1.15;
      const total = R * C, rowGap = fs * 0.5, copyGap = fs * 1.8;
      const avail = W - idxW - copyGap - (R - 1) * rowGap;
      const u = Math.min(avail / (total + K), fs * 2.2);
      let x = gx;
      const g0 = ctx.el('g');
      ctx.text(g0, '메모리', { x: idxW - fs * 0.6 + 0, y: by - fs * 0.5, size: fsS, cls: 'viz-tick' });
      for (let i = 0; i < R; i++) {
        for (let j = 0; j < C; j++) {
          const inView = i === vr && j >= c0 && j < c1;
          ctx.el('rect', { class: inView ? 'viz-box' : 'viz-cap', x: x + 1, y: by, width: u - 2, height: bh, rx: 3 }, g0);
          if (inView) ctx.el('circle', { class: 'viz-core', cx: x + u / 2, cy: by + bh / 2, r: Math.max(1.6, Math.min(u, bh) * (j === c0 ? 0.26 : 0.16)) }, g0);
          x += u;
        }
        if (i < R - 1) x += rowGap;
      }
      const shared = x;
      buf.push(g0);
      const g1 = ctx.el('g');
      x += copyGap;
      const cx = x;
      for (let k = 0; k < K; k++) {
        const r = ctx.el('rect', { class: 'viz-box', x: x + 1, y: by, width: u - 2, height: bh, rx: 3 }, g1);
        r.style.strokeDasharray = '3 2';
        x += u;
      }
      buf.push(g1);
      const ty = by + bh + fsS * 1.4;
      labels.push(ctx.text(svg, `a와 v가 같이 쓰는 ${R * C}칸`, { x: gx, y: ty, size: fsS, cls: 'viz-tick', maxW: shared - gx }));
      labels.push(ctx.text(svg, `c 전용 ${K}칸`, { x: x, y: ty, size: fsS, cls: 'viz-tick', anchor: 'end', maxW: x - cx + fs * 4 }));
    }

    const e1 = ctx.enter([...cells, ...caps, ...buf], { kind: 'fade', delay: 20, stagger: Math.min(10, 240 / Math.max(1, cells.length)), duration: 300 });
    const e2 = ctx.enter(strips, { kind: 'fade', delay: e1 - 160, stagger: 30, duration: 300 });
    const e3 = ctx.enter(face, { kind: 'fade', delay: e2 - 120, duration: 420 });
    if (num && num.g) ctx.enter(num.g, { kind: 'fade', delay: e3 - 200, dy: 6, duration: 360 });
    ctx.enter([...pipes, ...labels], { kind: 'fade', delay: e2 - 60, duration: 340 });
  }
});
