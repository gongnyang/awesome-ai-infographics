/* 프롬프트 체인 넘김: 왼쪽에서 오른쪽으로 흐르는 남색 선 하나 위에 단계(역, 흰 고리 마디)가 서고, 단계 사이 선 위에는 앞 단계가 만든 산출 문서(흰 면 + 가는 테 카드)가 얹혀 다음 단계로 넘어감.
   선 굵기와 카드 높이는 산출 길이. 카드 안은 산출 요약, 길이만큼의 가는 글줄, 길이. 틀린 산출이 생긴 역부터 선이 붉게 바뀌어 끝까지 이어지고,
   그 뒤 카드마다 같은 틀린 조각(붉은 칩)이 실려 감. 선이 닿는 맨 끝은 최종본 카드와 그 아래 강조 받침, 받침 안에 최종본에 남은 틀린 값. 킷 v1.4 */
VIZ.define({
  schema: { rows: { min: 2, max: 6, row: { label: 'text', output: 'text', length: 'num+', input: 'text?', wrong: 'bool?', flag: 'text?' } } },
  fields: { wrongValue: 'text|num?', valueUnit: 'text?', valueLabel: 'text?', sub: 'text?' },
  draw(ctx, d) {
    const { W, H } = ctx;
    if (W < 200 || H < 140) return ctx.empty('그릴 자리가 너무 좁음');
    const st = d.rows.map((r, i) => ({
      label: String(r.label).trim(), output: String(r.output).trim(), input: r.input === undefined || r.input === null ? '' : String(r.input).trim(),
      len: r.length, wrong: r.wrong === true, flag: r.flag === undefined || r.flag === null ? '' : String(r.flag).trim(), i
    })).filter((s) => s.label);
    const n = st.length;
    if (n < 2) return ctx.empty('단계가 둘 이상 필요함');
    // 틀린 산출이 처음 생긴 단계: focus(단계 이름|번호) > wrong 표시 첫 단계. 없으면 붉은 선 없음
    let e = -1;
    if (d.focus !== undefined && d.focus !== null && d.focus !== '' && d.focus !== 'none') e = ctx.focus(st, undefined, { name: 'label', fallback: 'none' });
    if (e < 0 && d.focus !== 'none') e = st.findIndex((s) => s.wrong);
    const bad = (k) => e >= 0 && k >= e;
    const last = st[n - 1];

    const fs = ctx.fs(14), ns = ctx.fs(16), is = ctx.fs(14), cs = ctx.fs(14);
    const maxLen = Math.max(1, ...st.map((s) => s.len));
    const tMax = ctx.clamp(fs * 0.7, 6, 13), tMin = 1.5;
    const lw = (s) => tMin + (tMax - tMin) * Math.sqrt(ctx.div(s.len, maxLen));

    // 가로: 오른쪽 끝 최종 열(최종본 카드 + 강조 받침), 나머지 폭에 단계 역 n개(마지막 역의 산출은 최종 열로)
    const finalW = ctx.clamp(W * (ctx.narrow ? 0.4 : 0.36), Math.min(W * 0.45, fs * 11), W * 0.42);
    const faceX = W - finalW;
    const seg = (faceX - fs * 0.6) / (n - 0.5);
    const sx = (k) => seg * 0.42 + k * seg;

    // 세로: 선 아래에 들 글 높이를 먼저 재서 선을 그만큼만 위로 올림(판 아래가 비지 않게)
    const mr = ctx.clamp(fs * 0.5, 6, 10);
    const nlMax = Math.max(1, ...st.map((s) => Math.min(2, ctx.wrap(s.label, seg * 0.94, { size: ns, cls: 'viz-label', weight: 700 }, 2).length)));
    const showIn = seg * 0.94 >= is * 6;
    const ilMax = Math.max(0, ...st.map((s) => (s.input && showIn ? Math.min(2, ctx.wrap(s.input, seg * 0.94, { size: is, cls: 'viz-tick' }, 2).length) : 0)));
    const need = mr * 1.25 + ns * 0.6 + ns * 1.2 * nlMax + (ilMax ? is * 0.35 + is * 1.25 * ilMax + is * 0.2 : 0) + ns * 0.2;
    const lineY = ctx.clamp(H - need, H * 0.55, H * 0.82);
    const lines = [], marks = [], cards = [], late = [];

    // 강조 받침: 선 끝이 들어가는 자리. 선 높이에 가운데, 판 아래로 넘치지 않게
    const ph = ctx.clamp(Math.min(H * 0.22, fs * 7), fs * 4, H * 0.3);
    const fb = { x: faceX, y: Math.min(lineY - ph * 0.42, H - ph - 1), w: finalW, h: ph, r: ctx.clamp(ph * 0.16, 8, 14) };

    // 선: 첫 단계 앞 들어오는 가는 선, 단계 k → k+1 사이는 k단계 산출 길이만큼 굵게, 마지막은 받침까지
    const seg2 = (x0, x1, t, red) => {
      const r = ctx.el('path', { class: red ? 'viz-pipe viz-bad is-line' : 'viz-pipe r2', d: `M${x0},${lineY} H${x1}` });
      r.style.strokeWidth = `${t}px`;
      r.style.strokeLinecap = 'butt';
      if (red) r.style.stroke = 'var(--bad)';
      lines.push(r);
      return r;
    };
    seg2(0, sx(0), 1.5, false);
    st.forEach((s, k) => {
      const x0 = sx(k), x1 = k < n - 1 ? sx(k + 1) : faceX + 1;
      const r = seg2(x0, x1, lw(s), bad(k));
      ctx.el('title', null, r).textContent = `${s.label} → ${k < n - 1 ? st[k + 1].label : '최종'} ${ctx.fmt(s.len, { digits: 0 })}${d.unit || ''}`;
    });

    // 역: 흰 고리 + 심. 틀린 산출이 생긴 역은 붉은 면, 그 뒤 역은 붉은 고리
    st.forEach((s, k) => {
      const g = ctx.el('g');
      const c = ctx.el('circle', { class: 'viz-node', cx: sx(k), cy: lineY, r: k === e ? mr * 1.3 : mr }, g);
      if (k === e) { c.style.fill = 'var(--bad)'; c.style.stroke = 'var(--box-fill)'; c.style.strokeWidth = '2px'; }
      else if (bad(k)) { c.style.stroke = 'var(--bad)'; c.style.strokeWidth = '2px'; }
      else c.style.stroke = 'var(--ink-ramp-2)';
      const core = ctx.el('circle', { class: k === e ? 'viz-on-dot' : 'viz-core', cx: sx(k), cy: lineY, r: (k === e ? mr * 1.3 : mr) * 0.42 }, g);
      if (bad(k) && k !== e) core.style.fill = 'var(--bad)';
      marks.push(g);
    });

    // 역 이름(두 줄까지)과 입력(옅게, 두 줄까지)
    const nameTop = lineY + mr * 1.3 + ns * 0.6;
    st.forEach((s, k) => {
      const mw = seg * 0.94, x = sx(k);
      const t = ctx.text(ctx.svg, s.label, { x, y: nameTop + ns * 0.5, size: ns, cls: 'viz-label is-focus', anchor: 'middle', maxW: mw, lines: 2, weight: k === e ? 750 : 650, baseline: 'central', lineHeight: 1.2 });
      if (k === e) t.style.fill = 'var(--bad)';
      const nl = t.vizLines;
      if (nl > 1) t.setAttribute('transform', `translate(0 ${(nl - 1) * ns * 0.6})`);
      late.push(t);
      const iy = nameTop + ns * 1.2 * nl + is * 0.35;
      if (s.input && showIn && H - iy >= is * 1.3) {
        const room = Math.floor((H - iy) / (is * 1.25));
        const ti = ctx.text(ctx.svg, s.input, { x, y: iy + is * 0.6, size: is, cls: 'viz-tick', anchor: 'middle', maxW: mw, lines: Math.min(2, room), baseline: 'central', lineHeight: 1.25 });
        if (ti.vizLines > 1) ti.setAttribute('transform', `translate(0 ${(ti.vizLines - 1) * is * 0.625})`);
        late.push(ti);
      }
    });

    // 산출 카드: 흰 면 + 가는 테. 높이는 길이, 안은 요약·가는 글줄·틀린 조각 칩·길이
    const pad = ctx.clamp(fs * 0.55, 6, 11);
    const chMin = Math.min(lineY * 0.6, fs * 7.4);
    const card = (s, k, x, cw, yBot, chMax, note) => {
      const ch = Math.max(Math.min(chMin, chMax), chMin + (chMax - chMin) * Math.sqrt(ctx.div(s.len, maxLen)));
      const y = yBot - ch;
      const g = ctx.el('g');
      const r = ctx.el('rect', { class: 'viz-box is-lift', x, y, width: cw, height: ch, rx: 8 }, g);
      if (bad(k)) { r.style.stroke = 'var(--bad)'; r.style.strokeWidth = '1.25px'; }
      ctx.el('title', null, r).textContent = `${s.label} 산출: ${s.output} (${ctx.fmt(s.len, { digits: 0 })}${d.unit || ''})`;
      const iw = cw - pad * 2;
      let yy = y + pad;
      const foot = cs * 1.35;
      const chipH = bad(k) && s.flag ? cs * 1.6 + pad * 0.5 : 0;
      const sumLines = Math.max(0, Math.min(3, Math.floor((ch - pad * 2 - foot - chipH) / (fs * 1.25))));
      if (sumLines >= 1 && iw >= fs * 3) {
        const tt = ctx.text(g, s.output, { x: x + pad, y: yy, size: fs, cls: 'viz-label is-focus', maxW: iw, lines: sumLines, baseline: 'hanging', lineHeight: 1.25, weight: 650, keep: false });
        yy += fs * 1.25 * tt.vizLines + fs * 0.4;
      }
      const bottom = y + ch - pad - foot;
      let chipTop = bottom;
      if (bad(k) && s.flag) {
        const hh = cs * 1.6, txt = ctx.clip(s.flag, iw - cs * 0.4, { size: cs, cls: 'viz-delta-text' });
        chipTop = bottom - hh;
        if (ctx.measure(s.flag, { size: cs, cls: 'viz-delta-text' }) + cs * 0.5 <= iw && chipTop >= yy - 1) {
          const cg = ctx.el('g', { class: 'viz-delta is-bad' }, g);
          const w = Math.min(iw, ctx.measure(txt, { size: cs, cls: 'viz-delta-text' }) + cs * 0.6);
          ctx.el('rect', { class: 'viz-delta-bg', x: x + pad, y: chipTop, width: w, height: hh, rx: hh / 2 }, cg);
          ctx.text(cg, txt, { x: x + pad + cs * 0.3, y: chipTop + hh / 2, size: cs, cls: 'viz-delta-text', keep: false });
          // 최종본 카드: 칩 옆에 원자료 값(딸린 글)
          if (note && iw - w - cs * 0.6 >= ctx.measure(note, { size: cs, cls: 'viz-tick' })) ctx.text(g, note, { x: x + pad + w + cs * 0.6, y: chipTop + hh / 2, size: cs, cls: 'viz-tick', keep: false });
        } else {
          const bar = ctx.el('rect', { class: 'viz-bad', x: x + pad, y: bottom - 4, width: iw, height: 3, rx: 1.5 }, g);
          chipTop = bottom - 6;
        }
      }
      // 가는 글줄: 남은 자리에 길이에 비례한 줄 수
      const gap = ctx.clamp(fs * 0.48, 5, 8), want = Math.max(1, Math.round(12 * Math.sqrt(ctx.div(s.len, maxLen))));
      let k2 = 0;
      for (let ly = yy + gap * 0.3; ly + 2 <= chipTop - gap * 0.5 && k2 < want; ly += gap, k2 += 1) {
        const lwid = iw * (k2 % 4 === 3 ? 0.55 : k2 % 3 === 1 ? 0.86 : 0.96);
        const ln = ctx.el('rect', { x: x + pad, y: ly, width: lwid, height: 1.5, rx: 0.75 }, g);
        ln.style.fill = 'var(--ink-ramp-4)';
      }
      const lt = [ctx.fmt(s.len, { digits: 0, unit: d.unit || '' }), ctx.fmt(s.len, { digits: 0, unit: '' })].find((v) => ctx.measure(v, { size: cs, cls: 'viz-value' }) <= iw);
      if (lt) ctx.text(g, lt, { x: x + pad, y: y + ch - pad - cs * 0.55, size: cs, cls: 'viz-tick', keep: false });
      cards.push(g);
    };
    const cw = Math.min(seg * 0.9, fs * 16);
    const chMaxL = lineY - mr * 1.3 - fs * 0.5;
    st.slice(0, n - 1).forEach((s, k) => card(s, k, (sx(k) + sx(k + 1)) / 2 - cw / 2, cw, lineY - Math.max(lw(s) / 2, 0) - fs * 0.5, chMaxL));
    // 최종본 카드: 받침 위에 같은 비율로
    const subInCard = d.wrongValue !== undefined && e >= 0 && d.sub ? String(d.sub) : '';
    card(last, n - 1, faceX, finalW, fb.y - fs * 0.5, Math.max(fs * 3, chMaxL * (fb.y - fs * 0.5) / Math.max(1, lineY - fs * 0.5)), subInCard);

    // 강조 받침: 최종본에 남은 틀린 값(없으면 틀린 산출을 이어받은 단계 수)
    const face = ctx.focusFill(ctx.svg, fb, { dir: 'x' });
    let value, unit, label, sub;
    if (d.wrongValue !== undefined && e >= 0) { value = d.wrongValue; unit = d.valueUnit || ''; label = d.valueLabel; sub = d.sub; }
    else if (e >= 0) { value = n - 1 - e; unit = '단계'; label = d.valueLabel || '틀린 산출을 이어받은 단계'; sub = d.sub; }
    else { value = last.len; unit = d.unit || ''; label = d.valueLabel || '최종 산출 길이'; sub = d.sub; }
    const base = { box: fb, value, unit, digits: 1, on: face, out: 'none', kind: 'diagram' };
    let num = null;
    const tries = subInCard ? [] : [{ label, sub, align: 'side', labelLines: 2 }];
    for (const t of tries.concat([{ label, align: 'side', labelLines: 2, labelMaxW: fb.w * 0.5 }, { label, align: 'side', labelLines: 3 }, { label, align: 'bl' }, { align: 'bl' }, { align: 'bl', unit: '' }])) {
      num = ctx.numberIn(ctx.svg, { ...base, ...t, shrink: false });
      if (num.g && (t.label || t.sub) && num.size < fs * 2.8) { num.g.remove(); num.g = null; continue; }
      if (num.g) break;
    }

    const t1 = ctx.enter(lines, { kind: 'grow', axis: 'x', delay: 0, stagger: 120, duration: 420 });
    ctx.enter(marks, { kind: 'fade', delay: 100, stagger: 120, duration: 300 });
    const t2 = ctx.enter(cards, { kind: 'fade', delay: 200, stagger: 140, duration: 420, dy: 10 });
    const t3 = ctx.enter(face, { kind: 'fade', delay: Math.max(t1, t2) - 300, duration: 520, dx: -12 });
    ctx.enter(num && num.g, { kind: 'fade', delay: t3 - 200, duration: 400 });
    ctx.enter(late, { kind: 'fade', delay: 150, duration: 350 });
  }
});
