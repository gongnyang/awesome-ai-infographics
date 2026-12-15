/* 그룹별 바이올린: 세로 점수 축 위에 그룹마다 밀도(가우스 커널, 실버만 폭) 모양을 좌우 대칭으로 그림.
   두 봉우리로 가장 뚜렷이 갈린 그룹(또는 focus)의 열을 넓혀 그 바이올린을 강조 면으로 칠하고, 두 봉우리 자리의
   가장 넓은 안쪽 사각에 각 봉우리 점수와 그 무리 인원을 넣음. 나머지 바이올린은 봉우리 자리 안에 봉우리 점수만. 킷 v1.2 */
VIZ.define({
  schema: { rows: { min: 1, max: 6, row: { label: 'text', values: 'list' } } },
  fields: { peakLabels: 'list?' },
  draw(ctx, d) {
    const { W, H } = ctx;
    if (W < 80 || H < 80) return ctx.empty('그릴 자리가 너무 좁음');
    const fs = ctx.fs(16), unit = d.unit || '';
    const groups = d.rows.map((r) => ({
      label: r.label,
      v: (Array.isArray(r.values) ? r.values : []).map((x) => (x === null || x === '' ? NaN : Number(x))).filter((x) => Number.isFinite(x))
    })).filter((g) => g.v.length > 0);
    if (!groups.length) return ctx.empty('점수 값이 없음');
    const all = groups.reduce((a, g) => a.concat(g.v), []);
    const span0 = (Math.max(...all) - Math.min(...all)) || Math.abs(all[0]) || 1;

    // 밀도: 가우스 커널, 폭 = 0.9 × min(표준편차, 사분위 범위/1.34) × n^-0.2. 꼬리는 끝 표본 ± 폭 2배까지
    const M = 120;
    groups.forEach((g) => {
      const s = g.v.slice().sort((a, b) => a - b), n = s.length;
      const mean = s.reduce((a, b) => a + b, 0) / n;
      const sd = Math.sqrt(s.reduce((a, b) => a + (b - mean) * (b - mean), 0) / Math.max(1, n - 1));
      const q = (p) => { const i = (n - 1) * p, a = Math.floor(i); return s[a] + (s[Math.min(n - 1, a + 1)] - s[a]) * (i - a); };
      const iqr = q(0.75) - q(0.25);
      let bw = 0.9 * Math.min(sd, iqr > 0 ? iqr / 1.34 : sd) * Math.pow(n, -0.2);
      if (!(bw > 0) || !Number.isFinite(bw)) bw = span0 * 0.03;
      g.bw = bw; g.sorted = s;
    });
    const lo = Math.min(...groups.map((g) => g.sorted[0] - g.bw * 2)), hi = Math.max(...groups.map((g) => g.sorted[g.sorted.length - 1] + g.bw * 2));
    groups.forEach((g) => {
      const s = g.sorted, n = s.length, bw = g.bw;
      const a0 = s[0] - bw * 2, a1 = s[n - 1] + bw * 2;
      const xs = [], ds = [];
      for (let k = 0; k <= M; k++) {
        const x = a1 > a0 ? a0 + (a1 - a0) * k / M : a0;
        let sum = 0;
        for (let j = 0; j < n; j++) { const z = (x - s[j]) / bw; if (z > -6 && z < 6) sum += Math.exp(-0.5 * z * z); }
        xs.push(x); ds.push(sum / (n * bw * 2.5066283));
      }
      const mx = Math.max(...ds);
      g.n = n; g.xs = xs; g.ds = ds; g.mx = mx; g.s = s;
      // 봉우리: 극대점 가운데 최댓값의 25% 넘는 것, 사이 골이 낮은 쪽 봉우리의 80% 밑인 것만 둘까지
      const cand = [];
      for (let k = 1; k < M; k++) if (ds[k] >= ds[k - 1] && ds[k] > ds[k + 1] && ds[k] >= mx * 0.25) cand.push(k);
      if (!cand.length && mx > 0) cand.push(ds.indexOf(mx));
      cand.sort((a, b) => ds[b] - ds[a]);
      const peaks = [];
      cand.forEach((k) => {
        if (peaks.length >= 2) return;
        if (peaks.every((p) => { const [a, b] = p < k ? [p, k] : [k, p]; let v = Infinity; for (let i = a; i <= b; i++) v = Math.min(v, ds[i]); return v < Math.min(ds[p], ds[k]) * 0.8; })) peaks.push(k);
      });
      peaks.sort((a, b) => a - b);
      g.peaks = peaks;
      g.bimod = 0;
      if (peaks.length === 2) {
        let vk = peaks[0];
        for (let i = peaks[0]; i <= peaks[1]; i++) if (ds[i] < ds[vk]) vk = i;
        g.valley = xs[vk];
        g.bimod = ctx.div(Math.min(ds[peaks[0]], ds[peaks[1]]) - ds[vk], mx);
      }
    });
    let fi = ctx.focus(groups, undefined, { by: 'bimod', fallback: 'max' });
    if (fi >= 0 && !(groups[fi].mx > 0)) fi = -1;

    // 판 나눔: 왼쪽 눈금 열, 아래 이름 두 줄, 강조 열은 넓게
    const tickTxt = (v, i) => (i === 0 ? ctx.fmt(v, { unit, digits: 0 }) : ctx.fmt(v, { unit: false, digits: 0 }));
    const yTop = fs * 0.7, nameH = fs * 1.3 * 2 + fs * 0.5, yBot = H - nameH;
    const y = ctx.linear([lo, hi], [yBot, yTop]);
    // 눈금: 모양 범위 안, 데이터 min·max(예: 0-100점)가 있으면 그 안만
    const tMin = Number.isFinite(d.min) ? d.min : -Infinity, tMax = Number.isFinite(d.max) ? d.max : Infinity;
    const tAll = ctx.ticks(lo, hi, Math.max(2, Math.floor((yBot - yTop) / (fs * 3)))).values.filter((v) => v >= lo - 1e-9 && v <= hi + 1e-9);
    let tvals = tAll.filter((v) => v >= tMin && v <= tMax);
    if (!tvals.length) tvals = tAll.length ? tAll : [lo, hi];
    tvals = tvals.reverse();
    const axW = Math.max(...tvals.map((v, i) => ctx.measure(tickTxt(v, i), { size: fs, cls: 'viz-tick' }))) + fs * 0.9;
    const n = groups.length, cgap = ctx.clamp(W * 0.015, 6, 24);
    const avail = W - axW - cgap * (n - 1);
    const fw = fi < 0 || n === 1 ? avail / n : avail * ctx.clamp(2 / (n + 1), 0.36, 0.5);
    const ow = fi < 0 || n === 1 ? avail / n : (avail - fw) / (n - 1);
    const more = ctx.moreText();

    const late = [], marks = [], nums = [];
    let face = null, x0 = axW;
    tvals.forEach((v, i) => late.push(ctx.text(ctx.svg, tickTxt(v, i), { x: axW - fs * 0.6, y: y(v), size: fs, cls: 'viz-tick', anchor: 'end', keep: false })));

    // 봉우리 자리 둘레에서 숫자가 가장 크게 들어갈 안쪽 사각(바이올린 모양 안)
    const innerBox = (g, k, cx, half) => {
      let best = null;
      for (let a = 1; a <= M / 3; a++) {
        const i0 = Math.max(0, k - a), i1 = Math.min(M, k + a);
        let hw = Infinity;
        for (let i = i0; i <= i1; i++) hw = Math.min(hw, half(g.ds[i]));
        const top = y(g.xs[i1]), bot = y(g.xs[i0]), h = bot - top;
        const est = Math.min((hw * 2 - fs) / 1.9, (h - fs) / 1.05);
        if (hw > 0 && (!best || est > best.est)) best = { est, box: { x: cx - hw, y: top, w: hw * 2, h } };
      }
      return best && best.est > 0 ? best.box : null;
    };

    groups.forEach((g, gi) => {
      const isF = gi === fi, cw = isF ? fw : ow, cx = x0 + cw / 2;
      const half = (dv) => ctx.div(dv, g.mx) * cw * 0.48;
      // 모양: 오른쪽 위→아래, 왼쪽 아래→위
      let p = '';
      for (let k = M; k >= 0; k--) p += `${k === M ? 'M' : 'L'}${(cx + half(g.ds[k])).toFixed(1)} ${y(g.xs[k]).toFixed(1)}`;
      for (let k = 0; k <= M; k++) p += `L${(cx - half(g.ds[k])).toFixed(1)} ${y(g.xs[k]).toFixed(1)}`;
      p += 'Z';
      if (isF) {
        face = ctx.focusFill(ctx.svg, { d: p }, { dir: 'y' });
        const lab = Array.isArray(d.peakLabels) ? d.peakLabels : [];
        const two = g.peaks.length === 2;
        const plans = g.peaks.map((k, pi) => {
          const box = innerBox(g, k, cx, half);
          if (!box) return null;
          const cnt = two ? g.s.filter((v) => (pi === 0 ? v < g.valley : v >= g.valley)).length : g.n;
          const label = typeof lab[pi] === 'string' ? lab[pi] : two ? (pi === 0 ? '아래 무리' : '위 무리') : '봉우리';
          return { box, value: Math.round(g.xs[k]), label: `${label} · ${cnt}명`, top: pi === g.peaks.length - 1 };
        }).filter(Boolean);
        // 두 숫자는 같은 크기, 이름도 둘 다 넣거나 둘 다 뺌: 먼저 재고 작은 쪽에 맞춤. 각 숫자는 사각 가운데로 모음
        let withLabel = true;
        const opt = (pl, extra) => ({ box: pl.box, value: pl.value, digits: 0, unit, label: withLabel ? pl.label : undefined, on: face, out: 'none', align: pl.top ? 'tl' : 'bl', ...extra });
        const measureAll = () => plans.map((pl) => { const r = ctx.numberIn(ctx.svg, opt(pl)); const ok = r.g && !(r.dropped || []).length; const s = r.g ? r.size : 0; if (r.g) r.g.remove(); return { s, ok }; });
        let m0 = measureAll();
        if (!m0.every((m) => m.ok)) { withLabel = false; m0 = measureAll(); }
        const sizes = m0.map((m) => m.s);
        const cap = Math.min(...sizes.filter((s) => s > 0));
        plans.forEach((pl, pi) => {
          if (!sizes[pi]) return;
          let r = ctx.numberIn(ctx.svg, opt(pl, { max: cap }));
          if (!r.g) return;
          const pad = ctx.clamp(Math.min(pl.box.w, pl.box.h) * 0.09, 10, 34), bw = r.block.w + pad * 2 + 2;
          if (bw < pl.box.w - 4) {
            const r2 = ctx.numberIn(ctx.svg, opt({ ...pl, box: { ...pl.box, x: cx - bw / 2, w: bw } }, { max: r.size }));
            if (r2.g && r2.size >= r.size - 0.5 && (r2.dropped || []).length <= (r.dropped || []).length) { r.g.remove(); r = r2; } else if (r2.g) r2.g.remove();
          }
          nums.push(r.g);
        });
      } else {
        const st = 1;   // 다른 그룹은 한 단계로(차례에 뜻이 없음)
        const shape = ctx.el('path', { class: ctx.step(st), d: p });
        ctx.el('title', null, shape).textContent = `${g.label} ${g.n}명, 봉우리 ${g.peaks.map((k) => ctx.fmt(g.xs[k], { unit, digits: 0 })).join(' · ')}`;
        marks.push(shape);
        // 가장 높은 봉우리 자리 안에 봉우리 점수(가운데)
        const k = g.peaks.length ? g.peaks.reduce((a, b) => (g.ds[b] > g.ds[a] ? b : a)) : -1;
        if (k >= 0) {
          const size = ctx.fs(parseFloat(ctx.css('--in-label-size')) || 16), vs = ctx.fs(size * 1.15);
          const vw = ctx.measure(ctx.fmt(g.xs[k], { unit: false, digits: 0 }) + unit, { size: vs, cls: 'viz-in-value' });
          // 봉우리 둘레로 글자 높이만큼 넓혀 그 구간의 가장 좁은 폭을 씀. 글자는 모양 가운데에 오게 상자를 왼쪽으로 당김
          const hh = vs * 1.5;
          let a = 0;
          while (a < M && Math.abs(y(g.xs[Math.max(0, k - a)]) - y(g.xs[Math.min(M, k + a)])) < hh) a += 1;
          let hw = Infinity;
          for (let i = Math.max(0, k - a); i <= Math.min(M, k + a); i++) hw = Math.min(hw, half(g.ds[i]));
          const pad = ctx.clamp(hh * 0.25, 6, 16), w = vw + pad * 3 + 2;
          if (hw * 2 >= vw + pad * 2 + 4) {
            const li = ctx.labelIn(ctx.svg, { box: { x: cx - vw / 2 - pad, y: y(g.xs[k]) - hh / 2, w, h: hh }, value: Math.round(g.xs[k]), unit, digits: 0, step: st + 1, size, layout: 'row', out: 'none' });
            if (li.inside) late.push(li.g); else li.g.remove();
          }
        }
      }
      // 이름(줄 1)과 인원(줄 2)
      const ns = isF ? ctx.fs(fs * 1.12) : fs;
      late.push(ctx.text(ctx.svg, g.label, { x: cx, y: yBot + fs * 0.5 + fs * 0.65, size: ns, cls: isF ? 'viz-label is-focus' : 'viz-label', anchor: 'middle', maxW: cw + cgap * 0.6, keep: false }));
      const s2 = `${g.n}명` + (more && gi === n - 1 ? ` · ${more}` : '');
      late.push(ctx.text(ctx.svg, s2, { x: cx, y: yBot + fs * 0.5 + fs * 1.95, size: fs, cls: 'viz-value', anchor: 'middle', maxW: cw + cgap * 0.6, keep: false }));
      x0 += cw + cgap;
    });

    // 등장: 강조 모양 → 숫자 → 다른 모양 → 글자
    const t0 = face ? ctx.enter(face, { kind: 'grow', axis: 'x', origin: 'center', delay: 100, duration: 650 }) : 0;
    ctx.enter(nums, { kind: 'fade', delay: Math.max(0, t0 - 150), dy: 8, stagger: 120, duration: 450 });
    const t1 = ctx.enter(marks, { kind: 'grow', axis: 'x', origin: 'center', delay: 300, stagger: 80, duration: 520 });
    ctx.enter(late, { kind: 'fade', delay: Math.max(t0, t1) - 200, duration: 400 });
  }
});
