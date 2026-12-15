/* NumPy 브로드캐스팅: 두 배열을 결과 모양까지 늘린 판 둘 + 결과 판을 한 줄로. 원래 칸은 흰 면 + 가는 테, 늘어나서 생긴 칸은
   점선 테만(값은 옅게), 늘어나는 방향은 판 옆 남색 가는 화살표. 강조는 늘어나는 배열의 원래 칸 하나만 칠함.
   결과 칸은 옅은 톤 캡슐. 강조 사례 1개를 크게, 나머지 사례는 아래 줄에 작게. 안 맞는 사례는 결과 자리에 안 맞는 축.
   코드 이름·모양은 판 아래 작은 꼬리표. 킷 v1.4 정밀 표식 */
VIZ.define({
  schema: { rows: { min: 1, max: 3, row: { label: 'text', a: 'any', b: 'any' } } },
  draw(ctx, d) {
    const { W, H } = ctx;
    const fs = ctx.fs(15);
    const CAP = 6;
    const rad = parseFloat(ctx.css('--mark-radius')) || 0;
    const val = (x) => {
      const n = typeof x === 'number' ? x : (typeof x === 'string' && x.trim() !== '' ? Number(x) : NaN);
      return Number.isFinite(n) ? n : null;
    };
    // 배열 → {nd, shape, m(2차원 값), s2(두 축으로 본 모양)}
    const toArr = (x) => {
      if (Array.isArray(x) && x.length && x.some(Array.isArray)) {
        const rs = x.slice(0, CAP).map((r) => (Array.isArray(r) ? r : [r]));
        const nc = Math.min(CAP, Math.max(1, ...rs.map((r) => r.length)));
        const m = rs.map((r) => Array.from({ length: nc }, (_, j) => val(r[j])));
        return { nd: 2, shape: [m.length, nc], m, s2: [m.length, nc] };
      }
      if (Array.isArray(x)) {
        const v = x.slice(0, CAP).map(val);
        return v.length ? { nd: 1, shape: [v.length], m: [v], s2: [1, v.length] } : null;
      }
      const v = val(x);
      return v === null ? null : { nd: 0, shape: [], m: [[v]], s2: [1, 1] };
    };
    const shp = (s) => (s.length === 0 ? '()' : s.length === 1 ? `(${s[0]},)` : `(${s.join(', ')})`);
    const cases = d.rows.map((r) => {
      const A = toArr(r.a), B = toArr(r.b);
      if (!A || !B) return null;
      const nd = Math.max(A.nd, B.nd);
      // 끝 축부터 맞춰 봄
      let bad = -1;
      for (let k = 1; k >= 0; k--) {
        const x = A.s2[k], y = B.s2[k];
        if (x !== y && x !== 1 && y !== 1) { bad = k; break; }
      }
      const R = [Math.max(A.s2[0], B.s2[0]), Math.max(A.s2[1], B.s2[1])];
      const rshape = nd === 2 ? R : nd === 1 ? [R[1]] : [];
      return { label: r.label, A, B, bad, R, rshape };
    }).filter(Boolean);
    if (!cases.length) return ctx.empty('배열 a, b를 읽지 못함');
    let fi = ctx.focus(cases, d.focus, { fallback: 0 });
    if (fi < 0) fi = 0;
    const main = cases[fi];
    const rest = cases.filter((_, i) => i !== fi);

    const heads = [], headVals = [], faces = [], ghosts = [], reals = [], results = [], tags = [];

    // 한 사례를 box 안에 그림. big이면 강조 사례(늘어난 칸에 옅은 강조 면)
    function drawCase(c, box, big) {
      const head = big ? 0 : fs * 1.7;
      const tagS = big ? ctx.fs(16) : fs;
      const tagH = tagS * 2.1;
      const opW = ctx.clamp(box.w * 0.06, fs * 1.6, fs * 3.4);
      const pw = (box.w - opW * 2) / 3;
      const gy = box.y + head, gh = box.h - head - tagH;
      if (pw < fs * 2 || gh < fs * 1.2) return;
      if (!big) tags.push(ctx.text(ctx.svg, c.label, { x: box.x, y: box.y + head * 0.42, size: fs, cls: 'viz-label', maxW: box.w }));
      const err = c.bad >= 0;
      const views = err
        ? [{ X: c.A, s: c.A.s2 }, { X: c.B, s: c.B.s2 }]
        : [{ X: c.A, s: c.R }, { X: c.B, s: c.R }];
      const rowsN = Math.max(...views.map((v) => v.s[0])), colsN = Math.max(...views.map((v) => v.s[1]));
      let cw = pw / colsN, ch = gh / rowsN;
      cw = Math.min(cw, ch * 2.4);
      ch = Math.min(ch, cw * (big ? 1.05 : 1.2));
      const gap = ctx.clamp(Math.min(cw, ch) * 0.07, 1.5, 5);
      const vS = big ? ctx.clamp(ch * 0.42, fs, fs * 1.9) : fs;
      const px = (i) => box.x + i * (pw + opW);
      // 판과 꼬리표를 한 덩어리로 box 세로 가운데에
      const midY = gy + (gh - ch * rowsN) / 2 + ch * rowsN / 2;
      const tagY = midY + ch * rowsN / 2 + tagH * 0.55;
      const gridAt = (i, s) => ({ x: px(i) + (pw - cw * s[1]) / 2, y: midY - ch * s[0] / 2 });
      const putVal = (g, v, b, cls, size) => {
        if (v === null) return null;
        const t = ctx.fmt(v, { unit: false, digits: 1 });
        if (ctx.measure(t, { size, cls: 'viz-in-value' }) > b.w - 6 || b.h < size * 1.1) return null;
        return ctx.text(g, t, { x: b.x + b.w / 2, y: b.y + b.h / 2, size, cls, anchor: 'middle', keep: false });
      };
      const cellBox = (o, i, j) => ({ x: o.x + j * cw + gap / 2, y: o.y + i * ch + gap / 2, w: cw - gap, h: ch - gap });

      // 입력 판 둘
      views.forEach((v, k) => {
        const o = gridAt(k, v.s), X = v.X, r0 = X.s2[0], c0 = X.s2[1];
        // 늘어난 칸 덩어리: 오른쪽(원래 행 안), 아래(전체 열)
        // 늘어나는 방향: 판 오른쪽 옆(아래로) · 판 아래(오른쪽으로) 남색 가는 화살표
        if (!err && big) {
          const opS0 = ctx.clamp(opW * 0.62, fs, fs * 2.4);
          const ax0 = o.x + v.s[1] * cw + fs * 0.5, opL = px(k) + pw + opW / 2 - opS0 * 0.4;
          if (r0 < v.s[0] && opL - ax0 >= 8) {
            const ax = ax0, y1 = o.y + r0 * ch * 0.5, y2 = o.y + v.s[0] * ch - gap;
            const ah = ctx.el('g');
            ctx.el('circle', { class: 'viz-dot-on', cx: ax, cy: y1, r: 3 }, ah);
            const hd = ctx.arrowHead(ah, { x: ax, y: y2, dir: 'down', size: 9 });
            ctx.el('path', { class: 'viz-pipe r2', d: `M${ax},${y1} L${ax},${y2 - hd.vizLen}` }, ah);
            faces.push(ah);
          }
          if (c0 < v.s[1]) {
            const ay = o.y + v.s[0] * ch + gap * 2, x1 = o.x + c0 * cw * 0.5, x2 = o.x + v.s[1] * cw - gap;
            const ah = ctx.el('g');
            ctx.el('circle', { class: 'viz-dot-on', cx: x1, cy: ay, r: 3 }, ah);
            const hd = ctx.arrowHead(ah, { x: x2, y: ay, dir: 'right', size: 9 });
            ctx.el('path', { class: 'viz-pipe r2', d: `M${x1},${ay} L${x2 - hd.vizLen},${ay}` }, ah);
            faces.push(ah);
          }
        }
        // 늘어나는 배열의 원래 칸: 진한 강조 면 하나(옅은 칸이 여기서 뻗어 나감)
        const src = !err && big && (r0 < v.s[0] || c0 < v.s[1]);
        let face = null;
        if (src) {
          face = ctx.focusFill(ctx.svg, { x: o.x + gap / 2, y: o.y + gap / 2, w: c0 * cw - gap, h: r0 * ch - gap, r: Math.max(rad, gap * 1.4) }, { dir: c0 >= r0 ? 'x' : 'y' });
          heads.push(face);
        }
        for (let i = 0; i < v.s[0]; i++) for (let j = 0; j < v.s[1]; j++) {
          const ghost = i >= r0 || j >= c0;
          const b = cellBox(o, i, j);
          const x = X.m[r0 === 1 ? 0 : i][c0 === 1 ? 0 : j];
          const g = ctx.el('g');
          if (ghost) {
            ctx.el('rect', { class: 'viz-outline is-plan', x: b.x, y: b.y, width: b.w, height: b.h, rx: rad }, g);
            putVal(g, x, b, 'viz-in-value viz-value', vS);
            ghosts.push(g);
          } else if (face) {
            putVal(g, x, b, 'viz-in-value ' + ctx.onClass(face, b.x + b.w / 2, b.y + b.h / 2), ctx.fs(vS * 1.12));
            headVals.push(g);
          } else {
            ctx.el('rect', { class: 'viz-box', x: b.x + 0.5, y: b.y + 0.5, width: b.w - 1, height: b.h - 1, rx: rad }, g);
            putVal(g, x, b, 'viz-in-value on-bg', vS);
            reals.push(g);
          }
        }
        // 꼬리표: 코드 이름과 모양
        const name = k === 0 ? 'a' : 'b';
        const grow = !err && (X.s2[0] !== c.R[0] || X.s2[1] !== c.R[1]);
        const t = grow && big ? `${name}  ${shp(X.shape)} → ${shp(c.rshape)}` : `${name}  ${shp(X.shape)}`;
        tags.push(ctx.text(ctx.svg, t, { x: px(k) + pw / 2, y: tagY, size: tagS, cls: grow && big ? 'viz-label is-focus' : 'viz-tick', anchor: 'middle', maxW: pw + opW * 0.8 }));
      });
      // 기호
      const opS = ctx.clamp(opW * 0.62, fs, fs * 2.4);
      ['+', err ? '≠' : '='].forEach((s, k) => {
        tags.push(ctx.text(ctx.svg, s, { x: px(k) + pw + opW / 2, y: midY, size: opS, cls: 'viz-label', anchor: 'middle', keep: false }));
      });
      // 결과 판
      if (!err) {
        const o = gridAt(2, c.R);
        for (let i = 0; i < c.R[0]; i++) for (let j = 0; j < c.R[1]; j++) {
          const a = c.A.m[c.A.s2[0] === 1 ? 0 : i][c.A.s2[1] === 1 ? 0 : j];
          const b2 = c.B.m[c.B.s2[0] === 1 ? 0 : i][c.B.s2[1] === 1 ? 0 : j];
          const b = cellBox(o, i, j);
          const g = ctx.el('g');
          ctx.el('rect', { class: 'viz-cap', x: b.x + 0.5, y: b.y + 0.5, width: b.w - 1, height: b.h - 1, rx: rad }, g);
          putVal(g, a === null || b2 === null ? null : a + b2, b, 'viz-in-value on-bg', vS);
          results.push(g);
        }
        tags.push(ctx.text(ctx.svg, `a + b  ${shp(c.rshape)}`, { x: px(2) + pw / 2, y: tagY, size: tagS, cls: 'viz-tick', anchor: 'middle', maxW: pw + opW * 0.8 }));
      } else {
        // 안 맞는 자리: 결과 대신 점선 틀과 두 길이
        const k = c.bad, x1 = c.A.s2[k], y1 = c.B.s2[k];
        const s = [Math.max(c.A.s2[0], c.B.s2[0]), Math.max(c.A.s2[1], c.B.s2[1])];
        const ow = Math.min(pw, cw * s[1]), oh = ch * s[0];
        const b = { x: px(2) + (pw - ow) / 2, y: midY - oh / 2, w: ow, h: oh };
        const g = ctx.el('g');
        ctx.el('rect', { class: 'viz-outline is-plan', x: b.x, y: b.y, width: b.w, height: b.h, rx: rad }, g);
        const s1 = ctx.clamp(Math.min(b.h * 0.28, fs * 1.6), fs, fs * 1.6);
        const fitW = (t, z) => ctx.measure(t, { size: z, cls: 'viz-label is-focus' }) <= b.w - 10;
        let msg = `${k === 1 ? '끝 축' : '앞 축'} ${x1} ≠ ${y1}`;
        if (!fitW(msg, s1)) msg = `${x1} ≠ ${y1}`;
        if (b.h > s1 * 2.6 && fitW('맞출 수 없음', fs)) {
          ctx.text(g, msg, { x: b.x + b.w / 2, y: b.y + b.h / 2 - s1 * 0.6, size: s1, cls: 'viz-label is-focus', anchor: 'middle', maxW: b.w - 8, keep: false });
          ctx.text(g, '맞출 수 없음', { x: b.x + b.w / 2, y: b.y + b.h / 2 + s1 * 0.75, size: fs, cls: 'viz-label', anchor: 'middle', maxW: b.w - 8, keep: false });
        } else ctx.text(g, msg, { x: b.x + b.w / 2, y: b.y + b.h / 2, size: fs, cls: 'viz-label is-focus', anchor: 'middle', maxW: b.w - 8, keep: false });
        results.push(g);
        tags.push(ctx.text(ctx.svg, 'ValueError', { x: px(2) + pw / 2, y: tagY, size: tagS, cls: 'viz-tick', anchor: 'middle', maxW: pw + opW * 0.8 }));
      }
    }

    // 배치: 강조 사례 위, 나머지는 아래 줄(공간이 될 때만)
    // 아래 줄 작은 사례는 칸 안 값이 읽히는 크기일 때만(칸 높이 1.2자, 칸 폭 2자 이상)
    const fitRest = () => {
      const n = rest.length, bw = (W - fs * 2.4 * (n - 1)) / n;
      const gh = H * 0.4 - fs * 1.4 - fs * 1.7 - fs * 2.1;
      const pw = (bw - ctx.clamp(bw * 0.06, fs * 1.6, fs * 3.4) * 2) / 3;
      return rest.every((c) => {
        const R = Math.max(c.A.s2[0], c.B.s2[0]), C = Math.max(c.A.s2[1], c.B.s2[1]);
        return gh / R >= fs * 1.05 && pw / C >= fs * 1.35;
      });
    };
    const showRest = rest.length > 0 && fitRest();
    const gapY = fs * 1.4;
    const mainH = showRest ? H * 0.6 : H;
    drawCase(main, { x: 0, y: 0, w: W, h: mainH }, true);
    if (showRest) {
      const n = rest.length, gx = fs * 2.4;
      const bw = (W - gx * (n - 1)) / n;
      rest.forEach((c, i) => drawCase(c, { x: i * (bw + gx), y: mainH + gapY, w: bw, h: H - mainH - gapY }, false));
    }

    // 등장: 원래 칸 → 늘어나는 배열의 원래 칸(강조 면) → 늘어난 칸 → 결과. 전체 1.6초 안
    const t1 = ctx.enter(reals, { kind: 'fade', delay: 40, stagger: Math.min(10, 200 / Math.max(1, reals.length)), duration: 280 });
    const t15 = ctx.enter(heads, { kind: 'grow', axis: 'x', delay: Math.max(100, t1 - 150), duration: 420 });
    ctx.enter(headVals, { kind: 'fade', delay: t15 - 160, duration: 280 });
    const t2 = ctx.enter(faces, { kind: 'fade', delay: t15 - 120, duration: 360 });
    const t3 = ctx.enter(ghosts, { kind: 'fade', delay: t2 - 260, stagger: Math.min(10, 200 / Math.max(1, ghosts.length)), duration: 280, dy: -4 });
    ctx.enter(results, { kind: 'fade', delay: t3 - 120, stagger: Math.min(8, 160 / Math.max(1, results.length)), duration: 280 });
    ctx.enter(tags, { kind: 'fade', delay: 100, duration: 420 });
  }
});
