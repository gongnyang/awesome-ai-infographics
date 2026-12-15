/* 장점·단점 두 열: 항목을 영향 크기만큼의 높이로 쌓은 두 무더기를 같은 바닥에 세워 어느 쪽이 무거운지 높이로 보이고,
   무거운 쪽 가장 큰 항목을 강조 면으로 칠해 그 안에 이름·근거·영향 크기. 수치가 없는 항목은 위쪽 점선 칸. 킷 v1.2 */
VIZ.define({
  schema: {
    rows: { min: 1, max: 12, row: { label: 'text', side: 'text', impact: 'num?', desc: 'text?' } }
  },
  draw(ctx, d) {
    const { W, H } = ctx;
    const fs = ctx.fs(16), as = ctx.fs(14), hs = ctx.fs(20), vsz = ctx.fs(18);
    const rad = parseFloat(ctx.css('--mark-radius')) || 0;
    const unit = d.unit === undefined ? '' : String(d.unit);
    const names = { pro: d.proLabel ? String(d.proLabel) : '장점', con: d.conLabel ? String(d.conLabel) : '단점' };

    // 두 열: side 값 pro·con(또는 열 이름). 같은 쪽 같은 이름은 한 번
    const sideOf = (s) => {
      const t = String(s).trim();
      if (/^(pro|plus|\+)$/i.test(t) || t === names.pro || t === '장점') return 'pro';
      if (/^(con|minus|-|−)$/i.test(t) || t === names.con || t === '단점') return 'con';
      return '';
    };
    const cols = { pro: [], con: [] }, seen = new Set();
    d.rows.forEach((r) => {
      const s = sideOf(r.side);
      if (!s || seen.has(s + '\u0001' + r.label)) return;
      seen.add(s + '\u0001' + r.label);
      const v = Number.isFinite(r.impact) ? Math.abs(r.impact) : NaN;
      cols[s].push({ label: r.label, desc: r.desc ? String(r.desc) : '', v: v > 0 ? v : NaN, side: s });
    });
    if (!cols.pro.length && !cols.con.length) return ctx.empty('장점·단점 항목이 없음');
    const sum = (list) => list.reduce((a, o) => a + (Number.isFinite(o.v) ? o.v : 0), 0);
    const heavy = sum(cols.con) > sum(cols.pro) ? 'con' : 'pro';

    // 판 나누기: 머리 줄 → 점선 칸(수치 없음) → 같은 바닥에 선 두 무더기
    const colGap = ctx.clamp(W * 0.05, 16, 56), cw = (W - colGap) / 2;
    const xOf = { pro: 0, con: cw + colGap }, padX = ctx.clamp(cw * 0.035, 10, 18);
    const headH = hs * 2.1, vg = ctx.clamp(H * 0.012, 4, 8), hu = Math.max(as * 2.3, fs * 2.2), hmin = Math.max(as * 1.75, fs * 1.6);
    const q = {}, u = {};
    ['pro', 'con'].forEach((s) => {
      q[s] = cols[s].filter((o) => Number.isFinite(o.v)).sort((a, b) => b.v - a.v);
      u[s] = cols[s].filter((o) => !Number.isFinite(o.v));
    });
    const hidden = { pro: 0, con: 0 };
    // 자리가 모자라면 점선 칸부터, 다음엔 작은 항목부터 숨김
    const uqH = () => Math.max(u.pro.length, u.con.length) * (hu + vg);
    const stackMin = (s) => q[s].length * hmin + Math.max(0, q[s].length - 1) * vg;
    ['pro', 'con'].forEach((s) => {
      while (u[s].length && H - headH - uqH() < Math.max(stackMin('pro'), stackMin('con')) + hmin) { u[s].pop(); hidden[s]++; }
    });
    ['pro', 'con'].forEach((s) => {
      while (q[s].length > 1 && H - headH - uqH() < stackMin(s)) { q[s].pop(); hidden[s]++; }
    });
    const Hs = H - headH - uqH();
    // 높이 배율: 두 무더기 중 큰 쪽이 Hs에 꽉 차게(작은 항목 하한 반영)
    let k = ctx.div(Hs, Math.max(sum(q.pro), sum(q.con), 1e-9));
    const hOf = (o) => Math.max(hmin, o.v * k);
    const stackH = (s) => q[s].reduce((a, o) => a + hOf(o), 0) + Math.max(0, q[s].length - 1) * vg;
    for (let i = 0; i < 6 && Math.max(stackH('pro'), stackH('con')) > Hs + 0.5; i++) k *= Hs / Math.max(stackH('pro'), stackH('con'));

    // 강조 항목: focus 이름, 없으면 무거운 쪽 가장 큰 항목
    let F = null;
    if (d.focus !== undefined) F = [...q.pro, ...q.con].find((o) => o.label === String(d.focus)) || null;
    if (!F) F = q[heavy][0] || q.pro[0] || q.con[0] || null;

    const heads = [], blocks = [], dashed = [], late = [];
    let face = null, res = null;
    ['pro', 'con'].forEach((s) => {
      const x = xOf[s], isHeavy = s === heavy;
      // 머리: 부호 원 + 열 이름 (+ 외 n개)
      const r0 = hs * 0.62, cx = x + r0, cy = headH * 0.42;
      const hg = ctx.el('g');
      let on = 'on-s1';
      if (isHeavy) on = ctx.onClass(ctx.focusFill(hg, { d: `M${cx - r0} ${cy}a${r0} ${r0} 0 1 0 ${r0 * 2} 0a${r0} ${r0} 0 1 0 ${-r0 * 2} 0Z` }, { dir: 'y' }), cx, cy);
      else ctx.el('circle', { class: ctx.step(0), cx, cy, r: r0 }, hg);
      ctx.text(hg, s === 'pro' ? '+' : '−', { x: cx, y: cy + hs * 0.02, size: hs, cls: 'viz-in-value ' + on, anchor: 'middle', weight: 700, keep: false });
      const nt = ctx.text(hg, names[s], { x: cx + r0 + hs * 0.5, y: cy, size: hs, cls: isHeavy ? 'viz-label is-focus' : 'viz-label', weight: 700, maxW: cw - r0 * 2 - hs * 4, keep: false });
      nt.style.fontWeight = 700;
      if (hidden[s]) ctx.text(hg, `외 ${hidden[s]}개`, { x: x + cw, y: cy, size: as, cls: 'viz-tick', anchor: 'end', keep: false });
      heads.push(hg);

      // 점선 칸: 수치로 잡지 않은 항목
      u[s].forEach((o, i) => {
        const y = headH + i * (hu + vg), g = ctx.el('g');
        ctx.el('rect', { class: 'viz-outline is-plan', x: x + 0.75, y: y + 0.75, width: cw - 1.5, height: hu - 1.5, rx: rad * 1.5 }, g);
        ctx.text(g, o.label, { x: x + padX, y: y + hu / 2, size: fs, cls: 'viz-label', maxW: cw - padX * 2, keep: false });
        dashed.push(g);
      });

      // 무더기: 큰 항목이 바닥
      let yb = H;
      q[s].forEach((o, i) => {
        const h = hOf(o), y = yb - h, box = { x, y, w: cw, h };
        yb = y - vg;
        const sgn = s === 'pro' ? 1 : -1;
        if (o === F) {
          face = ctx.focusFill(ctx.svg, { ...box, r: rad * 2.5 }, { dir: 'y' });
          const base = { box, value: sgn * o.v, sign: true, digits: o.v % 1 ? 1 : 0, unit, on: face, out: 'none', align: 'bl' };
          res = ctx.numberIn(ctx.svg, { ...base, label: o.label, sub: o.desc || undefined, min: ctx.fs(34), shrink: false });
          if (!res.g && o.desc) res = ctx.numberIn(ctx.svg, { ...base, label: o.label, min: ctx.fs(30), shrink: false });
          if (!res.g) res = ctx.numberIn(ctx.svg, { ...base, label: o.label, min: ctx.fs(22), shrink: false });
          if (!res.g) res = ctx.numberIn(ctx.svg, { ...base, min: ctx.fs(20) });
          return;
        }
        const st = Math.min(3, 1 + i - (F && F.side === s && q[s].indexOf(F) < i ? 1 : 0));
        const g = ctx.el('g');
        ctx.el('rect', { class: ctx.step(st), x, y, width: cw, height: h, rx: rad * 1.5 }, g);
        const onS = `on-s${st + 1}`, pad = padX, padY = ctx.clamp(h * 0.16, 6, 18);
        const valT = (sgn > 0 ? '+' : '−') + ctx.fmt(o.v, { unit: false, digits: o.v % 1 ? 1 : 0 }) + (unit ? ' ' + unit : '');
        const vw = ctx.measure(valT, { size: vsz, cls: 'viz-in-value', weight: 700 });
        const vMax = Math.min(vw, (cw - pad * 3) * 0.5), room = cw - pad * 3 - vMax;
        const lh = fs * 1.25;
        const descOk = o.desc && h >= padY * 2 + lh + as * 1.5 && ctx.measure(o.desc, { size: as, cls: 'viz-in-label' }) <= cw - pad * 2;
        const ty = descOk ? y + padY + lh * 0.5 : y + h / 2;
        ctx.text(g, o.label, { x: x + pad, y: ty, size: fs, cls: 'viz-in-label ' + onS, weight: 650, maxW: Math.max(8, room), keep: false });
        ctx.text(g, valT, { x: x + cw - pad, y: ty, size: vsz, cls: 'viz-in-value ' + onS, anchor: 'end', weight: 700, maxW: vMax + 1, keep: false });
        if (descOk) ctx.text(g, o.desc, { x: x + pad, y: ty + lh * 0.5 + as * 0.85, size: as, cls: 'viz-in-label ' + onS, keep: false });
        blocks.push(g);
      });
    });

    const t1 = ctx.enter(face, { kind: 'grow', axis: 'y', delay: 120, duration: 650 });
    ctx.enter(res && res.g, { kind: 'fade', dy: 8, delay: t1 - 150, duration: 420 });
    ctx.enter(blocks, { kind: 'grow', axis: 'y', delay: 200, stagger: 90, duration: 520 });
    ctx.enter(heads, { kind: 'fade', delay: 0, duration: 400 });
    ctx.enter(dashed, { kind: 'fade', delay: t1, stagger: 60, duration: 380 });
  }
});
