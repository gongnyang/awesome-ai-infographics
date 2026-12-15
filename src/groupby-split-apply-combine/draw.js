/* groupby 나누기-계산-합치기: 원래 표 → 키별 묶음(띠가 줄마다 제자리를 따라감) → 묶음마다 더하기 식 → 키당 한 줄 결과 표.
   칸은 흰 면 + 가는 테(키 칸은 옅은 톤 캡슐), 줄이 묶음으로 가는 길은 남색 가는 선. 강조 키의 길만 강조 그라디언트,
   묶음 → 결과 선의 굵기는 합의 크기. 결과 표의 강조 키 줄 하나만 강조 면으로 키워 합을 넣음.
   코드 이름(groupby, sum)은 고정폭 글자만. 묶음 순서는 pandas 기본처럼 키 이름 순. 킷 v1.4 정밀 표식 */
VIZ.define({
  schema: { rows: { min: 1, max: 10, row: { key: 'text', value: 'num' } } },
  fields: { keyName: 'text?', valueName: 'text?', sumName: 'text?', keyTag: 'text?', aggTag: 'text?', stageNames: 'list?' },
  draw(ctx, d) {
    const { W, H } = ctx;
    const rows = d.rows.map((r) => ({ key: String(r.key), value: r.value }));
    const n = rows.length;
    if (!n) return ctx.empty('값이 없음');

    // 묶음: 키 이름 순(pandas groupby 기본 sort=True)
    const keys = Array.from(new Set(rows.map((r) => r.key))).sort((a, b) => a.localeCompare(b, 'ko'));
    const groups = keys.map((k) => {
      const members = rows.map((r, i) => (r.key === k ? i : -1)).filter((i) => i >= 0);
      return { key: k, members, sum: members.reduce((s, i) => s + rows[i].value, 0) };
    });
    const T = groups.length;
    let fi = ctx.focus(groups.map((g) => ({ label: g.key, value: g.sum })), undefined, { fallback: 'max' });
    if (fi < 0) fi = 0;

    // 글자·숫자
    const f = ctx.fs(17), ft = ctx.fs(14), fh = ctx.fs(17);
    const pad = Math.round(f * 0.55), cg = Math.max(2, Math.round(f * 0.16));
    const mw = (s, size, cls) => ctx.measure(s, { size, cls });
    const vt = (v) => (v < 0 ? '−' : '') + ctx.fmt(Math.abs(v), { unit: false, digits: 2 });
    const toneOf = (gi) => (gi === fi ? -1 : [1, 3, 2, 4, 0][(gi < fi ? gi : gi - 1) % 5]);
    const SN = Array.isArray(d.stageNames) && d.stageNames.length >= 4 ? d.stageNames.map(String) : ['원래 표', '나누기', '계산', '합치기'];
    const keyName = d.keyName || '키', valName = d.valueName || '값', sumName = d.sumName || '합';

    // 더하기 식(길면 띄어쓰기를 빼고, 그래도 길면 자름)
    const formula = (g, tight) => g.members.map((i, j) => {
      const v = rows[i].value, s = vt(Math.abs(v));
      return j === 0 ? vt(v) : (v < 0 ? (tight ? '−' : ' − ') : (tight ? '+' : ' + ')) + s;
    }).join('');

    // 폭
    const keyW = ctx.clamp(Math.max(...keys.map((k) => mw(k, f, 'viz-in-value')), mw(keyName, ft, 'viz-tick')) + pad * 2, f * 2.6, W * 0.11);
    const valW = ctx.clamp(Math.max(...rows.map((r) => mw(vt(r.value), f, 'viz-in-value')), mw(valName, ft, 'viz-tick')) + pad * 2, f * 2.4, W * 0.09);
    const tabW = keyW + cg + valW;
    const fW = Math.max(...groups.map((g) => mw(formula(g, false), f, 'viz-in-value'))) + pad * 2;
    let applyW = ctx.clamp(fW, f * 4, W * 0.2);
    let rib1 = ctx.clamp(W * 0.06, f * 1.6, f * 4), rib2 = ctx.clamp(W * 0.05, f * 1.4, f * 3.4);
    let resValW = Math.max(f * 4.5, valW * 1.6);
    const gapA = Math.round(f * 0.5);
    let extra = W - (tabW * 2 + rib1 + gapA + applyW + rib2 + keyW + cg + resValW);
    if (extra > 0) {
      const addV = Math.min(extra * 0.45, W * 0.22 - resValW > 0 ? W * 0.22 - resValW : 0);
      resValW += addV; extra -= addV;
      rib1 += extra * 0.55; rib2 += extra * 0.45;
    } else {
      // 모자라면 띠 폭 → 식 칸 순으로 줄임
      const cut1 = Math.min(-extra, (rib1 - f * 0.9) + (rib2 - f * 0.8));
      const k = cut1 / Math.max(1, (rib1 - f * 0.9) + (rib2 - f * 0.8));
      rib1 -= (rib1 - f * 0.9) * k; rib2 -= (rib2 - f * 0.8) * k; extra += cut1;
      if (extra < 0) { const c2 = Math.min(-extra, applyW - f * 3); applyW -= c2; extra += c2; }
      if (extra < 0) resValW = Math.max(f * 2.6, resValW + extra);
    }
    const x0 = 0, x1 = x0 + tabW + rib1, x2 = x1 + tabW + gapA, x3 = x2 + applyW + rib2;
    const resW = keyW + cg + resValW;
    const tightF = groups.some((g) => mw(formula(g, false), f, 'viz-in-value') + pad * 2 > applyW);

    // 높이: 머리(단계 이름 + 꼬리표 + 열 이름) 아래 줄 자리. 모자라면 꼬리표 → 묶음 틈 순으로 줄임
    const nameH = fh * 1.35, tagH = ft * 1.95, colH = ft * 1.55, headGap = f * 0.25;
    let plan = null;
    for (const tagOn of [true, false]) {
      for (const gr of [0.7, 0.4, 0.2]) {
        const headH = nameH + (tagOn ? tagH : 0) + colH + headGap;
        const rh = Math.min((H - headH) / (n + (T - 1) * gr), f * 3);
        if (rh >= f * 1.45 || (!tagOn && gr === 0.2)) { plan = { tagOn, gr, headH, rh }; break; }
      }
      if (plan) break;
    }
    const { tagOn, headH, rh } = plan;
    const gGap = rh * plan.gr;
    const splitH = n * rh + (T - 1) * gGap;
    const yBase = headH + Math.max(0, (H - headH - splitH) / 2);
    const rad = Math.min(parseFloat(ctx.css('--mark-radius')) || 0, rh / 4);

    // 자리: 원래 표 줄(가운데 맞춤), 묶음 줄
    const oY = rows.map((r, i) => yBase + (splitH - n * rh) / 2 + i * rh);
    const sY = new Array(n);
    const gBox = [];
    let yy = yBase;
    groups.forEach((g) => {
      const top0 = yy;
      g.members.forEach((i) => { sY[i] = yy; yy += rh; });
      gBox.push({ y: top0, h: yy - top0 });
      yy += gGap;
    });
    const gOf = new Array(n);
    groups.forEach((g, gi) => g.members.forEach((i) => { gOf[i] = gi; }));

    // 결과 표: 강조 줄은 판 높이 40% 안팎, 나머지는 줄 높이 조금 크게
    const rH = Math.min(rh * 1.15, f * 2.6);
    let hF = ctx.clamp(H * 0.42, rh * 1.6, Math.max(rh * 1.6, splitH - (T - 1) * (rH + cg)));
    hF = Math.max(f * 2, Math.min(hF, H - headH - (T - 1) * (rH + cg)));
    const resH = hF + (T - 1) * (rH + cg);
    const ry0 = Math.max(headH, Math.min(yBase + (splitH - resH) / 2, H - resH));
    const rY = [], rHs = [];
    let ry = ry0;
    groups.forEach((g, gi) => { const h = gi === fi ? hF : rH; rY.push(ry); rHs.push(h); ry += h + cg; });

    // 그리기 도구
    const band = (ax, ay0, ay1, bx, by0, by1) => {
      const mx = (ax + bx) / 2;
      return `M${ax},${ay0} C${mx},${ay0} ${mx},${by0} ${bx},${by0} L${bx},${by1} C${mx},${by1} ${mx},${ay1} ${ax},${ay1} Z`;
    };
    const textCls = () => 'viz-in-value on-bg';
    const cell = (g, cls, x, y, w, h) => ctx.el('rect', { class: cls, x: x + 0.5, y: y + 0.5, width: Math.max(0, w - 1), height: Math.max(0, h - 1), rx: rad }, g);
    const cellText = (g, s, cx, cw, cy, cls) => {
      const tw = mw(s, f, cls);
      if (tw + pad * 2 <= cw) return ctx.text(g, s, { x: cx + pad, y: cy, size: f, cls });
      return ctx.text(g, s, { x: cx + cw / 2, y: cy, size: f, cls, anchor: 'middle', maxW: cw - 4 });
    };
    const rowCells = (g, gi, x, y, h, v) => {
      const yI = y + cg, hI = h - cg * 2;
      cell(g, 'viz-cap', x, yI, keyW, hI);
      cell(g, 'viz-box', x + keyW + cg, yI, valW, hI);
      cellText(g, groups[gi].key, x, keyW, yI + hI / 2, textCls(gi));
      cellText(g, v, x + keyW + cg, valW, yI + hI / 2, textCls(gi));
    };

    // 머리
    const head = ctx.el('g');
    const stX = [x0, x1, x2, x3], stW = [tabW + rib1, tabW + gapA, applyW + rib2, resW];
    // 꼬리표: 나누기 자리에서 시작해 계산 칸 끝까지 쓰는 코드 한 줄. 둘이 따로 들어가면 단계마다, 아니면 이어 붙여 하나
    const kTag = d.keyTag === undefined ? `groupby("${keyName}")` : d.keyTag, aTag = d.aggTag === undefined ? 'sum()' : d.aggTag;
    const pillW = (t) => mw(t, ft, 'viz-tick') + ft * 0.9;
    const yT = nameH + tagH * 0.5;
    const pill = (t, x) => {
      ctx.text(head, t, { x, y: yT, size: ft, cls: 'viz-tick viz-mono' });
    };
    SN.slice(0, 4).forEach((s, k) => {
      ctx.text(head, s, { x: stX[k], y: fh * 0.68, size: fh, cls: 'viz-label' + (k === 3 ? ' is-focus' : ''), maxW: stW[k] - f * 0.4 });
    });
    if (tagOn) {
      const both = kTag && aTag ? `${kTag}.${aTag}` : kTag || aTag;
      if (kTag && aTag && pillW(kTag) <= stW[1] - f * 0.3 && pillW(aTag) <= stW[2] - f * 0.3) { pill(kTag, stX[1]); pill(aTag, stX[2]); }
      else if (both && pillW(both) <= x3 - x1 - f * 0.4) pill(both, stX[1]);
      else if (kTag && pillW(kTag) <= x3 - x1 - f * 0.4) pill(kTag, stX[1]);
    }
    const yC = nameH + (tagOn ? tagH : 0) + colH * 0.5;
    const colHead = (s, x, w) => ctx.text(head, s, { x: x + Math.min(pad, Math.max(2, (w - mw(s, ft, 'viz-tick')) / 2)), y: yC, size: ft, cls: 'viz-tick', maxW: w - 2 });
    colHead(keyName, x0, keyW); colHead(valName, x0 + keyW + cg, valW);
    colHead(keyName, x1, keyW); colHead(valName, x1 + keyW + cg, valW);
    colHead(sumName, x3 + keyW + cg, resValW); colHead(keyName, x3, keyW);

    // 띠(뒤에 깔림)
    const curve = (ax, ay, bx, by) => { const mx = (ax + bx) / 2; return `M${ax},${ay} C${mx},${ay} ${mx},${by} ${bx},${by}`; };
    const pipe = (gi, ax, ay, bx, by, wd) => {
      const p = ctx.el('path', { class: 'viz-pipe ' + (gi === fi ? 'r1' : 'r3'), d: curve(ax, ay, bx, by) });
      p.style.strokeWidth = wd.toFixed(2);
      if (gi === fi) p.style.stroke = ctx.focusStroke({ x1: ax, y1: 0, x2: bx, y2: 0 });
      return p;
    };
    // 줄 → 묶음: 줄마다 한 가닥(같은 굵기)
    const ribs1 = rows.map((r, i) => pipe(gOf[i], x0 + tabW + 3, oY[i] + rh / 2, x1 - 3, sY[i] + rh / 2, gOf[i] === fi ? 2.25 : 1.5));
    // 묶음 → 결과: 굵기가 합의 크기
    const smax = Math.max(...groups.map((g) => Math.abs(g.sum)), 0);
    const ribs2 = groups.map((g, gi) => {
      const b = gBox[gi];
      const wd = 1.25 + ctx.clamp(rh * 0.18, 2, 6) * Math.sqrt(ctx.div(Math.abs(g.sum), smax));
      return pipe(gi, x2 + applyW + 3, b.y + b.h / 2, x3 - 3, rY[gi] + rHs[gi] / 2, wd);
    });
    // 선이 칸에 닿는 곳에 이음 점
    const joints = [];
    groups.forEach((g, gi) => {
      const b = gBox[gi];
      joints.push(ctx.el('circle', { class: gi === fi ? 'viz-dot-on' : 'viz-node', cx: x2 + applyW, cy: b.y + b.h / 2, r: 3 }));
    });

    // 원래 표, 묶음
    const gO = ctx.el('g'), gS = ctx.el('g'), gA = ctx.el('g');
    rows.forEach((r, i) => rowCells(gO, gOf[i], x0, oY[i], rh, vt(r.value)));
    rows.forEach((r, i) => rowCells(gS, gOf[i], x1, sY[i], rh, vt(r.value)));

    // 계산: 묶음 높이 칸에 더하기 식
    groups.forEach((g, gi) => {
      const b = gBox[gi], yI = b.y + cg, hI = b.h - cg * 2;
      cell(gA, 'viz-box', x2, yI, applyW, hI);
      const s = formula(g, tightF);
      const tw = mw(s, f, 'viz-in-value');
      ctx.text(gA, s, { x: tw + pad * 2 <= applyW ? x2 + pad : x2 + applyW / 2, y: yI + hI / 2, size: f, cls: textCls(gi), anchor: tw + pad * 2 <= applyW ? 'start' : 'middle', maxW: applyW - 4 });
    });

    // 합치기: 결과 표
    const gR = ctx.el('g');
    let face = null, numRes = null;
    groups.forEach((g, gi) => {
      if (gi === fi) return;
      const yI = rY[gi] + cg, hI = rHs[gi] - cg * 2;
      cell(gR, 'viz-cap', x3, yI, keyW, hI);
      cell(gR, 'viz-box', x3 + keyW + cg, yI, resValW, hI);
      cellText(gR, g.key, x3, keyW, yI + hI / 2, textCls(gi));
      cellText(gR, vt(g.sum), x3 + keyW + cg, resValW, yI + hI / 2, textCls(gi));
    });
    {
      const g = groups[fi], yI = rY[fi] + cg, hI = rHs[fi] - cg * 2;
      face = ctx.focusFill(ctx.svg, { x: x3, y: yI, w: resW, h: hI, r: Math.min(rad * 2, hI / 4) }, { dir: 'x' });
      const ty = yI + hI / 2;
      cellText(face, g.key, x3, keyW, ty, 'viz-in-value ' + ctx.onClass(face, x3 + pad, ty));
      const box = { x: x3 + keyW + cg, y: yI, w: resValW, h: hI };
      const v = g.sum < 0 ? '−' + vt(Math.abs(g.sum)) : vt(g.sum);
      numRes = ctx.numberIn(face, { box, value: v, on: face, out: 'none', align: 'bl', min: Math.round(f * 1.4), kind: 'diagram' });
      if (!numRes.g) numRes = { g: ctx.text(face, v, { x: box.x + pad, y: ty, size: Math.round(f * 1.3), cls: 'viz-in-value ' + ctx.onClass(face, box.x + pad, ty), maxW: box.w - pad * 1.5 }) };
    }

    // 등장: 원래 표 → 띠 → 묶음 → 식 → 띠 → 결과 → 강조
    const t0 = ctx.enter([head, gO], { kind: 'fade', delay: 80, duration: 400 });
    const t1 = ctx.enter(ribs1, { kind: 'fade', delay: t0 * 0.8, stagger: 40, duration: 380 });
    const t2 = ctx.enter(gS, { kind: 'fade', dx: -8, delay: t1 * 0.85, duration: 380 });
    const t3 = ctx.enter(gA, { kind: 'fade', dx: -8, delay: t2 * 0.9, duration: 380 });
    const t4 = ctx.enter([...ribs2, ...joints], { kind: 'fade', delay: t3 * 0.9, stagger: 60, duration: 380 });
    const t5 = ctx.enter(gR, { kind: 'fade', delay: t4 * 0.9, duration: 380 });
    ctx.enter(face, { kind: 'fade', delay: t5 * 0.92, duration: 480 });
  }
});
