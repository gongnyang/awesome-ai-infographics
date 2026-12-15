/* 정규 Q-Q 그림: 값을 작은 순서로 놓고(세로) 정규분포라면 그 순서에 올 위치(표준정규 분위, 가로)에 찍음. 1·3사분위를 지나는 기준선은 점선,
   정규분포일 때 점이 들 95% 범위(순서 통계량 근사)는 옅은 캡슐 톤 띠와 가는 테, 점은 흰 고리. 띠 밖으로 벗어난 점이 더 많은 꼬리(또는 focus)는
   그 점들을 따라 감싸는 가는 강조 캡슐로 칠하고, 캡슐에 붙은 받침 면(빈 모서리 쪽) 안에 벗어난 점 수, 딸린 글에 끝 점의 실제 값과 기준선 값. 킷 v1.4 */
VIZ.define({
  schema: { rows: { min: 5, max: 300, row: { value: 'num' } } },
  fields: { xLabel: 'text?', xTag: 'text?', yLabel: 'text?', yTag: 'text?', lineText: 'text?', departLabel: 'text?', maxText: 'text?', expectText: 'text?' },
  draw(ctx, d) {
    const { W, H } = ctx;
    const ts = ctx.fs(14);
    const unit = d.unit === undefined ? '' : String(d.unit);
    const vals = d.rows.map((r) => r.value).filter((v) => Number.isFinite(v)).sort((a, b) => a - b);
    const n = vals.length;
    if (n < 5) return ctx.empty('값이 5개보다 적음');
    const rad = parseFloat(ctx.css('--mark-radius')) || 0;

    // 표준정규 분위(Acklam 근사)와 밀도
    const inv = (p) => {
      const a = [-39.69683028665376, 220.9460984245205, -275.9285104469687, 138.357751867269, -30.66479806614716, 2.506628277459239];
      const b = [-54.47609879822406, 161.5858368580409, -155.6989798598866, 66.80131188771972, -13.28068155288572];
      const c = [-0.007784894002430293, -0.3223964580411365, -2.400758277161838, -2.549732539343734, 4.374664141464968, 2.938163982698783];
      const e = [0.007784695709041462, 0.3224671290700398, 2.445134137142996, 3.754408661907416];
      const tail = (q) => (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((e[0] * q + e[1]) * q + e[2]) * q + e[3]) * q + 1);
      if (p < 0.02425) return tail(Math.sqrt(-2 * Math.log(p)));
      if (p > 1 - 0.02425) return -tail(Math.sqrt(-2 * Math.log(1 - p)));
      const q = p - 0.5, r2 = q * q;
      return (((((a[0] * r2 + a[1]) * r2 + a[2]) * r2 + a[3]) * r2 + a[4]) * r2 + a[5]) * q / (((((b[0] * r2 + b[1]) * r2 + b[2]) * r2 + b[3]) * r2 + b[4]) * r2 + 1);
    };
    const phi = (z) => Math.exp(-z * z / 2) / Math.sqrt(2 * Math.PI);
    const quant = (p) => { const h = (n - 1) * p, lo = Math.floor(h); return vals[lo] + (vals[Math.min(n - 1, lo + 1)] - vals[lo]) * (h - lo); };
    const q1 = quant(0.25), q3 = quant(0.75), z3 = inv(0.75);
    const slope = (q3 - q1) / (2 * z3), mid = (q1 + q3) / 2;
    const line = (z) => mid + slope * z;
    const se = (p, z) => slope / phi(z) * Math.sqrt(p * (1 - p) / n);
    const pts = vals.map((v, i) => {
      const p = (i + 0.5) / n, z = inv(p), half = 1.96 * se(p, z), L = line(z);
      return { v, z, p, L, half, out: slope > 0 && Math.abs(v - L) > half ? (v > L ? 1 : -1) : 0 };
    });
    // 강조 꼬리: focus('upper'|'lower') → 띠 밖 점이 더 많은 꼬리(같으면 더 멀리 벗어난 쪽)
    const tailOf = (s) => pts.filter((q) => (s > 0 ? q.z > 0 : q.z < 0) && q.out !== 0);
    const far = (list) => list.reduce((m, q) => Math.max(m, Math.abs(q.v - q.L) - q.half), 0);
    const up = tailOf(1), lo = tailOf(-1);
    let side = d.focus === 'upper' ? 1 : d.focus === 'lower' ? -1 : 0;
    if (!side) side = up.length > lo.length || (up.length === lo.length && far(up) >= far(lo)) ? 1 : -1;
    const dep = side > 0 ? up : lo;

    // 판: 위 y축 이름 줄, 왼쪽 눈금, 아래 눈금 + x축 이름
    const zEnd = pts[n - 1].z, zPad = 0.22;
    const xd = [-zEnd - zPad, zEnd + zPad];
    const bandAt = pts.map((q) => [q.L - q.half, q.L + q.half]).flat().filter(Number.isFinite);
    let [ylo, yhi] = ctx.extent(vals.concat(slope > 0 ? bandAt.filter((v) => v >= vals[0] - (vals[n - 1] - vals[0]) * 0.15 && v <= vals[n - 1] + (vals[n - 1] - vals[0]) * 0.15) : []));
    if (!(yhi > ylo)) { ylo -= 1; yhi += 1; }
    const yd = [ylo - (yhi - ylo) * 0.04, yhi + (yhi - ylo) * 0.05];
    const ty = ctx.ticks(yd[0], yd[1], H > 360 ? 5 : 3);
    const fy = (v) => ctx.fmt(v, { unit: false, digits: Math.abs(yd[1] - yd[0]) < 10 ? 1 : 0 });
    const tickW = Math.max(...ty.values.map((v) => ctx.measure(fy(v), { size: ts, cls: 'viz-tick' }))) + ts * 0.7;
    const headH = ts * 1.9, footH = ts * 3.3;
    const A = { x: tickW, y: headH, w: W - tickW - ts * 0.3, h: Math.max(40, H - headH - footH) };
    const X = ctx.linear(xd, [A.x, A.x + A.w]), Y = ctx.linear(yd, [A.y + A.h, A.y]);
    const r = ctx.clamp(Math.min(W, H) * 0.008, 2.6, 4.6);
    const late = [], dots = [];

    // 95% 띠(옅은 면)와 기준선(점선), 둘 다 판 안으로 자름
    let band = null, ref = null;
    if (slope > 0) {
      const cy = (v) => ctx.clamp(Y(v), A.y, A.y + A.h);
      const upP = pts.map((q) => `${X(q.z)} ${cy(q.L + q.half)}`), dnP = pts.slice().reverse().map((q) => `${X(q.z)} ${cy(q.L - q.half)}`);
      band = ctx.el('g');
      const bf = ctx.el('path', { class: 'viz-cap', d: `M${upP.join('L')}L${dnP.join('L')}Z` }, band);
      bf.style.strokeWidth = '0';
      ctx.el('path', { class: 'viz-hair', d: `M${upP.join('L')}`, fill: 'none' }, band);
      ctx.el('path', { class: 'viz-hair', d: `M${dnP.join('L')}`, fill: 'none' }, band);
      let za = xd[0], zb = xd[1];
      const zl = (yd[0] - mid) / slope, zh = (yd[1] - mid) / slope;
      za = Math.max(za, zl); zb = Math.min(zb, zh);
      if (zb > za) ref = ctx.el('line', { class: 'viz-ref', x1: X(za), y1: Y(line(za)), x2: X(zb), y2: Y(line(zb)) });
    }

    // 강조: 벗어난 꼬리 점을 따라 감싸는 가는 캡슐 + 빈 모서리 쪽으로 붙은 받침 면(위 꼬리면 왼쪽 위, 아래 꼬리면 오른쪽 아래)
    let face = null, num = null, box = null;
    if (dep.length) {
      const P = dep.map((q) => ({ x: X(q.z), y: Y(q.v) }));
      const p0 = P[0], p1 = P[P.length - 1];
      const len = Math.hypot(p1.x - p0.x, p1.y - p0.y) || 1;
      const u = { x: (p1.x - p0.x) / len, y: (p1.y - p0.y) / len }, nv = { x: -u.y, y: u.x };
      const off = Math.max(0, ...P.map((p) => Math.abs((p.x - p0.x) * nv.x + (p.y - p0.y) * nv.y)));
      const rr = ctx.clamp(off + r * 2, 8, 22);
      const a = (p, s) => `${p.x + nv.x * rr * s} ${p.y + nv.y * rr * s}`;
      // 받침 사각형과 같은 감김 방향(화면 기준 시계)으로 그려야 겹친 곳이 구멍이 되지 않음
      const cw = (p1.x - p0.x) * nv.y - (p1.y - p0.y) * nv.x < 0;
      const k = cw ? 1 : -1, sw = cw ? 0 : 1;
      const capD = `M${a(p0, k)}L${a(p1, k)}A${rr} ${rr} 0 0 ${sw} ${a(p1, -k)}L${a(p0, -k)}A${rr} ${rr} 0 0 ${sw} ${a(p0, k)}Z`;
      const pm = { x: (p0.x + p1.x) / 2, y: (p0.y + p1.y) / 2 };
      const pw = ctx.clamp(A.w * 0.46, ts * 9, 360), ph = ctx.clamp(ts * 8.6, 60, A.h * 0.46);
      const py = ctx.clamp(side > 0 ? pm.y - ph + rr * 0.6 : pm.y - rr * 0.6, A.y, A.y + A.h - ph);
      const pl = side > 0 ? { x: Math.max(A.x + ts * 0.5, pm.x - pw), y: py, w: 0, h: ph } : { x: pm.x, y: py, w: 0, h: ph };
      pl.w = side > 0 ? pm.x - pl.x : Math.min(A.x + A.w, pm.x + pw) - pm.x;
      if (pl.w > ts * 5) {
        const rb = Math.min(14, ph / 2);
        const boxD = `M${pl.x + rb} ${pl.y}H${pl.x + pl.w - rb}Q${pl.x + pl.w} ${pl.y} ${pl.x + pl.w} ${pl.y + rb}V${pl.y + pl.h - rb}Q${pl.x + pl.w} ${pl.y + pl.h} ${pl.x + pl.w - rb} ${pl.y + pl.h}H${pl.x + rb}Q${pl.x} ${pl.y + pl.h} ${pl.x} ${pl.y + pl.h - rb}V${pl.y + rb}Q${pl.x} ${pl.y} ${pl.x + rb} ${pl.y}Z`;
        face = ctx.focusFill(ctx.svg, { d: capD + boxD }, { dir: 'x' });
        box = side > 0 ? { x: pl.x + 2, y: pl.y + 2, w: pl.w - rr - 6, h: pl.h - 4 } : { x: pl.x + rr + 4, y: pl.y + 2, w: pl.w - rr - 6, h: pl.h - 4 };
        const ex = side > 0 ? dep[dep.length - 1] : dep[0];
        const vf = (v) => ctx.fmt(v, { unit: false, digits: Math.abs(v) < 10 ? 1 : 0 }) + unit;
        const sub = `${d.maxText || (side > 0 ? '가장 큰 값' : '가장 작은 값')} ${vf(ex.v)}, ${d.expectText || '정규분포라면'} ${vf(ex.L)}`;
        const base = { box, value: dep.length, unit: '개', digits: 0, on: face, out: 'none', align: 'bl', kind: 'diagram', min: ctx.fs(20), max: ctx.num(84) };
        const label = d.departLabel || '직선을 벗어난 점';
        if (box.w > 0) {
          num = ctx.numberIn(ctx.svg, { ...base, label, sub });
          if (num.g && num.dropped.includes('sub')) {
            num.g.remove();
            num = ctx.numberIn(ctx.svg, { ...base, label, sub: `끝 점 ${vf(ex.v)}, ${d.expectText || '정규분포라면'} ${vf(ex.L)}` });
          }
        }
        if (num && !num.g) num = null;
        box = pl;
      }
    }

    // 점: 흰 고리. 강조 꼬리는 캡슐 위 점, 다른 쪽 꼬리의 벗어난 점은 짙은 테
    pts.forEach((q) => {
      const qx = X(q.z), qy = Y(q.v);
      if (face && dep.includes(q)) { dots.push(ctx.el('circle', { class: 'viz-on-dot', cx: qx, cy: qy, r: r * 0.95 })); return; }
      const c = ctx.el('circle', { cx: qx, cy: qy, r });
      c.style.fill = 'var(--box-fill)';
      c.style.stroke = q.out ? 'var(--ink-ramp-1)' : 'var(--ink-ramp-3)';
      c.style.strokeWidth = q.out ? '1.6px' : '1.2px';
      dots.push(c);
    });
    if (num && num.g) ctx.svg.appendChild(num.g);

    // 기준선 이름: 선 아래(위 꼬리일 때) 빈 쪽, 가로 글. 글 왼쪽 끝에서 선보다 아래에 두면 오른쪽으로 갈수록 더 멀어짐
    if (ref && d.lineText !== '') {
      const lt = d.lineText || '정규분포라면 이 선 위';
      const lw = ctx.measure(lt, { size: ts, cls: 'viz-ref-text' });
      const zr = side > 0 ? xd[1] - (xd[1] - xd[0]) * 0.04 : xd[0] + (xd[1] - xd[0]) * 0.04;
      const xr = side > 0 ? X(zr) : X(zr) + lw;
      const xLeft = xr - lw;
      const yAt = side > 0 ? Y(line(X.invert(xLeft))) + ts * 0.9 : Y(line(X.invert(xr))) - ts * 0.9;
      const okY = yAt > A.y + ts && yAt < A.y + A.h - ts * 0.6;
      const hit = dots.some((c) => { const cx = +c.getAttribute('cx'), cy = +c.getAttribute('cy'); return cx > xLeft - r && cx < xr + r && Math.abs(cy - yAt) < ts * 0.6 + r; });
      const inFace = face && box && xr > (side > 0 ? box.x : box.x) && xLeft < box.x + box.w && yAt > box.y && yAt < box.y + box.h;
      if (okY && !hit && !inFace && xLeft > A.x) late.push(ctx.text(ctx.svg, lt, { x: xr, y: yAt, size: ts, cls: 'viz-ref-text', anchor: 'end', keep: false }));
    }

    // 축
    const g = ctx.el('g');
    ty.values.forEach((v) => { if (v >= yd[0] - 1e-9 && v <= yd[1] + 1e-9) ctx.text(g, fy(v), { x: A.x - ts * 0.5, y: Y(v), size: ts, cls: 'viz-tick', anchor: 'end', keep: false }); });
    const zt = W < 520 ? [-2, 0, 2] : [-2, -1, 0, 1, 2];
    zt.forEach((z) => { if (z >= xd[0] && z <= xd[1]) ctx.text(g, z > 0 ? `+${z}` : z < 0 ? `−${-z}` : '0', { x: X(z), y: A.y + A.h + ts * 0.95, size: ts, cls: 'viz-tick', anchor: 'middle', keep: false }); });
    const tag = (s) => ctx.measure(s, { size: ts, cls: 'viz-tick' });
    const yl = `${d.yLabel || '실제 값'}${unit ? ` (${unit})` : ''}`;
    const ylt = ctx.text(g, yl, { x: A.x, y: ts * 0.75, size: ts, cls: 'viz-label', maxW: A.w * 0.7, keep: false });
    if (d.yTag && A.w - ylt.vizW - ts >= tag(d.yTag)) ctx.text(g, d.yTag, { x: A.x + ylt.vizW + ts * 0.5, y: ts * 0.75, size: ts, cls: 'viz-tick', keep: false });
    const xy = A.y + A.h + ts * 2.4, xl = d.xLabel || '정규분포라면 올 위치';
    const xtw = d.xTag ? tag(d.xTag) + ts * 0.5 : 0;
    const xtFit = d.xTag && A.w * 0.9 - ctx.measure(xl, { size: ts, cls: 'viz-label' }) >= xtw;
    if (xtFit) ctx.text(g, d.xTag, { x: A.x + A.w, y: xy, size: ts, cls: 'viz-tick', anchor: 'end', keep: false });
    ctx.text(g, xl, { x: A.x + A.w - (xtFit ? xtw : 0), y: xy, size: ts, cls: 'viz-label', anchor: 'end', maxW: A.w * 0.9, keep: false });
    ctx.el('path', { class: 'viz-axis', d: `M${A.x} ${A.y}V${A.y + A.h}H${A.x + A.w}`, fill: 'none' }, g);
    late.push(g);

    // 등장: 띠·기준선 → 점(작은 값부터) → 강조 면 → 숫자
    ctx.enter(band, { kind: 'fade', duration: 500 });
    const e0 = ctx.enter(ref, { kind: 'draw', delay: 100, duration: 700 });
    const e1 = ctx.enter(dots, { kind: 'fade', delay: Math.max(0, e0 - 400), stagger: Math.min(10, 800 / Math.max(1, dots.length)), duration: 260 });
    const e2 = ctx.enter(face, { kind: 'fade', delay: Math.max(0, e1 - 250), duration: 520 });
    ctx.enter(num && num.g, { kind: 'fade', dy: 8, delay: Math.max(0, e2 - 200), duration: 420 });
    ctx.enter(late, { kind: 'fade', delay: 60, duration: 400 });
  }
});
