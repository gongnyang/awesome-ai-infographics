/* 2인 보수 행렬: 칸은 흰 면 + 가는 테, 가는 대각선으로 나눠 왼쪽 아래 삼각은 행 쪽(A) 보수, 오른쪽 위 삼각은 열 쪽(B) 보수.
   삼각은 보수가 높을수록 옅은 남색 톤이 짙어짐. 칸 사이 틈의 남색 화살(선 + 삼각 촉)은 「상대 선택이 정해졌을 때 더 나은 쪽」을 가리키고,
   균형 칸으로 들어오는 화살만 강조 그라디언트. 표시가 모이는 균형 칸 하나만 강조 면으로 칠해 그 안에 두 보수.
   비교용 칸(better)은 가는 점선 윤곽. 킷 v1.4(정밀 표식) */
VIZ.define({
  fields: { players: 'list', payoffs: 'list', strategies: 'any?', equilibrium: 'list?', better: 'list?' },
  draw(ctx, d) {
    const { W, H } = ctx;
    const fs = ctx.fs(16), ts = ctx.fs(14), hs = ctx.fs(19);
    const rad = parseFloat(ctx.css('--mark-radius')) || 0;
    const str = (v, dflt) => (typeof v === 'string' && v.trim() ? v.trim() : typeof v === 'number' && Number.isFinite(v) ? String(v) : dflt);
    const pA = str(d.players[0], 'A'), pB = str(d.players[1], 'B');
    const st = d.strategies && typeof d.strategies === 'object' ? d.strategies : {};
    const listOf = (v) => (Array.isArray(v) ? v : []);
    const sA = listOf(Array.isArray(st) ? st[0] : st.A), sB = listOf(Array.isArray(st) ? st[1] : st.B);
    const names = { A: [str(sA[0], '전략 1'), str(sA[1], '전략 2')], B: [str(sB[0], '전략 1'), str(sB[1], '전략 2')] };

    // 보수 [i][j] = [a, b]. 숫자가 아니면 NaN
    const numOf = (v) => (typeof v === 'number' && Number.isFinite(v) ? v : NaN);
    const P = [0, 1].map((i) => [0, 1].map((j) => {
      const row = Array.isArray(d.payoffs[i]) ? d.payoffs[i] : [];
      const c = Array.isArray(row[j]) ? row[j] : [];
      return [numOf(c[0]), numOf(c[1])];
    }));
    let known = 0;
    P.forEach((r) => r.forEach((c) => { if (Number.isFinite(c[0]) && Number.isFinite(c[1])) known++; }));
    if (!known) return ctx.empty('보수 숫자가 없음');

    // 균형 칸: 데이터 equilibrium이 0·1 쌍이면 그대로, 아니면 순수 전략 균형을 찾음
    const isIdx = (v) => v === 0 || v === 1;
    const nash = (i, j) => {
      const c = P[i][j];
      return Number.isFinite(c[0]) && Number.isFinite(c[1])
        && !(P[1 - i][j][0] > c[0]) && !(P[i][1 - j][1] > c[1]);
    };
    let eq = null;
    const e = d.equilibrium;
    if (Array.isArray(e) && isIdx(e[0]) && isIdx(e[1])) eq = [e[0], e[1]];
    if (!eq) [[0, 0], [0, 1], [1, 0], [1, 1]].some(([i, j]) => (nash(i, j) ? (eq = [i, j]) : false));
    if (!eq) return ctx.empty('순수 전략 균형 칸이 없음');
    const b = d.better;
    const better = Array.isArray(b) && isIdx(b[0]) && isIdx(b[1]) && !(b[0] === eq[0] && b[1] === eq[1]) ? [b[0], b[1]] : null;

    // 판 나누기: 위 머리(B 전략), 왼쪽 머리(A 전략), 칸 사이 틈(삼각 표시 자리)
    const tagW = (s) => ctx.measure(s, { size: ts, cls: 'viz-tick' });
    const nameW = (s) => ctx.measure(s, { size: hs, cls: 'viz-label is-focus', weight: 700 });
    const headH = Math.max(hs, ts) * 1.9;
    const gw = ctx.clamp(Math.max(nameW(names.A[0]), nameW(names.A[1]), tagW(pA)) + fs * 1.3, W * 0.12, W * 0.24);
    const gap = ctx.clamp(Math.min(W, H) * 0.075, 24, 48);
    const cw = (W - gw - gap) / 2, ch = (H - headH - gap) / 2;
    if (cw < 40 || ch < 30) return ctx.empty('판이 너무 작음');
    const vs = ctx.fs(ctx.clamp(Math.min(ch * 0.2, cw * 0.1), 22, 40));
    const cell = (i, j) => ({ x: gw + j * (cw + gap), y: headH + i * (ch + gap), w: cw, h: ch });

    // 보수 순위 → 명도 단계(높을수록 짙음)
    const rankStep = (k, v) => {
      if (!Number.isFinite(v)) return 4;
      const vals = [];
      P.forEach((r) => r.forEach((c) => { if (Number.isFinite(c[k])) vals.push(c[k]); }));
      const higher = new Set(vals.filter((x) => x > v)).size;
      return Math.min(4, higher);
    };
    const valText = (v, size, maxW) => {
      if (!Number.isFinite(v)) return '–';
      let t = ctx.fmt(v, { unit: false, digits: 1 });
      if (ctx.measure(t, { size, cls: 'viz-in-value', weight: 700 }) > maxW) t = ctx.fmt(v, { unit: false, format: 'compact' });
      return t;
    };

    const tris = [], vals = [], heads = [], arrows = [];
    let face = null, res = null;
    const pad = ctx.clamp(Math.min(cw, ch) * 0.1, 8, 22);

    [0, 1].forEach((i) => [0, 1].forEach((j) => {
      const c = cell(i, j), pr = P[i][j];
      if (i === eq[0] && j === eq[1]) {
        face = ctx.focusFill(ctx.svg, { ...c, r: Math.max(rad, 6) }, { dir: 'y' });
        const pair = `${valText(pr[0], vs, c.w)} · ${valText(pr[1], vs, c.w)}`;
        const base = { box: c, value: pair, unit: d.unit ? String(d.unit) : '', on: face, out: 'none', align: 'bl' };
        const lab = d.focusLabel ? String(d.focusLabel) : '균형';
        res = ctx.numberIn(ctx.svg, { ...base, label: lab, sub: `${pA} · ${pB} 순`, min: ctx.fs(28), kind: 'diagram' });
        if (!res.g) res = ctx.numberIn(ctx.svg, { ...base, min: ctx.fs(18), kind: 'diagram' });
        return;
      }
      const g = ctx.el('g');
      const kA = rankStep(0, pr[0]), kB = rankStep(1, pr[1]);
      const cr = Math.max(rad, 6);
      // 흰 칸 + 가는 테, 대각선(왼쪽 위 → 오른쪽 아래)으로 나눈 두 삼각을 옅은 톤으로. 아래 삼각 = A, 위 삼각 = B
      const cid = 'po-clip-' + i + j;
      const cp = ctx.el('clipPath', { id: cid }, g);
      ctx.el('rect', { x: c.x, y: c.y, width: c.w, height: c.h, rx: cr }, cp);
      ctx.el('rect', { class: 'viz-box', x: c.x, y: c.y, width: c.w, height: c.h, rx: cr }, g);
      const tg = ctx.el('g', { 'clip-path': `url(#${cid})` }, g);
      ctx.el('path', { class: 'po-t' + kA, d: `M${c.x} ${c.y}L${c.x + c.w} ${c.y + c.h}L${c.x} ${c.y + c.h}Z` }, tg);
      ctx.el('path', { class: 'po-t' + kB, d: `M${c.x} ${c.y}L${c.x + c.w} ${c.y}L${c.x + c.w} ${c.y + c.h}Z` }, tg);
      ctx.el('line', { class: 'viz-hair', x1: c.x, y1: c.y, x2: c.x + c.w, y2: c.y + c.h }, tg);
      ctx.el('rect', { class: 'viz-hair', x: c.x + 0.5, y: c.y + 0.5, width: c.w - 1, height: c.h - 1, rx: cr }, g);
      if (better && i === better[0] && j === better[1]) {
        const o = gap * 0.2;
        ctx.el('rect', { class: 'po-better', x: c.x - o, y: c.y - o, width: c.w + o * 2, height: c.h + o * 2, rx: cr + o }, g);
      }
      tris.push(g);
      // 삼각 안 이름·값: 아래 삼각은 왼쪽 아래 모서리, 위 삼각은 오른쪽 위 모서리. 대각선을 넘지 않는 크기로
      const put = (k, step, who) => {
        const v = pr[k];
        for (let size = vs; size >= ctx.fs(14); size -= 2) {
          const tg = ctx.fs(Math.max(14, size * 0.6));
          const t = valText(v, size, c.w * 0.5);
          const tw = ctx.measure(t, { size, cls: 'viz-in-value', weight: 700 });
          const gw2 = ctx.measure(who, { size: tg, cls: 'viz-in-label' });
          const w = Math.max(tw, gw2), hgt = size * 0.9 + tg * 1.3;
          // 아래 삼각: 글자 상자 오른쪽 위 모서리가 대각선 아래
          const fits = ch - pad - hgt > (pad + w + 4) * ch / cw;
          if (!fits) continue;
          const on = k === 0 ? 'po-val' : 'po-val';
          const gg = ctx.el('g');
          if (k === 0) {
            const x = c.x + pad, yb = c.y + c.h - pad;
            ctx.text(gg, t, { x, y: yb, size, cls: 'viz-in-value ' + on, weight: 700, baseline: 'alphabetic', keep: false });
            ctx.text(gg, who, { x, y: yb - size * 0.9 - tg * 0.35, size: tg, cls: 'viz-tick', baseline: 'alphabetic', keep: false });
          } else {
            const x = c.x + c.w - pad, yt = c.y + pad;
            ctx.text(gg, who, { x, y: yt + tg * 0.9, size: tg, cls: 'viz-tick', anchor: 'end', baseline: 'alphabetic', keep: false });
            ctx.text(gg, t, { x, y: yt + tg * 1.3 + size * 0.85, size, cls: 'viz-in-value ' + on, anchor: 'end', weight: 700, baseline: 'alphabetic', keep: false });
          }
          vals.push(gg);
          return;
        }
      };
      put(0, kA, ctx.clip(pA, c.w * 0.42, { size: ts, cls: 'viz-in-label' }));
      put(1, kB, ctx.clip(pB, c.w * 0.42, { size: ts, cls: 'viz-in-label' }));
    }));

    // 칸 사이 삼각 표시: 열마다 A가 고를 쪽(세로 틈, 칸 왼쪽 1/4), 행마다 B가 고를 쪽(가로 틈, 칸 위 1/4)
    const tri = (cx, cy, dir, intoEq) => {
      // 틈을 가로지르는 짧은 남색 선 + 촉. 균형 칸으로 들어오는 것만 강조 그라디언트
      const L = gap * 0.42, v = dir === 'down' || dir === 'up', sg = dir === 'down' || dir === 'right' ? 1 : -1;
      const x1 = v ? cx : cx - sg * L, y1 = v ? cy - sg * L : cy, x2 = v ? cx : cx + sg * L, y2 = v ? cy + sg * L : cy;
      const g = ctx.el('g');
      const size = ctx.clamp(gap * 0.36, 9, 15);
      const stroke = intoEq ? ctx.focusStroke({ x1, y1, x2, y2 }) : null;
      const ln = ctx.el('line', { class: 'viz-pipe r2', x1, y1, x2: x2 - (v ? 0 : sg * size * 0.7), y2: y2 - (v ? sg * size * 0.7 : 0) }, g);
      ln.style.strokeWidth = '2px';
      if (stroke) ln.style.stroke = stroke;
      ctx.arrowHead(g, { x: x2, y: y2, dir, size, cls: intoEq ? 'viz-arrow is-focus' : 'viz-arrow', fill: stroke || undefined });
      ctx.el('circle', { class: 'po-tail', cx: x1, cy: y1, r: 2.6 }, g);
      arrows.push(g);
    };
    [0, 1].forEach((j) => {
      const a0 = P[0][j][0], a1 = P[1][j][0];
      if (!(Number.isFinite(a0) && Number.isFinite(a1)) || a0 === a1) return;
      const to = a1 > a0 ? 1 : 0, c = cell(0, j);
      tri(c.x + c.w * 0.22, headH + ch + gap / 2, to ? 'down' : 'up', to === eq[0] && j === eq[1]);
    });
    [0, 1].forEach((i) => {
      const b0 = P[i][0][1], b1 = P[i][1][1];
      if (!(Number.isFinite(b0) && Number.isFinite(b1)) || b0 === b1) return;
      const to = b1 > b0 ? 1 : 0, c = cell(i, 0);
      tri(gw + cw + gap / 2, c.y + c.h * 0.24, to ? 'right' : 'left', i === eq[0] && to === eq[1]);
    });

    // 머리: 위는 B 전략(이름 꼬리표 + 전략), 왼쪽은 A 전략
    [0, 1].forEach((j) => {
      const c = cell(0, j), f = j === eq[1], g = ctx.el('g');
      const tw = tagW(pB) + ts * 0.6;
      ctx.text(g, pB, { x: c.x, y: headH * 0.42, size: ts, cls: 'viz-tick', maxW: c.w * 0.4, keep: false });
      ctx.text(g, names.B[j], { x: c.x + Math.min(tw, c.w * 0.42), y: headH * 0.42, size: hs, cls: f ? 'viz-label is-focus' : 'viz-label', weight: 700, maxW: c.w - Math.min(tw, c.w * 0.42), keep: false });
      heads.push(g);
    });
    [0, 1].forEach((i) => {
      const c = cell(i, 0), f = i === eq[0], g = ctx.el('g');
      const x = gw - fs * 0.8, two = c.h >= ts * 1.5 + hs * 1.25 * 2 + 4;
      const nc = f ? 'viz-label is-focus' : 'viz-label';
      if (two) {
        ctx.text(g, pA, { x, y: c.y + ts * 0.7, size: ts, cls: 'viz-tick', anchor: 'end', maxW: gw - fs, keep: false });
        ctx.text(g, names.A[i], { x, y: c.y + ts * 1.5 + hs * 0.95, size: hs, cls: nc, anchor: 'end', weight: 700, maxW: gw - fs, lines: 2, baseline: 'alphabetic', keep: false });
      } else ctx.text(g, names.A[i], { x, y: c.y + c.h / 2, size: hs, cls: nc, anchor: 'end', weight: 700, maxW: gw - fs, keep: false });
      heads.push(g);
    });

    const t1 = ctx.enter(tris, { kind: 'fade', delay: 0, stagger: 90, duration: 420 });
    const t2 = ctx.enter(face, { kind: 'fade', delay: t1 - 150, duration: 560 });
    ctx.enter(res && res.g, { kind: 'fade', dy: 8, delay: t2 - 200, duration: 420 });
    ctx.enter(arrows, { kind: 'fade', delay: t1 - 100, stagger: 120, duration: 360 });
    ctx.enter([...vals, ...heads], { kind: 'fade', delay: 120, duration: 400 });
  }
});
