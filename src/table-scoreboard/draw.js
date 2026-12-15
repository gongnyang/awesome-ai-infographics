/* 회차별 점수는 같은 척도의 가는 막대와 오른쪽 정렬 숫자로 비교한다. */
VIZ.define({
  fields: { teams: 'list', rounds: 'list', scores: 'list', headers: 'any?', digits: 'num?' },
  draw(ctx, d) {
    if (!d.teams.length || !d.rounds.length) return ctx.empty('대회 기록이 없음');
    const R = d.rounds.length;
    const entries = d.teams.map((team, i) => {
      const sc = d.scores[i];
      if (!Array.isArray(sc) || d.rounds.some((_, j) => typeof sc[j] !== 'number' || !isFinite(sc[j]) || sc[j] < 0)) return null;
      const total = sc.slice(0, R).reduce((a, b) => a + b, 0);
      return { team: String(team), scores: sc.slice(0, R), total, prior: sc.slice(0, R - 1).reduce((a, b) => a + b, 0) };
    });
    if (entries.includes(null)) return ctx.empty('회차별 점수 누락');
    entries.forEach((e) => { e.rank = entries.filter((x) => x.total > e.total).length + 1; e.prank = entries.filter((x) => x.prior > e.prior).length + 1; });
    entries.sort((a, b) => b.total - a.total);
    const rows = entries.slice(0, 8), moreN = entries.length - rows.length;
    const h = d.headers || {};
    const { W, H } = ctx;
    const lof = ctx.fs(14);
    const prec = Math.min(4, Math.max(0, Math.trunc(d.digits || 0)));
    const nf = new Intl.NumberFormat('ko-KR', { minimumFractionDigits: prec, maximumFractionDigits: prec });
    const fmt = (v) => nf.format(v);
    const unit = h.unit === undefined ? '점' : String(h.unit);
    const headH = ctx.clamp(H * 0.11, lof * 1.5, 54);
    const footerH = moreN ? lof * 1.6 : 0;
    const rowH = (H - headH - footerH) / rows.length;
    const f = Math.max(lof, Math.min(26, W / 36, rowH * 0.46));
    const hs = Math.max(lof, f * 0.75);
    const pad = Math.max(6, f * 0.43);
    const widthOf = (s, size, cls, weight) => ctx.measure(String(s), { size, cls, weight });
    const rankW = Math.max(f * 2.25, widthOf(h.rank || '순위', hs, 'viz-tick') + pad);
    const teamW = Math.min(W * 0.20, Math.max(f * 3, ...rows.map(r => widthOf(r.team, f, 'viz-label', 700))) + pad * 2);
    const scoreSize = Math.min(f * 1.65, rowH * 0.58);
    const totalW = Math.min(W * 0.24, Math.max(widthOf(fmt(rows[0].total), scoreSize, 'viz-num') +
      widthOf(unit, Math.max(lof, scoreSize * 0.5), 'viz-num-unit') + pad * 3, f * 3.8));
    const changeW = Math.min(W * 0.16, Math.max(widthOf(h.change || '변동', hs, 'viz-tick'), f * 2.6) + pad * 2);
    const roundX = rankW + teamW;
    const changeEnd = W - pad;
    const totalEnd = W - changeW - pad;
    const totalX = totalEnd - totalW;
    const roundW = (totalX - roundX - pad) / R;
    const roundEnd = j => roundX + (j + 1) * roundW - pad;
    const maxScore = rows.reduce((m, r) => r.scores.reduce((v, s) => Math.max(v, s), m), 0);
    const valueW = Math.max(...rows.map(r => r.scores.reduce((w, v) => Math.max(w, widthOf(fmt(v), f, 'viz-value', 700)), 0)));
    const barW = roundW - valueW - 3 * pad;

    const header = ctx.el('g');
    const label = (group, s, x, y, size, cls, opts = {}) =>
      ctx.text(group, s, { x, y, size, cls, keep: false, ...opts });
    function heading(s, x, maxW, anchor = 'end') {
      label(header, s, x, headH * 0.5, hs, 'viz-tick', { anchor, maxW, weight: 650 });
    }
    heading(h.rank || '순위', rankW / 2, rankW - pad, 'middle');
    heading(h.team || '팀', rankW + pad, teamW - pad, 'start');
    d.rounds.forEach((s, j) => heading(String(s), roundEnd(j), roundW - pad));
    heading(h.total || '합계', totalEnd - pad, totalW - pad);
    heading(h.change || '변동', changeEnd, changeW - pad);

    const groups = [];
    rows.forEach((r, i) => {
      const first = i === 0;
      const y = headH + rowH * (i + 0.5);
      const group = ctx.el('g');
      groups.push(group);
      if (first) {
        const inset = Math.min(5, rowH * 0.07);
        ctx.el('rect', { class: 'viz-box', x: 1, y: y - rowH / 2 + inset,
          width: W - 2, height: rowH - 2 * inset, rx: 8 }, group);
      }
      label(group, String(r.rank), rankW / 2, y, f, first ? 'viz-value' : 'viz-tick',
        { anchor: 'middle', weight: first ? 750 : 500 });
      label(group, r.team, rankW + pad, y, f, 'viz-label',
        { weight: first ? 750 : 550, maxW: teamW - pad, lines: rowH > f * 2.5 ? 2 : 1 });
      r.scores.forEach((v, j) => {
        if (barW >= f && maxScore > 0) {
          const x = roundX + j * roundW + pad;
          const thickness = Math.min(4, f * 0.16);
          ctx.el('line', { class: 'viz-hair', x1: x, x2: x + barW, y1: y, y2: y }, group);
          if (v > 0) ctx.el('rect', { class: 'sb-score-bar', x, y: y - thickness / 2,
            width: barW * v / maxScore, height: thickness, rx: thickness / 2 }, group);
        }
        label(group, fmt(v), roundEnd(j), y, f, 'viz-value',
          { anchor: 'end', maxW: roundW - pad, weight: first ? 650 : 500 });
      });

      if (first) {
        const height = Math.min(rowH * 0.80, scoreSize * 1.35);
        const box = { x: totalX, y: y - height / 2, w: totalW, h: height, r: Math.min(9, height / 4) };
        const face = ctx.focusFill(group, box, { dir: 'x' });
        const number = ctx.numberIn(group, { box, value: fmt(r.total), unit, on: face,
          align: 'center', out: 'none', min: Math.min(lof, height * 0.48), max: scoreSize });
        if (!number.g) label(group, fmt(r.total) + unit, totalX + totalW / 2, y,
          Math.min(scoreSize, height * 0.76), ctx.onClass(face, totalX + totalW / 2, y),
          { anchor: 'middle', maxW: totalW - pad, weight: 750 });
      } else {
        label(group, fmt(r.total) + unit, totalEnd - pad, y, f, 'viz-value',
          { anchor: 'end', maxW: totalW - pad, weight: 650 });
      }
      const diff = r.prank - r.rank;
      const change = R === 1 ? '첫 회차' : diff > 0 ? '▲ ' + diff : diff < 0 ? '▼ ' + -diff : '유지';
      label(group, change, changeEnd, y, hs, 'viz-label', { anchor: 'end', maxW: changeW - pad });
    });
    if (moreN) label(ctx.svg, '외 ' + moreN + '팀', rankW + pad, H - footerH / 2, hs, 'viz-tick');
    ctx.enter(header, { kind: 'fade', duration: 300 });
    ctx.enter(groups, { kind: 'fade', delay: 80, stagger: 45, duration: 390 });
  }
});
