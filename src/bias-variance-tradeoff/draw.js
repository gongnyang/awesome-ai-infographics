/* 편향·분산 맞바꿈(정밀 표식): 모델 복잡도 단계마다 편향²(아래 면)과 분산(위 면)을 쌓아 두 면의 윗선이 전체 오차(합)가 되게 그림.
   두 면은 옅은 톤 + 가는 테, 편향² 윗선은 가는 남색 선, 합 곡선은 단계마다 흰 고리 마디. 합이 가장 낮은 단계에서만
   강조 줄기를 위로 세우고, 줄기 위에 이어 붙은 작은 받침 면 안에 가장 낮은 전체 오차. 곡선은 단조 3차 보간. 킷 v1.4 */
VIZ.define({
  schema: { rows: { min: 3, max: 16, row: { label: 'text', bias: 'num+', variance: 'num+' } } },
  fields: {
    biasText: 'text?', biasTag: 'text?', varText: 'text?', varTag: 'text?', totalText: 'text?', totalTag: 'text?',
    xName: 'text?', stepUnit: 'text?', underText: 'text?', overText: 'text?', numText: 'text?', yLabel: 'text?'
  },
  draw(ctx, d) {
    const { W, H } = ctx;
    const fs = ctx.fs(15);
    const rows = d.rows.map((r) => ({ label: r.label, b: r.bias, v: r.variance, t: r.bias + r.variance }));
    const n = rows.length;
    if (n < 3) { ctx.empty('단계가 3개보다 적음'); return; }
    const fi = ctx.focus(rows, undefined, { by: 't', fallback: 'min' });
    const unit = d.unit === undefined ? '' : d.unit;
    const dig = (v) => (Math.abs(v) < 1 ? 2 : Math.abs(v) < 10 ? 1 : 0);

    // 판 나눔: 왼쪽 세로 눈금, 아래 두 줄(단계 눈금, 덜 맞춤 ← 복잡도 → 지나치게 맞춤)
    const tmax = Math.max(...rows.map((r) => r.t));
    const ty = ctx.ticks(0, tmax > 0 ? tmax * 1.04 : 1, 4);
    const fy = (v) => ctx.fmt(v, { unit: false, digits: dig(ty.step || 1) });
    const yLabW = Math.max(...ty.values.map((v) => ctx.measure(fy(v), { size: fs, cls: 'viz-tick' }))) + fs * 0.8;
    const headH = d.yLabel ? fs * 1.8 : fs * 0.6;
    const tickH = fs * 1.7, zoneH = fs * 1.9;
    const x0 = Math.min(yLabW, W * 0.2), x1 = W - fs * 0.4;
    const y0 = H - tickH - zoneH, y1 = headH;
    if (y0 - y1 < fs * 5) { ctx.empty('그림 칸이 너무 낮음'); return; }
    const X = (i) => x0 + ((x1 - x0) * i) / (n - 1);
    const Y = ctx.linear([ty.lo, Math.max(ty.hi, tmax)], [y0, y1]);

    // 단조 3차 보간(Fritsch-Carlson): 넘침 없는 부드러운 곡선
    const mono = (ys) => {
      const m = ys.length, dl = [], tg = new Array(m).fill(0);
      for (let i = 0; i < m - 1; i++) dl.push(ys[i + 1] - ys[i]);
      tg[0] = dl[0]; tg[m - 1] = dl[m - 2];
      for (let i = 1; i < m - 1; i++) tg[i] = dl[i - 1] * dl[i] <= 0 ? 0 : (dl[i - 1] + dl[i]) / 2;
      for (let i = 0; i < m - 1; i++) {
        if (dl[i] === 0) { tg[i] = 0; tg[i + 1] = 0; continue; }
        const a = tg[i] / dl[i], b = tg[i + 1] / dl[i], s2 = a * a + b * b;
        if (s2 > 9) { const k = 3 / Math.sqrt(s2); tg[i] = k * a * dl[i]; tg[i + 1] = k * b * dl[i]; }
      }
      return (u) => {
        const i = ctx.clamp(Math.floor(u), 0, m - 2), t = u - i, t2 = t * t, t3 = t2 * t;
        return (2 * t3 - 3 * t2 + 1) * ys[i] + (t3 - 2 * t2 + t) * tg[i] + (-2 * t3 + 3 * t2) * ys[i + 1] + (t3 - t2) * tg[i + 1];
      };
    };
    const fb = mono(rows.map((r) => r.b)), ft = mono(rows.map((r) => r.t));
    const per = Math.max(6, Math.round((x1 - x0) / (n - 1) / 6));
    const S = [];
    for (let i = 0; i <= (n - 1) * per; i++) {
      const u = i / per, tv = Math.max(0, ft(u)), bv = ctx.clamp(fb(u), 0, tv);
      S.push({ x: x0 + ((x1 - x0) * u) / (n - 1), b: Y(bv), t: Y(tv) });
    }
    const pl = (key) => S.map((q) => `${q.x},${q[key]}`).join(' L');
    const bandB = `M${x0},${y0} L${pl('b')} L${x1},${y0} Z`;
    const bandV = `M${pl('t')} L${S.slice().reverse().map((q) => `${q.x},${q.b}`).join(' L')} Z`;
    const topAt = (x) => { const u = ctx.clamp(((x - x0) / (x1 - x0)) * (n - 1), 0, n - 1); return Y(Math.max(0, ft(u))); };
    const midAt = (x) => { const u = ctx.clamp(((x - x0) / (x1 - x0)) * (n - 1), 0, n - 1); return Y(ctx.clamp(fb(u), 0, Math.max(0, ft(u)))); };

    // 두 면: 옅은 톤 + 가는 테. 편향² 면이 조금 더 짙음
    const areaB = ctx.el('path', { class: 'viz-cap', d: bandB });
    areaB.style.fill = 'var(--ink-ramp-5)';
    const areaV = ctx.el('path', { class: 'viz-cap', d: bandV });
    const bline = ctx.el('path', { class: 'viz-pipe r3', d: `M${pl('b')}` });
    const tline = ctx.el('path', { class: 'viz-line', d: `M${pl('t')}` });
    tline.style.strokeWidth = '2.5px';
    const lateG = ctx.el('g');
    const fr = rows[fi], cx = X(fi), cy = Y(fr.t);
    // 합 곡선 마디: 단계마다 흰 고리 + 남색 심(강조 단계는 줄기 끝 점이 대신함)
    const gNode = ctx.el('g');
    const nr = ctx.clamp(fs * 0.36, 4, 6.5);
    rows.forEach((r, i) => {
      if (i === fi) return;
      ctx.el('circle', { class: 'viz-node', cx: X(i), cy: Y(r.t), r: nr }, gNode);
      ctx.el('circle', { class: 'viz-core', cx: X(i), cy: Y(r.t), r: nr * 0.42 }, gNode);
    });

    // 강조: 가장 낮은 합 점에서 위로 줄기, 위 끝에 받침 면(숫자). 받침은 곡선에 닿지 않는 골짜기 안
    const gap = fs * 0.9;
    const xName = d.xName || '복잡도', su = d.stepUnit === undefined ? '단계' : d.stepUnit;
    const nlabel = d.numText || '가장 낮은 전체 오차';
    const nsub = `${xName} ${fr.label}${su}`;
    const stW = ctx.clamp(fs * 0.95, 10, 16);
    let face = null, num = null, pin = null;
    const floorFor = (bx, w) => { let m = y0; for (let x = bx - fs * 0.3; x <= bx + w + fs * 0.3; x += 3) m = Math.min(m, topAt(x)); return m; };
    // 받침: 넓고 낮은 면. 숫자는 왼쪽, 이름·단계는 오른쪽(테마마다 이름 글자 크기가 달라 재서 폭·높이를 정함)
    const lsz = ctx.fs(parseFloat(ctx.css('--num-label-size')) || 24), ssz = ctx.fs(Math.max(14, lsz * 0.75));
    const labW = Math.max(ctx.measure(nlabel, { size: lsz, cls: 'viz-in-name' }), ctx.measure(nsub, { size: ssz, cls: 'viz-in-sub' }));
    const needW = labW / 0.5 + fs, needH = lsz * 1.3 + ssz * 1.45 + fs * 1.4;
    const cands = [];
    [0, -0.1, 0.1, -0.2, 0.2].forEach((dx) => {
      [0.5, 0.42, 0.58, 0.34, 0.66].forEach((off) => {
        const w = Math.min(x1 - x0, Math.max(needW, (x1 - x0) * (0.34 + dx * 0.2)));
        const bx = ctx.clamp(cx - w * off, x0, x1 - w);
        if (cx - stW / 2 < bx + fs * 0.9 || cx + stW / 2 > bx + w - fs * 0.9) return;
        const fl = floorFor(bx, w) - gap;
        const h = Math.min(fl - y1, Math.max(needH, fs * 4.9));
        if (h < fs * 2.2 || cy - fl < fs * 0.6) return;
        // 받침은 골짜기 위쪽으로 띄워 줄기가 보이게(남는 높이의 45%만큼 올림)
        const bot = Math.max(y1 + h, fl - (fl - y1 - h) * 0.45);
        cands.push({ box: { x: bx, y: bot - h, w, h }, score: h * 1.4 - w * 0.05 - Math.abs(off - 0.5) * fs * 6 });
      });
    });
    cands.sort((p, q) => q.score - p.score);
    for (const c of cands.slice(0, 6)) {
      const plinth = c.box;
      const stem = { x: cx - stW / 2, y: plinth.y + plinth.h - 2, w: stW, h: cy + stW / 2 - (plinth.y + plinth.h - 2) };
      const g = ctx.el('g');
      const fc = ctx.focusFill(g, { stem, plinth, side: 'top', r: 14, fillet: 10 }, { dir: 'x' });
      ctx.el('circle', { class: 'viz-on-dot', cx, cy, r: stW * 0.26 }, fc);
      const opt = { box: fc.vizPlinth, value: fr.t, digits: dig(fr.t), unit, on: fc, out: 'none', align: 'side', kind: 'diagram', shrink: true };
      // 이름이 빠지지 않는 가장 큰 숫자: 상한을 줄여 가며 다시 넣음
      let t = null;
      for (const k of [0.9, 0.78, 0.66, 0.56]) {
        if (t) t.g && t.g.remove();
        t = ctx.numberIn(g, { ...opt, label: nlabel, sub: nsub, labelMaxW: plinth.w * 0.52, max: Math.max(ctx.fs(20), Math.round(plinth.h * k)) });
        if (t.g && !(t.dropped || []).includes('label')) break;
      }
      if (!t.g) t = ctx.numberIn(g, { ...opt, min: ctx.fs(18) });
      if (t.g) { face = fc; num = t; pin = g; break; }
      g.remove();
    }
    let ring = null;
    if (!face) {
      ring = ctx.el('circle', { class: 'viz-line is-focus', cx, cy, r: ctx.clamp(fs * 0.42, 5, 8) });
      ring.style.fill = 'var(--bg)';
      ctx.text(lateG, ctx.fmt(fr.t, { unit, digits: dig(fr.t) }), { x: cx, y: cy - fs * 1.4, size: ctx.fs(fs * 1.3), cls: 'viz-value is-focus', anchor: 'middle', keep: true });
    }
    const pb = pin ? pin.getBBox() : null;
    const hitsPin = (bx) => pb && bx.x < pb.x + pb.width && bx.x + bx.w > pb.x && bx.y < pb.y + pb.height && bx.y + bx.h > pb.y;

    // 띠 이름: 편향² 띠는 왼쪽 두꺼운 곳, 분산 띠는 오른쪽 두꺼운 곳. 한글 풀이(크게) + 꼬리표(작게)
    const tagS = fs, nameS = ctx.fs(fs * 1.12);
    const bandLabel = (name, tag, side, upper) => {
      if (!name && !tag) return false;
      const nw = name ? ctx.measure(name, { size: nameS, cls: 'viz-in-label' }) : 0;
      const tw = tag ? ctx.measure(tag, { size: tagS, cls: 'viz-tick' }) : 0;
      const need = Math.max(nw, tw) + fs * 1.2, blockH = (name ? nameS * 1.25 : 0) + (tag ? tagS * 1.3 : 0);
      let best = null;
      for (let k = 0; k <= 20; k++) {
        const f = side < 0 ? k / 40 : 1 - k / 40;
        const xa = side < 0 ? x0 + (x1 - x0) * f : x0 + (x1 - x0) * f - need;
        const xb = xa + need;
        if (xa < x0 || xb > x1) continue;
        let topY = -Infinity, botY = Infinity;
        for (let x = xa; x <= xb; x += 3) {
          const a = upper ? topAt(x) : midAt(x), b2 = upper ? midAt(x) : y0;
          topY = Math.max(topY, a); botY = Math.min(botY, b2);
        }
        const room = botY - topY;
        const box = { x: xa, y: topY + (room - blockH) / 2, w: need, h: blockH };
        if (room >= blockH + fs * 0.5 && !hitsPin(box)) { best = { xa, yc: topY + room / 2, room }; break; }
      }
      if (!best) return tag && name ? bandLabel(name, '', side, upper) || bandLabel('', tag, side, upper) : false;
      const tx = side < 0 ? best.xa + fs * 0.6 : best.xa + need - fs * 0.6, an = side < 0 ? 'start' : 'end';
      const ytop = best.yc - blockH / 2;
      if (name) ctx.text(lateG, name, { x: tx, y: ytop + nameS * 0.62, size: nameS, cls: 'viz-label', anchor: an, weight: 600, keep: false });
      if (tag) { const tt = ctx.text(lateG, tag, { x: tx, y: ytop + (name ? nameS * 1.25 : 0) + tagS * 0.62, size: tagS, cls: 'viz-tick', anchor: an, keep: false }); tt.style.opacity = '1'; }
      return true;
    };
    bandLabel(d.biasText === undefined ? '단순해서 생기는 오차' : d.biasText, d.biasTag === undefined ? '편향² · bias²' : d.biasTag, -1, false);
    bandLabel(d.varText === undefined ? '예민해서 생기는 오차' : d.varText, d.varTag === undefined ? '분산 · variance' : d.varTag, 1, true);

    // 합 곡선 이름: 곡선 위 빈 곳(핀을 피함). 오른쪽에서 왼쪽으로 찾음
    {
      const name = d.totalText === undefined ? '전체 오차 = 두 오차의 합' : d.totalText;
      const tag = d.totalTag === undefined ? 'total error' : d.totalTag;
      const nw = Math.max(name ? ctx.measure(name, { size: nameS, cls: 'viz-label' }) : 0, tag ? ctx.measure(tag, { size: tagS, cls: 'viz-tick' }) : 0);
      const blockH = (name ? nameS * 1.25 : 0) + (tag ? tagS * 1.3 : 0);
      for (let k = 0; k <= 24; k++) {
        const xb = x1 - ((x1 - x0) * k) / 40, xa = xb - nw;
        if (xa < x0) break;
        let top = y0;
        for (let x = xa; x <= xb; x += 3) top = Math.min(top, topAt(x));
        const by = top - fs * 0.6 - blockH;
        if (by < y1 || hitsPin({ x: xa - fs * 0.5, y: by, w: nw + fs, h: blockH })) continue;
        if (name) ctx.text(lateG, name, { x: xb, y: by + nameS * 0.62, size: nameS, cls: 'viz-label is-focus', anchor: 'end', weight: 600, keep: false });
        if (tag) ctx.text(lateG, tag, { x: xb, y: by + (name ? nameS * 1.25 : 0) + tagS * 0.62, size: tagS, cls: 'viz-tick', anchor: 'end', keep: false });
        break;
      }
    }

    // 세로 눈금(왼쪽), 세로 축 이름(위), 바닥선
    ty.values.forEach((v) => { if (v <= Math.max(ty.hi, tmax)) ctx.text(lateG, fy(v), { x: x0 - fs * 0.6, y: Y(v), size: fs, cls: 'viz-tick', anchor: 'end', keep: false }); });
    if (d.yLabel) ctx.text(lateG, d.yLabel, { x: 0, y: fs * 0.6, size: fs, cls: 'viz-label', maxW: W * 0.4, keep: false });
    ctx.el('line', { class: 'viz-axis', x1: x0, y1: y0, x2: x1, y2: y0 }, lateG);
    // 단계 눈금: 넘치면 건너뜀, 강조 단계는 진하게
    const order = rows.map((_, i) => i).sort((a, b) => (a === fi ? -1 : b === fi ? 1 : a - b));
    const placed = [];
    order.forEach((i) => {
      const s2 = rows[i].label, w2 = ctx.measure(s2, { size: fs, cls: 'viz-tick' });
      const left = ctx.clamp(X(i) - w2 / 2, x0 - fs * 0.4, x1 - w2);
      if (placed.some((p) => left < p[1] + fs * 0.6 && left + w2 > p[0] - fs * 0.6)) return;
      placed.push([left, left + w2]);
      ctx.text(lateG, s2, { x: left, y: y0 + tickH * 0.55, size: fs, cls: i === fi ? 'viz-label is-focus' : 'viz-tick', weight: i === fi ? 700 : null, keep: false });
    });
    // 아래 줄: ← 덜 맞춤 · 복잡도 · 지나치게 맞춤 →
    const zy = y0 + tickH + zoneH * 0.5;
    const under = d.underText === undefined ? '← 단순: 덜 맞춤 underfit' : d.underText;
    const over = d.overText === undefined ? '복잡: 지나치게 맞춤 overfit →' : d.overText;
    const uw = under ? ctx.measure(under, { size: fs, cls: 'viz-label' }) : 0;
    const ow = over ? ctx.measure(over, { size: fs, cls: 'viz-label' }) : 0;
    const xn = `${xName}`;
    const xnw = ctx.measure(xn, { size: fs, cls: 'viz-label' });
    const half = (x1 - x0) / 2;
    if (under) ctx.text(lateG, under, { x: x0, y: zy, size: fs, cls: 'viz-label', maxW: half - fs, keep: false });
    if (over) ctx.text(lateG, over, { x: x1, y: zy, size: fs, cls: 'viz-label', anchor: 'end', maxW: half - fs, keep: false });
    if (uw + ow + xnw + fs * 4 < x1 - x0) ctx.text(lateG, xn, { x: (x0 + x1) / 2, y: zy, size: fs, cls: 'viz-tick', anchor: 'middle', keep: false });

    // 등장: 두 면 → 선 → 마디 → 강조 줄기·받침 → 글자
    const a1 = ctx.enter([areaB, areaV], { kind: 'fade', delay: 40, stagger: 120, duration: 360 });
    const a2 = ctx.enter([bline, tline], { kind: 'draw', delay: a1 * 0.6, duration: 560 });
    ctx.enter(gNode, { kind: 'fade', delay: a2 * 0.8, duration: 260 });
    ctx.enter([ring, pin].filter(Boolean), { kind: 'fade', delay: a2 - 120, dy: -6, duration: 340 });
    ctx.enter(lateG, { kind: 'fade', delay: 160, duration: 320 });
  }
});
