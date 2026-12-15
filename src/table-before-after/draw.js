/* 전후 변화 배수표: 지표 · 도입 전 · 변화 길 · 도입 후 · 변화 배수. 킷 v1.4
   가운데 변화 길: 지표마다 0부터 그 줄 큰 값까지의 가는 눈금 줄 위에 도입 전(흰 고리) → 도입 후(남색 점)를 남색 선과 촉으로 이음.
   늘면 오른쪽, 줄면 왼쪽으로 가서 방향과 폭이 모양으로 보임. 단위가 달라 줄마다 자기 눈금(0 기준)을 씀.
   강조는 한 곳: focus 지표 줄을 흰 면 상자(viz-box is-lift)로 띄우고, 강조색은 그 줄 변화 배수 면 하나에만(숫자는 면 안).
   기준이 0 이하이거나 후속 값이 음수면 배수 대신 절대 변화량. 8행 상한(넘치면 「외 n개」) */
VIZ.define({
  schema: { rows: { min: 1, max: 8, row: { name: 'text', before: 'num', after: 'num', unit: 'text?', digits: 'num?' } } },
  fields: { headers: 'list', digits: 'num?', focus: 'text|num?' },
  draw(ctx, d) {
    const { W, H } = ctx;
    const ok = (v) => typeof v === 'number' && isFinite(v);
    const rows = d.rows.filter((r) => r && r.name && ok(r.before) && ok(r.after)).map((r) => {
      const dg = ctx.clamp(Math.trunc(r.digits ?? d.digits ?? 0), 0, 4);
      const ratio = r.before > 0 && r.after >= 0 ? r.after / r.before : null;
      return { name: String(r.name), b: r.before, a: r.after, unit: r.unit ? String(r.unit) : '', dg, ratio };
    });
    if (!rows.length) return ctx.empty('표시할 지표 없음');
    const moreN = (ctx.more && ctx.more.rows) || 0;
    let fr = -1;
    if (typeof d.focus === 'number' && Number.isInteger(d.focus) && d.focus >= 0 && d.focus < rows.length) fr = d.focus;
    else if (typeof d.focus === 'string') fr = rows.findIndex((r) => r.name === d.focus);
    const heads = d.headers || [];
    const N = (v, dg) => (v < 0 ? '−' : '') + Math.abs(v).toLocaleString('ko-KR', { minimumFractionDigits: dg, maximumFractionDigits: dg });
    const val = (v, r) => N(v, r.dg) + r.unit;
    const chg = (r) => r.ratio != null ? { arrow: r.a > r.b ? '▲' : r.a < r.b ? '▼' : '', num: N(r.ratio, 1), unit: '배' } : { arrow: r.a >= r.b ? '+' : '−', num: N(Math.abs(r.a - r.b), r.dg), unit: r.unit };
    const sc = ctx.scale || 1;
    const lo = Math.max(ctx.embed ? 12 : 14, Math.ceil(11.5 / sc));
    const M = (s, st) => ctx.measure(String(s), st);

    let L = null;
    for (let f = ctx.fs(20); f >= lo && !L; f -= 1) {
      const pad = Math.max(6, f * 0.65);
      const nst = { size: f, cls: 'viz-label', weight: 650 }, vst = { size: f, cls: 'viz-value' };
      const hst = { size: Math.max(lo, Math.round(f * 0.8)), cls: 'viz-tick' };
      const nW = Math.max(M(heads[0] || '', hst), ...rows.map((r) => M(r.name, nst))) + pad * 2;
      const bW = Math.max(M(heads[1] || '', hst), ...rows.map((r) => M(val(r.b, r), vst))) + pad * 2;
      const aW = Math.max(M(heads[2] || '', hst), ...rows.map((r) => M(val(r.a, r), { ...vst, weight: 700 }))) + pad * 2;
      const cW0 = Math.max(M(heads[3] || '', hst), ...rows.map((r) => { const c = chg(r); return M(c.arrow + ' ' + c.num + c.unit, vst); }));
      const fc = fr >= 0 ? chg(rows[fr]) : null;
      const faceW = fc ? M(fc.num, { size: Math.round(f * 1.8), cls: 'viz-num' }) + M(fc.unit, vst) + f * 1.6 + pad : 0;
      const cW = Math.max(cW0, faceW) + pad * 2;
      const laneW = W - nW - bW - aW - cW;
      if (laneW < f * 5) continue;
      const headH = f * 2.4, moreH = moreN ? f * 1.6 : 0;
      const rowH = Math.min(f * 4, (H - headH - moreH) / rows.length);
      if (rowH < f * 2.1) continue;
      L = { f, pad, nst, vst, hst, nW, bW, aW, cW, laneW: Math.min(laneW, W * 0.42), headH, moreH, rowH, faceW };
    }
    if (!L) return ctx.empty('칸이 너무 작음');
    const { f, pad, nst, vst, hst, nW, bW, aW, cW, headH, moreH, rowH, faceW } = L;
    // 남는 폭(길 상한을 넘는 몫)은 지표 이름 칸으로
    const extra = W - (nW + bW + L.laneW + aW + cW);
    const xN = 0, xB = nW + extra, xL = xB + bW, xA = xL + L.laneW, xC = xA + aW, tableW = xC + cW;
    const yTop = Math.max(0, (H - headH - rowH * rows.length - moreH) * 0.4);
    const rad = parseFloat(ctx.css('--mark-radius')) || 0;
    const lx0 = xL + pad * 1.2, lx1 = xL + L.laneW - pad * 1.2;

    const hairs = [], late = [], pipes = [], dots = [], lanes = [];
    let lift = null, face = null, num = null;
    const hy = yTop + headH * 0.5;
    late.push(ctx.text(ctx.svg, String(heads[0] ?? ''), { ...hst, x: xN + pad, y: hy, keep: false }));
    late.push(ctx.text(ctx.svg, String(heads[1] ?? ''), { ...hst, x: xB + bW - pad, y: hy, anchor: 'end', keep: false }));
    late.push(ctx.text(ctx.svg, String(heads[2] ?? ''), { ...hst, x: xA + aW - pad, y: hy, anchor: 'end', keep: false }));
    late.push(ctx.text(ctx.svg, String(heads[3] ?? ''), { ...hst, x: xC + cW - pad, y: hy, anchor: 'end', keep: false }));
    const hairAt = (y) => hairs.push(ctx.el('line', { class: 'viz-hair', x1: 0, x2: tableW, y1: Math.round(y) + 0.5, y2: Math.round(y) + 0.5 }));
    hairAt(yTop + headH);

    rows.forEach((r, k) => {
      const y = yTop + headH + k * rowH, cy = y + rowH / 2, isF = k === fr;
      if (isF) lift = ctx.el('rect', { class: 'viz-box is-lift', x: 0.5, y: y + 2, width: tableW - 1, height: rowH - 4, rx: Math.max(6, rad * 2 + 2) });
      else if (k > 0 && k - 1 !== fr) hairAt(y);
      const tone = isF ? 'ba-strong' : '';
      const g = ctx.el('g');
      ctx.text(g, r.name, { ...nst, cls: 'viz-label ' + tone, weight: isF ? 750 : 600, x: xN + pad, y: cy, keep: false });
      ctx.text(g, val(r.b, r), { ...vst, cls: 'viz-value ba-dim', x: xB + bW - pad, y: cy, anchor: 'end', keep: false });
      ctx.text(g, val(r.a, r), { ...vst, cls: 'viz-value ba-strong', weight: 700, x: xA + aW - pad, y: cy, anchor: 'end', keep: false });
      late.push(g);
      // 변화 길: 0 기준 자기 눈금
      const lo0 = Math.min(0, r.b, r.a), hi0 = Math.max(r.b, r.a, 0) * 1.06 || 1;
      const X = (v) => lx0 + (lx1 - lx0) * (v - lo0) / (hi0 - lo0 || 1);
      // 길 눈금 줄은 띄운 상자 위에 그려야 하므로 hairs(상자 뒤로 보냄)에 넣지 않음
      const lane = ctx.el('g');
      ctx.el('line', { class: 'viz-hair', x1: lx0, x2: lx1, y1: cy, y2: cy }, lane);
      ctx.el('line', { class: 'ba-zero', x1: X(0), x2: X(0), y1: cy - f * 0.4, y2: cy + f * 0.4 }, lane);
      lanes.push(lane);
      const xb = X(r.b), xa = X(r.a), rr = Math.max(3.5, f * (isF ? 0.36 : 0.3));
      const dir = xa >= xb ? 1 : -1;
      if (Math.abs(xa - xb) > rr * 3.2) {
        const ah = ctx.el('g');
        const stroke = Math.max(1.5, f * (isF ? 0.16 : 0.11));
        const line = ctx.el('line', { class: 'viz-pipe ' + (isF ? 'r1' : 'r2'), x1: xb + dir * rr, x2: xa - dir * (rr + stroke * 3.6), y1: cy, y2: cy }, ah);
        line.style.strokeWidth = stroke;
        ctx.arrowHead(ah, { x: xa - dir * (rr + 1), y: cy, dir: dir > 0 ? 'right' : 'left', size: Math.max(8, stroke * 4.6), cls: 'viz-arrow' + (isF ? ' ba-arr-f' : '') });
        pipes.push(ah);
      }
      dots.push(ctx.el('circle', { class: 'ba-before', cx: xb, cy, r: rr }));
      dots.push(ctx.el('circle', { class: 'ba-after' + (isF ? ' is-focus' : ''), cx: xa, cy, r: rr }));
      // 변화 배수
      const c = chg(r), xr = xC + cW - pad;
      if (isF) {
        const fh = Math.min(rowH - 10, f * 2.5), fw = Math.min(cW - pad, faceW);
        const box = { x: xr + pad * 0.35 - fw, y: cy - fh / 2, w: fw, h: fh };
        face = ctx.focusFill(ctx.svg, { ...box, r: Math.min(rad * 2 + 4, fh / 3) }, { dir: 'x' });
        const ib = Math.max(5, fh * 0.12);
        num = ctx.numberIn(ctx.svg, { box: { x: box.x + ib, y: box.y + 2, w: box.w - ib * 1.7, h: box.h - 4 }, value: c.num, unit: c.unit, pre: c.arrow, on: face, out: 'none', align: 'br', max: Math.min(fh * 0.8, ctx.num(64)), min: Math.round(f * 1.15) });
        if (!num.g) num = { g: ctx.text(ctx.svg, c.arrow + ' ' + c.num + c.unit, { size: f, cls: 'viz-in-value ' + ctx.onClass(face, xr, cy), x: xr, y: cy, anchor: 'end', keep: false }) };
      } else {
        late.push(ctx.text(ctx.svg, c.arrow + ' ' + c.num + c.unit, { ...vst, cls: 'viz-value ba-chg', weight: 650, x: xr, y: cy, anchor: 'end', keep: false }));
      }
    });
    const yEnd = yTop + headH + rowH * rows.length;
    if (fr !== rows.length - 1) hairAt(yEnd);
    if (moreN) late.push(ctx.text(ctx.svg, '지표 외 ' + moreN + '개', { ...hst, x: pad, y: yEnd + moreH * 0.6, keep: false }));
    if (lift) hairs.forEach((h) => ctx.svg.insertBefore(h, lift));

    ctx.enter(hairs.concat(lanes), { kind: 'fade', stagger: 8, duration: 380 });
    if (lift) ctx.enter(lift, { kind: 'fade', delay: 80, duration: 420 });
    ctx.enter(dots, { kind: 'fade', delay: 180, stagger: 25, duration: 380 });
    ctx.enter(pipes, { kind: 'grow', delay: 260, stagger: 40, duration: 520 });
    const t0 = face ? ctx.enter(face, { kind: 'fade', delay: 420, duration: 460 }) : 0;
    ctx.enter(num && num.g, { kind: 'fade', delay: t0, duration: 380 });
    ctx.enter(late, { kind: 'fade', delay: 140, stagger: 25, duration: 420 });
  }
});
