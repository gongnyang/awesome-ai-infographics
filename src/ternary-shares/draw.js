/* 세 몫 삼각 좌표: 정삼각형 안에 세 성분 비중(합 100)을 점으로 찍음. 10% 간격 세 방향 가는 격자, 변마다 20% 눈금, 꼭짓점 이름.
   첫 성분 과반 경계(50%)를 강조색 점선으로 긋고, 그 위 무리를 옅은 강조 띠로 감싼 뒤 무리 점만 강조색으로 칠함.
   무리 오른쪽 끝에서 뻗은 줄기와 숫자 받침이 한 몸인 강조 표식 안에 무리 건수. 비강조 점은 흰 고리 + 남색 심. 킷 v1.4 */
VIZ.define({
  schema: { rows: { min: 1, max: 100, row: { label: 'text', a: 'num', b: 'num', c: 'num' } } },
  fields: { axes: 'list', label: 'text?', cut: 'num?' },
  draw(ctx, d) {
    const { W, H, svg } = ctx;
    if (W < 160 || H < 120) return ctx.empty('그릴 자리가 너무 좁음');
    const axes = Array.isArray(d.axes) && d.axes.length === 3 ? d.axes : ['A', 'B', 'C'];
    const cut = Number.isFinite(d.cut) ? d.cut / 100 : 0.5;
    const ts = ctx.fs(14), ls = ctx.fs(16);

    const pw = ctx.clamp(W * 0.25, 136, 240), ph = ctx.clamp(H * 0.18, 56, 92);
    const topM = ls * 1.7, botM = ls * 2.6;
    const side = Math.max(60, Math.min((W - pw - ts * 4) * 0.98, (H - topM - botM) / 0.866));
    const th = side * 0.866;
    const left = Math.max(ts * 2.6, (W - pw - side) * 0.45);
    const A = [left + side / 2, topM], B = [left, topM + th], Cc = [left + side, topM + th];
    const at = (a, b, c) => { const s = a + b + c; return [(a * A[0] + b * B[0] + c * Cc[0]) / s, (a * A[1] + b * B[1] + c * Cc[1]) / s]; };
    const pts = d.rows.map((r) => {
      const s = r.a + r.b + r.c;
      if (!(s > 0)) return null;
      const [x, y] = at(r.a, r.b, r.c);
      return { x, y, a: r.a / s, row: r };
    }).filter(Boolean);
    if (!pts.length) return ctx.empty('세 성분 합이 0보다 커야 함');
    const on = pts.filter((p) => p.a > cut);

    // 판: 흰 면 + 가는 테, 10% 격자
    const frame = ctx.el('g');
    const tri = `M${A}L${B}L${Cc}Z`;
    const bg = ctx.el('path', { class: 'viz-box no-hair', d: tri }, frame);
    bg.style.opacity = '.9';
    for (let k = 1; k < 10; k += 1) {
      const t = k / 10;
      const segs = [[at(t, 1 - t, 0), at(t, 0, 1 - t)], [at(1 - t, t, 0), at(0, t, 1 - t)], [at(1 - t, 0, t), at(0, 1 - t, t)]];
      segs.forEach(([p, q]) => {
        const l = ctx.el('line', { class: 'viz-hair', x1: p[0], y1: p[1], x2: q[0], y2: q[1] }, frame);
        l.style.opacity = k === 5 ? '.9' : '.55';
      });
    }
    const edge = ctx.el('path', { class: 'viz-pipe r3', d: tri }, frame);
    edge.style.fill = 'none'; edge.style.strokeWidth = '1.25px';

    // 강조 무리 띠(옅은 면): 무리 볼록 껍질을 둥글게 부풀림
    const hullOf = (P) => {
      const s = P.map((p) => [p.x, p.y]).sort((u, v) => u[0] - v[0] || u[1] - v[1]);
      if (s.length < 3) return s;
      const cr = (o, a2, b2) => (a2[0] - o[0]) * (b2[1] - o[1]) - (a2[1] - o[1]) * (b2[0] - o[0]);
      const lo = [], up = [];
      for (const p of s) { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop(); lo.push(p); }
      for (const p of s.slice().reverse()) { while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], p) <= 0) up.pop(); up.push(p); }
      return lo.slice(0, -1).concat(up.slice(0, -1));
    };
    const dotR = ctx.clamp(side * 0.014, 4, 7.5);
    const band = ctx.el('g');
    let hull = [];
    if (on.length) {
      hull = hullOf(on);
      const hd = 'M' + hull.map((p) => p.map((v) => v.toFixed(1)).join(',')).join('L') + 'Z';
      const pad = dotR * 2.6;
      const f = ctx.el('path', { class: 'viz-soft', d: hd }, band);
      f.style.stroke = 'currentColor'; f.style.strokeWidth = pad * 2 + 'px'; f.style.strokeLinejoin = 'round';
      f.style.color = 'var(--mark-focus)'; f.style.fill = 'var(--mark-focus)'; f.style.opacity = '.12';
    }
    // 과반 경계
    const [c1, c2] = [at(cut, 1 - cut, 0), at(cut, 0, 1 - cut)];
    const cl = ctx.el('line', { class: 'viz-pipe', x1: c1[0], y1: c1[1], x2: c2[0], y2: c2[1] }, band);
    cl.style.stroke = 'var(--mark-focus)'; cl.style.strokeWidth = '1.5px'; cl.style.strokeDasharray = '5 4';

    // 눈금: 변마다 20% 간격(바깥쪽)
    const ticks = ctx.el('g');
    [20, 40, 60, 80].forEach((v) => {
      const t = v / 100;
      const spots = [
        [at(t, 1 - t, 0), `${v}`],  // 왼쪽 변: 첫 성분
        [at(0, t, 1 - t), `${v}`],  // 아랫변: 둘째 성분
        [at(1 - t, 0, t), `${v}`],  // 오른쪽 변: 셋째 성분
      ];
      spots.forEach(([p, s], k) => {
        const o = k === 0 ? [-0.87, -0.5] : k === 1 ? [0, 1] : [0.87, -0.5];
        const x = p[0] + o[0] * ts * 1.3, y = p[1] + o[1] * ts * 1.2 + ts * 0.35;
        ctx.text(ticks, s, { x, y, size: ts, cls: 'viz-tick', anchor: 'middle' });
      });
    });
    // 꼭짓점 이름
    ctx.text(ticks, `${axes[0]} %`, { x: A[0], y: A[1] - ls * 0.6, size: ls, cls: 'viz-label', anchor: 'middle', maxW: side * 0.5 });
    ctx.text(ticks, `${axes[1]} %`, { x: B[0], y: B[1] + ls * 2.0, size: ls, cls: 'viz-label', anchor: 'middle', maxW: Math.max(ls * 2, side * 0.2 - ts * 1.6) });
    ctx.text(ticks, `${axes[2]} %`, { x: Cc[0], y: Cc[1] + ls * 2.0, size: ls, cls: 'viz-label', anchor: 'middle', maxW: Math.max(ls * 2, side * 0.2 - ts * 1.6) });

    // 점
    const dots = ctx.el('g');
    pts.filter((p) => !(p.a > cut)).forEach((p) => {
      ctx.el('circle', { class: 'viz-node', cx: p.x, cy: p.y, r: dotR }, dots);
      ctx.el('circle', { class: 'viz-core', cx: p.x, cy: p.y, r: dotR * 0.42 }, dots);
    });
    const fdots = ctx.el('g');
    on.forEach((p) => {
      const c = ctx.el('circle', { cx: p.x, cy: p.y, r: dotR }, fdots);
      c.style.fill = 'var(--mark-focus)'; c.style.stroke = 'var(--box-fill)'; c.style.strokeWidth = '1.5px';
    });

    // 강조 표식: 무리 오른쪽 끝 → 가로 줄기 → 받침(판 오른쪽)
    let face = null;
    if (on.length) {
      const rx = Math.max(...hull.map((p) => p[0])) + dotR * 2.6;
      const yMid = hull.reduce((s, p) => s + p[1], 0) / hull.length;
      const px = W - pw - 4;
      const py = ctx.clamp(yMid - ph / 2, 4, H - ph - 4);
      const sh = ctx.clamp(H * 0.02, 7, 10);
      const sx = Math.min(rx, px - 10);
      face = ctx.focusFill(svg, { stem: { x: sx, y: ctx.clamp(yMid - sh / 2, py + 8, py + ph - 8 - sh), w: px + 1 - sx, h: sh }, plinth: { x: px, y: py, w: pw, h: ph }, side: 'right', r: 14, fillet: 8 }, { dir: 'x' });
      ctx.numberIn(svg, { box: face.vizPlinth, value: on.length, unit: '건', label: d.label || `${axes[0]} 과반`, on: face, align: 'split', out: 'none', min: ctx.fs(18), max: 76 });
      ctx.enter(face, { kind: 'grow', duration: 480 });
    }
    // 범례: 경계 점선 뜻(받침 아래)
    const leg = ctx.el('g');
    if (W >= 520) {
      const lx = W - pw - 4, ly = H - botM * 0.9;
      const l = ctx.el('line', { x1: lx, y1: ly, x2: lx + 22, y2: ly }, leg);
      l.style.stroke = 'var(--mark-focus)'; l.style.strokeWidth = '1.5px'; l.style.strokeDasharray = '5 4';
      ctx.text(leg, `${axes[0]} ${Math.round(cut * 100)}% 경계`, { x: lx + 30, y: ly, size: ts, cls: 'viz-tick' });
      ctx.el('circle', { class: 'viz-node', cx: lx + 11, cy: ly + ts * 1.7, r: dotR }, leg);
      ctx.el('circle', { class: 'viz-core', cx: lx + 11, cy: ly + ts * 1.7, r: dotR * 0.42 }, leg);
      ctx.text(leg, '점 하나 = 작업 한 건', { x: lx + 30, y: ly + ts * 1.7, size: ts, cls: 'viz-tick' });
    }

    ctx.enter(fdots, { kind: 'fade', duration: 420 });
    ctx.enter(band, { kind: 'fade', duration: 420 });
    ctx.enter(dots, { kind: 'fade', duration: 520 });
    ctx.enter(frame, { kind: 'fade', duration: 400 });
    ctx.enter(ticks, { kind: 'fade', duration: 400 });
    ctx.enter(leg, { kind: 'fade', duration: 400 });
  },
});
