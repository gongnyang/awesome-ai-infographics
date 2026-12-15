/* 결정 나무 + 잎 점 무리(정밀 표식, 위에서 아래): 질문은 흰 면 + 1px 테 알약, 갈래는 남색 선이고 굵기·짙기가 그 길을 지난 건수.
   예·아니오는 갈래 가운데 작은 알약. 잎은 맨 아래 줄 흰 면 상자에 결론 이름·건수와 점 무리(점 하나 = per건).
   가장 많은 건이 떨어진 잎 하나만 강조 면으로 칠해 그 안에 건수, 뿌리에서 그 잎으로 들어가는 갈래만 강조 그라디언트. 킷 v1.4 */
VIZ.define({
  schema: { rows: { min: 3, max: 25, row: { label: 'text', parent: 'text?', answer: 'text?', value: 'num?' } } },
  fields: { sub: 'text?' },
  draw(ctx, d) {
    const { W, H } = ctx;
    if (W < 160 || H < 120) return ctx.empty('그릴 자리가 너무 좁음');
    // 마디: 이름이 같으면 처음 것만. 뿌리는 부모가 없거나 부모를 못 찾는 첫 행
    const nodes = new Map();
    d.rows.forEach((r) => {
      const k = String(r.label).trim();
      if (!k || nodes.has(k)) return;
      nodes.set(k, { label: k, parent: r.parent === undefined || r.parent === null ? '' : String(r.parent).trim(), answer: r.answer === undefined || r.answer === null ? '' : String(r.answer).trim(), value: r.value, kids: [] });
    });
    const all = [...nodes.values()];
    const root = all.find((n) => !n.parent || !nodes.has(n.parent) || n.parent === n.label);
    if (!root) return ctx.empty('뿌리(부모 없는 행)가 없음');
    const seen = new Set([root.label]), queue = [root];
    root.depth = 0;
    while (queue.length) {
      const p = queue.shift();
      all.forEach((n) => { if (!seen.has(n.label) && n.parent === p.label && p.depth < 4) { seen.add(n.label); n.depth = p.depth + 1; n.up = p; p.kids.push(n); queue.push(n); } });
    }
    // 건수: 잎은 value, 마디는 아래 합. 0건 갈래는 뺌
    const count = (n) => {
      if (!n.kids.length) { n.cnt = typeof n.value === 'number' && isFinite(n.value) && n.value > 0 ? n.value : 0; n.leaf = true; return n.cnt; }
      n.kids.forEach(count);
      n.kids = n.kids.filter((k) => k.cnt > 0);
      n.cnt = n.kids.reduce((s, k) => s + k.cnt, 0);
      n.leaf = false;
      return n.cnt;
    };
    count(root);
    if (!(root.cnt > 0) || !root.kids.length) return ctx.empty('잎 건수가 모두 0이거나 갈래가 없음');
    let leaves = [];
    const inner = [];
    const walk = (n) => { if (n.leaf) leaves.push(n); else { inner.push(n); n.kids.forEach(walk); } };
    walk(root);
    leaves.forEach((n) => { n.v = n.cnt; });
    const fi = ctx.focus(leaves, undefined, { by: 'v', fallback: 'max' });
    const onPath = new Set();
    if (fi >= 0) for (let p = leaves[fi]; p; p = p.up) onPath.add(p);

    const fs = ctx.fs(15), qs = ctx.fs(16), as = ctx.fs(14), vs = ctx.fs(18);
    const L = leaves.length, gx = ctx.clamp(W * 0.012, 4, 12);
    // 가로: 잎 폭 = 건수 × k, 이름이 들어갈 최소 폭은 지킴
    let wmin = fs * 5.2;
    if (wmin * L + gx * (L - 1) > W) wmin = (W - gx * (L - 1)) / L;
    let k = (W - gx * (L - 1)) / root.cnt;
    for (let it = 0; it < 8; it += 1) {
      const small = leaves.filter((n) => n.v * k < wmin), big = leaves.filter((n) => n.v * k >= wmin);
      const sb = big.reduce((s, n) => s + n.v, 0);
      if (!sb) break;
      const k2 = (W - gx * (L - 1) - wmin * small.length) / sb;
      if (!(k2 > 0) || Math.abs(k2 - k) < 1e-6) break;
      k = k2;
    }
    if (!(k > 0)) k = (W - gx * (L - 1)) / root.cnt;
    let x = 0;
    leaves.forEach((n) => { n.t = n.v * k; n.w = Math.max(n.t, wmin); n.x = x; n.rx = x + (n.w - n.t) / 2; x += n.w + gx; });

    // 마디 가로 자리: 잎은 상자 가운데, 질문은 아이들 가운데의 가운데. 질문 알약이 덮을 수 있는 폭은 그 아래 잎 범위
    const place = (n) => {
      if (n.leaf) { n.cx = n.x + n.w / 2; n.lo = n.x; n.hi = n.x + n.w; return n.cx; }
      const cs = n.kids.map(place);
      n.cx = (Math.min(...cs) + Math.max(...cs)) / 2;
      n.lo = Math.min(...n.kids.map((c) => c.lo)); n.hi = Math.max(...n.kids.map((c) => c.hi));
      return n.cx;
    };
    place(root);

    // 세로: 맨 아래 잎 줄(판 높이 약 46%), 위는 깊이마다 질문 알약 + 갈래
    const Dn = Math.max(...inner.map((n) => n.depth)) + 1;
    const leafH = H * 0.46, leafY = H - leafH;
    const pad = ctx.clamp(qs * 0.7, 8, 14);
    const lvl = leafY / Dn;
    const lineH = qs * 1.25;
    inner.forEach((n) => {
      const room = Math.min(W, Math.max(n.hi - n.lo, qs * 6)) - pad * 2;
      const one = ctx.measure(n.label, { size: qs, cls: 'viz-label' });
      n.lines = one <= room ? [n.label] : ctx.wrap(n.label, room, { size: qs, cls: 'viz-label' }, 2);
      n.bw = Math.min(W, Math.max(...n.lines.map((l) => ctx.measure(l, { size: qs, cls: 'viz-label' }))) + pad * 2);
      n.bx = ctx.clamp(n.cx - n.bw / 2, 0, W - n.bw);
    });
    // 같은 깊이 알약끼리 겹치지 않게: 폭이 모자라면 두 줄로 접고, 왼쪽부터 밀고 오른쪽 끝에서 되밂
    const gapN = qs * 0.6;
    for (let dp = 0; dp < 5; dp += 1) {
      const row = inner.filter((n) => n.depth === dp).sort((a, b) => a.cx - b.cx);
      if (row.length < 2) continue;
      const tot = () => row.reduce((a, n) => a + n.bw, 0) + gapN * (row.length - 1);
      if (tot() > W) {
        const room = (W - gapN * (row.length - 1)) / row.length - pad * 2;
        row.forEach((n) => {
          n.lines = ctx.wrap(n.label, Math.max(qs * 2, room), { size: qs, cls: 'viz-label' }, 2);
          n.bw = Math.min((W - gapN * (row.length - 1)) / row.length, Math.max(...n.lines.map((l) => ctx.measure(l, { size: qs, cls: 'viz-label' }))) + pad * 2);
          n.bx = ctx.clamp(n.cx - n.bw / 2, 0, W - n.bw);
        });
      }
      for (let i = 1; i < row.length; i += 1) row[i].bx = Math.max(row[i].bx, row[i - 1].bx + row[i - 1].bw + gapN);
      for (let i = row.length - 1; i >= 0; i -= 1) {
        const lim = i === row.length - 1 ? W : row[i + 1].bx - gapN;
        if (row[i].bx + row[i].bw > lim) row[i].bx = Math.max(0, lim - row[i].bw);
      }
    }
    const maxLines = Math.max(...inner.map((n) => n.lines.length));
    const nh = Math.min(lvl * 0.5, qs * 0.9 + lineH * maxLines);
    inner.forEach((n) => { n.by = n.depth * lvl; });

    // 갈래 굵기 = 건수(뿌리 전체가 가장 굵음), 짙기 = 몫
    const maxSW = ctx.clamp(Math.min(W, H) * 0.045, 6, 22);
    const swOf = (c) => Math.max(1.5, maxSW * c.cnt / root.cnt);
    const ribs = [], pills = [], bars = [], late = [], dots = [];
    const pillBoxes = [];
    inner.forEach((p) => {
      const tot = p.kids.reduce((s, c) => s + swOf(c), 0) + (p.kids.length - 1) * 3;
      let px = p.cx - tot / 2;
      p.kids.forEach((c) => {
        const w = swOf(c), x0 = px + w / 2;
        px += w + 3;
        const y0 = p.by + nh, y1 = c.leaf ? leafY : c.by, x1 = c.cx, dy = y1 - y0;
        const dd = `M${x0},${y0} C${x0},${y0 + dy * 0.55} ${x1},${y1 - dy * 0.55} ${x1},${y1}`;
        const hot = onPath.has(c), share = c.cnt / root.cnt;
        const path = ctx.el('path', { class: 'viz-pipe ' + (share > 0.5 ? 'r2' : share > 0.25 ? 'r3' : 'r4'), d: dd });
        path.style.strokeWidth = w.toFixed(2) + 'px';
        path.style.strokeLinecap = 'butt';
        if (hot) path.style.stroke = ctx.focusStroke({ x1: x0, y1: y0, x2: x1, y2: y1, from: 's1', to: 's3' });
        ctx.el('title', null, path).textContent = `${p.label} → ${c.answer ? c.answer + ' → ' : ''}${c.label} ${ctx.fmt(c.cnt, { digits: 0 })}`;
        ribs.push(path);
        // 예·아니오 알약: 갈래 가운데(곡선 t=.5)
        if (c.answer) {
          const mx = (x0 + x1) / 2, my = (y0 + y1) / 2;
          const tw = ctx.measure(c.answer, { size: as, cls: 'viz-label' }), pw = tw + as * 1.1, ph = as * 1.55;
          const b = { x: mx - pw / 2, y: my - ph / 2, w: pw, h: ph };
          const clash = pillBoxes.some((o) => b.x < o.x + o.w + 2 && b.x + b.w + 2 > o.x && b.y < o.y + o.h && b.y + b.h > o.y)
            || inner.some((n) => b.x < n.bx + n.bw && b.x + b.w > n.bx && b.y < n.by + nh && b.y + b.h > n.by);
          if (!clash && b.x >= 0 && b.x + b.w <= W) {
            pillBoxes.push(b);
            const g = ctx.el('g');
            ctx.el('rect', { class: 'viz-box', x: b.x, y: b.y, width: b.w, height: b.h, rx: b.h / 2 }, g);
            ctx.text(g, c.answer, { x: mx, y: my, size: as, cls: hot ? 'viz-label is-focus' : 'viz-tick', anchor: 'middle', weight: hot ? 700 : 500, keep: false });
            pills.push(g);
          }
        }
      });
    });
    // 질문 알약: 흰 면 + 1px 테, 강조 길 위는 띄움
    inner.forEach((n) => {
      const hot = onPath.has(n), g = ctx.el('g');
      const r = ctx.el('rect', { class: 'viz-box' + (hot ? ' is-lift' : ''), x: n.bx + 0.5, y: n.by + 0.5, width: Math.max(0, n.bw - 1), height: Math.max(0, nh - 1), rx: Math.min(nh / 2, 12) }, g);
      ctx.el('title', null, r).textContent = `${n.label} ${ctx.fmt(n.cnt, { digits: 0 })}`;
      const y0 = n.by + nh / 2 - (n.lines.length - 1) * lineH / 2;
      n.lines.forEach((l, j) => ctx.text(g, l, { x: n.bx + n.bw / 2, y: y0 + j * lineH, size: qs, cls: hot ? 'viz-label is-focus' : 'viz-label', anchor: 'middle', maxW: n.bw - pad, weight: hot ? 700 : 600, keep: false }));
      bars.push(g);
    });

    // 잎 글: 이름(두 줄까지)과 건수. 잎 위쪽, 점 무리는 그 아래
    const tpad = ctx.clamp(fs * 0.6, 6, 14);
    let textH = 0;
    leaves.forEach((n, i) => {
      if (i === fi) return;
      const mw = n.w - tpad * 2;
      const one = ctx.measure(n.label, { size: fs, cls: 'viz-label' }) <= mw;
      n.lines = one ? 1 : 2;
      textH = Math.max(textH, tpad + fs * 1.25 * n.lines + vs * 1.3);
    });
    const dotsTop = Math.max(leafY + textH + fs * 0.3, leafY + leafH * 0.5), dotsH = H - dotsTop;
    const sMax = ctx.clamp(Math.min(W, H) * 0.03, 6, 16), sMin = ctx.narrow ? 3.5 : 4.5;
    const grid = (n, per, s) => {
      const pd = s * 0.6, cols = Math.floor((n.w - pd * 2) / s), m = Math.ceil(n.v / per);
      if (cols < 1) return null;
      return { cols, rows: Math.ceil(m / cols), m, pd };
    };
    let per = 0, s = 0;
    if (dotsH > sMin * 1.5) {
      for (const pp of [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000, 5000, 10000]) {
        for (let ss = sMax; ss >= sMin; ss -= 0.5) {
          if (root.cnt / pp <= 1500 && leaves.every((n) => { const q = grid(n, pp, ss); return q && q.rows * ss + q.pd <= dotsH; })) { per = pp; s = ss; break; }
        }
        if (per) break;
      }
    }
    const dotsOf = (n, cls, fill, op) => {
      if (!per) return;
      const q = grid(n, per, s), gd = ctx.el('g'), x0 = n.x + (n.w - q.cols * s) / 2;
      for (let j = 0; j < q.m; j += 1) {
        const c = ctx.el('circle', { class: cls, cx: x0 + s * ((j % q.cols) + 0.5), cy: H - q.pd - s * (Math.floor(j / q.cols) + 0.5), r: s * 0.3 }, gd);
        if (fill) c.style.fill = fill;
        if (op) c.style.opacity = op;
        dots.push(c);
      }
    };

    let face = null, num = null;
    leaves.forEach((n, i) => {
      if (i === fi) return;
      const g = ctx.el('g');
      ctx.el('rect', { class: 'viz-box', x: n.x + 0.5, y: leafY + 0.5, width: Math.max(0, n.w - 1), height: Math.max(0, leafH - 1), rx: 10 }, g);
      bars.push(g);
      dotsOf(n, 'viz-core', 'var(--ink-ramp-3)', 0.85);
      const mw = n.w - tpad * 2;
      if (mw < fs * 2) return;
      const gt = ctx.el('g');
      const t1 = ctx.text(gt, n.label, { x: n.x + tpad, y: leafY + tpad + fs * 0.62 * n.lines + (n.lines > 1 ? fs * 0.25 : 0), size: fs, cls: 'viz-label is-focus', maxW: mw, lines: n.lines, keep: false });
      ctx.text(gt, ctx.fmt(n.v, { digits: 0, unit: d.unit || '' }), { x: n.x + tpad, y: leafY + tpad + fs * 1.25 * t1.vizLines + vs * 0.6, size: vs, cls: 'viz-value', weight: 700, maxW: mw, keep: false });
      late.push(gt);
    });
    if (fi >= 0) {
      const n = leaves[fi];
      const fb = { x: n.x, y: leafY, w: n.w, h: leafH, r: 12 };
      face = ctx.focusFill(ctx.svg, fb, { dir: 'y' });
      dotsOf(n, 'viz-on-dot', null, 0.5);
      const sub = d.sub !== undefined ? d.sub : `전체의 ${ctx.fmt(ctx.div(n.v * 100, root.cnt), { format: 'percent', digits: 0 })}`;
      const ip = Math.min(10, n.w * 0.04);
      // 숫자 칸: 강조 잎의 점 무리가 실제로 차지한 줄 바로 위까지
      const q = per ? grid(n, per, s) : null;
      const fTop = q ? H - q.pd - q.rows * s - fs * 0.4 : H;
      const nb = { x: n.x + ip, y: leafY + ip * 0.5, w: n.w - ip * 2, h: fTop - leafY - ip * 0.5 };
      const base = { value: n.v, unit: d.unit || '', digits: 0, on: face, out: 'none', align: 'tl', box: nb, kind: 'diagram', labelLines: 2 };
      for (const t of [{ label: n.label, sub }, { label: n.label }, {}, { min: ctx.fs(22) }]) {
        num = ctx.numberIn(ctx.svg, { ...base, ...t, shrink: false });
        if (num.g) break;
      }
      if (!num.g) num = null;
    }

    const t1 = ctx.enter(bars, { kind: 'fade', delay: 0, stagger: 50, duration: 380 });
    const t2 = ctx.enter(ribs, { kind: 'fade', delay: 150, stagger: 40, duration: 450, dy: -8 });
    ctx.enter(pills, { kind: 'fade', delay: t2 - 250, duration: 300 });
    const t3 = face ? ctx.enter(face, { kind: 'grow', axis: 'y', delay: t2 - 250, duration: 550 }) : 0;
    ctx.enter(num && num.g, { kind: 'fade', delay: t3 - 150, duration: 420 });
    ctx.enter(dots.length > 400 ? [] : dots, { kind: 'fade', delay: t2 - 200, stagger: 2, duration: 260 });
    ctx.enter(late, { kind: 'fade', delay: Math.max(t1, t2) - 200, duration: 350 });
  }
});
