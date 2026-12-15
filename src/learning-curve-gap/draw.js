/* 학습 곡선 틈(정밀 표식): 표본 수(가로)에 따른 학습 점수와 검증 점수 두 곡선, 곡선마다 ±1 표준편차 띠(옅은 톤 + 가는 테).
   두 곡선 사이는 아주 옅은 면, 표본 수마다 두 점을 잇는 가는 선이 틈의 크기. 고른 표본 수(기본 마지막)의 틈만 강조 줄기로 칠하고,
   줄기 아래(검증 곡선 밑 빈 자리)로 이어 붙은 받침 면 안에 남은 틈 숫자. 곡선 이름은 오른쪽 끝. 바탕 모눈 없음. 킷 v1.4 */
VIZ.define({
  schema: { rows: { min: 2, max: 10, row: { n: 'num', train: 'num', val: 'num' } } },
  fields: { at: 'num?', xName: 'text?', trainName: 'text?', trainTag: 'text?', valName: 'text?', valTag: 'text?', gapName: 'text?' },
  draw(ctx, d) {
    const { W, H } = ctx;
    const sdOf = (v) => (typeof v === 'number' && isFinite(v) && v > 0 ? v : 0);
    const rows = d.rows.map((r) => ({ n: r.n, tr: r.train, va: r.val, ts: sdOf(r.trainSd), vs: sdOf(r.valSd) }))
      .sort((a, b) => a.n - b.n)
      .filter((r, i, a) => i === 0 || r.n !== a[i - 1].n);
    const n = rows.length;
    if (n < 2) return ctx.empty('표본 수가 다른 점이 2개 이상 필요함');
    const str = (v) => (v === undefined || v === null ? '' : String(v));
    const unit = d.unit === undefined ? '%' : str(d.unit);
    const gapUnit = unit === '%' ? '%p' : unit;
    const f = ctx.fs(16), ft = ctx.fs(14);
    const mw = (s, size, cls) => (s ? ctx.measure(s, { size, cls }) : 0);
    const narrow = W < 620;
    const vfmt = (v) => (v < 0 ? '−' : '') + ctx.fmt(Math.abs(v), { unit: false, digits: 1, format: Math.abs(v) >= 1e5 ? 'compact' : 'number' });

    // 오른쪽 곡선 이름 칸, 왼쪽 눈금 칸, 아래 눈금 줄
    const last = rows[n - 1];
    const nm = [
      { name: str(d.trainName) || '학습 점수', tag: d.trainTag === undefined ? 'train score' : str(d.trainTag), v: last.tr },
      { name: str(d.valName) || '검증 점수', tag: d.valTag === undefined ? 'validation score' : str(d.valTag), v: last.va }
    ];
    const lineTxt = (o) => (narrow ? o.name : `${o.name} ${vfmt(o.v)}${unit}`);
    const rmW = Math.max(...nm.map((o) => Math.max(mw(lineTxt(o), f, 'viz-label'), narrow ? 0 : mw(o.tag, ft, 'viz-tick'))));
    const RM = Math.min(rmW + f * 0.8, W * (narrow ? 0.3 : 0.24));

    const lo0 = Math.min(...rows.map((r) => Math.min(r.va - r.vs, r.tr - r.ts)));
    const hi0 = Math.max(...rows.map((r) => Math.max(r.va + r.vs, r.tr + r.ts)));
    const span = Math.max(hi0 - lo0, Math.abs(hi0) * 0.05, 1e-9);
    const T = ctx.ticks(lo0 - span * 0.01, hi0, narrow ? 3 : 5);
    // 점수 %는 100을 넘지 않으므로 눈금 끝을 100에서 자름
    const cap100 = unit === '%' && hi0 <= 100 && T.hi > 100;
    const yLo = T.lo, yHi = cap100 ? 100 : T.hi;
    const yt = T.values.filter((v) => v <= yHi + 1e-9);
    const tickTxt = (v) => vfmt(v) + (unit.length <= 2 ? unit : '');
    const LM = Math.max(...yt.map((v) => mw(tickTxt(v), ft, 'viz-tick'))) + ft * 0.7;
    const xNameOn = !narrow && str(d.xName) !== '' && H > f * 14;
    const BM = ft * 1.7 + (xNameOn ? ft * 1.5 : 0);
    const TM = f * 0.6;
    const x0 = LM, x1 = W - RM, y0 = TM, y1 = H - BM;
    const xs = ctx.linear([rows[0].n, last.n], [x0 + f * 0.4, x1 - f * 0.3]);
    const ys = ctx.linear([yLo, yHi], [y1, y0]);
    const P = (k, key) => [xs(rows[k].n), ys(rows[k][key])];
    const path = (key, off) => rows.map((r, k) => `${k ? 'L' : 'M'}${xs(r.n)},${ys(r[key] + off(r))}`).join(' ');
    const bandPath = (key, sdKey) => {
      const up = rows.map((r) => `${xs(r.n)},${ys(r[key] + r[sdKey])}`);
      const dn = rows.slice().reverse().map((r) => `${xs(r.n)},${ys(r[key] - r[sdKey])}`);
      return `M${up.join(' L')} L${dn.join(' L')} Z`;
    };

    // 눈금(모눈 없음)
    const gAx = ctx.el('g');
    yt.forEach((v) => { if (v >= yLo && v <= yHi) ctx.text(gAx, tickTxt(v), { x: LM - ft * 0.5, y: ys(v), size: ft, cls: 'viz-tick', anchor: 'end' }); });
    const xl = rows.map((r) => ctx.fmt(r.n, { unit: false, digits: 0, format: Math.abs(r.n) >= 1e5 ? 'compact' : 'number' }));
    const xw = Math.max(...xl.map((s) => mw(s, ft, 'viz-tick'))) + ft;
    let lastR = -Infinity;
    rows.forEach((r, k) => {
      const x = xs(r.n);
      if (k !== n - 1 && x - xw / 2 < lastR) return;
      if (k !== n - 1 && x + xw / 2 > xs(last.n) - xw) return;  // 마지막 눈금 자리를 비움
      ctx.text(gAx, xl[k], { x, y: y1 + ft * 0.95, size: ft, cls: 'viz-tick' + (k === n - 1 ? ' is-focus' : ''), anchor: 'middle' });
      lastR = x + xw / 2;
    });
    ctx.el('line', { class: 'viz-axis', x1: x0, x2: x1, y1, y2: y1 }, gAx);
    if (xNameOn) ctx.text(gAx, str(d.xName), { x: x0, y: H - ft * 0.6, size: ft, cls: 'viz-tick', maxW: x1 - x0 });

    // 표준편차 띠(뒤): 옅은 톤 + 가는 테
    const gBand = ctx.el('g');
    const hasSd = rows.some((r) => r.ts > 0 || r.vs > 0);
    if (hasSd) {
      ctx.el('path', { class: 'viz-cap', d: bandPath('tr', 'ts') }, gBand);
      ctx.el('path', { class: 'viz-cap', d: bandPath('va', 'vs') }, gBand);
    }

    // 고른 점(기본 마지막)
    let ai = d.at !== undefined ? rows.findIndex((r) => r.n === d.at) : -1;
    if (ai < 0) ai = n - 1;
    const gapV = rows[ai].tr - rows[ai].va;

    // 두 곡선 사이 아주 옅은 면 + 표본 수마다 틈 선
    const top = rows.map((r) => `${xs(r.n)},${ys(Math.max(r.tr, r.va))}`);
    const bot = rows.slice().reverse().map((r) => `${xs(r.n)},${ys(Math.min(r.tr, r.va))}`);
    const soft = ctx.focusFill(ctx.svg, { d: `M${top.join(' L')} L${bot.join(' L')} Z` }, { soft: true });
    soft.style.opacity = '.4';
    const gGap = ctx.el('g');
    rows.forEach((r, k) => {
      if (k === ai) return;
      const x = xs(r.n);
      const ln = ctx.el('line', { class: 'viz-pipe r4', x1: x, x2: x, y1: ys(Math.max(r.tr, r.va)), y2: ys(Math.min(r.tr, r.va)) }, gGap);
      ln.style.strokeWidth = '1.5px';
    });

    // 곡선, 점
    const gLine = ctx.el('g');
    const lTr = ctx.el('path', { class: 'viz-line', d: path('tr', () => 0) }, gLine);
    const lVa = ctx.el('path', { class: 'viz-line', d: path('va', () => 0) }, gLine);
    const dots = [];
    const nr = Math.max(3.5, f * 0.28);
    rows.forEach((r, k) => ['tr', 'va'].forEach((key) => {
      if (k === ai && gapV > 0) return;
      const [px, py] = P(k, key);
      const g = ctx.el('g', null, gLine);
      ctx.el('circle', { class: 'viz-node', cx: px, cy: py, r: nr }, g);
      ctx.el('circle', { class: 'viz-core', cx: px, cy: py, r: nr * 0.45 }, g);
      dots.push(g);
    }));

    // 강조: 고른 점의 틈 줄기 + 검증 곡선 아래로 이어 붙은 받침 면
    const gapName = d.gapName === undefined ? '남은 틈' : str(d.gapName);
    let face = null, num = null;
    if (gapV > 0) {
      const X = xs(rows[ai].n), yT = ys(rows[ai].tr), yV = ys(rows[ai].va);
      const stW = ctx.clamp(f * 0.8, 10, 18);
      // 받침 면은 검증 띠 아래 빈 자리에만: 받침 폭 안에서 띠 아래 끝이 가장 낮은 곳 밑으로
      const lowAt = (x) => {
        let k = rows.findIndex((r) => xs(r.n) >= x);
        if (k < 0) return ys(rows[n - 1].va - rows[n - 1].vs);
        if (k === 0) return ys(rows[0].va - rows[0].vs);
        const a = rows[k - 1], b = rows[k], t = ctx.div(x - xs(a.n), xs(b.n) - xs(a.n));
        return ys((a.va - a.vs) * (1 - t) + (b.va - b.vs) * t);
      };
      const pBot = y1 - f * 0.3;
      const topFor = (w) => { let m = -Infinity; for (let q = 0; q <= 12; q++) m = Math.max(m, lowAt(X + stW / 2 - w * q / 12)); return m + f * 0.5; };
      let pw = Math.min(Math.max(f * 11, (x1 - x0) * 0.34), X + stW / 2 - x0);
      while (pw > f * 7 && pBot - topFor(pw) < f * 5) pw -= f * 0.5;
      let pTop = topFor(pw);
      if (pBot - pTop < f * 3.4) pTop = Math.max(yV + f * 0.6, pBot - f * 3.4);
      const plinth = { x: X + stW / 2 - pw, y: pTop, w: pw, h: pBot - pTop };
      const stem = { x: X - stW / 2, y: yT - stW / 2, w: stW, h: pTop - (yT - stW / 2) };
      face = ctx.focusFill(ctx.svg, { stem, plinth, side: 'bottom', r: 14, fillet: 10 }, { dir: 'y' });
      // 줄기 위 두 점(학습·검증): 강조 면 위 점
      [yT, yV].forEach((yy) => ctx.el('circle', { class: 'viz-on-dot', cx: X, cy: yy, r: stW * 0.24 }, face));
      const sub = `${nm[0].name} ${vfmt(rows[ai].tr)} − ${nm[1].name} ${vfmt(rows[ai].va)}`;
      const opt = { box: face.vizPlinth, value: gapV, digits: 1, unit: gapUnit, align: 'bl', on: face, out: 'none', kind: 'diagram' };
      num = ctx.numberIn(ctx.svg, { ...opt, label: gapName, sub });
      if (!num.g) num = ctx.numberIn(ctx.svg, { ...opt, min: ctx.fs(20) });
    }

    // 곡선 이름: 오른쪽 끝(서로 겹치면 벌림)
    const gName = ctx.el('g');
    const lab = nm.map((o, i) => ({ ...o, y: ys(i === 0 ? last.tr : last.va) }));
    const need = f * 1.2 + (narrow ? 0 : ft * 1.25);
    if (lab[0].y > lab[1].y - need) { const mid = (lab[0].y + lab[1].y) / 2; lab[0].y = Math.min(lab[0].y, mid - need / 2); lab[1].y = Math.max(lab[1].y, mid + need / 2); }
    lab.forEach((o) => {
      const lx = x1 + f * 0.5;
      const yy = ctx.clamp(o.y, f * 0.6, H - BM - (narrow ? f * 0.6 : ft * 1.9));
      ctx.text(gName, lineTxt(o), { x: lx, y: yy, size: f, cls: 'viz-label', maxW: RM - f * 0.5 });
      if (!narrow && o.tag) ctx.text(gName, o.tag, { x: lx, y: yy + f * 1.05, size: ft, cls: 'viz-tick', maxW: RM - f * 0.5 });
    });

    // 등장: 눈금 → 띠 → 곡선 → 틈 면 → 숫자
    const t0 = ctx.enter(gAx, { kind: 'fade', delay: 40, duration: 300 });
    const t1 = ctx.enter(gBand, { kind: 'fade', delay: t0 * 0.6, duration: 360 });
    const t2 = ctx.enter([lTr, lVa], { kind: 'draw', delay: t1 * 0.7, duration: 650 });
    ctx.enter([...dots, gName, gGap, soft], { kind: 'fade', delay: t2 * 0.8, duration: 300 });
    const t3 = ctx.enter(face, { kind: 'grow', axis: 'y', delay: t2 * 0.95, duration: 420 });
    ctx.enter(num && num.g, { kind: 'fade', delay: t3 * 0.92, duration: 320 });
  }
});
