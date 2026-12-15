/* 열 층을 행 인덱스로(stack)·되돌리기(unstack). 킷 v1.4 정밀 표식.
   왼쪽 넓은 표는 2단 열 이름(품목 캡슐 · 시간대 줄), 오른쪽 긴 표는 2단 행 인덱스(요일 캡슐 · 시간대 칸).
   옮겨 가는 시간대 줄 하나가 주인공: 가는 강조 줄기 끝 받침에 쌓은 뒤 행 수, 받침에서 그라디언트 관이 긴 표의 시간대 열로 넘어감.
   unstack은 아래쪽 점선 관으로 되돌림만 표시. 값 칸은 흰 면, 묶음은 가는 테 캡슐. */
VIZ.define({
  schema: { rows: { min: 1, max: 4, row: { label: 'text', values: 'list' } } },
  fields: { items: 'list', periods: 'list' },
  draw(ctx, d) {
    const { W, H } = ctx;
    const { rows, items, periods } = d;
    if (!Array.isArray(items) || !Array.isArray(periods) || items.length !== 2 || periods.length !== 2 || rows.some((r) => !Array.isArray(r.values) || r.values.length !== 4)) return ctx.empty('품목과 시간대별 수량 필요');
    const fs = ctx.fs(15), fsS = ctx.fs(14);
    const R = rows.length, P = periods.length, I = items.length;
    const nLong = R * P;
    const fmtV = (v) => (Number.isFinite(Number(v)) ? ctx.fmt(Number(v), { unit: false, digits: 1 }) : String(v));

    // 가로: 넓은 표 · 틈(받침) · 긴 표
    const LT = W * 0.4, G = W * 0.19, RT = W - LT - G;
    const lx0 = 0, rx0 = LT + G;
    const lIdx = LT * 0.17, lCol = (LT - lIdx) / (I * P);
    const rW = [RT * 0.2, RT * 0.24, RT * 0.28, RT * 0.28];
    const rX = rW.reduce((a, w, i) => (a.push(i ? a[i - 1] + rW[i - 1] : rx0), a), []);

    // 세로: 위 띠(품목 캡슐·관 넘어가는 자리) · 머리 줄 · 칸들 · 아래 이름
    const h0 = Math.min(fs * 2.3, H * 0.085), hh = Math.min(fs * 2.3, H * 0.09), capH = Math.min(fs * 3.1, H * 0.1);
    const chR = Math.min((H - h0 - hh - capH) / nLong, fs * 3.8);
    if (chR < fs * 1.02) return ctx.empty('판이 좁아 칸을 못 그림');
    const chL = Math.min(chR * 1.6, (H - h0 - hh - capH) / R);
    const blockH = h0 + hh + nLong * chR + capH;
    const top = Math.max(0, (H - blockH) / 2);
    const yH = top + h0;                       // 머리 줄(시간대 줄 · 긴 표 머리) 위끝
    const yR = yH + hh;                        // 긴 표 칸 시작
    const yL = yH + hh;                        // 넓은 표 칸 시작
    const gp = ctx.clamp(Math.min(lCol, chR) * 0.08, 2, 5);
    const rad = ctx.clamp(chR * 0.14, 3, 7);
    const vS = ctx.clamp(chR * 0.42, fs, fs * 1.45);
    const ah = ctx.fs(8);

    const caps = [], cells = [], labels = [], links = [], inFace = [];
    const box = (g, x, y, w, h, cls) => ctx.el('rect', { class: cls, x: x + gp, y: y + gp, width: Math.max(1, w - gp * 2), height: Math.max(1, h - gp * 2), rx: rad }, g);

    // 넓은 표: 품목 캡슐(1단 열 이름)
    items.forEach((it, k) => {
      const x = lx0 + lIdx + k * P * lCol, w = P * lCol;
      const g = ctx.el('g');
      box(g, x, top + h0 * 0.12, w, h0 * 0.88, 'viz-cap');
      ctx.text(g, it, { x: x + w / 2, y: top + h0 * 0.56, size: ctx.fs(16), cls: 'viz-label', anchor: 'middle', maxW: w - 6 });
      caps.push(g);
    });
    labels.push(ctx.text(ctx.svg, '요일', { x: lx0 + lIdx / 2, y: yH + hh / 2, size: fsS, cls: 'viz-tick', anchor: 'middle', maxW: lIdx }));

    // 넓은 표: 요일 줄과 값 칸
    rows.forEach((r, i) => {
      const y = yL + i * chL;
      labels.push(ctx.text(ctx.svg, r.label, { x: lx0 + lIdx / 2, y: y + chL / 2, size: ctx.fs(16), cls: 'viz-label', anchor: 'middle', maxW: lIdx }));
      r.values.forEach((v, j) => {
        const g = ctx.el('g'), x = lx0 + lIdx + j * lCol;
        box(g, x, y, lCol, chL, 'viz-box');
        ctx.text(g, fmtV(v), { x: x + lCol / 2, y: y + chL / 2, size: vS, cls: 'viz-in-value on-bg', anchor: 'middle', maxW: lCol - 6, keep: false });
        cells.push(g);
      });
    });

    // 주인공: 시간대 줄(줄기) + 틈 안 받침
    const stem = { x: lx0 + lIdx + gp, y: yH + gp, w: LT - lIdx - gp * 2, h: hh - gp * 2 };
    const pw = Math.min(G * 0.84, fs * 8.5), ph = Math.min(hh * 1.7, fs * 4.2);
    const plinth = { x: LT + (G - pw) / 2, y: yH + hh / 2 - ph / 2, w: pw, h: ph };
    const face = ctx.focusFill(ctx.svg, { stem, plinth, side: 'right', r: 12, fillet: 10 }, { dir: 'x' });
    periods.forEach((p, k) => items.forEach((_, it) => {
      const j = it * P + k, cx = lx0 + lIdx + (j + 0.5) * lCol, cy = yH + hh / 2;
      inFace.push(ctx.text(ctx.svg, p, { x: cx, y: cy, size: fsS, cls: 'viz-in-label ' + ctx.onClass(face, cx, cy), anchor: 'middle', maxW: lCol - 4, keep: false }));
    }));
    const num = ctx.numberIn(ctx.svg, { box: face.vizPlinth || plinth, value: nLong, unit: '행', on: face, align: 'center', kind: 'diagram', out: 'none', min: ctx.fs(16) });

    // 긴 표 머리 줄
    ['요일', '시간대', ...items].forEach((s, j) => {
      labels.push(ctx.text(ctx.svg, s, { x: rX[j] + rW[j] / 2, y: yH + hh / 2, size: j === 1 ? ctx.fs(16) : fsS, cls: j === 1 ? 'viz-label is-focus' : (j < 2 ? 'viz-tick' : 'viz-label'), anchor: 'middle', maxW: rW[j] - 4 }));
    });

    // 긴 표: 요일 캡슐(2단 행 인덱스 바깥), 시간대 옅은 강조 칸, 품목 값 칸
    rows.forEach((r, i) => {
      const y = yR + i * P * chR;
      const g = ctx.el('g');
      box(g, rX[0], y, rW[0], P * chR, 'viz-cap');
      ctx.text(g, r.label, { x: rX[0] + rW[0] / 2, y: y + P * chR / 2, size: ctx.fs(16), cls: 'viz-label', anchor: 'middle', maxW: rW[0] - 6 });
      caps.push(g);
      periods.forEach((p, k) => {
        const yy = y + k * chR;
        const gs = ctx.el('g');
        box(gs, rX[1], yy, rW[1], chR, 'viz-soft');
        ctx.text(gs, p, { x: rX[1] + rW[1] / 2, y: yy + chR / 2, size: fsS, cls: 'viz-label', anchor: 'middle', maxW: rW[1] - 6, keep: false });
        cells.push(gs);
        items.forEach((_, it) => {
          const gv = ctx.el('g'), x = rX[2 + it];
          box(gv, x, yy, rW[2 + it], chR, 'viz-box');
          ctx.text(gv, fmtV(r.values[it * P + k]), { x: x + rW[2 + it] / 2, y: yy + chR / 2, size: vS, cls: 'viz-in-value on-bg', anchor: 'middle', maxW: rW[2 + it] - 6, keep: false });
          cells.push(gv);
        });
      });
    });

    // stack 관: 받침 오른쪽 위에서 긴 표 시간대 열 머리로 넘어감
    const sx = plinth.x + plinth.w - 2, sy = plinth.y + plinth.h * 0.22;
    const tx = rX[1] + rW[1] / 2, ty = yH + gp;
    const arcY = top + h0 * 0.35;
    const stack = ctx.el('path', { class: 'viz-pipe', d: `M${sx},${sy}C${sx + G * 0.2},${arcY} ${tx},${arcY} ${tx},${ty - ah * 0.8}` });
    stack.style.stroke = ctx.focusStroke({ x1: sx, y1: 0, x2: tx, y2: 0, from: 's4', to: 's1' });
    stack.style.strokeWidth = 2.2;
    links.push(stack);
    links.push(ctx.arrowHead(ctx.svg, { x: tx, y: ty, dir: 'down', size: ah, cls: 'viz-arrow is-focus', fill: stack.style.stroke }));
    labels.push(ctx.text(ctx.svg, 'stack', { x: plinth.x + plinth.w / 2, y: plinth.y + plinth.h + fs * 0.95, size: fsS, cls: 'viz-label is-focus viz-mono', anchor: 'middle', maxW: G - 4 }));

    // unstack 관: 긴 표에서 넓은 표로 되돌리는 점선
    const uy = Math.min(yL + R * chL + fs * 1.2, yR + nLong * chR - chR * 0.5);
    const ux0 = rx0 - gp * 2, ux1 = LT + gp * 2;
    links.push(ctx.el('path', { class: 'viz-pipe r3 is-dash', d: `M${ux0},${uy}L${ux1 + ah * 0.8},${uy}` }));
    links.push(ctx.arrowHead(ctx.svg, { x: ux1, y: uy, dir: 'left', size: ah, cls: 'viz-arrow' }));
    labels.push(ctx.text(ctx.svg, 'unstack', { x: (ux0 + ux1) / 2, y: uy - fs * 0.75, size: fsS, cls: 'viz-tick viz-mono', anchor: 'middle', maxW: G - 4 }));

    // 아래 이름: 한글 풀이 + 모양 꼬리표
    const caption = (s1, s2, x, y, w) => {
      const w1 = ctx.measure(s1, { size: fsS, cls: 'viz-label' });
      labels.push(ctx.text(ctx.svg, s1, { x, y, size: fsS, cls: 'viz-label', anchor: 'start', maxW: w }));
      if (w1 + fs * 4 < w) labels.push(ctx.text(ctx.svg, s2, { x: x + w1 + fs * 0.6, y, size: fsS, cls: 'viz-tick viz-mono', anchor: 'start', maxW: w - w1 - fs * 0.6 }));
    };
    caption("넓은 표 wide", `(${R}, ${I * P})`, lx0 + lIdx + gp, yL + R * chL + fs * 1.2, LT - lIdx);
    caption("긴 표 long", `(${nLong}, ${I})`, rX[0] + gp, yR + nLong * chR + fs * 1.2, RT);

    const e1 = ctx.enter([...caps, ...cells], { kind: 'fade', delay: 40, stagger: Math.min(10, 260 / Math.max(1, cells.length)), duration: 300 });
    const e2 = ctx.enter(face, { kind: 'fade', delay: e1 - 160, duration: 460 });
    ctx.enter([...(num.g ? [num.g] : []), ...inFace], { kind: 'fade', delay: e2 - 200, dy: 6, duration: 360 });
    ctx.enter([...links, ...labels], { kind: 'fade', delay: e2 - 120, duration: 320 });
  }
});
