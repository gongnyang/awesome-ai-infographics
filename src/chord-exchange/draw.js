/* 코드 다이어그램(타원 판): 부서마다 바깥 고리 호(나간 인원), 부서 쌍마다 띠(양 끝 폭 = 각 방향 인원).
   가장 굵은 띠 한 쌍을 왼쪽·오른쪽 끝에 마주 놓아 판을 가로지르는 강조 면으로, 그 안에 쌍 합계. 양 끝 호 위에 방향별 값. 킷 v1.2 */
VIZ.define({
  schema: { rows: { min: 2, max: 10, row: { label: 'text', values: 'list' } } },
  draw(ctx, d) {
    const { W, H } = ctx;
    const fs = ctx.fs(16), fsF = ctx.fs(fs * 1.15);
    const n = d.rows.length;
    const lab = d.rows.map((r) => r.label);
    const M = d.rows.map((r, i) => lab.map((_, j) => {
      const raw = Array.isArray(r.values) ? r.values[j] : undefined, x = Number(raw);
      return i === j || raw === null || raw === undefined || raw === '' || typeof raw === 'boolean' || !Number.isFinite(x) ? 0 : Math.max(0, x);
    }));
    const outSum = M.map((r) => r.reduce((a, b) => a + b, 0));
    const total = outSum.reduce((a, b) => a + b, 0);
    if (!(total > 0)) return ctx.empty('이동 값이 모두 0');
    // 가장 굵은 쌍. 많이 보낸 쪽이 왼쪽(A)
    let fa = -1, fb = -1, best = 0;
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
      const s = M[i][j] + M[j][i];
      if (s > best) { best = s; fa = i; fb = j; }
    }
    if (M[fb][fa] > M[fa][fb]) { const t = fa; fa = fb; fb = t; }

    // 순서: A, 위쪽 무리, B, 아래쪽 무리(호 길이가 고르게 나뉘게)
    const rest = lab.map((_, k) => k).filter((k) => k !== fa && k !== fb).sort((a, b) => outSum[b] - outSum[a] || a - b);
    const upG = [], dnG = [];
    let su = 0, sd = 0;
    rest.forEach((k) => { if (su <= sd) { upG.push(k); su += outSum[k]; } else { dnG.push(k); sd += outSum[k]; } });
    upG.sort((a, b) => a - b); dnG.sort((a, b) => a - b);
    const ord = [fa, ...upG, fb, ...dnG];
    const pad = Math.min(0.06, 1.2 / n);
    const K = (2 * Math.PI - pad * n) / total;
    const span = ord.map((k) => outSum[k] * K);
    const a0 = [];
    let th = 0;
    ord.forEach((_, p) => { a0[p] = th; th += span[p] + pad; });
    const pB = 1 + upG.length;
    const cA = a0[0] + span[0] / 2, cB = a0[pB] + span[pB] / 2;
    const rot = Math.PI - (cB - cA - Math.PI) / 2 - cA;   // A 가운데는 왼쪽, B 가운데는 오른쪽에 마주 놓음
    const arcOf = (p) => [a0[p] + rot, a0[p] + rot + span[p]];
    // 부서 안 작은 호: 뒤쪽 이웃부터 차례로(띠가 덜 엇갈림)
    const sub = {};
    ord.forEach((k, p) => {
      let s = arcOf(p)[0];
      for (let t = 1; t < n; t++) {
        const j = ord[(p - t + n * 2) % n], w = M[k][j] * K;
        sub[k + '-' + j] = [s, s + w]; s += w;
      }
    });

    // 판: 가로로 넓은 타원
    const isF = (k) => k === fa || k === fb;
    const nameW = Math.max(...lab.map((s, k) => ctx.measure(s, { size: isF(k) ? fsF : fs, cls: 'viz-label is-focus' })));
    const mH = ctx.clamp(nameW + fs * 0.9, fs * 3, W * 0.16), mV = fs * 2.1;
    const ry = Math.max(30, H / 2 - mV), rx = Math.max(30, Math.min(W / 2 - mH, ry * 2.3));
    const cx = W / 2, cy = H / 2;
    const T = ctx.clamp(Math.min(rx, ry) * 0.17, fs * 2.8, fs * 3.6), g = 3;
    const ix = rx - T - g, iy = ry - T - g;
    const P = (t, ax, ay) => [cx + ax * Math.cos(t), cy + ay * Math.sin(t)];
    const f2 = (q) => q[0].toFixed(1) + ' ' + q[1].toFixed(1);
    const arcTo = (ta, tb, ax, ay) => `A${ax.toFixed(1)} ${ay.toFixed(1)} 0 ${Math.abs(tb - ta) > Math.PI ? 1 : 0} ${tb > ta ? 1 : 0} ${f2(P(tb, ax, ay))}`;
    const ringD = (t0, t1) => `M${f2(P(t0, rx, ry))}${arcTo(t0, t1, rx, ry)}L${f2(P(t1, rx - T, ry - T))}${arcTo(t1, t0, rx - T, ry - T)}Z`;
    const kq = 0.35;
    const ctl = (A, B) => [cx + kq * ((A[0] + B[0]) / 2 - cx), cy + kq * ((A[1] + B[1]) / 2 - cy)];
    const ribbon = (s, t) => {
      const S0 = P(s[0], ix, iy), S1 = P(s[1], ix, iy), T0 = P(t[0], ix, iy), T1 = P(t[1], ix, iy);
      return { d: `M${f2(S0)}${arcTo(s[0], s[1], ix, iy)}Q${f2(ctl(S1, T0))} ${f2(T0)}${arcTo(t[0], t[1], ix, iy)}Q${f2(ctl(T1, S0))} ${f2(S0)}Z`, S0, S1, T0, T1 };
    };
    const glow = ctx.theme === 'glow';

    // 나머지 띠: 작은 것부터 깔고 큰 것을 위에
    const pairs = [];
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
      const s = M[i][j] + M[j][i];
      if (s > 0 && !(isF(i) && isF(j))) pairs.push({ i, j, s });
    }
    pairs.sort((a, b) => a.s - b.s);
    const bands = pairs.map((q) => {
      const k = ctx.clamp(4 - Math.floor((q.s / best) * 5), 1, 4);
      const band = ctx.el('path', { class: ctx.step(glow ? Math.max(0, k - 2) : k), d: ribbon(sub[q.i + '-' + q.j], sub[q.j + '-' + q.i]).d, 'fill-opacity': glow ? 0.8 : 0.62 });
      band.style.stroke = 'none';
      return band;
    });

    // 바깥 고리 호
    const arcs = [];
    ord.forEach((k, p) => {
      if (span[p] <= 0.002) return;
      const [t0, t1] = arcOf(p);
      arcs.push(ctx.el('path', { class: ctx.step(isF(k) ? 0 : (glow ? 1 : 3)), d: ringD(t0, t1) }));
    });

    // 강조 띠
    const fr = ribbon(sub[fa + '-' + fb], sub[fb + '-' + fa]);
    const face = ctx.focusFill(ctx.svg, { d: fr.d }, { dir: 'x' });
    // 띠 안 가장 큰 상자: 위 가장자리(S1→T0)와 아래 가장자리(S0←T1)를 표본으로 재어 가로로 밀어 봄
    const bez = (A, C, B, t) => [(1 - t) * (1 - t) * A[0] + 2 * (1 - t) * t * C[0] + t * t * B[0], (1 - t) * (1 - t) * A[1] + 2 * (1 - t) * t * C[1] + t * t * B[1]];
    const sample = (A, B) => { const C = ctl(A, B); return Array.from({ length: 81 }, (_, i) => bez(A, C, B, i / 80)).sort((u, v) => u[0] - v[0]); };
    const topE = sample(fr.S1, fr.T0), botE = sample(fr.T1, fr.S0);
    const yAt = (pts, x) => {
      for (let i = 0; i < pts.length - 1; i++) {
        const a = pts[i], b = pts[i + 1];
        if (x >= a[0] && x <= b[0]) return b[0] - a[0] < 1e-6 ? a[1] : a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]);
      }
      return null;
    };
    const xL = Math.max(topE[0][0], botE[0][0]), xR = Math.min(topE[topE.length - 1][0], botE[botE.length - 1][0]);
    let box = null;
    if (xR - xL > fs * 4) {
      const bw = ctx.clamp((xR - xL) * 0.34, fs * 6, (xR - xL) * 0.9);
      for (let s = 0; s <= 40; s++) {
        const x = xL + (xR - xL - bw) * s / 40;
        let yt = -Infinity, yb = Infinity;
        for (let u = 0; u <= 12; u++) {
          const xx = x + bw * u / 12, a = yAt(topE, xx), b = yAt(botE, xx);
          if (a === null || b === null) { yt = Infinity; break; }
          yt = Math.max(yt, Math.min(a, b)); yb = Math.min(yb, Math.max(a, b));
        }
        const hh = yb - yt;
        if (hh > 0 && (!box || hh > box.h)) box = { x, y: yt, w: bw, h: hh };
      }
    }
    let res = null;
    const unit = typeof d.unit === 'string' ? d.unit : '';
    if (box) {
      const inset = Math.min(box.h * 0.06, 6);
      const b = { x: box.x + inset, y: box.y + inset, w: box.w - inset * 2, h: box.h - inset * 2 };
      const base = { box: b, value: best, digits: 0, unit, on: face, out: 'none' };
      res = ctx.numberIn(ctx.svg, { ...base, label: `${lab[fa]} ↔ ${lab[fb]}`, sub: `전체 이동 ${ctx.fmt(total, { unit: false, digits: 0 })}${unit} 가운데 ${Math.round(ctx.div(best * 100, total))}%` });
      if (!res.g) res = ctx.numberIn(ctx.svg, { ...base, min: ctx.fs(20) });
    }

    // 양 끝 호 위 방향별 값
    const vals = [];
    [[fa, fb], [fb, fa]].forEach(([k, j]) => {
      const v = M[k][j], s = sub[k + '-' + j];
      if (!(v > 0)) return;
      const tm = (s[0] + s[1]) / 2, c = Math.abs(Math.cos(tm));
      const q = P(tm, rx - T / 2, ry - T / 2);
      const txt = `${ctx.fmt(v, { unit: false, digits: 0 })}${unit}`;
      const arcLen = (s[1] - s[0]) * Math.min(rx, ry);
      for (const sz of [fsF, fs]) {
        const tw = ctx.measure(txt, { size: sz, cls: 'viz-in-value' });
        const ok = c > 0.6 ? tw <= T - 6 && sz * 1.2 <= Math.max(arcLen, (s[1] - s[0]) * ry) : sz * 1.2 <= T && tw <= arcLen;
        if (!ok) continue;
        vals.push(ctx.text(ctx.svg, txt, { x: q[0], y: q[1], size: sz, cls: 'viz-in-value on-s1', anchor: 'middle', keep: false }));
        break;
      }
    });

    // 부서 이름: 고리 바깥. 겹치면 뺌(강조 쌍 먼저)
    const names = [], taken = [];
    const byFocus = ord.map((k, p) => ({ k, p })).sort((a, b) => (isF(b.k) ? 1 : 0) - (isF(a.k) ? 1 : 0));
    byFocus.forEach(({ k, p }) => {
      const [t0, t1] = arcOf(p), tm = (t0 + t1) / 2;
      const c = Math.cos(tm), sn = Math.sin(tm), sz = isF(k) ? fsF : fs;
      const q = P(tm, rx + fs * 0.55, ry + fs * 0.55);
      const anchor = c > 0.35 ? 'start' : c < -0.35 ? 'end' : 'middle';
      const y = q[1] + (sn > 0.35 ? sz * 0.55 : sn < -0.35 ? -sz * 0.55 : 0);
      const room = anchor === 'start' ? W - q[0] - 2 : anchor === 'end' ? q[0] - 2 : Math.max(sz * 2, Math.min(2 * Math.min(q[0], W - q[0]) - 4, (t1 - t0) * rx + fs * 4));
      const cls = isF(k) ? 'viz-label is-focus' : 'viz-label';
      const tw = Math.min(ctx.measure(lab[k], { size: sz, cls }), room);
      if (room < sz * 1.5) return;
      const lft = anchor === 'start' ? q[0] : anchor === 'end' ? q[0] - tw : q[0] - tw / 2;
      const bb = { l: lft, r: lft + tw, t: y - sz * 0.65, b: y + sz * 0.65 };
      if (bb.t < -2 || bb.b > H + 2 || taken.some((o) => bb.l < o.r + 4 && bb.r > o.l - 4 && bb.t < o.b && bb.b > o.t)) return;
      taken.push(bb);
      names.push(ctx.text(ctx.svg, lab[k], { x: q[0], y, size: sz, cls, anchor, maxW: room, keep: false }));
    });
    const more = ctx.moreText('rows');
    if (more) names.push(ctx.text(ctx.svg, more, { x: W - 2, y: H - fs * 0.7, size: ctx.fs(14), cls: 'viz-tick', anchor: 'end', keep: false }));

    const t1 = ctx.enter(arcs, { kind: 'fade', stagger: 40, duration: 400 });
    const t2 = ctx.enter(bands, { kind: 'fade', delay: t1 * 0.5, stagger: Math.min(30, 500 / Math.max(1, bands.length)), duration: 420 });
    const t3 = ctx.enter(face, { kind: 'fade', delay: Math.max(0, t2 - 300), duration: 600 });
    ctx.enter([res && res.g, ...vals, ...names], { kind: 'fade', delay: Math.max(0, t3 - 250), duration: 420 });
  }
});
