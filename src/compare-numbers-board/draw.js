/* 수치 비교판: 대상(행) × 지표(열). 지표마다 눈금을 따로 두고 짧은 막대로 비교, 지표마다 이긴 막대만 강조 면으로 칠해
   그 끝 안에 값. focusMetric을 주면 그 지표 열의 한 칸만 강조 면, 다른 열의 이긴 값은 굵은 글자로만.
   행 이름은 왼쪽 한 번, 지표 이름·뜻은 열 머리에(좁으면 글자를 줄이고 두 줄로). 킷 v1.2 */
VIZ.define({
  schema: {
    rows: { min: 2, max: 16, row: { label: 'text', metric: 'text', value: 'num' } },
    metrics: { min: 0, max: 4, row: { label: 'text', desc: 'text?', unit: 'text?', better: 'text?' } },
    models: { min: 0, max: 3, row: { label: 'text', sub: 'text?' } }
  },
  fields: { focusMetric: 'text|num?', digits: 'num?' },
  draw(ctx, d) {
    const { W, H } = ctx;
    const fs = ctx.fs(16);
    // 대상·지표 목록(처음 나온 차례), 칸 값
    const who = [], met = [], cell = new Map();
    d.rows.forEach((r) => {
      if (!who.includes(r.label) && who.length < 3) who.push(r.label);
      if (!met.includes(r.metric) && met.length < 4) met.push(r.metric);
      const k = r.label + '\u0001' + r.metric;
      if (!cell.has(k)) cell.set(k, r.value);
    });
    const nW = who.length, nM = met.length;
    if (nW < 1 || nM < 1) { ctx.empty('비교할 칸이 없음'); return; }
    const mInfo = (m) => d.metrics.find((x) => x.label === m) || {};
    const wInfo = (w) => d.models.find((x) => x.label === w) || {};
    const get = (w, m) => cell.get(w + '\u0001' + m);
    const fixed = Number.isFinite(d.digits) ? ctx.clamp(Math.round(d.digits), 0, 4) : null;
    const digits = (v) => (fixed !== null ? fixed : Number.isInteger(v) || Math.abs(v) >= 100 ? 0 : 1);
    // 강조 열: focusMetric(지표 이름|0부터 번호). 주면 그 열의 한 칸만 강조 면
    const fm = typeof d.focusMetric === 'number' ? (Number.isInteger(d.focusMetric) ? d.focusMetric : -1)
      : typeof d.focusMetric === 'string' && d.focusMetric !== '' ? met.indexOf(d.focusMetric) : -1;
    const single = fm >= 0 && fm < nM;

    // 판 나누기
    const ns = ctx.fs(fs * 1.35), ss = ctx.fs(fs), hs = ctx.fs(fs * 1.45), ds = ctx.fs(fs);
    const labW = ctx.clamp(Math.max(...who.map((w) => ctx.measure(w, { size: ns, cls: 'viz-label is-focus' }))) + fs, fs * 3.6, W * 0.2);
    const colGap = ctx.clamp(W * 0.035, 10, 44);
    const colW = (W - labW - colGap * nM) / nM;
    const showDesc = H > fs * 14;
    // 열 머리: 지표 이름은 칸 폭에 맞춰 글자를 줄이고(본문 크기까지) 그래도 넘치면 두 줄, 뜻은 판이 넉넉하면 두 줄
    const hst = { cls: 'viz-label is-focus' }, dst = { size: ds, cls: 'viz-tick' };
    const descOf = (m) => { const info = mInfo(m); return [info.desc, info.better === 'low' ? '낮을수록 좋음' : ''].filter(Boolean).join(', '); };
    const heads = met.map((m) => {
      let size = hs;
      while (size > fs && ctx.measure(m, { ...hst, size }) > colW) size -= 1;
      const lines = ctx.measure(m, { ...hst, size }) > colW ? 2 : 1;
      const desc = descOf(m);
      const dl = showDesc && desc ? ctx.wrap(desc, colW, dst, 2).length : 0;
      return { size, lines, desc, dl };
    });
    const nameH = Math.max(hs * 1.4, ...heads.map((h) => h.size * 1.25 * h.lines + hs * 0.15));
    const headOf = (dlMax) => nameH + (dlMax ? ds * (0.25 + 1.25 * dlMax) : 0) + fs * 0.6;
    // 뜻 두 줄은 막대가 너무 얇아지지 않을 때만(아니면 한 줄 말줄임)
    let descL = Math.max(0, ...heads.map((h) => h.dl));
    if (descL > 1 && Math.min((H - headOf(2)) / nW * 0.74, 130) < fs * 2.4) { descL = 1; heads.forEach((h) => { h.dl = Math.min(h.dl, 1); }); }
    const headH = headOf(descL);
    const rowH = (H - headH) / nW;
    const barH = Math.min(rowH * 0.74, 130);
    const rad = parseFloat(ctx.css('--mark-radius')) || 0;
    const colX = (j) => labW + colGap * (j + 1) + colW * j - colGap * 0.5;
    const rowY = (i) => headH + rowH * i + (rowH - barH) / 2;
    const fw = ctx.focus(who.map((w) => ({ label: w })), undefined, { fallback: 'none' });

    const late = [], faces = [], bars = [], nums = [];
    // 행 이름
    who.forEach((w, i) => {
      const cy = rowY(i) + barH / 2, sub = wInfo(w).sub;
      const on = i === fw ? 'viz-label is-focus' : 'viz-label';
      let size = ns;
      while (size > fs && ctx.measure(w, { size, cls: on }) > labW - fs * 0.6) size -= 1;
      const t = ctx.text(ctx.svg, w, { x: 0, y: sub && barH > ns * 2.4 ? cy - ss * 0.6 : cy, size, cls: on, maxW: labW - fs * 0.6 });
      if (i === fw) t.style.fontWeight = 700;
      late.push(t);
      if (sub && barH > ns * 2.4) late.push(ctx.text(ctx.svg, sub, { x: 0, y: cy + ns * 0.75, size: ss, cls: 'viz-tick', maxW: labW - fs * 0.6 }));
    });

    // 열
    met.forEach((m, j) => {
      const info = mInfo(m), x = colX(j), low = info.better === 'low';
      const vals = who.map((w) => get(w, m));
      const fin = vals.map((v) => (Number.isFinite(v) ? v : NaN));
      const max = Math.max(0, ...fin.filter((v) => !Number.isNaN(v)));
      let win = -1;
      fin.forEach((v, i) => {
        if (Number.isNaN(v) || v <= 0) return;
        if (win < 0 || (low ? v < fin[win] : v > fin[win])) win = i;
      });
      // 머리
      const hd = heads[j];
      late.push(ctx.text(ctx.svg, m, { x, y: hd.lines > 1 ? hd.size * 1.25 : hs * 0.6, size: hd.size, cls: 'viz-label is-focus', maxW: colW, lines: hd.lines, keep: false }));
      if (hd.dl) late.push(ctx.text(ctx.svg, hd.desc, { x, y: nameH + ds * 0.7 + (hd.dl - 1) * ds * 0.625, size: ds, cls: 'viz-tick', maxW: colW, lines: hd.dl, keep: false }));
      late.push(ctx.el('line', { class: 'viz-axis', x1: x, x2: x, y1: rowY(0) - fs * 0.4, y2: rowY(nW - 1) + barH + fs * 0.4 }));
      // 막대
      // 강조 칸: 기본은 지표마다 이긴 칸, focusMetric이면 그 열의 강조 대상 칸(없으면 이긴 칸) 하나
      const hi = !single ? win : j !== fm ? -1 : fw >= 0 && !Number.isNaN(fin[fw]) ? fw : win;
      const rank = fin.map((v, i) => i).filter((i) => i !== hi).sort((p, q) => (low ? fin[p] - fin[q] : fin[q] - fin[p]));
      const gapText = (v) => {
        const gap = v - fin[win];
        const gu = info.unit === '%' ? '%p' : (info.unit || '');
        return `1위보다 ${ctx.fmt(Math.abs(gap), { unit: false, digits: digits(gap) })}${gu} ${gap > 0 ? '높음' : '낮음'}`;
      };
      who.forEach((w, i) => {
        const v = fin[i], y = rowY(i);
        if (Number.isNaN(v)) { late.push(ctx.text(ctx.svg, '–', { x: x + fs * 0.5, y: y + barH / 2, size: fs, cls: 'viz-tick' })); return; }
        const bw = max > 0 ? Math.max(v > 0 ? 2 : 0, Math.max(0, v) / max * colW) : 0;
        const box = { x, y, w: bw, h: barH };
        if (i === hi) {
          const face = ctx.focusFill(ctx.svg, { ...box, r: rad * 2 }, { dir: 'x' });
          faces.push(face);
          // 진 칸을 강조하면 1위와의 차이를 딸린 글로(안 들어가면 뺌)
          const sub = win >= 0 && i !== win ? gapText(v) : undefined;
          let res = null;
          for (const u of [info.unit || '', '']) {
            const ratio = parseFloat(ctx.css('--num-unit-ratio')) || 0.4;  // 단위 글자도 하한 위로
            res = ctx.numberIn(ctx.svg, { box, value: v, unit: u, sub, digits: digits(v), align: 'br', on: face, out: 'none', max: ctx.num(64), min: u ? Math.max(ctx.fs(36), Math.ceil(ctx.fs(14) / ratio)) : undefined });
            if (res.inside) break;
          }
          if (res && res.inside) nums.push(res.g);
          else {
            const s = ctx.fs(fs * 1.2), txt = ctx.fmt(v, { unit: false, digits: digits(v) });
            const tw = ctx.measure(txt, { size: s, cls: 'viz-num' });
            nums.push(tw + fs <= bw
              ? ctx.text(ctx.svg, txt, { x: x + bw - fs * 0.5, y: y + barH / 2, size: s, cls: 'viz-num on-focus', anchor: 'end' })
              : ctx.text(ctx.svg, txt, { x: x + bw + fs * 0.4, y: y + barH / 2, size: s, cls: 'viz-value is-focus', maxW: Math.max(8, colW - bw - fs * 0.4) }));
          }
        } else {
          const r = Math.max(0, rank.indexOf(i)) + 1;
          bars.push(ctx.el('rect', { class: ctx.step(r), x, y, width: bw, height: barH, rx: rad }));
          const ls = ctx.fs(fs * 1.05);
          let li = null;
          // 강조 대상이 진 칸: 이긴 값과의 차이를 같은 막대 안에
          if (i === fw && win >= 0 && i !== win) {
            li = ctx.labelIn(ctx.svg, { box, label: gapText(v), value: v, digits: digits(v), step: r + 1, size: ls, out: 'none' });
            if (!li.inside) { li.g.remove(); li = null; }
          }
          if (!li) li = ctx.labelIn(ctx.svg, { box, value: v, step: r + 1, size: ls, digits: digits(v), out: 'end' });
          // 한 칸 강조일 때 강조 면 밖의 이긴 값: 굵은 글자로만
          if (single && i === win) li.g.querySelectorAll('.viz-in-value, .viz-value').forEach((t) => { t.style.fontWeight = 800; });
          late.push(li.g);
        }
      });
    });

    const t1 = ctx.enter(faces, { kind: 'grow', delay: 150, stagger: 120, duration: 650 });
    ctx.enter(nums, { kind: 'fade', delay: t1, stagger: 80, duration: 420 });
    ctx.enter(bars, { kind: 'grow', delay: 250, stagger: 60, duration: 560 });
    ctx.enter(late, { kind: 'fade', delay: t1 + 100, duration: 420 });
  }
});
