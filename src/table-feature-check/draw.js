/* 기능 체크 비교표: 기능 묶음 행 × 제품·요금제 열. 칸마다 지원(● + 체크)·일부(◐)·없음(–) 표식, 수치 칸은 오른쪽 맞춤 숫자.
   권하는 열(pick)은 머리 받침만 강조 면(지원 항목 수를 그 면 안 숫자로), 아래 기능 줄은 1px 테 캡슐로 묶고 굵은 표식. 킷 v1.4
   줄은 칠한 띠 없이 1px 가는 줄로 나눔. 묶음 이름은 넉넉하면 묶음 머리 줄, 낮은 칸이면 왼쪽 묶음 띠.
   좁은 칸: 줄을 빼지 않고 글자·줄 높이·머리 높이부터 줄이고, 화면 11.5px 하한에서도 안 들어갈 때만 뒤쪽 기능을 빼고 「외 n개」 */
VIZ.define({
  schema: { groups: { min: 1, max: 40, row: { name: 'text', features: 'list' } } },
  fields: { products: 'list', pick: 'text|num?', headers: 'any?', digits: 'num?', legend: 'any?' },
  draw(ctx, d) {
    const { W, H } = ctx;
    const ok = (v) => typeof v === 'number' && isFinite(v);
    const dig = (v) => (ok(v) && v >= 0 ? Math.min(3, Math.round(v)) : null);
    const allDig = dig(d.digits);
    const NUM = (v, dg) => (v < 0 ? '−' : '') + Math.abs(v).toLocaleString('ko-KR', { minimumFractionDigits: dg, maximumFractionDigits: dg });
    const txt = (v) => (typeof v === 'string' ? v : ok(v) ? String(v) : '');

    // 제품 열: 글 또는 {name, sub}. 6열 넘는 몫은 「외 n개 제품」
    const MAXP = 6;
    let prods = d.products.map((p) => {
      if (typeof p === 'string' || ok(p)) return { name: String(p), sub: '' };
      if (p && typeof p === 'object' && txt(p.name)) return { name: txt(p.name), sub: txt(p.sub) };
      return null;
    }).filter((p) => p && p.name);
    if (!prods.length) return ctx.empty('products가 비어 있음');
    const moreP = Math.max(0, prods.length - MAXP);
    prods = prods.slice(0, MAXP);
    const nP = prods.length;

    // 표식: 지원 yes / 일부 part / 없음 no / 수 num / 그 밖의 글 text
    const YES = ['yes', 'y', 'o', '✓', '✔', '●', 'true', 'full', '지원', '있음', '가능'];
    const PART = ['partial', 'part', 'half', 'p', '◐', '△', 'limited', '일부', '부분', '제한'];
    const NO = ['no', 'n', 'x', '✗', '✕', '-', '–', '—', 'false', 'none', '없음', '미지원', '불가'];
    const markOf = (v, unit, dg) => {
      if (v === true) return { k: 'yes' };
      if (ok(v)) return { k: 'num', v, s: NUM(v, dg) + unit };
      if (typeof v === 'string') {
        const s = v.trim(), l = s.toLowerCase();
        if (!s || NO.indexOf(l) >= 0) return { k: 'no' };
        if (YES.indexOf(l) >= 0) return { k: 'yes' };
        if (PART.indexOf(l) >= 0) return { k: 'part' };
        return { k: 'text', s };
      }
      return { k: 'no' };
    };
    let groups = d.groups.map((g) => ({
      name: g.name,
      feats: g.features.filter((f) => f && typeof f === 'object' && txt(f.name)).map((f) => {
        const unit = typeof f.unit === 'string' ? f.unit : '';
        const own = dig(f.digits);
        const nums = Array.isArray(f.marks) ? f.marks.filter(ok) : [];
        const dg = own !== null ? own : allDig !== null ? allDig : nums.every((v) => Number.isInteger(v)) ? 0 : 1;
        return { name: txt(f.name), marks: prods.map((_, j) => markOf(Array.isArray(f.marks) ? f.marks[j] : undefined, unit, dg)) };
      })
    })).filter((g) => g.feats.length);
    if (!groups.length) return ctx.empty('기능이 없음');

    // 지원 항목 수(일부는 빼고 셈): 전체 기능 기준
    const allFeats = groups.reduce((a, g) => a.concat(g.feats), []);
    const NF = allFeats.length;
    const counts = prods.map((_, j) => allFeats.filter((f) => { const m = f.marks[j]; return m.k === 'yes' || m.k === 'text' || (m.k === 'num' && m.v > 0); }).length);
    let pi = -1;
    if (ok(d.pick) && Number.isInteger(d.pick) && d.pick >= 0 && d.pick < nP) pi = d.pick;
    else if (typeof d.pick === 'string') pi = prods.findIndex((p) => p.name === d.pick);
    if (pi < 0 && d.pick !== 'none') counts.forEach((c, j) => { if (pi < 0 || c > counts[pi]) pi = j; });

    // 머리 글·범례 글
    const hd = d.headers && typeof d.headers === 'object' && !Array.isArray(d.headers) ? d.headers : {};
    const hl = Array.isArray(d.headers) ? d.headers : [];
    const HF = txt(hd.feature !== undefined ? hd.feature : hl[0]) || (hd.feature === '' || hl[0] === '' ? '' : '기능');
    const HC = txt(hd.count !== undefined ? hd.count : hl[1]) || (hd.count === '' || hl[1] === '' ? '' : '지원 항목');
    const lg = d.legend && typeof d.legend === 'object' && !Array.isArray(d.legend) ? d.legend : {};
    const LG = { yes: txt(lg.yes) || '지원', part: txt(lg.partial) || txt(lg.part) || '일부', no: txt(lg.no) || '없음' };

    const sc = ctx.scale || 1;
    const lo = Math.max(ctx.embed ? 12 : 14, Math.ceil(11.5 / sc));  // 1280 판은 14px, 끼워 쓰기 칸은 화면 11.5px 하한
    const fs0 = ctx.fs(17);
    const floorF = Math.max(14, Math.ceil(13 / sc));
    const sizes = [], sizesX = [];
    for (let s = fs0; s >= Math.min(fs0, floorF); s -= 1) sizes.push(s);
    for (let s = Math.min(fs0, floorF) - 1; s >= lo; s -= 1) sizesX.push(s);
    const sz = (f, k) => Math.max(lo, Math.round(f * k));
    const M = (s, size, cls, weight) => ctx.measure(s, { size, cls, weight });

    // 배치: mode rows(묶음 머리 줄) | side(왼쪽 묶음 띠), tier tall | mid | flat
    const plan = (f, mode, tier, gs) => {
      const nF = gs.reduce((n, g) => n + g.feats.length, 0), nG = gs.length;
      const pad = Math.max(5, f * 0.55), hf = sz(f, 0.86), nameS = Math.round(f * 1.05);
      const gW = mode === 'side' ? Math.min(Math.max(...gs.map((g) => M(g.name, f, 'fc-group'))) + pad * 2, W * 0.16) : 0;
      const fts = gs.reduce((a, g) => a.concat(g.feats), []);
      const numW = Math.max(0, ...fts.map((ft) => Math.max(0, ...ft.marks.map((m) => (m.k === 'num' ? M(m.s, f, 'fc-num') : 0)))));
      const minCol = Math.max(f * 3.4, numW + pad * 2, M('99개', sz(f, 1.1), 'fc-count') + pad * 2);
      let nameW = Math.min(Math.max(...fts.map((ft) => M(ft.name, f, 'viz-label'))) + pad * 2, W * 0.42);
      nameW = Math.max(nameW, M(HC + '(' + NF + '개 중)', hf, 'viz-tick') + pad * 2 - gW);
      if (gW + nameW + nP * minCol > W) { nameW = W - gW - nP * minCol; if (nameW < f * 5) return null; }
      const colW = Math.min((W - gW - nameW) / nP, f * 14);  // 남는 폭은 제품 열이 나눠 가짐(너무 넓으면 이름 칸으로)
      nameW = W - gW - colW * nP;
      const pnL = prods.some((p) => M(p.name, nameS, 'fc-prod') > colW - pad * 2) ? 2 : 1;
      const hasSub = prods.some((p) => p.sub);
      const nameH = nameS * 1.28 * pnL;
      const subL = prods.some((p) => p.sub && M(p.sub, hf, 'fc-sub') > colW - pad * 2) ? 2 : 1;
      const subH = hasSub ? hf * (subL > 1 ? 2.7 : 1.45) : 0;
      const countH = tier === 'tall' ? f * 4 : tier === 'mid' ? f * 2.5 : f * 1.55;
      const headH = f * 0.45 + nameH + subH + countH + f * 0.35;
      const grpH = mode === 'rows' ? f * 1.7 : 0, gGap = mode === 'side' ? f * 0.4 : 0;
      const footH = f * 1.8;
      const A = H - headH - footH - grpH * nG - gGap * (nG - 1);
      const need = tier === 'tall' ? f * 1.9 : tier === 'mid' ? f * 1.4 : f * 1.22;
      let rh = A / nF;
      if (rh < need) return null;
      rh = Math.min(rh, f * 2.6);
      const used = headH + footH + grpH * nG + gGap * (nG - 1) + rh * nF;
      return { f, mode, tier, pad, hf, nameS, gW, nameW, colW, numW, pnL, subL, hasSub, nameH, subH, countH, headH, grpH, gGap, footH, rh, used };
    };

    let L = null, more = 0;
    const order = [['rows', 'tall'], ['side', 'tall'], ['rows', 'mid'], ['side', 'mid'], ['rows', 'flat'], ['side', 'flat']];
    search:
    for (const [mode, tier] of order) {
      for (const f of tier === 'flat' ? sizes.concat(sizesX) : sizes) {
        L = plan(f, mode, tier, groups);
        if (L) break search;
      }
    }
    // 마지막 수단: 가장 작은 글자에서 뒤쪽 기능부터 빼고 「외 n개」
    if (!L) {
      const fMin = sizesX.length ? sizesX[sizesX.length - 1] : sizes[sizes.length - 1];
      while (!L && (groups.length > 1 || groups[0].feats.length > 1)) {
        const g = groups[groups.length - 1];
        g.feats.pop(); more += 1;
        if (!g.feats.length) groups.pop();
        L = plan(fMin, 'side', 'flat', groups);
      }
      if (!L) return ctx.empty('칸이 너무 작음');
    }

    const { f, mode, pad, hf, nameS, gW, nameW, colW, pnL, subL, hasSub, nameH, subH, countH, headH, grpH, gGap, footH, rh } = L;
    const rad = parseFloat(ctx.css('--mark-radius')) || 0;
    const yTop = Math.max(0, (H - L.used) / 2);
    const X0 = gW + nameW;
    const cxOf = (j) => X0 + colW * j + colW / 2;
    const bands = [], bandsPre = [], marks = [], late = [], head = [];

    // 권하는 열: 강조 면은 머리(이름·값·지원 수) 받침 하나만. 아래 기능 줄은 1px 테 캡슐로 열을 묶음(면으로 덮지 않음)
    const tableBot = yTop + L.used - footH;
    let face = null;
    if (pi >= 0) {
      const inset = Math.min(4, colW * 0.04), fx = X0 + colW * pi + inset, fw = colW - inset * 2, fr = Math.min(rad * 3, colW / 6, 14);
      bandsPre.push(ctx.el('rect', { class: 'viz-hair', x: fx, y: yTop, width: fw, height: tableBot - yTop + f * 0.25, rx: fr }));
      face = ctx.focusFill(ctx.svg, { x: fx, y: yTop, w: fw, h: headH - f * 0.15, r: fr }, { dir: 'y' });
    }
    const onCls = (x, y) => { const c = ctx.onClass(face, x, y); return c.indexOf('on-hi') >= 0 ? ' on-hi' : ''; };

    // 머리: 제품 이름 · 딸린 글 · 지원 항목 수
    const nameY = yTop + f * 0.45, subY = nameY + nameH, countY = subY + subH;
    if (HF) head.push(ctx.text(ctx.svg, HF, { x: pad * 0.6, y: nameY + nameH / 2, size: hf, cls: 'viz-tick', maxW: gW + nameW - pad * 1.2 }));
    if (HC) head.push(ctx.text(ctx.svg, HC + '(' + NF + '개 중)', { x: pad * 0.6, y: countY + countH / 2, size: hf, cls: 'viz-tick', maxW: gW + nameW - pad * 1.2 }));
    let num = null;
    prods.forEach((p, j) => {
      const cx = cxOf(j), on = j === pi;
      const ny = nameY + nameH / 2;
      head.push(ctx.text(ctx.svg, p.name, { x: cx, y: ny, size: nameS, cls: on ? 'fc-on' + onCls(cx, ny) : 'fc-prod', weight: on ? 700 : undefined, anchor: 'middle', maxW: colW - pad * 2, lines: pnL }));
      if (hasSub && p.sub) {
        const sy = subY + subH / 2;
        head.push(ctx.text(ctx.svg, p.sub, { x: cx, y: sy, size: hf, cls: on ? 'fc-on-sub' + onCls(cx, sy) : 'fc-sub', anchor: 'middle', maxW: colW - pad * 2, lines: subL }));
      }
      const cy = countY + countH / 2;
      if (on) {
        // 면 안 숫자: 들어가는 가장 큰 크기로 한 번 재고, 숫자가 열 가운데 오게 상자를 옮겨 다시 넣음
        const box = { x: X0 + colW * j, y: countY, w: colW, h: countH };
        const o = { box, value: String(counts[j]), unit: '개', on: face, out: 'none', align: 'bl', min: sz(f, 1.15), max: Math.max(f * 1.6, countH * 1.1) };
        num = ctx.numberIn(ctx.svg, o);
        if (num.g && num.glyph) {
          const dx = cx - (num.glyph.x + num.glyph.w / 2);
          num.g.remove();
          num = ctx.numberIn(ctx.svg, { ...o, box: { ...box, x: box.x + dx } });
        }
        if (!num.g) num = { g: ctx.text(ctx.svg, counts[j] + '개', { x: cx, y: cy, size: sz(f, 1.2), cls: 'fc-on' + onCls(cx, cy), weight: 700, anchor: 'middle', maxW: colW - pad * 2 }) };
      } else head.push(ctx.text(ctx.svg, counts[j] + '개', { x: cx, y: cy, size: sz(f, 1.1), cls: 'fc-count', anchor: 'middle', maxW: colW - pad * 2 }));
    });

    // 표식 하나
    const mr = ctx.clamp(rh * 0.3, 5, f * 0.52);
    const drawMark = (m, j, cy) => {
      const cx = cxOf(j), on = false, pk = j === pi;
      const g = ctx.el('g', { class: 'fc-m' + (pk ? ' is-pick' : '') });
      if (m.k === 'yes') {
        ctx.el('circle', { class: 'fc-yes', cx, cy, r: mr }, g);
        ctx.el('path', { class: 'fc-chk', d: `M${cx - mr * 0.45} ${cy + mr * 0.02}L${cx - mr * 0.1} ${cy + mr * 0.36}L${cx + mr * 0.48} ${cy - mr * 0.34}` }, g);
      } else if (m.k === 'part') {
        ctx.el('circle', { class: 'fc-ring', cx, cy, r: mr - 0.75 }, g);
        ctx.el('path', { class: 'fc-half', d: `M${cx} ${cy - mr}A${mr} ${mr} 0 0 0 ${cx} ${cy + mr}Z` }, g);
      } else if (m.k === 'no') {
        ctx.el('line', { class: 'fc-no', x1: cx - mr * 0.55, x2: cx + mr * 0.55, y1: cy, y2: cy }, g);
      } else if (m.k === 'num') {
        // 수치: 모든 열에서 같은 오른쪽 끝(열 가운데 + 가장 긴 수치 폭의 절반)
        ctx.text(g, m.s, { x: cx + Math.min(L.numW, colW - pad * 2) / 2, y: cy, size: f, cls: 'fc-num', weight: pk ? 750 : 500, anchor: 'end', maxW: colW - pad * 2, keep: false });
      } else {
        ctx.text(g, m.s, { x: cx, y: cy, size: sz(f, 0.92), cls: on ? 'fc-on' + onCls(cx, cy) : 'fc-text', anchor: 'middle', maxW: colW - pad * 2, keep: false });
      }
      marks.push(g);
    };

    // 몸통
    let y = yTop + headH;
    groups.forEach((g, gi) => {
      if (mode === 'rows') {
        late.push(ctx.text(ctx.svg, g.name, { x: pad * 0.6, y: y + grpH * 0.58, size: f, cls: 'fc-group', maxW: nameW - pad * 1.2 }));
        y += grpH;
      } else if (gi > 0) y += gGap;
      const gy0 = y;
      g.feats.forEach((ft, k) => {
        const cy = y + rh / 2;
        if (k > 0) bands.push(ctx.el('line', { class: 'viz-hair', x1: gW, x2: W, y1: y, y2: y }));
        late.push(ctx.text(ctx.svg, ft.name, { x: gW + pad, y: cy, size: f, cls: 'viz-label', maxW: nameW - pad * 1.5 }));
        ft.marks.forEach((m, j) => drawMark(m, j, cy));
        y += rh;
      });
      if (mode === 'side') {
        const gh = y - gy0;
        late.push(ctx.text(ctx.svg, g.name, { x: pad * 0.6, y: gy0 + Math.min(rh, gh) / 2, size: f, cls: 'fc-group', maxW: gW - pad * 1.6 }));
      }
    });
    // 면이 띠 위에 오게 띠를 면 앞으로 옮기지 않음: 띠는 면보다 먼저 그려야 하므로 맨 앞에 끼움
    if (face) bands.concat(bandsPre).forEach((b) => ctx.svg.insertBefore(b, face));

    // 범례 + 「외 n개」
    const fy = tableBot + footH * 0.6, ls = sz(f, 0.86), lm = Math.max(4, Math.min(mr, ls * 0.42));
    let lx = pad * 0.6;
    const leg = ctx.el('g', { class: 'fc-m' });
    const item = (k, label) => {
      const cx = lx + lm;
      if (k === 'yes') {
        ctx.el('circle', { class: 'fc-yes', cx, cy: fy, r: lm }, leg);
        ctx.el('path', { class: 'fc-chk', d: `M${cx - lm * 0.45} ${fy + lm * 0.02}L${cx - lm * 0.1} ${fy + lm * 0.36}L${cx + lm * 0.48} ${fy - lm * 0.34}` }, leg);
      } else if (k === 'part') {
        ctx.el('circle', { class: 'fc-ring', cx, cy: fy, r: lm - 0.75 }, leg);
        ctx.el('path', { class: 'fc-half', d: `M${cx} ${fy - lm}A${lm} ${lm} 0 0 0 ${cx} ${fy + lm}Z` }, leg);
      } else ctx.el('line', { class: 'fc-no', x1: cx - lm * 0.55, x2: cx + lm * 0.55, y1: fy, y2: fy }, leg);
      const t = ctx.text(leg, label, { x: lx + lm * 2 + ls * 0.35, y: fy, size: ls, cls: 'fc-legend', keep: false });
      lx += lm * 2 + ls * 0.35 + t.vizW + ls * 1.1;
    };
    const used = { yes: false, part: false, no: false };
    groups.forEach((g) => g.feats.forEach((ft) => ft.marks.forEach((m) => { if (used[m.k] !== undefined) used[m.k] = true; })));
    ['yes', 'part', 'no'].forEach((k) => { if (used[k]) item(k, LG[k]); });
    late.push(leg);
    const moreT = [more > 0 ? '기능 외 ' + more + '개' : '', moreP > 0 ? '제품 외 ' + moreP + '개' : ''].filter(Boolean).join(' · ');
    if (moreT) late.push(ctx.text(ctx.svg, moreT, { x: W - pad * 0.6, y: fy, size: ls, cls: 'fc-legend', anchor: 'end', weight: 600, maxW: Math.max(ls * 4, W - lx - pad) }));

    const t0 = face ? ctx.enter(face, { kind: 'fade', delay: 100, duration: 500 }) : 0;
    ctx.enter(num && num.g, { kind: 'fade', delay: t0, duration: 450 });
    ctx.enter(bands.concat(bandsPre), { kind: 'fade', delay: 0, duration: 400 });
    ctx.enter(marks, { kind: 'fade', delay: 250, stagger: 8, duration: 300 });
    ctx.enter(late.concat(head), { kind: 'fade', delay: 200, duration: 400 });
  }
});
