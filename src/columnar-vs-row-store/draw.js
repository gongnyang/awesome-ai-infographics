/* 행 저장 vs 열 저장: 같은 표를 저장 순서대로 이어 붙인 띠 두 줄. 칸 하나가 값 하나이고 칸 색은 원래 열을 따름.
   칸은 흰 면 + 가는 테(읽는 칸)와 점선 테(건너뛰는 칸). 행 저장 띠는 집계할 열의 값이 띠 곳곳에 흩어져(옅은 강조 칸) 모든 칸을 읽어야 하고,
   열 저장 띠는 집계할 열이 한 덩어리라 그 네 칸만 강조 표식으로 칠하고 바로 아래 이어 붙은 받침 면에 읽는 칸 수와 합계를 넣음.
   넓은 판은 왼쪽에 원래 표(흰 칸, 집계 열은 짙은 테), 좁은 판은 위에 열 이름 견본. 칸이 많으면 띠를 두 줄로 접음. 킷 v1.4 정밀 표식 */
VIZ.define({
  schema: { rows: { min: 1, max: 6, row: { cells: 'list' } } },
  fields: { columns: 'list', focus: 'text?', rowName: 'text?', rowTag: 'text?', colName: 'text?', colTag: 'text?' },
  draw(ctx, d) {
    const { W, H } = ctx;
    const str = (v, dflt) => (typeof v === 'string' && v.trim() ? v.trim() : dflt);
    const fs = ctx.fs(16), ts = ctx.fs(14), hs = ctx.fs(18);
    const rad = parseFloat(ctx.css('--mark-radius')) || 0;
    const fin = (v) => typeof v === 'number' && Number.isFinite(v);
    const cols = d.columns.slice(0, 6).map((c, j) => (c === null || c === undefined || c === '' ? `열 ${j + 1}` : String(c)));
    const C = cols.length;
    if (!C) return ctx.empty('columns가 비어 있음');
    const cellText = (v) => (fin(v) ? ctx.fmt(v, { unit: false, digits: 1, format: Math.abs(v) >= 1e5 ? 'compact' : 'number' }) : v === null || v === undefined ? '' : String(v));
    const raw = d.rows.map((r) => cols.map((_, j) => (Array.isArray(r.cells) ? r.cells[j] : undefined)));
    const R = raw.length;
    const val = raw.map((r) => r.map(cellText));
    let fc = cols.indexOf(str(d.focus, ''));
    if (fc < 0) fc = C - 1;
    const fName = cols[fc];
    const fNums = raw.map((r) => r[fc]).filter(fin);
    const sum = fNums.length === R ? fNums.reduce((a, b) => a + b, 0) : null;
    const T = R * C;
    const mw = (s, z, c, w) => ctx.measure(s, { size: z, cls: c, weight: w });

    const wide = W >= 760;

    // 가로: 넓은 판은 왼쪽 표
    const tw = wide ? ctx.clamp(W * 0.25, 200, 330) : 0;
    const gapT = wide ? ctx.clamp(W * 0.04, 20, 52) : 0;
    const sx = tw + gapT, SW = W - sx;

    // 띠 접기: 칸이 8개보다 많으면 두 줄
    const L = T > 8 ? 2 : 1;
    const rpl = Math.ceil(R / L), cpl = Math.ceil(C / L);
    const LA = Math.ceil(R / rpl), LB = Math.ceil(C / cpl);
    const cg = 2;
    const gg = ctx.clamp(SW * 0.014, 6, 16);
    const fitCW = (groups, per) => (SW - (groups - 1) * gg - (groups * per - groups) * cg) / (groups * per);
    const cw = Math.min(fitCW(rpl, C), fitCW(cpl, R));
    if (cw < 14 || H < 150) return ctx.empty('판이 너무 작음');

    // 세로: (좁은 판 견본) + 띠 머리 + 행 저장 줄 + 틈 + 띠 머리 + 열 저장 줄(집계 열이 든 줄은 높게)
    const legH = wide ? 0 : ts * 2;
    const hdr = hs * 1.55;
    const gapL = ctx.clamp(H * 0.012, 3, 8), gapS = ctx.clamp(H * 0.05, 10, 30);
    const lf = Math.floor(fc / cpl);
    const fixed = legH + hdr * 2 + gapS + gapL * (LA - 1 + LB - 1);
    const fK = 0.9;
    let ch = (H - fixed) / (LA + LB + fK);
    ch = Math.min(ch, fs * 3.8);
    const fh = ch * (1 + fK);
    const spare = Math.max(0, H - fixed - ch * (LA + LB - 1) - fh);
    const yA = legH + hdr + spare * 0.2;
    const yB = yA + LA * ch + (LA - 1) * gapL + gapS + spare * 0.5 + hdr;
    const lineY = (i) => yB + i * (ch + gapL) + (i > lf ? fh - ch : 0);
    const cs = ctx.fs(ctx.clamp(ch * 0.38, 14, 18));
    const pad = ctx.clamp(cw * 0.12, 3, 10);

    const marks = [], texts = [], heads = [], soft = [];
    let face = null, res = null;
    const put = (g, s, x, y, w, cls, weight) => {
      if (!s || ch < cs * 1.05) return;
      const tw0 = mw(s, cs, cls, weight);
      if (tw0 + pad * 2 > w) {
        if (mw(s.slice(0, 1) + '…', cs, cls, weight) + 4 > w) return;
        return ctx.text(g, s, { x: x + w / 2, y, size: cs, cls, weight, anchor: 'middle', maxW: w - 4, keep: false });
      }
      return ctx.text(g, s, { x: x + pad, y, size: cs, cls, weight, keep: false });
    };

    // 띠 머리
    const head = (y, nm, tag, right, isF) => {
      const g = ctx.el('g');
      const t = ctx.text(g, nm, { x: sx, y: y + (isF ? 0 : 0), size: hs, cls: 'viz-label' + (isF ? ' is-focus' : ''), weight: 700, maxW: SW * 0.5, keep: false });
      let x = sx + t.vizW + ts * 0.55;
      if (tag && mw(tag, ts, 'viz-tick') <= SW * 0.5 - t.vizW) { const tt = ctx.text(g, tag, { x, y, size: ts, cls: 'viz-tick', keep: false }); x += tt.vizW; }
      const r = [].concat(right).find((s) => s && mw(s, ts, 'viz-tick') <= W - x - ts * 1.5);
      if (r) ctx.text(g, r, { x: W, y, size: ts, cls: 'viz-tick', anchor: 'end', keep: false });
      heads.push(g);
    };
    head(yA - hdr * 0.5, str(d.rowName, '행 저장'), str(d.rowTag, ''), [`${fName} ${R}개를 모으려고 ${T}칸을 다 읽음`, `${T}칸을 다 읽음`], false);
    head(yB - hdr * 0.5, str(d.colName, '열 저장'), str(d.colTag, ''), [], true);

    // 행 저장 띠: 행 묶음을 이어 붙임
    for (let i = 0; i < R; i++) {
      const ln = Math.floor(i / rpl), gi = i % rpl;
      const y = yA + ln * (ch + gapL);
      for (let j = 0; j < C; j++) {
        const x = sx + gi * (C * cw + (C - 1) * cg + gg) + j * (cw + cg);
        if (j === fc) {
          const f = ctx.focusFill(ctx.svg, { x, y, w: cw, h: ch, r: rad }, { soft: true });
          soft.push(f);
          put(f, val[i][j], x, y + ch / 2, cw, 'viz-in-value ' + ctx.onClass(f, x, y), 700);
        } else {
          marks.push(ctx.el('rect', { class: 'viz-box', x: x + 0.5, y: y + 0.5, width: cw - 1, height: ch - 1, rx: Math.min(rad, 8) }));
          const g = ctx.el('g');
          put(g, val[i][j], x, y + ch / 2, cw, 'viz-label');
          texts.push(g);
        }
      }
    }

    // 열 저장 띠: 열 묶음을 이어 붙임
    const gx = (k) => sx + (k % cpl) * (R * cw + (R - 1) * cg + gg);
    for (let j = 0; j < C; j++) {
      const ln = Math.floor(j / cpl), x0 = gx(j), y = lineY(ln);
      if (j === fc) {
        const w = R * cw + (R - 1) * cg;
        // 강조 표식: 네 칸 줄 + 바로 아래 이어 붙은 받침 면(한 몸)
        face = ctx.focusFill(ctx.svg, { x: x0, y, w, h: fh, r: Math.max(10, Math.min(rad * 2, 16)) }, { dir: 'x' });
        // 낮은 판: 값 줄을 넣으면 숫자 자리가 모자라면 값 줄을 빼고 숫자가 면 전체를 씀(값은 위 행 저장 띠에 있음)
        const roomy = ch >= cs * 1.05 && fh - ch * 0.78 >= ctx.fs(46);
        for (let i = 0; i < R && roomy; i++) {
          const x = x0 + i * (cw + cg);
          put(face, val[i][j], x, y + ch / 2, cw, 'viz-in-value ' + ctx.onClass(face, x + pad, y + ch / 2), 700);
        }
        const vTop = roomy ? ch * 0.78 : 0;
        const box = { x: x0, y: y + vTop, w, h: fh - vTop };
        const base = { box, value: String(R), unit: '칸', on: face, out: 'none', align: w > (fh - vTop) * 2.2 ? 'side' : 'bl', kind: 'diagram', min: ctx.fs(22), max: ctx.num(84) };
        // 이름과 합계를 딸린 글 한 줄로 합쳐 숫자가 면 높이를 거의 다 씀(이름 줄을 따로 두면 숫자가 작아지고, 낮은 면에서는 위 값 줄과 겹침)
        const sub1 = sum !== null ? `읽는 칸 · 합계 ${cellText(sum)}` : '읽는 칸';
        res = ctx.numberIn(ctx.svg, { ...base, sub: sub1 });
        if (!res.g) res = ctx.numberIn(ctx.svg, { ...base, min: ctx.fs(18) });
        continue;
      }
      for (let i = 0; i < R; i++) {
        const x = x0 + i * (cw + cg);
        marks.push(ctx.el('rect', { class: 'viz-outline is-plan', x: x + 0.75, y: y + 0.75, width: cw - 1.5, height: ch - 1.5, rx: Math.min(rad, 8) }));
        const g = ctx.el('g');
        put(g, val[i][j], x, y + ch / 2, cw, 'viz-tick');
        texts.push(g);
      }
    }
    // 집계 열이 든 줄의 다른 묶음 아래: 건너뛴다는 말
    {
      const same = [];
      for (let j = 0; j < C; j++) if (j !== fc && Math.floor(j / cpl) === lf) same.push(j);
      const y = lineY(lf) + ch, room = fh - ch;
      if (same.length && room >= ts * 1.5) {
        const x0 = gx(same[0]), x1 = gx(same[same.length - 1]) + R * cw + (R - 1) * cg;
        const lines = room >= ts * 3.2 ? 2 : 1;
        texts.push(ctx.text(ctx.svg, '점선 칸은 건너뜀', { x: x0, y: y + room / 2, size: ts, cls: 'viz-tick', maxW: x1 - x0, lines, keep: false }));
      }
    }

    // 왼쪽 표(넓은 판) 또는 위 열 이름 견본(좁은 판)
    if (wide) {
      const g = ctx.el('g');
      const qH = hs * 1.5, colH = ts * 1.7;
      const tch = Math.min((H - qH - colH) / R, fs * 4.2);
      const tH = qH + colH + tch * R;
      const ty = Math.max(0, (H - tH) / 2);
      const q = ctx.text(g, `${fName} 합계`, { x: 0, y: ty + hs * 0.6, size: hs, cls: 'viz-label is-focus', weight: 700, maxW: tw, keep: false });
      const code = `SUM(${fName})`;
      if (tw - q.vizW - ts >= mw(code, ts, 'viz-tick')) ctx.text(g, code, { x: q.vizW + ts * 0.55, y: ty + hs * 0.6, size: ts, cls: 'viz-tick', keep: false });
      const tcw = (tw - (C - 1) * cg) / C;
      const tx = (j) => j * (tcw + cg);
      cols.forEach((c, j) => ctx.text(g, c, { x: tx(j) + Math.min(pad, 6), y: ty + qH + colH * 0.5, size: ts, cls: j === fc ? 'viz-label is-focus' : 'viz-tick', weight: j === fc ? 700 : null, maxW: tcw - 4, keep: false }));
      const y0 = ty + qH + colH;
      const tcs = ctx.fs(ctx.clamp(tch * 0.36, 14, 17));
      for (let i = 0; i < R; i++) {
        const y = y0 + i * tch;
        for (let j = 0; j < C; j++) {
          const s = val[i][j];
          const bx = ctx.el('rect', { class: 'viz-box', x: tx(j) + 0.5, y: y + 0.5, width: tcw - 1, height: tch - cg - 1, rx: Math.min(rad, 8) }, g);
          if (j === fc) { bx.style.stroke = 'var(--ink-ramp-1)'; bx.style.strokeWidth = '1.6px'; }
          if (s && tch >= tcs * 1.1) ctx.text(g, s, { x: tx(j) + 8, y: y + (tch - cg) / 2, size: tcs, cls: j === fc ? 'viz-label is-focus' : 'viz-label', weight: j === fc ? 700 : null, maxW: tcw - 12, keep: false });
        }
      }
      heads.push(g);
    } else {
      const g = ctx.el('g');
      const lh = ts * 1.55, ly = ts * 0.2;
      let x = 0;
      ctx.text(g, '칸 색', { x: 0, y: ly + lh / 2, size: ts, cls: 'viz-tick', keep: false });
      x = mw('칸 색', ts, 'viz-tick') + ts * 0.7;
      for (let j = 0; j < C; j++) {
        const s = cols[j], w = mw(s, ts, 'viz-in-label', j === fc ? 700 : null) + ts * 1.1;
        if (x + w > W) break;
        if (j === fc) {
          const f = ctx.focusFill(g, { x, y: ly, w, h: lh, r: rad }, { soft: true });
          ctx.text(f, s, { x: x + ts * 0.55, y: ly + lh / 2, size: ts, cls: 'viz-in-label ' + ctx.onClass(f, x, ly), weight: 700, keep: false });
        } else {
          ctx.el('rect', { class: 'viz-box', x: x + 0.5, y: ly + 0.5, width: w - 1, height: lh - 1, rx: Math.min(rad, 8) }, g);
          ctx.text(g, s, { x: x + ts * 0.55, y: ly + lh / 2, size: ts, cls: 'viz-label', keep: false });
        }
        x += w + ts * 0.4;
      }
      heads.push(g);
    }

    const e1 = ctx.enter(heads, { kind: 'fade', duration: 420 });
    const e2 = ctx.enter([...marks, ...soft], { kind: 'fade', delay: e1 * 0.5, stagger: 10, duration: 300 });
    ctx.enter(texts, { kind: 'fade', delay: e1 * 0.5, duration: 380 });
    const e3 = ctx.enter(face, { kind: 'fade', dy: 10, delay: e2 * 0.8, duration: 540 });
    ctx.enter(res && res.g, { kind: 'fade', dy: 8, delay: e3 - 200, duration: 420 });
  }
});
