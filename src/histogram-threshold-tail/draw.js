/* 기준선 꼬리 히스토그램: 기준선 오른쪽 구역을 옅은 면으로 깔고 꼬리 막대를 강조색으로 칠함.
   꼬리 막대들을 같은 눈금으로 한 기둥에 모아 구역 끝에 세우고, 그 기둥 안에 꼬리 몫(%)을 넣음. 킷 v1.2 */
VIZ.define({
  schema: { rows: { min: 2, max: 40, row: { from: 'num', to: 'num', value: 'num' } } },
  fields: { threshold: 'num', thresholdText: 'text?', binUnit: 'text?', tailLabel: 'text?', total: 'num?', totalUnit: 'text?', sumText: 'text?', digits: 'num?' },
  draw(ctx, d) {
    const { W, H } = ctx;
    const fs = ctx.fs(16);
    const bins = d.rows
      .filter((r) => r.to > r.from)
      .map((r) => ({ from: r.from, to: r.to, value: Math.max(0, r.value) }))
      .sort((a, b) => a.from - b.from);
    if (bins.length < 2) { ctx.empty('구간이 2개보다 적음'); return; }
    const thr = d.threshold;
    const bu = d.binUnit === undefined ? '' : d.binUnit;
    const isTail = (b) => b.from >= thr - 1e-9;
    const sum = bins.reduce((s, b) => s + b.value, 0);
    const tailSum = bins.filter(isTail).reduce((s, b) => s + b.value, 0);
    const share = ctx.div(tailSum * 100, sum);
    const hasTail = bins.some(isTail) && tailSum > 0;
    // 몫 표기 자릿수: digits(기본 0)
    const dg = Number.isFinite(d.digits) ? ctx.clamp(Math.round(d.digits), 0, 4) : 0;

    // 판 나눔: 아래 눈금 줄, 위 기준선 이름표 줄, 오른쪽 모은 기둥
    const tickH = fs * 2.1, headH = fs * 2.2;
    const baseY = H - tickH, topY = headH;
    // 기둥 안 이름·딸린 글: 딸린 글 한 줄이 기둥 폭에 들어가게 폭을 정함(판 폭 34%까지)
    const label = d.tailLabel || `${ctx.fmt(thr, { unit: bu, digits: 1 })} 넘김`;
    const tu = d.totalUnit === undefined ? '건' : d.totalUnit;
    const sub = d.total > 0 ? `${ctx.fmt(d.total, { unit: tu, digits: 0 })} 중 ${ctx.fmt(Math.round(d.total * share / 100), { unit: tu, digits: 0 })}` : undefined;
    const subS = ctx.fs(Math.max(14, ctx.fs(parseFloat(ctx.css('--num-label-size')) || 24) * 0.75));
    const subW = sub ? ctx.measure(sub, { size: subS, cls: 'viz-in-sub' }) + 2 * 18 + 4 : 0;
    const colW = hasTail ? ctx.clamp(Math.max(W * 0.25, subW), 170, Math.max(170, Math.min(320, W * 0.34))) : 0;
    const colGap = hasTail ? ctx.clamp(W * 0.035, 18, 44) : 0;
    const histW = W - colW - colGap;
    const lo = bins[0].from, hi = bins.reduce((m, b) => Math.max(m, b.to), bins[0].to);
    const x = ctx.linear([lo, hi], [0, histW]);
    const ymax = Math.max(...bins.map((b) => b.value), tailSum) || 1;
    const y = ctx.linear([0, ymax], [baseY, topY]);
    const gap = ctx.clamp(histW / bins.length * 0.08, 1.5, 6);
    const rad = Math.min(parseFloat(ctx.css('--mark-radius')) || 0, 6);
    const xt = ctx.clamp(x(thr), 0, histW);

    // 1. 기준선 넘은 구역: 옅은 강조 면(기준선에서 기둥 끝까지)
    const zone = hasTail && xt < histW ? ctx.focusFill(ctx.svg, { x: xt, y: topY - fs * 0.6, w: W - xt, h: baseY - topY + fs * 0.6, r: rad }, { dir: 'x', soft: true }) : null;

    // 2. 막대
    const bars = [], tails = [];
    let peak = -1;
    bins.forEach((b, i) => { if (!isTail(b) && (peak < 0 || b.value > bins[peak].value)) peak = i; });
    bins.forEach((b, i) => {
      const bx = x(b.from) + gap / 2, bw = Math.max(1, x(b.to) - x(b.from) - gap);
      const h = Math.max(b.value > 0 ? 2 : 0, baseY - y(b.value));
      const box = { x: bx, y: baseY - h, w: bw, h };
      if (isTail(b)) {
        tails.push(ctx.focusFill(ctx.svg, { ...box, r: rad }, { dir: 'y' }));
      } else {
        bars.push(ctx.el('rect', { class: ctx.step(i === peak ? 0 : 1), x: box.x, y: box.y, width: box.w, height: box.h, rx: rad }));
      }
    });

    // 3. 기준선과 이름표(구역 위)
    const late = [];
    if (xt > 0 && xt < histW) {
      const ref = ctx.refline(ctx.svg, { x1: xt, y1: topY - fs * 0.6, x2: xt, y2: baseY });
      const lab = d.thresholdText || `기준 ${ctx.fmt(thr, { unit: bu, digits: 1 })}`;
      ref.querySelectorAll('text').forEach((t) => t.remove());
      late.push(ref);
      late.push(ctx.text(ctx.svg, lab, { x: xt + fs * 0.5, y: topY - fs * 1.35, size: ctx.fs(17), cls: 'viz-label is-focus', maxW: Math.max(0, W - xt - fs), keep: false }));
    }

    // 4. 가장 많은 구간: 막대 안 위쪽에 몫(바깥으로 안 냄)
    if (peak >= 0) {
      const b = bins[peak], bx = x(b.from) + gap / 2, bw = Math.max(1, x(b.to) - x(b.from) - gap);
      const h = baseY - y(b.value);
      const r = ctx.labelIn(ctx.svg, { box: { x: bx, y: baseY - h, w: bw, h }, value: ctx.div(b.value * 100, sum), unit: '%', digits: dg, step: 1, dir: 'y', out: 'none' });
      late.push(r.g);
    }

    // 5. 눈금: 구간 경계의 보기 좋은 값(기준선 값은 이름표가 맡음)
    const tk = ctx.ticks(lo, hi, Math.max(2, Math.floor(histW / (fs * 5))));
    let lastR = -1e9;
    tk.values.forEach((v) => {
      if (v < lo - 1e-9 || v > hi + 1e-9) return;
      const tx = x(v);
      let s = ctx.fmt(v, { unit: bu, digits: 1 });
      if (ctx.measure(s, { size: fs, cls: 'viz-tick' }) > histW / 4) s = ctx.fmt(v, { unit: false, digits: 1 });
      const tw = ctx.measure(s, { size: fs, cls: 'viz-tick' });
      if (tw > histW) return;
      const left = ctx.clamp(tx - tw / 2, 0, histW - tw);
      if (left < lastR + fs * 0.8) return;
      lastR = left + tw;
      late.push(ctx.text(ctx.svg, s, { x: left, y: baseY + tickH * 0.5, size: fs, cls: 'viz-tick', keep: false }));
    });

    // 6. 모은 기둥: 꼬리 막대 몫을 같은 눈금으로 쌓음, 그 안에 꼬리 몫
    let col = null, num = null;
    if (hasTail) {
      const cx = histW + colGap, ch = Math.max(2, baseY - y(tailSum));
      const box = { x: cx, y: baseY - ch, w: colW, h: ch };
      col = ctx.focusFill(ctx.svg, { ...box, r: rad * 1.5 }, { dir: 'y' });
      // 덜어 내는 차례: 이름과 딸린 글 → 딸린 글만(이름은 기둥 아래 글이 맡음) → 이름만 → 숫자만
      const base = { box, value: share, digits: dg, unit: '%', on: col, align: 'tl', out: 'none', shrink: false };
      const named = (d.sumText === undefined ? '꼬리 구간 합' : d.sumText) !== '';
      const tries = !sub ? [{ label }, {}] : named ? [{ label, sub }, { sub }, { label }, {}] : [{ label, sub }, { label }, { sub }, {}];
      for (const t of [...tries, { min: ctx.fs(24) }]) {
        num = ctx.numberIn(ctx.svg, { ...base, ...t });
        if (num.g) break;
      }
      const st = d.sumText === undefined ? '꼬리 구간 합' : d.sumText;
      if (st) late.push(ctx.text(ctx.svg, st, { x: cx + colW / 2, y: baseY + tickH * 0.5, size: fs, cls: 'viz-label is-focus', anchor: 'middle', maxW: colW, keep: false }));
    }

    // 등장: 구역 → 막대 → 꼬리 → 기둥 → 숫자 → 글자
    ctx.enter(zone, { kind: 'fade', delay: 0, duration: 400 });
    const grown = ctx.enter(bars, { kind: 'grow', axis: 'y', delay: 120, stagger: Math.min(40, 500 / bins.length), duration: 520 });
    const tg = ctx.enter(tails, { kind: 'grow', axis: 'y', delay: grown || 120, stagger: 70, duration: 480 });
    const cg = ctx.enter(col, { kind: 'grow', axis: 'y', delay: (tg || grown) + 80, duration: 620 });
    ctx.enter(num && num.g, { kind: 'fade', delay: cg - 150, dy: 10, duration: 450 });
    ctx.enter(late, { kind: 'fade', delay: grown, duration: 400 });
  }
});
