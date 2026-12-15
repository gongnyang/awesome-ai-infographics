/* 가중 점수 합 비교판: 기준(행) × 후보(열). 칸마다 옅은 칸 길이 = 그 기준의 만점(가중치), 채운 막대 = 점수 × 가중치, 값은 막대 안.
   후보 열은 합계 큰 차례, 1위 열 뒤에 옅은 띠. 맨 아래 합계 줄에서 1위 칸만 판 높이 40% 강조 면으로 키워 그 안에 합계 점수. 킷 v1.2 */
VIZ.define({
  schema: {
    rows: { min: 1, max: 8, row: { label: 'text', weight: 'num+', scores: 'list' } },
    options: { min: 0, max: 4, row: { label: 'text' } }
  },
  draw(ctx, d) {
    const { W, H } = ctx;
    const fs = ctx.fs(16), ts = ctx.fs(14), cs = ctx.fs(15), hs = ctx.fs(18);
    const rad = parseFloat(ctx.css('--mark-radius')) || 0;
    const unit = d.unit === undefined ? '점' : String(d.unit);
    const top = Number.isFinite(d.max) && d.max > 0 ? d.max : 100;

    // 후보와 기준
    const nOpt = Math.min(4, Math.max(d.options.length, ...d.rows.map((r) => (Array.isArray(r.scores) ? r.scores.length : 0))));
    if (nOpt < 1) return ctx.empty('점수를 매긴 후보가 없음');
    const crit = d.rows;
    const sumW = crit.reduce((a, r) => a + r.weight, 0);
    const opts = Array.from({ length: nOpt }, (_, j) => ({ label: d.options[j] ? d.options[j].label : `후보 ${j + 1}`, i: j, total: 0 }));
    const sc = (r, j) => { const v = Array.isArray(r.scores) ? r.scores[j] : undefined; const n = typeof v === 'number' ? v : (typeof v === 'string' && v.trim() !== '' ? Number(v) : NaN); return Number.isFinite(n) ? n : NaN; };
    const earn = (r, j) => { const s = sc(r, j); return Number.isFinite(s) ? s * ctx.div(r.weight, sumW) : NaN; };
    opts.forEach((o) => { o.total = crit.reduce((a, r) => a + (Number.isFinite(earn(r, o.i)) ? earn(r, o.i) : 0), 0); });
    const order = d.sort === 'none' ? opts.slice() : opts.slice().sort((a, b) => b.total - a.total || a.i - b.i);
    let win = -1;
    if (d.focus !== undefined) win = order.findIndex((o) => o.label === String(d.focus));
    if (win < 0) order.forEach((o, k) => { if (o.total > 0 && (win < 0 || o.total > order[win].total)) win = k; });
    const digits = (v) => (Math.abs(v - Math.round(v)) < 0.05 ? 0 : 1);
    const pctW = Math.abs(sumW - 100) < 0.01;
    const wText = (r) => (pctW ? ctx.fmt(r.weight, { unit: false, digits: 1 }) + '%' : '×' + ctx.fmt(r.weight, { unit: false, digits: 1 }));

    // 판 나누기: 머리 줄, 기준 줄, 합계 줄(판 높이 40% 안팎)
    const nameW = Math.max(...crit.map((r) => ctx.measure(r.label, { size: fs, cls: 'viz-label' })), ctx.measure('가중 합계', { size: ctx.fs(17), cls: 'viz-label is-focus', weight: 700 }));
    const wW = Math.max(...crit.map((r) => ctx.measure(wText(r), { size: ts, cls: 'viz-value' })));
    const labW = ctx.clamp(nameW + wW + fs * 1.6, fs * 6, W * 0.26);
    const colGap = ctx.clamp(W * 0.035, 12, 40);
    const colW = (W - labW - colGap * nOpt) / nOpt;
    const colX = (k) => labW + colGap + k * (colW + colGap);
    const headH = hs * 2.1, gapT = fs * 1.1, minRow = cs * 1.8;
    let totH = Math.max(H * 0.42, ctx.fs(36) * 2.2);
    let nShow = crit.length;
    if (H - headH - gapT - totH < nShow * minRow) totH = Math.max(H * 0.3, H - headH - gapT - nShow * minRow);
    while (nShow > 1 && H - headH - gapT - totH < nShow * minRow) nShow--;
    const rowsShown = crit.slice(0, nShow);
    const rowH = (H - headH - gapT - totH) / Math.max(1, nShow);
    const barH = Math.min(rowH * 0.88, Math.max(rowH * 0.7, cs * 1.3), fs * 3);
    const maxFull = Math.max(...crit.map((r) => r.weight), 0);
    const yT = H - totH;

    const late = [], tracks = [], fills = [], soft = [];
    // 1위 열 뒤 옅은 띠(머리부터 기준 줄 끝까지)
    if (win >= 0) {
      const bx = colX(win) - colGap * 0.4;
      soft.push(ctx.focusFill(ctx.svg, { x: bx, y: 0, w: colW + colGap * 0.8, h: yT - gapT * 0.45, r: rad * 2 }, { soft: true, dir: 'y' }));
    }

    // 머리: 후보 이름, 가중치 머리
    order.forEach((o, k) => {
      const t = ctx.text(ctx.svg, o.label, { x: colX(k), y: headH * 0.48, size: hs, cls: k === win ? 'viz-label is-focus' : 'viz-label', maxW: colW, keep: false });
      if (k === win) t.style.fontWeight = 700;
      late.push(t);
    });
    late.push(ctx.text(ctx.svg, '가중치', { x: labW - colGap * 0.2, y: headH * 0.48, size: ts, cls: 'viz-tick', anchor: 'end', keep: false }));

    // 기준 줄
    rowsShown.forEach((r, i) => {
      const cy = headH + rowH * (i + 0.5), y = cy - barH / 2;
      late.push(ctx.text(ctx.svg, r.label, { x: 0, y: cy, size: fs, cls: 'viz-label', maxW: labW - wW - fs * 1.4, keep: false }));
      late.push(ctx.text(ctx.svg, wText(r), { x: labW - colGap * 0.2, y: cy, size: ts, cls: 'viz-value', anchor: 'end', keep: false }));
      const full = colW * ctx.div(r.weight, maxFull);
      const vals = order.map((o) => earn(r, o.i));
      const rank = vals.map((v, k) => k).filter((k) => Number.isFinite(vals[k])).sort((a, b) => vals[b] - vals[a]);
      order.forEach((o, k) => {
        const x = colX(k), v = vals[k];
        tracks.push(ctx.el('rect', { class: ctx.step(4), x, y, width: Math.max(0, full), height: barH, rx: rad }));
        if (!Number.isFinite(v)) { late.push(ctx.text(ctx.svg, '–', { x: x + fs * 0.5, y: cy, size: cs, cls: 'viz-tick', keep: false })); return; }
        const s = sc(r, o.i), bw = full * ctx.clamp(ctx.div(s, top), 0, 1);
        const st = rank.indexOf(k) === 0 ? 0 : 2;
        fills.push(ctx.el('rect', { class: ctx.step(st), x, y, width: bw, height: barH, rx: rad }));
        // 값: 막대 안 → 막대 끝 바깥(칸 안) 차례
        const txt = ctx.fmt(v, { unit: false, digits: digits(v) }), tw = ctx.measure(txt, { size: cs, cls: 'viz-in-value' }), pad = cs * 0.5;
        if (bw >= tw + pad * 2 && barH >= cs * 1.05) late.push(ctx.text(ctx.svg, txt, { x: x + pad, y: cy, size: cs, cls: `viz-in-value on-s${st + 1}`, keep: false }));
        else if (colW - bw >= tw + pad) late.push(ctx.text(ctx.svg, txt, { x: x + bw + pad * 0.6, y: cy, size: cs, cls: 'viz-value', keep: false }));
        else if (bw >= tw + 6) late.push(ctx.text(ctx.svg, txt, { x: x + bw - 3, y: cy, size: cs, cls: `viz-in-value on-s${st + 1}`, anchor: 'end', keep: false }));
      });
    });
    if (nShow < crit.length) late.push(ctx.text(ctx.svg, `외 ${crit.length - nShow}개 기준`, { x: 0, y: yT - gapT * 0.5, size: ts, cls: 'viz-tick', keep: false }));

    // 합계 줄
    const ty = yT + totH / 2;
    const tl = ctx.text(ctx.svg, '가중 합계', { x: 0, y: ty - ts * 0.7, size: ctx.fs(17), cls: 'viz-label is-focus', maxW: labW - fs * 0.5, keep: false });
    tl.style.fontWeight = 700;
    late.push(tl);
    late.push(ctx.text(ctx.svg, `${ctx.fmt(top, { unit: false, digits: 0 })}${unit} 만점`, { x: 0, y: ty + ts * 0.9, size: ts, cls: 'viz-tick', maxW: labW - fs * 0.5, keep: false }));
    let face = null, res = null;
    const slimH = Math.max(cs * 2.4, totH * 0.5);
    order.forEach((o, k) => {
      const x = colX(k), bw = colW * ctx.clamp(ctx.div(o.total, top), 0, 1);
      if (k === win) {
        tracks.push(ctx.el('rect', { class: ctx.step(4), x, y: yT, width: colW, height: totH, rx: rad * 2 }));
        face = ctx.focusFill(ctx.svg, { x, y: yT, w: bw, h: totH, r: rad * 2 }, { dir: 'x' });
        res = ctx.numberIn(ctx.svg, { box: { x, y: yT, w: bw, h: totH }, value: o.total, digits: digits(o.total), unit, on: face, out: 'none', align: 'bl', min: ctx.fs(30) });
        if (!res.g) res = ctx.numberIn(ctx.svg, { box: { x, y: yT, w: bw, h: totH }, value: o.total, digits: digits(o.total), on: face, out: 'none', align: 'bl', min: ctx.fs(22) });
        return;
      }
      const y = H - slimH;
      tracks.push(ctx.el('rect', { class: ctx.step(4), x, y, width: colW, height: slimH, rx: rad }));
      fills.push(ctx.el('rect', { class: ctx.step(1), x, y, width: bw, height: slimH, rx: rad }));
      // 값은 크게, 1위와의 차는 값 오른쪽(자리가 없으면 뺌). 막대가 짧으면 막대 끝 바깥
      const gap = win >= 0 ? order[win].total - o.total : 0;
      const gt = win >= 0 && gap > 0 ? `1위와 ${ctx.fmt(gap, { unit: false, digits: digits(gap) })}${unit} 차` : '';
      const pad = ctx.clamp(slimH * 0.22, 8, 18), cy = y + slimH / 2;
      const txt = ctx.fmt(o.total, { unit: false, digits: digits(o.total) }) + unit;
      let vs = Math.min(ctx.fs(28), Math.max(ctx.fs(14), slimH * 0.46));
      while (vs > ctx.fs(16) && ctx.measure(txt, { size: vs, cls: 'viz-in-value', weight: 700 }) + pad * 2 > bw) vs -= 2;
      const vw = ctx.measure(txt, { size: vs, cls: 'viz-in-value', weight: 700 });
      if (vw + pad * 2 <= bw) {
        late.push(ctx.text(ctx.svg, txt, { x: x + pad, y: cy, size: vs, cls: 'viz-in-value on-s2', weight: 700, keep: false }));
        const gw = gt ? ctx.measure(gt, { size: ts, cls: 'viz-in-label' }) : 0;
        if (gt && vw + gw + pad * 2 + ts <= bw) late.push(ctx.text(ctx.svg, gt, { x: x + pad + vw + ts, y: cy + vs * 0.08, size: ts, cls: 'viz-in-label on-s2', keep: false }));
      } else late.push(ctx.text(ctx.svg, txt, { x: x + bw + ts * 0.4, y: cy, size: ts * 1.15, cls: 'viz-value', maxW: Math.max(8, colW - bw - ts * 0.4), keep: false }));
    });

    const t0 = ctx.enter(soft, { kind: 'fade', delay: 0, duration: 400 });
    ctx.enter(tracks, { kind: 'fade', delay: 100, duration: 400 });
    const t1 = ctx.enter(fills, { kind: 'grow', delay: Math.max(150, t0 - 200), stagger: 30, duration: 520 });
    const t2 = ctx.enter(face, { kind: 'grow', delay: t1 - 200, duration: 650 });
    ctx.enter(res && res.g, { kind: 'fade', dy: 8, delay: t2 - 150, duration: 420 });
    ctx.enter(late, { kind: 'fade', delay: 300, duration: 420 });
  }
});
