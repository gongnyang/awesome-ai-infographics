/* 3-7점 짧은 선: 선 아래를 구간별 판으로 나누고, 마지막 꺾임 구간 판을 강조 면으로 세워 그 안에 꺾인 폭. 점마다 위에 값, 끝 값만 굵게. 킷 v1.1 */
VIZ.define({
  schema: { rows: { min: 2, max: 8, row: { label: 'text', value: 'num' } } },
  fields: { deltaLabel: 'text?', deltaText: 'text?' },
  draw(ctx, d) {
    const { W, H } = ctx;
    const rows = d.rows, n = rows.length;
    const fs = ctx.fs(16), vs = ctx.fs(19), ve = ctx.fs(30);
    // 짧은 값: 억·만·천 단위로 줄임(단위는 끝 값과 강조 숫자에만)
    const short = (v) => {
      const a = Math.abs(v), sg = v < 0 ? '−' : '';
      const one = (x) => x.toLocaleString('ko-KR', { maximumFractionDigits: x < 10 ? 1 : 0 });
      if (a >= 1e8) return sg + one(a / 1e8) + '억';
      if (a >= 1e4) return sg + one(a / 1e4) + '만';
      if (a >= 1e3) return sg + one(a / 1e3) + '천';
      return sg + a.toLocaleString('ko-KR', { maximumFractionDigits: 1 });
    };
    const unit = d.unit || '';
    const vals = rows.map((r) => r.value);
    const [lo, hi] = ctx.extent(vals, { zero: true });
    const top = ve * 1.7, bot = H - fs * 2.1;
    const padX = ctx.clamp(W * 0.045, fs, 64);
    // 끝 값은 끝 점 오른쪽에 붙임: 그만큼 오른쪽을 비움(판 폭의 30%까지)
    const endS = short(vals[n - 1]);
    const endTxt = endS + (unit ? (/[만천억]$/.test(endS) ? ' ' : '') + unit : '');
    const endGap = ve * 0.45;
    const endW = Math.min(ctx.measure(endTxt, { size: ve, cls: 'viz-value is-focus' }), W * 0.3 - endGap);
    const x = ctx.point(n, [padX, W - endW - endGap - 2]);
    const y = ctx.linear([lo, hi], [bot, top]);
    const y0 = y(0);
    const P = rows.map((r, i) => [x(i), y(r.value)]);
    const stepX = n > 1 ? x(1) - x(0) : W;
    const g = ctx.clamp(stepX * 0.025, 1.5, 5);
    const yAt = (i, xx) => P[i][1] + (P[i + 1][1] - P[i][1]) * ctx.div(xx - P[i][0], P[i + 1][0] - P[i][0]);
    const slab = (i) => {
      const xa = P[i][0] + g, xb = P[i + 1][0] - g;
      return `M${xa},${y0} L${xa},${yAt(i, xa)} L${xb},${yAt(i, xb)} L${xb},${y0} Z`;
    };
    // 강조: 마지막 꺾임 구간 판
    const fi = n - 2;
    const face = fi >= 0 ? ctx.focusFill(ctx.svg, { d: slab(fi) }, { dir: 'y' }) : null;
    // 나머지 구간 판: 과거로 갈수록 옅게
    const slabs = [];
    for (let i = 0; i < fi; i++) slabs.push(ctx.el('path', { class: ctx.step(Math.min(4, fi - i)), d: slab(i) }));
    // 선과 점
    const pts = (a, b) => P.slice(a, b + 1).map((q) => q.join(',')).join(' ');
    const lineA = fi > 0 ? ctx.el('polyline', { class: 'viz-line', points: pts(0, fi) }) : null;
    const lineB = ctx.el('polyline', { class: 'viz-line is-focus', points: pts(Math.max(0, fi), n - 1) });
    const dots = P.map((q, i) => ctx.el('circle', { class: 'viz-dot', cx: q[0], cy: q[1], r: i === n - 1 ? 6.5 : 4.5 }));
    // 꺾인 폭: 판 안 사각(두 점 중 아래쪽 점 밑에서 바닥까지)
    let num = null;
    if (face) {
      const xa = P[fi][0] + g, xb = P[n - 1][0] - g;
      const ya = P[fi][1], yb = P[n - 1][1], v1 = vals[fi], v2 = vals[n - 1];
      let box = null;
      if (v1 >= 0 && v2 >= 0) box = { x: xa, y: Math.max(ya, yb) + fs * 0.5, w: xb - xa, h: y0 - Math.max(ya, yb) - fs * 0.5 };
      else if (v1 <= 0 && v2 <= 0) box = { x: xa, y: y0, w: xb - xa, h: Math.min(ya, yb) - y0 - fs * 0.5 };
      const delta = v2 - v1;
      const dv = (delta > 0 ? '+' : delta < 0 ? '−' : '') + short(Math.abs(delta));
      const label = d.deltaLabel || `${rows[fi].label} → ${rows[n - 1].label}`;
      if (box && box.h > 0 && box.w > 0) {
        for (const o of [{ label, sub: d.deltaText }, { label }, {}]) {
          const r = ctx.numberIn(ctx.svg, { box, value: dv, unit, on: face, out: 'none', align: 'bl', ...o });
          if (r.g) { num = r; break; }
        }
      }
    }
    // 점마다 값: 양수는 위, 음수는 아래. 끝 값만 굵게
    const hit = (a, b) => { const A = a.getBBox(), B = b.getBBox(); return A.x < B.x + B.width && B.x < A.x + A.width && A.y < B.y + B.height && B.y < A.y + A.height; };
    const placed = num && num.g ? [num.g] : [];
    const late = [];
    const endT = ctx.text(ctx.svg, endTxt, {
      x: P[n - 1][0] + endGap, y: P[n - 1][1], size: ve, cls: 'viz-value is-focus', anchor: 'start', maxW: endW + 1
    });
    placed.push(endT); late.push(endT);
    for (let i = n - 2; i >= 0; i--) {
      const t = ctx.text(ctx.svg, short(vals[i]), {
        x: P[i][0], y: P[i][1] + (vals[i] < 0 ? vs * 1.1 : -vs * 1.05), size: vs, cls: 'viz-value', anchor: 'middle', maxW: Math.max(24, stepX * 0.9)
      });
      if (placed.some((q) => hit(t, q))) t.remove(); else { placed.push(t); late.push(t); }
    }
    // 기간 이름: 바닥 아래. 끝 기간만 진하게
    const ticks = [];
    const tw = Math.max(...rows.map((r) => ctx.measure(r.label, { size: fs, cls: 'viz-tick' }))) + fs;
    const every = Math.max(1, Math.ceil(tw / Math.max(1, stepX)));
    rows.forEach((r, i) => {
      if ((n - 1 - i) % every) return;
      const t = ctx.text(ctx.svg, r.label, { x: x(i), y: H - fs * 0.9, size: fs, cls: i === n - 1 ? 'viz-label is-focus' : 'viz-tick', anchor: 'middle', maxW: Math.max(24, stepX * every - fs * 0.5) });
      if (placed.some((q) => hit(t, q))) t.remove(); else { placed.push(t); ticks.push(t); }
    });
    // 등장: 판 → 강조 면 → 숫자 → 선·값
    const t1 = ctx.enter(slabs, { kind: 'grow', axis: 'y', delay: 100, stagger: 90, duration: 520 });
    const t2 = ctx.enter(face, { kind: 'grow', axis: 'y', delay: Math.max(150, t1 - 250), duration: 620 });
    ctx.enter(num && num.g, { kind: 'fade', delay: t2, dy: 8, duration: 420 });
    const t3 = ctx.enter([lineA, lineB].filter(Boolean), { kind: 'draw', delay: 250, stagger: 0, duration: 900 });
    ctx.enter([...dots, ...late, ...ticks], { kind: 'fade', delay: Math.max(t2, t3) - 200, duration: 400 });
  }
});
