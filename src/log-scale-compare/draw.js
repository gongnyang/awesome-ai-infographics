/* 선형축과 로그축 비교: 같은 세 계열을 두 판에 나란히 그린다. 왼쪽 선형축은 큰 계열만 보이고 작은 계열은 바닥에 붙음,
   오른쪽 로그축은 10배마다 같은 간격(작은 눈금 2-9로 압축이 보임)이라 작은 계열의 꾸준한 배율 증가가 곧은 선으로 드러남.
   비강조 선은 가는 남색 선 + 끝 이름표(이름·배율). 강조 계열은 로그 판에서만 강조선, 끝점 아래 받침 면 안에 증가 배율. 킷 v1.4 */
VIZ.define({
  schema: { rows: { min: 2, max: 4, row: { label: 'text', values: 'list' } } },
  fields: { xLabel: 'text?', yLabel: 'text?' },
  draw(ctx, d) {
    const { svg, W, H } = ctx;
    if (W < 240 || H < 150) return ctx.empty('그릴 자리가 너무 좁음');
    const series = d.rows.map((r) => (Array.isArray(r.values) ? r.values : []).map(Number));
    const count = series[0].length;
    if (count < 2 || series.some((s) => s.length !== count || s.some((v) => !isFinite(v) || v <= 0))) return ctx.empty('값은 모두 0보다 커야 함');
    const fs = ctx.fs(15), ts = ctx.fs(14);
    const fi = Math.max(0, ctx.focus(d.rows, d.focus, { name: 'label', fallback: 0 }));
    const high = Math.max(...series.flat()), low = Math.min(...series.flat());
    const loExp = Math.floor(Math.log10(low)), hiExp = Math.max(loExp + 1, Math.ceil(Math.log10(high)));
    const short = (v) => {
      if (v >= 1e8) return ctx.fmt(v / 1e8, { digits: v % 1e8 ? 1 : 0, unit: '억' });
      if (v >= 1e4) return ctx.fmt(v / 1e4, { digits: v % 1e4 ? 1 : 0, unit: '만' });
      if (v >= 1e3 && v % 1e3 === 0) return ctx.fmt(v / 1e3, { digits: 0, unit: '천' });
      return ctx.fmt(v, { digits: v % 1 ? 1 : 0, unit: '' });
    };
    const ratioOf = (s) => s[count - 1] / s[0];
    const ratioTxt = (s) => { const r = ratioOf(s); return ctx.fmt(r, { digits: r < 10 && r % 1 ? 1 : 0, unit: '배' }); };
    const nameSt = { size: ts, cls: 'viz-label', weight: 650 }, tickSt = { size: ts, cls: 'viz-tick' };
    const gap = ctx.clamp(W * 0.05, 14, 48), panel = (W - gap) / 2;
    const yTickW = Math.max(...[high, 10 ** hiExp, 10 ** loExp, 0].map((v) => ctx.measure(short(v), tickSt))) + ts * 0.6;
    const endW = Math.min(panel * 0.3, Math.max(...d.rows.map((r, j) => ctx.measure(r.label, nameSt) + ts * 0.3 + ctx.measure(ratioTxt(series[j]), tickSt))) + ts * 0.8);
    const headH = fs * 1.3 + ts * 1.35 + ts * 0.9;
    const top = headH + ts * 0.8, base = H - ts * 1.7;
    const all = [];
    const panels = [false, true].map((log, k) => {
      const start = k * (panel + gap), x0 = start + yTickW, x1 = start + panel - endW;
      const y = (v) => base - (base - top) * (log ? (Math.log10(v) - loExp) / (hiExp - loExp) : v / ctx.ticks(0, high, 4).hi);
      const x = (i) => x0 + (x1 - x0) * i / (count - 1);
      return { log, start, x0, x1, x, y };
    });

    panels.forEach((p) => {
      const g = ctx.el('g');
      // 머리: 축 이름 + 영어 꼬리표, 읽는 법 한 줄
      const ht = ctx.text(g, p.log ? '로그축' : '선형축', { x: p.start, y: fs * 0.65, size: fs, cls: 'viz-label', weight: 700, keep: false });
      ctx.text(g, p.log ? 'log scale' : 'linear scale', { x: p.start + (ht.vizW || 0) + ts * 0.45, y: fs * 0.65, size: ts, cls: 'viz-tick', keep: false, maxW: panel - (ht.vizW || 0) - ts });
      ctx.text(g, p.log ? '같은 높이 차이 = 같은 배율' : '같은 높이 차이 = 같은 건수', { x: p.start, y: fs * 1.3 + ts * 0.75, size: ts, cls: 'viz-tick', keep: false, maxW: panel });
      // y축: 세로 가는 선 + 눈금. 로그축은 10배마다 이름, 사이에 작은 눈금 2-9
      ctx.el('path', { class: 'viz-axis', d: `M${p.x0},${top - 4}V${base}H${p.x1}` }, g).style.fill = 'none';
      const vals = p.log ? Array.from({ length: hiExp - loExp + 1 }, (_, i) => 10 ** (loExp + i)) : ctx.ticks(0, high, 4).values;
      const room = (base - top) / Math.max(1, vals.length - 1);
      const every = Math.max(1, Math.ceil((ts * 1.3) / room));
      vals.forEach((v, i) => {
        const yy = p.y(v);
        ctx.el('path', { class: 'viz-axis', d: `M${p.x0 - 5},${yy}H${p.x0}` }, g);
        if (i % every === 0 || i === vals.length - 1) ctx.text(g, short(v), { x: p.x0 - 8, y: yy, ...tickSt, anchor: 'end', keep: false });
        if (p.log && i < vals.length - 1) for (let m = 2; m <= 9; m++) ctx.el('path', { class: 'viz-hair', d: `M${p.x0 - 3},${p.y(v * m)}H${p.x0}` }, g);
      });
      ctx.text(g, d.yLabel || '처리 건수', { x: p.x0 + 6, y: top - ts * 0.55, ...tickSt, keep: false, maxW: p.x1 - p.x0 });
      // x축: 회차
      for (let i = 0; i < count; i++) {
        const lb = i === 0 || i === count - 1 || (p.x1 - p.x0) / (count - 1) > ts * 2.6;
        if (lb) ctx.text(g, `${i + 1}회`, { x: p.x(i), y: base + ts * 0.95, ...tickSt, anchor: i === count - 1 ? 'end' : i === 0 ? 'start' : 'middle', keep: false });
      }
      all.push(g);
    });

    // 계열 선
    const lines = [], dots = [], labs = [];
    let face = null, num = null;
    panels.forEach((p) => {
      const ends = [];
      series.forEach((vals, j) => {
        const active = p.log && j === fi;
        const dd = vals.map((v, i) => `${i ? 'L' : 'M'}${p.x(i)},${p.y(v)}`).join(' ');
        const ln = ctx.el('path', { class: active ? 'viz-pipe' : `viz-pipe ${j === 0 ? 'r2' : 'r3'}`, d: dd });
        if (active) { ln.style.stroke = ctx.focusStroke({ x1: p.x0, y1: 0, x2: p.x1, y2: 0 }); ln.style.strokeWidth = '3px'; }
        else ln.style.strokeWidth = '1.5px';
        ctx.el('title', null, ln).textContent = `${d.rows[j].label} ${vals.map(short).join(' → ')}`;
        lines.push(ln);
        const dg = ctx.el('g');
        vals.forEach((v, i) => {
          if (active) ctx.el('circle', { class: 'viz-dot-on', cx: p.x(i), cy: p.y(v), r: 3.6 }, dg);
          else ctx.el('circle', { class: 'viz-node', cx: p.x(i), cy: p.y(v), r: 2.8 }, dg).style.strokeWidth = '1.2px';
        });
        dots.push(dg);
        if (!active) ends.push({ j, y: p.y(vals[count - 1]) });
      });
      // 끝 이름표: 가까우면 한 줄로 묶음
      ends.sort((a, b) => a.y - b.y);
      const groups = [];
      ends.forEach((e) => { const last = groups[groups.length - 1]; if (last && e.y - last.y < ts * 1.2) { last.js.push(e.j); last.y = (last.y + e.y) / 2; } else groups.push({ y: e.y, js: [e.j] }); });
      for (let i = 1; i < groups.length; i++) groups[i].y = Math.max(groups[i].y, groups[i - 1].y + ts * 1.3);
      groups.forEach((gp) => {
        const g = ctx.el('g'), yy = ctx.clamp(gp.y, top, base - ts * 0.4), x = p.x1 + ts * 0.5;
        const nm = gp.js.map((j) => d.rows[j].label).join('·');
        const nt = ctx.text(g, nm, { x, y: yy, ...nameSt, keep: false, maxW: endW - ts * 0.5 });
        if (gp.js.length === 1) {
          const rx = x + (nt.vizW || 0) + ts * 0.3, rt = ratioTxt(series[gp.js[0]]);
          if (rx + ctx.measure(rt, tickSt) <= p.start + panel) ctx.text(g, rt, { x: rx, y: yy, ...tickSt, keep: false });
        }
        labs.push(g);
      });
      // 강조: 로그 판의 강조 계열 끝점에 줄기로 이은 받침 면
      if (p.log) {
        const vals = series[fi], xe = p.x(count - 1), ye = p.y(vals[count - 1]);
        const pw = ctx.clamp(panel * 0.38, fs * 5.5, fs * 9.5);
        let ph = ctx.clamp((base - top) * 0.2, fs * 2.4, fs * 3.2);
        let gp = ctx.clamp(ph * 0.45, 10, 22);
        const px = Math.max(p.x0 + 4, Math.min(xe - pw * 0.15, p.start + panel - pw));
        const below = base - ye - 4 >= fs * 2.1 + 7, above = ye - top >= ph + gp;
        if (below) { ph = Math.min(ph, base - ye - 4 - 7); gp = Math.min(gp, base - ye - 4 - ph); }
        const side = below || !above ? 'bottom' : 'top';
        const py = side === 'bottom' ? Math.min(ye + gp, base - ph - 2) : ye - gp - ph;
        const stem = side === 'bottom' ? { x: xe - 2.5, y: ye, w: 5, h: py - ye + 1 } : { x: xe - 2.5, y: py + ph - 1, w: 5, h: ye - py - ph + 1 };
        const plinth = { x: px, y: py, w: pw, h: ph };
        face = ctx.focusFill(svg, { stem, plinth, side, r: Math.min(12, ph / 3), fillet: 8 }, { dir: 'x' });
        const label = d.rows[fi].label;
        const sub = `1회 ${short(vals[0])} → ${count}회 ${short(vals[count - 1])}`;
        const r = ratioOf(vals);
        for (const t of [{ label, sub }, { label }, {}, { min: ctx.fs(18) }]) {
          num = ctx.numberIn(svg, { box: face.vizPlinth, value: r, digits: r < 10 && r % 1 ? 1 : 0, unit: '배', on: face, out: 'none', align: 'side', kind: 'diagram', ...t, shrink: false });
          if (num.g) break;
        }
      }
    });

    const t1 = ctx.enter(all, { kind: 'fade', duration: 300 });
    const t2 = ctx.enter(lines, { kind: 'draw', delay: 100, stagger: 60, duration: 600 });
    ctx.enter(dots.concat(labs), { kind: 'fade', delay: t2 - 300, duration: 300 });
    const t3 = face ? ctx.enter(face, { kind: 'grow', axis: 'y', delay: t2 - 150, duration: 450 }) : t2;
    if (num && num.g) ctx.enter(num.g, { kind: 'fade', delay: t3 - 100, duration: 300 });
    // 겹침 순서: 축 → 선 → 점 → 이름표 → 강조
    [...all, ...lines, ...dots, ...labs].forEach((g) => svg.appendChild(g));
    if (face) svg.appendChild(face);
    if (num && num.g) svg.appendChild(num.g);
  }
});
