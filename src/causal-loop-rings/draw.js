/* 인과 고리: 강화·균형 고리를 맞물린 원으로 그림. 두 고리가 함께 쓰는 변수는 두 원이 만나는 점에 놓고, 인과선은 원 둘레를 따라 도는 호.
   계속 커지는 강화 고리 하나만 짙은 남색 선이고 그 안에 가는 회전 화살 띠(강조 면)가 배수 숫자를 감쌈. 숫자는 띠 안 원판 위.
   균형 고리는 옅은 남색 가는 선과 가는 테 캡슐 회전 화살. 선 끝 +/−는 같은 방향·반대 방향, 늦게 나타나는 영향은 이중 빗금. 킷 v1.4 */
VIZ.define({
  schema: {
    vars: { min: 2, max: 12, row: { label: 'text' } },
    links: { min: 1, max: 24, row: { from: 'text', to: 'text', sign: 'text?', delay: 'bool?' } },
    loops: { min: 0, max: 3, row: { label: 'text', vars: 'list', value: 'num?', sub: 'text?' } }
  },
  draw(ctx, d) {
    const { W, H } = ctx;
    const nar = ctx.narrow;
    const TAU = Math.PI * 2;
    const fsz = ctx.fs(16), ts = ctx.fs(14);
    const lst = { size: fsz, cls: 'viz-label', weight: 600 };

    // 변수·인과선: 이름 중복은 앞 것만
    const vars = new Map();
    d.vars.forEach((v) => { if (!vars.has(v.label)) vars.set(v.label, { label: v.label }); });
    const linkMap = new Map();
    const neg = (s) => /^(-|−|–|neg|negative|음|반대)$/i.test(String(s === undefined ? '+' : s).trim());
    d.links.forEach((l) => {
      const k = l.from + '\u0001' + l.to;
      if (linkMap.has(k) || !vars.has(l.from) || !vars.has(l.to) || l.from === l.to) return;
      linkMap.set(k, { from: l.from, to: l.to, neg: neg(l.sign), delay: l.delay === true, used: false });
    });
    if (!linkMap.size) return ctx.empty('이을 인과선이 없음');

    // 고리: 데이터에 있으면 그대로(이름 중복 뺌), 없으면 인과선에서 찾음(길이 6까지)
    let loops = [];
    const seenL = new Set();
    (d.loops || []).forEach((lp) => {
      if (seenL.has(lp.label)) return;
      const mem = [];
      (Array.isArray(lp.vars) ? lp.vars : []).forEach((x) => { const s = String(x); if (vars.has(s) && !mem.includes(s)) mem.push(s); });
      if (mem.length < 2) return;
      seenL.add(lp.label);
      loops.push({ label: lp.label, mem, value: lp.value, sub: lp.sub || '' });
    });
    if (!loops.length) {
      const names = [...vars.keys()], found = [];
      const out = (a) => [...linkMap.values()].filter((l) => l.from === a).map((l) => l.to);
      names.forEach((st, si) => {
        const walk = (path) => {
          if (found.length > 40 || path.length > 6) return;
          out(path[path.length - 1]).forEach((nx) => {
            if (nx === st && path.length >= 2) found.push(path.slice());
            else if (!path.includes(nx) && names.indexOf(nx) > si) walk(path.concat(nx));
          });
        };
        walk([st]);
      });
      loops = found.slice(0, 3).map((mem, i) => ({ label: `고리 ${String.fromCharCode(65 + i)}`, mem, value: undefined, sub: '' }));
    }
    loops.forEach((lp) => {
      lp.links = lp.mem.map((a, i) => { const b = lp.mem[(i + 1) % lp.mem.length]; const l = linkMap.get(a + '\u0001' + b); if (l) l.used = true; return { a, b, l }; });
      lp.reinf = lp.links.filter((x) => x.l && x.l.neg).length % 2 === 0;
    });
    let focus = loops.find((lp) => d.focus !== undefined && lp.label === String(d.focus)) || loops.find((lp) => lp.reinf) || loops[0];

    // 고리 차례: 강조 고리를 가운데(3개), 둘이면 왼쪽
    const others = loops.filter((lp) => lp !== focus);
    const rings = focus ? (others.length >= 2 ? [others[0], focus, others[1]] : [focus].concat(others)) : [];
    const shared = (a, b) => a.mem.find((m) => b.mem.includes(m));

    // 배치: 강조 원 반지름 rF, 나머지 0.74배. 맞닿는 고리는 겹쳐 놓고 함께 쓰는 변수를 아래 교점에
    const lineH = fsz * 1.22, maxLW = Math.max(fsz * 5, Math.min(W * 0.2, nar ? 150 : 210));
    const labelBox = (name) => {
      const ls = ctx.wrap(name, maxLW, lst, 2);
      const w = Math.max(...ls.map((s) => ctx.measure(s, lst)), 1);
      return { lines: ls, w, h: ls.length * lineH };
    };
    vars.forEach((v) => { Object.assign(v, labelBox(v.label)); });
    const layout = (rF) => {
      const rB = rF * 0.74;
      const R = rings.map((lp) => ({ lp, r: lp === focus ? rF : rB, x: 0, y: 0 }));
      for (let i = 1; i < R.length; i++) {
        const sv = shared(R[i - 1].lp, R[i].lp);
        R[i].x = R[i - 1].x + (sv ? (R[i - 1].r + R[i].r) * 0.8 : R[i - 1].r + R[i].r + fsz * 3);
      }
      const pos = new Map();
      for (let i = 1; i < R.length; i++) {
        const sv = shared(R[i - 1].lp, R[i].lp);
        if (!sv || pos.has(sv)) continue;
        const a = R[i - 1], b = R[i], dd = b.x - a.x;
        const ax = (a.r * a.r - b.r * b.r + dd * dd) / (2 * dd), hh = Math.sqrt(Math.max(0, a.r * a.r - ax * ax));
        pos.set(sv, { x: a.x + ax, y: hh });
      }
      // 고리마다 남은 변수를 둘레에 고르게. 도는 방향은 고정점 사이 간격이 가장 넓어지는 쪽
      const order = R.slice().sort((p, q) => (q.lp === focus) - (p.lp === focus));
      order.forEach((g) => {
        const m = g.lp.mem, k = m.length;
        const ang = m.map((nm) => (pos.has(nm) ? Math.atan2(pos.get(nm).y - g.y, pos.get(nm).x - g.x) : null));
        const fixed = ang.map((a, i) => (a === null ? -1 : i)).filter((i) => i >= 0);
        let best = null;
        [1, -1].forEach((s) => {
          const A = ang.slice();
          let score = Infinity;
          if (!fixed.length) { for (let j = 0; j < k; j++) A[j] = -Math.PI / 2 + s * TAU * j / k; score = TAU / k; }
          else {
            fixed.forEach((fi, q) => {
              const fj = fixed[(q + 1) % fixed.length];
              const gaps = ((fj - fi + k) % k || k) - 1;
              let span = fixed.length === 1 ? TAU : ((s * (A[fj] - A[fi])) % TAU + TAU) % TAU;
              if (span < 1e-6) span = TAU;
              score = Math.min(score, span / (gaps + 1));
              for (let t = 1; t <= gaps; t++) A[(fi + t) % k] = A[fi] + s * span * t / (gaps + 1);
            });
          }
          if (!best || score > best.score + 1e-6) best = { s, A, score };
        });
        g.s = best.s; g.A = best.A;
        m.forEach((nm, j) => { if (!pos.has(nm)) pos.set(nm, { x: g.x + g.r * Math.cos(best.A[j]), y: g.y + g.r * Math.sin(best.A[j]) }); });
      });
      // 고리 밖 변수: 아래 줄
      const loose = [...vars.keys()].filter((nm) => !pos.has(nm));
      let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
      const grow = (x0, y0, x1, y1) => { minX = Math.min(minX, x0); maxX = Math.max(maxX, x1); minY = Math.min(minY, y0); maxY = Math.max(maxY, y1); };
      R.forEach((g) => grow(g.x - g.r, g.y - g.r, g.x + g.r, g.y + g.r));
      pos.forEach((p, nm) => { const v = vars.get(nm); grow(p.x - v.w / 2 - 6, p.y - v.h / 2 - 4, p.x + v.w / 2 + 6, p.y + v.h / 2 + 4); });
      if (loose.length) {
        const y = maxY + fsz * 2.2, span = Math.max(maxX - minX, 1);
        loose.forEach((nm, j) => { const v = vars.get(nm); pos.set(nm, { x: minX + span * (j + 0.5) / loose.length, y }); grow(minX, y - v.h / 2, maxX, y + v.h / 2); });
      }
      return { R, pos, minX, maxX, minY, maxY, rB };
    };
    let rF = Math.min(H * 0.45, W * (rings.length >= 3 ? 0.21 : rings.length === 2 ? 0.27 : 0.4));
    let L = layout(rF);
    for (let it = 0; it < 14 && (L.maxX - L.minX > W || L.maxY - L.minY > H); it++) { rF *= 0.93; L = layout(rF); }
    const ox = (W - (L.maxX + L.minX)) / 2, oy = (H - (L.maxY + L.minY)) / 2;
    L.R.forEach((g) => { g.x += ox; g.y += oy; });
    L.pos.forEach((p) => { p.x += ox; p.y += oy; });
    const P = L.pos;

    // 호 끝을 변수 이름 상자 밖으로 당김
    const pad = fsz * 0.35;
    const outside = (nm, x, y) => { const p = P.get(nm), v = vars.get(nm); return Math.abs(x - p.x) > v.w / 2 + pad || Math.abs(y - p.y) > v.h / 2 + pad; };
    const trim = (g, nm, th, dir) => { let dl = 0; while (dl < 1.4 && !outside(nm, g.x + g.r * Math.cos(th + dir * dl), g.y + g.r * Math.sin(th + dir * dl))) dl += 0.01; return th + dir * dl; };
    const pt = (g, r, th) => [g.x + r * Math.cos(th), g.y + r * Math.sin(th)];
    const arcD = (g, r, a, b, s) => {
      const span = ((s * (b - a)) % TAU + TAU) % TAU;
      const [x0, y0] = pt(g, r, a), [x1, y1] = pt(g, r, b);
      return `M${x0} ${y0}A${r} ${r} 0 ${span > Math.PI ? 1 : 0} ${s > 0 ? 1 : 0} ${x1} ${y1}`;
    };
    const head = (x, y, tx, ty, size) => `M${x + tx * size * 0.35} ${y + ty * size * 0.35}L${x - tx * size + ty * size * 0.55} ${y - ty * size - tx * size * 0.55}L${x - tx * size - ty * size * 0.55} ${y - ty * size + tx * size * 0.55}Z`;

    const back = [], front = [], labs = [], signs = [];
    const fsw = ctx.clamp(rF * 0.025, 3, 6), gsw = ctx.clamp(rF * 0.01, 1.5, 2.2);
    const ink = (el, on) => { el.style.stroke = on ? 'var(--ink-ramp-1)' : 'var(--ink-ramp-3)'; };
    const fillInk = (el, on) => { el.style.fill = on ? 'var(--ink-ramp-1)' : 'var(--ink-ramp-3)'; };
    // 늦은 영향: 호 가운데에 선을 가로지르는 짧은 빗금 두 개
    const hatch = (parent, g, th, on) => {
      const len = (on ? fsw : gsw) * 1.6 + fsz * 0.45, gap = Math.max(4, fsz * 0.28);
      [-1, 1].forEach((k) => {
        const t2 = th + (k * gap) / g.r;
        const [xa, ya] = pt(g, g.r - len, t2 - 0.03), [xb, yb] = pt(g, g.r + len, t2 + 0.03);
        const h = ctx.el('path', { d: `M${xa} ${ya}L${xb} ${yb}`, fill: 'none' }, parent);
        ink(h, on); h.style.strokeWidth = Math.max(2, (on ? fsw : gsw) * 0.55) + 'px'; h.style.strokeLinecap = 'round';
      });
    };

    // 고리 호: 변수에서 변수로 둘레를 따라. 강조 고리는 굵은 강조색, 나머지는 가는 회색
    L.R.forEach((g) => {
      const on = g.lp === focus;
      const grp = ctx.el('g');
      g.lp.links.forEach((x, j) => {
        const ta = Math.atan2(P.get(x.a).y - g.y, P.get(x.a).x - g.x), tb = Math.atan2(P.get(x.b).y - g.y, P.get(x.b).x - g.x);
        let a = trim(g, x.a, ta, g.s), b = trim(g, x.b, tb, -g.s);
        const sw = on ? fsw : gsw, hs = Math.max(7, sw * 2.2 + 3);
        const bEnd = b - (g.s * hs * 0.6) / g.r;
        const p = ctx.el('path', { d: arcD(g, g.r, a, bEnd, g.s), fill: 'none' }, grp);
        ink(p, on); p.style.strokeWidth = sw + 'px'; p.style.strokeLinecap = 'butt';
        if (!x.l) p.style.strokeDasharray = `${sw * 1.5} ${sw * 1.5}`;
        const [hx, hy] = pt(g, g.r, b), tx = -Math.sin(b) * g.s, ty = Math.cos(b) * g.s;
        const ah = ctx.el('path', { d: head(hx, hy, tx, ty, hs) }, grp); fillInk(ah, on);
        if (x.l) {
          // 부호: 화살 바로 뒤 원 바깥쪽
          // 화살 뒤 원 바깥(바깥이 다른 고리 안이면 안쪽). 다른 부호·변수 이름과 겹치면 뒤로 물리거나 반대쪽
          const off = (on ? Math.max(fsw, 5) : gsw) / 2 + fsz * 0.85, half = fsz * 0.6;
          const hitBox = (x, y) => signs.some((q) => Math.abs(q[0] - x) < half * 2 && Math.abs(q[1] - y) < half * 2) || [...P.entries()].some(([nm, q]) => { const v = vars.get(nm); return Math.abs(q.x - x) < v.w / 2 + half && Math.abs(q.y - y) < v.h / 2 + half; });
          const cands = [];
          [0.9, 1.7, 2.5].forEach((k) => {
            const sa = b - (g.s * (hs + fsz * k)) / g.r;
            const out = pt(g, g.r + off, sa), inn = pt(g, g.r - off, sa);
            const outBad = L.R.some((o) => o !== g && Math.hypot(out[0] - o.x, out[1] - o.y) < o.r);
            (outBad ? [inn, out] : [out, inn]).forEach((c) => cands.push(c));
          });
          const inOther = (c) => L.R.some((o) => o !== g && Math.hypot(c[0] - o.x, c[1] - o.y) < o.r - fsz * 0.4);
          const [sx, sy] = cands.find((c) => !hitBox(c[0], c[1]) && !inOther(c)) || cands.find((c) => !hitBox(c[0], c[1])) || cands[0];
          signs.push([sx, sy]);
          labs.push(ctx.text(ctx.svg, x.l.neg ? '−' : '+', { x: sx, y: sy, size: on ? ctx.fs(fsz * 1.2) : fsz, cls: on ? 'viz-label is-focus' : 'viz-value', anchor: 'middle', weight: 700, keep: false }));
          if (x.l.delay) {
            const span = ((g.s * (bEnd - a)) % TAU + TAU) % TAU;
            hatch(grp, g, a + g.s * span / 2, on);
          }
        }
      });
      (on ? front : back).push(grp);
    });

    // 고리에 안 든 인과선: 두 변수 사이 휜 선
    linkMap.forEach((l) => {
      if (l.used) return;
      const a = P.get(l.from), b = P.get(l.to);
      if (!a || !b) return;
      const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2, dx = b.x - a.x, dy = b.y - a.y;
      const cx = mx - dy * 0.18, cy = my + dx * 0.18;
      const va = vars.get(l.from), vb = vars.get(l.to);
      const cut = (v, x0, y0, x1, y1) => { const ux = x1 - x0, uy = y1 - y0, u = Math.hypot(ux, uy) || 1; const t = Math.min((v.w / 2 + pad) / Math.max(Math.abs(ux / u), 1e-3), (v.h / 2 + pad) / Math.max(Math.abs(uy / u), 1e-3)); return [x0 + ux / u * t, y0 + uy / u * t]; };
      const [x0, y0] = cut(va, a.x, a.y, cx, cy), [x1, y1] = cut(vb, b.x, b.y, cx, cy);
      const grp = ctx.el('g');
      const p = ctx.el('path', { d: `M${x0} ${y0}Q${cx} ${cy} ${x1} ${y1}`, fill: 'none' }, grp);
      ink(p, false); p.style.strokeWidth = gsw + 'px';
      const ux = x1 - cx, uy = y1 - cy, u = Math.hypot(ux, uy) || 1;
      fillInk(ctx.el('path', { d: head(x1, y1, ux / u, uy / u, Math.max(7, gsw * 2.2 + 3)) }, grp), false);
      labs.push(ctx.text(ctx.svg, l.neg ? '−' : '+', { x: (x1 + cx) / 2 - uy / u * fsz * 0.8, y: (y1 + cy) / 2 + ux / u * fsz * 0.8, size: fsz, cls: 'viz-value', anchor: 'middle', weight: 700, keep: false }));
      back.push(grp);
    });

    // 회전 화살: 고리 안쪽 띠. 강조 고리는 강조 면, 나머지는 작은 회색 띠 + 고리 이름
    const band = (g, ro, ri, s) => {
      const span = TAU * 0.83, t0 = -Math.PI / 2 - s * span / 2, t1 = t0 + s * span, ext = (ro - ri) * 0.55, tip = Math.min(0.5, ((ro - ri) * 1.6) / ((ro + ri) / 2));
      const big = span > Math.PI ? 1 : 0, sw1 = s > 0 ? 1 : 0, sw0 = s > 0 ? 0 : 1;
      const [ox0, oy0] = pt(g, ro, t0), [ox1, oy1] = pt(g, ro, t1), [ix1, iy1] = pt(g, ri, t1), [ix0, iy0] = pt(g, ri, t0);
      const [ex1, ey1] = pt(g, ro + ext, t1), [tx, ty] = pt(g, (ro + ri) / 2, t1 + s * tip), [ex2, ey2] = pt(g, ri - ext, t1);
      return `M${ox0} ${oy0}A${ro} ${ro} 0 ${big} ${sw1} ${ox1} ${oy1}L${ex1} ${ey1}L${tx} ${ty}L${ex2} ${ey2}L${ix1} ${iy1}A${ri} ${ri} 0 ${big} ${sw0} ${ix0} ${iy0}Z`;
    };
    let face = null, res = null;
    const centerLabs = [];
    L.R.forEach((g) => {
      if (g.lp === focus) {
        const ro = g.r * 0.74, ri = g.r * 0.65, rd = ri - 0.5;
        // 띠 안 원판(흰 면 + 가는 테): 숫자를 띠에 이어 붙은 받침 위에
        const disc = ctx.el('circle', { class: 'viz-box is-lift', cx: g.x, cy: g.y, r: rd });
        back.push(disc);
        face = ctx.focusFill(ctx.svg, { d: band(g, ro, ri, g.s) }, { dir: 'y' });
        const side = rd * 1.4, box = { x: g.x - side / 2, y: g.y - side / 2, w: side, h: side };
        const v = g.lp.value;
        if (typeof v === 'number' && isFinite(v)) {
          const base = { box, value: v, digits: Math.abs(v) < 10 ? 1 : 0, unit: d.unit || '', out: 'none', align: 'center', kind: 'diagram' };
          res = ctx.numberIn(ctx.svg, { ...base, label: g.lp.label, sub: g.lp.sub, min: ctx.fs(30), shrink: false });
          if (!res.g) res = ctx.numberIn(ctx.svg, { ...base, label: g.lp.label, min: ctx.fs(30), shrink: false });
          if (!res.g) res = ctx.numberIn(ctx.svg, { ...base, min: ctx.fs(20) });
        }
        if (!res || !res.g) centerLabs.push(ctx.text(ctx.svg, g.lp.label, { x: g.x, y: g.y, size: ctx.fs(fsz * 1.4), cls: 'viz-label is-focus', anchor: 'middle', maxW: side, lines: 2, weight: 700, keep: false }));
        return;
      }
      const ro = g.r * 0.5, ri = g.r * 0.44;
      const b = ctx.el('path', { class: 'viz-cap', d: band(g, ro, ri, g.s) });
      b.style.stroke = 'var(--ink-ramp-4)';
      back.push(b);
      const mw = g.r * 0.4 * 1.8, ls = ctx.wrap(g.lp.label, mw, { size: fsz, cls: 'viz-label', weight: 650 }, 2);
      const tag = g.lp.reinf ? '강화' : '균형', tagOk = g.r * 0.4 * 2 > fsz * (ls.length + 1.6);
      const tot = ls.length * fsz * 1.2 + (tagOk ? ts * 1.2 : 0);
      let ty = g.y - tot / 2 + fsz * 0.6;
      ls.forEach((l) => { centerLabs.push(ctx.text(ctx.svg, l, { x: g.x, y: ty, size: fsz, cls: 'viz-label is-focus', anchor: 'middle', weight: 650, keep: false })); ty += fsz * 1.2; });
      if (tagOk) centerLabs.push(ctx.text(ctx.svg, tag, { x: g.x, y: ty - fsz * 0.6 + ts * 0.6, size: ts, cls: 'viz-tick', anchor: 'middle', keep: false }));
    });

    // 변수 이름: 둘레 위 제자리, 바탕색 테두리로 선과 떼어 놓음
    const names = [];
    const onFocus = new Set(focus ? focus.mem : []);
    P.forEach((p, nm) => {
      const v = vars.get(nm), g = ctx.el('g');
      let y = p.y - v.h / 2 + lineH / 2;
      v.lines.forEach((s) => {
        const t = ctx.text(g, s, { x: p.x, y, size: fsz, cls: onFocus.has(nm) ? 'viz-label is-focus' : 'viz-label', anchor: 'middle', weight: onFocus.has(nm) ? 700 : 600, keep: false });
        t.style.stroke = 'var(--bg)'; t.style.strokeWidth = '5px'; t.style.paintOrder = 'stroke'; t.style.strokeLinejoin = 'round';
        y += lineH;
      });
      names.push(g);
    });

    const t1 = ctx.enter(back, { kind: 'fade', delay: 60, stagger: 60, duration: 360 });
    const t2 = ctx.enter(face, { kind: 'fade', delay: 120, duration: 520 });
    ctx.enter(res && res.g, { kind: 'fade', dy: 8, delay: t2 - 200, duration: 380 });
    ctx.enter(front, { kind: 'fade', delay: Math.max(t1, t2) - 300, duration: 420 });
    ctx.enter(names.concat(labs).concat(centerLabs), { kind: 'fade', delay: 200, duration: 360 });
  }
});
