/* 인구 피라미드: 가운데 나이 구간 열, 왼쪽·오른쪽으로 두 집단 막대(같은 눈금). 강조 구간 줄을 두껍게 키우고
   그 줄의 강조 쪽 막대를 강조 면으로 칠해 막대 끝 안에 값. 맞은편 막대는 같은 줄 두께로 옅게, 나머지는 막대 안 값. 킷 v1.2 */
VIZ.define({
  schema: { rows: { min: 2, max: 12, row: { label: 'text', left: 'num', right: 'num' } } },
  fields: { leftName: 'text?', rightName: 'text?', focusSide: 'text?' },
  draw(ctx, d) {
    const { W, H } = ctx;
    const fs = ctx.fs(16), hs = ctx.fs(18);
    const unit = d.unit || '';
    const rows = d.rows.map((r) => ({ label: r.label, left: Math.max(0, r.left), right: Math.max(0, r.right) }));
    const n = rows.length;
    // 강조 쪽: focusSide 'left'|'right', 없으면 가장 큰 값이 있는 쪽
    const maxL = Math.max(...rows.map((r) => r.left)), maxR = Math.max(...rows.map((r) => r.right));
    const side = d.focusSide === 'left' || d.focusSide === 'right' ? d.focusSide : (maxL > maxR ? 'left' : 'right');
    const fi = ctx.focus(rows, undefined, { by: side, fallback: 'max' });
    const totL = rows.reduce((s, r) => s + r.left, 0), totR = rows.reduce((s, r) => s + r.right, 0);
    const tot = totL + totR;
    const leftName = d.leftName || '왼쪽', rightName = d.rightName || '오른쪽';

    // 판 나눔: 위 집단 이름 줄, 가운데 나이 열, 양쪽 막대
    const midW = ctx.clamp(Math.max(...rows.map((r, i) => ctx.measure(r.label, { size: i === fi ? hs : fs, cls: 'viz-label' }))) + fs * 1.4, fs * 4, W * 0.2);
    const sideW = (W - midW) / 2;
    const cxL = sideW, cxR = sideW + midW;
    const max = d.max > 0 ? d.max : (Math.max(maxL, maxR) || 1);
    const len = (v) => Math.max(v > 0 ? 2 : 0, Math.min(v, max) / max * sideW);
    const headH = hs * 2.2;
    const bandTop = headH, bandH = H - headH;
    const gap = ctx.clamp(bandH * 0.02, 4, 10);
    const fh = fi < 0 ? 0 : ctx.clamp(bandH * 0.42, 64, 260);
    const rest = fi < 0 ? n : n - 1;
    const rh = rest ? Math.min(64, (bandH - fh - gap * (n - 1)) / rest) : 0;
    const used = fh + rh * rest + gap * (n - 1);
    const rad = Math.min(parseFloat(ctx.css('--mark-radius')) || 0, 8);
    let y = bandTop + Math.max(0, (bandH - used) / 2);

    const bars = [], barsL = [], late = [];
    let face = null, num = null, rank = 0;
    // 막대 상자: 왼쪽은 가운데 열 왼끝에서 왼쪽으로, 오른쪽은 오른끝에서 오른쪽으로
    const boxOf = (s, v, yy, h) => (s === 'left' ? { x: cxL - len(v), y: yy, w: len(v), h } : { x: cxR, y: yy, w: len(v), h });
    rows.forEach((r, i) => {
      const focus = i === fi, h = focus ? fh : rh, cy = y + h / 2;
      late.push(ctx.text(ctx.svg, r.label, { x: sideW + midW / 2, y: cy, size: focus ? hs : fs, cls: focus ? 'viz-label is-focus' : 'viz-label', anchor: 'middle', maxW: midW - fs * 0.6, keep: false }));
      ['left', 'right'].forEach((s) => {
        const v = r[s], b = boxOf(s, v, y, h);
        if (focus && s === side) {
          face = ctx.focusFill(ctx.svg, { ...b, r: rad * 1.5 }, { dir: 'x' });
          (s === 'left' ? barsL : bars).push(face);
          const sub = tot > 0 ? `전체 ${ctx.fmt(tot, { unit, digits: 0 })} 가운데 ${ctx.fmt(ctx.div(v * 100, tot), { format: 'percent', digits: 0 })}` : undefined;
          const label = `${r.label} ${s === 'left' ? leftName : rightName}`;
          const al = s === 'left' ? 'bl' : 'br';
          for (const o of [{ label, sub }, { label }, {}]) {
            const res = ctx.numberIn(ctx.svg, { box: b, value: v, digits: 0, unit, on: face, align: al, out: 'none', ...o });
            if (res.g) { num = res; break; }
          }
          if (!num) late.push(ctx.labelIn(ctx.svg, { box: b, value: v, digits: 0, unit, step: 1, out: 'none' }).g);
          return;
        }
        // 강조 줄의 맞은편 막대는 같은 두께, 나머지는 줄 높이의 막대
        const st = focus ? 1 : Math.min(rank, 3) + 1;
        (s === 'left' ? barsL : bars).push(ctx.el('rect', { class: ctx.step(st), x: b.x, y: b.y, width: b.w, height: b.h, rx: rad }));
        const vt = ctx.fmt(v, { unit, digits: 0 });
        const vs = focus ? hs : fs;
        const vw = ctx.measure(vt, { size: vs, cls: 'viz-in-value' }), pad = ctx.clamp(h * 0.25, 6, 14);
        const on = 'on-s' + (st + 1);
        if (b.w >= vw + pad * 2 && h >= vs * 1.3) {
          // 막대 끝 안
          late.push(ctx.text(ctx.svg, vt, { x: s === 'left' ? b.x + pad : b.x + b.w - pad, y: cy, size: vs, cls: 'viz-in-value ' + on, anchor: s === 'left' ? 'start' : 'end', keep: false }));
        } else if (h >= vs * 1.2) {
          // 짧은 막대: 끝 바로 바깥(판 안에 들 때만)
          const ox = s === 'left' ? b.x - fs * 0.4 : b.x + b.w + fs * 0.4;
          if ((s === 'left' && ox - vw >= 0) || (s === 'right' && ox + vw <= W)) late.push(ctx.text(ctx.svg, vt, { x: ox, y: cy, size: vs, cls: 'viz-value', anchor: s === 'left' ? 'end' : 'start', keep: false }));
        }
      });
      if (!focus) rank += 1;
      y += h + gap;
    });

    // 집단 이름: 양쪽 위, 가운데 열 쪽 끝에 붙여 합계와 함께
    const nm = (name, t) => (t > 0 ? `${name} ${ctx.fmt(t, { unit, digits: 0 })}` : name);
    late.push(ctx.text(ctx.svg, nm(leftName, totL), { x: cxL - fs * 0.2, y: hs * 0.8, size: hs, cls: side === 'left' ? 'viz-label is-focus' : 'viz-label', anchor: 'end', maxW: sideW - fs, keep: false }));
    late.push(ctx.text(ctx.svg, nm(rightName, totR), { x: cxR + fs * 0.2, y: hs * 0.8, size: hs, cls: side === 'right' ? 'viz-label is-focus' : 'viz-label', anchor: 'start', maxW: sideW - fs, keep: false }));

    // 등장: 막대(가운데에서 바깥으로) → 숫자 → 글자
    const stg = Math.min(60, 600 / Math.max(1, n));
    const grown = ctx.enter(bars, { kind: 'grow', delay: 150, stagger: stg, duration: 560 });
    ctx.enter(barsL, { kind: 'grow', delay: 150, stagger: stg, duration: 560 });
    barsL.forEach((b) => { b.style.transformOrigin = '100% 50%'; });
    ctx.enter(num && num.g, { kind: 'fade', delay: grown - 150, dy: 10, duration: 450 });
    ctx.enter(late, { kind: 'fade', delay: grown - 150, duration: 400 });
  }
});
