/* 들여쓴 폴더 나무: 위에서 아래로 폴더 줄, 깊이만큼 들여쓰고 꺾인 안내선으로 부모와 이음. 끝 폴더는 줄 끝 막대(길이 = 파일 수),
   위 단 폴더는 줄 끝에 아래 합계. 파일이 몰린 폴더 줄 하나는 넓힌 강조 면이 되어 이름·비중과 큰 파일 수를 담고,
   뿌리에서 그 폴더까지 안내선·아이콘·이름만 강조색. 줄이 모자라면 강조 경로 밖 갈래부터 접음. 킷 v1.2 */
VIZ.define({
  schema: { rows: { min: 1, max: 40, row: { label: 'text', parent: 'text?', files: 'num?' } } },
  fields: { sub: 'text?' },
  draw(ctx, d) {
    const { W, H } = ctx;
    if (W < 200 || H < 120) return ctx.empty('그릴 자리가 너무 좁음');
    const unit = d.unit === undefined || d.unit === null ? '개' : String(d.unit);
    const narrow = ctx.narrow, fs = ctx.fs(16);

    // 마디: 이름이 같으면 처음 것만. 뿌리는 부모가 없거나 부모를 못 찾는 첫 행
    const nodes = new Map();
    d.rows.forEach((r) => {
      const k = String(r.label);
      if (!nodes.has(k)) nodes.set(k, { label: k, up: r.parent === undefined || r.parent === null ? '' : String(r.parent), own: typeof r.files === 'number' && isFinite(r.files) ? Math.max(0, r.files) : 0, raw: r.files, kids: [] });
    });
    const all = [...nodes.values()];
    const root = all.find((n) => !n.up || !nodes.has(n.up) || n.up === n.label);
    if (!root) return ctx.empty('뿌리(부모 없는 행)가 없음');
    root.depth = 0;
    const seen = new Set([root.label]), queue = [root];
    while (queue.length) {
      const p = queue.shift();
      all.forEach((n) => { if (!seen.has(n.label) && n.up === p.label && p.depth < 5) { seen.add(n.label); n.depth = p.depth + 1; n.pa = p; p.kids.push(n); queue.push(n); } });
    }
    const sum = (n) => { n.total = n.own + n.kids.reduce((s, k) => s + sum(k), 0); return n.total; };
    sum(root);
    const flat = [];
    const walk = (n) => { flat.push(n); n.kids.forEach(walk); };
    walk(root);
    const leaves = flat.filter((n) => !n.kids.length && n !== root);
    let fi = ctx.focus(leaves.length ? leaves : flat, undefined, { by: 'own', fallback: 'max' });
    const fNode = fi >= 0 ? (leaves.length ? leaves : flat)[fi] : null;
    const onPath = new Set();
    for (let p = fNode; p; p = p.pa) onPath.add(p);

    // 줄 수: 강조 경로 밖 갈래를 뒤에서부터 접고, 그래도 안 되면 끝 줄을 빼고 「외 n개」
    const fw = narrow ? 2.5 : 3.1, g = 2, hmin = fs * 1.6, moreH = fs * 1.5;
    const closed = new Set();
    const visible = () => { const out = []; const w = (n) => { out.push(n); if (!closed.has(n)) n.kids.forEach(w); }; w(root); return out; };
    const fits = (n, extra) => (H - extra - g * (n - 1)) / (n - 1 + (fNode ? fw : 1)) >= hmin;
    let rows = visible();
    const cands = flat.filter((n) => n.kids.length && !onPath.has(n)).sort((a, b) => b.depth - a.depth || flat.indexOf(b) - flat.indexOf(a));
    while (!fits(rows.length, 0) && cands.length) { closed.add(cands.shift()); rows = visible(); }
    let cut = 0;
    if (!fits(rows.length, 0)) while (rows.length - cut > 2 && !fits(rows.length - cut, moreH)) cut += 1;
    if (cut) {
      const keepF = fNode && rows.indexOf(fNode) >= rows.length - cut;
      rows = rows.filter((n, i) => i < rows.length - cut - (keepF ? 1 : 0) || n === fNode || (keepF && onPath.has(n)));
    }
    const avail = H - (cut ? moreH : 0);
    const u = (avail - g * (rows.length - 1)) / (rows.length - 1 + (fNode && rows.includes(fNode) ? fw : 1));
    let y = 0;
    rows.forEach((n) => { n.h = n === fNode ? u * fw : u; n.y = y; n.cy = y + n.h / 2; y += n.h + g; });

    // 가로: 들여쓰기, 아이콘, 이름, 줄 끝 막대 칸
    const ind = fs * (narrow ? 1.35 : 1.7);
    const s = ctx.clamp(u * 0.46, fs * 0.7, fs * 1.05);
    const iw = s * 1.3;
    const xi = (n) => n.depth * ind;
    // 막대 칸은 가장 긴 이름 바로 뒤에서 시작(이름과 막대 사이가 비지 않게)
    const nameR = Math.max(0, ...rows.filter((n) => n !== fNode).map((n) => xi(n) + iw + fs * 0.5 + ctx.measure(n.label + (n.kids.length ? ' (00)' : ''), { size: n === root ? ctx.fs(18) : fs, cls: 'viz-label', weight: 700 })));
    const xz = ctx.clamp(nameR + fs * 2.2, W * 0.34, W * (narrow ? 0.7 : 0.64));
    const Z = W - xz;
    const vmax = Math.max(1, ...rows.filter((n) => !n.kids.length || closed.has(n)).map((n) => n.total));
    const folder = (n, cls, parent) => {
      const x0 = xi(n), y0 = n.cy - s / 2, h = s, w = iw, r = h * 0.14;
      return ctx.el('path', { class: cls, d: `M${x0},${y0 + r} Q${x0},${y0} ${x0 + r},${y0} H${x0 + w * 0.36} L${x0 + w * 0.46},${y0 + h * 0.18} H${x0 + w - r} Q${x0 + w},${y0 + h * 0.18} ${x0 + w},${y0 + h * 0.18 + r} V${y0 + h - r} Q${x0 + w},${y0 + h} ${x0 + w - r},${y0 + h} H${x0 + r} Q${x0},${y0 + h} ${x0},${y0 + h - r} Z` }, parent);
    };

    // 안내선: 부모 아이콘 아래에서 내려와 아이 아이콘 앞으로 꺾임
    const lines = [];
    const linesG = ctx.el('g');
    rows.forEach((n) => {
      if (!n.pa || !rows.includes(n.pa)) return;
      const px = xi(n.pa) + iw * 0.3, x1 = xi(n) - fs * 0.25;
      const hot = onPath.has(n);
      lines.push(ctx.el('path', { class: hot ? 'viz-line is-focus' : 'viz-line', d: `M${px},${n.pa.cy + s * 0.6} V${n.cy} H${x1}`, fill: 'none', 'stroke-width': hot ? 2.5 : 1.4, opacity: hot ? 1 : 0.45 }));
    });
    // 강조 경로 선이 위에 오도록
    lines.sort((a, b) => (a.getAttribute('class').length - b.getAttribute('class').length)).forEach((l) => linesG.appendChild(l));

    const leafOrder = rows.filter((n) => n !== fNode && (!n.kids.length || closed.has(n))).sort((a, b) => b.total - a.total);
    const marks = [], late = [];
    // 막대는 글자 밑에
    const barsG = ctx.el('g');
    const rowsG = ctx.el('g');   // 이름·값 글자를 한 묶음으로 등장(요소 수를 줄여 가볍게)
    const rad = parseFloat(ctx.css('--mark-radius')) || 0;
    rows.forEach((n) => {
      if (n === fNode) return;
      const gg = ctx.el('g', null, rowsG);
      const hot = onPath.has(n), isRoot = n === root;
      folder(n, hot ? 'viz-mark is-focus' : ctx.step(isRoot ? 0 : Math.min(4, n.depth + 1)), gg);
      const nx = xi(n) + iw + fs * 0.5;
      const size = isRoot ? ctx.fs(18) : fs;
      const folded = closed.has(n) ? ` (${n.kids.length})` : '';
      ctx.text(gg, n.label + folded, { x: nx, y: n.cy, size, cls: hot || isRoot ? 'viz-label is-focus' : 'viz-label', weight: isRoot || hot ? 700 : null, maxW: Math.max(fs * 2, xz - nx - fs * 0.8), keep: false });
      const val = ctx.fmt(n.raw === undefined && !n.kids.length ? 0 : n.total, { unit, digits: 0 });
      if (!n.kids.length || closed.has(n)) {
        // 끝 폴더(또는 접은 폴더): 파일 수 막대
        const st = Math.min(4, Math.floor(leafOrder.indexOf(n) * 5 / Math.max(1, leafOrder.length)));
        const bh = Math.min(n.h * 0.78, fs * 2);
        const bw = Math.max(2, n.total / vmax * (Z - fs * 3.2));
        const b = ctx.el('rect', { class: ctx.step(st), x: xz, y: n.cy - bh / 2, width: bw, height: bh, rx: Math.min(rad, bh / 2) }, barsG);
        marks.push(b);
        ctx.labelIn(rowsG, { box: { x: xz, y: n.cy - bh / 2, w: bw, h: bh }, value: ctx.fmt(n.total, { unit: false, digits: 0 }), unit, step: st + 1 });
      } else {
        // 위 단 폴더: 아래 합계
        ctx.text(gg, `합계 ${val}`, { x: xz, y: n.cy, size: ctx.fs(14), cls: 'viz-tick', maxW: Z, keep: false });
      }
    });

    // 강조 폴더 줄: 아이콘 앞에서 오른쪽 끝까지 강조 면. 이름·비중은 왼쪽, 파일 수는 줄 끝
    let face = null, num = null, icon = null;
    if (fNode && rows.includes(fNode)) {
      const x0 = Math.max(0, xi(fNode) - fs * 0.45);
      const box = { x: x0, y: fNode.y, w: W - x0, h: fNode.h, r: Math.max(rad * 2, 6) };
      face = ctx.focusFill(ctx.svg, box, { dir: 'x' });
      icon = folder(fNode, 'viz-dot-on', ctx.svg);
      const sub = d.sub !== undefined && d.sub !== null ? String(d.sub) : `전체 ${ctx.fmt(root.total, { unit, digits: 0 })} 가운데 ${ctx.fmt(ctx.div(fNode.total, root.total) * 100, { unit: '%', digits: 0 })}`;
      const nb = { x: xi(fNode) + iw, y: fNode.y, w: W - xi(fNode) - iw, h: fNode.h };
      for (const t of [{ label: fNode.label, sub }, { label: fNode.label }, {}, { min: ctx.fs(22) }]) {
        const res = ctx.numberIn(ctx.svg, { box: nb, value: fNode.raw === undefined ? 0 : fNode.total, unit, digits: 0, on: face, out: 'none', align: 'split', ...t });
        if (res.g) { num = res; break; }
      }
      if (!num) ctx.text(ctx.svg, fNode.label, { x: nb.x + fs * 0.6, y: fNode.cy, size: fs, cls: 'viz-in-name on-focus', maxW: nb.w - fs * 1.2 });
    }
    if (cut) late.push(ctx.text(rowsG, `외 ${cut}개`, { x: 0, y: H - moreH / 2, size: ctx.fs(14), cls: 'viz-tick' }));

    // 줄이 많아도 등장 전체가 길어지지 않게 간격을 나눠 씀
    const stg = (list, span) => Math.min(30, span / Math.max(1, list.length));
    ctx.enter(linesG, { kind: 'fade', delay: 0, duration: 500 });
    ctx.enter(rowsG, { kind: 'fade', dx: -6, delay: 150, duration: 500 });
    const t1 = ctx.enter(marks, { kind: 'grow', axis: 'x', delay: 400, stagger: stg(marks, 300), duration: 450 });
    const t0 = ctx.enter([face, icon].filter(Boolean), { kind: 'fade', dx: -16, delay: 450, duration: 550 });
    ctx.enter(num && num.g, { kind: 'fade', delay: Math.max(t0, t1) - 300, duration: 450 });
  }
});
