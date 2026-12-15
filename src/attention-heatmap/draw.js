/* 어텐션 히트맵(정밀 표식). 낱말 × 낱말 칸을 남색 잉크(--ink-ramp-1) 농도로 칠함(값이 클수록 짙음).
   강조 줄은 2배 높게, 강조 열은 1.6배 넓게만 펼쳐 격자 정렬을 지키고, 강조 칸 자체를 강조색으로 칠해 그 안에 가중치.
   강조 줄은 옅은 띠(viz-row is-focus)로 묶고 다른 칸에는 값을 칸 안에 적음. 강조 칸 이름(읽는 낱말 → 보는 낱말)은
   칸 안에 안 들어가면 같은 줄 띠의 빈 칸(앞 낱말만 보는 모델의 오른쪽 위)에. 왼쪽 줄 머리에 「읽는 낱말」. 킷 v1.4 */
VIZ.define({
  schema: { rows: { min: 1, max: 12, row: { label: 'text', values: 'list' } } },
  fields: { focusCol: 'text|num?', cornerText: 'text?', weightLabel: 'text?' },
  draw(ctx, d) {
    const { W, H } = ctx;
    const n = d.rows.length;
    const toks = d.rows.map((r) => r.label);
    const M = d.rows.map((r) => toks.map((_, j) => {
      const v = Array.isArray(r.values) ? r.values[j] : undefined;
      const x = v === null || v === undefined || v === '' ? NaN : Number(v);
      return Number.isFinite(x) ? Math.max(0, x) : null;
    }));
    let gmax = 0;
    M.forEach((row) => row.forEach((v) => { if (v !== null && v > gmax) gmax = v; }));
    if (!(gmax > 0)) { ctx.empty('가중치가 모두 0'); return; }

    let fr = -1, fc = -1;
    if (d.focus !== undefined && d.focus !== null && d.focus !== '') fr = ctx.focus(d.rows, undefined, { name: 'label', fallback: 'none' });
    const argmax = (i) => { let b = -1; M[i].forEach((v, j) => { if (v !== null && v > 0 && (b < 0 || v > M[i][b])) b = j; }); return b; };
    if (fr >= 0) {
      const want = d.focusCol;
      const fcAsk = want === undefined || want === null || want === '' ? -1 : typeof want === 'number' ? want : toks.indexOf(String(want));
      fc = fcAsk >= 0 && fcAsk < n && M[fr][fcAsk] !== null ? fcAsk : argmax(fr);
      if (fc < 0) fr = -1;
    }
    if (fr < 0) {
      let best = -1;
      M.forEach((row, i) => row.forEach((v, j) => { if (i !== j && v !== null && v > best) { best = v; fr = i; fc = j; } }));
      if (!(best > 0)) { fr = 0; fc = argmax(0); }
    }
    const fv = M[fr][fc];

    const fs = ctx.fs(15), fsS = ctx.fs(14);
    const unit = d.unit === undefined ? '%' : d.unit;
    const lsF = ctx.fs(fs * 1.08);
    const gw = ctx.clamp(Math.max(...toks.map((t, i) => ctx.measure(t, { size: i === fr ? lsF : fs, cls: 'viz-label is-focus' }))) + fs * 1.1, fs * 3, W * 0.22);
    const head = lsF * 2;
    const GW = W - gw, GH = H - head;
    const kw = n > 1 ? 1.6 : 1, kh = n > 1 ? 2 : 1;
    const ow = GW / (n - 1 + kw), oh = GH / (n - 1 + kh);
    const xs = [], ws = [], ys = [], hs = [];
    let x = gw, y = head;
    toks.forEach((_, j) => { xs.push(x); ws.push(j === fc ? ow * kw : ow); x += ws[j]; });
    toks.forEach((_, i) => { ys.push(y); hs.push(i === fr ? oh * kh : oh); y += hs[i]; });
    const gap = ctx.clamp(Math.min(ow, oh) * 0.08, 2, 5);
    const rad = ctx.clamp(Math.min(ow, oh) * 0.1, 3, 6);

    const cells = [], vals = [], heads = [];
    const band = ctx.el('rect', { class: 'viz-row is-focus', x: gw - fs * 0.2, y: ys[fr] + gap * 0.25, width: W - gw + fs * 0.2, height: hs[fr] - gap * 0.5, rx: rad + 2 });
    band.style.fillOpacity = '0.55'; band.style.rx = (rad + 2) + 'px';
    cells.push(band);
    const lab = `${toks[fr]} → ${toks[fc]}`;
    const sub = d.weightLabel === '' ? undefined : d.weightLabel || '어텐션 가중치';
    let face = null, res = null;
    M.forEach((row, i) => row.forEach((v, j) => {
      const b = { x: xs[j] + gap / 2, y: ys[i] + gap / 2, w: ws[j] - gap, h: hs[i] - gap };
      if (b.w <= 0 || b.h <= 0 || v === null) return;
      const q = Math.sqrt(ctx.div(v, gmax));
      if (i === fr && j === fc) {
        face = ctx.focusFill(ctx.svg, { ...b, r: rad + 1 }, { dir: 'y' });
        const base = { box: b, value: fv, digits: 0, unit, on: face, out: 'none', max: ctx.num(64) };
        res = ctx.numberIn(ctx.svg, { ...base, label: lab, sub, labelLines: 2, labelMaxW: b.w - 12, min: ctx.fs(30) });
        if (!res.g || res.dropped.indexOf('label') >= 0) {
          if (res.g) res.g.remove();
          res = ctx.numberIn(ctx.svg, { ...base, min: ctx.fs(22) });
          res.lab = false;
        } else res.lab = true;
        return;
      }
      // 칸 = 잉크 농도(남색에 강조 보라를 조금 섞어 회색으로 죽지 않게)
      const op = 0.07 + 0.7 * q;
      const c = ctx.el('rect', { x: b.x, y: b.y, width: b.w, height: b.h, rx: rad });
      c.style.fill = 'var(--ink-ramp-1)';
      c.style.fillOpacity = op.toFixed(3);
      cells.push(c);
      if (i === fr) {
        const t = ctx.fmt(v, { unit, digits: 0 });
        const sz = ctx.fs(16);
        if (ctx.measure(t, { size: sz, cls: 'viz-value' }) <= b.w - 6) {
          const vt = ctx.text(ctx.svg, t, { x: b.x + b.w / 2, y: b.y + b.h / 2, size: sz, cls: 'viz-value', anchor: 'middle', keep: false });
          vt.style.fontWeight = '600';
          if (op > 0.42) vt.style.fill = 'var(--box-fill)';
          vals.push(vt);
        }
      }
    }));

    toks.forEach((t, j) => {
      const f = j === fc, s = f ? lsF : fsS, room = ws[j] - gap;
      if (!f && ctx.measure(t, { size: s, cls: 'viz-label' }) > room + gap) return;
      heads.push(ctx.text(ctx.svg, t, { x: xs[j] + ws[j] / 2, y: head * 0.45, size: s, cls: f ? 'viz-label is-focus' : 'viz-label', anchor: 'middle', maxW: f ? Math.min(ws[j] + ow, 2 * (xs[j] + ws[j] / 2 - gw)) - 2 : room + gap, keep: false }));
    });
    const ct = d.cornerText === undefined ? '읽는 낱말' : d.cornerText;
    toks.forEach((t, i) => {
      const f = i === fr, s = f ? lsF : fsS;
      if (hs[i] < s * 1.05) return;
      const two = f && ct && hs[i] > s * 3.2 && ctx.measure(ct, { size: fsS, cls: 'viz-tick' }) <= gw - fs * 0.8;
      const ty = two ? ys[i] + hs[i] / 2 + s * 0.62 : ys[i] + hs[i] / 2;
      heads.push(ctx.text(ctx.svg, t, { x: gw - fs * 0.6, y: ty, size: s, cls: f ? 'viz-label is-focus' : 'viz-label', anchor: 'end', maxW: gw - fs * 0.8, keep: false }));
      // 강조 줄 머리 위 딸린 글: 이 줄이 무엇인지
      if (two) heads.push(ctx.text(ctx.svg, ct, { x: gw - fs * 0.6, y: ty - s * 0.6 - fsS * 0.85, size: fsS, cls: 'viz-tick', anchor: 'end', keep: false }));
    });
    // 강조 칸 이름표: 칸 안에 못 넣었으면 같은 줄 띠의 빈 칸(값 없는 칸)에, 칸 쪽으로 붙여서
    if (res && res.g && !res.lab) {
      let j1 = fc; while (j1 + 1 < n && M[fr][j1 + 1] !== null) j1++;
      const fx = j1 + 1 < n ? xs[j1 + 1] + fs * 0.6 : -1, room = W - fx - fs * 0.4;
      const ls = ctx.fs(16);
      if (fx > 0 && ctx.measure(lab, { size: ls, cls: 'viz-label is-focus' }) <= room) {
        const cyR = ys[fr] + hs[fr] / 2, hasSub = sub && hs[fr] > ls * 2.8 && ctx.measure(sub, { size: fsS, cls: 'viz-tick' }) <= room;
        heads.push(ctx.text(ctx.svg, lab, { x: fx, y: hasSub ? cyR - ls * 0.55 : cyR, size: ls, cls: 'viz-label is-focus', keep: false }));
        if (hasSub) heads.push(ctx.text(ctx.svg, sub, { x: fx, y: cyR + fsS * 0.75, size: fsS, cls: 'viz-tick', keep: false }));
      }
    }
    const kt = d.cornerText === '' ? '' : '보는 낱말';
    if (kt && ctx.measure(kt, { size: fsS, cls: 'viz-tick' }) <= gw - fs * 0.8) heads.push(ctx.text(ctx.svg, kt, { x: gw - fs * 0.6, y: head * 0.45, size: fsS, cls: 'viz-tick', anchor: 'end', keep: false }));

    const t1 = ctx.enter(cells, { kind: 'fade', delay: 80, stagger: Math.min(10, 360 / Math.max(1, cells.length)), duration: 320 });
    const t2 = ctx.enter(face, { kind: 'fade', delay: t1 - 200, duration: 480 });
    ctx.enter(res && res.g, { kind: 'fade', delay: t2 - 200, duration: 380, dy: 6 });
    ctx.enter([...vals, ...heads], { kind: 'fade', delay: t2 - 250, duration: 360 });
  }
});
