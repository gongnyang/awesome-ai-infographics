/* 상태 점검표: 점검 표식 · 확인 항목 · 담당 · 기한 일정 띠 · 상태. 킷 v1.4
   왼쪽 점검 표식: 완료는 옅은 남색 원 안 체크, 남은 항목은 가는 테 고리(대기는 점선). 완료 줄은 글자를 옅게.
   기한 칸은 날짜 띠: 첫 기한에서 그 줄 기한까지 가는 선과 점. 마감 순서가 계단으로 보임.
   강조는 한 곳: focus 항목 줄을 흰 면 상자(viz-box is-lift)로 띄우고, 강조색은 그 줄의 상태 칩 하나에만.
   남은 줄의 상태는 가는 테 캡슐. 8행을 넘는 항목만 「외 n개」 */
VIZ.define({
  schema: { items: { min: 1, row: { no: 'num', text: 'text', owner: 'text', due: 'text', status: 'text' } } },
  fields: { headers: 'list', focus: 'num?', digits: 'num?', done: 'text?' },
  draw(ctx, d) {
    const { W, H } = ctx;
    const doneName = d.done || '완료';
    const dayOf = (s) => { const m = String(s).match(/(\d+)\s*월\s*(\d+)\s*일/) || String(s).match(/(\d+)[./-](\d+)/); return m ? (+m[1]) * 31 + (+m[2]) : null; };
    const all = d.items.map((it) => ({ no: it.no, text: String(it.text), owner: String(it.owner || ''), due: String(it.due || ''), status: String(it.status || ''), day: dayOf(it.due), done: it.status === doneName }));
    if (!all.length) return ctx.empty('표시할 항목 없음');
    const items = all.slice(0, 8), more = all.length - items.length;
    const fr = items.findIndex((it) => it.no === d.focus);
    const days = items.map((it) => it.day).filter((v) => v != null);
    const d0 = days.length ? Math.min(...days) : 0, d1 = days.length ? Math.max(...days) : 1;
    const heads = d.headers || [];
    const hd = heads.length >= 5 ? heads.slice(1) : heads; // 번호 머리는 그리지 않음(점검 표식 열)
    const sc = ctx.scale || 1;
    const lo = Math.max(ctx.embed ? 12 : 14, Math.ceil(11.5 / sc));
    const M = (s, st) => ctx.measure(String(s), st);

    let L = null;
    for (let f = ctx.fs(20); f >= lo && !L; f -= 1) {
      const pad = Math.max(6, f * 0.65);
      const tst = { size: f, cls: 'viz-label', weight: 650 }, ost = { size: f, cls: 'viz-label' };
      const hst = { size: Math.max(lo, Math.round(f * 0.8)), cls: 'viz-tick' };
      const dst = { size: Math.max(lo, Math.round(f * 0.86)), cls: 'viz-value' };
      const chip = { size: Math.max(lo, Math.round(f * 0.9)), cls: 'viz-label', weight: 650 };
      const mk = f * 1.9;
      const oW = Math.max(M(hd[1] || '', hst), ...items.map((it) => M(it.owner, ost))) + pad * 2;
      const dateW = Math.max(...items.map((it) => M(it.due, dst)));
      const sW = Math.max(M(hd[3] || '', hst), ...items.map((it) => M(it.status, chip) + f * 1.6)) + pad * 2;
      const tW = Math.max(M(hd[0] || '', hst), ...items.map((it) => M(it.text, tst))) + pad * 2;
      const stripMin = dateW + f * 3;
      const rest = W - mk - oW - sW - tW;
      if (rest < stripMin + pad * 2) continue;
      const headH = f * 2.4, moreH = more ? f * 1.6 : 0;
      const rowH = Math.min(f * 3.6, (H - headH - moreH) / items.length);
      if (rowH < f * 1.9) continue;
      L = { f, pad, tst, ost, hst, dst, chip, mk, oW, sW, tW, dateW, stripW: rest, headH, moreH, rowH };
    }
    if (!L) return ctx.empty('칸이 너무 작음');
    const { f, pad, tst, ost, hst, dst, chip, mk, oW, sW, dateW, stripW, headH, moreH, rowH } = L;
    // 남는 폭은 일정 띠가 가져가되 항목 글 칸에도 조금
    const tW = L.tW;
    const xT = mk, xO = xT + tW, xD = xO + oW, xS = xD + stripW, tableW = xS + sW;
    const yTop = Math.max(0, (H - headH - rowH * items.length - moreH) * 0.4);
    const rad = parseFloat(ctx.css('--mark-radius')) || 0;
    const sx0 = xD + pad, sx1 = xD + stripW - pad - dateW - f * 0.6;
    const dx = (v) => (d1 > d0 ? sx0 + (sx1 - sx0) * (v - d0) / (d1 - d0) : (sx0 + sx1) / 2);

    const hairs = [], late = [], marks = [];
    let lift = null, face = null, chipT = null;
    const hy = yTop + headH * 0.5;
    [[hd[0], xT + pad, 'start'], [hd[1], xO + pad, 'start'], [hd[2], xD + pad, 'start'], [hd[3], xS + pad, 'start']].forEach(([s, x, a]) => late.push(ctx.text(ctx.svg, String(s ?? ''), { ...hst, x, y: hy, anchor: a, keep: false })));
    const hairAt = (y) => hairs.push(ctx.el('line', { class: 'viz-hair', x1: 0, x2: tableW, y1: Math.round(y) + 0.5, y2: Math.round(y) + 0.5 }));
    hairAt(yTop + headH);

    items.forEach((it, k) => {
      const y = yTop + headH + k * rowH, cy = y + rowH / 2, isF = k === fr;
      if (isF) lift = ctx.el('rect', { class: 'viz-box is-lift', x: 0.5, y: y + 2, width: tableW - 1, height: rowH - 4, rx: Math.max(6, rad * 2 + 2) });
      else if (k > 0 && k - 1 !== fr) hairAt(y);
      // 점검 표식
      const r = Math.min(f * 0.62, rowH * 0.3), mx = mk * 0.5;
      const g = ctx.el('g');
      if (it.done) {
        ctx.el('circle', { class: 'cl-done', cx: mx, cy, r }, g);
        ctx.el('path', { class: 'cl-tick', d: `M${mx - r * 0.42},${cy + r * 0.02} L${mx - r * 0.1},${cy + r * 0.34} L${mx + r * 0.46},${cy - r * 0.32}` }, g);
      } else {
        ctx.el('circle', { class: 'cl-ring' + (isF ? ' is-focus' : ' is-wait'), cx: mx, cy, r }, g);
        if (isF) ctx.el('circle', { class: 'viz-core', cx: mx, cy, r: r * 0.42 }, g);
      }
      marks.push(g);
      const tone = it.done ? 'cl-past' : isF ? 'cl-strong' : '';
      const tg = ctx.el('g');
      ctx.text(tg, it.text, { ...tst, cls: 'viz-label ' + tone, weight: isF ? 750 : it.done ? 500 : 650, x: xT + pad, y: cy, keep: false });
      ctx.text(tg, it.owner, { ...ost, cls: 'viz-label ' + tone, x: xO + pad, y: cy, keep: false });
      late.push(tg);
      // 일정 띠: 첫 기한부터 이 기한까지 가는 줄, 끝에 점과 날짜
      if (it.day != null) {
        const px = dx(it.day);
        marks.push(ctx.el('line', { class: 'cl-span' + (it.done ? ' is-done' : isF ? ' is-focus' : ''), x1: sx0, x2: px, y1: cy, y2: cy }));
        marks.push(ctx.el('circle', { class: it.done ? 'cl-pt is-done' : isF ? 'cl-pt is-focus' : 'cl-pt', cx: px, cy, r: Math.max(3, f * (isF ? 0.3 : 0.24)) }));
        late.push(ctx.text(ctx.svg, it.due, { ...dst, cls: 'viz-value ' + tone, weight: isF ? 700 : 500, x: px + f * 0.6, y: cy, keep: false }));
      } else late.push(ctx.text(ctx.svg, it.due, { ...dst, x: sx0, y: cy, keep: false }));
      // 상태 칩
      const cw = M(it.status, chip) + f * 1.4, ch = Math.min(rowH - 10, f * 1.9);
      const cb = { x: xS + pad, y: cy - ch / 2, w: cw, h: ch };
      if (isF) {
        face = ctx.focusFill(ctx.svg, { ...cb, r: ch / 2 }, { dir: 'x' });
        const cx = cb.x + cw / 2;
        chipT = ctx.text(ctx.svg, it.status, { ...chip, weight: 750, cls: 'viz-in-label ' + ctx.onClass(face, cx, cy), x: cx, y: cy, anchor: 'middle', keep: false });
      } else if (it.done) {
        late.push(ctx.text(ctx.svg, it.status, { ...chip, cls: 'viz-label cl-past', weight: 500, x: cb.x + f * 0.7, y: cy, keep: false }));
      } else {
        const cg = ctx.el('g');
        ctx.el('rect', { class: 'viz-box cl-chip', x: cb.x, y: cb.y, width: cw, height: ch, rx: ch / 2 }, cg);
        ctx.text(cg, it.status, { ...chip, x: cb.x + cw / 2, y: cy, anchor: 'middle', keep: false });
        late.push(cg);
      }
    });
    const yEnd = yTop + headH + rowH * items.length;
    if (fr !== items.length - 1) hairAt(yEnd);
    if (more) late.push(ctx.text(ctx.svg, '항목 외 ' + more + '개', { ...hst, x: xT + pad, y: yEnd + moreH * 0.6, keep: false }));
    if (lift) hairs.forEach((h) => ctx.svg.insertBefore(h, lift));

    ctx.enter(hairs, { kind: 'fade', stagger: 10, duration: 380 });
    if (lift) ctx.enter(lift, { kind: 'fade', delay: 80, duration: 420 });
    const t0 = face ? ctx.enter(face, { kind: 'fade', delay: 300, duration: 460 }) : 0;
    ctx.enter(chipT, { kind: 'fade', delay: t0, duration: 380 });
    ctx.enter(marks, { kind: 'fade', delay: 160, stagger: 30, duration: 420 });
    ctx.enter(late, { kind: 'fade', delay: 140, stagger: 25, duration: 420 });
  }
});
