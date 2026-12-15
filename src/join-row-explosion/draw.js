/* 일대다 내부 조인의 행 확장. 세 열: 주문 → 출고 기록 → 조인 결과. 칸은 흰 면 상자, 짝 없는 주문은 점선 상자로 맨 아래 칸에서 빠짐.
   주문에서 같은 키 출고 기록으로 가는 남색 선, 출고 기록에서 결과 행으로 가는 가는 선. 짝이 가장 많은 주문의 선만 강조 그라디언트.
   그 주문이 만든 결과 행 묶음 오른쪽 괄호에서 가는 줄기가 받침으로 이어지고, 받침 안에 불어난 행 수. 킷 v1.4 */
VIZ.define({
  schema: { rows: { min: 1, max: 5, row: { label: 'text', value: 'num', item: 'text?' } } },
  fields: { shipments: 'list', leftName: 'text?', rightName: 'text?' },
  draw(ctx, d) {
    const { W, H, svg } = ctx;
    if (W < 260 || H < 160) return ctx.empty('판이 너무 작음');
    const str = (v, f) => (typeof v === 'string' && v.trim() ? v.trim() : f);
    const ts = ctx.fs(14), hs = ctx.fs(17);
    const mw = (s, z, c, w) => ctx.measure(s, { size: z, cls: c, weight: w });
    const orders = d.rows.map((r) => ({ key: String(r.label), qty: r.value, item: typeof r.item === 'string' ? r.item : '' }));
    const ships = (d.shipments || []).filter((s) => s && s.key !== undefined).map((s) => ({ key: String(s.key), label: String(s.label ?? '') }));
    // 출고 기록은 주문 순서대로(같은 키끼리 붙임)
    const shipsO = orders.flatMap((o) => ships.filter((s) => s.key === o.key));
    const matched = orders.filter((o) => shipsO.some((s) => s.key === o.key));
    const lonely = orders.filter((o) => !shipsO.some((s) => s.key === o.key));
    const m = shipsO.length;
    if (!m) return ctx.empty('짝이 되는 출고 기록이 없음');
    const cnt = (o) => shipsO.filter((s) => s.key === o.key).length;
    const hero = matched.reduce((a, b) => (cnt(b) > cnt(a) ? b : a), matched[0]);
    const nHero = cnt(hero);

    // 칸: 출고·결과 m칸 + 짝 없는 주문 칸
    const slots = m + lonely.length;
    const narrow = W < 560;
    const headH = hs * 1.3 + (H >= 340 ? ts * 1.3 : 0);
    const gapR = ctx.clamp(H * 0.016, 3, 9);
    const gapX = lonely.length ? ctx.clamp(H * 0.04, gapR * 2, 22) : 0;
    const rh = ctx.clamp((H - headH - gapX - gapR * (slots - 1)) / slots, ts * 1.7, 84);
    const sy = (i) => headH + i * (rh + gapR) + (i >= m ? gapX : 0);

    // 열 자리
    const plW = ctx.clamp(W * 0.15, 84, 170);
    const brG = ctx.clamp(W * 0.018, 8, 16);
    const avail = W - plW - brG * 3.2;
    const gutter = ctx.clamp(avail * 0.12, 26, 110);
    const colW = (avail - gutter * 2) / 3;
    const xO = 0, xS = colW + gutter, xR = xS + colW + gutter;
    const marks = [], pipes = [], texts = [];
    const cs = ctx.fs(ctx.clamp(rh * 0.36, 14, 17));
    const sub = rh >= cs + ts * 1.5 && !narrow;

    const head = (x, name, tag) => {
      const g = ctx.el('g');
      const t = ctx.text(g, name, { x, y: hs * 0.62, size: hs, cls: 'viz-label', weight: 700, maxW: colW, keep: false });
      if (H >= 340 && tag) ctx.text(g, tag, { x, y: hs * 1.3 + ts * 0.5, size: ts, cls: 'viz-tick viz-mono', maxW: colW, keep: false });
      else if (tag && colW - t.vizW - ts > mw(tag, ts, 'viz-tick')) ctx.text(g, tag, { x: x + t.vizW + ts * 0.5, y: hs * 0.62, size: ts, cls: 'viz-tick viz-mono', keep: false });
      texts.push(g);
    };
    head(xO, str(d.leftName, '주문'), `orders · ${orders.length}행`);
    head(xS, str(d.rightName, '출고 기록'), `shipments · ${m}행`);
    head(xR, '조인 결과', `inner join · ${m}행`);

    // 상자 한 칸: 왼쪽 키(굵게), 오른쪽 보조
    const pad = ctx.clamp(colW * 0.05, 6, 14);
    const box = (x, y, key, main, note, opt = {}) => {
      const g = ctx.el('g');
      if (opt.dash) ctx.el('rect', { class: 'viz-outline is-plan', x: x + 0.75, y: y + 0.75, width: colW - 1.5, height: rh - 1.5, rx: Math.min(9, rh / 3) }, g);
      else ctx.el('rect', { class: 'viz-box' + (opt.lift ? ' is-lift' : ''), x, y, width: colW, height: rh, rx: Math.min(9, rh / 3) }, g);
      const kw = Math.min(colW * 0.3, Math.max(mw(key, cs, 'viz-label', 700), cs) + pad);
      ctx.text(g, key, { x: x + pad, y: y + rh / 2, size: cs, cls: opt.dash ? 'viz-tick' : 'viz-label', weight: 700, maxW: kw, keep: false });
      const tx = x + pad + kw + pad * 0.4, tw = colW - (tx - x) - pad;
      if (tw > ts * 1.5 && main) {
        if (sub && note) {
          ctx.text(g, main, { x: tx, y: y + rh / 2 - ts * 0.55, size: cs, cls: opt.dash ? 'viz-tick' : 'viz-label', maxW: tw, keep: false });
          ctx.text(g, note, { x: tx, y: y + rh / 2 + cs * 0.75, size: ts, cls: 'viz-tick', maxW: tw, keep: false });
        } else ctx.text(g, main, { x: tx, y: y + rh / 2, size: cs, cls: opt.dash ? 'viz-tick' : 'viz-label', maxW: tw, keep: false });
      }
      marks.push(g);
    };
    const qtyS = (o) => (Number.isFinite(o.qty) ? `수량 ${ctx.fmt(o.qty, { unit: false, format: Math.abs(o.qty) >= 1e4 ? 'compact' : 'number' })}` : '');

    // 주문: 짝 있는 주문은 자기 출고 묶음 가운데, 짝 없는 주문은 아래 칸
    const oy = new Map();
    matched.forEach((o) => {
      const idx = shipsO.map((s, i) => (s.key === o.key ? i : -1)).filter((i) => i >= 0);
      oy.set(o, (sy(idx[0]) + sy(idx[idx.length - 1])) / 2);
    });
    lonely.forEach((o, k) => oy.set(o, sy(m + k)));
    orders.forEach((o) => {
      const dash = lonely.includes(o);
      box(xO, oy.get(o), o.key, o.item || qtyS(o), o.item ? qtyS(o) : '', { dash });
    });
    // 출고 기록과 결과 행
    shipsO.forEach((s, i) => {
      const o = orders.find((q) => q.key === s.key);
      box(xS, sy(i), s.key, s.label, '', {});
      box(xR, sy(i), s.key, s.label, o ? (o.item || qtyS(o)) : '', { lift: o === hero });
    });
    // 짝 없는 주문 → 결과 칸에 빠짐 표시
    lonely.forEach((o, k) => {
      const y = sy(m + k) + rh / 2;
      const s = narrow ? '빠짐' : `짝 없음 · 결과에서 빠짐`;
      texts.push(ctx.text(svg, s, { x: xS, y, size: ts, cls: 'viz-tick', maxW: colW * 2 + gutter, keep: false }));
    });

    // 선: 주문 → 출고(키 일치), 출고 → 결과
    const curve = (x1, y1, x2, y2) => { const mx = (x1 + x2) / 2; return `M${x1},${y1} C${mx},${y1} ${mx},${y2} ${x2},${y2}`; };
    shipsO.forEach((s, i) => {
      const o = orders.find((q) => q.key === s.key);
      const y1 = oy.get(o) + rh / 2, y2 = sy(i) + rh / 2;
      const p = ctx.el('path', { class: 'viz-pipe r2', d: curve(xO + colW + 1, y1, xS - 1, y2), fill: 'none' });
      if (o === hero) { p.style.stroke = ctx.focusStroke({ x1: xO + colW, y1: 0, x2: xS, y2: 0 }); p.style.strokeWidth = '2.5px'; }
      else p.style.strokeWidth = '1.75px';
      pipes.push(p);
      const q = ctx.el('path', { class: 'viz-pipe r3', d: `M${xS + colW + 1},${y2} H${xR - 1}`, fill: 'none' });
      q.style.strokeWidth = '1.25px';
      pipes.push(q);
    });

    // 강조: 확장 묶음 괄호 → 줄기 → 받침
    const idx = shipsO.map((s, i) => (s.key === hero.key ? i : -1)).filter((i) => i >= 0);
    const yA = sy(idx[0]) + rh / 2, yB = sy(idx[idx.length - 1]) + rh / 2, mid = (yA + yB) / 2;
    const bx = xR + colW + brG;
    idx.forEach((i) => { const l = ctx.el('line', { class: 'viz-pipe r3', x1: xR + colW + 1, y1: sy(i) + rh / 2, x2: bx, y2: sy(i) + rh / 2 }); l.style.strokeWidth = '1.25px'; pipes.push(l); });
    if (idx.length > 1) pipes.push(ctx.el('line', { class: 'viz-pipe r2', x1: bx, y1: yA, x2: bx, y2: yB }));
    const plX = bx + brG * 1.6, plWr = W - plX;
    const plH = ctx.clamp(rh * 1.7, ts * 3.2, 120);
    const plY = ctx.clamp(mid - plH / 2, headH, H - plH);
    const sw = ctx.clamp(rh * 0.14, 5, 9);
    const face = ctx.focusFill(svg, { stem: { x: bx - sw / 2, y: mid - sw / 2, w: plX - bx + sw / 2, h: sw }, plinth: { x: plX, y: plY, w: plWr, h: plH }, side: 'right', r: 14, fillet: 8 }, { dir: 'x' });
    let res = null;
    const base = { box: face.vizPlinth, value: nHero, unit: '행', on: face, out: 'none', kind: 'diagram', min: ctx.fs(18), align: 'center' };
    const tries = plH >= ts * 4.2 ? [{ label: `주문 ${String(hero.key).slice(0, 6)} 한 행이`, sub: '불어난 결과' }, { label: `주문 ${String(hero.key).slice(0, 6)}` }, {}] : [{}];
    for (let i = 0; i < tries.length; i += 1) {
      res = ctx.numberIn(svg, { ...base, ...tries[i], shrink: false });
      if (res.g && (i === tries.length - 1 || res.size >= plH * 0.42)) break;
      if (res.g) { res.g.remove(); res = null; }
    }

    const e1 = ctx.enter(marks, { kind: 'fade', stagger: 14, duration: 300 });
    ctx.enter(texts, { kind: 'fade', delay: 60, duration: 340 });
    ctx.enter(pipes, { kind: 'fade', delay: e1 * 0.5, duration: 380 });
    const e2 = ctx.enter(face, { kind: 'fade', dx: -8, delay: e1 * 0.8, duration: 520 });
    ctx.enter(res && res.g, { kind: 'fade', dy: 6, delay: e2 - 200, duration: 400 });
  }
});
