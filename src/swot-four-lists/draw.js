/* SWOT 네 칸 목록: 강점·약점(위), 기회·위협(아래) 자리는 지키되 칸 넓이를 항목 무게(득표·점수) 합에 비례하게 나눈 모자이크.
   칸 안 항목은 무게만큼의 높이로 쌓은 띠(흰 면·옅은 톤 + 가는 테, 칸에서 가장 무거운 띠만 한 단 짙게).
   결론 칸은 띠 옆(좁으면 아래)에 붙은 강조 받침 면 하나에 전체 중 몫(%). 강조 면은 판 넓이의 4분의 1 이하.
   무게가 없으면 항목 1개 = 1. 킷 v1.4 */
VIZ.define({
  fields: { S: 'list?', W: 'list?', O: 'list?', T: 'list?', names: 'any?', focusSub: 'text?' },
  draw(ctx, d) {
    const { W, H } = ctx;
    if (W < 160 || H < 120) return ctx.empty('그릴 자리가 너무 좁음');
    const fs = ctx.fs(16), ts = ctx.fs(14), hs = ctx.fs(20), vs = ctx.fs(15);
    const rad = parseFloat(ctx.css('--mark-radius')) || 0;
    const unit = d.unit === undefined ? '' : String(d.unit);
    const KEYS = ['S', 'W', 'O', 'T'];
    const NAMES = { S: '강점', W: '약점', O: '기회', T: '위협' };
    const nm = d.names && typeof d.names === 'object' ? d.names : {};
    const cells = {};
    let all = [];
    KEYS.forEach((k) => {
      const list = Array.isArray(d[k]) ? d[k] : [];
      const items = list.map((it) => {
        if (typeof it === 'string' || typeof it === 'number') return { label: String(it), v: NaN };
        if (it && typeof it === 'object' && it.label !== undefined && it.label !== null) {
          const v = typeof it.value === 'number' ? it.value : NaN;
          return { label: String(it.label), v };
        }
        return null;
      }).filter((o) => o && o.label.trim());
      cells[k] = { key: k, name: typeof nm[k] === 'string' && nm[k] ? nm[k] : NAMES[k], items };
      all = all.concat(items);
    });
    if (!all.length) return ctx.empty('네 칸에 넣을 항목이 없음');
    // 무게: 모든 항목에 0보다 큰 값이 있을 때만 값, 아니면 항목 수
    const useV = all.every((o) => Number.isFinite(o.v) && o.v > 0);
    all.forEach((o) => { o.w = useV ? o.v : 1; });
    KEYS.forEach((k) => { const c = cells[k]; c.items.sort((a, b) => b.w - a.w); c.sum = c.items.reduce((a, o) => a + o.w, 0); });
    const total = KEYS.reduce((a, k) => a + cells[k].sum, 0);
    const vText = (v) => (useV ? ctx.fmt(v, { unit: false, digits: v % 1 ? 1 : 0 }) + unit : '');

    // 결론 칸: focus(S|W|O|T 또는 칸 이름), 없으면 무게 합이 가장 큰 칸
    let F = null;
    if (d.focus !== undefined && d.focus !== null) {
      const f = String(d.focus).trim();
      F = KEYS.find((k) => k === f.toUpperCase() || cells[k].name === f || NAMES[k] === f) || null;
      if (F && !cells[F].items.length) F = null;
    }
    if (!F) F = KEYS.reduce((a, k) => (cells[k].sum > cells[a].sum ? k : a), 'S');

    // 모자이크: 왼쪽 열 = 강점·기회, 오른쪽 열 = 약점·위협. 열 폭과 열 안 칸 높이를 무게 합에 비례(최소 몫 있음)
    const gap = ctx.clamp(Math.min(W, H) * 0.022, 6, 14);
    const share = (a, b, lo) => ctx.clamp(ctx.div(a, a + b, 0.5), lo, 1 - lo);
    const lw = share(cells.S.sum + cells.O.sum, cells.W.sum + cells.T.sum, ctx.narrow ? 0.4 : 0.34) * (W - gap);
    const colX = { L: 0, R: lw + gap }, colW = { L: lw, R: W - gap - lw };
    const place = (k, col, first, other) => {
      const h1 = share(cells[first].sum, cells[other].sum, 0.3) * (H - gap);
      const c = cells[k];
      c.x = colX[col]; c.w = colW[col];
      if (k === first) { c.y = 0; c.h = h1; } else { c.y = h1 + gap; c.h = H - gap - h1; }
    };
    place('S', 'L', 'S', 'O'); place('O', 'L', 'S', 'O');
    place('W', 'R', 'W', 'T'); place('T', 'R', 'W', 'T');

    const pad = ctx.clamp(Math.min(W, H) * 0.022, 8, 16);
    const heads = [], strips = [];
    let face = null, res = null;

    // 칸 머리: 칸 이름 + 합(결론 칸은 이름만 강조 글자로, 합은 받침 면 안)
    const headH = hs * 1.7;
    const header = (c, isF, hiddenN) => {
      const hg = ctx.el('g');
      ctx.text(hg, c.name, { x: c.x, y: c.y + headH * 0.42, size: hs, cls: isF ? 'viz-label is-focus' : 'viz-label', weight: 700, maxW: c.w * 0.6, keep: false });
      const sumT = !isF && useV && c.items.length ? vText(c.sum) : '';
      const headR = [hiddenN ? `외 ${hiddenN}개` : '', sumT].filter(Boolean).join(' · ');
      if (headR) ctx.text(hg, headR, { x: c.x + c.w, y: c.y + headH * 0.42, size: vs, cls: 'viz-value', anchor: 'end', maxW: c.w * 0.4, keep: false });
      heads.push(hg);
    };
    // 항목 띠: 흰 면 + 가는 테, 높이 = 무게. 칸에서 가장 무거운 띠만 남색 잉크로 한 단 짙게
    const stack = (c, box) => {
      const vg = ctx.clamp(box.h * 0.025, 3, 6), hmin = fs * 1.9;
      const capN = Math.max(1, Math.floor((box.h + vg) / (hmin + vg)));
      const list = c.items.slice(0, capN);
      const free = Math.max(0, box.h - list.length * hmin - (list.length - 1) * vg);
      const sum = list.reduce((a, o) => a + o.w, 0);
      let y = box.y;
      list.forEach((o, i) => {
        const h = hmin + free * ctx.div(o.w, sum, 1 / list.length);
        const g = ctx.el('g');
        const r = ctx.el('rect', { class: i === 0 ? 'viz-box' : 'viz-cap', x: box.x + 0.5, y: y + 0.5, width: box.w - 1, height: h - 1, rx: rad * 1.5 }, g);
        if (i === 0) { r.style.fill = 'var(--ink-ramp-5)'; r.style.stroke = 'var(--ink-ramp-3)'; }
        const val0 = vText(o.w), vw0 = val0 ? ctx.measure(val0, { size: vs, cls: 'viz-value' }) : 0;
        const val = vw0 <= box.w * 0.35 ? val0 : '', vw = val ? vw0 : 0;
        const ty = y + Math.min(h / 2, pad * 0.7 + fs * 0.75);
        const mw = Math.max(8, box.w - pad * 3 - vw);
        const nl = h >= fs * 2.9 + pad && ctx.measure(o.label, { size: fs, cls: 'viz-label' }) > mw ? 2 : 1;
        ctx.text(g, o.label, { x: box.x + pad, y: nl > 1 ? y + pad * 0.7 + fs * 0.9 : ty, size: fs, cls: i === 0 ? 'viz-label is-focus' : 'viz-label', weight: i === 0 ? 650 : 500, maxW: mw, lines: nl, lineHeight: 1.25, baseline: nl > 1 ? 'alphabetic' : 'central', keep: false });
        if (val) ctx.text(g, val, { x: box.x + box.w - pad, y: nl > 1 ? y + pad * 0.7 + fs * 0.9 : ty, size: vs, cls: i === 0 ? 'viz-value' : 'viz-tick', weight: 650, anchor: 'end', baseline: nl > 1 ? 'alphabetic' : 'central', keep: false });
        strips.push(g);
        y += h + vg;
      });
      return c.items.length - list.length;
    };

    const plain = (c) => {
      const box = { x: c.x, y: c.y + headH, w: c.w, h: c.h - headH };
      if (!c.items.length) {
        header(c, false, 0);
        const g = ctx.el('g');
        ctx.el('rect', { class: 'viz-outline is-plan', x: box.x + 0.75, y: box.y + 0.75, width: Math.max(0, box.w - 1.5), height: Math.max(0, box.h - 1.5), rx: rad * 1.5 }, g);
        ctx.text(g, '항목 없음', { x: box.x + pad, y: box.y + Math.min(box.h / 2, fs * 1.4), size: ts, cls: 'viz-tick', keep: false });
        strips.push(g);
        return;
      }
      header(c, false, stack(c, box));
    };

    // 결론 칸: 항목 띠 옆(좁으면 아래)에 강조 받침 면 하나, 그 안에 전체 중 몫
    const focusCell = (c) => {
      const pct = ctx.div(c.sum, total, 0) * 100;
      const sub = d.focusSub ? String(d.focusSub) : (useV ? `전체 ${vText(total)} 중 ${vText(c.sum)}` : `전체 ${all.length}개 항목 중 ${c.items.length}개`);
      const inner = { x: c.x, y: c.y + headH, w: c.w, h: c.h - headH };
      const side = inner.w >= fs * 19;
      const fg = ctx.clamp(inner.w * 0.025, 6, 12);
      let pb, lb;
      if (side) {
        const pw = Math.min(inner.w * 0.44, (W * H * 0.22) / Math.max(1, inner.h));
        pb = { x: inner.x + inner.w - pw, y: inner.y, w: pw, h: inner.h };
        lb = { x: inner.x, y: inner.y, w: inner.w - pw - fg, h: inner.h };
      } else {
        const ph = Math.min(inner.h * 0.5, (W * H * 0.22) / Math.max(1, inner.w));
        pb = { x: inner.x, y: inner.y + inner.h - ph, w: inner.w, h: ph };
        lb = { x: inner.x, y: inner.y, w: inner.w, h: inner.h - ph - fg };
      }
      header(c, true, stack(c, lb));
      face = ctx.focusFill(ctx.svg, { ...pb, r: rad * 2 }, { dir: 'y' });
      const base = { box: pb, value: Math.round(pct), digits: 0, unit: '%', on: face, out: 'none', align: 'bl', kind: 'diagram' };
      res = ctx.numberIn(ctx.svg, { ...base, label: sub, labelLines: 2, min: ctx.fs(30), shrink: false });
      if (!res.g) res = ctx.numberIn(ctx.svg, { ...base, label: sub, labelLines: 2, min: ctx.fs(22) });
      if (!res.g) res = ctx.numberIn(ctx.svg, { ...base, min: ctx.fs(18) });
    };

    KEYS.forEach((k) => (k === F ? focusCell(cells[k]) : plain(cells[k])));

    const t1 = ctx.enter(face, { kind: 'fade', delay: 100, duration: 560 });
    ctx.enter(res && res.g, { kind: 'fade', dy: 8, delay: t1 - 150, duration: 420 });
    ctx.enter(heads, { kind: 'fade', delay: 0, duration: 380 });
    ctx.enter(strips, { kind: 'grow', axis: 'x', delay: 200, stagger: Math.min(50, 700 / Math.max(1, strips.length)), duration: 460 });
  }
});
