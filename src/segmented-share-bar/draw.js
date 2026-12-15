/* 한 줄 비율 막대: 전체를 판 폭 막대 하나로 놓고 몫대로 칸을 나눔. 강조 칸은 위아래로 솟게 키워
   강조 면으로 칠하고 그 안에 몫(%)과 실제 값·분모. 나머지 칸은 안에 이름·몫, 좁은 칸은 아래 지시선 끝에. 킷 v1.1 */
VIZ.define({
  schema: { rows: { min: 1, max: 6, row: { label: 'text', value: 'num+' } } },
  fields: { sub: 'text?' },
  draw(ctx, d) {
    const { W, H } = ctx;
    const fs = ctx.fs(16);
    const rows = d.rows;
    const total = rows.reduce((s, r) => s + r.value, 0);
    if (!total) return ctx.empty('합계가 0');
    const fi = ctx.focus(rows);
    const gap = ctx.clamp(W * 0.004, 3, 6);
    const usable = W - gap * (rows.length - 1);
    const share = (r) => ctx.div(r.value * 100, total);
    const pct = (r) => `${ctx.fmt(share(r), { format: 'percent', digits: share(r) < 1 ? 1 : 0 })}`;
    const inSize = ctx.fs(parseFloat(ctx.css('--in-label-size')) || 16), vs = ctx.fs(inSize * 1.15);
    const rad = parseFloat(ctx.css('--mark-radius')) || 0;

    // 칸 자리와 안에 들어가는지
    let x = 0;
    const segs = rows.map((r, i) => {
      const w = r.value / total * usable;
      const s = { r, i, x, w, f: i === fi };
      x += w + gap;
      const need = Math.max(ctx.measure(r.label, { size: inSize, cls: 'viz-in-label' }), ctx.measure(pct(r), { size: vs, cls: 'viz-in-value' })) + 32;
      s.fits = !s.f && w >= need;
      return s;
    });
    // 강조 칸은 숫자가 들어갈 만큼 넓어야 안에 넣음(아니면 지시선으로)
    const narrow = segs.filter((s) => (s.f ? s.w < fs * 7 : !s.fits) && s.w > 0);
    const levelH = fs * 1.7;
    const calloutH = narrow.length ? fs * 0.9 + levelH * (narrow.length + (segs[fi] && !narrow.includes(segs[fi]) && segs[fi].w < fs * 10 ? 1 : 0)) : 0;
    const ext0 = H * 0.06;
    const bh = ctx.clamp(H - calloutH - ext0 * 2 - fs * 0.5, fs * 3, H * 0.8);
    const ext = Math.min(ext0, bh * 0.12);
    const block = ext * 2 + bh + calloutH;
    const by = Math.max(ext, (H - block) / 2 + ext);
    const bb = by + bh;

    const marks = [], late = [];
    let face = null, num = null, rank = 0;
    segs.forEach((s) => {
      if (s.w <= 0) return;
      if (s.f) {
        face = ctx.focusFill(ctx.svg, { x: s.x, y: by - ext, w: s.w, h: bh + ext * 2, r: rad * 2 }, { dir: 'y' });
        if (!narrow.includes(s)) {
          const sub = d.sub || `${ctx.fmt(s.r.value, { digits: 0 })}, 전체 ${ctx.fmt(total, { digits: 0 })} 가운데`;
          // 칸이 작으면 딸린 글부터 덜어 냄: 이름+딸린 글 → 이름
          for (const o of [{ label: s.r.label, sub }, { label: s.r.label }]) {
            num = ctx.numberIn(ctx.svg, { box: { x: s.x, y: by - ext, w: s.w, h: bh + ext * 2 }, value: share(s.r), unit: '%', digits: 0, ...o, on: face, out: 'none' });
            if (num.g) break;
          }
          if (!num.g) { num = null; narrow.push(s); }
        }
      } else {
        const box = { x: s.x, y: by, w: s.w, h: bh };
        marks.push(ctx.el('rect', { class: ctx.step(rank), x: box.x, y: box.y, width: box.w, height: box.h, rx: rad }));
        if (s.fits) {
          const li = ctx.labelIn(ctx.svg, { box: { x: s.x, y: by, w: s.w, h: Math.min(bh, fs * 6) }, label: s.r.label, value: pct(s.r), step: Math.min(rank, 4) + 1, layout: 'stack', out: 'none' });
          if (li.inside) {
            late.push(li.g);
            // 칸 바닥에 실제 값
            const amt = ctx.fmt(s.r.value, { digits: 0 }), p = ctx.clamp(Math.min(s.w, bh) * 0.25, 6, 16);
            if (bh > fs * 7 && ctx.measure(amt, { size: inSize, cls: 'viz-in-label' }) + p * 2 <= s.w) late.push(ctx.text(ctx.svg, amt, { x: s.x + p, y: bb - p - inSize * 0.5, size: inSize, cls: 'viz-in-label on-s' + (Math.min(rank, 4) + 1), keep: false }));
          } else { li.g.remove(); narrow.push(s); }
        }
        rank += 1;
      }
    });

    // 좁은 칸: 막대 아래 지시선 끝에 이름·몫. 오른쪽 무리는 왼쪽부터 얕게, 왼쪽 무리는 오른쪽부터 얕게
    const list = narrow.slice().sort((a, b) => a.x - b.x);
    const right = list.filter((s) => s.x + s.w / 2 >= W / 2), left = list.filter((s) => s.x + s.w / 2 < W / 2).reverse();
    const callFs = ctx.fs(17);
    [...right, ...left].forEach((s, k) => {
      const cx = s.x + s.w / 2, isR = cx >= W / 2;
      const ty = bb + ext + fs * 0.9 + levelH * (k + 0.5);
      if (ty > H - callFs * 0.5) return;
      const text = `${s.r.label} ${pct(s.r)}`;
      late.push(ctx.callout(ctx.svg, { x: cx, y: bb + (s.f ? ext : 0), tx: cx, ty, text, size: callFs, anchor: isR ? 'end' : 'start', cls: s.f ? 'is-focus' : '', maxW: Math.max(fs * 3, isR ? cx - fs : W - cx - fs), r: 3 }));
    });

    const t0 = face ? ctx.enter(face, { kind: 'grow', axis: 'y', origin: 'center', delay: 150, duration: 600 }) : 0;
    ctx.enter(num && num.g, { kind: 'fade', delay: t0, duration: 450 });
    const t1 = ctx.enter(marks, { kind: 'grow', delay: 250, stagger: 90, duration: 520 });
    ctx.enter(late, { kind: 'fade', delay: Math.max(t0, t1), duration: 400 });
  }
});
