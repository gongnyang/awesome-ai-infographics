/* 줄기와 잎(stem-and-leaf, Tukey 1977 꼴): 왼쪽 열은 줄기(십의 자리), 가는 세로선 오른쪽에 잎(일의 자리)을 작은 값부터 늘어놓음.
   잎 줄의 길이가 그대로 막대 길이라 옆으로 누운 히스토그램이 되고, 원래 값도 그대로 읽힘.
   비강조 잎은 흰 면 + 1px 테 칸, 그 줄 건수는 줄 끝에 작게. 가장 많은 줄은 1.6배로 펼쳐 강조 줄기로 칠하고,
   잎은 면 위 글자로, 줄기 칸은 왼쪽 받침으로 키워 그 줄의 건수를 넣음. 위에 읽는 법(줄기 | 잎 = 값). 킷 v1.4 */
VIZ.define({
  schema: { rows: { min: 1, max: 60, row: { value: 'num' } } },
  fields: { stemUnit: 'text?', countUnit: 'text?', stemHead: 'text?', leafHead: 'text?' },
  draw(ctx, d) {
    const { W, H } = ctx;
    const groups = new Map();
    d.rows.map((r) => r.value).filter((v) => Number.isSafeInteger(v) && v >= 0).sort((a, b) => a - b).forEach((v) => {
      const st = Math.floor(v / 10);
      if (!groups.has(st)) groups.set(st, []);
      groups.get(st).push(v % 10);
    });
    if (!groups.size) { ctx.empty('0 이상 정수 값이 필요함'); return; }
    // 빈 줄기도 줄로 남김(분포의 빈틈이 보이게)
    const sMin = Math.min(...groups.keys()), sMax = Math.max(...groups.keys());
    const stems = [];
    if (sMax - sMin <= 24) for (let s = sMin; s <= sMax; s++) stems.push([s, groups.get(s) || []]);
    else [...groups.keys()].sort((a, b) => a - b).forEach((s) => stems.push([s, groups.get(s)]));
    if (stems.length > 24) { ctx.empty('줄기가 너무 많음'); return; }
    const longest = Math.max(...stems.map((g) => g[1].length));
    const fi = stems.findIndex((g) => g[1].length === longest);
    const [fStem, fLeaves] = stems[fi];
    const sUnit = d.stemUnit === undefined ? '분대' : String(d.stemUnit);
    const cUnit = d.countUnit === undefined ? '건' : String(d.countUnit);

    const fs = ctx.fs(15), ss = ctx.fs(22);
    const headH = fs * 2.4, foot = fs * 0.4;
    const K = 1.6;                                        // 강조 줄 펼침 배수
    const unitH = (H - headH - foot) / (stems.length - 1 + K);
    const rowH = (i) => (i === fi ? unitH * K : unitH);
    const yTop = (i) => headH + unitH * i + (i > fi ? unitH * (K - 1) : 0);
    const cyOf = (i) => yTop(i) + rowH(i) / 2;

    // 열: 줄기 열(받침 폭) | 세로선 | 잎
    const plW = ctx.clamp(W * 0.25, fs * 7, fs * 13.5);
    const divX = plW + fs * 0.7;
    const xL = divX + fs * 0.7;
    const cntW = ctx.measure(`${longest}${cUnit}`, { size: fs, cls: 'viz-tick' }) + fs * 0.8;
    const pitch = Math.min((W - xL - cntW) / longest, unitH * 1.25, fs * 5.4);
    const chipH = Math.min(unitH * 0.72, pitch * 0.86), chipW = Math.min(pitch * 0.84, chipH * 1.05);
    const leafSize = ctx.clamp(chipH * 0.5, fs, ctx.fs(24));

    const back = [], chips = [], late = [];

    // 머리: 열 이름 + 읽는 법
    const sh = d.stemHead === undefined ? '줄기 · 십의 자리' : d.stemHead;
    const lh = d.leafHead === undefined ? '잎 · 일의 자리(분)' : d.leafHead;
    if (sh) late.push(ctx.text(ctx.svg, sh, { x: plW / 2, y: headH * 0.42, size: fs, cls: 'viz-label', anchor: 'middle', maxW: plW + fs * 0.4, keep: false }));
    if (lh) late.push(ctx.text(ctx.svg, lh, { x: xL, y: headH * 0.42, size: fs, cls: 'viz-label', maxW: W * 0.4, keep: false }));
    {
      const ex = fLeaves.length ? fLeaves[0] : 0;
      const key = `${fStem} | ${ex}  =  ${fStem * 10 + ex}분`;
      const kw = ctx.measure(key, { size: fs, cls: 'viz-tick viz-mono' }) + ctx.measure('읽는 법 ', { size: fs, cls: 'viz-tick' });
      const lw = lh ? ctx.measure(lh, { size: fs, cls: 'viz-label' }) : 0;
      if (xL + lw + fs * 2 + kw < W) {
        late.push(ctx.text(ctx.svg, key, { x: W, y: headH * 0.42, size: fs, cls: 'viz-tick viz-mono', anchor: 'end', keep: false }));
        late.push(ctx.text(ctx.svg, '읽는 법', { x: W - ctx.measure(key, { size: fs, cls: 'viz-tick viz-mono' }) - fs * 0.5, y: headH * 0.42, size: fs, cls: 'viz-tick', anchor: 'end', keep: false }));
      }
    }

    // 줄기와 잎을 가르는 세로선
    back.push(ctx.el('line', { class: 'viz-pipe r3', x1: divX, y1: headH - fs * 0.1, x2: divX, y2: H - foot }));

    // 강조 줄: 잎 줄기 + 왼쪽 받침(한 몸)
    const fcy = cyOf(fi);
    const stemH = Math.min(chipH * 1.25, rowH(fi) * 0.62);
    const stemW = xL + fLeaves.length * pitch + fs * 0.3 - plW;
    const plH = rowH(fi) * 0.9;
    const face = ctx.focusFill(ctx.svg, {
      stem: { x: plW, y: fcy - stemH / 2, w: Math.max(stemH, stemW), h: stemH },
      plinth: { x: 0, y: fcy - plH / 2, w: plW, h: plH },
      side: 'left', r: 14, fillet: 10
    }, { dir: 'x' });
    const num = ctx.numberIn(ctx.svg, { box: face.vizPlinth, value: fLeaves.length, unit: cUnit, label: `${fStem * 10}${sUnit}`, on: face, out: 'none', align: 'side', kind: 'diagram', shrink: true });
    const onLeaves = [];
    fLeaves.forEach((lf, j) => {
      const x = xL + (j + 0.5) * pitch;
      onLeaves.push(ctx.text(ctx.svg, String(lf), { x, y: fcy, size: ctx.clamp(leafSize * 1.12, fs, ctx.fs(26)), cls: 'viz-mono ' + ctx.onClass(face, x, fcy), anchor: 'middle', weight: 600, keep: false }));
    });

    // 비강조 줄: 줄기 숫자 + 잎 칸 + 줄 끝 건수
    stems.forEach(([st, leaves], i) => {
      if (i === fi) return;
      const cy = cyOf(i);
      late.push(ctx.text(ctx.svg, String(st), { x: plW / 2, y: cy, size: ss, cls: 'viz-label viz-mono', anchor: 'middle', keep: false }));
      leaves.forEach((lf, j) => {
        const x = xL + (j + 0.5) * pitch;
        const c = ctx.el('rect', { class: 'viz-box', x: x - chipW / 2, y: cy - chipH / 2, width: chipW, height: chipH, rx: Math.min(6, chipH * 0.22) });
        chips.push(c);
        late.push(ctx.text(ctx.svg, String(lf), { x, y: cy, size: leafSize, cls: 'viz-value viz-mono', anchor: 'middle', keep: false }));
      });
      const cx = xL + leaves.length * pitch + fs * 0.2;
      late.push(ctx.text(ctx.svg, leaves.length ? `${leaves.length}${cUnit}` : `0${cUnit}`, { x: leaves.length ? cx : xL, y: cy, size: fs, cls: 'viz-tick', keep: false }));
    });

    const svg = ctx.svg;
    back.concat([face], chips, [num && num.g], onLeaves, late).forEach((e) => { if (e) svg.appendChild(e); });

    const t0 = ctx.enter(face, { kind: 'grow', axis: 'x', origin: 'left', delay: 80, duration: 520 });
    ctx.enter(num && num.g, { kind: 'fade', delay: t0 - 200, dy: 8, duration: 380 });
    ctx.enter(onLeaves, { kind: 'fade', delay: t0 - 250, stagger: 30, duration: 260 });
    const t1 = ctx.enter(chips, { kind: 'fade', delay: t0 - 200, stagger: 12, duration: 260 });
    ctx.enter(back.concat(late), { kind: 'fade', delay: Math.max(0, t1 - 300), duration: 320 });
  }
});
