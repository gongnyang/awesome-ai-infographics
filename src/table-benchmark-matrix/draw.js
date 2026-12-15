/* 시험별 모델 성능: 모델(줄) × 시험(열). 열마다 같은 척도의 가는 점 띠(축 끝값은 맨 아래 줄에 표기)와 오른쪽 정렬 점수.
   비강조 점은 옅은 잉크, 우리 모델 줄 점은 짙은 잉크, 시험별 최고점은 흰 고리 + 심(viz-node/viz-core).
   강조는 한 곳: 우리 모델의 가장 높은 점수 칸. 그 점 자리를 강조 캡슐로 바꾸고 캡슐 안에 점수. 우리 줄은 흰 면 상자로 띄움. 킷 v1.4
   8줄 상한, 넘으면 「외 n개」 */
VIZ.define({
  fields: { models: 'list', tests: 'list', scores: 'list', ours: 'text?', headers: 'any?', digits: 'num?' },
  draw(ctx, d) {
    const tests = d.tests.slice(0, 6);
    if (!tests.length || !d.models.length) return ctx.empty('평가 항목이 없음');
    const rows = d.models.slice(0, 8), moreN = d.models.length - rows.length;
    const { W, H } = ctx;
    const val = (i, j) => { const v = d.scores[i] && d.scores[i][j]; return typeof v === 'number' && isFinite(v) ? v : null; };
    const prec = Math.min(4, Math.max(0, Math.trunc(d.digits || 0)));
    const nf = new Intl.NumberFormat('ko-KR', { minimumFractionDigits: prec, maximumFractionDigits: prec });
    const fmt = (v) => (v === null ? '미측정' : nf.format(v));
    const peak = tests.map((_, j) => { const vs = d.models.map((_, i) => val(i, j)).filter((v) => v !== null); return vs.length ? Math.max(...vs) : null; });
    const ours = rows.indexOf(d.ours);
    let best = -1;
    if (ours >= 0) tests.forEach((_, j) => { const v = val(ours, j); if (v !== null && (best < 0 || v > val(ours, best))) best = j; });
    const flat = [];
    rows.forEach((_, i) => tests.forEach((_, j) => { const v = val(i, j); if (v !== null) flat.push(v); }));
    if (!flat.length) return ctx.empty('점수가 없음');
    // 척도: 가장 낮은 점수 아래 정수 ~ 최고 점수 위(100점 만점이면 100)
    let lo = Math.floor(Math.min(...flat)) - 1, hi = Math.max(...flat) <= 100 && Math.max(...flat) > 50 ? 100 : Math.ceil(Math.max(...flat)) + 1;
    if (hi - lo < 2) { lo -= 1; hi += 1; }

    const h = d.headers || {};
    const lof = ctx.fs(14);
    const n = rows.length, T = tests.length;
    const headH = Math.max(36, Math.min(56, H * 0.11));
    const axisH = Math.max(30, Math.min(46, H * 0.085));
    const moreH = moreN ? 26 : 0;
    const rowH = (H - headH - axisH - moreH) / n;
    const f = Math.max(lof, Math.min(ctx.fs(22), rowH * 0.36, W / 42));
    const M = (s, st) => ctx.measure(String(s), st);
    const fit = (s, w, size, cls, weight) => { let z = size; while (z > lof && M(s, { size: z, cls, weight }) > w) z -= 0.5; return z; };
    const nameW = Math.max(M('가나다라마', { size: f, cls: 'viz-label' }), Math.min(W * 0.22, Math.max(...rows.map((m) => M(m, { size: f, cls: 'viz-label', weight: 700 }))))) + f;
    const colW = (W - nameW) / T;
    const valW = Math.max(...flat.map((v) => M(fmt(v), { size: f, cls: 'viz-value', weight: 700 }))) + f * 0.4;
    const gap = f * 0.9;
    const colGap = f * 1.3;
    const stripW = Math.max(f * 2, colW - valW - gap - colGap);
    const cx0 = (j) => nameW + colW * j;                        // 열 왼쪽 끝
    const vx = (j) => cx0(j) + valW;                             // 점수 오른쪽 끝(띠 왼쪽)
    const sx = (j) => vx(j) + gap;                               // 띠 왼쪽 끝
    const xv = (j, v) => sx(j) + (stripW * (v - lo)) / (hi - lo);
    const yOf = (i) => headH + rowH * i;
    const dotR = Math.max(3.5, Math.min(rowH * 0.13, f * 0.3));

    const heads = [], hairs = [], marks = [], late = [];
    const hy = headH * 0.5, hs = Math.max(lof, f * 0.8);
    heads.push(ctx.text(ctx.svg, h.model || '모델', { x: 0, y: hy, size: hs, cls: 'viz-tick', maxW: nameW - 6, keep: false }));
    tests.forEach((t, j) => heads.push(ctx.text(ctx.svg, t, { x: cx0(j) + f * 0.3, y: hy, size: fit(t, colW - gap, Math.max(lof, f * 0.92), 'viz-label', 650), cls: 'viz-label bm-test', weight: 650, maxW: colW - gap, keep: false })));
    const hairAt = (y) => hairs.push(ctx.el('line', { class: 'viz-hair', x1: 0, x2: W, y1: Math.round(y) + 0.5, y2: Math.round(y) + 0.5 }));
    hairAt(headH);
    for (let i = 1; i < n; i++) if (!(ours >= 0 && (i === ours || i - 1 === ours))) hairAt(yOf(i));
    if (ours !== n - 1) hairAt(yOf(n));

    let lift = null;
    if (ours >= 0) {
      const ins = Math.max(2, rowH * 0.06);
      lift = ctx.el('rect', { class: 'viz-box is-lift', x: 0.5, y: yOf(ours) + ins, width: W - 1, height: rowH - ins * 2, rx: Math.min(12, rowH / 5) });
    }
    // 띠 바탕: 열마다 줄을 관통하는 옅은 세로 눈금(척도 가운데 값) 대신, 줄마다 가는 선
    let face = null, num = null;
    rows.forEach((m, i) => {
      const cy = yOf(i) + rowH / 2, isO = i === ours;
      late.push(ctx.text(ctx.svg, m, { x: f * 0.5 * (isO ? 1 : 0), y: cy, size: fit(m, nameW - f * 0.6, f, 'viz-label', isO ? 750 : 500), cls: isO ? 'viz-label bm-strong' : 'viz-label', weight: isO ? 750 : null, maxW: nameW - f * 0.6, keep: false }));
      tests.forEach((_, j) => {
        const v = val(i, j);
        marks.push(ctx.el('line', { class: 'viz-hair bm-track', x1: sx(j), x2: sx(j) + stripW, y1: cy, y2: cy }));
        if (v === null) { late.push(ctx.text(ctx.svg, '미측정', { x: vx(j), y: cy, size: Math.max(lof, f * 0.8), cls: 'viz-tick', anchor: 'end', keep: false })); return; }
        const x = xv(j, v), isPeak = v === peak[j];
        if (isO && j === best) {
          // 강조: 점 자리를 강조 캡슐로. 캡슐 안 점수, 오른쪽 점수 칸은 비움
          const s = fmt(v);
          const bh = Math.min(rowH * 0.66, f * 1.95);
          const ns = Math.min(f * 1.32, bh * 0.66);
          const bw = M(s, { size: ns, cls: 'viz-num' }) + bh * 0.9 + (isPeak ? bh * 0.42 : 0);
          const right = Math.max(sx(j) + bw, x + bh * 0.48), left = right - bw;  // 캡슐 오른쪽 끝 점이 값 자리
          const box = { x: left, y: cy - bh / 2, w: right - left, h: bh, r: bh / 2 };
          marks.push(ctx.el('line', { class: 'bm-reach', x1: sx(j), x2: left + bh / 2, y1: cy, y2: cy }));
          face = ctx.focusFill(ctx.svg, box, { dir: 'x' });
          num = ctx.numberIn(ctx.svg, { box: { x: box.x + bh * 0.25, y: box.y, w: box.w - bh * 0.5 - (isPeak ? bh * 0.42 : 0), h: box.h }, value: s, on: face, align: 'center', out: 'none', min: lof, max: ns });
          if (!num.g) num = { g: ctx.text(ctx.svg, s, { x: box.x + box.w / 2, y: cy, size: ns * 0.8, cls: 'viz-in-value ' + ctx.onClass(face, box.x + box.w / 2, cy), anchor: 'middle', keep: false }) };
          if (isPeak) marks.push(ctx.el('circle', { class: 'viz-on-dot', cx: box.x + box.w - bh * 0.48, cy, r: dotR * 0.7 }));
          return;
        }
        if (isPeak) {
          marks.push(ctx.el('circle', { class: 'viz-node', cx: x, cy, r: dotR * 1.55 }));
          marks.push(ctx.el('circle', { class: 'viz-core', cx: x, cy, r: dotR * 0.66 }));
        } else marks.push(ctx.el('circle', { class: 'bm-dot' + (isO ? ' is-ours' : ''), cx: x, cy, r: dotR }));
        late.push(ctx.text(ctx.svg, fmt(v), { x: vx(j), y: cy, size: f, cls: isPeak || isO ? 'viz-value bm-strong' : 'viz-value bm-soft', weight: isPeak || isO ? 700 : 500, anchor: 'end', keep: false }));
      });
    });
    if (lift) hairs.forEach((x) => ctx.svg.insertBefore(x, lift));

    // 축 줄: 열마다 척도 끝값, 왼쪽에 범례(고리 = 시험별 최고점)
    const ay = H - moreH - axisH * 0.5, as = Math.max(lof, f * 0.72);
    const uS = h.unit === undefined ? '점' : h.unit;
    const bothFit = M(String(lo), { size: as, cls: 'viz-tick' }) + M(String(hi) + uS, { size: as, cls: 'viz-tick' }) + as < stripW;
    const hiFit = M(String(hi) + uS, { size: as, cls: 'viz-tick' }) < stripW + colGap * 0.6;
    const tickVals = bothFit ? [lo, hi] : hiFit ? [hi] : [];
    tests.forEach((_, j) => {
      tickVals.forEach((t) => { const k = t === hi ? 1 : 0;
        heads.push(ctx.el('line', { class: 'viz-hair', x1: xv(j, t), x2: xv(j, t), y1: yOf(n) + 2, y2: yOf(n) + 7 }));
        heads.push(ctx.text(ctx.svg, String(t) + (k ? (h.unit === undefined ? '점' : h.unit) : ''), { x: xv(j, t), y: ay + 2, size: as, cls: 'viz-tick', anchor: k ? 'end' : 'start', keep: false }));
      });
    });
    // 범례: 머리 줄 오른쪽 끝
    const lg = h.best || '시험별 최고점', lgW = Math.min(W * 0.3, M(lg, { size: as, cls: 'viz-tick' }));
    const lastHead = cx0(T - 1) + f * 0.3 + M(tests[T - 1], { size: Math.max(lof, f * 0.92), cls: 'viz-label', weight: 650 }) + f;
    const inHead = W - lgW - dotR * 4 > lastHead;
    const ly = inHead ? hy : ay + 2;
    const lx = inHead ? W - lgW - dotR * 2.4 : dotR * 1.4;
    heads.push(ctx.el('circle', { class: 'viz-node', cx: lx, cy: ly, r: dotR * 1.3 }));
    heads.push(ctx.el('circle', { class: 'viz-core', cx: lx, cy: ly, r: dotR * 0.55 }));
    if (inHead) heads.push(ctx.text(ctx.svg, lg, { x: W, y: ly, size: as, cls: 'viz-tick', anchor: 'end', maxW: lgW, keep: false }));
    else heads.push(ctx.text(ctx.svg, lg, { x: lx + dotR * 2, y: ly, size: as, cls: 'viz-tick', maxW: nameW - lx - dotR * 2.2, lines: 2, keep: false }));
    if (moreN) heads.push(ctx.text(ctx.svg, '외 ' + moreN + '개', { x: 0, y: H - moreH / 2, size: as, cls: 'viz-tick', keep: false }));

    ctx.enter(hairs, { kind: 'fade', duration: 400 });
    if (lift) ctx.enter(lift, { kind: 'fade', delay: 60, duration: 400 });
    const t0 = face ? ctx.enter(face, { kind: 'fade', delay: 140, duration: 450 }) : 0;
    if (num && num.g) ctx.enter(num.g, { kind: 'fade', delay: t0, duration: 400 });
    ctx.enter(marks, { kind: 'fade', delay: 200, stagger: 8, duration: 320 });
    ctx.enter(heads.concat(late), { kind: 'fade', delay: 160, duration: 420 });
  }
});
