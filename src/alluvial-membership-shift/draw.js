/* 충적도(시점별 소속 이동): 시점마다 범주를 위에서부터 쌓은 가는 캡슐(옅은 톤 + 1px 테, 길이 = 그 시점 그 범주 인원),
   무리(같은 소속 경로를 밟은 개체 묶음)마다 시점 사이를 남색 띠로 이음. 띠 굵기 = 무리 크기. 그 구간에서 소속을 옮긴 띠는 짙게, 머문 띠는 아주 옅게.
   끝까지 한 범주로 옮겨 간 무리 하나만 처음부터 끝까지 한 장의 강조 띠로 따라가고, 띠가 곧게 펴진 구간에 그 무리 크기. 킷 v1.4 */
VIZ.define({
  schema: { rows: { min: 2, max: 16, row: { path: 'list', value: 'num+', label: 'text?' } } },
  fields: { times: 'list?', cats: 'list?', sub: 'text?' },
  draw(ctx, d) {
    const { W, H } = ctx;
    if (W < 200 || H < 140) return ctx.empty('그릴 자리가 너무 좁음');
    const str = (v) => (v === undefined || v === null ? '' : String(v).trim());
    // 시점: times 순서(3-5개 권장, 2-5개). 없으면 경로 길이
    let times = (Array.isArray(d.times) ? d.times.map(str).filter(Boolean) : []).slice(0, 5);
    const maxLen = Math.max(0, ...d.rows.map((r) => (Array.isArray(r.path) ? r.path.length : 0)));
    if (times.length < 2) times = Array.from({ length: Math.min(5, maxLen) }, (_, i) => `${i + 1}`);
    const T = times.length;
    if (T < 2) return ctx.empty('시점이 둘 이상 필요함');
    // 범주: cats 순서, 빠진 이름은 나온 순서. 6개까지
    const cats = [];
    const addC = (v) => { const s = str(v); if (s && !cats.includes(s) && cats.length < 6) cats.push(s); };
    (Array.isArray(d.cats) ? d.cats : []).forEach(addC);
    d.rows.forEach((r) => (Array.isArray(r.path) ? r.path.slice(0, T) : []).forEach(addC));
    const co = d.rows.map((r, i) => {
      const p = Array.isArray(r.path) ? r.path.slice(0, T).map(str) : [];
      return { p, ci: p.map((c) => cats.indexOf(c)), v: r.value, label: str(r.label), i };
    }).filter((c) => c.p.length === T && c.ci.every((k) => k >= 0) && c.v > 0);
    if (co.length < 2) return ctx.empty('시점 수만큼 소속이 적힌 무리가 둘 이상 필요함');
    const total = co.reduce((s, c) => s + c.v, 0);
    co.forEach((c) => {
      const seq = c.p.filter((x, k) => !k || x !== c.p[k - 1]);
      c.name = c.label || seq.join(' → ');
      c.moved = c.p[T - 1] !== c.p[0];
      c.settled = c.moved && c.p[T - 2] === c.p[T - 1];
    });
    // 강조: focus(무리 label|경로 「a → b」|번호|max), 없으면 끝 두 시점이 같은 범주로 옮겨 간 무리 가운데 가장 큰 것
    const pool = co.some((c) => c.settled) ? co.filter((c) => c.settled) : co.some((c) => c.moved) ? co.filter((c) => c.moved) : co;
    let fc = null;
    if (d.focus !== undefined && d.focus !== null && d.focus !== '') {
      const k = ctx.focus(co, undefined, { by: 'v', name: 'name', fallback: 'none' });
      if (k >= 0) fc = co[k];
    }
    if (!fc && d.focus !== 'none') { const k = ctx.focus(pool, 'max', { by: 'v' }); fc = k >= 0 ? pool[k] : null; }

    const fs = ctx.fs(15), hs = ctx.fs(16), ls = ctx.fs(15);
    // 이름 칸: 왼쪽 범주 이름, 오른쪽 범주 이름 + 인원(넓을 때)
    const right = W >= 700;
    const unit = d.unit || '';
    const lw = Math.max(...cats.map((c) => ctx.measure(c, { size: ls, cls: 'viz-label', weight: 700 }))) + ls * 0.4;
    const endCnt = cats.map((_, k) => co.filter((c) => c.ci[T - 1] === k).reduce((s, c) => s + c.v, 0));
    const rw = right ? Math.max(...cats.map((c, k) => (endCnt[k] ? Math.max(ctx.measure(c, { size: ls, cls: 'viz-label', weight: 700 }), ctx.measure(ctx.fmt(endCnt[k], { digits: 0, unit }), { size: ls, cls: 'viz-value', weight: 700 })) + ls * 0.4 : 0))) : 0;
    const lpad = ls * 0.6;
    const L = Math.min(W * 0.22, lw + lpad), R = right ? Math.min(W * 0.18, rw + lpad) : 0;
    const bw = ctx.clamp(W * 0.013, 7, 14);
    const xs = times.map((_, t) => L + bw / 2 + (W - L - R - bw) * t / (T - 1));

    // 세로: 시점 이름 줄, 그 아래 범주를 위부터 쌓음. 범주 사이 틈
    const th = hs * 1.9;
    const gp = ctx.clamp(H * 0.035, 6, 18);
    const avail = H - th - gp * (cats.length - 1);
    const k = avail / total;
    // 각 시점 범주 칸
    const node = times.map((_, t) => {
      let y = th;
      return cats.map((_, c) => {
        const v = co.filter((o) => o.ci[t] === c).reduce((s, o) => s + o.v, 0);
        const nd = { y, h: v * k, v };
        y += v * k + gp;
        return nd;
      });
    });
    // 칸 안 무리 차례: 앞 시점 범주, 뒤 시점 범주, 그다음 경로 전체 사전순
    const lex = (a, b) => { for (let q = 0; q < T; q += 1) if (a.ci[q] !== b.ci[q]) return a.ci[q] - b.ci[q]; return a.i - b.i; };
    co.forEach((o) => { o.y = []; });
    times.forEach((_, t) => cats.forEach((_, c) => {
      const inn = co.filter((o) => o.ci[t] === c);
      const key = (o) => [t > 0 ? o.ci[t - 1] : -1, t < T - 1 ? o.ci[t + 1] : -1];
      inn.sort((a, b) => { const ka = key(a), kb = key(b); return ka[0] - kb[0] || ka[1] - kb[1] || lex(a, b); });
      let y = node[t][c].y;
      inn.forEach((o) => { o.y[t] = y; y += o.v * k; });
    }));

    // 띠 경로
    const ribbon = (o, t) => {
      const x0 = xs[t] + bw / 2, x1 = xs[t + 1] - bw / 2, mx = (x0 + x1) / 2, h = o.v * k;
      const a = o.y[t], b = o.y[t + 1];
      return `M${x0},${a} C${mx},${a} ${mx},${b} ${x1},${b} L${x1},${b + h} C${mx},${b + h} ${mx},${a + h} ${x0},${a + h} Z`;
    };
    const ribs = [], bars = [], late = [];
    co.forEach((o) => {
      if (o === fc) return;
      for (let t = 0; t < T - 1; t += 1) {
        const mv = o.ci[t] !== o.ci[t + 1];
        const p = ctx.el('path', { d: ribbon(o, t) });
        // 옮긴 띠는 남색 옅은 면 + 가는 테, 머문 띠는 테만 거의 보이게(그릇 안 자리만 남김)
        p.style.fill = mv ? 'var(--ink-ramp-2)' : 'var(--ink-ramp-4)';
        p.style.fillOpacity = mv ? '0.3' : '0.1';
        p.style.stroke = mv ? 'var(--ink-ramp-2)' : 'var(--ink-ramp-4)';
        p.style.strokeOpacity = mv ? '0.55' : '0.35';
        p.style.strokeWidth = '0.75px';
        ctx.el('title', null, p).textContent = `${o.name}: ${o.p[t]} → ${o.p[t + 1]} ${ctx.fmt(o.v, { digits: 0, unit })}`;
        ribs.push(p);
      }
    });
    // 시점 막대(얇음)
    times.forEach((_, t) => cats.forEach((_, c) => {
      const nd = node[t][c];
      if (!(nd.h > 0)) return;
      const r = ctx.el('rect', { class: 'viz-cap', x: xs[t] - bw / 2, y: nd.y, width: bw, height: nd.h, rx: Math.min(bw / 2, nd.h / 2) });
      r.style.fill = 'var(--box-fill)';
      r.style.stroke = 'var(--ink-ramp-3)';
      ctx.el('title', null, r).textContent = `${times[t]} ${cats[c]} ${ctx.fmt(nd.v, { digits: 0, unit })}`;
      bars.push(r);
    }));

    // 강조 무리: 처음부터 끝까지 한 장의 면
    let face = null, num = null;
    if (fc) {
      const h = fc.v * k;
      let edgeTop = `M${xs[0] - bw / 2},${fc.y[0]} L${xs[0] + bw / 2},${fc.y[0]}`;
      let bot = '';
      for (let t = 0; t < T - 1; t += 1) {
        const x0 = xs[t] + bw / 2, x1 = xs[t + 1] - bw / 2, mx = (x0 + x1) / 2, a = fc.y[t], b = fc.y[t + 1];
        edgeTop += ` C${mx},${a} ${mx},${b} ${x1},${b} L${x1 + bw},${b}`;
      }
      for (let t = T - 1; t > 0; t -= 1) {
        const x1 = xs[t] - bw / 2, x0 = xs[t - 1] + bw / 2, mx = (x0 + x1) / 2, a = fc.y[t - 1] + h, b = fc.y[t] + h;
        bot += `${t === T - 1 ? ` L${xs[t] + bw / 2},${b}` : ''} L${x1},${b} C${mx},${b} ${mx},${a} ${x0},${a}`;
      }
      bot += ` L${xs[0] - bw / 2},${fc.y[0] + h} Z`;
      face = ctx.focusFill(ctx.svg, { d: edgeTop + bot }, { dir: 'x' });
      ctx.el('title', null, face).textContent = `${fc.name} ${ctx.fmt(fc.v, { digits: 0, unit })}`;
      // 숫자 자리: 띠가 곧게 지나는 직사각형(양 끝 높이 범위의 겹침)이 가장 큰 구간. 뒤 구간 우선
      let best = null;
      for (let t = T - 2; t >= 0; t -= 1) {
        const y0 = Math.max(fc.y[t], fc.y[t + 1]), y1 = Math.min(fc.y[t], fc.y[t + 1]) + h;
        const bx = { x: xs[t] - bw / 2, y: y0, w: xs[t + 1] - xs[t] + bw, h: y1 - y0 };
        if (bx.h > 0 && (!best || bx.h * bx.w > best.h * best.w * 1.15)) best = bx;
      }
      if (best) {
        const sub = d.sub !== undefined ? d.sub : `전체 ${ctx.fmt(total, { digits: 0, unit })} 중 ${ctx.fmt(ctx.div(fc.v * 100, total), { format: 'percent', digits: 0 })}`;
        const base = { box: best, value: fc.v, unit, digits: 0, on: face, out: 'none', align: 'bl' };
        const bare = ctx.numberIn(ctx.svg, { ...base, shrink: false });
        const s0 = bare.g ? bare.size : 0;
        if (bare.g) bare.g.remove();
        for (const t of [{ label: fc.name, sub }, { label: fc.name }, { sub }, {}, { min: ctx.fs(22) }, { min: ctx.fs(18), unit: '' }]) {
          num = ctx.numberIn(ctx.svg, { ...base, ...t, shrink: false });
          if (num.g && (t.label || t.sub) && num.size < s0 * 0.72) { num.g.remove(); num.g = null; continue; }
          if (num.g) break;
        }
        if (!num.g) num = null;
      }
    }

    // 시점 이름(위), 범주 이름(왼쪽 첫 시점, 오른쪽 끝 시점 + 인원)
    times.forEach((s, t) => {
      const anchor = t === 0 ? 'start' : t === T - 1 ? 'end' : 'middle';
      const x = t === 0 ? xs[0] - bw / 2 : t === T - 1 ? xs[t] + bw / 2 : xs[t];
      late.push(ctx.text(ctx.svg, s, { x, y: th * 0.4, size: hs, cls: 'viz-label is-focus', anchor, maxW: (W - L - R) / (T - 1) * (anchor === 'middle' ? 0.86 : 0.46), weight: 650 }));
    });
    cats.forEach((c, i) => {
      const a = node[0][i];
      if (a.h > 0 && L > ls * 2) {
        const on = fc && fc.ci[0] === i;
        late.push(ctx.text(ctx.svg, c, { x: L - lpad, y: a.y + a.h / 2, size: ls, cls: on ? 'viz-label is-focus' : 'viz-label', anchor: 'end', maxW: L - lpad, weight: on ? 700 : 550 }));
      }
      const b = node[T - 1][i];
      if (right && b.h > 0) {
        const on = fc && fc.ci[T - 1] === i, x = W - R + lpad;
        const two = b.h >= ls * 2.6;
        late.push(ctx.text(ctx.svg, c, { x, y: b.y + b.h / 2 - (two ? ls * 0.62 : 0), size: ls, cls: on ? 'viz-label is-focus' : 'viz-label', maxW: R - lpad, weight: on ? 700 : 550 }));
        if (two) late.push(ctx.text(ctx.svg, ctx.fmt(b.v, { digits: 0, unit }), { x, y: b.y + b.h / 2 + ls * 0.62, size: ls, cls: on ? 'viz-label is-focus' : 'viz-value', maxW: R - lpad, weight: on ? 700 : 550 }));
      }
    });

    const t1 = ctx.enter(bars, { kind: 'grow', axis: 'y', delay: 0, stagger: 25, duration: 380 });
    const t2 = ctx.enter(ribs, { kind: 'fade', delay: 150, stagger: 12, duration: 420, dx: -10 });
    const t3 = face ? ctx.enter(face, { kind: 'fade', delay: Math.max(t1, t2) - 300, duration: 650, dx: -16 }) : 0;
    ctx.enter(num && num.g, { kind: 'fade', delay: t3 - 200, duration: 420 });
    ctx.enter(late, { kind: 'fade', delay: 100, duration: 350 });
  }
});
