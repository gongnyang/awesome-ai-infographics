/* 병합 거리 나무(dendrogram): 표본은 아래 한 줄, 두 가지가 만나는 높이가 병합 거리(왼쪽 눈금). 잎 순서는 병합 기록을 따라 가지가 엇갈리지 않게 다시 셈.
   절단 거리 아래 가지는 짙은 남색 선, 위 가지는 옅은 선. 주인공은 절단선 하나: 가로 가는 강조 줄기 + 오른쪽 받침이 한 몸이고 받침 안에 절단 거리.
   줄기가 가로지르는 가지마다 면 위 점, 그 아래 무리마다 옅은 캡슐에 무리 이름. 킷 v1.4 */
VIZ.define({
  schema: { rows: { min: 2, max: 24, row: { label: 'text' } } },
  fields: { merges: 'list', cut: 'num', groupNames: 'list?', axisLabel: 'text?', cutLabel: 'text?' },
  draw(ctx, d) {
    const { W, H, svg } = ctx;
    if (W < 200 || H < 150) return ctx.empty('그릴 자리가 너무 좁음');
    const n = d.rows.length, fs = ctx.fs(15), ts = ctx.fs(14);
    const merges = (Array.isArray(d.merges) ? d.merges : []).filter((m) => Array.isArray(m) && m.length >= 3).map((m) => [m[0] | 0, m[1] | 0, Number(m[2])]);
    if (merges.length !== n - 1 || !Number.isFinite(d.cut)) return ctx.empty('병합 기록이 표본 수와 맞지 않음');
    {
      const used = new Set();
      const bad = merges.some((m, t) => !(m[0] >= 0 && m[1] >= 0 && m[0] < n + t && m[1] < n + t && m[0] !== m[1] && !used.has(m[0]) && !used.has(m[1]) && Number.isFinite(m[2]) && m[2] >= 0) || (used.add(m[0]), used.add(m[1]), false));
      if (bad) return ctx.empty('병합 기록이 나무가 아님');
    }
    // 마디: 0..n-1 잎, n.. 병합
    const kids = merges.map((m) => [m[0], m[1]]), hgt = (k) => (k < n ? 0 : merges[k - n][2]);
    const order = [];
    (function dfs(k) { if (k < n) { order.push(k); return; } dfs(kids[k - n][0]); dfs(kids[k - n][1]); })(n + merges.length - 1);
    if (order.length !== n) return ctx.empty('병합 기록이 나무가 아님');

    // 판 나누기
    const cutLabel = d.cutLabel || '절단 거리';
    const pw = ctx.clamp(W * 0.2, 96, 230);
    const axL = d.axisLabel || '병합 거리';
    const tickW = ctx.measure('10', { size: ts, cls: 'viz-tick' }) + ts * 0.8;
    const x0 = tickW + fs * 0.3, x1 = W - pw - fs * 0.8;
    const capH = ctx.clamp(fs * 1.7, 22, 32), labH = fs * 1.6;
    const top = fs * 1.9, bot = H - capH - labH - fs * 0.5;
    const maxH = Math.max(d.cut, ...merges.map((m) => m[2]));
    const tk = ctx.ticks(0, maxH * 1.04, 5);
    const Y = ctx.linear([0, tk.hi], [bot, top]);
    const step = (x1 - x0) / n, lx = (i) => x0 + (i + 0.5) * step;
    const pos = {};
    order.forEach((k, i) => { pos[k] = { x: lx(i), y: bot }; });

    // 눈금: 가는 선 없이 값만, 축 이름은 위
    const axis = ctx.el('g');
    tk.values.forEach((v) => ctx.text(axis, String(+v.toFixed(2)), { x: tickW - ts * 0.5, y: Y(v), size: ts, cls: 'viz-tick', anchor: 'end' }));
    ctx.text(axis, axL, { x: 0, y: fs * 0.6, size: ts, cls: 'viz-label', weight: 600 });
    ctx.el('line', { class: 'viz-hair', x1: x0 - 2, x2: x1 + step * 0.2, y1: bot, y2: bot }, axis);

    // 가지
    const yc = Y(d.cut), low = [], high = [], nodes = [], cross = [];
    merges.forEach((m, t) => {
      const a = pos[m[0]], b = pos[m[1]], hy = Y(m[2]), k = n + t;
      const under = m[2] <= d.cut;
      const e = ctx.el('path', { class: under ? 'viz-pipe r1' : 'viz-pipe r4', d: `M${a.x},${a.y}V${hy}H${b.x}V${b.y}` });
      e.style.strokeWidth = under ? '1.8px' : '1.3px';
      (under ? low : high).push(e);
      // 절단선이 지나는 세로 가지: 아래 마디 높이 < 절단 < 위 마디 높이
      [[m[0], a], [m[1], b]].forEach(([c, p]) => { if (hgt(c) < d.cut && m[2] > d.cut) cross.push({ k: c, x: p.x }); });
      pos[k] = { x: (a.x + b.x) / 2, y: hy };
      nodes.push(ctx.el('circle', { class: 'viz-dot', cx: pos[k].x, cy: hy, r: under ? 2.6 : 2.2 }));
    });

    // 잎 이름
    const leaves = ctx.el('g');
    order.forEach((k, i) => ctx.text(leaves, String(d.rows[k].label), { x: lx(i), y: bot + labH * 0.55, size: fs, cls: 'viz-label', weight: 600, anchor: 'middle', maxW: step }));

    // 무리: 절단선이 지나는 가지마다 그 아래 잎 묶음, 옅은 캡슐 + 이름
    const leafOf = (k) => { const out = []; (function go(c) { if (c < n) out.push(c); else { go(kids[c - n][0]); go(kids[c - n][1]); } })(k); return out; };
    const names = Array.isArray(d.groupNames) ? d.groupNames.map(String) : [];
    const caps = ctx.el('g');
    cross.sort((a, b) => a.x - b.x).forEach((c, gi) => {
      const ids = leafOf(c.k).map((k) => order.indexOf(k)), i0 = Math.min(...ids), i1 = Math.max(...ids);
      const cx0 = lx(i0) - step * 0.42, cx1 = lx(i1) + step * 0.42, cy = bot + labH + fs * 0.25;
      ctx.el('rect', { class: 'viz-cap', x: cx0, y: cy, width: cx1 - cx0, height: capH, rx: capH / 2 }, caps);
      const nm = names[gi] || `${ids.length}개 표본`;
      ctx.text(caps, nm, { x: (cx0 + cx1) / 2, y: cy + capH / 2, size: ts, cls: 'viz-label', weight: 700, anchor: 'middle', maxW: cx1 - cx0 - ts });
    });

    // 강조: 절단선 줄기 + 오른쪽 받침
    let face = null, num = null;
    const sh = ctx.clamp(fs * 0.42, 5, 8);
    const ph = ctx.clamp(H * 0.24, fs * 3.2, 120);
    const plinth = { x: W - pw, y: ctx.clamp(yc - ph / 2, 0, bot - ph), w: pw, h: ph };
    const sy = ctx.clamp(yc, plinth.y + sh, plinth.y + plinth.h - sh);
    face = ctx.focusFill(svg, { stem: { x: x0 - 2, y: sy - sh / 2, w: plinth.x - x0 + 4, h: sh }, plinth, side: 'right', r: 14, fillet: 8, cap: 'round' }, { dir: 'x' });
    const dots = cross.map((c) => ctx.el('circle', { class: 'viz-on-dot', cx: c.x, cy: sy, r: sh * 0.36 }, face));
    const opt = { box: face.vizPlinth, value: d.cut, digits: 1, on: face, out: 'none', kind: 'diagram', min: ctx.fs(18) };
    num = ctx.numberIn(svg, { ...opt, label: cutLabel, align: 'bl' });
    if (!num.inside) { if (num.g) num.g.remove(); num = ctx.numberIn(svg, opt); }

    const t1 = ctx.enter(low, { kind: 'draw', duration: 700 });
    ctx.enter(high, { kind: 'draw', delay: t1 - 200, duration: 500 });
    const t2 = ctx.enter(face, { kind: 'grow', axis: 'x', delay: t1 - 100, duration: 520 });
    ctx.enter(num && num.g, { kind: 'fade', dy: 6, delay: t2 - 150, duration: 320 });
    ctx.enter([...nodes, axis, leaves, caps, ...dots], { kind: 'fade', delay: 150, duration: 360 });
  }
});
