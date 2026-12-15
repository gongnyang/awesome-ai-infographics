/* 두 관측표의 결합 방향. 왼쪽 위에 원본 두 표(기온표·강수표), 그 아래 가로 결합 결과(구역 색인을 맞춘 n행 3열, 빈칸 없음).
   오른쪽은 세로 결합 결과(2n행 3열): 위 n행은 기온표, 아래 n행은 강수표에서 옴. 한쪽에만 있던 열의 칸은 점선 결측 칸.
   결측 두 묶음 옆 가는 괄호에서 강조 선이 모여 받침으로 들어가고, 받침 안에 결측 칸 수. 킷 v1.4 */
VIZ.define({
  schema: { rows: { min: 1, max: 5, row: { label: 'text', value: 'num', rain: 'num' } } },
  fields: { leftName: 'text?', rightName: 'text?', keyName: 'text?', aName: 'text?', bName: 'text?' },
  draw(ctx, d) {
    const { W, H, svg } = ctx;
    if (W < 240 || H < 160) return ctx.empty('판이 너무 작음');
    const str = (v, f) => (typeof v === 'string' && v.trim() ? v.trim() : f);
    const L = str(d.leftName, '기온표'), R = str(d.rightName, '강수표');
    const K = str(d.keyName, '구역'), A = str(d.aName, '기온'), B = str(d.bName, '강수');
    const rows = d.rows.map((r) => ({ k: String(r.label), a: r.value, b: r.rain }));
    const n = rows.length;
    const ts = ctx.fs(14), hs = ctx.fs(17);
    const vf = (v) => (Number.isFinite(v) ? ctx.fmt(v, { unit: false, format: Math.abs(v) >= 1e4 ? 'compact' : 'number' }) : '–');
    const narrow = W < 560 || H < 340;
    const marks = [], texts = [], pipes = [];

    // 판 나누기: 왼쪽(원본 + 가로 결합), 오른쪽(세로 결합 + 받침)
    const gapB = ctx.clamp(W * 0.045, 14, 56);
    const lw = narrow ? W * 0.4 : W * 0.38;
    const rx0 = lw + gapB, rw = W - rx0;
    const headH = hs * 1.25 + ts * 1.6;

    const head = (x, y, name, tag, maxW, focus) => {
      const g = ctx.el('g');
      const t = ctx.text(g, name, { x, y: y + hs * 0.6, size: hs, cls: 'viz-label' + (focus ? ' is-focus' : ''), weight: 700, maxW, keep: false });
      if (tag && maxW - t.vizW - ts > ctx.measure(tag, { size: ts, cls: 'viz-tick' })) ctx.text(g, tag, { x: x + t.vizW + ts * 0.6, y: y + hs * 0.6, size: ts, cls: 'viz-tick viz-mono', keep: false });
      texts.push(g);
    };

    // 표 한 장: 셀마다 칸. miss 칸은 점선, src 꼬리표는 줄 왼쪽 밖
    const table = (x, y, w, colW, rh, gaps, data, opt = {}) => {
      const cs = ctx.fs(ctx.clamp(rh * 0.44, 14, 17));
      const xs = [x];
      for (let j = 1; j < colW.length; j++) xs.push(xs[j - 1] + colW[j - 1] + gaps[j - 1]);
      if (opt.cols) {
        opt.cols.forEach((c, j) => texts.push(ctx.text(svg, c, { x: xs[j] + colW[j] / 2, y: y - ts * 0.75, size: ts, cls: 'viz-tick', anchor: 'middle', maxW: colW[j] + gaps[Math.min(j, gaps.length - 1)], keep: false })));
      }
      const cells = [];
      data.forEach((row, i) => {
        const yy = y + i * (rh + 3);
        row.forEach((c, j) => {
          if (c === null) return;
          const g = ctx.el('g');
          if (c.miss) {
            ctx.el('rect', { class: 'viz-outline is-plan', x: xs[j] + 0.75, y: yy + 0.75, width: colW[j] - 1.5, height: rh - 1.5, rx: Math.min(7, rh / 3) }, g);
            ctx.text(g, 'NaN', { x: xs[j] + colW[j] / 2, y: yy + rh / 2, size: ts, cls: 'viz-tick viz-mono', anchor: 'middle', maxW: colW[j] - 6, keep: false });
          } else {
            ctx.el('rect', { class: 'viz-box', x: xs[j], y: yy, width: colW[j], height: rh, rx: Math.min(7, rh / 3) }, g);
            ctx.text(g, c.s, { x: xs[j] + colW[j] / 2, y: yy + rh / 2, size: cs, cls: j === 0 ? 'viz-label' : 'viz-value', weight: j === 0 ? 500 : 700, anchor: 'middle', maxW: colW[j] - 8, keep: false });
          }
          marks.push(g);
          cells.push({ i, j, x: xs[j], y: yy, w: colW[j], h: rh, miss: !!c.miss });
        });
      });
      return { xs, cells, bottom: y + data.length * (rh + 3) - 3 };
    };
    const cell = (s) => ({ s });
    const MISS = { miss: true };

    // 왼쪽 위: 원본 두 표(좁은 판에서는 뺌)
    let ly = 0;
    if (!narrow) {
      const sw = (lw - ts * 1.2) / 2;
      const srh = ctx.clamp((H * 0.36 - headH - ts * 1.6) / n - 3, ts * 1.7, 34);
      [[L, 'a'], [R, 'b']].forEach(([nm, f], s) => {
        const x = s * (sw + ts * 1.2);
        head(x, 0, nm, '', sw, false);
        const cw = [(sw - 3) * 0.5, (sw - 3) * 0.5];
        table(x, headH, sw, cw, srh, [3], rows.map((r) => [cell(r.k), cell(vf(r[f]))]), { cols: [K, f === 'a' ? A : B] });
      });
      ly = headH + n * (srh + 3) + ctx.clamp(H * 0.07, ts * 1.4, 40);
    }

    // 왼쪽 아래: 가로 결합
    head(0, ly, '가로 결합', 'axis=1', lw, false);
    const lTop = ly + headH;
    const rhL = ctx.clamp((H - lTop) / n - 3, ts * 1.7, narrow ? 44 : 56);
    const cwL = [(lw - 6) * 0.3, (lw - 6) * 0.35, (lw - 6) * 0.35];
    table(0, lTop, lw, cwL, rhL, [3, 3], rows.map((r) => [cell(r.k), cell(vf(r.a)), cell(vf(r.b))]), { cols: [K, A, B] });

    // 오른쪽: 세로 결합(2n행)
    head(rx0, 0, '세로 결합', 'axis=0', rw, true);
    const rTop = headH;
    const gapMid = ctx.clamp(n * 0.6 * ts, ts * 0.9, ts * 1.6);  // 두 원본 사이 틈
    const rhR = ctx.clamp((H - rTop - gapMid) / (2 * n) - 3, ts * 1.55, 60);
    const brG = ctx.clamp(rw * 0.035, 8, 16);
    const plW = ctx.clamp(rw * 0.36, 96, 200);
    const tw = rw - plW - brG * 2.6;
    const gapBA = brG * 1.6;  // 기온 열과 강수 열 사이: 아래 결측 묶음의 괄호 자리
    const cwR = [(tw - 3 - gapBA) * 0.32, (tw - 3 - gapBA) * 0.34, (tw - 3 - gapBA) * 0.34];
    const dataR = rows.map((r) => [cell(r.k), cell(vf(r.a)), MISS]).concat(rows.map((r) => [cell(r.k), MISS, cell(vf(r.b))]));
    // 위 n행과 아래 n행 사이에 틈을 두려고 두 번 그림
    const T1 = table(rx0, rTop, tw, cwR, rhR, [3, gapBA], dataR.slice(0, n), { cols: [K, A, B] });
    const yB0 = T1.bottom + gapMid;
    const T2 = table(rx0, yB0, tw, cwR, rhR, [3, gapBA], dataR.slice(n));
    // 출처 꼬리표: 틈 가운데
    if (gapMid >= ts * 1.2) texts.push(ctx.text(svg, `위 ${L} · 아래 ${R}`, { x: rx0, y: T1.bottom + gapMid / 2 + 1, size: ts, cls: 'viz-tick', maxW: tw, keep: false }));

    // 결측 묶음 괄호와 받침
    const missTop = T1.cells.filter((c) => c.miss), missBot = T2.cells.filter((c) => c.miss);
    const nMiss = missTop.length + missBot.length;
    let face = null, res = null;
    if (nMiss) {
      const xR = rx0 + tw;  // 표 오른쪽 끝
      const bx1 = xR + brG;  // 위 묶음 괄호(강수 열 오른쪽)
      const bx2 = T1.xs[2] - gapBA / 2;  // 아래 묶음 괄호(기온·강수 열 사이)
      const plX = bx1 + brG * 1.6, plWr = W - plX;
      const yA1 = missTop.length ? missTop[0].y + rhR / 2 : 0, yA2 = missTop.length ? missTop[missTop.length - 1].y + rhR / 2 : 0;
      const yC1 = missBot.length ? missBot[0].y + rhR / 2 : 0, yC2 = missBot.length ? missBot[missBot.length - 1].y + rhR / 2 : 0;
      const plH = ctx.clamp(Math.min(rhR * 2.4, (yC2 - yA1) * 0.7 || rhR * 2.4), ts * 3, 110);
      const plY = ctx.clamp((T1.bottom + yB0) / 2 - plH / 2, rTop, H - plH);
      const st = (x1, y1, x2, y2) => ctx.focusStroke({ x1, y1, x2, y2 });
      const pipe = (dd, s, w = '2.5px') => { const p = ctx.el('path', { class: 'viz-pipe', d: dd, fill: 'none' }); p.style.stroke = s; p.style.strokeWidth = w; pipes.push(p); return p; };
      if (missTop.length) {
        missTop.forEach((c) => { const l = ctx.el('line', { class: 'viz-pipe r3', x1: c.x + c.w + 1, y1: c.y + rhR / 2, x2: bx1, y2: c.y + rhR / 2 }); l.style.strokeWidth = '1.25px'; pipes.push(l); });
        pipes.push(ctx.el('line', { class: 'viz-pipe r2', x1: bx1, y1: yA1, x2: bx1, y2: yA2 }));
        const m = (yA1 + yA2) / 2, ty = plY + plH * 0.3;
        pipe(`M${bx1},${m} C${(bx1 + plX) / 2},${m} ${(bx1 + plX) / 2},${ty} ${plX + 2},${ty}`, st(bx1, 0, plX, 0));
      }
      if (missBot.length) {
        missBot.forEach((c) => { const l = ctx.el('line', { class: 'viz-pipe r3', x1: c.x + c.w + 1, y1: c.y + rhR / 2, x2: bx2, y2: c.y + rhR / 2 }); l.style.strokeWidth = '1.25px'; pipes.push(l); });
        pipes.push(ctx.el('line', { class: 'viz-pipe r2', x1: bx2, y1: yC1, x2: bx2, y2: yC2 }));
        // 괄호 아래 끝에서 표 아래로 빠져 받침으로
        const yU = Math.min(H - 2, T2.bottom + ctx.clamp(H * 0.025, 5, 12)), ty = plY + plH * 0.72, r = 8;
        pipe(`M${bx2},${yC2} V${yU - r} Q${bx2},${yU} ${bx2 + r},${yU} H${bx1 - r} C${(bx1 + plX) / 2},${yU} ${(bx1 + plX) / 2},${ty} ${plX + 2},${ty}`, st(bx2, 0, plX, 0));
      }
      face = ctx.focusFill(svg, { x: plX, y: plY, w: plWr, h: plH, r: 14 }, { dir: 'x' });
      const base = { box: { x: plX, y: plY, w: plWr, h: plH }, value: nMiss, unit: '칸', on: face, out: 'none', kind: 'diagram', min: ctx.fs(18), align: 'center' };
      const tries = plH >= ts * 4.2 ? [{ label: '결측으로 채운 칸', labelLines: 2 }, { label: '결측' }, {}] : [{}];
      for (let i = 0; i < tries.length; i += 1) {
        res = ctx.numberIn(svg, { ...base, ...tries[i], shrink: false });
        if (res.g && (i === tries.length - 1 || res.size >= plH * 0.4)) break;
        if (res.g) { res.g.remove(); res = null; }
      }
    }

    const e1 = ctx.enter(marks, { kind: 'fade', stagger: 10, duration: 280 });
    ctx.enter(texts, { kind: 'fade', delay: 60, duration: 340 });
    ctx.enter(pipes, { kind: 'fade', delay: e1 * 0.6, duration: 360 });
    const e2 = ctx.enter(face, { kind: 'fade', dx: -8, delay: e1 * 0.8, duration: 520 });
    ctx.enter(res && res.g, { kind: 'fade', dy: 6, delay: e2 - 200, duration: 400 });
  }
});
