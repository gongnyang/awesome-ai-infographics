/* 타일 격자 지도 + 칸마다 작은 추이 선. 다른 칸과 반대로 꺾인 칸 하나를 강조 면으로 칠하고
   오른쪽에 같은 눈금으로 키운 판을 빛줄기로 이어 붙임. 판 안 선 끝 옆에 마지막 값(numberIn).
   나머지 칸은 끝 값 크기에 따라 명도 단계, 칸 안 선 끝 바로 옆에 마지막 값. 모든 칸과 큰 판이 같은 선형 눈금. 킷 v1.2 */
VIZ.define({
  schema: { rows: { min: 2, max: 30, row: { label: 'text', col: 'num', row: 'num', values: 'list' } } },
  fields: { cols: 'list?' },
  draw(ctx, d) {
    const { W, H } = ctx;
    const fin = (v) => v !== null && v !== '' && v !== undefined && Number.isFinite(Number(v));
    const nt = Math.min(40, Math.max(2, ...d.rows.map((r) => (Array.isArray(r.values) ? r.values.length : 0))));
    const cols = Array.from({ length: nt }, (_, j) => {
      const c = Array.isArray(d.cols) ? d.cols[j] : undefined;
      return typeof c === 'string' || typeof c === 'number' ? String(c) : `${j + 1}`;
    });
    const seen = new Set();
    const tiles = d.rows.map((r) => ({
      label: r.label, c: Math.round(r.col), rw: Math.round(r.row),
      v: cols.map((_, j) => (Array.isArray(r.values) && fin(r.values[j]) ? Number(r.values[j]) : null))
    })).filter((t) => {
      const key = t.c + ',' + t.rw;
      if (t.c < 0 || t.rw < 0 || t.c > 12 || t.rw > 12 || seen.has(key) || t.v.filter((x) => x !== null).length < 2) return false;
      seen.add(key); return true;
    });
    if (tiles.length < 2) return ctx.empty('칸 자리(col,row)와 값이 둘 이상인 지역이 둘 이상 필요함');
    const lastOf = (t) => { for (let j = nt - 1; j >= 0; j--) if (t.v[j] !== null) return j; return -1; };
    const endV = (t) => t.v[lastOf(t)];
    // 강조: focus 이름, 없으면 다수와 반대 방향으로 끝난 지역(다수가 오르면 끝 값이 가장 낮은 곳)
    let fi = typeof d.focus === 'string' ? tiles.findIndex((t) => t.label === d.focus) : -1;
    if (fi < 0) {
      const up = tiles.filter((t) => endV(t) >= t.v[t.v.findIndex((x) => x !== null)]).length >= tiles.length / 2;
      fi = 0;
      tiles.forEach((t, i) => { if (up ? endV(t) < endV(tiles[fi]) : endV(t) > endV(tiles[fi])) fi = i; });
    }
    const F = tiles[fi];
    const all = [];
    tiles.forEach((t) => t.v.forEach((x) => { if (x !== null) all.push(x); }));
    let [lo, hi] = ctx.extent(all.concat([0]));
    const padV = (hi - lo) * 0.06; lo -= padV; hi += padV;

    const fs = ctx.fs(15);
    const nC = Math.max(...tiles.map((t) => t.c)) + 1, nR = Math.max(...tiles.map((t) => t.rw)) + 1;
    const gap = Math.max(5, Math.round(Math.min(W, H) * 0.016));
    const tileH = (H - gap * (nR - 1)) / nR;
    const mapMax = W * (ctx.narrow ? 0.64 : 0.5);
    const tileW = Math.min(tileH * (ctx.narrow ? 1.9 : 1.45), (mapMax - gap * (nC - 1)) / nC);
    const mapW = nC * tileW + gap * (nC - 1);
    const rad = Math.min(10, tileH * 0.1);
    const at = (t) => ({ x: t.c * (tileW + gap), y: t.rw * (tileH + gap), w: tileW, h: tileH });

    // 큰 판 자리: 지도 오른쪽, 강조 칸 높이 둘레, 판 높이 약 60%
    const beamW = Math.max(28, W * 0.05);
    const P = { x: mapW + beamW, w: W - mapW - beamW, h: Math.min(H, Math.max(H * 0.62, tileH * 2.6)) };
    const fb = at(F);
    P.y = ctx.clamp(fb.y + fb.h / 2 - P.h * 0.42, 0, H - P.h);

    const pts = (t, b) => {
      const x = (j) => b.x + (b.w * j) / (nt - 1), y = ctx.linear([lo, hi], [b.y + b.h, b.y]);
      const out = [];
      t.v.forEach((v, j) => { if (v !== null) out.push([x(j), y(v)]); });
      return { out, x, y };
    };
    const poly = (p) => p.map((q) => q[0].toFixed(1) + ',' + q[1].toFixed(1)).join(' ');
    const areaD = (p, y0) => `M${p[0][0].toFixed(1)},${y0.toFixed(1)} L${poly(p).split(' ').join(' L')} L${p[p.length - 1][0].toFixed(1)},${y0.toFixed(1)} Z`;

    // 1) 빛줄기(옅은 강조 면): 강조 칸 오른쪽 끝 → 큰 판 왼쪽 끝. 다른 칸이 위를 덮음
    const bx = fb.x + fb.w - rad;
    const beam = ctx.focusFill(ctx.svg, { d: `M${bx},${fb.y} L${P.x + 1},${P.y + rad} L${P.x + 1},${P.y + P.h - rad} L${bx},${fb.y + fb.h} Z` }, { dir: 'x', soft: true });

    // 2) 지도 칸: 끝 값 크기 세 단계(높을수록 진함)
    const others = tiles.filter((_, i) => i !== fi);
    const sorted = others.map(endV).sort((a, b) => a - b);
    const q1 = sorted[Math.floor(sorted.length / 3)], q2 = sorted[Math.floor((sorted.length * 2) / 3)];
    const lvl = (v) => (v >= q2 ? 2 : v >= q1 ? 3 : 4);
    const tileNodes = [];
    const vfmt = (v) => (v > 0 ? '+' : v < 0 ? '−' : '') + ctx.fmt(Math.abs(v), { unit: false, digits: 0 }) + (d.unit ? String(d.unit) : '');
    const nameSize = fs, valSize = fs;
    // 끝 값 자리는 모든 칸이 같은 방식: 전부 선 끝에 들어가면 'end', 아니면 전부 이름 줄 오른쪽 'head', 그것도 안 되면 뺌
    const tp = ctx.clamp(Math.min(tileW, tileH) * 0.11, 5, 12);
    const can = others.map((t) => {
      const vw = ctx.measure(vfmt(endV(t)), { size: valSize, cls: 'viz-in-value' });
      const lw = tileW - tp * 2, lh = tileH - tp * 2 - nameSize * 1.35;
      return {
        end: lw - vw - tp * 0.6 >= tileW * 0.42 && lh >= valSize * 1.1,
        head: ctx.measure(t.label, { size: nameSize, cls: 'viz-in-label' }) + vw + tp * 3 <= tileW
      };
    });
    const mode = can.every((c) => c.end) ? 'end' : can.every((c) => c.end || c.head) && can.every((c) => c.head) ? 'head' : 'none';
    tiles.forEach((t, i) => {
      const b = at(t), isF = i === fi;
      const g = ctx.el('g');
      tileNodes.push(g);
      const k = isF ? 0 : lvl(endV(t));
      const on = isF ? 'on-focus' : `on-s${k + 1}`;
      if (isF) ctx.focusFill(g, { x: b.x, y: b.y, w: b.w, h: b.h, r: rad }, { dir: 'x' });
      else ctx.el('rect', { class: ctx.step(k), x: b.x, y: b.y, width: b.w, height: b.h, rx: rad }, g);
      const pad = ctx.clamp(Math.min(b.w, b.h) * 0.11, 5, 12);
      ctx.text(g, t.label, { x: b.x + pad, y: b.y + pad + nameSize * 0.55, size: nameSize, cls: `viz-in-label ${on}`, weight: isF ? 700 : 600, maxW: b.w - pad * 2, keep: false });
      // 선 칸: 이름 아래. 끝 값은 선 끝 바로 오른쪽(안 들어가면 이름 줄 오른쪽, 그래도 안 되면 뺌)
      const vt = isF ? '' : vfmt(endV(t));
      const vw = vt ? ctx.measure(vt, { size: valSize, cls: 'viz-in-value' }) : 0;
      const lb = { x: b.x + pad, y: b.y + pad + nameSize * 1.35, w: b.w - pad * 2, h: b.h - pad * 2 - nameSize * 1.35 };
      const where = vt ? mode : 'none';
      if (where === 'end') lb.w -= vw + pad * 0.6;
      if (lb.h < 8) return;
      const L = pts(t, lb);
      if (L.out.length < 2) return;
      const ink = isF ? 'var(--on-focus)' : `var(--on-s${k + 1})`;
      const ar = ctx.el('path', { d: areaD(L.out, L.y(0)) }, g);
      ar.style.fill = ink; ar.style.fillOpacity = isF ? '.22' : '.12';
      const ln = ctx.el('polyline', { class: 'viz-line', points: poly(L.out) }, g);
      ln.style.stroke = ink; ln.style.strokeWidth = '2px'; ln.style.strokeOpacity = isF ? '1' : '.78';
      const e = L.out[L.out.length - 1];
      const dot = ctx.el('circle', { cx: e[0], cy: e[1], r: 2.6 }, g);
      dot.style.fill = ink;
      if (where === 'end') ctx.text(g, vt, { x: e[0] + pad * 0.6, y: ctx.clamp(e[1], lb.y + valSize * 0.5, b.y + b.h - pad - valSize * 0.5), size: valSize, cls: `viz-in-value ${on}`, keep: false });
      else if (where === 'head') ctx.text(g, vt, { x: b.x + b.w - pad, y: b.y + pad + nameSize * 0.55, size: valSize, cls: `viz-in-value ${on}`, anchor: 'end', keep: false });
    });

    // 3) 큰 판: 강조 칸을 같은 눈금으로 키운 선. 선 끝 옆 칸에 마지막 값
    const face = ctx.focusFill(ctx.svg, { x: P.x, y: P.y, w: P.w, h: P.h, r: rad * 1.4 }, { dir: 'x' });
    const pg = ctx.el('g');
    const pp = ctx.clamp(P.w * 0.05, 12, 28);
    const tickS = ctx.fs(14);
    const wide = P.w >= 380;
    const lineBox = wide
      ? { x: P.x + pp, y: P.y + pp * 1.4, w: P.w * 0.54 - pp, h: P.h - pp * 1.4 - tickS * 2.2 }
      : { x: P.x + pp, y: P.y + P.h * 0.5, w: P.w - pp * 2, h: P.h * 0.5 - pp - tickS * 1.8 };
    const BL = pts(F, lineBox);
    const fe = BL.out[BL.out.length - 1];
    const ar = ctx.el('path', { d: areaD(BL.out, BL.y(0)) }, pg);
    ar.style.fill = 'var(--on-focus)'; ar.style.fillOpacity = '.18';
    const bigLine = ctx.el('polyline', { class: 'viz-line', points: poly(BL.out) }, pg);
    bigLine.style.stroke = 'var(--on-focus)'; bigLine.style.strokeWidth = '3.5px';
    // 정점: 오르다 꺾인 자리
    let pk = -1;
    F.v.forEach((x, j) => { if (x !== null && (pk < 0 || x > F.v[pk])) pk = j; });
    const ends = [];
    if (pk > 0 && pk < lastOf(F)) {
      const px = BL.x(pk), py = BL.y(F.v[pk]);
      const c = ctx.el('circle', { cx: px, cy: py, r: 5 }, pg); c.style.fill = 'var(--on-focus)';
      const sub = { size: tickS, cls: 'viz-in-sub' };
      let s = `${cols[pk]} 정점 ${vfmt(F.v[pk])}`;
      if (ctx.measure(s, sub) > lineBox.w) s = `정점 ${vfmt(F.v[pk])}`;
      const sw = Math.min(lineBox.w, ctx.measure(s, { size: tickS, cls: 'viz-in-sub' }));
      const sx = ctx.clamp(px, lineBox.x + sw / 2, lineBox.x + lineBox.w - sw / 2);
      if (py - tickS * 1.2 > P.y + tickS * 0.6) ends.push(ctx.text(pg, s, { x: sx, y: py - tickS * 1.15, size: tickS, cls: `viz-in-sub ${ctx.onClass(face, sx, py)}`, anchor: 'middle', maxW: lineBox.w, keep: false }));
    }
    const y0 = BL.y(0);
    if (wide && y0 > lineBox.y + tickS && y0 < lineBox.y + lineBox.h - tickS * 1.1) {
      ends.push(ctx.text(pg, '0' + (d.unit ? String(d.unit) : ''), { x: lineBox.x, y: y0 + tickS * 0.8, size: tickS, cls: `viz-in-sub ${ctx.onClass(face, lineBox.x, y0)}`, keep: false }));
    }
    const ec = ctx.el('circle', { cx: fe[0], cy: fe[1], r: 6 }, pg); ec.style.fill = 'var(--on-focus)';
    // 판 아래 첫·끝 분기 이름
    const ty = lineBox.y + lineBox.h + tickS * 1.25;
    const tsub = { size: tickS, cls: 'viz-in-sub' };
    const tickFit = ctx.measure(cols[0], tsub) + ctx.measure(cols[lastOf(F)], tsub) + tickS <= lineBox.w;
    if (tickFit) ends.push(ctx.text(pg, cols[0], { x: lineBox.x, y: ty, size: tickS, cls: `viz-in-sub ${ctx.onClass(face, lineBox.x, ty)}`, maxW: lineBox.w * 0.47, keep: false }));
    if (tickFit) ends.push(ctx.text(pg, cols[lastOf(F)], { x: lineBox.x + lineBox.w, y: ty, size: tickS, cls: `viz-in-sub ${ctx.onClass(face, lineBox.x + lineBox.w, ty)}`, anchor: 'end', maxW: lineBox.w * 0.47, keep: false }));

    const fv = endV(F);
    const nb = wide
      ? { x: lineBox.x + lineBox.w + pp * 0.4, y: P.y, w: P.x + P.w - (lineBox.x + lineBox.w + pp * 0.4), h: P.h }
      : { x: P.x, y: P.y, w: P.w, h: P.h * 0.5 };
    const lowEnd = fe[1] > P.y + P.h / 2;
    const base = { box: nb, value: fv, unit: d.unit ? String(d.unit) : '', digits: 0, sign: true, on: face, out: 'none', align: wide ? (lowEnd ? 'bl' : 'tl') : 'tl' };
    let res = ctx.numberIn(ctx.svg, { ...base, label: `${F.label} 지사`, sub: `${cols[0]} 대비 ${cols[lastOf(F)]}` });
    if (!res.g) res = ctx.numberIn(ctx.svg, { ...base, min: ctx.fs(24) });

    // 등장: 칸 → 빛줄기·판 → 숫자(선 긋기 없이 짧은 페이드)
    ctx.enter(tileNodes, { kind: 'fade', delay: 60, stagger: 18, duration: 300 });
    const t1 = ctx.enter([beam, face, pg], { kind: 'fade', delay: 360, duration: 360 });
    ctx.enter([res && res.g].filter(Boolean), { kind: 'fade', delay: t1 - 120, duration: 320, dy: 6 });
  }
});
