/* 굽이 단계 길: 단계가 많아 한 줄에 안 들어가는 절차를 판 폭에서 꺾어 다음 줄로 되돌아오는 한 줄기 남색 길로 그림.
   단계마다 길 한 토막이고 토막 굵기가 그 단계의 양(투입 일수·건수). 지난 단계는 짙은 실선, 남은 단계는 같은 굵기의 구슬 점선,
   단계 첫머리에 마디(지난 단계는 심이 찬 고리, 남은 단계는 빈 고리), 줄 끝은 가는 U자로 꺾여 다음 줄과 이어짐.
   지금 단계만 길 위에 얹힌 납작한 강조 판이 되고 그 안에 그 단계 값과 이름·설명. 들어오는 토막만 그라디언트. 킷 v1.4 */
VIZ.define({
  schema: { steps: { min: 1, max: 12, row: { label: 'text', value: 'num?', desc: 'text?' } } },
  fields: { current: 'text|num?', progress: 'num?', nowWord: 'text?' },
  draw(ctx, d) {
    const { W, H } = ctx;
    if (W < 160 || H < 120) return ctx.empty('그릴 자리가 너무 좁음');
    const fs = ctx.fs(16), ts = ctx.fs(14);
    const unit = d.unit === undefined || d.unit === null ? '' : String(d.unit);
    const steps = d.steps.map((r) => ({
      label: String(r.label),
      desc: r.desc ? String(r.desc) : '',
      v: typeof r.value === 'number' && isFinite(r.value) ? r.value : null
    }));
    const n = steps.length;

    // 지금 단계: current(0부터 번호 | 단계 이름), 없으면 첫 단계
    let ci = -1;
    const cur = d.current;
    if (typeof cur === 'number' && Number.isInteger(cur) && cur >= 0 && cur < n) ci = cur;
    else if (cur !== undefined && cur !== null) ci = steps.findIndex((s) => s.label === String(cur));
    if (ci < 0) ci = 0;

    // 줄 나누기: 넓은 판은 두 줄, 좁은 판은 줄당 4단계까지. 4단계 이하는 한 줄
    const cols = n <= 4 ? n : W >= 900 ? Math.ceil(n / 2) : n <= 8 ? Math.ceil(n / 2) : 4;
    const L = Math.ceil(n / cols);
    const fl = Math.floor(ci / cols);

    // 길 굵기 = 양. 지금 단계는 판 안 숫자로 읽으므로 기준에서 뺌
    const tMax = ctx.clamp(Math.min(W, H) * 0.028, 6, 14);
    const tMin = Math.max(1.5, tMax * 0.2);
    const vals = steps.map((s) => (s.v !== null && s.v > 0 ? s.v : 0));
    const vmax = Math.max(0, ...vals.filter((v, i) => i !== ci));
    const anyV = vmax > 0;
    const thick = (i) => (!anyV ? tMax * 0.55 : Math.max(tMin, tMax * ctx.div(vals[i], vmax)));

    // 세로: 지금 줄은 다른 줄의 약 1.5배. 줄이 판 높이를 다 나눠 가져 아래가 비지 않게
    const vg = L > 1 ? ctx.clamp(H * 0.03, 6, 16) : 0;
    const LA1 = fs * 1.25 + 4, DA = ts * 1.3 + 4;
    const minLane = LA1 + tMax + 6 + DA;
    const wF = 1.5;
    let fh = L === 1 ? H : (H - vg * (L - 1)) * wF / (L - 1 + wF);
    let oh = L > 1 ? (H - fh - vg * (L - 1)) / (L - 1) : 0;
    if (L > 1 && oh < minLane) { oh = Math.min(minLane, (H - vg * (L - 1)) / L); fh = H - (L - 1) * (oh + vg); }
    const laneH = (j) => (j === fl ? fh : oh);

    // 가로: U자 굽이 자리를 양옆에 두고 남은 폭을 단계 칸으로. 지금 단계 칸은 2칸 폭
    const r = ctx.clamp(Math.min(oh || fh, fh) * 0.2, 8, 20);
    const um = L > 1 ? r + tMax / 2 + 4 : 2;
    const span = W - um * 2;
    const lanes = [];
    let y = 0;
    for (let j = 0; j < L; j += 1) {
      const idx = [];
      for (let i = j * cols; i < Math.min(n, (j + 1) * cols); i += 1) idx.push(i);
      const units = cols + (j === fl ? 1 : 0);
      const u = span / units;
      const ltr = j % 2 === 0;
      const cells = [];
      let x = ltr ? um : W - um;
      idx.forEach((i) => {
        const w = u * (i === ci ? 2 : 1);
        const x0 = ltr ? x : x - w;
        cells.push({ i, x0, x1: x0 + w, w });
        x = ltr ? x + w : x - w;
      });
      lanes.push({ j, y, h: laneH(j), ltr, cells });
      y += laneH(j) + vg;
    }

    // 줄마다 이름 줄 수와 설명 여부, 길 중심선 높이
    const lst = { size: fs, cls: 'viz-label', weight: 650 };
    lanes.forEach((ln) => {
      const others = ln.cells.filter((c) => c.i !== ci);
      const needTwo = others.some((c) => ctx.measure(steps[c.i].label, lst) > c.w - 16);
      ln.lines = needTwo && ln.h >= LA1 + fs * 1.25 + tMax + 6 + DA ? 2 : 1;
      ln.LA = fs * 1.25 * ln.lines + 4;
      ln.desc = others.some((c) => steps[c.i].desc) && ln.h >= ln.LA + tMax + DA + 8;
      const above = ln.LA + 6 + tMax / 2, below = tMax / 2 + (ln.desc ? 6 + DA : 0);
      // 지금 줄은 판 가운데를 길이 지나감. 다른 줄은 글·길 덩어리를 줄 가운데에
      ln.cy = ln.j === fl ? ln.y + ln.h / 2 + (above - below) / 4 : ln.y + Math.max(0, (ln.h - above - below) / 2) + above;
    });

    const roads = [], bends = [], nodes = [], texts = [];
    const sg = ctx.el('g');
    const ng = ctx.el('g');
    const bead = (p, t) => { p.style.strokeDasharray = `${Math.max(0.1, t * 0.05)} ${Math.max(3, t * 1.7)}`; };

    // U자 굽이: 줄 끝 토막의 굵기·상태를 이어받는 가는 굽이
    for (let j = 0; j < L - 1; j += 1) {
      const a = lanes[j], b = lanes[j + 1];
      const s = a.ltr ? 1 : -1;
      const lastA = a.cells[a.cells.length - 1].i;
      const t = lastA === ci ? tMax * 0.5 : thick(lastA);
      const X = a.ltr ? W - 2 - t / 2 : 2 + t / 2;
      const xa = a.ltr ? W - um : um;
      const yA = a.cy, yB = b.cy;
      const rr = Math.max(2, Math.min(r, (yB - yA) / 2, Math.abs(X - xa)));
      const sw = s > 0 ? 1 : 0;
      const dd = `M${xa} ${yA}H${X - s * rr}A${rr} ${rr} 0 0 ${sw} ${X} ${yA + rr}V${yB - rr}A${rr} ${rr} 0 0 ${sw} ${X - s * rr} ${yB}H${xa}`;
      const past = lastA < ci;
      const p = ctx.el('path', { class: 'viz-pipe ' + (past ? 'r1' : 'r4'), d: dd }, sg);
      p.style.strokeWidth = t + 'px';
      if (!past) bead(p, t);
      bends.push(p);
    }

    // 단계 토막
    let face = null, res = null;
    const nr = ctx.clamp(tMax * 0.75 + 2, 5, 9);
    lanes.forEach((ln) => {
      ln.cells.forEach((c, k) => {
        const s = steps[c.i];
        const inX = ln.ltr ? c.x0 : c.x1, outX = ln.ltr ? c.x1 : c.x0, dir = ln.ltr ? 1 : -1;
        if (c.i === ci) {
          // 지금 단계: 길 위에 얹힌 납작한 판. 높이는 숫자 글자의 2배 안팎
          const pad = Math.min(8, c.w * 0.04);
          const chMax = Math.min(ln.h - 4, ctx.clamp(ln.h * 0.56, 56, 136));
          const box = { x: c.x0 + pad, y: ln.cy - chMax / 2, w: c.w - pad * 2, h: chMax };
          // 판 양옆으로 길이 이어짐
          const tin = ctx.el('path', { class: 'viz-pipe r1', d: `M${inX} ${ln.cy}H${ln.ltr ? box.x + 2 : box.x + box.w - 2}` }, sg);
          tin.style.strokeWidth = tMax * 0.5 + 'px';
          tin.style.stroke = ctx.focusStroke({ x1: inX, y1: 0, x2: ln.ltr ? box.x : box.x + box.w, y2: 0 });
          roads.push(tin);
          const tout = ctx.el('path', { class: 'viz-pipe r4', d: `M${ln.ltr ? box.x + box.w - 2 : box.x + 2} ${ln.cy}H${outX}` }, sg);
          tout.style.strokeWidth = tMax * 0.5 + 'px';
          bead(tout, tMax * 0.5);
          roads.push(tout);
          face = ctx.focusFill(ctx.svg, { x: box.x, y: box.y, w: box.w, h: box.h, r: Math.min(14, box.h * 0.2) }, { dir: 'x' });
          const hasP = Number.isFinite(d.progress);
          let value, u = '';
          if (hasP) { value = ctx.clamp(Math.round(d.progress), 0, 100); u = '%'; }
          else if (s.v !== null && d.nowWord === undefined) { value = s.v; u = unit; }
          else value = d.nowWord ? String(d.nowWord) : '지금';
          const digits = typeof value === 'number' && !Number.isInteger(value) ? 1 : 0;
          const base = { box, value, digits, unit: u, on: face, out: 'none', kind: 'diagram', labelLines: 2, labelMaxW: box.w * 0.56 };
          const side = box.w > box.h * 2.2 ? 'side' : 'bl';
          res = ctx.numberIn(ctx.svg, { ...base, align: side, label: s.label, min: ctx.fs(24), shrink: false });
          if (!res.g) res = ctx.numberIn(ctx.svg, { ...base, align: side, label: s.label, min: ctx.fs(18), shrink: false });
          if (!res.g) res = ctx.numberIn(ctx.svg, { ...base, align: 'bl', min: ctx.fs(18) });
          // 설명은 다른 단계처럼 판 아래 글줄로
          const dy = box.y + box.h + 6 + ts * 0.65;
          if (s.desc && dy + ts * 0.65 <= ln.y + ln.h + vg) texts.push(ctx.text(ctx.svg, s.desc, { x: ln.ltr ? box.x : box.x + box.w, y: dy, size: ts, cls: 'viz-tick', anchor: ln.ltr ? 'start' : 'end', maxW: box.w, keep: false }));
          return;
        }
        const past = c.i < ci;
        const t = thick(c.i);
        const g = ctx.el('g', null, sg);
        const p = ctx.el('path', { class: 'viz-pipe ' + (past ? 'r1' : 'r4'), d: `M${inX} ${ln.cy}H${outX}` }, g);
        p.style.strokeWidth = t + 'px';
        p.style.strokeLinecap = past ? 'butt' : 'round';
        if (!past) bead(p, t);
        roads.push(g);

        // 마디: 단계 첫머리
        const nx = inX + dir * (nr + 2);
        const ngp = ctx.el('g', null, ng);
        ctx.el('circle', { class: 'viz-node', cx: nx, cy: ln.cy, r: nr }, ngp);
        if (past) ctx.el('circle', { class: 'viz-core', cx: nx, cy: ln.cy, r: nr * 0.42 }, ngp);
        nodes.push(ngp);

        // 이름(+ 값)은 길 위, 설명은 길 아래. 마디 쪽 끝에 맞춤
        const anchor = ln.ltr ? 'start' : 'end';
        const tx = ln.ltr ? c.x0 + 2 : c.x1 - 2, tw = c.w - 12;
        const ly = ln.cy - tMax / 2 - 6 - fs * 0.62;
        const vt = s.v !== null ? ctx.fmt(s.v, { unit: false, digits: Number.isInteger(s.v) ? 0 : 1 }) + unit : '';
        const vw = vt ? ctx.measure(vt, { size: ts, cls: 'viz-tick' }) : 0;
        const lw0 = ctx.measure(s.label, { size: fs, cls: 'viz-label', weight: past ? 650 : 500 });
        const oneFit = vt && ln.lines === 1 && lw0 + ts * 0.5 + vw <= tw;
        if (oneFit && !ln.ltr) {
          texts.push(ctx.text(ctx.svg, vt, { x: tx, y: ly + 1, size: ts, cls: 'viz-tick', anchor: 'end', keep: false }));
          texts.push(ctx.text(ctx.svg, s.label, { x: tx - vw - ts * 0.5, y: ly, size: fs, cls: 'viz-label', weight: past ? 650 : 500, anchor: 'end', maxW: tw - vw - ts * 0.5, keep: false }));
        } else {
          const two = ln.lines === 2 && lw0 > tw;
          const lab = ctx.text(ctx.svg, s.label, { x: tx, y: two ? ly - fs * 0.62 : ly, size: fs, cls: 'viz-label', weight: past ? 650 : 500, anchor, maxW: tw, lines: two ? 2 : 1, keep: false });
          texts.push(lab);
          if (vt && lab.vizLines === 1 && lab.vizW + ts * 0.5 + vw <= tw) texts.push(ctx.text(ctx.svg, vt, { x: ln.ltr ? tx + lab.vizW + ts * 0.5 : tx - lab.vizW - ts * 0.5, y: ly + 1, size: ts, cls: 'viz-tick', anchor, keep: false }));
        }
        if (ln.desc && s.desc) texts.push(ctx.text(ctx.svg, s.desc, { x: tx, y: ln.cy + tMax / 2 + 6 + ts * 0.65, size: ts, cls: 'viz-tick', anchor, maxW: tw, keep: false }));
      });
    });

    // 끝: 마지막 토막 끝에 촉
    const lastLn = lanes[L - 1], lastC = lastLn.cells[lastLn.cells.length - 1];
    if (lastC.i !== ci) {
      const ex = lastLn.ltr ? lastC.x1 : lastC.x0;
      ctx.arrowHead(ng, { x: ex, y: lastLn.cy, dir: lastLn.ltr ? 'right' : 'left', size: Math.max(8, thick(lastC.i) * 1.6), cls: 'viz-arrow' });
    }

    const more = ctx.moreText('steps');
    if (more) texts.push(ctx.text(ctx.svg, more, { x: W, y: H - ts * 0.6, size: ts, cls: 'viz-tick', anchor: 'end', keep: false }));

    const t1 = ctx.enter(roads, { kind: 'grow', axis: 'x', delay: 60, stagger: 60, duration: 360 });
    ctx.enter(bends, { kind: 'fade', delay: 200, duration: 400 });
    ctx.enter(nodes, { kind: 'fade', delay: 160, stagger: 40, duration: 300 });
    const t2 = ctx.enter(face, { kind: 'grow', axis: 'x', delay: Math.max(150, t1 - 300), duration: 600 });
    ctx.enter(res && res.g, { kind: 'fade', dy: 8, delay: t2 - 150, duration: 420 });
    ctx.enter(texts, { kind: 'fade', delay: 200, duration: 420 });
  }
});
