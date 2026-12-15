/* 뉴런 가중합: 왼쪽 입력 마디(흰 고리 안에 값) → 가중치 연결(굵기 = 가중치 크기, 점선 = 음수) → 오른쪽 출력.
   강조 출력 하나만 강조 표식이고 그 안에 출력 값과 「가중치×입력 + 편향」 식. 강조 출력으로 가는 선만 그라디언트, 그 선에 흰 가중치 꼬리표.
   나머지 출력은 흰 상자, 선은 옅은 남색. 출력 값은 그림이 계산. 킷 v1.4 정밀 표식 */
VIZ.define({
  fields: { inputs: 'list', weights: 'list', bias: 'list?', outputs: 'list?' },
  draw(ctx, d) {
    const { W, H } = ctx;
    const val = (x) => {
      const n = typeof x === 'number' ? x : (typeof x === 'string' && x.trim() !== '' ? Number(x) : NaN);
      return Number.isFinite(n) ? n : null;
    };
    const decOf = (v) => { const m = /\.(\d+)/.exec(String(v)); return m ? Math.min(2, m[1].length) : 0; };
    const MAXI = ctx.narrow ? 4 : 6, MAXO = 3;

    const allIn = d.inputs.map(val);
    if (!allIn.length) { ctx.empty('입력 값(inputs)이 없음'); return; }
    const rowsAll = d.weights.filter(Array.isArray);
    if (!rowsAll.length) { ctx.empty('가중치(weights)가 없음'); return; }
    const bias = Array.isArray(d.bias) ? d.bias : [];
    const names = Array.isArray(d.outputs) ? d.outputs : [];

    // 자릿수: 가중치는 소수 1자리 이상(0.0, -1.0), 출력은 데이터에 나온 가장 긴 소수 자리
    const wNums = rowsAll.flat().map(val).filter((v) => v !== null);
    const dw = Math.max(1, ...wNums.map(decOf));
    const dOut = Math.max(dw, ...allIn.filter((v) => v !== null).map(decOf), ...bias.map(val).filter((v) => v !== null).map(decOf));
    const fixed = (v, k) => {
      if (v === null) return '–';
      if (Math.abs(v) >= 1e6) return (v < 0 ? '−' : '') + ctx.fmt(Math.abs(v), { unit: false, digits: 0 });
      return (v < 0 ? '−' : '') + Math.abs(v).toFixed(k);
    };
    const plain = (v) => (v === null ? '–' : (v < 0 ? '−' : '') + ctx.fmt(Math.abs(v), { unit: false, digits: 2 }));

    // 출력 값 = Σ 가중치 × 입력 + 편향(숨긴 입력까지 전부 셈)
    const outs = rowsAll.map((row, o) => {
      const w = allIn.map((_, i) => val(row[i]));
      const b = val(bias[o]);
      let s = 0, ok = false;
      w.forEach((wi, i) => { if (wi !== null && allIn[i] !== null) { s += wi * allIn[i]; ok = true; } });
      const nm = names[o];
      const label = (typeof nm === 'string' && nm.trim() !== '') || typeof nm === 'number' ? String(nm) : `출력 ${o + 1}`;
      return { o, label, w, b, sum: ok ? s : null, value: ok || b !== null ? s + (b || 0) : null };
    });
    let fi = ctx.focus(outs, d.focus, { fallback: 0 });
    if (fi < 0 || fi >= MAXO) fi = 0;
    const focusOut = outs[fi];
    const others = outs.filter((_, o) => o !== fi).slice(0, MAXO - 1);
    const moreOut = outs.length - 1 - others.length;

    const xs = allIn.slice(0, MAXI);
    const moreIn = allIn.length - xs.length;
    const n = xs.length;

    // 판 나눔
    const fs = ctx.fs(15), tagS = ctx.fs(14);
    const capH = fs * 2.3;
    const slot = (H - capH) / n;
    const nr = ctx.clamp(Math.min(slot * 0.34, W * 0.055), 14, 46);
    const nx = nr + 2;
    const nyOf = (i) => capH + slot * (i + 0.5);
    const fx = W * (ctx.narrow ? 0.56 : 0.6), fw = W - fx;
    const k = others.length;
    // 강조 표식: 판의 6분의 1 이하, 보통 상자의 1.5배 이하 높이
    const faceH = Math.min(H * (k ? 0.36 : 0.44), (W * H / 6.4) / fw, 156);
    const markH = k ? Math.max(faceH / 1.5, Math.min(faceH * 0.62, (H - capH - faceH) / k - 12)) : 0;
    const gapY = ctx.clamp(H * 0.05, 10, 30);
    const blockH = faceH + k * (markH + gapY);
    const top0 = capH + Math.max(0, (H - capH - blockH) * 0.5);
    const faceY = Math.min(top0, H - blockH);
    const port = { x: fx, y: faceY + faceH / 2 };
    const marks = others.map((oo, j) => ({ oo, x: fx + fw * 0.0, y: faceY + faceH + gapY + j * (markH + gapY), w: fw, h: markH }));
    const rad = Math.min(parseFloat(ctx.css('--mark-radius')) || 0, 12);

    const maxW = Math.max(1e-9, ...outs.flatMap((oo) => oo.w.slice(0, n)).filter((v) => v !== null).map(Math.abs));
    const lines = [], hot = [], nodes = [], chips = [], late = [];
    const curve = (x1, y1, x2, y2) => {
      const mx = (x1 + x2) / 2;
      return `M${x1},${y1} C${mx},${y1} ${mx},${y2} ${x2},${y2}`;
    };

    // 옅은 선: 나머지 출력으로(남색 잉크, 굵기 = 가중치 크기)
    marks.forEach((m) => {
      if (m.h < 4) return;
      xs.forEach((_, i) => {
        const w = m.oo.w[i];
        if (w === null || w === 0) return;
        const lw = 0.8 + 3 * Math.abs(w) / maxW;
        const ln = ctx.el('path', { class: 'viz-pipe r4' + (w < 0 ? ' is-dash' : ''), d: curve(nx + nr, nyOf(i), m.x, m.y + m.h / 2) });
        ln.style.strokeWidth = lw + 'px';
        lines.push(ln);
      });
    });

    // 강조 출력으로 가는 선(그라디언트)과 가중치 꼬리표
    const t = 0.5;
    const spacing = n > 1 ? Math.abs(nyOf(1) - nyOf(0)) * 0.5 : H;
    const chipS = ctx.fs(Math.min(nr * 0.62, 22, spacing * 0.4));
    const chipH = chipS * 1.75;
    xs.forEach((_, i) => {
      const w = focusOut.w[i];
      if (w === null) return;
      const lw = 1.2 + 6 * Math.abs(w) / maxW;
      const x1 = nx + nr, y1 = nyOf(i);
      const ln = ctx.el('path', { class: 'viz-pipe' + (w < 0 ? ' is-dash' : ''), d: curve(x1, y1, port.x, port.y) });
      ln.style.stroke = ctx.focusStroke({ x1, y1: 0, x2: port.x, y2: 0 });
      ln.style.strokeWidth = lw + 'px';
      if (w < 0) ln.style.strokeDasharray = `${lw * 1.6} ${lw * 1.4}`;
      if (w === 0) ln.style.strokeOpacity = '0.35';
      hot.push(ln);
      const label = '×' + (w < 0 ? ' ' : '') + fixed(w, dw);
      const tw = ctx.measure(label, { size: chipS, cls: 'viz-in-value' });
      const cw = Math.min(tw + chipS * 1.1, (fx - nx - nr) * 0.42);
      const cx = x1 + (port.x - x1) * t, cy = (y1 + port.y) / 2;
      const g = ctx.el('g');
      ctx.el('rect', { class: 'viz-box is-lift', x: cx - cw / 2, y: cy - chipH / 2, width: cw, height: chipH, rx: chipH / 2 }, g);
      ctx.text(g, label, { x: cx, y: cy, size: chipS, cls: 'viz-in-value viz-mono viz-label is-focus', anchor: 'middle', maxW: cw - 6, keep: false });
      chips.push(g);
    });

    // 입력 마디: 흰 고리 안에 값
    const vs = ctx.fs(Math.min(nr * 0.78, 34));
    xs.forEach((x, i) => {
      const g = ctx.el('g');
      ctx.el('circle', { class: 'viz-node', cx: nx, cy: nyOf(i), r: nr }, g);
      ctx.text(g, plain(x), { x: nx, y: nyOf(i), size: vs, cls: 'viz-in-value viz-label is-focus', anchor: 'middle', maxW: nr * 1.7, keep: false });
      nodes.push(g);
    });

    // 줄 이름: 한글 이름 + 작은 영어 꼬리표
    const caption = (ko, en, x, anchor, limit) => {
      const kw = ctx.measure(ko, { size: fs, cls: 'viz-label' });
      const ew = en ? ctx.measure(en, { size: tagS, cls: 'viz-tick' }) + fs * 0.45 : 0;
      const show = kw + ew <= limit;
      const x0 = anchor === 'middle' ? x - (kw + (show ? ew : 0)) / 2 : x;
      late.push(ctx.text(ctx.svg, ko, { x: x0, y: capH * 0.42, size: fs, cls: 'viz-label is-focus', maxW: limit, keep: false }));
      if (en && show) late.push(ctx.text(ctx.svg, en, { x: x0 + kw + fs * 0.45, y: capH * 0.42, size: tagS, cls: 'viz-tick', keep: false }));
    };
    const midX = nx + nr + (fx - nx - nr) * t;
    caption(moreIn > 0 ? `입력 외 ${moreIn}개` : '입력', 'input', 0, 'start', midX - chipS * 3);
    caption('가중치', 'weight', midX, 'middle', (fx - midX) * 1.6);
    caption('출력', 'output', fx, 'start', fw);

    // 강조 출력 표식과 숫자, 식
    const face = ctx.focusFill(ctx.svg, { x: fx, y: faceY, w: fw, h: faceH, r: Math.min(14, faceH * 0.12) }, { dir: 'x' });
    const fo = focusOut;
    const terms = [];
    fo.w.forEach((w, i) => {
      const x = allIn[i];
      if (w === null || x === null) return;
      const xt = x < 0 ? `(${plain(x)})` : plain(x);
      const body = `${fixed(Math.abs(w), dw)}×${xt}`;
      terms.push(terms.length ? (w < 0 ? ` − ${body}` : ` + ${body}`) : (w < 0 ? `−${body}` : body));
    });
    if (fo.b !== null) terms.push(terms.length ? (fo.b < 0 ? ` − ${fixed(-fo.b, dOut)}` : ` + ${fixed(fo.b, dOut)}`) : fixed(fo.b, dOut));
    const ss = ctx.fs(14);
    const room = fw * 0.92;
    let sub = terms.join('');
    if (!sub || ctx.measure(sub, { size: ss, cls: 'viz-in-sub' }) > room) {
      sub = fo.sum !== null ? `가중합 ${fixed(fo.sum, dOut)}` + (fo.b !== null ? ` + 편향 ${fixed(fo.b, dOut)}` : '') : '';
    }
    const num = fo.value === null ? null : ctx.numberIn(ctx.svg, {
      box: { x: fx, y: faceY, w: fw, h: faceH }, value: fixed(fo.value, dOut), on: face, out: 'none',
      label: fo.label, sub: sub || undefined, align: 'bl', kind: 'diagram'
    });

    // 나머지 출력: 흰 상자
    const rest = marks.filter((m) => m.h >= fs * 1.4).map((m, j) => {
      const g = ctx.el('g');
      ctx.el('rect', { class: 'viz-box', x: m.x, y: m.y, width: m.w, height: m.h, rx: Math.min(12, rad + 4) }, g);
      ctx.labelIn(g, { box: m, label: moreOut > 0 && j === marks.length - 1 ? `${m.oo.label} 외 ${moreOut}개` : m.oo.label, value: fixed(m.oo.value, dOut), out: 'none' });
      return g;
    });

    // 등장: 강조 표식 → 숫자 → 입력 → 선 → 꼬리표
    const t0 = ctx.enter(face, { kind: 'fade', delay: 80, duration: 420 });
    ctx.enter(num && num.g, { kind: 'fade', delay: t0 - 160, dy: 10, duration: 420 });
    const t1 = ctx.enter(nodes, { kind: 'fade', delay: 120, stagger: 60, duration: 320, dx: -8 });
    ctx.enter(lines, { kind: 'draw', delay: t1 - 100, duration: 600 });
    const t2 = ctx.enter(hot, { kind: 'draw', delay: t1 - 120, stagger: 70, duration: 650 });
    ctx.enter(chips, { kind: 'fade', delay: t2 - 300, stagger: 60, duration: 320 });
    ctx.enter(rest, { kind: 'fade', delay: t1, duration: 380 });
    ctx.enter(late, { kind: 'fade', delay: 60, duration: 380 });
  }
});
