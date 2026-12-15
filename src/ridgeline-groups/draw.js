/* 겹친 산 모양 분포(릿지라인): 그룹마다 같은 가로 눈금 위에 분포 산을 한 줄씩 겹쳐 쌓음. 산 높이는 줄마다 가장 많은 구간을 같은 높이로 맞춤.
   봉우리가 옮겨 간 줄(focus)만 칸을 크게 잡아 강조 면으로 칠하고, 그 봉우리 아래 안쪽에 봉우리 값을 넣음.
   비교 줄(compare, 없으면 바로 앞 줄)의 산을 강조 줄 높이로 점선만 겹쳐 어디서 옮겨 왔는지 보임. 킷 v1.2 */
VIZ.define({
  schema: { rows: { min: 2, max: 12, row: { label: 'text', values: 'list' } } },
  fields: { binFrom: 'num?', binStep: 'num?', compare: 'text?', peakLabel: 'text?' },
  draw(ctx, d) {
    const { W, H } = ctx;
    const fs = ctx.fs(16), ns = ctx.fs(20);
    const unit = d.unit === undefined ? '' : d.unit;
    const step = d.binStep > 0 ? d.binStep : 1;
    const from = typeof d.binFrom === 'number' ? d.binFrom : 0;
    const clean = (v) => (typeof v === 'number' && isFinite(v) && v > 0 ? v : 0);
    const nb = Math.max(0, ...d.rows.map((r) => r.values.length));
    const rows = d.rows.map((r) => {
      const v = Array.from({ length: nb }, (_, k) => clean(r.values[k]));
      const mx = Math.max(0, ...v);
      let pk = 0;
      v.forEach((a, k) => { if (a > v[pk]) pk = k; });
      return { label: r.label, v, mx, pk };
    });
    const n = rows.length;
    if (nb < 2) { ctx.empty('구간이 2개보다 적음'); return; }
    if (!rows.some((r) => r.mx > 0)) { ctx.empty('값이 모두 0'); return; }
    const mid = (k) => from + step * (k + 0.5);
    const val = (v) => ctx.fmt(v, { unit, digits: 1 });

    // 강조 줄: focus(없으면 봉우리가 앞 줄과 가장 멀리 떨어진 줄), 비교 줄: compare(없으면 바로 앞 줄)
    rows.forEach((r, i) => { r.shift = i > 0 && r.mx > 0 && rows[i - 1].mx > 0 ? Math.abs(mid(r.pk) - mid(rows[i - 1].pk)) : 0; });
    let fi = ctx.focus(rows, undefined, { by: 'shift', fallback: 'max' });
    if (fi < 0 || rows[fi].mx <= 0) fi = rows.findIndex((r) => r.mx > 0);
    let ci = -1;
    if (d.compare !== undefined) ci = rows.findIndex((r) => r.label === d.compare);
    if (ci < 0 || ci === fi) ci = fi > 0 ? fi - 1 : (n > 1 ? 1 : -1);
    if (ci >= 0 && rows[ci].mx <= 0) ci = -1;

    // 판 나눔: 왼쪽 이름 열, 아래 눈금 줄. 강조 줄은 칸을 크게, 나머지 줄은 고르게 겹쳐 쌓음
    const nameMax = Math.max(...rows.map((r, i) => ctx.measure(r.label, { size: i === fi ? ns : fs, cls: 'viz-label' })));
    const nameW = Math.min(nameMax + fs * 1.1, W * 0.2);
    const x0 = nameW, x1 = W - fs * 0.4;
    const lo = from, hi = from + step * nb;
    const x = ctx.linear([lo, hi], [x0, x1]);
    const tickH = fs * 2.1, topY = fs * 0.4, baseY = H - tickH;
    const plotH = baseY - topY;
    const slotF = plotH * 0.44;
    const s = Math.max(1, (plotH - slotF) / Math.max(0.6, n - 0.4));
    const over = 0.6 * s;
    const base = [];
    let acc = topY + over;
    rows.forEach((r, i) => { acc += i === fi ? slotF : s; base.push(acc); });
    const amp = (i) => (i === fi ? slotF + over * 0.4 : s + over);

    // 부드러운 곡선: 구간 가운데 점을 단조 3차 보간(봉우리를 넘어서지 않음), 양 끝은 0으로 내려앉음
    const curve = (r, A, b) => {
      const px = [x(lo)].concat(r.v.map((_, k) => x(mid(k))), [x(hi)]);
      const py = [0].concat(r.v.map((a) => ctx.div(a, r.mx)), [0]);
      const m = px.length, dk = [], sl = [];
      for (let k = 0; k < m - 1; k++) dk.push(ctx.div(py[k + 1] - py[k], px[k + 1] - px[k]));
      for (let k = 0; k < m; k++) {
        if (k === 0) sl.push(dk[0]); else if (k === m - 1) sl.push(dk[m - 2]);
        else sl.push(dk[k - 1] * dk[k] <= 0 ? 0 : (dk[k - 1] + dk[k]) / 2);
      }
      for (let k = 0; k < m - 1; k++) {
        if (dk[k] === 0) { sl[k] = 0; sl[k + 1] = 0; continue; }
        const a = sl[k] / dk[k], c = sl[k + 1] / dk[k], q = a * a + c * c;
        if (q > 9) { const t = 3 / Math.sqrt(q); sl[k] = t * a * dk[k]; sl[k + 1] = t * c * dk[k]; }
      }
      const pts = [];
      for (let k = 0; k < m - 1; k++) {
        const w = px[k + 1] - px[k], cnt = Math.max(1, Math.ceil(w / 5));
        for (let j = 0; j < cnt; j++) {
          const t = j / cnt, t2 = t * t, t3 = t2 * t;
          const yv = (2 * t3 - 3 * t2 + 1) * py[k] + (t3 - 2 * t2 + t) * w * sl[k] + (-2 * t3 + 3 * t2) * py[k + 1] + (t3 - t2) * w * sl[k + 1];
          pts.push([px[k] + w * t, ctx.clamp(yv, 0, 1) * A]);
        }
      }
      pts.push([px[m - 1], 0]);
      const edge = pts.map((p, j) => `${j ? 'L' : 'M'}${p[0].toFixed(1)} ${(b - p[1]).toFixed(1)}`).join('');
      return { pts, top: edge, area: `${edge}L${x1} ${b}L${x0} ${b}Z` };
    };

    const marks = [], late = [];
    const back = ctx.el('g', { class: 'viz-ridges' });  // 뒤쪽 산 전부를 한 묶음으로(등장 한 번)
    let ghost = null, face = null, num = null, faceCurve = null, gc = null;
    const order = rows.map((_, i) => i).filter((i) => i !== fi);
    order.forEach((i, rank) => {
      const r = rows[i];
      if (r.mx <= 0) { ctx.el('path', { class: 'viz-line', d: `M${x0} ${base[i]}H${x1}` }, back); return; }
      const c = curve(r, amp(i), base[i]);
      const g = ctx.el('g', null, back);
      ctx.el('path', { class: ctx.step(Math.min(4, 1 + (order.length - 1 - rank) % 4)), d: c.area }, g);
      const ln = ctx.el('path', { class: 'viz-line', d: c.top }, g);
      ln.style.strokeWidth = '1.5px';
    });

    // 비교 줄의 산을 강조 줄 높이로 점선만(어디서 옮겨 왔는지)
    const bf = base[fi], Af = amp(fi);
    if (ci >= 0) {
      gc = curve(rows[ci], Af, bf);
      ghost = ctx.el('path', { class: 'viz-outline is-plan', d: gc.top });
      ghost.style.strokeWidth = '2px';
    }
    faceCurve = curve(rows[fi], Af, bf);
    face = ctx.focusFill(ctx.svg, { d: faceCurve.area }, { dir: 'y' });

    // 봉우리 아래 안쪽 사각형 후보: 높이 L에서 봉우리 양옆으로 곡선이 L 이상인 구간
    const pts = faceCurve.pts;
    let pi = 0;
    pts.forEach((p, j) => { if (p[1] > pts[pi][1]) pi = j; });
    const boxAt = (L) => {
      let a = pi, b = pi;
      while (a > 0 && pts[a - 1][1] >= L) a -= 1;
      while (b < pts.length - 1 && pts[b + 1][1] >= L) b += 1;
      const xa = pts[a][0] + 2, xb = pts[b][0] - 2;
      return { x: xa, y: bf - L, w: Math.max(0, xb - xa), h: L };
    };
    const rf = rows[fi];
    const peakX = mid(rf.pk);
    const label = d.peakLabel === undefined ? '봉우리' : d.peakLabel;
    const sub = ci >= 0 ? `${rows[ci].label} ${val(mid(rows[ci].pk))}` : undefined;
    // 단계별(이름+딸린 글, 이름만, 숫자만) 가장 큰 숫자를 구한 뒤, 글이 붙은 단계가 숫자를 크게 줄이지 않으면 그쪽을 씀
    const tiers = [{ label, sub }, { label }, {}].map((extra) => {
      let top3 = null;
      [0.88, 0.72, 0.56, 0.42, 0.28].forEach((q) => {
        const box = boxAt(Af * q);
        if (box.w < fs * 2) return;
        const res = ctx.numberIn(ctx.svg, { box, value: peakX, digits: 1, unit, on: face, out: 'none', align: 'bl', shrink: false, label: extra.label || undefined, sub: extra.sub || undefined });
        if (!res.g) return;
        if (!top3 || res.size > top3.size) { if (top3) top3.g.remove(); top3 = res; } else res.g.remove();
      });
      return top3;
    });
    const maxSize = Math.max(0, ...tiers.filter(Boolean).map((t) => t.size));
    const pickAt = [0.86, 0.9, 0].findIndex((k, j) => tiers[j] && tiers[j].size >= maxSize * k);
    tiers.forEach((t, j) => { if (t && j !== pickAt) t.g.remove(); });
    if (pickAt >= 0) num = tiers[pickAt];

    // 비교 산 이름: 점선 봉우리 바깥 어깨(강조 면과 숫자를 피해 오른쪽이나 왼쪽)
    if (ghost && ci >= 0) {
      const gx = x(mid(rows[ci].pk)), fx = x(peakX);
      const right = gx >= fx;
      const gp = gc.pts;
      const yl = bf - Af * 0.55;
      let sx = right ? x1 : x0;
      if (right) { for (let j = gp.length - 1; j >= 0; j--) if (gp[j][1] >= Af * 0.55) { sx = gp[j][0]; break; } }
      else { for (let j = 0; j < gp.length; j++) if (gp[j][1] >= Af * 0.55) { sx = gp[j][0]; break; } }
      const fcx = (() => { let e = right ? x0 : x1; const fp = pts; if (right) { for (let j = fp.length - 1; j >= 0; j--) if (fp[j][1] >= Af * 0.55) { e = fp[j][0]; break; } } else { for (let j = 0; j < fp.length; j++) if (fp[j][1] >= Af * 0.55) { e = fp[j][0]; break; } } return e; })();
      const lx = right ? Math.max(sx, fcx) + fs * 0.6 : Math.min(sx, fcx) - fs * 0.6;
      const room = right ? x1 - lx : lx - x0;
      const gl = `${rows[ci].label} 분포`;
      if (room >= ctx.measure(gl, { size: fs, cls: 'viz-label' })) late.push(ctx.text(ctx.svg, gl, { x: lx, y: yl, size: fs, cls: 'viz-label', anchor: right ? 'start' : 'end', keep: false }));
    }

    // 이름 열: 줄 바닥선 조금 위. 줄 간격이 좁으면 강조 줄 둘레와 띄엄띄엄만
    const gapNeed = fs * 1.25;
    const every = Math.max(1, Math.ceil(gapNeed / s));
    const lyOf = (i) => base[i] - (i === fi ? ns * 0.7 : Math.min(fs * 0.6, s * 0.45));
    rows.forEach((r, i) => {
      const focus = i === fi;
      if (!focus) {
        if (i % every !== (n - 1) % every && i !== 0) return;
        if (Math.abs(lyOf(i) - lyOf(fi)) < (fs + ns) * 0.62) return;
      }
      late.push(ctx.text(ctx.svg, r.label, { x: 0, y: lyOf(i), size: focus ? ns : fs, cls: focus ? 'viz-label is-focus' : 'viz-label', maxW: nameW - fs * 0.5, keep: false }));
    });
    const more = ctx.moreText();
    if (more && every === 1) late.push(ctx.text(ctx.svg, more, { x: 0, y: topY + fs * 0.6, size: fs, cls: 'viz-tick', maxW: nameW - fs * 0.5, keep: false }));

    // 가로 눈금
    // 구간 폭이 정수면 눈금도 정수만(2.5일 같은 눈금 안 씀)
    let cnt = Math.max(2, Math.floor((x1 - x0) / (fs * 5)));
    let tk = ctx.ticks(lo, hi, cnt);
    while (Number.isInteger(step) && cnt > 2 && tk.values.some((v) => Math.abs(v - Math.round(v)) > 1e-9)) { cnt -= 1; tk = ctx.ticks(lo, hi, cnt); }
    let lastR = -1e9;
    tk.values.forEach((v) => {
      if (v < lo - 1e-9 || v > hi + 1e-9) return;
      let t = val(v);
      if (ctx.measure(t, { size: fs, cls: 'viz-tick' }) > (x1 - x0) / 4) t = ctx.fmt(v, { unit: false, digits: 1 });
      const tw = ctx.measure(t, { size: fs, cls: 'viz-tick' });
      if (tw > x1 - x0) return;
      const left = ctx.clamp(x(v) - tw / 2, x0, x1 - tw);
      if (left < lastR + fs * 0.8) return;
      lastR = left + tw;
      late.push(ctx.text(ctx.svg, t, { x: left, y: baseY + tickH * 0.5, size: fs, cls: 'viz-tick', keep: false }));
    });

    // 등장: 뒤쪽 산부터 → 비교 점선 → 강조 산 → 숫자 → 글자
    marks.push(back);
    const grown = ctx.enter(marks, { kind: 'fade', delay: 60, dy: 12, duration: 450 });
    ctx.enter(ghost, { kind: 'fade', delay: grown - 150, duration: 400 });
    const fg = ctx.enter(face, { kind: 'grow', axis: 'y', delay: grown - 50, duration: 520 });
    ctx.enter(num && num.g, { kind: 'fade', delay: fg - 200, dy: 10, duration: 380 });
    ctx.enter(late, { kind: 'fade', delay: grown - 200, duration: 350 });
  }
});
