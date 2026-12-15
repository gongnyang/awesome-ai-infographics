/* 기간 요약 표(IR 실적 요약): 지표마다 한 줄, 기간 5-6 열 뒤에 전기 대비·전년 대비 증감 열.
   칠한 띠·칸 없이 가는 줄(1px)과 여백으로 줄을 나누고, 이번 기간 열은 굵은 글자, 지난 기간은 옅은 글자로 가름. 결론 지표의 이번 기간 칸 하나만 강조 면, 그 안에 값.
   좁은 칸: 글자·줄 높이를 먼저 줄이고, 강조 줄을 다른 줄 높이로 낮추고, 그래도 폭이 모자라면 오래된 기간 열부터 「외 n개 기간」으로,
   높이가 모자라면 넘치는 지표 줄만 「외 n개 지표」로 묶음. 킷 v1.4(viz-hair) */
VIZ.define({
  schema: { metrics: { min: 1, max: 200, row: { name: 'text', values: 'list', unit: 'text?', digits: 'num?', better: 'text?', sub: 'bool?' } } },
  fields: { periods: 'list', current: 'any?', lag: 'num?', headers: 'list?', digits: 'num?' },
  draw(ctx, d) {
    const { W, H } = ctx;
    const ok = (v) => typeof v === 'number' && isFinite(v);
    const toNum = (v) => (ok(v) ? v : typeof v === 'string' && v.trim() !== '' && isFinite(Number(v)) ? Number(v) : null);
    const per = d.periods.map((p) => (p === null || p === undefined ? '' : String(p)));
    const P = per.length;
    if (!P) return ctx.empty('기간이 없음');
    const dU = typeof d.unit === 'string' ? d.unit : '';
    const allDg = ok(d.digits) && d.digits >= 0 ? Math.min(3, Math.round(d.digits)) : null;
    const mets = d.metrics.map((m) => {
      const vals = per.map((_, k) => (Array.isArray(m.values) ? toNum(m.values[k]) : null));
      const own = ok(m.digits) && m.digits >= 0 ? Math.min(3, Math.round(m.digits)) : null;
      const dg = own !== null ? own : allDg !== null ? allDg : vals.every((v) => !ok(v) || Number.isInteger(v)) ? 0 : 1;
      const unit = typeof m.unit === 'string' ? m.unit : '';
      return { name: m.name, vals, dg, unit, cellUnit: unit && unit !== dU ? unit : '', ratio: unit === '%' || unit === '%p',
        up: m.better !== 'down', sub: m.sub === true };
    });
    if (!mets.some((m) => m.vals.some(ok))) return ctx.empty('값이 없음');

    // 이번 기간: 이름 또는 0부터 번호, 없으면 끝 기간
    let ci = P - 1;
    if (typeof d.current === 'number' && Number.isInteger(d.current) && d.current >= 0 && d.current < P) ci = d.current;
    else if (d.current !== undefined && d.current !== null) { const k = per.indexOf(String(d.current)); if (k >= 0) ci = k; }
    const lag = ok(d.lag) && d.lag >= 1 ? Math.round(d.lag) : 4;

    const hd = Array.isArray(d.headers) ? d.headers : [];
    const hText = (k, dflt) => (hd[k] === undefined || hd[k] === null ? dflt : String(hd[k]));
    const NAMEH = hText(0, '지표'), QH = hText(1, 'QoQ'), YH = hText(2, 'YoY');

    const NF = (v, m, compact) => {
      if (!ok(v)) return '–';
      const sgn = v < 0 ? '−' : '';
      if (compact && Math.abs(v) >= 1e4) return sgn + ctx.fmt(Math.abs(v), { format: 'compact', unit: false }) + m.cellUnit;
      return sgn + Math.abs(v).toLocaleString('ko-KR', { minimumFractionDigits: m.dg, maximumFractionDigits: m.dg }) + m.cellUnit;
    };
    // 증감: 비율 지표는 차이(%p), 나머지는 변화율(%). 비교 기간 값이 없거나 0 이하면 –
    const deltaOf = (m, back) => {
      const a = m.vals[ci], b = ci - back >= 0 ? m.vals[ci - back] : null;
      if (!ok(a) || !ok(b)) return null;
      if (m.ratio) return { v: a - b, u: '%p' };
      if (b <= 0) return null;
      return { v: (a - b) / b * 100, u: '%' };
    };
    const DF = (dl) => {
      if (!dl) return { s: '–', tone: 'flat' };
      const v = Math.round(dl.v * 10) / 10;
      const mag = Math.abs(v);
      const s = (v > 0 ? '▲' : v < 0 ? '▼' : '') + (mag >= 1000 ? ctx.fmt(mag, { format: 'compact', unit: false }) : mag.toLocaleString('ko-KR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })) + dl.u;
      return { s, v };
    };
    mets.forEach((m) => {
      m.q = DF(deltaOf(m, 1)); m.y = DF(deltaOf(m, lag));
      [m.q, m.y].forEach((x) => { x.tone = x.v === undefined || x.v === 0 ? 'flat' : (x.v > 0) === m.up ? 'good' : 'bad'; });
    });

    // 강조 지표: focus 이름 또는 번호, 'none'이면 없음, 없으면 첫 지표
    let fi = -1;
    const fo = d.focus;
    if (fo !== 'none' && fo !== false) {
      if (typeof fo === 'number' && Number.isInteger(fo) && fo >= 0 && fo < mets.length) fi = fo;
      else if (fo !== undefined && fo !== null) fi = mets.findIndex((m) => m.name === String(fo));
      if (fi < 0 || !ok(mets[fi].vals[ci])) fi = mets.findIndex((m) => ok(m.vals[ci]));
    }

    const sc = ctx.scale || 1;
    const f0 = ctx.fs(17), h0 = ctx.fs(15);
    const floor = Math.min(f0, Math.max(ctx.embed ? 12 : 14, Math.ceil(11.2 / sc)));
    const sizes = [];
    for (let s = f0; s >= floor; s -= 1) sizes.push(s);

    // 보일 기간 창: 이번 기간을 품고 끝 쪽부터 cap개
    const windowOf = (cap) => {
      const c = Math.max(1, Math.min(cap, P));
      let end = P - 1, start = Math.max(0, end - c + 1);
      if (ci < start) { start = ci; end = Math.min(P - 1, start + c - 1); }
      const ks = [];
      for (let k = start; k <= end; k++) ks.push(k);
      return ks;
    };
    // 보일 지표 줄: 앞쪽부터 cap개, 강조 줄은 꼭 남김
    const linesOf = (cap) => {
      const idx = mets.map((_, i) => i);
      let show = idx.slice(0, Math.max(1, cap));
      if (fi >= cap) show[show.length - 1] = fi;
      show = show.sort((a, b) => a - b);
      const lines = show.map((i) => ({ m: mets[i], focus: i === fi, more: false }));
      const hid = mets.length - show.length;
      if (hid > 0) lines.push({ m: null, focus: false, more: true, l: `외 ${hid}개 지표` });
      return lines;
    };

    const plan = (f, tier, compact, pCap, rCap, squeeze) => {
      const hf = Math.min(h0, f);
      const ks = windowOf(pCap), lines = linesOf(rCap), n = lines.length;
      const pHid = P - ks.length;
      const vS = { size: f, cls: 'viz-label' }, bS = { size: f, cls: 'viz-in-value' }, tS = { size: hf, cls: 'viz-tick' }, dS = { size: f, cls: 'viz-delta-text' };
      const padX = f * 1.3, ind = f * 1.1;
      const pw = ks.map((k) => {
        let w = ctx.measure(per[k], k === ci ? { size: hf, cls: 'viz-label is-focus' } : tS);
        lines.forEach((ln) => { if (ln.m) w = Math.max(w, ctx.measure(NF(ln.m.vals[k], ln.m, compact), k === ci ? bS : vS)); });
        w += padX;
        // 강조 칸(큰 강조 줄일 때): 줄 글자의 1.7배 숫자와 단위가 들어갈 폭
        if (k === ci && tier === 'tall' && fi >= 0) {
          const fm = mets[fi], N = Math.round(f * 2), u = fm.unit || dU;
          const fv = ok(fm.vals[ci]) ? Math.abs(fm.vals[ci]).toLocaleString('ko-KR', { minimumFractionDigits: fm.dg, maximumFractionDigits: fm.dg }) : '–';
          w = Math.max(w, ctx.measure(fv, { size: N, cls: 'viz-num' }) + (u ? ctx.measure(u, { size: Math.max(N * 0.4, 12), cls: 'viz-num-unit' }) + N * 0.04 : 0) + 26);
        }
        return w;
      });
      const dw = [QH, YH].map((h, j) => {
        let w = ctx.measure(h, tS);
        lines.forEach((ln) => { if (ln.m) w = Math.max(w, ctx.measure((j ? ln.m.y : ln.m.q).s, dS)); });
        return w + padX;
      });
      const nameHead = pHid ? `외 ${pHid}개 기간` : NAMEH;
      let nW = Math.min(W * 0.3, Math.max(ctx.measure(nameHead, tS), ...lines.map((ln) => (ln.m ? ctx.measure(ln.m.name, { size: ln.focus && tier === 'tall' ? Math.round(f * 1.2) : f, cls: 'viz-label is-focus' }) + (ln.m.sub ? ind : 0) : ctx.measure(ln.l, tS)))) + f);
      const gx = f * 1.2;
      let need = nW + pw.reduce((a, b) => a + b, 0) + gx + dw[0] + dw[1];
      if (need > W) {
        if (!squeeze) return { bad: 'w' };
        const nMin = Math.min(nW, f * 4.5);
        if (need - (nW - nMin) > W) return { bad: 'w' };
        nW -= need - W; need = W;
      }
      const headH = hf * 2.1;
      const avail = H - headH;
      const rowMin = tier === 'flat' ? f * 1.4 : f * 1.55, rowPref = f * 2.4;
      const hasF = lines.some((ln) => ln.focus);
      let rh, fh;
      if (tier === 'tall' && hasF) {
        const fhMin = f * 3;
        if (avail < fhMin + rowMin * (n - 1)) return { bad: 'h' };
        rh = Math.min(rowPref, (avail - fhMin) / Math.max(1, n - 1));
        fh = Math.min(avail - rh * (n - 1), Math.max(fhMin, avail * 0.3, f * 5.2));
      } else {
        rh = Math.min(rowPref, avail / n);
        if (rh < rowMin) return { bad: 'h' };
        fh = rh;
      }
      return { f, hf, tier: hasF ? tier : 'flat', compact, ks, lines, pHid, nameHead, pw, dw, nW, gx, need, headH, rh, fh, padX, ind };
    };

    const good = (p) => (p && !p.bad ? p : null);
    const pMax = Math.min(6, P), rMax = Math.min(12, mets.length);
    let L = null;
    for (const tier of ['tall', 'flat']) {
      for (const sz of sizes) { L = good(plan(sz, tier, false, pMax, rMax, false)); if (L) break; }
      if (L) break;
    }
    if (!L) L = good(plan(floor, 'flat', true, pMax, rMax, false));
    if (!L) {
      // 폭이 모자라면 오래된 기간 열부터, 높이가 모자라면 뒤쪽 지표 줄부터 묶음
      let pCap = pMax, rCap = rMax;
      for (let guard = 0; guard < 40 && !L; guard += 1) {
        // 이름 말줄임은 기간 열을 2개까지 줄인 뒤에만
        const sq = pCap <= 2;
        const p = good(plan(floor, 'tall', true, pCap, rCap, false)) || plan(floor, 'flat', true, pCap, rCap, sq);
        if (!p.bad) { L = p; break; }
        if (p.bad === 'w' && pCap > 1) pCap -= 1;
        else if (p.bad === 'h' && rCap > 1) rCap -= 1;
        else break;
      }
      if (!L) return ctx.empty('칸이 너무 작음');
    }

    const { f, hf, tier, compact, ks, lines, nameHead, pw, dw, nW, gx, need, headH, rh, fh, padX, ind } = L;
    const padR = padX * 0.45;
    const cur = ks.indexOf(ci);
    // 남는 폭: 이번 기간 열이 강조 숫자를 담을 만큼 먼저, 다음 숫자 열 고르게
    let spare = Math.max(0, W - need);
    const cw = pw.concat(dw);
    if (cur >= 0 && tier === 'tall') {
      const give = Math.min(spare * 0.4, cw[cur] * 0.8);
      cw[cur] += give; spare -= give;
    }
    const nGrow = Math.min(spare * 0.25, f * 3);
    spare -= nGrow;
    const gx2 = gx + Math.min(spare * 0.2, f * 1.5);
    spare -= gx2 - gx;
    for (let k = 0; k < cw.length; k++) cw[k] += spare / cw.length;
    const nW2 = nW + nGrow;
    const xs = [];
    let x = nW2;
    cw.forEach((w, k) => { if (k === ks.length) x += gx2; xs.push(x); x += w; });

    const n = lines.length;
    const used = headH + lines.reduce((a, ln) => a + (ln.focus && tier === 'tall' ? fh : rh), 0);
    let y = Math.max(0, (H - used) / 2);
    const y0 = y;
    y += headH;
    lines.forEach((ln) => { ln.y = y; ln.h = ln.focus && tier === 'tall' ? fh : rh; y += ln.h; });
    const yEnd = y;
    const rad = parseFloat(ctx.css('--mark-radius')) || 0;

    const bands = [], heads = [], rows = [];
    // 칠한 띠 없이 가는 줄: 머리 밑 1줄(진한 잉크 단계), 지표 사이 1px 테. 이번 기간 열은 글자 굵기로만 가름
    const xR = xs[xs.length - 1] + cw[cw.length - 1];
    bands.push(ctx.el('line', { class: 'viz-hair', x1: 0, x2: xR, y1: y0 + headH - 0.5, y2: y0 + headH - 0.5 }));
    lines.forEach((ln, li) => {
      if (li === lines.length - 1) return;
      const nx = lines[li + 1];
      if (ln.focus || nx.focus) return;  // 강조 칸 위아래는 여백으로 띄움
      const yy = ln.y + ln.h;
      bands.push(ctx.el('line', { class: 'viz-hair', x1: 0, x2: xR, y1: yy, y2: yy }));
    });
    bands.push(ctx.el('line', { class: 'viz-hair', x1: 0, x2: xR, y1: yEnd, y2: yEnd }));

    // 머리 줄
    const hy = y0 + headH * 0.5;
    heads.push(ctx.text(ctx.svg, nameHead, { x: 0, y: hy, size: hf, cls: 'viz-tick', maxW: nW2 - f * 0.5 }));
    ks.forEach((k, j) => heads.push(ctx.text(ctx.svg, per[k], { x: xs[j] + cw[j] - padR, y: hy, size: hf, cls: k === ci ? 'viz-label is-focus' : 'viz-tick', anchor: 'end', maxW: cw[j] - padR })));
    [QH, YH].forEach((h, j) => { const k = ks.length + j; heads.push(ctx.text(ctx.svg, h, { x: xs[k] + cw[k] - padR, y: hy, size: hf, cls: 'viz-tick', anchor: 'end', maxW: cw[k] - padR })); });

    let face = null, num = null;
    lines.forEach((ln, li) => {
      const cy = ln.y + ln.h / 2, grp = [];
      if (ln.more) {
        grp.push(ctx.text(ctx.svg, ln.l, { x: 0, y: cy, size: f, cls: 'viz-tick', maxW: nW2 + cw.reduce((a, b) => a + b, 0) }));
        rows.push(grp);
        return;
      }
      const m = ln.m;
      const ls = ln.focus && tier === 'tall' ? Math.round(f * 1.2) : f;
      const ix = m.sub ? ind : 0;
      grp.push(ctx.text(ctx.svg, m.name, { x: ix, y: cy, size: m.sub && !ln.focus ? Math.max(floor, f - 1) : ls, cls: ln.focus ? 'viz-label is-focus' : m.sub ? 'viz-tick' : 'viz-label is-focus', maxW: nW2 - ix - f * 0.5 }));
      ks.forEach((k, j) => {
        const v = m.vals[k];
        if (ln.focus && k === ci) {
          const ins = Math.max(2, f * 0.18);
          const box = { x: xs[j] + padR * 0.2 + ins, y: ln.y + ins, w: cw[j] - padR * 0.2 - ins * 2, h: ln.h - ins * 2 };
          face = ctx.focusFill(ctx.svg, { ...box, r: Math.min(rad * 2 + 2, box.h / 4) }, { dir: 'x' });
          const vs = ok(v) ? (v < 0 ? '−' : '') + Math.abs(v).toLocaleString('ko-KR', { minimumFractionDigits: m.dg, maximumFractionDigits: m.dg }) : '–';
          if (tier === 'tall') {
            const base = { box, value: compact && Math.abs(v) >= 1e4 ? NF(v, { ...m, cellUnit: '' }, true) : vs, on: face, out: 'none', align: 'br', max: Math.max(ctx.fs(40), box.h * 0.62) };
            for (const o of [{ unit: m.unit || dU, min: Math.round(f * 1.25) }, { min: Math.round(f * 1.1) }]) {
              num = ctx.numberIn(ctx.svg, { ...base, ...o });
              if (num.g) break;
            }
          }
          if (!num || !num.g) {
            // 같은 높이 줄: 칸 높이와 폭이 허락하는 만큼 줄 글자보다 크게
            const g2 = ctx.el('g'), ft = NF(v, m, compact), room = box.w - padR * 0.8 - f * 0.3;
            let fsz = Math.max(f, Math.min(Math.round(f * 1.3), Math.floor(box.h * 0.72)));
            while (fsz > f && ctx.measure(ft, { size: fsz, cls: 'viz-in-value' }) > room) fsz -= 1;
            ctx.text(g2, ft, { x: box.x + box.w - padR * 0.8, y: cy, size: fsz, cls: 'viz-in-value on-focus', anchor: 'end', maxW: box.w - padR, keep: false });
            num = { g: g2 };
          }
          return;
        }
        grp.push(ctx.text(ctx.svg, NF(v, m, compact), { x: xs[j] + cw[j] - padR, y: cy, size: f, cls: k === ci ? 'viz-in-value on-bg' : 'viz-label', anchor: 'end', maxW: cw[j] - padR * 0.5 }));
      });
      [m.q, m.y].forEach((dl, j) => {
        const k = ks.length + j;
        const g = ctx.el('g', { class: 'viz-delta is-' + dl.tone });
        ctx.text(g, dl.s, { x: xs[k] + cw[k] - padR, y: cy, size: f, cls: dl.tone === 'flat' ? 'viz-tick' : 'viz-delta-text', anchor: 'end', maxW: cw[k] - padR * 0.5 });
        grp.push(g);
      });
      rows.push(grp);
    });

    ctx.enter(bands, { kind: 'fade', delay: 0, duration: 450 });
    const t0 = face ? ctx.enter(face, { kind: 'fade', delay: 250, duration: 500 }) : 0;
    ctx.enter(num && num.g, { kind: 'fade', delay: t0 * 0.8, duration: 450 });
    ctx.enter(heads, { kind: 'fade', delay: 100, duration: 400 });
    rows.forEach((g, k) => ctx.enter(g, { kind: 'fade', delay: 200 + k * 60, duration: 380, dy: 4 }));
  }
});
