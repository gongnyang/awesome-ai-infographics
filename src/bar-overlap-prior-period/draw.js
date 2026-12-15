/* 전기 윤곽 + 이번 기 막대: 왼쪽에 윤곽을 넘어선 한 항목을 크게 세워 막대 끝 안에 증감률,
   오른쪽에 나머지 항목을 같은 윤곽(전기 = 같은 길이) 위 이번 기 막대로 줄 세움. 킷 v1.1 */
VIZ.define({
  schema: { rows: { min: 1, max: 10, row: { label: 'text', value: 'num', prev: 'num' } } },
  fields: { prevText: 'text?', sub: 'text?' },
  draw(ctx, d) {
    const { W, H } = ctx;
    const fs = ctx.fs(16), vfs = ctx.fs(18), sfs = ctx.fs(15);
    const prevText = d.prevText !== undefined ? d.prevText : '전년';
    const rows = d.rows.map((r) => {
      const value = Math.max(0, r.value), prev = Math.max(0, r.prev);
      const ratio = prev > 0 ? value / prev : value > 0 ? 2 : 1;
      return { label: r.label, value, prev, ratio: Math.min(ratio, 3) };
    });
    const fi = ctx.focus(rows.map((r) => ({ label: r.label, value: r.ratio })), undefined, { fallback: 'max' });
    const others = rows.filter((_, i) => i !== fi).sort((a, b) => b.ratio - a.ratio);
    const rad = parseFloat(ctx.css('--mark-radius')) || 0;
    const f = (v) => ctx.fmt(v, { digits: 1 });
    const late = [], marks = [], focusBits = [];
    // 구역: 왼쪽 강조 기둥, 사이 띠(전기 값 자리), 오른쪽 줄
    const solo = !others.length;
    const LW = fi < 0 ? 0 : solo ? Math.min(W, Math.max(W * 0.5, 200)) : ctx.clamp(W * 0.36, 140, 460);
    const lx = solo ? (W - LW) / 2 : 0;
    const mid = fi < 0 || solo ? 0 : ctx.clamp(W * 0.1, fs * 4.5, 140);
    if (fi >= 0) {
      const r = rows[fi];
      const top = vfs * 0.4, bot = H;
      const big = Math.max(r.value, r.prev, 1e-9), hgt = bot - top;
      const fh = Math.max(r.value > 0 ? 2 : 0, r.value / big * hgt), ph = r.prev / big * hgt;
      const b = { x: lx, y: bot - fh, w: LW, h: fh };
      const face = ctx.focusFill(ctx.svg, { ...b, r: rad * 2 }, { dir: 'y' });
      focusBits.push(face);
      // 전기 윤곽: 기둥보다 양옆으로 조금 넓게, 윗변이 기둥을 가로지름
      const o = Math.max(6, LW * 0.03);
      const outline = ctx.el('rect', { class: 'viz-ref', x: lx - o, y: bot - ph, width: LW + o * 2, height: ph, fill: 'none' });
      outline.style.strokeWidth = '1.5px';
      late.push(outline);
      const pct = r.prev > 0 ? (r.value / r.prev - 1) * 100 : 0;
      // 숫자 덩어리는 윤곽 윗변 바로 아래에 두어 선이 글자를 가르지 않게(윗변 위 넘어선 몫은 비워 둠)
      const under = ph > fh * 0.35 && ph <= fh;
      const box = under ? { x: b.x, y: bot - ph + 4, w: b.w, h: Math.max(0, ph * 0.66) } : { x: b.x, y: b.y, w: b.w, h: Math.max(0, b.h * 0.6) };
      const sub = d.sub !== undefined ? d.sub : `${prevText} ${f(r.prev)} → ${f(r.value)}`;
      let res = r.prev > 0 ? ctx.numberIn(ctx.svg, { box, value: pct, sign: true, digits: 0, unit: '%', label: r.label, sub, on: face, align: 'bl', out: 'none' }) : { g: null };
      if (!res.g && r.prev > 0) res = ctx.numberIn(ctx.svg, { box, value: pct, sign: true, digits: 0, unit: '%', label: r.label, on: face, align: 'bl', out: 'none' });
      if (res.g) focusBits.push(res.g);
      else late.push(ctx.text(ctx.svg, r.label, { x: lx + LW / 2, y: Math.max(fs, b.y - fs), size: fs, cls: 'viz-label is-focus', anchor: 'middle', maxW: LW }));
      // 전기 값: 윤곽 끝(윗변 오른쪽)에 작게. 옆 틈이 좁으면 자르지 않고 판 안쪽(윤곽 윗변 바로 위나 아래)으로 옮김
      if (ph > sfs * 1.4) {
        const tagT = `${prevText} ${f(r.prev)}`, tw = ctx.measure(tagT, { size: sfs, cls: 'viz-ref-text' });
        const tx = lx + LW + o + 8, room = solo ? W - tx : mid - o - 12, yl = bot - ph;
        const ip = ctx.clamp(LW * 0.06, 8, 18), rx = lx + LW - ip, inW = LW - ip * 2;
        const subShown = !!res.g && d.sub === undefined && !(res.dropped || []).includes('sub');  // 딸린 글이 이미 전기 값을 말함
        if (room >= tw) late.push(ctx.text(ctx.svg, tagT, { x: tx, y: yl, size: sfs, cls: 'viz-ref-text', keep: false }));
        else if (fh - ph >= sfs * 1.7 && tw <= inW) {
          // 넘어선 몫(강조 면 위쪽) 안, 윤곽 윗변 바로 위 오른쪽 끝
          const ty = yl - sfs * 0.8;
          late.push(ctx.text(ctx.svg, tagT, { x: rx, y: ty, size: sfs, cls: 'viz-in-sub ' + ctx.onClass(face, rx - tw / 2, ty), anchor: 'end', keep: false }));
        } else if (ph - fh >= sfs * 1.7 && tw <= inW) {
          // 모자란 몫(윤곽 안, 강조 면 위 빈칸), 윗변 바로 아래 오른쪽 끝
          late.push(ctx.text(ctx.svg, tagT, { x: rx, y: yl + sfs * 0.85, size: sfs, cls: 'viz-ref-text', anchor: 'end', keep: false }));
        } else if (!subShown && room > sfs * 3) late.push(ctx.text(ctx.svg, prevText, { x: tx, y: yl, size: sfs, cls: 'viz-ref-text', maxW: room, keep: false }));
      }
    }
    // 오른쪽: 나머지 항목. 전기 = 같은 길이 윤곽, 이번 기 = 비율만큼 막대
    if (others.length) {
      const x0 = fi < 0 ? 0 : LW + mid, PW = W - x0;
      const maxR = Math.max(1, ...others.map((r) => r.ratio));
      const tagOf = (r) => `${prevText} ${f(r.prev)}`;
      const tagW = Math.max(...others.map((r) => ctx.measure(tagOf(r), { size: sfs, cls: 'viz-ref-text' }))) + 12;
      const m = others.length, gap = ctx.clamp(H * 0.035, 6, 18);
      const rh = Math.min(92, (H - gap * (m - 1)) / m);
      const inset = rh * 0.14, ibh = rh - inset * 2, pad = ctx.clamp(rh * 0.2, 8, 16);
      const stackOk = ibh >= fs * 1.3 + vfs * 1.3 + 8, stackPref = stackOk && ctx.css('--label-layout') === 'stack';
      const txt = others.map((r) => {
        const pct = r.prev > 0 ? (r.value / r.prev - 1) * 100 : 0;
        const val = `${f(r.value)}  ${pct >= 0.5 ? '+' : pct <= -0.5 ? '−' : '±'}${ctx.fmt(Math.abs(pct), { unit: '%', digits: 0 })}`;
        return { val, vw: ctx.measure(val, { size: vfs, cls: 'viz-in-value' }), lw: ctx.measure(r.label, { size: fs, cls: 'viz-in-label' }) };
      });
      // 이름·값을 어디에 둘지: 막대 안 한 줄 → 두 줄 → 막대 뒤 윤곽 안 빈칸 → 이름만 막대 안 → (마지막) 잘린 이름
      const modeOf = (q, w, L0) => {
        if (ibh < fs * 1.15) return 'none';
        if (stackPref && w >= Math.max(q.vw, q.lw) + pad * 2) return 'stack';
        if (w >= q.lw + q.vw + pad * 3 + fs * 0.5) return 'row';
        if (stackOk && w >= Math.max(q.vw, q.lw) + pad * 2) return 'stack';
        const outW = ctx.measure(q.val, { size: vfs, cls: 'viz-value' });
        if (L0 - w >= q.lw + outW + fs * 1.3 && ibh >= fs) return 'after';
        if (w >= q.lw + pad * 2 && L0 - w >= outW + fs * 0.9) return 'split';
        if (w >= q.lw + pad * 2) return 'label';
        if (L0 - w >= q.lw + fs) return 'afterLabel';
        return w >= fs * 3 ? 'clip' : 'none';
      };
      const whole = { row: 3, stack: 3, after: 3, split: 3, label: 2, afterLabel: 2, clip: 1, none: 0 };
      const score = (L0) => others.reduce((t, r, k) => t + whole[modeOf(txt[k], Math.max(r.value > 0 ? 2 : 0, r.ratio * L0), L0)], 0);
      // 전기 값 꼬리표는 막대 글자를 덜 보이게 만들지 않을 때만 붙임
      const L1 = PW / maxR, Lt = (PW - tagW) / maxR;
      const tag = PW - tagW > PW * 0.6 && score(Lt) >= score(L1);
      const L0 = tag ? Lt : L1;
      let y = (H - (rh * m + gap * (m - 1))) / 2;
      others.forEach((r, k) => {
        const w = Math.max(r.value > 0 ? 2 : 0, r.ratio * L0);
        const up = r.ratio > 1.0001;
        const step = up ? 0 : Math.min(1 + Math.floor(k / 3), 3);
        marks.push(ctx.el('rect', { class: ctx.step(step), x: x0, y: y + inset, width: w, height: Math.max(0, ibh), rx: rad }));
        const ol = ctx.el('rect', { class: 'viz-ref', x: x0, y, width: L0, height: rh, fill: 'none' });
        late.push(ol);
        const ib = { x: x0, y: y + inset, w, h: ibh }, q = txt[k], cy = ib.y + ib.h / 2;
        const on = 'on-s' + (step + 1), mode = modeOf(q, w, L0);
        const T = (s2, o) => late.push(ctx.text(ctx.svg, s2, { keep: false, ...o }));
        if (mode === 'stack') {
          T(r.label, { x: x0 + pad, y: cy - vfs * 0.62, size: fs, cls: 'viz-in-label ' + on, maxW: ib.w - pad * 2 });
          T(q.val, { x: x0 + pad, y: cy + fs * 0.62, size: vfs, cls: 'viz-in-value ' + on });
        } else if (mode === 'row') {
          T(r.label, { x: x0 + pad, y: cy, size: fs, cls: 'viz-in-label ' + on, maxW: ib.w - q.vw - pad * 3 });
          T(q.val, { x: x0 + ib.w - pad, y: cy, size: vfs, cls: 'viz-in-value ' + on, anchor: 'end' });
        } else if (mode === 'after' || mode === 'afterLabel') {
          const t1 = ctx.text(ctx.svg, r.label, { x: x0 + w + fs * 0.5, y: cy, size: fs, cls: 'viz-label', keep: false });
          late.push(t1);
          if (mode === 'after') T(q.val, { x: x0 + w + fs * 0.5 + t1.vizW + fs * 0.6, y: cy, size: vfs, cls: 'viz-value' });
        } else if (mode === 'split' || mode === 'label') {
          T(r.label, { x: x0 + pad, y: cy, size: fs, cls: 'viz-in-label ' + on });
          if (mode === 'split') T(q.val, { x: x0 + w + fs * 0.45, y: cy, size: vfs, cls: 'viz-value' });
        } else if (mode === 'clip') T(r.label, { x: x0 + pad, y: cy, size: fs, cls: 'viz-in-label ' + on, maxW: ib.w - pad * 2 });
        if (tag && mode !== 'none') T(tagOf(r), { x: x0 + Math.max(L0, w) + 10, y: y + rh / 2, size: sfs, cls: 'viz-ref-text', maxW: W - (x0 + Math.max(L0, w) + 10) });
        y += rh + gap;
      });
    }
    const t1 = ctx.enter(focusBits.slice(0, 1), { kind: 'grow', axis: 'y', delay: 150, duration: 700 });
    ctx.enter(focusBits.slice(1), { kind: 'fade', delay: t1, duration: 450 });
    ctx.enter(marks, { kind: 'grow', delay: t1 - 250, stagger: Math.min(70, 600 / Math.max(1, marks.length)), duration: 520 });
    ctx.enter(late, { kind: 'fade', delay: t1 + 150, duration: 420 });
  }
});
