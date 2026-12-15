/* 신뢰구간 숲 그림(정밀 표식): 행마다 가는 남색 수염(구간)과 흰 고리 + 남색 심 점(추정치), 세로 기준선(기본 0).
   구간이 기준선을 걸쳐 판단할 수 없는 행(또는 focus)은 줄 높이를 2배로 펼치고, 그 구간만 강조 캡슐로 칠함.
   캡슐 아래 기준선을 비켜 이어 붙은 받침 면 안에 추정치와 구간. 기준선은 캡슐을 뚫고 지나감. 킷 v1.4 */
VIZ.define({
  schema: { rows: { min: 1, max: 10, row: { label: 'text', est: 'num', lo: 'num', hi: 'num', n: 'num?' } } },
  fields: { ref: 'num?', refText: 'text?', estLabel: 'text?', nLabel: 'text?', accent: 'text?' },
  draw(ctx, d) {
    const { W, H } = ctx;
    const fs = ctx.fs(16), ns = ctx.fs(21), ss = ctx.fs(14);
    const unit = d.unit === undefined ? '' : String(d.unit);
    const ref = typeof d.ref === 'number' && isFinite(d.ref) ? d.ref : 0;
    const rows = d.rows.map((r) => {
      const lo = Math.min(r.lo, r.hi), hi = Math.max(r.lo, r.hi);
      return { label: r.label, n: r.n, lo, hi, est: r.est, cross: lo <= ref && hi >= ref };
    });
    const n = rows.length;
    // 강조 행: focus·accent(이름|번호) → 기준선을 걸친 첫 행 → 구간이 가장 넓은 행
    let fi = -1;
    const pick = d.focus !== undefined && d.focus !== null && d.focus !== '' ? d.focus : d.accent;
    if (pick !== undefined && pick !== null && pick !== '') fi = ctx.focus(rows, pick, { fallback: 'none' });
    if (fi < 0) fi = rows.findIndex((r) => r.cross);
    if (fi < 0) fi = ctx.focus(rows.map((r) => ({ label: r.label, value: r.hi - r.lo })), 'max');

    const v = (x, o) => ctx.fmt(x, { unit, digits: 1, ...o });
    const sv = (x) => (x > 0 ? '+' : x < 0 ? '−' : '') + ctx.fmt(Math.abs(x), { unit, digits: 1 });
    const all = rows.flatMap((r) => [r.lo, r.hi, r.est]).concat([ref]);
    let [dlo, dhi] = ctx.extent(all);
    const padD = (dhi - dlo) * 0.06; dlo -= padD; dhi += padD;

    // 판 나눔: 이름 열 | 구간 칸 | 값 여유. 위 기준선 이름표 줄, 아래 눈금 줄
    const nameMax = Math.max(...rows.map((r, i) => ctx.measure(r.label, { size: i === fi ? ns : fs, cls: 'viz-label' })));
    const nameW = Math.min(nameMax + fs * 1.4, W * 0.26);
    const vRoom = Math.min(Math.max(...rows.map((r) => ctx.measure(sv(r.est), { size: fs, cls: 'viz-value' }))) + fs, W * 0.14);
    const x0 = nameW, x1 = W - vRoom;
    const x = ctx.linear([dlo, dhi], [x0, x1]);
    const headH = fs * 2, tickH = fs * 2.1;
    const bandTop = headH, bandH = Math.max(20, H - headH - tickH);
    const gap = ctx.clamp(bandH * 0.03, 4, 14);
    // 강조 줄은 다른 줄의 2배(받침 면이 들어갈 만큼, 판이 낮으면 더 펼침)
    const rest = fi < 0 ? n : n - 1;
    const unitH = (bandH - gap * (n - 1)) / (rest + (fi < 0 ? 0 : 2));
    // 낮은 판에서도 받침 면에 숫자가 들도록 강조 줄 하한(ns × 2.6)
    const fh = fi < 0 ? 0 : n === 1 ? Math.min(bandH, 280) : Math.max(Math.min(66, unitH) * 2, Math.min(ns * 2.6, bandH * 0.4));
    const rh = rest ? Math.min(66, (bandH - fh - gap * (n - 1)) / rest) : 0;
    const used = fh + rh * rest + gap * (n - 1);
    const rad = Math.min(parseFloat(ctx.css('--mark-radius')) || 0, 10);
    const nLabel = d.nLabel === undefined ? '표본' : d.nLabel;
    let yy = bandTop + Math.max(0, (bandH - used) / 2);

    const marks = [], late = [];
    let face = null, num = null, fy = null;
    const xr = x(ref);
    // 강조 줄 안 캡슐 위치: 이름 줄 높이에 맞춰 줄 위쪽
    const by0 = (h, top, ch) => top + Math.min(h * 0.06, ns * 0.25);
    rows.forEach((r, i) => {
      const focus = i === fi, h = focus ? fh : rh, cy = yy + h / 2;
      // 이름 + 표본 크기(자리 있을 때)
      const nz = focus ? ns : fs;
      const hasN = typeof r.n === 'number' && isFinite(r.n) && h >= nz * 1.3 + ss * 1.3 + 4;
      const lc = focus ? by0(h, yy, ctx.clamp(h * 0.13, 10, 20)) + ctx.clamp(h * 0.13, 10, 20) / 2 + nz * 0.15 : cy;
      const ly = focus ? lc : hasN ? cy - ss * 0.65 : cy;
      late.push(ctx.text(ctx.svg, r.label, { x: 0, y: ly, size: nz, cls: focus ? 'viz-label is-focus' : 'viz-label', maxW: nameW - fs * 0.8, keep: false }));
      if (hasN) late.push(ctx.text(ctx.svg, `${nLabel} ${ctx.fmt(r.n, { unit: false, digits: 0 })}`.trim(), { x: 0, y: ly + nz * 0.55 + ss * 0.8, size: ss, cls: 'viz-tick', maxW: nameW - fs * 0.8, keep: false }));
      const xl = x(r.lo), xh = x(r.hi), xe = x(ctx.clamp(r.est, r.lo, r.hi));
      if (focus) {
        // 캡슐(구간) + 받침 면(아래로 이어 붙음). 받침은 기준선을 비켜 더 넓은 쪽 구간에
        const ch = ctx.clamp(h * 0.13, 10, 20), cy0 = by0(h, yy, ch), cy1 = cy0 + ch, rc = ch / 2;
        const xa = Math.min(xl, xh - ch), xb = Math.max(xh, xl + ch);
        const label = d.estLabel === undefined ? '추정치' : d.estLabel;
        const sub = `구간 ${sv(r.lo)} ~ ${sv(r.hi)}`;
        const ph = yy + h - cy1;
        let lo2 = xa + rc, hi2 = xb - rc;
        if (r.cross) { if (xr - lo2 > hi2 - xr) hi2 = xr - fs * 0.5; else lo2 = xr + fs * 0.5; }
        const want = Math.min(W - x0, Math.max(ctx.measure(sub, { size: ctx.fs(15), cls: 'viz-in-sub' }), ctx.measure(label, { size: ctx.fs(20), cls: 'viz-in-name' })) + fs * 2.2);
        let px0 = lo2, px1 = hi2;
        if (px1 - px0 < want) {
          // 구간이 좁으면 받침을 넓힘: 기준선 반대쪽으로만, 판 안에서
          if (r.cross && xr >= hi2) px0 = Math.max(x0, px1 - want);
          else px1 = Math.min(W, px0 + want);
          if (px1 - px0 < want && !(r.cross && xr <= lo2)) px0 = Math.max(x0, px1 - want);
        }
        const fl = Math.min(10, ph * 0.3);
        const inside = px0 - fl >= xa + rc - 0.5 && px1 + fl <= xb - rc + 0.5;
        const rb = Math.min(14, ph / 3);
        const plinthD = `M${px1},${cy1 - 0.5}L${px1},${cy1 + ph - rb}Q${px1},${cy1 + ph} ${px1 - rb},${cy1 + ph}L${px0 + rb},${cy1 + ph}Q${px0},${cy1 + ph} ${px0},${cy1 + ph - rb}L${px0},${cy1 - 0.5}Z`;
        const capD = `M${xa + rc},${cy0}L${xb - rc},${cy0}A${rc},${rc} 0 0 1 ${xb - rc},${cy1}L${xa + rc},${cy1}A${rc},${rc} 0 0 1 ${xa + rc},${cy0}Z`;
        const shapeD = inside
          ? `M${xa + rc},${cy0}L${xb - rc},${cy0}A${rc},${rc} 0 0 1 ${xb - rc},${cy1}L${px1 + fl},${cy1}Q${px1},${cy1} ${px1},${cy1 + fl}`
            + `L${px1},${cy1 + ph - rb}Q${px1},${cy1 + ph} ${px1 - rb},${cy1 + ph}L${px0 + rb},${cy1 + ph}Q${px0},${cy1 + ph} ${px0},${cy1 + ph - rb}`
            + `L${px0},${cy1 + fl}Q${px0},${cy1} ${px0 - fl},${cy1}L${xa + rc},${cy1}A${rc},${rc} 0 0 1 ${xa + rc},${cy0}Z`
          : capD + plinthD;
        face = ctx.focusFill(ctx.svg, { d: shapeD }, { dir: 'x' });
        fy = [cy0, cy1];
        // 추정치: 캡슐 위 흰 점
        const est = ctx.el('circle', { class: 'viz-on-dot', cx: xe, cy: cy0 + rc, r: Math.max(3, rc * 0.5) });
        late.push(est);
        // 캡슐을 지나는 기준선: 면 위 글자색 점선
        if (r.cross) {
          const rl = ctx.el('line', { class: 'viz-ref', x1: xr, y1: cy0, x2: xr, y2: cy1 });
          rl.style.stroke = 'var(--on-focus)';
          rl.style.strokeOpacity = '0.9';
          late.push(rl);
        }
        const pb = { x: px0, y: cy1, w: px1 - px0, h: ph };
        const tries = [{ label, sub, align: 'bl' }, { label, sub, align: 'side' }, { label, align: 'side' }, { label, align: 'bl' }, { align: 'bl', last: true }];
        for (const t of tries) {
          const res = ctx.numberIn(ctx.svg, { value: r.est, unit, digits: 1, sign: true, on: face, out: 'none', align: t.align, box: pb, label: t.label, sub: t.sub, max: ctx.num(64), min: t.last ? ctx.fs(14) : undefined, shrink: !!t.last });
          if (!t.last && res.g && (!res.inside || (res.dropped && res.dropped.length))) { res.g.remove(); continue; }
          if (res.g) { num = res; break; }
        }
      } else {
        const cap = Math.min(h * 0.5, 22);
        const wk = ctx.el('path', { class: 'viz-pipe ' + (r.cross ? 'r3' : 'r2'), d: `M${xl} ${cy}H${xh}M${xl} ${cy - cap / 4}v${cap / 2}M${xh} ${cy - cap / 4}v${cap / 2}` });
        marks.push(wk);
        const rr = ctx.clamp(h * 0.13, 4, 7), dot = ctx.el('g');
        ctx.el('circle', { class: 'viz-node', cx: xe, cy, r: rr }, dot);
        ctx.el('circle', { class: 'viz-core', cx: xe, cy, r: rr * 0.45 }, dot);
        marks.push(dot);
        if (h + gap >= fs * 1.1) {
          // 값 글이 기준선을 덮으면 수염 앞쪽으로 옮김
          const s0 = sv(r.est), tw = ctx.measure(s0, { size: fs, cls: 'viz-value' }), ax = xh + fs * 0.6;
          const hitsRef = xr > ax - 4 && xr < ax + tw + 4;
          if (hitsRef && xl - fs * 0.6 - tw >= x0) late.push(ctx.text(ctx.svg, s0, { x: xl - fs * 0.6, y: cy, size: fs, cls: 'viz-value', anchor: 'end', keep: false }));
          else { const bx = hitsRef ? xr + fs * 0.4 : ax; late.push(ctx.text(ctx.svg, s0, { x: bx, y: cy, size: fs, cls: 'viz-value', maxW: Math.max(0, W - bx), keep: false })); }
        }
      }
      yy += h + gap;
    });

    // 기준선: 띠 전체 높이(강조 면 구간은 면 안 점선이 이어 받음) + 위 이름표
    const yTop = bandTop - fs * 0.2, yBot = bandTop + bandH;
    const segs = fy && rows[fi].cross ? [[yTop, fy[0]], [fy[1], yBot]] : [[yTop, yBot]];
    segs.forEach(([a, b]) => { if (b - a > 2) late.push(ctx.refline(ctx.svg, { x1: xr, y1: a, x2: xr, y2: b })); });
    const refLab = d.refText || `기준 ${v(ref)}`;
    const rw = ctx.measure(refLab, { size: fs, cls: 'viz-label' });
    late.push(ctx.text(ctx.svg, refLab, { x: ctx.clamp(xr - rw / 2, x0, W - rw), y: fs * 0.7, size: fs, cls: 'viz-label is-focus', maxW: W - x0, keep: false }));

    // 눈금
    const tk = ctx.ticks(dlo, dhi, Math.max(2, Math.floor((x1 - x0) / (fs * 6))));
    let lastR = -1e9;
    tk.values.forEach((t) => {
      if (t < dlo - 1e-9 || t > dhi + 1e-9) return;
      const s = (t > 0 ? '+' : t < 0 ? '−' : '') + ctx.fmt(Math.abs(t), { unit: false, digits: 1 });
      const tw = ctx.measure(s, { size: fs, cls: 'viz-tick' });
      const left = ctx.clamp(x(t) - tw / 2, x0, W - tw);
      if (left < lastR + fs) return;
      lastR = left + tw;
      late.push(ctx.text(ctx.svg, s, { x: left, y: H - tickH * 0.4, size: fs, cls: 'viz-tick', keep: false }));
    });

    // 등장: 강조 면 → 숫자 → 수염·점 → 글자
    const t0 = ctx.enter(face, { kind: 'grow', delay: 100, duration: 560 });
    ctx.enter(num && num.g, { kind: 'fade', delay: Math.max(0, t0 - 150), dy: 10, duration: 450 });
    const grown = ctx.enter(marks, { kind: 'grow', delay: t0, stagger: Math.min(60, 600 / Math.max(1, marks.length)), duration: 480 });
    ctx.enter(late, { kind: 'fade', delay: Math.max(0, grown - 100), duration: 400 });
  }
});
