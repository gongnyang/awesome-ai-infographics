/* 핵심 정리 상자: 가는 테 옅은 판 위에 종류 표식(흰 고리 안 남색 별빛·체크·시계)과 머리말, 그 아래 큰 한 줄을 판 폭 가득 굵게 흘려 쓰고
   그 가운데 남길 구절(em)만 형광펜처럼 강조 면을 깔아 칠함. 딸린 글은 판 아래 흰 받침 상자 하나에 고리 표식과 함께 단(넓은 판) 또는 줄(좁은 판)로.
   긴 글은 말줄임 없이 줄을 접고 글자를 줄여 넣음. 자리가 모자라면 딸린 글을 뒤에서부터 빼고 머리에 외 n개. 킷 v1.4 */
VIZ.define({
  fields: { lead: 'text', body: 'any?', kind: 'text?', label: 'text?', em: 'text?' },
  draw(ctx, d) {
    const { W, H } = ctx;
    const str = (v) => (typeof v === 'string' ? v.trim() : typeof v === 'number' && Number.isFinite(v) ? String(v) : '');
    const lead = str(d.lead).replace(/\s+/g, ' ');
    if (!lead) return ctx.empty('핵심 한 줄(lead)이 없음');
    const KIND = { insight: '시사점', check: '점검', when: '언제 쓰나' };
    const kind = KIND[d.kind] ? d.kind : 'insight';
    const label = str(d.label) || KIND[kind];
    const bodyAll = (Array.isArray(d.body) ? d.body : d.body !== undefined ? [d.body] : []).map(str).filter(Boolean);
    const rad = parseFloat(ctx.css('--mark-radius')) || 0;

    // 판 안 여백과 머리
    const P = ctx.clamp(Math.min(W, H) * 0.075, 14, 46);
    const iw = W - P * 2;
    const ls = ctx.fs(Math.min(22, Math.max(16, H * 0.044)));
    const headH = ls * 2;
    const gapHL = ctx.clamp(H * 0.035, 8, 22);

    // 큰 한 줄: 강조 구절 경계로 나눈 뒤 어절로 쪼갬(붙은 조사는 줄을 넘기지 않게 한 덩어리)
    const emRaw = str(d.em);
    let a = emRaw ? lead.indexOf(emRaw) : -1, b = -1;
    if (a >= 0) b = a + emRaw.length;
    else {
      const ws = lead.split(' ');
      const tail = ws.slice(-Math.max(1, Math.ceil(ws.length * 0.3))).join(' ');
      a = lead.lastIndexOf(tail); b = a + tail.length;
    }
    const pieces = [];
    let pend = false;
    [[lead.slice(0, a), false], [lead.slice(a, b), true], [lead.slice(b), false]].forEach(([s, em]) => {
      if (!s) return;
      const re = /(\s*)(\S+)/g;
      let m, first = true;
      while ((m = re.exec(s))) {
        pieces.push({ s: m[2], em, sp: pieces.length > 0 && (m[1].length > 0 || (first && pend)) });
        first = false;
      }
      pend = /\s$/.test(s);
    });
    const LST = (L) => ({ size: L, cls: 'viz-in-name', weight: 700 });
    // 줄 나누기: 덩어리(sp 없는 조각끼리) 단위로 넘김. 반환 {rows: [[{s, em, sp}]], h, ok}
    const lineK = 1.32;
    const layoutLead = (L, maxRows) => {
      const st = LST(L), spW = Math.max(L * 0.2, ctx.measure('가 가', st) - ctx.measure('가가', st)), hp = L * 0.16;
      const groups = [];
      pieces.forEach((p) => { if (!p.sp && groups.length) groups[groups.length - 1].push(p); else groups.push([p]); });
      const gw = (g, lineStart) => g.reduce((w, p, i) => w + ctx.measure(p.s, st) + (i && p.em !== g[i - 1].em ? hp * 2 : 0), 0) + (lineStart && g[0].em ? hp : 0) + (g[g.length - 1].em ? hp : 0);
      const rows = [[]];
      let x = 0, ok = true;
      groups.forEach((g) => {
        const row = rows[rows.length - 1];
        const lead0 = row.length ? spW + (g[0].em !== row[row.length - 1].em ? hp : 0) : 0;
        const w = gw(g, !row.length);
        if (row.length && x + lead0 + w > iw) { rows.push([]); x = gw(g, true); rows[rows.length - 1].push(...g); if (x > iw) ok = false; return; }
        x += lead0 + w;
        if (x > iw) ok = false;
        row.push(...g);
      });
      if (maxRows && rows.length > maxRows) ok = false;
      return { rows, h: rows.length * L * lineK, ok, spW, hp, L };
    };

    // 딸린 글: 넓은 판은 단, 좁은 판은 줄
    const cols = W >= 700 ? Math.min(3, Math.max(1, Math.floor(iw / 230))) : 1;
    const cg = ctx.clamp(iw * 0.04, 16, 44);
    let bs = ctx.fs(Math.min(19, Math.max(15, H * 0.038)));
    const bsMin = ctx.fs(14);
    const mi = (s) => s * 1.15;
    const bodyPlan = (items, size) => {
      const st = { size, cls: 'viz-label' }, lh = size * 1.42;
      if (!items.length) return { items, h: 0, size, lh, cols: 1, lines: [] };
      if (cols > 1 && items.length > 1) {
        const n = Math.min(cols, items.length), cw = (iw - cg * (n - 1)) / n;
        const lines = items.slice(0, n).map((s) => ctx.wrap(s, cw - mi(size), st, 99));
        return { items: items.slice(0, n), h: Math.max(...lines.map((l) => l.length)) * lh, size, lh, cols: n, cw, lines };
      }
      const gap = size * 0.55;
      const lines = items.map((s) => ctx.wrap(s, iw - mi(size), st, 99));
      return { items, h: lines.reduce((t, l) => t + l.length * lh, 0) + gap * (items.length - 1), size, lh, cols: 1, cw: iw, lines, gap };
    };
    // 넓은 판 단이 4줄을 넘으면 글자를 줄임
    let bodyItems = bodyAll.slice();
    let bp = bodyPlan(bodyItems, bs);
    while (bp.cols > 1 && Math.max(...bp.lines.map((l) => l.length)) > 4 && bs > bsMin) { bs -= 1; bp = bodyPlan(bodyItems, bs); }
    if (bp.cols > 1) bodyItems = bp.items;

    // 큰 한 줄 크기: 남는 높이에 들어가는 가장 큰 글자. 안 들어가면 딸린 글을 뒤에서부터 뺌
    const Lmax = ctx.fs(Math.min(66, H * 0.15, iw * (W < 700 ? 0.11 : 0.085)));
    const Lmin = ctx.fs(20);
    const gapLB = ctx.clamp(H * 0.07, 12, 40);
    const tp = (z) => ctx.clamp(z * 0.85, 8, 18);
    const fitLead = (room) => {
      for (let L = Lmax; L >= Lmin; L -= 1) {
        const r = layoutLead(L);
        if (r.ok && r.h <= room) return r;
      }
      return null;
    };
    let lay = null;
    for (;;) {
      const room = H - P * 2 - headH - gapHL - (bp.h ? gapLB + bp.h + tp(bp.size) * 2 : 0);
      lay = fitLead(room);
      // 위계: 큰 한 줄이 딸린 글의 1.45배 이상이어야 함. 모자라면 딸린 글을 줄이거나 뺌
      if ((lay && lay.L >= bp.size * 1.45) || !bodyItems.length) break;
      // 먼저 글자를 줄여 보고, 그래도 안 되면 하나 뺌
      if (bp.size > bsMin) { bp = bodyPlan(bodyItems, bp.size - 1); continue; }
      bodyItems = bodyItems.slice(0, -1);
      bp = bodyPlan(bodyItems, bs);
    }
    if (!lay) {
      // 마지막 수단: 가장 작은 글자로 들어가는 줄까지
      const room = H - P * 2 - headH - gapHL;
      const maxRows = Math.max(1, Math.floor(room / (Lmin * lineK)));
      lay = layoutLead(Lmin);
      if (lay.rows.length > maxRows) lay.rows = lay.rows.slice(0, maxRows);
      lay.h = lay.rows.length * Lmin * lineK;
    }
    const hidden = bodyAll.length - bodyItems.length;

    // 판
    const card = ctx.el('rect', { class: 'viz-cap', x: 0.5, y: 0.5, width: W - 1, height: H - 1, rx: Math.max(rad * 2, 14) });

    // 머리: 종류 표식 + 머리말
    const head = ctx.el('g');
    const br = ls * 0.86, bcx = P + br, bcy = P + headH / 2 - ls * 0.1;
    ctx.el('circle', { class: 'viz-node', cx: bcx, cy: bcy, r: br }, head);
    const glyph = ctx.el('g', null, head);
    if (kind === 'check') {
      const s = br * 0.5, pth = ctx.el('path', { class: 'viz-line', d: `M${bcx - s} ${bcy + s * 0.05}L${bcx - s * 0.25} ${bcy + s * 0.75}L${bcx + s} ${bcy - s * 0.65}` }, glyph);
      pth.style.stroke = 'currentColor';
    } else if (kind === 'when') {
      ctx.el('circle', { class: 'viz-outline', cx: bcx, cy: bcy, r: br * 0.56 }, glyph).style.stroke = 'currentColor';
      const h1 = ctx.el('path', { class: 'viz-line', d: `M${bcx} ${bcy - br * 0.34}V${bcy}L${bcx + br * 0.26} ${bcy + br * 0.16}` }, glyph);
      h1.style.stroke = 'currentColor';
    } else {
      const s = br * 0.62, k = s * 0.24;
      ctx.el('path', { d: `M${bcx} ${bcy - s}Q${bcx + k} ${bcy - k} ${bcx + s} ${bcy}Q${bcx + k} ${bcy + k} ${bcx} ${bcy + s}Q${bcx - k} ${bcy + k} ${bcx - s} ${bcy}Q${bcx - k} ${bcy - k} ${bcx} ${bcy - s}Z` }, glyph).style.fill = 'currentColor';
    }
    glyph.style.color = 'var(--ink-ramp-1)';
    glyph.querySelectorAll('.viz-line, .viz-outline').forEach((n) => { n.style.strokeWidth = Math.max(2, br * 0.17) + 'px'; n.style.fill = 'none'; });
    const lx = P + br * 2 + ls * 0.6;
    const moreT = hidden ? `외 ${hidden}개` : '';
    const ts = ctx.fs(14);
    const moreW = moreT ? ctx.measure(moreT, { size: ts, cls: 'viz-tick' }) + ts : 0;
    ctx.text(head, label, { x: lx, y: bcy, size: ls, cls: 'viz-label is-focus', weight: 700, maxW: W - P - lx - moreW, keep: false });
    if (moreT) ctx.text(head, moreT, { x: W - P, y: bcy, size: ts, cls: 'viz-tick', anchor: 'end', keep: false });

    // 큰 한 줄: 조각을 같은 종류끼리 묶어 줄마다 그림. 강조 구절은 글자 뒤에 강조 면
    const L = lay.L, st = LST(L);
    const faces = [], leadTexts = [];
    const y0 = P + headH + gapHL;
    lay.rows.forEach((row, ri) => {
      const base = y0 + ri * L * lineK + L * 0.98;
      const runs = [];
      row.forEach((p, i) => {
        const last = runs[runs.length - 1];
        if (last && last.em === p.em) last.s += (p.sp ? ' ' : '') + p.s;
        else runs.push({ s: p.s, em: p.em, sp: i > 0 && p.sp });
      });
      let x = P;
      runs.forEach((r, k) => {
        if (k) x += (r.sp ? lay.spW : 0) + lay.hp;
        else if (r.em) x += lay.hp;
        const w = Math.min(ctx.measure(r.s, st), W - P - x - (r.em ? lay.hp : 0));
        if (r.em) {
          // 어절마다 따로 써서 빛 면의 밝은 끝 위 어절은 짙은 글자색(onClass)을 받게 함
          const g = ctx.el('g');
          const ws = r.s.split(' ');
          const xs = [];
          let px = x;
          ws.forEach((s, j) => { if (j) px += lay.spW; xs.push(px); px += ctx.measure(s, st); });
          const fw = Math.min(px - x, W - P - x - lay.hp);
          const face = ctx.focusFill(g, { x: x - lay.hp, y: base - L * 0.9, w: fw + lay.hp * 2, h: L * 1.16, r: Math.max(rad, L * 0.12) }, { dir: 'x' });
          ws.forEach((s, j) => {
            const cw = ctx.measure(s, st);
            ctx.text(g, s, { x: xs[j], y: base, size: L, cls: 'viz-in-name ' + ctx.onClass(face, xs[j] + cw / 2, base - L * 0.4), weight: 700, baseline: 'alphabetic', maxW: Math.max(1, x + fw - xs[j]) + 1, keep: false });
          });
          faces.push(g);
          x += fw + lay.hp;
          return;
        } else leadTexts.push(ctx.text(ctx.svg, r.s, { x, y: base, size: L, cls: 'viz-in-name on-bg', weight: 700, baseline: 'alphabetic', maxW: w + 1, keep: false }));
        x += w + (r.em ? lay.hp : 0);
      });
    });

    // 딸린 글: 판 아래에 붙임. 네모 표식 + 접은 글
    const bodyG = [];
    if (bodyItems.length && bp.h) {
      const t = tp(bp.size);
      const by = H - P - bp.h - t + P * 0.35;
      const tray = ctx.el('rect', { class: 'viz-box', x: P - t, y: by - t, width: iw + t * 2, height: bp.h + t * 2, rx: 12 });
      bodyG.push(tray);
      const nr = bp.size * 0.24;
      const put = (lines, x, y) => {
        const g = ctx.el('g');
        ctx.el('circle', { class: 'viz-node', cx: x + nr + 1, cy: y + bp.lh / 2, r: nr }, g);
        ctx.el('circle', { class: 'viz-core', cx: x + nr + 1, cy: y + bp.lh / 2, r: nr * 0.42 }, g);
        lines.forEach((s, j) => ctx.text(g, s, { x: x + mi(bp.size), y: y + bp.lh * (j + 0.5), size: bp.size, cls: 'viz-label', keep: false }));
        bodyG.push(g);
      };
      if (bp.cols > 1) bp.lines.forEach((ln, i) => put(ln, P + i * (bp.cw + cg), by));
      else {
        let y = by;
        bp.lines.forEach((ln) => { put(ln, P, y); y += ln.length * bp.lh + bp.gap; });
      }
    }

    ctx.enter(card, { kind: 'fade', delay: 0, duration: 360 });
    ctx.enter(head, { kind: 'fade', delay: 80, duration: 360 });
    const t1 = ctx.enter(leadTexts, { kind: 'fade', dy: 8, delay: 160, stagger: Math.min(60, 500 / Math.max(1, leadTexts.length)), duration: 420 });
    ctx.enter(faces, { kind: 'grow', axis: 'x', delay: Math.max(260, t1 - 250), stagger: 120, duration: 520 });
    ctx.enter(bodyG, { kind: 'fade', dy: 6, delay: Math.max(400, t1), stagger: 90, duration: 380 });
  }
});
