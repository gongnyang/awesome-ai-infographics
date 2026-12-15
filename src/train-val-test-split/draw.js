/* 학습·검증·시험 나누기(정밀 표식): 맨 위에 표본 띠(가는 눈금 하나가 표본 몇 개)를 몫대로 셋으로 나누고, 그 아래 일하는 순서대로
   단계 줄을 둠. 그 단계가 쓰는 몫은 띄운 흰 면, 앞에서 쓴 몫은 옅은 톤 캡슐, 아직 안 쓴 몫은 점선 테. 시험 몫 자리는 앞 단계 내내
   점선으로 잠가 두고, 마지막 단계에서 그 칸 바로 아래로 이어 붙어 왼쪽으로 펼쳐지는 받침 면이 되어 표본 수를 넣음. 영어 이름은 작은 꼬리표. 킷 v1.4 */
VIZ.define({
  schema: { rows: { min: 1, max: 4, row: { label: 'text', value: 'num+' } } },
  fields: { total: 'num+?', lockText: 'text?' },
  draw(ctx, d) {
    const { W, H } = ctx;
    const rows = d.rows.filter((r) => r.value > 0);
    const sum = rows.reduce((s, r) => s + r.value, 0);
    if (!rows.length || !sum) return ctx.empty('몫의 합이 0');
    const n = rows.length;
    let fi = ctx.focus(rows, undefined, { fallback: 'none' });
    if (fi < 0) fi = n - 1;
    const total = d.total > 0 ? d.total : 0;
    const unit = d.unit || '개';
    const share = (r) => r.value / sum;
    const pctText = (r) => ctx.fmt(share(r) * 100, { format: 'percent', digits: share(r) < 0.1 ? 1 : 0 });
    const cnt = (r) => Math.round(share(r) * total);
    const cntText = (r) => (total ? ctx.fmt(cnt(r), { unit: false, digits: 0 }) + unit : pctText(r));
    const str = (v) => (v === undefined || v === null ? '' : String(v));

    const fs = ctx.fs(17), ft = ctx.fs(14);
    const mw = (s, size, cls) => (s ? ctx.measure(s, { size, cls }) : 0);
    const narrow = W < 620;

    // 왼쪽 단계 이름 칸
    const stageRows = rows.map((r, i) => i).filter((i) => i !== fi);
    const order = [...stageRows, fi];
    const nameW = Math.max(...order.map((i) => Math.max(mw(str(rows[i].stage) || rows[i].label, fs, 'viz-label'), mw(str(rows[i].stageTag), ft, 'viz-tick'))));
    const LW = Math.round(ctx.clamp(nameW + fs * 1.1, fs * 3.6, W * (narrow ? 0.3 : 0.2)));
    const X0 = LW, BW = W - X0;
    const gap = ctx.clamp(W * 0.006, 3, 8);
    const usable = BW - gap * (n - 1);
    let xx = X0;
    const parts = rows.map((r, i) => { const p = { r, i, x: xx, w: share(r) * usable }; xx += p.w + gap; return p; });
    const P = parts[fi];

    // 높이: 몫 이름 줄, 표본 띠, 단계 줄, 마지막 강조 면
    const headH = fs * 1.55 + (narrow ? 0 : ft * 1.35);
    const bandH = ctx.clamp(H * 0.12, fs * 1.6, fs * 3.4);
    const gB = Math.max(fs * 0.7, H * 0.03);
    const m = stageRows.length;
    const gR = ctx.clamp(H * 0.018, 4, 12);
    const restH = H - headH - bandH - gB;
    let rh = m ? ctx.clamp((restH * 0.52 - gR * m) / m, fs * 2.2, fs * 4.2) : 0;
    let hf = restH - m * (rh + gR);
    if (hf < restH * 0.4 && m) { rh = Math.max(fs * 1.9, (restH * 0.6 - gR * m) / m); hf = restH - m * (rh + gR); }
    const yBand = headH, yRows = headH + bandH + gB, yF = yRows + m * (rh + gR);
    const rad = parseFloat(ctx.css('--mark-radius')) || 0;
    const tone = (i) => { const k = i < fi ? i : i - 1; return [0, 2, 1][k % 3]; };

    // 몫 이름(띠 위): 이름 + 몫, 넓으면 영어 꼬리표
    const head = ctx.el('g');
    parts.forEach((p) => {
      const isF = p.i === fi, cls = 'viz-label' + (isF ? ' is-focus' : '');
      const full = `${p.r.label} ${pctText(p.r)}`, maxW = p.w + (p.i === n - 1 ? 0 : gap) - 2;
      const tries = isF ? [full, p.r.label, pctText(p.r)] : [full, pctText(p.r)];
      const s = tries.find((t) => mw(t, fs, cls) <= maxW - fs * 0.3) || '';
      if (!s) return;
      const y1 = narrow ? headH - fs * 0.85 : fs * 0.75;
      ctx.text(head, s, { x: p.x, y: y1, size: fs, cls, keep: false });
      const tag = str(p.r.tag);
      if (!narrow && tag && mw(tag, ft, 'viz-tick') <= maxW) ctx.text(head, tag, { x: p.x, y: fs * 1.55 + ft * 0.6, size: ft, cls: 'viz-tick', keep: false });
    });

    // 표본 띠: 가는 눈금 하나가 표본 k개. 학습·검증은 남색 짙기, 잠근 몫은 가는 테 색
    const band = ctx.el('g');
    const minBar = narrow ? 4 : 6;
    const ks = [1, 2, 5, 10, 20, 25, 50, 100, 200, 500, 1000, 2000, 5000, 10000];
    const base = total || 100;
    let k = ks.find((q) => usable / Math.ceil(base / q) >= minBar) || Math.ceil(base / (usable / minBar));
    const ink = (i) => (i === fi ? 'var(--hair)' : `var(--ink-ramp-${[2, 4, 3][(i < fi ? i : i - 1) % 3]})`);
    parts.forEach((p) => {
      const c = Math.max(1, Math.round((total ? cnt(p.r) : share(p.r) * 100) / k));
      const step = p.w / c, bw = Math.max(1, Math.min(step * 0.42, 5));
      for (let j = 0; j < c; j++) {
        const r = ctx.el('rect', { x: p.x + j * step + (step - bw) / 2, y: yBand, width: bw, height: bandH, rx: bw / 2 }, band);
        r.style.fill = ink(p.i);
      }
    });

    // 띠 왼쪽: 눈금 한 칸이 표본 몇 개인지
    {
      const unitTxt = `1칸 = ${ctx.fmt(k, { unit: false, digits: 0 })}${total ? unit : '%p'}`;
      const two = bandH >= fs * 2.3;
      ctx.text(head, '표본 띠', { x: 0, y: yBand + bandH / 2 - (two ? ft * 0.6 : 0), size: ft, cls: 'viz-tick', maxW: LW - fs * 0.5 });
      if (two) ctx.text(head, unitTxt, { x: 0, y: yBand + bandH / 2 + ft * 0.75, size: ft, cls: 'viz-tick', maxW: LW - fs * 0.5 });
    }

    // 단계 줄: 그 단계가 쓰는 몫은 띄운 흰 면, 앞에서 쓴 몫은 옅은 톤 캡슐, 아직 안 쓴 몫은 가는 점선 테
    const gRows = ctx.el('g'), gName = ctx.el('g');
    const nameAt = (i, cy, isF, hh) => {
      const r = rows[i], s = str(r.stage) || r.label, tag = str(r.stageTag);
      const two = tag && hh >= fs * 2.4;
      ctx.text(gName, s, { x: 0, y: two ? cy - ft * 0.55 : cy, size: fs, cls: 'viz-label' + (isF ? ' is-focus' : ''), maxW: LW - fs * 0.5 });
      if (two) ctx.text(gName, tag, { x: 0, y: cy + fs * 0.75, size: ft, cls: 'viz-tick', maxW: LW - fs * 0.5 });
    };
    const br = Math.min(10, rh * 0.28);
    const ip = ctx.clamp(fs * 0.75, 8, 16);
    stageRows.forEach((si, row) => {
      const y = yRows + row * (rh + gR);
      nameAt(si, y + rh / 2, false, rh);
      parts.forEach((p) => {
        if (p.i === fi) return;
        const box = { x: p.x, y, w: p.w, h: rh };
        if (p.i === si) {
          ctx.el('rect', { class: 'viz-box is-lift', x: box.x + 0.5, y: box.y + 0.5, width: Math.max(0, box.w - 1), height: Math.max(0, box.h - 1), rx: br }, gRows);
          const val = cntText(p.r), use = str(p.r.use);
          const vw = mw(val, fs, 'viz-value'), uw = mw(use, fs, 'viz-label');
          const cy = y + rh / 2;
          const vs2 = vw + ip * 2 <= box.w ? fs : mw(val, ft, 'viz-value') + ip <= box.w ? ft : 0;
          if (vs2) ctx.text(gRows, val, { x: vs2 === fs ? box.x + box.w - ip : box.x + box.w / 2, y: cy, size: vs2, cls: 'viz-value', anchor: vs2 === fs ? 'end' : 'middle', weight: 700, keep: false });
          if (use && uw + vw + ip * 3.2 <= box.w) ctx.text(gRows, use, { x: box.x + ip, y: cy, size: fs, cls: 'viz-label', keep: false });
        } else if (p.i < si) {
          ctx.el('rect', { class: 'viz-cap', x: box.x + 0.5, y: box.y + 0.5, width: Math.max(0, box.w - 1), height: Math.max(0, box.h - 1), rx: br }, gRows);
          const re = str(p.r.reuse);
          if (re && mw(re, ft, 'viz-tick') + ip * 2 <= box.w) ctx.text(gRows, re, { x: box.x + ip, y: y + rh / 2, size: ft, cls: 'viz-tick', keep: false });
        } else {
          const r = ctx.el('rect', { class: 'viz-hair', x: box.x + 0.5, y: box.y + 0.5, width: Math.max(0, box.w - 1), height: Math.max(0, box.h - 1), rx: br }, gRows);
          r.style.strokeDasharray = '3 4';
        }
      });
    });

    // 잠긴 시험 자리: 앞 단계 내내 점선 한 칸
    const lock = ctx.el('g');
    if (m) {
      const lh = m * (rh + gR) - gR;
      ctx.el('rect', { class: 'viz-outline is-plan', x: P.x + 0.75, y: yRows + 0.75, width: Math.max(0, P.w - 1.5), height: Math.max(0, lh - 1.5), rx: br }, lock);
      const lt = d.lockText === undefined ? '안 봄' : str(d.lockText);
      if (lt) {
        const inner = P.w - fs * 0.8, words = lt.split(/\s+/).filter(Boolean), lines = [];
        words.forEach((w) => {
          const cur = lines.length ? lines[lines.length - 1] : null;
          if (cur !== null && mw(cur + ' ' + w, fs, 'viz-label') <= inner) lines[lines.length - 1] = cur + ' ' + w;
          else lines.push(w);
        });
        const lhh = fs * 1.25;
        if (lines.every((l) => mw(l, fs, 'viz-label') <= inner) && lines.length * lhh <= lh - fs * 0.6) {
          lines.forEach((l, j) => ctx.text(lock, l, { x: P.x + P.w / 2, y: yRows + lh / 2 + (j - (lines.length - 1) / 2) * lhh, size: fs, cls: 'viz-label is-focus', anchor: 'middle', keep: false }));
        }
      }
    }

    // 마지막 단계: 잠긴 시험 칸 바로 아래에서 이어져 왼쪽으로 펼쳐지는 받침 면(판 폭 전체를 덮지 않음)
    const fr = rows[fi];
    const lab = `${fr.label} 몫` + (str(fr.tag) ? ` · ${fr.tag}` : '');
    const sub = total ? `전체 ${ctx.fmt(total, { unit: false, digits: 0 })}${unit}의 ${pctText(fr)}` + (str(fr.use) ? `, ${fr.use}` : '') : str(fr.use);
    const yB = yF + hf;
    const tabH = m ? Math.min(hf * 0.16, fs * 1.1) : 0;
    const yT = yF + tabH;
    const need = Math.max(mw(lab, ctx.fs(22), 'viz-in-name'), mw(sub, ctx.fs(16), 'viz-in-sub')) + fs * 2.4;
    let plX = W - ctx.clamp(Math.max(need, BW * 0.6), P.w, BW);
    if (plX > P.x) plX = P.x;
    const r1 = Math.min(14, (yB - yT) / 3), r2 = Math.min(6, P.w / 4), fl = Math.min(10, tabH * 0.9, Math.max(0, P.x - plX) * 0.8);
    const shape = plX < P.x - 1
      ? `M${P.x},${yF + r2} Q${P.x},${yF} ${P.x + r2},${yF} L${W - r2},${yF} Q${W},${yF} ${W},${yF + r2} L${W},${yB - r1} Q${W},${yB} ${W - r1},${yB}`
        + ` L${plX + r1},${yB} Q${plX},${yB} ${plX},${yB - r1} L${plX},${yT + r1} Q${plX},${yT} ${plX + r1},${yT} L${P.x - fl},${yT} Q${P.x},${yT} ${P.x},${yT - fl} Z`
      : `M${P.x + r1},${yF} L${W - r1},${yF} Q${W},${yF} ${W},${yF + r1} L${W},${yB - r1} Q${W},${yB} ${W - r1},${yB} L${P.x + r1},${yB} Q${P.x},${yB} ${P.x},${yB - r1} L${P.x},${yF + r1} Q${P.x},${yF} ${P.x + r1},${yF} Z`;
    const face = ctx.focusFill(ctx.svg, { d: shape }, { dir: 'y' });
    nameAt(fi, yT + (yB - yT) / 2, true, hf);
    const pin = ctx.clamp(fs * 0.6, 6, 14);
    const box = { x: plX + pin, y: yT + pin * 0.5, w: W - plX - pin * 2, h: yB - yT - pin };
    const nv = total ? cnt(fr) : share(fr) * 100, nu = total ? unit : '%';
    let num = null;
    for (const t of [{ label: lab, sub }, { label: lab }, {}, { min: ctx.fs(20) }]) {
      num = ctx.numberIn(face, { box, value: nv, digits: 0, unit: nu, on: face, out: 'none', align: 'tl', kind: 'diagram', ...t, shrink: false });
      if (num.g) break;
    }
    if (num && !num.g) num = null;

    // 등장: 띠 → 단계 줄 → 잠금 → 강조 면 → 숫자(모두 합쳐 1.6초 안)
    const t0 = ctx.enter(head, { kind: 'fade', delay: 40, duration: 300 });
    const t1 = ctx.enter(band, { kind: 'grow', axis: 'x', delay: 80, duration: 480 });
    const t2 = ctx.enter([gName, gRows], { kind: 'fade', dy: 8, delay: Math.max(t0, t1) * 0.7, duration: 340 });
    const t3 = ctx.enter(lock, { kind: 'fade', delay: t2 * 0.9, duration: 280 });
    const t4 = ctx.enter(face, { kind: 'fade', dy: -10, delay: t3 * 0.9, duration: 420 });
    ctx.enter(num && num.g, { kind: 'fade', delay: t4 * 0.9, duration: 320 });
  }
});
