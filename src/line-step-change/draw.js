/* 계단 선: 값이 바뀐 날부터 다음 변경 전까지 같은 높이의 칸으로 깔고 그 위를 계단 선으로 이음. 가장 큰 계단 한 칸의 바뀐 몫
   (직전 값과 새 값 사이)을 강조 면으로 세워 윗칸 왼쪽 끝에 새 값. 칸마다 바뀐 까닭과 단가를 칸 안에. 킷 v1.2 */
VIZ.define({
  schema: { rows: { min: 1, max: 12, row: { label: 'text', value: 'num', text: 'text?' } } },
  fields: { end: 'text?' },
  draw(ctx, d) {
    const { W, H } = ctx;
    const fs = ctx.fs(15);
    const rows = d.rows, n = rows.length;
    // 시점: 'YYYY-MM'이면 달 간격, 하나라도 못 읽거나 순서가 어긋나면 같은 간격
    const ym = (s) => { const m = /^(\d{4})-(\d{1,2})$/.exec(String(s || '').trim()); return m && +m[2] >= 1 && +m[2] <= 12 ? +m[1] * 12 + (+m[2] - 1) : null; };
    let ts = rows.map((r) => ym(r.label));
    const timed = ts.every((t, i) => t !== null && (i === 0 || t > ts[i - 1]));
    let tEnd;
    if (timed) {
      const e = ym(d.end);
      const avg = n > 1 ? (ts[n - 1] - ts[0]) / (n - 1) : 3;
      tEnd = e !== null && e >= ts[n - 1] ? e + 1 : ts[n - 1] + Math.max(1, Math.round(avg));
    } else { ts = rows.map((r, i) => i); tEnd = n; }
    const short = (i) => {
      if (!timed) return rows[i].label;
      const t = ts[i];
      return `${String(Math.floor(t / 12)).slice(-2)}.${(t % 12) + 1}`;
    };

    // 가장 큰 계단: 직전 값과 차이가 가장 큰 변경(지정이 있으면 그것)
    let fi = ctx.focus(rows, undefined, { fallback: 'none' });
    if (fi < 1) {
      let bv = -1;
      fi = -1;
      for (let i = 1; i < n; i++) { const g = Math.abs(rows[i].value - rows[i - 1].value); if (g > bv) { bv = g; fi = i; } }
    }
    const vals = rows.map((r) => r.value);
    const [lo, hi] = ctx.extent(vals, { zero: true });
    const top = fs * 0.6, bot = H - fs * 2.2;
    const y = ctx.linear([lo, hi + (hi - lo) * 0.04], [bot, top]);
    const x = ctx.linear([ts[0], tEnd], [0, W]);
    const gap = ctx.clamp(W * 0.004, 2, 5);
    const y0 = y(0);
    const rad = parseFloat(ctx.css('--mark-radius')) || 0;
    const span = (i) => [x(ts[i]), i < n - 1 ? x(ts[i + 1]) : x(tEnd)];

    // 칸
    const cols = [], labs = [];
    rows.forEach((r, i) => {
      const [a, b] = span(i);
      const w = Math.max(1, b - a - gap);
      const v = r.value;
      const keep = i === fi ? rows[fi - 1].value : v;  // 강조 칸은 직전 값까지만 회색
      const yt = Math.min(y(keep), y0), h = Math.max(2, Math.abs(y(keep) - y0));
      const rect = ctx.el('rect', { class: ctx.step(i === fi ? 4 : 3), x: a, y: yt, width: w, height: h, rx: Math.min(rad, w / 2) });
      cols.push(rect);
      if (i === fi) return;
      const box = { x: a, y: yt, w, h };
      let li = ctx.labelIn(ctx.svg, { box, label: r.text || r.label, value: v, digits: 0, unit: d.unit || '', step: 4, layout: 'stack', lines: 2, out: 'none' });
      if (!li.inside) { li.g.remove(); li = ctx.labelIn(ctx.svg, { box, value: v, digits: 0, unit: d.unit || '', step: 4, layout: 'stack', out: 'none' }); }
      if (!li.inside) { li.g.remove(); li = ctx.labelIn(ctx.svg, { box, value: v, digits: 0, step: 4, layout: 'stack', out: 'none' }); }  // 좁은 칸은 단위 없이
      if (li.inside) labs.push(li.g); else li.g.remove();
    });

    // 바뀐 몫: 직전 값과 새 값 사이를 강조 면으로, 윗칸 왼쪽 끝에 새 값
    let face = null, num = null;
    if (fi > 0) {
      const [a, b] = span(fi);
      const w = Math.max(1, b - a - gap);
      const pv = rows[fi - 1].value, nv = rows[fi].value;
      const ya = y(nv), yb = y(pv);
      const box = { x: a, y: Math.min(ya, yb), w, h: Math.max(3, Math.abs(yb - ya)) };
      face = ctx.focusFill(ctx.svg, { ...box, r: rad * 2 }, { dir: 'y' });
      const dv = nv - pv;
      const sub = `직전보다 ${dv > 0 ? '+' : dv < 0 ? '−' : ''}${ctx.fmt(Math.abs(dv))}`;
      const base = { box, value: nv, digits: 0, unit: d.unit || '', on: face, align: nv >= pv ? 'tl' : 'bl', out: 'none' };
      num = ctx.numberIn(ctx.svg, { ...base, label: rows[fi].text || short(fi), sub });
      // 좁은 칸: 단위를 빼고, 그래도 안 되면 숫자 하한을 낮춰 면 안에 둠
      if (!num.g) num = ctx.numberIn(ctx.svg, { ...base, unit: '' });
      if (!num.g) num = ctx.numberIn(ctx.svg, { ...base, unit: '', min: ctx.fs(24) });
      if (!num.g) num = null;
      if (!num && fi === n - 1) labs.push(ctx.text(ctx.svg, `${rows[fi].text || ''} ${ctx.fmt(nv)}`.trim(), { x: a + w, y: box.y - fs * 0.9, size: fs, cls: 'viz-label is-focus', anchor: 'end' }));
    }

    // 계단 선: 강조 면 윗변은 긋지 않음
    const lines = [];
    let pts = [];
    const flush = () => { if (pts.length > 1) lines.push(ctx.el('polyline', { class: 'viz-line', points: pts.map((p) => p.join(',')).join(' ') })); pts = []; };
    rows.forEach((r, i) => {
      const [a, b] = span(i), yy = y(r.value), bE = i < n - 1 ? b : b - gap;
      if (i === fi) { flush(); pts.push([b, yy]); return; }
      pts.push([a, yy], [bE, yy]);
      if (i < n - 1 && i + 1 !== fi) pts.push([b, y(rows[i + 1].value)]);
    });
    flush();

    // 바뀐 날 눈금: 칸 시작 아래, 강조 칸은 굵게
    const ticks = [];
    const hit = (p, q) => { const A = p.getBBox(), B = q.getBBox(); return A.x < B.x + B.width + 6 && B.x < A.x + A.width + 6; };
    const order = [fi, ...rows.map((r, i) => i).filter((i) => i !== fi)].filter((i) => i >= 0);
    order.forEach((i) => {
      const t = ctx.text(ctx.svg, short(i), { x: span(i)[0], y: H - fs * 0.8, size: i === fi ? ctx.fs(16) : fs, cls: i === fi ? 'viz-label is-focus' : 'viz-tick', anchor: 'start' });
      if (ticks.some((q) => hit(t, q))) t.remove(); else ticks.push(t);
    });

    const t1 = ctx.enter(cols, { kind: 'grow', axis: 'y', delay: 100, stagger: 90, duration: 520 });
    const t2 = ctx.enter(lines, { kind: 'draw', delay: t1 - 300, duration: 700 });
    const t3 = ctx.enter(face, { kind: 'grow', axis: 'y', delay: t2 - 200, duration: 560 });
    ctx.enter(num && num.g, { kind: 'fade', delay: t3, duration: 420 });
    ctx.enter([...labs, ...ticks], { kind: 'fade', delay: t3 - 200, duration: 420 });
  }
});
