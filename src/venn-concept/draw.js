/* 개념 벤: 양이 없는 개념 2-3개를 같은 크기 타원으로 겹쳐 놓고, 모두 겹친 가운데 칸만 강조 면으로 칠해 그 안에 핵심 낱말을 넣음.
   원 하나에만 드는 칸에는 개념 이름과 한 줄 풀이, 둘만 겹친 칸에는 그 겹침의 이름. 판이 넓으면 원을 가로로 늘린 타원으로 판을 채움. 킷 v1.2 */
VIZ.define({
  schema: {
    sets: { min: 2, max: 3, row: { label: 'text', desc: 'text?' } },
    pairs: { min: 0, max: 3, row: { sets: 'list', label: 'text' } }
  },
  fields: { key: 'text', keyLabel: 'text?' },
  draw(ctx, d) {
    const { W, H, narrow } = ctx;
    if (W < 80 || H < 80) return ctx.empty('그릴 자리가 너무 좁음');
    const sets = d.sets, n = sets.length, PI = Math.PI;

    // 단위 공간(반지름 1): 셋이면 위·오른쪽 아래·왼쪽 아래, 둘이면 좌우. 가운데 칸 무게중심이 원점
    const c = n === 3 ? 0.5 : 0.56;
    const C = n === 3
      ? [-90, 30, 150].map((deg) => [c * Math.cos(deg * PI / 180), c * Math.sin(deg * PI / 180)])
      : [[-c, 0], [c, 0]];
    const ux0 = Math.min(...C.map((p) => p[0] - 1)), ux1 = Math.max(...C.map((p) => p[0] + 1));
    const uy0 = Math.min(...C.map((p) => p[1] - 1)), uy1 = Math.max(...C.map((p) => p[1] + 1));
    const bw = ux1 - ux0, bh = uy1 - uy0;
    const m = ctx.clamp(Math.min(W, H) * 0.02, 4, 12);
    const aw = W - m * 2, ah = H - m * 2;
    const sx = ctx.clamp((aw / ah) * (bh / bw), 1, n === 3 ? 1.95 : 1.6);
    const k = Math.min(aw / (bw * sx), ah / bh), kx = k * sx;
    const ox = W / 2 - (ux0 + bw / 2) * kx, oy = H / 2 - (uy0 + bh / 2) * k;
    const X = (x) => ox + x * kx, Y = (y) => oy + y * k;
    const toU = (px, py) => [(px - ox) / kx, (py - oy) / k];
    const maskAt = (px, py) => {
      const [x, y] = toU(px, py);
      let mk = 0;
      C.forEach((p, i) => { if ((x - p[0]) ** 2 + (y - p[1]) ** 2 <= 1) mk |= 1 << i; });
      return mk;
    };
    const all = (1 << n) - 1;

    // 타원(옅은 면을 겹쳐 겹친 곳이 짙어짐) + 윤곽. 킷 CSS 의 rx 가 ellipse 속성을 덮으므로 경로로 그림
    const oval = (p) => { const x = X(p[0]), y = Y(p[1]); return `M${x - kx},${y}A${kx} ${k} 0 1 0 ${x + kx},${y}A${kx} ${k} 0 1 0 ${x - kx},${y}Z`; };
    const discs = C.map((p, i) => {
      const e = ctx.el('path', { class: ctx.step(i + 1), d: oval(p) });
      e.style.fillOpacity = 0.5;
      return e;
    });
    const rims = C.map((p) => {
      const e = ctx.el('path', { class: 'viz-outline', d: oval(p) });
      e.style.strokeOpacity = 0.6;
      return e;
    });

    // 강조 면: 모두 겹친 칸. 원점에서 사방으로 쏜 빛이 처음 원 밖으로 나가는 거리(볼록한 칸)
    const pts = [];
    for (let s = 0; s < 240; s++) {
      const t = s / 240 * PI * 2, u = [Math.cos(t), Math.sin(t)];
      let L = Infinity;
      C.forEach((p) => { const b = u[0] * p[0] + u[1] * p[1]; L = Math.min(L, b + Math.sqrt(Math.max(0, b * b - (p[0] ** 2 + p[1] ** 2) + 1))); });
      pts.push([X(u[0] * L), Y(u[1] * L)]);
    }
    const face = ctx.focusFill(ctx.svg, { d: 'M' + pts.map((p) => p[0].toFixed(1) + ',' + p[1].toFixed(1)).join('L') + 'Z' }, { dir: 'y' });

    // 강조 면 안 가장 큰 사각(볼록하니 네 모서리와 변 가운데만 봄)
    const inAll = (px, py) => maskAt(px, py) === all;
    const rectOk = (cx, cy, w, h) => [[-1, -1], [1, -1], [-1, 1], [1, 1], [0, -1], [0, 1], [-1, 0], [1, 0]].every(([a, b]) => inAll(cx + a * w / 2, cy + b * h / 2));
    const cy0 = Y(0), cx0 = X(0);
    const boxes = [1.2, 1.6, 2.1, 2.7, 3.4].map((asp) => {
      let best = null;
      for (let dy = -2; dy <= 2; dy++) {
        const cy = cy0 + dy * k * 0.04;
        let lo = 0, hi = Math.min(W, H);
        for (let it = 0; it < 22; it++) { const h = (lo + hi) / 2; if (rectOk(cx0, cy, h * asp, h)) lo = h; else hi = h; }
        if (!best || lo > best.h) best = { x: cx0 - lo * asp / 2, y: cy - lo / 2, w: lo * asp, h: lo };
      }
      return best;
    }).filter((b) => b && b.h > 4);
    const numOpt = (box) => ({ box, value: String(d.key), unit: '', label: d.keyLabel, align: 'bl', on: face, out: 'none', min: ctx.fs(narrow ? 30 : 34), max: box.h * 0.7 });
    let box = null, score = -1;
    boxes.forEach((bx) => {
      const tmp = ctx.el('g');
      const r = ctx.numberIn(tmp, numOpt(bx));
      tmp.remove();
      const sc = r.inside ? r.size * (r.dropped.indexOf('label') >= 0 ? 0.6 : 1) : 0;
      if (sc > score) { score = sc; box = bx; }
    });
    const late = [], placed = [];
    const res = box ? ctx.numberIn(ctx.svg, numOpt(box)) : { g: null };
    if (res.g) placed.push(res.block);
    else {
      const t = ctx.text(ctx.svg, String(d.key), { x: cx0, y: cy0, size: ctx.fs(20), cls: 'viz-in-name on-focus', anchor: 'middle', maxW: k * 1.2 });
      late.push(t);
    }

    // 다른 칸: 칸마다 그 칸에만 드는 점을 훑어 글 상자가 칸 안에 통째로 드는 가장 깊은 자리에 놓음
    const st = Math.max(4, Math.min(W, H) / 110);
    const cells = {};
    for (let py = st / 2; py < H; py += st) for (let px = st / 2; px < W; px += st) {
      const mk = maskAt(px, py);
      if (!mk || mk === all) continue;
      const [x, y] = toU(px, py);
      // 깊이: 가장 가까운 원 경계까지 단위 거리 × 세로 축척(보수적)
      const dep = Math.min(...C.map((p) => Math.abs(1 - Math.hypot(x - p[0], y - p[1])))) * k;
      (cells[mk] || (cells[mk] = [])).push({ x: px, y: py, dep });
    }
    const hit = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
    const boxIn = (mk, b) => {
      for (let q = 0; q <= 6; q++) {
        const fx = b.x + b.w * q / 6, fy = b.y + b.h * q / 6;
        if (maskAt(fx, b.y) !== mk || maskAt(fx, b.y + b.h) !== mk || maskAt(b.x, fy) !== mk || maskAt(b.x + b.w, fy) !== mk) return false;
      }
      return b.x >= 0 && b.y >= 0 && b.x + b.w <= W && b.y + b.h <= H;
    };
    const place = (mk, lines) => {
      // lines: [{s, size, cls}] 위에서 아래로. 가장 깊은 점부터 넣어 봄
      const pad = 4;
      const ws = lines.map((l) => ctx.measure(l.s, { size: l.size, cls: l.cls, weight: l.weight }));
      const bwid = Math.max(...ws) + pad * 2, bhgt = lines.reduce((s, l) => s + l.size * 1.28, 0) + pad;
      const cand = (cells[mk] || []).slice().sort((a, b) => b.dep - a.dep);
      for (let i = 0; i < cand.length && i < 400; i++) {
        const p = cand[i];
        const b = { x: p.x - bwid / 2, y: p.y - bhgt / 2, w: bwid, h: bhgt };
        if (!boxIn(mk, b) || placed.some((q) => hit(b, q))) continue;
        placed.push(b);
        const g = ctx.el('g');
        let yy = b.y + pad / 2;
        lines.forEach((l) => {
          const t = ctx.text(g, l.s, { x: p.x, y: yy + l.size * 0.64, size: l.size, cls: l.cls, anchor: 'middle', keep: false });
          if (l.weight) t.style.fontWeight = l.weight;
          yy += l.size * 1.28;
        });
        late.push(g);
        return true;
      }
      return false;
    };
    const nameS = ctx.fs(narrow ? 22 : 24), descS = ctx.fs(narrow ? 18 : 16), pairS = ctx.fs(narrow ? 18 : 17);
    // 원 하나 칸: 이름 + 풀이(두 줄까지) → 이름 + 풀이 한 줄 → 이름만
    sets.forEach((s, i) => {
      const mk = 1 << i;
      const nm = { s: s.label, size: nameS, cls: 'viz-label is-focus', weight: 700 };
      const tries = [];
      if (s.desc) {
        const dw = ctx.measure(s.desc, { size: descS, cls: 'viz-label' });
        const two = ctx.wrap(s.desc, Math.max(dw * 0.58, ctx.measure(s.label, { size: nameS, cls: 'viz-label is-focus', weight: 700 })), { size: descS, cls: 'viz-label' }, 2);
        tries.push([nm, { s: s.desc, size: descS, cls: 'viz-label' }]);
        if (two.length === 2 && !/…$/.test(two[1])) tries.push([nm, ...two.map((t) => ({ s: t, size: descS, cls: 'viz-label' }))]);
      }
      tries.push([nm]);
      tries.some((ls) => place(mk, ls));
    });
    // 둘만 겹친 칸: 겹침 이름
    d.pairs.forEach((p) => {
      const ids = [...new Set((p.sets || []).map((x) => sets.findIndex((s) => s.label === String(x))).filter((i) => i >= 0))];
      if (ids.length !== 2) return;
      const mk = (1 << ids[0]) | (1 << ids[1]);
      if (mk === all) return;
      const lab = String(p.label);
      const two = ctx.wrap(lab, ctx.measure(lab, { size: pairS, cls: 'viz-label' }) * 0.6, { size: pairS, cls: 'viz-label' }, 2);
      const tries = [[{ s: lab, size: pairS, cls: 'viz-label is-focus', weight: 600 }]];
      if (two.length === 2 && !/…$/.test(two[1])) tries.push(two.map((t) => ({ s: t, size: pairS, cls: 'viz-label is-focus', weight: 600 })));
      tries.some((ls) => place(mk, ls));
    });

    // 짧은 등장: 원 → 강조 면 → 글
    ctx.enter(discs, { kind: 'fade', stagger: 120, duration: 420 });
    ctx.enter(rims, { kind: 'fade', delay: 120, duration: 420 });
    ctx.enter(face, { kind: 'fade', delay: 480, duration: 420 });
    if (res.g) ctx.enter(res.g, { kind: 'fade', dy: 6, delay: 700, duration: 380 });
    ctx.enter(late, { kind: 'fade', delay: 560, stagger: 40, duration: 360 });
  }
});
