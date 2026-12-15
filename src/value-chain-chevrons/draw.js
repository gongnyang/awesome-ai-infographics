/* 가치 사슬 화살 + 가치 다발: 위에는 활동 순서대로 이어 붙은 화살꼴(쉐브론) 상자, 아래에는 활동마다 내려온 남색 선이 오른쪽으로 꺾여
   한 다발로 모이는 가치 흐름. 선 굵기가 그 활동에서 붙는 가치라, 다발 안에서 가장 굵은 줄이 가치가 붙는 곳.
   비강조 활동은 흰 면 + 1px 테 화살 상자 안에 이름·값·적용 내용, 가장 큰 활동(focus) 하나만 강조 면으로 칠해 그 안에 가치·이름·몫.
   강조 활동에서 내려오는 줄만 그라디언트. 킷 v1.4(viz-box, viz-pipe, focusStroke, arrowHead, numberIn kind:'diagram') */
VIZ.define({
  schema: { rows: { min: 2, max: 8, row: { label: 'text', value: 'num', sub: 'text?' } } },
  fields: { focusSub: 'text?' },
  draw(ctx, d) {
    const { W, H } = ctx;
    if (W < 160 || H < 120) return ctx.empty('그릴 자리가 너무 좁음');
    const unit = d.unit === undefined || d.unit === null ? '' : String(d.unit);
    const rows = d.rows
      .map((r) => ({ label: String(r.label), v: Number.isFinite(r.value) && r.value > 0 ? r.value : 0, sub: r.sub ? String(r.sub) : '' }))
      .filter((r) => r.v > 0);
    if (rows.length < 1) return ctx.empty('가치가 0보다 큰 활동이 없음');
    const n = rows.length;
    const sumV = rows.reduce((s, r) => s + r.v, 0);
    const fi = ctx.focus(rows, undefined, { by: 'v', fallback: 'max' });
    const small = W < 560 || H < 340;

    const fs = ctx.fs(16), vs = ctx.fs(15), ss = ctx.fs(14);
    const vText = (v) => ctx.fmt(v, { digits: 1, unit: false }) + unit;

    // 오른쪽 끝: 다발이 닿는 합계 자리
    const sumTxt = vText(sumV), sumLab = '연간 가치 합계';
    const endW = small ? 0 : Math.max(ctx.measure(sumTxt, { size: vs, cls: 'viz-value' }), ctx.measure(sumLab, { size: ss, cls: 'viz-tick' })) + 22;

    // 화살 상자 가로: 강조 칸은 숫자와 이름을 옆으로 두는 폭
    const notch = ctx.clamp(W * 0.022, 8, 20);
    const gapX = ctx.clamp(W * 0.006, 3, 6);
    const wts = rows.map((_, i) => (i === fi ? (small ? 1.45 : 1.75) : 1));
    const tw = wts.reduce((s, w) => s + w, 0);
    const span = W - notch - gapX * (n - 1);
    let x = 0;
    rows.forEach((r, i) => { r.cw = span * wts[i] / tw; r.x0 = x; x += r.cw + gapX; });

    // 세로: 위 화살 줄, 아래 다발. 강조 칸은 보통 칸의 1.4배 높이
    const hN = ctx.clamp(H * (small ? 0.36 : W >= 1000 ? 0.36 : 0.3), 54, 200);
    const hF = hN;
    const cy = hF / 2 + 2;
    const bundleBot = H - (small ? 4 : H * 0.04);
    const gapY = small ? 2 : 3;
    const bundleH = ctx.clamp(H * (small ? 0.18 : 0.2), 30, 140);
    const k = (bundleH - gapY * (n - 1)) / sumV;
    rows.forEach((r) => { r.w = Math.max(2, r.v * k); });
    // 첫 활동이 다발 맨 아래, 뒤로 갈수록 위에 얹힘(선이 서로 건너지 않음)
    let yb = bundleBot;
    rows.forEach((r) => { r.yc = yb - r.w / 2; yb -= r.w + gapY; });

    const chev = (x0, cw, h, first) => {
      const y0 = cy - h / 2, y1 = cy + h / 2, xr = x0 + cw, tip = xr + notch;
      return `M${x0},${y0} L${xr},${y0} L${tip},${cy} L${xr},${y1} L${x0},${y1}` + (first ? ' Z' : ` L${x0 + notch},${cy} Z`);
    };

    // 다발: 활동 상자 아래에서 가는 줄기로 내려와 꺾이며 가치 두께로 펼쳐지는 띠(굵기 = 가치)
    const xe = W - endW;
    const pipes = [];
    let face = null;
    const ys = cy + hF / 2 + 4;
    rows.forEach((r, i) => {
      const xd = r.x0 + (i ? notch : 0) + Math.min(r.cw * 0.42, Math.max(16, r.cw * 0.18));
      const s = 1, w = r.w, Ri = Math.min(12, Math.max(3, r.yc - w / 2 - ys - 2)), Ro = Ri + w;
      const dd = `M${xd - s},${ys} V${r.yc + w / 2 - Ro} Q${xd - s},${r.yc + w / 2} ${xd - s + Ro},${r.yc + w / 2} H${xe - 1} V${r.yc - w / 2}`
        + ` H${xd + s + Ri} Q${xd + s},${r.yc - w / 2} ${xd + s},${r.yc - w / 2 - Ri} V${ys} Z`;
      const p = ctx.el('path', { class: 'viz-pipe', d: dd });
      p.style.stroke = 'none';
      p.style.fill = i === fi ? ctx.focusStroke({ x1: xd, y1: ys, x2: xe, y2: r.yc }) : `var(--ink-ramp-${Math.min(4, 2 + Math.round((1 - r.v / rows[fi].v) * 2))})`;
      ctx.el('title', null, p).textContent = `${r.label} ${vText(r.v)}`;
      pipes.push(p);
    });
    // 끝: 다발 전체 높이의 가는 받침 선과 화살촉
    const topB = rows[n - 1].yc - rows[n - 1].w / 2;
    const endBar = ctx.el('path', { class: 'viz-pipe r1', d: `M${xe},${topB} V${bundleBot}` });
    endBar.style.strokeWidth = 2;
    const arrow = ctx.arrowHead(ctx.svg, { x: xe + (small ? 8 : 10), y: (topB + bundleBot) / 2, dir: 'right', size: small ? 8 : 10, cls: 'viz-arrow' });
    const ends = [endBar, arrow];
    if (!small) {
      const ty = (topB + bundleBot) / 2;
      ends.push(ctx.text(ctx.svg, sumLab, { x: xe + 18, y: ty - ss * 0.72, size: ss, cls: 'viz-tick', keep: false }));
      ends.push(ctx.text(ctx.svg, sumTxt, { x: xe + 18, y: ty + vs * 0.62, size: vs, cls: 'viz-value', weight: 650, keep: false }));
    }

    // 활동 화살 상자
    const boxes = [];
    rows.forEach((r, i) => {
      if (i === fi) return;
      const g = ctx.el('g');
      const p = ctx.el('path', { class: 'viz-box', d: chev(r.x0 + 0.5, r.cw - 1, hN - 1, i === 0) }, g);
      ctx.el('title', null, p).textContent = `${r.label} ${vText(r.v)}${r.sub ? ' · ' + r.sub : ''}`;
      const lx = r.x0 + (i ? notch : 0) + ctx.clamp(r.cw * 0.07, 6, 14);
      const mw = r.x0 + r.cw - lx - 4;
      const wrap2 = (str, size, cls) => {
        if (ctx.measure(str, { size, cls }) <= mw) return [str];
        const ws = str.replace(/·/g, '· ').split(' ');
        for (let j = ws.length - 1; j > 0; j -= 1) {
          const l1 = ws.slice(0, j).join(' ').replace(/· /g, '·');
          if (ctx.measure(l1, { size, cls }) <= mw) return [l1, ws.slice(j).join(' ').replace(/· /g, '·')];
        }
        return [str];
      };
      const lines = [{ s: r.label, size: fs, cls: 'viz-label is-focus', weight: 650 }, { s: vText(r.v), size: ctx.fs(20), cls: 'viz-value', weight: 650 }];
      if (r.sub && !small) wrap2(r.sub, ss, 'viz-tick').forEach((t, j) => lines.push({ s: t, size: ss, cls: 'viz-tick', weight: 500, gap: j === 0 ? ss * 0.5 : 0, sub: true }));
      const lh = (q) => q.size * 1.3 + (q.gap || 0);
      while (lines.length > 1 && lines.reduce((s2, q) => s2 + lh(q), 0) > hN - 16) lines.pop();
      if (lines.some((q) => q.sub) && lines.length < 2 + (r.sub && !small ? wrap2(r.sub, ss, 'viz-tick').length : 0)) while (lines.length && lines[lines.length - 1].sub) lines.pop();
      let yy = cy - lines.reduce((s2, q) => s2 + lh(q), 0) / 2;
      lines.forEach((q) => {
        yy += q.gap || 0;
        ctx.text(g, q.s, { x: lx, y: yy + q.size * 0.65, size: q.size, cls: q.cls, weight: q.weight, maxW: mw, keep: false });
        yy += q.size * 1.3;
      });
      boxes.push(g);
    });

    // 강조 활동: 강조 면 화살 상자 안에 가치 · 이름 · 몫
    let res = null;
    if (fi >= 0) {
      const r = rows[fi];
      face = ctx.focusFill(ctx.svg, { d: chev(r.x0, r.cw, hF, fi === 0) }, { dir: 'x' });
      const pct = `전체의 ${ctx.fmt(ctx.div(r.v * 100, sumV), { format: 'percent', digits: 0 })}`;
      const sub = d.focusSub !== undefined ? d.focusSub : (r.sub ? `${r.sub} · ${pct}` : pct);
      const bx = r.x0 + (fi ? notch : 0) + 2;
      const box = { x: bx, y: cy - hF / 2, w: r.x0 + r.cw - bx - 2, h: hF };
      const base = { box, value: r.v, digits: 1, unit, on: face, out: 'none', align: box.w > box.h * 2.6 ? 'side' : 'bl', kind: 'diagram', labelLines: 2 };
      const big = Math.max(ctx.fs(22), Math.min(hF * 0.38, 76));
      for (const t of [{ label: r.label, sub, shrink: false, min: big }, { label: r.label, sub: pct, shrink: false, min: big }, { label: r.label, sub: pct, shrink: false, min: Math.min(big, ctx.fs(36)) }, { label: r.label, shrink: false, min: big }, { label: r.label, min: ctx.fs(22) }, { min: ctx.fs(18) }]) {
        res = ctx.numberIn(ctx.svg, { ...base, ...t });
        if (res.g) break;
      }
      if (!res || !res.g) res = null;
      ctx.el('title', null, face).textContent = `${r.label} ${vText(r.v)}${r.sub ? ' · ' + r.sub : ''}`;
    }

    // 잘린 활동 수: 다발 위 왼쪽 빈 자리
    const more = ctx.moreText('rows');
    if (more) boxes.push(ctx.text(ctx.svg, more, { x: 0, y: cy + hF / 2 + ss * 1.4, size: ss, cls: 'viz-tick' }));

    const t1 = ctx.enter(boxes, { kind: 'fade', delay: 0, stagger: 70, duration: 360 });
    const t2 = face ? ctx.enter(face, { kind: 'grow', axis: 'x', delay: 70 * Math.max(0, fi), duration: 560 }) : 0;
    ctx.enter(res && res.g, { kind: 'fade', dy: 8, delay: Math.max(t2 - 200, 0), duration: 420 });
    const t3 = ctx.enter(pipes, { kind: 'draw', delay: Math.max(t1, t2) - 200, stagger: 80, duration: 620 });
    ctx.enter(ends, { kind: 'fade', delay: t3 - 200, duration: 300 });
  }
});
