VIZ.define({
  schema: { rows: { min: 4, max: 4, row: { label: 'text', question: 'text', choices: 'list' } } },
  draw(ctx, d) {
    const { W, H, svg } = ctx;
    if (d.rows.some(row => row.choices.length !== 3 || row.choices.some(choice =>
      !Array.isArray(choice) || choice.length !== 3 || choice.some(s => typeof s !== 'string' || !s.trim())
    ))) return ctx.empty('모델 조건과 이름이 필요함');

    // 각 과제의 세 종착점을 같은 열에 모아 작은 삽입 화면에서도 갈래가 교차하지 않는다.
    const col = W / 4;
    const size = (target, divisor) => ctx.fs(Math.min(target, col / divisor, H / 16));
    const caption = size(17, 7.9);
    const body = size(22, 6.9);
    const heading = size(29, 5.8);
    const marker = size(24, 6.6);
    const pillH = Math.min(body * 1.86, H * 0.115);
    const leafH = Math.min(marker * 1.9, H * 0.109);
    const rootsY = pillH / 2 + 2;
    const taskY = H * 0.23;
    const questionY = H * 0.36;
    const firstY = H * 0.52;
    const lastY = H - leafH / 2 - 3;
    const selected = d.rows.findIndex(row => row.choices.some(choice => choice[2] === d.focus));
    const lines = ctx.el('g');
    const marks = ctx.el('g');
    const tips = ctx.el('g');
    function line(path, strong) {
      const p = ctx.el('path', { d: path, class: 'viz-pipe ' + (strong ? 'r1' : 'r3') }, lines);
      p.style.strokeWidth = strong ? '2.4px' : '1.3px';
      p.style.strokeLinejoin = 'round';
      return p;
    }
    function words(group, label, x, y, font, cls, weight, anchor = 'middle') {
      return ctx.text(group, label, { x, y, size: font, cls, weight, anchor });
    }
    function width(label, font, weight) {
      return ctx.measure(label, { size: font, cls: 'viz-label', weight });
    }
    function capsule(label, x, y, limit, active) {
      const w = Math.min(limit, width(label, body, 650) + body * 1.65);
      const rect = ctx.el('rect', {
        x: x - w / 2, y: y - pillH / 2, width: w, height: pillH,
        rx: pillH / 2, class: 'viz-box'
      }, marks);
      if (active) rect.style.stroke = 'var(--ink-ramp-2)';
      words(marks, label, x, y, body, 'viz-label', 650);
    }

    ['라벨 있음 · 예측 대상', '라벨 없음 · 분석 목적'].forEach((label, side) => {
      const rootX = (side * 2 + 1) * col;
      capsule(label, rootX, rootsY, col * 1.94, Math.floor(selected / 2) === side);
      for (let i = side * 2; i < side * 2 + 2; i++) {
        const cx = (i + 0.5) * col;
        const startY = rootsY + pillH / 2;
        const endY = taskY - heading * 0.68;
        const mid = (startY + endY) / 2;
        line(`M${rootX} ${startY} C${rootX} ${mid + 2} ${cx} ${mid - 2} ${cx} ${endY}`, selected === i);
      }
    });

    d.rows.forEach((row, i) => {
      const cx = (i + 0.5) * col;
      const rail = i * col + col * 0.065;
      const textX = rail + Math.min(col * 0.17, 42);
      const boxX = textX - marker * 0.37;
      const active = i === selected;
      words(marks, row.label, cx, taskY, heading, 'viz-label is-focus', 750);
      line(`M${cx} ${taskY + heading * 0.68} V${questionY - pillH / 2}`, active);
      capsule(row.question, cx, questionY, col * 0.92, active);
      const start = questionY + pillH / 2;
      const elbow = (firstY - start) * 0.54;
      line(`M${cx} ${start} C${cx} ${start + elbow} ${rail} ${start} ${rail} ${start + elbow} V${lastY}`, false);

      row.choices.forEach(([condition, model, key], j) => {
        const cy = firstY + (lastY - firstY) * j / 2;
        const hot = key === d.focus;
        const lineEnd = hot ? boxX : textX - marker * 0.38;
        const twig = line(`M${rail} ${cy} H${lineEnd}`, hot);
        if (hot) {
          line(`M${cx} ${start} C${cx} ${start + elbow} ${rail} ${start} ${rail} ${start + elbow} V${cy}`, true);
          twig.style.stroke = ctx.focusStroke({ x1: rail, y1: cy, x2: lineEnd, y2: cy });
        }
        words(tips, condition, textX, cy - leafH * 0.53 - caption * 0.55, caption, 'viz-tick', 500, 'start');
        if (hot) {
          const w = width(model, marker, 750) + marker * 0.84;
          const face = ctx.focusFill(marks, { x: boxX, y: cy - leafH / 2, w, h: leafH, r: leafH / 4 }, { dir: 'x' });
          words(tips, model, textX, cy, marker, ctx.onClass(face, textX, cy), 750, 'start');
        } else {
          ctx.el('circle', { cx: lineEnd, cy, r: Math.min(3, col * 0.02), class: 'viz-node' }, marks);
          words(tips, model, textX, cy, body, 'viz-label', 650, 'start');
        }
      });
    });
    ctx.enter(lines, { kind: 'fade', duration: 320 });
    ctx.enter(marks, { kind: 'fade', delay: 80, duration: 360 });
    ctx.enter(tips, { kind: 'fade', delay: 160, duration: 380 });
  }
});
