/* 파레토 계단: 원인을 큰 순으로 세워 누적 비중을 계단으로 쌓음. 기준선 앞 원인들을 한 덩어리 강조 계단으로 묶고 그 안에 몫. 킷 v1.1 */
VIZ.define({
  schema: { rows: { min: 1, max: 12, row: { label: 'text', value: 'num' } } },
  fields: { cut: 'num?', groupText: 'text?', digits: 'num?' },
  draw(ctx, d) {
    const { W, H } = ctx;
    const fs = ctx.fs(16), ls = ctx.fs(18);
    // 몫 표기 자릿수: digits(기본 0)
    const dg = Number.isFinite(d.digits) ? ctx.clamp(Math.round(d.digits), 0, 4) : 0;
    const rows = d.rows.map((r) => ({ label: r.label, value: Math.max(0, r.value) }))
      .sort((a, b) => b.value - a.value);
    const total = rows.reduce((s, r) => s + r.value, 0);
    if (!total) return ctx.empty('합계가 0');
    const n = rows.length;
    const cut = d.cut > 0 && d.cut < 100 ? d.cut : 80;
    let acc = 0;
    rows.forEach((r) => { r.from = acc; acc += ctx.div(r.value * 100, total); r.to = acc; });
    rows[n - 1].to = 100;
    // 기준선에 닿기 전까지의 원인 = 강조 묶음
    const k = ctx.clamp(rows.filter((r) => r.to < cut - 1e-9).length, 1, n);
    const sum = rows.slice(0, k).reduce((s, r) => s + r.value, 0);

    // 칸: 강조 칸은 넓게, 나머지는 틈을 두고
    const g = ctx.clamp(W * 0.006, 3, 7);
    const wt = rows.map((r, i) => (i < k ? 1.5 : 1));
    const u = (W - (n - k) * g) / wt.reduce((a, b) => a + b, 0);
    let cx = 0;
    rows.forEach((r, i) => { if (i >= k) cx += g; r.x = cx; r.w = wt[i] * u; cx += r.w; });
    const base = H, top = fs * 0.4;
    const Y = (p) => base - (p / 100) * (base - top);
    const pad = ctx.clamp(u * 0.12, 8, 18);
    const rad = parseFloat(ctx.css('--mark-radius')) || 0;

    // 강조 계단 면
    const fx1 = rows[k - 1].x + rows[k - 1].w;
    let dd = `M${rows[0].x},${base}`;
    for (let i = 0; i < k; i++) dd += ` V${Y(rows[i].to)} H${rows[i].x + rows[i].w}`;
    dd += ` V${base} Z`;
    const face = ctx.focusFill(ctx.svg, { d: dd }, { dir: 'y' });

    // 강조 칸 바닥: 원인 이름과 건수
    const ss = ctx.fs(16), band = ls * 1.3 + ss * 1.4 + pad;
    const focusTxt = [];
    rows.slice(0, k).forEach((r) => {
      const mw = r.w - pad * 2;
      if (mw < ls * 2 || base - Y(r.to) < band + pad) return;
      focusTxt.push(ctx.text(ctx.svg, r.label, { x: r.x + pad, y: base - pad - ss * 1.4 - ls * 0.45, size: ls, cls: 'viz-in-name on-focus', maxW: mw, keep: false }));
      focusTxt.push(ctx.text(ctx.svg, ctx.fmt(r.value, { digits: dg, unit: false }), { x: r.x + pad, y: base - pad - ss * 0.55, size: ss, cls: 'viz-in-sub on-focus', maxW: mw, keep: false }));
    });

    // 몫을 넣을 칸: 계단 안에서 가장 큰 사각(바닥 이름표 띠 bandH 위)
    const boxFor = (bandH) => {
      let box = null, best = -1;
      for (let j = 0; j < k; j++) {
        const b = { x: rows[j].x, y: Y(rows[j].to), w: fx1 - rows[j].x, h: base - bandH - Y(rows[j].to) };
        const s = Math.min(b.w / 3.4, b.h);
        if (b.h > 0 && s > best) { best = s; box = b; }
      }
      return box;
    };
    const share = ctx.div(sum * 100, total);
    // 숫자 덩어리 아래 끝(글자 상자)이 바닥 이름표에 닿지 않게
    const ratio = parseFloat(ctx.css('--num-unit-ratio')) || 0.4;
    const nmin = Math.max(ctx.fs(36), Math.ceil(11.5 / (ctx.scale || 1) / ratio));
    const label = d.groupText || `상위 원인 ${k}개`, sub = `${ctx.fmt(total, { digits: dg })} 가운데 ${ctx.fmt(sum, { digits: dg })}`;
    const fitIn = (bandH, tries, min) => {
      const box = boxFor(bandH);
      if (!box) return null;
      const floorY = bandH > 0 ? base - bandH + pad * 0.4 : base;
      for (const t of tries) {
        let b = { ...box };
        for (let a = 0; a < 6; a++) {
          const r = ctx.numberIn(ctx.svg, { box: b, value: share, unit: '%', digits: dg, on: face, out: 'none', min, ...t });
          if (!r.g) break;
          const bb = r.g.getBBox(), over = bb.y + bb.height - floorY;
          if (over <= 0) return r;
          r.g.remove();
          b = { ...b, h: b.h - over - 2 };
          if (b.h <= 0) break;
        }
      }
      return null;
    };
    // 칸이 낮으면 차례로 덜어 냄: 딸린 글·이름 → 숫자를 줄임 → 바닥 원인 이름표를 빼고 그 자리까지 씀 → 더 줄임. 몫 숫자는 남김
    const bandUse = focusTxt.length ? band : 0;
    let num = fitIn(bandUse, [{ label, sub }, { label }, {}], nmin) || fitIn(bandUse, [{ label }, {}], Math.min(nmin, ctx.fs(28)));
    if (!num && focusTxt.length) {
      num = fitIn(0, [{ label }, {}], nmin) || fitIn(0, [{ label }, {}], Math.min(nmin, ctx.fs(22)));
      if (num) { focusTxt.forEach((t) => t.remove()); focusTxt.length = 0; }
    }
    if (!num) num = fitIn(0, [{}], Math.min(nmin, ctx.fs(22)));

    // 나머지 원인: 아래 쌓인 몫은 옅게, 이 원인이 더한 몫은 진하게. 이름·건수는 칸 바닥에
    const marks = [], late = [];
    rows.slice(k).forEach((r) => {
      const cg = ctx.el('g');
      if (Y(r.from) < base) ctx.el('rect', { class: 'viz-mark s5', x: r.x, y: Y(r.from), width: r.w, height: base - Y(r.from), rx: rad }, cg);
      const y1 = Y(r.to), h1 = Math.max(2, Y(r.from) - y1);
      ctx.el('rect', { class: 'viz-mark s1', x: r.x, y: y1, width: r.w, height: h1, rx: rad }, cg);
      marks.push(cg);
      const mw = r.w - pad * 1.2, room = base - Y(r.from);
      if (mw < fs * 1.5 || room < fs * 4) return;
      const nl = Math.max(1, ctx.wrap(r.label, mw, { size: fs, cls: 'viz-in-label' }, 2).length);
      const vy = base - pad * 0.8 - fs * 0.6;
      late.push(ctx.text(ctx.svg, r.label, { x: r.x + pad * 0.6, y: vy - fs * 1.35 - (nl - 1) * fs * 0.625, size: fs, cls: 'viz-in-label on-s5', maxW: mw, lines: 2, keep: false }));
      late.push(ctx.text(ctx.svg, ctx.fmt(r.value, { digits: dg, unit: false }), { x: r.x + pad * 0.6, y: vy, size: fs, cls: 'viz-in-value on-s5', maxW: mw, keep: false }));
    });

    // 누적선: 계단 윗변을 잇는 꺾은선. 강조 구간은 강조 선
    let pf = `${rows[0].x},${Y(rows[0].to)}`;
    for (let i = 0; i < k; i++) pf += ` ${rows[i].x},${Y(rows[i].to)} ${rows[i].x + rows[i].w},${Y(rows[i].to)}`;
    const lineF = ctx.el('polyline', { class: 'viz-line is-focus', points: pf });
    let lineR = null;
    if (k < n) {
      let pr = `${fx1},${Y(rows[k - 1].to)}`;
      rows.slice(k).forEach((r) => { pr += ` ${r.x},${Y(r.from)} ${r.x},${Y(r.to)} ${r.x + r.w},${Y(r.to)}`; });
      lineR = ctx.el('polyline', { class: 'viz-line', points: pr });
    }

    // 기준선과 넘는 점
    const yc = Y(cut);
    const ref = ctx.el('line', { class: 'viz-ref', x1: 0, x2: W, y1: yc, y2: yc });
    const over = rows.find((r) => r.from <= cut && r.to >= cut);
    const lx = rows[k - 1].to < cut ? pad : Math.min(W - fs * 6, fx1 + pad);
    const refT = ctx.text(ctx.svg, `누적 ${ctx.fmt(cut, { digits: 0, unit: false })}%`, { x: lx, y: yc - fs * 0.85, size: fs, cls: 'viz-ref-text', maxW: Math.max(fs * 3, fx1 - pad * 2) });
    const dot = over && over !== rows[0] ? ctx.el('circle', { class: 'viz-dot', cx: over.x, cy: yc, r: 5.5 }) : null;

    const t1 = ctx.enter(face, { kind: 'grow', axis: 'y', delay: 150, duration: 700 });
    ctx.enter([num && num.g, ...focusTxt].filter(Boolean), { kind: 'fade', delay: t1, duration: 450 });
    const t2 = ctx.enter(marks, { kind: 'grow', axis: 'y', delay: t1 - 200, stagger: Math.min(90, 700 / Math.max(1, n - k)), duration: 520 });
    ctx.enter([lineF, lineR].filter(Boolean), { kind: 'draw', delay: t1, duration: 900 });
    ctx.enter([ref, refT, dot, ...late].filter(Boolean), { kind: 'fade', delay: Math.max(t1, t2), duration: 450 });
  }
});
