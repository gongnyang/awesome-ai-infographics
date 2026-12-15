/* 제품 사양표: 사양군 · 측정 항목 · 제품 2-3개 값. 킷 v1.4
   제품 값 칸마다 가는 캡슐 막대(길이 = 그 항목 안 가장 큰 값 대비, 짙기 = 고른 제품이 가장 짙음)와 오른쪽 정렬 숫자.
   고른 제품 열(focusProduct)은 흰 면 상자(viz-box is-lift)로 띄우고, 강조색은 그 열의 focus 항목 숫자 면 하나에만.
   사양군은 왼쪽 이름과 군 사이 가는 줄(viz-hair)로 묶음. 줄마다 덧선 없음.
   좁은 칸: 글자를 하한까지 줄이고, 그래도 안 되면 막대를 빼고 숫자만. 8행을 넘는 항목만 「외 n개」 */
VIZ.define({
  schema: { groups: { min: 1, row: { name: 'text', rows: 'list' } } },
  fields: { headers: 'list', products: 'list', focus: 'text?', focusProduct: 'text?', digits: 'num?' },
  draw(ctx, d) {
    const { W, H } = ctx;
    const products = (d.products || []).slice(0, 3).map((s) => String(s));
    if (!products.length) return ctx.empty('제품 1~3개 필요');
    const P = products.length;
    const fp = products.indexOf(String(d.focusProduct || ''));
    const ok = (v) => typeof v === 'number' && isFinite(v);
    const recs = [];
    d.groups.forEach((g) => (Array.isArray(g.rows) ? g.rows : []).forEach((r) => {
      if (!r || !r.key || !Array.isArray(r.values)) return;
      const dg = ctx.clamp(Math.trunc(r.digits ?? d.digits ?? 0), 0, 4);
      const vals = products.map((_, j) => r.values[j]);
      const nums = vals.filter(ok);
      recs.push({ group: String(g.name || ''), key: String(r.key), vals, unit: r.unit ? String(r.unit) : '', dg, max: nums.length ? Math.max(...nums.map(Math.abs)) : 0 });
    }));
    if (!recs.length) return ctx.empty('표시할 항목 없음');
    const rows = recs.slice(0, 8), more = recs.length - rows.length;
    rows.forEach((r, k) => { r.first = k === 0 || rows[k - 1].group !== r.group; });
    const fr = fp >= 0 ? rows.findIndex((r) => r.key === d.focus) : -1;
    const NUM = (v, dg) => ok(v) ? v.toLocaleString('ko-KR', { minimumFractionDigits: dg, maximumFractionDigits: dg }) : String(v ?? '–');
    const cell = (r, j) => NUM(r.vals[j], r.dg) + (ok(r.vals[j]) && r.unit ? ' ' + r.unit : '');

    const sc = ctx.scale || 1;
    const lo = Math.max(ctx.embed ? 12 : 14, Math.ceil(11.5 / sc));
    const M = (s, st) => ctx.measure(String(s), st);
    const nGroupGaps = rows.filter((r, k) => r.first && k > 0).length;
    const heads = d.headers || [];

    // 글자 크기: 줄 높이와 열 폭이 맞는 가장 큰 값
    let L = null;
    for (let f = ctx.fs(20); f >= lo && !L; f -= 1) {
      const pad = Math.max(6, f * 0.7);
      const lab = { size: f, cls: 'viz-label' }, grp = { size: f, cls: 'viz-label', weight: 700 };
      const hst = { size: Math.max(lo, Math.round(f * 0.8)), cls: 'viz-tick' };
      const pst = { size: Math.round(f * 1.08), cls: 'viz-label', weight: 700 };
      const gW = Math.max(M(heads[0] || '', hst), ...rows.map((r) => M(r.group, grp))) + pad * 2;
      const kW = Math.max(M(heads[1] || '', hst), ...rows.map((r) => M(r.key, lab))) + pad * 2;
      const pw = (W - gW - kW) / P;
      const valW = rows.map((r) => Math.max(...products.map((_, j) => M(cell(r, j), { size: f, cls: 'viz-value' }))));
      const vMax = Math.max(...valW);
      const faceH = f * 2.5;
      const faceW = fr >= 0 ? M(NUM(rows[fr].vals[fp], rows[fr].dg), { size: Math.round(f * 1.75), cls: 'viz-num' }) + M(rows[fr].unit, { size: f, cls: 'viz-value' }) + pad * 2.2 : 0;
      const numZone = Math.max(vMax + pad * 0.4, faceW);
      const needW = Math.max(...products.map((s) => M(s, pst))) + pad * 2;
      if (pw < Math.max(needW, numZone + pad * 2)) continue;
      const barW = pw - pad * 2 - numZone - f * 0.8;
      const headH = f * 2.9;
      const moreH = more ? f * 1.6 : 0;
      const gap = f * 0.55;
      const rowH = (H - headH - moreH - gap * nGroupGaps) / rows.length;
      if (rowH < f * 1.9 || (fr >= 0 && rowH < Math.min(faceH, f * 2.1) + 6)) continue;
      L = { f, pad, lab, grp, hst, pst, gW, kW, pw, numZone, barW: barW >= f * 2.2 ? barW : 0, headH, moreH, gap, rowH: Math.min(rowH, f * 4.2), faceH, faceW };
    }
    if (!L) return ctx.empty('칸이 너무 작음');
    const { f, pad, lab, grp, hst, pst, gW, kW, pw, numZone, barW, headH, moreH, gap, faceH } = L;
    const rowH = L.rowH;
    const bodyH = rowH * rows.length + gap * nGroupGaps;
    const yTop = Math.max(0, (H - headH - bodyH - moreH) * 0.4);
    const xs = [0, gW]; for (let j = 0; j <= P; j++) xs.push(gW + kW + j * pw);
    const tableW = gW + kW + P * pw;
    const rad = parseFloat(ctx.css('--mark-radius')) || 0;

    const hairs = [], late = [], bars = [];
    let lift = null, face = null, num = null;
    // 고른 제품 열: 흰 면으로 띄움(머리부터 표 끝까지)
    if (fp >= 0) {
      const lx = xs[2 + fp] + 2;
      lift = ctx.el('rect', { class: 'viz-box is-lift', x: lx, y: yTop + 1, width: pw - 4, height: headH + bodyH - 2 + f * 0.2, rx: Math.max(6, rad * 2 + 2) });
    }
    // 머리 글
    const hy = yTop + headH * 0.5;
    late.push(ctx.text(ctx.svg, String(heads[0] ?? ''), { ...hst, x: pad, y: hy, keep: false }));
    late.push(ctx.text(ctx.svg, String(heads[1] ?? ''), { ...hst, x: gW + pad, y: hy, keep: false }));
    products.forEach((s, j) => late.push(ctx.text(ctx.svg, s, { ...pst, cls: j === fp ? 'viz-label sp-sel' : 'viz-label sp-off', x: xs[2 + j] + pw - pad, y: hy, anchor: 'end', keep: false })));
    const hairAt = (y) => hairs.push(ctx.el('line', { class: 'viz-hair', x1: 0, x2: tableW, y1: Math.round(y) + 0.5, y2: Math.round(y) + 0.5 }));
    hairAt(yTop + headH);

    let y = yTop + headH;
    rows.forEach((r, k) => {
      if (r.first && k > 0) { y += gap; hairAt(y - gap / 2); }
      const cy = y + rowH / 2, isF = k === fr;
      const g = ctx.el('g');
      if (r.first) ctx.text(g, r.group, { ...grp, x: pad, y: cy, keep: false });
      ctx.text(g, r.key, { ...lab, cls: isF ? 'viz-label sp-strong' : 'viz-label', weight: isF ? 700 : 500, x: gW + pad, y: cy, keep: false });
      late.push(g);
      products.forEach((_, j) => {
        const x0 = xs[2 + j] + pad, xr = xs[2 + j] + pw - pad, v = r.vals[j];
        if (barW && ok(v) && r.max > 0) {
          const bh = Math.max(3, Math.min(rowH * 0.14, f * 0.34));
          hairs.push(ctx.el('line', { class: 'viz-hair sp-track', x1: x0, x2: x0 + barW, y1: cy, y2: cy }));
          const sx = (q) => barW * Math.abs(q) / (r.max * 1.12);
          bars.push(ctx.el('rect', { class: 'sp-bar' + (j === fp ? ' is-sel' : '') + (isF && j === fp ? ' is-focus' : ''), x: x0, y: cy - bh / 2, width: Math.max(bh, sx(v)), height: bh, rx: bh / 2 }));
          // 다른 제품 칸: 고른 제품 값 자리에 가는 눈금(차이가 보임)
          const sv = fp >= 0 && j !== fp ? r.vals[fp] : null;
          if (ok(sv) && Math.abs(sx(sv) - sx(v)) > bh) hairs.push(ctx.el('line', { class: 'sp-ref', x1: x0 + sx(sv), x2: x0 + sx(sv), y1: cy - bh * 1.6, y2: cy + bh * 1.6 }));
        }
        if (isF && j === fp) {
          const fh = Math.min(faceH, rowH - 8), fw = Math.min(numZone, pw - pad);
          const box = { x: xr + pad * 0.35 - fw, y: cy - fh / 2, w: fw, h: fh };
          face = ctx.focusFill(ctx.svg, { ...box, r: Math.min(rad * 2 + 4, fh / 3) }, { dir: 'x' });
          const ib = Math.max(5, fh * 0.12);
          num = ctx.numberIn(ctx.svg, { box: { x: box.x + ib, y: box.y + 2, w: box.w - ib * 1.7, h: box.h - 4 }, value: NUM(v, r.dg), unit: r.unit, on: face, out: 'none', align: 'br', max: Math.min(fh * 0.8, ctx.num(64)), min: Math.round(f * 1.15) });
          if (!num.g) num = { g: ctx.text(ctx.svg, cell(r, j), { size: f, cls: 'viz-in-value ' + ctx.onClass(face, xr, cy), x: xr, y: cy, anchor: 'end', keep: false }) };
          return;
        }
        late.push(ctx.text(ctx.svg, cell(r, j), { size: f, cls: j === fp ? 'viz-value sp-strong' : 'viz-value sp-dim', weight: j === fp ? 700 : 500, x: xr, y: cy, anchor: 'end', keep: false }));
      });
      y += rowH;
    });
    if (more) late.push(ctx.text(ctx.svg, '항목 외 ' + more + '개', { ...hst, x: pad, y: y + moreH * 0.6, keep: false }));
    if (lift) hairs.forEach((h) => ctx.svg.insertBefore(h, lift));

    ctx.enter(hairs, { kind: 'fade', stagger: 20, duration: 400 });
    if (lift) ctx.enter(lift, { kind: 'fade', delay: 80, duration: 420 });
    const t0 = face ? ctx.enter(face, { kind: 'fade', delay: 260, duration: 480 }) : 0;
    ctx.enter(num && num.g, { kind: 'fade', delay: t0, duration: 420 });
    ctx.enter(bars, { kind: 'grow', delay: 200, stagger: 35, duration: 520 });
    ctx.enter(late, { kind: 'fade', delay: 150, stagger: 25, duration: 420 });
  }
});
