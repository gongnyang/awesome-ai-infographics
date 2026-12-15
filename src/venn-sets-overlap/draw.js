/* 집합 겹침 벤: 원 넓이 = 집합 크기, 두 원 겹친 넓이 = 두 집합 공통 크기(근사). 가운데 겹친 면을 강조 면으로 칠하고 그 안에 겹친 수. 킷 v1.2 */
VIZ.define({
  schema: {
    sets: { min: 1, max: 3, row: { label: 'text', value: 'num+' } },
    overlaps: { min: 0, max: 4, row: { sets: 'list', value: 'num+' } }
  },
  fields: { focusLabel: 'text?', sub: 'text?' },
  draw(ctx, d) {
    const { W, H, narrow } = ctx;
    const PI = Math.PI;
    const sets = d.sets.filter((s) => s.value > 0);
    if (!sets.length) return ctx.empty('집합 크기가 모두 0');
    if (W < 60 || H < 60) return ctx.empty('그릴 자리가 너무 좁음');
    const n = sets.length, fs = ctx.fs(narrow ? 18 : 16);
    const dig = { digits: 1, unit: false };
    const unit = d.unit || '';

    // 겹침 값: 이름 목록 → 집합 번호. 셋 겹침은 둘 겹침보다 크지 않게 맞춤
    const P = {}, key = (a) => a.slice().sort().join('-');
    let T = 0;
    d.overlaps.forEach((o) => {
      const ids = [...new Set(o.sets.map((s) => sets.findIndex((x) => x.label === String(s))).filter((i) => i >= 0))];
      if (ids.length === 2) P[key(ids)] = o.value;
      else if (ids.length === 3 && n === 3) T = o.value;
    });
    const pairs = [];
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
      const v = Math.min(Math.max(P[key([i, j])] || 0, n === 3 ? T : 0), sets[i].value, sets[j].value);
      pairs.push({ i, j, v });
    }
    const pv = (i, j) => (pairs.find((p) => (p.i === i && p.j === j) || (p.i === j && p.j === i)) || { v: 0 }).v;
    if (n === 3) T = Math.min(T, ...pairs.map((p) => p.v));

    // 원 넓이와 두 원 사이 거리(겹친 넓이가 공통 크기가 되는 거리, 이분 탐색)
    const r = sets.map((s) => Math.sqrt(s.value / PI));
    const lens = (a, b, dd) => {
      if (dd >= a + b) return 0;
      if (dd <= Math.abs(a - b)) return PI * Math.min(a, b) ** 2;
      const x = ctx.clamp((dd * dd + a * a - b * b) / (2 * dd * a), -1, 1), y = ctx.clamp((dd * dd + b * b - a * a) / (2 * dd * b), -1, 1);
      return a * a * Math.acos(x) + b * b * Math.acos(y) - 0.5 * Math.sqrt(Math.max(0, (-dd + a + b) * (dd + a - b) * (dd - a + b) * (dd + a + b)));
    };
    const dist = (i, j) => {
      const v = pv(i, j), a = r[i], b = r[j];
      if (!(v > 0)) return (a + b) * 1.06;
      let lo = Math.abs(a - b), hi = a + b;
      for (let k = 0; k < 50; k++) { const m = (lo + hi) / 2; if (lens(a, b, m) > v) lo = m; else hi = m; }
      return (lo + hi) / 2;
    };
    let C = [[0, 0]];
    if (n >= 2) C.push([dist(0, 1), 0]);
    if (n === 3) {
      const a = C[1][0], b = dist(0, 2), c = dist(1, 2);
      const lo = Math.abs(a - c), hi = a + c, bb = ctx.clamp(b, lo, hi);
      const cx = a ? (a * a + bb * bb - c * c) / (2 * a) : 0;
      C.push([cx, Math.sqrt(Math.max(0, bb * bb - cx * cx))]);
    }

    // 판에 가장 크게 들어가는 방향으로 돌림(5도 간격)
    const m = fs * 0.6;
    let best = null;
    for (let deg = 0; deg < 360; deg += 5) {
      const t = deg * PI / 180, c = Math.cos(t), s = Math.sin(t);
      const Q = C.map(([x, y]) => [x * c - y * s, x * s + y * c]);
      const x0 = Math.min(...Q.map((q, i) => q[0] - r[i])), x1 = Math.max(...Q.map((q, i) => q[0] + r[i]));
      const y0 = Math.min(...Q.map((q, i) => q[1] - r[i])), y1 = Math.max(...Q.map((q, i) => q[1] + r[i]));
      const k = Math.min((W - m * 2) / (x1 - x0 || 1), (H - m * 2) / (y1 - y0 || 1));
      if (!best || k > best.k * 1.001) best = { k, Q, x0, x1, y0, y1 };
    }
    const k = best.k, ox = (W - (best.x1 - best.x0) * k) / 2 - best.x0 * k, oy = (H - (best.y1 - best.y0) * k) / 2 - best.y0 * k;
    const cir = best.Q.map(([x, y], i) => ({ x: ox + x * k, y: oy + y * k, r: r[i] * k }));

    // 칸(어느 원에 들고 어느 원에 안 드는지)마다 가장 깊은 점: 격자로 훑어 원 가장자리에서 가장 먼 점
    const inside = (i, x, y) => Math.hypot(x - cir[i].x, y - cir[i].y) <= cir[i].r;
    const regions = {};
    const st = Math.max(3, Math.min(W, H) / 140);
    for (let y = st / 2; y < H; y += st) for (let x = st / 2; x < W; x += st) {
      let mask = 0, dd = Infinity;
      for (let i = 0; i < n; i++) {
        const e = Math.hypot(x - cir[i].x, y - cir[i].y) - cir[i].r;
        if (e <= 0) mask |= 1 << i;
        dd = Math.min(dd, Math.abs(e));
      }
      if (!mask) continue;
      const g = regions[mask] || (regions[mask] = { mask, x, y, depth: -1, count: 0 });
      g.count++;
      if (dd > g.depth) { g.depth = dd; g.x = x; g.y = y; }
    }
    const inMask = (mask, x, y) => cir.every((_, i) => inside(i, x, y) === !!(mask & (1 << i)));

    // 칸마다 그 칸에만 드는 수
    const all = (1 << n) - 1;
    const exact = (mask) => {
      const ids = cir.map((_, i) => i).filter((i) => mask & (1 << i));
      if (ids.length === 1) {
        const i = ids[0];
        return Math.max(0, sets[i].value - cir.reduce((s, _, j) => s + (j !== i ? pv(i, j) : 0), 0) + (n === 3 ? T : 0));
      }
      if (ids.length === 2) return Math.max(0, pv(ids[0], ids[1]) - (n === 3 ? T : 0));
      return T;
    };
    const total = cir.reduce((s, _, i) => s + sets[i].value, 0) - pairs.reduce((s, p) => s + p.v, 0) + (n === 3 ? T : 0);
    const names = (mask) => sets.filter((_, i) => mask & (1 << i)).map((s) => s.label);

    // 강조 칸: 가장 많은 원이 겹친 칸(값이 있고 그려진 칸). 겹침이 없으면 가장 큰 원
    const bits = (mask) => cir.reduce((s, _, i) => s + ((mask >> i) & 1), 0);
    const cand = Object.values(regions).filter((g) => bits(g.mask) >= 2 && exact(g.mask) > 0)
      .sort((a, b) => bits(b.mask) - bits(a.mask) || exact(b.mask) - exact(a.mask));
    const fMask = cand.length ? cand[0].mask : 1 << sets.reduce((b, s, i, a) => (s.value > a[b].value ? i : b), 0);
    const fr = regions[fMask];

    // 강조 칸 테두리: 가장 깊은 점에서 사방으로 쏜 빛이 칸을 벗어나는 거리
    const rayOut = (cx0, cy0, ux, uy) => {
      let t = Infinity;
      cir.forEach((c, i) => {
        const wx = cx0 - c.x, wy = cy0 - c.y, b = wx * ux + wy * uy, cc = wx * wx + wy * wy - c.r * c.r, disc = b * b - cc;
        if (fMask & (1 << i)) { if (disc >= 0) t = Math.min(t, -b + Math.sqrt(disc)); }
        else if (disc > 0) { const t1 = -b - Math.sqrt(disc); if (t1 > 0) t = Math.min(t, t1); }
      });
      return t;
    };
    const pts = [];
    for (let a = 0; a < 180; a++) {
      const t = a / 180 * PI * 2, ux = Math.cos(t), uy = Math.sin(t), L = rayOut(fr.x, fr.y, ux, uy);
      pts.push([fr.x + ux * L, fr.y + uy * L]);
    }
    const facePath = 'M' + pts.map((p) => p[0].toFixed(1) + ',' + p[1].toFixed(1)).join('L') + 'Z';

    // 원: 옅은 면을 겹쳐 겹친 곳이 짙어지게, 위에 윤곽
    const discs = cir.map((c, i) => {
      const e = ctx.el('circle', { class: ctx.step(i + 1), cx: c.x, cy: c.y, r: c.r });
      e.style.fillOpacity = 0.62;
      return e;
    });
    const face = ctx.focusFill(ctx.svg, { d: facePath }, { dir: 'y' });
    const rims = cir.map((c) => {
      const e = ctx.el('circle', { class: 'viz-outline', cx: c.x, cy: c.y, r: c.r });
      e.style.strokeOpacity = 0.55;
      return e;
    });

    // 강조 칸 안 가장 큰 사각(칸이 볼록하지 않을 수 있어 변을 촘촘히 확인)
    const rectIn = (cx0, cy0, w, h) => {
      for (let q = 0; q <= 8; q++) {
        const fx = cx0 - w / 2 + w * q / 8, fy = cy0 - h / 2 + h * q / 8;
        if (!inMask(fMask, fx, cy0 - h / 2) || !inMask(fMask, fx, cy0 + h / 2) || !inMask(fMask, cx0 - w / 2, fy) || !inMask(fMask, cx0 + w / 2, fy)) return false;
      }
      return true;
    };
    const boxes = [];
    [1.1, 1.4, 1.8, 2.3, 3].forEach((asp) => {
      let bx = null, bs = -1;
      for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) {
        const cx0 = fr.x + dx * fr.depth * 0.18, cy0 = fr.y + dy * fr.depth * 0.18;
        if (!inMask(fMask, cx0, cy0)) continue;
        let lo = 0, hi = Math.min(W, H);
        for (let it = 0; it < 22; it++) { const h = (lo + hi) / 2; if (rectIn(cx0, cy0, h * asp, h)) lo = h; else hi = h; }
        if (lo > bs) { bs = lo; bx = { x: cx0 - lo * asp / 2, y: cy0 - lo / 2, w: lo * asp, h: lo }; }
      }
      if (bx) boxes.push(bx);
    });
    const fNames = names(fMask);
    const fLabel = d.focusLabel || (bits(fMask) >= 2 ? fNames.join('·') + (bits(fMask) === n ? ' 모두' : '만') : fNames[0]);
    const fVal = bits(fMask) >= 2 ? exact(fMask) : sets[Math.log2(fMask)].value;
    const numOpt = (box) => ({ box, value: fVal, unit, digits: 1, label: fLabel, sub: d.sub, align: 'bl', on: face, out: 'none', min: ctx.fs(28) });
    // 사각 후보마다 실제로 넣어 보고 이름을 지키면서 숫자가 가장 큰 것을 고름
    let box = null, score = -1;
    boxes.forEach((bx) => {
      const tmp = ctx.el('g');
      const res = ctx.numberIn(tmp, numOpt(bx));
      tmp.remove();
      const sc = res.inside ? res.size * (res.dropped.indexOf('label') >= 0 ? 0.55 : 1) : 0;
      if (sc > score) { score = sc; box = bx; }
    });
    const num = box && ctx.numberIn(ctx.svg, numOpt(box));
    const late = [];
    const placed = [];
    if (num && num.g) { placed.push(num.block); late.push(num.g); }
    else {
      const t = ctx.text(ctx.svg, `${fLabel} ${ctx.fmt(fVal, dig)}${unit}`, { x: fr.x, y: fr.y, size: fs, cls: 'viz-label is-focus', anchor: 'middle', maxW: fr.depth * 3 });
      late.push(t);
      const b = t.getBBox(); placed.push({ x: b.x, y: b.y, w: b.width, h: b.height });
    }

    // 다른 칸 이름표: 원 하나만 쓰는 칸은 집합 이름과 전체 크기, 둘 겹친 칸은 「A·B만」과 그 칸 수
    const hit = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
    const nameSize = ctx.fs(narrow ? 20 : 19), valSize = ctx.fs(narrow ? 18 : 16);
    const others = Object.values(regions).filter((g) => g.mask !== fMask).sort((a, b) => bits(a.mask) - bits(b.mask) || b.depth - a.depth);
    others.forEach((g) => {
      const single = bits(g.mask) === 1, i = Math.log2(g.mask);
      const nm = single ? sets[i].label : names(g.mask).join('·') + '만';
      const val = ctx.fmt(single ? sets[i].value : exact(g.mask), dig) + unit;
      const s1 = single ? nameSize : valSize, s2 = valSize;
      const room = g.depth * (single ? 2.6 : 2);
      // 이름+값 → (원 하나 칸은 이름만, 겹친 칸은 값만) 순으로 들어가는 것을 씀
      const tries = single ? [[nm, val], [nm, '']] : [[nm, val], ['', val]];
      tries.some(([l1, l2]) => {
        const w1 = l1 ? ctx.measure(l1, { size: s1, cls: 'viz-label is-focus' }) : 0, w2 = l2 ? ctx.measure(l2, { size: s2, cls: 'viz-value' }) : 0;
        const bw = Math.max(w1, w2), bh = (l1 ? s1 * 1.25 : 0) + (l2 ? s2 * 1.2 : 0);
        if (g.depth < s2 * 0.6 || bw > room) return false;
        const rb = { x: g.x - bw / 2, y: g.y - bh / 2, w: bw, h: bh };
        const corners = [[rb.x, rb.y], [rb.x + bw, rb.y], [rb.x, rb.y + bh], [rb.x + bw, rb.y + bh], [rb.x + bw / 2, rb.y], [rb.x + bw / 2, rb.y + bh], [rb.x, rb.y + bh / 2], [rb.x + bw, rb.y + bh / 2]];
        if (corners.some(([x, y]) => inMask(fMask, x, y))) return false;  // 강조 면에 걸치지 않게
        if (rb.x < 0 || rb.x + bw > W || rb.y < 0 || rb.y + bh > H || placed.some((q) => hit(rb, q))) return false;
        placed.push(rb);
        const gg = ctx.el('g');
        if (l1) ctx.text(gg, l1, { x: g.x, y: rb.y + s1 * 0.6, size: s1, cls: single ? 'viz-label is-focus' : 'viz-label', anchor: 'middle', keep: false });
        if (l2) ctx.text(gg, l2, { x: g.x, y: rb.y + (l1 ? s1 * 1.25 : 0) + s2 * 0.55, size: s2, cls: 'viz-value', anchor: 'middle', keep: false });
        late.push(gg);
        return true;
      });
    });

    const t1 = ctx.enter(discs, { kind: 'fade', stagger: 160, duration: 600 });
    ctx.enter(rims, { kind: 'fade', delay: 200, duration: 600 });
    ctx.enter(face, { kind: 'fade', delay: t1, duration: 500 });
    ctx.enter(late, { kind: 'fade', delay: t1 + 250, duration: 450 });
  }
});
