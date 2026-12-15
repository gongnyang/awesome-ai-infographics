/* 목표 달성 고리: 목표마다 12시에서 시계 방향으로 도는 고리를 겹겹이 두고 4분의 3 바퀴를 100%로 삼음(왼쪽 위 4분면은 이름 자리).
   가장 짧은 고리를 맨 바깥에 두껍게 놓고, 그 끝을 오른쪽으로 뻗은 깃발 면으로 이어 강조 면 하나로 칠한 뒤 깃발 안에 달성률.
   나머지 고리는 시작점 왼쪽에 이름, 고리 끝 안(좁으면 끝 바로 뒤 트랙 위)에 달성률. 킷 v1.2 */
VIZ.define({
  schema: { rows: { min: 2, max: 6, row: { label: 'text', value: 'num+' } } },
  fields: { full: 'num?', sub: 'text?', digits: 'num?' },
  draw(ctx, d) {
    const { W, H } = ctx;
    const fs = ctx.fs(16), vfs = ctx.fs(17);
    const full = d.full > 0 ? d.full : 100;
    const digits = d.digits !== undefined ? d.digits : 0;
    const SWEEP = Math.PI * 1.5, A0 = -Math.PI / 2;
    const rows0 = d.rows.map((r, i) => ({ ...r, i }));
    const fi0 = ctx.focus(rows0, undefined, { fallback: 'min' });
    if (fi0 < 0) return ctx.empty('강조할 목표가 없음');
    // 바깥 → 안: 강조 고리, 나머지는 값이 작은 순
    const others = rows0.filter((r, i) => i !== fi0).sort((a, b) => a.value - b.value || a.i - b.i);
    const rows = [rows0[fi0], ...others];
    const n = rows.length;
    const pct = (v) => ctx.fmt(v, { unit: d.unit === undefined ? '%' : d.unit, digits });
    const ang = (v) => A0 + SWEEP * ctx.clamp(ctx.div(v, full), 0, 1);
    const P = (cx, cy, r, a) => [cx + r * Math.cos(a), cy + r * Math.sin(a)];
    const band = (cx, cy, r0, r1, a0, a1) => {
      const big = a1 - a0 > Math.PI ? 1 : 0;
      const [x1, y1] = P(cx, cy, r1, a0), [x2, y2] = P(cx, cy, r1, a1), [x3, y3] = P(cx, cy, r0, a1), [x4, y4] = P(cx, cy, r0, a0);
      return `M${x1} ${y1}A${r1} ${r1} 0 ${big} 1 ${x2} ${y2}L${x3} ${y3}A${r0} ${r0} 0 ${big} 0 ${x4} ${y4}Z`;
    };
    const rrect = (x, y, w, h, q) => {
      q = Math.min(q, w / 2, h / 2);
      return `M${x + q} ${y}H${x + w - q}A${q} ${q} 0 0 1 ${x + w} ${y + q}V${y + h - q}A${q} ${q} 0 0 1 ${x + w - q} ${y + h}H${x + q}A${q} ${q} 0 0 1 ${x} ${y + h - q}V${y + q}A${q} ${q} 0 0 1 ${x + q} ${y}Z`;
    };

    // 크기: 원 지름 + 오른쪽 깃발이 판 폭에 들어가게
    const R = Math.max(20, Math.min(H / 2 - 2, W * 0.36));
    const holeK = ctx.narrow ? 0.1 : 0.2;
    const fMul = 1.9, gapK = 0.32;
    const t = (R * (1 - holeK)) / (fMul + (n - 1) * (1 + gapK) + gapK);
    const tf = t * fMul, gp = t * gapK;
    const radii = [];
    let ro = R;
    rows.forEach((r, k) => { const th = k === 0 ? tf : t; radii.push([ro - th, ro]); ro -= th + gp; });

    // 깃발: 강조 고리 끝에서 오른쪽으로
    const f = rows[0];
    const aF = ang(f.value);
    const rmF = (radii[0][0] + radii[0][1]) / 2;
    const ph = ctx.clamp(H * 0.4, tf * 1.4, H * 0.56);
    const pwWant = Math.max(fs * 14, Math.min(W * 0.46, W - R * 2 - fs * 3));
    const compW = R + Math.max(R, R * Math.cos(aF) + pwWant);
    const cx = Math.max(R, (W - compW) / 2 + R), cy = H / 2;
    const [ex, ey] = P(cx, cy, rmF, aF);
    const attach = aF <= Math.PI * 0.32;  // 끝이 오른쪽 반에 있으면 깃발을 끝에 붙임
    const fx = attach ? ex - tf * 0.5 : cx + R + gp * 2;
    const fy = ctx.clamp((attach ? ey : cy) - ph / 2, 0, H - ph);
    const fw = Math.max(0, Math.min(W - fx, pwWant + (attach ? tf * 0.5 : 0)));

    const marks = [], late = [], focusBits = [];
    // 트랙(100% 자리)
    rows.forEach((r, k) => marks.push(ctx.el('path', { class: ctx.step(4), d: band(cx, cy, radii[k][0], radii[k][1], A0, A0 + SWEEP) })));
    // 나머지 고리
    const ink = [];
    // 글자끼리 겹치면 뒤에 놓인 것을 뺌(회전 글자라 화면 상자로 봄)
    const placed = [];
    const keep = (node) => {
      const b = node.getBoundingClientRect();
      if (placed.some((q) => b.left < q.right && b.right > q.left && b.top < q.bottom && b.bottom > q.top)) { node.remove(); return false; }
      placed.push(b);
      return true;
    };
    rows.forEach((r, k) => {
      if (k === 0) return;
      const [r0, r1] = radii[k], rm = (r0 + r1) / 2, a1 = ang(r.value);
      const st = k <= 2 ? 1 : 2;
      if (a1 > A0) ink.push(ctx.el('path', { class: ctx.step(st), d: band(cx, cy, r0, r1, A0, a1) }));
      // 이름: 시작점 왼쪽
      const nx = cx - fs * 0.5, ny = cy - rm;
      const tn = ctx.text(ctx.svg, r.label, { x: nx, y: ny, size: fs, cls: 'viz-label', anchor: 'end', maxW: Math.max(0, nx - 2), keep: false });
      if (nx < fs * 2 || t < fs * 0.95) tn.remove(); else if (keep(tn)) late.push(tn);
      // 달성률: 고리 끝 안, 짧으면 끝 바로 뒤 트랙 위
      const s = pct(r.value), sw = ctx.measure(s, { size: vfs, cls: 'viz-in-value' });
      if (t < vfs * 0.95) return;
      const pad = 6;
      const cand = [];
      // 끝 안을 먼저, 이웃 글자와 겹치면 끝 바로 뒤 트랙 위, 그래도 겹치면 고리 안에서 시작 쪽으로 조금씩 물림
      for (let q = 0; q < 4; q++) {
        const phi = a1 - (sw / 2 + pad + q * sw * 0.7) / rm;
        if (phi - (sw / 2 + pad) / rm >= A0) cand.push([true, phi]);
        if (q === 0 && rm * (A0 + SWEEP - a1) >= sw + pad * 2) cand.push([false, a1 + (sw / 2 + pad) / rm]);
      }
      cand.some(([inside, phi]) => {
        const [tx, ty] = P(cx, cy, rm, phi);
        let deg = phi * 180 / Math.PI + 90;
        const nd = ((deg % 360) + 360) % 360;
        if (nd > 90 && nd < 270) deg += 180;
        const tt = ctx.text(ctx.svg, s, { x: tx, y: ty, size: vfs, cls: inside ? 'viz-in-value on-s' + (st + 1) : 'viz-in-value on-s5', anchor: 'middle', keep: false });
        tt.setAttribute('transform', `rotate(${deg.toFixed(2)} ${tx.toFixed(2)} ${ty.toFixed(2)})`);
        if (keep(tt)) { late.push(tt); return true; }
        return false;
      });
    });

    // 강조: 바깥 고리 + 끝에 붙은 깃발을 한 면으로
    const [f0, f1] = radii[0];
    let dPath = aF > A0 ? band(cx, cy, f0, f1, A0, aF) : '';
    if (fw > 0) dPath += rrect(fx, fy, fw, ph, Math.min(ph * 0.18, 24));
    const face = ctx.focusFill(ctx.svg, { d: dPath }, { dir: 'x' });
    focusBits.push(face);
    const sub = d.sub !== undefined ? d.sub : `목표 ${ctx.fmt(full, { unit: d.unit === undefined ? '%' : d.unit, digits: 0 })} 가운데`;
    const nb = { x: attach ? ex + tf * 0.55 : fx, y: fy, w: Math.max(0, fx + fw - (attach ? ex + tf * 0.55 : fx)), h: ph };
    let res = ctx.numberIn(ctx.svg, { box: nb, value: f.value, digits, unit: d.unit === undefined ? '%' : d.unit, label: f.label, sub, on: face, align: 'bl', out: 'none', max: ph * 0.62 });
    if (res.g) focusBits.push(res.g);
    if (!res.g || res.dropped.includes('label')) {
      // 깃발에 이름이 못 들어가면 바깥 고리 시작점 왼쪽에
      const t2 = ctx.text(ctx.svg, res.g ? f.label : `${f.label} ${pct(f.value)}`, { x: cx - fs * 0.5, y: cy - rmF, size: fs, cls: 'viz-label is-focus', anchor: 'end', maxW: Math.max(0, cx - fs * 0.5 - 2), keep: false });
      if (cx < fs * 3) t2.remove(); else late.push(t2);
    }

    ctx.enter(marks, { kind: 'fade', delay: 100, duration: 400 });
    const t1 = ctx.enter(ink, { kind: 'fade', delay: 250, stagger: 90, duration: 500 });
    const t2 = ctx.enter(focusBits.slice(0, 1), { kind: 'fade', dx: -12, delay: 200, duration: 600 });
    ctx.enter(focusBits.slice(1), { kind: 'fade', delay: t2, duration: 450 });
    ctx.enter(late, { kind: 'fade', delay: Math.max(t1, t2), duration: 400 });
  }
});
