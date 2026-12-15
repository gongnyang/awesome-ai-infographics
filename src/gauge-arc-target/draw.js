/* 반원 게이지(가는 호): 왼쪽 끝 0에서 위로 돌아 오른쪽 끝 최댓값까지 가는 옅은 트랙과 바깥 가는 눈금.
   값까지 찬 호만 조금 두꺼운 강조 선(끝은 둥글고 흰 점), 값에서 목표까지 남은 틈은 점선 호, 목표 자리에 호를 가로지르는 눈금과 목표값. 바늘 없음.
   호 안쪽 가운데에 이름·목표까지 남은 차이·값을 한 덩어리로. 킷 v1.4 */
VIZ.define({
  schema: {},
  fields: { value: 'num', target: 'num?', label: 'text?', sub: 'text?', targetLabel: 'text?', digits: 'num?' },
  draw(ctx, d) {
    const { W, H, narrow } = ctx;
    if (W < 100 || H < 80) return ctx.empty('그릴 자리가 너무 좁음');
    const lo = d.min !== undefined ? d.min : 0, hi = d.max !== undefined ? d.max : 100;
    if (!(hi > lo)) return ctx.empty('눈금 범위가 맞지 않음(max가 min보다 커야 함)');
    const unit = d.unit === undefined ? '%' : String(d.unit);
    const digits = d.digits !== undefined ? d.digits : (Number.isInteger(d.value) ? 0 : 1);
    const val = d.value, hasT = d.target !== undefined;
    const tgt = hasT ? d.target : null;
    const f = (v) => ctx.clamp((v - lo) / (hi - lo), 0, 1);
    const PI = Math.PI;
    const fmtV = (v, dg) => ctx.fmt(v, { unit, digits: dg === undefined ? digits : dg });

    const sMin = Math.ceil(11.5 / (ctx.scale || 1));
    const ts = Math.max(ctx.fs(narrow ? 18 : 15), sMin), tls = Math.max(ctx.fs(narrow ? 19 : 17), sMin);
    const tText = hasT ? (d.targetLabel !== undefined ? d.targetLabel : '목표 ' + fmtV(tgt, Number.isInteger(tgt) ? 0 : 1)) : '';
    const TST = { size: tls, cls: 'viz-label is-focus', weight: 650 };
    const tW1 = hasT ? ctx.measure(tText, TST) : 0;
    const tW2 = hasT ? Math.max(...tText.split(/\s+/).map((w) => ctx.measure(w, TST))) : 0;
    let tW = tW1, tLines = 1;

    // 크기: 반원 지름이 판 폭에, 반지름 + 아래 끝 이름이 판 높이에. 목표 이름이 판 밖으로 나가면 왼쪽으로 옮기고 그래도 안 되면 줄임
    const botM = ts * 1.9;
    const phT = hasT ? PI * (1 - f(tgt)) : 0;
    const tickOut = ctx.clamp(H * 0.035, 6, 16), gapL = tls * 0.4;
    let R = Math.min(H - botM - 4, W / 2 - 4);
    let cx = W / 2;
    const cy = () => H - botM;
    const labelEnd = (r, x) => {
      const ex = x + (r + tickOut + gapL) * Math.cos(phT), ey = cy() - (r + tickOut + gapL) * Math.sin(phT);
      const right = Math.cos(phT) >= 0;
      return { ex, ey, x1: right ? ex + tW : ex, x0: right ? ex : ex - tW, top: ey - tls * 0.7 };
    };
    const fitR = () => {
      let r = Math.min(H - botM - 4, W / 2 - 4), x = W / 2;
      for (let it = 0; it < 40 && hasT; it++) {
        const e = labelEnd(r, x);
        const overR = e.x1 - W, overL = -e.x0, overT = -(e.top - (tLines - 1) * tls * 0.62);
        if (overR <= 0 && overL <= 0 && overT <= 0) break;
        if (overR > 0 && x - r - overR >= 0) { x -= overR; continue; }
        if (overL > 0 && x + r + overL <= W) { x += overL; continue; }
        r *= 0.97;
      }
      return [r, x];
    };
    [R, cx] = fitR();
    // 한 줄 목표 이름 때문에 반지름이 8% 넘게 줄면 두 줄로 접음
    if (hasT && tW2 < tW1 && R < Math.min(H - botM - 4, W / 2 - 4) * 0.92) { tW = tW2; tLines = 2; [R, cx] = fitR(); }
    const CY = cy();
    // 두께: 트랙은 가는 선, 찬 호는 그 2배
    const tw = ctx.clamp(R * 0.035, 4, 10), fw = tw * 2.1;
    const rm = R - fw / 2, th = fw, ri = R - fw;
    const P = (r, ph) => [cx + r * Math.cos(ph), CY - r * Math.sin(ph)];
    const arcD = (r, a0, a1) => { const [x0, y0] = P(r, a0), [x1, y1] = P(r, a1); return `M${x0},${y0}A${r} ${r} 0 0 1 ${x1},${y1}`; };
    const phV = PI * (1 - f(val));
    const marks = [], late = [];
    // 트랙(최댓값까지): 가는 옅은 호
    const trk = ctx.el('path', { class: 'viz-pipe r5', d: arcD(rm, PI, 0) });
    trk.style.strokeWidth = tw + 'px';
    marks.push(trk);
    // 바깥 가는 눈금(10칸)
    if (R > ctx.fs(60)) {
      for (let i = 0; i <= 10; i++) {
        const ph = PI * (1 - i / 10), r0 = R + tw * 0.6, r1 = r0 + (i % 5 === 0 ? tw * 1.6 : tw * 0.9);
        const [x0, y0] = P(r0, ph), [x1, y1] = P(r1, ph);
        marks.push(ctx.el('line', { class: 'viz-hair', x1: x0, y1: y0, x2: x1, y2: y1 }));
      }
    }
    // 남은 틈: 값 → 목표(점선 호)
    let gapFace = null;
    if (hasT && f(tgt) > f(val)) {
      gapFace = ctx.el('path', { class: 'viz-pipe r2 is-dash', d: arcD(rm, phV, phT) });
      gapFace.style.strokeWidth = Math.max(1.5, tw * 0.3) + 'px';
    }
    // 값까지 찬 호(강조 선, 끝 둥글게 + 흰 점)
    let face = null;
    if (f(val) > 0) {
      const g = ctx.el('g');
      const capA = fw / 2 / rm, a1 = Math.min(PI - capA * 1.01, phV + capA);
      const [ex, ey] = P(rm, phV);
      const arc = ctx.el('path', { class: 'viz-pipe', d: arcD(rm, PI - capA, a1) }, g);
      arc.style.strokeWidth = fw + 'px';
      arc.style.strokeLinecap = 'round';
      arc.style.stroke = ctx.focusStroke({ x1: cx - rm, y1: CY, x2: ex, y2: ey, from: 's2', to: 's4' });
      if (f(val) < 1) ctx.el('circle', { class: 'viz-on-dot', cx: ex, cy: ey, r: fw * 0.22 }, g);
      face = g;
    }

    // 목표 눈금: 호를 가로지르는 짧은 막대 + 끝에 목표값
    const tickG = [];
    if (hasT) {
      const [ax, ay] = P(ri - tickOut * 0.4, phT), [bx, by] = P(R + tickOut, phT);
      const tk = ctx.el('line', { class: 'viz-axis', x1: ax, y1: ay, x2: bx, y2: by });
      tk.style.strokeWidth = '2px';
      tk.style.strokeLinecap = 'round';
      tickG.push(tk);
      const e = labelEnd(R, cx);
      tickG.push(ctx.text(ctx.svg, tText, { x: e.ex, y: e.ey - (tLines - 1) * tls * 0.62, size: tls, cls: 'viz-label is-focus', anchor: Math.cos(phT) >= 0 ? 'start' : 'end', weight: 650, maxW: tW + 2, lines: tLines, keep: false }));
    }
    // 양 끝 눈금값(호 아래)
    const endV = (v) => ctx.fmt(v, { unit, digits: Number.isInteger(v) ? 0 : 1 });
    late.push(ctx.text(ctx.svg, endV(lo), { x: cx - rm, y: CY + ts * 1.15, size: ts, cls: 'viz-tick', anchor: 'middle' }));
    late.push(ctx.text(ctx.svg, endV(hi), { x: cx + rm, y: CY + ts * 1.15, size: ts, cls: 'viz-tick', anchor: 'middle' }));

    // 값: 호 안쪽 반원에 드는 가장 큰 사각에 넣고 가운데로 옮김
    const gap = hasT ? tgt - val : 0;
    const gu = unit === '%' ? '%p' : unit;
    const sub = d.sub !== undefined ? d.sub : hasT ? (gap > 0 ? `목표까지 ${ctx.fmt(gap, { unit: gu, digits: Number.isInteger(gap) ? 0 : 1 })} 남음` : gap < 0 ? `목표보다 ${ctx.fmt(-gap, { unit: gu, digits: Number.isInteger(gap) ? 0 : 1 })} 높음` : '목표 도달') : undefined;
    const rin = ri * 0.9;
    const nh = rin * 0.86, nw = Math.min(2 * Math.sqrt(Math.max(0, rin * rin - (nh * 0.55) ** 2)), nh * 2.6);
    const nbox = { x: cx - nw / 2, y: CY - nh, w: nw, h: nh };
    const nmin = Math.max(sMin * 1.3, ctx.fs(28));
    let res = ctx.numberIn(ctx.svg, { box: nbox, value: val, unit, digits, label: d.label, sub, align: 'center', out: 'none', max: nh * 0.62, min: nmin });
    if (!res.g) res = ctx.numberIn(ctx.svg, { box: nbox, value: val, unit, digits, align: 'center', out: 'none', max: nh * 0.8, min: sMin * 1.2 });
    let numNode = null;
    if (res.g) numNode = res.g.querySelector('.viz-num tspan') || res.g.querySelector('.viz-num');
    else late.push(ctx.text(ctx.svg, fmtV(val), { x: cx, y: CY - ts, size: Math.max(sMin, ctx.fs(28)), cls: 'viz-value is-focus', anchor: 'middle' }));

    // 짧은 등장: 트랙 → 찬 호 → 틈·눈금 → 값(세기)
    ctx.enter(marks, { kind: 'fade', duration: 300 });
    if (face) ctx.enter(face, { kind: 'fade', delay: 150, duration: 450 });
    if (gapFace) ctx.enter(gapFace, { kind: 'fade', delay: 450, duration: 320 });
    ctx.enter(tickG, { kind: 'fade', delay: 480, duration: 320 });
    if (res.g) ctx.enter(res.g, { kind: 'fade', delay: 250, duration: 320 });
    if (numNode) { numNode.setAttribute('data-value', val); ctx.enter(numNode, { kind: 'count', delay: 250, duration: 750, format: (v) => ctx.fmt(v, { unit: false, digits }) }); }
    ctx.enter(late, { kind: 'fade', delay: 300, duration: 300 });
  }
});
