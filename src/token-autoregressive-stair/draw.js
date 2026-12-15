/* 자기회귀 토큰 계단(정밀 표식): 줄마다 앞 줄 토큰 전부 + 새 토큰 1개. 모든 줄이 같은 토큰 자리와 같은 칩 높이를 써서 오른쪽 끝이 한 칸씩 내려가는 계단.
   처음 입력은 옅은 톤 + 1px 테 캡슐, 앞서 붙은 토큰은 흰 칩, 줄마다 새 칩은 짙은 남색 테 흰 칩 + 오른쪽 확률.
   강조 줄(기본 마지막)의 새 칩은 강조 면으로 칠하고 그 아래 이어 붙은 받침 면 안에 고른 확률.
   새 칩 아래 남색 화살이 다음 줄 같은 자리로 내려가 '다음 입력'을 보임. 킷 v1.4 */
VIZ.define({
  schema: { steps: { min: 1, max: 8, row: { token: 'text', prob: 'num' } } },
  fields: { prompt: 'list?', probLabel: 'text?' },
  draw(ctx, d) {
    const { W, H } = ctx;
    const show = (v) => (v === undefined || v === null || typeof v === 'object' ? '' : String(v));
    const prompt = (Array.isArray(d.prompt) ? d.prompt : []).map(show).filter((s) => s.trim() !== '');
    const steps = d.steps.map((s) => ({ token: show(s.token), prob: s.prob }));
    const n = steps.length;
    // 강조 줄: focus(토큰 글|번호) 없으면 마지막
    let fi = n - 1;
    if (d.focus !== undefined && d.focus !== null && d.focus !== '') {
      const f = ctx.focus(steps, undefined, { name: 'token', by: 'prob', fallback: 'none' });
      if (f >= 0) fi = f;
    }
    const probText = (p) => ctx.fmt(p, { unit: '%', digits: 2 });

    // 줄 높이: 모든 줄이 같은 칩 높이. 강조 줄 아래에 받침 면(판 높이 3분의 1 안팎)
    const gap = ctx.clamp(H * 0.05, 10, 26);
    let ph = ctx.clamp(H * 0.38, 84, 230);
    let rh = Math.min(56, (H - ph - gap * Math.max(0, n - 1)) / n);
    if (rh < 26) { rh = 26; ph = Math.max(60, H - rh * n - gap * Math.max(0, n - 1)); }
    const used = rh * n + gap * Math.max(0, n - 1) + ph;
    const cs = ctx.fs(Math.min(rh * 0.42, 20));
    const chipH = rh;
    const padX = cs * 0.6, cg = ctx.clamp(cs * 0.34, 4, 8);
    const rad = Math.min(8, chipH * 0.3);
    let maxChip = W * 0.22;

    // 토큰 자리: 모든 줄이 같은 x를 씀. 칩 글은 칸 상한에서 말줄임
    const seq = prompt.map((t) => ({ t, gen: false })).concat(steps.map((s) => ({ t: s.token, gen: true })));
    const measureChips = () => seq.forEach((s) => {
      s.label = ctx.clip(s.t, Math.max(cs, maxChip - padX * 2), { size: cs, cls: 'viz-in-label' });
      s.w = Math.max(cs * 1.6, ctx.measure(s.label, { size: cs, cls: 'viz-in-label' }) + padX * 2);
    });
    const P = prompt.length;
    const fw0 = ctx.clamp(W * 0.36, 170, 440), offL = ctx.clamp(cs * 1.4, 10, 28);
    const probW = Math.max(...steps.map((s) => ctx.measure(probText(s.prob), { size: cs, cls: 'viz-value' }))) + cs * 0.7;
    // 줄 i 오른쪽 끝: 새 칩 끝(+ 확률 글). 넘치면 앞쪽 입력 토큰을 '…' 칩 하나로 접고, 그래도 넘치면 칩 상한을 줄임
    const ell = { label: '…', w: cs * 1.8, gen: false, ell: true };
    let cut = 0, xs = [];
    const layout = () => {
      const list = cut ? [ell].concat(seq.slice(cut)) : seq.slice();
      let x = 0;
      xs = list.map((c) => { const at = x; x += c.w + cg; return at; });
      const off = cut ? cut - 1 : 0;
      let need = 0;
      steps.forEach((st, i) => {
        const k = P + i - off, x0 = xs[k];
        need = Math.max(need, i === fi ? x0 + Math.max(fw0 - offL, list[k].w) : x0 + list[k].w + probW);
      });
      return { list, off, need };
    };
    measureChips();
    let L = layout();
    while (L.need > W && cut < P) { cut = cut ? cut + 1 : Math.min(2, P); L = layout(); }
    for (let k = 0; k < 12 && L.need > W && maxChip > cs * 2.5; k++) { maxChip *= 0.82; measureChips(); L = layout(); }
    const { list, off } = L;
    

    const marks = [], late = [], links = [];
    let face = null, num = null;
    let y = Math.max(0, (H - used) / 2);
    const rows = [];
    // 강조 칩 + 받침 한 몸 경로(칩 위 모서리는 칩과 같은 둥글기)
    const chipPlinth = (x0, x1, t, v0, b0, b1, v1) => {
      const cr = Math.min(rad, (x1 - x0) / 2), rb = Math.min(14, (b1 - b0) / 2, (v1 - v0) / 2);
      const fl = Math.max(0, Math.min(10, (x0 - b0) * 0.8, (b1 - x1) * 0.8, (v0 - t) * 0.5));
      let d = `M${x0},${t + cr}Q${x0},${t} ${x0 + cr},${t}L${x1 - cr},${t}Q${x1},${t} ${x1},${t + cr}`;
      d += b1 - x1 > 2 ? `L${x1},${v0 - fl}Q${x1},${v0} ${x1 + fl},${v0}L${b1 - rb},${v0}Q${b1},${v0} ${b1},${v0 + rb}` : `L${x1},${v1 - rb}`;
      d += `L${b1},${v1 - rb}Q${b1},${v1} ${b1 - rb},${v1}L${b0 + rb},${v1}Q${b0},${v1} ${b0},${v1 - rb}`;
      d += x0 - b0 > 2 ? `L${b0},${v0 + rb}Q${b0},${v0} ${b0 + rb},${v0}L${x0 - fl},${v0}Q${x0},${v0} ${x0},${v0 - fl}Z` : 'Z';
      return d;
    };
    steps.forEach((s, i) => {
      const focus = i === fi;
      const top = y, cy = y + chipH / 2;
      rows.push({ y: top, cy, bot: top + chipH + (focus ? ph : 0) });
      const last = P + i - off;
      for (let k = 0; k < last; k++) {
        const c = list[k], x = xs[k];
        const prompt = c.ell || !c.gen;
        marks.push(ctx.el('rect', { class: prompt ? 'viz-cap' : 'viz-box', x: x + 0.5, y: top + 0.5, width: c.w - 1, height: chipH - 1, rx: prompt ? chipH / 2 - 0.5 : rad }));
        late.push(ctx.text(ctx.svg, c.label, { x: x + c.w / 2, y: cy, size: cs, cls: c.ell ? 'viz-tick' : 'viz-label', weight: c.gen ? 650 : 500, anchor: 'middle', keep: false }));
      }
      const c = list[last], x = xs[last];
      if (focus) {
        const b0 = Math.max(0, x - offL), b1 = Math.min(W, Math.max(x + c.w, b0 + fw0));
        const v0 = top + chipH, v1 = v0 + ph;
        face = ctx.focusFill(ctx.svg, { d: chipPlinth(x, x + c.w, top, v0, b0, b1, v1) }, { dir: 'y' });
        late.push(ctx.text(ctx.svg, c.label, { x: x + c.w / 2, y: cy, size: cs, cls: 'viz-label ' + ctx.onClass(face, x + c.w / 2, cy), weight: 700, anchor: 'middle', keep: false }));
        const lab = d.probLabel === undefined ? '방금 붙은 토큰의 확률' : d.probLabel || undefined;
        const base = { box: { x: b0, y: v0, w: b1 - b0, h: ph }, value: s.prob, unit: '%', digits: 2, on: face, out: 'none', align: 'bl', kind: 'diagram', shrink: false };
        for (const t of [lab ? { label: lab, labelLines: 2 } : {}, {}, { min: ctx.fs(20) }]) {
          num = ctx.numberIn(ctx.svg, { ...base, ...t });
          if (num.g) break;
        }
        y += chipH + ph + gap;
      } else {
        const r = ctx.el('rect', { class: 'viz-box', x: x + 0.75, y: top + 0.75, width: c.w - 1.5, height: chipH - 1.5, rx: rad });
        r.style.stroke = 'var(--ink-ramp-1)';
        r.style.strokeWidth = '1.5px';
        marks.push(r);
        late.push(ctx.text(ctx.svg, c.label, { x: x + c.w / 2, y: cy, size: cs, cls: 'viz-label is-focus', weight: 700, anchor: 'middle', keep: false }));
        late.push(ctx.text(ctx.svg, probText(s.prob), { x: x + c.w + cs * 0.5, y: cy, size: cs * 0.92, cls: 'viz-value', maxW: Math.max(0, W - x - c.w - cs * 0.5), keep: false }));
        y += chipH + gap;
      }
    });

    // 새 칩 → 다음 줄 같은 자리(다음 입력으로 들어감): 남색 화살
    steps.forEach((s, i) => {
      if (i === n - 1) return;
      const k = P + i - off, c = list[k];
      const x = xs[k] + c.w / 2, y0 = rows[i].bot + 2, y1 = rows[i + 1].y - 2;
      if (y1 - y0 < 6) return;
      const g = ctx.el('g');
      const ah = ctx.arrowHead(g, { x, y: y1, dir: 'down', size: Math.min(ctx.fs(9), (y1 - y0) * 0.6), cls: 'viz-arrow' });
      ctx.el('path', { class: 'viz-pipe r2', d: `M${x} ${y0}V${y1 - ah.vizLen}` }, g);
      links.push(g);
    });

    // 등장: 강조 면 → 숫자 → 계단(위 줄부터)
    const t0 = ctx.enter(face, { kind: 'grow', delay: 100, duration: 520 });
    ctx.enter(num && num.g, { kind: 'fade', delay: t0 - 150, dy: 10, duration: 450 });
    const t1 = ctx.enter(marks, { kind: 'fade', delay: t0, stagger: Math.min(30, 700 / Math.max(1, marks.length)), duration: 360 });
    ctx.enter(links, { kind: 'fade', delay: t1 - 300, stagger: 120, duration: 400 });
    ctx.enter(late, { kind: 'fade', delay: t1 - 200, duration: 380 });
  }
});
