/* 쌓은 세로 막대, 합계 정렬: 범주를 합계 큰 순서로 세우고 결론 범주의 기둥만 넓게 벌림. 그 기둥 바닥의 강조 층을 강조 면으로 칠해
   그 안에 건수, 같은 원인 층은 다른 기둥에서도 바닥에 옅은 강조로 깔아 견주게 함. 원인 이름은 넓은 기둥 층 안(범례 없음),
   다른 기둥은 층 안에 값만, 합계는 기둥 끝. 킷 v1.2 */
VIZ.define({
  schema: { rows: { min: 1, max: 8, row: { label: 'text', values: 'list' } } },
  fields: { series: 'list?', focusSeries: 'text|num?', sub: 'text?' },
  draw(ctx, d) {
    const { W, H } = ctx;
    const num = (v) => { const x = typeof v === 'number' ? v : Number(v); return v !== null && v !== '' && isFinite(x) ? Math.max(0, x) : 0; };
    const k = Math.min(5, Math.max(1, ...d.rows.map((r) => r.values.length)));
    const series = Array.from({ length: k }, (_, i) => {
      const s = Array.isArray(d.series) ? d.series[i] : undefined;
      return typeof s === 'string' || typeof s === 'number' ? String(s) : `원인 ${i + 1}`;
    });
    let rows = d.rows.map((r) => {
      const v = series.map((_, i) => num(r.values[i]));
      return { label: r.label, v, value: v.reduce((a, b) => a + b, 0) };
    });
    if (d.sort !== 'none') rows = rows.slice().sort((a, b) => (d.sort === 'asc' ? a.value - b.value : b.value - a.value));
    const max = Math.max(d.max > 0 ? d.max : 0, ...rows.map((r) => r.value));
    if (!(max > 0)) return ctx.empty('합계가 모두 0');
    const fi = Math.max(0, ctx.focus(rows));
    const fr = rows[fi];
    // 강조 층: focusSeries(이름|번호), 없으면 강조 기둥에서 가장 큰 층
    let si = -1;
    if (typeof d.focusSeries === 'number' && d.focusSeries >= 0 && d.focusSeries < k) si = d.focusSeries;
    else if (d.focusSeries !== undefined) si = series.indexOf(String(d.focusSeries));
    if (si < 0) si = fr.v.indexOf(Math.max(...fr.v));
    // 쌓는 순서: 강조 원인을 바닥에, 나머지는 주어진 순서로 위에
    const order = [si, ...series.map((_, i) => i).filter((i) => i !== si)];
    const stepOf = (i) => order.indexOf(i) - 1;  // 강조 원인 뺀 순서 0..

    const n = rows.length;
    const fs = ctx.fs(16), tfs = ctx.fs(18);
    const nameBand = fs * 2.2, topBand = tfs * 1.9;
    const base = H - nameBand, Hb = Math.max(20, base - topBand);
    const yOf = (v) => base - v / max * Hb;
    // 가로: 강조 기둥 넓이 2.1, 나머지 1, 틈 0.42
    const wf = n > 1 ? 2.1 : 1, g = 0.42;
    const unit = W / (wf + (n - 1) + g * (n - 1));
    const colW = Math.min(unit, W * 0.3), focusW = Math.min(unit * wf, W * 0.55);
    const used = focusW + colW * (n - 1), gap = n > 1 ? Math.min((W - used) / (n - 1), colW * 0.9) : 0;
    let x = Math.max(0, (W - used - gap * (n - 1)) / 2);
    const rad = parseFloat(ctx.css('--mark-radius')) || 0;
    const seam = Math.max(1.5, Math.min(3, H * 0.004));
    const inSize = parseFloat(ctx.css('--in-label-size')) || 16;

    const marks = [], late = [];
    let face = null, numRes = null;
    rows.forEach((r, ri) => {
      const isF = ri === fi, w = isF ? focusW : colW;
      let acc = 0;
      order.forEach((i, oi) => {
        const v = r.v[i];
        if (!(v > 0)) return;
        const y1 = yOf(acc), y0 = yOf(acc + v);
        acc += v;
        const box = { x, y: y0 + (oi ? seam / 2 : 0), w, h: Math.max(0, y1 - y0 - (oi ? seam / 2 : 0) - (acc < r.value ? seam / 2 : 0)) };
        if (box.h <= 0.5) return;
        if (i === si && isF) {
          face = ctx.focusFill(ctx.svg, { ...box, r: rad * 2 }, { dir: 'y' });
          const share = ctx.div(v * 100, r.value);
          const sub = d.sub || `이 센터 지연의 ${ctx.fmt(share, { format: 'percent', digits: 0 })}`;
          numRes = ctx.numberIn(ctx.svg, { box, value: v, digits: 0, unit: d.unit || '', label: series[i], sub, on: face, out: 'none' });
          if (!numRes.g) numRes = ctx.numberIn(ctx.svg, { box, value: v, digits: 0, unit: d.unit || '', on: face, out: 'none', min: ctx.fs(20) });
          if (!numRes.g) late.push(ctx.text(ctx.svg, ctx.fmt(v, { digits: 0, unit: false }), { x: box.x + box.w / 2, y: box.y + box.h / 2, size: fs, cls: 'viz-in-value ' + ctx.onClass(face, box.x, box.y + box.h / 2), anchor: 'middle', keep: false }));
        } else if (i === si) {
          // 다른 기둥의 같은 원인: 옅은 강조 면, 값은 바탕 글자색
          const soft = ctx.focusFill(ctx.svg, { ...box, r: rad }, { dir: 'y', soft: true });
          marks.push(soft);
          const vs = ctx.fs(inSize * 1.15), s = ctx.fmt(v, { digits: 0, unit: false });
          if (box.h >= vs * 1.4 && ctx.measure(s, { size: vs, cls: 'viz-in-value' }) + 12 <= box.w) late.push(ctx.text(ctx.svg, s, { x: box.x + box.w / 2, y: box.y + box.h / 2, size: vs, cls: 'viz-in-value on-bg', anchor: 'middle', keep: false }));
        } else {
          const st = Math.min(stepOf(i), 4);
          marks.push(ctx.el('rect', { class: ctx.step(st), x: box.x, y: box.y, width: box.w, height: box.h, rx: rad }));
          // 넓은 기둥은 층 안에 원인 이름과 값(범례 대신), 나머지 기둥은 값만
          let li = null;
          if (isF) {
            li = ctx.labelIn(ctx.svg, { box, label: series[i], value: v, digits: 0, step: st + 1, lines: 2, layout: 'row', out: 'none' });
            if (!li.inside) { li.g.remove(); li = null; }
          }
          if (!li) {
            li = ctx.labelIn(ctx.svg, { box, value: v, digits: 0, step: st + 1, out: 'none' });
            if (!li.inside) {
              li.g.remove(); li = null;
              const vs = Math.max(ctx.fs(14), Math.min(ctx.fs(inSize * 1.15), box.h * 0.8)), s = ctx.fmt(v, { digits: 0, unit: false });
              if (box.h >= vs * 1.1 && ctx.measure(s, { size: vs, cls: 'viz-in-value' }) + 8 <= box.w) li = { g: ctx.text(ctx.svg, s, { x: box.x + box.w / 2, y: box.y + box.h / 2, size: vs, cls: 'viz-in-value on-s' + (st + 1), anchor: 'middle', keep: false }) };
            }
          }
          if (li) late.push(li.g);
        }
      });
      // 기둥 끝 합계, 아래 범주 이름
      const top = yOf(r.value);
      late.push(ctx.text(ctx.svg, ctx.fmt(r.value, { digits: 0 }), { x: x + w / 2, y: top - tfs * 0.85, size: tfs, cls: 'viz-value total' + (isF ? ' is-total-focus' : ''), anchor: 'middle', maxW: w + gap * 0.8 }));
      late.push(ctx.text(ctx.svg, r.label, { x: x + w / 2, y: base + nameBand * 0.5, size: fs, cls: 'viz-label' + (isF ? ' is-focus' : ''), anchor: 'middle', maxW: w + gap * 0.8 }));
      x += w + gap;
    });

    const t0 = face ? ctx.enter(face, { kind: 'grow', axis: 'y', delay: 120, duration: 620 }) : 0;
    ctx.enter(numRes && numRes.g, { kind: 'fade', delay: t0, duration: 450 });
    const t1 = ctx.enter(marks, { kind: 'grow', axis: 'y', delay: 260, stagger: Math.min(60, 900 / Math.max(1, marks.length)), duration: 480 });
    ctx.enter(late, { kind: 'fade', delay: Math.max(t0, t1), duration: 400 });
  }
});
