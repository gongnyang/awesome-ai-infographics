/* 검증 곡선(정밀 표식): 매개변수(나무 깊이)마다 학습 정확도(점선)와 검증 정확도(실선, 흰 고리 마디) 두 곡선.
   깊이마다 두 점 사이를 가는 캡슐(옅은 톤 + 1px 테)로 이어 차이가 커지는 모습(과적합)을 보임.
   검증 정확도가 가장 높은 깊이만 강조: 정점에서 아래로 내려오는 줄기와 바닥 받침이 한 몸인 표식, 받침 안에 최고 검증 정확도.
   양옆 바닥에 덜 맞춤·지나치게 맞춤 구간 이름. 곡선 이름은 오른쪽 끝. 바탕 모눈 없음. 킷 v1.4 */
VIZ.define({
  schema: { rows: { min: 2, max: 20, row: { depth: 'num', train: 'num', valid: 'num' } } },
  fields: { xName: 'text?', xTag: 'text?', trainName: 'text?', validName: 'text?', bestName: 'text?', lowName: 'text?', highName: 'text?' },
  draw(ctx, d) {
    const { W, H } = ctx;
    const str = (v, k) => (v === undefined || v === null ? k : String(v));
    const rows = d.rows.filter((r) => isFinite(r.depth) && isFinite(r.train) && isFinite(r.valid))
      .sort((a, b) => a.depth - b.depth);
    const n = rows.length;
    if (n < 2) return ctx.empty('깊이가 다른 점이 2개 이상 필요함');
    const unit = d.unit === undefined ? '%' : String(d.unit);
    const f = ctx.fs(16), ft = ctx.fs(14);
    const narrow = W < 620, tiny = W < 460;
    const mw = (s, size, cls) => (s ? ctx.measure(s, { size, cls }) : 0);
    const v1 = (v) => ctx.fmt(v, { unit: false, digits: 1 });

    // 최고 검증 정확도(동점이면 얕은 깊이)
    let bi = 0;
    rows.forEach((r, k) => { if (r.valid > rows[bi].valid) bi = k; });
    const best = rows[bi], last = rows[n - 1];

    // 오른쪽 곡선 이름 칸
    const nm = [
      { name: str(d.trainName, '학습 정확도'), tag: 'train', v: last.train, dash: true },
      { name: str(d.validName, '검증 정확도'), tag: 'validation', v: last.valid, dash: false }
    ];
    const lineTxt = (o) => (narrow ? o.name : `${o.name} ${v1(o.v)}${unit}`);
    const RM = Math.min(Math.max(...nm.map((o) => Math.max(mw(lineTxt(o), f, 'viz-label'), narrow ? 0 : mw(o.tag, ft, 'viz-tick')))) + f * 0.9, W * (narrow ? 0.32 : 0.25));

    // 세로 범위: 바닥은 받침 자리를 위해 아래로 여유
    const lo0 = Math.min(...rows.map((r) => Math.min(r.train, r.valid)));
    const hi0 = Math.max(...rows.map((r) => Math.max(r.train, r.valid)));
    const span = Math.max(hi0 - lo0, 1);
    const T = ctx.ticks(lo0 - span * 0.42, hi0, tiny ? 3 : 4);
    const yHi = unit === '%' && hi0 <= 100 && T.hi > 100 ? 100 : T.hi, yLo = T.lo;
    const yt = T.values.filter((v) => v <= yHi + 1e-9 && v >= yLo - 1e-9);
    const tickTxt = (v) => v1(v) + (unit.length <= 2 ? unit : '');
    const LM = Math.max(...yt.map((v) => mw(tickTxt(v), ft, 'viz-tick'))) + ft * 0.7;
    const xNameOn = !tiny && H > f * 13;
    const BM = ft * 1.8 + (xNameOn ? ft * 1.4 : 0);
    const x0 = LM, x1 = W - RM, y0 = f * 0.7, y1 = H - BM;
    const pad = Math.min((x1 - x0) / (n * 2.2), f * 1.6);
    const X = ctx.linear([rows[0].depth, last.depth], [x0 + pad, x1 - f * 0.4]);
    const Y = ctx.linear([yLo, yHi], [y1, y0]);
    const svg = ctx.svg;

    // 눈금(모눈 없음)
    const gAx = ctx.el('g');
    yt.forEach((v) => ctx.text(gAx, tickTxt(v), { x: LM - ft * 0.5, y: Y(v), size: ft, cls: 'viz-tick', anchor: 'end' }));
    // 눈금 글자: 고른 깊이·끝 먼저, 겹치면 건너뜀
    const placed = [];
    const order = [bi, n - 1, 0].concat(rows.map((_, k) => k)).filter((k, i, a) => a.indexOf(k) === i);
    order.forEach((k) => {
      const s = v1(rows[k].depth), w = mw(s, ft, 'viz-tick'), cx = X(rows[k].depth);
      const l = cx - w / 2 - ft * 0.4, r = cx + w / 2 + ft * 0.4;
      if (placed.some((p) => l < p[1] && r > p[0])) return;
      placed.push([l, r]);
      ctx.text(gAx, s, { x: cx, y: y1 + ft * 0.95, size: ft, cls: 'viz-tick' + (k === bi ? ' is-focus' : ''), anchor: 'middle' });
    });
    ctx.el('line', { class: 'viz-axis', x1: x0, x2: x1, y1, y2: y1 }, gAx);
    if (xNameOn) {
      const xn = str(d.xName, '나무 깊이'), xt = str(d.xTag, 'max_depth');
      const t = ctx.text(gAx, xn, { x: x0, y: H - ft * 0.6, size: ft, cls: 'viz-label', maxW: (x1 - x0) * 0.7 });
      if (xt && t.vizW + ft * 0.5 + mw(xt, ft, 'viz-tick viz-mono') < x1 - x0) ctx.text(gAx, xt, { x: x0 + t.vizW + ft * 0.5, y: H - ft * 0.6, size: ft, cls: 'viz-tick viz-mono' });
    }

    // 깊이마다 학습·검증 사이 가는 캡슐(차이)
    const capW = ctx.clamp(f * 0.55, 6, 11);
    const gCap = ctx.el('g');
    rows.forEach((r, k) => {
      if (k === bi) return;
      const ya = Y(Math.max(r.train, r.valid)), yb = Y(Math.min(r.train, r.valid));
      const h = Math.max(yb - ya, 0) + capW;
      ctx.el('rect', { class: 'viz-cap', x: X(r.depth) - capW / 2, y: ya - capW / 2, width: capW, height: h, rx: capW / 2 }, gCap);
    });

    // 강조: 정점 줄기 + 바닥 받침
    const bx = X(best.depth), by = Y(best.valid);
    const stW = ctx.clamp(f * 0.75, 9, 16);
    // 받침 폭: 받침 위 곡선(검증) 아래 빈 자리 안
    const valAt = (x) => {
      if (x <= X(rows[0].depth)) return rows[0].valid;
      if (x >= X(last.depth)) return last.valid;
      let k = rows.findIndex((r) => X(r.depth) >= x);
      const a = rows[k - 1], b = rows[k], t = ctx.div(x - X(a.depth), X(b.depth) - X(a.depth));
      return a.valid * (1 - t) + b.valid * t;
    };
    const pBot = y1 - ft * 0.35;
    let pw = Math.min(Math.max(f * 9.5, (x1 - x0) * 0.36), x1 - x0 - f);
    let ph = Math.min(Math.max(f * 4.2, (y1 - y0) * 0.34), (y1 - y0) * 0.44);
    const fitTop = (px, w) => { let m = -Infinity; for (let q = 0; q <= 16; q++) m = Math.max(m, Y(valAt(px + w * q / 16))); return m; };
    let px = ctx.clamp(bx - pw / 2, x0 + 2, x1 - pw);
    while (pw > f * 7 && fitTop(px, pw) + f * 0.7 > pBot - ph) { pw -= f * 0.5; px = ctx.clamp(bx - pw / 2, x0 + 2, x1 - pw); }
    const room = pBot - (fitTop(px, pw) + f * 0.7);
    if (room < ph) ph = Math.max(room, f * 2.6);
    const plinth = { x: px, y: pBot - ph, w: pw, h: ph };
    const ty0 = Y(best.train);
    const stem = { x: bx - stW / 2, y: ty0 - stW / 2, w: stW, h: plinth.y - ty0 + stW / 2 };
    const face = ctx.focusFill(svg, { stem, plinth, side: 'bottom', r: 14, fillet: 10 }, { dir: 'y' });
    ctx.el('circle', { class: 'viz-on-dot', cx: bx, cy: by, r: stW * 0.26 }, face);
    ctx.el('circle', { class: 'viz-on-dot', cx: bx, cy: ty0, r: stW * 0.2 }, face).style.opacity = '.7';

    // 곡선: 학습 점선, 검증 실선 + 흰 고리
    const path = (key) => rows.map((r, k) => `${k ? 'L' : 'M'}${X(r.depth)},${Y(r[key])}`).join(' ');
    const lTr = ctx.el('path', { class: 'viz-pipe r2 is-dash', d: path('train') });
    lTr.style.strokeWidth = '2px';
    const lVa = ctx.el('path', { class: 'viz-pipe r1', d: path('valid') });
    lVa.style.strokeWidth = '2.5px';
    const dots = [];
    const nr = Math.max(3.5, f * 0.3);
    rows.forEach((r, k) => {
      const g = ctx.el('g');
      if (k !== bi) {
        ctx.el('circle', { class: 'viz-node', cx: X(r.depth), cy: Y(r.valid), r: nr }, g);
        ctx.el('circle', { class: 'viz-core', cx: X(r.depth), cy: Y(r.valid), r: nr * 0.45 }, g);
        const t = ctx.el('circle', { cx: X(r.depth), cy: Y(r.train), r: nr * 0.55 }, g);
        t.style.fill = 'var(--ink-ramp-3)';
      }
      dots.push(g);
    });
    svg.appendChild(face);

    // 받침 안 숫자
    const opt = { box: face.vizPlinth, value: best.valid, digits: 1, unit, on: face, out: 'none', kind: 'diagram', align: 'center' };
    let num = ctx.numberIn(svg, { ...opt, label: str(d.bestName, '최고 검증 정확도'), sub: `${str(d.xName, '나무 깊이')} ${v1(best.depth)} · 학습 ${v1(best.train)}${unit}` });
    if (num.g && (num.dropped || []).includes('label')) { num.g.remove(); num = ctx.numberIn(svg, { ...opt, label: str(d.bestName, '최고 검증 정확도'), shrink: false }); }
    if (!num.g) num = ctx.numberIn(svg, { ...opt, min: ctx.fs(20) });

    // 바닥 구간 이름: 받침 왼쪽·오른쪽 빈 자리
    const gZone = ctx.el('g');
    if (!tiny) {
      const zl = str(d.lowName, '과소적합 underfit'), zh = str(d.highName, '과적합 overfit');
      const zy = pBot - ft * 0.6;
      const lw = plinth.x - x0 - f * 0.8, rw = x1 - (plinth.x + plinth.w) - f * 0.8;
      // 자리가 모자라면 영어 꼬리를 뗀 짧은 꼴
      const fitTxt = (s, w) => { const k = s.replace(/\s*[A-Za-z_]+\s*(?=→|$)/, ' ').trim(); return [s, k, k.replace(/[←→]/g, '').trim()].find((c) => mw(c, ft, 'viz-tick') <= w) || ''; };
      const tl = fitTxt('← ' + zl, lw), tr = fitTxt(zh + ' →', rw);
      if (tl && bi > 0) ctx.text(gZone, tl, { x: plinth.x - f * 0.6, y: zy, size: ft, cls: 'viz-tick', anchor: 'end', keep: false });
      if (tr && bi < n - 1) ctx.text(gZone, tr, { x: plinth.x + plinth.w + f * 0.6, y: zy, size: ft, cls: 'viz-tick', anchor: 'start', keep: false });
    }

    // 곡선 이름(오른쪽 끝, 겹치면 벌림)
    const gName = ctx.el('g');
    const lab = nm.map((o, i) => ({ ...o, y: Y(i === 0 ? last.train : last.valid) }));
    const need = f * 1.2 + (narrow ? 0 : ft * 1.2);
    if (lab[1].y - lab[0].y < need) { const mid = (lab[0].y + lab[1].y) / 2; lab[0].y = mid - need / 2; lab[1].y = mid + need / 2; }
    const yMin = f * 0.6, yMax = y1 - (narrow ? f * 0.6 : ft * 1.8);
    lab[0].y = ctx.clamp(lab[0].y, yMin, yMax - need);
    lab[1].y = ctx.clamp(Math.max(lab[1].y, lab[0].y + need), yMin + need, yMax);
    lab.forEach((o) => {
      const lx = x1 + f * 0.5;
      const yy = o.y;
      ctx.text(gName, lineTxt(o), { x: lx, y: yy, size: f, cls: 'viz-label', maxW: RM - f * 0.5 });
      if (!narrow) ctx.text(gName, o.tag, { x: lx, y: yy + f * 1.05, size: ft, cls: 'viz-tick viz-mono', maxW: RM - f * 0.5 });
    });

    // 겹 순서
    [gAx, gCap, gZone, lTr, lVa].concat(dots, [face, num && num.g, gName]).forEach((el) => { if (el) svg.appendChild(el); });

    // 등장: 눈금 → 캡슐 → 곡선 → 강조 → 숫자
    const t0 = ctx.enter(gAx, { kind: 'fade', delay: 40, duration: 300 });
    const t1 = ctx.enter([lTr, lVa], { kind: 'draw', delay: t0 * 0.6, duration: 650 });
    ctx.enter([gCap, gZone, gName].concat(dots), { kind: 'fade', delay: t1 * 0.75, duration: 320 });
    const t2 = ctx.enter(face, { kind: 'grow', axis: 'y', delay: t1 * 0.9, duration: 420 });
    ctx.enter(num && num.g, { kind: 'fade', delay: t2 * 0.92, duration: 320 });
  }
});
