/* 노드-링크 군집: 두(최대 네) 군집을 좌우에 두고, 군집 사이를 잇는 다리 노드 하나를 가운데 큰 원(강조 면)으로 키워
   그 안에 이름과 연결 수를 넣음. 다리 노드의 연결선만 강조색, 그 상대 노드는 진하게. 배치는 해바라기 배열에서 시작해
   고정 횟수 힘 계산으로 다듬음(난수 없음). 킷 v1.2 */
VIZ.define({
  schema: { rows: { min: 2, max: 150, row: { label: 'text', group: 'text' } } },
  fields: { links: 'list?', focusRole: 'text?' },
  draw(ctx, d) {
    const { W, H } = ctx;
    const fs = ctx.fs(16);
    const n = d.rows.length;
    const nodes = d.rows.map((r) => ({ label: r.label, group: r.group, deg: 0, nb: [] }));

    // 연결: [i, j] 번호 쌍만, 같은 쌍은 한 번
    const seen = new Set(), links = [];
    (Array.isArray(d.links) ? d.links : []).forEach((p) => {
      if (!Array.isArray(p) || p.length < 2) return;
      const a = Number(p[0]), b = Number(p[1]);
      if (!Number.isInteger(a) || !Number.isInteger(b) || a === b || a < 0 || b < 0 || a >= n || b >= n) return;
      const k = a < b ? a + ':' + b : b + ':' + a;
      if (seen.has(k)) return;
      seen.add(k);
      links.push([a, b]);
      nodes[a].deg++; nodes[b].deg++; nodes[a].nb.push(b); nodes[b].nb.push(a);
    });
    if (!links.length) return ctx.empty('연결이 없음');

    // 다리 노드: focus 이름, 없으면 이웃 군집 수 × 연결 수가 가장 큰 사람
    nodes.forEach((v) => { v.score = v.deg * new Set(v.nb.map((j) => nodes[j].group)).size; });
    const fi = ctx.focus(nodes, d.focus, { by: 'score', name: 'label' });
    if (fi < 0 || !nodes[fi].deg) return ctx.empty('연결이 없음');
    const F = nodes[fi];

    // 군집: 다리 노드를 뺀 사람을 group으로 묶음. 큰 순서로 4개까지, 나머지는 넷째에 합침
    const gm = new Map();
    nodes.forEach((v, i) => { if (i === fi) return; if (!gm.has(v.group)) gm.set(v.group, []); gm.get(v.group).push(i); });
    let groups = [...gm.entries()].map(([name, ids]) => ({ name, ids })).sort((a, b) => b.ids.length - a.ids.length);
    if (groups.length > 4) {
      const rest = groups.slice(3);
      groups = groups.slice(0, 3).concat([{ name: `그 밖 ${rest.length}곳`, ids: rest.flatMap((g) => g.ids) }]);
    }
    // 큰 군집이 왼쪽에 오도록 첫 군집 이름 기준 정렬은 하지 않고, 데이터 등장 순서를 따름
    groups.sort((a, b) => a.ids[0] - b.ids[0]);
    const k = groups.length;
    groups.forEach((g, gi) => g.ids.forEach((i) => { nodes[i].gi = gi; }));

    // 판 배치
    const band = fs * 2.2;                       // 군집 이름 줄
    const R = ctx.clamp(Math.min((H - band) * 0.33, W * 0.2), fs * 3, 400);
    const cx = W / 2, cy = band + (H - band) / 2;
    const m = fs * 0.6;
    const regions = [];
    if (k <= 2) {
      const L = { x0: m, x1: cx - R - fs * 1.2 }, Rt = { x0: cx + R + fs * 1.2, x1: W - m };
      (k === 1 ? [L] : [L, Rt]).forEach((q) => regions.push({ x0: q.x0, x1: q.x1, y0: band + m, y1: H - m }));
    } else {
      // 셋 이상: 왼쪽 위·오른쪽 위·오른쪽 아래·왼쪽 아래 사분면
      const xs = [[m, cx - R * 0.55], [cx + R * 0.55, W - m]], ys = [[band + m, cy - fs * 0.6], [cy + fs * 0.6, H - m]];
      [[0, 0], [1, 0], [1, 1], [0, 1]].slice(0, k).forEach(([a, b]) => regions.push({ x0: xs[a][0], x1: xs[a][1], y0: ys[b][0], y1: ys[b][1] }));
    }
    groups.forEach((g, gi) => {
      const q = regions[gi];
      g.q = q;
      g.cx = (q.x0 + q.x1) / 2; g.cy = (q.y0 + q.y1) / 2;
      g.rx = Math.max(fs, (q.x1 - q.x0) / 2 * 0.74); g.ry = Math.max(fs, (q.y1 - q.y0) / 2 * 0.8);
    });

    // 점 크기: 연결 수
    const maxDeg = Math.max(1, ...nodes.map((v, i) => (i === fi ? 0 : v.deg)));
    const sizeK = ctx.clamp(Math.sqrt((W * H) / Math.max(1, n)) / 38, 0.55, 1.15);
    nodes.forEach((v) => { v.r = (3 + 6 * Math.sqrt(v.deg / maxDeg)) * sizeK * (fs / 16) ** 0.4; });

    // 시작 자리: 군집마다 해바라기 배열(번호 순)
    groups.forEach((g) => {
      const c = g.ids.length;
      g.ids.forEach((i, j) => {
        const rr = Math.sqrt((j + 0.5) / c), a = j * 2.399963;
        nodes[i].x = g.cx + rr * g.rx * Math.cos(a);
        nodes[i].y = g.cy + rr * g.ry * Math.sin(a);
      });
    });

    // 고정 횟수 힘 계산: 밀어내기, 연결 끌기, 군집 중심 끌기, 다리 원 피하기, 판 안에 가두기
    const others = nodes.map((_, i) => i).filter((i) => i !== fi);
    const isF = (i) => i === fi;
    const iters = n > 100 ? 160 : 240;
    for (let t = 0; t < iters; t++) {
      const alpha = 1 - t / iters;
      others.forEach((i) => { nodes[i].vx = 0; nodes[i].vy = 0; });
      for (let a = 0; a < others.length; a++) {
        const A = nodes[others[a]];
        const ga = groups[A.gi];
        const sp = Math.sqrt((ga.rx * ga.ry * 3.14) / ga.ids.length);
        for (let b = a + 1; b < others.length; b++) {
          const B = nodes[others[b]];
          let dx = A.x - B.x, dy = A.y - B.y, dd = dx * dx + dy * dy;
          if (dd < 0.01) { dx = 0.1 * ((a + b) % 2 ? 1 : -1); dy = 0.1; dd = 0.02; }
          const lim = sp * 2.2;
          if (dd > lim * lim) continue;
          const f = (sp * sp * 0.09) / dd;
          A.vx += dx * f; A.vy += dy * f; B.vx -= dx * f; B.vy -= dy * f;
        }
      }
      links.forEach(([a, b]) => {
        if (isF(a) || isF(b)) return;
        const A = nodes[a], B = nodes[b];
        if (A.gi !== B.gi) return;   // 군집 사이 직접 연결은 자리를 끌지 않음
        const ga = groups[A.gi], sp = Math.sqrt((ga.rx * ga.ry * 3.14) / ga.ids.length);
        const dx = B.x - A.x, dy = B.y - A.y, dist = Math.sqrt(dx * dx + dy * dy) || 1;
        const f = (dist - sp) / dist * 0.06;
        A.vx += dx * f; A.vy += dy * f; B.vx -= dx * f; B.vy -= dy * f;
      });
      others.forEach((i) => {
        const v = nodes[i], g = groups[v.gi];
        v.vx += (g.cx - v.x) * 0.012; v.vy += (g.cy - v.y) * 0.012;
        if (F.nb.includes(i)) { v.vx += (cx - v.x) * 0.006; v.vy += (cy - v.y) * 0.006; }
        const sx = clampStep(v.vx * alpha, fs), sy = clampStep(v.vy * alpha, fs);
        v.x += sx; v.y += sy;
        // 다리 원 피하기
        const dx = v.x - cx, dy = v.y - cy, dist = Math.sqrt(dx * dx + dy * dy) || 1, need = R + fs * 0.9 + v.r;
        if (dist < need) { v.x = cx + dx / dist * need; v.y = cy + dy / dist * need; }
        v.x = ctx.clamp(v.x, g.q.x0 + v.r, g.q.x1 - v.r);
        v.y = ctx.clamp(v.y, g.q.y0 + v.r, g.q.y1 - v.r);
      });
    }
    function clampStep(s, lim) { return Math.max(-lim, Math.min(lim, s)); }
    F.x = cx; F.y = cy;

    // 선: 일반 연결(옅게) → 다리 연결(강조)
    const thin = Math.max(1, fs / 16);
    const base = [], hot = [];
    links.forEach(([a, b]) => {
      const A = nodes[a], B = nodes[b];
      if (isF(a) || isF(b)) return;
      const cross = A.gi !== B.gi;
      base.push(ctx.el('line', { class: 'viz-line', x1: A.x, y1: A.y, x2: B.x, y2: B.y, 'stroke-width': thin * (cross ? 1.2 : 1), opacity: cross ? 0.55 : 0.32 }));
    });
    F.nb.forEach((j) => {
      const B = nodes[j], dx = B.x - cx, dy = B.y - cy, dist = Math.sqrt(dx * dx + dy * dy) || 1;
      hot.push(ctx.el('line', { class: 'viz-line is-focus', x1: cx + dx / dist * R * 0.9, y1: cy + dy / dist * R * 0.9, x2: B.x, y2: B.y, 'stroke-width': thin * 1.6, opacity: 0.9 }));
    });

    // 점: 다리 상대는 진하게, 나머지는 연결 수 단계
    const dots = [];
    others.forEach((i) => {
      const v = nodes[i], near = F.nb.includes(i);
      const st = near ? 0 : ctx.clamp(3 - Math.round(2.5 * Math.sqrt(v.deg / maxDeg)), 1, 4);
      dots.push(ctx.el('circle', { class: ctx.step(st), cx: v.x, cy: v.y, r: v.r * (near ? 1.12 : 1) }));
    });

    // 군집 이름: 군집 칸 위 끝(위쪽 군집) 또는 아래 끝, 바깥 쪽 가장자리에 맞춤
    const heads = [];
    groups.forEach((g, gi) => {
      const left = g.cx < cx, s = ctx.fs(fs * 1.05);
      const ln = g.ids.filter((i) => F.nb.includes(i)).length;
      const txt = `${g.name} ${g.ids.length}${d.unit || ''}`;
      const yTop = k <= 2 || gi < 2;
      heads.push(ctx.text(ctx.svg, txt, {
        x: left ? g.q.x0 : g.q.x1, y: yTop ? band * 0.42 : H - band * 0.4, size: s,
        cls: ln ? 'viz-label is-focus' : 'viz-label', anchor: left ? 'start' : 'end', maxW: g.q.x1 - g.q.x0
      }));
    });

    // 다리 노드: 큰 원 강조 면 + 이름·연결 수
    const circ = `M${cx - R} ${cy}a${R} ${R} 0 1 0 ${2 * R} 0a${R} ${R} 0 1 0 ${-2 * R} 0Z`;
    const face = ctx.focusFill(ctx.svg, { d: circ }, { dir: 'y' });
    const byG = groups.map((g) => ({ name: g.name, c: g.ids.filter((i) => F.nb.includes(i)).length })).filter((x) => x.c > 0);
    const role = d.focusRole ? ` ${d.focusRole}` : '';
    const box = { x: cx - R * 0.8, y: cy - R * 0.56, w: R * 1.6, h: R * 1.12 };
    const nb = { box, value: F.deg, digits: 0, unit: d.unit || '', on: face, out: 'none', align: 'bl', label: `${F.label}${role}` };
    let res = ctx.numberIn(ctx.svg, { ...nb, sub: byG.map((x) => `${x.name} ${x.c}`).join(' · ') });
    if (!res.g) res = ctx.numberIn(ctx.svg, { ...nb, label: undefined, min: ctx.fs(20) });
    if (!res.g) res = ctx.numberIn(ctx.svg, { ...nb, label: undefined, unit: '', min: ctx.fs(20) });   // 단위가 너무 길면 숫자만

    const t1 = ctx.enter(face, { kind: 'fade', delay: 60, duration: 460 });
    const t2 = ctx.enter(res && res.g, { kind: 'fade', delay: t1 - 120, duration: 420, dy: 8 });
    const t3 = ctx.enter(dots, { kind: 'fade', delay: 160, stagger: Math.min(6, 300 / Math.max(1, dots.length)), duration: 320 });
    ctx.enter(base, { kind: 'fade', delay: 200, duration: 420 });
    ctx.enter(hot, { kind: 'draw', delay: t1 - 200, stagger: Math.min(12, 240 / Math.max(1, hot.length)), duration: 480 });
    ctx.enter(heads, { kind: 'fade', delay: Math.max(t2, t3) - 300, duration: 360 });
  }
});
