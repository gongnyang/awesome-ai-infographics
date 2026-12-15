/* table-gantt-grid v2 (12-15 재디자인): 왼쪽 작업·담당 열 + 주차 칸 위 가는 캡슐.
   완료는 옅은 톤 캡슐, 예정은 점선 윤곽, 진행 중 강조 작업만 강조 면이고 진척 숫자가 그 막대 안에 들어감.
   이번 주 머리 칸은 흰 상자, 오늘 위치는 가는 선. 킷 v1.4 부품만 씀. 외부 코드 없음. */
VIZ.define({
  schema: { tasks: { min: 1, row: { name: 'text', owner: 'text', start: 'num+', end: 'num+', pct: 'num' } } },
  fields: { today: 'num', weeks: 'num+', headers: 'list', digits: 'num?' },
  draw(ctx, d) {
    const { svg, W, H } = ctx;
    const weeks = d.weeks;
    if (!Number.isInteger(weeks) || weeks < 1 || d.tasks.some(t => !Number.isInteger(t.start) || t.start < 1 || !Number.isInteger(t.end) || t.end < t.start || t.end > weeks || t.pct < 0 || t.pct > 100)) return ctx.empty('일정 범위 확인');
    const narrow = W < 560;
    const f = ctx.fs(narrow ? 15 : 17), small = ctx.fs(14);
    const hd = d.headers || [];
    const head = small * 2.6;
    const capacity = Math.max(1, Math.floor((H - head) / (small * 1.75)));
    const count = d.tasks.length > capacity ? Math.max(1, capacity - 1) : d.tasks.length;
    const extra = d.tasks.length - count;
    const rowH = (H - head - (extra ? small * 1.6 : 0)) / count;
    const showOwner = rowH >= f * 2.5;
    const leftW = W * (narrow ? .27 : .24);
    const tail = ctx.measure('100%', { size: small }) + small * .9;
    const x0 = leftW, unit = (W - x0 - tail) / weeks;
    const digits = Math.max(0, Math.min(3, Math.floor(d.digits || 0)));
    const nowWeek = Math.min(weeks, Math.max(1, Math.floor(d.today)));

    // 머리: 작업 열 이름, 주차 눈금. 이번 주는 흰 상자 안에 넣고 오늘 선을 내림
    ctx.text(svg, (hd[0] || '작업') + (showOwner && hd[1] ? ' · ' + hd[1] : ''), { x: 2, y: head * .45, size: small, cls: 'viz-tick', maxW: leftW - 8 });
    const step = Math.max(1, Math.ceil(small * 2.2 / unit));
    for (let i = 1; i <= weeks; i++) {
      const cx = x0 + unit * (i - .5);
      if (i === nowWeek) {
        const s = i + (hd[4] || '주차');
        const bw = Math.min(unit * 1.6, ctx.measure(s, { size: small, weight: 650 }) + small * 1.2), bh = small * 1.75;
        ctx.el('rect', { class: 'viz-box is-lift', x: cx - bw / 2, y: head * .45 - bh / 2, width: bw, height: bh, rx: bh / 2 });
        ctx.text(svg, s, { x: cx, y: head * .45, size: small, cls: 'viz-label', anchor: 'middle', weight: 650, maxW: bw - 4 });
      } else if ((i - 1) % step === 0) {
        ctx.text(svg, String(i), { x: cx, y: head * .45, size: small, cls: 'viz-tick', anchor: 'middle' });
      }
    }
    const todayX = x0 + (d.today - 1) * unit;
    const bodyEnd = head + count * rowH;
    if (todayX >= x0 && todayX <= W) ctx.el('line', { class: 'viz-hair', x1: todayX, x2: todayX, y1: head * .45 + small, y2: bodyEnd - rowH * .12 });

    const groups = [];
    let focusParts = [];
    d.tasks.slice(0, count).forEach((t, i) => {
      const y = head + (i + .5) * rowH;
      const g = ctx.el('g');
      groups.push(g);
      const isFocus = t.name === d.focus;
      // 왼쪽 열: 작업 이름 + 담당·기간
      const ny = showOwner ? y - f * .45 : y;
      ctx.text(g, t.name, { x: 2, y: ny, size: f, cls: isFocus ? 'viz-label is-focus' : 'viz-label', weight: isFocus ? 750 : 600, maxW: leftW - 10 });
      if (showOwner) ctx.text(g, t.owner + ' · ' + (t.end - t.start + 1) + '주', { x: 2, y: y + f * .62, size: small, cls: 'viz-tick', maxW: leftW - 10 });
      const x = x0 + (t.start - 1) * unit + 2, w = unit * (t.end - t.start + 1) - 4;
      if (isFocus) {
        const h = Math.min(rowH * .86, f * 3.1);
        const box = { x, y: y - h / 2, w, h };
        const face = ctx.focusFill(svg, { ...box, r: Math.min(h / 2, 14) }, { dir: 'x' });
        // 진척 위치: 막대 아래 가장자리의 가는 선과 점(막대가 낮으면 생략)
        const roomy = h >= f * 2.3;
        const px = x + w * t.pct / 100;
        const track = roomy ? ctx.el('line', { class: 'viz-on-line', x1: x + h * .3, x2: px, y1: y + h / 2 - 5, y2: y + h / 2 - 5, 'stroke-width': 2, 'stroke-linecap': 'round' }) : null;
        const dot = roomy ? ctx.el('circle', { class: 'viz-on-dot', cx: px, cy: y + h / 2 - 5, r: 3 }) : null;
        const nb = roomy ? { x: x + 4, y: box.y + 2, w: w - 8, h: h - 10 } : { x: x + 2, y: box.y, w: w - 4, h };
        const number = ctx.numberIn(svg, { box: nb, value: t.pct.toFixed(digits), unit: '%', label: hd[3] || '진척', on: face, align: roomy ? 'split' : 'br', out: 'none', min: small, max: h * .72 });
        let fallback = null;
        if (!number.g) {
          const fx = x + w - small * .8;
          fallback = ctx.text(svg, t.pct.toFixed(digits) + '%', { x: fx, y, size: Math.max(small, Math.min(h * .62, f * 1.2)), anchor: 'end', weight: 700, cls: ctx.onClass(face, fx, y) });
        }
        focusParts = [face, track, dot, number.g, fallback].filter(Boolean);
      } else {
        const h = Math.max(8, Math.min(rowH * .3, f * .78));
        const done = t.pct >= 100, planned = t.pct <= 0;
        ctx.el('rect', { class: planned ? 'viz-outline is-plan' : 'viz-cap', x, y: y - h / 2, width: w, height: h, rx: h / 2 }, g);
        if (!planned) {
          const fill = ctx.el('rect', { x, y: y - h / 2, width: Math.max(h, w * t.pct / 100), height: h, rx: h / 2 }, g);
          fill.style.fill = done ? 'var(--ink-ramp-4)' : 'var(--ink-ramp-3)';
        }
        const tag = done ? '완료' : planned ? '예정' : t.pct.toFixed(digits) + '%';
        ctx.text(g, tag, { x: x + w + small * .5, y, size: small, cls: done || planned ? 'viz-tick' : 'viz-label', weight: done || planned ? 400 : 650 });
      }
    });
    if (extra) ctx.text(svg, '외 ' + extra + '개', { x: 2, y: H - small * .7, size: small, cls: 'viz-tick', maxW: W });
    ctx.enter(focusParts, { kind: 'fade', duration: 480 });
    ctx.enter(groups, { kind: 'fade', delay: 260, stagger: 60, duration: 360, dy: 4 });
  }
});
