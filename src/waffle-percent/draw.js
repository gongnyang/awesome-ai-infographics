/* 점 묶음(와플): 점 하나 = 한 사람. 묶음마다 이름표를 그 묶음 점 바로 위에 붙이고,
   강조 묶음은 점 자체를 강조 칠로 칠한 뒤 바로 아래 이어 붙은 숫자 받침에 실제 수. 킷 v1.4(12-15: 묶음을 덮는 큰 판을 걷어 냄) */
VIZ.define({
  schema: { rows: { min: 1, max: 5, row: { label: 'text', value: 'num+' } } },
  fields: { per: 'num+?', sub: 'text?' },
  draw(ctx, d) {
    const { W, H } = ctx;
    const fs = ctx.fs(15);
    const fi0 = ctx.focus(d.rows);
    const rows = d.rows.map((r, i) => ({ ...r, f: i === fi0 })).filter((r) => r.value > 0);
    const total = rows.reduce((s, r) => s + r.value, 0);
    if (!total) return ctx.empty('합계가 0');
    const per = Math.max(d.per > 0 ? d.per : 1, Math.ceil(total / 1500));
    const order = rows.filter((r) => !r.f).concat(rows.filter((r) => r.f));
    const N = order.reduce((s, r) => s + Math.round(r.value / per), 0);
    const hasF = order.some((r) => r.f);
    // 세로: 이름표 줄 | 점 판 | (강조 묶음 아래) 숫자 받침
    const head = fs * 1.75;
    const ph = hasF ? ctx.clamp(H * 0.24, ctx.fs(36) * 1.7, fs * 7) : 0, pg = hasF ? Math.max(3, fs * 0.25) : 0;
    const GH = H - head - ph - pg;
    let R = 1, cell = 0;
    for (let r = 1; r <= 60; r++) { const c = Math.min(W / Math.max(1, Math.ceil(N / r)), GH / r); if (c > cell) { cell = c; R = r; } }
    const C = Math.ceil(N / R), x0 = (W - C * cell) / 2;
    const used = head + R * cell + pg + ph, y0 = head + Math.max(0, (H - used) / 2);
    const cx = (k) => x0 + Math.floor(k / R) * cell + cell / 2, cy = (k) => y0 + (k % R) * cell + cell / 2;
    const rr = cell * 0.32;
    let k = 0, rank = 0;
    const late = [], dots = [];
    order.forEach((r) => {
      const m = Math.round(r.value / per), k0 = k, k1 = k + m - 1;
      k += m;
      if (!m) return;
      const c0 = Math.floor(k0 / R), c1 = Math.floor(k1 / R);
      // 이름은 첫 행에서 이 묶음이 실제로 차지하는 열 가운데에 놓음.
      const firstTop = k0 % R && c0 < c1 ? c0 + 1 : c0;
      const left = x0 + firstTop * cell, right = x0 + (c1 + 1) * cell;
      const label = r.f ? r.label : `${r.label} ${ctx.fmt(r.value, { digits: 0 })}`;
      const top = c0 === c1 ? cy(k0) - rr : y0 + cell / 2 - rr;
      late.push(ctx.text(ctx.svg, label, { x: (left + right) / 2, y: Math.min(y0, top) - fs * 0.55,
        anchor: 'middle', size: fs, cls: r.f ? 'viz-label is-focus' : 'viz-label', maxW: right - left }));
      if (r.f) {
        // 점 + 받침을 한 경로로: 강조 칠이 이 묶음에만
        let dd = '';
        for (let q = k0; q <= k1; q++) dd += `M${cx(q) - rr},${cy(q)}a${rr},${rr} 0 1,0 ${rr * 2},0a${rr},${rr} 0 1,0 ${-rr * 2},0Z`;
        const bw = Math.min(W, Math.max(right - left, fs * 9));
        const bx = ctx.clamp((left + right - bw) / 2, 0, W - bw);
        const by = y0 + R * cell + pg, rad = Math.min(parseFloat(ctx.css('--mark-radius')) * 2 || 0, ph / 4);
        dd += `M${bx + rad},${by}H${bx + bw - rad}Q${bx + bw},${by} ${bx + bw},${by + rad}V${by + ph - rad}Q${bx + bw},${by + ph} ${bx + bw - rad},${by + ph}H${bx + rad}Q${bx},${by + ph} ${bx},${by + ph - rad}V${by + rad}Q${bx},${by} ${bx + rad},${by}Z`;
        const face = ctx.focusFill(ctx.svg, { d: dd }, { dir: 'x' });
        dots.push(face);
        const box = { x: bx, y: by, w: bw, h: ph };
        let res = ctx.numberIn(ctx.svg, { box, value: r.value, digits: 0, unit: d.unit || '', sub: d.sub, on: face, out: 'none' });
        if (!res.g) res = ctx.numberIn(ctx.svg, { box, value: r.value, digits: 0, unit: d.unit || '', on: face, out: 'none' });
        if (res.g) late.push(res.g);
      } else {
        const g = ctx.el('g');
        for (let q = k0; q <= k1; q++) ctx.el('circle', { class: 'viz-dot-off s' + Math.min(rank + 1, 3), cx: cx(q), cy: cy(q), r: rr }, g);
        dots.push(g);
        rank += 1;
      }
    });
    const t = ctx.enter(dots, { kind: 'fade', stagger: 120, duration: 400 });
    ctx.enter(late, { kind: 'fade', delay: t, duration: 450 });
  }
});
