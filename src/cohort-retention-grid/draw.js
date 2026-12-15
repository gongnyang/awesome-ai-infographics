/* 코호트 잔존 삼각 표: 강조 묶음 줄을 넓히고 첫 달부터 기준 달까지를 한 강조 면으로 이음. 면 오른쪽 끝(기준 달)에 잔존률,
   앞 달 값은 면 위쪽에. 나머지 칸은 잔존 짙기 단계와 칸 안 값, 아직 안 지난 달은 비워 삼각을 남김. 킷 v1.2 */
VIZ.define({
  schema: { rows: { min: 2, max: 18, row: { label: 'text', values: 'list' } } },
  fields: { cols: 'list?', at: 'text|num?' },
  draw(ctx, d) {
    const { W, H } = ctx;
    const fs = ctx.fs(15);
    const nc = Math.min(12, Math.max(1, ...d.rows.map((r) => r.values.length)));
    const cols = Array.from({ length: nc }, (_, j) => {
      const c = Array.isArray(d.cols) ? d.cols[j] : undefined;
      return typeof c === 'string' || typeof c === 'number' ? String(c) : `${j + 1}개월`;
    });
    const rows = d.rows.map((r) => ({
      label: r.label,
      v: cols.map((_, j) => { const x = Number(r.values[j]); return r.values[j] !== null && r.values[j] !== '' && Number.isFinite(x) ? Math.max(0, x) : null; })
    }));
    const nr = rows.length;
    // 기준 달: at(열 이름 또는 0부터 번호), 없으면 가운데 앞 열
    let fc = typeof d.at === 'number' ? (Number.isInteger(d.at) && d.at >= 0 && d.at < nc ? d.at : -1) : cols.indexOf(String(d.at));
    if (fc < 0) fc = Math.min(nc - 1, 2);
    const at = rows.map((r) => ({ label: r.label, value: r.v[fc] }));
    let fr = ctx.focus(at, d.focus, { by: 'value' });
    if (fr < 0 || at[fr].value === null) fr = ctx.focus(at, 'max', { by: 'value' });
    if (fr < 0) return ctx.empty('기준 달에 잔존 값이 없음');
    let max = 0;
    rows.forEach((r) => r.v.forEach((x) => { if (x !== null && x > max) max = x; }));
    if (!(max > 0)) return ctx.empty('잔존 값이 모두 0');
    const others = at.filter((r, i) => i !== fr && r.value !== null).map((r) => r.value);
    const avg = others.length ? others.reduce((a, b) => a + b, 0) / others.length : null;
    const glow = ctx.theme === 'glow';
    const rad = parseFloat(ctx.css('--mark-radius')) || 0;
    const unit = d.unit === undefined ? '%' : String(d.unit);

    // 머리(경과 달)와 왼쪽(가입 달)
    const lsF = ctx.fs(fs * 1.15);
    const head = fs * 2.3;
    const gw = ctx.clamp(Math.max(...rows.map((r, i) => ctx.measure(r.label, { size: i === fr ? lsF : fs, cls: 'viz-label is-focus' }))) + fs * 1.1, fs * 2.6, W * 0.22);
    const gap = ctx.clamp(Math.min(W, H) * 0.006, 2, 4);
    const GW = W - gw, GH = H - head;
    // 강조 줄은 판 높이의 약 40%, 나머지 줄이 글자 한 줄을 못 담으면 강조 줄을 줄임
    const rowMin = fs * 1.4;
    let frh = nr > 1 ? GH * 0.48 : GH;
    // 강조 줄이 판의 36% 밑으로 줄 만큼 좁은 판이면 나머지 줄은 값 없이 짙기 띠로만 둠
    if (nr > 1 && (GH - frh) / (nr - 1) < rowMin) frh = GH - rowMin * (nr - 1) >= GH * 0.36 ? GH - rowMin * (nr - 1) : GH * 0.45;
    const oh = nr > 1 ? (GH - frh) / (nr - 1) : 0;
    const cw = GW / nc;
    const ys = [], hs = [];
    let y = head;
    rows.forEach((_, i) => { ys.push(y); hs.push(i === fr ? frh : oh); y += hs[i]; });
    const cx = (j) => gw + cw * j;

    const cells = [], vals = [], heads = [], late = [];
    // 강조 면: 강조 줄의 첫 달부터 기준 달까지 한 덩어리(값이 이어진 구간만)
    let j0 = fc;
    while (j0 > 0 && rows[fr].v[j0 - 1] !== null) j0--;
    const fb = { x: cx(j0) + gap / 2, y: ys[fr] + gap / 2, w: cw * (fc - j0 + 1) - gap, h: frh - gap };
    const face = ctx.focusFill(ctx.svg, { ...fb, r: rad * 1.5 }, { dir: 'x' });
    // 면 위쪽: 앞 달 값(작게, 그 달 열 왼쪽에)
    const vs = ctx.fs(fs * 1.2);
    const lead = fs * 0.7;
    for (let j = j0; j < fc; j++) {
      const v = rows[fr].v[j], tx = cx(j) + lead, ty = ys[fr] + gap / 2 + lead + vs * 0.6;
      const t = ctx.fmt(v, { unit: false, digits: 0 });
      if (ctx.measure(t, { size: vs, cls: 'viz-in-value' }) > cw - lead * 2 || frh < vs * 4) continue;
      const g = ctx.el('g');
      ctx.text(g, t, { x: tx, y: ty, size: vs, cls: 'viz-in-value ' + ctx.onClass(face, tx, ty), keep: false });
      ctx.text(g, cols[j], { x: tx, y: ty + vs * 1.15, size: fs, cls: 'viz-in-sub ' + ctx.onClass(face, tx, ty), keep: false, maxW: cw - lead * 2 });
      late.push(g);
    }
    const sub = avg === null ? undefined : `${cols[fc]} 뒤 · 나머지 평균 ${ctx.fmt(avg, { unit: false, digits: 0 })}${unit}`;
    const base = { box: fb, value: rows[fr].v[fc], digits: 0, unit, on: face, out: 'none', align: 'br' };
    const lab = `${rows[fr].label} 가입 묶음`;
    let res = ctx.numberIn(ctx.svg, { ...base, label: lab, sub });
    if (!res.g) res = ctx.numberIn(ctx.svg, { ...base, min: ctx.fs(20) });
    // 숫자 덩어리와 겹치는 앞 달 값은 뺌
    if (res.block) {
      const B = res.block, m = fs * 0.4;
      for (let k = late.length - 1; k >= 0; k--) {
        const a = late[k].getBBox();
        if (a.x < B.x + B.w + m && B.x - m < a.x + a.width && a.y < B.y + B.h + m && B.y - m < a.y + a.height) { late[k].remove(); late.splice(k, 1); }
      }
    }

    // 나머지 칸
    rows.forEach((r, i) => r.v.forEach((v, j) => {
      if (i === fr && j >= j0 && j <= fc) return;
      if (v === null) return;  // 아직 안 지난 달은 비움
      const b = { x: cx(j) + gap / 2, y: ys[i] + gap / 2, w: cw - gap, h: hs[i] - gap };
      if (b.w <= 0 || b.h <= 0) return;
      const q = Math.sqrt(ctx.div(v, max));
      const k = ctx.clamp(4 - Math.floor(q * 5), 0, 4);
      const g = ctx.el('g');
      const isF = i === fr;
      if (isF) ctx.focusFill(g, { ...b, r: rad }, { soft: true });
      else {
        ctx.el('rect', { class: glow ? 'viz-mark s5' : ctx.step(k), x: b.x, y: b.y, width: b.w, height: b.h, rx: rad }, g);
        if (glow && q > 0) ctx.el('rect', { class: 'viz-dot-on', x: b.x, y: b.y, width: b.w, height: b.h, rx: rad, opacity: (0.05 + 0.45 * q).toFixed(3) }, g);
      }
      cells.push(g);
      const s = isF ? ctx.fs(fs * 1.5) : fs, t = ctx.fmt(v, { unit: false, digits: 0 });
      const cls = isF ? 'viz-in-value on-bg' : 'viz-in-value on-s' + (glow ? 1 : k + 1);
      if (ctx.measure(t, { size: s, cls: 'viz-in-value' }) > b.w - 8 || b.h < s * 1.15) return;
      vals.push(ctx.text(ctx.svg, t, { x: b.x + b.w / 2, y: b.y + b.h / 2, size: s, cls, anchor: 'middle', keep: false, weight: isF ? 700 : null }));
    }));

    // 경과 달 이름: 기준 달은 진하게
    cols.forEach((c, j) => {
      const f = j === fc, s = f ? lsF : fs;
      if (cw - gap < s * 1.5) return;
      heads.push(ctx.text(ctx.svg, c, { x: cx(j) + cw / 2, y: head * 0.45, size: s, cls: f ? 'viz-label is-focus' : 'viz-label', anchor: 'middle', maxW: cw - gap - 4 }));
    });
    rows.forEach((r, i) => {
      const f = i === fr, s = f ? lsF : fs;
      if (hs[i] < s * 1.1) return;
      heads.push(ctx.text(ctx.svg, r.label, { x: gw - fs * 0.6, y: ys[i] + hs[i] / 2, size: s, cls: f ? 'viz-label is-focus' : 'viz-label', anchor: 'end', maxW: gw - fs * 0.8 }));
    });

    const t1 = ctx.enter(cells, { kind: 'fade', delay: 80, stagger: Math.min(14, 500 / Math.max(1, cells.length)), duration: 320 });
    const t2 = ctx.enter(face, { kind: 'grow', axis: 'x', delay: Math.max(200, t1 - 400), duration: 650 });
    ctx.enter([res && res.g, ...late].filter(Boolean), { kind: 'fade', delay: t2 - 100, duration: 420, dy: 6 });
    ctx.enter([...vals, ...heads], { kind: 'fade', delay: Math.max(0, t1 - 300), duration: 420 });
  }
});
