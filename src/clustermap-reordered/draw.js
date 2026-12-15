/* 군집 재정렬 열지도(clustermap): 행·열을 평균 연결법 나무 순서로 다시 세운 칸 행렬. 왼쪽 행 나무·위 열 나무는 가는 남색 선,
   가지가 만나는 높이가 두 묶음 사이 거리. 칸은 이용률만큼 짙은 남색 톤(1px 틈), 왼쪽 위 빈 모서리에 톤 범례.
   재정렬로 드러난 강조 덩어리(주인공 집단 × 그 집단의 높은 행동) 한 곳만 강조 면, 그 안에 덩어리 평균.
   그 덩어리로 들어오는 행·열 가지만 강조 그라디언트. 오른쪽 가는 괄호에 집단 이름. 킷 v1.4
   평균 연결법(UPGMA) 계산은 자체 코드. */
function clusterAxis(vectors) {
  const dist = vectors.map((a) => vectors.map((b) => Math.hypot(...a.map((v, i) => v - b[i]))));
  const nodes = vectors.map((_, i) => ({ ids: [i], height: 0 }));
  while (nodes.length > 1) {
    let best = Infinity, p = 0, q = 1;
    for (let i = 0; i < nodes.length; i++) for (let j = i + 1; j < nodes.length; j++) {
      const a = nodes[i].ids, b = nodes[j].ids;
      const score = a.reduce((s, u) => s + b.reduce((t, v) => t + dist[u][v], 0), 0) / (a.length * b.length);
      if (score < best) { best = score; p = i; q = j; }
    }
    const a = nodes[p], b = nodes[q];
    nodes.splice(q, 1); nodes.splice(p, 1, { ids: [...a.ids, ...b.ids], height: best, a, b });
  }
  return nodes[0];
}
VIZ.define({
  schema: { rows: { min: 2, max: 24, row: { label: 'text', values: 'list' } } },
  fields: { columns: 'list', focusColumn: 'text?', groups: 'any?', focusLabel: 'text?', legendLabel: 'text?' },
  draw(ctx, d) {
    const { W, H, svg } = ctx;
    if (W < 200 || H < 150) return ctx.empty('그릴 자리가 너무 좁음');
    const cols0 = Array.isArray(d.columns) ? d.columns.map(String) : [];
    const values = d.rows.map((r) => (Array.isArray(r.values) ? r.values.map(Number) : []));
    if (!cols0.length || values.some((a) => a.length !== cols0.length || a.some((v) => !Number.isFinite(v)))) return ctx.empty('행렬 값이 열 수와 맞지 않음');
    const labels = d.rows.map((r) => String(r.label));
    const fs = ctx.fs(15), ts = ctx.fs(14);
    const key = JSON.stringify(values);
    if (!clusterAxis.memo || clusterAxis.memo.key !== key) clusterAxis.memo = { key, rows: clusterAxis(values), cols: clusterAxis(cols0.map((_, j) => values.map((a) => a[j]))) };
    const rows = clusterAxis.memo.rows, cols = clusterAxis.memo.cols;
    const R = rows.ids, C = cols.ids, nr = R.length, nc = C.length;

    // 강조 덩어리: 주인공 행이 든 집단의 행 × 그 집단의 높은 열
    const groups = (Array.isArray(d.groups) ? d.groups : []).filter((g) => g && Array.isArray(g.rows)).map((g) => ({
      name: String(g.name || ''), rows: g.rows.map((s) => labels.indexOf(String(s))).filter((i) => i >= 0),
      cols: (Array.isArray(g.cols) ? g.cols : []).map((s) => cols0.indexOf(String(s))).filter((j) => j >= 0)
    }));
    const fRow = labels.indexOf(String(d.focus));
    let fg = groups.find((g) => g.rows.includes(fRow));
    if (!fg && fRow >= 0) {
      const fc = Math.max(0, cols0.indexOf(String(d.focusColumn)));
      fg = { name: '', rows: [fRow], cols: [fc] };
    }
    const rPos = (i) => R.indexOf(i), cPos = (j) => C.indexOf(j);

    // 판 나누기
    const showGroups = groups.length && W >= 460;
    const gw = showGroups ? Math.min(W * 0.14, Math.max(...groups.map((g) => ctx.measure(g.name, { size: fs, cls: 'viz-label', weight: 700 }))) + fs * 1.6) : 0;
    const lw = Math.max(...labels.map((s) => ctx.measure(s, { size: fs, cls: 'viz-label', weight: 600 }))) + fs * 0.9;
    const dW = ctx.clamp(W * 0.12, 34, 120);
    const labH = fs * 1.7, dH = ctx.clamp(H * 0.15, 26, 90);
    const x0 = dW + lw, x1 = W - gw, y0 = dH + labH, y1 = H - 2;
    const cw = (x1 - x0) / nc, rh = (y1 - y0) / nr, gap = ctx.clamp(Math.min(cw, rh) * 0.06, 1, 3);
    const cellX = (c) => x0 + c * cw, cellY = (r) => y0 + r * rh;

    // 칸
    const vmax = Math.max(100, ...values.flat());
    const cells = ctx.el('g');
    const inBlock = (i, j) => fg && fg.rows.includes(i) && fg.cols.includes(j);
    R.forEach((i, r) => C.forEach((j, c) => {
      if (inBlock(i, j)) return;
      const v = values[i][j];
      const a = ctx.el('rect', { x: cellX(c) + gap / 2, y: cellY(r) + gap / 2, width: cw - gap, height: rh - gap, rx: Math.min(3, rh * 0.12) }, cells);
      a.style.fill = 'var(--ink-ramp-2)';
      a.setAttribute('fill-opacity', (0.05 + 0.85 * Math.pow(v / vmax, 1.25)).toFixed(3));
    }));

    // 나무: 가지가 만나는 높이 = 거리. 강조 덩어리 묶음과 같은 가지는 강조 그라디언트
    const sameSet = (a, b) => a.length === b.length && a.every((v) => b.includes(v));
    const pipes = [], hot = [];
    function tree(root, horiz, focusIds) {
      const base = horiz ? x0 - lw + fs * 0.15 : y0 - labH + fs * 0.1, span = (horiz ? dW : dH) - fs * 0.4;
      const hotNode = (function find(nd) { if (sameSet(nd.ids, focusIds)) return nd; return nd.a ? find(nd.a) || find(nd.b) : null; })(root);
      function walk(nd, isHot) {
        const axis = base - span * nd.height / (root.height || 1);
        if (!nd.a) { const k = root.ids.indexOf(nd.ids[0]) + 0.5; return horiz ? [base, y0 + k * rh] : [x0 + k * cw, base]; }
        const h2 = isHot || nd === hotNode;
        const a = walk(nd.a, h2), b = walk(nd.b, h2);
        const p = horiz ? `M${a[0]},${a[1]}H${axis}V${b[1]}H${b[0]}` : `M${a[0]},${a[1]}V${axis}H${b[0]}V${b[1]}`;
        const e = ctx.el('path', { class: 'viz-pipe r3', d: p });
        e.style.strokeWidth = h2 ? '2px' : '1.2px';
        if (h2) { e.style.stroke = ctx.focusStroke(horiz ? { x1: axis, y1: 0, x2: base, y2: 0 } : { x1: 0, y1: axis, x2: 0, y2: base }); hot.push(e); } else pipes.push(e);
        return horiz ? [axis, (a[1] + b[1]) / 2] : [(a[0] + b[0]) / 2, axis];
      }
      walk(root, false);
    }
    tree(rows, true, fg ? fg.rows : []);
    tree(cols, false, fg ? fg.cols : []);

    // 이름
    const names = ctx.el('g');
    C.forEach((j, c) => {
      const isF = fg && fg.cols.includes(j);
      ctx.text(names, cols0[j], { x: cellX(c) + cw / 2, y: y0 - labH / 2, anchor: 'middle', size: fs, cls: isF ? 'viz-label is-focus' : 'viz-label', weight: isF ? 700 : 500, maxW: cw - 2, keep: false });
    });
    R.forEach((i, r) => {
      const isF = fg && fg.rows.includes(i);
      ctx.text(names, labels[i], { x: x0 - fs * 0.45, y: cellY(r) + rh / 2, anchor: 'end', size: fs, cls: isF ? 'viz-label is-focus' : 'viz-label', weight: isF ? 700 : 500, keep: false });
    });

    // 집단 괄호
    const brackets = ctx.el('g');
    if (showGroups) groups.forEach((g) => {
      const ps = g.rows.map(rPos).filter((p) => p >= 0);
      if (!ps.length) return;
      const a = cellY(Math.min(...ps)) + gap + 2, b = cellY(Math.max(...ps) + 1) - gap - 2, bx = x1 + fs * 0.5;
      ctx.el('path', { class: 'viz-hair', d: `M${bx},${a}h${fs * 0.35}V${b}h${-fs * 0.35}` }, brackets);
      const isF = g === fg;
      ctx.text(brackets, g.name, { x: bx + fs * 0.75, y: (a + b) / 2, size: fs, cls: isF ? 'viz-label is-focus' : 'viz-label', weight: isF ? 700 : 600, maxW: gw - fs, keep: false });
    });

    // 범례: 왼쪽 위 빈 모서리, 톤 5단
    const leg = ctx.el('g');
    {
      const lx = fs * 0.2, lwid = Math.min(x0 - fs * 1.2, fs * 8.5), steps = 5, sw = lwid / steps, sh = ctx.clamp(fs * 0.55, 7, 10);
      if (lwid >= fs * 3.5 && y0 >= fs * 3.4) {
        ctx.text(leg, d.legendLabel || '값', { x: lx, y: fs * 0.7, size: ts, cls: 'viz-tick', keep: false });
        const ly = fs * 1.45;
        for (let k = 0; k < steps; k++) {
          const v = (k + 0.5) / steps * vmax;
          const a = ctx.el('rect', { x: lx + k * sw, y: ly, width: sw - 1, height: sh, rx: 1.5 }, leg);
          a.style.fill = 'var(--ink-ramp-2)';
          a.setAttribute('fill-opacity', (0.05 + 0.85 * Math.pow(v / vmax, 1.25)).toFixed(3));
        }
        ctx.text(leg, '0', { x: lx, y: ly + sh + ts * 0.75, size: ts, cls: 'viz-tick', keep: false });
        ctx.text(leg, String(vmax) + (typeof d.unit === 'string' ? d.unit : '%'), { x: lx + lwid, y: ly + sh + ts * 0.75, size: ts, cls: 'viz-tick', anchor: 'end', maxW: lwid - ts * 1.6, keep: false });
      }
    }

    // 강조 덩어리: 한 면 + 평균
    let face = null, num = null;
    if (fg) {
      const rp = fg.rows.map(rPos), cp = fg.cols.map(cPos);
      const r0 = Math.min(...rp), r1 = Math.max(...rp) + 1, c0 = Math.min(...cp), c1 = Math.max(...cp) + 1;
      const box = { x: cellX(c0) + gap / 2, y: cellY(r0) + gap / 2, w: (c1 - c0) * cw - gap, h: (r1 - r0) * rh - gap, r: ctx.clamp(Math.min(cw, rh) * 0.25, 4, 12) };
      face = ctx.focusFill(svg, box, { dir: 'x' });
      const vs = fg.rows.flatMap((i) => fg.cols.map((j) => values[i][j]));
      const mean = vs.reduce((s, v) => s + v, 0) / vs.length;
      const opt = { box, value: Math.round(mean), unit: '%', on: face, out: 'none', kind: 'diagram', min: ctx.fs(18) };
      num = ctx.numberIn(svg, { ...opt, label: d.focusLabel || (fg.name ? fg.name + ' 평균' : undefined), align: 'side', labelLines: 2, labelMaxW: box.w * 0.4 });
      if (!num.inside) { if (num.g) num.g.remove(); num = ctx.numberIn(svg, { ...opt, label: d.focusLabel || (fg.name ? fg.name + ' 평균' : undefined), align: 'bl' }); }
      if (!num.inside) { if (num.g) num.g.remove(); num = ctx.numberIn(svg, opt); }
    }

    const t1 = ctx.enter(cells, { kind: 'fade', duration: 420 });
    ctx.enter([...pipes, ...hot], { kind: 'fade', delay: 120, duration: 420 });
    const t2 = ctx.enter(face, { kind: 'fade', delay: t1 - 120, duration: 380 });
    ctx.enter(num && num.g, { kind: 'fade', dy: 6, delay: t2 - 150, duration: 320 });
    ctx.enter([names, brackets, leg], { kind: 'fade', delay: 200, duration: 360 });
  }
});
