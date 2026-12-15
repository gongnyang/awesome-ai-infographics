/* 모델 계보 나무(가로 시간축): 가로는 출시 시점, 계열마다 한 줄(왼쪽 끝에 계열 이름). 계열은 그 계열의 첫 항목부터 끝 항목까지 옅은 캡슐(가는 테).
   부모에서 아이로 가는 가지는 남색 선. 같은 계열이면 곧게, 다른 계열로 갈라지면 S자로 휘어 그 계열 줄로 들어감. 선 굵기·짙기는 아이 항목의 값(높을수록 굵고 짙음).
   마디는 흰 고리 + 남색 심. 지금 쓰는 항목 하나는 출시 시점에 붙은 작은 강조 받침(유일한 강조 면)에 값, 뿌리에서 그 항목까지 조상 사슬은 강조로 들어오는 그라디언트 선. 킷 v1.4 */
VIZ.define({
  schema: { rows: { min: 2, max: 16, row: { label: 'text', parent: 'text?', t: 'num|text', group: 'text?', value: 'num?' } } },
  fields: { sub: 'text?' },
  draw(ctx, d) {
    const { W, H } = ctx;
    if (W < 160 || H < 120) return ctx.empty('그릴 자리가 너무 좁음');

    // 시점: 수(2024.5)나 글('2024-05', '2024.05', '2024')
    const when = (v) => {
      if (typeof v === 'number') return isFinite(v) ? v : NaN;
      const m = /^\s*(\d{4})(?:\s*[-./]\s*(\d{1,2}))?/.exec(String(v));
      if (!m) return NaN;
      return Number(m[1]) + (m[2] ? ctx.clamp(Number(m[2]), 1, 12) - 1 : 0) / 12;
    };
    const nodes = new Map();
    d.rows.forEach((r, i) => {
      const k = String(r.label).trim(), tt = when(r.t);
      if (!k || nodes.has(k) || !isFinite(tt)) return;
      nodes.set(k, {
        label: k, up: r.parent === undefined || r.parent === null ? '' : String(r.parent).trim(), t: tt, i,
        grp: r.group === undefined || r.group === null ? '' : String(r.group).trim(),
        v: typeof r.value === 'number' && isFinite(r.value) ? r.value : null
      });
    });
    let all = [...nodes.values()];
    if (all.length < 2) return ctx.empty('시점을 읽을 수 있는 항목이 둘 이상 필요함');
    all.forEach((n) => { n.par = n.up && n.up !== n.label ? nodes.get(n.up) || null : null; });
    // 부모 사슬이 돌면 끊음
    all.forEach((n) => {
      const seen = new Set([n]);
      for (let p = n.par; p; p = p.par) { if (seen.has(p)) { n.par = null; break; } seen.add(p); }
    });
    // 계열: 자기 값, 없으면 조상 값
    all.forEach((n) => { let g = ''; for (let p = n; p && !g; p = p.par) g = p.grp; n.g = g || '계보'; });
    const order = all.slice().sort((a, b) => a.t - b.t || a.i - b.i);
    const lanes = [];
    order.forEach((n) => { if (!lanes.includes(n.g)) lanes.push(n.g); });
    lanes.splice(6);
    all = all.filter((n) => lanes.includes(n.g));
    all.forEach((n) => { if (n.par && !lanes.includes(n.par.g)) n.par = null; });
    if (all.length < 2) return ctx.empty('그릴 항목이 둘 이상 필요함');

    const fi = ctx.focus(all, undefined, { by: 't', fallback: 'max' });
    const fn = fi >= 0 ? all[fi] : null;
    const chain = new Set();
    let rootN = fn;
    for (let p = fn; p; p = p.par) { chain.add(p); rootN = p; }


    // 세로: 아래 시점 글 줄, 위는 계열 줄. 강조 계열 줄만 조금 넓게(받침 자리)
    const fs = ctx.fs(15), ts = ctx.fs(14), gs = ctx.fs(15);
    const axisH = ts * 2.1, availH = Math.max(1, H - axisH);
    const L = lanes.length, fl = fn ? lanes.indexOf(fn.g) : -1;
    const kF = fl < 0 || L === 1 ? 1 : 1.35;
    const hO = availH / (L - 1 + kF), hF = fl < 0 ? hO : availH - hO * (L - 1);
    const lane = [];
    let acc = 0;
    lanes.forEach((g, i) => { const h = i === fl ? hF : hO; lane.push({ g, y0: acc, h, y: acc + h / 2 }); acc += h; });

    // 가로: 왼쪽 계열 이름 칸, 오른쪽 받침 자리
    const gw = Math.min(W * 0.2, Math.max(...lanes.map((g) => ctx.measure(g, { size: gs, cls: 'viz-label', weight: 700 }))) + fs * 1.2);
    const wMax = ctx.clamp(hO * 0.06, 3, 5.5), wMin = Math.max(1.25, wMax * 0.3);
    const vals = all.filter((n) => n.v !== null).map((n) => n.v);
    const vlo = vals.length ? Math.min(...vals) : 0, vhi = vals.length ? Math.max(...vals) : 0;
    const kOf = (n) => (n.v === null ? 0.5 : vhi > vlo ? ctx.div(n.v - vlo, vhi - vlo) : 0.7);
    const wOf = (n) => wMin + (wMax - wMin) * kOf(n);
    const cardW = fn ? Math.min(W * 0.42, Math.max(fs * 9, W * (ctx.narrow ? 0.4 : 0.3))) : 0;
    const tmin = Math.min(...all.map((n) => n.t)), tmax = Math.max(...all.map((n) => n.t));
    const rN = ctx.clamp(Math.min(hO * 0.13, fs * 0.55), 4, 9);
    const x0 = gw + rN + 6, x1 = Math.max(x0 + 1, W - Math.max(cardW, fs * 6));
    const xs = ctx.linear(tmax > tmin ? [tmin, tmax] : [tmin - 0.5, tmax + 0.5], [x0, x1]);
    all.forEach((n) => { n.x = xs(n.t); n.y = lane[lanes.indexOf(n.g)].y; n.w = wOf(n); n.r = rN * (0.8 + 0.35 * kOf(n)); });

    // 강조 받침: 강조 항목 출시 시점에서 오른쪽으로. 높이는 숫자 글자 높이의 2.2배 이하
    let card = null;
    if (fn) {
      const ln = lane[fl];
      const after = all.filter((n) => n !== fn && n.g === fn.g && n.t > fn.t).sort((a, b) => a.x - b.x)[0];
      const right = after ? after.x - after.r - fs * 0.5 : W;
      let cx = fn.x - fn.r - 2;
      if (!after && cx + cardW > W) cx = Math.max(gw, W - cardW);
      const ch = Math.min(ln.h * 0.84, ctx.num(92) * 1.55);
      card = { x: cx, y: ln.y - ch / 2, w: Math.max(fs * 2, Math.min(after ? right - cx : cardW, right - cx)), h: ch };
      fn.x = cx + fn.r + 2;
    }

    const rad = parseFloat(ctx.css('--mark-radius')) || 0;
    const bands = [], ribs = [], dots = [], late = [];
    // 계열 캡슐: 옅은 톤 + 1px 테
    lane.forEach((ln) => {
      const ms = all.filter((n) => n.g === ln.g);
      if (!ms.length) return;
      const bh = ctx.clamp(rN * 2 + fs * 0.7, 14, hO * 0.5);
      const a = Math.max(gw - 2, Math.min(...ms.map((n) => n.x - n.r)) - fs * 0.5);
      let b = Math.min(W, Math.max(...ms.map((n) => n.x + n.r)) + fs * 0.5);
      if (card && ln.g === fn.g) b = Math.max(b, card.x + bh);
      const rr = ctx.el('rect', { class: 'viz-cap', x: a, y: ln.y - bh / 2, width: Math.max(1, b - a), height: bh, rx: bh / 2 });
      ctx.el('title', null, rr).textContent = `${ln.g} 계열`;
      bands.push(rr);
    });

    // 가지: 남색 선. 사슬만 강조로 들어오는 그라디언트
    const curve = (xa, ya, xb, yb) => {
      if (Math.abs(ya - yb) < 0.5) return `M${xa},${ya} L${xb},${yb}`;
      const xm = (xa + xb) / 2;
      return `M${xa},${ya} C${xm},${ya} ${xm},${yb} ${xb},${yb}`;
    };
    const cold = [], hot = [];
    const fx = fn ? fn.x : W, fy = fn ? fn.y : 0, rx0 = rootN ? rootN.x : 0;
    order.forEach((n) => {
      if (!n.par || !lanes.includes(n.g)) return;
      const a = n.par, on = chain.has(n);
      const k = kOf(n), rk = k >= 0.66 ? 1 : k >= 0.33 ? 2 : 3;
      const p = ctx.el('path', { class: `viz-pipe r${rk}`, d: curve(a.x, a.y, n === fn ? card.x : n.x, n.y) });
      p.style.strokeWidth = `${on ? Math.max(n.w, wMax * 0.7) : n.w}px`;
      if (on) p.style.stroke = ctx.focusStroke({ x1: rx0, y1: fy, x2: fx, y2: fy, from: 's1', to: 's3' });
      ctx.el('title', null, p).textContent = `${a.label} → ${n.label}${n.v !== null ? ' ' + ctx.fmt(n.v, { digits: 1, unit: d.unit || '' }) : ''}`;
      (on ? hot : cold).push(p);
    });
    hot.forEach((p) => p.parentNode.appendChild(p));
    ribs.push(...cold, ...hot);
    // 마디: 흰 고리 + 남색 심. 사슬 마디는 고리가 짙음
    order.forEach((n) => {
      if (n === fn) return;
      const on = chain.has(n);
      const c = ctx.el('circle', { class: 'viz-node', cx: n.x, cy: n.y, r: n.r });
      if (on) { c.style.stroke = 'var(--mark-focus)'; c.style.strokeWidth = '2px'; }
      const core = ctx.el('circle', { class: 'viz-core', cx: n.x, cy: n.y, r: n.r * 0.42 });
      ctx.el('title', null, c).textContent = `${n.label} ${n.v !== null ? ctx.fmt(n.v, { digits: 1, unit: d.unit || '' }) : ''}`;
      dots.push(c, core);
    });

    // 강조 받침과 값
    let face = null, num = null;
    if (card) {
      face = ctx.focusFill(ctx.svg, { ...card, r: Math.min(card.h / 2, rad * 2 + 12) }, { dir: 'x' });
      const unit = d.unit || '';
      let value = fn.v, u = unit;
      if (value === null) { value = chain.size; u = '대째'; }
      const diff = fn.v !== null && rootN && rootN !== fn && rootN.v !== null ? fn.v - rootN.v : null;
      const sub = d.sub !== undefined ? d.sub
        : diff !== null ? `${rootN.label}보다 ${diff >= 0 ? '+' : '−'}${ctx.fmt(Math.abs(diff), { digits: 1, unit })}`
          : chain.size > 1 ? `${rootN.label}에서 ${chain.size - 1}번 이어짐` : undefined;
      const base = { box: card, value, unit: u, digits: 1, on: face, out: 'none', align: 'side', kind: 'diagram', max: card.h * 0.62 };
      for (const t of [{ label: fn.label, sub, labelLines: 2 }, { label: fn.label, labelLines: 2 }, { label: fn.label, align: 'bl' }, {}, { min: ctx.fs(22) }]) {
        num = ctx.numberIn(ctx.svg, { ...base, ...t, shrink: false });
        if (num.g) break;
      }
      if (!num.g) num = null;
    }

    // 이름표: 사슬 → 나머지(값 큰 순). 마디 바로 위·아래에서 빈 곳(시점 글 줄 위까지). 못 찾으면 뺌(마디 툴팁에 남음)
    const boxes = [];
    if (card) boxes.push(card);
    all.forEach((n) => { if (n !== fn) boxes.push({ x: n.x - n.r, y: n.y - n.r, w: n.r * 2, h: n.r * 2 }); });
    const hit = (b) => boxes.some((o) => b.x < o.x + o.w && b.x + b.w > o.x && b.y < o.y + o.h && b.y + b.h > o.y);
    const lastOf = new Set(lanes.map((g) => all.filter((n) => n.g === g).sort((a, b) => b.t - a.t)[0]));
    const rank = all.filter((n) => n !== fn && (!ctx.narrow || chain.has(n) || lastOf.has(n))).sort((a, b) => (chain.has(b) - chain.has(a)) || ((b.v === null ? -1 : b.v) - (a.v === null ? -1 : a.v)) || a.t - b.t);
    rank.forEach((n) => {
      const on = chain.has(n);
      const cls = on ? 'viz-label is-focus' : 'viz-label', wt = on ? 700 : 500;
      const tw = Math.min(W * 0.4, ctx.measure(n.label, { size: fs, cls, weight: wt }));
      const bh = ctx.clamp(rN * 2 + fs * 0.7, 14, hO * 0.5);
      const dy = Math.max(bh / 2, n.r) + fs * 0.75, gx = n.r + fs * 0.25;
      const tries = [[n.x, -dy, 'middle'], [n.x, dy, 'middle'], [n.x - fs * 0.2, -dy, 'start'], [n.x - fs * 0.2, dy, 'start'], [n.x + fs * 0.2, -dy, 'end'], [n.x + fs * 0.2, dy, 'end'], [n.x + gx, -dy, 'start'], [n.x + gx, dy, 'start']];
      for (const [tx, oy, an] of tries) {
        const left = an === 'end' ? tx - tw : an === 'middle' ? tx - tw / 2 : tx;
        const bx = { x: left - 2, y: n.y + oy - fs * 0.62, w: tw + 4, h: fs * 1.24 };
        if (bx.x < gw - 2 || bx.x + bx.w > W || bx.y < 0 || bx.y + bx.h > availH || hit(bx)) continue;
        boxes.push(bx);
        late.push(ctx.text(ctx.svg, n.label, { x: tx, y: n.y + oy, size: fs, cls, anchor: an, maxW: W * 0.4, weight: wt }));
        return;
      }
    });

    // 계열 이름(왼쪽 칸)
    const names = lane.map((ln, i) => ctx.text(ctx.svg, ln.g, { x: 0, y: ln.y, size: gs, cls: i === fl ? 'viz-label is-focus' : 'viz-label', maxW: gw - fs * 0.6, weight: i === fl ? 700 : 600 }));

    // 시점 글: 해마다(좁으면 건너뜀)
    const ticks = [];
    const yw = ctx.measure('2026', { size: ts, cls: 'viz-tick' });
    if (tmax - tmin >= 1) {
      const y0 = Math.ceil(tmin - 1e-9), y1 = Math.floor(tmax + 1e-9), per = xs(tmin + 1) - xs(tmin);
      const stepY = per >= yw * 1.8 ? 1 : per * 2 >= yw * 1.8 ? 2 : 5;
      for (let y = y0; y <= y1; y += 1) {
        if ((y - y0) % stepY) continue;
        ticks.push(ctx.text(ctx.svg, String(y), { x: xs(y), y: H - ts * 0.75, size: ts, cls: 'viz-tick', anchor: 'middle' }));
      }
    } else {
      ctx.ticks(tmin, tmax, 3).forEach((v) => ticks.push(ctx.text(ctx.svg, ctx.fmt(v, { digits: 2, unit: false }), { x: xs(v), y: H - ts * 0.75, size: ts, cls: 'viz-tick', anchor: 'middle' })));
    }

    const t0 = ctx.enter(bands.concat(names, ticks), { kind: 'fade', delay: 0, duration: 400 });
    const t1 = ctx.enter(ribs, { kind: 'grow', axis: 'x', delay: 150, stagger: 70, duration: 520 });
    ctx.enter(dots, { kind: 'fade', delay: 250, stagger: 30, duration: 300 });
    const t2 = face ? ctx.enter(face, { kind: 'grow', axis: 'x', delay: t1 - 300, duration: 600 }) : 0;
    ctx.enter(num && num.g, { kind: 'fade', delay: t2 - 150, duration: 420 });
    ctx.enter(late, { kind: 'fade', delay: Math.max(t0, t1) - 250, duration: 350 });
  }
});
