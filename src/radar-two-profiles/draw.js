/* 두 대상 레이더: 강조 대상의 윤곽을 강조 면으로 칠하고, 가장 낮은 꼭짓점을 오른쪽(동쪽) 축에 돌려 세워
   그 꼭짓점 바로 안쪽 면에 값을 넣음. 비교 대상은 옅은 면과 선, 이름과 값은 강조 축 끝에 직접. 킷 v1.2 */
VIZ.define({
  schema: { rows: { min: 3, max: 8, row: { label: 'text', values: 'list' } } },
  fields: { series: 'list?' },
  draw(ctx, d) {
    const { W, H } = ctx;
    const fs = ctx.fs(16), fsF = ctx.fs(fs * 1.15);
    const n = d.rows.length;
    const names = [0, 1].map((k) => {
      const s = Array.isArray(d.series) ? d.series[k] : undefined;
      return typeof s === 'string' || typeof s === 'number' ? String(s) : (k ? '비교 대상' : '강조 대상');
    });
    const ns = Math.min(2, Math.max(1, ...d.rows.map((r) => r.values.length)));
    const val = (r, k) => { const x = Number(r.values[k]); return Number.isFinite(x) && r.values[k] !== null ? Math.max(0, x) : 0; };
    let fi = 0;
    if (ns > 1 && d.focus !== undefined) { const j = names.indexOf(String(d.focus)); if (j >= 0) fi = j; }
    const oi = 1 - fi;
    const A = d.rows.map((r) => val(r, fi)), B = ns > 1 ? d.rows.map((r) => val(r, oi)) : null;
    const all = B ? A.concat(B) : A;
    const dmax = Math.max(...all);
    if (!(dmax > 0)) return ctx.empty('점수가 모두 0');
    const scale = Number.isFinite(d.max) && d.max >= dmax ? d.max : (dmax <= 100 ? 100 : dmax);
    // 강조 대상의 가장 낮은 축을 동쪽(각 0)으로
    const f = A.reduce((b, v, i) => (v < A[b] ? i : b), 0);
    const ang = (i) => ((i - f) * 2 * Math.PI) / n;

    // 크기: 축 이름 자리를 빼고 원을 최대로
    const labW = Math.max(...d.rows.map((r, i) => ctx.measure(r.label, { size: i === f ? fsF : fs, cls: 'viz-label is-focus' })));
    const subT = B ? `${names[oi]} ${ctx.fmt(B[f], { unit: false, digits: 0 })}${d.unit || ''}` : '';
    const eastW = Math.max(labW, B ? ctx.measure(subT, { size: fs, cls: 'viz-label' }) : 0);
    const gapL = fs * 0.7;
    const cy = H / 2;
    let R = Math.min(H / 2 - fs * 1.5, (W - eastW - labW - gapL * 2 - fs) / 2);
    R = Math.max(R, Math.min(W, H) * 0.25);
    const cx = ctx.clamp((W - eastW + labW) / 2, R + labW * 0.3, W - R - eastW - gapL);
    const pt = (i, v) => { const r = (v / scale) * R, a = ang(i); return [cx + Math.cos(a) * r, cy + Math.sin(a) * r]; };
    const PA = A.map((v, i) => pt(i, v)), PB = B ? B.map((v, i) => pt(i, v)) : null;
    const pathOf = (P) => 'M' + P.map((q) => q[0].toFixed(1) + ',' + q[1].toFixed(1)).join('L') + 'Z';

    // 바탕: 바퀴살만(모눈 없음)
    const spokes = d.rows.map((_, i) => { const e = pt(i, scale); return ctx.el('line', { class: 'viz-axis', x1: cx, y1: cy, x2: e[0], y2: e[1], opacity: 0.55 }); });
    // 비교 대상: 옅은 면
    const bFace = PB ? ctx.el('path', { class: 'viz-mark s4', d: pathOf(PB) }) : null;
    // 강조 대상: 강조 면
    const face = ctx.focusFill(ctx.svg, { d: pathOf(PA) }, { dir: 'x' });
    // 비교 대상 윤곽은 면 위에
    const bLine = PB ? ctx.el('path', { class: 'viz-line', d: pathOf(PB) }) : null;
    const bDots = PB ? PB.map((q, i) => ctx.el('circle', { class: 'viz-dot', cx: q[0], cy: q[1], r: i === f ? 5 : 3.5 })) : [];

    // 숫자 상자: 강조 면 안, 가장 낮은 꼭짓점에 붙은 가장 큰 사각
    const segX = (p, q, r, s) => {
      const d1 = (q[0] - p[0]) * (s[1] - r[1]) - (q[1] - p[1]) * (s[0] - r[0]);
      if (Math.abs(d1) < 1e-9) return false;
      const t = ((r[0] - p[0]) * (s[1] - r[1]) - (r[1] - p[1]) * (s[0] - r[0])) / d1;
      const u = ((r[0] - p[0]) * (q[1] - p[1]) - (r[1] - p[1]) * (q[0] - p[0])) / d1;
      return t > 0 && t < 1 && u > 0 && u < 1;
    };
    const inPoly = (x, y) => {
      let c = false;
      for (let i = 0, j = n - 1; i < n; j = i++) {
        const a = PA[i], b = PA[j];
        if ((a[1] > y) !== (b[1] > y) && x < ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]) + a[0]) c = !c;
      }
      return c;
    };
    const fits = (b) => {
      const C = [[b.x, b.y], [b.x + b.w, b.y], [b.x + b.w, b.y + b.h], [b.x, b.y + b.h]];
      if (!C.every((q) => inPoly(q[0], q[1]))) return false;
      for (let i = 0; i < n; i++) {
        const p = PA[i], q = PA[(i + 1) % n];
        if (p[0] > b.x && p[0] < b.x + b.w && p[1] > b.y && p[1] < b.y + b.h) return false;
        for (let k = 0; k < 4; k++) if (segX(p, q, C[k], C[(k + 1) % 4])) return false;
      }
      return true;
    };
    const L = PA[f], near = R * 0.22;
    let box = null, best = 0;
    const xs = PA.map((q) => q[0]), ys = PA.map((q) => q[1]);
    const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
    const st = Math.max(4, R / 14);
    for (let gx = x0; gx <= x1; gx += st) for (let gy = y0; gy <= y1; gy += st) {
      if (!inPoly(gx, gy)) continue;
      [1.1, 1.5, 2.0, 2.6].forEach((asp) => {
        let lo = 0, hi = R;
        for (let it = 0; it < 14; it++) {
          const m = (lo + hi) / 2, b = { x: gx - m * asp, y: gy - m, w: m * asp * 2, h: m * 2 };
          if (fits(b)) lo = m; else hi = m;
        }
        const b = { x: gx - lo * asp, y: gy - lo, w: lo * asp * 2, h: lo * 2 };
        const dx = Math.max(b.x - L[0], 0, L[0] - (b.x + b.w)), dy = Math.max(b.y - L[1], 0, L[1] - (b.y + b.h));
        if (Math.hypot(dx, dy) > near) return;
        const s = Math.min(b.w / 2.6, b.h);
        if (s > best) { best = s; box = b; }
      });
    }
    let num = null;
    if (box) {
      const base = { box, value: A[f], digits: 0, unit: d.unit || '', on: face, out: 'none', align: 'br' };
      for (const t of [{ label: `${names[fi]} ${d.rows[f].label}` }, { label: names[fi] }, {}]) {
        num = ctx.numberIn(ctx.svg, { ...base, ...t });
        if (num.g) break;
      }
    }

    // 강조 대상 이름: 숫자 덩어리에 못 들어갔으면 면 안 가장 높은 축 쪽에 따로
    let aName = null;
    if (num && num.g && !(num.g.textContent || '').includes(names[fi])) {
      const top = A.reduce((b, v, i) => (v > A[b] ? i : b), 0);
      const q = pt(top, A[top] * 0.5), sz = ctx.fs(fs * 1.2);
      const t = ctx.text(ctx.svg, names[fi], { x: q[0], y: q[1], size: sz, cls: 'viz-in-name ' + ctx.onClass(face, q[0], q[1]), anchor: 'middle', keep: false });
      const tb = t.getBBox(), nb = num.block || num.box;
      const hit = nb && tb.x < nb.x + nb.w && nb.x < tb.x + tb.width && tb.y < nb.y + nb.h && nb.y < tb.y + tb.height;
      const ok = [[tb.x, tb.y], [tb.x + tb.width, tb.y], [tb.x, tb.y + tb.height], [tb.x + tb.width, tb.y + tb.height]].every((c) => inPoly(c[0], c[1]));
      if (hit || !ok) t.remove(); else aName = t;
    }

    // 축 이름: 원 밖에 직접. 강조 축은 진하게, 아래 줄에 비교 대상 값
    const labs = [];
    d.rows.forEach((r, i) => {
      const a = ang(i), c = Math.cos(a), s = Math.sin(a), isF = i === f;
      const rr = R + gapL;
      const x = cx + c * rr, y = cy + s * rr + (s > 0.3 ? fs * 0.55 : s < -0.3 ? -fs * 0.55 : 0);
      const anchor = c > 0.3 ? 'start' : c < -0.3 ? 'end' : 'middle';
      const room = anchor === 'start' ? W - x : anchor === 'end' ? x : W;
      if (isF && B) {
        labs.push(ctx.text(ctx.svg, r.label, { x, y: y - fs * 0.7, size: fsF, cls: 'viz-label is-focus', anchor, maxW: room - 2 }));
        labs.push(ctx.text(ctx.svg, subT, { x, y: y + fs * 0.7, size: fs, cls: 'viz-label', anchor, maxW: room - 2 }));
      } else {
        labs.push(ctx.text(ctx.svg, r.label, { x, y, size: isF ? fsF : fs, cls: isF ? 'viz-label is-focus' : 'viz-label', anchor, maxW: room - 2 }));
      }
    });

    const t1 = ctx.enter([...spokes, bFace].filter(Boolean), { kind: 'fade', delay: 80, duration: 420 });
    const t2 = ctx.enter(face, { kind: 'fade', delay: t1 - 150, duration: 600 });
    const t3 = ctx.enter([num && num.g, aName].filter(Boolean), { kind: 'fade', delay: t2 - 100, duration: 420, dy: 8 });
    ctx.enter([bLine, ...bDots, ...labs].filter(Boolean), { kind: 'fade', delay: Math.max(t2, t3) - 300, duration: 420 });
  }
});
