/* 결측 처리 세 방식(정밀 표식). 같은 세로축을 나눠 쓰는 작은 판 3개: 행 삭제, 직전값 채우기, 선형 보간.
   관측점은 흰 고리 + 남색 심, 채운 값은 점선 빈 고리, 채운 구간은 점선 관. 보간 판의 채운 구간만 그라디언트 관이고
   마지막 보간 점에서 가는 줄기를 내려 받침 안에 그 값. 판 아래에는 시점마다 관측·빈칸 띠(결측 지도). 킷 v1.4 */
VIZ.define({
  schema: { rows: { min: 4, max: 16, row: { label: 'text', value: 'num?' } } },
  fields: { methods: 'list?' },
  draw(ctx, d) {
    const { svg, W, H } = ctx;
    const rows = d.rows;
    const N = rows.length;
    const vals = rows.map((r) => (Number.isFinite(r.value) ? r.value : null));
    const obs = vals.filter((v) => v !== null);
    if (obs.length < 2) return ctx.empty('관측값이 2개 이상 필요');
    const unit = d.unit || 'cm';
    const fs = ctx.fs(15), fsS = ctx.fs(13);
    const narrow = W < 560, short = H < 380;

    // 채우기 계산
    const ffill = vals.map((v, i) => { if (v !== null) return v; for (let k = i - 1; k >= 0; k--) if (vals[k] !== null) return vals[k]; return null; });
    const interp = vals.map((v, i) => {
      if (v !== null) return v;
      let l = i, r = i;
      while (l >= 0 && vals[l] === null) l--;
      while (r < N && vals[r] === null) r++;
      if (l < 0 || r >= N) return null;
      return vals[l] + (vals[r] - vals[l]) * (i - l) / (r - l);
    });
    const missing = vals.map((v) => v === null);
    const nMiss = missing.filter(Boolean).length;
    // 주인공: 보간으로 채운 마지막 시점
    let hero = -1;
    for (let i = N - 1; i >= 0; i--) if (missing[i] && interp[i] !== null) { hero = i; break; }

    const defs = [
      { label: '행 삭제', code: 'dropna()' },
      { label: '직전값 채우기', code: 'ffill()' },
      { label: '선형 보간', code: 'interpolate()' }
    ];
    const meth = Array.isArray(d.methods) ? d.methods : [];
    const M = defs.map((m, k) => ({ ...m, ...(meth[k] && typeof meth[k] === 'object' ? meth[k] : {}) }));
    const series = [vals, ffill, interp];

    // 세로축 눈금
    const lo0 = Math.min(...obs), hi0 = Math.max(...obs);
    const tk = ctx.ticks(lo0, hi0, 3);
    const yLo = tk.lo, yHi = tk.hi;

    // 자리
    const topH = fs * 1.9;
    const headH = narrow || short ? fs * 1.9 : fs * 3.3;
    const stripH = fs * 1.2, timeH = fs * 1.5;
    const tickW = Math.max(...tk.values.map((v) => ctx.measure(ctx.fmt(v, { unit: false }), { size: fsS, cls: 'viz-tick' }))) + fs * 0.7;
    const pg = narrow ? fs * 0.9 : fs * 1.8;
    const pw = (W - tickW - pg * 2) / 3;
    const plotT = topH + headH + fs * 0.6;
    const plotB = H - stripH - timeH - fs * 0.9;
    if (pw < fs * 4 || plotB - plotT < fs * 5) return ctx.empty('판이 좁아 그림을 못 그림');
    const inset = Math.min(pw * 0.06, fs * 0.8);
    const px0 = (k) => tickW + k * (pw + pg);
    const xAt = (k, i) => px0(k) + inset + (pw - inset * 2) * i / (N - 1);
    const yAt = (v) => plotB - (plotB - plotT) * (v - yLo) / (yHi - yLo || 1);
    const rDot = ctx.clamp((pw - inset * 2) / (N - 1) * 0.2, 3.2, 6);

    const base = [], marks = [], lines = [], labels = [], strips = [];

    // 세로축: 이름 + 눈금 글자(덧선 없음)
    labels.push(ctx.text(svg, `수위 ${unit}`, { x: 0, y: topH * 0.62, size: fsS, cls: 'viz-tick' }));
    tk.values.forEach((v) => labels.push(ctx.text(svg, ctx.fmt(v, { unit: false }), { x: tickW - fs * 0.55, y: yAt(v) + fsS * 0.35, size: fsS, cls: 'viz-tick', anchor: 'end' })));

    // 범례(오른쪽 위)
    if (!narrow) {
      const ly = topH * 0.62 - fsS * 0.35;
      let lx = W;
      const leg = (txt, draw) => {
        const tw = ctx.measure(txt, { size: fsS, cls: 'viz-tick' });
        lx -= tw;
        labels.push(ctx.text(svg, txt, { x: lx, y: ly + fsS * 0.35, size: fsS, cls: 'viz-tick' }));
        lx -= rDot + fs * 0.45;
        const g = ctx.el('g'); draw(g, lx, ly); labels.push(g);
        lx -= rDot + fs * 1.3;
      };
      leg('채운 값', (g, x, y) => { const c = ctx.el('circle', { class: 'viz-node', cx: x, cy: y, r: rDot }, g); c.style.strokeDasharray = '2 2'; });
      leg('관측값', (g, x, y) => { ctx.el('circle', { class: 'viz-node', cx: x, cy: y, r: rDot }, g); ctx.el('circle', { class: 'viz-core', cx: x, cy: y, r: rDot * 0.5 }, g); });
    }

    let face = null, num = null;

    M.forEach((m, k) => {
      const s = series[k];
      const x0 = px0(k);
      // 머리: 방식 이름 + 코드
      labels.push(ctx.text(svg, m.label, { x: x0, y: topH + fs * 1.15, size: narrow ? fs : ctx.fs(18), cls: k === 2 ? 'viz-label is-focus' : 'viz-label', maxW: pw }));
      if (!narrow && !short) labels.push(ctx.text(svg, m.code, { x: x0, y: topH + fs * 2.6, size: fsS, cls: 'viz-tick viz-mono', maxW: pw }));

      // 판 바탕: 옅은 캡슐(작은 판 구획)
      base.push(ctx.el('rect', { class: 'viz-cap', x: x0, y: plotT - fs * 0.4, width: pw, height: plotB - plotT + fs * 0.8, rx: Math.min(14, pw * 0.06) }));

      // 선: 이웃한 두 점 사이. 관측끼리는 실선, 채운 값이 끼면 점선. 보간 판의 채운 구간은 그라디언트
      const segs = [];
      for (let i = 0; i + 1 < N; i++) {
        if (s[i] === null || s[i + 1] === null) continue;
        const filled = missing[i] || missing[i + 1];
        const last = segs[segs.length - 1];
        if (last && last.filled === filled && last.end === i) { last.pts.push(i + 1); last.end = i + 1; }
        else segs.push({ filled, pts: [i, i + 1], end: i + 1 });
      }
      segs.forEach((sg) => {
        const dd = sg.pts.map((i, j) => (j ? 'L' : 'M') + xAt(k, i) + ',' + yAt(s[i])).join('');
        const heroSeg = k === 2 && hero >= 0 && sg.filled && sg.pts.includes(hero);
        const p = ctx.el('path', { class: heroSeg ? 'viz-pipe' : sg.filled ? 'viz-pipe r3 is-dash' : 'viz-pipe r2', d: dd });
        if (heroSeg) {
          const a = sg.pts[0], b = sg.pts[sg.pts.length - 1];
          p.style.stroke = ctx.focusStroke({ x1: xAt(k, a), y1: yAt(s[a]), x2: xAt(k, b), y2: yAt(s[b]) });
          p.style.strokeWidth = ctx.clamp(rDot * 0.7, 2.4, 3.6);
          // 기울기 꼬리표: 관측 두 점 사이 시간당 변화
          const slope = (s[b] - s[a]) / (b - a);
          if (!narrow && !short) {
            const t = `${slope > 0 ? '+' : ''}${ctx.fmt(slope, { unit: false, digits: 1 })} ${unit}/시`;
            const mx = (xAt(k, a) + xAt(k, b)) / 2, my = (yAt(s[a]) + yAt(s[b])) / 2;
            labels.push(ctx.text(svg, t, { x: mx - fs * 0.8, y: my - fs * 0.9, size: fsS, cls: 'viz-label is-focus', anchor: 'end' }));
          }
        }
        lines.push(p);
      });

      // 점
      s.forEach((v, i) => {
        if (v === null || (k === 2 && i === hero)) return;
        const g = ctx.el('g');
        const c = ctx.el('circle', { class: 'viz-node', cx: xAt(k, i), cy: yAt(v), r: rDot }, g);
        if (missing[i]) c.style.strokeDasharray = '2 2';
        else ctx.el('circle', { class: 'viz-core', cx: xAt(k, i), cy: yAt(v), r: rDot * 0.5 }, g);
        marks.push(g);
      });

      // 판 안 꼬리표(빈 아래쪽)
      if (!narrow && !short && k < 2) {
        const t = k === 0 ? `빈 시점 ${nMiss}곳 끊김` : '앞 값 그대로 이어감';
        labels.push(ctx.text(svg, t, { x: x0 + pw - inset, y: plotB - fs * 0.1, size: fsS, cls: 'viz-tick', anchor: 'end', maxW: pw * 0.8 }));
      }

      // 결측 지도: 시점마다 작은 칸. 관측은 흰 칸 + 심, 빈 시점은 점선 윤곽
      const sy = plotB + fs * 0.75;
      const cw = Math.min((pw - inset * 2) / (N - 1) * 0.62, fs * 1.1);
      for (let i = 0; i < N; i++) {
        const cx = xAt(k, i), g = ctx.el('g');
        if (missing[i]) ctx.el('rect', { class: 'viz-outline is-plan', x: cx - cw / 2, y: sy, width: cw, height: stripH * 0.8, rx: 3 }, g);
        else { ctx.el('rect', { class: 'viz-box', x: cx - cw / 2, y: sy, width: cw, height: stripH * 0.8, rx: 3 }, g); ctx.el('circle', { class: 'viz-core', cx, cy: sy + stripH * 0.4, r: Math.max(1.4, cw * 0.14) }, g); }
        strips.push(g);
      }
      const ty = sy + stripH * 0.8 + fsS * 1.25;
      labels.push(ctx.text(svg, rows[0].label, { x: xAt(k, 0) - cw / 2, y: ty, size: fsS, cls: 'viz-tick', maxW: pw * 0.44 }));
      labels.push(ctx.text(svg, rows[N - 1].label, { x: xAt(k, N - 1) + cw / 2, y: ty, size: fsS, cls: 'viz-tick', anchor: 'end', maxW: pw * 0.44 }));

      // 주인공: 보간 판 마지막 채운 점 → 줄기 → 받침
      if (k === 2 && hero >= 0) {
        const hx = xAt(k, hero), hy = yAt(interp[hero]);
        // 받침은 줄기 밑에서 판 오른쪽 끝까지(왼쪽 낮은 관측점을 가리지 않게). 높이는 낮은 관측값 밑 빈 띠 안
        const plX = Math.max(x0 + inset * 0.4, hx - Math.min(pw * 0.24, fs * 3.4));
        const plW = x0 + pw - inset * 0.4 - plX;
        const right = s.map((v, i) => (i >= (plX - x0 - inset) / ((pw - inset * 2) / (N - 1)) - 0.5 && v !== null ? yAt(v) : 0));
        const roof = Math.max(...right) + rDot + fs * 0.5;
        const plH = ctx.clamp(Math.min(plotB - roof, (plotB - plotT) * 0.3), fs * 2.4, fs * 4.6);
        const plY = plotB - plH + fs * 0.1;
        const sw = ctx.clamp(rDot * 1.25, 5, 8);
        face = ctx.focusFill(svg, { stem: { x: hx - sw / 2, y: hy - sw / 2, w: sw, h: plY - hy + sw / 2 }, plinth: { x: plX, y: plY, w: plW, h: plH }, r: 12, fillet: 8 }, { dir: 'y' });
        const dot = ctx.el('circle', { class: 'viz-on-dot', cx: hx, cy: hy, r: Math.max(2, sw * 0.32) });
        marks.push(dot);
        num = ctx.numberIn(svg, { box: face.vizPlinth, value: interp[hero], digits: 1, unit, label: `${rows[hero].label} 보간값`, on: face, align: 'center', kind: 'diagram', min: ctx.fs(18), max: Math.max(ctx.fs(20), plH * 0.44), labelMaxW: plW - fs });
      }
    });

    const e1 = ctx.enter([...base, ...strips], { kind: 'fade', delay: 20, duration: 300 });
    const e2 = ctx.enter([...lines, ...marks], { kind: 'fade', delay: e1 - 180, stagger: 8, duration: 300 });
    if (face) { const e3 = ctx.enter(face, { kind: 'fade', delay: e2 - 200, duration: 420 }); if (num && num.g) ctx.enter(num.g, { kind: 'fade', delay: e3 - 200, dy: 6, duration: 360 }); }
    ctx.enter(labels, { kind: 'fade', delay: e1, duration: 320 });
  }
});
