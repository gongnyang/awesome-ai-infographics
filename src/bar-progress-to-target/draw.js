/* 목표 달성률 막대(가는 캡슐): 항목마다 옅은 트랙 위 가는 캡슐, 목표선은 점선 한 줄.
   가장 못 미친 항목만 한 줄 두께의 강조 캡슐로 키워 그 안에 달성률, 캡슐 끝에서 목표선까지 남은 틈은 점선 테 캡슐 안에 모자란 %p. 킷 v1.4 */
VIZ.define({
  schema: { rows: { min: 1, max: 15, row: { label: 'text', value: 'num' } } },
  fields: { target: 'num?', targetText: 'text?', sub: 'text?', digits: 'num?' },
  draw(ctx, d) {
    const { W, H, narrow } = ctx;
    if (W < 120 || H < 80) return ctx.empty('그릴 자리가 너무 좁음');
    // 작은 칸(화면 축소)에서도 글자가 화면 11.5px 밑으로 안 내려가게
    const sMin = Math.ceil(11.5 / (ctx.scale || 1));
    const fs = Math.max(ctx.fs(narrow ? 18 : 16), sMin), vs = Math.max(ctx.fs(narrow ? 18 : 15), sMin);
    const dg = Number.isFinite(d.digits) ? ctx.clamp(Math.round(d.digits), 0, 4) : 0;
    const target = d.target > 0 ? d.target : 100;
    const rows = d.rows.map((r, i) => ({ label: r.label, value: Math.max(0, r.value), i }))
      .sort((a, b) => b.value - a.value || a.i - b.i);
    const n = rows.length;
    const fi = ctx.focus(rows, undefined, { fallback: 'min' });
    const fmtV = (v) => ctx.fmt(v, { unit: '%', digits: dg });

    // 가로 칸: 왼쪽 이름 열, 오른쪽 값 자리
    const LST = { size: fs, cls: 'viz-label' }, LSF = { size: fs, cls: 'viz-label is-focus', weight: 700 };
    const labW = Math.min(W * 0.3, Math.max(...rows.map((r, k) => ctx.measure(r.label, k === fi ? LSF : LST))));
    const x0 = labW + fs * 0.9;
    const valW = ctx.measure(fmtV(Math.max(target, ...rows.map((r) => r.value))), { size: vs, cls: 'viz-tick' }) + vs * 0.8;
    const xr = W - valW;
    const hi = d.max > 0 ? d.max : Math.max(target, ...rows.map((r) => r.value)) * 1.02;
    const x = ctx.linear([0, hi], [x0, xr]);
    const xt = Math.min(x(target), xr);
    const xOf = (v) => Math.max(x0 + (v > 0 ? 2 : 0), Math.min(x(v), xr));

    // 세로 칸: 보통 줄 1칸, 강조 줄 FU칸(+ 근거 글 줄 CAP칸), 강조 줄 위아래 여백 SEP칸
    const top = fs * 2.1, avail = H - top - 2;
    const SEP = fi < 0 || n === 1 ? 0 : 0.45;
    const ss = Math.max(ctx.fs(narrow ? 18 : 14), sMin);
    const unitsOf = (fu, cap) => (fi < 0 ? n : n - 1) + fu + cap + SEP * (fi > 0 && fi < n - 1 ? 2 : 1);
    const fhOf = (p, fu) => Math.max(ctx.clamp(p * 0.3, 5, 11) * 2, Math.min(p * fu * 0.86, fs * 4.2));
    // 줄 간격이 넉넉하면 강조 줄을 2.2칸, 빠듯하면 1.7칸
    let FU = fi < 0 ? 0 : (n === 1 ? 1 : 2.2), CAP = 0;
    if (FU > 1.7 && avail / unitsOf(FU, 0) < fs * 1.7) FU = 1.7;
    let pitch = Math.min(fs * 2.6, avail / unitsOf(FU, 0));
    // 근거 글이 캡슐 안(숫자 왼쪽)에 안 들어가면 캡슐 바로 아래 한 줄을 더 잡음
    const subIn = (p) => {
      if (fi < 0 || !d.sub) return true;
      const v = rows[fi].value, fh0 = fhOf(p, FU);
      const room = xOf(v) - x0 - fh0 * 0.64 - ctx.measure(fmtV(v), { size: fh0 * 0.74, cls: 'viz-num' }) - ss;
      return ctx.measure(d.sub, { size: ss, cls: 'viz-in-sub' }) <= room;
    };
    if (!subIn(pitch)) { CAP = ss * 1.5 / pitch; pitch = Math.min(fs * 2.6, avail / unitsOf(FU, CAP)); CAP = ss * 1.5 / pitch; }
    const units = unitsOf(FU, CAP);
    // 줄이 빠듯하면 이름·값을 k줄마다(맨 윗줄부터) 적음
    const every = pitch >= fs * 0.98 ? 1 : Math.ceil(fs * 1.08 / pitch);

    const bh = ctx.clamp(pitch * 0.3, 5, 11);             // 보통 캡슐 두께
    const fh = fhOf(pitch, FU);                            // 강조 캡슐 두께
    const used = units * pitch;
    let y = top + Math.max(0, (avail + 2 - used) / 2);

    const tracks = [], bars = [], late = [], focusBits = [];
    rows.forEach((r, k) => {
      const xe = xOf(r.value);
      if (k === fi) {
        if (k > 0) y += SEP * pitch;
        const h = FU * pitch, cy = y + h / 2, y0 = cy - fh / 2;
        const capY = y + h + CAP * pitch * 0.5;
        const short = target - r.value;
        // 남은 틈: 캡슐 끝에서 목표선까지 점선 테 캡슐(캡슐 뒤로 반지름만큼 겹쳐 이음)
        if (short > 0 && xt - xe > 4) {
          const gx = xe - fh / 2;
          const gp = ctx.el('rect', { class: 'viz-outline is-plan', x: gx, y: y0 + 0.75, width: xt - gx, height: fh - 1.5, rx: (fh - 1.5) / 2 });
          gp.style.rx = (fh - 1.5) / 2 + 'px';
          focusBits.push(gp);
        }
        const face = ctx.focusFill(ctx.svg, { x: x0, y: y0, w: xe - x0, h: fh, r: fh / 2 }, { dir: 'x' });
        focusBits.push(face);
        // 이름(왼쪽 열, 진하게)
        late.push(ctx.text(ctx.svg, r.label, { x: 0, y: cy, size: fs, cls: 'viz-label is-focus', weight: 700, maxW: labW, keep: false }));
        // 캡슐 안: 달성률(+ 근거 글)
        const inset = fh * 0.32;
        const box = { x: x0 + inset, y: y0, w: Math.max(0, xe - x0 - inset * 2), h: fh };
        const nMax = fh * 0.74, nMin = Math.max(sMin * 1.2, Math.min(fh * 0.5, ctx.fs(30)));
        const res = ctx.numberIn(ctx.svg, { box, value: r.value, digits: dg, unit: '%', on: face, align: 'br', out: 'none', max: nMax, min: nMin, shrink: false });
        let numL = xe - inset;
        if (res.g) { focusBits.push(res.g); numL = res.glyph ? res.glyph.x : res.box.x; }
        else {
          // 캡슐이 얇아 킷 숫자가 안 들어가면 캡슐 안 오른쪽 끝에 값만
          const fz = Math.max(fs, fh * 0.6), tw = ctx.measure(fmtV(r.value), { size: fz, cls: 'viz-value', weight: 700 });
          if (xe - x0 - inset * 2 >= tw) {
            focusBits.push(ctx.text(ctx.svg, fmtV(r.value), { x: xe - inset, y: cy, size: fz, cls: 'viz-value ' + ctx.onClass(face, xe - inset, cy), anchor: 'end', weight: 700 }));
            numL = xe - inset - tw;
          } else {
            // 캡슐이 숫자보다 짧으면(값이 0에 가까움) 캡슐 끝 바로 뒤에
            focusBits.push(ctx.text(ctx.svg, fmtV(r.value), { x: xe + fs * 0.4, y: cy, size: fs, cls: 'viz-label is-focus', weight: 700 }));
            numL = x0;
          }
        }
        // 근거 글: 캡슐 안 숫자 왼쪽 빈 자리에 들어갈 때만
        if (d.sub && CAP) {
          late.push(ctx.text(ctx.svg, d.sub, { x: x0 + fh * 0.32, y: capY, size: ss, cls: 'viz-tick', maxW: W - x0, keep: false }));
        } else if (d.sub) {
          const room = numL - (x0 + inset) - ss;
          if (ctx.measure(d.sub, { size: ss, cls: 'viz-in-sub' }) <= room) {
            focusBits.push(ctx.text(ctx.svg, d.sub, { x: x0 + inset, y: cy, size: ss, cls: 'viz-in-sub ' + ctx.onClass(face, x0 + inset, cy), keep: false }));
          }
        }
        // 틈 안: 모자란 %p
        if (short > 0) {
          const gw = xt - xe - fs * 0.6, pre = d.targetText !== undefined ? d.targetText : '목표까지';
          const s2 = ctx.fmt(-short, { unit: '%p', digits: dg }).replace(/^-/, '−'), s1 = pre ? `${pre} ${s2}` : s2;
          const gs = { size: fs, cls: 'viz-label is-focus', weight: 650 };
          const s = ctx.measure(s1, gs) <= gw ? s1 : ctx.measure(s2, gs) <= gw ? s2 : null;
          if (s) late.push(ctx.text(ctx.svg, s, { x: xe + fs * 0.6 + gw / 2, y: cy, size: fs, cls: 'viz-label is-focus', weight: 650, anchor: 'middle' }));
          else late.push(ctx.text(ctx.svg, s2, { x: xt + 6, y: cy, size: fs, cls: 'viz-label is-focus', weight: 650 }));
        }
        y += h + CAP * pitch + SEP * pitch;
        return;
      }
      const cy = y + pitch / 2;
      const reached = r.value >= target;
      tracks.push(ctx.el('rect', { class: 'viz-cap', x: x0, y: cy - bh / 2, width: xr - x0, height: bh, rx: bh / 2 }));
      const b = ctx.el('rect', { class: ctx.step(reached ? 2 : 4), x: x0, y: cy - bh / 2, width: xe - x0, height: bh, rx: bh / 2 });
      b.style.rx = bh / 2 + 'px';
      bars.push(b);
      if ((k - (k > fi && fi >= 0 ? 1 : 0)) % every === 0) {
        late.push(ctx.text(ctx.svg, r.label, { x: 0, y: cy, size: fs, cls: 'viz-label', maxW: labW, keep: false }));
        late.push(ctx.text(ctx.svg, fmtV(r.value), { x: xe + vs * 0.5, y: cy, size: vs, cls: 'viz-tick', keep: false }));
      }
      y += pitch;
    });

    // 목표선과 그 이름
    const ref = ctx.el('line', { class: 'viz-ref', x1: xt, x2: xt, y1: top - fs * 0.45, y2: y });
    const tl = ctx.text(ctx.svg, `목표 ${fmtV(target)}`, { x: xt, y: top - fs * 1.15, size: fs, cls: 'viz-ref-text', anchor: 'middle' });
    ctx.enter(tracks, { kind: 'fade', duration: 300 });
    ctx.enter(bars, { kind: 'grow', delay: 100, stagger: Math.min(40, 500 / Math.max(1, bars.length)), duration: 480 });
    const t1 = ctx.enter(focusBits.slice(0, 2), { kind: 'grow', delay: 250, duration: 650 });
    ctx.enter(focusBits.slice(2), { kind: 'fade', delay: t1, duration: 400 });
    ctx.enter([ref, tl, ...late], { kind: 'fade', delay: t1 + 150, duration: 400 });
  }
});
