/* 체크 표시 구성 목록: 머리말과 한 줄 풀이 아래, 전체를 뜻하는 가는 테 그릇 안에 구성 요소를 단으로 담음.
   비강조 요소는 상자 없이 체크 고리 + 이름 + 정의 글만, 강조 요소 하나만 그림자로 떠오른 흰 상자가 되고
   그 머리에 납작한 강조 판(체크 + 이름). 이름 줄과 정의 줄은 단끼리 같은 높이에 맞춤.
   좁은 판은 단 대신 줄로 쌓음. 긴 글은 말줄임 없이 줄을 접고 글자를 줄임. 자리가 모자라면 강조 요소를 남기고 뒤에서부터 빼 외 n개. 킷 v1.4 */
VIZ.define({
  schema: { items: { min: 1, max: 6, row: { label: 'text' } } },
  fields: { heading: 'text?', desc: 'text?' },
  draw(ctx, d) {
    const { W, H } = ctx;
    const str = (v) => (typeof v === 'string' ? v.trim().replace(/\s+/g, ' ') : typeof v === 'number' && Number.isFinite(v) ? String(v) : '');
    const items = d.items.map((r) => ({ label: str(r.label), desc: str(r.desc) })).filter((r) => r.label);
    if (!items.length) return ctx.empty('구성 요소(items)가 없음');
    let F = d.focus !== undefined ? items.find((r) => r.label === str(d.focus)) : null;
    if (!F) F = items[0];
    const moreIn = (ctx.more && ctx.more.items) || 0;
    const heading = str(d.heading), hdesc = str(d.desc);

    const fit = (s, w, room, max, min, o) => {
      for (let z = Math.floor(max); z >= min; z -= 1) {
        const st = { size: z, cls: o.cls, weight: o.weight };
        if (o.words && s.split(' ').some((x) => ctx.measure(x, st) > w)) continue;
        const ls = ctx.wrap(s, w, st, 99);
        if (ls.length * z * o.lh <= room && (!o.maxLines || ls.length <= o.maxLines)) return { size: z, lines: ls, h: ls.length * z * o.lh };
      }
      return null;
    };
    const squeeze = (s, w, room, z, o) => {
      const n = Math.max(1, Math.min(o.maxLines || 99, Math.floor(room / (z * o.lh))));
      const ls = ctx.wrap(s, w, { size: z, cls: o.cls, weight: o.weight }, n);
      return { size: z, lines: ls, h: ls.length * z * o.lh };
    };
    const drawLines = (g, f, x, top, cls, weight, lh) => f.lines.forEach((s, i) => ctx.text(g, s, { x, y: top + f.size * (0.95 + i * lh), size: f.size, cls, weight, baseline: 'alphabetic', keep: false }));

    // 머리
    const P = ctx.clamp(Math.min(W, H) * 0.04, 8, 28);
    const iw = W - P * 2;
    const hs = ctx.fs(Math.min(26, Math.max(17, H * 0.05)));
    const ds = ctx.fs(Math.min(18, Math.max(14, H * 0.036)));
    const ts = ctx.fs(14);
    const headG = ctx.el('g');
    let y = P * 0.5;
    const hf = heading ? (fit(heading, iw * 0.82, hs * 1.3 * 2, hs, ctx.fs(16), { cls: 'viz-label is-focus', weight: 700, lh: 1.3, maxLines: 2 }) || squeeze(heading, iw * 0.82, hs * 2.6, ctx.fs(16), { cls: 'viz-label is-focus', weight: 700, lh: 1.3, maxLines: 2 })) : null;
    if (hf) { drawLines(headG, hf, P, y, 'viz-label is-focus', 700, 1.3); y += hf.h; }
    const df = hdesc && H > 220 ? (fit(hdesc, iw, ds * 1.4 * 2, ds, ctx.fs(14), { cls: 'viz-label', lh: 1.4, maxLines: 2 }) || squeeze(hdesc, iw, ds * 2.8, ctx.fs(14), { cls: 'viz-label', lh: 1.4, maxLines: 2 })) : null;
    if (df) { y += ds * 0.2; drawLines(headG, df, P, y, 'viz-label', 500, 1.4); y += df.h; }
    const lift = ctx.clamp(H * 0.022, 5, 12);
    const top = y + (hf || df ? ctx.clamp(H * 0.05, 12, 30) : lift);
    const bodyH = H - top - 1;

    // 그릇: 전체를 뜻하는 가는 테 면
    const bowl = ctx.el('rect', { class: 'viz-cap', x: 0.5, y: top, width: W - 1, height: bodyH, rx: ctx.clamp(Math.min(W, bodyH) * 0.05, 10, 22) });

    // 체크 고리: 비강조는 흰 고리 + 남색 체크, 강조는 강조 판 위 흰 원 + 강조색 체크
    const check = (g, cx, cy, r, onFace) => {
      ctx.el('circle', { class: onFace ? 'on-focus' : 'viz-node', cx, cy, r }, g);
      const s = r * 0.46;
      const p = ctx.el('path', { class: onFace ? 'viz-line is-focus' : 'viz-pipe r1', d: `M${cx - s} ${cy + s * 0.05}L${cx - s * 0.25} ${cy + s * 0.72}L${cx + s} ${cy - s * 0.62}` }, g);
      p.style.fill = 'none';
      p.style.strokeWidth = Math.max(1.8, r * 0.17) + 'px';
    };

    const gap = ctx.clamp(W * 0.02, 8, 22);
    const wF = 1.45;
    const maxCols = Math.floor((iw + gap) / (140 + gap));
    const cols = W >= 600 && W / H >= 1.15 && bodyH >= 150 && maxCols >= 2;
    const marks = [], texts = [];
    let face = null, hidden = moreIn, fbox = null;

    if (cols) {
      let shown = items.slice();
      while (shown.length > maxCols) {
        const k = shown.lastIndexOf(shown.filter((r) => r !== F).slice(-1)[0]);
        shown.splice(k, 1);
      }
      hidden += items.length - shown.length;
      const cp = ctx.clamp(iw * 0.018, 10, 20);
      const unit = (iw - gap * (shown.length - 1)) / (shown.length - 1 + wF);
      const innerTop = top + cp * 1.6, innerBot = top + bodyH - cp * 1.6;
      const room = innerBot - innerTop;
      // 이름 크기: 강조는 판 높이 안 숫자처럼 크게, 비강조는 한 단계 작게
      const lF = ctx.clamp(room * 0.13, ctx.fs(20), ctx.num(40));
      const lN = ctx.clamp(lF * 0.66, ctx.fs(17), 28);
      const crN = ctx.clamp(lN * 0.62, 9, 15);
      const faceH = lF * 1.9;
      const dGap = ctx.clamp(room * 0.07, 10, 22);
      const descRoom = room - faceH - dGap;
      // 정의 글을 먼저 맞춰 보고, 이름 줄 + 정의 덩어리를 그릇 높이 가운데에 둠
      const dFit = shown.map((r) => {
        if (!r.desc) return null;
        const isF = r === F, w = isF ? unit * wF + cp * 1.2 - cp * 2.2 : unit;
        const dO = isF ? { cls: 'viz-label is-focus', weight: 550, lh: 1.42 } : { cls: 'viz-label', weight: 500, lh: 1.42 };
        const dMax = isF ? Math.min(28, Math.max(17, room * 0.085)) : Math.min(24, Math.max(15, room * 0.072));
        return fit(r.desc, w, descRoom, ctx.fs(dMax), ctx.fs(15), dO) || squeeze(r.desc, w, descRoom, ctx.fs(15), dO);
      });
      const blockH = faceH + dGap + Math.max(0, ...dFit.map((f) => (f ? f.h : 0)));
      const off = Math.max(0, (room - blockH) / 2) * 0.8;
      const rowY = innerTop + off + faceH / 2;
      const descTop = innerTop + off + faceH + dGap;
      let x = P;
      shown.forEach((r, ri) => {
        const isF = r === F, w = isF ? unit * wF : unit;
        const g = ctx.el('g');
        if (isF) {
          // 그릇 위로 떠오른 흰 상자 + 머리의 강조 판
          const fTop = rowY - faceH / 2 - 7, fBot = descTop + (dFit[ri] ? dFit[ri].h : 0) + cp * 1.2;
          fbox = { x: x - cp * 0.6, y: fTop, w: w + cp * 1.2, h: fBot - fTop };
          ctx.el('rect', { class: 'viz-box is-lift', x: fbox.x, y: fbox.y, width: fbox.w, height: Math.min(fbox.h, H - fbox.y - 1), rx: 14 }, g);
          const fr = { x: fbox.x + 7, y: fTop + 7, w: fbox.w - 14, h: faceH };
          face = ctx.focusFill(g, { ...fr, r: Math.min(12, faceH * 0.24) }, { dir: 'x' });
          const cr = faceH * 0.24;
          check(g, fr.x + cp + cr, fr.y + faceH / 2, cr, true);
          const lx = fr.x + cp + cr * 2 + cp * 0.7;
          const lf = fit(r.label, fr.x + fr.w - cp - lx, faceH * 0.9, lF, ctx.fs(18), { cls: 'viz-in-name', weight: 700, lh: 1.1, maxLines: 1 }) || squeeze(r.label, fr.x + fr.w - cp - lx, faceH, ctx.fs(18), { cls: 'viz-in-name', weight: 700, lh: 1.1, maxLines: 1 });
          ctx.text(g, lf.lines[0], { x: lx, y: fr.y + faceH / 2, size: lf.size, cls: 'viz-in-name ' + ctx.onClass(face, lx + 10, fr.y + faceH / 2), weight: 700, keep: false });
          if (r.desc) {
            const dfit = dFit[ri];
            drawLines(g, dfit, fbox.x + cp * 1.1, descTop, 'viz-label is-focus', 550, 1.42);
          }
          texts.push(g);
        } else {
          check(g, x + crN, rowY, crN, false);
          const lx = x + crN * 2 + crN * 0.8;
          const lf = fit(r.label, x + w - lx, faceH, lN, ctx.fs(16), { cls: 'viz-label is-focus', weight: 700, lh: 1.15, maxLines: 2, words: true }) || squeeze(r.label, x + w - lx, faceH, ctx.fs(16), { cls: 'viz-label is-focus', weight: 700, lh: 1.15, maxLines: 2 });
          lf.lines.forEach((s, i) => ctx.text(g, s, { x: lx, y: rowY + (i - (lf.lines.length - 1) / 2) * lf.size * 1.15, size: lf.size, cls: 'viz-label is-focus', weight: 700, keep: false }));
          if (r.desc) {
            const dfit = dFit[ri];
            drawLines(g, dfit, x, descTop, 'viz-label', 500, 1.42);
          }
          marks.push(g);
        }
        x += w + gap;
      });
    } else {
      // 줄: 강조 줄만 떠오른 흰 상자 + 왼쪽 강조 판(체크 + 이름), 나머지는 고리 + 이름 + 정의 글
      const rp = ctx.clamp(Math.min(W, H) * 0.03, 6, 14);
      const ls = ctx.fs(Math.min(20, Math.max(16, H * 0.045)));
      const dsz = ctx.fs(Math.min(17, Math.max(14, H * 0.034)));
      const cr = ctx.clamp(ls * 0.55, 8, 13);
      const ix = P * 0.6;
      const plan = (r) => {
        const isF = r === F;
        if (isF) {
          const l = ctx.fs(ls * 1.2);
          const faceW = Math.min(iw * 0.42, cr * 2 + rp * 2.6 + ctx.measure(r.label, { size: l, cls: 'viz-in-name', weight: 700 }) + rp);
          const tw = iw - faceW - rp * 3;
          const dl = r.desc ? ctx.wrap(r.desc, tw, { size: dsz, cls: 'viz-label', weight: 550 }, 99) : [];
          return { r, isF, l, faceW, tw, dl, h: Math.max(l * 2, dl.length * dsz * 1.38) + rp * 2 };
        }
        const tx = cr * 2 + rp;
        const tw = iw - tx - ix * 2;
        const dl = r.desc ? ctx.wrap(r.desc, tw, { size: dsz, cls: 'viz-label' }, 99) : [];
        return { r, isF, l: ls, tx, tw, dl, h: ls * 1.3 + (dl.length ? dsz * 0.25 + dl.length * dsz * 1.38 : 0) + rp };
      };
      let shown = items.map(plan);
      const rg = ctx.clamp(H * 0.02, 4, 12);
      const total = () => shown.reduce((t, p) => t + p.h, 0) + rg * (shown.length - 1) + rp * 2;
      while (total() > bodyH && shown.length > 1) {
        const k = shown.map((p) => p.isF).lastIndexOf(false);
        if (k < 0) break;
        shown.splice(k, 1);
      }
      hidden += items.length - shown.length;
      shown.forEach((p) => {
        while (total() > bodyH && p.dl.length > 1) {
          p.dl = ctx.wrap(p.r.desc, p.tw, { size: dsz, cls: 'viz-label' }, p.dl.length - 1);
          p.h = p.isF ? Math.max(p.l * 2, p.dl.length * dsz * 1.38) + rp * 2 : p.l * 1.3 + dsz * 0.25 + p.dl.length * dsz * 1.38 + rp;
        }
      });
      // 남는 높이는 줄 사이에 고루 나눠 그릇 아래가 비지 않게
      const spare = Math.max(0, bodyH - total());
      const gapAdd = shown.length > 1 ? Math.min(spare / (shown.length + 1), rg * 4) : 0;
      let yy = top + rp + gapAdd + Math.max(0, spare - gapAdd * (shown.length + 1)) / 2;
      shown.forEach((p) => {
        const g = ctx.el('g');
        if (p.isF) {
          fbox = { x: P * 0.35, y: yy, w: W - P * 0.7, h: p.h };
          ctx.el('rect', { class: 'viz-box is-lift', x: fbox.x, y: fbox.y, width: fbox.w, height: fbox.h, rx: 12 }, g);
          const fh = Math.min(p.h - rp, p.l * 2);
          const fr = { x: fbox.x + rp * 0.5, y: yy + (p.h - fh) / 2, w: p.faceW, h: fh };
          face = ctx.focusFill(g, { ...fr, r: Math.min(10, fh * 0.24) }, { dir: 'x' });
          const fcr = Math.min(cr * 1.1, fh * 0.28);
          check(g, fr.x + rp + fcr, fr.y + fh / 2, fcr, true);
          const lx = fr.x + rp + fcr * 2 + rp * 0.6;
          ctx.text(g, p.r.label, { x: lx, y: fr.y + fh / 2, size: p.l, cls: 'viz-in-name ' + ctx.onClass(face, lx + 8, fr.y + fh / 2), weight: 700, maxW: fr.x + fr.w - lx - rp * 0.5, keep: false });
          const dx = fr.x + fr.w + rp * 1.2;
          const dTop = yy + (p.h - p.dl.length * dsz * 1.38) / 2;
          p.dl.forEach((s, i) => ctx.text(g, s, { x: dx, y: dTop + dsz * (0.95 + i * 1.38), size: dsz, cls: 'viz-label is-focus', weight: 550, baseline: 'alphabetic', keep: false }));
          texts.push(g);
        } else {
          const x = P + ix;
          check(g, x + cr, yy + p.l * 0.65, cr, false);
          ctx.text(g, p.r.label, { x: x + p.tx, y: yy + p.l * 0.65, size: p.l, cls: 'viz-label is-focus', weight: 700, maxW: p.tw, keep: false });
          const ty = yy + p.l * 1.3 + dsz * 0.25;
          p.dl.forEach((s, i) => ctx.text(g, s, { x: x + p.tx, y: ty + dsz * (0.95 + i * 1.38), size: dsz, cls: 'viz-label', baseline: 'alphabetic', keep: false }));
          marks.push(g);
        }
        yy += p.h + rg + gapAdd;
      });
    }
    if (hidden) headG.appendChild(ctx.text(ctx.svg, `외 ${hidden}개`, { x: W - P, y: P * 0.5 + (hf ? hf.size * 0.62 : ts), size: ts, cls: 'viz-tick', anchor: 'end', keep: false }));

    ctx.enter(bowl, { kind: 'fade', delay: 0, duration: 360 });
    ctx.enter(headG, { kind: 'fade', delay: 60, duration: 380 });
    const t1 = ctx.enter(marks, { kind: 'fade', dy: 10, delay: 180, stagger: 90, duration: 420 });
    ctx.enter(texts, { kind: 'fade', dy: 10, delay: Math.max(300, t1 - 200), duration: 520 });
  }
});
