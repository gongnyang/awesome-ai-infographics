/* 기간별 세로 막대: 강조 기간 막대를 넓혀 위쪽 안에 값, 나머지 막대도 위쪽 안에 값·아래쪽 안에 기간 이름. 바깥 축 없음. 킷 v1.1 */
VIZ.define({
  schema: { rows: { min: 2, max: 12, row: { label: 'text', value: 'num' } } },
  fields: { deltaText: 'text?', digits: 'num?' },
  draw(ctx, d) {
    const { W, H } = ctx;
    const rows = d.rows, n = rows.length;
    const fs = ctx.fs(16), vs = ctx.fs(21);
    // 값 표기 자릿수: digits(기본 1)
    const dg = Number.isFinite(d.digits) ? ctx.clamp(Math.round(d.digits), 0, 4) : 1;
    const fi = ctx.focus(rows, d.focus === undefined || d.focus === null || d.focus === '' ? n - 1 : undefined);
    const vals = rows.map((r) => r.value);
    const [lo, hi] = ctx.extent(vals, { zero: true });
    // 폭: 강조 막대는 2.6칸(판 폭 34%까지), 막대 사이 틈은 칸의 14%
    const wf = fi < 0 ? 1 : 2.6;
    let unitW = W / (n - 1 + wf + (n - 1) * 0.14);
    if (fi >= 0 && unitW * wf > W * 0.34 && n > 1) unitW = (W - W * 0.34) / (n - 1 + (n - 1) * 0.14);
    const gap = n > 1 ? unitW * 0.14 : 0;
    const fw = fi < 0 ? unitW : Math.min(unitW * wf, n > 1 ? W * 0.34 : W);
    const used = unitW * (n - (fi < 0 ? 0 : 1)) + (fi < 0 ? 0 : fw) + gap * (n - 1);
    const top = fs * 0.4, bot = H;
    const y = ctx.linear([lo, hi], [bot, top]);
    const y0 = y(0);
    const rad = Math.min(parseFloat(ctx.css('--mark-radius')) || 0, unitW / 4);
    const pad = ctx.clamp(unitW * 0.14, 6, 16);
    const bars = [], late = [];
    let face = null, num = null, fbox = null;
    let xx = Math.max(0, (W - used) / 2), rank = 0;
    const order = rows.map((r, i) => i);
    // 비강조 명도: 강조에서 멀수록 옅게
    const dist = (i) => Math.abs(i - (fi < 0 ? n - 1 : fi));
    order.forEach((i) => {
      const v = vals[i], w = i === fi ? fw : unitW;
      const ya = Math.min(y(v), y0), yb = Math.max(y(v), y0), h = Math.max(v !== 0 ? 2 : 0, yb - ya);
      const box = { x: xx, y: v < 0 ? y0 : y0 - h, w, h };
      const far = v < 0 ? box.y + box.h : box.y, near = v < 0 ? box.y : box.y + box.h, dirS = v < 0 ? -1 : 1;
      if (i === fi) {
        face = ctx.focusFill(ctx.svg, { x: box.x, y: box.y, w: box.w, h: box.h, r: rad * 1.5 }, { dir: 'y' });
        bars.push(face); fbox = box;
      } else {
        const st = Math.min(4, Math.max(0, dist(i) - 1));
        bars.push(ctx.el('rect', { class: ctx.step(st), x: box.x, y: box.y, width: box.w, height: box.h, rx: rad }));
        // 값: 먼 쪽 안, 이름: 가까운 쪽 안. 안 들어가면 뺌
        const on = 'on-s' + (st + 1);
        const vt = ctx.fmt(v, { unit: false, digits: dg });
        const vw = ctx.measure(vt, { size: vs, cls: 'viz-in-value' }), lw = ctx.measure(rows[i].label, { size: fs, cls: 'viz-in-label' });
        const roomV = box.w >= vw + pad * 2 && box.h >= vs * 1.2 + pad * 2;
        const roomL = box.w >= lw + pad * 2 && box.h >= vs * 1.2 + fs * 1.4 + pad * 3;
        if (roomV) late.push(ctx.text(ctx.svg, vt, { x: box.x + pad, y: far + dirS * (pad + vs * 0.55), size: vs, cls: 'viz-in-value ' + on, keep: false }));
        if (roomL) late.push(ctx.text(ctx.svg, rows[i].label, { x: box.x + pad, y: near - dirS * (pad + fs * 0.55), size: fs, cls: 'viz-in-label ' + on, keep: false }));
      }
      xx += w + gap;
      rank += 1;
    });
    // 강조 막대: 위쪽 안에 값, 아래쪽 안에 기간 이름
    if (fbox) {
      const v = vals[fi], prev = fi > 0 ? vals[fi - 1] : null;
      const diff = prev === null ? 0 : v - prev;
      const sub = d.deltaText || (prev === null ? '' : `${rows[fi - 1].label}보다 ${diff >= 0 ? '+' : '−'}${ctx.fmt(Math.abs(diff), { digits: dg })}`);
      const fl = ctx.measure(rows[fi].label, { size: ctx.fs(20), cls: 'viz-in-name' });
      const nameH = ctx.fs(20) * 1.3 + pad * 2;
      const inner = { x: fbox.x, y: fbox.y, w: fbox.w, h: Math.max(0, Math.min(fbox.h - (fl + pad * 2 <= fbox.w ? nameH : 0), fbox.w * 0.95)) };
      if (v >= 0 && inner.h > 0) {
        const base = { box: inner, value: v, digits: dg, unit: d.unit || '', on: face, out: 'none', align: 'bl' };
        // 1. 딸린 글을 숫자 위에 한 덩어리로(안 들어가면 덜어 내지 않고 2로)
        if (sub) { const r = ctx.numberIn(ctx.svg, { ...base, sub, shrink: false }); if (r.g) num = r; }
        // 2. 딸린 글이 한 줄에 안 들어가면 면 안 위쪽에 두 줄까지 접어 놓고, 그 아래 남은 칸에 숫자
        if (!num && sub) {
          const ss = ctx.fs(Math.max(14, ctx.fs(parseFloat(ctx.css('--num-label-size')) || 24) * 0.75));
          const st = { size: ss, cls: 'viz-in-sub' }, mw = fbox.w - pad * 3.2;
          const ls = mw > ss * 2 ? ctx.wrap(sub, mw, st, 2) : [];
          const sh = pad * 1.2 + ls.length * ss * 1.25;
          const rest = { x: inner.x, y: inner.y + sh, w: inner.w, h: Math.max(0, Math.min(fbox.h - (fl + pad * 2 <= fbox.w ? nameH : 0) - sh, inner.h)) };
          if (ls.length && rest.h > 0) {
            const r = ctx.numberIn(ctx.svg, { ...base, box: rest, align: 'tl' });  // 딸린 글 바로 아래에 붙여 한 덩어리로
            if (r.g) {
              const tx = fbox.x + pad * 1.6, ty = fbox.y + pad * 1.2 + ss * 0.6 + (ls.length - 1) * ss * 0.625;
              ctx.text(r.g, sub, { x: tx, y: ty, size: ss, cls: 'viz-in-sub ' + ctx.onClass(face, tx, ty), maxW: mw, lines: 2, keep: false });
              num = r;
              num.block = { x: fbox.x, y: fbox.y, w: fbox.w, h: r.block.y + r.block.h - fbox.y };
            }
          }
        }
        // 3. 숫자만
        if (!num) { const r = ctx.numberIn(ctx.svg, base); if (r.g) num = r; }
      }
      const used2 = num ? num.block.y + num.block.h : fbox.y;
      if (fl + pad * 2 <= fbox.w && fbox.y + fbox.h - nameH >= used2 - 1 && fbox.h >= nameH) {
        const ny = v < 0 ? fbox.y + pad + ctx.fs(20) * 0.55 : fbox.y + fbox.h - pad - ctx.fs(20) * 0.55;
        late.push(ctx.text(ctx.svg, rows[fi].label, { x: fbox.x + pad * 1.6, y: ny, size: ctx.fs(20), cls: 'viz-in-name on-focus', keep: false }));
      } else if (!num) {
        // 강조 막대가 너무 짧으면 값만 막대 위에
        const t = ctx.text(ctx.svg, ctx.fmt(v, { digits: dg }), { x: fbox.x + fbox.w / 2, y: (v < 0 ? fbox.y + fbox.h + vs * 0.8 : fbox.y - vs * 0.8), size: vs, cls: 'viz-value is-focus', anchor: 'middle', maxW: fbox.w + gap });
        late.push(t);
      }
    }
    // 등장: 막대 → 강조 숫자 → 나머지 글자
    const grown = ctx.enter(bars, { kind: 'grow', axis: 'y', delay: 150, stagger: Math.min(90, 700 / n), duration: 600 });
    ctx.enter(num && num.g, { kind: 'fade', delay: grown - 150, dy: 10, duration: 450 });
    ctx.enter(late, { kind: 'fade', delay: grown, duration: 400 });
  }
});
