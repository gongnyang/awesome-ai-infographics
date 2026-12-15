/* 방사 분류 나무: 가운데 흰 타원이 뿌리, 첫째 단 갈래는 뿌리를 둘러싼 옅은 톤 + 가는 테 부채꼴, 그 가장자리에서 뻗는 남색 가지가 바깥 원 위 잎(흰 고리 + 남색 심)에 닿음.
   가지 굵기·짙기는 잎 값. 잎마다 같은 각도. 지금 다루는 갈래 하나는 맨 위로 돌려 부채꼴(다른 갈래와 같은 두께)만 강조색으로 칠하고,
   그 위에 이어 붙은 가로 받침 안에 갈래 이름·값·몫을 넣음. 그 갈래 가지는 받침 윗변에서 출발하는 그라디언트 선. 킷 v1.4 */
VIZ.define({
  schema: { rows: { min: 3, max: 30, row: { label: 'text', parent: 'text?', value: 'num?' } } },
  fields: { sub: 'text?' },
  draw(ctx, d) {
    const { W, H } = ctx;
    if (W < 160 || H < 120) return ctx.empty('그릴 자리가 너무 좁음');

    // 마디: 이름이 같으면 처음 것만. 뿌리는 부모가 없거나 부모를 못 찾는 첫 행. 깊이 3단까지
    const nodes = new Map();
    d.rows.forEach((r) => {
      const k = String(r.label).trim();
      if (!k || nodes.has(k)) return;
      nodes.set(k, { label: k, up: r.parent === undefined || r.parent === null ? '' : String(r.parent).trim(), value: r.value, kids: [] });
    });
    const all = [...nodes.values()];
    const root = all.find((n) => !n.up || !nodes.has(n.up) || n.up === n.label);
    if (!root) return ctx.empty('뿌리(부모 없는 행)가 없음');
    const seen = new Set([root.label]), queue = [root];
    root.depth = 0;
    while (queue.length) {
      const p = queue.shift();
      all.forEach((n) => { if (!seen.has(n.label) && n.up === p.label && p.depth < 3) { seen.add(n.label); n.depth = p.depth + 1; n.par = p; p.kids.push(n); queue.push(n); } });
    }
    // 값: 잎은 value(없으면 값이 하나도 없을 때만 1), 마디는 아래 합. 0인 갈래는 뺌
    const anyV = all.some((n) => seen.has(n.label) && n !== root && typeof n.value === 'number' && isFinite(n.value) && n.value > 0);
    const count = (n) => {
      if (!n.kids.length) { n.cnt = typeof n.value === 'number' && isFinite(n.value) && n.value > 0 ? n.value : anyV ? 0 : 1; return n.cnt; }
      n.kids.forEach(count);
      n.kids = n.kids.filter((k) => k.cnt > 0);
      n.cnt = n.kids.reduce((s, k) => s + k.cnt, 0);
      return n.cnt;
    };
    count(root);
    const petals = root.kids;
    if (!(root.cnt > 0) || !petals.length) return ctx.empty('값이 있는 갈래가 없음');
    const unit = anyV ? (d.unit || '') : '개';
    const leaves = [], mids = [];
    const walk = (n, p) => { n.petal = p; if (!n.kids.length) leaves.push(n); else { if (n.depth >= 2) mids.push(n); n.kids.forEach((k) => walk(k, p)); } };
    petals.forEach((p) => walk(p, p));
    const maxDepth = Math.max(...leaves.map((n) => n.depth));

    // 강조 갈래: 첫째 단 이름·순서 번호·max|min. 더 깊은 마디 이름이면 그 마디의 첫째 단
    let spec = d.focus;
    if (typeof spec === 'string' && nodes.has(spec.trim()) && nodes.get(spec.trim()).petal && nodes.get(spec.trim()).depth > 1) spec = nodes.get(spec.trim()).petal.label;
    const fi = ctx.focus(petals, spec, { by: 'cnt', fallback: 'max' });
    const fp = fi >= 0 ? petals[fi] : null;

    // 크기: 잎 이름이 옆에 들어갈 반지름
    const ls = ctx.fs(15), vsz = ctx.fs(14), fs = ctx.fs(15);
    const vtext = (n) => ctx.fmt(n.cnt, { digits: 1, unit });
    const nameW = (n, on) => ctx.measure(n.label, { size: ls, cls: on ? 'viz-label is-focus' : 'viz-label', weight: on ? 700 : 600 });
    const lw = (n) => nameW(n, n.petal === fp) + vsz * 0.35 + ctx.measure(vtext(n), { size: vsz, cls: 'viz-value' });
    const maxLW = Math.min(W * 0.24, Math.max(...leaves.map(lw)));
    let R = Math.min(H / 2 - ls * 1.75, W / 2 - maxLW - ls * 0.9);
    if (R < H * 0.36) R = Math.max(R, Math.min(H / 2 - ls * 1.2, W / 2 - ls) * 0.86);
    R = Math.max(R, 40);
    const cx = W / 2, cy = H / 2;
    // 넓은 판: 가로로 벌린 타원(가로 배율 sx, 1.55배까지)
    const sx = ctx.clamp((W / 2 - maxLW - ls * 0.9) / R, 1, 1.55);
    const r0 = R * 0.2, rP = R * 0.5, rF = R * 0.84, rM = R * 0.76;

    // 각도: 잎마다 같은 몫(강조 갈래 잎은 갈래가 둘레의 1/3쯤 되게 넓힘), 갈래 사이 틈
    const P = petals.length, gapA = Math.min(0.06, Math.PI * 0.5 / P);
    const nf = fp ? leaves.filter((l) => l.petal === fp).length : 0, no = leaves.length - nf;
    const kf = fp && no && nf ? ctx.clamp((0.34 * no) / (0.66 * nf), 1, 3) : 1;
    const wt = (l) => (l.petal === fp ? kf : 1);
    const tot = Math.PI * 2 - (P > 1 ? P * gapA : 0), sw = leaves.reduce((s, l) => s + wt(l), 0);
    let a = 0;
    petals.forEach((p) => {
      p.a0 = a;
      leaves.filter((l) => l.petal === p).forEach((l) => { const s = tot * wt(l) / sw; l.a0 = a; l.a1 = a + s; a += s; });
      p.a1 = a;
      a += P > 1 ? gapA : 0;
    });
    const tp = fp || petals[0], rot = -Math.PI / 2 - (tp.a0 + tp.a1) / 2;
    petals.forEach((p) => { p.a0 += rot; p.a1 += rot; p.th = (p.a0 + p.a1) / 2; });
    leaves.forEach((l) => { l.a0 += rot; l.a1 += rot; l.th = (l.a0 + l.a1) / 2; });
    const spanOf = (n) => { if (!n.kids.length) return [n.a0, n.a1]; const ss = n.kids.map(spanOf); return [Math.min(...ss.map((s) => s[0])), Math.max(...ss.map((s) => s[1]))]; };
    mids.forEach((m) => { const [s0, s1] = spanOf(m); m.th = (s0 + s1) / 2; });

    const pt = (r, t) => [cx + r * sx * Math.cos(t), cy + r * Math.sin(t)];
    const sector = (ri, ro, t0, t1) => {
      const lg = t1 - t0 > Math.PI ? 1 : 0;
      const [x0, y0] = pt(ro, t0), [x1, y1] = pt(ro, t1), [x2, y2] = pt(ri, t1), [x3, y3] = pt(ri, t0);
      return `M${x0},${y0} A${ro * sx},${ro} 0 ${lg} 1 ${x1},${y1} L${x2},${y2} A${ri * sx},${ri} 0 ${lg} 0 ${x3},${y3} Z`;
    };
    // 가지 중심선(바깥으로 반지름은 고르게, 각도는 끝에서 곧게 들어가게)
    const curve = (ra, ta, rb, tb) => {
      const N = 16, ps = [];
      for (let i = 0; i <= N; i += 1) { const t = i / N, e = t * t * (3 - 2 * t), [x, y] = pt(ra + (rb - ra) * t, ta + (tb - ta) * e); ps.push(`${x.toFixed(1)},${y.toFixed(1)}`); }
      return `M${ps.join(' L')}`;
    };

    const wMax = ctx.clamp(R * 0.034, 2, 7), linkMax = Math.max(...petals.map((p) => Math.max(...p.kids.map((k) => k.cnt), 0)), 1);
    const wOf = (n) => Math.max(1.25, wMax * Math.sqrt(ctx.div(n.cnt, linkMax)));
    const inkOf = (n) => `r${2 + Math.min(3, Math.floor((1 - ctx.div(n.cnt, linkMax)) * 3.2))}`;
    const ribs = [], hotRibs = [], dots = [], late = [], faces = [];
    const rank = petals.filter((p) => p !== fp).slice().sort((x, y) => y.cnt - x.cnt);
    const stepOf = (p) => 1 + Math.min(3, rank.indexOf(p));

    // 갈래 면: 옅은 톤 + 1px 테
    petals.forEach((p) => {
      if (p === fp) return;
      const f = ctx.el('path', { class: 'viz-cap', d: sector(r0 + 3, rP, p.a0, p.a1) });
      ctx.el('title', null, f).textContent = `${p.label} ${vtext(p)}`;
      faces.push(f);
    });

    // 강조 받침: 강조 갈래 부채꼴(다른 갈래와 같은 두께) 위에 이어 붙은 가로 받침. 이름·숫자는 받침 안
    let plinth = null;
    if (fp) {
      const ph = ctx.clamp(R * 0.36, 46, 84), ov = (rP - r0) * 0.38;
      const pw = Math.min(W * 0.44, Math.max(ph * 3.3, rP * sx * 1.7));
      plinth = { x: cx - pw / 2, y: cy - rP + ov - ph, w: pw, h: ph };
    }

    // 가지: 부모 가장자리에서 아이 몫만큼 나눠 출발. 강조 갈래는 받침 윗변에서
    const branch = (n, rStart) => {
      if (!n.kids.length) return;
      const span = n.depth === 1 ? (n.a1 - n.a0) * 0.62 : Math.min(0.35, (spanOf(n)[1] - spanOf(n)[0]) * 0.3);
      let cum = 0;
      const hotKids = n.petal === fp && n.depth === 1 ? n.kids.slice().sort((x, y) => x.th - y.th) : null;
      n.kids.forEach((k) => {
        const s = span * ctx.div(k.cnt, n.cnt), ta = n.th - span / 2 + cum + s / 2;
        cum += s;
        const leaf = !k.kids.length, rb = leaf ? R : rM;
        const on = n.petal === fp;
        let d;
        const [ex, ey] = pt(rb, k.th);
        if (hotKids && plinth) {
          // 받침 윗변을 잎 순서대로 나눈 자리에서 출발, 잎에는 바깥 방향으로 곧게 들어감
          const i = hotKids.indexOf(k), m = hotKids.length, inset = Math.min(plinth.h * 0.4, plinth.w * 0.12);
          const sx0 = m > 1 ? plinth.x + inset + (plinth.w - inset * 2) * i / (m - 1) : cx, sy0 = plinth.y + 2;
          const L = Math.hypot(ex - sx0, ey - sy0), [ix, iy] = pt(rb - L * 0.45, k.th);
          d = `M${sx0.toFixed(1)},${sy0.toFixed(1)} C${sx0.toFixed(1)},${(sy0 - L * 0.4).toFixed(1)} ${ix.toFixed(1)},${iy.toFixed(1)} ${ex.toFixed(1)},${ey.toFixed(1)}`;
        } else d = curve(rStart, ta, rb, k.th);
        const p = ctx.el('path', { class: on ? 'viz-pipe' : `viz-pipe ${inkOf(k)}`, d });
        p.style.strokeWidth = `${wOf(k).toFixed(2)}px`;
        if (on) p.style.stroke = ctx.focusStroke({ x1: ex, y1: ey, x2: cx, y2: plinth ? plinth.y + plinth.h : cy - rP });
        ctx.el('title', null, p).textContent = `${n.label} → ${k.label} ${vtext(k)}`;
        (on ? hotRibs : ribs).push(p);
        if (!leaf) branch(k, rM);
      });
    };
    petals.forEach((p) => branch(p, rP - 1));

    // 잎·중간 마디: 흰 고리 + 남색 심(심 크기가 값)
    const dotR = ctx.clamp(R * 0.026, 3, 7);
    leaves.concat(mids).forEach((n) => {
      const [x, y] = pt(n.kids.length ? rM : R, n.th);
      const r = n.kids.length ? dotR * 1.2 : dotR * (0.8 + 0.45 * Math.sqrt(ctx.div(n.cnt, linkMax)));
      const g = ctx.el('g');
      ctx.el('circle', { class: 'viz-node', cx: x, cy: y, r }, g);
      ctx.el('circle', { class: 'viz-core', cx: x, cy: y, r: r * 0.45 }, g);
      ctx.el('title', null, g).textContent = `${n.label} ${vtext(n)}`;
      dots.push(g);
      n.dr = r;
    });

    // 뿌리: 흰 면 타원 + 1px 테
    const hub = ctx.el('path', { class: 'viz-box is-lift', d: `M${cx - r0 * sx},${cy} a${r0 * sx},${r0} 0 1 0 ${r0 * sx * 2},0 a${r0 * sx},${r0} 0 1 0 ${-r0 * sx * 2},0 Z` });
    ctx.el('title', null, hub).textContent = `${root.label} ${vtext(root)}`;
    const hubW = r0 * sx * 1.7, hubL = ctx.wrap(root.label, hubW, { size: fs, cls: 'viz-label is-focus', weight: 700 }, 2);
    const hubT = !hubL.some((t) => /…$/.test(t)) && hubL.length * fs * 1.25 <= r0 * 1.75
      ? ctx.text(ctx.svg, root.label, { x: cx, y: cy, size: fs, cls: 'viz-label is-focus', anchor: 'middle', maxW: hubW, lines: 2, weight: 700, keep: false }) : null;

    // 강조 표식: 부채꼴 + 받침을 한 몸(같은 감김 방향 경로 둘)으로 칠하고, 받침 안에 이름·숫자
    let face = null, num = null;
    if (fp) {
      let fd = sector(r0 + 3, rP, fp.a0, fp.a1);
      if (plinth) {
        const { x, y, w, h } = plinth, rr = Math.min(14, h * 0.3);
        fd += ` M${x + rr},${y} H${x + w - rr} A${rr},${rr} 0 0 1 ${x + w},${y + rr} V${y + h - rr} A${rr},${rr} 0 0 1 ${x + w - rr},${y + h} H${x + rr} A${rr},${rr} 0 0 1 ${x},${y + h - rr} V${y + rr} A${rr},${rr} 0 0 1 ${x + rr},${y} Z`;
      }
      face = ctx.focusFill(ctx.svg, { d: fd }, { dir: 'y' });
      if (plinth) {
        const sub = d.sub !== undefined ? d.sub : `전체의 ${ctx.fmt(ctx.div(fp.cnt * 100, root.cnt), { format: 'percent', digits: 0 })}`;
        const base = { box: plinth, value: fp.cnt, unit, digits: 1, on: face, out: 'none', align: 'side', kind: 'diagram' };
        // 이름·딸린 글 묶음이 받침 위아래로 넘치면 다음 꼴로
        const fits = (r) => r.g && (!r.block || (r.block.y >= plinth.y - 0.5 && r.block.y + r.block.h <= plinth.y + plinth.h + 0.5));
        for (const t of [{ label: fp.label, sub }, { label: fp.label }, {}, { unit: '' }]) {
          num = ctx.numberIn(ctx.svg, { ...base, ...t, shrink: false });
          if (fits(num)) break;
          if (num.g && num.g.parentNode) num.g.parentNode.removeChild(num.g);
          num = { g: null };
        }
        if (!num.g) num = null;
      }
    }

    // 다른 갈래 이름: 면 가운데, 들어가면 값도
    const boxes = plinth ? [{ x: plinth.x - 4, y: plinth.y - 4, w: plinth.w + 8, h: plinth.h + 8 }] : [];
    petals.forEach((p) => {
      if (p === fp) return;
      const rm = (r0 + rP) / 2 + 1, [x, y] = pt(rm, p.th), span = p.a1 - p.a0;
      const ct = Math.cos(p.th), stt = Math.sin(p.th), tg = Math.hypot(sx * stt, ct), rd = Math.hypot(sx * ct, stt);
      const mw = Math.min((rP - r0) * rd * 1.5, 2 * rm * Math.sin(Math.min(Math.PI / 2, span / 2)) * tg * 0.86), mh = (rP - r0) * 0.9;
      const st = { size: fs, cls: 'viz-label is-focus', weight: 650 };
      if (mw < fs * 1.6) return;
      const ln = ctx.wrap(p.label, mw, st, 2);
      if (ln.some((s) => /…$/.test(s))) return;
      const withV = (ln.length * fs * 1.2 + vsz * 1.2 <= mh) && ctx.measure(vtext(p), { size: vsz, cls: 'viz-value' }) <= mw;
      if (ln.length * fs * 1.2 > mh) return;
      const h = ln.length * fs * 1.2 + (withV ? vsz * 1.2 : 0), y0 = y - h / 2;
      late.push(ctx.text(ctx.svg, p.label, { x, y: y0 + ln.length * fs * 0.6, size: fs, cls: 'viz-label is-focus', anchor: 'middle', maxW: mw, lines: 2, weight: 650, keep: false }));
      if (withV) late.push(ctx.text(ctx.svg, vtext(p), { x, y: y0 + ln.length * fs * 1.2 + vsz * 0.6, size: vsz, cls: 'viz-value', anchor: 'middle', keep: false }));
    });

    // 잎 이름 + 값: 바깥 원 밖. 강조 갈래 → 값 큰 순. 겹치면 뺌(점 툴팁에 남음)
    const hit = (b) => b.x < 0 || b.y < 0 || b.x + b.w > W || b.y + b.h > H || boxes.some((o) => b.x < o.x + o.w && b.x + b.w > o.x && b.y < o.y + o.h && b.y + b.h > o.y);
    const lab = (n, rr, sz, noV) => {
      const on = n.petal === fp, nw = nameW(n, on) * sz / ls, gp = vsz * 0.35, vw = noV ? 0 : ctx.measure(vtext(n), { size: vsz, cls: 'viz-value' }), tw = Math.min(W * 0.45, nw + (noV ? 0 : gp + vw));
      const c = Math.cos(n.th), s = Math.sin(n.th), [px, py] = pt(rr, n.th);
      const sg = s < 0 ? -1 : 1, x1 = c >= 0 ? px : px - tw, x2 = c >= 0 ? px - tw : px;
      const tries = Math.abs(c) > 0.28
        ? [[c > 0 ? px : px - tw, py], [c > 0 ? px : px - tw, py + sg * sz * 0.7]]
        : [[px - tw / 2, py + sg * sz * 0.55], [x1, py + sg * sz * 0.4], [x2, py + sg * sz * 0.4], [x1 + (c >= 0 ? sz * 0.3 : -sz * 0.3), py], [x2 + (c >= 0 ? -sz * 0.3 : sz * 0.3), py]];
      for (const [lx, ly] of tries) {
        const b = { x: lx - 2, y: ly - sz * 0.62, w: tw + 4, h: sz * 1.24 };
        if (hit(b)) continue;
        boxes.push(b);
        const g = ctx.el('g');
        ctx.text(g, n.label, { x: lx, y: ly, size: sz, cls: on ? 'viz-label is-focus' : 'viz-label', weight: on ? 700 : 600, maxW: noV ? tw : undefined, keep: false });
        if (!noV) ctx.text(g, vtext(n), { x: lx + nw + gp, y: ly, size: vsz, cls: 'viz-value', keep: false });
        late.push(g);
        return;
      }
      // 이름 + 값이 안 들어가면 이름만(값은 툴팁)
      if (!noV) lab(n, rr, sz, true);
    };
    leaves.slice().sort((x, y) => ((y.petal === fp) - (x.petal === fp)) || y.cnt - x.cnt).forEach((n) => lab(n, R + n.dr + ls * 0.45, ls));
    mids.slice().sort((x, y) => ((y.petal === fp) - (x.petal === fp)) || y.cnt - x.cnt).forEach((n) => lab(n, rM + n.dr + ls * 0.35, ctx.fs(14)));

    // 쌓는 순서: 면 → 가지 → 강조 가지 → 마디 → 뿌리 → 강조 받침 → 글
    ribs.concat(hotRibs, dots).forEach((p) => p.parentNode.appendChild(p));
    hub.parentNode.appendChild(hub);
    if (hubT) hubT.parentNode.appendChild(hubT);
    if (face) { face.parentNode.appendChild(face); if (num && num.g) num.g.parentNode.appendChild(num.g); }
    late.forEach((t) => t && t.parentNode && t.parentNode.appendChild(t));
    const t0 = ctx.enter([hub, hubT], { kind: 'fade', delay: 0, duration: 400 });
    const t1 = ctx.enter(faces, { kind: 'fade', delay: t0 - 250, stagger: 50, duration: 400 });
    const t2 = face ? ctx.enter(face, { kind: 'fade', delay: t0 - 200, duration: 550, dy: 10 }) : 0;
    ctx.enter(num && num.g, { kind: 'fade', delay: t2 - 150, duration: 420 });
    const t3 = ctx.enter(ribs.concat(hotRibs, dots), { kind: 'fade', delay: t1 - 200, stagger: 20, duration: 380 });
    ctx.enter(late, { kind: 'fade', delay: Math.max(t2, t3) - 300, duration: 350 });
  }
});
