/* 조인 4종: 왼쪽 표·오른쪽 표와 네 결과 표(겹치는 키만·왼쪽 키 전부·오른쪽 키 전부·모든 키)를 나란히 두고,
   같은 키는 모든 표에서 같은 줄 높이에 맞춤. 결과에서 빠진 줄은 빈 자리, 짝이 없는 칸은 점선 칸 NaN.
   칸은 흰 면 + 가는 테(양쪽 표에 다 있는 키), 옅은 톤 캡슐(한쪽에만 있는 키). 강조는 강조 표(기본 left)의
   짝 없는 줄들의 빈 열 하나만 칠하고 그 안에 NaN. 코드 이름(how)은 고정폭 글자만. 킷 v1.4 정밀 표식 */
VIZ.define({
  schema: {
    left: { min: 1, max: 5, row: { key: 'text', value: 'text|num?' } },
    right: { min: 0, max: 5, row: { key: 'text', value: 'text|num?' } }
  },
  fields: { keyName: 'text?', leftName: 'text?', leftCol: 'text?', rightName: 'text?', rightCol: 'text?', missingNote: 'text?', labels: 'any?' },
  draw(ctx, d) {
    const { W, H } = ctx;
    const isObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
    const uniq = (rows) => {
      const seen = new Set();
      return rows.filter((r) => { const k = String(r.key); if (seen.has(k)) return false; seen.add(k); return true; });
    };
    const Lr = uniq(d.left), Rr = uniq(d.right);
    if (!Lr.length) return ctx.empty('왼쪽 표가 비어 있음');
    const lMap = new Map(Lr.map((r) => [String(r.key), r])), rMap = new Map(Rr.map((r) => [String(r.key), r]));

    // 줄 자리: 왼쪽에만 있는 키 → 양쪽 다 있는 키 → 오른쪽에만 있는 키 (짝 없는 줄이 한 묶음이 되게)
    const lanes = [];
    Lr.forEach((r) => { if (!rMap.has(String(r.key))) lanes.push({ key: String(r.key), kind: 'l' }); });
    Lr.forEach((r) => { if (rMap.has(String(r.key))) lanes.push({ key: String(r.key), kind: 'b' }); });
    Rr.forEach((r) => { if (!lMap.has(String(r.key))) lanes.push({ key: String(r.key), kind: 'r' }); });
    const n = lanes.length;

    const HOWS = ['inner', 'left', 'right', 'outer'];
    const keepOf = { inner: (k) => k === 'b', left: (k) => k !== 'r', right: (k) => k !== 'l', outer: () => true, L: (k) => k !== 'r', R: (k) => k !== 'l' };
    const DEF = { inner: '겹치는 키만', left: '왼쪽 키 전부', right: '오른쪽 키 전부', outer: '모든 키' };
    const lab = isObj(d.labels) ? d.labels : {};
    const howName = (h) => (typeof lab[h] === 'string' && lab[h] ? lab[h] : DEF[h]);
    const fHow = typeof d.focus === 'string' && HOWS.includes(d.focus) ? d.focus : 'left';

    // 강조 묶음: 강조 표에서 짝이 없어 빈 칸이 생긴 줄. 없으면 강조 표 전체를 면으로(큰 NaN 없음)
    const idx = (kind) => lanes.map((ln, i) => (ln.kind === kind ? i : -1)).filter((i) => i >= 0);
    let fl = fHow === 'left' ? idx('l') : fHow === 'right' ? idx('r') : fHow === 'outer' ? (idx('l').length ? idx('l') : idx('r')) : [];
    const hasMiss = fl.length > 0;
    const missCol = hasMiss ? (lanes[fl[0]].kind === 'l' ? 1 : 0) : -1;
    if (!hasMiss) fl = lanes.map((ln, i) => (keepOf[fHow](ln.kind) ? i : -1)).filter((i) => i >= 0);
    const inF = new Set(fl);

    // 값 글
    const valText = (v) => (v === undefined || v === null || v === '' ? null
      : typeof v === 'number' ? ctx.fmt(v, { unit: false, digits: 2 }) : String(v));
    const leftVal = (k) => (lMap.has(k) ? valText(lMap.get(k).value) : null);
    const rightVal = (k) => (rMap.has(k) ? valText(rMap.get(k).value) : null);

    // 글자 크기
    const f = ctx.fs(17), ft = ctx.fs(14), fh = ctx.fs(17);
    const pad = Math.round(f * 0.55), cg = Math.max(2, Math.round(f * 0.16));
    const mw = (s, size, cls) => ctx.measure(s, { size, cls });

    // 열 폭
    const keyName = d.keyName || '키';
    let keyW = Math.max(...lanes.map((ln) => mw(ln.key, f, 'viz-in-value')), mw(keyName, ft, 'viz-tick')) + pad * 2;
    keyW = ctx.clamp(keyW, f * 2.6, W * 0.13);
    const tight = W < 900;
    const tg = Math.round(f * (tight ? 0.5 : 0.75)), sg = Math.round(f * (tight ? 1.2 : 1.9));
    const fixed = keyW + tg * 2 + sg + tg * 3 + cg * 4;
    let heroX = hasMiss ? 0.9 : 0;
    let colW = (W - fixed) / (10 + heroX);
    if (heroX && colW < f * 2.6) { heroX = 0.45; colW = (W - fixed) / (10 + heroX); }

    // 표 목록
    const tables = [];
    let x = keyW + tg;
    const addTable = (id, title, tag, cols) => {
      const t = { id, title, tag, x, cols: [] };
      cols.forEach((c, j) => {
        const w = colW * (1 + (id === fHow && j === missCol ? heroX : 0));
        t.cols.push({ ...c, x, w });
        x += w + (j < cols.length - 1 ? cg : 0);
      });
      t.w = x - t.x;
      tables.push(t);
      return t;
    };
    const colA = { head: d.leftCol || '값', get: leftVal }, colB = { head: d.rightCol || '값', get: rightVal };
    addTable('L', d.leftName || '왼쪽 표', '왼쪽', [colA]); x += tg;
    addTable('R', d.rightName || '오른쪽 표', '오른쪽', [colB]); x += sg;
    HOWS.forEach((h, i) => { addTable(h, howName(h), `how="${h}"`, [colA, colB]); if (i < 3) x += tg; });
    // 꼬리표: 무리(원래 두 표 / 결과 넷)마다 모든 표에 들어가는 가장 긴 꼴 하나. 안 들어가면 그 무리는 꼬리표 없음
    const pillW = (s) => mw(s, ft, 'viz-tick') + ft * 0.9;
    const pickTag = (ts, forms) => {
      const ok = forms.find((fn) => ts.every((t) => pillW(fn(t)) <= t.w));
      ts.forEach((t) => { t.tag = ok ? ok(t) : null; });
    };
    pickTag(tables.slice(0, 2), [(t) => (t.id === 'L' ? '왼쪽' : '오른쪽')]);
    pickTag(tables.slice(2), [(t) => `how="${t.id}"`, (t) => t.id]);

    // 머리 높이: 이름(한두 줄) + 꼬리표 + 열 이름. 줄 높이가 모자라면 꼬리표 → 강조 줄 배율 순으로 덜어 냄
    const nameLines = Math.max(...tables.map((t) => ctx.wrap(t.title, t.w, { size: fh, cls: 'viz-label' }, 2).length));
    const nameH = fh * 1.3 * nameLines, tagH = ft * 1.95, colH = ft * 1.55, headGap = f * 0.25;
    let plan = null;
    for (const tagOn of [true, false]) {
      for (const wF of [2.1, 1.7, 1.35, 1]) {
        const headH = nameH + (tagOn ? tagH : 0) + colH + headGap;
        const units = n + (wF - 1) * fl.length;
        const lh = Math.min((H - headH) / units, f * 3.4);
        if (lh >= f * 1.5 || (!tagOn && wF === 1)) { plan = { tagOn, wF, headH, lh }; break; }
      }
      if (plan) break;
    }
    const { tagOn, wF, headH, lh } = plan;
    const laneY = [], laneH = [];
    let yy = headH;
    lanes.forEach((ln, i) => { laneY.push(yy); laneH.push(lh * (inF.has(i) ? wF : 1)); yy += laneH[i]; });
    const rad = Math.min(parseFloat(ctx.css('--mark-radius')) || 0, lh / 4);
    const markOf = (kind) => (kind === 'b' ? 'viz-box' : 'viz-cap');   // 양쪽 다 있는 키는 흰 면, 한쪽에만 있는 키는 옅은 톤

    const yName = fh * 0.65 * (nameLines === 1 ? 1 : 1.3);
    const yTag = nameH + tagH * 0.5, yCol = nameH + (tagOn ? tagH : 0) + colH * 0.5;
    const pill = (g, s, x0, maxW, focus) => {
      ctx.text(g, s, { x: x0, y: yTag, size: ft, cls: 'viz-mono ' + (focus ? 'viz-label is-focus' : 'viz-tick'), maxW });
    };

    // 칸 글: 여유가 있으면 왼쪽 안쪽, 빠듯하면 가운데
    const cellText = (g, s, c, cy, cls) => {
      const tw = mw(s, f, cls);
      if (tw + pad * 2 <= c.w) return ctx.text(g, s, { x: c.x + pad, y: cy, size: f, cls });
      return ctx.text(g, s, { x: c.x + c.w / 2, y: cy, size: f, cls, anchor: 'middle', maxW: c.w - 4 });
    };

    // 키 열
    const keyG = ctx.el('g');
    ctx.text(keyG, keyName, { x: 0, y: yCol, size: ft, cls: 'viz-tick', maxW: keyW });
    const onTag = `on="${keyName}"`;
    if (tagOn && mw(onTag, ft, 'viz-tick') + ft * 0.9 <= keyW + tg * 0.4) pill(keyG, onTag, 0, keyW + tg * 0.4, false);
    lanes.forEach((ln, i) => {
      const y0 = laneY[i] + cg, h0 = laneH[i] - cg * 2;
      ctx.el('rect', { class: markOf(ln.kind), x: 0.5, y: y0 + 0.5, width: keyW - 1, height: h0 - 1, rx: rad }, keyG);
      cellText(keyG, ln.key, { x: 0, w: keyW }, y0 + h0 / 2, 'viz-in-value on-bg');
    });

    // 표
    const groups = [];
    let face = null, numRes = null;
    tables.forEach((t) => {
      const g = ctx.el('g');
      groups.push(g);
      const isF = t.id === fHow;
      ctx.text(g, t.title, { x: t.x, y: yName, size: fh, cls: 'viz-label' + (isF ? ' is-focus' : ''), maxW: t.w, lines: nameLines });
      if (tagOn && t.tag) pill(g, t.tag, t.x, t.w, isF);
      t.cols.forEach((c) => ctx.text(g, c.head, { x: c.x + Math.min(pad, Math.max(2, (c.w - mw(c.head, ft, 'viz-tick')) / 2)), y: yCol, size: ft, cls: 'viz-tick', maxW: c.w - 2 }));
      lanes.forEach((ln, i) => {
        if (!keepOf[t.id](ln.kind)) return;
        const y0 = laneY[i] + cg, h0 = laneH[i] - cg * 2;
        t.cols.forEach((c, j) => {
          if (isF && hasMiss && inF.has(i) && j === missCol) return;   // 강조 표식으로 따로 그림
          const v = c.get(ln.key);
          if (v === null) {
            ctx.el('rect', { class: 'viz-outline is-plan', x: c.x + 0.75, y: y0 + 0.75, width: c.w - 1.5, height: h0 - 1.5, rx: rad }, g);
            cellText(g, 'NaN', c, y0 + h0 / 2, 'viz-tick');
          } else {
            ctx.el('rect', { class: markOf(ln.kind), x: c.x + 0.5, y: y0 + 0.5, width: c.w - 1, height: h0 - 1, rx: rad }, g);
            cellText(g, v, c, y0 + h0 / 2, 'viz-in-value on-bg');
          }
        });
      });
      if (!isF || !hasMiss || missCol < 0) return;
      // 강조 표식: 짝 없는 줄들의 빈 열 하나(그 열만 칠함)
      const a = fl[0], b = fl[fl.length - 1], c = t.cols[missCol];
      const fy = laneY[a] + cg, fhh = laneY[b] + laneH[b] - cg - fy;
      face = ctx.focusFill(ctx.svg, { x: c.x, y: fy, w: c.w, h: fhh, r: Math.min(rad * 2, fhh / 4) }, { dir: 'y' });
      const box = { x: c.x, y: fy, w: c.w, h: fhh };
      const base = { box, value: 'NaN', on: face, out: 'none', align: 'bl', min: Math.round(f * 1.4), max: ctx.num(64) };
      for (const o of [{ label: d.missingNote || '짝 없음', labelLines: 2, labelMaxW: c.w - pad * 2 }, {}]) {
        numRes = ctx.numberIn(face, { ...base, ...o });
        if (numRes.g) break;
      }
      if (!numRes.g) {
        const tx = c.x + pad;
        numRes = { g: ctx.text(face, 'NaN', { x: tx, y: fy + fhh / 2, size: Math.round(f * 1.3), cls: 'viz-in-value ' + ctx.onClass(face, tx, fy + fhh / 2), maxW: c.w - pad * 1.5 }) };
      }
    });

    // 등장: 키 열·원래 두 표 → 결과 표 차례 → 강조 면 → NaN
    const t0 = ctx.enter([keyG, groups[0], groups[1]], { kind: 'fade', delay: 100, stagger: 120, duration: 450 });
    const t1 = ctx.enter(groups.slice(2), { kind: 'fade', dx: -10, delay: t0 * 0.8, stagger: 140, duration: 450 });
    const t2 = ctx.enter(face, { kind: 'fade', delay: t1 * 0.85, duration: 500 });
    if (numRes && numRes.g && numRes.g.parentNode) ctx.enter(numRes.g, { kind: 'fade', delay: t2 * 0.9, duration: 400 });
  }
});
