/* 개체 관계도(ER): 강조 표를 판 높이 60% 강조 면으로 가운데 세워 그 안에 열 목록과 행 수를 넣고,
   이웃 표는 좌우 열, 이웃의 이웃은 같은 열에 붙여 놓음. 관계선은 서로 맞물린 키 열 줄에서 나가고,
   선 끝마다 까마귀발 기호와 차수(1·N) 알약. 강조 표에 닿는 선과 알약만 강조색. 킷 v1.2 */
VIZ.define({
  schema: {
    rows: { min: 1, max: 9, row: { label: 'text', count: 'num?', side: 'text?', fields: 'list?' } },
    links: { min: 0, max: 16, row: { from: 'text', to: 'text', fromCard: 'text?', toCard: 'text?', key: 'text?' } }
  },
  draw(ctx, d) {
    const { W, H } = ctx;
    const nar = ctx.narrow;
    const fsz = ctx.fs(16), as = ctx.fs(14), bs = ctx.fs(15), lsF = ctx.fs(24);
    const rad = parseFloat(ctx.css('--mark-radius')) || 0;
    const unit = d.unit === undefined ? '행' : String(d.unit);

    // 표: 이름이 같으면 처음 것만. 열은 {name, key(PK|FK)}
    const ents = [], byName = new Map();
    d.rows.forEach((r) => {
      if (byName.has(r.label)) return;
      const fl = (Array.isArray(r.fields) ? r.fields : [])
        .map((f) => (typeof f === 'string' ? { name: f } : f))
        .filter((f) => f && typeof f === 'object' && typeof f.name === 'string' && f.name.trim())
        .map((f) => ({ name: f.name, key: /^(PK|FK)$/i.test(String(f.key || '')) ? String(f.key).toUpperCase() : '' }));
      const o = { label: r.label, count: r.count, side: r.side === 'left' || r.side === 'right' ? r.side : '', fields: fl, links: [] };
      byName.set(r.label, o);
      ents.push(o);
    });
    if (!ents.length) return ctx.empty('그릴 표가 없음');

    // 관계: 같은 짝·같은 키는 한 번
    const many = (c) => /^(n|m|\*|many|[01]\s*\.\.\s*(n|m|\*))$/i.test(c);
    const card = (c, def) => (c === undefined || c === null || String(c).trim() === '' ? def : String(c).trim());
    const shortCard = (c) => (c.length <= 4 ? c : many(c) ? 'N' : '1');
    const links = [], seen = new Set();
    d.links.forEach((l) => {
      const a = byName.get(l.from), b = byName.get(l.to);
      if (!a || !b || a === b) return;
      const k = l.from + '\u0001' + l.to + '\u0001' + (l.key || '');
      if (seen.has(k)) return;
      seen.add(k);
      const o = { a, b, ca: card(l.fromCard, '1'), cb: card(l.toCard, 'N'), key: l.key ? String(l.key) : '' };
      links.push(o); a.links.push(o); b.links.push(o);
    });
    const other = (l, o) => (l.a === o ? l.b : l.a);

    // 강조 표: focus 이름, 없으면 관계가 가장 많은 표
    let F = ents.find((o) => d.focus !== undefined && o.label === String(d.focus));
    if (!F) F = ents.reduce((m, o) => (o.links.length > m.links.length ? o : m), ents[0]);

    // 좌우 열: 이웃은 side 값, 없으면 적은 쪽. 열 안 차례는 강조 표에서 맞물린 키 줄 차례, 이웃의 이웃은 바로 뒤
    const fRow = (o) => {
      const l = F.links.find((x) => other(x, F) === o);
      const i = l ? F.fields.findIndex((f) => f.name === l.key) : -1;
      return i < 0 ? 999 : i;
    };
    const nb = ents.filter((o) => o !== F && F.links.some((l) => other(l, F) === o));
    const Ls = [], Rs = [];
    nb.filter((o) => o.side).forEach((o) => (o.side === 'left' ? Ls : Rs).push(o));
    nb.filter((o) => !o.side).forEach((o) => (Ls.length <= Rs.length ? Ls : Rs).push(o));
    [Ls, Rs].forEach((s) => s.sort((p, q) => fRow(p) - fRow(q)));
    const placed = new Set([F, ...Ls, ...Rs]);
    const grow = (side) => side.map((a) => {
      const g = [a];
      for (let i = 0; i < g.length; i++) g[i].links.forEach((l) => { const t = other(l, g[i]); if (!placed.has(t)) { placed.add(t); g.push(t); } });
      return g;
    }).flat();
    const colL = grow(Ls), colR = grow(Rs);
    ents.filter((o) => !placed.has(o)).forEach((o) => { placed.add(o); (colL.length <= colR.length ? colL : colR).push(o); });
    nb.forEach((o) => { o.st = 0; });
    ents.forEach((o) => { if (o.st === undefined) o.st = 1; });

    // 치수
    const keyW = Math.max(ctx.measure('PK', { size: as, cls: 'viz-in-value', weight: 700 }), ctx.measure('FK', { size: as, cls: 'viz-in-value', weight: 700 }));
    const rowH = as * 1.62, headH = fsz * 2.3, padX = ctx.clamp(fsz * 0.75, 8, 16), padB = as * 0.45;
    const L1 = fsz * 0.85, sp = fsz * 0.5, bh = bs * 1.5;
    const badgeW = (s) => Math.max(bh, ctx.measure(s, { size: bs, cls: 'viz-in-value', weight: 700 }) + bs * 0.9);
    const bwMax = Math.max(bh, ...links.map((l) => Math.max(badgeW(shortCard(l.ca)), badgeW(shortCard(l.cb)))));
    const endNeed = L1 + bs * 0.3 + bwMax;
    const nSide = (colL.length ? 1 : 0) + (colR.length ? 1 : 0);
    const gap = Math.max(W * 0.09, endNeed * 2 + fsz * 1.4);
    const fw = nSide ? ctx.clamp(W * (nar ? 0.27 : 0.3), fsz * 8, W * 0.36) : ctx.clamp(W * 0.42, fsz * 8, W);
    const cw = nSide ? Math.max(fsz * 4, Math.min(W * 0.27, (W - fw - gap * nSide) / nSide)) : 0;
    const total = nSide ? (cw + gap) * nSide + fw : fw;
    const x0 = Math.max(0, (W - total) / 2);
    const Lx = x0, Fx = colL.length ? x0 + cw + gap : x0, Rx = Fx + fw + gap;

    // 열 줄 목록: 단계 2 전부, 1 키만, 0 머리만. 많으면 외 n개 줄
    const MAXF = 6;
    const rowsOf = (o, lv, max) => {
      const fl = lv === 0 ? [] : lv === 2 ? o.fields : o.fields.filter((f) => f.key);
      return fl.length > max ? [...fl.slice(0, max - 1), { more: fl.length - max + 1 }] : fl;
    };
    const nameX = keyW + as * 0.55;
    const fitsW = (o, lv, w) => rowsOf(o, lv, MAXF).every((f) => f.more !== undefined || nameX + ctx.measure(f.name, { size: as, cls: 'viz-in-label' }) <= w - padX * 2);
    const boxH = (o, lv) => { const n = rowsOf(o, lv, MAXF).length; return headH + (n ? n * rowH + padB : 0); };
    const adj = (p, q) => links.some((l) => (l.a === p && l.b === q) || (l.a === q && l.b === p));
    const vNeed = 2 * (L1 + bs * 0.3 + bh) + fsz * 0.6, vgMin = fsz * 0.9;
    const colSum = (list, lv) => list.reduce((s, o, i) => s + boxH(o, lv) + (i ? (adj(list[i - 1], o) ? vNeed : vgMin) : 0), 0);
    let lv = 2;
    while (lv > 0 && ![colL, colR].every((list) => colSum(list, lv) <= H && list.every((o) => fitsW(o, lv, cw)))) lv--;
    // 머리만으로도 넘치면 뒤 표를 숨김
    let hidden = 0;
    [colL, colR].forEach((list) => {
      while (list.length > 1 && colSum(list, 0) > H - as * 1.6) { list.pop().gone = true; hidden++; }
    });

    // 강조 면
    const fh = Math.min(H, Math.max(H * (nar ? 0.68 : 0.6), lsF * 1.9 + ctx.fs(36) * 1.5 + 24));
    const fy = (H - fh) / 2;
    F.x = Fx; F.y = fy; F.w = fw; F.h = fh;

    // 열 놓기: 둘 이상이면 위아래 끝까지 벌림, 하나면 강조 면 가운데에
    const place = (list, x) => {
      const hs = list.map((o) => boxH(o, lv));
      const gs = list.map((o, i) => (i ? (adj(list[i - 1], o) ? vNeed : vgMin) : 0));
      const used = hs.reduce((a, b) => a + b, 0) + gs.reduce((a, b) => a + b, 0);
      const extra = list.length > 1 ? Math.max(0, H - used) / (list.length - 1) : 0;
      let y = list.length === 1 ? ctx.clamp(fy + fh / 2 - hs[0] / 2, 0, Math.max(0, H - hs[0])) : 0;
      list.forEach((o, i) => {
        if (i) y += gs[i] + extra;
        o.x = x; o.y = y; o.w = cw; o.h = hs[i]; o.rows = rowsOf(o, lv, MAXF);
        y += hs[i];
      });
    };
    place(colL, Lx);
    place(colR, Rx);
    const shownE = ents.filter((o) => !o.gone);
    const shownL = links.filter((l) => !l.a.gone && !l.b.gone);

    // 강조 면 안: 머리(이름) → 열 줄 → 행 수. 행 수가 들어갈 때까지 줄을 덜어 냄
    const face = ctx.focusFill(ctx.svg, { x: F.x, y: F.y, w: F.w, h: F.h, r: rad * 2.5 }, { dir: 'x' });
    const padF = ctx.clamp(fw * 0.07, 12, 26), headF = lsF * 1.9, rowF = as * 1.8;
    const fg = ctx.el('g');
    let res = null;
    F.rows = [];
    for (let lf = 2; lf >= 0; lf--) {
      const rs = rowsOf(F, lf, 7);
      if (lf > 0 && !rs.every((f) => f.more !== undefined || nameX + ctx.measure(f.name, { size: as, cls: 'viz-in-label', weight: 650 }) <= fw - padF * 2)) continue;
      const top = fy + headF + rs.length * rowF + (rs.length ? as * 0.2 : 0);
      if (!Number.isFinite(F.count)) {
        if (top <= fy + fh - as || lf === 0) { F.rows = rs; break; }
        continue;
      }
      if (fy + fh - top < ctx.fs(30) * 1.3 && lf > 0) continue;
      res = ctx.numberIn(ctx.svg, {
        box: { x: F.x, y: top, w: F.w, h: fy + fh - top }, value: ctx.fmt(F.count, { format: 'compact', unit: false }),
        unit, on: face, out: 'none', align: 'bl', min: ctx.fs(30)
      });
      if (res.g) { F.rows = rs; break; }
      res = null;
    }
    const nm = ctx.text(fg, F.label, { x: F.x + padF, y: fy + headF * 0.55, size: lsF, cls: 'viz-in-name ' + ctx.onClass(face, F.x + padF, fy), weight: 700, maxW: fw - padF * 2, keep: false });
    nm.style.fontWeight = 700;
    const keyed = new Set(shownL.filter((l) => l.a === F || l.b === F).map((l) => l.key));
    F.rowY = new Map();
    F.rows.forEach((f, i) => {
      const y = fy + headF + rowF * (i + 0.5), x = F.x + padF;
      if (f.more !== undefined) { ctx.text(fg, `외 ${f.more}개`, { x: x + nameX, y, size: as, cls: 'viz-in-sub ' + ctx.onClass(face, x, y), keep: false }); return; }
      F.rowY.set(f.name, y);
      if (f.key) ctx.text(fg, f.key, { x, y, size: as, cls: 'viz-in-sub ' + ctx.onClass(face, x, y), weight: 700, keep: false });
      const on = keyed.has(f.name);
      ctx.text(fg, f.name, { x: x + nameX, y, size: as, cls: (on ? 'viz-in-label ' : 'viz-in-sub ') + ctx.onClass(face, x + nameX, y), weight: on ? 650 : 500, maxW: fw - padF * 2 - nameX, keep: false });
    });

    // 둘레 표: 머리 띠(진한 단계) + 몸(옅은 단계), 열 줄
    const boxes = [];
    shownE.forEach((o) => {
      if (o === F) return;
      const g = ctx.el('g');
      const r = Math.min(rad * 1.5, o.w / 4, o.h / 4);
      const hasRows = o.rows.length > 0;
      const sHead = o.st, sBody = o.st + 2;
      ctx.el('rect', { class: ctx.step(hasRows ? sBody : sHead), x: o.x, y: o.y, width: o.w, height: o.h, rx: r }, g);
      if (hasRows) {
        const y1 = o.y + headH;
        ctx.el('path', { class: ctx.step(sHead), d: `M${o.x} ${y1}V${o.y + r}Q${o.x} ${o.y} ${o.x + r} ${o.y}H${o.x + o.w - r}Q${o.x + o.w} ${o.y} ${o.x + o.w} ${o.y + r}V${y1}Z` }, g);
      }
      // 머리: 이름 왼쪽, 행 수 오른쪽(이름이 잘리면 행 수를 뺌)
      const cy = o.y + headH / 2, onH = `on-s${sHead + 1}`;
      const cnt = Number.isFinite(o.count) ? ctx.fmt(o.count, { format: 'number', digits: 0, unit: false }) + unit : '';
      const cntW = cnt ? ctx.measure(cnt, { size: as, cls: 'viz-in-value' }) : 0;
      const nameW = ctx.measure(o.label, { size: fsz, cls: 'viz-in-label', weight: 700 });
      const withCnt = cnt && nameW + cntW + fsz * 0.8 <= o.w - padX * 2;
      const t = ctx.text(g, o.label, { x: o.x + padX, y: cy, size: fsz, cls: 'viz-in-label ' + onH, weight: 700, maxW: o.w - padX * 2 - (withCnt ? cntW + fsz * 0.8 : 0), keep: false });
      t.style.fontWeight = 700;
      if (withCnt) ctx.text(g, cnt, { x: o.x + o.w - padX, y: cy, size: as, cls: 'viz-in-value ' + onH, anchor: 'end', keep: false });
      o.rowY = new Map();
      const onB = `on-s${sBody + 1}`;
      o.rows.forEach((f, i) => {
        const y = o.y + headH + as * 0.2 + rowH * (i + 0.5), x = o.x + padX;
        if (f.more !== undefined) { ctx.text(g, `외 ${f.more}개`, { x: x + nameX, y, size: as, cls: 'viz-tick', keep: false }); return; }
        o.rowY.set(f.name, y);
        if (f.key) ctx.text(g, f.key, { x, y, size: as, cls: 'viz-in-value ' + onB, weight: 700, keep: false });
        ctx.text(g, f.name, { x: x + nameX, y, size: as, cls: 'viz-in-label ' + onB, maxW: o.w - padX * 2 - nameX, keep: false });
      });
      boxes.push(g);
    });

    // 선 끝 자리: 키 줄이 보이면 그 줄, 아니면 그 변을 쓰는 선끼리 나눠 앉힘
    const colOf = (o) => (o === F ? 'F' : colL.includes(o) ? 'L' : 'R');
    const ends = [];
    shownL.forEach((l) => {
      const ka = colOf(l.a), kb = colOf(l.b);
      if (ka === kb && ka !== 'F') {
        const list = ka === 'L' ? colL : colR, ia = list.indexOf(l.a), ib = list.indexOf(l.b);
        if (Math.abs(ia - ib) === 1) {
          const up = ia < ib ? l.a : l.b, lo = up === l.a ? l.b : l.a, x = up.x + up.w / 2;
          l.kind = 'v';
          l.ea = { o: l.a, x, y: l.a === up ? up.y + up.h : lo.y, dx: 0, dy: l.a === up ? 1 : -1 };
          l.eb = { o: l.b, x, y: l.b === up ? up.y + up.h : lo.y, dx: 0, dy: l.b === up ? 1 : -1 };
          return;
        }
        const dir = ka === 'L' ? 1 : -1, x = ka === 'L' ? l.a.x + l.a.w : l.a.x;
        l.kind = 'loop';
        l.ea = { o: l.a, x, dx: dir, dy: 0 };
        l.eb = { o: l.b, x: ka === 'L' ? l.b.x + l.b.w : l.b.x, dx: dir, dy: 0 };
      } else {
        const aLeft = l.a.x < l.b.x;
        l.kind = 'h';
        l.ea = { o: l.a, x: aLeft ? l.a.x + l.a.w : l.a.x, dx: aLeft ? 1 : -1, dy: 0 };
        l.eb = { o: l.b, x: aLeft ? l.b.x : l.b.x + l.b.w, dx: aLeft ? -1 : 1, dy: 0 };
      }
      [l.ea, l.eb].forEach((e) => { const y = e.o.rowY && e.o.rowY.get(l.key); if (y !== undefined) e.y = y; ends.push(e); });
      l.ea.peer = l.eb; l.eb.peer = l.ea;
    });
    const groups = new Map();
    ends.forEach((e) => { if (e.y !== undefined) return; const k = e.o.label + '|' + e.dx; if (!groups.has(k)) groups.set(k, []); groups.get(k).push(e); });
    groups.forEach((list) => {
      const o = list[0].o, top = o === F ? F.y + headF : o.y, bot = o.y + o.h;
      const cyOf = (e) => (e.peer.y !== undefined ? e.peer.y : e.peer.o.y + e.peer.o.h / 2);
      list.sort((p, q) => cyOf(p) - cyOf(q));
      list.forEach((e, i) => { e.y = top + (bot - top) * (i + 1) / (list.length + 1); });
    });

    // 선과 끝 기호
    const lines = [], marks = [];
    const lwF = Math.max(2.5, fsz * 0.19), lw = Math.max(1.75, fsz * 0.12);
    shownL.forEach((l) => {
      const isF = l.a === F || l.b === F;
      const cls = 'viz-line' + (isF ? ' is-focus' : '');
      const a = l.ea, b = l.eb;
      let dpath;
      if (l.kind === 'v') dpath = `M${a.x} ${a.y}V${b.y}`;
      else if (l.kind === 'loop') {
        const bx = a.x + a.dx * gap * 0.42;
        dpath = `M${a.x} ${a.y}C${bx} ${a.y} ${bx} ${b.y} ${b.x} ${b.y}`;
      } else {
        const stub = Math.max(0, Math.min(endNeed, Math.abs(b.x - a.x) / 2 - 2)), xa = a.x + a.dx * stub, xb = b.x + b.dx * stub, mx = (xa + xb) / 2;
        dpath = `M${a.x} ${a.y}H${xa}C${mx} ${a.y} ${mx} ${b.y} ${xb} ${b.y}H${b.x}`;
      }
      const p = ctx.el('path', { class: cls, d: dpath, fill: 'none' });
      p.style.strokeWidth = (isF ? lwF : lw) + 'px';
      p.style.strokeLinecap = 'butt';
      if (!isF) p.style.opacity = 0.8;
      lines.push(p);
      const g = ctx.el('g');
      [[a, l.ca], [b, l.cb]].forEach(([e, c]) => {
        const px = Math.abs(e.dy), py = Math.abs(e.dx);
        let dd;
        if (many(c)) {
          const qx = e.x + e.dx * L1, qy = e.y + e.dy * L1;
          dd = `M${e.x + px * sp} ${e.y + py * sp}L${qx} ${qy}L${e.x - px * sp} ${e.y - py * sp}M${e.x} ${e.y}L${qx} ${qy}`;
        } else {
          const qx = e.x + e.dx * L1 * 0.5, qy = e.y + e.dy * L1 * 0.5;
          dd = `M${qx - px * sp} ${qy - py * sp}L${qx + px * sp} ${qy + py * sp}`;
        }
        const gp = ctx.el('path', { class: cls, d: dd, fill: 'none' }, g);
        gp.style.strokeWidth = (isF ? lwF : lw) + 'px';
        gp.style.strokeLinecap = 'round';
        const s = shortCard(c), w = badgeW(s), off = L1 + bs * 0.3;
        const cx = e.x + e.dx * (off + w / 2), cy = e.y + e.dy * (off + bh / 2);
        const bx = { x: cx - w / 2, y: cy - bh / 2, w, h: bh, r: bh / 2 };
        let on = 'on-s1';
        if (isF) on = ctx.onClass(ctx.focusFill(g, bx, { dir: 'y' }), cx, cy);
        else ctx.el('rect', { class: ctx.step(0), x: bx.x, y: bx.y, width: w, height: bh, rx: bh / 2 }, g);
        ctx.text(g, s, { x: cx, y: cy, size: bs, cls: 'viz-in-value ' + on, anchor: 'middle', weight: 700, keep: false });
      });
      marks.push(g);
    });
    // 선은 상자 아래로
    lines.slice().reverse().forEach((p) => ctx.svg.insertBefore(p, ctx.svg.firstChild));
    if (ctx.svg.querySelector('defs')) ctx.svg.insertBefore(ctx.svg.querySelector('defs'), ctx.svg.firstChild);

    const more = hidden ? `외 ${hidden}개` : '';
    if (more) boxes.push(ctx.text(ctx.svg, more, { x: 0, y: H - as * 0.6, size: as, cls: 'viz-tick', keep: false }));

    const t1 = ctx.enter(face, { kind: 'grow', axis: 'y', origin: 'center', delay: 100, duration: 600 });
    const t2 = ctx.enter([res && res.g, fg], { kind: 'fade', dy: 8, delay: t1 - 150, duration: 420 });
    const t3 = ctx.enter(boxes, { kind: 'fade', delay: 250, stagger: 70, duration: 420 });
    const t4 = ctx.enter(lines, { kind: 'draw', delay: Math.max(t2, t3) - 300, stagger: 80, duration: 700 });
    ctx.enter(marks, { kind: 'fade', delay: t4 - 250, stagger: 60, duration: 360 });
  }
});
