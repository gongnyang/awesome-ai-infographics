/* 버블: 가로 x값, 세로 y값, 원 크기로 셋째 값. 크기가 가장 큰 원 가운데 자리가 튀는 하나를 강조 면 원으로 칠해 그 안에 이름과 크기 값,
   나머지 원은 크기 순서로 명도 단계, 이름·값은 원 안(들어가면) 또는 원 옆 빈 자리에 겹치지 않게. 바탕 격자 없음, 0 기준 축만. 킷 v1.2 */
VIZ.define({
  schema: { rows: { min: 1, max: 20, row: { label: 'text', x: 'num', y: 'num', size: 'num+' } } },
  fields: { xName: 'text?', yName: 'text?', xUnit: 'text?', yUnit: 'text?', sub: 'text?' },
  draw(ctx, d) {
    const { W, H } = ctx;
    if (W < 60 || H < 60) return ctx.empty('그릴 자리가 너무 좁음');
    const rows = d.rows.map((r, i) => ({ ...r, i }));
    const fi = ctx.focus(rows, undefined, { by: 'size' });
    const ts = ctx.fs(14), ls = ctx.fs(15);
    const xu = d.xUnit === undefined ? '' : d.xUnit, yu = d.yUnit === undefined ? '' : d.yUnit;

    // 눈금과 축 자리
    const xe = ctx.extent(rows.map((r) => r.x), { zero: true }), ye = ctx.extent(rows.map((r) => r.y), { zero: true });
    const xt = ctx.ticks(xe[0], xe[1], ctx.narrow ? 4 : 6), yt = ctx.ticks(ye[0], ye[1], ctx.narrow ? 3 : 5);
    const tickTxt = (v, u) => `${ctx.fmt(v, { unit: false, digits: 1 })}${u}`;
    const gL = Math.max(...yt.values.map((v) => ctx.measure(tickTxt(v, yu), { size: ts, cls: 'viz-tick' }))) + ts * 0.8;
    const gB = ts * 2;
    const X0 = gL, X1 = W, Y0 = 0, Y1 = H - gB;
    if (X1 - X0 < 40 || Y1 - Y0 < 40) return ctx.empty('그릴 자리가 너무 좁음');

    // 원 크기: 가장 큰 원이 판 높이 약 45%(강조 원 안에 숫자가 들어가게). 넓이가 값에 비례, 아주 작은 값도 점으로 보임
    const smax = Math.max(0, ...rows.map((r) => r.size));
    const rMax = Math.min((Y1 - Y0) * 0.3, (X1 - X0) * 0.21);
    const rFloor = Math.max(3, rMax * 0.06);
    rows.forEach((r) => { r.r = smax > 0 ? Math.max(rFloor, rMax * Math.sqrt(r.size / smax)) : rFloor; });

    // 원이 판 밖으로 나가지 않게 축 범위를 안쪽으로 당김(몇 번 되풀이해 맞춤)
    let ax = [X0, X1], ay = [Y1, Y0];
    for (let k = 0; k < 4; k++) {
      const sx = ctx.linear([xt.lo, xt.hi], ax), sy = ctx.linear([yt.lo, yt.hi], ay);
      let l = 0, rr = 0, t = 0, b = 0;
      rows.forEach((r) => {
        l = Math.max(l, X0 - (sx(r.x) - r.r)); rr = Math.max(rr, sx(r.x) + r.r - X1);
        t = Math.max(t, Y0 - (sy(r.y) - r.r)); b = Math.max(b, sy(r.y) + r.r - Y1);
      });
      if (l + rr + t + b < 0.5) break;
      ax = [ax[0] + l, ax[1] - rr]; ay = [ay[0] - b, ay[1] + t];
      if (ax[1] - ax[0] < 20) ax = [X0 + (X1 - X0) * 0.3, X1 - (X1 - X0) * 0.3];
      if (ay[0] - ay[1] < 20) ay = [Y1 - (Y1 - Y0) * 0.3, Y0 + (Y1 - Y0) * 0.3];
    }
    const sx = ctx.linear([xt.lo, xt.hi], ax), sy = ctx.linear([yt.lo, yt.hi], ay);
    rows.forEach((r) => { r.cx = ctx.clamp(sx(r.x), X0, X1); r.cy = ctx.clamp(sy(r.y), Y0, Y1); });

    // 글자 자리 장부: 겹치면 그 글자는 뺌
    const placed = [];
    const hit = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
    const free = (bx) => bx.x >= 0 && bx.x + bx.w <= W && bx.y >= 0 && bx.y + bx.h <= H && !placed.some((p) => hit(p, bx));
    const inCircle = (bx, c, pad) => {
      const nx = ctx.clamp(c.cx, bx.x, bx.x + bx.w), ny = ctx.clamp(c.cy, bx.y, bx.y + bx.h);
      return (nx - c.cx) ** 2 + (ny - c.cy) ** 2 < (c.r + (pad || 0)) ** 2;
    };

    // 축: 0 자리(없으면 판 끝)에 가로·세로 축, 눈금 글자는 바깥 가장자리
    const axes = [];
    const zx = xt.lo <= 0 && xt.hi >= 0 ? sx(0) : X0, zy = yt.lo <= 0 && yt.hi >= 0 ? sy(0) : Y1;
    axes.push(ctx.el('line', { class: 'viz-axis', x1: X0, x2: X1, y1: zy, y2: zy }));
    axes.push(ctx.el('line', { class: 'viz-axis', x1: zx, x2: zx, y1: Y0, y2: Y1 }));
    const ticksG = ctx.el('g');
    xt.values.forEach((v) => {
      const x = sx(v);
      if (x < X0 - 1 || x > X1 + 1) return;
      const s = tickTxt(v, xu), w = ctx.measure(s, { size: ts, cls: 'viz-tick' });
      const bx = { x: ctx.clamp(x - w / 2, 0, W - w), y: H - gB / 2 - ts * 0.6, w, h: ts * 1.2 };
      if (!free(bx)) return;
      placed.push(bx);
      ctx.text(ticksG, s, { x: bx.x, y: H - gB / 2, size: ts, cls: 'viz-tick', anchor: 'start' });
    });
    yt.values.forEach((v) => {
      const y = sy(v);
      if (y < Y0 - 1 || y > Y1 + 1) return;
      const s = tickTxt(v, yu), w = ctx.measure(s, { size: ts, cls: 'viz-tick' });
      const bx = { x: gL - ts * 0.6 - w, y: ctx.clamp(y - ts * 0.6, 0, H - ts * 1.2), w, h: ts * 1.2 };
      if (!free(bx)) return;
      placed.push(bx);
      ctx.text(ticksG, s, { x: gL - ts * 0.6, y: bx.y + ts * 0.6, size: ts, cls: 'viz-tick', anchor: 'end' });
    });
    // 축 이름: 가로축 오른쪽 끝 위, 세로축 위쪽 끝 옆
    const axName = (s, x, y, anchor) => {
      if (!s) return;
      const t = ctx.clip(s, (X1 - X0) * 0.4, { size: ls, cls: 'viz-label is-focus' });
      const w = ctx.measure(t, { size: ls, cls: 'viz-label is-focus' });
      const bx = { x: anchor === 'end' ? x - w : x, y: y - ls * 0.65, w, h: ls * 1.3 };
      if (!t || !free(bx)) return;
      placed.push(bx);
      ctx.text(ticksG, t, { x, y, size: ls, cls: 'viz-label is-focus', anchor });
    };
    axName(d.xName ? `${d.xName} →` : '', X1, zy - ls * 0.9, 'end');
    axName(d.yName ? `↑ ${d.yName}` : '', zx + ls * 0.5, Y0 + ls * 0.7, 'start');

    // 원: 큰 원부터 그려 작은 원이 위에 오게. 강조 원은 맨 위
    const order = rows.filter((r) => r.i !== fi).sort((a, b) => b.size - a.size || a.i - b.i);
    const nRest = order.length;
    const marks = [];
    order.forEach((r, k) => {
      r.st = Math.min(4, Math.floor(k * 5 / Math.max(1, nRest)));
      const c = ctx.el('circle', { class: ctx.step(r.st), cx: r.cx, cy: r.cy, r: r.r, opacity: 0.92 });
      ctx.el('title', null, c).textContent = `${r.label} ${ctx.fmt(r.size)}`;
      marks.push(c);
    });

    // 강조 원과 숫자: 안쪽 사각(이름 + 값 + 딸린 글) → 가로로 넓은 띠(값만) → 작은 숫자
    let face = null, num = null;
    const F = fi >= 0 ? rows[fi] : null;
    if (F) {
      const R = F.r;
      face = ctx.focusFill(ctx.svg, { d: `M${F.cx - R},${F.cy}a${R},${R} 0 1,0 ${R * 2},0a${R},${R} 0 1,0 ${-R * 2},0Z` }, { dir: 'y' });
      const sub = d.sub !== undefined ? d.sub : `${d.xName || 'x'} ${tickTxt(F.x, xu)} · ${d.yName || 'y'} ${tickTxt(F.y, yu)}`;
      const sq = { x: F.cx - R * 0.8, y: F.cy - R * 0.62, w: R * 1.6, h: R * 1.24 };
      const band = { x: F.cx - R * 0.9, y: F.cy - R * 0.44, w: R * 1.8, h: R * 0.88 };
      const base = { value: F.size, unit: d.unit || '', digits: 0, on: face, out: 'none', align: 'bl' };
      const tries = [{ box: sq, label: F.label, sub }, { box: band, ...base, align: 'split', label: F.label }, { box: band }, { box: band, min: ctx.fs(20) }];
      for (const t of tries) {
        num = ctx.numberIn(ctx.svg, { ...base, ...t });
        if (num.g) break;
      }
      if (!num.g) num = null;
      placed.push({ x: F.cx - R, y: F.cy - R, w: R * 2, h: R * 2 });
    }

    // 나머지 이름·값: 원 안 → 원 옆(오른쪽, 왼쪽, 위, 아래). 강조 원과 다른 글자를 피함
    const late = [];
    order.slice().sort((a, b) => b.r - a.r).forEach((r) => {
      const val = ctx.fmt(r.size, { digits: 0 });
      const ib = { x: r.cx - r.r * 0.78, y: r.cy - r.r * 0.55, w: r.r * 1.56, h: r.r * 1.1 };
      if (free(ib)) {
        const li = ctx.labelIn(ctx.svg, { box: ib, label: r.label, value: r.size, unit: d.unit || '', digits: 0, step: r.st + 1, layout: 'stack', out: 'none' });
        if (li.inside) { placed.push(ib); late.push(li.g); return; }
        li.g.remove();
      }
      const name = ctx.clip(r.label, Math.min(W * 0.28, 220), { size: ls, cls: 'viz-label' });
      if (!name) return;
      const nw = ctx.measure(name, { size: ls, cls: 'viz-label' }), vw = ctx.measure(val, { size: ls, cls: 'viz-value' });
      const tw = nw + ls * 0.4 + vw, th = ls * 1.3, g6 = ls * 0.45;
      const spots = [
        { x: r.cx + r.r + g6, y: r.cy - th / 2 },
        { x: r.cx - r.r - g6 - tw, y: r.cy - th / 2 },
        { x: r.cx - tw / 2, y: r.cy - r.r - g6 - th },
        { x: r.cx - tw / 2, y: r.cy + r.r + g6 }
      ];
      const others = rows.filter((o) => o !== r);
      const pick = spots.map((s) => ({ ...s, w: tw, h: th })).find((bx) => free(bx) && !others.some((o) => inCircle(bx, o, 2)))
        || spots.map((s) => ({ ...s, w: tw, h: th })).find((bx) => free(bx) && !(F && inCircle(bx, F, 4)));
      if (!pick) return;
      placed.push(pick);
      const g = ctx.el('g');
      ctx.text(g, name, { x: pick.x, y: pick.y + th / 2, size: ls, cls: 'viz-label', keep: false });
      ctx.text(g, val, { x: pick.x + nw + ls * 0.4, y: pick.y + th / 2, size: ls, cls: 'viz-value', keep: false });
      late.push(g);
    });
    if (ctx.more.rows) {
      const s = ctx.moreText('rows'), w = ctx.measure(s, { size: ts, cls: 'viz-tick' });
      const bx = { x: W - w, y: Y0, w, h: ts * 1.3 };
      if (free(bx)) { placed.push(bx); late.push(ctx.text(ctx.svg, s, { x: W, y: Y0 + ts * 0.65, size: ts, cls: 'viz-tick', anchor: 'end' })); }
    }

    // 등장: 강조 원 → 숫자 → 나머지 원 → 글자
    const t0 = face ? ctx.enter(face, { kind: 'grow', axis: 'y', origin: 'center', delay: 100, duration: 650 }) : 0;
    ctx.enter(num && num.g, { kind: 'fade', delay: t0 - 150, duration: 450 });
    ctx.enter([...axes, ticksG], { kind: 'fade', delay: 0, duration: 400 });
    const t1 = ctx.enter(marks, { kind: 'fade', delay: 250, stagger: Math.min(70, 700 / Math.max(1, marks.length)), duration: 450 });
    ctx.enter(late, { kind: 'fade', delay: Math.max(t0, t1) - 200, duration: 400 });
  }
});
