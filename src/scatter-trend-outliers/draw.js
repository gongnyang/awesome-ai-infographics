/* 추세선과 벗어난 점: 점들에 최소제곱 직선 추세를 긋고, 추세에서 가장 멀리 벗어난 점(focus)의 '차이'를 면으로 세움.
   면은 윗변이 추세선을 따라가고 아랫변이 그 점 높이인 사다리꼴로, 점에서 빈 쪽으로 펼침. 그 면 안에 이름과 추세 대비 차이.
   두 번째로 벗어난 점(also, 기준을 넘을 때)은 옅은 면과 이름·차이. 나머지 점은 명도 단계 점. 킷 v1.2 */
VIZ.define({
  schema: { rows: { min: 3, max: 60, row: { label: 'text', x: 'num', y: 'num' } } },
  fields: { xLabel: 'text?', yLabel: 'text?', trendText: 'text?', diffText: 'text?', also: 'text?' },
  draw(ctx, d) {
    const { W, H } = ctx;
    const fs = ctx.fs(15);
    const unit = d.unit === undefined ? '' : d.unit;
    const pts = d.rows.filter((r) => isFinite(r.x) && isFinite(r.y));
    const n = pts.length;
    if (n < 3) { ctx.empty('점이 3개보다 적음'); return; }

    // 최소제곱 직선 추세와 잔차
    const mx = pts.reduce((s2, p) => s2 + p.x, 0) / n, my = pts.reduce((s2, p) => s2 + p.y, 0) / n;
    const sxx = pts.reduce((s2, p) => s2 + (p.x - mx) * (p.x - mx), 0);
    const slope = ctx.div(pts.reduce((s2, p) => s2 + (p.x - mx) * (p.y - my), 0), sxx);
    const icpt = my - slope * mx;
    const fit = (v) => icpt + slope * v;
    pts.forEach((p) => { p.res = p.y - fit(p.x); p.abs = Math.abs(p.res); });
    const fi = ctx.focus(pts, undefined, { by: 'abs', fallback: 'max' });
    const hasF = fi >= 0 && pts[fi].abs > 0;
    let ai = -1;
    if (hasF) {
      if (d.also !== undefined) ai = pts.findIndex((p, i) => i !== fi && p.label === d.also);
      if (ai < 0) {
        pts.forEach((p, i) => { if (i !== fi && (ai < 0 || p.abs > pts[ai].abs)) ai = i; });
        const rest = pts.filter((_, i) => i !== fi && i !== ai);
        const rms = Math.sqrt(ctx.div(rest.reduce((s2, p) => s2 + p.res * p.res, 0), rest.length));
        if (ai >= 0 && !(pts[ai].abs >= Math.max(rms * 2.5, pts[fi].abs * 0.35))) ai = -1;
      }
    }

    // 범위와 판 나눔: 왼쪽 세로 눈금 열, 위 세로 축 이름 줄, 아래 가로 눈금 줄
    const tx = ctx.ticks(...ctx.extent(pts.map((p) => p.x)), 5);
    const ty = ctx.ticks(...ctx.extent(pts.map((p) => p.y).concat(pts.map((p) => fit(p.x)))), 5);
    const fy = (v) => ctx.fmt(v, { unit, digits: 1 });
    const yLabW = Math.max(...ty.values.map((v) => ctx.measure(fy(v), { size: fs, cls: 'viz-tick' }))) + fs * 0.8;
    const headH = d.yLabel ? fs * 1.9 : fs * 0.6, tickH = fs * 2.1;
    const x0 = Math.min(yLabW, W * 0.22), x1 = W - fs * 0.6, y0 = H - tickH, y1 = headH;
    const X = ctx.linear([tx.lo, tx.hi], [x0, x1]);
    const Y = ctx.linear([ty.lo, ty.hi], [y0, y1]);
    const r = ctx.clamp(fs * 0.36, 5, 9);

    // 추세선(판 안으로 자름)
    const tA = Y(fit(tx.lo)), tB = Y(fit(tx.hi));
    const trend = ctx.el('line', { class: 'viz-line', x1: x0, y1: ctx.clamp(tA, y1, y0), x2: x1, y2: ctx.clamp(tB, y1, y0) });
    trend.style.strokeWidth = '2px';
    const late = [];

    // 차이 면: 점에서 dir 쪽으로 w만큼, 윗변(또는 아랫변)은 추세선
    const tp = (px) => Y(fit(X.invert(px)));
    const gapShape = (p, dir, w) => {
      const xa = X(p.x), xb = ctx.clamp(xa + dir * w, x0, x1), yp = Y(p.y);
      const ta = tp(xa), tb = tp(xb);
      const d2 = `M${xa} ${ta}L${xb} ${tb}L${xb} ${yp}L${xa} ${yp}Z`;
      const below = p.res < 0;
      const yT = below ? Math.max(ta, tb) : yp, yB = below ? yp : Math.min(ta, tb);
      const lx = Math.min(xa, xb);
      return { d: d2, box: { x: lx, y: yT, w: Math.abs(xb - xa), h: yB - yT }, xa, xb, yp };
    };
    const inShape = (sh, q) => { const qx = X(q.x), qy = Y(q.y); const lo = Math.min(sh.xa, sh.xb), hi = Math.max(sh.xa, sh.xb); if (qx < lo || qx > hi) return false; const t = tp(qx); return (qy - t) * (sh.yp - t) >= 0 && Math.abs(qy - t) <= Math.abs(sh.yp - t); };

    let face = null, num = null, fShape = null, soft = null, aShape = null;
    if (hasF) {
      const p = pts[fi];
      const label = p.label, sub = d.diffText || '추세 대비';
      let best = null;
      [1, -1].forEach((dir) => {
        [0.36, 0.3, 0.24, 0.18].forEach((k) => {
          const sh = gapShape(p, dir, (x1 - x0) * k);
          if (sh.box.w < fs * 3 || sh.box.h < fs * 2) return;
          const crowd = pts.filter((q, i) => i !== fi && inShape(sh, q)).length;
          [{ label, sub }, { label }].forEach((extra, tier) => {
            const res = ctx.numberIn(ctx.svg, { box: sh.box, value: p.res, digits: 1, unit, sign: true, out: 'none', align: dir > 0 ? (p.res < 0 ? 'bl' : 'tl') : (p.res < 0 ? 'br' : 'tr'), shrink: false, ...extra });
            if (!res.g) return;
            res.g.remove();
            const score = res.size * (tier === 0 ? 1.15 : 1) - crowd * fs * 0.6 - k * fs;
            if (!best || score > best.score) best = { score, sh, extra, dir };
          });
        });
      });
      if (best) {
        fShape = best.sh;
        face = ctx.focusFill(ctx.svg, { d: fShape.d }, { dir: 'y' });
        num = ctx.numberIn(ctx.svg, { box: fShape.box, value: p.res, digits: 1, unit, sign: true, on: face, out: 'none', align: best.dir > 0 ? (p.res < 0 ? 'bl' : 'tl') : (p.res < 0 ? 'br' : 'tr'), shrink: true, ...best.extra });
      }
    }

    // 두 번째로 벗어난 점: 옅은 면 + 안에 이름·차이(안 들어가면 이름만 점 옆)
    if (ai >= 0) {
      const p = pts[ai];
      const vtxt = (p.res > 0 ? '+' : p.res < 0 ? '−' : '') + ctx.fmt(Math.abs(p.res), { unit, digits: 1 });
      let placed = false;
      for (const dir of [1, -1]) {
        for (const k of [0.16, 0.12]) {
          const sh = gapShape(p, dir, (x1 - x0) * k);
          if (fShape && !(sh.box.x + sh.box.w < Math.min(fShape.xa, fShape.xb) || sh.box.x > Math.max(fShape.xa, fShape.xb))) continue;
          const needW = Math.max(ctx.measure(p.label, { size: fs, cls: 'viz-label' }), ctx.measure(vtxt, { size: ctx.fs(fs * 1.2), cls: 'viz-value' })) + fs + r * 2;
          if (sh.box.w < needW || sh.box.h < fs * 3.1) continue;
          aShape = sh;
          soft = ctx.focusFill(ctx.svg, { d: sh.d }, { dir: 'y', soft: true });
          const al = p.res < 0 ? 'bl' : 'tl';
          const pad = fs * 0.5, tx2 = dir > 0 ? sh.box.x + pad + r : sh.box.x + sh.box.w - pad - r, an = dir > 0 ? 'start' : 'end';
          const yb = al === 'bl' ? sh.box.y + sh.box.h - pad : sh.box.y + pad + fs;
          late.push(ctx.text(ctx.svg, vtxt, { x: tx2, y: yb - fs * 0.1, size: ctx.fs(fs * 1.2), cls: `viz-value ${ctx.onClass(soft)}`, anchor: an, maxW: sh.box.w - pad * 2, keep: false }));
          late.push(ctx.text(ctx.svg, p.label, { x: tx2, y: yb - fs * 1.45, size: fs, cls: `viz-label ${ctx.onClass(soft)}`, anchor: an, maxW: sh.box.w - pad * 2, keep: false }));
          placed = true;
          break;
        }
        if (placed) break;
      }
      if (!placed) {
        const qx = X(p.x), qy = Y(p.y), right = qx < (x0 + x1) / 2;
        late.push(ctx.text(ctx.svg, p.label, { x: right ? qx + r * 2 : qx - r * 2, y: qy, size: fs, cls: 'viz-label', anchor: right ? 'start' : 'end', maxW: right ? x1 - qx - r * 2 : qx - r * 2 - x0, keep: false }));
      }
    }

    // 점: 강조 점은 면 모서리의 진한 고리, 숫자 덩어리 아래 점은 그리지 않음
    const blk = num && num.g && num.block;
    const inBlk = (qx, qy) => blk && qx > blk.x - r && qx < blk.x + blk.w + r && qy > blk.y - r && qy < blk.y + blk.h + r;
    const dots = [];
    pts.forEach((p, i) => {
      if (i === fi || i === ai) return;
      const qx = X(p.x), qy = Y(p.y);
      if (inBlk(qx, qy)) return;
      const onF = fShape && inShape(fShape, p);
      dots.push(ctx.el('circle', { class: onF ? 'viz-dot-on' : 'viz-dot-off s2', cx: qx, cy: qy, r }));
    });
    const keyDots = [];
    if (ai >= 0) keyDots.push(ctx.el('circle', { class: 'viz-dot-off s1', cx: X(pts[ai].x), cy: Y(pts[ai].y), r: r * 1.15 }));
    if (hasF) {
      const c = ctx.el('circle', { class: 'viz-line is-focus', cx: X(pts[fi].x), cy: Y(pts[fi].y), r: r * 1.3 });
      c.style.fill = 'var(--bg)';
      c.style.strokeWidth = '3px';
      keyDots.push(c);
    }

    // 추세 이름: 추세선 오른쪽 끝 위(면과 반대쪽)
    if (d.trendText !== '') {
      const tt = d.trendText || '추세';
      const tw = ctx.measure(tt, { size: fs, cls: 'viz-label' });
      const ex = x1 - fs * 0.2, ey = ctx.clamp(tB, y1, y0);
      const above = !(fShape && pts[fi].res > 0);
      const ly = above ? ey - fs * 0.9 : ey + fs * 0.9;
      const hitF = fShape && ex - tw < Math.max(fShape.xa, fShape.xb) && ly > fShape.box.y - fs && ly < fShape.box.y + fShape.box.h + fs;
      if (!hitF && ly > y1 - fs * 0.5 && ly < y0) late.push(ctx.text(ctx.svg, tt, { x: ex, y: ly, size: fs, cls: 'viz-label', anchor: 'end', keep: false }));
    }

    // 세로 눈금(왼쪽)과 세로 축 이름(위)
    ty.values.forEach((v) => { late.push(ctx.text(ctx.svg, fy(v), { x: x0 - fs * 0.6, y: Y(v), size: fs, cls: 'viz-tick', anchor: 'end', keep: false })); });
    if (d.yLabel) late.push(ctx.text(ctx.svg, d.yLabel, { x: 0, y: fs * 0.6, size: fs, cls: 'viz-label', maxW: W * 0.5, keep: false }));
    // 가로 눈금과 가로 축 이름(아래 줄 오른쪽 끝)
    const xl = d.xLabel || '';
    const xlw = xl ? Math.min(ctx.measure(xl, { size: fs, cls: 'viz-label' }), (x1 - x0) * 0.5) : 0;
    if (xl) late.push(ctx.text(ctx.svg, xl, { x: x1, y: y0 + tickH * 0.5, size: fs, cls: 'viz-label', anchor: 'end', maxW: (x1 - x0) * 0.5, keep: false }));
    let lastR = -1e9;
    tx.values.forEach((v) => {
      const s2 = ctx.fmt(v, { unit: false, digits: 1 });
      const w2 = ctx.measure(s2, { size: fs, cls: 'viz-tick' });
      const left = ctx.clamp(X(v) - w2 / 2, x0 - fs * 0.3, x1 - w2);
      if (left < lastR + fs * 0.8 || left + w2 > x1 - xlw - fs) return;
      lastR = left + w2;
      late.push(ctx.text(ctx.svg, s2, { x: left, y: y0 + tickH * 0.5, size: fs, cls: 'viz-tick', keep: false }));
    });

    // 등장: 점 → 추세선 → 차이 면 → 숫자 → 글자
    const dg = ctx.enter(dots, { kind: 'fade', delay: 60, stagger: Math.min(12, 300 / Math.max(1, dots.length)), duration: 300 });
    const tg = ctx.enter(trend, { kind: 'draw', delay: dg - 150, duration: 500 });
    ctx.enter(keyDots, { kind: 'fade', delay: tg - 200, duration: 300 });
    const fg = ctx.enter([soft, face].filter(Boolean), { kind: 'grow', axis: 'y', origin: 'center', delay: tg - 100, stagger: 80, duration: 450 });
    ctx.enter(num && num.g, { kind: 'fade', delay: fg - 150, dy: 8, duration: 380 });
    ctx.enter(late, { kind: 'fade', delay: tg - 200, duration: 350 });
  }
});
