/* 오르막 단계: 단계마다 비탈 + 평지 한 칸씩 이어 붙인 산 능선. 평지 높이가 그 단계의 값(난도·누적 시간·누적 건수)이라
   오르막이 어디서 가팔라지는지(또는 정점 뒤 내려가는지)가 능선 모양으로 보임.
   능선은 남색 선: 지나온 단계는 짙은 실선, 남은 단계는 점선. 능선 아래는 옅은 톤 면(지나온 쪽이 조금 짙음).
   평지마다 흰 고리 마디와 작은 값. 지금 서 있는 단계는 능선 토막을 그라디언트 선으로 잇고,
   그 평지 마디에서 가는 강조 줄기를 위로 세워 받침 안에 그 단계 값(또는 결론 낱말)과 설명. 이름은 땅 아래 줄. 킷 v1.4 */
VIZ.define({
  schema: { steps: { min: 1, max: 8, row: { label: 'text', value: 'num?', desc: 'text?' } } },
  fields: { current: 'text|num?', nowWord: 'text?' },
  draw(ctx, d) {
    const { W, H } = ctx;
    if (W < 160 || H < 120) return ctx.empty('그릴 자리가 너무 좁음');
    const fs = ctx.fs(16), ts = ctx.fs(14);
    const unit = d.unit === undefined || d.unit === null ? '' : String(d.unit);
    const steps = d.steps.map((r) => ({
      label: String(r.label),
      desc: r.desc ? String(r.desc) : '',
      v: typeof r.value === 'number' && isFinite(r.value) ? r.value : null
    }));
    const n = steps.length;

    let ci = -1;
    const cur = d.current;
    if (typeof cur === 'number' && Number.isInteger(cur) && cur >= 0 && cur < n) ci = cur;
    else if (cur !== undefined && cur !== null) ci = steps.findIndex((s) => s.label === String(cur));
    if (ci < 0) ci = 0;

    // 가로: 지금 단계 칸은 1.5칸 폭
    const extra = n > 1 ? 0.5 : 0;
    const u = W / (n + extra);
    const cells = [];
    let x = 0;
    steps.forEach((s, i) => { const w = u * (i === ci ? 1 + extra : 1); cells.push({ x0: x, x1: x + w, w }); x += w; });

    // 세로: 땅 아래 이름 줄(넘치면 두 줄), 위는 값 글자 자리
    const lst = { size: fs, cls: 'viz-label', weight: 650 };
    const two = steps.some((s, i) => ctx.measure(s.label, lst) > cells[i].w - 8);
    const LB = fs * 1.25 * (two ? 2 : 1) + 12;
    const base = H - LB;
    const topY = ts * 2.2;
    const MH = base - topY;
    const vals = steps.map((s) => (s.v !== null && s.v > 0 ? s.v : 0));
    const vmax = Math.max(0, ...vals);
    const anyV = vmax > 0;
    // 값이 없으면 차례대로 오르는 계단. 땅에 붙은 평지도 조금 띄워 선이 보이게
    const hOf = (i) => (anyV ? MH * ctx.div(vals[i], vmax) : MH * (i + 1) / n);
    const ys = steps.map((s, i) => base - Math.max(6, hOf(i)));

    // 능선 꼭짓점: 칸마다 비탈 시작(앞 높이) → 평지 시작 → 칸 끝
    const sl = (i) => Math.min(u * 0.34, cells[i].w * 0.4);
    const seg = steps.map((s, i) => {
      const c = cells[i], yPrev = i === 0 ? base : ys[i - 1];
      return { a: [c.x0, yPrev], b: [c.x0 + sl(i), ys[i]], c: [c.x1, ys[i]], mid: c.x0 + sl(i) + (c.x1 - c.x0 - sl(i)) / 2 };
    });
    const ridgeD = (i0, i1) => { let s = ''; for (let i = i0; i <= i1; i++) s += `${i === i0 ? 'M' : 'L'}${seg[i].a[0]} ${seg[i].a[1]}L${seg[i].b[0]} ${seg[i].b[1]}L${seg[i].c[0]} ${seg[i].c[1]}`; return s; };
    const areaD = (i0, i1) => `${ridgeD(i0, i1)}L${seg[i1].c[0]} ${base}L${seg[i0].a[0]} ${base}Z`;

    const back = [], lines = [], nodes = [], texts = [];
    // 능선 아래 옅은 면: 지나온 쪽(지금 단계 포함)과 남은 쪽
    const areaPast = ctx.el('path', { class: 'viz-cap', d: areaD(0, ci) });
    areaPast.style.stroke = 'none';
    back.push(areaPast);
    if (ci < n - 1) {
      const areaNext = ctx.el('path', { class: 'viz-cap', d: areaD(ci + 1, n - 1) });
      areaNext.style.stroke = 'none'; areaNext.style.fillOpacity = '.45';
      back.push(areaNext);
    }
    back.push(ctx.el('line', { class: 'viz-hair', x1: 0, y1: base, x2: W, y2: base }));

    // 능선 선: 지나온 실선, 지금 단계 토막 그라디언트, 남은 점선
    if (ci > 0) { const p = ctx.el('path', { class: 'viz-pipe r1', d: ridgeD(0, ci - 1) }); p.style.strokeWidth = '2.5px'; lines.push(p); }
    const cp = ctx.el('path', { class: 'viz-pipe r1', d: ridgeD(ci, ci) });
    cp.style.strokeWidth = '3.5px';
    cp.style.stroke = ctx.focusStroke({ x1: seg[ci].a[0], y1: 0, x2: seg[ci].c[0], y2: 0 });
    lines.push(cp);
    if (ci < n - 1) { const p = ctx.el('path', { class: 'viz-pipe r3 is-dash', d: ridgeD(ci + 1, n - 1) }); p.style.strokeWidth = '2px'; lines.push(p); }

    // 평지 마디와 값
    const nr = ctx.clamp(u * 0.05, 4.5, 7);
    steps.forEach((s, i) => {
      if (i === ci) return;
      const past = i < ci, cx = seg[i].mid, cy = ys[i];
      const g = ctx.el('g');
      const ring = ctx.el('circle', { class: 'viz-node', cx, cy, r: nr }, g);
      if (past) { ring.style.stroke = 'var(--ink-ramp-1)'; ctx.el('circle', { class: 'viz-core', cx, cy, r: nr * 0.42 }, g); }
      nodes.push(g);
      if (s.v !== null) {
        const vs = ctx.fmt(s.v, { unit: false, digits: Number.isInteger(s.v) ? 0 : 1 }) + unit;
        texts.push(ctx.text(ctx.svg, vs, { x: cx, y: cy - nr - ts * 0.75, size: ts, cls: 'viz-value', weight: past ? 700 : 500, anchor: 'middle', maxW: cells[i].w - 4, keep: false }));
      }
    });

    // 강조: 지금 평지 마디에서 위로 선 줄기 + 받침(한 몸)
    const sc = seg[ci], fy = ys[ci], fcx = sc.mid;
    const stemW = ctx.clamp(u * 0.09, 8, 14);
    const plW = Math.min(W - 8, Math.max(cells[ci].w * 1.6, fs * 13), fs * 19);
    const plH = ctx.clamp(H * 0.17, fs * 3.4, fs * 5.2);
    let plx = ctx.clamp(fcx - plW * 0.62, 4, W - 4 - plW);
    // 받침은 다음 칸 비탈 안쪽까지만(오른쪽 높은 능선과 안 겹치게)
    if (ci < n - 1 && ys[ci + 1] < fy) plx = Math.min(plx, cells[ci].x1 - plW - 4);
    plx = Math.max(4, Math.min(plx, fcx - stemW / 2 - 6));
    plx = Math.min(plx, fcx + stemW / 2 + 6 - plW);
    // 받침 아래 끝: 덮는 칸들의 평지 값 글자보다 위
    let floor = fy - Math.max(fs * 1.8, MH * 0.12);
    steps.forEach((s, i) => { if (i !== ci && cells[i].x1 > plx && cells[i].x0 < plx + plW) floor = Math.min(floor, ys[i] - nr - ts * 1.7); });
    let ply = Math.max(4, floor - plH);
    let side = 'top';
    let plinth, stem;
    if (floor - ply >= plH * 0.8) {
      plinth = { x: plx, y: ply, w: plW, h: Math.min(plH, floor - ply) };
      stem = { x: fcx - stemW / 2, y: plinth.y + plinth.h, w: stemW, h: Math.max(4, fy - plinth.y - plinth.h) };
    } else {
      // 위에 자리가 없으면 평지 아래 면 안으로 내림
      side = 'bottom';
      const room = base - fy;
      const h2 = Math.min(plH, room - fs * 1.2);
      plinth = { x: plx, y: base - h2 - 4, w: plW, h: h2 };
      stem = { x: fcx - stemW / 2, y: fy, w: stemW, h: Math.max(4, plinth.y - fy) };
    }
    const face = ctx.focusFill(ctx.svg, { stem, plinth, side, r: 14, fillet: 10 }, { dir: 'y' });
    const s = steps[ci];
    let value, uu = '';
    if (s.v !== null && !d.nowWord) { value = s.v; uu = unit; }
    else value = d.nowWord ? String(d.nowWord) : '지금';
    const digits = typeof value === 'number' && !Number.isInteger(value) ? 1 : 0;
    const b = { box: face.vizPlinth, value, digits, unit: uu, on: face, out: 'none', kind: 'diagram' };
    let res = null;
    const tries = [
      { sub: s.desc || undefined, align: 'side', labelMaxW: plW * 0.56, min: ctx.fs(34), shrink: false },
      face.vizPlinth.h >= fs * 4.4 && { label: s.desc || undefined, labelLines: 2, align: 'side', labelMaxW: plW * 0.5, min: ctx.fs(34), shrink: false },
      { sub: s.desc || undefined, align: 'bl', min: ctx.fs(24), shrink: false },
      { min: ctx.fs(16) }
    ];
    // 숫자가 받침 높이의 72% 이상으로 들어갈 때만 글을 곁들임(아니면 다음 시도)
    const list = tries.filter(Boolean);
    for (let k = 0; k < list.length; k++) {
      if (res && res.g) res.g.remove();
      res = ctx.numberIn(ctx.svg, { ...b, ...list[k] });
      if (res.inside && (res.size >= face.vizPlinth.h * 0.72 || k === list.length - 1)) break;
    }
    // 줄기 발: 강조 면 위 점
    const foot = ctx.el('circle', { class: 'viz-on-dot', cx: fcx, cy: fy, r: stemW * 0.24 });

    // 땅 아래 이름
    steps.forEach((st, i) => {
      const c = cells[i], isC = i === ci;
      texts.push(ctx.text(ctx.svg, st.label, {
        x: c.x0 + 4, y: base + 10 + fs * 0.62,
        size: fs, cls: isC ? 'viz-label is-focus' : 'viz-label', weight: isC ? 700 : i < ci ? 600 : 500,
        maxW: c.w - 8, lines: two ? 2 : 1, keep: false
      }));
    });
    if (two) texts.forEach((t) => { if (t && t.tagName === 'text' && t.vizLines === 2) t.querySelectorAll('tspan').forEach((sp, k) => { if (!k) sp.setAttribute('dy', 0); }); });

    const more = ctx.moreText('steps');
    if (more) texts.push(ctx.text(ctx.svg, more, { x: W, y: ts * 0.6, size: ts, cls: 'viz-tick', anchor: 'end', keep: false }));

    // 겹 순서: 면 → 능선 → 마디 → 강조 → 숫자 → 글자
    const svg = ctx.svg;
    back.concat(lines, nodes, [face, foot, res && res.g], texts).forEach((el) => { if (el) svg.appendChild(el); });

    ctx.enter(back, { kind: 'fade', delay: 0, duration: 420 });
    const t1 = ctx.enter(lines, { kind: 'draw', delay: 80, stagger: 260, duration: 700 });
    ctx.enter(nodes, { kind: 'fade', delay: 300, stagger: 60, duration: 300 });
    const t2 = ctx.enter(face, { kind: 'grow', axis: 'y', delay: Math.max(200, t1 - 500), duration: 560 });
    ctx.enter([foot, res && res.g], { kind: 'fade', dy: 6, delay: t2 - 150, duration: 420 });
    ctx.enter(texts, { kind: 'fade', delay: 220, duration: 420 });
  }
});
