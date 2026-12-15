/* 요금제 표: 요금제 3-4열 × 머리(이름·값·값 기준·한 줄 소개) + 한도·포함 기능 줄.
   권하는 요금제(pick) 열 하나만 흰 면 상자(viz-box is-lift)로 띄우고, 강조색은 그 열 값 칸 하나(강조 면)에만 넣어 면 안 숫자로 키움. 킷 v1.4
   칸: 포함(체크) · 없음(줄표) · 수치(단위·digits, 열마다 같은 오른쪽 끝) · 글(무제한, 90일 같은 값).
   칠한 띠 없이 가는 줄(viz-hair)과 여백, 숫자 오른쪽 정렬, 글자 굵기로 위계. 긴 항목 이름·소개는 2줄로 접고, 안 되면 글자를 줄임(말줄임 없음).
   좁은 칸: 줄을 빼지 않고 글자·줄 높이·머리 높이부터 줄이고, 화면 11.5px 하한에서도 안 들어갈 때만 뒤쪽 항목을 빼고 「항목 외 n개」 */
VIZ.define({
  schema: { items: { min: 1, max: 16, row: { name: 'text', marks: 'list' } } },
  fields: { plans: 'list', pick: 'text|num?', headers: 'any?', digits: 'num?', unit: 'text?', pickLabel: 'text?', freeLabel: 'text?', askLabel: 'text?' },
  draw(ctx, d) {
    const { W, H } = ctx;
    const ok = (v) => typeof v === 'number' && isFinite(v);
    const txt = (v) => (typeof v === 'string' ? v.trim() : ok(v) ? String(v) : '');
    const dig = (v) => (ok(v) && v >= 0 ? Math.min(3, Math.round(v)) : null);
    const allDig = dig(d.digits);
    const NUM = (v, dg) => (v < 0 ? '−' : '') + Math.abs(v).toLocaleString('ko-KR', { minimumFractionDigits: dg, maximumFractionDigits: dg });

    // 요금제 열: {name, price, unit, per, desc, pick}. 5열 넘는 몫은 「요금제 외 n개」
    const MAXP = 5;
    const U = typeof d.unit === 'string' ? d.unit : '원';
    const FREE = txt(d.freeLabel) || '무료', ASK = txt(d.askLabel) || '문의';
    let plans = d.plans.map((p) => {
      if (typeof p === 'string') return { name: p.trim(), price: null, unit: U, per: '', desc: '' };
      if (!p || typeof p !== 'object' || !txt(p.name)) return null;
      return { name: txt(p.name), price: ok(p.price) ? p.price : txt(p.price) || null, unit: typeof p.unit === 'string' ? p.unit : U, per: txt(p.per), desc: txt(p.desc), pick: p.pick === true };
    }).filter(Boolean);
    if (!plans.length) return ctx.empty('plans가 비어 있음');
    const moreP = Math.max(0, plans.length - MAXP);
    plans = plans.slice(0, MAXP);
    const nP = plans.length;
    const priceDig = allDig !== null ? allDig : plans.every((p) => !ok(p.price) || Number.isInteger(p.price)) ? 0 : 1;
    // 값 글: 0은 무료, 값이 없으면 문의, 글이면 그대로
    plans.forEach((p) => {
      if (ok(p.price) && p.price === 0) { p.ps = FREE; p.pu = ''; }
      else if (ok(p.price)) { p.ps = NUM(p.price, priceDig); p.pu = p.unit; }
      else { p.ps = p.price || ASK; p.pu = ''; }
    });

    // 권하는 열: data.pick(이름·번호) > plans[].pick > 없음('none'이면 강조 없음)
    let pi = -1;
    if (ok(d.pick) && Number.isInteger(d.pick) && d.pick >= 0 && d.pick < nP) pi = d.pick;
    else if (typeof d.pick === 'string' && d.pick !== 'none') pi = plans.findIndex((p) => p.name === d.pick.trim());
    if (pi < 0 && d.pick !== 'none') pi = plans.findIndex((p) => p.pick);

    // 칸: 포함 yes / 일부 part / 없음 no / 수 num / 글 text
    const YES = ['yes', 'y', 'o', '✓', '✔', 'true', '포함', '있음', '지원', '가능'];
    const PART = ['partial', 'part', 'limited', '일부', '부분', '제한'];
    const NO = ['no', 'n', 'x', '✗', '-', '–', '—', 'false', 'none', '없음', '미포함', '불가'];
    const markOf = (v, unit, dg) => {
      if (v === true) return { k: 'yes' };
      if (ok(v)) return { k: 'num', v, s: NUM(v, dg) + unit };
      if (typeof v === 'string') {
        const s = v.trim(), l = s.toLowerCase();
        if (!s || NO.indexOf(l) >= 0) return { k: 'no' };
        if (YES.indexOf(l) >= 0) return { k: 'yes' };
        if (PART.indexOf(l) >= 0) return { k: 'part', s: '일부' };
        return { k: 'text', s };
      }
      return { k: 'no' };
    };
    const itemsAll = d.items.map((it) => {
      const unit = typeof it.unit === 'string' ? it.unit : '';
      const own = dig(it.digits);
      const nums = it.marks.filter(ok);
      const dg = own !== null ? own : allDig !== null ? allDig : nums.every((v) => Number.isInteger(v)) ? 0 : 1;
      return { name: txt(it.name), marks: plans.map((_, j) => markOf(it.marks[j], unit, dg)) };
    }).filter((it) => it.name);
    if (!itemsAll.length) return ctx.empty('항목이 없음');

    const hd = d.headers && typeof d.headers === 'object' && !Array.isArray(d.headers) ? d.headers : {};
    const HI = hd.item === '' ? '' : txt(hd.item) || '포함 항목';
    const TAG = d.pickLabel === '' ? '' : txt(d.pickLabel) || '추천';
    const hasPer = plans.some((p) => p.per), hasDesc = plans.some((p) => p.desc);

    const sc = ctx.scale || 1;
    const lo = Math.max(ctx.embed ? 12 : 14, Math.ceil(11.5 / sc));  // 1280 판은 14px, 끼워 쓰기 칸은 화면 11.5px 하한
    const fs0 = ctx.fs(18);
    const sizes = [];
    for (let s = fs0; s >= lo; s -= 1) sizes.push(s);
    const sz = (f, k) => Math.max(lo, Math.round(f * k));
    const M = (s, st) => ctx.measure(s, st);
    const wrapAll = (s, w, st) => (s ? ctx.wrap(s, w, st, 40) : []);

    // 배치 한 벌. tier: tall | mid | flat(머리·줄 높이 단계)
    const plan = (f, tier, items) => {
      const pad = Math.max(6, f * 0.6), hf = sz(f, 0.86), nameS = Math.max(lo, Math.round(f * 1.1));
      const maxL = f <= lo ? 3 : 2;
      const stI = { size: f, cls: 'viz-label' }, stN = { size: nameS, cls: 'pp-plan', weight: 700 };
      const stS = { size: hf, cls: 'pp-sub' };
      const numW = Math.max(0, ...items.map((it) => Math.max(0, ...it.marks.map((m) => (m.k === 'num' ? M(m.s, { size: f, cls: 'pp-num' }) : 0)))));
      const textW = Math.max(0, ...items.map((it) => Math.max(0, ...it.marks.map((m) => (m.k === 'text' || m.k === 'part' ? M(m.s, { size: sz(f, 0.94), cls: 'pp-text' }) : 0)))));
      const minCol = Math.max(f * 4.2, numW + pad * 2, textW + pad * 2, ...plans.map((p) => M(p.ps + p.pu, { size: f, cls: 'pp-price', weight: 700 }) + pad * 2));
      const nat = Math.max(M(HI, { size: hf, cls: 'viz-tick' }), ...items.map((it) => M(it.name, stI))) + pad * 2;
      let labW = Math.min(nat, W * 0.36);
      if (labW + nP * minCol > W) { labW = W - nP * minCol; if (labW < f * 4) return null; }
      const colW = Math.min((W - labW) / nP, f * 13);  // 요금제 열 폭에 상한, 남는 폭은 항목 이름 열
      labW = W - colW * nP;
      // 값 글자: f*1.45에서 시작해 열 폭에 들 때까지 줄임(하한은 본문 글자)
      let priceS = Math.max(lo, Math.round(f * 1.45));
      while (priceS > f && plans.some((p) => M(p.ps + p.pu, { size: priceS, cls: 'pp-price', weight: 700 }) > colW - pad * 2)) priceS -= 1;
      const stP = { size: priceS, cls: 'pp-price', weight: 700 };
      const lines = items.map((it) => wrapAll(it.name, labW - pad * 2 + 1, stI));
      if (lines.some((l) => l.length > maxL)) return null;
      const nl = Math.max(1, ...plans.map((p) => wrapAll(p.name, colW - pad * 2, stN).length));
      const pl = hasPer ? Math.max(1, ...plans.map((p) => wrapAll(p.per, colW - pad * 2, stS).length)) : 0;
      const dl = hasDesc ? Math.max(1, ...plans.map((p) => wrapAll(p.desc, colW - pad * 2, stS).length)) : 0;
      if (nl > 2 || pl > 2 || dl > maxL) return null;
      const tagH = TAG && pi >= 0 ? (tier === 'flat' ? hf * 1.5 : hf * 1.9) : f * 0.4;
      const nameH = nameS * 1.25 * nl;
      // 값 줄: 면 안 숫자가 값 글자보다 커질 자리(숫자 높이 + 킷 numberIn 위아래 여백 약 20)
      const priceH = Math.max(tier === 'tall' ? f * 3.6 : tier === 'mid' ? f * 2.8 : f * 2.1, priceS * 1.3 + 22);
      const perH = pl ? hf * 1.25 * pl + hf * 0.2 : 0;
      const descH = dl ? hf * 1.28 * dl + f * (tier === 'flat' ? 0.3 : 0.6) : 0;
      const headH = tagH + nameH + priceH + perH + descH + f * (tier === 'flat' ? 0.4 : 0.7);
      const moreH = f * 1.6;
      const base = lines.map((l) => Math.max(f * (tier === 'tall' ? 2.0 : tier === 'mid' ? 1.6 : 1.25), l.length * f * (tier === 'flat' ? 1.18 : 1.22) + f * (tier === 'flat' ? 0.12 : 0.4)));
      const used = headH + base.reduce((a, b) => a + b, 0) + f * 0.5;
      const showMore = items.length < itemsAll.length || (ctx.more && ctx.more.items) || moreP;
      if (used + (showMore ? moreH : 0) > H) return null;
      return { f, tier, pad, hf, nameS, priceS, stI, stN, stP, stS, numW, colW, labW, lines, nl, pl, dl, tagH, nameH, priceH, perH, descH, headH, moreH, base, used };
    };

    let L = null, items = itemsAll.slice(), dropped = 0;
    search:
    for (const f of sizes) {
      for (const tier of ['tall', 'mid', 'flat']) { L = plan(f, tier, items); if (L) break search; }
    }
    // 마지막 수단: 가장 작은 글자에서 뒤쪽 항목부터 빼고 「항목 외 n개」
    if (!L) {
      while (!L && items.length > 1) { items.pop(); dropped += 1; L = plan(lo, 'flat', items); }
      if (!L) return ctx.empty('칸이 너무 작음');
    }

    const { f, pad, hf, nameS, priceS, stI, stN, stP, stS, colW, labW, lines, tagH, nameH, priceH, perH, descH, headH, moreH } = L;
    const moreN = dropped + ((ctx.more && ctx.more.items) || 0);
    const moreT = [moreN ? '항목 외 ' + moreN + '개' : '', moreP ? '요금제 외 ' + moreP + '개' : ''].filter(Boolean).join(' · ');
    // 남는 높이: 줄마다 f*0.7까지 늘리고, 나머지는 위아래로
    const rows = L.base.slice();
    let slack = Math.max(0, H - L.used - (moreT ? moreH : 0));
    const grow = Math.min(f * 0.7, slack / rows.length);
    rows.forEach((h, k) => { rows[k] = h + grow; });
    slack = Math.max(0, H - L.used - grow * rows.length - (moreT ? moreH : 0));
    const yTop = slack * 0.45;
    const rad = parseFloat(ctx.css('--mark-radius')) || 0;
    const X0 = labW;
    const cxOf = (j) => X0 + colW * j + colW / 2;
    const rowY = [];
    let yy = yTop + headH;
    rows.forEach((h) => { rowY.push(yy); yy += h; });
    const tableBot = yy;
    const bands = [], marks = [], late = [], heads = [];

    // 머리 자리
    const yTag = yTop, yName = yTag + tagH, yPrice = yName + nameH, yPer = yPrice + priceH, yDesc = yPer + perH;
    // 가는 줄: 머리 아래, 줄 사이, 표 아래(권하는 열의 흰 상자 밑으로 깔림)
    const hairAt = (y) => bands.push(ctx.el('line', { class: 'viz-hair', x1: 0, x2: W, y1: Math.round(y) + 0.5, y2: Math.round(y) + 0.5 }));
    hairAt(yTop + headH);
    for (let k = 1; k < rows.length; k += 1) hairAt(rowY[k]);
    hairAt(tableBot);
    // 권하는 열: 꼬리표부터 마지막 줄 아래까지 흰 면 상자, 강조 면은 값 칸 하나
    let face = null, lift = null, faceBox = null;
    if (pi >= 0) {
      const inset = Math.min(4, colW * 0.035), x0 = X0 + colW * pi;
      lift = ctx.el('rect', { class: 'viz-box is-lift', x: x0 + inset, y: yTop, width: colW - inset * 2, height: tableBot - yTop + f * 0.5, rx: Math.min(Math.max(rad * 2 + 2, 6), colW / 8) });
      const ix = Math.max(pad * 0.9, colW * 0.08), iy = Math.max(3, priceH * 0.08);
      faceBox = { x: x0 + ix, y: yPrice + iy, w: colW - ix * 2, h: priceH - iy * 2 };
      face = ctx.focusFill(ctx.svg, { ...faceBox, r: Math.min(rad * 2 + 2, faceBox.h / 4) }, { dir: 'x' });
    }
    const putLines = (ls, x, cy, st, anchor, into) => {
      const g = ctx.el('g');
      const lh = st.size * 1.25;
      ls.forEach((s, q) => ctx.text(g, s, { ...st, x, y: cy + (q - (ls.length - 1) / 2) * lh, anchor, keep: false }));
      into.push(g);
      return g;
    };
    if (HI) heads.push(ctx.text(ctx.svg, HI, { x: pad, y: headH + yTop - f * 0.75, size: hf, cls: 'viz-tick', maxW: labW - pad * 2 }));
    let num = null;
    plans.forEach((p, j) => {
      const cx = cxOf(j), on = j === pi && face, x0 = X0 + colW * j;
      if (on && TAG) heads.push(ctx.text(ctx.svg, TAG, { x: cx, y: yTag + tagH * 0.6, size: hf, cls: 'pp-tag', weight: 750, anchor: 'middle', keep: false }));
      const ny = yName + nameH / 2;
      putLines(wrapAll(p.name, colW - pad * 2, stN), cx, ny, on ? { ...stN, weight: 800 } : stN, 'middle', heads);
      const py = yPrice + priceH / 2;
      if (on) {
        // 면 안 숫자: 값 칸 강조 면 가운데, 면 높이는 숫자 글자 높이의 2.2배 안
        num = ctx.numberIn(ctx.svg, { box: faceBox, value: p.ps, unit: p.pu, on: face, out: 'none', align: 'center', min: priceS, max: Math.max(priceS * 1.1, faceBox.h * 0.8) });
        if (!num.g) num = { g: ctx.text(ctx.svg, p.ps + p.pu, { x: cx, y: py, size: priceS, cls: 'pp-on', weight: 750, anchor: 'middle', keep: false }) };
      } else {
        // 다른 요금제 값: 같은 높이 기준선, 단위는 작게
        // 강조 열이 있으면 다른 값은 한 단계 작게(면 안 숫자가 늘 가장 큼)
        const ps2 = pi >= 0 ? Math.max(lo, Math.round(priceS * 0.86)) : priceS;
        const t = ctx.text(ctx.svg, '', { x: cx, y: py, size: ps2, cls: 'pp-price', weight: 700, anchor: 'middle', keep: false });
        const a = ctx.el('tspan', {}, t); a.textContent = p.ps;
        if (p.pu) { const u = ctx.el('tspan', { class: 'pp-price-u' }, t); u.textContent = p.pu; u.style.fontSize = Math.max(lo, Math.round(ps2 * 0.62)) + 'px'; }
        heads.push(t);
      }
      if (p.per) putLines(wrapAll(p.per, colW - pad * 2, stS), cx, yPer + perH / 2, stS, 'middle', heads);
      if (p.desc) {
        const ls = wrapAll(p.desc, colW - pad * 2, stS);
        putLines(ls, cx, yDesc + descH / 2, on ? { ...stS, cls: 'pp-desc', weight: 650 } : { ...stS, cls: 'pp-desc' }, 'middle', heads);
      }
    });

    // 칸 표식
    const mk = ctx.clamp(f * 0.42, 5, 12);
    const drawMark = (m, j, cy) => {
      const cx = cxOf(j), on = j === pi && face;
      const g = ctx.el('g', { class: 'pp-m' + (on ? ' is-pick' : '') });
      if (m.k === 'yes') ctx.el('path', { class: 'pp-chk', d: `M${cx - mk * 0.9} ${cy + mk * 0.05}L${cx - mk * 0.25} ${cy + mk * 0.7}L${cx + mk * 0.95} ${cy - mk * 0.6}` }, g);
      else if (m.k === 'no') ctx.el('line', { class: 'pp-no', x1: cx - mk * 0.55, x2: cx + mk * 0.55, y1: cy, y2: cy }, g);
      else if (m.k === 'num') ctx.text(g, m.s, { x: cx + Math.min(L.numW, colW - pad * 2) / 2, y: cy, size: f, cls: 'pp-num', weight: on ? 800 : 600, anchor: 'end', keep: false });
      else ctx.text(g, m.s, { x: cx, y: cy, size: sz(f, 0.94), cls: m.k === 'part' ? 'pp-part' : 'pp-text', weight: on ? 800 : 600, anchor: 'middle', maxW: colW - pad * 2, keep: false });
      marks.push(g);
    };
    items.forEach((it, k) => {
      const y = rowY[k], h = rows[k], cy = y + h / 2;
      putLines(lines[k], pad, cy, stI, 'start', late);
      it.marks.forEach((m, j) => drawMark(m, j, cy));
    });
    const under = lift || face;
    if (under) bands.forEach((b) => ctx.svg.insertBefore(b, under));
    if (moreT) late.push(ctx.text(ctx.svg, moreT, { x: pad, y: tableBot + f * 0.5 + moreH * 0.5, size: hf, cls: 'viz-tick', weight: 650, keep: false }));

    if (lift) ctx.enter(lift, { kind: 'fade', delay: 60, duration: 400 });
    const t0 = face ? ctx.enter(face, { kind: 'fade', delay: 100, duration: 500 }) : 0;
    ctx.enter(num && num.g, { kind: 'fade', delay: t0, duration: 450 });
    ctx.enter(bands, { kind: 'fade', delay: 0, stagger: 20, duration: 400 });
    ctx.enter(marks, { kind: 'fade', delay: 250, stagger: 8, duration: 300 });
    ctx.enter(late.concat(heads), { kind: 'fade', delay: 200, duration: 400 });
  }
});
