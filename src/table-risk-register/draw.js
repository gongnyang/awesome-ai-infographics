/* 위험 등록부: 위험 · 가능성 · 영향 · 점수(가능성 × 영향) · 대응 · 담당 · 상태(선택) 열의 표.
   점수 칸은 가는 막대(길이 = 점수 / 최대 점수, 짙기 = 점수 단계, 바탕은 1px 줄)와 오른쪽 정렬 숫자. 가능성·영향도 오른쪽 정렬 숫자.
   강조는 한 곳: 점수가 가장 큰 위험 줄(또는 focus) 하나를 흰 면 상자(viz-box is-lift)로 띄우고, 강조색은 그 점수 칸 숫자 면 하나에만. 킷 v1.4
   칠한 띠 없이 가는 줄(viz-hair)과 여백, 글자 굵기로 위계. 위험·대응 같은 긴 글 칸은 2줄로 접고, 안 되면 표 전체 글자를 줄임(말줄임 없음).
   좁은 칸: 줄을 빼지 않고 글자·줄 여백부터 줄이고, 화면 11.5px 하한에서도 안 들어갈 때만 뒤쪽 위험을 빼고 「위험 외 n개」 */
VIZ.define({
  schema: { risks: { min: 1, max: 12, row: { name: 'text', p: 'num', i: 'num', owner: 'text?', action: 'text?', status: 'text?' } } },
  fields: { headers: 'any?', scaleMax: 'num?', focus: 'text|num?', sort: 'text?' },
  draw(ctx, d) {
    const { W, H } = ctx;
    const ok = (v) => typeof v === 'number' && isFinite(v);
    const txt = (v) => (typeof v === 'string' ? v.trim() : ok(v) ? String(v) : '');
    const SM = ok(d.scaleMax) && d.scaleMax >= 2 ? Math.round(d.scaleMax) : 5;  // 가능성·영향 눈금(기본 1-5)
    const MAXS = SM * SM;
    const NUM = (v) => (ok(v) ? (v < 0 ? '−' : '') + Math.abs(Math.round(v)).toLocaleString('ko-KR') : '–');

    let risks = d.risks.map((r) => {
      const p = ctx.clamp(r.p, 0, SM), i = ctx.clamp(r.i, 0, SM);
      return { name: txt(r.name), p, i, s: p * i, owner: txt(r.owner), action: txt(r.action), status: txt(r.status) };
    }).filter((r) => r.name);
    if (!risks.length) return ctx.empty('위험이 없음');
    if (d.sort === 'desc') risks = risks.map((r, k) => [r, k]).sort((a, b) => b[0].s - a[0].s || a[1] - b[1]).map((x) => x[0]);

    // 강조 줄: focus(이름 또는 번호) > 점수가 가장 큰 위험(같으면 앞). 'none'이면 강조 없음
    let fr = -1;
    if (ok(d.focus) && Number.isInteger(d.focus) && d.focus >= 0 && d.focus < risks.length) fr = d.focus;
    else if (typeof d.focus === 'string' && d.focus !== 'none') fr = risks.findIndex((r) => r.name === d.focus.trim());
    if (fr < 0 && d.focus !== 'none') risks.forEach((r, k) => { if (fr < 0 || r.s > risks[fr].s) fr = k; });

    // 열: 머리 글은 data.headers로 바꿈(빈 글이면 그 머리를 비움). 상태 열은 상태 값이 하나라도 있을 때만
    const hd = d.headers && typeof d.headers === 'object' && !Array.isArray(d.headers) ? d.headers : {};
    const head = (k, def) => (hd[k] === '' ? '' : txt(hd[k]) || def);
    const hasOwner = risks.some((r) => r.owner), hasAction = risks.some((r) => r.action), hasStatus = risks.some((r) => r.status);
    const cols = [
      { k: 'name', head: head('name', '위험'), kind: 'text', grow: true },
      { k: 'p', head: head('p', '가능성'), kind: 'num' },
      { k: 'i', head: head('i', '영향'), kind: 'num' },
      { k: 's', head: head('score', '점수'), kind: 'score' },
      hasAction ? { k: 'action', head: head('action', '대응'), kind: 'text', grow: true } : null,
      hasOwner ? { k: 'owner', head: head('owner', '담당'), kind: 'text' } : null,
      hasStatus ? { k: 'status', head: head('status', '상태'), kind: 'text' } : null
    ].filter(Boolean);
    const nc = cols.length, SC = cols.findIndex((c) => c.kind === 'score');
    const cellS = (r, c) => (c.kind === 'text' ? r[c.k] : NUM(r[c.k]));

    const sc = ctx.scale || 1;
    const lo = Math.max(ctx.embed ? 12 : 14, Math.ceil(11.5 / sc));  // 1280 판은 14px, 끼워 쓰기 칸은 화면 11.5px 하한
    const fs0 = ctx.fs(18);
    const sizes = [];
    for (let s = fs0; s >= lo; s -= 1) sizes.push(s);
    const sz = (f, k) => Math.max(lo, Math.round(f * k));
    const M = (s, st) => ctx.measure(s, st);
    const wrapAll = (s, w, st) => (s ? ctx.wrap(s, w, st, 40) : []);
    const stOf = (f, c) => ({ size: f, cls: c.k === 'name' ? 'rr-name' : c.kind === 'text' ? 'viz-label' : 'viz-value' });
    const hstOf = (f) => ({ size: sz(f, 0.86), cls: 'viz-tick' });

    // 강조 줄 숫자 면 폭(점수 칸 오른쪽). 모든 줄 막대는 이 폭을 뺀 같은 자리에서 자람
    const faceNumW = (f, pad) => M(NUM(MAXS) + '점', { size: Math.round(f * 1.9), cls: 'viz-num' }) + pad * 0.6;
    // 한 벌 배치
    const plan = (f, tight, list) => plan1(f, tight, list, 6.5) || plan1(f, tight, list, 3.6) || plan1(f, tight, list, 2.2);
    // barK: 점수 열의 막대 자리(글자 크기 배수). 넓은 판에서도 이 폭이 상한이고 남는 폭은 긴 글 열로
    const plan1 = (f, tight, list, barK) => {
      const pad = Math.max(6, f * (tight ? 0.5 : 0.65)), hst = hstOf(f), lh = f * 1.24;
      // 하한 글자에서만: 글 칸 줄 수를 더 쓰고(말줄임 대신), 담당·상태 같은 짧은 글 열도 어절에서 접음
      const floorF = f <= lo, maxL = floorF ? 6 : 2;
      const wordW = (s, st) => Math.max(0, ...String(s || '').split(/\s+/).map((x) => M(x, st)));
      // 머리 글은 어절 단위로 2줄까지: 열 폭 하한은 가장 긴 어절
      const headWord = (c) => Math.max(0, ...String(c.head).split(/\s+/).map((s) => M(s, hst)));
      // 열 폭: 숫자 열은 고정, 점수 열은 숫자 + 막대 자리(상한 f*7), 짧은 글 열은 한 줄, 긴 글 열(grow)은 남는 폭을 나눔
      const w = cols.map((c) => {
        if (c.kind === 'num') return Math.max(headWord(c), ...list.map((r) => M(cellS(r, c), stOf(f, c)))) + pad * 2;
        if (c.kind === 'score') return Math.max(headWord(c), (fr >= 0 ? faceNumW(f, pad) : M(NUM(MAXS), stOf(f, c))) + f * (0.6 + barK)) + pad * 2;
        if (!c.grow) return Math.max(headWord(c), ...list.map((r) => (floorF ? wordW(r[c.k], stOf(f, c)) : M(r[c.k], stOf(f, c))))) + pad * 2;
        return 0;
      });
      const grows = cols.map((c, j) => (c.grow ? j : -1)).filter((j) => j >= 0);
      const nat = grows.map((j) => Math.max(headWord(cols[j]), ...list.map((r) => M(cellS(r, cols[j]), stOf(f, cols[j])))));
      const word = grows.map((j) => Math.max(headWord(cols[j]), ...list.map((r) => Math.max(0, ...String(cellS(r, cols[j])).split(/\s+/).map((s) => M(s, stOf(f, cols[j])))))));
      const fixed = w.reduce((a, b) => a + b, 0);
      const inner = W - fixed - grows.length * pad * 2;
      if (inner < grows.reduce((a, j, q) => a + Math.max(word[q], f * 3), 0)) return null;
      // 긴 글 열 폭: 상한 T를 두고(짧은 열은 한 줄 그대로) 합이 남는 폭에 맞는 가장 큰 T. 남으면 비례로 나눔
      const sum = (a) => a.reduce((x, y) => x + y, 0);
      const capT = (T) => nat.map((n, q) => Math.max(word[q], Math.min(n, T)));
      let gw;
      if (sum(nat) <= inner) gw = nat.slice();
      else {
        let a = 0, b = Math.max(...nat);
        for (let it = 0; it < 30; it++) { const m = (a + b) / 2; if (sum(capT(m)) <= inner) a = m; else b = m; }
        gw = capT(a);
      }
      const spare = inner - sum(gw);
      if (spare > 0) { const t = sum(gw) || 1; gw = gw.map((x) => x + (spare * x) / t); }
      grows.forEach((j, q) => { w[j] = gw[q] + pad * 2; });
      // 줄마다 글 칸 줄 수
      const cellL = list.map((r) => cols.map((c, j) => (c.kind === 'text' ? wrapAll(r[c.k], w[j] - pad * 2 + 1, stOf(f, c)) : null)));
      if (cellL.some((cs) => cs.some((ls) => ls && ls.length > maxL))) return null;
      const headL = cols.map((c, j) => wrapAll(c.head, w[j] - pad * (c.kind === 'text' ? 2 : 1.2) + 1, hst));
      if (headL.some((ls) => ls.length > (floorF ? 3 : 2))) return null;
      const hl = Math.max(1, ...headL.map((ls) => ls.length));
      const headH = hst.size * 1.25 * hl + f * (tight ? 0.6 : 0.9);
      const padY = f * (tight ? 0.28 : 0.5);
      const rows = cellL.map((cs, k) => {
        const n = Math.max(1, ...cs.map((ls) => (ls ? ls.length : 1)));
        const h = n * lh + padY * 2;
        return k === fr ? Math.max(h, f * (tight ? 2.4 : 3.0)) : h;
      });
      const moreH = f * 1.7;
      const used = headH + rows.reduce((a, b) => a + b, 0);
      if (used + (list.length < risks.length || (ctx.more && ctx.more.risks) ? moreH : 0) > H) return null;
      return { f, pad, hst, lh, w, cellL, headL, hl, headH, rows, used, moreH };
    };

    let L = null, list = risks.slice(), dropped = 0;
    search:
    for (const tight of [false, true]) {
      for (const f of sizes) { L = plan(f, tight, list); if (L) break search; }
    }
    // 마지막 수단: 가장 작은 글자에서 뒤쪽 위험부터 빼고 「위험 외 n개」(강조 줄은 남김)
    if (!L) {
      while (!L && list.length > 1) {
        let k = list.length - 1;
        if (k === fr) k -= 1;
        if (k < 0) break;
        list.splice(k, 1); dropped += 1;
        if (k < fr) fr -= 1;
        L = plan(lo, true, list);
      }
      if (!L) return ctx.empty('칸이 너무 작음');
    }

    const { f, pad, hst, lh, w, cellL, headL, hl, headH, moreH } = L;
    const moreN = dropped + ((ctx.more && ctx.more.risks) || 0);
    const rows = L.rows.slice();
    // 남는 높이: 줄마다 f*0.8까지(강조 줄은 f*1.2까지) 늘리고, 나머지는 위아래로
    let slack = Math.max(0, H - L.used - (moreN ? moreH : 0));
    const grow = Math.min(f * 0.8, slack / (rows.length + (fr >= 0 ? 0.5 : 0)));
    rows.forEach((h, k) => { rows[k] = h + (k === fr ? Math.min(f * 1.2, grow * 1.5) : grow); });
    slack = Math.max(0, H - headH - rows.reduce((a, b) => a + b, 0) - (moreN ? moreH : 0));
    const yTop = slack * 0.45;
    const rad = parseFloat(ctx.css('--mark-radius')) || 0;
    const xs = [0];
    for (let j = 1; j < nc; j++) xs.push(xs[j - 1] + w[j - 1]);
    const tableW = xs[nc - 1] + w[nc - 1];
    const bands = [], bars = [], late = [], heads = [];

    // 머리: 글 열은 왼쪽, 숫자 열은 오른쪽. 끝 줄을 열마다 같은 높이에
    const hlh = hst.size * 1.25, yLast = yTop + (headH - f * 0.45) / 2 + (hl - 1) / 2 * hlh;
    cols.forEach((c, j) => {
      const ls = headL[j], right = c.kind !== 'text';
      ls.forEach((s, q) => heads.push(ctx.text(ctx.svg, s, { ...hst, x: right ? xs[j] + w[j] - pad : xs[j] + pad, y: yLast - (ls.length - 1 - q) * hlh, anchor: right ? 'end' : 'start', keep: false })));
    });

    // 몸통
    const rowY = [];
    let yy = yTop + headH;
    rows.forEach((h) => { rowY.push(yy); yy += h; });
    let face = null, num = null, lift = null, faceBox = null;
    // 가는 줄: 머리 아래, 줄 사이, 표 아래(띄운 상자에 닿는 줄은 뺌)
    const hairAt = (y) => bands.push(ctx.el('line', { class: 'viz-hair', x1: 0, x2: tableW, y1: Math.round(y) + 0.5, y2: Math.round(y) + 0.5 }));
    hairAt(yTop + headH);
    for (let k = 1; k < rows.length; k += 1) if (!(fr >= 0 && (k === fr || k - 1 === fr))) hairAt(rowY[k]);
    if (fr !== rows.length - 1) hairAt(yy);
    let scoreTxtW = Math.max(...list.map((r) => M(NUM(r.s), stOf(f, cols[SC]))));
    if (fr >= 0) {
      const y = rowY[fr], h = rows[fr];
      lift = ctx.el('rect', { class: 'viz-box is-lift', x: 0.5, y: y + 0.5, width: tableW - 1, height: h - 1, rx: Math.min(rad * 2 + 2, h / 4) });
      // 강조 면: 점수 칸 오른쪽, 숫자가 드는 폭만(막대 자리는 남겨 모든 줄 막대 눈금을 같게)
      const ins = Math.max(3, Math.min(6, h * 0.08));
      const fw = Math.min(w[SC] - ins * 2, faceNumW(f, pad) + pad);
      const fh = Math.min(h - ins * 2, f * 2.7);  // 면 높이는 숫자 글자 높이의 2.2배 안
      faceBox = { x: xs[SC] + w[SC] - ins - fw, y: y + h / 2 - fh / 2, w: fw, h: fh };
      face = ctx.focusFill(ctx.svg, { ...faceBox, r: Math.min(rad * 2, faceBox.h / 4) }, { dir: 'x' });
      scoreTxtW = Math.max(scoreTxtW, fw - pad + ins);
    }
    // 짙기: 점수 비가 클수록 짙음(s1 가장 짙음 ... s5 가장 옅음)
    const tier = (s) => { const q = s / MAXS; return q >= 0.45 ? 0 : q >= 0.35 ? 1 : q >= 0.25 ? 2 : q >= 0.18 ? 3 : 4; };

    list.forEach((r, k) => {
      const y = rowY[k], h = rows[k], cy = y + h / 2, isF = k === fr;
      cols.forEach((c, j) => {
        const xr = xs[j] + w[j] - pad;
        if (c.kind === 'text') {
          const st = isF ? { size: f, cls: c.k === 'name' ? 'rr-name rr-strong' : 'viz-label rr-strong', weight: c.k === 'name' ? 750 : 600 } : stOf(f, c);
          const ls = isF ? wrapAll(r[c.k], w[j] - pad * 2 + 1, st) : cellL[k][j];
          if (!ls.length) return;
          const g = ctx.el('g');
          ls.forEach((s, q) => ctx.text(g, s, { ...st, x: xs[j] + pad, y: cy + (q - (ls.length - 1) / 2) * lh, keep: false }));
          late.push(g);
          return;
        }
        const barAt = () => {
          // 칸 안 가는 막대: 숫자 왼쪽 자리에서 왼쪽 끝부터 자람(길이 = 점수 / 최대 점수). 바탕은 1px 줄
          const bx = xs[j] + pad, bw = xs[j] + w[j] - pad - scoreTxtW - f * 0.6 - bx, bh = Math.max(3, Math.min(h * 0.16, f * 0.36));
          if (bw < f * 1.5) return;
          ctx.el('line', { class: 'viz-hair rr-track', x1: bx, x2: bx + bw, y1: cy, y2: cy }, null);
          bars.push(ctx.el('rect', { class: 'rr-bar t' + tier(r.s) + (isF ? ' is-focus' : ''), x: bx, y: cy - bh / 2, width: Math.max(2, (bw * r.s) / MAXS), height: bh, rx: bh / 2 }));
        };
        if (c.kind === 'score' && isF) {
          barAt();
          // 면 안 숫자: 점수 칸 오른쪽 숫자 면 안, 줄 가운데로
          const wrapG = ctx.el('g');
          const ib = Math.max(5, faceBox.h * 0.1);
          num = ctx.numberIn(wrapG, { box: { x: faceBox.x + ib, y: faceBox.y, w: faceBox.w - ib * 1.6, h: faceBox.h }, value: NUM(r.s), unit: '점',
            on: face, out: 'none', align: 'br', max: Math.min(faceBox.h * 0.78, ctx.num(68)), min: sz(f, 1.3) });
          if (num.g && num.box) {
            const dy = Math.min(0, cy - (num.box.y + num.box.h / 2));
            if (dy < -0.5) wrapG.setAttribute('transform', `translate(0 ${dy.toFixed(1)})`);
          } else wrapG.remove();
          if (!num.g) num = { g: ctx.text(ctx.svg, NUM(r.s) + '점', { x: xr, y: cy, size: sz(f, 1.3), cls: 'viz-in-value ' + ctx.onClass(face, xr, cy), anchor: 'end', keep: false }) };
          return;
        }
        if (c.kind === 'score') barAt();
        const st = isF ? { size: f, cls: 'viz-value rr-strong', weight: 700 } : { size: f, cls: c.kind === 'score' ? 'rr-score' : 'viz-value' };
        late.push(ctx.text(ctx.svg, cellS(r, c), { ...st, x: xr, y: cy, anchor: 'end', keep: false }));
      });
    });
    // 가는 줄은 띄운 상자 뒤로
    if (lift) bands.forEach((b) => ctx.svg.insertBefore(b, lift));
    if (moreN) late.push(ctx.text(ctx.svg, '위험 외 ' + moreN + '개', { x: pad, y: yy + moreH * 0.55, size: hst.size, cls: 'viz-tick', weight: 650, keep: false }));

    ctx.enter(bands, { kind: 'fade', delay: 0, stagger: 30, duration: 450 });
    if (lift) ctx.enter(lift, { kind: 'fade', delay: 80, duration: 400 });
    const t0 = face ? ctx.enter(face, { kind: 'fade', delay: 150, duration: 500 }) : 0;
    ctx.enter(num && num.g, { kind: 'fade', delay: t0, duration: 450 });
    ctx.enter(bars, { kind: 'grow', delay: 250, stagger: 40, duration: 500 });
    ctx.enter(heads.concat(late), { kind: 'fade', delay: 200, duration: 450 });
  }
});
