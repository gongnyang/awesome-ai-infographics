/* 보정 곡선(신뢰도 그림) + 구간별 차이: 왼쪽 판은 예측 확률 구간마다 (구간 안 예측 평균, 실제 양성 비율)을 흰 고리 마디로 찍어 이은 곡선과
   예측과 실제가 같은 대각선(점선), 곡선과 대각선 사이 옅은 캡슐 톤 면, 구간마다 점에서 대각선까지 가는 남색 세로선. 대각선에서 가장 먼 구간
   (또는 focus)은 그 세로선만 그라디언트 강조선. 오른쪽 판은 구간마다 실제 − 예측을 0에서 뻗는 가는 선 + 끝 마디(롤리팝)로 놓고, 강조 구간은
   가는 강조 줄기 끝에 붙은 받침 면 안에 차이(%p), 이름에 구간, 딸린 글에 실제 비율. 좁은 판(폭 560 미만)은 오른쪽 판만. 킷 v1.4 정밀 표식 */
VIZ.define({
  schema: { rows: { min: 1, max: 20, row: { pred: 'num', actual: 'num', n: 'num?' } } },
  fields: { xLabel: 'text?', xTag: 'text?', yLabel: 'text?', yTag: 'text?', diagText: 'text?', binText: 'text?', actualText: 'text?', nLabel: 'text?', curveName: 'text?', curveTag: 'text?', gapName: 'text?', gapTag: 'text?' },
  draw(ctx, d) {
    const { W, H } = ctx;
    const ts = ctx.fs(14), fs = ctx.fs(15), hs = ctx.fs(19);
    const in01 = (x) => typeof x === 'number' && Number.isFinite(x) && x >= 0 && x <= 1;
    const pts = d.rows.filter((q) => in01(q.pred) && in01(q.actual)).map((q) => ({ pred: q.pred, actual: q.actual, n: q.n, gap: q.actual - q.pred })).sort((a, b) => a.pred - b.pred);
    if (!pts.length) return ctx.empty('0에서 1 사이 예측·실제 비율이 없음');
    let fi = -1;
    if (Number.isInteger(d.focus) && d.focus >= 0 && d.focus < pts.length) fi = d.focus;
    if (fi < 0) fi = pts.reduce((b, q, i) => (Math.abs(q.gap) > Math.abs(pts[b].gap) ? i : b), 0);
    const F = pts[fi];
    const pc = (x) => ctx.fmt(x * 100, { format: 'percent', digits: 0 });
    const pp = (x) => { const v = Math.round(x * 100); return (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v); };
    const rad = Math.min(parseFloat(ctx.css('--mark-radius')) || 0, 10);
    const tag = (s) => ctx.measure(s, { size: ts, cls: 'viz-tick' });
    const late = [], marks = [], lines = [];

    const showCurve = W >= 560;
    const Lw = showCurve ? ctx.clamp(H * 1.1, W * 0.36, W * 0.5) : 0;
    const gapP = showCurve ? ctx.clamp(W * 0.05, 24, 64) : 0;
    const headY = hs * 0.7, yT = hs * 1.4 + ts * 0.8;
    const pTop = hs * 1.4 + ts * 1.9, pBot = H - ts * 3.1;
    // 판 머리: 이름 + 영어 꼬리표
    const head = (x0, w, name, tg) => {
      const nt = ctx.text(ctx.svg, name, { x: x0, y: headY, size: hs, cls: 'viz-label is-focus', weight: 700, maxW: w * 0.7, keep: false });
      if (tg && w - nt.vizW - hs >= tag(tg)) late.push(ctx.text(ctx.svg, tg, { x: x0 + nt.vizW + ts * 0.6, y: headY, size: ts, cls: 'viz-tick', keep: false }));
      late.push(nt);
    };

    // ---------- 왼쪽: 보정 곡선 ----------
    let trail = null, fdot = null, gapArea = null;
    if (showCurve) {
      head(0, Lw, d.curveName || '보정 곡선', d.curveTag === undefined ? 'Calibration curve' : d.curveTag);
      const tickW = ctx.measure('100%', { size: ts, cls: 'viz-tick' }) + ts * 0.6;
      const A = { x: tickW, y: pTop, w: Lw - tickW - ts * 0.4, h: pBot - pTop };
      const X = ctx.linear([0, 1], [A.x, A.x + A.w]), Y = ctx.linear([0, 1], [A.y + A.h, A.y]);
      const r = ctx.clamp(Math.min(A.w, A.h) * 0.014, 3, 6);
      const cp = pts.map((q) => [X(q.pred), Y(q.actual)]);
      if (pts.length > 1) {
        gapArea = ctx.el('path', { class: 'viz-cap', d: `M${cp.map((q) => q.join(' ')).join('L')}L${X(pts[pts.length - 1].pred)} ${Y(pts[pts.length - 1].pred)}L${X(pts[0].pred)} ${Y(pts[0].pred)}Z` });
        gapArea.style.strokeWidth = '0';
      }
      // 구간마다 점에서 대각선까지 가는 세로선(차이의 길이)
      pts.forEach((q, i) => { if (i !== fi && Math.abs(q.gap) > 0) marks.push(ctx.el('line', { class: 'viz-pipe r3', x1: X(q.pred), y1: Y(q.actual), x2: X(q.pred), y2: Y(q.pred) })); });
      late.push(ctx.el('line', { class: 'viz-ref', x1: X(0), y1: Y(0), x2: X(1), y2: Y(1) }));
      if (pts.length > 1) lines.push(ctx.el('polyline', { class: 'viz-line', points: cp.map((q) => q.join(',')).join(' ') }));
      pts.forEach((q, i) => {
        if (i === fi) return;
        marks.push(ctx.el('circle', { class: 'viz-node', cx: X(q.pred), cy: Y(q.actual), r }), ctx.el('circle', { class: 'viz-core', cx: X(q.pred), cy: Y(q.actual), r: r * 0.42 }));
      });
      // 강조 구간: 대각선에서 점까지 그라디언트 강조선
      if (Math.abs(F.gap) > 0) {
        trail = ctx.el('line', { class: 'viz-pipe', x1: X(F.pred), y1: Y(F.pred), x2: X(F.pred), y2: Y(F.actual) });
        trail.style.stroke = ctx.focusStroke({ x1: 0, y1: Y(F.pred), x2: 0, y2: Y(F.actual) });
        trail.style.strokeWidth = '5px';
        trail.style.strokeLinecap = 'round';
      }
      fdot = ctx.el('g');
      ctx.el('circle', { class: 'viz-node', cx: X(F.pred), cy: Y(F.actual), r: r * 1.5 }, fdot).style.strokeWidth = '2px';
      ctx.el('circle', { class: 'viz-core', cx: X(F.pred), cy: Y(F.actual), r: r * 0.7 }, fdot);
      // 대각선 이름: 대각선 위쪽 빈 곳, 곡선·점과 안 겹치는 자리
      const dt = d.diagText === undefined ? '예측과 실제가 같을 때' : d.diagText;
      if (dt) {
        const dw = ctx.measure(dt, { size: ts, cls: 'viz-ref-text' });
        const near = (xl, xr, yc) => pts.some((q, i) => {
          const qx = X(q.pred), qy = Y(q.actual);
          if (qx > xl - r && qx < xr + r && Math.abs(qy - yc) < ts * 0.7 + r) return true;
          if (i === 0) return false;
          const px = X(pts[i - 1].pred), py = Y(pts[i - 1].actual);
          if (Math.max(px, qx) < xl || Math.min(px, qx) > xr) return false;
          const t = ctx.clamp(ctx.div((xl + xr) / 2 - px, qx - px), 0, 1), ly = py + (qy - py) * t;
          return Math.abs(ly - yc) < ts * 0.9;
        });
        for (const frac of [0.5, 0.4, 0.6, 0.3, 0.7]) {
          const xr = X(frac), yc = Y(frac) - ts * 1.1, xl = xr - dw;
          if (xl < A.x + ts * 0.3 || yc - ts * 0.6 < A.y || near(xl, xr, yc)) continue;
          late.push(ctx.text(ctx.svg, dt, { x: xr, y: yc, size: ts, cls: 'viz-ref-text', anchor: 'end', keep: false }));
          break;
        }
      }
      // 축
      const tv = A.w >= 360 ? [0, 0.25, 0.5, 0.75, 1] : [0, 0.5, 1];
      tv.forEach((t) => {
        late.push(ctx.text(ctx.svg, pc(t), { x: A.x - ts * 0.5, y: Y(t), size: ts, cls: 'viz-tick', anchor: 'end', keep: false }));
        late.push(ctx.text(ctx.svg, pc(t), { x: X(t), y: A.y + A.h + ts * 0.95, size: ts, cls: 'viz-tick', anchor: t === 0 ? 'start' : t === 1 ? 'end' : 'middle', keep: false }));
      });
      const yl = d.yLabel || '실제 양성 비율';
      const ylt = ctx.text(ctx.svg, yl, { x: A.x, y: yT, size: ts, cls: 'viz-label', maxW: A.w * 0.75, keep: false });
      late.push(ylt);
      if (d.yTag && A.w - ylt.vizW - ts >= tag(d.yTag)) late.push(ctx.text(ctx.svg, d.yTag, { x: A.x + ylt.vizW + ts * 0.5, y: yT, size: ts, cls: 'viz-tick', keep: false }));
      const xy = A.y + A.h + ts * 2.35, xl = d.xLabel || '예측 확률';
      const xtw = d.xTag ? tag(d.xTag) + ts * 0.5 : 0;
      const xtFit = d.xTag && A.w * 0.95 - ctx.measure(xl, { size: ts, cls: 'viz-label' }) >= xtw;
      if (xtFit) late.push(ctx.text(ctx.svg, d.xTag, { x: A.x + A.w, y: xy, size: ts, cls: 'viz-tick', anchor: 'end', keep: false }));
      late.push(ctx.text(ctx.svg, xl, { x: A.x + A.w - (xtFit ? xtw : 0), y: xy, size: ts, cls: 'viz-label', anchor: 'end', maxW: A.w * 0.95, keep: false }));
      late.push(ctx.el('path', { class: 'viz-axis', d: `M${A.x} ${A.y}V${A.y + A.h}H${A.x + A.w}`, fill: 'none' }));
    }

    // ---------- 오른쪽: 구간별 차이(실제 − 예측) 가로 막대 ----------
    const R0 = Lw + gapP, Rw = W - R0;
    head(R0, Rw, d.gapName || '구간별 차이', d.gapTag === undefined ? '실제 − 예측' : d.gapTag);
    const rows = pts.slice().reverse();  // 위가 높은 예측
    const ri = rows.indexOf(F), n = rows.length;
    const bin = d.binText === undefined ? '예측' : d.binText;
    const labW = Math.min(Math.max(...rows.map((q, i) => ctx.measure(pc(q.pred), { size: i === ri ? hs : fs, cls: 'viz-label' }))) + fs, Rw * 0.22);
    const bx0 = R0 + labW, bx1 = W - ts * 0.3;
    let [glo, ghi] = ctx.extent(pts.map((q) => q.gap).concat([0]));
    if (!(ghi > glo)) { glo -= 0.01; ghi += 0.01; }
    const pad = (ghi - glo) * 0.04;
    const gx = ctx.linear([glo - (glo < 0 ? pad : 0), ghi + (ghi > 0 ? pad : 0)], [bx0, bx1]);
    const bandTop = pTop - ts * 0.4, bandH = Math.max(20, pBot - bandTop);
    const gapR = ctx.clamp(bandH * 0.012, 2, 6);
    const fh = n === 1 ? Math.min(bandH, 110) : ctx.clamp(bandH * 0.32, Math.min(56, bandH * 0.42), 128);
    const rh = n > 1 ? Math.max(2, Math.min(44, (bandH - fh - gapR * (n - 1)) / (n - 1))) : 0;
    const used = fh + rh * (n - 1) + gapR * (n - 1);
    let yy = bandTop + Math.max(0, (bandH - used) / 2);
    const every = n > 1 && rh < fs * 1.05 ? Math.ceil((fs * 1.1) / (rh + gapR)) : 1;
    let face = null, num = null;
    const x0 = gx(0);
    rows.forEach((q, i) => {
      const focus = i === ri, h = focus ? fh : rh, cy = yy + h / 2;
      const xa = Math.min(gx(q.gap), x0), xb = Math.max(gx(q.gap), x0);
      if (focus) {
        late.push(ctx.text(ctx.svg, pc(q.pred), { x: R0, y: cy, size: hs, cls: 'viz-label is-focus', weight: 700, maxW: labW - fs * 0.4, keep: false }));
        // 가는 강조 줄기(0 → 값) + 값 끝에 붙은 받침 면
        const bh = h * 0.9, by = cy - bh / 2, sw = ctx.clamp(fs * 0.55, 6, 10);
        const neg = q.gap < 0, end = gx(q.gap);
        const pw = Math.min(Math.max(fs * 9, (bx1 - bx0) * 0.7), bx1 - bx0);
        const pl = neg ? { x: Math.max(bx0, end), y: by, w: pw, h: bh } : { x: Math.min(bx1, end) - pw, y: by, w: pw, h: bh };
        const stemOk = neg ? x0 - (pl.x + pl.w) > sw : pl.x - x0 > sw;
        if (stemOk) {
          const stem = neg ? { x: pl.x + pl.w - sw, y: cy - sw / 2, w: x0 - (pl.x + pl.w) + sw, h: sw } : { x: x0, y: cy - sw / 2, w: pl.x - x0 + sw, h: sw };
          face = ctx.focusFill(ctx.svg, { stem, plinth: pl, side: neg ? 'left' : 'right', r: 14, fillet: 8 }, { dir: 'x' });
        } else {
          face = ctx.focusFill(ctx.svg, { x: Math.min(pl.x, x0), y: by, w: Math.max(pl.w, Math.abs(x0 - pl.x)), h: bh, r: 14 }, { dir: 'x' });
        }
        const nl = d.nLabel === undefined ? '' : d.nLabel;
        const sub = `${d.actualText || '실제 비율'} ${pc(q.actual)}` + (Number.isFinite(q.n) && q.n > 0 ? ` · ${ctx.fmt(q.n, { unit: false, digits: 0 })}${nl}` : '');
        const label = `${bin} ${pc(q.pred)} 구간`.trim();
        const base = { box: { x: pl.x + 2, y: pl.y + 2, w: pl.w - 4, h: pl.h - 4 }, value: Math.round(q.gap * 100), unit: '%p', digits: 0, sign: true, on: face, out: 'none', align: 'bl', kind: 'diagram', min: ctx.fs(20), max: ctx.num(72) };
        // 이름·딸린 글을 넣으면 숫자가 빈 숫자의 70% 밑으로 줄 때는 덜어 냄
        const tries = [{ label, sub }, { label }, {}].map((ex) => {
          const res = ctx.numberIn(ctx.svg, { ...base, ...ex, shrink: false });
          const sz = res.g ? res.size : 0;
          if (res.g) res.g.remove();
          return { ex, sz };
        });
        const best = Math.max(...tries.map((t) => t.sz));
        const pick = tries.find((t) => t.sz > 0 && t.sz >= best * 0.7);
        num = pick ? ctx.numberIn(ctx.svg, { ...base, ...pick.ex, shrink: false }) : null;
        if (num && !num.g) num = null;
        if (!num) {
          const s = `${pp(q.gap)}%p`, sw2 = ctx.measure(s, { size: fs, cls: 'viz-label is-focus', weight: 700 });
          const atL = q.gap < 0 ? xa - fs * 0.4 - sw2 >= bx0 : xb + fs * 0.4 + sw2 > bx1;
          late.push(ctx.text(ctx.svg, s, { x: atL ? xa - fs * 0.4 : xb + fs * 0.4, y: cy, size: fs, cls: 'viz-label is-focus', weight: 700, anchor: atL ? 'end' : 'start', keep: false }));
        }
      } else {
        // 롤리팝: 0에서 값까지 가는 선 + 끝 마디
        const nr = ctx.clamp(Math.min(h * 0.32, fs * 0.38), 2.5, 6);
        const ex = gx(q.gap);
        if (Math.abs(ex - x0) > nr) marks.push(ctx.el('line', { class: 'viz-pipe r2', x1: x0, y1: cy, x2: ex + (ex < x0 ? nr : -nr), y2: cy }));
        marks.push(ctx.el('circle', { class: 'viz-node', cx: ex, cy, r: nr }), ctx.el('circle', { class: 'viz-core', cx: ex, cy, r: nr * 0.42 }));
        if ((i - (i > ri ? 1 : 0)) % every === 0) {
          late.push(ctx.text(ctx.svg, pc(q.pred), { x: R0, y: cy, size: fs, cls: 'viz-label', maxW: labW - fs * 0.4, keep: false }));
        }
      }
      yy += h + gapR;
    });
    // 0선과 눈금
    late.push(ctx.el('line', { class: 'viz-ref', x1: x0, y1: bandTop - ts * 0.2, x2: x0, y2: bandTop + bandH }));
    const tk = ctx.ticks(gx.invert(bx0), gx.invert(bx1), Math.max(2, Math.floor((bx1 - bx0) / (ts * 5))));
    let lastR = -1e9;
    tk.values.forEach((t) => {
      const px = gx(t);
      if (px < bx0 - 1 || px > bx1 + 1) return;
      const s = Math.abs(t) < 1e-9 ? '0' : pp(t), tw = ctx.measure(s, { size: ts, cls: 'viz-tick' });
      const left = ctx.clamp(px - tw / 2, bx0, W - tw);
      if (left < lastR + ts * 0.8) return;
      lastR = left + tw;
      late.push(ctx.text(ctx.svg, s, { x: left, y: bandTop + bandH + ts * 0.95, size: ts, cls: 'viz-tick', keep: false }));
    });
    const ul = '%p · 0이면 예측과 실제가 같음', uls = '%p';
    late.push(ctx.text(ctx.svg, ctx.measure(ul, { size: ts, cls: 'viz-label' }) <= Rw - labW ? ul : uls, { x: bx1, y: bandTop + bandH + ts * 2.35, size: ts, cls: 'viz-label', anchor: 'end', maxW: Rw - labW, keep: false }));

    // 등장: 대각선·축 → 곡선 → 점 → 옅은 면 → 막대 → 강조 면 → 숫자
    ctx.enter(late, { kind: 'fade', duration: 400 });
    const e1 = ctx.enter(lines, { kind: 'draw', delay: 150, duration: 800 });
    ctx.enter(gapArea, { kind: 'fade', delay: Math.max(0, e1 - 400), duration: 500 });
    const e2 = ctx.enter(marks, { kind: 'fade', delay: Math.max(0, e1 - 500), stagger: Math.min(30, 600 / Math.max(1, marks.length)), duration: 380 });
    const e3 = ctx.enter(face, { kind: 'fade', delay: Math.max(0, e2 - 250), duration: 520 });
    ctx.enter([trail, fdot, num && num.g].filter(Boolean), { kind: 'fade', dy: 6, delay: Math.max(0, e3 - 220), duration: 420 });
  }
});
