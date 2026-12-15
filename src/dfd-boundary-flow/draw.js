/* 데이터 흐름도(DFD)와 경계(정밀 표식): 옅은 면 + 1px 테가 시스템 경계 안. 안에는 열린 막대 저장소(왼쪽 열, 흰 면에 위·아래·왼쪽 테만)와
   흰 고리 원 처리(오른쪽 열), 경계 밖 오른쪽 열에 그림자로 띄운 각진 흰 판 외부 개체.
   흐름은 끝점의 바깥 방향으로 휘는 남색 관, 굵기 = 양, 짙은 관은 개인정보가 든 흐름, 옅은 관은 그 밖. 선 위에 데이터 이름.
   개인정보가 경계 밖으로 나가는 흐름 하나만 그라디언트 관으로 긋고(관 옆에 데이터 이름), 그 흐름을 받는 외부 개체를
   이름 한 줄 + 숫자 높이만 한 낮은 강조 면으로 칠해 그 안에 개체 이름과 나가는 양. 킷 v1.4 */
VIZ.define({
  schema: { flows: { min: 1, max: 30, row: { from: 'text', to: 'text', data: 'text?', value: 'num+?', pii: 'bool?' } } },
  fields: { entities: 'list', processes: 'list', stores: 'list?', boundary: 'text?', sub: 'text?' },
  draw(ctx, d) {
    const { W, H } = ctx;
    if (W < 240 || H < 160) return ctx.empty('그릴 자리가 너무 좁음');
    const fs = ctx.fs(16), ts = ctx.fs(14), hs = ctx.fs(17);
    const rad = parseFloat(ctx.css('--mark-radius')) || 0;
    const unit = d.unit === undefined ? '건' : String(d.unit);
    const str = (v) => (typeof v === 'string' || (typeof v === 'number' && isFinite(v)) ? String(v).trim() : '');
    const pad = ctx.clamp(Math.min(W, H) * 0.035, 8, 20);
    const hh = hs * 2.3, bodyT = hh, bodyB = H - pad * 0.6, bodyH = bodyB - bodyT;

    // 노드: 이름은 종류를 건너 하나만. 높이에 안 들어가는 만큼은 외 n개
    const nodes = new Map();
    let hidden = 0;
    const take = (list, kind, cap) => {
      const out = [];
      (Array.isArray(list) ? list : []).forEach((v) => {
        const s = str(v);
        if (!s || nodes.has(s)) return;
        if (out.length >= cap) { hidden += 1; return; }
        const o = { label: s, kind };
        nodes.set(s, o);
        out.push(o);
      });
      return out;
    };
    const procs = take(d.processes, 'proc', Math.max(1, Math.min(6, Math.floor(bodyH / (fs * 3.4)))));
    const stores = take(d.stores, 'store', Math.max(1, Math.min(5, Math.floor(bodyH / (fs * 3)))));
    // 강조 개체 높이: 이름 한 줄 + 숫자(폭이 정하는 크기)만큼. 세로 기둥이 되지 않게
    const cwE = ctx.clamp(W * 0.25, 150, 320);
    const fN0 = Math.max(ctx.fs(22), Math.min(ctx.fs(52), (cwE - 24) / 3.6)), fPadT = ctx.clamp(fN0 * 0.22, 6, 12);
    const fh0 = Math.min(H - 4, fPadT + fs * 1.3 + fN0 * 0.96 + Math.max(fN0 * 0.24, 10)), eh0 = ctx.clamp(fs * 2.6, fs * 2.2, H * 0.2);
    const exts = take(d.entities, 'ext', Math.max(1, Math.min(6, 1 + Math.floor((H - fh0) / (eh0 + 6)))));
    if (!procs.length && !stores.length) return ctx.empty('시스템 안 처리·저장소가 없음');

    const flows = [], seen = new Set();
    d.flows.forEach((r) => {
      const a = nodes.get(str(r.from)), b = nodes.get(str(r.to));
      if (!a || !b || a === b) return;
      const key = a.label + '\u0000' + b.label;
      if (seen.has(key)) return;
      seen.add(key);
      flows.push({ a, b, data: str(r.data), v: Number.isFinite(r.value) && r.value > 0 ? r.value : 0, pii: r.pii === true });
    });
    if (!flows.length) return ctx.empty('그릴 흐름이 없음');

    // 강조: 경계 밖으로 나가는 흐름 가운데 focus(데이터 이름·받는 개체·'출발→도착'), 없으면 개인정보 흐름 중 양이 가장 큰 것
    const outs = flows.filter((f) => f.a.kind !== 'ext' && f.b.kind === 'ext');
    let ff = null;
    if (outs.length && d.focus !== 'none' && d.focus !== false) {
      if (d.focus !== undefined && d.focus !== null && d.focus !== '') {
        const k = String(d.focus);
        ff = outs.find((f) => f.data === k) || outs.find((f) => `${f.a.label}→${f.b.label}` === k) || outs.find((f) => f.b.label === k) || null;
      }
      if (!ff) {
        const pool = outs.filter((f) => f.pii).length ? outs.filter((f) => f.pii) : outs;
        ff = pool.reduce((m, f) => (f.v > m.v ? f : m), pool[0]);
      }
    }
    const fe = ff ? ff.b : null;

    // 가로: 경계 면(저장소 열 · 처리 열) | 틈 | 외부 개체 열
    const cw = exts.length ? cwE : 0;
    const gg = exts.length ? ctx.clamp(W * 0.065, 30, 84) : 0;
    const bw = W - cw - gg, ex = bw + gg;
    const hasS = stores.length > 0;

    // 처리 원: 세로로 고르게, 반지름은 칸과 열 폭이 허락하는 만큼
    const pSlot = procs.length ? bodyH / procs.length : bodyH;
    const r = Math.max(fs * 1.4, Math.min(pSlot * 0.44, bw * (hasS ? 0.15 : 0.2), fs * 4.4));
    const pcx = Math.min(hasS ? bw * 0.74 : bw * 0.5, bw - pad - r);
    procs.forEach((o, i) => { o.cx = pcx; o.cy = bodyT + pSlot * (i + 0.5); o.r = r; o.box = { x: pcx - r, y: o.cy - r, w: r * 2, h: r * 2 }; });

    // 저장소: 이어진 처리의 평균 높이 순서로 왼쪽 열에
    const nbrY = (o) => {
      const ys = flows.filter((f) => f.a === o || f.b === o).map((f) => (f.a === o ? f.b : f.a)).filter((q) => q.kind === 'proc').map((q) => q.cy);
      return ys.length ? ys.reduce((s, v) => s + v, 0) / ys.length : H / 2;
    };
    const sSlot = stores.length ? bodyH / stores.length : bodyH;
    const sh = Math.min(sSlot - 8, ctx.clamp(sSlot * 0.5, fs * 2.3, fs * 3.2));
    const sw = Math.max(fs * 3, Math.min(bw * 0.3, pcx - r - pad * 3) - pad);
    stores.map((o, i) => ({ o, k: nbrY(o), i })).sort((p, q) => p.k - q.k || p.i - q.i).forEach(({ o }, i) => {
      o.cy = bodyT + sSlot * (i + 0.5); o.cx = pad + sw / 2;
      o.box = { x: pad, y: o.cy - sh / 2, w: sw, h: sh };
    });

    // 외부 개체: 이어진 노드 평균 높이에 두고 겹치지 않게 비켜 세움. 강조 개체는 판 높이 절반
    exts.forEach((o, i) => {
      const ys = flows.filter((f) => f.a === o || f.b === o).map((f) => (f.a === o ? f.b : f.a)).filter((q) => q.cy !== undefined).map((q) => q.cy);
      o.want = ys.length ? ys.reduce((s, v) => s + v, 0) / ys.length : H / 2;
      o.i = i;
      o.h = o === fe ? fh0 : eh0;
    });
    const col = exts.slice().sort((p, q) => p.want - q.want || p.i - q.i);
    col.forEach((o, i) => { const q = col[i - 1]; o.cy = Math.max(o.want, o.h / 2, q ? q.cy + (q.h + o.h) / 2 + 8 : -Infinity); });
    for (let i = col.length - 1; i >= 0; i -= 1) { const o = col[i], q = col[i + 1]; o.cy = Math.min(o.cy, H - o.h / 2, q ? q.cy - (q.h + o.h) / 2 - 8 : Infinity); }
    col.forEach((o) => { o.cy = Math.max(o.cy, o.h / 2); o.box = { x: ex, y: o.cy - o.h / 2, w: cw, h: o.h }; o.cx = ex + cw / 2; });

    // 끝점: 원은 상대 쪽 방향 둘레, 막대·판은 마주 보는 끝. 같은 끝에 여럿이면 상대 높이 순서로 나눠 섬
    const center = (o) => ({ x: o.cx, y: o.cy });
    const ends = [];
    flows.forEach((f) => {
      f.ea = { node: f.a, other: f.b, f, start: true };
      f.eb = { node: f.b, other: f.a, f, start: false };
      ends.push(f.ea, f.eb);
    });
    ends.forEach((e) => {
      const o = e.node, q = center(e.other);
      if (o.kind === 'proc') {
        const dx = q.x - o.cx, dy = q.y - o.cy, L = Math.hypot(dx, dy) || 1;
        e.nx = dx / L; e.ny = dy / L; e.x = o.cx + e.nx * o.r; e.y = o.cy + e.ny * o.r; e.side = null;
      } else {
        const right = o.kind === 'store' ? q.x > o.cx : false;
        e.side = right ? 'r' : 'l'; e.nx = right ? 1 : -1; e.ny = 0; e.x = right ? o.box.x + o.box.w : o.box.x; e.oy = q.y;
      }
    });
    const groups = new Map();
    ends.filter((e) => e.side).forEach((e) => { const k = e.node.label + '|' + e.side; if (!groups.has(k)) groups.set(k, []); groups.get(k).push(e); });
    groups.forEach((list) => {
      list.sort((p, q) => p.oy - q.oy);
      const b = list[0].node.box, n = list.length;
      const span = Math.min(b.h * 0.64, n * fs * 1.4);
      list.forEach((e, i) => { e.y = b.y + b.h / 2 + (n > 1 ? (i / (n - 1) - 0.5) * span : 0); });
    });

    // 굵기: 양의 제곱근
    const vmax = Math.max(0, ...flows.map((f) => f.v));
    const wmax = ctx.clamp(H * 0.032, 6, 16), wmin = 1.5;
    const lw = (f) => (vmax > 0 ? wmin + (wmax - wmin) * Math.sqrt(f.v / vmax) : wmin + 1);

    const geo = flows.map((f) => {
      const a = f.ea, b = f.eb, w = lw(f), hot = f === ff;
      const ah = ctx.clamp(w * 1.2 + 6, 8, 22), aw = Math.max(w * 0.9, ah * 0.45);
      const bx = b.x + b.nx * ah * 0.8, by = b.y + b.ny * ah * 0.8;
      const k = ctx.clamp(Math.hypot(bx - a.x, by - a.y) * 0.42, 12, 180);
      const c1 = [a.x + a.nx * k, a.y + a.ny * k], c2 = [bx + b.nx * k, by + b.ny * k];
      const at = (t) => {
        const u = 1 - t;
        return [u * u * u * a.x + 3 * u * u * t * c1[0] + 3 * u * t * t * c2[0] + t * t * t * bx, u * u * u * a.y + 3 * u * u * t * c1[1] + 3 * u * t * t * c2[1] + t * t * t * by];
      };
      return { f, w, hot, ah, aw, a, b, bx, by, c1, c2, at, d: `M${a.x},${a.y} C${c1[0]},${c1[1]} ${c2[0]},${c2[1]} ${bx},${by}` };
    });

    // 그리기: 경계 면 → 흐름 → 노드 → 강조 면 → 글
    const regionG = ctx.el('g');
    ctx.el('rect', { class: 'viz-cap', x: 0.5, y: 0.5, width: bw - 1, height: H - 1, rx: 16 }, regionG);
    const boxes = [];
    const headT = ctx.text(regionG, d.boundary ? String(d.boundary) : '시스템 경계 안', { x: pad, y: hh * 0.48, size: hs, cls: 'viz-label is-focus', weight: 700, maxW: bw * 0.6, keep: false });
    boxes.push({ x: pad, y: hh * 0.48 - hs * 0.7, w: headT.vizW, h: hs * 1.4 });
    if (hidden) {
      const s = `외 ${hidden}개`, mw = ctx.measure(s, { size: ts, cls: 'viz-tick' });
      ctx.text(regionG, s, { x: bw - pad, y: hh * 0.48, size: ts, cls: 'viz-tick', anchor: 'end', keep: false });
      boxes.push({ x: bw - pad - mw, y: hh * 0.48 - ts * 0.7, w: mw, h: ts * 1.4 });
    }

    const lines = [], hotG = [];
    geo.slice().sort((p, q) => p.hot - q.hot || p.f.pii - q.f.pii || p.w - q.w).forEach((g) => {
      const grp = ctx.el('g');
      const p = ctx.el('path', { class: g.hot ? 'viz-pipe' : g.f.pii ? 'viz-pipe r1' : 'viz-pipe r4', d: g.d }, grp);
      p.style.strokeWidth = `${g.w}px`;
      p.style.strokeLinecap = 'butt';
      const paint = g.hot ? ctx.focusStroke({ x1: g.a.x, y1: g.a.y, x2: g.bx, y2: g.by }) : null;
      if (paint) p.style.stroke = paint;
      const hd = ctx.arrowHead(grp, { x: g.b.x, y: g.b.y, angle: Math.atan2(-g.b.ny, -g.b.nx) * 180 / Math.PI, size: g.ah, width: Math.max(0.9, (g.w + 6) / g.ah), cls: g.hot ? 'viz-arrow is-focus' : 'viz-arrow' });
      if (!g.hot) hd.style.fill = g.f.pii ? 'var(--ink-ramp-1)' : 'var(--ink-ramp-4)';
      ctx.el('title', null, grp).textContent = `${g.f.a.label} → ${g.f.b.label}${g.f.data ? ' · ' + g.f.data : ''} ${ctx.fmt(g.f.v, { format: 'number', unit: false, digits: 0 })}${unit}`;
      (g.hot ? hotG : lines).push(grp);
    });

    const nodeG = [];
    stores.forEach((o) => {
      const g = ctx.el('g'), b = o.box, cap = ctx.clamp(b.h * 0.1, 3, 5);
      const face = ctx.el('rect', { class: 'viz-box', x: b.x, y: b.y, width: b.w, height: b.h }, g);
      face.style.stroke = 'none';
      // 열린 막대: 위·아래 테와 왼쪽 막이, 오른쪽은 엶
      const e = ctx.el('path', { class: 'viz-pipe r2', d: `M${b.x + b.w},${b.y + 0.75}H${b.x + 0.75}V${b.y + b.h - 0.75}H${b.x + b.w}` }, g);
      e.style.strokeWidth = '1.5px';
      e.style.strokeLinecap = 'butt';
      const bar = ctx.el('rect', { x: b.x, y: b.y, width: cap, height: b.h }, g);
      bar.style.fill = 'var(--ink-ramp-2)';
      ctx.text(g, o.label, { x: b.x + cap + ctx.clamp(b.w * 0.08, 8, 16), y: o.cy, size: fs, cls: 'viz-label', weight: 650, maxW: b.w - cap - 20, keep: false });
      boxes.push(b);
      nodeG.push(g);
    });
    procs.forEach((o) => {
      const g = ctx.el('g');
      ctx.el('circle', { class: 'viz-node', cx: o.cx, cy: o.cy, r: o.r }, g);
      const two = o.r * 2 >= fs * 1.2 * 2 + 8;
      const mw = o.r * (two ? 1.62 : 1.8);
      ctx.text(g, o.label, { x: o.cx, y: o.cy, size: fs, cls: 'viz-label', weight: 650, anchor: 'middle', maxW: mw, lines: two ? 2 : 1, lineHeight: 1.2, keep: false });
      boxes.push(o.box);
      nodeG.push(g);
    });
    exts.forEach((o) => {
      if (o === fe) return;
      const g = ctx.el('g'), b = o.box;
      ctx.el('rect', { class: 'viz-box is-lift', x: b.x, y: b.y, width: b.w, height: b.h, rx: 3 }, g);
      ctx.text(g, o.label, { x: b.x + b.w / 2, y: o.cy, size: fs, cls: 'viz-label', weight: 650, anchor: 'middle', maxW: b.w - 16, keep: false });
      boxes.push(b);
      nodeG.push(g);
    });

    // 강조 개체: 이름 한 줄 위, 나가는 양 아래. 데이터 이름은 다른 흐름처럼 강조 관 옆에
    let face = null, num = null;
    const late = [];
    if (fe) {
      const b = fe.box;
      boxes.push(b);
      face = ctx.focusFill(ctx.svg, { x: b.x, y: b.y, w: b.w, h: b.h, r: 6 }, { dir: 'y' });
      const lx = b.x + ctx.clamp(b.w * 0.07, 10, 18), ly = b.y + fPadT + fs * 0.92;
      const nameOk = b.h >= fs * 1.3 + fN0 * 0.9;
      if (nameOk) late.push(ctx.text(ctx.svg, fe.label, { x: lx, y: ly, size: fs, cls: 'viz-in-name ' + ctx.onClass(face, lx, ly), weight: 700, maxW: b.w - (lx - b.x) * 2, keep: false }));
      const top0 = nameOk ? b.y + fPadT + fs * 1.3 : b.y;
      const nb = { x: b.x, y: top0, w: b.w, h: b.y + b.h - top0 };
      const base = { box: nb, value: ctx.fmt(ff.v, { format: 'compact', unit: false }), unit, on: face, out: 'none', align: 'bl', kind: 'diagram', shrink: false, max: fN0 * 1.15 };
      for (const t of [{}, { min: ctx.fs(18) }]) {
        num = ctx.numberIn(ctx.svg, { ...base, ...t });
        if (num.g) break;
      }
      if (!num.g) num = null;
    }

    // 선 위 데이터 이름: 선 가운데부터 빈 자리를 찾고, 없으면 뺌. 강조 흐름 이름은 굵게
    // 글 상자가 다른 선(자기 선 포함)을 덮지 않게 선마다 점을 찍어 둠
    const marks = [];
    geo.forEach((g) => { for (let i = 0; i <= 40; i += 1) { const [x, y] = g.at(i / 40); marks.push({ x, y, rr: g.w / 2 + 2 }); } });
    const hit = (q) => q.x < 0 || q.x + q.w > W || q.y < 0 || q.y + q.h > H
      || boxes.some((o) => q.x < o.x + o.w && q.x + q.w > o.x && q.y < o.y + o.h && q.y + q.h > o.y)
      || marks.some((m) => m.x > q.x - m.rr && m.x < q.x + q.w + m.rr && m.y > q.y - m.rr && m.y < q.y + q.h + m.rr);
    geo.slice().sort((p, q) => q.f.pii - p.f.pii || q.w - p.w).forEach((g) => {
      const txt = g.hot && d.sub !== undefined ? String(d.sub) : g.f.data;
      if (!txt) return;
      const st = { size: ts, cls: g.hot ? 'viz-label is-focus' : 'viz-label', weight: g.hot ? 700 : g.f.pii ? 650 : 500 };
      const tw = ctx.measure(txt, st), th = ts * 1.2;
      for (const t of [0.5, 0.42, 0.58, 0.34, 0.66, 0.26, 0.74]) {
        const [x, y] = g.at(t), [x2, y2] = g.at(Math.min(1, t + 0.01)), [x0, y0] = g.at(Math.max(0, t - 0.01));
        const tl = Math.hypot(x2 - x0, y2 - y0) || 1;
        let nx = -(y2 - y0) / tl, ny = (x2 - x0) / tl;
        if (ny > 0) { nx = -nx; ny = -ny; }
        for (const sgn of [1, -1]) {
          const dist = g.w / 2 + 4 + Math.abs(nx) * tw / 2 + Math.abs(ny) * th / 2;
          const cx = x + nx * dist * sgn, cy = y + ny * dist * sgn;
          const q = { x: cx - tw / 2 - 2, y: cy - th / 2, w: tw + 4, h: th };
          if (hit(q)) continue;
          boxes.push(q);
          late.push(ctx.text(ctx.svg, txt, { x: cx, y: cy, size: ts, cls: st.cls, anchor: 'middle', weight: st.weight, keep: false }));
          return;
        }
      }
    });

    const t0 = ctx.enter(regionG, { kind: 'fade', delay: 0, duration: 400 });
    const t1 = ctx.enter(nodeG, { kind: 'fade', delay: t0 - 250, stagger: 45, duration: 360, dy: 6 });
    const t2 = ctx.enter(lines, { kind: 'fade', delay: t1 - 200, stagger: 40, duration: 400 });
    const t3 = face ? ctx.enter(face, { kind: 'fade', delay: t2 - 200, duration: 560, dy: -10 }) : t2;
    ctx.enter(hotG, { kind: 'fade', delay: t3 - 350, duration: 420, dx: -8 });
    ctx.enter(num && num.g, { kind: 'fade', delay: t3 - 150, duration: 420 });
    ctx.enter(late, { kind: 'fade', delay: t3 - 100, stagger: 25, duration: 300 });
  }
});
