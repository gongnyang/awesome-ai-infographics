/* 원 안 원(circle packing): 묶음(계열사) 원 안에 항목(사업부) 원을 값 넓이대로 붙여 쌓고, 묶음 원들을 넓은 판에 가로로 맞물려 놓음.
   결론 항목(기본: 가장 큰 자식 원)은 강조 면으로 칠해 그 안에 이름·근거·값을, 그 원이 든 묶음 원은 옅은 강조 면.
   묶음 이름은 원 윗변을 따라 휘어 쓰고, 나머지 원은 들어갈 때만 이름과 값. 킷 v1.2 */
VIZ.define({
  schema: { rows: { min: 1, max: 24, row: { group: 'text', label: 'text', value: 'num+' } } },
  fields: { sub: 'text?' },
  draw(ctx, d) {
    const { W, H } = ctx;
    if (W < 60 || H < 60) return ctx.empty('그릴 자리가 너무 좁음');
    const groups = [];
    d.rows.forEach((r) => {
      if (!(r.value > 0)) return;
      let g = groups.find((q) => q.label === r.group);
      if (!g) { g = { label: r.group, kids: [], value: 0 }; groups.push(g); }
      let k = g.kids.find((q) => q.label === r.label);
      if (!k) { k = { label: r.label, value: 0, g }; g.kids.push(k); }
      k.value += r.value; g.value += r.value;
    });
    const total = groups.reduce((t, g) => t + g.value, 0);
    if (!total) return ctx.empty('합계가 0이라 원을 그릴 수 없음');
    const desc = (a, b) => b.value - a.value;
    groups.sort(desc);
    groups.forEach((g) => g.kids.sort(desc));
    const kids = groups.flatMap((g) => g.kids);
    let fi = ctx.focus(kids);
    if (fi < 0) fi = 0;
    const fk = kids[fi];
    const fsG = ctx.fs(16);

    // 원 붙여 쌓기: 큰 원부터, 이미 놓은 두 원(또는 한 원)에 맞닿는 자리 가운데 무게중심에 가장 가까운 곳
    const hit = (list, x, y, r, gap) => list.some((c) => Math.hypot(c.x - x, c.y - y) < c.r + r + gap - 1e-6);
    function packKids(list, gap) {
      const out = [];
      list.forEach((c, i) => {
        if (i === 0) { out.push({ ...c, x: 0, y: 0 }); return; }
        if (i === 1) { out.push({ ...c, x: out[0].r + c.r + gap, y: 0 }); return; }
        let best = null, bd = Infinity;
        const mx = out.reduce((t, q) => t + q.x * q.r * q.r, 0) / out.reduce((t, q) => t + q.r * q.r, 0);
        const my = out.reduce((t, q) => t + q.y * q.r * q.r, 0) / out.reduce((t, q) => t + q.r * q.r, 0);
        for (let a = 0; a < out.length; a++) for (let b = a + 1; b < out.length; b++) {
          const A = out[a], B = out[b], ra = A.r + c.r + gap, rb = B.r + c.r + gap;
          const dx = B.x - A.x, dy = B.y - A.y, dd = Math.hypot(dx, dy);
          if (dd > ra + rb || dd < Math.abs(ra - rb) || dd === 0) continue;
          const l = (ra * ra - rb * rb + dd * dd) / (2 * dd), h = Math.sqrt(Math.max(0, ra * ra - l * l));
          for (const s of [1, -1]) {
            const x = A.x + dx * l / dd - s * dy * h / dd, y = A.y + dy * l / dd + s * dx * h / dd;
            if (hit(out, x, y, c.r, gap)) continue;
            const q = Math.hypot(x - mx, y - my) + Math.hypot(x, y) * 0.3;
            if (q < bd) { bd = q; best = { x, y }; }
          }
        }
        if (!best) { const far = Math.max(...out.map((q) => Math.hypot(q.x, q.y) + q.r)); best = { x: 0, y: far + c.r + gap }; }
        out.push({ ...c, ...best });
      });
      // 감싸는 원: 바깥 끝점들을 다 담는 가장 작은 원을 반복으로 근사
      let ex = 0, ey = 0;
      for (let it = 1; it <= 240; it++) {
        let far = out[0], fd = -1;
        out.forEach((q) => { const v = Math.hypot(q.x - ex, q.y - ey) + q.r; if (v > fd) { fd = v; far = q; } });
        const dd = Math.hypot(far.x - ex, far.y - ey);
        const tx = dd ? far.x + (far.x - ex) / dd * far.r : far.x + far.r, ty = dd ? far.y + (far.y - ey) / dd * far.r : far.y;
        ex += (tx - ex) / (it + 1); ey += (ty - ey) / (it + 1);
      }
      const er = Math.max(...out.map((q) => Math.hypot(q.x - ex, q.y - ey) + q.r));
      out.forEach((q) => { q.x -= ex; q.y -= ey; });
      return { items: out, r: er };
    }

    // 판 맞춤: 넓이 비율 k(값 1당 화면 넓이)를 정하면 묶음 원 크기가 정해짐. 묶음 원을 왼쪽부터 위·아래 벽과 이웃에 맞닿게 놓음
    const gapK = ctx.clamp(Math.min(W, H) * 0.008, 2, 5), gapG = ctx.clamp(Math.min(W, H) * 0.014, 5, 10);
    const headPad = fsG * 1.65;
    function packGroups(k) {
      return groups.map((g) => {
        const p = packKids(g.kids.map((c) => ({ ref: c, r: Math.sqrt(c.value * k / Math.PI) })), gapK);
        const named = g.label ? headPad : fsG * 0.6;
        return { ref: g, items: p.items, inner: p.r, r: p.r + named, shift: (named - fsG * 0.6) / 2 };
      });
    }
    function strip(gs, y0) {
      const placed = [];
      for (const g of gs) {
        if (g.r * 2 > H) return null;
        if (!placed.length) { placed.push({ ...g, x: g.r, y: y0 === 't' ? g.r : y0 === 'b' ? H - g.r : H / 2 }); continue; }
        const cand = [];
        const walls = [g.r, H - g.r, H / 2];
        walls.forEach((y) => cand.push({ x: g.r, y }));
        placed.forEach((A) => {
          walls.forEach((y) => { const dy = y - A.y, rr = A.r + g.r + gapG; if (Math.abs(dy) <= rr) { const q = Math.sqrt(rr * rr - dy * dy); cand.push({ x: A.x + q, y }, { x: A.x - q, y }); } });
          placed.forEach((B) => {
            if (B === A) return;
            const ra = A.r + g.r + gapG, rb = B.r + g.r + gapG, dx = B.x - A.x, dy = B.y - A.y, dd = Math.hypot(dx, dy);
            if (!dd || dd > ra + rb || dd < Math.abs(ra - rb)) return;
            const l = (ra * ra - rb * rb + dd * dd) / (2 * dd), h = Math.sqrt(Math.max(0, ra * ra - l * l));
            [1, -1].forEach((s) => cand.push({ x: A.x + dx * l / dd - s * dy * h / dd, y: A.y + dy * l / dd + s * dx * h / dd }));
          });
        });
        let best = null;
        cand.forEach((c) => {
          if (c.y < g.r - 0.5 || c.y > H - g.r + 0.5 || c.x < g.r - 0.5) return;
          if (placed.some((q) => Math.hypot(q.x - c.x, q.y - c.y) < q.r + g.r + gapG - 0.5)) return;
          if (!best || c.x + g.r < best.x + g.r - 0.5 || (Math.abs(c.x - best.x) <= 0.5 && Math.abs(c.y - H / 2) < Math.abs(best.y - H / 2))) best = c;
        });
        if (!best) return null;
        placed.push({ ...g, x: best.x, y: best.y });
      }
      const width = Math.max(...placed.map((q) => q.x + q.r));
      return width <= W ? { placed, width } : null;
    }
    // 놓는 순서: 묶음 6개 이하면 모든 순서, 그보다 많으면 큰 순서만. 같은 k에서 하나라도 들어가면 됨
    const perms = (arr) => arr.length <= 1 ? [arr] : arr.flatMap((x, i) => perms([...arr.slice(0, i), ...arr.slice(i + 1)]).map((p) => [x, ...p]));
    const orders = groups.length <= 6 ? perms(groups.map((_, i) => i)) : [groups.map((_, i) => i)];
    function layout(k) {
      const gs = packGroups(k);
      let bestL = null;
      for (const o of orders) for (const y0 of ['m', 't', 'b']) {
        const t = strip(o.map((i) => gs[i]), y0);
        if (t && (!bestL || t.width < bestL.width)) bestL = t;
        if (bestL && orders.length > 24) return bestL;
      }
      return bestL;
    }
    let lo = 0, hi = W * H / total, L = null;
    for (let it = 0; it < 24; it++) {
      const m = (lo + hi) / 2, t = layout(m);
      if (t) { lo = m; L = t; } else hi = m;
    }
    if (!L) return ctx.empty('원을 놓을 자리가 모자람');
    const dx0 = (W - L.width) / 2;

    const rad = (c) => c.r;
    const circleD = (x, y, r) => `M${x - r},${y}a${r},${r} 0 1 0 ${r * 2},0a${r},${r} 0 1 0 ${-r * 2},0Z`;
    const marks = [], late = [], softs = [];
    let face = null, num = null, uid = 0;
    const idBase = 'cp' + Math.round(W) + 'x' + Math.round(H);
    const share = ctx.div(fk.value * 100, total);
    const nK = kids.length - 1;
    L.placed.forEach((G) => {
      const gx = G.x + dx0, gy = G.y, onPath = G.ref === fk.g;
      let gnode;
      if (onPath) { gnode = ctx.focusFill(ctx.svg, { d: circleD(gx, gy, G.r) }, { dir: 'y', soft: true }); softs.push(gnode); }
      else { gnode = ctx.el('circle', { class: ctx.step(4), cx: gx, cy: gy, r: G.r }); marks.push(gnode); }
      ctx.el('title', null, onPath ? gnode.firstChild : gnode).textContent = `${G.ref.label} ${ctx.fmt(G.ref.value, { digits: 0 })}`;
      // 묶음 이름: 원 윗변 안쪽을 따라 휘어 씀(들어갈 때만)
      if (G.ref.label) {
        const rr = G.r - fsG * 0.95, lw = ctx.measure(G.ref.label, { size: fsG, cls: 'viz-label is-focus' });
        if (rr > fsG && lw < Math.PI * rr * 0.8) {
          const id = `${idBase}-g${uid++}`;
          ctx.el('path', { id, d: `M${gx - rr},${gy}A${rr},${rr} 0 0 1 ${gx + rr},${gy}`, fill: 'none', stroke: 'none' });
          const t = ctx.el('text', { class: 'viz-label is-focus', 'text-anchor': 'middle', 'dominant-baseline': 'central' });
          t.style.fontSize = fsG + 'px';
          const tp = ctx.el('textPath', { href: '#' + id, startOffset: '50%' }, t);
          tp.textContent = G.ref.label;
          late.push(t);
        }
      }
      G.items.forEach((c) => {
        const k = c.ref, x = gx + c.x, y = gy + c.y + G.shift, r = rad(c);
        const tip = `${G.ref.label} › ${k.label} ${ctx.fmt(k.value, { digits: 0 })}`;
        if (k === fk) {
          face = ctx.focusFill(ctx.svg, { d: circleD(x, y, r) }, { dir: 'y' });
          ctx.el('title', null, face.firstChild).textContent = tip;
          // 원 안에 드는 사각(가로:세로 약 1.14)
          const box = { x: x - r * 0.75, y: y - r * 0.66, w: r * 1.5, h: r * 1.32 };
          const sub = d.sub || [G.ref.label, `전체의 ${ctx.fmt(share, { format: 'percent', digits: share < 10 ? 1 : 0 })}`].filter(Boolean).join(' · ');
          const base = { box, value: k.value, digits: 0, unit: d.unit || '', on: face, out: 'none', align: 'bl' };
          num = ctx.numberIn(ctx.svg, { ...base, label: k.label, sub });
          if (!num.g) num = ctx.numberIn(ctx.svg, { ...base, label: k.label, min: ctx.fs(22) });
          if (!num.g) num = ctx.numberIn(ctx.svg, { ...base, min: ctx.fs(18) });
          if (!num.g) num = ctx.numberIn(ctx.svg, { ...base, unit: '', min: ctx.fs(18) });
          if (!num.g) num = null;
          return;
        }
        const rank = kids.indexOf(k) - (kids.indexOf(k) > fi ? 1 : 0);
        const st = 1 + Math.min(2, Math.floor(rank * 3 / Math.max(1, nK)));
        const cnode = ctx.el('circle', { class: ctx.step(st), cx: x, cy: y, r });
        ctx.el('title', null, cnode).textContent = tip;
        marks.push(cnode);
        // 이름(어절 두 줄까지)과 값을 원 가운데에, 원 안 사각에 들 때만
        const size = ctx.fs(ctx.clamp(r * 0.2, 14, 20)), ls = { size, cls: 'viz-in-label' }, vs = { size: ctx.fs(size * 1.12), cls: 'viz-in-value' };
        const val = ctx.fmt(k.value, { digits: 0, unit: false });
        const words = k.label.split(/\s+/);
        const opts = [[k.label]];
        if (words.length > 1) {
          let bl = null, bw = Infinity;
          for (let j = 1; j < words.length; j++) { const a = words.slice(0, j).join(' '), b = words.slice(j).join(' '), m = Math.max(ctx.measure(a, ls), ctx.measure(b, ls)); if (m < bw) { bw = m; bl = [a, b]; } }
          opts.push(bl);
        }
        const fit = (lines, withVal) => {
          const lh = size * 1.2, w = Math.max(...lines.map((q) => ctx.measure(q, ls)), withVal ? ctx.measure(val, vs) : 0);
          const h = lh * lines.length + (withVal ? vs.size * 1.2 : 0);
          return Math.hypot(w / 2, h / 2) <= r - 4 ? { lines, withVal, lh, h } : null;
        };
        const got = fit(opts[0], true) || (opts[1] && fit(opts[1], true)) || fit(opts[0], false) || (opts[1] && fit(opts[1], false));
        if (!got) return;
        const g = ctx.el('g'), on = 'on-s' + (st + 1), ty = y - got.h / 2;
        got.lines.forEach((q, j) => ctx.text(g, q, { x, y: ty + got.lh * (j + 0.5), size, cls: 'viz-in-label ' + on, anchor: 'middle', keep: false }));
        if (got.withVal) ctx.text(g, val, { x, y: ty + got.lh * got.lines.length + vs.size * 0.6, size: vs.size, cls: 'viz-in-value ' + on, anchor: 'middle', keep: false });
        late.push(g);
      });
    });
    if (face) ctx.svg.appendChild(face);
    if (num && num.g) ctx.svg.appendChild(num.g);
    const more = ctx.moreText('rows');
    if (more) late.push(ctx.text(ctx.svg, more, { x: W, y: H - ctx.fs(14) * 0.6, size: ctx.fs(14), cls: 'viz-tick', anchor: 'end' }));

    const t0 = ctx.enter(face, { kind: 'fade', delay: 120, duration: 600 });
    ctx.enter(num && num.g, { kind: 'fade', delay: t0 - 150, duration: 450 });
    const t1 = ctx.enter([...softs, ...marks], { kind: 'fade', delay: 220, stagger: Math.min(45, 700 / Math.max(1, marks.length)), duration: 420 });
    ctx.enter(late, { kind: 'fade', delay: Math.max(t0, t1) - 200, duration: 400 });
  }
});
