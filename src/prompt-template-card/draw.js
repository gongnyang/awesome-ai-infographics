/* 빈칸이 든 프롬프트 틀: 왼쪽 흰 판(가는 테)에 틀 글을 그대로 흘려 쓰고 [자리]는 점선 칩으로 갈라 고정 글과 채울 자리가 구별되게 함.
   강조 자리 칩은 옅은 강조 면, 오른쪽 말풍선(강조 면)이 그 칩을 가리키며 채운 예 값을 크게 넣음. 다른 자리의 채운 값은 말풍선 아래 줄.
   말풍선 강조 면은 글 높이만큼(이름 1줄 + 값 1-2줄, 판 넓이의 6분의 1 이하), 다른 값 줄은 흰 면에 줄을 접어 끝까지.
   판이 작으면 자리 없는 줄부터 빼고 머리에 외 n줄. 킷 v1.4 */
VIZ.define({
  fields: { lines: 'list', example: 'any?', no: 'text?', name: 'text?' },
  draw(ctx, d) {
    const { W, H } = ctx;
    let fz = ctx.fs(18);
    const ts = ctx.fs(14), hs = ctx.fs(19);
    const rad = parseFloat(ctx.css('--mark-radius')) || 0;
    const ex = d.example && typeof d.example === 'object' && !Array.isArray(d.example) ? d.example : {};
    const exOf = (k) => (typeof ex[k] === 'string' && ex[k].trim() ? ex[k].trim() : typeof ex[k] === 'number' && Number.isFinite(ex[k]) ? String(ex[k]) : '');

    // 틀 줄 → 조각(글 어절, 자리)
    const SLOT = /\[([^\[\]]{1,40})\]/g;
    const src = d.lines.map((l) => (typeof l === 'string' ? l : typeof l === 'number' && Number.isFinite(l) ? String(l) : ''));
    const slots = [];
    const parsed = src.map((line) => {
      const toks = [];
      let at = 0, m;
      SLOT.lastIndex = 0;
      const pushText = (s) => s.split(/\s+/).forEach((w, i, arr) => { if (w) toks.push({ t: 'w', s: w, sp: i > 0 || /^\s/.test(s) }); });
      while ((m = SLOT.exec(line))) {
        if (m.index > at) pushText(line.slice(at, m.index));
        const nm = m[1].trim();
        toks.push({ t: 's', s: nm, sp: m.index > 0 && /\s/.test(line[m.index - 1]) });
        if (!slots.includes(nm)) slots.push(nm);
        at = m.index + m[0].length;
      }
      if (at < line.length) pushText(line.slice(at));
      return { toks, blank: !line.trim(), hasSlot: toks.some((k) => k.t === 's') };
    });
    if (!slots.length) return ctx.empty('채울 자리 [ ]가 없음');
    let F = d.focus !== undefined && slots.includes(String(d.focus)) ? String(d.focus) : null;
    if (!F) F = slots.find((s) => exOf(s)) || slots[0];

    // 판 나누기
    const gapX = ctx.clamp(W * 0.04, 22, 52);
    const cw = Math.round(W * 0.57), bx = cw + gapX, bw = W - bx;
    const cp = ctx.clamp(W * 0.022, 14, 28);
    const maxW = cw - cp * 2;
    const fMin = ctx.fs(18), fMax = Math.max(fMin, Math.round(Math.min(28, H * 0.06)));
    const hn = ctx.fs(Math.max(19, fMax)), hk = ctx.fs(Math.max(14, fMax * 0.72));
    const headH = hn * 2;
    const avail = H - headH - cp * 1.2;
    let lh, chipH, chipPad, spW, blankH;
    const chipW = (s) => ctx.measure(s, { size: fz, cls: 'viz-in-label', weight: 650 }) + chipPad * 2;
    const wordW = (s) => ctx.measure(s, { size: fz, cls: 'viz-in-label' });
    // 줄마다 시각 행으로 나눔(글자 크기 f 기준)
    const layout = (f) => {
      fz = f; lh = fz * 1.85; chipH = fz * 1.45; chipPad = fz * 0.45; spW = fz * 0.3; blankH = lh * 0.45;
      parsed.forEach((p) => {
        const rows = [[]];
        let x = 0;
        p.toks.forEach((k) => {
          const w = k.t === 's' ? Math.min(chipW(k.s), maxW) : Math.min(wordW(k.s), maxW);
          const gap = rows[rows.length - 1].length && k.sp ? spW : (rows[rows.length - 1].length ? 1 : 0);
          if (x + gap + w > maxW && rows[rows.length - 1].length) { rows.push([]); x = 0; }
          const g2 = rows[rows.length - 1].length ? gap : 0;
          rows[rows.length - 1].push({ ...k, x: x + g2, w });
          x += g2 + w;
        });
        p.rows = p.blank ? [] : rows;
        p.h = p.blank ? blankH : rows.length * lh;
      });
      return parsed.reduce((a, p) => a + p.h, 0);
    };
    // 판이 남으면 글자를 키워 판 아래가 비지 않게(최대 판 높이의 6%·28px)
    let f = fMax;
    while (f > fMin && layout(f) > avail) f -= 1;
    if (f !== fz || lh === undefined) layout(f);

    // 자리가 모자라면: 빈 줄 → 자리 없는 줄 → 강조 아닌 자리 줄 순으로 뒤에서부터 뺌
    const keep = parsed.map(() => true);
    const total = () => parsed.reduce((a, p, i) => a + (keep[i] ? p.h : 0), 0);
    const passes = [(p) => p.blank, (p) => !p.hasSlot, (p) => !p.toks.some((k) => k.t === 's' && k.s === F)];
    passes.forEach((cond) => { for (let i = parsed.length - 1; i >= 0 && total() > avail; i--) if (keep[i] && cond(parsed[i])) keep[i] = false; });
    // 남은 빈 줄이 맨 앞·맨 뒤면 뺌
    while (keep.indexOf(true) >= 0 && parsed[keep.indexOf(true)].blank) keep[keep.indexOf(true)] = false;
    const hiddenLines = parsed.filter((p, i) => !keep[i] && !p.blank).length;

    // 판(카드) 바탕
    const card = ctx.el('rect', { class: 'viz-box', x: 0.5, y: 0.5, width: cw - 1, height: H - 1, rx: Math.max(rad * 2, 6) });
    const head = ctx.el('g');
    const noT = d.no ? String(d.no) : '';
    let hx = cp;
    if (noT) {
      const t = ctx.text(head, noT, { x: hx, y: cp * 0.5 + hn * 0.75, size: hk, cls: 'viz-tick', weight: 600, maxW: maxW * 0.35, keep: false });
      hx += t.vizW + hk * 0.7;
    }
    const moreT = hiddenLines ? `외 ${hiddenLines}줄` : '';
    const moreW = moreT ? ctx.measure(moreT, { size: ts, cls: 'viz-tick' }) + ts : 0;
    if (d.name) ctx.text(head, String(d.name), { x: hx, y: cp * 0.5 + hn * 0.75, size: hn, cls: 'viz-label is-focus', weight: 700, maxW: cw - cp - hx - moreW, keep: false });
    if (moreT) ctx.text(head, moreT, { x: cw - cp, y: cp * 0.5 + hn * 0.75, size: ts, cls: 'viz-tick', anchor: 'end', keep: false });

    // 틀 글: 고정 글은 바탕 글자, 자리는 점선 칩(강조 자리는 옅은 강조 면)
    const fixed = [], chips = [];
    let y = headH + cp * 0.5, focusChip = null, soft = null;
    parsed.forEach((p, i) => {
      if (!keep[i]) return;
      if (p.blank) { y += blankH; return; }
      p.rows.forEach((row) => {
        if (y + lh > H + 0.5) return;
        const cy = y + lh / 2;
        let run = null;
        const flush = () => { if (run) { fixed.push(ctx.text(ctx.svg, run.s, { x: cp + run.x, y: cy, size: fz, cls: 'viz-in-label on-bg', maxW: maxW - run.x + 1, keep: false })); run = null; } };
        row.forEach((k) => {
          if (k.t === 'w') {
            if (run) run.s += (k.sp ? ' ' : '') + k.s; else run = { s: k.s, x: k.x };
            return;
          }
          flush();
          const g = ctx.el('g'), isF = k.s === F;
          const box = { x: cp + k.x, y: cy - chipH / 2, w: k.w, h: chipH, r: Math.max(rad, chipH * 0.22) };
          let cls = 'viz-value';
          if (isF && !focusChip) {
            soft = ctx.focusFill(g, box, { soft: true });
            cls = 'viz-in-label ' + ctx.onClass(soft);
            focusChip = box;
          }
          ctx.el('rect', { class: 'viz-outline is-plan', x: box.x, y: box.y, width: box.w, height: box.h, rx: box.r }, g);
          ctx.text(g, k.s, { x: box.x + chipPad, y: cy, size: fz, cls, weight: 650, maxW: box.w - chipPad * 2 + 1, keep: false });
          chips.push(g);
        });
        flush();
        y += lh;
      });
    });

    // 말풍선: 오른쪽 위, 왼쪽 꼬리가 강조 칩 높이를 가리킴. 강조 면은 판 넓이의 4분의 1 이하
    // 다른 자리의 채운 값은 말풍선 아래 흰 면 줄(자리 이름 위, 값은 줄을 접어 끝까지)
    const others = slots.filter((s) => s !== F && exOf(s));
    const vz = ctx.fs(Math.min(fz, 19)), p2 = ctx.clamp(bw * 0.05, 10, 18), rowGap = ctx.clamp(H * 0.022, 6, 12);
    const rowNeed = (s, cap) => {
      const L = ctx.wrap(exOf(s), bw - p2 * 2, { size: vz, cls: 'viz-label is-focus', weight: 650 }, cap).length;
      return { L, h: p2 * 1.4 + ts * 1.25 + L * vz * 1.3 };
    };
    // 말풍선 높이는 글 높이만큼: 이름 1줄 + 채운 값(1-2줄). 넓이는 판의 6분의 1 이하
    const val = exOf(F);
    const lab = d.exampleLabel ? String(d.exampleLabel) : '채운 예';
    const bp = ctx.clamp(bw * 0.06, 12, 22);
    const big0 = val || `[${F}]`;
    const fitN = (txt, cap) => {
      let N = cap, ls2 = [txt];
      const wOk = () => Math.max(...ls2.map((q) => ctx.measure(q, { size: N, cls: 'viz-num' }))) <= bw - bp * 2 && !ls2.some((q) => /…$/.test(q));
      while (N > ctx.fs(20) && !wOk()) N -= 1;
      if (wOk() && N >= ctx.fs(30)) return { N, ls2 };
      N = cap; ls2 = ctx.wrap(txt, bw - bp * 2, { size: N, cls: 'viz-num' }, 2);
      while (N > ctx.fs(20) && !wOk()) { N -= 1; ls2 = ctx.wrap(txt, bw - bp * 2, { size: N, cls: 'viz-num' }, 2); }
      return { N, ls2 };
    };
    const capN = Math.min(ctx.num(64), Math.max(ctx.fs(24), H * 0.13));
    let { N: bN, ls2: bLines } = fitN(big0, capN);
    const lsz = ctx.fs(Math.max(15, Math.min(19, bN * 0.36)));
    const bhOf = (N, L) => bp * 2 + lsz * 1.5 + N * 0.95 + (L - 1) * N * 1.12 + N * 0.12;
    let bh = bhOf(bN, bLines.length);
    while (bw * bh > (W * H) / 6 && bN > ctx.fs(20)) { bN -= 1; bLines = fitN(big0, bN).ls2; bh = bhOf(bN, bLines.length); }
    let nList = others.length, rowsP = others.map((s) => rowNeed(s, 3));
    const listH = (n) => rowsP.slice(0, n).reduce((a, p) => a + p.h + rowGap, 0);
    if (H - bh - listH(nList) < 0) rowsP = others.map((s) => rowNeed(s, 2));
    if (H - bh - listH(nList) < 0) rowsP = others.map((s) => rowNeed(s, 1));
    while (nList > 0 && H - bh - listH(nList) < 0) nList--;
    const listMore = others.length - nList;
    // 남는 높이는 아래 줄마다 고르게 더 줌(판 아래가 비지 않게)
    const r = Math.max(rad * 2, 8);
    const tipY = focusChip ? focusChip.y + focusChip.h / 2 : bh / 2;
    // 말풍선 위치: 꼬리가 강조 칩 높이에 닿게 세로로 옮김(아래 줄이 들어갈 자리는 남김)
    const by = ctx.clamp(tipY - bh / 2, 0, Math.max(0, H - bh - listH(nList)));
    const nh = ctx.clamp(bh * 0.08, 6, 12);
    const yb1 = ctx.clamp(tipY - nh, by + r, by + bh - r - nh * 2), yb2 = yb1 + nh * 2;
    const tipX = cw + Math.min(6, gapX * 0.2), tipY2 = ctx.clamp(tipY, by + r, by + bh - r);
    const dPath = `M${bx + r} ${by}H${bx + bw - r}Q${bx + bw} ${by} ${bx + bw} ${by + r}V${by + bh - r}Q${bx + bw} ${by + bh} ${bx + bw - r} ${by + bh}`
      + `H${bx + r}Q${bx} ${by + bh} ${bx} ${by + bh - r}V${yb2}L${tipX} ${tipY2}L${bx} ${yb1}V${by + r}Q${bx} ${by} ${bx + r} ${by}Z`;
    const face = ctx.focusFill(ctx.svg, { d: dPath }, { dir: 'x' });
    const res = null, big = ctx.el('g');
    {
      const yL = by + bp + lsz * 0.95;
      ctx.text(big, lab, { x: bx + bp, y: yL, size: lsz, cls: 'viz-in-name ' + ctx.onClass(face, bx + bp, yL), weight: 650, maxW: bw - bp * 2, baseline: 'alphabetic', keep: false });
      const y0 = yL + lsz * 0.55 + bN * 0.95;
      bLines.forEach((q, k) => ctx.text(big, q, { x: bx + bp, y: y0 + k * bN * 1.12, size: bN, cls: 'viz-num ' + ctx.onClass(face, bx + bp, y0), baseline: 'alphabetic', keep: false }));
    }
    // 아래 줄은 말풍선 아래부터(말풍선이 내려가 위가 비면 위에도)
    const listTop = by + bh;
    const extra = nList ? Math.max(0, H - listTop - listH(nList)) / nList : 0;

    const list = [];
    let ry = listTop + rowGap;
    others.slice(0, nList).forEach((s, i) => {
      const rp = rowsP[i], h = rp.h + extra, g = ctx.el('g');
      ctx.el('rect', { class: 'viz-box', x: bx + 0.5, y: ry + 0.5, width: bw - 1, height: h - 1, rx: Math.max(rad * 1.5, 6) }, g);
      const top = ry + (h - rp.h) / 2 + p2 * 0.7;
      ctx.text(g, `[${s}]`, { x: bx + p2, y: top + ts * 0.5, size: ts, cls: 'viz-tick', maxW: bw - p2 * 2, keep: false });
      ctx.text(g, exOf(s), { x: bx + p2, y: top + ts * 1.25 + vz * 0.95, size: vz, cls: 'viz-label is-focus', weight: 650, maxW: bw - p2 * 2, lines: rp.L, lineHeight: 1.3, baseline: 'alphabetic', keep: false });
      list.push(g);
      ry += h + rowGap;
    });
    if (listMore && nList) list.push(ctx.text(ctx.svg, `외 ${listMore}개`, { x: bx + bw - p2, y: listTop + rowGap + p2 * 0.7 + ts * 0.5, size: ts, cls: 'viz-tick', anchor: 'end', keep: false }));

    ctx.enter([card, head], { kind: 'fade', delay: 0, duration: 380 });
    const t1 = ctx.enter(fixed, { kind: 'fade', delay: 120, stagger: Math.min(40, 600 / Math.max(1, fixed.length)), duration: 360 });
    ctx.enter(chips, { kind: 'fade', dy: 6, delay: Math.max(200, t1 - 400), stagger: 80, duration: 360 });
    const t2 = ctx.enter(face, { kind: 'fade', delay: Math.max(300, t1 - 200), duration: 520 });
    ctx.enter([res && res.g, big].filter(Boolean), { kind: 'fade', dy: 8, delay: t2 - 200, duration: 420 });
    ctx.enter(list, { kind: 'fade', delay: t2, stagger: 90, duration: 360 });
  }
});
