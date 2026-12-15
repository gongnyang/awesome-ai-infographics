/* 작업 의존 그래프(임계 경로): 작업을 단계 열에 놓고 임계 경로를 판 가운데 한 줄 등뼈로 곧게 펴서 진하게, 나머지 작업은 등뼈 위아래 옅은 가지.
   상자 높이는 계획 기간, 선 굵기는 그 선 뒤에서 기다리는 작업 수라 앞쪽 등뼈가 굵고 출시로 갈수록 가늚.
   작업은 흰 면 + 가는 테 상자(임계 작업은 띄우고 짙은 글), 선은 남색 선(임계 경로는 짙고 굵게, 나머지는 옅게).
   임계 경로 위 늦어진 작업 하나만 가로로 넓은 강조 면(높이는 임계 상자의 1.45배·숫자 글자의 2.2배 안, 넓이 판의 6분의 1 안), 그 안에 늦어진 날수와 이름. 이름 글자는 상자 폭에 맞춰 키움. 킷 v1.4 */
VIZ.define({
  schema: { rows: { min: 2, max: 18, row: { label: 'text', days: 'num+', after: 'list?', late: 'num?', short: 'text?' } } },
  draw(ctx, d) {
    const { W, H } = ctx;
    const nar = ctx.narrow;
    let fsz = ctx.fs(16);
    const ts = ctx.fs(14);
    const rad = parseFloat(ctx.css('--mark-radius')) || 0;

    // 작업과 선후: 이름 중복은 앞 것만, 없는 선행 이름은 뺌, 고리는 끊음(위상 정렬에 못 든 작업은 뺌)
    const tasks = [], by = new Map();
    d.rows.forEach((r) => { if (!by.has(r.label)) { const o = { label: r.label, short: r.short || '', dur: r.days, late: r.late > 0 ? r.late : 0, preds: [], succs: [], i: tasks.length }; by.set(r.label, o); tasks.push(o); } });
    d.rows.forEach((r) => { const o = by.get(r.label); if (o.seen) return; o.seen = true; (Array.isArray(r.after) ? r.after : []).forEach((p) => { const q = by.get(String(p)); if (q && q !== o && !o.preds.includes(q)) { o.preds.push(q); q.succs.push(o); } }); });
    const indeg = new Map(tasks.map((o) => [o, o.preds.length]));
    const order = [], queue = tasks.filter((o) => !o.preds.length);
    while (queue.length) { const o = queue.shift(); order.push(o); o.succs.forEach((s) => { indeg.set(s, indeg.get(s) - 1); if (!indeg.get(s)) queue.push(s); }); }
    const live = new Set(order);
    tasks.forEach((o) => { o.preds = o.preds.filter((p) => live.has(p)); o.succs = o.succs.filter((p) => live.has(p)); });
    if (order.length < 2) return ctx.empty('이을 작업이 모자람');

    // 일정: 이른 시작·끝(계획 기간), 임계 경로 = 가장 늦게 끝나는 작업에서 거꾸로 따라감
    order.forEach((o) => { o.es = o.preds.reduce((m, p) => Math.max(m, p.ef), 0); o.ef = o.es + o.dur; });
    const end = order.reduce((a, o) => (o.ef > a.ef ? o : a), order[0]);
    const cp = [end];
    for (let cur = end; cur.preds.length;) { const p = cur.preds.reduce((a, q) => (q.ef > a.ef ? q : a), cur.preds[0]); cp.unshift(p); cur = p; }
    cp.forEach((o) => { o.cp = true; });
    // 뒤에서 기다리는 작업 수(자손 수)
    const desc = (o) => { if (o.dn !== undefined) return o.dn; const s = new Set(); const walk = (x) => x.succs.forEach((y) => { if (!s.has(y)) { s.add(y); walk(y); } }); walk(o); o.dn = s.size; return o.dn; };
    order.forEach(desc);

    // 강조: focus 이름(임계 경로 위), 없으면 임계 경로에서 가장 많이 늦은 작업, 없으면 기간이 가장 긴 임계 작업
    let hub = cp.find((o) => d.focus !== undefined && o.label === String(d.focus));
    if (!hub) hub = cp.reduce((a, o) => (o.late > a.late || (o.late === a.late && o.dur > a.dur) ? o : a), cp[0]);

    // 단계: 앞에서부터 가장 긴 길. 임계 경로 밖 작업은 뒤 작업 바로 앞 단계로 당겨 긴 선을 줄임
    order.forEach((o) => { o.L = o.preds.reduce((m, p) => Math.max(m, p.L + 1), 0); });
    for (let k = order.length - 1; k >= 0; k--) { const o = order[k]; if (o.cp || !o.succs.length) continue; o.L = Math.max(o.L, Math.min(...o.succs.map((s) => s.L)) - 1); }
    let C = Math.max(...order.map((o) => o.L)) + 1;
    let hidden = 0;
    const capC = nar ? 6 : 8;
    if (C > capC) { order.forEach((o) => { if (o.L >= capC) { o.gone = true; hidden += 1; } }); C = capC; }
    const shown = order.filter((o) => !o.gone);
    const cols = Array.from({ length: C }, () => []);
    shown.forEach((o) => cols[o.L].push(o));

    // 열 폭: 강조 열은 넓게, 열 사이는 선 자리
    const fwK = nar ? 2.6 : W >= 760 ? 4.2 : 3, gK = nar ? 0.42 : 0.4;
    const nw = W / ((C - 1) * (1 + gK) + fwK), g = nw * gK, fwW = nw * fwK;
    // 이름 글자: 상자 폭이 넉넉하면 키움(16에서 22까지), 판 높이에도 맞춤
    fsz = ctx.fs(ctx.clamp(Math.min(nw * 0.2, H * 0.042), 16, 22));
    const colX = [];
    let xx = 0;
    for (let c = 0; c < C; c++) { colX[c] = xx; xx += (c === hub.L ? fwW : nw) + g; }
    const colW = (c) => (c === hub.L ? fwW : nw);

    // 위·아래 편 나누기: 임계 작업은 가운데 한 줄, 나머지는 이웃 위치 평균으로 위·아래
    const key = new Map(shown.map((o) => [o, 0]));
    cols.forEach((list) => { let s = -1; list.forEach((o) => { if (!o.cp) { key.set(o, s); s = -s; } }); });
    for (let it = 0; it < 4; it++) {
      shown.forEach((o) => {
        if (o.cp) return;
        const nb = o.preds.concat(o.succs).filter((p) => !p.gone);
        if (nb.length) key.set(o, nb.reduce((a, p) => a + key.get(p), 0) / nb.length + key.get(o) * 0.35);
      });
    }

    // 높이: 계획 기간에 비례(전체 같은 배율), 강조 작업은 판 높이 절반
    const vg = ctx.clamp(H * 0.035, 6, 16);
    const hmin = nar ? fsz * 2.5 : fsz * 2.9;
    const maxDur = Math.max(...shown.map((o) => o.dur), 1);
    let hubH = Math.min(H * 0.48, (W * H / 6) / Math.max(1, fwW));
    let u = (H * 0.3 - hmin) / maxDur;
    const sides = cols.map((list) => {
      const nc = list.filter((o) => !o.cp).sort((a, b) => key.get(a) - key.get(b) || a.i - b.i);
      const up = [], dn = [];
      if (nc.length === 1) (key.get(nc[0]) <= 0 ? up : dn).push(nc[0]);
      else nc.forEach((o, j) => (j < Math.ceil(nc.length / 2) ? up : dn).push(o));
      return { up, dn, spine: list.find((o) => o.cp) };
    });
    sides.forEach((sd, c) => {
      const sp = sd.spine;
      [sd.up, sd.dn].forEach((list) => {
        if (!list.length) return;
        const S = list.reduce((a, o) => a + o.dur, 0), k = list.length;
        const fixed = sp === hub ? hubH / 2 : (sp ? hmin / 2 : 0);
        const room = H / 2 - fixed - (sp ? vg : 0) - k * hmin - (k - 1) * vg;
        const denom = S + (sp && sp !== hub ? sp.dur / 2 : 0);
        u = Math.min(u, room / Math.max(denom, 1e-6));
      });
    });
    u = Math.max(0, u);
    // 강조 작업 높이: 임계 경로 다른 작업 가운데 가장 큰 상자의 1.45배까지만(세로로 긴 강조 판 금지)
    const cpMax = Math.max(hmin, ...shown.filter((o) => o.cp && o !== hub).map((o) => hmin + o.dur * u));
    hubH = Math.min(hubH, cpMax * 1.45);
    const hOf = (o) => (o === hub ? hubH : hmin + o.dur * u);
    let squeeze = 1;
    sides.forEach((sd) => {
      const sp = sd.spine, half = sp ? hOf(sp) / 2 + vg : 0;
      [sd.up, sd.dn].forEach((list) => {
        const need = list.reduce((a, o) => a + hOf(o), 0) + Math.max(0, list.length - 1) * vg;
        if (need > H / 2 - half) squeeze = Math.min(squeeze, Math.max(0.4, (H / 2 - half - Math.max(0, list.length - 1) * vg) / Math.max(1, list.reduce((a, o) => a + hOf(o), 0))));
      });
    });
    const hFinal = (o) => (o === hub ? hubH : Math.max(fsz * 1.6, hOf(o) * squeeze));
    sides.forEach((sd, c) => {
      const sp = sd.spine, cx = colX[c], cw = colW(c);
      const place = (o, y) => { o.h = hFinal(o); o.w = o === hub ? cw : nw; o.x = cx + (cw - o.w) / 2; o.y = y; };
      if (sp) place(sp, H / 2 - hFinal(sp) / 2);
      let yy = sp ? sp.y - vg : H / 2 - vg / 2;
      sd.up.slice().reverse().forEach((o) => { place(o, yy - hFinal(o)); yy = o.y - vg; });
      yy = sp ? sp.y + sp.h + vg : H / 2 + vg / 2;
      sd.dn.forEach((o) => { place(o, yy); yy = o.y + o.h + vg; });
    });

    // 선: 굵기 = 받는 작업과 그 뒤에서 기다리는 작업 수. 변마다 건너편 위치 순으로 붙여 쌓음
    const edges = [];
    shown.forEach((o) => o.succs.forEach((s) => { if (!s.gone) edges.push({ s: o, t: s, n: s.dn + 1, cp: o.cp && s.cp }); }));
    const nmax = Math.max(...edges.map((e) => e.n), 1);
    const wMax = ctx.clamp(nw * 0.13, 5, 18);
    edges.forEach((e) => { e.w = ctx.clamp(1.5 + (wMax - 1.5) * ctx.div(e.n, nmax), 1.5, wMax); });
    const stack = (o, list, end, other) => {
      list.sort((a, b) => (a[other].y + a[other].h / 2) - (b[other].y + b[other].h / 2));
      const gap = 2, tot = list.reduce((a, e) => a + e.w, 0) + gap * Math.max(0, list.length - 1);
      const k = tot > o.h * 0.9 ? (o.h * 0.9) / tot : 1;
      let y = o.y + o.h / 2 - (tot * k) / 2;
      list.forEach((e) => { e[end] = y + (e.w * k) / 2; y += (e.w + gap) * k; });
    };
    shown.forEach((o) => { stack(o, edges.filter((e) => e.s === o), 'y0', 't'); stack(o, edges.filter((e) => e.t === o), 'y1', 's'); });
    const back = [], spine = [];
    edges.forEach((e) => {
      const x0 = e.s.x + e.s.w, x1 = e.t.x, mx = (x0 + x1) / 2;
      const p = ctx.el('path', { class: 'viz-pipe ' + (e.cp ? 'r1' : 'r4'), d: `M${x0} ${e.y0}C${mx} ${e.y0} ${mx} ${e.y1} ${x1} ${e.y1}`, fill: 'none' });
      p.style.strokeWidth = (e.cp ? e.w : Math.max(1.5, e.w * 0.6)) + 'px';
      p.style.strokeLinecap = 'butt';
      if (e.cp && e.t === hub) p.style.stroke = ctx.focusStroke({ x1: x0, y1: 0, x2: x1, y2: 0 });
      (e.cp ? spine : back).push(p);
    });

    // 작업 상자: 흰 면 + 가는 테. 임계 작업은 띄우고 짙은 글, 나머지는 옅은 글. 이름과 기간은 상자 안
    const boxes = [];
    const unit = d.unit || '일';
    shown.forEach((o) => {
      if (o === hub) return;
      const g = ctx.el('g');
      const bx = ctx.el('rect', { class: 'viz-box' + (o.cp ? ' is-lift' : ''), x: o.x + 0.5, y: o.y + 0.5, width: o.w - 1, height: o.h - 1, rx: Math.max(rad * 1.5, 8) }, g);
      if (o.cp) { bx.style.stroke = 'var(--ink-ramp-2)'; bx.style.strokeWidth = '1.5px'; }
      const nameCls = o.cp ? 'viz-label is-focus' : 'viz-label', valCls = o.cp ? 'viz-value' : 'viz-tick';
      // 이름(어절 두 줄까지, 안 들어가면 짧은 이름) + 기간. 어절을 글자로 쪼개야 하면 짧은 이름으로
      const pad = ctx.clamp(o.w * 0.1, 5, 12), mw = o.w - pad * 2, lh = fsz * 1.16, vs = ctx.fs(fsz * 1.08);
      const lst = { size: fsz, cls: 'viz-in-label', weight: 600 };
      const val = ctx.fmt(o.dur, { format: 'integer', unit: false }) + unit;
      const fitName = (nm, n, brk) => { if (!nm) return null; if (!brk && nm.split(/\s+/).some((wd) => ctx.measure(wd, lst) > mw)) return null; const ls = ctx.wrap(nm, mw, lst, n); return ls.some((l) => /…$/.test(l)) ? null : ls; };
      const valOk = ctx.measure(val, { size: vs, cls: 'viz-in-value' }) <= mw;
      let lines = null, withVal = false;
      for (const [nm, n, v, brk] of [[o.label, 2, true], [o.short, 2, true], [o.label, 2, false], [o.short, 1, false], [o.short || o.label, 2, true, true], [o.short || o.label, 2, false, true]]) {
        const ls = fitName(nm, n, brk);
        if (!ls || (v && !valOk)) continue;
        if (pad * 1.1 + ls.length * lh + (v ? vs * 1.15 : 0) <= o.h) { lines = ls; withVal = v; break; }
      }
      if (lines) {
        const tot = lines.length * lh + (withVal ? vs * 1.15 : 0);
        let ty = o.y + (o.h - tot) / 2 + lh / 2;
        lines.forEach((l) => { ctx.text(g, l, { x: o.x + pad, y: ty, size: fsz, cls: nameCls, weight: o.cp ? 650 : 600, keep: false }); ty += lh; });
        if (withVal) ctx.text(g, val, { x: o.x + pad, y: ty - lh / 2 + vs * 0.62, size: vs, cls: valCls, weight: 600, keep: false });
      } else if (valOk && o.h >= vs * 1.3) ctx.text(g, val, { x: o.x + pad, y: o.y + o.h / 2, size: vs, cls: valCls, weight: 600, keep: false });
      boxes.push(g);
    });

    // 강조 작업: 면 + 늦어진 날수(없으면 기간)
    const lateV = hub.late > 0;
    const sub = hub.dn ? `뒤에서 기다리는 작업 ${hub.dn}개` : '마지막 작업';
    // 이름은 끝까지 남김: 이름+딸린 글 → 이름 → 짧은 이름 → 숫자만
    const nm = hub.label + (lateV ? ' 지연' : ''), sn = hub.short ? hub.short + (lateV ? ' 지연' : '') : '';
    let face, res;
    // 강조 면 높이는 숫자 글자 높이의 2.2배 안. 숫자 오른쪽에 이름(두 줄까지)·딸린 글을 두는 꼴부터 차례로 보고,
    // 숫자가 폭에 막혀 면보다 작으면 면을 가운데 기준으로 낮춤(선 자리는 그대로)
    let fb = { x: hub.x, y: hub.y, w: hub.w, h: hub.h };
    // 이름이 두 줄 안에 안 들어가 말줄임이 붙으면 짧은 이름으로
    const lsz = ctx.fs(parseFloat(ctx.css('--num-label-size')) || 24);
    const cut = (t) => ctx.wrap(t, fb.w * 0.42, { size: lsz, cls: 'viz-in-name' }, 2).some((l) => /…$/.test(l));
    const sideNm = cut(nm) && sn ? sn : nm;
    const tries = [
      { align: 'side', label: sideNm, sub, labelLines: 2, labelMaxW: fb.w * 0.42, min: ctx.fs(30), shrink: false },
      { align: 'side', label: sideNm, labelLines: 2, labelMaxW: fb.w * 0.42, min: ctx.fs(30), shrink: false },
      { align: 'bl', label: nm, min: ctx.fs(30), shrink: false },
      sn ? { align: 'bl', label: sn, min: ctx.fs(26), shrink: false } : null,
      { align: 'bl', min: ctx.fs(20) }
    ].filter(Boolean);
    const put = (box, t) => {
      face = ctx.focusFill(ctx.svg, { ...box, r: Math.max(rad * 2.5, 6) }, { dir: 'y' });
      return ctx.numberIn(ctx.svg, { box, value: lateV ? hub.late : hub.dur, sign: lateV, digits: 0, unit, on: face, out: 'none', kind: 'diagram', ...t });
    };
    const within = (r, box) => r.g && r.block && r.block.y >= box.y - 1;
    res = { g: null };
    for (const t of tries) {
      let r = put(fb, t);
      if (!within(r, fb)) { face.remove(); if (r.g) r.g.remove(); continue; }
      const nh = Math.max(r.box.h * 2.2, fsz * 2.8);
      if (nh < fb.h - 1) {
        const fb2 = { x: fb.x, y: hub.y + (hub.h - nh) / 2, w: fb.w, h: nh };
        face.remove(); r.g.remove();
        r = put(fb2, t);
        if (!within(r, fb2)) { face.remove(); if (r.g) r.g.remove(); r = put(fb, t); } else fb = fb2;
      }
      res = r; break;
    }
    if (!res.g && !face) face = ctx.focusFill(ctx.svg, { ...fb, r: Math.max(rad * 2.5, 6) }, { dir: 'y' });
    if (!res.g) ctx.text(ctx.svg, hub.short || hub.label, { x: hub.x + hub.w / 2, y: hub.y + hub.h / 2, size: fsz, cls: 'viz-in-name ' + ctx.onClass(face), anchor: 'middle', maxW: hub.w - 8, keep: false });

    const tail = [];
    if (hidden) tail.push(ctx.text(ctx.svg, `외 ${hidden}개`, { x: W, y: H - ts * 0.6, size: ts, cls: 'viz-tick', anchor: 'end', keep: false }));

    const t1 = ctx.enter(back, { kind: 'fade', delay: 60, duration: 320 });
    const t2 = ctx.enter(boxes, { kind: 'fade', delay: 60, stagger: 20, duration: 320 });
    const t3 = ctx.enter(face, { kind: 'grow', axis: 'y', origin: 'center', delay: 150, duration: 480 });
    ctx.enter(res && res.g, { kind: 'fade', dy: 8, delay: t3 - 150, duration: 360 });
    ctx.enter(spine, { kind: 'draw', delay: Math.max(t1, t2) - 250, stagger: 70, duration: 420 });
    ctx.enter(tail, { kind: 'fade', delay: t3, duration: 300 });
  }
});
