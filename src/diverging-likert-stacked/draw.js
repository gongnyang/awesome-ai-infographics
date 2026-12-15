/* 순서 있는 응답 발산 누적: 문항마다 응답 칸을 이어 붙이고 보통(가운데 칸)의 한가운데를 기준선에 맞춰 부정은 왼쪽, 긍정은 오른쪽으로 뻗게 함.
   부정 쪽으로 가장 길게 나간 문항 한 줄만 두껍게 키워 부정 칸 전체를 강조 면으로 칠하고, 왼쪽 끝 안에 부정 합 몫, 오른쪽 끝 안에 긍정 합.
   나머지 문항은 명도 단계(부정 진함, 보통 옅음, 긍정 중간)로 칠하고 양 끝 안에 부정 합·긍정 합. 킷 v1.2 */
VIZ.define({
  schema: { rows: { min: 1, max: 8, row: { label: 'text', values: 'list' } } },
  fields: { scale: 'list?', order: 'text?', sub: 'text?' },
  draw(ctx, d) {
    const { W, H } = ctx;
    const fs = ctx.fs(16), vfs = ctx.fs(17);
    const rad = parseFloat(ctx.css('--mark-radius')) || 0;
    const width = Math.max(0, ...d.rows.map((r) => r.values.length));
    const scale = Array.isArray(d.scale) && d.scale.length >= 2 ? d.scale.map((s) => String(s)) : null;
    const K = ctx.clamp(scale ? scale.length : width, 2, 9);
    const nNeg = Math.floor(K / 2), hasNeu = K % 2 === 1, posFrom = nNeg + (hasNeu ? 1 : 0);
    const name = (j) => (scale && scale[j] !== undefined ? scale[j] : `${j + 1}단`);

    // 행마다 몫(%)으로 바꿈. 합이 0인 행은 뺌
    let rows = d.rows.map((r, i) => {
      const v = [];
      for (let j = 0; j < K; j++) { const x = Number(r.values[j]); v.push(isFinite(x) && x > 0 ? x : 0); }
      const tot = v.reduce((s, x) => s + x, 0);
      const sh = v.map((x) => ctx.div(x * 100, tot));
      const neg = sh.slice(0, nNeg).reduce((s, x) => s + x, 0);
      const neu = hasNeu ? sh[nNeg] : 0;
      const pos = sh.slice(posFrom).reduce((s, x) => s + x, 0);
      return { label: r.label, sh, neg, neu, pos, value: neg, tot, i };
    }).filter((r) => r.tot > 0);
    if (!rows.length) return ctx.empty('응답 합계가 모두 0');
    if (d.order !== 'data') rows = rows.slice().sort((a, b) => b.neg - a.neg || a.i - b.i);
    const n = rows.length;
    const fi = ctx.focus(rows, undefined, { fallback: 'max' });
    const pct = (v) => ctx.fmt(v, { unit: '%', digits: 0 });

    // 가로 축척: 이름 칸 + 부정 길이가 왼쪽에, 긍정 길이가 오른쪽에 함께 들어가는 가장 큰 k
    const gap = fs * 0.7;
    const labMax = W * 0.3;
    const labW = rows.map((r, i) => (i === fi ? 0 : Math.min(labMax, ctx.measure(r.label, { size: fs, cls: 'viz-label' }))));
    const L = rows.map((r) => r.neg + r.neu / 2), R = rows.map((r) => r.pos + r.neu / 2);
    const Rmax = Math.max(1, ...R);
    let k = Infinity;
    rows.forEach((r, i) => {
      const lead = i === fi ? 0 : labW[i] + gap;
      k = Math.min(k, (W - lead) / Math.max(1, L[i] + Rmax));
    });
    k = Math.max(0.5, k);
    const x0 = Math.max(...rows.map((r, i) => (i === fi ? 0 : labW[i] + gap) + L[i] * k));

    // 세로: 강조 줄은 판 높이 40% 안팎, 나머지는 남은 높이를 나눔
    const g = ctx.clamp(H * 0.018, 3, 9);
    const sep = g * 1.8;
    const sepN = fi < 0 ? 0 : (fi > 0 ? 1 : 0) + (fi < n - 1 ? 1 : 0);
    const rest = fi < 0 ? n : n - 1;
    const rowMin = fs * 1.35;
    let fh = fi < 0 ? 0 : n === 1 ? H : ctx.clamp(H * 0.42, fs * 3.4, H * 0.56);
    const gN = n - 1 - sepN;
    if (fi >= 0 && rest) fh = Math.max(fs * 3.4, Math.min(fh, H - rest * rowMin - gN * g - sepN * sep));
    const rh = rest ? Math.min(fs * 3.3, (H - fh - g * gN - sep * sepN) / rest) : 0;
    const used = fh + rh * rest + g * gN + sep * sepN;
    let y = Math.max(0, (H - used) / 2);

    const stepOf = (j) => (j < nNeg ? Math.min(j, 2) : hasNeu && j === nNeg ? 4 : Math.max(1, 3 - (j - posFrom)));
    const ref = ctx.el('line', { class: 'viz-ref', x1: x0, x2: x0, y1: y, y2: y + used });
    const marks = [], late = [], focusBits = [];
    const segGap = 2;
    // 같은 쪽 칸끼리는 붙이고 부정|보통|긍정 경계에만 틈
    const side = (j) => (j < nNeg ? 0 : hasNeu && j === nNeg ? 1 : 2);
    const seg = (j, x, w, yy, hh) => {
      const l = j > 0 && side(j - 1) !== side(j) ? segGap / 2 : 0, rr = j < K - 1 && side(j + 1) !== side(j) ? segGap / 2 : 0;
      return ctx.el('rect', { class: ctx.step(stepOf(j)), x: x + l, y: yy, width: Math.max(0, w - l - rr), height: Math.max(0, hh) });
    };

    rows.forEach((r, i) => {
      const xs = x0 - L[i] * k;
      if (i === fi) {
        if (i > 0) y += sep;
        const fw = r.neg * k;
        // 보통·긍정 칸(두꺼운 줄)
        let x = xs + fw;
        for (let j = nNeg; j < K; j++) {
          const w = r.sh[j] * k;
          if (w > 0) marks.push(seg(j, x, w, y, fh));
          x += w;
        }
        // 부정 칸 전체 = 강조 면
        const face = ctx.focusFill(ctx.svg, { x: xs, y, w: Math.max(0, fw - segGap / 2), h: fh, r: rad * 2 }, { dir: 'x' });
        focusBits.push(face);
        const parts = d.sub !== undefined ? d.sub : r.sh.slice(0, nNeg).map((s, j) => `${name(j)} ${pct(s)}`).join(' · ');
        const ratio = parseFloat(ctx.css('--num-unit-ratio')) || 0.4;
        const nCap = Math.max(1, fh * 0.78), nMin = Math.max(ctx.fs(34), Math.ceil(11.5 / (ctx.scale * ratio)));
        const box = { x: xs, y, w: fw, h: fh };
        const res = ctx.numberIn(ctx.svg, { box, value: r.neg, digits: 0, unit: '%', label: r.label, sub: parts, on: face, align: 'bl', out: 'none', max: nCap, min: nMin });
        if (res.g) focusBits.push(res.g);
        if (!res.g || res.dropped.includes('label')) {
          // 면이 좁아 이름이 빠지면 오른쪽 끝 밖에 이름
          const xr = x0 + R[i] * k + gap * 0.6;
          const t = ctx.text(ctx.svg, res.g ? r.label : `${r.label} ${pct(r.neg)}`, { x: xr, y: y + fh / 2, size: fs, cls: 'viz-label is-focus', maxW: Math.max(0, W - xr), keep: false });
          if (W - xr < fs * 2.5) t.remove(); else late.push(t);
        }
        // 보통 칸 안: 이름과 몫
        const ts = ctx.fs(16), tv = ctx.fs(20);
        if (hasNeu) {
          const nx = xs + fw, nw = r.neu * k;
          const a = name(nNeg), b = pct(r.neu);
          const need = Math.max(ctx.measure(a, { size: ts, cls: 'viz-in-label' }), ctx.measure(b, { size: tv, cls: 'viz-in-value' })) + 16;
          if (nw >= need && fh >= ts * 1.3 + tv * 1.3 + 16) {
            const cx = nx + nw / 2, cy = y + fh / 2;
            late.push(ctx.text(ctx.svg, b, { x: cx, y: cy - ts * 0.55, size: tv, cls: 'viz-in-value on-s5', anchor: 'middle', keep: false }));
            late.push(ctx.text(ctx.svg, a, { x: cx, y: cy + tv * 0.6, size: ts, cls: 'viz-in-label on-s5', anchor: 'middle', keep: false }));
          }
        }
        // 긍정 칸 오른쪽 끝 안: 긍정 합과 이름
        const px = x0 + (r.neu / 2) * k, pw = r.pos * k;
        const pName = K - posFrom > 1 ? `${name(posFrom)} 이상` : name(posFrom);
        const pv = pct(r.pos), pad = 14;
        const vw = ctx.measure(pv, { size: ctx.fs(26), cls: 'viz-in-value' }), nw2 = ctx.measure(pName, { size: ts, cls: 'viz-in-label' });
        const on = 'on-s' + (stepOf(K - 1) + 1);
        if (pw >= vw + pad * 2) {
          const xr = px + pw - pad, cy = y + fh / 2;
          const withName = pw >= nw2 + pad * 2 && fh >= ts * 1.3 + ctx.fs(26) * 1.2 + pad;
          late.push(ctx.text(ctx.svg, pv, { x: xr, y: withName ? cy + ts * 0.7 : cy, size: ctx.fs(26), cls: 'viz-in-value ' + on, anchor: 'end', keep: false }));
          if (withName) late.push(ctx.text(ctx.svg, pName, { x: xr, y: cy - ctx.fs(26) * 0.55, size: ts, cls: 'viz-in-label ' + on, anchor: 'end', keep: false }));
        }
        y += fh + (i < n - 1 ? sep : 0);
        return;
      }
      // 보통 문항: 얇은 줄
      let x = xs;
      for (let j = 0; j < K; j++) {
        const w = r.sh[j] * k;
        if (w > 0) marks.push(seg(j, x, w, y, rh));
        x += w;
      }
      const cy = y + rh / 2;
      const lt = ctx.text(ctx.svg, r.label, { x: 0, y: cy, size: fs, cls: 'viz-label', maxW: Math.max(0, xs - gap), keep: false });
      if (xs - gap < fs * 1.5) lt.remove(); else late.push(lt);
      if (rh >= vfs * 1.15) {
        const pad = ctx.clamp(rh * 0.3, 6, 12);
        const nv = pct(r.neg), pv = pct(r.pos);
        const nwid = ctx.measure(nv, { size: vfs, cls: 'viz-in-value' }), pwid = ctx.measure(pv, { size: vfs, cls: 'viz-in-value' });
        if (r.neg * k >= nwid + pad * 2) late.push(ctx.text(ctx.svg, nv, { x: xs + pad, y: cy, size: vfs, cls: 'viz-in-value on-s1', keep: false }));
        if (r.pos * k >= pwid + pad * 2) late.push(ctx.text(ctx.svg, pv, { x: x0 + (r.neu / 2 + r.pos) * k - pad, y: cy, size: vfs, cls: 'viz-in-value on-s3', anchor: 'end', keep: false }));
      }
      y += rh + (i + 1 === fi ? 0 : g);
    });

    const t1 = ctx.enter(focusBits.slice(0, 1), { kind: 'grow', origin: 'center', delay: 150, duration: 650 });
    ctx.enter(focusBits.slice(1), { kind: 'fade', delay: t1, duration: 450 });
    ctx.enter(marks, { kind: 'grow', origin: 'center', delay: 200, stagger: Math.min(30, 600 / Math.max(1, marks.length)), duration: 500 });
    ctx.enter([ref, ...late], { kind: 'fade', delay: t1 + 150, duration: 420 });
  }
});
