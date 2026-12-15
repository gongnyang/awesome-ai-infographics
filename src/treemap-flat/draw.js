/* 한 단 트리맵: 범주를 값 큰 순서로 정사각에 가깝게 나눠 판 전체를 채움(squarified). 결론 칸은 강조 면으로 칠해 그 안에 값과 몫,
   나머지 칸은 큰 칸일수록 진하게 칠하고 칸 안 왼쪽 위에 이름과 값. 이름이 안 들어가는 작은 칸은 끝에서부터 「그 밖 n개」 한 칸으로 묶음. 킷 v1.2 */
VIZ.define({
  schema: { rows: { min: 1, max: 30, row: { label: 'text', value: 'num+' } } },
  fields: { sub: 'text?' },
  draw(ctx, d) {
    const { W, H } = ctx;
    let rows = d.rows.filter((r) => r.value > 0).map((r, i) => ({ ...r, i })).sort((a, b) => b.value - a.value || a.i - b.i);
    const total = rows.reduce((s, r) => s + r.value, 0);
    if (!total) return ctx.empty('합계가 0이라 칸을 나눌 수 없음');
    if (W < 40 || H < 40) return ctx.empty('그릴 자리가 너무 좁음');
    const inSize = parseFloat(ctx.css('--in-label-size')) || 16;
    let fi = ctx.focus(rows);

    // squarified: 짧은 변을 따라 한 줄씩 쌓고, 가장 길쭉한 칸이 나빠지기 직전까지 줄에 넣음
    const worst = (row, side) => {
      const s = row.reduce((a, b) => a + b, 0), mx = Math.max(...row), mn = Math.min(...row);
      return Math.max(side * side * mx / (s * s), (s * s) / (side * side * mn));
    };
    const squarify = (list) => {
      const cells = [];
      let x = 0, y = 0, w = W, h = H, i = 0;
      const areas = list.map((r) => r.value / total * W * H);
      while (i < list.length) {
        const side = Math.min(w, h);
        let row = [areas[i]], j = i + 1, wr = worst(row, side);
        while (j < list.length) { const nr = row.concat(areas[j]), nw = worst(nr, side); if (nw > wr) break; row = nr; wr = nw; j += 1; }
        const s = row.reduce((a, b) => a + b, 0);
        if (j >= list.length) {  // 마지막 줄은 남은 자리를 그대로 나눔(반올림 틈 없게)
          if (w >= h) { let yy = y; row.forEach((a, k) => { const hh = k === row.length - 1 ? y + h - yy : a / s * h; cells[i + k] = { x, y: yy, w, h: hh }; yy += hh; }); }
          else { let xx = x; row.forEach((a, k) => { const ww = k === row.length - 1 ? x + w - xx : a / s * w; cells[i + k] = { x: xx, y, w: ww, h }; xx += ww; }); }
        } else if (w >= h) {
          const cw = s / h; let yy = y;
          row.forEach((a, k) => { const hh = a / cw; cells[i + k] = { x, y: yy, w: cw, h: hh }; yy += hh; });
          x += cw; w -= cw;
        } else {
          const rh = s / w; let xx = x;
          row.forEach((a, k) => { const ww = a / rh; cells[i + k] = { x: xx, y, w: ww, h: rh }; xx += ww; });
          y += rh; h -= rh;
        }
        i = j;
      }
      return cells;
    };
    // 이름이 칸에 들어가는지(한 줄, 또는 어절로 두 줄)
    const gap = ctx.clamp(Math.min(W, H) * 0.008, 2, 5);
    const inset = (c) => ({ x: c.x + (c.x > 0.5 ? gap / 2 : 0), y: c.y + (c.y > 0.5 ? gap / 2 : 0), w: c.w - (c.x > 0.5 ? gap / 2 : 0) - (c.x + c.w < W - 0.5 ? gap / 2 : 0), h: c.h - (c.y > 0.5 ? gap / 2 : 0) - (c.y + c.h < H - 0.5 ? gap / 2 : 0) });
    const sizeOf = (b) => ctx.clamp(Math.min(b.w, b.h) * 0.11, inSize, inSize * 1.35);
    // labelIn 과 같은 기준으로 이름이 칸에 들어가는지(한 줄, 또는 어절로 두 줄)
    const nameFits = (c, label) => {
      const b = inset(c), size = ctx.fs(sizeOf(b)), vs = ctx.fs(size * 1.15), pad = ctx.clamp(Math.min(b.w, b.h) * 0.25, 6, 16);
      const st = { size, cls: 'viz-in-label' };
      if (b.h >= vs * 1.35 && b.w >= ctx.measure(label, st) + pad * 3) return true;
      if (b.w < size * 2 || label.split(/\s+/).some((wd) => ctx.measure(wd, st) > b.w - pad * 2)) return false;
      const two = ctx.wrap(label, b.w - pad * 2, st, 2);
      return !two.some((l) => /…$/.test(l)) && b.h >= pad * 1.4 + size * 1.25 * two.length;
    };
    // 이름이 안 들어가는 작은 칸은 끝에서부터 묶어 「그 밖 n개」 한 칸으로. 강조 칸과 그 앞은 묶지 않음
    const base = rows;
    const plan = (m) => {
      if (m < 2) return { list: base, cells: squarify(base) };
      const small = base.slice(base.length - m);
      const list = base.slice(0, base.length - m).concat({ label: `그 밖 ${m}개`, value: small.reduce((a, r) => a + r.value, 0), members: small, other: true });
      return { list, cells: squarify(list) };
    };
    const maxM = fi >= 0 ? base.length - 1 - fi : base.length - 1;
    let P = plan(0);
    for (let m = 2; m <= maxM; m++) {
      if (P.list.every((r, k) => k === fi || nameFits(P.cells[k], r.label))) break;
      P = plan(m);
    }
    rows = P.list;
    const cells = P.cells;

    const rad = parseFloat(ctx.css('--mark-radius')) || 0;
    const nRest = rows.length - (fi >= 0 ? 1 : 0);
    const share = (r) => ctx.div(r.value * 100, total);

    const marks = [], late = [];
    let face = null, num = null, rank = 0;
    rows.forEach((r, k) => {
      const b = inset(cells[k]);
      if (b.w <= 0.5 || b.h <= 0.5) return;
      if (k === fi) {
        face = ctx.focusFill(ctx.svg, { ...b, r: rad * 2 }, { dir: 'x' });
        const sub = d.sub || `전체의 ${ctx.fmt(share(r), { format: 'percent', digits: share(r) < 10 ? 1 : 0 })}`;
        num = ctx.numberIn(ctx.svg, { box: b, value: r.value, digits: 0, unit: d.unit || '', label: r.label, sub, on: face, out: 'none' });
        if (!num.g) num = ctx.numberIn(ctx.svg, { box: b, value: r.value, digits: 0, unit: d.unit || '', label: r.label, on: face, out: 'none', min: ctx.fs(20) });
        if (!num.g) { num = null; late.push(ctx.text(ctx.svg, r.label, { x: b.x + 8, y: b.y + inSize, size: ctx.fs(inSize), cls: 'viz-in-name ' + ctx.onClass(face, b.x, b.y), maxW: b.w - 12, keep: false })); }
        return;
      }
      // 큰 칸일수록 진하게: 순위를 5단으로 나눔
      const st = r.other ? 4 : Math.min(4, Math.floor(rank * 5 / Math.max(1, nRest)));
      rank += 1;
      const rect = ctx.el('rect', { class: ctx.step(st), x: b.x, y: b.y, width: b.w, height: b.h, rx: rad });
      ctx.el('title', null, rect).textContent = r.other ? r.members.map((m) => `${m.label} ${ctx.fmt(m.value, { digits: 0 })}`).join(', ') : `${r.label} ${ctx.fmt(r.value, { digits: 0 })}`;
      marks.push(rect);
      // 칸 안 왼쪽 위: 이름과 값 → 이름 두 줄과 값 → 이름만
      const size = sizeOf(b);
      const tries = [
        { label: r.label, value: r.value, layout: 'stack' },
        { label: r.label, value: r.value, layout: 'stack', lines: 2 },
        { label: r.label, layout: 'stack' },
        { label: r.label, layout: 'stack', lines: 2 }
      ];
      for (const o of tries) {
        const li = ctx.labelIn(ctx.svg, { box: b, ...o, digits: 0, step: st + 1, size, out: 'none' });
        if (li.inside) { late.push(li.g); break; }
        li.g.remove();
      }
    });

    const t0 = face ? ctx.enter(face, { kind: 'fade', delay: 100, duration: 600 }) : 0;
    ctx.enter(num && num.g, { kind: 'fade', delay: t0 - 100, duration: 450 });
    const t1 = ctx.enter(marks, { kind: 'fade', delay: 250, stagger: Math.min(60, 800 / Math.max(1, marks.length)), duration: 420 });
    ctx.enter(late, { kind: 'fade', delay: Math.max(t0, t1) - 150, duration: 400 });
  }
});
