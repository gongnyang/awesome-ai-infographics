/* 변경 이력표: 판 줄기 · 판 · 배포일 · 변경 내용 · 작성 부서. 킷 v1.4
   왼쪽 판 줄기: 최신판이 위, 판마다 마디(큰 판 x.0은 흰 고리 + 남색 심, 작은 판은 작은 고리)를 가는 남색 줄로 이음.
   마디 사이 줄기 옆에 앞 판과의 간격(일)을 작게 적어 배포 주기가 보임.
   강조는 한 곳: focus 판 줄을 흰 면 상자(viz-box is-lift)로 띄우고, 강조색은 그 판 이름 면 하나에만.
   긴 변경 내용은 2줄까지 접고 안 되면 표 전체 글자를 줄임(말줄임 없음). 8행 상한(넘치면 「외 n개」) */
VIZ.define({
  fields: { entries: 'list', headers: 'list', focus: 'text|num?' },
  draw(ctx, d) {
    const { W, H } = ctx;
    const txt = (v) => (v == null ? '' : String(v).trim());
    const all = (d.entries || []).filter((e) => e && e.version).map((e) => ({ v: txt(e.version), date: txt(e.date), change: txt(e.change), author: txt(e.author) }));
    if (!all.length) return ctx.empty('표에 줄이 없음');
    const list = all.slice(0, 8), more = all.length - list.length;
    let fr = -1;
    if (typeof d.focus === 'number' && Number.isInteger(d.focus) && d.focus >= 0 && d.focus < list.length) fr = d.focus;
    else if (typeof d.focus === 'string') fr = list.findIndex((e) => e.v === d.focus);
    const dayOf = (s) => { const m = s.match(/(\d{4})[.\-/](\d{1,2})[.\-/](\d{1,2})/); return m ? Date.UTC(+m[1], +m[2] - 1, +m[3]) / 864e5 : null; };
    list.forEach((e, k) => { const a = dayOf(e.date), b = k + 1 < list.length ? dayOf(list[k + 1].date) : null; e.gap = a != null && b != null ? Math.round(Math.abs(a - b)) : null; e.major = /^v?\d+\.0(\.0)?$/.test(e.v); });
    const heads = d.headers || [];
    const sc = ctx.scale || 1;
    const lo = Math.max(ctx.embed ? 12 : 14, Math.ceil(11.5 / sc));
    const M = (s, st) => ctx.measure(String(s), st);

    let L = null;
    for (let f = ctx.fs(20); f >= lo && !L; f -= 1) {
      const pad = Math.max(6, f * 0.65);
      const vst = { size: Math.round(f * 1.05), cls: 'viz-label viz-mono', weight: 700 };
      const dst = { size: Math.max(lo, Math.round(f * 0.88)), cls: 'viz-value' };
      const cst = { size: f, cls: 'viz-label' }, ast = { size: Math.max(lo, Math.round(f * 0.9)), cls: 'viz-label' };
      const hst = { size: Math.max(lo, Math.round(f * 0.8)), cls: 'viz-tick' };
      const gst = { size: Math.max(lo, Math.round(f * 0.74)), cls: 'viz-tick' };
      const gapW = Math.max(...list.map((e) => (e.gap != null ? M(e.gap + '일', gst) : 0))) + pad;
      const spW = f * 1.6;
      const vW = Math.max(M(heads[0] || '', hst), ...list.map((e) => M(e.v, vst) + f * 1.2)) + pad * 2;
      const dW = Math.max(M(heads[1] || '', hst), ...list.map((e) => M(e.date, dst))) + pad * 2;
      const aW = Math.max(M(heads[3] || '', hst), ...list.map((e) => M(e.author, ast))) + pad * 2;
      const cW = W - gapW - spW - vW - dW - aW;
      if (cW < f * 6) continue;
      const lines = list.map((e) => ctx.wrap(e.change, cW - pad * 2, cst, 20));
      if (lines.some((ls) => ls.length > 2)) continue;
      const headH = f * 2.4, moreH = more ? f * 1.6 : 0;
      const need = list.map((_, k) => Math.max(f * 2.4, lines[k].length * f * 1.3 + f * 1.1));
      const sum = need.reduce((a, b) => a + b, 0);
      if (headH + sum + moreH > H) continue;
      const grow = Math.min(f * 1.6, (H - headH - sum - moreH) / list.length);
      L = { f, pad, vst, dst, cst, ast, hst, gst, gapW, spW, vW, dW, aW, cW, lines, headH, moreH, rowH: need.map((h) => h + grow) };
    }
    if (!L) return ctx.empty('칸이 너무 작음');
    const { f, pad, vst, dst, cst, ast, hst, gst, gapW, spW, vW, dW, aW, cW, lines, headH, moreH, rowH } = L;
    const xSp = gapW + spW / 2, xV = gapW + spW, xD = xV + vW, xC = xD + dW, xA = xC + cW, tableW = xA + aW;
    const bodyH = rowH.reduce((a, b) => a + b, 0);
    const yTop = Math.max(0, (H - headH - bodyH - moreH) * 0.4);
    const rad = parseFloat(ctx.css('--mark-radius')) || 0;
    const rowY = []; let yy = yTop + headH; rowH.forEach((h) => { rowY.push(yy); yy += h; });
    const cyOf = (k) => rowY[k] + rowH[k] / 2;

    const hairs = [], late = [], spine = [], nodes = [];
    let lift = null, face = null, faceT = null;
    const hy = yTop + headH * 0.5;
    [[heads[0], xV + pad], [heads[1], xD + pad], [heads[2], xC + pad], [heads[3], xA + pad]].forEach(([s, x]) => late.push(ctx.text(ctx.svg, String(s ?? ''), { ...hst, x, y: hy, keep: false })));
    // 간격 열 머리(앞 판과 며칠 떨어졌는지). headers[4]로 바꿈
    if (list.some((e) => e.gap != null)) late.push(ctx.text(ctx.svg, String(heads[4] ?? '간격'), { ...gst, x: xSp - spW * 0.45, y: hy, anchor: 'end', keep: false }));
    const hairAt = (y) => hairs.push(ctx.el('line', { class: 'viz-hair', x1: xV, x2: tableW, y1: Math.round(y) + 0.5, y2: Math.round(y) + 0.5 }));
    hairAt(yTop + headH);
    if (fr >= 0) lift = ctx.el('rect', { class: 'viz-box is-lift', x: gapW + 0.5, y: rowY[fr] + 2, width: tableW - gapW - 1, height: rowH[fr] - 4, rx: Math.max(6, rad * 2 + 2) });
    list.forEach((e, k) => { if (k > 0 && k !== fr && k - 1 !== fr) hairAt(rowY[k]); });
    if (fr !== list.length - 1) hairAt(yy);
    // 판 줄기(맨 아래 판 아래로 조금 더 내려 지난 이력이 이어짐을 보임)
    const sp = ctx.el('line', { class: 'cg-spine', x1: xSp, x2: xSp, y1: cyOf(0), y2: cyOf(list.length - 1) + (more ? rowH[list.length - 1] * 0.5 : 0) });
    spine.push(sp);

    list.forEach((e, k) => {
      const cy = cyOf(k), isF = k === fr;
      // 마디
      const R = e.major || isF ? Math.max(5, f * 0.44) : Math.max(3.5, f * 0.28);
      const ng = ctx.el('g');
      ctx.el('circle', { class: 'viz-node' + (isF ? ' cg-node-f' : ''), cx: xSp, cy, r: R }, ng);
      if (e.major || isF) ctx.el('circle', { class: 'viz-core', cx: xSp, cy, r: R * 0.42 }, ng);
      nodes.push(ng);
      // 앞 판과 간격: 두 마디 사이 줄기 왼쪽
      if (e.gap != null && k + 1 < list.length) late.push(ctx.text(ctx.svg, e.gap + '일', { ...gst, x: xSp - spW * 0.45, y: rowY[k] + rowH[k], anchor: 'end', keep: false }));
      // 판 이름
      if (isF) {
        const vw = M(e.v, vst) + f * 1.1, vh = Math.min(rowH[k] - 10, f * 2);
        face = ctx.focusFill(ctx.svg, { x: xV + pad * 0.5, y: cy - vh / 2, w: vw, h: vh, r: vh / 2 }, { dir: 'x' });
        const cx = xV + pad * 0.5 + vw / 2;
        faceT = ctx.text(ctx.svg, e.v, { ...vst, cls: 'viz-in-label viz-mono ' + ctx.onClass(face, cx, cy), x: cx, y: cy, anchor: 'middle', keep: false });
      } else late.push(ctx.text(ctx.svg, e.v, { ...vst, cls: 'viz-label viz-mono' + (e.major ? ' cg-strong' : ' cg-mid'), weight: e.major ? 700 : 600, x: xV + pad, y: cy, keep: false }));
      const g = ctx.el('g');
      ctx.text(g, e.date, { ...dst, cls: 'viz-value ' + (isF ? 'cg-strong' : 'cg-dim'), weight: isF ? 700 : 500, x: xD + pad, y: cy, keep: false });
      lines[k].forEach((s, q) => ctx.text(g, s, { ...cst, cls: 'viz-label ' + (isF ? 'cg-strong' : ''), weight: isF ? 700 : 500, x: xC + pad, y: cy + (q - (lines[k].length - 1) / 2) * f * 1.3, keep: false }));
      ctx.text(g, e.author, { ...ast, cls: 'viz-label cg-dim', x: xA + pad, y: cy, keep: false });
      late.push(g);
    });
    if (more) late.push(ctx.text(ctx.svg, '이전 판 외 ' + more + '개', { ...hst, x: xV + pad, y: yy + moreH * 0.6, keep: false }));
    if (lift) hairs.forEach((h) => ctx.svg.insertBefore(h, lift));

    ctx.enter(hairs, { kind: 'fade', stagger: 10, duration: 380 });
    if (lift) ctx.enter(lift, { kind: 'fade', delay: 80, duration: 420 });
    ctx.enter(spine, { kind: 'draw', delay: 120, duration: 700 });
    ctx.enter(nodes, { kind: 'fade', delay: 200, stagger: 60, duration: 360 });
    const t0 = face ? ctx.enter(face, { kind: 'fade', delay: 300, duration: 460 }) : 0;
    ctx.enter(faceT, { kind: 'fade', delay: t0, duration: 380 });
    ctx.enter(late, { kind: 'fade', delay: 140, stagger: 25, duration: 420 });
  }
});
