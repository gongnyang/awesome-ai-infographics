/* 관리 한계 띠: 하한·상한 사이를 띠로 깔고 일별 선을 그림. 띠 밖으로 가장 멀리 튄 점에서, 그 점까지 오르는 선과 띠 끝을 변으로 삼아
   빈 쪽으로 펼친 강조 면을 띠 위(아래로 튀면 띠 아래)에 얹고 그 안에 튄 값. 한계값은 선이 끝난 뒤 띠 꼬리 안에. 킷 v1.2 */
VIZ.define({
  schema: { rows: { min: 2, max: 60, row: { label: 'text', value: 'num' } } },
  fields: { upper: 'num', lower: 'num', center: 'num?', upperText: 'text?', lowerText: 'text?', valueText: 'text?' },
  draw(ctx, d) {
    const { W, H } = ctx;
    const rows = d.rows, n = rows.length, fs = ctx.fs(15);
    const unit = d.unit || '';
    const UCL = Math.max(d.upper, d.lower), LCL = Math.min(d.upper, d.lower);
    const f1 = (v) => ctx.fmt(v, { unit: false, digits: 1 });
    const vals = rows.map((r) => r.value);

    // 띠 꼬리 칸(한계값 이름)
    const uT = `${d.upperText || '상한'} ${f1(UCL)}${unit}`, lT = `${d.lowerText || '하한'} ${f1(LCL)}${unit}`;
    const tailW = Math.max(ctx.measure(uT, { size: fs, cls: 'viz-label' }), ctx.measure(lT, { size: fs, cls: 'viz-label' })) + fs * 1.4;
    const x0 = fs * 0.6, x1 = Math.max(W * 0.6, W - tailW);
    const plotTop = fs * 0.8, bot = H - fs * 2.2;
    const [lo, hi] = ctx.extent(vals.concat([UCL, LCL]));
    const pad = (hi - lo) * 0.05;
    const x = ctx.point(n, [x0, x1]);
    const y = ctx.linear([lo - pad, hi + pad], [bot, plotTop]);
    const yU = y(UCL), yL = y(LCL);

    // 띠와 평균선
    const band = ctx.el('rect', { class: 'viz-mark s5', x: 0, y: yU, width: W, height: Math.max(0, yL - yU) });
    const refs = [];
    if (typeof d.center === 'number' && d.center > LCL && d.center < UCL) refs.push(ctx.el('line', { class: 'viz-ref', x1: 0, x2: W, y1: y(d.center), y2: y(d.center) }));

    // 가장 멀리 튄 점
    const outBy = (v) => (v > UCL ? v - UCL : v < LCL ? LCL - v : 0);
    let s = -1;
    rows.forEach((r, i) => { if (outBy(r.value) > 0 && (s < 0 || outBy(r.value) > outBy(rows[s].value))) s = i; });

    const late = [], placed = [];
    const hit = (a, b) => { const A = a.getBBox(), B = b.getBBox(); return A.x < B.x + B.width && B.x < A.x + A.width && A.y < B.y + B.height && B.y < A.y + A.height; };
    let face = null, num = null;
    if (s >= 0) {
      const up = rows[s].value > UCL, edge = up ? UCL : LCL, yE = y(edge), yS = y(rows[s].value);
      const isOut = (v) => (up ? v > edge : v < edge);
      // 한쪽 변: 점에서 띠 끝까지 선을 따라감. side -1 왼쪽, +1 오른쪽
      const sideOf = (dir) => {
        let j = s;
        while (j + dir >= 0 && j + dir < n && isOut(rows[j + dir].value)) j += dir;
        const k = j + dir;
        let xc, path = [];
        for (let i = s; i !== j + dir && i >= 0 && i < n; i += dir) path.push([x(i), y(rows[i].value)]);
        if (k < 0 || k >= n) xc = x(j);
        else { const a = rows[j].value, b = rows[k].value, u = (a - edge) / (a - b); xc = x(j) + (x(k) - x(j)) * u; }
        // 그쪽으로 다음 이탈점이 나오기 전까지가 빈 칸
        let far = dir < 0 ? 0 : W;
        for (let i = k; i >= 0 && i < n; i += dir) {
          if (isOut(rows[i].value)) {
            const p = i - dir, a = rows[p].value, b = rows[i].value, u = (a - edge) / (a - b);
            far = x(p) + (x(i) - x(p)) * u - dir * fs * 1.2;
            break;
          }
        }
        if (dir > 0) far = Math.min(far, x1);
        const room = Math.max(0, (far - xc) * dir);
        return { dir, xc, path, far, room };
      };
      const L = sideOf(-1), R = sideOf(1);
      const S = L.room >= R.room ? L : R;
      const wMax = W * (ctx.narrow ? 0.5 : 0.4);
      const xF = S.xc + S.dir * Math.min(S.room, wMax);
      const xs = x(s);
      // 강조 면: 띠 끝(xF→xc) → 선을 따라 점까지 → 점 높이로 xF까지
      const rr = Math.min(parseFloat(ctx.css('--mark-radius')) * 2 || 0, Math.abs(yE - yS) / 4, Math.abs(xF - S.xc) / 4);
      const sw = (S.dir < 0) !== up ? 1 : 0;  // 바깥 모서리 둥글림 방향(화면 시계 방향 = 1)
      const cy = up ? rr : -rr, cx = S.dir < 0 ? rr : -rr;
      const sidePts = S.path.slice().reverse().map((q) => `L${q[0]},${q[1]}`).join(' ');
      const fd = `M${xF},${yE} L${S.xc},${yE} ${sidePts} L${xs},${yS} L${xF + cx},${yS} A${rr},${rr} 0 0 ${sw} ${xF},${yS + cy} Z`;
      face = ctx.focusFill(ctx.svg, { d: fd }, { dir: 'y' });
      // 숫자 자리: 면 가운데 네모 부분(선 따라 기운 쪽 빼고)
      const inner = S.path.reduce((m, q) => (S.dir < 0 ? Math.min(m, q[0]) : Math.max(m, q[0])), S.xc);
      const bx0 = Math.min(xF, S.dir < 0 ? Math.min(S.xc, inner) : Math.max(S.xc, inner)), bx1 = Math.max(xF, S.dir < 0 ? Math.min(S.xc, inner) : Math.max(S.xc, inner));
      const box = { x: bx0, y: Math.min(yS, yE), w: bx1 - bx0, h: Math.abs(yE - yS) };
      const diff = Math.abs(rows[s].value - edge), du = unit === '%' ? '%p' : unit;
      const label = `${rows[s].label}${d.valueText ? ' ' + d.valueText : ''}`;
      const sub = `${up ? (d.upperText || '상한') : (d.lowerText || '하한')}보다 ${f1(diff)}${du} ${up ? '높음' : '낮음'}`;
      num = ctx.numberIn(ctx.svg, { box, value: rows[s].value, unit, digits: 1, label, sub, align: S.dir < 0 ? (up ? 'br' : 'tr') : (up ? 'bl' : 'tl'), on: face, out: 'none', min: ctx.fs(30) });
      if (num.g) placed.push(num.g);
    }

    // 선과 점
    const line = ctx.el('polyline', { class: 'viz-line', points: rows.map((r, i) => `${x(i)},${y(r.value)}`).join(' ') });
    rows.forEach((r, i) => {
      if (!outBy(r.value)) return;
      late.push(ctx.el('circle', { class: 'viz-dot', cx: x(i), cy: y(r.value), r: i === s ? 5.5 : 4.5 }));
    });
    // 강조 밖 이탈점은 점 옆에 값
    rows.forEach((r, i) => {
      if (i === s || !outBy(r.value)) return;
      const upP = r.value > UCL;
      const t = ctx.text(ctx.svg, `${r.label} ${f1(r.value)}${unit}`, { x: x(i), y: y(r.value) + (upP ? -fs * 1.1 : fs * 1.1), size: fs, cls: 'viz-label is-focus', anchor: 'middle', maxW: W * 0.3 });
      if (placed.some((q) => hit(t, q))) t.remove(); else { placed.push(t); late.push(t); }
    });

    // 한계값: 선이 끝난 띠 꼬리 안
    const bandH = yL - yU, tx = W - fs * 0.6;
    if (bandH >= fs * 3.2) {
      [[uT, yU + fs * 0.95], [lT, yL - fs * 0.95]].forEach(([s2, ty]) => {
        const t = ctx.text(ctx.svg, s2, { x: tx, y: ty, size: fs, cls: 'viz-label', anchor: 'end', maxW: W - x1 - fs * 0.6 });
        if (placed.some((q) => hit(t, q))) t.remove(); else { placed.push(t); late.push(t); }
      });
    } else {
      [[uT, yU - fs * 0.8], [lT, yL + fs * 0.8]].forEach(([s2, ty]) => {
        const t = ctx.text(ctx.svg, s2, { x: tx, y: ty, size: fs, cls: 'viz-label', anchor: 'end', maxW: W - x1 - fs * 0.6 });
        if (placed.some((q) => hit(t, q))) t.remove(); else { placed.push(t); late.push(t); }
      });
    }

    // 날짜 눈금: 튄 점의 날은 늘 보임
    const keyIdx = rows.map((r, i) => i).filter((i) => i === s || i === 0 || i === n - 1);
    const tw = Math.max(...rows.map((r) => ctx.measure(r.label, { size: fs, cls: 'viz-label is-focus' }))) + fs;
    const every = n > 1 ? Math.max(1, Math.ceil(tw / Math.max(1, x(1) - x(0)))) : 1;
    const order = keyIdx.concat(rows.map((r, i) => i).filter((i) => !keyIdx.includes(i) && i % Math.max(every, 5) === 4));
    const ticks = [];
    const near = (a, b) => { const A = a.getBBox(), B = b.getBBox(), g = fs * 0.6; return A.x < B.x + B.width + g && B.x < A.x + A.width + g; };
    order.forEach((i) => {
      const t = ctx.text(ctx.svg, rows[i].label, { x: x(i), y: H - fs * 0.8, size: fs, cls: i === s ? 'viz-label is-focus' : 'viz-tick', anchor: 'middle' });
      if (ticks.some((q) => near(t, q)) || placed.some((q) => hit(t, q))) t.remove(); else ticks.push(t);
    });

    const t1 = ctx.enter([band, ...refs], { kind: 'fade', delay: 50, duration: 450 });
    const t2 = ctx.enter(line, { kind: 'draw', delay: t1 - 150, duration: 1200 });
    const t3 = face ? ctx.enter(face, { kind: 'fade', delay: t2 - 100, duration: 550 }) : t2;
    ctx.enter([...late, num && num.g].filter(Boolean), { kind: 'fade', delay: t3 - 200, duration: 450 });
  }
});
