/* 분류 나무(왼쪽 → 오른쪽): 조건 마디는 흰 면 상자(조건 글과 지난 건수), 갈래는 남색 관 선으로 굵기가 그 갈래를 지난 건수.
   예·아니오는 관 가운데 작은 흰 꼬리표. 잎은 오른쪽 한 줄에 같은 격자로 선 흰 상자(분류 결과 이름·건수).
   건수가 가장 많은 잎 하나만 강조 면(보통 잎의 1.35배 높이)으로 칠해 그 안에 건수, 뿌리에서 그 잎까지 오는 관은 그라디언트. 킷 v1.4 */
VIZ.define({
  schema: { rows: { min: 3, max: 25, row: { label: 'text', id: 'text?', parent: 'text?', answer: 'text?', value: 'num?' } } },
  fields: { sub: 'text?' },
  draw(ctx, d) {
    const { W, H } = ctx;
    if (W < 200 || H < 140) return ctx.empty('그릴 자리가 너무 좁음');
    const str = (v) => (v === undefined || v === null ? '' : String(v).trim());
    // 마디: id(없으면 label)가 같으면 처음 것만. 뿌리는 부모가 없거나 부모를 못 찾는 첫 행
    const nodes = new Map();
    d.rows.forEach((r) => {
      const k = str(r.id) || str(r.label);
      if (!k || nodes.has(k)) return;
      nodes.set(k, { key: k, label: str(r.label), parent: str(r.parent), answer: str(r.answer), value: r.value, kids: [] });
    });
    const all = [...nodes.values()];
    const root = all.find((n) => !n.parent || !nodes.has(n.parent) || n.parent === n.key);
    if (!root) return ctx.empty('뿌리(부모 없는 행)가 없음');
    root.depth = 0;
    const seen = new Set([root.key]), queue = [root];
    while (queue.length) {
      const p = queue.shift();
      all.forEach((n) => { if (!seen.has(n.key) && n.parent === p.key && p.depth < 3) { seen.add(n.key); n.depth = p.depth + 1; n.up = p; p.kids.push(n); queue.push(n); } });
    }
    const count = (n) => {
      if (!n.kids.length) { n.cnt = typeof n.value === 'number' && isFinite(n.value) && n.value > 0 ? n.value : 0; n.leaf = true; return n.cnt; }
      n.kids.forEach(count);
      n.kids = n.kids.filter((c) => c.cnt > 0);
      n.cnt = n.kids.reduce((s, c) => s + c.cnt, 0);
      n.leaf = false;
      return n.cnt;
    };
    count(root);
    if (!(root.cnt > 0) || !root.kids.length) return ctx.empty('잎 건수가 모두 0이거나 갈래가 없음');
    const leaves = [], inner = [];
    const walk = (n) => { if (n.leaf) leaves.push(n); else { inner.push(n); n.kids.forEach(walk); } };
    walk(root);
    leaves.forEach((n) => { n.v = n.cnt; });
    let fi = ctx.focus(leaves, undefined, { by: 'v', name: 'key', fallback: 'none' });
    if (fi < 0) fi = ctx.focus(leaves, undefined, { by: 'v', name: 'label', fallback: 'max' });
    const hot = new Set();
    if (fi >= 0) for (let p = leaves[fi]; p; p = p.up) hot.add(p);

    const fs = ctx.fs(15), qs = ctx.fs(15), as = ctx.fs(14), unit = d.unit || '';
    const cntTxt = (v) => ctx.fmt(v, { digits: 0, unit });
    const D = Math.max(...inner.map((n) => n.depth)) + 1, L = leaves.length;
    // 가로: 오른쪽 잎 줄, 왼쪽은 깊이마다 조건 상자 + 관 자리
    const lst = { size: ctx.fs(16), cls: 'viz-label', weight: 600 }, lvs = { size: ctx.fs(16), cls: 'viz-value', weight: 600 };
    const leafNeed = Math.max(...leaves.map((n) => ctx.measure(n.label, lst) + ctx.measure(cntTxt(n.cnt), lvs) + lst.size * 2.4));
    const leafW = ctx.clamp(Math.max(leafNeed, W * 0.27), fs * 6, W * 0.34);
    const xL = W - leafW, per = xL / D;
    const qst = { size: qs, cls: 'viz-label', weight: 650 };
    const pad = ctx.clamp(per * 0.06, 6, 12);
    const wOne = Math.max(...inner.map((n) => ctx.measure(n.label, qst))) + pad * 2;
    const bw = ctx.clamp(wOne, per * 0.42, per * 0.66), rg = per - bw;
    inner.forEach((n) => { n.x = n.depth * per; });
    // 세로: 잎은 같은 격자 줄. 강조 잎만 1.35배
    const gl = ctx.clamp(H * 0.022, 5, 12), FK = 1.35;
    const hb = (H - gl * (L - 1)) / (L - 1 + (fi >= 0 ? FK : 1));
    let yy = 0;
    leaves.forEach((n, i) => { n.h = i === fi ? hb * FK : hb; n.y = yy; n.x = xL; n.cy = yy + n.h / 2; yy += n.h + gl; });
    // 상자 높이: 조건 글이 상자 폭에 한 줄로 안 들어가면 두 줄이 들어갈 만큼은 지킴
    const twoLine = inner.some((n) => ctx.measure(n.label, qst) > bw - pad * 2);
    const nh = ctx.clamp(Math.min(hb * 1.1, H * 0.14), twoLine ? qs * 1.22 * 2 + 8 : 34, 64);
    const place = (n) => {
      if (n.leaf) return n.cy;
      const cs = n.kids.map(place);
      n.cy = cs.reduce((s2, c) => s2 + c, 0) / cs.length;
      n.y = ctx.clamp(n.cy - nh / 2, 0, H - nh); n.cy = n.y + nh / 2;
      return n.cy;
    };
    place(root);

    // 관 굵기: 뿌리 건수가 상자 높이의 70%
    const kw = (nh * 0.7) / root.cnt, gap = 1.5;
    const pipes = [], hotPipes = [], chips = [], boxes = [], late = [];
    const chipH = as * 1.5;
    const ansW = Math.max(0, ...all.filter((n) => n.answer).map((n) => ctx.measure(n.answer, { size: as, cls: 'viz-label', weight: 600 })));
    const chipW = ansW + as * 0.9;
    const chipOk = ansW > 0 && chipW + 8 <= rg;
    inner.forEach((p) => {
      const tot = p.kids.reduce((s2, c) => s2 + c.cnt * kw, 0) + gap * (p.kids.length - 1);
      let off = p.cy - tot / 2;
      p.kids.forEach((c) => {
        const w = Math.max(1.25, c.cnt * kw), ya = off + w / 2; off += w + gap;
        const xa = p.x + bw, xb = c.leaf ? xL : c.x, yb = c.cy, xm = (xa + xb) / 2;
        const dd = `M${xa},${ya} C${xm},${ya} ${xm},${yb} ${xb},${yb}`;
        const isHot = hot.has(c);
        const pp = ctx.el('path', { class: `viz-pipe ${isHot ? '' : 'r3'}`, d: dd });
        pp.style.strokeWidth = `${w}px`; pp.style.strokeLinecap = 'butt';
        if (isHot) { pp.style.stroke = ctx.focusStroke({ x1: xa, y1: 0, x2: xb, y2: 0 }); hotPipes.push(pp); } else pipes.push(pp);
        ctx.el('title', null, pp).textContent = `${p.label} → ${c.answer ? c.answer + ' → ' : ''}${c.label} ${cntTxt(c.cnt)}`;
        if (chipOk && c.answer) {
          // 꼬리표는 관의 가운데(베지어 t=.5)
          const mx = xm, my = (ya + yb) / 2, g = ctx.el('g');
          ctx.el('rect', { class: 'viz-box', x: mx - chipW / 2, y: my - chipH / 2, width: chipW, height: chipH, rx: chipH / 2 }, g);
          ctx.text(g, c.answer, { x: mx, y: my, size: as, cls: isHot ? 'viz-label is-focus' : 'viz-label', anchor: 'middle', weight: 600 });
          chips.push(g);
        }
      });
    });
    // 조건 상자: 흰 면. 강조 경로의 상자는 진한 테
    inner.forEach((n) => {
      const g = ctx.el('g'), isHot = hot.has(n);
      const bx = ctx.el('rect', { class: `viz-box${isHot ? '' : ''}`, x: n.x, y: n.y, width: bw, height: nh, rx: Math.min(10, nh / 2) }, g);
      if (isHot) { bx.style.stroke = 'var(--ink-ramp-2)'; bx.style.strokeWidth = '1.5px'; }
      const mw = bw - pad * 2, lh = qs * 1.22, vh = as * 1.25;
      let m = ctx.measure(n.label, qst) <= mw ? 1 : 2;
      let withCnt = lh * m + vh + pad * 0.6 <= nh;
      if (!withCnt && lh * m + 4 > nh) { m = 1; withCnt = lh + vh + pad * 0.6 <= nh; }
      const blockH = lh * m + (withCnt ? vh : 0), y0 = n.y + (nh - blockH) / 2;
      ctx.text(g, n.label, { x: n.x + pad, y: y0 + lh * m / 2, size: qs, cls: 'viz-label is-focus', weight: 650, maxW: mw, lines: m, keep: false });
      if (withCnt) ctx.text(g, cntTxt(n.cnt), { x: n.x + pad, y: y0 + lh * m + vh / 2, size: as, cls: 'viz-tick', maxW: mw, keep: false });
      boxes.push(g);
    });

    // 잎: 흰 상자, 이름 왼쪽·건수 오른쪽. 강조 잎만 강조 면
    const leafMarks = [];
    let face = null, num = null;
    const rr = Math.min(10, hb / 3);
    leaves.forEach((n, i) => {
      if (i === fi) return;
      const g = ctx.el('g');
      ctx.el('rect', { class: 'viz-box', x: n.x, y: n.y, width: leafW, height: n.h, rx: rr }, g);
      const ps = ctx.clamp(n.h * 0.3, 8, 16);
      // 건수 먼저(폭 60%까지), 이름은 남은 폭
      const vt = ctx.text(g, cntTxt(n.cnt), { x: n.x + leafW - ps, y: n.cy, size: lvs.size, cls: 'viz-value', weight: 650, anchor: 'end', maxW: leafW * 0.6 - ps, keep: false });
      const lw = leafW - ps * 2 - (vt && vt.vizW ? vt.vizW : 0) - ps * 0.6;
      if (lw > lst.size * 1.5) ctx.text(g, n.label, { x: n.x + ps, y: n.cy, size: lst.size, cls: 'viz-label', weight: 600, maxW: lw, keep: false });
      leafMarks.push(g);
    });
    if (fi >= 0) {
      const n = leaves[fi], fb = { x: n.x, y: n.y, w: leafW, h: n.h, r: Math.min(14, n.h / 4) };
      face = ctx.focusFill(ctx.svg, fb, { dir: 'x' });
      const share = ctx.fmt(ctx.div(n.v * 100, root.cnt), { format: 'percent', digits: 0 });
      const sub = d.sub !== undefined ? d.sub : `가장 큰 잎 · 전체의 ${share}`;
      const base = { box: { x: fb.x, y: fb.y, w: fb.w, h: fb.h }, value: n.v, unit, digits: 0, on: face, out: 'none', align: 'side' };
      for (const t of [{ label: n.label, sub }, { label: n.label }, {}]) {
        num = ctx.numberIn(ctx.svg, { ...base, ...t, shrink: false });
        if (num.g) break;
      }
      if (!num.g) num = null;
    }

    const t1 = ctx.enter(boxes, { kind: 'fade', delay: 0, stagger: 70, duration: 350 });
    const t2 = ctx.enter(pipes.concat(hotPipes), { kind: 'draw', delay: 120, stagger: 40, duration: 520 });
    ctx.enter(leafMarks, { kind: 'fade', delay: t2 - 250, duration: 350 });
    const t3 = face ? ctx.enter(face, { kind: 'grow', axis: 'x', delay: t2 - 200, duration: 500 }) : t2;
    ctx.enter(num && num.g, { kind: 'fade', delay: t3 - 150, duration: 380 });
    ctx.enter(chips, { kind: 'fade', delay: Math.max(t1, t2) - 250, duration: 330 });
    void late;
  }
});
