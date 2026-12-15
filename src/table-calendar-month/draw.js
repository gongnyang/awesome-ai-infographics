/* table-calendar-month v2 (12-15 재디자인): 일요일부터 7열 달력. 칸 테 없이 날짜 숫자와 일정 캡슐만.
   지난 일정은 옅은 톤 캡슐, 남은 일정은 흰 상자 캡슐, 오늘은 흰 꼬리표, 마감일 칸 하나만 강조 면이고
   날짜 숫자와 일정 이름, 오늘부터 남은 날이 그 면 안에 들어감. 킷 v1.4 부품만 씀. 외부 코드 없음. */
VIZ.define({
  schema: { events: { min: 0, row: { date: 'text', title: 'text', kind: 'text' } } },
  fields: { month: 'text', today: 'text?', headers: 'list' },
  draw(ctx, d) {
    const { W, H, svg } = ctx;
    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(d.month) || d.headers.length !== 7) return ctx.empty('달력 기준 확인');
    const [yr, mo] = d.month.split('-').map(Number);
    const first = new Date(Date.UTC(yr, mo - 1, 1)).getUTCDay();
    const total = new Date(Date.UTC(yr, mo, 0)).getUTCDate();
    const weeks = Math.ceil((first + total) / 7);
    const narrow = W < 560;
    const small = ctx.fs(14), f = ctx.fs(narrow ? 15 : 17);
    const head = small * 2.1, row = (H - head) / weeks;
    const key = day => d.month + '-' + String(day).padStart(2, '0');
    const dayOf = s => (typeof s === 'string' && s.slice(0, 7) === d.month) ? Number(s.slice(8, 10)) : null;
    const todayN = dayOf(d.today), focusN = dayOf(d.focus);
    // 마감일이 든 요일 열만 1.7배로 펼쳐 숫자와 이름 자리를 만듦
    const fj = focusN ? (first + focusN - 1) % 7 : -1;
    const wt = [0, 1, 2, 3, 4, 5, 6].map(j => j === fj ? 1.7 : 1), sumW = wt.reduce((a, b) => a + b, 0);
    const colW = wt.map(v => W * v / sumW), colX = colW.map((_, j) => colW.slice(0, j).reduce((a, b) => a + b, 0));
    const pad = Math.min(8, colW[fj === 0 ? 1 : 0] * .06);
    const weekend = j => j === 0 || j === 6;

    d.headers.forEach((s, j) => ctx.text(svg, s, { x: colX[j] + pad + 2, y: head * .45, size: small, cls: 'viz-tick', maxW: colW[j] - 2 * pad, weight: weekend(j) ? 400 : 600 }));

    const groups = [];
    let focusParts = [];
    for (let day = 1; day <= total; day++) {
      const i = first + day - 1, j = i % 7, k = Math.floor(i / 7);
      const x = colX[j], y = head + k * row, col = colW[j];
      const entries = d.events.filter(e => e.date === key(day));
      const g = ctx.el('g');
      if (day === focusN) {
        const box = { x: x + 3, y: y + 3, w: col - 6, h: row - 6 };
        const face = ctx.focusFill(svg, { ...box, r: 12 }, { dir: 'y' });
        const left = todayN != null && todayN <= focusN ? (focusN - todayN) + '일 남음' : undefined;
        const n = ctx.numberIn(svg, { box, value: day, unit: '일', sub: [entries[0] && entries[0].title, left].filter(Boolean).join(' · ') || undefined, on: face, align: 'bl', out: 'none', min: small, max: Math.min(row * .62, 64) });
        focusParts = [face, n.g].filter(Boolean);
        continue;
      }
      const numY = y + pad + small * .75;
      const isToday = day === todayN;
      if (isToday) {
        const s = day + ' 오늘';
        const tw = ctx.measure(s, { size: small, weight: 700 }) + small * 1.1, th = small * 1.75;
        ctx.el('rect', { class: 'viz-box is-lift', x: x + pad - 2, y: numY - th / 2, width: Math.min(tw, col - pad), height: th, rx: th / 2 }, g);
        ctx.text(g, s, { x: x + pad - 2 + Math.min(tw, col - pad) / 2, y: numY, size: small, cls: 'viz-label', anchor: 'middle', weight: 700, maxW: col - pad * 2 });
      } else {
        ctx.text(g, String(day), { x: x + pad + 2, y: numY, size: f, cls: entries.length ? 'viz-label' : 'viz-tick', weight: entries.length ? 700 : 400 });
      }
      if (entries.length) {
        const past = todayN != null && day < todayN;
        const tw = ctx.measure(entries[0].title, { size: small, weight: 650 });
        const two = tw > col - pad * 2 - small * 1.2 && row > small * 4.6;
        const ch = Math.min(small * (two ? 3.1 : 1.9), (row - small * 2.2) * .92);
        const cy = Math.max(numY + small * 1.3 + ch / 2, y + row - pad - ch / 2 - 2);
        const cw = col - pad * 2;
        const content = entries.length === 1 ? entries[0].title : entries[0].title + ' 외 ' + (entries.length - 1);
        const chip = ch >= small * 1.45;
        if (chip) ctx.el('rect', { class: past ? 'viz-cap' : 'viz-box', x: x + pad, y: cy - ch / 2, width: cw, height: ch, rx: Math.min(ch / 2, small * .95) }, g);
        ctx.text(g, content, { x: x + pad + (chip ? small * .6 : 2), y: cy, size: small, cls: past ? 'viz-tick' : 'viz-label', weight: past ? 500 : 650, maxW: cw - (chip ? small * 1.1 : 0), lines: two ? 2 : 1 });
      }
      groups.push(g);
    }
    ctx.enter(focusParts, { kind: 'fade', duration: 440 });
    ctx.enter(groups, { kind: 'fade', delay: 220, stagger: 18, duration: 320, dy: 3 });
  }
});
