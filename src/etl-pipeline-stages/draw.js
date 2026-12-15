/* 추출·변환·적재(ETL) 단계: 위에는 단계 상자가 걸린 시간만큼의 폭으로 이어 붙은 시간 줄(이름이 들어갈 최소 폭은 지킴),
   아래에는 줄 수만큼 굵은 남색 흐름. 왼쪽 원천 줄기가 모여 추출로 들어가고, 줄 수가 주는 단계에서는 걸러 낸 줄이 아래로 갈라져 나가며,
   적재 끝에서 대상별로 갈라짐. 비강조 단계는 흰 면 + 1px 테 상자, 가장 오래 걸린(막힌) 단계 하나만 강조 면으로 칠해 그 안에 걸린 시간과 몫.
   영어 이름은 고정폭 작은 꼬리표. 킷 v1.4(viz-box, viz-pipe, viz-node, numberIn kind:'diagram') */
VIZ.define({
  schema: {
    stages: { min: 2, max: 5, row: { label: 'text', minutes: 'num', rows: 'num' } },
    sources: { min: 1, max: 4, row: { label: 'text', rows: 'num' } },
    targets: { min: 1, max: 3, row: { label: 'text', rows: 'num' } }
  },
  fields: { timeUnit: 'text?', sub: 'text?' },
  draw(ctx, d) {
    const { W, H } = ctx;
    if (W < 240 || H < 160) return ctx.empty('그릴 자리가 너무 좁음');
    const str = (v) => (v === undefined || v === null ? '' : String(v).trim());
    const S = d.stages.map((r) => ({ label: str(r.label), tag: str(r.tag), min: Math.max(0, r.minutes), rows: Math.max(0, r.rows) }));
    const src = d.sources.map((r) => ({ label: str(r.label), rows: Math.max(0, r.rows) }));
    const tgt = d.targets.map((r) => ({ label: str(r.label), tag: str(r.tag), rows: Math.max(0, r.rows) }));
    const total = S.reduce((s, r) => s + r.min, 0);
    if (!(total > 0)) return ctx.empty('걸린 시간이 모두 0');
    S.forEach((r) => { r.v = r.min; });
    const fi = ctx.focus(S, undefined, { by: 'v', fallback: 'max' });
    const unit = str(d.unit), tu = d.timeUnit === undefined ? '분' : str(d.timeUnit);
    const rowsText = (v) => ctx.fmt(v, { unit: false, format: v >= 1e4 ? 'compact' : 'integer' }) + (unit ? ' ' + unit : '');
    const tText = (v) => ctx.fmt(v, { unit: false, digits: 1 }) + (tu ? ' ' + tu : '');
    const inRows = src.reduce((s, r) => s + r.rows, 0) || S[0].rows;
    const maxRows = Math.max(1, inRows, ...S.map((r) => r.rows), ...tgt.map((r) => r.rows));
    const small = W < 560 || H < 340;

    const f = ctx.fs(16), ft = ctx.fs(14), fv = ctx.fs(small ? 15 : 18);
    const mw = (s, size, cls) => (s ? ctx.measure(s, { size, cls }) : 0);
    const pad = ctx.clamp(f * 0.7, 8, 16);

    // 가로 구역: 원천 이름 | 모이는 줄기 | 단계 시간 줄 | 갈라지는 줄기 | 대상 이름
    const fan = ctx.clamp(W * 0.07, 24, 90);
    const textW = (arr) => Math.max(...arr.map((r) => Math.max(mw(r.label, f, 'viz-label'), mw(rowsText(r.rows), ft, 'viz-value')))) + f * 0.5;
    const srcTW = Math.min(W * 0.17, textW(src)), tgtTW = Math.min(W * 0.19, textW(tgt));
    const mx0 = srcTW + fan, mx1 = W - tgtTW - fan, MW = mx1 - mx0;
    const gx = ctx.clamp(W * 0.005, 3, 6);
    const minOf = (r, i) => (i === fi ? Math.min(MW * 0.6, f * 7) : Math.max(mw(r.label, f, 'viz-label'), mw(r.tag, ft, 'viz-tick'), mw(tText(r.min), fv, 'viz-value')) + pad * 2);
    let k = (MW - gx * (S.length - 1)) / total;
    for (let it = 0; it < 10; it++) {
      const sm = S.filter((r, i) => r.min * k < minOf(r, i)), big = S.filter((r, i) => r.min * k >= minOf(r, i));
      const sb = big.reduce((s, r) => s + r.min, 0);
      if (!sb) break;
      const k2 = (MW - gx * (S.length - 1) - sm.reduce((s, r) => s + minOf(r, S.indexOf(r)), 0)) / sb;
      if (!(k2 > 0) || Math.abs(k2 - k) < 1e-6) break;
      k = k2;
    }
    let x = mx0;
    S.forEach((r, i) => { r.w = Math.max(minOf(r, i), r.min * k); r.x = x; x += r.w + gx; });
    if (x - gx - mx1 > 0) {
      S.forEach((r, i) => { if (i !== fi) r.w = minOf(r, i); });
      const rest = MW - gx * (S.length - 1) - S.reduce((s2, r, i) => s2 + (i === fi ? 0 : r.w), 0);
      if (fi >= 0) S[fi].w = Math.max(f * 3, rest);
      const sum = S.reduce((s2, r) => s2 + r.w, 0) + gx * (S.length - 1);
      const sc = sum > MW ? (MW - gx * (S.length - 1)) / (sum - gx * (S.length - 1)) : 1;
      x = mx0; S.forEach((r) => { r.w *= sc; r.x = x; x += r.w + gx; });
    }

    // 세로: 위 시간 줄(강조 상자는 보통 상자의 1.35배), 그 아래 흐름 줄기
    const hF = ctx.clamp(H * (small ? 0.36 : 0.31), 64, 180), hN = hF * 0.72;
    const tMax = ctx.clamp(H * 0.075, 10, 40);
    const th = (v) => Math.max(2, (v / maxRows) * tMax);
    const yTop = hF + ctx.clamp(H * (small ? 0.12 : 0.13), fv * 1.8, 90);   // 흐름 줄기 윗선
    const xEnd = S[S.length - 1].x + S[S.length - 1].w;

    // 줄기: 윗선은 곧게, 줄 수가 줄면 그 단계 가운데서 줄어든 만큼 아래로 갈라져 나감
    const steps = [];   // {x, t}
    const peels = [];   // {x, t0, t1, stage}
    let cur = th(inRows);
    steps.push({ x: mx0, t: cur });
    S.forEach((r, i) => {
      const nt = th(r.rows);
      if (Math.abs(nt - cur) > 0.5) {
        const px = r.rows < (i ? S[i - 1].rows : inRows) ? r.x + r.w * 0.5 : r.x;
        if (nt < cur) peels.push({ x: px, t0: nt, t1: cur, i, drop: (i ? S[i - 1].rows : inRows) - r.rows });
        steps.push({ x: px, t: nt });
        cur = nt;
      }
    });
    let dTrunk = `M${mx0},${yTop} H${xEnd}`;
    for (let j = steps.length - 1; j >= 0; j -= 1) {
      const st = steps[j], xr = j === steps.length - 1 ? xEnd : steps[j + 1].x;
      dTrunk += ` L${xr},${yTop + st.t} L${st.x},${yTop + st.t}`;
    }
    dTrunk += ' Z';
    const gFlow = ctx.el('g');
    const trunk = ctx.el('path', { class: 'viz-pipe', d: dTrunk }, gFlow);
    trunk.style.stroke = 'none'; trunk.style.fill = 'var(--ink-ramp-3)';
    ctx.el('title', null, trunk).textContent = `${rowsText(inRows)} → ${rowsText(S[S.length - 1].rows)}`;

    // 걸러 낸 줄: 줄기 아래로 굽어 내려가 바닥 쪽에서 오른쪽으로
    const gPeel = ctx.el('g');
    const yPeelBase = H - (small ? 4 : H * 0.05);
    const taken = [];
    let depth = 0;
    peels.forEach((p) => {
      const yPeel = yPeelBase - depth;
      depth += (p.t1 - p.t0) + 4;
      const w = p.t1 - p.t0, ya = yTop + p.t0, R = ctx.clamp((yPeel - ya) * 0.5, 6, 60);
      const xr = Math.min(xEnd, p.x + R + w + Math.max(f * 3, (xEnd - p.x) * 0.35));
      const dd = `M${p.x},${ya} C${p.x + R * 0.9},${ya} ${p.x + w},${ya + R * 0.3} ${p.x + w},${ya + R}`
        + ` V${yPeel - R} Q${p.x + w},${yPeel} ${p.x + w + R},${yPeel} H${xr} V${yPeel - w}`
        + ` H${p.x + w + R}`;
      const inner = `Q${p.x},${yPeel - w} ${p.x},${yPeel - w - R} V${ya + w + 2} Q${p.x},${ya + w} ${p.x},${ya + w}`;
      const e = ctx.el('path', { class: 'viz-pipe', d: `${dd} ${inner} Z` }, gPeel);
      e.style.stroke = 'none'; e.style.fill = 'var(--ink-ramp-4)';
      ctx.el('title', null, e).textContent = `걸러 낸 줄 ${rowsText(p.drop)}`;
      const lx = xr + f * 0.5, ly = yPeel - w / 2;
      const lab = '걸러 낸 줄', val = rowsText(p.drop);
      const lw = Math.max(mw(lab, ft, 'viz-tick'), mw(val, ft, 'viz-value'));
      const hit = taken.some((b) => lx < b.x + b.w && lx + lw > b.x && ly - ft * 1.4 < b.y + b.h && ly + ft * 1.4 > b.y);
      if (hit || lx + Math.min(lw, mw(val, ft, 'viz-value')) > W) return;
      taken.push({ x: lx, y: ly - ft * 1.4, w: lw, h: ft * 2.8 });
      if (!small && lx + lw <= W) {
        ctx.text(gPeel, lab, { x: lx, y: ly - ft * 0.7, size: ft, cls: 'viz-tick', keep: false });
        ctx.text(gPeel, val, { x: lx, y: ly + ft * 0.65, size: ft, cls: 'viz-value', weight: 650, keep: false });
      } else ctx.text(gPeel, val, { x: lx, y: ly, size: ft, cls: 'viz-value', weight: 650, maxW: W - lx, keep: false });
    });

    // 줄 수: 줄기 윗선 위, 들어온 줄(왼쪽 끝)과 마지막에 나간 줄(오른쪽 끝). 둘이 겹치지 않게 반씩
    const gNum = ctx.el('g');
    const half = (xEnd - mx0) / 2 - fv * 0.6;
    const putRows = (v, xx, anchor) => ctx.text(gNum, rowsText(v), { x: xx, y: yTop - fv * 0.75, size: fv, cls: 'viz-value', weight: 650, anchor, maxW: half, keep: false });
    putRows(inRows, mx0 + 2, 'start');
    if (S[S.length - 1].rows !== inRows) putRows(S[S.length - 1].rows, xEnd - 2, 'end');
    const nodes = [];
    peels.forEach((p) => nodes.push(ctx.el('circle', { class: 'viz-node', cx: p.x, cy: yTop - 0.5, r: small ? 3.5 : 4.5 })));

    // 원천 → 추출 들머리로 모이는 줄기, 이름·줄 수는 왼쪽
    const gSrc = ctx.el('g');
    const n = src.length, sy0 = small ? hF * 0.5 : hF * 0.55, sy1 = H - (small ? 8 : H * 0.12), slot = (sy1 - sy0) / n;
    const T0 = th(inRows);
    const ts = src.map((r) => th(r.rows)), tsum = ts.reduce((s, t) => s + t, 0);
    const kIn = tsum > 0 ? T0 / tsum : 1;
    let ey = yTop;
    src.forEach((r, i) => {
      const t = ts[i] * kIn, sy = sy0 + slot * (i + 0.5);
      const xa = srcTW, xb = mx0, mx = (xa + xb) / 2;
      const p = ctx.el('path', { class: 'viz-pipe', d: `M${xa},${sy - t / 2} C${mx},${sy - t / 2} ${mx},${ey} ${xb + 0.5},${ey} L${xb + 0.5},${ey + t} C${mx},${ey + t} ${mx},${sy + t / 2} ${xa},${sy + t / 2} Z` }, gSrc);
      p.style.stroke = 'none'; p.style.fill = 'var(--ink-ramp-3)';
      const two = slot >= f * 2.4;
      ctx.text(gSrc, r.label, { x: 0, y: two ? sy - f * 0.55 : sy, size: f, cls: 'viz-label is-focus', weight: 600, maxW: srcTW - 6, keep: false });
      if (two) ctx.text(gSrc, rowsText(r.rows), { x: 0, y: sy + ft * 0.72, size: ft, cls: 'viz-value', weight: 650, maxW: srcTW - 6, keep: false });
      ey += t;
    });

    // 적재 끝 → 대상별로 갈라지는 줄기, 이름·줄 수는 오른쪽
    const gTgt = ctx.el('g');
    const m = tgt.length, ty0 = small ? hF * 0.5 : hF * 0.55, ty1 = Math.min(H - 8, yTop + (yTop - ty0) + tMax), slotT = (ty1 - ty0) / m;
    const TL = th(S[S.length - 1].rows);
    const tt = tgt.map((r) => th(r.rows)), ttsum = tt.reduce((s, t) => s + t, 0);
    const kOut = ttsum > TL ? TL / ttsum : 1;
    let oy = yTop;
    tgt.forEach((r, i) => {
      const t = Math.max(1.5, tt[i] * kOut), sy = ty0 + slotT * (i + 0.5);
      const xa = xEnd, xb = W - tgtTW, mx = (xa + xb) / 2;
      const p = ctx.el('path', { class: 'viz-pipe', d: `M${xa - 0.5},${oy} C${mx},${oy} ${mx},${sy - t / 2} ${xb},${sy - t / 2} L${xb},${sy + t / 2} C${mx},${sy + t / 2} ${mx},${oy + t} ${xa - 0.5},${oy + t} Z` }, gTgt);
      p.style.stroke = 'none'; p.style.fill = 'var(--ink-ramp-3)';
      const two = slotT >= f * 2.4, tx = xb + f * 0.45;
      ctx.text(gTgt, r.label, { x: tx, y: two ? sy - f * 0.55 : sy, size: f, cls: 'viz-label is-focus', weight: 600, maxW: W - tx, keep: false });
      if (two) ctx.text(gTgt, rowsText(r.rows), { x: tx, y: sy + ft * 0.72, size: ft, cls: 'viz-value', weight: 650, maxW: W - tx, keep: false });
      oy += t;
    });

    // 단계 상자: 흰 면 + 테, 이름 · 꼬리표 · 걸린 시간. 바닥선을 강조 상자와 맞춤
    const gSt = ctx.el('g');
    S.forEach((r, i) => {
      if (i === fi) return;
      const y0 = hF - hN;
      const b = ctx.el('rect', { class: 'viz-box', x: r.x + 0.5, y: y0 + 0.5, width: r.w - 1, height: hN - 1, rx: 10 }, gSt);
      ctx.el('title', null, b).textContent = `${r.label} ${tText(r.min)}`;
      const iw = r.w - pad * 2;
      ctx.text(gSt, r.label, { x: r.x + pad, y: y0 + pad + f * 0.6, size: f, cls: 'viz-label is-focus', weight: 650, maxW: iw, keep: false });
      if (r.tag && hN > pad * 2 + f * 1.3 + fv * 1.2 + ft * 1.3 && mw(r.tag, ft, 'viz-tick viz-mono') <= iw) ctx.text(gSt, r.tag, { x: r.x + pad, y: y0 + pad + f * 1.35 + ft * 0.6, size: ft, cls: 'viz-tick viz-mono', maxW: iw, keep: false });
      ctx.text(gSt, tText(r.min), { x: r.x + pad, y: hF - pad - fv * 0.45, size: fv, cls: 'viz-value', weight: 650, maxW: iw, keep: false });
    });

    // 강조 단계: 강조 면 + 걸린 시간 · 이름 · 몫
    let face = null, num = null;
    if (fi >= 0) {
      const r = S[fi];
      const box = { x: r.x, y: 0, w: r.w, h: hF };
      face = ctx.focusFill(ctx.svg, { ...box, r: 14 }, { dir: 'x' });
      const share = ctx.fmt(ctx.div(r.min * 100, total), { format: 'percent', digits: 0 });
      const sub = d.sub !== undefined ? str(d.sub) : (r.tag ? r.tag + ' · ' : '') + '전체 시간의 ' + share;
      const val = ctx.fmt(r.min, { unit: false, digits: 1 });
      const nbox = { ...box, w: Math.min(box.w, box.h * 2.4) };
      const base = { box: nbox, value: val, unit: tu ? ' ' + tu : '', on: face, out: 'none', kind: 'diagram' };
      const big = Math.max(ctx.fs(24), Math.min(hF * 0.42, 80));
      const wide = box.w > box.h * 2.6;
      for (const t of [...(wide ? [{ box, unit: tu, label: r.label, sub, align: 'side', shrink: false, min: big, labelMaxW: box.w * 0.42 }] : []), { label: r.label, sub, align: 'bl', shrink: false, min: big },
        { label: r.label, sub, align: 'bl', shrink: false, min: Math.min(big, ctx.fs(36)) },
        { label: r.label, align: 'bl', shrink: false }, { align: 'bl', min: ctx.fs(20) }]) {
        num = ctx.numberIn(ctx.svg, { ...base, ...t });
        if (num.g) break;
      }
      ctx.el('title', null, face).textContent = `${r.label} ${tText(r.min)} · 전체 시간의 ${share}`;
    }

    // 등장: 원천 줄기 → 흐름 줄기 → 단계 상자 → 강조 면 → 숫자 → 갈라짐
    const t1 = ctx.enter(gSrc, { kind: 'fade', dx: -8, delay: 40, duration: 360 });
    const t2 = ctx.enter(gFlow, { kind: 'grow', axis: 'x', delay: t1 * 0.6, duration: 600 });
    const t3 = ctx.enter(gSt, { kind: 'fade', delay: 80, duration: 360 });
    const t4 = face ? ctx.enter(face, { kind: 'grow', axis: 'x', delay: t3 * 0.6, duration: 520 }) : t3;
    ctx.enter(num && num.g, { kind: 'fade', dy: 8, delay: t4 - 160, duration: 360 });
    ctx.enter([gPeel, gTgt, gNum, ...nodes], { kind: 'fade', delay: Math.max(t2, t4) - 200, duration: 360 });
  }
});
