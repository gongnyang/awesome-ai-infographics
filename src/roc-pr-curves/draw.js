/* ROC·PR 곡선 한 쌍(정밀 표식): 기준점(임계값)마다 흰 고리 + 남색 심 마디, 곡선은 남색 선.
   고른 기준점 1곳에서 오른쪽으로 강조 줄기가 나가 받침 면이 되고, 그 안에 재현율(딸린 글 오탐률·정밀도).
   무작위 기준선(ROC 대각선, PR은 양성 비율 가로선)은 점선. ROC 곡선 아래(AUC)는 강조색 없이 옅은 톤.
   PR 쪽 같은 기준점은 큰 고리로만 짚음(강조색은 ROC 표식 하나). 좁은 판(폭 720 미만)은 ROC만. 킷 v1.4 */
VIZ.define({
  schema: { rows: { min: 1, max: 12, row: { label: 'text', tpr: 'num', fpr: 'num' } } },
  fields: { positive: 'text?', negative: 'text?', positiveRate: 'num?' },
  draw(ctx, d) {
    const { W, H } = ctx;
    const fs = ctx.fs(16), ts = ctx.fs(14), hs = ctx.fs(19);
    const rad = parseFloat(ctx.css('--mark-radius')) || 0;
    const pos = d.positive && d.positive.trim() ? d.positive.trim() : '양성';
    const neg = d.negative && d.negative.trim() ? d.negative.trim() : '음성';
    const in01 = (x) => typeof x === 'number' && Number.isFinite(x) && x >= 0 && x <= 1;
    const pr = in01(d.positiveRate) && d.positiveRate > 0 && d.positiveRate < 1 ? d.positiveRate : null;
    const precOf = (r) => {
      if (in01(r.precision)) return r.precision;
      if (pr === null) return NaN;
      const a = pr * r.tpr, b = (1 - pr) * r.fpr;
      return a + b > 0 ? a / (a + b) : NaN;
    };
    const pts = d.rows.filter((r) => in01(r.tpr) && in01(r.fpr)).map((r) => ({ label: r.label, tpr: r.tpr, fpr: r.fpr, p: precOf(r) }));
    if (!pts.length) return ctx.empty('0에서 1 사이 tpr·fpr 값이 없음');
    let fi = ctx.focus(pts, d.focus, { name: 'label', by: 'tpr', fallback: 'none' });
    if (fi < 0) {
      // 기준점을 안 주면 무작위선에서 가장 먼 점(재현율 − 오탐률이 가장 큼)
      fi = pts.reduce((b, q, i) => (q.tpr - q.fpr > pts[b].tpr - pts[b].fpr ? i : b), 0);
    }
    const F = pts[fi];
    const roc = [{ fpr: 0, tpr: 0 }, ...pts.slice().sort((a, b) => a.fpr - b.fpr || a.tpr - b.tpr), { fpr: 1, tpr: 1 }];
    let auc = 0;
    for (let i = 1; i < roc.length; i++) auc += (roc[i].fpr - roc[i - 1].fpr) * (roc[i].tpr + roc[i - 1].tpr) / 2;
    const pc = (x, dg) => (Number.isFinite(x) ? ctx.fmt(x * 100, { format: 'percent', digits: dg === undefined ? 0 : dg }) : '–');

    const showPR = W >= 720 && pts.some((q) => Number.isFinite(q.p));
    const gapP = showPR ? ctx.clamp(W * 0.06, 32, 80) : 0;
    const rocW = showPR ? (W - gapP) * 0.54 : W;
    const tagW = (s) => ctx.measure(s, { size: ts, cls: 'viz-tick' });
    const late = [], marks = [], lines = [];

    // 판 하나: 머리(이름 + 꼬리표), y축 이름, 눈금, x축 이름. 그리는 칸(px)을 돌려줌
    const panel = (x0, w, o) => {
      const g = ctx.el('g');
      const tickW = ctx.measure('100%', { size: ts, cls: 'viz-tick' }) + ts * 0.6;
      const headY = hs * 0.7, yT = hs * 1.4 + ts * 0.8;
      const nt = ctx.text(g, o.name, { x: x0, y: headY, size: hs, cls: 'viz-label is-focus', weight: 700, maxW: w * 0.6, keep: false });
      if (w - nt.vizW - hs >= tagW(o.tag)) ctx.text(g, o.tag, { x: x0 + nt.vizW + ts * 0.6, y: headY, size: ts, cls: 'viz-tick', maxW: w - nt.vizW - hs, keep: false });
      const pTop = hs * 1.4 + ts * 1.9, pBot = H - ts * 3.1;
      const ax = { x: x0 + tickW, y: pTop, w: w - tickW - ts * 0.4, h: pBot - pTop };
      // y축 이름: 그리는 칸 위 왼쪽, 가로로
      const ys = [].concat(o.y), yFit = ys.find((t) => ctx.measure(t, { size: ts, cls: 'viz-label' }) <= ax.w * 0.75) || ys[ys.length - 1];
      const yt = ctx.text(g, yFit, { x: ax.x, y: yT, size: ts, cls: 'viz-label', maxW: ax.w * 0.75, keep: false });
      if (ax.w - yt.vizW - ts >= tagW(o.yTag)) ctx.text(g, o.yTag, { x: ax.x + yt.vizW + ts * 0.5, y: yT, size: ts, cls: 'viz-tick', keep: false });
      // 눈금 0·50·100%
      [0, 0.5, 1].forEach((t) => {
        ctx.text(g, pc(t), { x: ax.x - ts * 0.5, y: ax.y + ax.h * (1 - t), size: ts, cls: 'viz-tick', anchor: 'end', keep: false });
        ctx.text(g, pc(t), { x: ax.x + ax.w * t, y: ax.y + ax.h + ts * 0.95, size: ts, cls: 'viz-tick', anchor: t === 0 ? 'start' : t === 1 ? 'end' : 'middle', keep: false });
      });
      // x축 이름: 아래 오른쪽 끝
      const xg = ctx.el('g', null, g), xy = ax.y + ax.h + ts * 2.35;
      const xtw = tagW(o.xTag) + ts * 0.5;
      const xtFit = ax.w * 0.9 - ctx.measure(o.x, { size: ts, cls: 'viz-label' }) >= xtw;
      if (xtFit) ctx.text(xg, o.xTag, { x: ax.x + ax.w, y: xy, size: ts, cls: 'viz-tick', anchor: 'end', keep: false });
      ctx.text(xg, o.x, { x: ax.x + ax.w - (xtFit ? xtw : 0), y: xy, size: ts, cls: 'viz-label', anchor: 'end', maxW: ax.w * 0.9, keep: false });
      ctx.el('path', { class: 'viz-axis', d: `M${ax.x} ${ax.y}V${ax.y + ax.h}H${ax.x + ax.w}`, fill: 'none' }, g);
      late.push(g);
      return ax;
    };

    // ROC
    const A = panel(0, rocW, {
      name: 'ROC 곡선', tag: `곡선 아래 넓이 AUC ${ctx.fmt(auc, { unit: false, digits: 2 })}`,
      y: `실제 ${pos} 중 잡은 비율`, yTag: 'TPR · 재현율', x: `${neg} 중 잘못 걸린 비율`, xTag: 'FPR'
    });
    const X = ctx.linear([0, 1], [A.x, A.x + A.w]), Y = ctx.linear([0, 1], [A.y + A.h, A.y]);
    const rp = roc.map((q) => [X(q.fpr), Y(q.tpr)]);
    const under = ctx.el('path', { class: 'viz-cap', d: `M${A.x} ${A.y + A.h}` + rp.map((q) => `L${q[0]} ${q[1]}`).join('') + `L${A.x + A.w} ${A.y + A.h}Z` });
    under.style.stroke = 'none';
    const diag = ctx.el('line', { class: 'viz-ref', x1: X(0), y1: Y(0), x2: X(1), y2: Y(1) });
    const lw = ctx.clamp(fs * 0.15, 2, 3);
    const curve = (pp) => { const l = ctx.el('polyline', { class: 'viz-pipe r1', points: pp }); l.style.strokeWidth = lw + 'px'; return l; };
    lines.push(curve(rp.map((q) => q.join(',')).join(' ')));
    const node = (cx, cy, r) => { const g = ctx.el('g'); ctx.el('circle', { class: 'viz-node', cx, cy, r }, g); ctx.el('circle', { class: 'viz-core', cx, cy, r: r * 0.42 }, g); return g; };
    const nr = ctx.clamp(W * 0.0055, 3.6, 5.5);
    // 무작위선 이름: 대각선 아래 오른쪽 빈 곳
    const rnd = ctx.text(ctx.svg, '무작위로 고를 때', { x: X(1) - ts * 0.4, y: Y(0.12), size: ts, cls: 'viz-ref-text', anchor: 'end', maxW: A.w * 0.5, keep: false });
    late.push(diag, rnd);

    // 강조 표식: 고른 점에서 오른쪽으로 줄기 → 받침 면(곡선 아래, 「무작위로 고를 때」 글 위). 안 되면 왼쪽 아래로
    const p0 = [X(F.fpr), Y(F.tpr)], m = ts * 0.5;
    const rb = rnd.getBBox();
    const sw = ctx.clamp(fs * 0.8, 10, 16), rs = sw / 2;
    let face = null, res = null, fshape = null;
    {
      const lead = ctx.clamp(A.w * 0.1, fs * 1.4, fs * 3.4);
      const px = p0[0] + lead, pyT = p0[1] - rs - ctx.clamp(fs * 0.3, 4, 8);
      const pw = Math.min(A.x + A.w - px - ts * 0.3, A.w * 0.7);
      let ph = Math.min(A.h * 0.46, A.y + A.h - m - pyT);
      if (px < rb.x + rb.width && rb.x < px + pw && pyT < rb.y + rb.height) ph = Math.min(ph, rb.y - m - pyT);
      if (pw >= ctx.fs(90) && ph >= ctx.fs(48)) fshape = { stem: { x: p0[0] - rs, y: p0[1] - rs, w: px - p0[0] + rs, h: sw }, plinth: { x: px, y: pyT, w: pw, h: ph }, side: 'right' };
      else {
        const qx = p0[0] - lead, pw2 = Math.min(qx - A.x, A.w * 0.5), ph2 = Math.min(A.h * 0.46, p0[1] + rs - A.y);
        if (pw2 >= ctx.fs(90) && ph2 >= ctx.fs(48)) fshape = { stem: { x: qx, y: p0[1] - rs, w: p0[0] + rs - qx, h: sw }, plinth: { x: qx - pw2, y: p0[1] + rs + 6 - ph2, w: pw2, h: ph2 }, side: 'left' };
      }
    }
    if (fshape) {
      face = ctx.focusFill(ctx.svg, { ...fshape, r: 14, fillet: 10 }, { dir: 'y' });
      const box = face.vizPlinth;
      const base = { box, value: pc(F.tpr).replace('%', ''), unit: '%', on: face, out: 'none', align: 'bl', kind: 'diagram', min: ctx.fs(24) };
      res = ctx.numberIn(ctx.svg, { ...base, label: `기준점 ${F.label} 재현율`, sub: `오탐률 ${pc(F.fpr)}` + (Number.isFinite(F.p) ? ` · 정밀도 ${pc(F.p)}` : '') });
      if (!res.g) res = ctx.numberIn(ctx.svg, { ...base, min: ctx.fs(18) });
    }
    pts.forEach((q, i) => {
      if (i === fi) return;
      marks.push(node(X(q.fpr), Y(q.tpr), nr));
    });
    const fdot = ctx.el('g');
    if (face) {
      ctx.el('circle', { class: 'viz-on-line', cx: p0[0], cy: p0[1], r: rs * 0.7, style: 'stroke-opacity:.9;stroke-width:1.5px' }, fdot);
      ctx.el('circle', { class: 'viz-on-dot', cx: p0[0], cy: p0[1], r: rs * 0.32 }, fdot);
    } else {
      ctx.el('circle', { class: 'viz-node', cx: p0[0], cy: p0[1], r: nr * 1.7 }, fdot);
      ctx.el('circle', { class: 'viz-core', cx: p0[0], cy: p0[1], r: nr * 0.8 }, fdot);
    }
    if (!res || !res.g) {
      // 강조 면을 못 붙이면 점 옆에 값
      late.push(ctx.text(ctx.svg, `기준점 ${F.label} · ${pc(F.tpr)}`, { x: p0[0] + ts * 0.7, y: ctx.clamp(p0[1] + ts, A.y + ts, A.y + A.h - ts * 1.2), size: ts, cls: 'viz-label is-focus', maxW: Math.max(20, A.x + A.w - p0[0] - ts), keep: false }));
    }

    // PR
    if (showPR) {
      const B = panel(rocW + gapP, W - rocW - gapP, {
        name: 'PR 곡선', tag: '정밀도와 재현율',
        y: [`${pos}${/[가-힣]$/.test(pos) && (pos.charCodeAt(pos.length - 1) - 0xAC00) % 28 ? '으로' : '로'} 본 것 중 맞은 비율`, '맞게 본 비율'], yTag: 'Precision',
        x: `실제 ${pos} 중 잡은 비율`, xTag: 'Recall'
      });
      const X2 = ctx.linear([0, 1], [B.x, B.x + B.w]), Y2 = ctx.linear([0, 1], [B.y + B.h, B.y]);
      const pp = pts.filter((q) => Number.isFinite(q.p)).sort((a, b) => a.tpr - b.tpr || b.p - a.p);
      if (pr !== null) {
        late.push(ctx.el('line', { class: 'viz-ref', x1: B.x, y1: Y2(pr), x2: B.x + B.w, y2: Y2(pr) }));
        const bl = [`무작위로 고를 때 = ${pos} 비율 ${pc(pr)}`, `무작위 = ${pos} 비율 ${pc(pr)}`, `무작위 ${pc(pr)}`];
        late.push(ctx.text(ctx.svg, bl.find((t) => ctx.measure(t, { size: ts, cls: 'viz-ref-text' }) <= B.w * 0.8) || bl[2], { x: B.x + ts * 0.4, y: Y2(pr) + (pr > 0.85 ? ts * 0.9 : -ts * 0.75), size: ts, cls: 'viz-ref-text', maxW: B.w * 0.8, keep: false }));
      }
      lines.push(curve(pp.map((q) => `${X2(q.tpr)},${Y2(q.p)}`).join(' ')));
      pp.forEach((q) => {
        if (q === F) return;
        marks.push(node(X2(q.tpr), Y2(q.p), nr));
      });
      if (Number.isFinite(F.p)) {
        const cx = X2(F.tpr), cy = Y2(F.p);
        const g = ctx.el('g');
        ctx.el('circle', { class: 'viz-node', cx, cy, r: nr * 2 }, g);
        ctx.el('circle', { class: 'viz-core', cx, cy, r: nr * 0.95 }, g);
        marks.push(g);
        // 점 아래 왼쪽(곡선 안쪽)에 기준점과 정밀도
        const lab = `기준점 ${F.label} · 정밀도 ${pc(F.p)}`;
        const lw = ctx.measure(lab, { size: fs, cls: 'viz-label is-focus', weight: 700 });
        const right = cx - lw - ts >= B.x + ts;
        late.push(ctx.text(ctx.svg, lab, { x: right ? cx - ts : cx + ts, y: cy + fs * 1.3, size: fs, cls: 'viz-label is-focus', weight: 700, anchor: right ? 'end' : 'start', maxW: B.w - ts, keep: false }));
      }
    }

    ctx.enter(under, { kind: 'fade', duration: 500 });
    const e1 = ctx.enter(lines, { kind: 'draw', delay: 150, duration: 900 });
    ctx.enter(marks, { kind: 'fade', delay: e1 - 300, stagger: 30, duration: 300 });
    const e2 = ctx.enter(face, { kind: 'fade', delay: e1 - 100, duration: 520 });
    ctx.enter([fdot, res && res.g].filter(Boolean), { kind: 'fade', dy: 6, delay: e2 - 220, duration: 420 });
    ctx.enter(late, { kind: 'fade', delay: 60, duration: 400 });
  }
});
