/* 범주 × 범주 칸: 가장 짙은 칸의 행과 열을 넓혀 그 칸을 큰 강조 면으로, 그 안에 건수와 분모. 나머지 칸은 짙기 단계와 칸 안 값. 킷 v1.1 */
VIZ.define({
  schema: { rows: { min: 1, max: 12, row: { label: 'text', values: 'list' } } },
  fields: { cols: 'list?' },
  draw(ctx, d) {
    const { W, H } = ctx;
    const fs = ctx.fs(16);
    const nc = Math.min(8, Math.max(1, ...d.rows.map((r) => r.values.length)));
    const cols = Array.from({ length: nc }, (_, j) => {
      const c = Array.isArray(d.cols) ? d.cols[j] : undefined;
      return typeof c === 'string' || typeof c === 'number' ? String(c) : `유형 ${j + 1}`;
    });
    const rows = d.rows.map((r) => ({
      label: r.label,
      v: cols.map((_, j) => { const x = Number(r.values[j]); return Number.isFinite(x) && r.values[j] !== null ? Math.max(0, x) : null; })
    }));
    const nr = rows.length;
    let fr = -1, fc = -1, max = 0, total = 0;
    rows.forEach((r, i) => r.v.forEach((x, j) => { if (x === null) return; total += x; if (x > max) { max = x; fr = i; fc = j; } }));
    if (!(max > 0)) return ctx.empty('칸 값이 모두 0');
    const glow = ctx.theme === 'glow';
    const rad = parseFloat(ctx.css('--mark-radius')) || 0;

    // 머리(열 이름)와 왼쪽 여백(행 이름)
    const ls = fs, lsF = ctx.fs(fs * 1.12);
    const head = lsF * 2.2;
    const gw = ctx.clamp(Math.max(...rows.map((r, i) => ctx.measure(r.label, { size: i === fr ? lsF : ls, cls: 'viz-label is-focus' }))) + fs * 1.2, fs * 3, W * 0.2);
    const gap = ctx.clamp(Math.min(W, H) * 0.008, 2, 5);
    const GW = W - gw, GH = H - head;
    // 강조 행·열은 넓게(판 높이 약 50%), 나머지는 나눠 씀
    const fcw = nc > 1 ? ctx.clamp(GW * 0.36, GW / nc, GW * 0.5) : GW;
    const frh = nr > 1 ? ctx.clamp(GH * 0.5, GH / nr, GH * 0.6) : GH;
    const ow = nc > 1 ? (GW - fcw) / (nc - 1) : 0, oh = nr > 1 ? (GH - frh) / (nr - 1) : 0;
    const xs = [], ws = [], ys = [], hs = [];
    let x = gw, y = head;
    cols.forEach((_, j) => { xs.push(x); ws.push(j === fc ? fcw : ow); x += ws[j]; });
    rows.forEach((_, i) => { ys.push(y); hs.push(i === fr ? frh : oh); y += hs[i]; });

    const cells = [], vals = [], heads = [];
    let face = null, res = null;
    rows.forEach((r, i) => r.v.forEach((v, j) => {
      const b = { x: xs[j] + gap / 2, y: ys[i] + gap / 2, w: ws[j] - gap, h: hs[i] - gap };
      if (b.w <= 0 || b.h <= 0) return;
      if (i === fr && j === fc) {
        face = ctx.focusFill(ctx.svg, { ...b, r: rad * 1.5 }, { dir: 'y' });
        const base = { box: b, value: v, digits: 0, unit: d.unit || '', on: face, out: 'none' };
        res = ctx.numberIn(ctx.svg, { ...base, label: cols[j], sub: `${r.label} · 전체 ${ctx.fmt(total, { digits: 0 })} 가운데 ${Math.round(ctx.div(v * 100, total))}%` });
        if (!res.g) res = ctx.numberIn(ctx.svg, { ...base, label: cols[j] });
        if (!res.g) res = ctx.numberIn(ctx.svg, { ...base, min: ctx.fs(20) });
        return;
      }
      const q = v === null ? 0 : Math.sqrt(v / max);
      const k = ctx.clamp(4 - Math.floor(q * 5), 0, 4);
      const g = ctx.el('g');
      ctx.el('rect', { class: glow ? 'viz-mark s5' : ctx.step(k), x: b.x, y: b.y, width: b.w, height: b.h, rx: rad }, g);
      if (glow && q > 0) ctx.el('rect', { class: 'viz-dot-on', x: b.x, y: b.y, width: b.w, height: b.h, rx: rad, opacity: (0.06 + 0.5 * q).toFixed(3) }, g);
      cells.push(g);
      if (v === null) return;
      const big = i === fr || j === fc;
      const s = ctx.fs(big ? fs * 1.35 : fs * 1.1), t = ctx.fmt(v, { unit: false, digits: 0 });
      if (ctx.measure(t, { size: s, cls: 'viz-in-value' }) > b.w - 8 || b.h < s * 1.2) return;
      vals.push(ctx.text(ctx.svg, t, { x: b.x + b.w / 2, y: b.y + b.h / 2, size: s, cls: 'viz-in-value on-s' + (glow ? 1 : k + 1), anchor: 'middle', keep: false }));
    }));

    // 열 이름: 칸 폭 안에서 가운데, 강조 열은 진하게
    cols.forEach((c, j) => {
      const f = j === fc, s = f ? lsF : ls;
      if (ws[j] - gap < s * 1.5) return;
      heads.push(ctx.text(ctx.svg, c, { x: xs[j] + ws[j] / 2, y: head * 0.45, size: s, cls: f ? 'viz-label is-focus' : 'viz-label', anchor: 'middle', maxW: ws[j] - gap - 4 }));
    });
    rows.forEach((r, i) => {
      const f = i === fr, s = f ? lsF : ls;
      if (hs[i] < s * 1.1) return;
      heads.push(ctx.text(ctx.svg, r.label, { x: gw - fs * 0.7, y: ys[i] + hs[i] / 2, size: s, cls: f ? 'viz-label is-focus' : 'viz-label', anchor: 'end', maxW: gw - fs * 0.9 }));
    });

    const t1 = ctx.enter(face, { kind: 'fade', delay: 100, duration: 600 });
    const t2 = ctx.enter(res && res.g, { kind: 'fade', delay: t1, duration: 420, dy: 8 });
    const t3 = ctx.enter(cells, { kind: 'fade', delay: Math.max(0, t1 - 300), stagger: Math.min(18, 600 / Math.max(1, cells.length)), duration: 360 });
    ctx.enter([...vals, ...heads], { kind: 'fade', delay: Math.max(t2, t3) - 200, duration: 420 });
  }
});
