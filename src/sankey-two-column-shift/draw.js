/* 두 열 생키: 왼쪽 앞 시점 분류, 오른쪽 뒤 시점 분류, 그 사이를 양만큼 굵은 띠로 이음. 띠는 앞쪽 절반에서 휘고 뒤쪽은 곧게 내려앉음.
   같은 칸에 머문 띠는 옅게, 다른 칸으로 건너간 띠는 진하게, 가장 굵게 건너간 띠 하나는 강조 면으로 칠해 내려앉는 끝에 옮긴 양. 킷 v1.2 */
VIZ.define({
  schema: { links: { min: 1, max: 40, row: { from: 'text', to: 'text', value: 'num+' } } },
  fields: { fromName: 'text?', toName: 'text?', sub: 'text?' },
  draw(ctx, d) {
    const { W, H } = ctx;
    if (W < 120 || H < 80) return ctx.empty('그릴 자리가 너무 좁음');
    // 같은 출발·도착은 합침
    const map = new Map();
    d.links.forEach((l) => {
      if (!(l.value > 0)) return;
      const k = `${l.from}\u0000${l.to}`;
      if (map.has(k)) map.get(k).value += l.value;
      else map.set(k, { from: String(l.from), to: String(l.to), value: l.value, label: `${l.from} → ${l.to}` });
    });
    const links = [...map.values()];
    if (!links.length) return ctx.empty('옮긴 양이 모두 0');

    // 열 순서: 왼쪽은 처음 나온 순서, 오른쪽은 왼쪽과 같은 이름을 먼저 같은 순서로, 새 이름은 뒤에
    const lefts = [], rights = [];
    links.forEach((l) => { if (!lefts.includes(l.from)) lefts.push(l.from); });
    lefts.forEach((n) => { if (links.some((l) => l.to === n)) rights.push(n); });
    links.forEach((l) => { if (!rights.includes(l.to)) rights.push(l.to); });
    const sum = (f) => (n) => links.filter((l) => l[f] === n).reduce((s, l) => s + l.value, 0);
    const L = lefts.map((n) => ({ name: n, v: sum('from')(n) })), R = rights.map((n) => ({ name: n, v: sum('to')(n) }));
    const tot = links.reduce((s, l) => s + l.value, 0);

    // 강조: 이름(「앞 → 뒤」)|번호, 없으면 다른 칸으로 건너간 띠 가운데 가장 굵은 것
    let fi;
    if (d.focus === undefined || d.focus === null || d.focus === '') {
      fi = -1;
      links.forEach((l, i) => { if (l.from !== l.to && (fi < 0 || l.value > links[fi].value)) fi = i; });
    } else fi = ctx.focus(links, d.focus, { fallback: 'max' });

    // 자리: 머리 줄, 양 끝 기둥, 기둥 사이 간격
    const fs = ctx.fs(16), hs = ctx.fs(17), head = hs * 2.2;
    const cw = ctx.clamp(W * 0.13, Math.min(64, W * 0.2), 170);
    const x1 = cw, x2 = W - cw, xl = x1 + (x2 - x1) * 0.52, xm = (x1 + xl) / 2;
    const gapOf = (n) => Math.min(ctx.clamp(H * 0.022, 4, 14), (H - head) * 0.25 / Math.max(1, n - 1));
    const gL = gapOf(L.length), gR = gapOf(R.length);
    const k = Math.min(ctx.div(H - head - gL * (L.length - 1), tot), ctx.div(H - head - gR * (R.length - 1), tot));
    let y = head;
    L.forEach((n) => { n.y = y; n.h = n.v * k; n.off = n.y; y += n.h + gL; });
    y = head;
    R.forEach((n) => { n.y = y; n.h = n.v * k; n.off = n.y; y += n.h + gR; });
    // 띠 자리: 출발 칸 안은 도착 순서대로, 도착 칸 안은 출발 순서대로
    const Lof = (nm) => L.find((n) => n.name === nm), Rof = (nm) => R.find((n) => n.name === nm);
    links.slice().sort((a, b) => rights.indexOf(a.to) - rights.indexOf(b.to)).forEach((l) => { const n = Lof(l.from); l.ya = n.off; n.off += l.value * k; });
    links.slice().sort((a, b) => lefts.indexOf(a.from) - lefts.indexOf(b.from)).forEach((l) => { const n = Rof(l.to); l.yb = n.off; n.off += l.value * k; });
    links.forEach((l) => { l.h = l.value * k; });
    const ribbon = (l, x0, x3) => `M${x0},${l.ya} C${xm},${l.ya} ${xm},${l.yb} ${xl},${l.yb} L${x3},${l.yb} L${x3},${l.yb + l.h} L${xl},${l.yb + l.h} C${xm},${l.yb + l.h} ${xm},${l.ya + l.h} ${x0},${l.ya + l.h} Z`;

    const rad = parseFloat(ctx.css('--mark-radius')) || 0;
    const glow = ctx.theme === 'glow';
    const stays = [], moves = [], marks = [], late = [];
    links.forEach((l, i) => {
      if (i === fi || l.h <= 0) return;
      const stay = l.from === l.to;
      const p = ctx.el('path', { class: ctx.step(stay ? 4 : 1), d: ribbon(l, x1, x2), opacity: glow ? (stay ? 0.75 : 1) : (stay ? 0.5 : 0.9) });
      ctx.el('title', null, p).textContent = `${l.label} ${ctx.fmt(l.value)}`;
      (stay ? stays : moves).push(p);
      // 건너간 띠: 내려앉는 곧은 끝 안에 출발 이름과 양
      if (!stay) {
        const box = { x: xl, y: l.yb, w: x2 - xl, h: l.h };
        for (const t of [{ label: `${l.from}에서`, value: l.value }, { value: l.value }]) {
          const li = ctx.labelIn(ctx.svg, { box, ...t, unit: d.unit || '', digits: 0, step: 2, layout: 'row', out: 'none' });
          if (li.inside) { late.push(li.g); break; }
          li.g.remove();
        }
      }
    });

    // 기둥: 앞·뒤 분류. 안에 이름과 양
    const node = (n, x) => {
      if (n.h <= 0) return;
      const r = ctx.el('rect', { class: ctx.step(0), x, y: n.y, width: cw, height: n.h, rx: Math.min(rad, n.h / 2) });
      ctx.el('title', null, r).textContent = `${n.name} ${ctx.fmt(n.v)}`;
      marks.push(r);
      const box = { x, y: n.y, w: cw, h: n.h };
      for (const t of [{ label: n.name, value: n.v, layout: 'stack' }, { label: n.name, value: n.v, layout: 'stack', lines: 2 }, { label: n.name, layout: 'stack' }, { label: n.name, layout: 'stack', lines: 2 }]) {
        const li = ctx.labelIn(ctx.svg, { box, ...t, unit: d.unit || '', digits: 0, step: 1, out: 'none' });
        if (li.inside) { late.push(li.g); break; }
        li.g.remove();
      }
    };
    L.forEach((n) => node(n, 0));
    R.forEach((n) => node(n, x2));

    // 강조 띠와 옮긴 양: 곧은 끝(오른쪽)에 숫자, 앞에 「앞 → 뒤」
    let face = null, num = null;
    if (fi >= 0 && links[fi].h > 0) {
      const l = links[fi];
      face = ctx.focusFill(ctx.svg, { d: ribbon(l, x1, x2) }, { dir: 'x' });
      const from = Lof(l.from);
      const sub = d.sub !== undefined ? d.sub : `${l.from}의 ${ctx.fmt(ctx.div(l.value * 100, from.v), { format: 'percent', digits: 0 })}`;
      const box = { x: xl, y: l.yb, w: x2 - xl, h: l.h };
      const base = { box, value: l.value, unit: d.unit || '', digits: 0, on: face, out: 'none', align: 'split' };
      for (const t of [{ label: l.label, sub }, { label: l.label }, {}, { min: ctx.fs(20) }, { align: 'br', min: ctx.fs(18) }]) {
        num = ctx.numberIn(ctx.svg, { ...base, ...t });
        if (num.g) break;
      }
      if (!num.g) num = null;
    }

    // 머리: 기둥 위 시점 이름과 합계
    const headOf = (name, x, anchor) => {
      const g = ctx.el('g'), hw = cw + (x2 - x1) * 0.4;
      const t1 = name ? ctx.text(g, name, { x, y: hs * 0.8, size: hs, cls: 'viz-label is-focus', anchor, maxW: hw * 0.6 }) : null;
      const w1 = t1 ? t1.vizW + hs * 0.5 : 0;
      ctx.text(g, `합계 ${ctx.fmt(tot, { digits: 0 })}`, { x: anchor === 'start' ? x + w1 : x - w1, y: hs * 0.8, size: ctx.fs(fs * 0.95), cls: 'viz-tick', anchor, maxW: Math.max(10, hw - w1) });
      return g;
    };
    late.push(headOf(d.fromName, 0, 'start'), headOf(d.toName, W, 'end'));

    const t0 = face ? ctx.enter(face, { kind: 'fade', delay: 150, duration: 650, dx: -16 }) : 0;
    ctx.enter(num && num.g, { kind: 'fade', delay: t0 - 100, duration: 420 });
    const t1 = ctx.enter(marks, { kind: 'grow', axis: 'y', origin: 'center', delay: 0, stagger: 40, duration: 450 });
    const t2 = ctx.enter(moves, { kind: 'fade', delay: t1 - 150, stagger: 70, duration: 550, dx: -12 });
    ctx.enter(stays, { kind: 'fade', delay: t1, stagger: 50, duration: 500 });
    ctx.enter(late.filter(Boolean), { kind: 'fade', delay: Math.max(t0, t2) - 200, duration: 400 });
  }
});
