/* MCP 호스트·서버 배선(정밀 표식). 왼쪽 호스트는 가는 테 + 옅은 톤 판, 서버마다 붙는 클라이언트는 판 오른쪽 끝의 흰 고리 마디.
   마디에서 오른쪽 서버(흰 면 + 가는 테 상자)까지 남색 케이블이 곧게 나가 작은 플러그로 꽂힘. 케이블 굵기·짙기 = 요청 수,
   서버 오른쪽 작은 고리 = 서버가 내놓는 도구 수. 끊긴(권한 막힌) 서버 하나만 강조 면, 그 케이블은 붉은 가는 점선과 뽑힌 플러그.
   강조 면 안에 돌려보낸 요청 수. 킷 v1.4 */
VIZ.define({
  fields: { host: 'text?' },
  schema: { rows: { min: 1, max: 8, row: { label: 'text', tools: 'num+', requests: 'num+', status: 'text?' } } },
  draw(ctx, d) {
    const { W, H } = ctx;
    const all = d.rows;
    if (!all.length) return ctx.empty('붙은 서버가 없음');
    const fs = ctx.fs(16), ts = ctx.fs(14), vs = ctx.fs(15);
    const unit = d.unit === undefined ? '건' : d.unit;
    const isOk = (r) => !r.status || /^(연결|정상|ok|on|connected)$/i.test(String(r.status).trim());
    const firstBad = all.findIndex((r) => !isOk(r));
    let fi = ctx.focus(all, undefined, { by: 'requests', fallback: firstBad >= 0 ? firstBad : 'max' });
    if (fi < 0) fi = 0;

    // 판 나누기: 호스트 | 케이블 | 서버 열
    const hostW = ctx.clamp(W * (ctx.narrow ? 0.24 : 0.17), fs * 6, 240);
    const sx = W * (ctx.narrow ? 0.5 : 0.52), sw0 = W - sx;
    const gap = ctx.clamp(H * 0.03, 5, 14);
    const hmin = Math.max(fs * 1.8, ts + 12);
    // 강조 서버는 보통 서버 상자의 1.45배 높이까지만(세로로 긴 강조 판 금지)
    const FK = 1.45;

    // 강조 서버는 꼭 넣고, 나머지는 높이가 모자라면 뒤에서부터 뺌(외 n개)
    const others = all.map((r, i) => i).filter((i) => i !== fi);
    const cap = Math.max(0, Math.floor((H - hmin * FK) / (hmin + gap)));
    const shownIdx = others.slice(0, cap);
    const hidden = others.length - shownIdx.length;
    const order = [...shownIdx, fi].sort((a, b) => a - b);
    const toolsOf = (r) => (isFinite(r.tools) ? r.tools : 0);
    const reqOf = (r) => (isFinite(r.requests) ? r.requests : 0);
    const avail = H - (hidden ? ts * 1.6 : 0) - gap * shownIdx.length;
    // 보통 상자 높이: 판을 고르게 채우되 너무 커지지 않게(강조 면 넓이 판의 6분의 1 이하)
    let bh = ctx.clamp(avail / (shownIdx.length + FK), hmin, Math.max(hmin, fs * 5));
    bh = Math.min(bh, Math.max(hmin, (W * H / 6) / (sw0 * FK)));
    const fh = bh * FK;
    const boxes = new Map();
    const usedH = fh + shownIdx.length * (bh + gap);
    let y = Math.max(0, (H - usedH - (hidden ? ts * 1.6 : 0)) / 2);
    order.forEach((i) => {
      const h = i === fi ? fh : bh;
      boxes.set(i, { x: sx, y, w: sw0, h });
      y += h + gap;
    });

    // 케이블 굵기·짙기 = 요청 수
    const rmax = Math.max(...order.map((i) => reqOf(all[i])), 0);
    const cMax = ctx.clamp(hmin * 0.2, 2.5, 8), cMin = 1.2;
    const cw = (v) => cMin + (cMax - cMin) * Math.sqrt(ctx.div(v, rmax, 0));
    const ramp = (v) => 'r' + (1 + Math.min(3, Math.floor((1 - Math.sqrt(ctx.div(v, rmax, 0))) * 4)));

    // 호스트 판: 가는 테 + 옅은 톤
    const late = [];
    const host = ctx.el('rect', { class: 'viz-cap', x: 0.5, y: 0.5, width: hostW - 1, height: H - 1, rx: 16 });
    const hpad = ctx.clamp(hostW * 0.1, 10, 20);
    const nodeR = ctx.clamp(fs * 0.42, 5, 8);
    const hostTxt = [];
    const hn = d.host || '호스트';
    const hnSize = ctx.fs(ctx.narrow ? 17 : 19);
    const textW = hostW - hpad * 2 - nodeR * 2 - 4;
    const hl = ctx.wrap(hn, textW, { size: hnSize, cls: 'viz-label is-focus' }, 2);
    hl.forEach((s, j) => hostTxt.push(ctx.text(ctx.svg, s, { x: hpad, y: hpad + hnSize * (0.6 + 1.25 * j), size: hnSize, cls: 'viz-label is-focus', weight: 700, keep: false })));
    const subY = hpad + hnSize * (0.6 + 1.25 * hl.length) + ts * 0.45;
    const hsub = `호스트 · 클라이언트 ${order.length + hidden}개`;
    const hsubOk = ctx.measure(hsub, { size: ts, cls: 'viz-tick' }) <= textW;
    if (d.host) hostTxt.push(ctx.text(ctx.svg, hsubOk ? hsub : '호스트', { x: hpad, y: subY, size: ts, cls: 'viz-tick', maxW: textW, keep: false }));

    // 케이블, 클라이언트 마디, 플러그
    const cables = [], plugs = [], nodes = [];
    const plugW = ctx.clamp(fs * 0.85, 10, 16), prong = ctx.clamp(fs * 0.4, 5, 8);
    const nx = hostW - hpad * 0.4 - nodeR;
    order.forEach((i) => {
      const r = all[i], b = boxes.get(i), cyy = b.y + b.h / 2;
      const bad = i === fi && !isOk(r);
      const w = cw(reqOf(r));
      const ng = ctx.el('g');
      ctx.el('circle', { class: 'viz-node', cx: nx, cy: cyy, r: nodeR }, ng);
      ctx.el('circle', { class: bad ? 'viz-bad' : 'viz-core', cx: nx, cy: cyy, r: nodeR * 0.42 }, ng);
      nodes.push(ng);
      const plugH = Math.max(w + 6, fs * 0.8);
      const pull = bad ? ctx.clamp((sx - hostW) * 0.14, fs * 1.6, fs * 3.4) : 0;
      const plugX = sx - prong - plugW - pull;
      const x0 = nx + nodeR + 1;
      const c = ctx.el('path', { class: bad ? 'viz-bad is-line' : 'viz-pipe ' + ramp(reqOf(r)), d: `M${x0},${cyy}H${plugX}` });
      c.style.strokeWidth = (bad ? 1.6 : w) + 'px';
      c.style.strokeLinecap = 'butt';
      if (bad) c.style.strokeDasharray = '5 5';
      cables.push(c);
      // 플러그: 작은 몸통 + 핀 두 줄. 꽂힌 쪽은 핀이 서버 테에 닿음
      const g = ctx.el('g');
      ctx.el('rect', { class: bad ? 'viz-bad' : 'viz-core', x: plugX, y: cyy - plugH / 2, width: plugW, height: plugH, rx: Math.min(3, plugH / 4) }, g);
      [-0.24, 0.24].forEach((k) => {
        const p = ctx.el('path', { class: bad ? 'viz-bad is-line' : 'viz-pipe r1', d: `M${plugX + plugW},${cyy + plugH * k}h${prong}` }, g);
        p.style.strokeWidth = '1.5px'; p.style.strokeLinecap = 'butt';
      });
      plugs.push(g);
      if (bad) {
        // 끊김 표시: 뽑힌 틈 가운데 빗금 두 줄
        const gx = (plugX + plugW + prong + sx) / 2, hh = plugH * 0.8;
        [-0.2, 0.2].forEach((k) => {
          const s = ctx.el('path', { class: 'viz-bad is-line', d: `M${gx + k * fs - hh * 0.22},${cyy + hh / 2}L${gx + k * fs + hh * 0.22},${cyy - hh / 2}` });
          s.style.strokeWidth = '2px'; s.style.strokeLinecap = 'round';
          plugs.push(s);
        });
      }
    });

    // 도구 고리: 서버 상자 오른쪽 안
    const pinsOf = (b, n, on) => {
      const pr = ctx.clamp(Math.min(b.h, fs * 3) * 0.09, 3, 5), stepP = pr * 2.9;
      const rowsN = Math.max(1, Math.floor((b.h - pr * 3) / stepP));
      const cols = Math.min(5, Math.ceil(Math.min(n, 40) / rowsN));
      const shown = Math.min(n, rowsN * cols);
      const g = ctx.el('g');
      const px0 = b.x + b.w - pr * 2.6 - (cols - 1) * stepP;
      const py0 = b.y + b.h / 2 - (Math.min(rowsN, shown) - 1) * stepP / 2;
      for (let j = 0; j < shown; j++) {
        const cx = px0 + Math.floor(j / rowsN) * stepP, cy2 = py0 + (j % rowsN) * stepP;
        if (on) ctx.el('circle', { class: 'viz-on-line', cx, cy: cy2, r: pr }, g).style.strokeOpacity = '.75';
        else ctx.el('circle', { class: 'viz-node', cx, cy: cy2, r: pr }, g).style.strokeWidth = '1.2px';
      }
      return { g, w: cols * stepP + pr * 2.4 };
    };

    // 서버 상자: 흰 면 + 가는 테, 이름 + 요청 수, 오른쪽에 도구 고리
    const srv = [];
    shownIdx.forEach((i) => {
      const r = all[i], b = boxes.get(i);
      const g = ctx.el('g');
      ctx.el('rect', { class: 'viz-box', x: b.x + 0.5, y: b.y + 0.5, width: b.w - 1, height: b.h - 1, rx: 10 }, g);
      const pins = pinsOf(b, Math.round(toolsOf(r)), false);
      g.appendChild(pins.g);
      const pad = ctx.clamp(b.h * 0.22, 8, 16), mw = b.w - pad * 2 - pins.w;
      const val = ctx.fmt(reqOf(r), { format: 'number', unit: false }) + unit;
      const tl = `도구 ${ctx.fmt(toolsOf(r), { format: 'compact', unit: false })}개`;
      const valW = ctx.measure(val, { size: vs, cls: 'viz-value' });
      const two = b.h >= fs * 1.2 + ts * 1.35 + pad;
      const ny = two ? b.y + b.h / 2 - ts * 0.62 : b.y + b.h / 2;
      const nameW = ctx.measure(r.label, { size: fs, cls: 'viz-label is-focus', weight: 650 });
      if (two) {
        ctx.text(g, r.label, { x: b.x + pad, y: ny, size: fs, cls: 'viz-label is-focus', weight: 650, maxW: mw, keep: false });
        const line2 = ctx.measure(val + '  ·  ' + tl, { size: ts, cls: 'viz-tick' }) <= mw ? val + '  ·  ' + tl : val;
        ctx.text(g, line2, { x: b.x + pad, y: ny + fs * 0.62 + ts * 0.72, size: ts, cls: 'viz-tick', maxW: mw, keep: false });
      } else {
        const fitV = nameW + valW + fs <= mw;
        ctx.text(g, r.label, { x: b.x + pad, y: ny, size: fs, cls: 'viz-label is-focus', weight: 650, maxW: fitV ? mw - valW - fs : mw, keep: false });
        if (fitV) ctx.text(g, val, { x: b.x + b.w - pins.w - pad * 0.6, y: ny, size: vs, cls: 'viz-value', anchor: 'end', value: reqOf(r), keep: false });
      }
      srv.push(g);
    });

    // 강조 서버
    const fb = boxes.get(fi), fr = all[fi];
    const face = ctx.focusFill(ctx.svg, { ...fb, r: 14 }, { dir: 'x' });
    const fpins = pinsOf(fb, Math.round(toolsOf(fr)), true);
    const nbox = { x: fb.x, y: fb.y, w: fb.w - fpins.w - 6, h: fb.h };
    const badF = !isOk(fr);
    const sub = badF ? `${fr.status} · 도구 ${ctx.fmt(toolsOf(fr), { format: 'compact', unit: false })}개 못 씀` : `도구 ${ctx.fmt(toolsOf(fr), { format: 'compact', unit: false })}개`;
    // 숫자 왼쪽, 이름·딸린 글 오른쪽(side): 낮은 면에서도 숫자가 면 높이의 절반 넘게 차지
    const base = { box: nbox, value: ctx.fmt(reqOf(fr), { format: 'number', unit: false }), unit, label: `${fr.label} · ${badF ? '돌려보낸 요청' : '요청'}`, sub, on: face, out: 'none', align: 'side', min: ctx.fs(24), kind: 'diagram' };
    let res = ctx.numberIn(ctx.svg, base);
    // 좁은 판: 긴 이름이 빠지면 서버 이름만이라도 남김
    if (res.g && res.dropped && res.dropped.includes('label')) { res.g.remove(); res = ctx.numberIn(ctx.svg, { ...base, label: fr.label, sub: badF ? fr.status : undefined }); }
    if (!res.g) res = ctx.numberIn(ctx.svg, { ...base, align: 'bl', label: fr.label, sub: undefined, min: ctx.fs(20) });

    const vals = [];
    const more = hidden ? `외 ${hidden}개` : '';
    if (more) vals.push(ctx.text(ctx.svg, more, { x: sx, y: H - ts * 0.6, size: ts, cls: 'viz-tick', keep: false }));

    // 등장: 호스트 → 강조 면 → 숫자 → 케이블 → 서버·플러그
    const t0 = ctx.enter([host, ...hostTxt], { kind: 'fade', delay: 60, duration: 320 });
    const t1 = ctx.enter(face, { kind: 'grow', axis: 'x', delay: 160, duration: 480 });
    ctx.enter([res && res.g, fpins.g], { kind: 'fade', dy: 8, delay: t1 - 180, duration: 340 });
    ctx.enter(srv, { kind: 'fade', delay: 220, stagger: 50, duration: 320 });
    ctx.enter(nodes, { kind: 'fade', delay: t0 - 100, stagger: 40, duration: 260 });
    const t2 = ctx.enter(cables, { kind: 'draw', delay: Math.max(t0, 300), stagger: 50, duration: 520 });
    ctx.enter([...late, ...plugs, ...vals], { kind: 'fade', delay: t2 - 300, duration: 280 });
  }
});
