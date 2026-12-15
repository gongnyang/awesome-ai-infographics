/* 산점도 + 가장자리 분포(joint plot): 가운데 산점도, 위·오른쪽에 가는 캡슐 막대 분포(정밀 표식).
   점은 흰 고리(구역 밖)와 남색 심(구역 안). 몰린 구역(zone, 없으면 점이 가장 많이 드는 사각)은 옅은 면 + 강조 테,
   그 왼쪽 위 모서리에 붙은 강조 깃 면 안에 든 수와 몫. 위·옆 분포에서 구역 범위 막대만 짙은 남색. 킷 v1.4 */
VIZ.define({
  schema: { points: { min: 1, max: 3000, row: { x: 'num', y: 'num' } } },
  fields: { zone: 'any?', xLabel: 'text?', yLabel: 'text?', focusLabel: 'text?', sub: 'text?', bins: 'num+?' },
  draw(ctx, d) {
    const { W, H, narrow } = ctx;
    if (W < 160 || H < 120) return ctx.empty('그릴 자리가 너무 좁음');
    const fs = ctx.fs(15);
    const pts = d.points.filter((p) => Number.isFinite(p.x) && Number.isFinite(p.y) && Math.abs(p.x) < 1e8 && Math.abs(p.y) < 1e8);
    if (pts.length < 2) return ctx.empty('점이 2개보다 적음');

    // 눈금
    // 범위는 값 끝에서 조금 띄운 자리까지(눈금 끝까지 늘리지 않아 산점도가 판을 채움)
    const ex = ctx.extent(pts.map((p) => p.x)), ey = ctx.extent(pts.map((p) => p.y));
    const dX = [ex[0] - (ex[1] - ex[0]) * 0.04, ex[1] + (ex[1] - ex[0]) * 0.04], dY = [ey[0] - (ey[1] - ey[0]) * 0.05, ey[1] + (ey[1] - ey[0]) * 0.05];
    const inside = (t, dm) => ({ ...t, values: t.values.filter((v) => v >= dm[0] && v <= dm[1]) });
    const tx = inside(ctx.ticks(dX[0], dX[1], narrow ? 6 : 8), dX), ty = inside(ctx.ticks(dY[0], dY[1], narrow ? 3 : 5), dY);
    tx.lo = dX[0]; tx.hi = dX[1]; ty.lo = dY[0]; ty.hi = dY[1];
    const tickTxt = (v, t) => ctx.fmt(v, { unit: false, digits: t.step < 1 ? 1 : 0 });
    const yTickW = Math.max(...ty.values.map((v) => ctx.measure(tickTxt(v, ty), { size: fs, cls: 'viz-tick' })));

    // 판 나눔: 위 분포 띠, 오른쪽 분포 띠, 가운데 산점도
    const gap = ctx.clamp(Math.min(W, H) * 0.025, 6, 16);
    const mh = ctx.clamp(H * 0.2, fs * 2.4, 130), mw = ctx.clamp(W * 0.13, fs * 2.6, 150);
    const L = yTickW + fs * 0.7, R = W - mw - gap, T = mh + gap, B = H - fs * 2.1;
    if (R - L < 80 || B - T < 60) return ctx.empty('그릴 자리가 너무 좁음');
    const X = ctx.linear([tx.lo, tx.hi], [L, R]), Y = ctx.linear([ty.lo, ty.hi], [B, T]);

    // 몰린 구역: zone {x:[a,b], y:[c,d]}. 없거나 틀리면 가로·세로 폭의 30% 사각 가운데 점이 가장 많이 드는 자리
    const okRange = (r) => Array.isArray(r) && r.length === 2 && r.every((v) => Number.isFinite(Number(v))) && Number(r[0]) !== Number(r[1]);
    let zx, zy;
    if (d.zone && okRange(d.zone.x) && okRange(d.zone.y)) {
      zx = d.zone.x.map(Number).sort((a, b) => a - b); zy = d.zone.y.map(Number).sort((a, b) => a - b);
    } else {
      const wx = (tx.hi - tx.lo) * 0.3, wy = (ty.hi - ty.lo) * 0.3;
      let best = -1;
      for (let i = 0; i <= 14; i++) for (let j = 0; j <= 14; j++) {
        const ax = tx.lo + (tx.hi - tx.lo - wx) * i / 14, ay = ty.lo + (ty.hi - ty.lo - wy) * j / 14;
        const n = pts.reduce((s, p) => s + (p.x >= ax && p.x <= ax + wx && p.y >= ay && p.y <= ay + wy ? 1 : 0), 0);
        if (n > best) { best = n; zx = [ax, ax + wx]; zy = [ay, ay + wy]; }
      }
    }
    const inZ = (p) => p.x >= zx[0] && p.x <= zx[1] && p.y >= zy[0] && p.y <= zy[1];
    const count = pts.reduce((s, p) => s + (inZ(p) ? 1 : 0), 0);

    // 점 지름: 점 수와 판 크기에 맞춤
    const dr = ctx.clamp(Math.sqrt((R - L) * (B - T) / pts.length) * 0.16, 2.2, 5);
    const pad = dr + 2;
    const zb = { x: ctx.clamp(X(zx[0]) - pad, L - pad, R), y: ctx.clamp(Y(zy[1]) - pad, T - pad, B) };
    zb.w = ctx.clamp(X(zx[1]) + pad, L, R + pad) - zb.x; zb.h = ctx.clamp(Y(zy[0]) + pad, T, B + pad) - zb.y;
    const rad = Math.max(parseFloat(ctx.css('--mark-radius')) || 0, 3);

    // 가장자리 분포: 같은 폭 구간 막대. 구간 가운데가 구역 범위 안이면 짙게
    const histo = (vals, n) => {
      // 값이 모두 정수면 구간 폭도 정수(1, 2 …)로 잡고 정수 가운데에 막대를 둠
      const lo = Math.min(...vals), hi = Math.max(...vals), span = hi - lo || 1;
      let step = ctx.niceStep(span, n), a0 = Math.floor(lo / step) * step;
      if (vals.every(Number.isInteger)) { step = Math.max(1, Math.ceil(span / n)); a0 = lo - step / 2; }
      const k = Math.max(1, Math.ceil((hi - a0) / step + 1e-9)), c = new Array(k).fill(0);
      vals.forEach((v) => { c[ctx.clamp(Math.floor((v - a0) / step), 0, k - 1)] += 1; });
      return { c, a0, step, mx: Math.max(1, ...c) };
    };
    const nbx = d.bins > 0 ? ctx.clamp(Math.round(d.bins), 4, 60) : ctx.clamp(Math.round((R - L) / 22), 8, 30);
    const nby = ctx.clamp(Math.round((B - T) / 22), 6, 24);
    const hx = histo(pts.map((p) => p.x), nbx), hy = histo(pts.map((p) => p.y), nby);
    const topG = ctx.el('g'), sideG = ctx.el('g');
    hx.c.forEach((n, k) => {
      if (!n) return;
      const a = hx.a0 + hx.step * k, mid = a + hx.step / 2, on = mid >= zx[0] && mid <= zx[1];
      const x0 = Math.max(L - dr, X(a)), x1 = Math.min(R + dr, X(a + hx.step)), bw = ctx.clamp((x1 - x0) * 0.42, 2, 12);
      const h = Math.max(bw, (mh - fs * 0.2) * n / hx.mx);
      const bar = ctx.el('rect', { x: (x0 + x1) / 2 - bw / 2, y: mh - h, width: bw, height: h, rx: bw / 2 }, topG);
      bar.style.fill = on ? 'var(--ink-ramp-1)' : 'var(--ink-ramp-4)';
    });
    hy.c.forEach((n, k) => {
      if (!n) return;
      const a = hy.a0 + hy.step * k, mid = a + hy.step / 2, on = mid >= zy[0] && mid <= zy[1];
      const y0 = Math.max(T - dr, Y(a + hy.step)), y1 = Math.min(B + dr, Y(a)), bh = ctx.clamp((y1 - y0) * 0.42, 2, 12);
      const w = Math.max(bh, (mw - fs * 0.2) * n / hy.mx);
      const bar = ctx.el('rect', { x: W - mw, y: (y0 + y1) / 2 - bh / 2, width: w, height: bh, rx: bh / 2 }, sideG);
      bar.style.fill = on ? 'var(--ink-ramp-1)' : 'var(--ink-ramp-4)';
    });

    // 구역 옅은 면 → 구역 밖 점(흰 고리) → 구역 안 점(남색 심) → 강조 테
    const zoneG = ctx.focusFill(ctx.svg, { x: zb.x, y: zb.y, w: zb.w, h: zb.h, r: rad + 2 }, { soft: true });
    const offG = ctx.el('g');
    const ring = ctx.clamp(dr * 0.32, 0.9, 1.4);
    pts.forEach((p) => { if (!inZ(p)) { const c = ctx.el('circle', { cx: X(p.x), cy: Y(p.y), r: dr }, offG); c.style.fill = 'var(--box-fill)'; c.style.stroke = 'var(--ink-ramp-3)'; c.style.strokeWidth = ring + 'px'; } });
    const onG = ctx.el('g'), onDots = [];
    pts.forEach((p) => { if (inZ(p)) { const c = ctx.el('circle', { cx: X(p.x), cy: Y(p.y), r: dr }, onG); c.style.fill = 'var(--ink-ramp-1)'; c.style.fillOpacity = '0.86'; onDots.push(c); } });
    const edge = ctx.el('rect', { class: 'viz-hair', x: zb.x, y: zb.y, width: zb.w, height: zb.h, rx: rad + 2 });
    edge.style.stroke = ctx.focusStroke({ x1: zb.x, y1: zb.y + zb.h, x2: zb.x + zb.w, y2: zb.y });
    edge.style.strokeWidth = '1.6px';

    // 강조 깃: 구역 왼쪽 위 모서리에 붙은 면. 숫자 덩어리 크기로 줄여 맞춤
    const share = `전체 ${ctx.fmt(pts.length, { format: 'integer', unit: d.unit || '' })} 가운데 ${ctx.fmt(count / pts.length * 100, { format: 'percent', digits: 0 })}`;
    const tabMax = { x: zb.x, y: zb.y, w: Math.max(zb.w * 0.72, Math.min(fs * 11, R - zb.x)), h: Math.max(zb.h * 0.7, Math.min(fs * 5.4, B - zb.y)) };
    const face = ctx.focusFill(ctx.svg, { x: tabMax.x, y: tabMax.y, w: tabMax.w, h: tabMax.h, r: rad + 2 }, { dir: 'y' });
    const num = ctx.numberIn(ctx.svg, { box: tabMax, value: count, unit: d.unit || '', digits: 0, label: d.focusLabel || '몰린 구역', sub: d.sub !== undefined ? d.sub : share, on: face, out: 'none', align: 'tl', min: ctx.fs(20), max: ctx.num(52) });
    if (num.g && num.block) {
      const qb = num.block, pd = fs * 0.75;
      const tw = Math.min(tabMax.w, qb.x + qb.w - zb.x + pd), th = Math.min(tabMax.h, qb.y + qb.h - zb.y + pd);
      face.querySelectorAll('rect').forEach((r0) => { r0.setAttribute('width', tw); r0.setAttribute('height', th); });
      const m2 = dr + 1;
      onDots.forEach((c) => { const cx = +c.getAttribute('cx'), cy = +c.getAttribute('cy'); if (cx < zb.x + tw + m2 && cy < zb.y + th + m2) c.style.display = 'none'; });
    }

    // 눈금 글자(선 없음)와 축 이름
    const late = [];
    const halo = (t) => { t.style.paintOrder = 'stroke'; t.style.stroke = 'var(--bg)'; t.style.strokeWidth = '4px'; t.style.strokeLinejoin = 'round'; return t; };
    const xl = d.xLabel ? String(d.xLabel) : '';
    const xlw = xl ? Math.min(ctx.measure(xl, { size: fs, cls: 'viz-label' }), (R - L) * 0.6) : 0;
    let lastR = -1e9;
    tx.values.forEach((v) => {
      const t = tickTxt(v, tx), w = ctx.measure(t, { size: fs, cls: 'viz-tick' }), left = ctx.clamp(X(v) - w / 2, 0, W - w);
      if (left < lastR + fs * 0.8 || (xl && left + w > R + mw - xlw - fs)) return;
      lastR = left + w;
      late.push(ctx.text(ctx.svg, t, { x: left, y: H - fs * 0.75, size: fs, cls: 'viz-tick', keep: false }));
    });
    if (xl) late.push(ctx.text(ctx.svg, xl, { x: W, y: H - fs * 0.75, size: fs, cls: 'viz-label', anchor: 'end', maxW: xlw + 1, keep: false }));
    ty.values.forEach((v) => late.push(ctx.text(ctx.svg, tickTxt(v, ty), { x: L - fs * 0.45, y: Y(v), size: fs, cls: 'viz-tick', anchor: 'end', keep: false })));
    if (d.yLabel) {
      // 세로 이름: 산점도 왼쪽 위 안쪽, 강조 면과 겹치면 오른쪽 위로
      const yl = String(d.yLabel), w = Math.min(ctx.measure(yl, { size: fs, cls: 'viz-label' }), (R - L) * 0.6);
      const hit = (a) => a.x < zb.x + zb.w && zb.x < a.x + a.w && a.y < zb.y + zb.h && zb.y < a.y + a.h;
      const cand = [{ x: L + fs * 0.3, y: T, w, h: fs * 1.3 }, { x: R - w, y: T, w, h: fs * 1.3 }].find((b) => !hit(b));
      if (cand) late.push(halo(ctx.text(ctx.svg, yl, { x: cand.x, y: cand.y + cand.h / 2, size: fs, cls: 'viz-label', maxW: w + 1, keep: false })));
    }

    // 등장: 점 → 가장자리 분포 → 강조 면 → 숫자 → 글자
    const t1 = ctx.enter(offG, { kind: 'fade', duration: 600 });
    ctx.enter(topG, { kind: 'grow', axis: 'y', delay: 150, duration: 520 });
    ctx.enter(sideG, { kind: 'grow', axis: 'x', delay: 250, duration: 520 });
    const t2 = ctx.enter([zoneG, onG, edge, face], { kind: 'fade', delay: t1 - 200, duration: 480 });
    ctx.enter(num.g, { kind: 'fade', delay: t2 - 150, dy: 8, duration: 380 });
    ctx.enter(late, { kind: 'fade', delay: 200, duration: 400 });
  }
});
