/* 특성 중요도 순위: 순열 중요도 평균 순으로 줄을 세우고, 줄마다 0부터 평균까지 가는 캡슐(옅은 톤 + 1px 테) + 섞기 반복마다 남색 점(퍼짐).
   1위 줄만 가는 강조 줄기(0 → 평균)와 이름 열 자리의 받침이 한 몸인 강조 표식으로 그려 받침 안에 특성 이름과 평균. 오른쪽 좁은 열에 불순도 감소(MDI) 캡슐을 같이 둬
   두 잣대가 어긋나는 특성(값 종류가 많은 열)이 줄 안에서 보이게 함. 순위 번호는 안 씀(위에서 아래가 순서). 킷 v1.4 */
VIZ.define({
  schema: { rows: { min: 1, max: 12, row: { label: 'text', repeats: 'list', mdi: 'num?', tag: 'text?' } } },
  fields: { metric: 'text?', metricTag: 'text?', metricSub: 'text?', mdiName: 'text?', mdiTag: 'text?' },
  draw(ctx, d) {
    const { W, H } = ctx;
    const str = (v, dflt) => (typeof v === 'string' && v.trim() ? v.trim() : dflt);
    const fs = ctx.fs(16), ts = ctx.fs(14), hs = ctx.fs(18);
    const rad = parseFloat(ctx.css('--mark-radius')) || 0;
    const fin = (v) => typeof v === 'number' && Number.isFinite(v);

    // 줄: 반복 값 중 수만, 평균 내림차순
    const all = d.rows.map((r, i) => {
      const rep = (Array.isArray(r.repeats) ? r.repeats : []).filter(fin);
      const m = rep.length ? rep.reduce((a, b) => a + b, 0) / rep.length : NaN;
      return { label: String(r.label), tag: typeof r.tag === 'string' ? r.tag.trim() : '', mdi: fin(r.mdi) ? r.mdi : null, rep, mean: m, i };
    }).filter((r) => Number.isFinite(r.mean)).sort((a, b) => b.mean - a.mean || a.i - b.i);
    if (!all.length) return ctx.empty('순열 반복 값이 없음');
    const n = all.length;
    const big = (v) => Math.abs(v) >= 1e5;
    const vf = (v) => ctx.fmt(v, { unit: false, digits: big(v) ? 1 : 3, format: big(v) ? 'compact' : 'number' });
    const mf = (v) => ctx.fmt(v, { unit: false, digits: big(v) ? 1 : 2, format: big(v) ? 'compact' : 'number' });
    const mw = (s, z, c, w) => ctx.measure(s, { size: z, cls: c, weight: w });

    // 낮은 판(대시보드 칸)은 머리 풀이 줄을 빼고 줄 하나를 더 넣음
    const metric = str(d.metric, '순열 중요도'), mTag = str(d.metricTag, ''), mSub = H >= 340 ? str(d.metricSub, '') : '';
    const mdiName = str(d.mdiName, '불순도 감소'), mdiTag = str(d.mdiTag, '');
    const hasMdi = all.some((r) => r.mdi !== null);

    // 판 나누기: 이름 열 | 순열 열(넓음) | MDI 열(좁음)
    const lS = ctx.fs(fs * 1.06), vS = ctx.fs(fs * 0.95);
    const tagW = (s) => (s ? mw(s, ts, 'viz-tick') : 0);
    const nw = ctx.clamp(Math.max(...all.map((r) => mw(r.label, lS, 'viz-label', 600) + (r.tag ? tagW(r.tag) + ts * 0.6 : 0))) + fs * 0.6, W * 0.22, W * 0.3);
    const mdiW = hasMdi ? ctx.clamp(W * 0.18, 110, 230) : 0;
    const gapC = hasMdi ? ctx.clamp(W * 0.035, 14, 44) : 0;
    const px0 = nw, pw = W - nw - gapC - mdiW;
    if (pw < 120 || H < 120) return ctx.empty('판이 너무 작음');
    const headH = hs * 1.35 + (mSub ? ts * 1.45 : 0) + ts * 0.5;
    const Hr = H - headH;

    // 줄 높이: 1위 줄은 키우고, 나머지가 안 들어가면 줄 수를 줄이고 「외 n개」
    const gap = ctx.clamp(H * 0.01, 2, 6);
    const minRH = fs * 1.18, moreH = ts * 1.5;
    let k = n, h1 = 0, rh = 0;
    for (; k >= 1; k--) {
      const more = k < n ? moreH : 0;
      // 1위 줄(받침) 높이: 판의 22%·96px 이하(강조 면이 판을 덮지 않게)
      h1 = k === 1 ? Math.min(Hr - more, Hr * 0.3, 96) : ctx.clamp(Hr - more - (k - 1) * (fs * 1.35 + gap), fs * 2.8, Math.min(Hr * 0.22, 96));
      rh = k > 1 ? (Hr - more - h1 - gap * (k - 1)) / (k - 1) : 0;
      if (k === 1 || rh >= minRH) break;
    }
    if (k > 1) rh = Math.min(rh, fs * 3);
    const rows = all.slice(0, k);
    const ry = (i) => headH + (i ? h1 + gap + (i - 1) * (rh + gap) : 0);
    const rH = (i) => (i ? rh : h1);

    // 눈금: 0을 포함, 오른쪽에 값 글 자리
    const reps = rows.flatMap((r) => r.rep);
    const lo = Math.min(0, ...reps), hi = Math.max(0, ...reps);
    const valW = Math.max(...rows.slice(1).map((r) => mw(vf(r.mean), vS, 'viz-value', 650)), 0) + vS * 0.7;
    const X = ctx.linear([lo, hi > lo ? hi : lo + 1], [px0, px0 + Math.max(40, pw - valW)]);
    const dotR = ctx.clamp(Math.min(rh || h1 * 0.3, 40) * 0.16, 2.6, 5);

    const bars = [], dots = [], texts = [], heads = [], mdis = [];
    let face = null, res = null;

    // 머리
    {
      const g = ctx.el('g');
      const t = ctx.text(g, metric, { x: px0, y: hs * 0.68, size: hs, cls: 'viz-label is-focus', weight: 700, maxW: pw, keep: false });
      if (mTag && pw - t.vizW - ts >= tagW(mTag)) ctx.text(g, mTag, { x: px0 + t.vizW + ts * 0.5, y: hs * 0.68, size: ts, cls: 'viz-tick', keep: false });
      if (mSub) ctx.text(g, `${mSub} · 점 하나가 섞기 1번`, { x: px0, y: hs * 1.35 + ts * 0.7, size: ts, cls: 'viz-tick', maxW: pw, keep: false });
      if (hasMdi) {
        const mx = W - mdiW;
        const t2 = ctx.text(g, mdiName, { x: mx, y: hs * 0.68, size: fs, cls: 'viz-label', weight: 700, maxW: mdiW, keep: false });
        if (mdiTag && mdiW - t2.vizW - ts * 0.5 >= tagW(mdiTag)) ctx.text(g, mdiTag, { x: mx + t2.vizW + ts * 0.45, y: hs * 0.68, size: ts, cls: 'viz-tick', keep: false });
      }
      heads.push(g);
    }

    // MDI 열 눈금
    const mdiMax = Math.max(1e-9, ...rows.map((r) => (r.mdi !== null && r.mdi > 0 ? r.mdi : 0)));
    const mVal = Math.max(...rows.map((r) => (r.mdi !== null ? mw(mf(r.mdi), vS, 'viz-value', 650) : 0))) + vS * 0.6;
    const MX = (v) => (W - mdiW) + Math.max(20, mdiW - mVal) * ctx.clamp(v / mdiMax, 0, 1);

    rows.forEach((r, i) => {
      const y = ry(i), h = rH(i), cy = y + h / 2, isF = i === 0;
      const x0 = X(0), x1 = X(r.mean), bx = Math.min(x0, x1), bwid = Math.abs(x1 - x0);
      let onF = null, sy0 = cy, sh = 0;
      if (isF && x1 > x0 + 4) {
        // 강조 표식: 이름 열 자리의 받침 + 0 → 평균 가는 줄기. 받침 안에 이름과 평균
        sh = ctx.clamp(h * 0.16, 8, 13);
        const plinth = { x: 0, y, w: nw - ctx.clamp(fs * 0.5, 6, 12), h: h - gap };
        sy0 = plinth.y + plinth.h / 2;
        face = onF = ctx.focusFill(ctx.svg, { stem: { x: plinth.x + plinth.w - 1, y: sy0 - sh / 2, w: x1 - plinth.x - plinth.w + 1, h: sh }, plinth, side: 'left', r: 14, fillet: 8 }, { dir: 'x' });
        const base = { box: face.vizPlinth, value: vf(r.mean), on: face, out: 'none', min: ctx.fs(18), max: 92 };
        const tries = [{ label: r.label, align: 'bl' }, { label: r.label, align: 'side' }, {}];
        for (let ti = 0; ti < tries.length; ti += 1) {
          res = ctx.numberIn(ctx.svg, { ...base, ...tries[ti], shrink: false });
          if (res.g && (ti === tries.length - 1 || res.size >= plinth.h * 0.38)) break;
          if (res.g) { res.g.remove(); res = null; }
        }
        if (res && !res.g) res = null;
        if (!res) texts.push(ctx.text(ctx.svg, r.label, { x: 0, y: cy, size: lS, cls: 'viz-label is-focus', weight: 700, maxW: nw - fs * 0.5, keep: false }));
      } else {
        // 이름 열
        const ng = ctx.el('g');
        const t = ctx.text(ng, r.label, { x: 0, y: cy, size: lS, cls: isF ? 'viz-label is-focus' : 'viz-label', weight: 600, maxW: nw - fs * 0.5, keep: false });
        if (r.tag && nw - fs * 0.5 - t.vizW - ts * 0.6 >= tagW(r.tag)) ctx.text(ng, r.tag, { x: t.vizW + ts * 0.6, y: cy, size: ts, cls: 'viz-tick viz-mono', keep: false });
        texts.push(ng);
        // 순열 캡슐: 0부터 평균까지
        const bh = ctx.clamp(h * 0.3, 5, 10);
        if (bwid > 0.5) bars.push(ctx.el('rect', { class: 'viz-cap', x: bx, y: cy - bh / 2, width: Math.max(bwid, bh), height: bh, rx: bh / 2 }));
      }
      if (h >= vS * 1.02 && !(isF && res)) texts.push(ctx.text(ctx.svg, vf(r.mean), { x: X(Math.max(...r.rep, r.mean)) + dotR + vS * 0.4, y: cy, size: vS, cls: 'viz-value', weight: isF ? 700 : 600, keep: false }));
      // 점: 섞기 반복마다. 위아래로 조금 엇갈려 겹침을 덜어 냄. 줄기 위 점은 면 위 점
      const dg = ctx.el('g');
      const rr = isF ? Math.min(dotR * 1.15, 5) : dotR;
      const ccy = isF && onF ? sy0 : cy;
      r.rep.forEach((v, j) => {
        const x = X(v), yy = ccy + (onF ? 0 : (j % 2 ? 1 : -1) * Math.min(rr * 0.9, h * 0.18));
        const on = onF && x <= x1 - rr * 0.5;
        const c = ctx.el('circle', { class: on ? 'viz-on-dot' : 'viz-dot', cx: x, cy: yy, r: on ? rr * 0.55 : rr }, dg);
        if (!on) c.setAttribute('fill-opacity', '0.75');
      });
      dots.push(dg);
      const cyM = ccy;

      // MDI 캡슐
      if (hasMdi && r.mdi !== null) {
        const g = ctx.el('g');
        const mh = ctx.clamp(Math.min(h * 0.3, 12), 5, 12);
        const xe = MX(Math.max(0, r.mdi));
        if (xe - (W - mdiW) > 0.5) {
          const c = ctx.el('rect', { class: 'viz-cap', x: W - mdiW, y: cyM - mh / 2, width: Math.max(xe - (W - mdiW), mh), height: mh, rx: mh / 2 }, g);
          if (isF) { c.style.fill = 'var(--ink-ramp-3)'; c.style.stroke = 'none'; }
        }
        if (h >= vS * 1.02) ctx.text(g, mf(r.mdi), { x: xe + vS * 0.35, y: cyM, size: vS, cls: 'viz-value', weight: isF ? 700 : 500, keep: false });
        mdis.push(g);
      }
    });
    if (k < n) texts.push(ctx.text(ctx.svg, `외 ${n - k}개`, { x: 0, y: H - moreH / 2, size: ts, cls: 'viz-tick', keep: false }));

    const e1 = ctx.enter(face, { kind: 'grow', axis: 'x', duration: 620 });
    ctx.enter(res && res.g, { kind: 'fade', dy: 8, delay: e1 - 200, duration: 420 });
    ctx.enter(bars, { kind: 'grow', axis: 'x', delay: 200, stagger: 60, duration: 480 });
    ctx.enter(dots, { kind: 'fade', delay: e1 - 100, stagger: 50, duration: 360 });
    ctx.enter(mdis, { kind: 'fade', dx: -6, delay: e1, stagger: 40, duration: 360 });
    ctx.enter([...heads, ...texts], { kind: 'fade', delay: 80, duration: 380 });
  }
});
