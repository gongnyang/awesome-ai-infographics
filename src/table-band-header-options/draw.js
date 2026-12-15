/* 머리 띠 선택지 표: 옅은 톤 + 가는 테 머리 띠에 선택지 이름, 아래로 항목 줄마다 옅은 줄무늬. 고른 선택지 1열은 띠 위·마지막 줄 아래로
   조금 솟은 흰 카드(그림자로 띄움)로 세우고, 강조색은 그 카드 머리(선택지 이름 칸) 하나에만 칠함. 카드 위아래 솟은 폭은 같게.
   선택지 열은 같은 폭. 글 칸은 2줄까지 접고, 넘치면 말줄임 없이 표 전체 글자를 줄임. 하한에서도 넘치면 그 크기로 줄을 더 씀.
   높이가 모자라거나 8줄을 넘으면 뒤 줄을 「외 n개」로 알림. 남는 높이는 줄 여백으로 채움. 킷 v1.4 */
VIZ.define({
  schema: { rows: { min: 1, max: 8, row: { label: 'text', values: 'list' } } },
  fields: { options: 'list', highlightOption: 'num|text?', labelHead: 'text?', caption: 'text?' },
  draw(ctx, d) {
    const { W, H } = ctx;
    const MAXO = 4;
    const str = (v) => (typeof v === 'string' ? v.trim() : typeof v === 'number' && isFinite(v) ? String(v) : '');
    const optAll = d.options.map(str);
    const nData = Math.max(0, ...d.rows.map((r) => r.values.length));
    const nAll = Math.max(optAll.length, nData);
    if (!nAll) return ctx.empty('선택지가 없음');
    const k = Math.min(MAXO, nAll), moreO = nAll - k;
    const opts = Array.from({ length: k }, (_, j) => optAll[j] || `안 ${j + 1}`);
    const rows = d.rows.map((r) => ({ label: str(r.label), vals: Array.from({ length: k }, (_, j) => str(r.values[j])) }));
    const capMore = (ctx.more && ctx.more.rows) || 0;
    const labelHead = str(d.labelHead), cap = str(d.caption);

    let hi = -1;
    const hs = d.highlightOption;
    if (typeof hs === 'number') hi = Number.isInteger(hs) && hs >= 0 && hs < k ? hs : -1;
    else if (typeof hs === 'string' && hs) hi = opts.indexOf(hs.trim());

    const sc = ctx.scale || 1;
    const fPref = Math.max(14, Math.ceil(13 / sc)), fAbs = Math.max(12, Math.ceil(11.5 / sc));
    const fMax = Math.max(fPref, ctx.narrow ? 19 : 21);
    const sizes = [];
    for (let f = fMax; f >= fAbs; f -= 1) sizes.push(f);
    const rad = parseFloat(ctx.css('--mark-radius')) || 0;

    const lst = (f) => ({ size: f, cls: 'viz-label is-focus', weight: 600 });
    const vst = (f) => ({ size: f, cls: 'viz-label', weight: 500 });
    const hst = (f) => ({ size: f, cls: 'viz-in-label', weight: 650 });
    // 줄바꿈(말줄임 없음). 두 줄이면 두 줄 길이가 비슷한 어절 자리에서 끊음
    const wrapAll = (s, w, st) => {
      if (!s) return [];
      const ls = ctx.wrap(s, w, st, 40);
      if (ls.length !== 2) return ls;
      const words = s.split(/\s+/);
      let best = ls, score = Math.max(...ls.map((x) => ctx.measure(x, st)));
      for (let q = 1; q < words.length; q++) {
        const a = words.slice(0, q).join(' '), b = words.slice(q).join(' ');
        const m = Math.max(ctx.measure(a, st), ctx.measure(b, st));
        if (m <= w && m < score - 0.5) { best = [a, b]; score = m; }
      }
      return best;
    };
    const widest = (list, st) => list.reduce((m, s) => Math.max(m, s ? ctx.measure(s, st) : 0), 0);
    const longestWord = (list, st) => list.reduce((m, s) => Math.max(m, ...(s ? s.split(/\s+/).map((x) => ctx.measure(x, st)) : [0])), 0);

    // 한 벌 배치(모든 줄): 글자 f, tight면 줄 간격·여백을 좁힘. 보일 줄 수 n은 높이에 맞춰 앞에서부터
    const plan = (f, tight) => {
      const lh = f * (tight ? 1.22 : 1.34), padX = Math.max(8, f * (tight ? 0.6 : 0.8)), padY = f * (tight ? 0.3 : 0.55);
      const ext = hi >= 0 ? f * 0.5 : 0;
      const capSt = { size: Math.max(fAbs, Math.round(f * 0.95)), cls: 'viz-label is-focus', weight: 700 };
      const capL = cap ? ctx.wrap(cap, W, capSt, 2) : [];
      const capH = capL.length ? capL.length * capSt.size * 1.3 + f * 0.7 : 0;
      const moreS = Math.max(fAbs, Math.round(f * 0.85));
      // 이름 열: 한 줄이 판의 28% 안이면 한 줄 폭, 아니면 두 줄 폭(가장 긴 어절 이상), 상한 판의 30%
      const natL = Math.max(widest(rows.map((r) => r.label), lst(f)), widest([labelHead], hst(f)), f * 2);
      const wordL = Math.max(longestWord(rows.map((r) => r.label), lst(f)), longestWord([labelHead], hst(f)));
      const inner = W - padX * 2 * (k + 1);
      const wl = Math.max(f * 2, natL <= inner * 0.28 ? natL : Math.min(inner * 0.3, Math.max(wordL, natL * 0.56)));
      const wo = Math.max(f * 2, (inner - wl) / k);
      const labL = rows.map((r) => wrapAll(r.label, wl, lst(f)));
      const valL = rows.map((r) => r.vals.map((s) => wrapAll(s, wo, vst(f))));
      const headLab = wrapAll(labelHead, wl, hst(f));
      const headOpt = opts.map((s, j) => wrapAll(s, wo, j === hi ? { ...hst(f), weight: 700 } : hst(f)));
      const most = Math.max(1, ...labL.map((x) => x.length), ...valL.flat().map((x) => x.length), headLab.length, ...headOpt.map((x) => x.length));
      const rowH = rows.map((r, i) => Math.max(1, labL[i].length, ...valL[i].map((x) => x.length)) * lh + padY * 2);
      const bandH = Math.max(1, headLab.length, ...headOpt.map((x) => x.length)) * lh + padY * 2.3;
      const usedN = (n) => capH + ext * 2 + bandH + rowH.slice(0, n).reduce((x, y) => x + y, 0) + (n < rows.length || capMore > 0 || moreO > 0 ? moreS * 1.9 : 0);
      let n = rows.length;
      while (n > 1 && usedN(n) > H) n -= 1;
      const more = rows.length - n + capMore;
      return { f, lh, padX, padY, ext, capSt, capL, capH, moreS, moreH: more > 0 || moreO > 0 ? moreS * 1.9 : 0, more, wl, wo,
        labL: labL.slice(0, n), valL: valL.slice(0, n), headLab, headOpt, rowH: rowH.slice(0, n), bandH, used: usedN(n), n, most,
        fits: (maxL) => most <= maxL && n === rows.length && usedN(n) <= H && (inner - wl) / k >= f * 2.5 };
    };

    // 글자 크기: 모든 줄이 2줄 안에 들고 높이에 맞는 가장 큰 크기(이분 탐색). 없으면 하한에서 줄을 더 쓰고, 여백을 좁히고, 끝으로 뒤 줄을 「외 n개」로
    let P = null;
    let lo = 0, hi2 = sizes.length - 1, best = -1;
    while (lo <= hi2) {
      const m = (lo + hi2) >> 1, q = plan(sizes[m], false);
      if (q.fits(2)) { best = m; P = q; hi2 = m - 1; } else lo = m + 1;
    }
    if (best < 0) {
      P = plan(fAbs, false);
      if (!P.fits(6)) P = plan(fAbs, true);
    }

    // 남는 높이: 줄 여백을 늘려 판을 채우고(줄당 글자 1.5배까지) 나머지는 위아래로 나눔
    let slack = Math.max(0, H - P.used);
    const grow = Math.min(P.f * 1.5, slack / (P.n + 0.5) / 2);
    const rowH = P.rowH.map((h) => h + grow * 2), bandH = P.bandH + grow;
    slack -= grow * 2 * P.n + grow;
    let y = Math.max(0, slack * 0.45);

    const colX = [0], colW = [P.wl + P.padX * 2];
    for (let j = 0; j < k; j++) { colX.push(colX[j] + colW[j]); colW.push(P.wo + P.padX * 2); }
    const tableW = colX[k] + colW[k];

    const caps = [], bands = [], heads = [], rowsG = [];
    if (P.capL.length) {
      P.capL.forEach((s, i) => caps.push(ctx.text(ctx.svg, s, { x: 0, y: y + P.capSt.size * (0.65 + i * 1.3), size: P.capSt.size, cls: 'viz-label is-focus', weight: 700, keep: false })));
      y += P.capH;
    }
    y += P.ext;
    const bTop = y, tTop = bTop + bandH;
    const rowTop = [];
    let ry = tTop;
    rowH.forEach((h) => { rowTop.push(ry); ry += h; });
    const tBot = ry;

    // 머리 띠(옅은 톤 + 가는 테)와 줄무늬(홀수 줄)
    const br = Math.max(rad, 6);
    bands.push(ctx.el('rect', { class: 'viz-cap', x: 0.5, y: bTop + 0.5, width: tableW - 1, height: bandH - 1, rx: br }));
    rowTop.forEach((t, i) => { if (i % 2 === 1) bands.push(ctx.el('rect', { class: 'viz-row', x: 0, y: t, width: tableW, height: rowH[i], rx: br * 0.6 })); });

    // 고른 선택지: 띠 위·마지막 줄 아래로 같은 폭만큼 솟은 흰 카드, 카드 머리(띠 높이)만 강조색
    let face = null, card = null;
    if (hi >= 0) {
      const c = hi + 1, x0 = colX[c] + 1, w = colW[c] - 2, y0 = bTop - P.ext, y1 = tBot + P.ext, r = Math.max(rad * 1.5, 8);
      card = ctx.el('rect', { class: 'viz-box is-lift', x: x0, y: y0, width: w, height: y1 - y0, rx: r });
      const hb = tTop - y0;
      const d = `M${x0} ${y0 + hb}L${x0} ${y0 + r}Q${x0} ${y0} ${x0 + r} ${y0}L${x0 + w - r} ${y0}Q${x0 + w} ${y0} ${x0 + w} ${y0 + r}L${x0 + w} ${y0 + hb}Z`;
      face = ctx.focusFill(ctx.svg, { d }, { dir: 'x' });
      face.vizShape = { d, x: x0, y: y0, w, h: hb };
    }

    const put = (lines, x, cy, size, cls, weight, into) => {
      const g = ctx.el('g');
      lines.forEach((s, i) => ctx.text(g, s, { x, y: cy + (i - (lines.length - 1) / 2) * P.lh, size, cls, weight, keep: false }));
      into.push(g);
    };
    const hcy = bTop + bandH / 2 - (face ? P.ext * 0.5 : 0);
    if (P.headLab.length) put(P.headLab, P.padX, bTop + bandH / 2, P.f, 'viz-tick', 650, heads);
    P.headOpt.forEach((ls, j) => {
      const c = j + 1, x = colX[c] + P.padX, on = j === hi;
      put(ls, x, on ? hcy : bTop + bandH / 2, P.f, on ? 'viz-in-label on-focus' : 'viz-label is-focus', on ? 700 : 650, heads);
    });
    P.labL.forEach((ls, i) => {
      const g = [], cy = rowTop[i] + rowH[i] / 2;
      put(ls, P.padX, cy, P.f, 'viz-label is-focus', 600, g);
      P.valL[i].forEach((vl, j) => {
        const c = j + 1, x = colX[c] + P.padX;
        if (j === hi) put(vl, x, cy, P.f, 'viz-label is-focus', 650, g);
        else put(vl, x, cy, P.f, 'viz-label', 500, g);
      });
      rowsG.push(g);
    });
    let moreT = null;
    if (P.moreH) {
      const parts = [];
      if (P.more > 0) parts.push(`외 ${P.more}개`);
      if (moreO > 0) parts.push(`선택지 외 ${moreO}개`);
      moreT = ctx.text(ctx.svg, parts.join(' · '), { x: 0, y: tBot + P.ext + P.moreS * 1.05, size: P.moreS, cls: 'viz-tick', keep: false });
    }

    const t0 = ctx.enter(bands, { kind: 'fade', delay: 0, stagger: 50, duration: 400 });
    ctx.enter(card, { kind: 'fade', delay: 120, duration: 500 });
    const t1 = ctx.enter(face, { kind: 'fade', delay: 200, duration: 500 });
    ctx.enter(caps.concat(heads), { kind: 'fade', delay: 200, duration: 400 });
    rowsG.forEach((g, i) => ctx.enter(g, { kind: 'fade', delay: Math.max(t0, t1) * 0.6 + i * 80, duration: 380, dy: 6 }));
    ctx.enter(moreT, { kind: 'fade', delay: Math.max(t0, t1), duration: 300 });
  }
});
