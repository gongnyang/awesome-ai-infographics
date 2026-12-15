/* 연결 산점도: 시점마다 (x, y) 점을 시간 순으로 잇고 마디마다 방향 화살. 방향이 가장 크게 꺾인 마디에 강조 면을 붙여(마디가 면 모서리) 그 안에 시점과 두 값. 킷 v1.2 */
VIZ.define({
  schema: { rows: { min: 1, max: 40, row: { label: 'text', x: 'num', y: 'num' } } },
  fields: { xLabel: 'text?', yLabel: 'text?', xUnit: 'text?', yUnit: 'text?', xName: 'text?', yName: 'text?' },
  draw(ctx, d) {
    const { W, H, narrow } = ctx;
    const rows = d.rows, n = rows.length;
    if (W < 80 || H < 80) return ctx.empty('그릴 자리가 너무 좁음');
    const fs = ctx.fs(15), dig = (v) => ctx.fmt(v, { unit: false, digits: Math.abs(v) < 10 ? 1 : 0 });

    // 범위: 위아래·좌우 여유를 두고 0부터 시작하지 않음(이동 경로가 판을 채우게)
    const pad = (e, f) => { const s = e[1] - e[0] || Math.abs(e[0]) || 1; return [e[0] - s * f, e[1] + s * f]; };
    const tx = ctx.ticks(...pad(ctx.extent(rows.map((r) => r.x)), 0.06), narrow ? 4 : 6);
    const ty = ctx.ticks(...pad(ctx.extent(rows.map((r) => r.y)), 0.06), narrow ? 4 : 5);
    const yTickW = Math.max(...ty.values.map((v) => ctx.measure(dig(v), { size: fs, cls: 'viz-tick' })));
    const L = yTickW + fs * 0.9, R = W - fs * 0.6, T = fs * 2, B = H - fs * 2.1;
    if (R - L < 60 || B - T < 60) return ctx.empty('그릴 자리가 너무 좁음');
    const X = ctx.linear([tx.lo, tx.hi], [L, R]), Y = ctx.linear([ty.lo, ty.hi], [B, T]);
    const P = rows.map((r) => [X(r.x), Y(r.y)]);

    // 꺾인 마디: focus(이름·번호)가 없으면 화면에서 진행 방향이 가장 크게 바뀐 마디
    let k = -1;
    if (d.focus !== undefined && d.focus !== null && d.focus !== '') k = ctx.focus(rows, d.focus, { fallback: 'none' });
    if (k < 0) {
      let best = -1;
      for (let i = 1; i < n - 1; i++) {
        const a = Math.atan2(P[i][1] - P[i - 1][1], P[i][0] - P[i - 1][0]), b = Math.atan2(P[i + 1][1] - P[i][1], P[i + 1][0] - P[i][0]);
        let t = Math.abs(b - a); if (t > Math.PI) t = Math.PI * 2 - t;
        const len = Math.min(Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]), Math.hypot(P[i + 1][0] - P[i][0], P[i + 1][1] - P[i][1]));
        const s = t * Math.min(1, len / 20);  // 아주 짧은 마디의 흔들림은 덜 침
        if (s > best) { best = s; k = i; }
      }
      if (k < 0) k = n - 1;
    }
    const K = P[k];

    // 강조 면 자리: 마디를 한 모서리로 하는 네 방향 사각 가운데 점·선이 가장 적게 드는 쪽
    const samples = [];
    for (let i = 0; i < n; i++) {
      samples.push(P[i]);
      if (i < n - 1) for (let s = 1; s < 8; s++) samples.push([P[i][0] + (P[i + 1][0] - P[i][0]) * s / 8, P[i][1] + (P[i + 1][1] - P[i][1]) * s / 8]);
    }
    const fw = Math.max(fs * 9, Math.min((R - L) * 0.36, fs * 26)), fh = Math.max(fs * 5, (B - T) * 0.48);
    let face = null;
    [[1, 1], [-1, 1], [1, -1], [-1, -1]].forEach(([sx, sy]) => {
      const w = Math.min(fw, sx > 0 ? R - K[0] : K[0] - L), h = Math.min(fh, sy > 0 ? B - K[1] : K[1] - T);
      if (w < fs * 6 || h < fs * 3.4) return;
      const rc = { x: sx > 0 ? K[0] : K[0] - w, y: sy > 0 ? K[1] : K[1] - h, w, h, sx, sy };
      const m = 6;
      const hits = samples.filter(([x, y]) => x > rc.x + m && x < rc.x + w - m && y > rc.y + m && y < rc.y + h - m).length;
      const sc = -hits * 1e6 + w * h;
      if (!face || sc > face.sc) face = Object.assign(rc, { sc });
    });

    // 축 눈금(선 없이 글자만)과 축 이름
    const axG = ctx.el('g');
    const xw = Math.max(...tx.values.map((v) => ctx.measure(dig(v), { size: fs, cls: 'viz-tick' }))) + fs;
    const every = Math.max(1, Math.ceil(xw / Math.max(1, X(tx.values[1] === undefined ? tx.hi : tx.values[1]) - X(tx.values[0]))));  // 긴 눈금 글자는 건너뜀
    tx.values.forEach((v, i) => { if (!(i % every)) ctx.text(axG, dig(v), { x: X(v), y: H - fs * 0.75, size: fs, cls: 'viz-tick', anchor: 'middle' }); });
    ty.values.forEach((v) => ctx.text(axG, dig(v), { x: L - fs * 0.5, y: Y(v), size: fs, cls: 'viz-tick', anchor: 'end' }));
    if (d.yLabel) ctx.text(axG, d.yLabel, { x: L, y: fs * 0.6, size: fs, cls: 'viz-label', maxW: W * 0.6 });

    // 면: 마디 쪽 모서리만 각지게
    let fg = null, num = null;
    if (face) {
      const { x, y, w, h, sx, sy } = face, rr = Math.min(fs * 0.9, w / 4, h / 4);
      const c = [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];  // 왼위, 오른위, 오른아래, 왼아래
      const sharp = sx > 0 ? (sy > 0 ? 0 : 3) : (sy > 0 ? 1 : 2);
      const rad = c.map((_, i) => (i === sharp ? 0 : rr));
      const dd = `M${x + rad[0]},${y} H${x + w - rad[1]} Q${x + w},${y} ${x + w},${y + rad[1]} V${y + h - rad[2]} Q${x + w},${y + h} ${x + w - rad[2]},${y + h} H${x + rad[3]} Q${x},${y + h} ${x},${y + h - rad[3]} V${y + rad[0]} Q${x},${y} ${x + rad[0]},${y} Z`;
      fg = ctx.focusFill(ctx.svg, { d: dd }, { dir: 'x' });
      const r0 = rows[k];
      const base = {
        box: { x, y, w, h }, value: r0.y, digits: Math.abs(r0.y) < 10 ? 1 : 0, unit: d.yUnit || '',
        label: r0.label + (d.yName ? ' ' + d.yName : ''), sub: (d.xName ? d.xName + ' ' : '') + dig(r0.x) + (d.xUnit || ''), align: sy > 0 ? 'bl' : 'tl', on: fg, out: 'none', min: ctx.fs(28)
      };
      // 숫자가 이름보다 확실히 크게: 숫자가 이름 글자의 2.2배가 안 되면 딸린 글부터 덜어 냄
      const nameSize = ctx.fs(parseFloat(ctx.css('--num-label-size')) || 24);
      const tries = [base, Object.assign({}, base, { sub: undefined }), Object.assign({}, base, { sub: undefined, label: undefined })];
      const opt = tries.find((o) => { const tmp = ctx.el('g'), res = ctx.numberIn(tmp, o); tmp.remove(); return res.inside && res.size >= nameSize * 2.2; }) || base;
      num = ctx.numberIn(ctx.svg, opt);
    }

    // 경로: 꺾이기 전은 회색, 꺾인 뒤는 강조색. 마디 사이 가운데에 진행 방향 화살
    const seg = (a, b) => P.slice(a, b + 1).map((q) => q[0].toFixed(1) + ',' + q[1].toFixed(1)).join(' ');
    const lineA = k > 0 ? ctx.el('polyline', { class: 'viz-line', points: seg(0, k) }) : null;
    const lineB = k < n - 1 ? ctx.el('polyline', { class: 'viz-line is-focus', points: seg(k, n - 1) }) : null;
    const arrows = ctx.el('g'), aw = narrow ? 9 : 7;
    for (let i = 0; i < n - 1; i++) {
      const [x0, y0] = P[i], [x1, y1] = P[i + 1], L2 = Math.hypot(x1 - x0, y1 - y0);
      if (L2 < aw * 3.2) continue;
      const ux = (x1 - x0) / L2, uy = (y1 - y0) / L2, mx = (x0 + x1) / 2 + ux * aw * 0.5, my = (y0 + y1) / 2 + uy * aw * 0.5;
      const a = ctx.el('path', { d: `M${mx},${my} L${mx - ux * aw * 1.6 - uy * aw},${my - uy * aw * 1.6 + ux * aw} L${mx - ux * aw * 1.6 + uy * aw},${my - uy * aw * 1.6 - ux * aw} Z` }, arrows);
      a.style.fill = i >= k ? 'var(--line-focus)' : 'var(--line-ink)';
    }
    const dots = ctx.el('g');
    P.forEach((q, i) => {
      if (i === k) return;
      const c = ctx.el('circle', { cx: q[0], cy: q[1], r: narrow ? 5 : 4 }, dots);
      c.style.fill = i > k ? 'var(--line-focus)' : 'var(--line-ink)';
      c.style.stroke = 'var(--bg)'; c.style.strokeWidth = '1.5px';
    });
    const knot = ctx.el('circle', { cx: K[0], cy: K[1], r: narrow ? 9 : 7.5 });
    knot.style.fill = 'var(--line-focus)'; knot.style.stroke = 'var(--bg)'; knot.style.strokeWidth = '3px';

    // 처음·끝 시점 이름표: 점 둘레 여덟 자리 가운데 면·숫자·다른 이름표와 겹치지 않는 곳
    const halo = (t) => { t.style.paintOrder = 'stroke'; t.style.stroke = 'var(--bg)'; t.style.strokeWidth = '4px'; t.style.strokeLinejoin = 'round'; return t; };
    const hit = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
    const placed = face ? [face] : [];
    const late = [];
    const ls = ctx.fs(16);
    [0, n - 1].filter((i, j, a) => i !== k && a.indexOf(i) === j).forEach((i) => {
      const cls = i === n - 1 ? 'viz-label is-focus' : 'viz-label', s = rows[i].label, w = Math.min(ctx.measure(s, { size: ls, cls }) + 2, W * 0.4), h = ls * 1.3, g = ls * 0.7;
      const [px, py] = P[i];
      const spots = [[g, -h - g * 0.2], [g, g * 0.2], [-w - g, -h - g * 0.2], [-w - g, g * 0.2], [g * 1.2, -h / 2], [-w - g * 1.2, -h / 2], [-w / 2, -h - g], [-w / 2, g]];
      const pick = spots.map(([ox, oy]) => ({ x: px + ox, y: py + oy, w, h }))
        .find((b) => b.x >= 0 && b.x + w <= W && b.y >= 0 && b.y + h <= H && !placed.some((q) => hit(b, q)) &&
          !samples.some(([x, y]) => x > b.x && x < b.x + w && y > b.y && y < b.y + h));
      if (!pick) return;
      placed.push(pick);
      late.push(halo(ctx.text(ctx.svg, s, { x: pick.x, y: pick.y + h / 2, size: ls, cls, maxW: w, keep: false })));
    });
    if (d.xLabel) {
      const xl = halo(ctx.text(ctx.svg, d.xLabel, { x: R, y: B - fs * 0.2, size: fs, cls: 'viz-label', anchor: 'end', maxW: W * 0.5 }));
      const b = xl.getBBox(), bb = { x: b.x, y: b.y, w: b.width, h: b.height };
      if (placed.some((q) => hit(bb, q)) || samples.some(([x, y]) => x > bb.x && x < bb.x + bb.w && y > bb.y && y < bb.y + bb.h)) xl.remove();
    }

    const t1 = lineA ? ctx.enter(lineA, { kind: 'draw', delay: 150, duration: 1000 }) : 150;
    const t2 = lineB ? ctx.enter(lineB, { kind: 'draw', delay: t1, duration: 700 }) : t1;
    ctx.enter([dots, arrows], { kind: 'fade', delay: 200, duration: 600 });
    ctx.enter([fg, knot].filter(Boolean), { kind: 'fade', delay: t1, duration: 450 });
    ctx.enter([num && num.g, ...late].filter(Boolean), { kind: 'fade', delay: t2, duration: 450 });
  }
});
