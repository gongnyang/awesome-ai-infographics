/* 개념 지도(명제 선): 개념은 흰 이름 칸, 두 개념 사이 선 가운데 틈에 동사를 끼워 「개념 → 동사 → 개념」이 한 문장으로 읽히게 함.
   핵심 명제 하나는 판 가운데 줄에 두 개념을 띄운 흰 상자로 양 끝에 두고, 사이 강조 관 위 동사 받침(유일한 강조 면)에 동사를 크게 넣음(딸린 글에 값).
   나머지 개념은 위·아래 줄(많으면 양옆)에 선이 짧고 덜 엇갈리게 자리를 바꿔 찾음. 선은 남색, 굵기·짙기가 명제 값. 이어진 선 3개 이상인 칸은 테가 짙음. 킷 v1.4 */
VIZ.define({
  schema: { rows: { min: 1, max: 14, row: { from: 'text', verb: 'text', to: 'text', value: 'num?' } } },
  fields: { sub: 'text?' },
  draw(ctx, d) {
    const { W, H } = ctx;
    if (W < 160 || H < 120) return ctx.empty('그릴 자리가 너무 좁음');

    // 명제: 출발·동사·도착이 다 있고 두 개념이 다른 것. 같은 두 개념 사이는 첫 명제만
    const seenPair = new Set(), props = [];
    d.rows.forEach((r, i) => {
      const p = { from: String(r.from).trim(), verb: String(r.verb).trim(), to: String(r.to).trim(), value: typeof r.value === 'number' && isFinite(r.value) ? r.value : null, i };
      if (!p.from || !p.to || !p.verb || p.from === p.to) return;
      const key = [p.from, p.to].sort().join('\u0000');
      if (seenPair.has(key)) return;
      seenPair.add(key);
      props.push(p);
    });
    if (!props.length) return ctx.empty('출발·동사·도착이 다 있는 명제가 없음');
    const fi = ctx.focus(props, undefined, { by: 'value', name: 'verb', fallback: 'max' });
    const F = props[fi >= 0 ? fi : 0];
    const A = F.from, B = F.to;

    // 개념: 이어진 선 수가 많은 순으로 자리 수만큼
    const deg = new Map();
    props.forEach((p) => { deg.set(p.from, (deg.get(p.from) || 0) + 1); deg.set(p.to, (deg.get(p.to) || 0) + 1); });
    const order = [];
    props.forEach((p) => { [p.from, p.to].forEach((n) => { if (!order.includes(n)) order.push(n); }); });
    const ns = ctx.fs(16), vs = ctx.fs(15), fsA = ctx.fs(24);
    const ph = ns * 2.2, padX = ns * 0.75;
    const kmax = ctx.clamp(Math.floor(W / (ns * 7.5)), 2, 5);
    const cand = order.filter((n) => n !== A && n !== B).sort((x, y) => deg.get(y) - deg.get(x) || order.indexOf(x) - order.indexOf(y));
    // 넓은 판이면 양옆 자리도 둠(띠를 건너야 하는 선을 옆으로 돌림). 안 쓰인 옆자리는 띠가 차지함
    const useSide = cand.length >= 3 && W >= ns * 40;
    const nSide = useSide ? 2 : 0;
    const others = cand.slice(0, kmax * 2 + nSide);
    // 줄마다 자리 수: 반반 + 여유 1칸(옆자리가 없을 때. 띠를 건너는 선을 한 줄에 몰아 피하게)
    const half = Math.ceil((others.length - (others.length > kmax * 2 ? nSide : 0)) / 2);
    const k = Math.max(1, useSide ? half : Math.min(kmax, half + (others.length >= 3 ? 1 : 0)));
    const live = new Set([A, B, ...others]);
    const E = props.filter((p) => live.has(p.from) && live.has(p.to));

    // 판 짜기(자리 찾기용 어림): 위 줄, 강조 띠, 아래 줄, 양옆
    let vgap = ctx.clamp(H * 0.15, ns * 2.6, ns * 6);
    if (H - 2 * (ph + vgap) < H * 0.32) vgap = Math.max(ns * 1.4, (H - 2 * ph - H * 0.32) / 2);
    const sideW = useSide ? ctx.clamp(W * 0.15, ns * 5, ns * 9) : 0;
    const midY = H / 2;
    const slots = [];
    for (let i = 0; i < k; i += 1) slots.push({ x: W * (i + 0.5) / k, y: ph / 2, row: 'top', i, w: W / k });
    for (let i = 0; i < k; i += 1) slots.push({ x: W * (i + 0.5) / k, y: H - ph / 2, row: 'bot', i, w: W / k });
    if (useSide) { slots.push({ x: sideW / 2, y: midY, row: 'L', i: 0, w: sideW }); slots.push({ x: W - sideW / 2, y: midY, row: 'R', i: 0, w: sideW }); }
    const aMeasure = (n) => ctx.measure(n, { size: fsA, cls: 'viz-in-name', weight: 700 });
    const fw = W - sideW * 2;
    const aw = Math.min(aMeasure(A) + fsA * 1.4, fw * 0.26), bw = Math.min(aMeasure(B) + fsA * 1.4, fw * 0.26);
    const apos = { x: sideW + aw / 2, y: midY, row: 'face' }, bpos = { x: W - sideW - bw / 2, y: midY, row: 'face' };

    // 자리 바꾸기: 선 길이 합 + 띠를 건너는 선·줄 안에서 칸을 건너뛰는 선·엇갈림 벌점이 가장 작게
    const at = new Array(slots.length).fill(null);
    others.forEach((n, i) => { at[i < k ? i : i < 2 * k ? i : i] = n; });
    const posOf = (n) => (n === A ? apos : n === B ? bpos : slots[at.indexOf(n)]);
    const cross = (p1, p2, p3, p4) => {
      const o = (a, b, c) => Math.sign((b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x));
      return o(p1, p2, p3) * o(p1, p2, p4) < 0 && o(p3, p4, p1) * o(p3, p4, p2) < 0;
    };
    const cost = () => {
      let c = 0;
      const segs = [];
      E.forEach((e) => {
        if (e === F) return;
        const p = posOf(e.from), q = posOf(e.to);
        c += Math.hypot(p.x - q.x, p.y - q.y);
        const rr = [p.row, q.row].sort().join('-');
        if (rr === 'bot-top' || rr === 'L-R') c += W * 2;
        if (p.row === q.row && (p.row === 'top' || p.row === 'bot') && Math.abs(p.i - q.i) > 1) c += W;
        segs.push([p, q]);
      });
      for (let i = 0; i < segs.length; i += 1) for (let j = i + 1; j < segs.length; j += 1) {
        const [a, b] = segs[i], [c2, d2] = segs[j];
        if (a === c2 || a === d2 || b === c2 || b === d2) continue;
        if (cross(a, b, c2, d2)) c += W * 0.3;
      }
      return c;
    };
    let best = cost();
    for (let pass = 0; pass < 30; pass += 1) {
      let improved = false;
      for (let i = 0; i < slots.length; i += 1) for (let j = i + 1; j < slots.length; j += 1) {
        if (!at[i] && !at[j]) continue;
        [at[i], at[j]] = [at[j], at[i]];
        const c = cost();
        if (c < best - 1e-6) { best = c; improved = true; } else [at[i], at[j]] = [at[j], at[i]];
      }
      if (!improved) break;
    }

    // 실제 판: 빈 줄 쪽으로 가운데 줄을 늘림(면은 칠하지 않음. 두 개념 상자와 동사 받침만)
    const topUsed = slots.some((s, i) => s.row === 'top' && at[i]), botUsed = slots.some((s, i) => s.row === 'bot' && at[i]);
    const lUsed = slots.some((s, i) => s.row === 'L' && at[i]), rUsed = slots.some((s, i) => s.row === 'R' && at[i]);
    const face = { x: lUsed ? sideW : 0, y: topUsed ? ph + vgap : 0, w: W - (lUsed ? sideW : 0) - (rUsed ? sideW : 0), h: 0 };
    face.h = (botUsed ? H - ph - vgap : H) - face.y;
    const fmid = face.y + face.h / 2;
    slots.forEach((s) => { if (s.row === 'L' || s.row === 'R') s.y = fmid; });
    apos.y = fmid; bpos.y = fmid;

    const rad = parseFloat(ctx.css('--mark-radius')) || 0;
    const vmax = Math.max(0, ...E.map((e) => (e.value === null ? 0 : e.value)));
    const boxes = [], lines = [], heads = [], pills = [], late = [];
    // 개념 칸: 흰 면 + 가는 테. 이어진 선이 많을수록 테가 짙고 굵음
    const pill = new Map();
    slots.forEach((s, i) => {
      const n = at[i];
      if (!n) return;
      const maxW = (s.row === 'L' || s.row === 'R' ? sideW : s.w) - ns * 0.8;
      const w = Math.max(ns * 2.5, Math.min(ctx.measure(n, { size: ns, cls: 'viz-in-name', weight: 600 }) + padX * 2, maxW));
      const b = { x: s.x - w / 2, y: s.y - ph / 2, w, h: ph };
      const dg = deg.get(n) || 0;
      const r = ctx.el('rect', { class: 'viz-box', x: b.x, y: b.y, width: b.w, height: b.h, rx: Math.min(ph / 2, rad * 2 + 4) });
      if (dg >= 3) { r.style.stroke = 'var(--ink-ramp-3)'; r.style.strokeWidth = '1.5px'; }
      ctx.el('title', null, r).textContent = `${n} · 선 ${dg}개`;
      pills.push(r);
      late.push(ctx.text(ctx.svg, n, { x: s.x, y: s.y, size: ns, cls: 'viz-label', anchor: 'middle', maxW: w - padX * 1.2, weight: dg >= 3 ? 700 : 600, keep: false }));
      pill.set(n, b);
      boxes.push(b);
    });

    // 핵심 명제: 띄운 흰 상자 두 개(양 끝) → 강조 관 → 동사 받침(유일한 강조 면) → 화살 → 뒤 개념
    const inset = ctx.clamp(face.w * 0.02, 4, 16);
    const ah = ctx.clamp(Math.min(face.h * 0.34, fsA * 2.5), ph * 1.2, fsA * 2.6);
    const abox = { x: face.x + inset, y: fmid - ah / 2, w: aw, h: ah }, bbox = { x: face.x + face.w - inset - bw, y: fmid - ah / 2, w: bw, h: ah };
    const fb = [abox, bbox].map((b) => ctx.el('rect', { class: 'viz-box is-lift', x: b.x, y: b.y, width: b.w, height: b.h, rx: Math.min(b.h / 2, rad * 2 + 6) }));
    fb.forEach((r) => { r.style.stroke = 'var(--ink-ramp-2)'; r.style.strokeWidth = '1.5px'; });
    const fnames = [[A, abox], [B, bbox]].map(([n, b]) => ctx.text(ctx.svg, n, { x: b.x + b.w / 2, y: b.y + b.h / 2, size: fsA, cls: 'viz-label is-focus', anchor: 'middle', maxW: b.w - fsA * 0.5, weight: 700, keep: false }));
    boxes.push(abox, bbox);
    const gapL = abox.x + abox.w, gapR = bbox.x, gapW = gapR - gapL;
    let num = null, fface = null, pb = null;
    const unit = d.unit || '';
    const sub = d.sub !== undefined ? d.sub : F.value !== null ? `${ctx.fmt(F.value, { digits: 1, unit: false })}${unit}에서 다룸` : undefined;
    if (gapW > fsA * 4) {
      // 받침 크기: 동사 글자 높이의 2.2배 이하, 두 개념 상자의 1.5배 이하, 판 넓이의 6분의 1 이하
      const pbH = Math.min(ah * 1.5, face.h * 0.9);
      const vMax = ctx.clamp(pbH * 0.46, ctx.fs(22), ctx.num(72));
      const vw = ctx.measure(F.verb, { size: vMax, cls: 'viz-num' });
      const sw0 = sub ? ctx.measure(sub, { size: ctx.fs(18), cls: 'viz-in-sub' }) : 0;
      const pbW = Math.min(gapW - fsA * 2.4, Math.max(vw, sw0) + vMax * 0.9, (W * H) / 6 / pbH);
      pb = { x: gapL + (gapW - pbW) / 2, y: fmid - pbH / 2, w: pbW, h: pbH };
      fface = ctx.focusFill(ctx.svg, { ...pb, r: Math.min(pbH / 2, rad * 2 + 10) }, { dir: 'x' });
      num = ctx.numberIn(ctx.svg, { box: pb, value: F.verb, unit: '', sub, on: fface, out: 'none', align: 'center', kind: 'diagram', max: vMax, min: ctx.fs(20) });
      if (num && !num.g) num = null;
      boxes.push(pb);
    }
    // 강조 관: 앞 개념 → 받침, 받침 → 뒤 개념(촉). 강조로 들어오는 선만 그라디언트
    const fl = [];
    const tube = (x0, x1, head) => {
      if (x1 - x0 < 6) return;
      const sw = ctx.clamp(fsA * 0.16, 2.5, 4.5);
      let xe = x1;
      if (head) {
        const hd = ctx.arrowHead(ctx.svg, { x: x1, y: fmid, dir: 'right', size: ctx.fs(14), cls: 'viz-arrow is-focus' });
        xe = x1 - hd.vizLen; fl.push(hd);
      }
      const ln = ctx.el('line', { class: 'viz-pipe', x1: x0, y1: fmid, x2: xe, y2: fmid });
      ln.style.strokeWidth = `${sw}px`;
      ln.style.stroke = ctx.focusStroke({ x1: x0, y1: fmid, x2: x1, y2: fmid, from: head ? 's3' : 's1', to: head ? 's4' : 's3' });
      fl.push(ln);
    };
    if (pb) { tube(gapL, pb.x, false); tube(pb.x + pb.w, gapR - 2, true); } else tube(gapL, gapR - 2, true);

    // 나머지 명제 선: 칸 가장자리에서 가장자리로, 가운데 틈에 동사. 남색 선, 굵기·짙기가 그 명제 값
    const boxOf = (n) => pill.get(n) || (n === A ? abox : n === B ? bbox : null);
    const center = (n) => { const b = boxOf(n); return { x: b.x + b.w / 2, y: b.y + b.h / 2 }; };
    const anchorPt = (n, to) => {
      const b = boxOf(n);
      const c = { x: b.x + b.w / 2, y: b.y + b.h / 2 }, dx = to.x - c.x, dy = to.y - c.y;
      const t = Math.min(dx ? (b.w / 2 + 3) / Math.abs(dx) : Infinity, dy ? (b.h / 2 + 3) / Math.abs(dy) : Infinity);
      return { x: c.x + dx * t, y: c.y + dy * t };
    };
    const hit = (b) => b.x < 0 || b.y < 0 || b.x + b.w > W || b.y + b.h > H || boxes.some((o) => b.x < o.x + o.w && b.x + b.w > o.x && b.y < o.y + o.h && b.y + b.h > o.y);
    // 선분이 사각형 안에 드는 구간 [t0, t1](Liang-Barsky)
    const clipT = (s, e, r) => {
      let t0 = 0, t1 = 1;
      const dx = e.x - s.x, dy = e.y - s.y;
      const ok = [[-dx, s.x - r.x], [dx, r.x + r.w - s.x], [-dy, s.y - r.y], [dy, r.y + r.h - s.y]].every(([p, q]) => {
        if (Math.abs(p) < 1e-9) return q >= 0;
        const t = q / p;
        if (p < 0) { if (t > t1) return false; if (t > t0) t0 = t; } else { if (t < t0) return false; if (t < t1) t1 = t; }
        return true;
      });
      return ok ? [t0, t1] : null;
    };
    const drawn = E.filter((e) => e !== F).map((e) => {
      const s = anchorPt(e.from, center(e.to)), t = anchorPt(e.to, center(e.from));
      const k = e.value === null || !vmax ? 0.4 : ctx.div(e.value, vmax);
      const lw = 1.25 + 3 * k, rk = k >= 0.6 ? 1 : k >= 0.4 ? 2 : 3;
      return { e, s, t, lw, rk };
    });
    // 동사 자리: 값 큰 명제부터 선 가운데 → 양옆. 못 찾으면 선만(툴팁에 문장)
    drawn.slice().sort((x, y) => (y.e.value || 0) - (x.e.value || 0)).forEach((o) => {
      const tw = ctx.measure(o.e.verb, { size: vs, cls: 'viz-label', weight: 600 }), th = vs * 1.25;
      const len = Math.hypot(o.t.x - o.s.x, o.t.y - o.s.y) || 1, nx = -(o.t.y - o.s.y) / len, ny = (o.t.x - o.s.x) / len;
      const side = ny > 0 ? -1 : 1, off = th * 0.5 + 3 + Math.abs(nx) * tw * 0.5;
      for (const [u, k] of [[0.5, 0], [0.4, 0], [0.6, 0], [0.3, 0], [0.7, 0], [0.5, side], [0.5, -side]]) {
        const mx = o.s.x + (o.t.x - o.s.x) * u + nx * off * k, my = o.s.y + (o.t.y - o.s.y) * u + ny * off * k;
        const b = { x: mx - tw / 2 - 3, y: my - th / 2 - 2, w: tw + 6, h: th + 4 };
        if (hit(b)) continue;
        boxes.push(b);
        o.lab = { mx, my, b, cut: !k };
        return;
      }
    });
    drawn.forEach((o) => {
      const { s, t, lw, e, rk } = o;
      const hd = ctx.arrowHead(ctx.svg, { x: t.x, y: t.y, from: s, size: ctx.fs(9) + lw * 1.6, cls: 'viz-arrow' });
      hd.style.fill = `var(--ink-ramp-${rk})`;
      const len = Math.hypot(t.x - s.x, t.y - s.y) || 1, ux = (t.x - s.x) / len, uy = (t.y - s.y) / len;
      const te = { x: t.x - ux * hd.vizLen, y: t.y - uy * hd.vizLen };
      let parts = [[s, te]];
      if (o.lab && o.lab.cut) {
        const ct = clipT(s, te, o.lab.b);
        if (ct) parts = [[s, { x: s.x + (te.x - s.x) * ct[0], y: s.y + (te.y - s.y) * ct[0] }], [{ x: s.x + (te.x - s.x) * ct[1], y: s.y + (te.y - s.y) * ct[1] }, te]];
      }
      parts.forEach(([p, q]) => {
        if (Math.hypot(q.x - p.x, q.y - p.y) < 1) return;
        const ln = ctx.el('line', { class: `viz-pipe r${rk}`, x1: p.x, y1: p.y, x2: q.x, y2: q.y });
        ln.style.strokeWidth = `${lw}px`;
        ctx.el('title', null, ln).textContent = `${e.from} → ${e.verb} → ${e.to}${e.value !== null ? ' · ' + ctx.fmt(e.value, { digits: 1 }) : ''}`;
        lines.push(ln);
      });
      heads.push(hd);
      if (o.lab) late.push(ctx.text(ctx.svg, e.verb, { x: o.lab.mx, y: o.lab.my, size: vs, cls: 'viz-label', anchor: 'middle', weight: 600, keep: false }));
    });
    // 선은 상자 아래로
    const first = pills[0] || fb[0];
    lines.concat(heads, fl).forEach((n) => ctx.svg.insertBefore(n, first));

    const t0 = ctx.enter(fface, { kind: 'grow', axis: 'x', delay: 0, duration: 520 });
    ctx.enter(fb.concat(fnames, fl), { kind: 'fade', delay: 0, duration: 380 });
    ctx.enter(num && num.g, { kind: 'fade', delay: Math.max(0, t0 - 150), duration: 420 });
    const t1 = ctx.enter(pills, { kind: 'fade', delay: 200, stagger: 50, duration: 380 });
    ctx.enter(lines.concat(heads), { kind: 'fade', delay: t1 - 200, duration: 400 });
    ctx.enter(late, { kind: 'fade', delay: Math.max(t0 || 0, t1) - 200, duration: 350 });
  }
});
