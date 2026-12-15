/* 도링 카토그램: 지역마다 실제 위치 근처에 원, 원 넓이 = 값. 원끼리 겹치지 않게 정해진 횟수만큼 밀어 내고(난수 없음)
   위치 쪽으로 당겨 고정 배치. 가장 큰 원을 강조 면으로 칠해 그 안에 이름과 값, 나머지는 크기 순 명도 단계와 원 안 이름·값.
   빈 구석에 크기 보기 원(윤곽). 킷 v1.2 */
VIZ.define({
  schema: { rows: { min: 2, max: 40, row: { label: 'text', value: 'num+', lon: 'num', lat: 'num' } } },
  fields: { sub: 'text?', valueName: 'text?' },
  draw(ctx, d) {
    const { W, H } = ctx;
    if (W < 80 || H < 80) return ctx.empty('그릴 자리가 너무 좁음');
    const rows = d.rows.map((r, i) => ({ label: r.label, v: r.value, lon: r.lon, lat: r.lat, i }));
    const fi = ctx.focus(rows, undefined, { by: 'v' });
    const vmax = Math.max(0, ...rows.map((r) => r.v));
    if (!(vmax > 0)) return ctx.empty('값이 모두 0');
    const unit = d.unit ? String(d.unit) : '';
    const ls = ctx.fs(15);

    // 1) 배치(가장 큰 원 반지름 = 1 단위). 위도·경도를 평면으로(경도에 cos 위도), 판 비율에 맞춰 가로로 조금 늘림
    const lat0 = rows.reduce((s, r) => s + r.lat, 0) / rows.length;
    const kx = Math.cos((lat0 * Math.PI) / 180);
    const gx = rows.map((r) => r.lon * kx), gy = rows.map((r) => -r.lat);
    const gw = Math.max(...gx) - Math.min(...gx) || 1, gh = Math.max(...gy) - Math.min(...gy) || 1;
    const sumA = rows.reduce((s, r) => s + r.v / vmax, 0);          // 넓이 합(π 뺌)
    const span = Math.sqrt(sumA) * 1.45;                             // 원들이 대략 차지할 크기
    const k = span / Math.max(gw, gh);
    const stretch = ctx.clamp((W / H) / Math.max(0.3, gw / gh) * 0.5, 1, 1.8);
    const mx = (Math.max(...gx) + Math.min(...gx)) / 2, my = (Math.max(...gy) + Math.min(...gy)) / 2;
    rows.forEach((r, i) => {
      r.r = Math.max(0.12, Math.sqrt(r.v / vmax));
      r.ax = (gx[i] - mx) * k * stretch; r.ay = (gy[i] - my) * k;
      r.x = r.ax; r.y = r.ay;
    });
    const gapU = 0.06;
    for (let it = 0; it < 360; it++) {
      for (let a = 0; a < rows.length; a++) {
        for (let b = a + 1; b < rows.length; b++) {
          const A = rows[a], B = rows[b];
          let dx = B.x - A.x, dy = B.y - A.y, dd = Math.hypot(dx, dy);
          if (dd < 1e-6) { dx = 0.01 * (b - a); dy = 0.013; dd = Math.hypot(dx, dy); }
          const over = A.r + B.r + gapU - dd;
          if (over > 0) {
            const wA = B.r / (A.r + B.r), wB = A.r / (A.r + B.r);   // 작은 원이 더 많이 움직임
            A.x -= (dx / dd) * over * wA; A.y -= (dy / dd) * over * wA;
            B.x += (dx / dd) * over * wB; B.y += (dy / dd) * over * wB;
          }
        }
      }
      if (it < 300) rows.forEach((r) => { r.x += (r.ax - r.x) * 0.03; r.y += (r.ay - r.y) * 0.03; });
    }

    // 2) 판에 맞춤: 오른쪽 아래에 크기 보기 자리를 두고 남은 자리에 원 묶음을 가득
    const bx0 = Math.min(...rows.map((r) => r.x - r.r)), bx1 = Math.max(...rows.map((r) => r.x + r.r));
    const by0 = Math.min(...rows.map((r) => r.y - r.r)), by1 = Math.max(...rows.map((r) => r.y + r.r));
    const legW = ctx.narrow ? 0 : Math.min(W * 0.2, 220);
    const availW = W - legW;
    const s = Math.min(availW / (bx1 - bx0), H / (by1 - by0));
    const ox = (availW - (bx1 - bx0) * s) / 2 - bx0 * s + (ctx.narrow ? 0 : legW * 0.25), oy = (H - (by1 - by0) * s) / 2 - by0 * s;
    rows.forEach((r) => { r.cx = ox + r.x * s; r.cy = oy + r.y * s; r.R = r.r * s; });

    // 글자 자리 장부
    const placed = [];
    const hit = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
    const boxHitsCircle = (bx, c) => {
      const nx = ctx.clamp(c.cx, bx.x, bx.x + bx.w), ny = ctx.clamp(c.cy, bx.y, bx.y + bx.h);
      return (nx - c.cx) ** 2 + (ny - c.cy) ** 2 < (c.R + 2) ** 2;
    };

    // 3) 원: 강조 아닌 원은 크기 순 명도 단계(큰 원이 진함)
    const order = rows.filter((r) => r.i !== fi).sort((a, b) => b.v - a.v || a.i - b.i);
    const marks = [];
    order.forEach((r, j) => {
      r.st = Math.min(4, Math.floor((j * 5) / Math.max(1, order.length)));
      marks.push(ctx.el('circle', { class: ctx.step(r.st), cx: r.cx, cy: r.cy, r: r.R }));
    });
    const F = fi >= 0 ? rows[fi] : null;
    let face = null, num = null;
    if (F) {
      const R = F.R;
      face = ctx.focusFill(ctx.svg, { d: `M${F.cx - R},${F.cy}a${R},${R} 0 1,0 ${R * 2},0a${R},${R} 0 1,0 ${-R * 2},0Z` }, { dir: 'y' });
      const sq = { x: F.cx - R * 0.8, y: F.cy - R * 0.6, w: R * 1.6, h: R * 1.2 };
      const band = { x: F.cx - R * 0.9, y: F.cy - R * 0.42, w: R * 1.8, h: R * 0.84 };
      const base = { value: F.v, unit, digits: 0, on: face, out: 'none', align: 'bl' };
      // 이름은 끝까지 지킴: 숫자를 줄여서라도 이름과 같이 넣고, 그래도 안 되면 숫자만
      const tries = [{ box: sq, label: F.label, sub: d.sub }, { box: sq, label: F.label, shrink: false }, { box: sq, label: F.label, shrink: false, min: ctx.fs(24) },
        { box: band, align: 'split', label: F.label, shrink: false }, { box: band, min: ctx.fs(20) }];
      for (const t of tries) { num = ctx.numberIn(ctx.svg, { ...base, ...t }); if (num.g) break; }
      if (!num.g) num = null;
    }

    // 4) 나머지 이름·값: 원 안(이름+값 → 이름만) → 원 옆 빈 자리(다른 원·글자와 안 겹치는 곳). 자리가 없으면 뺌
    const late = [];
    order.slice().sort((a, b) => b.R - a.R).forEach((r) => {
      const ib = { x: r.cx - r.R * 0.78, y: r.cy - r.R * 0.56, w: r.R * 1.56, h: r.R * 1.12 };
      const li = ctx.labelIn(ctx.svg, { box: ib, label: r.label, value: r.v, unit, digits: 0, step: r.st + 1, layout: 'stack', out: 'none' });
      if (li.inside && li.at === 'in') { const bb = li.g.getBBox(); placed.push({ x: bb.x, y: bb.y, w: bb.width, h: bb.height }); late.push(li.g); return; }
      li.g.remove();
      const nw = ctx.measure(r.label, { size: ls, cls: 'viz-in-label' });
      if (nw <= r.R * 1.7 && ls * 1.2 <= r.R * 1.5) {
        placed.push({ x: r.cx - nw / 2, y: r.cy - ls * 0.65, w: nw, h: ls * 1.3 });
        late.push(ctx.text(ctx.svg, r.label, { x: r.cx, y: r.cy, size: ls, cls: `viz-in-label on-s${r.st + 1}`, anchor: 'middle', keep: false }));
        return;
      }
      const name = ctx.clip(r.label, Math.min(W * 0.25, 200), { size: ls, cls: 'viz-label' });
      if (!name) return;
      const tw = ctx.measure(name, { size: ls, cls: 'viz-label' }), th = ls * 1.3, g6 = ls * 0.4;
      const spots = [
        { x: r.cx + r.R + g6, y: r.cy - th / 2 }, { x: r.cx - r.R - g6 - tw, y: r.cy - th / 2 },
        { x: r.cx - tw / 2, y: r.cy + r.R + g6 }, { x: r.cx - tw / 2, y: r.cy - r.R - g6 - th }
      ].map((p) => ({ ...p, w: tw, h: th }));
      const inPlot = (b) => b.x >= 0 && b.x + b.w <= W && b.y >= 0 && b.y + b.h <= H && !placed.some((p) => hit(p, b));
      let ok = spots.find((b) => inPlot(b) && !rows.some((c) => boxHitsCircle(b, c)));
      let halo = false;
      // 빈 자리가 없으면 이웃 원 위에 바탕색 테를 두른 이름(강조 원 위는 피함)
      if (!ok) { ok = spots.find((b) => inPlot(b) && !(F && boxHitsCircle(b, F))); halo = true; }
      if (!ok) return;
      placed.push(ok);
      const t = ctx.text(ctx.svg, name, { x: ok.x, y: ok.y + th / 2, size: ls, cls: 'viz-label', keep: false });
      if (halo) { t.style.paintOrder = 'stroke'; t.style.stroke = 'var(--bg)'; t.style.strokeWidth = '4px'; t.style.strokeLinejoin = 'round'; }
      late.push(t);
    });

    // 5) 크기 보기: 오른쪽 아래 빈 구석에 윤곽 원 둘(큰 원 값의 반쯤과 그 3분의 1쯤 되는 보기 좋은 값)
    const legend = [];
    if (legW > 0) {
      const nice = (v) => { const p = 10 ** Math.floor(Math.log10(v)); const m = v / p; return (m >= 5 ? 5 : m >= 2 ? 2 : 1) * p; };
      const vals = [nice(vmax * 0.5), nice(vmax * 0.12)].filter((v, i, a) => v > 0 && a.indexOf(v) === i);
      const rOf = (v) => Math.sqrt(v / vmax) * s;
      const RL = rOf(vals[0]), lx = W - legW + RL + ls * 0.2, ly = H - ls * 0.4;
      const clear = { x: W - legW, y: ly - RL * 2 - ls * 2.2, w: legW, h: RL * 2 + ls * 2.2 };
      if (!rows.some((c) => boxHitsCircle(clear, c)) && RL * 2 + ls * 5 < H) {
        const lg = ctx.el('g');
        vals.forEach((v) => {
          const rr = rOf(v);
          ctx.el('circle', { class: 'viz-outline', cx: lx, cy: ly - rr, r: rr }, lg);
          const ty = ly - rr * 2;
          ctx.text(lg, ctx.fmt(v, { digits: 0 }), { x: lx + RL + ls * 0.5, y: ty + ls * 0.5, size: ls, cls: 'viz-tick', keep: false });
        });
        ctx.text(lg, `원 넓이 = ${d.valueName || '값'}`, { x: W - legW, y: ly - RL * 2 - ls * 1.4, size: ls, cls: 'viz-label', maxW: legW, keep: false });
        legend.push(lg);
      }
    }

    // 등장: 원(짧은 페이드) → 강조 원 → 숫자 → 이름
    ctx.enter(marks, { kind: 'fade', delay: 60, stagger: 16, duration: 300 });
    const t1 = ctx.enter(face, { kind: 'fade', delay: 300, duration: 360 });
    ctx.enter([num && num.g].filter(Boolean), { kind: 'fade', delay: t1 - 100, duration: 320, dy: 6 });
    ctx.enter([...late, ...legend], { kind: 'fade', delay: 420, duration: 320 });
  }
});
