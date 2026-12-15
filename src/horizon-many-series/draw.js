/* 호라이즌: 계열마다 얇은 띠 한 줄, 값을 일정 폭 띠로 접어 겹쳐 칠함(높을수록 짙음, 시각마다 한 칸). 가장 짙은 띠 구간이 있는 계열 한 줄만
   넓게 펼치고 그 구간을 강조 면으로, 구간 오른쪽 끝에 최고값. 범례 없이 묶음 이름과 시간 눈금만. 킷 v1.2 */
VIZ.define({
  schema: { rows: { min: 1, max: 60, row: { label: 'text', values: 'list', group: 'text?' } } },
  fields: { start: 'num?', bandFrom: 'num?', bandStep: 'num?', bands: 'num?' },
  draw(ctx, d) {
    const { W, H } = ctx;
    const fs = ctx.fs(15), gs = ctx.fs(16);
    const NMAX = 48;
    const rows = d.rows.map((r) => ({
      label: r.label, group: r.group || '',
      v: r.values.slice(0, NMAX).map((x) => (typeof x === 'number' || (typeof x === 'string' && x.trim() !== '') ? Number(x) : NaN)).map((x) => (Number.isFinite(x) ? x : NaN))
    }));
    const n = Math.max(...rows.map((r) => r.v.length));
    if (n < 2) return ctx.empty('시간 값이 2개 이상인 계열이 없음');
    const all = rows.flatMap((r) => r.v).filter(Number.isFinite);
    if (!all.length) return ctx.empty('숫자로 읽을 수 있는 값이 없음');
    const K = Number.isInteger(d.bands) && d.bands >= 2 && d.bands <= 5 ? d.bands : 4;
    let base = Number.isFinite(d.bandFrom) ? d.bandFrom : null, stepV = Number.isFinite(d.bandStep) && d.bandStep > 0 ? d.bandStep : null;
    if (base === null || stepV === null) {
      const [lo, hi] = ctx.extent(all);
      base = base === null ? lo : base;
      stepV = stepV === null ? ctx.div(hi - base, K) || 1 : stepV;
    }
    const vmax = Math.max(...all);
    if (!(vmax > base)) return ctx.empty('띠 시작값을 넘는 값이 없음');

    // 가장 짙은 띠: 값이 닿은 가장 높은 띠, 그 띠를 넘은 연속 구간 가운데 넘은 양이 가장 큰 곳
    const kTop = ctx.clamp(Math.ceil((vmax - base) / stepV) - 1, 0, K - 1);
    const T = base + kTop * stepV;
    let fr = -1, fa = -1, fb = -1, best = 0;
    rows.forEach((r, ri) => {
      let a = -1, s = 0;
      for (let i = 0; i <= r.v.length; i++) {
        const x = r.v[i];
        if (i < r.v.length && Number.isFinite(x) && x > T) { if (a < 0) { a = i; s = 0; } s += Math.min(x, T + stepV) - T; }
        else if (a >= 0) { if (s > best) { best = s; fr = ri; fa = a; fb = i - 1; } a = -1; }
      }
    });

    // 묶음 이름 칸
    const named = rows.some((r) => r.group);
    const gw = named ? ctx.clamp(Math.max(...rows.map((r) => ctx.measure(r.group, { size: gs, cls: 'viz-label is-focus' }))) + gs * 1.2, gs * 3, W * 0.16) : 0;
    const top = fs * 0.4, bot = fs * 2.2;
    const groupGap = named ? ctx.clamp(fs * 0.9, 6, 16) : 0, gap = ctx.clamp(H * 0.004, 1, 3);
    const gStarts = rows.map((r, i) => i > 0 && r.group !== rows[i - 1].group);
    const nGG = gStarts.filter(Boolean).length;
    const room = Math.max(0, H - top - bot - gap * (rows.length - 1) - groupGap * nGG);
    const others = rows.length - (fr >= 0 ? 1 : 0);
    const fh = fr >= 0 ? (others ? room * 0.56 : room) : 0;
    const rh = others ? (room - fh) / others : 0;
    const cw = (W - gw) / n;
    const xl = (i) => gw + i * cw, xc = (i) => gw + (i + 0.5) * cw;

    // 접은 띠 하나: 시각마다 한 칸, 칸 높이는 띠 [lo, lo+step] 안 몫
    const frac = (v, lo) => (Number.isFinite(v) ? ctx.clamp((v - lo) / stepV, 0, 1) : 0);
    const bandD = (v, lo, i0, i1, y0, h) => {
      let s = `M${xl(i0)},${y0 + h}`;
      for (let i = i0; i <= i1; i++) { const yt = y0 + h - frac(v[i], lo) * h; s += ` L${xl(i)},${yt} L${xl(i + 1)},${yt}`; }
      return s + ` L${xl(i1 + 1)},${y0 + h} Z`;
    };
    const cls = (k) => ctx.step(Math.round((K - 1 - k) * 4 / Math.max(1, K - 1)));  // 높은 띠일수록 짙게(s1), 가장 낮은 띠 s5

    const rowsG = [], late = [];
    let face = null, num = null, fy = 0;
    const lanes = [];
    let yy = top;
    rows.forEach((r, ri) => {
      if (gStarts[ri]) yy += groupGap;
      const h = ri === fr ? fh : rh;
      const g = ctx.el('g');
      if (r.v.length && h > 0.5) {
        for (let k = 0; k < K; k++) {
          const lo = base + k * stepV;
          if (!r.v.some((t) => Number.isFinite(t) && t > lo)) continue;
          ctx.el('path', { class: cls(k), d: bandD(r.v, lo, 0, r.v.length - 1, yy, h), stroke: 'none' }, g);
        }
      }
      rowsG.push(g);
      if (ri === fr) fy = yy;
      const L = lanes.length && lanes[lanes.length - 1].name === r.group && !gStarts[ri] ? lanes[lanes.length - 1] : null;
      if (L) { L.b = yy + h; L.f = L.f || ri === fr; } else lanes.push({ name: r.group, a: yy, b: yy + h, f: ri === fr });
      yy += h + gap;
    });

    // 강조 구간: 가장 짙은 띠 면
    if (fr >= 0) {
      const r = rows[fr];
      face = ctx.focusFill(ctx.svg, { d: bandD(r.v, T, fa, fb, fy, fh) }, { dir: 'y' });
      // 숫자 상자: 구간 오른쪽 끝에 붙여, 칸 윗변 아래로 가장 크게
      const yTop = (i) => fy + fh - frac(r.v[i], T) * fh;
      let box = null, bestS = -1;
      for (let k = fa; k <= fb; k++) {
        let t = -Infinity;
        for (let j = k; j <= fb; j++) t = Math.max(t, yTop(j));
        const b = { x: xl(k), y: t, w: xl(fb + 1) - xl(k), h: fy + fh - t };
        const s = Math.min(b.w / 2.6, b.h);
        if (s > bestS + 0.5) { bestS = s; box = b; }
      }
      const hrs = (i) => `${((Number.isFinite(d.start) ? d.start : 0) + i) % 24}시`;
      const peak = Math.max(...r.v.slice(fa, fb + 1).filter(Number.isFinite));
      const sub = fa === fb ? hrs(fa) : `${hrs(fa)}–${hrs(fb)}`;
      if (box && box.w > 0 && box.h > 0) {
        num = ctx.numberIn(ctx.svg, { box, value: peak, digits: 0, unit: d.unit || '', label: r.label, sub, align: 'br', on: face, out: 'none' });
        if (!num.g) num = null;
      }
      // 숫자가 못 들어가면 계열 이름과 구간을 강조 줄 왼쪽 위에
      if (!num) late.push(ctx.text(ctx.svg, `${r.label} ${sub}`, { x: gw + fs * 0.4, y: fy + fs * 0.9, size: fs, cls: 'viz-label is-focus', maxW: Math.max(20, W - gw) }));
    }

    // 묶음 이름
    if (named) lanes.forEach((L) => {
      if (!L.name || L.b - L.a < gs * 1.05) return;
      late.push(ctx.text(ctx.svg, L.name, { x: 0, y: (L.a + L.b) / 2, size: gs, cls: L.f ? 'viz-label is-focus' : 'viz-label', maxW: gw - gs * 0.6 }));
    });

    // 시간 눈금(넘친 계열 수가 있으면 왼쪽 아래 먼저)
    const ticks = [], ty = H - fs * 0.8;
    const more = ctx.moreText();
    let moreT = null;
    if (more) { moreT = ctx.text(ctx.svg, more, { x: 0, y: ty, size: fs, cls: 'viz-tick' }); late.push(moreT); }
    const tw = ctx.measure('23시', { size: fs, cls: 'viz-tick' }) * 1.8;
    const every = [1, 2, 3, 4, 6, 12].find((e) => e * cw >= tw) || Math.ceil(tw / Math.max(1, cw));
    const hit = (a, b) => { const A = a.getBBox(), B = b.getBBox(); return A.x < B.x + B.width + 4 && B.x < A.x + A.width + 4; };
    for (let i = 0; i < n; i += every) {
      const t = ctx.text(ctx.svg, `${((Number.isFinite(d.start) ? d.start : 0) + i) % 24}시`, { x: xc(i), y: ty, size: fs, cls: 'viz-tick', anchor: 'middle' });
      if (moreT && hit(t, moreT)) t.remove(); else ticks.push(t);
    }

    const t1 = ctx.enter(rowsG, { kind: 'fade', delay: 100, stagger: Math.min(30, 500 / Math.max(1, rowsG.length)), duration: 380 });
    const t2 = ctx.enter(face, { kind: 'grow', axis: 'y', delay: t1 - 200, duration: 560 });
    ctx.enter(num && num.g, { kind: 'fade', delay: t2, duration: 420 });
    ctx.enter([...late, ...ticks], { kind: 'fade', delay: t2 - 200, duration: 420 });
  }
});
