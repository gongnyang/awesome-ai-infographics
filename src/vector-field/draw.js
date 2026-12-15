/* 평면 유속 벡터장: 격자 자리마다 가는 남색 화살(길이 = 속력, 짙기 = 속력 단계), 뒤에 같은 장을 따라 적분한 유선을 1px 가는 선으로 깔아 회전 구조를 보임.
   속력이 가장 낮은 칸(회전 중심)을 흰 고리 + 강조 테로 짚고, 거기서 내린 가는 줄기와 숫자 받침이 한 몸인 강조 표식 안에 중심 유속.
   유선: 격자 이중선형 보간 + 2차 룽게-쿠타(방향만 따름). 킷 v1.4 */
VIZ.define({
  schema: { rows: { min: 2, max: 32, row: { u: 'list', v: 'list' } } },
  fields: { label: 'text?', xName: 'text?', yName: 'text?', unitName: 'text?' },
  draw(ctx, d) {
    const { W, H, svg } = ctx;
    if (W < 160 || H < 120) return ctx.empty('그릴 자리가 너무 좁음');
    const R = d.rows.length, C = d.rows[0].u.length;
    if (C < 2 || C > 32 || d.rows.some((r) => r.u.length !== C || r.v.length !== C || ![...r.u, ...r.v].every(Number.isFinite))) return ctx.empty('유속 성분 격자가 필요함');
    const ts = ctx.fs(14), ls = ctx.fs(15);
    const unit = d.unitName || 'm/s';

    // 판 나눔: 넓으면 오른쪽 범례 칸, 좁으면 아래 범례 줄. 아래 한 줄은 축 이름
    const wide = W >= 560;
    const lw = wide ? ctx.clamp(W * 0.2, 128, 200) : 0;
    const axisH = ts * 1.9;
    const legH = wide ? 0 : ts * 1.9;
    const P = { x0: 6, y0: 6, x1: W - lw - (wide ? 18 : 6), y1: H - axisH - legH - 4 };
    const dx = (P.x1 - P.x0) / C, dy = (P.y1 - P.y0) / R, stride = Math.min(dx, dy);
    const gx = (i) => P.x0 + (i + 0.5) * dx, gy = (j) => P.y0 + (j + 0.5) * dy;

    const cells = d.rows.flatMap((r, j) => r.u.map((u, i) => ({ u, v: r.v[i], i, j, x: gx(i), y: gy(j), s: Math.hypot(u, r.v[i]) })));
    const max = Math.max(...cells.map((p) => p.s)) || 1;
    const core = cells.reduce((a, b) => (a.s <= b.s ? a : b));

    // 이중선형 보간(격자 번호 공간). 반환 화면 방향 [동, 아래]
    const at = (fi, fj) => {
      const i0 = ctx.clamp(Math.floor(fi), 0, C - 2), j0 = ctx.clamp(Math.floor(fj), 0, R - 2);
      const ti = fi - i0, tj = fj - j0;
      const g = (k) => {
        const a = d.rows[j0][k][i0], b = d.rows[j0][k][i0 + 1], c = d.rows[j0 + 1][k][i0], e = d.rows[j0 + 1][k][i0 + 1];
        return (a * (1 - ti) + b * ti) * (1 - tj) + (c * (1 - ti) + e * ti) * tj;
      };
      return [g('u'), -g('v')];
    };
    const inside = (fi, fj) => fi >= -0.5 && fi <= C - 0.5 && fj >= -0.5 && fj <= R - 0.5;
    const trace = (si, sj, dir) => {
      const out = [];
      let fi = si, fj = sj;
      for (let k = 0; k < 420; k += 1) {
        out.push([fi, fj]);
        const [a, b] = at(fi, fj), m = Math.hypot(a, b);
        if (m < 1e-6) break;
        const h = 0.12 * dir;
        const mi = fi + (a / m) * h / 2, mj = fj + (b / m) * h / 2;
        const [a2, b2] = at(mi, mj), m2 = Math.hypot(a2, b2);
        if (m2 < 1e-6) break;
        fi += (a2 / m2) * h; fj += (b2 / m2) * h;
        if (!inside(fi, fj)) break;
        if (k > 30 && Math.hypot(fi - si, fj - sj) < 0.1) { out.push([si, sj]); break; }
      }
      return out;
    };

    // 강조 표식 자리: 중심 고리 → 아래(막히면 위) 받침
    const ringR = ctx.clamp(stride * 0.46, 9, 22);
    const sw = ctx.clamp(W * 0.014, 7, 12);
    const pw = ctx.clamp((P.x1 - P.x0) * 0.4, 150, 300), ph = ctx.clamp(H * 0.15, 50, 78);
    const pxp = ctx.clamp(core.x - pw / 2, P.x0, P.x1 - pw);
    const downGap = P.y1 - ph - (core.y + ringR), upGap = core.y - ringR - P.y0 - ph;
    const side = downGap >= upGap ? 'bottom' : 'top';
    const plinth = side === 'bottom' ? { x: pxp, y: P.y1 - ph, w: pw, h: ph } : { x: pxp, y: P.y0, w: pw, h: ph };
    const stem = side === 'bottom'
      ? { x: core.x - sw / 2, y: core.y + ringR - 2, w: sw, h: plinth.y - core.y - ringR + 2 }
      : { x: core.x - sw / 2, y: plinth.y + ph, w: sw, h: core.y - ringR + 2 - plinth.y - ph };
    const pad = 6;
    const blocks = [
      { x: plinth.x - pad, y: plinth.y - pad, w: plinth.w + pad * 2, h: plinth.h + pad * 2 },
      { x: stem.x - pad * 1.5, y: stem.y, w: stem.w + pad * 3, h: stem.h },
      { x: core.x - ringR - pad, y: core.y - ringR - pad, w: ringR * 2 + pad * 2, h: ringR * 2 + pad * 2 },
    ];
    const hitP = (x, y, r) => blocks.some((b) => x + r > b.x && x - r < b.x + b.w && y + r > b.y && y - r < b.y + b.h);

    // 유선: 중심에서 오른쪽(없으면 왼쪽)으로 씨앗을 고르게
    const lines = ctx.el('g');
    const span = Math.max(C, R);
    for (let k = 1; k <= 6; k += 1) {
      const off = k * span / 13;
      const si = core.i + off <= C - 0.6 ? core.i + off : core.i - off;
      if (!inside(si, core.j)) continue;
      const fw = trace(si, core.j, 1), bw = trace(si, core.j, -1).reverse();
      const pts = bw.concat(fw.slice(1));
      if (pts.length < 4) continue;
      const dstr = pts.map(([a, b], n) => `${n ? 'L' : 'M'}${(P.x0 + (a + 0.5) * dx).toFixed(1)},${(P.y0 + (b + 0.5) * dy).toFixed(1)}`).join('');
      const pl = ctx.el('path', { class: 'viz-pipe r5', d: dstr }, lines);
      pl.style.strokeWidth = '1px'; pl.style.fill = 'none'; pl.style.opacity = '.55';
    }

    // 화살: 길이 ∝ 속력, 짙기 5단계(빠를수록 짙음). 받침·줄기·고리 자리는 비움
    const arrows = ctx.el('g');
    const lvl = (s) => ctx.clamp(5 - Math.floor((s / max) * 4.999), 1, 5);
    const arrowPath = (len, head) => `M${-len / 2},0H${len / 2}M${len / 2 - head},${-head * 0.62}L${len / 2},0L${len / 2 - head},${head * 0.62}`;
    for (const p of cells) {
      if (p === core) continue;
      const len = 0.84 * stride * p.s / max;
      if (hitP(p.x, p.y, Math.max(len / 2, 3))) continue;
      if (len < 2.5) {
        ctx.el('circle', { class: 'viz-dot-off s4', cx: p.x, cy: p.y, r: 1.6 }, arrows);
        continue;
      }
      const head = Math.min(len * 0.42, stride * 0.17, 8);
      const g = ctx.el('g', { transform: `translate(${p.x.toFixed(1)} ${p.y.toFixed(1)}) rotate(${(Math.atan2(-p.v, p.u) * 180 / Math.PI).toFixed(1)})` }, arrows);
      const a = ctx.el('path', { class: `viz-pipe r${lvl(p.s)}`, d: arrowPath(len, head) }, g);
      a.style.fill = 'none'; a.style.strokeWidth = (1.1 + 0.8 * p.s / max).toFixed(2) + 'px'; a.style.strokeLinecap = 'round'; a.style.strokeLinejoin = 'round';
    }

    // 강조: 중심 고리(흰 면 + 강조 테 + 심) → 줄기 → 받침
    const face = ctx.focusFill(svg, { stem, plinth, side, r: 14, fillet: 10 }, { dir: 'x' });
    const ring = ctx.el('g');
    ctx.el('circle', { class: 'viz-box', cx: core.x, cy: core.y, r: ringR }, ring);
    const rs = ctx.el('circle', { class: 'viz-pipe', cx: core.x, cy: core.y, r: ringR }, ring);
    rs.style.stroke = 'var(--mark-focus)'; rs.style.strokeWidth = '2px'; rs.style.fill = 'none';
    const dot = ctx.el('circle', { cx: core.x, cy: core.y, r: ringR * 0.32 }, ring);
    dot.style.fill = 'var(--mark-focus)';
    ctx.numberIn(svg, { box: face.vizPlinth, value: +core.s.toFixed(2), unit, label: d.label || '회전 중심 유속', on: face, align: 'split', out: 'none', min: ctx.fs(18), max: 72 });

    // 축 이름(아래 줄)
    const ay = P.y1 + axisH * 0.62;
    ctx.text(svg, `↑ ${d.yName || '남북 위치'}`, { x: P.x0 + 2, y: ay, size: ts, cls: 'viz-tick' });
    ctx.text(svg, `${d.xName || '동서 위치'} →`, { x: P.x1 - 2, y: ay, size: ts, cls: 'viz-tick', anchor: 'end' });

    // 범례: 기준 화살(최대 속력 길이) + 짙기 단계
    const legend = ctx.el('g');
    const maxLen = 0.84 * stride;
    const sample = (x, y, s) => {
      const len = 0.84 * stride * s / max, head = Math.min(len * 0.42, stride * 0.17, 8);
      const a = ctx.el('path', { class: `viz-pipe r${lvl(s)}`, d: arrowPath(len, head), transform: `translate(${x + len / 2} ${y})` }, legend);
      a.style.fill = 'none'; a.style.strokeWidth = (1.1 + 0.8 * s / max).toFixed(2) + 'px'; a.style.strokeLinecap = 'round';
      return len;
    };
    const maxTxt = `${ctx.fmt(max, { unit: false, digits: 1 })} ${unit}`;
    if (wide) {
      const lx = W - lw, ly = P.y0 + ts * 1.2;
      ctx.text(legend, '화살 길이 = 속력', { x: lx, y: ly, size: ts, cls: 'viz-label' });
      const steps = [1, 0.6, 0.25];
      steps.forEach((f, k) => {
        const yy = ly + ts * (2.0 + k * 1.7);
        const len = sample(lx, yy, max * f);
        ctx.text(legend, `${ctx.fmt(max * f, { unit: false, digits: 1 })} ${unit}`, { x: lx + Math.max(len, maxLen) + 10, y: yy, size: ts, cls: 'viz-tick' });
      });
      const ny = ly + ts * 7.4;
      ctx.text(legend, '짙을수록 빠름', { x: lx, y: ny, size: ts, cls: 'viz-tick' });
      ctx.text(legend, '가는 선은 흐름의 길', { x: lx, y: ny + ts * 1.6, size: ts, cls: 'viz-tick' });
      const tag = ctx.text(legend, '반시계 방향 ↺', { x: lx, y: ny + ts * 3.4, size: ls, cls: 'viz-label is-focus' });
      tag.style.fontWeight = 600;
    } else {
      const yy = H - legH * 0.5;
      const len = sample(P.x0 + 2, yy, max);
      ctx.text(legend, `${maxTxt} · 길이 = 속력`, { x: P.x0 + len + 12, y: yy + ts * 0.35, size: ts, cls: 'viz-tick', maxW: W - len - 20 });
    }

    ctx.enter(face, { kind: 'grow', duration: 480 });
    ctx.enter(ring, { kind: 'fade', duration: 360 });
    ctx.enter(arrows, { kind: 'fade', duration: 520 });
    ctx.enter(lines, { kind: 'fade', duration: 520 });
    ctx.enter(legend, { kind: 'fade', duration: 400 });
  },
});
