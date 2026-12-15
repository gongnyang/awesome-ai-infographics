/* 설문 응답 분포표: 문항 · 척도별 비율 열 · 만족선에 맞춘 갈림 막대(diverging stacked bar, Likert 표의 정석 꼴).
   기준 척도(pivot, 기본 마지막 척도) 이상은 같은 세로 기준선에서 오른쪽으로, 나머지는 왼쪽으로 쌓아
   문항마다 만족 길이를 같은 출발점에서 바로 견줌. 막대 칸 머리는 척도 범례를 겸함(색 = 척도).
   비강조 칸은 가는 캡슐 톤 단계(부정 쪽 중간 톤, 보통 가장 옅음, 긍정 쪽 짙음). 줄마다 덧선 없음.
   강조 칸(focus 문항 × focusCol 척도)은 강조색 줄기 + 칸 끝에 붙은 받침 면 안 숫자(킷 v1.4 stem+plinth),
   강조 줄은 보통 줄의 1.5배 높이까지만. 그 줄의 같은 척도 비율 칸은 받침 숫자와 겹치므로 비움.
   좁은 칸: 글자·줄 높이를 먼저 줄이고, 폭이 모자라면 비율 열을 숨김, 높이가 모자라면 넘치는 문항만 「외 n개」. 킷 v1.4 */
VIZ.define({
  fields: { items: 'list', scale: 'list', headers: 'list?', digits: 'num?', focusCol: 'num?', pivot: 'num?' },
  draw(ctx, d) {
    const { W, H } = ctx;
    const levels = Array.isArray(d.scale) ? d.scale.length : 0;
    const items = Array.isArray(d.items) ? d.items : [];
    if (!items.length || levels < 2 || levels > 7 || items.some((r) => !r || !Array.isArray(r.dist) ||
      r.dist.length !== levels || r.dist.some((v) => !Number.isFinite(v) || v < 0) ||
      Math.abs(r.dist.reduce((a, b) => a + b, 0) - 100) > 0.6)) return ctx.empty('척도별 응답 비율 확인');

    const dg = Number.isFinite(d.digits) && d.digits >= 0 ? Math.min(2, Math.round(d.digits)) : 0;
    const NF = (v) => v.toLocaleString('ko-KR', { minimumFractionDigits: dg, maximumFractionDigits: dg });
    const scale = d.scale.map((s) => String(s ?? ''));
    // 기준 척도: 이 번호부터 오른쪽(긍정) 쪽. 3단이면 마지막, 그 이상이면 가운데 다음
    const piv = Number.isInteger(d.pivot) && d.pivot >= 1 && d.pivot < levels ? d.pivot : levels <= 3 ? levels - 1 : Math.ceil(levels / 2);
    const fc = Number.isInteger(d.focusCol) && d.focusCol >= 0 && d.focusCol < levels ? d.focusCol : levels - 1;
    let fi = d.focus === 'none' ? -1 : items.findIndex((r) => String(r.q) === String(d.focus));
    if (d.focus !== 'none' && fi < 0) fi = 0;

    // 톤: 긍정 쪽은 짙게(끝이 s1), 부정 쪽은 가장 먼 것이 s3, 기준선 가까울수록 옅게(s5)
    const tone = (j) => {
      if (j >= piv) return 'viz-mark s' + Math.max(1, Math.min(2, levels - j));
      const t = piv > 1 ? Math.round(3 + (j / (piv - 1)) * 1) : 3;
      return 'viz-mark s' + Math.min(4, t);
    };
    const leftOf = (r) => r.dist.slice(0, piv).reduce((a, b) => a + b, 0);
    const rightOf = (r) => r.dist.slice(piv).reduce((a, b) => a + b, 0);

    const hd = Array.isArray(d.headers) ? d.headers.map((s) => String(s ?? '')) : [];
    const headQ = hd[0] || '문항';
    const sc = ctx.scale || 1;
    const floor = Math.max(ctx.embed ? 12 : 14, Math.ceil(11.2 / sc));

    // 보일 줄: 앞쪽 cap개(강조 줄은 꼭), 나머지는 「외 n개」
    const linesOf = (cap) => {
      const c = Math.max(1, Math.min(cap, items.length));
      const idx = [...Array(c).keys()];
      if (fi >= c) idx[c - 1] = fi;
      const ls = idx.map((i) => ({ r: items[i], focus: i === fi }));
      const hid = items.length - c;
      if (hid > 0) ls.push({ more: true, l: `외 ${hid}개 문항` });
      return ls;
    };

    const plan = (f, rCap, showCols) => {
      const lines = linesOf(rCap), n = lines.length;
      const hf = Math.max(floor, Math.round(f * 0.86)), pad = f * 1.1;
      const nameW = Math.min(W * 0.26, Math.max(ctx.measure(headQ, { size: hf, cls: 'viz-tick' }),
        ...lines.map((ln) => ctx.measure(ln.more ? ln.l : String(ln.r.q), { size: ln.focus ? Math.round(f * 1.12) : f, cls: 'viz-label is-focus' })))) + pad;
      const colW = showCols ? Math.max(...scale.map((s) => ctx.measure(s + ' %', { size: hf, cls: 'viz-tick' })), ctx.measure(NF(100), { size: f, cls: 'viz-value' })) + pad * 0.9 : 0;
      const colsW = colW * levels + (showCols ? f * 0.6 : 0);
      // 막대 칸 머리 범례 폭: 왼쪽 묶음, 오른쪽 묶음이 기준선 양쪽에 들어가야 함
      const sw = Math.round(hf * 1.1);
      const legW = (js) => js.reduce((a, j) => a + sw + hf * 0.35 + ctx.measure(scale[j], { size: hf, cls: 'viz-tick' }) + hf * 0.9, 0);
      const legL = legW([...Array(piv).keys()]), legR = legW([...Array(levels - piv).keys()].map((k) => k + piv));
      const barW = W - nameW - colsW - f * 0.6;
      const Lmax = Math.max(...lines.filter((l) => !l.more).map((l) => leftOf(l.r)));
      const Rmax = Math.max(...lines.filter((l) => !l.more).map((l) => rightOf(l.r)));
      const u = barW / Math.max(1, Lmax + Rmax);
      if (barW < f * 9 || (showCols && barW < W * 0.44) || Lmax * u + f * 0.5 < legL + hf * 0.6 || Rmax * u < legR * 0.6) return { bad: 'w' };
      const headH = hf * 2.1, avail = H - headH;
      const rowMin = f * 1.75;
      if (avail < rowMin * (n - 1) + rowMin * 1.5) return { bad: 'h' };
      const hasF = lines.some((l) => l.focus);
      // 남는 높이는 줄 높이로 나눠 판을 채움. 강조 줄은 보통 줄의 1.5배
      const rh = Math.min(f * 4.2, avail / (n + (hasF ? 0.5 : 0)));
      const fh = hasF ? rh * 1.5 : rh;
      return { f, hf, pad, lines, n, nameW, colW, colsW, barW, Lmax, Rmax, u, headH, rh, fh, sw, showCols };
    };

    const sizes = [];
    for (let s = ctx.fs(24); s >= floor; s -= 1) sizes.push(s);
    let L = null;
    outer: for (const cols of [true, false]) {
      for (let cap = Math.min(10, items.length); cap >= 1; cap -= 1) {
        for (const s of sizes) {
          const p = plan(s, cap, cols);
          if (!p.bad) { L = p; break outer; }
        }
        // 폭 탓이면 줄 수를 줄여도 소용없음
        const p0 = plan(floor, cap, cols);
        if (p0.bad === 'w') break;
      }
    }
    if (!L) return ctx.empty('칸이 너무 작음');

    const { f, hf, pad, lines, nameW, colW, colsW, Lmax, u, headH, rh, fh, sw, showCols } = L;
    const used = headH + lines.reduce((a, ln) => a + (ln.focus ? fh : rh), 0);
    const y0 = Math.max(0, (H - used) / 2);
    let yy = y0 + headH;
    lines.forEach((ln) => { ln.y = yy; ln.h = ln.focus ? fh : rh; yy += ln.h; });
    const yEnd = yy;

    const xName = 0;
    const xCol = (j) => nameW + colW * (j + 1) - pad * 0.45;   // 오른쪽 정렬 끝
    const xBar = nameW + colsW + f * 0.6;
    const base = xBar + Lmax * u;                                // 기준선(긍정 척도 출발점)
    const bh = ctx.clamp(rh * 0.2, 5, 14);                       // 비강조 캡슐 높이
    const gap = Math.max(1.5, bh * 0.28);

    const headG = [], rowsG = [], caps = [];
    const hy = y0 + headH * 0.4;
    headG.push(ctx.text(ctx.svg, headQ, { x: xName, y: hy, size: hf, cls: 'viz-tick', maxW: nameW - pad * 0.5 }));
    if (showCols) scale.forEach((s, j) => headG.push(ctx.text(ctx.svg, s + ' %', { x: xCol(j), y: hy, size: hf, cls: 'viz-tick', anchor: 'end', maxW: colW - pad * 0.4 })));

    // 막대 칸 머리 = 척도 범례: 기준선에서 바깥으로 척도 순서대로
    const legItem = (j, x, toLeft) => {
      const g = ctx.el('g');
      const tw = ctx.measure(scale[j], { size: hf, cls: 'viz-tick' });
      const w = sw + hf * 0.35 + tw;
      const x0 = toLeft ? x - w : x;
      const sh = ctx.clamp(bh, 5, 9);
      const sRect = ctx.el('rect', { class: tone(j), x: x0, y: hy - sh / 2, width: sw, height: sh, rx: sh / 2 });
      g.appendChild(sRect);
      ctx.text(g, scale[j], { x: x0 + sw + hf * 0.35, y: hy, size: hf, cls: 'viz-tick', keep: false });
      ctx.svg.appendChild(g);
      headG.push(g);
      return w + hf * 0.9;
    };
    let lx = base - hf * 0.6;
    for (let j = piv - 1; j >= 0; j -= 1) lx -= legItem(j, lx, true);
    let rx = base + hf * 0.6;
    for (let j = piv; j < levels; j += 1) rx += legItem(j, rx, false);
    // 기준선: 머리 아래에서 마지막 줄 끝까지 1px
    const axis = ctx.el('line', { class: 'viz-hair', x1: base, x2: base, y1: y0 + headH * 0.72, y2: yEnd });

    let face = null, num = null;
    const rad = parseFloat(ctx.css('--mark-radius')) || 0;
    lines.forEach((ln) => {
      const cy = ln.y + ln.h / 2, grp = [];
      if (ln.more) {
        grp.push(ctx.text(ctx.svg, ln.l, { x: xName, y: cy, size: f, cls: 'viz-tick', maxW: nameW - pad * 0.5 }));
        rowsG.push(grp);
        return;
      }
      const r = ln.r;
      grp.push(ctx.text(ctx.svg, String(r.q), { x: xName, y: cy, size: ln.focus ? Math.round(f * 1.12) : f, cls: ln.focus ? 'viz-label is-focus' : 'viz-label', maxW: nameW - pad * 0.5 }));
      // 칸 자리: 오른쪽은 기준선에서 바깥으로, 왼쪽은 기준선에서 안쪽 척도부터 바깥으로
      const seg = [];
      let xr = base;
      for (let j = piv; j < levels; j += 1) { seg[j] = { x: xr, w: r.dist[j] * u, side: 'right' }; xr += r.dist[j] * u; }
      let xl = base;
      for (let j = piv - 1; j >= 0; j -= 1) { xl -= r.dist[j] * u; seg[j] = { x: xl, w: r.dist[j] * u, side: 'left' }; }
      seg.forEach((s, j) => {
        const isF = ln.focus && j === fc;
        if (showCols && !isF) grp.push(ctx.text(ctx.svg, NF(r.dist[j]), { x: xCol(j), y: cy, size: f, cls: ln.focus ? 'viz-value is-focus' : 'viz-value', anchor: 'end', maxW: colW }));
        if (isF) return;
        const w = s.w - gap;
        if (w > 1) caps.push(ctx.el('rect', { class: tone(j), x: s.side === 'right' ? s.x + gap / 2 : s.x + gap / 2, y: cy - bh / 2, width: w, height: bh, rx: Math.min(bh / 2, w / 2) }));
      });
      if (!ln.focus) { rowsG.push(grp); return; }

      // 강조 칸: 같은 자로 잰 줄기 + 칸 바깥쪽 끝에 받침 면(숫자 넣는 곳)
      const s = seg[fc], out = s.side;            // out = 받침이 붙는 쪽
      const v = r.dist[fc], unit = '%';
      const N = Math.max(Math.round(f * 1.25), Math.min(ctx.fs(44), Math.floor(ln.h * 0.5)));
      const pin = Math.round(N * 0.38);
      const pw = ctx.measure(NF(v), { size: N, cls: 'viz-num' }) + ctx.measure(unit, { size: Math.max(N * 0.4, 12), cls: 'viz-num-unit' }) + N * 0.06 + pin * 2;
      const ph = Math.min(ln.h - 6, Math.round(N * 0.72 * 2.15));
      const sh = ctx.clamp(bh * 1.35, 6, 13), stemMin = f * 1.2;
      const py = cy - ph / 2;
      let pl = null, st = null;
      if (s.w >= pw + stemMin) {
        pl = out === 'right' ? { x: s.x + s.w - pw, y: py, w: pw, h: ph } : { x: s.x, y: py, w: pw, h: ph };
        st = out === 'right' ? { x: s.x + gap / 2, y: cy - sh / 2, w: s.w - pw - gap / 2, h: sh } : { x: s.x + pw, y: cy - sh / 2, w: s.w - pw - gap / 2, h: sh };
      }
      if (pl) {
        face = ctx.focusFill(ctx.svg, { stem: st, plinth: pl, side: out, r: Math.min(rad * 2 + 4, pl.h / 4), fillet: Math.min(8, (pl.h - sh) / 3), cap: 'round' }, { dir: 'x' });
        const box = face.vizPlinth || pl;
        for (const op of [{ unit, min: Math.round(f * 1.2) }, { min: Math.round(f * 1.05) }]) {
          num = ctx.numberIn(ctx.svg, { box, value: NF(v), on: face, out: 'none', align: 'center', max: N, ...op });
          if (num.g) break;
        }
        if (!num || !num.g) { face.remove(); face = null; num = null; }
      }
      if (!face) {
        // 칸이 짧음: 칸 자체를 줄 높이 면으로 칠하고 값을 그 안에 오른쪽 맞춤
        const bx = { x: s.x + gap / 2, y: cy - Math.min(ln.h * 0.36, f * 1.1), w: Math.max(s.w - gap, f), h: Math.min(ln.h * 0.72, f * 2.2) };
        face = ctx.focusFill(ctx.svg, { ...bx, r: Math.min(rad * 2 + 2, bx.h / 4) }, { dir: 'x' });
        const g2 = ctx.el('g'), tx = bx.x + bx.w - 6;
        ctx.text(g2, NF(v) + unit, { x: tx, y: cy, size: f, cls: 'viz-in-value ' + ctx.onClass(face, tx, cy), anchor: 'end', maxW: Math.max(bx.w - 8, f * 2), keep: false });
        ctx.svg.appendChild(g2);
        num = { g: g2 };
      }
      rowsG.push(grp);
    });

    ctx.enter(axis, { kind: 'fade', delay: 0, duration: 400 });
    ctx.enter(headG, { kind: 'fade', delay: 60, duration: 400 });
    ctx.enter(caps, { kind: 'grow', delay: 220, stagger: 25, duration: 520 });
    const t0 = face ? ctx.enter(face, { kind: 'grow', delay: 260, duration: 620 }) : 0;
    ctx.enter(num && num.g, { kind: 'fade', delay: t0 * 0.85, duration: 450 });
    rowsG.forEach((g, k) => ctx.enter(g, { kind: 'fade', delay: 140 + k * 45, duration: 360, dy: 4 }));
  }
});
