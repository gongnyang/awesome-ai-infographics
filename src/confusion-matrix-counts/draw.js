/* 혼동 행렬 2×2(정밀 표식): 행은 실제 정답, 열은 모델 예측. 강조 칸(기본 놓친 칸 FN)이 든 행과 열을 넓혀 그 칸만 강조 면으로 칠하고 건수를 넣음.
   나머지 칸은 흰 면 상자(가는 테) 안에 이름·꼬리표·건수.
   재현율은 「실제 양성」 행 끝에, 정밀도는 「양성으로 예측」 열 아래에 가는 비율 막대(맞게 잡은 몫 = 남색)로 붙여 어느 줄로 나누는지가 자리로 보이게 함. 킷 v1.4 */
VIZ.define({
  fields: { classes: 'list', counts: 'any', names: 'any?' },
  draw(ctx, d) {
    const { W, H } = ctx;
    const fs = ctx.fs(16), ts = ctx.fs(14), hs = ctx.fs(19);
    const rad = parseFloat(ctx.css('--mark-radius')) || 0;
    const str = (v, dflt) => (typeof v === 'string' && v.trim() ? v.trim() : typeof v === 'number' && Number.isFinite(v) ? String(v) : dflt);
    const P = str(d.classes[0], '양성'), N = str(d.classes[1], '음성');

    // 건수: 0 이상 수만
    const c = d.counts && typeof d.counts === 'object' && !Array.isArray(d.counts) ? d.counts : null;
    if (!c) return ctx.empty('counts가 객체가 아님');
    const K = ['tp', 'fn', 'fp', 'tn'], v = {};
    for (const k of K) {
      const x = c[k];
      if (typeof x !== 'number' || !Number.isFinite(x)) return ctx.empty(`counts.${k} 숫자가 없음`);
      if (x < 0) return ctx.empty(`counts.${k}가 음수`);
      v[k] = x;
    }
    const fk = K.includes(String(d.focus).toLowerCase()) ? String(d.focus).toLowerCase() : 'fn';
    const at = { tp: [0, 0], fn: [0, 1], fp: [1, 0], tn: [1, 1] };
    const [fr, fc] = at[fk];

    // 칸 이름: 한글 풀이가 주, 영어 약칭은 꼬리표
    const nm = d.names && typeof d.names === 'object' ? d.names : {};
    const names = { tp: str(nm.tp, '맞게 잡음'), fn: str(nm.fn, '놓침'), fp: str(nm.fp, '헛경보'), tn: str(nm.tn, '맞게 넘김') };
    const TAG = { tp: 'TP', fn: 'FN', fp: 'FP', tn: 'TN' };
    const jong = (s) => { const k = s.charCodeAt(s.length - 1); return k >= 0xAC00 && k <= 0xD7A3 ? (k - 0xAC00) % 28 : 0; };
    const eul = (s) => s + (jong(s) ? '을' : '를');
    const ro = (s) => s + (jong(s) && jong(s) !== 8 ? '으로' : '로');
    const desc = { tp: `실제 ${eul(P)} ${ro(P)} 봄`, fn: `실제 ${eul(P)} ${ro(N)} 봄`, fp: `실제 ${eul(N)} ${ro(P)} 봄`, tn: `실제 ${eul(N)} ${ro(N)} 봄` };
    const n0 = (x) => ctx.fmt(x, { unit: false, digits: 0, format: x >= 1e6 ? 'compact' : 'number' });
    const pct = (a, b) => (b > 0 ? ctx.fmt(a / b * 100, { format: 'percent', digits: 0 }) : '–');
    const unit = d.unit ? String(d.unit) : '';

    // 판 나누기
    const tagW = (s) => ctx.measure(s, { size: ts, cls: 'viz-tick' });
    const headW = (s) => ctx.measure(s, { size: hs, cls: 'viz-label is-focus', weight: 700 });
    const showR = W >= 520;
    const gw = ctx.clamp(Math.max(headW(P), headW(N), tagW('실제 정답')) + fs, W * 0.11, W * 0.2);
    const rw = showR ? ctx.clamp(W * 0.22, 150, 270) : 0;
    const gapR = showR ? ctx.clamp(W * 0.025, 12, 30) : 0;
    const gap = ctx.clamp(Math.min(W, H) * 0.014, 3, 8);
    const headH = ts * 1.55 + hs * 1.55;
    const pH = ctx.clamp(H * 0.13, ts * 1.3 + hs * 1.3, fs * 3.6);
    const gapB = ctx.clamp(H * 0.03, 8, 18);
    const gridW = W - gw - rw - gapR, gridH = H - headH - pH - gapB;
    if (gridW < 120 || gridH < 80) return ctx.empty('판이 너무 작음');
    const cwF = (gridW - gap) * 0.6, chF = (gridH - gap) * 0.58;
    const cws = fc === 0 ? [cwF, gridW - gap - cwF] : [gridW - gap - cwF, cwF];
    const chs = fr === 0 ? [chF, gridH - gap - chF] : [gridH - gap - chF, chF];
    const cell = (i, j) => ({ x: gw + (j ? cws[0] + gap : 0), y: headH + (i ? chs[0] + gap : 0), w: cws[j], h: chs[i] });

    // 칸
    const marks = [], inner = [], heads = [], metric = [];
    let face = null, res = null;
    K.forEach((k) => {
      const [i, j] = at[k], b = cell(i, j);
      if (k === fk) {
        face = ctx.focusFill(ctx.svg, { ...b, r: rad * 2 }, { dir: 'x' });
        const base = { box: b, value: n0(v[k]), unit, on: face, out: 'none', align: 'bl', min: ctx.fs(24), max: ctx.num(150) };
        res = ctx.numberIn(ctx.svg, { ...base, label: names[k], sub: `${TAG[k]} · ${desc[k]}` });
        if (!res.g) res = ctx.numberIn(ctx.svg, { ...base, label: undefined, sub: undefined, min: ctx.fs(18) });
        return;
      }
      marks.push(ctx.el('rect', { class: 'viz-box', x: b.x + 0.5, y: b.y + 0.5, width: b.w - 1, height: b.h - 1, rx: Math.max(6, rad * 2) }));
      const g = ctx.el('g');
      const p = ctx.clamp(Math.min(b.w, b.h) * 0.12, 8, 18);
      const vs = ctx.fs(ctx.clamp(Math.min(b.h * 0.3, b.w * 0.16), 18, 40));
      const val = n0(v[k]) + unit;
      const vw = ctx.measure(val, { size: vs, cls: 'viz-in-value', weight: 700 });
      if (vw <= b.w - p * 2 && b.h >= vs * 1.1 + p) {
        ctx.text(g, val, { x: b.x + p, y: b.y + b.h - p, size: vs, cls: 'viz-in-value on-bg', weight: 700, baseline: 'alphabetic', keep: false });
        const room = b.h - p * 2 - vs * 0.95;
        if (room >= fs * 1.2) {
          const tw = tagW(TAG[k]) + ts * 0.6, putTag = b.w - p * 2 >= ctx.measure(names[k], { size: fs, cls: 'viz-in-label' }) + tw;
          ctx.text(g, names[k], { x: b.x + p, y: b.y + p + fs * 0.55, size: fs, cls: 'viz-label', maxW: b.w - p * 2 - (putTag ? tw : 0), keep: false });
          if (putTag) ctx.text(g, TAG[k], { x: b.x + b.w - p, y: b.y + p + fs * 0.55, size: ts, cls: 'viz-tick viz-mono', anchor: 'end', keep: false });
        }
      }
      inner.push(g);
    });

    // 머리: 위는 예측, 왼쪽은 실제
    const hy = ts * 0.75, ny = ts * 1.55 + hs * 0.75;
    const hg = ctx.el('g');
    const t1 = ctx.text(hg, '모델 예측', { x: gw, y: hy, size: ts, cls: 'viz-tick', keep: false });
    ctx.text(hg, 'Predicted', { x: gw + t1.vizW + ts * 0.5, y: hy, size: ts, cls: 'viz-tick', maxW: Math.max(10, gridW - t1.vizW - ts), keep: false });
    heads.push(hg);
    [P, N].forEach((s, j) => {
      const b = cell(0, j);
      heads.push(ctx.text(ctx.svg, s, { x: b.x, y: ny, size: hs, cls: j === fc ? 'viz-label is-focus' : 'viz-label', weight: 700, maxW: b.w - 4, keep: false }));
    });
    const corner = ctx.el('g');
    ctx.text(corner, '실제 정답', { x: 0, y: hy, size: ts, cls: 'viz-tick', maxW: gw - ts * 0.5, keep: false });
    if (tagW('Actual') <= gw - ts) ctx.text(corner, 'Actual', { x: 0, y: ny, size: ts, cls: 'viz-tick', keep: false });
    heads.push(corner);
    [P, N].forEach((s, i) => {
      const b = cell(i, 0);
      heads.push(ctx.text(ctx.svg, s, { x: 0, y: b.y + b.h / 2, size: hs, cls: i === fr ? 'viz-label is-focus' : 'viz-label', weight: 700, maxW: gw - fs * 0.6, lines: b.h >= hs * 2.8 ? 2 : 1, keep: false }));
    });

    // 가는 비율 막대: 가는 테 관 안에 앞 몫(맞게 잡음)만 남색. 뒤 몫(놓침·헛경보)은 비운 관
    const bar = (g, b, a, rest) => {
      const tot = a + rest, wa = tot > 0 ? b.w * a / tot : 0;
      ctx.el('rect', { class: 'viz-pipe is-tube', x: b.x, y: b.y, width: b.w, height: b.h, rx: b.h / 2 }, g);
      if (wa > 0) {
        const f = ctx.el('rect', { class: 'viz-core', x: b.x, y: b.y, width: Math.max(b.h, wa), height: b.h, rx: b.h / 2 }, g);
        f.style.fillOpacity = '0.7';
      }
    };
    const block = (g, x, y, w, name, tag, val, line, fit) => {
      // 이름 · 값 · 꼬리표를 한 줄에 이어 붙이고, 그 아래 풀이 한 줄(자리가 있을 때)
      const vS = ctx.fs(hs * 1.2);
      const nt = ctx.text(g, name, { x, y, size: hs, cls: 'viz-label is-focus', weight: 700, maxW: Math.max(10, w * 0.5), keep: false });
      const vx = x + nt.vizW + hs * 0.45;
      const vt = ctx.text(g, val, { x: vx, y, size: vS, cls: 'viz-value', weight: 700, keep: false });
      const tx = vx + vt.vizW + ts * 0.6;
      if (x + w - tx >= tagW(tag)) ctx.text(g, tag, { x: tx, y, size: ts, cls: 'viz-tick', keep: false });
      if (fit) {
        const ln = [].concat(line).find((t) => ctx.measure(t, { size: ts, cls: 'viz-tick' }) <= w) || [].concat(line).pop();
        ctx.text(g, ln, { x, y: fit, size: ts, cls: 'viz-tick', maxW: w, keep: false });
      }
    };

    // 재현율: 실제 양성 행 끝
    if (showR) {
      const r0 = cell(0, 1), x = r0.x + r0.w + gapR, g = ctx.el('g');
      const bh = ctx.clamp(r0.h * 0.06, 7, 10);
      const need = hs * 1.3 + bh + ts * 1.5;
      const yc = r0.y + r0.h / 2, y0 = yc - (r0.h >= need + ts ? need : hs * 1.3 + bh) / 2;
      block(g, x, y0 + hs * 0.6, rw, '재현율', 'Recall', pct(v.tp, v.tp + v.fn),
        [`실제 ${P} ${n0(v.tp + v.fn)}${unit} 중 ${n0(v.tp)}${unit} 잡음`, `${n0(v.tp + v.fn)}${unit} 중 ${n0(v.tp)}${unit} 잡음`], r0.h >= need + ts ? y0 + hs * 1.3 + bh + ts * 0.95 : 0);
      bar(g, { x, y: y0 + hs * 1.3, w: rw, h: bh }, v.tp, v.fn);
      metric.push(g);
    }
    // 정밀도: 양성으로 예측한 열 아래
    {
      const c0 = cell(1, 0), y = headH + gridH + gapB, g = ctx.el('g');
      const bh = ctx.clamp(pH * 0.14, 7, 10);
      bar(g, { x: c0.x, y: y + (pH - bh) / 2, w: c0.w, h: bh }, v.tp, v.fp);
      const x = c0.x + c0.w + gap + ctx.clamp(W * 0.02, 10, 24), w = W - x;
      const two = pH >= hs * 1.3 + ts * 1.4;
      const yy = two ? y + pH / 2 - ts * 0.75 : y + pH / 2;
      block(g, x, yy, w, '정밀도', 'Precision', pct(v.tp, v.tp + v.fp),
        [`${ro(P)} 예측한 ${n0(v.tp + v.fp)}${unit} 중 ${n0(v.tp)}${unit} 맞음`, `${n0(v.tp + v.fp)}${unit} 중 ${n0(v.tp)}${unit} 맞음`], two ? yy + hs * 0.6 + ts * 0.85 : 0);
      metric.push(g);
    }

    const e1 = ctx.enter(marks, { kind: 'fade', stagger: 80, duration: 420 });
    const e2 = ctx.enter(face, { kind: 'fade', delay: e1 - 150, duration: 560 });
    ctx.enter(res && res.g, { kind: 'fade', dy: 8, delay: e2 - 200, duration: 420 });
    ctx.enter([...inner, ...heads], { kind: 'fade', delay: 120, duration: 400 });
    ctx.enter(metric, { kind: 'fade', dx: -8, delay: e2, stagger: 160, duration: 420 });
  }
});
