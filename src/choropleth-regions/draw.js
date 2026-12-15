/* 시도 육각 단계 색 지도(choropleth, 정밀 표식): 경계 자료 없이 시도 17곳을 같은 크기 육각 칸으로 대략의 자리에 놓고,
   값을 보기 좋은 경계로 나눈 단계(3-5단계)마다 남색 잉크 짙기로 칠함(가장 낮은 단계는 흰 면 + 1px 테). 칸 사이는 흰 틈.
   오른쪽(좁으면 아래) 구간표가 단계와 시도 수. 값이 가장 큰 시도(focus) 칸만 조금 키워 강조 면, 그 안에 이름과 값. 킷 v1.4 */
VIZ.define({
  schema: { rows: { min: 1, max: 20, row: { label: 'text', value: 'num' } } },
  fields: { legend: 'text?', sub: 'text?' },
  draw(ctx, d) {
    const { W, H } = ctx;
    if (W < 160 || H < 110) return ctx.empty('그릴 자리가 너무 좁음');
    const fs = ctx.fs(15), S3 = Math.sqrt(3);
    // 육각 자리 [가로(육각 폭 단위), 줄]. 서쪽이 왼쪽, 북쪽이 위. 제주는 바다 너머라 광주 왼쪽 아래로 조금 띄움
    const POS = {
      경기: [1, 0], 강원: [2, 0],
      인천: [0.5, 1], 서울: [1.5, 1], 충북: [2.5, 1], 경북: [3.5, 1],
      충남: [1, 2], 세종: [2, 2], 대전: [3, 2], 대구: [4, 2],
      전북: [1.5, 3], 경남: [3.5, 3], 울산: [4.5, 3],
      광주: [1, 4], 전남: [2, 4], 부산: [4, 4],
      제주: [0, 4.6]
    };
    const ALIAS = { 서울특별시: '서울', 부산광역시: '부산', 대구광역시: '대구', 인천광역시: '인천', 광주광역시: '광주', 대전광역시: '대전', 울산광역시: '울산', 세종특별자치시: '세종', 경기도: '경기', 강원도: '강원', 강원특별자치도: '강원', 충청북도: '충북', 충청남도: '충남', 전라북도: '전북', 전북특별자치도: '전북', 전라남도: '전남', 경상북도: '경북', 경상남도: '경남', 제주도: '제주', 제주특별자치도: '제주' };
    const keyOf = (s) => ALIAS[s] || (POS[s] ? s : '');

    const seen = new Set();
    const rows = d.rows.filter((r) => { const k = String(r.label); if (seen.has(k) || !Number.isFinite(r.value)) return false; seen.add(k); return true; });
    if (!rows.length) return ctx.empty('값이 있는 지역이 없음');
    const fi = ctx.focus(rows);
    const keys = rows.map((r) => keyOf(String(r.label)));
    const geo = keys.every((k) => k) && new Set(keys).size === keys.length;
    let spots;
    if (geo) spots = keys.map((k) => POS[k]);
    else {
      const cols = Math.max(2, Math.ceil(Math.sqrt(rows.length * 1.6)));
      spots = rows.map((_, i) => { const r = Math.floor(i / cols); return [(i % cols) + (r % 2 ? 0.5 : 0), r]; });
    }

    // 단계: 보기 좋은 경계로 3-5단계
    const vals = rows.map((r) => r.value), vmin = Math.min(...vals), vmax = Math.max(...vals);
    let tk = ctx.ticks(vmin, vmax, 5), cnt = 5;
    while (tk.values.length - 1 > 5 && cnt > 2) { cnt -= 1; tk = ctx.ticks(vmin, vmax, cnt); }
    const edges = tk.values.length >= 2 ? tk.values : [vmin, vmax];
    const nc = Math.max(1, edges.length - 1);
    const classOf = (v) => ctx.clamp(Math.floor((v - edges[0]) / (tk.step || 1)), 0, nc - 1);
    const stepOf = (c) => ctx.clamp(Math.round((nc - 1 - c) * 4 / Math.max(1, nc - 1)), 0, 4);  // 높은 단계가 짙음(0)
    // 단계 칠: 짙기 0 → ink-ramp-1 … 4 → 흰 면 + 테. 글자는 짙은 칸 위 바탕색
    const paint = (el2, st) => {
      if (st >= 4) { el2.setAttribute('class', 'viz-box'); return; }
      el2.style.fill = `var(--ink-ramp-${[1, 2, 3, 4][st]})`;
      el2.style.stroke = 'var(--bg)'; el2.style.strokeWidth = '1.5px';
    };
    const inkOn = (st) => (st <= 1 ? 'var(--bg)' : 'var(--ink)');

    // 판 나눔: 지도 + 구간표(오른쪽, 좁으면 아래)
    const minX = Math.min(...spots.map((p) => p[0])) - 0.5, maxX = Math.max(...spots.map((p) => p[0])) + 0.5;
    const maxR = Math.max(...spots.map((p) => p[1]));
    const unitW = (maxX - minX) * S3, unitH = maxR * 1.5 + 2;  // 반지름 1 기준 크기
    const fmtV = (v) => ctx.fmt(v, { unit: false, digits: 0 });
    const rangeTxt = (c) => `${fmtV(edges[c])}–${fmtV(edges[c] + (tk.step || 0))}`;
    const legendW = Math.max(...Array.from({ length: nc }, (_, c) => ctx.measure(rangeTxt(c), { size: fs, cls: 'viz-label' }))) + fs * 5.2;
    const legT = d.legend ? String(d.legend) : '';
    const side = W - legendW - fs * 2 >= unitW * (H / unitH) * 0.75;
    let r, ox, oy, legX, legY;
    if (side) {
      r = Math.min(H / unitH, (W - legendW - fs * 2) / unitW);
      const mw = unitW * r, total = mw + fs * 2 + legendW;
      ox = Math.max(0, (W - total) / 2); oy = (H - unitH * r) / 2;
      legX = ox + mw + fs * 2; legY = null;
    } else {
      const lh = fs * 2.6;
      r = Math.min((H - lh) / unitH, W / unitW);
      ox = (W - unitW * r) / 2; oy = 0; legX = 0; legY = unitH * r + fs * 0.6;
    }
    const cx = (p) => ox + (p[0] - minX) * S3 * r;
    const cy = (p) => oy + r + p[1] * 1.5 * r;
    const hexD = (x, y, rr) => {
      let s = '';
      for (let k = 0; k < 6; k++) { const a = Math.PI / 180 * (60 * k - 90); s += (k ? 'L' : 'M') + (x + rr * Math.cos(a)).toFixed(1) + ',' + (y + rr * Math.sin(a)).toFixed(1); }
      return s + 'Z';
    };
    const inner = (x, y, rr) => ({ x: x - rr * S3 / 2 * 0.9, y: y - rr * 0.62, w: rr * S3 * 0.9, h: rr * 1.24 });

    // 나머지 칸: 단계 색 + 이름(+값)
    const tiles = [], order = [];
    const fp = fi >= 0 ? [cx(spots[fi]), cy(spots[fi])] : [0, 0];
    rows.forEach((row, i) => {
      if (i === fi) return;
      const x = cx(spots[i]), y = cy(spots[i]), st = stepOf(classOf(row.value));
      const g = ctx.el('g');
      const hx = ctx.el('path', { d: hexD(x, y, r * 0.9) }, g);
      paint(hx, st);
      ctx.el('title', null, hx).textContent = `${row.label} ${ctx.fmt(row.value)}`;
      const name = geo ? keys[i] : String(row.label), b = inner(x, y, r * 0.9);
      // 이름(굵게) + 값(작게) 두 줄, 안 들면 이름만
      const s1 = ctx.fs(15), s2 = ctx.fs(14), vt = ctx.fmt(row.value, { unit: false, format: d.format, digits: 0 });
      const two = b.h >= s1 * 1.2 + s2 * 1.25 && ctx.measure(name, { size: s1, cls: 'viz-in-name' }) <= b.w;
      const t1 = ctx.clip(name, b.w + r * 0.2, { size: s1, cls: 'viz-in-name' });
      if (t1 && b.h >= s1 * 1.05) {
        const a1 = ctx.text(g, t1, { x, y: two ? y - s2 * 0.55 : y, size: s1, cls: 'viz-in-name', anchor: 'middle', keep: false });
        a1.style.fill = inkOn(st);
        if (two) { const a2 = ctx.text(g, vt, { x, y: y + s1 * 0.62, size: s2, cls: 'viz-in-sub', anchor: 'middle', keep: false }); a2.style.fill = inkOn(st); a2.style.fillOpacity = '0.72'; }
      }
      tiles.push(g);
      order.push(Math.hypot(x - fp[0], y - fp[1]));
    });

    // 강조 칸: 키운 육각(이웃 칸 이름은 가리지 않는 크기) + 이름·값
    let face = null, num = null;
    if (fi >= 0) {
      const row = rows[fi], [x, y] = fp, R = r * 1.4;
      face = ctx.focusFill(ctx.svg, { d: hexD(x, y, R) }, { dir: 'y' });
      ctx.el('title', null, face).textContent = `${row.label} ${ctx.fmt(row.value)}`;
      const label = geo ? keys[fi] : ctx.clip(String(row.label), R * 1.4, { size: ctx.fs(20), cls: 'viz-in-name' });
      const base = { value: row.value, unit: d.unit || '', format: d.format, digits: 0, on: face, out: 'none', align: 'bl', min: ctx.fs(18) };
      // 넓고 낮은 사각, 좁고 높은 사각을 넣어 보고 이름을 지키며 숫자가 큰 쪽
      let score = -1;
      [inner(x, y, R), { x: x - R * 0.7, y: y - R * 0.8, w: R * 1.4, h: R * 1.6 }, { x: x - R * 0.78, y: y - R * 0.72, w: R * 1.56, h: R * 1.44 }].forEach((box) => {
        const res = ctx.numberIn(ctx.svg, { ...base, box, label, sub: d.sub });
        if (!res.g) return;
        const sc = res.size * (res.dropped.indexOf('label') >= 0 ? 0.6 : 1);
        if (sc > score) { if (num) num.g.remove(); num = res; score = sc; } else res.g.remove();
      });
      // 작은 판: 단위를 빼고 숫자만이라도 칸 안에
      if (!num) { const res = ctx.numberIn(ctx.svg, { ...base, unit: '', box: { x: x - R * 0.7, y: y - R * 0.5, w: R * 1.4, h: R }, min: ctx.fs(14) }); if (res.g) num = res; }
    }

    // 구간표: 단계 육각 + 구간 + 시도 수. 강조 시도가 든 단계는 이름으로 짚음
    const leg = ctx.el('g');
    const cs = Array.from({ length: nc }, (_, c) => rows.filter((row) => classOf(row.value) === c).length);
    const hr = fs * 0.7;
    if (side) {
      const lineH = ctx.clamp(H / (nc + 2.2), fs * 1.7, fs * 2.8);
      const top = (H - lineH * (nc + (legT ? 1.2 : 0))) / 2;
      if (legT) ctx.text(leg, legT, { x: legX, y: top + lineH * 0.4, size: fs, cls: 'viz-label', maxW: W - legX - 4, lines: 2, keep: false });
      for (let c = nc - 1, k = 0; c >= 0; c--, k++) {
        const y = top + (legT ? lineH * 1.2 : 0) + lineH * (k + 0.5);
        const has = fi >= 0 && classOf(rows[fi].value) === c;
        if (has) ctx.focusFill(leg, { d: hexD(legX + hr, y, hr) }, { dir: 'y' });
        else paint(ctx.el('path', { d: hexD(legX + hr, y, hr) }, leg), stepOf(c));
        ctx.text(leg, rangeTxt(c), { x: legX + hr * 2 + fs * 0.6, y, size: fs, cls: has ? 'viz-label is-focus' : 'viz-label', keep: false });
        const tw = ctx.measure(rangeTxt(c), { size: fs, cls: 'viz-label' });
        ctx.text(leg, `${cs[c]}곳`, { x: legX + hr * 2 + fs * 1.2 + tw, y, size: fs, cls: 'viz-tick', maxW: Math.max(0, W - (legX + hr * 2 + fs * 1.2 + tw)), keep: false });
      }
    } else {
      let x = legX;
      for (let c = nc - 1; c >= 0; c--) {
        const t = rangeTxt(c), tw = ctx.measure(t, { size: fs, cls: 'viz-label' });
        if (x + hr * 2 + fs * 0.4 + tw > W) break;
        const has = fi >= 0 && classOf(rows[fi].value) === c;
        if (has) ctx.focusFill(leg, { d: hexD(x + hr, legY + hr, hr) }, { dir: 'y' });
        else paint(ctx.el('path', { d: hexD(x + hr, legY + hr, hr) }, leg), stepOf(c));
        ctx.text(leg, t, { x: x + hr * 2 + fs * 0.4, y: legY + hr, size: fs, cls: has ? 'viz-label is-focus' : 'viz-label', keep: false });
        x += hr * 2 + fs * 1.4 + tw;
      }
    }

    // 등장: 강조 칸 → 숫자 → 가까운 칸부터 퍼지듯 → 구간표
    const t0 = ctx.enter(face, { kind: 'fade', duration: 450 });
    ctx.enter(num && num.g, { kind: 'fade', delay: t0 - 150, duration: 350, dy: 6 });
    const maxD = Math.max(1, ...order);
    tiles.forEach((g, k) => ctx.enter(g, { kind: 'fade', delay: 200 + order[k] / maxD * 500, duration: 320 }));
    ctx.enter(leg, { kind: 'fade', delay: 650, duration: 400 });
  }
});
