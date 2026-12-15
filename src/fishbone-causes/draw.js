/* 원인 분석도(피시본): 오른쪽 머리(결과)로 굵어지는 등뼈, 범주마다 비스듬한 갈비뼈, 갈비뼈에서 왼쪽으로 뻗는 원인 막대(길이 = 건수).
   막대 오른 끝은 갈비뼈 기울기를 따라 잘려 뼈에 붙음. 가장 굵은 원인 하나는 키운 강조 면이 되어 그 안에 이름·범주·건수,
   그 범주의 갈비뼈와 등뼈의 그 지점부터 머리까지만 강조색. 킷 v1.2 */
VIZ.define({
  schema: { rows: { min: 1, max: 30, row: { label: 'text', cat: 'text', value: 'num' } } },
  fields: { head: 'text?', sub: 'text?' },
  draw(ctx, d) {
    const { W, H } = ctx;
    if (W < 200 || H < 140) return ctx.empty('그릴 자리가 너무 좁음');
    const unit = d.unit === undefined || d.unit === null ? '건' : String(d.unit);

    // 범주: 처음 나온 순서, 6개까지. 막대 값은 0 아래를 0으로
    const cats = [];
    const items = [];
    let lost = 0;
    d.rows.forEach((r, i) => {
      const cname = String(r.cat);
      let c = cats.find((x) => x.label === cname);
      if (!c) {
        if (cats.length >= 6) { lost += 1; return; }
        c = { label: cname, list: [], cut: 0 };
        cats.push(c);
      }
      const it = { label: String(r.label), v: Math.max(0, r.value), raw: r.value, row: i, cat: c };
      c.list.push(it);
      items.push(it);
    });
    if (!items.length) return ctx.empty('원인이 없음');
    const fr = ctx.focus(d.rows, undefined, { fallback: 'max' });
    let fItem = items.find((it) => it.row === fr) || null;
    if (!fItem && fr >= 0) fItem = items.reduce((a, b) => (b.v > a.v ? b : a), items[0]);
    const total = items.reduce((s, it) => s + it.v, 0);
    const vmax = Math.max(...items.map((it) => it.v)) || 1;

    const fs = ctx.fs(16), narrow = ctx.narrow;
    const cy = H / 2;
    const hw = ctx.clamp(W * 0.17, narrow ? 120 : 150, 230);
    const hh = ctx.clamp(H * 0.36, 84, 210);
    const hx0 = W - hw;
    const t0 = 2, t1 = ctx.clamp(H * 0.018, 4, 9);
    const k = Math.ceil(cats.length / 2);
    const labH = fs * 1.9;
    const hs = H / 2 - labH;
    const slant = ctx.clamp(hs * 0.34, 26, 100);
    const gapR = fs * 0.45;
    const cw = (hx0 - fs * 0.9 - slant) / k;
    const g = ctx.clamp(H * 0.012, 3, 7);
    const g0 = fs * 0.55;
    const A = hs - t1 - g0 - fs * 0.3;
    const hmin = fs * 1.6;

    // 범주 자리: 열 j 위 = 2j, 아래 = 2j+1
    cats.forEach((c, i) => {
      c.col = Math.floor(i / 2);
      c.side = i % 2 === 0 ? -1 : 1;
      c.xa = slant + (c.col + 1) * cw;
      c.list.sort((a, b) => b.v - a.v || a.row - b.row);   // 굵은 원인이 등뼈 가까이
    });
    const ribX = (c, y) => c.xa - slant * ctx.clamp(Math.abs(y - cy) / hs, 0, 1);

    // 줄 높이: 보통 줄은 상한을 두고, 강조 줄은 남은 자리를 받음. 안 들어가면 작은 원인부터 빼고 「외 n개」
    cats.forEach((c) => {
      const hasF = fItem && fItem.cat === c;
      const fmin = fs * 3.3;
      let u = hasF ? hmin * 1.08 : ctx.clamp(fs * (narrow ? 1.9 : 2.2), hmin, A);
      const fitN = (n) => {
        if (hasF) {
          let uu = u;
          while (uu > hmin && A - (n - 1) * (uu + g) < fmin) uu -= 1;
          return A - (n - 1) * (uu + g) >= fmin ? uu : 0;
        }
        return n * u + (n - 1) * g <= A ? u : (A - (n - 1) * g) / n >= hmin ? (A - (n - 1) * g) / n : 0;
      };
      let list = c.list.slice();
      while (list.length > 1 && !fitN(list.length)) {
        let drop = list.length - 1;
        if (list[drop] === fItem) drop -= 1;
        list.splice(drop, 1);
        c.cut += 1;
      }
      const uu = fitN(list.length) || hmin;
      c.shown = list;
      // 보통 범주는 남는 자리를 줄 사이에 나눠 갈비뼈 길이를 따라 퍼지게
      const n = list.length;
      const extra = hasF ? 0 : Math.max(0, A - n * uu - (n - 1) * g);
      const gg = g + (n > 1 ? extra / n : 0);
      let y0 = cy + c.side * (t1 + g0);
      list.forEach((it) => {
        it.h = hasF && it === fItem ? A - (n - 1) * (uu + g) : Math.min(uu, A);
        it.y = c.side < 0 ? y0 - it.h : y0;
        it.yc = it.y + it.h / 2;
        y0 += c.side * (it.h + gg);
      });
    });

    // 등뼈: 머리 쪽으로 굵어짐
    const spine = ctx.el('path', { class: ctx.step(1), d: `M0,${cy - t0} L${hx0},${cy - t1} L${hx0},${cy + t1} L0,${cy + t0} Z` });
    let spineHot = null;
    if (fItem) {
      const xs = fItem.cat.xa, ts = t0 + (t1 - t0) * (xs / hx0);
      spineHot = ctx.el('path', { class: 'viz-mark is-focus', d: `M${xs},${cy - ts} L${hx0},${cy - t1} L${hx0},${cy + t1} L${xs},${cy + ts} Z` });
    }

    // 머리: 오른쪽이 둥근 결과 판
    const hy = cy - hh / 2, nose = Math.min(hh * 0.5, hw * 0.45);
    const head = ctx.el('path', { class: ctx.step(0), d: `M${hx0},${hy} L${W - nose},${hy} Q${W},${hy} ${W},${cy} Q${W},${hy + hh} ${W - nose},${hy + hh} L${hx0},${hy + hh} Z` });
    const headTxt = ctx.el('g');
    {
      const name = d.head === undefined || d.head === null || d.head === '' ? '결과' : String(d.head);
      const pad = fs * 0.8, mw = hw - pad - nose * 0.35;
      const ns = ctx.fs(narrow ? 20 : 24), vs = ctx.fs(17);
      const n = Math.max(1, ctx.wrap(name, mw, { size: ns, cls: 'viz-in-name' }, 2).length);
      const nh = n * ns * 1.25, y0 = cy - (nh + vs * 1.5) / 2;
      ctx.text(headTxt, name, { x: hx0 + pad, y: y0 + nh / 2, size: ns, cls: 'viz-in-name on-s1', maxW: mw, lines: 2, keep: false });
      const tot = ctx.fmt(total, { unit, digits: 0 });
      const totS = ctx.measure(`원인 합계 ${tot}`, { size: vs, cls: 'viz-in-label' }) <= mw ? `원인 합계 ${tot}` : tot;
      ctx.text(headTxt, totS, { x: hx0 + pad, y: y0 + nh + vs * 0.8, size: vs, cls: 'viz-in-label on-s1', maxW: mw, keep: false });
    }

    // 갈비뼈와 범주 이름
    const ribs = [], heads = [];
    cats.forEach((c) => {
      const hot = fItem && fItem.cat === c;
      const yEnd = cy + c.side * hs;
      ribs.push(ctx.el('path', { class: hot ? 'viz-line is-focus' : 'viz-line', d: `M${c.xa},${cy + c.side * t1 * 0.6} L${c.xa - slant},${yEnd}`, 'stroke-width': hot ? 3.5 : 2, opacity: hot ? 1 : 0.7 }));
      const ly = c.side < 0 ? labH * 0.45 : H - labH * 0.45;
      const cx0 = c.xa - slant;
      const ls = ctx.fs(narrow ? 19 : 19);
      const t = ctx.text(ctx.svg, c.label, { x: cx0, y: ly, size: ls, cls: hot ? 'viz-label is-focus' : 'viz-label', anchor: 'end', maxW: cw * (c.cut ? 0.55 : 0.8), weight: 700 });
      heads.push(t);
      if (c.cut) heads.push(ctx.text(ctx.svg, `외 ${c.cut}개`, { x: cx0 + fs * 0.6, y: ly, size: ctx.fs(14), cls: 'viz-tick', maxW: cw * 0.35 }));
    });

    // 원인 막대: 오른 끝은 갈비뼈 기울기를 따라 자름
    const fullW = cw - gapR - fs * 0.5;
    const order = items.filter((it) => it !== fItem).sort((a, b) => b.v - a.v);
    const bars = [], late = [];
    const shape = (c, it, w) => {
      const yA = it.y, yB = it.y + it.h;
      const xA = ribX(c, yA) - gapR, xB = ribX(c, yB) - gapR;
      const xL = ribX(c, it.yc) - gapR - w;
      return { d: `M${xL},${yA} L${xA},${yA} L${xB},${yB} L${xL},${yB} Z`, box: { x: xL, y: yA, w: Math.min(xA, xB) - xL, h: it.h }, xL };
    };
    let face = null, num = null;
    cats.forEach((c) => {
      c.shown.forEach((it) => {
        if (it === fItem) return;
        const st = Math.min(4, Math.floor(order.indexOf(it) * 5 / Math.max(1, order.length)));
        const vs = ctx.fs(17);
        let val = ctx.fmt(it.raw, { unit, digits: 0 });
        if (ctx.measure(val, { size: vs, cls: 'viz-in-value' }) > fullW * 0.4) val = ctx.fmt(it.raw, { unit: '', digits: 0 });
        val = ctx.clip(val, fullW * 0.4, { size: vs, cls: 'viz-in-value' });
        const vw = ctx.measure(val, { size: vs, cls: 'viz-in-value' });
        const pad = ctx.clamp(it.h * 0.28, 7, 14);
        const w = Math.max(it.v / vmax * fullW, vw + pad * 2 + slant * it.h / hs);
        const sh = shape(c, it, w);
        const p = ctx.el('path', { class: ctx.step(st), d: sh.d });
        ctx.el('title', null, p).textContent = `${c.label} · ${it.label} ${val}`;
        bars.push(p);
        const gg = ctx.el('g');
        const lw = ctx.measure(it.label, { size: fs, cls: 'viz-label' });
        const room = sh.xL - (ribX(c, it.yc) - cw) - fs * 0.5;
        const inBoth = sh.box.w >= lw + vw + pad * 3 + fs * 0.4;
        if (room < Math.min(lw, fs * 4) && inBoth) {
          ctx.text(gg, it.label, { x: sh.box.x + pad, y: it.yc, size: fs, cls: 'viz-in-label on-s' + (st + 1), keep: false });
        } else {
          ctx.text(gg, it.label, { x: sh.xL - fs * 0.5, y: it.yc, size: fs, cls: 'viz-label', anchor: 'end', maxW: Math.max(fs * 2, room), keep: false });
        }
        ctx.text(gg, val, { x: sh.box.x + sh.box.w - pad, y: it.yc, size: vs, cls: 'viz-in-value on-s' + (st + 1), anchor: 'end', keep: false });
        late.push(gg);
      });
    });

    // 강조 원인: 건수 길이 면. 숫자가 안 들어가면 칸 끝까지 넓힘
    if (fItem) {
      const c = fItem.cat;
      const sub = d.sub !== undefined && d.sub !== null ? String(d.sub) : `${c.label} 가지 · 전체의 ${ctx.fmt(ctx.div(fItem.v, total) * 100, { unit: '%', digits: 0 })}`;
      const tryNum = (box) => {
        for (const t of [{ label: fItem.label, sub }, { label: fItem.label }, {}, { min: ctx.fs(24) }]) {
          const res = ctx.numberIn(ctx.svg, { box, value: fItem.raw, unit, digits: 0, on: face, out: 'none', ...t });
          if (res.g) return res;
        }
        return null;
      };
      for (const w of [Math.max(fItem.v / vmax * fullW, fs * 6), fullW]) {
        if (face) face.remove();
        const sh = shape(c, fItem, w);
        face = ctx.focusFill(ctx.svg, { d: sh.d }, { dir: 'x' });
        num = tryNum(sh.box);
        if (num) break;
      }
      if (!num) ctx.text(ctx.svg, fItem.label, { x: shape(c, fItem, fullW).box.x + fs * 0.6, y: fItem.yc, size: fs, cls: 'viz-in-name on-focus', maxW: fullW - fs * 1.2 });
    }
    if (lost) late.push(ctx.text(ctx.svg, `범주 외 ${lost}개`, { x: W, y: H - fs * 0.6, size: ctx.fs(14), cls: 'viz-tick', anchor: 'end' }));

    ctx.enter([spine, head], { kind: 'fade', delay: 0, duration: 450 });
    ctx.enter(headTxt, { kind: 'fade', delay: 200, duration: 400 });
    ctx.enter(ribs, { kind: 'draw', delay: 200, stagger: 60, duration: 600 });
    ctx.enter(heads, { kind: 'fade', delay: 300, stagger: 50, duration: 400 });
    const t1e = ctx.enter(bars, { kind: 'fade', dx: 12, delay: 500, stagger: 35, duration: 450 });
    ctx.enter(late, { kind: 'fade', delay: t1e - 250, duration: 400 });
    ctx.enter([face, spineHot].filter(Boolean), { kind: 'fade', dx: 10, delay: 700, duration: 600 });
    ctx.enter(num && num.g, { kind: 'fade', delay: 1100, duration: 450 });
  }
});
