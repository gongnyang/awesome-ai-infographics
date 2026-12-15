/* 덜 맞춤·알맞음·지나치게 맞춤 세 칸(정밀 표식): 같은 점들에 차수가 다른 다항 곡선을 맞춰 흰 칸 셋에 나란히 놓음.
   곡선은 학습 점(속 찬 점)으로만 최소제곱 맞춤(체비쇼프 기저 + 하우스홀더 QR). 빈 고리는 맞출 때 안 쓴 검증 점이고,
   검증 점마다 곡선까지 가는 세로 선이 빗나간 크기. 강조 칸(기본: 검증 오차가 가장 작은 칸)만 곡선을 강조색으로 긋고
   칸 아래 빈 자리의 작은 받침 면 안에 검증 오차(RMSE). 나머지 칸은 머리 줄에 작은 값. 세 칸은 같은 눈금. 킷 v1.4 */
VIZ.define({
  schema: {
    rows: { min: 6, max: 80, row: { x: 'num', y: 'num' } },
    fits: { min: 2, max: 4, row: { label: 'text', degree: 'num+' } }
  },
  fields: { xLabel: 'text?', trainText: 'text?', valText: 'text?', errText: 'text?', errSub: 'text?' },
  draw(ctx, d) {
    const { W, H } = ctx;
    const fs = ctx.fs(15);
    const unit = d.unit === undefined ? '' : d.unit;
    const pts = d.rows.filter((r) => isFinite(r.x) && isFinite(r.y)).map((r) => ({ x: r.x, y: r.y, val: r.val === true }));
    const tr = pts.filter((p) => !p.val), va = pts.filter((p) => p.val);
    if (tr.length < 3) { ctx.empty('학습 점이 3개보다 적음'); return; }
    const [lo, hi] = ctx.extent(pts.map((p) => p.x));
    if (!(hi > lo)) { ctx.empty('x 값이 모두 같음'); return; }

    // 다항 맞춤: x를 [-1,1]로 옮긴 체비쇼프 기저, 하우스홀더 QR 최소제곱
    const basis = (x, n) => { const t = 2 * (x - lo) / (hi - lo) - 1, b = [1, t]; for (let k = 2; k < n; k++) b.push(2 * t * b[k - 1] - b[k - 2]); return b.slice(0, n); };
    const fitPoly = (deg) => {
      const m = tr.length, n = Math.max(1, Math.min(Math.round(deg) + 1, m));
      const A = tr.map((p) => basis(p.x, n)), y = tr.map((p) => p.y);
      for (let k = 0; k < n; k++) {
        let nr = 0; for (let i = k; i < m; i++) nr += A[i][k] * A[i][k];
        nr = Math.sqrt(nr); if (!(nr > 0)) continue;
        const v = new Array(m).fill(0); for (let i = k; i < m; i++) v[i] = A[i][k];
        v[k] -= A[k][k] > 0 ? -nr : nr;
        let vv = 0; for (let i = k; i < m; i++) vv += v[i] * v[i]; if (!(vv > 0)) continue;
        for (let j = k; j < n; j++) { let s2 = 0; for (let i = k; i < m; i++) s2 += v[i] * A[i][j]; s2 = 2 * s2 / vv; for (let i = k; i < m; i++) A[i][j] -= s2 * v[i]; }
        let s3 = 0; for (let i = k; i < m; i++) s3 += v[i] * y[i]; s3 = 2 * s3 / vv; for (let i = k; i < m; i++) y[i] -= s3 * v[i];
      }
      const c = new Array(n).fill(0);
      for (let k = n - 1; k >= 0; k--) { let acc = y[k]; for (let j = k + 1; j < n; j++) acc -= A[k][j] * c[j]; c[k] = A[k][k] ? acc / A[k][k] : 0; }
      return (x) => basis(x, n).reduce((a, b, i) => a + b * c[i], 0);
    };
    const rmse = (g, ps) => Math.sqrt(ctx.div(ps.reduce((a, p) => a + (p.y - g(p.x)) ** 2, 0), ps.length));
    const fits = d.fits.map((f) => { const g = fitPoly(f.degree); return { label: f.label, en: f.en, degree: f.degree, g, err: rmse(g, va.length ? va : tr) }; });
    const fi = ctx.focus(fits, undefined, { by: 'err', fallback: 'min' });
    const nf = fits.length;

    // 판 나눔: 칸 n개, 아래 한 줄(점 범례 + 가로 축 이름)
    const gut = Math.max(fs * 1.4, W * 0.028);
    const pw = (W - gut * (nf - 1)) / nf;
    const nameS = ctx.fs(fs * 1.2), tagS = fs;
    const headH = nameS * 1.3 + tagS * 1.6;
    const footH = fs * 2.1;
    const top0 = headH + fs * 0.4, bot0 = H - footH;
    if (bot0 - top0 < fs * 4) { ctx.empty('그림 칸이 너무 낮음'); return; }
    const [ylo, yhi] = ctx.extent(pts.map((p) => p.y));
    const ypad = (yhi - ylo) * 0.12 || 1;
    const Y = ctx.linear([ylo - ypad * 2.2, yhi + ypad], [bot0, top0]);
    const r = ctx.clamp(fs * 0.3, 4, 7);

    const boxes = [], lines = [], dots = [];
    const lateG = ctx.el('g'), late = [];
    let face = null, num = null;
    const ip = fs * 0.5;   // 칸 안 여백
    fits.forEach((f, k) => {
      const px = k * (pw + gut);
      const xL = px, xR = px + pw;
      const isF = k === fi;
      const holder = ctx.el('g');
      // 흰 칸(가는 테). 강조 칸은 테를 강조색 선으로
      const frame = ctx.el('rect', { class: 'viz-box', x: xL + 0.5, y: top0 - fs * 0.5, width: pw - 1, height: bot0 - top0 + fs * 0.5, rx: 10 }, holder);
      if (isF) { frame.style.stroke = ctx.focusStroke({ x1: xL, y1: top0, x2: xL, y2: bot0 }); frame.style.strokeWidth = '1.5px'; }
      boxes.push(holder);
      const X = ctx.linear([lo, hi], [px + ip + r * 1.2, px + pw - ip - r * 1.2]);
      // 곡선 표본: 칸 폭 6px마다(가볍게)
      const ns = Math.max(30, Math.round(pw / 6));
      const cur = [];
      for (let i = 0; i <= ns; i++) { const xv = lo + (hi - lo) * i / ns; cur.push([X(xv), ctx.clamp(Y(f.g(xv)), top0 - fs * 0.3, bot0 - 1)]); }
      const lineD = `M${cur.map((q) => `${q[0].toFixed(1)},${q[1].toFixed(1)}`).join(' L')}`;
      const curveY = (x) => { const i = ctx.clamp(Math.round((x - X(lo)) / (X(hi) - X(lo)) * ns), 0, ns); return cur[i][1]; };

      // 강조 칸 숫자 받침: 곡선 아래 빈 자리에서 점과 곡선을 피한 사각형(크기 상한)
      let blk = null;
      if (isF) {
        const lsz = ctx.fs(parseFloat(ctx.css('--num-label-size')) || 24), ssz = ctx.fs(Math.max(14, lsz * 0.75));
        const steps = 12, colCeil = [];
        for (let a = 0; a < steps; a++) {
          const x0 = xL + ip + ((pw - ip * 2) * a) / steps, x1 = xL + ip + ((pw - ip * 2) * (a + 1)) / steps;
          let c = top0;
          for (let x = x0; x <= x1; x += 3) c = Math.max(c, curveY(x));
          pts.forEach((p) => { const qx = X(p.x), qy = Y(p.y); if (qx > x0 - r * 2 && qx < x1 + r * 2) c = Math.max(c, qy + r * 2); });
          colCeil.push(c);
        }
        const hMax = lsz * 1.3 + fs * 5.2;
        const padN = (hh) => ctx.clamp(Math.min(pw, hh) * 0.09, 10, 34);
        const cand = [];
        for (let a = 0; a < steps; a++) {
          let ceil = top0;
          for (let b2 = a; b2 < steps; b2++) {
            ceil = Math.max(ceil, colCeil[b2]);
            if (b2 - a < 3) continue;
            const x0 = xL + ip + ((pw - ip * 2) * a) / steps, x1 = xL + ip + ((pw - ip * 2) * (b2 + 1)) / steps;
            const hh = Math.min(hMax, bot0 - ip - ceil - fs * 0.3);
            if (hh < fs * 2.4) continue;
            const ww = Math.min(x1 - x0, Math.max(fs * 8, (pw - ip * 2) * 0.72));
            const bx = { x: (x0 + x1) / 2 - ww / 2, y: bot0 - ip - hh, w: ww, h: hh };
            cand.push({ bx, score: Math.min((bx.w - fs * 1.4) / 2.8, bx.h - fs * 2) });
          }
        }
        cand.sort((p, q) => q.score - p.score);
        for (const c of cand.slice(0, 4)) {
          const g = ctx.el('g');
          const fc = ctx.focusFill(g, { x: c.bx.x, y: c.bx.y, w: c.bx.w, h: c.bx.h, r: Math.min(12, c.bx.h * 0.2) }, { dir: 'x' });
          // 받침 안: 이름(위) + 숫자(아래). 딸린 글은 머리 둘째 줄로 보냄
          let t = ctx.numberIn(g, { box: c.bx, value: f.err, digits: 1, unit, on: fc, out: 'none', align: 'bl', kind: 'diagram', label: d.errText || '검증 오차', min: ctx.fs(28), shrink: true });
          if (!t.g) t = ctx.numberIn(g, { box: c.bx, value: f.err, digits: 1, unit, on: fc, out: 'none', align: 'bl', kind: 'diagram', min: ctx.fs(20) });
          if (t.g) { num = t; face = g; blk = c.bx; break; }
          g.remove();
        }
      }

      // 검증 점 빗나감: 점에서 곡선까지 가는 세로 선
      const resG = ctx.el('g', null, holder);
      va.forEach((p) => {
        const qx = X(p.x), qy = Y(p.y), cy = curveY(qx);
        if (Math.abs(qy - cy) < r * 1.2) return;
        const ln = ctx.el('line', { class: 'viz-pipe r3', x1: qx, x2: qx, y1: qy + Math.sign(cy - qy) * r * 1.1, y2: cy }, resG);
        ln.style.strokeWidth = '1.25px';
      });
      const ln = ctx.el('path', { class: isF ? 'viz-line is-focus' : 'viz-pipe r1', d: lineD }, holder);
      ln.style.fill = 'none';
      if (isF) ln.style.stroke = ctx.focusStroke({ x1: xL, y1: 0, x2: xR, y2: 0 });
      ln.style.strokeWidth = isF ? '3px' : '2px';
      lines.push(ln);

      const dg = ctx.el('g');
      dots.push(dg);
      // 점: 학습 점은 속 찬 작은 점, 검증 점은 흰 고리. 받침 아래 점은 그리지 않음
      pts.forEach((p) => {
        const qx = X(p.x), qy = Y(p.y);
        if (qy < top0 - r || qy > bot0 + r) return;
        if (blk && qx > blk.x - r && qx < blk.x + blk.w + r && qy > blk.y - r && qy < blk.y + blk.h + r) return;
        if (p.val) {
          const c = ctx.el('circle', { class: 'viz-node', cx: qx, cy: qy, r: r * 1.05 }, dg);
          c.style.stroke = 'var(--ink-ramp-1)';
        } else {
          const c = ctx.el('circle', { class: 'viz-core', cx: qx, cy: qy, r: r * 0.9 }, dg);
          c.style.fill = 'var(--ink-ramp-3)'; c.style.fillOpacity = '1';
        }
      });

      // 머리: 이름(크게) + 꼬리표(차수 · 영어). 강조 칸이 아니면 검증 오차 값: 자리가 되면 이름 줄 오른쪽에 크게, 아니면 둘째 줄 오른쪽에 작게
      const errTxt = ctx.fmt(f.err, { unit, digits: 1 });
      const errName = d.errText || '검증 오차';
      const nameW = ctx.measure(f.label, { size: nameS, cls: 'viz-label', weight: isF ? 700 : 600 });
      const y1st = nameS * 0.62, y2nd = nameS * 1.3 + tagS * 0.75;
      let vW = 0, line2R = 0;
      if (!isF) {
        const bigW = ctx.measure(errTxt, { size: nameS, cls: 'viz-value' });
        const enW = ctx.measure(errName, { size: tagS, cls: 'viz-tick' });
        if (nameW + bigW + fs <= pw && bigW <= pw * 0.45) {
          ctx.text(lateG, errTxt, { x: xR, y: y1st, size: nameS, cls: 'viz-value', anchor: 'end', keep: false });
          vW = bigW + fs * 0.6;
          ctx.text(lateG, errName, { x: xR, y: y2nd, size: tagS, cls: 'viz-tick', anchor: 'end', maxW: pw * 0.5, keep: false });
          line2R = Math.min(enW, pw * 0.5) + fs * 0.8;
        } else {
          const both = `${errName} ${errTxt}`;
          const s2 = ctx.measure(both, { size: tagS, cls: 'viz-value' }) <= pw * 0.62 ? both : errTxt;
          const t2 = ctx.text(lateG, s2, { x: xR, y: y2nd, size: tagS, cls: 'viz-value', anchor: 'end', maxW: pw * 0.62, keep: false });
          line2R = t2.vizW + fs * 0.6;
        }
      }
      // 강조 칸: 받침 안에서 이름이 빠졌으면 머리 둘째 줄 오른쪽에 이름(· 딸린 글)을 작게
      if (isF && num && num.g) {
        const inName = num.g.textContent || '';
        const want = [errName, d.errSub].filter((x) => x && inName.indexOf(x) < 0);
        if (want.length) {
          const full = want.join(' · ');
          const s2 = ctx.measure(full, { size: tagS, cls: 'viz-tick' }) <= pw * 0.62 ? full : want[0];
          const t2 = ctx.text(lateG, s2, { x: xR, y: y2nd, size: tagS, cls: 'viz-label is-focus', anchor: 'end', maxW: pw * 0.62, keep: false });
          line2R = t2.vizW + fs * 0.6;
        }
      }
      ctx.text(lateG, f.label, { x: xL, y: y1st, size: nameS, cls: isF ? 'viz-label is-focus' : 'viz-label', weight: isF ? 700 : 600, maxW: Math.max(fs * 2, pw - vW), keep: false });
      const deg = Math.round(f.degree);
      const tag = [`${deg}차식`, f.en].filter(Boolean).join(' · ');
      if (pw - line2R > fs * 3) ctx.text(lateG, tag, { x: xL, y: y2nd, size: tagS, cls: 'viz-tick', maxW: pw - line2R, keep: false });
    });

    // 아래 줄: 점 범례(왼쪽), 가로 축 이름(오른쪽)
    const fy = bot0 + footH * 0.55;
    let lx = 0;
    const leg = (val, txt) => {
      const c = ctx.el('circle', { class: val ? 'viz-node' : 'viz-core', cx: lx + r, cy: fy, r: val ? r * 1.05 : r * 0.9 }, lateG);
      if (val) c.style.stroke = 'var(--ink-ramp-1)'; else { c.style.fill = 'var(--ink-ramp-3)'; c.style.fillOpacity = '1'; }
      late.push(c);
      const t = ctx.text(lateG, txt, { x: lx + r * 2 + fs * 0.45, y: fy, size: fs, cls: 'viz-label', maxW: W * 0.4, keep: false });
      late.push(t);
      lx += r * 2 + fs * 0.45 + t.vizW + fs * 1.3;
    };
    leg(false, d.trainText || '맞출 때 쓴 점');
    if (va.length) leg(true, d.valText || '처음 보는 점(검증)');
    if (d.xLabel) {
      const xw = ctx.measure(d.xLabel, { size: fs, cls: 'viz-tick' });
      if (lx + xw < W) late.push(ctx.text(lateG, `${d.xLabel} →`, { x: W, y: fy, size: fs, cls: 'viz-tick', anchor: 'end', maxW: W - lx, keep: false }));
    }

    // 등장(가볍게): 칸 → 곡선·점 → 숫자 → 글자. 모두 옅어지며 나타남
    ctx.enter(boxes, { kind: 'fade', delay: 40, duration: 260 });
    ctx.enter(dots, { kind: 'fade', delay: 120, duration: 240 });
    ctx.enter(face, { kind: 'fade', delay: 300, dy: 6, duration: 260 });
    ctx.enter(lateG, { kind: 'fade', delay: 100, duration: 240 });
  }
});
