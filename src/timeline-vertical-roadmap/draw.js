/* 세로 로드맵(정밀 표식): 왼쪽 시기 열 옆에 남색 가는 줄기 하나, 단계마다 흰 고리 마디. 지난 단계 구간은 실선·심 찬 마디,
   앞으로 할 단계 구간은 점선·빈 고리. 지금 단계만 마디에서 오른쪽으로 가지가 뻗어 받침 면이 되고 그 안에 진척률과 단계 이름,
   받침 아래쪽에 진척 막대(옅은 선 위 채운 선). 강조 면은 판 넓이 4분의 1 이하. 킷 v1.4 */
VIZ.define({
  schema: { steps: { min: 1, max: 8, row: { when: 'text?', label: 'text', desc: 'text?' } } },
  fields: { current: 'text|num?', progress: 'num?', nowWord: 'text?' },
  draw(ctx, d) {
    const { W, H } = ctx;
    if (W < 160 || H < 120) return ctx.empty('그릴 자리가 너무 좁음');
    const fs = ctx.fs(16), ts = ctx.fs(14), ws = ctx.fs(15);
    const steps = d.steps.map((r) => ({ when: r.when ? String(r.when) : '', label: String(r.label), desc: r.desc ? String(r.desc) : '' }));
    const n = steps.length;

    // 지금 단계: current(0부터 번호 | 단계 이름 | 시기), 없으면 첫 단계
    let ci = -1;
    const cur = d.current;
    if (typeof cur === 'number' && Number.isInteger(cur) && cur >= 0 && cur < n) ci = cur;
    else if (cur !== undefined && cur !== null) ci = steps.findIndex((s) => s.label === String(cur) || (s.when && s.when === String(cur)));
    if (ci < 0) ci = 0;

    // 가로: 시기 열 · 줄기 · 글 열
    const hasWhen = steps.some((s) => s.when);
    const whenW = hasWhen ? Math.min(W * 0.26, Math.max(...steps.map((s) => ctx.measure(s.when, { size: ws, cls: 'viz-label is-focus', weight: 700 }) + 1))) : 0;
    const nr = ctx.clamp(fs * 0.42, 5, 8);                 // 마디 고리 반지름
    const spX = (hasWhen ? whenW + ws * 1.2 : 0) + nr + 2;  // 줄기 x
    const textX = spX + nr + ctx.clamp(W * 0.02, 10, 20);

    // 세로: 지금 단계 줄이 판 높이 약 40%, 나머지는 같은 높이
    const vg = ctx.clamp(H * 0.012, 3, 7);
    const rowMin = fs * 1.5;
    const others = n - 1;
    let curH = n === 1 ? H : H * 0.4;
    let rowH = others ? (H - curH - vg * others) / others : 0;
    if (others && rowH < rowMin) { rowH = rowMin; curH = Math.max(H * 0.3, H - others * (rowMin + vg)); }
    if (others && rowH > fs * 5.2) { rowH = fs * 5.2; curH = Math.min(H * 0.56, H - others * (rowH + vg)); }
    const used = curH + others * (rowH + vg);
    let y = Math.max(0, (H - used) / 2);
    const rowsY = steps.map((s, i) => { const h = i === ci ? curH : rowH; const r = { y, h, cy: y + h / 2 }; y += h + vg; return r; });

    // 받침 면 자리: 지금 단계 줄 안, 줄기 오른쪽. 넓이는 판의 4분의 1 이하
    const C = steps[ci], R = rowsY[ci];
    const hasP = Number.isFinite(d.progress);
    const pv = hasP ? ctx.clamp(Math.round(d.progress), 0, 100) : null;
    const trackH = hasP ? fs * 1.5 : 0;
    const bx = textX - nr * 0.5;
    const ls = ctx.fs(parseFloat(ctx.css('--num-label-size')) || 22);
    const needW = Math.max(ctx.measure(C.label, { size: ls, cls: 'viz-in-name' }), ctx.measure(C.desc, { size: ctx.fs(Math.max(14, ls * 0.72)), cls: 'viz-in-sub' })) * 1.9 + fs * 2;
    const bw = Math.max(Math.min(W - bx, (W * H * 0.25) / Math.max(1, R.h), Math.max(needW, W * 0.5)), Math.min(W - bx, fs * 8));
    const plinth = { x: bx, y: R.y, w: bw, h: R.h };
    const sw = nr * 2 + 4;   // 가지 굵기
    const stem = { x: spX - sw / 2, y: R.cy - sw / 2, w: bx - (spX - sw / 2), h: sw };

    // 1) 줄기: 지난 구간 실선, 남은 구간 점선
    const lines = [];
    const yFirst = rowsY[0].cy, yLast = rowsY[n - 1].cy, yCur = R.cy;
    if (yCur > yFirst) lines.push(ctx.el('path', { class: 'viz-pipe r2', d: `M${spX},${yFirst}L${spX},${yCur}` }));
    if (yLast > yCur) lines.push(ctx.el('path', { class: 'viz-pipe r4 is-dash', d: `M${spX},${yCur}L${spX},${yLast}` }));
    lines.forEach((l) => { l.style.strokeWidth = '2px'; });

    // 2) 지금 단계: 마디에서 뻗은 가지 + 받침 면
    const face = ctx.focusFill(ctx.svg, { stem, plinth, side: 'right', r: 14, fillet: 10 }, { dir: 'x' });
    const curDot = ctx.el('circle', { class: 'viz-on-dot', cx: spX, cy: R.cy, r: nr * 0.5 });

    // 받침 안 숫자: 이름·설명·진척률. 진척 막대 자리는 아래에 남김
    const pad = ctx.clamp(fs * 0.9, 10, 20);
    const nbox = { x: plinth.x + pad * 0.4, y: plinth.y, w: plinth.w - pad * 0.4, h: plinth.h - trackH };
    const value = hasP ? pv : (d.nowWord ? String(d.nowWord) : '지금');
    const base = { box: nbox, value, digits: 0, unit: hasP ? '%' : '', on: face, out: 'none', align: 'bl', kind: 'diagram' };
    let res = ctx.numberIn(ctx.svg, { ...base, label: C.label, sub: C.desc || undefined });
    if (!res.g) res = ctx.numberIn(ctx.svg, { ...base, min: ctx.fs(18) });
    const track = [];
    if (hasP && res.g) {
      const tx0 = plinth.x + pad, tx1 = plinth.x + plinth.w - pad, ty = plinth.y + plinth.h - trackH * 0.62;
      const t0 = ctx.el('line', { class: 'viz-on-line', x1: tx0, x2: tx1, y1: ty, y2: ty });
      t0.style.strokeWidth = '3px'; t0.style.strokeLinecap = 'round';
      track.push(t0);
      if (pv > 0) {
        const t1 = ctx.el('line', { class: 'viz-on-line', x1: tx0, x2: tx0 + (tx1 - tx0) * pv / 100, y1: ty, y2: ty });
        t1.style.strokeWidth = '3px'; t1.style.strokeOpacity = '1'; t1.style.strokeLinecap = 'round';
        track.push(t1);
      }
    }

    // 3) 다른 단계: 마디와 글
    const nodes = [], texts = [];
    steps.forEach((s, i) => {
      const { y: ry, h, cy } = rowsY[i];
      const isCur = i === ci, past = i < ci;
      if (s.when) texts.push(ctx.text(ctx.svg, s.when, { x: spX - nr - ws * 0.7, y: cy, size: ws, cls: isCur ? 'viz-label is-focus' : past ? 'viz-label' : 'viz-tick', anchor: 'end', weight: isCur ? 700 : 400, maxW: whenW, keep: false }));
      if (isCur) return;
      const g = ctx.el('g');
      const ring = ctx.el('circle', { class: 'viz-node', cx: spX, cy, r: nr }, g);
      if (past) ctx.el('circle', { class: 'viz-core', cx: spX, cy, r: nr * 0.45 }, g);
      else { ring.style.strokeDasharray = '2 2'; ring.style.strokeOpacity = '.8'; }
      nodes.push(g);
      const tw = W - textX;
      const two = s.desc && h >= fs * 1.25 + ts * 1.35 + 4;
      const lab = ctx.text(ctx.svg, s.label, { x: textX, y: two ? ry + h / 2 - ts * 0.7 : cy, size: fs, cls: past ? 'viz-label' : 'viz-label', weight: past ? 650 : 500, maxW: tw, keep: false });
      if (!past) lab.style.opacity = '.78';
      texts.push(lab);
      if (s.desc) {
        if (two) texts.push(ctx.text(ctx.svg, s.desc, { x: textX, y: ry + h / 2 + fs * 0.62, size: ts, cls: 'viz-tick', maxW: tw, keep: false }));
        else {
          const lw = ctx.measure(s.label, { size: fs, cls: 'viz-label', weight: past ? 650 : 500 });
          const room = tw - lw - fs * 0.8;
          if (room > ts * 6) texts.push(ctx.text(ctx.svg, s.desc, { x: textX + lw + fs * 0.8, y: cy, size: ts, cls: 'viz-tick', maxW: room, keep: false }));
        }
      }
    });

    const more = ctx.moreText('steps');
    if (more) texts.push(ctx.text(ctx.svg, more, { x: W, y: H - ts * 0.6, size: ts, cls: 'viz-tick', anchor: 'end', keep: false }));

    // 등장: 강조 가지·받침 → 숫자 → 줄기·마디 → 글
    const t1 = ctx.enter(face, { kind: 'grow', axis: 'x', delay: 80, duration: 560 });
    ctx.enter([res && res.g, curDot, ...track], { kind: 'fade', dy: 8, delay: t1 - 180, duration: 420 });
    ctx.enter(lines, { kind: 'draw', delay: 120, duration: 600 });
    ctx.enter(nodes, { kind: 'fade', delay: 200, stagger: 60, duration: 320 });
    ctx.enter(texts, { kind: 'fade', delay: 240, duration: 420 });
  }
});
