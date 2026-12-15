/* 왼쪽에서 펼친 지표 나무(덴드로그램): 뿌리 → 가지 → 잎. 가지는 곡선으로 갈라지고 잎은 오른쪽 열의 막대(값 길이)로 끝남.
   목표를 끌어내린 잎 하나는 줄을 넓혀 강조 면으로 칠해 그 안에 이름과 값, 목표까지 남은 틈은 옅은 면. 뿌리에서 그 잎까지 가는 길만 진한 선. 킷 v1.2 */
VIZ.define({
  schema: { rows: { min: 2, max: 30, row: { label: 'text', parent: 'text?', value: 'num?' } } },
  fields: { target: 'num?', sub: 'text?' },
  draw(ctx, d) {
    const { W, H } = ctx;
    if (W < 120 || H < 80) return ctx.empty('그릴 자리가 너무 좁음');
    // 마디: 이름이 같으면 처음 것만. 뿌리는 부모가 없거나 부모를 못 찾는 첫 행
    const nodes = new Map();
    d.rows.forEach((r) => { const k = String(r.label); if (!nodes.has(k)) nodes.set(k, { label: k, parent: r.parent === undefined || r.parent === null ? '' : String(r.parent), value: r.value, kids: [] }); });
    const all = [...nodes.values()];
    const root = all.find((n) => !n.parent || !nodes.has(n.parent) || n.parent === n.label);
    if (!root) return ctx.empty('뿌리(부모 없는 행)가 없음');
    const seen = new Set([root.label]);
    const queue = [root];
    root.depth = 0;
    while (queue.length) {
      const p = queue.shift();
      all.forEach((n) => { if (!seen.has(n.label) && n.parent === p.label) { seen.add(n.label); n.depth = p.depth + 1; n.up = p; p.kids.push(n); queue.push(n); } });
    }
    if (!root.kids.length) return ctx.empty('가지가 없음');
    let leaves = [];
    const walk = (n) => { if (!n.kids.length) leaves.push(n); else n.kids.forEach(walk); };
    walk(root);
    leaves.forEach((n) => { n.v = typeof n.value === 'number' && isFinite(n.value) ? n.value : 0; });
    let fi = ctx.focus(leaves, undefined, { by: 'v', fallback: 'min' });

    const unit = d.unit || '';
    const target = typeof d.target === 'number' ? d.target : null;
    const fs = ctx.fs(16), g = ctx.clamp(H * 0.016, 3, 9);
    const fw = ctx.narrow ? 2.4 : 3.2;
    // 줄 수 상한: 한 줄이 글자 하한보다 낮아지면 끝 잎부터 빼고 「외 n개」
    // 막대 안 이름·값 한 줄(labelIn row)이 들어가는 높이. 갈래 사이 틈까지 셈
    const inL = parseFloat(ctx.css('--in-label-size')) || 16;
    const hmin = ctx.fs(ctx.fs(inL) * 1.15) * 1.4, moreH = fs * 1.6;
    const groups = new Set(leaves.map((n) => n.up)).size;
    let cut = 0;
    const fitsN = (n) => (H - moreH * (cut ? 1 : 0) - g * (n - 1) - g * (Math.min(groups, n) - 1)) / (n - 1 + fw) >= hmin;
    while (leaves.length - cut > 2 && !fitsN(leaves.length - cut)) cut += 1;
    if (cut) {
      const keep = leaves.filter((n, i) => i === fi || i < leaves.length - cut - (fi >= leaves.length - cut ? 1 : 0));
      const focusNode = fi >= 0 ? leaves[fi] : null;
      leaves = keep;
      fi = focusNode ? leaves.indexOf(focusNode) : -1;
    }
    const vis = new Set();
    leaves.forEach((n) => { for (let p = n; p; p = p.up) vis.add(p); });
    const maxDepth = Math.max(...leaves.map((n) => n.depth));

    // 세로 자리: 잎 줄(강조 잎은 넓게), 갈래가 바뀌면 틈을 조금 더
    const avail = H - (cut ? moreH : 0);
    const groupGaps = leaves.reduce((s, n, i) => s + (i && n.up !== leaves[i - 1].up ? g : 0), 0);
    const u = (avail - g * (leaves.length - 1) - groupGaps) / (leaves.length - 1 + (fi >= 0 ? fw : 1));
    let y = 0;
    leaves.forEach((n, i) => {
      if (i && n.up !== leaves[i - 1].up) y += g;
      n.h = u * (i === fi ? fw : 1); n.y = y; n.cy = y + n.h / 2; y += n.h + g;
    });
    const place = (n) => { if (!n.kids.length) return n.cy; const ks = n.kids.filter((k) => vis.has(k)).map(place); n.cy = (Math.min(...ks) + Math.max(...ks)) / 2; return n.cy; };
    place(root);

    // 가로 자리: 잎 열은 오른쪽 약 45%, 가지 열은 나머지를 깊이대로 나눔
    const xL = W * (ctx.narrow ? 0.46 : 0.5);
    const colW = xL / Math.max(1, maxDepth);
    const onPath = new Set();
    if (fi >= 0) for (let p = leaves[fi]; p; p = p.up) onPath.add(p);

    const links = [], heads = [], late = [];
    // 가지 마디 이름
    const inner = [...vis].filter((n) => n.kids.length);
    // 같은 깊이 이웃과의 간격이 좁으면 한 줄로
    inner.forEach((n) => {
      const same = inner.filter((m) => m !== n && m.depth === n.depth).map((m) => Math.abs(m.cy - n.cy));
      n.room = same.length ? Math.min(...same) : H;
    });
    inner.forEach((n) => {
      const isRoot = n === root, hot = onPath.has(n);
      const size = isRoot ? ctx.fs(19) : fs;
      const x = n.depth * colW;
      const t = ctx.text(ctx.svg, n.label, { x, y: n.cy, size, cls: hot ? 'viz-label is-focus' : 'viz-label', maxW: colW * 0.62, lines: n.room >= size * 2.8 ? 2 : 1, weight: isRoot ? 700 : null, keep: false });
      n.tx = x + t.vizW + size * 0.55;
      heads.push(t);
    });
    // 곡선: 부모 이름 끝에서 아이 시작까지 가로로 나갔다 가로로 들어옴
    [...vis].forEach((n) => {
      if (!n.up) return;
      const p = n.up, x0 = p.tx, x3 = n.kids.length ? n.depth * colW - fs * 0.4 : xL - 2;
      const mx = x0 + (x3 - x0) * 0.5;
      const hot = onPath.has(n);
      const path = ctx.el('path', { class: hot ? 'viz-line is-focus' : 'viz-line', d: `M${x0},${p.cy} C${mx},${p.cy} ${mx},${n.cy} ${x3},${n.cy}`, 'stroke-width': hot ? 3 : 1.5, opacity: hot ? 1 : 0.55 });
      links.push(path);
    });

    // 잎: 값 길이 막대. 이름·값은 막대 안
    const LW = W - xL;
    const vmax = Math.max(target || 0, ...leaves.map((n) => n.v)) * 1.04 || 1;
    const wOf = (v) => ctx.clamp(v / vmax, 0, 1) * LW;
    const rad = parseFloat(ctx.css('--mark-radius')) || 0;
    const order = leaves.filter((n, i) => i !== fi).slice().sort((a, b) => b.v - a.v);
    const marks = [];
    leaves.forEach((n, i) => {
      if (i === fi) return;
      const st = Math.min(4, Math.floor(order.indexOf(n) * 5 / Math.max(1, order.length)));
      const bw = wOf(n.v);
      const r = ctx.el('rect', { class: ctx.step(st), x: xL, y: n.y, width: bw, height: n.h, rx: Math.min(rad, n.h / 2) });
      ctx.el('title', null, r).textContent = `${n.label} ${ctx.fmt(n.v, { digits: 1 })}`;
      marks.push(r);
      const box = { x: xL, y: n.y, w: bw, h: n.h };
      for (const t of [{ label: n.label, value: n.v, layout: 'row' }, { label: n.label, value: n.v, layout: 'row', lines: 2 }, { label: n.label, layout: 'row' }, { value: n.v, layout: 'row' }]) {
        const li = ctx.labelIn(ctx.svg, { box, ...t, unit, digits: 1, step: st + 1, out: 'none' });
        if (li.inside) { late.push(li.g); break; }
        li.g.remove();
      }
    });

    // 강조 잎: 값 길이 강조 면 + 목표까지 옅은 면. 숫자가 안 들어가면 줄 전체를 강조 면으로
    let face = null, num = null, soft = null;
    if (fi >= 0) {
      const n = leaves[fi];
      const sub = d.sub !== undefined ? d.sub : (n.up && n.up !== root ? n.up.label : '');
      const tryNum = (box) => {
        for (const t of [{ label: n.label, sub }, { label: n.label }, {}, { min: ctx.fs(22) }]) {
          const res = ctx.numberIn(ctx.svg, { box, value: n.v, unit, digits: 1, on: face, out: 'none', align: 'bl', ...t });
          if (res.g) return res;
        }
        return null;
      };
      const fwid = Math.max(wOf(n.v), 1);
      let box = { x: xL, y: n.y, w: fwid, h: n.h, r: rad * 2 };
      face = ctx.focusFill(ctx.svg, box, { dir: 'x' });
      num = tryNum(box);
      if (!num) {
        face.remove();
        box = { x: xL, y: n.y, w: LW, h: n.h, r: rad * 2 };
        face = ctx.focusFill(ctx.svg, box, { dir: 'x' });
        num = tryNum(box);
      } else if (target !== null && n.v < target) {
        const sb = { x: xL + fwid, y: n.y, w: wOf(target) - fwid, h: n.h, r: rad * 2 };
        soft = ctx.focusFill(ctx.svg, sb, { soft: true });
        ctx.svg.insertBefore(soft, face);
        // 틈 안 글자: 옅은 면 위라 바탕 글자색(on-bg). 「목표까지」와 남은 값을 한 줄에, 안 들어가면 값만
        const cls = ctx.onClass(soft), ls = ctx.fs(16), vs = ctx.fs(18), pad = ctx.clamp(sb.h * 0.2, 8, 16);
        const gv = ctx.fmt(target - n.v, { unit: unit === '%' ? '%p' : unit, digits: 1 });
        const lw = ctx.measure('목표까지', { size: ls, cls: 'viz-in-label' }), vw = ctx.measure(gv, { size: vs, cls: 'viz-in-value' });
        if (sb.h >= vs * 1.4) {
          const gg = ctx.el('g');
          if (sb.w >= lw + vw + pad * 3) ctx.text(gg, '목표까지', { x: sb.x + pad, y: sb.y + sb.h / 2, size: ls, cls: 'viz-in-label ' + cls, keep: false });
          if (sb.w >= vw + pad * 2) ctx.text(gg, gv, { x: sb.x + sb.w - pad, y: sb.y + sb.h / 2, size: vs, cls: 'viz-in-value ' + cls, anchor: 'end', keep: false });
          late.push(gg);
        }
      }
    }
    if (cut) late.push(ctx.text(ctx.svg, `외 ${cut}개`, { x: xL, y: H - moreH / 2, size: ctx.fs(14), cls: 'viz-tick' }));

    const t0 = face ? ctx.enter([soft, face].filter(Boolean), { kind: 'grow', axis: 'x', delay: 350, duration: 550 }) : 0;
    ctx.enter(num && num.g, { kind: 'fade', delay: t0 - 150, duration: 400 });
    ctx.enter(heads, { kind: 'fade', delay: 0, stagger: 30, duration: 350 });
    ctx.enter(links, { kind: 'fade', delay: 100, duration: 500, dx: -8 });
    const t1 = ctx.enter(marks, { kind: 'grow', axis: 'x', delay: 300, stagger: 30, duration: 420 });
    ctx.enter(late, { kind: 'fade', delay: Math.max(t0, t1) - 200, duration: 350 });
  }
});
