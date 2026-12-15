/* 원소별 반복과 배열 연산(정밀 표식). 두 줄기가 같은 열 격자를 나눠 씀.
   위: for 반복. 열마다 x 칸 → 작은 곱셈 칩 → y 칸, 칩끼리는 실행 순서를 잇는 점선 관(한 번에 하나씩).
   아래: 배열 연산. x 배열 캡슐 → 판 폭 전체의 곱셈 띠 하나 → 결과 배열 강조 띠. 강조로 들어오는 관만 그라디언트.
   결과 띠 안에 열마다 같은 크기의 값. 킷 v1.4 */
VIZ.define({
  schema: { rows: { min: 2, max: 10, row: { label: 'text', value: 'num' } } },
  fields: { factor: 'num' },
  draw(ctx, d) {
    const { svg, W, H } = ctx;
    const n = d.rows.length;
    const f = Number(d.factor);
    if (!Number.isFinite(f)) return ctx.empty('factor 확인');
    const xs = d.rows.map((r) => (Number.isFinite(r.value) ? r.value : null));
    const ys = xs.map((v) => (v === null ? null : v * f));
    const fmtV = (v) => (v === null ? '–' : ctx.fmt(v, { unit: false, digits: 2 }));
    const fs = ctx.fs(15), fsS = ctx.fs(13);
    const narrow = W < 560;
    const fT = ctx.fmt(f, { unit: false, digits: 2 });

    // 자리
    const labW = fs * 1.7;
    const cw = (W - labW) / n;
    const short = H < fs * 24;
    const headH = short ? fs * 1.6 : fs * 2.1;
    const gapA = short ? fs * 1.9 : fs * 2.9, gapB = short ? fs * 2.2 : fs * 3.4, laneGap = short ? fs * 0.7 : fs * 1.4;
    // 높이 단위 u: 위 x·y 칸 u, 아래 x 칸 u, 결과 띠 1.3u
    let u = (H - headH * 2 - gapA - gapB - laneGap) / 4.3;
    u = Math.min(u, cw * 0.9, fs * 5.2);
    if (u < fs * 0.95 || cw < fs * 1.6) return ctx.empty('판이 좁아 그림을 못 그림');
    const used = headH * 2 + gapA + gapB + laneGap + u * 4.3;
    const oy = Math.max(0, (H - used) / 2);
    const gp = ctx.clamp(cw * 0.08, 3, 8);
    const rad = ctx.clamp(u * 0.16, 3, 8);
    const vS = ctx.clamp(u * 0.42, fs, fs * 1.5);
    const cx = (i) => labW + (i + 0.5) * cw;
    const ah = ctx.fs(8);

    const boxes = [], pipes = [], chips = [], labels = [];
    const valBox = (i, y, h, v, cls, g) => {
      const b = { x: labW + i * cw + gp, y, w: cw - gp * 2, h };
      const gg = g || ctx.el('g');
      ctx.el('rect', { class: cls || 'viz-box', x: b.x, y: b.y, width: b.w, height: b.h, rx: rad }, gg);
      const t = fmtV(v);
      if (ctx.measure(t, { size: vS, cls: 'viz-in-value' }) <= b.w - 4) ctx.text(gg, t, { x: b.x + b.w / 2, y: b.y + b.h / 2, size: Math.min(vS, b.h * 0.62), cls: 'viz-in-value on-bg', anchor: 'middle', keep: false });
      return gg;
    };
    const rowTag = (t, y) => labels.push(ctx.text(svg, t, { x: labW - fs * 0.6, y, size: fs, cls: 'viz-label viz-mono', anchor: 'end' }));
    const head = (name, code, count, y, strong) => {
      labels.push(ctx.text(svg, name, { x: labW + gp, y, size: ctx.fs(17), cls: strong ? 'viz-label is-focus' : 'viz-label' }));
      const nw = ctx.measure(name, { size: ctx.fs(17), cls: 'viz-label' });
      const cntW = ctx.measure(count, { size: fs, cls: 'viz-label' });
      if (!narrow) labels.push(ctx.text(svg, code, { x: labW + gp + nw + fs * 0.8, y, size: fsS, cls: 'viz-tick viz-mono', maxW: W - labW - nw - cntW - fs * 3 }));
      labels.push(ctx.text(svg, count, { x: W - gp, y, size: fs, cls: strong ? 'viz-label is-focus' : 'viz-label', anchor: 'end' }));
    };

    // ── 위: for 반복
    let y = oy + headH * 0.55;
    head('원소별 반복', `for i in range(${n}): y[i] = x[i] * ${fT}`, `곱셈 ${n}번`, y, false);
    const ax = oy + headH;                    // x 칸 위
    const ay = ax + u + gapA;                 // y 칸 위
    rowTag('x', ax + u / 2); rowTag('y', ay + u / 2);
    const chipY = ax + u + gapA / 2;
    const chipW = Math.min(cw - gp * 2, fs * 3), chipH = Math.min(fs * 1.35, gapA * 0.62);
    // 실행 순서 관: 칩 중심을 잇는 점선(뒤에 깔림)
    const ord = ctx.el('path', { class: 'viz-pipe r4 is-dash', d: xs.map((_, i) => (i ? 'L' : 'M') + cx(i) + ',' + chipY).join('') });
    pipes.push(ord);
    for (let i = 0; i < n; i++) {
      boxes.push(valBox(i, ax, u, xs[i]));
      boxes.push(valBox(i, ay, u, ys[i]));
      // x → 칩 → y 짧은 관
      pipes.push(ctx.el('path', { class: 'viz-pipe r3', d: `M${cx(i)},${ax + u + 1}L${cx(i)},${chipY - chipH / 2}` }));
      pipes.push(ctx.el('path', { class: 'viz-pipe r3', d: `M${cx(i)},${chipY + chipH / 2}L${cx(i)},${ay - ah * 0.8}` }));
      pipes.push(ctx.arrowHead(svg, { x: cx(i), y: ay - 1, dir: 'down', size: ah, cls: 'viz-arrow' }));
      const g = ctx.el('g');
      ctx.el('rect', { class: 'viz-box', x: cx(i) - chipW / 2, y: chipY - chipH / 2, width: chipW, height: chipH, rx: chipH / 2 }, g);
      ctx.text(g, `×${fT}`, { x: cx(i), y: chipY, size: fsS, cls: 'viz-tick viz-mono', anchor: 'middle', maxW: chipW - 4 });
      chips.push(g);
    }
    // 칩 사이 순서 촉(첫 칸 사이에만): 한 칸씩 넘어감
    if (n > 1) pipes.push(ctx.arrowHead(svg, { x: cx(1) - chipW / 2 - 1, y: chipY, dir: 'right', size: ah * 0.9, cls: 'viz-arrow' }));

    // ── 아래: 배열 연산
    const by0 = ay + u + laneGap;
    head('배열 연산', `y = x * ${fT}`, '곱셈 1번', by0 + headH * 0.55, true);
    const bx = by0 + headH;                   // x 배열 위
    const opY = bx + u + gapB * 0.45;         // 곱셈 띠 가운데
    const bandY = bx + u + gapB;              // 결과 띠 위
    const bandH = u * 1.3;
    rowTag('x', bx + u / 2); rowTag('y', bandY + bandH / 2);
    // x 배열: 캡슐 하나에 칸들
    const capG = ctx.el('g');
    ctx.el('rect', { class: 'viz-cap', x: labW + gp * 0.4, y: bx - gp * 0.5, width: n * cw - gp * 0.8, height: u + gp, rx: rad + 4 }, capG);
    for (let i = 0; i < n; i++) valBox(i, bx, u, xs[i], 'viz-box no-hair', capG);
    boxes.push(capG);
    // 곱셈 띠 하나(판 폭 전체)
    const opH = Math.min(fs * 1.4, gapB * 0.5);
    const face = ctx.focusFill(svg, { x: labW + gp * 0.4, y: bandY, w: n * cw - gp * 0.8, h: bandH, r: rad + 6 }, { dir: 'x' });
    for (let i = 0; i < n; i++) {
      const p1 = ctx.el('path', { class: 'viz-pipe r3', d: `M${cx(i)},${bx + u + gp * 0.5}L${cx(i)},${opY - opH / 2}` });
      pipes.push(p1);
      const p2 = ctx.el('path', { class: 'viz-pipe', d: `M${cx(i)},${opY + opH / 2}L${cx(i)},${bandY - ah * 0.8}` });
      p2.style.stroke = ctx.focusStroke({ x1: 0, y1: opY, x2: 0, y2: bandY });
      pipes.push(p2);
      pipes.push(ctx.arrowHead(svg, { x: cx(i), y: bandY - 1, dir: 'down', size: ah, cls: 'viz-arrow is-focus', fill: p2.style.stroke }));
    }
    const opG = ctx.el('g');
    ctx.el('rect', { class: 'viz-box is-lift', x: labW + gp * 0.4, y: opY - opH / 2, width: n * cw - gp * 0.8, height: opH, rx: opH / 2 }, opG);
    const opT = `× ${fT} 배열 전체에 한 번`;
    const opX = n % 2 === 0 ? labW + (n / 2) * cw : cx(Math.floor(n / 2)) + cw / 2;
    ctx.text(opG, narrow ? `× ${fT}` : opT, { x: opX, y: opY, size: fsS, cls: 'viz-label', anchor: 'middle', maxW: n * cw - fs });
    chips.push(opG);

    // 결과 띠 안 값: 같은 크기로 제 열 밑에
    const seg = (i) => ({ x: labW + i * cw + gp, y: bandY, w: cw - gp * 2, h: bandH });
    const nArg = (i, max) => ({ box: seg(i), value: ys[i] === null ? '–' : ys[i], digits: 2, on: face, align: 'center', kind: 'diagram', out: 'none', min: ctx.fs(14), ...(max ? { max } : {}) });
    let nSize = Infinity;
    for (let i = 0; i < n; i++) { const r = ctx.numberIn(svg, nArg(i)); if (r.g) { if (r.size) nSize = Math.min(nSize, r.size); r.g.remove(); } }
    const nums = [];
    for (let i = 0; i < n; i++) {
      const r = ctx.numberIn(svg, nArg(i, Number.isFinite(nSize) ? nSize : undefined));
      if (r.g) nums.push(r.g);
      else nums.push(ctx.text(svg, fmtV(ys[i]), { x: cx(i), y: bandY + bandH / 2, size: Math.min(vS, bandH * 0.6), cls: 'viz-in-value ' + ctx.onClass(face, cx(i), bandY + bandH / 2), anchor: 'middle', maxW: cw - gp * 3 }));
    }

    const e1 = ctx.enter([...boxes], { kind: 'fade', delay: 20, stagger: Math.min(10, 240 / Math.max(1, boxes.length)), duration: 300 });
    ctx.enter([...pipes, ...chips, ...labels], { kind: 'fade', delay: e1 - 120, duration: 320 });
    const e2 = ctx.enter(face, { kind: 'fade', delay: e1, duration: 420 });
    ctx.enter(nums, { kind: 'fade', delay: e2 - 200, dy: 6, duration: 360 });
  }
});
