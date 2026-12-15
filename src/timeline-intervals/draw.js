/* 묶음 줄별 기간 막대: 오늘 선에 걸친 막대 하나를 굵은 강조 면으로 키워 그 안에 이름과 끝 날짜, 끝난 막대는 채움·예정 막대는 점선 윤곽. 킷 v1.1 */
VIZ.define({
  schema: { rows: { min: 1, max: 16, row: { label: 'text', start: 'text', end: 'text', group: 'text?', status: 'text?' } } },
  fields: { year: 'num?', today: 'text?' },
  draw(ctx, d) {
    const { W, H } = ctx;
    const fs = ctx.fs(16), ts = ctx.fs(15);
    const Y = Number.isInteger(d.year) && d.year >= 1900 && d.year <= 2200 ? d.year : 2026;
    const DAY = 864e5;
    const parse = (s) => {
      const m = /^(?:(\d{4})-)?(\d{1,2})-(\d{1,2})$/.exec(String(s || '').trim());
      if (!m) return null;
      const t = Date.UTC(m[1] ? +m[1] : Y, +m[2] - 1, +m[3]);
      return Number.isFinite(t) && +m[2] >= 1 && +m[2] <= 12 ? t : null;
    };
    const md = (t) => { const x = new Date(t); return `${x.getUTCMonth() + 1}.${String(x.getUTCDate()).padStart(2, '0')}`; };
    const rows = d.rows.map((r) => {
      let a = parse(r.start), b = parse(r.end);
      if (a !== null && b !== null && b < a) [a, b] = [b, a];
      return { label: r.label, group: r.group || '', status: r.status || '', a, b };
    }).filter((r) => r.a !== null && r.b !== null);
    if (!rows.length) return ctx.empty('날짜를 읽을 수 있는 행이 없음');
    const n = rows.length;
    const lo0 = Math.min(...rows.map((r) => r.a)), hi0 = Math.max(...rows.map((r) => r.b));
    const s0 = new Date(lo0), e0 = new Date(hi0);
    const lo = Date.UTC(s0.getUTCFullYear(), s0.getUTCMonth(), 1), hi = Date.UTC(e0.getUTCFullYear(), e0.getUTCMonth() + 1, 1);
    const today = parse(d.today);
    const st = (r) => (/끝/.test(r.status) ? 'done' : /예정/.test(r.status) ? 'plan' : /진행/.test(r.status) ? 'now'
      : today === null ? 'done' : r.b < today ? 'done' : r.a > today ? 'plan' : 'now');
    rows.forEach((r) => { r.st = st(r); });
    let fi = ctx.focus(rows, undefined, { fallback: 'none' });
    if (fi < 0) fi = today !== null ? rows.findIndex((r) => r.a <= today && today <= r.b + DAY) : -1;
    if (fi < 0) fi = rows.findIndex((r) => r.st === 'now');

    // 묶음 줄: 같은 group은 한 줄에, 기간이 겹치면 줄 안에서 아래 칸으로
    const groups = [];
    rows.forEach((r, i) => {
      let g = groups.find((q) => q.name === r.group);
      if (!g) { g = { name: r.group, subs: [] }; groups.push(g); }
      let sub = g.subs.find((q) => q.every((j) => rows[j].b + DAY <= r.a || r.b + DAY <= rows[j].a));
      if (!sub) { sub = []; g.subs.push(sub); }
      sub.push(i);
    });
    const subs = [];
    groups.forEach((g, gi) => g.subs.forEach((q) => subs.push({ gi, items: q.sort((u, v) => rows[u].a - rows[v].a), f: q.includes(fi) })));
    const named = groups.some((g) => g.name);
    const gw = named ? ctx.clamp(Math.max(...groups.map((g) => ctx.measure(g.name, { size: fs, cls: 'viz-label is-focus' }))) + fs * 1.4, fs * 3, W * 0.16) : 0;
    const top = fs * 2.1, bot = ts * 2.2, gg = groups.length > 1 ? ctx.clamp(fs * 1.1, 6, 22) : 0;
    const gap = ctx.clamp(H * 0.012, 2, 8);
    const room = Math.max(0, H - top - bot - gg * (groups.length - 1) - gap * (subs.length - groups.length));
    // 강조 막대가 든 칸은 판 높이 약 42%
    const others = subs.filter((q) => !q.f).length;
    const wf = others ? Math.max(1, 0.42 * others / 0.58) : 1;
    const wsum = subs.reduce((t, q) => t + (q.f ? wf : 1), 0);
    subs.forEach((q) => { q.h = room * (q.f ? wf : 1) / wsum; });
    const x = ctx.linear([lo, hi], [gw, W]);
    const rad = parseFloat(ctx.css('--mark-radius')) || 0;

    // 달 이름. 해를 넘는 축이면 해가 바뀌는 눈금(과 첫 눈금)에 연도를 붙이고, 그 눈금은 늘 보임
    const ticks = [];
    const months = [];
    for (let t = lo; t < hi; ) { const dt = new Date(t); const nx = Date.UTC(dt.getUTCFullYear(), dt.getUTCMonth() + 1, 1); months.push([t, nx, dt.getUTCMonth() + 1, dt.getUTCFullYear()]); t = nx; }
    const multiYear = months.length > 0 && months[0][3] !== months[months.length - 1][3];
    const mw = (x(hi) - x(lo)) / Math.max(1, months.length);
    const every = Math.max(1, Math.ceil(ctx.measure('12월', { size: ts, cls: 'viz-tick' }) * 1.6 / Math.max(1, mw)));
    const tickOf = (k) => { const [a, b, m, yr] = months[k]; return { k, cx: (x(a) + x(b)) / 2, s: multiYear && (k === 0 || m === 1) ? `${yr}년 ${m}월` : `${m}월`, yr: multiYear && (k === 0 || m === 1) }; };
    const want = months.map((_, k) => tickOf(k)).filter((q) => q.yr || k0(q.k));
    function k0(k) { return k % every === 0; }
    want.forEach((q) => { q.w = ctx.measure(q.s, { size: ts, cls: q.yr ? 'viz-tick is-year' : 'viz-tick' }); });
    const kept = [];
    want.slice().sort((a, b) => (b.yr - a.yr) || (a.k - b.k)).forEach((q) => {
      const l = Math.max(gw, Math.min(W - q.w, q.cx - q.w / 2));
      if (kept.some((o) => l < o.r + ts * 0.6 && o.l < l + q.w + ts * 0.6)) return;
      kept.push({ l, r: l + q.w, q });
    });
    kept.forEach(({ l, q }) => {
      const t = ctx.text(ctx.svg, q.s, { x: l + q.w / 2, y: H - ts * 0.8, size: ts, cls: 'viz-tick', anchor: 'middle' });
      if (q.yr) t.style.fontWeight = '600';
      ticks.push(t);
    });
    const axis = ctx.el('line', { class: 'viz-axis', x1: gw, x2: W, y1: H - bot + gap, y2: H - bot + gap });

    // 오늘 선(막대 뒤)
    const late = [];
    let tx = null, lineG = null;
    if (today !== null && today >= lo && today <= hi) {
      tx = x(today);
      // 지난 기간은 옅은 면으로 깔고 오늘 선은 이름표를 피해 나중에 그음
      late.push(ctx.el('rect', { class: 'viz-mark s5', x: gw, y: top - fs * 0.5, width: Math.max(0, tx - gw), height: H - bot + gap - top + fs * 0.5, rx: 0, opacity: 0.45, stroke: 'none' }));
      lineG = ctx.el('g');
      late.push(lineG);
      late.push(ctx.text(ctx.svg, `오늘 ${md(today)}`, { x: tx, y: top * 0.4, size: fs, cls: 'viz-label is-focus', anchor: 'middle' }));
    }

    // 막대
    const bars = [], labs = [];
    let face = null, res = null, y = top, prevG = -1;
    const laneY = groups.map(() => [Infinity, -Infinity]);
    subs.forEach((q) => {
      if (prevG >= 0 && q.gi !== prevG) y += gg - gap;
      prevG = q.gi;
      const h = q.h;
      laneY[q.gi] = [Math.min(laneY[q.gi][0], y), Math.max(laneY[q.gi][1], y + h)];
      q.items.forEach((i, k) => {
        const r = rows[i];
        const bx = x(r.a), bw = Math.max(3, x(r.b + DAY) - bx);
        const box = { x: bx, y, w: bw, h };
        const prevEnd = k ? x(rows[q.items[k - 1]].b + DAY) : gw, nextStart = k < q.items.length - 1 ? x(rows[q.items[k + 1]].a) : W;
        const span = `${md(r.a)}–${md(r.b)}`;
        if (i === fi) {
          const left = today !== null && today <= r.b ? Math.round((r.b - today) / DAY) : null;
          // 단위 글자(숫자 × 비율)가 글자 하한 밑으로 가지 않게 숫자 최소 크기를 올림
          const ratio = parseFloat(ctx.css('--num-unit-ratio')) || 0.4;
          const nmin = Math.max(ctx.fs(36), Math.ceil(ctx.fs(12) / ratio));
          const sub = `${md(r.a)} 시작` + (left !== null ? ` · ${left}일 남음` : '');
          // 숫자(끝 날짜)는 면 안. 이름·시작일이 안 들어가면 빼지 않고 막대 밖 옆, 그래도 안 되면 막대 위로
          const put = (bx2) => {
            const f2 = ctx.focusFill(ctx.svg, { ...bx2, r: Math.min(rad * 2, bx2.h / 3) }, { dir: 'x' });
            const base = { box: bx2, value: md(r.b), unit: '까지', on: f2, out: 'none', align: 'bl', min: nmin };
            let rr = ctx.numberIn(ctx.svg, { ...base, label: r.label, sub }), lost = rr.g ? rr.dropped : ['sub', 'label'];
            if (!rr.g) rr = ctx.numberIn(ctx.svg, { ...base, unit: '', min: ctx.fs(22) });
            return { f2, rr, lost };
          };
          let p = put(box);
          const lostLab = p.lost.includes('label'), lostSub = p.lost.includes('sub');
          const short = `${md(r.a)} 시작`;
          const lft = Math.max(prevEnd, q.lastRight || gw), pad = fs * 0.6;
          const wL = ctx.measure(r.label, { size: fs, cls: 'viz-label is-focus' });
          const wS = (t2) => ctx.measure(t2, { size: ts, cls: 'viz-tick' });
          // 옆자리: [이름, 시작·남은 날] → [이름, 시작] 순으로 들어가는 쪽
          let side = 0, lines = [];
          if (lostSub) {
            const opts = (lostLab ? [[r.label, sub], [r.label, short]] : [[sub], [short]]);
            const hOk = (ls) => h >= (ls.length > 1 ? fs * 1.3 + ts * 1.4 : ts * 1.3);
            const rRoom = nextStart - (bx + bw) - pad * 2, lRoom = bx - lft - pad * 2;
            for (const ls of opts) {
              const lw = Math.max(...ls.map((t2, k) => (lostLab && !k ? wL : wS(t2))));
              if (!hOk(ls)) continue;
              if (rRoom >= lw) { side = 1; lines = ls; break; }
              if (lRoom >= lw) { side = -1; lines = ls; break; }
            }
          }
          const aboveH = fs * 1.5;
          if (lostSub && !side && h - aboveH >= ctx.fs(22) * 1.2) {
            // 옆자리가 없으면 막대를 낮추고 그 위에 이름 · 시작일 한 줄(앞 막대 끝과 판 끝 사이)
            p.f2.remove(); if (p.rr.g) p.rr.g.remove();
            p = put({ x: bx, y: y + aboveH, w: bw, h: h - aboveH });
            const g = ctx.el('g'), gapW = fs * 0.5, avail = W - lft;
            const w1 = lostLab ? wL : 0;
            const rest = [sub, short].find((t2) => w1 + (w1 ? gapW : 0) + wS(t2) <= avail) || '';
            const tw = w1 + (rest ? (w1 ? gapW : 0) + wS(rest) : 0);
            const ax = ctx.clamp(bx, lft, Math.max(lft, W - tw)), ly = y + aboveH * 0.45;
            if (lostLab) ctx.text(g, r.label, { x: ax, y: ly, size: fs, cls: 'viz-label is-focus', maxW: avail, keep: false });
            if (rest) ctx.text(g, rest, { x: ax + (w1 ? w1 + gapW : 0), y: ly, size: ts, cls: 'viz-tick', keep: false });
            labs.push(g);
          } else if (side) {
            const g = ctx.el('g'), anchor = side > 0 ? 'start' : 'end', x0 = side > 0 ? bx + bw + pad : bx - pad, cy = y + h / 2;
            if (lines.length > 1) {
              ctx.text(g, lines[0], { x: x0, y: cy - ts * 0.7, size: fs, cls: 'viz-label is-focus', anchor, keep: false });
              ctx.text(g, lines[1], { x: x0, y: cy + fs * 0.7, size: ts, cls: 'viz-tick', anchor, keep: false });
            } else ctx.text(g, lines[0], { x: x0, y: cy, size: ts, cls: 'viz-tick', anchor, keep: false });
            if (side > 0) q.lastRight = x0 + Math.max(...lines.map((t2, k) => (lostLab && !k ? wL : wS(t2)))) + pad;
            labs.push(g);
          } else if (!p.rr.g) labs.push(outside(box, r, span, lft, nextStart, q));
          face = p.f2; res = p.rr;
          return;
        }
        if (h <= 2) return;
        // 예정 막대: 옅은 면을 채우고 점선 윤곽을 덧댐(빈 막대로 흐려지지 않게)
        const st = r.st === 'plan' ? 3 : r.st === 'now' ? 0 : 1;
        const gr = ctx.el('g');
        ctx.el('rect', { class: ctx.step(st), x: bx, y, width: bw, height: h, rx: Math.min(rad, h / 2) }, gr);
        if (r.st === 'plan') ctx.el('rect', { class: 'viz-outline is-plan', x: bx + 0.75, y: y + 0.75, width: Math.max(0, bw - 1.5), height: Math.max(0, h - 1.5), rx: Math.min(rad, h / 2) }, gr);
        bars.push(gr);
        let got = null;
        for (const lay of ['stack', 'row']) {
          const li = ctx.labelIn(ctx.svg, { box, label: r.label, value: span, step: st + 1, layout: lay, out: 'none' });
          if (li.inside) { got = li.g; break; }
          li.g.remove();
        }
        if (!got) got = wrapped(box, r.label, span, st + 1);
        labs.push(got || outside(box, r, span, Math.max(prevEnd, q.lastRight || gw), nextStart, q));
      });
      y += h + gap;
    });
    groups.forEach((g, gi) => {
      if (g.name && gw && laneY[gi][1] > laneY[gi][0]) labs.push(ctx.text(ctx.svg, g.name, { x: 0, y: (laneY[gi][0] + laneY[gi][1]) / 2, size: fs, cls: 'viz-label is-focus', maxW: gw - fs * 0.8 }));
    });

    /* 좁은 막대: 이름을 두 줄로 접어 막대 안에(어절이 칸보다 길면 포기) */
    function wrapped(b, label, span, step) {
      const s = ctx.fs(fs * 0.95), pad = ctx.clamp(Math.min(b.w, b.h) * 0.12, 6, 14), mw = b.w - pad * 2;
      const st = { size: s, cls: 'viz-in-label' };
      if (mw < s * 2 || label.split(/\s+/).some((wd) => ctx.measure(wd, st) > mw)) return null;
      const lines = ctx.wrap(label, mw, st, 2);
      if (lines.some((l) => /…$/.test(l))) return null;
      const lh = s * 1.25, spanOk = ctx.measure(span, { size: s, cls: 'viz-in-value' }) <= mw;
      if (b.h < pad * 2 + lh * lines.length + (spanOk ? lh : 0)) return null;
      const g = ctx.el('g');
      lines.forEach((l, k) => ctx.text(g, l, { x: b.x + pad, y: b.y + pad + lh * (k + 0.5), size: s, cls: 'viz-in-label on-s' + step, keep: false }));
      if (spanOk) ctx.text(g, span, { x: b.x + pad, y: b.y + pad + lh * (lines.length + 0.5), size: s, cls: 'viz-in-value on-s' + step, keep: false });
      return g;
    }

    /* 막대 안에 안 들어가면 옆 빈자리(같은 줄 이웃 막대 사이)에 이름과 기간을 두 줄로, 높이가 모자라면 한 줄 */
    function outside(b, r, span, prevEnd, nextStart, q) {
      const s = Math.min(fs, ctx.fs(b.h * 0.8));
      if (b.h < s * 1.05) return null;
      const two = b.h >= s * 2.7, pad = s * 0.55;
      const sw = ctx.measure(span, { size: s, cls: 'viz-tick' });
      const need = (lab) => two ? Math.max(ctx.measure(lab, { size: s, cls: 'viz-label' }), sw) : ctx.measure(`${lab}  ${span}`, { size: s, cls: 'viz-label' });
      const w = need(r.label);
      const rightRoom = nextStart - (b.x + b.w) - pad * 2, leftRoom = b.x - prevEnd - pad * 2;
      const busy = (x0, x1) => tx !== null && tx > x0 - 4 && tx < x1 + 4;
      let side = 0;
      if (rightRoom >= w && !busy(b.x + b.w, b.x + b.w + w + pad)) side = 1;
      else if (leftRoom >= w && !busy(b.x - w - pad, b.x)) side = -1;
      else if (rightRoom >= w) side = 1;
      else if (leftRoom >= w) side = -1;
      else if (Math.max(rightRoom, leftRoom) > s * 3) side = rightRoom >= leftRoom ? 1 : -1;
      if (!side) return null;
      const room = side > 0 ? rightRoom : leftRoom, anchor = side > 0 ? 'start' : 'end';
      const x0 = side > 0 ? b.x + b.w + pad : b.x - pad, cy = b.y + b.h / 2;
      const g = ctx.el('g');
      if (side > 0) q.lastRight = x0 + Math.min(w, room) + pad;
      if (two) {
        ctx.text(g, r.label, { x: x0, y: cy - s * 0.62, size: s, cls: 'viz-label', anchor, maxW: room, keep: false });
        if (sw <= room) ctx.text(g, span, { x: x0, y: cy + s * 0.68, size: s, cls: 'viz-tick', anchor, keep: false });
      } else {
        const lab = ctx.clip(r.label, room - ctx.measure(`  ${span}`, { size: s, cls: 'viz-tick' }), { size: s, cls: 'viz-label' });
        if (lab === r.label) {
          const t1 = ctx.text(g, side > 0 ? lab : span, { x: x0, y: cy, size: s, cls: side > 0 ? 'viz-label' : 'viz-tick', anchor, keep: false });
          ctx.text(g, side > 0 ? span : lab, { x: x0 + side * (t1.vizW + s * 0.5), y: cy, size: s, cls: side > 0 ? 'viz-tick' : 'viz-label', anchor, keep: false });
        } else ctx.text(g, r.label, { x: x0, y: cy, size: s, cls: 'viz-label', anchor, maxW: room, keep: false });
      }
      return g;
    }

    if (lineG) {
      const y1 = top - fs * 0.5, y2 = H - bot + gap;
      const cuts = labs.filter(Boolean).map((g) => g.getBBox()).filter((q) => q.width > 0 && q.x - 4 < tx && tx < q.x + q.width + 4)
        .map((q) => [q.y - 3, q.y + q.height + 3]).sort((a, b) => a[0] - b[0]);
      let ya = y1;
      cuts.forEach(([a, b]) => { if (a > ya) ctx.el('line', { class: 'viz-ref', x1: tx, x2: tx, y1: ya, y2: a }, lineG); ya = Math.max(ya, b); });
      if (y2 > ya) ctx.el('line', { class: 'viz-ref', x1: tx, x2: tx, y1: ya, y2 }, lineG);
    }
    const t1 = ctx.enter(face, { kind: 'grow', delay: 150, duration: 650 });
    const t2 = ctx.enter(res && res.g, { kind: 'fade', delay: t1, duration: 420 });
    const t3 = ctx.enter(bars, { kind: 'grow', delay: Math.max(0, t1 - 300), stagger: Math.min(90, 700 / Math.max(1, bars.length)), duration: 520 });
    ctx.enter([...late, ...labs.filter(Boolean), ...ticks, axis], { kind: 'fade', delay: Math.max(t2, t3) - 200, duration: 420 });
  }
});
