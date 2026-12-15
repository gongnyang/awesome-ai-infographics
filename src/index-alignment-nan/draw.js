/* 인덱스 정렬 덧셈(Series a + b). 킷 v1.4 정밀 표식.
   양옆 두 목록은 제 순서 그대로 흰 면 칸, 가운데 결과는 라벨 합집합을 정렬한 줄. 같은 라벨끼리 남색 관이 이어지고
   칸 안에 식(a + b)과 합. 한쪽에만 있는 라벨은 빈 짝 자리를 점선 칸으로 남기고, 고른 결측 줄 하나만 강조 면으로 NaN.
   다른 결측 줄은 점선 윤곽. */
VIZ.define({
  schema: { rows: { min: 1, max: 6, row: { label: 'text', value: 'num' } } },
  fields: { right: 'list' },
  draw(ctx, d) {
    const { W, H } = ctx;
    if (!Array.isArray(d.right) || !d.right.length || d.right.length > 6 || d.right.some((r) => !r || typeof r.label !== 'string' || !Number.isFinite(r.value))) return ctx.empty('두 재고 목록 필요');
    const fs = ctx.fs(15), fsS = ctx.fs(14);
    const inputs = [d.rows, d.right];
    const keys = [...new Set(inputs.flat().map((r) => r.label))].sort();
    const lookup = inputs.map((rows) => new Map(rows.map((r) => [r.label, r.value])));
    const missing = keys.filter((k) => lookup.some((m) => !m.has(k)));
    const target = missing.includes(d.focus) ? d.focus : missing[0];
    const fmtV = (v) => ctx.fmt(v, { unit: false, digits: 1 });

    // 자리: 양옆 입력 칸, 가운데 결과 줄
    const inW = ctx.clamp(W * 0.19, fs * 4.6, 210);
    const outW = ctx.clamp(W * 0.32, fs * 7, 330);
    const xL = 0, xR = W - inW, xO = (W - outW) / 2;
    const headH = fs * 3.1;
    const N = Math.max(keys.length, d.rows.length, d.right.length);
    const p = (H - headH) / N;
    const ch = Math.min(p * 0.7, fs * 3.4), fh = Math.min(p * 0.9, ch * 1.3);
    if (ch < fs * 1.35) return ctx.empty('판이 좁아 칸을 못 그림');
    const yK = (i) => headH + (i + 0.5) * p;
    const yIn = (i, n) => headH + (H - headH) / 2 + (i - (n - 1) / 2) * p;
    const rad = ctx.clamp(ch * 0.14, 3, 8);
    const vS = ctx.clamp(ch * 0.44, fs, fs * 1.6);
    const ah = ctx.fs(8);

    const cells = [], links = [], outs = [], labels = [], focusG = [];

    // 머리글: 한글 풀이 + 코드 꼬리표
    const head = (s1, s2, cx, strong) => {
      labels.push(ctx.text(ctx.svg, s1, { x: cx, y: fs * 0.9, size: ctx.fs(16), cls: strong ? 'viz-label is-focus' : 'viz-label', anchor: 'middle', maxW: inW + 20 }));
      labels.push(ctx.text(ctx.svg, s2, { x: cx, y: fs * 2.2, size: fsS, cls: 'viz-tick viz-mono', anchor: 'middle', maxW: inW + 20 }));
    };
    head('첫째 재고', 'a', xL + inW / 2, false);
    head('라벨별 합', 'a + b', W / 2, true);
    head('둘째 재고', 'b', xR + inW / 2, false);

    // 입력 칸: 흰 면, 라벨 + 수량
    const inCell = (r, x, cy) => {
      const g = ctx.el('g');
      ctx.el('rect', { class: 'viz-box', x, y: cy - ch / 2, width: inW, height: ch, rx: rad }, g);
      ctx.text(g, r.label, { x: x + fs * 0.8, y: cy, size: ctx.fs(16), cls: 'viz-label', anchor: 'start', maxW: inW * 0.45 });
      ctx.text(g, fmtV(r.value), { x: x + inW - fs * 0.8, y: cy, size: vS, cls: 'viz-in-value on-bg', anchor: 'end', maxW: inW * 0.5, keep: false });
      cells.push(g);
    };
    inputs.forEach((rows, side) => rows.forEach((r, i) => inCell(r, side ? xR : xL, yIn(i, rows.length))));

    // 결과 줄 자리
    const rowBox = (i) => {
      const h = keys[i] === target ? fh : ch;
      return { x: xO, y: yK(i) - h / 2, w: outW, h };
    };

    // 관: 같은 라벨끼리. 강조 줄로 들어오는 관만 그라디언트
    inputs.forEach((rows, side) => rows.forEach((r, i) => {
      const k = keys.indexOf(r.label), cy = yIn(i, rows.length), ey = yK(k);
      const x0 = side ? xR - 1 : xL + inW + 1;
      const x1 = side ? xO + outW + 2 : xO - 2;
      const mx = (x0 + x1) / 2;
      const tip = side ? x1 + ah * 0.8 : x1 - ah * 0.8;
      const line = ctx.el('path', { class: 'viz-pipe r2', d: `M${x0},${cy}C${mx},${cy} ${mx},${ey} ${tip},${ey}` });
      const hot = r.label === target;
      if (hot) line.style.stroke = ctx.focusStroke({ x1: x0, y1: 0, x2: x1, y2: 0 });
      links.push(line);
      links.push(ctx.arrowHead(ctx.svg, { x: x1, y: ey, dir: side ? 'left' : 'right', size: ah, cls: hot ? 'viz-arrow is-focus' : 'viz-arrow', fill: hot ? line.style.stroke : undefined }));
    }));

    // 빈 짝 자리: 결과 줄 바깥쪽에 점선 고리
    keys.forEach((k, i) => {
      [0, 1].forEach((side) => {
        if (lookup[side].has(k)) return;
        const cy = yK(i), rr = Math.min(ch * 0.2, fs * 0.55);
        const cx = side ? xO + outW + fs * 1.6 : xO - fs * 1.6;
        const g = ctx.el('g');
        ctx.el('circle', { class: 'viz-outline is-plan', cx, cy, r: rr }, g);
        ctx.el('path', { class: 'viz-pipe r4 is-dash', d: side ? `M${cx - rr},${cy}L${xO + outW + 3},${cy}` : `M${cx + rr},${cy}L${xO - 3},${cy}` }, g);
        outs.push(g);
      });
    });

    // 결과 줄: 라벨, 식, 합. 고른 결측 줄 하나만 강조 면
    const showExpr = outW >= fs * 12;
    let face = null;
    keys.forEach((k, i) => {
      const b = rowBox(i), cy = b.y + b.h / 2;
      const a = lookup[0].get(k), c = lookup[1].get(k);
      const nan = a === undefined || c === undefined;
      const expr = (a === undefined ? '없음' : fmtV(a)) + ' + ' + (c === undefined ? '없음' : fmtV(c));
      const val = nan ? 'NaN' : fmtV(a + c);
      if (k === target) {
        face = ctx.focusFill(ctx.svg, { ...b, r: rad + 3 }, { dir: 'x' });
        const on = (x) => ctx.onClass(face, x, cy);
        const room = outW * (showExpr ? 0.4 : 0.66);
        let bS = ctx.clamp(b.h * 0.62, fs * 1.2, ctx.num(44));
        const vw = ctx.measure(val, { size: bS, cls: 'viz-in-value' });
        if (vw > room) bS = Math.max(fs, bS * room / vw);
        focusG.push(ctx.text(ctx.svg, k, { x: b.x + fs * 0.9, y: cy, size: ctx.fs(17), cls: 'viz-in-label ' + on(b.x + fs), anchor: 'start', maxW: outW * 0.2 }));
        if (showExpr) focusG.push(ctx.text(ctx.svg, expr, { x: b.x + outW * 0.24, y: cy, size: fsS, cls: 'viz-in-label ' + on(b.x + outW * 0.3), anchor: 'start', maxW: outW * 0.4 }));
        focusG.push(ctx.text(ctx.svg, val, { x: b.x + b.w - fs * 0.8, y: cy, size: bS, cls: 'viz-in-value ' + on(b.x + b.w - fs), anchor: 'end', keep: false }));
        return;
      }
      const g = ctx.el('g');
      ctx.el('rect', { class: nan ? 'viz-outline is-plan' : 'viz-box is-lift', x: b.x, y: b.y, width: b.w, height: b.h, rx: rad }, g);
      ctx.text(g, k, { x: b.x + fs * 0.9, y: cy, size: ctx.fs(16), cls: 'viz-label', anchor: 'start', maxW: outW * 0.2 });
      if (showExpr) ctx.text(g, expr, { x: b.x + outW * 0.24, y: cy, size: fsS, cls: 'viz-tick', anchor: 'start', maxW: outW * 0.4, keep: false });
      ctx.text(g, val, { x: b.x + b.w - fs * 0.8, y: cy, size: vS, cls: nan ? 'viz-tick' : 'viz-in-value on-bg', anchor: 'end', maxW: outW * (showExpr ? 0.34 : 0.6), keep: false });
      outs.push(g);
    });

    const e1 = ctx.enter([...cells, ...labels], { kind: 'fade', delay: 40, stagger: 14, duration: 300 });
    const e2 = ctx.enter([...links, ...outs], { kind: 'fade', delay: e1 - 120, stagger: 12, duration: 320 });
    const e3 = face ? ctx.enter(face, { kind: 'fade', delay: e2 - 160, duration: 460 }) : e2;
    if (focusG.length) ctx.enter(focusG, { kind: 'fade', delay: e3 - 200, dy: 6, duration: 360 });
  }
});
