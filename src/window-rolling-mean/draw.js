/* 이동 평균(정밀 표식). 하루 값은 가는 테 캡슐 막대, 지금 창 7칸은 옅은 관 안에 짙은 잉크 막대로 묶고 관 아래에 창 안 값.
   창 평균 선은 흰 테두리를 두른 남색 선이라 어느 면 위에서도 묻히지 않음. 지금 창의 결과 점에서 위로 가는 강조 줄기가 올라가
   받침 면이 되고, 그 안에 창 평균. 앞쪽 창이 덜 찬 날은 선 없이 「빈 값」 꼬리표. 킷 v1.4 */
VIZ.define({
  schema: { rows: { min: 2, max: 45, row: { label: 'text', value: 'num?' } } },
  fields: { window: 'num?', at: 'text|num?' },
  draw(ctx, d) {
    const { W, H } = ctx;
    const fs = ctx.fs(15), fsS = ctx.fs(13);
    const rows = d.rows.map((r) => ({ label: r.label, v: Number.isFinite(r.value) ? r.value : null }));
    const n = rows.length;
    const win = ctx.clamp(Math.round(Number.isFinite(d.window) ? d.window : 7), 2, n);
    if (rows.every((r) => r.v === null)) return ctx.empty('값이 없음');
    // 창 평균(창 마지막 날 자리, 창 안에 빈 값이 있으면 빈 값)
    const mean = rows.map((_, i) => {
      if (i < win - 1) return null;
      const s = rows.slice(i - win + 1, i + 1);
      return s.some((r) => r.v === null) ? null : s.reduce((a, r) => a + r.v, 0) / win;
    });
    // 지금 창: at(창 마지막 날 이름 또는 0부터 번호), 없으면 평균이 있는 가운데쯤 날
    let e = -1;
    const at = d.at !== undefined ? d.at : d.focus;
    if (typeof at === 'number' && Number.isInteger(at)) e = at;
    else if (at !== undefined) e = rows.findIndex((r) => r.label === String(at));
    if (!(e >= win - 1 && e < n) || mean[e] === null) {
      const ok = mean.map((m, i) => (m === null ? -1 : i)).filter((i) => i >= 0);
      if (!ok.length) return ctx.empty(`창 ${win}칸을 다 채운 평균이 없음`);
      e = ok[Math.floor(ok.length * 0.6)] ?? ok[ok.length - 1];
    }
    const s0 = e - win + 1;
    const unit = d.unit === undefined ? '' : String(d.unit);

    // 자리: 위 = 받침 면, 가운데 = 막대와 선, 아래 = 창 안 값 줄 + 날짜 줄
    const bandW = W / n;
    const xc = (i) => bandW * (i + 0.5);
    const vS = ctx.fs(Math.min(15, bandW * 0.62));
    const valRow = ctx.measure('00', { size: vS, cls: 'viz-in-value' }) <= bandW - 2;
    const dateH = fs * 1.9, valH = valRow ? vS * 1.9 : fs * 0.5;
    const baseY = H - dateH - valH;
    const plH = ctx.clamp(H * 0.3, fs * 4.4, H * 0.36);
    const topY = plH + fs * 1.3;
    const vals = rows.map((r) => r.v).filter((v) => v !== null).concat(mean.filter((m) => m !== null));
    let lo = Math.min(0, ...vals), hi = Math.max(0, ...vals);
    if (!(hi > lo)) hi = lo + 1;
    const y = ctx.linear([lo, hi], [baseY, topY]);
    const y0 = y(0);
    const bw = ctx.clamp(bandW * 0.4, 3, 16);

    // 지금 창: 옅은 관(막대 꼭대기 위 조금 ~ 창 안 값 줄 아래)
    let wTop = baseY;
    for (let i = s0; i <= e; i++) if (rows[i].v !== null) wTop = Math.min(wTop, y(Math.max(0, rows[i].v)));
    const tubePad = bandW * 0.08;
    const tube = ctx.el('rect', { class: 'viz-pipe is-tube', x: bandW * s0 + tubePad, y: wTop - fs * 0.6, width: bandW * win - tubePad * 2, height: baseY + valH - (wTop - fs * 0.6) - fs * 0.2, rx: Math.min(bandW * 0.45, 12) });

    // 막대: 창 밖 = 가는 테 옅은 캡슐, 창 안 = 짙은 잉크 캡슐
    const bars = [], inBars = [], vText = [], heads = [];
    rows.forEach((r, i) => {
      if (r.v === null) return;
      const inside = i >= s0 && i <= e;
      const yy = y(r.v), top = Math.min(yy, y0), h = Math.max(2, Math.abs(yy - y0));
      const b = ctx.el('rect', { class: 'viz-cap', x: xc(i) - bw / 2, y: top, width: bw, height: h, rx: bw / 2 });
      if (inside) { b.style.fill = 'var(--ink-ramp-3)'; b.style.stroke = 'none'; b.style.fillOpacity = '0.55'; }
      (inside ? inBars : bars).push(b);
      if (inside && valRow) vText.push(ctx.text(ctx.svg, ctx.fmt(r.v, { unit: false, digits: 1 }), { x: xc(i), y: baseY + valH * 0.5, size: vS, cls: 'viz-in-value on-bg', anchor: 'middle', keep: false }));
    });

    // 평균 선(창이 다 찬 날부터): 흰 테두리 + 남색 선
    const pts = mean.map((m, i) => (m === null ? null : [xc(i), y(m)]));
    const segs = [];
    let cur = [];
    pts.forEach((p) => { if (p) cur.push(p); else if (cur.length) { segs.push(cur); cur = []; } });
    if (cur.length) segs.push(cur);
    const lw = ctx.clamp(fs * 0.17, 2.2, 3.4);
    const lines = [];
    segs.filter((s) => s.length > 1).forEach((s) => {
      const pp = s.map((p) => p.join(',')).join(' ');
      const g = ctx.el('g');
      const halo = ctx.el('polyline', { class: 'viz-pipe', points: pp }, g);
      halo.style.stroke = 'var(--box-fill)'; halo.style.strokeWidth = (lw + 4) + 'px';
      const ln = ctx.el('polyline', { class: 'viz-pipe r1', points: pp }, g);
      ln.style.strokeWidth = lw + 'px';
      lines.push(g);
    });

    // 강조 표식: 결과 점에서 위로 줄기 → 받침 면(창 평균)
    const P = pts[e];
    const sw = ctx.clamp(fs * 0.95, 11, 18), rs = sw / 2;
    const lab = `${rows[s0].label}–${rows[e].label} 평균`;
    const ls = ctx.fs(parseFloat(ctx.css('--num-label-size')) || 24);
    const needW = Math.max(ctx.measure(lab, { size: ls, cls: 'viz-in-name' }) + fs * 2.4, plH * 1.9);
    const winL = bandW * s0 + tubePad, winR = bandW * (e + 1) - tubePad;
    let pw = Math.min(W, Math.max(winR - winL, needW));
    let px0 = ctx.clamp((winL + winR) / 2 - pw / 2, 0, W - pw);
    px0 = ctx.clamp(px0, P[0] + rs + 2 - pw, P[0] - rs - 2);
    const plinth = { x: px0, y: 0, w: pw, h: plH };
    const stem = { x: P[0] - rs, y: plH, w: sw, h: Math.max(rs * 2, P[1] + rs - plH) };
    const face = ctx.focusFill(ctx.svg, { stem, plinth, side: 'top', r: 14, fillet: 10 }, { dir: 'y' });
    // 창 안 막대가 줄기 아래로 비치게 다시 그림(면 위 가는 테)
    const over = [];
    for (let i = s0; i <= e; i++) {
      if (rows[i].v === null || Math.abs(xc(i) - P[0]) > rs + bw / 2) continue;
      const yy = y(rows[i].v), top = Math.min(yy, y0);
      if (top < stem.y + stem.h) over.push(ctx.el('rect', { class: 'viz-on-line', x: xc(i) - bw / 2, y: top, width: bw, height: Math.max(2, Math.min(stem.y + stem.h - rs, y0) - top), rx: bw / 2 }));
    }
    // 선은 줄기 위로 다시 지나감(면 위 선)
    const lineOver = [];
    segs.filter((s) => s.length > 1).forEach((s) => {
      const cut = s.filter((p) => Math.abs(p[0] - P[0]) <= bandW * 1.01);
      if (cut.length > 1) lineOver.push(ctx.el('polyline', { class: 'viz-on-line', points: cut.map((p) => p.join(',')).join(' '), style: 'stroke-opacity:.9;stroke-width:' + lw + 'px' }));
    });
    const dot = ctx.el('g');
    ctx.el('circle', { class: 'viz-on-line', cx: P[0], cy: P[1], r: rs * 0.72, style: 'stroke-opacity:.9;stroke-width:1.5px' }, dot);
    ctx.el('circle', { class: 'viz-on-dot', cx: P[0], cy: P[1], r: rs * 0.34 }, dot);

    const base = { box: face.vizPlinth, value: mean[e], unit, digits: 1, on: face, out: 'none', kind: 'diagram' };
    let res = ctx.numberIn(ctx.svg, { ...base, label: lab, align: 'bl' });
    if (!res.g || !res.inside) { if (res.g) res.g.remove(); res = ctx.numberIn(ctx.svg, { ...base, min: ctx.fs(20) }); }

    // 앞쪽 빈 값 꼬리표: 창이 덜 찬 날들 위
    const firstM = mean.findIndex((m) => m !== null);
    if (firstM > 0 && firstM < s0) {
      let roofA = y(mean[firstM]);
      for (let i = 0; i < firstM; i++) if (rows[i].v !== null) roofA = Math.min(roofA, y(Math.max(rows[i].v, 0)));
      const t = `앞 ${firstM}일은 빈 값`;
      const ty = roofA - fs * 0.9;
      if (ty > plH + fs * 0.5 && ctx.measure(t, { size: fsS, cls: 'viz-tick' }) <= bandW * firstM - 4) heads.push(ctx.text(ctx.svg, t, { x: bandW * firstM / 2, y: ty, size: fsS, cls: 'viz-tick', anchor: 'middle' }));
    }
    // 선 이름: 마지막 평균 점 위(창 밖일 때)
    const lastM = mean.length - 1 - [...mean].reverse().findIndex((m) => m !== null);
    if (lastM > e + 2) {
      const t = `${win}일 평균`;
      const w = ctx.measure(t, { size: fs, cls: 'viz-label is-focus' });
      const lp = pts[lastM];
      const peak = Math.min(lp[1], ...rows.slice(lastM - 2, lastM + 1).map((r) => (r.v === null ? baseY : y(r.v))));
      const ty = peak - fs * 0.9;
      if (w < bandW * (lastM - e - 1) && ty > plH + fs * 0.6) heads.push(ctx.text(ctx.svg, t, { x: lp[0] + bw / 2, y: ty, size: fs, cls: 'viz-label is-focus', anchor: 'end' }));
    }

    // 날짜: 첫날, 끝날, 창 시작·끝(진하게). 겹치면 뺌
    const want = [[s0, true], [e, true], [0, false], [n - 1, false]];
    const used = [];
    want.forEach(([i, f]) => {
      const s = f ? ctx.fs(fs * 1.02) : fsS, cls = f ? 'viz-label is-focus' : 'viz-tick';
      const maxW = Math.max(bandW * 2, W * 0.22);
      const t = ctx.clip(rows[i].label, maxW, { size: s, cls });
      const w = ctx.measure(t, { size: s, cls });
      const left = ctx.clamp(xc(i) - w / 2, 0, Math.max(0, W - w));
      const a = left - 4, b = left + w + 4;
      if (used.some(([p, q]) => a < q && p < b)) return;
      used.push([a, b]);
      heads.push(ctx.text(ctx.svg, t, { x: left + w / 2, y: H - dateH * 0.45, size: s, cls, anchor: 'middle' }));
    });

    const t1 = ctx.enter([...bars, tube], { kind: 'fade', delay: 40, stagger: Math.min(14, 360 / Math.max(1, n)), duration: 320 });
    const t2 = ctx.enter(inBars, { kind: 'grow', axis: 'y', delay: t1 - 250, stagger: 25, duration: 320 });
    const t3 = ctx.enter(lines, { kind: 'fade', delay: t2 - 150, duration: 500 });
    const t4 = ctx.enter(face, { kind: 'fade', delay: t3 - 200, duration: 420 });
    ctx.enter([...over, ...lineOver, dot], { kind: 'fade', delay: t4 - 200, duration: 300 });
    if (res && res.g) ctx.enter(res.g, { kind: 'fade', delay: t4 - 150, duration: 360, dy: 6 });
    ctx.enter([...vText, ...heads], { kind: 'fade', delay: 100, duration: 400 });
  }
});
