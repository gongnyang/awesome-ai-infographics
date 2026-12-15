/* 부분 의존 곡선 + 개별 조건 기대(정밀 표식): 건물마다 다른 조건을 고정하고 외기온만 바꾼 예측치(ICE)를 가는 선 30가닥으로,
   그 평균(PDP)을 굵은 남색 선으로. ICE 전체 폭은 옅은 톤 + 가는 테 띠로 깔아 퍼짐을 보임.
   평균선의 기울기가 가장 크게 바뀌는 온도만 강조: 평균선 위 그 점에서 위로 올라가는 줄기와 위쪽 받침이 한 몸인 표식,
   받침 안에 그 온도와 앞뒤 평균 기울기. 선 이름은 오른쪽 끝. 바탕 모눈 없음. 킷 v1.4 */
VIZ.define({
  schema: { rows: { min: 3, max: 200, row: { temp: 'num', loads: 'list' } } },
  fields: { at: 'num?', xName: 'text?', yName: 'text?', iceName: 'text?', pdpName: 'text?', bendName: 'text?', slopeUnit: 'text?' },
  draw(ctx, d) {
    const { W, H } = ctx;
    const str = (v, k) => (v === undefined || v === null ? k : String(v));
    const rows = d.rows.filter((r) => isFinite(r.temp) && Array.isArray(r.loads) && r.loads.length && r.loads.every(Number.isFinite))
      .sort((a, b) => a.temp - b.temp)
      .filter((r, i, a) => i === 0 || r.temp !== a[i - 1].temp);
    const n = rows.length;
    if (n < 3 || rows.some((r) => r.loads.length !== rows[0].loads.length)) return ctx.empty('온도 3점 이상, 건물별 예측값 수가 같아야 함');
    const m = rows[0].loads.length;
    const f = ctx.fs(16), ft = ctx.fs(14);
    const narrow = W < 620, tiny = W < 460;
    const mw = (s, size, cls) => (s ? ctx.measure(s, { size, cls }) : 0);
    const v1 = (v) => ctx.fmt(v, { unit: false, digits: 1 });
    const means = rows.map((r) => r.loads.reduce((s, v) => s + v, 0) / m);
    const mins = rows.map((r) => Math.min(...r.loads)), maxs = rows.map((r) => Math.max(...r.loads));
    const slope = (j) => ctx.div(means[j + 1] - means[j], rows[j + 1].temp - rows[j].temp);

    // 꺾이는 점: data.at 이 있으면 그 온도, 없으면 앞뒤 기울기 차가 가장 큰 점
    let bi = d.at !== undefined ? rows.findIndex((r) => r.temp === d.at) : -1;
    if (bi <= 0 || bi >= n - 1) {
      bi = 1; let ch = -Infinity;
      for (let i = 1; i < n - 1; i++) { const c = Math.abs(slope(i) - slope(i - 1)); if (c > ch) { ch = c; bi = i; } }
    }
    const sBefore = ctx.div(means[bi] - means[0], rows[bi].temp - rows[0].temp);
    const sAfter = ctx.div(means[n - 1] - means[bi], rows[n - 1].temp - rows[bi].temp);
    const yUnit = str(d.unit, 'kW'), xUnit = '°C';
    const slopeUnit = str(d.slopeUnit, `${yUnit}/${xUnit}`);

    // 오른쪽 선 이름 칸
    const nm = [
      { name: str(d.pdpName, '평균 PDP'), val: `${v1(means[n - 1])} ${yUnit}`, y: means[n - 1] },
      { name: str(d.iceName, `건물별 ICE ${m}동`), val: `${v1(mins[n - 1])}–${v1(maxs[n - 1])} ${yUnit}`, y: maxs[n - 1] }
    ];
    const RM = Math.min(Math.max(...nm.map((o) => Math.max(mw(o.name, f, 'viz-label'), narrow ? 0 : mw(o.val, ft, 'viz-tick')))) + f * 0.9, W * (narrow ? 0.3 : 0.24));

    const lo0 = Math.min(...mins), hi0 = Math.max(...maxs);
    const T = ctx.ticks(lo0, hi0, tiny ? 3 : 5);
    const yLo = Math.max(T.lo, lo0 - (hi0 - lo0) * 0.05);
    T.values = T.values.filter((v) => v >= yLo - 1e-9);
    const tickTxt = (v) => v1(v);
    const LM = Math.max(...T.values.map((v) => mw(tickTxt(v), ft, 'viz-tick'))) + ft * 0.7;
    const yNameOn = !tiny;
    const TM = yNameOn ? ft * 1.9 : f * 0.6;
    const BM = ft * 1.9;
    const x0 = LM, x1 = W - RM, y0 = TM, y1 = H - BM;
    const X = ctx.linear([rows[0].temp, rows[n - 1].temp], [x0 + f * 0.3, x1 - f * 0.3]);
    const Y = ctx.linear([yLo, T.hi], [y1, y0]);
    const svg = ctx.svg;

    // 눈금
    const gAx = ctx.el('g');
    T.values.forEach((v) => ctx.text(gAx, tickTxt(v), { x: LM - ft * 0.5, y: Y(v), size: ft, cls: 'viz-tick', anchor: 'end' }));
    if (yNameOn) ctx.text(gAx, str(d.yName, `냉방 수요 예측 (${yUnit})`), { x: 0, y: ft * 0.7, size: ft, cls: 'viz-label', maxW: W * 0.6 });
    const xT = ctx.ticks(rows[0].temp, rows[n - 1].temp, tiny ? 3 : 6).values.filter((v) => v >= rows[0].temp && v <= rows[n - 1].temp);
    const xName = str(d.xName, '외기온');
    const xnW = narrow ? 0 : mw(`${xName} (${xUnit})`, ft, 'viz-label') + f;
    const placed = [];
    [rows[bi].temp].concat(xT).forEach((v, i) => {
      const s = v1(v) + (i === 0 ? xUnit : ''), w = mw(s, ft, 'viz-tick'), cx = X(v);
      const l = cx - w / 2 - ft * 0.5, r = cx + w / 2 + ft * 0.5;
      if (i && (placed.some((p) => l < p[1] && r > p[0]) || r > x1 - xnW)) return;
      placed.push([l, r]);
      ctx.text(gAx, s, { x: cx, y: y1 + ft * 0.95, size: ft, cls: 'viz-tick' + (i === 0 ? ' is-focus' : ''), anchor: 'middle' });
    });
    if (!narrow) ctx.text(gAx, `${xName} (${xUnit})`, { x: x1, y: y1 + ft * 0.95, size: ft, cls: 'viz-label', anchor: 'end' });
    ctx.el('line', { class: 'viz-axis', x1: x0, x2: x1, y1, y2: y1 }, gAx);

    // ICE 폭 띠(옅은 톤 + 가는 테)
    const up = rows.map((r, k) => `${X(r.temp)},${Y(maxs[k])}`), dn = rows.map((r, k) => `${X(r.temp)},${Y(mins[k])}`);
    const env = ctx.el('path', { class: 'viz-cap', d: `M${up.join(' L')} L${dn.slice().reverse().join(' L')} Z` });
    env.style.opacity = '.85';

    // ICE 가는 선: 출발값 순으로 짙기 3단계
    const gIce = ctx.el('g');
    const order = rows[0].loads.map((v, j) => j).sort((a, b) => rows[0].loads[a] - rows[0].loads[b]);
    order.forEach((j, rank) => {
      const p = ctx.el('path', { class: 'viz-pipe ' + ['r4', 'r3', 'r4'][rank % 3], d: rows.map((r, k) => `${k ? 'L' : 'M'}${X(r.temp)},${Y(r.loads[j])}`).join(' ') }, gIce);
      p.style.strokeWidth = '1px';
    });
    gIce.style.opacity = '.75';

    // 평균 PDP
    const mPath = rows.map((r, k) => `${k ? 'L' : 'M'}${X(r.temp)},${Y(means[k])}`).join(' ');
    const halo = ctx.el('path', { d: mPath });
    halo.style.fill = 'none'; halo.style.stroke = 'var(--bg)'; halo.style.strokeWidth = '7px'; halo.style.strokeLinejoin = 'round'; halo.style.opacity = '.85';
    const mean = ctx.el('path', { class: 'viz-pipe r1', d: mPath });
    mean.style.strokeWidth = '3px';
    const nr = Math.max(3.5, f * 0.3);
    const ends = [0, n - 1].map((k) => {
      const g = ctx.el('g');
      ctx.el('circle', { class: 'viz-node', cx: X(rows[k].temp), cy: Y(means[k]), r: nr }, g);
      ctx.el('circle', { class: 'viz-core', cx: X(rows[k].temp), cy: Y(means[k]), r: nr * 0.45 }, g);
      return g;
    });

    // 강조: 꺾이는 점에서 위로 줄기 + 위쪽 받침(ICE 띠 위 빈 자리)
    const bx = X(rows[bi].temp), by = Y(means[bi]);
    const stW = ctx.clamp(f * 0.7, 9, 15);
    const envTopAt = (x) => {
      if (x <= X(rows[0].temp)) return Y(maxs[0]);
      if (x >= X(rows[n - 1].temp)) return Y(maxs[n - 1]);
      const k = rows.findIndex((r) => X(r.temp) >= x);
      const a = X(rows[k - 1].temp), b = X(rows[k].temp), t = ctx.div(x - a, b - a);
      return Y(maxs[k - 1] * (1 - t) + maxs[k] * t);
    };
    const pTop = y0 + f * 0.2;
    let pw = Math.min(Math.max(f * 11, (x1 - x0) * 0.4), x1 - x0);
    const maxPh = (y1 - y0) * 0.36;
    const floorOf = (px, w) => { let q = Infinity; for (let i = 0; i <= 20; i++) q = Math.min(q, envTopAt(px + w * i / 20)); return q - f * 0.6; };
    // 받침 자리: 줄기를 오른쪽 끝 근처에 두고 왼쪽(평평한 구간 위)으로 펼침
    let px = ctx.clamp(bx + stW / 2 + f * 0.6 - pw, x0, x1 - pw), ph = 0;
    for (let tries = 0; tries < 12; tries++) {
      ph = Math.min(maxPh, floorOf(px, pw) - pTop);
      if (ph >= f * 4.4 || pw <= f * 8) break;
      pw -= f * 0.6; px = ctx.clamp(bx + stW / 2 + f * 0.6 - pw, x0, x1 - pw);
    }
    ph = Math.max(ph, f * 3);
    const plinth = { x: px, y: pTop, w: pw, h: ph };
    const stem = { x: bx - stW / 2, y: pTop + ph, w: stW, h: Math.max(by + stW / 2 - (pTop + ph), stW) };
    const face = ctx.focusFill(svg, { stem, plinth, side: 'top', r: 14, fillet: 10 }, { dir: 'y' });
    ctx.el('circle', { class: 'viz-on-dot', cx: bx, cy: by, r: stW * 0.26 }, face);

    const sv = (v) => (v >= 0 ? '+' : '−') + v1(Math.abs(v));
    const opt = { box: face.vizPlinth, value: rows[bi].temp, unit: xUnit, digits: 1, on: face, out: 'none', kind: 'diagram', align: 'center', labelLines: 2, labelMaxW: pw - f * 1.2, max: Math.max(ctx.fs(26), ph * 0.42) };
    let num = ctx.numberIn(svg, { ...opt, label: str(d.bendName, '기울기가 커지는 온도'), sub: `기울기 ${sv(sBefore)} → ${sv(sAfter)} ${slopeUnit}` });
    if (num.g && (num.dropped || []).includes('label')) { num.g.remove(); num = ctx.numberIn(svg, { ...opt, label: str(d.bendName, '기울기가 커지는 온도'), shrink: false }); }
    if (!num.g) num = ctx.numberIn(svg, { ...opt, min: ctx.fs(20) });

    // 선 이름(오른쪽 끝, 겹치면 벌림)
    const gName = ctx.el('g');
    const lab = nm.map((o) => ({ ...o, py: Y(o.y) }));
    const need = f * 1.15 + (narrow ? 0 : ft * 1.2);
    const yMin = f * 0.6, yMax = y1 - (narrow ? f * 0.6 : ft * 1.8);
    // 0: 평균(아래), 1: ICE 위 끝(위)
    lab[1].py = ctx.clamp(lab[1].py, yMin, yMax - need);
    lab[0].py = ctx.clamp(Math.max(lab[0].py, lab[1].py + need), yMin + need, yMax);
    lab.forEach((o, i) => {
      const lx = x1 + f * 0.5;
      ctx.text(gName, o.name, { x: lx, y: o.py, size: f, cls: 'viz-label' + (i === 0 ? '' : ''), maxW: RM - f * 0.5 });
      if (!narrow) ctx.text(gName, o.val, { x: lx, y: o.py + f * 1.05, size: ft, cls: 'viz-tick', maxW: RM - f * 0.5 });
    });

    // 겹 순서
    [gAx, env, gIce, halo, mean].concat(ends, [face, num && num.g, gName]).forEach((el) => { if (el) svg.appendChild(el); });

    // 등장: 눈금 → 띠 → ICE → 평균 → 강조 → 숫자
    const t0 = ctx.enter(gAx, { kind: 'fade', delay: 40, duration: 300 });
    const t1 = ctx.enter([env, gIce], { kind: 'fade', delay: t0 * 0.6, duration: 420 });
    const t2 = ctx.enter([halo, mean], { kind: 'draw', delay: t1 * 0.8, duration: 650 });
    ctx.enter(ends.concat([gName]), { kind: 'fade', delay: t2 * 0.8, duration: 300 });
    const t3 = ctx.enter(face, { kind: 'grow', axis: 'y', delay: t2 * 0.95, duration: 420 });
    ctx.enter(num && num.g, { kind: 'fade', delay: t3 * 0.92, duration: 320 });
  }
});
