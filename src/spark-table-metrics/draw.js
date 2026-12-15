/* 행마다 같은 시간축을 쓰고 마지막 관측값을 오른쪽에 정렬한다. */
VIZ.define({
  schema: { rows: { min: 1, max: 10, row: { label: 'text', values: 'list', target: 'num?', better: 'text?', unit: 'text?', digits: 'num?' } } },
  fields: { span: 'text?', lastLabel: 'text?', headers: 'list?', digits: 'num?', digitsFixed: 'bool?' },
  draw(ctx, d) {
    const { W, H } = ctx;
    const ok = (v) => typeof v === 'number' && isFinite(v);
    const dig = (v) => (typeof v === 'number' && v >= 0 ? Math.min(3, Math.round(v)) : null);
    const rows = d.rows.map((r) => {
      const vals = r.values.filter(ok);
      const up = r.better !== 'down';
      const last = vals[vals.length - 1];
      const off = r.target !== undefined && vals.length > 0 && (up ? last < r.target : last > r.target);
      const own = dig(r.digits), all = dig(d.digits);
      return { label: r.label, vals, value: last, target: r.target, up, off,
        unit: typeof r.unit === 'string' ? r.unit : (d.unit || ''),
        digits: own !== null ? own : all !== null ? all : 1, fixed: !!d.digitsFixed && (own !== null || all !== null) };
    }).filter((r) => r.vals.length > 0);
    if (!rows.length) return ctx.empty('값이 없음');
    // 값 글: digitsFixed면 자릿수를 채워 씀(12.0%), 아니면 끝 0을 뺌(12%)
    const S = (v, r) => (r.fixed ? Math.abs(v).toLocaleString('ko-KR', { minimumFractionDigits: r.digits, maximumFractionDigits: r.digits }) : null);
    const F = (v, r) => (r.fixed ? (v < 0 ? '−' : '') + S(v, r) + r.unit : ctx.fmt(v, { unit: r.unit, digits: r.digits, format: 'number' }));
    let fi = ctx.focus(rows, undefined, { fallback: 'none' });
    if (fi < 0) fi = rows.findIndex((r) => r.off);

    // 머리 글: headers [이름 열, 흐름 열, 끝 칸] 이 앞서고, 없는 칸은 기본값(지표 · span · lastLabel). 빈 글이면 그 칸을 비움
    const hd = Array.isArray(d.headers) ? d.headers : [];
    const hText = (k, dflt) => (hd[k] === undefined || hd[k] === null ? dflt : String(hd[k]));
    const heads = [hText(0, '지표'), hText(1, d.span), hText(2, d.lastLabel)];

    const headerSize = Math.min(ctx.fs(15), H / (rows.length + 1) * 0.72);
    const headerH = headerSize * 1.65;
    const rowH = (H - headerH) / rows.length;
    const size = Math.min(ctx.fs(17), rowH * 0.74);
    const labelW = Math.min(W * 0.38, Math.max(W * 0.23, ...rows.map(r =>
      ctx.measure(r.label, { size, cls: 'viz-label' }) + size * 0.65)));
    const valueW = Math.min(W * 0.32, Math.max(W * 0.16, ...rows.map(r =>
      ctx.measure(F(r.value, r), { size: size * 1.24, cls: 'viz-in-value' }) + size)));
    const x0 = labelW, x1 = W - valueW - size * 0.6;
    const periods = Math.max(...rows.map(r => r.vals.length));
    const xs = ctx.point(periods, [x0, x1]);
    const labels = [], lines = [];
    const label = (str, x, y, fontSize, cls, maxW, anchor = 'start') => {
      if (str) labels.push(ctx.text(ctx.svg, str, { x, y, size: fontSize, cls, maxW, anchor }));
    };
    label(heads[0], 0, headerH / 2, headerSize, 'viz-tick', labelW);
    label(heads[1], x0, headerH / 2, headerSize, 'viz-tick', x1 - x0);
    label(heads[2], W - size * 0.45, headerH / 2, headerSize, 'viz-tick', valueW, 'end');

    rows.forEach((r, i) => {
      const y = headerH + i * rowH, cy = y + rowH / 2;
      ctx.el('line', { class: 'viz-hair', x1: 0, x2: W, y1: y, y2: y });
      const hasTarget = ok(r.target);
      const detailSize = Math.min(ctx.fs(14), size);
      const showDetail = hasTarget && rowH >= (size + detailSize) * 1.35;
      label(r.label, 0, showDetail ? cy - detailSize * 0.65 : cy, size, 'viz-label', labelW - size * 0.5);
      if (showDetail) {
        const target = '목표 ' + F(r.target, r) + (r.up ? ' 이상' : ' 이하');
        label(target, 0, cy + size * 0.72, detailSize, 'viz-tick', labelW - size * 0.5);
      }

      const amplitude = Math.min(rowH * 0.27, size * 1.3);
      const sy = ctx.linear(ctx.extent(hasTarget ? [...r.vals, r.target] : r.vals), [cy + amplitude, cy - amplitude]);
      if (hasTarget) ctx.el('line', { class: 'viz-ref', x1: x0, x2: x1, y1: sy(r.target), y2: sy(r.target) });
      const points = r.vals.map((v, j) => [xs(periods - r.vals.length + j), sy(v)]);
      if (points.length > 1) lines.push(ctx.el('polyline', { class: 'viz-pipe r1', points: points.map(p => p.join(',')).join(' ') }));
      const [endX, endY] = points[points.length - 1];
      labels.push(ctx.el('circle', { cx: endX, cy: endY, r: Math.min(size * 0.17, 3.2), fill: 'var(--ink-ramp-1)' }));
      const value = F(r.value, r);
      const inset = size * 0.45;
      if (i === fi) {
        const font = Math.min(size * 1.24, rowH * 0.57);
        const w = Math.min(valueW, ctx.measure(value, { size: font, cls: 'viz-in-value' }) + 2 * inset);
        const h = Math.min(font * 1.56, W * H / (6 * w));
        labels.push(ctx.focusFill(ctx.svg, { x: W - w, y: cy - h / 2, w, h, r: Math.min(6, h / 5) }, { dir: 'x' }));
        label(value, W - inset, cy, font, 'viz-in-value on-focus', w - 2 * inset, 'end');
        if (showDetail && points.length > 1) {
          const first = F(r.vals[0], r);
          const gap = F(Math.abs(r.value - r.target), r) + (r.off ? (r.up ? ' 모자람' : ' 넘음') : ' 여유');
          const detailY = cy + amplitude + detailSize * 0.7;
          if (detailY + detailSize * 0.6 < y + rowH) {
            label(first, x0, detailY, detailSize, 'viz-tick', (x1 - x0) / 2);
            label(gap, x1, detailY, detailSize, 'viz-tick', (x1 - x0) / 2, 'end');
          }
        }
      } else {
        label(value, W - inset, cy, size, 'viz-value', valueW - inset, 'end');
      }
    });
    ctx.enter(lines, { kind: 'draw', delay: 100, stagger: 50, duration: 650 });
    ctx.enter(labels, { kind: 'fade', delay: 140, duration: 400 });
  }
});
