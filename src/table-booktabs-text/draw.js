/* 3선 글 표(booktabs): 위·아래 선과 머리 아래 가는 선만 둔 글 위주 표. 강조 열 1곳(또는 줄 1곳)은 옅은 강조 톤 기둥으로 묶고,
   강조색은 그 열 머리 이름표 하나에만 칠함(정밀 표식, 판을 덮는 큰 강조 면 없음).
   글 칸은 2줄까지 접고, 넘치면 말줄임 없이 표 전체 글자를 줄임. 하한에서도 넘치면 그 크기로 줄을 더 씀.
   그래도 높이가 모자라면 뒤 줄부터 「외 n개」로 알림(소리 없이 빼지 않음). 남는 높이는 줄 간격으로 채워 판 아래가 비지 않게 함. 킷 v1.4 */
VIZ.define({
  fields: { rows: 'list', cols: 'list?', caption: 'text?', emphasisCol: 'num|text?', emphasisRow: 'num|text?' },
  draw(ctx, d) {
    const { W, H } = ctx;
    const MAXR = 8, MAXC = 6;
    const str = (v) => (typeof v === 'string' ? v.trim() : typeof v === 'number' && isFinite(v) ? String(v) : '');
    const body = d.rows
      .map((r) => (Array.isArray(r) ? r : r && typeof r === 'object' && Array.isArray(r.cells) ? r.cells : null))
      .filter(Boolean).map((r) => r.map(str)).filter((r) => r.some((s) => s));
    if (!body.length) return ctx.empty('표에 줄이 없음');
    const headIn = Array.isArray(d.cols) ? d.cols.map(str) : [];
    const ncAll = Math.max(headIn.length, ...body.map((r) => r.length));
    const nc = Math.min(MAXC, ncAll), moreC = ncAll - nc;
    const heads = Array.from({ length: nc }, (_, j) => headIn[j] || '');
    const hasHead = heads.some((s) => s);
    const all = body.map((r) => Array.from({ length: nc }, (_, j) => r[j] || ''));
    const rows = all.slice(0, MAXR), capMore = all.length - rows.length;
    const cap = str(d.caption);

    // 강조 1곳: 열이 앞섬. 이름 또는 0부터 센 번호
    const pick = (spec, names, n) => {
      if (spec === undefined || spec === null || spec === '') return -1;
      if (typeof spec === 'number') return Number.isInteger(spec) && spec >= 0 && spec < n ? spec : -1;
      return names.indexOf(String(spec).trim());
    };
    const ec = pick(d.emphasisCol, heads, nc);
    const er = ec < 0 ? pick(d.emphasisRow, rows.map((r) => r[0]), rows.length) : -1;

    // 글자 크기: 1280 판 기준 21에서 시작, 화면 13px(넓게 보면 14)까지 줄이고, 마지막은 화면 11.5px
    const sc = ctx.scale || 1;
    const fPref = Math.max(14, Math.ceil(13 / sc)), fAbs = Math.max(12, Math.ceil(11.5 / sc));
    const fMax = Math.max(fPref, ctx.narrow ? 19 : 21);
    const sizes = [];
    for (let f = fMax; f >= fAbs; f -= 1) sizes.push(f);
    const rad = parseFloat(ctx.css('--mark-radius')) || 0;

    const stOf = (f, j) => ({ size: f, cls: j === 0 ? 'viz-label is-focus' : 'viz-label', weight: j === 0 ? 600 : 500 });
    const hstOf = (f) => ({ size: Math.max(fAbs, Math.round(f * 0.9)), cls: 'viz-tick', weight: 650 });
    // 줄바꿈(말줄임 없음). 두 줄이 되면 두 줄 길이가 비슷해지는 어절 자리에서 끊음(외톨이 어절 방지)
    const wrapAll = (s, w, st) => {
      if (!s) return [];
      const ls = ctx.wrap(s, w, st, 40);
      if (ls.length !== 2) return ls;
      const words = s.split(/\s+/);
      let best = ls, score = Math.max(...ls.map((x) => ctx.measure(x, st)));
      for (let k = 1; k < words.length; k++) {
        const a = words.slice(0, k).join(' '), b = words.slice(k).join(' ');
        const m = Math.max(ctx.measure(a, st), ctx.measure(b, st));
        if (m <= w && m < score - 0.5) { best = [a, b]; score = m; }
      }
      return best;
    };

    // 한 벌 배치(모든 줄): 글자 f, tight면 줄 간격·여백을 좁힘. 보일 줄 수 k는 높이에 맞춰 앞에서부터
    const plan = (f, tight) => {
      const R = rows;
      const hst = hstOf(f), hf = hst.size;
      const lh = f * (tight ? 1.22 : 1.34), hlh = hf * (tight ? 1.2 : 1.3);
      const padX = Math.max(8, f * (tight ? 0.55 : 0.75)), padY = f * (tight ? 0.3 : 0.5);
      const ext = 0;
      const capSt = { size: Math.max(fAbs, Math.round(f * 0.95)), cls: 'viz-label is-focus', weight: 700 };
      const capL = cap ? ctx.wrap(cap, W, capSt, 2) : [];
      const capH = capL.length ? capL.length * capSt.size * 1.3 + f * 0.7 : 0;
      const moreS = Math.max(fAbs, Math.round(f * 0.85));
      // 열 폭: 한 줄 폭(nat)과 가장 긴 어절(word)에서 줄 수 L에 맞춘 폭을 구해 판 폭에 맞춤
      const nat = [], word = [];
      for (let j = 0; j < nc; j++) {
        let n = 0, w = 0;
        const take = (s, st) => {
          if (!s) return;
          n = Math.max(n, ctx.measure(s, st));
          s.split(/\s+/).forEach((x) => { w = Math.max(w, ctx.measure(x, st)); });
        };
        R.forEach((r) => take(r[j], stOf(f, j)));
        if (hasHead) take(heads[j], hst);
        nat.push(Math.max(n, f * 2)); word.push(Math.max(w, f * 2));
      }
      const inner = W - padX * 2 * nc;
      // 긴 열만 접히게: 열 폭 상한 T를 두고(짧은 열은 한 줄 그대로) 합이 판 폭에 맞는 가장 큰 T를 찾음
      const sum = (a) => a.reduce((x, y) => x + y, 0);
      const capT = (T) => nat.map((n, j) => Math.max(word[j], Math.min(n, T)));
      let w;
      if (sum(nat) <= inner) w = nat.slice();
      else if (sum(word) >= inner) w = word.map((x) => (x * Math.max(0, inner)) / sum(word));
      else {
        let lo = 0, hi = Math.max(...nat);
        for (let it = 0; it < 30; it++) { const m = (lo + hi) / 2; if (sum(capT(m)) <= inner) lo = m; else hi = m; }
        w = capT(lo);
      }
      const spare = inner - w.reduce((a, b) => a + b, 0);
      if (spare > 0) { const s = w.reduce((a, b) => a + b, 0); w = w.map((x) => x + (spare * x) / s); }
      const cellL = R.map((r) => r.map((s, j) => wrapAll(s, w[j], stOf(f, j))));
      const headL = hasHead ? heads.map((s, j) => wrapAll(s, w[j], hst)) : [];
      const most = Math.max(1, ...cellL.flat().map((c) => c.length), ...headL.map((c) => c.length));
      const rowH = cellL.map((cs) => Math.max(1, ...cs.map((c) => c.length)) * lh + padY * 2);
      const headH = hasHead ? Math.max(1, ...headL.map((c) => c.length)) * hlh + padY * 1.8 : 0;
      const usedK = (k) => capH + ext * 2 + headH + rowH.slice(0, k).reduce((a, b) => a + b, 0) + (k < rows.length || capMore > 0 || moreC > 0 ? moreS * 1.9 : 0);
      let k = rows.length;
      while (k > 1 && usedK(k) > H) k -= 1;
      const more = rows.length - k + capMore;
      return { f, hst, lh, hlh, padX, padY, ext, capSt, capL, capH, moreS, moreH: more > 0 || moreC > 0 ? moreS * 1.9 : 0, more, w,
        cellL: cellL.slice(0, k), headL, rowH: rowH.slice(0, k), headH, used: usedK(k), k,
        fits: (maxL) => most <= maxL && k === rows.length && usedK(k) <= H && inner >= nc * f * 2 };
    };

    // 글자 크기: 모든 칸이 2줄 안에 들고 높이에 맞는 가장 큰 크기(이분 탐색). 없으면 하한에서 줄을 더 쓰고, 여백을 좁히고, 끝으로 뒤 줄을 「외 n개」로
    let P = null, best = -1;
    for (let lo = 0, hi = sizes.length - 1; lo <= hi;) {
      const m = (lo + hi) >> 1, q = plan(sizes[m], false);
      if (q.fits(2)) { best = m; P = q; hi = m - 1; } else lo = m + 1;
    }
    if (best < 0) {
      P = plan(fAbs, false);
      if (!P.fits(6)) P = plan(fAbs, true);
    }

    // 남는 높이: 줄 위아래 여백을 늘려 판 높이를 채우고(줄당 글자 1.5배까지), 그래도 남으면 위아래로 나눔
    const nRows = P.k;
    let slack = Math.max(0, H - P.used);
    const grow = Math.min(P.f * 1.5, slack / (nRows + (P.headH ? 0.6 : 0)) / 2);
    const rowH = P.rowH.map((h) => h + grow * 2);
    const headH = P.headH ? P.headH + grow * 1.2 : 0;
    slack -= grow * 2 * nRows + (P.headH ? grow * 1.2 : 0);
    let y = Math.max(0, slack * 0.45);

    const colX = [];
    let cx = 0;
    P.w.forEach((w) => { colX.push(cx); cx += w + P.padX * 2; });
    const colW = P.w.map((w) => w + P.padX * 2);
    const tableW = cx;

    const caps = [], rules = [], heads2 = [], cells = [];
    if (P.capL.length) {
      P.capL.forEach((s, i) => caps.push(ctx.text(ctx.svg, s, { x: 0, y: y + P.capSt.size * (0.65 + i * 1.3), size: P.capSt.size, cls: 'viz-label is-focus', weight: 700, keep: false })));
      y += P.capH;
    }
    y += P.ext;
    const tTop = y, tBot = tTop + headH + rowH.reduce((a, b) => a + b, 0);
    const thick = Math.max(1.5, Math.round(P.f * 0.09)), thin = 1;
    const rule = (yy, sw, cls) => {
      const l = ctx.el('line', { class: cls || 'bt-rule', x1: 0, x2: tableW, y1: yy, y2: yy });
      l.style.strokeWidth = sw + 'px';
      rules.push(l);
    };
    rule(tTop + thick / 2, thick);
    if (headH) rule(tTop + headH, thin, 'viz-hair');
    rule(tBot - thick / 2, thick);

    // 강조: 열이면 위아래 선 사이 옅은 강조 톤 기둥 + 머리 이름표 1개만 강조색, 줄이면 그 줄 옅은 띠 + 줄 이름표만 강조색
    let face = null, soft = null;
    const rowTop = [];
    let ry = tTop + headH;
    rowH.forEach((h) => { rowTop.push(ry); ry += h; });
    if (ec >= 0) soft = ctx.el('rect', { class: 'viz-row is-focus', x: colX[ec], y: tTop + thick, width: colW[ec], height: tBot - tTop - thick * 2, rx: 0 });
    else if (er >= 0 && er < nRows) soft = ctx.el('rect', { class: 'viz-row is-focus', x: 0, y: rowTop[er] + 1, width: tableW, height: rowH[er] - 2, rx: Math.max(rad, 2) });
    // 강조 이름표: 글 줄 폭에 맞춘 캡슐
    const tagOf = (lines, x, cy, size, lh) => {
      const tw = Math.max(...lines.map((t) => ctx.measure(t, { size, cls: 'viz-in-label', weight: 700 })));
      const padH = size * 0.62, hh = lines.length * lh + size * 0.55;
      return { x: x - padH, y: cy - hh / 2, w: tw + padH * 2, h: hh, r: Math.min(hh / 2, 16) };
    };
    let tag = null;
    if (ec >= 0 && headH && P.headL[ec].length) {
      tag = tagOf(P.headL[ec], colX[ec] + P.padX, tTop + headH / 2, P.hst.size, P.hlh);
      face = ctx.focusFill(ctx.svg, tag, { dir: 'x' });
    } else if (er >= 0 && er < nRows && P.cellL[er][0].length) {
      tag = tagOf(P.cellL[er][0], P.padX, rowTop[er] + rowH[er] / 2, P.f, P.lh);
      face = ctx.focusFill(ctx.svg, tag, { dir: 'x' });
    }
    const onFace = (i, j) => face && (ec >= 0 ? false : i === er && j === 0);

    const put = (lines, x, cy, size, lh, cls, weight, into) => {
      const g = ctx.el('g');
      lines.forEach((s, i) => ctx.text(g, s, { x, y: cy + (i - (lines.length - 1) / 2) * lh, size, cls, weight, keep: false }));
      into.push(g);
      return g;
    };
    if (headH) {
      P.headL.forEach((ls, j) => {
        if (!ls.length) return;
        const x = colX[j] + P.padX, cy = tTop + headH / 2;
        const on = face && ec === j;
        put(ls, x, cy, P.hst.size, P.hlh, on ? 'viz-in-label ' + ctx.onClass(face, x, cy) : 'viz-tick', on ? 700 : 650, heads2);
      });
    }
    P.cellL.forEach((cs, i) => {
      const cy = rowTop[i] + rowH[i] / 2;
      const g = [];
      cs.forEach((ls, j) => {
        if (!ls.length) return;
        const x = colX[j] + P.padX;
        if (onFace(i, j)) put(ls, x, cy, P.f, P.lh, 'viz-in-label ' + ctx.onClass(face, x, cy), 700, g);
        else if (ec === j) put(ls, x, cy, P.f, P.lh, 'viz-label is-focus', 650, g);
        else put(ls, x, cy, P.f, P.lh, j === 0 || i === er ? 'viz-label is-focus' : 'viz-label', j === 0 ? 600 : 500, g);
      });
      cells.push(g);
    });
    let moreT = null;
    if (P.moreH) {
      const parts = [];
      if (P.more > 0) parts.push(`외 ${P.more}개`);
      if (moreC > 0) parts.push(`열 외 ${moreC}개`);
      moreT = ctx.text(ctx.svg, parts.join(' · '), { x: 0, y: tBot + P.ext + P.moreS * 1.05, size: P.moreS, cls: 'viz-tick', keep: false });
    }

    const t0 = ctx.enter(rules, { kind: 'grow', delay: 0, stagger: 90, duration: 500 });
    ctx.enter(soft, { kind: 'fade', delay: t0 * 0.4, duration: 500 });
    const t1 = ctx.enter(face, { kind: 'fade', delay: t0 * 0.5, duration: 500 });
    ctx.enter(caps.concat(heads2), { kind: 'fade', delay: 100, duration: 400 });
    cells.forEach((g, i) => ctx.enter(g, { kind: 'fade', delay: Math.max(t0, t1) * 0.6 + i * 80, duration: 380, dy: 6 }));
    ctx.enter(moreT, { kind: 'fade', delay: Math.max(t0, t1), duration: 300 });
  }
});
