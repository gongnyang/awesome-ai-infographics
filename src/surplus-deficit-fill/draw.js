/* 흑자·적자 채운 선: 유입선과 유출선 사이를 위·아래로 나눠 칠함. 유출이 넘친 구간 가운데 가장 깊은 면을 강조 면으로,
   그 면 안 가장 큰 사각에 최대 순유출. 유입이 넘친 구간은 옅은 면. 킷 v1.2 */
VIZ.define({
  schema: { rows: { min: 2, max: 36, row: { label: 'text', in: 'num', out: 'num' } } },
  fields: { inText: 'text?', outText: 'text?', gapText: 'text?', surplusText: 'text?' },
  draw(ctx, d) {
    const { W, H } = ctx;
    const rows = d.rows, n = rows.length, fs = ctx.fs(15);
    const unit = d.unit || '';
    const inT = d.inText || '유입', outT = d.outText || '유출';
    const f1 = (v) => ctx.fmt(v, { unit: false, digits: 1 });

    // 끝 이름표 칸
    const endLab = [`${inT} ${f1(rows[n - 1].in)}`, `${outT} ${f1(rows[n - 1].out)}`];
    const lw = Math.max(...endLab.map((s) => ctx.measure(s, { size: fs, cls: 'viz-label is-focus' })));
    const x0 = fs * 0.6, x1 = Math.max(W * 0.55, W - lw - fs * 1.2);
    const plotTop = fs * 0.6, bot = H - fs * 2.2;
    const [lo, hi] = ctx.extent(rows.flatMap((r) => [r.in, r.out]));
    const padV = (hi - lo) * 0.05;
    const x = ctx.point(n, [x0, x1]);
    const y = ctx.linear([lo - padV, hi + padV], [bot, plotTop]);

    // 분수 번호 t에서의 값
    const at = (k, t) => {
      const i = Math.max(0, Math.min(n - 2, Math.floor(t))), u = n > 1 ? t - i : 0;
      return n > 1 ? rows[i][k] + (rows[i + 1][k] - rows[i][k]) * u : rows[0][k];
    };
    const xt = (t) => (n > 1 ? x0 + (x1 - x0) * t / (n - 1) : (x0 + x1) / 2);
    const gapAt = (t) => at('out', t) - at('in', t);

    // 부호가 같은 구간으로 나눔(교차점 넣음)
    const cuts = [0];
    for (let i = 0; i < n - 1; i++) {
      const a = rows[i].out - rows[i].in, b = rows[i + 1].out - rows[i + 1].in;
      if ((a > 0 && b < 0) || (a < 0 && b > 0)) cuts.push(i + a / (a - b));
    }
    cuts.push(n - 1);
    const regions = [];
    for (let k = 0; k < cuts.length - 1; k++) {
      const t0 = cuts[k], t1 = cuts[k + 1];
      if (t1 - t0 < 1e-6) continue;
      const ts = [t0];
      for (let i = Math.floor(t0) + 1; i < t1; i++) if (i > t0) ts.push(i);
      ts.push(t1);
      const deficit = gapAt((t0 + t1) / 2) > 0;
      let peak = -1, peakT = t0;
      ts.forEach((t) => { const g = Math.abs(gapAt(t)); if (g > peak) { peak = g; peakT = t; } });
      regions.push({ t0, t1, ts, deficit, peak, peakT });
    }
    const pathOf = (r) => 'M' + r.ts.map((t) => `${xt(t)},${y(at('in', t))}`).join(' L') +
      ' L' + r.ts.slice().reverse().map((t) => `${xt(t)},${y(at('out', t))}`).join(' L') + ' Z';
    const deficits = regions.filter((r) => r.deficit && r.peak > 0);
    const main = deficits.reduce((b, r) => (!b || r.peak > b.peak ? r : b), null);

    // 구간 안 가장 큰 사각: 위는 유출선, 아래는 유입선(적자), 흑자는 반대
    const rectIn = (r, ratio) => {
      const K = 36, ss = [];
      for (let j = 0; j <= K; j++) ss.push(r.t0 + (r.t1 - r.t0) * j / K);
      const upK = r.deficit ? 'out' : 'in', dnK = r.deficit ? 'in' : 'out';
      let best = null, score = -1;
      for (let a = 0; a < K; a++) {
        let tp = -Infinity, bt = Infinity;
        for (let b = a; b <= K; b++) {
          tp = Math.max(tp, y(at(upK, ss[b]))); bt = Math.min(bt, y(at(dnK, ss[b])));
          if (b === a) continue;
          const w = xt(ss[b]) - xt(ss[a]), h = bt - tp;
          if (h <= 0) break;
          const s = Math.min(w / ratio, h);
          if (s > score) { score = s; best = { x: xt(ss[a]), y: tp, w, h }; }
        }
      }
      return best;
    };

    // 옅은 면(유입 초과), 강조 밖 적자 면은 옅은 강조
    const softs = [];
    regions.forEach((r) => {
      if (r === main) return;
      if (r.deficit) softs.push(ctx.focusFill(ctx.svg, { d: pathOf(r) }, { dir: 'y', soft: true }));
      else softs.push(ctx.el('path', { class: 'viz-mark s5', d: pathOf(r) }));
    });
    const face = main ? ctx.focusFill(ctx.svg, { d: pathOf(main) }, { dir: 'y' }) : null;

    // 선
    const pts = (k) => rows.map((r, i) => `${x(i)},${y(r[k])}`).join(' ');
    const lineIn = ctx.el('polyline', { class: 'viz-line', points: pts('in') });
    const lineOut = ctx.el('polyline', { class: 'viz-line is-focus', points: pts('out') });
    const late = [];
    late.push(ctx.el('circle', { class: 'viz-dot', cx: x(n - 1), cy: y(rows[n - 1].in), r: 4 }));
    late.push(ctx.el('circle', { class: 'viz-dot', cx: x(n - 1), cy: y(rows[n - 1].out), r: 4 }));

    const placed = [];
    const hit = (a, b) => { const A = a.getBBox(), B = b.getBBox(); return A.x < B.x + B.width && B.x < A.x + A.width && A.y < B.y + B.height && B.y < A.y + A.height; };

    // 강조 면 안 숫자: 최대 순유출
    let num = null;
    if (main) {
      const pk = Math.round(main.peakT);
      const pr = rows[Math.max(0, Math.min(n - 1, pk))];
      const sub = `${pr.label} ${inT} ${f1(pr.in)}${unit}, ${outT} ${f1(pr.out)}${unit}`;
      const peakV = -Math.abs(pr.out - pr.in) || -main.peak;
      // 사각 비율·딸린 글 조합을 재 보고 숫자가 가장 크게 드는 것을 고름
      const opts = [{ label: d.gapText || '가장 큰 순유출', sub }, { label: d.gapText || '가장 큰 순유출' }, {}];
      let pick = null;
      [1.4, 1.8, 2.4, 3.2].forEach((ratio) => {
        const box = rectIn(main, ratio);
        if (!box) return;
        opts.forEach((t, k) => {
          const res = ctx.numberIn(ctx.svg, { box, value: peakV, unit, digits: 1, on: face, out: 'none', align: 'tl', min: ctx.fs(30), shrink: false, ...t });
          if (!res.g) return;
          res.g.remove();
          const s = res.size * [1, 0.97, 0.7][k];  // 이름이 빠지면 크게 깎음: 숫자만 있으면 무엇인지 모름
          if (!pick || s > pick.s) pick = { s, box, t };
        });
      });
      if (pick) num = ctx.numberIn(ctx.svg, { box: pick.box, value: peakV, unit, digits: 1, on: face, out: 'none', align: 'tl', min: ctx.fs(30), ...pick.t });
      if (num && num.g) placed.push(num.g);
    }

    // 끝 이름표: 두 선 끝에 붙임, 겹치면 벌림
    const ends = [
      { s: endLab[0], y: y(rows[n - 1].in), cls: 'viz-label', h: fs * 1.3 },
      { s: endLab[1], y: y(rows[n - 1].out), cls: 'viz-label is-focus', h: fs * 1.3 }
    ];
    ctx.dodge(ends, { lo: fs * 0.2, hi: bot + fs * 0.6 });
    ends.forEach((e) => {
      const t = ctx.text(ctx.svg, e.s, { x: x(n - 1) + fs * 0.6, y: e.y, size: fs, cls: e.cls, maxW: W - x(n - 1) - fs * 0.6 });
      late.push(t); placed.push(t);
    });

    // 가장 큰 흑자 면 안 이름(들어갈 때만)
    const sur = regions.filter((r) => !r.deficit).reduce((b, r) => (!b || r.peak > b.peak ? r : b), null);
    if (sur && d.surplusText !== '') {
      const sb = rectIn(sur, 4);
      if (sb) {
        const lab = d.surplusText || `${inT} 초과`;
        const w = ctx.measure(lab, { size: fs, cls: 'viz-label' });
        if (sb.w >= w + fs && sb.h >= fs * 1.5) {
          const t = ctx.text(ctx.svg, lab, { x: sb.x + sb.w / 2, y: sb.y + sb.h / 2, size: fs, cls: 'viz-label', anchor: 'middle' });
          if (placed.some((q) => hit(t, q))) t.remove(); else { late.push(t); placed.push(t); }
        }
      }
    }

    // 달 이름. 강조 구간의 달은 진하게
    const tw = Math.max(...rows.map((r) => ctx.measure(r.label, { size: fs, cls: 'viz-label is-focus' }))) + fs;
    const every = n > 1 ? Math.max(1, Math.ceil(tw / Math.max(1, x(1) - x(0)))) : 1;
    rows.forEach((r, i) => {
      if (i % every) return;
      const on = main && i >= main.t0 && i <= main.t1;
      const t = ctx.text(ctx.svg, r.label, { x: x(i), y: H - fs * 0.8, size: fs, cls: on ? 'viz-label is-focus' : 'viz-tick', anchor: 'middle' });
      if (placed.some((q) => hit(t, q))) t.remove(); else placed.push(t);
    });

    const t1 = ctx.enter([lineIn, lineOut], { kind: 'draw', delay: 150, duration: 1000 });
    const t2 = ctx.enter(softs, { kind: 'fade', delay: t1 - 300, duration: 500 });
    const t3 = ctx.enter(face, { kind: 'fade', delay: Math.max(t1, t2) - 100, duration: 550 });
    ctx.enter([...late, num && num.g].filter(Boolean), { kind: 'fade', delay: t3 - 150, duration: 450 });
  }
});
