/* 쌍 산점도 격자(pair plot, 정밀 표식): 지표 3-4개를 n×n 격자에 놓음. 칸은 흰 면 + 1px 테.
   아래 삼각 칸은 흰 고리 점 산점도 + 가는 남색 추세선(짙기 = 상관 세기), 대각선 칸은 가는 캡슐 분포 막대와 이름.
   상관이 가장 센 쌍은 비어 있는 오른쪽 위 삼각에 크게 키워 남색 점과 굵은 추세선으로 그리고,
   점이 비는 모서리에 붙은 강조 깃 면 안에 계수. 원래 작은 칸은 옅은 강조 면으로 짚음. 킷 v1.4 */
VIZ.define({
  schema: { rows: { min: 2, max: 4, row: { label: 'text', values: 'list', unit: 'text?' } } },
  fields: { focusLabel: 'text?', sub: 'text?' },
  draw(ctx, d) {
    const { W, H } = ctx;
    if (W < 200 || H < 150) return ctx.empty('그릴 자리가 너무 좁음');
    const fs = ctx.fs(15), ns = ctx.fs(17);

    // 지표: 같은 줄(행 번호)에 두 값이 모두 숫자인 행만 짝으로 씀
    const vars = d.rows.map((r) => ({ label: String(r.label), unit: r.unit ? String(r.unit) : '', v: (Array.isArray(r.values) ? r.values : []).map((x) => (typeof x === 'number' && Number.isFinite(x) && Math.abs(x) < 1e9 ? x : null)) }));
    const n = vars.length;
    if (n < 2) return ctx.empty('지표가 2개보다 적음');
    const len = Math.max(...vars.map((a) => a.v.length));
    vars.forEach((a) => {
      const ok = a.v.filter((x) => x !== null);
      a.ext = ctx.extent(ok);
      const span = a.ext[1] - a.ext[0];
      a.dom = [a.ext[0] - span * 0.06, a.ext[1] + span * 0.06];
      a.ok = ok;
    });
    const pairOf = (i, j) => {
      const xs = [], ys = [];
      for (let k = 0; k < len; k++) { const x = vars[j].v[k], y = vars[i].v[k]; if (x !== null && x !== undefined && y !== null && y !== undefined) { xs.push(x); ys.push(y); } }
      return { xs, ys };
    };
    const corr = (xs, ys) => {
      const m = xs.length;
      if (m < 3) return null;
      const mx = xs.reduce((a, b) => a + b, 0) / m, my = ys.reduce((a, b) => a + b, 0) / m;
      let sxy = 0, sx = 0, sy = 0;
      for (let k = 0; k < m; k++) { sxy += (xs[k] - mx) * (ys[k] - my); sx += (xs[k] - mx) ** 2; sy += (ys[k] - my) ** 2; }
      return sx > 0 && sy > 0 ? sxy / Math.sqrt(sx * sy) : null;
    };
    const P = {};
    let fa = -1, fb = -1, best = -1;
    for (let i = 1; i < n; i++) for (let j = 0; j < i; j++) {
      const p = pairOf(i, j);
      p.r = corr(p.xs, p.ys);
      P[i + ',' + j] = p;
      if (p.r !== null && Math.abs(p.r) > best) { best = Math.abs(p.r); fb = i; fa = j; }
    }
    if (fb < 0) return ctx.empty('상관 계수를 낼 짝이 없음');
    const txt = (v) => (v < 0 ? '−' : '') + Math.abs(v).toFixed(2);

    // 격자: n×n 칸. 오른쪽 위 k×k(n=3이면 1×2) 자리를 키운 칸으로
    const gap = ctx.clamp(Math.min(W, H) * 0.022, 4, 12);
    const cw = (W - gap * (n - 1)) / n, ch = (H - gap * (n - 1)) / n;
    const cell = (i, j) => ({ x: j * (cw + gap), y: i * (ch + gap), w: cw, h: ch });
    const rad = Math.max(parseFloat(ctx.css('--mark-radius')) || 0, 3);
    const k2 = Math.max(1, Math.floor(n / 2));
    const ib = n >= 4
      ? { x: (n - k2) * (cw + gap), y: 0, w: k2 * cw + (k2 - 1) * gap, h: k2 * ch + (k2 - 1) * gap }
      : { x: 1 * (cw + gap), y: 0, w: (n - 1) * cw + (n - 2) * gap, h: ch };
    const dr = ctx.clamp(Math.min(cw, ch) / 60, 1.6, 3);

    const plates = [], marks = [], late = [];
    const halo = (t) => { t.style.paintOrder = 'stroke'; t.style.stroke = 'var(--bg)'; t.style.strokeWidth = '4px'; t.style.strokeLinejoin = 'round'; return t; };
    const scatter = (b, i, j, on, r0, parent) => {
      const p = P[i + ',' + j], pd = Math.min(b.w, b.h) * 0.1;
      const X = ctx.linear(vars[j].dom, [b.x + pd, b.x + b.w - pd]), Y = ctx.linear(vars[i].dom, [b.y + b.h - pd, b.y + pd]);
      const g = parent || ctx.el('g'), dots = [];
      // 추세선(최소제곱): 칸 안 x 범위에서만. 짙기·굵기 = 상관 세기
      if (p.r !== null && p.xs.length > 2) {
        const m = p.xs.length, mx = p.xs.reduce((a, c) => a + c, 0) / m, my = p.ys.reduce((a, c) => a + c, 0) / m;
        let sxy = 0, sxx = 0;
        p.xs.forEach((x, k) => { sxy += (x - mx) * (p.ys[k] - my); sxx += (x - mx) ** 2; });
        const sl = ctx.div(sxy, sxx), [a0, a1] = vars[j].ext;
        const ya = my + sl * (a0 - mx), yb = my + sl * (a1 - mx);
        const ln = ctx.el('line', { class: 'viz-pipe ' + (on ? 'r1' : 'r2'), x1: X(a0), y1: ctx.clamp(Y(ya), b.y + 2, b.y + b.h - 2), x2: X(a1), y2: ctx.clamp(Y(yb), b.y + 2, b.y + b.h - 2) });
        ln.style.strokeWidth = (on ? 2.6 : 1.2) + 'px';
        ln.style.strokeOpacity = on ? '0.9' : (0.2 + 0.7 * Math.abs(p.r)).toFixed(2);
        p.fit = ln;
      }
      p.xs.forEach((x, k) => {
        const c = ctx.el('circle', { cx: X(x), cy: Y(p.ys[k]), r: r0 }, g);
        if (on) { c.style.fill = 'var(--ink-ramp-1)'; c.style.fillOpacity = '0.62'; }
        else { c.style.fill = 'var(--box-fill)'; c.style.stroke = 'var(--ink-ramp-3)'; c.style.strokeWidth = '0.9px'; }
        dots.push(c);
      });
      if (p.fit) g.appendChild(p.fit);
      return { g, dots };
    };

    // 대각선: 분포 막대 + 이름
    for (let i = 0; i < n; i++) {
      const b = cell(i, i), a = vars[i];
      plates.push(ctx.el('rect', { class: 'viz-box', x: b.x + 0.5, y: b.y + 0.5, width: b.w - 1, height: b.h - 1, rx: rad }));
      const nb = ctx.clamp(Math.round(b.w / 16), 6, 18), span = a.dom[1] - a.dom[0] || 1, c = new Array(nb).fill(0);
      a.ok.forEach((x) => { c[ctx.clamp(Math.floor((x - a.dom[0]) / span * nb), 0, nb - 1)] += 1; });
      const mx = Math.max(1, ...c), top = b.y + ns * 2.1, bot = b.y + b.h - b.h * 0.06, bw = (b.w - b.w * 0.12) / nb;
      const g = ctx.el('g');
      c.forEach((v, k) => {
        if (!v) return;
        const tw = ctx.clamp(bw * 0.42, 2, 9), h = Math.max(tw, (bot - top) * v / mx);
        const bar = ctx.el('rect', { x: b.x + b.w * 0.06 + k * bw + bw / 2 - tw / 2, y: bot - h, width: tw, height: h, rx: tw / 2 }, g);
        bar.style.fill = i === fa || i === fb ? 'var(--ink-ramp-2)' : 'var(--ink-ramp-4)';
      });
      marks.push(g);
      const f = i === fa || i === fb;
      const nm = a.unit ? `${a.label}(${a.unit})` : a.label;
      late.push(halo(ctx.text(ctx.svg, nm, { x: b.x + Math.max(8, b.w * 0.06), y: b.y + ns * 1.05, size: ns, cls: f ? 'viz-label is-focus' : 'viz-label', maxW: b.w - 14, keep: false })));
    }

    // 아래 삼각: 작은 산점도 + 모서리 r
    let src = null;
    for (let i = 1; i < n; i++) for (let j = 0; j < i; j++) {
      const b = cell(i, j), p = P[i + ',' + j], isF = i === fb && j === fa;
      if (isF) src = ctx.focusFill(ctx.svg, { x: b.x, y: b.y, w: b.w, h: b.h, r: rad }, { soft: true });
      else plates.push(ctx.el('rect', { class: 'viz-box', x: b.x + 0.5, y: b.y + 0.5, width: b.w - 1, height: b.h - 1, rx: rad }));
      marks.push(scatter(b, i, j, false, dr).g);
      if (p.r === null || isF) continue;  // 강조 쌍 계수는 키운 칸에만
      const t = `r ${txt(p.r)}`, tw = ctx.measure(t, { size: fs, cls: 'viz-tick' });
      if (tw > b.w - 12 || b.h < fs * 2.4) continue;
      // 점이 비는 모서리: 양의 상관이면 왼쪽 위, 음이면 오른쪽 위
      const right = p.r < 0;
      late.push(halo(ctx.text(ctx.svg, t, { x: right ? b.x + b.w - 8 : b.x + 8, y: b.y + fs * 0.95, size: fs, cls: 'viz-tick', anchor: right ? 'end' : 'start', keep: false })));
    }

    // 키운 칸: 흰 면 상자 + 남색 점 + 굵은 추세선. 점이 비는 모서리에 붙은 강조 깃 안에 계수
    const pf = P[fb + ',' + fa];
    const box = ctx.el('rect', { class: 'viz-box is-lift', x: ib.x + 0.5, y: ib.y + 0.5, width: ib.w - 1, height: ib.h - 1, rx: rad * 1.5 });
    const big = scatter(ib, fb, fa, true, ctx.clamp(dr * 1.5, 2.2, 4.2));
    const right = pf.r < 0;
    const label = d.focusLabel !== undefined ? d.focusLabel : `${vars[fa].label} × ${vars[fb].label}`;
    const sub = d.sub !== undefined ? d.sub : undefined;
    const tabMax = { x: right ? ib.x + ib.w * 0.45 : ib.x, y: ib.y, w: ib.w * 0.55, h: ib.h * 0.58 };
    const face = ctx.focusFill(ctx.svg, { x: tabMax.x, y: tabMax.y, w: tabMax.w, h: tabMax.h, r: rad * 1.5 }, { dir: 'y' });
    const num = ctx.numberIn(ctx.svg, { box: tabMax, value: txt(pf.r), pre: 'r', label, sub, on: face, out: 'none', align: right ? 'tr' : 'tl', min: ctx.fs(22), max: ctx.num(72) });
    if (num.g && num.block) {
      const qb = num.block, pd = ctx.fs(14) * 0.9;
      const tw = Math.min(tabMax.w, right ? tabMax.x + tabMax.w - qb.x + pd : qb.x + qb.w - tabMax.x + pd);
      const th = Math.min(tabMax.h, qb.y + qb.h - tabMax.y + pd);
      face.querySelectorAll('rect').forEach((r0) => { if (right) r0.setAttribute('x', tabMax.x + tabMax.w - tw); r0.setAttribute('width', tw); r0.setAttribute('height', th); });
      const fx0 = right ? tabMax.x + tabMax.w - tw : tabMax.x, fx1 = fx0 + tw, m2 = 4;
      big.dots.forEach((c) => { const cx = +c.getAttribute('cx'), cy = +c.getAttribute('cy'); if (cx > fx0 - m2 && cx < fx1 + m2 && cy < tabMax.y + th + m2) c.style.display = 'none'; });
    }
    // 키운 칸 축 이름: 아래 끝 양쪽
    const ax = [];
    const xs = ctx.fs(14), pdI = Math.min(ib.w, ib.h) * 0.1;
    if (ib.h > xs * 6) {
      ax.push(ctx.text(ctx.svg, `→ ${vars[fa].label}`, { x: ib.x + ib.w - pdI * 0.4, y: ib.y + ib.h - xs * 0.8, size: xs, cls: 'viz-tick', anchor: 'end', maxW: ib.w * 0.4, keep: false }));
      ax.push(ctx.text(ctx.svg, `↑ ${vars[fb].label}`, { x: ib.x + pdI * 0.4, y: ib.y + ib.h - xs * 0.8, size: xs, cls: 'viz-tick', anchor: 'start', maxW: ib.w * 0.4, keep: false }));
    }

    // 등장: 칸 바탕 → 작은 그림 → 키운 칸 → 숫자 → 글자
    ctx.enter(plates.concat(src ? [src] : []), { kind: 'fade', duration: 400 });
    const t1 = ctx.enter(marks, { kind: 'fade', delay: 100, stagger: 60, duration: 420 });
    const t2 = ctx.enter([box, big.g, face], { kind: 'fade', delay: t1 - 200, duration: 520 });
    ctx.enter(num.g, { kind: 'fade', delay: t2 - 150, dy: 8, duration: 380 });
    ctx.enter(late.concat(ax), { kind: 'fade', delay: 300, duration: 400 });
  }
});
