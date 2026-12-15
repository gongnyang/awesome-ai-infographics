/* 두 특성 평면의 결정 경계(정밀 표식): 점(실제 종류는 모양)을 두 특성 평면에 찍고, 모델이 가른 구역을 아주 옅은 톤으로, 구역 사이 경계를 남색 선으로 그림.
   모델은 가우스 커널 분류기(특성을 0-1로 맞춘 뒤 종류마다 커널 합, 큰 쪽). 바탕은 잘게 나눈 칸의 줄 단위 사각형, 경계는 마칭 스퀘어 0 등고선.
   자기 구역이 아닌 곳에 놓인 점(잘못 갈린 점)은 가는 강조 고리, 고리마다 가는 선이 점이 없는 빈 자리의 작은 받침 면으로 모이고 그 면 안에 잘못 갈린 점 수.
   구역 이름은 그 구역의 빈 모서리에. 킷 v1.4 */
VIZ.define({
  schema: { rows: { min: 4, max: 200, row: { x: 'num', y: 'num', label: 'text' } } },
  fields: { xLabel: 'text?', yLabel: 'text?', smooth: 'num+?', wrongText: 'text?', regionText: 'text?', realText: 'text?', wrongMark: 'text?' },
  draw(ctx, d) {
    const { W, H } = ctx;
    const fs = ctx.fs(15);
    const pts = d.rows.filter((r) => isFinite(r.x) && isFinite(r.y));
    const cls = [];
    pts.forEach((p) => { if (cls.indexOf(p.label) < 0 && cls.length < 3) cls.push(p.label); });
    const P = pts.filter((p) => cls.indexOf(p.label) >= 0).map((p) => ({ x: p.x, y: p.y, c: cls.indexOf(p.label) }));
    if (cls.length < 2 || P.length < 4) { ctx.empty('종류가 2개 이상, 점이 4개 이상 필요함'); return; }
    const K = cls.length;

    // 범위·판 나눔: 왼쪽 세로 눈금, 위 세로 축 이름, 아래 눈금 줄, 맨 아래 범례 줄
    const tx = ctx.ticks(...ctx.extent(P.map((p) => p.x)), 5);
    const ty = ctx.ticks(...ctx.extent(P.map((p) => p.y)), 5);
    const fyT = (v) => ctx.fmt(v, { unit: false, digits: 1 });
    const yLabW = Math.max(...ty.values.map((v) => ctx.measure(fyT(v), { size: fs, cls: 'viz-tick' }))) + fs * 0.8;
    const headH = d.yLabel ? fs * 1.9 : fs * 0.6, tickH = fs * 1.8, legH = fs * 2;
    const x0 = Math.min(yLabW, W * 0.2), x1 = W - fs * 0.4, y0 = H - tickH - legH, y1 = headH;
    if (y0 - y1 < fs * 5 || x1 - x0 < fs * 8) { ctx.empty('그림 칸이 너무 작음'); return; }
    const X = ctx.linear([tx.lo, tx.hi], [x0, x1]);
    const Y = ctx.linear([ty.lo, ty.hi], [y0, y1]);

    // 모델: 0-1로 맞춘 좌표에서 종류별 가우스 커널 합
    const nx = (v) => ctx.div(v - tx.lo, tx.hi - tx.lo), ny = (v) => ctx.div(v - ty.lo, ty.hi - ty.lo);
    const bw = d.smooth > 0 ? d.smooth : 0.18, k2 = 1 / (2 * bw * bw);
    const Q = P.map((p) => ({ u: nx(p.x), v: ny(p.y), c: p.c }));
    const scores = (u, v) => {
      const s2 = new Array(K).fill(0);
      Q.forEach((q) => { s2[q.c] += Math.exp(-((q.u - u) ** 2 + (q.v - v) ** 2) * k2); });
      return s2;
    };
    const argmax = (s2) => s2.reduce((b, v, i) => (v > s2[b] ? i : b), 0);
    P.forEach((p) => { p.pred = argmax(scores(nx(p.x), ny(p.y))); p.wrong = p.pred !== p.c; });
    const wrong = P.filter((p) => p.wrong);

    // 격자: 칸 하나 약 6px(화면 좌표)
    const cell = Math.max(4, Math.min(8, (x1 - x0) / 140));
    const GX = Math.max(8, Math.round((x1 - x0) / cell)) + 1, GY = Math.max(6, Math.round((y0 - y1) / cell)) + 1;
    const gx = (i) => x0 + ((x1 - x0) * i) / (GX - 1), gy = (j) => y1 + ((y0 - y1) * j) / (GY - 1);
    const S = [];
    for (let j = 0; j < GY; j++) {
      const row = [];
      for (let i = 0; i < GX; i++) row.push(scores(nx(X.invert(gx(i))), ny(Y.invert(gy(j)))));
      S.push(row);
    }
    // 바탕: 칸 가운데 종류(네 모서리 점수 평균의 최댓값), 줄마다 같은 종류를 이어 사각형
    const tint = ['viz-region-a', null, 'viz-region-c'];
    const runs = new Array(K).fill('');
    const cellCls = [];
    for (let j = 0; j < GY - 1; j++) {
      const row = [];
      for (let i = 0; i < GX - 1; i++) {
        const m = new Array(K).fill(0);
        for (let c = 0; c < K; c++) m[c] = S[j][i][c] + S[j][i + 1][c] + S[j + 1][i][c] + S[j + 1][i + 1][c];
        row.push(argmax(m));
      }
      cellCls.push(row);
      let a = 0;
      for (let i = 1; i <= GX - 1; i++) {
        if (i === GX - 1 || row[i] !== row[a]) {
          const xa = Math.round(gx(a)), xb = Math.round(gx(i)), ya = Math.round(gy(j)), yb = Math.round(gy(j + 1));
          if (yb > ya && xb > xa) runs[row[a]] += `M${xa},${ya}H${xb}V${yb}H${xa}Z`;
          a = i;
        }
      }
    }
    const regionG = ctx.el('g');
    runs.forEach((dd, c) => { if (dd && tint[c]) { const e = ctx.el('path', { class: tint[c], d: dd }, regionG); e.style.shapeRendering = 'crispEdges'; e.style.stroke = 'none'; e.style.fill = c === 0 ? 'var(--ink-ramp-5)' : 'var(--row-fill)'; e.style.fillOpacity = c === 0 ? '0.5' : '1'; } });

    // 경계: 종류마다 (자기 점수 − 나머지 최댓값) = 0 등고선. 두 종류면 한 번만
    const segs = [];
    for (let c = 0; c < (K === 2 ? 1 : K); c++) {
      const mv = (j, i) => { const s2 = S[j][i]; let o = -Infinity; for (let q = 0; q < K; q++) if (q !== c) o = Math.max(o, s2[q]); return s2[c] - o; };
      const M = [];
      for (let j = 0; j < GY; j++) { const row = []; for (let i = 0; i < GX; i++) row.push(mv(j, i)); M.push(row); }
      for (let j = 0; j < GY - 1; j++) {
        for (let i = 0; i < GX - 1; i++) {
          const a = M[j][i], b = M[j][i + 1], cc = M[j + 1][i + 1], dd = M[j + 1][i];
          const e = [];
          const lerp = (p1, p2, v1, v2) => { const t = ctx.div(v1, v1 - v2); return [p1[0] + (p2[0] - p1[0]) * t, p1[1] + (p2[1] - p1[1]) * t]; };
          const A = [gx(i), gy(j)], B = [gx(i + 1), gy(j)], C = [gx(i + 1), gy(j + 1)], D = [gx(i), gy(j + 1)];
          if ((a > 0) !== (b > 0)) e.push(lerp(A, B, a, b));
          if ((b > 0) !== (cc > 0)) e.push(lerp(B, C, b, cc));
          if ((cc > 0) !== (dd > 0)) e.push(lerp(C, D, cc, dd));
          if ((dd > 0) !== (a > 0)) e.push(lerp(D, A, dd, a));
          if (e.length === 2) segs.push(`M${e[0][0].toFixed(1)},${e[0][1].toFixed(1)}L${e[1][0].toFixed(1)},${e[1][1].toFixed(1)}`);
          else if (e.length === 4) {
            const mid = (a + b + cc + dd) / 4;
            if ((mid > 0) === (a > 0)) { segs.push(`M${e[0][0]},${e[0][1]}L${e[1][0]},${e[1][1]}`); segs.push(`M${e[2][0]},${e[2][1]}L${e[3][0]},${e[3][1]}`); }
            else { segs.push(`M${e[0][0]},${e[0][1]}L${e[3][0]},${e[3][1]}`); segs.push(`M${e[1][0]},${e[1][1]}L${e[2][0]},${e[2][1]}`); }
          }
        }
      }
    }

    // 강조: 잘못 갈린 점마다 가는 고리, 고리에서 받침 면으로 모이는 가는 선. 받침은 점·경계를 덮지 않는 빈 자리
    const r = ctx.clamp(fs * 0.32, 4, 7);
    const inRect = (b, qx, qy, m) => qx > b.x - m && qx < b.x + b.w + m && qy > b.y - m && qy < b.y + b.h + m;
    const unitTxt = d.unit === undefined ? '개' : d.unit;
    const nlabel = d.wrongText || '잘못 갈린 점';
    const nsub = `전체 ${ctx.fmt(P.length, { unit: false, digits: 0 })}${unitTxt} 중`;
    const lsz = ctx.fs(parseFloat(ctx.css('--num-label-size')) || 24), ssz = ctx.fs(Math.max(14, lsz * 0.75));
    const labW = Math.max(ctx.measure(nlabel, { size: lsz, cls: 'viz-in-name' }), ctx.measure(nsub, { size: ssz, cls: 'viz-in-sub' }));
    const tw = Math.min((x1 - x0) * 0.5, Math.max(labW / 0.52 + fs, fs * 12)), th = Math.min((y0 - y1) * 0.36, lsz * 1.3 + ssz * 1.45 + fs * 1.6);
    const cellAt = (qx, qy) => {
      const i = ctx.clamp(Math.floor((qx - x0) / ((x1 - x0) / (GX - 1))), 0, GX - 2), j = ctx.clamp(Math.floor((qy - y1) / ((y0 - y1) / (GY - 1))), 0, GY - 2);
      return cellCls[j][i];
    };
    const wcx = wrong.length ? wrong.reduce((m, p) => m + X(p.x), 0) / wrong.length : (x0 + x1) / 2;
    const wcy = wrong.length ? wrong.reduce((m, p) => m + Y(p.y), 0) / wrong.length : (y0 + y1) / 2;
    let tab = null, bestSc = -Infinity;
    const stepX = Math.max(6, (x1 - x0 - tw) / 24), stepY = Math.max(6, (y0 - y1 - th) / 14);
    for (let bx = x0 + fs * 0.4; bx <= x1 - tw - fs * 0.4 + 0.1; bx += stepX) {
      for (let by = y1 + fs * 0.4; by <= y0 - th - fs * 0.4 + 0.1; by += stepY) {
        const b = { x: bx, y: by, w: tw, h: th };
        const hit = P.filter((p) => inRect(b, X(p.x), Y(p.y), r * 2.2)).length;
        // 경계가 지나는 자리는 피함: 네 모서리와 가운데 칸 종류가 모두 같아야 함
        const cs = [[bx, by], [bx + tw, by], [bx, by + th], [bx + tw, by + th], [bx + tw / 2, by + th / 2]].map(([qx, qy]) => cellAt(qx, qy));
        const mixed = cs.some((c) => c !== cs[0]);
        const dist = Math.hypot(bx + tw / 2 - wcx, by + th / 2 - wcy);
        const sc = -hit * 1000 - (mixed ? 1500 : 0) - dist * 0.6;
        if (sc > bestSc) { bestSc = sc; tab = b; }
      }
    }
    const bline = ctx.el('path', { class: 'viz-line', d: segs.join('') });
    bline.style.strokeWidth = '2px';

    // 점: 실제 종류는 모양(0 속 찬 원, 1 흰 네모, 2 속 찬 세모)
    const dotG = ctx.el('g');
    const shape = (p, parent, rad2) => {
      const qx = X(p.x), qy = Y(p.y);
      if (p.c === 1) { const e = ctx.el('rect', { class: 'viz-node', x: qx - rad2 * 0.88, y: qy - rad2 * 0.88, width: rad2 * 1.76, height: rad2 * 1.76, rx: 1.5 }, parent); e.style.stroke = 'var(--ink-ramp-2)'; return e; }
      const e = p.c === 2
        ? ctx.el('path', { class: 'viz-core', d: `M${qx},${qy - rad2 * 1.15}L${qx + rad2 * 1.05},${qy + rad2 * 0.7}L${qx - rad2 * 1.05},${qy + rad2 * 0.7}Z` }, parent)
        : ctx.el('circle', { class: 'viz-core', cx: qx, cy: qy, r: rad2 }, parent);
      e.style.fill = 'var(--ink-ramp-3)'; e.style.fillOpacity = '1';
      return e;
    };
    const pipeG = ctx.el('g');
    P.forEach((p) => { if (!(tab && inRect(tab, X(p.x), Y(p.y), r * 0.2))) shape(p, dotG, r); });
    const ringG = ctx.el('g');
    let face = null, num = null;
    if (tab) {
      face = ctx.focusFill(ctx.svg, { x: tab.x, y: tab.y, w: tab.w, h: tab.h, r: Math.min(14, tab.h * 0.2) }, { dir: 'x' });
      // 고리 → 받침 가장자리(받침 가운데를 향한 선이 받침 테에 닿는 점)
      wrong.forEach((p) => {
        const px = X(p.x), py = Y(p.y), mx = tab.x + tab.w / 2, my = tab.y + tab.h / 2;
        const dx = px - mx, dy = py - my;
        const k = Math.min(Math.abs(ctx.div(tab.w / 2, dx)) || Infinity, Math.abs(ctx.div(tab.h / 2, dy)) || Infinity);
        const ex = mx + dx * Math.min(1, k), ey = my + dy * Math.min(1, k);
        const len = Math.hypot(px - ex, py - ey), rr2 = r * 1.9;
        if (len > rr2 + 2) {
          const sx = px - (dx / Math.hypot(dx, dy)) * rr2, sy = py - (dy / Math.hypot(dx, dy)) * rr2;
          const ln = ctx.el('path', { class: 'viz-pipe', d: `M${sx.toFixed(1)},${sy.toFixed(1)} L${ex.toFixed(1)},${ey.toFixed(1)}` }, pipeG);
          ln.style.stroke = ctx.focusStroke({ x1: sx, y1: sy, x2: ex, y2: ey });
          ln.style.strokeWidth = '1.5px';
        }
        const c = ctx.el('circle', { class: 'viz-line is-focus', cx: px, cy: py, r: rr2 }, ringG);
        c.style.strokeWidth = '2px'; c.style.fill = 'none';
      });
      const opt = { box: tab, value: wrong.length, digits: 0, unit: unitTxt, on: face, out: 'none', align: 'side', kind: 'diagram', shrink: true };
      // 옆 배치는 이름 덩어리 높이를 재지 않으므로 받침 높이에 맞춰 딸린 글·이름을 미리 뺌
      const padN = ctx.clamp(Math.min(tab.w, tab.h) * 0.09, 10, 34);
      const withSub = tab.h >= lsz * 1.3 + ssz * 1.45 + padN * 1.6, withLab = tab.h >= lsz * 1.3 + padN * 1.6;
      num = ctx.numberIn(ctx.svg, { ...opt, label: withLab ? nlabel : undefined, sub: withSub ? nsub : undefined, labelMaxW: tab.w * 0.52 });
      if (!num.g) num = ctx.numberIn(ctx.svg, { ...opt, min: ctx.fs(20) });
    }
    const zone = null;
    // 구역 이름: 그 종류 구역의 빈 모서리(점·강조 면 피함)
    const lateG = ctx.el('g');
    const josa = (w) => { const ch = String(w).slice(-1).charCodeAt(0); if (ch < 0xac00 || ch > 0xd7a3) return '(으)로'; const jj = (ch - 0xac00) % 28; return jj === 0 || jj === 8 ? '로' : '으로'; };
    const rtxt = (name) => (d.regionText ? d.regionText.replace('{name}', name).replace('{로}', josa(name)) : `모델이 ${name}${josa(name)} 가른 쪽`);
    const used = [tab, zone].filter(Boolean).map((b) => ({ x: b.x - fs * 0.5, y: b.y - fs * 0.5, w: b.w + fs, h: b.h + fs }));
    const free = (b) => !used.some((u) => b.x < u.x + u.w && b.x + b.w > u.x && b.y < u.y + u.h && b.y + b.h > u.y)
      && !P.some((p) => inRect(b, X(p.x), Y(p.y), r * 1.6));
    const regS = ctx.fs(fs * 1.1);
    cls.forEach((name, c) => {
      const s2 = rtxt(name), w2 = ctx.measure(s2, { size: regS, cls: 'viz-label' }) + fs * 0.4, h2 = regS * 1.5;
      const corners = [[x0 + fs * 0.6, y1 + fs * 0.4, 'start'], [x1 - fs * 0.6, y1 + fs * 0.4, 'end'], [x0 + fs * 0.6, y0 - h2 - fs * 0.4, 'start'], [x1 - fs * 0.6, y0 - h2 - fs * 0.4, 'end']];
      for (const [cx2, cy2, an] of corners) {
        const b = { x: an === 'start' ? cx2 : cx2 - w2, y: cy2, w: w2, h: h2 };
        // 상자 네 모서리의 칸 종류가 모두 c
        const ok = [[b.x, b.y], [b.x + b.w, b.y], [b.x, b.y + b.h], [b.x + b.w, b.y + b.h]].every(([qx, qy]) => {
          const i = ctx.clamp(Math.floor((qx - x0) / ((x1 - x0) / (GX - 1))), 0, GX - 2), j = ctx.clamp(Math.floor((qy - y1) / ((y0 - y1) / (GY - 1))), 0, GY - 2);
          return cellCls[j][i] === c;
        });
        if (!ok || !free(b)) continue;
        ctx.text(lateG, s2, { x: cx2, y: cy2 + h2 / 2, size: regS, cls: 'viz-label', weight: 600, anchor: an, keep: false });
        used.push(b);
        break;
      }
    });

    // 눈금, 축 이름
    ty.values.forEach((v) => ctx.text(lateG, fyT(v), { x: x0 - fs * 0.6, y: Y(v), size: fs, cls: 'viz-tick', anchor: 'end', keep: false }));
    if (d.yLabel) ctx.text(lateG, d.yLabel, { x: 0, y: fs * 0.6, size: fs, cls: 'viz-label', maxW: W * 0.5, keep: false });
    let lastR = -1e9;
    const xl = d.xLabel || '';
    const xlw = xl ? Math.min(ctx.measure(`${xl} →`, { size: fs, cls: 'viz-label' }), (x1 - x0) * 0.45) : 0;
    tx.values.forEach((v) => {
      const s2 = ctx.fmt(v, { unit: false, digits: 1 }), w2 = ctx.measure(s2, { size: fs, cls: 'viz-tick' });
      const left = ctx.clamp(X(v) - w2 / 2, x0 - fs * 0.3, x1 - w2);
      if (left < lastR + fs * 0.8 || left + w2 > x1 - xlw - fs) return;
      lastR = left + w2;
      ctx.text(lateG, s2, { x: left, y: y0 + tickH * 0.5, size: fs, cls: 'viz-tick', keep: false });
    });
    if (xl) ctx.text(lateG, `${xl} →`, { x: x1, y: y0 + tickH * 0.5, size: fs, cls: 'viz-label', anchor: 'end', maxW: (x1 - x0) * 0.45, keep: false });

    // 범례 줄: 실제 종류 모양 + 잘못 갈린 점 고리
    const ly = y0 + tickH + legH * 0.5;
    let lx = x0;
    const real = d.realText === undefined ? '실제 ' : d.realText;
    const legItem = (draw2, txt) => {
      const tw = ctx.measure(txt, { size: fs, cls: 'viz-label' });
      if (lx + r * 2.4 + fs * 0.4 + tw > x1) return;
      draw2(lx + r * 1.2);
      ctx.text(lateG, txt, { x: lx + r * 2.4 + fs * 0.4, y: ly, size: fs, cls: 'viz-label', keep: false });
      lx += r * 2.4 + fs * 0.4 + tw + fs * 1.4;
    };
    cls.forEach((name, c) => legItem((cx2) => shape({ x: X.invert(cx2), y: Y.invert(ly), c }, lateG, r), `${real}${name}`));
    if (wrong.length) legItem((cx2) => { const e = ctx.el('circle', { class: 'viz-line is-focus', cx: cx2, cy: ly, r: r * 1.3 }, lateG); e.style.strokeWidth = '2.5px'; }, d.wrongMark || '모델이 잘못 가른 점');

    // 등장: 바탕 → 경계 → 점 → 고리·선 → 받침·숫자 → 글자
    const t1 = ctx.enter(regionG, { kind: 'fade', delay: 40, duration: 320 });
    const t2 = ctx.enter(bline, { kind: 'fade', delay: t1 - 160, duration: 300 });
    ctx.enter(dotG, { kind: 'fade', delay: 100, duration: 300 });
    ctx.enter([ringG, pipeG], { kind: 'fade', delay: t2 - 100, duration: 280 });
    ctx.enter([face, num && num.g].filter(Boolean), { kind: 'fade', delay: t2, dy: 6, duration: 300 });
    ctx.enter(lateG, { kind: 'fade', delay: 120, duration: 280 });
  }
});
