/* 평행 좌표: 지표마다 세로 축, 항목마다 꺾은 선. 강조 선은 굵게, 축과 만나는 곳마다 강조 면 마디 안에 값.
   나머지 선과 가장 멀리 떨어진 축의 마디를 크게 키워 그 안에 결론 숫자와 나머지 선의 범위. 킷 v1.2 */
VIZ.define({
  schema: { rows: { min: 1, max: 8, row: { label: 'text', values: 'list' } } },
  fields: { axes: 'list?' },
  draw(ctx, d) {
    const { W, H } = ctx;
    const fs = ctx.fs(16), fsS = ctx.fs(14);
    const na = Math.min(8, Math.max(...d.rows.map((r) => (Array.isArray(r.values) ? r.values.length : 0))));
    if (na < 2) return ctx.empty('지표가 2개 이상 필요');
    const axes = Array.from({ length: na }, (_, j) => {
      const a = Array.isArray(d.axes) ? d.axes[j] : undefined;
      const lab = a && typeof a === 'object' ? a.label : a;
      const unit = a && typeof a === 'object' && (typeof a.unit === 'string' || typeof a.unit === 'number') ? String(a.unit) : '';
      return { label: typeof lab === 'string' || typeof lab === 'number' ? String(lab) : `지표 ${j + 1}`, unit };
    });
    const num = (x) => { const v = Number(x); return x === null || x === undefined || x === '' || typeof x === 'boolean' || !Number.isFinite(v) ? null : v; };
    const rows = d.rows.map((r) => ({ label: r.label, v: axes.map((_, j) => num(r.values[j])) }));
    let fi = 0;
    if (d.focus !== undefined && d.focus !== null) {
      const k = rows.findIndex((r) => String(r.label) === String(d.focus));
      if (k >= 0) fi = k; else if (Number.isInteger(d.focus) && d.focus >= 0 && d.focus < rows.length) fi = d.focus;
    }
    const F = rows[fi];
    if (F.v.every((x) => x === null)) return ctx.empty('강조 항목의 값이 없음');
    const others = rows.filter((_, i) => i !== fi);

    // 축마다 따로 눈금(위가 큼)
    const dom = axes.map((_, j) => {
      const e = ctx.extent(rows.map((r) => r.v[j]).filter((x) => x !== null), { zero: true });
      const t = ctx.ticks(e[0], e[1], 4);
      return [t.lo, t.hi];
    });
    // 강조 선이 나머지와 가장 멀리 떨어진 축
    let key = -1, keyZ = -1;
    axes.forEach((_, j) => {
      if (F.v[j] === null) return;
      const ov = others.map((r) => r.v[j]).filter((x) => x !== null);
      const span = dom[j][1] - dom[j][0] || 1;
      const z = ov.length ? Math.min(...ov.map((x) => Math.abs(F.v[j] - x))) / span : Math.abs(F.v[j] - dom[j][0]) / span;
      if (z > keyZ) { keyZ = z; key = j; }
    });

    const fmtV = (v, unit) => ctx.fmt(v, { unit: false, digits: Math.abs(v) < 10 && v % 1 ? 1 : 0 }) + (unit || '');
    const nodeH = Math.round(fs * 1.9);
    const nodeW0 = (j) => Math.min(W * 0.16, ctx.measure(fmtV(F.v[j] === null ? 0 : F.v[j], axes[j].unit), { size: fs, cls: 'viz-in-value' }) + fs * 1.2);

    // 좌우 여백: 왼쪽은 첫 마디 반 폭, 오른쪽은 이름표
    const nameS = { size: fs, cls: 'viz-label' }, nameF = { size: ctx.fs(fs * 1.15), cls: 'viz-label is-focus' };
    const rmMax = W * 0.2;
    const rm = ctx.clamp(Math.max(ctx.measure(F.label, nameF), ...others.map((r) => ctx.measure(r.label, nameS))) + fs * 1.2, fs * 4, rmMax);
    const x0 = Math.max(nodeW0(0) / 2, fs * 3) + 2, x1 = W - rm - nodeW0(na - 1) / 2 - fs * 0.4;
    const X = ctx.point(na, [x0, Math.max(x0 + 10, x1)]);
    const sp = na > 1 ? X(1) - X(0) : W;
    const nodeW = (j) => Math.min(nodeW0(j), sp * 0.8);
    const headH = fs * 1.35 + fsS * 1.5;
    const y0 = headH + nodeH * 0.7, y1 = H - nodeH * 0.6;
    const Y = (j, v) => ctx.linear(dom[j], [y1, y0])(v);

    const g0 = ctx.el('g'), gAxis = [], gLines = [], gHead = [];
    // 축과 머리
    axes.forEach((a, j) => {
      gAxis.push(ctx.el('line', { class: 'viz-axis', x1: X(j), x2: X(j), y1: y0 - nodeH * 0.3, y2: y1 }, g0));
      const f = j === key, mw = Math.min(sp * 0.92, j === 0 ? X(j) * 2 - 2 : Infinity, j === na - 1 ? (W - X(j)) * 2 - 2 : Infinity);
      if (mw < fs * 1.5) return;
      gHead.push(ctx.text(ctx.svg, a.label, { x: X(j), y: fs * 0.7, size: f ? ctx.fs(fs * 1.1) : fs, cls: f ? 'viz-label is-focus' : 'viz-label', anchor: 'middle', maxW: mw }));
      if (a.unit) gHead.push(ctx.text(ctx.svg, `단위 ${a.unit}`, { x: X(j), y: fs * 1.35 + fsS * 0.75, size: fsS, cls: 'viz-tick', anchor: 'middle', maxW: mw }));
    });

    // 나머지 선
    const pathOf = (r) => {
      let s = '', pen = false;
      r.v.forEach((v, j) => {
        if (v === null) { pen = false; return; }
        s += `${pen ? 'L' : 'M'}${X(j).toFixed(1)} ${Y(j, v).toFixed(1)}`; pen = true;
      });
      return s;
    };
    const ends = [];
    others.forEach((r, i) => {
      const p = pathOf(r);
      if (p) gLines.push(ctx.el('path', { class: 'viz-line', d: p, 'stroke-opacity': 0.75 }));
      r.v.forEach((v, j) => { if (v !== null) gLines.push(ctx.el('circle', { class: 'viz-dot', cx: X(j), cy: Y(j, v), r: 3 })); });
      let last = -1; r.v.forEach((v, j) => { if (v !== null) last = j; });
      if (last >= 0) ends.push({ label: r.label, x: X(last), y: Y(last, r.v[last]), h: fs * 1.25, f: false, at: last });
    });

    // 강조 선: 굵은 선 + 마디
    const fp = pathOf(F);
    const fl = fp ? ctx.el('path', { class: 'viz-line is-focus', d: fp }) : null;
    if (fl) fl.style.strokeWidth = Math.max(4, fs * 0.32) + 'px';
    const nodes = [], nodeTx = [];
    let face = null, res = null, kb = null;
    // 큰 마디: 다른 선이 없는 쪽으로 키움
    if (key >= 0) {
      const ky = Y(key, F.v[key]);
      const ys = others.map((r) => r.v[key]).filter((x) => x !== null).map((x) => Y(key, x));
      const above = ys.filter((y) => y < ky - 1), below = ys.filter((y) => y > ky + 1);
      const roomDn = (below.length ? Math.min(...below) - fs * 1.2 : y1 + nodeH * 0.5) - ky;
      const roomUp = ky - (above.length ? Math.max(...above) + fs * 1.2 : y0 - nodeH * 0.5);
      const dn = roomDn >= roomUp;
      const kh = ctx.clamp((dn ? roomDn : roomUp) + nodeH * 0.5, nodeH * 2.2, H * 0.5);
      const kw = ctx.clamp(sp * 0.78, fs * 7, Math.min(W * 0.32, sp * 0.96));
      const by = dn ? ky - nodeH * 0.5 : ky + nodeH * 0.5 - kh;
      kb = { x: X(key) - kw / 2, y: ctx.clamp(by, y0 - nodeH * 0.7, Math.max(y0 - nodeH * 0.7, H - kh)), w: kw, h: kh };
      const rad = parseFloat(ctx.css('--mark-radius')) || 0;
      face = ctx.focusFill(ctx.svg, { ...kb, r: rad * 1.5 }, { dir: 'y' });
      const ov = others.map((r) => r.v[key]).filter((x) => x !== null);
      const sub = ov.length ? `나머지 ${ov.length}곳 ${fmtV(Math.min(...ov), '')}–${fmtV(Math.max(...ov), axes[key].unit)}` : undefined;
      const base = { box: kb, value: F.v[key], digits: Math.abs(F.v[key]) < 10 && F.v[key] % 1 ? 1 : 0, unit: axes[key].unit, on: face, out: 'none', align: dn ? 'tl' : 'bl' };
      res = ctx.numberIn(ctx.svg, { ...base, label: axes[key].label, sub });
      if (!res.g) res = ctx.numberIn(ctx.svg, { ...base, min: ctx.fs(20) });
    }
    // 작은 마디
    F.v.forEach((v, j) => {
      if (v === null || j === key) return;
      const w = nodeW(j), b = { x: X(j) - w / 2, y: Y(j, v) - nodeH / 2, w, h: nodeH, r: nodeH / 2 };
      const nf = ctx.focusFill(ctx.svg, b, { dir: 'x' });
      nodes.push(nf);
      nodeTx.push(ctx.text(ctx.svg, fmtV(v, axes[j].unit), { x: X(j), y: Y(j, v), size: fs, cls: 'viz-in-value ' + ctx.onClass(nf, X(j) - w / 2, Y(j, v)), anchor: 'middle', maxW: w - fs * 0.6, keep: false }));
    });

    // 오른쪽 끝 이름표
    let fl2 = -1; F.v.forEach((v, j) => { if (v !== null) fl2 = j; });
    const lastX = X(na - 1);
    const tail = ends.filter((e) => e.at === na - 1);
    if (fl2 === na - 1) tail.push({ label: F.label, x: lastX, y: Y(na - 1, F.v[na - 1]), h: fs * 1.4, f: true });
    ctx.dodge(tail, { lo: y0 - nodeH * 0.5, hi: H - 2, gap: 2 });
    // 자리가 모자라 겹치는 이름표는 뺌(강조 이름은 남김)
    tail.sort((a, b) => a.y - b.y);
    const kept = [];
    tail.forEach((e) => {
      const prev = kept[kept.length - 1];
      if (prev && e.y - prev.y < (e.h + prev.h) / 2 * 0.95) { if (!e.f) return; if (!prev.f) kept.pop(); }
      kept.push(e);
    });
    tail.length = 0; tail.push(...kept);
    const nx = lastX + Math.max(nodeW(na - 1) / 2, 6) + fs * 0.5;
    const names = tail.map((e) => ctx.text(ctx.svg, e.label, { x: nx, y: e.y, size: e.f ? nameF.size : fs, cls: e.f ? 'viz-label is-focus' : 'viz-label', maxW: W - nx - 2, keep: false }));
    const more = ctx.moreText('rows');
    if (more) names.push(ctx.text(ctx.svg, more, { x: W - 2, y: H - fsS * 0.7, size: fsS, cls: 'viz-tick', anchor: 'end', keep: false }));

    const t0 = ctx.enter([...gAxis, ...gHead], { kind: 'fade', duration: 400 });
    const t1 = ctx.enter(gLines, { kind: 'fade', delay: t0 * 0.5, duration: 500 });
    const t2 = ctx.enter(fl, { kind: 'draw', delay: t1 * 0.5, duration: 700 });
    const t3 = ctx.enter([face, ...nodes], { kind: 'fade', delay: Math.max(0, t2 - 400), stagger: 60, duration: 420 });
    ctx.enter([res && res.g, ...nodeTx, ...names], { kind: 'fade', delay: Math.max(0, t3 - 200), duration: 420 });
  }
});
