/* 예측 오차 산점도(정밀 표식): 가로 실제, 세로 예측. 실제 = 예측 대각선(남색) 둘레에 평균 오차 폭(RMSE) 띠를 옅은 톤 + 가는 테로 깔고,
   관측마다 흰 고리 점과 대각선까지의 가는 오차 선(짙기 = 오차 크기). 대각선 위쪽은 과대 예측, 아래쪽은 과소 예측 구역 이름.
   가장 크게 빗나간 관측만 강조: 대각선에서 그 점까지의 오차 자체가 강조 줄기, 점 너머 빈 자리에 이어 붙은 받침 안에 오차.
   바탕 모눈 없음. 킷 v1.4 */
VIZ.define({
  schema: { rows: { min: 3, max: 400, row: { actual: 'num', predicted: 'num' } } },
  fields: { xName: 'text?', yName: 'text?', overName: 'text?', underName: 'text?', bandName: 'text?' },
  draw(ctx, d) {
    const { W, H } = ctx;
    const str = (v, k) => (v === undefined || v === null ? k : String(v));
    const pts = d.rows.filter((r) => isFinite(r.actual) && isFinite(r.predicted));
    const n = pts.length;
    if (n < 3) return ctx.empty('관측이 3개보다 적음');
    const unit = str(d.unit, '건');
    const f = ctx.fs(16), ft = ctx.fs(14);
    const narrow = W < 620, tiny = W < 460;
    const mw = (s, size, cls) => (s ? ctx.measure(s, { size, cls }) : 0);
    const v0 = (v) => ctx.fmt(v, { unit: false, digits: 1 });
    const svg = ctx.svg;

    // 가장 큰 오차(동점이면 앞 관측), 평균 오차 폭
    let wi = 0;
    pts.forEach((p, k) => { if (Math.abs(p.predicted - p.actual) > Math.abs(pts[wi].predicted - pts[wi].actual)) wi = k; });
    const worst = pts[wi], err = worst.predicted - worst.actual;
    const rmse = Math.sqrt(pts.reduce((s, p) => s + (p.predicted - p.actual) ** 2, 0) / n);

    // 같은 눈금의 두 축
    const all = pts.flatMap((p) => [p.actual, p.predicted]);
    const T = ctx.ticks(Math.min(...all), Math.max(...all), tiny ? 3 : 5);
    const lo = T.lo, hi = T.hi;
    const LM = Math.max(...T.values.map((v) => mw(v0(v), ft, 'viz-tick'))) + ft * 0.7;
    const TM = tiny ? f * 0.6 : ft * 1.9, BM = ft * 1.9;
    const x0 = LM, x1 = W - f * 0.6, y0 = TM, y1 = H - BM;
    const X = ctx.linear([lo, hi], [x0, x1]);
    const Y = ctx.linear([lo, hi], [y1, y0]);

    // 눈금·축 이름
    const gAx = ctx.el('g');
    T.values.forEach((v) => ctx.text(gAx, v0(v), { x: LM - ft * 0.5, y: Y(v), size: ft, cls: 'viz-tick', anchor: 'end' }));
    const xName = str(d.xName, `실제 주문 (${unit})`), yName = str(d.yName, `예측 주문 (${unit})`);
    const xnW = tiny ? 0 : mw(xName, ft, 'viz-label') + f;
    let lastR = -Infinity;
    T.values.forEach((v) => {
      const s = v0(v), w = mw(s, ft, 'viz-tick');
      const l = ctx.clamp(X(v) - w / 2, x0 - ft * 0.3, x1 - w);
      if (l < lastR + ft * 0.8 || l + w > x1 - xnW) return;
      lastR = l + w;
      ctx.text(gAx, s, { x: l, y: y1 + ft * 0.95, size: ft, cls: 'viz-tick' });
    });
    if (!tiny) {
      ctx.text(gAx, xName, { x: x1, y: y1 + ft * 0.95, size: ft, cls: 'viz-label', anchor: 'end' });
      ctx.text(gAx, yName, { x: 0, y: ft * 0.7, size: ft, cls: 'viz-label', maxW: W * 0.5 });
    }
    const axis = ctx.el('path', { class: 'viz-axis', d: `M${x0} ${y0}V${y1}H${x1}` }, gAx);
    axis.style.fill = 'none';

    // 평균 오차 폭 띠 + 대각선
    const bandP = [[lo, lo + rmse], [hi - rmse, hi], [hi, hi], [hi, hi - rmse], [lo + rmse, lo], [lo, lo]]
      .map(([a, b]) => `${X(a)},${Y(b)}`);
    const band = ctx.el('path', { class: 'viz-cap', d: `M${bandP.join(' L')} Z` });
    const diag = ctx.el('line', { class: 'viz-pipe r1', x1: X(lo), y1: Y(lo), x2: X(hi), y2: Y(hi) });
    diag.style.strokeWidth = '2px';

    // 강조: 오차 줄기(대각선 → 점) + 점 너머 받침
    const wx = X(worst.actual), yd = Y(worst.actual), yp = Y(worst.predicted);
    const down = yp > yd;                      // 과소 예측이면 점이 대각선 아래
    const stW = ctx.clamp(f * 0.7, 9, 15);
    const near = (x, y, w, h) => pts.filter((p, k) => k !== wi && X(p.actual) > x - 4 && X(p.actual) < x + w + 4 && Y(p.predicted) > y - 4 && Y(p.predicted) < y + h + 4).length;
    const pGap = f * 0.9;
    const avail = down ? y1 - ft * 0.3 - (yp + pGap) : (yp - pGap) - (y0 + ft * 0.2);
    const ph = Math.max(Math.min(avail, (y1 - y0) * 0.34, f * 6.5), f * 3);
    let best = null;
    [0.5, 0.3, 0.7, 0.15, 0.85].forEach((c) => [0.36, 0.3, 0.26].forEach((k) => {
      const pw = Math.max(f * 9, (x1 - x0) * k);
      const px = ctx.clamp(wx - pw * c, x0 + 2, x1 - pw);
      if (wx < px + stW || wx > px + pw - stW) return;
      const py = down ? yp + pGap : yp - pGap - ph;
      const hit = near(px, py, pw, ph);
      const score = -hit * 10 + pw / W;
      if (!best || score > best.score) best = { score, plinth: { x: px, y: py, w: pw, h: ph } };
    }));
    if (!best) { const pw = Math.max(f * 9, (x1 - x0) * 0.3); best = { plinth: { x: ctx.clamp(wx - pw / 2, x0 + 2, Math.max(x0 + 2, x1 - pw)), y: down ? yp + pGap : yp - pGap - ph, w: pw, h: ph } }; }
    const plinth = best.plinth;
    // 판 안으로 밀어 넣음(점이 판 끝에 붙은 경우)
    plinth.y = ctx.clamp(plinth.y, y0 + ft * 0.2, Math.max(y0 + ft * 0.2, y1 - ft * 0.3 - plinth.h));
    const stem = down ? { x: wx - stW / 2, y: Math.min(yd, plinth.y - stW), w: stW, h: Math.max(plinth.y - yd, stW) } : { x: wx - stW / 2, y: plinth.y + plinth.h, w: stW, h: Math.max(yd - (plinth.y + plinth.h), stW) };
    const face = ctx.focusFill(svg, { stem, plinth, side: down ? 'bottom' : 'top', r: 14, fillet: 10 }, { dir: 'y' });
    ctx.el('circle', { class: 'viz-on-dot', cx: wx, cy: yp, r: stW * 0.3 }, face);
    ctx.el('circle', { class: 'viz-on-dot', cx: wx, cy: yd, r: stW * 0.2 }, face).style.opacity = '.7';

    // 오차 선과 점(받침 안 점은 그리지 않음)
    const inPl = (qx, qy) => qx > plinth.x - 3 && qx < plinth.x + plinth.w + 3 && qy > plinth.y - 3 && qy < plinth.y + plinth.h + 3;
    const emax = Math.max(...pts.map((p) => Math.abs(p.predicted - p.actual)), 1e-9);
    const gRes = ctx.el('g'), gDot = ctx.el('g');
    const r = ctx.clamp(f * 0.27, 3, 6);
    pts.forEach((p, k) => {
      if (k === wi) return;
      const qx = X(p.actual), qy = Y(p.predicted), e = Math.abs(p.predicted - p.actual);
      if (inPl(qx, qy)) return;
      if (e > 0) {
        const ln = ctx.el('line', { class: 'viz-pipe ' + (e > rmse * 1.5 ? 'r2' : e > rmse ? 'r3' : 'r4'), x1: qx, x2: qx, y1: Y(p.actual), y2: qy }, gRes);
        ln.style.strokeWidth = (1 + e / emax).toFixed(2) + 'px';
      }
      const c = ctx.el('circle', { cx: qx, cy: qy, r }, gDot);
      c.style.fill = 'var(--box-fill)';
      c.style.stroke = 'var(--ink-ramp-2)';
      c.style.strokeWidth = '1.5px';
    });

    // 받침 안 숫자
    const sideName = err < 0 ? str(d.underName, '과소 예측') : str(d.overName, '과대 예측');
    const opt = { box: face.vizPlinth, value: err, unit, digits: 1, sign: true, on: face, out: 'none', kind: 'diagram', align: 'center', labelLines: 2, labelMaxW: plinth.w - f * 1.2 };
    let num = ctx.numberIn(svg, { ...opt, label: `가장 큰 ${sideName}`, sub: `실제 ${v0(worst.actual)}${unit} · 예측 ${v0(worst.predicted)}${unit}` });
    if (num.g && (num.dropped || []).includes('label')) { num.g.remove(); num = ctx.numberIn(svg, { ...opt, label: `가장 큰 ${sideName}`, shrink: false }); }
    if (!num.g) num = ctx.numberIn(svg, { ...opt, min: ctx.fs(20) });

    // 구역 이름: 대각선 위 왼쪽 위 모서리(과대), 아래 오른쪽 아래 모서리(과소). 받침과 겹치면 뺌
    const gZone = ctx.el('g');
    const halo = (t) => { t.style.paintOrder = 'stroke'; t.style.stroke = 'var(--bg)'; t.style.strokeWidth = '4px'; t.style.strokeLinejoin = 'round'; return t; };
    const zone = (s, x, y, anchor) => {
      const w = mw(s, f, 'viz-label'), l = anchor === 'end' ? x - w : x;
      if (l < plinth.x + plinth.w + 4 && l + w > plinth.x - 4 && y + f * 0.6 > plinth.y - 4 && y - f * 0.6 < plinth.y + plinth.h + 4) return;
      halo(ctx.text(gZone, s, { x, y, size: f, cls: 'viz-label', anchor, keep: false }));
    };
    zone(`↖ ${str(d.overName, '과대 예측')}`, x0 + f * 0.8, y0 + f * 0.9, 'start');
    zone(`${str(d.underName, '과소 예측')} ↘`, x1 - f * 0.2, y1 - f * 1.0, 'end');
    // 띠·대각선 이름: 대각선 위 끝 가까이, 띠 바깥 왼쪽
    if (!tiny) {
      const bt = `${str(d.bandName, '평균 오차 폭')} ±${v0(rmse)}${unit}`;
      const bx = X(hi - (hi - lo) * 0.14), by = Y(hi - (hi - lo) * 0.14 + rmse);
      const bw = mw(bt, ft, 'viz-tick');
      if (bx - f * 0.4 - bw > x0 + f * 0.5 && by - f * 0.2 > y0 + ft * 0.3) halo(ctx.text(gZone, bt, { x: bx - f * 0.4, y: by - f * 0.2, size: ft, cls: 'viz-tick', anchor: 'end', keep: false }));
    }

    // 겹 순서
    [gAx, band, gRes, diag, gDot, gZone, face, num && num.g].forEach((el) => { if (el) svg.appendChild(el); });

    // 등장: 눈금 → 점 → 띠·대각선 → 오차 선 → 강조 → 숫자
    const t0 = ctx.enter(gAx, { kind: 'fade', delay: 40, duration: 300 });
    const t1 = ctx.enter(Array.from(gDot.childNodes), { kind: 'fade', delay: t0 * 0.6, stagger: Math.min(6, 300 / n), duration: 240 });
    const t2 = ctx.enter([band, diag], { kind: 'fade', delay: t1 * 0.7, duration: 380 });
    ctx.enter([gRes, gZone], { kind: 'fade', delay: t2 * 0.8, duration: 320 });
    const t3 = ctx.enter(face, { kind: 'grow', axis: 'y', delay: t2 * 0.95, duration: 420 });
    ctx.enter(num && num.g, { kind: 'fade', delay: t3 * 0.92, duration: 320 });
  }
});
