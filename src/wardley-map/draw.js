/* 와들리 지도: 세로는 고객에게 보이는 정도(위가 보임), 가로는 진화 단계(발생 → 맞춤 제작 → 제품 → 범용).
   구성 요소는 점, 의존은 옅은 선. 옮겨 갈 구성 요소 하나는 지금 자리에서 옮겨 갈 단계까지 굵은 화살 면으로 칠해
   면 안 시작 쪽에 이름과 지금 단계, 화살 끝에 옮겨 갈 단계 이름. 이름표는 겹치지 않는 자리를 찾아 붙이고 못 찾으면 뺌. 킷 v1.2 */
VIZ.define({
  schema: { rows: { min: 1, max: 12, row: { label: 'text', x: 'num', y: 'num', to: 'num?', needs: 'list?' } } },
  fields: { stages: 'list?', yTop: 'text?', yBottom: 'text?' },
  draw(ctx, d) {
    const { W, H } = ctx;
    if (W < 160 || H < 120) return ctx.empty('그릴 자리가 너무 좁음');
    const seen = new Set();
    const rows = d.rows.filter((r) => { const k = String(r.label); if (seen.has(k)) return false; seen.add(k); return true; });
    const stages = (Array.isArray(d.stages) && d.stages.length >= 2 ? d.stages : ['발생', '맞춤 제작', '제품', '범용']).slice(0, 6).map(String);
    const fi = d.focus !== undefined && d.focus !== null && d.focus !== '' ? ctx.focus(rows, undefined, { fallback: 'none' }) : rows.findIndex((r) => r.to !== undefined);
    const c01 = (v) => ctx.clamp(Number(v) || 0, 0, 1);

    const fs = ctx.fs(17), ts = ctx.fs(15);
    // 이름표 테두리(선 위 글자를 판 바탕색으로 띄움): 판 바탕이 칠해져 있으면 그 색, 아니면 무대 바탕
    const pb = getComputedStyle(ctx.plot, '::before').backgroundColor;
    const halo = pb && pb !== 'transparent' && !/rgba\(.*,\s*0\)$/.test(pb) ? pb : 'var(--bg)';
    const haloOn = (t) => { t.style.paintOrder = 'stroke'; t.style.stroke = halo; t.style.strokeWidth = '5px'; t.style.strokeLinejoin = 'round'; return t; };
    const yTop = d.yTop || '고객에게 보임', yBot = d.yBottom || '안 보임';
    const axLabW = Math.min(W * 0.16, Math.max(ctx.measure(yTop, { size: ts, cls: 'viz-tick' }), ctx.measure(yBot, { size: ts, cls: 'viz-tick' })));
    const ax = axLabW + ts * 0.8, axisY = H - ts * 2.1;
    const r0 = ctx.clamp(Math.min(W, H) * 0.014, 6, 10);
    const top = r0 + 4, x0 = ax + r0 * 3, x1 = W - r0 * 2;
    const px = (v) => x0 + c01(v) * (x1 - x0);
    const py = (v) => top + c01(v) * (axisY - r0 * 3 - top);

    // 축: 왼쪽 세로선(위 보임, 아래 안 보임), 아래 가로선과 단계 이름
    const axes = ctx.el('g');
    ctx.el('line', { class: 'viz-axis', x1: ax, y1: top - r0, x2: ax, y2: axisY }, axes);
    ctx.el('line', { class: 'viz-axis', x1: ax, y1: axisY, x2: W, y2: axisY }, axes);
    const topLines = ctx.wrap(yTop, axLabW, { size: ts, cls: 'viz-tick' }, 2).length;
    ctx.text(axes, yTop, { x: ax - ts * 0.5, y: top + ts * 0.2 + (topLines - 1) * ts * 0.63, size: ts, cls: 'viz-tick', anchor: 'end', maxW: axLabW, lines: 2, keep: false });
    ctx.text(axes, yBot, { x: ax - ts * 0.5, y: axisY - ts * 0.7, size: ts, cls: 'viz-tick', anchor: 'end', maxW: axLabW, keep: false });
    const segW = (W - ax) / stages.length;
    stages.forEach((s, i) => {
      const sx = ax + segW * i;
      if (i) ctx.el('line', { class: 'viz-axis', x1: sx, y1: axisY, x2: sx, y2: axisY + ts * 0.45 }, axes);
      ctx.text(axes, s, { x: sx + segW / 2, y: axisY + ts * 1.15, size: ts, cls: 'viz-tick', anchor: 'middle', maxW: segW - 8, keep: false });
    });
    const stageAt = (xv) => stages[ctx.clamp(Math.floor((px(xv) - ax) / segW), 0, stages.length - 1)];

    const pts = rows.map((r) => ({ r, x: px(r.x), y: py(r.y) }));
    const byName = new Map(pts.map((p) => [String(p.r.label), p]));

    // 의존 선
    const links = ctx.el('g');
    pts.forEach((p) => (Array.isArray(p.r.needs) ? p.r.needs : []).forEach((n) => {
      const q = byName.get(String(n));
      if (!q || q === p) return;
      ctx.el('line', { class: 'viz-line', x1: p.x, y1: p.y, x2: q.x, y2: q.y, opacity: 0.4, 'stroke-width': 1.3 }, links);
    }));

    // 강조: 지금 자리 → 옮겨 갈 단계 화살 면
    const blocks = [];
    let face = null, inFace = null;
    if (fi >= 0) {
      const p = pts[fi], to = p.r.to !== undefined ? Math.max(c01(p.r.to), c01(p.r.x)) : c01(p.r.x);
      const bh = ctx.clamp(H * 0.2, ctx.fs(16) * 3.2, 116), head = bh * 0.42;
      const xs = p.x - bh * 0.45;
      let xe = Math.max(px(to), xs + bh * 3.2);
      if (xe > W - 2) xe = W - 2;
      const yt = ctx.clamp(p.y - bh / 2, 0, axisY - bh - 4);
      inFace = ctx.el('g');
      const cy = yt + bh / 2;
      const dot = ctx.el('circle', { cx: p.x, cy, r: r0 * 1.15 }, inFace);
      dot.style.fill = 'var(--on-focus)';
      const endName = p.r.to !== undefined ? stageAt(to) : '';
      let es = ctx.fs(Math.min(34, bh * 0.4)), ns = ctx.fs(Math.min(22, bh * 0.27));
      const ss = ctx.fs(14), nx = p.x + r0 * 2.6, nameW = (z) => ctx.measure(String(p.r.label), { size: z, cls: 'viz-in-name', weight: 700 });
      let ex, ew, room;
      const fit = () => { ex = xe - head - es * 0.35; ew = endName ? ctx.measure(endName, { size: es, cls: 'viz-in-name' }) : 0; room = ex - ew - es * 0.8 - nx; };
      fit();
      // 칸이 모자라면 글자를 한 단계 줄이고, 그래도 모자라면 화살 끝을 이름이 들어갈 만큼만 늘림(판 안에서)
      if (room < nameW(ns)) { es = ctx.fs(Math.min(es, 24)); ns = ctx.fs(Math.min(ns, 18)); fit(); }
      if (room < nameW(ns)) { xe = Math.min(W - 2, xe + nameW(ns) - room); fit(); }
      const dpath = `M${xs + 6},${yt} H${xe - head} L${xe},${yt + bh / 2} L${xe - head},${yt + bh} H${xs + 6} Q${xs},${yt + bh} ${xs},${yt + bh - 6} V${yt + 6} Q${xs},${yt} ${xs + 6},${yt} Z`;
      face = ctx.focusFill(ctx.svg, { d: dpath }, { dir: 'x' });
      ctx.svg.appendChild(inFace);
      blocks.push({ x: xs - 4, y: yt - 4, w: xe - xs + 8, h: bh + 8 });
      const now = '지금 ' + stageAt(p.r.x);
      const two = bh >= ns * 1.3 + ss * 1.4 + 8 && ctx.measure(now, { size: ss, cls: 'viz-in-sub' }) <= room;
      if (room > ns * 2) {
        ctx.text(inFace, String(p.r.label), { x: nx, y: two ? cy - ss * 0.65 : cy, size: ns, cls: 'viz-in-name ' + ctx.onClass(face, nx, cy), maxW: room, weight: 700, keep: false });
        if (two) ctx.text(inFace, now, { x: nx, y: cy + ns * 0.7, size: ss, cls: 'viz-in-sub ' + ctx.onClass(face, nx, cy), maxW: room, keep: false });
      }
      if (endName && ex - ew > nx) ctx.text(inFace, endName, { x: ex, y: cy, size: es, cls: 'viz-in-name ' + ctx.onClass(face, ex - ew / 2, cy), anchor: 'end', weight: 700, keep: false });
      ctx.el('title', null, face).textContent = `${p.r.label}: ${stageAt(p.r.x)} → ${endName || stageAt(p.r.x)}`;
    }

    // 점과 이름표(겹치지 않는 자리 오른쪽 → 왼쪽 → 위 → 아래)
    const nodes = ctx.el('g'), labels = ctx.el('g');
    const placed = blocks.slice();
    pts.forEach((p, i) => { if (i !== fi) placed.push({ x: p.x - r0, y: p.y - r0, w: r0 * 2, h: r0 * 2 }); });
    const hit = (a) => a.x < 0 || a.x + a.w > W || a.y < 0 || a.y + a.h > axisY - 2 || placed.some((b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h);
    const maxW = Math.max(60, Math.min(W * 0.22, 260));
    pts.slice().map((p, i) => [p, i]).sort((a, b) => a[0].y - b[0].y).forEach(([p, i]) => {
      if (i === fi) return;
      const c = ctx.el('circle', { class: ctx.step(0), cx: p.x, cy: p.y, r: r0 }, nodes);
      ctx.el('title', null, c).textContent = `${p.r.label}: ${stageAt(p.r.x)}`;
      const s = ctx.clip(String(p.r.label), maxW, { size: fs, cls: 'viz-label' });
      const w = ctx.measure(s, { size: fs, cls: 'viz-label' }), hh = fs * 1.25, gp = r0 + 6;
      const cand = [
        { a: 'start', tx: p.x + gp, ty: p.y, box: { x: p.x + gp, y: p.y - hh / 2, w, h: hh } },
        { a: 'end', tx: p.x - gp, ty: p.y, box: { x: p.x - gp - w, y: p.y - hh / 2, w, h: hh } },
        { a: 'middle', tx: p.x, ty: p.y - gp - hh / 2, box: { x: p.x - w / 2, y: p.y - gp - hh, w, h: hh } },
        { a: 'middle', tx: p.x, ty: p.y + gp + hh / 2, box: { x: p.x - w / 2, y: p.y + gp, w, h: hh } }
      ];
      const ok = cand.find((k) => !hit(k.box));
      if (!ok) return;
      placed.push(ok.box);
      const plate = ctx.el('rect', { x: ok.box.x - 3, y: ok.box.y + 1, width: ok.box.w + 6, height: ok.box.h - 2, rx: 3 }, labels);
      plate.style.fill = halo;
      haloOn(ctx.text(labels, s, { x: ok.tx, y: ok.ty, size: fs, cls: 'viz-label', anchor: ok.a, keep: false }));
    });

    ctx.enter([axes, links], { kind: 'fade', duration: 400 });
    ctx.enter([nodes, labels], { kind: 'fade', delay: 150, duration: 400 });
    const t0 = face ? ctx.enter(face, { kind: 'grow', axis: 'x', delay: 350, duration: 550 }) : 0;
    ctx.enter(inFace, { kind: 'fade', delay: t0 - 150, duration: 350 });
  }
});
