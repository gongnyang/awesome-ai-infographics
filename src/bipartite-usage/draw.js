/* 이분 사용 지도(위 → 아래): 위 줄은 쓰는 쪽(사람·팀) 흰 칸, 아래 줄은 쓰이는 쪽(도구) 흰 칸(1px 테), 그 사이를 쓴 횟수만큼 굵은 띠로 이음.
   칸 폭은 합계. 가장 많은 쪽이 쓰는 도구 하나(focus)만 강조 받침으로 칠하고 그 안에 합계와 쓰는 쪽 수.
   그리로 들어오는 띠만 옅은 강조 그라디언트(위에서 아래로 짙어짐)로 모든 칸에서 한 곳으로 모이는 모양이 보이게 하고,
   나머지 띠는 남색을 아주 옅게 겹침. 킷 v1.4 */
VIZ.define({
  schema: { links: { min: 1, max: 80, row: { from: 'text', to: 'text', value: 'num' } } },
  fields: { fromName: 'text?', toName: 'text?', sub: 'text?' },
  draw(ctx, d) {
    const { W, H } = ctx;
    if (W < 160 || H < 140) return ctx.empty('그릴 자리가 너무 좁음');
    const unit = d.unit === undefined || d.unit === null ? '' : String(d.unit);
    const fromName = d.fromName ? String(d.fromName) : '곳';
    const toName = d.toName ? String(d.toName) : '개';

    // 연결: 같은 from·to 는 합침, 0 이하는 뺌
    const pair = new Map(), fromOrder = [], toOrder = [];
    d.links.forEach((l) => {
      const f = String(l.from).trim(), t = String(l.to).trim(), v = Number.isFinite(l.value) && l.value > 0 ? l.value : 0;
      if (!f || !t || !v) return;
      if (!fromOrder.includes(f)) fromOrder.push(f);
      if (!toOrder.includes(t)) toOrder.push(t);
      const k = f + '\u0000' + t;
      pair.set(k, (pair.get(k) || 0) + v);
    });
    if (!pair.size) return ctx.empty('횟수가 0보다 큰 연결이 없음');

    // 칸이 많으면 합계 작은 것을 「그 밖」 하나로 합침(위 10칸, 아래 6칸)
    const totals = (names, side) => names.map((nm) => ({ name: nm, v: [...pair.entries()].filter(([k]) => k.split('\u0000')[side] === nm).reduce((s, [, v]) => s + v, 0) }));
    const squeeze = (names, side, cap, word) => {
      if (names.length <= cap) return { list: names.slice(), map: (x) => x };
      const keep = totals(names, side).sort((p, q) => q.v - p.v).slice(0, cap - 1).map((o) => o.name);
      const restN = names.length - keep.length, other = `그 밖 ${restN}${word}`;
      return { list: names.filter((x) => keep.includes(x)).concat([other]), map: (x) => (keep.includes(x) ? x : other) };
    };
    const capTop = W < 700 ? 8 : 10;
    const sqF = squeeze(fromOrder, 0, capTop, fromName === '곳' ? '곳' : fromName);
    const sqT = squeeze(toOrder, 1, W < 700 ? 5 : 6, toName === '개' ? '개' : '종');
    const links = new Map();
    pair.forEach((v, k) => {
      const [f, t] = k.split('\u0000');
      const kk = sqF.map(f) + '\u0000' + sqT.map(t);
      links.set(kk, (links.get(kk) || 0) + v);
    });
    const tops = sqF.list.map((name, i) => ({ name, i, v: 0, out: [] }));
    const bots = sqT.list.map((name) => ({ name, v: 0, inn: [], idx: 0 }));
    const L = [];
    links.forEach((v, k) => {
      const [f, t] = k.split('\u0000');
      const a = tops.find((o) => o.name === f), b = bots.find((o) => o.name === t);
      const l = { a, b, v };
      a.v += v; b.v += v; a.out.push(l); b.inn.push(l); L.push(l);
    });
    const total = L.reduce((s, l) => s + l.v, 0);

    // 강조: focus 이름, 없으면 쓰는 쪽이 가장 많은 도구(같으면 합계 큰 것)
    // 쓰는 쪽 수는 합치기 전 이름으로 셈(「그 밖」 칸 하나가 여러 쪽일 수 있음)
    bots.forEach((b) => {
      const who = new Set();
      pair.forEach((v, k) => { const [f, t] = k.split('\u0000'); if (sqT.map(t) === b.name) who.add(f); });
      b.reach = who.size; b.score = b.reach * total * 10 + b.v;
    });
    const fi = ctx.focus(bots, d.focus, { by: 'score', name: 'name' });
    const F = fi >= 0 ? bots[fi] : null;

    // 아래 줄 순서: 들어오는 띠의 위 칸 위치 평균(횟수 가중) → 띠가 덜 엇갈림
    bots.forEach((b) => { b.idx = b.inn.reduce((s, l) => s + l.a.i * l.v, 0) / Math.max(1, b.v); });
    bots.sort((p, q) => p.idx - q.idx);

    const fs = ctx.fs(16), ls = ctx.fs(15), vs = ctx.fs(16);
    const rad = parseFloat(ctx.css('--mark-radius')) || 0;
    const gap = ctx.clamp(W * 0.01, 4, 12);
    const pad = ctx.clamp(fs * 0.6, 6, 12);

    // 세로: 위 줄 · 띠 · 아래 줄(강조 칸이 판 높이 약 42%)
    const hc = ctx.clamp(H * 0.11, fs * 2.1, H * 0.15);
    const ht = ctx.clamp(Math.min(H * 0.2, fs * 6), fs * 4.2, H * 0.3);
    const y0 = hc, y1 = H - ht;

    // 가로: 칸 폭 = 이름이 드는 최소 폭 + 남는 폭을 합계에 비례
    const lay = (list, needOf) => {
      const n = list.length, room = W - gap * (n - 1);
      const need = list.map((o) => Math.min(room / n, needOf(o)));
      const free = Math.max(0, room - need.reduce((s, x) => s + x, 0));
      const sv = list.reduce((s, o) => s + o.v, 0);
      let x = 0;
      list.forEach((o, i) => { o.w = need[i] + free * ctx.div(o.v, sv, 1 / n); o.x = x; x += o.w + gap; });
    };
    lay(tops, (o) => ctx.measure(o.name, { size: ls, cls: 'viz-in-label', weight: 600 }) + pad * 2);
    lay(bots, (o) => (o === F ? 0 : Math.max(ctx.measure(o.name, { size: ls, cls: 'viz-in-label' }), ctx.measure(ctx.fmt(o.v, { digits: 0, unit: false }) + unit, { size: vs * 1.15, cls: 'viz-in-value' })) + pad * 2));
    // 강조 칸이 숫자를 넣을 만큼 넓지 않으면 다른 칸에서 덜어 옴
    if (F) {
      const want = Math.min(W * 0.42, Math.max(F.w, ht * 3.2));
      if (F.w < want) {
        const others = bots.filter((b) => b !== F), extra = want - F.w;
        const spare = others.reduce((s, b) => s + Math.max(0, b.w - fs * 3.2), 0);
        if (spare > 0) {
          const take = Math.min(extra, spare);
          others.forEach((b) => { b.w -= take * Math.max(0, b.w - fs * 3.2) / spare; });
          F.w += take;
          let x = 0; bots.forEach((b) => { b.x = x; x += b.w + gap; });
        }
      }
    }

    // 띠 굵기: 위·아래 같은 눈금, 가장 빡빡한 칸에 맞춤
    let k = Infinity;
    tops.forEach((o) => { k = Math.min(k, ctx.div(o.w * 0.92, o.v, Infinity)); });
    bots.forEach((o) => { k = Math.min(k, ctx.div(o.w * 0.92, o.v, Infinity)); });
    if (!Number.isFinite(k) || !(k > 0)) k = 1;
    // 칸 안 출발·도착 자리: 위 칸은 아래 칸 순서대로, 아래 칸은 위 칸 순서대로, 가운데 정렬
    const pos = new Map(bots.map((b, i) => [b, i]));
    tops.forEach((o) => {
      o.out.sort((p, q) => pos.get(p.b) - pos.get(q.b));
      let x = o.x + (o.w - o.v * k) / 2;
      o.out.forEach((l) => { l.xa = x; l.w = l.v * k; x += l.w; });
    });
    bots.forEach((b) => {
      b.inn.sort((p, q) => p.a.i - q.a.i);
      let x = b.x + (b.w - b.v * k) / 2;
      b.inn.forEach((l) => { l.xb = x; x += l.v * k; });
    });
    const ym = (y0 + y1) / 2;
    const ribbon = (l) => `M${l.xa},${y0} C${l.xa},${ym} ${l.xb},${ym} ${l.xb},${y1} L${l.xb + l.w},${y1} C${l.xb + l.w},${ym} ${l.xa + l.w},${ym} ${l.xa + l.w},${y0} Z`;
    const rr = Math.min(rad * 2, 8);
    const rectD = (x, y, w, h, r) => {
      const q = Math.min(r, w / 2, h / 2);
      return `M${x + q},${y} H${x + w - q} Q${x + w},${y} ${x + w},${y + q} V${y + h - q} Q${x + w},${y + h} ${x + w - q},${y + h} H${x + q} Q${x},${y + h} ${x},${y + h - q} V${y + q} Q${x},${y} ${x + q},${y} Z`;
    };

    // 도구 명도: 강조를 뺀 도구를 합계 순으로
    const rank = bots.filter((b) => b !== F).sort((p, q) => q.v - p.v);
    const stOf = (b) => Math.min(3, rank.indexOf(b) + 1);
    const fmtV = (v) => ctx.fmt(v, { digits: 0, unit: false }) + unit;

    // 띠: 강조 아닌 것은 제 도구 명도로 옅게(겹치면 진해짐)
    const thin = [];
    L.filter((l) => l.b !== F).forEach((l) => {
      const p = ctx.el('path', { d: ribbon(l) });
      p.style.fill = 'var(--ink-ramp-3)';
      p.style.fillOpacity = '0.18';
      ctx.el('title', null, p).textContent = `${l.a.name} → ${l.b.name} ${fmtV(l.v)}`;
      thin.push(p);
    });

    // 위 줄 칸: 쓰는 쪽 이름
    const chips = [];
    tops.forEach((o) => {
      const g = ctx.el('g');
      const hot = F && o.out.some((l) => l.b === F);
      const r = ctx.el('rect', { class: 'viz-box', x: o.x + 0.5, y: 0.5, width: o.w - 1, height: hc - 1, rx: rr }, g);
      ctx.el('title', null, r).textContent = `${o.name} ${fmtV(o.v)}`;
      const mw = o.w - pad * 1.2;
      if (mw >= ls * 1.4) ctx.text(g, o.name, { x: o.x + o.w / 2, y: hc / 2, size: ls, cls: hot ? 'viz-label is-focus' : 'viz-label', anchor: 'middle', weight: 650, maxW: mw, keep: false });
      chips.push(g);
    });

    // 강조: 도구 칸과 그리로 들어오는 띠를 한 면으로
    let face = null, res = null;
    if (F) {
      // 들어오는 띠: 옅은 강조 그라디언트(위 → 아래로 받침 쪽이 짙음)
      const grad = ctx.focusStroke({ x1: 0, y1: y0, x2: 0, y2: y1 });
      F.inn.forEach((l) => {
        const p = ctx.el('path', { d: ribbon(l) });
        p.style.fill = grad;
        p.style.fillOpacity = '0.4';
        ctx.el('title', null, p).textContent = `${l.a.name} → ${F.name} ${fmtV(l.v)}`;
        thin.push(p);
      });
      face = ctx.focusFill(ctx.svg, { x: F.x, y: y1, w: F.w, h: ht, r: rr * 1.4 }, { dir: 'y' });
      ctx.el('title', null, face).textContent = `${F.name} ${fmtV(F.v)} · ${F.reach}${fromName}`;
      const all = F.reach === fromOrder.length && fromOrder.length > 1;
      const share = `전체의 ${ctx.fmt(ctx.div(F.v * 100, total), { format: 'percent', digits: 0 })}`;
      const reach = all ? `${F.reach}개 ${fromName} 전부` : `${F.reach}개 ${fromName}`;
      const sub = d.sub !== undefined ? String(d.sub) : `${reach} · ${share}`;
      const box = { x: F.x, y: y1, w: F.w, h: ht };
      const base = { box, value: F.v, digits: 0, unit, on: face, out: 'none', align: 'side', kind: 'diagram' };
      for (const t of [{ label: F.name, sub, labelLines: 1, shrink: false }, { label: F.name, sub: reach, shrink: false }, { label: F.name, shrink: false }, { label: F.name, align: 'bl', min: ctx.fs(20) }, { align: 'bl', min: ctx.fs(18) }]) {
        res = ctx.numberIn(ctx.svg, { ...base, ...t });
        if (res.g) break;
      }
      if (!res.g) res = null;
    }

    // 아래 줄 나머지 칸: 이름 + 합계
    const blocks = [], reachRows = [];
    bots.forEach((b) => {
      if (b === F) return;
      const st = stOf(b), g = ctx.el('g');
      const r = ctx.el('rect', { class: 'viz-box', x: b.x + 0.5, y: y1 + 0.5, width: b.w - 1, height: ht - 1, rx: rr }, g);
      ctx.el('title', null, r).textContent = `${b.name} ${fmtV(b.v)} · ${b.reach}${fromName}`;
      // 이름(두 줄까지) + 합계. 칸이 좁으면 여백을 줄이고, 합계가 안 들어가면 이름만
      const p2 = ctx.clamp(b.w * 0.1, 5, 14), mw = b.w - p2 * 2, on = 'is-bare';
      let yy = y1 + p2 + ls * 0.1;
      if (mw >= ls * 1.4) {
        const nl = ctx.wrap(b.name, mw, { size: ls, cls: 'viz-in-label', weight: 600 }, 2);
        nl.forEach((s) => { ctx.text(g, s, { x: b.x + p2, y: yy + ls * 0.55, size: ls, cls: 'viz-label is-focus', weight: 600, keep: false }); yy += ls * 1.25; });
        const val = fmtV(b.v);
        for (const sz of [vs * 1.15, ls]) {
          if (ctx.measure(val, { size: sz, cls: 'viz-in-value' }) <= mw && yy + sz * 1.3 <= H - p2) {
            ctx.text(g, val, { x: b.x + p2, y: yy + sz * 0.6, size: sz, cls: 'viz-value', keep: false });
            yy += sz * 1.3;
            break;
          }
        }
      }
      const rs = `${b.reach}${fromName}`, rsz = ctx.fs(14);
      reachRows.push({ g, x: b.x + p2, rs, rsz, on, y: H - p2 - rsz * 0.6, ok: H - p2 - rsz * 1.2 > yy + rsz * 1.2 && ctx.measure(rs, { size: rsz, cls: 'viz-in-label' }) <= mw });
      blocks.push(g);
    });
    // 쓰는 쪽 수: 칸 아래쪽. 모든 칸에 들어갈 때만(일부만 보이면 빠진 칸이 0으로 읽힘)
    if (reachRows.length && reachRows.every((q) => q.ok)) {
      reachRows.forEach((q) => { const t = ctx.text(q.g, q.rs, { x: q.x, y: q.y, size: q.rsz, cls: 'viz-tick', keep: false }); });
    }

    const t1 = ctx.enter(chips, { kind: 'fade', delay: 0, stagger: 40, duration: 360 });
    const t2 = ctx.enter(thin, { kind: 'fade', dy: -8, delay: t1 - 200, stagger: 15, duration: 420 });
    const t3 = ctx.enter(blocks, { kind: 'fade', delay: t1 - 150, stagger: 50, duration: 380 });
    const t4 = face ? ctx.enter(face, { kind: 'fade', dy: -10, delay: Math.max(t2, t3) - 300, duration: 560 }) : 0;
    ctx.enter(res && res.g, { kind: 'fade', dy: 8, delay: t4 - 180, duration: 420 });
  }
});
