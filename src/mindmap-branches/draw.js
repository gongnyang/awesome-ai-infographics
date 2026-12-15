/* 마인드맵: 가운데 주제(흰 캡슐)에서 가지가 좌우로 굽은 남색 선으로 뻗고, 가지 끝 마디(흰 캡슐) 안에 가지 이름과 항목 수.
   가지 선 굵기는 항목 수. 가지마다 그 항목이 잎(흰 고리 점 + 이름)으로 달림. 강조 가지 하나는 선·잎 점·잎 이름을 강조색으로,
   마디는 작은 강조 받침(이름·근거·항목 수)으로. 판이 좁으면 잎을 강조 가지만 → 없음(마디 안 항목 수) → 한쪽으로 펼친 꼴 순으로 줄임. 킷 v1.4 */
VIZ.define({
  schema: { rows: { min: 1, max: 8, row: { label: 'text', items: 'list?', value: 'num?' } } },
  fields: { center: 'text?', sub: 'text?' },
  draw(ctx, d) {
    const { W, H } = ctx;
    if (W < 200 || H < 120) return ctx.empty('그릴 자리가 너무 좁음');
    const seen = new Set();
    const rows = d.rows.filter((r) => { const k = String(r.label); if (seen.has(k)) return false; seen.add(k); return true; });
    rows.forEach((r) => {
      r.list = Array.isArray(r.items) ? r.items.filter((s) => typeof s === 'string' || typeof s === 'number').map(String).filter((s) => s.trim()) : [];
      r.n = typeof r.value === 'number' && isFinite(r.value) ? Math.max(0, r.value) : r.list.length;
    });
    const fi = ctx.focus(rows, undefined, { by: 'n' });
    const unit = d.unit || '';
    const total = rows.reduce((s, r) => s + r.n, 0);
    const nmax = Math.max(1, ...rows.map((r) => r.n));
    const vtext = (n) => ctx.fmt(n, { format: 'integer', digits: 0, unit });

    // 글자 크기
    const ps = ctx.fs(16), vs = ctx.fs(15), ls = ctx.fs(15), cs = ctx.fs(18);
    const more = ctx.moreText();
    const H0 = H - (more ? ctx.fs(14) * 1.8 : 0);
    const stN = { size: ps, cls: 'viz-label is-focus', weight: 650 }, stV = { size: vs, cls: 'viz-value' };
    const leafSt = (on) => ({ size: ls, cls: on ? 'viz-label is-focus' : 'viz-label', weight: on ? 650 : 500 });

    // 가운데 주제: 1줄 또는 2줄. k는 글이 너무 길 때 줄이는 배율
    const cName = String(d.center || '').trim();
    const cSt = { size: cs, cls: 'viz-label is-focus', weight: 700 };
    const centerOf = (two, k) => {
      if (!cName) return { lines: [], w: cs * 1.2, h: cs * 1.2 };
      const full = ctx.measure(cName, cSt), cap = Math.max(cs * 3, Math.min(W * 0.3, 260) * k);
      const lines = two ? ctx.wrap(cName, Math.min(cap * 0.8, Math.max(cs * 3, full * 0.6)), cSt, 2) : [ctx.clip(cName, cap, cSt)];
      const lw = Math.max(...lines.map((s) => ctx.measure(s, cSt)));
      return { lines, w: lw + cs * 1.6, h: cs * 1.3 * lines.length + cs * 1.1 };
    };

    // 강조 받침 크기: 이름·근거 글이 숫자 옆에 서는 꼴(side). 이름 2줄 꼴까지
    const nls = ctx.fs(parseFloat(ctx.css('--num-label-size')) || 24), nss = ctx.fs(Math.max(14, nls * 0.75));
    const ratio = parseFloat(ctx.css('--num-unit-ratio')) || 0.4;
    const nmin = ctx.fs(36);
    const fr = fi >= 0 ? rows[fi] : null;
    const subText = fr ? (d.sub !== undefined ? String(d.sub) : (total > fr.n ? `전체 ${vtext(total)} 가운데` : '')) : '';
    // 단위가 너무 길면 큰 숫자에는 붙이지 않음(마디·툴팁에는 남음)
    const nUnit = ctx.measure(unit, { size: nls, cls: 'viz-in-name' }) <= Math.max(nls * 3, W * 0.1) ? unit : '';
    const numW = (N) => ctx.measure(ctx.fmt(fr.n, { format: 'integer', digits: 0, unit: '' }), { size: N, cls: 'viz-num' }) + (nUnit ? ctx.measure(nUnit, { size: Math.min(N, Math.max(N * ratio, ctx.fs(12))), cls: 'viz-num-unit' }) + N * 0.04 : 0) + 2;
    const nameSt = { size: nls, cls: 'viz-in-name' }, subSt = { size: nss, cls: 'viz-in-sub' };
    const plinthOf = (v, k) => {
      const cap = Math.max(nls * 3, W * 0.3 * k);
      const lab = ctx.clip(String(fr.label), v.lines2 ? cap * 2 : cap, nameSt);
      const labs = v.lines2 ? ctx.wrap(lab, Math.min(cap, Math.max(nls * 2, ctx.measure(lab, nameSt) * 0.6)), nameSt, 2) : [lab];
      const sub = v.sub ? ctx.clip(v.sub, cap, subSt) : undefined;
      const labW = Math.max(...labs.map((s) => ctx.measure(s, nameSt)), sub ? ctx.measure(sub, subSt) : 0);
      const pad = 10;
      let h = pad * 1.9 + (sub ? nss * 1.65 : 0) + (labs.length - 1) * nls * 1.3 + nls * 0.95;
      h = Math.max(h, pad * 2 + nmin * 0.74 + 2);
      const N = Math.min(ctx.num(92), Math.floor((h - pad * 2) / 0.74));
      return { ...v, sub, lab, labs, labW, h, N, w: pad * 3 + labW + numW(N) };
    };
    const pvsOf = (k) => (fr ? [{ sub: subText || undefined }, { sub: undefined }, { sub: undefined, lines2: true }]
      .filter((v, j, arr) => j === 0 || v.sub !== arr[0].sub || v.lines2).map((v) => plinthOf(v, k)) : [null]);

    // 보통 마디(흰 캡슐) 크기
    const vCap = Math.max(vs * 3, W * 0.1);
    const pillOf = (r, h, k) => {
      const vw = Math.min(vCap, ctx.measure(vtext(r.n), stV)), lw = Math.min(ctx.measure(String(r.label), stN), Math.max(ps * 3, W * 0.22 * k));
      return { w: ps * 0.85 * 2 + lw + ps * 0.55 + vw, h, lw, vw };
    };

    const MAXL = 12;
    const leavesOf = (r) => {
      if (r.list.length <= MAXL) return r.list.slice();
      return r.list.slice(0, MAXL - 1).concat(`외 ${r.list.length - (MAXL - 1)}개`);
    };
    const leafMax = Math.max(ls * 4, Math.min(W * 0.2, 200));
    const lhMin = ls * 1.3, gapMin = ls * 0.6, g1Min = Math.max(14, W * 0.02), g2Min = Math.max(12, W * 0.018), dotR = ctx.clamp(ls * 0.24, 3, 4.5);

    // 꼴 고르기: 잎 전부 → 강조 가지 잎만 → 잎 없음 → 한쪽으로 펼침. 받침은 근거 글 포함 → 이름만 → 이름 2줄, 가운데 이름은 1줄 → 2줄
    const plan = (tier, two, pv, sides, k, force) => {
      const c = centerOf(two, k);
      const ph = Math.max(ps * 2.3, pv ? pv.h / 1.5 : 0);
      const B = rows.map((r, i) => {
        const on = i === fi;
        const box = on ? { w: pv.w, h: pv.h } : pillOf(r, ph, k);
        const show = tier === 0 || (tier === 1 && on) ? leavesOf(r) : [];
        const lw = show.length ? Math.min(leafMax, Math.max(...show.map((s) => ctx.measure(s, leafSt(on))))) : 0;
        return { r, i, on, box, show, lw, pv: on ? pv : null };
      });
      // 쪽 나누기: 강조 가지는 오른쪽. 나머지는 높이가 큰 것부터 가벼운 쪽으로
      const wt = (b) => Math.max(b.box.h, b.show.length * lhMin) + gapMin;
      const side = [[], []];
      const load = [0, 0];
      if (sides === 1) B.forEach((b) => side[1].push(b));
      else {
        const first = B.find((b) => b.on) || B.slice().sort((a, b2) => wt(b2) - wt(a))[0];
        side[1].push(first); load[1] += wt(first);
        B.filter((b) => b !== first).sort((a, b2) => wt(b2) - wt(a) || a.i - b2.i).forEach((b) => {
          const s2 = load[0] <= load[1] ? 0 : 1;
          side[s2].push(b); load[s2] += wt(b);
        });
        side.forEach((s2) => s2.sort((a, b2) => a.i - b2.i));
      }
      // 너비
      const need = side.map((s2) => {
        if (!s2.length) return 0;
        const nw = Math.max(...s2.map((b) => b.box.w)), lw = Math.max(0, ...s2.map((b) => b.lw));
        return g1Min + nw + (lw ? g2Min + dotR * 2 + ls * 0.4 + lw : 0);
      });
      const tw = need[0] + c.w + need[1] + 4;
      const hOf0 = (s2) => s2.reduce((a, b) => a + Math.max(b.box.h, b.show.length * lhMin), 0) + Math.max(0, s2.length - 1) * gapMin;
      if (!force && (tw > W || side.some((s2) => hOf0(s2) > H0 - 4) || c.h > H0)) return null;
      return { tier, c, ph, B, side, need, tw, sides };
    };
    let L = null;
    const sideOpts = rows.length > 1 ? [2, 1] : [1];
    for (const k of [1, 0.75, 0.55, 0.4]) {
      const pvs = pvsOf(k);
      for (const sides of sideOpts) {
        for (const tier of sides === 2 ? [0, 1, 2] : [1, 2]) {
          for (const pv of pvs) {
            for (const two of [false, true]) { L = plan(tier, two, pv, sides, k); if (L) break; }
            if (L) break;
          }
          if (L) break;
        }
        if (L) break;
      }
      if (L) break;
    }
    if (!L) {
      // 다 안 들어가면 가장 작은 꼴을 그대로(이름은 잘림)
      const pvs = pvsOf(0.4);
      L = plan(2, true, pvs[pvs.length - 1], 1, 0.4, true);
    }
    const { c, side } = L;

    // 잎 줄 간격과 가지 사이 틈: 판을 채우게 키움
    const hOf = (s, lh, gap) => s.reduce((a, b) => a + Math.max(b.box.h, b.show.length * lh), 0) + Math.max(0, s.length - 1) * gap;
    let lh = ls * 1.9;
    while (lh > lhMin && side.some((s) => hOf(s, lh, gapMin) > H0 * 0.94)) lh -= 0.5;
    lh = Math.max(lh, lhMin);
    const gaps = side.map((s) => {
      if (s.length < 2) return 0;
      const room = (H0 * (L.tier === 2 || L.sides === 1 ? 0.96 : 0.94) - hOf(s, lh, 0)) / (s.length - 1);
      return ctx.clamp(room, gapMin, L.tier >= 2 ? H0 : ls * 2.6);
    });

    // 가로 자리: 남는 폭을 가지 굽이(g1)·잎 굽이(g2)에 나눠 주고, 그래도 남으면 좌우 여백
    const extra = Math.max(0, W - L.tw);
    const g1 = [g1Min, g1Min], g2 = [g2Min, g2Min];
    [0, 1].forEach((s) => {
      if (!side[s].length) return;
      const hasL = side[s].some((b) => b.show.length);
      const share = extra / (L.sides === 2 ? 2 : 1);
      const a = Math.min(share * (hasL ? 0.55 : 0.8), W * 0.13), b2 = hasL ? Math.min(share * 0.45, W * 0.09) : 0;
      g1[s] += a; g2[s] += b2;
    });
    const used = [0, 1].reduce((a, s) => a + (side[s].length ? g1[s] - g1Min + g2[s] - g2Min : 0), 0);
    const marginL = Math.max(0, L.sides === 2 ? (W - L.tw - used) / 2 : Math.min((W - L.tw - used) / 2, W * 0.04));
    const needL = side[0].length ? L.need[0] + g1[0] - g1Min + g2[0] - g2Min : 0;
    const cx = 2 + marginL + needL + c.w / 2, cy = H0 / 2;

    // 마디 자리
    [0, 1].forEach((s) => {
      const list = side[s];
      if (!list.length) return;
      const dir = s === 1 ? 1 : -1;
      const tot = hOf(list, lh, gaps[s]);
      let y = (H0 - tot) / 2;
      const inner = cx + dir * (c.w / 2 + g1[s]);
      const nw = Math.max(...list.map((b) => b.box.w));
      const leafX = inner + dir * (nw + g2[s] + dotR);
      list.forEach((b) => {
        const sh = Math.max(b.box.h, b.show.length * lh);
        b.y = y + sh / 2;
        b.x = dir > 0 ? inner : inner - b.box.w;
        b.inner = inner; b.outer = dir > 0 ? b.x + b.box.w : b.x; b.dir = dir;
        b.leaves = b.show.map((s2, k) => ({ s: s2, x: leafX, y: y + (sh - b.show.length * lh) / 2 + lh * (k + 0.5) }));
        y += sh + gaps[s];
      });
    });

    const rank = L.B.filter((b) => !b.on).slice().sort((a, b2) => b2.r.n - a.r.n);
    const ink = (b) => `r${2 + Math.min(2, rank.indexOf(b))}`;
    const wMax = ctx.clamp(H0 * 0.022, 4, 11);
    const wOf = (n) => 1.5 + (wMax - 1.5) * Math.sqrt(ctx.div(n, nmax));
    const curve = (x0, y0, x1, y1) => {
      const mx = x0 + (x1 - x0) * 0.5;
      return `M${x0.toFixed(1)},${y0.toFixed(1)} C${mx.toFixed(1)},${y0.toFixed(1)} ${mx.toFixed(1)},${y1.toFixed(1)} ${x1.toFixed(1)},${y1.toFixed(1)}`;
    };

    // 선: 가지(가운데 → 마디), 잎 줄기(마디 → 잎)
    const lineG = ctx.el('g'), hotG = ctx.el('g'), leafLineG = ctx.el('g');
    ctx.svg.insertBefore(leafLineG, lineG);
    const sx0 = (dir) => cx + dir * (c.w / 2 - Math.min(c.w * 0.2, 14));
    L.B.forEach((b) => {
      if (b.y === undefined) return;
      const x0 = sx0(b.dir), x1 = b.inner + b.dir * 1;
      const p = ctx.el('path', { class: b.on ? 'viz-pipe' : `viz-pipe ${ink(b)}`, d: curve(x0, cy, x1, b.y) }, b.on ? hotG : lineG);
      p.style.strokeWidth = `${wOf(b.r.n).toFixed(2)}px`;
      if (b.on) p.style.stroke = ctx.focusStroke({ x1: x0, y1: cy, x2: x1, y2: b.y });
      ctx.el('title', null, p).textContent = `${b.r.label} ${vtext(b.r.n)}`;
      b.leaves.forEach((lf) => {
        const q = ctx.el('path', { class: b.on ? 'viz-pipe' : 'viz-pipe r4', d: curve(b.outer - b.dir * 1, b.y, lf.x - b.dir * dotR, lf.y) }, leafLineG);
        q.style.strokeWidth = b.on ? '1.6px' : '1.2px';
        if (b.on) q.style.stroke = 'var(--mark-focus)';
      });
    });

    // 가운데 주제: 흰 캡슐 + 굵은 이름
    const centerG = ctx.el('g');
    const cb = ctx.el('rect', { class: 'viz-box is-lift', x: cx - c.w / 2, y: cy - c.h / 2, width: c.w, height: c.h, rx: Math.min(c.h / 2, 22) }, centerG);
    cb.style.stroke = 'var(--ink)'; cb.style.strokeWidth = '1.5px';
    if (c.lines.length) {
      ctx.el('title', null, cb).textContent = `${cName} ${vtext(total)}`;
      c.lines.forEach((s, k) => ctx.text(centerG, s, { x: cx, y: cy + (k - (c.lines.length - 1) / 2) * cs * 1.3, size: cs, cls: 'viz-label is-focus', anchor: 'middle', weight: 700, keep: false }));
    }

    // 보통 마디: 흰 캡슐 안에 이름 + 항목 수
    const nodeG = ctx.el('g'), leafG = ctx.el('g'), dotG = ctx.el('g');
    L.B.forEach((b) => {
      if (b.on || b.y === undefined) return;
      const { w, h } = b.box, x = b.x, y = b.y - h / 2;
      const rc = ctx.el('rect', { class: 'viz-box', x, y, width: w, height: h, rx: h / 2 }, nodeG);
      ctx.el('title', null, rc).textContent = `${b.r.label} ${vtext(b.r.n)}${b.r.list.length ? ': ' + b.r.list.join(', ') : ''}`;
      const pd = ps * 0.85;
      ctx.text(nodeG, String(b.r.label), { x: x + pd, y: b.y, size: ps, cls: 'viz-label is-focus', weight: 650, maxW: w - pd * 2 - ps * 0.55 - b.box.vw, keep: false });
      ctx.text(nodeG, vtext(b.r.n), { x: x + w - pd, y: b.y, size: vs, cls: 'viz-value', anchor: 'end', maxW: b.box.vw + 1, keep: false });
    });

    // 잎: 흰 고리 점(강조 가지는 강조색 점) + 이름
    L.B.forEach((b) => {
      (b.leaves || []).forEach((lf) => {
        if (b.on) ctx.el('circle', { class: 'viz-mark is-focus', cx: lf.x, cy: lf.y, r: dotR }, dotG);
        else ctx.el('circle', { class: 'viz-node', cx: lf.x, cy: lf.y, r: dotR * 0.9 }, dotG);
        const tx = lf.x + b.dir * (dotR + ls * 0.4);
        ctx.text(leafG, lf.s, { x: tx, y: lf.y, size: ls, cls: b.on ? 'viz-label is-focus' : 'viz-label', weight: b.on ? 650 : 500, anchor: b.dir > 0 ? 'start' : 'end', maxW: leafMax, keep: false });
      });
    });

    // 강조 마디: 작은 받침 안에 이름·근거·항목 수
    let face = null, num = null;
    const fb = L.B.find((b) => b.on && b.y !== undefined);
    if (fb) {
      const inside = (res, bx) => res.g && res.inside && (!res.block || (res.block.y >= bx.y - 0.5 && res.block.y + res.block.h <= bx.y + bx.h + 0.5 && res.block.x + res.block.w <= bx.x + bx.w + 0.5));
      const all = pvsOf(1).concat(pvsOf(0.75), pvsOf(0.55), pvsOf(0.4));
      const tries = [fb.pv].concat(all.filter((v) => v.w <= fb.pv.w + 0.5 && v.h <= fb.pv.h + 0.5 && (v.w !== fb.pv.w || v.h !== fb.pv.h)));
      for (const v of tries) {
        const w = v.w, h = v.h;
        const bx = { x: fb.dir > 0 ? fb.inner : fb.inner - w, y: fb.y - h / 2, w, h };
        const f = ctx.focusFill(ctx.svg, { x: bx.x, y: bx.y, w, h, r: Math.min(14, h * 0.3) }, { dir: 'x' });
        const opt = { box: bx, value: fr.n, unit: nUnit, format: 'integer', digits: 0, on: f, out: 'none', align: 'side', kind: 'diagram', shrink: false, label: v.lab };
        if (v.sub) opt.sub = v.sub;
        if (v.lines2) { opt.labelLines = 2; opt.labelMaxW = Math.max(...v.labs.map((s) => ctx.measure(s, { size: nls, cls: 'viz-in-name' }))) + 1; }
        const res = ctx.numberIn(ctx.svg, opt);
        if (inside(res, bx)) { face = f; num = res; fb.x = bx.x; break; }
        if (res.g && res.g.parentNode) res.g.parentNode.removeChild(res.g);
        f.parentNode.removeChild(f);
      }
      if (!face) {
        // 숫자만이라도 받침 안에
        const v = fb.pv, w = v.w, h = v.h;
        const bx = { x: fb.dir > 0 ? fb.inner : fb.inner - w, y: fb.y - h / 2, w, h };
        face = ctx.focusFill(ctx.svg, { x: bx.x, y: bx.y, w, h, r: Math.min(14, h * 0.3) }, { dir: 'x' });
        const res = ctx.numberIn(ctx.svg, { box: bx, value: fr.n, unit: nUnit, format: 'integer', digits: 0, on: face, out: 'none', align: 'center', kind: 'diagram' });
        num = res.g ? res : null;
      }
      if (face) ctx.el('title', null, face).textContent = `${fr.label} ${vtext(fr.n)}${fr.list.length ? ': ' + fr.list.join(', ') : ''}`;
    }

    const late = [];
    if (more) late.push(ctx.text(ctx.svg, more, { x: 2, y: H - ctx.fs(14) * 0.7, size: ctx.fs(14), cls: 'viz-tick', keep: false }));

    // 쌓는 순서: 잎 줄기 → 가지 → 강조 가지 → 가운데 → 마디 → 받침 → 잎 점·이름
    [hotG, centerG, nodeG].forEach((g) => ctx.svg.appendChild(g));
    if (face) { ctx.svg.appendChild(face); if (num && num.g) ctx.svg.appendChild(num.g); }
    [dotG, leafG].forEach((g) => ctx.svg.appendChild(g));
    late.forEach((t) => t && ctx.svg.appendChild(t));

    const t0 = ctx.enter(centerG, { kind: 'fade', duration: 350 });
    const t1 = ctx.enter([lineG, hotG], { kind: 'fade', delay: t0 - 150, duration: 450 });
    ctx.enter(nodeG, { kind: 'fade', delay: t1 - 250, duration: 400 });
    const t2 = face ? ctx.enter(face, { kind: 'fade', delay: t1 - 250, duration: 450, dx: 8 }) : t1;
    ctx.enter(num && num.g, { kind: 'fade', delay: t2 - 150, duration: 380 });
    ctx.enter([leafLineG, dotG, leafG], { kind: 'fade', delay: t2 - 100, duration: 420 });
    ctx.enter(late, { kind: 'fade', delay: t2, duration: 300 });
  }
});
