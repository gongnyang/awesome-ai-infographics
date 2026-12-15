/* 중심과 두 촌수를 동심 타원으로 배치하고, 강조 마디로 이어지는 관계 하나를 표시한다. */
VIZ.define({
  schema: { rows: { min: 2, max: 24, row: { label: 'text', ring: 'num', links: 'list?' } } },
  fields: { center: 'text?', sub: 'text?' },
  draw(ctx, d) {
    const { W, H } = ctx;
    if (W < 200 || H < 140) return ctx.empty('그릴 자리가 너무 좁음');
    const unit = d.unit === undefined || d.unit === null ? '' : String(d.unit);
    const egoName = d.center ? String(d.center) : '중심';

    // 노드: 이름이 같으면 처음 것만, 띠는 1 또는 2
    const nodes = [], byName = new Map();
    d.rows.forEach((r) => {
      const k = String(r.label).trim();
      if (!k || byName.has(k) || k === egoName) return;
      const o = { label: k, ring: r.ring >= 2 ? 2 : 1, nb: new Set(), raw: Array.isArray(r.links) ? r.links : [] };
      nodes.push(o); byName.set(k, o);
    });
    // 연결: 양쪽 이름이 있는 것만, 같은 쌍은 한 번
    const seen = new Set(), links = [];
    nodes.forEach((o) => o.raw.forEach((x) => {
      const b = byName.get(String(x).trim());
      if (!b || b === o) return;
      const key = [o.label, b.label].sort().join('\u0000');
      if (seen.has(key)) return;
      seen.add(key); links.push([o, b]); o.nb.add(b); b.nb.add(o);
    }));
    const r1 = nodes.filter((o) => o.ring === 1), r2 = nodes.filter((o) => o.ring === 2);
    if (!r1.length) return ctx.empty('1촌(ring 1) 노드가 없음');
    nodes.forEach((o) => { o.deg = o.nb.size + (o.ring === 1 ? 1 : 0); });

    // 강조: focus 이름, 없으면 2촌 가운데 연결이 가장 많은 노드(2촌이 없으면 1촌에서)
    const pool = r2.length ? r2 : r1;
    const pi = ctx.focus(pool, d.focus, { by: 'deg', name: 'label' });
    const F = pi >= 0 && pool[pi].deg > 0 ? pool[pi] : null;

    const fs = ctx.fs(15), ts = ctx.fs(14);
    const m = ctx.clamp(Math.min(W, H) * 0.02, 4, 14);
    const f0 = 0.28, f1 = 0.62, fm1 = (f0 + f1) / 2, fm2 = (f1 + 1) / 2;
    const rMin = ctx.clamp(fs * 0.28, 3.5, 7), rMax = ctx.clamp(fs * 0.72, 8, 16);
    const cy = H / 2, RY = H / 2 - m;
    let cx = W / 2, RX = W / 2 - m;

    // 강조 원: 제 띠 오른쪽 끝, 지름은 판 높이 약 50%. 원이 판 오른쪽 끝에 닿도록 타원을 왼쪽으로 붙이고,
    // 안쪽 띠 노드(2촌 강조면 1촌, 1촌 강조면 중심)와 겹치지 않을 만큼만 키움
    let R = 0, fx = 0;
    const fy = cy;
    if (F) {
      const fr = F.ring === 2 ? fm2 : fm1, fin = F.ring === 2 ? fm1 : f0;
      R = ctx.clamp(W * 0.13, fs * 3.6, 130);   // 받침 반폭
      for (let it = 0; it < 4; it += 1) {
        RX = Math.min((W - 2 * m - R) / (1 + fr), W / 2 - m);
        const clear = (fr - fin) * RX - rMax - fs * 0.6;
        if (R > clear) R = Math.max(fs * 3.2, clear); else break;
      }
      cx = m + RX;
      fx = cx + fr * RX;
      F.t = 0; F.x = fx; F.y = fy;
    }
    const P = (f, t) => ({ x: cx + f * RX * Math.cos(t), y: cy + f * RY * Math.sin(t) });

    // 점 크기: 연결 수
    const maxDeg = Math.max(1, ...nodes.filter((o) => o !== F).map((o) => o.deg));
    nodes.forEach((o) => { o.r = rMin + (rMax - rMin) * Math.sqrt(o.deg / maxDeg); });

    // 각도: 각도 t는 타원 매개 각. 오른쪽(0)이 강조 쪽
    const TAU = Math.PI * 2;
    const norm = (a) => ((a % TAU) + TAU) % TAU;
    // 1촌: 강조와 이어진 노드를 오른쪽 가운데에 모으고 나머지는 이어서 고르게
    const own1 = r1.filter((o) => o !== F);
    if (F && F.ring === 1) {
      // 강조가 1촌(2촌이 없는 데이터): 오른쪽 끝은 강조 원 자리, 나머지는 그 밖 호에 고르게
      own1.forEach((o, j) => { o.t = 0.7 + (TAU - 1.4) * (j + 0.5) / own1.length; });
    } else {
      const conn = own1.filter((o) => F && o.nb.has(F)), rest1 = own1.filter((o) => !(F && o.nb.has(F)));
      const s1 = TAU / Math.max(1, own1.length);
      conn.concat(rest1).forEach((o, j) => { o.t = norm((j - (conn.length - 1) / 2) * s1); });
    }
    own1.forEach((o) => { const p = P(fm1, o.t); o.x = p.x; o.y = p.y; });
    // 2촌: 1촌 이웃 각의 평균 쪽, 강조 원 자리는 비우고 고르게 벌림
    const others2 = r2.filter((o) => o !== F);
    if (others2.length) {
      let dl = 0.05;
      if (F && F.ring === 2) {
        for (; dl < Math.PI * 0.9; dl += 0.01) {
          const p = P(fm2, dl);
          if (Math.hypot(p.x - fx, p.y - fy) > R + rMax + fs * 1.6) break;
        }
      }
      const lo = dl, hi = TAU - dl, span = hi - lo;
      others2.forEach((o, j) => {
        const nb1 = [...o.nb].filter((b) => b.ring === 1);
        let pref;
        if (nb1.length) {
          const sx = nb1.reduce((s, b) => s + Math.cos(b.t), 0), sy = nb1.reduce((s, b) => s + Math.sin(b.t), 0);
          pref = Math.hypot(sx, sy) > 1e-6 ? norm(Math.atan2(sy, sx)) : nb1[0].t;
        } else pref = lo + span * (j + 0.5) / others2.length;
        if (pref < lo || pref > hi) pref = pref < Math.PI ? lo : hi;
        o.pref = pref;
      });
      // 강조와 이어진 2촌: 강조 원 바로 위·아래에 반씩 나눠 붙임(1촌 이웃이 위쪽인 것이 위로). 띠를 도는 선이 짧아짐
      if (F && F.ring === 2) {
        const sgn = (o) => (o.pref > Math.PI ? o.pref - TAU : o.pref);
        const linked = others2.filter((o) => o.nb.has(F)).sort((p, q) => sgn(p) - sgn(q));
        const kTop = Math.floor(linked.length / 2);
        linked.forEach((o, i) => { o.pref = i < kTop ? hi - 0.001 * (kTop - i) : lo + 0.001 * (i - kTop + 1); });
      }
      others2.sort((p, q) => p.pref - q.pref);
      const n2 = others2.length, gapT = Math.min(span / n2, 0.62) * 0.92;
      let a = others2.map((o) => o.pref);
      for (let it = 0; it < 30; it += 1) {
        for (let i = 0; i < n2; i += 1) a[i] = Math.max(a[i], i ? a[i - 1] + gapT : lo + gapT / 2);
        for (let i = n2 - 1; i >= 0; i -= 1) a[i] = Math.min(a[i], i < n2 - 1 ? a[i + 1] - gapT : hi - gapT / 2);
      }
      if (a.some((v, i) => (i && v < a[i - 1] + gapT * 0.98) || v < lo || v > hi)) a = others2.map((_, i) => lo + span * (i + 0.5) / n2);
      others2.forEach((o, i) => { o.t = a[i]; const p = P(fm2, o.t); o.x = p.x; o.y = p.y; });
    }

    // 띠: 바깥 2촌 띠, 안쪽 1촌 띠, 가운데 중심
    // 타원은 경로로 그림(.viz-mark 의 CSS rx 가 ellipse 속성을 덮음)
    const ellD = (rx, ry) => `M${cx - rx},${cy}a${rx},${ry} 0 1 0 ${2 * rx},0a${rx},${ry} 0 1 0 ${-2 * rx},0Z`;
    const ell = (f, cls, op) => ctx.el('path', { class: cls, d: ellD(f * RX, f * RY), opacity: op });
    const bands = [];
    if (r2.length) bands.push(ell(1, 'viz-cap', 0.55));
    bands.push(ell(f1, 'viz-cap', 1));

    // 선
    const thin = [], strong = [], hot = [];
    const linePts = [];   // 선 위 표본 점(글자 자리 피하기용)
    const straight = (A, B) => {
      const L = Math.hypot(B.x - A.x, B.y - A.y), k = Math.max(2, Math.ceil(L / 7));
      for (let i = 0; i <= k; i += 1) linePts.push({ x: A.x + (B.x - A.x) * i / k, y: A.y + (B.y - A.y) * i / k });
      return `M${A.x},${A.y} L${B.x},${B.y}`;
    };
    // 같은 띠 안 연결: 띠를 따라 짧은 쪽으로 도는 호. 겹치지 않게 띠 안에서 조금씩 안팎으로 비킴
    let arcN = 0;
    const curve = (A, B, f) => {
      let dt = norm(B.t - A.t); if (dt > Math.PI) dt -= TAU;
      const off = [0, 0.022, -0.022, 0.044, -0.044][arcN++ % 5], ff = f + off;
      const k = Math.max(4, Math.ceil(Math.abs(dt) / 0.03)), pts = [];
      for (let i = 0; i <= k; i += 1) {
        const t = A.t + dt * i / k, q = P(ff, t);
        // 양 끝은 노드 자리에 정확히 붙임
        pts.push(i === 0 ? { x: A.x, y: A.y } : i === k ? { x: B.x, y: B.y } : q);
      }
      pts.forEach((q) => linePts.push(q));
      return 'M' + pts.map((q) => `${q.x.toFixed(1)},${q.y.toFixed(1)}`).join(' L');
    };
    // 2촌 강조는 가장 가까운 1촌 이웃과, 1촌 강조는 중심과 이어지는 선 하나를 택한다.
    const center = { x: cx, y: cy };
    const neighbors = F ? [...F.nb] : [];
    const inner = neighbors.filter(o => o.ring === 1);
    const candidates = inner.length ? inner : neighbors;
    const distance = o => Math.hypot(o.x - fx, o.y - fy);
    const peer = F && F.ring === 1 ? center : candidates.sort((a, b) => distance(a) - distance(b))[0];
    const drawLink = (a, b) => {
      const same = a.ring === b.ring;
      const accent = F && ((a === peer && b === F) || (a === F && b === peer));
      const path = same ? curve(a, b, a.ring === 1 ? fm1 : fm2) : straight(a, b);
      const tone = same ? 'r4 is-dash' : a === center ? 'r2' : 'r3';
      const line = ctx.el('path', { class: 'viz-pipe ' + (accent ? '' : tone), d: path });
      line.style.strokeWidth = accent ? '2px' : '1px';
      if (accent) line.style.stroke = ctx.focusStroke({ x1: peer.x, y1: peer.y, x2: fx, y2: fy });
      (accent ? hot : same ? thin : strong).push(line);
    };
    r1.forEach(o => drawLink(center, o));
    links.forEach(([a, b]) => drawLink(a, b));

    const dots = [];
    nodes.forEach((o) => {
      if (o === F) return;
      const c = ctx.el('g');
      ctx.el('circle', { class: 'viz-node', cx: o.x, cy: o.y, r: o.r }, c);
      ctx.el('circle', { class: 'viz-core', cx: o.x, cy: o.y, r: o.r * 0.4, opacity: o.ring === 1 ? 0.8 : 0.55 }, c);
      ctx.el('title', null, c).textContent = `${o.label} · ${o.ring}촌 · 연결 ${o.deg}${unit}`;
      dots.push(c);
    });

    // 중심: 가장 안쪽 타원 면에 이름
    const core = ctx.el('g');
    ctx.el('path', { class: 'viz-box is-lift', d: ellD(f0 * RX * 0.92, f0 * RY * 0.92) }, core);
    const cs = ctx.fs(18), cmw = f0 * RX * 1.5;
    const coreLines = ctx.wrap(egoName, cmw, { size: cs, cls: 'viz-in-label', weight: 700 }, 2);
    coreLines.forEach((s, i) => ctx.text(core, s, { x: cx, y: cy + (i - (coreLines.length - 1) / 2) * cs * 1.2, size: cs, cls: 'viz-label is-focus', anchor: 'middle', weight: 700, keep: false }));

    // 강조 원
    let face = null, res = null;
    const occupied = [];   // 글자 자리 피하기용 상자
    const coreBox = { x: cx - f0 * RX * 0.92, y: cy - f0 * RY * 0.92, w: f0 * RX * 1.84, h: f0 * RY * 1.84 };
    occupied.push(coreBox);
    if (F) {
      const ph = ctx.clamp(H * 0.12, 48, 62);
      const box = { x: fx - R, y: fy - ph / 2, w: R * 2, h: ph };
      face = ctx.focusFill(ctx.svg, { ...box, r: Math.min(14, ph * 0.28) }, { dir: 'x' });
      ctx.el('title', null, face).textContent = `${F.label} · ${F.ring}촌 · 연결 ${F.deg}${unit}`;
      const c1 = [...F.nb].filter((b) => b.ring === 1).length, c2 = [...F.nb].filter((b) => b.ring === 2).length;
      const sub = d.sub !== undefined ? String(d.sub) : [c1 ? `1촌 ${c1}` : '', c2 ? `2촌 ${c2}` : ''].filter(Boolean).join(' · ');
      const base = { box, value: F.deg, digits: 0, unit, on: face, out: 'none', align: 'side', kind: 'diagram' };
      res = ctx.numberIn(ctx.svg, { ...base, sub, min: ctx.fs(25) });
      const named = false;   // 이름은 늘 상자 밖에 둠(상자 안에 넣으면 윗선에 걸려 잘림)
      occupied.push({ x: box.x - 4, y: box.y - 4, w: box.w + 8, h: box.h + 8 });
      // 원 안에 이름이 못 들어간 좁은 판: 원 바로 위(안 되면 아래)에 이름
      if (!named) {
        const nw = ctx.measure(F.label, { size: fs, cls: 'viz-label', weight: 700 });
        const ny = fy - ph / 2 - fs * 0.85 >= fs * 0.6 ? fy - ph / 2 - fs * 0.85 : fy + ph / 2 + fs * 0.85;
        const nx = ctx.clamp(fx, nw / 2, W - nw / 2);
        F.nameEl = ctx.text(ctx.svg, F.label, { x: nx, y: ny, size: fs, cls: 'viz-label is-focus', anchor: 'middle', weight: 700 });
        occupied.push({ x: nx - nw / 2, y: ny - fs * 0.65, w: nw, h: fs * 1.3 });
      }
    }

    // 이름표: 강조와 이어진 노드 → 연결 많은 순. 점 아래·위·오른쪽·왼쪽 가운데 빈 곳에, 없으면 뺌
    nodes.forEach((o) => { if (o !== F) occupied.push({ x: o.x - o.r, y: o.y - o.r, w: o.r * 2, h: o.r * 2 }); });
    const hit = (b) => occupied.some((q) => b.x < q.x + q.w && b.x + b.w > q.x && b.y < q.y + q.h && b.y + b.h > q.y);
    const onLine = (b) => linePts.some((q) => q.x > b.x - 2 && q.x < b.x + b.w + 2 && q.y > b.y - 1 && q.y < b.y + b.h + 1);
    const inPlot = (b) => b.x >= 0 && b.x + b.w <= W && b.y >= 0 && b.y + b.h <= H;
    // 선이나 마디를 가리는 후보는 제외한다.
    const pick = (cands) => cands.find((b) => inPlot(b) && !hit(b) && !onLine(b));
    // 띠 이름: 그 띠에서 노드 사이가 가장 넓게 빈 각에, 띠 가운데
    const caps = [];
    [[1, r1, fm1], [2, r2, fm2]].forEach(([k, list, fm]) => {
      if (!list.length) return;
      const ts2 = list.map((o) => norm(o.t)).sort((p, q) => p - q);
      let best = 0, at = Math.PI;
      ts2.forEach((t, i) => {
        const nx = i + 1 < ts2.length ? ts2[i + 1] : ts2[0] + TAU, gp = nx - t;
        if (gp > best) { best = gp; at = t + gp / 2; }
      });
      const s = `${k}촌 ${list.length}${unit}`;
      const w = ctx.measure(s, { size: ts, cls: 'viz-tick', weight: 600 }), cands = [];
      for (let j = 0; j <= 52; j += 1) {
        const da = (j % 2 ? 1 : -1) * Math.ceil(j / 2) * 0.12, p = P(fm, at + da);
        cands.push({ x: p.x - w / 2, y: p.y - ts * 0.65, w, h: ts * 1.3 });
      }
      const b = pick(cands);
      if (!b) return;
      occupied.push(b);
      caps.push(ctx.text(ctx.svg, s, { x: b.x + w / 2, y: b.y + b.h / 2, size: ts, cls: 'viz-tick', anchor: 'middle', weight: 600, keep: false }));
    });

    const screenW = W * ctx.scale;
    const compact = H * ctx.scale <= 320;
    const labelLimit = compact ? (screenW <= 420 ? 4 : 7) : nodes.length;
    const labels = [];
    nodes.filter((o) => o !== F)
      .sort((p, q) => (q === peer) - (p === peer) || q.deg - p.deg)
      .forEach((o) => {
        if (labels.length >= labelLimit) return;
        const weight = o === peer ? 650 : 500;
        const w = ctx.measure(o.label, { size: ts, cls: 'viz-label', weight }), h = ts * 1.45, g = ts * 0.4;
        const dg = o.r * 0.7 + g;
        const ok = pick([
          { x: o.x - w / 2, y: o.y + o.r + g },
          { x: o.x - w / 2, y: o.y - o.r - g - h },
          { x: o.x + o.r + g, y: o.y - h / 2 },
          { x: o.x - o.r - g - w, y: o.y - h / 2 },
          { x: o.x + dg, y: o.y + dg },
          { x: o.x - dg - w, y: o.y + dg },
          { x: o.x + dg, y: o.y - dg - h },
          { x: o.x - dg - w, y: o.y - dg - h }
        ].map((b) => ({ ...b, w, h })));
        if (!ok) return;
        occupied.push({ x: ok.x - 4, y: ok.y - 3, w: w + 8, h: h + 6 });
        labels.push(ctx.text(ctx.svg, o.label, { x: ok.x, y: ok.y + h / 2, size: ts, cls: 'viz-label', weight, keep: false }));
      });

    // 그리는 순서 정리: 띠 → 옅은 선 → 진한 선 → 강조 선 → 점 → 중심 → 강조 원·숫자 → 글
    const order = [...bands, ...thin, ...strong, ...hot, ...dots, core, face, res && res.g, F && F.nameEl, ...labels, ...caps].filter(Boolean);
    order.forEach((n) => ctx.svg.appendChild(n));

    // 등장은 1.5초 안에 끝냄(선이 많아도 간격을 줄여 총길이를 묶음)
    const nl = strong.length + thin.length, st = Math.min(12, 260 / Math.max(1, nl));
    const t1 = ctx.enter(bands, { kind: 'fade', delay: 0, stagger: 60, duration: 360 });
    const t2 = ctx.enter(core, { kind: 'fade', delay: 100, duration: 340 });
    const t3 = ctx.enter(strong.concat(thin), { kind: 'draw', delay: t2 - 150, stagger: st, duration: 440 });
    ctx.enter(dots, { kind: 'fade', delay: t1 - 100, stagger: Math.min(20, 240 / Math.max(1, dots.length)), duration: 260 });
    const t4 = face ? ctx.enter(face, { kind: 'fade', delay: t3 - 300, duration: 420 }) : 0;
    ctx.enter(hot, { kind: 'draw', delay: t4 - 220, stagger: Math.min(30, 200 / Math.max(1, hot.length)), duration: 420 });
    ctx.enter([res && res.g, F && F.nameEl].filter(Boolean), { kind: 'fade', dy: 8, delay: t4 - 150, duration: 360 });
    ctx.enter(labels.concat(caps), { kind: 'fade', delay: Math.max(t3, t4) - 300, duration: 320 });
  }
});
