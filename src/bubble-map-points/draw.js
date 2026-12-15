/* 지점별 관측량(비례 기호 지도): 가상 섬의 해안선을 부드러운 닫힌 곡선(흰 면 + 옅은 얕은 물 띠)으로 그리고,
   관측소마다 원을 얹는다(원 면적 = 기록 수). 비강조 원은 옅은 남색 톤 + 1px 테 + 가운데 점, 이름과 값은 원 옆 작은 글.
   기록이 가장 많은 지점 하나만 강조 면 원으로 칠하고 그 안에 이름과 숫자. 왼쪽 아래 바다에 원 크기 범례와 거리 막대. 킷 v1.4 */
VIZ.define({
  schema: { rows: { min: 1, max: 15, row: { label: 'text', lon: 'num', lat: 'num', value: 'num+' } } },
  draw(ctx, d) {
    const { W, H, svg } = ctx;
    if (W < 200 || H < 140) return ctx.empty('그릴 자리가 너무 좁음');
    const rows = d.rows.filter((r) => isFinite(r.lon) && isFinite(r.lat) && r.value > 0);
    if (!rows.length) return ctx.empty('좌표나 값이 없음');
    const unit = String(d.unit || '').length <= 4 ? String(d.unit || '') : '';
    const fs = ctx.fs(15), ts = ctx.fs(14);
    // 가상 섬의 해안 좌표(경도·위도 × 100, 기준 126°E 34°N)
    const coast = [[0,22],[6,29],[14,30],[16,36],[23,34],[30,46],[38,43],[40,36],[48,44],[55,50],[64,47],[68,41],[76,43],[85,48],[94,44],[89,36],[97,32],[99,25],[93,20],[96,12],[90,7],[83,14],[77,11],[73,19],[65,8],[56,10],[53,17],[47,12],[43,15],[36,6],[28,11],[26,19],[19,12],[12,16],[15,21],[8,19]];
    const pts = rows.map((r) => [(r.lon - 126) * 100, (r.lat - 34) * 100]);
    const all = coast.concat(pts);
    const xs = all.map((p) => p[0]), ys = all.map((p) => p[1]);
    const left = Math.min(...xs), right = Math.max(...xs), south = Math.min(...ys), north = Math.max(...ys);
    const ratio = Math.cos(34 * Math.PI / 180);
    const m = ctx.clamp(Math.min(W, H) * 0.04, 6, 22);
    const sc = Math.min((W - m * 2) / ((right - left) * ratio), (H - m * 2) / (north - south));
    const X = (v) => W / 2 + (v - (left + right) / 2) * sc * ratio;
    const Y = (v) => H / 2 - (v - (south + north) / 2) * sc;
    // 닫힌 Catmull-Rom → 3차 베지어(해안을 부드럽게)
    const P = coast.map(([a, b]) => [X(a), Y(b)]), n = P.length;
    let shore = `M${P[0][0]},${P[0][1]}`;
    for (let i = 0; i < n; i++) {
      const p0 = P[(i - 1 + n) % n], p1 = P[i], p2 = P[(i + 1) % n], p3 = P[(i + 2) % n];
      shore += ` C${p1[0] + (p2[0] - p0[0]) / 6},${p1[1] + (p2[1] - p0[1]) / 6} ${p2[0] - (p3[0] - p1[0]) / 6},${p2[1] - (p3[1] - p1[1]) / 6} ${p2[0]},${p2[1]}`;
    }
    shore += 'Z';
    const land = ctx.el('g');
    const shallow = ctx.el('path', { d: shore }, land);
    shallow.style.fill = 'none'; shallow.style.stroke = 'var(--ink-ramp-5)'; shallow.style.strokeOpacity = '.22';
    shallow.style.strokeWidth = `${ctx.clamp(Math.min(W, H) * 0.03, 6, 18)}px`; shallow.style.strokeLinejoin = 'round';
    ctx.el('path', { d: shore, class: 'viz-box' }, land);

    // 원 크기: 가장 큰 값이 판 높이의 약 17%
    const vmax = Math.max(...rows.map((r) => r.value));
    const rmax = Math.min(H * 0.17, W * 0.095);
    const R = (v) => Math.max(2.5, rmax * Math.sqrt(v / vmax));
    let fi = ctx.focus(rows, d.focus, { fallback: 'max' });
    if (fi < 0) fi = 0;
    const S = rows.map((r, i) => ({ r, i, cx: X(pts[i][0]), cy: Y(pts[i][1]), rr: R(r.value) }));
    const rmaxRest = Math.max(1, ...rows.filter((_, i) => i !== fi).map((r) => r.value));
    const marks = [];
    S.slice().sort((a, b) => b.rr - a.rr).forEach((s) => {
      if (s.i === fi) return;
      const g = ctx.el('g'), t = s.r.value / rmaxRest;
      const c = ctx.el('circle', { cx: s.cx, cy: s.cy, r: s.rr }, g);
      c.style.fill = 'var(--ink-ramp-4)'; c.style.fillOpacity = String(0.12 + 0.16 * t);
      c.style.stroke = 'var(--ink-ramp-2)'; c.style.strokeOpacity = '.55'; c.style.strokeWidth = '1px';
      ctx.el('circle', { class: 'viz-core', cx: s.cx, cy: s.cy, r: 1.9 }, g);
      ctx.el('title', null, g).textContent = `${s.r.label} ${ctx.fmt(s.r.value, { digits: 0, unit })}`;
      marks.push(g);
    });

    // 강조 원: 숫자가 들어갈 만큼은 키움(면적 비례는 유지하되 최소 크기만 지킴)
    const F = S[fi];
    const fr = Math.max(F.rr, fs * 3);
    const face = ctx.focusFill(svg, { x: F.cx - fr, y: F.cy - fr, w: fr * 2, h: fr * 2, r: fr }, { dir: 'y' });
    const inner = { x: F.cx - fr * 0.74, y: F.cy - fr * 0.62, w: fr * 1.48, h: fr * 1.24 };
    let num = null;
    for (const t of [{ label: F.r.label }, {}, { unit: '' }]) {
      num = ctx.numberIn(svg, { box: inner, value: F.r.value, unit, digits: 0, on: face, out: 'none', align: 'center', min: ctx.fs(22), ...t, shrink: false });
      if (num.g) break;
    }

    // 범례: 왼쪽 아래 바다. 원 크기 2개(겹친 원) + 거리 막대
    const legend = ctx.el('g');
    const nice = (v) => { const e = 10 ** Math.floor(Math.log10(v)); return [1, 2, 5, 10].map((k) => k * e).filter((k) => k <= v).pop() || e; };
    const big = nice(vmax * 0.3), small = nice(big * 0.3);
    const lr1 = R(big), lr2 = R(small);
    const lx = m + lr1, lyB = H - m - ts * 1.6;
    const blocked = (x0, y0, x1, y1) => S.some((s) => s.cx + s.rr > x0 && s.cx - s.rr < x1 && s.cy + s.rr > y0 && s.cy - s.rr < y1);
    let legendOk = !blocked(m, lyB - lr1 * 2 - ts * 2.8, m + lr1 * 2 + ts * 5, H);
    if (legendOk) {
      ctx.text(legend, '원 면적 = 기록 수', { x: m, y: lyB - lr1 * 2 - ts * 2, size: ts, cls: 'viz-tick', weight: 600, keep: false });
      [[big, lr1], [small, lr2]].forEach(([v, r]) => {
        const c = ctx.el('circle', { class: 'viz-hair', cx: lx, cy: lyB - r, r }, legend);
        c.style.stroke = 'var(--ink-ramp-3)';
        const ly = lyB - r * 2;
        ctx.el('path', { class: 'viz-hair', d: `M${lx},${ly}H${lx + lr1 + ts * 0.6}` }, legend);
        ctx.text(legend, ctx.fmt(v, { digits: 0, unit }), { x: lx + lr1 + ts * 0.9, y: ly, size: ts, cls: 'viz-tick', keep: false });
      });
      // 거리 막대: 경도 0.1° ≈ 111.32 km × cos(34°) / 10
      const kmPx = sc * ratio * 100 / (111.32 * ratio);
      const km = [5, 10, 20, 50].filter((k) => k * kmPx <= W * 0.18).pop();
      if (km) {
        const sy = H - m - ts * 0.4, sw = km * kmPx;
        ctx.el('path', { class: 'viz-hair', d: `M${m},${sy - 5}V${sy}H${m + sw}V${sy - 5}` }, legend).style.stroke = 'var(--ink-ramp-3)';
        ctx.text(legend, `${km} km`, { x: m + sw + ts * 0.5, y: sy - 2, size: ts, cls: 'viz-tick', keep: false });
      }
    }

    // 비강조 지점 이름·값: 원 오른쪽 → 왼쪽 → 아래 → 위 가운데 안 겹치는 자리
    const taken = S.map((s) => (s.i === fi ? { x0: F.cx - fr, y0: F.cy - fr, x1: F.cx + fr, y1: F.cy + fr } : { x0: s.cx - 3, y0: s.cy - 3, x1: s.cx + 3, y1: s.cy + 3 }));
    if (legendOk) taken.push({ x0: 0, y0: lyB - lr1 * 2 - ts * 2.8, x1: m + Math.max(lr1 * 2 + ts * 6, W * 0.18 + ts * 4), y1: H });
    const hit = (b) => b.x0 < 0 || b.x1 > W || b.y0 < 0 || b.y1 > H || taken.some((t) => b.x0 < t.x1 && b.x1 > t.x0 && b.y0 < t.y1 && b.y1 > t.y0);
    const labels = [];
    S.slice().sort((a, b) => b.r.value - a.r.value).forEach((s) => {
      if (s.i === fi) return;
      const nameSt = { size: ts, cls: 'viz-label', weight: 600 }, valSt = { size: ts, cls: 'viz-tick' };
      const vt = ctx.fmt(s.r.value, { digits: 0, unit });
      const w = ctx.measure(s.r.label, nameSt) + ts * 0.35 + ctx.measure(vt, valSt), h = ts * 1.25, g4 = 4;
      const cands = [
        { x0: s.cx + s.rr + g4, y0: s.cy - h / 2 },
        { x0: s.cx - s.rr - g4 - w, y0: s.cy - h / 2 },
        { x0: s.cx - w / 2, y0: s.cy + s.rr + 2 },
        { x0: s.cx - w / 2, y0: s.cy - s.rr - 2 - h },
      ].map((c) => ({ x0: c.x0, y0: c.y0, x1: c.x0 + w, y1: c.y0 + h }));
      const b = cands.find((c) => !hit(c));
      if (!b) return;
      taken.push(b);
      const g = ctx.el('g');
      const nt = ctx.text(g, s.r.label, { x: b.x0, y: b.y0 + h / 2, ...nameSt, keep: false });
      ctx.text(g, vt, { x: b.x0 + (nt.vizW || 0) + ts * 0.35, y: b.y0 + h / 2, ...valSt, keep: false });
      labels.push(g);
    });

    const t1 = ctx.enter(land, { kind: 'fade', duration: 400 });
    const t2 = ctx.enter(marks, { kind: 'fade', delay: t1 - 200, stagger: 35, duration: 320 });
    const t3 = ctx.enter(face, { kind: 'grow', delay: t2 - 150, duration: 450 });
    if (num && num.g) ctx.enter(num.g, { kind: 'fade', delay: t3 - 100, duration: 300 });
    ctx.enter(labels.concat(legend), { kind: 'fade', delay: t2, duration: 300 });
    // 겹침 순서: 땅 → 원 → 이름 → 범례 → 강조 원(맨 위)
    [land, ...marks, ...labels, legend, face].forEach((g) => svg.appendChild(g));
    if (num && num.g) svg.appendChild(num.g);
  }
});
