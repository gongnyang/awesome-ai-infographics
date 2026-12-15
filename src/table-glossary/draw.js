/* table-glossary v2 (12-15 재디자인): 용어가 쌓이는 순서를 왼쪽 가는 줄기와 마디로 잇고,
   용어 + 원어(고정폭) | 뜻 | 측정 예(흰 상자 캡슐) 3단으로 놓음. 강조 용어 칸 하나만 강조 면이고
   그 줄의 측정 예는 띄운 상자. 킷 v1.4 부품만 씀. 외부 코드 없음. */
VIZ.define({
  schema: { terms: { min: 1, row: { term: 'text', original: 'text', gloss: 'text', example: 'text' } } },
  fields: { headers: 'list', focus: 'text?' },
  draw(ctx, d) {
    const { svg, W, H } = ctx;
    if (!d.terms.length) return ctx.empty('표시할 항목 없음');
    const hd = d.headers || [];
    const narrow = W < 560;
    const small = ctx.fs(14), f = ctx.fs(narrow ? 16 : 25), body = ctx.fs(narrow ? 14 : 20);
    const head = small * 2.2;
    const maxRows = Math.max(1, Math.min(8, Math.floor((H - head) / (small * 2.9))));
    const rows = d.terms.slice(0, d.terms.length > maxRows ? maxRows - 1 : maxRows);
    const more = d.terms.length - rows.length;
    const rowH = (H - head - (more ? small * 1.6 : 0)) / rows.length;
    const railX = small * .9;
    const c1 = railX + small * 1.4, c1w = W * (narrow ? .3 : .26);
    const c2 = c1 + c1w + small * .6, c3 = W * (narrow ? .7 : .68), c2w = c3 - c2 - small, c3w = W - c3 - 2;
    const showOrig = rowH >= f * 2.5;

    ctx.text(svg, (hd[0] || '용어') + (hd[1] ? ' · ' + hd[1] : ''), { x: c1, y: head * .45, size: small, cls: 'viz-tick', maxW: c1w });
    ctx.text(svg, hd[2] || '뜻', { x: c2, y: head * .45, size: small, cls: 'viz-tick', maxW: c2w });
    ctx.text(svg, hd[3] || '예', { x: c3, y: head * .45, size: small, cls: 'viz-tick', maxW: c3w });

    // 줄기: 첫 용어에서 마지막 용어까지 가는 선
    const cy = i => head + (i + .5) * rowH;
    const fi = rows.findIndex(t => t.term === d.focus);
    const stemEnd = cy(rows.length - 1);
    const stem = ctx.el('line', { class: 'viz-pipe r4', x1: railX, x2: railX, y1: cy(0), y2: stemEnd });
    let into = null;
    if (fi > 0) {
      into = ctx.el('line', { class: 'viz-pipe', x1: railX, x2: railX, y1: cy(fi - 1), y2: cy(fi), 'stroke-width': 2 });
      into.style.stroke = ctx.focusStroke({ x1: 0, y1: cy(fi - 1), x2: 0, y2: cy(fi) });
    }

    const groups = [stem];
    let focusParts = [];
    rows.forEach((t, i) => {
      const y = cy(i), isF = i === fi;
      const g = ctx.el('g');
      if (isF) {
        const h = Math.min(rowH * .82, f * (showOrig ? 3.2 : 2.1));
        const box = { x: railX - small * .7, y: y - h / 2, w: c1 + c1w - (railX - small * .7), h };
        const face = ctx.focusFill(svg, { ...box, r: 12 }, { dir: 'x' });
        const ty = showOrig ? y - f * .42 : y;
        const a = ctx.text(svg, t.term, { x: c1, y: ty, size: f * 1.08, cls: ctx.onClass(face, c1, ty), weight: 750, maxW: c1w - small * .6 });
        const b = showOrig ? ctx.text(svg, t.original, { x: c1, y: y + f * .66, size: small, cls: 'viz-mono viz-in-sub ' + ctx.onClass(face, c1, y), maxW: c1w - small * .6 }) : null;
        const dot = ctx.el('circle', { class: 'viz-on-dot', cx: railX, cy: y, r: 4 });
        focusParts = [face, a, b, dot].filter(Boolean);
      } else {
        ctx.el('circle', { class: 'viz-node', cx: railX, cy: y, r: small * .42 }, g);
        ctx.el('circle', { class: 'viz-core', cx: railX, cy: y, r: small * .18 }, g);
        const ty = showOrig ? y - f * .42 : y;
        ctx.text(g, t.term, { x: c1, y: ty, size: f, cls: 'viz-label', weight: 700, maxW: c1w });
        if (showOrig) ctx.text(g, t.original, { x: c1, y: y + f * .66, size: small, cls: 'viz-mono viz-tick', maxW: c1w });
      }
      ctx.text(g, t.gloss, { x: c2, y, size: body, cls: 'viz-label', weight: isF ? 650 : 500, maxW: c2w, lines: 2 });
      // 측정 예: 흰 상자 캡슐. 강조 줄만 띄움
      const tw = Math.min(c3w - 2, ctx.measure(t.example, { size: body, weight: 600 }) + small * 1.6);
      const ch = Math.min(rowH * .7, body * 2.1);
      ctx.el('rect', { class: isF ? 'viz-box is-lift' : 'viz-box', x: c3, y: y - ch / 2, width: tw, height: ch, rx: ch / 2 }, g);
      ctx.text(g, t.example, { x: c3 + small * .8, y, size: body, cls: 'viz-label', weight: isF ? 700 : 550, maxW: tw - small * 1.4 });
      groups.push(g);
    });
    if (into) svg.appendChild(into);
    focusParts.forEach(n => svg.appendChild(n));
    if (more) ctx.text(svg, '외 ' + more + '개', { x: W - 2, y: H - small * .6, size: small, cls: 'viz-tick', anchor: 'end' });
    ctx.enter(focusParts.concat(into || []), { kind: 'fade', duration: 440 });
    ctx.enter(groups, { kind: 'fade', delay: 220, stagger: 60, duration: 360, dy: 4 });
  }
});
