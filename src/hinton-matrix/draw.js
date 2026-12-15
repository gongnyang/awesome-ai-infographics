/* 부호와 가중치(Hinton diagram 꼴): 입력(줄) × 출력(열) 칸마다 정사각형 하나, 넓이가 가중치 절댓값에 비례.
   양수는 흰 면 + 테, 음수는 남색 잉크를 옅게 얹은 면 + 짙은 테. 칸 크기는 모두 같아 넓이끼리 바로 비교됨.
   가장 큰 음의 가중치 칸은 같은 넓이 규칙 그대로 강조 줄기로 칠하고, 그 줄을 2배로 펼쳐 아래에 받침을 붙여 값을 넣음.
   오른쪽 열에 범례(부호, 넓이 눈금 0.25 · 0.5 · 1.0). 킷 v1.4 */
VIZ.define({
  schema: { rows: { min: 1, max: 8, row: { label: 'text', weights: 'list' } } },
  fields: { colPrefix: 'text?', focusLabel: 'text?' },
  draw(ctx, d) {
    const { W, H } = ctx;
    const rows = d.rows;
    const cols = Math.min(8, Math.max(0, ...rows.map((r) => (Array.isArray(r.weights) ? r.weights.length : 0))));
    const vals = rows.flatMap((r) => (r.weights || []).slice(0, cols)).filter(Number.isFinite);
    if (!cols || !vals.length) { ctx.empty('가중치가 없음'); return; }
    const max = Math.max(...vals.map(Math.abs)) || 1;
    // 강조: 가장 작은(가장 큰 음의) 값. 음수가 없으면 절댓값이 가장 큰 값
    let fr = -1, fc = -1, best = Infinity;
    rows.forEach((r, i) => (r.weights || []).slice(0, cols).forEach((v, j) => { if (Number.isFinite(v) && v < best) { best = v; fr = i; fc = j; } }));
    if (best >= 0) {
      best = -Infinity;
      rows.forEach((r, i) => (r.weights || []).slice(0, cols).forEach((v, j) => { if (Number.isFinite(v) && Math.abs(v) > best) { best = Math.abs(v); fr = i; fc = j; } }));
    }
    const fv = rows[fr].weights[fc];

    const fs = ctx.fs(15), ls = ctx.fs(16);
    const prefix = d.colPrefix === undefined ? '출력 ' : String(d.colPrefix);
    const nameW = Math.min(W * 0.16, Math.max(...rows.map((r) => ctx.measure(r.label, { size: ls, cls: 'viz-label' }))) + fs * 1.1);
    const legW = W >= fs * 34 ? Math.min(W * 0.2, fs * 9.5) : 0;
    const headH = fs * 2.2;
    const K = 2;
    const unitH = (H - headH - fs * 0.3) / (rows.length - 1 + K);
    const pitch = Math.min((W - nameW - legW) / cols, unitH * 1.7);
    const gx0 = nameW + ((W - nameW - legW) - pitch * cols) / 2;
    const side = Math.min(pitch, unitH) * 0.9;           // 절댓값 최대 칸의 변
    const rowTop = (i) => headH + unitH * i + (i > fr ? unitH * (K - 1) : 0);
    const cyOf = (i) => rowTop(i) + unitH / 2;            // 펼친 줄도 네모는 위 칸 자리
    const cxOf = (j) => gx0 + pitch * (j + 0.5);

    const marks = [], late = [];

    // 열 이름
    for (let j = 0; j < cols; j++) {
      late.push(ctx.text(ctx.svg, prefix + (j + 1), { x: cxOf(j), y: headH * 0.45, size: fs, cls: j === fc ? 'viz-label is-focus' : 'viz-tick', anchor: 'middle', maxW: pitch - 4, keep: false }));
    }

    // 네모
    rows.forEach((r, i) => {
      const cy = cyOf(i);
      late.push(ctx.text(ctx.svg, r.label, { x: nameW - fs * 0.6, y: cy, size: ls, cls: i === fr ? 'viz-label is-focus' : 'viz-label', anchor: 'end', maxW: nameW - fs * 0.6, keep: false }));
      (r.weights || []).slice(0, cols).forEach((v, j) => {
        if (!Number.isFinite(v) || (i === fr && j === fc)) return;
        const cx = cxOf(j);
        if (v === 0) { marks.push(ctx.el('circle', { class: 'viz-hair', cx, cy, r: 1.5 })); return; }
        const s = Math.max(3, side * Math.sqrt(Math.abs(v) / max));
        const q = ctx.el('rect', { class: 'viz-box', x: cx - s / 2, y: cy - s / 2, width: s, height: s, rx: Math.min(3, s * 0.12) });
        if (v < 0) { q.style.fill = 'color-mix(in srgb, var(--ink-ramp-2) 30%, var(--box-fill))'; q.style.stroke = 'var(--ink-ramp-2)'; }
        else q.style.stroke = 'var(--ink-ramp-3)';
        q.style.strokeWidth = '1.25px';
        marks.push(q);
      });
    });

    // 강조: 같은 넓이 규칙의 네모(줄기) + 아래 받침
    const fcx = cxOf(fc), fcy = cyOf(fr);
    const fsd = Math.max(8, side * Math.sqrt(Math.abs(fv) / max));
    // 받침 아래 끝: 다음 줄에서 받침 폭 안 네모 중 가장 큰 것의 위 끝까지
    const nextRow = rows[fr + 1];
    let below = 0;
    if (nextRow) (nextRow.weights || []).slice(0, cols).forEach((v, j) => { if (Number.isFinite(v) && Math.abs(cxOf(j) - fcx) < pitch * 1.9) below = Math.max(below, side * Math.sqrt(Math.abs(v) / max)); });
    const plH = unitH * (K - 1) + (unitH - fsd) / 2 + (nextRow ? (unitH - below) / 2 - fs * 0.45 : unitH * 0.2);
    const plW = Math.min(pitch * 4, fs * 19, W - nameW);
    let plx = ctx.clamp(fcx - plW / 2, nameW, W - legW - plW);
    plx = Math.min(plx, fcx - fsd / 2); plx = Math.max(plx, fcx + fsd / 2 - plW);
    const face = ctx.focusFill(ctx.svg, {
      stem: { x: fcx - fsd / 2, y: fcy - fsd / 2, w: fsd, h: fsd },
      plinth: { x: plx, y: fcy + fsd / 2, w: plW, h: Math.max(fs * 2.4, plH) },
      side: 'bottom', r: 12, fillet: 8, cap: 'square'
    }, { dir: 'y' });
    const lab = d.focusLabel === undefined ? `${rows[fr].label} → ${prefix}${fc + 1}` : d.focusLabel;
    let num = ctx.numberIn(ctx.svg, { box: face.vizPlinth, value: fv, digits: 2, on: face, out: 'none', label: lab || undefined, kind: 'diagram', align: 'side', min: ctx.fs(26), shrink: true });
    if (!num.g) num = ctx.numberIn(ctx.svg, { box: face.vizPlinth, value: fv, digits: 2, on: face, out: 'none', min: ctx.fs(16) });

    // 범례: 부호 + 넓이 눈금
    if (legW) {
      const lx = Math.min(W - legW + fs * 0.9, gx0 + pitch * cols + fs * 1.6);
      let ly = headH + unitH * 0.4;
      const sw = Math.min(side * 0.5, fs * 1.4);
      const item = (neg, text) => {
        const q = ctx.el('rect', { class: 'viz-box', x: lx, y: ly - sw / 2, width: sw, height: sw, rx: 2 });
        q.style.strokeWidth = '1.25px';
        if (neg) { q.style.fill = 'color-mix(in srgb, var(--ink-ramp-2) 30%, var(--box-fill))'; q.style.stroke = 'var(--ink-ramp-2)'; } else q.style.stroke = 'var(--ink-ramp-3)';
        late.push(q);
        late.push(ctx.text(ctx.svg, text, { x: lx + sw + fs * 0.5, y: ly, size: fs, cls: 'viz-label', maxW: legW - sw - fs * 1.6, keep: false }));
        ly += Math.max(sw, fs) + fs * 0.9;
      };
      item(false, '양수');
      item(true, '음수');
      ly += fs * 0.6;
      late.push(ctx.text(ctx.svg, '넓이 = |가중치|', { x: lx, y: ly, size: fs, cls: 'viz-tick', maxW: legW - fs, keep: false }));
      ly += fs * 1.2;
      const steps = [0.12, 0.45, 1].map((k) => +(max * k).toFixed(1)).filter((v) => v > 0);
      let sx = lx;
      const big = Math.min(side, (legW - fs * 2.6) / 2.2);
      steps.forEach((v) => {
        const s = Math.max(3, big * Math.sqrt(v / max) * (big < side ? 1 : 1));
        const q = ctx.el('rect', { class: 'viz-box', x: sx, y: ly + big - s, width: s, height: s, rx: 2 });
        q.style.stroke = 'var(--ink-ramp-3)';
        late.push(q);
        late.push(ctx.text(ctx.svg, String(v), { x: sx + s / 2, y: ly + big + fs * 0.8, size: ctx.fs(13), cls: 'viz-tick', anchor: 'middle', keep: false }));
        sx += Math.max(s, ctx.measure(String(v), { size: ctx.fs(13), cls: 'viz-tick' })) + fs * 0.9;
      });
    }

    const svg = ctx.svg;
    marks.concat([face], [num && num.g], late).forEach((e) => { if (e) svg.appendChild(e); });

    const t0 = ctx.enter(marks, { kind: 'fade', stagger: 6, duration: 260 });
    const t1 = ctx.enter(face, { kind: 'grow', axis: 'y', origin: 'top', delay: Math.max(0, t0 - 300), duration: 480 });
    ctx.enter(num && num.g, { kind: 'fade', delay: t1 - 150, dy: 8, duration: 380 });
    ctx.enter(late, { kind: 'fade', delay: 80, duration: 320 });
  }
});
