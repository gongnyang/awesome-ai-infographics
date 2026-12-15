/* 담당 배정표(RACI): 업무 줄 × 역할 열. 칸마다 A(채운 네모) · R(채운 원) · C(빈 원) · I(점선 원) 표식에 글자를 함께 넣어
   글자와 모양 둘 다로 구별함. 오른쪽 끝 열은 업무마다 최종 책임(A) 수(숫자 열, 오른쪽 정렬).
   강조는 한 곳: 최종 책임이 1명이 아닌 업무 줄(그 줄의 A 수를 면 안 숫자로) 또는 일이 한 사람에 몰린 역할 열(그 열의 R·A 수를 면 안 숫자로). 킷 v1.4
   칠한 띠 없이 가는 줄(viz-hair)과 여백, 숫자 오른쪽 정렬, 글자 굵기로 위계. 강조 줄(열)은 흰 면 상자(viz-box is-lift)로 띄우고
   강조색은 그 수 칸 하나(강조 면)에만. 긴 업무 이름은 2줄로 접고, 안 되면 글자를 줄임(말줄임 없음).
   좁은 칸: 줄을 빼지 않고 글자·줄 높이·머리 높이부터 줄이고, 화면 11.5px 하한에서도 안 들어갈 때만 뒤쪽 업무를 빼고 「업무 외 n개」 */
VIZ.define({
  schema: { tasks: { min: 1, max: 16, row: { name: 'text', cells: 'list' } } },
  fields: { roles: 'list', focusTask: 'text|num?', focusRole: 'text|num?', headers: 'any?', legend: 'any?' },
  draw(ctx, d) {
    const { W, H } = ctx;
    const ok = (v) => typeof v === 'number' && isFinite(v);
    const txt = (v) => (typeof v === 'string' ? v.trim() : ok(v) ? String(v) : '');

    // 역할 열: 글 또는 {name, sub}. 7열 넘는 몫은 「역할 외 n개」
    const MAXR = 7;
    let roles = d.roles.map((r) => {
      if (typeof r === 'string' || ok(r)) return { name: txt(r), sub: '' };
      if (r && typeof r === 'object') return { name: txt(r.name), sub: txt(r.sub) };
      return null;
    }).filter((r) => r && r.name);
    if (!roles.length) return ctx.empty('roles가 비어 있음');
    const moreR = Math.max(0, roles.length - MAXR);
    roles = roles.slice(0, MAXR);
    const nR = roles.length;

    // 칸 값: 'A' 'R' 'C' 'I' 또는 'A/R' 같은 겹침(2개까지). 빈 칸은 '', null, '-'
    const ORDER = ['A', 'R', 'C', 'I'];
    const parse = (v) => {
      const s = (typeof v === 'string' ? v : '').toUpperCase();
      return ORDER.filter((c) => s.indexOf(c) >= 0).slice(0, 2);
    };
    const tasksAll = d.tasks.map((t) => ({ name: txt(t.name), cells: roles.map((_, j) => parse(t.cells[j])) })).filter((t) => t.name);
    if (!tasksAll.length) return ctx.empty('업무가 없음');
    const aOf = (t) => t.cells.filter((c) => c.indexOf('A') >= 0).length;
    const loads = roles.map((_, j) => tasksAll.filter((t) => t.cells[j].some((c) => c === 'A' || c === 'R')).length);

    // 강조 한 곳: focusTask(줄) > focusRole(열) > 자동(최종 책임이 1명이 아닌 첫 업무, 없으면 R·A가 가장 많은 역할). focusTask 'none'이면 강조 없음
    const idx = (spec, names) => {
      if (ok(spec)) return Number.isInteger(spec) && spec >= 0 && spec < names.length ? spec : -1;
      return typeof spec === 'string' ? names.indexOf(spec.trim()) : -1;
    };
    let fr = -1, fc = -1;
    const none = d.focusTask === 'none' || d.focusRole === 'none' || d.focus === 'none';
    if (!none) {
      if (d.focusTask !== undefined) fr = idx(d.focusTask, tasksAll.map((t) => t.name));
      else if (d.focusRole !== undefined) fc = idx(d.focusRole, roles.map((r) => r.name));
      if (fr < 0 && fc < 0) {
        fr = tasksAll.findIndex((t) => aOf(t) !== 1);
        if (fr < 0) loads.forEach((v, j) => { if (fc < 0 || v > loads[fc]) fc = j; });
      }
    }

    // 머리 글·범례 글(data로 바꿈)
    const hd = d.headers && typeof d.headers === 'object' && !Array.isArray(d.headers) ? d.headers : {};
    const head = (k, def) => (hd[k] === '' ? '' : txt(hd[k]) || def);
    const HT = head('task', '업무'), HA = head('check', '최종 책임'), HL = head('load', '맡은 일(R·A)');
    const lg = d.legend && typeof d.legend === 'object' && !Array.isArray(d.legend) ? d.legend : {};
    const LG = { A: txt(lg.A) || '최종 책임', R: txt(lg.R) || '실행', C: txt(lg.C) || '협의', I: txt(lg.I) || '공유' };

    const sc = ctx.scale || 1;
    const lo = Math.max(ctx.embed ? 12 : 14, Math.ceil(11.5 / sc));  // 1280 판은 14px, 끼워 쓰기 칸은 화면 11.5px 하한
    const fs0 = ctx.fs(18);
    const sizes = [];
    for (let s = fs0; s >= lo; s -= 1) sizes.push(s);
    const sz = (f, k) => Math.max(lo, Math.round(f * k));
    const M = (s, size, cls, weight) => ctx.measure(s, { size, cls, weight });
    // 줄바꿈(말줄임 없음): 줄 수를 그대로 돌려 2줄 넘는지 판단
    const wrapAll = (s, w, st) => ctx.wrap(s, w, st, 40);

    // 배치 한 벌. tight면 줄 여백을 좁힘
    const plan = (f, tight, tasks) => {
      const pad = Math.max(5, f * 0.55), hf = sz(f, 0.86), nameS = Math.max(lo, Math.round(f * 1.0));
      const ls = sz(f, 0.8), mr = Math.max(ls * 0.82, f * 0.5);
      const stN = { size: f, cls: 'viz-label' };
      const checkW = Math.max(M(HA, hf, 'viz-tick'), M('9명', f, 'viz-value'), f * 4.2) + pad * 2;
      const minCol = Math.max(f * 3.0, mr * 2.8 + pad, fc >= 0 ? M('99건', sz(f, 1.1), 'rc-count') + pad * 2 : 0);
      const nat = Math.max(M(HT, hf, 'viz-tick'), ...tasks.map((t) => M(t.name, f, 'viz-label'))) + pad * 2;
      let nameW = Math.min(nat, W * 0.42);
      if (nameW + nR * minCol + checkW > W) { nameW = W - nR * minCol - checkW; if (nameW < f * 5) return null; }
      const colW = Math.min((W - nameW - checkW) / nR, f * 8.5);  // 역할 열 폭에 상한, 남는 폭은 업무 이름 열
      nameW = W - checkW - colW * nR;
      const lines = tasks.map((t) => wrapAll(t.name, nameW - pad * 2 + 1, stN));  // +1: 폭 나누기 반올림으로 한 줄 이름이 접히지 않게
      if (lines.some((l) => l.length > (f <= lo ? 3 : 2))) return null;  // 하한 글자에서만 3줄까지
      const stR = { size: nameS, cls: 'rc-role' };
      const rl = Math.max(1, ...roles.map((r) => wrapAll(r.name, colW - pad, stR).length));
      if (rl > (f <= lo ? 3 : 2)) return null;  // 하한 글자에서만 역할 이름 3줄까지
      const hasSub = roles.some((r) => r.sub);
      const nameH = nameS * 1.25 * rl, subH = hasSub ? hf * 1.45 : 0;
      const countH = fc >= 0 ? f * (tight ? 2.1 : 3.2) : 0;
      const headH = f * 0.4 + nameH + subH + countH + f * 0.45;
      const footH = f * 2.0;
      const base = lines.map((l) => Math.max(mr * 2 + f * (tight ? 0.35 : 0.55), l.length * f * 1.22 + f * (tight ? 0.3 : 0.6)));
      const tall = Math.max(f * (tight ? 2.3 : 2.7), mr * 2 + f);  // 강조 줄: 수 칸 안 숫자 자리(보통 줄의 1.5배 안팎)
      const rows = base.map((h, i) => (i === fr ? Math.max(h, tall) : h));
      const used = headH + footH + rows.reduce((a, b) => a + b, 0);
      if (used > H) return null;
      return { f, pad, hf, nameS, ls, mr, checkW, colW, nameW, lines, rl, hasSub, nameH, subH, countH, headH, footH, rows, used };
    };

    let L = null, tasks = tasksAll.slice(), dropped = 0;
    search:
    for (const tight of [false, true]) {
      for (const f of sizes) { L = plan(f, tight, tasks); if (L) break search; }
    }
    // 마지막 수단: 가장 작은 글자에서 뒤쪽 업무부터 빼고 「업무 외 n개」(강조 줄은 남김)
    if (!L) {
      while (!L && tasks.length > 1) {
        let k = tasks.length - 1;
        if (k === fr) k -= 1;
        if (k < 0) break;
        tasks.splice(k, 1); dropped += 1;
        if (k < fr) fr -= 1;
        L = plan(lo, true, tasks);
      }
      if (!L) return ctx.empty('칸이 너무 작음');
    }

    // 남는 높이: 줄마다 f*0.9까지(강조 줄은 f*1.4까지) 늘리고, 나머지는 위아래로
    const { f, pad, hf, nameS, checkW, colW, nameW, lines, rl, hasSub, nameH, subH, countH, headH, footH } = L;
    const rows = L.rows.slice();
    let slack = Math.max(0, H - L.used);
    const n = rows.length;
    const grow = Math.min(f * 0.9, slack / (n + (fr >= 0 ? 0.6 : 0)));
    rows.forEach((h, i) => { rows[i] = h + (i === fr ? Math.min(f * 1.2, grow * 1.4) : grow); });
    // 표식 크기: 줄이 넉넉하면 줄 높이의 3분의 1까지 키움(글자는 표식에 맞춰)
    const rMin = Math.min(...rows.filter((_, i) => i !== fr).concat(rows[fr] || Infinity));
    const mr = ctx.clamp(Math.min(rMin * 0.33, (colW - pad) * 0.2), L.mr, f * 0.95);
    const ls = Math.max(L.ls, Math.round(mr * 1.08));
    slack = Math.max(0, H - headH - footH - rows.reduce((a, b) => a + b, 0));
    const yTop = slack * 0.45;
    const rad = parseFloat(ctx.css('--mark-radius')) || 0;
    const X0 = nameW, XC = nameW + colW * nR;
    const cxOf = (j) => X0 + colW * j + colW / 2;
    const tableBot = yTop + headH + rows.reduce((a, b) => a + b, 0);
    const bands = [], marks = [], late = [], heads = [];

    // 강조: 줄이면 그 줄을 흰 면 상자로 띄우고 오른쪽 끝 수 칸만 강조 면,
    // 열이면 그 열을 흰 면 상자로 띄우고 머리의 맡은 일 수 칸만 강조 면(세로 기둥 칠 없음)
    const rowY = [];
    let yy = yTop + headH;
    rows.forEach((h) => { rowY.push(yy); yy += h; });
    let face = null, lift = null, faceBox = null;
    const hb = yTop + headH;
    if (fr >= 0) {
      const y = rowY[fr], h = rows[fr];
      lift = ctx.el('rect', { class: 'viz-box is-lift', x: 0.5, y: y + 0.5, width: W - 1, height: h - 1, rx: Math.min(rad * 2 + 2, h / 4) });
      const ins = Math.max(3, Math.min(6, h * 0.08));
      faceBox = { x: XC + ins, y: y + ins, w: W - XC - ins * 2, h: h - ins * 2 };
      face = ctx.focusFill(ctx.svg, { ...faceBox, r: Math.min(rad * 2, faceBox.h / 4) }, { dir: 'x' });
    } else if (fc >= 0) {
      const inset = Math.min(4, colW * 0.04);
      lift = ctx.el('rect', { class: 'viz-box is-lift', x: X0 + colW * fc + inset, y: yTop, width: colW - inset * 2, height: tableBot - yTop + f * 0.2, rx: Math.min(rad * 2 + 2, colW / 8) });
      faceBox = { x: X0 + colW * fc + inset * 2.5, y: yTop + f * 0.4 + nameH + subH + f * 0.08, w: colW - inset * 5, h: countH - f * 0.16 };
      face = ctx.focusFill(ctx.svg, { ...faceBox, r: Math.min(rad * 2, faceBox.h / 4) }, { dir: 'x' });
    }
    // 가는 줄: 머리 아래, 줄 사이, 표 아래(띄운 상자에 닿는 줄은 뺌)
    const hairAt = (y) => bands.push(ctx.el('line', { class: 'viz-hair', x1: 0, x2: W, y1: Math.round(y) + 0.5, y2: Math.round(y) + 0.5 }));
    hairAt(hb);
    for (let i = 1; i < rows.length; i += 1) if (!(fr >= 0 && (i === fr || i - 1 === fr))) hairAt(rowY[i]);
    if (fr !== rows.length - 1) hairAt(tableBot);

    // 머리: 업무 열 머리 · 역할 이름(2줄까지) · 딸린 글 · (열 강조면) 맡은 일 수 · 최종 책임 열 머리
    const nameY = yTop + f * 0.4, subY = nameY + nameH, countY = subY + subH;
    const headMid = nameY + nameH / 2;
    if (HT) heads.push(ctx.text(ctx.svg, HT, { x: pad, y: headMid + (rl - 1) * nameS * 0.62, size: hf, cls: 'viz-tick', maxW: nameW - pad * 2 }));
    if (HA) heads.push(ctx.text(ctx.svg, HA, { x: W - pad, y: headMid + (rl - 1) * nameS * 0.62, size: hf, cls: 'viz-tick', anchor: 'end', maxW: checkW - pad }));
    if (fc >= 0 && HL) heads.push(ctx.text(ctx.svg, HL, { x: pad, y: countY + countH / 2, size: hf, cls: 'viz-tick', maxW: nameW - pad * 2 }));
    let num = null;
    roles.forEach((r, j) => {
      const cx = cxOf(j), on = j === fc && face;
      heads.push(ctx.text(ctx.svg, r.name, { x: cx, y: headMid, size: nameS, cls: 'rc-role', weight: on ? 800 : 650, anchor: 'middle', maxW: colW - pad, lines: rl }));
      if (hasSub && r.sub) {
        const sy = subY + subH / 2;
        heads.push(ctx.text(ctx.svg, r.sub, { x: cx, y: sy, size: hf, cls: 'rc-sub', anchor: 'middle', maxW: colW - pad }));
      }
      if (fc < 0) return;
      const cy = countY + countH / 2;
      if (on) {
        // 면 안 숫자: 들어가는 가장 큰 크기로 한 번 재고, 숫자가 열 가운데 오게 상자를 옮겨 다시 넣음
        num = ctx.numberIn(ctx.svg, { box: faceBox, value: String(loads[j]), unit: '건', on: face, out: 'none', align: 'center', min: sz(f, 1.15), max: Math.max(f * 1.6, countH * 0.9) });
        if (!num.g) num = { g: ctx.text(ctx.svg, loads[j] + '건', { x: cx, y: cy, size: sz(f, 1.2), cls: 'rc-on', weight: 700, anchor: 'middle', maxW: colW - pad }) };
      } else heads.push(ctx.text(ctx.svg, loads[j] + '건', { x: cx, y: cy, size: sz(f, 1.1), cls: 'rc-count', anchor: 'middle', maxW: colW - pad }));
    });

    // 표식 하나: A 채운 네모, R 채운 원, C 빈 원, I 점선 원. 글자는 표식 안 가운데
    const drawOne = (host, k, x, y, r) => {
      if (k === 'A') ctx.el('rect', { class: 'rc-a', x: x - r, y: y - r, width: r * 2, height: r * 2, rx: r * 0.28 }, host);
      else if (k === 'R') ctx.el('circle', { class: 'rc-r', cx: x, cy: y, r }, host);
      else if (k === 'C') ctx.el('circle', { class: 'rc-c', cx: x, cy: y, r: r - 0.75 }, host);
      else ctx.el('circle', { class: 'rc-i', cx: x, cy: y, r: r - 0.75 }, host);
      ctx.text(host, k, { x, y: y + r * 0.03, size: ls, cls: 'rc-t rc-t-' + k.toLowerCase(), weight: 750, anchor: 'middle', keep: false });
    };
    const drawCell = (ks, j, cy, onRow) => {
      if (!ks.length) return;
      const cx = cxOf(j);
      const g = ctx.el('g', { class: 'rc-m' + (onRow ? ' is-row' : '') });
      const gap = Math.max(mr * 0.62, Math.min(mr * 1.12, (colW - pad * 0.6) / 2 - mr));  // 좁은 열은 두 표식을 조금 겹침
      ks.forEach((k, q) => drawOne(g, k, ks.length > 1 ? cx + (q ? gap : -gap) : cx, cy, mr));
      marks.push(g);
    };

    // 몸통
    tasks.forEach((t, i) => {
      const y = rowY[i], h = rows[i], cy = y + h / 2, isF = i === fr;
      // 업무 이름: 잰 줄 그대로 씀(말줄임 없음). 강조 줄은 굵은 글자로 다시 잼
      const st = isF ? { size: f, cls: 'viz-label rc-strong', weight: 750 } : { size: f, cls: 'viz-label' };
      const nl = isF ? wrapAll(t.name, nameW - pad * 1.5 + 1, st) : lines[i];
      const g = ctx.el('g');
      nl.forEach((s, k) => ctx.text(g, s, { ...st, x: pad, y: cy + (k - (nl.length - 1) / 2) * f * 1.22, keep: false }));
      late.push(g);
      t.cells.forEach((ks, j) => drawCell(ks, j, cy, isF));
      // 최종 책임 수: 숫자 열(오른쪽 정렬). 강조 줄이면 면 안 숫자
      const a = aOf(t), xr = W - pad;
      if (isF) {
        const wrapG = ctx.el('g');
        const ib = Math.max(6, faceBox.h * 0.1);
        num = ctx.numberIn(wrapG, { box: { x: faceBox.x + ib, y: faceBox.y, w: faceBox.w - ib * 2, h: faceBox.h }, value: String(a), unit: '명', digits: 0,
          on: face, out: 'none', align: 'br', max: Math.min(faceBox.h * 0.78, ctx.num(64)), min: sz(f, 1.25) });
        if (num.g && num.box) {
          const dy = Math.min(0, cy - (num.box.y + num.box.h / 2));
          if (dy < -0.5) wrapG.setAttribute('transform', `translate(0 ${dy.toFixed(1)})`);
        } else wrapG.remove();
        if (!num.g) num = { g: ctx.text(ctx.svg, a + '명', { x: xr, y: cy, size: sz(f, 1.25), cls: 'viz-in-value ' + ctx.onClass(face, xr, cy), anchor: 'end', keep: false }) };
      } else {
        late.push(ctx.text(ctx.svg, a + '명', { x: xr, y: cy, size: f, cls: 'viz-value', weight: a === 1 ? 500 : 700, anchor: 'end', keep: false }));
      }
    });
    const under = lift || face;
    if (under) bands.forEach((b) => ctx.svg.insertBefore(b, under));

    // 범례(쓴 표식만) + 「외 n개」
    const fy = tableBot + footH * 0.58, lt = sz(f, 0.86), lm = mr * 0.9;
    let lx = pad;
    const leg = ctx.el('g', { class: 'rc-m' });
    const used = {};
    tasks.forEach((t) => t.cells.forEach((ks) => ks.forEach((k) => { used[k] = true; })));
    ORDER.forEach((k) => {
      if (!used[k]) return;
      drawOne(leg, k, lx + lm, fy, lm);
      const tt = ctx.text(leg, LG[k], { x: lx + lm * 2 + lt * 0.4, y: fy, size: lt, cls: 'rc-legend', keep: false });
      lx += lm * 2 + lt * 0.4 + tt.vizW + lt * 1.2;
    });
    late.push(leg);
    const moreN = dropped + ((ctx.more && ctx.more.tasks) || 0);
    const moreT = [moreN > 0 ? '업무 외 ' + moreN + '개' : '', moreR > 0 ? '역할 외 ' + moreR + '개' : ''].filter(Boolean).join(' · ');
    if (moreT) late.push(ctx.text(ctx.svg, moreT, { x: W - pad, y: fy, size: lt, cls: 'rc-legend', anchor: 'end', weight: 650, maxW: Math.max(lt * 4, W - lx - pad) }));

    if (lift) ctx.enter(lift, { kind: 'fade', delay: 60, duration: 400 });
    const t0 = face ? ctx.enter(face, { kind: 'fade', delay: 100, duration: 500 }) : 0;
    ctx.enter(num && num.g, { kind: 'fade', delay: t0, duration: 450 });
    ctx.enter(bands, { kind: 'fade', delay: 0, stagger: 20, duration: 400 });
    ctx.enter(marks, { kind: 'fade', delay: 250, stagger: 10, duration: 300 });
    ctx.enter(late.concat(heads), { kind: 'fade', delay: 200, duration: 400 });
  }
});
