/* 작업 줄기 레일(git 그래프, 정밀 표식): 가로는 시간, 줄기마다 높이만 다른 가는 남색 레일. 점은 흰 고리 + 남색 심 커밋, 속 빈 고리는 합친 커밋.
   갈라지고 합치는 선은 가로 접선 곡선. 충돌이 난 합류 커밋 하나는 그 자리를 벌려 줄기·받침 강조 표식으로 세움:
   줄기 머리는 합류 커밋(받는 레일 위), 받침은 충돌 줄기 높이에 놓여 그 줄기가 곧게 들어와 닿고, 닿는 곳에 붉은 마디.
   받침 안에 충돌 파일 수와 갈라져 있던 기간. 충돌 줄기 레일만 짙고 그 합류선만 그라디언트. 킷 v1.4 */
VIZ.define({
  schema: { rows: { min: 2, max: 60, row: { id: 'text', branch: 'text', t: 'num', parents: 'list?', conflicts: 'num+?', label: 'text?' } } },
  fields: { branches: 'list?', timeUnit: 'text?', sub: 'text?', focusLabel: 'text?' },
  draw(ctx, d) {
    const { W, H } = ctx;
    if (W < 220 || H < 140) return ctx.empty('그릴 자리가 너무 좁음');
    const fs = ctx.fs(16), ts = ctx.fs(14);
    const rad = parseFloat(ctx.css('--mark-radius')) || 0;
    const unit = d.unit === undefined ? '개' : String(d.unit);
    const tu = d.timeUnit === undefined ? '' : String(d.timeUnit);
    const str = (v) => (typeof v === 'string' || (typeof v === 'number' && isFinite(v)) ? String(v).trim() : '');

    // 커밋: id 하나만
    const byId = new Map(), all = [];
    d.rows.forEach((r, i) => {
      const id = str(r.id), br = str(r.branch);
      if (!id || !br || byId.has(id) || !Number.isFinite(r.t)) return;
      const c = { id, br, t: r.t, ps: (Array.isArray(r.parents) ? r.parents : []).map(str).filter(Boolean), cf: Number.isFinite(r.conflicts) && r.conflicts > 0 ? r.conflicts : 0, label: str(r.label), i };
      byId.set(id, c);
      all.push(c);
    });

    // 줄기: branches 순서(위부터), 빠진 이름은 커밋에 나온 순서. 높이에 안 들어가는 줄기는 외 n개
    const axH = ts * 2.2, bodyB = H - axH;
    const names = [];
    const add = (v) => { const s = str(v); if (s && !names.includes(s) && all.some((c) => c.br === s)) names.push(s); };
    (Array.isArray(d.branches) ? d.branches : []).forEach(add);
    all.forEach((c) => add(c.br));
    const maxR = ctx.clamp(Math.floor(bodyB / (fs * 2.3)), 1, 6);
    const rails = names.slice(0, maxR).map((nm, i) => ({ label: nm, i }));
    const hiddenR = names.length - rails.length;
    const railOf = new Map(rails.map((r) => [r.label, r]));
    const cs = all.filter((c) => railOf.has(c.br));
    if (cs.length < 2) return ctx.empty('커밋 둘 이상이 필요함');
    cs.forEach((c) => { c.rail = railOf.get(c.br); c.pc = c.ps.map((id) => byId.get(id)).filter((p) => p && p !== c && railOf.has(p.br)); });

    // 강조: focus(id)나 충돌 파일이 가장 많은 커밋
    const conf = cs.filter((c) => c.cf > 0);
    let fc = null;
    if (conf.length && d.focus !== 'none' && d.focus !== false) {
      if (d.focus !== undefined && d.focus !== null && d.focus !== '') fc = conf.find((c) => c.id === String(d.focus)) || null;
      if (!fc) fc = conf.reduce((m, c) => (c.cf > m.cf ? c : m), conf[0]);
    }
    const src = fc ? fc.pc.find((p) => p.br !== fc.br) || null : null;

    // 세로: 레일 간격 g로 고르게
    const R = rails.length;
    const g = bodyB / R;
    rails.forEach((r) => { r.y = g * (r.i + 0.5); });

    // 가로: 왼쪽 줄기 이름 열, 시간 비례. 강조 커밋 자리만 강조 면 폭만큼 벌림
    const nameW = Math.max(...rails.map((r) => ctx.measure(r.label, { size: fs, cls: 'viz-label', weight: 700 })));
    const lc = Math.min(W * 0.2, nameW + fs * 1.2);
    const dr = ctx.clamp(g * 0.1, 4.5, 8), rw = ctx.clamp(dr * 0.7, 3, 5.5);
    const tw = fc ? ctx.clamp(W * 0.21, fs * 10, 300) : 0, gm = dr * 2.4;
    const x0 = lc + dr * 2, x1 = W - dr * 2;
    const t0 = Math.min(...cs.map((c) => c.t)), t1 = Math.max(...cs.map((c) => c.t));
    const avail = Math.max(0, x1 - x0 - tw);
    const kx = t1 > t0 ? avail / (t1 - t0) : 0;
    const tf = fc ? fc.t : NaN;
    const X = (t) => x0 + (t1 > t0 ? (t - t0) * kx : avail / 2) + (fc ? (t > tf ? tw : t === tf ? tw / 2 : 0) : 0);
    // 같은 줄기 같은 시각 커밋은 조금씩 비켜 섬
    const slot = new Map();
    cs.slice().sort((a, b) => a.t - b.t || a.i - b.i).forEach((c) => {
      const k = c.br + '|' + c.t, n = slot.get(k) || 0;
      slot.set(k, n + 1);
      c.x = X(c.t) + n * dr * 2.6;
      c.y = c.rail.y;
    });

    // 강조 표식: 받침은 충돌 줄기 높이에(다른 레일이 지나는 칸은 비켜), 줄기는 받침에서 합류 커밋까지
    let tile = null, th = 0, stem = null;
    const sw = ctx.clamp(dr * 3.6, 16, 28);
    if (fc) {
      const tx = fc.x - tw / 2 + gm, tx2 = tx + tw - gm * 2;
      let lo = 0, hi = bodyB;
      rails.forEach((r) => {
        if (r === fc.rail || (src && r === src.rail)) return;
        const xs = cs.filter((c) => c.rail === r).map((c) => c.x);
        if (!xs.length || Math.max(...xs) < tx - dr * 2 || Math.min(...xs) > tx2 + dr * 2) return;
        if (r.y < (src ? src.y : fc.y)) lo = Math.max(lo, r.y + g * 0.38); else hi = Math.min(hi, r.y - g * 0.38);
      });
      th = Math.min(hi - lo, ctx.clamp(H * 0.42, fs * 6, H * 0.5));
      const want = src ? src.y : fc.y;
      tile = { x: tx, w: tx2 - tx, y: ctx.clamp(want - th / 2, lo, hi - th), h: th };
      if (fc.y < tile.y - sw * 0.75) stem = { side: 'bottom', stem: { x: fc.x - sw / 2, y: fc.y - sw / 2, w: sw, h: tile.y - fc.y + sw / 2 } };
      else if (fc.y > tile.y + th + sw * 0.75) stem = { side: 'top', stem: { x: fc.x - sw / 2, y: tile.y + th, w: sw, h: fc.y + sw / 2 - tile.y - th } };
    }

    // 줄기 칠: 충돌 줄기는 짙은 선, 강조 커밋이 있는 줄기는 1단, 나머지는 3단
    const paint = (br) => (src && br === src.br ? 'var(--ink-ramp-1)' : fc && br === fc.br ? 'var(--ink-ramp-2)' : 'var(--ink-ramp-4)');
    const lw = (br) => (src && br === src.br ? rw : rw * 0.62);

    const railG = [], curves = [], dots = [], late = [];
    rails.forEach((r) => {
      const xs = cs.filter((c) => c.rail === r).map((c) => c.x);
      if (!xs.length) return;
      const ln = ctx.el('line', { class: 'viz-pipe', x1: Math.min(...xs), x2: Math.max(...xs), y1: r.y, y2: r.y });
      ln.style.stroke = paint(r.label);
      ln.style.strokeWidth = `${lw(r.label)}px`;
      railG.push(ln);
    });

    // 갈라짐·합류 곡선: 갈라짐은 새 줄기 색, 합류는 들어오는 줄기 색
    let hitPt = null;
    cs.forEach((c) => {
      const first = !c.pc.some((p) => p.br === c.br);
      c.pc.forEach((p) => {
        if (p.br === c.br) return;
        let xa = p.x, ya = p.y, xb = c.x, yb = c.y;
        if (c === fc && p === src) { xb = tile.x; yb = ctx.clamp(ya, tile.y + Math.min(th * 0.3, dr * 3), tile.y + th - Math.min(th * 0.3, dr * 3)); hitPt = { x: xb, y: yb }; }
        const dx = xb - xa;
        const dd = Math.abs(dx) < 2 ? `M${xa},${ya} L${xb},${yb}` : `M${xa},${ya} C${xa + dx * 0.55},${ya} ${xb - dx * 0.55},${yb} ${xb},${yb}`;
        const pth = ctx.el('path', { class: 'viz-pipe', d: dd });
        const hotIn = c === fc && p === src;
        pth.style.stroke = hotIn ? ctx.focusStroke({ x1: xa, y1: 0, x2: xb, y2: 0 }) : paint(first ? c.br : p.br);
        pth.style.strokeWidth = `${hotIn ? rw * 1.25 : lw(first ? c.br : p.br)}px`;
        curves.push(pth);
      });
    });

    // 커밋 점: 합친 커밋은 속 빈 고리
    cs.forEach((c) => {
      if (c === fc) return;
      const merge = c.pc.length >= 2;
      const dot = ctx.el('g');
      const ring = ctx.el('circle', { class: 'viz-node', cx: c.x, cy: c.y, r: merge ? dr * 1.3 : dr }, dot);
      ring.style.stroke = paint(c.br);
      if (merge) ring.style.strokeWidth = '2px';
      else ctx.el('circle', { class: 'viz-core', cx: c.x, cy: c.y, r: dr * 0.46 }, dot).style.fill = paint(c.br);
      ctx.el('title', null, dot).textContent = `${c.br} ${c.id}${c.label ? ' · ' + c.label : ''}`;
      dots.push(dot);
    });

    // 줄기 이름: 왼쪽 열
    rails.forEach((r) => {
      const hot = src && r.label === src.br;
      late.push(ctx.text(ctx.svg, r.label, { x: 0, y: r.y, size: fs, cls: hot ? 'viz-label is-focus' : 'viz-label', weight: hot ? 700 : 600, maxW: lc - fs * 0.6, keep: false }));
    });

    // 시간 눈금: 아래 줄. 앞 글과 겹치면 뺌
    let lastR = -Infinity;
    // 시각이 모두 정수면 눈금도 정수만
    const tk = ctx.ticks(t0, t1, Math.max(2, Math.floor((x1 - x0) / (fs * 5))));
    const intOnly = cs.every((c) => Number.isInteger(c.t));
    const tks = t1 > t0 ? tk.values.filter((v) => v >= t0 && v <= t1 && (!intOnly || Number.isInteger(v))) : [t0];
    tks.forEach((v) => {
      const s = ctx.fmt(v, { format: 'number', unit: false, digits: 1 }) + tu, w = ctx.measure(s, { size: ts, cls: 'viz-tick' }), x = X(v);
      if (x - w / 2 < lastR + ts * 0.8 || x - w / 2 < lc || x + w / 2 > W) return;
      lastR = x + w / 2;
      late.push(ctx.text(ctx.svg, s, { x, y: bodyB + axH * 0.55, size: ts, cls: 'viz-tick', anchor: 'middle', keep: false }));
    });
    if (hiddenR) late.push(ctx.text(ctx.svg, `외 ${hiddenR}개`, { x: 0, y: bodyB + axH * 0.55, size: ts, cls: 'viz-tick', maxW: lc - 4, keep: false }));

    // 강조 면: 충돌 합류 커밋. 붉은 마디는 들어오는 곡선이 면에 닿는 곳
    let face = null, num = null, knot = null;
    if (fc) {
      const plinth = { x: tile.x, y: tile.y, w: tile.w, h: tile.h };
      face = stem ? ctx.focusFill(ctx.svg, { stem: stem.stem, plinth, side: stem.side, r: 14, fillet: 12 }, { dir: 'y' })
        : ctx.focusFill(ctx.svg, { ...plinth, r: 14 }, { dir: 'y' });
      // 합류 커밋 자리: 줄기 머리 안 고리와 점
      const mg = ctx.el('g');
      ctx.el('circle', { class: 'viz-on-line', cx: fc.x, cy: fc.y, r: Math.max(4, sw / 2 - 4) }, mg).style.strokeOpacity = '.7';
      ctx.el('circle', { class: 'viz-on-dot', cx: fc.x, cy: fc.y, r: 2.8 }, mg);
      late.push(mg);
      if (hitPt) {
        knot = ctx.el('circle', { class: 'viz-bad', cx: hitPt.x, cy: hitPt.y, r: dr * 1.5 });
        knot.style.stroke = 'var(--box-fill)';
        knot.style.strokeWidth = '2px';
        ctx.el('title', null, knot).textContent = `${src.br} → ${fc.br} 충돌 ${fc.cf}${unit}`;
      }
      let sub = d.sub !== undefined ? String(d.sub) : '';
      if (d.sub === undefined && src) {
        const head = cs.filter((c) => c.br === src.br).sort((a, b) => a.t - b.t || a.i - b.i)[0];
        const fork = head ? head.pc.find((p) => p.br !== src.br) : null;
        const span = fc.t - (fork ? fork.t : head ? head.t : fc.t);
        sub = span > 0 ? `갈라진 지 ${ctx.fmt(span, { format: 'number', unit: false, digits: 1 })}${tu}` : `${src.br} → ${fc.br}`;
      }
      const label = d.focusLabel ? String(d.focusLabel) : '충돌 파일';
      // 숫자 칸은 붉은 마디가 닿는 왼쪽 가장자리를 비켜 둠
      const kpad = hitPt ? dr * 1.3 : 0;
      const box = { x: tile.x + kpad, y: tile.y, w: tile.w - kpad, h: tile.h };
      const base = { box, value: fc.cf, unit, digits: 0, on: face, out: 'none', align: 'bl', kind: 'diagram', shrink: false };
      for (const t of (sub ? [{ label, sub }] : []).concat([{ label }, {}, { min: ctx.fs(22) }])) {
        num = ctx.numberIn(ctx.svg, { ...base, ...t });
        if (num.g) break;
      }
      if (!num.g) num = null;
    }

    const t0a = ctx.enter(railG, { kind: 'grow', axis: 'x', delay: 0, stagger: 80, duration: 650 });
    const t1a = ctx.enter(curves, { kind: 'fade', delay: t0a - 350, stagger: 30, duration: 380 });
    const t2a = ctx.enter(dots, { kind: 'fade', delay: t0a - 450, stagger: 18, duration: 300 });
    const t3a = face ? ctx.enter(face, { kind: 'fade', delay: Math.max(t1a, t2a) - 200, duration: 560, dy: -10 }) : t2a;
    ctx.enter(knot, { kind: 'fade', delay: t3a - 250, duration: 300 });
    ctx.enter(num && num.g, { kind: 'fade', delay: t3a - 150, duration: 420 });
    ctx.enter(late, { kind: 'fade', delay: 200, duration: 360 });
  }
});
