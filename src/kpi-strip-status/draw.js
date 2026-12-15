/* 지표 띠: 지표 3-6칸을 가로(또는 세로)로 늘어놓고 칸마다 이름, 큰 값+단위, 증감 칩과 비교 기준 1줄, 작은 추이(마지막 점 진하게),
   목표 미달 표시. 지정한 1칸만 강조 면. 칸 모양에 따라 두 꼴: 낮은 칸은 글 왼쪽 + 추이 오른쪽, 높은 칸은 글 위 + 추이 아래.
   글자 크기는 화면 px 기준으로 잡아 1240x110 띠와 200x560 세로 띠에서 같은 크기로 읽힘. 킷 v1.2 */
VIZ.define({
  schema: { items: { min: 1, max: 6, row: { label: 'text', value: 'num', unit: 'text?', delta: 'num?', deltaDir: 'text?', deltaUnit: 'text?', better: 'text?', compare: 'text?', series: 'list?', spark: 'text?', status: 'text?', statusText: 'text?' } } },
  fields: { direction: 'text?' },
  draw(ctx, d) {
    const { W, H } = ctx;
    const items = d.items, n = items.length;
    const col = d.direction === 'column';
    const fi = ctx.focus(items, d.focus, { fallback: 'none' });
    const rad = parseFloat(ctx.css('--mark-radius')) || 0;
    const sc = ctx.scale > 0 ? ctx.scale : 1;
    const S = (px) => Math.max(ctx.fs(px), px / sc);   // 글자: 화면 px 기준 크기(좁게 끼우면 그리는 좌표가 커짐)
    const G = (px) => px / sc;                          // 선·여백: 화면 px 기준(글자 하한 없음)
    const L = S(13), C = S(12);
    const gap = col ? ctx.clamp(H * 0.014, G(8), G(18)) : ctx.clamp(W * 0.012, G(8), G(20));
    const cw = col ? W : (W - gap * (n - 1)) / n;
    const ch = col ? (H - gap * (n - 1)) / n : H;
    const Px = ctx.clamp(cw * 0.07, G(9), G(20)), Py = ctx.clamp(ch * 0.075, G(6), G(18));
    const digitsOf = (v) => (Math.abs(v) >= 100 || Number.isInteger(v) ? 0 : 1);
    const statusOf = (it) => {
      const s = String(it.status || '').toLowerCase();
      if (s === 'bad' || s === 'miss' || s === 'red') return { tone: 'bad', text: it.statusText || '목표 미달' };
      if (s === 'warn' || s === 'amber') return { tone: 'warn', text: it.statusText || '주의' };
      return null;
    };

    const faces = [], late = [], lines = [];
    items.forEach((it, i) => {
      const x = col ? 0 : i * (cw + gap), y = col ? i * (ch + gap) : 0;
      const isF = i === fi;
      let face = null;
      if (isF) {
        face = ctx.focusFill(ctx.svg, { x, y, w: cw, h: ch, r: Math.min(Math.max(rad * 2, G(6)), ch / 4, cw / 4) }, { dir: 'y' });
        faces.push(face);
      }
      const tone = (cx, cy) => (face ? ctx.onClass(face, cx, cy) : null);
      const g = ctx.el('g', { class: 'ks-cell' });
      late.push(g);
      const ix = x + Px, iy = y + Py, iw = Math.max(10, cw - Px * 2), ih = Math.max(10, ch - Py * 2);
      const series = (Array.isArray(it.series) ? it.series : []).map(Number).filter(Number.isFinite);
      const hasSpark = series.length >= 2;

      // 꼴 고르기
      const numStr = ctx.fmt(it.value, { unit: false, digits: digitsOf(it.value) });
      const unit = it.unit === undefined ? (d.unit || '') : String(it.unit);
      const hasCmp = Number.isFinite(it.delta) || !!it.compare;
      const sparkMin = G(26);
      const Vtall = ctx.clamp(Math.min(ih * 0.3, iw * 0.34), S(22), S(56));
      const tall = ih >= L * 1.3 + Vtall * 1.18 + (hasCmp ? C * 1.7 : 0) + (hasSpark ? sparkMin + C * 0.6 : 0);
      const sw = hasSpark && !tall ? ctx.clamp(iw * 0.3, G(36), G(130)) : 0;
      const textW = iw - (sw ? sw + G(10) : 0);

      // 이름 줄 + 상태
      const st = statusOf(it);
      let stW = 0;
      const labY = iy + L * 0.62;
      if (st) {
        const dotR = C * 0.3, stText = ctx.measure(st.text, { size: C, cls: 'ks-status-text' });
        const labMin = Math.min(ctx.measure(it.label, { size: L, cls: 'viz-label' }), L * 3);
        const withText = dotR * 2 + C * 0.4 + stText <= iw - labMin - L * 0.6;
        stW = withText ? dotR * 2 + C * 0.4 + stText : dotR * 2;
        const sx = ix + iw - stW;
        ctx.el('circle', { class: 'ks-dot-status is-' + st.tone + (face ? ' is-on' : ''), cx: sx + dotR, cy: labY, r: dotR }, g);
        if (withText) ctx.text(g, st.text, { x: sx + dotR * 2 + C * 0.4, y: labY, size: C, cls: 'ks-status-text is-' + st.tone + (face ? ' is-on ' + tone(sx, labY) : ''), keep: false });
      }
      ctx.text(g, it.label, { x: ix, y: labY, size: L, cls: face ? 'viz-in-name ' + tone(ix, labY) : 'viz-label', maxW: Math.max(L, iw - (stW ? stW + L * 0.6 : 0)), keep: false });

      // 값 크기: 꼴별 높이와 글 폭에 맞춤
      const cmpH = hasCmp ? C * 1.75 : 0;
      let V = tall ? Vtall : ctx.clamp((ih - L * 1.3 - cmpH) / 1.16, S(15), S(44));
      const uRatio = 0.5;
      const uSize = (s) => Math.min(s, Math.max(s * uRatio, S(11.5)));   // 단위 글자 화면 11px 하한
      const wOf = (s) => ctx.measure(numStr, { size: s, cls: 'viz-num' }) + (unit ? ctx.measure(unit, { size: uSize(s), cls: 'viz-num-unit' }) + s * 0.05 : 0);
      if (wOf(V) > textW) V = Math.max(S(15), V * textW / wOf(V));
      let unitShow = unit;
      if (unit && wOf(V) > textW) {
        const room = textW - ctx.measure(numStr, { size: V, cls: 'viz-num' }) - V * 0.05;
        unitShow = room > uSize(V) ? ctx.clip(unit, room, { size: uSize(V), cls: 'viz-num-unit' }) : '';
      }
      const valBase = iy + L * 1.3 + V * 1.0;   // 값 글자 상자(올림 포함)가 이름 줄에 닿지 않게
      const vt = ctx.el('text', { class: 'viz-num ' + (face ? tone(ix, valBase - V * 0.4) : 'ks-val'), x: ix, y: valBase, 'dominant-baseline': 'alphabetic' }, g);
      vt.style.fontSize = V + 'px';
      const t1 = ctx.el('tspan', null, vt); t1.textContent = numStr;
      if (unitShow) { const t2 = ctx.el('tspan', { class: 'viz-num-unit', dx: V * 0.05 }, vt); t2.style.fontSize = uSize(V) + 'px'; t2.textContent = unitShow; }
      if (numStr.length + unitShow.length && ctx.measure(numStr, { size: V, cls: 'viz-num' }) > textW) t1.textContent = ctx.clip(numStr, textW, { size: V, cls: 'viz-num' });

      // 비교 줄: 증감 칩 + 기준
      let cy = valBase + V * 0.16 + C * 0.95;
      if (hasCmp) {
        let cx = ix;
        if (Number.isFinite(it.delta)) {
          let v = it.delta;
          if (it.deltaDir === 'up') v = Math.abs(v); else if (it.deltaDir === 'down') v = -Math.abs(v);
          const du = it.deltaUnit;
          const chip = ctx.delta(g, { x: cx, y: cy, value: v, size: C, good: it.better === 'down' ? 'down' : 'up', on: face || undefined, ...(du && du !== '%' ? { format: 'number', unit: du, digits: Math.abs(v) < 10 && v % 1 ? 1 : 0 } : {}) });
          if (chip.w > textW && chip.g) { chip.g.remove(); } else cx += chip.w + C * 0.45;
        }
        if (it.compare) {
          const room = ix + textW - cx;
          const cmpCls = face ? 'viz-in-sub ' + tone(cx, cy) : 'viz-tick';
          const cmpW = ctx.measure(it.compare, { size: C, cls: cmpCls });
          if (cmpW <= room || !tall) {
            if (room >= C * 2) ctx.text(g, it.compare, { x: cx, y: cy, size: C, cls: cmpCls, maxW: room, keep: false });
          } else {
            cy += C * 1.45;
            ctx.text(g, it.compare, { x: ix, y: cy, size: C, cls: cmpCls, maxW: textW, lines: 1, keep: false });
          }
        }
      }

      // 추이
      if (hasSpark) {
        const box = tall
          ? { x: ix, y: (hasCmp ? cy + C * 0.9 : valBase + V * 0.2) + C * 0.4, w: iw, h: 0 }
          : { x: ix + iw - sw, y: iy + L * 1.4, w: sw, h: 0 };
        box.h = (iy + ih) - box.y;
        if (box.h >= G(14) && box.w >= G(24)) {
          const r = ctx.clamp(Math.min(box.h, box.w) * 0.045, G(2.6), G(5));
          const [lo, hi] = ctx.extent(series);
          const kind = it.spark === 'bar' ? 'bar' : 'line';
          const on = face ? ' is-on' : '';
          if (kind === 'bar') {
            const [b0, b1] = ctx.extent(series, { zero: true });
            const yv = ctx.linear([b0, b1], [box.y + box.h, box.y]);
            const bd = ctx.band(series.length, [box.x, box.x + box.w], { pad: 0.28 });
            series.forEach((v, k) => {
              const ya = yv(Math.max(0, v)), yb = yv(Math.min(0, v)), last = k === series.length - 1;
              lines.push(ctx.el('rect', { class: 'ks-bar' + on + (last ? ' is-last' : ''), x: bd.start(k), y: ya, width: Math.max(1, bd.bw), height: Math.max(1, yb - ya), rx: Math.min(bd.bw / 2, G(1.5)) }, g));
            });
          } else {
            const px = ctx.point(series.length, [box.x + r, box.x + box.w - r]);
            const py = ctx.linear([lo, hi], [box.y + box.h - r, box.y + r]);
            const pts = series.map((v, k) => `${px(k).toFixed(1)},${py(v).toFixed(1)}`);
            ctx.el('path', { class: 'ks-area' + on, d: `M${px(0)},${box.y + box.h}L${pts.join('L')}L${px(series.length - 1)},${box.y + box.h}Z` }, g);
            const ln = ctx.el('polyline', { class: 'ks-line' + on, points: pts.join(' ') }, g);
            ln.style.strokeWidth = ctx.clamp(Math.min(box.h, box.w) * 0.02, G(1.6), G(2.6)) + 'px';
            lines.push(ln);
            ctx.el('circle', { class: 'ks-end' + on, cx: px(series.length - 1), cy: py(series[series.length - 1]), r }, g);
          }
        }
      }
    });

    const t0 = ctx.enter(faces, { kind: 'fade', delay: 100, duration: 480 });
    ctx.enter(late, { kind: 'fade', delay: t0 ? t0 - 250 : 0, stagger: 80, duration: 420, dy: 6 });
  }
});
