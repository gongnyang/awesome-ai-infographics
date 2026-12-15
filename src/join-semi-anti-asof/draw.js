/* 세미·안티·시점 결합 한 장. 위 두 줄은 키 필터: 주문 6칸을 같은 열에 두고 남는 행은 흰 상자, 빠지는 행은 점선 윤곽.
   아래는 시점 결합(as-of): 주문 줄과 결제 줄 두 트랙을 시간 축에 놓고, 주문마다 시각 이하 마지막 결제로 가는 가는 남색 선.
   마지막 주문의 짝만 강조 선(그라디언트)과 줄기, 줄기 끝 받침 안에 그 결제 시각. 킷 v1.4 */
VIZ.define({
  schema: { rows: { min: 1, max: 6, row: { label: 'text', value: 'num' } } },
  fields: { payments: 'list' },
  draw(ctx, d) {
    const { W, H, svg } = ctx;
    if (W < 220 || H < 160) return ctx.empty('판이 너무 작음');
    const ts = ctx.fs(14), fs = ctx.fs(16), hs = ctx.fs(17);
    const mw = (s, z, c, w) => ctx.measure(s, { size: z, cls: c, weight: w });
    const orders = d.rows.map((r) => ({ key: String(r.label), t: r.value }));
    const pays = (d.payments || []).filter((p) => p && Number.isFinite(p.value)).map((p) => ({ key: String(p.label), t: p.value })).sort((a, b) => a.t - b.t);
    const keys = new Set(pays.map((p) => p.key));
    const n = orders.length;

    // 왼쪽 이름 칸과 그림 칸
    const narrow = W < 520;
    const tags = !narrow && H >= 380;
    const leftW = narrow ? ctx.clamp(W * 0.2, 56, 90) : ctx.clamp(W * 0.17, 96, 168);
    const gx0 = leftW + ctx.clamp(W * 0.02, 6, 18), gx1 = W - ctx.clamp(W * 0.015, 4, 14);
    const gw = gx1 - gx0;

    // 세로 배분: 키 필터 2줄(위 38%), 시점 결합(아래)
    const rowH = ctx.clamp(H * 0.155, ts * 2.1, 76);
    const rowGap = ctx.clamp(H * 0.025, 4, 16);
    const yS = 0, yA = rowH + rowGap;
    const sec2 = yA + rowH + ctx.clamp(H * 0.07, 10, 40);
    const plH = ctx.clamp(H * 0.19, ts * 2.9, 96);
    const yPl = H - plH;
    const yPay = yPl - ctx.clamp(H * 0.1, ts * 2.3, 56);
    const yOrd = sec2 + ctx.clamp((yPay - sec2) * 0.32, ts * 1.6, 60);

    const marks = [], pipes = [], texts = [];
    const head = (y, name, tag) => {
      const g = ctx.el('g');
      ctx.text(g, name, { x: 0, y: y - (tags ? ts * 0.55 : 0), size: narrow ? ts : hs, cls: 'viz-label', weight: 700, maxW: leftW, keep: false });
      if (tags) ctx.text(g, tag, { x: 0, y: y + hs * 0.6, size: ts, cls: 'viz-tick viz-mono', maxW: leftW, keep: false });
      texts.push(g);
    };

    // 1) 키 필터 두 줄
    const colW = gw / n;
    const bw = Math.min(colW * 0.78, 120), bh = rowH * 0.78;
    [[true, yS], [false, yA]].forEach(([semi, y0]) => {
      const kept = orders.filter((o) => keys.has(o.key) === semi).length;
      head(y0 + rowH / 2, semi ? '결제 있음' : '결제 없음', (semi ? 'semi' : 'anti') + ` · ${kept}행`);
      orders.forEach((o, j) => {
        const cx = gx0 + colW * (j + 0.5), y = y0 + (rowH - bh) / 2, x = cx - bw / 2;
        const keep = keys.has(o.key) === semi, g = ctx.el('g');
        if (keep) {
          ctx.el('rect', { class: 'viz-box is-lift', x, y, width: bw, height: bh, rx: Math.min(10, bh / 3) }, g);
          const tw = Math.min(mw(o.key, fs, 'viz-label', 700), bw * 0.5);
          const tl = ctx.fmt(o.t, { unit: false, format: Math.abs(o.t) >= 1e4 ? 'compact' : 'number' }) + '분';
          const showT = bw >= tw + mw(tl, ts, 'viz-tick') + ts * 1.4;
          ctx.text(g, o.key, { x: showT ? x + ts * 0.6 : cx, y: y + bh / 2, size: fs, cls: 'viz-label', weight: 700, anchor: showT ? 'start' : 'middle', maxW: showT ? tw : bw - 8, keep: false });
          if (showT) ctx.text(g, tl, { x: x + bw - ts * 0.6, y: y + bh / 2, size: ts, cls: 'viz-tick', anchor: 'end', keep: false });
        } else {
          ctx.el('rect', { class: 'viz-outline is-plan', x: x + 0.75, y: y + 0.75, width: bw - 1.5, height: bh - 1.5, rx: Math.min(10, bh / 3), opacity: 0.55 }, g);
          ctx.text(g, o.key, { x: cx, y: y + bh / 2, size: ts, cls: 'viz-tick', anchor: 'middle', maxW: bw - 8, keep: false }).setAttribute('opacity', 0.55);
        }
        marks.push(g);
      });
    });

    // 2) 시점 결합: 두 트랙
    head(yOrd, '주문 시각', 'order');
    head(yPay, '직전 결제', 'as-of');
    const times = orders.map((o) => o.t).concat(pays.map((p) => p.t));
    const tk = ctx.ticks(Math.min(0, ...times), Math.max(...times), 5);
    const pad = ctx.clamp(gw * 0.03, 10, 24);
    const lin = (v) => gx0 + pad + (gw - pad * 2) * (v - tk.lo) / Math.max(1e-9, tk.hi - tk.lo);
    // 시각이 몰려 마디가 겹치면 순서 칸(같은 시각은 결제가 먼저)으로 바꿈
    const nr0 = ctx.clamp(Math.min(H * 0.04, colW * 0.22), 9, 15);
    const minGap = (arr) => { const xs = arr.map(lin).sort((a, b) => a - b); let m = Infinity; for (let i = 1; i < xs.length; i++) m = Math.min(m, xs[i] - xs[i - 1]); return m; };
    const crowd = minGap(orders.map((o) => o.t)) < nr0 * 2.6 || minGap(pays.map((p) => p.t)) < nr0 * 2.9;
    const ev = pays.map((p) => ({ o: p, t: p.t, k: 0 })).concat(orders.map((o) => ({ o, t: o.t, k: 1 }))).sort((a, b) => a.t - b.t || a.k - b.k);
    const slot = new Map(ev.map((e, i) => [e.o, gx0 + pad + (gw - pad * 2) * (ev.length > 1 ? i / (ev.length - 1) : 0.5)]));
    const pos = (m) => (crowd ? slot.get(m) : lin(m.t));
    const slotW = crowd ? (gw - pad * 2) / Math.max(1, ev.length - 1) : Math.min(minGap(orders.map((o) => o.t)), minGap(pays.map((p) => p.t)));
    [yOrd, yPay].forEach((y) => pipes.push(ctx.el('line', { class: 'viz-hair', x1: gx0, y1: y, x2: gx1, y2: y })));
    // 시간 눈금: 두 트랙 사이 아주 옅은 세로 털선
    if (!crowd) tk.values.forEach((v) => {
      const ln = ctx.el('line', { class: 'viz-hair', x1: lin(v), y1: yOrd, x2: lin(v), y2: yPay, opacity: 0.35 });
      pipes.push(ln);
    });

    const last = orders.reduce((a, b) => (b.t > a.t ? b : a), orders[0]);
    const match = (o) => pays.filter((p) => p.t <= o.t).pop();
    const nr = nr0;
    const pw = ctx.clamp(nr * 2.6, 22, 38), ph = nr * 1.5;
    let fx = null, fp = null;

    // 짝 잇는 선(주문 → 직전 결제)
    orders.forEach((o) => {
      const p = match(o);
      if (!p) return;
      const x1 = pos(o), x2 = pos(p), yb = yOrd + nr, ye = yPay - ph / 2 - 1;
      const my = (yb + ye) / 2;
      const dd = `M${x1},${yb} C${x1},${my} ${x2},${my} ${x2},${ye - (o === last ? 7 : 0)}`;
      const ln = ctx.el('path', { class: 'viz-pipe r3', d: dd, fill: 'none' });
      if (o === last) {
        ln.style.stroke = ctx.focusStroke({ x1, y1: yb, x2, y2: ye });
        ln.style.strokeWidth = '3px';
        pipes.push(ctx.arrowHead(svg, { x: x2, y: ye, dir: 'down', size: 8, cls: 'viz-arrow is-focus', fill: ln.style.stroke }));
        fx = x2; fp = p;
      } else ln.style.strokeWidth = '1.5px';
      pipes.push(ln);
    });

    // 주문 마디(시각은 위)
    orders.forEach((o) => {
      const x = pos(o), g = ctx.el('g'), has = !!match(o);
      ctx.el('circle', { class: has ? 'viz-node' : 'viz-outline is-plan', cx: x, cy: yOrd, r: nr }, g);
      ctx.text(g, o.key, { x, y: yOrd, size: ts, cls: has ? 'viz-label' : 'viz-tick', weight: 700, anchor: 'middle', maxW: nr * 1.7, keep: false });
      ctx.text(g, ctx.fmt(o.t, { unit: false, format: Math.abs(o.t) >= 1e4 ? 'compact' : 'number' }) + '분', { x, y: yOrd - nr - ts * 0.75, size: ts, cls: 'viz-tick', anchor: 'middle', maxW: Math.max(nr * 2, slotW - 4), keep: false });
      marks.push(g);
    });
    // 첫 주문 앞에 결제가 없으면 짧은 설명
    const first = orders.reduce((a, b) => (b.t < a.t ? b : a), orders[0]);
    if (!match(first) && !narrow) {
      const s = '앞선 결제 없음', x = pos(first) + nr + ts * 0.5;
      const nxt = orders.filter((o) => o.t > first.t).reduce((a, b) => Math.min(a, pos(b)), Infinity);
      if (x + mw(s, ts, 'viz-tick') < nxt - nr - 4) texts.push(ctx.text(svg, s, { x, y: yOrd + nr + ts * 0.9, size: ts, cls: 'viz-tick', keep: false }));
    }

    // 결제 캡슐(시각은 아래). 강조 결제는 받침이 대신 보임
    pays.forEach((p) => {
      const x = pos(p), g = ctx.el('g');
      if (p === fp) return;
      ctx.el('rect', { class: 'viz-cap', x: x - pw / 2, y: yPay - ph / 2, width: pw, height: ph, rx: ph / 2 }, g);
      ctx.text(g, p.key, { x, y: yPay, size: ts, cls: 'viz-label', anchor: 'middle', maxW: pw - 6, keep: false });
      if (yPl - (yPay + ph / 2) >= ts * 1.4) ctx.text(g, ctx.fmt(p.t, { unit: false, format: Math.abs(p.t) >= 1e4 ? 'compact' : 'number' }) + '분', { x, y: yPay + ph / 2 + ts * 0.85, size: ts, cls: 'viz-tick', anchor: 'middle', maxW: Math.max(pw, slotW - 4), keep: false });
      marks.push(g);
    });

    // 강조: 결제 캡슐에서 내려오는 줄기 + 받침
    let face = null, res = null;
    if (fp) {
      const plW = ctx.clamp(W * 0.3, 150, 280);
      const plX = ctx.clamp(fx - plW * 0.62, gx0, gx1 - plW);
      const sw = Math.max(pw, ts * 2.4);
      face = ctx.focusFill(svg, { stem: { x: fx - sw / 2, y: yPay - ph / 2, w: sw, h: yPl - (yPay - ph / 2) }, plinth: { x: plX, y: yPl, w: plW, h: plH }, side: 'bottom', r: 14, fillet: 10 }, { dir: 'x' });
      texts.push(ctx.text(svg, fp.key, { x: fx, y: yPay, size: ts, cls: ctx.onClass(face, fx, yPay), weight: 700, anchor: 'middle', maxW: sw - 6, keep: false }));
      const base = { box: face.vizPlinth, value: fp.t, format: Math.abs(fp.t) >= 1e4 ? 'compact' : 'number', unit: '분', on: face, out: 'none', kind: 'diagram', min: ctx.fs(18) };
      const tries = [{ label: `주문 ${String(last.key).slice(0, 8)} 직전 결제`, labelLines: 2, labelMaxW: Math.max(60, plW * 0.42) }, { label: '직전 결제', labelMaxW: plW * 0.42 }, { label: '직전 결제' }, {}];
      if (plH < ts * 3.6) tries.shift();
      for (let i = 0; i < tries.length; i += 1) {
        res = ctx.numberIn(svg, { ...base, ...tries[i], shrink: false });
        if (res.g && (i === tries.length - 1 || res.size >= plH * 0.4)) break;
        if (res.g) { res.g.remove(); res = null; }
      }
    }

    const e1 = ctx.enter(marks, { kind: 'fade', stagger: 16, duration: 300 });
    ctx.enter(pipes, { kind: 'fade', delay: e1 * 0.5, duration: 360 });
    ctx.enter(texts, { kind: 'fade', delay: 80, duration: 360 });
    const e2 = ctx.enter(face, { kind: 'fade', dy: -8, delay: e1 * 0.8, duration: 520 });
    ctx.enter(res && res.g, { kind: 'fade', dy: 6, delay: e2 - 200, duration: 400 });
  }
});
