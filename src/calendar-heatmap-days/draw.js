/* 날짜 칸 색 농도: 분기마다 한 판(주 = 열, 요일 = 행)으로 2×2에 놓아 분기 끝 열이 짙어지는 반복을 보이고,
   최댓값 날이 든 주 열을 넓혀 그 주의 짙은 날 무리를 강조 면 하나로 묶은 뒤 그 안에 최댓값. 킷 v1.2 */
VIZ.define({
  schema: { rows: { min: 1, max: 370, row: { date: 'text', value: 'num' } } },
  fields: { sub: 'text?' },
  draw(ctx, d) {
    const { W, H } = ctx;
    const fs = ctx.fs(14), fsH = ctx.fs(15);
    const DAY = 86400000, WD = ['월', '화', '수', '목', '금', '토', '일'];
    // 날짜 읽기(YYYY-MM-DD). 같은 날이 여럿이면 뒤 값
    const map = new Map();
    d.rows.forEach((r) => {
      const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(r.date).trim());
      if (!m) return;
      const t = Date.UTC(+m[1], +m[2] - 1, +m[3]);
      if (!Number.isFinite(t)) return;
      map.set(t, Math.max(0, Number(r.value) || 0));
    });
    if (!map.size) return ctx.empty('날짜(YYYY-MM-DD)가 있는 행이 없음');
    const days = [...map.keys()].sort((a, b) => a - b);
    let maxT = days[0];
    days.forEach((t) => { if (map.get(t) > map.get(maxT)) maxT = t; });
    const max = map.get(maxT);
    if (!(max > 0)) return ctx.empty('값이 모두 0');
    const dow = (t) => (new Date(t).getUTCDay() + 6) % 7;
    const qOf = (t) => { const x = new Date(t); return x.getUTCFullYear() * 4 + Math.floor(x.getUTCMonth() / 3); };
    // 분기 판: 자료가 닿는 분기(최대 4개, 최댓값 분기를 포함한 연속 구간)
    let qs = [];
    for (let q = qOf(days[0]); q <= qOf(days[days.length - 1]); q++) qs.push(q);
    if (qs.length > 4) { const fq = qOf(maxT), s = ctx.clamp(qs.indexOf(fq) - 1, 0, qs.length - 4); qs = qs.slice(s, s + 4); }
    const fq = qOf(maxT);
    const nb = qs.length, nc = nb > 1 ? 2 : 1, nr = Math.ceil(nb / nc);

    const glow = ctx.theme === 'glow';
    const rad = parseFloat(ctx.css('--mark-radius')) || 0;
    const gx = fs * 1.6, gy = fs * 0.9;
    const lw = ctx.measure('월', { size: fs, cls: 'viz-tick' }) + fs * 0.7;
    const bw = (W - lw - gx * (nc - 1)) / nc, bh = (H - gy * (nr - 1)) / nr;
    const hh = fsH * 1.7, ch = (bh - hh) / 7, gap = ctx.clamp(Math.min(ch, bw / 14) * 0.12, 1, 4);
    const cellR = Math.min(rad, ch * 0.25);

    const cells = [], texts = [];
    let face = null, num = null, faceBox = null;
    const qStart = (q) => Date.UTC(Math.floor(q / 4), (q % 4) * 3, 1);
    qs.forEach((q, bi) => {
      const col = bi % nc, row = Math.floor(bi / nc);
      const bx = lw + col * (bw + gx), by = row * (bh + gy);
      const s = qStart(q), e = qStart(q + 1) - DAY;
      const w0 = s - dow(s) * DAY, nw = Math.round((e - w0) / (7 * DAY)) + 1;
      // 열 폭: 최댓값 주 열만 넓게
      const fw0 = q === fq ? Math.floor((maxT - w0) / (7 * DAY)) : -1;
      let fw = 0, cw = bw / nw;
      if (fw0 >= 0 && nw > 1) {
        const need = ctx.measure(ctx.fmt(max, { unit: false, digits: 0 }), { size: ctx.fs(40), cls: 'viz-num' }) * 1.6 + 24;
        fw = ctx.clamp(Math.max(bw * 0.34, need), bw / nw, bw * 0.5);
        cw = (bw - fw) / (nw - 1);
      }
      const colX = (k) => bx + (fw0 >= 0 && k > fw0 ? fw + (k - 1) * cw : k * cw);
      const colW = (k) => (k === fw0 ? fw || cw : cw);

      // 강조 무리: 최댓값 날 주 안에서 이어진 짙은 날(최댓값의 50% 이상)
      let r0 = -1, r1 = -1;
      if (fw0 >= 0) {
        const mr = dow(maxT);
        const ok = (rr) => { const t = maxT + (rr - mr) * DAY; return t >= s && t <= e && map.has(t) && map.get(t) >= max * 0.5; };
        r0 = mr; r1 = mr;
        while (r0 > 0 && ok(r0 - 1)) r0--;
        while (r1 < 6 && ok(r1 + 1)) r1++;
      }

      for (let t = s; t <= e; t += DAY) {
        if (!map.has(t)) continue;
        const k = Math.floor((t - w0) / (7 * DAY)), r = dow(t), v = map.get(t);
        if (k === fw0 && r >= r0 && r <= r1) continue;
        const b = { x: colX(k) + gap / 2, y: by + hh + r * ch + gap / 2, w: colW(k) - gap, h: ch - gap };
        if (b.w <= 0 || b.h <= 0) continue;
        const qv = v / max, st = ctx.clamp(4 - Math.floor(qv * 5), 0, 4);
        const g = ctx.el('g');
        ctx.el('rect', { class: glow ? 'viz-mark s5' : ctx.step(st), x: b.x, y: b.y, width: b.w, height: b.h, rx: cellR }, g);
        if (glow && qv > 0) ctx.el('rect', { class: 'viz-dot-on', x: b.x, y: b.y, width: b.w, height: b.h, rx: cellR, opacity: (0.04 + 0.8 * Math.pow(qv, 1.3)).toFixed(3) }, g);
        cells.push(g);
      }
      if (fw0 >= 0) {
        faceBox = { x: colX(fw0) + gap / 2, y: by + hh + r0 * ch + gap / 2, w: fw - gap, h: (r1 - r0 + 1) * ch - gap };
        face = ctx.focusFill(ctx.svg, { ...faceBox, r: rad * 1.5 }, { dir: 'y' });
        const md = new Date(maxT);
        let sum = 0;
        for (let rr = r0; rr <= r1; rr++) sum += map.get(maxT + (rr - dow(maxT)) * DAY) || 0;
        const label = `${md.getUTCMonth() + 1}월 ${md.getUTCDate()}일 ${WD[dow(maxT)]}`;
        const sub = d.sub || (r1 > r0 ? `이 주 ${r1 - r0 + 1}일 ${ctx.fmt(sum, { unit: false, digits: 0 })}${d.unit || ''}` : '');
        const base = { box: faceBox, value: max, digits: 0, unit: d.unit || '', on: face, out: 'none', align: 'bl' };
        for (const o of [{ label, sub, min: ctx.fs(60) }, { label }, {}, { min: ctx.fs(22) }]) { num = ctx.numberIn(ctx.svg, { ...base, ...o }); if (num.g) break; }
      }
      // 달 이름: 그 달 1일이 든 열 위
      for (let m = 0; m < 3; m++) {
        const t = Date.UTC(Math.floor(q / 4), (q % 4) * 3 + m, 1), k = Math.floor((t - w0) / (7 * DAY));
        const isF = new Date(maxT).getUTCMonth() === (q % 4) * 3 + m && q === fq;
        const room = bx + bw - colX(k);
        texts.push(ctx.text(ctx.svg, `${(q % 4) * 3 + m + 1}월`, { x: colX(k) + gap / 2, y: by + hh * 0.45, size: fsH, cls: isF ? 'viz-label is-focus' : 'viz-label', maxW: Math.max(10, room - 4) }));
      }
      // 요일 이름: 왼쪽 열 판만, 월·수·금
      if (col === 0 && ch >= fs * 1.05) [0, 2, 4].forEach((r) => {
        texts.push(ctx.text(ctx.svg, WD[r], { x: lw - fs * 0.45, y: by + hh + r * ch + ch / 2, size: fs, cls: 'viz-tick', anchor: 'end' }));
      });
    });

    const t1 = ctx.enter(cells, { kind: 'fade', delay: 60, stagger: Math.min(2, 500 / Math.max(1, cells.length)), duration: 300 });
    const t2 = ctx.enter(face, { kind: 'fade', delay: Math.max(200, t1 - 400), duration: 500 });
    ctx.enter(num && num.g, { kind: 'fade', delay: t2 - 150, duration: 420, dy: 8 });
    ctx.enter(texts, { kind: 'fade', delay: 200, duration: 400 });
  }
});
