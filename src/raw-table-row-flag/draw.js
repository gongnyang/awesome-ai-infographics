/* 원본 표 한 줄 강조: 열 이름과 값을 원본 그대로(고정폭 글꼴, 숫자 열은 오른쪽 정렬, 빈 값은 NULL) 6-10줄 깔고,
   그중 한 줄만 강조 표식(가는 줄기)이 되고 표 오른쪽 끝에서 한 몸인 받침으로 이어짐. 받침 안에 「이 한 줄이 ○○」 이름과 큰 숫자, 왜 이 줄인지 한 줄.
   받침은 판의 6분의 1 안쪽, 높이는 숫자 글자의 2.2배 안쪽(킷 v1.4 focusFill stem·plinth).
   표 위에 표 이름과 「전체 n행 중 m행 · 열 a개 중 b개」. 좁은 칸은 글자를 줄이고, 그래도 안 들어가면 열을 왼쪽부터 들어가는 만큼만
   (강조 이유 열 flag.col 은 남김), 줄은 강조 줄 둘레로 줄임. 킷 v1.4 정밀 표식 */
VIZ.define({
  fields: { columns: 'list', rows: 'list', flagRow: 'num|text?', flag: 'any?', table: 'any?' },
  draw(ctx, d) {
    const { W, H } = ctx;
    const isObj = (v) => v && typeof v === 'object' && !Array.isArray(v);
    const numOf = (v) => (typeof v === 'number' && isFinite(v) ? v
      : typeof v === 'string' && v.trim() !== '' && isFinite(Number(v)) ? Number(v) : null);
    const strOf = (v) => (typeof v === 'string' ? v.trim() : typeof v === 'number' && isFinite(v) ? String(v) : '');
    const rad = parseFloat(ctx.css('--mark-radius')) || 0;

    // ---------- 열·줄 읽기(원본 값 그대로 글로) ----------
    const cols = d.columns.slice(0, 12).map((c) => (isObj(c) ? strOf(c.key !== undefined ? c.key : c.name) : strOf(c)));
    if (!cols.length || !cols.some(Boolean)) return ctx.empty('columns가 비어 있음');
    const cellOf = (v) => {
      if (v === null || v === undefined) return { s: 'NULL', nul: true };
      if (typeof v === 'number') return { s: isFinite(v) ? String(v) : 'NULL', nul: !isFinite(v), n: isFinite(v) };
      if (typeof v === 'boolean') return { s: String(v) };
      if (typeof v === 'string') return { s: v, n: /^-?\d+(\.\d+)?$/.test(v.trim()) };
      return { s: '' };
    };
    const rows = d.rows.filter((r) => Array.isArray(r) || isObj(r))
      .map((r) => cols.map((c, j) => cellOf(Array.isArray(r) ? r[j] : r[c])));
    if (!rows.length) return ctx.empty('rows가 비어 있음');
    const N = rows.length;
    // 숫자 열: 빈 값 뺀 칸이 모두 숫자
    const numeric = cols.map((c, j) => { const v = rows.filter((r) => !r[j].nul && r[j].s !== ''); return v.length > 0 && v.every((x) => x.n); });

    // 강조 줄: 0부터 센 번호, 또는 첫 열 값
    let fi = -1;
    const fr = numOf(d.flagRow);
    if (fr !== null && Number.isInteger(fr) && fr >= 0 && fr < N) fi = fr;
    else if (typeof d.flagRow === 'string' && d.flagRow.trim()) fi = rows.findIndex((r) => r[0].s === d.flagRow.trim());
    if (fi < 0) fi = 0;

    const fl = isObj(d.flag) ? d.flag : typeof d.flag === 'string' ? { text: d.flag } : {};
    const fText = strOf(fl.text !== undefined ? fl.text : fl.label);
    const fv = numOf(fl.value);
    const fVal = fv !== null ? fv : strOf(fl.value);
    const fUnit = strOf(fl.unit), fWhy = strOf(fl.why);
    const fc = cols.indexOf(strOf(fl.col));
    const hasTag = !!(fText || fVal !== '' || fWhy);

    const tb = isObj(d.table) ? d.table : typeof d.table === 'string' ? { name: d.table } : {};
    const tName = strOf(tb.name);
    const tRows = numOf(tb.rows), tCols = numOf(tb.cols);

    // ---------- 크기 정하기 ----------
    const MONO = 'rt-mono';
    const M = (s, size, cls) => ctx.measure(s, { size, cls: cls + ' ' + MONO });
    const floor = ctx.fs(15);
    const fMax = Math.max(floor, Math.min(21, Math.round(H / 20)));
    const lift = ctx.clamp(W * 0.012, 6, 14);
    const tagMin = hasTag ? ctx.clamp(W * 0.28, 190, 440) : 0;
    const tagMax = hasTag ? Math.max(tagMin, W * 0.42) : 0;
    const MAXR = 10;

    // 보일 줄 R개: 강조 줄을 품는 창(앞에서부터, 강조 줄이 밖이면 강조 줄 둘레로)
    const windowOf = (R) => { const s = fi < R ? 0 : Math.min(N - R, fi - Math.floor(R / 2)); return [s, s + R]; };
    const plan = (f, R, allowDrop) => {
      const hf = Math.max(ctx.fs(14), Math.round(f * 0.86));
      const padX = f * 0.6;
      const [r0, r1] = windowOf(R);
      const maxCol = Math.max(f * 6, (W - lift - tagMin) * 0.6);
      const need = cols.map((c, j) => {
        let w = M(c, hf, 'viz-tick');
        for (let i = r0; i < r1; i++) w = Math.max(w, M(rows[i][j].s, i === fi ? Math.round(f * 1.06) : f, i === fi ? 'viz-in-name' : 'viz-label'));
        return Math.min(maxCol, w + padX * 2);
      });
      const avail = W - lift - tagMin;
      let pick = cols.map(() => false), sum = need[0];
      pick[0] = true;
      if (fc > 0) { pick[fc] = true; sum += need[fc]; }
      cols.forEach((c, j) => { if (!pick[j] && sum + need[j] <= avail) { pick[j] = true; sum += need[j]; } });
      const allIn = pick.every(Boolean) && sum <= avail;
      if (!allIn && !allowDrop) return null;
      const nameOn = !!(tName || tRows !== null || tCols !== null || R < N || !allIn);
      const nameH = nameOn ? hf * 2.2 : 0, headH = hf * 2.1;
      const A = H - nameH - headH;
      const rh = Math.min(f * 3, A / (R + 0.5));
      if (rh < f * 1.38) return null;
      return { f, hf, padX, R, r0, r1, need, pick, sum, nameOn, nameH, headH, rh, fh: Math.min(rh * 1.2, A - rh * (R - 1)), dropped: cols.length - pick.filter(Boolean).length };
    };
    let L = null;
    const R0 = Math.min(N, MAXR);
    for (let f = fMax; f >= floor && !L; f--) L = plan(f, R0, false);
    // 다 안 들어가면 최소 글자에서 열을 덜고, 그래도 높이가 모자라면 줄을 덜어 냄
    for (let R = R0; R >= 1 && !L; R--) L = plan(floor, R, true);
    if (!L) return ctx.empty('그림 칸이 너무 작음');
    const { f, hf, padX, r0, r1, need, pick, rh, fh, nameH, headH } = L;

    // 열 자리: 남는 폭은 꼬리표가 tagMax 까지, 나머지는 열에 고르게
    const ci = cols.map((c, j) => j).filter((j) => pick[j]);
    const ws = ci.map((j) => need[j]);
    let TW = ws.reduce((a, b) => a + b, 0);
    const room = W - lift - TW - (hasTag ? tagMax : 0);
    if (room > 0) {
      const each = hasTag ? room / ws.length : Math.min(room / ws.length, f * 3);
      ws.forEach((w, k) => { ws[k] = w + each; });
      TW = ws.reduce((a, b) => a + b, 0);
    }
    const xs = [];
    ws.reduce((x, w) => { xs.push(x); return x + w; }, lift);
    const X = lift + TW;   // 표 오른쪽 끝 = 꼬리표 시작

    // ---------- 그리기 ----------
    const bands = [], texts = [], late = [];
    // 표 이름 줄
    if (L.nameOn) {
      const ny = nameH * 0.42;
      const parts = [];
      const total = tRows !== null && tRows >= L.R ? tRows : N;
      if (tRows !== null || L.R < N) parts.push(`${Math.round(total).toLocaleString('ko-KR')}행 중 ${L.R}행`);
      const tc = tCols !== null && tCols >= cols.length ? Math.round(tCols) : cols.length;
      if (tCols !== null || L.dropped) parts.push(`열 ${tc.toLocaleString('ko-KR')}개 중 ${ci.length}개`);
      let nx = lift + padX * 0.2;
      if (tName) {
        const t = ctx.text(ctx.svg, tName, { x: nx, y: ny, size: hf, cls: 'viz-label is-focus rt-name ' + MONO, maxW: TW * 0.5, keep: false });
        texts.push(t); nx += t.vizW + hf * 0.9;
      }
      if (parts.length) texts.push(ctx.text(ctx.svg, parts.join(' · '), { x: nx, y: ny, size: hf, cls: 'viz-tick', maxW: Math.max(0, lift + TW - nx), keep: false }));
    }
    // 머리 줄: 열 이름 그대로
    const hy = nameH + headH * 0.5;
    ci.forEach((j, k) => {
      const num = numeric[j];
      texts.push(ctx.text(ctx.svg, cols[j], { x: num ? xs[k] + ws[k] - padX : xs[k] + padX, y: hy, size: hf, cls: 'viz-tick ' + MONO, anchor: num ? 'end' : 'start', maxW: ws[k] - padX * 1.4, keep: false }));
    });

    // 줄
    let y = nameH + headH, face = null;
    const rr = Math.min(Math.max(rad, 3), rh / 3);
    for (let i = r0; i < r1; i++) {
      const isF = i === fi, h = isF ? fh : rh, cy = y + h / 2;
      if (isF) {
        const R = Math.max(rad * 2, 8);
        if (hasTag) {
          const th = Math.min(H, Math.max(h + 24, Math.min(H * 0.36, 156, (W * H / 6.2 - X * h) / Math.max(1, W - X))));
          const T0 = ctx.clamp(cy - th / 2, 0, H - th);
          face = ctx.focusFill(ctx.svg, { stem: { x: 0, y, w: X + 1, h }, plinth: { x: X, y: T0, w: W - X, h: th }, side: 'right', r: 14, fillet: 10 }, { dir: 'x' });
          face.vizTag = face.vizPlinth || { x: X, y: T0, w: W - X, h: th };
        } else {
          face = ctx.focusFill(ctx.svg, { x: 0, y, w: Math.min(W, X + lift), h, r: Math.min(R, h / 2) }, { dir: 'x' });
        }
      } else if ((i - r0) % 2 === 0) {
        bands.push(ctx.el('rect', { class: 'viz-row', x: lift, y: y + 1, width: TW, height: h - 2, rx: rr }));
      }
      const size = isF ? Math.round(f * 1.06) : f;
      ci.forEach((j, k) => {
        const c = rows[i][j], num = numeric[j];
        const x = num ? xs[k] + ws[k] - padX : xs[k] + padX;
        const cls = (isF ? 'viz-in-name ' + ctx.onClass(face, x, cy) : 'viz-label') + ' ' + MONO + (c.nul ? ' rt-null' : '');
        const t = ctx.text(ctx.svg, c.s, { x, y: cy, size, cls, anchor: num ? 'end' : 'start', maxW: ws[k] - padX * 1.4, keep: false });
        (isF ? late : texts).push(t);
      });
      y += h;
    }

    // 꼬리표 안: 이름 + 큰 숫자, 아래에 왜 이 줄인지
    const inner = [];
    if (hasTag && face && face.vizTag) {
      const tg = face.vizTag;
      const pad = ctx.clamp(Math.min(tg.w, tg.h) * 0.09, 10, 24);
      let done = false, whyIn = false;
      if (fVal !== '') {
        const res = ctx.numberIn(ctx.svg, { box: tg, value: fVal, unit: fUnit, label: fText || undefined, sub: fWhy || undefined, labelLines: 2, on: face, out: 'none', align: 'bl', kind: 'diagram', digits: 1 });
        if (res.g && !(fText && res.dropped.includes('label'))) { inner.push(res.g); done = true; whyIn = !!fWhy && !res.dropped.includes('sub'); }
        else if (res.g) res.g.remove();
      }
      if (!done) {
        // 숫자가 없거나 이름까지 같이 안 들어가면 한 문장으로 접어 넣음
        const vN = fVal === '' ? '' : typeof fVal === 'number' ? fVal.toLocaleString('ko-KR', { maximumFractionDigits: 1 }) : fVal;
        const s2 = [fText, vN + (vN ? fUnit : '')].filter(Boolean).join(' ');
        if (s2) {
          const mw = tg.w - pad * 2;
          let N2 = Math.max(ctx.fs(18), Math.min(ctx.num(48), tg.h * 0.3)), ls = [];
          const fits = (n) => { ls = ctx.wrap(s2, mw, { size: n, cls: 'viz-in-name' }, 3); return ls.length * n * 1.2 + pad * 2 <= tg.h && !ls.some((x) => /…$/.test(x)); };
          while (N2 > ctx.fs(18) && !fits(N2)) N2 -= 1;
          if (N2 <= ctx.fs(18)) fits(ctx.fs(18));
          const g = ctx.el('g');
          const y0 = tg.y + tg.h - pad - (ls.length - 1) * N2 * 1.2;
          ls.forEach((x, k) => ctx.text(g, x, { x: tg.x + pad, y: y0 + k * N2 * 1.2, size: N2, cls: 'viz-in-name ' + ctx.onClass(face, tg.x + pad, y0), baseline: 'alphabetic', keep: false }));
          inner.push(g);
        }
      }
      // 받침에 못 든 이유 한 줄은 받침 바로 아래(없으면 위)에 작게 이어 붙임
      if (fWhy && !whyIn) {
        const ws2 = ctx.fs(14);
        const lines = ctx.wrap(fWhy, tg.w - 4, { size: ws2, cls: 'viz-label' }, 3);
        const lh = ws2 * 1.35, bh = lines.length * lh;
        const below = tg.y + tg.h + bh + 8 <= H;
        const y0 = below ? tg.y + tg.h + 8 + ws2 * 0.7 : tg.y - 8 - bh + ws2 * 0.7;
        lines.forEach((x, k) => inner.push(ctx.text(ctx.svg, x, { x: tg.x + 4, y: y0 + k * lh, size: ws2, cls: 'viz-label', keep: false })));
      }
    }
    // 강조 줄 글자와 꼬리표 글은 강조 면 위로
    late.concat(inner).forEach((n) => n && n.parentNode && n.parentNode.appendChild(n));

    // 등장: 표 → 강조 줄이 솟음 → 꼬리표 글
    ctx.enter(bands, { kind: 'fade', delay: 0, stagger: 40, duration: 360 });
    ctx.enter(texts, { kind: 'fade', delay: 80, stagger: Math.min(12, 500 / Math.max(1, texts.length)), duration: 320 });
    const t1 = ctx.enter(face, { kind: 'fade', dy: 14, delay: 620, duration: 520 });
    ctx.enter(late, { kind: 'fade', dy: 14, delay: 620, duration: 520 });
    ctx.enter(inner, { kind: 'fade', dy: 8, delay: Math.max(700, t1 - 120), stagger: 60, duration: 420 });
  }
});
