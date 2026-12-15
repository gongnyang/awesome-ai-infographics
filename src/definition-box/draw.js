/* 용어 정의 상자: 사전 표제어처럼 위에 종류·번호, 그 아래 정의하는 용어를 글자 폭만 한 납작한 강조 판에 크게 세우고
   원어는 판 옆에 고정폭 글꼴로. 그 아래 풀이 글을 판 폭 가득 읽기 크기로 흘려 쓰고, 맨 아래 흰 상자 하나에
   함께 볼 용어를 고리 표식 + 이름 + 풀이 줄로 담아 용어 → 풀이 → 곁 용어의 위계를 만듦.
   긴 글은 말줄임 없이 줄을 접고 글자를 줄임. 자리가 모자라면 함께 볼 용어를 뒤에서부터 빼고 외 n개. 킷 v1.4 */
VIZ.define({
  schema: { related: { min: 0, max: 4, row: { term: 'text' } } },
  fields: { term: 'text', body: 'text', kind: 'text?', no: 'text|num?', termEn: 'text?' },
  draw(ctx, d) {
    const { W, H } = ctx;
    const str = (v) => (typeof v === 'string' ? v.trim().replace(/\s+/g, ' ') : typeof v === 'number' && Number.isFinite(v) ? String(v) : '');
    const term = str(d.term), body = str(d.body);
    if (!term || !body) return ctx.empty('용어(term)와 풀이(body)가 필요함');
    const kind = str(d.kind) || '정의';
    const tag = [kind, str(d.no)].filter(Boolean).join(' ');
    const en = str(d.termEn);
    const relAll = (d.related || []).map((r) => ({ term: str(r.term), gloss: str(r.gloss) })).filter((r) => r.term);
    const more = (ctx.more && ctx.more.related) || 0;

    // 글을 폭에 접어 높이 안에 드는 가장 큰 글자를 찾음(말줄임 없음)
    const fit = (s, w, room, max, min, o) => {
      for (let z = Math.floor(max); z >= min; z -= 1) {
        const st = { size: z, cls: o.cls, weight: o.weight };
        if (o.words && s.split(' ').some((x) => ctx.measure(x, st) > w)) continue;
        const ls = ctx.wrap(s, w, st, 99);
        const h = ls.length * z * o.lh;
        if (h <= room && (!o.maxLines || ls.length <= o.maxLines)) return { size: z, lines: ls, h };
      }
      return null;
    };
    const lastResort = (s, w, room, z, o) => {
      const n = Math.max(1, Math.floor(room / (z * o.lh)));
      const ls = ctx.wrap(s, w, { size: z, cls: o.cls, weight: o.weight }, n);
      return { size: z, lines: ls, h: ls.length * z * o.lh };
    };

    // 머리: 종류·번호
    const capS = ctx.fs(14);
    const tagS = ctx.fs(Math.min(18, Math.max(14, H * 0.034)));
    const tagH = tag ? tagS * 1.7 : 0;

    // 표제어 판: 글자 폭만 한 납작한 강조 판. 판 높이는 글자의 1.5배
    const tMax = ctx.clamp(Math.min(H * 0.13, W * 0.085), ctx.fs(24), ctx.num(68));
    const enS = ctx.fs(Math.min(18, Math.max(14, H * 0.036)));
    const tst = (z) => ({ size: z, cls: 'viz-in-name', weight: 700 });
    let tS = tMax;
    const padX = (z) => z * 0.42;
    const enW = en ? ctx.measure(en, { size: enS, cls: 'viz-mono' }) + enS : 0;
    // 넓은 판은 원어를 판 옆에, 좁으면 판 아래
    while (tS > ctx.fs(20) && ctx.measure(term, tst(tS)) + padX(tS) * 2 > W - 2) tS -= 1;
    const plateW = Math.min(W - 2, ctx.measure(term, tst(tS)) + padX(tS) * 2);
    const enSide = en && plateW + enW + enS <= W;
    const plateH = tS * 1.5;
    const headH = tagH + plateH + (en && !enSide ? enS * 1.7 : 0);

    // 함께 볼 용어 상자
    const rs = ctx.fs(Math.min(18, Math.max(15, H * 0.036)));
    const bp = ctx.clamp(rs * 0.9, 10, 18);
    const nr = ctx.clamp(rs * 0.3, 4, 6);
    const relPlan = (rows) => {
      if (!rows.length) return { rows, h: 0 };
      const st = { size: rs, cls: 'viz-label is-focus', weight: 650 };
      const tw = Math.min(Math.max(...rows.map((r) => ctx.measure(r.term, st))), W * 0.3);
      const gx = bp + nr * 2 + rs * 0.6 + tw + rs;
      const gw = W - gx - bp;
      const lay = rows.map((r) => {
        const gl = r.gloss && gw > rs * 4 ? ctx.wrap(r.gloss, gw, { size: rs, cls: 'viz-label' }, 2) : [];
        return { ...r, gl, h: Math.max(rs * 1.5, gl.length * rs * 1.35) };
      });
      const rg = rs * 0.55;
      return { rows: lay, tw, gx, rg, h: bp * 2 + capS * 1.6 + lay.reduce((t, r) => t + r.h, 0) + rg * (lay.length - 1) };
    };

    // 풀이 글: 남는 높이에 드는 가장 큰 글자(함께 볼 용어를 하나씩 빼며 찾음)
    const gapHB = ctx.clamp(H * 0.045, 10, 28);
    const gapBR = ctx.clamp(H * 0.05, 10, 30);
    const bMax = ctx.fs(Math.min(32, Math.max(18, H * 0.062)));
    const bMin = ctx.fs(15);
    const bo = { cls: 'viz-label is-focus', weight: 500, lh: 1.5 };
    let relRows = relAll.slice(), rp = relPlan(relRows), bf = null;
    for (;;) {
      const room = H - headH - gapHB - (rp.h ? rp.h + gapBR : 0);
      bf = room > 0 ? fit(body, W, room, bMax, bMin, bo) : null;
      if (bf || !relRows.length) break;
      relRows = relRows.slice(0, -1);
      rp = relPlan(relRows);
    }
    if (!bf) bf = lastResort(body, W, H - headH - gapHB, bMin, bo);
    const hidden = relAll.length - relRows.length + more;

    // 세로 배치: 머리·풀이는 위에서, 함께 볼 용어는 판 아래에 붙임. 사이 남는 높이는 풀이 앞뒤로 나눔
    const used = headH + gapHB + bf.h + (rp.h ? gapBR + rp.h : 0);
    const spare = Math.max(0, H - used);
    const topOff = rp.h ? spare * 0.25 : spare * 0.35;

    // 머리
    const headG = ctx.el('g');
    if (tag) ctx.text(headG, tag, { x: 0, y: topOff + tagS * 0.62, size: tagS, cls: 'viz-label', weight: 650, maxW: W, keep: false });
    const py = topOff + tagH;
    const plate = { x: 0, y: py, w: plateW, h: plateH };
    const faceG = ctx.el('g');
    const fill = ctx.focusFill(faceG, { ...plate, r: Math.min(12, plateH * 0.2) }, { dir: 'x' });
    const termT = ctx.text(faceG, term, { x: padX(tS), y: py + plateH / 2 + tS * 0.03, size: tS, cls: 'viz-in-name ' + ctx.onClass(fill, padX(tS) + 10, py + plateH / 2), weight: 700, maxW: plateW - padX(tS) * 2 + 1, keep: false });
    let enT = null;
    if (en) {
      enT = enSide
        ? ctx.text(headG, en, { x: plateW + enS * 0.9, y: py + plateH / 2, size: enS, cls: 'viz-tick viz-mono', maxW: W - plateW - enS, keep: false })
        : ctx.text(headG, en, { x: 0, y: py + plateH + enS * 0.95, size: enS, cls: 'viz-tick viz-mono', maxW: W, keep: false });
    }

    // 풀이 글
    const by = topOff + headH + gapHB + (rp.h ? spare * 0.35 : 0);
    const bodyG = ctx.el('g');
    bf.lines.forEach((s, i) => ctx.text(bodyG, s, { x: 0, y: by + bf.size * (1.5 * i + 1.08), size: bf.size, cls: 'viz-label is-focus', weight: 500, baseline: 'alphabetic', maxW: W + 1, keep: false }));

    // 함께 볼 용어: 흰 상자 하나에 줄로
    const relG = [];
    if (rp.rows.length) {
      const y0 = H - rp.h;
      const box = ctx.el('g');
      ctx.el('rect', { class: 'viz-box', x: 0.5, y: y0, width: W - 1, height: rp.h - 0.5, rx: 12 }, box);
      ctx.text(box, '함께 볼 용어', { x: bp, y: y0 + bp + capS * 0.6, size: capS, cls: 'viz-tick', weight: 600, maxW: W * 0.6, keep: false });
      if (hidden) ctx.text(box, `외 ${hidden}개`, { x: W - bp, y: y0 + bp + capS * 0.6, size: capS, cls: 'viz-tick', anchor: 'end', keep: false });
      relG.push(box);
      let y = y0 + bp + capS * 1.6;
      rp.rows.forEach((r) => {
        const g = ctx.el('g');
        const cy = y + r.h / 2;
        ctx.el('circle', { class: 'viz-node', cx: bp + nr, cy, r: nr }, g);
        ctx.el('circle', { class: 'viz-core', cx: bp + nr, cy, r: nr * 0.42 }, g);
        ctx.text(g, r.term, { x: bp + nr * 2 + rs * 0.6, y: cy, size: rs, cls: 'viz-label is-focus', weight: 650, maxW: rp.tw + 1, keep: false });
        r.gl.forEach((s, k) => ctx.text(g, s, { x: rp.gx, y: cy + (k - (r.gl.length - 1) / 2) * rs * 1.35, size: rs, cls: 'viz-label', keep: false }));
        relG.push(g);
        y += r.h + rp.rg;
      });
    } else if (hidden) relG.push(ctx.text(ctx.svg, `함께 볼 용어 ${hidden}개`, { x: W, y: H - capS * 0.6, size: capS, cls: 'viz-tick', anchor: 'end', keep: false }));

    const t1 = ctx.enter(fill, { kind: 'grow', axis: 'x', delay: 0, duration: 480 });
    ctx.enter([termT, headG], { kind: 'fade', dy: 6, delay: Math.max(0, t1 - 260), duration: 420 });
    const t2 = ctx.enter(bodyG, { kind: 'fade', dy: 6, delay: Math.max(120, t1 - 120), duration: 420 });
    ctx.enter(relG, { kind: 'fade', dy: 6, delay: Math.max(200, t2 - 200), stagger: 90, duration: 360 });
  }
});
