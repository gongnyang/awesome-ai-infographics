/* 쿼리 계획 나무(EXPLAIN): 뿌리(마지막 연산)가 맨 위, 표 읽기 마디가 맨 아래. 아래 마디가 위 마디로 줄을 넘기는 남색 관의 굵기 = 넘긴 줄 수.
   비강조 마디는 흰 면 + 1px 테 상자 안에 이름, 고정폭 영어 꼬리표, 그 마디에서만 걸린 시간과 가는 시간 막대(가장 오래 걸린 마디 대비 길이).
   가장 오래 걸린 마디 하나만 강조 면 상자로 칠해 걸린 시간과 전체 대비 몫을 넣음. 관 옆에 줄 수.
   킷 v1.4(viz-box, viz-pipe, viz-pipe.is-tube, numberIn kind:'diagram') */
VIZ.define({
  schema: { rows: { min: 2, max: 8, row: { label: 'text', rows: 'num', ms: 'num' } } },
  fields: { timeUnit: 'text?', sub: 'text?' },
  draw(ctx, d) {
    const { W, H } = ctx;
    if (W < 200 || H < 150) return ctx.empty('그릴 자리가 너무 좁음');
    const str = (v) => (v === undefined || v === null ? '' : String(v).trim());
    const nodes = new Map();
    d.rows.forEach((r) => {
      const k = str(r.label);
      if (!k || nodes.has(k)) return;
      nodes.set(k, { label: k, tag: str(r.tag), parent: str(r.parent), rows: Math.max(0, r.rows), ms: Math.max(0, r.ms), kids: [] });
    });
    const all = [...nodes.values()];
    const root = all.find((n) => !n.parent || !nodes.has(n.parent) || n.parent === n.label);
    if (!root) return ctx.empty('뿌리(부모 없는 행)가 없음');
    root.depth = 0;
    const seen = new Set([root.label]), q = [root], list = [root];
    while (q.length) {
      const p = q.shift();
      all.forEach((n) => { if (!seen.has(n.label) && n.parent === p.label && p.depth < 3) { seen.add(n.label); n.depth = p.depth + 1; n.up = p; p.kids.push(n); q.push(n); list.push(n); } });
    }
    const D = Math.max(...list.map((n) => n.depth)) + 1;
    const totalMs = list.reduce((s, n) => s + n.ms, 0);
    const maxMs = Math.max(1e-9, ...list.map((n) => n.ms)), maxRows = Math.max(...list.map((n) => n.rows), 1);
    list.forEach((n) => { n.v = n.ms; });
    const fi = ctx.focus(list, undefined, { by: 'v', fallback: 'max' });
    const fnode = fi >= 0 ? list[fi] : null;
    const unit = str(d.unit), tu = d.timeUnit === undefined ? 'ms' : str(d.timeUnit);
    const rowsText = (v) => ctx.fmt(v, { unit: false, format: v >= 1e4 ? 'compact' : 'integer' }) + (unit ? ' ' + unit : '');
    const msText = (v) => ctx.fmt(v, { unit: false, format: 'integer' }) + (tu ? ' ' + tu : '');
    const small = W < 560 || H < 340;

    const f = ctx.fs(16), ft = ctx.fs(14);
    const mw = (s, size, cls) => (s ? ctx.measure(s, { size, cls }) : 0);
    const pad = small ? ctx.clamp(f * 0.45, 5, 9) : ctx.clamp(f * 0.7, 8, 14);

    // 세로: 보통 마디는 이름 · 꼬리표와 시간 · 시간 막대 세 줄, 강조 마디는 그 1.45배. 남는 높이는 층 사이 관 자리
    const barH = small ? 4 : 6;
    const nh = Math.max(pad * 2 + f * 1.25 + ft * 1.3 + (small ? 0 : barH + ft * 0.5), small ? 0 : Math.min(H * 0.19, 110));
    const fd = fnode ? fnode.depth : -1;
    let hF = fnode ? Math.min(nh * 1.5, H * 0.38) : nh;
    if (fnode && nh * (D - 1) + hF + (D - 1) * f * 1.6 > H) hF = Math.max(nh, H - (D - 1) * (nh + f * 1.6));
    const lvH = Array.from({ length: D }, (_, i) => (i === fd ? hF : nh));
    const gapV = Math.max(f * 1.6, (H - lvH.reduce((s, x) => s + x, 0)) / Math.max(1, D - 1));
    const lvY = [];
    let yy = 0;
    for (let i = 0; i < D; i++) { lvY.push(yy); yy += lvH[i] + gapV; }
    // 층마다 아래 끝을 맞춤(강조 층은 위로 자람)
    list.forEach((n) => { n.h = n === fnode ? hF : nh; n.y = lvY[n.depth] + (lvH[n.depth] - n.h); });

    // 가로: 마디 폭은 글이 드는 폭(강조 마디는 숫자 자리로 넓힘). 잎부터 왼쪽→오른쪽, 부모는 아이들 가운데
    const minW = (n) => Math.min(W * 0.46, Math.max(mw(n.label, f, 'viz-label'), mw(n.tag, ft, 'viz-tick viz-mono') + mw(msText(n.ms), ft, 'viz-value') + ft * 1.2) + pad * 2);
    list.forEach((n) => { n.w = n === fnode ? Math.min(W * 0.5, Math.max(minW(n) * 1.15, W * 0.4)) : Math.min(W * 0.46, Math.max(minW(n), W * 0.2)); });
    const gx = ctx.clamp(W * 0.05, 14, 60);
    const leaves = [];
    const walk = (n) => { if (!n.kids.length) leaves.push(n); else n.kids.forEach(walk); };
    walk(root);
    let leafTot = leaves.reduce((s, n) => s + n.w, 0) + gx * (leaves.length - 1);
    if (leafTot > W) {
      const sc = (W - gx * (leaves.length - 1)) / (leafTot - gx * (leaves.length - 1));
      leaves.forEach((n) => { n.w *= sc; });
      leafTot = W;
    }
    let x = Math.max(0, (W - leafTot) / 2);
    leaves.forEach((n) => { n.x = x; x += n.w + gx; });
    const place = (n) => {
      if (!n.kids.length) return n.x + n.w / 2;
      const cs = n.kids.map(place);
      const c = cs.reduce((s, v) => s + v, 0) / cs.length;
      n.x = ctx.clamp(c - n.w / 2, 0, W - n.w);
      return n.x + n.w / 2;
    };
    place(root);

    // 관: 아이 윗변 → 부모 아랫변(아이 차례로 나란히). 굵기 = 넘긴 줄 수
    const gPipe = ctx.el('g'), gPipeT = ctx.el('g');
    const tCap = ctx.clamp(Math.min(W * 0.03, H * 0.05), 8, 24);
    list.forEach((p) => {
      if (!p.kids.length) return;
      const tMax = Math.min(p.w * 0.7 / p.kids.length, tCap);
      const ts = p.kids.map((c) => Math.max(2, (c.rows / maxRows) * tMax));
      const span = ts.reduce((s, t) => s + t, 0) + (p.kids.length - 1) * 3;
      let ex = p.x + p.w / 2 - span / 2;
      p.kids.forEach((c, i) => {
        const t = ts[i];
        const ctr = ctx.clamp(c.x + c.w / 2, c.x + t / 2 + 8, c.x + c.w - t / 2 - 8);
        const a0 = ctr - t / 2, b0 = ex, yb = c.y, yt = p.y + p.h, my = (yb + yt) / 2;
        const path = ctx.el('path', { class: 'viz-pipe', d: `M${a0},${yb} C${a0},${my} ${b0},${my} ${b0},${yt} L${b0 + t},${yt} C${b0 + t},${my} ${a0 + t},${my} ${a0 + t},${yb} Z` }, gPipe);
        path.style.stroke = 'none';
        path.style.fill = c.rows >= maxRows * 0.5 ? 'var(--ink-ramp-2)' : 'var(--ink-ramp-3)';
        ctx.el('title', null, path).textContent = `${c.label} → ${p.label} ${rowsText(c.rows)}`;
        // 줄 수: 관 가운데 옆(마지막 아이는 오른쪽, 나머지는 왼쪽)
        const midX = (a0 + b0) / 2 + t / 2, right = i === p.kids.length - 1 || p.kids.length === 1;
        const s = rowsText(c.rows), sw = mw(s, ft, 'viz-value');
        if (yb - yt >= ft * 1.4) {
          const tx = right ? midX + t / 2 + 8 : midX - t / 2 - 8;
          if ((right && tx + sw <= W) || (!right && tx - sw >= 0)) ctx.text(gPipeT, s, { x: tx, y: my, size: ft, cls: 'viz-value', weight: 650, anchor: right ? 'start' : 'end', keep: false });
        }
        ex += t + 3;
      });
    });

    // 보통 마디: 흰 상자 + 이름 / 꼬리표 · 시간 / 시간 막대
    const gNode = ctx.el('g');
    list.forEach((n) => {
      if (n === fnode) return;
      const r = ctx.el('rect', { class: 'viz-box', x: n.x + 0.5, y: n.y + 0.5, width: n.w - 1, height: n.h - 1, rx: 10 }, gNode);
      ctx.el('title', null, r).textContent = `${n.label} ${msText(n.ms)}`;
      const iw = n.w - pad * 2;
      const ly = n.y + pad + f * 0.62;
      ctx.text(gNode, n.label, { x: n.x + pad, y: ly, size: f, cls: 'viz-label is-focus', weight: 650, maxW: iw, keep: false });
      const tm = msText(n.ms), tmw = mw(tm, ft, 'viz-value');
      const ty = ly + f * 0.62 + ft * 0.75;
      ctx.text(gNode, tm, { x: n.x + n.w - pad, y: ty, size: ft, cls: 'viz-value', weight: 650, anchor: 'end', keep: false });
      if (n.tag && iw - tmw - ft * 0.6 >= ft * 2) ctx.text(gNode, n.tag, { x: n.x + pad, y: ty, size: ft, cls: 'viz-tick viz-mono', maxW: iw - tmw - ft * 0.6, keep: false });
      if (!small) {
        const by = n.y + n.h - pad - barH;
        ctx.el('rect', { class: 'viz-pipe is-tube', x: n.x + pad, y: by, width: iw, height: barH, rx: barH / 2 }, gNode);
        const bw = Math.max(barH, (n.ms / maxMs) * iw);
        const b = ctx.el('rect', { class: 'viz-pipe', x: n.x + pad, y: by, width: bw, height: barH, rx: barH / 2 }, gNode);
        b.style.stroke = 'none'; b.style.fill = 'var(--ink-ramp-2)';
      }
    });

    // 강조 마디
    let face = null, num = null;
    if (fnode) {
      const n = fnode;
      const box = { x: n.x, y: n.y, w: n.w, h: n.h };
      face = ctx.focusFill(ctx.svg, { ...box, r: 14 }, { dir: 'x' });
      const share = ctx.fmt(ctx.div(n.ms * 100, totalMs), { format: 'percent', digits: 0 });
      const sub = d.sub !== undefined ? str(d.sub) : (n.tag ? n.tag + ' · ' : '') + '전체 시간의 ' + share;
      const val = ctx.fmt(n.ms, { unit: false, format: 'integer' });
      const side = false, split = false;
      const nbox = side || split ? box : { ...box, w: Math.min(box.w, box.h * 2.5) };
      const base = { box: nbox, value: val, unit: tu ? (side ? tu : ' ' + tu) : '', on: face, out: 'none', kind: 'diagram', align: split ? 'split' : side ? 'side' : 'bl', labelLines: 2, labelMaxW: side ? box.w * 0.46 : undefined };
      const big = Math.max(ctx.fs(24), Math.min(box.h * (side ? 0.55 : 0.4), 84));
      for (const t of [{ label: n.label, sub, shrink: false, min: big }, { label: n.label, sub, shrink: false, min: Math.min(big, ctx.fs(30)) }, { label: n.label, sub: '전체 시간의 ' + share, shrink: false, min: Math.min(big, ctx.fs(30)) }, { label: n.label, shrink: false, min: ctx.fs(22) }, { min: ctx.fs(20) }]) {
        num = ctx.numberIn(ctx.svg, { ...base, ...t });
        if (num.g) break;
      }
      ctx.el('title', null, face).textContent = `${n.label} ${msText(n.ms)} · 전체 시간의 ${share}`;
    }

    // 등장: 마디 → 관(아래에서 위로) → 강조 면 → 숫자
    const t1 = ctx.enter(gNode, { kind: 'fade', delay: 40, duration: 340 });
    const t2 = ctx.enter(gPipe, { kind: 'grow', axis: 'y', delay: t1 * 0.5, duration: 560 });
    const t3 = face ? ctx.enter(face, { kind: 'grow', axis: 'x', delay: t1 * 0.7, duration: 520 }) : t1;
    ctx.enter([num && num.g, gPipeT], { kind: 'fade', delay: Math.max(t2, t3) * 0.85, duration: 360 });
  }
});
