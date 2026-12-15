/* 칸반: 상태 열마다 머리(이름·카드 수)와 카드 더미. 카드가 쌓인 병목 열 하나는 넓은 기둥 전체를 강조 면으로 칠해
   위에 큰 카드 수와 평균 대기, 아래에 그 열 카드를 두 줄로 빽빽이 채움. 나머지 열은 얇은 카드 목록. 킷 v1.2 */
VIZ.define({
  schema: { rows: { min: 1, max: 40, row: { label: 'text', col: 'text', tag: 'text?', days: 'num?' } } },
  fields: { cols: 'list?', sub: 'text?' },
  draw(ctx, d) {
    const { W, H } = ctx;
    if (W < 200 || H < 140) return ctx.empty('그릴 자리가 너무 좁음');
    const unit = d.unit === undefined || d.unit === null ? '장' : String(d.unit);
    const narrow = ctx.narrow, fs = ctx.fs(16);

    // 열: cols 순서, 없으면 처음 나온 순서. 6열까지
    const order = [];
    (Array.isArray(d.cols) ? d.cols : []).forEach((c) => {
      if ((typeof c === 'string' || typeof c === 'number') && String(c) && !order.includes(String(c))) order.push(String(c));
    });
    d.rows.forEach((r) => { const c = String(r.col); if (!order.includes(c)) order.push(c); });
    const cols = order.slice(0, 6).map((c) => ({ label: c, cards: [] }));
    let lost = 0;
    d.rows.forEach((r) => {
      const c = cols.find((x) => x.label === String(r.col));
      if (!c) { lost += 1; return; }
      c.cards.push({ label: String(r.label), tag: r.tag === undefined ? '' : String(r.tag), days: typeof r.days === 'number' && isFinite(r.days) ? r.days : null });
    });
    cols.forEach((c) => { c.value = c.cards.length; });
    if (!cols.length) return ctx.empty('열이 없음');
    const fi = ctx.focus(cols, undefined, { fallback: 'max' });

    // 가로: 강조 열은 넓게
    const n = cols.length, gx = ctx.clamp(W * 0.018, 10, 24);
    const fw = fi < 0 ? 1 : narrow ? 1.45 : 1.75;
    const u = (W - gx * (n - 1)) / (n - 1 + fw);
    let x = 0;
    cols.forEach((c, i) => { c.x = x; c.w = u * (i === fi ? fw : 1); x += c.w + gx; });

    const rad = parseFloat(ctx.css('--mark-radius')) || 0;
    const cr = Math.max(4, rad);
    const headH = fs * (narrow ? 2.2 : 2.6);
    const g = ctx.clamp(H * 0.016, 5, 10);
    const ts = ctx.fs(14), ls = fs;
    const cardH = (two) => (two ? ls * 1.3 + ts * 1.25 + ctx.clamp(ls * 0.75, 8, 14) * 2 : ls * 1.35 + ctx.clamp(ls * 0.6, 7, 12) * 2);

    // 카드 한 장: 이름 한 줄 + 꼬리표·일수 한 줄
    const card = (parent, b, cd, cls, ink, tick) => {
      const gc = ctx.el('g', null, parent);
      ctx.el('rect', { class: cls, x: b.x, y: b.y, width: b.w, height: b.h, rx: cr }, gc);
      const pad = ctx.clamp(b.w * 0.07, 8, 14);
      const two = b.h >= cardH(true) - 1 && (cd.tag || cd.days !== null);
      const cy0 = two ? b.y + b.h / 2 - ts * 0.62 : b.y + b.h / 2;
      const dTxt = cd.days !== null ? `${ctx.fmt(Math.max(0, cd.days), { unit: false, digits: 0 })}일` : '';
      const one = !two && dTxt && b.w >= fs * 9;
      const dw1 = one ? ctx.measure(dTxt, { size: ts, cls: 'viz-in-value' }) + pad : 0;
      ctx.text(gc, cd.label, { x: b.x + pad, y: cy0, size: ls, cls: 'viz-in-label ' + ink, maxW: b.w - pad * 2 - dw1, keep: false });
      if (one) ctx.text(gc, dTxt, { x: b.x + b.w - pad, y: cy0, size: ts, cls: 'viz-in-value ' + ink, anchor: 'end', keep: false });
      if (two) {
        const yy = cy0 + ls * 0.6 + ts * 0.75;
        const dw = dTxt ? ctx.measure(dTxt, { size: ts, cls: 'viz-in-value' }) : 0;
        if (cd.tag) ctx.text(gc, cd.tag, { x: b.x + pad, y: yy, size: ts, cls: tick, maxW: b.w - pad * 3 - dw, keep: false });
        if (dTxt) ctx.text(gc, dTxt, { x: b.x + b.w - pad, y: yy, size: ts, cls: 'viz-in-value ' + ink, anchor: 'end', keep: false });
      }
      return gc;
    };

    const heads = [], piles = [], late = [];
    let face = null, num = null;
    cols.forEach((c, i) => {
      if (i === fi) return;
      // 머리: 이름은 왼쪽, 카드 수는 오른쪽
      const hg = ctx.el('g');
      const vs = ctx.fs(narrow ? 20 : 22);
      const cnt = ctx.fmt(c.value, { unit: false, digits: 0 });
      const cw = ctx.measure(cnt, { size: vs, cls: 'viz-value' });
      ctx.text(hg, c.label, { x: c.x, y: headH * 0.45, size: ctx.fs(18), cls: 'viz-label is-focus', maxW: c.w - cw - fs * 0.8, weight: 700, keep: false });
      ctx.text(hg, cnt, { x: c.x + c.w, y: headH * 0.45, size: vs, cls: 'viz-value', anchor: 'end', keep: false });
      heads.push(hg);
      // 카드: 높이는 판을 따라, 안 들어가면 「외 n장」
      const avail = H - headH - g;
      let h = Math.min(cardH(true), (avail - g * (c.value - 1)) / Math.max(1, c.value));
      let k = c.value;
      const hmin = cardH(false);
      if (h < hmin) { h = hmin; k = Math.max(0, Math.floor((avail - ts * 1.8 + g) / (h + g))); }
      const pg = ctx.el('g');
      c.cards.slice(0, k).forEach((cd, j) => {
        const st = 3 + (j % 2);
        card(pg, { x: c.x, y: headH + g + j * (h + g), w: c.w, h }, cd, ctx.step(st - 1), 'on-s' + st, 'viz-in-label on-s' + st);
      });
      if (k < c.value) ctx.text(pg, `외 ${c.value - k}${unit}`, { x: c.x, y: H - ts * 0.8, size: ts, cls: 'viz-tick', maxW: c.w, keep: false });
      piles.push(pg);
    });

    // 병목 열: 기둥 전체가 강조 면. 위에 카드 수, 아래에 카드 더미
    if (fi >= 0) {
      const c = cols[fi];
      const box = { x: c.x, y: 0, w: c.w, h: H, r: Math.max(cr * 2, 8) };
      face = ctx.focusFill(ctx.svg, box, { dir: 'y' });
      const dd = c.cards.map((cd) => cd.days).filter((v) => v !== null);
      const avg = dd.length ? ctx.fmt(dd.reduce((s, v) => s + v, 0) / dd.length, { unit: false, digits: 1 }) : '';
      const sub = d.sub !== undefined && d.sub !== null ? String(d.sub) : avg ? `평균 대기 ${avg}일` : '';
      const pad = ctx.clamp(c.w * 0.06, 10, 22);
      const nh = ctx.clamp(H * (narrow ? 0.42 : 0.36), fs * 4.5, H * 0.5);
      const nb = { x: c.x, y: 0, w: c.w, h: nh };
      for (const t of [{ label: c.label, sub }, { label: c.label }, {}, { min: ctx.fs(24) }]) {
        num = ctx.numberIn(ctx.svg, { box: nb, value: c.value, unit, digits: 0, on: face, out: 'none', align: 'tl', ...t });
        if (num.g) break;
      }
      if (!num.g) { num = null; ctx.text(ctx.svg, `${c.label} ${c.value}${unit}`, { x: c.x + pad, y: fs * 1.2, size: fs, cls: 'viz-in-name on-focus', maxW: c.w - pad * 2 }); }
      // 카드: 넓으면 두 줄 기둥
      const y0 = (num && num.block ? num.block.y + num.block.h : nh * 0.6) + pad * 0.9;
      const area = { x: c.x + pad, y: y0, w: c.w - pad * 2, h: H - y0 - pad };
      const m = area.w >= fs * 20 ? 2 : 1;
      const cw = (area.w - g * (m - 1)) / m;
      const hmin = Math.max(ls * 1.55, cardH(false) * 0.62);
      let rowsN = Math.ceil(c.value / m);
      let h = Math.min(cardH(true), (area.h - g * (rowsN - 1)) / Math.max(1, rowsN));
      let k = c.value;
      if (h < hmin) { h = hmin; rowsN = Math.max(0, Math.floor((area.h - ts * 1.6 + g) / (h + g))); k = Math.min(c.value, rowsN * m); }
      // 강조 면 위 카드 칠(--dot-on)이 불투명한 밝은 색인 테마는 어두운 글자
      const ink = /^#/.test(ctx.css('--dot-on')) ? 'on-focus on-hi' : 'on-focus';
      const pg = ctx.el('g');
      c.cards.slice(0, k).forEach((cd, j) => {
        const col = j % m, row = Math.floor(j / m);
        card(pg, { x: area.x + col * (cw + g), y: area.y + row * (h + g), w: cw, h }, cd, 'viz-dot-on', ink, 'viz-in-sub ' + ink);
      });
      if (k < c.value && area.h > ts * 1.6) ctx.text(pg, `외 ${c.value - k}${unit}`, { x: area.x, y: H - pad - ts * 0.4, size: ts, cls: 'viz-in-sub on-focus', keep: false });
      late.push(pg);
    }
    if (lost) late.push(ctx.text(ctx.svg, `다른 열 카드 ${lost}${unit}`, { x: W, y: H - ts * 0.7, size: ts, cls: 'viz-tick', anchor: 'end' }));

    const t0 = ctx.enter(face, { kind: 'grow', axis: 'y', delay: 100, duration: 650 });
    ctx.enter(num && num.g, { kind: 'fade', delay: Math.max(0, t0 - 200), duration: 450 });
    ctx.enter(heads, { kind: 'fade', delay: 0, stagger: 60, duration: 400 });
    ctx.enter(piles, { kind: 'fade', dy: 10, delay: 250, stagger: 90, duration: 500 });
    ctx.enter(late, { kind: 'fade', dy: 10, delay: Math.max(0, t0), duration: 500 });
  }
});
