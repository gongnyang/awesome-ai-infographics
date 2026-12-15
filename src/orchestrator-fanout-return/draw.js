/* 지휘 에이전트 위임·회수(정밀 표식): 아래 가는 테 캡슐 등줄기가 지휘 에이전트의 시간축. 위로 가는 가는 남색 선이 하위에 일을 맡기고(위임),
   하위 막대(흰 면 + 가는 테) 끝에서 내려오는 굵은 남색 선이 결과를 돌려줌(회수). 다른 하위가 다 돌아온 뒤 하나만 기다린 구간만
   등줄기 위 낮은 강조 알약(높이는 하위 막대의 1.5배 안)으로 부풀려 그 안에 기다린 시간을 넣고, 강조 하위 막대에는 같은 구간을 옅은 강조로 겹쳐 둘을 잇는 회수선만 그라디언트.
   막대 길이 = 병렬로 일한 시간. 킷 v1.4 */
VIZ.define({
  schema: { rows: { min: 1, max: 6, row: { label: 'text', start: 'num', end: 'num', ok: 'bool?' } } },
  fields: { lead: 'text?', after: 'text?', finish: 'num?' },
  draw(ctx, d) {
    const { W, H } = ctx;
    const fs = ctx.fs(16);
    const big = (v) => Math.abs(v) < 1e7;
    const rows = d.rows
      .filter((r) => big(r.start) && big(r.end))
      .map((r) => ({ label: r.label, s: Math.min(r.start, r.end), e: Math.max(r.start, r.end), ok: r.ok !== false }));
    if (!rows.length) return ctx.empty('하위 에이전트 시간 값이 없음');
    const unit = d.unit || '';

    // 강조: 지정한 하위, 없으면 가장 늦게 돌아온 하위
    const fi = ctx.focus(rows, d.focus, { by: 'e', name: 'label', fallback: 'max' });
    const F = rows[fi >= 0 ? fi : 0];
    const others = rows.filter((r) => r !== F);
    // 기다린 구간: 강조 하위보다 먼저 돌아온 하위 가운데 가장 늦은 회수 → 강조 하위 회수
    const before = others.filter((r) => r.e <= F.e).map((r) => r.e);
    const tPrev = before.length ? Math.max(F.s, ...before) : F.s;
    const waited = F.e - tPrev;

    // 시간 범위
    const t0 = Math.min(0, ...rows.map((r) => r.s));
    let t1 = Math.max(...rows.map((r) => r.e));
    if (Number.isFinite(d.finish) && big(d.finish) && d.finish > t1) t1 = d.finish;
    if (!(t1 > t0)) return ctx.empty('시간 값이 모두 같음');

    // 판: 왼쪽 이름 칸, 위 하위 줄, 아래 지휘 등줄기, 맨 아래 시각
    const lead = d.lead || '지휘 에이전트';
    const fsF = ctx.narrow ? fs : ctx.fs(fs * 1.04);
    const labW = ctx.clamp(Math.max(...rows.map((r) => ctx.measure(r.label, { size: r === F ? fsF : fs, cls: r === F ? 'viz-label is-focus' : 'viz-label' })), ctx.measure(lead, { size: fsF, cls: 'viz-label is-focus' })) + fs * 0.6, fs * 5, W * (ctx.narrow ? 0.3 : 0.22));
    const tickH = fs * 1.7;
    const spH = ctx.clamp(H * 0.05, fs * 1.1, fs * 1.6);
    const curveGap = ctx.clamp(H * 0.07, fs * 1.1, fs * 2.4);
    const n = rows.length;
    // 강조 면(기다린 구간)은 등줄기 위 낮은 알약: 높이는 하위 막대의 1.45배까지만(세로로 긴 강조 판 금지)
    const pitch0 = (H - tickH - curveGap) / (n + 1.5);
    const barH0 = ctx.clamp(pitch0 * 0.64, Math.min(pitch0 * 0.8, fs * 1.3), fs * 2.6);
    const fh = ctx.clamp(Math.max(barH0 * 1.5, pitch0 * 1.15), spH * 1.6, fs * 4.7);
    const spBot = H - tickH;
    const ySp = spBot - fh / 2;
    const spTop = ySp - spH / 2;
    const laneTop = 0, laneBot = ySp - fh / 2 - curveGap;
    const pitch = (laneBot - laneTop) / n;
    const barH = Math.min(pitch * 0.8, Math.max(fh / 1.5, ctx.clamp(pitch * 0.64, Math.min(pitch * 0.8, fs * 1.3), fs * 2.6)));
    const trunkGap = fs * 1.4;
    const xL = labW + trunkGap;
    const xs = ctx.linear([t0, t1], [xL, W - 2]);

    // 줄 순서: 강조 하위 맨 위, 나머지는 늦게 돌아온 순(회수선이 아래 줄 막대를 안 지나게)
    const order = [F].concat(others.slice().sort((a, b) => b.e - a.e || a.s - b.s));
    order.forEach((r, i) => { r.y = laneTop + pitch * (i + 0.5); r.x0 = xs(r.s); r.x1 = Math.max(xs(r.e), xs(r.s) + 3); });
    const rr = Math.min(barH / 2, 6);

    const taken = [];
    const hit = (q) => taken.some((p) => q.x < p.x + p.w && p.x < q.x + q.w && q.y < p.y + p.h && p.y < q.y + q.h);

    // 1) 지휘 등줄기: 기다린 구간 앞뒤 두 토막(가운데는 강조 면이 채움)
    const xP = xs(tPrev), xF = xs(F.e);
    const spine = [];
    const spR = spH / 2;
    if (xP - xs(t0) > 1) spine.push(ctx.el('rect', { class: 'viz-cap', x: xs(t0), y: spTop + 0.5, width: xP - xs(t0), height: spH - 1, rx: spR }));
    let afterSeg = null;
    if (xs(t1) - xF > 1) {
      afterSeg = { x: xF, y: spTop, w: xs(t1) - xF, h: spH };
      spine.push(ctx.el('rect', { class: 'viz-cap', x: afterSeg.x, y: spTop + 0.5, width: afterSeg.w, height: spH - 1, rx: spR }));
    }

    // 2) 위임선(가는 선): 등줄기에서 줄기 하나로 올라가 줄마다 막대 시작으로 꺾임
    const minS = Math.min(...rows.map((r) => r.s));
    const xT = xs(minS) - trunkGap * 0.55;
    const topY = order[0].y;
    const lw1 = Math.max(1.2, fs * 0.08), lw2 = Math.max(2.4, fs * 0.17);
    const sw = (node, w) => { node.style.strokeWidth = w + 'px'; return node; };
    const deleg = [];
    deleg.push(sw(ctx.el('path', { class: 'viz-pipe r3', d: `M${xT} ${spTop + spH / 2}V${topY + rr}` }), lw1));
    order.forEach((r) => {
      const c = Math.min(rr * 2, Math.abs(spTop - r.y) / 2);
      deleg.push(sw(ctx.el('path', { class: 'viz-pipe r3', d: `M${xT} ${r.y + c}Q${xT} ${r.y} ${xT + c} ${r.y}H${r.x0 - ctx.clamp(fs * 0.5, 6, 10) * 0.8}` }), lw1));
      deleg.push(ctx.arrowHead(ctx.svg, { x: r.x0 - 1, y: r.y, dir: 'right', size: ctx.clamp(fs * 0.5, 6, 10), cls: 'viz-arrow' }));
    });
    const dg = ctx.el('g');
    ctx.el('circle', { class: 'viz-node', cx: xT, cy: spTop + spH / 2, r: spH * 0.3 }, dg);
    ctx.el('circle', { class: 'viz-core', cx: xT, cy: spTop + spH / 2, r: spH * 0.3 * 0.42 }, dg);
    deleg.push(dg);

    // 3) 강조 면: 기다린 구간을 등줄기 위 알약으로 부풀림. 폭 = 기다린 시간
    const faceTop = ySp - fh / 2;
    const fw = Math.max(xF - xP, 4);
    const faceBox = { x: xP, y: faceTop, w: fw, h: fh, r: Math.min(fh / 2, 14) };
    const face = ctx.focusFill(ctx.svg, faceBox, { dir: 'y' });

    // 4) 하위 막대 + 회수선(굵은 선, 막대 끝에서 등줄기로 내려옴)
    const bars = [], backs = [];
    order.forEach((r) => {
      const isF = r === F;
      const box = { x: r.x0, y: r.y - barH / 2, w: r.x1 - r.x0, h: barH };
      // 강조 면 왼쪽 끝에 닿는 회수 마디는 면에 안 묻히게 조금 왼쪽으로
      const xr = isF ? r.x1 - Math.min(rr, box.w / 2) : Math.min(r.x1 - Math.min(rr, box.w / 2), r.e <= tPrev ? xP - spH * 0.3 - 3 : Infinity);
      const y2 = isF ? faceTop : spTop;
      const yb = r.y + barH / 2;
      const bk = ctx.el('path', { class: 'viz-pipe ' + (isF ? 'r1' : r.ok ? 'r2' : 'r3 is-dash'), d: `M${xr} ${yb}V${isF ? y2 : spTop + spH / 2}` });
      sw(bk, isF ? lw2 * 1.3 : lw2);
      if (isF) bk.style.stroke = ctx.focusStroke({ x1: xr, y1: yb, x2: xr, y2: y2 });
      backs.push(bk);
      if (!isF) {
        const jg = ctx.el('g');
        ctx.el('circle', { class: 'viz-node', cx: xr, cy: spTop + spH / 2, r: spH * 0.3 }, jg);
        ctx.el('circle', { class: 'viz-core', cx: xr, cy: spTop + spH / 2, r: spH * 0.3 * 0.42 }, jg);
        backs.push(jg);
      }
      const bar = ctx.el('g');
      if (r.ok) {
        const br = ctx.el('rect', { class: 'viz-box' + (isF ? ' is-lift' : ''), x: box.x + 0.5, y: box.y + 0.5, width: box.w - 1, height: box.h - 1, rx: rr }, bar);
        if (isF) { br.style.stroke = 'var(--ink-ramp-3)'; }
        if (isF && xF - xP > 4) ctx.focusFill(bar, { x: Math.max(box.x, xP), y: box.y + 3, w: Math.max(0, xr + Math.min(rr, box.w / 2) - Math.max(box.x, xP) - 3), h: box.h - 6, r: Math.max(2, rr - 2) }, { dir: 'x', soft: true });
      } else ctx.el('rect', { class: 'viz-outline is-plan', x: box.x, y: box.y, width: box.w, height: box.h, rx: rr }, bar);
      bars.push(bar);
      const lab = ctx.labelIn(ctx.svg, { box, label: r.ok ? '' : '실패', value: r.e - r.s, unit, digits: 0, out: 'none' });
      bars.push(lab.g);
      if (lab.inside) taken.push({ x: box.x, y: box.y, w: box.w, h: box.h });
    });

    // 5) 숫자: 강조 면 안
    const base = { box: faceBox, value: waited, digits: 1, unit, on: face, out: 'none', kind: 'diagram' };
    const nOther = others.filter((r) => r.e <= tPrev).length;
    const sub = nOther ? `나머지 ${nOther}개는 ${ctx.fmt(tPrev, { digits: 1, unit: false })}${unit}에 회수 끝` : undefined;
    // 이름은 짧게: 어느 하위를 기다렸는지는 그라디언트 회수선과 위 막대 이름이 말함
    let res = ctx.numberIn(ctx.svg, { ...base, label: '회수 대기', sub, align: 'side' });
    // 이름 두 줄이 낮은 면 위로 넘치면 딸린 글을 빼고 이름 한 줄만
    if (res.g && res.block && res.block.y < faceBox.y - fs * 0.35) { res.g.remove(); res = ctx.numberIn(ctx.svg, { ...base, label: '회수 대기', align: 'side' }); }
    if (!res.g) res = ctx.numberIn(ctx.svg, { ...base, min: ctx.fs(22) });
    if (res.g && res.block) taken.push({ x: res.block.x - 4, y: res.block.y - 4, w: res.block.w + 8, h: res.block.h + 8 });

    // 6) 뒤 토막 이름(결과 종합)
    let afterLab = null;
    if (afterSeg && d.after) afterLab = ctx.labelIn(ctx.svg, { box: afterSeg, label: d.after, step: 1, out: 'none' }).g;

    // 7) 왼쪽 이름: 하위 이름, 지휘 에이전트
    const names = [];
    const lines = pitch >= fs * 2.7 ? 2 : 1;
    order.forEach((r) => {
      const isF = r === F;
      const s = isF ? fsF : fs;
      names.push(ctx.text(ctx.svg, r.label, { x: labW - fs * 0.6, y: r.y, size: s, cls: isF ? 'viz-label is-focus' : 'viz-label', anchor: 'end', maxW: labW - fs * 0.6, lines, keep: false }));
    });
    names.push(ctx.text(ctx.svg, lead, { x: labW - fs * 0.6, y: spTop + spH / 2, size: fsF, cls: 'viz-label is-focus', anchor: 'end', maxW: labW - fs * 0.6, keep: false }));

    // 8) 시각: 시작, 다른 하위 회수 끝, 강조 회수, 끝. 겹치면 뺌
    const ticks = [];
    const tickAt = [[t0, 'start'], [tPrev, 'middle'], [F.e, 'middle'], [t1, 'end']];
    const usedX = [];
    tickAt.forEach(([t, a], k) => {
      if (k === 2 && t === t1) return;
      if (k === 1 && t === t0) return;
      const s = ctx.fmt(t, { digits: 1, unit: false }) + unit;
      const w = ctx.measure(s, { size: fs, cls: 'viz-tick' });
      let x = xs(t);
      if (a === 'middle') x = ctx.clamp(x, xL + w / 2, W - w / 2);
      const l = a === 'start' ? x : a === 'end' ? x - w : x - w / 2;
      const q = { x0: l - fs * 0.4, x1: l + w + fs * 0.4 };
      if (usedX.some((p) => q.x0 < p.x1 && p.x0 < q.x1)) return;
      usedX.push(q);
      ticks.push(ctx.text(ctx.svg, s, { x, y: spBot + tickH * 0.55, size: fs, cls: k === 2 ? 'viz-label is-focus' : 'viz-tick', anchor: a }));
    });

    // 등장: 강조 면 → 숫자 → 등줄기·위임 → 막대 → 회수
    const t1e = ctx.enter(face, { kind: 'fade', delay: 60, duration: 420 });
    ctx.enter(res && res.g, { kind: 'fade', delay: t1e - 140, duration: 340, dy: 8 });
    ctx.enter([...spine, afterLab, ...names, ...ticks], { kind: 'fade', delay: 120, duration: 380 });
    ctx.enter(deleg, { kind: 'fade', delay: 200, duration: 380 });
    ctx.enter(bars, { kind: 'fade', delay: 260, duration: 380 });
    ctx.enter(backs, { kind: 'fade', delay: 380, duration: 380 });
  }
});
