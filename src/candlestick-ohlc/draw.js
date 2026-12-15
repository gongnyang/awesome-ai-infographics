/* 캔들스틱: 몸통이 가장 긴 하락 캔들 한 칸을 넓게 펼쳐 그 주의 고가-저가 폭을 옅은 면, 시가-종가 몸통을 강조 면으로.
   꼬리 끝(저가) 자리에 저가 숫자. 나머지 캔들은 상승 윤곽·하락 채움. 킷 v1.2 */
VIZ.define({
  schema: { rows: { min: 2, max: 30, row: { label: 'text', open: 'num', high: 'num', low: 'num', close: 'num' } } },
  fields: { lowText: 'text?' },
  draw(ctx, d) {
    const { W, H } = ctx;
    const fs = ctx.fs(15), ls = ctx.fs(16);
    // 네 값 중 큰 값을 고가, 작은 값을 저가로 맞춤(뒤바뀐 입력도 그림)
    const rows = d.rows.map((r) => {
      const v = [r.open, r.high, r.low, r.close];
      return { label: r.label, o: r.open, c: r.close, h: Math.max(...v), l: Math.min(...v) };
    });
    const n = rows.length;
    // 강조: 지정이 없으면 몸통이 가장 긴 하락 캔들, 하락이 없으면 몸통이 가장 긴 캔들
    let fi = ctx.focus(rows, undefined, { fallback: 'none' });
    if (fi < 0) {
      let best = -1, bv = -Infinity;
      rows.forEach((r, i) => { const b = r.o - r.c; if (b > 0 && b > bv) { bv = b; best = i; } });
      if (best < 0) rows.forEach((r, i) => { const b = Math.abs(r.o - r.c); if (b > bv) { bv = b; best = i; } });
      fi = best;
    }
    const [lo, hi] = ctx.extent([...rows.map((r) => r.h), ...rows.map((r) => r.l)]);
    const top = fs * 2.4, bot = H - fs * 2.2;
    const y = ctx.linear([lo - (hi - lo) * 0.02, hi + (hi - lo) * 0.02], [bot, top]);

    // 칸: 강조 칸만 넓게, 나머지는 같은 폭
    const cw = n > 1 ? ctx.clamp(W * 0.24, fs * 10, W * 0.36) : W;
    const gapF = n > 1 ? ctx.clamp(W * 0.012, 6, 18) : 0;
    const sw = n > 1 ? ctx.div(W - cw - gapF * 2, n - 1) : 0;
    const colX = (i) => (i < fi ? i * sw : i === fi ? fi * sw + gapF : (i - 1) * sw + cw + gapF * 2);
    const colW = (i) => (i === fi ? cw : sw);
    const cx = (i) => colX(i) + colW(i) / 2;
    const rad = parseFloat(ctx.css('--mark-radius')) || 0;

    // 나머지 캔들
    const marks = [];
    const bw = ctx.clamp(sw * 0.58, 2, fs * 2.2);
    rows.forEach((r, i) => {
      if (i === fi) return;
      const g = ctx.el('g');
      const x0 = cx(i);
      const yo = y(r.o), yc = y(r.c), yt = Math.min(yo, yc), hb = Math.max(2, Math.abs(yo - yc));
      ctx.el('line', { class: 'viz-line', x1: x0, x2: x0, y1: y(r.h), y2: y(r.l), 'stroke-width': 1.5 }, g);
      if (r.c >= r.o) {
        ctx.el('rect', { class: 'viz-mark s5', x: x0 - bw / 2, y: yt, width: bw, height: hb, rx: Math.min(rad, bw / 2) }, g);
        ctx.el('rect', { class: 'viz-outline', x: x0 - bw / 2, y: yt, width: bw, height: hb }, g);
      } else ctx.el('rect', { class: 'viz-mark s1', x: x0 - bw / 2, y: yt, width: bw, height: hb, rx: Math.min(rad, bw / 2) }, g);
      marks.push(g);
    });

    // 강조 캔들: 고가-저가 폭(옅은 면) + 시가-종가 몸통(강조 면)
    const f = fi >= 0 ? rows[fi] : null;
    let range = null, face = null, num = null;
    const inBody = [];
    if (f) {
      const fx = colX(fi), yh = y(f.h), yl = y(f.l), yo = y(f.o), yc = y(f.c);
      const bt = Math.min(yo, yc), bb = Math.max(yo, yc);
      range = ctx.focusFill(ctx.svg, { x: fx, y: yh, w: cw, h: Math.max(2, yl - yh), r: rad * 2 }, { dir: 'y', soft: true });
      const body = { x: fx, y: bt, w: cw, h: Math.max(3, bb - bt), r: rad * 2 };
      face = ctx.focusFill(ctx.svg, body, { dir: 'y' });
      // 몸통 안: 시가 → 종가
      const pad = ctx.clamp(Math.min(body.w, body.h) * 0.09, 10, 26);
      const name = f.c < f.o ? '한 주 하락' : f.c > f.o ? '한 주 상승' : '보합';
      const sub = `${ctx.fmt(f.o, { unit: false })} → ${ctx.fmt(f.c)}`;
      const nameS = ctx.fs(22), subS = ctx.fs(17);
      if (body.h >= pad * 2 + nameS * 1.25 + subS * 1.35 && ctx.measure(sub, { size: subS, cls: 'viz-in-sub' }) <= cw - pad * 2) {
        inBody.push(ctx.text(ctx.svg, name, { x: fx + pad, y: bt + pad + nameS * 0.5, size: nameS, cls: 'viz-in-name ' + ctx.onClass(face, fx + pad, bt + pad), maxW: cw - pad * 2, keep: false }));
        inBody.push(ctx.text(ctx.svg, sub, { x: fx + pad, y: bt + pad + nameS * 1.25 + subS * 0.55, size: subS, cls: 'viz-in-sub ' + ctx.onClass(face, fx + pad, bt + pad + nameS * 1.5), maxW: cw - pad * 2, keep: false }));
      } else if (body.h >= pad * 2 + subS * 1.3 && ctx.measure(sub, { size: subS, cls: 'viz-in-sub' }) <= cw - pad * 2) {
        inBody.push(ctx.text(ctx.svg, sub, { x: fx + pad, y: bt + body.h / 2, size: subS, cls: 'viz-in-sub ' + ctx.onClass(face, fx + pad, bt + body.h / 2), keep: false }));
      }
      // 꼬리 끝 저가: 몸통 아래 꼬리 면 안, 바닥(저가)에 붙여
      const tail = { x: fx, y: bb, w: cw, h: yl - bb };
      const lowLabel = d.lowText || `${f.label} 저가`;
      const base = { value: f.l, digits: 0, unit: d.unit || '', align: 'bl', out: 'none' };
      if (tail.h > 0) num = ctx.numberIn(ctx.svg, { ...base, box: tail, label: lowLabel, on: range });
      if (!num || !num.g) {
        // 꼬리가 짧으면 몸통 아래쪽에(강조 면 안)
        inBody.forEach((t) => t.remove()); inBody.length = 0;
        num = ctx.numberIn(ctx.svg, { ...base, box: { x: fx, y: bt, w: cw, h: Math.max(0, yl - bt) }, label: lowLabel, on: face });
      }
    }

    // 주 이름: 강조 칸은 굵게, 나머지는 칸 폭에 맞춰 건너뜀
    const ticks = [];
    const ty = H - fs * 0.8;
    const tw = Math.max(...rows.map((r) => ctx.measure(r.label, { size: fs, cls: 'viz-tick' }))) + fs * 0.8;
    const every = Math.max(1, Math.ceil(tw / Math.max(1, sw)));
    const hit = (a, b) => { const A = a.getBBox(), B = b.getBBox(); return A.x < B.x + B.width && B.x < A.x + A.width && A.y < B.y + B.height && B.y < A.y + A.height; };
    let fTick = null;
    if (f) { fTick = ctx.text(ctx.svg, f.label, { x: cx(fi), y: ty, size: ls, cls: 'viz-label is-focus', anchor: 'middle', maxW: cw }); ticks.push(fTick); }
    rows.forEach((r, i) => {
      if (i === fi || (i - (fi >= 0 ? fi : 0)) % every) return;
      const t = ctx.text(ctx.svg, r.label, { x: cx(i), y: ty, size: fs, cls: 'viz-tick', anchor: 'middle' });
      if (ticks.some((q) => hit(t, q))) t.remove(); else ticks.push(t);
    });

    // 마지막 주 종가: 마지막 캔들 위에 붙임(강조 캔들이 마지막이면 생략)
    const late = [];
    if (n > 1 && fi !== n - 1) {
      const r = rows[n - 1];
      const txt = `${r.label} 종가 ${ctx.fmt(r.c)}`;
      const w = ctx.measure(txt, { size: fs, cls: 'viz-label' });
      const x1 = cx(n - 1) + bw / 2;
      let yTop = Infinity;
      rows.forEach((q, i) => { if (i !== fi && cx(i) + bw / 2 >= x1 - w - 4) yTop = Math.min(yTop, y(q.h)); });
      const t = ctx.text(ctx.svg, txt, { x: x1, y: yTop - fs * 0.9, size: fs, cls: 'viz-label', anchor: 'end', maxW: W * 0.4 });
      const fxR = f ? colX(fi) + cw : -1;
      if (f && t.getBBox().x < fxR + 4) t.remove(); else late.push(t);
    }

    const t1 = ctx.enter(marks, { kind: 'fade', delay: 100, stagger: Math.min(40, 600 / Math.max(1, marks.length)), duration: 380, dy: 6 });
    const t2 = ctx.enter(range, { kind: 'fade', delay: Math.max(0, t1 - 300), duration: 420 });
    const t3 = ctx.enter(face, { kind: 'grow', axis: 'y', origin: 'center', delay: t2 - 200, duration: 600 });
    ctx.enter([num && num.g, ...inBody].filter(Boolean), { kind: 'fade', delay: t3, duration: 420 });
    ctx.enter([...ticks, ...late], { kind: 'fade', delay: t3 - 200, duration: 420 });
  }
});
