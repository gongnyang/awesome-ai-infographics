/* 잔차 그림: 가로 예측값, 세로 잔차(실제 − 예측), 잔차 0 점선. 예측값 범위를 같은 폭 구간으로 나눠 구간마다 잔차 폭(제곱평균제곱근의 2배)을
   구하고, 구간 가운데를 이어 위아래 대칭 깔때기 띠(옅은 캡슐 톤 + 가는 테)를 깖. 점은 흰 고리. 폭이 가장 넓은 구간(또는 focus)은 띠 테를
   그라디언트로 칠하고, 그림 오른쪽에 그 구간의 ±폭만큼 선 가는 강조 줄기(캘리퍼)와 줄기에 붙은 받침 면을 세워 받침 안에 ±값, 딸린 글에
   가장 좁은 구간의 폭. 가장 좁은 구간은 가는 남색 캘리퍼만. 킷 v1.4 정밀 표식 */
VIZ.define({
  schema: { rows: { min: 3, max: 200, row: { x: 'num', y: 'num' } } },
  fields: { xLabel: 'text?', xTag: 'text?', yLabel: 'text?', yTag: 'text?', zeroText: 'text?', spreadLabel: 'text?', zones: 'num?' },
  draw(ctx, d) {
    const { W, H } = ctx;
    const ts = ctx.fs(14);
    const unit = d.unit === undefined ? '' : String(d.unit);
    const pts = d.rows.filter((r) => Number.isFinite(r.x) && Number.isFinite(r.y));
    if (pts.length < 3) return ctx.empty('예측값·잔차 점이 3개보다 적음');

    // 구간: 예측값 범위를 같은 폭으로 2-6개
    const [xmin, xmax] = ctx.extent(pts.map((p) => p.x));
    const span = xmax - xmin;
    const K = span > 0 ? ctx.clamp(Math.round(Number.isFinite(d.zones) ? d.zones : 4), 2, 6) : 1;
    const zones = Array.from({ length: K }, (_, k) => {
      const a = xmin + span * k / K, b = xmin + span * (k + 1) / K;
      const ins = pts.filter((p) => p.x >= a && (k === K - 1 ? p.x <= b : p.x < b));
      const rms = ins.length ? Math.sqrt(ins.reduce((s, p) => s + p.y * p.y, 0) / ins.length) : NaN;
      return { k, a, b, c: (a + b) / 2, n: ins.length, h: 2 * rms };
    }).filter((z) => z.n > 0 && Number.isFinite(z.h));
    let fi = -1;
    if (Number.isInteger(d.focus) && zones.some((z) => z.k === d.focus)) fi = zones.findIndex((z) => z.k === d.focus);
    if (fi < 0) fi = zones.reduce((b, z, i) => (z.h > zones[b].h ? i : b), 0);
    const Z = zones[fi];
    const narrow = zones.reduce((b, z) => (z.h < b.h ? z : b), zones[0]);
    const env = (x) => {
      if (zones.length === 1 || x <= zones[0].c) return zones[0].h;
      for (let i = 1; i < zones.length; i++) {
        if (x <= zones[i].c) { const t = ctx.div(x - zones[i - 1].c, zones[i].c - zones[i - 1].c); return zones[i - 1].h + (zones[i].h - zones[i - 1].h) * t; }
      }
      return zones[zones.length - 1].h;
    };

    // 축 범위: 위아래 대칭
    const ymaxAbs = Math.max(...pts.map((p) => Math.abs(p.y)), ...zones.map((z) => z.h)) || 1;
    const yStep = ctx.niceStep(ymaxAbs, 6);
    const yHi = Math.ceil(ymaxAbs * 1.04 / yStep) * yStep;
    const xPad = span > 0 ? span * 0.03 : Math.max(1, Math.abs(xmin) * 0.1);
    const xd = [xmin - xPad, xmax + xPad];
    const sv = (v) => (v > 0 ? '+' : v < 0 ? '−' : '') + ctx.fmt(Math.abs(v), { unit: false, digits: 0 });
    const tickW = Math.max(...[yHi, -yHi, 0].map((v) => ctx.measure(sv(v), { size: ts, cls: 'viz-tick' }))) + ts * 0.7;
    const headH = ts * 1.9, footH = ts * 3.3;
    const hasFocus = span > 0 && Z.h > 0;
    // 오른쪽 자리: 강조 캘리퍼 줄기 + 받침 면
    const stW = ctx.clamp(ts * 0.75, 9, 14);
    const PW = hasFocus ? ctx.clamp(W * 0.29, 118, 320) : 0;
    const gapR = hasFocus ? ts * 1.1 : ts * 0.3;
    const A = { x: tickW, y: headH, w: Math.max(60, W - tickW - PW - gapR - stW), h: Math.max(40, H - headH - footH) };
    const X = ctx.linear(xd, [A.x, A.x + A.w]);
    const Y = ctx.linear([-yHi, yHi], [A.y + A.h, A.y]);
    const tx = ctx.ticks(xd[0], xd[1], Math.max(2, Math.floor(A.w / 110)));
    const r = ctx.clamp(Math.min(W, H) * 0.008, 2.6, 4.6);
    const late = [], dots = [];

    // 깔때기 띠: 옅은 캡슐 톤 + 가는 테
    const S = 48, up = [], dn = [];
    for (let s = 0; s <= S; s++) {
      const x = xmin + (span > 0 ? span : 0) * s / S;
      up.push([X(x), Y(env(x))]); dn.push([X(x), Y(-env(x))]);
    }
    const P = (a) => a.map((q) => `${q[0]} ${q[1]}`).join('L');
    const band = span > 0 ? ctx.el('path', { class: 'viz-cap', d: `M${P(up)}L${P(dn.slice().reverse())}Z` }) : null;
    if (band) { band.style.strokeWidth = '0'; band.style.fillOpacity = '0.75'; }
    const edges = ctx.el('g');
    if (span > 0) {
      ctx.el('path', { class: 'viz-pipe r3', d: `M${P(up)}`, fill: 'none' }, edges);
      ctx.el('path', { class: 'viz-pipe r3', d: `M${P(dn)}`, fill: 'none' }, edges);
    }

    // 0선
    const zl = ctx.el('line', { class: 'viz-ref', x1: A.x, y1: Y(0), x2: A.x + A.w, y2: Y(0) });

    // 가장 좁은 구간: 가는 남색 캘리퍼(숫자 없음, 받침 딸린 글이 값)
    const cal = ctx.el('g');
    if (hasFocus && narrow !== Z) {
      const cx = X(narrow.c), y1 = Y(narrow.h), y2 = Y(-narrow.h), tw = ts * 0.45;
      ctx.el('path', { class: 'viz-pipe r1', d: `M${cx} ${y1}V${y2}M${cx - tw} ${y1}H${cx + tw}M${cx - tw} ${y2}H${cx + tw}`, fill: 'none' }, cal).style.strokeWidth = '1.5px';
    }

    // 강조: 넓은 구간의 띠 테는 그라디언트, 오른쪽에 ±폭 캘리퍼 줄기 + 받침 면
    let face = null, num = null, guide = null;
    if (hasFocus) {
      const zs = [];
      for (let s = 0; s <= 24; s++) zs.push(Z.a + (Z.b - Z.a) * s / 24);
      const gs = ctx.focusStroke({ x1: X(Z.a), y1: 0, x2: A.x + A.w + gapR, y2: 0 });
      [1, -1].forEach((sg) => {
        const e = ctx.el('path', { class: 'viz-pipe', d: `M${zs.map((x) => `${X(x)} ${Y(sg * env(x))}`).join('L')}`, fill: 'none' }, edges);
        e.style.stroke = gs; e.style.strokeWidth = '2.5px';
      });
      const sx = A.x + A.w + gapR + stW / 2;
      const yT = Y(Z.h), yB = Y(-Z.h);
      // 띠 끝에서 줄기까지 잇는 점선(위·아래 끝)
      guide = ctx.el('g');
      const ex = X(Math.min(Z.b, xmax));
      [[ex, Y(env(Math.min(Z.b, xmax))), yT], [ex, Y(-env(Math.min(Z.b, xmax))), yB]].forEach(([x0, y0, y1]) => {
        ctx.el('path', { class: 'viz-pipe r3 is-dash', d: `M${x0} ${y0}L${sx - stW / 2 - 2} ${y1}`, fill: 'none' }, guide);
      });
      const ph = ctx.clamp(ts * 7.2, 64, (yB - yT) * 0.62);
      const py = ctx.clamp(Y(0) - ph / 2, yT + stW, yB - stW - ph);
      const pl = { x: sx - stW / 2, y: py, w: W - 2 - (sx - stW / 2), h: ph };
      const rs = stW / 2, rb = Math.min(14, ph / 2);
      const cap = `M${sx - rs} ${yT + rs}A${rs} ${rs} 0 0 1 ${sx + rs} ${yT + rs}V${yB - rs}A${rs} ${rs} 0 0 1 ${sx - rs} ${yB - rs}Z`;
      const box = `M${pl.x + rb} ${pl.y}H${pl.x + pl.w - rb}Q${pl.x + pl.w} ${pl.y} ${pl.x + pl.w} ${pl.y + rb}V${pl.y + pl.h - rb}Q${pl.x + pl.w} ${pl.y + pl.h} ${pl.x + pl.w - rb} ${pl.y + pl.h}H${pl.x + rb}Q${pl.x} ${pl.y + pl.h} ${pl.x} ${pl.y + pl.h - rb}V${pl.y + rb}Q${pl.x} ${pl.y} ${pl.x + rb} ${pl.y}Z`;
      face = ctx.focusFill(ctx.svg, { d: cap + box }, { dir: 'y' });
      [yT + rs, yB - rs].forEach((yy) => ctx.el('circle', { class: 'viz-on-dot', cx: sx, cy: yy, r: stW * 0.22 }, face));
      const fx = (v) => ctx.fmt(v, { unit: false, digits: 0 });
      const label = d.spreadLabel || '잔차 폭';
      const sub = narrow !== Z ? `가장 좁은 구간 ±${fx(narrow.h)}${unit}` : undefined;
      const nb = { x: sx + stW / 2 + 2, y: pl.y + 2, w: pl.x + pl.w - (sx + stW / 2) - 4, h: pl.h - 4 };
      const opt = { box: nb, value: `±${fx(Z.h)}`, unit, on: face, out: 'none', align: 'bl', kind: 'diagram', min: ctx.fs(18), max: ctx.num(64) };
      num = ctx.numberIn(ctx.svg, { ...opt, label, sub });
      if (!num.g) num = ctx.numberIn(ctx.svg, opt);
    }

    // 점: 흰 고리, 넓은 구간 띠 안은 짙은 테
    pts.forEach((p) => {
      const c = ctx.el('circle', { cx: X(p.x), cy: Y(p.y), r });
      const inZ = hasFocus && p.x >= Z.a && p.x <= Z.b;
      c.style.fill = 'var(--box-fill)';
      c.style.stroke = inZ ? 'var(--ink-ramp-1)' : 'var(--ink-ramp-3)';
      c.style.strokeWidth = inZ ? '1.6px' : '1.2px';
      dots.push(c);
    });

    // 0선 이름: 0선 바로 위나 아래, 점·캘리퍼와 안 겹치는 첫 자리
    const zt = d.zeroText === undefined ? '잔차 0' : d.zeroText;
    const zCands = zt ? [zt].concat(/=/.test(zt) ? [zt.split('=').pop().trim()] : []) : [];
    let zPut = false;
    const ncx = hasFocus && narrow !== Z ? X(narrow.c) : -1e9;
    zCands.forEach((zs) => {
      if (zPut) return;
      const zw = ctx.measure(zs, { size: ts, cls: 'viz-ref-text' });
      const hitDot = (x, yc) => dots.some((c) => {
        const cx = +c.getAttribute('cx'), cy = +c.getAttribute('cy');
        return cx > x - r - 2 && cx < x + zw + r + 2 && Math.abs(cy - yc) < ts * 0.6 + r + 1;
      }) || (ncx > x - ts * 0.3 && ncx < x + zw + ts * 0.3);
      let at = null;
      for (let x = A.x + ts * 0.4; x + zw <= A.x + A.w - ts * 0.3 && !at; x += ts * 0.5) {
        for (const dy of [-0.85, 0.85, -1.7, 1.7]) { if (!hitDot(x, Y(0) + ts * dy)) { at = { x, y: Y(0) + ts * dy }; break; } }
      }
      if (at) { late.push(ctx.text(ctx.svg, zs, { x: at.x, y: at.y, size: ts, cls: 'viz-ref-text', keep: false })); zPut = true; }
    });

    // 축: 세로 눈금(위·0·아래), 가로 눈금, 축 이름 + 영어 꼬리표
    const g = ctx.el('g');
    [-yHi, 0, yHi].forEach((v) => ctx.text(g, sv(v), { x: A.x - ts * 0.5, y: Y(v), size: ts, cls: 'viz-tick', anchor: 'end', keep: false }));
    let lastR = -1e9;
    tx.values.forEach((v) => {
      if (v < xd[0] - 1e-9 || v > xd[1] + 1e-9) return;
      const s = ctx.fmt(v, { unit: false, digits: 0 }), w = ctx.measure(s, { size: ts, cls: 'viz-tick' });
      const left = ctx.clamp(X(v) - w / 2, A.x, A.x + A.w - w);
      if (left < lastR + ts) return;
      lastR = left + w;
      ctx.text(g, s, { x: left, y: A.y + A.h + ts * 0.95, size: ts, cls: 'viz-tick', keep: false });
    });
    const tag = (s) => ctx.measure(s, { size: ts, cls: 'viz-tick' });
    const yl = `${d.yLabel || '잔차'}${unit ? ` (${unit})` : ''}`;
    const ylt = ctx.text(g, yl, { x: A.x, y: ts * 0.75, size: ts, cls: 'viz-label', maxW: (W - A.x) * 0.8, keep: false });
    if (d.yTag && W - A.x - ylt.vizW - ts >= tag(d.yTag)) ctx.text(g, d.yTag, { x: A.x + ylt.vizW + ts * 0.5, y: ts * 0.75, size: ts, cls: 'viz-tick', keep: false });
    const xy = A.y + A.h + ts * 2.4;
    const xl = `${d.xLabel || '예측값'}${unit ? ` (${unit})` : ''}`;
    const xtw = d.xTag ? tag(d.xTag) + ts * 0.5 : 0;
    const xtFit = d.xTag && A.w * 0.95 - ctx.measure(xl, { size: ts, cls: 'viz-label' }) >= xtw;
    if (xtFit) ctx.text(g, d.xTag, { x: A.x + A.w, y: xy, size: ts, cls: 'viz-tick', anchor: 'end', keep: false });
    ctx.text(g, xl, { x: A.x + A.w - (xtFit ? xtw : 0), y: xy, size: ts, cls: 'viz-label', anchor: 'end', maxW: A.w * 0.95, keep: false });
    ctx.el('path', { class: 'viz-axis', d: `M${A.x} ${A.y}V${A.y + A.h}H${A.x + A.w}`, fill: 'none' }, g);
    late.push(g, zl, cal);

    // 쌓는 순서: 띠 → 테 → 점 → 강조
    ctx.svg.insertBefore(edges, ctx.svg.firstChild);
    if (band) ctx.svg.insertBefore(band, ctx.svg.firstChild);
    dots.forEach((c) => ctx.svg.appendChild(c));
    if (guide) ctx.svg.appendChild(guide);
    if (face) ctx.svg.appendChild(face);
    if (num && num.g) ctx.svg.appendChild(num.g);

    // 등장: 띠 → 점 → 강조 줄기 → 숫자 → 글자
    ctx.enter([band, edges], { kind: 'fade', duration: 420 });
    const e0 = ctx.enter(dots, { kind: 'fade', stagger: Math.min(10, 600 / Math.max(1, dots.length)), duration: 280, delay: 200 });
    const e1 = ctx.enter([guide, face], { kind: 'fade', delay: Math.max(0, e0 - 150), duration: 480 });
    ctx.enter(num && num.g, { kind: 'fade', dy: 8, delay: Math.max(0, e1 - 200), duration: 420 });
    ctx.enter(late, { kind: 'fade', delay: 60, duration: 400 });
  }
});
