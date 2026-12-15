/* 시도 타일 격자 지도: 시도 17곳을 같은 크기 칸으로 대략의 위치에 놓고 값 순위대로 짙게 칠함. 경기는 서울·인천을 감싸는 넓은 땅이라 2×2 칸.
   강조 시도 칸은 강조 면으로 칠해 그 안에 이름·몫·값, 나머지 칸은 안에 약칭과 그 아래 값. 이름이 지도에 없으면 같은 칸 격자로 줄 세움. 킷 v1.2 */
VIZ.define({
  schema: { rows: { min: 1, max: 20, row: { label: 'text', value: 'num' } } },
  fields: { sub: 'text?' },
  draw(ctx, d) {
    const { W, H } = ctx;
    if (W < 120 || H < 80) return ctx.empty('그릴 자리가 너무 좁음');
    // 칸 자리 [열, 줄, 폭, 높이]. 서쪽이 왼쪽, 북쪽이 위
    const POS = {
      서울: [0, 0, 1, 1], 인천: [0, 1, 1, 1], 경기: [1, 0, 2, 2], 강원: [3, 0, 1, 1],
      충북: [3, 1, 1, 1], 경북: [4, 1, 1, 1], 충남: [1, 2, 1, 1], 세종: [2, 2, 1, 1],
      대전: [3, 2, 1, 1], 대구: [4, 2, 1, 1], 울산: [5, 2, 1, 1], 전북: [2, 3, 1, 1],
      경남: [3, 3, 1, 1], 부산: [4, 3, 1, 1], 제주: [0, 4, 1, 1], 광주: [1, 4, 1, 1], 전남: [2, 4, 1, 1]
    };
    const ALIAS = { 충청북도: '충북', 충청남도: '충남', 전라북도: '전북', 전북특별자치도: '전북', 전라남도: '전남', 경상북도: '경북', 경상남도: '경남' };
    const keyOf = (s) => ALIAS[s] || (POS[s] ? s : (POS[s.slice(0, 2)] && s.length <= 7 ? s.slice(0, 2) : ''));

    // 이름이 같은 행은 처음 것만
    const seen = new Set();
    const rows = d.rows.filter((r) => { const k = String(r.label); if (seen.has(k)) return false; seen.add(k); return true; });
    const fi = ctx.focus(rows);
    const keys = rows.map((r) => keyOf(String(r.label)));
    const geo = keys.every((k) => k) && new Set(keys).size === keys.length;

    // 자리 정하기: 지도 자리 또는 같은 칸 격자(강조 칸 2×2를 왼쪽 위에)
    let cells, C, R;
    if (geo) {
      cells = rows.map((r, i) => POS[keys[i]]);
      C = Math.max(...cells.map((p) => p[0] + p[2]));
      R = Math.max(...cells.map((p) => p[1] + p[3]));
    } else {
      const n = rows.length + (fi >= 0 ? 3 : 0);
      C = Math.max(2, Math.round(Math.sqrt(n * W / H / 2)));
      R = Math.ceil(n / C);
      const used = new Set();
      const take = (c, r) => used.add(c + ',' + r);
      cells = [];
      if (fi >= 0) { cells[fi] = [0, 0, 2, 2]; take(0, 0); take(1, 0); take(0, 1); take(1, 1); }
      let k = 0;
      rows.forEach((r, i) => {
        if (i === fi) return;
        while (used.has((k % C) + ',' + Math.floor(k / C))) k++;
        cells[i] = [k % C, Math.floor(k / C), 1, 1];
        take(k % C, Math.floor(k / C));
      });
      R = Math.max(R, ...cells.map((p) => p[1] + p[3]));
    }

    const gap = ctx.clamp(Math.min(W, H) * 0.018, 4, 10);
    const th = (H - gap * (R - 1)) / R;
    let tw = (W - gap * (C - 1)) / C;
    tw = Math.min(tw, th * 2.4);
    const x0 = (W - (tw * C + gap * (C - 1))) / 2;
    const boxOf = (p) => ({ x: x0 + p[0] * (tw + gap), y: p[1] * (th + gap), w: p[2] * tw + (p[2] - 1) * gap, h: p[3] * th + (p[3] - 1) * gap });
    const rad = Math.max(parseFloat(ctx.css('--mark-radius')) || 0, 2);

    // 값 순위 → 명도 단계(높을수록 짙음)
    const others = rows.map((r, i) => i).filter((i) => i !== fi).sort((a, b) => rows[b].value - rows[a].value);
    const stepOf = (i) => Math.min(4, Math.floor(others.indexOf(i) * 5 / Math.max(1, others.length)));
    const total = rows.reduce((s, r) => s + Math.max(0, r.value), 0);
    const unit = d.unit || '';

    const tiles = [];
    const fc = fi >= 0 ? boxOf(cells[fi]) : null;
    const dist = (b) => fc ? Math.hypot(b.x + b.w / 2 - fc.x - fc.w / 2, b.y + b.h / 2 - fc.y - fc.h / 2) : 0;
    const order = [];
    rows.forEach((r, i) => {
      if (i === fi) return;
      const b = boxOf(cells[i]), st = stepOf(i);
      const g = ctx.el('g');
      const rect = ctx.el('rect', { class: ctx.step(st), x: b.x, y: b.y, width: b.w, height: b.h, rx: rad }, g);
      ctx.el('title', null, rect).textContent = `${r.label} ${ctx.fmt(r.value)}`;
      const name = geo ? keys[i] : String(r.label);
      let ok = false;
      for (const t of [{ label: name, value: r.value, layout: 'stack' }, { label: name, value: r.value, layout: 'row' }]) {
        const li = ctx.labelIn(g, { box: b, ...t, unit, format: d.format, digits: 0, step: st + 1, out: 'none' });
        if (li.inside) { ok = true; break; }
        li.g.remove();
      }
      if (!ok) {
        // 좁은 칸: 여백을 줄여 약칭 아래 값을 두 줄로, 그래도 안 되면 약칭만
        const s = ctx.fs(16), pad = ctx.clamp(Math.min(b.w, b.h) * 0.14, 4, 10), on = ' on-s' + (st + 1);
        const vs = ctx.fmt(r.value, { unit, digits: 0 }), mw = Math.max(8, b.w - pad * 2);
        if (b.h >= s * 2.5 + pad && ctx.measure(vs, { size: s, cls: 'viz-in-value' }) <= mw) {
          ctx.text(g, name, { x: b.x + pad, y: b.y + pad + s * 0.6, size: s, cls: 'viz-in-label' + on, maxW: mw, keep: false });
          ctx.text(g, vs, { x: b.x + pad, y: b.y + pad + s * 1.85, size: s, cls: 'viz-in-value' + on, keep: false });
        } else if (b.h >= s * 1.2) ctx.text(g, name, { x: b.x + pad, y: b.y + b.h / 2, size: s, cls: 'viz-in-label' + on, maxW: mw, keep: false });
      }
      tiles.push(g);
      order.push(dist(b));
    });

    // 강조 칸: 강조 면 + 이름·몫·값
    let face = null, num = null;
    if (fi >= 0) {
      const r = rows[fi], b = fc;
      face = ctx.focusFill(ctx.svg, { x: b.x, y: b.y, w: b.w, h: b.h, r: rad * 2 }, { dir: 'x' });
      ctx.el('title', null, face).textContent = `${r.label} ${ctx.fmt(r.value)}`;
      const label = ctx.clip(geo ? keys[fi] : String(r.label), b.w * 0.8, { size: ctx.fs(24), cls: 'viz-in-name' });
      const share = total > 0 && r.value > 0 ? `전체 매출의 ${ctx.fmt(r.value / total * 100, { format: 'percent', digits: 0 })}` : '';
      const sub = d.sub !== undefined ? d.sub : share;
      // 근거 글이 숫자를 30% 넘게 줄이면 근거 글을 뺌
      const put = (t) => ctx.numberIn(ctx.svg, { box: b, value: r.value, unit, format: d.format, digits: 0, on: face, out: 'none', ...t });
      for (const t of [{ label, sub }, { label }, {}, { min: ctx.fs(20) }]) {
        const res = put(t);
        if (!res.g) continue;
        if (t.sub) {
          const alt = put({ label });
          if (alt.g && alt.size > res.size / 0.7) { res.g.remove(); num = alt; break; }
          if (alt.g) alt.g.remove();
        }
        num = res; break;
      }
    }

    // 등장: 강조 칸 → 숫자 → 가까운 칸부터 퍼지듯
    const t0 = face ? ctx.enter(face, { kind: 'fade', duration: 450 }) : 0;
    ctx.enter(num && num.g, { kind: 'fade', delay: t0 - 150, duration: 350, dy: 6 });
    const maxD = Math.max(1, ...order);
    tiles.forEach((g, k) => ctx.enter(g, { kind: 'fade', delay: 200 + order[k] / maxD * 500, duration: 320 }));
  }
});
