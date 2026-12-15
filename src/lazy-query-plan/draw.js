/* 지연 실행(lazy) 계획: 왼쪽은 코드에 적은 단계 순서, 오른쪽은 collect() 때 실제로 도는 계획. 두 쪽 모두 위에서 아래로 단계 마디가
   남색 관으로 이어지고, 관 굵기 = 그 단계가 다음 단계로 넘기는 줄 수(두 쪽 같은 눈금). 왼쪽은 걸러 내기 전까지 굵은 관이 이어지고,
   오른쪽은 걸러 내기가 읽기 안으로 당겨져 첫 단계부터 가는 관. 당겨진 계획 단계 하나만 강조 면 상자로 칠해 넘긴 줄 수를 넣고,
   왼쪽 원래 자리에서 그 상자로 그라디언트 화살이 휨. 뒤 단계는 두 쪽 같은 줄에 맞춤. 영어 연산 이름은 고정폭 꼬리표.
   킷 v1.4(viz-pipe, viz-node, focusStroke, arrowHead, numberIn kind:'diagram') */
VIZ.define({
  schema: {
    written: { min: 2, max: 7, row: { label: 'text', rows: 'num' } },
    plan: { min: 1, max: 5, row: { label: 'text', rows: 'num' } }
  },
  fields: { writtenName: 'text?', writtenTag: 'text?', planName: 'text?', planTag: 'text?', movedText: 'text?', sub: 'text?' },
  draw(ctx, d) {
    const { W, H } = ctx;
    if (W < 200 || H < 140) return ctx.empty('그릴 자리가 너무 좁음');
    const str = (v) => (v === undefined || v === null ? '' : String(v));
    const L = d.written.map((r) => ({ label: str(r.label), tag: str(r.tag), rows: Math.max(0, r.rows), moved: !!r.moved }));
    const R = d.plan.map((r) => ({ label: str(r.label), tag: str(r.tag), rows: Math.max(0, r.rows), focus: !!r.focus }));
    const maxRows = Math.max(...L.map((r) => r.rows), ...R.map((r) => r.rows));
    if (!(maxRows > 0)) return ctx.empty('줄 수가 모두 0');
    let fi = R.findIndex((r) => r.focus);
    if (fi < 0) fi = 0;
    const mi = L.findIndex((r) => r.moved);
    const unit = str(d.unit);
    const rowsText = (v) => ctx.fmt(v, { unit: false, format: v >= 1e4 ? 'compact' : 'integer' }) + (unit ? ' ' + unit : '');
    const small = W < 560 || H < 340;

    const f = ctx.fs(16), ft = ctx.fs(14), fv = ctx.fs(15);
    const mw = (s, size, cls) => (s ? ctx.measure(s, { size, cls }) : 0);
    const gut = ctx.clamp(W * 0.1, 36, 120);
    const colW = (W - gut) / 2;
    const xL = 0, xR = colW + gut;
    const tMax = ctx.clamp(Math.min(W * 0.022, H * 0.04), 8, 20);
    const th = (v) => Math.max(1.5, Math.sqrt(v / maxRows) * tMax * 0.35 + (v / maxRows) * tMax * 0.65);

    // 판 머리: 이름 + 꼬리표(한 줄, 안 들어가면 꼬리표 뺌)
    const gHead = ctx.el('g');
    const head = (x, name, tag) => {
      ctx.text(gHead, name, { x, y: f * 0.7, size: f, cls: 'viz-label is-focus', weight: 700, maxW: colW, keep: false });
      const nw = Math.min(colW, mw(name, f, 'viz-label') * 1.04);
      if (tag && nw + f * 0.5 + mw(tag, ft, 'viz-tick') <= colW) ctx.text(gHead, tag, { x: x + nw + f * 0.5, y: f * 0.72, size: ft, cls: 'viz-tick', keep: false });
    };
    head(xL, str(d.writtenName) || '적은 순서', d.writtenTag === undefined ? '' : str(d.writtenTag));
    head(xR, str(d.planName) || '실제 실행 계획', d.planTag === undefined ? '' : str(d.planTag));
    const y0 = f * 1.9, y1 = H - (small ? 2 : f * 0.4), B = y1 - y0;

    // 단계 줄 높이: 왼쪽 단계 수로 나눔. 마디는 줄 위쪽 이름 줄에
    const nL = L.length, rh = B / nL;
    const yOf = (i) => y0 + rh * i + Math.min(rh * 0.36, f * 1.1);
    const pL = xL + tMax / 2 + 2;
    const tx = (p) => p + tMax / 2 + ctx.clamp(W * 0.014, 8, 16);

    // 단계 글: 이름 + 꼬리표, 그 아래 넘기는 줄 수
    const two = rh >= (f + fv) * 1.75;
    const stepText = (g, x, yc, r, extra) => {
      const room = colW - (x - (x >= xR ? xR : xL));
      const vt = rowsText(r.rows), vw = mw(vt, fv, 'viz-value');
      const nw = Math.min(mw(r.label, f, 'viz-label'), two ? room : room - vw - f * 0.6);
      ctx.text(g, r.label, { x, y: yc, size: f, cls: 'viz-label is-focus', weight: 600, maxW: two ? room : Math.max(f * 2, room - vw - f * 0.6), keep: false });
      const tagW = mw(r.tag, ft, 'viz-tick viz-mono');
      const inlineV = !two;
      const tagFits = r.tag && nw + f * 0.5 + tagW + (inlineV ? f * 0.6 + vw : 0) <= room;
      if (tagFits) ctx.text(g, r.tag, { x: x + nw + f * 0.5, y: yc + 1, size: ft, cls: 'viz-tick viz-mono', keep: false });
      let vEnd = x;
      if (two) {
        const t = ctx.text(g, vt, { x, y: yc + f * 0.62 + fv * 0.72, size: fv, cls: 'viz-value', weight: 650, maxW: room, keep: false });
        vEnd = x + (t.vizW || vw);
        if (extra && vEnd + fv * 0.6 + mw(extra, ft, 'viz-tick') <= x + room) {
          ctx.text(g, extra, { x: vEnd + fv * 0.6, y: yc + f * 0.62 + fv * 0.72, size: ft, cls: 'viz-tick', weight: 600, keep: false });
          vEnd += fv * 0.6 + mw(extra, ft, 'viz-tick');
        }
      } else {
        const vx = x + nw + f * 0.6 + (tagFits ? f * 0.5 + tagW : 0) - (tagFits ? f * 0.6 - f * 0.6 : 0);
        if (vx + vw <= x + room) { ctx.text(g, vt, { x: vx, y: yc, size: fv, cls: 'viz-value', weight: 650, keep: false }); vEnd = vx + vw; } else vEnd = x + nw;
      }
      return vEnd;
    };

    const pipes = [], nodes = [], texts = [];
    const pipe = (x, ya, yb, v) => {
      if (yb - ya < 1) return;
      const p = ctx.el('path', { class: 'viz-pipe r2', d: `M${x},${ya} V${yb}` });
      p.style.strokeWidth = th(v); p.style.strokeLinecap = 'butt';
      ctx.el('title', null, p).textContent = rowsText(v);
      pipes.push(p);
    };
    const node = (x, y) => nodes.push(ctx.el('circle', { class: 'viz-node', cx: x, cy: y, r: small ? 4.5 : 6 }));

    // 왼쪽: 적은 순서
    const mt = d.movedText === undefined ? '앞으로 당김' : str(d.movedText);
    let movedEnd = 0;
    L.forEach((r, i) => {
      const yc = yOf(i);
      pipe(pL, yc, i < nL - 1 ? yOf(i + 1) : Math.min(y1, yc + rh * 0.5), r.rows);
    });
    L.forEach((r, i) => {
      node(pL, yOf(i));
      const g = ctx.el('g');
      const e = stepText(g, tx(pL), yOf(i), r, i === mi ? mt : '');
      if (i === mi) movedEnd = e;
      texts.push(g);
    });

    // 오른쪽: 뒤 단계는 왼쪽 같은 줄에 맞추고, 강조 단계는 앞 단계들이 합쳐진 자리
    const m = R.length;
    const rowIdx = R.map((_, i) => Math.max(0, nL - m + i));
    const pR = xR + tMax / 2 + 2;
    let face = null, num = null, fb = null;
    const cyOf = (i) => yOf(rowIdx[i]);
    {
      const r0 = fi === 0 ? 0 : rowIdx[fi], r1 = fi === 0 ? rowIdx[0] : rowIdx[fi];
      const top = y0 + rh * r0, bot = y0 + rh * (r1 + 1) - (fi === 0 && m > 1 ? rh * 0.1 : 0);
      const hMax = small ? ctx.clamp(Math.min(H * 0.4, rh * 2.4), f * 4, 150) : ctx.clamp(Math.min(H * 0.25, rh * 1.6), f * 4.5, 150);
      const hb = Math.min(bot - top - 4, hMax);
      fb = { x: xR, y: top + (bot - top - hb) / 2, w: colW, h: hb };
    }
    // 강조 상자 아래 → 다음 단계 관
    R.forEach((r, i) => {
      const ya = i === fi ? fb.y + fb.h : cyOf(i);
      const yb = i < m - 1 ? (i + 1 === fi ? fb.y : cyOf(i + 1)) : Math.min(y1, cyOf(i) + rh * 0.5);
      pipe(pR, ya, yb, r.rows);
    });
    R.forEach((r, i) => {
      if (i === fi) return;
      node(pR, cyOf(i));
      const g = ctx.el('g');
      stepText(g, tx(pR), cyOf(i), r, '');
      texts.push(g);
    });

    // 강조 계획 단계
    {
      const r = R[fi];
      face = ctx.focusFill(ctx.svg, { ...fb, r: 14 }, { dir: 'x' });
      const sub = d.sub !== undefined ? str(d.sub) : r.tag;
      const val = ctx.fmt(r.rows, { unit: false, format: r.rows >= 1e4 ? 'compact' : 'integer' });
      const side = !small && fb.w > fb.h * 2;
      const base = { box: fb, value: val, unit: unit ? (side ? unit : ' ' + unit) : '', on: face, out: 'none', kind: 'diagram', align: side ? 'side' : 'bl', labelMaxW: side ? fb.w * 0.42 : undefined };
      const big = Math.max(ctx.fs(24), Math.min(fb.h * (side ? 0.6 : 0.42), 84));
      for (const t of [{ label: r.label, sub, shrink: false, min: big }, { label: r.label, sub, shrink: false, min: Math.min(big, ctx.fs(34)) }, { label: r.label, shrink: false }, { min: ctx.fs(20) }]) {
        num = ctx.numberIn(ctx.svg, { ...base, ...t });
        if (num.g) break;
      }
      ctx.el('title', null, face).textContent = `${r.label} ${rowsText(r.rows)}`;
    }

    // 원래 자리 → 강조 상자로 휘는 화살(강조로 들어오는 선만 그라디언트)
    const gArrow = ctx.el('g');
    if (mi >= 0 && face) {
      const ya = yOf(mi) + (two ? f * 0.62 + fv * 0.72 : 0);
      const xa = Math.min(colW + gut * 0.25, Math.max(movedEnd, tx(pL)) + 8);
      const xb = xR - 3, yb = fb.y + fb.h * 0.5;
      const cx = (xa + xb) / 2;
      const p = ctx.el('path', { class: 'viz-pipe', d: `M${xa},${ya} C${cx},${ya} ${cx},${yb} ${xb - 8},${yb}` }, gArrow);
      p.style.strokeWidth = small ? 1.5 : 2;
      p.style.stroke = ctx.focusStroke({ x1: xa, y1: ya, x2: xb, y2: yb });
      ctx.el('circle', { class: 'viz-node', cx: xa, cy: ya, r: small ? 2.5 : 3.5 }, gArrow);
      ctx.arrowHead(gArrow, { x: xb, y: yb, dir: 'right', size: small ? 7 : 9, cls: 'viz-arrow is-focus', fill: p.style.stroke });
    }

    // 등장: 왼쪽 관·단계 → 강조 상자 → 숫자 → 화살·오른쪽 단계
    const t1 = ctx.enter(pipes, { kind: 'grow', axis: 'y', delay: 40, stagger: 50, duration: 420 });
    ctx.enter([...nodes, ...texts, gHead], { kind: 'fade', delay: 80, stagger: 30, duration: 320 });
    const t2 = ctx.enter(face, { kind: 'grow', axis: 'x', delay: t1 * 0.6, duration: 520 });
    ctx.enter(num && num.g, { kind: 'fade', dy: 8, delay: t2 - 160, duration: 360 });
    ctx.enter(gArrow, { kind: 'fade', delay: t2 - 100, duration: 360 });
  }
});
