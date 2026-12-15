/* 전후 단계 비교: 위 줄은 바꾸기 전 단계, 아래 줄은 바꾼 뒤 단계를 화살 마디로 잇고 마디 폭은 걸린 시간에 비례(짧은 단계는 이름이 들어갈 최소 폭).
   위 줄에서 없어지는 단계는 옅은 칠 + 점선 윤곽. 아래 줄은 남은 단계 뒤에 비어 버린 자리 전체를 키 큰 강조 면으로 세우고,
   마지막 마디의 화살 끝을 그 면의 홈에 물려 그 안에 바꾼 뒤 단계 수와 걸린 시간을 넣음. 킷 v1.2 */
VIZ.define({
  schema: {
    before: { min: 2, max: 10, row: { label: 'text', value: 'num+', cut: 'bool?' } },
    after: { min: 1, max: 6, row: { label: 'text', value: 'num+' } }
  },
  fields: { beforeName: 'text?', afterName: 'text?', sub: 'text?', faceLabel: 'text?' },
  draw(ctx, d) {
    const { W, H, narrow } = ctx;
    if (W < 120 || H < 120) return ctx.empty('그릴 자리가 너무 좁음');
    const B = d.before, A = d.after;
    const nb = B.length, na = A.length;
    const unit = d.unit === undefined ? '' : String(d.unit);
    const isHour = unit === '시간', isMin = unit === '분';
    const sumA = A.reduce((s, r) => s + r.value, 0);
    const dur = (v) => {
      const int0 = (x) => ctx.fmt(x, { unit: false, digits: 0 });
      if (isHour && v < 1) return `${int0(Math.round(v * 60))}분`;
      if (isMin && v >= 60) { const h = Math.floor(v / 60), m = Math.round(v - h * 60); return m ? `${int0(h)}시간 ${m}분` : `${int0(h)}시간`; }
      return ctx.fmt(v, { unit, digits: Number.isInteger(v) ? 0 : 1 });
    };

    const ns = ctx.fs(narrow ? 18 : 15), vs = ctx.fs(narrow ? 19 : 17), tagS = ctx.fs(narrow ? 19 : 16);
    // 세로: 위 줄 이름표 + 위 줄 마디 | 틈 | 아래 줄(강조 면 높이 = 남은 높이 전부)
    const tagH = tagS * 1.7;
    const hb = ctx.clamp(H * (narrow ? 0.28 : 0.24), ns * 3.6, ns * 6.4);
    const gapY = ctx.clamp(H * 0.06, ns * 0.8, ns * 2.4);
    const yB0 = tagH, yB1 = yB0 + hb;
    const yA0 = yB1 + gapY, yA1 = H;
    const laneA = yA1 - yA0;
    const ha = Math.min(laneA - tagH * 2, Math.max(hb * 1.12, laneA * 0.56));
    const ymA = yA0 + laneA / 2 + tagH * 0.35;

    // 가로: 마디 폭 = 시간 비례, 짧은 단계는 글이 들어갈 최소 폭. 다 안 들어가면 시간 → 이름 순으로 뺌
    const a = ctx.clamp(hb * (narrow ? 0.12 : 0.16), 5, 18), gap = ctx.clamp(W * 0.005, 3, 6);
    const padX = ctx.clamp(hb * 0.1, 6, 12);
    const LST = { size: ns, cls: 'viz-in-label', weight: 600 }, VST = { size: vs, cls: 'viz-in-value' };
    const nwCache = new Map();
    const nameW = (lab) => {
      // 두 줄 안에 말줄임 없이 들어가는 가장 좁은 폭(이분 탐색, 이름마다 한 번)
      if (nwCache.has(lab)) return nwCache.get(lab);
      const full = ctx.measure(lab, LST);
      let lo = Math.max(...String(lab).split(/\s+/).map((x) => ctx.measure(x, LST))), hi = full;
      const ok = (w) => !ctx.wrap(lab, w, LST, 2).some((l) => /…$/.test(l));
      if (!ok(lo)) { while (hi - lo > 2) { const m = (lo + hi) / 2; if (ok(m)) hi = m; else lo = m; } lo = hi; }
      const w = Math.min(lo, full) + 3;
      nwCache.set(lab, w);
      return w;
    };
    const need = (r, lv) => (lv === 'none' ? 0 : Math.max(nameW(r.label), lv === 'full' ? ctx.measure(dur(r.value), VST) + 3 : 0) + padX * 2 + a * 2);
    const pick = (rows, room) => ['full', 'name', 'none'].find((lv) => lv === 'none' || rows.reduce((s, r) => s + need(r, lv), 0) <= room) || 'none';
    const usableB = W - (nb - 1) * (gap - a);
    const lvB = pick(B, usableB);
    const minB = B.map((r) => (lvB === 'none' ? Math.max(a * 2 + 4, usableB / nb * 0.35) : need(r, lvB)));
    const fit = (rows, mins, room) => {
      // 시간 비례로 나누되 최소 폭보다 작은 마디는 최소 폭에 묶고 나머지를 다시 나눔
      const fixed = new Set();
      let ws = rows.map(() => room / rows.length), k = 0;
      for (let it = 0; it <= rows.length; it++) {
        const free = rows.reduce((s, r, i) => s + (fixed.has(i) ? 0 : r.value), 0);
        const left = room - [...fixed].reduce((s, i) => s + mins[i], 0);
        k = free > 0 ? left / free : 0;
        ws = rows.map((r, i) => (fixed.has(i) ? mins[i] : free > 0 ? r.value * k : left / (rows.length - fixed.size)));
        const low = ws.findIndex((w, i) => !fixed.has(i) && w < mins[i]);
        if (low < 0) break;
        fixed.add(low);
      }
      return { ws, k };
    };
    let fb = fit(B, minB, usableB);
    const sumB = fb.ws.reduce((s, w) => s + w, 0);
    if (sumB > usableB + 1) fb = { ws: fb.ws.map((w) => w * usableB / sumB), k: fb.k * usableB / sumB };
    const segs = (ws, x0) => { let L = x0; return ws.map((w) => { const s = { L, R: L + w }; L = s.R + gap - a; return s; }); };
    const segB = segs(fb.ws, 0);

    // 아래 줄: 같은 시간 축척과 같은 최소 폭 규칙. 강조 면은 판 폭의 40% 이상 남김
    const faceMin = W * (narrow ? 0.42 : 0.4);
    const roomA = W - faceMin - (na - 1) * (gap - a) - gap * 2;
    const lvA = pick(A, roomA);
    let wa = A.map((r) => Math.max(lvA === 'none' ? a * 2 + 4 : need(r, lvA), r.value * fb.k));
    const sumWa = wa.reduce((s, w) => s + w, 0);
    if (sumWa > roomA) wa = wa.map((w) => w * roomA / sumWa);
    const segA = segs(wa, 0);
    const fx = segA[na - 1].R + gap * 2;

    const chev = (s, first, top, bot, lastFlat) => {
      const mid = (top + bot) / 2;
      const right = lastFlat ? `H${s.R}V${bot}` : `H${s.R - a}L${s.R},${mid}L${s.R - a},${bot}`;
      const left = first ? 'Z' : `L${s.L + a},${mid}Z`;
      return `M${s.L},${top}${right}H${s.L}${left}`;
    };
    const inner = (s, first, lastFlat) => ({ x0: s.L + (first ? 0 : a) + padX, x1: s.R - (lastFlat ? 0 : a) - padX });

    const marksB = [], marksA = [], late = [];
    // 줄 이름표(말만, 숫자 없음)
    const tagB = ctx.text(ctx.svg, d.beforeName || '바꾸기 전', { x: 0, y: yB0 - tagH * 0.5, size: tagS, cls: 'viz-label', maxW: W * 0.5 });
    const tagA = ctx.text(ctx.svg, d.afterName || '바꾼 뒤', { x: 0, y: ymA - ha / 2 - tagH * 0.5, size: tagS, cls: 'viz-label is-focus', maxW: Math.max(20, fx - 8) });
    late.push(tagB, tagA);

    // 마디 안 이름(두 줄까지)과 시간
    const fillText = (g, r, s, first, lastFlat, top, bot, on, lv) => {
      if (lv === 'none') return;
      const { x0, x1 } = inner(s, first, lastFlat), mw = x1 - x0;
      if (mw < ns * 1.6) return;
      const lines = ctx.wrap(r.label, mw + 2, LST, 2);
      const lh = ns * 1.22, py = ctx.clamp((bot - top) * 0.12, 5, 12);
      const nameH = lines.length * lh, roomV = bot - top - py * 2;
      if (roomV < nameH) return;
      const t = ctx.text(g, r.label, { x: x0, y: top + py + ns * 0.62, size: ns, cls: 'viz-in-label ' + on, weight: 600, maxW: mw + 2, lines: 2, baseline: 'central', keep: false });
      if (lines.length > 1) t.setAttribute('transform', `translate(0 ${(lines.length - 1) * lh / 2})`);
      if (lv === 'full' && roomV >= nameH + vs * 1.25) ctx.text(g, dur(r.value), { x: x0, y: bot - py - vs * 0.42, size: vs, cls: 'viz-in-value ' + on, maxW: mw, keep: false, value: r.value });
    };

    // 위 줄: 남는 단계는 짙게, 없어지는 단계는 옅은 칠 + 점선 윤곽
    B.forEach((r, i) => {
      const s = segB[i], first = i === 0, last = i === nb - 1;
      const cls = r.cut ? ctx.step(4) : ctx.step(1);
      marksB.push(ctx.el('path', { class: cls, d: chev(s, first, yB0, yB1, last) }));
      if (r.cut) marksB.push(ctx.el('path', { class: 'viz-outline is-plan', d: chev(s, first, yB0 + 0.75, yB1 - 0.75, last) }));
      if (lvB !== 'none') {
        const g = ctx.el('g', { class: 'viz-labin' });
        fillText(g, r, s, first, last, yB0, yB1, r.cut ? 'on-s5' : 'on-s2', lvB);
        if (r.cut) g.style.opacity = 0.72;
        late.push(g);
      }
    });

    // 아래 줄 마디
    const topA = ymA - ha / 2, botA = ymA + ha / 2;
    A.forEach((r, i) => {
      const s = segA[i], first = i === 0;
      marksA.push(ctx.el('path', { class: ctx.step(0), d: chev(s, first, topA, botA, false) }));
      if (lvA !== 'none') {
        const g = ctx.el('g', { class: 'viz-labin' });
        fillText(g, r, s, first, false, topA, botA, 'on-s1', lvA);
        late.push(g);
      }
    });

    // 강조 면: 비어 버린 자리 전체. 왼쪽 변에 마지막 마디 화살 끝이 물리는 홈, 오른쪽 모서리 둥글게
    const fTop = yA0, fBot = yA1, q = Math.min(18, (W - fx) * 0.06, (fBot - fTop) * 0.1);
    const facePath = `M${fx},${fTop}H${W - q}A${q} ${q} 0 0 1 ${W},${fTop + q}V${fBot - q}A${q} ${q} 0 0 1 ${W - q},${fBot}H${fx}V${botA}L${fx + a},${ymA}L${fx},${topA}Z`;
    const face = ctx.focusFill(ctx.svg, { d: facePath }, { dir: 'x' });
    const box = { x: fx + a + 2, y: fTop, w: W - fx - a - 2, h: fBot - fTop };
    const label = d.faceLabel !== undefined ? d.faceLabel : `${ctx.fmt(na, { unit: false, digits: 0 })}단계로 끝남`;
    let big = sumA, bigU = unit, bigD = Number.isInteger(sumA) ? 0 : 1;
    if (isHour && sumA < 1) { big = Math.round(sumA * 60); bigU = '분'; bigD = 0; }
    if (isMin && sumA >= 60) { big = sumA / 60; bigU = '시간'; bigD = Number.isInteger(big) ? 0 : 1; }
    const res = ctx.numberIn(ctx.svg, { box, value: big, unit: bigU, digits: bigD, label, sub: d.sub, align: 'bl', on: face, out: 'none', max: box.h * 0.6 });
    let numNode = null;
    if (res.g) numNode = res.g.querySelector('.viz-num tspan');
    else {
      const t = ctx.text(ctx.svg, `${label} ${dur(sumA)}`, { x: box.x + 10, y: (fTop + fBot) / 2, size: ns, cls: 'viz-in-name on-focus', maxW: box.w - 20 });
      late.push(t);
    }

    // 짧은 등장(전체 1.3초 안): 위 줄 → 아래 줄 → 강조 면 → 숫자
    ctx.enter(marksB, { kind: 'fade', stagger: 25, duration: 300 });
    ctx.enter(marksA, { kind: 'fade', dx: -8, delay: 200, stagger: 50, duration: 340 });
    ctx.enter(face, { kind: 'fade', dx: 12, delay: 420, duration: 420 });
    if (res.g) ctx.enter(res.g, { kind: 'fade', delay: 620, duration: 340 });
    if (numNode) { numNode.setAttribute('data-value', big); ctx.enter(numNode, { kind: 'count', delay: 620, duration: 650, format: (v) => ctx.fmt(v, { unit: false, digits: bigD }) }); }
    ctx.enter(late, { kind: 'fade', delay: 300, duration: 320 });
  }
});
