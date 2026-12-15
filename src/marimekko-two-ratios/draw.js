/* 마리메코: 열 폭은 시장 규모의 몫, 열 안 칸 높이는 그 시장 안 계열(회사) 몫. 계열은 모든 열에서 같은 순서로 아래부터 쌓아
   바닥에 붙은 첫 계열의 높이를 열마다 견줌. 결론 칸(넓은 열 × 높은 칸) 하나를 강조 면으로 칠해 그 안에 몫, 열 머리에 열 몫.
   같은 계열의 다른 칸은 가장 진한 단계, 나머지 계열은 차례로 옅게. 계열 이름은 처음 들어가는 칸 안에 한 번만. 킷 v1.2 */
VIZ.define({
  schema: { rows: { min: 1, max: 6, row: { label: 'text', size: 'num', values: 'list' } } },
  fields: { series: 'list?', focusSeries: 'text|num?', sub: 'text?' },
  draw(ctx, d) {
    const { W, H } = ctx;
    if (W < 60 || H < 60) return ctx.empty('그릴 자리가 너무 좁음');
    const fs = ctx.fs(16), inSize = ctx.fs(parseFloat(ctx.css('--in-label-size')) || 16);
    const pos = (v) => { const x = Number(v); return Number.isFinite(x) && v !== null && x > 0 ? x : 0; };

    // 계열: 이름 목록(최대 4), 없으면 값 개수만큼 「계열 n」
    const nk = Math.min(4, Math.max(1, ...d.rows.map((r) => (Array.isArray(r.values) ? r.values.length : 0))));
    const series = Array.from({ length: nk }, (_, k) => {
      const s = Array.isArray(d.series) ? d.series[k] : undefined;
      return typeof s === 'string' || typeof s === 'number' ? String(s) : `계열 ${k + 1}`;
    });
    const cols = d.rows.map((r, i) => {
      const v = series.map((_, k) => pos(Array.isArray(r.values) ? r.values[k] : 0));
      const sum = v.reduce((a, b) => a + b, 0);
      return { label: r.label, i, size: pos(r.size), v, sum, sh: v.map((x) => ctx.div(x, sum)) };
    }).filter((c) => c.size > 0 && c.sum > 0);
    const total = cols.reduce((a, c) => a + c.size, 0);
    if (!cols.length || !total) return ctx.empty('시장 규모나 점유율 값이 없음');

    // 강조: 계열(focusSeries, 기본 첫 계열) × 열(focus, 기본 그 계열 칸 넓이가 가장 큰 열)
    let fk = 0;
    if (typeof d.focusSeries === 'number' && Number.isInteger(d.focusSeries) && d.focusSeries >= 0 && d.focusSeries < nk) fk = d.focusSeries;
    else if (typeof d.focusSeries === 'string') { const k = series.indexOf(d.focusSeries); if (k >= 0) fk = k; }
    cols.forEach((c) => { c.area = c.size / total * c.sh[fk]; });
    let fc = ctx.focus(cols, undefined, { by: 'area', fallback: 'max' });
    if (fc >= 0 && !(cols[fc].sh[fk] > 0)) fc = ctx.focus(cols, 'max', { by: 'area', fallback: 'none' });

    // 판 나눔: 위 열 머리 두 줄(이름, 열 몫), 아래는 칸
    const narrowPlot = W < 600;
    const lh = fs * 1.3;
    const headH = lh * 2 + fs * 0.5;
    const cg = ctx.clamp(W * 0.008, 3, 10), rg = ctx.clamp(H * 0.006, 2, 4);
    const y0 = headH, gh = H - headH;
    const usable = W - cg * (cols.length - 1);
    const rad = parseFloat(ctx.css('--mark-radius')) || 0;
    const pctTxt = (v) => ctx.fmt(v * 100, { format: 'percent', digits: v * 100 < 1 ? 1 : 0 });
    const more = ctx.moreText();

    const marks = [], late = [];
    const named = new Set([fk]);   // 계열 이름을 이미 보인 계열(강조 계열은 강조 칸이 이름을 가짐)
    let face = null, num = null, x = 0;
    // 다른 계열 단계: 강조 계열 s1, 나머지는 차례로 s2..s4
    const stepOf = (k) => (k === fk ? 0 : 1 + Math.min(2, series.map((_, j) => j).filter((j) => j !== fk).indexOf(k)));

    cols.forEach((c, ci) => {
      const cw = c.size / total * usable, isF = ci === fc;
      const share = c.size / total;
      // 열 머리: 이름(줄 1), 열 몫(줄 2). 너무 좁은 열은 비움
      if (cw >= fs * 2) {
        const lab = ctx.text(ctx.svg, c.label, { x, y: lh * 0.5, size: isF ? ctx.fs(fs * 1.06) : fs, cls: isF ? 'viz-label is-focus' : 'viz-label', maxW: cw - 4, keep: false });
        const s2 = (ci === 0 && !narrowPlot ? '시장의 ' : '') + pctTxt(share) + (more && ci === cols.length - 1 ? ` · ${more}` : '');
        const val = ctx.text(ctx.svg, s2, { x, y: lh * 1.5, size: fs, cls: isF ? 'viz-value is-focus' : 'viz-value', maxW: cw - 4, keep: false });
        late.push(lab, val);
      }
      // 칸: 아래부터 계열 순서
      const nz = c.sh.filter((s) => s > 0).length;
      const avail = gh - rg * Math.max(0, nz - 1);
      let yb = H;
      c.sh.forEach((s, k) => {
        if (!(s > 0)) return;
        const h = s * avail, box = { x, y: yb - h, w: cw, h };
        yb -= h + rg;
        if (isF && k === fk) {
          face = ctx.focusFill(ctx.svg, { ...box, r: rad * 1.5 }, { dir: 'x' });
          const sub = d.sub || `${c.label} 시장 안 몫`;
          num = ctx.numberIn(ctx.svg, { box, value: s * 100, digits: 0, unit: '%', label: series[k], sub, on: face, out: 'none' });
          if (!num.g) num = ctx.numberIn(ctx.svg, { box, value: s * 100, digits: 0, unit: '%', on: face, out: 'none', min: ctx.fs(20) });
          if (!num.g) num = null;
          return;
        }
        const st = stepOf(k);
        const rect = ctx.el('rect', { class: ctx.step(st), x: box.x, y: box.y, width: Math.max(0, box.w), height: Math.max(0, box.h), rx: rad });
        ctx.el('title', null, rect).textContent = `${c.label} · ${series[k]} ${pctTxt(s)}`;
        marks.push(rect);
        // 칸 안: 처음 들어가는 칸에만 계열 이름 + 몫, 그 뒤는 몫만
        const tries = named.has(k) ? [{ value: s * 100 }] : [
          { label: series[k], value: s * 100, layout: 'stack' },
          { label: series[k], value: s * 100, layout: 'stack', lines: 2 },
          { value: s * 100 }
        ];
        for (const o of tries) {
          const li = ctx.labelIn(ctx.svg, { box, ...o, unit: '%', digits: 0, step: st + 1, size: inSize, out: 'none' });
          if (li.inside) { late.push(li.g); if (o.label) named.add(k); break; }
          li.g.remove();
        }
      });
      x += cw + cg;
    });

    // 등장: 강조 면 → 숫자 → 다른 칸 → 글자
    const t0 = face ? ctx.enter(face, { kind: 'grow', axis: 'y', delay: 100, duration: 600 }) : 0;
    ctx.enter(num && num.g, { kind: 'fade', delay: Math.max(0, t0 - 150), dy: 8, duration: 450 });
    const t1 = ctx.enter(marks, { kind: 'grow', axis: 'y', delay: 300, stagger: Math.min(40, 600 / Math.max(1, marks.length)), duration: 480 });
    ctx.enter(late, { kind: 'fade', delay: Math.max(t0, t1) - 200, duration: 400 });
  }
});
