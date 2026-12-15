/* 묶음 집계(agg)와 행별 변환(transform). 킷 v1.4 정밀 표식.
   가운데 줄 원본 행은 흰 면 칸, 같은 팀은 가는 테 캡슐로 묶음. 위로는 남색 관이 팀마다 모여 합계 칸 하나(agg)로 줄고,
   아래로는 행마다 그라디언트 관이 곧게 내려가 낮은 강조 띠 하나(transform)에 같은 자리 그대로 합계가 붙음.
   띠 왼쪽 받침에 남는 행 수가 결론 숫자. */
VIZ.define({
  schema: { rows: { min: 1, max: 10, row: { label: 'text', value: 'num' } } },
  draw(ctx, d) {
    const { W, H } = ctx;
    const rows = d.rows;
    const n = rows.length;
    const fs = ctx.fs(15), fsS = ctx.fs(14);

    // 팀 묶음: 같은 이름이 이어진 구간(run)
    const runs = [];
    rows.forEach((r, i) => {
      const last = runs[runs.length - 1];
      if (last && last.label === r.label) last.to = i;
      else runs.push({ label: r.label, from: i, to: i });
    });
    const teams = [...new Set(rows.map((r) => r.label))];
    const total = new Map(teams.map((t) => [t, rows.reduce((s, r) => s + (r.label === t ? r.value : 0), 0)]));
    const fmtV = (v) => ctx.fmt(v, { unit: false, digits: 1 });

    // 가로 자리: 왼쪽 이름 칸 + 행 칸 n개
    const LW = ctx.clamp(W * 0.19, fs * 5.2, 168);
    const X0 = LW + fs * 0.6, AW = W - X0 - 2;
    const pitch = AW / n;
    if (pitch < fs * 1.7) return ctx.empty('판이 좁아 행 칸을 못 그림');
    const xc = (i) => X0 + (i + 0.5) * pitch;
    const gap = ctx.clamp(pitch * 0.09, 3, 9);

    // 세로 자리: 합계 칸 · 관 · 원본 캡슐 · 관 · 강조 띠(바닥)
    const teamLab = fs * 1.45, capPad = gap * 0.9;
    const fixed = teamLab + capPad * 2 + 6;
    let ch = Math.min((H - fixed) / 5.2, fs * 3.7, pitch * 0.92);
    ch = Math.max(ch, fs * 1.6);
    const aggH = ch * 1.0, bandH = ch * 1.15;
    const spare = Math.max(fs * 2, H - fixed - aggH - ch - bandH);
    const link1 = spare * 0.5, link2 = spare * 0.5;
    const aggY = 2;
    const capY = aggY + aggH + link1;
    const cellY = capY + capPad, capB = cellY + ch + teamLab + capPad * 0.4;
    const bandY = H - bandH - 2;
    const vS = ctx.clamp(ch * 0.42, fs, fs * 1.8);
    const rad = ctx.clamp(ch * 0.12, 3, 8);

    const caps = [], cells = [], aggs = [], links = [], labels = [], inBand = [];

    // 원본 칸: 팀 캡슐 + 흰 면 칸 + 값, 캡슐 아래쪽에 팀 이름
    runs.forEach((run) => {
      const x0 = X0 + run.from * pitch + gap * 0.35, x1 = X0 + (run.to + 1) * pitch - gap * 0.35;
      caps.push(ctx.el('rect', { class: 'viz-cap', x: x0, y: capY, width: x1 - x0, height: capB - capY, rx: rad + 5 }));
    });
    rows.forEach((r, i) => {
      const g = ctx.el('g');
      const b = { x: X0 + i * pitch + gap * 1.1, y: cellY, w: pitch - gap * 2.2, h: ch };
      ctx.el('rect', { class: 'viz-box', x: b.x, y: b.y, width: b.w, height: b.h, rx: rad }, g);
      ctx.text(g, fmtV(r.value), { x: xc(i), y: b.y + b.h / 2, size: vS, cls: 'viz-in-value on-bg', anchor: 'middle', maxW: b.w - 4, keep: false });
      ctx.text(g, r.label, { x: xc(i), y: b.y + b.h + teamLab * 0.55, size: fsS, cls: 'viz-tick', anchor: 'middle', maxW: pitch - 2, keep: false });
      cells.push(g);
    });

    // 팀별 합계 칸(agg): 팀 구간 폭의 흰 면 상자, 이름과 합계. 같은 이름이 떨어져 있으면 첫 구간 위에 하나만
    const ah = ctx.fs(8);
    teams.forEach((t) => {
      const own = runs.filter((r) => r.label === t);
      const first = own[0];
      const x0 = X0 + first.from * pitch + gap * 1.1, x1 = X0 + (first.to + 1) * pitch - gap * 1.1;
      const bw = Math.max(x1 - x0, Math.min(pitch * 1.6, AW)), bx = (x0 + x1) / 2 - bw / 2;
      const g = ctx.el('g');
      ctx.el('rect', { class: 'viz-box is-lift', x: bx, y: aggY, width: bw, height: aggH, rx: rad }, g);
      const cx = bx + bw / 2, cy = aggY + aggH / 2;
      const nameW = ctx.measure(t, { size: fs, cls: 'viz-label' }), valW = ctx.measure(fmtV(total.get(t)), { size: vS, cls: 'viz-in-value' });
      if (nameW + valW + fs * 0.7 <= bw - 8) {
        const sx = cx - (nameW + valW + fs * 0.7) / 2;
        ctx.text(g, t, { x: sx, y: cy, size: fs, cls: 'viz-label', anchor: 'start', keep: false });
        ctx.text(g, fmtV(total.get(t)), { x: sx + nameW + fs * 0.7, y: cy, size: vS, cls: 'viz-in-value on-bg', anchor: 'start', keep: false });
      } else {
        ctx.text(g, fmtV(total.get(t)), { x: cx, y: cy, size: vS, cls: 'viz-in-value on-bg', anchor: 'middle', maxW: bw - 4, keep: false });
      }
      aggs.push(g);
      // 팀 행 → 합계 칸: 모여드는 남색 관
      const members = rows.map((r, i) => (r.label === t ? i : -1)).filter((i) => i >= 0);
      const m = members.length, spread = Math.min(fs * 0.7, bw / (m + 1));
      members.forEach((i, k) => {
        const x0p = xc(i), y0p = capY - 1;
        const x1p = cx + (k - (m - 1) / 2) * spread, y1p = aggY + aggH + 2;
        const my = (y0p + y1p) / 2;
        links.push(ctx.el('path', { class: 'viz-pipe r3', d: `M${x0p},${y0p}C${x0p},${my} ${x1p},${my} ${x1p},${y1p + ah * 0.8}` }));
      });
      links.push(ctx.arrowHead(ctx.svg, { x: cx, y: aggY + aggH + 2, dir: 'up', size: ah, cls: 'viz-arrow' }));
    });

    // 주인공: 행별 합계 띠(transform). 왼쪽 받침에 남는 행 수, 오른쪽엔 행마다 제 자리에 합계
    const band = { x: 0, y: bandY, w: W, h: bandH };
    const face = ctx.focusFill(ctx.svg, { ...band, r: Math.min(bandH / 2, rad + 8) }, { dir: 'x' });
    const bS = ctx.clamp(Math.min(bandH * 0.46, pitch * 0.42), fs, fs * 2.1);
    rows.forEach((r, i) => {
      const v = fmtV(total.get(r.label));
      inBand.push(ctx.text(ctx.svg, v, { x: xc(i), y: bandY + bandH / 2, size: bS, cls: 'viz-in-value ' + ctx.onClass(face, xc(i), bandY + bandH / 2), anchor: 'middle', maxW: pitch - 4, keep: false }));
    });
    const num = ctx.numberIn(ctx.svg, { box: { x: fs * 0.3, y: bandY, w: LW - fs * 0.1, h: bandH }, value: n, unit: '행', on: face, align: 'side', kind: 'diagram', out: 'none' });

    // 원본 행 → 띠: 곧게 내려가는 그라디언트 관
    rows.forEach((r, i) => {
      const x = xc(i), y0p = capB + 1, y1p = bandY - 2;
      if (y1p - y0p <= ah * 1.8) return;
      const line = ctx.el('path', { class: 'viz-pipe', d: `M${x},${y0p}L${x},${y1p - ah * 0.8}` });
      line.style.stroke = ctx.focusStroke({ x1: 0, y1: y0p, x2: 0, y2: y1p });
      links.push(line);
      links.push(ctx.arrowHead(ctx.svg, { x, y: y1p, dir: 'down', size: ah, cls: 'viz-arrow is-focus', fill: line.style.stroke }));
    });

    // 왼쪽 이름 칸: 한글 풀이 + 영어 꼬리표
    const head = (s1, s2, cy, strong) => {
      labels.push(ctx.text(ctx.svg, s1, { x: 0, y: cy - fs * 0.62, size: ctx.fs(16), cls: strong ? 'viz-label is-focus' : 'viz-label', anchor: 'start', maxW: LW - 4 }));
      labels.push(ctx.text(ctx.svg, s2, { x: 0, y: cy + fs * 0.72, size: fsS, cls: 'viz-tick', anchor: 'start', maxW: LW - 4 }));
    };
    head('팀별 합계', `agg · ${teams.length}행`, aggY + aggH / 2, false);
    head('원본 매출', `${n}행 · ${d.unit || '만 원'}`, cellY + ch / 2, false);
    labels.push(ctx.text(ctx.svg, '행별 합계', { x: 0, y: bandY - fs * 2.15, size: ctx.fs(16), cls: 'viz-label is-focus', anchor: 'start', maxW: LW - 4 }));
    labels.push(ctx.text(ctx.svg, 'transform', { x: 0, y: bandY - fs * 0.85, size: fsS, cls: 'viz-tick', anchor: 'start', maxW: LW - 4 }));

    const e1 = ctx.enter([...caps, ...cells], { kind: 'fade', delay: 40, stagger: Math.min(14, 240 / Math.max(1, n)), duration: 300 });
    const e2 = ctx.enter([...aggs, ...labels], { kind: 'fade', delay: e1 - 120, duration: 320 });
    const e3 = ctx.enter(face, { kind: 'fade', delay: e2 - 160, duration: 460 });
    ctx.enter([...(num.g ? [num.g] : []), ...inBand], { kind: 'fade', delay: e3 - 200, dy: 6, duration: 360 });
    ctx.enter(links, { kind: 'fade', delay: e2 - 100, stagger: 18, duration: 300 });
  }
});
