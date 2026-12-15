/* 막대 + 다른 단위 선(이중 축): 달마다 매출은 가는 캡슐 막대(옅은 톤 + 1px 테, 왼쪽 축), 전환율은 남색 선과 흰 고리 마디(오른쪽 축).
   두 축은 같은 칸 수로 나눠 눈금 높이를 맞추고, 위 4분의 1을 비워 받침 자리로 둔다. 범례는 위 양쪽에 축 이름을 겸함.
   두 지표가 엇갈리는 달(매출은 오르고 전환율은 꺾임)만 강조: 들어오는 선 구간은 강조선, 그 마디에서 위로 줄기를 올려 받침 면 안에 전환율. 킷 v1.4 */
VIZ.define({
  schema: { rows: { min: 2, max: 12, row: { label: 'text', sales: 'num+', rate: 'num+' } } },
  fields: { salesLabel: 'text?', rateLabel: 'text?', sub: 'text?' },
  draw(ctx, d) {
    const { svg, W, H } = ctx;
    if (W < 220 || H < 150) return ctx.empty('그릴 자리가 너무 좁음');
    const rows = d.rows, n = rows.length;
    const fs = ctx.fs(15), ts = ctx.fs(14);
    const tickSt = { size: ts, cls: 'viz-tick' };
    // 두 축을 같은 칸 수(5)로: 칸 크기는 1·2·2.5·5 × 10^k 가운데 위 여유 25%를 남기는 값
    const K = 5;
    const niceStep = (v) => { if (!(v > 0) || !isFinite(v)) return 1; const e = 10 ** Math.floor(Math.log10(v)); return [1, 2, 2.5, 5, 10].map((k) => k * e).find((s) => s >= v) || 10 * e; };
    const sMax = Math.max(...rows.map((r) => r.sales)), rMax = Math.max(...rows.map((r) => r.rate));
    const sStep = niceStep((sMax * 1.3) / K), rStep = niceStep((rMax * 1.3) / K);
    const sHi = sStep * K, rHi = rStep * K;
    const dec = (s) => (s % 1 ? (String(s).split('.')[1] || '').length : 0);
    const sTxt = (v) => ctx.fmt(v, { digits: dec(sStep), unit: '' }), rTxt = (v) => ctx.fmt(v, { digits: dec(rStep), unit: '' });
    const lw = Math.max(...Array.from({ length: K + 1 }, (_, i) => ctx.measure(sTxt(sStep * i), tickSt))) + ts * 0.7;
    const rw = Math.max(...Array.from({ length: K + 1 }, (_, i) => ctx.measure(rTxt(rStep * i), tickSt))) + ts * 0.7;
    const headH = fs * 1.6;
    const top = headH + ts * 0.4, base = H - ts * 1.7, left = lw, right = W - rw;
    const step = (right - left) / n;
    const X = (i) => left + step * (i + 0.5);
    const yS = (v) => base - (base - top) * v / sHi, yR = (v) => base - (base - top) * v / rHi;

    // 강조 달: 지정이 없으면 전환율이 가장 크게 떨어진 달
    let fi = ctx.focus(rows, d.focus, { fallback: 'none' });
    if (fi < 0) { let best = 0; for (let i = 1; i < n; i++) if (rows[i - 1].rate - rows[i].rate > best) { best = rows[i - 1].rate - rows[i].rate; fi = i; } }
    if (fi < 0) fi = n - 1;

    // 범례 겸 축 이름(위 양쪽)
    const tone = (el) => { el.style.fill = 'var(--ink-ramp-4)'; el.style.fillOpacity = '.26'; el.style.stroke = 'var(--ink-ramp-3)'; el.style.strokeOpacity = '.55'; return el; };
    const head = ctx.el('g');
    const cap = Math.min(10, ts * 0.7);
    tone(ctx.el('rect', { class: 'viz-cap', x: 0, y: headH * 0.45 - ts * 0.6, width: cap, height: ts * 1.2, rx: cap / 2 }, head));
    ctx.text(head, d.salesLabel || '매출 · 백만원', { x: cap + ts * 0.45, y: headH * 0.45, size: ts, cls: 'viz-label', weight: 600, maxW: W / 2 - cap - ts, keep: false });
    const rl = d.rateLabel || '전환율 · %';
    const rlt = ctx.text(head, rl, { x: W, y: headH * 0.45, size: ts, cls: 'viz-label', weight: 600, anchor: 'end', maxW: W / 2 - ts * 3, keep: false });
    const gx = W - (rlt.vizW || 0) - ts * 0.45;
    ctx.el('path', { class: 'viz-pipe r2', d: `M${gx - ts * 1.6},${headH * 0.45}H${gx}` }, head).style.strokeWidth = '2px';
    ctx.el('circle', { class: 'viz-node', cx: gx - ts * 0.8, cy: headH * 0.45, r: 3.5 }, head);

    // 축: 양쪽 짧은 눈금 + 바닥 가는 선(바탕 격자 없음)
    const axis = ctx.el('g');
    ctx.el('path', { class: 'viz-axis', d: `M${left},${base}H${right}` }, axis);
    for (let i = 0; i <= K; i++) {
      const yy = base - (base - top) * i / K;
      ctx.el('path', { class: 'viz-axis', d: `M${left - 5},${yy}H${left}M${right},${yy}H${right + 5}` }, axis);
      ctx.text(axis, sTxt(sStep * i), { x: left - 8, y: yy, ...tickSt, anchor: 'end', keep: false });
      ctx.text(axis, rTxt(rStep * i), { x: right + 8, y: yy, ...tickSt, anchor: 'start', keep: false });
    }
    const every = Math.max(1, Math.ceil((Math.max(...rows.map((r) => ctx.measure(r.label, tickSt))) + ts * 0.5) / step));
    rows.forEach((r, i) => {
      const on = i === fi || (i % every === 0 && Math.abs(i - fi) >= every);
      if (on) ctx.text(axis, r.label, { x: X(i), y: base + ts * 0.95, ...tickSt, anchor: 'middle', weight: i === fi ? 700 : null, maxW: Math.min(step * every - ts * 0.6, W * 0.4) });
    });

    // 매출 막대: 가는 캡슐
    const bw = ctx.clamp(step * 0.4, 4, 26);
    const bars = rows.map((r, i) => {
      const h = Math.max(1, base - yS(r.sales));
      const b = ctx.el('rect', { class: 'viz-cap', x: X(i) - bw / 2, y: base - h, width: bw, height: h, rx: Math.min(bw / 2, h / 2) });
      tone(b);
      if (i === fi) { b.style.stroke = 'var(--ink-ramp-2)'; b.style.strokeWidth = '1.5px'; }
      ctx.el('title', null, b).textContent = `${r.label} 매출 ${ctx.fmt(r.sales, { digits: dec(r.sales), unit: '' })}`;
      return b;
    });

    // 전환율 선: 남색 선 + 흰 고리. 강조 달로 들어오는 구간만 강조선
    const pts = rows.map((r, i) => [X(i), yR(r.rate)]);
    const line = ctx.el('path', { class: 'viz-pipe r2', d: pts.map((p, i) => `${i ? 'L' : 'M'}${p[0]},${p[1]}`).join(' ') });
    line.style.strokeWidth = '2px';
    let hotSeg = null;
    if (fi > 0) {
      hotSeg = ctx.el('path', { class: 'viz-pipe', d: `M${pts[fi - 1][0]},${pts[fi - 1][1]}L${pts[fi][0]},${pts[fi][1]}` });
      hotSeg.style.stroke = ctx.focusStroke({ x1: pts[fi - 1][0], y1: pts[fi - 1][1], x2: pts[fi][0], y2: pts[fi][1] });
      hotSeg.style.strokeWidth = '3.5px';
    }
    const nodes = ctx.el('g');
    pts.forEach((p, i) => {
      if (i === fi) return;
      const c = ctx.el('circle', { class: 'viz-node', cx: p[0], cy: p[1], r: ctx.clamp(step * 0.09, 3, 4.5) }, nodes);
      ctx.el('title', null, c).textContent = `${rows[i].label} 전환율 ${ctx.fmt(rows[i].rate, { digits: 1, unit: '%' })}`;
    });

    // 받침: 위 빈 띠에 두고 강조 마디에서 줄기를 올림
    const fr = rows[fi], [fx, fy] = pts[fi];
    const ph = ctx.clamp((base - top) * 0.13, fs * 2.4, fs * 3);
    const pw = ctx.clamp(Math.max(step * 4.4, fs * 7), fs * 6, Math.min(W * 0.5, fs * 19));
    const usedTop = Math.min(...pts.map((p) => p[1]), ...rows.map((r) => yS(r.sales)));
    const py = Math.max(top - ts * 0.2, Math.min(usedTop - ph - 14, fy - ph - 16));
    const prev = fi > 0 ? rows[fi - 1] : null;
    const gapTxt = prev ? ctx.fmt(Math.abs(prev.rate - fr.rate), { digits: 1, unit: '%p' }) : '';
    const sub = d.sub !== undefined ? d.sub : prev ? `${prev.label} ${ctx.fmt(prev.rate, { digits: 1, unit: '%' })}보다 ${gapTxt} ${fr.rate < prev.rate ? '낮음' : '높음'}` : '';
    const label = `${fr.label} 전환율`;
    // 받침 폭: 이름까지 들어가면 넓게, 안 들어가면 숫자만 들어갈 폭으로 다시 그림(빈 반쪽 면 방지)
    let face = null, num = null;
    const build = (w, tries) => {
      const px = ctx.clamp(fx - w * 0.5, left, right - w);
      const stem = { x: fx - 2.5, y: py + ph - 1, w: 5, h: Math.max(2, fy - py - ph + 1) };
      face = ctx.focusFill(svg, { stem, plinth: { x: px, y: py, w, h: ph }, side: 'top', r: Math.min(12, ph / 3), fillet: 8 }, { dir: 'x' });
      for (const t of tries) {
        num = ctx.numberIn(svg, { box: face.vizPlinth, value: fr.rate, unit: '%', digits: 1, on: face, out: 'none', align: 'side', kind: 'diagram', ...t, shrink: false });
        if (num.g) return true;
      }
      face.remove();
      return false;
    };
    if (!build(pw, [{ label, sub }, { label }])) build(ctx.clamp(fs * 5.4, ph * 2, pw), [{}, { min: ctx.fs(18) }]);
    const dot = ctx.el('circle', { class: 'viz-on-dot', cx: fx, cy: fy, r: 3 });

    const t1 = ctx.enter([head, axis], { kind: 'fade', duration: 300 });
    const t2 = ctx.enter(bars, { kind: 'grow', axis: 'y', delay: 100, stagger: 35, duration: 420 });
    const t3 = ctx.enter([line, nodes], { kind: 'fade', delay: t2 - 250, duration: 400 });
    if (hotSeg) ctx.enter(hotSeg, { kind: 'draw', delay: t3 - 150, duration: 350 });
    const t4 = ctx.enter(face, { kind: 'grow', axis: 'y', delay: t3, duration: 450 });
    ctx.enter(dot, { kind: 'fade', delay: t4 - 200, duration: 200 });
    if (num && num.g) ctx.enter(num.g, { kind: 'fade', delay: t4 - 100, duration: 300 });
    [head, axis, ...bars, line, nodes].forEach((g) => svg.appendChild(g));
    if (hotSeg) svg.appendChild(hotSeg);
    svg.appendChild(face); svg.appendChild(dot);
    if (num && num.g) svg.appendChild(num.g);
  }
});
