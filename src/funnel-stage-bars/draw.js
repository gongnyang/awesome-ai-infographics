/* 전환 단계 깔때기: 단계마다 세로 단이 칸 높이를 채우고, 단 사이를 흐름 면으로 잇고,
   다음 단 위에 빠진 몫을 점선 칸으로 남김. 가장 많이 빠지는 단계 사이 1곳만 빠진 몫 칸을 강조 면으로 칠하고
   그 안에 이탈률과 빠진 수를 넣음. 단 이름·남은 수는 단 바로 아래 두 줄. 킷 v1.2 */
VIZ.define({
  schema: { stages: { min: 1, max: 8, row: { label: 'text', value: 'num' } } },
  fields: { focus: 'num|text?' },
  draw(ctx, d) {
    const { W, H } = ctx;
    const st = d.stages.map((s) => ({ label: s.label, value: Math.max(0, s.value) }));
    const n = st.length;
    const rad = parseFloat(ctx.css('--mark-radius')) || 0;
    const ls = ctx.fs(16), vs = ctx.fs(18), ds = ctx.fs(16);
    const nameSize = ctx.fs(parseFloat(ctx.css('--num-label-size')) || 24);
    const digitsOf = (v) => (Math.abs(v) >= 10 || Number.isInteger(v) ? 0 : 1);
    const pctText = (r) => {
      const a = Math.abs(r), s = ctx.fmt(a, { format: 'percent', digits: a > 0 && a < 1 ? 1 : 0 });
      return (r < 0 ? '−' : r > 0 ? '+' : '') + s;
    };

    // 단계 사이: 빠진 수와 이탈률
    const gaps = [];
    for (let i = 1; i < n; i += 1) {
      const a = st[i - 1].value, b = st[i].value;
      gaps.push({ lost: a - b, rate: a > 0 ? (b - a) / a * 100 : 0 });
    }
    // 강조할 단계 사이: focus = 1부터 번호(1 = 1단계와 2단계 사이), 'none'이면 없음, 없으면 이탈률이 가장 큰 곳
    let fg = -1;
    if (d.focus !== 'none') {
      const want = typeof d.focus === 'number' ? d.focus : Number.NaN;
      if (Number.isInteger(want) && want >= 1 && want <= gaps.length && gaps[want - 1].lost > 0) fg = want - 1;
      else {
        let best = 0;
        gaps.forEach((g, k) => { if (g.lost > 0 && g.rate < best) { best = g.rate; fg = k; } });
      }
    }

    // 세로: 아래 이름·값 두 줄, 위는 단
    const bandH = ls * 1.25 + vs * 1.3 + ls * 0.55;
    const base = H - bandH;
    const top0 = Math.min(ds * 0.4, 8);
    const barsH = Math.max(10, base - top0);
    const maxV = Math.max(...st.map((s) => s.value), 0) || 1;
    const yOf = (v) => base - Math.min(v, maxV) / maxV * barsH;
    const tops = st.map((s) => yOf(s.value));

    // 가로: 강조 단(빠진 몫 칸이 있는 단)은 숫자가 들어갈 만큼 넓힘
    const gapX = n > 1 ? ctx.clamp(W * 0.034, 10, 44) : 0;
    const free = W - gapX * (n - 1);
    let fw = 0;
    const numPart = fg >= 0 ? { value: gaps[fg].rate, unit: '%', digits: 0 } : null;
    const nameText = fg >= 0 ? `${ctx.fmt(gaps[fg].lost, { digits: digitsOf(gaps[fg].lost) })} 빠짐` : '';
    if (fg >= 0) {
      const gh = tops[fg + 1] - tops[fg];
      const N = ctx.clamp(gh * 0.72, ctx.fs(36), ctx.num(120));
      const numW = ctx.measure(pctText(gaps[fg].rate).replace('%', ''), { size: N, cls: 'viz-num' }) + ctx.measure('%', { size: N * 0.4, cls: 'viz-num-unit' });
      const labW = ctx.measure(nameText, { size: nameSize, cls: 'viz-in-name' });
      const pad = ctx.clamp(Math.min(free / n, gh) * 0.09, 10, 34);
      const stackOk = gh >= nameSize * 1.3 + N * 1.15 + pad * 2;
      const need = stackOk ? Math.max(numW, labW) + pad * 2.4 : numW + labW + pad * 3.4;
      fw = ctx.clamp(need, free / n * 1.5, free * (n > 5 ? 0.36 : 0.44));
    }
    const cw = fg >= 0 && n > 1 ? (free - fw) / (n - 1) : free / n;
    const widths = st.map((_, i) => (fg >= 0 && i === fg + 1 ? fw : cw));
    const xs = [];
    widths.reduce((x, w) => { xs.push(x); return x + w + gapX; }, 0);

    const flows = [], bars = [], ghosts = [], late = [];
    // 흐름 면: 앞 단 오른쪽 위에서 다음 단 왼쪽 위로
    for (let i = 0; i < n - 1; i += 1) {
      const x0 = xs[i] + widths[i], x1 = xs[i + 1];
      flows.push(ctx.el('path', { class: 'viz-mark s5 fn-flow', d: `M${x0},${tops[i]}L${x1},${tops[i + 1]}L${x1},${base}L${x0},${base}Z` }));
    }
    // 단
    st.forEach((s, i) => {
      const h = Math.max(s.value > 0 ? 2 : 0, base - tops[i]);
      bars.push(ctx.el('rect', { class: 'viz-mark s1', x: xs[i], y: base - h, width: widths[i], height: h, rx: Math.min(rad, widths[i] / 4) }));
    });

    // 빠진 몫 칸과 이탈률
    let face = null;
    gaps.forEach((g, k) => {
      const i = k + 1, x = xs[i], w = widths[i], cx = x + w / 2;
      const y0 = tops[k], y1 = tops[i], gh = y1 - y0;
      const txt = pctText(g.rate);
      const tw = ctx.measure(txt, { size: ds, cls: 'viz-label' });
      if (g.lost > 0 && gh > 0.5) {
        if (k === fg) {
          face = ctx.focusFill(ctx.svg, { x, y: y0, w, h: gh, r: Math.min(rad * 2, gh / 2, w / 4) }, { dir: 'y' });
          const res = ctx.numberIn(ctx.svg, { box: { x, y: y0, w, h: gh }, ...numPart, label: nameText, on: face, out: 'none', min: ctx.fs(28) });
          if (res.inside && res.g) { late.push(res.g); return; }
        } else {
          ghosts.push(ctx.el('rect', { class: 'viz-outline is-plan', x: x + 0.75, y: y0 + 0.75, width: Math.max(0, w - 1.5), height: Math.max(0, gh - 1.5), rx: Math.min(rad, gh / 2) }));
        }
      }
      if (gh === 0 && g.lost === 0 && st[k].value === 0) return;
      if (tw > w - 4) return;
      const cls = k === fg ? 'viz-label is-focus' : 'viz-label';
      if (k === fg && face) {
        late.push(ctx.text(ctx.svg, txt, { x: cx, y: y0 + gh / 2, size: ds, cls: 'viz-in-name ' + ctx.onClass(face, cx, y0 + gh / 2), anchor: 'middle' }));
      } else if (gh >= ds * 1.5) {
        late.push(ctx.text(ctx.svg, txt, { x: cx, y: y0 + ds * 0.95, size: ds, cls, anchor: 'middle' }));
      } else if (Math.min(y0, y1) >= ds * 1.5) {
        late.push(ctx.text(ctx.svg, txt, { x: cx, y: Math.min(y0, y1) - ds * 0.8, size: ds, cls, anchor: 'middle' }));
      } else if (base - y1 >= ds * 1.6) {
        late.push(ctx.text(ctx.svg, txt, { x: cx, y: y1 + ds * 0.95, size: ds, cls: 'viz-in-label on-s1', anchor: 'middle' }));
      }
    });

    // 단 이름과 남은 수: 단 바로 아래
    const names = [];
    st.forEach((s, i) => {
      const cx = xs[i] + widths[i] / 2, mw = widths[i] + gapX * 0.7;
      const isF = fg >= 0 && (i === fg || i === fg + 1);
      names.push(ctx.text(ctx.svg, s.label, { x: cx, y: base + ls * 0.55 + ls * 0.62, size: ls, cls: 'viz-label' + (isF ? ' is-focus' : ''), anchor: 'middle', maxW: mw }));
      names.push(ctx.text(ctx.svg, ctx.fmt(s.value, { digits: digitsOf(s.value) }), { x: cx, y: base + ls * 0.55 + ls * 1.25 + vs * 0.62, size: vs, cls: 'viz-value fn-val', anchor: 'middle', maxW: mw }));
    });

    // 잘린 단계 수: 오른쪽 위 빈 곳에만
    const more = ctx.moreText('stages');
    if (more && n > 1) {
      const mw = ctx.measure(more, { size: ls, cls: 'viz-tick' });
      const room = Math.min(tops[n - 1], tops[n - 2]);
      if (room >= ls * 2.6 && mw <= widths[n - 1] + gapX) late.push(ctx.text(ctx.svg, more, { x: W, y: ls * 0.7, size: ls, cls: 'viz-tick', anchor: 'end' }));
    }

    const t1 = ctx.enter(bars, { kind: 'grow', axis: 'y', delay: 150, stagger: Math.min(110, 700 / n), duration: 560 });
    ctx.enter(flows, { kind: 'fade', delay: 300, stagger: Math.min(110, 700 / n), duration: 520 });
    ctx.enter(names, { kind: 'fade', delay: 250, duration: 420 });
    ctx.enter(ghosts, { kind: 'fade', delay: t1 ? t1 - 150 : 0, duration: 400 });
    const t2 = face ? ctx.enter(face, { kind: 'fade', delay: t1 ? t1 : 0, duration: 480 }) : t1;
    ctx.enter(late, { kind: 'fade', delay: t2 ? t2 - 200 : 0, duration: 420 });
  }
});
