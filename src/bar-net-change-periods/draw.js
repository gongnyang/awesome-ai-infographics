/* 기간별 순증감 ± 막대: 0 기준선 위아래로 막대를 세우고, 가장 깊게 내려간 음수 막대만 넓혀 그 끝쪽 안에 부호 값.
   다른 막대는 끝쪽 안(좁으면 끝 바로 바깥)에 부호 값, 기간 이름은 기준선 건너편. 킷 v1.2 */
VIZ.define({
  schema: { rows: { min: 1, max: 18, row: { label: 'text', value: 'num' } } },
  fields: { deltaText: 'text?' },
  draw(ctx, d) {
    const { W, H } = ctx;
    const rows = d.rows, n = rows.length;
    const vals = rows.map((r) => r.value);
    if (!vals.some((v) => v !== 0)) return ctx.empty('모든 기간의 증감이 0');
    const fs = ctx.fs(16), vs = ctx.fs(17), ls = ctx.fs(16);
    const fi = ctx.focus(rows, undefined, { fallback: 'min' });
    const lo = Math.min(0, ...vals), hi = Math.max(0, ...vals);
    const hasPos = hi > 0, hasNeg = lo < 0;
    const sgn = (v) => (v > 0 ? '+' : v < 0 ? '−' : '') + ctx.fmt(Math.abs(v), { unit: false, digits: 0 });

    // 세로: 막대 끝 바깥 값 자리(위·아래)와 기준선 건너편 이름 자리를 남김
    const padT = vs * 1.5, padB = vs * 1.5, labH = ls * 1.9;
    const avail = Math.max(20, H - padT - padB);
    let k = avail / Math.max(1e-9, hi - lo);
    for (let it = 0; it < 4; it++) {
      const up = Math.max(hi * k, hasNeg ? labH : 0), dn = Math.max(-lo * k, hasPos ? labH : 0);
      const extra = up - hi * k + dn + lo * k;
      k = Math.max(0, (avail - extra) / Math.max(1e-9, hi - lo));
    }
    const upR = Math.max(hi * k, hasNeg ? labH : 0);
    const y0 = padT + upR;
    const yOf = (v) => y0 - v * k;

    // 가로: 강조 막대 3.8칸(판 폭 36%까지), 틈은 칸의 22%
    const wf = fi < 0 ? 1 : 3.8, gf = 0.22;
    let unitW = W / (n - (fi < 0 ? 0 : 1) + (fi < 0 ? 0 : wf) + (n - 1) * gf);
    if (fi >= 0 && n > 1 && unitW * wf > W * 0.36) unitW = (W - W * 0.36) / (n - 1 + (n - 1) * gf);
    const gap = n > 1 ? unitW * gf : 0;
    const fw = fi < 0 ? unitW : n > 1 ? Math.min(unitW * wf, W * 0.36) : Math.min(W, W * 0.4);
    const used = unitW * (n - (fi < 0 ? 0 : 1)) + (fi < 0 ? 0 : fw) + gap * (n - 1);
    const rad = Math.min(parseFloat(ctx.css('--mark-radius')) || 0, unitW / 4);
    let xx = Math.max(0, (W - used) / 2);
    const cols = rows.map((r, i) => { const w = i === fi ? fw : unitW, c = { x: xx, w }; xx += w + gap; return c; });

    // 이름 솎기: 칸보다 이름이 넓으면 강조 기간에서 k칸 간격으로만
    const lwMax = Math.max(...rows.map((r) => ctx.measure(r.label, { size: ls, cls: 'viz-tick' })));
    const every = Math.max(1, Math.ceil((lwMax + ls * 0.6) / (unitW + gap)));
    const ref = fi < 0 ? 0 : fi;

    const marks = [], late = [], labs = [];
    let face = null, num = null;
    rows.forEach((r, i) => {
      const v = r.value, c = cols[i];
      const ya = Math.min(yOf(v), y0), yb = Math.max(yOf(v), y0);
      const h = Math.max(v !== 0 ? 2 : 0, yb - ya);
      const box = { x: c.x, y: v < 0 ? y0 : y0 - h, w: c.w, h };
      const tip = v < 0 ? box.y + box.h : box.y, dir = v < 0 ? 1 : -1;   // 끝 쪽, 바깥 방향
      if (i === fi) {
        face = ctx.focusFill(ctx.svg, { x: box.x, y: box.y, w: box.w, h: box.h, r: rad * 1.4 }, { dir: 'y' });
        face.vizDown = v < 0;
        marks.push(face);
        const prev = i > 0 ? vals[i - 1] : null;
        const sub = d.deltaText || (prev === null ? '' : `${rows[i - 1].label}보다 ${sgn(v - prev)}`);
        const base = { box, value: v, digits: 0, unit: d.unit || '', sign: true, on: face, out: 'none', align: v < 0 ? 'bl' : 'tl' };
        for (const o of [{ sub: sub || undefined }, {}, { min: ctx.fs(22) }]) {
          const res = ctx.numberIn(ctx.svg, { ...base, ...o });
          if (res.g) { num = res; break; }
        }
        if (!num) {
          const t = ctx.text(ctx.svg, sgn(v), { x: c.x + c.w / 2, y: tip + dir * vs * 0.8, size: vs, cls: 'viz-value is-focus', anchor: 'middle', maxW: c.w + gap });
          late.push(t);
        }
      } else {
        const st = v < 0 ? 1 : 3;
        if (h > 0) {
          const m = ctx.el('rect', { class: ctx.step(st), x: box.x, y: box.y, width: box.w, height: box.h, rx: Math.min(rad, box.h / 2) });
          m.vizDown = v < 0;
          marks.push(m);
        }
        const vt = sgn(v), vw = ctx.measure(vt, { size: vs, cls: 'viz-in-value' });
        const pad = ctx.clamp(c.w * 0.12, 5, 12);
        if (v !== 0 && box.w >= vw + pad * 2 && box.h >= vs * 1.3 + pad) {
          late.push(ctx.text(ctx.svg, vt, { x: c.x + c.w / 2, y: tip - dir * (pad * 0.6 + vs * 0.6), size: vs, cls: 'viz-in-value on-s' + (st + 1), anchor: 'middle', keep: false }));
        } else if (vw <= c.w + gap * 0.9) {
          late.push(ctx.text(ctx.svg, vt, { x: c.x + c.w / 2, y: tip + dir * vs * 0.75, size: vs, cls: 'viz-value', anchor: 'middle', keep: false }));
        }
      }
      // 이름: 기준선 건너편(0이면 아래)
      if (i === fi || (i - ref) % every === 0) {
        const side = v < 0 ? -1 : 1;
        labs.push(ctx.text(ctx.svg, r.label, { x: c.x + c.w / 2, y: y0 + side * labH * 0.48, size: i === fi ? ctx.fs(18) : ls, cls: i === fi ? 'viz-label is-focus' : 'viz-tick', anchor: 'middle', maxW: c.w + gap * 0.9 * every }));
      }
    });
    // 기준선 0: 막대 사이로만 보이게 맨 뒤에
    const base0 = ctx.el('line', { class: 'viz-axis', x1: 0, x2: W, y1: y0, y2: y0 });
    ctx.svg.insertBefore(base0, ctx.svg.firstChild);

    // 등장: 기준선 → 막대(기준선에서 자람) → 강조 숫자 → 값·이름
    ctx.enter(base0, { kind: 'fade', delay: 50, duration: 300 });
    const grown = ctx.enter(marks, { kind: 'grow', axis: 'y', delay: 150, stagger: Math.min(60, 700 / n), duration: 550 });
    // 음수 막대는 기준선(위 끝)에서 아래로 자람
    marks.forEach((m) => { if (m.vizDown) m.style.transformOrigin = '50% 0'; });
    ctx.enter(num && num.g, { kind: 'fade', delay: grown - 150, dy: 10, duration: 450 });
    ctx.enter([...late, ...labs], { kind: 'fade', delay: grown, duration: 400 });
  }
});
