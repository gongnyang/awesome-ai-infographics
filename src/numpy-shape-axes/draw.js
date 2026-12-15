/* NumPy 배열 모양과 축(정밀 표식). 배열은 흰 면 칸, 접히는 방향의 줄마다 가는 테 캡슐로 묶음.
   고른 축(axis)으로 접어 남는 결과 줄 하나가 주인공: 줄마다 그라디언트 관이 내려와 낮은 강조 띠 하나에 모이고,
   띠 안에 줄마다 합이 제 열(행) 밑에 같은 크기로 들어감. 다른 축의 결과는 점선 윤곽 칸으로 옆에 비교만.
   넓은 판이면 왼쪽 띠에 1·2·3차원 모양 견본. 코드 이름은 고정폭 꼬리표. 킷 v1.4 */
VIZ.define({
  schema: { rows: { min: 1, max: 5, row: { values: 'list' } } },
  fields: { axis: 'num?', shapes: 'list?' },
  draw(ctx, d) {
    const { W, H } = ctx;
    const fs = ctx.fs(15), fsS = ctx.fs(13);
    const val = (x) => {
      const n = typeof x === 'number' ? x : (typeof x === 'string' && x.trim() !== '' ? Number(x) : NaN);
      return Number.isFinite(n) ? n : null;
    };
    const C = Math.min(6, Math.max(0, ...d.rows.map((r) => r.values.length)));
    if (!(C >= 1)) return ctx.empty('values가 비어 있음');
    const m = d.rows.map((r) => Array.from({ length: C }, (_, j) => val(r.values[j])));
    const R = m.length;
    const ax = d.axis === 1 ? 1 : 0;
    const add = (arr) => (arr.some((v) => v === null) ? null : arr.reduce((a, b) => a + b, 0));
    const sum0 = Array.from({ length: C }, (_, j) => add(m.map((r) => r[j])));
    const sum1 = m.map((r) => add(r));
    const shp = (s) => (s.length === 1 ? `(${s[0]},)` : `(${s.join(', ')})`);
    const fmtV = (v) => (v === null ? '–' : ctx.fmt(v, { unit: false, digits: 1 }));
    const main = ax === 0 ? sum0 : sum1, sec = ax === 0 ? sum1 : sum0;

    const shapes = (Array.isArray(d.shapes) ? d.shapes : []).map((s) => {
      if (!s || typeof s !== 'object' || !Array.isArray(s.shape)) return null;
      const sh = s.shape.map((x) => Math.round(Number(x))).filter((x) => Number.isFinite(x) && x >= 1 && x <= 6).slice(0, 3);
      if (!sh.length || sh.length !== s.shape.length) return null;
      return { label: typeof s.label === 'string' ? s.label : `${sh.length}차원`, shape: sh };
    }).filter(Boolean).slice(0, 3);

    const lanes = [], cells = [], links = [], results = [], others = [], labels = [], railNodes = [];

    // 왼쪽 띠: 모양 견본(넓은 판만). 앞 면은 흰 칸, 뒤로 쌓인 면은 옅은 톤
    const rail = shapes.length > 0 && W >= fs * 52 && H >= fs * 18;
    const railW = rail ? W * 0.17 : 0;
    if (rail) {
      const slot = H / shapes.length;
      shapes.forEach((s, i) => {
        const [d0, r, c] = s.shape.length === 3 ? s.shape : s.shape.length === 2 ? [1, ...s.shape] : [1, 1, s.shape[0]];
        const tagH = fs * 1.9;
        const effC = c + (d0 - 1) * 0.5, effR = r + (d0 - 1) * 0.5;
        const u = Math.min(railW * 0.8 / effC, (slot - tagH - fs * 0.8) / effR, fs * 2);
        if (u < 6) return;
        const bw = effC * u, bh = effR * u;
        const x0 = (railW - bw) / 2, y0 = i * slot + (slot - tagH - bh) / 2;
        const g = ctx.el('g');
        const now = s.shape.length === 2 && s.shape[0] === R && s.shape[1] === C;
        for (let k = d0 - 1; k >= 0; k--) {
          const ox = x0 + k * u * 0.5, oy = y0 + (d0 - 1 - k) * u * 0.5;
          for (let a = 0; a < r; a++) for (let b = 0; b < c; b++) {
            const gp = Math.max(1.5, u * 0.12);
            ctx.el('rect', { class: k === 0 ? 'viz-box' : 'viz-cap', x: ox + b * u + gp / 2, y: oy + a * u + gp / 2, width: u - gp, height: u - gp, rx: Math.min(4, u * 0.2) }, g);
            if (k === 0 && now) ctx.el('circle', { class: 'viz-core', cx: ox + b * u + u / 2, cy: oy + a * u + u / 2, r: Math.max(1.5, u * 0.1) }, g);
          }
        }
        ctx.text(g, s.label, { x: railW / 2 - fs * 0.25, y: y0 + bh + tagH * 0.62, size: fs, cls: now ? 'viz-label is-focus' : 'viz-label', anchor: 'end', maxW: railW / 2 });
        ctx.text(g, shp(s.shape), { x: railW / 2 + fs * 0.25, y: y0 + bh + tagH * 0.62, size: fsS, cls: 'viz-tick viz-mono', anchor: 'start', maxW: railW / 2 });
        railNodes.push(g);
      });
    }

    // 본판 자리. 단위: 칸 폭 cw, 칸 높이 ch. 결과 줄은 칸 높이의 1.15배로만
    const X0 = railW + (rail ? fs * 2 : 0), AW = W - X0;
    const aS = ctx.fs(fs * 1.08);
    const ax0Lab = 'axis 0', ax0Sub = `길이 ${R}`;
    const axisLW = Math.max(ctx.measure(ax0Lab, { size: aS, cls: 'viz-label is-focus' }), ctx.measure(ax0Sub, { size: fs, cls: 'viz-tick' })) + fs * 2.2;
    const topH = fs * 2.8, tagH = fs * 3.3;
    const kLink = 0.62, kRes = 1.15, kSecLink = 0.4, kSec = 0.9;
    const uW = ax === 0 ? C + kSecLink + kSec : C + kLink + kRes;
    const uH = ax === 0 ? R + kLink + kRes : R + kSecLink + kSec;
    let cw = (AW - axisLW - fs * 0.4) / uW;
    let ch = (H - topH - tagH) / uH;
    cw = Math.min(cw, ch * 2);
    ch = Math.min(ch, cw * 1.05);
    if (ch < fs * 1.2 || cw < fs * 1.6) return ctx.empty('판이 좁아 배열 칸을 못 그림');
    const gridW = cw * C, gridH = ch * R;
    const blockW = axisLW + cw * uW, blockH = topH + ch * uH + tagH;
    const gx = X0 + Math.max(0, (AW - blockW) / 2) + axisLW;
    const gy = Math.max(0, (H - blockH) / 2) + topH;
    const xs = Array.from({ length: C }, (_, j) => gx + j * cw), ys = Array.from({ length: R }, (_, i) => gy + i * ch);
    const ws = xs.map(() => cw), hs = ys.map(() => ch);
    const gR = gx + gridW, gB = gy + gridH;
    const gap = ctx.clamp(Math.min(cw, ch) * 0.1, 3, 8);
    const vS = ctx.clamp(ch * 0.36, fs, fs * 1.7);
    const rad = ctx.clamp(Math.min(cw, ch) * 0.1, 3, 7);

    // 결과 줄 자리: 고른 축 결과(main)는 접히는 쪽 끝 한 줄, 다른 축 결과(sec)는 그 옆
    const mainAt = ax === 0 ? { y: gB + ch * kLink, h: ch * kRes } : { x: gR + cw * kLink, w: cw * kRes };
    const secAt = ax === 0 ? { x: gR + cw * kSecLink, w: cw * kSec } : { y: gB + ch * kSecLink, h: ch * kSec };

    // 줄(lane): 접히는 방향으로 묶인 칸들. ax 0이면 열, 1이면 행
    const nL = ax === 0 ? C : R;
    const laneBox = (k) => (ax === 0 ? { x: xs[k], y: gy, w: ws[k], h: gridH } : { x: gx, y: ys[k], w: gridW, h: hs[k] });
    const cellBox = (i, j) => ({ x: xs[j], y: ys[i], w: ws[j], h: hs[i] });

    // 주인공: 접힌 결과 줄 하나가 강조 면. 줄마다 합이 제 열(행) 밑에 그대로 줄 맞춰 들어감
    const band = ax === 0
      ? { x: gx + gap * 0.35, y: mainAt.y, w: gridW - gap * 0.7, h: mainAt.h }
      : { x: mainAt.x, y: gy + gap * 0.35, w: mainAt.w, h: gridH - gap * 0.7 };
    const face = ctx.focusFill(ctx.svg, { ...band, r: rad + 6 }, { dir: ax === 0 ? 'x' : 'y' });
    const seg = (k) => {
      const L = laneBox(k);
      return ax === 0 ? { x: L.x + gap, y: band.y, w: L.w - gap * 2, h: band.h } : { x: band.x, y: L.y + gap, w: band.w, h: L.h - gap * 2 };
    };

    // 줄: 가는 테 캡슐(모두 같은 급, 결과 줄로 접혀 들어감)
    for (let k = 0; k < nL; k++) {
      const L = laneBox(k);
      const b = ax === 0 ? { x: L.x + gap * 0.35, y: L.y - gap * 0.2, w: L.w - gap * 0.7, h: L.h + gap * 0.4 } : { x: L.x - gap * 0.2, y: L.y + gap * 0.35, w: L.w + gap * 0.4, h: L.h - gap * 0.7 };
      lanes.push(ctx.el('rect', { class: 'viz-cap', x: b.x, y: b.y, width: b.w, height: b.h, rx: rad + 4 }));
    }

    // 칸: 흰 면 상자 + 값
    for (let i = 0; i < R; i++) for (let j = 0; j < C; j++) {
      const c = cellBox(i, j), p = gap * 0.9;
      const b = ax === 0 ? { x: c.x + p, y: c.y + p * 0.7, w: c.w - p * 2, h: c.h - p * 1.4 } : { x: c.x + p * 0.7, y: c.y + p, w: c.w - p * 1.4, h: c.h - p * 2 };
      if (b.w <= 2 || b.h <= 2) continue;
      const g = ctx.el('g');
      ctx.el('rect', { class: 'viz-box', x: b.x, y: b.y, width: b.w, height: b.h, rx: rad }, g);
      const t = fmtV(m[i][j]), cx = b.x + b.w / 2, cy = b.y + b.h / 2;
      if (ctx.measure(t, { size: vS, cls: 'viz-in-value' }) <= b.w - 6 && b.h >= vS * 1.05) ctx.text(g, t, { x: cx, y: cy, size: vS, cls: 'viz-in-value on-bg', anchor: 'middle', keep: false });
      cells.push(g);
    }

    // 줄 → 결과 줄: 강조로 들어오는 관(그라디언트) + 촉
    for (let k = 0; k < nL; k++) {
      const L = laneBox(k);
      const x0 = ax === 0 ? L.x + L.w / 2 : L.x + L.w + gap * 0.3, y0 = ax === 0 ? L.y + L.h + gap * 0.3 : L.y + L.h / 2;
      const x1 = ax === 0 ? x0 : band.x - 3, y1 = ax === 0 ? band.y - 3 : y0;
      const ah = ctx.fs(9);
      if (Math.hypot(x1 - x0, y1 - y0) <= ah * 1.6) continue;
      const line = ctx.el('path', { class: 'viz-pipe', d: ax === 0 ? `M${x0},${y0}L${x1},${y1 - ah * 0.8}` : `M${x0},${y0}L${x1 - ah * 0.8},${y1}` });
      line.style.stroke = ctx.focusStroke(ax === 0 ? { x1: 0, y1: y0, x2: 0, y2: y1 } : { x1: x0, y1: 0, x2: x1, y2: 0 });
      links.push(line);
      links.push(ctx.arrowHead(ctx.svg, { x: x1, y: y1, dir: ax === 0 ? 'down' : 'right', size: ah, cls: 'viz-arrow is-focus', fill: line.style.stroke }));
    }

    // 결과 줄 안 숫자: 같은 크기로 제 열(행) 밑에. 가장 작은 칸에 맞춘 크기로 다시 그림
    const nums = [];
    const nArg = (k, max) => ({ box: seg(k), value: main[k] === null ? '–' : main[k], digits: 1, on: face, align: 'center', kind: 'diagram', out: 'none', min: ctx.fs(18), ...(max ? { max } : {}) });
    let nSize = Infinity;
    for (let k = 0; k < nL; k++) { const r = ctx.numberIn(ctx.svg, nArg(k)); if (r.g) { if (r.size) nSize = Math.min(nSize, r.size); r.g.remove(); } }
    for (let k = 0; k < nL; k++) { const r = ctx.numberIn(ctx.svg, nArg(k, Number.isFinite(nSize) ? nSize : undefined)); if (r.g) nums.push(r.g); }
    const num = { g: nums.length ? nums : null };

    // 다른 축 결과: 점선 윤곽 칸(비교용)
    const nS = ax === 0 ? R : C;
    for (let k = 0; k < nS; k++) {
      const c = ax === 0 ? { y: ys[k], h: hs[k] } : { x: xs[k], w: ws[k] };
      const b = ax === 0 ? { x: secAt.x, y: c.y + gap * 0.9, w: secAt.w, h: c.h - gap * 1.8 } : { x: c.x + gap * 0.9, y: secAt.y, w: c.w - gap * 1.8, h: secAt.h };
      if (b.w <= 2 || b.h <= 2) continue;
      const g = ctx.el('g');
      const p0 = ax === 0 ? { x: gR + gap * 0.3, y: b.y + b.h / 2 } : { x: b.x + b.w / 2, y: gB + gap * 0.3 };
      const p1 = ax === 0 ? { x: b.x - gap * 0.4, y: p0.y } : { x: p0.x, y: b.y - gap * 0.4 };
      if (Math.hypot(p1.x - p0.x, p1.y - p0.y) > 4) ctx.el('path', { class: 'viz-pipe r4 is-dash', d: `M${p0.x},${p0.y}L${p1.x},${p1.y}` }, g);
      ctx.el('rect', { class: 'viz-outline is-plan', x: b.x, y: b.y, width: b.w, height: b.h, rx: rad }, g);
      const t = fmtV(sec[k]);
      if (ctx.measure(t, { size: vS, cls: 'viz-in-value' }) <= b.w - 6 && b.h >= vS * 1.05) ctx.text(g, t, { x: b.x + b.w / 2, y: b.y + b.h / 2, size: vS, cls: 'viz-tick', anchor: 'middle', keep: false });
      others.push(g);
    }

    // 축 화살: 고른 축은 짙은 관, 다른 축은 옅은 관
    const axisArrow = (x1, y1, x2, y2, dir, on) => {
      const ah = ctx.fs(9);
      const dx = dir === 'right' ? -ah * 0.8 : 0, dy = dir === 'down' ? -ah * 0.8 : 0;
      labels.push(ctx.el('path', { class: 'viz-pipe ' + (on ? 'r1' : 'r4'), d: `M${x1},${y1}L${x2 + dx},${y2 + dy}` }));
      labels.push(ctx.arrowHead(ctx.svg, { x: x2, y: y2, dir, size: ah, cls: 'viz-arrow' }));
    };
    const ax0X = gx - fs * 0.9;
    axisArrow(ax0X, gy + gap, ax0X, gB - gap, 'down', ax === 0);
    labels.push(ctx.text(ctx.svg, ax0Lab, { x: ax0X - fs * 0.8, y: gy + gridH / 2 - fs * 0.6, size: aS, cls: ax === 0 ? 'viz-label is-focus viz-mono' : 'viz-label viz-mono', anchor: 'end' }));
    labels.push(ctx.text(ctx.svg, ax0Sub, { x: ax0X - fs * 0.8, y: gy + gridH / 2 + fs * 0.75, size: fs, cls: 'viz-tick', anchor: 'end' }));
    axisArrow(gx + gap, gy - fs * 0.85, gR - gap, gy - fs * 0.85, 'right', ax === 1);
    const a1 = 'axis 1', a1s = `길이 ${C}`;
    const a1w = ctx.measure(a1, { size: aS, cls: 'viz-label viz-mono' });
    labels.push(ctx.text(ctx.svg, a1, { x: gx, y: gy - fs * 2.05, size: aS, cls: ax === 1 ? 'viz-label is-focus viz-mono' : 'viz-label viz-mono' }));
    labels.push(ctx.text(ctx.svg, a1s, { x: gx + a1w + fs * 0.6, y: gy - fs * 2.05, size: fs, cls: 'viz-tick', maxW: gridW - a1w }));
    const shapeTag = `a.shape ${shp([R, C])}`;
    const rightEdge = ax === 0 ? secAt.x + secAt.w : mainAt.x + mainAt.w;
    if (a1w + ctx.measure(a1s, { size: fs, cls: 'viz-tick' }) + ctx.measure(shapeTag, { size: fsS, cls: 'viz-tick viz-mono' }) + fs * 2.5 < rightEdge - gx) {
      labels.push(ctx.text(ctx.svg, shapeTag, { x: rightEdge, y: gy - fs * 2.05, size: fsS, cls: 'viz-tick viz-mono', anchor: 'end' }));
    }

    // 꼬리표: 무엇이 남나(한글) + 코드. 고른 축은 진하게
    const tag = (x, y, l1, l2, strong, maxW) => {
      const s1 = ctx.fs(fs * 1.02), cls = strong ? 'viz-label is-focus' : 'viz-label';
      const parts = ctx.measure(l1, { size: s1, cls }) <= maxW ? [l1] : l1.split(' → ').map((t, k) => (k ? '→ ' + t : t));
      parts.forEach((t, k) => labels.push(ctx.text(ctx.svg, t, { x, y: y + k * s1 * 1.3, size: s1, cls, maxW })));
      const codes = ctx.measure(l2, { size: fsS, cls: 'viz-tick viz-mono' }) <= maxW ? [l2] : l2.split(' ');
      codes.forEach((t, k) => labels.push(ctx.text(ctx.svg, t, { x, y: y + (parts.length - 1) * s1 * 1.3 + fs * (1.4 + k * 1.15), size: fsS, cls: 'viz-tick viz-mono', maxW })));
    };
    const t0 = `위아래로 합침 → 값 ${C}개 남음`, c0 = `a.sum(axis=0) ${shp([C])}`;
    const t1 = `옆으로 합침 → 값 ${R}개 남음`, c1 = `a.sum(axis=1) ${shp([R])}`;
    const botY = (ax === 0 ? mainAt.y + mainAt.h : secAt.y + secAt.h) + fs * 1.15;
    const sideX = ax === 0 ? Math.min(secAt.x, gR + fs * 0.8) : mainAt.x;
    tag(gx, botY, t0, c0, ax === 0, (ax === 0 ? gR : sideX) - gx - fs * 0.8);
    tag(sideX, gB + fs * 1.15, t1, c1, ax === 1, W - sideX);

    const e1 = ctx.enter([...railNodes, ...lanes, ...cells], { kind: 'fade', delay: 40, stagger: Math.min(12, 260 / Math.max(1, cells.length + lanes.length)), duration: 300 });
    const e2 = ctx.enter(face, { kind: 'fade', delay: e1 - 160, duration: 480 });
    if (num.g) ctx.enter(num.g, { kind: 'fade', delay: e2 - 200, dy: 6, duration: 380 });
    ctx.enter([...links, ...results], { kind: 'fade', delay: e2 - 120, stagger: 30, duration: 320 });
    ctx.enter([...others, ...labels], { kind: 'fade', delay: e2, duration: 360 });
  }
});
