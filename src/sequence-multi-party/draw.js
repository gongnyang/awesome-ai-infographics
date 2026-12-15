/* 여러 참여자 시퀀스(정밀 표식): 참여자는 위 이름과 고리 마디, 아래로 내리는 1px 생명선. 시간은 위에서 아래.
   메시지는 남색 가는 선(요청 실선, 응답 점선, 상태 알림 점점선)과 화살촉. 요청을 받아 일하는 구간은 가는 테 캡슐.
   아무 일 없이 오래 기다린 틈은 물결 두 줄 사이로 접음. 자기 일로 가장 오래 붙잡은 응답 하나는 그 참여자의 일하는 구간을
   강조 줄기로 세우고, 응답이 나가는 끝에 이어 붙은 받침 면 안에 걸린 시간. 그 줄기로 들어오는 요청만 강조 그라디언트, 응답 선은 짙고 굵게. 킷 v1.4 */
VIZ.define({
  schema: { rows: { min: 2, max: 16, row: { from: 'text', to: 'text', label: 'text', t: 'num' } } },
  fields: { parties: 'list?', sub: 'text?' },
  draw(ctx, d) {
    const { W, H } = ctx;
    if (W < 160 || H < 120) return ctx.empty('그릴 자리가 너무 좁음');

    // 참여자: parties 순서, 없거나 빠진 이름은 메시지에 나온 순서. 6명까지
    const names = [];
    const addName = (v) => { const s = v === undefined || v === null ? '' : String(v).trim(); if (s && !names.includes(s) && names.length < 6) names.push(s); };
    (Array.isArray(d.parties) ? d.parties : []).forEach(addName);
    const raw = d.rows.map((r, i) => ({ from: String(r.from).trim(), to: String(r.to).trim(), label: String(r.label), t: r.t, status: r.type === 'status', i }))
      .filter((m) => m.from && m.to && m.from !== m.to && isFinite(m.t));
    raw.forEach((m) => { addName(m.from); addName(m.to); });
    const ms = raw.filter((m) => names.includes(m.from) && names.includes(m.to)).sort((a, b) => a.t - b.t || a.i - b.i);
    if (names.length < 2 || ms.length < 2) return ctx.empty('참여자 둘, 메시지 둘 이상이 필요함');
    ms.forEach((m, k) => { m.k = k; });

    // 요청-응답 짝: 받은 쪽이 보낸 쪽에게 되돌려 보낸 첫 메시지(상태 알림 빼고)가 응답
    const open = [], calls = [];
    ms.forEach((m) => {
      if (m.status) return;
      let j = -1;
      for (let q = open.length - 1; q >= 0; q -= 1) if (open[q].from === m.to && open[q].to === m.from) { j = q; break; }
      if (j >= 0) { const c = open.splice(j, 1)[0]; c.reply = m; m.isReply = true; c.dur = m.t - c.t; calls.push(c); }
      else open.push(m);
    });
    // 자기 일 시간: 걸린 시간에서 그 사이 남에게 다시 맡겨 기다린 구간을 뺌
    calls.forEach((c) => {
      const iv = calls.filter((o) => o !== c && o.from === c.to && o.t >= c.t && o.reply.t <= c.reply.t).map((o) => [o.t, o.reply.t]).sort((a, b) => a[0] - b[0]);
      let cov = 0, end = -Infinity;
      iv.forEach(([a, b]) => { if (b > end) { cov += b - Math.max(a, end); end = b; } });
      c.self = c.dur - cov;
      c.name = c.reply.label;
    });
    const fi = ctx.focus(calls, undefined, { by: 'self', name: 'name', fallback: 'max' });
    const fc = fi >= 0 && calls[fi].dur > 0 ? calls[fi] : null;
    const fp = fc ? fc.to : null;

    // 가로: 강조 참여자 칸만 넓게
    const wts = names.map((n) => (n === fp ? 1.9 : 1)), sw = wts.reduce((s, v) => s + v, 0);
    const col = {};
    let acc = 0;
    names.forEach((n, i) => { const w = W * wts[i] / sw; col[n] = { x: acc + w / 2, w }; acc += w; });

    // 세로: 머리 이름, 그 아래 메시지 줄. 줄 사이 = 최소 줄 높이 + 남는 자리를 시간 비례로. 긴 틈은 접음
    const fs = ctx.fs(15), hs = ctx.fs(17);
    const hh = hs * 2.75, y0 = hh + fs * 1.6, y1 = H - fs * 0.6, avail = Math.max(1, y1 - y0);
    const n = ms.length - 1;
    const dts = ms.slice(1).map((m, k) => Math.max(0, m.t - ms[k].t));
    const span = ms[n].t - ms[0].t;
    const pos = dts.filter((v) => v > 0).sort((a, b) => a - b);
    const med = pos.length ? pos[Math.floor(pos.length / 2)] : 0;
    const capT = Math.max(med * 3, span * 0.06);
    const brk = dts.map((v) => capT > 0 && v > capT * 1.5);
    const rowMin = fs * 1.75, bandH = fs * 0.9;
    const base = brk.map((b) => rowMin + (b ? bandH * 1.6 : 0));
    const wsum = dts.reduce((s, v) => s + Math.min(v, capT), 0);
    const extra = avail - base.reduce((s, v) => s + v, 0);
    let px = extra > 0
      ? dts.map((v, k) => base[k] + (wsum > 0 ? extra * Math.min(v, capT) / wsum : extra / n))
      : base.map((v) => v * avail / base.reduce((s, x) => s + x, 0));
    // 강조 구간은 판 높이 절반 가까이 받게
    if (fc) {
      const a = fc.k, b = fc.reply.k;
      const inner = px.slice(a, b).reduce((s, v) => s + v, 0), outer = avail - inner, want = avail * 0.56;
      if (inner < want && outer > 0 && inner > 0) px = px.map((v, k) => (k >= a && k < b ? v * want / inner : v * (avail - want) / outer));
    }
    let yy = y0;
    ms.forEach((m, k) => { if (k) yy += px[k - 1]; m.y = yy; });
    const bands = [];
    brk.forEach((b, k) => { if (b) bands.push((ms[k].y + ms[k + 1].y) / 2); });
    const cut = (a, b) => {  // [a,b]에서 물결 띠를 뺀 조각들
      const out = [];
      let s = a;
      bands.forEach((c) => { const lo = c - bandH / 2, hi = c + bandH / 2; if (hi <= s || lo >= b) return; if (lo > s) out.push([s, lo]); s = Math.max(s, hi); });
      if (s < b) out.push([s, b]);
      return out;
    };

    // 일하는 구간(받은 요청 → 보낸 응답). 같은 참여자 안에서 겹치면 조금씩 비켜 세움
    const ab = ctx.clamp(W * 0.009, 7, 13);
    calls.forEach((c) => {
      c.y = c.y === undefined ? ms[c.k].y : c.y;
      c.depth = calls.filter((o) => o !== c && o.to === c.to && o.t <= c.t && o.reply.t >= c.reply.t).length;
      c.ax = col[c.to].x + c.depth * ab * 0.6;
    });

    // 강조: 줄기(받은 요청 → 응답 직전) + 응답이 나가는 끝에 받침 면
    let stem = null, plinth = null;
    if (fc) {
      const cx = col[fp].x, sw2 = ctx.clamp(ab * 1.7, 12, 22);
      const pw = Math.min(col[fp].w * 0.96, fs * 17);
      let px0 = cx - pw / 2, px1 = cx + pw / 2;
      // 이웃 생명선을 덮지 않게
      const others = names.filter((nm) => nm !== fp).map((nm) => col[nm].x);
      const leftN = Math.max(-Infinity, ...others.filter((x) => x < cx)), rightN = Math.min(Infinity, ...others.filter((x) => x > cx));
      px0 = Math.max(px0, isFinite(leftN) ? leftN + fs * 0.7 : 0);
      px1 = Math.min(px1, isFinite(rightN) ? rightN - fs * 0.7 : W);
      const yb = fc.reply.y + ctx.clamp(fs * 0.5, 5, 9);
      // 받침 위끝: 그 사이 받침 폭을 가로지르는 메시지 아래
      let cross = fc.y;
      ms.forEach((m) => {
        if (m.k <= fc.k || m.k >= fc.reply.k) return;
        const a = Math.min(col[m.from].x, col[m.to].x), b = Math.max(col[m.from].x, col[m.to].x);
        if (b >= px0 && a <= px1) cross = Math.max(cross, m.y);
      });
      const stemTop = fc.y - sw2 / 2;
      // 받침은 숫자 한 줄 높이만(2차 덧붙임: 강조 면 높이 ≤ 숫자 글자 높이 × 2.2, 판 넓이 1/6 이하)
      const ph = ctx.clamp(fs * 4.6, 48, 80);
      let yt = Math.max(cross + fs * 0.9, yb - ph, stemTop + sw2 + fs * 0.8);
      if (yb - yt < fs * 3) yt = yb - fs * 3;
      stem = { x: cx - sw2 / 2, y: stemTop, w: sw2, h: Math.max(1, yt - stemTop) };
      plinth = { x: px0, y: yt, w: px1 - px0, h: yb - yt };
    }

    // 메시지 끝점: 강조 줄기·받침 가장자리, 일하는 캡슐 가장자리, 아니면 생명선
    const edge = (who, y, sgn) => {
      if (stem && who === fp) {
        if (y >= plinth.y - 0.5 && y <= plinth.y + plinth.h + 0.5) return sgn > 0 ? plinth.x + plinth.w : plinth.x;
        if (y >= stem.y - 0.5 && y < plinth.y) return sgn > 0 ? stem.x + stem.w : stem.x;
      }
      const act = calls.filter((c) => c !== fc && c.to === who && c.y - 0.5 <= y && c.reply.y + 0.5 >= y).sort((a, b) => b.depth - a.depth)[0];
      if (act) return act.ax + sgn * ab / 2;
      return col[who].x;
    };

    const lifes = [], acts = [], lines = [], heads = [], late = [], dotsTop = [];
    // 생명선: 이름 아래 고리 마디에서 1px
    const yNode = hh - fs * 0.35;
    names.forEach((nm) => {
      cut(yNode + 6, y1 + fs * 0.4).forEach(([a, b]) => lifes.push(ctx.el('line', { class: 'viz-hair', x1: col[nm].x, x2: col[nm].x, y1: a, y2: b })));
      const g = ctx.el('g');
      ctx.el('circle', { class: 'viz-node', cx: col[nm].x, cy: yNode, r: 6 }, g);
      ctx.el('circle', { class: 'viz-core', cx: col[nm].x, cy: yNode, r: 2.5 }, g);
      dotsTop.push(g);
    });
    // 일하는 구간(강조 응답 빼고): 가는 테 캡슐
    calls.forEach((c) => {
      if (c === fc) return;
      cut(c.y, c.reply.y).forEach(([a, b]) => {
        const r = ctx.el('rect', { class: 'viz-cap', x: c.ax - ab / 2, y: a, width: ab, height: Math.max(1, b - a), rx: ab / 2 });
        ctx.el('title', null, r).textContent = `${c.to} ${c.label} ${ctx.fmt(c.dur, { digits: 1 })}`;
        acts.push(r);
      });
    });
    // 물결: 접은 틈. 강조 줄기·받침 위는 건너뜀
    const wave = (y) => {
      const amp = Math.max(2, fs * 0.14), wl = fs * 1.1;
      let segs = [[0, W]];
      const hole = stem ? (y >= plinth.y ? [plinth.x - 6, plinth.x + plinth.w + 6] : y >= stem.y ? [stem.x - 6, stem.x + stem.w + 6] : null) : null;
      if (hole) segs = [[0, hole[0]], [hole[1], W]];
      segs.forEach(([a, b]) => {
        if (b - a < wl) return;
        let dd = `M${a},${y}`;
        for (let x = a; x < b; x += wl / 2) { const x2 = Math.min(b, x + wl / 2); dd += ` Q${(x + x2) / 2},${y + (Math.round((x - a) / (wl / 2)) % 2 ? amp : -amp) * 2} ${x2},${y}`; }
        const wp = ctx.el('path', { class: 'viz-pipe r4', d: dd });
        wp.style.strokeWidth = '1px';
        lines.push(wp);
      });
    };
    bands.forEach((c) => { wave(c - bandH / 2); wave(c + bandH / 2); });

    // 강조 표식: 줄기 + 받침 한 몸, 받침 안에 걸린 시간
    let fface = null, num = null;
    if (stem) {
      fface = ctx.focusFill(ctx.svg, { stem, plinth, side: 'bottom', r: Math.min(14, plinth.h / 3), fillet: 10 }, { dir: 'y' });
      const total = span > 0 ? span : fc.dur;
      const sub = d.sub !== undefined ? d.sub : `전체 시간의 ${ctx.fmt(ctx.div(fc.dur * 100, total), { format: 'percent', digits: 0 })}`;
      const pin = Math.min(10, plinth.w * 0.05);
      const box = { x: plinth.x + pin, y: plinth.y + pin * 0.4, w: plinth.w - pin * 2, h: plinth.h - pin * 0.8 };
      const base2 = { box, value: fc.dur, unit: d.unit || '', digits: 1, on: fface, out: 'none', align: 'side', kind: 'diagram', labelLines: 1, labelMaxW: box.w * 0.34 };
      // 숫자 옆에 이름·딸린 글. 숫자가 받침 높이의 절반보다 작아지면 딸린 글부터 뺌
      const want = Math.max(fs * 2.4, box.h * 0.58);
      const tries = [{ label: '응답까지' }, {}, { min: ctx.fs(18) }];
      for (let i = 0; i < tries.length; i += 1) {
        num = ctx.numberIn(ctx.svg, { ...base2, ...tries[i], shrink: false });
        if (num.g && (num.size >= want || i >= tries.length - 2)) break;
        if (num.g) { num.g.remove(); num = null; }
      }
      if (num && !num.g) num = null;
    }

    // 메시지 선과 화살촉. 강조 줄기로 들어오는 요청만 그라디언트, 강조 응답은 짙고 굵게
    const geo = ms.map((m) => {
      const sgn = col[m.to].x > col[m.from].x ? 1 : -1;
      return { m, sgn, xa: edge(m.from, m.y, sgn), xb: edge(m.to, m.y, -sgn), hot: !!(fc && m === fc.reply), into: !!(fc && m === fc) };
    });
    geo.forEach(({ m, sgn, xa, xb, hot, into }) => {
      const size = hot ? ctx.clamp(fs * 0.72, 9, 13) : ctx.clamp(fs * 0.55, 6, 9);
      const ah = ctx.arrowHead(ctx.svg, { x: xb, y: m.y, dir: sgn > 0 ? 'right' : 'left', size, cls: into ? 'viz-arrow is-focus' : 'viz-arrow' });
      const cls = 'viz-pipe' + (hot ? ' r1' : m.isReply || m.status ? ' r3' : ' r2') + (m.isReply && !hot ? ' is-dash' : '');
      const ln = ctx.el('path', { class: cls, d: `M${xa},${m.y} L${xb - sgn * ah.vizLen},${m.y}` });
      ln.style.strokeWidth = hot ? `${ctx.clamp(fs * 0.19, 2.4, 3.4)}px` : '1.5px';
      if (m.status) ln.style.strokeDasharray = '1.5 4';
      if (into) { const st = ctx.focusStroke({ x1: xa, y1: m.y, x2: xb, y2: m.y }); ln.style.stroke = st; ah.style.fill = st; }
      lines.push(ln);
      heads.push(ah);
    });

    // 메시지 이름: 선 위(강조 응답은 아래도) 가운데·양 끝 순으로 빈 곳, 없으면 뺌
    const boxes = [{ x: 0, y: 0, w: W, h: yNode + 7 }];
    if (stem) { boxes.push(plinth); boxes.push(stem); }
    bands.forEach((c) => boxes.push({ x: 0, y: c - bandH / 2 - fs * 0.25, w: W, h: bandH + fs * 0.5 }));
    calls.forEach((c) => { if (c !== fc) boxes.push({ x: c.ax - ab / 2, y: c.y, w: ab, h: c.reply.y - c.y }); });
    const lbs = geo.map((g) => ({ x: Math.min(g.xa, g.xb), y: g.m.y - 2, w: Math.abs(g.xb - g.xa), h: 4, g }));
    const hit = (b, own) => boxes.some((o) => b.x < o.x + o.w && b.x + b.w > o.x && b.y < o.y + o.h && b.y + b.h > o.y)
      || lbs.some((o) => o.g !== own && b.x < o.x + o.w && b.x + b.w > o.x && b.y < o.y + o.h && b.y + b.h > o.y);
    geo.slice().sort((a, b) => b.hot - a.hot || a.m.k - b.m.k).forEach((g) => {
      const { m, sgn, xa, xb, hot } = g;
      const room = Math.abs(xb - xa) - fs * 0.8;
      if (room < fs * 2.5) return;
      const size = hot ? ctx.fs(16) : fs, cls = hot ? 'viz-label is-focus' : 'viz-label';
      const w = Math.min(room, ctx.measure(m.label, { size, cls }));
      const lo = Math.min(xa, xb) + fs * 0.4, hi = Math.max(xa, xb) - fs * 0.4;
      const xs = [(xa + xb) / 2, sgn > 0 ? hi - w / 2 : lo + w / 2, sgn > 0 ? lo + w / 2 : hi - w / 2];
      const ys = hot ? [m.y - size * 0.95, m.y + size * 0.95] : [m.y - size * 0.8];
      for (const ty of ys) for (const cx of xs) {
        const bx = { x: cx - w / 2, y: ty - size * 0.6, w, h: size * 1.2 };
        if (hit(bx, g)) continue;
        boxes.push(bx);
        late.push(ctx.text(ctx.svg, m.label, { x: cx, y: ty, size, cls, anchor: 'middle', maxW: room, weight: hot ? 700 : null }));
        return;
      }
    });

    // 머리: 참여자 이름(강조 참여자는 굵게)
    const tops = names.map((nm) => {
      const hot = nm === fp, cw = col[nm].w - fs * 0.6;
      return ctx.text(ctx.svg, nm, { x: col[nm].x, y: (hh - fs * 0.9) * 0.45, size: hs, cls: hot ? 'viz-label is-focus' : 'viz-label', anchor: 'middle', maxW: Math.max(fs * 2, cw), lines: 2, weight: hot ? 700 : 600 });
    });

    const t0 = ctx.enter(tops.concat(lifes, dotsTop), { kind: 'fade', delay: 0, duration: 400 });
    const t1 = fface ? ctx.enter(fface, { kind: 'fade', delay: 250, duration: 600, dy: -10 }) : 0;
    ctx.enter(num && num.g, { kind: 'fade', delay: t1 - 150, duration: 420 });
    ctx.enter(acts, { kind: 'fade', delay: t0 - 200, duration: 400 });
    const t2 = ctx.enter(lines.concat(heads), { kind: 'fade', delay: t0 - 100, stagger: 25, duration: 380, dx: -6 });
    ctx.enter(late, { kind: 'fade', delay: Math.max(t1, t2) - 300, stagger: 30, duration: 350 });
  }
});
