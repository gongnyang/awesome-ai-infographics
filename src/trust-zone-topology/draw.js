/* 신뢰 영역 구성도(정밀 표식): 사내·클라우드·외부 같은 영역은 옅은 면 + 1px 테로만 가르고, 노드는 그림자로 띄운 흰 상자.
   영역 안 연결은 왼쪽 골에 머리카락 호, 경계를 넘는 연결만 남색 관(굵기 = 양)과 화살촉. 관이 경계 틈을 지나는 곳에 짙은 남색 관문 알약.
   강조할 경계 넘는 연결 하나는 그 틈을 넓혀 관문 자체를 낮은 강조 판으로 놓고(높이는 이름 한 줄 + 숫자만큼), 들어오는 관만 그라디언트.
   관문 안에 관문 이름 한 줄과 그 연결의 양. 킷 v1.4 */
VIZ.define({
  schema: {
    nodes: { min: 2, max: 40, row: { name: 'text', zone: 'text' } },
    links: { min: 1, max: 40, row: { from: 'text', to: 'text', value: 'num+?', gate: 'text?' } }
  },
  fields: { zones: 'list?', sub: 'text?' },
  draw(ctx, d) {
    const { W, H } = ctx;
    if (W < 200 || H < 140) return ctx.empty('그릴 자리가 너무 좁음');
    const fs = ctx.fs(16), hs = ctx.fs(18), ts = ctx.fs(14);
    const rad = parseFloat(ctx.css('--mark-radius')) || 0;
    const unit = d.unit === undefined ? '건' : String(d.unit);
    const str = (v) => (typeof v === 'string' || (typeof v === 'number' && isFinite(v)) ? String(v).trim() : '');

    // 영역: zones 순서(안쪽 → 바깥), 빠진 이름은 노드에 나온 순서. 4곳까지
    const zoneNames = [];
    const addZone = (v) => { const s = str(v); if (s && !zoneNames.includes(s)) zoneNames.push(s); };
    (Array.isArray(d.zones) ? d.zones : []).forEach(addZone);
    d.nodes.forEach((r) => addZone(r.zone));
    const zoneAll = zoneNames.slice(0, 4).map((nm) => ({ label: nm, nodes: [] }));
    const byName = new Map();
    d.nodes.forEach((r) => {
      const nm = str(r.name), z = zoneAll.find((q) => q.label === str(r.zone));
      if (!nm || !z || byName.has(nm)) return;
      const o = { label: nm, z };
      byName.set(nm, o);
      z.nodes.push(o);
    });
    const zs = zoneAll.filter((z) => z.nodes.length);
    zs.forEach((z, i) => { z.i = i; });
    if (byName.size < 2) return ctx.empty('노드 둘 이상이 필요함');

    // 연결: 같은 짝은 처음 것만
    const seen = new Set(), links = [];
    d.links.forEach((r) => {
      const a = byName.get(str(r.from)), b = byName.get(str(r.to));
      if (!a || !b || a === b) return;
      const key = a.label + '\u0000' + b.label;
      if (seen.has(key)) return;
      seen.add(key);
      links.push({ a, b, v: Number.isFinite(r.value) && r.value > 0 ? r.value : 0, gate: str(r.gate), cross: a.z !== b.z });
    });

    // 강조: focus가 '출발→도착'·관문 이름·도착 이름이면 그 연결, 없으면 양이 가장 큰 경계 넘는 연결
    let cross = links.filter((l) => l.cross);
    let fl = null;
    const fspec = d.focus;
    if (cross.length && fspec !== 'none' && fspec !== false) {
      if (fspec !== undefined && fspec !== null && fspec !== '') {
        const k = String(fspec);
        fl = cross.find((l) => `${l.a.label}→${l.b.label}` === k) || cross.find((l) => l.gate === k) || cross.find((l) => l.b.label === k) || null;
      }
      if (!fl) fl = cross.reduce((m, l) => (l.v > m.v ? l : m), cross[0]);
    }

    // 가로: 영역 기둥 + 틈. 강조 연결이 들어가는 쪽 경계의 틈만 넓혀 관문 자리
    const Z = zs.length;
    const fb = fl ? (fl.b.z.i > fl.a.z.i ? fl.b.z.i - 1 : fl.b.z.i) : -1;
    const gN = ctx.clamp(W * 0.045, 18, 44);
    const gF = fl ? ctx.clamp(W * 0.23, 140, 300) : gN;
    const zw = (W - gN * Math.max(0, Z - 1 - (fl ? 1 : 0)) - (fl ? gF : 0)) / Z;
    let xx = 0;
    zs.forEach((z, i) => { z.x = xx; z.w = zw; z.gap = i < Z - 1 ? (i === fb ? gF : gN) : 0; xx += zw + z.gap; });
    const gutter = (k) => ({ x: zs[k].x + zw, w: zs[k].gap, cx: zs[k].x + zw + zs[k].gap / 2 });

    // 세로: 영역 머리(이름) 아래에 노드 칸
    const pad = ctx.clamp(Math.min(zw, H) * 0.07, 8, 18);
    const hh = hs * 2.4, bodyT = hh, bodyB = H - pad * 0.6;
    const nhMin = fs * 2.3, gapMin = fs * 0.6;
    const maxRows = Math.max(1, Math.floor((bodyB - bodyT + gapMin) / (nhMin + gapMin)));
    zs.forEach((z) => {
      let list = z.nodes;
      z.hidden = 0;
      if (list.length > maxRows) {
        const keep = Math.max(1, maxRows - 1);
        const must = fl ? list.filter((o) => o === fl.a || o === fl.b) : [];
        const rest = list.filter((o) => !must.includes(o));
        const picked = new Set(must.concat(rest).slice(0, keep));
        list = list.filter((o) => picked.has(o));
        z.hidden = z.nodes.length - list.length;
      }
      z.shown = list;
    });
    const shownSet = new Set(zs.flatMap((z) => z.shown));
    const live = links.filter((l) => shownSet.has(l.a) && shownSet.has(l.b));
    cross = live.filter((l) => l.cross);
    zs.forEach((z) => { z.inner = live.some((l) => !l.cross && l.a.z === z); });

    const lane = ctx.clamp(zw * 0.09, 10, 26);
    zs.forEach((z) => {
      const rows = z.shown.length + (z.hidden ? 1 : 0);
      const sh = (bodyB - bodyT) / rows;
      const nh = Math.max(Math.min(sh - gapMin * 0.6, ctx.clamp(sh * 0.62, nhMin, fs * 3.6)), fs * 1.6);
      const nx = z.x + pad + (z.inner ? lane : 0), nw = Math.max(fs * 2, z.x + zw - pad - nx);
      z.shown.forEach((o, i) => { o.x = nx; o.w = nw; o.h = nh; o.cy = bodyT + sh * (i + 0.5); o.y = o.cy - nh / 2; });
      z.moreY = bodyT + sh * (z.shown.length + 0.5);
      z.sh = sh;
    });

    // 선 굵기: 경계를 넘는 연결만 양에 비례(제곱근)
    const minNh = Math.min(...[...shownSet].map((o) => o.h));
    const vmax = Math.max(0, ...cross.map((l) => l.v));
    const wmax = ctx.clamp(Math.min(minNh * 0.42, H * 0.035), 5, 18), wmin = 2;
    const lw = (l) => (vmax > 0 ? wmin + (wmax - wmin) * Math.sqrt(l.v / vmax) : wmin + 1);

    // 강조 관문: 넓힌 틈 안에 낮은 판. 높이는 이름 한 줄 + 숫자만큼(숫자 글자 높이의 2.2배, 노드 칸의 1.5배 이하)
    let slab = null;
    const gLab = fl ? (fl.gate || '경계 통과') : '', lsz = ctx.fs(15);
    if (fl) {
      const g = gutter(fb), m = ctx.clamp(gN * 0.3, 5, 12);
      const sw = g.w - m * 2;
      // 숫자 크기는 판 폭이 정함 → 판 높이 = 이름 한 줄 + 숫자 글자 높이 + 위아래 여백
      const probe = ctx.numberIn(ctx.svg, { box: { x: g.x + m, y: 0, w: sw, h: H }, value: fl.v, unit, digits: 0, out: 'none', align: 'center', kind: 'diagram', min: ctx.fs(18), max: ctx.fs(64) });
      const N = probe.size || ctx.fs(24);
      if (probe.g) probe.g.remove();
      const padT = ctx.clamp(N * 0.22, 6, 12);
      const labOk = ctx.measure(gLab, { size: lsz, cls: 'viz-in-name' }) <= sw - padT * 2;
      const npad = ctx.clamp(Math.min(sw, N) * 0.09, 10, 34);
      const want = labOk ? padT + lsz * 1.3 + N * 0.96 + Math.max(N * 0.24, npad) : N * 0.74 + npad * 2;
      const sh = Math.min(want, Math.max(fl.b.h * 1.5, fs * 3), H - 4);
      const yc = ctx.clamp((fl.a.cy + fl.b.cy) / 2, sh / 2 + 2, H - sh / 2 - 2);
      slab = { x: g.x + m, w: sw, y: yc - sh / 2, h: sh, cy: yc, N, padT, labOk };
    }

    // 관문 칸: 연결이 지나는 경계마다 하나. 자리는 두 끝을 잇는 곧은 선이 틈 가운데를 지나는 높이
    const gates = [];
    cross.forEach((l) => {
      const ia = l.a.z.i, ib = l.b.z.i, s = ib > ia ? 1 : -1;
      l.s = s;
      l.xa = s > 0 ? l.a.x + l.a.w : l.a.x;
      l.xb = s > 0 ? l.b.x : l.b.x + l.b.w;
      l.w = lw(l);
      l.gates = [];
      for (let k = Math.min(ia, ib); k < Math.max(ia, ib); k += 1) {
        const g = gutter(k);
        if (l === fl && k === fb) { l.gates.push({ k, slab: true }); continue; }
        const t = ctx.div(g.cx - l.xa, l.xb - l.xa, 0.5);
        const gt = { k, l, x: g.cx, y: l.a.cy + (l.b.cy - l.a.cy) * ctx.clamp(t, 0, 1), h: l.w + ts * 1.1, w: ctx.clamp(gN * 0.36, 9, 14) };
        gates.push(gt);
        l.gates.push(gt);
      }
    });
    // 같은 틈 안에서 겹치지 않게 비켜 세움. 강조 관문이 있는 틈은 그 위·아래로
    const spread = (list, lo, hi) => {
      list.sort((p, q) => p.y - q.y);
      for (let i = 0; i < list.length; i += 1) {
        const p = list[i], q = list[i - 1];
        p.y = Math.max(p.y, lo + p.h / 2, q ? q.y + (q.h + p.h) / 2 + 3 : -Infinity);
      }
      for (let i = list.length - 1; i >= 0; i -= 1) {
        const p = list[i], q = list[i + 1];
        p.y = Math.min(p.y, hi - p.h / 2, q ? q.y - (q.h + p.h) / 2 - 3 : Infinity);
      }
    };
    for (let k = 0; k < Z - 1; k += 1) {
      const list = gates.filter((g) => g.k === k);
      if (!list.length) continue;
      if (slab && k === fb) {
        const up = [], dn = [];
        list.forEach((g) => { (g.y < slab.cy ? up : dn).push(g); });
        spread(up, 2, slab.y - 6);
        spread(dn, slab.y + slab.h + 6, H - 2);
      } else spread(list, 2, H - 2);
    }

    // 그리기 차례: 영역 → 영역 안 호 → 경계 넘는 선 → 노드 → 관문 칸 → 강조 관문 → 글
    const zoneG = [], arcs = [], lines = [], nodesG = [], gateG = [], late = [];
    zs.forEach((z) => {
      const g = ctx.el('g');
      ctx.el('rect', { class: 'viz-cap', x: z.x + 0.5, y: 0.5, width: zw - 1, height: H - 1, rx: 14 }, g);
      ctx.text(g, z.label, { x: z.x + pad, y: hh * 0.48, size: hs, cls: 'viz-label is-focus', weight: 700, maxW: zw - pad * 2, keep: false });
      zoneG.push(g);
    });

    // 영역 안 연결: 노드 왼쪽 골에 머리카락 호
    live.filter((l) => !l.cross).forEach((l) => {
      const ia = l.a.z.shown.indexOf(l.a), ib = l.b.z.shown.indexOf(l.b);
      const bulge = Math.min(lane * 0.9, lane * 0.4 + Math.abs(ia - ib) * lane * 0.22);
      const xa = l.a.x, xb = l.b.x, ya = l.a.cy, yb = l.b.cy;
      const p = ctx.el('path', { class: 'viz-pipe r3', d: `M${xa},${ya} C${xa - bulge * 1.35},${ya} ${xb - bulge * 1.35},${yb} ${xb},${yb}` });
      p.style.strokeWidth = '1px';
      arcs.push(p);
    });

    // 경계 넘는 선: 끝점 → 관문(들) → 끝점, 가로 접선 곡선. 도착 끝에 화살촉
    const curve = (pts) => {
      let s = `M${pts[0][0]},${pts[0][1]}`;
      for (let i = 1; i < pts.length; i += 1) {
        const [x1, y1] = pts[i - 1], [x2, y2] = pts[i];
        if (pts[i].jump) s += ` M${x2},${y2}`;
        else if (Math.abs(y2 - y1) < 0.5) s += ` L${x2},${y2}`;
        else { const c = (x2 - x1) * 0.5; s += ` C${x1 + c},${y1} ${x2 - c},${y2} ${x2},${y2}`; }
      }
      return s;
    };
    const hot = [];
    const order = cross.slice().sort((p, q) => (p === fl) - (q === fl) || p.w - q.w);
    order.forEach((l) => {
      const isF = l === fl;
      const ah = ctx.clamp(l.w * 1.1 + 6, 9, 22);
      const pts = [[l.xa, l.a.cy]];
      l.gates.forEach((g) => {
        if (g.slab) { pts.push([l.s > 0 ? slab.x : slab.x + slab.w, slab.cy]); const q = [l.s > 0 ? slab.x + slab.w : slab.x, slab.cy]; q.jump = true; pts.push(q); }
        else pts.push([g.x, g.y]);
      });
      const tip = [l.xb - l.s * 1.5, l.b.cy];
      pts.push([tip[0] - l.s * ah * 0.82, tip[1]]);
      const g = ctx.el('g');
      const p = ctx.el('path', { class: isF ? 'viz-pipe' : 'viz-pipe r3', d: curve(pts) }, g);
      p.style.strokeWidth = `${l.w}px`;
      p.style.strokeLinecap = 'butt';
      let paint = null;
      if (isF) { paint = ctx.focusStroke({ x1: l.xa, y1: 0, x2: l.s > 0 ? slab.x : slab.x + slab.w, y2: 0 }); p.style.stroke = paint; }
      ctx.arrowHead(g, { x: tip[0], y: tip[1], dir: l.s > 0 ? 'right' : 'left', size: ah, width: Math.max(0.9, (l.w + 6) / ah), cls: isF ? 'viz-arrow is-focus' : 'viz-arrow' });
      ctx.el('title', null, g).textContent = `${l.a.label} → ${l.b.label}${l.gate ? ' · ' + l.gate : ''} ${ctx.fmt(l.v, { format: 'number', unit: false, digits: 0 })}${unit}`;
      (isF ? hot : lines).push(g);
    });

    // 노드: 영역 면 위 바탕색 칸. 강조 연결 두 끝은 강조색 윤곽과 굵은 이름
    zs.forEach((z) => {
      z.shown.forEach((o) => {
        const isF = fl && (o === fl.a || o === fl.b), g = ctx.el('g');
        const r = ctx.el('rect', { class: 'viz-box is-lift', x: o.x, y: o.y, width: o.w, height: o.h, rx: 10 }, g);
        if (isF) { r.style.stroke = 'var(--mark-focus)'; r.style.strokeWidth = '1.5px'; }
        const px = ctx.clamp(o.w * 0.08, 6, 14), mw = o.w - px * 2;
        const two = o.h >= fs * 1.2 * 2 + 2;
        ctx.text(g, o.label, { x: o.x + o.w / 2, y: o.cy, size: fs, cls: isF ? 'viz-label is-focus' : 'viz-label', anchor: 'middle', maxW: mw, lines: two ? 2 : 1, lineHeight: 1.2, weight: isF ? 700 : 600, keep: false });
        nodesG.push(g);
      });
      if (z.hidden) {
        late.push(ctx.text(ctx.svg, `외 ${z.hidden}개`, { x: z.x + zw / 2, y: z.moreY, size: ts, cls: 'viz-tick', anchor: 'middle', maxW: zw - pad * 2, keep: false }));
      }
    });

    // 관문 칸
    // 관문: 관을 조이는 짙은 남색 알약 + 가운데 흰 틈
    gates.forEach((g) => {
      const gg = ctx.el('g');
      const r = ctx.el('rect', { x: g.x - g.w / 2, y: g.y - g.h / 2, width: g.w, height: g.h, rx: g.w / 2 }, gg);
      r.style.fill = 'var(--ink-ramp-1)';
      r.style.stroke = 'var(--box-fill)';
      r.style.strokeWidth = '1.5px';
      const k = ctx.el('rect', { x: g.x - 1, y: g.y - g.h * 0.24, width: 2, height: g.h * 0.48, rx: 1 }, gg);
      k.style.fill = 'var(--box-fill)';
      ctx.el('title', null, gg).textContent = g.l.gate || '관문';
      gateG.push(gg);
    });

    // 강조 관문과 그 안 숫자
    let face = null, num = null;
    if (slab) {
      face = ctx.focusFill(ctx.svg, { x: slab.x, y: slab.y, w: slab.w, h: slab.h, r: 14 }, { dir: 'y' });
      // 이름 한 줄은 판 위쪽에 작게, 숫자는 그 아래 남은 칸 안(가장 큰 글자)
      let nb = { x: slab.x, y: slab.y, w: slab.w, h: slab.h };
      if (slab.labOk) {
        const ly = slab.y + slab.padT + lsz * 0.92, lx = slab.x + slab.w / 2;
        late.push(ctx.text(ctx.svg, gLab, { x: lx, y: ly, size: lsz, cls: 'viz-in-name ' + ctx.onClass(face, lx, ly), anchor: 'middle', weight: 600, maxW: slab.w - slab.padT * 2, keep: false }));
        const top0 = slab.y + slab.padT + lsz * 1.3;
        nb = { x: slab.x, y: top0, w: slab.w, h: slab.y + slab.h - top0 };
      }
      for (const t of [{ max: slab.N }, { min: ctx.fs(16) }]) {
        num = ctx.numberIn(ctx.svg, { box: nb, value: fl.v, unit, digits: 0, on: face, out: 'none', align: 'center', kind: 'diagram', min: ctx.fs(18), shrink: false, ...t });
        if (num.g) break;
      }
      if (!num.g) num = null;
    }

    const t0 = ctx.enter(zoneG, { kind: 'fade', delay: 0, stagger: 80, duration: 420 });
    const t1 = ctx.enter(nodesG, { kind: 'fade', delay: t0 - 250, stagger: 40, duration: 360, dy: 6 });
    ctx.enter(arcs, { kind: 'fade', delay: t1 - 200, duration: 400 });
    const t2 = ctx.enter(lines, { kind: 'fade', delay: t1 - 150, stagger: 50, duration: 420, dx: -8 });
    ctx.enter(gateG, { kind: 'fade', delay: t2 - 250, stagger: 30, duration: 300 });
    const t3 = face ? ctx.enter(face, { kind: 'fade', delay: t2 - 100, duration: 560, dy: -10 }) : t2;
    ctx.enter(hot, { kind: 'fade', delay: t3 - 300, duration: 420, dx: -8 });
    ctx.enter(num && num.g, { kind: 'fade', delay: t3 - 150, duration: 420 });
    ctx.enter(late, { kind: 'fade', delay: t3 - 200, duration: 300 });
  }
});
