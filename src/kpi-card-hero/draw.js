/* 큰 숫자 카드: 그림 칸 전체가 강조 면(카드). 위쪽은 마지막 기간 값을 면을 채우는 숫자로, 숫자 끝에 전기 대비 칩,
   아래쪽은 같은 면 안의 추이 띠(기간 막대, 마지막 기간만 진하게). 킷 v1.1 */
VIZ.define({
  schema: { rows: { min: 1, max: 24, row: { label: 'text', value: 'num' } } },
  fields: { label: 'text?', sub: 'text?', compare: 'text?', totalText: 'text?' },
  draw(ctx, d) {
    const { W, H } = ctx;
    const rows = d.rows, n = rows.length, fs = ctx.fs(16);
    const last = rows[n - 1], prev = n > 1 ? rows[n - 2] : null;
    const rad = parseFloat(ctx.css('--mark-radius')) || 0;
    const P = ctx.clamp(Math.min(W, H) * 0.075, 12, 34);
    const digitsOf = (v) => (Math.abs(v) >= 100 || Number.isInteger(v) ? 0 : 1);
    const val = (v) => ctx.fmt(v, { unit: false, digits: digitsOf(v) });

    // 카드 = 강조 면
    const cr = Math.min(Math.max(8, rad * 2 + 10), W / 4, H / 4);
    const card = `M${cr},0H${W - cr}A${cr},${cr} 0 0 1 ${W},${cr}V${H - cr}A${cr},${cr} 0 0 1 ${W - cr},${H}H${cr}A${cr},${cr} 0 0 1 0,${H - cr}V${cr}A${cr},${cr} 0 0 1 ${cr},0Z`;
    const face = ctx.focusFill(ctx.svg, { d: card }, { dir: 'y' });  // 경로로 줘서 빛줄기 윗선을 긋지 않음
    const tone = (x, y) => {
      if (face.vizStyle !== 'beam') return 'on-focus';
      return y < H * 0.35 ? 'on-focus on-hi' : 'on-focus';
    };

    // 영역: 위 숫자, 아래 추이 띠
    const bandH = n > 1 ? ctx.clamp(H * 0.37, fs * 4.4, H * 0.42) : 0;
    const topH = H - bandH;

    // 칩(전기 대비)
    const chipOk = prev && prev.value > 0 && Number.isFinite(last.value);
    const pct = chipOk ? Math.round(ctx.div((last.value - prev.value) * 100, prev.value)) : 0;
    const chipV = chipOk ? `${pct > 0 ? '▲ ' : pct < 0 ? '▼ ' : ''}${ctx.fmt(Math.abs(pct), { unit: false, digits: 0 })}%` : '';
    const cvs = ctx.fs(fs * 1.5), ccs = ctx.fs(fs * 1.0);
    const chipCap = d.compare === undefined ? '' : String(d.compare);
    const chipDims = (withCap) => {
      const vw = ctx.measure(chipV, { size: cvs, cls: 'viz-in-name' });
      const cw = withCap && chipCap ? ctx.measure(chipCap, { size: ccs, cls: 'viz-in-sub' }) + cvs * 0.4 : 0;
      return { w: chipOk ? vw + cw + cvs * 1.1 : 0, h: cvs * 1.7, vw, cw };
    };
    let chip = chipDims(true);
    if (chipOk && chip.w > W * 0.42) chip = chipDims(false);

    // 숫자: 칩 자리를 뺀 칸에서 가장 크게
    const late = [];
    const gapC = fs * 0.6;
    const boxW = Math.max(40, Math.min(W - chip.w - gapC - P, topH * 2.5));
    const box = { x: 0, y: 0, w: boxW, h: topH };
    const tries = [{ label: d.label, sub: d.sub }, { label: d.label }, {}];
    let res = null;
    for (const t of tries) {
      res = ctx.numberIn(ctx.svg, { box, value: last.value, unit: d.unit || '', digits: digitsOf(last.value), align: 'bl', on: face, out: 'none', ...t });
      if (res.inside) break;
    }
    let numNode = null, nb;
    if (res && res.inside) {
      late.push(res.g);
      numNode = res.g.querySelector('.viz-num tspan');
      nb = res.box;
    } else {
      const s = ctx.fs(fs * 2.2);
      const t = ctx.text(ctx.svg, ctx.fmt(last.value, { digits: digitsOf(last.value) }), { x: P, y: topH - P - s * 0.4, size: s, cls: 'viz-num ' + tone(P, topH - P), maxW: W - P * 2 });
      late.push(t);
      nb = { x: P, y: topH - P - s * 0.8, w: t.vizW, h: s * 0.8 };
    }

    // 칩은 숫자 끝, 숫자 윗선에 붙임
    let chipG = null;
    if (chipOk && nb.x + nb.w + gapC + chip.w <= W - P * 0.5) {
      const cx = nb.x + nb.w + gapC;
      const cy = chip.h > nb.h * 0.7 ? nb.y + (nb.h - chip.h) / 2 : nb.y;
      const tn = tone(cx, cy + chip.h / 2);
      chipG = ctx.el('g', { class: 'kpi-chip' });
      ctx.el('rect', { class: tn, x: cx, y: cy, width: chip.w, height: chip.h, rx: chip.h / 2, 'fill-opacity': tn.includes('on-hi') ? 0.12 : 0.2 }, chipG);
      ctx.text(chipG, chipV, { x: cx + cvs * 0.55, y: cy + chip.h / 2, size: cvs, cls: 'viz-in-name ' + tn, keep: false });
      if (chip.cw) ctx.text(chipG, chipCap, { x: cx + cvs * 0.55 + chip.vw + cvs * 0.4, y: cy + chip.h / 2, size: ccs, cls: 'viz-in-sub ' + tn, keep: false });
      late.push(chipG);
    }

    // 누적(오른쪽 아래, 숫자 바닥선에 맞춤)
    const total = rows.reduce((s, r) => s + Math.max(0, r.value), 0);
    if (n > 1 && d.totalText) {
      const ts = ctx.fs(fs * 1.7), ls = ctx.fs(fs * 0.95);
      const tv = ctx.fmt(total, { digits: digitsOf(total) });
      const tw = Math.max(ctx.measure(tv, { size: ts, cls: 'viz-in-name' }), ctx.measure(d.totalText, { size: ls, cls: 'viz-in-sub' }));
      const used = Math.max(nb.x + nb.w + (chipG ? gapC + chip.w : 0), res && res.inside ? res.block.x + res.block.w : 0);
      if (W - P - tw > used + fs * 2) {
        const by = nb.y + nb.h;
        const tn = tone(W - P, by - ts);
        late.push(ctx.text(ctx.svg, tv, { x: W - P, y: by - ts * 0.38, size: ts, cls: 'viz-in-name ' + tn, anchor: 'end' }));
        late.push(ctx.text(ctx.svg, d.totalText, { x: W - P, y: by - ts * 1.25, size: ls, cls: 'viz-in-sub ' + tn, anchor: 'end' }));
      }
    }

    // 추이 띠: 기간 막대
    const bars = [];
    if (n > 1) {
      const ls = ctx.fs(fs * 0.95);
      const x0 = P, x1 = W - P, slot = (x1 - x0) / n;
      const labY = H - P * 0.55 - ls * 0.5;
      const barBot = labY - ls * 1.1, barTop = topH + ls * 1.6;
      const maxV = Math.max(...rows.map((r) => r.value), 0) || 1;
      const bw = Math.max(2, Math.min(slot * 0.62, fs * 4));
      const lw = Math.max(...rows.map((r) => ctx.measure(r.label, { size: ls, cls: 'viz-in-sub' })));
      const every = Math.max(1, Math.ceil((lw + ls * 0.8) / slot));
      const labs = [];
      rows.forEach((r, i) => {
        const v = Math.max(0, r.value), h = Math.max(v > 0 ? 2 : 0, v / maxV * (barBot - barTop));
        const cx = x0 + slot * (i + 0.5), isLast = i === n - 1;
        bars.push(ctx.el('rect', { class: 'on-focus', x: cx - bw / 2, y: barBot - h, width: bw, height: h, rx: Math.min(bw / 2, 3 + rad), 'fill-opacity': isLast ? 0.95 : 0.26 }));
        if ((n - 1 - i) % every === 0) labs.push(ctx.text(ctx.svg, r.label, { x: cx, y: labY, size: ls, cls: (isLast ? 'viz-in-name ' : 'viz-in-sub ') + tone(cx, labY), anchor: 'middle', maxW: slot * every - ls }));
        if (i === n - 2 && slot > ctx.measure(val(r.value), { size: ls, cls: 'viz-in-sub' }) + 6) {
          late.push(ctx.text(ctx.svg, val(r.value), { x: cx, y: barBot - h - ls * 0.75, size: ls, cls: 'viz-in-sub ' + tone(cx, barBot - h), anchor: 'middle' }));
        }
      });
      // 기간 이름: 마지막부터 두고 앞 이름과 겹치면 뺌
      const hit = (a, b) => { const A = a.getBBox(), B = b.getBBox(); return A.x < B.x + B.width + 4 && B.x < A.x + A.width + 4; };
      const kept = [];
      labs.reverse().forEach((t) => { if (kept.some((q) => hit(t, q))) t.remove(); else { kept.push(t); late.push(t); } });
    }

    const t1 = ctx.enter(face, { kind: 'fade', delay: 100, duration: 500 });
    if (numNode) { numNode.setAttribute('data-value', last.value); ctx.enter(numNode, { kind: 'count', delay: t1, duration: 1100, format: (v) => val(v) }); }
    ctx.enter(bars, { kind: 'grow', axis: 'y', delay: t1 + 150, stagger: Math.min(60, 700 / n), duration: 520 });
    ctx.enter(late, { kind: 'fade', delay: t1, stagger: 60, duration: 420 });
  }
});
