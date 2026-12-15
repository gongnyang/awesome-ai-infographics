/* k겹 교차검증(정밀 표식): 행 = 겹, 열 = 데이터 조각. 학습 칸은 흰 면 + 가는 테, 겹 i의 검증 칸 i만 남색으로 칠해 대각선 계단이 보임.
   오른쪽은 겹별 검증 점수 점(가는 눈금 줄 위 흰 고리 + 남색 심, 값 글은 점 옆). 평균 자리에 세로 강조 줄기가 다섯 줄을 꿰고,
   위로 이어 붙은 받침 면 안에 평균 점수와 최저·최고. 강조 면은 판 넓이 4분의 1 이하. 킷 v1.4 */
VIZ.define({
  schema: { rows: { min: 1, max: 10, row: { label: 'text', value: 'num' } } },
  fields: { metric: 'text?', metricTag: 'text?' },
  draw(ctx, d) {
    const { W, H } = ctx;
    const rows = d.rows, k = rows.length;
    const fs = ctx.fs(16), ts = ctx.fs(14);
    const metric = d.metric && d.metric.trim() ? d.metric.trim() : '점수';
    const mTag = d.metricTag && d.metricTag.trim() ? d.metricTag.trim() : '';
    const vals = rows.map((r) => r.value);
    const mean = vals.reduce((a, b) => a + b, 0) / k;
    const lo = Math.min(...vals), hi = Math.max(...vals);
    const f2 = (v) => ctx.fmt(v, { unit: false, digits: 2, format: Math.abs(v) >= 1e6 ? 'compact' : 'number' });
    const tW = (s, z, c) => ctx.measure(s, { size: z, cls: c || 'viz-in-label' });

    // 판 나누기: 왼쪽 겹 이름, 가운데 격자, 오른쪽 점수 줄. 위쪽 띠는 격자 쪽이 조각 머리, 점수 쪽이 받침 면
    const lw = Math.max(...rows.map((r) => tW(r.label, fs, 'viz-label is-focus')));
    const gw = ctx.clamp(lw + fs * 0.9, W * 0.07, W * 0.16);
    const sw = ctx.clamp(W * 0.28, 140, 380), gapS = ctx.clamp(W * 0.035, 14, 40);
    const topH = ctx.clamp(H * 0.37, fs * 4.6, 260);
    const gapT = ctx.clamp(H * 0.03, 6, 16);
    const gx = gw, gW = W - gw - sw - gapS, gy = topH + gapT, gH = H - gy;
    if (gW < 60 || gH < 30) return ctx.empty('판이 너무 작음');
    const gap = ctx.clamp(Math.min(gW / k, gH / k) * 0.07, 2, 6);
    const cw = (gW - gap * (k - 1)) / k, rh = (gH - gap * (k - 1)) / k;
    const cx = (j) => gx + j * (cw + gap), ry = (i) => gy + i * (rh + gap);
    const sx = gx + gW + gapS;
    const rad = Math.min(6, cw / 6, rh / 4);

    const cells = [], vcells = [], texts = [], dots = [];

    // 1) 위 띠(격자 쪽): 데이터 전체 캡슐 하나가 가는 남색 선으로 k조각 캡슐로 갈라짐. 조각 캡슐 열이 격자 열 머리
    const capH = ctx.clamp(topH * 0.26, fs * 1.7, fs * 2.5);
    const capY = topH - capH;
    const allH = ctx.clamp(topH * 0.24, fs * 1.6, fs * 2.3);
    const allY = Math.max(0, topH * 0.12);
    const allBox = ctx.el('rect', { class: 'viz-box', x: gx + 0.5, y: allY, width: gW - 1, height: allH, rx: allH / 2 });
    cells.push(allBox);
    texts.push(ctx.text(ctx.svg, `데이터를 ${k}조각으로 나눔`, { x: gx + gW / 2, y: allY + allH / 2, size: ts, cls: 'viz-label', anchor: 'middle', maxW: gW - fs, keep: false }));
    const showCol = cw >= tW(`조각 ${k}`, ts, 'viz-label') + 6;
    const ya = allY + allH, yb = capY;
    for (let j = 0; j < k; j++) {
      const g = ctx.el('g');
      const xa = gx + gW * (j + 0.5) / k, xb = cx(j) + cw / 2;
      ctx.el('path', { class: 'viz-pipe r4', d: `M${xa},${ya}C${xa},${(ya + yb) / 2} ${xb},${(ya + yb) / 2} ${xb},${yb}` }, g);
      ctx.el('rect', { class: 'viz-cap', x: cx(j), y: capY, width: cw, height: capH, rx: Math.min(capH / 2, cw / 2) }, g);
      const s = showCol ? `조각 ${j + 1}` : String(j + 1);
      if (cw >= tW(s, ts, 'viz-label') + 4) ctx.text(g, s, { x: cx(j) + cw / 2, y: capY + capH / 2, size: ts, cls: 'viz-label', anchor: 'middle', keep: false });
      cells.push(g);
    }
    // 겹 머리
    texts.push(ctx.text(ctx.svg, '겹', { x: 0, y: capY + capH / 2, size: ts, cls: 'viz-tick', keep: false }));

    // 2) 격자: 학습 칸 흰 면, 검증 칸 남색 면
    const inSize = ctx.fs(ctx.clamp(rh * 0.34, 14, 17));
    const lblEvery = Math.max(1, Math.ceil(fs * 1.05 / (rh + gap)));
    for (let i = 0; i < k; i++) {
      const y = ry(i);
      for (let j = 0; j < k; j++) {
        const x = cx(j), val = i === j;
        if (val) {
          const c = ctx.el('rect', { class: 'viz-core', x, y, width: cw, height: rh, rx: rad });
          c.style.fillOpacity = '.88';
          vcells.push(c);
        } else cells.push(ctx.el('rect', { class: 'viz-box', x: x + 0.5, y: y + 0.5, width: cw - 1, height: rh - 1, rx: rad }));
        // 첫 겹에만 학습 이름, 검증 칸은 겹마다
        if (rh < inSize * 1.25) continue;
        if (!val && i !== 0) continue;
        const name = val ? '검증' : '학습';
        const p = ctx.clamp(cw * 0.1, 4, 12);
        if (cw < tW(name, inSize) + p * 2) continue;
        const t = ctx.text(ctx.svg, name, { x: x + p, y: y + rh / 2, size: inSize, cls: val ? 'viz-in-label on-mark' : 'viz-tick', weight: val ? 700 : 500, keep: false });
        if (val) t.style.fill = 'var(--box-fill)';
        texts.push(t);
      }
      if (i % lblEvery === 0) texts.push(ctx.text(ctx.svg, rows[i].label, { x: 0, y: y + rh / 2, size: fs, cls: 'viz-label', weight: 700, maxW: gw - fs * 0.6, keep: false }));
    }

    // 3) 점수 줄: 값 범위를 넓혀 잡은 눈금(점 차이가 보이게)
    const T = ctx.ticks(lo - (hi - lo || Math.abs(hi) * 0.05 || 1) * 0.35, hi + (hi - lo || Math.abs(hi) * 0.05 || 1) * 0.35, 4);
    const vS = ctx.fs(ctx.clamp(rh * 0.36, 14, 17));
    const valW = Math.max(...vals.map((v) => tW(f2(v), vS, 'viz-value'))) + vS * 0.5;
    const nr = ctx.clamp(Math.min(rh * 0.2, fs * 0.5), 4, 9);
    const lab = vS * 0.35 + valW;
    const px0 = sx + nr + lab, px1 = sx + sw - nr - lab;
    const SX = ctx.linear([T.lo, T.hi], [px0, px1]);
    const mx = SX(mean);

    // 평균 줄기 + 위 받침 면
    const stW = ctx.clamp(nr * 2 + 6, 10, 22);
    const yS0 = gy, yS1 = ry(k - 1) + rh;
    const plinth = { x: sx, y: 0, w: sw, h: topH };
    const stem = { x: mx - stW / 2, y: topH - 1, w: stW, h: yS1 - topH + 1 };
    const face = ctx.focusFill(ctx.svg, { stem, plinth, side: 'top', r: 14, fillet: 10 }, { dir: 'y' });

    rows.forEach((r, i) => {
      const y = ry(i) + rh / 2;
      const g = ctx.el('g');
      ctx.el('line', { class: 'viz-hair', x1: sx, x2: mx - stW / 2 - 2, y1: y, y2: y }, g);
      ctx.el('line', { class: 'viz-hair', x1: mx + stW / 2 + 2, x2: sx + sw, y1: y, y2: y }, g);
      const x = SX(r.value);
      const onStem = Math.abs(x - mx) < stW / 2 - nr * 0.5;
      if (onStem) {
        ctx.el('circle', { class: 'viz-on-dot', cx: x, cy: y, r: nr * 0.55 }, g);
      } else {
        ctx.el('circle', { class: 'viz-node', cx: x, cy: y, r: nr }, g);
        ctx.el('circle', { class: 'viz-core', cx: x, cy: y, r: nr * 0.45 }, g);
      }
      // 값 글: 점 옆, 줄기와 안 겹치는 쪽
      if (rh >= vS * 1.02) {
        const right = onStem || x >= mx;
        const tx = onStem ? mx + stW / 2 + vS * 0.35 : right ? x + nr + vS * 0.35 : x - nr - vS * 0.35;
        ctx.text(g, f2(r.value), { x: tx, y, size: vS, cls: 'viz-value', anchor: right ? 'start' : 'end', keep: false });
      }
      dots.push(g);
    });

    // 받침 면 안 숫자
    const label = `${k}겹 검증 ${metric} 평균`;
    const sub = k > 1 ? `가장 낮은 ${f2(lo)} · 가장 높은 ${f2(hi)}` : undefined;
    const base = { box: face.vizPlinth, value: f2(mean), on: face, out: 'none', align: 'bl', kind: 'diagram', max: ctx.num(68) };
    let res = ctx.numberIn(ctx.svg, { ...base, label, sub, labelLines: 2 });
    if (!res.g) res = ctx.numberIn(ctx.svg, { ...base, min: ctx.fs(18) });
    // 영어 꼬리표(metricTag): 받침 안 자리가 이름과 겹칠 수 있어 그리지 않음
    void mTag;

    const e1 = ctx.enter(cells, { kind: 'fade', stagger: 10, duration: 300 });
    ctx.enter(vcells, { kind: 'fade', delay: Math.max(0, e1 - 200), stagger: 120, duration: 340 });
    ctx.enter(texts, { kind: 'fade', delay: 100, duration: 380 });
    const e3 = ctx.enter(face, { kind: 'grow', axis: 'y', delay: 160, duration: 560 });
    ctx.enter(res && res.g, { kind: 'fade', dy: 8, delay: e3 - 220, duration: 420 });
    ctx.enter(dots, { kind: 'fade', delay: e3 - 120, stagger: 90, duration: 320 });
  }
});
