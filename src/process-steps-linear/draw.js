/* 직선 단계 띠: 단계를 화살 마디로 잇고 마디 폭을 걸린 시간에 비례시킴. 가장 오래 걸리는 마디만 키 큰 강조 면,
   그 안 아래쪽에 걸린 시간. 띠 아래는 누적 시간 눈금. 킷 v1.1 */
VIZ.define({
  schema: { rows: { min: 2, max: 7, row: { label: 'text', value: 'num', who: 'text?' } } },
  draw(ctx, d) {
    const { W, H } = ctx;
    const rows = d.rows.map((r) => ({ ...r, v: Math.max(0, r.value) }));
    const n = rows.length, fs = ctx.fs(16);
    const fi = ctx.focus(rows);
    const unit = d.unit === undefined ? '' : String(d.unit);
    const isMin = unit === '분';
    const total = rows.reduce((s, r) => s + r.v, 0);
    const dur = (m) => {
      if (!isMin) return ctx.fmt(m, { digits: Number.isInteger(m) ? 0 : 1 });
      if (m < 60) return `${ctx.fmt(Math.round(m), { unit: false, digits: 0 })}분`;
      const h = Math.floor(m / 60), r = Math.round(m - h * 60);
      return r ? `${ctx.fmt(h, { unit: false, digits: 0 })}시간 ${r}분` : `${ctx.fmt(h, { unit: false, digits: 0 })}시간`;
    };

    // 세로: 띠 + 아래 눈금
    const ts = ctx.fs(fs * 0.95);
    const axisZone = ts * 2.6;
    const availH = H - axisZone;
    const hf = availH * 0.96, ym = availH / 2;
    const ho = Math.min(hf, Math.max(fs * 4.6, hf * 0.5));

    // 가로: 폭 = 시간 비례, 짧은 단계는 최소 폭
    const a = ctx.clamp(ho * 0.16, 6, 20), gap = ctx.clamp(W * 0.006, 3, 7);
    const usable = W - (n - 1) * (gap - a);
    const ns = ctx.fs(fs * 1.1), padO = ctx.clamp(ho * 0.1, 6, 16);
    const need = Math.max(...rows.map((r, i) => (i === fi ? 0 : ctx.measure(r.label, { size: ns, cls: 'viz-in-label' }) + padO * 2 + a * 2 + 4)));
    const wmin = Math.min(usable / n, ctx.clamp(need, fs * 3.4, W * 0.17));
    let ws = rows.map(() => usable / n);
    if (total > 0) {
      const fixed = new Set();
      for (let k = 0; k < n; k++) {
        const free = rows.reduce((s, r, i) => s + (fixed.has(i) ? 0 : r.v), 0);
        const room = usable - fixed.size * wmin;
        ws = rows.map((r, i) => (fixed.has(i) ? wmin : free > 0 ? r.v / free * room : room / (n - fixed.size)));
        const low = ws.findIndex((w, i) => !fixed.has(i) && w < wmin);
        if (low < 0) break;
        fixed.add(low);
      }
    }
    let L = 0;
    const seg = rows.map((r, i) => { const s = { L, R: L + ws[i] }; L = s.R + gap - a; return s; });

    const chev = (s, i, top, bot) => {
      const mid = (top + bot) / 2, first = i === 0, last = i === n - 1;
      const right = last ? `H${s.R}V${bot}` : `H${s.R - a}L${s.R},${mid}L${s.R - a},${bot}`;
      const left = first ? 'Z' : `L${s.L + a},${mid}Z`;
      return `M${s.L},${top}${right}H${s.L}${left}`;
    };
    const tone = (face, y, top) => (face.vizStyle === 'beam' && y < top + hf * 0.35 ? 'on-focus on-hi' : 'on-focus');

    // 비강조 마디: 시간 순위로 명도 단계
    const order = rows.map((r, i) => i).filter((i) => i !== fi).sort((p, q) => rows[q].v - rows[p].v);
    const marks = [], late = [];
    let face = null, numG = null;
    rows.forEach((r, i) => {
      const s = seg[i];
      const inL = s.L + (i === 0 ? 0 : a), inR = s.R - (i === n - 1 ? 0 : a);
      if (i === fi) {
        const top = ym - hf / 2, bot = ym + hf / 2;
        // 키 큰 판 + 띠 높이에서만 오른쪽 화살 끝(다음 마디로 이어짐)
        const x0 = i === 0 ? s.L : s.L + a, x1 = i === n - 1 ? s.R : s.R - a, t2 = ym - ho / 2, b2 = ym + ho / 2;
        const tip = i === n - 1 ? '' : `V${t2}L${s.R},${ym}L${x1},${b2}`;
        face = ctx.focusFill(ctx.svg, { d: `M${x0},${top}H${x1}${tip}V${bot}H${x0}Z` }, { dir: 'y' });
        const box = { x: inL + 2, y: top, w: Math.max(10, inR - inL - 4), h: hf };
        const share = total > 0 ? ` · 전체 ${dur(total)} 가운데` : '';
        let num = r.v, nu = unit, dg = Number.isInteger(r.v) ? 0 : 1;
        if (isMin && r.v >= 60) { num = r.v / 60; nu = '시간'; dg = Number.isInteger(num) ? 0 : 1; }
        const tries = [{ label: r.label, sub: r.who ? r.who + share : share.slice(3) }, { label: r.label, sub: r.who }, { label: r.label }, {}];
        let res = null;
        for (const t of tries) {
          res = ctx.numberIn(ctx.svg, { box, value: r.value < 0 ? r.value : num, unit: nu, digits: dg, align: 'bl', on: face, out: 'none', ...t });
          if (res.inside) break;
        }
        if (res && res.inside) numG = res.g;
        else {
          const g = ctx.el('g');
          const mw = Math.max(8, inR - inL - fs);
          ctx.text(g, r.label, { x: inL + fs * 0.5, y: top + fs * 1.4, size: fs, cls: 'viz-in-name ' + tone(face, top, top), maxW: mw });
          ctx.text(g, dur(r.v), { x: inL + fs * 0.5, y: bot - fs * 1.2, size: ctx.fs(fs * 1.3), cls: 'viz-in-name ' + tone(face, bot, top), maxW: mw });
          numG = g;
        }
        return;
      }
      const top = ym - ho / 2, bot = ym + ho / 2, rank = order.indexOf(i);
      const step = Math.min(rank, 4) + 1;
      marks.push(ctx.el('path', { class: ctx.step(rank), d: chev(s, i, top, bot) }));
      const g = ctx.el('g', { class: 'viz-labin' });
      const pad = padO, x = inL + pad, mw = inR - inL - pad * 2;
      const wsz = ctx.fs(fs * 0.95), vs = ctx.fs(fs * 1.4);
      const on = ' on-s' + step;
      if (mw > ns * 1.2) {
        const roomWho = ho >= pad * 2 + ns * 1.3 + wsz * 1.4 + vs * 1.2;
        ctx.text(g, r.label, { x, y: top + pad + ns * 0.6, size: ns, cls: 'viz-in-label' + on, maxW: mw, keep: false }).style.fontWeight = 650;
        if (r.who && roomWho) ctx.text(g, r.who, { x, y: top + pad + ns * 1.3 + wsz * 0.7, size: wsz, cls: 'viz-in-label' + on, maxW: mw, keep: false }).style.opacity = 0.78;
        if (ho >= pad * 2 + ns * 1.3 + vs * 1.1) ctx.text(g, dur(r.v), { x, y: bot - pad - vs * 0.45, size: vs, cls: 'viz-in-value' + on, maxW: mw, keep: false, value: r.v });
      }
      late.push(g);
    });

    // 누적 시간 눈금
    const ay = availH + ts * 0.35;
    const axis = [ctx.el('line', { class: 'viz-axis', x1: 0, x2: W, y1: ay, y2: ay })];
    const cum = [0];
    rows.forEach((r) => cum.push(cum[cum.length - 1] + r.v));
    const bx = seg.map((s, i) => (i === 0 ? 0 : (seg[i - 1].R - a / 2 + gap / 2)));
    bx.push(W);
    const placed = [];
    const put = (i, anchor) => {
      const x = bx[i];
      const t = ctx.text(ctx.svg, dur(cum[i]), { x, y: ay + ts * 1.15, size: ts, cls: i === n ? 'viz-label is-focus' : 'viz-tick', anchor });
      const b = t.getBBox();
      if (placed.some((q) => b.x < q.x + q.width + 10 && q.x < b.x + b.width + 10)) { t.remove(); return; }
      placed.push(b); axis.push(t);
      axis.push(ctx.el('line', { class: 'viz-axis', x1: x, x2: x, y1: ay - 5, y2: ay + 5 }));
    };
    put(n, 'end');
    put(0, 'start');
    for (let i = 1; i < n; i++) put(i, 'middle');

    const t1 = face ? ctx.enter(face, { kind: 'grow', axis: 'y', origin: 'center', delay: 150, duration: 600 }) : 0;
    ctx.enter(numG, { kind: 'fade', delay: t1, duration: 450, dy: 8 });
    ctx.enter(marks, { kind: 'grow', delay: t1 * 0.6, stagger: 90, duration: 480 });
    ctx.enter(late, { kind: 'fade', delay: t1 + 200, stagger: 90, duration: 400 });
    ctx.enter(axis, { kind: 'fade', delay: t1 + 300, duration: 400 });
  }
});
