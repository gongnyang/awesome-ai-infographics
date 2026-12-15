/* 순위 막대: 값 큰 순 가로 막대. 이름은 막대 앞에 오른쪽 맞춤, 값은 막대 끝에 붙임.
   1등(또는 focus 줄)만 두꺼운 강조 면으로 키워 그 안에 값과 비교 기준을 넣음. 비교값(전 기간·목표)이 있으면 줄마다 세로 눈금.
   칸이 낮으면 줄 높이를 글자 높이까지 줄이고, 그래도 모자라면 아래 줄부터 '외 n개'로 접음.
   좁은 칸(400px 안팎)에서 긴 이름은 글자를 줄이고, 그래도 넘치면 두 줄로 접고, 줄이 낮으면 끝을 줄임표로. 킷 v1.2 */
VIZ.define({
  schema: { rows: { min: 1, max: 10, row: { label: 'text', value: 'num', compare: 'num?' } } },
  fields: { compareLabel: 'text?' },
  draw(ctx, d) {
    const { W, H } = ctx;
    let rows = d.rows.map((r, i) => ({ label: r.label, value: Math.max(0, r.value), compare: Number.isFinite(r.compare) ? Math.max(0, r.compare) : null, i }));
    rows.sort((a, b) => b.value - a.value || a.i - b.i);
    let fi = ctx.focus(rows);
    const rad = parseFloat(ctx.css('--mark-radius')) || 0;
    const ls = ctx.fs(16), vs = ctx.fs(17);
    const digitsOf = (v) => (Math.abs(v) >= 10 || Number.isInteger(v) ? 0 : 1);
    const valText = (v) => ctx.fmt(v, { digits: digitsOf(v) });
    let hidden = ctx.more.rows || 0;

    const capW = W * (ctx.narrow || W < 700 ? 0.42 : 0.3);
    const natW = (size) => Math.max(...rows.map((r) => ctx.measure(r.label, { size, cls: 'viz-label is-focus' })));
    const lsFloor = Math.min(ls, Math.max(12, Math.ceil(13 / (ctx.scale || 1))));
    let nls = ls;
    while (nls > lsFloor && natW(nls) + 4 > capW) nls--;
    const measured = natW(nls);
    const nameW = Math.min(capW, measured * 1.06 + 4);
    const nameLines = measured > nameW ? 2 : 1;

    // 세로 배분: 강조 줄 fh, 나머지 rh, 사이 gap
    const rhMin = Math.max(vs * 1.22, nls * (nameLines === 2 ? 2.35 : 1.22));
    const fhMin = Math.max(rhMin * 1.7, ctx.fs(36) * 1.25);
    const plan = (m) => {
      const rest = fi < 0 ? m : m - 1;
      const extra = hidden ? rhMin : 0;
      let gap = ctx.clamp(H * 0.022, 4, 12);
      let fh = fi < 0 ? 0 : (m === 1 ? Math.min(H, 160) : ctx.clamp(H * 0.34, fhMin, 220));
      let rh = rest ? (H - extra - fh - gap * (m - 1)) / rest : 0;
      if (rest && rh < rhMin) {
        gap = 2;
        rh = rhMin;
        if (fi >= 0) fh = H - extra - rest * rh - gap * (m - 1);
      }
      if (rest && rh > 52) {
        rh = 52;
        if (fi >= 0) fh = Math.min(Math.max(fh, H * 0.42), H - extra - rest * rh - gap * (m - 1));
      }
      const used = fh + rest * rh + gap * (m - 1) + extra;
      return { rest, gap, fh, rh, used, ok: used <= H + 0.5 && (fi < 0 || fh >= fhMin) };
    };
    let p = plan(rows.length);
    while (!p.ok && rows.length > 1) {
      // 아래 줄부터 접음(강조 줄은 남김)
      let cut = rows.length - 1;
      if (cut === fi) cut -= 1;
      if (cut < 0) break;
      rows.splice(cut, 1);
      if (fi > cut) fi -= 1;
      hidden += 1;
      p = plan(rows.length);
    }
    const n = rows.length;

    // 가로: 이름 칸 | 막대 | 값
    const gx = nls * 0.6;
    const x0 = nameW + gx;
    const valW = Math.min(W * 0.28, Math.max(...rows.map((r, k) => (k === fi ? 0 : ctx.measure(valText(r.value), { size: vs, cls: 'viz-value' }))), 0));
    const barMax = Math.max(20, W - x0 - (valW ? valW + gx : 0));
    const vmax = Math.max(d.max > 0 ? d.max : 0, ...rows.map((r) => Math.max(r.value, r.compare || 0)), 0) || 1;
    const xOf = (v) => x0 + Math.min(v, vmax) / vmax * barMax;

    let y = Math.max(0, (H - p.used) / 2);
    const bars = [], late = [], ticks = [];
    let face = null, block = null;
    rows.forEach((r, k) => {
      const isF = k === fi, h = isF ? p.fh : p.rh, w = Math.max(r.value > 0 ? 2 : 0, xOf(r.value) - x0), cy = y + h / 2;
      late.push(ctx.text(ctx.svg, r.label, { x: nameW, y: cy, size: nls, cls: 'viz-label' + (isF ? ' is-focus' : ''), anchor: 'end', maxW: nameW, lines: nameLines, lineHeight: 1.12 }));
      let end = x0 + w;
      const markH = isF ? Math.min(h, H / 6, ctx.fs(44) * 2) : Math.min(h * 0.32, 10);
      if (isF) {
        const faceH = markH;
        const faceY = cy - faceH / 2;
        face = ctx.focusFill(ctx.svg, { x: x0, y: faceY, w, h: faceH, r: Math.min(rad * 2, faceH / 2) }, { dir: 'x' });
        bars.push(face);
        const sub = r.compare !== null ? `${d.compareLabel ? d.compareLabel + ' ' : ''}${valText(r.compare)}` : undefined;
        const res = ctx.numberIn(ctx.svg, { box: { x: x0, y: faceY, w, h: faceH }, value: r.value, unit: d.unit || '', digits: digitsOf(r.value), sub, on: face, out: 'none', min: Math.min(ctx.fs(30), Math.max(12, faceH - 22)) });
        if (res.inside && res.g) { late.push(res.g); block = res.block; }
        else late.push(ctx.text(ctx.svg, valText(r.value), { x: end + gx, y: cy, size: ctx.fs(vs * 1.6), cls: 'viz-value is-focus', maxW: Math.max(vs, W - end - gx) }));
      } else {
        const thickness = markH;
        bars.push(ctx.el('rect', { class: 'viz-cap', x: x0, y: cy - thickness / 2, width: w, height: thickness, rx: thickness / 2 }));
      }
      if (r.compare !== null) {
        const tx = xOf(r.compare), tw = Math.max(2, Math.min(3, h * 0.12));
        const inFace = isF && tx < x0 + w - tw;
        const ov = Math.min(2, Math.max(0, p.gap / 2 - 0.5));
        // 강조 면 안에서 숫자 덩어리와 겹치면 위·아래 짧은 눈금으로 나눔
        const segs = isF && block && tx + tw / 2 > block.x - 4 && tx - tw / 2 < block.x + block.w + 4
          ? [[cy - markH / 2 - ov, block.y - 4], [block.y + block.h + 4, cy + markH / 2 + ov]] : [[cy - markH / 2 - ov, cy + markH / 2 + ov]];
        segs.forEach(([a, b]) => {
          if (b - a < 4) return;
          ticks.push(ctx.el('rect', { class: 'rk-tick' + (inFace ? ' is-on' : ''), x: tx - tw / 2, y: a, width: tw, height: b - a, rx: tw / 2 }));
        });
        if (!isF) end = Math.max(end, tx + tw / 2);
      }
      if (!isF) late.push(ctx.text(ctx.svg, valText(r.value), { x: end + gx, y: cy, size: vs, cls: 'viz-value', maxW: Math.max(vs, W - end - gx) }));
      y += h + p.gap;
    });
    if (hidden) late.push(ctx.text(ctx.svg, `외 ${hidden}개`, { x: nameW, y: y + rhMin * 0.45 - p.gap, size: ls, cls: 'viz-tick', anchor: 'end' }));

    const grown = ctx.enter(bars, { kind: 'grow', delay: 150, stagger: Math.min(90, 800 / n), duration: 600 });
    ctx.enter(ticks, { kind: 'fade', delay: grown ? grown - 250 : 0, duration: 380 });
    ctx.enter(late, { kind: 'fade', delay: grown ? grown - 300 : 0, duration: 420 });
  }
});
