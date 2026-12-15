/* 2-4 조각 파이: 반을 넘는 강조 조각을 9시 쪽으로 펼쳐 살짝 떼어 내고, 그 조각 안에서 가장 큰 사각 자리를 찾아 몫(%)을 넣음.
   나머지 조각은 3시 쪽에 큰 것부터 모아 조각 안에 이름·몫, 안 들어가는 좁은 조각만 바깥 지시선 끝에. 킷 v1.2 */
VIZ.define({
  schema: { rows: { min: 1, max: 4, row: { label: 'text', value: 'num+' } } },
  fields: { sub: 'text?' },
  draw(ctx, d) {
    const { W, H } = ctx;
    const TAU = Math.PI * 2;
    const all = d.rows.filter((r) => r.value > 0);
    const total = all.reduce((s, r) => s + r.value, 0);
    if (!total) return ctx.empty('합계가 0이라 몫을 그릴 수 없음');
    if (W < 60 || H < 60) return ctx.empty('그릴 자리가 너무 좁음');
    const fi = Math.max(0, ctx.focus(all));
    const share = (r) => ctx.div(r.value * 100, total);
    const dig = (r) => (share(r) < 1 ? 1 : 0);
    const pct = (r) => ctx.fmt(share(r), { format: 'percent', digits: dig(r) });

    // 각도: 강조 조각 가운데를 9시(π)에, 나머지는 그 끝에서부터 큰 것 순서로 시계 방향
    const f = all[fi];
    const fSpan = f.value / total * TAU;
    const fa0 = Math.PI - fSpan / 2, fa1 = fa0 + fSpan;
    let at = fa1;
    const parts = all.filter((_, k) => k !== fi).sort((p, q) => q.value - p.value).map((r, k) => {
      const s = r.value / total * TAU, p = { r, k, a0: at, a1: at + s, mid: at + s / 2 };
      at += s;
      return p;
    });

    // 점이 부채꼴 안(가장자리에서 m 이상 안쪽)에 있는지
    const inWedge = (px, py, c, rad, b0, b1, m) => {
      const dx = px - c[0], dy = py - c[1], dist = Math.hypot(dx, dy);
      if (dist > rad - m) return false;
      const s = b1 - b0;
      if (s >= TAU - 1e-6) return true;
      let t = (Math.atan2(dy, dx) - b0) % TAU;
      if (t < 0) t += TAU;
      if (t > s) return false;
      for (const e of [b0, b1]) {
        const ux = Math.cos(e), uy = Math.sin(e), proj = dx * ux + dy * uy;
        if ((proj > 0 ? Math.abs(dx * uy - dy * ux) : dist) < m) return false;
      }
      return true;
    };
    // 부채꼴 안에 드는 가장 큰 사각형(가로세로비마다 하나)
    const bestRects = (c, rad, b0, b1, m, aspects) => aspects.map((asp) => {
      let best = null;
      const N = 18, S = 6;
      for (let i = 1; i < N; i++) for (let j = 1; j < N; j++) {
        const x = c[0] - rad + 2 * rad * i / N, y = c[1] - rad + 2 * rad * j / N;
        if (!inWedge(x, y, c, rad, b0, b1, m)) continue;
        const ok = (h) => {
          const w = h * asp;
          for (let u = 0; u <= S; u++) for (let v = 0; v <= S; v++) if (!inWedge(x - w / 2 + w * u / S, y - h / 2 + h * v / S, c, rad, b0, b1, m)) return false;
          return true;
        };
        let lo = 0, hi = 2 * rad / Math.max(1, asp);
        if (best && !ok(best.h * 1.001)) continue;
        for (let q = 0; q < 11; q++) { const mid = (lo + hi) / 2; if (ok(mid)) lo = mid; else hi = mid; }
        if (!best || lo > best.h) best = { x: x - lo * asp / 2, y: y - lo / 2, w: lo * asp, h: lo };
      }
      return best;
    }).filter(Boolean);
    const move = (b, dx, dy) => ({ x: b.x + dx, y: b.y + dy, w: b.w, h: b.h });
    const sector = (c, rad, b0, b1) => {
      if (b1 - b0 >= TAU - 1e-6) return `M${c[0] - rad},${c[1]}a${rad},${rad} 0 1 0 ${rad * 2},0a${rad},${rad} 0 1 0 ${-rad * 2},0Z`;
      const p = (t) => `${c[0] + rad * Math.cos(t)},${c[1] + rad * Math.sin(t)}`;
      return `M${c[0]},${c[1]}L${p(b0)}A${rad},${rad} 0 ${b1 - b0 > Math.PI ? 1 : 0} 1 ${p(b1)}Z`;
    };

    // 크기: 높이를 먼저 채우고, 바깥 이름표 자리가 모자라면 줄임
    const calFs = ctx.fs(17);
    const padY = Math.max(4, H * 0.02);
    const elbow = ctx.clamp(Math.min(W, H) * 0.07, 16, 40);
    const base = parseFloat(ctx.css('--in-label-size')) || 16;
    const plan = (R) => {
      const off = R * 0.045, gap = Math.max(2, R * 0.018), Rr = R * 0.94;
      const insz = ctx.fs(ctx.clamp(R * 0.1, base, 26)), vs = ctx.fs(insz * 1.15), pad = ctx.clamp(R * 0.04, 6, 16);
      const pl = parts.map((p) => {
        const c = [gap * Math.cos(p.mid), gap * Math.sin(p.mid)];
        const m = Math.max(3, R * 0.03);
        const vw = ctx.measure(pct(p.r), { size: vs, cls: 'viz-in-value' });
        const rects = bestRects(c, Rr, p.a0, p.a1, m, [1, 1.4, 2]);
        const need = { w: Math.max(ctx.measure(p.r.label, { size: insz, cls: 'viz-in-label' }), vw) + 2 * pad, h: insz * 1.3 + vs * 1.3 + pad * 1.4 };
        const box = rects.find((b) => b.w >= need.w && b.h >= need.h) || null;
        // 이름까지는 안 들어가면 몫만 조각 안에, 이름은 바깥
        const vbox = box ? null : rects.find((b) => b.w >= vw + pad && b.h >= vs * 1.2) || null;
        return { ...p, c, Rr, box, vbox };
      });
      let left = 0, right = 0;
      pl.forEach((p) => {
        if (p.box) return;
        p.text = p.vbox ? p.r.label : `${p.r.label} ${pct(p.r)}`;
        p.side = Math.cos(p.mid) >= 0 ? 1 : -1;
        const w = elbow + 8 + ctx.measure(p.text, { size: calFs, cls: 'viz-callout-text' });
        if (p.side > 0) right = Math.max(right, w); else left = Math.max(left, w);
      });
      return { R, off, gap, Rr, pl, left, right, insz, vs };
    };
    let P = plan(Math.max(24, H / 2 - padY - H * 0.01));
    for (let it = 0; it < 2 && 2 * P.R + P.left + P.right + 8 > W; it++) P = plan(Math.max(24, (W - P.left - P.right - 8) / 2));
    const { R, off, Rr } = P;
    const cx = ctx.clamp((W - (2 * R + P.left + P.right)) / 2 + P.left + R, R, W - R), cy = H / 2;

    // 강조 조각: 9시 쪽으로 떼어 냄
    const fc = [cx - off, cy];
    const face = ctx.focusFill(ctx.svg, { d: sector(fc, R, fa0, fa1) }, { dir: 'x' });
    face.classList.add('pie-focus');

    // 나머지 조각
    const slices = [], late = [];
    P.pl.forEach((p) => {
      const c = [cx + p.c[0], cy + p.c[1]];
      slices.push(ctx.el('path', { class: ctx.step(p.k), d: sector(c, p.Rr, p.a0, p.a1) }));
    });
    P.pl.forEach((p) => {
      const step = Math.min(p.k, 4) + 1;
      if (p.box) {
        const li = ctx.labelIn(ctx.svg, { box: move(p.box, cx, cy), label: p.r.label, value: pct(p.r), step, size: P.insz, layout: 'stack', out: 'none' });
        if (li.inside) { late.push(li.g); return; }
        li.g.remove();
        p.text = `${p.r.label} ${pct(p.r)}`;
        p.side = Math.cos(p.mid) >= 0 ? 1 : -1;
      } else if (p.vbox) {
        const b = move(p.vbox, cx, cy);
        late.push(ctx.text(ctx.svg, pct(p.r), { x: b.x + b.w / 2, y: b.y + b.h / 2, size: P.vs, cls: 'viz-in-value on-s' + step, anchor: 'middle', keep: false }));
      }
      p.call = true;
    });
    // 바깥 이름표: 조각 가운데 각도에서 좌우 열로, 겹치면 세로로 밀기
    const calls = P.pl.filter((p) => p.call).map((p) => {
      const px = cx + p.c[0] + (Rr + 2) * Math.cos(p.mid), py = cy + p.c[1] + (Rr + 2) * Math.sin(p.mid);
      return { p, px, py, y: py, h: calFs * 1.6, side: p.side };
    });
    [1, -1].forEach((side) => ctx.dodge(calls.filter((c) => c.side === side), { lo: calFs * 0.8, hi: H - calFs * 0.8 }));
    calls.forEach((c) => {
      const tx = cx + c.side * (R + elbow);
      late.push(ctx.callout(ctx.svg, { x: c.px, y: c.py, tx, ty: c.y, text: c.p.text, size: calFs, anchor: c.side > 0 ? 'start' : 'end', maxW: c.side > 0 ? W - tx - 8 : tx - 8, r: 2.6 }));
    });

    // 강조 숫자: 강조 조각 안 가장 큰 사각 자리 몇 벌에 넣어 보고 가장 크게 들어간 것을 남김
    const sub = d.sub || `${ctx.fmt(f.value, { digits: 0 })}, 전체 ${ctx.fmt(total, { digits: 0 })} 가운데`;
    const boxes = bestRects(fc, R, fa0, fa1, Math.max(4, R * 0.04), [0.85, 1.15, 1.5, 2]);
    let num = null;
    const tryNum = (o) => boxes.forEach((b) => {
      const res = ctx.numberIn(ctx.svg, { box: b, value: share(f), unit: '%', digits: dig(f), label: f.label, sub, on: face, out: 'none', ...o });
      if (!res.g) return;
      const score = res.size * (1 + 0.15 * (2 - res.dropped.length));
      if (!num || score > num.score) { if (num) num.g.remove(); num = { ...res, score }; } else res.g.remove();
    });
    tryNum({});
    if (!num) tryNum({ min: ctx.fs(22) });
    if (!num) {
      const tx = cx - R - elbow;
      late.push(ctx.callout(ctx.svg, { x: fc[0] - R, y: cy, tx, ty: cy, text: `${f.label} ${pct(f)}`, size: calFs, anchor: 'end', cls: 'is-focus', maxW: Math.max(20, tx - 4), r: 2.6 }));
    }

    const t0 = ctx.enter(slices, { kind: 'fade', delay: 120, stagger: 120, duration: 420 });
    const t1 = ctx.enter(face, { kind: 'fade', dx: 14, delay: 200, duration: 650 });
    ctx.enter(num && num.g, { kind: 'fade', delay: t1 - 150, duration: 450 });
    ctx.enter(late, { kind: 'fade', delay: Math.max(t0, t1) - 200, duration: 400 });
  }
});
