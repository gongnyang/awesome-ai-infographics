/* 텐서 모양 흐름: 단계마다 세로 칸 하나. 위 줄은 토큰마다 한 줄(흰 토큰 칩 → 가는 벡터 캡슐 → 얇은 층 12장을 지나는 남색 선 → 점수 캡슐),
   아래 줄은 단계마다 모양 칩 [1, 6, 768]. 강조 단계(기본 마지막) 아래에만 강조 표식이 있고 그 안에 마지막 차원(칸 수)을 크게.
   강조 단계로 들어가는 선만 그라디언트. 캡슐 길이는 칸 수의 로그로 늘려 칸 수에 비례하지 않음. 킷 v1.4 정밀 표식 */
VIZ.define({
  schema: { stages: { min: 1, max: 6, row: { name: 'text', shape: 'list' } } },
  fields: { tokens: 'list?', accent: 'any?' },
  draw(ctx, d) {
    const { W, H } = ctx;
    const val = (x) => {
      const n = typeof x === 'number' ? x : (typeof x === 'string' && x.trim() !== '' ? Number(x) : NaN);
      return Number.isFinite(n) ? n : null;
    };
    const st = d.stages.map((s) => {
      const shape = s.shape.map(val);
      const rep = val(s.repeat);
      const last = shape.length ? shape[shape.length - 1] : null;
      const kind = rep !== null && rep > 1 ? 'repeat' : shape.length <= 2 ? 'tokens' : 'vec';
      const seq = shape.length >= 2 ? shape[1] : shape[0];
      return { name: s.name, en: typeof s.en === 'string' ? s.en : '', shape, last, kind, rep, seq };
    });
    const n = st.length;
    let fi = n - 1;
    const ac = d.accent;
    if (typeof ac === 'number' && Number.isInteger(ac)) fi = ac < 0 ? n + ac : ac;
    else if (typeof ac === 'string') { const j = st.findIndex((s) => s.name === ac); if (j >= 0) fi = j; }
    if (fi < 0 || fi >= n) fi = n - 1;

    const tokens = Array.isArray(d.tokens) ? d.tokens.map((t) => (t === null || t === undefined || typeof t === 'object' ? '' : String(t))) : [];
    const CAP = ctx.narrow ? 6 : 8;
    const seqMax = Math.max(1, ...st.map((s) => (s.seq !== null ? Math.round(Math.abs(s.seq)) : 0)), Math.min(tokens.length, CAP));
    const R = Math.min(CAP, seqMax);
    const moreRows = seqMax > R ? seqMax - R : 0;
    const shp = (s) => `[${s.shape.map((x) => (x === null ? '?' : ctx.fmt(x, { unit: false, digits: 0, format: 'integer' }).replace(/,/g, ''))).join(', ')}]`;

    // 판 나눔: 머리(이름 + 영어 꼬리표) / 줄 / 모양 띠
    const fs = ctx.fs(15), tagS = ctx.fs(14), hs = ctx.fs(16);
    const rad = Math.min(parseFloat(ctx.css('--mark-radius')) || 0, 10);
    const headH = hs * 1.35 + tagS * 1.5;
    const bandH = Math.min(H * 0.32, 150, (W * H / 6.4) / Math.max(1, W * 0.34));
    const gapY = ctx.clamp(H * 0.03, 6, 16);
    const rowsY = headH + gapY * 0.6, rowsH = H - bandH - gapY - rowsY;
    const rowH = rowsH / R;
    const barH = ctx.clamp(rowH * 0.66, 3, 40);
    const capH = ctx.clamp(barH * 0.42, 3, 16);
    const rowY = (i) => rowsY + rowH * (i + 0.5);

    const weight = (s, i) => (i === fi ? 1.55 : s.kind === 'repeat' ? 0.8 : s.kind === 'tokens' ? 0.85 : 1);
    const colGap = ctx.clamp(W * 0.035, 14, 46);
    const tw = st.reduce((a, s, i) => a + weight(s, i), 0);
    const unit = (W - colGap * (n - 1)) / tw;
    let x = 0;
    const cols = st.map((s, i) => { const w = unit * weight(s, i); const c = { x, w }; x += w + colGap; return c; });
    const maxLog = Math.max(1, ...st.filter((s) => s.kind === 'vec').map((s) => Math.log10(Math.max(1, Math.abs(s.last || 1)))),
      Math.log10(Math.max(1, Math.abs(st[fi].last || 1))));
    const barW = (s, c) => c.w * ctx.clamp(0.42 + 0.58 * Math.log10(Math.max(1, Math.abs(s.last || 1))) / maxLog, 0.42, 1);

    const heads = [], links = [], marks = [], hotMarks = [], layers = [], late = [];
    // 줄마다 왼쪽 끝 → 오른쪽 끝 점들(선 잇기용)
    const ends = st.map(() => []);

    st.forEach((s, i) => {
      const c = cols[i], hot = i === fi;
      // 머리
      const nameLabel = i === 0 && moreRows ? `${s.name} 외 ${moreRows}개` : s.name;
      heads.push(ctx.text(ctx.svg, nameLabel, { x: c.x, y: hs * 0.7, size: hs, cls: hot ? 'viz-label is-focus' : 'viz-label is-focus', maxW: c.w + colGap * 0.6, keep: false }));
      if (s.en) heads.push(ctx.text(ctx.svg, s.en, { x: c.x, y: hs * 1.35 + tagS * 0.7, size: tagS, cls: 'viz-tick', maxW: c.w + colGap * 0.6, keep: false }));

      for (let r = 0; r < R; r++) {
        const y = rowY(r);
        if (s.kind === 'tokens') {
          const g = ctx.el('g');
          ctx.el('rect', { class: 'viz-box', x: c.x, y: y - barH / 2, width: c.w, height: barH, rx: Math.min(8, barH / 2) }, g);
          const label = tokens[r] !== undefined && tokens[r].trim() !== '' ? tokens[r] : `#${r + 1}`;
          const z = Math.max(14, ctx.fs(Math.min(barH * 0.56, 22)));
          if (barH >= z * 1.05) ctx.text(g, label, { x: c.x + Math.min(12, c.w * 0.08), y, size: z, cls: 'viz-mono viz-label is-focus', maxW: c.w - Math.min(16, c.w * 0.12), keep: false });
          marks.push(g);
          ends[i].push([c.x, c.x + c.w]);
        } else if (s.kind === 'vec') {
          const w = barW(s, c);
          const b = ctx.el('rect', { class: 'viz-cap', x: c.x, y: y - capH / 2, width: w, height: capH, rx: capH / 2 });
          if (hot) { b.style.stroke = 'var(--ink-ramp-2)'; b.style.strokeWidth = '1.5px'; hotMarks.push(b); } else marks.push(b);
          ends[i].push([c.x, c.x + w]);
        } else {
          ends[i].push([c.x, c.x + c.w]);
        }
      }
      // 블록 층: 칸 안 세로 막대 rep개(24개까지)
      if (s.kind === 'repeat') {
        const k = Math.min(24, Math.round(s.rep));
        const lw = ctx.clamp(c.w / k * 0.3, 3, 7);
        for (let j = 0; j < k; j++) {
          const lx = c.x + (c.w - lw) * (k === 1 ? 0.5 : j / (k - 1));
          const l = ctx.el('rect', { class: 'viz-cap', x: lx, y: rowsY - barH * 0.2, width: lw, height: rowsH + barH * 0.4, rx: lw / 2 });
          layers.push(l);
        }
      }
    });

    // 줄 잇는 선(블록 층 뒤로 지나감): 단계 i 오른쪽 끝 → 단계 i+1 왼쪽 끝
    const lineLayer = ctx.el('g');
    if (ctx.svg.firstChild) ctx.svg.insertBefore(lineLayer, ctx.svg.firstChild);
    for (let i = 0; i < n - 1; i++) {
      for (let r = 0; r < R; r++) {
        const a = ends[i][r], b = ends[i + 1][r];
        if (!a || !b) continue;
        const ln = ctx.el('line', { class: 'viz-pipe r3', x1: a[1], y1: rowY(r), x2: b[0], y2: rowY(r) }, lineLayer);
        ln.style.strokeWidth = '1.5px';
        if (i + 1 === fi) { ln.style.stroke = ctx.focusStroke({ x1: a[1], y1: 0, x2: b[0], y2: 0 }); ln.style.strokeWidth = '2px'; }
        links.push(ln);
      }
    }
    // 블록 칸을 지나는 선: 층 사이를 가로지름
    st.forEach((s, i) => {
      if (s.kind !== 'repeat') return;
      const c = cols[i];
      for (let r = 0; r < R; r++) {
        const ln = ctx.el('line', { class: 'viz-pipe r3', x1: c.x, y1: rowY(r), x2: c.x + c.w, y2: rowY(r) }, lineLayer);
        ln.style.strokeWidth = '1.5px';
        links.push(ln);
      }
    });

    // 아래 띠: 단계마다 모양 꼬리표, 강조 단계는 강조 면 + 마지막 차원
    const bandY = H - bandH;
    // 모양 칸: 축마다 값이 든 칸(마지막 축 칸이 가장 짙음). 칸이 안 들어가면 [1, 6, 768] 글로
    const pillH = Math.min(bandH * 0.36, 52);
    const ps = ctx.fs(Math.min(pillH * 0.46, 28));
    const pillY = bandY + (bandH - pillH) / 2;
    function fc0w() { return cols[fi].w; }
    st.forEach((s, i) => {
      if (i === fi) return;
      const c = cols[i], room = c.w + colGap * 0.75;
      const vals = s.shape.map((v) => (v === null ? '?' : ctx.fmt(v, { unit: false, digits: 0, format: 'integer' }).replace(/,/g, '')));
      // 들어가는 크기를 찾음(글자 크기 3단계, 칸 높이는 그대로)
      let z = ps, ws = [], gp = 0, total = Infinity;
      for (const k of [1, 0.84, 0.7]) {
        z = Math.max(14, ctx.fs(ps * k));
        const pad = z * 0.5;
        gp = z * 0.28;
        ws = vals.map((t) => Math.max(pillH * 0.8 * k, ctx.measure(t, { size: z, cls: 'viz-in-value' }) + pad * 2));
        total = ws.reduce((a, b) => a + b, 0) + gp * Math.max(0, ws.length - 1);
        if (total <= room) break;
      }
      if (!vals.length || total > room) {
        const z = ctx.fs(Math.min(bandH * 0.13, 26));
        late.push(ctx.text(ctx.svg, shp(s), { x: c.x, y: pillY + pillH / 2, size: z, cls: 'viz-label is-focus', maxW: room, keep: false }));
        return;
      }
      let px = c.x;
      vals.forEach((t, j) => {
        const lastAx = j === vals.length - 1;
        const g = ctx.el('g');
        const pr = ctx.el('rect', { class: 'viz-box', x: px, y: pillY, width: ws[j], height: pillH, rx: Math.min(8, pillH / 2) }, g);
        if (lastAx) { pr.style.stroke = 'var(--ink-ramp-2)'; pr.style.strokeWidth = '1.5px'; }
        ctx.text(g, t, { x: px + ws[j] / 2, y: pillY + pillH / 2, size: z, cls: 'viz-in-value viz-mono ' + (lastAx ? 'viz-label is-focus' : 'viz-label'), anchor: 'middle', keep: false });
        late.push(g);
        px += ws[j] + gp;
      });
    });
    const fc = cols[fi], fsSt = st[fi];
    const face = ctx.focusFill(ctx.svg, { x: fc.x, y: bandY, w: fc.w, h: bandH, r: Math.min(14, bandH * 0.12) }, { dir: 'x' });
    const num = fsSt.last === null ? null : ctx.numberIn(ctx.svg, {
      box: { x: fc.x, y: bandY, w: fc.w, h: bandH }, value: fsSt.last, digits: 0, unit: '칸', on: face, out: 'none',
      label: '토큰마다 칸 수', sub: shp(fsSt), align: 'bl', kind: 'diagram'
    });

    // 등장: 강조 면 → 숫자 → 줄 → 선 → 강조 막대
    const t0 = ctx.enter(face, { kind: 'fade', delay: 80, duration: 420 });
    ctx.enter(num && num.g, { kind: 'fade', delay: t0 - 160, dy: 10, duration: 420 });
    const t1 = ctx.enter(marks, { kind: 'grow', axis: 'x', origin: 'left', delay: 120, stagger: Math.min(25, 500 / Math.max(1, marks.length)), duration: 380 });
    ctx.enter(layers, { kind: 'grow', axis: 'y', origin: 'center', delay: 200, stagger: 20, duration: 380 });
    ctx.enter(links, { kind: 'fade', delay: t1 - 200, duration: 360 });
    ctx.enter(hotMarks, { kind: 'grow', axis: 'x', origin: 'left', delay: t1 - 100, stagger: 50, duration: 420 });
    ctx.enter(heads.concat(late), { kind: 'fade', delay: 60, duration: 380 });
  }
});
