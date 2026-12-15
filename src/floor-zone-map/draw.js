/* 건물·창고 구역 배치 칸: 평면 격자 단위 자리(x y w h)를 데이터로 받아 구역 칸을 깔고, 칸 사이 틈은 통로.
   값 크기 순으로 명도 단계(많을수록 진함), 가장 많은 구역은 강조 면으로 칠해 그 안에 이름과 값.
   평면 아래 변에 출입구 자리 표시(데이터 door). 킷 v1.2 */
VIZ.define({
  schema: { rows: { min: 2, max: 40, row: { label: 'text', value: 'num+', x: 'num', y: 'num', w: 'num+', h: 'num+' } } },
  fields: { door: 'any?', sub: 'text?' },
  draw(ctx, d) {
    const { W, H } = ctx;
    if (W < 80 || H < 80) return ctx.empty('그릴 자리가 너무 좁음');
    // 자리가 앞 구역과 겹치는 행은 뺌(같은 평면 칸에 두 구역을 그리지 않음)
    const rows = [];
    d.rows.forEach((r) => {
      if (!(r.w > 0 && r.h > 0)) return;
      if (rows.some((q) => r.x < q.x + q.w && q.x < r.x + r.w && r.y < q.y + q.h && q.y < r.y + r.h)) return;
      rows.push({ ...r, i: rows.length });
    });
    if (rows.length < 2) return ctx.empty('넓이가 있는 구역이 둘 이상 필요함');
    const fi = ctx.focus(rows);
    const unit = d.unit ? String(d.unit) : '';
    const ls = ctx.fs(16);
    const door = d.door && typeof d.door === 'object' && Number.isFinite(Number(d.door.x)) ? d.door : null;

    // 평면 범위 → 판. 아래쪽에 출입구 이름 자리. 가로·세로 배율은 1.5배 안에서만 다르게(평면이 너무 찌그러지지 않게)
    const ux0 = Math.min(...rows.map((r) => r.x)), ux1 = Math.max(...rows.map((r) => r.x + r.w));
    const uy0 = Math.min(...rows.map((r) => r.y)), uy1 = Math.max(...rows.map((r) => r.y + r.h));
    const doorH = door ? ls * 2.1 : 0;
    const wm = 7;                                             // 바깥 벽 자리
    const PH = H - doorH - wm;
    let sx = (W - wm * 2) / (ux1 - ux0), sy = (PH - wm) / (uy1 - uy0);
    if (sx > sy * 1.5) sx = sy * 1.5; else if (sy > sx * 1.5) sy = sx * 1.5;
    const PW = (ux1 - ux0) * sx, PHh = (uy1 - uy0) * sy;
    const ox = (W - PW) / 2, oy = wm + (PH - wm - PHh) / 2;
    const gap = ctx.clamp(Math.min(sx, sy) * 0.08, 3, 10);   // 통로 틈
    const rad = Math.min(8, gap * 0.9);
    const box = (r) => ({ x: ox + (r.x - ux0) * sx + gap / 2, y: oy + (r.y - uy0) * sy + gap / 2, w: r.w * sx - gap, h: r.h * sy - gap });

    // 명도 단계: 값 순위(강조 제외)로 5단계
    const order = rows.filter((r) => r.i !== rows[fi].i).sort((a, b) => b.value - a.value || a.i - b.i);
    const vmaxRest = Math.max(1, ...order.map((r) => r.value));
    const marks = [], late = [];
    order.forEach((r) => {
      // 값 비율로 단계(진할수록 많음). 순위가 아니라 양이라 몰림이 그대로 보임
      r.st = Math.min(4, Math.floor((1 - r.value / vmaxRest) * 5));
      const b = box(r);
      marks.push(ctx.el('rect', { class: ctx.step(r.st), x: b.x, y: b.y, width: Math.max(0, b.w), height: Math.max(0, b.h), rx: rad }));
    });
    order.forEach((r) => {
      const b = box(r);
      const li = ctx.labelIn(ctx.svg, { box: b, label: r.label, value: r.value, unit, digits: 0, step: r.st + 1, layout: 'stack', lines: 2, out: 'none' });
      if (li.at === 'in') { late.push(li.g); return; }
      li.g.remove();
      // 좁은 칸: 이름만 두 줄까지, 그것도 안 되면 값만
      const l2 = ctx.labelIn(ctx.svg, { box: b, label: r.label, step: r.st + 1, layout: 'stack', lines: 2, out: 'none' });
      if (l2.at === 'in') { late.push(l2.g); return; }
      l2.g.remove();
      const l3 = ctx.labelIn(ctx.svg, { box: b, value: r.value, unit, digits: 0, step: r.st + 1, out: 'none' });
      if (l3.at === 'in') late.push(l3.g); else l3.g.remove();
    });

    // 강조 구역
    const F = rows[fi], fb = box(F);
    const face = ctx.focusFill(ctx.svg, { x: fb.x, y: fb.y, w: fb.w, h: fb.h, r: rad }, { dir: 'y' });
    const base = { box: fb, value: F.value, unit, digits: 0, on: face, out: 'none', align: 'bl' };
    let num = ctx.numberIn(ctx.svg, { ...base, label: F.label, sub: d.sub });
    if (!num.g) num = ctx.numberIn(ctx.svg, { ...base, min: ctx.fs(22) });

    // 바깥 벽: 평면 둘레 한 줄, 출입구 자리만 끊김. 출입구 아래 ▲ + 이름
    const extra = [];
    const L = ox - wm * 0.6, R = ox + PW + wm * 0.6, T = oy - wm * 0.6, B = oy + PHh + wm * 0.6;
    const dxw = door ? ox + (Number(door.x) - ux0) * sx : NaN;
    const hasDoor = door && dxw > ox && dxw < ox + PW;
    const half = Math.min(sx * 0.45, ls * 2.4);
    const wall = ctx.el('path', { class: 'viz-outline', d: hasDoor
      ? `M${dxw - half},${B} H${L} V${T} H${R} V${B} H${dxw + half}`
      : `M${L},${T} H${R} V${B} H${L} Z` });
    wall.style.strokeWidth = '3px'; wall.style.strokeLinejoin = 'round';
    extra.push(wall);
    if (door) {
      const dx = dxw;
      if (hasDoor) {
        const yb = oy + PHh;
        const s = String(door.label === undefined ? '입구' : door.label);
        const t = ctx.text(ctx.svg, '▲ ' + s, { x: dx, y: yb + wm + doorH * 0.45, size: ls, cls: 'viz-label is-focus', anchor: 'middle', maxW: W * 0.4 });
        extra.push(t);
      }
    }

    ctx.enter(marks, { kind: 'fade', delay: 60, stagger: 20, duration: 300 });
    const t1 = ctx.enter(face, { kind: 'fade', delay: 320, duration: 360 });
    ctx.enter([num && num.g].filter(Boolean), { kind: 'fade', delay: t1 - 100, duration: 320, dy: 6 });
    ctx.enter([...late, ...extra], { kind: 'fade', delay: 380, duration: 320 });
  }
});
