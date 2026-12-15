// 도달 인원 막대는 첫 단계 인원을 공통 분모로 삼는다.
// 전환율과 이탈 인원은 각각 직전 단계 인원에서 계산한다.
VIZ.define({
  fields: { stages: 'list', headers: 'any?', digits: 'num?' },

  draw(ctx, data) {
    const { stages } = data;
    if (!stages.length || stages.some((stage, i) =>
      !stage || typeof stage.name !== 'string' || !stage.name.trim() ||
      !Number.isSafeInteger(stage.count) || stage.count < 0 ||
      (i > 0 && stage.count > stages[i - 1].count)
    )) return ctx.empty('단계별 인원 확인 필요');

    const digits = Math.max(0, Math.min(6, Math.trunc(data.digits || 0)));
    const formatRate = new Intl.NumberFormat('ko-KR', {
      minimumFractionDigits: digits, maximumFractionDigits: digits
    });
    const rows = stages.map((stage, i) => {
      const previous = i ? stages[i - 1].count : null;
      const rate = previous ? stage.count / previous : null;
      return {
        label: stage.name.trim(),
        count: stage.count.toLocaleString('ko-KR'),
        share: stages[0].count ? stage.count / stages[0].count : 0,
        rate,
        rateText: rate === null ? (i ? '산정 불가' : '기준') : formatRate.format(100 * rate) + '%',
        loss: i ? (previous - stage.count).toLocaleString('ko-KR') : '기준'
      };
    });
    let focus = null;
    for (const row of rows) {
      if (row.rate !== null && row.rate < 1 && (!focus || row.rate < focus.rate)) focus = row;
    }
    const visible = rows.slice(0, 8);
    if (focus && !visible.includes(focus)) visible[7] = focus;
    const omitted = rows.length - visible.length;
    const { W, H } = ctx;
    const inset = Math.max(6, Math.min(20, W * 0.019));
    const header = data.headers || {};
    const rowH = H / (visible.length + 0.63 + (omitted ? 0.48 : 0));
    const headH = rowH * 0.63;
    const fontFloor = ctx.embed ? 12 : 14;
    const font = Math.max(fontFloor, Math.min(ctx.fs(27), W / 25, rowH * 0.39));
    const small = Math.max(fontFloor, Math.round(font * 0.72));
    const captionY = headH * 0.48;
    const inner = W - 2 * inset;
    const countLeft = inset + inner * 0.315;
    const countRight = inset + inner * 0.555;
    const rateRight = inset + inner * 0.805;
    const lossRight = W - inset;
    const gap = Math.max(5, inner * 0.014);
    const rateWidth = rateRight - countRight - gap;
    const lossWidth = lossRight - rateRight - gap;
    const labelWidth = countLeft - inset - gap;

    function write(group, value, x, y, width, size, cls, anchor = 'end', lines = 1) {
      // 접힐 수 있는 이름·머리글과 한 줄 숫자를 각 칸 안에서 독립적으로 맞춘다.
      let fit = size;
      while (fit > fontFloor && ctx.measure(value, { size: fit, cls }) > width) {
        if (lines > 1 && ctx.wrap(value, width, { size: fit, cls }, 20).length <= lines) break;
        fit = Math.max(fontFloor, fit - 1);
      }
      return ctx.text(group, value, { x, y, size: fit, cls, anchor, lines, maxW: width, keep: false });
    }

    const headings = ctx.el('g');
    write(headings, header.stage || '단계', inset, captionY, labelWidth, small, 'viz-tick', 'start', 2);
    write(headings, header.count || '도달 인원', countRight, captionY, countRight - countLeft, small, 'viz-tick', 'end', 2);
    write(headings, header.rate || '전환율', rateRight, captionY, rateWidth, small, 'viz-tick', 'end', 2);
    write(headings, header.loss || '이탈 인원', lossRight, captionY, lossWidth, small, 'viz-tick', 'end', 2);

    const groups = visible.map((row, i) => {
      const group = ctx.el('g');
      const cy = headH + rowH * (i + 0.5);
      const selected = row === focus;
      if (selected) {
        const height = Math.min(rowH * 0.88, font * 3.1);
        ctx.el('rect', {
          class: 'viz-box is-lift', x: 1, y: cy - height / 2,
          width: W - 2, height, rx: Math.min(10, height / 6)
        }, group);
      }
      write(group, row.label, inset, cy, labelWidth, font, selected ? 'viz-value' : 'viz-label', 'start', 2);
      // 숫자 아래에 공통 척도의 가는 막대를 놓아 좁은 판에서도 비교 폭을 확보한다.
      const barY = cy + font * 0.72;
      write(group, row.count, countRight, cy - font * 0.19, countRight - countLeft, font, 'viz-value');
      ctx.el('line', { class: 'viz-hair', x1: countLeft, x2: countRight, y1: barY, y2: barY }, group);
      if (row.share > 0) {
        const bar = ctx.el('line', {
          class: 'viz-pipe r2', x1: countLeft, x2: countLeft + row.share * (countRight - countLeft),
          y1: barY, y2: barY, 'stroke-linecap': 'round'
        }, group);
        bar.style.strokeWidth = Math.max(2.2, font * 0.15);
      }

      if (selected) {
        const size = Math.min(font * 1.55, rowH * 0.53);
        const height = Math.min(rowH * 0.73, size * 1.55);
        const width = Math.min(rateWidth, ctx.measure(row.rateText, { size, cls: 'viz-num' }) + font);
        const box = { x: rateRight - width, y: cy - height / 2, w: width, h: height };
        const face = ctx.focusFill(group, { ...box, r: Math.min(8, height * 0.18) }, { dir: 'x' });
        const result = ctx.numberIn(group, {
          box, value: row.rateText, on: face, align: 'center', out: 'none', min: fontFloor, max: size
        });
        if (!result.g) write(group, row.rateText, box.x + width / 2, cy, width - 4, font,
          'viz-in-value ' + ctx.onClass(face, box.x + width / 2, cy), 'middle');
      } else {
        write(group, row.rateText, rateRight, cy, rateWidth, row.rate === null ? small : font, row.rate === null ? 'viz-tick' : 'viz-value');
      }
      write(group, row.loss, lossRight, cy, lossWidth, i ? font : small, i ? 'viz-value' : 'viz-tick');
      return group;
    });

    if (omitted) write(headings, '외 ' + omitted + '개 단계', inset, H - rowH * 0.2, inner, small, 'viz-tick', 'start');
    ctx.enter(headings, { kind: 'fade', duration: 260 });
    ctx.enter(groups, { kind: 'fade', delay: 60, stagger: 60, duration: 380 });
  }
});
