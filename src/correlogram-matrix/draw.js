/* 상관 행렬(아래 삼각): 지표 이름은 대각선 계단에 놓고, 칸마다 세기만큼 큰 원(음의 상관은 빈 원)과 계수.
   가장 강한 쌍을 첫 열·끝 행으로 돌려 왼쪽 아래 모서리를 넓히고 그 칸을 강조 면으로, 그 안에 계수. 킷 v1.2 */
VIZ.define({
  schema: { rows: { min: 2, max: 10, row: { label: 'text', values: 'list' } } },
  draw(ctx, d) {
    const { W, H } = ctx;
    const fs = ctx.fs(16), fsF = ctx.fs(fs * 1.15);
    const n = d.rows.length;
    const names = d.rows.map((r) => r.label);
    const rv = (x) => { const v = Number(x); return x === null || x === undefined || x === '' || !Number.isFinite(v) ? null : ctx.clamp(v, -1, 1); };
    // 아래 삼각 입력(행 i는 앞 지표 0..i-1과의 계수)을 대칭 행렬로
    const M = names.map(() => names.map(() => null));
    let pairs = 0, fa = -1, fb = -1, best = 0;
    d.rows.forEach((r, i) => {
      const vals = Array.isArray(r.values) ? r.values : [];
      for (let j = 0; j < i; j++) {
        const v = rv(vals[j]);
        M[i][j] = M[j][i] = v;
        if (v === null) continue;
        pairs++;
        if (Math.abs(v) > best) { best = Math.abs(v); fa = j; fb = i; }
      }
    });
    if (!(best > 0)) return ctx.empty('상관 계수가 모두 0이거나 비어 있음');

    // 가장 강한 쌍을 첫 열(fa)과 끝 행(fb)으로
    const order = [fa, ...names.map((_, k) => k).filter((k) => k !== fa && k !== fb), fb];
    const C = (i, j) => M[order[i]][order[j]];
    const glow = ctx.theme === 'glow';
    const rad = parseFloat(ctx.css('--mark-radius')) || 0;
    const gap = ctx.clamp(Math.min(W, H) * 0.01, 3, 8);

    // 첫 열은 넓게, 끝 행은 높게(판 높이 약 46%)
    const fcw = ctx.clamp(W * 0.34, W / n, W * 0.46);
    const frh = ctx.clamp(H * 0.46, H / n, H * 0.6);
    const ow = (W - fcw) / (n - 1), oh = (H - frh) / (n - 1);
    const xs = [], ws = [], ys = [], hs = [];
    for (let k = 0, x = 0, y = 0; k < n; k++) {
      ws.push(k === 0 ? fcw : ow); xs.push(x); x += ws[k];
      hs.push(k === n - 1 ? frh : oh); ys.push(y); y += hs[k];
    }
    const txt = (v) => (v < 0 ? '−' : '') + Math.abs(v).toFixed(2);

    // 강조 칸: 왼쪽 아래 모서리
    const fbx = { x: xs[0] + gap / 2, y: ys[n - 1] + gap / 2, w: ws[0] - gap, h: hs[n - 1] - gap };
    const face = ctx.focusFill(ctx.svg, { ...fbx, r: rad * 1.5 }, { dir: 'x' });
    const fv = C(n - 1, 0);
    const base = { box: fbx, value: txt(fv), on: face, out: 'none', align: 'bl' };
    let res = ctx.numberIn(ctx.svg, { ...base, label: `${names[fa]} × ${names[fb]}`, sub: pairs > 1 ? `지표 쌍 ${pairs}개 가운데 가장 강한 상관` : '상관 계수' });
    if (!res.g) res = ctx.numberIn(ctx.svg, { ...base, min: ctx.fs(20) });

    // 나머지 칸: 세기만큼 큰 원 + 계수
    const marks = [], vals = [], plates = [];
    for (let i = 1; i < n; i++) for (let j = 0; j < i; j++) {
      if (i === n - 1 && j === 0) continue;
      const v = C(i, j);
      if (v === null) continue;
      const b = { x: xs[j] + gap / 2, y: ys[i] + gap / 2, w: ws[j] - gap, h: hs[i] - gap };
      if (b.w <= 4 || b.h <= 4) continue;
      const q = Math.abs(v), hot = i === n - 1 || j === 0;
      const t = txt(v);
      let s = ctx.fs(hot ? fs * 1.15 : fs), tw = ctx.measure(t, { size: s, cls: 'viz-value' });
      if (tw > b.w - 6 && s > fs) { s = fs; tw = ctx.measure(t, { size: s, cls: 'viz-value' }); }
      const pad = Math.min(b.w, b.h) * 0.08;
      const wide = b.w >= b.h * 1.4;
      let D, cx, cy, tx, ty, anchor, showT;
      if (wide) {
        // 원과 계수를 한 덩어리로 칸 가운데
        D = Math.min(b.h - pad * 2, b.w - tw - pad * 4);
        showT = D >= s * 0.9;
        if (!showT) D = Math.min(b.h, b.w) - pad * 2;
        D = Math.max(4, D);
        const gw = showT ? D + s * 0.5 + tw : D, x0 = b.x + (b.w - gw) / 2;
        cx = x0 + D / 2; cy = b.y + b.h / 2;
        tx = x0 + D + s * 0.5; ty = cy; anchor = 'start';
        D = Math.max(3, D * Math.sqrt(q));
      } else {
        // 원은 위, 계수는 아래 가운데
        D = Math.min(b.w - pad * 2, b.h - s * 1.6 - pad * 2);
        showT = D >= s * 0.9 && tw <= b.w - 4;
        if (!showT) D = Math.min(b.w, b.h) - pad * 2;
        D = Math.max(4, D);
        const cTop = b.y + pad + (showT ? (b.h - pad * 2 - s * 1.6 - D) / 2 : (b.h - pad * 2 - D) / 2);
        cx = b.x + b.w / 2; cy = cTop + D / 2;
        tx = cx; ty = cTop + D + s * 0.95; anchor = 'middle';
        D = Math.max(3, D * Math.sqrt(q));
      }
      plates.push(ctx.el('rect', { class: 'viz-row', x: b.x, y: b.y, width: b.w, height: b.h, rx: rad }));
      const k = ctx.clamp(4 - Math.floor(q * 5), 0, 4);
      const cls = v < 0 ? 'viz-outline' : (glow ? ctx.step(Math.max(0, k - 1)) : ctx.step(k));
      marks.push(ctx.el('circle', { class: cls, cx, cy, r: D / 2 }));
      if (showT) vals.push(ctx.text(ctx.svg, t, { x: tx, y: ty, size: s, cls: 'viz-value', anchor, keep: false }));
    }

    // 지표 이름: 대각선 계단(행의 끝 = 열의 머리). 비어 있는 위 오른쪽 삼각으로 이어 씀
    const heads = [];
    const more = ctx.moreText('rows');
    const moreW = more ? ctx.measure(more, { size: fs, cls: 'viz-tick' }) + fs : 0;
    if (more) heads.push(ctx.text(ctx.svg, more, { x: W - 2, y: ys[0] + hs[0] / 2, size: fs, cls: 'viz-tick', anchor: 'end', keep: false }));
    for (let k = 0; k < n; k++) {
      const f = order[k] === fa || order[k] === fb, s = f ? fsF : fs;
      if (hs[k] < s * 1.1) continue;
      const x = xs[k] + Math.max(gap, ws[k] * 0.08);
      heads.push(ctx.text(ctx.svg, names[order[k]], { x, y: ys[k] + hs[k] / 2, size: s, cls: f ? 'viz-label is-focus' : 'viz-label', anchor: 'start', maxW: W - x - 2 - (k === 0 ? moreW : 0), keep: false }));
    }

    const t1 = ctx.enter(face, { kind: 'fade', delay: 100, duration: 600 });
    const t2 = ctx.enter(res && res.g, { kind: 'fade', delay: t1, duration: 420, dy: 8 });
    ctx.enter(plates, { kind: 'fade', delay: 0, duration: 400 });
    const t3 = ctx.enter(marks, { kind: 'fade', delay: Math.max(0, t1 - 300), stagger: Math.min(30, 700 / Math.max(1, marks.length)), duration: 420 });
    ctx.enter([...vals, ...heads], { kind: 'fade', delay: Math.max(t2, t3) - 200, duration: 420 });
  }
});
