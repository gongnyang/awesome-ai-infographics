/* 올해·작년 겹침 선: 같은 달끼리 두 선을 겹치고, 올해 선이 작년 선 위로 올라선 구간을 강조 면으로.
   그 면 안 오른쪽(올해 마지막 점 아래)에 마지막 값과 작년 같은 달 대비. 범례 대신 끝 이름표. 킷 v1.1 */
VIZ.define({
  schema: { rows: { min: 2, max: 60, row: { label: 'text', value: 'num?', prev: 'num?' } } },
  fields: { thisLabel: 'text?', prevLabel: 'text?' },
  draw(ctx, d) {
    const { W, H } = ctx;
    const rows = d.rows, n = rows.length, fs = ctx.fs(16);
    const has = (v) => typeof v === 'number' && isFinite(v);
    const T = rows.map((r) => (has(r.value) ? r.value : null));
    const Pv = rows.map((r) => (has(r.prev) ? r.prev : null));
    const all = T.concat(Pv).filter(has);
    if (!all.length) return ctx.empty('값이 없음');
    const tl = d.thisLabel || '올해', pl = d.prevLabel || '작년';
    const [lo, hi] = ctx.extent(all), sp = hi - lo;
    const top = fs * 1.4, bot = H - fs * 2.6;
    const x = ctx.point(n, [fs * 0.8, W - fs * 0.8]);
    const y = ctx.linear([lo - sp * 0.08, hi + sp * 0.03], [bot, top]);
    const V = (v) => ctx.fmt(v, { unit: false, digits: 0 });
    const runs = (A) => {
      const out = []; let cur = [];
      A.forEach((v, i) => { if (v === null) { if (cur.length) out.push(cur); cur = []; } else cur.push([x(i), y(v)]); });
      if (cur.length) out.push(cur);
      return out;
    };
    const pts = (r) => r.map((q) => q.join(',')).join(' ');
    const lastOf = (A) => { for (let i = A.length - 1; i >= 0; i--) if (A[i] !== null) return i; return -1; };
    const lt = lastOf(T), lp = lastOf(Pv);
    const both = (i) => i >= 0 && i < n && T[i] !== null && Pv[i] !== null;

    // 올해가 작년 위인 구간: 올해 마지막 점에 닿는 구간, 없으면 가장 긴 구간
    const spans = []; let s = -1;
    for (let i = 0; i <= n; i++) {
      const a = i < n && both(i) && T[i] > Pv[i];
      if (a && s < 0) s = i;
      if (!a && s >= 0) { spans.push([s, i - 1]); s = -1; }
    }
    const R = spans.find((q) => q[1] === lt) || spans.reduce((m, q) => (!m || q[1] - q[0] > m[1] - m[0] ? q : m), null);

    let face = null, num = null, box = null;
    if (R) {
      const [a, b] = R;
      const cross = (i, j) => {
        const d0 = T[i] - Pv[i], d1 = T[j] - Pv[j], t = ctx.div(d0, d0 - d1);
        return [x(i) + (x(j) - x(i)) * t, y(T[i] + (T[j] - T[i]) * t)];
      };
      const st = both(a - 1) ? cross(a - 1, a) : null, en = both(b + 1) ? cross(b, b + 1) : null;
      let dd = st ? `M${st[0]},${st[1]}` : `M${x(a)},${y(Pv[a])}`;
      for (let i = a; i <= b; i++) dd += ` L${x(i)},${y(T[i])}`;
      if (en) dd += ` L${en[0]},${en[1]}`;
      for (let i = b; i >= a; i--) dd += ` L${x(i)},${y(Pv[i])}`;
      face = ctx.focusFill(ctx.svg, { d: dd + ' Z' }, { dir: 'y' });
      // 오른쪽 끝(b)에 붙인 사각 가운데 숫자가 가장 크게 들어가는 것
      const ss = ctx.fs(Math.max(14, (parseFloat(ctx.css('--num-label-size')) || 24) * 0.75));
      const a100 = ctx.measure(V(T[b]), { size: 100, cls: 'viz-num' }) / 100 + 0.42;
      let best = -1;
      for (let k = a; k < b; k++) {
        let t = -Infinity, u = Infinity;
        for (let j = k; j <= b; j++) { t = Math.max(t, y(T[j])); u = Math.min(u, y(Pv[j])); }
        const bx = { x: x(k), y: t, w: x(b) - x(k), h: u - t };
        const pad = ctx.clamp(Math.min(bx.w, bx.h) * 0.09, 10, 34);
        const N = Math.min((bx.h - pad * 2.3 - ss * 1.45) / 0.98, (bx.w - pad * 2) / a100);
        if (bx.h > 0 && N > best) { best = N; box = bx; }
      }
      if (box) {
        const tv = T[b], pv = Pv[b];
        const sub = `${tl} ${rows[b].label}, ` + (pv > 0 ? `${pl} 같은 달보다 +${V(Math.round((tv - pv) / pv * 100))}%` : `${pl} 같은 달보다 +${V(tv - pv)}${d.unit || ''}`);
        // 면이 작으면 딸린 글을 빼고 숫자만
        for (const o of [{ sub }, {}]) {
          num = ctx.numberIn(ctx.svg, { box, value: tv, digits: 0, unit: d.unit || '', ...o, on: face, out: 'none', align: 'br' });
          if (num.g) break;
        }
        if (!num.g) num = null;
      }
    }

    // 선: 작년은 물린 선과 작은 점, 올해는 강조 선
    const prevLines = runs(Pv).map((r) => ctx.el('polyline', { class: 'viz-line', points: pts(r) }));
    const prevDots = Pv.map((v, i) => (v === null ? null : ctx.el('circle', { class: 'viz-dot-off s1', cx: x(i), cy: y(v), r: 3.2 }))).filter(Boolean);
    const thisLines = runs(T).map((r) => ctx.el('polyline', { class: 'viz-line is-focus', points: pts(r) }));
    const late = [];
    if (R && both(R[0] - 1)) {
      const d0 = T[R[0] - 1] - Pv[R[0] - 1], d1 = T[R[0]] - Pv[R[0]], t = ctx.div(d0, d0 - d1);
      late.push(ctx.el('circle', { class: 'viz-dot', cx: x(R[0] - 1) + (x(R[0]) - x(R[0] - 1)) * t, cy: y(T[R[0] - 1] + (T[R[0]] - T[R[0] - 1]) * t), r: 4.5 }));
    }
    if (lt >= 0) late.push(ctx.el('circle', { class: 'viz-dot-on', cx: x(lt), cy: y(T[lt]), r: 5.5 }));

    const hit = (p, q) => { const A = p.getBBox(), B = q.getBBox(); return A.x < B.x + B.width && B.x < A.x + A.width && A.y < B.y + B.height && B.y < A.y + A.height; };
    const placed = [];
    if (num) placed.push(num.g);
    else if (lt >= 0) {
      // 강조 면에 숫자가 안 들어가면 올해 마지막 점에 붙임
      const pv = Pv[lt];
      const tail = pv !== null && pv > 0 ? `, ${pl}보다 ${T[lt] >= pv ? '+' : '−'}${V(Math.abs(Math.round((T[lt] - pv) / pv * 100)))}%` : '';
      const t = ctx.text(ctx.svg, `${tl} ${rows[lt].label} ${V(T[lt])}${d.unit || ''}${tail}`, { x: x(lt), y: Math.max(fs * 0.7, y(T[lt]) - fs * 1.2), size: ctx.fs(18), cls: 'viz-label is-focus', anchor: 'end', maxW: W * 0.7 });
      placed.push(t); late.push(t);
    }
    // 작년 끝 이름표: 작년 선 아래(올해가 아래면 위)
    if (lp >= 0) {
      const under = !(T[lp] !== null && T[lp] < Pv[lp]);
      let ty = y(Pv[lp]) + (under ? fs * 1.6 : -fs * 1.4);
      if (ty > bot + fs * 0.6) ty = y(Pv[lp]) - fs * 1.4;
      const t = ctx.text(ctx.svg, `${pl} ${rows[lp].label} ${V(Pv[lp])}${d.unit || ''}`, { x: x(lp), y: ty, size: fs, cls: 'viz-label', anchor: 'end', maxW: W * 0.45 });
      if (placed.some((q) => hit(t, q))) t.remove(); else { placed.push(t); late.push(t); }
    }
    // 달 이름: 올라선 달은 굵게
    const tw = Math.max(...rows.map((r) => ctx.measure(r.label, { size: fs, cls: 'viz-tick' }))) + fs;
    const every = Math.max(1, Math.ceil(tw / Math.max(1, x(1) - x(0))));
    const ticks = [];
    rows.forEach((r, i) => {
      const key = R && i === R[0];
      if (i % every && !key) return;
      const t = ctx.text(ctx.svg, r.label, { x: x(i), y: H - fs * 0.8, size: fs, cls: key ? 'viz-label is-focus' : 'viz-tick', anchor: 'middle' });
      if (placed.some((q) => hit(t, q)) || ticks.some((q) => hit(t, q))) t.remove(); else ticks.push(t);
    });

    const t1 = ctx.enter(prevLines, { kind: 'draw', delay: 100, duration: 800 });
    ctx.enter(prevDots, { kind: 'fade', delay: 100, stagger: 30, duration: 300 });
    const t2 = ctx.enter(thisLines, { kind: 'draw', delay: t1 * 0.6, duration: 900 });
    const t3 = face ? ctx.enter(face, { kind: 'fade', delay: t2, duration: 500 }) : t2;
    ctx.enter(num && num.g, { kind: 'fade', delay: t3, duration: 450 });
    ctx.enter(late.concat(ticks), { kind: 'fade', delay: t2, duration: 400 });
  }
});
