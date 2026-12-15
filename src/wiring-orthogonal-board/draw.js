/* 직교 배선판: 부품을 칸 좌표에 놓고 신호선을 부품 사이 골(채널)로만 직각으로 꺾어 이음. 선이 엇갈리는 곳은 가로선이 반원으로 건너뜀.
   부품은 흰 면 + 가는 테 칩, 정상선은 남색 선(굵기·짙기 = 호출 수). 막힌 선 1개만 강조 그라디언트 + 부품 앞에서 끊긴 끝.
   막힌 선이 닿는 부품 하나만 강조 면(판 넓이 4분의 1 이하)으로 키워 그 안에 멈춘 호출 수를 넣음. 킷 v1.4 */
VIZ.define({
  schema: {
    parts: { min: 2, max: 16, row: { label: 'text', col: 'num+', row: 'num+', short: 'text?', kind: 'text?' } },
    wires: { min: 1, max: 24, row: { from: 'text', to: 'text', value: 'num+?', status: 'text?', reason: 'text?' } }
  },
  draw(ctx, d) {
    const { W, H } = ctx;
    const nar = ctx.narrow;
    const fsz = ctx.fs(16), ts = ctx.fs(14);
    const rad = parseFloat(ctx.css('--mark-radius')) || 0;

    // 부품: 이름 중복은 앞 것만, 칸 좌표는 순위로 눌러 담음(열 6, 줄 4까지)
    const parts = [], byLabel = new Map();
    d.parts.forEach((p) => {
      if (byLabel.has(p.label)) return;
      const o = { label: p.label, short: p.short || '', kind: p.kind || '', c0: p.col, r0: p.row, ins: [], outs: [] };
      byLabel.set(p.label, o); parts.push(o);
    });
    const rankOf = (vals) => { const u = [...new Set(vals)].sort((a, b) => a - b); return (v) => u.indexOf(v); };
    const cr = rankOf(parts.map((o) => o.c0)), rr = rankOf(parts.map((o) => o.r0));
    let hidden = 0;
    const cells = new Map();
    parts.forEach((o) => {
      o.c = cr(o.c0); o.r = rr(o.r0);
      const key = o.c + ',' + o.r;
      if (o.c > 5 || o.r > 3 || cells.has(key)) { o.gone = true; hidden += 1; return; }
      cells.set(key, o);
    });
    const live = parts.filter((o) => !o.gone);
    const wires = d.wires.map((w, i) => ({ i, s: byLabel.get(w.from), t: byLabel.get(w.to), v: w.value || 0, bad: /^(blocked|block|fail|failed|막힘|끊김|실패)$/i.test(String(w.status || '').trim()), reason: w.reason || '' }))
      .filter((w) => w.s && w.t && w.s !== w.t && !w.s.gone && !w.t.gone);
    if (!wires.length) return ctx.empty('이을 신호선이 없음');
    wires.forEach((w) => { w.s.outs.push(w); w.t.ins.push(w); });

    // 강조: 막힌 선(없으면 가장 굵은 선)과 그 선이 닿는 부품
    const fw = wires.find((w) => w.bad) || wires.reduce((a, w) => (w.v > a.v ? w : a), wires[0]);
    const hub = fw.t;
    const C = Math.max(...live.map((o) => o.c)) + 1, R = Math.max(...live.map((o) => o.r)) + 1;

    // 길 정하기: 채널 번호만. vch k = k-1열과 k열 사이 세로 골(0, C는 바깥), hg k = k-1줄과 k줄 사이 가로 골
    const vUse = Array.from({ length: C + 1 }, () => []), hUse = Array.from({ length: R + 1 }, () => []);
    const pickGap = (r1, r2) => {
      if (R === 1) return 1;
      if (r1 === r2) return r1 + 1 <= R - 1 ? r1 + 1 : r1;
      const lo = Math.min(r1, r2) + 1, hi = Math.max(r1, r2);
      return Math.round((lo + hi) / 2);
    };
    wires.forEach((w) => {
      const a = w.s, b = w.t;
      const clear = a.r === b.r && [...cells.values()].every((o) => o.r !== a.r || o.c <= Math.min(a.c, b.c) || o.c >= Math.max(a.c, b.c));
      if (clear && a.c !== b.c) { w.straight = true; w.out = b.c > a.c ? 'R' : 'L'; w.inn = b.c > a.c ? 'L' : 'R'; }
      else if (b.c > a.c) {
        w.out = 'R'; w.inn = 'L'; w.v1 = a.c + 1;
        if (b.c > a.c + 1) { w.g = pickGap(a.r, b.r); w.v2 = b.c; }
      } else if (b.c < a.c) {
        w.out = 'L'; w.inn = 'R'; w.v1 = a.c;
        if (b.c < a.c - 1) { w.g = pickGap(a.r, b.r); w.v2 = b.c + 1; }
      } else if (Math.abs(b.r - a.r) === 1) {
        w.out = b.r > a.r ? 'B' : 'T'; w.inn = b.r > a.r ? 'T' : 'B';
      } else { w.out = 'R'; w.inn = 'R'; w.v1 = a.c + 1; }
      if (w.v1 !== undefined) vUse[w.v1].push(w);
      if (w.v2 !== undefined) vUse[w.v2].push(w);
      if (w.g !== undefined) hUse[w.g].push(w);
    });

    // 판 나누기: 골 폭은 지나는 선 수만큼, 강조 부품의 열·줄은 넓게(판 높이 절반)
    const vmax = Math.max(...wires.map((w) => w.v), 1);
    const swMax = ctx.clamp(Math.min(W, H) * 0.014, 4, 7);
    const swOf = (v) => ctx.clamp(1.5 + (swMax - 1.5) * Math.sqrt(ctx.div(v, vmax)), 1.5, swMax);
    const fsw = ctx.clamp(Math.min(W, H) * 0.024, 6, 11);
    const lane = ctx.clamp(Math.min(W, H) * 0.022, 7, 13);
    const gapOf = (n, base) => (n ? Math.max(base, (n + 1) * lane) : base);
    const vbase = ctx.clamp(W * 0.035, 14, 40), hbase = ctx.clamp(H * 0.05, 12, 32);
    const vg = vUse.map((l, k) => (k === 0 || k === C ? (l.length ? (l.length + 1) * lane : 0) : gapOf(l.length, vbase)));
    const hg = hUse.map((l, k) => (k === 0 || k === R ? (l.length ? (l.length + 1) * lane : 0) : gapOf(l.length, hbase)));
    // 세로로 드나드는 선(T·B)이 있으면 그 골에 하한
    wires.forEach((w) => { if (w.out === 'B' || w.out === 'T') { const k = Math.max(w.s.r, w.t.r); hg[k] = Math.max(hg[k], hbase * 1.6); } });
    const wc = Array.from({ length: C }, (_, c) => (c === hub.c ? (nar ? 2.1 : 1.7) : 1));
    const wr = Array.from({ length: R }, (_, r) => (r === hub.r ? (R === 1 ? 1 : 1.5) : 1));
    const freeW = Math.max(10, W - vg.reduce((a, b) => a + b, 0)), freeH = Math.max(10, H - hg.reduce((a, b) => a + b, 0));
    const sumC = wc.reduce((a, b) => a + b, 0), sumR = wr.reduce((a, b) => a + b, 0);
    const colX = [], colW = [], rowY = [], rowH = [], vx = [], hy = [];
    let xx = 0;
    for (let k = 0; k <= C; k++) { vx[k] = xx; xx += vg[k]; if (k < C) { colX[k] = xx; colW[k] = freeW * wc[k] / sumC; xx += colW[k]; } }
    let yy = 0;
    for (let k = 0; k <= R; k++) { hy[k] = yy; yy += hg[k]; if (k < R) { rowY[k] = yy; rowH[k] = freeH * wr[k] / sumR; yy += rowH[k]; } }

    // 부품 상자: 강조 부품은 칸 전체(한 줄이면 판 높이 58%), 나머지는 보통 열 폭·보통 줄 높이
    const baseW = freeW / sumC, baseH = Math.min(...rowH.filter((_, r) => r !== hub.r || R === 1));
    live.forEach((o) => {
      if (o === hub) {
        // 강조 부품은 보통 부품 높이의 1.5배까지만, 넓이는 판의 6분의 1 이하(세로로 긴 강조 판 금지)
        const nh = Math.min(R === 1 ? H * 0.34 : baseH, fsz * 3.7);
        o.w = Math.min(colW[o.c], W * 0.42); o.h = Math.min(rowH[o.r], nh * 1.5, (W * H / 6) / Math.max(1, o.w));
        o.x = colX[o.c]; o.y = rowY[o.r] + (rowH[o.r] - o.h) / 2;
        return;
      }
      // 보통 부품은 이름 폭만큼의 납작한 칩: 선이 주인공이 되게 칸을 다 채우지 않음
      const nw = ctx.measure(o.label, { size: fsz, cls: 'viz-in-label', weight: 650 }) + ctx.clamp(baseW * 0.2, 10, 28);
      o.w = Math.min(colW[o.c], baseW, Math.max(nw, fsz * 6.5));
      o.h = Math.min(rowH[o.r], R === 1 ? H * 0.34 : baseH, fsz * (o.kind ? 3.7 : 2.6));
      o.x = colX[o.c]; o.y = rowY[o.r] + (rowH[o.r] - o.h) / 2;
    });

    // 골 안 차선: 선마다 자기 자리. 출발 부품 위치 순으로 늘어놓음
    const laneX = (k, w) => {
      const list = vUse[k];
      if (!w.lk) w.lk = {};
      if (w.lk['v' + k] !== undefined) return w.lk['v' + k];
      list.sort((p, q) => (p.s.y + p.s.h / 2) - (q.s.y + q.s.h / 2) || (p.t.y - q.t.y) || p.i - q.i);
      list.forEach((u, j) => { if (!u.lk) u.lk = {}; u.lk['v' + k] = vx[k] + vg[k] * (j + 1) / (list.length + 1); });
      return w.lk['v' + k];
    };
    const laneY = (k, w) => {
      const list = hUse[k];
      if (!w.lk) w.lk = {};
      if (w.lk['h' + k] !== undefined) return w.lk['h' + k];
      list.sort((p, q) => (p.s.x - q.s.x) || p.i - q.i);
      list.forEach((u, j) => { if (!u.lk) u.lk = {}; u.lk['h' + k] = hy[k] + hg[k] * (j + 1) / (list.length + 1); });
      return w.lk['h' + k];
    };

    // 단자: 부품 변마다 드나드는 선을 건너편 위치 순으로 고르게
    const sideList = new Map();
    const addSide = (o, side, w, end) => { const k = o.label + '|' + side; if (!sideList.has(k)) sideList.set(k, { o, side, list: [] }); sideList.get(k).list.push({ w, end }); };
    wires.forEach((w) => { addSide(w.s, w.out, w, 's'); addSide(w.t, w.inn, w, 't'); });
    sideList.forEach(({ o, side, list }) => {
      const other = (it) => (it.end === 's' ? it.w.t : it.w.s);
      const vert = side === 'L' || side === 'R';
      list.sort((p, q) => (vert ? (other(p).y + other(p).h / 2) - (other(q).y + other(q).h / 2) : (other(p).x - other(q).x)) || p.w.i - q.w.i);
      const len = vert ? o.h : o.w, from = vert ? o.y : o.x;
      const inset = Math.min(len * 0.2, (vert ? fsz * 1.2 : fsz));
      list.forEach((it, j) => {
        const pos = from + inset + (len - inset * 2) * (j + 1) / (list.length + 1);
        it.w[it.end === 's' ? 'sp' : 'tp'] = pos;
      });
    });
    const edgeX = (o, side) => (side === 'L' ? o.x : o.x + o.w);
    const edgeY = (o, side) => (side === 'T' ? o.y : o.y + o.h);

    // 꺾인 점 목록
    wires.forEach((w) => {
      const a = w.s, b = w.t, P = [];
      if (w.straight) {
        const lo = Math.max(a.y, b.y) + fsz * 0.6, hi = Math.min(a.y + a.h, b.y + b.h) - fsz * 0.6;
        const y = ctx.clamp(a.y + a.h / 2, Math.min(lo, hi), Math.max(lo, hi));
        P.push([edgeX(a, w.out), y], [edgeX(b, w.inn), y]);
      } else if (w.out === 'B' || w.out === 'T') {
        const x = (w.sp + w.tp) / 2;
        P.push([x, edgeY(a, w.out)], [x, edgeY(b, w.inn)]);
      } else {
        P.push([edgeX(a, w.out), w.sp]);
        const x1 = laneX(w.v1, w);
        P.push([x1, w.sp]);
        if (w.g !== undefined) {
          const gy = laneY(w.g, w), x2 = laneX(w.v2, w);
          P.push([x1, gy], [x2, gy], [x2, w.tp]);
        } else P.push([x1, w.tp]);
        P.push([edgeX(b, w.inn), w.tp]);
      }
      w.P = P;
    });

    // 엇갈림: 가로 토막이 다른 선의 세로 토막을 지나면 반원으로 건너뜀
    const hop = ctx.clamp(lane * 0.55, 4, 7);
    const vsegs = [];
    wires.forEach((w) => { for (let j = 1; j < w.P.length; j++) { const [x1, y1] = w.P[j - 1], [x2, y2] = w.P[j]; if (Math.abs(x1 - x2) < 0.5 && Math.abs(y1 - y2) > 0.5) vsegs.push({ w, x: x1, y1: Math.min(y1, y2), y2: Math.max(y1, y2) }); } });
    const pathOf = (w, cut) => {
      const P = w.P.map((p) => p.slice());
      if (cut) { const n = P.length, [xa, ya] = P[n - 2], [xb, yb] = P[n - 1]; const len = Math.hypot(xb - xa, yb - ya); const k = Math.max(0, len - cut) / (len || 1); P[n - 1] = [xa + (xb - xa) * k, ya + (yb - ya) * k]; }
      let s = `M${P[0][0]} ${P[0][1]}`;
      for (let j = 1; j < P.length; j++) {
        const [x1, y1] = P[j - 1], [x2, y2] = P[j];
        if (Math.abs(y1 - y2) < 0.5 && Math.abs(x1 - x2) > hop * 2) {
          const dir = x2 > x1 ? 1 : -1, lo = Math.min(x1, x2), hi = Math.max(x1, x2);
          const xs = vsegs.filter((v) => v.w !== w && v.x > lo + hop * 1.5 && v.x < hi - hop * 1.5 && y1 > v.y1 + 1 && y1 < v.y2 - 1).map((v) => v.x).sort((p, q) => (p - q) * dir);
          let last = -Infinity;
          xs.forEach((x) => { if (Math.abs(x - last) < hop * 2.4) return; last = x; s += `L${x - dir * hop} ${y1}A${hop} ${hop} 0 0 ${dir > 0 ? 1 : 0} ${x + dir * hop} ${y1}`; });
        }
        s += `L${x2} ${y2}`;
      }
      return s;
    };

    // 정상선: 남색 선, 굵기·짙기 = 호출 수. 끝에 작은 화살, 출발 단자에 고리 단자
    const lines = [], pads = [];
    const rOf = (v) => 'r' + (4 - Math.round(2 * Math.sqrt(ctx.div(v, vmax))));
    const arrowAt = (w, size) => {
      const n = w.P.length, [xa, ya] = w.P[n - 2], [xb, yb] = w.P[n - 1];
      const ux = Math.sign(xb - xa), uy = Math.sign(yb - ya), px = -uy, py = ux;
      return `M${xb} ${yb}L${xb - ux * size + px * size * 0.55} ${yb - uy * size + py * size * 0.55}L${xb - ux * size - px * size * 0.55} ${yb - uy * size - py * size * 0.55}Z`;
    };
    wires.forEach((w) => {
      if (w === fw) return;
      const sw = swOf(w.v), ah = Math.max(7, sw * 1.4 + 5), rc = rOf(w.v);
      const g = ctx.el('g');
      const p = ctx.el('path', { class: 'viz-pipe ' + rc, d: pathOf(w, ah * 0.8) }, g);
      p.style.strokeWidth = sw + 'px';
      p.style.strokeLinecap = 'butt';
      ctx.el('path', { class: 'viz-arrow', d: arrowAt(w, ah) }, g).style.fill = `var(--ink-ramp-${rc.slice(1)})`;
      lines.push(g);
      const pr = Math.max(3, sw * 0.7 + 1.5);
      const pg = ctx.el('g');
      ctx.el('circle', { class: 'viz-node', cx: w.P[0][0], cy: w.P[0][1], r: pr }, pg);
      ctx.el('circle', { class: 'viz-core', cx: w.P[0][0], cy: w.P[0][1], r: pr * 0.42 }, pg);
      pads.push(pg);
    });

    // 부품: 강조 부품 말고는 흰 면 + 가는 테 칩(드나드는 호출이 많은 위 3분의 1은 띄움), 이름은 상자 안
    live.forEach((o) => { o.tall = o.ins.reduce((a, w) => a + w.v, 0) + o.outs.reduce((a, w) => a + w.v, 0); });
    const rank = live.filter((o) => o !== hub).sort((a, b) => b.tall - a.tall);
    const boxes = [];
    live.forEach((o) => {
      if (o === hub) return;
      const st = Math.min(2, Math.floor(rank.indexOf(o) / Math.max(1, Math.ceil(rank.length / 3))));
      const g = ctx.el('g');
      ctx.el('rect', { class: 'viz-box' + (st === 0 ? ' is-lift' : ''), x: o.x + 0.5, y: o.y + 0.5, width: o.w - 1, height: o.h - 1, rx: Math.max(rad * 1.5, 8) }, g);
      const pad = ctx.clamp(o.w * 0.1, 5, 14), mw = o.w - pad * 2;
      let lab = o.label;
      if (ctx.measure(lab, { size: fsz, cls: 'viz-in-label', weight: 650 }) > mw * (o.h > fsz * 3.2 ? 2 : 1) && o.short) lab = o.short;
      const nl = ctx.wrap(lab, mw, { size: fsz, cls: 'viz-in-label' }, o.h > fsz * 3.2 ? 2 : 1);
      const lh = fsz * 1.18, kindOk = o.kind && o.h >= lh * nl.length + ts * 1.4 + pad * 1.2 && ctx.measure(o.kind, { size: ts, cls: 'viz-in-label' }) <= mw;
      const tot = lh * nl.length + (kindOk ? ts * 1.3 : 0);
      let ty = o.y + (o.h - tot) / 2 + lh / 2;
      nl.forEach((s) => { ctx.text(g, s, { x: o.x + pad, y: ty, size: fsz, cls: 'viz-label is-focus', weight: 650, keep: false }); ty += lh; });
      if (kindOk) ctx.text(g, o.kind, { x: o.x + pad, y: ty - lh / 2 + ts * 0.72, size: ts, cls: 'viz-tick', keep: false });
      boxes.push(g);
    });

    // 강조 부품 면과 그 안의 멈춘 호출 수
    const face = ctx.focusFill(ctx.svg, { x: hub.x, y: hub.y, w: hub.w, h: hub.h, r: Math.max(rad * 2.5, 6) }, { dir: 'y' });
    const base = { box: { x: hub.x, y: hub.y, w: hub.w, h: hub.h }, value: ctx.fmt(fw.v, { format: 'integer', unit: false }), unit: d.unit || '건', on: face, out: 'none', align: 'bl', kind: 'diagram' };
    const sub = fw.bad ? (fw.reason || '막힌 호출') : (fw.reason || '들어오는 호출');
    let res = ctx.numberIn(ctx.svg, { ...base, label: hub.label, sub, min: ctx.fs(30) });
    // 딸린 글 때문에 숫자가 면 높이의 0.6배보다 작아지면(면이 숫자 글자 높이의 2.2배를 넘음) 딸린 글을 뺌
    if (res.g && sub && res.size < hub.h * 0.6) { res.g.remove(); res = ctx.numberIn(ctx.svg, { ...base, label: hub.label, min: ctx.fs(30) }); }
    if (!res.g) res = ctx.numberIn(ctx.svg, { ...base, min: ctx.fs(20) });
    if (!res.g) ctx.text(ctx.svg, hub.short || hub.label, { x: hub.x + hub.w / 2, y: hub.y + hub.h / 2, size: fsz, cls: 'viz-in-name ' + ctx.onClass(face), anchor: 'middle', maxW: hub.w - 8, keep: false });

    // 막힌 선: 강조색 굵은 선, 부품 앞에서 끊기고 양쪽 끝에 가로막 획
    const fg = ctx.el('g');
    const brk = fw.bad ? Math.max(fsw * 2.6, lane * 2.2) : 0;
    const halo = ctx.el('path', { d: pathOf(fw, brk), fill: 'none' }, fg);
    halo.style.stroke = 'var(--bg)'; halo.style.strokeWidth = (fsw + 5) + 'px'; halo.style.strokeLinejoin = 'round';
    const fStroke = ctx.focusStroke({ x1: fw.P[0][0], y1: fw.P[0][1], x2: fw.P[fw.P.length - 1][0], y2: fw.P[fw.P.length - 1][1] });
    const fp = ctx.el('path', { d: pathOf(fw, brk), fill: 'none' }, fg);
    fp.style.stroke = fStroke; fp.style.strokeWidth = fsw + 'px'; fp.style.strokeLinejoin = 'round'; fp.style.strokeLinecap = 'butt';
    const dot = ctx.el('circle', { class: 'viz-node', cx: fw.P[0][0], cy: fw.P[0][1], r: fsw * 0.95 }, fg);
    dot.style.stroke = 'var(--ink-ramp-1)';
    ctx.el('circle', { class: 'viz-core', cx: fw.P[0][0], cy: fw.P[0][1], r: fsw * 0.42 }, fg);
    const tips = [];
    if (fw.bad) {
      const n = fw.P.length, [xa, ya] = fw.P[n - 2], [xb, yb] = fw.P[n - 1];
      const ux = Math.sign(xb - xa), uy = Math.sign(yb - ya), px = -uy, py = ux, bar = fsw * 1.5;
      const e1 = [xb - ux * brk, yb - uy * brk], e2 = [xb - ux * brk * 0.42, yb - uy * brk * 0.42];
      const tg = ctx.el('g');
      const stub = ctx.el('path', { d: `M${e2[0]} ${e2[1]}L${xb} ${yb}`, fill: 'none' }, tg);
      stub.style.stroke = 'var(--mark-focus)'; stub.style.strokeWidth = fsw + 'px'; stub.style.strokeLinecap = 'butt';
      [e1, e2].forEach(([x, y]) => {
        const b = ctx.el('path', { d: `M${x + px * bar} ${y + py * bar}L${x - px * bar} ${y - py * bar}`, fill: 'none' }, tg);
        b.style.stroke = 'var(--mark-focus)'; b.style.strokeWidth = Math.max(2.5, fsw * 0.5) + 'px'; b.style.strokeLinecap = 'round';
      });
      tips.push(tg);
    }

    const more = hidden ? `외 ${hidden}개` : '';
    const tail = [];
    if (more) tail.push(ctx.text(ctx.svg, more, { x: W, y: H - ts * 0.6, size: ts, cls: 'viz-tick', anchor: 'end', keep: false }));

    const t1 = ctx.enter(boxes, { kind: 'fade', delay: 80, stagger: 50, duration: 380 });
    const t2 = ctx.enter(lines.concat(pads), { kind: 'fade', delay: t1 - 200, stagger: 30, duration: 420 });
    const t3 = ctx.enter(face, { kind: 'grow', axis: 'y', origin: 'center', delay: 200, duration: 600 });
    const t4 = ctx.enter(res && res.g, { kind: 'fade', dy: 8, delay: t3 - 150, duration: 420 });
    const t5 = ctx.enter(fp, { kind: 'draw', delay: Math.max(t2, t4) - 300, duration: 900 });
    ctx.enter([halo, dot].concat(tips).concat(tail), { kind: 'fade', delay: t5 - 250, duration: 300 });
  }
});
