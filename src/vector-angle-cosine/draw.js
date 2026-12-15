/* 벡터 사잇각과 코사인 유사도: 왼쪽 평면에 원점에서 뻗은 화살 2-4개(가로·세로 같은 눈금이라 각이 그대로 보임),
   고른 두 벡터는 짙은 남색 화살, 사잇각은 옅은 부채꼴과 강조색 호. 오른쪽 강조 표식 안에 두 벡터의 코사인 값과 「내적 ÷ 길이 곱」,
   그 아래 첫 벡터와 나머지 벡터의 코사인을 −1..1 가는 눈금 위 점으로. 값은 그림이 계산. 킷 v1.4 정밀 표식 */
VIZ.define({
  schema: { vectors: { min: 2, max: 4, row: { name: 'text', xy: 'list' } } },
  fields: { pair: 'list?' },
  draw(ctx, d) {
    const { W, H } = ctx;
    const val = (x) => {
      const n = typeof x === 'number' ? x : (typeof x === 'string' && x.trim() !== '' ? Number(x) : NaN);
      return Number.isFinite(n) ? n : null;
    };
    const vs = d.vectors.map((v) => {
      const x = val(v.xy[0]), y = val(v.xy[1]);
      return x === null || y === null || Math.hypot(x, y) === 0 ? null : { name: String(v.name), x, y, len: Math.hypot(x, y) };
    }).filter(Boolean);
    if (vs.length < 2) { ctx.empty('길이가 0이 아닌 벡터가 2개 이상 있어야 함'); return; }
    const pick = (nm, fb) => { const i = vs.findIndex((v) => v.name === String(nm)); return i >= 0 ? i : fb; };
    const pr = Array.isArray(d.pair) ? d.pair : [];
    let ia = pick(pr[0], 0), ib = pick(pr[1], ia === 0 ? 1 : 0);
    if (ib === ia) ib = ia === 0 ? 1 : 0;
    const A = vs[ia], B = vs[ib];
    const dot = (p, q) => p.x * q.x + p.y * q.y;
    const cosOf = (p, q) => ctx.clamp(ctx.div(dot(p, q), p.len * q.len), -1, 1);
    const cAB = cosOf(A, B);
    const deg = Math.acos(cAB) * 180 / Math.PI;
    const n2 = (v) => {
      const r = Math.round(v * 100) / 100;
      return (r < 0 ? '−' : '') + ctx.fmt(Math.abs(r), { unit: false, digits: 2 });
    };
    const c2 = (v) => { const r = Math.round(v * 100) / 100; return (r < 0 ? '−' : '') + Math.abs(r).toFixed(2); };
    // 받침에 따라 와/과(영문 한 글자는 읽는 소리로)
    const wa = (s) => {
      const ch = String(s).trim().slice(-1), code = ch.charCodeAt(0);
      if (code >= 0xac00 && code <= 0xd7a3) return (code - 0xac00) % 28 ? '과' : '와';
      if (/[0-9]/.test(ch)) return /[0136780]/.test(ch) ? '과' : '와';
      return /[lmnrLMNR]/.test(ch) ? '과' : '와';
    };

    const fs = ctx.fs(15), tagS = ctx.fs(14);
    const rad = Math.min(parseFloat(ctx.css('--mark-radius')) || 0, 12);
    const planeW = W * (ctx.narrow ? 0.52 : 0.58);
    const gapX = ctx.clamp(W * 0.03, 14, 40);
    const px0 = planeW + gapX, pw = W - px0;

    // 평면: 가로·세로 같은 눈금
    const tagOf = (v) => `${v.name} [${n2(v.x)}, ${n2(v.y)}]`;
    const tagMax = ctx.clamp(planeW * 0.34, 60, 220);
    const lw = Math.min(tagMax, Math.max(...vs.map((v) => ctx.measure(tagOf(v), { size: fs, cls: 'viz-label' })))) + fs * 0.8;
    const lmx = lw * 0.55, lmy = fs * 1.6;
    const xmin = Math.min(0, ...vs.map((v) => v.x)), xmax = Math.max(0, ...vs.map((v) => v.x));
    const ymin = Math.min(0, ...vs.map((v) => v.y)), ymax = Math.max(0, ...vs.map((v) => v.y));
    const s = Math.max(1e-9, Math.min(ctx.div(planeW - lmx * 2, xmax - xmin) || Infinity, ctx.div(H - lmy * 2, ymax - ymin) || Infinity));
    const cw = (xmax - xmin) * s, chh = (ymax - ymin) * s;
    const ox = (planeW - cw) / 2 - xmin * s, oy = (H - chh) * 0.62 + ymax * s;
    const P = (x, y) => [ox + x * s, oy - y * s];

    const axes = [];
    const ax = ctx.clamp(Math.min(planeW, H) * 0.05, 10, 30);
    axes.push(ctx.el('line', { class: 'viz-hair', x1: ox + xmin * s - ax, y1: oy, x2: ox + xmax * s + ax, y2: oy }));
    axes.push(ctx.el('line', { class: 'viz-hair', x1: ox, y1: oy - ymax * s - ax, x2: ox, y2: oy - ymin * s + ax }));
    axes.forEach((a) => { a.style.stroke = 'var(--hair)'; a.style.strokeWidth = '1px'; });
    const org = ctx.el('circle', { class: 'viz-node', cx: ox, cy: oy, r: 4 });
    axes.push(org);

    // 부채꼴(두 벡터 사이)
    const a1 = Math.atan2(A.y, A.x), a2 = Math.atan2(B.y, B.x);
    let dl = a2 - a1;
    while (dl > Math.PI) dl -= Math.PI * 2;
    while (dl <= -Math.PI) dl += Math.PI * 2;
    const r = ctx.clamp(Math.min(A.len, B.len) * s * 0.5, 28, 160);
    const at = (a, rr) => P(Math.cos(a) * rr / s, Math.sin(a) * rr / s);
    const [p1x, p1y] = at(a1, r), [p2x, p2y] = at(a1 + dl, r);
    const sweep = dl > 0 ? 0 : 1;
    const wedgeD = `M${ox} ${oy}L${p1x} ${p1y}A${r} ${r} 0 0 ${sweep} ${p2x} ${p2y}Z`;
    const wedge = Math.abs(dl) > 1e-6 && Math.abs(Math.abs(dl) - Math.PI) > 1e-6 ? ctx.focusFill(ctx.svg, { d: wedgeD }, { soft: true }) : null;
    const arc = wedge ? ctx.el('path', { class: 'viz-line', d: `M${p1x} ${p1y}A${r} ${r} 0 0 ${sweep} ${p2x} ${p2y}` }) : null;
    if (arc) { arc.style.stroke = ctx.focusStroke({ x1: p1x, y1: p1y, x2: p2x, y2: p2y }); arc.style.strokeWidth = '3px'; arc.style.fill = 'none'; }

    // 화살
    const arrows = [], tags = [], specs = [];
    const order = vs.map((v, i) => i).sort((p, q) => (p === ia || p === ib ? 1 : 0) - (q === ia || q === ib ? 1 : 0));
    order.forEach((i) => {
      const v = vs[i], hotV = i === ia || i === ib;
      const [tx, ty] = P(v.x, v.y);
      const L = v.len * s, ux = (tx - ox) / L, uy = (ty - oy) / L;
      const hl = Math.min(hotV ? 16 : 13, L * 0.4), hw = hl * 0.62;
      const g = ctx.el('g');
      const ln = ctx.el('line', { class: hotV ? 'viz-pipe r1' : 'viz-pipe r4', x1: ox, y1: oy, x2: tx - ux * hl * 0.8, y2: ty - uy * hl * 0.8 }, g);
      const head = ctx.el('path', { d: `M${tx} ${ty}L${tx - ux * hl - uy * hw} ${ty - uy * hl + ux * hw}L${tx - ux * hl + uy * hw} ${ty - uy * hl - ux * hw}Z` }, g);
      ln.style.strokeWidth = hotV ? '3px' : '1.6px';
      head.style.fill = hotV ? 'var(--ink-ramp-1)' : 'var(--ink-ramp-4)';
      arrows.push(g);
      specs.push({ v, hotV, tx, ty, ux, uy });
    });

    // 꼬리표: 끝점 옆(화살 연장선을 비켜 수직 쪽), 안 되면 반대쪽·연장선 끝. 고른 두 벡터 먼저, 다른 꼬리표와 겹치면 이름만, 그래도 겹치면 뺌
    const placed = [];
    // 화살 위 점(겹침 검사용): 화살마다 24점
    const pts = [];
    specs.forEach(({ tx, ty }) => { for (let j = 1; j <= 24; j++) pts.push([ox + (tx - ox) * j / 24, oy + (ty - oy) * j / 24]); });
    const hit = (b) => placed.some((q) => b.x < q.x + q.w && q.x < b.x + b.w && b.y < q.y + q.h && q.y < b.y + b.h)
      || pts.some(([x, y]) => x > b.x - 2 && x < b.x + b.w + 2 && y > b.y - 2 && y < b.y + b.h + 2);
    const off = fs * 0.9;
    specs.sort((p, q) => (q.hotV ? 1 : 0) - (p.hotV ? 1 : 0)).forEach(({ v, hotV, tx, ty, ux, uy }) => {
      const size = hotV ? ctx.fs(fs * 1.15) : fs, cls = hotV ? 'viz-label is-focus' : 'viz-label';
      const cands = [];
      [1, -1].forEach((sg) => {
        const qx = -uy * sg, qy = ux * sg;
        const anchor = Math.abs(qx) < 0.25 ? 'middle' : qx > 0 ? 'start' : 'end';
        cands.push({ x: tx + qx * off * 0.8 + ux * off * 0.3, y: ty + qy * off * 0.8 + uy * off * 0.3, anchor });
      });
      cands.push({ x: tx + ux * off, y: ty + uy * off * 1.2, anchor: ux > 0.2 ? 'start' : ux < -0.2 ? 'end' : 'middle' });
      // 고른 두 벡터는 짝과 먼 쪽 옆을 먼저, 나머지는 오른쪽 화살이면 오른쪽 옆부터
      const mate = v === A ? B : v === B ? A : null;
      let pre = ux >= 0 ? 0 : 1;
      if (mate) {
        const [mx, my] = P(mate.x, mate.y);
        const side = (-uy) * (mx - ox) + ux * (my - oy);
        pre = side > 0 ? 1 : 0;
      }
      if (pre) cands.unshift(cands.splice(1, 1)[0]);
      const tryText = (str) => {
        const w = Math.min(tagMax, ctx.measure(str, { size, cls })), h = size * 1.25;
        for (const c of cands) {
          let x0 = c.anchor === 'start' ? c.x : c.anchor === 'end' ? c.x - w : c.x - w / 2;
          x0 = ctx.clamp(x0, 0, Math.max(0, planeW + gapX * 0.5 - w));
          const b = { x: x0, y: c.y - h / 2, w, h };
          if (b.y < 0 || b.y + h > H || hit(b)) continue;
          placed.push(b);
          return ctx.text(ctx.svg, str, { x: x0, y: c.y, size, cls, anchor: 'start', maxW: tagMax });
        }
        return null;
      };
      const t = tryText(tagOf(v)) || tryText(v.name);
      if (t) tags.push(t);
    });

    // 오른쪽: 강조 표식(판의 6분의 1 이하) + 나머지 비교를 −1..1 눈금 위 점으로
    const others = vs.map((v, i) => i).filter((i) => i !== ia && i !== ib)
      .map((i) => ({ v: vs[i], c: cosOf(A, vs[i]) })).sort((p, q) => q.c - p.c);
    const k = others.length;
    const faceH = Math.min(H * (k ? 0.4 : 0.5), (W * H / 6.4) / pw, 156);
    const restH = H - faceH;
    const faceY = k ? Math.max(0, Math.min(H * 0.08, restH - k * fs * 4.2)) : (H - faceH) / 2;
    const face = ctx.focusFill(ctx.svg, { x: px0, y: faceY, w: pw, h: faceH, r: Math.min(14, faceH * 0.12) }, { dir: 'x' });
    const ss = ctx.fs(14);
    const room = pw * 0.9;
    let sub = `내적 ${n2(dot(A, B))} ÷ 길이 곱 ${n2(A.len * B.len)} · 사잇각 ${n2(Math.round(deg * 10) / 10)}°`;
    if (ctx.measure(sub, { size: ss, cls: 'viz-in-sub' }) > room) sub = `사잇각 ${n2(Math.round(deg * 10) / 10)}°`;
    const label = `${A.name}${wa(A.name)} ${B.name} 코사인 유사도`;
    const num = ctx.numberIn(ctx.svg, { box: { x: px0, y: faceY, w: pw, h: faceH }, value: c2(cAB), on: face, out: 'none', label, sub, align: 'bl', kind: 'diagram' });

    const bars = [];
    if (k) {
      const top0 = faceY + faceH + ctx.clamp(H * 0.06, 12, 34);
      const tickS = ctx.fs(13);
      const avail = H - top0 - tickS * 1.6;
      const rh = Math.min(avail / k, 96);
      const valW = ctx.measure('−0.00', { size: ctx.fs(17), cls: 'viz-in-value' }) + fs * 0.6;
      const tx0 = px0 + 8, tx1 = W - valW - 8;
      const X = (c) => tx0 + (tx1 - tx0) * (c + 1) / 2;
      if (rh >= fs * 2.4) {
        others.forEach((o, j) => {
          const y = top0 + j * rh;
          const ty = y + rh * 0.66;
          const mean = o.c >= 0.995 ? ' · 같은 방향' : Math.abs(o.c) < 0.005 ? ' · 직각' : o.c <= -0.995 ? ' · 반대 방향' : '';
          const g = ctx.el('g');
          ctx.text(g, `${A.name}${wa(A.name)} ${o.v.name}${mean}`, { x: px0, y: y + rh * 0.24, size: fs, cls: 'viz-label', maxW: pw - valW, keep: false });
          const tr = ctx.el('rect', { class: 'viz-pipe is-tube', x: tx0 - 6, y: ty - 6, width: tx1 - tx0 + 12, height: 12, rx: 6 }, g);
          [-1, 0, 1].forEach((c) => { const tk = ctx.el('line', { class: 'viz-hair', x1: X(c), y1: ty - 6, x2: X(c), y2: ty + 6 }, g); tk.style.stroke = 'var(--hair)'; });
          const fill = ctx.el('line', { class: 'viz-pipe r2', x1: X(0), y1: ty, x2: X(o.c), y2: ty }, g);
          fill.style.strokeWidth = '3px';
          ctx.el('circle', { class: 'viz-node', cx: X(o.c), cy: ty, r: 9 }, g);
          ctx.el('circle', { class: 'viz-core', cx: X(o.c), cy: ty, r: 4 }, g);
          ctx.text(g, c2(o.c), { x: W, y: ty, size: ctx.fs(17), cls: 'viz-in-value viz-label is-focus', anchor: 'end', keep: false });
          bars.push(g);
        });
        const ly = top0 + k * rh + tickS * 0.2;
        [[-1, '−1 반대'], [0, '0 직각'], [1, '1 같음']].forEach(([c, t]) => {
          bars.push(ctx.text(ctx.svg, t, { x: X(c), y: Math.min(H - tickS * 0.6, ly), size: tickS, cls: 'viz-tick', anchor: c < 0 ? 'start' : c > 0 ? 'end' : 'middle', keep: false }));
        });
      }
    }

    // 등장: 축 → 화살 → 부채꼴 → 강조 면 → 숫자 → 막대
    ctx.enter(axes, { kind: 'fade', delay: 0, duration: 300 });
    const t1 = ctx.enter(arrows, { kind: 'fade', delay: 120, stagger: 90, duration: 380, dx: -6 });
    ctx.enter(tags, { kind: 'fade', delay: t1 - 200, duration: 360 });
    ctx.enter([wedge, arc], { kind: 'fade', delay: t1 - 100, duration: 420 });
    const t2 = ctx.enter(face, { kind: 'fade', delay: 200, duration: 420 });
    ctx.enter(num && num.g, { kind: 'fade', delay: t2 - 160, dy: 10, duration: 420 });
    ctx.enter(bars, { kind: 'fade', delay: t2, stagger: 90, duration: 420 });
  }
});
