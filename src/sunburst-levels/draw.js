/* 2-3단 선버스트: 안쪽 고리부터 묶음 → 화면 → 기능. 결론 기능(바깥 고리 한 조각)을 3시 방향으로 돌려 놓고,
   그 조각을 판 오른쪽으로 넓혀 강조 면 하나로 만든 뒤 그 안에 값과 이름·경로를 넣음. 결론 조각이 든 묶음·화면은 옅은 강조 면.
   나머지 조각은 칸 안에 가로 글자로 이름(바깥 고리는 이름과 값)이 들어갈 때만 적음. 킷 v1.2 */
VIZ.define({
  schema: { rows: { min: 1, max: 20, row: { group: 'text', label: 'text', value: 'num+', screen: 'text?' } } },
  fields: { sub: 'text?' },
  draw(ctx, d) {
    const { W, H } = ctx;
    if (W < 60 || H < 60) return ctx.empty('그릴 자리가 너무 좁음');
    const TAU = Math.PI * 2;
    const three = d.rows.some((r) => r.screen);

    // 위계 만들기: 같은 경로는 값을 더함. 묶음·화면·기능 모두 큰 순서
    const groups = [];
    d.rows.forEach((r) => {
      if (!(r.value > 0)) return;
      let g = groups.find((q) => q.label === r.group);
      if (!g) { g = { label: r.group, kids: [], value: 0 }; groups.push(g); }
      const sname = three ? (r.screen || '') : null;
      let s = g.kids.find((q) => q.label === sname);
      if (!s) { s = { label: sname, kids: [], value: 0 }; g.kids.push(s); }
      let f = s.kids.find((q) => q.label === r.label);
      if (!f) { f = { label: r.label, value: 0 }; s.kids.push(f); }
      f.value += r.value; s.value += r.value; g.value += r.value;
    });
    const total = groups.reduce((t, g) => t + g.value, 0);
    if (!total) return ctx.empty('합계가 0이라 고리를 나눌 수 없음');
    const desc = (a, b) => b.value - a.value;
    groups.sort(desc);
    groups.forEach((g) => { g.kids.sort(desc); g.kids.forEach((s) => s.kids.sort(desc)); });
    const leaves = [];
    groups.forEach((g) => g.kids.forEach((s) => s.kids.forEach((f) => { f.g = g; f.s = s; leaves.push(f); })));
    let fi = ctx.focus(leaves);
    if (fi < 0) fi = 0;
    const fl = leaves[fi];

    // 각도: 결론 조각의 가운데가 3시(0 rad)에 오게 돌림
    let acc = 0;
    groups.forEach((g) => {
      g.a0 = acc;
      g.kids.forEach((s) => { s.a0 = acc; s.kids.forEach((f) => { f.a0 = acc; acc += f.value / total * TAU; f.a1 = acc; }); s.a1 = acc; });
      g.a1 = acc;
    });
    const rot = -(fl.a0 + fl.a1) / 2;
    const all = [];
    groups.forEach((g) => { all.push(g); g.kids.forEach((s) => { all.push(s); s.kids.forEach((f) => all.push(f)); }); });
    all.forEach((n) => { n.a0 += rot; n.a1 += rot; });

    // 판 나눔: 왼쪽 원, 오른쪽은 결론 조각이 넓어진 강조 면
    const R = Math.max(30, Math.min(H / 2 - 2, W * 0.3));
    const cx = R + 2, cy = H / 2;
    const fr = three ? [0.17, 0.41, 0.63, 1] : [0.26, 0.6, 1];
    const radii = fr.map((k) => k * R);
    const levels = three ? [groups, groups.flatMap((g) => g.kids), leaves] : [groups, leaves];
    if (!three) leaves.forEach((f) => { f.s = null; });
    const gap = ctx.clamp(R * 0.012, 1.2, 3);
    const P = (r, a) => [cx + r * Math.cos(a), cy + r * Math.sin(a)];
    const arcD = (r0, r1, a0, a1) => {
      const ri = r0 + gap / 2, ro = r1 - gap / 2;
      if (ro <= ri) return null;
      const span = a1 - a0;
      if (span >= TAU - 1e-6) {
        return `M${P(ro, 0)}A${ro},${ro} 0 1 1 ${P(ro, Math.PI)}A${ro},${ro} 0 1 1 ${P(ro, 0)}Z`
          + (ri > 0 ? `M${P(ri, 0)}A${ri},${ri} 0 1 0 ${P(ri, Math.PI)}A${ri},${ri} 0 1 0 ${P(ri, 0)}Z` : '');
      }
      const po = Math.min(span * 0.45, gap / 2 / ro), pi = Math.min(span * 0.45, gap / 2 / Math.max(ri, 1));
      const b0 = a0 + po, b1 = a1 - po, c0 = a0 + pi, c1 = a1 - pi;
      if (b1 - b0 <= 1e-4) return null;
      const big = b1 - b0 > Math.PI ? 1 : 0, bigI = c1 - c0 > Math.PI ? 1 : 0;
      return `M${P(ro, b0)}A${ro},${ro} 0 ${big} 1 ${P(ro, b1)}L${P(ri, c1)}A${ri},${ri} 0 ${bigI} 0 ${P(ri, c0)}Z`;
    };

    // 가로 글자 상자가 고리 조각 안에 드는지(모서리와 변 가운데 8점)
    const angIn = (a, n, padA) => {
      const mid = (n.a0 + n.a1) / 2, half = (n.a1 - n.a0) / 2 - padA;
      let dd = a - mid;
      dd = ((dd + Math.PI) % TAU + TAU) % TAU - Math.PI;
      return Math.abs(dd) <= half;
    };
    const fitsAt = (n, r0, r1, x0, y0, w, h) => {
      const pad = 3.5;
      for (const [px, py] of [[0, 0], [w / 2, 0], [w, 0], [w, h / 2], [w, h], [w / 2, h], [0, h], [0, h / 2]]) {
        const dx = x0 + px - cx, dy = y0 + py - cy, rr = Math.hypot(dx, dy);
        if (rr < r0 + gap / 2 + pad || rr > r1 - gap / 2 - pad) return false;
        if (n.a1 - n.a0 < TAU - 1e-6 && !angIn(Math.atan2(dy, dx), n, pad / Math.max(rr, 1))) return false;
      }
      return true;
    };
    const inSize = parseFloat(ctx.css('--in-label-size')) || 16;
    const marks = [], late = [];

    // 강조 면: 결론 조각(부채꼴) + 원 밖에서 판 오른쪽 끝까지 넓어지는 면을 한 경로로
    const L = radii.length;
    const fr0 = radii[L - 2], beta = Math.min((fl.a1 - fl.a0) / 2, 1.15);
    const hb = ctx.clamp(H * 0.36, Math.min(R * 0.5, H / 2 - 2), H / 2 - 2);
    const pt = P(R - gap / 2, -beta), pb = P(R - gap / 2, beta);
    const sector = arcD(fr0, R, fl.a0, fl.a1) || '';
    const beamD = `M${pt}L${W},${cy - hb}L${W},${cy + hb}L${pb}A${R - gap / 2},${R - gap / 2} 0 0 0 ${pt}Z`;
    const face = ctx.focusFill(ctx.svg, { d: sector + beamD }, { dir: 'x' });
    face.querySelectorAll('path').forEach((p) => ctx.el('title', null, p).textContent = `${[fl.g.label, fl.s && fl.s.label, fl.label].filter(Boolean).join(' › ')} ${ctx.fmt(fl.value, { digits: 0 })}`);

    // 숫자 칸: 원 바깥, 강조 면 안에 드는 가장 큰 사각
    const xo = cx + R + Math.max(8, R * 0.06);
    const edgeH = (x) => { const t = ctx.div(x - pt[0], W - pt[0]); return Math.abs(cy - pt[1]) + (hb - Math.abs(cy - pt[1])) * ctx.clamp(t, 0, 1); };
    let box = null, best = -1;
    for (let k = 0; k <= 16; k++) {
      const xa = xo + (W - xo) * 0.6 * k / 16, hh = Math.min(edgeH(xa), edgeH(W)) - 2;
      const w = W - xa, h = hh * 2;
      if (w <= 0 || h <= 0) continue;
      const score = Math.min(w * 0.5, h);
      if (score > best + 0.5) { best = score; box = { x: xa, y: cy - hh, w, h }; }
    }
    const share = ctx.div(fl.value * 100, total);
    const path = [fl.g.label, fl.s && fl.s.label].filter(Boolean).join(' › ');
    const sub = d.sub || [path, `전체의 ${ctx.fmt(share, { format: 'percent', digits: share < 10 ? 1 : 0 })}`].filter(Boolean).join(' · ');
    let num = null;
    if (box) {
      const base = { box, value: fl.value, digits: 0, unit: d.unit || '', on: face, out: 'none' };
      num = ctx.numberIn(ctx.svg, { ...base, label: fl.label, sub });
      if (!num.g) num = ctx.numberIn(ctx.svg, { ...base, label: fl.label, min: ctx.fs(22) });
      if (!num.g) num = ctx.numberIn(ctx.svg, { ...base, min: ctx.fs(18) });
      if (!num.g) num = ctx.numberIn(ctx.svg, { ...base, unit: '', min: ctx.fs(18) });
      if (!num.g) num = null;
    }

    // 고리: 결론 조각이 든 묶음·화면은 옅은 강조 면, 나머지는 안쪽일수록 진한 단계
    const ringStep = three ? [0, 1] : [0];
    const soft = [];
    const nLeaf = leaves.length - 1;
    let rank = 0;
    levels.forEach((list, li) => {
      const r0 = radii[li], r1 = radii[li + 1], leaf = li === levels.length - 1;
      list.forEach((n) => {
        if (n === fl) return;
        const dd = arcD(r0, r1, n.a0, n.a1);
        if (!dd) { if (leaf) rank += 1; return; }
        const onPath = n === fl.g || n === fl.s;
        let st = leaf ? 2 + Math.min(2, Math.floor(rank * 3 / Math.max(1, nLeaf))) : ringStep[li];
        if (leaf) rank += 1;
        let node, onCls;
        if (onPath) {
          node = ctx.focusFill(ctx.svg, { d: dd }, { dir: 'x', soft: true });
          soft.push(node);
          onCls = ctx.onClass(node);
        } else {
          node = ctx.el('path', { class: ctx.step(st), d: dd });
          marks.push(node);
          onCls = 'on-s' + (st + 1);
        }
        const tip = leaf ? [n.g.label, n.s && n.s.label, n.label].filter(Boolean).join(' › ') : n.label;
        ctx.el('title', null, onPath ? node.firstChild : node).textContent = `${tip} ${ctx.fmt(n.value, { digits: 0 })}`;
        if (!n.label) return;
        // 글자: 바깥 고리는 이름 위·값 아래, 안쪽 고리는 이름만. 조각 가운데 각도·반지름에 가로로
        const am = (n.a0 + n.a1) / 2;
        const tries = [];
        const s0 = ctx.fs(inSize * (leaf ? 1 : 1.05));
        if (leaf) tries.push({ size: s0, val: true }, { size: s0, val: true, two: true }, { size: ctx.fs(s0 * 0.9), val: true, two: true });
        tries.push({ size: s0 }, { size: s0, two: true }, { size: ctx.fs(s0 * 0.9) }, { size: ctx.fs(s0 * 0.9), two: true });
        for (const t of tries) {
          const ls = { size: t.size, cls: 'viz-in-label' }, vs = { size: ctx.fs(t.size * 1.1), cls: 'viz-in-value' };
          const val = t.val ? ctx.fmt(n.value, { digits: 0, unit: false }) : '';
          // 두 줄: 어절 경계에서 두 줄 폭이 가장 고른 곳
          let lines = [n.label];
          if (t.two) {
            const wd = n.label.split(/\s+/);
            if (wd.length < 2) continue;
            let bw = Infinity;
            for (let k = 1; k < wd.length; k++) {
              const a = wd.slice(0, k).join(' '), b = wd.slice(k).join(' ');
              const m = Math.max(ctx.measure(a, ls), ctx.measure(b, ls));
              if (m < bw) { bw = m; lines = [a, b]; }
            }
          }
          const lh = t.size * 1.2;
          const lw = Math.max(...lines.map((q) => ctx.measure(q, ls))), vw = val ? ctx.measure(val, vs) : 0;
          const w = Math.max(lw, vw), h = lh * lines.length + (val ? vs.size * 1.2 : 0);
          let ok = null;
          for (const k of [0.5, 0.42, 0.58, 0.34, 0.66]) {
            const rm = r0 + (r1 - r0) * k, [mx, my] = P(rm, am);
            if (fitsAt(n, r0, r1, mx - w / 2, my - h / 2, w, h)) { ok = [mx, my]; break; }
          }
          if (!ok) continue;
          const g = ctx.el('g');
          const ty = ok[1] - h / 2;
          lines.forEach((q, k) => ctx.text(g, q, { x: ok[0], y: ty + lh * (k + 0.5), size: t.size, cls: 'viz-in-label ' + onCls, anchor: 'middle', keep: false }));
          if (val) ctx.text(g, val, { x: ok[0], y: ty + lh * lines.length + vs.size * 0.6, size: vs.size, cls: 'viz-in-value ' + onCls, anchor: 'middle', keep: false });
          late.push(g);
          break;
        }
      });
    });
    // 결론 조각과 이웃 조각 사이 틈을 다시 그어 강조 면이 이웃을 덮지 않게 순서를 맞춤
    ctx.svg.appendChild(face);
    if (num && num.g) ctx.svg.appendChild(num.g);
    const more = ctx.moreText('rows');
    if (more) late.push(ctx.text(ctx.svg, more, { x: 0, y: H - ctx.fs(14) * 0.6, size: ctx.fs(14), cls: 'viz-tick' }));

    const t0 = ctx.enter(face, { kind: 'fade', delay: 120, duration: 600 });
    ctx.enter(num && num.g, { kind: 'fade', delay: t0 - 150, duration: 450 });
    const t1 = ctx.enter([...soft, ...marks], { kind: 'fade', delay: 200, stagger: Math.min(40, 700 / Math.max(1, marks.length)), duration: 420 });
    ctx.enter(late, { kind: 'fade', delay: Math.max(t0, t1) - 200, duration: 400 });
  }
});
