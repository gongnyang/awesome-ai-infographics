/* 꼬리 분위 상자(letter-value plot, Hofmann·Wickham·Kafadar 2017 꼴): 집단마다 가운데 50% 상자부터 바깥 분위로 갈수록
   낮아지는 상자를 겹쳐 그림. 상자 높이가 분위 깊이, 가로 끝이 그 분위의 값.
   비강조 상자는 흰 면 위에 남색 잉크를 단계별로 옅게 얹고 1px 테. 중앙값은 남색 선 + 흰 고리 마디.
   상단 꼬리(75 → 96.875 백분위)가 가장 긴 집단의 맨 바깥 위쪽 상자(93.75 → 96.875)를 강조 줄기로 칠하고,
   그 위에 받침을 붙여 96.875 백분위 값을 넣음. 다른 집단은 같은 자리 값을 꼬리 끝에 작게 적음. 킷 v1.4 */
VIZ.define({
  schema: { rows: { min: 1, max: 6, row: { label: 'text', n: 'num+', q: 'list' } } },
  fields: { axisLabel: 'text?', legendTitle: 'text?', tailLabel: 'text?' },
  draw(ctx, d) {
    const { W, H } = ctx;
    const rows = d.rows.filter((r) => Array.isArray(r.q) && r.q.length === 9 && r.q.every((v, i, a) => Number.isFinite(v) && (!i || v >= a[i - 1])));
    if (!rows.length) { ctx.empty('9개 분위 값이 필요함'); return; }
    const n = rows.length;
    const fs = ctx.fs(15), ls = ctx.fs(18);
    const unit = d.unit === undefined ? 'ms' : String(d.unit);
    const tail = (r) => r.q[8] - r.q[5];
    const fi = rows.reduce((b, r, i) => (tail(r) > tail(rows[b]) ? i : b), 0);
    const F = rows[fi];

    // 판 나눔: 위 범례 줄, 왼쪽 이름 열, 아래 눈금 줄
    const legH = fs * 2.4, axisH = fs * 2.7;
    const nameW = ctx.clamp(Math.max(...rows.map((r) => ctx.measure(r.label, { size: ls, cls: 'viz-label' }))) + fs * 1.4, fs * 5, W * 0.24);
    const lo = Math.min(...rows.map((r) => r.q[0])), hi = Math.max(...rows.map((r) => r.q[8]));
    const tk = ctx.ticks(lo, hi, 6);
    const tStart = Math.max(tk.lo, lo - (hi - lo) * 0.06);
    const x0 = nameW, x1 = W - fs * 0.6;
    // 받침 자리: 강조 꼬리 상자 왼쪽 끝에서 판 오른쪽 끝까지. 모자라면 값 축을 줄여 오른쪽에 자리를 냄
    const plW = Math.min(fs * 19, W * 0.42);
    const xs = x0 + fs * 0.4;
    const s0 = (x1 - xs) / Math.max(1e-9, hi - tStart);
    const sNeed = F.q[7] > tStart ? (W - plW - 1 - xs) / (F.q[7] - tStart) : s0;
    const sc = Math.max(s0 * 0.55, Math.min(s0, sNeed));
    const X = ctx.linear([tStart, Math.max(hi, tStart + 1)], [xs, xs + sc * Math.max(1, hi - tStart)]);
    const y0 = legH, y1 = H - axisH;
    const gap = (y1 - y0) / n;
    const hMax = Math.min(gap * 0.64, fs * 6.2);
    const LV = [1, 0.74, 0.52, 0.34];               // 단계별 상자 높이(가운데 50%가 1)
    const TONE = [36, 22, 13, 7];                     // 남색 잉크 얹는 양(%)
    const cyOf = (i) => y0 + gap * (i + 0.5);

    const back = [], boxes = [], meds = [], late = [];

    // 눈금: 아래 가는 축선 + 값
    const axis = ctx.el('line', { class: 'viz-axis', x1: x0, y1: y1 + fs * 0.4, x2: X(hi) + fs * 0.4, y2: y1 + fs * 0.4 });
    back.push(axis);
    const tv = tk.values.filter((t) => t >= tStart - 1e-9 && t <= hi + 1e-9 && X(t) <= W - fs);
    tv.forEach((t) => {
      const xx = X(t);
      back.push(ctx.el('line', { class: 'viz-hair', x1: xx, y1: y1 + fs * 0.4, x2: xx, y2: y1 + fs * 0.85 }));
      late.push(ctx.text(ctx.svg, ctx.fmt(t, { unit: false, digits: 0 }), { x: xx, y: y1 + fs * 1.6, size: fs, cls: 'viz-tick', anchor: 'middle', keep: false }));
    });
    const axl = d.axisLabel === undefined ? `응답 시간 ${unit}` : d.axisLabel;
    if (axl) {
      const aw = ctx.measure(axl, { size: fs, cls: 'viz-label' });
      const lastW = ctx.measure(ctx.fmt(tv[tv.length - 1], { unit: false, digits: 0 }), { size: fs, cls: 'viz-tick' });
      if (x0 - fs * 0.2 >= aw) late.push(ctx.text(ctx.svg, axl, { x: x0 - fs * 0.6, y: y1 + fs * 1.6, size: fs, cls: 'viz-label', anchor: 'end', keep: false }));
      else if (X(tv[tv.length - 1]) + lastW / 2 + aw + fs < W) late.push(ctx.text(ctx.svg, axl, { x: W, y: y1 + fs * 1.6, size: fs, cls: 'viz-label', anchor: 'end', keep: false }));
    }

    // 범례: 상자 단계가 덮는 요청 비율
    const cover = ['가운데 50%', '75%', '87.5%', '93.75%'];
    {
      const lt = d.legendTitle === undefined ? '상자가 덮는 요청' : d.legendTitle;
      let lx = x0 + fs * 0.4;
      const ly = fs * 0.9;
      if (lt) {
        late.push(ctx.text(ctx.svg, lt, { x: lx, y: ly, size: fs, cls: 'viz-label', keep: false }));
        lx += ctx.measure(lt, { size: fs, cls: 'viz-label' }) + fs * 0.9;
      }
      cover.forEach((s, k) => {
        const sh = fs * 1.05 * (0.5 + LV[k] * 0.5), sw = fs * 1.5;
        const tw = ctx.measure(s, { size: fs, cls: 'viz-tick' });
        if (lx + sw + fs * 0.4 + tw > W) return;
        const sq = ctx.el('rect', { class: 'viz-box', x: lx, y: ly - sh / 2, width: sw, height: sh, rx: 2 });
        sq.style.fill = `color-mix(in srgb, var(--ink-ramp-3) ${TONE[k] + 6}%, var(--box-fill))`;
        if (!k) sq.style.stroke = 'var(--ink-ramp-4)';
        late.push(sq);
        late.push(ctx.text(ctx.svg, s, { x: lx + sw + fs * 0.4, y: ly, size: fs, cls: 'viz-tick', keep: false }));
        lx += sw + fs * 0.4 + tw + fs * 1.1;
      });
    }

    // 강조 자리: 맨 바깥 위쪽 상자(93.75 → 96.875)
    const fcy = cyOf(fi), fh = Math.max(hMax * LV[3], fs * 1.2);
    const sx = X(F.q[7]), sw = Math.max(4, X(F.q[8]) - sx);
    const plH = ctx.clamp(gap * 0.5, fs * 3.6, fs * 5.2);
    let plx = Math.min(sx, W - plW - 1);
    const plinth = { x: plx, y: fcy - fh / 2 - plH, w: plW, h: plH };

    // 상자: 바깥 단계부터 그려 안쪽이 위에 옴
    rows.forEach((r, i) => {
      const cy = cyOf(i);
      for (let k = 3; k >= 0; k--) {
        const a = X(r.q[3 - k]), b = X(r.q[5 + k]);
        const h = hMax * LV[k];
        const bx = ctx.el('rect', { class: 'viz-box', x: a, y: cy - h / 2, width: Math.max(1, b - a), height: h, rx: Math.min(3, h / 4) });
        bx.style.fill = `color-mix(in srgb, var(--ink-ramp-3) ${TONE[k]}%, var(--box-fill))`;
        bx.style.stroke = k === 0 ? 'var(--ink-ramp-4)' : 'var(--hair)';
        boxes.push(bx);
      }
      // 중앙값: 남색 선 + 흰 고리 마디
      const mx = X(r.q[4]), h0 = hMax;
      const ml = ctx.el('line', { class: 'viz-pipe r1', x1: mx, y1: cy - h0 / 2 - fs * 0.25, x2: mx, y2: cy + h0 / 2 + fs * 0.25 });
      ml.style.strokeWidth = '2px';
      meds.push(ml);
      const nd = ctx.el('g');
      const rr = ctx.clamp(fs * 0.42, 5, 8);
      ctx.el('circle', { class: 'viz-node', cx: mx, cy, r: rr }, nd);
      ctx.el('circle', { class: 'viz-core', cx: mx, cy, r: rr * 0.42 }, nd);
      meds.push(nd);
      // 중앙값 값: 안쪽 상자 위
      const ms = (i === 0 ? '중앙값 ' : '') + ctx.fmt(r.q[4], { unit: false, digits: 0 });
      const mw = ctx.measure(ms, { size: fs, cls: 'viz-tick' }) / 2 + 4, my = cy - h0 / 2 - fs * 0.95;
      const hitP = mx + mw > plinth.x && mx - mw < plinth.x + plinth.w && my + fs * 0.7 > plinth.y && my - fs * 0.7 < fcy + fh / 2;
      if (gap - h0 >= fs * 2.4 && !hitP) late.push(ctx.text(ctx.svg, ms, { x: mx, y: cy - h0 / 2 - fs * 0.95, size: fs, cls: 'viz-tick', anchor: 'middle', keep: false }));
      // 이름 + 표본 수
      late.push(ctx.text(ctx.svg, r.label, { x: 0, y: cy - fs * 0.55, size: ls, cls: i === fi ? 'viz-label is-focus' : 'viz-label', maxW: nameW - fs * 0.6, keep: false }));
      late.push(ctx.text(ctx.svg, `n ${ctx.fmt(r.n, { unit: false, digits: 0 })}`, { x: 0, y: cy + fs * 0.85, size: fs, cls: 'viz-tick', maxW: nameW - fs * 0.6, keep: false }));
      // 비강조 집단: 꼬리 끝 값
      if (i !== fi) {
        const s = ctx.fmt(r.q[8], { unit: false, digits: 0 });
        const tx = X(r.q[8]) + fs * 0.45;
        const vw = ctx.measure(s, { size: fs, cls: 'viz-value' });
        const hitV = tx + vw > plinth.x && tx < plinth.x + plinth.w && cy + fs * 0.7 > plinth.y && cy - fs * 0.7 < fcy + fh / 2;
        if (tx + vw < W && !hitV) late.push(ctx.text(ctx.svg, s, { x: tx, y: cy, size: fs, cls: 'viz-value', keep: false }));
      }
    });

    // 강조: 꼬리 상자 줄기 + 위 받침(한 몸)
    const face = ctx.focusFill(ctx.svg, { stem: { x: sx, y: fcy - fh / 2, w: sw, h: fh }, plinth, side: 'top', r: 12, fillet: 10, cap: 'square' }, { dir: 'x' });
    const tl = d.tailLabel === undefined ? '상위 3% 경계' : d.tailLabel;
    let num = ctx.numberIn(ctx.svg, { box: face.vizPlinth, value: F.q[8], unit, on: face, out: 'none', label: tl || undefined, sub: '96.875 백분위', shrink: true, kind: 'diagram' });
    if (!num.g) num = ctx.numberIn(ctx.svg, { box: face.vizPlinth, value: F.q[8], unit, on: face, out: 'none', min: ctx.fs(18) });

    const svg = ctx.svg;
    back.concat(boxes, meds, [face], [num && num.g], late).forEach((e) => { if (e) svg.appendChild(e); });

    const t0 = ctx.enter(boxes, { kind: 'grow', axis: 'x', origin: 'center', stagger: 40, duration: 420 });
    ctx.enter(meds, { kind: 'fade', delay: t0 - 200, duration: 300 });
    const t1 = ctx.enter(face, { kind: 'grow', axis: 'x', origin: 'left', delay: t0 - 100, duration: 480 });
    ctx.enter(num && num.g, { kind: 'fade', delay: t1 - 150, dy: 8, duration: 380 });
    ctx.enter(back.concat(late), { kind: 'fade', delay: 100, duration: 360 });
  }
});
