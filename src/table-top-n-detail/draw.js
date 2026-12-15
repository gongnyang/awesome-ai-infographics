/* 상위 N 상세 표: 순위 · 이름 · 속성 2-3 · 값(오른쪽 정렬 숫자 + 칸 안 막대) · 순위 변동 화살표.
   줄은 칠한 띠 없이 1px 가는 줄과 여백으로 나누고 비강조 막대는 가는 캡슐. 결론 줄은 보통 줄의 1.5배 높이까지만 키우고,
   그 줄도 같은 자로 잰 막대(강조색 줄기)로 그린 뒤 막대 끝에 숫자 받침 면을 붙여 값을 넣음(킷 v1.4 focusFill stem+plinth).
   좁은 칸: 글자·줄 높이를 먼저 줄이고, 강조 줄을 다른 줄 높이로 낮추고, 폭이 모자라면 속성 열 말줄임 → 뒤 속성 열 숨김,
   높이가 모자라면 넘치는 줄만 「외 n개」 줄로 묶어 값의 합을 보임. 킷 v1.3 */
VIZ.define({
  schema: { rows: { min: 1, max: 500, row: { name: 'text', value: 'num', rank: 'num?', attrs: 'list?' } } },
  fields: { n: 'num?', headers: 'list?', digits: 'num?' },
  draw(ctx, d) {
    const { W, H } = ctx;
    const ok = (v) => typeof v === 'number' && isFinite(v);
    const toNum = (v) => (ok(v) ? v : typeof v === 'string' && v.trim() !== '' && isFinite(Number(v)) ? Number(v) : null);
    const str = (v) => (v === null || v === undefined ? '' : typeof v === 'object' ? '' : String(v));
    // 순위 순서: rank가 있으면 rank, 없으면 값이 큰 차례
    let all = d.rows.map((r, i) => ({ r, i }));
    const hasRank = all.some((o) => ok(o.r.rank));
    all.sort((a, b) => (hasRank ? (ok(a.r.rank) ? a.r.rank : 1e9) - (ok(b.r.rank) ? b.r.rank : 1e9) : b.r.value - a.r.value) || a.i - b.i);
    all = all.map((o, k) => ({ name: o.r.name, value: o.r.value, rank: ok(o.r.rank) ? o.r.rank : k + 1,
      // prevRank: 지난 순위 수, null·'new'면 신규, 없으면 –
      prev: toNum(o.r.prevRank), isNew: o.r.prevRank === null || o.r.prevRank === 'new',
      attrs: Array.isArray(o.r.attrs) ? o.r.attrs.map(str) : [] }));
    if (!all.length) return ctx.empty('값이 없음');
    const nA = Math.min(3, Math.max(0, ...all.map((o) => o.attrs.length)));

    const allInt = all.every((o) => Number.isInteger(o.value));
    const dg = ok(d.digits) && d.digits >= 0 ? Math.min(3, Math.round(d.digits)) : allInt ? 0 : 1;
    const NF = (v, compact) => {
      if (!ok(v)) return '–';
      if (compact && Math.abs(v) >= 1e4) return (v < 0 ? '−' : '') + ctx.fmt(Math.abs(v), { format: 'compact', unit: false });
      return (v < 0 ? '−' : '') + Math.abs(v).toLocaleString('ko-KR', { minimumFractionDigits: dg, maximumFractionDigits: dg });
    };
    const chg = (o) => {
      if (o.isNew) return { s: '신규', tone: 'good' };
      if (o.prev === null) return { s: '–', tone: 'flat' };
      const dv = Math.round(o.prev - o.rank);
      if (!dv) return { s: '–', tone: 'flat' };
      return { s: (dv > 0 ? '▲' : '▼') + Math.abs(dv).toLocaleString('ko-KR'), tone: dv > 0 ? 'good' : 'bad' };
    };

    // 강조 줄: focus 이름·번호(0부터) | 'none', 없으면 첫 줄
    let fi = -1;
    const fo = d.focus;
    if (fo !== 'none' && fo !== false) {
      if (typeof fo === 'number' && Number.isInteger(fo) && fo >= 0 && fo < all.length) fi = fo;
      else if (fo !== undefined && fo !== null) fi = all.findIndex((o) => o.name === String(fo));
      if (fi < 0) fi = 0;
    }

    const hd = Array.isArray(d.headers) ? d.headers.map(str) : [];
    const heads = { rank: hd[0] !== undefined ? hd[0] : '순위', name: hd[1] !== undefined ? hd[1] : '이름',
      attrs: [0, 1, 2].map((k) => hd[2 + k] || ''), value: hd[2 + nA] !== undefined ? hd[2 + nA] : '값', chg: hd[3 + nA] !== undefined ? hd[3 + nA] : '변동' };

    const sc = ctx.scale || 1;
    const f0 = ctx.fs(17), h0 = ctx.fs(15);
    const floor = Math.min(f0, Math.max(ctx.embed ? 12 : 14, Math.ceil(11.2 / sc)));
    const sizes = [];
    for (let s = f0; s >= floor; s -= 1) sizes.push(s);
    const nShow = ok(d.n) && d.n >= 1 ? Math.round(d.n) : all.length;

    // 보일 줄: 앞쪽 cap개(강조 줄은 꼭), 나머지는 「외 n개」 한 줄
    const linesOf = (cap) => {
      const c = Math.max(1, Math.min(cap, nShow, all.length));
      let idx = [...Array(c).keys()];
      if (fi >= c) idx[idx.length - 1] = fi;
      const lines = idx.map((i) => ({ o: all[i], focus: i === fi, more: false }));
      const hid = all.filter((_, i) => !idx.includes(i));
      if (hid.length) {
        let s = 0;
        hid.forEach((o) => { s += o.value; });
        lines.push({ o: null, focus: false, more: true, l: `외 ${hid.length}개`, sum: s });
      }
      return lines;
    };

    const plan = (f, tier, compact, rCap, aShow, squeeze) => {
      const hf = Math.min(h0, f), padX = f * 1.2;
      const lines = linesOf(rCap), n = lines.length;
      const tS = { size: hf, cls: 'viz-tick' };
      const nameSize = (ln) => (ln.focus && tier === 'tall' ? Math.round(f * 1.2) : f);
      const rankW = Math.max(ctx.measure(heads.rank, tS), ...lines.map((ln) => (ln.o ? ctx.measure(String(ln.o.rank), { size: f, cls: 'viz-tick' }) : 0))) + padX;
      let nameW = Math.min(W * 0.28, Math.max(ctx.measure(heads.name, tS), ...lines.map((ln) => ctx.measure(ln.o ? ln.o.name : ln.l, { size: nameSize(ln), cls: 'viz-label is-focus' })))) + padX;
      let aW = [];
      for (let k = 0; k < aShow; k++) aW.push(Math.min(W * 0.16, Math.max(ctx.measure(heads.attrs[k], tS), ...lines.map((ln) => (ln.o ? ctx.measure(ln.o.attrs[k] || '', { size: f, cls: 'viz-label' }) : 0)))) + padX);
      const numW = Math.max(ctx.measure(heads.value, tS), ...lines.map((ln) => (ln.o ? ctx.measure(NF(ln.o.value, compact), { size: f, cls: 'viz-value' }) : ctx.measure(NF(ln.sum, compact), { size: f, cls: 'viz-tick' })))) + padX;
      const chW = Math.max(ctx.measure(heads.chg, tS), ...lines.map((ln) => (ln.o ? ctx.measure(chg(ln.o).s, { size: f, cls: 'viz-delta-text' }) : 0))) + padX * 0.6;
      // 막대 칸: 강조 줄 막대 안에 숫자가 들어갈 만큼(큰 강조 줄일 때)
      const fo2 = lines.find((ln) => ln.focus);
      const vmax = Math.max(0, ...lines.filter((ln) => ln.o).map((ln) => ln.o.value));
      let barMin = f * 5;
      if (fo2 && tier === 'tall' && vmax > 0) {
        const N = Math.round(f * 1.7), u = d.unit || '';
        const want = ctx.measure(NF(fo2.o.value, compact), { size: N, cls: 'viz-num' }) + (u ? ctx.measure(u, { size: Math.max(N * 0.4, 12), cls: 'viz-num-unit' }) + N * 0.04 : 0) + 26;
        barMin = Math.max(barMin, want / Math.max(0.15, fo2.o.value / vmax));
      }
      const fixed = () => rankW + f * 0.3 + nameW + aW.reduce((a, b) => a + b, 0) + numW + chW + f * 0.8;
      if (fixed() + barMin > W) {
        if (!squeeze) return { bad: 'w' };
        const over = fixed() + barMin - W;
        const aMin = aW.map((w) => Math.min(w, f * 3.4)), nMin = Math.min(nameW, f * 4.6);
        const room = aW.reduce((a, w, k) => a + w - aMin[k], 0) + nameW - nMin;
        if (room < over) return { bad: 'w' };
        const k2 = over / room;
        aW = aW.map((w, k) => w - (w - aMin[k]) * k2);
        nameW -= (nameW - nMin) * k2;
      }
      const barW = W - fixed();
      const headH = hf * 2.1, avail = H - headH;
      const rowMin = tier === 'flat' ? f * 1.4 : f * 1.55, rowPref = f * 2.4;
      let rh, fh;
      if (tier === 'tall' && fo2) {
        const fhMin = f * 2.9;
        if (avail < fhMin + rowMin * (n - 1)) return { bad: 'h' };
        // 강조 줄은 보통 줄의 1.5배까지만(숫자 받침이 들어갈 높이)
        rh = Math.max(rowMin, Math.min(rowPref, avail / Math.max(1, n - 1 + 1.5)));
        fh = Math.min(avail - rh * (n - 1), Math.max(fhMin, rh * 1.5));
        if (fh < fhMin) return { bad: 'h' };
      } else {
        rh = Math.min(rowPref, avail / n);
        if (rh < rowMin) return { bad: 'h' };
        fh = rh;
      }
      return { f, hf, tier: fo2 ? tier : 'flat', compact, lines, aShow, rankW, nameW, aW, numW, chW, barW, vmax, headH, rh, fh, padX };
    };

    const good = (p) => (p && !p.bad ? p : null);
    const rMax = 12;
    let L = null;
    for (const tier of ['tall', 'flat']) {
      for (const sz of sizes) { L = good(plan(sz, tier, false, rMax, nA, false)); if (L) break; }
      if (L) break;
    }
    if (!L) {
      // 폭: 속성 말줄임 → 뒤 속성 열 숨김. 높이: 넘치는 줄을 「외 n개」로
      let rCap = rMax, aShow = nA;
      for (let guard = 0; guard < 40 && !L; guard += 1) {
        const p = good(plan(floor, 'tall', true, rCap, aShow, true)) || plan(floor, 'flat', true, rCap, aShow, true);
        if (!p.bad) { L = p; break; }
        if (p.bad === 'w' && aShow > 0) aShow -= 1;
        else if (p.bad === 'h' && rCap > 1) rCap -= 1;
        else break;
      }
      if (!L) return ctx.empty('칸이 너무 작음');
    }

    const { f, hf, tier, compact, lines, aShow, rankW, nameW, aW, numW, chW, barW, vmax, headH, rh, fh, padX } = L;
    const padR = padX * 0.45;
    // 남는 폭은 막대 칸이 받되 판 폭 45%까지, 나머지는 이름·속성 칸
    let bw = barW, extra = 0;
    if (bw > W * 0.45) { extra = bw - W * 0.45; bw = W * 0.45; }
    const nW2 = nameW + extra * 0.5, aW2 = aW.map((w) => w + extra * 0.5 / Math.max(1, aW.length) + (aW.length ? 0 : 0));
    const nameX2 = rankW + f * 0.3 + (aW.length ? 0 : extra * 0.5);
    const xRank = rankW - padR, xName = nameX2;
    const xA = [];
    let x = xName + nW2;
    aW2.forEach((w) => { xA.push(x); x += w; });
    const xNum = x + numW - padR;
    const xBar = x + numW + f * 0.4;
    const xChg = W;

    const n = lines.length;
    const used = headH + lines.reduce((a, ln) => a + (ln.focus && tier === 'tall' ? fh : rh), 0);
    let y = Math.max(0, (H - used) / 2);
    const y0 = y;
    y += headH;
    lines.forEach((ln) => { ln.y = y; ln.h = ln.focus && tier === 'tall' ? fh : rh; y += ln.h; });
    const rad = parseFloat(ctx.css('--mark-radius')) || 0;
    const bLen = (v) => (vmax > 0 && v > 0 ? v / vmax * (bw - f * 0.6) : 0);

    const bands = [], bars = [], headG = [], rows = [];
    // 칠한 띠 없이 가는 줄: 머리 밑과 줄 사이 1px 테. 강조 줄 위아래는 여백으로 띄움
    const yHead = y0 + headH;
    bands.push(ctx.el('line', { class: 'viz-hair', x1: 0, x2: W, y1: yHead - 0.5, y2: yHead - 0.5 }));
    lines.forEach((ln, k) => {
      const nx = lines[k + 1];
      if (ln.focus || (nx && nx.focus)) return;
      const yy = ln.y + ln.h;
      bands.push(ctx.el('line', { class: 'viz-hair', x1: 0, x2: W, y1: yy, y2: yy }));
    });

    // 머리 줄
    const hy = y0 + headH * 0.5;
    headG.push(ctx.text(ctx.svg, heads.rank, { x: xRank, y: hy, size: hf, cls: 'viz-tick', anchor: 'end', maxW: rankW }));
    headG.push(ctx.text(ctx.svg, heads.name, { x: xName, y: hy, size: hf, cls: 'viz-tick', maxW: nW2 - f * 0.5 }));
    for (let k = 0; k < aShow; k++) if (heads.attrs[k]) headG.push(ctx.text(ctx.svg, heads.attrs[k], { x: xA[k], y: hy, size: hf, cls: 'viz-tick', maxW: aW2[k] - f * 0.5 }));
    headG.push(ctx.text(ctx.svg, heads.value, { x: xNum, y: hy, size: hf, cls: 'viz-tick', anchor: 'end', maxW: numW + bw - f }));
    headG.push(ctx.text(ctx.svg, heads.chg, { x: xChg, y: hy, size: hf, cls: 'viz-tick', anchor: 'end', maxW: chW }));

    let face = null, num = null;
    lines.forEach((ln) => {
      const cy = ln.y + ln.h / 2, grp = [];
      if (ln.more) {
        grp.push(ctx.text(ctx.svg, ln.l, { x: xName, y: cy, size: f, cls: 'viz-tick', maxW: nW2 - f * 0.5 }));
        grp.push(ctx.text(ctx.svg, NF(ln.sum, compact), { x: xNum, y: cy, size: f, cls: 'viz-tick', anchor: 'end', maxW: numW }));
        rows.push(grp);
        return;
      }
      const o = ln.o, big = ln.focus && tier === 'tall';
      grp.push(ctx.text(ctx.svg, String(o.rank), { x: xRank, y: cy, size: big ? Math.round(f * 1.2) : f, cls: ln.focus ? 'viz-label is-focus' : 'viz-tick', anchor: 'end', maxW: rankW }));
      grp.push(ctx.text(ctx.svg, o.name, { x: xName, y: cy, size: big ? Math.round(f * 1.2) : f, cls: 'viz-label is-focus', maxW: nW2 - f * 0.5 }));
      for (let k = 0; k < aShow; k++) if (o.attrs[k]) grp.push(ctx.text(ctx.svg, o.attrs[k], { x: xA[k], y: cy, size: f, cls: 'viz-label', maxW: aW2[k] - f * 0.5 }));
      const c = chg(o);
      const cg = ctx.el('g', { class: 'viz-delta is-' + c.tone });
      ctx.text(cg, c.s, { x: xChg, y: cy, size: f, cls: c.tone === 'flat' ? 'viz-tick' : 'viz-delta-text', anchor: 'end', maxW: chW });
      grp.push(cg);
      const len = bLen(o.value);
      if (ln.focus) {
        const ins = Math.max(2, f * 0.2);
        const box = { x: xBar, y: ln.y + ins, w: Math.max(len, f * 0.5), h: ln.h - ins * 2 };
        if (big) {
          // 강조 줄도 다른 줄처럼 막대(조금 굵은 줄기)로 길이를 견주고, 숫자 받침 면은 막대 끝에 붙임.
          // 받침이 막대 안에 들면 막대 끝 = 받침 오른쪽 끝, 안 들면 막대 끝 바로 뒤에 붙임
          const ft = NF(o.value, compact), u = d.unit || '';
          const N = Math.max(Math.round(f * 1.25), Math.min(ctx.fs(40), Math.floor(box.h * 0.64)));
          const pin = Math.round(N * 0.42);
          const pw = ctx.measure(ft, { size: N, cls: 'viz-num' }) + (u ? ctx.measure(u, { size: Math.max(N * 0.4, 12), cls: 'viz-num-unit' }) + N * 0.06 : 0) + pin * 2;
          const sh = ctx.clamp(f * 0.42, 5, 9), stemMin = f * 1.2;
          // 받침 높이는 숫자 글자 높이(약 0.72N)의 2.1배까지
          const ph = Math.min(box.h, Math.round(N * 0.72 * 2.1)), py = cy - ph / 2;
          let pl = null, st = null;
          if (len >= pw + stemMin) { pl = { x: xBar + len - pw, y: py, w: pw, h: ph }; st = { x: xBar, y: cy - sh / 2, w: len - pw, h: sh }; }
          else if (len >= stemMin && xBar + len + pw <= xBar + bw + chW * 0.2) { pl = { x: xBar + len, y: py, w: pw, h: ph }; st = { x: xBar, y: cy - sh / 2, w: len, h: sh }; }
          if (pl) {
            face = ctx.focusFill(ctx.svg, { stem: st, plinth: pl, side: 'right', r: Math.min(rad * 2 + 4, pl.h / 4), fillet: Math.min(8, (pl.h - sh) / 3), cap: 'round' }, { dir: 'x' });
            for (const op of [{ unit: u, min: Math.round(f * 1.2) }, { min: Math.round(f * 1.1) }]) {
              num = ctx.numberIn(ctx.svg, { box: face.vizPlinth || pl, value: ft, on: face, out: 'none', align: 'center', max: N, ...op });
              if (num.g) break;
            }
            if (!num || !num.g) { face.remove(); face = null; num = null; }
          }
        }
        if (!face) face = ctx.focusFill(ctx.svg, { ...box, r: Math.min(rad * 2 + 2, box.h / 4) }, { dir: 'x' });
        if (!num || !num.g) {
          // 막대가 짧거나 같은 높이 줄: 값은 강조 막대 끝 안쪽에 오른쪽 맞춤. 막대에 안 들어가면
          // 면을 막대 칸 안에서 숫자 폭만큼, 그래도 모자라면 값 칸까지 이어 붙여 받침으로 씀(숫자는 늘 면 안)
          const ft = NF(o.value, compact), pin = Math.max(5, f * 0.45);
          const room = bw - f * 0.6;
          let fsz = Math.max(f, Math.min(Math.round(f * 1.3), Math.floor(box.h * 0.72)));
          const tw = (s) => ctx.measure(ft, { size: s, cls: 'viz-in-value' }) + pin * 2;
          while (fsz > f && tw(fsz) > Math.max(box.w, room)) fsz -= 1;
          let bx = { ...box };
          // 막대 길이는 값 그대로 두고, 숫자가 안 들어가면 값 칸을 받침으로 이어 붙임
          if (tw(fsz) > bx.w) { const x0 = x + padR * 0.4; bx = { ...bx, x: x0, w: xBar - x0 + Math.max(len, f * 0.5) }; }
          while (fsz > f && tw(fsz) > bx.w) fsz -= 1;
          if (bx.x !== box.x || bx.w !== box.w) {
            face.remove();
            face = ctx.focusFill(ctx.svg, { ...bx, r: Math.min(rad * 2 + 2, bx.h / 4) }, { dir: 'x' });
          }
          const g2 = ctx.el('g'), tx = bx.x + bx.w - pin;
          ctx.text(g2, ft, { x: tx, y: cy, size: fsz, cls: 'viz-in-value ' + ctx.onClass(face, tx, cy), anchor: 'end', maxW: bx.w - pin, keep: false });
          num = { g: g2 };
        }
      } else {
        grp.push(ctx.text(ctx.svg, NF(o.value, compact), { x: xNum, y: cy, size: f, cls: 'viz-value', anchor: 'end', maxW: numW }));
        if (len > 0) {
          // 비강조 막대: 가는 캡슐(높이 3-6px)
          const bh = ctx.clamp(f * 0.3, 3, 6);
          bars.push(ctx.el('rect', { class: ctx.step(3), x: xBar, y: cy - bh / 2, width: len, height: bh, rx: bh / 2 }));
        }
      }
      rows.push(grp);
    });

    ctx.enter(bands, { kind: 'fade', delay: 0, duration: 400 });
    const t0 = face ? ctx.enter(face, { kind: 'grow', delay: 200, duration: 600 }) : 0;
    ctx.enter(num && num.g, { kind: 'fade', delay: t0 * 0.85, duration: 450 });
    ctx.enter(bars, { kind: 'grow', delay: 300, stagger: 45, duration: 550 });
    ctx.enter(headG, { kind: 'fade', delay: 100, duration: 400 });
    rows.forEach((g, k) => ctx.enter(g, { kind: 'fade', delay: 150 + k * 45, duration: 360, dy: 4 }));
  }
});
