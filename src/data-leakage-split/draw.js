/* 데이터 누수: 같은 표 2판. 행은 흰 상자 한 줄(이름·값), 시험 행은 점선 상자. 표 오른쪽 괄호 선이 fit에 들어간 행을 묶음(행마다 가는 남색 잇는 선).
   왼쪽 판은 괄호가 시험 행까지 묶고, 시험 행에서 들어오는 선만 그라디언트. 괄호 가운데서 뻗은 가는 강조 줄기 끝 받침 안에 섞인 평균.
   오른쪽 판은 괄호가 학습 행만 묶어 같은 크기 흰 상자에 학습 평균, 그 값이 점선 화살표로 시험 행에 transform만 줌. 판 머리에 시험 점수. 킷 v1.4 */
VIZ.define({
  schema: { rows: { min: 1, max: 10, row: { label: 'text', value: 'num', split: 'text?' } } },
  fields: { keyName: 'text?', valueName: 'text?', stat: 'text?', statTag: 'text?', metric: 'text?', before: 'any?', after: 'any?' },
  draw(ctx, d) {
    const { W, H } = ctx;
    const isObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
    const str = (v, dflt) => (typeof v === 'string' && v.trim() ? v.trim() : dflt);
    const fs = ctx.fs(16), ts = ctx.fs(14), hs = ctx.fs(18);
    const rad = parseFloat(ctx.css('--mark-radius')) || 0;
    const rows = d.rows.map((r) => ({ label: String(r.label), value: r.value, test: String(r.split).toLowerCase() === 'test' }));
    // 학습 행 → 시험 행 순(시험 행이 아래 한 묶음)
    const train = rows.filter((r) => !r.test), test = rows.filter((r) => r.test);
    const ordered = train.concat(test), n = ordered.length;
    const nTr = train.length, nTe = test.length;
    const mean = (a) => (a.length ? a.reduce((s, r) => s + r.value, 0) / a.length : NaN);
    const mAll = mean(ordered), mTr = mean(train);
    const big = (v) => Math.abs(v) >= 1e6;
    const vf = (v) => (Number.isFinite(v) ? ctx.fmt(v, { unit: false, digits: 1, format: big(v) ? 'compact' : 'number' }) : '–');
    const sf = (v) => ctx.fmt(v, { unit: false, digits: 2, format: big(v) ? 'compact' : 'number' });

    const keyName = str(d.keyName, '키'), valName = str(d.valueName, '값');
    const stat = str(d.stat, '평균'), statTag = str(d.statTag, '');
    const metric = str(d.metric, '시험 점수');
    const P = [
      { o: isObj(d.before) ? d.before : {}, dn: '나누기 전에 처리', dt: 'fit → split', leak: true },
      { o: isObj(d.after) ? d.after : {}, dn: '나눈 뒤 처리', dt: 'split → fit', leak: false }
    ].map((p) => ({ ...p, name: str(p.o.name, p.dn), tag: str(p.o.tag, p.dt), score: typeof p.o.score === 'number' && Number.isFinite(p.o.score) ? p.o.score : null }));

    // 판 나누기: 두 판 나란히
    const gapP = ctx.clamp(W * 0.05, 22, 64);
    const pw = (W - gapP) / 2;
    if (pw < 150 || H < 120) return ctx.empty('판이 너무 작음');
    const mw = (s, z, c, w) => ctx.measure(s, { size: z, cls: c, weight: w });
    const vS = ctx.fs(fs * 1.25);
    const headH = hs * 1.45 + vS * 1.35;
    // 낮은 판(대시보드 칸)은 열 이름 줄을 뺌. 평균 칸 이름은 칸 안에 있음
    const colH = H < 340 ? 0 : ts * 1.6;
    const y0 = headH + colH;
    const gapR = ctx.clamp(H * 0.008, 2, 5);
    const hasSplit = nTr > 0 && nTe > 0;
    const gapS = hasSplit ? ctx.clamp(H * 0.05, gapR * 3, ts * 1.7) : 0;
    const ng = Math.max(0, n - 1 - (hasSplit ? 1 : 0));
    const rh = Math.min((H - y0 - gapS - gapR * ng) / n, fs * 3.2);
    const rTop = y0;
    const ry = (i) => rTop + i * rh + Math.max(0, i - (i >= nTr && hasSplit ? 1 : 0)) * gapR + (i >= nTr && hasSplit ? gapS : 0);
    const showCell = rh >= fs * 1.04;
    const cs = ctx.fs(ctx.clamp(rh * 0.42, 14, 18));

    // 표 폭: 행 상자 하나(이름 + 값), 오른쪽에 괄호 자리, 나머지가 평균 상자
    const pad = ctx.clamp(pw * 0.03, 6, 14);
    const kw = ctx.clamp(Math.max(...ordered.map((r) => mw(r.label, cs, 'viz-label')), mw(keyName, ts, 'viz-tick')) + pad * 1.6, cs * 2.4, pw * 0.24);
    const vw = ctx.clamp(Math.max(...ordered.map((r) => mw(vf(r.value), cs, 'viz-value', 700)), mw('00', cs, 'viz-value', 700), mw(valName, ts, 'viz-tick') * 0.6) + pad * 1.6, cs * 2.2, pw * 0.24);
    const tw = kw + vw;
    const brG = ctx.clamp(pw * 0.04, 8, 16), stemL = ctx.clamp(pw * 0.06, 12, 26);
    const trTop = ry(0), trBot = nTr ? ry(nTr - 1) + rh : rTop;
    const teTop = nTe ? ry(nTr) : trBot, teBot = nTe ? ry(n - 1) + rh : trBot;
    const bwBox = pw - tw - brG - stemL;
    if (bwBox < 60) return ctx.empty('판이 너무 작음');
    // 평균 상자: 두 판 같은 크기. 높이는 행 2.6줄까지(강조 면이 판을 덮지 않게)
    const ph = Math.min(ctx.clamp(rh * 2.6, fs * 3, 130), Math.max(teBot - trTop, Math.min(fs * 3.4, H - trTop)));
    const sw = ctx.clamp(rh * 0.2, 5, 9);

    const marks = [], texts = [], heads = [], pipes = [];
    let face = null, res = null, plain = null;

    P.forEach((p, k) => {
      const x0 = k * (pw + gapP), rowsR = x0 + tw, brX = rowsR + brG, bx = brX + stemL;
      // 머리: 판 이름 + 꼬리표, 둘째 줄 시험 점수
      const hg = ctx.el('g');
      const nt = ctx.text(hg, p.name, { x: x0, y: hs * 0.72, size: hs, cls: 'viz-label' + (p.leak ? ' is-focus' : ''), weight: 700, maxW: pw, keep: false });
      if (pw - nt.vizW - ts >= mw(p.tag, ts, 'viz-tick')) ctx.text(hg, p.tag, { x: x0 + nt.vizW + ts * 0.6, y: hs * 0.72, size: ts, cls: 'viz-tick viz-mono', keep: false });
      if (p.score !== null) {
        const sy = hs * 1.45 + vS * 0.62;
        const mt = ctx.text(hg, metric, { x: x0, y: sy, size: ts, cls: 'viz-tick', maxW: pw * 0.6, keep: false });
        ctx.text(hg, sf(p.score), { x: x0 + mt.vizW + ts * 0.5, y: sy, size: vS, cls: 'viz-value', weight: 700, maxW: Math.max(10, pw - mt.vizW - ts * 0.5), keep: false });
      }
      heads.push(hg);
      if (colH) {
        const cy = headH + colH * 0.5, cgH = ctx.el('g');
        // 열 이름 둘이 한 줄에 안 들어가면 값 이름만
        const both = mw(keyName, ts, 'viz-tick') + mw(valName, ts, 'viz-tick') + ts * 1.2 <= tw - pad * 1.6;
        if (both) ctx.text(cgH, keyName, { x: x0 + pad * 0.8, y: cy, size: ts, cls: 'viz-tick', maxW: kw, keep: false });
        ctx.text(cgH, valName, { x: rowsR - pad * 0.8, y: cy, size: ts, cls: 'viz-tick', anchor: 'end', maxW: tw - pad * 1.6, keep: false });
        const st = ctx.text(cgH, `fit이 구한 ${stat}`, { x: bx, y: cy, size: ts, cls: 'viz-tick', maxW: bwBox, keep: false });
        if (statTag && bwBox - st.vizW - ts >= mw(statTag, ts, 'viz-tick')) ctx.text(cgH, statTag, { x: bx + st.vizW + ts * 0.45, y: cy, size: ts, cls: 'viz-tick viz-mono', keep: false });
        heads.push(cgH);
      }
      if (hasSplit && gapS >= ts * 1.25) heads.push(ctx.text(ctx.svg, `시험 ${nTe}행`, { x: x0, y: teTop - gapS / 2 - gapR / 2, size: ts, cls: 'viz-tick', maxW: tw, keep: false }));

      // 행 상자: 학습 행은 흰 면, 시험 행은 점선 윤곽
      ordered.forEach((r, i) => {
        const y = ry(i), g = ctx.el('g');
        if (r.test) ctx.el('rect', { class: 'viz-outline is-plan', x: x0 + 0.75, y: y + 0.75, width: tw - 1.5, height: rh - 1.5, rx: Math.min(8, rh / 3) }, g);
        else ctx.el('rect', { class: 'viz-box', x: x0, y, width: tw, height: rh, rx: Math.min(8, rh / 3) }, g);
        if (showCell) {
          ctx.text(g, r.label, { x: x0 + pad * 0.8, y: y + rh / 2, size: cs, cls: r.test ? 'viz-tick' : 'viz-label', maxW: kw - pad, keep: false });
          ctx.text(g, vf(r.value), { x: rowsR - pad * 0.8, y: y + rh / 2, size: cs, cls: r.test ? 'viz-tick' : 'viz-value', weight: 700, anchor: 'end', maxW: vw - pad, keep: false });
        }
        marks.push(g);
      });

      // 괄호: fit에 들어간 행을 묶는 선. 행마다 잇는 선
      const used = p.leak ? ordered.map((r, i) => i) : ordered.map((r, i) => i).filter((i) => !ordered[i].test);
      if (!used.length) return;
      const cyOf = (i) => ry(i) + rh / 2;
      const yA = cyOf(used[0]), yB = cyOf(used[used.length - 1]), mid = (yA + yB) / 2;
      used.forEach((i) => {
        const ln = ctx.el('line', { class: 'viz-pipe r3', x1: rowsR + 1, y1: cyOf(i), x2: brX, y2: cyOf(i) });
        ln.style.strokeWidth = '1.25px';
        if (p.leak && ordered[i].test) { ln.style.stroke = ctx.focusStroke({ x1: rowsR, y1: 0, x2: brX, y2: 0 }); ln.style.strokeWidth = '2.5px'; }
        pipes.push(ln);
      });
      pipes.push(ctx.el('line', { class: 'viz-pipe r2', x1: brX, y1: yA, x2: brX, y2: yB }));
      if (p.leak && nTe && nTr) {
        // 새어 드는 길: 시험 행 괄호 구간을 강조 선으로(시험 행 → 줄기 쪽)
        const lk = ctx.el('line', { class: 'viz-pipe', x1: brX, y1: yB, x2: brX, y2: Math.max(mid, cyOf(nTr) - rh) });
        lk.style.stroke = ctx.focusStroke({ x1: 0, y1: yB, x2: 0, y2: mid }); lk.style.strokeWidth = '2.5px';
        pipes.push(lk);
      }
      const by = ctx.clamp(mid - ph / 2, trTop, Math.max(trTop, Math.max(teBot, trTop + ph) - ph));
      if (p.leak) {
        // 괄호 가운데서 받침까지 가는 줄기 + 받침(평균 상자)
        face = ctx.focusFill(ctx.svg, { stem: { x: brX - sw / 2, y: mid - sw / 2, w: bx - brX + sw / 2, h: sw }, plinth: { x: bx, y: by, w: bwBox, h: ph }, side: 'right', r: 14, fillet: 8 }, { dir: 'x' });
        const base = { box: face.vizPlinth, value: vf(mAll), on: face, out: 'none', min: ctx.fs(20), max: 92 };
        const sub = nTr && nTe ? `학습 ${nTr}행 + 시험 ${nTe}행으로 냄` : `${n}행 전부로 냄`;
        const lab = nTe ? `시험 행까지 섞인 ${stat}` : `${n}행 ${stat}`;
        // 숫자가 받침 높이의 35% 아래로 작아지면 다음 꼴(숫자가 가장 큰 글이어야 함)
        const short = nTe ? `섞인 ${stat}` : lab;
        // 받침이 낮으면(행 1-2개) 딸린 글 없이 이름만
        const tries = ph >= fs * 4.2 ? [{ label: lab, sub }, { label: lab }, { label: short, sub: nTe ? `시험 ${nTe}행 포함` : undefined }, { label: short }, {}] : [{ label: lab }, { label: short }, {}];
        for (let ti = 0; ti < tries.length; ti += 1) {
          res = ctx.numberIn(ctx.svg, { ...base, ...tries[ti], shrink: false });
          if (res.g && (ti === tries.length - 1 || res.size >= ph * 0.35)) break;
          if (res.g) { res.g.remove(); res = null; }
        }
      } else {
        const g = ctx.el('g');
        ctx.el('line', { class: 'viz-pipe r2', x1: brX, y1: mid, x2: bx, y2: mid }, g);
        ctx.el('rect', { class: 'viz-box', x: bx, y: by, width: bwBox, height: ph, rx: 14 }, g);
        const ip = ctx.clamp(Math.min(bwBox, ph) * 0.1, 8, 18);
        const lab = [`학습 행만 쓴 ${stat}`, `학습 행 ${stat}`].find((t) => mw(t, ts, 'viz-label') <= bwBox - ip * 2) || `학습 행 ${stat}`;
        const vz = ctx.fs(Math.min(ctx.clamp(Math.min(ph * 0.42, bwBox * 0.3), 18, 64), res && res.size ? res.size * 0.72 : 64));  // 강조 숫자보다 작게
        const showLab = ph >= vz * 1.05 + ip * 2 + ts * 1.4;
        ctx.text(g, vf(mTr), { x: bx + ip, y: by + ph - ip, size: vz, cls: 'viz-value', weight: 650, baseline: 'alphabetic', maxW: bwBox - ip * 2, keep: false });
        if (showLab) ctx.text(g, lab, { x: bx + ip, y: by + ip + ts * 0.7, size: ts, cls: 'viz-label is-focus', maxW: bwBox - ip * 2, keep: false });
        plain = g;
        // 시험 행: 학습 평균이 점선 화살표로 들어감(transform만)
        if (nTe) {
          const teMid = (teTop + teBot) / 2, vx = bx + ctx.clamp(bwBox * 0.12, 10, 22);
          if (teMid > by + ph + 6) {
            const dl = ctx.el('path', { class: 'viz-pipe r3 is-dash', d: `M${vx},${by + ph} L${vx},${teMid} L${rowsR + 9},${teMid}` });
            pipes.push(dl);
            pipes.push(ctx.arrowHead(ctx.svg, { x: rowsR + 3, y: teMid, dir: 'left', size: 7 }));
            if (teBot - teTop >= ts * 1.2) {
              const lines = teBot - teTop >= ts * 2.7 ? 2 : 1;
              const why = lines === 2 || mw('fit에 안 들어가고 transform만 받음', ts, 'viz-tick') <= bwBox - (vx - bx) - ts ? 'fit에 안 들어가고 transform만 받음' : 'transform만 받음';
              texts.push(ctx.text(ctx.svg, why, { x: vx + ts * 0.7, y: teMid, size: ts, cls: 'viz-tick', maxW: bx + bwBox - vx - ts * 0.7, lines, keep: false }));
            }
          }
        }
      }
    });

    // 둥근 꼭짓점 다각형(오목한 꼭짓점도 같은 반지름으로 둥글게)
    function roundPath(pts, r) {
      const m = pts.length;
      let s = '';
      for (let i = 0; i < m; i++) {
        const a = pts[(i - 1 + m) % m], b = pts[i], c = pts[(i + 1) % m];
        const l1 = Math.hypot(b[0] - a[0], b[1] - a[1]), l2 = Math.hypot(c[0] - b[0], c[1] - b[1]);
        const k1 = Math.min(r, l1 / 2) / (l1 || 1), k2 = Math.min(r, l2 / 2) / (l2 || 1);
        const p1 = [b[0] + (a[0] - b[0]) * k1, b[1] + (a[1] - b[1]) * k1];
        const p2 = [b[0] + (c[0] - b[0]) * k2, b[1] + (c[1] - b[1]) * k2];
        s += (i ? 'L' : 'M') + p1[0].toFixed(1) + ' ' + p1[1].toFixed(1) + 'Q' + b[0].toFixed(1) + ' ' + b[1].toFixed(1) + ' ' + p2[0].toFixed(1) + ' ' + p2[1].toFixed(1);
      }
      return s + 'Z';
    }

    const e1 = ctx.enter(marks, { kind: 'fade', stagger: 18, duration: 320 });
    ctx.enter(pipes, { kind: 'fade', delay: e1 * 0.5, duration: 360 });
    ctx.enter([...heads, ...texts], { kind: 'fade', delay: 100, duration: 380 });
    ctx.enter(plain, { kind: 'fade', delay: e1 * 0.6, duration: 420 });
    const e2 = ctx.enter(face, { kind: 'fade', dx: -10, delay: e1 * 0.8, duration: 560 });
    ctx.enter(res && res.g, { kind: 'fade', dy: 8, delay: e2 - 200, duration: 420 });
  }
});
