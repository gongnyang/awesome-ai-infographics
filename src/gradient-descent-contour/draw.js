/* 경사 하강 등고선: 손실 골짜기(이차 그릇)의 등고선을 가는 남색 선과 겹칠수록 짙어지는 옅은 톤으로 그리고, 걸음 경로를 흰 고리 마디 + 강조로 들어오는 그라디언트 선으로 그림.
   바닥 고리는 흰 면 + 강조색 가는 테. 도착점에서 내린 가는 줄기와 숫자 받침이 한 몸인 강조 표식 안에 도착 손실과 걸음 수.
   그릇: 손실 = min + a·(x−cx)² + b·(y−cy)². 경로 점은 데이터(rows), 손실 값이 없으면 그릇으로 계산. 킷 v1.4 */
VIZ.define({
  schema: { rows: { min: 2, max: 60, row: { x: 'num', y: 'num', value: 'num?' } } },
  fields: { bowl: 'any?', levels: 'list?', focusLevel: 'num?', label: 'text?', sub: 'text?', startLabel: 'text?', startTag: 'text?', xName: 'text?', yName: 'text?', levelName: 'text?' },
  draw(ctx, d) {
    const { W, H } = ctx;
    if (W < 160 || H < 120) return ctx.empty('그릴 자리가 너무 좁음');
    const fin = (v) => typeof v === 'number' && isFinite(v);
    const bw0 = d.bowl && typeof d.bowl === 'object' ? d.bowl : {};
    const bowl = { cx: fin(bw0.cx) ? bw0.cx : 0, cy: fin(bw0.cy) ? bw0.cy : 0, a: fin(bw0.a) && bw0.a > 0 ? bw0.a : 0, b: fin(bw0.b) && bw0.b > 0 ? bw0.b : 0, min: fin(bw0.min) ? bw0.min : 0 };
    if (!(bowl.a > 0 && bowl.b > 0)) return ctx.empty('bowl의 a·b(골짜기 곡률)가 양수가 아님');
    const loss = (x, y) => bowl.min + bowl.a * (x - bowl.cx) ** 2 + bowl.b * (y - bowl.cy) ** 2;
    const P = d.rows.map((r) => ({ x: r.x, y: r.y, v: fin(r.value) ? r.value : loss(r.x, r.y) }));
    const n = P.length;
    const radii = (L) => (L > bowl.min ? [Math.sqrt((L - bowl.min) / bowl.a), Math.sqrt((L - bowl.min) / bowl.b)] : [0, 0]);
    let levels = (Array.isArray(d.levels) ? d.levels : []).filter((v) => fin(v) && v > bowl.min);
    levels = [...new Set(levels)].sort((p, q) => p - q).slice(-8);
    let fl = fin(d.focusLevel) && d.focusLevel > bowl.min ? d.focusLevel : (levels.length ? levels[0] : NaN);
    if (!fin(fl)) fl = bowl.min + Math.max(...P.map((p) => p.v - bowl.min)) * 0.08;
    if (!(fl > bowl.min)) return ctx.empty('손실 값이 골짜기 바닥보다 크지 않음');
    const outer = levels.filter((L) => L > fl);

    // 보이는 범위: 경로와 바닥 고리, 여백 10%
    const [frx, fry] = radii(fl);
    const xs = P.map((p) => p.x).concat([bowl.cx - frx, bowl.cx + frx]), ys = P.map((p) => p.y).concat([bowl.cy - fry, bowl.cy + fry]);
    let [x0, x1] = ctx.extent(xs), [y0, y1] = ctx.extent(ys);
    const px = (x1 - x0) * 0.08, py = (y1 - y0) * 0.1;
    x0 -= px; x1 += px; y0 -= py; y1 += py;
    const fs = ctx.fs(15), ls = ctx.fs(16), ts = ctx.fs(14);
    // 가로·세로 축척 차이는 1.6배까지. 넘으면 좁은 쪽 범위를 가운데 기준으로 넓힘(골짜기 모양이 눌리지 않게)
    let kx = W / (x1 - x0), ky = H / (y1 - y0);
    if (ky > kx * 1.6) { ky = kx * 1.6; const c = (y0 + y1) / 2, hh = H / ky / 2; y0 = c - hh; y1 = c + hh; }
    else if (kx > ky * 1.6) { kx = ky * 1.6; const c = (x0 + x1) / 2, hw = W / kx / 2; x0 = c - hw; x1 = c + hw; }
    const sx = ctx.linear([x0, x1], [0, W]), sy = ctx.linear([y0, y1], [H, 0]);
    const ecx = sx(bowl.cx), ecy = sy(bowl.cy);
    const rad = parseFloat(ctx.css('--mark-radius')) || 0, rr = Math.max(rad * 2, 10);

    // 지형: 바탕 칠 없음. 고리마다 옅은 톤(겹칠수록 안쪽이 짙어짐) + 가는 남색 등고선. 판 모양으로 자름
    const cid = 'gd-clip-' + Math.round(W) + '-' + Math.round(H);
    const defs = ctx.el('defs');
    const cp = ctx.el('clipPath', { id: cid }, defs);
    ctx.el('rect', { x: 0, y: 0, width: W, height: H, rx: rr }, cp);
    const land = ctx.el('g', { 'clip-path': `url(#${cid})` });
    const K = outer.length;
    const stepOf = (k) => ctx.clamp(4 - Math.round((k + 1) * 3 / Math.max(1, K)), 1, 4);  // 바깥 4 → 안쪽 1
    const rings = [];
    const ell = (RX, RY) => `M${ecx - RX},${ecy} a${RX},${RY} 0 1,0 ${2 * RX},0 a${RX},${RY} 0 1,0 ${-2 * RX},0 Z`;
    outer.slice().reverse().forEach((L, j) => {
      const [rx, ry] = radii(L), st = stepOf(j);
      rings.push({ L, rx: rx * kx, ry: ry * ky, st });
      const tone = ctx.el('path', { class: 'viz-cap', d: ell(rx * kx, ry * ky) }, land);
      tone.style.stroke = 'none'; tone.style.fillOpacity = '.55';
      ctx.el('path', { class: `viz-pipe r${ctx.clamp(st + 1, 2, 5)}`, d: ell(rx * kx, ry * ky), style: 'stroke-width:1px' }, land);
    });
    const FX = frx * kx, FY = fry * ky;
    // 바닥 고리: 흰 면 + 강조색 가는 테(면 칠 없음)
    const basin = ctx.el('g', { 'clip-path': `url(#${cid})` });
    ctx.el('path', { class: 'viz-box', d: ell(FX, FY) }, basin);
    const bRing = ctx.el('path', { class: 'viz-pipe', d: ell(FX, FY) }, basin);
    bRing.style.stroke = 'var(--mark-focus)'; bRing.style.strokeWidth = '1.5px';

    // 고리 이름: 각 고리 위쪽 꼭대기 안쪽(그 고리의 띠 위). 판 밖이면 아래쪽 꼭대기, 그래도 없으면 뺌
    const late = [], placed = [];
    const levelName = d.levelName !== undefined ? d.levelName : '손실';
    const hit = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
    const pathBoxes = P.map((p) => ({ x: sx(p.x) - 8, y: sy(p.y) - 8, w: 16, h: 16 }));
    const segHit = (bx) => {
      for (let i = 0; i < n - 1; i += 1) {
        const ax = sx(P[i].x), ay = sy(P[i].y), cx = sx(P[i + 1].x), cy = sy(P[i + 1].y);
        for (let t = 0; t <= 1; t += 0.05) { const qx = ax + (cx - ax) * t, qy = ay + (cy - ay) * t; if (qx > bx.x - 4 && qx < bx.x + bx.w + 4 && qy > bx.y - 4 && qy < bx.y + bx.h + 4) return true; }
      }
      return false;
    };
    // 강조 표식: 도착점에서 내린 가는 줄기 + 숫자 받침(판의 6분의 1 이하). 아래가 막히면 위로
    const lastP = P[n - 1], fx = sx(lastP.x), fy = sy(lastP.y), steps = n - 1;
    const sw = ctx.clamp(W * 0.016, 8, 13);
    const pw = ctx.clamp(W * 0.34, 150, 320), ph = ctx.clamp(H * 0.15, 50, 80);
    const pxp = ctx.clamp(fx - pw * 0.5, 6, W - pw - 6);
    const optB = { side: 'bottom', y: H - ph - 6, gap: H - ph - 6 - fy };
    const optT = { side: 'top', y: 6, gap: fy - 6 - ph };
    const plBox = (o) => ({ x: pxp, y: o.y, w: pw, h: ph });
    const okB = optB.gap > sw * 2 && !segHit(plBox(optB)), okT = optT.gap > sw * 2 && !segHit(plBox(optT));
    const opt = okB ? optB : okT ? optT : (optB.gap >= optT.gap ? optB : optT);
    const plinth = plBox(opt);
    const stem = opt.side === 'bottom' ? { x: fx - sw / 2, y: fy - sw / 2, w: sw, h: plinth.y - fy + sw / 2 } : { x: fx - sw / 2, y: plinth.y + ph, w: sw, h: fy + sw / 2 - plinth.y - ph };
    placed.push(plinth);
    const ringsIn = rings.slice().reverse();  // 안쪽부터
    ringsIn.forEach((r, i) => {
      const next = i === 0 ? { rx: FX, ry: FY } : ringsIn[i - 1];
      const band = r.ry - next.ry;
      if (band < ts * 1.4) return;
      const s = `${levelName} ${ctx.fmt(r.L, { unit: false, digits: 2 })}`, w = ctx.measure(s, { size: ts, cls: 'viz-in-label' });
      for (const yy of [ecy - r.ry + band / 2, ecy + r.ry - band / 2]) {
        const bx = { x: ecx - w / 2, y: yy - ts * 0.7, w, h: ts * 1.4 };
        if (bx.y < 2 || bx.y + bx.h > H - 2 || bx.x < 4 || bx.x + bx.w > W - 4) continue;
        if (placed.some((q) => hit(q, bx)) || pathBoxes.some((q) => hit(q, bx)) || segHit(bx)) continue;
        placed.push(bx);
        late.push(ctx.text(ctx.svg, s, { x: ecx, y: yy, size: ts, cls: 'viz-tick', anchor: 'middle' }));
        break;
      }
    });

    // 경로: 선 + 걸음 점. 출발 이름
    const pts = P.map((p) => `${sx(p.x)},${sy(p.y)}`).join(' ');
    const line = ctx.el('polyline', { class: 'viz-pipe', points: pts });
    line.style.stroke = ctx.focusStroke({ x1: sx(P[0].x), y1: sy(P[0].y), x2: fx, y2: fy });
    line.style.strokeWidth = '1.75px';
    const dotR = ctx.clamp(Math.min(W, H) * 0.012, 3.5, 6);
    const dots = P.slice(0, -1).map((p, i) => {
      const g = ctx.el('g');
      const r = i === 0 ? dotR * 1.25 : dotR;
      ctx.el('circle', { class: 'viz-node', cx: sx(p.x), cy: sy(p.y), r }, g);
      ctx.el('circle', { class: 'viz-core', cx: sx(p.x), cy: sy(p.y), r: r * 0.42 }, g);
      return g;
    });
    const startLabel = d.startLabel !== undefined ? d.startLabel : `출발 손실 ${ctx.fmt(P[0].v, { unit: false, digits: 2 })}`;
    if (startLabel) {
      const p0x = sx(P[0].x), p0y = sy(P[0].y), w = ctx.measure(startLabel, { size: ls, cls: 'viz-label is-focus', weight: 600 });
      const tag = d.startTag !== undefined ? d.startTag : '경사 하강 gradient descent';
      const tw = tag ? ctx.measure(tag, { size: ts, cls: 'viz-tick' }) : 0, bh = ls * 1.3 + (tag ? ts * 1.3 : 0), bw = Math.max(w, tw);
      const o = fs * 0.9;
      const cands = [];
      [0, 1, 2, 3, 4].forEach((k) => {
        cands.push([p0x + o + k * fs * 2, p0y - ls * 0.65, 'start'], [p0x - o - k * fs * 2, p0y - ls * 0.65, 'end']);
      });
      cands.push([p0x + o, p0y + o, 'start'], [p0x - o, p0y + o, 'end'], [p0x + o, p0y - bh - o * 0.3, 'start'], [p0x - o, p0y - bh - o * 0.3, 'end']);
      let pick = null;
      for (const [cx, cy, an] of cands) {
        const bx = { x: an === 'start' ? cx : cx - bw, y: cy, w: bw, h: bh };
        if (bx.x < 2 || bx.x + bx.w > W - 2 || bx.y < 2 || bx.y + bx.h > H - 2) continue;
        if (segHit(bx) || placed.some((q) => hit(q, bx))) continue;
        pick = { cx, cy, an, bx }; break;
      }
      if (pick) {
        const g = ctx.el('g');
        ctx.text(g, startLabel, { x: pick.cx, y: pick.cy + ls * 0.65, size: ls, cls: 'viz-label is-focus', anchor: pick.an, weight: 600 });
        if (tag) ctx.text(g, tag, { x: pick.cx, y: pick.cy + ls * 1.3 + ts * 0.65, size: ts, cls: 'viz-tick', anchor: pick.an });
        late.push(g); placed.push(pick.bx);
      }
    }

    // 축 이름(작은 꼬리표 포함): 왼쪽 아래 가로축, 왼쪽 위 세로축
    const xName = d.xName !== undefined ? d.xName : '가중치 1 · w₁ →';
    const yName = d.yName !== undefined ? d.yName : '↑ 가중치 2 · w₂';
    const axes = [];
    if (xName) axes.push({ s: xName, x: W - fs * 0.9, y: H - fs * 1.1, anchor: 'end' });
    if (yName) axes.push({ s: yName, x: fs * 0.9, y: H - fs * 1.1, anchor: 'start' });
    axes.forEach((a) => {
      // 아래 모서리가 막히면(받침 등) 위 모서리로
      const w = ctx.measure(a.s, { size: ts, cls: 'viz-tick' });
      const boxAt = (yy) => ({ x: a.anchor === 'end' ? a.x - w : a.x, y: yy - ts * 0.7, w, h: ts * 1.4 });
      let bx = boxAt(a.y);
      if (placed.some((q) => hit(q, bx)) || segHit(bx)) { a.y = fs * 1.1; bx = boxAt(a.y); }
      if (placed.some((q) => hit(q, bx)) || segHit(bx)) return;
      placed.push(bx);
      late.push(ctx.text(ctx.svg, a.s, { x: a.x, y: a.y, size: ts, cls: 'viz-tick', anchor: a.anchor }));
    });

    const face = ctx.focusFill(ctx.svg, { stem, plinth, side: opt.side, r: 14, fillet: 10 }, { dir: 'y' });
    const endDot = ctx.el('circle', { class: 'viz-on-dot', cx: fx, cy: fy, r: sw * 0.26 });
    const label = d.label !== undefined ? d.label : `${steps}걸음 뒤 손실`;
    const short = d.label !== undefined ? label : `${steps}걸음 뒤`;
    const sub = d.sub !== undefined ? d.sub : '';
    let num = null;
    for (const t of [{ label, sub }, { label }, { label: short }, {}]) {
      num = ctx.numberIn(ctx.svg, { box: face.vizPlinth, value: lastP.v, digits: lastP.v < 1 ? 2 : 1, unit: '', align: 'side', on: face, out: 'none', kind: 'diagram', ...t, shrink: false });
      if (num.g) break;
    }
    if (!num.g) num = null;

    ctx.enter([land, basin], { kind: 'fade', delay: 0, duration: 500 });
    const t1 = ctx.enter([face, endDot], { kind: 'fade', delay: 150, duration: 450 });
    const t2 = ctx.enter(line, { kind: 'draw', delay: t1 - 200, duration: 950, easing: 'cubic-bezier(.3,.6,.3,1)' });
    ctx.enter(dots, { kind: 'fade', delay: t1 - 200, stagger: 800 / Math.max(1, n), duration: 220 });
    ctx.enter(num && num.g, { kind: 'fade', delay: t2 - 200, duration: 380 });
    ctx.enter(late, { kind: 'fade', delay: t1, duration: 400 });
  }
});
