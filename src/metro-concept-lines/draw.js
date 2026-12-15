/* 개념 노선도: 과정·개념 노선마다 제 높이의 가로 줄을 달리다 45도로만 꺾여 가장 많이 모이는 환승역 하나로 모이고 다시 갈라짐.
   노선은 색 대신 굵기(값, 예: 수업 시간)와 무늬(실선·겹줄·끊은 줄·점줄)로 가르는 남색 선. 역은 흰 고리 + 남색 심.
   환승역 하나만 원(강조 면, 판 넓이 10% 안팎)으로 세워 노선이 닿는 자리에 이음 점, 그 안에 모이는 노선 수. 지금 역은 겹 원. 킷 v1.4 */
VIZ.define({
  schema: { rows: { min: 1, max: 5, row: { label: 'text', stations: 'list', value: 'num?' } } },
  fields: { current: 'text?', countUnit: 'text?' },
  draw(ctx, d) {
    const { W, H } = ctx;
    const fs = ctx.fs(16);
    const unit = d.unit || '';

    // 노선: 역 이름 글만, 노선 안 중복 역은 첫 번만
    const lines = d.rows.map((r) => {
      const seen = new Set();
      const st = (Array.isArray(r.stations) ? r.stations : []).filter((s) => (typeof s === 'string' || Number.isFinite(s)) && String(s).trim() !== '').map(String)
        .filter((s) => (seen.has(s) ? false : (seen.add(s), true))).slice(0, 8);
      const v = Number.isFinite(r.value) && Math.abs(r.value) < 1e7 ? Math.max(0, r.value) : null;
      return { label: r.label, st, v };
    }).filter((l) => l.st.length >= 1);
    if (!lines.length) return ctx.empty('역이 있는 노선이 없음');

    // 환승역: focus로 고른 역, 없으면 가장 많은 노선이 지나는 역
    const count = new Map(), firstAt = new Map();
    lines.forEach((l, j) => l.st.forEach((s, i) => { count.set(s, (count.get(s) || 0) + 1); if (!firstAt.has(s)) firstAt.set(s, j * 100 + i); }));
    let hub = null;
    if (d.focus !== undefined && count.has(String(d.focus))) hub = String(d.focus);
    if (hub === null) [...count.keys()].forEach((s) => { if (hub === null || count.get(s) > count.get(hub)) hub = s; });
    const nHub = count.get(hub);
    const cur = d.current !== undefined && d.current !== null ? String(d.current) : null;

    // 판: 왼쪽 노선 이름 칸, 가운데 환승 원
    const k = lines.length;
    const vmax = Math.max(1e-9, ...lines.map((l) => l.v || 0));
    const hasV = lines.some((l) => l.v !== null);
    const nameSize = fs, subSize = ctx.fs(fs * 0.9);
    const labW = ctx.clamp(Math.max(...lines.map((l) => Math.max(ctx.measure(l.label, { size: nameSize, cls: 'viz-label is-focus' }), hasV && l.v !== null ? ctx.measure(ctx.fmt(l.v, { digits: 1, unit: false }) + unit, { size: subSize, cls: 'viz-value' }) : 0))) + fs * 1.2, fs * 5, W * (ctx.narrow ? 0.24 : 0.18));
    const x0 = labW;
    const lh = fs * 1.2;
    const padY = ctx.clamp(H * 0.12, fs * 1.6, lh * 2 + fs * 0.6);
    const ys = k === 1 ? [H / 2] : lines.map((_, j) => padY + (H - padY * 2) * j / (k - 1));
    const cy = k === 1 ? H / 2 : (ys[0] + ys[k - 1]) / 2;
    lines.forEach((l, j) => { l.y = ys[j]; l.dy = l.y - cy; l.hi = l.st.indexOf(hub); l.up = l.dy < 0 || (l.dy === 0 && j === 0); });
    const before = Math.max(0, ...lines.map((l) => (l.hi < 0 ? 0 : l.hi)));
    const after = Math.max(0, ...lines.map((l) => (l.hi < 0 ? 0 : l.st.length - 1 - l.hi)));
    const r = ctx.clamp(Math.min(H * (ctx.narrow ? 0.28 : 0.25), (W - x0) * 0.18, Math.sqrt((W * H * 0.11) / Math.PI)), fs * 3.4, fs * 8.5);
    const avail = W - x0;
    let hubX = x0 + avail * (before + 0.6) / (before + after + 1.2);
    hubX = ctx.clamp(hubX, x0 + r + fs, W - r - fs);
    // 높은 판에서 바깥 노선의 45도 구간이 왼쪽·오른쪽 역 자리를 먹지 않게 노선 높이를 가운데로 모음
    {
      const minSp = fs * 3.2;
      const allowL = hubX - fs * 2 - Math.max(0, before - 1) * minSp - (x0 + fs * 1.8);
      const allowR = (W - fs * 0.5) - Math.max(0, after - 1) * minSp - fs * 2 - hubX;
      const lim = Math.max(fs * 2, (k - 1) / 2 * nameSize * 1.4, Math.min(allowL, allowR));
      const dmax = Math.max(0, ...lines.map((l) => Math.abs(l.dy)));
      if (dmax > lim) lines.forEach((l) => { l.dy *= lim / dmax; l.y = cy + l.dy; });
    }

    // 굵기: 값 비례, 무늬: 차례대로
    const wMin = Math.max(3, fs * 0.22), wMax = Math.max(wMin + 4, fs * 0.7);
    lines.forEach((l, j) => { l.w = l.v === null ? (wMin + wMax) / 2 : wMin + (wMax - wMin) * Math.sqrt(l.v / vmax); l.pat = j % 4; });

    // 역 자리
    const gapS = fs * 2;
    const spMax = fs * 9;
    lines.forEach((l) => {
      const ady = Math.abs(l.dy);
      if (l.hi < 0) {
        const n = l.st.length, sp = Math.min(spMax, (W - x0 - fs * 2.8) / Math.max(1, n - 1));
        l.xs = l.st.map((_, i) => x0 + fs * 1.8 + i * sp);
        return;
      }
      const inR = Math.sqrt(Math.max(0, r * r - l.dy * l.dy));
      const eL = hubX - Math.max(ady, inR) - gapS, eR = hubX + Math.max(ady, inR) + gapS;
      const b = l.hi, a = l.st.length - 1 - l.hi;
      const spL = b > 1 ? Math.min(spMax, (eL - x0 - fs * 1.8) / (b - 1)) : spMax;
      const spR = a > 1 ? Math.min(spMax, (W - fs * 0.5 - eR) / (a - 1)) : spMax;
      l.xs = l.st.map((_, i) => (i < b ? eL - (b - 1 - i) * spL : i > b ? eR + (i - b - 1) * spR : hubX));
    });

    // 노선 경로: 가로 → 45도 → 환승역 → 45도 → 가로
    const pathOf = (l) => {
      if (l.hi < 0) return `M${l.xs[0]} ${l.y}H${l.xs[l.xs.length - 1]}`;
      const ady = Math.abs(l.dy);
      const pts = [];
      if (l.hi > 0) { pts.push([l.xs[0], l.y]); pts.push([hubX - ady, l.y]); }
      pts.push([hubX, cy]);
      if (l.hi < l.st.length - 1) { pts.push([hubX + ady, l.y]); pts.push([l.xs[l.xs.length - 1], l.y]); }
      if (pts.length === 1) pts.push([hubX, cy]);
      return 'M' + pts.map((p) => p[0] + ' ' + p[1]).join('L');
    };
    const sw = (node, w) => { node.style.strokeWidth = w + 'px'; return node; };
    const tracks = [];
    lines.forEach((l) => {
      const dd = pathOf(l);
      const p = sw(ctx.el('path', { class: 'viz-pipe r1', d: dd, 'stroke-linejoin': 'round' }), l.w);
      p.setAttribute('stroke-linecap', 'butt');
      if (l.pat === 2) p.setAttribute('stroke-dasharray', `${l.w * 2.4} ${l.w * 1.1}`);
      if (l.pat === 3) { p.setAttribute('stroke-dasharray', `0.1 ${l.w * 1.7}`); p.setAttribute('stroke-linecap', 'round'); sw(p, l.w * 1.25); }
      tracks.push(p);
      if (l.pat === 1) {   // 겹줄: 가운데를 바탕색으로 비움
        const inner = sw(ctx.el('path', { class: 'viz-pipe', d: dd, 'stroke-linejoin': 'round' }), Math.max(1.5, l.w * 0.42));
        inner.style.stroke = 'var(--bg)';
        tracks.push(inner);
      }
    });

    // 환승 원(강조 면)
    const circ = `M${hubX - r} ${cy}A${r} ${r} 0 1 0 ${hubX + r} ${cy}A${r} ${r} 0 1 0 ${hubX - r} ${cy}Z`;
    const mask = ctx.el('path', { d: circ });   // 원 뒤 노선을 가림(빛 면이 비치는 테마)
    mask.style.fill = 'var(--bg)';
    const face = ctx.focusFill(ctx.svg, { d: circ }, { dir: 'y' });
    // 이음 점: 노선이 원 테에 닿는 곳(원 안쪽)
    const joints = [];
    lines.forEach((l) => {
      if (l.hi < 0) return;
      const ady = Math.abs(l.dy), sgn = Math.sign(l.dy) || 0, k2 = Math.SQRT1_2;
      const pts = [];
      if (ady > 0.5) {
        if (l.hi > 0) pts.push([hubX - (r - 7) * k2, cy + sgn * (r - 7) * k2]);
        if (l.hi < l.st.length - 1) pts.push([hubX + (r - 7) * k2, cy + sgn * (r - 7) * k2]);
      } else {
        if (l.hi > 0) pts.push([hubX - r + 7, cy]);
        if (l.hi < l.st.length - 1) pts.push([hubX + r - 7, cy]);
      }
      pts.forEach(([x, y]) => joints.push(ctx.el('circle', { class: 'viz-on-dot', cx: x, cy: y, r: Math.max(2.5, l.w * 0.32) })));
    });

    // 역 점, 지금 역 겹 원
    const taken = [];
    const inCircle = (q) => {   // 사각형과 환승 원이 겹치는지
      const nx = ctx.clamp(hubX, q.x, q.x + q.w), ny = ctx.clamp(cy, q.y, q.y + q.h);
      return (nx - hubX) ** 2 + (ny - cy) ** 2 < (r + 3) ** 2;
    };
    const hit = (q) => q.x < 0 || q.x + q.w > W || q.y < 0 || q.y + q.h > H || inCircle(q) || taken.some((p) => q.x < p.x + p.w && p.x < q.x + q.w && q.y < p.y + p.h && p.y < q.y + q.h);
    // 45도 구간도 글자가 못 덮게 자리를 잡아 둠(원 밖 부분만)
    lines.forEach((l) => {
      if (l.hi < 0) return;
      const ady = Math.abs(l.dy), hw = l.w / 2 + 2;
      for (let t = 0; t <= ady; t += fs * 0.6) {
        const yy = l.y - Math.sign(l.dy) * t;
        [hubX - ady + t, hubX + ady - t].forEach((xx) => {
          if ((xx - hubX) ** 2 + (yy - cy) ** 2 > r * r) taken.push({ x: xx - hw, y: yy - hw, w: hw * 2, h: hw * 2 });
        });
      }
    });
    const dots = [];
    const curAt = [];
    lines.forEach((l) => {
      l.st.forEach((s, i) => {
        if (s === hub && l.hi === i) return;
        const rr = Math.max(4.5, l.w * 0.62 + 2);
        const isC = cur !== null && s === cur;
        const c = sw(ctx.el('circle', { class: 'viz-node', cx: l.xs[i], cy: l.y, r: rr }), Math.max(2, fs * 0.14));
        c.style.stroke = 'var(--ink-ramp-1)';
        dots.push(c);
        dots.push(ctx.el('circle', { class: 'viz-core', cx: l.xs[i], cy: l.y, r: rr * 0.42 }));
        if (isC) {
          const ring = sw(ctx.el('circle', { class: 'viz-pipe r1', cx: l.xs[i], cy: l.y, r: rr + fs * 0.55 }), Math.max(1.5, fs * 0.1));
          dots.push(ring);
          curAt.push([l, i]);
        }
        taken.push({ x: l.xs[i] - rr - 2, y: l.y - rr - 2, w: rr * 2 + 4, h: rr * 2 + 4 });
      });
    });

    // 숫자: 원 안 가운데 사각형
    const box = { x: hubX - r * 0.76, y: cy - r * 0.62, w: r * 1.52, h: r * 1.24 };
    const base = { box, value: nHub, digits: 0, unit: d.countUnit || '개 노선', on: face, out: 'none', align: 'center', kind: 'diagram' };
    let res = ctx.numberIn(ctx.svg, { ...base, label: hub, labelLines: 2, labelMaxW: r * 1.45, min: ctx.fs(28), shrink: false });
    if (!res.g) res = ctx.numberIn(ctx.svg, { ...base, unit: '', label: hub, min: ctx.fs(22), shrink: false });
    const labeled = !!res.g;
    if (!res.g) res = ctx.numberIn(ctx.svg, base);
    if (!res.g) res = ctx.numberIn(ctx.svg, { ...base, unit: '', min: ctx.fs(22) });
    let hubName = null;
    if (res.g && res.block) {   // 덩어리를 원 가운데로
      const dx = hubX - (res.block.x + res.block.w / 2), dy = cy - (res.block.y + res.block.h / 2);
      res.g.setAttribute('transform', `translate(${dx} ${dy})`);
    }
    if (!labeled) {   // 원에 이름이 안 들어가면 원 아래
      const hs = ctx.fs(fs * 1.05), w = ctx.measure(hub, { size: hs, cls: 'viz-label is-focus' });
      const q = { x: hubX - w / 2, y: cy + r + fs * 0.3, w, h: hs * 1.2 };
      if (!hit(q)) { hubName = ctx.text(ctx.svg, hub, { x: hubX, y: q.y + hs * 0.6, size: hs, cls: 'viz-label is-focus', anchor: 'middle' }); taken.push(q); }
    }

    // 노선 이름(왼쪽 칸): 이름 + 값
    const names = [];
    lines.forEach((l) => {
      const sub = hasV && l.v !== null ? ctx.fmt(l.v, { digits: 1, unit: false }) + unit : '';
      const pitchY = k > 1 ? Math.abs(lines[1].y - lines[0].y) : H;
      const two = !!sub && pitchY >= nameSize * 1.15 + subSize * 1.3;
      const yN = two ? l.y - subSize * 0.55 : l.y;
      names.push(ctx.text(ctx.svg, l.label, { x: x0 - fs * 0.9, y: yN, size: nameSize, cls: 'viz-label is-focus', anchor: 'end', maxW: x0 - fs * 0.9, keep: false }));
      if (two) names.push(ctx.text(ctx.svg, sub, { x: x0 - fs * 0.9, y: yN + nameSize * 1.15, size: subSize, cls: 'viz-value', anchor: 'end', maxW: x0 - fs * 0.9, keep: false }));
      taken.push({ x: 0, y: yN - nameSize * 0.7, w: x0 - fs * 0.6, h: two ? nameSize * 1.15 + subSize * 1.2 : nameSize * 1.4 });
    });

    // 역 이름: 위 노선은 위로, 아래 노선은 아래로. 지금 역 먼저, 안 들어가거나 겹치면 뺌
    const order = [];
    curAt.forEach(([l, i]) => order.push([l, i, true]));
    lines.forEach((l) => l.st.forEach((s, i) => { if (!(s === hub && l.hi === i) && !(cur !== null && s === cur)) order.push([l, i, false]); }));
    order.forEach(([l, i, isC]) => {
      const s = l.st[i];
      const prev = i > 0 ? Math.abs(l.xs[i] - l.xs[i - 1]) : Infinity, next = i < l.xs.length - 1 ? Math.abs(l.xs[i + 1] - l.xs[i]) : Infinity;
      const mw = isC ? fs * 8 : Math.max(fs * 3, Math.min(prev, next, fs * 10) - fs * 0.5);
      const cls = isC ? 'viz-label is-focus' : 'viz-label', size = isC ? ctx.fs(fs * 1.02) : fs;
      const txt = isC ? `지금 · ${s}` : s;
      const ln = ctx.wrap(txt, mw, { size, cls }, 2);
      if (!ln.length || ln.some((x) => /…$/.test(x))) return;
      const w = Math.max(...ln.map((x) => ctx.measure(x, { size, cls })));
      const hh = lh * ln.length;
      const off = Math.max(4.5, l.w * 0.62 + 2) + (isC ? fs * 0.55 : 0) + fs * 0.35;
      const tryAt = l.up ? [-1, 1] : [1, -1];
      // 자리 후보: 위·아래 × 역 가운데, 환승역 반대쪽으로 민 자리
      const away = l.hi >= 0 && i < l.hi ? -1 : 1, rr0 = Math.max(4.5, l.w * 0.62 + 2);
      const xsTry = [l.xs[i], l.xs[i] + away * (w / 2 - rr0)];
      let done = false;
      for (const sgn of tryAt) {
        for (const xc of xsTry) {
          if (done) break;
          const yTop = sgn < 0 ? l.y - off - hh : l.y + off;
          const cx = ctx.clamp(xc, w / 2, W - w / 2);
          const q = { x: cx - w / 2 - 2, y: yTop, w: w + 4, h: hh };
          if (hit(q)) continue;
          taken.push(q);
          names.push(ctx.text(ctx.svg, ln.join(' '), { x: cx, y: yTop + hh / 2, size, cls, anchor: 'middle', maxW: w + 1, lines: 2, lineHeight: 1.2 }));
          done = true;
        }
      }
    });

    // 등장: 원 → 숫자 → 노선 → 역
    const t1 = ctx.enter([mask, face], { kind: 'fade', delay: 60, duration: 420 });
    ctx.enter(res && res.g, { kind: 'fade', delay: t1 - 140, duration: 340, dy: 8 });
    ctx.enter(tracks, { kind: 'fade', delay: 120, duration: 420 });
    ctx.enter([...dots, ...names, ...joints, hubName], { kind: 'fade', delay: 260, duration: 380 });
  }
});
