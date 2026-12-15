/* 성적표(영역 × 지표): 지표마다 한 줄. 영역 | 지표 | 실적 | 목표 | 달성률(막대 + %) | 상태(모양 + 글) | 추이.
   목표에서 가장 먼 한 줄(또는 focus)을 키우고 그 줄의 실적·목표 칸을 강조 면 하나로 합쳐 실적과 목표 대비를 넣음. 킷 v1.3
   줄은 칠한 띠 없이 1px 가는 줄과 여백으로 나눔, 달성률은 가는 캡슐, 추이 열 폭 상한 f*8.5. 숫자 열은 오른쪽 정렬, 자릿수를 채워 씀(digits). 상태는 색 + 모양(● ▲ ◆) + 글.
   좁은 칸: 줄을 빼지 않고 글자·줄 높이부터 줄임 → 그래도 폭이 모자라면 열을 추이 → 영역 → 목표 순으로 덜어 냄
   → 화면 11.5px 하한에서도 높이가 모자랄 때만 뒤쪽 줄을 빼고 「외 n개」 */
VIZ.define({
  schema: { rows: { min: 1, max: 14, row: { metric: 'text', actual: 'num', target: 'num?', unit: 'text?', series: 'list?', status: 'text?', area: 'text?', better: 'text?', digits: 'num?' } } },
  fields: { headers: 'any?', digits: 'num?', warnAt: 'num?', statusText: 'any?', rateDigits: 'num?', span: 'text?' },
  draw(ctx, d) {
    const { W, H } = ctx;
    const ok = (v) => typeof v === 'number' && isFinite(v);
    const dig = (v) => (ok(v) && v >= 0 ? Math.min(3, Math.round(v)) : null);
    const allDig = dig(d.digits);
    const warnAt = ok(d.warnAt) ? d.warnAt : 90;
    const rDig = dig(d.rateDigits) === null ? 1 : dig(d.rateDigits);
    const NUM = (v, dg) => (v < 0 ? '−' : '') + Math.abs(v).toLocaleString('ko-KR', { minimumFractionDigits: dg, maximumFractionDigits: dg });

    // 상태: 데이터 글(정상·주의·미달, good·warn·bad 등)이 앞서고, 없으면 달성률로 셈
    const KEYS = {
      good: ['good', 'green', 'g', 'ok', 'on', '정상', '달성', '양호'],
      warn: ['warn', 'amber', 'yellow', 'a', 'risk', '주의', '경고'],
      bad: ['bad', 'red', 'r', 'miss', 'off', '미달', '위험', '부진']
    };
    const norm = (s) => {
      if (typeof s !== 'string') return null;
      const k = s.trim().toLowerCase();
      for (const t of ['good', 'warn', 'bad']) if (KEYS[t].indexOf(k) >= 0) return t;
      return null;
    };
    const stIn = d.statusText && typeof d.statusText === 'object' && !Array.isArray(d.statusText) ? d.statusText : {};
    const ST = { good: '정상', warn: '주의', bad: '미달' };
    Object.keys(ST).forEach((k) => { if (typeof stIn[k] === 'string' && stIn[k]) ST[k] = stIn[k]; });

    let rows = d.rows.map((r) => {
      const up = r.better !== 'down';
      const a = r.actual, t = ok(r.target) ? r.target : undefined;
      let rate = null;
      if (t !== undefined) {
        if (up && t > 0 && a >= 0) rate = (a / t) * 100;
        else if (!up && t > 0 && a > 0) rate = (t / a) * 100;
      }
      const st = norm(r.status) || (rate !== null ? (rate >= 100 ? 'good' : rate >= warnAt ? 'warn' : 'bad')
        : t !== undefined ? ((up ? a >= t : a <= t) ? 'good' : 'bad') : null);
      const own = dig(r.digits);
      const auto = Number.isInteger(a) && (t === undefined || Number.isInteger(t)) ? 0 : 1;
      const series = Array.isArray(r.series) ? r.series.filter(ok) : [];
      return {
        metric: r.metric, area: typeof r.area === 'string' ? r.area : '', a, t, up, rate, st, series,
        unit: typeof r.unit === 'string' ? r.unit : (typeof d.unit === 'string' ? d.unit : ''),
        dg: own !== null ? own : allDig !== null ? allDig : auto
      };
    });
    if (!rows.length) return ctx.empty('값이 없음');
    let more = (ctx.more && ctx.more.rows) || 0;

    // 강조 줄: focus(지표 이름·번호) → 달성률이 가장 낮은 미달 줄 → 가장 낮은 주의 줄
    let fi = ctx.focus(rows, undefined, { name: 'metric', by: 'rate', fallback: 'none' });
    if (fi < 0) {
      for (const want of ['bad', 'warn']) {
        let best = -1;
        rows.forEach((r, i) => {
          if (r.st !== want) return;
          const v = r.rate === null ? -Infinity : r.rate;
          if (best < 0 || v < (rows[best].rate === null ? -Infinity : rows[best].rate)) best = i;
        });
        if (best >= 0) { fi = best; break; }
      }
    }

    // 머리 글: headers 목록(열 순서) 또는 객체(열 이름). 빈 글이면 그 칸을 비움
    const KEY = ['area', 'metric', 'actual', 'target', 'rate', 'status', 'trend'];
    const HD = { area: '영역', metric: '지표', actual: '실적', target: '목표', rate: '달성률', status: '상태', trend: d.span || '추이' };
    if (Array.isArray(d.headers)) d.headers.forEach((v, i) => { if (KEY[i] && v !== undefined && v !== null) HD[KEY[i]] = String(v); });
    else if (d.headers && typeof d.headers === 'object') KEY.forEach((k) => { const v = d.headers[k]; if (v !== undefined && v !== null) HD[k] = String(v); });

    const hasArea = rows.some((r) => r.area);
    const hasTrend = rows.some((r) => r.series.length > 1);
    const hasTarget = rows.some((r) => r.t !== undefined);
    const sc = ctx.scale || 1;
    const lo = Math.max(ctx.embed ? 12 : 14, Math.ceil(11.5 / sc));  // 1280 판은 14px, 끼워 쓰기 칸은 화면 11.5px 하한(그리는 좌표)
    const fs0 = ctx.fs(17);
    const floorF = Math.max(14, Math.ceil(13 / sc));
    const sizes = [], sizesX = [];
    for (let s = fs0; s >= Math.min(fs0, floorF); s -= 1) sizes.push(s);
    for (let s = Math.min(fs0, floorF) - 1; s >= lo; s -= 1) sizesX.push(s);
    const sz = (f, k) => Math.max(lo, Math.round(f * k));
    const M = (s, size, cls) => ctx.measure(s, { size, cls });

    const tgtText = (r) => (r.t === undefined ? '' : NUM(r.t, r.dg));
    const rateText = (r) => (r.rate === null ? '–' : r.rate >= 1000 ? '999%+' : NUM(r.rate, rDig) + '%');

    // 열 폭: 글자 크기 f, 덜어 낸 열 drop. 들어가면 열 자리, 아니면 null
    const cols = (f, drop, force, tight) => {
      const pad = tight ? Math.max(5, f * 0.4) : Math.max(6, f * 0.55);
      const vS = f, uS = sz(f, 0.8), tS = sz(f, 0.92);
      const unitCap = f * 3.2;
      const C = { pad, vS, uS, tS, show: {} };
      KEY.forEach((k) => { C.show[k] = !drop.includes(k); });
      if (!hasArea) C.show.area = false;
      if (!hasTrend) C.show.trend = false;
      if (!hasTarget) C.show.target = false;
      const w = {};
      w.area = C.show.area ? Math.min(Math.max(...rows.map((r) => M(r.area, f, 'sc-area')), M(HD.area, sz(f, 0.86), 'viz-tick')) + pad * 2, W * 0.16) : 0;
      const nameWant = Math.max(...rows.map((r) => M(r.metric, f, 'viz-label')), M(HD.metric, sz(f, 0.86), 'viz-tick')) + pad * 2;
      w.metric = Math.min(nameWant, W * 0.3);
      C.aNum = Math.max(...rows.map((r) => M(NUM(r.a, r.dg), vS, 'sc-val')));
      C.aUnit = Math.min(unitCap, Math.max(0, ...rows.map((r) => M(r.unit, uS, 'sc-unit'))));
      w.actual = pad * 2 + C.aNum + (C.aUnit ? C.aUnit + f * 0.2 : 0);
      w.actual = Math.max(w.actual, M(HD.actual, sz(f, 0.86), 'viz-tick') + pad * 2);
      if (C.show.target) {
        C.tNum = Math.max(...rows.map((r) => M(tgtText(r), tS, 'sc-tgt')));
        C.tSfx = Math.min(unitCap + f * 2.4, Math.max(0, ...rows.map((r) => M(r.unit + (r.up ? '' : ' 이하'), uS, 'sc-tgt'))));
        w.target = Math.max(pad * 2 + C.tNum + (C.tSfx ? C.tSfx + f * 0.2 : 0), M(HD.target, sz(f, 0.86), 'viz-tick') + pad * 2);
      } else w.target = 0;
      C.rText = Math.max(M('100.0%', tS, 'sc-rate'), ...rows.map((r) => M(rateText(r), tS, 'sc-rate')));
      const barMin = tight ? f * 1.3 : f * 2;
      w.rate = pad * 2 + barMin + f * 0.6 + C.rText;
      C.mk = Math.max(8, f * 0.62);
      w.status = pad * 2 + C.mk + f * 0.7 + Math.max(...['good', 'warn', 'bad'].map((k) => M(ST[k], sz(f, 0.92), 'sc-txt')), M(HD.status, sz(f, 0.86), 'viz-tick'));
      const trendMin = C.show.trend ? f * 4.6 : 0;
      let fixed = w.area + w.metric + w.actual + w.target + w.rate + w.status;
      let rest = W - fixed - trendMin;
      if (rest < 0 && force) {  // 마지막 수단: 지표 이름 칸을 줄여 말줄임
        w.metric = Math.max(f * 3.2, w.metric + rest);
        fixed = w.area + w.metric + w.actual + w.target + w.rate + w.status;
        rest = W - fixed - trendMin;
      }
      if (rest < 0 && !force) return null;
      // 남는 폭: 달성률 막대를 f*6까지 늘리고, 나머지는 추이(없으면 지표 이름 칸)
      const barAdd = Math.min(Math.max(0, rest), f * 3.6);
      w.rate += barAdd; rest -= barAdd;
      C.bar = barMin + barAdd;
      // 추이 열은 f*8.5까지만. 넘는 폭은 열 사이 여백으로 고르게 나눔(넓은 칸에서 추이만 길어지지 않게)
      if (C.show.trend) {
        const tAdd = Math.min(Math.max(0, rest), f * 8.5 - trendMin);
        w.trend = trendMin + Math.max(0, tAdd); rest -= Math.max(0, tAdd);
      } else w.trend = 0;
      if (rest > 0) {
        const ks = KEY.filter((k) => w[k] > 0);
        ks.forEach((k) => { w[k] += rest / ks.length; });
      }
      let x = 0;
      C.x = {};
      KEY.forEach((k) => { C.x[k] = x; x += w[k]; });
      C.w = w;
      return C;
    };

    // 줄 높이: tall(넉넉한 줄 + 강조 줄 큼) → mid(줄은 최소, 강조 줄이 남은 높이) → flat(모두 같은 높이)
    const groupsOf = (list) => list.reduce((n, r, i) => n + (i > 0 && hasArea && r.area !== list[i - 1].area ? 1 : 0), 0);
    const plan = (f, tier, list, fIdx, moreN) => {
      const n = list.length, hf = sz(f, 0.86);
      const headH = hf * 2.1;
      const g = ctx.clamp(H * 0.01, 2, 5);
      const gN = groupsOf(list), gG = gN ? Math.max(g * 2, f * 0.55) : g;
      const moreH = moreN > 0 ? f * 1.7 : 0;
      const A = H - headH - moreH - g * Math.max(0, n - 1 - gN) - gG * gN;
      const cap = f * 2.6;
      let rh, fh;
      if (fIdx < 0 || n === 1) {
        rh = Math.min(cap * (n === 1 ? 2 : 1), A / n); fh = rh;
        if (rh < (tier === 'flat' ? f * 1.25 : f * 1.35)) return null;
        if (fIdx >= 0 && n === 1) fh = Math.min(A, Math.max(rh, f * 4));
      } else if (tier === 'tall') {
        const want = ctx.clamp(A * 0.3, f * 3.4, f * 6);
        rh = Math.min(cap, (A - want) / (n - 1));
        if (rh < f * 1.75) return null;
        fh = Math.min(A - rh * (n - 1), Math.max(f * 6.5, A * 0.4));
      } else if (tier === 'mid') {
        rh = f * 1.35;
        fh = Math.min(A - rh * (n - 1), f * 6.5);
        if (fh < f * 2.4) return null;
      } else {
        rh = A / n;
        if (rh < f * 1.25) return null;
        rh = Math.min(rh, cap); fh = rh;
      }
      const used = headH + moreH + rh * (n - 1) + (fIdx >= 0 ? fh : rh) + g * Math.max(0, n - 1 - gN) + gG * gN;
      return { f, hf, headH, g, gG, rh, fh, moreH, used, tier };
    };

    const DROPS = [[], ['trend'], ['trend', 'area'], ['trend', 'area', 'target']];
    let L = null, C = null;
    search:
    // 열을 덜기 전에 칸 안 여백과 막대를 좁힌 판(tight)을 먼저 해 봄
    for (const [drop, tight] of DROPS.flatMap((dr) => [[dr, false], [dr, true]])) {
      for (const tier of ['tall', 'mid', 'flat']) {
        for (const f of tier === 'flat' ? sizes.concat(sizesX) : sizes) {
          const p = plan(f, tier, rows, fi, more);
          if (!p) continue;
          const c = cols(f, drop, false, tight);
          if (!c) continue;
          L = p; C = c;
          break search;
        }
      }
    }
    // 마지막 수단: 가장 작은 글자에서 뒤쪽 줄을 빼며(강조 줄은 남김) 「외 n개」
    if (!L) {
      const fMin = sizesX.length ? sizesX[sizesX.length - 1] : sizes[sizes.length - 1];
      L = plan(fMin, 'flat', rows, fi, more);
      while (!L && rows.length > 1) {
        let k = rows.length - 1;
        if (k === fi) k -= 1;
        rows.splice(k, 1);
        if (k < fi) fi -= 1;
        more += 1;
        L = plan(fMin, 'flat', rows, fi, more);
      }
      if (!L) L = { f: fMin, hf: fMin, headH: fMin * 2, g: 2, gG: 2, rh: Math.max(fMin * 1.2, H - fMin * 2), fh: Math.max(fMin * 1.2, H - fMin * 2), moreH: 0, used: H, tier: 'flat' };
      C = null;
      for (const drop of DROPS) { C = cols(L.f, drop, false, true); if (C) break; }
      if (!C) C = cols(L.f, DROPS[DROPS.length - 1], true, true);
    }

    const { f, hf, headH, g, gG, rh, fh, moreH } = L;
    const { pad, vS, uS, tS, show, x: X, w: Wd } = C;
    const rad = parseFloat(ctx.css('--mark-radius')) || 0;
    const yTop = Math.max(0, (H - L.used) / 2);
    const hy = yTop + headH * 0.55;
    const head = [], bands = [], bars = [], lines = [], late = [];

    // 머리 줄: 글 열은 왼쪽, 숫자 열은 오른쪽 끝에 맞춤
    const headAt = (k, anchor) => {
      if (!show[k] || !HD[k]) return;
      const x = anchor === 'end' ? X[k] + Wd[k] - pad : X[k] + pad;
      head.push(ctx.text(ctx.svg, HD[k], { x, y: hy, size: hf, cls: 'viz-tick', anchor, maxW: Wd[k] - pad * (k === 'area' ? 1 : 2) }));
    };
    headAt('area', 'start'); headAt('metric', 'start'); headAt('actual', 'end'); headAt('target', 'end');
    if (show.trend && d.span && HD.trend === d.span && M(HD.trend, hf, 'viz-tick') > Wd.trend - pad * 2) HD.trend = '추이';
    headAt('rate', 'end'); headAt('status', 'start'); headAt('trend', 'start');

    // 달성률 막대 눈금: 0부터 max(110, 가장 큰 달성률, 150 상한)
    const rMax = Math.min(150, Math.max(110, ...rows.map((r) => (r.rate === null ? 0 : r.rate))));
    const rowX0 = show.area ? X.metric : 0;
    let y = yTop + headH;
    bands.push(ctx.el('line', { class: 'viz-hair', x1: 0, x2: W, y1: y - g / 2, y2: y - g / 2 }));
    let face = null, num = null, gStart = y, gFirstH = rh;
    const areaBands = [];
    rows.forEach((r, i) => {
      const isF = i === fi, h = isF ? fh : rh;
      if (i > 0 && hasArea && r.area !== rows[i - 1].area) { y += gG - g; }
      const y0 = y, yc = y0 + h / 2;
      const first = i === 0 || r.area !== rows[i - 1].area, last = i === rows.length - 1 || r.area !== rows[i + 1].area;
      if (first) { gStart = y0; gFirstH = h; }
      // 줄 나눔: 칠한 띠 없이 1px 가는 줄. 영역이 바뀌는 곳은 판 왼쪽 끝부터, 영역 안은 지표 열부터. 강조 줄 위아래는 여백
      if (i > 0 && !isF && i - 1 !== fi) {
        const yy = y0 - (first && hasArea ? (gG - g) / 2 + g / 2 : g / 2);
        bands.push(ctx.el('line', { class: 'viz-hair', x1: first ? 0 : rowX0, x2: W, y1: yy, y2: yy }));
      } else if (i > 0 && first && hasArea) {
        const yy = y0 - (gG - g) / 2 - g / 2;
        bands.push(ctx.el('line', { class: 'viz-hair', x1: 0, x2: W, y1: yy, y2: yy }));
      }
      // 영역 이름: 무리 첫 줄 높이에 굵은 글자만
      if (show.area && last) {
        const gh = y0 + h - gStart;
        late.push(ctx.text(ctx.svg, r.area, { x: 0, y: gStart + Math.min(gFirstH, gh) / 2, size: f, cls: 'sc-area', maxW: Wd.area - g - pad * 0.6 }));
      }
      // 지표 이름: 강조 줄은 키우되, 한 줄이면 칸 폭에 맞춰 줄이고(줄 글자 크기까지) 높은 줄은 두 줄까지
      const nmW = Wd.metric - pad * 1.5;
      let nmS = isF ? Math.max(f, Math.min(Math.round(f * 1.18), Math.floor(h * 0.42))) : f;
      const nmL = isF && h >= nmS * 2.8 ? 2 : 1;
      if (nmL === 1) while (nmS > f && M(r.metric, nmS, 'viz-label is-focus') > nmW) nmS -= 1;
      late.push(ctx.text(ctx.svg, r.metric, { x: X.metric + pad, y: yc, size: nmS, cls: 'viz-label' + (isF ? ' is-focus' : ''), maxW: nmW, lines: nmL }));

      // 실적·목표
      const aR = X.actual + Wd.actual - pad - (C.aUnit ? C.aUnit + f * 0.2 : 0);
      if (isF) {
        const fw = Wd.actual + (show.target ? Wd.target : 0);
        const box = { x: X.actual, y: y0, w: fw, h };
        face = ctx.focusFill(ctx.svg, { x: box.x, y: box.y, w: box.w, h: box.h, r: Math.min(rad * 2, h / 3) }, { dir: 'y' });
        const gap = r.t === undefined ? null : Math.abs(r.a - r.t);
        const gu = r.unit === '%' ? '%p' : r.unit;
        const miss = r.t !== undefined && (r.up ? r.a < r.t : r.a > r.t);
        const sub = r.t === undefined ? undefined
          : `목표 ${tgtText(r)}${r.unit}${r.up ? '' : ' 이하'}, ${NUM(gap, r.dg)}${gu} ${miss ? (r.up ? '모자람' : '넘음') : '여유'}`;
        const base = { box, value: NUM(r.a, r.dg), unit: r.unit, on: face, out: 'none', align: 'bl', max: Math.max(f * 2, h * 0.8) };
        // ① 합친 면 전체에 실적 + 목표 대비 글
        num = ctx.numberIn(ctx.svg, { ...base, sub, min: Math.round(f * (h >= f * 3.4 ? 1.5 : 1.25)) });
        if (num.g && sub && num.dropped.indexOf('sub') >= 0) { num.g.remove(); num = { g: null }; }
        // ①이 숫자를 면 높이 절반보다 작게 넣었으면(딸린 글이 옆으로 붙어 숫자가 눌림) ②도 해 보고 큰 쪽을 씀
        const n1 = num.g && num.size < h * 0.5 ? num : null;
        let used2 = false;
        // ② 목표 대비 글이 안 들어가면: 실적은 실적 칸 몫의 면에, 목표는 다른 줄과 같은 자리(면 위 글자색)에
        if ((!num.g || n1) && show.target && r.t !== undefined) {
          num = ctx.numberIn(ctx.svg, { ...base, box: { x: box.x, y: box.y, w: Wd.actual, h }, min: Math.round(f * 1.1), max: Math.max(f * 1.6, h * 0.8) });
          used2 = !!num.g;
          if (n1) {
            if (num.g && num.size > n1.size * 1.15) n1.g.remove();
            else { if (num.g) num.g.remove(); num = n1; used2 = false; }
          }
        }
        if (used2) {
          if (num.g) {
            const tR = X.target + Wd.target - pad - (C.tSfx ? C.tSfx + f * 0.2 : 0);
            const sfx = r.unit + (r.up ? '' : ' 이하');
            const two = h >= tS * 2.9;
            const ty = two ? yc - tS * 0.62 : yc;
            ctx.text(num.g, tgtText(r), { x: tR, y: ty, size: tS, cls: 'viz-in-label ' + ctx.onClass(face, tR, ty), anchor: 'end', keep: false });
            if (sfx) ctx.text(num.g, sfx, { x: tR + f * 0.2, y: ty, size: uS, cls: 'viz-in-label ' + ctx.onClass(face, tR, ty), maxW: C.tSfx, keep: false });
            if (two) ctx.text(num.g, `${NUM(gap, r.dg)}${gu} ${miss ? (r.up ? '모자람' : '넘음') : '여유'}`, { x: X.target + Wd.target - pad, y: yc + tS * 0.68, size: uS, cls: 'viz-in-sub ' + ctx.onClass(face, tR, yc), anchor: 'end', maxW: Wd.target - pad * 2, keep: false });
          }
        }
        if (!num.g) {
          // ③ 낮은 면: 줄 글자 크기에 맞춘 값과 목표 대비 글
          const gx = ctx.el('g');
          const vs = Math.max(lo, Math.min(Math.round(f * 1.2), Math.floor(h * 0.72)));
          const vt = ctx.text(gx, NUM(r.a, r.dg) + r.unit, { x: box.x + pad, y: yc, size: vs, cls: 'viz-in-value ' + ctx.onClass(face, box.x + pad, yc), maxW: box.w - pad * 2, keep: false });
          const left = box.w - pad * 3 - vt.vizW;
          if (sub && M(sub, sz(f, 0.86), 'viz-in-sub') <= left) ctx.text(gx, sub, { x: box.x + pad * 2 + vt.vizW, y: yc, size: sz(f, 0.86), cls: 'viz-in-sub ' + ctx.onClass(face, box.x + box.w - pad, yc), maxW: left, keep: false });
          num = { g: gx };
        }
      } else {
        late.push(ctx.text(ctx.svg, NUM(r.a, r.dg), { x: aR, y: yc, size: vS, cls: 'sc-val', anchor: 'end', keep: false }));
        if (r.unit) late.push(ctx.text(ctx.svg, r.unit, { x: aR + f * 0.2, y: yc, size: uS, cls: 'sc-unit', maxW: C.aUnit, keep: false }));
        if (show.target && r.t !== undefined) {
          const tR = X.target + Wd.target - pad - (C.tSfx ? C.tSfx + f * 0.2 : 0);
          late.push(ctx.text(ctx.svg, tgtText(r), { x: tR, y: yc, size: tS, cls: 'sc-tgt', anchor: 'end', keep: false }));
          const sfx = r.unit + (r.up ? '' : ' 이하');
          if (sfx) late.push(ctx.text(ctx.svg, sfx, { x: tR + f * 0.2, y: yc, size: uS, cls: 'sc-tgt', maxW: C.tSfx, keep: false }));
        }
      }

      // 달성률: 막대 + 100% 눈금 + 글
      const bx0 = X.rate + pad, bw = C.bar;
      // 달성률: 1px 바탕 줄 위 가는 캡슐(3-5px). 강조 줄만 짙은 잉크
      const bh = ctx.clamp(f * 0.26, 3, 5);
      bars.push(ctx.el('line', { class: 'viz-hair', x1: bx0, x2: bx0 + bw, y1: yc, y2: yc }));
      if (r.rate !== null && r.rate > 0) {
        bars.push(ctx.el('rect', { class: 'sc-bar' + (isF ? ' is-focus' : ''), x: bx0, y: yc - bh / 2, width: bw * Math.min(1, r.rate / rMax), height: bh, rx: bh / 2 }));
      }
      const tx = bx0 + bw * (100 / rMax);
      late.push(ctx.el('line', { class: 'sc-tick', x1: tx, x2: tx, y1: yc - bh * 1.15, y2: yc + bh * 1.15 }));
      late.push(ctx.text(ctx.svg, rateText(r), { x: X.rate + Wd.rate - pad, y: yc, size: tS, cls: 'sc-rate' + (isF ? ' is-focus' : ''), anchor: 'end', keep: false }));

      // 상태: 모양 + 글(색만으로 가르지 않음)
      const sg = ctx.el('g', { class: 'sc-st' + (r.st ? ' is-' + r.st : '') });
      const mx = X.status + pad + C.mk / 2, m = C.mk;
      if (r.st === 'good') ctx.el('circle', { class: 'sc-mk', cx: mx, cy: yc, r: m / 2 }, sg);
      else if (r.st === 'warn') ctx.el('path', { class: 'sc-mk', d: `M${mx} ${yc - m * 0.58}L${mx + m * 0.6} ${yc + m * 0.46}H${mx - m * 0.6}Z` }, sg);
      else if (r.st === 'bad') ctx.el('path', { class: 'sc-mk', d: `M${mx} ${yc - m * 0.62}L${mx + m * 0.62} ${yc}L${mx} ${yc + m * 0.62}L${mx - m * 0.62} ${yc}Z` }, sg);
      ctx.text(sg, r.st ? ST[r.st] : '–', { x: X.status + pad + m + f * 0.4, y: yc, size: sz(f, 0.92), cls: 'sc-txt', maxW: Wd.status - pad * 2 - m - f * 0.4, keep: false });
      late.push(sg);

      // 추이: 흐름 선 + 목표 점선 + 끝 점
      if (show.trend && r.series.length > 1) {
        const t0 = X.trend + pad, t1 = X.trend + Wd.trend - pad;
        const pv = h * (isF ? 0.2 : 0.18);
        const dom = ctx.extent(r.t !== undefined ? r.series.concat([r.t]) : r.series);
        const sy = ctx.linear(dom, [y0 + h - pv, y0 + pv]);
        const xs = ctx.point(r.series.length, [t0, t1]);
        const P = r.series.map((v, j) => [xs(j), sy(v)]);
        if (r.t !== undefined) late.push(ctx.el('line', { class: 'viz-ref', x1: t0, x2: t1, y1: sy(r.t), y2: sy(r.t) }));
        lines.push(ctx.el('polyline', { class: 'sc-spark' + (isF ? ' is-focus' : ''), points: P.map((q) => q.join(',')).join(' ') }));
        const lp = P[P.length - 1];
        late.push(ctx.el('circle', { class: 'sc-end' + (isF ? ' is-focus' : ''), cx: lp[0], cy: lp[1], r: isF ? 4 : 3 }));
      }
      y = y0 + h + g;
    });

    // 줄 수 상한을 넘었거나 칸이 모자라 뺀 줄
    if (more > 0) late.push(ctx.text(ctx.svg, '외 ' + more + '개', { x: rowX0 + pad, y: y - g + moreH / 2, size: sz(f, 0.92), cls: 'sc-more' }));

    ctx.enter(areaBands.concat(bands), { kind: 'grow', delay: 0, stagger: 30, duration: 450 });
    const t0 = face ? ctx.enter(face, { kind: 'fade', delay: 250, duration: 500 }) : 0;
    ctx.enter(num && num.g, { kind: 'fade', delay: t0, duration: 450 });
    ctx.enter(bars, { kind: 'grow', delay: 300, stagger: 25, duration: 600 });
    const t1 = ctx.enter(lines, { kind: 'draw', delay: 350, stagger: 50, duration: 800 });
    ctx.enter(late.concat(head), { kind: 'fade', delay: Math.max(t0, t1) * 0.6, duration: 400 });
  }
});
