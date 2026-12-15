/* 주차별 계획과 실적, 마지막 주차의 격차 */
VIZ.define({
  schema: { rows: { min: 1, max: 60, row: { label: 'text', value: 'num', plan: 'num' } } },
  fields: { gapText: 'text?', planText: 'text?', actualText: 'text?', yMin: 'num|text?' },
  textKeys: ['gapText'],
  draw(ctx, d) {
    const { W, H } = ctx;
    const all = d.rows;
    const fs = ctx.fs(16);
    const unit = d.unit || '';
    const vals = all.flatMap((r) => [r.value, r.plan]);
    let [lo, hi] = ctx.extent(vals, { zero: true });
    const last = all[all.length - 1], gap = last.value - last.plan;
    // 세로 범위 자르기: yMin 수 = 그 값부터, 'auto' = 끝 격차가 판 높이 약 12%가 되게 아래를 자름(0보다 위일 때만)
    let cut = null;
    if (typeof d.yMin === 'number' && isFinite(d.yMin) && d.yMin < Math.min(last.value, last.plan)) cut = d.yMin;
    else if (d.yMin === 'auto' && Math.abs(gap) > 0) {
      const want = hi - Math.abs(gap) / 0.12;
      if (want > Math.max(0, lo) && want < Math.min(last.value, last.plan)) cut = want;
    }
    if (cut !== null) lo = cut;
    // 자르면 앞쪽(두 선 모두 잘린 아래에 있는 주차)은 가로축에서도 뺌. 잘린 선 하나만 남겨 바닥에서 들어오게
    const i0 = cut === null ? 0 : all.findIndex((r) => Math.min(r.value, r.plan) >= cut);
    const rows = cut === null ? all : all.slice(Math.max(0, i0 - 1)), n = rows.length;
    const badgeW = Math.min(W * 0.32, Math.max(105, W * 0.19));
    const badgeH = Math.min(H * 0.23, badgeW * 0.42);
    const badgeX = W - badgeW - 2;
    const xE = badgeX - fs * 1.15;
    const top = fs * 1.2, base = H - fs * 2.1;
    const x = n === 1 ? () => xE : ctx.point(n, [fs, xE]);
    const y = ctx.linear([lo, hi + (hi - lo) * 0.1], [base, top]);
    let clipRef = null;
    if (cut !== null) {
      const defs = ctx.el('defs'), cp = ctx.el('clipPath', { id: 'lavp-cut' }, defs);
      ctx.el('rect', { x: -10, y: -10, width: W + 20, height: base + 10 }, cp);
      clipRef = 'url(#lavp-cut)';
    }

    const planY = y(last.plan), actualY = y(last.value);
    const mid = (planY + actualY) / 2;
    const pts = (key) => rows.map((row, i) => `${x(i)},${y(row[key])}`).join(' ');
    const linePlan = ctx.el('polyline', { class: 'viz-pipe r3 is-dash', points: pts('plan'), 'clip-path': clipRef });
    const lineAct = ctx.el('polyline', { class: 'viz-pipe r1', points: pts('value'), 'clip-path': clipRef });
    linePlan.style.strokeWidth = 2;
    lineAct.style.strokeWidth = 2.5;
    const late0 = [];
    late0.push(ctx.el('line', { class: 'viz-hair', x1: xE, x2: xE, y1: planY, y2: actualY }));
    const box = { x: badgeX, y: ctx.clamp(mid - badgeH / 2, 0, H - badgeH), w: badgeW, h: badgeH };
    const face = ctx.focusFill(ctx.svg, {
      stem: { x: xE, y: mid - 1.5, w: badgeX - xE, h: 3 },
      plinth: box, side: 'right', cap: 'square', r: 6, fillet: 4
    }, { dir: 'x' });
    const num = ctx.numberIn(ctx.svg, { box, value: gap, unit: unit === '%' ? '%p' : unit,
      digits: 1, sign: true, align: 'center', min: 1, on: face });
    const label = d.gapText || (gap < 0 ? '계획보다 모자란 진척' : gap > 0 ? '계획보다 앞선 진척' : '계획과 같은 진척');
    const labelY = box.y + badgeH + fs < H ? box.y + badgeH + fs * 0.8 : box.y - fs;
    late0.push(ctx.text(ctx.svg, label, { x: badgeX + badgeW, y: labelY, size: fs, anchor: 'end', cls: 'viz-tick', maxW: badgeW }));
    // 자른 축 표시: 바닥선 오른쪽 끝(실적 면 안)에 세로축 시작 값
    if (cut !== null) {
      const ct = ctx.text(ctx.svg, `세로축 ${ctx.fmt(cut, { unit, digits: Math.abs(cut) < 10 ? 1 : 0 })}부터`, { x: xE - fs * 0.4, y: base - fs * 0.75, size: ctx.fs(14), cls: 'viz-tick', anchor: 'end' });
      late0.push(ct);
    }
    const late = late0;
    late.push(ctx.el('circle', { class: 'viz-dot', cx: x(n - 1), cy: y(last.plan), r: 4.5 }));
    late.push(ctx.el('circle', { class: 'viz-dot', cx: x(n - 1), cy: y(last.value), r: 4.5 }));

    // 늦음 표시: 끝 실적 값에 계획선이 닿은 주차까지 가는 점선(실적 < 계획일 때만)
    if (gap < 0 && n >= 3) {
      let k = -1;
      for (let i = 0; i < n - 1; i++) if (rows[i].plan <= last.value && rows[i + 1].plan >= last.value) { k = i; break; }
      if (k >= 0) {
        const a = rows[k].plan, b = rows[k + 1].plan, t = b > a ? (last.value - a) / (b - a) : 0;
        const xa = x(k) + (x(k + 1) - x(k)) * t, ya = y(last.value), xb = x(n - 1);
        if (xb - xa > fs * 2) {
          late0.push(ctx.el('line', { class: 'viz-ref', x1: xa, x2: xb - 6, y1: ya, y2: ya }));
          late0.push(ctx.el('circle', { class: 'viz-dot', cx: xa, cy: ya, r: 3.5 }));
          const lab = `계획 ${t > 0.5 ? rows[k + 1].label : rows[k].label} 수준`;
          late0.push(ctx.text(ctx.svg, lab, { x: xa - 8, y: ya, size: ctx.fs(14), cls: 'viz-tick', anchor: 'end', maxW: Math.max(fs * 3, xa - fs) }));
        }
      }
    }
    // 선 견본과 마지막 수치를 같은 줄에 배치한다.
    const legend = [
      [linePlan, d.planText || '계획', last.plan],
      [lineAct, d.actualText || '실적', last.value]
    ];
    legend.forEach(([line, name, value], i) => {
      const cy = fs * (0.65 + i * 1.45);
      const sample = ctx.el('line', { class: line.getAttribute('class'), x1: 0, x2: fs * 1.5, y1: cy, y2: cy });
      sample.style.strokeWidth = line.style.strokeWidth;
      ctx.text(ctx.svg, name + ' ' + ctx.fmt(value, { digits: 1, unit }), { x: fs * 2, y: cy, size: fs, cls: 'viz-label', maxW: xE * 0.5 });
    });
    // 주차 눈금
    const tw = Math.max(...rows.map((q) => ctx.measure(q.label, { size: fs, cls: 'viz-label is-focus' }))) + fs;
    const every = n > 1 ? Math.max(1, Math.ceil(tw / Math.max(1, x(1) - x(0)))) : 1;
    rows.forEach((q, i) => {
      if ((n - 1 - i) % every) return;  // 끝 주차는 늘 보임
      ctx.text(ctx.svg, q.label, { x: x(i), y: H - fs * 0.75, size: fs, cls: i === n - 1 ? 'viz-label' : 'viz-tick', anchor: i === 0 && n > 1 ? 'start' : 'middle', maxW: Math.max(fs * 2, tw * every - fs * 0.5) });

    });

    const end = ctx.enter([linePlan, lineAct], { kind: 'fade', duration: 600 });
    ctx.enter([face, num.g, ...late], { kind: 'fade', delay: end, duration: 400 });
  }
});
