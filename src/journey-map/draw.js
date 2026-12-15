/* 사용자 여정도: 위 띠에 단계 이름과 고객 행동, 아래에 만족도 곡선과 그 아래 면. 곡선이 가장 깊이 꺼진 단계의 점을 큰 강조 원으로 키워 그 안에 점수와 단계 이름,
   그 단계 열은 옅은 면으로 머리까지 이어 줌. 킷 v1.2 */
VIZ.define({
  schema: { rows: { min: 2, max: 8, row: { label: 'text', score: 'num', action: 'text?', pain: 'text?' } } },
  fields: { scale: 'num?' },
  draw(ctx, d) {
    const { W, H } = ctx;
    const rows = d.rows;
    const n = rows.length;
    const fsz = ctx.fs(18), ts = ctx.fs(15), vs = ctx.fs(17);
    let fi = ctx.focus(rows, undefined, { by: 'score', fallback: 'min' });
    if (fi < 0) fi = 0;
    const scores = rows.map((r) => r.score);
    const lo = Math.min(...scores), hi = Math.max(...scores, d.scale > lo ? d.scale : lo + 1);
    const colW = W / n;
    const showAct = !ctx.narrow && rows.some((r) => r.action);
    const hdr = showAct ? ctx.clamp(H * 0.25, fsz * 3.6, 150) : fsz * 2.2;
    // 원 반지름: 열 폭과 남은 높이 안에서 크게, 이웃 점(과 그 위 점수)을 덮지 않게 줄임
    const layout = (R) => {
      const y0 = hdr + vs * 1.9, y1 = H - R - 2;
      const sy = ctx.linear([lo, hi], [y1, Math.min(y0, y1 - 1)]);
      return rows.map((r, i) => ({ x: colW * (i + 0.5), y: ctx.clamp(sy(r.score), Math.min(y0, y1), y1) }));
    };
    const Rmin = fsz * 2.4;
    let R = ctx.clamp(Math.min(colW * 0.95, (H - hdr) * 0.42), Rmin, 170), pts = layout(R);
    for (let k = 0; k < 12 && R > Rmin; k++) {
      const c0 = pts[fi];
      const near = Math.min(c0.y - hdr - fsz * 0.4, ...pts.map((p, i) => (i === fi ? Infinity : Math.hypot(p.x - c0.x, p.y - vs * 0.6 - c0.y) - vs * 1.4)));
      if (R <= near) break;
      R = Math.max(Rmin, Math.min(R * 0.92, near));
      pts = layout(R);
    }

    // 꺼진 단계 열: 옅은 면으로 머리에서 원까지
    const fx = colW * fi + colW * 0.06, fwid = colW * 0.88;
    const soft = ctx.focusFill(ctx.svg, { x: fx, y: 0, w: fwid, h: Math.max(0, pts[fi].y - R * 0.4), r: parseFloat(ctx.css('--mark-radius')) * 2 || 0 }, { dir: 'y', soft: true });

    // 단계 머리: 이름 + 행동(두 줄까지)
    const heads = [];
    rows.forEach((r, i) => {
      const g = ctx.el('g');
      const x = colW * i + colW * 0.12, mw = colW * 0.8;
      ctx.text(g, r.label, { x, y: fsz * 1.0, size: fsz, cls: 'viz-label is-focus', maxW: mw, keep: false });
      if (showAct && r.action) ctx.text(g, r.action, { x, y: fsz * 2.1, size: ts, cls: 'viz-label', maxW: mw, lines: 2, baseline: 'hanging', keep: false });
      heads.push(g);
    });

    // 곡선(가운데 점 사이 부드럽게) + 그 아래 면
    const P = [pts[0], ...pts, pts[n - 1]];
    let dl = `M${pts[0].x} ${pts[0].y}`;
    for (let i = 1; i < P.length - 2; i++) {
      const a = P[i - 1], b = P[i], c = P[i + 1], e = P[i + 2], k = 1 / 6;
      const c1y = ctx.clamp(b.y + (c.y - a.y) * k, Math.min(b.y, c.y), Math.max(b.y, c.y));
      const c2y = ctx.clamp(c.y - (e.y - b.y) * k, Math.min(b.y, c.y), Math.max(b.y, c.y));
      dl += `C${b.x + (c.x - a.x) * k} ${c1y} ${c.x - (e.x - b.x) * k} ${c2y} ${c.x} ${c.y}`;
    }
    const path = `M0 ${pts[0].y}L${pts[0].x} ${pts[0].y}${dl.slice(dl.indexOf('C'))}L${W} ${pts[n - 1].y}`;
    const area = ctx.el('path', { class: 'viz-mark s5', d: `${path}L${W} ${H}L0 ${H}Z` });
    const line = ctx.el('path', { class: 'viz-line', d: path });

    // 다른 단계 점과 점수
    const dots = [], vals = [];
    rows.forEach((r, i) => {
      if (i === fi) return;
      const p = pts[i];
      dots.push(ctx.el('circle', { class: 'viz-dot', cx: p.x, cy: p.y, r: ctx.clamp(fsz * 0.3, 4, 7) }));
      vals.push(ctx.text(ctx.svg, ctx.fmt(r.score, { digits: 1, unit: false }), { x: p.x, y: p.y - vs * 1.1, size: vs, cls: 'viz-value', anchor: 'middle', value: r.score }));
    });

    // 꺼진 점: 큰 강조 원 안에 점수
    const c = pts[fi];
    const face = ctx.focusFill(ctx.svg, { d: `M${c.x - R} ${c.y}A${R} ${R} 0 1 0 ${c.x + R} ${c.y}A${R} ${R} 0 1 0 ${c.x - R} ${c.y}Z` }, { dir: 'y' });
    const s = R * 1.5;
    const box = { x: c.x - s / 2, y: c.y - s / 2, w: s, h: s };
    const fr = rows[fi];
    const base = { box, value: fr.score, digits: 1, unit: d.unit || '점', on: face, out: 'none', align: 'bl', min: ctx.fs(30) };
    let res = ctx.numberIn(ctx.svg, { ...base, label: fr.label, sub: fr.pain || '가장 낮은 단계' });
    if (!res.g) res = ctx.numberIn(ctx.svg, { ...base, min: ctx.fs(20) });

    const t1 = ctx.enter([soft, ...heads], { kind: 'fade', delay: 0, duration: 450 });
    const t2 = ctx.enter(line, { kind: 'draw', delay: 200, duration: 1100 });
    ctx.enter(area, { kind: 'fade', delay: 300, duration: 900 });
    ctx.enter([...dots, ...vals], { kind: 'fade', delay: 500, stagger: 90, duration: 380 });
    const t3 = ctx.enter(face, { kind: 'grow', origin: 'center', delay: Math.max(t1, t2) - 500, duration: 600 });
    ctx.enter(res && res.g, { kind: 'fade', dy: 6, delay: t3 - 150, duration: 420 });
  }
});
