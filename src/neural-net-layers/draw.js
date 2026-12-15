/* 신경망 층(정밀 표식). 층은 가는 테를 두른 옅은 캡슐(viz-cap), 뉴런은 흰 고리 + 남색 심(viz-node·viz-core).
   강조 층은 그 캡슐 자체가 강조 줄기이고, 줄기 아래로 이어 붙은 받침 면 안에 매개변수 수(가중치 + 편향).
   강조 층이 받는 연결선만 강조 그라디언트(focusStroke), 나머지는 남색 가는 선(viz-pipe, 굵기·짙기 = 가중치 크기). 킷 v1.4 */
VIZ.define({
  schema: { layers: { min: 2, max: 6, row: { name: 'text', n: 'num' } } },
  fields: { paramLabel: 'text?' },
  draw(ctx, d) {
    const { W, H } = ctx;
    const CAP = 10;
    const show = (v) => (v === undefined || v === null || typeof v === 'object' ? '' : String(v));
    const layers = d.layers.map((l) => {
      const n = Math.max(0, Math.round(Number(l.n) || 0));
      return { name: show(l.name), en: show(l.en), n, k: Math.min(n, CAP), more: n > CAP, w: Array.isArray(l.w) ? l.w : null, nodes: Array.isArray(l.nodes) ? l.nodes.map(show) : [] };
    });
    const L = layers.length;
    if (L < 2) { ctx.empty('층이 2개보다 적음'); return; }
    if (!layers.some((l) => l.k > 0)) { ctx.empty('뉴런 수가 모두 0'); return; }
    layers.forEach((l, i) => { l.wN = i ? layers[i - 1].n * l.n : 0; l.bN = i ? l.n : 0; l.p = l.wN + l.bN; });
    let fi = ctx.focus(layers, undefined, { name: 'name', by: 'p', fallback: 'max' });
    if (fi < 1) fi = layers.reduce((b, l, i) => (i && (b < 1 || l.p > layers[b].p) ? i : b), -1);
    if (fi < 1) fi = 1;
    const F = layers[fi];

    const fs = ctx.fs(15), fsS = ctx.fs(13);
    const botH = ctx.clamp(H * (H < 420 ? 0.4 : 0.34), fs * 4.4, H * 0.46);
    const yA = fs * 0.5, yB = H - botH;
    const maxK = Math.max(1, ...layers.map((l) => l.k));
    const sp = (yB - yA) / maxK;
    const r = ctx.clamp(sp * 0.22, 3, 12);
    const colW = r * 2 + ctx.clamp(r * 1.0, 6, 14);
    const nodeFs = ctx.fs(Math.min(15, sp * 0.62));
    const sideW = (l) => {
      const names = l.nodes.slice(0, l.k).filter((s) => s.trim() !== '');
      if (!names.length || sp < nodeFs * 1.05) return 0;
      return Math.min(W * 0.17, Math.max(...names.map((s) => ctx.measure(s, { size: nodeFs, cls: 'viz-label' }))) + fs * 0.7);
    };
    const leftM = sideW(layers[0]), rightM = sideW(layers[L - 1]);
    const xL = leftM + colW / 2, xR = W - rightM - colW / 2;
    const wt = layers.map((_, i) => (i === 0 ? 0 : i === fi ? 1.7 : i === fi + 1 ? 1.35 : 1));
    const tot = wt.reduce((a, b) => a + b, 0);
    const xs = [];
    let acc = 0;
    layers.forEach((_, i) => { acc += wt[i]; xs.push(xL + (xR - xL) * ctx.div(acc, tot)); });
    const ys = layers.map((l) => {
      const h = l.k * sp, top = yA + (yB - yA - h) / 2;
      return Array.from({ length: l.k }, (_, j) => top + sp * (j + 0.5));
    });

    // 강조 층 받침 면 크기: 이름·딸린 글·숫자가 드는 폭
    const fname = (F.name || `층 ${fi + 1}`) + (d.paramLabel === '' ? '' : ' ' + (d.paramLabel || '매개변수'));
    const sub = `가중치 ${ctx.fmt(F.wN, { unit: false, digits: 0 })} + 편향 ${ctx.fmt(F.bN, { unit: false, digits: 0 })}`;
    const ls = ctx.fs(parseFloat(ctx.css('--num-label-size')) || 24);
    const needW = Math.max(ctx.measure(fname, { size: ls, cls: 'viz-in-name' }), ctx.measure(sub, { size: ctx.fs(Math.max(14, ls * 0.75)), cls: 'viz-in-sub' })) + fs * 2.6;
    const lo = xs[fi - 1] + colW, hi = fi + 1 < L ? xs[fi + 1] - colW : W;
    const bw = Math.min(hi - lo, Math.max(needW, colW * 4));
    const bx0 = ctx.clamp(xs[fi] - bw / 2, lo, hi - bw), bx1 = bx0 + bw;
    const stemW = colW + 8;
    const sx0 = xs[fi] - stemW / 2, sx1 = xs[fi] + stemW / 2;
    const yT = (ys[fi].length ? ys[fi][0] - sp / 2 : yA) + sp * 0.08;
    const yb0 = yB + fs * 0.4;
    const shape = { stem: { x: sx0, y: yT, w: stemW, h: yb0 - yT }, plinth: { x: bx0, y: yb0, w: bw, h: H - yb0 }, r: 14, fillet: 12 };

    // 강조 연결선 그라디언트(앞 층 → 강조 층)
    const fStroke = ctx.focusStroke({ x1: xs[fi - 1], y1: 0, x2: sx0, y2: 0 });

    // 연결선
    let maxAbs = 0;
    layers.forEach((l) => { if (l.w) l.w.forEach((row) => Array.isArray(row) && row.forEach((v) => { if (Number.isFinite(v)) maxAbs = Math.max(maxAbs, Math.abs(v)); })); });
    const thick = ctx.clamp(r * 0.32, 1.6, 3.4);
    const linkG = ctx.el('g'), fLinkG = ctx.el('g');
    layers.forEach((l, i) => {
      if (!i) return;
      const on = i === fi;
      ys[i].forEach((y1, a) => ys[i - 1].forEach((y0, b) => {
        if (layers[i].more && a === layers[i].k - 1) return;
        if (layers[i - 1].more && b === layers[i - 1].k - 1) return;
        const v = l.w && Array.isArray(l.w[a]) ? l.w[a][b] : undefined;
        const q = Number.isFinite(v) && maxAbs > 0 ? Math.abs(v) / maxAbs : 0.25;
        const x0 = xs[i - 1] + r + 1.5, x1 = on ? sx0 : xs[i] - r - 1.5;
        const x0b = i - 1 === fi ? sx1 : x0;
        const ln = ctx.el('line', { class: on ? 'viz-pipe' : 'viz-pipe r1', x1: x0b, y1: y0, x2: x1, y2: y1 }, on ? fLinkG : linkG);
        if (on) ln.style.stroke = fStroke;
        ln.style.strokeWidth = (0.7 + q * (thick - 0.7)).toFixed(2) + 'px';
        ln.style.strokeOpacity = on ? (0.18 + 0.72 * q * q).toFixed(2) : (0.06 + 0.42 * q * q).toFixed(2);
      }));
    });

    // 강조 층: 캡슐 + 받침 면이 한 표식
    const face = ctx.focusFill(ctx.svg, shape, { dir: 'y' });

    // 다른 층 캡슐과 뉴런
    const cols = [], dots = [], late = [];
    layers.forEach((l, i) => {
      if (!l.k) return;
      const on = i === fi;
      if (!on) {
        const top = ys[i][0] - sp / 2 + sp * 0.08, h = l.k * sp - sp * 0.16;
        cols.push(ctx.el('rect', { class: 'viz-cap', x: xs[i] - colW / 2, y: top, width: colW, height: h, rx: colW / 2 }));
      }
      ys[i].forEach((y, j) => {
        if (l.more && j === l.k - 1) {
          dots.push(ctx.text(ctx.svg, '+' + ctx.fmt(l.n - l.k + 1, { format: 'compact', unit: false }), { x: xs[i], y, size: fsS, cls: on ? 'viz-label ' + ctx.onClass(face, xs[i], y) : 'viz-tick', anchor: 'middle', keep: false }));
          return;
        }
        if (on) {
          const g = ctx.el('g');
          ctx.el('circle', { class: 'viz-on-line', cx: xs[i], cy: y, r: r + 3.5 }, g);
          ctx.el('circle', { class: 'viz-on-dot', cx: xs[i], cy: y, r: r * 0.78 }, g);
          dots.push(g);
        } else {
          const g = ctx.el('g');
          ctx.el('circle', { class: 'viz-node', cx: xs[i], cy: y, r }, g);
          ctx.el('circle', { class: 'viz-core', cx: xs[i], cy: y, r: r * 0.42 }, g);
          dots.push(g);
        }
      });
    });

    // 입력·출력 뉴런 이름
    const sideNames = (i, right) => {
      const l = layers[i];
      if (!(right ? rightM : leftM)) return;
      l.nodes.slice(0, l.k).forEach((s, j) => {
        if (!s.trim() || (l.more && j === l.k - 1)) return;
        const x = right ? xs[i] + colW / 2 + fs * 0.45 : xs[i] - colW / 2 - fs * 0.45;
        late.push(ctx.text(ctx.svg, s, { x, y: ys[i][j], size: nodeFs, cls: 'viz-label', anchor: right ? 'start' : 'end', maxW: (right ? rightM : leftM) - fs * 0.5, keep: false }));
      });
    };
    sideNames(0, false);
    sideNames(L - 1, true);

    // 다른 층 이름: 캡슐 아래, 받침 면을 비켜 놓음
    const names = [];
    const nfs = ctx.fs(16), g = fs * 0.7, y0 = yB + fs * 1.4;
    const placeName = (i, lo2, hi2) => {
      const l = layers[i];
      const mw = hi2 - lo2;
      if (mw < fs * 2) return null;
      const nm = l.name || `층 ${i + 1}`;
      const cnt = `뉴런 ${ctx.fmt(l.n, { unit: false, digits: 0 })}개`;
      const full = (l.en ? l.en + ' · ' : '') + cnt;
      const sb = ctx.measure(full, { size: fsS, cls: 'viz-tick' }) <= mw ? full : cnt;
      const w = Math.min(mw, Math.max(ctx.measure(nm, { size: nfs, cls: 'viz-label is-focus' }), ctx.measure(sb, { size: fsS, cls: 'viz-tick' })));
      const cx = ctx.clamp(xs[i], lo2 + w / 2, hi2 - w / 2);
      names.push(ctx.text(ctx.svg, nm, { x: cx, y: y0, size: nfs, cls: 'viz-label is-focus', anchor: 'middle', maxW: mw, keep: false }));
      if (botH > fs * 3.2) names.push(ctx.text(ctx.svg, sb, { x: cx, y: y0 + nfs * 1.35, size: fsS, cls: 'viz-tick', anchor: 'middle', maxW: mw, keep: false }));
      return { l: cx - w / 2, r: cx + w / 2 };
    };
    let edge = bx0 - fs * 0.6;
    for (let i = fi - 1; i >= 0; i--) { const p = placeName(i, i ? Math.max(0, xs[i - 1] - colW / 2) : 0, edge); if (p) edge = p.l - g; }
    edge = bx1 + fs * 0.6;
    for (let i = fi + 1; i < L; i++) { const p = placeName(i, edge, i < L - 1 ? Math.min(W, xs[i + 1] + colW / 2) : W); if (p) edge = p.r + g; }

    // 받침 면 안 숫자
    const nb = face.vizPlinth || { x: bx0, y: yb0, w: bx1 - bx0, h: H - yb0 };
    const num = ctx.numberIn(ctx.svg, { box: nb, value: F.p, digits: 0, unit: '개', on: face, out: 'none', label: fname, sub, align: 'bl', kind: 'diagram', max: ctx.num(78) });
    if (F.en && yT - yA > fsS * 1.4) late.push(ctx.text(ctx.svg, F.en, { x: xs[fi], y: yT - fsS * 0.7, size: fsS, cls: 'viz-tick', anchor: 'middle', keep: false }));

    const t0 = ctx.enter(face, { kind: 'fade', delay: 80, duration: 520 });
    ctx.enter(num.g, { kind: 'fade', delay: t0 - 200, dy: 8, duration: 420 });
    const t1 = ctx.enter([...cols, ...dots], { kind: 'fade', delay: t0 - 250, stagger: Math.min(10, 300 / Math.max(1, dots.length)), duration: 320 });
    const t2 = ctx.enter([fLinkG, linkG], { kind: 'fade', delay: t1 - 350, stagger: 120, duration: 480 });
    ctx.enter([...names, ...late], { kind: 'fade', delay: Math.max(t1, t2) - 300, duration: 380 });
  }
});
