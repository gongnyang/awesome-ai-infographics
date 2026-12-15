/* 호 다이어그램: 순서대로 놓인 작업 한 줄 위에 의존을 반타원 호로 잇고, 가장 멀리 건너뛴 의존 하나를 속이 찬 큰 돔(강조 면)으로
   세워 꼭대기에 값을 넣음. 나머지 호는 건너뛴 거리만큼 높고 값만큼 굵음. 돔 안을 지나는 호는 돔 위 글자색으로 다시 그림. 킷 v1.2 */
VIZ.define({
  schema: { rows: { min: 2, max: 16, row: { label: 'text' } } },
  fields: { links: 'list?' },
  draw(ctx, d) {
    const { W, H } = ctx;
    const fs = ctx.fs(16);
    const n = d.rows.length;
    const idx = new Map();
    d.rows.forEach((r, i) => { if (!idx.has(r.label)) idx.set(r.label, i); });

    // 의존: from·to가 rows 이름에 있고 앞 → 뒤인 것만(거꾸로 적으면 뒤집음)
    const seen = new Set(), links = [];
    (Array.isArray(d.links) ? d.links : []).forEach((l) => {
      if (!l || typeof l !== 'object') return;
      let a = idx.get(String(l.from)), b = idx.get(String(l.to));
      const v = Number(l.value);
      if (a === undefined || b === undefined || a === b || l.value === null || l.value === '' || !Number.isFinite(v)) return;
      if (a > b) [a, b] = [b, a];
      if (seen.has(a + ':' + b)) return;
      seen.add(a + ':' + b);
      links.push({ a, b, v, span: b - a, key: d.rows[a].label + ' → ' + d.rows[b].label });
    });
    if (!links.length) return ctx.empty('의존 연결이 없음');
    links.forEach((l) => { l.rank = l.span * 1e6 + Math.min(Math.abs(l.v), 999999); });
    const fi = ctx.focus(links, d.focus, { by: 'rank', name: 'key' });
    if (fi < 0) return ctx.empty('의존 연결이 없음');
    const F = links[fi];

    // 판: 아래 이름 줄, 그 위 작업 점 줄, 위로 호
    const lh = fs * 1.25;
    const labH = lh * 2 + fs * 0.4;
    const nr = ctx.clamp(fs * 0.42, 5, 12);
    const y0 = H - labH - nr * 1.6;
    const padX = ctx.clamp(W / n / 2, fs * 1.2, W * 0.08);
    const px = ctx.point(n, [padX, W - padX]);
    const step = n > 1 ? (W - padX * 2) / (n - 1) : W;
    const hf = Math.max(fs * 4, y0 - fs * 0.3);
    const others = links.filter((_, i) => i !== fi);
    const maxSpan = Math.max(1, ...others.map((l) => l.span));
    const hCap = hf * 0.42;
    const absMax = Math.max(1e-9, ...others.map((l) => Math.abs(l.v)));
    const xa = px(F.a), xb = px(F.b), rxF = (xb - xa) / 2, cxF = (xa + xb) / 2;
    const arcD = (x1, x2, h) => `M${x1} ${y0}A${(x2 - x1) / 2} ${h} 0 0 1 ${x2} ${y0}`;
    others.forEach((l) => {
      l.h = Math.max(fs * 0.9, hCap * Math.pow(l.span / maxSpan, 0.85));
      l.w = ctx.clamp(1.4 + 4.2 * Math.sqrt(Math.abs(l.v) / absMax), 1.4, 6) * (fs / 16);
      l.x1 = px(l.a); l.x2 = px(l.b);
    });

    // 1) 바깥 호(돔 뒤)
    const arcsOut = others.map((l) => ctx.el('path', { class: 'viz-line', d: arcD(l.x1, l.x2, l.h), 'stroke-width': l.w, opacity: 0.5 + 0.4 * Math.sqrt(Math.abs(l.v) / absMax) }));

    // 2) 강조 돔
    const dome = arcD(xa, xb, hf) + 'Z';
    const face = ctx.focusFill(ctx.svg, { d: dome }, { dir: 'y' });

    // 3) 돔 안을 지나는 부분만 돔 위 글자색으로 다시 그림(돔 모양으로 자름)
    const defs = ctx.el('defs');
    const cid = 'arc-dome-clip';
    const cp = ctx.el('clipPath', { id: cid }, defs);
    ctx.el('path', { d: dome }, cp);
    const gin = ctx.el('g', { 'clip-path': `url(#${cid})` });
    others.forEach((l) => {
      if (l.x2 <= xa || l.x1 >= xb) return;
      const p = ctx.el('path', { d: arcD(l.x1, l.x2, l.h), fill: 'none', 'stroke-width': l.w, opacity: 0.6, 'stroke-linecap': 'round' }, gin);
      p.style.stroke = 'var(--on-focus)';
    });

    // 4) 돔 꼭대기 숫자: 안쪽 호 위, 돔 테두리 안 사각형
    const vs0 = ctx.fs(fs * 0.95), hb = hCap + vs0 * 1.9 + fs * 0.3, ht = hf * 0.9;
    const halfAt = (h) => rxF * Math.sqrt(Math.max(0, 1 - (h / hf) * (h / hf)));
    const bw = halfAt(ht) * 2;
    const box = { x: cxF - bw / 2, y: y0 - ht, w: bw, h: ht - hb };
    const base = { box, value: F.v, digits: 0, unit: d.unit || '', on: face, out: 'none', align: 'bl' };
    let res = ctx.numberIn(ctx.svg, { ...base, label: F.key, sub: F.span > 1 ? `사이 작업 ${F.span - 1}개를 건너뜀` : undefined });
    if (!res.g) res = ctx.numberIn(ctx.svg, { ...base, min: ctx.fs(20) });
    if (!res.g) res = ctx.numberIn(ctx.svg, { ...base, label: undefined, unit: '', min: ctx.fs(20) });   // 단위가 너무 길면 숫자만
    // 숫자 덩어리를 돔 가운데로(상자가 돔 축에 대칭이라 가운데로 옮겨도 상자 안)
    const taken = [];
    if (res.g && res.block) {
      const dx = cxF - (res.block.x + res.block.w / 2);
      res.g.setAttribute('transform', `translate(${dx} 0)`);
      taken.push({ x: res.block.x + dx - 4, y: res.block.y - 4, w: res.block.w + 8, h: res.block.h + 8 });
    }

    // 5) 다른 호 꼭대기 값: 겹치지 않는 것만
    const hit = (r) => taken.some((q) => r.x < q.x + q.w && q.x < r.x + r.w && r.y < q.y + q.h && q.y < r.y + r.h);
    const vals = [];
    const vs = vs0;
    others.slice().sort((p, q) => Math.abs(q.v) - Math.abs(p.v)).forEach((l) => {
      const mx = (l.x1 + l.x2) / 2, my = y0 - l.h - vs * 0.75;
      const t = ctx.fmt(l.v, { digits: 0 });
      const w = ctx.measure(t, { size: vs, cls: 'viz-value' });
      const r = { x: mx - w / 2 - 3, y: my - vs * 0.6, w: w + 6, h: vs * 1.2 };
      if (r.y < 0 || r.x < 0 || r.x + r.w > W || hit(r)) return;
      // 돔 테두리를 걸치면 뺌
      const inside = mx > xa && mx < xb;
      if (inside) {
        const hAt = hf * Math.sqrt(Math.max(0, 1 - ((mx - cxF) / rxF) ** 2));
        if (y0 - hAt > r.y - 2) return;
      } else if (mx > xa - w && mx < xb + w && r.y + r.h > y0 - hf) {
        const near = Math.min(Math.abs(mx - xa), Math.abs(mx - xb));
        if (near < w) return;
      }
      taken.push(r);
      vals.push(ctx.text(ctx.svg, t, { x: mx, y: my, size: vs, cls: inside ? 'viz-in-value ' + ctx.onClass(face, mx, my) : 'viz-value', anchor: 'middle', keep: false }));
    });

    // 6) 작업 점
    const dots = d.rows.map((_, i) => {
      const f = i === F.a || i === F.b;
      return ctx.el('circle', { class: f ? 'viz-mark is-focus' : ctx.step(1), cx: px(i), cy: y0, r: f ? nr * 1.25 : nr });
    });

    // 7) 작업 이름: 강조 두 끝 먼저(넓게), 나머지는 칸 폭 두 줄. 안 들어가거나 겹치면 뺌
    const used = [];
    const names = [];
    const order = [F.a, F.b].concat(d.rows.map((_, i) => i).filter((i) => i !== F.a && i !== F.b));
    order.forEach((i) => {
      const f = i === F.a || i === F.b;
      const s = f ? ctx.fs(fs * 1.05) : fs, cls = f ? 'viz-label is-focus' : 'viz-label';
      const ok = (ls) => ls.length && !ls.some((x) => /…$/.test(x));
      let lines = step - 6 >= s * 2 ? ctx.wrap(d.rows[i].label, step - 6, { size: s, cls }, 2) : [];
      if (f) [step * 1.25, step * 1.5, step * 1.8, fs * 7].forEach((mw) => { if (!ok(lines)) lines = ctx.wrap(d.rows[i].label, Math.max(step - 6, mw), { size: s, cls }, 2); });
      if (!ok(lines)) return;
      const w = Math.max(...lines.map((x) => ctx.measure(x, { size: s, cls })));
      let cxL = px(i);
      cxL = ctx.clamp(cxL, w / 2, W - w / 2);
      const r = { x0: cxL - w / 2 - 4, x1: cxL + w / 2 + 4 };
      if (used.some((q) => r.x0 < q.x1 && q.x0 < r.x1)) return;
      used.push(r);
      names.push(ctx.text(ctx.svg, lines.join(' '), { x: cxL, y: y0 + nr * 1.6 + lh * 0.5 + (lines.length > 1 ? lh * 0.5 : 0), size: s, cls, anchor: 'middle', maxW: w + 1, lines: 2 }));
    });

    // 등장: 돔 → 숫자, 호·점·이름은 함께(그리는 양을 줄여 가볍게)
    const t1 = ctx.enter(face, { kind: 'fade', delay: 60, duration: 420 });
    ctx.enter(res && res.g, { kind: 'fade', delay: t1 - 140, duration: 340, dy: 8 });
    ctx.enter([...arcsOut, gin], { kind: 'fade', delay: 120, duration: 420 });
    ctx.enter([...dots, ...vals, ...names], { kind: 'fade', delay: 200, duration: 360 });
  }
});
