/* 회귀선과 신뢰 띠: 점(흰 고리)들에 최소제곱 회귀선(남색)을 긋고, 평균 반응의 95% 신뢰 띠를 옅은 남색 톤 + 가는 테로 깖(가운데가 좁고 끝으로 갈수록 넓어짐).
   회귀선을 빗변으로 하는 기울기 삼각형(가로 run, 세로 rise)에서 세로 다리만 강조 줄기로 칠하고, 직각 모서리 아래에 받침을 붙여 그 안에 기울기 값.
   가로 다리는 점선, 두 다리 옆에 run과 rise를 작게 적어 기울기 = rise ÷ run을 보임. 띠가 가장 넓은 끝에 띠 이름. 킷 v1.4 */
VIZ.define({
  schema: { rows: { min: 3, max: 200, row: { x: 'num', y: 'num' } } },
  fields: { xLabel: 'text?', yLabel: 'text?', xUnit: 'text?', slopeLabel: 'text?', perText: 'text?', bandText: 'text?', run: 'num?' },
  draw(ctx, d) {
    const { W, H } = ctx;
    const fs = ctx.fs(15);
    const unit = d.unit === undefined ? '' : String(d.unit);
    const xUnit = d.xUnit === undefined ? '' : String(d.xUnit);
    const pts = d.rows.filter((r) => isFinite(r.x) && isFinite(r.y));
    const n = pts.length;
    if (n < 3) { ctx.empty('점이 3개보다 적음'); return; }

    // 최소제곱 직선, 잔차 표준오차, 평균 반응의 95% 신뢰 띠
    const mx = pts.reduce((s, p) => s + p.x, 0) / n, my = pts.reduce((s, p) => s + p.y, 0) / n;
    const sxx = pts.reduce((s, p) => s + (p.x - mx) * (p.x - mx), 0);
    const b = ctx.div(pts.reduce((s, p) => s + (p.x - mx) * (p.y - my), 0), sxx), a = my - b * mx;
    const fit = (x) => a + b * x;
    const df = n - 2;
    const sres = Math.sqrt(ctx.div(pts.reduce((s, p) => s + (p.y - fit(p.x)) ** 2, 0), df));
    const z = 1.959964;
    const tq = z + (z ** 3 + z) / (4 * df) + (5 * z ** 5 + 16 * z ** 3 + 3 * z) / (96 * df * df) + (3 * z ** 7 + 19 * z ** 5 + 17 * z ** 3 - 15 * z) / (384 * df ** 3);
    const half = (x) => tq * sres * Math.sqrt(1 / n + ctx.div((x - mx) * (x - mx), sxx));
    const hasFit = sxx > 0 && isFinite(b);

    // 범위와 판 나눔
    const [xmin, xmax] = ctx.extent(pts.map((p) => p.x));
    const yVals = pts.map((p) => p.y);
    if (hasFit) [xmin, xmax].forEach((x) => { yVals.push(fit(x) + half(x), fit(x) - half(x)); });
    const tx = ctx.ticks(xmin, xmax, 5), ty = ctx.ticks(...ctx.extent(yVals), 5);
    const fy = (v) => ctx.fmt(v, { unit: false, digits: 1 });
    const yLabW = Math.max(...ty.values.map((v) => ctx.measure(fy(v), { size: fs, cls: 'viz-tick' }))) + fs * 0.8;
    const headH = d.yLabel ? fs * 1.9 : fs * 0.6, tickH = fs * 2.1;
    const x0 = Math.min(yLabW, W * 0.2), x1 = W - fs * 0.6, y0 = H - tickH, y1 = headH;
    const X = ctx.linear([tx.lo, tx.hi], [x0, x1]);
    const Y = ctx.linear([ty.lo, ty.hi], [y0, y1]);
    const r = ctx.clamp(fs * 0.34, 4, 8);
    const sv = (v, u) => (v > 0 ? '+' : v < 0 ? '−' : '') + ctx.fmt(Math.abs(v), { unit: u, digits: 1 });

    const back = [], late = [];
    const sw = ctx.clamp(fs * 0.75, 9, 16);
    const halo = (t) => { t.style.paintOrder = 'stroke'; t.style.stroke = 'var(--bg)'; t.style.strokeWidth = '4px'; t.style.strokeLinejoin = 'round'; return t; };
    let band = null, face = null, num = null, tri = null, line = null;
    const bandEdges = [], legs = [];
    if (hasFit) {
      // 신뢰 띠: 자료 범위 안에서 40조각. 옅은 남색 톤 + 위아래 가는 테
      const K = 40, up = [], lo = [];
      for (let k = 0; k <= K; k++) {
        const x = xmin + (xmax - xmin) * k / K;
        up.push(`${X(x)} ${Y(fit(x) + half(x))}`);
        lo.push(`${X(x)} ${Y(fit(x) - half(x))}`);
      }
      band = ctx.el('path', { d: `M${up.join('L')}L${lo.slice().reverse().join('L')}Z` });
      band.style.fill = 'var(--ink-ramp-5)';
      band.style.fillOpacity = '0.75';
      bandEdges.push(ctx.el('path', { class: 'viz-hair', d: `M${up.join('L')}` }), ctx.el('path', { class: 'viz-hair', d: `M${lo.join('L')}` }));

      // 기울기 삼각형(회귀선 아래쪽, 직각 모서리 C): 세로 다리 = 강조 줄기, C 아래에 숫자 받침이 붙음.
      // run과 자리를 바꿔 가며 받침 안 숫자가 가장 크고 받침에 덮이는 점이 적은 자리
      const label = d.slopeLabel === undefined ? '기울기' : d.slopeLabel;
      const sub = d.perText || undefined;
      const span = xmax - xmin;
      const step = ctx.niceStep(span, 10);
      const runs = isFinite(d.run) && d.run > 0 ? [d.run] : [0.45, 0.55, 0.65, 0.75].map((k) => Math.max(step, Math.round(span * k / step) * step));
      const m = 6;
      let best = null;
      // 낮은 판: 받침 높이 하한을 낮추고 자리 후보를 넓혀 다시(run은 data.run 고정이면 그대로)
      const tryAll = (phMin, cs) => runs.forEach((run) => {
        cs.forEach((c) => {
          const xa = mx - run * c, xb = xa + run;
          if (xa < tx.lo || xb > tx.hi) return;
          const ya = fit(xa), yb = fit(xb);
          const stemX = b >= 0 ? X(xb) : X(xa), farX = b >= 0 ? X(xa) : X(xb);
          const topY = Y(Math.max(ya, yb)), cY = Y(Math.min(ya, yb));
          const legW = Math.abs(stemX - farX), legH = cY - topY;
          if (legH < fs * 2.2 || legW < fs * 4) return;
          const ph = Math.min(y0 - cY - fs * 0.35, H * 0.3);
          if (ph < phMin) return;
          [0.6, 0.8, 1].forEach((k) => {
            const pw = ctx.clamp(legW * k, fs * 7, legW + sw / 2 + m);
            const px = b >= 0 ? stemX + sw / 2 + m - pw : stemX - sw / 2 - m;
            if (px < x0 + 2 || px + pw > x1) return;
            const plinth = { x: px, y: cY, w: pw, h: ph };
            const res = ctx.numberIn(ctx.svg, { box: plinth, value: b, unit, digits: 1, sign: true, out: 'none', align: 'center', label, sub, shrink: true });
            if (!res.g) return;
            res.g.remove();
            const inside = pts.filter((p) => { const qx = X(p.x), qy = Y(p.y); return qx > px && qx < px + pw && qy > cY && qy < cY + ph; }).length;
            const riseW = ctx.measure(sv(b * run, unit), { size: fs, cls: 'viz-label' }) + fs * 0.8;
            const riseOk = b >= 0 ? stemX + sw / 2 + riseW <= W : stemX - sw / 2 - riseW >= x0;
            const score = res.size * (1 - 0.25 * (res.dropped || []).length) - inside * fs * 0.6 - (riseOk ? 0 : fs * 3) - pw * ph / (W * H) * fs * 8;
            if (!best || score > best.score) best = { score, run, xa, xb, stemX, farX, topY, cY, plinth, riseOk };
          });
        });
      });
      tryAll(fs * 3, [0.5, 0.35, 0.2, 0.65]);
      if (!best) tryAll(fs * 2.2, [0.5, 0.35, 0.2, 0.65, 0.1, 0.8, 0, 0.9, 1]);
      if (best) {
        tri = best;
        face = ctx.focusFill(ctx.svg, { stem: { x: best.stemX - sw / 2, y: best.topY, w: sw, h: best.cY - best.topY }, plinth: best.plinth, side: 'bottom', r: 14, fillet: 10 }, { dir: 'y' });
        // 가로 다리(받침 밖 부분만 점선)
        const pe = b >= 0 ? best.plinth.x : best.plinth.x + best.plinth.w;
        if (Math.abs(pe - best.farX) > 4) {
          const lg = ctx.el('line', { class: 'viz-pipe r2 is-dash', x1: best.farX, y1: best.cY, x2: pe, y2: best.cY });
          lg.style.strokeWidth = '1.5px';
          legs.push(lg);
        }
      }
      // 회귀선(판 안으로 자름)
      let lxa = tx.lo, lxb = tx.hi;
      if (b !== 0) {
        const xl = (ty.lo - a) / b, xh = (ty.hi - a) / b;
        lxa = Math.max(lxa, Math.min(xl, xh)); lxb = Math.min(lxb, Math.max(xl, xh));
      }
      if (lxb > lxa) {
        line = ctx.el('line', { class: 'viz-pipe r1', x1: X(lxa), y1: Y(fit(lxa)), x2: X(lxb), y2: Y(fit(lxb)) });
        line.style.strokeWidth = '2.5px';
      }
      if (tri) num = ctx.numberIn(ctx.svg, { box: face.vizPlinth, value: b, unit, digits: 1, sign: true, on: face, out: 'none', align: 'center', label, sub, shrink: true });
    }

    // 점: 흰 고리(가는 남색 테). 받침 위는 면 위 점, 숫자 덩어리 아래는 그리지 않음
    const blk = num && num.g ? num.block : null;
    const pl = tri ? tri.plinth : null;
    const dots = [];
    pts.forEach((p) => {
      const qx = X(p.x), qy = Y(p.y);
      if (blk && qx > blk.x - r && qx < blk.x + blk.w + r && qy > blk.y - r && qy < blk.y + blk.h + r) return;
      if (pl && qx > pl.x && qx < pl.x + pl.w && qy > pl.y && qy < pl.y + pl.h) { dots.push(ctx.el('circle', { class: 'viz-on-dot', cx: qx, cy: qy, r: r * 0.8 })); return; }
      const c = ctx.el('circle', { cx: qx, cy: qy, r });
      c.style.fill = 'var(--box-fill)';
      c.style.stroke = 'var(--ink-ramp-2)';
      c.style.strokeWidth = '1.5px';
      dots.push(c);
    });

    // 다리 글자: rise는 줄기 바깥, run은 가로 다리 위(삼각형 안) 또는 받침 밖 다리 아래
    if (tri) {
      const rise = b * tri.run;
      const runTxt = sv(tri.run, xUnit).replace(/^\+/, ''), riseTxt = sv(rise, unit);
      const right = b >= 0;
      const vx = tri.stemX + (right ? sw / 2 + fs * 0.45 : -sw / 2 - fs * 0.45);
      const vy = (tri.topY + tri.cY) / 2;
      const vw = ctx.measure(riseTxt, { size: fs, cls: 'viz-label' });
      if (tri.riseOk && (right ? vx + vw <= W : vx - vw >= 0)) late.push(halo(ctx.text(ctx.svg, riseTxt, { x: vx, y: vy, size: fs, cls: 'viz-label is-focus', anchor: right ? 'start' : 'end', keep: false })));
      else {
        // 바깥 자리가 없으면 줄기 안쪽(삼각형 안) 세로 다리 옆에
        const ix = tri.stemX + (right ? -sw / 2 - fs * 0.45 : sw / 2 + fs * 0.45);
        const iy = Math.min(vy + fs * 0.6, tri.cY - fs * 0.9);
        late.push(halo(ctx.text(ctx.svg, riseTxt, { x: ix, y: iy, size: fs, cls: 'viz-label is-focus', anchor: right ? 'end' : 'start', keep: false })));
      }
      const tw = ctx.measure(runTxt, { size: fs, cls: 'viz-label' });
      const pe = right ? tri.plinth.x : tri.plinth.x + tri.plinth.w;
      const free = Math.abs(pe - tri.farX);
      let rx, ry, anc = 'middle';
      if (free >= tw + fs) { rx = (pe + tri.farX) / 2; ry = tri.cY + fs * 0.95; }
      else { rx = tri.stemX + (right ? -sw / 2 - fs * 0.5 : sw / 2 + fs * 0.5); ry = tri.cY - fs * 0.8; anc = right ? 'end' : 'start'; }
      late.push(halo(ctx.text(ctx.svg, runTxt, { x: rx, y: ry, size: fs, cls: 'viz-label is-focus', anchor: anc, keep: false })));
    }
    // 띠 이름: 띠가 가장 넓은 끝, 기울기를 따라 글자에서 멀어지는 가장자리 바깥. 삼각형과 겹치면 숨김
    if (hasFit && d.bandText !== '') {
      const bt = d.bandText || '95% 신뢰 띠';
      const atR = half(xmax) >= half(xmin);
      const xe = atR ? xmax : xmin;
      const below = atR ? b < 0 : b >= 0;   // 글자가 띠 가장자리에서 멀어지는 쪽
      const ey = below ? Y(fit(xe) - half(xe)) + fs * 0.95 : Y(fit(xe) + half(xe)) - fs * 0.95;
      const bw = ctx.measure(bt, { size: fs, cls: 'viz-label' });
      const ly = ctx.clamp(ey, y1 + fs * 0.4, y0 - fs * 0.7);
      const lx = atR ? Math.min(X(xe), x1) : Math.max(X(xe), x0 + fs * 0.3);
      const l0 = atR ? lx - bw : lx, l1 = l0 + bw;
      // 겹침: 받침, 줄기, 가로 다리와 그 글자 자리(다리 위아래 한 줄)만 봄
      const ov = (ax0, ax1, ay0, ay1) => l0 < ax1 && l1 > ax0 && ly + fs * 0.5 > ay0 && ly - fs * 0.5 < ay1;
      const hitT = tri && (ov(tri.plinth.x, tri.plinth.x + tri.plinth.w, tri.plinth.y - fs * 0.5, tri.plinth.y + tri.plinth.h + fs * 0.5)
        || ov(tri.stemX - fs, tri.stemX + fs, tri.topY - fs * 0.5, tri.cY)
        || ov(Math.min(tri.farX, tri.stemX), Math.max(tri.farX, tri.stemX), tri.cY - fs * 1.4, tri.cY + fs * 1.6));
      if (!hitT) late.push(ctx.text(ctx.svg, bt, { x: lx, y: ly, size: fs, cls: 'viz-label', anchor: atR ? 'end' : 'start', keep: false }));
    }

    // 눈금과 축 이름
    ty.values.forEach((v) => { late.push(ctx.text(ctx.svg, fy(v), { x: x0 - fs * 0.6, y: Y(v), size: fs, cls: 'viz-tick', anchor: 'end', keep: false })); });
    if (d.yLabel) late.push(ctx.text(ctx.svg, d.yLabel, { x: 0, y: fs * 0.6, size: fs, cls: 'viz-label', maxW: W * 0.5, keep: false }));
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
    const axis = ctx.el('path', { class: 'viz-axis', d: `M${x0} ${y1}V${y0}H${x1}` });
    axis.style.fill = 'none';
    back.push(axis);

    // 겹 순서: 축 → 띠 → 삼각형 → 점 → 회귀선 → 숫자·글자
    const svg = ctx.svg;
    [axis, band].concat(bandEdges, legs, [face], dots, [line, num && num.g]).concat(late).forEach((el) => { if (el) svg.appendChild(el); });

    // 등장: 점 → 띠 → 회귀선 → 삼각형 → 숫자 → 글자
    const td = ctx.enter(dots, { kind: 'fade', delay: 60, stagger: Math.min(8, 300 / Math.max(1, dots.length)), duration: 260 });
    const tb = ctx.enter([band].concat(bandEdges), { kind: 'fade', delay: td - 200, duration: 420 });
    const tl = ctx.enter(line, { kind: 'draw', delay: tb - 250, duration: 520 });
    const tf = ctx.enter(face, { kind: 'grow', axis: 'y', origin: 'center', delay: tl - 150, duration: 440 });
    ctx.enter(num && num.g, { kind: 'fade', delay: tf - 150, dy: 8, duration: 380 });
    ctx.enter(late.concat(back, legs), { kind: 'fade', delay: tl - 200, duration: 360 });
  }
});
