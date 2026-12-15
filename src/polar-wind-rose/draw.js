/* 풍향별 풍속 분포(쌓은 바람장미): 16방향 꽃잎을 안쪽부터 약풍·중풍·강풍 세 겹으로 쌓음. 반지름은 전체 관측 중 비율(선형).
   비강조 꽃잎은 옅은 남색 톤 3단 + 1px 테, 비율 고리는 가는 점선 + 눈금 값. 가장 긴 방향의 꽃잎만 강조색으로 칠하고 겹 사이를 면 위 가는 선으로 나눔.
   꽃잎 끝에서 옆으로 뻗은 줄기와 숫자 받침이 한 몸인 강조 표식 안에 그 방향 비율. 킷 v1.4 */
VIZ.define({
  schema: { rows: { min: 16, max: 16, row: { label: 'text', bands: 'list' } } },
  fields: { bandNames: 'list?', label: 'text?' },
  draw(ctx, d) {
    const { W, H, svg } = ctx;
    if (W < 160 || H < 120) return ctx.empty('그릴 자리가 너무 좁음');
    if (d.rows.some((r) => r.bands.length !== 3 || !r.bands.every((v) => Number.isFinite(v) && v >= 0))) return ctx.empty('풍속 단계별 관측 횟수가 필요함');
    const totals = d.rows.map((r) => r.bands.reduce((s, v) => s + v, 0));
    const sum = totals.reduce((s, v) => s + v, 0), maxT = Math.max(...totals);
    if (!sum) return ctx.empty('관측 횟수가 없음');
    const fi = totals.indexOf(maxT);
    const share = (v) => (v / sum) * 100;
    const names = Array.isArray(d.bandNames) && d.bandNames.length === 3 ? d.bandNames : ['약풍', '중풍', '강풍'];
    const ts = ctx.fs(14), ls = ctx.fs(15);

    const wide = W >= 560;
    const lw = wide ? ctx.clamp(W * 0.17, 104, 170) : 0;
    const legH = wide ? 0 : ts * 2;
    const areaW = W - lw, areaH = H - legH;
    const radius = Math.max(40, Math.min(areaW * 0.36, areaH / 2 - ls * 1.5));
    const cx = areaW * 0.56, cy = areaH / 2 + 2;
    const tk = ctx.ticks(0, share(maxT), 4);
    const rMax = tk.hi;
    const rs = (p) => (radius * p) / rMax;
    const xy = (a, r) => [cx + Math.sin(a) * r, cy - Math.cos(a) * r];
    const half = (Math.PI / 16) * 0.82;
    const wedge = (i, r0, r1) => {
      const a0 = (i * Math.PI) / 8 - half, a1 = (i * Math.PI) / 8 + half;
      const p = (a, r) => xy(a, r).map((v) => v.toFixed(1)).join(',');
      return `M${p(a0, r0)}L${p(a0, r1)}A${r1},${r1} 0 0 1 ${p(a1, r1)}L${p(a1, r0)}` + (r0 > 0.5 ? `A${r0},${r0} 0 0 0 ${p(a0, r0)}` : '') + 'Z';
    };

    // 비율 고리 + 눈금 값(북북동 틈에)
    const grid = ctx.el('g');
    tk.values.filter((v) => v > 0).forEach((v) => {
      const c = ctx.el('circle', { class: 'viz-pipe r5', cx, cy, r: rs(v) }, grid);
      c.style.fill = 'none'; c.style.strokeWidth = '1px'; c.style.strokeDasharray = '2 4'; c.style.opacity = '.7';
    });
    for (let i = 0; i < 16; i += 4) {
      const [x2, y2] = xy((i * Math.PI) / 8, radius);
      const l = ctx.el('line', { class: 'viz-hair', x1: cx, y1: cy, x2, y2 }, grid);
      l.style.opacity = '.6';
    }

    // 꽃잎: 비강조는 옅은 톤 3단 + 1px 테
    const tones = [[4, 0.22], [3, 0.42], [2, 0.68]];
    const petals = ctx.el('g');
    d.rows.forEach((row, i) => {
      if (i === fi) return;
      let acc = 0;
      row.bands.forEach((v, k) => {
        if (!v) return;
        const r0 = rs(share(acc)), r1 = rs(share(acc + v));
        const p = ctx.el('path', { d: wedge(i, r0, r1) }, petals);
        p.style.fill = `var(--ink-ramp-${tones[k][0]})`; p.style.fillOpacity = tones[k][1];
        p.style.stroke = 'var(--hair)'; p.style.strokeWidth = '1px';
        acc += v;
      });
    });

    // 방위 이름: 북·동·남·서 바깥
    const lab = ctx.el('g');
    [['북', 0], ['동', 4], ['남', 8], ['서', 12]].forEach(([s, i]) => {
      const [x, y] = xy((i * Math.PI) / 8, radius + ls * 0.95);
      ctx.text(lab, s, { x, y: y + ls * 0.35, size: ls, cls: 'viz-label', anchor: 'middle' });
    });
    // 눈금 값: 꽃잎이 가장 짧은 쪽 틈(동남동 부근) 고리 위
    const gapI = totals.reduce((b, t, i) => (i !== fi && t < totals[b] ? i : b), (fi + 8) % 16);
    const ga = ((gapI + 0.5) * Math.PI) / 8;
    tk.values.filter((v) => v > 0 && rs(v) > rs(share(totals[gapI])) + ts).forEach((v) => {
      const [x, y] = xy(ga, rs(v));
      ctx.text(lab, `${ctx.fmt(v, { unit: false, digits: 0 })}%`, { x, y: y + ts * 0.35, size: ts, cls: 'viz-tick', anchor: 'middle' });
    });

    // 강조 꽃잎: 강조색 면 + 겹 사이 가는 면 위 선
    const focusG = ctx.el('g');
    const outerR = rs(share(maxT));
    ctx.focusFill(focusG, { d: wedge(fi, 0, outerR) }, { dir: 'y' });
    let acc = 0;
    d.rows[fi].bands.forEach((v, k) => {
      acc += v;
      if (k === 2 || !v) return;
      const r = rs(share(acc)), a0 = (fi * Math.PI) / 8 - half, a1 = (fi * Math.PI) / 8 + half;
      const [x0, y0] = xy(a0, r), [x1, y1] = xy(a1, r);
      ctx.el('path', { class: 'viz-on-line', d: `M${x0},${y0}A${r},${r} 0 0 1 ${x1},${y1}`, style: 'fill:none;stroke-width:1.5px' }, focusG);
    });

    // 숫자 받침: 꽃잎 끝에서 가로 줄기. 끝이 왼쪽이면 받침도 왼쪽
    const fa = (fi * Math.PI) / 8;
    const [tx, ty] = xy(fa, outerR * 0.96);
    const leftSide = Math.sin(fa) <= 0;
    const ph = ctx.clamp(H * 0.15, 50, 76), pw = ctx.clamp(W * 0.26, 132, 250);
    const sh = ctx.clamp(H * 0.022, 7, 11);
    const py = ctx.clamp(ty - ph / 2, 4, areaH - ph - 4);
    let face;
    if (leftSide) {
      const px = 4;
      const sx = px + pw - 1, sw = Math.max(8, tx - sx);
      face = ctx.focusFill(svg, { stem: { x: sx, y: ctx.clamp(ty - sh / 2, py + 8, py + ph - 8 - sh), w: sw, h: sh }, plinth: { x: px, y: py, w: pw, h: ph }, side: 'left', r: 14, fillet: 8 }, { dir: 'x' });
    } else {
      const px = areaW - pw - 4;
      const sw = Math.max(8, px + 1 - tx);
      face = ctx.focusFill(svg, { stem: { x: tx, y: ctx.clamp(ty - sh / 2, py + 8, py + ph - 8 - sh), w: sw, h: sh }, plinth: { x: px, y: py, w: pw, h: ph }, side: 'right', r: 14, fillet: 8 }, { dir: 'x' });
    }
    ctx.numberIn(svg, { box: face.vizPlinth, value: +share(maxT).toFixed(1), digits: 1, unit: '%', label: d.label || `${d.rows[fi].label}풍 비중`, on: face, align: 'split', out: 'none', min: ctx.fs(18), max: 64 });

    // 범례: 겹 이름
    const legend = ctx.el('g');
    const sw = ts * 0.95;
    const chip = (x, y, k) => {
      const r = ctx.el('rect', { x, y: y - sw / 2, width: sw, height: sw, rx: 3 }, legend);
      r.style.fill = `var(--ink-ramp-${tones[k][0]})`; r.style.fillOpacity = tones[k][1]; r.style.stroke = 'var(--hair)';
    };
    if (wide) {
      const lx = W - lw + 4;
      let y = cy - ts * 3.2;
      ctx.text(legend, '안쪽부터 풍속', { x: lx, y, size: ts, cls: 'viz-label' });
      names.forEach((s, k) => {
        y += ts * 1.75;
        chip(lx, y, k);
        ctx.text(legend, s, { x: lx + sw + 8, y, size: ts, cls: 'viz-tick' });
      });
      ctx.text(legend, '꽃잎 길이는', { x: lx, y: y + ts * 2.1, size: ts, cls: 'viz-tick' });
      ctx.text(legend, '전체 관측 중 비율', { x: lx, y: y + ts * 3.5, size: ts, cls: 'viz-tick', maxW: W - lx - 2 });
    } else {
      const y = H - legH / 2;
      let x = 4;
      names.forEach((s, k) => {
        chip(x, y, k);
        ctx.text(legend, s, { x: x + sw + 6, y, size: ts, cls: 'viz-tick' });
        x += sw + 14 + ctx.measure(s, { size: ts });
      });
    }

    ctx.enter(face, { kind: 'grow', duration: 480 });
    ctx.enter(focusG, { kind: 'fade', duration: 420 });
    ctx.enter(petals, { kind: 'fade', duration: 520 });
    ctx.enter(grid, { kind: 'fade', duration: 400 });
    ctx.enter(lab, { kind: 'fade', duration: 400 });
    ctx.enter(legend, { kind: 'fade', duration: 400 });
  },
});
