/* 군집별 실루엣 칼날(silhouette plot): 군집마다 표본 하나가 가는 캡슐 한 줄(0부터 실루엣 계수까지, 큰 값이 위), 군집 키만큼 줄이 쌓여 칼날 꼴.
   0 기준 가는 선, 전체 평균은 세로 점선. 비강조 군집은 옅은 톤 + 1px 테 캡슐, 칼날 끝에 군집 평균 작은 값.
   주인공 군집 한 곳만 칼날 전체가 강조 면이고, 이름 열 자리의 받침과 줄기로 한 몸. 받침 안에 그 군집 평균. 킷 v1.4 */
VIZ.define({
  schema: { rows: { min: 1, max: 8, row: { label: 'text', scores: 'list' } } },
  fields: { focusLabel: 'text?', axisLabel: 'text?', axisTag: 'text?', negLabel: 'text?', avgLabel: 'text?' },
  draw(ctx, d) {
    const { W, H, svg } = ctx;
    if (W < 200 || H < 150) return ctx.empty('그릴 자리가 너무 좁음');
    const fin = (v) => typeof v === 'number' && Number.isFinite(v);
    const groups = d.rows.map((r) => ({ label: String(r.label), s: (Array.isArray(r.scores) ? r.scores.map(Number) : []).filter(fin).sort((a, b) => b - a) })).filter((g) => g.s.length);
    if (!groups.length) return ctx.empty('실루엣 값이 없음');
    const mean = (a) => a.reduce((s, v) => s + v, 0) / a.length;
    groups.forEach((g) => { g.m = mean(g.s); });
    const all = groups.flatMap((g) => g.s), avg = mean(all);
    const fi = groups.findIndex((g) => g.label === String(d.focus));
    const fs = ctx.fs(15), ts = ctx.fs(14), vs = ctx.fs(14);
    const f2 = (v) => (Math.round(v * 100) / 100).toFixed(2);

    // 판 나누기: 이름 열 | 칼날 판. 위 머리(평균 이름·축 이름), 아래 눈금
    const narrow = W < 520;
    const nameW = Math.max(...groups.map((g) => ctx.measure(g.label, { size: fs, cls: 'viz-label', weight: 700 })));
    const lw = ctx.clamp(Math.max(nameW + fs * 1.2, W * (narrow ? 0.24 : 0.2)), 70, 230);
    const head = fs * 1.9, foot = fs * 1.9;
    const lo = Math.min(-0.2, Math.floor(Math.min(...all) * 10) / 10), hi = 1;
    const valW = ctx.measure('0.00', { size: vs, cls: 'viz-value', weight: 600 }) + vs;
    const px0 = lw + fs * 0.6, px1 = W - valW;
    const x = ctx.linear([lo, hi], [px0, px1]);

    // 줄 높이: 표본 수만큼, 주인공 군집은 1.5배까지 펼침(받침 숫자 자리)
    const gap = ctx.clamp(H * 0.035, 6, 18);
    const room = H - head - foot - gap * (groups.length - 1);
    const fK = fi >= 0 ? 1.5 : 1;
    const units = groups.reduce((s, g, i) => s + g.s.length * (i === fi ? fK : 1), 0);
    const dy = room / units;
    let y = head;
    groups.forEach((g, i) => { g.dy = dy * (i === fi ? fK : 1); g.y = y; g.h = g.dy * g.s.length; y += g.h + gap; });

    // 바탕: 0 선, 전체 평균 점선
    const base = [];
    base.push(ctx.el('line', { class: 'viz-hair', x1: x(0), x2: x(0), y1: head - fs * 0.2, y2: H - foot + fs * 0.2 }));
    const avgLine = ctx.el('line', { class: 'viz-pipe r3 is-dash', x1: x(avg), x2: x(avg), y1: head - fs * 0.4, y2: H - foot + fs * 0.2 });
    avgLine.style.strokeWidth = '1.2px';
    base.push(avgLine);
    const heads = ctx.el('g');
    ctx.text(heads, `${d.avgLabel || '전체 평균'} ${f2(avg)}`, { x: x(avg), y: fs * 0.7, size: fs, cls: 'viz-label', weight: 700, anchor: 'middle' });

    // 칼날
    const marks = [], vals = [], labs = [];
    let face = null, num = null;
    groups.forEach((g, i) => {
      const bh = ctx.clamp(g.dy * 0.7, 2, 14), isF = i === fi;
      if (isF) {
        // 칼날 전체를 한 경로로: 줄마다 0→값 사각을 이어 붙인 계단
        let p = '';
        g.s.forEach((v, k) => {
          const cy = g.y + (k + 0.5) * g.dy, a = Math.min(x(0), x(v)), b = Math.max(x(0), x(v));
          const w = Math.max(b - a, 2), r = Math.min(bh / 2, w / 2);
          p += `M${a + r},${cy - bh / 2}H${a + w - r}A${r},${r} 0 0 1 ${a + w - r},${cy + bh / 2}H${a + r}A${r},${r} 0 0 1 ${a + r},${cy - bh / 2}Z`;
        });
        // 받침: 이름 열 자리, 줄기: 받침 → 0 선(칼날 가운데 줄 높이)
        const plinth = { x: 0, y: g.y, w: lw - fs * 0.2, h: g.h };
        const midK = g.s.reduce((bk, v, k) => (Math.abs(v - g.m) < Math.abs(g.s[bk] - g.m) ? k : bk), 0);
        const sy = g.y + (midK + 0.5) * g.dy, sh = bh;
        const stemEnd = Math.min(x(0), x(g.s[midK])) + 1;
        if (stemEnd > plinth.w + 4) {
          p += ctx.stemPath({ stem: { x: plinth.w - 2, y: sy - sh / 2, w: stemEnd - plinth.w + 2, h: sh }, plinth, side: 'left', r: 14, fillet: 6, cap: 'square' });
          face = ctx.focusFill(svg, { d: p }, { dir: 'x' });
          face.vizPlinth = plinth;
          const opt = { box: plinth, value: g.m, digits: 2, on: face, out: 'none', kind: 'diagram', min: ctx.fs(18) };
          const lab = d.focusLabel || `${g.label} 평균`;
          num = ctx.numberIn(svg, { ...opt, label: lab, align: 'bl', labelLines: 2 });
          if (!num.inside) { if (num.g) num.g.remove(); num = ctx.numberIn(svg, opt); }
        } else {
          face = ctx.focusFill(svg, { d: p }, { dir: 'x' });
          labs.push(ctx.text(svg, `${g.label} ${f2(g.m)}`, { x: 0, y: g.y + g.h / 2, size: fs, cls: 'viz-label is-focus', weight: 700, maxW: lw - fs * 0.4 }));
        }
        return;
      }
      const gg = ctx.el('g');
      g.s.forEach((v, k) => {
        const cy = g.y + (k + 0.5) * g.dy, a = Math.min(x(0), x(v)), w = Math.max(Math.abs(x(v) - x(0)), bh);
        const c = ctx.el('rect', { class: 'viz-cap', x: a, y: cy - bh / 2, width: w, height: bh, rx: bh / 2 }, gg);
        c.style.fill = 'var(--ink-ramp-4)'; c.setAttribute('fill-opacity', (0.45 + 0.4 * (1 - k / g.s.length)).toFixed(2));
      });
      marks.push(gg);
      // 이름 + 표본 수
      const lg = ctx.el('g');
      const two = g.h >= fs * 2.6;
      ctx.text(lg, g.label, { x: 0, y: g.y + g.h / 2 - (two ? ts * 0.6 : 0), size: fs, cls: 'viz-label', weight: 700, maxW: lw - fs * 0.4 });
      if (two) ctx.text(lg, `표본 ${g.s.length}개`, { x: 0, y: g.y + g.h / 2 + fs * 0.65, size: ts, cls: 'viz-tick', maxW: lw - fs * 0.4 });
      labs.push(lg);
      // 칼날 끝 평균
      if (g.h >= vs * 1.1) vals.push(ctx.text(svg, `평균 ${f2(g.m)}`, { x: x(g.s[0]) + vs * 0.5, y: g.y + Math.min(g.h * 0.3, g.dy * 2), size: vs, cls: 'viz-value', weight: 600, keep: true }));
    });

    // 눈금·축 이름
    const ticks = ctx.el('g'), ty = H - foot / 2;
    [lo, 0, 0.5, 1].forEach((v) => ctx.text(ticks, String(+v.toFixed(2)), { x: x(v), y: ty, size: ts, cls: 'viz-tick', anchor: 'middle' }));
    const axL = d.axisLabel || '실루엣 계수';
    {
      const t0 = ctx.text(ticks, axL, { x: 0, y: ty, size: ts, cls: 'viz-label', weight: 600, maxW: lw - fs * 0.2 });
      if (d.axisTag && lw - t0.vizW - ts * 0.6 > ctx.measure(d.axisTag, { size: ts, cls: 'viz-tick' }) && x(lo) - ctx.measure(String(lo), { size: ts, cls: 'viz-tick' }) / 2 > lw) ctx.text(ticks, d.axisTag, { x: t0.vizW + ts * 0.4, y: ty, size: ts, cls: 'viz-tick' });
    }
    const t1 = ctx.enter(marks, { kind: 'grow', axis: 'x', stagger: 80, duration: 520 });
    const t2 = ctx.enter(face, { kind: 'fade', delay: t1 - 200, duration: 420 });
    ctx.enter(num && num.g, { kind: 'fade', dy: 6, delay: t2 - 150, duration: 320 });
    ctx.enter([...base, heads, ticks, ...labs, ...vals], { kind: 'fade', delay: 100, duration: 360 });
  }
});
