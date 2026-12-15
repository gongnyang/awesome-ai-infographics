/* 기간별 쌓은 막대: 강조 계열을 모든 막대 바닥에 깔고 그 층끼리 옅은 띠로 이어 몫이 자라는 길을 보임.
   강조 기간 막대만 넓혀 바닥 층을 강조 면으로, 그 안에 값. 막대 꼭대기 뚜껑 안에 합계. 계열 이름은 강조 막대 층 안(범례 없음). 킷 v1.2 */
VIZ.define({
  schema: { rows: { min: 1, max: 8, row: { label: 'text', values: 'list' } } },
  fields: { series: 'list?', focusSeries: 'text?', digits: 'num?' },
  draw(ctx, d) {
    const { W, H } = ctx;
    const fs = ctx.fs(16), vs = ctx.fs(17), cs = ctx.fs(16);
    // 값 표기 자릿수: digits(기본 0)
    const dg = Number.isFinite(d.digits) ? ctx.clamp(Math.round(d.digits), 0, 4) : 0;
    const val = (v) => { const x = typeof v === 'number' ? v : Number(v); return v !== null && v !== '' && isFinite(x) ? Math.max(0, x) : 0; };
    const k = Math.min(5, Math.max(1, ...d.rows.map((r) => r.values.length)));
    const series = Array.from({ length: k }, (_, i) => {
      const s = Array.isArray(d.series) ? d.series[i] : undefined;
      return typeof s === 'string' || typeof s === 'number' ? String(s) : `계열 ${i + 1}`;
    });
    const rows = d.rows.map((r) => {
      const v = series.map((_, i) => val(r.values[i]));
      return { label: r.label, v, value: v.reduce((a, b) => a + b, 0) };
    });
    const n = rows.length;
    const maxT = Math.max(...rows.map((r) => r.value));
    if (!(maxT > 0)) return ctx.empty('기간 합계가 모두 0');

    // 강조 기간: 지정 없으면 마지막
    let fi = d.focus === undefined || d.focus === null || d.focus === '' ? n - 1 : ctx.focus(rows, undefined, { fallback: 'none' });
    if (fi < 0) fi = n - 1;
    // 강조 계열: 지정 이름, 없으면 첫 기간보다 강조 기간 몫이 가장 크게 늘어난 계열
    const share = (r, j) => ctx.div(r.v[j], r.value);
    let sj = typeof d.focusSeries === 'string' ? series.indexOf(d.focusSeries) : -1;
    if (sj < 0) {
      let best = -Infinity;
      series.forEach((_, j) => {
        const g = n > 1 && fi > 0 ? share(rows[fi], j) - share(rows[0], j) : rows[fi].v[j];
        if (g > best) { best = g; sj = j; }
      });
    }
    const order = [sj, ...series.map((_, j) => j).filter((j) => j !== sj)];   // 바닥부터
    const stepOf = (j) => (j === sj ? 0 : Math.min(4, 1 + order.indexOf(j)));

    // 판 나눔: 아래 기간 이름 줄, 막대 위 합계 뚜껑
    const labH = fs * 2.1, capH = ctx.clamp(cs * 2.2, 26, 46);
    const lg = ctx.clamp(H * 0.006, 2, 4);
    const y0 = H - labH;

    // 폭: 강조 막대 2.4칸(판 폭 34%까지), 막대 사이 틈은 띠가 보이게 칸의 55%
    const gapF = n > 1 ? 0.55 : 0, wf = 2.4;
    let unitW = W / (n - 1 + wf + (n - 1) * gapF);
    if (n > 1 && unitW * wf > W * 0.34) unitW = (W - W * 0.34) / (n - 1 + (n - 1) * gapF);
    const gap = unitW * gapF;
    const fw = n > 1 ? Math.min(unitW * wf, W * 0.34) : Math.min(W, W * 0.5);
    const used = unitW * (n - 1) + fw + gap * (n - 1);
    const rad = Math.min(parseFloat(ctx.css('--mark-radius')) || 0, unitW / 5);
    // 높이: 강조 막대 뚜껑(capF)까지 판 위에 들어가게. 얇아서 이름·값이 안 들어가는 강조 막대 층은 뚜껑 안 합계 아래 범례 줄로
    const layout = (capF) => {
      const avail = Math.max(10, y0 - Math.max(capH, capF) - lg);
      let xx = Math.max(0, (W - used) / 2);
      return rows.map((r, i) => {
        const w = i === fi ? fw : unitW, x = xx;
        xx += w + gap;
        let yb = y0;
        const layers = order.map((j) => {
          const h = ctx.div(r.v[j], maxT) * avail;
          const box = { x, y: yb - h, w, h };
          yb -= h;
          return { j, box };
        });
        return { x, w, layers, stackTop: yb };
      });
    };
    const layerBox = (b, li) => ({ x: b.x, y: b.y, w: b.w, h: Math.max(1, b.h - (li > 0 ? lg : 0)) });
    const tries = (j, v) => [{ label: series[j], value: v, layout: 'row' }, { label: series[j], value: v, layout: 'stack' }];
    const lostOf = (g) => {
      const tmp = ctx.el('g'), out = [];
      g.layers.forEach((L, li) => {
        if (L.j === sj) return;
        const v = rows[fi].v[L.j];
        if (L.box.h <= 0) { if (v > 0) out.push(L.j); return; }
        const ok = tries(L.j, v).some((t) => ctx.labelIn(tmp, { box: layerBox(L.box, li), step: stepOf(L.j) + 1, out: 'none', digits: dg, ...t }).inside);
        if (!ok) out.push(L.j);
      });
      tmp.remove();
      return out;
    };
    const legSt = { size: cs, cls: 'viz-in-label' };
    // 범례 글: 위 층부터(막대에 쌓인 차례대로 읽히게), 두 줄까지
    const legend = (js, lines) => ctx.wrap(js.slice().sort((p, q) => order.indexOf(q) - order.indexOf(p))
      .map((j) => `${series[j]} ${ctx.fmt(rows[fi].v[j], { unit: false, digits: dg })}`).join(' · '), fw - 16, legSt, lines);
    let capF = capH, geo = layout(capF), lost = lostOf(geo[fi]);
    for (let a = 0; a < 3 && lost.length; a++) {
      const need = capH + legend(lost, 2).length * cs * 1.25;
      if (need <= capF) break;
      capF = need;
      geo = layout(capF);
      lost = lostOf(geo[fi]);
    }
    const legLines = lost.length ? legend(lost, Math.max(1, Math.floor((capF - capH) / (cs * 1.25) + 1e-6))) : [];

    const bands = [], marks = [], late = [], caps = [];
    let face = null, num = null;

    // 강조 계열 층끼리 잇는 띠(바닥선부터)
    for (let i = 0; i + 1 < n; i++) {
      const a = geo[i].layers[0].box, b = geo[i + 1].layers[0].box;
      if (a.h <= 0 && b.h <= 0) continue;
      const dd = `M${a.x + a.w},${a.y + lg / 2} L${b.x},${b.y + lg / 2} L${b.x},${y0} L${a.x + a.w},${y0} Z`;
      bands.push(ctx.el('path', { class: ctx.step(0), d: dd, opacity: ctx.theme === 'glow' ? 0.5 : 0.3 }));
    }

    // 층
    geo.forEach((g, i) => {
      g.layers.forEach((L, li) => {
        const b = L.box;
        if (b.h <= 0) return;
        const hh = Math.max(1, b.h - (li > 0 ? lg : 0));
        const box = { x: b.x, y: b.y, w: b.w, h: hh };
        if (i === fi && L.j === sj) {
          face = ctx.focusFill(ctx.svg, { x: box.x, y: box.y, w: box.w, h: box.h, r: rad * 1.4 }, { dir: 'y' });
          marks.push(face);
          L.draw = box;
          return;
        }
        const st = stepOf(L.j);
        marks.push(ctx.el('rect', { class: ctx.step(st), x: box.x, y: box.y, width: box.w, height: box.h, rx: Math.min(rad, box.h / 2) }));
        const v = rows[i].v[L.j];
        if (i === fi) {
          // 강조 막대의 다른 층: 계열 이름 + 값
          if (lost.includes(L.j)) return;
          for (const t of tries(L.j, v)) {
            const res = ctx.labelIn(ctx.svg, { box, step: st + 1, out: 'none', digits: dg, ...t });
            if (res.inside) { late.push(res.g); break; }
            res.g.remove();
          }
        } else {
          const vt = ctx.fmt(v, { unit: false, digits: dg });
          const vw = ctx.measure(vt, { size: vs, cls: 'viz-in-value' });
          if (box.w >= vw + 10 && box.h >= vs * 1.35) {
            late.push(ctx.text(ctx.svg, vt, { x: box.x + box.w / 2, y: box.y + box.h / 2, size: vs, cls: 'viz-in-value on-s' + (st + 1), anchor: 'middle', keep: false }));
          }
        }
      });
    });

    // 강조 층 안 숫자: 값 + 계열 이름 + 기간 합계 대비 몫
    const fl = geo[fi].layers[0].draw;
    if (fl) {
      const r = rows[fi], v = r.v[sj];
      const pct = Math.round(share(r, sj) * 100);
      const sub = `${r.label} 합계의 ${pct}%`;
      const base = { box: fl, value: v, digits: dg, unit: d.unit || '', on: face, out: 'none', align: 'bl' };
      for (const o of [{ label: series[sj], sub }, { label: series[sj] }, {}, { min: ctx.fs(22) }]) {
        const res = ctx.numberIn(ctx.svg, { ...base, ...o });
        if (res.g) { num = res; break; }
      }
      if (!num) {
        const t = ctx.text(ctx.svg, ctx.fmt(v, { digits: dg }), { x: fl.x + fl.w / 2, y: fl.y + fl.h / 2, size: vs, cls: 'viz-in-value ' + ctx.onClass(face), anchor: 'middle', maxW: fl.w - 6 });
        if (fl.h >= vs * 1.2) late.push(t); else t.remove();
      }
    }

    // 뚜껑: 막대 꼭대기 위 같은 폭의 칸, 안에 합계
    geo.forEach((g, i) => {
      if (rows[i].value <= 0) return;
      const ch = i === fi && legLines.length ? capF : capH;
      const box = { x: g.x, y: g.stackTop - lg - ch, w: g.w, h: ch };
      let cap, cls;
      if (i === fi) {
        cap = ctx.focusFill(ctx.svg, { x: box.x, y: box.y, w: box.w, h: box.h, r: rad * 1.4 }, { dir: 'y', soft: true });
        cls = 'viz-in-value ' + ctx.onClass(cap);
      } else {
        cap = ctx.el('rect', { class: 'viz-row', x: box.x, y: box.y, width: box.w, height: box.h, rx: Math.min(rad, box.h / 2) });
        cls = 'viz-in-value on-bg';
      }
      caps.push(cap);
      const tot = ctx.fmt(rows[i].value, { digits: dg });
      const txt = i === fi && ctx.measure('합계 ' + tot, { size: cs, cls: 'viz-in-value' }) <= box.w - 16 ? '합계 ' + tot : tot;
      const tw = ctx.measure(txt, { size: cs, cls: 'viz-in-value' });
      if (tw <= box.w - 6) caps.push(ctx.text(ctx.svg, txt, { x: box.x + box.w / 2, y: box.y + (ch > capH ? cs * 1.05 : box.h / 2), size: cs, cls, anchor: 'middle', keep: false }));
      // 강조 막대 뚜껑: 합계 아래 범례 줄(층 안에 못 넣은 계열 이름과 값)
      if (i === fi && legLines.length) {
        const ly = box.y + cs * 2.35 + (legLines.length - 1) * cs * 0.625;
        caps.push(ctx.text(ctx.svg, legLines.join(' '), { x: box.x + box.w / 2, y: ly, size: cs, cls: cls.replace('viz-in-value', 'viz-in-label'), anchor: 'middle', maxW: box.w - 16, lines: legLines.length, keep: false }));
      }
    });

    // 기간 이름: 막대 아래
    geo.forEach((g, i) => {
      const isF = i === fi;
      late.push(ctx.text(ctx.svg, rows[i].label, { x: g.x + g.w / 2, y: y0 + labH * 0.5, size: isF ? ctx.fs(18) : fs, cls: isF ? 'viz-label is-focus' : 'viz-tick', anchor: 'middle', maxW: g.w + gap * 0.9 }));
    });

    // 등장: 띠·막대 → 강조 숫자 → 뚜껑·글자
    const t0 = ctx.enter(marks, { kind: 'grow', axis: 'y', delay: 150, stagger: Math.min(40, 500 / Math.max(1, marks.length)), duration: 550 });
    ctx.enter(bands, { kind: 'fade', delay: 300, stagger: 80, duration: 600 });
    ctx.enter(num && num.g, { kind: 'fade', delay: t0 - 150, dy: 10, duration: 450 });
    ctx.enter(caps, { kind: 'fade', delay: t0 - 100, dy: 6, duration: 400 });
    ctx.enter(late, { kind: 'fade', delay: t0, duration: 400 });
  }
});
