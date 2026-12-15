/* 임베딩 공간 지도: 낱말을 2차원 좌표(뜻이 비슷할수록 가까움)에 점과 이름으로 놓고, 같은 무리는 가는 테를 두른 옅은 둥근 면(viz-cap)으로 묶어 무리 이름을 붙임. 좁은 판은 보통 이름을 솎음.
   물은 낱말 자리에 강조 캡슐(숫자 = 가장 가까운 이웃까지 거리), 그 거리를 반지름으로 한 점선 원(안에는 다른 낱말이 없음), 이웃에서 캡슐로 들어오는 그라디언트 선.
   가장 가까운 이웃은 원 테두리 위 진한 고리, 2·3번째 이웃은 진한 점과 굵은 이름. 보통 낱말은 남색 작은 심, 2·3번째 이웃은 흰 고리 + 남색 심(viz-node). 가로세로 축척은 같음(거리가 그대로 보이게). 킷 v1.4 */
VIZ.define({
  schema: { rows: { min: 2, max: 60, row: { label: 'text', x: 'num', y: 'num' } } },
  fields: { query: 'any?', k: 'num?', distLabel: 'text?' },
  draw(ctx, d) {
    const { W, H } = ctx;
    const show = (v) => (v === undefined || v === null || typeof v === 'object' ? '' : String(v));
    let pts = d.rows.map((r) => ({ label: show(r.label), x: r.x, y: r.y, group: show(r.group) }));
    // 물은 낱말: query{label x y}. 없거나 틀리면 focus 행(없으면 첫 행)을 물은 낱말로 쓰고 이웃에서 뺌
    const qd = d.query && typeof d.query === 'object' ? d.query : null;
    let Q = null;
    if (qd && Number.isFinite(Number(qd.x)) && Number.isFinite(Number(qd.y)) && qd.x !== null && qd.y !== null) Q = { label: show(qd.label) || '물은 낱말', x: Number(qd.x), y: Number(qd.y) };
    else {
      let qi = ctx.focus(pts, undefined, { name: 'label', fallback: 'none' });
      if (qi < 0) qi = 0;
      Q = pts[qi];
      pts = pts.filter((_, i) => i !== qi);
    }
    if (!pts.length) { ctx.empty('이웃 낱말이 없음'); return; }
    pts.forEach((p) => { p.dist = Math.hypot(p.x - Q.x, p.y - Q.y); });
    const order = pts.map((_, i) => i).sort((a, b) => pts[a].dist - pts[b].dist || a - b);
    const K = ctx.clamp(Math.round(Number(d.k) || 3), 1, Math.min(5, pts.length));
    order.slice(0, K).forEach((i, rank) => { pts[i].rank = rank + 1; });
    const nn = pts[order[0]];
    const R = nn.dist;

    // 축척: 가로세로 같게. 점과 원이 판 안에, 이름 자리 여백
    const fs = ctx.fs(14), fsG = ctx.fs(19), fsN = ctx.fs(16);
    const padX = fs * 2.6, padY = fs * 1.3;
    const xsD = pts.map((p) => p.x).concat([Q.x - R, Q.x + R]);
    const ysD = pts.map((p) => p.y).concat([Q.y - R, Q.y + R]);
    const [x0, x1] = ctx.extent(xsD), [y0, y1] = ctx.extent(ysD);
    const sc = Math.min(ctx.div(W - padX * 2, x1 - x0 || 1), ctx.div(H - padY * 2, y1 - y0 || 1));
    const ox = (W - (x1 - x0) * sc) / 2, oy = (H - (y1 - y0) * sc) / 2;
    const X = (v) => ox + (v - x0) * sc, Y = (v) => H - oy - (v - y0) * sc;
    pts.forEach((p) => { p.px = X(p.x); p.py = Y(p.y); });
    const cx = X(Q.x), cy = Y(Q.y);
    const rPx = Math.max(R * sc, Math.min(W, H) * 0.12);

    // 무리 면: 무리 점들의 볼록 껍질을 굵은 둥근 선으로 부풀림
    const hp = ctx.clamp(fs * 1.25, 12, 22);
    const groups = new Map();
    pts.forEach((p) => { if (p.group) { if (!groups.has(p.group)) groups.set(p.group, []); groups.get(p.group).push(p); } });
    const hull = (arr) => {
      const a = arr.map((p) => [p.px, p.py]).sort((u, v) => u[0] - v[0] || u[1] - v[1]);
      if (a.length < 3) return a;
      const cr = (o, u, v) => (u[0] - o[0]) * (v[1] - o[1]) - (u[1] - o[1]) * (v[0] - o[0]);
      const lo = [], up = [];
      a.forEach((p) => { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop(); lo.push(p); });
      a.slice().reverse().forEach((p) => { while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], p) <= 0) up.pop(); up.push(p); });
      return lo.slice(0, -1).concat(up.slice(0, -1));
    };
    const blobs = [], gInfo = [];
    groups.forEach((arr, name) => {
      const hpts = hull(arr);
      if (!hpts.length) return;
      // 껍질을 hp만큼 둥글게 부풀린 면(점마다 반지름 hp 원 위 32점의 볼록 껍질) 하나를 1px 테 + 옅은 톤(viz-cap)으로
      const ring = [];
      hpts.forEach((q) => { for (let k = 0; k < 32; k++) { const t = (k / 32) * Math.PI * 2; ring.push({ px: q[0] + hp * Math.cos(t), py: q[1] + hp * Math.sin(t) }); } });
      const opts = hull(ring);
      const dd = 'M' + opts.map((q) => q[0].toFixed(1) + ' ' + q[1].toFixed(1)).join('L') + 'Z';
      const b = ctx.el('path', { class: 'viz-cap', d: dd });
      b.style.strokeLinejoin = 'round';
      blobs.push(b);
      const bx = hpts.map((p) => p[0]), by = hpts.map((p) => p[1]);
      gInfo.push({ name, l: Math.min(...bx) - hp, r: Math.max(...bx) + hp, t: Math.min(...by) - hp, b: Math.max(...by) + hp, cx: (Math.min(...bx) + Math.max(...bx)) / 2, mx: arr.reduce((a, p) => a + p.px, 0) / arr.length, my: arr.reduce((a, p) => a + p.py, 0) / arr.length });
    });

    // 거리 원: 반지름 = 가장 가까운 이웃까지 거리. 칠하지 않고 가는 점선 테만(안에 다른 낱말이 없음을 보임)
    const ring = ctx.el('circle', { class: 'viz-pipe is-dash r3', cx, cy, r: rPx });
    ring.style.fill = 'none'; ring.style.strokeWidth = '1.2px';
    // 강조 표식: 물은 낱말 자리의 캡슐. 거리 원 안 빈자리에 들어가는 만큼만(높이 ≈ 숫자 글자 높이의 2배)
    const capH = ctx.clamp(rPx * 0.58, 34, 76);
    const capW = Math.min(2 * Math.sqrt(Math.max(0, rPx * rPx - (capH / 2 + 4) * (capH / 2 + 4))) - 8, capH * 4.2);
    const cap = { x: cx - capW / 2, y: cy - capH / 2, w: capW, h: capH };
    const capD = `M${cap.x + capH / 2} ${cap.y}h${capW - capH}a${capH / 2} ${capH / 2} 0 0 1 0 ${capH}h${-(capW - capH)}a${capH / 2} ${capH / 2} 0 0 1 0 ${-capH}Z`;
    const face = ctx.focusFill(ctx.svg, { d: capD }, { dir: 'x' });
    // 가장 가까운 이웃에서 캡슐로 들어오는 선(강조로 들어오는 것만 그라디언트)
    const ang0 = Math.atan2(nn.py - cy, nn.px - cx);
    const ex = cx + Math.cos(ang0) * (capW / 2 - capH * 0.2), ey = cy + Math.sin(ang0) * (capH / 2);
    const link = ctx.el('path', { class: 'viz-pipe', d: `M${nn.px.toFixed(1)} ${nn.py.toFixed(1)}L${ex.toFixed(1)} ${ey.toFixed(1)}` });
    link.style.strokeWidth = '2.4px';
    link.style.stroke = ctx.focusStroke({ x1: nn.px, y1: nn.py, x2: ex, y2: ey });

    // 자리 다툼: 놓인 글자 상자, 점, 원과 겹치지 않는 자리만
    const taken = [];
    const hitCircle = (b) => {
      const nx = ctx.clamp(cx, b.x, b.x + b.w), ny = ctx.clamp(cy, b.y, b.y + b.h);
      return Math.hypot(nx - cx, ny - cy) < rPx + 2;
    };
    const hit = (b, t) => !(b.x + b.w <= t.x || t.x + t.w <= b.x || b.y + b.h <= t.y || t.y + t.h <= b.y);
    const free = (b, own, loose) => {
      if (b.x < 0 || b.y < 0 || b.x + b.w > W || b.y + b.h > H) return false;
      if (hitCircle(b)) return false;
      const m = t0 => (t0.plain ? 0 : fs * 0.3);
      return !taken.some((t) => t !== own && !(loose && t.plain) && hit({ x: b.x - m(t), y: b.y, w: b.w + m(t) * 2, h: b.h }, t));
    };
    // 이웃·물은 낱말 이름이 덮은 보통 점은 그리지 않음
    const hidden = new Set();
    const cover = (b) => pts.forEach((p) => { const db = dotBox.get(p); if (db && db.plain && hit(b, db)) { hidden.add(p); db.gone = true; } });
    const dotR = ctx.clamp(fs * 0.3, 3.5, 6);
    const dotBox = new Map();
    pts.forEach((p) => {
      const rr = p.rank ? dotR * 1.5 : dotR;
      const b = { x: p.px - rr, y: p.py - rr, w: rr * 2, h: rr * 2, plain: !p.rank };
      dotBox.set(p, b);
      taken.push(b);
    });

    // 캡슐 안: 거리 숫자. 이름 = 물은 낱말, 딸린 글 = 이웃까지 거리. 안 들어가면 딸린 글 → 이름 순으로 덜어 냄
    const sub = d.distLabel === '' ? undefined : d.distLabel || `${nn.label}까지 거리`;
    const nbox = { x: cap.x + capH * 0.22, y: cap.y, w: capW - capH * 0.44, h: capH };
    // 숫자가 주인공: 보통 크기 하한으로 먼저(안 들어가면 딸린 글 → 이름을 덜어 냄), 그래도 안 되면 숫자만 작은 하한으로
    let num = ctx.numberIn(ctx.svg, { box: nbox, value: R, digits: 2, on: face, out: 'none', label: Q.label, sub, align: 'split', kind: 'diagram' });
    if (!num.g) { num = ctx.numberIn(ctx.svg, { box: nbox, value: R, digits: 2, on: face, out: 'none', align: 'split', kind: 'diagram', min: ctx.fs(20) }); num.dropped = ['label', 'sub']; }
    const qShown = num.g && num.dropped.indexOf('label') < 0;
    const late = [];
    if (!num.g) late.push(ctx.text(ctx.svg, ctx.fmt(R, { unit: false, digits: 2 }), { x: cx, y: cy, size: ctx.fs(18), cls: 'viz-in-name ' + ctx.onClass(face, cx, cy), anchor: 'middle', maxW: capW * 0.8, keep: false }));
    // 캡슐에 이름이 빠졌으면 물은 낱말을 거리 원 바깥 위·아래·옆
    if (!qShown) {
      const w = ctx.measure(Q.label, { size: fsN, cls: 'viz-label' }) + 4, h = fsN * 1.3;
      const cand = [{ x: cx - w / 2, y: cy - rPx - h - 3 }, { x: cx - w / 2, y: cy + rPx + 3 }, { x: cx + rPx * 0.72, y: cy - rPx * 0.72 - h }, { x: cx + rPx * 0.72, y: cy + rPx * 0.72 }, { x: cx - rPx * 0.72 - w, y: cy - rPx * 0.72 - h }];
      for (const c of cand) {
        const bb = { x: c.x, y: c.y, w, h };
        if (free(bb, null, true)) { taken.push(bb); cover(bb); late.push(ctx.text(ctx.svg, Q.label, { x: bb.x + w / 2, y: bb.y + h / 2, size: fsN, cls: 'viz-label is-focus', anchor: 'middle', keep: false })); break; }
      }
    }

    // 낱말 이름: 점 오른쪽 → 왼쪽 → 위 → 아래. 이웃은 원에서 바깥쪽부터
    const labels = [];
    const placeLabel = (p, size, cls) => {
      const w = ctx.measure(p.label, { size, cls }) + 2, h = size * 1.2, g = dotR + 3;
      let cand = [
        { x: p.px + g, y: p.py - h / 2 }, { x: p.px - g - w, y: p.py - h / 2 },
        { x: p.px - w / 2, y: p.py - g - h }, { x: p.px - w / 2, y: p.py + g },
        { x: p.px + g * 0.7, y: p.py - g * 0.7 - h }, { x: p.px - g * 0.7 - w, y: p.py - g * 0.7 - h },
        { x: p.px + g * 0.7, y: p.py + g * 0.7 }, { x: p.px - g * 0.7 - w, y: p.py + g * 0.7 }
      ];
      if (p.rank) {
        const ang = Math.atan2(p.py - cy, p.px - cx), ux = Math.cos(ang), uy = Math.sin(ang);
        cand = cand.slice().sort((a, b) => ((b.x + w / 2 - p.px) * ux + (b.y + h / 2 - p.py) * uy) - ((a.x + w / 2 - p.px) * ux + (a.y + h / 2 - p.py) * uy));
      }
      for (const c of cand) {
        const b = { x: c.x, y: c.y, w, h };
        if (free(b, dotBox.get(p), !!p.rank)) {
          taken.push(b);
          if (p.rank) cover(b);
          labels.push(ctx.text(ctx.svg, p.label, { x: b.x + 1, y: b.y + h / 2, size, cls, keep: false }));
          return true;
        }
      }
      return false;
    };
    order.slice(0, K).forEach((i) => placeLabel(pts[i], pts[i].rank === 1 ? fsN : fs, 'viz-label is-focus'));
    // 무리 이름: 무리 면 위 → 아래 → 왼쪽 → 오른쪽
    const gLabs = [];
    gInfo.forEach((g) => {
      const w = ctx.measure(g.name, { size: fsG, cls: 'viz-tick' }) * 1.12 + 4, h = fsG * 1.2;
      const cand = [{ x: g.mx - w / 2, y: g.my - h / 2 }, { x: g.mx - w / 2, y: g.my - h * 1.5 }, { x: g.mx - w / 2, y: g.my + h * 0.5 }, { x: g.mx - w * 1.1, y: g.my - h / 2 }, { x: g.mx + w * 0.1, y: g.my - h / 2 },
        { x: g.cx - w / 2, y: g.t - h - 2 }, { x: g.cx - w / 2, y: g.b + 2 }, { x: g.l - w - 4, y: (g.t + g.b) / 2 - h / 2 }, { x: g.r + 4, y: (g.t + g.b) / 2 - h / 2 },
        { x: g.cx - w / 2, y: g.t + 2 }, { x: g.cx - w / 2, y: g.b - h - 2 }];
      for (const c of cand) {
        const b = { x: c.x, y: c.y, w, h };
        if (free(b)) {
          taken.push(b);
          const t = ctx.text(ctx.svg, g.name, { x: b.x + w / 2, y: b.y + h / 2, size: fsG, cls: 'viz-tick', anchor: 'middle', keep: false });
          t.style.fontWeight = '700'; t.style.letterSpacing = '0.08em'; t.style.fillOpacity = '0.72';
          gLabs.push(t);
          break;
        }
      }
    });
    // 보통 낱말 이름: 좁은 판에서는 솎음(무리마다 물은 낱말에 가까운 것부터, 판 넓이에 맞춘 개수까지, 둘레 여백을 넓혀서)
    const roomy = W * H >= 300000;
    const cap0 = roomy ? Infinity : Math.max(4, Math.floor((W * H) / 13000));
    let nPlain = 0;
    const spare = roomy ? 0 : fs * 0.55;
    order.slice(K).forEach((i) => {
      if (hidden.has(pts[i]) || nPlain >= cap0) return;
      const p = pts[i];
      if (spare) {
        const w = ctx.measure(p.label, { size: fs, cls: 'viz-label' }) + 2;
        const near = taken.some((t) => t !== dotBox.get(p) && !t.plain && hit({ x: p.px - w - spare - dotR, y: p.py - fs - spare, w: w * 2 + spare * 2 + dotR * 2, h: fs * 2 + spare * 2 }, t) && !(t.x <= p.px && p.px <= t.x + t.w && t.y <= p.py && p.py <= t.y + t.h));
        if (near) return;
      }
      if (placeLabel(p, fs, 'viz-label')) nPlain++;
    });

    // 점: 이웃 3개는 진하게, 가장 가까운 이웃은 원 테두리 위 고리
    const dots = [], keyDots = [];
    pts.forEach((p) => {
      if (p.rank === 1) {
        const c = ctx.el('circle', { class: 'viz-line is-focus', cx: p.px, cy: p.py, r: dotR * 1.45 });
        c.style.fill = 'var(--bg)'; c.style.strokeWidth = '3px';
        keyDots.push(c);
      } else if (p.rank) {
        const g = ctx.el('g');
        ctx.el('circle', { class: 'viz-node', cx: p.px, cy: p.py, r: dotR * 1.3 }, g);
        ctx.el('circle', { class: 'viz-core', cx: p.px, cy: p.py, r: dotR * 0.6 }, g);
        keyDots.push(g);
      } else if (!hidden.has(p)) {
        const c = ctx.el('circle', { class: 'viz-core', cx: p.px, cy: p.py, r: dotR * 0.72 });
        c.style.fillOpacity = '0.42';
        dots.push(c);
      }
    });

    // 등장: 강조 원 → 숫자 → 무리 면·점 → 이름
    const t0 = ctx.enter(face, { kind: 'grow', axis: 'x', origin: 'center', delay: 100, duration: 560 });
    ctx.enter([ring, link], { kind: 'fade', delay: t0 - 200, duration: 420 });
    ctx.enter(num.g, { kind: 'fade', delay: t0 - 180, dy: 8, duration: 420 });
    const t1 = ctx.enter(blobs, { kind: 'fade', delay: Math.max(0, t0 - 400), stagger: 90, duration: 420 });
    const t2 = ctx.enter([dots.length ? dots : [], keyDots].flat(), { kind: 'fade', delay: t1 - 300, stagger: Math.min(8, 300 / Math.max(1, dots.length)), duration: 300 });
    ctx.enter([...gLabs, ...labels, ...late], { kind: 'fade', delay: Math.max(t1, t2) - 250, duration: 380 });
  }
});
