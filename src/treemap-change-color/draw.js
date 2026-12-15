/* 증감 트리맵: 칸 넓이는 올해 규모, 칸 색은 전년 대비 증감. 줄어든 칸은 강조색을 옅게 깐 면(많이 줄수록 진하게),
   늘어난 칸은 회색 단계(많이 늘수록 진하게). 큰 칸(규모 상위 절반) 가운데 가장 크게 줄어든 칸 하나를 강조 면으로 칠해
   그 안에 이름 아래 증감률. 나머지 칸은 안에 이름과 증감률. 이름이 안 들어가는 작은 칸은 끝에서부터 「그 밖 n개」로 묶음. 킷 v1.2 */
VIZ.define({
  schema: { rows: { min: 1, max: 24, row: { label: 'text', value: 'num+', change: 'num' } } },
  fields: { sub: 'text?' },
  draw(ctx, d) {
    const { W, H } = ctx;
    if (W < 40 || H < 40) return ctx.empty('그릴 자리가 너무 좁음');
    // 전년 대비 -100% 이하는 전년 값이 정의되지 않으므로 뺌
    let rows = d.rows.filter((r) => r.value > 0 && r.change > -100).map((r, i) => ({ ...r, i })).sort((a, b) => b.value - a.value || a.i - b.i);
    const total = rows.reduce((s, r) => s + r.value, 0);
    if (!rows.length || !total) return ctx.empty('합계가 0이라 칸을 나눌 수 없음');
    const inSize = parseFloat(ctx.css('--in-label-size')) || 16;
    const unit = d.unit || '';

    // 강조: focus가 있으면 그 칸, 없으면 규모 상위 절반 가운데 가장 크게 줄어든 칸
    let fi = d.focus === undefined || d.focus === null || d.focus === '' ? -1 : ctx.focus(rows, undefined, { fallback: 'none' });
    if (fi < 0) {
      const big = Math.max(1, Math.ceil(rows.length / 2));
      rows.slice(0, big).forEach((r, k) => { if (r.change < 0 && (fi < 0 || r.change < rows[fi].change)) fi = k; });
      if (fi < 0) fi = ctx.focus(rows, 'min', { by: 'change', fallback: 'none' });
    }

    // squarified: 짧은 변을 따라 한 줄씩, 가장 길쭉한 칸이 나빠지기 직전까지 줄에 넣음
    const worst = (row, side) => {
      const s = row.reduce((a, b) => a + b, 0), mx = Math.max(...row), mn = Math.min(...row);
      return Math.max(side * side * mx / (s * s), (s * s) / (side * side * mn));
    };
    const squarify = (list) => {
      const sum = list.reduce((a, r) => a + r.value, 0);
      const areas = list.map((r) => r.value / sum * W * H);
      const cells = [];
      let x = 0, y = 0, w = W, h = H, i = 0;
      while (i < list.length) {
        const side = Math.min(w, h);
        let row = [areas[i]], j = i + 1, wr = worst(row, side);
        while (j < list.length) { const nr = row.concat(areas[j]), nw = worst(nr, side); if (nw > wr) break; row = nr; wr = nw; j += 1; }
        const s = row.reduce((a, b) => a + b, 0), last = j >= list.length;
        if (w >= h) {
          const cw = last ? w : s / h; let yy = y;
          row.forEach((a, k) => { const hh = k === row.length - 1 ? y + h - yy : a / s * h; cells[i + k] = { x, y: yy, w: cw, h: hh }; yy += hh; });
          x += cw; w -= cw;
        } else {
          const rh = last ? h : s / w; let xx = x;
          row.forEach((a, k) => { const ww = k === row.length - 1 ? x + w - xx : a / s * w; cells[i + k] = { x: xx, y, w: ww, h: rh }; xx += ww; });
          y += rh; h -= rh;
        }
        i = j;
      }
      return cells;
    };
    const gap = ctx.clamp(Math.min(W, H) * 0.007, 2, 5);
    const inset = (c) => ({
      x: c.x + (c.x > 0.5 ? gap / 2 : 0), y: c.y + (c.y > 0.5 ? gap / 2 : 0),
      w: c.w - (c.x > 0.5 ? gap / 2 : 0) - (c.x + c.w < W - 0.5 ? gap / 2 : 0),
      h: c.h - (c.y > 0.5 ? gap / 2 : 0) - (c.y + c.h < H - 0.5 ? gap / 2 : 0)
    });
    const sizeOf = (b) => ctx.clamp(Math.min(b.w, b.h) * 0.11, inSize, inSize * 1.3);
    const chg = (c) => ctx.fmt(Math.abs(c), { format: 'percent', digits: 1 });
    // 칸 안에 이름과 증감률이 들어가는지(한 줄씩 쌓기)
    const fitsBoth = (c, r) => {
      const b = inset(c), size = ctx.fs(sizeOf(b)), vs = ctx.fs(size * 1.15), pad = ctx.clamp(Math.min(b.w, b.h) * 0.25, 6, 16);
      const lw = ctx.measure(r.label, { size, cls: 'viz-in-label' }), vw = ctx.measure('+' + chg(r.change), { size: vs, cls: 'viz-in-value' });
      const stack = b.h >= size * 1.3 + vs * 1.3 + pad * 1.4 && b.w >= Math.max(lw, vw) + pad * 2;
      return stack || (b.h >= vs * 1.35 && b.w >= lw + vw + pad * 3 + size * 0.6);
    };
    // 묶음: 작은 칸을 끝에서부터 묶음. 증감은 전년 값 합으로 다시 계산(단순 평균 아님)
    const base = rows;
    const plan = (m) => {
      if (m < 2) return { list: base, cells: squarify(base) };
      const small = base.slice(base.length - m);
      const now = small.reduce((a, r) => a + r.value, 0), prev = small.reduce((a, r) => a + r.value / (1 + r.change / 100), 0);
      const list = base.slice(0, base.length - m).concat({ label: `그 밖 ${m}개`, value: now, change: ctx.div((now - prev) * 100, prev), members: small, other: true });
      return { list, cells: squarify(list) };
    };
    const maxM = fi >= 0 ? base.length - 1 - fi : base.length - 1;
    let P = plan(0);
    for (let m = 2; m <= maxM; m++) {
      if (P.list.every((r, k) => k === fi || fitsBoth(P.cells[k], r))) break;
      P = plan(m);
    }
    rows = P.list;
    const cells = P.cells;

    // 색 단계: 줄어든 칸은 강조색을 옅게(불투명도 0.2-0.55, 많이 줄수록 진함), 늘어난 칸은 회색 s3(많이 늚)-s5(거의 그대로)
    const maxDown = Math.max(1e-9, ...rows.map((r) => -r.change));
    const maxUp = Math.max(1e-9, ...rows.map((r) => r.change));
    const rad = parseFloat(ctx.css('--mark-radius')) || 0;

    const marks = [], late = [];
    let face = null, num = null;
    rows.forEach((r, k) => {
      const b = inset(cells[k]);
      if (b.w <= 0.5 || b.h <= 0.5) return;
      if (k === fi) {
        face = ctx.focusFill(ctx.svg, { ...b, r: rad * 2 }, { dir: 'x' });
        const sub = d.sub || `매출 ${ctx.fmt(r.value, { digits: 0, unit })} · 전년 대비`;
        const base0 = { box: b, value: r.change, digits: 1, unit: '%', sign: true, on: face, out: 'none', align: 'bl' };
        num = ctx.numberIn(ctx.svg, { ...base0, label: r.label, sub });
        if (!num.g) num = ctx.numberIn(ctx.svg, { ...base0, min: ctx.fs(20) });
        if (!num.g) num = null;
        return;
      }
      let rect, st;
      if (r.change < 0) {
        rect = ctx.el('rect', { class: 'viz-mark is-focus', x: b.x, y: b.y, width: b.w, height: b.h, rx: rad });
        rect.style.opacity = String(0.2 + 0.35 * Math.min(1, -r.change / maxDown));
        st = 4;   // 옅게 깐 강조색 위 글자는 바탕 글자색 단계(on-s5 = 바탕 글자색)
      } else {
        st = 2 + Math.min(2, Math.floor((1 - Math.min(1, r.change / maxUp)) * 3));
        rect = ctx.el('rect', { class: ctx.step(st), x: b.x, y: b.y, width: b.w, height: b.h, rx: rad });
      }
      const tip = r.other ? r.members.map((m) => `${m.label} ${m.change >= 0 ? '+' : '−'}${chg(m.change)}`).join(', ') : `${r.label} ${ctx.fmt(r.value, { digits: 0, unit })}`;
      ctx.el('title', null, rect).textContent = `${tip} (전년 대비 ${r.change >= 0 ? '+' : '−'}${chg(r.change)})`;
      marks.push(rect);
      // 칸 안 왼쪽 위: 이름과 증감률 → 이름 두 줄과 증감률 → 한 줄 → 증감률만
      const size = sizeOf(b);
      const common = { box: b, value: r.change, unit: '%', sign: true, digits: 1, step: st + 1, size, out: 'none' };
      const tries = [
        { label: r.label, layout: 'stack' },
        { label: r.label, layout: 'stack', lines: 2 },
        { label: r.label, layout: 'row' },
        { layout: 'stack' }
      ];
      for (const o of tries) {
        const li = ctx.labelIn(ctx.svg, { ...common, ...o });
        if (li.inside) { late.push(li.g); break; }
        li.g.remove();
      }
    });

    // 등장: 강조 면 → 숫자 → 다른 칸 → 글자
    const t0 = face ? ctx.enter(face, { kind: 'fade', delay: 100, duration: 600 }) : 0;
    ctx.enter(num && num.g, { kind: 'fade', delay: Math.max(0, t0 - 150), dy: 8, duration: 450 });
    const t1 = ctx.enter(marks, { kind: 'fade', delay: 250, stagger: Math.min(50, 800 / Math.max(1, marks.length)), duration: 420 });
    ctx.enter(late, { kind: 'fade', delay: Math.max(t0, t1) - 150, duration: 400 });
  }
});
