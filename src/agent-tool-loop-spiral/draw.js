/* 에이전트 도구 순환 나선(정밀 표식): 질문에서 출발한 남색 선이 바퀴마다 한 칸씩 바깥으로 감기는 트랙 나선(위 곧은 길 = 도구 호출, 아래 곧은 길 = 결과).
   바퀴 수가 감긴 길이로, 바퀴마다 쓴 토큰이 선 굵기·짙기로 보임(앞 바퀴 옅고 가늘게, 뒤 바퀴 짙고 굵게). 판 높이를 다 쓰도록 세로 간격을 가로와 따로 둠.
   답이 나온 마지막 바퀴는 위 길을 따라 밖으로 빠져나가 강조 그라디언트 선으로 답 면에 들어가고, 그 면 안에 답까지 쌓인 토큰 합. 킷 v1.4 */
VIZ.define({
  fields: { question: 'text?', answer: 'text?' },
  schema: { rows: { min: 1, max: 8, row: { tool: 'text', tokens: 'num+', result: 'text?', think: 'text?' } } },
  draw(ctx, d) {
    const { W, H } = ctx;
    const rows = d.rows, n = rows.length;
    if (!n) return ctx.empty('바퀴가 없음');
    const fs = ctx.fs(16), ts = ctx.fs(14);
    const unit = d.unit === undefined ? '토큰' : d.unit;

    // 판 나누기: 왼쪽 나선, 오른쪽 답 판
    const panelW = ctx.narrow ? ctx.clamp(W * 0.33, 150, 340) : ctx.clamp(W * 0.34, 220, 460);
    const px = W - panelW, gapX = ctx.clamp(W * 0.05, 16, 64);
    const coilW = px - gapX;
    const k = W < 600 ? 0.6 : 0.85;  // 가운데 빈 칸(질문 자리) 반지름 = 바퀴 간격 × k
    // 곧은 길 길이는 도구 이름이 들어갈 만큼(넓은 판은 토큰 값까지)
    const nameMax = Math.max(...rows.map((r) => ctx.measure(r.tool, { size: fs, cls: 'viz-label', weight: 600 })));
    const valMax = Math.max(...rows.map((r) => ctx.measure(ctx.fmt(isFinite(r.tokens) ? r.tokens : 0, { format: 'compact', unit: false }), { size: ts, cls: 'viz-value viz-mono' })));
    const tight = W < 600;
    const resMax = tight ? 0 : Math.max(0, ...rows.map((r) => (r.result ? ctx.measure(r.result, { size: ts, cls: 'viz-tick' }) : 0)));
    const Lneed = ctx.clamp(Math.max(nameMax + fs * 1.6 + (tight ? 0 : valMax + fs * 1.2), resMax + fs * 0.8), W * 0.1, coilW * 0.46);
    // s = 세로 간격(띠 높이), sx = 가로 간격. 세로는 판 높이를 다 쓰고 가로는 폭이 허락하는 만큼
    const s = Math.max(4, (H - 6) / (2 * (k + n) + 0.8));
    const sx = Math.max(3, Math.min(s, (coilW - Lneed) / (2 * (k + n))));
    const Lmin = Lneed;
    const swMax = ctx.clamp(s * 0.16, 2.2, 7), swMin = Math.max(1.2, swMax * 0.25);
    const tok = rows.map((r) => (isFinite(r.tokens) ? r.tokens : 0));
    const tokMax = Math.max(...tok, 0);
    const swOf = (v) => swMin + (swMax - swMin) * Math.sqrt(ctx.div(v, tokMax, 0));
    const sw = tok.map(swOf);
    const rs = k * s, Rend = rs + n * s, ax = sx / s, RendX = Rend * ax;
    const L = Math.max(Lmin * 0.6, Math.min(coilW - 2 * RendX, Math.max(Lneed, RendX * 1.7)));
    const used = 2 * Rend + s / 2 + swMax + 4;
    const xL = RendX + swMax / 2 + 1, xR = xL + L;
    const cy = Math.max(0, (H - used) / 2) + swMax / 2 + 2 + Rend;
    const rOf = (i) => rs + i * s;

    // 바퀴 한 개 경로: 위 길(왼→오) → 오른쪽 반원(반지름 r→r+s/2) → 아래 길(오→왼) → 왼쪽 반원(r+s/2→r+s)
    const arc = (cx0, a0, a1, r0, r1, pts) => {
      const m = 20;
      for (let j = 1; j <= m; j++) {
        const t = j / m, a = a0 + (a1 - a0) * t, rr = r0 + (r1 - r0) * t;
        pts.push([cx0 + rr * ax * Math.cos(a), cy + rr * Math.sin(a)]);
      }
    };
    const roundPts = (i) => {
      const r = rOf(i), pts = [[xL, cy - r], [xR, cy - r]];
      arc(xR, -Math.PI / 2, Math.PI / 2, r, r + s / 2, pts);
      pts.push([xL, cy + r + s / 2]);
      arc(xL, Math.PI / 2, Math.PI * 1.5, r + s / 2, r + s, pts);
      return pts;
    };
    const toD = (pts) => 'M' + pts.map((p) => p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join('L');

    const loops = [];
    const gLoops = ctx.el('g');
    rows.forEach((r, i) => {
      // 앞 바퀴일수록 옅게(남색 잉크 4 → 1)
      const st = n === 1 ? 1 : Math.round(4 - 3 * (i / (n - 1)));
      const p = ctx.el('path', { class: 'viz-pipe r' + st, d: toD(roundPts(i)) }, gLoops);
      p.style.strokeWidth = sw[i] + 'px';
      loops.push(p);
    });

    // 출구 선: 마지막 바퀴가 끝난 자리(바깥 위 길)에서 곧게 나가 답 판으로
    const ph = ctx.clamp(H * 0.52, Math.min(H, fs * 7), H), py = ctx.clamp(cy - ph / 2, 0, H - ph);
    const yE = cy - Rend, xS = Math.min(xR + RendX * 0.72, px - gapX * 0.4), entryY = py + ph * 0.3;
    const exitD = `M${xL} ${yE}H${xS}C${xS + (px - xS) * 0.62} ${yE} ${px - (px - xS) * 0.3} ${entryY} ${px + 2} ${entryY}`;
    const exit = ctx.el('path', { class: 'viz-pipe', d: exitD });
    exit.style.strokeWidth = Math.max(sw[n - 1], 3) + 'px';
    exit.style.stroke = ctx.focusStroke({ x1: xL, y1: yE, x2: px, y2: entryY });

    // 도구를 부른 자리(바퀴 시작점)
    const gDots = ctx.el('g');
    rows.forEach((r, i) => {
      const rr = Math.max(4, sw[i] * 0.5 + 3);
      ctx.el('circle', { class: 'viz-node', cx: xL, cy: cy - rOf(i), r: rr }, gDots);
      ctx.el('circle', { class: 'viz-core', cx: xL, cy: cy - rOf(i), r: rr * 0.42 }, gDots);
    });
    const gLabs = ctx.el('g');

    // 띠 글자: 위 띠 = 도구 이름 + 토큰, 아래 띠 = 결과. 띠에 안 들어가면 그 줄은 뺌
    const labs = [];
    const th = (z) => z * 1.05;
    const nextSw = (i) => (i < n - 1 ? sw[i + 1] : Math.max(sw[n - 1], 3));
    const dotR = (i) => Math.max(4, sw[i] * 0.5 + 3);
    // 이름 자리: 'band' = 위 길 바로 위 띠, 'line' = 띠가 좁으면 길 위에 바탕색 테를 둘러 얹음, 둘 다 안 되면 뺌(모든 바퀴 같은 방식)
    const bandFree = Math.min(...rows.map((r, i) => s - sw[i] / 2 - nextSw(i) / 2 - 2));
    const lineOk = s >= th(fs) + 2 && s >= th(fs) / 2 + swMax / 2 + 3;
    const mode = bandFree >= th(fs) ? 'band' : lineOk ? 'line' : '';
    rows.forEach((r, i) => {
      if (!mode) return;
      const x0 = xL + dotR(i) + fs * 0.4, room = xR - x0;
      const y = mode === 'band' ? cy - rOf(i) - sw[i] / 2 - 2 - (s - sw[i] / 2 - nextSw(i) / 2 - 2) / 2 : cy - rOf(i);
      const v = ctx.fmt(tok[i], { format: 'compact', unit: false });
      const vw = ctx.measure(v, { size: ts, cls: 'viz-value' });
      const nw = ctx.measure(r.tool, { size: fs, cls: 'viz-label', weight: 600 });
      const showV = mode === 'band' && nw + vw + fs * 1.2 <= room;
      // 길 위에 얹을 때는 바퀴마다 왼쪽·오른쪽을 번갈아 써서 위아래 이름이 붙지 않게 함
      const alt = mode === 'line' && i % 2 === 1;
      const t = ctx.text(gLabs, r.tool, { x: alt ? xR - fs * 0.2 : x0, y, size: fs, cls: 'viz-label is-focus', weight: 600, anchor: alt ? 'end' : 'start', maxW: showV ? room - vw - fs : room, keep: false });
      if (mode === 'line') { t.style.stroke = 'var(--bg)'; t.style.strokeWidth = '6px'; t.style.paintOrder = 'stroke'; t.style.strokeLinejoin = 'round'; }
      labs.push(t);
      if (showV) labs.push(ctx.text(gLabs, v, { x: xR, y, size: ts, cls: 'viz-value viz-mono', anchor: 'end', value: tok[i], keep: false }));
    });
    // 아래 띠: 결과. 모든 결과가 통째로 들어갈 때만
    const belowOf = (i) => (i < n - 1 ? s - sw[i] / 2 - sw[i + 1] / 2 - 2 : H - (cy + rOf(i) + s / 2 + sw[i] / 2) - 2);
    const resOk = rows.every((r, i) => !r.result || (belowOf(i) >= th(ts) && ctx.measure(r.result, { size: ts, cls: 'viz-tick' }) <= L - fs * 0.4));
    if (mode === 'band' && resOk) rows.forEach((r, i) => {
      if (!r.result) return;
      const y = cy + rOf(i) + s / 2 + sw[i] / 2 + 2 + Math.min(belowOf(i), s - sw[i] / 2 - nextSw(i) / 2 - 2) / 2;
      labs.push(ctx.text(gLabs, r.result, { x: xL + fs * 0.2, y, size: ts, cls: 'viz-tick', maxW: L - fs * 0.4, keep: false }));
    });

    // 가운데 빈 칸: 질문
    if (d.question) {
      const top = cy - rs + sw[0] / 2 + 2 + (mode === 'line' ? fs * 0.6 : 0), bot = cy + rs + s / 2 - sw[0] / 2 - 2;
      const qw = L + rs * ax * 0.6;
      const ql = ctx.wrap(d.question, qw, { size: fs, cls: 'viz-label', weight: 600 }, 2);
      if (!ql.some((l) => /…$/.test(l)) && bot - top >= ql.length * fs * 1.25) {
        ql.forEach((l, j) => labs.push(ctx.text(gLabs, l, { x: xL + fs * 0.2, y: (top + bot) / 2 + (j - (ql.length - 1) / 2) * fs * 1.25, size: fs, cls: 'viz-label', weight: 600, maxW: qw, keep: false })));
      }
    }

    // 답 판(강조 면): 위에 답 문장, 아래에 답까지 쌓인 토큰 합
    const box = { x: px, y: py, w: panelW, h: ph };
    const face = ctx.focusFill(ctx.svg, { ...box, r: 14 }, { dir: 'x' });
    const pad = ctx.clamp(Math.min(box.w, box.h) * 0.09, 10, 30);
    const inner = [];
    let ansH = 0;
    const as = ctx.fs(ctx.narrow ? 16 : 18);
    if (d.answer) {
      const lines = ctx.wrap(d.answer, box.w - pad * 2, { size: as, cls: 'viz-in-name' }, 2);
      const need = pad + ts * 1.5 + lines.length * as * 1.3;
      if (box.h - need >= ctx.fs(36) * 1.25 + pad) {
        inner.push(ctx.text(ctx.svg, '답', { x: box.x + pad, y: box.y + pad + ts * 0.6, size: ts, cls: 'viz-in-sub ' + ctx.onClass(face, box.x + pad, box.y + pad), keep: false }));
        lines.forEach((ln, j) => inner.push(ctx.text(ctx.svg, ln, { x: box.x + pad, y: box.y + pad + ts * 1.5 + as * (0.65 + 1.3 * j), size: as, cls: 'viz-in-name ' + ctx.onClass(face, box.x + pad, box.y + pad), weight: 600, keep: false })));
        ansH = need;
      }
    }
    const total = tok.reduce((a, b) => a + b, 0);
    const nb = { x: box.x, y: box.y + ansH, w: box.w, h: box.h - ansH };
    const res = ctx.numberIn(ctx.svg, { box: nb, value: ctx.fmt(total, { format: 'compact', unit: false }), unit, label: '답까지 쌓인 양', on: face, out: 'none', align: 'bl', min: ctx.fs(28), kind: 'diagram' });

    const more = ctx.moreText('rows');
    if (more) labs.push(ctx.text(gLabs, more, { x: 0, y: H - ts * 0.6, size: ts, cls: 'viz-tick', keep: false }));

    // 등장: 바퀴를 안에서부터 차례로 → 출구 선 → 답 판 → 숫자 → 글자
    ctx.enter(gLoops, { kind: 'fade', delay: 60, duration: 360 });
    const t1 = ctx.enter(exit, { kind: 'draw', delay: 300, duration: 420 });
    const t2 = ctx.enter(face, { kind: 'grow', axis: 'x', delay: t1 - 220, duration: 420 });
    ctx.enter(res && res.g, { kind: 'fade', dy: 8, delay: t2 - 160, duration: 340 });
    ctx.enter(inner, { kind: 'fade', delay: t2 - 200, duration: 340 });
    ctx.enter([gDots, gLabs], { kind: 'fade', delay: 260, duration: 320 });
  }
});
