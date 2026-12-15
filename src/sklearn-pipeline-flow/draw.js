/* scikit-learn 파이프라인: 학습 데이터(위 줄)와 시험 데이터(아래 줄)가 같은 정거장 세 곳(빈칸 채우기, 크기 맞추기, 분류기)을
   지나며 표 값이 바뀌는 모습. 정거장마다 학습 데이터에서 맞춘 값(열 평균, 평균·표준편차)을 가운데 칩에 계산해 넣고
   화살은 위에서 아래로만 감(fit → transform). 시험 줄 머리를 강조 면으로 키워 fit에 들어간 시험 데이터 줄 수(0)를 넣음.
   칸 값·평균·표준편차는 그림이 계산. 영어 이름은 작은 꼬리표. 정밀 표식: 칸은 흰 면 + 1px 테, 채운 칸은 옅은 톤, 흐름은 남색 선, 칩은 띄운 흰 면. 킷 v1.4 */
VIZ.define({
  schema: {
    train: { min: 1, max: 6, row: { values: 'list' } },
    test: { min: 1, max: 4, row: { values: 'list' } }
  },
  fields: { columns: 'list?', steps: 'list?', trainName: 'text?', trainTag: 'text?', testName: 'text?', testTag: 'text?', testFitText: 'text?' },
  draw(ctx, d) {
    const { W, H } = ctx;
    const str = (v) => (v === undefined || v === null ? '' : String(v));
    const numOr = (v) => (typeof v === 'number' && isFinite(v) ? v : (typeof v === 'string' && v.trim() !== '' && isFinite(Number(v)) ? Number(v) : null));
    const cols0 = Array.isArray(d.columns) ? d.columns.map(str) : [];
    const nC = ctx.clamp(Math.max(cols0.length, ...d.train.map((r) => r.values.length), ...d.test.map((r) => r.values.length)), 1, 3);
    const colNames = Array.from({ length: nC }, (_, j) => cols0[j] || `열 ${j + 1}`);
    const take = (r) => Array.from({ length: nC }, (_, j) => numOr(r.values[j]));
    const tr = d.train.map(take), te = d.test.map(take);
    const nTr = tr.length, nTe = te.length;
    if (!nTr || !nTe) return ctx.empty('학습·시험 데이터가 비어 있음');

    // 학습 데이터로만 맞춤: 열 평균(빈칸 채우기) → 평균·표준편차(크기 맞추기)
    const mean = Array.from({ length: nC }, (_, j) => {
      const v = tr.map((r) => r[j]).filter((x) => x !== null);
      return v.length ? v.reduce((s, x) => s + x, 0) / v.length : 0;
    });
    const fill = (rows) => rows.map((r) => r.map((x, j) => (x === null ? mean[j] : x)));
    const trF = fill(tr), teF = fill(te);
    const mu = Array.from({ length: nC }, (_, j) => trF.reduce((s, r) => s + r[j], 0) / nTr);
    const sd = Array.from({ length: nC }, (_, j) => {
      const v = Math.sqrt(trF.reduce((s, r) => s + (r[j] - mu[j]) ** 2, 0) / nTr);
      return v > 0 && isFinite(v) ? v : 1;  // 분산 0이면 1로 나눔(scikit-learn과 같음)
    });
    const scale = (rows) => rows.map((r) => r.map((x, j) => (x - mu[j]) / sd[j]));
    const trS = scale(trF), teS = scale(teF);
    const preds = d.test.map((r) => str(r.pred));

    const big = (v) => Math.abs(v) >= 1e4;
    const vt = (v, dg) => (v < 0 ? '−' : '') + ctx.fmt(Math.abs(v), { unit: false, format: big(v) ? 'compact' : 'number', digits: dg });
    const raw = (v) => vt(v, 1), sc = (v) => vt(v, 1);
    const listNum = (a, dg) => a.map((v) => vt(v, dg)).join(' · ');

    const steps = (Array.isArray(d.steps) ? d.steps : []).map((s) => (s && typeof s === 'object' ? s : { label: str(s) }));
    const stepOf = (k, lab, tag) => ({ label: str(steps[k] && steps[k].label) || lab, tag: steps[k] && steps[k].tag !== undefined ? str(steps[k].tag) : tag, learned: str(steps[k] && steps[k].learned) });
    const S = [stepOf(0, '빈칸 채우기', 'SimpleImputer'), stepOf(1, '크기 맞추기', 'StandardScaler'), stepOf(2, '분류기', 'LogisticRegression')];
    const chips = [
      ['열 평균', listNum(mean, 1)],
      [`평균 ${listNum(mu, 1)}`, `표준편차 ${listNum(sd, 1)}`],
      [S[2].learned || '규칙을 익힘']
    ];

    // 글자
    const f = ctx.fs(17), ft = ctx.fs(14), fc = ctx.fs(15);
    const mw = (s, size, cls) => (s ? ctx.measure(s, { size, cls }) : 0);
    const cg = Math.max(2, Math.round(f * 0.14));

    // 폭: 머리 칸 | 표 | 정거장 | 표 | 정거장 | 표 | 분류기
    const allVals = [...tr.flat().filter((x) => x !== null).map(raw), ...trS.flat().map(sc), ...teS.flat().map(sc), ...te.flat().filter((x) => x !== null).map(raw)];
    const valW = Math.max(...allVals.map((s) => mw(s, f, 'viz-in-value')), 0);
    const nameColW = Math.max(...colNames.map((s) => mw(s, ft, 'viz-tick')));
    const HW = Math.round(ctx.clamp(W * 0.18, f * 6.2, W * 0.26));
    const room = W - HW - f * 0.6;
    const predW = Math.max(...preds.map((s) => mw(s, f, 'viz-in-value')), f * 1.5) + f * 0.9;
    // 칩 글 단계: 0 전체(열 평균 / 37 · 12), 1 줄인 꼴(값만), 2 없음
    const chipSets = [chips, [[listNum(mean, 1).replace(/ · /g, '·')], [listNum(mu, 1).replace(/ · /g, '·'), '÷ ' + listNum(sd, 1).replace(/ · /g, '·')], [S[2].learned || '규칙을 익힘']], [[], [], []]];
    const chipWOf = (lv, k) => Math.max(0, ...chipSets[lv][k].map((l) => mw(l, fc, 'viz-in-label')));
    const halfName = (sx) => { const w = sx.split(/\s+/); if (w.length < 2) return mw(sx, f, 'viz-label'); const h = Math.ceil(w.length / 2); return Math.max(mw(w.slice(0, h).join(' '), f, 'viz-label'), mw(w.slice(h).join(' '), f, 'viz-label')); };
    const stMin = (k) => Math.max(f * 3.2, halfName(S[k].label) + f * 0.6, k === 2 ? predW + f * 0.6 : 0);
    const stNeed = (lv, k) => Math.max(stMin(k), chipWOf(lv, k) + fc * 1.6);
    let cw = Math.max(valW + f * 0.8, Math.min(nameColW + f * 0.5, valW * 1.5 + f * 0.8), f * 2.2);
    let showVals = true;
    const tw0 = () => nC * cw + (nC - 1) * cg;
    // 정거장마다 칩 글 단계를 따로 고름: 넘치면 가장 넓은 정거장부터 한 단계씩 줄임
    const lv = [0, 0, 0];
    const total = () => 3 * tw0() + stNeed(lv[0], 0) + stNeed(lv[1], 1) + stNeed(lv[2], 2);
    while (total() > room && lv.some((x) => x < 2)) {
      let bi = -1;
      lv.forEach((x, k) => { if (x < 2 && (bi < 0 || stNeed(x, k) > stNeed(lv[bi], bi))) bi = k; });
      lv[bi] += 1;
    }
    if (total() > room) { showVals = false; cw = ctx.clamp((room - stMin(0) - stMin(1) - stMin(2)) / 3 / nC, f * 0.9, f * 2.4); }
    const chipsNow = lv.map((x, k) => chipSets[x][k]);
    const showChips = chipsNow.some((c) => c.length);
    const sW = [0, 1, 2].map((k) => stNeed(lv[k], k));
    let extra = Math.max(0, room - (3 * tw0() + sW[0] + sW[1] + sW[2]));
    // 남는 폭: 정거장이 전체 칩 글을 담을 만큼 → 칸(칸당 f*4.2까지) → 나머지는 정거장
    if (showVals && extra > 0) { const add = Math.min(extra / (3 * nC), Math.max(0, f * 4.2 - cw)); cw += add; extra -= add * 3 * nC; }
    const tw = tw0();
    sW[0] += extra * 0.32; sW[1] += extra * 0.32; sW[2] += extra * 0.36;
    const xT = [], xS = [];
    let xx = HW + f * 0.6;
    for (let k = 0; k < 3; k++) { xT.push(xx); xx += tw; xS.push(xx); xx += sW[k]; }

    // 높이
    const nameLines = S.map((s, k) => {
      if (mw(s.label, f, 'viz-label') <= sW[k] - 6) return [s.label];
      const w = s.label.split(/\s+/);
      if (w.length < 2) return [s.label];
      const a = w.slice(0, Math.ceil(w.length / 2)).join(' '), b = w.slice(Math.ceil(w.length / 2)).join(' ');
      return [a, b];
    });
    const nlMax = Math.max(...nameLines.map((l) => l.length));
    const tagOn = H > f * 16 && S.some((s, k) => s.tag && mw(s.tag, ft, 'viz-tick') <= sW[k] - 8);
    const stH = f * (0.25 + 1.2 * nlMax) + (tagOn ? ft * 1.45 : 0);
    const colH = showVals ? ft * 1.6 : 0;
    let capH = ft * 1.6;
    const chipLines = showChips ? Math.max(...chipsNow.map((c) => c.length)) : 0;
    let midH = Math.max(f * 2.6, chipLines * fc * 1.35 + f * 2.4);
    let rh = (H - stH - colH - capH * 2 - midH) / (nTr + nTe);
    if (rh < f * 1.3) { capH = 0; rh = (H - stH - colH - midH) / (nTr + nTe); }
    if (rh < f * 1.3) { midH = Math.max(f * 1.8, H - stH - colH - (nTr + nTe) * f * 1.3); rh = (H - stH - colH - midH) / (nTr + nTe); }
    rh = Math.min(rh, f * 2.3);
    const fz = ctx.clamp(rh * 0.5, ctx.fs(12), f);
    const used = stH + colH + capH * 2 + midH + (nTr + nTe) * rh;
    midH += Math.max(0, H - used) * 0.6;
    const yTr = stH + colH + Math.max(0, H - used) * 0.2, yTr1 = yTr + nTr * rh;
    const yMid = yTr1 + capH, yTe = yMid + midH, yTe1 = yTe + nTe * rh, yEnd = yTe1 + capH;
    const rad = Math.min(parseFloat(ctx.css('--mark-radius')) || 0, rh / 4);

    // 정거장 바탕, 이름
    const gSt = ctx.el('g'), gHead = ctx.el('g');
    S.forEach((s, k) => {
      const cx = xS[k] + sW[k] / 2;
      const nl = nameLines[k];
      nl.forEach((l, j) => ctx.text(gHead, l, { x: cx, y: f * (0.85 + 1.2 * j), size: f, cls: 'viz-label', anchor: 'middle', maxW: sW[k] - 6, keep: false }));
      if (s.tag && tagOn && mw(s.tag, ft, 'viz-tick') <= sW[k] - 8) ctx.text(gHead, s.tag, { x: cx, y: f * (0.25 + 1.2 * nl.length) + ft * 0.7, size: ft, cls: 'viz-tick', anchor: 'middle', keep: false });
    });

    // 흐름 띠: 표 끝에서 다음 표(분류기는 가운데)까지
    const gRib = ctx.el('g');
    // 줄 흐름: 표 끝에서 다음 표로 가는 남색 선 + 화살촉. 학습 줄은 분류기 가운데 마디에서 멈춤(규칙을 익힘)
    const ribbon = (y0, y1, rk, lastTo, endNode) => {
      const y = (y0 + y1) / 2;
      for (let k = 0; k < 3; k++) {
        const x0 = xT[k] + tw + 4, x1 = (k < 2 ? xT[k + 1] : lastTo) - 4;
        if (x1 - x0 < 10) continue;
        const last = k === 2 && endNode;
        const ah = last ? null : ctx.arrowHead(gRib, { x: x1, y, dir: 'right', size: ctx.fs(9), cls: 'viz-arrow' });
        const ln = ctx.el('path', { class: 'viz-pipe ' + rk, d: `M${x0},${y} L${last ? x1 - 9 : x1 - ah.vizLen},${y}` }, gRib);
        ln.style.strokeWidth = '1.5px';
      }
      if (endNode) {
        ctx.el('circle', { class: 'viz-node', cx: lastTo, cy: y, r: 8 }, gRib);
        ctx.el('circle', { class: 'viz-core', cx: lastTo, cy: y, r: 3.4 }, gRib);
      }
      return y;
    };
    const cxC = xS[2] + sW[2] / 2;
    const yTrM = ribbon(yTr, yTr1, 'r2', cxC, true);
    const yTeM = ribbon(yTe, yTe1, 'r3', cxC - predW / 2, false);

    // 표
    const gTab = ctx.el('g');
    const cell = (x, y, cls, txt, filled) => {
      const yI = y + cg / 2, hI = rh - cg;
      // 값을 못 싣는 좁은 판: 빈 흰 칸 대신 옅은 톤 칸, 채운 칸만 남색 짙기
      const c = ctx.el('rect', { class: showVals ? cls : 'viz-cap', x: x + 0.5, y: yI + 0.5, width: cw - 1, height: hI - 1, rx: Math.max(rad, 4) }, gTab);
      if (!showVals && filled) c.style.fill = 'var(--ink-ramp-4)';
      if (txt && showVals) ctx.text(gTab, txt, { x: x + cw / 2, y: yI + hI / 2, size: fz, cls: filled ? 'viz-value' : 'viz-label', anchor: 'middle', maxW: cw - 4, weight: filled ? 700 : 500, keep: false });
    };
    const table = (k, y0, rowsRaw, rowsNow, stage) => {
      rowsNow.forEach((r, i) => r.forEach((v, j) => {
        const x = xT[k] + j * (cw + cg), y = y0 + i * rh, miss = rowsRaw[i][j] === null;
        if (stage === 0 && miss) {
          ctx.el('rect', { class: 'viz-outline is-plan', x: x + 0.75, y: y + cg / 2 + 0.75, width: cw - 1.5, height: rh - cg - 1.5, rx: Math.max(rad, 4) }, gTab);
          return;
        }
        cell(x, y, miss ? 'viz-cap' : 'viz-box', stage === 2 ? sc(v) : raw(v), miss);
      }));
    };
    table(0, yTr, tr, tr, 0); table(1, yTr, tr, trF, 1); table(2, yTr, tr, trS, 2);
    table(0, yTe, te, te, 0); table(1, yTe, te, teF, 1); table(2, yTe, te, teS, 2);
    if (showVals) for (let k = 0; k < 3; k++) colNames.forEach((s, j) => ctx.text(gTab, s, { x: xT[k] + j * (cw + cg) + cw / 2, y: yTr - ft * 0.75, size: ft, cls: 'viz-tick', anchor: 'middle', maxW: cw + cg, keep: false }));

    // 예측 칸(분류기 안, 시험 줄만)
    te.forEach((r, i) => {
      const x = cxC - predW / 2, y = yTe + i * rh + cg / 2;
      ctx.el('rect', { class: 'viz-box is-lift', x, y, width: predW, height: rh - cg, rx: Math.max(rad, 4) }, gTab);
      if (preds[i]) ctx.text(gTab, preds[i], { x: cxC, y: y + (rh - cg) / 2, size: fz, cls: 'viz-label is-focus', anchor: 'middle', maxW: predW - 4, weight: 700, keep: false });
    });

    // 모양 이름표: 표 아래 줄 수 × 열 수, 빈칸 수
    if (capH) {
      const blanks = (rows) => rows.flat().filter((x) => x === null).length;
      const cap = (x, y, s, anchor) => ctx.text(gTab, s, { x, y, size: ft, cls: 'viz-tick', anchor: anchor || 'start', maxW: anchor === 'middle' ? sW[2] - 6 : tw + sW[0] * 0.6, keep: false });
      [[yTr1, tr, nTr], [yTe1, te, nTe]].forEach(([y, rows, n]) => {
        const b = blanks(rows);
        cap(xT[0], y + capH * 0.5, `${n}×${nC}` + (b ? `, 빈칸 ${b}` : ''));
        cap(xT[1], y + capH * 0.5, `${n}×${nC}, 빈칸 0`);
        cap(xT[2], y + capH * 0.5, `${n}×${nC}`);
      });
      const pc = mw(`${nTe}×1 예측`, ft, 'viz-tick') <= sW[2] - 6 ? `${nTe}×1 예측` : `${nTe}×1`;
      cap(cxC, yTe1 + capH * 0.5, pc, 'middle');
    }

    // 정거장 가운데: 맞춘 값 칩, 위(학습)에서 내려와 아래(시험)로만 가는 화살
    const gMid = ctx.el('g');
    const arrow = (x, y0, y1) => {
      if (y1 - y0 < 6) return;
      const ah = ctx.arrowHead(gMid, { x, y: y1, dir: 'down', size: Math.min(ctx.fs(9), (y1 - y0) * 0.5), cls: 'viz-arrow' });
      ctx.el('line', { class: 'viz-pipe r3', x1: x, y1: y0, x2: x, y2: y1 - ah.vizLen }, gMid);
    };
    S.forEach((s, k) => {
      const cx = xS[k] + sW[k] / 2;
      const lines = chipsNow[k];
      const chH = lines.length ? lines.length * fc * 1.35 + fc * 0.7 : 0;
      const cy0 = yMid + (midH - chH) / 2;
      if (lines.length) {
        const cwid = Math.min(sW[k] - 8, Math.max(...lines.map((l) => mw(l, fc, 'viz-in-label'))) + fc * 1.2);
        ctx.el('rect', { class: 'viz-box is-lift', x: cx - cwid / 2, y: cy0, width: cwid, height: chH, rx: Math.min(chH / 2, 10) }, gMid);
        lines.forEach((l, j) => ctx.text(gMid, l, { x: cx, y: cy0 + fc * 0.35 + fc * 1.35 * (j + 0.5), size: fc, cls: 'viz-label', anchor: 'middle', maxW: cwid - 6, keep: false }));
      }
      const top = k === 2 ? yTrM + 9 : yTrM + 2, bot = k === 2 ? yTe - 2 : yTeM - 2;
      if (lines.length) {
        arrow(cx, top + 3, cy0 - 2);
        arrow(cx, cy0 + chH + 2, bot - 3);
      } else arrow(cx, top + 3, bot - 3);
      const gapUp = (lines.length ? cy0 : yMid + midH / 2) - top, gapDn = bot - (lines.length ? cy0 + chH : yMid + midH / 2);
      const tagX = cx + 7;
      const upT = d.trainTag === undefined ? 'fit' : str(d.trainTag), dnT = k === 2 ? (d.testTag === undefined ? 'predict' : str(d.testTag)) : 'transform';
      const room2 = xS[k] + sW[k] - tagX - 4;
      if (upT && gapUp > ft * 1.1 && mw(upT, ft, 'viz-tick') <= room2) ctx.text(gMid, upT, { x: tagX, y: top + gapUp / 2, size: ft, cls: 'viz-tick', keep: false });
      if (dnT && gapDn > ft * 1.1 && mw(dnT, ft, 'viz-tick') <= room2) ctx.text(gMid, dnT, { x: tagX, y: bot - gapDn / 2, size: ft, cls: 'viz-tick', keep: false });
    });

    // 머리 칸: 학습 줄 이름, 시험 줄은 강조 면 + fit에 들어간 줄 수
    const trName = str(d.trainName) || '학습 데이터';
    const hx = 0, hw = HW;
    ctx.text(gHead, trName, { x: hx, y: (yTr + yTr1) / 2 - ft * 0.5, size: f, cls: 'viz-label', maxW: hw - 6 });
    ctx.text(gHead, `${nTr}줄, 값을 맞춤`, { x: hx, y: (yTr + yTr1) / 2 + f * 0.75, size: ft, cls: 'viz-tick', maxW: hw - 6 });
    const fy = yMid + Math.min(midH * 0.35, f), fh = yEnd - fy;
    const face = ctx.focusFill(ctx.svg, { x: hx, y: fy, w: hw, h: fh, r: Math.max(rad * 2, 4) }, { dir: 'x' });
    const box = { x: hx, y: fy, w: hw, h: fh };
    const teName = str(d.testName) || '시험 데이터';
    // 면 위쪽에 이름 두 줄(시험 데이터 / fit에 들어간 줄), 남은 칸에 숫자
    const pd = ctx.clamp(Math.min(hw, fh) * 0.09, 8, 22);
    const fn = ctx.fs(Math.min(22, Math.max(17, hw / 9))), fsub = ctx.fs(Math.max(14, fn * 0.75));
    const subT = d.testFitText === undefined ? 'fit에 쓴 줄' : str(d.testFitText);
    const numMin = ctx.fs(36) * 0.9;
    let both = !!subT && fh - (fn * 1.3 + fsub * 1.35) - pd * 2 >= numMin;
    const one = !both && fh - fn * 1.3 - pd * 2 >= numMin;
    const labH = both ? fn * 1.3 + fsub * 1.35 : one ? fn * 1.3 : 0;
    const labOn = labH > 0;
    const gLab = ctx.el('g', null, face);
    if (labOn) {
      const oneT = [subT, teName].find((t) => t && mw(t, fn, 'viz-in-name') <= hw - pd * 2) || subT || teName;
      ctx.text(gLab, both || !subT ? teName : oneT, { x: hx + pd, y: fy + pd + fn * 0.6, size: fn, cls: 'viz-in-name ' + ctx.onClass(face, hx + pd, fy + pd), maxW: hw - pd * 2, keep: false });
      if (both) ctx.text(gLab, subT, { x: hx + pd, y: fy + pd + fn * 1.3 + fsub * 0.6, size: fsub, cls: 'viz-in-sub ' + ctx.onClass(face, hx + pd, fy + pd), maxW: hw - pd * 2, keep: false });
    }
    const nbox = labOn ? { x: hx, y: fy + pd + labH, w: hw, h: fh - pd - labH } : box;
    let num = ctx.numberIn(face, { box: nbox, value: 0, digits: 0, unit: '줄', align: 'bl', on: face, out: 'none' });
    if (!num.g) num = ctx.numberIn(face, { box, value: 0, digits: 0, unit: '줄', on: face, out: 'none', min: ctx.fs(20) });

    // 등장: 표 → 정거장·띠 → 칩·화살 → 강조 면 → 숫자
    const t0 = ctx.enter([gSt, gHead], { kind: 'fade', delay: 40, duration: 320 });
    const t1 = ctx.enter(gRib, { kind: 'grow', axis: 'x', delay: t0 * 0.6, duration: 520 });
    const t2 = ctx.enter(gTab, { kind: 'fade', dx: -8, delay: t0 * 0.8, duration: 380 });
    const t3 = ctx.enter(gMid, { kind: 'fade', dy: -6, delay: Math.max(t1, t2) * 0.85, duration: 340 });
    const t4 = ctx.enter(face, { kind: 'fade', delay: t3 * 0.9, duration: 380 });
    ctx.enter([gLab, num && num.g], { kind: 'fade', delay: t4 * 0.9, duration: 320 });
  }
});
