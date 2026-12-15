/* 육각 묶음 산점도: 점 수천 개를 육각 칸에 모아 짙기로 보이고, 사용자가 가장 많이 든 무리(데이터 범위로 정한 큰 육각)를 강조 면으로 덮어 그 안에 사람 수. 킷 v1.2 */
VIZ.define({
  schema: {
    points: { min: 1, max: 20000, row: { x: 'num', y: 'num' } },
    marks: { min: 0, max: 2, row: { x: 'num', y: 'num', text: 'text' } }
  },
  fields: { xLabel: 'text?', yLabel: 'text?', focusLabel: 'text?', sub: 'text?', cols: 'num+?', reach: 'num+?' },
  draw(ctx, d) {
    const { W, H, narrow } = ctx;
    const pts = d.points;
    if (W < 80 || H < 80) return ctx.empty('그릴 자리가 너무 좁음');
    const fs = ctx.fs(15), S3 = Math.sqrt(3);

    // 값 범위와 눈금(0부터)
    const tx = ctx.ticks(...ctx.extent(pts.map((p) => p.x), { zero: true }), narrow ? 4 : 6);
    const ty = ctx.ticks(...ctx.extent(pts.map((p) => p.y), { zero: true }), narrow ? 4 : 5);
    const tickTxt = (v, t) => ctx.fmt(v, { unit: false, digits: t.step < 1 ? 1 : 0 });
    const yTickW = Math.max(...ty.values.map((v) => ctx.measure(tickTxt(v, ty), { size: fs, cls: 'viz-tick' })));
    const L = yTickW + fs * 0.8, R = W - fs * 0.4, T = fs * 1.9, B = H - fs * 2;
    if (R - L < 60 || B - T < 60) return ctx.empty('그릴 자리가 너무 좁음');
    const X = ctx.linear([tx.lo, tx.hi], [L, R]), Y = ctx.linear([ty.lo, ty.hi], [B, T]);

    // 가장 짙은 무리: 데이터 범위로 정한 큰 육각(가로 반지름 = x 폭의 reach, 세로 = y 폭의 reach×1.4)을 촘촘한 칸 위에서 옮겨 가며 사람이 가장 많이 드는 자리
    const reach = d.reach > 0 ? Math.min(d.reach, 0.4) : 0.17;
    const rx = (tx.hi - tx.lo) * reach, ry = (ty.hi - ty.lo) * reach * 1.4;
    const inHex = (u, v) => Math.abs(v) <= S3 / 2 && S3 * Math.abs(u) + Math.abs(v) <= S3;  // 납작한 육각(꼭짓점이 좌우)
    const G = 100, gx = (tx.hi - tx.lo) / G, gy = (ty.hi - ty.lo) / G;
    const grid = new Float64Array(G * G);
    pts.forEach((p) => {
      const i = ctx.clamp(Math.floor((p.x - tx.lo) / gx), 0, G - 1), j = ctx.clamp(Math.floor((p.y - ty.lo) / gy), 0, G - 1);
      grid[j * G + i] += 1;
    });
    const offs = [];
    const ki = Math.ceil(rx / gx), kj = Math.ceil(ry / gy);
    for (let a = -ki; a <= ki; a++) for (let b = -kj; b <= kj; b++) if (inHex(a * gx / rx, b * gy / ry)) offs.push([a, b]);
    const i0 = Math.ceil(rx / gx), i1 = G - 1 - i0, j0 = Math.ceil(ry * S3 / 2 / gy), j1 = G - 1 - j0;
    let peak = null;
    for (let j = Math.min(j0, j1); j <= Math.max(j0, j1); j++) for (let i = Math.min(i0, i1); i <= Math.max(i0, i1); i++) {
      let s = 0;
      for (let k = 0; k < offs.length; k++) { const a = i + offs[k][0], b = j + offs[k][1]; if (a >= 0 && a < G && b >= 0 && b < G) s += grid[b * G + a]; }
      if (!peak || s > peak.s) peak = { s, i, j };
    }
    const cxD = tx.lo + (peak.i + 0.5) * gx, cyD = ty.lo + (peak.j + 0.5) * gy;
    const inFace = (x, y) => inHex((x - cxD) / rx, (y - cyD) / ry);
    const count = pts.reduce((s, p) => s + (inFace(p.x, p.y) ? 1 : 0), 0);

    // 화면 육각 칸(꼭짓점이 위아래): 칸 크기는 판 폭에 맞춤. 칸은 그림만 맡고 수는 강조 면이 맡음
    const cols = d.cols > 0 ? ctx.clamp(d.cols, 8, 80) : (narrow ? 22 : 34);
    const r = (R - L) / (cols * S3), hw = S3 * r, hh = 1.5 * r;
    const bins = new Map();
    pts.forEach((p) => {
      const px = X(p.x), py = Y(p.y);
      let row = Math.round((py - T) / hh), best = null;
      for (let dr = -1; dr <= 1; dr++) {
        const rr = row + dr, off = rr & 1 ? hw / 2 : 0, cc = Math.round((px - L - off) / hw);
        const cx = L + off + cc * hw, cy = T + rr * hh, dd = (px - cx) ** 2 + (py - cy) ** 2;
        if (!best || dd < best.dd) best = { rr, cc, cx, cy, dd };
      }
      const k = best.rr + ':' + best.cc;
      const b = bins.get(k) || bins.set(k, { x: best.cx, y: best.cy, n: 0 }).get(k);
      b.n++;
    });
    const cells = [...bins.values()];
    const ns = cells.map((c) => c.n).sort((a, b) => a - b);
    const q = [0.35, 0.6, 0.8, 0.93].map((f) => ns[Math.floor(f * (ns.length - 1))]);
    const level = (n) => q.filter((t) => n > t).length;  // 0(옅음)..4(짙음)
    const hexD = (cx, cy, rr) => {
      let s = '';
      for (let k = 0; k < 6; k++) { const a = Math.PI / 180 * (60 * k - 90); s += (k ? 'L' : 'M') + (cx + rr * Math.cos(a)).toFixed(1) + ',' + (cy + rr * Math.sin(a)).toFixed(1); }
      return s + 'Z';
    };

    // 축 눈금(선 없이 글자만)
    const ticksG = ctx.el('g');
    tx.values.forEach((v) => ctx.text(ticksG, tickTxt(v, tx), { x: X(v), y: H - fs * 0.75, size: fs, cls: 'viz-tick', anchor: 'middle' }));
    ty.values.forEach((v) => ctx.text(ticksG, tickTxt(v, ty), { x: L - fs * 0.5, y: Y(v), size: fs, cls: 'viz-tick', anchor: 'end' }));
    if (d.yLabel) ctx.text(ticksG, d.yLabel, { x: L, y: fs * 0.6, size: fs, cls: 'viz-label', maxW: W * 0.6 });

    // 강조 면(픽셀): 데이터 육각을 화면으로
    const fx = X(cxD), fy = Y(cyD), FRx = X(cxD + rx) - fx, FRy = fy - Y(cyD + ry);
    let fd = '';
    for (let k = 0; k < 6; k++) { const a = Math.PI / 3 * k; fd += (k ? 'L' : 'M') + (fx + FRx * Math.cos(a)).toFixed(1) + ',' + (fy - FRy * Math.sin(a)).toFixed(1); }
    fd += 'Z';
    const pxIn = (x, y) => inHex((x - fx) / FRx, (y - fy) / FRy);

    const offG = ctx.el('g'), onCells = [];
    cells.forEach((c) => {
      if (pxIn(c.x, c.y)) { onCells.push(c); return; }
      const lv = level(c.n);
      ctx.el('path', { class: 'viz-mark s' + (5 - lv), d: hexD(c.x, c.y, r * (0.62 + 0.08 * lv)) }, offG);
    });
    const face = ctx.focusFill(ctx.svg, { d: fd }, { dir: 'x' });
    const clip = ctx.el('clipPath', { id: 'hexbin-face-clip' });
    ctx.el('path', { d: fd }, clip);
    const onG = ctx.el('g', { 'clip-path': 'url(#hexbin-face-clip)' });  // 면 안 칸은 면 모양으로 자름
    onCells.forEach((c) => {
      const lv = level(c.n), e = ctx.el('path', { class: 'viz-dot-on', d: hexD(c.x, c.y, r * (0.55 + 0.1 * lv)) }, onG);
      e.style.opacity = (0.4 + 0.15 * lv).toFixed(2);
    });

    // 강조 면 안 사각: 높이 비율을 바꿔 넣어 보고 이름을 지키며 숫자가 가장 큰 것
    const numOpt = (box) => ({ box, value: count, unit: d.unit || '', digits: 0, label: d.focusLabel || '가장 짙은 무리', sub: d.sub, align: 'bl', on: face, out: 'none', min: ctx.fs(26) });
    let pick = null, score = -1;
    [0.5, 0.62, 0.74, 0.86].forEach((f) => {
      const hy = FRy * S3 / 2 * f, hx = FRx * (1 - f / 2);  // |u| ≤ 1 − |v|/√3, v = f·√3/2
      const box = { x: fx - hx, y: fy - hy, w: hx * 2, h: hy * 2 };
      const tmp = ctx.el('g'), res = ctx.numberIn(tmp, numOpt(box));
      tmp.remove();
      const sc = res.inside ? res.size * (res.dropped.indexOf('label') >= 0 ? 0.55 : 1) : 0;
      if (sc > score) { score = sc; pick = box; }
    });
    const late = [];
    const num = ctx.numberIn(ctx.svg, numOpt(pick));
    if (num.g) {
      late.push(num.g);
      const qb = num.block, m2 = r * 0.6;  // 숫자 덩어리 밑 칸은 지움
      onCells.forEach((c, k) => { if (c.x > qb.x - m2 && c.x < qb.x + qb.w + m2 && c.y > qb.y - m2 && c.y < qb.y + qb.h + m2) onG.children[k] && (onG.children[k].style.display = 'none'); });
    }

    // 무리 이름표(선택): 가리키는 자리 오른쪽, 강조 면과 겹치면 왼쪽
    const placed = num.block ? [num.block] : [];
    const hit = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
    const halo = (t) => { t.style.paintOrder = 'stroke'; t.style.stroke = 'var(--bg)'; t.style.strokeWidth = '4px'; t.style.strokeLinejoin = 'round'; return t; };  // 칸 위 글자 테
    const ms = ctx.fs(16);
    d.marks.forEach((mk) => {
      const px = X(mk.x), py = Y(mk.y);
      if (!(px >= L && px <= R && py >= T && py <= B)) return;
      const w = ctx.measure(mk.text, { size: ms, cls: 'viz-label is-focus' });
      const room = Math.min(W * 0.4, Math.max(W - px, px) - r * 2);
      if (room < ms * 3) return;
      const ww = Math.min(w, room);
      const side = px + r * 1.8 + ww <= W ? 1 : -1;
      const x0 = side > 0 ? px + r * 1.8 : px - r * 1.8 - ww, bb = { x: x0, y: py - ms * 0.7, w: ww, h: ms * 1.4 };
      if (placed.some((p) => hit(p, bb)) || pxIn(x0, py) || pxIn(x0 + ww, py)) return;
      placed.push(bb);
      const g = ctx.el('g');
      ctx.el('circle', { class: 'viz-dot', cx: px, cy: py, r: 3.5 }, g);
      halo(ctx.text(g, mk.text, { x: side > 0 ? x0 : x0 + ww, y: py, size: ms, cls: 'viz-label is-focus', anchor: side > 0 ? 'start' : 'end', maxW: room }));
      late.push(g);
    });
    if (d.xLabel) {
      const xl = halo(ctx.text(ctx.svg, d.xLabel, { x: R, y: B - fs * 0.9, size: fs, cls: 'viz-label', anchor: 'end', maxW: W * 0.5 }));
      const b = xl.getBBox();
      if (placed.some((p) => hit(p, { x: b.x, y: b.y, w: b.width, h: b.height })) || pxIn(b.x, b.y + b.height / 2)) xl.remove();
    }

    const t1 = ctx.enter(offG, { kind: 'fade', duration: 700 });
    ctx.enter([face, onG], { kind: 'fade', delay: t1 * 0.6, duration: 500 });
    ctx.enter(late, { kind: 'fade', delay: t1 * 0.6 + 400, duration: 450 });
  }
});
