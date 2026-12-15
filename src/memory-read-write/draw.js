/* 메모리 쓰기·읽기(정밀 표식): 위에 대화 회차, 왼쪽에 기억 이름. 기억마다 한 줄(줄 높이는 판 높이에 맞춤).
   줄 안 가는 선 = 저장소에 남아 있는 회차(쓴 회차부터 끝까지), 그 위 가는 테 캡슐 = 쓴 회차부터 마지막 읽기까지.
   쓴 회차는 빈 고리, 다시 읽은 회차는 찬 고리(남색). 아래 범례가 두 고리와 캡슐·점선 윤곽을 풂. 한 번도 안 읽힌 기억은 점선 윤곽만.
   직전 접근 뒤 가장 오래 묵었다가 다시 읽힌 구간만 강조 캡슐(다른 캡슐의 1.45배 높이까지), 그 안에 묵은 회차 수와 그 뜻(쓰고 다시 읽기까지). 킷 v1.4 */
VIZ.define({
  schema: { rows: { min: 1, max: 6, row: { label: 'text', write: 'num', reads: 'list?' } } },
  fields: { sessions: 'num' },
  draw(ctx, d) {
    const { W, H } = ctx;
    const fs = ctx.fs(16);
    const n = Math.round(ctx.clamp(d.sessions, 0, 12));
    if (n < 2) return ctx.empty('회차가 2개보다 적음');
    const unit = d.unit || '회차';
    const ok = (v) => Number.isInteger(v) && v >= 1 && v <= n;

    // 기억: 쓴 회차가 범위 안인 것만. 읽기는 쓴 뒤 회차만(같은 회차 중복 뺌)
    const mems = d.rows
      .map((r) => {
        const w = Number(r.write);
        const reads = Array.isArray(r.reads) ? [...new Set(r.reads.map(Number).filter((x) => ok(x) && x > w))].sort((a, b) => a - b) : [];
        return { label: r.label, w, reads };
      })
      .filter((m) => ok(m.w));
    if (!mems.length) return ctx.empty('회차 안에 쓴 기억이 없음');
    mems.sort((a, b) => a.w - b.w);

    // 읽기마다 묵은 회차 = 직전 접근(쓰기 또는 앞 읽기)에서 이 읽기까지
    mems.forEach((m) => {
      m.arcs = m.reads.map((r, k) => ({ r, prev: k ? m.reads[k - 1] : m.w, prevIsWrite: k === 0 }));
      m.arcs.forEach((a) => { a.gap = a.r - a.prev; });
      m.maxGap = m.arcs.length ? Math.max(...m.arcs.map((a) => a.gap)) : 0;
    });
    const readable = mems.filter((m) => m.arcs.length);
    if (!readable.length) return ctx.empty('다시 읽힌 기억이 없음');
    const fi = ctx.focus(readable, d.focus, { by: 'maxGap', name: 'label', fallback: 'max' });
    const F = readable[fi >= 0 ? fi : 0];
    const FA = F.arcs.reduce((b, a) => (a.gap > b.gap ? a : b), F.arcs[0]);

    // 판: 왼쪽 기억 이름 칸, 위 회차 이름 줄, 아래 범례 줄, 사이를 기억 줄이 고르게 채움
    const ns = ctx.fs(fs * 0.95);
    const m = mems.length;
    const lfs = ctx.fs(W < 520 ? 14 : 18);
    const labW = ctx.clamp(Math.max(...mems.map((q) => ctx.measure(q.label, { size: lfs, cls: 'viz-label is-focus', weight: 650 }))) + fs * 0.9, fs * 4.5, W * (ctx.narrow ? 0.3 : 0.24));
    const headH = ns * 2.1;
    const legFs = ctx.fs(13);
    const legH = legFs * (H >= 380 ? 2.6 : 1.9);
    const step = (W - labW) / n;
    const sx = (i) => labW + step * (i - 0.5);
    // 강조 줄만 1.6배 높이(숫자 자리), 나머지 줄은 고르게
    const fw = 1.6, pitch = (H - headH - legH) / (m - 1 + fw);
    // 줄 캡슐 높이는 줄 간격에 맞춰 키움. 강조 캡슐은 그 1.45배까지만(세로로 긴 강조 판 금지)
    const capH = Math.min(pitch * 0.72, step * 0.9, fs * 3.6);
    const fH = Math.min(capH * 1.5, pitch * fw * 0.92, H / 6, step * 0.98);
    const nr = ctx.clamp(capH * 0.21, 4, Math.min(11, step * 0.2));
    let yAcc = headH;
    mems.forEach((q) => { const ph = q === F ? pitch * fw : pitch; q.y = yAcc + ph / 2; yAcc += ph; });

    // 0) 회차 이름(강조 구간의 쓴 회차·읽은 회차는 진하게)
    const names = [];
    const shortAxis = ctx.measure(n + unit, { size: ns, cls: 'viz-label is-focus' }) + 6 > step;
    const axisTitle = shortAxis ? '대화 ' + unit : (d.store || '메모리 저장소');
    for (let i = 1; i <= n; i++) {
      const isF = i === FA.r || i === FA.prev;
      names.push(ctx.text(ctx.svg, shortAxis ? String(i) : `${i}${unit}`, { x: sx(i), y: ns * 0.9, size: isF ? ctx.fs(ns * 1.06) : ns, cls: isF ? 'viz-label is-focus' : 'viz-label', anchor: 'middle', weight: isF ? 700 : 500, maxW: step - 4 }));
    }
    const storeLab = ctx.text(ctx.svg, axisTitle, { x: 0, y: ns * 0.9, size: ctx.fs(14), cls: 'viz-tick', maxW: labW - 6, keep: false });

    // 쓴 회차 = 빈 고리, 읽은 회차 = 찬 고리. 강조 면 위는 면 글자색으로
    const writeMark = (x, y, r, on) => {
      const c = ctx.el('circle', { class: on ? 'viz-on-line' : 'viz-node', cx: x, cy: y, r });
      if (on) { c.style.strokeOpacity = '1'; c.style.strokeWidth = '2px'; }
      else { c.style.stroke = 'var(--ink-ramp-1)'; c.style.strokeWidth = '2px'; }
      return c;
    };
    const readMark = (x, y, r, on) => {
      const g = ctx.el('g');
      if (on) ctx.el('circle', { class: 'viz-on-dot', cx: x, cy: y, r }, g);
      else {
        const c = ctx.el('circle', { class: 'viz-node', cx: x, cy: y, r }, g);
        c.style.fill = 'var(--ink-ramp-1)'; c.style.stroke = 'var(--ink-ramp-1)'; c.style.strokeWidth = '2px';
      }
      return g;
    };

    // 1) 기억 줄: 줄 안 가는 선(쓴 뒤 저장소에 남은 회차) + 캡슐(쓴 회차 → 마지막 읽기) + 고리
    const tracks = [], items = [], marks = [], rowNames = [];
    let face = null, fBox = null;
    const xEnd = sx(n) + step * 0.42;
    mems.forEach((q) => {
      const isF = q === F, yy = q.y;
      rowNames.push(ctx.text(ctx.svg, q.label, { x: 0, y: yy, size: isF ? ctx.fs(lfs * 1.04) : lfs, cls: isF ? 'viz-label is-focus' : q.reads.length ? 'viz-label' : 'viz-tick', weight: isF ? 700 : 550, maxW: labW - fs * 0.6, keep: false }));
      const x0 = sx(q.w);
      // 줄 안 선: 쓴 회차부터 판 끝까지(저장소에 남아 있음)
      if (q.reads.length) {
        const ln = ctx.el('line', { class: 'viz-pipe r4', x1: x0, x2: xEnd, y1: yy, y2: yy });
        ln.style.strokeWidth = '1.5px';
        tracks.push(ln);
      }
      const acc = [q.w, ...q.reads];
      if (!isF && q.reads.length) {
        const x1 = sx(q.reads[q.reads.length - 1]);
        items.push(ctx.el('rect', { class: 'viz-cap', x: x0 - capH * 0.5, y: yy - capH / 2, width: x1 - x0 + capH, height: capH, rx: capH / 2 }));
        // 캡슐 안 선: 쓰기 → 읽기 사이를 짙은 선으로(읽기 쪽으로 흐름)
        const ln = ctx.el('line', { class: 'viz-pipe r2', x1: x0, x2: x1, y1: yy, y2: yy });
        ln.style.strokeWidth = '2px';
        tracks.push(ln);
      }
      for (let k = 1; k < acc.length && isF; k++) {
        const a = q.arcs[k - 1];
        const xa = sx(acc[k - 1]), xb = sx(acc[k]);
        if (a === FA) {
          fBox = { x: xa - fH * 0.5, y: yy - fH / 2, w: xb - xa + fH, h: fH, r: fH / 2 };
          face = ctx.focusFill(ctx.svg, fBox, { dir: 'x' });
        } else {
          items.push(ctx.el('rect', { class: 'viz-cap', x: xa - capH * 0.5, y: yy - capH / 2, width: xb - xa + capH, height: capH, rx: capH / 2 }));
          const ln = ctx.el('line', { class: 'viz-pipe r2', x1: xa, x2: xb, y1: yy, y2: yy });
          ln.style.strokeWidth = '2px';
          tracks.push(ln);
        }
      }
      if (!q.reads.length) {
        // 한 번도 안 읽힌 기억: 쓴 뒤 끝까지 점선 윤곽
        if (xEnd - x0 > capH) items.push(ctx.el('rect', { class: 'viz-outline is-plan', x: x0 - capH * 0.5, y: yy - capH / 2, width: xEnd - x0 + capH * 0.5, height: capH, rx: capH / 2 }));
      }
      const onF = (x) => face && isF && x >= fBox.x && x <= fBox.x + fBox.w;
      marks.push(writeMark(x0, yy, nr, onF(x0)));
      q.reads.forEach((r) => { const x = sx(r); marks.push(readMark(x, yy, nr, onF(x))); });
    });

    // 2) 숫자: 강조 캡슐 안(묵은 회차 수)과 그 뜻. 고리 사이 빈 곳에
    const xa = sx(FA.prev), xb = sx(FA.r);
    const nbox = { x: xa + nr + fs * 0.25, y: fBox.y, w: xb - xa - nr * 2 - fs * 0.5, h: fBox.h };
    const gapText = FA.gap + unit + ' 뒤';
    const res = ctx.numberIn(ctx.svg, {
      box: nbox, value: FA.gap, digits: 0, unit: unit + ' 뒤', on: face,
      out: 'none', kind: 'diagram', align: 'center', max: fH * 0.9, min: ctx.fs(16)
    });
    // 낮은 판에서는 킷 숫자 부품의 내부 여백을 덜어 내고 두 고리 사이에 직접 맞춤.
    const center = (xa + xb) / 2;
    const gapClass = ctx.onClass(face, center, F.y) + ' viz-in-value';
    const gapSize = Math.max(1, Math.min(fH * 0.74, nbox.w * 20 / ctx.measure(gapText, { size: 20, cls: gapClass })));
    const valueMark = res && res.inside ? res.g : ctx.text(ctx.svg, gapText, {
      x: center, y: F.y, size: gapSize, anchor: 'middle', cls: gapClass, keep: false
    });

    // 3) 범례: 빈 고리 = 쓴 회차, 찬 고리 = 다시 읽은 회차, 캡슐 = 쓰고 마지막 읽기까지, 점선 윤곽 = 안 읽힘
    const legend = [];
    if (legH) {
      const ly = H - legH * 0.45, lr = ctx.clamp(nr * 0.85, 4, 7);
      let lx = 1;
      const put = (w0, draw, label) => {
        const tw = ctx.measure(label, { size: legFs, cls: 'viz-tick' });
        if (lx + w0 + 6 + tw > W) return;
        draw(lx, ly);
        legend.push(ctx.text(ctx.svg, label, { x: lx + w0 + 6, y: ly, size: legFs, cls: 'viz-tick', keep: false }));
        lx += w0 + 6 + tw + legFs * (W < 520 ? 0.85 : 1.6);
      };
      const tmp = [], ch = lr * 2.4, cw = legFs * (W < 520 ? 1.6 : 2.6);
      put(lr * 2, (x, y) => tmp.push(writeMark(x + lr, y, lr, false)), '쓰기');
      put(lr * 2, (x, y) => tmp.push(readMark(x + lr, y, lr, false)), '읽기');
      put(cw, (x, y) => {
        tmp.push(ctx.el('rect', { class: 'viz-cap', x, y: y - ch / 2, width: cw, height: ch, rx: ch / 2 }));
        const l = ctx.el('line', { class: 'viz-pipe r2', x1: x + ch / 2, x2: x + cw - ch / 2, y1: y, y2: y }); l.style.strokeWidth = '2px'; tmp.push(l);
      }, '마지막 읽기까지');
      if (mems.some((q) => !q.reads.length)) put(cw, (x, y) => tmp.push(ctx.el('rect', { class: 'viz-outline is-plan', x, y: y - ch / 2, width: cw, height: ch, rx: ch / 2 })), '읽기 없음');
      legend.push(...tmp);
    }

    // 등장: 강조 캡슐 → 숫자 → 이름·캡슐 → 마디
    const t1 = ctx.enter(face, { kind: 'grow', axis: 'x', delay: 60, duration: 480 });
    ctx.enter(valueMark, { kind: 'fade', delay: t1 - 160, duration: 340, dy: 6 });
    ctx.enter([storeLab, ...names, ...rowNames, ...tracks, ...items, ...legend], { kind: 'fade', delay: 120, duration: 380 });
    ctx.enter(marks, { kind: 'fade', delay: 260, stagger: 25, duration: 320 });
  }
});
