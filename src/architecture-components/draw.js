/* 구조도(구성 요소 상자와 연결): 연결이 모이는 상자 하나를 판 높이 절반이 넘는 강조 면으로 세워 그 안에 들어오는 호출 합을 넣고,
   부르는 쪽은 왼쪽 열, 불리는 쪽은 오른쪽 열에 층으로 놓음. 상자 높이는 드나드는 호출 합, 선 굵기와 선 위 숫자는 호출 수. 킷 v1.2 */
VIZ.define({
  schema: {
    rows: { min: 1, max: 12, row: { label: 'text', role: 'text?' } },
    links: { min: 1, max: 24, row: { from: 'text', to: 'text', value: 'num+' } }
  },
  draw(ctx, d) {
    const { W, H } = ctx;
    const fsz = ctx.fs(16), ts = ctx.fs(14), vs = ctx.fs(15);
    const nodes = [];
    const byName = new Map();
    d.rows.forEach((r) => { if (!byName.has(r.label)) { const o = { label: r.label, role: r.role || '', ins: [], outs: [] }; byName.set(r.label, o); nodes.push(o); } });
    const links = d.links.map((l) => ({ s: byName.get(l.from), t: byName.get(l.to), v: l.value })).filter((l) => l.s && l.t && l.s !== l.t);
    links.forEach((l) => { l.s.outs.push(l); l.t.ins.push(l); });
    nodes.forEach((o) => { o.tin = o.ins.reduce((a, l) => a + l.v, 0); o.tall = o.tin + o.outs.reduce((a, l) => a + l.v, 0); });
    if (!links.length) return ctx.empty('이을 연결이 없음');

    // 모이는 상자: focus 이름, 없으면 들어오는 호출 합이 가장 큰 상자
    let hub = nodes.find((o) => d.focus !== undefined && o.label === String(d.focus));
    if (!hub) hub = nodes.reduce((a, o) => (o.tin > a.tin || (o.tin === a.tin && o.tall > a.tall) ? o : a), nodes[0]);

    // 층: 모이는 상자 0, 부르는 쪽 −1, −2 …, 불리는 쪽 +1 …(가장 가까운 길)
    hub.L = 0;
    let q = [hub];
    while (q.length) { const nx = []; q.forEach((o) => o.ins.forEach((l) => { if (l.s.L === undefined) { l.s.L = o.L - 1; nx.push(l.s); } })); q = nx; }
    q = [hub];
    while (q.length) { const nx = []; q.forEach((o) => o.outs.forEach((l) => { if (l.t.L === undefined) { l.t.L = o.L + 1; nx.push(l.t); } })); q = nx; }
    const minL0 = Math.min(0, ...nodes.filter((o) => o.L !== undefined).map((o) => o.L));
    nodes.forEach((o) => { if (o.L === undefined) o.L = Math.min(minL0, -1); });
    const minL = Math.min(...nodes.map((o) => o.L)), maxL = Math.max(...nodes.map((o) => o.L));
    const C = maxL - minL + 1;

    // 열 폭: 모이는 상자 열은 넓게, 열 사이는 선과 숫자 자리
    const needW = ctx.measure(hub.label, { size: ctx.fs(parseFloat(ctx.css('--num-label-size')) || 24), cls: 'viz-in-name' }) + ctx.fs(16) * 2.2;
    const hw = C === 1 ? W * 0.4 : ctx.clamp(Math.max(W * (ctx.narrow ? 0.2 : 0.24), needW), fsz * 7, W * 0.3), gr = ctx.narrow ? 1.25 : 1.05;
    const cw = C === 1 ? 0 : (W - hw) / ((C - 1) * (1 + gr));
    const gap = cw * gr;
    const colX = [];
    let x = C === 1 ? (W - hw) / 2 : 0;
    for (let c = 0; c < C; c++) { colX[c] = x; x += (c === -minL ? hw : cw) + gap; }

    // 열 안 상자: 높이는 드나드는 호출 합에 비례(하한 있음), 넘치면 외 n개
    const hmin = Math.max(fsz * 2.9, ts + fsz * 1.9), vg = ctx.clamp(H * 0.035, 8, 22);
    const cols = Array.from({ length: C }, () => []);
    nodes.forEach((o) => cols[o.L - minL].push(o));
    let hidden = 0;
    cols.forEach((list, c) => {
      if (c === -minL) return;
      const cap = Math.max(1, Math.floor((H + vg) / (hmin + vg)));
      if (list.length > cap) { hidden += list.length - cap; list.splice(cap).forEach((o) => { o.gone = true; }); }
    });
    hub.y = H * 0.2; hub.h = H * 0.6; hub.x = colX[-minL]; hub.w = hw;
    // 순서: 모이는 상자 쪽 열부터 바깥으로, 이웃 상자 위치 평균으로
    const order = (c) => {
      const list = cols[c], L = c + minL;
      const key = (o) => {
        const nb = [...o.outs.map((l) => l.t), ...o.ins.map((l) => l.s)].filter((p) => p.y !== undefined && !p.gone && (L < 0 ? p.L > L : p.L < L));
        return nb.length ? nb.reduce((a, p) => a + p.y + p.h / 2, 0) / nb.length + 0.0001 * -o.tall : H / 2 - o.tall;
      };
      if (c === -minL - 1 || c === -minL + 1) list.sort((a, b) => {
        const va = (L < 0 ? a.outs : a.ins).filter((l) => l.t === hub || l.s === hub).reduce((s, l) => s + l.v, 0);
        const vb = (L < 0 ? b.outs : b.ins).filter((l) => l.t === hub || l.s === hub).reduce((s, l) => s + l.v, 0);
        return vb - va;
      });
      else list.sort((a, b) => key(a) - key(b));
      const k = list.length;
      if (!k) return;
      const tsum = list.reduce((a, o) => a + o.tall, 0);
      const single = k === 1 ? Math.min(H * 0.42, Math.max(hmin, H * 0.3)) : 0;
      const extra = Math.max(0, H - k * hmin - (k - 1) * vg);
      let yy = single ? hub.y + hub.h / 2 - single / 2 : 0;
      list.forEach((o) => {
        o.h = single || hmin + extra * ctx.div(o.tall, tsum, 1 / k);
        o.y = yy; o.x = colX[c]; o.w = cw; yy += o.h + vg;
      });
    };
    for (let c = -minL - 1; c >= 0; c--) order(c);
    for (let c = -minL + 1; c < C; c++) order(c);
    const shown = links.filter((l) => !l.s.gone && !l.t.gone);

    // 선: 오른쪽 끝 → 왼쪽 끝. 상자마다 드나드는 선을 상대 위치 순으로 나눠 붙임
    const vmax = Math.max(...shown.map((l) => l.v), 1);
    const swOf = (v) => ctx.clamp(1.5 + (fsz * 0.75 - 1.5) * Math.sqrt(ctx.div(v, vmax)), 1.5, fsz * 0.75);
    const port = (o, list, side) => {
      list.sort((a, b) => { const pa = side === 'out' ? a.t : a.s, pb = side === 'out' ? b.t : b.s; return (pa.y + pa.h / 2) - (pb.y + pb.h / 2); });
      list.forEach((l, i) => { l[side === 'out' ? 'sy' : 'ty'] = o.y + o.h * (i + 1) / (list.length + 1); });
    };
    nodes.forEach((o) => { if (o.gone) return; port(o, o.outs.filter((l) => shown.includes(l)), 'out'); port(o, o.ins.filter((l) => shown.includes(l)), 'in'); });
    const lines = [], labs = [], taken = [];
    let fitAll = true;
    shown.forEach((l) => {
      const sw = swOf(l.v), toHub = l.t === hub || l.s === hub;
      let dpath, lx, ly, anchor = 'start';
      const s = ctx.fmt(l.v, { format: 'compact', unit: false });
      const w = ctx.measure(s, { size: vs, cls: 'viz-value' });
      if (l.s.x + l.s.w <= l.t.x) {
        // 나가는 쪽에 숫자 자리만큼 곧은 토막을 두고 그 위에 숫자, 나머지는 곡선
        const x0 = l.s.x + l.s.w, x1 = l.t.x, stub = Math.min((x1 - x0) * 0.5, w + fsz * 0.7), xs = x0 + stub, mx = (xs + x1) / 2;
        dpath = `M${x0} ${l.sy}H${xs}C${mx} ${l.sy} ${mx} ${l.ty} ${x1} ${l.ty}`;
        lx = x0 + fsz * 0.45; ly = l.sy - sw / 2 - vs * 0.62;
      } else {
        // 같은 열이거나 거꾸로 가는 선: 상자 왼쪽으로 돌아 들어감
        const x0 = l.s.x, x1 = l.t.x, bend = Math.min(x0, x1) - gap * 0.45;
        dpath = `M${x0} ${l.sy}C${bend} ${l.sy} ${bend} ${l.ty} ${x1} ${l.ty}`;
        lx = x0 - fsz * 0.45; ly = l.sy - sw / 2 - vs * 0.62; anchor = 'end';
      }
      const p = ctx.el('path', { class: 'viz-line' + (toHub ? ' is-focus' : ''), d: dpath, fill: 'none' });
      p.style.strokeWidth = sw + 'px';
      p.style.strokeLinecap = 'butt';
      if (!toHub) p.style.opacity = 0.75;
      lines.push(p);
      const bx = { x: anchor === 'start' ? lx : lx - w, y: ly - vs * 0.6, w, h: vs * 1.2 };
      const room = anchor === 'start' ? (gap - fsz * 0.45) * 0.5 : gap * 0.45;
      if (w > room) fitAll = false;
      if (w <= room && !taken.some((b) => b.x < bx.x + bx.w + 4 && bx.x < b.x + b.w + 4 && b.y < bx.y + bx.h && bx.y < b.y + b.h)) {
        taken.push(bx);
        labs.push(ctx.text(ctx.svg, s, { x: lx, y: ly, size: vs, cls: toHub ? 'viz-label is-focus' : 'viz-value', anchor, value: l.v, keep: false }));
      }
    });

    // 선 숫자는 다 들어갈 때만(일부만 보이면 빠진 연결이 0처럼 읽힘)
    if (!fitAll) { labs.forEach((t) => t.remove()); labs.length = 0; }

    // 상자: 모이는 상자는 강조 면, 나머지는 명도 단계(DB는 원통)
    const rad = parseFloat(ctx.css('--mark-radius')) || 0;
    const boxes = [];
    const rank = nodes.filter((o) => o !== hub && !o.gone).sort((a, b) => b.tall - a.tall);
    nodes.forEach((o) => {
      if (o === hub || o.gone) return;
      const st = Math.min(2, Math.floor(rank.indexOf(o) / Math.max(1, Math.ceil(rank.length / 3))));
      const g = ctx.el('g');
      if (/^(db|데이터베이스)$/i.test(o.role)) {
        const ry = Math.min(o.h * 0.12, fsz * 0.7), rx = o.w / 2;
        ctx.el('path', { class: ctx.step(st), d: `M${o.x} ${o.y + ry}A${rx} ${ry} 0 0 1 ${o.x + o.w} ${o.y + ry}V${o.y + o.h - ry}A${rx} ${ry} 0 0 1 ${o.x} ${o.y + o.h - ry}Z` }, g);
        ctx.el('path', { class: 'viz-outline', d: `M${o.x} ${o.y + ry}A${rx} ${ry} 0 0 0 ${o.x + o.w} ${o.y + ry}` }, g);
        o.ty = ry * 2;
      } else {
        ctx.el('rect', { class: ctx.step(st), x: o.x, y: o.y, width: o.w, height: o.h, rx: rad * 1.5 }, g);
        o.ty = 0;
      }
      const pad = ctx.clamp(o.w * 0.09, 6, 14), mw = o.w - pad * 2;
      const nl = ctx.wrap(o.label, mw, { size: fsz, cls: 'viz-in-label' }, 2);
      const lh = fsz * 1.2, roleOk = o.role && !o.label.includes(o.role) && ctx.measure(o.role, { size: ts, cls: 'viz-in-label' }) <= mw && o.h - o.ty >= pad * 1.2 + lh * nl.length + ts * 1.3;
      const tot = lh * nl.length + (roleOk ? ts * 1.3 : 0);
      let ty = o.y + o.ty + Math.max(pad, (o.h - o.ty - tot) / 2) + lh / 2;
      nl.forEach((s) => { ctx.text(g, s, { x: o.x + pad, y: ty, size: fsz, cls: `viz-in-label on-s${st + 1}`, weight: 650, keep: false }); ty += lh; });
      if (roleOk) ctx.text(g, o.role, { x: o.x + pad, y: ty - lh / 2 + ts * 0.75, size: ts, cls: `viz-in-label on-s${st + 1}`, maxW: mw, keep: false });
      boxes.push(g);
    });

    const face = ctx.focusFill(ctx.svg, { x: hub.x, y: hub.y, w: hub.w, h: hub.h, r: rad * 2.5 }, { dir: 'x' });
    const callers = new Set(hub.ins.filter((l) => shown.includes(l)).map((l) => l.s)).size;
    const base = { box: { x: hub.x, y: hub.y, w: hub.w, h: hub.h }, value: ctx.fmt(hub.tin, { format: 'compact', unit: false }), unit: d.unit || '건', on: face, out: 'none', align: 'bl', min: ctx.fs(30) };
    // 상자 이름은 끝까지 남김: 이름+설명 → 이름(숫자 하한 낮춤) → 숫자만
    let res = ctx.numberIn(ctx.svg, { ...base, label: hub.label, sub: `분당 들어오는 호출 · ${callers}곳`, shrink: false });
    if (!res.g) res = ctx.numberIn(ctx.svg, { ...base, label: hub.label, min: ctx.fs(22), shrink: false });
    if (!res.g) res = ctx.numberIn(ctx.svg, { ...base, min: ctx.fs(20) });

    const more = hidden ? `외 ${hidden}개` : '';
    if (more) labs.push(ctx.text(ctx.svg, more, { x: 0, y: H - ts * 0.6, size: ts, cls: 'viz-tick', keep: false }));

    const t1 = ctx.enter(face, { kind: 'grow', axis: 'y', origin: 'center', delay: 100, duration: 600 });
    const t2 = ctx.enter(res && res.g, { kind: 'fade', dy: 8, delay: t1 - 150, duration: 420 });
    const t3 = ctx.enter(boxes, { kind: 'fade', delay: 250, stagger: 70, duration: 420 });
    const t4 = ctx.enter(lines, { kind: 'draw', delay: Math.max(t2, t3) - 400, stagger: 60, duration: 800 });
    ctx.enter(labs, { kind: 'fade', delay: t4 - 300, duration: 380 });
  }
});
