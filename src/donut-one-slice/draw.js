/* 한 조각 강조 도넛(가는 고리): 강조 조각을 12시부터 시계 방향으로 먼저 놓고 조금 두꺼운 강조 호로, 나머지 조각은 가는 옅은 호.
   조각 사이는 틈으로 끊고, 고리 안 가운데에 강조 조각 이름과 몫(%)을 크게. 나머지 이름은 바깥에 가는 지시선으로. 킷 v1.4 */
VIZ.define({
  schema: { rows: { min: 1, max: 5, row: { label: 'text', value: 'num+' } } },
  draw(ctx, d) {
    const { W, H, narrow } = ctx;
    const all = d.rows.filter((r) => r.value > 0);
    const total = all.reduce((s, r) => s + r.value, 0);
    if (!total || W < 40 || H < 40) return ctx.empty(total ? '그릴 자리가 너무 좁음' : '합계가 0이라 비율을 그릴 수 없음');
    const fi = Math.max(0, ctx.focus(all));
    const rows = [all[fi], ...all.filter((_, k) => k !== fi)];
    const pct = (v) => ctx.fmt(v / total * 100, { format: 'percent', unit: false });
    const sMin = Math.ceil(11.5 / (ctx.scale || 1));

    // 바깥 이름표(강조 조각 빼고): 이름 + %
    const fs = Math.max(ctx.clamp(Math.min(W, H) * 0.045, narrow ? 19 : 15, 24), sMin);
    const NST = { cls: 'viz-label', size: fs }, PST = { cls: 'viz-label', size: fs, weight: 700 };
    const gap = fs * 0.4;
    const items = rows.map((r, k) => ({ r, focus: k === 0, name: r.label, pct: pct(r.value) + '%' }));
    const outs = items.slice(1);
    outs.forEach((it) => { it.w = ctx.measure(it.name, NST) + gap + ctx.measure(it.pct, PST); });
    // 조각 가운데 각도로 이름표가 놓일 쪽을 먼저 정하고, 이름표가 있는 쪽만 자리를 비움(한쪽뿐이면 고리를 반대쪽으로 밀어 키움)
    {
      let acc = 0;
      items.forEach((it) => { const span = it.r.value / total * Math.PI * 2; it.mid = -Math.PI / 2 + acc + span / 2; acc += span; });
      outs.forEach((it) => { it.side = Math.cos(it.mid) >= -1e-6 ? 1 : -1; });
    }
    const elbow = fs * 1.1, run = fs * 1.2;
    const need = (side) => { const ws = outs.filter((it) => it.side === side).map((it) => it.w); return ws.length ? Math.max(...ws) + elbow + run + 8 : 6; };
    const nL = need(-1), nR = need(1);
    const R = Math.max(40, Math.min(H / 2 - fs * 0.4, (W - nL - nR) / 2 - 4, W / 2 - fs));
    const cx = ctx.clamp(nL + (W - nL - nR) / 2, R + 8, W - R - 8), cy = H / 2;

    // 고리 두께: 나머지는 가는 호, 강조는 그 1.9배
    const t = ctx.clamp(R * 0.075, 5, 16), tf = t * 1.9;
    const rm = R - tf / 2;                               // 호 가운데 반지름
    const gapA = Math.min(0.08, (t * 0.9) / rm);         // 조각 사이 틈(각)
    const P = (a, rr) => [cx + rr * Math.cos(a), cy + rr * Math.sin(a)];
    const arcD = (a0, a1, rr) => {
      if (a1 - a0 >= Math.PI * 2 - 1e-6) a1 = a0 + Math.PI * 2 - 1e-4;
      const [x0, y0] = P(a0, rr), [x1, y1] = P(a1, rr);
      return `M${x0},${y0}A${rr},${rr} 0 ${a1 - a0 > Math.PI ? 1 : 0} 1 ${x1},${y1}`;
    };
    // 바탕 고리(가는 테): 틈 사이로 원이 이어 보이게
    const ring = ctx.el('circle', { class: 'viz-hair', cx, cy, r: rm });
    const marks = [], focusBits = [];
    let a = -Math.PI / 2;
    const one = items.length === 1;
    items.forEach((it, k) => {
      const span = it.r.value / total * Math.PI * 2;
      const a0 = a + (one ? 0 : gapA / 2), a1 = a + span - (one ? 0 : gapA / 2);
      it.mid = a + span / 2;
      a += span;
      if (a1 <= a0) return;
      const w = it.focus ? tf : t;
      // 둥근 끝이 틈을 메우지 않게, 짧은 호는 각진 끝
      const capA = w / 2 / rm, round = !one && a1 - a0 > capA * 2.4;
      const b0 = round ? a0 + capA : a0, b1 = round ? a1 - capA : a1;
      const p = ctx.el('path', { d: arcD(b0, b1, rm), class: it.focus ? 'viz-pipe' : 'viz-pipe r' + Math.min(5, 3 + k) });
      p.style.strokeWidth = w + 'px';
      p.style.strokeLinecap = round ? 'round' : 'butt';
      if (it.focus) {
        const [sx, sy] = P(b0, rm), [ex, ey] = P(b1, rm);
        p.style.stroke = ctx.focusStroke({ x1: sx, y1: sy, x2: ex, y2: ey, from: 's2', to: 's4' });
        focusBits.push(p);
      } else marks.push(p);
    });

    // 바깥 이름표 자리: 조각 가운데 각도에서 바깥으로 꺾어 좌우 열로, 겹치면 세로로 밀기
    outs.forEach((it) => {
      const c = Math.cos(it.mid), s = Math.sin(it.mid);
      it.p0 = [cx + (R + 3) * c, cy + (R + 3) * s];
      it.p1 = [cx + (R + elbow) * c, cy + (R + elbow) * s];
      it.y = it.p1[1];
      it.h = fs * 1.6;
    });
    [1, -1].forEach((side) => ctx.dodge(outs.filter((it) => it.side === side), { lo: fs * 0.1, hi: H - fs * 0.1 }));
    const late = [];
    outs.forEach((it) => {
      const lx = cx + it.side * (R + elbow + run);
      const ld = ctx.el('polyline', { class: 'viz-pipe r4', points: `${it.p0} ${it.p1[0]},${it.y} ${lx - it.side * 6},${it.y}` });
      ld.style.strokeWidth = '1px';
      late.push(ld);
      const room = (it.side > 0 ? W - lx : lx) - 2;
      const pw = gap + ctx.measure(it.pct, PST);
      const txt = ctx.el('text', { x: lx, y: it.y, 'dominant-baseline': 'central', 'text-anchor': it.side > 0 ? 'start' : 'end', class: 'viz-label' });
      txt.style.fontSize = fs + 'px';
      ctx.el('tspan', {}, txt).textContent = ctx.clip(it.name, Math.max(20, room - pw), NST);
      const tp = ctx.el('tspan', { dx: gap }, txt);
      tp.style.fontWeight = 700;
      tp.textContent = it.pct;
      late.push(txt);
    });

    // 가운데: 강조 조각 이름과 몫. 고리 안쪽 원에 드는 사각
    const rin = rm - tf / 2 - Math.max(6, t * 0.6);
    const bw = rin * 1.62, bh = rin * 1.3;
    const box = { x: cx - bw / 2, y: cy - bh / 2, w: bw, h: bh };
    const fstr = pct(items[0].r.value), fv = Number(fstr.replace(/,/g, '')), fd = (fstr.split('.')[1] || '').length;
    let res = ctx.numberIn(ctx.svg, { box, value: fv, digits: fd, unit: '%', label: items[0].name, labelLines: 2, align: 'center', out: 'none', max: rin * 0.8, min: Math.max(sMin * 1.3, ctx.fs(24)) });
    if (!res.g) res = ctx.numberIn(ctx.svg, { box, value: fv, digits: fd, unit: '%', align: 'center', out: 'none', max: rin * 0.8, min: sMin * 1.2 });
    if (!res.g) {
      const tx = ctx.text(ctx.svg, fstr + '%', { x: cx, y: cy, size: Math.max(sMin, Math.min(rin * 0.7, ctx.fs(40))), cls: 'viz-value is-focus', anchor: 'middle', weight: 700 });
      res = { g: tx };
    }

    ctx.enter(ring, { kind: 'fade', duration: 250 });
    ctx.enter(marks, { kind: 'fade', delay: 100, duration: 350 });
    ctx.enter(focusBits, { kind: 'fade', delay: 200, duration: 450 });
    if (res.g) ctx.enter(res.g, { kind: 'fade', delay: 350, duration: 350 });
    ctx.enter(late, { kind: 'fade', delay: 450, duration: 350 });
  }
});
