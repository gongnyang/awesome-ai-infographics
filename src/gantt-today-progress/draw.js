/* 오늘 선 대비 진척 간트: 과제마다 계획 기간을 윤곽 막대로, 실제 진척을 그 안 채움으로. 오늘 선 왼쪽에서 계획보다 가장 덜 채워진
   막대(결론)를 굵게 키워 채움을 강조 면으로, 오늘 선까지 모자란 틈을 옅은 강조 면으로 칠하고 채움 끝에 진척률을 넣음.
   다른 늦은 과제는 모자란 틈만 옅게. 킷 v1.2 */
VIZ.define({
  schema: { rows: { min: 1, max: 12, row: { label: 'text', start: 'text', end: 'text', progress: 'num' } } },
  fields: { year: 'num?', today: 'text?', sub: 'text?' },
  draw(ctx, d) {
    const { W, H } = ctx;
    if (W < 80 || H < 60) return ctx.empty('그릴 자리가 너무 좁음');
    const fs = ctx.fs(16), ts = ctx.fs(15);
    const Y = Number.isInteger(d.year) && d.year >= 1900 && d.year <= 2200 ? d.year : 2026;
    const DAY = 864e5;
    const parse = (s) => {
      const m = /^(?:(\d{4})-)?(\d{1,2})-(\d{1,2})$/.exec(String(s || '').trim());
      if (!m) return null;
      const t = Date.UTC(m[1] ? +m[1] : Y, +m[2] - 1, +m[3]);
      return Number.isFinite(t) && +m[2] >= 1 && +m[2] <= 12 ? t : null;
    };
    const md = (t) => { const x = new Date(t); return `${x.getUTCMonth() + 1}.${String(x.getUTCDate()).padStart(2, '0')}`; };
    const rows = d.rows.map((r) => {
      let a = parse(r.start), b = parse(r.end);
      if (a !== null && b !== null && b < a) [a, b] = [b, a];
      return { label: r.label, a, b, p: ctx.clamp(Number(r.progress) || 0, 0, 100) };
    }).filter((r) => r.a !== null && r.b !== null);
    if (!rows.length) return ctx.empty('날짜를 읽을 수 있는 행이 없음');
    const today = parse(d.today);
    // 오늘 기준 계획 진척(%)과 모자란 정도
    rows.forEach((r) => {
      r.plan = today === null ? null : ctx.clamp(ctx.div(today - r.a, r.b + DAY - r.a) * 100, 0, 100);
      r.lag = r.plan === null ? 0 : r.plan - r.p;
      r.late = r.lag >= 5;
    });
    let fi = ctx.focus(rows, undefined, { fallback: 'none' });
    if (fi < 0) {
      let best = 0;
      rows.forEach((r, i) => { if (r.lag > best) { best = r.lag; fi = i; } });
    }
    if (fi < 0) fi = 0;
    const n = rows.length;

    // 가로: 이름 열 + 달 축. 세로: 결론 줄은 판 높이 약 45%
    const lo0 = Math.min(...rows.map((r) => r.a), today === null ? Infinity : today);
    const hi0 = Math.max(...rows.map((r) => r.b), today === null ? -Infinity : today);
    const s0 = new Date(lo0), e0 = new Date(hi0);
    const lo = Date.UTC(s0.getUTCFullYear(), s0.getUTCMonth(), 1), hi = Date.UTC(e0.getUTCFullYear(), e0.getUTCMonth() + 1, 1);
    const nameW = Math.max(...rows.map((r) => ctx.measure(r.label, { size: fs, cls: 'viz-label is-focus' })));
    const gw = ctx.clamp(nameW + fs * 1.2, fs * 4, W * 0.24);
    const x = ctx.linear([lo, hi], [gw, W]);
    const head = fs * 2.2, foot = ts * 2.1;
    const gap = ctx.clamp(H * 0.018, 4, 14);
    const room = Math.max(0, H - head - foot - gap * (n - 1));
    // 나머지 줄은 값 글자가 막대 안에 들 만큼(약 1.6배 글자 높이)은 남김
    const minSlot = ctx.fs(fs * 1.05) * 1.6 / 0.8;
    const share = n > 1 ? ctx.clamp(1 - (n - 1) * minSlot / Math.max(1, room), 0.3, 0.48) : 1;
    const wf = n > 1 ? Math.max(1, share * (n - 1) / (1 - share)) : 1;
    const unitH = room / ((n - 1) + wf);
    const rad = parseFloat(ctx.css('--mark-radius')) || 0;

    // 달 이름
    const ticks = [];
    const months = [];
    for (let t = lo; t < hi;) { const dt = new Date(t); const nx = Date.UTC(dt.getUTCFullYear(), dt.getUTCMonth() + 1, 1); months.push([t, nx, dt.getUTCMonth() + 1]); t = nx; }
    const mw = (x(hi) - x(lo)) / Math.max(1, months.length);
    const every = Math.max(1, Math.ceil(ctx.measure('12월', { size: ts, cls: 'viz-tick' }) * 1.6 / Math.max(1, mw)));
    months.forEach(([a, b, m], k) => { if (!(k % every)) ticks.push(ctx.text(ctx.svg, `${m}월`, { x: (x(a) + x(b)) / 2, y: H - ts * 0.7, size: ts, cls: 'viz-tick', anchor: 'middle' })); });

    const tx = today !== null && today >= lo && today <= hi ? x(today) : null;
    const bars = [], labs = [], softs = [];
    let face = null, num = null, y = head;
    rows.forEach((r, i) => {
      const focus = i === fi;
      const slot = focus ? unitH * wf : unitH;
      const bh = focus ? slot : Math.min(slot * 0.8, fs * 3.2);
      const by = y + (slot - bh) / 2;
      const bx = x(r.a), bw = Math.max(3, x(r.b + DAY) - bx), fw = bw * r.p / 100;
      const px = r.plan === null ? bx : bx + bw * r.plan / 100;
      // 이름 열
      labs.push(ctx.text(ctx.svg, r.label, { x: 0, y: y + slot / 2, size: fs, cls: 'viz-label' + (focus ? ' is-focus' : ''), maxW: gw - fs * 0.8 }));
      const g = ctx.el('g');
      ctx.el('title', null, g).textContent = `${r.label} ${md(r.a)}–${md(r.b)} · 진척 ${Math.round(r.p)}%` + (r.plan === null ? '' : ` · 계획 ${Math.round(r.plan)}%`);
      // 계획 기간 윤곽
      ctx.el('rect', { class: 'viz-outline is-plan', x: bx + 0.75, y: by + 0.75, width: Math.max(0, bw - 1.5), height: Math.max(0, bh - 1.5), rx: Math.min(rad, bh / 2) }, g);
      bars.push(g);
      if (focus) {
        let soft = null;
        if (r.late && px - (bx + fw) > 1) { soft = ctx.focusFill(ctx.svg, { x: bx + fw, y: by, w: px - bx - fw, h: bh, r: 0 }, { dir: 'x', soft: true }); softs.push(soft); }
        if (fw > 1) face = ctx.focusFill(ctx.svg, { x: bx, y: by, w: fw, h: bh, r: Math.min(rad * 2, bh / 2) }, { dir: 'x' });
        const lagTxt = r.late ? `${ctx.fmt(r.lag, { digits: 0, unit: false })}%p 늦음` : '';
        const sub = d.sub || (r.plan === null ? `${md(r.a)}–${md(r.b)}` : `오늘 계획 ${ctx.fmt(r.plan, { digits: 0, unit: false })}%`);
        const base = { value: r.p, digits: 0, unit: '%', out: 'none', align: 'br' };
        const tries = [];
        if (face) {
          const fb = { x: bx, y: by, w: fw, h: bh };
          tries.push({ ...base, box: fb, on: face, label: lagTxt || undefined, sub }, { ...base, box: fb, on: face, label: lagTxt || undefined }, { ...base, box: fb, on: face, min: ctx.fs(28) });
        }
        // 채움이 좁으면 모자란 틈(옅은 면) 안 왼쪽에
        if (soft) {
          const sb = { x: bx + fw, y: by, w: px - bx - fw, h: bh };
          tries.push({ ...base, box: sb, on: soft, align: 'bl', label: lagTxt || undefined, sub }, { ...base, box: sb, on: soft, align: 'bl', min: ctx.fs(24) });
        }
        for (const o of tries) { num = ctx.numberIn(ctx.svg, o); if (num.g) break; }
        if (num && !num.g) num = null;
        if (!num) labs.push(ctx.text(ctx.svg, `${Math.round(r.p)}%`, { x: bx + fw + fs * 0.4, y: by + bh / 2, size: ctx.fs(fs * 1.2), cls: 'viz-value is-focus' }));
      } else {
        if (r.late && px - (bx + fw) > 1) ctx.el('rect', { class: 'viz-soft', x: bx + fw, y: by, width: px - bx - fw, height: bh }, g);
        const st = r.p >= 100 ? 1 : 2;
        if (fw > 0.5) ctx.el('rect', { class: ctx.step(st), x: bx, y: by, width: fw, height: bh, rx: Math.min(rad, bh / 2) }, g);
        // 진척률: 채움 끝 안쪽, 안 들어가면 채움 바로 뒤(윤곽 안)
        const txt = r.p >= 100 ? '완료' : r.p <= 0 && today !== null && today < r.a ? '시작 전' : `${Math.round(r.p)}%`;
        const vs = ctx.fs(fs * 1.05), vw = ctx.measure(txt, { size: vs, cls: 'viz-in-value' }), pad = ctx.clamp(bh * 0.25, 6, 12);
        if (fw >= vw + pad * 2 && bh >= vs * 1.2) labs.push(ctx.text(ctx.svg, txt, { x: bx + fw - pad, y: by + bh / 2, size: vs, cls: 'viz-in-value on-s' + (st + 1), anchor: 'end', keep: false }));
        else if (bh >= vs * 1.1) labs.push(ctx.text(ctx.svg, txt, { x: bx + fw + pad * (fw > 0.5 ? 0.7 : 1.3), y: by + bh / 2, size: vs, cls: 'viz-value' + (r.late ? ' is-focus' : '') }));
      }
      y += slot + gap;
    });

    // 오늘 선: 막대 위, 글자는 피해서
    let lineG = null;
    if (tx !== null) {
      lineG = ctx.el('g');
      labs.push(ctx.text(ctx.svg, `오늘 ${md(today)}`, { x: tx, y: head * 0.38, size: fs, cls: 'viz-label is-focus', anchor: 'middle' }));
      const y1 = head * 0.38 + fs * 0.8, y2 = H - foot + ts * 0.3;
      const boxes = [...labs, num && num.g].filter(Boolean).map((t) => t.getBBox()).filter((q) => q.width > 0 && q.x - 4 < tx && tx < q.x + q.width + 4)
        .map((q) => [q.y - 3, q.y + q.height + 3]).sort((a, b) => a[0] - b[0]);
      let ya = y1;
      boxes.forEach(([a, b]) => { if (a > ya) ctx.el('line', { class: 'viz-ref', x1: tx, x2: tx, y1: ya, y2: a }, lineG); ya = Math.max(ya, b); });
      if (y2 > ya) ctx.el('line', { class: 'viz-ref', x1: tx, x2: tx, y1: ya, y2 }, lineG);
    }
    if (face) ctx.svg.appendChild(face);
    if (num && num.g) ctx.svg.appendChild(num.g);
    const more = ctx.moreText('rows');
    if (more) labs.push(ctx.text(ctx.svg, more, { x: 0, y: H - ts * 0.7, size: ts, cls: 'viz-tick' }));

    const t1 = ctx.enter(bars, { kind: 'fade', delay: 100, stagger: Math.min(70, 600 / Math.max(1, bars.length)), duration: 420 });
    const t2 = ctx.enter(face, { kind: 'grow', delay: 250, duration: 650 });
    ctx.enter(softs, { kind: 'fade', delay: t2 - 200, duration: 400 });
    ctx.enter(num && num.g, { kind: 'fade', delay: t2, duration: 420 });
    ctx.enter([lineG, ...labs, ...ticks], { kind: 'fade', delay: Math.max(t1, t2) - 200, duration: 420 });
  }
});
