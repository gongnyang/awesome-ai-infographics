/* 각주 출처표: 각주 번호 · 자료명(+형식 칩과 경로) · 발행처 · 발행일 · 본문 인용 횟수(점 줄).
   번호는 가는 고리 안 숫자, 강조 각주 하나만 강조색 면 안 번호. 그 줄은 흰 면 상자(viz-box is-lift)로 띄움. 킷 v1.4
   인용 횟수는 점 개수(점 하나 = 1회)와 오른쪽 숫자. 강조 줄 점은 가장 짙은 잉크, 나머지는 옅은 잉크.
   좁은 판(폭 760 미만): 발행처·발행일을 자료명 아래 둘째 줄로 접고 경로 줄을 뺌. 8줄 상한, 넘으면 「외 n개」 */
VIZ.define({
  fields: { sources: 'list', headers: 'list?', focus: 'num?' },
  draw(ctx, d) {
    const all = d.sources.filter((s) => s && s.title);
    if (!all.length) return ctx.empty('표에 줄이 없음');
    const rows = all.slice(0, 8), moreN = all.length - rows.length;
    const { W, H } = ctx;
    const hd = Array.isArray(d.headers) ? d.headers : [];
    const head = (i, def) => (hd[i] === undefined || hd[i] === null ? def : String(hd[i]));
    const narrow = W < 760;
    const lo = ctx.fs(14);
    const n = rows.length;
    const moreH = moreN ? 30 : 0;
    const headH0 = Math.max(34, Math.min(52, H * 0.1));
    const rowH = (H - headH0 - moreH) / n;
    let f = Math.max(lo, Math.min(ctx.fs(21), rowH * (narrow ? 0.3 : 0.29), W / 40));
    const M = (s, st) => ctx.measure(String(s), st);
    const fit = (s, w, size, cls, weight) => { let z = size; while (z > lo && M(s, { size: z, cls, weight }) > w) z -= 0.5; return z; };
    const cites = rows.map((r) => (Number.isFinite(r.cited) ? Math.max(0, Math.round(r.cited)) : 0));
    const maxC = Math.max(1, ...cites);
    const hasCite = cites.some((c) => c > 0);
    const fr = rows.findIndex((r) => r.no === d.focus);

    // 열 폭
    const pad = f * 0.7;
    const noW = f * 3.1;
    const sub = Math.max(lo, f * 0.78);
    const dotR = Math.max(3.5, f * 0.25), dotGap = Math.max(dotR * 2.5, Math.min(f * 0.95, (narrow ? 0.17 : 0.2) * W / (maxC + 1.5)));
    const citeTxtW = M(maxC + '회', { size: sub, cls: 'viz-value' });
    const citeW = hasCite ? Math.max(Math.min(W * 0.2, M(head(5, '본문 인용'), { size: sub, cls: 'viz-tick' })), maxC * dotGap + citeTxtW + f * 0.6) + pad : 0;
    const pubW = narrow ? 0 : Math.max(Math.min(W * 0.14, M(head(2, '발행처'), { size: sub, cls: 'viz-tick' })), ...rows.map((r) => M(r.publisher || '', { size: f * 0.9, cls: 'viz-label' }))) + pad * 2;
    const dateW = narrow ? 0 : Math.max(...rows.map((r) => M(r.date || '', { size: f * 0.86, cls: 'viz-value viz-mono' }))) + pad * 2;
    const titleW = Math.max(f * 6, W - noW - citeW - pubW - dateW - pad * 2);
    const x0 = 0, xTitle = noW + pad, xPub = xTitle + titleW + pad, xDate = xPub + pubW, xCite = xDate + dateW;
    const tableW = W;

    // 머리
    const heads = [], hy = headH0 * 0.5, hs = Math.max(lo, sub * 0.92);
    const hT = (s, x, anchor, w) => s && heads.push(ctx.text(ctx.svg, s, { x, y: hy, size: hs, cls: 'viz-tick', anchor, maxW: Math.max(8, w), keep: false }));
    hT(head(0, '각주'), noW / 2, 'middle', noW - 4);
    hT(head(1, '자료명'), xTitle, 'start', titleW);
    if (!narrow) { hT(head(2, '발행처'), xPub + pad, 'start', pubW - pad * 1.5); hT(head(3, '발행일'), xDate + dateW - pad, 'end', dateW - pad * 1.5); }
    if (hasCite) hT(head(5, '본문 인용'), xCite + pad, 'start', W - xCite - pad);

    const hairs = [], late = [], dots = [];
    const hairAt = (y) => hairs.push(ctx.el('line', { class: 'viz-hair', x1: 0, x2: tableW, y1: Math.round(y) + 0.5, y2: Math.round(y) + 0.5 }));
    hairAt(headH0);
    const yOf = (i) => headH0 + rowH * i;
    for (let i = 1; i < n; i++) if (!(fr >= 0 && (i === fr || i - 1 === fr))) hairAt(yOf(i));
    if (fr !== n - 1) hairAt(yOf(n));

    let lift = null, face = null, faceNum = null;
    if (fr >= 0) {
      const ins = Math.max(3, rowH * 0.07);
      lift = ctx.el('rect', { class: 'viz-box is-lift', x: 0.5, y: yOf(fr) + ins * 0.4, width: tableW - 1, height: rowH - ins * 0.8, rx: Math.min(12, rowH / 5) });
    }

    rows.forEach((r, i) => {
      const cy = yOf(i) + rowH / 2, isF = i === fr;
      const cx = noW / 2;
      const label = String(r.no);
      // 번호: 가는 고리(비강조) 또는 강조 면(강조)
      if (isF) {
        const bh = Math.min(rowH * 0.62, f * 2.1), bw = Math.max(bh * 1.25, M(label, { size: f * 1.3, cls: 'viz-num' }) + f * 1.3);
        const box = { x: cx - bw / 2, y: cy - bh / 2, w: bw, h: bh, r: bh * 0.3 };
        face = ctx.focusFill(ctx.svg, box, { dir: 'x' });
        faceNum = ctx.text(ctx.svg, label, { x: cx, y: cy, size: Math.min(f * 1.3, bh * 0.62), cls: 'viz-in-value ' + ctx.onClass(face, cx, cy), anchor: 'middle', weight: 600, keep: false });
      } else {
        const rr = Math.min(rowH * 0.3, f * 0.95);
        late.push(ctx.el('circle', { class: 'viz-node ts-ring', cx, cy, r: rr }));
        late.push(ctx.text(ctx.svg, label, { x: cx, y: cy, size: Math.max(lo, f * 0.84), cls: 'viz-value', anchor: 'middle', keep: false }));
      }
      // 자료명 + 둘째 줄
      const tCls = isF ? 'viz-label ts-strong' : 'viz-label ts-title';
      const tSize = fit(r.title, titleW, f, tCls, isF ? 700 : 600);
      const line2 = narrow ? [r.publisher, r.date].filter(Boolean).join(' · ') : r.url;
      const two = !!line2 && rowH > f * 2.3;
      const ty = two ? cy - f * 0.58 : cy;
      let tMax = titleW;
      if (narrow && !two && line2) {
        // 한 줄 칸: 발행처·발행일을 같은 줄 오른쪽에 옅게
        const ls = Math.max(lo, sub * 0.92), lw = M(line2, { size: ls, cls: 'viz-tick' });
        late.push(ctx.text(ctx.svg, line2, { x: xTitle + titleW, y: cy, size: ls, cls: 'viz-tick', anchor: 'end', keep: false }));
        tMax = Math.max(f * 4, titleW - lw - f);
      }
      late.push(ctx.text(ctx.svg, r.title, { x: xTitle, y: ty, size: fit(r.title, tMax, tSize, tCls, isF ? 700 : 600), cls: tCls, weight: isF ? 700 : 600, maxW: tMax, keep: false }));
      if (two) {
        const y2 = cy + f * 0.68;
        if (narrow) {
          late.push(ctx.text(ctx.svg, line2, { x: xTitle, y: y2, size: fit(line2, titleW, sub, 'viz-tick'), cls: 'viz-tick', maxW: titleW, keep: false }));
        } else {
          const ext = (String(r.url).match(/\.([a-z0-9]+)$/i) || [])[1];
          let xx = xTitle;
          if (ext) {
            const cs = Math.max(lo, sub * 0.8), cw = M(ext.toUpperCase(), { size: cs, cls: 'viz-tick viz-mono' }) + cs * 0.9, ch = cs * 1.45;
            late.push(ctx.el('rect', { class: 'viz-hair ts-chip' + (isF ? ' is-focus' : ''), x: xx, y: y2 - ch / 2, width: cw, height: ch, rx: ch / 2 }));
            late.push(ctx.text(ctx.svg, ext.toUpperCase(), { x: xx + cw / 2, y: y2, size: cs, cls: 'viz-tick viz-mono ts-ext', anchor: 'middle', weight: 650, keep: false }));
            xx += cw + sub * 0.5;
          }
          const path = String(r.url).replace(/\.[a-z0-9]+$/i, '');
          late.push(ctx.text(ctx.svg, path, { x: xx, y: y2, size: fit(path, xTitle + titleW - xx, sub, 'viz-tick'), cls: 'viz-tick', maxW: xTitle + titleW - xx, keep: false }));
        }
      }
      if (!narrow) {
        late.push(ctx.text(ctx.svg, r.publisher || '', { x: xPub + pad, y: cy, size: fit(r.publisher || '', pubW - pad * 2, f * 0.9, 'viz-label'), cls: isF ? 'viz-label ts-strong' : 'viz-label', keep: false }));
        late.push(ctx.text(ctx.svg, r.date || '', { x: xDate + dateW - pad, y: cy, size: f * 0.86, cls: 'viz-value viz-mono', anchor: 'end', keep: false }));
      }
      // 본문 인용: 점 하나 = 1회
      if (hasCite) {
        const c = cites[i], dx0 = xCite + pad + dotR;
        for (let k = 0; k < maxC; k++) {
          const on = k < c;
          dots.push(ctx.el('circle', { class: on ? 'ts-dot' + (isF ? ' is-focus' : '') : 'viz-hair ts-dot-off', cx: dx0 + k * dotGap, cy, r: on ? dotR : dotR * 0.55 }));
        }
        late.push(ctx.text(ctx.svg, c + '회', { x: tableW - 2, y: cy, size: sub, cls: isF ? 'viz-value ts-strong' : 'viz-value', anchor: 'end', weight: isF ? 700 : null, keep: false }));
      }
    });
    if (lift) hairs.forEach((h) => ctx.svg.insertBefore(h, lift));
    if (moreN) late.push(ctx.text(ctx.svg, '외 ' + moreN + '개', { x: noW / 2, y: H - moreH / 2, size: hs, cls: 'viz-tick', anchor: 'middle', keep: false }));

    ctx.enter(hairs, { kind: 'fade', duration: 400 });
    if (lift) ctx.enter(lift, { kind: 'fade', delay: 60, duration: 400 });
    const t0 = face ? ctx.enter(face, { kind: 'fade', delay: 140, duration: 450 }) : 0;
    if (faceNum) ctx.enter(faceNum, { kind: 'fade', delay: t0, duration: 400 });
    ctx.enter(heads.concat(late), { kind: 'fade', delay: 160, duration: 420 });
    ctx.enter(dots, { kind: 'fade', delay: 260, stagger: 12, duration: 300 });
  }
});
