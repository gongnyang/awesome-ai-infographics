/* 범주 조합 흐름 띠(parallel sets): 세 축마다 범주를 흰 면 상자로 세로 쌓고(높이 = 그 범주 세션 수),
   같은 조합을 거친 세션은 축 사이 띠 하나로 잇는다(두께 = 세션 수). 띠는 남색 옅은 톤, 많을수록 짙음.
   가장 굵은 조합 하나만 강조: 띠는 옅은 강조 면 + 강조 테두리선, 두 번째 구간 가운데 받침 면 안에 건수. 킷 v1.4 */
VIZ.define({
  schema: { rows: { min: 1, max: 2000, row: { a: 'text', b: 'text', c: 'text' } } },
  fields: { axes: 'list?', sub: 'text?' },
  draw(ctx, d) {
    const { W, H, svg } = ctx;
    if (W < 220 || H < 150) return ctx.empty('그릴 자리가 너무 좁음');
    const keys = ['a', 'b', 'c'];
    const axes = Array.isArray(d.axes) && d.axes.length >= 3 ? d.axes : ['1단', '2단', '3단'];
    const unit = d.unit || '건';
    // 조합 세기
    const combos = new Map();
    d.rows.forEach((r) => {
      const v = keys.map((k) => String(r[k] === undefined ? '' : r[k]).trim());
      if (v.some((s) => !s)) return;
      const id = v.join('\u0001');
      if (!combos.has(id)) combos.set(id, { v, n: 0, y: [] });
      combos.get(id).n++;
    });
    const list = [...combos.values()];
    const N = list.reduce((s, c) => s + c.n, 0);
    if (!N) return ctx.empty('조합이 없음');
    // 축마다 범주: 세션 수 많은 순
    const cats = keys.map((_, i) => {
      const m = new Map();
      list.forEach((c) => m.set(c.v[i], (m.get(c.v[i]) || 0) + c.n));
      return [...m.entries()].sort((p, q) => q[1] - p[1]).map(([name, n]) => ({ name, n }));
    });
    const rank = cats.map((cs) => new Map(cs.map((c, j) => [c.name, j])));
    list.sort((p, q) => q.n - p.n);
    const hot = list[0];

    const fs = ctx.fs(15), ts = ctx.fs(14);
    const nameSt = { size: ctx.fs(16), cls: 'viz-label', weight: 650 };
    const cntTxt = (n) => ctx.fmt(n, { digits: 0, unit });
    const pad = ctx.clamp(W * 0.012, 7, 12);
    const needW = Math.max(...cats.flat().map((c) => Math.max(ctx.measure(c.name, nameSt), ctx.measure(cntTxt(c.n), { size: ts, cls: 'viz-tick' })))) + pad * 2;
    const oneW = Math.max(...cats.flat().map((c) => ctx.measure(c.name, { size: ts, cls: 'viz-label', weight: 650 }) + ctx.measure(cntTxt(c.n), { size: ts, cls: 'viz-tick' }))) + ts * 0.4 + pad * 2;
    const bw = ctx.clamp(Math.max(needW, Math.min(oneW, W * 0.13)), fs * 3.6, W * 0.17);
    const X = [0, (W - bw) / 2, W - bw];
    const head = fs * 1.9, top = head + fs * 0.5;
    let gMin = ctx.clamp(H * 0.05, 8, 24);
    const most = Math.max(...cats.map((c) => c.length));
    if (most > 1) gMin = Math.min(gMin, (H - top) * 0.3 / (most - 1));
    const k = (H - top - gMin * (most - 1)) / N;
    // 축마다 범주 상자 자리(축 전체 높이를 꽉 채우도록 틈을 나눔)
    cats.forEach((cs) => {
      const gap = cs.length > 1 ? (H - top - N * k) / (cs.length - 1) : 0;
      let y = top;
      cs.forEach((c) => { c.y = y; c.h = c.n * k; y += c.h + gap; });
    });
    // 범주 안 띠 순서: 이 축 → 이웃 축 범주 순서(엇갈림을 줄임)
    const order = [[0, 1, 2], [1, 0, 2], [2, 1, 0]];
    keys.forEach((_, i) => {
      const at = new Map(cats[i].map((c) => [c.name, c.y]));
      list.slice().sort((p, q) => {
        for (const j of order[i]) { const s = rank[j].get(p.v[j]) - rank[j].get(q.v[j]); if (s) return s; }
        return q.n - p.n;
      }).forEach((c) => { const y0 = at.get(c.v[i]); c.y[i] = y0; at.set(c.v[i], y0 + c.n * k); });
    });

    // 축 이름
    const heads = [];
    axes.slice(0, 3).forEach((a, i) => {
      const anchor = i === 0 ? 'start' : i === 2 ? 'end' : 'middle';
      const x = i === 0 ? X[0] : i === 2 ? X[2] + bw : X[1] + bw / 2;
      heads.push(ctx.text(svg, a, { x, y: head * 0.45, size: ts, cls: 'viz-tick', anchor, weight: 600, maxW: W / 3 - ts }));
    });

    // 띠: 축 사이 두 구간. 위아래 가장자리 곡선으로 닫은 면
    const band = (c, i, j) => {
      const xa = X[i] + bw, xb = X[j], xm = (xa + xb) / 2, h = c.n * k;
      const a0 = c.y[i], b0 = c.y[j];
      return `M${xa},${a0} C${xm},${a0} ${xm},${b0} ${xb},${b0} L${xb},${b0 + h} C${xm},${b0 + h} ${xm},${a0 + h} ${xa},${a0 + h} Z`;
    };
    const edge = (c, i, j, off) => {
      const xa = X[i] + bw, xb = X[j], xm = (xa + xb) / 2;
      const a0 = c.y[i] + off, b0 = c.y[j] + off;
      return `M${xa},${a0} C${xm},${a0} ${xm},${b0} ${xb},${b0}`;
    };
    const rest = list.slice(1), nMax = Math.max(1, ...rest.map((c) => c.n));
    const ribbons = [];
    rest.slice().reverse().forEach((c) => {
      const t = c.n / nMax, g = ctx.el('g');
      [[0, 1], [1, 2]].forEach(([i, j]) => {
        const p = ctx.el('path', { d: band(c, i, j) }, g);
        p.style.fill = t > 0.66 ? 'var(--ink-ramp-3)' : t > 0.33 ? 'var(--ink-ramp-4)' : 'var(--ink-ramp-5)';
        p.style.fillOpacity = String(0.16 + 0.16 * t);
        p.style.stroke = 'var(--hair)';
        p.style.strokeWidth = '1px';
      });
      ctx.el('title', null, g).textContent = `${c.v.join(' → ')} ${cntTxt(c.n)}`;
      ribbons.push(g);
    });
    // 강조 띠: 옅은 강조 면 + 위아래 강조선
    const hotG = ctx.el('g');
    [[0, 1], [1, 2]].forEach(([i, j]) => {
      ctx.el('path', { d: band(hot, i, j), class: 'viz-soft' }, hotG).style.fillOpacity = '.6';
      [0, hot.n * k].forEach((off) => {
        const ln = ctx.el('path', { class: 'viz-pipe', d: edge(hot, i, j, off) }, hotG);
        ln.style.stroke = ctx.focusStroke({ x1: X[0] + bw, y1: 0, x2: X[2], y2: 0 });
        ln.style.strokeWidth = '1.5px';
      });
    });
    ctx.el('title', null, hotG).textContent = `${hot.v.join(' → ')} ${cntTxt(hot.n)}`;

    // 범주 상자: 흰 면 + 1px 테. 강조 조합이 지나는 상자는 짙은 테
    const boxes = [];
    cats.forEach((cs, i) => cs.forEach((c) => {
      const g = ctx.el('g'), on = hot.v[i] === c.name;
      const bx = ctx.el('rect', { class: 'viz-box', x: X[i], y: c.y, width: bw, height: Math.max(1, c.h), rx: Math.min(8, c.h / 2) }, g);
      if (on) { bx.style.stroke = 'var(--ink-ramp-2)'; bx.style.strokeWidth = '1.5px'; }
      const mw = bw - pad * 2, lh = nameSt.size * 1.2, vh = ts * 1.25;
      if (c.h >= lh + vh + pad) {
        ctx.text(g, c.name, { x: X[i] + pad, y: c.y + pad * 0.6 + lh / 2, ...nameSt, maxW: mw, keep: false });
        ctx.text(g, cntTxt(c.n), { x: X[i] + pad, y: c.y + pad * 0.6 + lh + vh / 2, size: ts, cls: 'viz-tick', maxW: mw, keep: false });
      } else if (c.h >= ts * 1.35) {
        const nt = ctx.text(g, c.name, { x: X[i] + pad, y: c.y + c.h / 2, size: ts, cls: 'viz-label', weight: 650, maxW: mw, keep: false });
        const rw = mw - (nt.vizW || 0) - ts * 0.4;
        if (ctx.measure(cntTxt(c.n), { size: ts, cls: 'viz-tick' }) <= rw) ctx.text(g, cntTxt(c.n), { x: X[i] + bw - pad, y: c.y + c.h / 2, size: ts, cls: 'viz-tick', anchor: 'end', keep: false });
      }
      ctx.el('title', null, g).textContent = `${axes[i] || ''} ${c.name} ${cntTxt(c.n)}`;
      boxes.push(g);
    }));

    // 결론 숫자: 강조 띠 두 번째 구간 가운데, 띠 위에 얹은 받침 면
    const seg = X[2] - (X[1] + bw);
    const hh = hot.n * k;
    const bh = ctx.clamp(Math.min(hh * 0.62, fs * 3.6), fs * 2.3, fs * 3.6);
    const bwid = ctx.clamp(seg * 0.9, fs * 5, fs * 16);
    const cy = (hot.y[1] + hot.y[2]) / 2 + hh / 2;
    const box = { x: X[1] + bw + (seg - bwid) / 2, y: cy - bh / 2, w: bwid, h: bh, r: Math.min(12, bh / 3) };
    const face = ctx.focusFill(svg, box, { dir: 'x' });
    const share = ctx.fmt(ctx.div(hot.n * 100, N), { format: 'percent', digits: 0 });
    const label = hot.v.join('·');
    const sub = d.sub !== undefined ? d.sub : `전체의 ${share}`;
    let num = null;
    for (const t of [{ label, sub }, { label }, {}]) {
      num = ctx.numberIn(svg, { box, value: hot.n, unit, digits: 0, on: face, out: 'none', align: 'side', ...t, shrink: false });
      if (num.g) break;
    }

    const t1 = ctx.enter(boxes, { kind: 'fade', stagger: 40, duration: 350 });
    const t2 = ctx.enter(ribbons, { kind: 'fade', delay: 150, stagger: 30, duration: 450 });
    const t3 = ctx.enter(hotG, { kind: 'fade', delay: t2 - 200, duration: 450 });
    const t4 = ctx.enter(face, { kind: 'grow', axis: 'x', delay: t3 - 150, duration: 450 });
    if (num && num.g) ctx.enter(num.g, { kind: 'fade', delay: t4 - 100, duration: 300 });
    ctx.enter(heads, { kind: 'fade', duration: 300 });
    // 그리는 순서: 띠 → 강조 띠 → 상자 → 강조 면(맨 위)
    ribbons.forEach((g) => svg.appendChild(g));
    svg.appendChild(hotG);
    boxes.forEach((g) => svg.appendChild(g));
    svg.appendChild(face);
    if (num && num.g) svg.appendChild(num.g);
  }
});
