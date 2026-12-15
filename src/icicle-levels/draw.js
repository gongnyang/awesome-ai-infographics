/* 위계 층 띠(icicle): 부문 → 기능 → 세부 항목 세 층을 위에서 아래로 쌓고, 가로 폭을 전체 비용 중 비중으로 나눔.
   층마다 형제 사이 틈을 두고 흰 면 + 1px 테 상자(맨 위 층은 옅은 톤 캡). 왼쪽 칸에 층 이름.
   가장 큰 잎만 강조색으로 칠해 안에 비중을 넣고, 그 잎의 줄기(위 두 층 상자)는 강조색 가는 테와 이어진 가는 선으로만 짚음. 킷 v1.4 */
VIZ.define({
  schema: { rows: { min: 1, max: 80, row: { group: 'text', branch: 'text', label: 'text', value: 'num+' } } },
  fields: { levels: 'list?' },
  draw(ctx, d) {
    const { W, H, svg } = ctx;
    if (W < 160 || H < 120) return ctx.empty('그릴 자리가 너무 좁음');
    const ts = ctx.fs(14), ls = ctx.fs(16);
    const total = d.rows.reduce((a, r) => a + r.value, 0);
    if (!(total > 0)) return ctx.empty('비용 합이 0보다 커야 함');
    const peak = d.rows.reduce((a, b) => (a.value >= b.value ? a : b));
    const levelNames = Array.isArray(d.levels) && d.levels.length === 3 ? d.levels : ['부문', '기능', '세부 항목'];

    // 위계 묶기(데이터 순서 유지)
    const groups = new Map();
    for (const r of d.rows) {
      if (!groups.has(r.group)) groups.set(r.group, new Map());
      const br = groups.get(r.group);
      if (!br.has(r.branch)) br.set(r.branch, []);
      br.get(r.branch).push(r);
    }

    const wide = W >= 560;
    const colW = wide ? Math.max(...levelNames.map((s) => ctx.measure(s, { size: ts }))) + ts * 1.4 : 0;
    const x0 = colW, x1 = W - 2, span = x1 - x0;
    const rowGap = ctx.clamp(H * 0.035, 8, 18);
    const axisH = ts * 2.4;
    const usable = H - 4 - rowGap * 2 - axisH;
    const hs = [usable * 0.22, usable * 0.32, usable * 0.46];
    const ys = [2, 2 + hs[0] + rowGap, 2 + hs[0] + hs[1] + rowGap * 2];
    const gap = [4, 3, 2];
    const pct = (v) => (100 * v) / total;
    const fmtP = (v) => `${ctx.fmt(pct(v), { unit: false, digits: pct(v) < 10 ? 1 : 0 })}%`;

    // 상자 목록
    const nodes = [];
    let x = x0;
    for (const [g, brs] of groups) {
      const gx = x;
      let gv = 0;
      for (const [b, leaves] of brs) {
        const bx = x;
        let bv = 0;
        for (const leaf of leaves) {
          const w = (span * leaf.value) / total;
          nodes.push({ lv: 2, name: leaf.label, x, w, v: leaf.value, on: leaf === peak, path: leaf.group === peak.group && leaf.branch === peak.branch });
          x += w; bv += leaf.value;
        }
        nodes.push({ lv: 1, name: b, x: bx, w: x - bx, v: bv, path: g === peak.group && b === peak.branch });
        gv += bv;
      }
      nodes.push({ lv: 0, name: g, x: gx, w: x - gx, v: gv, path: g === peak.group });
    }

    const back = ctx.el('g'), labels = ctx.el('g'), pathG = ctx.el('g');
    let face = null, fn = null;
    nodes.sort((a, b) => a.lv - b.lv).forEach((n) => {
      const y = ys[n.lv], h = hs[n.lv], w = Math.max(1, n.w - gap[n.lv]);
      const r = Math.min(n.lv === 0 ? h / 2 : 6, w / 2);
      if (n.on) { fn = { ...n, y, h, w }; return; }
      const box = ctx.el('rect', { class: n.lv === 0 ? 'viz-cap' : 'viz-box', x: n.x, y, width: w, height: h, rx: r }, back);
      if (n.lv === 2) { box.style.fill = 'var(--ink-ramp-4)'; box.style.fillOpacity = (0.05 + 0.2 * n.v / peak.value).toFixed(3); }
      if (n.path && n.lv < 2) { box.style.stroke = 'var(--mark-focus)'; box.style.strokeWidth = '1.5px'; }
      // 이름 + 비중(들어갈 때만)
      const name = n.name, val = fmtP(n.v);
      const nw = ctx.measure(name, { size: ts }), vw = ctx.measure(val, { size: ts });
      const pad = Math.min(10, w * 0.12);
      if (n.lv === 2) {
        if (w > Math.max(nw, vw) + pad * 2 && h > ts * 3.4) {
          ctx.text(labels, name, { x: n.x + pad, y: y + ts * 1.3, size: ts, cls: 'viz-label' });
          ctx.text(labels, val, { x: n.x + pad, y: y + ts * 2.9, size: ts, cls: 'viz-tick' });
        } else if (w > nw + 6) {
          ctx.text(labels, name, { x: n.x + w / 2, y: y + ts * 1.3, size: ts, cls: 'viz-label', anchor: 'middle' });
        }
      } else {
        const cls = n.path ? 'viz-label is-focus' : 'viz-label';
        const sz = n.lv === 0 ? ls : ts;
        const nw2 = ctx.measure(name, { size: sz });
        if (w > nw2 + vw + pad * 3) {
          const t = ctx.text(labels, name, { x: n.x + pad + (n.lv === 0 ? 6 : 0), y: y + h / 2, size: sz, cls });
          t.style.fontWeight = 600;
          ctx.text(labels, val, { x: n.x + w - pad - (n.lv === 0 ? 6 : 0), y: y + h / 2, size: ts, cls: 'viz-tick', anchor: 'end' });
        } else if (w > nw2 + 8) {
          ctx.text(labels, name, { x: n.x + w / 2, y: y + h / 2, size: sz, cls, anchor: 'middle' });
        }
      }
    });

    // 줄기 잇기: 줄기 상자 아래 가운데 → 다음 층 위
    const mids = [0, 1].map((lv) => nodes.find((n) => n.lv === lv && n.path));
    if (fn) {
      const fx = fn.x + fn.w / 2;
      mids.forEach((n, k) => {
        if (!n) return;
        const cx = ctx.clamp(fx, n.x + 8, n.x + n.w - 8);
        const l = ctx.el('line', { x1: cx, y1: ys[k] + hs[k], x2: cx, y2: ys[k + 1] }, pathG);
        l.style.stroke = 'var(--mark-focus)'; l.style.strokeWidth = '1.5px';
        ctx.el('circle', { cx, cy: ys[k + 1], r: 2.6, style: 'fill:var(--mark-focus)' }, pathG);
      });
      face = ctx.focusFill(svg, { x: fn.x, y: fn.y, w: fn.w, h: fn.h, r: 8 }, { dir: 'y' });
      ctx.numberIn(svg, { box: { x: fn.x, y: fn.y, w: fn.w, h: fn.h }, on: face, value: pct(fn.v), digits: 1, unit: '%', label: fn.name, align: 'tl', out: 'none', min: ctx.fs(18), max: Math.min(110, fn.h * 0.62) });
    }

    // 비중 눈금(아래 줄): 가는 선 + 25% 간격
    const axis = ctx.el('g');
    const ay = ys[2] + hs[2] + ts * 0.7;
    const base = ctx.el('line', { class: 'viz-hair', x1: x0, y1: ay, x2: x0 + span - gap[2], y2: ay }, axis);
    base.style.opacity = '.9';
    [0, 25, 50, 75, 100].forEach((v) => {
      const tx = x0 + (span - gap[2]) * v / 100;
      ctx.el('line', { class: 'viz-hair', x1: tx, y1: ay, x2: tx, y2: ay + 5 }, axis);
      ctx.text(axis, `${v}%`, { x: tx, y: ay + ts * 1.25, size: ts, cls: 'viz-tick', anchor: v === 0 ? 'start' : v === 100 ? 'end' : 'middle' });
    });
    if (wide) ctx.text(axis, '전체 비중', { x: 0, y: ay + ts * 1.25, size: ts, cls: 'viz-tick' });

    // 층 이름(왼쪽 칸)
    const side = ctx.el('g');
    if (wide) levelNames.forEach((s, k) => ctx.text(side, s, { x: 0, y: ys[k] + Math.min(hs[k] / 2, ts * 1.3), size: ts, cls: 'viz-tick' }));

    if (face) ctx.enter(face, { kind: 'grow', duration: 480 });
    ctx.enter(pathG, { kind: 'fade', duration: 420 });
    ctx.enter(back, { kind: 'fade', duration: 520 });
    ctx.enter(labels, { kind: 'fade', duration: 520 });
    ctx.enter(side, { kind: 'fade', duration: 400 });
    ctx.enter(axis, { kind: 'fade', duration: 400 });
  },
});
