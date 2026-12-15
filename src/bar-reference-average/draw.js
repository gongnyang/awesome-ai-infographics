/* 평균선에 갈린 가로 막대: 항목 값을 가로 막대로 좋은 순(위)에서 나쁜 순(아래)으로 쌓고, 데이터에서 낸 평균(또는 중앙값)을
   세로 기준선으로 그음. 가장 나쁜 한 막대만 맨 아래에 두껍게 키워 판 아래를 받침.
   better 'down'(작을수록 좋음)이면 그 막대의 평균까지는 옅은 면(안에 평균값), 평균을 넘친 몫은 강조 면(안에 값·이름·배수).
   클수록 좋으면 막대 전체가 강조 면, 평균까지 모자란 틈이 옅은 면. 나머지 막대는 안에 이름·값. 킷 v1.2 */
VIZ.define({
  schema: { rows: { min: 2, max: 12, row: { label: 'text', value: 'num+' } } },
  fields: { better: 'text?', ref: 'text?', refText: 'text?', sub: 'text?', digits: 'num?' },
  draw(ctx, d) {
    const { W, H } = ctx;
    const fs = ctx.fs(16), vfs = ctx.fs(17);
    const rad = parseFloat(ctx.css('--mark-radius')) || 0;
    const lowGood = d.better === 'down';
    const digits = d.digits !== undefined ? d.digits : 1;
    const vals = d.rows.map((r) => r.value);
    let avg;
    if (d.ref === 'median') {
      const s = vals.slice().sort((a, b) => a - b), m = s.length >> 1;
      avg = s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
    } else avg = ctx.div(vals.reduce((a, b) => a + b, 0), vals.length);
    const vmax = Math.max(...vals);
    if (!(vmax > 0)) return ctx.empty('값이 모두 0');
    // 좋은 순 정렬(위가 좋음, 아래가 나쁨)
    const rows = d.rows.map((r, i) => ({ ...r, i })).sort((a, b) => (lowGood ? a.value - b.value : b.value - a.value) || a.i - b.i);
    const n = rows.length;
    const fi = ctx.focus(rows, undefined, { fallback: lowGood ? 'max' : 'min' });
    // 소수 자리를 고정해 5.0분·6.2분처럼 자릿수를 맞춤
    const nf = (v) => Number(v).toLocaleString('ko-KR', { minimumFractionDigits: digits, maximumFractionDigits: digits });
    const f = (v) => nf(v) + (d.unit || '');
    const refName = d.refText !== undefined ? d.refText : d.ref === 'median' ? '중앙값' : '평균';
    const avgTxt = f(avg);

    // 강조 막대는 맨 아래로(정렬 순서는 그대로 두고 자리만 옮김)
    const order = rows.map((_, i) => i).filter((i) => i !== fi);
    if (fi >= 0) order.push(fi);
    const gap = ctx.clamp(H * 0.014, 3, 8);
    const fh = fi < 0 ? 0 : ctx.clamp(H * 0.42, Math.min(H * 0.5, 60), 300);
    const rest = fi < 0 ? n : n - 1;
    const rh = rest ? (H - fh - gap * (n - 1) - (fi < 0 ? 0 : gap)) / rest : 0;
    const X = (v) => Math.max(v > 0 ? 2 : 0, (v / vmax) * W);
    const xA = X(avg);

    // 기준선: 막대 뒤에 깔아 막대 사이 틈과 짧은 막대 끝 너머로 보임. 강조 막대 윗변까지
    const yFocus = fi < 0 ? H : H - fh;
    const ref = ctx.el('line', { class: 'viz-ref', x1: xA, x2: xA, y1: 0, y2: yFocus });
    const marks = [], late = [], focusBits = [], numBits = [];
    let y = 0, rank = 0;
    order.forEach((i) => {
      const r = rows[i];
      const worse = lowGood ? r.value > avg : r.value < avg;
      if (i === fi) {
        y += gap;
        const xe = X(r.value);
        const over = lowGood ? r.value > avg : r.value < avg;
        const ratio = ctx.div(r.value, avg);
        const sub = d.sub !== undefined ? d.sub
          : ratio >= 1.3 || (ratio > 0 && ratio <= 0.7) ? `${refName}의 ${ctx.fmt(ratio, { unit: false, digits: 1 })}배`
          : `${refName}보다 ${f(Math.abs(r.value - avg))} ${lowGood === (r.value > avg) ? '늦음' : '높음'}`;
        let face, box, softBox;
        if (lowGood && over && xe - xA >= fs * 6) {
          // 평균까지 옅은 면, 넘친 몫 강조 면
          softBox = { x: 0, y, w: xA, h: fh };
          focusBits.push(ctx.focusFill(ctx.svg, { x: 0, y, w: xA, h: fh, r: rad }, { dir: 'x', soft: true }));
          box = { x: xA, y, w: xe - xA, h: fh };
        } else {
          box = { x: 0, y, w: xe, h: fh };
          if (!lowGood && over && xA - xe >= fs * 4) {
            softBox = { x: xe, y, w: xA - xe, h: fh };
            focusBits.push(ctx.focusFill(ctx.svg, { x: xe, y, w: xA - xe, h: fh, r: rad }, { dir: 'x', soft: true }));
          }
        }
        face = ctx.focusFill(ctx.svg, { x: box.x, y, w: box.w, h: fh, r: rad * 2 }, { dir: 'x' });
        focusBits.push(face);
        const nMin = ctx.fs(30);
        let res = ctx.numberIn(ctx.svg, { box, value: nf(r.value), digits, unit: d.unit || '', label: r.label, sub, on: face, out: 'none', min: nMin });
        if (!res.g) res = ctx.numberIn(ctx.svg, { box: { x: 0, y, w: xe, h: fh }, value: nf(r.value), digits, unit: d.unit || '', label: r.label, on: face, out: 'none', min: nMin });
        if (res.g) numBits.push(res.g);
        // 옅은 면 안: 기준 이름과 값(왼쪽 아래)
        if (softBox) {
          const sp = ctx.clamp(fh * 0.12, 8, 20);
          const nameW = ctx.measure(refName, { size: fs, cls: 'viz-ref-text' }), valW = ctx.measure(avgTxt, { size: vfs * 1.3, cls: 'viz-value' });
          if (softBox.w >= Math.max(nameW, valW) + sp * 2 && fh >= fs * 1.3 + vfs * 1.6 + sp * 2) {
            const sx = softBox.x + sp, by = y + fh - sp;
            late.push(ctx.text(ctx.svg, avgTxt, { x: sx, y: by - vfs * 0.6, size: vfs * 1.3, cls: 'viz-value on-bg', keep: false }));
            late.push(ctx.text(ctx.svg, refName, { x: sx, y: by - vfs * 1.3 - fs * 0.9, size: fs, cls: 'viz-ref-text on-bg', keep: false }));
          }
        }
        if (!res.g || res.dropped.includes('label')) {
          // 이름이 빠지면 막대 위 줄 끝에
          late.push(ctx.text(ctx.svg, r.label, { x: fs * 0.6, y: y + fs * 0.9, size: fs, cls: 'viz-label is-focus', maxW: Math.max(10, xe - fs), keep: false }));
        }
        y += fh;
        return;
      }
      const xe = X(r.value);
      const step = worse ? 2 : 4;
      marks.push(ctx.el('rect', { class: ctx.step(step - 1), x: 0, y, width: xe, height: rh, rx: rad }));
      late.push(ctx.labelIn(ctx.svg, { box: { x: 0, y, w: xe, h: rh }, label: r.label, value: nf(r.value), unit: d.unit || '', step, digits }).g);
      rank += 1;
      y += rh + gap;
    });


    const t1 = ctx.enter(focusBits, { kind: 'grow', axis: 'x', delay: 150, duration: 650 });
    ctx.enter(numBits, { kind: 'fade', delay: t1, duration: 450 });
    ctx.enter(marks, { kind: 'grow', axis: 'x', delay: 200, stagger: Math.min(60, 600 / Math.max(1, marks.length)), duration: 520 });
    ctx.enter([ref, ...late], { kind: 'fade', delay: t1 + 150, duration: 420 });
  }
});
