/* 재무제표형 표: 계정(2단 들여쓰기) | 예산 | 실적 | 차이 | 차이율. 차이·차이율은 계산, 음수는 괄호, 불리한 차이만 둘째 색.
   일반 계정 줄은 바탕 없이 여백으로, 소계 줄은 굵게 + 위 합산 선 + 위 여백, 합계 줄은 굵게 + 위 합산 선 + 더 큰 위 여백(칠한 띠 없음).
   소계·합계가 없으면 줄마다 가는 줄. 예산·실적 열은 값이 모두 정수면 소수 자리를 붙이지 않음(1,200.0 → 1,200).
   강조는 칸 1개: focus 줄(없으면 합계 → 소계 → 끝 줄)의 차이율 칸을 강조 면으로, 그 안에 큰 숫자. 킷 v1.4
   좁은 칸: 줄을 빼지 않고 글자·줄 높이를 줄임. 12줄을 넘는 줄만 킷이 자르고 표 아래에 「외 n개」 */
VIZ.define({
  schema: { rows: { min: 1, max: 12, row: { account: 'text', budget: 'num?', actual: 'num?', level: 'num?', kind: 'text?', better: 'text?' } } },
  fields: { headers: 'list?', digits: 'num?', unit: 'text?', cols: 'list?', focusCol: 'text?', focusMode: 'text?', negative: 'text?' },
  draw(ctx, d) {
    const ok = (v) => typeof v === 'number' && isFinite(v);
    const KEYS = ['budget', 'actual', 'diff', 'pct'];
    let keys = Array.isArray(d.cols) ? d.cols.filter((k, i, a) => KEYS.includes(k) && a.indexOf(k) === i) : [];
    if (keys.length < 2) keys = KEYS.slice();
    const unit = typeof d.unit === 'string' ? d.unit : '';
    const paren = d.negative !== 'minus';
    const k0 = ok(d.digits) && d.digits >= 0 ? Math.min(3, Math.round(d.digits)) : null;
    const KINDS = ['item', 'subtotal', 'total'];
    const rows = d.rows.map((r) => {
      const budget = ok(r.budget) ? r.budget : null, actual = ok(r.actual) ? r.actual : null;
      const diff = budget !== null && actual !== null ? actual - budget : null;
      const pct = diff !== null && budget !== 0 ? diff / Math.abs(budget) * 100 : null;
      const kind = KINDS.includes(r.kind) ? r.kind : 'item';
      return { label: r.account, level: kind === 'item' && ok(r.level) ? ctx.clamp(Math.round(r.level), 0, 2) : 0, kind, budget, actual, diff, pct, down: r.better === 'down' };
    });
    const digits = k0 !== null ? k0 : (rows.every((r) => [r.budget, r.actual].every((v) => v === null || Number.isInteger(v))) ? 0 : 1);
    const fix = (v, k) => Math.abs(v).toLocaleString('ko-KR', { minimumFractionDigits: k, maximumFractionDigits: k });
    const zero = (s) => !/[1-9]/.test(s);
    // 음수: 괄호(기본) 또는 −. 괄호 음수는 표 그리기에서 닫는 괄호를 끝선 밖으로 냄(hang)
    const money = (v, k) => { if (v === null) return '–'; const s = fix(v, k); if (v >= 0 || zero(s)) return s; return paren ? `(${s})` : '−' + s; };
    const bad = (r, v, k) => v !== null && !zero(fix(v, k)) && (r.down ? v > 0 : v < 0);

    let fi = -1;
    if (typeof d.focus === 'number' && Number.isInteger(d.focus) && d.focus >= 0 && d.focus < rows.length) fi = d.focus;
    else if (d.focus !== undefined && d.focus !== null && d.focus !== '') fi = rows.findIndex((r) => String(r.label) === String(d.focus));
    // 강조 줄 기본값: 마지막 합계 줄, 없으면 마지막 소계 줄, 그것도 없으면 맨 끝 줄(표의 끝줄이 결론)
    if (fi < 0 && d.focus !== 'none') {
      for (const want of ['total', 'subtotal']) { for (let i = rows.length - 1; i >= 0 && fi < 0; i--) if (rows[i].kind === want) fi = i; }
      if (fi < 0) fi = rows.length - 1;
    }
    const grouped = rows.some((r) => r.kind !== 'item');
    const fKey = keys.includes(d.focusCol) ? d.focusCol : keys.includes('pct') ? 'pct' : keys[keys.length - 1];
    const fc = 1 + keys.indexOf(fKey);
    const heads = { budget: '예산', actual: '실적', diff: '차이', pct: '차이율' };
    const hd = Array.isArray(d.headers) ? d.headers : [];
    const cols = [{ head: hd[0] !== undefined && hd[0] !== null ? String(hd[0]) : '계정', text: true }].concat(keys.map((k, j) => {
      const h = hd[j + 1];
      if (h !== undefined && h !== null) return { head: String(h) };
      const u = k === 'pct' ? '%' : unit;
      return { head: heads[k] + (u ? ` (${u})` : ''), parts: u ? [heads[k], `(${u})`] : null };
    }));
    // 예산·실적 열은 그 열 값이 모두 정수면 소수 자리 0(끝의 .0 군더더기를 뺌). 차이 열은 두 열 중 하나라도 소수면 digits
    const colInt = (k) => rows.every((r) => r[k] === null || Number.isInteger(r[k]));
    const dOf = { budget: colInt('budget') ? 0 : digits, actual: colInt('actual') ? 0 : digits, diff: colInt('budget') && colInt('actual') ? 0 : digits, pct: 1 };
    const cellOf = (r, k) => {
      const v = r[k], dk = dOf[k], s = money(v, dk);
      // 차이 없음(0.0)은 0 으로 쓰고 소수점 자리를 맞춤
      if (v !== null && dk > 0 && zero(s)) return { s: '0', tail: s.slice(1), tone: '' };
      return { s, hang: paren && /^\(/.test(s), tone: (k === 'diff' || k === 'pct') && bad(r, v, dk) ? 'bad' : '' };
    };
    const T = {
      cols,
      rows: rows.map((r) => ({ label: r.label, level: r.level, kind: r.kind, cells: [null].concat(keys.map((k) => cellOf(r, k))) })),
      fi, fc, mode: d.focusMode === 'row' ? 'row' : 'cell',
      // 계정 줄 사이는 여백만, 소계·합계 줄 위에 합산 선. 소계·합계가 없으면 줄마다 가는 줄
      rule: (r) => (grouped ? (r.kind !== 'item' ? 'sum' : null) : 'hair'),
      more: ctx.moreText('rows')
    };
    if (fi >= 0) {
      const r = rows[fi], v = r[fKey];
      // 강조 숫자는 큰 글자에서 괄호보다 읽히는 − 를 씀(칸 머리의 단위를 붙임)
      const k = dOf[fKey], s = v === null ? '–' : fix(v, k);
      T.big = { value: v === null ? '–' : (v < 0 && !zero(s) ? '−' : '') + s, unit: v === null ? '' : fKey === 'pct' ? '%' : (unit.length <= 2 ? unit : '') };
    }
    drawTable(ctx, T);
  }
});

/* 표 그리기(세 표 조각 공통 꼴, 킷 v1.4 정밀 표식). T: cols[{head, parts(두 줄일 때 나눌 자리: [이름, (단위)]), text}], rows[{label, level, kind, cells[{s, tone, bar, hang, tail}]}],
   fi(강조 줄), fc(강조 열), mode 'cell'|'row', rule(r,i) 줄 위 가는 줄 'hair'|'sum'|null, big{value unit pre} 강조 숫자, more 「외 n개」.
   칠한 띠·칸 없이 가는 줄(viz-hair)과 여백, 오른쪽 정렬, 글자 굵기로 위계. 강조색은 칸 1개(강조 면)에만.
   줄 강조(mode 'row')는 그 줄을 흰 면 상자(viz-box is-lift)로 띄우고 굵게, 강조 칸만 강조 면 */
function drawTable(ctx, T) {
  const { W, H } = ctx;
  const sc = ctx.scale || 1;
  const floor = Math.max(14, Math.ceil(11.5 / sc));
  const ncol = T.cols.length, N = T.rows.length, fi = T.fi, fc = T.fc;
  const rad = parseFloat(ctx.css('--mark-radius')) || 0;
  const M = (s, size, cls) => ctx.measure(s, { size, cls });
  const bold = (r) => r.kind === 'subtotal' || r.kind === 'total';
  const indent = (r, f) => (r.level > 0 ? Math.min(3, r.level) * f * 1.3 : 0);
  const gapB = (r, i, f) => (i === 0 ? 0 : r.kind === 'total' ? f * 0.6 : r.kind === 'subtotal' ? f * 0.3 : 0);
  const rowMode = fi >= 0 && T.mode === 'row';
  // 머리 글 줄: 한 줄에 안 들어가면 parts(이름 / (단위))로, 없으면 어절로 두 줄까지
  const headLines = (c, mw, st) => {
    if (!c.head) return [];
    if (c.parts && M(c.head, st.size, st.cls) > mw) return c.parts.map((s) => ctx.clip(s, mw, st));
    return ctx.wrap(c.head, mw, st, 2);
  };
  const fMax = Math.max(floor, Math.min(24, Math.round(Math.min(W / (ncol * 4.2), H / ((N + 2) * 1.9)))));

  // 크기 f에서 열 폭·높이가 맞는지
  const plan = (f, tight) => {
    const hf = Math.max(floor, Math.round(f * 0.8)), p = f * 0.65;
    const need = T.cols.map((c, j) => {
      let w = 0;
      T.rows.forEach((r, i) => {
        const big = rowMode && i === fi;
        if (j === 0) w = Math.max(w, M(r.label, big ? Math.round(f * 1.2) : f, bold(r) || big ? 'viz-label is-focus' : 'viz-label') + indent(r, f));
        else if (r.cells[j]) w = Math.max(w, M(r.cells[j].s, f, bold(r) || big ? 'viz-label is-focus' : 'viz-value'));
      });
      // 머리 글은 두 줄로 접히고 넘치면 말줄임이라 폭을 정하는 몫은 f*6까지
      if (j > 0) w = Math.max(w, Math.min(f * 6, ...(T.cols[j].parts || String(T.cols[j].head).split(/\s+/)).map((s) => M(s, hf, 'viz-tick'))));
      // 칸 안 가는 막대가 있는 열은 막대 자리 f*5를 더 둠
      if (j > 0 && T.rows.some((r) => r.cells[j] && r.cells[j].bar > 0)) w += f * 5;
      return w + p * 2;
    });
    if (fi >= 0) need[fc] = Math.max(need[fc], M(T.big.value + (T.big.unit || ''), Math.round(f * 1.6), 'viz-num') + (T.big.pre ? f * 1.4 : 0) + 28);
    const numSum = need.slice(1).reduce((a, b) => a + b, 0);
    const labMin = Math.min(need[0], Math.max(f * 5, W * 0.16));
    const wFit = numSum + labMin <= W;
    // 너비 나누기: 남는 폭은 숫자 열에 조금(열마다 f*4까지), 나머지는 이름 열
    let w0 = Math.max(labMin, Math.min(need[0], W - numSum));
    const ws = need.slice();
    // 안 들어가면 이름 열을 f*3까지 먼저 줄이고, 그래도 넘칠 때만 숫자 열을 같은 비로 줄임(숫자는 칸 폭에서 말줄임)
    if (!wFit) { w0 = Math.max(f * 3, W - numSum); const k = Math.min(1, (W - w0) / numSum); for (let j = 1; j < ncol; j++) ws[j] *= k; }
    let extra = W - w0 - ws.slice(1).reduce((a, b) => a + b, 0);
    if (extra > 0) {
      const each = Math.min(extra * 0.5 / Math.max(1, ncol - 1), f * 4);
      for (let j = 1; j < ncol; j++) ws[j] += each;
      extra -= each * (ncol - 1);
      w0 += extra;
    }
    ws[0] = w0;
    // 머리 줄: 열 폭 안에서 두 줄까지
    const hl = Math.max(1, ...T.cols.map((c, j) => headLines(c, ws[j] - p * (j ? 1.2 : 2), { size: hf, cls: 'viz-tick' }).length));
    const headH = hf * 1.25 * hl + f * 0.85;
    const moreH = T.more ? f * 1.8 : 0;
    const gg = tight ? f * 0.06 : f * 0.14;
    const gaps = T.rows.reduce((a, r, i) => a + gapB(r, i, f), 0) + gg * (N - 1);
    const A = H - headH - moreH - gaps;
    const rhMin = f * (tight ? 1.25 : 1.6);
    return { f, hf, p, ws, wFit, hl, headH, moreH, gg, A, hFit: A >= rhMin * N, rhMin };
  };
  let L = null;
  for (const tight of [false, true]) {
    for (let f = fMax; f >= floor; f--) { const q = plan(f, tight); if (q.wFit && q.hFit) { L = q; break; } }
    if (L) break;
  }
  if (!L) {
    for (let f = fMax; f >= floor; f--) { const q = plan(f, true); if (q.hFit) { L = q; break; } }
    if (!L) L = plan(floor, true);
  }
  const { f, hf, p, ws, headH, moreH, gg, A } = L;
  // 줄 높이: 보통 줄은 f*2.6까지, 강조 줄은 보통 줄의 2.3배까지
  let rh = Math.min(f * 2.6, A / (N + (fi >= 0 ? 1.3 : 0)));
  let fh = rh;
  if (rh < L.rhMin) { rh = A / N; fh = rh; }
  else if (fi >= 0) fh = Math.max(rh, Math.min(rh * 2.3, A - rh * (N - 1)));
  const xs = [0];
  for (let j = 1; j < ncol; j++) xs.push(xs[j - 1] + ws[j - 1]);

  // 열마다 숫자 글자 최대 폭(칸 안 막대 자리 계산용)
  const tw = T.cols.map((c, j) => (j === 0 ? 0 : Math.max(0, ...T.rows.map((r) => (r.cells[j] ? M(r.cells[j].s, f, bold(r) ? 'viz-label is-focus' : 'viz-value') : 0)))));
  const rules = [], bars = [], late = [], head = [];
  let face = null, num = null, lift = null;
  const hline = (y, cls, x0, x1) => {
    const yy = Math.round(y) + 0.5;
    const ln = ctx.el('path', { class: cls, d: `M${(x0 === undefined ? 0 : x0).toFixed(1)},${yy}H${(x1 === undefined ? W : x1).toFixed(1)}` });
    ln.style.strokeWidth = '1px';
    rules.push(ln);
    return ln;
  };
  // 머리 줄: 글 끝 줄을 열마다 같은 높이에, 아래에 머리 선 하나(본문 가는 줄보다 한 단 짙게)
  const hy = (headH - f * 0.55) / 2;
  const lh = hf * 1.25, yLast = hy + (L.hl - 1) / 2 * lh;
  T.cols.forEach((c, j) => {
    const isF = fi >= 0 && T.mode === 'cell' && j === fc;
    const st = { size: hf, cls: isF ? 'viz-label is-focus' : 'viz-tick' };
    const ls = headLines(c, ws[j] - p * (j ? 1.2 : 2), st);
    ls.forEach((s, k) => head.push(ctx.text(ctx.svg, s, { ...st, y: yLast - (ls.length - 1 - k) * lh, x: c.text ? xs[j] + p : xs[j] + ws[j] - p, anchor: c.text ? 'start' : 'end', keep: false })));
  });
  hline(headH - f * 0.12, 'viz-pipe r4');
  let y = headH, prevEnd = headH;
  T.rows.forEach((r, i) => {
    const gb = gapB(r, i, f) + (i ? gg : 0);
    y += gb;
    const isF = i === fi, h = isF ? fh : rh, cy = y + h / 2;
    // 줄 위 가는 줄: 줄 사이 틈 가운데. 띄운 줄 상자 위아래는 긋지 않음
    const kind = i > 0 && T.rule ? T.rule(r, i) : null;
    if (kind && !(rowMode && (i === fi || i - 1 === fi))) hline((prevEnd + y) / 2, kind === 'sum' ? 'viz-pipe r4' : 'viz-hair');
    if (isF) {
      if (rowMode) {
        const ins = Math.max(3, Math.min(8, h * 0.08));
        lift = ctx.el('rect', { class: 'viz-box is-lift', x: 0.5, y: y + 0.5, width: W - 1, height: h - 1, rx: Math.min(rad * 2 + 2, h / 4) });
        face = ctx.focusFill(ctx.svg, { x: xs[fc] + ins, y: y + ins, w: ws[fc] - ins * 2, h: h - ins * 2, r: Math.min(rad * 2, h / 4) }, { dir: 'x' });
      } else face = ctx.focusFill(ctx.svg, { x: xs[fc], y, w: ws[fc], h, r: Math.min(rad * 2, h / 4) }, { dir: 'x' });
    }
    const onRow = isF && rowMode;
    // 이름
    const lx = p + indent(r, f);
    if (onRow) {
      const ls = Math.max(f, Math.min(Math.round(f * 1.2), Math.floor(h * 0.42)));
      late.push(ctx.text(ctx.svg, r.label, { x: lx, y: cy, size: ls, cls: 'viz-label is-focus', maxW: ws[0] - lx - p * 0.5, lines: h >= ls * 2.9 ? 2 : 1, keep: false }));
    } else {
      late.push(ctx.text(ctx.svg, r.label, { x: lx, y: cy, size: f, cls: isF || bold(r) ? 'viz-label is-focus' : 'viz-label', maxW: ws[0] - lx - p * 0.5, keep: false }));
    }
    // 숫자 칸
    for (let j = 1; j < ncol; j++) {
      const c = r.cells[j];
      if (!c) continue;
      const xr = xs[j] + ws[j] - p;
      if (isF && j === fc) {
        const ins = onRow ? Math.max(3, Math.min(8, h * 0.08)) : 0;
        const bw = ws[j], padN = ctx.clamp(Math.min(bw, h) * 0.09, 10, 34);
        // 칸 오른쪽 끝을 다른 숫자의 끝선에 맞추고, 숫자를 줄 가운데로 올림(겉 g를 옮겨 등장 움직임과 안 부딪힘)
        const wrapG = ctx.el('g');
        const bx = xs[j] + ins, bRight = Math.min(xr + padN, xs[j] + ws[j] - ins);
        const box = { x: bx, y: y + ins, w: bRight - bx, h: h - ins * 2 };
        num = ctx.numberIn(wrapG, { box, value: T.big.value, unit: T.big.unit, pre: T.big.pre,
          on: face, out: 'none', align: 'br', max: Math.min(h * 0.7, ctx.num(72)), min: Math.round(f * 1.3) });
        if (num.g && num.box) {
          const dy = Math.min(0, cy - (num.box.y + num.box.h / 2));
          if (dy < -0.5) wrapG.setAttribute('transform', `translate(0 ${dy.toFixed(1)})`);
        } else wrapG.remove();
        if (!num.g) num = { g: ctx.text(ctx.svg, (T.big.pre ? T.big.pre + ' ' : '') + T.big.value + (T.big.unit || ''), { x: xr, y: cy, size: Math.round(f * 1.3), cls: 'viz-in-value ' + ctx.onClass(face, xr, cy), anchor: 'end', maxW: ws[j] - p * 1.2, keep: false }) };
        continue;
      }
      // 칸 안 가는 막대(선택): 숫자 글자 왼쪽 빈 폭에 가는 선으로, 숫자 쪽 끝을 맞추고 왼쪽으로 자람. 빈 폭이 f*2 미만이면 안 그림
      const bR = xr - tw[j] - f * 0.7, bA = bR - (xs[j] + p * 0.4);
      if (c.bar > 0 && !onRow && bA >= f * 2) {
        const bwid = Math.max(3, c.bar * bA), sw = Math.max(3, Math.round(f * 0.24));
        const bar = ctx.el('path', { class: c.tone === 'bad' ? 'viz-bad is-line' : 'viz-pipe r3', d: `M${(bR - bwid + sw / 2).toFixed(1)},${cy.toFixed(1)}H${(bR - sw / 2).toFixed(1)}` });
        bar.style.strokeWidth = sw + 'px';
        bar.style.strokeLinecap = 'round';
        bars.push(bar);
      }
      // 강조 줄의 다른 칸은 보통 크기로 두어 강조 숫자가 홀로 크게. 띄운 줄은 굵게
      const size = f;
      const cls = c.tone === 'bad' ? 'viz-delta-text' : (bold(r) || onRow ? 'viz-label is-focus' : 'viz-value');
      const host = c.tone === 'bad' ? ctx.el('g', { class: 'viz-delta is-bad' }) : ctx.svg;
      // 괄호 음수(hang)는 닫는 괄호를 숫자 끝선 밖으로 내어 자릿수 끝을 맞춤
      // tail(뺀 끝자리, 예 0.0 → 0 의 '.0')는 그 폭만큼 왼쪽으로 물려 소수점 자리를 맞춤
      const hx = (c.hang && !T.cols[j].text ? M(')', size, cls) : 0) - (c.tail && !T.cols[j].text ? M(c.tail, size, cls) : 0);
      const t = ctx.text(host, c.s, { x: T.cols[j].text ? xs[j] + p : xr + hx, y: cy, size, cls, anchor: T.cols[j].text ? 'start' : 'end', maxW: ws[j] - p * 1.5 + hx, keep: false });
      late.push(host === ctx.svg ? t : host);
    }
    y += h;
    prevEnd = y;
  });
  if (T.more) late.push(ctx.text(ctx.svg, T.more, { x: p, y: y + moreH * 0.55, size: hf, cls: 'viz-tick', keep: false }));

  ctx.enter(rules, { kind: 'fade', delay: 60, stagger: 25, duration: 400 });
  if (lift) ctx.enter(lift, { kind: 'fade', delay: 150, duration: 450 });
  const t0 = face ? ctx.enter(face, { kind: 'fade', delay: 250, duration: 500 }) : 0;
  ctx.enter(num && num.g, { kind: 'fade', delay: t0, duration: 450 });
  ctx.enter(bars, { kind: 'grow', delay: 200, stagger: 40, duration: 500 });
  ctx.enter(head.concat(late), { kind: 'fade', delay: 200, duration: 450 });
}
