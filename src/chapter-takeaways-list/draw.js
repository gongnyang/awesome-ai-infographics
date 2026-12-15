/* 장 요점 목록: 머리 띠 없이 작은 머리말 한 줄 아래 요점을 줄마다 동그란 표식(흰 고리 + 남색 심)과 글로 쌓음.
   가장 먼저 가져갈 요점 한 줄만 표식을 강조 면 원(안에 체크)으로 키우고, 그 줄 글을 굵고 크게 써 옅은 강조 면 위에 올림.
   긴 요점은 말줄임 없이 줄을 접고, 판이 남으면 줄 사이를 넓혀 판 높이를 채움. 자리가 모자라면 글자를 줄이고
   그래도 안 되면 강조 줄을 남기고 뒤에서부터 빼고 끝에 외 n개. 킷 v1.4 */
VIZ.define({
  fields: { items: 'list', label: 'text?', focus: 'any?' },
  draw(ctx, d) {
    const { W, H } = ctx;
    if (W < 200 || H < 120) return ctx.empty('그릴 자리가 너무 좁음');
    const str = (v) => (typeof v === 'string' ? v.trim().replace(/\s+/g, ' ') : typeof v === 'number' && Number.isFinite(v) ? String(v) : (v && typeof v === 'object' && typeof v.text === 'string' ? v.text.trim().replace(/\s+/g, ' ') : ''));
    const all = (Array.isArray(d.items) ? d.items : []).map(str).filter(Boolean);
    if (!all.length) return ctx.empty('요점(items)이 없음');
    const label = d.label === undefined ? '이 장의 요점' : str(d.label);

    // 강조 줄: focus(순서 번호 | 글 그대로), 없으면 첫 요점
    let fi = 0;
    if (typeof d.focus === 'number' && Number.isInteger(d.focus) && d.focus >= 0 && d.focus < all.length) fi = d.focus;
    else if (typeof d.focus === 'string') { const k = all.indexOf(str(d.focus)); if (k >= 0) fi = k; }

    const P = ctx.clamp(Math.min(W, H) * 0.05, 6, 28);
    const ls = ctx.fs(Math.min(17, Math.max(14, H * 0.034)));
    const headH = label ? ls * 2.1 : 0;
    const availH = H - headH - P * 0.4;

    // 글자 크기를 큰 쪽부터 줄이며 들어가는 배치를 찾음. 강조 줄은 1.18배 굵게
    const plan = (size, items, fIdx) => {
      const fz = Math.round(size * 1.14);
      const mr = size * 0.5, fr = fz * 1.05;
      const gutter = fr * 2 + fz * 0.65;
      const tw = W - P * 2 - gutter - fz * 0.8;
      const rows = items.map((s, i) => {
        const isF = i === fIdx, z = isF ? fz : size;
        const st = { size: z, cls: 'viz-label', weight: isF ? 750 : 500 };
        let lines = ctx.wrap(s, tw, st, 4);
        // 줄 길이 고르기: 같은 줄 수로 더 좁게 접어 마지막 줄에 한 어절만 남지 않게
        if (lines.length > 1) {
          const even = ctx.wrap(s, Math.min(tw, ctx.measure(s, st) / lines.length * 1.06 + z), st, 4);
          if (even.length === lines.length) lines = even;
        }
        const lh = z * 1.38;
        return { s, isF, z, lines, lh, h: lines.length * lh + (isF ? fz * 0.6 : 0), st };
      });
      const textH = rows.reduce((a, r) => a + r.h, 0);
      const minGap = size * 0.7;
      const ok = rows.every((r) => r.lines.join(' ').replace(/\s/g, '') === r.s.replace(/\s/g, '')) && textH + minGap * (rows.length - 1) <= availH;
      return { size, fz, mr, fr, gutter, tw, rows, textH, ok };
    };
    const maxS = ctx.fs(Math.min(26, Math.max(16, H * 0.05))), minS = ctx.fs(14);
    let items = all.slice(), fIdx = fi, p = null, dropped = 0;
    for (;;) {
      for (let s = maxS; s >= minS; s -= 1) { p = plan(s, items, fIdx); if (p.ok) break; }
      if (p.ok || items.length <= 1) break;
      // 강조 줄을 남기고 뒤에서부터 뺌
      const k = items.length - 1 === fIdx ? items.length - 2 : items.length - 1;
      items.splice(k, 1); if (k < fIdx) fIdx -= 1; dropped += 1;
    }
    const more = dropped ? `외 ${dropped}개` : '';

    // 세로: 남는 자리는 줄 사이로 나눠 판을 채움(너무 벌어지면 위아래 여백으로)
    const n = p.rows.length;
    const moreH = more ? ls * 1.6 : 0;
    const free = availH - moreH - p.textH;
    const gap = n > 1 ? ctx.clamp(free / (n - 1 + 0.6), p.size * 0.7, p.size * 2.6) : 0;
    const used = p.textH + gap * (n - 1);
    let y = headH + Math.max(0, (availH - moreH - used) / 2);

    const svg = ctx.svg;
    const back = [], marks = [], texts = [];
    let face = null, soft = null, check = null;
    if (label) texts.push(ctx.text(svg, label, { x: P, y: ls * 0.8, size: ls, cls: 'viz-label', weight: 700, maxW: W - P * 2, keep: false }));

    const mx = P + p.fr;
    const tx = P + p.gutter;
    p.rows.forEach((r) => {
      if (r.isF) {
        // 옅은 강조 면: 표식부터 글 끝까지, 글 둘레만
        const pad = r.z * 0.45;
        const wMax = Math.max(...r.lines.map((s) => ctx.measure(s, r.st)));
        const bx = P - Math.min(P, r.z * 0.35), by = y;
        const bw = Math.min(W - bx - 2, tx - bx + wMax + r.z * 0.9), bh = r.h;
        soft = ctx.focusFill(svg, { x: bx, y: by, w: bw, h: bh, r: Math.min(bh / 2, r.z * 1.1) }, { soft: true, dir: 'x' });
        back.push(soft);
        const cy = by + bh / 2;
        face = ctx.focusFill(svg, { d: `M${mx - p.fr} ${cy}a${p.fr} ${p.fr} 0 1 0 ${p.fr * 2} 0a${p.fr} ${p.fr} 0 1 0 ${-p.fr * 2} 0Z` }, { dir: 'y' });
        const k = p.fr * 0.42;
        check = ctx.el('path', { class: 'viz-on-line', d: `M${mx - k} ${cy + k * 0.05}L${mx - k * 0.25} ${cy + k * 0.72}L${mx + k * 1.05} ${cy - k * 0.72}` });
        check.style.strokeOpacity = '1'; check.style.strokeWidth = `${Math.max(2, p.fr * 0.16)}px`;
        check.style.strokeLinecap = 'round'; check.style.strokeLinejoin = 'round';
        const ty0 = cy - (r.lines.length * r.lh) / 2 + r.lh / 2;
        r.lines.forEach((s, j) => texts.push(ctx.text(svg, s, { x: tx, y: ty0 + j * r.lh, size: r.z, cls: ctx.onClass(soft, tx, ty0), weight: 750, keep: false })));
      } else {
        const cy = y + r.lh / 2;
        const g = ctx.el('g');
        ctx.el('circle', { class: 'viz-node', cx: mx, cy, r: p.mr }, g);
        ctx.el('circle', { class: 'viz-core', cx: mx, cy, r: p.mr * 0.42 }, g);
        marks.push(g);
        r.lines.forEach((s, j) => texts.push(ctx.text(svg, s, { x: tx, y: cy + j * r.lh, size: r.z, cls: 'viz-label', weight: 500, keep: false })));
      }
      y += r.h + gap;
    });
    if (more) texts.push(ctx.text(svg, more, { x: tx, y: H - ls * 0.7, size: ls, cls: 'viz-tick', keep: false }));

    // 겹 순서: 옅은 면 → 표식 → 강조 원 → 체크 → 글
    back.concat(marks, [face, check], texts).forEach((el) => { if (el) svg.appendChild(el); });

    ctx.enter(back, { kind: 'grow', axis: 'x', delay: 60, duration: 520 });
    const t0 = ctx.enter(face, { kind: 'grow', axis: 'y', origin: 'center', delay: 160, duration: 420 });
    ctx.enter(check, { kind: 'draw', delay: Math.max(0, t0 - 120), duration: 360 });
    ctx.enter(marks, { kind: 'fade', delay: 120, stagger: 70, duration: 320 });
    ctx.enter(texts, { kind: 'fade', dy: 4, delay: 180, stagger: 50, duration: 380 });
  }
});
