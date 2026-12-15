/* 그룹별 상자 그림: 가로 상자 줄. 사분위 폭이 가장 넓은 그룹(또는 focus)의 줄을 두껍게 키우고 그 상자를 강조 면으로 칠함.
   중앙값 선에서 상자 끝 쪽 안에 중앙값을 넣음. 나머지 상자는 얇게, 중앙값은 수염 끝 옆 작은 글자. 목표선(선택). 킷 v1.2 */
VIZ.define({
  schema: { rows: { min: 2, max: 10, row: { label: 'text', min: 'num', q1: 'num', median: 'num', q3: 'num', max: 'num' } } },
  fields: { target: 'num?', targetText: 'text?', focusLabel: 'text?' },
  draw(ctx, d) {
    const { W, H } = ctx;
    const fs = ctx.fs(16), ns = ctx.fs(21);
    const unit = d.unit || '';
    const rows = d.rows.map((r) => {
      const v = [r.min, r.q1, r.median, r.q3, r.max].sort((a, b) => a - b);
      return { label: r.label, min: v[0], q1: v[1], median: v[2], q3: v[3], max: v[4], spread: v[3] - v[1] };
    });
    const n = rows.length;
    const fi = ctx.focus(rows, undefined, { by: 'spread', fallback: 'max' });
    const hasT = typeof d.target === 'number' && isFinite(d.target);
    const lo = Math.min(0, ...rows.map((r) => r.min));
    const hiRaw = Math.max(...rows.map((r) => r.max), hasT ? d.target : -Infinity);
    const [dlo, dhi] = ctx.extent([lo, hiRaw]);
    const val = (v) => ctx.fmt(v, { unit, digits: 0 });

    // 판 나눔: 왼쪽 이름 열, 오른쪽 값 여유, 위 목표 이름표 줄, 아래 눈금 줄
    const nameMax = Math.max(...rows.map((r, i) => ctx.measure(r.label, { size: i === fi ? ns : fs, cls: 'viz-label' })));
    const nameW = Math.min(nameMax + fs * 1.2, W * 0.24);
    const vRoom = Math.min(Math.max(...rows.map((r) => ctx.measure(val(r.median), { size: fs, cls: 'viz-value' }))) + fs, W * 0.16);
    const x0 = nameW, x1 = W - vRoom;
    const x = ctx.linear([dlo, dhi], [x0, x1]);
    const headH = hasT ? fs * 2 : fs * 0.4, tickH = fs * 2;
    const bandTop = headH, bandH = H - headH - tickH;
    const gap = ctx.clamp(bandH * 0.03, 6, 16);
    const fh = fi < 0 ? 0 : ctx.clamp(bandH * 0.46, 70, 300);
    const rest = fi < 0 ? n : n - 1;
    const rh = rest ? Math.min(70, (bandH - fh - gap * (n - 1)) / rest) : 0;
    const used = fh + rh * rest + gap * (n - 1);
    const rad = Math.min(parseFloat(ctx.css('--mark-radius')) || 0, 8);
    let yy = bandTop + Math.max(0, (bandH - used) / 2);

    const marks = [], late = [];
    let face = null, num = null, rank = 0, fy = null;
    rows.forEach((r, i) => {
      const focus = i === fi, h = focus ? fh : rh, cy = yy + h / 2;
      const bh = focus ? h : Math.max(4, h * 0.72);
      const bx = x(r.q1), bw = Math.max(2, x(r.q3) - x(r.q1)), by = cy - bh / 2;
      const xm = x(r.median);
      // 이름(왼쪽 열)
      late.push(ctx.text(ctx.svg, r.label, { x: 0, y: cy, size: focus ? ns : fs, cls: focus ? 'viz-label is-focus' : 'viz-label', maxW: nameW - fs * 0.8, keep: false }));
      if (focus) {
        // 수염: 굵은 강조 선 + 끝 막음
        const cap = Math.min(bh * 0.36, 60);
        const wk = ctx.el('path', { class: 'viz-line is-focus', d: `M${x(r.min)} ${cy}H${bx}M${bx + bw} ${cy}H${x(r.max)}M${x(r.min)} ${cy - cap / 2}v${cap}M${x(r.max)} ${cy - cap / 2}v${cap}` });
        wk.style.strokeWidth = '3px';
        marks.push(wk);
        face = ctx.focusFill(ctx.svg, { x: bx, y: by, w: bw, h: bh, r: rad * 1.5 }, { dir: 'x' });
        fy = [by, by + bh, bx - 4, bx + bw + 4];
        marks.push(face);
        const ml = ctx.el('rect', { class: 'on-focus', x: xm - 1.5, y: by, width: 3, height: bh });
        late.push(ml);
        // 중앙값 선 오른쪽 안(선 끝에 붙은 값), 모자라면 상자 전체 오른쪽 아래
        const label = d.focusLabel === undefined ? '중앙값' : d.focusLabel;
        const sub = `중간 50% ${ctx.fmt(r.q1, { unit: false, digits: 0 })}–${val(r.q3)}`;
        const inR = { x: xm, y: by, w: bx + bw - xm, h: bh };
        const tries = [
          { box: inR, label, sub, align: 'tl' },
          { box: inR, align: 'tl' },
          { box: { x: bx, y: by, w: bw, h: bh }, label, sub, align: 'br' },
          { box: { x: bx, y: by, w: bw, h: bh }, align: 'br' }
        ];
        for (const t of tries) {
          const res = ctx.numberIn(ctx.svg, { value: r.median, digits: 0, unit, on: face, out: 'none', ...t, label: t.label || undefined, sub: t.sub || undefined });
          if (res.g) { num = res; if (t.box !== inR) ml.remove(); break; }
        }
      } else {
        const st = Math.min(rank, 3) + 1;
        const cap = bh * 0.55;
        marks.push(ctx.el('path', { class: 'viz-axis', d: `M${x(r.min)} ${cy}H${bx}M${bx + bw} ${cy}H${x(r.max)}M${x(r.min)} ${cy - cap / 2}v${cap}M${x(r.max)} ${cy - cap / 2}v${cap}` }));
        marks.push(ctx.el('rect', { class: ctx.step(st), x: bx, y: by, width: bw, height: bh, rx: rad }));
        marks.push(ctx.el('rect', { class: 'viz-mark s1', x: xm - 1.5, y: by, width: 3, height: bh }));
        if (rh + gap >= fs * 1.15) late.push(ctx.text(ctx.svg, val(r.median), { x: x(r.max) + fs * 0.6, y: cy, size: fs, cls: 'viz-value', maxW: Math.max(0, W - x(r.max) - fs * 0.6), keep: false }));
        rank += 1;
      }
      yy += h + gap;
    });

    // 목표선(줄 띠 전체 높이) + 위 이름표
    if (hasT) {
      const xt = x(d.target), yTop = bandTop - fs * 0.3, yBot = bandTop + bandH;
      // 강조 상자 높이 구간은 비워 숫자 위로 선이 지나지 않게 함
      const segs = fy && xt >= fy[2] && xt <= fy[3] ? [[yTop, fy[0] - gap * 0.5], [fy[1] + gap * 0.5, yBot]] : [[yTop, yBot]];
      segs.forEach(([a, b]) => { if (b - a > 2) late.push(ctx.refline(ctx.svg, { x1: xt, y1: a, x2: xt, y2: b })); });
      const lab = d.targetText || `목표 ${val(d.target)}`;
      const lw = ctx.measure(lab, { size: fs, cls: 'viz-label' });
      late.push(ctx.text(ctx.svg, lab, { x: ctx.clamp(xt - lw / 2, x0, W - lw), y: fs * 0.7, size: fs, cls: 'viz-label is-focus', maxW: W - x0, keep: false }));
    }

    // 눈금
    const tk = ctx.ticks(dlo, dhi, Math.max(2, Math.floor((x1 - x0) / (fs * 6))));
    let lastR = -1e9;
    tk.values.forEach((v) => {
      if (v < dlo - 1e-9 || v > dhi + 1e-9) return;
      let s = val(v);
      if (ctx.measure(s, { size: fs, cls: 'viz-tick' }) > (x1 - x0) / 4) s = ctx.fmt(v, { unit: false, digits: 0 });
      const tw = ctx.measure(s, { size: fs, cls: 'viz-tick' });
      const left = ctx.clamp(x(v) - tw / 2, x0, W - tw);
      if (left < lastR + fs) return;
      lastR = left + tw;
      late.push(ctx.text(ctx.svg, s, { x: left, y: H - tickH * 0.4, size: fs, cls: 'viz-tick', keep: false }));
    });

    // 등장: 상자 → 숫자 → 글자
    const grown = ctx.enter(marks, { kind: 'grow', delay: 150, stagger: Math.min(60, 600 / marks.length), duration: 560 });
    ctx.enter(num && num.g, { kind: 'fade', delay: grown - 150, dy: 10, duration: 450 });
    ctx.enter(late, { kind: 'fade', delay: grown - 100, duration: 400 });
  }
});
