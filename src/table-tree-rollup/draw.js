/* 계층 합계표(tree rollup): 부모 줄은 하위 항목 합계, 자식은 들여쓰기와 1px 가지선으로 포함 관계를 보임.
   구성비 칸은 줄마다 같은 자(전체 = 칸 폭)에 놓인 가는 캡슐이고, 자식 캡슐은 부모 구간 안에서 차례로 이어져
   (들여쓴 icicle) 어느 부모 몫의 어느 부분인지가 위치로 읽힘. 깊이가 깊을수록 캡슐이 가늘고 옅음.
   접힌 부모(collapsed)는 ▸ 와 숨은 항목 수, 펼친 부모는 ▾. 칸 머리에 절반 눈금(1px 점선)을 둠.
   강조 줄(focus)은 같은 구간을 강조색 줄기로 그리고 구간 끝에 붙은 받침 면 안에 구성비를 넣음(킷 v1.4 stem+plinth).
   그 줄의 구성비 숫자 칸은 받침과 겹치므로 비움. 맨 아래 합계 줄.
   좁은 칸: 글자·줄 높이를 줄이고, 그래도 높이가 모자라면 깊은 단계부터 접음(접힘 표시와 숨은 수를 보임). 킷 v1.4 */
VIZ.define({
  fields: { nodes: 'list', headers: 'list?', digits: 'num?', totalLabel: 'text?' },
  draw(ctx, d) {
    const { W, H } = ctx;
    const raw = Array.isArray(d.nodes) ? d.nodes.filter((n) => n && n.id !== undefined && n.id !== null) : [];
    if (!raw.length) return ctx.empty('항목이 없음');
    const byId = new Map();
    raw.forEach((n, i) => { if (!byId.has(String(n.id))) byId.set(String(n.id), { id: String(n.id), pid: n.parent === null || n.parent === undefined ? null : String(n.parent), name: String(n.name ?? n.id), own: Number.isFinite(n.value) ? n.value : null, collapsed: !!n.collapsed, kids: [], i }); });
    const roots = [];
    byId.forEach((n) => { const p = n.pid !== null ? byId.get(n.pid) : null; if (p && p !== n) p.kids.push(n); else roots.push(n); });
    // 합계 올림(순환 방지 깊이 제한)
    const sum = (n, k) => { if (k > 12) return 0; n.depth = n.depth ?? 0; n.kids.forEach((c) => { c.depth = n.depth + 1; }); n.value = n.kids.length ? n.kids.reduce((a, c) => a + sum(c, k + 1), 0) : Math.max(0, n.own || 0); return n.value; };
    roots.forEach((r) => { r.depth = 0; sum(r, 0); });
    const total = roots.reduce((a, r) => a + r.value, 0);
    if (!(total > 0)) return ctx.empty('값이 없음');
    // 구간: 부모 시작 + 앞 형제 합
    const place = (n, x0) => { n.a = x0; n.b = x0 + n.value; let x = x0; n.kids.forEach((c) => { place(c, x); x += c.value; }); };
    let acc = 0;
    roots.forEach((r) => { place(r, acc); acc += r.value; });

    const dg = Number.isFinite(d.digits) && d.digits >= 0 ? Math.min(2, Math.round(d.digits)) : 0;
    const NF = (v) => v.toLocaleString('ko-KR', { minimumFractionDigits: dg, maximumFractionDigits: dg });
    const PF = (v) => { const p = v / total * 100; const k = Math.abs(p - Math.round(p)) < 0.05 ? 0 : 1; return p.toLocaleString('ko-KR', { minimumFractionDigits: k, maximumFractionDigits: k }); };
    const hd = Array.isArray(d.headers) ? d.headers.map((s) => String(s ?? '')) : [];
    const heads = { name: hd[0] || '항목', value: hd[1] || '값', share: hd[2] || '구성비 (%)' };
    const focusId = d.focus === undefined || d.focus === null ? roots[0].id : String(d.focus);

    const countDesc = (n) => n.kids.reduce((a, c) => a + 1 + countDesc(c), 0);
    // 보일 줄: 깊이 제한 maxD. 접힌 부모·깊이 넘는 부모는 자식 숨김
    const linesOf = (maxD) => {
      const out = [];
      const walk = (n, guides) => {
        const fold = n.kids.length > 0 && (n.collapsed || n.depth >= maxD);
        out.push({ n, fold, open: n.kids.length > 0 && !fold, hid: fold ? countDesc(n) : 0, guides });
        if (!fold) n.kids.forEach((c, k) => walk(c, guides.concat([k === n.kids.length - 1])));
      };
      roots.forEach((r) => walk(r, []));
      return out;
    };

    const sc = ctx.scale || 1;
    const floor = Math.max(ctx.embed ? 12 : 14, Math.ceil(11.2 / sc));
    const maxDepth = Math.max(...[...byId.values()].map((n) => n.depth || 0));
    const plan = (f, maxD) => {
      const lines = linesOf(maxD), n = lines.length + 1;   // + 합계 줄
      const hf = Math.max(floor, Math.round(f * 0.86)), pad = f * 1.1, ind = f * 1.35;
      const nameW = Math.min(W * 0.36, Math.max(ctx.measure(heads.name, { size: hf, cls: 'viz-tick' }),
        ...lines.map((ln) => ind * (ln.n.depth + 1) + ctx.measure(ln.n.name, { size: f, cls: 'viz-label is-focus' }) + (ln.fold ? ctx.measure(`${ln.hid}개 항목`, { size: Math.max(floor, Math.round(f * 0.8)), cls: 'viz-tick' }) + f * 0.4 : 0)))) + pad;
      const valW = Math.max(ctx.measure(heads.value, { size: hf, cls: 'viz-tick' }), ctx.measure(NF(total), { size: f, cls: 'viz-value' })) + pad;
      const pctW = Math.max(ctx.measure(heads.share, { size: hf, cls: 'viz-tick' }) * 0.55, ctx.measure('100', { size: f, cls: 'viz-value' })) + pad * 0.6;
      const barW = W - nameW - valW - pctW - f * 1.4;
      if (barW < Math.max(f * 8, W * 0.26)) return { bad: 'w' };
      const headH = hf * 2.3, avail = H - headH;
      const rowMin = f * 1.5;
      if (avail < rowMin * (n + 0.5)) return { bad: 'h' };
      const rh = Math.min(f * 3, avail / (n + 0.5));   // 강조 줄 1.5배
      return { f, hf, pad, ind, lines, nameW, valW, pctW, barW, headH, rh };
    };
    const sizes = [];
    for (let s = ctx.fs(20); s >= floor; s -= 1) sizes.push(s);
    let L = null;
    outer: for (let maxD = maxDepth + 1; maxD >= 0; maxD -= 1) {
      for (const s of sizes) { const p = plan(s, maxD); if (!p.bad) { L = p; break outer; } }
    }
    if (!L) return ctx.empty('칸이 너무 작음');

    const { f, hf, pad, ind, lines, nameW, valW, pctW, barW, headH, rh } = L;
    const fh = rh * 1.5;
    lines.forEach((ln) => { ln.focus = ln.n.id === focusId; ln.h = ln.focus ? fh : rh; });
    const usedRows = lines.reduce((a, ln) => a + ln.h, 0) + rh;
    // 남는 높이는 위아래로 나눔
    const y0 = Math.max(0, (H - headH - usedRows) / 2);
    let yy = y0 + headH;
    lines.forEach((ln) => { ln.y = yy; yy += ln.h; });
    const yTot = yy;

    const xVal = nameW + valW - pad * 0.45;
    const xBar = nameW + valW + f * 0.7;
    const xPct = W;
    const ux = (v) => xBar + v / total * barW;
    const rad = parseFloat(ctx.css('--mark-radius')) || 0;

    const headG = [], rowsG = [], caps = [], guides = [];
    const hy = y0 + headH * 0.42;
    headG.push(ctx.text(ctx.svg, heads.name, { x: 0, y: hy, size: hf, cls: 'viz-tick', maxW: nameW - pad * 0.5 }));
    headG.push(ctx.text(ctx.svg, heads.value, { x: xVal, y: hy, size: hf, cls: 'viz-tick', anchor: 'end', maxW: valW }));
    headG.push(ctx.text(ctx.svg, heads.share, { x: xPct, y: hy, size: hf, cls: 'viz-tick', anchor: 'end', maxW: pctW + barW }));
    // 절반 눈금: 칸 머리 이름표 + 1px 점선
    const xHalf = ux(total / 2);
    const halfLab = ctx.text(ctx.svg, '절반', { x: xHalf, y: hy, size: Math.max(floor, Math.round(hf * 0.85)), cls: 'viz-tick', anchor: 'middle' });
    headG.push(halfLab);
    const half = ctx.el('line', { class: 'viz-ref', x1: xHalf, x2: xHalf, y1: y0 + headH * 0.7, y2: yTot });
    half.setAttribute('stroke-dasharray', '2 4');

    let face = null, num = null;
    lines.forEach((ln) => {
      const n = ln.n, cy = ln.y + ln.h / 2, grp = [];
      const x0 = ind * n.depth;
      // 가지선: 부모 세로선에서 이 줄 이름 앞까지 1px 꺾은 선
      if (n.depth > 0) {
        const px = ind * (n.depth - 1) + ind * 0.36;
        const last = ln.guides[ln.guides.length - 1];
        const yTop = ln.y - (ln.h > rh ? 0 : 0);
        guides.push(ctx.el('path', { class: 'viz-hair', fill: 'none', d: `M${px},${yTop}V${cy}H${x0 + ind * 0.05}` }));
        if (!last) guides.push(ctx.el('path', { class: 'viz-hair', fill: 'none', d: `M${px},${cy}V${ln.y + ln.h}` }));
        // 조상의 이어지는 세로선
        ln.guides.slice(0, -1).forEach((isLast, k) => {
          if (isLast) return;
          const gx = ind * k + ind * 0.36;
          guides.push(ctx.el('path', { class: 'viz-hair', fill: 'none', d: `M${gx},${ln.y}V${ln.y + ln.h}` }));
        });
      }
      // 펼침·접힘 표시
      if (n.kids.length) grp.push(ctx.text(ctx.svg, ln.open ? '▾' : '▸', { x: x0 + ind * 0.36, y: cy, size: Math.max(floor, Math.round(f * 0.8)), cls: ln.focus ? 'viz-label is-focus' : 'viz-tick', anchor: 'middle' }));
      if (ln.open && n.kids.length) guides.push(ctx.el('path', { class: 'viz-hair', fill: 'none', d: `M${x0 + ind * 0.36},${cy + f * 0.55}V${ln.y + ln.h}` }));
      const nx = x0 + ind * 0.85;
      const nsz = ln.focus ? Math.round(f * 1.12) : f;
      const cls = n.depth === 0 || ln.focus ? 'viz-label is-focus' : 'viz-label';
      grp.push(ctx.text(ctx.svg, n.name, { x: nx, y: cy, size: nsz, cls, maxW: nameW - nx - pad * 0.4 }));
      if (ln.fold) {
        const tw = ctx.measure(n.name, { size: nsz, cls });
        grp.push(ctx.text(ctx.svg, `${ln.hid}개 항목`, { x: nx + tw + f * 0.45, y: cy, size: Math.max(floor, Math.round(f * 0.8)), cls: 'viz-tick', maxW: Math.max(f * 2, nameW - nx - tw - pad) }));
      }
      grp.push(ctx.text(ctx.svg, NF(n.value), { x: xVal, y: cy, size: nsz, cls: 'viz-value', anchor: 'end', maxW: valW }));
      const xa = ux(n.a), xb = ux(n.b), len = xb - xa;
      if (!ln.focus) {
        grp.push(ctx.text(ctx.svg, PF(n.value), { x: xPct, y: cy, size: f, cls: 'viz-value', anchor: 'end', maxW: pctW }));
        const bh = ctx.clamp(rh * [0.24, 0.17, 0.12, 0.1][Math.min(3, n.depth)], 3, 12);
        if (len > 1) caps.push(ctx.el('rect', { class: 'viz-mark s' + Math.min(5, 2 + n.depth), x: xa + 1, y: cy - bh / 2, width: Math.max(1, len - 2), height: bh, rx: bh / 2 }));
        rowsG.push(grp);
        return;
      }
      // 강조: 구간 줄기 + 구간 끝 받침 면 안 구성비
      const v = PF(n.value), unit = '%';
      const N = Math.max(Math.round(f * 1.25), Math.min(ctx.fs(44), Math.floor(ln.h * 0.6)));
      const pin = Math.round(N * 0.38);
      const pw = ctx.measure(v, { size: N, cls: 'viz-num' }) + ctx.measure(unit, { size: Math.max(N * 0.4, 12), cls: 'viz-num-unit' }) + N * 0.06 + pin * 2;
      const ph = Math.min(ln.h - 4, Math.round(N * 0.72 * 2.15));
      const sh = ctx.clamp(rh * 0.26, 6, 13);
      if (len >= pw + f * 1.2) {
        const pl = { x: xb - pw, y: cy - ph / 2, w: pw, h: ph };
        const st = { x: xa + 1, y: cy - sh / 2, w: len - pw - 1, h: sh };
        face = ctx.focusFill(ctx.svg, { stem: st, plinth: pl, side: 'right', r: Math.min(rad * 2 + 4, ph / 4), fillet: Math.min(8, (ph - sh) / 3), cap: 'round' }, { dir: 'x' });
        for (const op of [{ unit, min: Math.round(f * 1.2) }, { min: Math.round(f * 1.05) }]) {
          num = ctx.numberIn(ctx.svg, { box: face.vizPlinth || pl, value: v, on: face, out: 'none', align: 'center', max: N, ...op });
          if (num.g) break;
        }
        if (!num || !num.g) { face.remove(); face = null; num = null; }
      }
      if (!face) {
        const bx = { x: xa + 1, y: cy - Math.min(ln.h * 0.36, f * 1.1), w: Math.max(len - 2, f * 2.6), h: Math.min(ln.h * 0.72, f * 2.2) };
        face = ctx.focusFill(ctx.svg, { ...bx, r: Math.min(rad * 2 + 2, bx.h / 4) }, { dir: 'x' });
        const g2 = ctx.el('g'), tx = bx.x + bx.w - 6;
        ctx.text(g2, v + unit, { x: tx, y: cy, size: f, cls: 'viz-in-value ' + ctx.onClass(face, tx, cy), anchor: 'end', maxW: Math.max(bx.w - 8, f * 2), keep: false });
        num = { g: g2 };
      }
      rowsG.push(grp);
    });

    // 합계 줄
    const cyT = yTot + rh / 2, tg = [];
    tg.push(ctx.text(ctx.svg, d.totalLabel || '합계', { x: 0, y: cyT, size: f, cls: 'viz-label is-focus', maxW: nameW - pad }));
    tg.push(ctx.text(ctx.svg, NF(total), { x: xVal, y: cyT, size: f, cls: 'viz-value', anchor: 'end', maxW: valW }));
    tg.push(ctx.text(ctx.svg, '100', { x: xPct, y: cyT, size: f, cls: 'viz-value', anchor: 'end', maxW: pctW }));
    const th = ctx.clamp(rh * 0.08, 1.5, 3);
    tg.push(ctx.el('rect', { class: 'viz-outline', x: xBar + 1, y: cyT - th / 2, width: barW - 2, height: th, rx: th / 2 }));
    rowsG.push(tg);

    ctx.enter([half], { kind: 'fade', delay: 0, duration: 400 });
    ctx.enter(headG, { kind: 'fade', delay: 60, duration: 400 });
    ctx.enter(guides, { kind: 'fade', delay: 120, duration: 400 });
    ctx.enter(caps, { kind: 'grow', delay: 240, stagger: 35, duration: 520 });
    const t0 = face ? ctx.enter(face, { kind: 'grow', delay: 260, duration: 620 }) : 0;
    ctx.enter(num && num.g, { kind: 'fade', delay: t0 * 0.85, duration: 450 });
    rowsG.forEach((g, k) => ctx.enter(g, { kind: 'fade', delay: 140 + k * 40, duration: 360, dy: 4 }));
  }
});
