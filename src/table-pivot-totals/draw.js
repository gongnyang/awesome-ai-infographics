/* 피벗·크로스탭: 행 머리 2단(묶음 > 항목) × 열 머리 2단(묶음 > 항목) 표에 행 합계 열과 열 합계 줄.
   칠한 띠 없이 가는 줄과 여백: 머리 아래 선, 열 묶음 이름 아래 가는 줄, 행 묶음 사이 가는 줄, 합계 줄 위 합산 선과 합계 열 앞 세로 가는 줄(ㄱ자),
   합계는 굵은 글. 결론 칸 하나만 강조 면, 그 안에 값과 열 합계 대비 몫.
   좁은 칸: 글자·줄 높이를 먼저 줄이고, 강조 줄을 다른 줄 높이로 낮추고, 그래도 안 들어가면 넘치는 줄·열만 「외 n개」로 묶어 합을 보임. 킷 v1.4 */
VIZ.define({
  schema: {},
  fields: { rowKeys: 'list', colKeys: 'list', cells: 'list', totals: 'any?', shade: 'bool?', headers: 'list?', digits: 'num?' },
  draw(ctx, d) {
    const { W, H } = ctx;
    const ok = (v) => typeof v === 'number' && isFinite(v);
    const toNum = (v) => (ok(v) ? v : typeof v === 'string' && v.trim() !== '' && isFinite(Number(v)) ? Number(v) : null);
    const keyOf = (k) => {
      const a = Array.isArray(k) ? k.map((s) => (s === null || s === undefined ? '' : String(s))) : [k === null || k === undefined ? '' : String(k)];
      return a.length >= 2 ? { g: a[0], l: a[a.length - 1] } : { g: '', l: a[0] || '' };
    };
    const R = d.rowKeys.map(keyOf), C = d.colKeys.map(keyOf);
    if (!R.length || !C.length) return ctx.empty('행이나 열 머리가 없음');
    const M = R.map((_, i) => C.map((__, j) => (Array.isArray(d.cells[i]) ? toNum(d.cells[i][j]) : null)));
    if (!M.some((r) => r.some(ok))) return ctx.empty('값이 없음');
    const sumOf = (a) => { let s = 0, any = false; a.forEach((v) => { if (ok(v)) { s += v; any = true; } }); return any ? s : null; };
    const T = d.totals && typeof d.totals === 'object' && !Array.isArray(d.totals) ? d.totals : {};
    const given = (arr, i) => (Array.isArray(arr) ? toNum(arr[i]) : null);
    const rowTot = M.map((r, i) => { const g = given(T.row, i); return g !== null ? g : sumOf(r); });
    const colTot = C.map((_, j) => { const g = given(T.col, j); return g !== null ? g : sumOf(M.map((r) => r[j])); });
    const gt = toNum(T.grand), grand = gt !== null ? gt : sumOf(rowTot);

    // 자릿수: digits(0-3), 없으면 값이 전부 정수면 0, 아니면 1
    const allInt = M.every((r) => r.every((v) => !ok(v) || Number.isInteger(v)));
    const dg = ok(d.digits) && d.digits >= 0 ? Math.min(3, Math.round(d.digits)) : allInt ? 0 : 1;
    const NF = (v, compact) => {
      if (!ok(v)) return '–';
      // 줄여 적기는 큰 수(1만 이상)만. 작은 수는 자릿수를 그대로 둬 열 안 정렬을 지킴
      if (compact && Math.abs(v) >= 1e4) return (v < 0 ? '−' : '') + ctx.fmt(Math.abs(v), { format: 'compact', unit: false });
      return (v < 0 ? '−' : '') + Math.abs(v).toLocaleString('ko-KR', { minimumFractionDigits: dg, maximumFractionDigits: dg });
    };

    // 강조 칸: focus {row, col}(이름 또는 0부터 번호) | [row, col] | 'none'. 없으면 가장 큰 칸
    const find = (list, v) => {
      if (typeof v === 'number' && Number.isInteger(v) && v >= 0 && v < list.length) return v;
      if (v === null || v === undefined) return -1;
      return list.findIndex((k) => k.l === String(v));
    };
    let fr = -1, fc = -1;
    const fo = d.focus;
    if (fo !== 'none' && fo !== false) {
      if (Array.isArray(fo)) { fr = find(R, fo[0]); fc = find(C, fo[1]); }
      else if (fo && typeof fo === 'object') { fr = find(R, fo.row); fc = find(C, fo.col); }
      if (fr < 0 || fc < 0 || !ok(M[fr][fc])) {
        fr = -1; fc = -1;
        M.forEach((r, i) => r.forEach((v, j) => { if (ok(v) && (fr < 0 || v > M[fr][fc])) { fr = i; fc = j; } }));
      }
    }

    const hd = Array.isArray(d.headers) ? d.headers : [];
    const hText = (k, dflt) => (hd[k] === undefined || hd[k] === null ? dflt : String(hd[k]));
    const H0 = hText(0, ''), H1 = hText(1, ''), TOT = hText(2, '합계') || '합계';
    const has2r = R.some((k) => k.g), has2c = C.some((k) => k.g);

    // 보일 줄·열 고르기: 상한 안에서 앞쪽부터, 강조 줄·열은 꼭 남김
    const pick = (n, cap, keep) => {
      if (n <= cap) return [...Array(n).keys()];
      const out = [...Array(Math.max(1, cap)).keys()];
      if (keep >= cap) out[out.length - 1] = keep;
      return out;
    };

    const sc = ctx.scale || 1;
    const f0 = ctx.fs(17), h0 = ctx.fs(15);
    const floor = Math.min(f0, Math.max(ctx.embed ? 12 : 14, Math.ceil(11.2 / sc)));
    const sizes = [];
    for (let s = f0; s >= floor; s -= 1) sizes.push(s);

    // 줄·열 모형 만들기
    const model = (rCap, cCap) => {
      const rs = pick(R.length, rCap, fr), cs = pick(C.length, cCap, fc);
      const rHide = R.map((_, i) => i).filter((i) => !rs.includes(i));
      const cHide = C.map((_, j) => j).filter((j) => !cs.includes(j));
      const cols = cs.map((j) => ({ g: C[j].g, l: C[j].l, j, more: false }));
      if (cHide.length) cols.push({ g: '', l: `외 ${cHide.length}개`, j: -1, more: true });
      const valRow = (cellsOf, totOf) => cols.map((c) => (c.more ? sumOf(cHide.map(cellsOf)) : cellsOf(c.j))).concat([totOf()]);
      const lines = rs.map((i) => ({ kind: 'data', g: R[i].g, l: R[i].l, i, focus: i === fr,
        vals: valRow((j) => M[i][j], () => rowTot[i]) }));
      if (rHide.length) lines.push({ kind: 'more', g: '', l: `외 ${rHide.length}개`, i: -1, focus: false,
        vals: valRow((j) => sumOf(rHide.map((i) => M[i][j])), () => sumOf(rHide.map((i) => rowTot[i]))) });
      lines.push({ kind: 'total', g: '', l: TOT, i: -1, focus: false, vals: valRow((j) => colTot[j], () => grand) });
      // 행 묶음 경계(여백): 묶음 이름이 바뀌는 곳, 합계·외 줄 앞
      lines.forEach((ln, k) => { ln.brk = k > 0 && (ln.kind !== 'data' || lines[k - 1].kind !== 'data' || (has2r && ln.g !== lines[k - 1].g)); });
      cols.forEach((c, k) => { c.brk = k > 0 && has2c && c.g !== cols[k - 1].g; });
      return { lines, cols, fci: cs.indexOf(fc) };
    };

    const plan = (f, tier, compact, mdl, squeeze) => {
      const { lines, cols } = mdl;
      const hf = Math.min(h0, f), n = lines.length;
      const vS = { size: f, cls: 'viz-value' }, bS = { size: f, cls: 'viz-in-value' }, tS = { size: hf, cls: 'viz-tick' }, gS = { size: hf, cls: 'viz-label is-focus' };
      const padX = f * 1.3;
      // 열 폭: 값과 머리 글 가운데 넓은 쪽
      const colW = cols.concat([{ l: TOT, tot: true }]).map((c, k) => {
        let w = c.tot ? ctx.measure(c.l, gS) : ctx.measure(c.l, tS);
        lines.forEach((ln) => { const s = NF(ln.vals[k], compact); w = Math.max(w, ctx.measure(s, c.tot || ln.kind === 'total' ? bS : vS)); });
        w += padX;
        // 강조 칸(큰 강조 줄일 때): 줄 글자의 1.7배 숫자와 단위가 들어갈 폭
        if (tier === 'tall' && fr >= 0 && !c.tot && c.j === fc) {
          const N = Math.round(f * 1.7), u = d.unit || '';
          w = Math.max(w, ctx.measure(NF(M[fr][fc], compact), { size: N, cls: 'viz-num' }) + (u ? ctx.measure(u, { size: Math.max(N * 0.4, 12), cls: 'viz-num-unit' }) + N * 0.04 : 0) + 26);
        }
        return w;
      });
      const gx = f * 0.9;
      const nBrkC = cols.filter((c) => c.brk).length + 1;  // 합계 열 앞 여백 포함
      const gMax = has2r ? Math.max(ctx.measure(H0, tS), ...lines.map((ln) => ctx.measure(ln.g, { size: f, cls: 'viz-label is-focus' }))) + f : 0;
      const lMax = Math.max(ctx.measure(H1, tS), ...lines.map((ln) => ctx.measure(ln.l, { size: ln.focus && tier === 'tall' ? Math.round(f * 1.2) : f, cls: 'viz-label is-focus' }))) + f;
      let gW = Math.min(gMax, W * 0.2), lW = Math.min(lMax, W * 0.3);
      const numW = colW.reduce((a, b) => a + b, 0) + gx * nBrkC;
      let need = gW + lW + numW;
      if (need > W) {
        if (!squeeze) return { bad: 'w' };
        // 이름 칸을 말줄임 하한까지 줄임
        const gMin = has2r ? Math.min(gW, f * 3.2) : 0, lMin = Math.min(lW, f * 4.2);
        const over = need - W, room = (gW - gMin) + (lW - lMin);
        if (room < over) return { bad: 'w' };
        const k = over / room;
        gW -= (gW - gMin) * k; lW -= (lW - lMin) * k; need = W;
      }
      // 높이
      const headH = (has2c ? 2 : 1) * hf * 1.75;
      const gapY = f * 0.55, nBrk = lines.filter((ln) => ln.brk).length;
      const avail = H - headH - gapY * nBrk;
      const rowMin = tier === 'flat' ? f * 1.4 : f * 1.55, rowPref = f * 2.35;
      const hasF = fr >= 0 && lines.some((ln) => ln.focus);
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
      return { f, hf, tier: hasF ? tier : 'flat', compact, colW, gx, gW, lW, need, headH, gapY, rh, fh, padX, ...mdl };
    };

    // 고르는 차례: 큰 강조 줄 → 같은 높이 줄 → 큰 수 줄여 적기 → 이름 말줄임 → 넘치는 열·줄 묶기
    const good = (p) => (p && !p.bad ? p : null);
    let L = null;
    const full = model(12, 7);
    for (const tier of ['tall', 'flat']) {
      for (const sz of sizes) { L = good(plan(sz, tier, false, full, false)); if (L) break; }
      if (L) break;
    }
    if (!L) L = good(plan(floor, 'flat', true, full, false)) || good(plan(floor, 'flat', true, full, true));
    if (!L) {
      // 폭이 모자라면 열을, 높이가 모자라면 줄을 줄여 「외 n개」로 묶음
      let cCap = Math.min(7, C.length), rCap = Math.min(12, R.length);
      for (let guard = 0; guard < 40 && !L; guard += 1) {
        const mdl = model(rCap, cCap);
        const p = good(plan(floor, 'tall', true, mdl, false)) || plan(floor, 'flat', true, mdl, true);
        if (!p.bad) { L = p; break; }
        if (p.bad === 'w' && cCap > 1) cCap -= 1;
        else if (rCap > 1) rCap -= 1;
        else break;
      }
      if (!L) return ctx.empty('칸이 너무 작음');
    }

    const { f, hf, tier, compact, colW, gx, gW, lW, need, headH, gapY, rh, fh, padX, lines, cols, fci } = L;
    const padR = padX * 0.45;
    // 남는 폭: 먼저 강조 칸이 딸린 글까지 담을 만큼, 다음 숫자 열을 고르게(원래 폭의 1.8배까지), 이름 칸은 글 폭 + 여유까지
    let spare = Math.max(0, W - need);
    const cw = colW.slice();
    if (fci >= 0 && tier === 'tall') {
      const ss = ctx.fs(Math.max(14, (ctx.fs(parseFloat(ctx.css('--num-label-size')) || 24)) * 0.75));
      const subW = ctx.measure(`${cols[fci].l} ${TOT}의 00.0%`, { size: ss, cls: 'viz-in-sub' }) + f * 2.4;
      const giveF = Math.min(spare * 0.5, Math.max(0, subW - cw[fci]));
      cw[fci] += giveF; spare -= giveF;
    }
    const wMax = colW.reduce((a, b) => Math.max(a, b), 0);
    const add = Math.min(spare / cw.length, wMax * 0.8);
    for (let k = 0; k < cw.length; k++) cw[k] += add;
    spare -= add * cw.length;
    const lGrow = Math.min(spare, f * 2);
    const lW2 = lW + lGrow;
    spare -= lGrow;
    const nG = cols.filter((c) => c.brk).length + 1;
    const gAdd = Math.min(spare / nG, f * 1.2);
    const gx2 = gx + gAdd;
    spare -= gAdd * nG;
    for (let k = 0; k < cw.length; k++) cw[k] += spare / cw.length;
    // 열 x
    const xs = [];
    let x = gW + lW2;
    cols.forEach((c, k) => { if (c.brk) x += gx2; xs.push(x); x += cw[k]; });
    x += gx2;
    const totX = x;
    xs.push(totX);

    // 줄 y
    const n = lines.length;
    const used = headH + lines.reduce((a, ln) => a + (ln.focus && tier === 'tall' ? fh : rh) + (ln.brk ? gapY : 0), 0);
    let y = Math.max(0, (H - used) / 2);
    const y0 = y;
    y += headH;
    lines.forEach((ln) => { if (ln.brk) y += gapY; ln.y = y; ln.h = ln.focus && tier === 'tall' ? fh : rh; y += ln.h; });
    const yEnd = y;
    const rad = parseFloat(ctx.css('--mark-radius')) || 0;

    const bands = [], texts = [], heads = [], shades = [];
    // 칠한 띠 없이 가는 줄로: 머리 아래 선, 행 묶음 사이 가는 줄, 합계 줄 위 합산 선, 합계 열 앞 세로 가는 줄 → ㄱ자는 선으로만
    const totLine = lines[n - 1];
    const rule = (d0, cls) => { const ln = ctx.el('path', { class: cls, d: d0 }); ln.style.strokeWidth = '1px'; bands.push(ln); return ln; };
    const px = (v) => (Math.round(v) + 0.5).toFixed(1);
    const xEnd = totX + cw[cw.length - 1];
    rule(`M0,${px(y0 + headH - hf * 0.2)}H${xEnd.toFixed(1)}`, 'viz-pipe r4');
    lines.forEach((ln, k) => {
      if (!ln.brk || k === 0) return;
      const yy = px(ln.y - gapY / 2);
      rule(`M0,${yy}H${xEnd.toFixed(1)}`, ln.kind === 'total' ? 'viz-pipe r4' : 'viz-hair');
    });
    const vx = px(totX - gx2 * 0.5);
    rule(`M${vx},${(y0 + (has2c ? headH * 0.5 : 0)).toFixed(1)}V${(yEnd).toFixed(1)}`, 'viz-hair');

    // 칸 짙기(선택): 데이터 칸만, 세 단계
    if (d.shade) {
      const vals = [];
      lines.forEach((ln) => { if (ln.kind === 'data') ln.vals.slice(0, cols.length).forEach((v, k) => { if (ok(v) && !cols[k].more) vals.push(v); }); });
      const sorted = vals.slice().sort((a, b) => a - b);
      const q = (p) => sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * p))];
      const t1 = q(1 / 3), t2 = q(2 / 3);
      lines.forEach((ln) => {
        if (ln.kind !== 'data') return;
        ln.vals.slice(0, cols.length).forEach((v, k) => {
          if (!ok(v) || cols[k].more || (ln.focus && k === fci)) return;
          const st = v > t2 ? 2 : v > t1 ? 3 : 4;
          shades.push(ctx.el('rect', { class: ctx.step(st), x: xs[k] + padR * 0.3, y: ln.y + 1.5, width: cw[k] - padR * 0.3, height: ln.h - 3, rx: rad }));
        });
      });
    }

    // 머리 줄
    const hy2 = y0 + headH - hf * 0.95, hy1 = y0 + hf * 0.82;
    if (has2r && H0) heads.push(ctx.text(ctx.svg, H0, { x: 0, y: hy2, size: hf, cls: 'viz-tick', maxW: gW - f * 0.5 }));
    if (H1) heads.push(ctx.text(ctx.svg, H1, { x: gW, y: hy2, size: hf, cls: 'viz-tick', maxW: lW2 - f * 0.5 }));
    cols.forEach((c, k) => {
      heads.push(ctx.text(ctx.svg, c.l, { x: xs[k] + cw[k] - padR, y: has2c ? hy2 : y0 + headH / 2, size: hf, cls: 'viz-tick', anchor: 'end', maxW: cw[k] - padR }));
    });
    heads.push(ctx.text(ctx.svg, TOT, { x: totX + cw[cw.length - 1] - padR, y: has2c ? hy2 : y0 + headH / 2, size: hf, cls: 'viz-label is-focus', anchor: 'end', maxW: cw[cw.length - 1] - padR }));
    // 열 묶음 이름: 묶음이 덮는 열들의 글 폭 가운데, 뒤에 옅은 띠로 덮는 범위를 보임
    if (has2c) {
      let k = 0;
      while (k < cols.length) {
        let e = k;
        while (e + 1 < cols.length && !cols[e + 1].brk) e += 1;
        const g = cols[k].g;
        if (g) {
          const a = xs[k] + cw[k] - padR - (colW[k] - padX), b = xs[e] + cw[e] - padR;
          // 묶음 이름 아래 가는 줄이 덮는 열 범위를 보임(칠한 띠 대신)
          rule(`M${(a - f * 0.2).toFixed(1)},${px(hy1 + hf * 0.78)}H${(b + f * 0.1).toFixed(1)}`, 'viz-pipe r4');
          heads.push(ctx.text(ctx.svg, g, { x: (a + b) / 2, y: hy1, size: hf, cls: 'viz-label is-focus', anchor: 'middle', maxW: Math.max(f * 2, b - a + f * 0.6) }));
        }
        k = e + 1;
      }
    }

    // 행 묶음 이름: 묶음이 덮는 줄들 가운데
    if (has2r) {
      let k = 0;
      while (k < n) {
        let e = k;
        while (e + 1 < n && !lines[e + 1].brk) e += 1;
        const g = lines[k].kind === 'data' ? lines[k].g : '';
        if (g) {
          const top = lines[k].y, bot = lines[e].y + lines[e].h;
          const nl = bot - top >= f * 3 ? 2 : 1;
          texts.push({ k, n: ctx.text(ctx.svg, g, { x: 0, y: (top + bot) / 2, size: f, cls: 'viz-label is-focus', maxW: gW - f * 0.5, lines: nl }) });
        }
        k = e + 1;
      }
    }

    // 줄 글
    let face = null, num = null;
    lines.forEach((ln, li) => {
      const cy = ln.y + ln.h / 2;
      const isTot = ln.kind === 'total', isMore = ln.kind === 'more';
      const ls = ln.focus && tier === 'tall' ? Math.round(f * 1.2) : f;
      const lcls = isMore ? 'viz-tick' : ln.focus || isTot ? 'viz-label is-focus' : 'viz-label';
      texts.push({ k: li, n: ctx.text(ctx.svg, ln.l, { x: isTot || isMore ? (has2r ? 0 : gW) : gW, y: cy, size: ls, cls: lcls, maxW: (isTot || isMore ? gW : 0) + lW2 - f * 0.5 }) });
      ln.vals.forEach((v, k) => {
        const tot = k === cols.length;
        const cx = xs[k] + cw[k] - padR;
        if (ln.focus && k === fci) {
          const ins = Math.max(2, f * 0.18);
          const box = { x: xs[k] + ins, y: ln.y + ins, w: cw[k] - ins - padR * 0.3, h: ln.h - ins * 2 };
          face = ctx.focusFill(ctx.svg, { ...box, r: Math.min(rad * 2, box.h / 4) }, { dir: 'x' });
          const share = ok(v) && ok(colTot[cols[k].j]) && colTot[cols[k].j] > 0 && v >= 0 ? v / colTot[cols[k].j] * 100 : null;
          const sub = share !== null && share <= 100 ? `${cols[k].l} ${TOT}의 ${share.toLocaleString('ko-KR', { maximumFractionDigits: 1 })}%` : undefined;
          if (tier === 'tall') {
            // 칸이 좁으면 딸린 글 → 단위 순으로 덜어 냄
            const base = { box, value: NF(v, compact), on: face, out: 'none', align: 'br', max: Math.max(ctx.fs(40), box.h * 0.62) };
            for (const o of [{ unit: d.unit || '', sub, min: Math.round(f * 1.25) }, { min: Math.round(f * 1.15) }]) {
              num = ctx.numberIn(ctx.svg, { ...base, ...o });
              if (num.g) break;
            }
          }
          if (!num || !num.g) {
            // 같은 높이 줄: 칸 높이와 폭이 허락하는 만큼 줄 글자보다 크게
            const g2 = ctx.el('g'), ft = NF(v, compact), room = box.w - padR * 0.7 - f * 0.3;
            let fsz = Math.max(f, Math.min(Math.round(f * 1.3), Math.floor(box.h * 0.72)));
            while (fsz > f && ctx.measure(ft, { size: fsz, cls: 'viz-in-value' }) > room) fsz -= 1;
            ctx.text(g2, ft, { x: box.x + box.w - padR * 0.7, y: cy, size: fsz, cls: 'viz-in-value on-focus', anchor: 'end', maxW: box.w - padR, keep: false });
            num = { g: g2 };
          }
          return;
        }
        const cls = tot || isTot ? 'viz-in-value on-bg' : isMore ? 'viz-tick' : 'viz-value';
        texts.push({ k: li, n: ctx.text(ctx.svg, NF(v, compact), { x: cx, y: cy, size: f, cls, anchor: 'end', maxW: cw[k] - padR * 0.5 }) });
      });
    });

    ctx.enter(bands.concat(shades), { kind: 'fade', delay: 0, duration: 450 });
    const t0 = face ? ctx.enter(face, { kind: 'fade', delay: 250, duration: 500 }) : 0;
    ctx.enter(num && num.g, { kind: 'fade', delay: t0 * 0.8, duration: 450 });
    ctx.enter(heads, { kind: 'fade', delay: 100, duration: 400 });
    const byRow = [];
    texts.forEach((t) => { (byRow[t.k] = byRow[t.k] || []).push(t.n); });
    byRow.forEach((ns, k) => ctx.enter(ns, { kind: 'fade', delay: 200 + k * 55, duration: 380, dy: 4 }));
  }
});
