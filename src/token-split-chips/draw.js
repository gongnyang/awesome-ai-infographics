/* 토큰 분해: 글자 → UTF-8 바이트 → 토큰 세 줄을 같은 바이트 눈금에 맞춰 쌓고 가는 남색 선으로 어느 바이트가 어디로 가는지 이음.
   글자는 흰 면, 바이트는 옅은 톤 캡슐(고정폭 16진수). 글자 하나가 통째로 든 토큰은 띄운 흰 칩, 글자를 가른 바이트 조각 토큰은 점선 칩.
   토큰 줄 오른쪽 끝에 붙은 강조 받침 면 안에 토큰 수(판 넓이 4분의 1 이하). bytes가 없거나 글자와 안 맞으면 TextEncoder로 UTF-8을 직접 셈. 킷 v1.4 */
VIZ.define({
  schema: { tokens: { min: 1, max: 24, row: { span: 'list', text: 'text?', id: 'num?' } } },
  fields: { text: 'text?', chars: 'list?', bytes: 'list?', tokenizer: 'text?', tokenLabel: 'text?' },
  draw(ctx, d) {
    const { W, H } = ctx;
    const HEX = /^[0-9a-f]{2}$/i;
    const enc = typeof TextEncoder === 'function' ? new TextEncoder() : null;
    const utf8 = (s) => (enc ? Array.from(enc.encode(s)).map((b) => b.toString(16).padStart(2, '0')) : []);

    // 글자와 글자별 바이트
    let chars = Array.isArray(d.chars) && d.chars.length
      ? d.chars.map((c) => (c === undefined || c === null ? '' : typeof c === 'object' ? '' : String(c)))
      : Array.from(d.text || '');
    const given = Array.isArray(d.bytes) && d.bytes.length === chars.length ? d.bytes : null;
    let cells = chars.map((ch, i) => {
      const g = given && Array.isArray(given[i]) ? given[i].map((b) => String(b)) : null;
      const bytes = g && g.length && g.every((b) => HEX.test(b)) ? g.map((b) => b.toLowerCase()) : utf8(ch);
      return { ch, bytes };
    }).filter((c) => c.bytes.length > 0);
    if (!cells.length) { ctx.empty('글자가 없음'); return; }
    const allBytes = cells.reduce((s, c) => s + c.bytes.length, 0);

    // 토큰: 바이트 구간 [시작, 끝). 숫자가 아니거나 비거나 앞 토큰과 겹치면 뺌
    let last = 0;
    const toks = d.tokens.map((t) => {
      const sp = Array.isArray(t.span) ? t.span : [];
      const a = Number(sp[0]), b = Number(sp[1]);
      if (!isFinite(a) || !isFinite(b)) return null;
      const s = Math.max(0, Math.floor(a)), e = Math.min(allBytes, Math.floor(b));
      return e > s ? { s, e, text: t.text, id: t.id } : null;
    }).filter(Boolean).sort((p, q) => p.s - q.s).filter((t) => { if (t.s < last) return false; last = t.e; return true; });
    if (!toks.length) { ctx.empty('토큰 구간(span)이 바이트 범위와 맞지 않음'); return; }

    // 칸이 너무 잘아지지 않게 바이트 수 상한. 넘는 글자는 뒤에서 덜어 내고 캡션에 '외 n자'
    const MAXB = ctx.narrow ? 16 : 24;
    let shown = 0, nb = 0;
    while (shown < cells.length && nb + cells[shown].bytes.length <= MAXB) { nb += cells[shown].bytes.length; shown += 1; }
    if (!shown) { shown = 1; nb = Math.min(cells[0].bytes.length, MAXB); cells[0].bytes = cells[0].bytes.slice(0, nb); }
    const hiddenChars = cells.length - shown;
    cells = cells.slice(0, shown);
    let at = 0;
    cells.forEach((c) => { c.s = at; at += c.bytes.length; c.e = at; });
    const bounds = new Set(cells.map((c) => c.s).concat([nb]));
    const vis = toks.filter((t) => t.s < nb).map((t) => ({ ...t, e: Math.min(t.e, nb) }));

    // 판 나눔: 왼쪽 바이트 눈금 칸, 오른쪽 열은 줄 이름과 토큰 수 받침 면
    const fs = ctx.fs(15), tsz = ctx.fs(14);
    const rad = Math.min(parseFloat(ctx.css('--mark-radius')) || 0, 10);
    const P = ctx.clamp(Math.min(W, H) * 0.035, 8, 18);
    const numW = ctx.clamp(W * 0.25, 140, 300);
    const gx0 = 0, gx1 = W - numW;
    const u = (gx1 - gx0 - P) / nb;
    const col = (k) => gx0 + k * u;
    const g2 = ctx.clamp(u * 0.1, 1.5, 6);
    const inset = (k, edge) => (bounds.has(k) ? g2 : edge);

    const gapC = ctx.clamp(H * 0.085, 14, 56);
    const rest = Math.max(60, H - gapC * 2);
    const charH = rest * 0.33, byteH = rest * 0.19, tokH = rest - charH - byteH;
    const yChar = 0, yByte = charH + gapC, yTok = yByte + byteH + gapC;
    const rx0 = gx1 + P * 0.5, rw = W - rx0;

    const marks = [], late = [], chips = [], links = [];

    // 줄 이름(오른쪽 열): 글자 수, 바이트 수
    const cap1 = `글자 ${cells.length}개` + (hiddenChars > 0 ? ` 외 ${hiddenChars}자` : '');
    late.push(ctx.text(ctx.svg, cap1, { x: rx0 + P * 0.6, y: yChar + charH / 2, size: fs, cls: 'viz-label', maxW: rw - P, lines: 2, keep: false }));
    late.push(ctx.text(ctx.svg, `UTF-8 바이트 ${nb}개`, { x: rx0 + P * 0.6, y: yByte + byteH / 2, size: fs, cls: 'viz-label', maxW: rw - P, lines: 2, keep: false }));

    // 글자 칸: 흰 면 + 가는 테, 자기 바이트 폭만큼 넓음
    cells.forEach((c) => {
      const x = col(c.s) + g2, w = col(c.e) - col(c.s) - g2 * 2;
      marks.push(ctx.el('rect', { class: 'viz-box', x: x + 0.5, y: yChar + 0.5, width: Math.max(1, w - 1), height: charH - 1, rx: rad }));
      const glyph = c.ch === ' ' ? '␣' : c.ch;
      const size = ctx.fs(Math.min(charH * 0.55, 64));
      late.push(ctx.text(ctx.svg, glyph, { x: x + w / 2, y: yChar + charH / 2, size, cls: 'viz-label is-focus', anchor: 'middle', maxW: Math.max(4, w - 6), weight: 700, keep: false }));
    });

    // 바이트 칸: 옅은 톤 캡슐 + 고정폭 16진수
    const bs = ctx.fs(Math.min(byteH * 0.36, 19));
    const bx = [];
    let k = 0;
    cells.forEach((c) => c.bytes.forEach((b) => {
      const x = col(k) + inset(k, 1.5), w = col(k + 1) - inset(k + 1, 1.5) - x;
      bx.push(x + w / 2);
      marks.push(ctx.el('rect', { class: 'viz-cap', x: x + 0.5, y: yByte + 0.5, width: Math.max(1, w - 1), height: byteH - 1, rx: Math.min(rad, w * 0.3) }));
      if (ctx.measure(b, { size: bs, cls: 'viz-label viz-mono' }) <= w - 4) {
        late.push(ctx.text(ctx.svg, b, { x: x + w / 2, y: yByte + byteH / 2, size: bs, cls: 'viz-label viz-mono', anchor: 'middle', keep: false }));
      }
      k += 1;
    }));

    // 연결: 글자 → 제 바이트, 바이트 → 토큰. 가는 남색 선
    const curve = (x1, y1, x2, y2) => `M${x1} ${y1}C${x1} ${(y1 + y2) / 2} ${x2} ${(y1 + y2) / 2} ${x2} ${y2}`;
    cells.forEach((c) => {
      const cx = (col(c.s) + col(c.e)) / 2;
      for (let j = c.s; j < c.e; j++) links.push(ctx.el('path', { class: 'viz-pipe r4', d: curve(cx, yChar + charH + 2, bx[j], yByte - 2) }));
    });

    // 토큰 수: 토큰 줄 오른쪽 끝에 붙은 강조 받침 면
    const face = ctx.focusFill(ctx.svg, { x: rx0, y: yTok, w: rw, h: tokH, r: rad * 1.4 }, { dir: 'y' });
    const num = ctx.numberIn(ctx.svg, {
      box: { x: rx0, y: yTok, w: rw, h: tokH }, value: toks.length, unit: '개', digits: 0, on: face, out: 'none', kind: 'diagram',
      label: d.tokenLabel || '토큰', sub: tokH >= 150 && d.tokenizer ? d.tokenizer : undefined
    });

    // 토큰 칩: 글자를 통째로 담은 토큰은 띄운 흰 면, 글자를 가른 바이트 조각 토큰은 점선 칩
    const ts = ctx.fs(Math.min(tokH * 0.2, 26)), is = ctx.fs(14);
    vis.forEach((t) => {
      const whole = bounds.has(t.s) && bounds.has(t.e);
      const x = col(t.s) + g2, w = col(t.e) - col(t.s) - g2 * 2;
      const tc = x + w / 2;
      for (let j = t.s; j < t.e; j++) links.push(ctx.el('path', { class: 'viz-pipe ' + (whole ? 'r3' : 'r2'), d: curve(bx[j], yByte + byteH + 2, tc, yTok - 2) }));
      const g = ctx.el('g');
      if (whole) ctx.el('rect', { class: 'viz-box is-lift', x: x + 0.5, y: yTok + 0.5, width: Math.max(1, w - 1), height: tokH - 1, rx: rad }, g);
      else {
        ctx.el('rect', { class: 'viz-box no-hair', x, y: yTok, width: Math.max(1, w), height: tokH, rx: rad }, g);
        ctx.el('rect', { class: 'viz-outline is-plan', x: x + 0.75, y: yTok + 0.75, width: Math.max(1, w - 1.5), height: tokH - 1.5, rx: rad }, g);
      }
      chips.push(g);
      const label = t.text !== undefined && String(t.text).trim() !== ''
        ? String(t.text)
        : whole ? cells.filter((c) => c.s >= t.s && c.e <= t.e).map((c) => c.ch).join('') : cells.flatMap((c) => c.bytes).slice(t.s, t.e).join(' ');
      const hasId = t.id !== undefined && tokH >= ts * 1.3 + is * 1.5 + 8;
      const idText = hasId ? ctx.fmt(t.id, { unit: false, digits: 0, format: 'integer' }) : '';
      const ty = yTok + tokH / 2 - (hasId ? is * 0.75 : 0);
      const cls = whole ? 'viz-label is-focus' : 'viz-label viz-mono';
      const want = whole && Array.from(label).length <= 2 ? ctx.fs(Math.min(tokH * 0.4, 56)) : ts;
      const fit = [want, ctx.fs(want * 0.8), ctx.fs(want * 0.64)].find((z) => ctx.measure(label, { size: z, cls }) <= w - 6);
      if (fit) {
        late.push(ctx.text(ctx.svg, label, { x: tc, y: ty, size: fit, cls, weight: whole ? 700 : 600, anchor: 'middle', keep: false }));
      } else if (/\s/.test(label.trim()) && !hasId) {
        // 칩이 좁으면 띄어쓰기에서 줄을 접음
        const z = ctx.fs(want * 0.8), parts = label.trim().split(/\s+/);
        if (parts.every((pt) => ctx.measure(pt, { size: z, cls }) <= w - 4) && tokH >= z * 1.25 * parts.length + 8) {
          late.push(ctx.text(ctx.svg, label.trim(), { x: tc, y: ty, size: z, cls, weight: 600, anchor: 'middle', maxW: w - 4, lines: parts.length, keep: false }));
        }
      }
      if (hasId && ctx.measure(idText, { size: is, cls: 'viz-tick' }) <= w - 6) {
        late.push(ctx.text(ctx.svg, idText, { x: tc, y: ty + ts * 0.65 + is * 0.85, size: is, cls: 'viz-tick', anchor: 'middle', keep: false }));
      }
    });

    // 등장: 글자·바이트 → 연결 → 토큰 칩 → 강조 면·숫자
    const t1 = ctx.enter(marks, { kind: 'fade', delay: 60, stagger: Math.min(30, 400 / Math.max(1, marks.length)), duration: 360 });
    ctx.enter(late, { kind: 'fade', delay: t1 - 200, duration: 360 });
    const t2 = ctx.enter(links, { kind: 'fade', delay: t1 - 150, duration: 380 });
    const t3 = ctx.enter(chips, { kind: 'fade', dy: 6, delay: t2 - 200, stagger: Math.min(70, 420 / Math.max(1, chips.length)), duration: 380 });
    const t4 = ctx.enter(face, { kind: 'fade', delay: t3 - 150, duration: 460 });
    ctx.enter(num && num.g, { kind: 'fade', dy: 8, delay: t4 - 200, duration: 420 });
  }
});
