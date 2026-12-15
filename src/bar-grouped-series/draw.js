/* 묶은 막대: 강조 묶음만 넓게 벌려 그 안 가장 크게 벌어진 두 막대를 키우고, 큰 쪽 꼭대기에 값을 넣음.
   계열 이름은 첫 묶음 막대 안(범례 없음). 킷 v1.1 */
VIZ.define({
  schema: { rows: { min: 1, max: 12, row: { label: 'text', values: 'list' } } },
  fields: { series: 'list?', sub: 'text?' },
  draw(ctx, d) {
    const { W, H } = ctx;
    const fs = ctx.fs(16), vfs = ctx.fs(18);
    const num = (v) => { const x = typeof v === 'number' ? v : Number(v); return isFinite(x) && v !== null && v !== '' ? Math.max(0, x) : 0; };
    let k = Math.min(4, Math.max(1, ...d.rows.map((r) => r.values.length)));
    const series = Array.from({ length: k }, (_, i) => {
      const s = Array.isArray(d.series) ? d.series[i] : undefined;
      return typeof s === 'string' || typeof s === 'number' ? String(s) : `계열 ${i + 1}`;
    });
    const rows = d.rows.map((r) => ({ label: r.label, v: series.map((_, i) => num(r.values[i])) }));
    // 묶음 안에서 가장 크게 벌어진 두 막대
    const pairOf = (v) => {
      let best = [0, Math.min(1, k - 1)], gap = -1;
      for (let a = 0; a < k; a++) for (let b = a + 1; b < k; b++) { const g = Math.abs(v[a] - v[b]); if (g > gap) { gap = g; best = [a, b]; } }
      return { pair: best, gap: Math.max(0, gap) };
    };
    const fi = ctx.focus(rows.map((r) => ({ label: r.label, value: pairOf(r.v).gap })), undefined, { fallback: 'max' });
    const max = d.max > 0 ? d.max : Math.max(1e-9, ...rows.flatMap((r) => r.v));
    const n = rows.length;
    const rad = parseFloat(ctx.css('--mark-radius')) || 0;
    // 구역: 아래 묶음 이름 띠, 위 여백(막대 위 값 자리)
    const labBand = fs * 2.3, topPad = vfs * 1.6;
    const base = H - labBand, Hb = base - topPad;
    const y = (v) => base - Math.min(v, max) / max * Hb;
    const wF = k > 1 ? 3 + 0.4 * (k - 2) : 1.6;
    const units = (n - (fi < 0 ? 0 : 1)) + (fi < 0 ? 0 : wF);
    const gg = Math.min(W * 0.04, W / Math.max(1, n) * 0.2);
    const unit = (W - gg * (n - 1)) / units;
    const inner = (gw) => Math.min(8, gw * 0.05);
    const marks = [], late = [], focusBits = [];
    const placed = [];
    const hit = (a) => placed.some((b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h);
    const put = (t, box) => { if (!t) return null; if (hit(box)) { t.remove(); return null; } placed.push(box); late.push(t); return t; };
    // 비강조 막대 안 이름·값(세로 막대라 위쪽 안에 쌓음). 안 들어가면 값만 막대 위
    const inBar = (b, name, v, si, big) => {
      const on = 'on-s' + (si + 1);
      const vs = big ? ctx.fs(Math.min(30, b.w * 0.2)) : vfs;
      const val = ctx.fmt(v, { unit: false, digits: 1 });
      const vw = ctx.measure(val, { size: vs, cls: 'viz-in-value' });
      const nw = name ? ctx.measure(name, { size: fs, cls: 'viz-in-label' }) : 0;
      const p = ctx.clamp(b.w * 0.12, 6, 14);
      const needH = p * 2 + vs * 1.1 + (name ? fs * 1.35 : 0);
      if (b.w >= Math.max(vw, nw) + p * 2 && b.h >= needH) {
        if (name) late.push(ctx.text(ctx.svg, name, { x: b.x + p, y: b.y + p + fs * 0.55, size: fs, cls: 'viz-in-label ' + on, keep: false }));
        late.push(ctx.text(ctx.svg, val, { x: b.x + p, y: b.y + p + (name ? fs * 1.35 : 0) + vs * 0.55, size: vs, cls: 'viz-in-value ' + on, keep: false }));
        return true;
      }
      if (b.w + gg * 0.5 >= vw * 0.8) {
        const t = ctx.text(ctx.svg, val, { x: b.x + b.w / 2, y: b.y - vs * 0.7, size: vs, cls: 'viz-value', anchor: 'middle', maxW: b.w + inner(b.w) });
        put(t, { x: b.x + b.w / 2 - t.vizW / 2, y: b.y - vs * 1.3, w: t.vizW, h: vs * 1.2 });
      }
      return false;
    };
    let x = 0;
    rows.forEach((r, gi) => {
      const isF = gi === fi, gw = unit * (isF ? wF : 1), ig = inner(gw);
      const bw = (gw - ig * (k - 1)) / k;
      const pair = isF ? pairOf(r.v).pair : [];
      const hiI = isF ? (r.v[pair[0]] >= r.v[pair[1]] ? pair[0] : pair[1]) : -1;
      const loI = isF ? (hiI === pair[0] ? pair[1] : pair[0]) : -1;
      r.v.forEach((v, si) => {
        const bx = x + si * (bw + ig), top = y(v), bh = Math.max(v > 0 ? 2 : 0, base - top);
        const b = { x: bx, y: base - bh, w: bw, h: bh };
        if (si === hiI && k > 1) {
          const face = ctx.focusFill(ctx.svg, { ...b, r: rad * 2 }, { dir: 'y' });
          focusBits.push(face);
          const lo = r.v[loI], diff = v - lo;
          const sub = d.sub !== undefined ? d.sub : `${series[loI]}보다 ${diff >= 0 ? '+' : '−'}${ctx.fmt(Math.abs(diff), { unit: false, digits: 1 })}`;
          const box = { x: b.x, y: b.y, w: b.w, h: Math.max(Math.min(b.h, b.h * 0.7 + vfs * 2), 0) };
          let res = ctx.numberIn(ctx.svg, { box, value: v, digits: 1, unit: d.unit || '', label: series[si], sub, on: face, align: 'bl', out: 'none' });
          if (!res.g) res = ctx.numberIn(ctx.svg, { box, value: v, digits: 1, unit: d.unit || '', label: series[si], on: face, align: 'bl', out: 'none' });
          if (!res.g) res = ctx.numberIn(ctx.svg, { box, value: v, digits: 1, unit: d.unit || '', on: face, align: 'bl', out: 'top' });
          if (res.g) { focusBits.push(res.g); placed.push(res.block || res.box); }
        } else {
          const step = si === loI ? 1 : Math.min(4, k - 1 - si + (isF ? 0 : 1));
          marks.push(ctx.el('rect', { class: ctx.step(step), x: b.x, y: b.y, width: Math.max(0, b.w), height: b.h, rx: rad }));
          const name = gi === 0 || si === loI ? series[si] : '';
          inBar(b, name, v, step, si === loI);
        }
      });
      // 묶음 이름
      const cx = x + gw / 2;
      if (gw > fs * 1.6) {
        const sz = isF ? ctx.fs(20) : fs;
        const t = ctx.text(ctx.svg, r.label, { x: cx, y: base + labBand * 0.52, size: sz, cls: isF ? 'viz-label is-focus' : 'viz-label', anchor: 'middle', maxW: gw });
        put(t, { x: cx - t.vizW / 2, y: base + labBand * 0.52 - sz * 0.6, w: t.vizW, h: sz * 1.2 });
      }
      x += gw + gg;
    });
    const axis = ctx.el('line', { class: 'viz-axis', x1: 0, x2: W, y1: base, y2: base });
    const t1 = ctx.enter(focusBits.slice(0, 1), { kind: 'grow', axis: 'y', delay: 150, duration: 700 });
    ctx.enter(focusBits.slice(1), { kind: 'fade', delay: t1, duration: 450 });
    ctx.enter(marks, { kind: 'grow', axis: 'y', delay: t1 - 200, stagger: Math.min(60, 700 / Math.max(1, marks.length)), duration: 520 });
    ctx.enter([axis, ...late], { kind: 'fade', delay: t1 + 300, duration: 420 });
  }
});
