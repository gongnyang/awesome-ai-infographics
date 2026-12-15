/* 견적 내역표: 품목 · 수량 · 단가 · 금액 + 정산 줄(공급가액 · 부가세 · 총 견적액) + 누적 금액 칸(waterfall).
   누적 칸은 줄마다 같은 자(총액 = 칸 폭) 위에서 앞 품목 끝에 이어 붙는 가는 캡슐이라
   어느 품목이 총액의 어느 몫인지, 공급가액 뒤에 부가세가 얹혀 총액이 되는 순서가 위치로 읽힘.
   공급가액은 0부터 끝까지 윤곽 캡슐, 부가세는 그 끝에 이은 캡슐.
   총 견적액 줄은 0부터 총액까지 강조색 줄기 + 끝에 붙은 받침 면 안 숫자(킷 v1.4 stem+plinth). 그 줄의 금액 칸은 받침과 겹치므로 비움.
   좁은 칸: 글자·줄 높이를 줄이고, 폭이 모자라면 단가 열 → 수량 열 순으로 숨김, 높이가 모자라면 넘치는 품목만 「외 n개」로 묶어 금액 합. 킷 v1.4 */
VIZ.define({
  fields: { lines: 'list', taxRate: 'num?', headers: 'list?', summary: 'list?', digits: 'num?' },
  draw(ctx, d) {
    const { W, H } = ctx;
    const src = (Array.isArray(d.lines) ? d.lines : []).filter((l) => l && Number.isFinite(l.qty) && Number.isFinite(l.price));
    if (!src.length) return ctx.empty('견적 품목이 없음');
    const tax = Number.isFinite(d.taxRate) && d.taxRate >= 0 ? d.taxRate : 0.1;
    const dg = Number.isFinite(d.digits) && d.digits >= 0 ? Math.min(2, Math.round(d.digits)) : 0;
    const NF = (v) => (v < 0 ? '−' : '') + Math.abs(v).toLocaleString('ko-KR', { minimumFractionDigits: dg, maximumFractionDigits: dg });
    const items = src.map((l) => ({ name: String(l.item ?? ''), qty: l.qty, unit: String(l.unit ?? ''), price: l.price, amt: l.qty * l.price }));
    const supply = items.reduce((a, l) => a + l.amt, 0);
    const vat = Math.round(supply * tax);
    const total = supply + vat;
    if (!(total > 0)) return ctx.empty('금액이 0');
    const hd = Array.isArray(d.headers) ? d.headers.map((s) => String(s ?? '')) : [];
    const heads = { item: hd[0] || '품목', qty: hd[1] || '수량', price: hd[2] || '단가', amt: hd[3] || '금액', run: hd[4] || '누적 금액' };
    const sm = Array.isArray(d.summary) ? d.summary.map((s) => String(s ?? '')) : [];
    const pct = Math.round(tax * 1000) / 10;
    const sumL = { supply: sm[0] || '공급가액', vat: (sm[1] || '부가세') + ' ' + pct.toLocaleString('ko-KR') + '%', total: sm[2] || '총 견적액' };

    const sc = ctx.scale || 1;
    const floor = Math.max(ctx.embed ? 12 : 14, Math.ceil(11.2 / sc));
    // 보일 품목: 앞쪽 cap개, 나머지는 「외 n개」 한 줄(금액 합)
    const rowsOf = (cap) => {
      const c = Math.max(1, Math.min(cap, items.length));
      const r = items.slice(0, c).map((o) => ({ o }));
      if (items.length > c) { const rest = items.slice(c); r.push({ more: true, l: `외 ${rest.length}개 품목`, amt: rest.reduce((a, o) => a + o.amt, 0) }); }
      return r;
    };

    const plan = (f, cap, cols) => {
      const rows = rowsOf(cap);
      const hf = Math.max(floor, Math.round(f * 0.86)), pad = f * 1.1;
      const lab = (s, z, c) => ctx.measure(s, { size: z, cls: c });
      const nameW = Math.min(W * 0.3, Math.max(lab(heads.item, hf, 'viz-tick'), lab(sumL.total, Math.round(f * 1.08), 'viz-label is-focus'), lab(sumL.vat, f, 'viz-label'),
        ...rows.map((r) => lab(r.more ? r.l : r.o.name, f, 'viz-label is-focus')))) + pad;
      const qtyW = cols >= 2 ? Math.max(lab(heads.qty, hf, 'viz-tick'), ...items.map((o) => lab(NF(o.qty) + o.unit, f, 'viz-value'))) + pad : 0;
      const priceW = cols >= 1 ? Math.max(lab(heads.price, hf, 'viz-tick'), ...items.map((o) => lab(NF(o.price), f, 'viz-value'))) + pad : 0;
      const amtW = Math.max(lab(heads.amt, hf, 'viz-tick'), lab(NF(total), f, 'viz-value')) + pad;
      const runW = W - nameW - qtyW - priceW - amtW - f * 0.8;
      // 총액 받침 숫자가 들어갈 폭
      const N0 = Math.max(Math.round(f * 1.3), floor);
      const need = lab(NF(total), N0, 'viz-num') + N0 * 0.9 + f * 1.4;
      if (runW < Math.max(need / 0.56, W * 0.36)) return { bad: 'w' };
      const headH = hf * 2.3, n = rows.length + 3, avail = H - headH;
      const rowMin = f * 1.6;
      if (avail < rowMin * (n + 0.6) + f * 0.6) return { bad: 'h' };
      const rh = Math.min(f * 3, (avail - f * 0.6) / (n + 0.6));
      return { f, hf, pad, rows, nameW, qtyW, priceW, amtW, runW, headH, rh, cols };
    };
    const sizes = [];
    for (let s = ctx.fs(20); s >= floor; s -= 1) sizes.push(s);
    let L = null;
    outer: for (const cols of [2, 1, 0]) {
      for (let cap = Math.min(12, items.length); cap >= 1; cap -= 1) {
        let wBad = false;
        for (const s of sizes) { const p = plan(s, cap, cols); if (!p.bad) { L = p; break outer; } if (p.bad === 'w' && s === floor) wBad = true; }
        if (wBad) break;
      }
    }
    if (!L) return ctx.empty('칸이 너무 작음');

    const { f, hf, pad, rows, nameW, qtyW, priceW, amtW, runW, headH, rh, cols } = L;
    const fh = rh * 1.6, gapS = f * 0.6;   // 정산 묶음 앞 여백
    const used = headH + rows.length * rh + gapS + rh * 2 + fh;
    const y0 = Math.max(0, (H - used) / 2);
    const xQty = nameW + qtyW - pad * 0.45;
    const xPrice = nameW + qtyW + priceW - pad * 0.45;
    const xAmt = nameW + qtyW + priceW + amtW - pad * 0.45;
    const xRun = nameW + qtyW + priceW + amtW + f * 0.8;
    const ux = (v) => xRun + v / total * runW;
    const rad = parseFloat(ctx.css('--mark-radius')) || 0;
    const bh = ctx.clamp(rh * 0.2, 4, 10);

    const headG = [], rowsG = [], caps = [];
    const hy = y0 + headH * 0.42;
    headG.push(ctx.text(ctx.svg, heads.item, { x: 0, y: hy, size: hf, cls: 'viz-tick', maxW: nameW - pad * 0.5 }));
    if (cols >= 2) headG.push(ctx.text(ctx.svg, heads.qty, { x: xQty, y: hy, size: hf, cls: 'viz-tick', anchor: 'end', maxW: qtyW }));
    if (cols >= 1) headG.push(ctx.text(ctx.svg, heads.price, { x: xPrice, y: hy, size: hf, cls: 'viz-tick', anchor: 'end', maxW: priceW }));
    headG.push(ctx.text(ctx.svg, heads.amt, { x: xAmt, y: hy, size: hf, cls: 'viz-tick', anchor: 'end', maxW: amtW }));
    headG.push(ctx.text(ctx.svg, heads.run, { x: xRun, y: hy, size: hf, cls: 'viz-tick', maxW: runW }));

    let y = y0 + headH, run = 0;
    const cap = (a, b, cy, cls, h) => {
      const x1 = ux(a), x2 = ux(b), w = x2 - x1 - 2;
      if (w > 0.5) caps.push(ctx.el('rect', { class: cls, x: x1 + 1, y: cy - h / 2, width: w, height: h, rx: Math.min(h / 2, w / 2) }));
    };
    rows.forEach((r, k) => {
      const cy = y + rh / 2, g = [];
      if (r.more) {
        g.push(ctx.text(ctx.svg, r.l, { x: 0, y: cy, size: f, cls: 'viz-tick', maxW: nameW - pad * 0.5 }));
        g.push(ctx.text(ctx.svg, NF(r.amt), { x: xAmt, y: cy, size: f, cls: 'viz-value', anchor: 'end', maxW: amtW }));
        cap(run, run + r.amt, cy, 'viz-mark s3', bh);
        run += r.amt;
      } else {
        const o = r.o;
        g.push(ctx.text(ctx.svg, o.name, { x: 0, y: cy, size: f, cls: 'viz-label', maxW: nameW - pad * 0.5 }));
        if (cols >= 2) {
          // 수량: 숫자 + 작은 단위
          const qt = NF(o.qty), us = Math.max(floor, Math.round(f * 0.8));
          const uw = o.unit ? ctx.measure(o.unit, { size: us, cls: 'viz-tick' }) : 0;
          if (o.unit) g.push(ctx.text(ctx.svg, o.unit, { x: xQty, y: cy, size: us, cls: 'viz-tick', anchor: 'end' }));
          g.push(ctx.text(ctx.svg, qt, { x: xQty - uw - (o.unit ? f * 0.15 : 0), y: cy, size: f, cls: 'viz-value', anchor: 'end', maxW: qtyW }));
        }
        if (cols >= 1) g.push(ctx.text(ctx.svg, NF(o.price), { x: xPrice, y: cy, size: f, cls: 'viz-value', anchor: 'end', maxW: priceW }));
        g.push(ctx.text(ctx.svg, NF(o.amt), { x: xAmt, y: cy, size: f, cls: 'viz-value', anchor: 'end', maxW: amtW }));
        // 가장 큰 품목은 한 단계 짙게(강조색 아님)
        const big = o.amt === Math.max(...items.map((i) => i.amt));
        cap(run, run + o.amt, cy, big ? 'viz-mark s1' : 'viz-mark s3', big ? bh * 1.15 : bh);
        run += o.amt;
      }
      rowsG.push(g);
      y += rh;
      if (k === rows.length - 1) y += gapS;
    });

    // 정산 줄
    const cyS = y + rh / 2, gs = [];
    gs.push(ctx.text(ctx.svg, sumL.supply, { x: 0, y: cyS, size: f, cls: 'viz-label is-focus', maxW: nameW - pad * 0.5 }));
    gs.push(ctx.text(ctx.svg, NF(supply), { x: xAmt, y: cyS, size: f, cls: 'viz-value', anchor: 'end', maxW: amtW }));
    const ob = ctx.clamp(bh * 0.9, 4, 9);
    caps.push(ctx.el('rect', { class: 'viz-outline', x: ux(0) + 1, y: cyS - ob / 2, width: ux(supply) - ux(0) - 2, height: ob, rx: ob / 2 }));
    rowsG.push(gs);
    y += rh;
    const cyV = y + rh / 2, gv = [];
    gv.push(ctx.text(ctx.svg, sumL.vat, { x: 0, y: cyV, size: f, cls: 'viz-label', maxW: nameW - pad * 0.5 }));
    gv.push(ctx.text(ctx.svg, NF(vat), { x: xAmt, y: cyV, size: f, cls: 'viz-value', anchor: 'end', maxW: amtW }));
    cap(supply, total, cyV, 'viz-mark s2', bh);
    rowsG.push(gv);
    y += rh;

    // 총 견적액: 줄기 + 받침
    const cyT = y + fh / 2, gt = [];
    gt.push(ctx.text(ctx.svg, sumL.total, { x: 0, y: cyT, size: Math.round(f * 1.08), cls: 'viz-label is-focus', maxW: nameW - pad * 0.5 }));
    const ft = NF(total), unit = '원';
    const N = Math.max(Math.round(f * 1.25), Math.min(ctx.fs(44), Math.floor(fh * 0.55)));
    const pin = Math.round(N * 0.36);
    const pwOf = (Nn) => ctx.measure(ft, { size: Nn, cls: 'viz-num' }) + ctx.measure(unit, { size: Math.max(Nn * 0.4, 12), cls: 'viz-num-unit' }) + Nn * 0.06 + pin * 2;
    let Nn = N;
    while (Nn > f && pwOf(Nn) > Math.min(runW - f * 1.4, runW * 0.56)) Nn -= 1;
    const pw = pwOf(Nn), ph = Math.min(fh - 4, Math.round(Nn * 0.72 * 2.15));
    const sh = ctx.clamp(bh * 1.3, 6, 13);
    const xa = ux(0), xb = ux(total);
    let face = null, num = null;
    if (xb - xa >= pw + f * 1.2) {
      const pl = { x: xb - pw, y: cyT - ph / 2, w: pw, h: ph };
      const st = { x: xa + 1, y: cyT - sh / 2, w: xb - xa - pw - 1, h: sh };
      face = ctx.focusFill(ctx.svg, { stem: st, plinth: pl, side: 'right', r: Math.min(rad * 2 + 4, ph / 4), fillet: Math.min(8, (ph - sh) / 3), cap: 'round' }, { dir: 'x' });
      for (const op of [{ unit, min: Math.round(f * 1.15) }, { min: Math.round(f * 1.0) }]) {
        num = ctx.numberIn(ctx.svg, { box: face.vizPlinth || pl, value: ft, on: face, out: 'none', align: 'center', max: Nn, ...op });
        if (num.g) break;
      }
      if (!num || !num.g) { face.remove(); face = null; num = null; }
    }
    if (!face) {
      const bx = { x: xa + 1, y: cyT - Math.min(fh * 0.36, f * 1.1), w: xb - xa - 2, h: Math.min(fh * 0.72, f * 2.2) };
      face = ctx.focusFill(ctx.svg, { ...bx, r: Math.min(rad * 2 + 2, bx.h / 4) }, { dir: 'x' });
      const g2 = ctx.el('g'), tx = bx.x + bx.w - 6;
      ctx.text(g2, ft + unit, { x: tx, y: cyT, size: f, cls: 'viz-in-value ' + ctx.onClass(face, tx, cyT), anchor: 'end', maxW: Math.max(bx.w - 8, f * 2), keep: false });
      num = { g: g2 };
    }
    rowsG.push(gt);

    ctx.enter(headG, { kind: 'fade', delay: 0, duration: 400 });
    ctx.enter(caps, { kind: 'grow', delay: 200, stagger: 60, duration: 480 });
    const t0 = face ? ctx.enter(face, { kind: 'grow', delay: 200 + caps.length * 60, duration: 620 }) : 0;
    ctx.enter(num && num.g, { kind: 'fade', delay: t0 * 0.9, duration: 450 });
    rowsG.forEach((g, k) => ctx.enter(g, { kind: 'fade', delay: 100 + k * 45, duration: 360, dy: 4 }));
  }
});
