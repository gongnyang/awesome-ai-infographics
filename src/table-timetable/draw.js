/* table-timetable v2 (12-15 재디자인): 시간 눈금 × 트랙 열. 세션은 시작·끝 시각에 맞춘 흰 상자.
   끝난 세션은 옅은 톤 캡슐, 선택 트랙의 진행 중 세션만 강조 면이고 그 안에 남은 분과 경과 선.
   지금 시각은 가는 선과 흰 꼬리표. 킷 v1.4 부품만 씀. 외부 코드 없음. */
VIZ.define({
  schema: { sessions: { min: 1, row: { track: 'text', start: 'text', end: 'text', title: 'text', who: 'text' } } },
  fields: { tracks: 'list', slots: 'list', now: 'text', headers: 'any' },
  draw(ctx, d) {
    const { svg, W, H } = ctx;
    const minutes = s => {
      if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(s)) return NaN;
      const [h, m] = s.split(':').map(Number);
      return h * 60 + m;
    };
    const times = d.slots.map(minutes), first = times[0], last = times[times.length - 1];
    if (times.length < 2 || !d.tracks.length || times.some((v, i) => !Number.isFinite(v) || i && v <= times[i - 1])) return ctx.empty('시간 눈금 확인');
    const hd = d.headers || {};
    const narrow = W < 560;
    const f = ctx.fs(narrow ? 15 : 17), sm = ctx.fs(14);
    const gutter = ctx.measure('00:00', { size: sm }) + sm * .9;
    const head = f * 2.1, end = H - 2;
    const col = (W - gutter) / d.tracks.length;
    const yAt = m => head + (end - head) * (m - first) / (last - first);
    const fmtM = m => String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
    const txt = (p, s, x, y, size, maxW, cls, o = {}) => ctx.text(p, s, { x, y, size, maxW, cls, anchor: o.anchor || 'start', lines: o.lines || 1, weight: o.weight });
    const now = minutes(d.now);

    // 시간 눈금: 숫자만. 칸이 좁으면 건너뜀
    const gap = (end - head) / (times.length - 1);
    const every = Math.max(1, Math.ceil(sm * 1.6 / gap));
    d.slots.forEach((s, i) => {
      if (i % every) return;
      const y = Math.min(end - sm * .6, Math.max(head + sm * .2, yAt(times[i])));
      txt(svg, s, gutter - sm * .6, y, sm, gutter, 'viz-tick', { anchor: 'end' });
    });
    d.tracks.forEach((s, i) => txt(svg, s, gutter + i * col + col / 2, head * .42, f, col - 12, s === d.focus ? 'viz-label is-focus' : 'viz-label', { anchor: 'middle', weight: s === d.focus ? 750 : 600 }));

    const groups = [];
    let focusParts = [];
    let nowTag = [];
    // 지금 시각: 가는 선 + 흰 꼬리표
    if (now >= first && now <= last) {
      const ny = yAt(now);
      const line = ctx.el('line', { class: 'viz-hair', x1: gutter - 2, x2: W, y1: ny, y2: ny });
      line.style.stroke = 'var(--ink-ramp-2)';
      const s = d.now;
      const tw = ctx.measure(s, { size: sm, weight: 700 }) + sm * .8, th = sm * 1.6;
      const tag = ctx.el('rect', { class: 'viz-box is-lift', x: Math.max(0, gutter - tw - 2), y: ny - th / 2, width: tw, height: th, rx: th / 2 });
      const tt = txt(svg, s, Math.max(0, gutter - tw - 2) + tw / 2, ny, sm, tw, 'viz-label', { anchor: 'middle', weight: 700 });
      groups.push(line); nowTag = [tag, tt];
    }
    for (const session of d.sessions) {
      const j = d.tracks.indexOf(session.track), a = minutes(session.start), b = minutes(session.end);
      if (j < 0 || !(a >= first && b <= last && b > a)) return ctx.empty('세션 일정 확인');
      const x = gutter + j * col + 4, y = yAt(a) + 3, w = col - 8, h = yAt(b) - yAt(a) - 6;
      const active = session.track === d.focus && a <= now && now < b;
      const past = b <= now;
      const pad = Math.min(14, w * .08);
      const g = ctx.el('g');
      const span = session.start + '–' + session.end;
      if (active) {
        const face = ctx.focusFill(svg, { x, y, w, h, r: 12 }, { dir: 'y' });
        const left = b - now;
        // 경과: 상자 아래 가장자리의 가는 선과 점
        const ex = x + pad + (w - pad * 2) * (now - a) / (b - a);
        const ly = y + h - pad * .8;
        const roomy = h >= f * 4.2;
        const rail = !roomy ? null : ctx.el('line', { class: 'viz-on-line', x1: x + pad, x2: x + w - pad, y1: ly, y2: ly, 'stroke-width': 1, opacity: .45 });
        const done = !roomy ? null : ctx.el('line', { class: 'viz-on-line', x1: x + pad, x2: ex, y1: ly, y2: ly, 'stroke-width': 2.5, 'stroke-linecap': 'round' });
        const dot = !roomy ? null : ctx.el('circle', { class: 'viz-on-dot', cx: ex, cy: ly, r: 3.5 });
        const titleSize = Math.min(f * 1.25, Math.max(sm, h * .2));
        const ty = y + pad + titleSize * .6;
        const tEl = txt(svg, session.title, x + pad, ty, titleSize, w - pad * 2, ctx.onClass(face, x + pad, ty), { weight: 750 });
        const sub = w > sm * 14 ? session.who + ' · ' + span : session.who;
        const sy = ty + titleSize * .6 + sm * .85;
        const sEl = txt(svg, sub, x + pad, sy, sm, w - pad * 2, 'viz-in-sub ' + ctx.onClass(face, x + pad, sy));
        const nb = roomy ? { x: x + pad * .5, y: sy + sm * .6, w: w - pad, h: ly - sm * .4 - (sy + sm * .6) } : { x: x + w * .5, y: y + 2, w: w * .5 - 2, h: h - 4 };
        const n = ctx.numberIn(svg, { box: nb, value: left, unit: '분 남음', on: face, align: 'br', out: 'none', min: sm, max: Math.min(nb.h, 64) });
        if (!n.g) {
          const fx = x + w - pad, fy = y + h - pad - sm * .4;
          focusParts.push(ctx.text(svg, left + '분 남음', { x: fx, y: fy, size: sm, anchor: 'end', weight: 700, cls: ctx.onClass(face, fx, fy) }));
        }
        focusParts.push(tEl, sEl);
        focusParts = [face, rail, done, dot, n.g, ...focusParts].filter(Boolean);
      } else {
        ctx.el('rect', { class: past ? 'viz-cap' : 'viz-box', x, y, width: w, height: h, rx: 10 }, g);
        const ts = Math.min(f, Math.max(sm, h * .24));
        const two = ctx.measure(session.title, { size: ts, weight: 650 }) > w - pad * 2;
        const lines = h > ts * 3.6 ? 2 : 1;
        const ty = y + pad + ts * .55;
        txt(g, session.title, x + pad, ty, ts, w - pad * 2, past ? 'viz-tick' : 'viz-label', { weight: 650, lines });
        const sy = ty + ts * (two && lines > 1 ? 1.75 : .6) + sm * .7;
        if (sy + sm * .5 < y + h - 2) txt(g, session.who, x + pad, sy, sm, w - pad * 2, 'viz-tick');
        if (sy + sm * 1.9 < y + h - 4) txt(g, span, x + pad, sy + sm * 1.35, sm, w - pad * 2, 'viz-tick');
        groups.push(g);
      }
    }
    nowTag.forEach(n => n && svg.appendChild(n));
    ctx.enter(focusParts, { kind: 'fade', duration: 460 });
    ctx.enter(groups.concat(nowTag).filter(Boolean), { kind: 'fade', delay: 240, stagger: 40, duration: 340, dy: 4 });
  }
});
