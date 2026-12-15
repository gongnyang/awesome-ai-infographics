/* 권한 표(역할 × 자원): 칸마다 그 역할이 그 자원에 갖는 권한 단계. 칸은 흰 면 + 가는 테, 단계가 높을수록 옅은 남색 톤이 짙어지고
   칸 아래 단계 눈금(낮은 단계부터 채운 작은 막대)으로 단계를 셈. 「없음」은 가는 점선 빈 칸.
   열 머리는 2단(자원 묶음 캡슐 → 자원 이름). 강조 줄은 조금 높게 펼치고 옅은 띠로 묶은 뒤, 그 줄의 최고 단계 칸만 강조색으로 칠함.
   글자는 칸 안 2줄까지, 넘치면 말줄임 없이 표 전체 글자를 줄임. 8줄을 넘는 역할은 「외 n개」. 킷 v1.4(정밀 표식) */
VIZ.define({
  schema: { rows: { min: 1, max: 8, row: { role: 'text', cells: 'list' } } },
  fields: { groups: 'list?', cols: 'list?', levels: 'list?', accentRow: 'num|text?', roleHead: 'text?' },
  draw(ctx, d) {
    const { W, H } = ctx;
    const MAXC = 8;
    const str = (v) => (typeof v === 'string' ? v.trim() : typeof v === 'number' && isFinite(v) ? String(v) : '');

    // 열: 묶음(groups)을 펴서 자원 이름과 묶음 구간을, 없으면 cols, 그것도 없으면 칸 수만큼
    let names = [];
    const spans = [];
    if (Array.isArray(d.groups)) {
      d.groups.forEach((g) => {
        if (!g || typeof g !== 'object' || !Array.isArray(g.cols) || !g.cols.length) return;
        spans.push({ name: str(g.name), a: names.length, b: names.length + g.cols.length });
        names = names.concat(g.cols.map(str));
      });
    }
    if (!names.length && Array.isArray(d.cols)) names = d.cols.map(str);
    const nData = Math.max(0, ...d.rows.map((r) => r.cells.length));
    if (!names.length) names = Array.from({ length: nData }, () => '');
    if (!names.length) return ctx.empty('자원 열이 없음');
    const nc = Math.min(MAXC, names.length), moreC = names.length - nc;
    const cols = names.slice(0, nc).map((s, j) => s || `자원 ${j + 1}`);
    const groups = spans.filter((s) => s.a < nc).map((s) => ({ ...s, b: Math.min(s.b, nc) }));
    const hasGroups = groups.some((s) => s.name);

    // 단계: 0 = 없음, 위로 갈수록 높은 권한(2-6단계)
    let levels = Array.isArray(d.levels) ? d.levels.map(str).slice(0, 6) : [];
    if (levels.length < 2) levels = ['없음', '조회', '실행', '관리'];
    const nL = levels.length, top = nL - 1;
    const lvl = (v) => {
      if (typeof v === 'number') return Number.isInteger(v) && v >= 0 && v < nL ? v : null;
      if (typeof v === 'string') {
        const s = v.trim(), at = levels.indexOf(s);
        if (at >= 0) return at;
        if (/^\d+$/.test(s) && +s < nL) return +s;
      }
      return null;
    };
    const rows = d.rows.map((r) => ({ role: str(r.role), cells: Array.from({ length: nc }, (_, j) => lvl(r.cells[j])) }));
    const capMore = (ctx.more && ctx.more.rows) || 0;
    const roleHead = str(d.roleHead);
    let fr = -1;
    const ar = d.accentRow;
    if (typeof ar === 'number') fr = Number.isInteger(ar) && ar >= 0 && ar < rows.length ? ar : -1;
    else if (typeof ar === 'string' && ar) fr = rows.findIndex((r) => r.role === ar.trim());

    const levelText = (k) => (k === null ? '–' : levels[k] || (k === 0 ? '없음' : `${k}단계`));

    const sc = ctx.scale || 1;
    const fPref = Math.max(14, Math.ceil(13 / sc)), fAbs = Math.max(12, Math.ceil(11.5 / sc));
    const fMax = Math.max(fPref, ctx.narrow ? 19 : 21);
    const sizes = [];
    for (let f = fMax; f >= fAbs; f -= 1) sizes.push(f);
    const rad = parseFloat(ctx.css('--mark-radius')) || 0;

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
    const roleSt = (f, i) => (i === fr ? { size: Math.round(f * 1.12), cls: 'viz-label is-focus', weight: 700 } : { size: f, cls: 'viz-label', weight: 600 });
    const cellSt = (f) => ({ size: f, cls: 'viz-in-label', weight: 600 });
    const headSt = (f) => ({ size: Math.max(fAbs, Math.round(f * 0.9)), cls: 'viz-tick', weight: 600 });
    const grpSt = (f) => ({ size: Math.max(fAbs, Math.round(f * 0.92)), cls: 'viz-label is-focus', weight: 650 });

    const plan = (f, tight) => {
      const lh = f * (tight ? 1.2 : 1.3), padY = f * (tight ? 0.3 : 0.55), padX = Math.max(6, f * (tight ? 0.45 : 0.65));
      // 역할 열 폭: 한 줄이 판의 24% 안이면 한 줄, 아니면 두 줄 폭(가장 긴 어절 이상), 상한 판의 28%
      let nat = f * 2, word = f * 2;
      rows.forEach((r, i) => {
        if (!r.role) return;
        const st = roleSt(f, i);
        nat = Math.max(nat, ctx.measure(r.role, st));
        r.role.split(/\s+/).forEach((x) => { word = Math.max(word, ctx.measure(x, st)); });
      });
      if (roleHead) nat = Math.max(nat, ctx.measure(roleHead, headSt(f)));
      const roleW = nat <= W * 0.24 ? nat : Math.min(W * 0.28, Math.max(word, nat * 0.56));
      const roleCol = roleW + f * 0.9;
      const cw = (W - roleCol) / nc, gap = ctx.clamp(cw * 0.05, 3, 8);
      const inW = Math.max(f, cw - gap - padX * 2);
      const roleL = rows.map((r, i) => wrapAll(r.role, roleW, roleSt(f, i)));
      const cellL = rows.map((r) => r.cells.map((k) => wrapAll(levelText(k), inW, cellSt(f))));
      const headL = cols.map((s) => wrapAll(s, Math.max(f, cw - gap - 4), headSt(f)));
      const grpL = groups.map((g) => wrapAll(g.name, Math.max(f, (g.b - g.a) * cw - gap - padX * 2), grpSt(f)));
      const most = Math.max(1, ...roleL.map((x) => x.length), ...cellL.flat().map((x) => x.length), ...headL.map((x) => x.length), ...grpL.map((x) => x.length));
      const hs = headSt(f).size, gsz = grpSt(f).size;
      const grpH = hasGroups ? Math.max(1, ...grpL.map((x) => x.length)) * gsz * 1.25 + padY * 1.6 : 0;
      const headH = Math.max(1, ...headL.map((x) => x.length)) * hs * 1.25 + f * (tight ? 0.5 : 0.8);
      const minRow = rows.map((r, i) => Math.max(1, roleL[i].length * (i === fr ? 1.12 : 1), ...cellL[i].map((x) => x.length)) * lh + padY * 2 + gap + f * 0.7);
      const moreS = Math.max(fAbs, Math.round(f * 0.85));
      const usedN = (n) => grpH + (hasGroups ? f * 0.3 : 0) + headH + minRow.slice(0, n).reduce((a, b) => a + b, 0) + (n < rows.length || capMore || moreC ? moreS * 1.9 : 0);
      let n = rows.length;
      while (n > 1 && usedN(n) > H) n -= 1;
      const more = rows.length - n + capMore;
      return { f, lh, padY, padX, roleW, roleCol, cw, gap, roleL: roleL.slice(0, n), cellL: cellL.slice(0, n), headL, grpL, grpH, headH, minRow: minRow.slice(0, n),
        moreS, moreH: more || moreC ? moreS * 1.9 : 0, more, n, used: usedN(n),
        fits: (maxL) => most <= maxL && n === rows.length && usedN(n) <= H && cw - gap >= f * 2 };
    };

    // 글자 크기: 모든 글이 2줄 안에 들고 높이에 맞는 가장 큰 크기. 없으면 하한에서 줄을 더 쓰고, 여백을 좁히고, 끝으로 뒤 줄을 「외 n개」로
    let P = null, best = -1;
    for (let lo = 0, hi = sizes.length - 1; lo <= hi;) {
      const m = (lo + hi) >> 1, q = plan(sizes[m], false);
      if (q.fits(2)) { best = m; P = q; hi = m - 1; } else lo = m + 1;
    }
    if (best < 0) {
      P = plan(fAbs, false);
      if (!P.fits(6)) P = plan(fAbs, true);
    }

    // 줄 높이: 남는 높이를 줄에 나눔(줄당 글자 3.6배까지), 강조 줄은 1.3배. 그래도 남으면 위아래로 나눔
    const f = P.f, n = P.n;
    let slack = Math.max(0, H - P.used);
    const weight = (i) => (i === fr ? 1.3 : 1);
    const rowH = P.minRow.slice();
    for (let it = 0; it < 3 && slack > 1; it++) {
      const tw = rowH.reduce((a, h, i) => a + (h < f * 3.6 * weight(i) ? weight(i) : 0), 0);
      if (!tw) break;
      const per = slack / tw;
      let given = 0;
      rowH.forEach((h, i) => {
        const cap = f * 3.6 * weight(i);
        if (h >= cap) return;
        const add = Math.min(per * weight(i), cap - h);
        rowH[i] += add; given += add;
      });
      slack -= given;
    }
    let y = Math.max(0, slack * 0.45);

    const x0 = P.roleCol, cw = P.cw, gap = P.gap;
    const colX = (j) => x0 + j * cw;
    const marks = [], heads = [], faces = [], texts = [];

    // 머리 1단: 자원 묶음 캡슐(옅은 톤 + 가는 테)
    if (hasGroups) {
      const gs = grpSt(f);
      groups.forEach((g, gi) => {
        if (!g.name) return;
        const bx = colX(g.a) + gap / 2, bw = (g.b - g.a) * cw - gap;
        const ls = P.grpL[gi], ph = Math.min(P.grpH, ls.length * gs.size * 1.25 + f * 0.75), cy = y + P.grpH / 2;
        heads.push(ctx.el('rect', { class: 'viz-cap', x: bx, y: cy - ph / 2, width: bw, height: ph, rx: Math.min(ph / 2, 14) }));
        ls.forEach((s, i) => heads.push(ctx.text(ctx.svg, s, { x: bx + bw / 2, y: cy + (i - (ls.length - 1) / 2) * gs.size * 1.25, size: gs.size, cls: gs.cls, weight: gs.weight, anchor: 'middle', keep: false })));
      });
      y += P.grpH + f * 0.3;
    }
    // 머리 2단: 자원 이름(아래 맞춤), 역할 열 머리
    const hs = headSt(f);
    const hBase = y + P.headH - f * 0.45;
    P.headL.forEach((ls, j) => {
      const cx = colX(j) + cw / 2;
      ls.forEach((s, i) => heads.push(ctx.text(ctx.svg, s, { x: cx, y: hBase - (ls.length - 1 - i) * hs.size * 1.25 - hs.size * 0.5, size: hs.size, cls: hs.cls, weight: hs.weight, anchor: 'middle', keep: false })));
    });
    if (roleHead) heads.push(ctx.text(ctx.svg, roleHead, { x: 0, y: hBase - hs.size * 0.5, size: hs.size, cls: hs.cls, weight: hs.weight, maxW: P.roleW, keep: false }));
    y += P.headH;

    // 칸: 흰 면 + 가는 테, 단계 톤(pm-l1..), 칸 아래 단계 눈금. 강조 줄의 최고 단계 칸만 강조색
    const cst = cellSt(f);
    const nPip = Math.max(1, top);
    const pipH = Math.max(3, Math.round(f * 0.2));
    const tone = (k) => (top <= 1 ? 3 : 1 + Math.round(((k - 1) / (top - 1)) * 2));
    rows.slice(0, n).forEach((r, i) => {
      const h = rowH[i], isF = i === fr, row = [];
      if (isF) marks.push(ctx.el('rect', { class: 'viz-row is-focus', x: 0, y: y + gap * 0.15, width: W, height: h - gap * 0.3, rx: Math.max(rad, 4) + 2 }));
      const rs = roleSt(f, i), rl = P.roleL[i], cy = y + h / 2;
      const rx0 = isF ? Math.min(f * 0.45, P.roleCol - P.roleW - 2) : 0;
      rl.forEach((s, q) => row.push(ctx.text(ctx.svg, s, { x: rx0, y: cy + (q - (rl.length - 1) / 2) * rs.size * 1.25, size: rs.size, cls: rs.cls, weight: rs.weight, keep: false })));
      r.cells.forEach((k, j) => {
        const b = { x: colX(j) + gap / 2, y: y + gap / 2, w: cw - gap, h: h - gap };
        const mx = b.x + b.w / 2;
        const ls = P.cellL[i][j];
        const blockH = ls.length * P.lh + f * 0.9;
        const ty = cy - blockH / 2 + P.lh / 2;
        let cls, face = null;
        if (k === null || k === 0) {
          marks.push(ctx.el('rect', { class: 'pm-none', x: b.x + 0.5, y: b.y + 0.5, width: b.w - 1, height: b.h - 1, rx: Math.max(rad, 3) }));
          cls = 'pm-off';
        } else if (isF && k === top) {
          face = ctx.focusFill(ctx.svg, { ...b, r: Math.max(rad, 4) }, { dir: 'x' });
          faces.push(face);
          cls = 'viz-in-label ' + ctx.onClass(face, mx, cy);
        } else {
          marks.push(ctx.el('rect', { class: 'viz-box pm-l' + tone(k) + (isF ? ' is-lift' : ''), x: b.x + 0.5, y: b.y + 0.5, width: b.w - 1, height: b.h - 1, rx: Math.max(rad, 3) }));
          cls = isF ? 'pm-txt is-focus' : 'pm-txt';
        }
        const off = k === null || k === 0;
        const g = ctx.el('g');
        ls.forEach((s, q) => ctx.text(g, s, { x: mx, y: (off ? cy - (ls.length - 1) * P.lh / 2 : ty) + q * P.lh, size: f, cls, weight: off ? 500 : isF ? 700 : cst.weight, anchor: 'middle', keep: false }));
        // 단계 눈금: 1단계부터 k단계까지 채움
        if (!off) {
          const pw = Math.min(f * 1.05, (b.w - f * 1.2) / nPip - 3), pg = Math.max(2, pipH);
          if (pw >= 4) {
            const tw = nPip * pw + (nPip - 1) * pg;
            const py = ty + (ls.length - 1) * P.lh + f * 0.86;
            for (let q = 0; q < nPip; q++) {
              const on = q < k;
              const cl = face ? (on ? 'viz-on-dot' : 'pm-pip-on-off') : on ? 'pm-pip is-on' + (isF ? ' is-focus' : '') : 'pm-pip';
              ctx.el('rect', { class: cl, x: mx - tw / 2 + q * (pw + pg), y: py, width: pw, height: pipH, rx: pipH / 2 }, g);
            }
          }
        }
        row.push(g);
      });
      texts.push(row);
      y += h;
    });
    let moreT = null;
    if (P.moreH) {
      const parts = [];
      if (P.more) parts.push(`외 ${P.more}개`);
      if (moreC) parts.push(`자원 외 ${moreC}개`);
      moreT = ctx.text(ctx.svg, parts.join(' · '), { x: 0, y: y + P.moreS * 1.1, size: P.moreS, cls: 'viz-tick', keep: false });
    }

    ctx.enter(heads, { kind: 'fade', delay: 0, duration: 400 });
    const t0 = ctx.enter(marks, { kind: 'fade', delay: 150, stagger: Math.min(20, 500 / Math.max(1, marks.length)), duration: 360 });
    const t1 = ctx.enter(faces, { kind: 'grow', axis: 'x', delay: Math.max(200, t0 * 0.6), stagger: 90, duration: 420 });
    texts.forEach((row, i) => ctx.enter(row, { kind: 'fade', delay: Math.max(t0, t1) * 0.7 + i * 60, duration: 360 }));
    ctx.enter(moreT, { kind: 'fade', delay: Math.max(t0, t1), duration: 300 });
  }
});
