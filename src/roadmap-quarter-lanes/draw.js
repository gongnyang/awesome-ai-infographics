/* 주제 줄 × 분기 칸 로드맵: 이번 분기 열 하나를 넓은 강조 면으로 세우고 열 머리에 진행 항목 수, 그 열을 지나는 막대는 면 위 밝은 칩으로 이어 그림.
   지난 분기 막대는 채움, 다음 분기 막대는 점선 윤곽. 킷 v1.2 */
VIZ.define({
  schema: { rows: { min: 1, max: 16, row: { lane: 'text', label: 'text', from: 'num', to: 'num' } } },
  fields: { now: 'num?' },
  draw(ctx, d) {
    const { W, H } = ctx;
    const fsz = ctx.fs(16), ts = ctx.fs(15);
    const QMAX = 8;
    const rows = d.rows.map((r) => {
      let a = Math.round(r.from), b = Math.round(r.to);
      if (b < a) [a, b] = [b, a];
      return { lane: r.lane, label: r.label, a, b };
    }).filter((r) => r.a >= 1 && r.b <= QMAX);
    if (!rows.length) return ctx.empty('분기(1-8)를 읽을 수 있는 항목이 없음');
    const N = Math.max(4, ...rows.map((r) => r.b));
    const cnt = (q) => rows.filter((r) => r.a <= q && q <= r.b).length;
    let now = Number.isInteger(d.now) && d.now >= 1 && d.now <= N ? d.now : 0;
    if (!now) { now = 1; for (let q = 2; q <= N; q++) if (cnt(q) > cnt(now)) now = q; }
    rows.forEach((r) => { r.st = r.b < now ? 'past' : r.a > now ? 'plan' : 'now'; });

    // 주제 줄: 들어온 순서대로, 줄 안에서 기간이 겹치면 아래 칸으로
    const lanes = [];
    rows.forEach((r) => {
      let ln = lanes.find((q) => q.name === r.lane);
      if (!ln) { ln = { name: r.lane, subs: [] }; lanes.push(ln); }
      let sub = ln.subs.find((s) => s.every((o) => o.b < r.a || r.b < o.a));
      if (!sub) { sub = []; ln.subs.push(sub); }
      sub.push(r);
    });

    // 열: 이름 칸 + 분기 칸(이번 분기는 넓게)
    const lw = ctx.clamp(Math.max(...lanes.map((l) => ctx.measure(l.name, { size: fsz, cls: 'viz-label is-focus' }))) + fsz * 1.2, fsz * 4, W * 0.14);
    const cg = ctx.clamp(W * 0.008, 4, 10), kf = 1.75;
    const unit = (W - lw - cg * (N - 1)) / (N - 1 + kf);
    const colX = [], colW = [];
    let cx = lw;
    for (let q = 1; q <= N; q++) { colX[q] = cx; colW[q] = q === now ? unit * kf : unit; cx += colW[q] + cg; }
    const fx = colX[now], fw = colW[now];
    const hh = ctx.clamp(H * 0.28, ts * 3.2, 170);
    const rad = parseFloat(ctx.css('--mark-radius')) || 0;

    // 줄 높이: 칸 수에 비례
    const lg = ctx.clamp(H * 0.02, 4, 12), top0 = hh + lg;
    const nSub = lanes.reduce((t, l) => t + l.subs.length, 0);
    const room = Math.max(0, H - top0 - lg * 0.5 - lg * (lanes.length - 1));
    const back = [], bars = [], labs = [], heads = [];
    let y = top0;
    lanes.forEach((l) => { l.y = y; l.h = room * l.subs.length / Math.max(1, nSub); y += l.h + lg; });
    lanes.forEach((l) => back.push(ctx.el('rect', { class: 'viz-row', x: lw - fsz * 0.5, y: l.y, width: W - lw + fsz * 0.5, height: l.h, rx: rad })));

    // 이번 분기 열 강조 면(판 위에서 아래까지)과 열 머리 숫자
    const face = ctx.focusFill(ctx.svg, { x: fx, y: 0, w: fw, h: H, r: rad * 2 }, { dir: 'y' });
    const hbox = { x: fx, y: 0, w: fw, h: hh };
    const base = { box: hbox, value: cnt(now), unit: '개', on: face, out: 'none', digits: 0, align: 'bl', min: ctx.fs(30) };
    if (fw > hh * 1.3) base.align = 'side';
    let res = ctx.numberIn(ctx.svg, ctx.narrow ? { ...base, label: `${now}분기`, sub: '이번 분기' } : { ...base, label: `${now}분기 · 이번 분기`, sub: '진행 항목' });
    if (!res.g) res = ctx.numberIn(ctx.svg, { ...base, min: ctx.fs(20) });

    // 다른 분기 머리
    for (let q = 1; q <= N; q++) {
      if (q === now) continue;
      const g = ctx.el('g');
      const pad = ctx.clamp(colW[q] * 0.08, 4, 12), mw = colW[q] - pad;
      ctx.text(g, `${q}분기`, { x: colX[q] + pad, y: hh - ts * 2, size: ctx.fs(18), cls: 'viz-label is-focus', maxW: mw, keep: false });
      ctx.text(g, q < now ? '지난 분기' : '다음 분기', { x: colX[q] + pad, y: hh - ts * 0.75, size: ts, cls: 'viz-tick', maxW: mw, keep: false });
      heads.push(g);
    }

    // 주제 이름(두 줄까지)
    lanes.forEach((l) => labs.push(ctx.text(ctx.svg, l.name, { x: 0, y: l.y + l.h / 2, size: fsz, cls: 'viz-label is-focus', maxW: lw - fsz * 0.9, lines: l.h >= fsz * 2.5 ? 2 : 1, keep: false })));

    // 막대: 한쪽 끝만 둥근 경로
    const shape = (x, yy, w, h, r, L, R) => {
      r = Math.max(0, Math.min(r, h / 2, w / 2));
      const a = L ? r : 0, b = R ? r : 0;
      return `M${x + a} ${yy}H${x + w - b}${b ? `A${b} ${b} 0 0 1 ${x + w} ${yy + b}` : ''}V${yy + h - b}${b ? `A${b} ${b} 0 0 1 ${x + w - b} ${yy + h}` : ''}H${x + a}${a ? `A${a} ${a} 0 0 1 ${x} ${yy + h - a}` : ''}V${yy + a}${a ? `A${a} ${a} 0 0 1 ${x + a} ${yy}` : ''}Z`;
    };
    const bp = ctx.clamp(unit * 0.05, 3, 8);
    lanes.forEach((l) => {
      const sp = ctx.clamp(l.h * 0.08, 3, 8);
      const sh = (l.h - sp * (l.subs.length + 1)) / l.subs.length;
      l.subs.forEach((sub, si) => {
        const by = l.y + sp + si * (sh + sp);
        sub.forEach((r) => {
          const x0 = colX[r.a] + bp, x1 = colX[r.b] + colW[r.b] - bp;
          const g = ctx.el('g');
          const rr = rad * 1.5;
          if (r.st === 'now') {
            const ia = Math.max(x0, fx + bp), ib = Math.min(x1, fx + fw - bp);
            if (ia > x0) ctx.el('path', { class: ctx.step(1), d: shape(x0, by, fx - x0, sh, rr, true, false) }, g);
            if (ib < x1) ctx.el('path', { class: 'viz-outline is-plan', d: shape(fx + fw, by + 0.75, x1 - fx - fw, sh - 1.5, rr, false, true) }, g);
            ctx.el('path', { class: 'viz-dot-on', d: shape(ia, by, ib - ia, sh, rr, ia === x0, ib === x1) }, g);
            bars.push(g);
            labs.push(inFace(r, { x: ia, y: by, w: ib - ia, h: sh }));
          } else {
            const past = r.st === 'past';
            ctx.el('path', { class: past ? ctx.step(1) : 'viz-outline is-plan', d: shape(x0, by + (past ? 0 : 0.75), x1 - x0, sh - (past ? 0 : 1.5), rr, true, true) }, g);
            bars.push(g);
            labs.push(plain(r, { x: x0, y: by, w: x1 - x0, h: sh }, past ? 'viz-in-label on-s2' : 'viz-label'));
          }
        });
      });
    });

    /* 면 위 칩: 이름(두 줄까지) + 이어지는 분기 */
    function inFace(r, b) {
      const pad = ctx.clamp(Math.min(b.w, b.h) * 0.16, 6, 14), mw = b.w - pad * 2;
      const cls = 'viz-in-label ' + ctx.onClass(face, b.x + pad, b.y + b.h / 2) + ' on-hi';
      const lh = fsz * 1.22;
      const more = r.b > now ? `${r.b}분기까지` : r.a < now ? `${r.a}분기부터` : '';
      const maxL = Math.max(1, Math.min(2, Math.floor((b.h - pad) / lh)));
      const lines = ctx.wrap(r.label, mw, { size: fsz, cls: 'viz-in-label' }, maxL);
      const showMore = more && b.h >= pad * 1.2 + lh * (lines.length + 1) && ctx.measure(more, { size: ts, cls: 'viz-in-sub' }) <= mw;
      const total = lh * (lines.length + (showMore ? 1 : 0));
      const g = ctx.el('g');
      let ty = b.y + (b.h - total) / 2 + lh / 2;
      lines.forEach((s) => { ctx.text(g, s, { x: b.x + pad, y: ty, size: fsz, cls, keep: false, weight: 650 }); ty += lh; });
      if (showMore) ctx.text(g, more, { x: b.x + pad, y: ty, size: ts, cls: 'viz-in-sub ' + ctx.onClass(face, b.x + pad, ty) + ' on-hi', keep: false });
      return g;
    }
    /* 다른 막대: 이름만, 막대 안에 두 줄까지 */
    function plain(r, b, cls) {
      const pad = ctx.clamp(Math.min(b.w, b.h) * 0.16, 5, 12), mw = b.w - pad * 2;
      if (mw < fsz || b.h < fsz * 1.1) return null;
      const lh = fsz * 1.22, maxL = Math.max(1, Math.min(2, Math.floor((b.h - pad) / lh)));
      return ctx.text(ctx.svg, r.label, { x: b.x + pad, y: b.y + b.h / 2, size: fsz, cls, maxW: mw, lines: maxL, keep: false });
    }

    const more = ctx.moreText();
    if (more) labs.push(ctx.text(ctx.svg, more, { x: 0, y: hh - ts * 0.75, size: ts, cls: 'viz-tick', maxW: lw - fsz * 0.5, keep: false }));

    const t1 = ctx.enter(face, { kind: 'grow', axis: 'y', delay: 120, duration: 650 });
    const t2 = ctx.enter(res && res.g, { kind: 'fade', dy: 8, delay: t1 - 150, duration: 420 });
    ctx.enter(back, { kind: 'fade', delay: 0, duration: 400 });
    const t3 = ctx.enter(bars, { kind: 'grow', delay: 300, stagger: Math.min(60, 600 / Math.max(1, bars.length)), duration: 520 });
    ctx.enter([...heads, ...labs.filter(Boolean)], { kind: 'fade', delay: Math.max(t2, t3) - 250, duration: 400 });
  }
});
