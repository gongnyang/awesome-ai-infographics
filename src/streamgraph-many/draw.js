/* 스트림그래프: 계열 5개 이상을 가운데 축 기준 대칭으로 쌓아 흐르는 면으로. 강조 계열을 한가운데 층에 두고 강조 면으로 칠해
   가장 두껍게 부푼 곳 안에 최고값. 다른 층은 두꺼운 곳 안에 이름만(값 대신 흐름 모양), 범례 없음. 킷 v1.2 */
VIZ.define({
  schema: { rows: { min: 1, max: 10, row: { label: 'text', values: 'list' } } },
  fields: { periods: 'list?' },
  draw(ctx, d) {
    const { W, H } = ctx;
    const fs = ctx.fs(15), ts = ctx.fs(15);
    const val = (v) => { const x = typeof v === 'number' ? v : Number(v); return v !== null && v !== '' && isFinite(x) ? Math.max(0, x) : 0; };
    let m = Math.max(0, ...d.rows.map((r) => r.values.length));
    m = Math.min(m, 60);
    if (m < 1) return ctx.empty('값이 없음');
    const rows = d.rows.map((r) => {
      let v = Array.from({ length: m }, (_, i) => val(r.values[i]));
      if (m === 1) v = [v[0], v[0]];
      const peak = Math.max(...v), mean = v.reduce((a, b) => a + b, 0) / v.length;
      return { label: r.label, v, peak, at: v.indexOf(peak), value: peak, bulge: peak - mean };
    });
    const M = rows[0].v.length;
    const totals = Array.from({ length: M }, (_, i) => rows.reduce((s, r) => s + r.v[i], 0));
    const maxT = Math.max(...totals);
    if (!(maxT > 0)) return ctx.empty('모든 값이 0');
    const per = (i) => {
      const p = Array.isArray(d.periods) ? d.periods[i] : undefined;
      return typeof p === 'string' || typeof p === 'number' ? String(p) : String(i + 1);
    };

    // 강조 층: 지정 이름, 없으면 평균보다 가장 크게 부푼 계열
    const fi = ctx.focus(rows, undefined, { by: 'bulge', fallback: 'max' });
    // 쌓는 차례: 강조 층을 한가운데, 나머지는 합이 큰 것부터 위아래로 번갈아(바깥으로 갈수록 작게)
    const others = rows.map((r, i) => i).filter((i) => i !== fi)
      .sort((a, b) => rows[b].v.reduce((s, x) => s + x, 0) - rows[a].v.reduce((s, x) => s + x, 0));
    const above = [], below = [];
    others.forEach((i, k) => (k % 2 ? below : above).push(i));
    const order = [...above.slice().reverse(), ...(fi >= 0 ? [fi] : []), ...below];   // 위에서 아래로
    const depth = new Map();
    above.forEach((i, k) => depth.set(i, k + 1));
    below.forEach((i, k) => depth.set(i, k + 1));

    // 판: 아래 기간 이름 줄
    const tickH = ts * 2, padT = 4;
    const sh = Math.max(20, H - tickH - padT);
    const k = sh / maxT, mid = padT + sh / 2;
    // 촘촘한 표본(단조 3차 보간)으로 면 가장자리와 안쪽 상자를 같이 셈
    const S = Math.max(24, Math.min(240, Math.round(W / 5)));
    const xs = Array.from({ length: S }, (_, j) => (j / (S - 1)) * W);
    const interp = (ys) => {
      const n = ys.length, dl = [], tg = new Array(n).fill(0);
      for (let i = 0; i < n - 1; i++) dl.push(ys[i + 1] - ys[i]);
      for (let i = 1; i < n - 1; i++) tg[i] = dl[i - 1] * dl[i] <= 0 ? 0 : (2 * dl[i - 1] * dl[i]) / (dl[i - 1] + dl[i]);
      tg[0] = dl[0]; tg[n - 1] = dl[n - 2];
      return (t) => {
        const u = t * (n - 1), i = Math.min(n - 2, Math.floor(u)), s = u - i;
        const h00 = 2 * s * s * s - 3 * s * s + 1, h10 = s * s * s - 2 * s * s + s, h01 = -2 * s * s * s + 3 * s * s, h11 = s * s * s - s * s;
        return Math.max(0, h00 * ys[i] + h10 * tg[i] + h01 * ys[i + 1] + h11 * tg[i + 1]);
      };
    };
    const smooth = rows.map((r) => { const f = interp(r.v); return xs.map((_, j) => f(j / (S - 1))); });
    const tot = xs.map((_, j) => rows.reduce((s, r, i) => s + smooth[i][j], 0));
    const gap = ctx.clamp(H * 0.002, 0.6, 1.2);
    const edge = {};   // i → {up:[], dn:[]} 화면 y
    const cur = tot.map((t) => mid - (t * k) / 2);
    order.forEach((i) => {
      const up = [], dn = [];
      xs.forEach((_, j) => {
        const th = smooth[i][j] * k, a = cur[j], b = a + th;
        const g = th > gap * 4 ? gap : 0;
        up.push(a + g); dn.push(b - g);
        cur[j] = b;
      });
      edge[i] = { up, dn };
    });
    const pathOf = (i) => {
      const e = edge[i];
      let s = `M${xs[0]},${e.up[0]}`;
      for (let j = 1; j < S; j++) s += `L${xs[j].toFixed(1)},${e.up[j].toFixed(1)}`;
      for (let j = S - 1; j >= 0; j--) s += `L${xs[j].toFixed(1)},${e.dn[j].toFixed(1)}`;
      return s + 'Z';
    };
    // 층 안 가장 큰 가로 상자: 폭 w칸 동안 겹치는 세로 구간
    const spanBox = (i, j0, w) => {
      const e = edge[i];
      let t = -Infinity, b = Infinity;
      for (let j = j0; j < j0 + w; j++) { t = Math.max(t, e.up[j]); b = Math.min(b, e.dn[j]); }
      return { x: xs[j0], y: t, w: xs[j0 + w - 1] - xs[j0], h: b - t };
    };
    const dx = W / (S - 1);

    const layers = [], late = [];
    let face = null, num = null;
    order.forEach((i) => {
      if (i === fi) {
        face = ctx.focusFill(ctx.svg, { d: pathOf(i) }, { dir: 'x' });
        layers.push(face);
      } else {
        layers.push(ctx.el('path', { class: ctx.step(Math.min(4, depth.get(i))), d: pathOf(i) }));
      }
    });

    // 강조 층 안 숫자: 최고값 + 이름 + 최고 기간. 상자는 숫자가 가장 크게 들어가는 자리
    if (fi >= 0) {
      const r = rows[fi];
      const unit = d.unit || '';
      const nw = ctx.measure(ctx.fmt(r.peak, { unit: false, digits: 1 }), { size: 100, cls: 'viz-num' }) / 100 + (unit ? 0.45 * unit.length : 0);
      let best = null, bestS = -1;
      for (let w = Math.max(3, Math.round(S * 0.08)); w <= Math.round(S * 0.6); w += Math.max(1, Math.round(S / 60))) {
        for (let j0 = 0; j0 + w <= S; j0 += Math.max(1, Math.round(S / 120))) {
          const bx = spanBox(fi, j0, w);
          if (bx.h <= 0) continue;
          const sc = Math.min(bx.h / 1.15, bx.w / (nw + 0.9));
          if (sc > bestS) { bestS = sc; best = bx; }
        }
      }
      if (best) {
        const base = { box: best, value: r.peak, digits: 1, unit, on: face, out: 'none', align: 'bl' };
        for (const o of [{ label: r.label, sub: `${per(r.at)} 최고` }, { label: r.label }, {}, { min: ctx.fs(22) }]) {
          const res = ctx.numberIn(ctx.svg, { ...base, ...o });
          if (res.g) { num = res; break; }
        }
      }
    }

    // 다른 층 이름: 이름 폭만큼 겹치는 세로 구간이 가장 두꺼운 곳 가운데
    order.forEach((i) => {
      if (i === fi) return;
      const lab = rows[i].label;
      const lw = ctx.measure(lab, { size: fs, cls: 'viz-in-label' }) + fs * 0.8;
      const w = Math.max(2, Math.ceil(lw / dx) + 1);
      if (w > S) return;
      let best = null;
      for (let j0 = 0; j0 + w <= S; j0++) {
        const bx = spanBox(i, j0, w);
        if (!best || bx.h > best.h) best = bx;
      }
      if (!best || best.h < fs * 1.2) return;
      const st = Math.min(4, depth.get(i));
      late.push(ctx.text(ctx.svg, lab, { x: best.x + best.w / 2, y: best.y + best.h / 2, size: fs, cls: 'viz-in-label on-s' + (st + 1), anchor: 'middle', keep: false }));
    });

    // 기간 이름: 판 아래, 칸에 맞게 솎고 최고 기간은 굵게
    const yT = H - tickH * 0.45;
    const xAt = (i) => (M === 1 ? W / 2 : (i / (M - 1)) * W);
    const tw = Math.max(...Array.from({ length: M }, (_, i) => ctx.measure(per(i), { size: ts, cls: 'viz-tick' })));
    const every = Math.max(1, Math.ceil((tw + ts * 1.2) / Math.max(1, W / Math.max(1, M - 1))));
    const pk = fi >= 0 ? rows[fi].at : -1;
    const shown = [];
    for (let i = 0; i < M; i += every) shown.push(i);
    if (pk >= 0 && shown.indexOf(pk) < 0) shown.push(pk);
    const keep = shown.filter((i) => i === pk || pk < 0 || Math.abs(xAt(i) - xAt(pk)) >= tw + ts);
    keep.forEach((i) => {
      const isP = i === pk;
      const anchor = i === 0 ? 'start' : i === M - 1 ? 'end' : 'middle';
      late.push(ctx.text(ctx.svg, per(i), { x: xAt(i), y: yT, size: isP ? ctx.fs(17) : ts, cls: isP ? 'viz-label is-focus' : 'viz-tick', anchor, maxW: Math.max(tw, W / 6) }));
    });

    // 등장: 층이 왼쪽에서 흘러 들어옴 → 강조 숫자 → 이름
    const t0 = ctx.enter(layers, { kind: 'fade', delay: 120, stagger: 70, duration: 700, dx: -24 });
    ctx.enter(num && num.g, { kind: 'fade', delay: t0 - 200, dy: 10, duration: 450 });
    ctx.enter(late, { kind: 'fade', delay: t0, duration: 400 });
  }
});
