/* 0·1·2점 판정표: 점검 항목 행 × 점수 수준 열. 항목마다 이번 판정 수준까지 칸을 옅은 톤으로 채워 채운 칸 수가 점수로 보이고,
   판정 칸은 남색 잉크로 한 단 짙게, 못 미친 수준은 점선 윤곽 칸으로 남김. 수준 차례는 머리 줄의 화살촉.
   강조 항목 행은 높게 펼쳐 판정 칸만 강조 면으로 칠하고 그 안에 판정 문구와 점수, 다음 칸은 흰 면 + 점선 윤곽.
   칸 글은 줄을 접어 끝까지 보임(판이 좁을 때만 말줄임). 킷 v1.4 */
VIZ.define({
  schema: { areas: { min: 1, max: 6, row: { area: 'text', items: 'list' } } },
  fields: { current: 'any?', levelNames: 'list?' },
  draw(ctx, d) {
    const { W, H } = ctx;
    if (W < 160 || H < 120) return ctx.empty('그릴 자리가 너무 좁음');
    const fs = ctx.fs(15), ts = ctx.fs(14), ns = ctx.fs(16), hsz = ctx.fs(17);
    const rad = Math.min(parseFloat(ctx.css('--mark-radius')) || 0, 8);
    const str = (v) => (typeof v === 'string' ? v.trim() : typeof v === 'number' && Number.isFinite(v) ? String(v) : '');
    const cur = d.current && typeof d.current === 'object' && !Array.isArray(d.current) ? d.current : {};

    // 항목 펼치기: 영역 순서대로, 이름 없는 항목은 뺌
    const items = [];
    d.areas.forEach((a) => (a.items || []).forEach((it, k) => {
      if (!it || typeof it !== 'object') return;
      const name = str(it.name);
      if (!name) return;
      const levels = Array.isArray(it.levels) ? it.levels.map(str) : [];
      items.push({ area: a.area, first: k === 0, name, levels, score: NaN });
    }));
    if (!items.length) return ctx.empty('점검 항목이 없음');
    const nL = ctx.clamp(Math.max(...items.map((o) => o.levels.length)), 2, 4);
    items.forEach((o) => {
      const v = cur[o.name];
      if (typeof v === 'number' && Number.isInteger(v) && v >= 0 && v < nL) o.score = v;
    });
    const judged = items.filter((o) => Number.isFinite(o.score));
    if (!judged.length) return ctx.empty('이번 판정(current)이 없음');
    let F = d.focus !== undefined ? judged.find((o) => o.name === String(d.focus)) : null;
    if (!F) F = judged.reduce((m, o) => (o.score < m.score ? o : m), judged[0]);

    // 열: 왼쪽 이름 열 + 수준 열 nL개(사이 틈)
    const lvName = (k) => str(Array.isArray(d.levelNames) ? d.levelNames[k] : '');
    const nameW = Math.max(...items.map((o) => ctx.measure(o.name, { size: ns, cls: 'viz-label is-focus', weight: 650 })));
    const nw = ctx.clamp(nameW + fs * 1.2, W * 0.15, W * 0.24);
    const ag = ctx.clamp(fs * 1.3, 14, 26);
    const cw = (W - nw - ag * (nL - 1)) / nL;
    const xOf = (k) => nw + k * (cw + ag);
    const headH = hsz * 2.1;
    const rg = ctx.clamp(H * 0.012, 4, 8);
    const lh = fs * 1.22;
    const padX = ctx.clamp(cw * 0.06, 8, 14), padY = fs * 0.42;
    const tw = cw - padX * 2;

    // 행 높이: 칸 글을 접은 줄 수만큼. 다 안 들어가면 줄 상한을 낮추고, 그래도 모자라면 뒤 항목부터 숨김
    const body = H - headH;
    const others = items.filter((o) => o !== F);
    const lineCount = (s, cap) => (s ? ctx.wrap(s, tw, { size: fs, cls: 'viz-label' }, cap).length : 1);
    const need = (o, cap) => {
      let L = 1;
      for (let k = 0; k < nL; k++) L = Math.max(L, lineCount(o.levels[k] || '', cap));
      return { L, h: L * lh + padY * 2 };
    };
    const fhMin = Math.min(body, Math.max(fs * 5, body * 0.24));
    // 한 줄로 먼저 세우고, 남는 높이 안에서 앞 행부터 두 줄 → 세 줄로 펼침
    let plan = others.map((o) => need(o, 1)), shown = others.length;
    const used = (n) => plan.slice(0, n).reduce((a, p) => a + p.h + rg, 0);
    while (shown > 0 && used(shown) + fhMin > body) shown--;
    for (let cap = 2; cap <= 3; cap++) {
      for (let i = 0; i < shown; i++) {
        const nx = need(others[i], cap);
        if (nx.L <= plan[i].L) continue;
        const old = plan[i];
        plan[i] = nx;
        if (used(shown) + fhMin > body) plan[i] = old;
      }
    }
    const keepSet = new Set(others.slice(0, shown));
    const planOf = new Map(others.map((o, i) => [o, plan[i]]));
    const rows = items.filter((o) => o === F || keepSet.has(o));
    const hidden = items.length - rows.length;
    const fh = body - rows.filter((o) => o !== F).reduce((a, o) => a + planOf.get(o).h + rg, 0);

    const marks = [], texts = [], heads = [], arrows = [];
    let face = null, res = null, focusText = null;

    // 머리: 점수 + 수준 이름, 사이 화살촉이 차례
    for (let k = 0; k < nL; k++) {
      const g = ctx.el('g'), x = xOf(k), sc = `${k}점`, f = k === F.score;
      ctx.text(g, sc, { x, y: headH * 0.42, size: hsz, cls: f ? 'viz-label is-focus' : 'viz-label', weight: 700, keep: false });
      const nm = lvName(k);
      const sw = ctx.measure(sc, { size: hsz, cls: 'viz-label', weight: 700 }) + ts * 0.5;
      if (nm && cw - sw > ts * 2) ctx.text(g, nm, { x: x + sw, y: headH * 0.42, size: ts, cls: 'viz-tick', maxW: cw - sw, keep: false });
      heads.push(g);
      if (k < nL - 1) {
        const a = ctx.arrowHead(ctx.svg, { x: xOf(k + 1) - ag * 0.3, y: headH * 0.42, dir: 'right', size: ctx.clamp(ag * 0.42, 7, 11) });
        a.style.fill = 'var(--ink-ramp-4)';
        arrows.push(a);
      }
    }
    if (hidden) heads.push(ctx.text(ctx.svg, `외 ${hidden}개`, { x: 0, y: headH * 0.42, size: ts, cls: 'viz-tick', keep: false }));

    const cellText = (g, txt, box, cls, L, weight) => {
      if (!txt) return;
      ctx.text(g, txt, { x: box.x + padX, y: box.y + box.h / 2, size: fs, cls, weight, maxW: tw, lines: Math.max(1, L), lineHeight: 1.22, keep: false });
    };
    const cellTop = (g, txt, box, cls, L, weight) => {
      if (!txt) return;
      ctx.text(g, txt, { x: box.x + padX, y: box.y + padY + fs * 0.92, size: fs, cls, weight, maxW: tw, lines: Math.max(1, L), lineHeight: 1.22, baseline: 'alphabetic', keep: false });
    };

    let y = headH;
    rows.forEach((o) => {
      const isF = o === F;
      const h = isF ? fh : planOf.get(o).h;
      const L = isF ? Math.max(1, Math.floor((h - padY * 2) / lh)) : planOf.get(o).L;

      // 이름 열: 영역(그 영역 첫 항목·강조 항목, 자리가 있을 때) + 항목 이름(두 줄까지 접음)
      const g = ctx.el('g');
      const nmCls = isF ? 'viz-label is-focus' : 'viz-label';
      const nmSize = isF ? ctx.fs(ns * 1.15) : ns;
      const showArea = (o.first || isF) && str(o.area) && h >= ts * 1.4 + nmSize * 1.3;
      if (isF) {
        if (showArea) ctx.text(g, str(o.area), { x: 0, y: y + padY + ts * 0.5, size: ts, cls: 'viz-tick', maxW: nw - fs * 0.6, keep: false });
        ctx.text(g, o.name, { x: 0, y: y + padY + (showArea ? ts * 1.5 : 0) + nmSize * 0.9, size: nmSize, cls: nmCls, weight: 700, maxW: nw - fs * 0.6, lines: 2, lineHeight: 1.2, baseline: 'alphabetic', keep: false });
      } else {
        const nl = h >= nmSize * 2.6 + padY ? 2 : 1;
        ctx.text(g, o.name, { x: 0, y: y + h / 2, size: nmSize, cls: nmCls, weight: 600, maxW: nw - fs * 0.6, lines: nl, lineHeight: 1.2, keep: false });
      }
      texts.push(g);

      for (let k = 0; k < nL; k++) {
        const box = { x: xOf(k), y, w: cw, h }, txt = o.levels[k] || '';
        const reached = Number.isFinite(o.score) && k <= o.score, here = k === o.score;
        if (isF && here) {
          face = ctx.focusFill(ctx.svg, { ...box, r: rad * 1.6 }, { dir: 'y' });
          const pad = ctx.clamp(Math.min(cw, h) * 0.08, 10, 22);
          const ls = ctx.fs(Math.min(20, Math.max(fs * 1.08, h * 0.085)));
          const tcls = 'viz-in-name ' + ctx.onClass(face, box.x + pad, box.y + pad);
          const wr = ctx.wrap(txt, cw - pad * 2, { size: ls, cls: 'viz-in-name', weight: 650 }, 3);
          const topH = pad + wr.length * ls * 1.3;
          focusText = ctx.text(ctx.svg, txt, { x: box.x + pad, y: box.y + pad + ls * 0.95, size: ls, cls: tcls, weight: 650, maxW: cw - pad * 2, lines: 3, lineHeight: 1.3, baseline: 'alphabetic', keep: false });
          res = ctx.numberIn(ctx.svg, { box: { x: box.x, y: box.y + topH, w: box.w, h: Math.max(0, box.h - topH) }, value: k, digits: 0, unit: '점', on: face, out: 'none', align: 'bl', kind: 'diagram', min: ctx.fs(24) });
          if (!res.g) { focusText.remove(); focusText = null; res = ctx.numberIn(ctx.svg, { box, value: k, digits: 0, unit: '점', on: face, out: 'none', kind: 'diagram', min: ctx.fs(18) }); }
          continue;
        }
        const cg = ctx.el('g');
        if (isF && k === o.score + 1) {
          // 다음 수준: 흰 면 + 점선 윤곽, 강조 칸에서 들어오는 선
          ctx.el('rect', { class: 'viz-box', x: box.x, y: box.y, width: box.w, height: box.h, rx: rad * 1.6 }, cg);
          ctx.el('rect', { class: 'viz-outline is-plan', x: box.x + 0.75, y: box.y + 0.75, width: box.w - 1.5, height: box.h - 1.5, rx: rad * 1.6 }, cg);
          const capT = d.nextLabel ? String(d.nextLabel) : '다음에 갖출 기준';
          const ls = ctx.fs(fs * 1.08);
          ctx.text(cg, capT, { x: box.x + padX, y: box.y + padY + ts * 0.55, size: ts, cls: 'viz-tick', maxW: tw, keep: false });
          if (txt) ctx.text(cg, txt, { x: box.x + padX, y: box.y + padY + ts * 1.5 + ls * 0.95, size: ls, cls: 'viz-label is-focus', weight: 650, maxW: tw, lines: Math.max(1, Math.min(4, Math.floor((h - padY * 2 - ts * 1.5) / (ls * 1.3)))), lineHeight: 1.3, baseline: 'alphabetic', keep: false });
          const ay = box.y + Math.min(h / 2, fs * 2.4), x1 = xOf(k) - ag + 2, x2 = xOf(k) - 3;
          const ln = ctx.el('line', { class: 'viz-pipe', x1, y1: ay, x2: x2 - 6, y2: ay });
          ln.style.stroke = ctx.focusStroke({ x1, y1: ay, x2, y2: ay });
          ln.style.strokeWidth = '2px';
          arrows.push(ln, ctx.arrowHead(ctx.svg, { x: x2, y: ay, dir: 'right', size: ctx.fs(9), cls: 'viz-arrow is-focus' }));
        } else if (reached && here) {
          // 이번 판정 칸: 남색 잉크 한 단 짙게
          const r = ctx.el('rect', { class: 'viz-box', x: box.x + 0.5, y: box.y + 0.5, width: box.w - 1, height: box.h - 1, rx: rad * 1.4 }, cg);
          r.style.fill = 'var(--ink-ramp-5)';
          r.style.stroke = 'var(--ink-ramp-3)';
          (isF ? cellTop : cellText)(cg, txt, box, 'viz-label is-focus', L, 600);
        } else if (reached) {
          // 지나온 수준: 옅은 톤 + 가는 테
          ctx.el('rect', { class: 'viz-cap', x: box.x + 0.5, y: box.y + 0.5, width: box.w - 1, height: box.h - 1, rx: rad * 1.4 }, cg);
          (isF ? cellTop : cellText)(cg, txt, box, 'viz-label', L);
        } else {
          // 못 미친 수준: 점선 윤곽
          ctx.el('rect', { class: 'viz-outline is-plan', x: box.x + 0.75, y: box.y + 0.75, width: box.w - 1.5, height: box.h - 1.5, rx: rad * 1.4 }, cg).style.stroke = 'var(--ink-ramp-4)';
          (isF ? cellTop : cellText)(cg, txt, box, 'viz-tick', L);
        }
        marks.push(cg);
      }
      y += h + rg;
    });

    const t1 = ctx.enter(marks, { kind: 'fade', delay: 0, stagger: Math.min(30, 500 / Math.max(1, marks.length)), duration: 380 });
    const t2 = ctx.enter(face, { kind: 'fade', delay: Math.max(0, t1 - 250), duration: 520 });
    ctx.enter([res && res.g, focusText].filter(Boolean), { kind: 'fade', dy: 8, delay: t2 - 200, duration: 420 });
    ctx.enter([...arrows, ...texts, ...heads], { kind: 'fade', delay: 150, duration: 400 });
  }
});
