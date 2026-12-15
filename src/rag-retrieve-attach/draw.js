/* RAG 뽑아 붙이기(정밀 표식): 문서 조각을 점 더미로 깔고(질문에서 가까울수록 유사도가 높음, 질문 = 오른쪽 열의 왼쪽 끝)
   상위 k개만 흰 고리 점과 강조 그라디언트 선으로 오른쪽 열까지 이어 붙임. 오른쪽 열: 위 질문 상자(흰 면 + 가는 테),
   붙은 조각 줄(흰 면 + 가는 테, 조각 글은 두 줄까지 줄바꿈, 오른쪽 유사도), 조각 줄을 왼쪽에서 묶는 강조 줄기와
   그 아래 이어 붙은 받침 면 = 강조 표식 하나. 받침 안에 붙인 조각 수. 맨 아래 답 상자. 킷 v1.4 */
VIZ.define({
  fields: { question: 'text?', answer: 'text?', k: 'num?' },
  schema: { rows: { min: 1, max: 600, row: { sim: 'num', label: 'text?', doc: 'text?' } } },
  draw(ctx, d) {
    const { W, H } = ctx;
    const rows = d.rows, N = rows.length;
    if (!N) return ctx.empty('문서 조각이 없음');
    const fs = ctx.fs(ctx.narrow ? 14 : 16), ts = ctx.fs(14);
    const k = Math.max(1, Math.min(5, N, Math.round(isFinite(d.k) ? d.k : 3)));

    // 유사도 순위(같으면 앞 행 먼저)
    const idx = rows.map((r, i) => i).sort((a, b) => (rows[b].sim - rows[a].sim) || a - b);
    const picked = idx.slice(0, k);

    // 오른쪽 열 폭과 줄기
    const colW = ctx.narrow ? ctx.clamp(W * 0.56, 180, 440) : ctx.clamp(W * 0.5, 280, 600);
    const colX = W - colW;
    const stemW = ctx.clamp(fs * 0.62, 8, 12);
    const sx = colX + stemW + ctx.clamp(fs * 0.45, 5, 9);     // 조각 줄 왼쪽
    const sw = W - sx;
    const pad = ctx.clamp(fs * 0.75, 8, 14);
    const gapY = ctx.clamp(H * 0.028, 6, 14);

    // 붙은 조각 줄: 글 두 줄까지, 오른쪽 유사도
    const vfs = ts;
    const strips = picked.map((i) => {
      const r = rows[i];
      const v = ctx.fmt(r.sim, { format: 'number', digits: 2, unit: false });
      const vw = ctx.measure(v, { size: vfs, cls: 'viz-value viz-mono' });
      const lab = r.label || r.doc || `조각 ${i + 1}`;
      const mw = sw - pad * 2.2 - vw;
      let lines = ctx.wrap(lab, mw, { size: fs, cls: 'viz-label is-focus' }, 1);
      if (lines.some((l) => /…$/.test(l))) lines = ctx.wrap(lab, mw, { size: fs, cls: 'viz-label is-focus' }, 2);
      return { i, v, vw, lab, mw, lines };
    });
    const lh = fs * 1.28;
    const stripH = (s) => s.lines.length * lh + pad * 1.1;
    const sGap = ctx.clamp(fs * 0.4, 4, 8);
    const stripsH = strips.reduce((a, s) => a + stripH(s), 0) + (k - 1) * sGap;

    // 받침(숫자) 높이, 질문·답 높이: 모자라면 답 → 질문 순으로 뺌
    const plinthH = ctx.clamp(H * 0.27, ctx.fs(28) * 1.3 + pad * 2, 136);
    const qs = ctx.fs(ctx.narrow ? 15 : 17);
    const qLines = d.question ? ctx.wrap(d.question, colW - pad * 2, { size: qs, cls: 'viz-label is-focus' }, 2) : [];
    const qH = qLines.length ? ts * 1.35 + qLines.length * qs * 1.3 + pad * 1.2 : 0;
    const as = ctx.fs(ctx.narrow ? 14 : 16);
    const ansLines = d.answer ? ctx.wrap(d.answer, colW - pad * 2, { size: as, cls: 'viz-label is-focus' }, 3) : [];
    const ansH = ansLines.length ? ts * 1.35 + ansLines.length * as * 1.32 + pad * 1.2 : 0;
    const need = stripsH + gapY * 0.6 + plinthH;
    const showQ = qH > 0 && need + qH + gapY <= H;
    const showA = ansH > 0 && need + (showQ ? qH + gapY : 0) + ansH + gapY <= H;
    const used = need + (showQ ? qH + gapY : 0) + (showA ? ansH + gapY : 0);
    // 남는 높이는 질문·조각·받침·답 사이에 고르게
    const slack = Math.max(0, H - used);
    const gaps = 1 + (showQ ? 1 : 0) + (showA ? 1 : 0);
    const extra = Math.min(slack / gaps, H * 0.06);
    let y = Math.max(0, (H - used - extra * (gaps - 1)) / 2);
    const late = [];
    const qBox = showQ ? { x: colX, y, w: colW, h: qH } : null;
    if (showQ) y += qH + gapY + extra;
    const sy0 = y;
    strips.forEach((s) => { s.y = y; s.h = stripH(s); y += s.h + sGap; });
    y = sy0 + stripsH + gapY * 0.6;
    const plinth = { x: colX, y, w: colW, h: plinthH };
    y += plinthH + gapY + extra;
    const aBox = showA ? { x: colX, y, w: colW, h: ansH } : null;
    const hubY = sy0 + stripsH / 2;

    // 점 더미: 질문 자리(오른쪽 열 왼쪽 끝, 조각 줄 가운데)에서 반타원, 순위가 높을수록 가깝게
    const hx = colX, hy = ctx.clamp(hubY, H * 0.3, H * 0.7);
    const gapX = ctx.clamp(W * 0.04, 14, 48);
    const Rx = colX - gapX * 0.4, RyUp = hy - ts * 1.6, RyDn = H - hy - 4, Ry = (RyUp + RyDn) / 2;
    const ryOf = (a) => (Math.sin(a) < 0 ? RyUp : RyDn);
    const tPick = (j) => 0.12 + j * 0.07, tRest = tPick(k - 1) + 0.05;
    const dotR = ctx.clamp(Math.sqrt((Rx * Ry * Math.PI / 2) / N) * 0.22, 1.5, 4.2);
    const hash = (n) => { let h = (n + 1) * 2654435761 >>> 0; h ^= h >>> 15; h = Math.imul(h, 2246822507) >>> 0; h ^= h >>> 13; return (h >>> 0) / 4294967296; };
    const pos = (rank) => {
      const t = ctx.clamp(tRest + (1 - tRest) * Math.sqrt((rank - k + 0.5) / Math.max(1, N - k)) + (hash(rank * 3 + 1) - 0.5) * 0.06, tRest, 1);
      const u = hash(rank * 3 + 2), pDn = RyDn / (RyUp + RyDn);
      const a = u < pDn ? Math.PI / 2 + 0.1 + (u / pDn) * (Math.PI / 2 - 0.1) : Math.PI + ((u - pDn) / (1 - pDn)) * (Math.PI / 2 - 0.1);
      return [hx + Math.cos(a) * Rx * t - gapX * 0.6, hy + Math.sin(a) * ryOf(a) * t];
    };
    // 가까운 점일수록 짙은 남색, 먼 점은 옅은 고리
    const dots = ctx.el('g');
    idx.forEach((i, r) => {
      if (r < k) return;
      const [x, yy] = pos(r);
      const q = (r - k) / Math.max(1, N - k);
      const c = ctx.el('circle', { class: q < 0.12 ? 'viz-core' : 'viz-node', cx: x, cy: yy, r: dotR }, dots);
      if (q >= 0.12) { c.style.strokeWidth = '1px'; c.style.stroke = q < 0.45 ? 'var(--ink-ramp-3)' : 'var(--ink-ramp-4)'; }
    });

    // 뽑힌 조각: 질문 곁 흰 고리 + 남색 심, 줄기까지 강조 그라디언트 선(굵기 = 유사도)
    const pr = Math.max(dotR * 2.1, 5.5);
    const pickPos = picked.map((i, j) => {
      const t = tPick(j), a = Math.PI + ((k - 1) / 2 - j) * 0.95;
      return [hx + Math.cos(a) * Rx * t - gapX * 0.6, hy + Math.sin(a) * ryOf(a) * t];
    });
    const simMax = Math.max(...picked.map((i) => rows[i].sim)), simMin = Math.min(...rows.map((r) => r.sim));
    const links = [], marks = [];
    strips.forEach((s, j) => {
      const [x, yy] = pickPos[j], ty = s.y + s.h / 2;
      const w = 1.6 + 2.4 * ctx.clamp(ctx.div(rows[s.i].sim - simMin, simMax - simMin, 1), 0, 1);
      const mx = (x + colX) / 2;
      const p = ctx.el('path', { class: 'viz-pipe', d: `M${x + pr} ${yy}C${mx} ${yy} ${mx} ${ty} ${colX + 1} ${ty}` });
      p.style.strokeWidth = w + 'px';
      p.style.stroke = ctx.focusStroke({ x1: x, y1: yy, x2: colX, y2: ty });
      links.push(p);
      const g = ctx.el('g');
      ctx.el('circle', { class: 'viz-node', cx: x, cy: yy, r: pr }, g);
      ctx.el('circle', { class: 'viz-core', cx: x, cy: yy, r: pr * 0.42 }, g);
      marks.push(g);
    });

    // 강조 표식: 조각 줄을 묶는 줄기 + 받침 면
    const face = ctx.focusFill(ctx.svg, { stem: { x: colX, y: sy0, w: stemW, h: plinth.y - sy0 }, plinth, side: 'bottom', r: 14, fillet: 10 }, { dir: 'y' });
    const joins = strips.map((s) => ctx.el('circle', { class: 'viz-on-dot', cx: colX + stemW / 2, cy: s.y + s.h / 2, r: Math.max(2, stemW * 0.22) }));

    // 질문 상자
    if (qBox) {
      const g = ctx.el('g');
      ctx.el('rect', { class: 'viz-box', x: qBox.x + 0.5, y: qBox.y + 0.5, width: qBox.w - 1, height: qBox.h - 1, rx: 12 }, g);
      ctx.text(g, '질문', { x: qBox.x + pad, y: qBox.y + pad * 0.6 + ts * 0.62, size: ts, cls: 'viz-tick', keep: false });
      qLines.forEach((s, j) => ctx.text(g, s, { x: qBox.x + pad, y: qBox.y + pad * 0.6 + ts * 1.35 + qs * (0.62 + 1.3 * j), size: qs, cls: 'viz-label is-focus', weight: 650, keep: false }));
      late.push(g);
    }
    // 붙은 조각 줄
    const inner = [];
    strips.forEach((s) => {
      const g = ctx.el('g');
      ctx.el('rect', { class: 'viz-box', x: sx + 0.5, y: s.y + 0.5, width: sw - 1, height: s.h - 1, rx: 8 }, g);
      const ty0 = s.y + s.h / 2 - (s.lines.length - 1) * lh / 2;
      s.lines.forEach((l, j) => ctx.text(g, l, { x: sx + pad, y: ty0 + j * lh, size: fs, cls: 'viz-label is-focus', keep: false }));
      ctx.text(g, s.v, { x: W - pad, y: s.y + s.h / 2, size: vfs, cls: 'viz-value viz-mono', anchor: 'end', keep: false });
      inner.push(g);
    });
    // 받침 안 숫자
    const cut = rows[picked[picked.length - 1]].sim;
    const nb = { x: plinth.x, y: plinth.y, w: plinth.w, h: plinth.h };
    const base = { box: nb, value: k, unit: '조각', label: '질문 옆에 붙인 근거', sub: `유사도 ${ctx.fmt(cut, { format: 'number', digits: 2, unit: false })} 이상`, on: face, out: 'none', align: 'bl', min: ctx.fs(26), digits: 0, kind: 'diagram' };
    let res = ctx.numberIn(ctx.svg, base);
    if (!res.g) res = ctx.numberIn(ctx.svg, { ...base, sub: undefined, min: ctx.fs(20) });

    // 답 상자
    if (aBox) {
      const g = ctx.el('g');
      ctx.el('rect', { class: 'viz-box is-lift', x: aBox.x + 0.5, y: aBox.y + 0.5, width: aBox.w - 1, height: aBox.h - 1, rx: 12 }, g);
      ctx.text(g, '답', { x: aBox.x + pad, y: aBox.y + pad * 0.6 + ts * 0.62, size: ts, cls: 'viz-tick', keep: false });
      ansLines.forEach((s, j) => ctx.text(g, s, { x: aBox.x + pad, y: aBox.y + pad * 0.6 + ts * 1.35 + as * (0.62 + 1.32 * j), size: as, cls: 'viz-label is-focus', weight: 600, keep: false }));
      late.push(g);
    }

    // 점 더미 이름(왼쪽 위): 무엇이 점인지
    const pileLab = `문서 조각 ${ctx.fmt(N, { format: 'number', unit: false })}개`;
    const pl = ctx.text(ctx.svg, pileLab, { x: 0, y: ts * 0.7, size: ts, cls: 'viz-tick', keep: false });
    const more = ctx.moreText('rows');
    if (more) ctx.text(ctx.svg, more, { x: 0, y: H - ts * 0.6, size: ts, cls: 'viz-tick', keep: false });

    // 등장: 점 더미 → 강조 표식 → 숫자 → 선이 하나씩 붙음 → 조각 줄 → 질문·답
    const t0 = ctx.enter([dots, pl], { kind: 'fade', delay: 60, duration: 420 });
    const t1 = ctx.enter(face, { kind: 'fade', delay: 200, duration: 460 });
    ctx.enter(res && res.g, { kind: 'fade', dy: 8, delay: t1 - 200, duration: 320 });
    ctx.enter(marks, { kind: 'fade', delay: Math.max(t0, t1) - 300, stagger: 120, duration: 260 });
    const t2 = ctx.enter(links, { kind: 'draw', delay: Math.max(t0, t1) - 200, stagger: 120, duration: 420 });
    ctx.enter([...joins, ...inner], { kind: 'fade', delay: t2 - 300, stagger: 60, duration: 300 });
    ctx.enter(late, { kind: 'fade', delay: t2 - 100, duration: 320 });
  }
});
