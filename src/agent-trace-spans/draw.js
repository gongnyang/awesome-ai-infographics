/* 에이전트 실행 추적(스팬 트리 + 시간 막대): 한 줄 = 스팬 하나. 왼쪽은 들여쓴 호출 트리(누가 누구를 불렀나),
   오른쪽은 같은 줄의 시간 막대(언제 시작해 언제 끝났나). 하위 호출을 품은 단계는 옅은 톤 + 가는 테 캡슐(안에 하위 막대가 들어간 그릇),
   직접 일한 단계는 남색 가는 막대(종류마다 짙기). 종류는 트리 마디 모양(○ ● ■ ◆ ▲, 흰 고리 + 남색 심)으로 가름.
   자기 일로 가장 오래 걸린 스팬 하나만 강조색 막대. 그 막대 아래(비어 있으면, 아니면 위) 빈 칸으로 받침이 이어져 걸린 시간이 그 안에.
   뿌리에서 그 스팬까지 부모 사슬은 짙은 남색 선, 강조로 들어오는 마지막 이음만 그라디언트. 킷 v1.4 */
VIZ.define({
  schema: { rows: { min: 2, max: 14, row: { label: 'text', parent: 'text?', start: 'num', end: 'num', kind: 'text?' } } },
  fields: { kinds: 'list?', sub: 'text?' },
  draw(ctx, d) {
    const { W, H } = ctx;
    if (W < 160 || H < 120) return ctx.empty('그릴 자리가 너무 좁음');

    // 스팬: 이름이 같으면 처음 것만, 끝이 시작보다 늦은 것만
    const byName = new Map();
    d.rows.forEach((r, i) => {
      const k = String(r.label).trim();
      if (!k || byName.has(k) || !(r.end > r.start)) return;
      const pa = r.parent === undefined || r.parent === null ? '' : String(r.parent).trim();
      const kd = r.kind === undefined || r.kind === null ? '' : String(r.kind).trim();
      byName.set(k, { label: k, parent: pa, kind: kd, start: r.start, end: r.end, dur: r.end - r.start, i, kids: [] });
    });
    const all = [...byName.values()];
    const root = all.find((s) => !s.parent || !byName.has(s.parent) || s.parent === s.label);
    if (!root) return ctx.empty('뿌리 스팬(부모 없는 행)이 없음');
    const seen = new Set([root.label]), queue = [root];
    root.depth = 0;
    while (queue.length) {
      const p = queue.shift();
      all.filter((s) => !seen.has(s.label) && s.parent === p.label && p.depth < 5)
        .sort((a, b) => a.start - b.start || a.i - b.i)
        .forEach((s) => { seen.add(s.label); s.depth = p.depth + 1; s.up = p; p.kids.push(s); queue.push(s); });
    }
    const spans = [];
    const walk = (s) => { spans.push(s); s.kids.forEach(walk); };
    walk(root);
    if (spans.length < 2) return ctx.empty('뿌리 아래 스팬이 없음');

    // 자기 시간: 걸린 시간에서 하위 호출이 덮은 구간을 뺌
    spans.forEach((s) => {
      const iv = s.kids.map((k) => [Math.max(k.start, s.start), Math.min(k.end, s.end)]).filter(([a, b]) => b > a).sort((a, b) => a[0] - b[0]);
      let cov = 0, e = -Infinity;
      iv.forEach(([a, b]) => { if (b > e) { cov += b - Math.max(a, e); e = b; } });
      s.self = s.dur - cov;
    });
    const T0 = Math.min(...spans.map((s) => s.start)), T1 = Math.max(...spans.map((s) => s.end)), TT = T1 - T0;
    const pool = spans.slice(1);
    const fi = ctx.focus(pool, undefined, { by: 'self', name: 'label', fallback: 'max' });
    const fsp = fi >= 0 ? pool[fi] : null;
    const chain = new Set();
    if (fsp) for (let p = fsp; p; p = p.up) chain.add(p);

    // 종류: kinds 순서, 빠진 것은 나온 순서. 마디 모양은 이 순서로
    const kinds = [];
    const addK = (v) => { const s = v === undefined || v === null ? '' : String(v).trim(); if (s && !kinds.includes(s)) kinds.push(s); };
    (Array.isArray(d.kinds) ? d.kinds : []).forEach(addK);
    spans.forEach((s) => addK(s.kind));
    const kOf = (s) => (s.kind ? kinds.indexOf(s.kind) : -1);

    const fs = ctx.fs(15), vs = ctx.fs(15), ts = ctx.fs(14);
    const rmin = fs * 1.6;
    // 줄 고르기: 다 안 들어가면 시간 눈금 줄부터 빼고, 그다음 사슬 밖 가장 깊고 짧은 스팬부터 숨김(자식이 보이는 마디는 안 숨김)
    let th = ts * 1.9;
    const fits = (m, more) => (m + (more ? 1 : 0)) * rmin + th <= H;
    const vis = new Set(spans);
    if (!fits(vis.size, false)) th = 0;
    while (!fits(vis.size, vis.size < spans.length) && vis.size > chain.size) {
      const cand = spans.filter((s) => vis.has(s) && !chain.has(s) && !s.kids.some((k) => vis.has(k)));
      if (!cand.length) break;
      cand.sort((a, b) => b.depth - a.depth || a.dur - b.dur || b.i - a.i);
      vis.delete(cand[0]);
    }
    const rows = spans.filter((s) => vis.has(s));
    const hidden = spans.length - rows.length;
    rows.forEach((s) => { s.vk = s.kids.filter((k) => vis.has(k)); });

    // 줄 높이: 모두 같게(격자 정렬). 판을 다 채움
    const slots = rows.length + (hidden ? 1 : 0);
    const rh = (H - th) / Math.max(1, slots);
    rows.forEach((s, k) => { s.h = rh; s.y = th + k * rh; s.cy = s.y + rh / 2; s.k = k; });

    // 트리 칸 폭: 들여쓰기 + 마디 + 이름. 판 폭 20-36%
    const ind = ctx.clamp(fs * 1.15, 14, 26), gr = ctx.clamp(fs * 0.38, 5, 8), lpad = gr + 3;
    const want = Math.max(...rows.map((s) => lpad + s.depth * ind + gr * 2 + fs * 0.5 + ctx.measure(s.label, { size: fs, cls: 'viz-label', weight: s === fsp ? 700 : 500 })));
    const treeW = ctx.clamp(want + fs * 0.8, W * 0.2, W * (ctx.narrow ? 0.4 : 0.34));
    const gx = ctx.clamp(fs * 0.9, 10, 22);
    const xL = treeW + gx, xR = W - 2;
    const tx = ctx.linear([T0, T1 > T0 ? T1 : T0 + 1], [xL, xR]);
    const gxOf = (s) => lpad + s.depth * ind;

    const unit = d.unit || '';
    const fmtV = (v) => ctx.fmt(v, { digits: 1, unit });
    const tree = [], hot = [], bars = [], late = [];

    // 시간 눈금(글자만)
    if (th) {
      const tk = ctx.ticks(T0, T1, ctx.narrow ? 3 : 5).values.filter((t) => t >= T0 && t <= T1);
      let last = -Infinity;
      tk.forEach((t, k) => {
        let s = ctx.fmt(t, { digits: 1, unit: k === tk.length - 1 ? unit : '' });
        if (ctx.measure(s, { size: ts, cls: 'viz-tick' }) > ts * 5) s = ctx.fmt(t, { digits: 1, unit: '' });
        const w = ctx.measure(s, { size: ts, cls: 'viz-tick' });
        const x = ctx.clamp(tx(t), xL + w / 2, W - w / 2);
        if (x - w / 2 < last + ts * 0.8) return;
        last = x + w / 2;
        late.push(ctx.text(ctx.svg, s, { x, y: th * 0.42, size: ts, cls: 'viz-tick', anchor: 'middle' }));
      });
    }

    // 막대 높이: 그릇(하위 품은 단계)은 bh, 직접 일한 막대는 가는 막대, 강조 막대는 그 사이 굵기
    const bh = Math.max(8, Math.min(rh * 0.62, fs * 1.75));
    const lh = Math.max(4, Math.round(bh * 0.42));
    const fh = Math.max(lh + 4, Math.round(bh * 0.78));

    // 막대 옆 값 글자가 차지하는 범위(받침이 피할 자리 계산용)
    const vw = (s) => ctx.measure(fmtV(s.dur), { size: vs, cls: 'viz-value' }) + vs * 0.9;
    const occ = (s) => {
      if (s === fsp) return [tx(s.start), tx(s.end)];
      const x0 = tx(s.start), x1 = Math.max(x0 + 2, tx(s.end));
      if (s.vk.length) return [x0, x1];
      return W - x1 >= vw(s) ? [x0, x1 + vw(s)] : [x0 - vw(s), x1];
    };

    // 강조 표식 꼴 정하기: 강조 막대 + 아래(또는 위) 빈 줄로 이어진 받침
    let shape = null, plinth = null;
    if (fsp) {
      const x0 = tx(fsp.start), x1 = Math.max(x0 + 4, tx(fsp.end));
      const by = fsp.cy - fh / 2;
      const gap = Math.max(4, rh * 0.18);
      const pwWant = Math.max(fs * 9, Math.min(W * 0.32, fs * 15));
      const tryDir = (down) => {
        // 강조 줄에서 위·아래로 이어진 줄 중, 받침 자리 [x0, x0 + pw]에 걸리는 막대가 없는 줄 수
        const pw = Math.min(pwWant, W - x0 - 2);
        const pr = down ? rows.slice(fsp.k + 1) : rows.slice(0, fsp.k).reverse();
        let n = 0, xr = x0 + pw;
        for (const s of pr) {
          const [a, b] = occ(s);
          if (b > x0 - gap && a < x0 + pw + gap) { if (a > x0 + fs * 7 + gap) { xr = Math.min(xr, a - gap); n++; continue; } break; }
          n++;
        }
        const room = n * rh + (rh / 2 - fh / 2) - gap;
        return { down, room, pw: xr - x0 };
      };
      const cands = [tryDir(true), tryDir(false)].filter((c) => c.room >= fs * 3.2 && c.pw >= fs * 6);
      const pick = cands.sort((a, b) => b.room * b.pw - a.room * a.pw)[0];
      if (pick) {
        const ph = Math.min(pick.room, Math.max(fs * 4.2, Math.min(H * 0.2, fs * 6.4)));
        const pw = pick.pw;
        const py = pick.down ? by + fh : by - ph;
        plinth = { x: x0, y: py, w: pw, h: ph };
        const r = Math.min(fh / 2, 8), r2 = Math.min(12, ph / 3), fl = Math.min(10, Math.max(0, x1 - x0 - pw) * 0.6, ph / 3);
        const bx1 = Math.max(x1, x0 + pw);   // 받침이 막대보다 넓으면 막대도 받침 폭까지
        let dd;
        if (pick.down) {
          const yb = by + fh, ye = py + ph;
          dd = `M${x0 + r},${by} H${bx1 - r} Q${bx1},${by} ${bx1},${by + r} V${yb - r} Q${bx1},${yb} ${bx1 - r},${yb}`
            + (bx1 - (x0 + pw) > fl + r ? ` H${x0 + pw + fl} Q${x0 + pw},${yb} ${x0 + pw},${yb + fl}` : ` H${x0 + pw}`)
            + ` V${ye - r2} Q${x0 + pw},${ye} ${x0 + pw - r2},${ye} H${x0 + r2} Q${x0},${ye} ${x0},${ye - r2} V${by + r} Q${x0},${by} ${x0 + r},${by} Z`;
        } else {
          const yt = by, ye = py;
          dd = `M${x0 + r2},${ye} H${x0 + pw - r2} Q${x0 + pw},${ye} ${x0 + pw},${ye + r2}`
            + (bx1 - (x0 + pw) > fl + r ? ` V${yt - fl} Q${x0 + pw},${yt} ${x0 + pw + fl},${yt} H${bx1 - r} Q${bx1},${yt} ${bx1},${yt + r}` : ` V${yt}`)
            + ` V${by + fh - r} Q${bx1},${by + fh} ${bx1 - r},${by + fh} H${x0 + r} Q${x0},${by + fh} ${x0},${by + fh - r} V${ye + r2} Q${x0},${ye} ${x0 + r2},${ye} Z`;
        }
        shape = { d: dd };
      } else {
        // 받침 자리가 없으면 강조 막대를 줄 높이만큼 키워 그 안에
        const hh = Math.min(rh * 0.92, fh * 1.8);
        shape = { x: x0, y: fsp.cy - hh / 2, w: x1 - x0, h: hh, r: Math.min(8, hh / 4) };
        plinth = { x: x0, y: fsp.cy - hh / 2, w: x1 - x0, h: hh };
      }
    }

    // 트리 연결선: 부모 마디 아래에서 내려와 둥글게 꺾여 자식 마디로. 사슬은 짙은 남색, 강조로 들어오는 이음만 그라디언트
    const elbow = (p, c) => {
      const px = gxOf(p), py = p.cy + gr + 1, cx = gxOf(c) - gr - 3, rr = Math.min(ind * 0.45, Math.abs(c.cy - py) * 0.5);
      return `M${px},${py} V${c.cy - rr} Q${px},${c.cy} ${px + rr},${c.cy} H${Math.max(px + rr, cx)}`;
    };
    rows.forEach((p) => p.vk.forEach((c) => {
      const on = chain.has(c);
      const ln = ctx.el('path', { class: on ? 'viz-pipe r1' : 'viz-pipe r4', d: elbow(p, c) });
      ln.style.strokeWidth = on ? `${ctx.clamp(fs * 0.14, 1.75, 2.5)}px` : '1px';
      if (c === fsp) ln.style.stroke = ctx.focusStroke({ x1: gxOf(p), y1: p.cy, x2: gxOf(c), y2: c.cy });
      (on ? hot : tree).push(ln);
    }));

    // 마디: 흰 고리 + 남색 심. 종류 순서대로 ○ ● ■ ◆ ▲
    const glyph = (s) => {
      const x = gxOf(s), y = s.cy, r = gr, k = kOf(s), shp = k < 0 ? 1 : k % 5, isF = s === fsp;
      const g = ctx.el('g', null);
      const outline = (rr) => {
        if (shp === 2) return ctx.el('rect', { x: x - rr * 0.9, y: y - rr * 0.9, width: rr * 1.8, height: rr * 1.8, rx: rr * 0.3 }, g);
        if (shp === 3) return ctx.el('path', { d: `M${x},${y - rr * 1.25} L${x + rr * 1.25},${y} L${x},${y + rr * 1.25} L${x - rr * 1.25},${y} Z` }, g);
        if (shp === 4) return ctx.el('path', { d: `M${x},${y - rr * 1.15} L${x + rr * 1.15},${y + rr * 0.85} L${x - rr * 1.15},${y + rr * 0.85} Z` }, g);
        return ctx.el('circle', { cx: x, cy: y, r: rr }, g);
      };
      const o = outline(r);
      o.setAttribute('class', 'viz-node');
      if (chain.has(s)) { o.style.stroke = 'var(--ink-ramp-1)'; o.style.strokeWidth = '1.75px'; }
      if (isF) { o.style.stroke = 'none'; o.style.fill = 'var(--mark-focus)'; }
      if (shp !== 0) {
        const c = outline(r * 0.42);
        c.setAttribute('class', isF ? 'viz-on-dot' : 'viz-core');
      }
      return g;
    };
    rows.forEach((s) => { (chain.has(s) ? hot : tree).push(glyph(s)); });

    // 트리 이름
    rows.forEach((s) => {
      const isF = s === fsp, x = gxOf(s) + gr * 1.25 + fs * 0.45;
      const mw = treeW - x - fs * 0.3;
      if (mw < fs * 1.5) return;
      late.push(ctx.text(ctx.svg, s.label, { x, y: s.cy, size: fs, cls: isF || chain.has(s) ? 'viz-label is-focus' : 'viz-label', maxW: mw, weight: isF ? 700 : chain.has(s) ? 650 : 500, keep: false }));
    });
    if (hidden) {
      const y = th + rows.length * rh + rh / 2;
      late.push(ctx.text(ctx.svg, `외 ${hidden}개`, { x: lpad + ind, y, size: ts, cls: 'viz-tick', maxW: treeW - lpad - ind, keep: false }));
    }

    // 시간 막대: 하위 호출을 품은 단계는 캡슐 그릇(값은 안), 직접 일한 단계는 가는 남색 막대(값은 바깥)
    rows.forEach((s) => {
      if (s === fsp) return;
      const x0 = tx(s.start), x1 = Math.max(x0 + 2, tx(s.end)), on = chain.has(s);
      let r;
      if (s.vk.length) {
        r = ctx.el('rect', { class: 'viz-cap', x: x0, y: s.cy - bh / 2, width: x1 - x0, height: bh, rx: bh / 2 });
        if (on) { r.style.stroke = 'var(--ink-ramp-2)'; r.style.strokeWidth = '1.25px'; }
        const t = fmtV(s.dur), w = ctx.measure(t, { size: vs, cls: 'viz-value' });
        if (x1 - x0 >= w + bh) late.push(ctx.text(ctx.svg, t, { x: x0 + bh * 0.55, y: s.cy, size: vs, cls: on ? 'viz-value is-focus' : 'viz-value', keep: false }));
        else if (W - x1 >= w + vs) late.push(ctx.text(ctx.svg, t, { x: x1 + vs * 0.5, y: s.cy, size: vs, cls: 'viz-value', keep: false }));
      } else {
        const k = kOf(s);
        const ramp = k < 0 ? 3 : 2 + (k % 3);
        r = ctx.el('rect', { x: x0, y: s.cy - lh / 2, width: x1 - x0, height: lh, rx: lh / 2 });
        r.style.fill = `var(--ink-ramp-${ramp})`;
        const t = fmtV(s.dur), w = ctx.measure(t, { size: vs, cls: 'viz-value' });
        if (W - x1 >= w + vs) late.push(ctx.text(ctx.svg, t, { x: x1 + vs * 0.45, y: s.cy, size: vs, cls: 'viz-value', keep: false }));
        else if (x0 - xL >= w + vs) late.push(ctx.text(ctx.svg, t, { x: x0 - vs * 0.45, y: s.cy, size: vs, cls: 'viz-value', anchor: 'end', keep: false }));
      }
      ctx.el('title', null, r).textContent = `${s.label} ${fmtV(s.dur)}`;
      bars.push(r);
    });

    // 강조 스팬: 강조 막대와 이어진 받침, 받침 안에 걸린 시간
    let face = null, num = null;
    if (fsp && shape) {
      face = ctx.focusFill(ctx.svg, shape, { dir: 'x' });
      ctx.el('title', null, face).textContent = `${fsp.label} ${fmtV(fsp.dur)}`;
      const sub = d.sub !== undefined ? d.sub : `전체 실행의 ${ctx.fmt(ctx.div(fsp.dur * 100, TT), { format: 'percent', digits: 0 })}`;
      const base = { box: plinth, value: fsp.dur, unit, digits: 1, on: face, out: 'none', align: 'bl', kind: 'diagram' };
      for (const t of [{ label: fsp.kind || undefined, sub }, { sub }, {}, { unit: '' }]) {
        num = ctx.numberIn(ctx.svg, { ...base, ...t, shrink: false });
        if (num.g && (t.label || t.sub) && num.size < fs * 3.2) { num.g.remove(); num.g = null; continue; }
        if (num.g) break;
      }
      if (!num.g) num = null;
    }

    const t1 = ctx.enter(tree, { kind: 'fade', delay: 0, stagger: 20, duration: 380 });
    const t2 = ctx.enter(bars, { kind: 'grow', axis: 'x', delay: 150, stagger: 45, duration: 420 });
    const t3 = ctx.enter(hot, { kind: 'fade', delay: t1 - 200, stagger: 40, duration: 380 });
    const t4 = face ? ctx.enter(face, { kind: 'grow', axis: 'x', delay: Math.max(t2, t3) - 300, duration: 600 }) : 0;
    ctx.enter(num && num.g, { kind: 'fade', delay: t4 - 150, duration: 420 });
    ctx.enter(late, { kind: 'fade', delay: t2 - 250, duration: 350 });
  }
});
