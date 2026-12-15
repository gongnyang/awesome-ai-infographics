/* 근거 캡처 + 강조 상자: 왼쪽에 원문 쪽(capture.image, 없으면 조각이 그린 가상 논문·문서·도구 화면 모양)을 흰 종이(viz-box is-lift)로,
   글줄은 남색 잉크 단계(--ink-ramp)의 가는 줄로 그리고 근거 자리 1곳에 남색 테 상자. 상자의 위·아래 끝에서 가는 남색 선 두 줄이
   오른쪽 확대 카드(흰 면 상자)의 같은 줄로 이어짐. 카드는 확대한 표 줄: 위아래 이웃 줄은 옅은 자리 표시, 가운데 근거 줄에 이름과
   숫자 면(강조 면, 숫자가 드는 크기만) 하나. 카드 위나 아래에 읽는 법 글. bare 에서는 출처를 읽는 법 아래에. 킷 v1.4 */
VIZ.define({
  fields: { capture: 'any?', highlight: 'any?', caption: 'text?', captionLabel: 'text?' },
  draw(ctx, d) {
    const { W, H } = ctx;
    const isObj = (v) => v && typeof v === 'object' && !Array.isArray(v);
    const numOf = (v) => (typeof v === 'number' && isFinite(v) ? v
      : typeof v === 'string' && v.trim() !== '' && isFinite(Number(v)) ? Number(v) : null);
    const strOf = (v) => (typeof v === 'string' ? v.trim() : typeof v === 'number' && isFinite(v) ? String(v) : '');
    const cap = isObj(d.capture) ? d.capture : {};
    const hl = isObj(d.highlight) ? d.highlight : {};
    const rad = parseFloat(ctx.css('--mark-radius')) || 0;

    // 쪽 종류: paper(논문 쪽, 표 포함) paragraph(글 단락 문서) screen(도구·순위표 화면). 별칭도 받음
    const ALIAS = { paper: 'paper', 'paper-table': 'paper', table: 'paper', paragraph: 'paragraph', page: 'paragraph', doc: 'paragraph',
      screen: 'screen', 'tool-ui': 'screen', leaderboard: 'screen', ui: 'screen' };
    const kind = ALIAS[strOf(cap.kind).toLowerCase()] || 'paper';

    // 이미지: data:image, 또는 그림 확장자로 끝나는 상대 경로·http(s) 주소만. 그 밖은 가상 쪽으로 그림
    const img = (() => {
      const s = strOf(cap.image);
      if (!s || s.length > 4096) return '';
      if (/^data:image\/(png|jpe?g|gif|webp|svg\+xml)[;,]/i.test(s)) return s;
      if (/[\s<>"'`\\]/.test(s)) return '';
      if (/^[a-z][a-z0-9+.-]*:/i.test(s) && !/^https?:\/\//i.test(s)) return '';
      return /\.(png|jpe?g|gif|webp|svg|avif)(\?[^#]*)?(#.*)?$/i.test(s) ? s : '';
    })();

    // ---------- 가상 쪽 모양(0-1 좌표의 글줄 막대). t: 1 진함 - 5 옅음 ----------
    const bars = [];
    const bar = (x, y, w, h, t, o) => bars.push(Object.assign({ x, y, w, h, t }, o || {}));
    const FR = [0.97, 0.92, 0.99, 0.88, 0.95, 0.9, 0.98, 0.86, 0.94];
    let defHl;
    if (kind === 'paper') {
      bar(0.1, 0.055, 0.8, 0.026, 1); bar(0.22, 0.092, 0.56, 0.026, 1);
      bar(0.29, 0.137, 0.42, 0.012, 3);
      bar(0.43, 0.17, 0.14, 0.011, 2);
      [0.72, 0.7, 0.72, 0.68, 0.44].forEach((w, i) => bar(0.14, 0.192 + i * 0.02, w, 0.01, 3));
      // 표: 제목 줄, 위·가운데·아래 줄(표 안 줄), 머리, 6행
      bar(0.06, 0.315, 0.11, 0.012, 1); bar(0.19, 0.315, 0.5, 0.012, 3);
      bar(0.06, 0.343, 0.88, 0.004, 2, { rule: 1 });
      [[0.08, 0.2], [0.55, 0.07], [0.69, 0.07], [0.83, 0.09]].forEach(([x, w]) => bar(x, 0.357, w, 0.012, 2));
      bar(0.06, 0.383, 0.88, 0.0025, 3, { rule: 1 });
      const nw = [0.24, 0.18, 0.27, 0.2, 0.22, 0.16];
      for (let i = 0; i < 6; i++) {
        const y = 0.402 + i * 0.034;
        bar(0.08, y, nw[i], 0.012, 3);
        [0.55, 0.69, 0.83].forEach((x, k) => { const w = [0.06, 0.05, 0.07][(i + k) % 3]; bar(x + 0.09 - w, y, w, 0.012, 3); });
      }
      bar(0.06, 0.402 + 6 * 0.034 - 0.006, 0.88, 0.004, 2, { rule: 1 });
      defHl = { x: 0.05, y: 0.402 + 3 * 0.034 - 0.013, w: 0.9, h: 0.038 };
      // 본문 2단
      for (let col = 0; col < 2; col++) {
        for (let i = 0; i < 14; i++) {
          const end = i === 5 || i === 13;
          bar(col ? 0.52 : 0.06, 0.645 + i * 0.022, 0.42 * (end ? 0.55 : FR[(i + col * 4) % FR.length]), 0.01, 4);
        }
      }
    } else if (kind === 'paragraph') {
      bar(0.08, 0.07, 0.52, 0.028, 1);
      bar(0.08, 0.118, 0.3, 0.012, 3);
      let y = 0.175, k = 0;
      [5, 6, 5, 6].forEach((n, p) => {
        for (let i = 0; i < n; i++) {
          if (p === 1 && i === 2) defHl = { x: 0.06, y: y - 0.011, w: 0.88, h: 0.064 };
          bar(0.08, y, 0.84 * (i === n - 1 ? 0.5 : FR[k++ % FR.length]), 0.012, 3);
          y += 0.032;
        }
        y += 0.036;
      });
    } else {
      bar(0, 0, 1, 0.075, 5, { block: 1 });
      [0.025, 0.05, 0.075].forEach((x) => bar(x, 0.03, 0.015, 0.015, 2));
      bar(0, 0.075, 0.2, 0.925, 5, { block: 1 });
      [0.12, 0.1, 0.13, 0.09, 0.11].forEach((w, i) => bar(0.03, 0.13 + i * 0.065, w, 0.014, i === 1 ? 2 : 3));
      bar(0.25, 0.115, 0.3, 0.03, 1);
      bar(0.25, 0.163, 0.2, 0.012, 3);
      const nw = [0.2, 0.17, 0.22, 0.15, 0.19, 0.16, 0.18], vw = [0.95, 0.9, 0.86, 0.8, 0.74, 0.7, 0.62];
      for (let i = 0; i < 7; i++) {
        const y = 0.21 + i * 0.108;
        bar(0.25, y, 0.71, 0.084, 5, { block: 1 });
        bar(0.27, y + 0.031, 0.025, 0.022, 2);
        bar(0.32, y + 0.034, nw[i], 0.016, 2);
        bar(0.58, y + 0.031, 0.3 * vw[i], 0.022, 3);
      }
      defHl = { x: 0.24, y: 0.21 - 0.012, w: 0.73, h: 0.108 };
    }

    // ---------- 강조 상자 자리(쪽 비율 좌표). 빠지거나 틀리면 종류별 기본 자리 ----------
    const fr = (v, dv, lo, hi) => { const n = numOf(v); return n === null ? dv : ctx.clamp(n, lo, Math.max(lo, hi)); };
    const hw = fr(hl.w, defHl.w, 0.04, 1), hh = fr(hl.h, defHl.h, 0.02, 1);
    const hx = fr(hl.x, defHl.x, 0, 1 - hw), hy = fr(hl.y, defHl.y, 0, 1 - hh);

    const vNum = numOf(hl.value);
    const value = vNum !== null ? vNum : strOf(hl.value);
    const hasVal = value !== '';
    const unit = strOf(hl.unit), label = strOf(hl.label), sub = strOf(hl.sub);
    const caption = strOf(d.caption);
    if (!hasVal && !label && !caption && !img) return ctx.empty('highlight 값·이름과 caption이 모두 없음');

    // ---------- 판 나누기: 왼쪽 쪽, 가운데 쐐기 틈, 오른쪽 확대 판 + 읽는 법 ----------
    const ts = ctx.fs(14);
    const cs = ctx.fs(ctx.clamp(Math.round(H * 0.044), 16, 22));
    const gx = ctx.clamp(W * 0.065, 28, 96);
    let aspect = numOf(cap.aspect);
    if (!(aspect > 0.2 && aspect < 5)) aspect = kind === 'screen' ? 1.45 : 0.74;
    const sheet = !img && kind !== 'screen' ? Math.round(ctx.clamp(H * 0.014, 4, 8)) : 0;
    const pw = Math.min(H * aspect, W * 0.44) - sheet;
    const ph = img ? Math.min(H, (pw + sheet) / aspect) - sheet : H - sheet;
    const P = { x: 0, y: (H - sheet - ph) / 2, w: pw, h: ph };
    const HB = { x: P.x + hx * pw, y: P.y + hy * ph, w: hw * pw, h: hh * ph };
    const rx = pw + sheet + gx, rw = W - rx;

    // 읽는 법(판 밖 글): 이름 한 줄 + 글 3줄까지 + bare 면 출처 한 줄
    const showCap = caption && (hasVal || label || img);
    const capLab = showCap ? (d.captionLabel === undefined ? '읽는 법' : strOf(d.captionLabel)) : '';
    const capSt = { size: cs, cls: 'viz-label is-focus' };
    const capLines = showCap ? ctx.wrap(caption, rw, capSt, 3) : [];
    const srcLine = ctx.bare && strOf(d.source) ? ctx.clip('출처: ' + strOf(d.source), rw, { size: ts, cls: 'viz-tick' }) : '';
    const capH = (capLab ? ts * 1.7 : 0) + capLines.length * cs * 1.4 + (srcLine ? ts * 1.9 : 0);
    const cgap = capH ? ctx.clamp(H * 0.045, 12, 28) : 0;
    const panelH = ctx.clamp(H - capH - cgap, H * 0.4, capH ? H * 0.62 : H * 0.7);  // 확대 카드 높이
    const hcy = HB.y + HB.h / 2;
    // 읽는 법은 판 아래가 기본(판 아래가 비지 않게). 상자가 쪽 아래쪽 3할 안이면 판 위로
    const below = hcy <= H * 0.7;
    let by, capY;
    if (below) {
      by = ctx.clamp(hcy - panelH / 2, 0, Math.max(0, H - panelH - capH - cgap));
      capY = by + panelH + cgap;
    } else {
      by = ctx.clamp(hcy - panelH / 2, Math.min(capH + cgap, H - panelH), H - panelH);
      capY = by - cgap - capH;
    }

    // ---------- 그리기 ----------
    // 원문 쪽: 흰 종이(띄움) + 뒤에 한 장 더(테만). 글줄은 남색 잉크 단계, 근거 줄은 가장 짙게
    const page = ctx.el('g');
    const pr = Math.max(rad, 4);
    if (sheet) ctx.el('rect', { class: 'viz-box', x: P.x + sheet, y: P.y + sheet, width: pw, height: ph, rx: pr }, page);
    ctx.el('rect', { class: 'viz-box is-lift', x: P.x, y: P.y, width: pw, height: ph, rx: pr }, page);
    const marks = ctx.el('g');
    if (img) {
      ctx.el('image', { href: img, x: P.x, y: P.y, width: pw, height: ph, preserveAspectRatio: 'xMidYMid meet' }, marks);
    } else {
      const inHl = (b) => {
        const cy = P.y + (b.y + b.h / 2) * ph;
        return !b.block && cy > HB.y && cy < HB.y + HB.h && P.x + (b.x + b.w) * pw > HB.x && P.x + b.x * pw < HB.x + HB.w;
      };
      // 화면 칸(block)은 옅은 톤 + 가는 테, 글줄은 가는 잉크 줄(굵기는 원래 자리의 70%)
      bars.filter((b) => b.block).concat(bars.filter((b) => !b.block)).forEach((b) => {
        const x = P.x + b.x * pw, y0 = P.y + b.y * ph, w = Math.max(1, b.w * pw), h0 = Math.max(b.rule ? 1 : 2, b.h * ph);
        if (b.block) { ctx.el('rect', { class: 'viz-cap', x, y: y0, width: w, height: h0, rx: Math.min(pr, h0 / 4) }, marks); return; }
        const hi = inHl(b);
        const h = b.rule ? 1 : Math.max(2, h0 * (hi ? 0.85 : 0.7));
        const y = y0 + (h0 - h) / 2;
        ctx.el('rect', { class: 'ech-ln t' + (hi ? 'h' : b.rule ? 'r' : b.t), x, y, width: w, height: h, rx: b.rule ? 0 : h / 2 }, marks);
      });
    }

    // 강조 상자: 남색 테(1.5px) + 아주 옅은 바탕
    const boxG = ctx.el('g');
    const bp = Math.max(2, Math.min(HB.h, HB.w) * 0.12);
    const hbr = Math.min(Math.max(rad, 3), HB.h / 3);
    const RB = { x: HB.x - bp * 0.25, y: HB.y - bp * 0.25, w: HB.w + bp * 0.5, h: HB.h + bp * 0.5 };
    ctx.el('rect', { class: 'ech-tint', x: RB.x, y: RB.y, width: RB.w, height: RB.h, rx: hbr }, boxG);
    const ring = ctx.el('rect', { class: 'ech-ring', x: RB.x, y: RB.y, width: RB.w, height: RB.h, rx: hbr }, boxG);
    if (!img) marks.parentNode.appendChild(marks);

    // 확대 카드(흰 면 상자)
    const card = ctx.el('rect', { class: 'viz-box is-lift', x: rx, y: by, width: rw, height: panelH, rx: Math.max(rad * 2, 8) });
    const pad = ctx.clamp(Math.min(rw, panelH) * 0.07, 12, 28);
    const zoom = [], inner = [];
    let row = { y: by, h: panelH };  // 카드 안 근거 줄 자리
    if (img) {
      // 카드 위쪽 창에 상자 자리를 확대해 보임
      const winH = hasVal || label ? panelH * 0.5 : panelH - pad * 2;
      const win = { x: rx + pad, y: by + pad, w: rw - pad * 2, h: winH };
      const sc2 = Math.min(win.w / HB.w, win.h / HB.h);
      const tx = win.x + (win.w - HB.w * sc2) / 2 - HB.x * sc2, ty = win.y + (win.h - HB.h * sc2) / 2 - HB.y * sc2;
      const defs = ctx.el('defs');
      const cp = ctx.el('clipPath', { id: 'ech-win' }, defs);
      ctx.el('rect', { x: win.x, y: win.y, width: win.w, height: win.h, rx: Math.max(rad, 4) }, cp);
      const wg = ctx.el('g', { 'clip-path': 'url(#ech-win)' });
      ctx.el('rect', { class: 'viz-cap', x: win.x, y: win.y, width: win.w, height: win.h }, wg);
      const ig = ctx.el('g', { transform: `translate(${tx.toFixed(2)} ${ty.toFixed(2)}) scale(${sc2.toFixed(4)})` }, wg);
      ctx.el('image', { href: img, x: P.x, y: P.y, width: pw, height: ph, preserveAspectRatio: 'xMidYMid meet' }, ig);
      zoom.push(wg);
      row = { y: win.y + win.h, h: by + panelH - (win.y + win.h) };
    } else {
      // 확대한 표 줄: 위·아래 이웃 줄은 옅은 자리 표시(값 없음), 가운데가 근거 줄. 줄 사이 가는 줄
      const gh = Math.min(panelH * 0.2, Math.max(ts * 2.2, panelH * 0.16));
      row = { y: by + gh, h: panelH - gh * 2 };
      const ghost = (y0, h0, k) => {
        const g = ctx.el('g');
        const lh = Math.max(3, Math.min(8, h0 * 0.14)), cy = y0 + h0 / 2;
        ctx.el('rect', { class: 'ech-ln t5', x: rx + pad, y: cy - lh / 2, width: rw * [0.34, 0.27][k], height: lh, rx: lh / 2 }, g);
        const vw = rw * [0.13, 0.1][k];
        ctx.el('rect', { class: 'ech-ln t5', x: rx + rw - pad - vw, y: cy - lh / 2, width: vw, height: lh, rx: lh / 2 }, g);
        zoom.push(g);
      };
      ghost(by, gh, 0); ghost(by + panelH - gh, gh, 1);
      [row.y, row.y + row.h].forEach((y) => zoom.push(ctx.el('line', { class: 'viz-hair', x1: rx + pad * 0.5, x2: rx + rw - pad * 0.5, y1: Math.round(y) + 0.5, y2: Math.round(y) + 0.5 })));
    }

    // 연결: 강조 상자 위·아래 끝 → 카드 근거 줄 위·아래 끝. 가는 남색 선 두 줄
    const links = [];
    [[RB.y, row.y], [RB.y + RB.h, row.y + row.h]].forEach(([y1, y2]) => {
      const x1 = RB.x + RB.w, x2 = rx;
      const ln = ctx.el('path', { class: 'viz-pipe r3', d: `M${x1} ${y1}L${x2} ${y2}` });
      ln.style.strokeWidth = '1px';
      links.push(ln);
    });

    // 근거 줄 안: 이름(왼쪽) + 숫자 면(오른쪽, 숫자가 드는 크기만). 좁은 카드는 이름 위, 숫자 면 아래
    let face = null;
    const ip = img ? pad * 0.6 : pad * 0.5;
    const R = { x: rx + pad, y: row.y + ip, w: rw - pad * 2, h: row.h - ip * 2 };
    const ns = ctx.fs(ctx.clamp(Math.round(Math.min(rw * 0.055, H * 0.05)), 16, 26));
    const nameSt = { size: ns, cls: 'viz-label is-focus', weight: 700 };
    const valStr = typeof value === 'number' ? value.toLocaleString('ko-KR', { maximumFractionDigits: 1 }) : value;
    const putFace = (fb) => {
      face = ctx.focusFill(ctx.svg, { ...fb, r: Math.min(Math.max(rad * 2, 6), fb.h / 4) }, { dir: 'x' });
      const res = ctx.numberIn(ctx.svg, { box: fb, value, unit, sub, on: face, out: 'none', align: 'center', kind: 'diagram', min: ctx.fs(20), max: Math.min(ctx.num(92), fb.h * 0.8), digits: 1 });
      if (res.g) inner.push(res.g);
      else inner.push(ctx.text(ctx.svg, valStr + unit, { x: fb.x + fb.w / 2, y: fb.y + fb.h / 2, size: ctx.fs(20), cls: 'on-focus', weight: 700, anchor: 'middle', maxW: fb.w - 8, keep: false }));
    };
    if (hasVal && R.h > 24) {
      const side = R.w >= ns * 15;
      if (side) {
        const fh = Math.min(R.h, ctx.num(92) * 1.25);
        const fw = Math.min(R.w * 0.5, fh * 1.9);
        putFace({ x: R.x + R.w - fw, y: R.y + (R.h - fh) / 2, w: fw, h: fh });
        if (label) inner.push(ctx.text(ctx.svg, label, { ...nameSt, x: R.x, y: R.y + R.h / 2, maxW: R.w - fw - pad, lines: 2, keep: false }));
      } else {
        const lab = label ? ctx.wrap(label, R.w, nameSt, 2) : [];
        const lh = lab.length * ns * 1.25;
        lab.forEach((t, k) => inner.push(ctx.text(ctx.svg, t, { ...nameSt, x: R.x, y: R.y + ns * 0.62 + k * ns * 1.25, keep: false })));
        const top = R.y + lh + (lab.length ? ns * 0.4 : 0);
        const fh = Math.min(R.y + R.h - top, ctx.num(92) * 1.25);
        if (fh > 20) putFace({ x: R.x, y: top, w: Math.min(R.w, fh * 1.9), h: fh });
      }
    } else if (label || (!img && caption)) {
      const s2 = label || caption;
      inner.push(ctx.text(ctx.svg, s2, { ...nameSt, size: ctx.fs(Math.max(ns, 22)), x: R.x, y: R.y + R.h / 2, maxW: R.w, lines: label ? 3 : 4, keep: false }));
    }

    // 읽는 법
    const capG = [];
    if (capH) {
      let y = capY;
      if (capLab) { capG.push(ctx.text(ctx.svg, capLab, { x: rx, y: y + ts * 0.7, size: ts, cls: 'viz-tick', maxW: rw, keep: false })); y += ts * 1.7; }
      capLines.forEach((s) => { capG.push(ctx.text(ctx.svg, s, { x: rx, y: y + cs * 0.7, size: cs, cls: 'viz-label is-focus', keep: false })); y += cs * 1.4; });
      if (srcLine) capG.push(ctx.text(ctx.svg, srcLine, { x: rx, y: y + ts * 1.2, size: ts, cls: 'viz-tick', keep: false }));
    }

    // 등장: 쪽 → 상자 → 연결선 → 카드 → 숫자 면 → 읽는 법
    ctx.enter([page, marks], { kind: 'fade', delay: 0, duration: 420 });
    ctx.enter(boxG, { kind: 'fade', delay: 380, duration: 380 });
    ctx.enter(ring, { kind: 'draw', delay: 420, duration: 600 });
    ctx.enter(links, { kind: 'draw', delay: 700, duration: 420 });
    const t1 = ctx.enter(card, { kind: 'fade', dx: -16, delay: 760, duration: 500 });
    if (face) ctx.enter(face, { kind: 'fade', delay: t1 - 150, duration: 400 });
    ctx.enter(zoom, { kind: 'fade', delay: t1 - 200, duration: 400 });
    ctx.enter(inner, { kind: 'fade', dy: 8, delay: t1 - 150, duration: 420 });
    ctx.enter(capG, { kind: 'fade', delay: t1, stagger: 70, duration: 380 });
  }
});
