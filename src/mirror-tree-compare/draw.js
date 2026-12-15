/* 거울 나무 비교: 가운데 옅은 줄기 캡슐에 항목 이름을 세로로 쌓고, 항목마다 왼쪽 편 값과 오른쪽 편 값이
   줄기 양옆으로 뻗는 가는 캡슐 가지 길이(두 편 같은 눈금). 가지 끝은 흰 고리 마디, 값은 마디 바깥에 작게.
   각 줄에서 긴 쪽 마디만 심을 채워 어느 편이 큰지 바로 읽힘.
   두 편 차이가 가장 큰 항목 하나는 줄을 1.9배로 펼쳐 긴 쪽 가지를 강조 면으로 칠하고,
   반대편 값 길이에 가는 금을 그어 그 너머(차이 구간) 안에 차이 값. 킷 v1.4 */
VIZ.define({
  schema: { rows: { min: 1, max: 10, row: { label: 'text', left: 'num?', right: 'num?' } } },
  fields: { leftName: 'text?', rightName: 'text?', focusSub: 'text?' },
  draw(ctx, d) {
    const { W, H } = ctx;
    if (W < 200 || H < 120) return ctx.empty('그릴 자리가 너무 좁음');
    const fs = ctx.fs(16), ts = ctx.fs(14), hs = ctx.fs(17);
    const unit = d.unit === undefined || d.unit === null ? '' : String(d.unit);
    const num = (v) => (typeof v === 'number' && isFinite(v) && v > 0 ? v : 0);
    const rows = d.rows.map((r) => ({ label: String(r.label), a: num(r.left), b: num(r.right) }));
    const n = rows.length;
    const vmax = Math.max(0, ...rows.map((r) => Math.max(r.a, r.b)));
    if (!(vmax > 0)) return ctx.empty('두 편 값이 모두 0이거나 없음');
    const nameA = d.leftName ? String(d.leftName) : '왼쪽', nameB = d.rightName ? String(d.rightName) : '오른쪽';

    // 강조 항목: focus(이름 | 순서 번호), 없으면 두 편 차이가 가장 큰 항목
    let fi = -1;
    const fsel = d.focus;
    if (typeof fsel === 'number' && Number.isInteger(fsel) && fsel >= 0 && fsel < n) fi = fsel;
    else if (typeof fsel === 'string') fi = rows.findIndex((r) => r.label === fsel);
    if (fi < 0) rows.forEach((r, i) => { if (fi < 0 || Math.abs(r.a - r.b) > Math.abs(rows[fi].a - rows[fi].b)) fi = i; });

    // 가로: 가운데 줄기 폭 = 가장 긴 이름(판 폭 30% 이하), 양옆 가지 자리, 끝에 마디와 값 글자 자리
    const lst = { size: fs, cls: 'viz-label', weight: 650 };
    const trunkW = ctx.clamp(Math.max(...rows.map((r) => ctx.measure(r.label, lst))) + fs * 1.6, fs * 5, W * 0.3);
    const cx = W / 2, tx0 = cx - trunkW / 2, tx1 = cx + trunkW / 2;
    const fmtV = (v) => ctx.fmt(v, { unit: false, digits: Number.isInteger(v) ? 0 : 1 }) + unit;
    const valW = Math.max(...rows.map((r) => Math.max(ctx.measure(fmtV(r.a), { size: ts, cls: 'viz-value', weight: 700 }), ctx.measure(fmtV(r.b), { size: ts, cls: 'viz-value', weight: 700 }))));

    // 세로: 머리 줄(두 편 이름), 강조 줄은 보통 줄의 1.9배, 판 높이를 다 씀
    const headH = hs * 2;
    const more = ctx.moreText('rows');
    const footH = more ? ts * 1.5 : 0;
    const bodyH = H - headH - footH;
    const K = 2;
    let rh = n > 1 ? bodyH / (n - 1 + K) : 0;
    let fh = n > 1 ? rh * K : bodyH;
    if (n > 1 && rh > fs * 5) { rh = fs * 5; fh = rh * K; }
    if (n === 1) fh = Math.min(bodyH, fs * 8);
    const used = fh + rh * (n - 1);
    const y0 = headH + Math.max(0, (bodyH - used) / 2);

    const capH = ctx.clamp(rh * 0.07, 3, 4.5);
    const nodeR = ctx.clamp(rh * 0.11, 4.5, 7);
    const arm = Math.max(10, tx0 - valW - ts * 0.5 - nodeR - 2);
    const len = (v) => arm * ctx.div(v, vmax);

    // 가운데 줄기: 옅은 톤 + 가는 테 캡슐
    const pad = Math.min(10, rh * 0.15);
    const trunk = ctx.el('rect', { class: 'viz-cap', x: tx0, y: y0 - pad, width: trunkW, height: used + pad * 2, rx: Math.min(18, trunkW / 2) });

    // 두 편 이름: 줄기 양옆 위
    const heads = [
      ctx.text(ctx.svg, nameA, { x: tx0 - fs * 0.6, y: hs * 0.8, size: hs, cls: 'viz-label is-focus', anchor: 'end', weight: 700, maxW: tx0 - fs * 0.6, keep: false }),
      ctx.text(ctx.svg, nameB, { x: tx1 + fs * 0.6, y: hs * 0.8, size: hs, cls: 'viz-label is-focus', anchor: 'start', weight: 700, maxW: W - tx1 - fs * 0.6, keep: false })
    ];

    const capsL = [], capsR = [], nodes = [], texts = [];
    let face = null, res = null, tick = null;
    let y = y0;
    rows.forEach((r, i) => {
      const isF = i === fi;
      const h = isF ? fh : rh;
      const yc = y + h / 2;
      texts.push(ctx.text(ctx.svg, r.label, { x: cx, y: yc, size: fs, cls: isF ? 'viz-label is-focus' : 'viz-label', anchor: 'middle', weight: isF ? 750 : 550, maxW: trunkW - fs * 0.6, keep: false }));
      const big = Math.max(r.a, r.b), small = Math.min(r.a, r.b);
      [[r.a, -1, tx0], [r.b, 1, tx1]].forEach(([v, side, x0]) => {
        const L = len(v);
        const longer = v === big && r.a !== r.b;
        const ex = x0 + side * L;
        if (isF && longer) {
          // 강조 가지: 줄을 펼친 높이 안 면. 줄기 쪽은 줄기에 붙고 끝은 둥긂
          const fH = Math.max(Math.min(h * 0.64, fs * 5.6), Math.min(h * 0.86, fs * 3));
          const bx = side > 0 ? x0 : ex, rect = { x: bx, y: yc - fH / 2, w: Math.max(L, 2), h: fH, r: Math.min(14, fH / 2) };
          face = ctx.focusFill(ctx.svg, rect, { dir: 'x' });
          // 반대편 값 자리 금: 그 너머가 차이 구간
          const sx = x0 + side * len(small);
          if (small > 0) tick = ctx.el('line', { class: 'viz-on-line', x1: sx, y1: rect.y + 6, x2: sx, y2: rect.y + fH - 6 });
          const gap = big - small;
          const lab = d.focusSub ? String(d.focusSub) : (side > 0 ? nameB : nameA), sub = d.focusSub ? undefined : `${side > 0 ? nameA : nameB}보다`;
          const ins = 6;
          const gx0 = side > 0 ? sx + ins : ex + ins, gx1 = side > 0 ? ex - ins : sx - ins;
          const gbox = { x: gx0, y: rect.y + ins, w: Math.max(0, gx1 - gx0), h: fH - ins * 2 };
          const fbox = { x: rect.x + ins, y: rect.y + ins, w: rect.w - ins * 2, h: fH - ins * 2 };
          const b = { value: gap, digits: Number.isInteger(gap) ? 0 : 1, unit, on: face, out: 'none', sign: true, kind: 'diagram' };
          // 차이 구간 안 → 가지 면 전체 → 숫자만 차례로 시도. 안 들어간 시도는 지움
          const tries = [
            { box: gbox, label: lab, sub, align: 'side', labelMaxW: Math.max(60, gbox.w * 0.45), min: ctx.fs(34), shrink: false },
            { box: gbox, min: ctx.fs(24) },
            { box: fbox, label: lab, sub, align: 'side', labelMaxW: Math.max(60, fbox.w * 0.45), min: ctx.fs(28), shrink: false },
            { box: fbox, min: ctx.fs(16) }
          ];
          for (const t of tries) {
            if (res && res.g) res.g.remove();
            res = ctx.numberIn(ctx.svg, { ...b, ...t });
            if (res.inside) break;
          }
          texts.push(ctx.text(ctx.svg, fmtV(v), { x: ex + side * ts * 0.5, y: yc, size: ts, cls: 'viz-value is-focus', weight: 700, anchor: side > 0 ? 'start' : 'end', keep: false }));
          return;
        }
        if (L > 0) {
          // 보통 가지: 남색 선, 긴 쪽은 짙게
          const c = ctx.el('line', { class: `viz-pipe ${longer || isF ? 'r1' : 'r3'}`, x1: x0, y1: yc, x2: ex, y2: yc });
          c.style.strokeWidth = `${capH}px`; c.style.strokeLinecap = 'butt';
          (side > 0 ? capsR : capsL).push(c);
        }
        // 가지 끝 마디: 긴 쪽만 심을 채움
        const nd = ctx.el('g');
        const nx = x0 + side * Math.max(L, nodeR);
        ctx.el('circle', { class: 'viz-node', cx: nx, cy: yc, r: nodeR }, nd);
        if (longer || isF) ctx.el('circle', { class: 'viz-core', cx: nx, cy: yc, r: nodeR * 0.42 }, nd);
        nodes.push(nd);
        texts.push(ctx.text(ctx.svg, fmtV(v), { x: nx + side * (nodeR + ts * 0.45), y: yc, size: ts, cls: isF ? 'viz-value is-focus' : 'viz-value', weight: longer || isF ? 700 : 450, anchor: side > 0 ? 'start' : 'end', keep: false }));
      });
      y += h;
    });

    if (more) texts.push(ctx.text(ctx.svg, more, { x: W, y: H - ts * 0.6, size: ts, cls: 'viz-tick', anchor: 'end', keep: false }));

    // 겹 순서: 줄기 → 가지 → 강조 면 → 금 → 숫자 → 마디 → 글자
    const svg = ctx.svg;
    [trunk].concat(capsL, capsR, [face, tick, res && res.g], nodes, heads, texts).forEach((el) => { if (el) svg.appendChild(el); });

    ctx.enter(trunk, { kind: 'fade', delay: 0, duration: 380 });
    const tf = ctx.enter(face, { kind: 'fade', delay: 80, duration: 520 });
    ctx.enter([tick, res && res.g], { kind: 'fade', dy: 6, delay: Math.max(0, tf - 150), duration: 420 });
    ctx.enter(capsR, { kind: 'grow', axis: 'x', delay: 160, stagger: 50, duration: 460 });
    ctx.enter(capsL, { kind: 'fade', dx: -10, delay: 160, stagger: 50, duration: 460 });
    ctx.enter(nodes, { kind: 'fade', delay: 380, stagger: 25, duration: 320 });
    ctx.enter(heads.concat(texts), { kind: 'fade', delay: 260, duration: 420 });
  }
});
