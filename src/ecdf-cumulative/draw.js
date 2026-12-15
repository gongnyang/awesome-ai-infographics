/* 누적 분포 곡선(ECDF): 값마다 그 값 안에 든 몫을 계단 곡선으로 쌓아 올림. 기준 몫(target, 기본 90%) 선을 가로로 긋고
   곡선이 그 선을 지나는 지점까지의 곡선 아래를 강조 면으로 칠함. 강조 면은 지나는 높이에서 오른쪽으로 꼬리표처럼 펼치고
   (지나간 뒤 곡선은 그 높이 위라 꼬리표도 곡선 아래) 그 안에 지나는 지점의 값. 꼬리는 옅은 면과 선, 남은 건수와 가장 늦은 값.
   가로 눈금 기본 선형(scale 'sqrt'면 제곱근). 킷 v1.2 */
VIZ.define({
  schema: { rows: { min: 2, max: 400, row: { value: 'num', count: 'num?' } } },
  fields: { target: 'num?', targetText: 'text?', focusLabel: 'text?', countUnit: 'text?', scale: 'text?', tailText: 'text?' },
  draw(ctx, d) {
    const { W, H } = ctx;
    const fs = ctx.fs(16);
    const unit = d.unit === undefined ? '' : d.unit;
    const cu = d.countUnit === undefined ? '건' : d.countUnit;
    let tq = typeof d.target === 'number' && isFinite(d.target) ? d.target : 0.9;
    if (tq > 1 && tq <= 100) tq /= 100;
    tq = ctx.clamp(tq, 0.05, 0.99);

    // 같은 값은 합치고 값 순으로
    const byV = new Map();
    d.rows.forEach((r) => {
      const c = r.count === undefined ? 1 : Math.max(0, r.count);
      if (!isFinite(r.value) || !isFinite(c)) return;
      byV.set(r.value, (byV.get(r.value) || 0) + c);
    });
    const pts = [...byV.entries()].filter((p) => p[1] > 0).sort((a, b) => a[0] - b[0]);
    const total = pts.reduce((s2, p) => s2 + p[1], 0);
    if (pts.length < 2 || !(total > 0)) { ctx.empty('값이 2개보다 적거나 건수가 모두 0'); return; }
    let run = 0;
    const cum = pts.map((p) => { run += p[1]; return { v: p[0], c: p[1], f: run / total, n: run }; });
    const qi = cum.findIndex((p) => p.f >= tq - 1e-9);
    const q = cum[qi];

    // 가로 눈금: 선형(기본). scale 'sqrt'이고 값이 모두 0 이상이면 제곱근
    const vmin = cum[0].v, vmax = cum[cum.length - 1].v;
    const lo = Math.min(0, vmin), hi = vmax > lo ? vmax : lo + 1;
    const sqrt = d.scale === 'sqrt' && lo >= 0;
    const tf = (v) => (sqrt ? Math.sqrt(Math.max(0, v - lo)) : v - lo);
    const span = tf(hi) || 1;
    const val = (v) => ctx.fmt(v, { unit, digits: 1 });

    // 판 나눔: 왼쪽 몫 눈금 열, 아래 가로 눈금 줄
    const yLabW = ctx.measure('100%', { size: fs, cls: 'viz-tick' }) + fs * 0.8;
    const x0 = yLabW, x1 = W - fs * 0.5;
    const X = (v) => x0 + (x1 - x0) * tf(v) / span;
    const tickH = fs * 2.1, topY = fs * 0.9, baseY = H - tickH;
    const Y = ctx.linear([0, 1], [baseY, topY]);

    // 계단 곡선 꼭짓점
    const stepPts = [[X(lo), Y(0)]];
    let prev = 0;
    cum.forEach((p) => { stepPts.push([X(p.v), Y(prev)], [X(p.v), Y(p.f)]); prev = p.f; });
    stepPts.push([x1, Y(1)]);
    const path = (arr) => arr.map((p, j) => `${j ? 'L' : 'M'}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join('');
    const cut = 1 + qi * 2 + 2;  // 강조 끝(지나는 지점의 세로 오름까지)
    const headPts = stepPts.slice(0, cut);
    const tailPts = stepPts.slice(cut - 1);
    const xq = X(q.v);

    const marks = [], late = [];
    const yq = Y(q.f), yt = Y(tq);
    // 기준선: 강조 면 뒤에 깔아 꼬리 구간에서만 보이게
    const ref = ctx.el('line', { class: 'viz-ref', x1: x0, x2: x1, y1: yt, y2: yt });
    // 꼬리: 지나는 지점 뒤 곡선 아래 옅은 면 + 선
    const tailArea = ctx.el('path', { class: 'viz-mark s5', d: `${path(tailPts)}L${x1} ${baseY}L${xq} ${baseY}Z` });
    marks.push(tailArea);
    const tailLine = ctx.el('path', { class: 'viz-line', d: path(tailPts) });

    // 강조 면: 지나는 지점까지 곡선 아래 + 그 높이에서 오른쪽으로 펼친 꼬리표(곡선 아래라 값의 뜻이 그대로)
    const label = d.focusLabel || (d.targetText ? `${d.targetText}까지` : `${ctx.fmt(tq * 100, { unit: '%', digits: 0 })}까지`);
    const sub = `${ctx.fmt(total, { unit: cu, digits: 0 })} 중 ${ctx.fmt(q.n, { unit: cu, digits: 0 })}`;
    const room = x1 - xq, depth = baseY - yq;
    const tagW0 = Math.max(0, room * 0.74), tagH = ctx.clamp(depth * 0.5, Math.min(depth, fs * 4), Math.max(fs * 4, depth - fs * 3.2));
    const yB = yq + tagH;
    const numOpt = { value: q.v, digits: 1, unit, label, sub, out: 'none', align: tagW0 > tagH * 2.6 ? 'side' : 'bl' };  // 줄여도 같은 배치
    const makeTag = (tagW) => {
      const xT = xq + tagW, cr = Math.min(fs * 0.6, tagH / 4, tagW / 4);
      const faceD = `${path(headPts)}L${(xT - cr).toFixed(1)} ${yq.toFixed(1)}Q${xT.toFixed(1)} ${yq.toFixed(1)} ${xT.toFixed(1)} ${(yq + cr).toFixed(1)}`
        + `L${xT.toFixed(1)} ${(yB - cr).toFixed(1)}Q${xT.toFixed(1)} ${yB.toFixed(1)} ${(xT - cr).toFixed(1)} ${yB.toFixed(1)}L${xq.toFixed(1)} ${yB.toFixed(1)}L${xq.toFixed(1)} ${baseY}Z`;
      const fc = ctx.focusFill(ctx.svg, { d: faceD }, { dir: 'x' });
      const res = ctx.numberIn(ctx.svg, { ...numOpt, on: fc, box: { x: xq, y: yq, w: tagW, h: tagH } });
      return { face: fc, num: res };
    };
    let tag = makeTag(tagW0);
    if (tag.num.g && tag.num.block) {
      // 꼬리표 폭을 숫자 덩어리에 맞춰 줄임(빈 꼬리 끝 없앰). 숫자가 작아지면 원래 폭
      const pad = ctx.clamp(Math.min(tagW0, tagH) * 0.09, 10, 34);
      const fitW = tag.num.block.x + tag.num.block.w - xq + pad * 1.8;
      if (fitW < tagW0 - fs) {
        const t2 = makeTag(fitW);
        if (t2.num.g && t2.num.size >= tag.num.size) { tag.face.remove(); tag.num.g.remove(); tag = t2; }
        else { t2.face.remove(); if (t2.num.g) t2.num.g.remove(); }
      }
    }
    let face = tag.face;
    let num = tag.num;
    if (!num.g) {
      // 꼬리표에 안 들어가면(작은 판) 꼬리표 없이 곡선 아래 면만
      face.remove();
      face = ctx.focusFill(ctx.svg, { d: `${path(headPts)}L${xq} ${baseY}Z` }, { dir: 'x' });
    }
    if (!num.g) {
      // 곡선 아래 계단 사각형 가운데 숫자가 가장 큰 곳
      let best = null;
      for (let i = 0; i < qi; i++) {
        const bx = X(cum[i].v) + 2, by = Y(cum[i].f) + 2;
        const box = { x: bx, y: by, w: xq - bx - 2, h: baseY - by };
        if (box.w < fs * 2 || box.h < fs * 2) continue;
        const res = ctx.numberIn(ctx.svg, { box, value: q.v, digits: 1, unit, on: face, out: 'none', align: 'br' });
        if (!res.g) continue;
        if (!best || res.size > best.size) { if (best) best.g.remove(); best = res; } else res.g.remove();
      }
      num = best;
    }
    if (num && !num.g) num = null;

    // 꼬리 글: 남은 건수와 가장 늦은 값, 꼬리표 아래 옅은 면 오른쪽 안
    const rest = total - q.n;
    if (rest > 0) {
      const tx = d.tailText || `남은 ${ctx.fmt(rest, { unit: cu, digits: 0 })}, 가장 늦은 건 ${val(vmax)}`;
      const tRoom = room - fs * 1.6;
      if (tRoom > fs * 4 && (!num || num.box.y + num.box.h < baseY - fs * 2.6 || num.box.x > x1 - tRoom - fs) && baseY - yB >= fs * 2.6) {
        const t = ctx.text(ctx.svg, tx, { x: x1 - fs * 0.8, y: baseY - fs * 1.3, size: fs, cls: 'viz-label', anchor: 'end', maxW: tRoom, lines: 1, keep: false });
        late.push(t);
      }
    }

    // 왼쪽 몫 눈금: 0%, 50%, 100%(기준선과 겹치면 뺌)와 기준 몫
    const yt2 = [[0, 'viz-tick'], [0.5, 'viz-tick'], [1, 'viz-tick'], [tq, 'viz-label is-focus']];
    const used = [];
    yt2.slice().sort((a, b) => (a[1] === 'viz-tick') - (b[1] === 'viz-tick')).forEach(([f, cls]) => {
      const yy = Y(f);
      if (used.some((u) => Math.abs(u - yy) < fs * 1.25)) return;
      used.push(yy);
      late.push(ctx.text(ctx.svg, ctx.fmt(f * 100, { unit: '%', digits: 0 }), { x: x0 - fs * 0.5, y: yy, size: fs, cls, anchor: 'end', keep: false }));
    });

    // 가로 눈금: 제곱근이면 보기 좋은 값 목록에서, 선형이면 ticks
    let cand;
    if (sqrt) {
      const nice = [0, 1, 2, 3, 5, 7, 10, 14, 20, 30, 45, 60, 90, 120, 180, 270, 365, 500, 730, 1000];
      const mag = Math.pow(10, Math.max(0, Math.floor(Math.log10(Math.max(1, hi))) - 2));
      cand = nice.map((v) => v * mag).filter((v) => v >= lo && v <= hi);
    } else cand = ctx.ticks(lo, hi, Math.max(2, Math.floor((x1 - x0) / (fs * 5)))).values;
    let lastR = -1e9;
    cand.forEach((v) => {
      let s2 = val(v);
      if (ctx.measure(s2, { size: fs, cls: 'viz-tick' }) > (x1 - x0) / 4) s2 = ctx.fmt(v, { unit: false, digits: 1 });
      const w2 = ctx.measure(s2, { size: fs, cls: 'viz-tick' });
      if (w2 > x1 - x0) return;
      const left = ctx.clamp(X(v) - w2 / 2, x0 - fs * 0.3, x1 - w2);
      if (left < lastR + fs * 0.8) return;
      lastR = left + w2;
      late.push(ctx.text(ctx.svg, s2, { x: left, y: baseY + tickH * 0.5, size: fs, cls: 'viz-tick', keep: false }));
    });

    // 등장: 강조 면 → 숫자 → 꼬리 → 기준선 → 글자
    const fg = ctx.enter(face, { kind: 'grow', axis: 'x', delay: 100, duration: 700 });
    ctx.enter(num && num.g, { kind: 'fade', delay: fg - 200, dy: 10, duration: 450 });
    ctx.enter(marks, { kind: 'grow', axis: 'x', delay: fg - 100, duration: 500 });
    ctx.enter(tailLine, { kind: 'draw', delay: fg - 100, duration: 600 });
    ctx.enter(ref, { kind: 'fade', delay: fg, duration: 400 });
    ctx.enter(late, { kind: 'fade', delay: fg, duration: 400 });
  }
});
