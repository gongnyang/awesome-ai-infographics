/* 학습·검증 손실 곡선(정밀 표식): 두 선이 같이 내려가다 검증 손실이 바닥을 찍고 다시 오름.
   바닥 회차에서 강조 줄기가 위로 올라가 깃발처럼 오른쪽으로 펼친 작은 받침 면 안에 그 회차, 바닥에서 회차 눈금까지는 가는 점선.
   바닥 뒤로 두 선 사이 벌어지는 틈은 옅은 톤 + 가는 테. 선 끝에 이름·값, 영어 용어는 작은 꼬리표. 킷 v1.4 */
VIZ.define({
  schema: { rows: { min: 3, max: 300, row: { train: 'num', val: 'num' } } },
  fields: { trainName: 'text?', valName: 'text?', trainTag: 'text?', valTag: 'text?', bestLabel: 'text?', bestSub: 'text?', gapLabel: 'text?', gapTag: 'text?', axisLabel: 'text?' },
  draw(ctx, d) {
    const { W, H } = ctx;
    if (W < 160 || H < 120) return ctx.empty('그릴 자리가 너무 좁음');
    const rows = d.rows, n = rows.length;
    const fs = ctx.fs(15), ls = ctx.fs(16), ts = ctx.fs(14);
    const name = (r, i) => (r.label === undefined || r.label === null || r.label === '' ? String(i + 1) : String(r.label));
    const bi = ctx.focus(rows, undefined, { by: 'val', fallback: 'min' });
    if (bi < 0) return ctx.empty('검증 손실 값이 없음');

    // 선 끝 이름표 자리(오른쪽)
    const valName = d.valName !== undefined ? d.valName : '검증 손실';
    const trainName = d.trainName !== undefined ? d.trainName : '학습 손실';
    const valTag = d.valTag !== undefined ? d.valTag : 'validation loss';
    const trainTag = d.trainTag !== undefined ? d.trainTag : 'training loss';
    const v2 = (v) => ctx.fmt(v, { unit: false, digits: 2 });
    const endTxt = [`${valName} ${v2(rows[n - 1].val)}`, `${trainName} ${v2(rows[n - 1].train)}`];
    const lw = Math.min(W * 0.3, Math.max(...endTxt.map((s) => ctx.measure(s, { size: ls, cls: 'viz-label', weight: 600 })),
      ctx.measure(valTag, { size: ts, cls: 'viz-tick' }), ctx.measure(trainTag, { size: ts, cls: 'viz-tick' })));
    const xL = fs * 0.4, xR = W - lw - fs * 1.2;
    const top = fs * 0.6, bot = H - fs * 2.4;
    const x = ctx.point(n, [xL, xR]);
    const all = rows.flatMap((r) => [r.train, r.val]);
    const [lo0, hi0] = ctx.extent(all, { zero: true });
    const y = ctx.linear([Math.min(0, lo0), hi0 * 1.04], [bot, top]);
    const PT = rows.map((r, i) => [x(i), y(r.train)]), PV = rows.map((r, i) => [x(i), y(r.val)]);
    const pts = (P) => P.map((q) => q.join(',')).join(' ');
    // 검증 선 높이(x 사이 보간)
    const valAt = (xx) => {
      if (n === 1) return PV[0][1];
      const t = ctx.clamp((xx - xL) / ctx.div(xR - xL, n - 1, 1), 0, n - 1), i = Math.min(n - 2, Math.floor(t)), f = t - i;
      return PV[i][1] + (PV[i + 1][1] - PV[i][1]) * f;
    };

    // 바닥 뒤 벌어지는 틈(옅은 면)
    const late = [];
    let gapFace = null;
    if (bi < n - 1) {
      const dd = `M${PV.slice(bi).map((q) => q.join(',')).join(' L')} L${PT.slice(bi).reverse().map((q) => q.join(',')).join(' L')} Z`;
      gapFace = ctx.el('path', { class: 'viz-cap', d: dd });
    }

    // 강조: 바닥 점에서 위로 줄기, 위 끝에서 오른쪽(자리 없으면 왼쪽)으로 펼친 깃발 받침. 받침 아랫변은 검증 선보다 위
    const xb = x(bi), yb = PV[bi][1];
    const bestLabel = d.bestLabel !== undefined ? d.bestLabel : '검증 손실 최저';
    const bestSub = d.bestSub !== undefined ? d.bestSub : '여기서 멈춤 · early stopping';
    const lsz = ctx.fs(parseFloat(ctx.css('--num-label-size')) || 24), ssz = ctx.fs(Math.max(14, lsz * 0.75));
    const labW = Math.max(bestLabel ? ctx.measure(bestLabel, { size: lsz, cls: 'viz-in-name' }) : 0, bestSub ? ctx.measure(bestSub, { size: ssz, cls: 'viz-in-sub' }) : 0);
    const stW = ctx.clamp(fs * 0.9, 10, 15);
    const bw = Math.min(Math.max(labW / 0.5 + fs, fs * 14), (xR - xL) * 0.72);
    const right = xb + bw * 0.76 <= xR + fs * 0.5;
    // 줄기는 받침 왼쪽에서 4분의 1쯤(테마 칠이 왼쪽 끝에서 가장 어두워 줄기가 묻히지 않게)
    const x0 = right ? Math.max(xL, xb - bw * 0.24) : Math.max(xL, xb + stW / 2 - bw), x1 = x0 + bw;
    const gap = ctx.clamp(fs * 0.8, 8, 14);
    let edgeTop = Infinity;
    for (let k = 0; k <= 24; k += 1) edgeTop = Math.min(edgeTop, valAt(x0 + (x1 - x0) * k / 24) - gap);
    const fh = Math.min(edgeTop - top, lsz * 1.3 + ssz * 1.45 + fs * 1.6);
    const lineT = ctx.el('polyline', { class: 'viz-pipe r2', points: pts(PT) });
    lineT.style.strokeWidth = '2px';
    const lineV = ctx.el('polyline', { class: 'viz-line', points: pts(PV) });
    lineV.style.fill = 'none'; lineV.style.strokeWidth = '2.5px';
    // 바닥 회차 표시: 바닥 점에서 눈금 줄까지 가는 점선
    const drop = ctx.el('line', { class: 'viz-pipe r3 is-dash', x1: xb, x2: xb, y1: yb + stW * 0.6, y2: bot + fs * 0.2 });
    drop.style.strokeWidth = '1px';
    late.push(drop);
    let face = null, plinth = null;
    if (fh >= fs * 3) {
      // 받침은 바닥과 꼭대기 사이 위쪽에 띄움(줄기가 보이게)
      const pBot = Math.max(top + fh, edgeTop - (edgeTop - top - fh) * 0.55);
      plinth = { x: x0, y: pBot - fh, w: bw, h: fh };
      const stem = { x: xb - stW / 2, y: pBot - 2, w: stW, h: yb + stW / 2 - (pBot - 2) };
      face = ctx.focusFill(ctx.svg, { stem, plinth, side: 'top', r: 14, fillet: 10 }, { dir: 'x' });
      ctx.el('circle', { class: 'viz-on-dot', cx: xb, cy: yb, r: stW * 0.26 }, face);
    } else {
      const dot = ctx.el('circle', { class: 'viz-dot', cx: xb, cy: yb, r: 5 });
      late.push(dot);
    }

    // 선 끝 이름표: 이름+값 한 줄, 영어 꼬리표 한 줄. 겹치면 위아래로 밀어 냄
    const tagH = ts * 1.25, blockH = ls * 1.3 + tagH;
    const ends = [
      { y: PV[n - 1][1], t: endTxt[0], tag: valTag, cls: 'viz-label', h: blockH },
      { y: PT[n - 1][1], t: endTxt[1], tag: trainTag, cls: 'viz-label', h: blockH }
    ];
    ctx.dodge(ends, { lo: 0, hi: bot + fs, gap: 4 });
    const placed = [];
    ends.forEach((e) => {
      const g = ctx.el('g');
      ctx.text(g, e.t, { x: xR + fs * 0.7, y: e.y - tagH / 2 + 1, size: ls, cls: e.cls, weight: 600, maxW: lw + fs * 0.4 });
      if (e.tag) ctx.text(g, e.tag, { x: xR + fs * 0.7, y: e.y + ls * 0.65, size: ts, cls: 'viz-tick', maxW: lw + fs * 0.4 });
      late.push(g); placed.push(g);
    });

    // 틈 이름: 틈이 가장 넓은 오른쪽 끝 가까이, 선 사이에
    const gapLabel = d.gapLabel !== undefined ? d.gapLabel : '벌어지는 틈';
    const gapTag = d.gapTag !== undefined ? d.gapTag : '과적합 overfitting';
    if (gapFace && gapLabel) {
      const gw = Math.max(ctx.measure(gapLabel, { size: ls, cls: 'viz-in-label', weight: 600 }), ctx.measure(gapTag, { size: ts, cls: 'viz-in-label' }));
      const gx1 = xR - fs * 0.6, gx0 = gx1 - gw;
      if (gx0 > x1 + fs * 0.5 || !right || (plinth && gx0 > x0 && valAt(gx0) > plinth.y + plinth.h + fs)) {
        const yTopIn = Math.max(valAt(gx0), valAt(gx1)), yBotIn = Math.min(PT[n - 1][1], PT[Math.max(bi, Math.round((gx0 - xL) / ctx.div(xR - xL, n - 1, 1)))][1]);
        if (yBotIn - yTopIn >= ls * 1.3 + tagH + fs * 0.8) {
          const cy = (yTopIn + yBotIn) / 2, g = ctx.el('g');
          ctx.text(g, gapLabel, { x: gx1, y: cy - tagH / 2, size: ls, cls: 'viz-label', anchor: 'end', weight: 600 });
          if (gapTag) ctx.text(g, gapTag, { x: gx1, y: cy + ls * 0.6, size: ts, cls: 'viz-tick', anchor: 'end' });
          late.push(g);
        }
      }
    }

    // 회차 눈금: 이름 하나는 축 이름, 나머지는 보기 좋은 간격
    const axisLabel = d.axisLabel !== undefined ? d.axisLabel : '회차 epoch';
    const ty = H - fs * 0.8, ticks = [];
    const aw = axisLabel ? ctx.measure(axisLabel, { size: fs, cls: 'viz-tick' }) : 0;
    if (axisLabel) ticks.push(ctx.text(ctx.svg, axisLabel, { x: xL, y: ty, size: fs, cls: 'viz-tick' }));
    const every = Math.max(1, Math.round(ctx.niceStep(n, ctx.clamp(Math.floor((xR - xL) / (fs * 5)), 2, 8))));
    const used = [[xL - 2, xL + aw + fs]];
    const order = [bi, ...rows.map((_, i) => n - 1 - i).filter((i) => i !== bi)];
    for (const i of order) {
      if ((i + 1) % every && i !== n - 1 && i !== bi) continue;
      const s = name(rows[i], i), w = ctx.measure(s, { size: fs, cls: 'viz-tick' }), a = x(i) - w / 2, b = x(i) + w / 2;
      if (used.some((u) => a < u[1] + fs * 0.8 && b > u[0] - fs * 0.8)) continue;
      used.push([a, b]);
      ticks.push(ctx.text(ctx.svg, s, { x: x(i), y: ty, size: fs, cls: i === bi ? 'viz-label is-focus' : 'viz-tick', weight: i === bi ? 700 : null, anchor: 'middle' }));
    }

    // 강조 숫자: 바닥 회차
    let num = null;
    if (face) {
      const bl = rows[bi].label, v = typeof bl === 'number' ? bl : (bl !== undefined && bl !== null && isFinite(Number(bl)) && String(bl).trim() !== '' ? Number(bl) : String(name(rows[bi], bi)));
      const opt = { box: face.vizPlinth, value: v, unit: typeof v === 'number' ? '회차' : '', digits: 0, align: 'side', on: face, out: 'none', kind: 'diagram', shrink: true, labelMaxW: face.vizPlinth.w * 0.52 };
      // 옆 배치는 이름 높이를 재지 않으므로 받침 높이에 맞춰 딸린 글·이름을 미리 뺌
      const pn = ctx.clamp(Math.min(face.vizPlinth.w, face.vizPlinth.h) * 0.09, 10, 34), ph = face.vizPlinth.h;
      num = ctx.numberIn(ctx.svg, { ...opt, label: bestLabel && ph >= lsz * 1.3 + pn * 1.6 ? bestLabel : undefined, sub: bestSub && ph >= lsz * 1.3 + ssz * 1.45 + pn * 1.6 ? bestSub : undefined });
      if (!num.g) num = ctx.numberIn(ctx.svg, { ...opt, min: ctx.fs(20) });
    }

    const t1 = ctx.enter([lineT, lineV], { kind: 'draw', delay: 80, duration: 800 });
    ctx.enter(gapFace, { kind: 'fade', delay: t1 - 300, duration: 400 });
    const t2 = face ? ctx.enter(face, { kind: 'fade', delay: t1 - 200, dy: -6, duration: 380 }) : t1;
    ctx.enter(num && num.g, { kind: 'fade', delay: t2 - 150, duration: 320 });
    ctx.enter([...late, ...ticks], { kind: 'fade', delay: t1 - 100, duration: 360 });
  }
});
