/* 공용 띠(버스) 구성도(정밀 표식). 위 구성 요소(흰 면 + 가는 테 상자, viz-box)가 남색 선(viz-pipe, 굵기 = 하루 양)으로
   판 폭 전체의 띠에 꽂히고, 띠에서 아래 시스템으로 반영됨. 상자 폭도 하루 양, 점선은 예외 때만 쓰는 연결.
   기본은 띠 자체가 강조 표식: 판 높이 30% 안팎으로 줄이고 그 안에 지나가는 양의 합. 선이 띠에 닿는 곳에 이음 점.
   focus가 상자 이름이면 그 상자가 강조 표식(안에 그 양)이고, 띠는 옅은 캡슐(viz-cap), 그 상자와 띠를 잇는 선만 강조 그라디언트. 킷 v1.4 */
VIZ.define({
  schema: {
    top: { min: 1, max: 6, row: { name: 'text', link: 'text?', label: 'text?', value: 'num+?' } },
    bottom: { min: 0, max: 4, row: { name: 'text', label: 'text?', value: 'num+?' } }
  },
  fields: { spine: 'text?', spineSub: 'text?' },
  draw(ctx, d) {
    const { W, H } = ctx;
    if (W < 120 || H < 120) return ctx.empty('그릴 자리가 너무 좁음');
    const fs = ctx.fs(16), ts = ctx.fs(14), vs = ctx.fs(15);
    const unit = d.unit === undefined ? '건' : String(d.unit);
    const spineName = d.spine ? String(d.spine) : '공용 데이터 띠';
    const num = (v) => (Number.isFinite(v) && v > 0 ? v : 0);
    const ups = d.top.map((r) => ({ side: 'up', label: String(r.name), dashed: /^(dash|dashed|점선|예외)/i.test(String(r.link || '')), tag: r.label ? String(r.label) : '', v: num(r.value) }));
    const downs = d.bottom.map((r) => ({ side: 'down', label: String(r.name), dashed: false, tag: r.label ? String(r.label) : '', v: num(r.value) }));
    if (!ups.length) return ctx.empty('띠에 붙을 구성 요소가 없음');
    const all = [...ups, ...downs];
    const inSum = ups.reduce((a, o) => a + o.v, 0);

    // 강조: focus가 상자 이름이면 그 상자, 아니면 띠
    const pick = d.focus === undefined || d.focus === null ? null : all.find((o) => o.label === String(d.focus)) || null;
    const spineFocus = !pick;

    // 세로 나누기: 위 상자 · 선 · 띠 · 선 · 아래 상자. 상자를 강조하면 상자를 조금 높여 숫자 자리를 냄
    const hasDown = downs.length > 0;
    const pad = ctx.clamp(W * 0.014, 10, 16);
    // 상자 높이: 이름 한 줄 + 양 한 줄이 위아래 여백 안에 겹치지 않고 드는 높이 이상
    const boxMin = Math.max(fs * 3.6, pad * 2 + fs * 1.3 + vs * 1.7);
    const boxH = ctx.clamp(H * (spineFocus ? 0.155 : 0.2), boxMin, Math.max(boxMin, H * (spineFocus ? 0.2 : 0.26)));
    const spineH = ctx.clamp(H * (spineFocus ? 0.3 : 0.2), fs * 3.2, H * 0.36);
    const rest = H - boxH * (hasDown ? 2 : 1) - spineH;
    const pipeUp = hasDown ? rest * 0.54 : rest, pipeDn = hasDown ? rest - pipeUp : 0;
    const yUp = 0, ySp = boxH + pipeUp, yDn = ySp + spineH + pipeDn;

    // 가로 나누기: 상자 폭 = 이름이 드는 최소 폭 + 남는 폭을 양에 비례해 나눔
    const gap = ctx.clamp(W * 0.018, 8, 22);
    const nameSt = { size: fs, cls: 'viz-label is-focus', weight: 650 }, valSt = { size: vs, cls: 'viz-value' };
    const lay = (list) => {
      const n = list.length, room = W - gap * (n - 1);
      const need = list.map((o) => Math.min(room / n, Math.max(ctx.measure(o.label, nameSt), ctx.measure(ctx.fmt(o.v, { format: 'compact', unit: false }) + unit, valSt)) + pad * 2));
      const free = Math.max(0, room - need.reduce((a, b) => a + b, 0));
      const tot = list.reduce((a, o) => a + o.v, 0);
      let x = 0;
      list.forEach((o, i) => { o.w = need[i] + free * ctx.div(o.v, tot, 1 / n); o.x = x; x += o.w + gap; });
    };
    lay(ups);
    if (hasDown) lay(downs);

    // 선 굵기: 위·아래 같은 눈금(남색 선, 굵기 = 양)
    const vmax = Math.max(...all.map((o) => o.v), 0);
    const pmax = ctx.clamp(W * 0.014, 6, 12), pmin = 2;
    const pw = (o) => (vmax > 0 ? pmin + (pmax - pmin) * Math.sqrt(o.v / vmax) : pmin);

    const boxes = [], pipes = [], tags = [], joints = [];
    let face = null, res = null, spineG = null;

    // 선: 상자 가운데에서 띠 가장자리까지. 상자 쪽 끝에 이음 고리
    const pipe = (o, y1, y2, toSpineAt) => {
      const w = pw(o), cx = o.x + o.w / 2, g = ctx.el('g');
      o.pl = cx - w / 2; o.pr = cx + w / 2;
      const a = toSpineAt === 'bottom' ? y1 : y1 - 4, b = toSpineAt === 'bottom' ? y2 + 4 : y2;
      const hot = o === pick;
      const ln = ctx.el('line', { class: o.dashed ? 'viz-pipe r2 is-dash' : hot ? 'viz-pipe' : 'viz-pipe r1', x1: cx, y1: a, x2: cx, y2: b }, g);
      ln.style.strokeWidth = (o.dashed ? 2 : w) + 'px';
      ln.style.strokeLinecap = 'butt';
      if (!o.dashed && !hot) ln.style.strokeOpacity = '.85';
      // 강조 상자로 들어오는 선만 그라디언트(띠 → 상자)
      if (hot) ln.style.stroke = ctx.focusStroke(toSpineAt === 'bottom' ? { x1: cx, y1: b, x2: cx, y2: a } : { x1: cx, y1: a, x2: cx, y2: b });
      const ey = toSpineAt === 'bottom' ? y1 : y2;
      if (!hot) {
        const rr = Math.max(4.5, w / 2 + 2.5);
        ctx.el('circle', { class: 'viz-node', cx, cy: ey, r: rr }, g);
        ctx.el('circle', { class: 'viz-core', cx, cy: ey, r: Math.max(1.8, rr * 0.42) }, g);
      }
      pipes.push(g);
      return cx;
    };
    const upX = ups.map((o) => pipe(o, yUp + boxH, ySp, 'bottom'));
    const dnX = downs.map((o) => pipe(o, ySp + spineH, yDn, 'top'));

    // 띠
    const spBox = { x: 0, y: ySp, w: W, h: spineH };
    if (spineFocus) {
      face = ctx.focusFill(ctx.svg, { ...spBox, r: Math.min(spineH / 2, 22) }, { dir: 'x' });
      ups.forEach((o, i) => { if (!o.dashed) joints.push(ctx.el('circle', { class: 'viz-on-dot', cx: upX[i], cy: ySp + 7, r: 3.2 })); });
      downs.forEach((o, i) => joints.push(ctx.el('circle', { class: 'viz-on-dot', cx: dnX[i], cy: ySp + spineH - 7, r: 3.2 })));
    } else {
      spineG = ctx.el('g');
      ctx.el('rect', { class: 'viz-cap', x: 0.5, y: ySp + 0.5, width: W - 1, height: spineH - 1, rx: Math.min(spineH / 2, 22) }, spineG);
      ups.forEach((o, i) => { if (!o.dashed) joints.push(ctx.el('circle', { class: 'viz-core', cx: upX[i], cy: ySp + 7, r: 3 })); });
      downs.forEach((o, i) => joints.push(ctx.el('circle', { class: 'viz-core', cx: dnX[i], cy: ySp + spineH - 7, r: 3 })));
    }

    // 선 이름표: 선 옆 빈 칸(이웃 선까지). 오른쪽이 모자라면 왼쪽, 둘 다 모자라면 뺌. 같은 글이 이어지면 처음 한 번만
    const tagRow = (list, y1, y2) => {
      let prev = '';
      list.forEach((o, i) => {
        if (!o.tag || o.tag === prev) return;
        const lh = ts * 1.2, cls = o.dashed ? 'viz-label' : 'viz-tick', st = { size: ts, cls };
        const roomR = (i + 1 < list.length ? list[i + 1].pl : W) - o.pr - ts * 0.9;
        const roomL = o.pl - (i > 0 ? list[i - 1].pr : 0) - ts * 0.9;
        const fit = (mw) => {
          if (mw < ts * 2) return null;
          const ls = ctx.wrap(o.tag, mw, st, 2);
          return ls.some((l) => /…$/.test(l)) || ls.length * lh > y2 - y1 - 2 ? null : ls;
        };
        let side = 1, ls = fit(roomR);
        if (!ls || (ls.length > 1 && roomL > roomR)) { const l2 = fit(roomL); if (l2 && (!ls || l2.length < ls.length)) { ls = l2; side = -1; } }
        if (!ls) return;
        const mw = Math.max(...ls.map((l) => ctx.measure(l, st))) + 1;
        tags.push(ctx.text(ctx.svg, o.tag, { x: side > 0 ? o.pr + ts * 0.5 : o.pl - ts * 0.5, y: (y1 + y2) / 2, size: ts, cls, anchor: side > 0 ? 'start' : 'end', maxW: mw, lines: 2, lineHeight: 1.2, keep: false }));
        prev = o.tag;
      });
    };
    tagRow(ups, yUp + boxH, ySp);
    tagRow(downs, ySp + spineH, yDn);

    // 상자: 흰 면 + 가는 테, 이름과 양. 강조 상자는 강조 면 + 안에 양
    const drawBox = (o, y) => {
      if (o === pick) {
        const box = { x: o.x, y, w: o.w, h: boxH };
        face = ctx.focusFill(ctx.svg, { ...box, r: 12 }, { dir: 'y' });
        const base = { box, value: ctx.fmt(o.v, { format: 'compact', unit: false }), unit, on: face, out: 'none', align: 'bl', kind: 'diagram' };
        res = ctx.numberIn(ctx.svg, { ...base, label: o.label, min: ctx.fs(24), shrink: false });
        if (!res.g) res = ctx.numberIn(ctx.svg, { ...base, min: ctx.fs(18) });
        if (!res.g) ctx.text(ctx.svg, o.label, { x: o.x + pad, y: y + boxH / 2, size: fs, cls: ctx.onClass(face, o.x, y), weight: 700, maxW: o.w - pad * 2, keep: false });
        return;
      }
      const g = ctx.el('g');
      ctx.el('rect', { class: 'viz-box', x: o.x + 0.5, y: y + 0.5, width: o.w - 1, height: boxH - 1, rx: 10 }, g);
      const mw = o.w - pad * 2, lh = fs * 1.2;
      const val = o.v > 0 ? ctx.fmt(o.v, { format: 'compact', unit: false }) + unit : '';
      const vOk = val && ctx.measure(val, valSt) <= mw;
      const maxL = Math.max(1, Math.min(2, Math.floor((boxH - pad * 1.2 - (vOk ? vs * 1.35 : 0)) / lh)));
      const nl = ctx.wrap(o.label, mw, nameSt, maxL);
      let ty = y + pad + lh * 0.5;
      nl.forEach((s) => { ctx.text(g, s, { x: o.x + pad, y: ty, size: fs, cls: 'viz-label is-focus', weight: 650, keep: false }); ty += lh; });
      if (vOk) ctx.text(g, val, { x: o.x + pad, y: y + boxH - pad - vs * 0.45, size: vs, cls: 'viz-value', keep: false });
      boxes.push(g);
    };
    ups.forEach((o) => drawBox(o, yUp));
    downs.forEach((o) => drawBox(o, yDn));

    const links = ups.filter((o) => !o.dashed).length;
    if (spineFocus) {
      // 띠 안 숫자
      const sub = d.spineSub ? String(d.spineSub) : `상시 연결 ${links}곳에서 들어옴`;
      const inner = { x: spBox.x + 8, y: spBox.y + 6, w: spBox.w - 16, h: spBox.h - 12 };
      const base = { box: inner, value: ctx.fmt(inSum, { format: 'compact', unit: false }), unit, on: face, out: 'none', align: 'bl', kind: 'diagram', min: ctx.fs(28), max: ctx.num(92) };
      res = ctx.numberIn(ctx.svg, { ...base, label: spineName, sub, shrink: false });
      if (!res.g) res = ctx.numberIn(ctx.svg, { ...base, label: spineName, min: ctx.fs(22), shrink: false });
      if (!res.g) res = ctx.numberIn(ctx.svg, { ...base, min: ctx.fs(18) });
    } else {
      // 띠 이름과 합은 띠 안 왼쪽에 보통 글자로
      const sy = ySp + spineH / 2, two = spineH > fs * 3.4, lx = Math.min(spineH / 2, 22) + pad * 0.5;
      ctx.text(spineG, spineName, { x: lx, y: two ? sy - vs * 0.7 : sy, size: ctx.fs(20), cls: 'viz-label is-focus', weight: 700, maxW: W * 0.6, keep: false });
      if (two) ctx.text(spineG, ctx.fmt(inSum, { format: 'compact', unit: false }) + unit, { x: lx, y: sy + fs * 0.9, size: vs, cls: 'viz-value', keep: false });
    }

    // 숨긴 상자 수: 띠 안 오른쪽 아래
    const more = [ctx.moreText('top'), ctx.moreText('bottom')].filter(Boolean);
    if (more.length) {
      const hid = (ctx.more.top || 0) + (ctx.more.bottom || 0);
      const mx = W - Math.min(spineH / 2, 22) - pad * 0.5, my = ySp + spineH - pad - ts * 0.5;
      tags.push(ctx.text(ctx.svg, `외 ${hid}개`, { x: mx, y: my, size: ts, cls: spineFocus ? ctx.onClass(face, mx, my) : 'viz-tick', anchor: 'end', keep: false }));
    }

    const t1 = ctx.enter(spineFocus ? face : spineG, { kind: 'grow', axis: 'x', delay: 80, duration: 650 });
    ctx.enter(res && res.g, { kind: 'fade', dy: 8, delay: t1 - 150, duration: 420 });
    const t2 = ctx.enter(boxes.concat(spineFocus ? [] : [face]), { kind: 'fade', delay: 250, stagger: 60, duration: 400 });
    const t3 = ctx.enter(pipes, { kind: 'grow', axis: 'y', delay: Math.max(t1, t2) - 450, stagger: 50, duration: 420 });
    ctx.enter([...tags, ...joints], { kind: 'fade', delay: t3 - 200, duration: 360 });
  }
});
