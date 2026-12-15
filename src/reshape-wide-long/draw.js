/* 넓은 꼴 ↔ 긴 꼴(melt·pivot): 왼쪽 넓은 표(행 = 지점, 열 = 달)와 오른쪽 긴 표(지점·달·값 세 열)를 나란히.
   넓은 표의 한 줄에서 남색 가는 선 네 가닥이 긴 표의 네 줄로 퍼지고, 열 이름(1월)은 긴 표 달 열의 값이 됨.
   칸은 흰 면 + 가는 테, 지점 칸은 옅은 톤 캡슐. 같은 값 1개를 양쪽에서 짚음: 넓은 표에서는 짙은 테 칸,
   긴 표에서는 그 줄의 값 칸 하나만 강조 면으로 키워 큰 숫자. 그 칸으로 가는 선만 강조 그라디언트.
   강조 줄은 보통 줄의 1.5배까지. 줄이 낮아지는 좁은 칸에서는 긴 표를 두 단으로(둘째 단으로 가는 선은 뺌).
   코드 이름(melt, pivot)은 고정폭 글자만. 킷 v1.4 정밀 표식 */
VIZ.define({
  schema: { rows: { min: 1, max: 3, row: { label: 'text', values: 'list' } } },
  fields: { columns: 'list?', keyName: 'text?', varName: 'text?', valueName: 'text?', wideName: 'text?', longName: 'text?', meltTag: 'text?', pivotTag: 'text?', focusRow: 'text?', focusCol: 'text?' },
  draw(ctx, d) {
    const { W, H } = ctx;
    const C = Math.min(4, Math.max(...d.rows.map((r) => r.values.length), Array.isArray(d.columns) ? d.columns.length : 0));
    if (!(C > 0)) return ctx.empty('값이 없음');
    const cols = [];
    for (let j = 0; j < C; j++) cols.push(Array.isArray(d.columns) && d.columns[j] !== undefined && d.columns[j] !== null ? String(d.columns[j]) : `${j + 1}`);
    const ok = (v) => typeof v === 'number' && isFinite(v);
    const vt = (v) => (ok(v) ? (v < 0 ? '−' : '') + ctx.fmt(Math.abs(v), { unit: false, digits: 2 }) : 'NaN');
    const rows = d.rows.map((r) => ({ label: String(r.label), values: cols.map((c, j) => r.values[j]) }));
    const R = rows.length;

    // 강조 칸: focusRow × focusCol(없으면 첫 줄 × 첫 열)
    let fr = rows.findIndex((r) => r.label === d.focusRow); if (fr < 0) fr = 0;
    let fc = cols.indexOf(d.focusCol); if (fc < 0) fc = 0;

    // 긴 꼴 줄: 지점 순 → 달 순
    const longRows = [];
    rows.forEach((r, i) => cols.forEach((c, j) => longRows.push({ i, j })));
    const n = longRows.length;
    const fl = fr * C + fc;

    // 글자
    const f = ctx.fs(17), ft = ctx.fs(14), fh = ctx.fs(17);
    const pad = Math.round(f * 0.55), cg = Math.max(2, Math.round(f * 0.16));
    const mw = (s, size, cls) => ctx.measure(s, { size, cls });
    const keyName = d.keyName || '키', varName = d.varName || '열', valName = d.valueName || '값';

    // 폭
    const fw = ctx.fs(W >= 1000 ? 19 : 17);   // 넓은 표 글자: 넓은 판에서 한 단 크게
    const keyW = ctx.clamp(Math.max(...rows.map((r) => mw(r.label, fw, 'viz-in-value')), mw(keyName, fw, 'viz-in-value')) + pad * 2, f * 2.6, W * 0.11);
    const cellNeed = Math.max(...cols.map((c) => mw(c, fw, 'viz-in-value')), ...rows.flatMap((r) => r.values.map((v) => mw(vt(v), fw, 'viz-in-value')))) + pad * 2;
    let cellW = Math.min(Math.max(cellNeed, Math.min(W * 0.075, f * 4.2)), W * 0.1);
    const varW = ctx.clamp(Math.max(...cols.map((c) => mw(c, f, 'viz-in-value')), mw(varName, ft, 'viz-tick')) + pad * 2, f * 2.3, W * 0.09);
    let wideW = keyW + C * (cellW + cg);
    let bandW = ctx.clamp(W * 0.13, f * 3, f * 9);
    let valW = W - wideW - bandW - keyW - cg - varW - cg;
    if (valW > W * 0.36) { bandW += valW - W * 0.36; valW = W * 0.36; }
    if (valW < f * 3.2) { const cut = Math.min(f * 3.2 - valW, bandW - f * 1.4); bandW -= cut; valW += cut; }
    const xL0 = wideW + bandW, longW = W - xL0;

    // 높이: 머리(긴 꼴 이름 + 꼬리표 줄 + 열 이름) 아래에 긴 꼴 줄. 강조 줄은 보통 줄의 1.5배까지. 모자라면 꼬리표 줄을 뺌
    const nameH = fh * 1.35, tagH = ft * 1.95, colH = ft * 1.55, headGap = f * 0.2;
    const fitPlan = (rowsN, minRh) => {
      for (const tagOn of [true, false]) {
        for (const wF of [1.5, 1.3]) {
          const yB0 = nameH + (tagOn ? tagH : 0) + colH + headGap;
          const rh0 = Math.min((H - yB0) / (rowsN + wF - 1), f * 2.6);
          if (rh0 >= minRh) return { tagOn, wF, yB: yB0, rh: rh0 };
        }
      }
      return null;
    };
    let plan = fitPlan(n, f * 1.5), two = false, m = n, subW = longW, gapS = 0;
    // 좁은 칸: 긴 표를 두 단으로(앞 절반 | 뒤 절반). 두 단이 들어갈 폭이 있을 때만
    if (!plan && n >= 6) {
      const mm = Math.ceil(n / 2), gs = f * 1.1;
      // 넓은 표 칸을 글자에 맞게 좁히고, 남는 폭을 두 단과 띠에 나눔
      const cw2 = Math.min(cellW, cellNeed - pad * 0.8), ww2 = keyW + C * (cw2 + cg);
      const need = keyW + cg + varW + cg + f * 2.4;
      const band2 = Math.min(bandW, W - ww2 - need * 2 - gs);
      if (band2 >= f * 2.2) {
        cellW = cw2; wideW = ww2; bandW = band2;
        const p2 = fitPlan(mm, f * 1.2) || { tagOn: false, wF: 1.3, yB: nameH + colH + headGap, rh: (H - nameH - colH - headGap) / (mm + 0.3) };
        two = true; m = mm; gapS = gs; plan = p2;
      }
    }
    if (!plan) { const yB0 = nameH + colH + headGap; plan = { tagOn: false, wF: 1.3, yB: yB0, rh: (H - yB0) / (n + 0.3) }; }
    const xL2 = wideW + bandW, longW2 = W - xL2;
    if (two) { subW = (longW2 - gapS) / 2; valW = subW - keyW - cg - varW - cg; } else { subW = longW2; }
    const { tagOn, wF, yB, rh } = plan;
    const lY = [], lH = [], lX = [];
    const colY = [yB, yB];
    longRows.forEach((lr, k) => {
      const c = two && k >= m ? 1 : 0;
      lX.push(xL2 + c * (subW + gapS));
      lY.push(colY[c]); lH.push(k === fl ? rh * wF : rh); colY[c] += lH[k];
    });
    const bodyH = Math.max(colY[0], colY[1]) - yB;
    const rad = Math.min(parseFloat(ctx.css('--mark-radius')) || 0, rh / 4);
    const cgL = rh < f * 1.4 ? 1 : cg;
    const fL = Math.min(f, Math.max(ctx.fs(11), (rh - cgL * 2) * 0.72));   // 긴 표 줄이 낮으면 줄 안에 드는 글자 크기로

    // 넓은 표: 머리 줄 + R줄, 긴 표 몸통 가운데에
    const rw = ctx.clamp(bodyH / (R + 2.2), fw * 1.6, fw * 3.2);
    const wTop = yB + (bodyH - (R + 1) * rw) / 2 + rw * 0.35;
    const wY = (k) => wTop + k * rw;   // k=0 머리 줄, 1..R 값 줄

    const tone = (i) => [1, 2, 3][i % 3];
    const cellBox = (g, cls, x, y, w, h) => ctx.el('rect', { class: cls, x: x + 0.5, y: y + cgL + 0.5, width: Math.max(0, w - 1), height: Math.max(0, h - cgL * 2 - 1), rx: rad }, g);
    const cellText = (g, s, x, w, cy, cls, size) => {
      const z = size || f, tw = mw(s, z, cls);
      if (tw + pad * 2 <= w) return ctx.text(g, s, { x: x + pad, y: cy, size: z, cls });
      return ctx.text(g, s, { x: x + w / 2, y: cy, size: z, cls, anchor: 'middle', maxW: w - 4 });
    };

    // 머리 글
    const head = ctx.el('g');
    ctx.text(head, d.wideName || '넓은 꼴', { x: 0, y: wTop - fh * 0.9, size: fh, cls: 'viz-label', maxW: wideW });
    ctx.text(head, d.longName || '긴 꼴', { x: xL2, y: fh * 0.68, size: fh, cls: 'viz-label is-focus', maxW: longW2 });
    const yC = nameH + (tagOn ? tagH : 0) + colH * 0.5;
    const colHead = (s, x, w) => ctx.text(head, s, { x: x + Math.min(pad, Math.max(2, (w - mw(s, ft, 'viz-tick')) / 2)), y: yC, size: ft, cls: 'viz-tick', maxW: w - 2 });
    const xV0 = keyW + cg, xN0 = xV0 + varW + cg;
    (two ? [xL2, xL2 + subW + gapS] : [xL2]).forEach((x0) => { colHead(keyName, x0, keyW); colHead(varName, x0 + xV0, varW); colHead(valName, x0 + xN0, valW); });

    // 꼬리표: 띠 자리 위에 melt →, 그 아래 ← pivot. 안 들어가면 화살표를 빼고, 그래도 안 되면 없음
    const pillW = (s) => mw(s, ft, 'viz-tick') + ft * 0.9;
    const pill = (s, x, y) => {
      ctx.text(head, s, { x: x + ft * 0.45, y, size: ft, cls: 'viz-tick viz-mono' });
    };
    const mT = d.meltTag === undefined ? 'melt()' : d.meltTag, pT = d.pivotTag === undefined ? 'pivot()' : d.pivotTag;
    const room = bandW + wideW * 0.5 - f * 0.6;   // 넓은 표 위 빈 자리까지 씀
    const tagForms = [[mT && `${mT} →`, pT && `← ${pT}`], [mT, pT]];
    const pick = tagForms.find((fm) => fm.every((s) => !s || pillW(s) <= room));
    if (pick) {
      const ys = tagOn ? [fh * 0.68, nameH + tagH * 0.5] : [fh * 0.68, null];
      pick.forEach((s, k) => { if (s && ys[k] !== null) pill(s, Math.min(wideW + (bandW - pillW(s)) / 2, xL2 - f * 0.5 - pillW(s)), ys[k]); });
    }

    // 띠: 넓은 표 한 줄 → 긴 표 그 지점 묶음
    const band = (ax, ay0, ay1, bx, by0, by1) => {
      const mx = (ax + bx) / 2;
      return `M${ax},${ay0} C${mx},${ay0} ${mx},${by0} ${bx},${by0} L${bx},${by1} C${mx},${by1} ${mx},${ay1} ${ax},${ay1} Z`;
    };
    // 넓은 표 한 줄 → 긴 표 C줄: 줄 오른쪽 끝 한 점에서 C가닥으로 퍼짐
    const ribs = [], joints = [];
    const ax = wideW + 2;
    rows.forEach((r, i) => {
      const ay = wY(i + 1) + rw / 2;
      if (two && (i + 1) * C > m && i !== fr) return;   // 두 단: 둘째 단으로 가는 줄은 첫째 단을 가로지르므로 뺌(지점 이름 칸으로 짝이 보임)
      cols.forEach((c, j) => {
        const k = i * C + j, isF = k === fl, by = lY[k] + lH[k] / 2, bx = xL2 - 3;
        if (two && k >= m) return;
        const mx = ax + (bx - ax) * 0.55;
        const p = ctx.el('path', { class: 'viz-pipe ' + (isF ? 'r1' : 'r4'), d: `M${ax},${ay} C${mx},${ay} ${mx},${by} ${bx},${by}` });
        p.style.strokeWidth = isF ? '2.25' : '1.25';
        if (isF) p.style.stroke = ctx.focusStroke({ x1: ax, y1: 0, x2: bx, y2: 0 });
        ribs.push(p);
      });
      joints.push(ctx.el('circle', { class: i === fr ? 'viz-dot-on' : 'viz-node', cx: ax, cy: ay, r: 3.2 }));
    });

    // 넓은 표
    const gW = ctx.el('g');
    cellText(gW, keyName, 0, keyW, wY(0) + rw / 2, 'viz-tick', fw);
    cols.forEach((c, j) => {
      const x = keyW + cg + j * (cellW + cg), isF = j === fc;
      cellText(gW, c, x, cellW, wY(0) + rw / 2, isF ? 'viz-label is-focus' : 'viz-tick', fw);
    });
    rows.forEach((r, i) => {
      const y = wY(i + 1);
      cellBox(gW, 'viz-cap', 0, y, keyW, rw);
      cellText(gW, r.label, 0, keyW, y + rw / 2, 'viz-in-value on-bg', fw);
      r.values.forEach((v, j) => {
        const x = keyW + cg + j * (cellW + cg), isF = i === fr && j === fc;
        cellBox(gW, 'viz-box', x, y, cellW, rw);
        if (isF) cellBox(gW, 'viz-outline', x + 1, y + 1, cellW - 2, rw - 2);
        cellText(gW, vt(v), x, cellW, y + rw / 2, isF ? 'viz-in-value on-bg' : 'viz-in-value viz-value', fw);
      });
    });

    // 긴 표
    const gL = ctx.el('g');
    let face = null, numRes = null;
    longRows.forEach((lr, k) => {
      if (k === fl) return;
      const y = lY[k], h = lH[k], cy = y + h / 2, isC = lr.j === fc;
      const xL = lX[k], xV = xL + xV0, xN = xL + xN0;
      cellBox(gL, 'viz-cap', xL, y, keyW, h);
      cellText(gL, rows[lr.i].label, xL, keyW, cy, 'viz-in-value on-bg', fL);
      cellBox(gL, 'viz-box', xV, y, varW, h);
      cellText(gL, cols[lr.j], xV, varW, cy, isC ? 'viz-label is-focus' : 'viz-in-value viz-value', fL);
      cellBox(gL, 'viz-box', xN, y, valW, h);
      cellText(gL, vt(rows[lr.i].values[lr.j]), xN, valW, cy, 'viz-in-value viz-value', fL);
    });
    {
      const lr = longRows[fl], y = lY[fl] + cgL, h = lH[fl] - cgL * 2, cy = y + h / 2;
      const xL = lX[fl], xV = xL + xV0, xN = xL + xN0, fw2 = Math.max(0, xL + subW - xN);
      cellBox(gL, 'viz-cap', xL, lY[fl], keyW, lH[fl]);
      cellText(gL, rows[lr.i].label, xL, keyW, cy, 'viz-label is-focus', Math.min(f, h * 0.72));
      cellBox(gL, 'viz-box', xV, lY[fl], varW, lH[fl]);
      cellText(gL, cols[lr.j], xV, varW, cy, 'viz-label is-focus', Math.min(f, h * 0.72));
      // 강조 면: 값 칸 하나만(높이는 보통 줄의 1.5배까지)
      face = ctx.focusFill(ctx.svg, { x: xN, y, w: fw2, h, r: Math.min(rad * 2, h / 4) }, { dir: 'x' });
      const v = rows[lr.i].values[lr.j];
      const box = { x: xN, y, w: fw2, h };
      numRes = ctx.numberIn(face, { box, value: vt(v), on: face, out: 'none', align: 'bl', min: Math.round(f * 1.1), kind: 'diagram' });
      if (!numRes.g) {
        // 좁은 칸: 칸 폭에 드는 크기로(말줄임 없이)
        const z = Math.max(ctx.fs(11), Math.min(h * 0.78, f * 1.6, (fw2 - 8) / Math.max(1, mw(vt(v), 100, 'viz-in-value') / 100)));
        numRes = { g: ctx.text(face, vt(v), { x: xN + fw2 / 2, y: cy, size: z, cls: 'viz-in-value ' + ctx.onClass(face, xN + pad, cy), anchor: 'middle', keep: false }) };
      }
    }

    // 등장: 넓은 표 → 띠 → 긴 표 → 강조
    const t0 = ctx.enter([head, gW], { kind: 'fade', delay: 80, duration: 420 });
    const t1 = ctx.enter([...ribs, ...joints], { kind: 'fade', delay: t0 * 0.8, stagger: 30, duration: 420 });
    const t2 = ctx.enter(gL, { kind: 'fade', dx: -8, delay: t1 * 0.85, duration: 420 });
    ctx.enter(face, { kind: 'fade', delay: t2 * 0.92, duration: 480 });
  }
});
