/* 오차 막대와 신뢰구간: 집단마다 신뢰구간을 가는 캡슐(옅은 톤 + 1px 테, 하한-상한)로, 평균을 캡슐을 가로지르는 남색 선 + 흰 고리 마디로 그림.
   구간이 서로 겹치지 않는 쌍 하나(pair 또는 빈틈이 가장 큰 쌍)를 골라 평균이 높은 쪽 구간만 강조 줄기로 칠하고,
   그 줄기 위 끝에 숫자 받침을 붙여 두 평균의 차를 넣음. 강조 줄기에도 평균 선(면 위는 밝은 선, 바깥은 남색)을 그음.
   낮은 쪽 구간 위 끝에서 점선을 그어 두 구간 사이 빈틈을 보이고, 빈틈은 줄기 아래 점선 토막과 작은 글로 적음. 킷 v1.4 */
VIZ.define({
  schema: { rows: { min: 2, max: 8, row: { label: 'text', mean: 'num', lo: 'num', hi: 'num', n: 'num?' } } },
  fields: { pair: 'list?', yLabel: 'text?', diffLabel: 'text?', gapText: 'text?', nLabel: 'text?' },
  draw(ctx, d) {
    const { W, H } = ctx;
    const fs = ctx.fs(15), ns = ctx.fs(16);
    const unit = d.unit === undefined ? '' : String(d.unit);
    const rows = d.rows.map((r) => {
      const lo = Math.min(r.lo, r.hi), hi = Math.max(r.lo, r.hi);
      return { label: r.label, n: r.n, lo, hi, mean: ctx.clamp(r.mean, lo, hi) };
    });
    const n = rows.length;
    if (n < 2) { ctx.empty('집단이 둘보다 적음'); return; }

    // 쌍 고르기: pair 이름 두 개 → 구간이 겹치지 않는 쌍 중 빈틈이 가장 큰 쌍 → 평균 차가 가장 큰 쌍
    const gapOf = (i, j) => { const a = rows[i], b = rows[j]; return a.mean <= b.mean ? b.lo - a.hi : a.lo - b.hi; };
    let pi = -1, pj = -1;
    if (Array.isArray(d.pair) && d.pair.length >= 2) {
      pi = rows.findIndex((r) => r.label === String(d.pair[0]));
      pj = rows.findIndex((r) => r.label === String(d.pair[1]));
      if (pi === pj) pj = -1;
    }
    if (pi < 0 || pj < 0) {
      let best = null;
      for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
        const g = gapOf(i, j), md = Math.abs(rows[i].mean - rows[j].mean);
        const k = g > 0 ? 1 : 0, sc = g > 0 ? g : md;
        if (!best || k > best.k || (k === best.k && sc > best.sc)) best = { i, j, k, sc };
      }
      pi = best.i; pj = best.j;
    }
    const fi = rows[pi].mean >= rows[pj].mean ? pi : pj;   // 높은 쪽: 강조 줄기
    const si = fi === pi ? pj : pi;                          // 낮은 쪽: 비교 대상
    const F = rows[fi], S = rows[si];
    const gap = F.lo - S.hi, diff = F.mean - S.mean;

    // 값 범위와 판 나눔: 위 세로 축 이름 줄, 왼쪽 눈금 열, 아래 이름 줄
    const all = rows.flatMap((r) => [r.lo, r.hi]);
    let [vlo, vhi] = ctx.extent(all);
    const padV = (vhi - vlo) * 0.04; vlo -= padV; vhi += padV;
    const ty = ctx.ticks(vlo, vhi, 5);
    const tv = ty.values.filter((v) => v >= vlo - 1e-9 && v <= vhi + 1e-9);
    const tf = (v) => ctx.fmt(v, { unit: false, digits: 1 });
    const yTickW = Math.max(...tv.map((v) => ctx.measure(tf(v), { size: fs, cls: 'viz-tick' })), fs) + fs * 0.7;
    const headH = d.yLabel ? fs * 2 : fs * 0.6;
    const hasN = rows.some((r) => typeof r.n === 'number' && isFinite(r.n));
    const x0 = yTickW, x1 = W - fs * 0.3;
    const bandW = (x1 - x0) / n;
    const cxOf = (i) => x0 + bandW * (i + 0.5);
    const nameMax = Math.max(...rows.map((r) => ctx.measure(r.label, { size: ns, cls: 'viz-label' })));
    const twoLine = nameMax > bandW - fs * 0.6;
    const nameH = ns * (twoLine ? 2.5 : 1.35) + (hasN ? fs * 1.35 : 0) + fs * 0.6;
    const y0 = H - nameH;

    // 숫자 받침: 강조 줄기 위 끝(상한)에 붙음. 받침 높이만큼 위 자리를 비워 두도록 값 축 위 끝을 내림
    const plH = ctx.clamp(H * 0.29, fs * 3.4, fs * 11);
    const plW = Math.min(bandW * 0.94, fs * 17);
    const kF = ctx.div(F.hi - vlo, vhi - vlo) || 1;
    const y1 = Math.max(headH, y0 - (y0 - headH - plH - fs * 0.3) / kF);
    const Y = ctx.linear([vlo, vhi], [y0, y1]);
    const v = (x) => ctx.fmt(x, { unit, digits: 1 });

    const capW = ctx.clamp(bandW * 0.1, 9, 16), stemW = ctx.clamp(bandW * 0.13, 12, 22);
    const geo = rows.map((r, i) => {
      const cx = cxOf(i), w = i === fi ? stemW : capW;
      const yt = Y(r.hi), yb = Y(r.lo);
      return { cx, w, x: cx - w / 2, yt, yb, h: Math.max(w, yb - yt), ym: Y(r.mean) };
    });
    const gF = geo[fi], gS = geo[si];

    const back = [], caps = [], means = [], late = [];
    // 빈틈 점선: 낮은 쪽 구간 위 끝 높이에서 강조 줄기 너머까지
    const refY = Y(S.hi);
    if (gap > 0) {
      const ra = si < fi ? gS.cx + gS.w : gS.cx - gS.w, rb = si < fi ? gF.cx + gF.w * 1.4 : gF.cx - gF.w * 1.4;
      const ref = ctx.el('line', { class: 'viz-pipe r3 is-dash', x1: Math.min(ra, rb), y1: refY, x2: Math.max(ra, rb), y2: refY });
      ref.style.strokeWidth = '1.25px';
      back.push(ref);
      // 줄기 아래 끝에서 점선까지: 빈틈 토막
      const gl = ctx.el('line', { class: 'viz-pipe r2 is-dash', x1: gF.cx, y1: refY, x2: gF.cx, y2: gF.yb });
      gl.style.strokeWidth = '1.5px';
      back.push(gl);
    }

    // 비강조 구간: 가는 캡슐
    rows.forEach((r, i) => {
      if (i === fi) return;
      const g = geo[i];
      const c = ctx.el('rect', { class: 'viz-cap', x: g.x, y: g.yt, width: g.w, height: g.h, rx: g.w / 2 });
      if (i === si) c.style.stroke = 'var(--ink-ramp-3)';
      caps.push(c);
    });

    // 강조: 구간 줄기 + 위 끝 받침(한 몸)
    let plx = gF.cx - plW / 2;
    plx = ctx.clamp(plx, x0 + 2, x1 - plW);
    plx = Math.min(plx, gF.x - 6); plx = Math.max(plx, gF.x + gF.w + 6 - plW);
    const plinth = { x: plx, y: gF.yt - plH, w: plW, h: plH };
    const face = ctx.focusFill(ctx.svg, { stem: { x: gF.x, y: gF.yt, w: gF.w, h: gF.h }, plinth, side: 'top', r: 14, fillet: 10 }, { dir: 'y' });
    const label = d.diffLabel === undefined ? '평균 차' : d.diffLabel;
    let num = ctx.numberIn(ctx.svg, { box: face.vizPlinth, value: diff, unit, digits: 1, sign: true, on: face, out: 'none', align: 'center', label: label || undefined, sub: `${S.label}보다`, labelMaxW: plW - fs, shrink: true });
    if (!num.g) num = ctx.numberIn(ctx.svg, { box: face.vizPlinth, value: diff, unit, digits: 1, sign: true, on: face, out: 'none', shrink: true, min: ctx.fs(18) });

    // 평균: 캡슐을 가로지르는 남색 선 + 흰 고리 마디. 강조 줄기는 바깥 선 + 면 위 밝은 선과 점
    rows.forEach((r, i) => {
      const g = geo[i];
      const ext = g.w * 0.9 + fs * 0.25;
      if (i === fi) {
        const outL = ctx.el('line', { class: 'viz-pipe r1', x1: g.x - ext * 0.8, y1: g.ym, x2: g.x + g.w + ext * 0.8, y2: g.ym });
        outL.style.strokeWidth = '2.5px';
        means.push(outL);
        const onL = ctx.el('line', { class: 'viz-on-line', x1: g.x + 1, y1: g.ym, x2: g.x + g.w - 1, y2: g.ym });
        onL.style.strokeOpacity = '1'; onL.style.strokeWidth = '2.5px';
        means.push(onL);
        means.push(ctx.el('circle', { class: 'viz-on-dot', cx: g.cx, cy: g.ym, r: g.w * 0.22 }));
        // 평균 값: 줄기 오른쪽(자리 있을 때)
        const s = v(r.mean), tw = ctx.measure(s, { size: fs, cls: 'viz-value' });
        const lx = g.x + g.w + ext * 0.8 + fs * 0.35;
        if (lx + tw <= Math.min(x1, cxOf(i) + bandW / 2 + (i + 1 < n ? -geo[i + 1].w : bandW / 2))) late.push(ctx.text(ctx.svg, s, { x: lx, y: g.ym, size: fs, cls: 'viz-value', keep: false }));
      } else {
        const ln = ctx.el('line', { class: 'viz-pipe r1', x1: g.cx - ext, y1: g.ym, x2: g.cx + ext, y2: g.ym });
        ln.style.strokeWidth = '2px';
        means.push(ln);
        const nd = ctx.el('g');
        ctx.el('circle', { class: 'viz-node', cx: g.cx, cy: g.ym, r: g.w * 0.62 }, nd);
        ctx.el('circle', { class: 'viz-core', cx: g.cx, cy: g.ym, r: g.w * 0.62 * 0.42 }, nd);
        means.push(nd);
        const s = v(r.mean), tw = ctx.measure(s, { size: fs, cls: 'viz-value' });
        const lx = g.cx + ext + fs * 0.35;
        const nextX = i + 1 < n ? (i + 1 === fi ? Math.min(geo[i + 1].x - geo[i + 1].w, plinth.x) : geo[i + 1].x - fs * 0.6) : x1;
        const blocked = i + 1 === fi && g.ym > plinth.y && g.ym - fs * 0.7 < plinth.y + plinth.h && lx + tw > plinth.x;
        if (lx + tw <= nextX - 4 && !blocked) late.push(ctx.text(ctx.svg, s, { x: lx, y: g.ym, size: fs, cls: i === si ? 'viz-value is-focus' : 'viz-value', keep: false }));
      }
      // 이름(필요하면 두 줄)과 표본
      const ny = y0 + fs * 0.6 + ns * 0.6;
      late.push(ctx.text(ctx.svg, r.label, { x: g.cx, y: twoLine ? ny + ns * 0.55 : ny, size: ns, cls: i === fi || i === si ? 'viz-label is-focus' : 'viz-label', anchor: 'middle', maxW: bandW - fs * 0.4, lines: twoLine ? 2 : 1, lineHeight: 1.15, keep: false }));
      if (hasN && typeof r.n === 'number' && isFinite(r.n)) {
        const nl = d.nLabel === undefined ? 'n' : d.nLabel;
        late.push(ctx.text(ctx.svg, `${nl} ${ctx.fmt(r.n, { unit: false, digits: 0 })}`.trim(), { x: g.cx, y: ny + ns * (twoLine ? 2.1 : 0.95) + fs * 0.35, size: fs, cls: 'viz-tick', anchor: 'middle', maxW: bandW - fs * 0.4, keep: false }));
      }
    });

    // 빈틈 폭: 점선 토막 옆(자리 있을 때). 낮은 쪽 반대편에 적음
    if (gap > 0) {
      const gtxt = `${d.gapText === undefined ? '빈틈' : d.gapText} ${v(gap)}`.trim();
      const top = gF.yb, bot = refY, mid = (top + bot) / 2;
      const tw = ctx.measure(gtxt, { size: fs, cls: 'viz-ref-text' });
      const right = si < fi;
      const gx = right ? gF.cx + fs * 0.5 : gF.cx - fs * 0.5;
      const room = right ? x1 - gx : gx - x0;
      if (bot - top >= fs * 1.1 && tw <= room && tw <= bandW / 2 + bandW * 0.3) late.push(ctx.text(ctx.svg, gtxt, { x: gx, y: mid, size: fs, cls: 'viz-ref-text', anchor: right ? 'start' : 'end', keep: false }));
    }

    // 세로 눈금과 축(가는 선)
    // 눈금은 받침 자리까지 같은 간격으로 이어 그려 위가 비지 않게 함
    const vTop = vlo + (vhi - vlo) * (y0 - (headH + fs * 0.6)) / (y0 - y1);
    for (let t = tv[tv.length - 1] + ty.step; t <= vTop + 1e-9 && tv.length < 30; t += ty.step) tv.push(+t.toPrecision(12));
    const axis = ctx.el('path', { class: 'viz-axis', d: `M${x0} ${Y(Math.min(vTop, Math.max(vhi, tv[tv.length - 1])))}V${y0}H${x1}` });
    axis.style.fill = 'none';
    back.unshift(axis);
    let lastY = -1e9;
    tv.slice().reverse().forEach((t) => {
      const yy = Y(t);
      if (yy < lastY + fs * 1.3) return;
      lastY = yy;
      late.push(ctx.text(ctx.svg, tf(t), { x: x0 - fs * 0.5, y: yy, size: fs, cls: 'viz-tick', anchor: 'end', keep: false }));
    });
    if (d.yLabel) {
      const yl = ctx.measure(d.yLabel, { size: fs, cls: 'viz-label' });
      const clash = plinth.x < Math.min(yl, W * 0.6) + fs && plinth.y < fs * 1.4;
      if (!clash) late.push(ctx.text(ctx.svg, d.yLabel, { x: 0, y: fs * 0.7, size: fs, cls: 'viz-label', maxW: W * 0.6, keep: false }));
    }

    // 겹 순서: 축·점선 → 캡슐 → 강조 줄기·받침 → 평균 → 숫자 → 글자
    const svg = ctx.svg;
    back.concat(caps, [face], means, [num && num.g], late).forEach((el) => { if (el) svg.appendChild(el); });

    // 등장: 강조 줄기 → 숫자 → 캡슐 → 평균·글자
    const t0 = ctx.enter(face, { kind: 'grow', axis: 'y', origin: 'bottom', delay: 100, duration: 520 });
    ctx.enter(num && num.g, { kind: 'fade', delay: Math.max(0, t0 - 150), dy: 8, duration: 420 });
    const t1 = ctx.enter(caps, { kind: 'grow', axis: 'y', origin: 'center', delay: t0 - 250, stagger: 70, duration: 440 });
    ctx.enter(means, { kind: 'fade', delay: t1 - 250, stagger: 40, duration: 320 });
    ctx.enter(back.concat(late), { kind: 'fade', delay: t1 - 250, duration: 380 });
  }
});
