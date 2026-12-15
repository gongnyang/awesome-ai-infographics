/* 두 시점 구성 이동: 양 끝 100% 기둥과 층을 잇는 띠. 가장 크게 불어난 층은 앞 칸·띠·뒤 칸을 한 덩어리 강조 면으로, 양 끝 칸 안에 전후 몫. 킷 v1.1 */
VIZ.define({
  schema: { rows: { min: 1, max: 8, row: { label: 'text', before: 'num', after: 'num' } } },
  fields: { from: 'text?', to: 'text?' },
  draw(ctx, d) {
    const { W, H } = ctx;
    const fs = ctx.fs(16);
    const rows = d.rows.map((r) => ({ label: r.label, a: Math.max(0, r.before), b: Math.max(0, r.after) }))
      .filter((r) => r.a > 0 || r.b > 0);
    const ta = rows.reduce((s, r) => s + r.a, 0), tb = rows.reduce((s, r) => s + r.b, 0);
    if (!ta || !tb) return ctx.empty('한쪽 시점의 합계가 0');
    rows.forEach((r) => { r.pa = r.a / ta; r.pb = r.b / tb; r.d = r.pb - r.pa; });
    const fi = ctx.focus(rows, undefined, { by: 'd' });
    const n = rows.length;
    const rad = parseFloat(ctx.css('--mark-radius')) || 0;

    // 머리: 두 시점 이름과 합계(기둥 위에 붙임)
    const hs = ctx.fs(fs * 1.1), head = hs * 2.3;
    const cw = ctx.clamp(W * 0.3, Math.min(120, W * 0.3), 380);
    const gap = ctx.clamp(H * 0.012, 3, 6);
    const avail = H - head - gap * (n - 1);
    const L = [], R = [];
    let ya = head, yb = head;
    rows.forEach((r) => {
      const ha = r.pa * avail, hb = r.pb * avail;
      L.push({ y: ya, h: ha }); R.push({ y: yb, h: hb });
      ya += ha + gap; yb += hb + gap;
    });
    const x1 = cw, x2 = W - cw, mx = (x1 + x2) / 2;
    const ribbon = (i) => {
      const a = L[i], b = R[i];
      return `M${x1},${a.y} C${mx},${a.y} ${mx},${b.y} ${x2},${b.y} L${x2},${b.y + b.h} C${mx},${b.y + b.h} ${mx},${a.y + a.h} ${x1},${a.y + a.h} Z`;
    };

    const marks = [], bands = [], late = [], nums = [];
    let face = null, rank = 0;
    rows.forEach((r, i) => {
      if (i === fi) return;
      const cls = ctx.step(rank);
      bands.push(ctx.el('path', { class: cls, d: ribbon(i), opacity: ctx.theme === 'glow' ? 1 : 0.42 }));
      [[0, L[i], r.pa], [x2, R[i], r.pb]].forEach(([x, s, p]) => {
        if (s.h <= 0) return;
        marks.push(ctx.el('rect', { class: cls, x, y: s.y, width: cw, height: s.h, rx: Math.min(rad, s.h / 2) }));
        late.push(labelFit({ x, y: s.y, w: cw, h: s.h }, r.label, `${Math.round(p * 100)}%`, rank));
      });
      rank += 1;
    });

    // 강조 층: 앞 칸 + 띠 + 뒤 칸을 한 경로로
    if (fi >= 0) {
      const a = L[fi], b = R[fi], r = rows[fi];
      const dd = `M0,${a.y} L${x1},${a.y} C${mx},${a.y} ${mx},${b.y} ${x2},${b.y} L${W},${b.y} L${W},${b.y + b.h} L${x2},${b.y + b.h} ` +
        `C${mx},${b.y + b.h} ${mx},${a.y + a.h} ${x1},${a.y + a.h} L0,${a.y + a.h} Z`;
      face = ctx.focusFill(ctx.svg, { d: dd }, { dir: 'x' });
      [[0, a, r.pa, r.a], [x2, b, r.pb, r.b]].forEach(([x, s, p, v]) => {
        if (s.h <= 0) return;
        const box = { x, y: s.y, w: cw, h: s.h };
        const base = { box, value: p * 100, digits: 0, unit: '%', on: face, out: 'none', align: 'bl' };
        let res = ctx.numberIn(ctx.svg, { ...base, label: r.label, sub: ctx.fmt(v) });
        if (!res.g) res = ctx.numberIn(ctx.svg, { ...base, sub: ctx.fmt(v) });
        if (!res.g) res = ctx.numberIn(ctx.svg, { ...base, min: ctx.fs(22) });
        if (res.g) nums.push(res.g);
      });
    }

    // 머리글: 기둥 바로 위, 시점 이름 + 합계
    const hy = head * 0.42, hw = cw + (x2 - x1) * 0.45;
    const headOf = (name, total, x, anchor) => {
      const g = ctx.el('g');
      const nm = name || '';
      const t1 = nm ? ctx.text(g, nm, { x, y: hy, size: hs, cls: 'viz-label is-focus', anchor, maxW: hw * 0.55 }) : null;
      const w1 = t1 ? t1.vizW + hs * 0.5 : 0;
      const sx = anchor === 'start' ? x + w1 : x - w1;
      ctx.text(g, `합계 ${ctx.fmt(total)}`, { x: sx, y: hy, size: ctx.fs(fs * 0.95), cls: 'viz-tick', anchor, maxW: Math.max(10, hw - w1) });
      return g;
    };
    late.push(headOf(d.from, ta, 0, 'start'), headOf(d.to, tb, W, 'end'));

    function labelFit(box, label, value, rk) {
      const step = Math.min(rk, 4) + 1;
      const tries = [{ label, value }, { label, value, layout: 'row' }, { label, value, layout: 'stack' }, { value }];
      for (const t of tries) {
        const res = ctx.labelIn(ctx.svg, { box, step, out: 'none', ...t });
        if (res.inside) return res.g;
        res.g.remove();
      }
      return null;
    }

    const t0 = face ? ctx.enter(face, { kind: 'fade', delay: 150, duration: 600 }) : 0;
    const t1 = ctx.enter(nums, { kind: 'fade', delay: t0, duration: 420 });
    const t2 = ctx.enter(marks, { kind: 'grow', axis: 'x', origin: 'center', delay: Math.max(t0, t1) - 200, stagger: 60, duration: 500 });
    ctx.enter(bands, { kind: 'fade', delay: t2 - 300, stagger: 80, duration: 600, dx: -12 });
    ctx.enter(late.filter(Boolean), { kind: 'fade', delay: t2, duration: 420 });
  }
});
