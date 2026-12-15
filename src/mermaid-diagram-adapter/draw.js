/* Mermaid 흐름도 어댑터: data.mermaid 의 flowchart 글을 직접 읽어(mermaid 꾸러미는 넣지 않음) 테마 입힌 도해로 그림.
   읽는 것: 마디 [] () ([]) [[]] [()] (()) {} {{}} >], 선 --> --- -.-> ==> 와 |이름|·-- 이름 -->, A & B, class·::: 의 focus.
   강조 마디(focus)를 지나는 가장 긴 길을 가운데 한 줄 등뼈로 놓고, 강조 마디는 판 높이 절반의 강조 면으로 키워 그 안에 value 숫자.
   갈래 마디는 강조 면 아래 줄, 되돌아가는 선은 맨 아래 길로 돌림. 칸이 모자라면 강조 마디에서 먼 층부터 접고 「앞·뒤 n단계」. 킷 v1.2 */
VIZ.define({
  fields: { mermaid: 'text', value: 'num?' },
  draw(ctx, d) {
    const { W, H } = ctx;

    // ---------- 글 읽기 ----------
    const SHAPES = [['([', '])', 'stadium'], ['[(', ')]', 'cyl'], ['[[', ']]', 'sub'], ['((', '))', 'circle'], ['{{', '}}', 'hex'],
      ['[/', '/]', 'rect'], ['[\\', '\\]', 'rect'], ['[', ']', 'rect'], ['(', ')', 'round'], ['{', '}', 'diamond'], ['>', ']', 'flag']];
    const ID = /^[\p{L}\p{N}_]+/u;
    const INLINE = /^\s*(--|==|-\.)\s+([^|]+?)\s+(-{2,}>?|={2,}>?|\.+->?)/;
    const PLAIN = /^\s*(-{2,}>?|={2,}>?|-\.+->?|~~~)\s*(?:\|([^|]*)\|)?/;
    const byId = new Map(), list = [], links = [];
    const cleanLines = (raw) => {
      let s = String(raw).trim();
      if (/^".*"$/.test(s)) s = s.slice(1, -1);
      s = s.replace(/<br\s*\/?>/gi, '\n').replace(/\\n/g, '\n').replace(/<[^>]*>/g, '').replace(/#quot;/g, '"').replace(/[`*]/g, '');
      return s.split('\n').map((x) => x.replace(/^[/\\]+|[/\\]+$/g, '').trim()).filter(Boolean);
    };
    const nodeAt = (line, pos0) => {
      let pos = pos0;
      while (line[pos] === ' ' || line[pos] === '\t') pos++;
      const m = ID.exec(line.slice(pos));
      if (!m) return null;
      const id = m[0];
      pos += id.length;
      let n = byId.get(id);
      if (!n) { n = { id, lines: [id], shape: 'rect', labeled: false, focus: false }; byId.set(id, n); list.push(n); }
      for (const [op, cl, shape] of SHAPES) {
        if (!line.startsWith(op, pos)) continue;
        const end = line.indexOf(cl, pos + op.length);
        if (end < 0) continue;
        const ls = cleanLines(line.slice(pos + op.length, end));
        if (ls.length) { n.lines = ls; n.labeled = true; }
        n.shape = shape;
        pos = end + cl.length;
        break;
      }
      const c = /^:::([\w-]+)/.exec(line.slice(pos));
      if (c) { if (/^(focus|강조)$/i.test(c[1])) n.focus = true; pos += c[0].length; }
      return { n, pos };
    };
    const statement = (line) => {
      let pos = 0, prev = null, lk = null, guard = 0;
      while (pos < line.length && guard++ < 64) {
        const grp = [];
        for (;;) {
          const r = nodeAt(line, pos);
          if (!r) return;
          grp.push(r.n); pos = r.pos;
          const amp = /^\s*&\s*/.exec(line.slice(pos));
          if (!amp) break;
          pos += amp[0].length;
        }
        if (prev && lk && lk.kind !== '~~~') prev.forEach((a) => grp.forEach((b) => links.push({ s: a, t: b, label: lk.label, dotted: lk.kind.includes('.'), thick: lk.kind.includes('=') })));
        const rest = line.slice(pos);
        let m = INLINE.exec(rest);
        if (m) lk = { kind: m[1] + m[3], label: cleanLines(m[2]).join(' ') };
        else { m = PLAIN.exec(rest); lk = m ? { kind: m[1], label: m[2] ? cleanLines(m[2]).join(' ') : '' } : null; }
        if (!lk) return;
        pos += m[0].length; prev = grp;
      }
    };
    String(d.mermaid).replace(/\r/g, '').split(/\n|;/).forEach((raw) => {
      const line = raw.trim();
      if (!line || /^%%/.test(line) || /^(flowchart|graph)\b/i.test(line)) return;
      if (/^(classDef|style|linkStyle|click|subgraph|end\b|direction)/.test(line)) return;
      const cm = /^class\s+(\S+)\s+(\S+)/.exec(line);
      if (cm) { if (/^(focus|강조)$/i.test(cm[2])) cm[1].split(',').forEach((id) => { const n = byId.get(id); if (n) n.focus = true; }); return; }
      statement(line);
    });
    if (!links.length) return ctx.empty('Mermaid flowchart 글에서 선을 찾지 못함');

    // ---------- 너무 많은 마디는 앞에서 16개만 ----------
    const CAP = 16;
    let cutN = 0;
    if (list.length > CAP) { cutN = list.length - CAP; list.splice(CAP).forEach((n) => { n.gone = true; }); }
    const nodes = list;
    nodes.forEach((n) => { n.nm = n.lines[0]; n.sub = n.lines.slice(1).join(' '); n.outs = []; n.ins = []; });
    const edges = links.filter((e) => !e.s.gone && !e.t.gone && e.s !== e.t);
    edges.forEach((e) => { e.s.outs.push(e); e.t.ins.push(e); });

    // ---------- 되돌아가는 선 가리기(DFS) → 층(가장 긴 길) ----------
    const mark = new Map();
    const roots = [...nodes.filter((n) => !n.ins.length), ...nodes];
    roots.forEach((r0) => {
      if (mark.get(r0)) return;
      const stack = [[r0, 0]];
      mark.set(r0, 1);
      while (stack.length) {
        const fr = stack[stack.length - 1], n = fr[0];
        if (fr[1] >= n.outs.length) { mark.set(n, 2); stack.pop(); continue; }
        const e = n.outs[fr[1]++], st = mark.get(e.t);
        if (st === 1) e.back = true;
        else if (!st) { mark.set(e.t, 1); stack.push([e.t, 0]); }
      }
    });
    const fwd = edges.filter((e) => !e.back);
    const indeg = new Map(nodes.map((n) => [n, 0]));
    fwd.forEach((e) => indeg.set(e.t, indeg.get(e.t) + 1));
    const topo = nodes.filter((n) => !indeg.get(n));
    nodes.forEach((n) => { n.L = 0; });
    for (let i = 0; i < topo.length; i++) topo[i].outs.forEach((e) => {
      if (e.back) return;
      e.t.L = Math.max(e.t.L, topo[i].L + 1);
      indeg.set(e.t, indeg.get(e.t) - 1);
      if (!indeg.get(e.t)) topo.push(e.t);
    });
    nodes.forEach((n) => { n.down = 0; });
    for (let i = topo.length - 1; i >= 0; i--) topo[i].outs.forEach((e) => { if (!e.back) topo[i].down = Math.max(topo[i].down, e.t.down + 1); });
    const Lmax = Math.max(...nodes.map((n) => n.L));

    // ---------- 강조 마디와 등뼈 ----------
    const fspec = d.focus === undefined || d.focus === null ? '' : String(d.focus);
    let F = fspec ? nodes.find((n) => n.id === fspec) || nodes.find((n) => n.nm === fspec) : null;
    if (!F) F = nodes.find((n) => n.focus);
    if (!F) F = nodes.reduce((a, n) => (n.ins.length + n.outs.length > a.ins.length + a.outs.length ? n : a), nodes[0]);
    const spine = new Set([F]);
    for (let cur = F; ;) {
      const ps = cur.ins.filter((e) => !e.back && !spine.has(e.s)).map((e) => e.s);
      if (!ps.length) break;
      cur = ps.reduce((a, b) => (b.L > a.L ? b : a));
      spine.add(cur);
    }
    for (let cur = F; ;) {
      const ss = cur.outs.filter((e) => !e.back && !spine.has(e.t)).map((e) => e.t);
      if (!ss.length) break;
      cur = ss.reduce((a, b) => (b.L < a.L || (b.L === a.L && b.down > a.down) ? b : a));
      spine.add(cur);
    }
    const layers = Array.from({ length: Lmax + 1 }, () => []);
    nodes.forEach((n) => layers[n.L].push(n));
    layers.forEach((ly) => { if (!ly.some((n) => spine.has(n)) && ly.length) spine.add(ly[0]); });

    // ---------- 크기 재기 ----------
    const fsz = ctx.fs(19), ts = ctx.fs(15), pad = ctx.clamp(fsz * 0.62, 8, 14), lh = fsz * 1.22;
    const NS = { size: fsz, cls: 'viz-in-label', weight: 650 }, SS = { size: ts, cls: 'viz-in-label' };
    const plan = (n, mode) => {
      let ls = [n.nm];
      if (mode >= 1 && /\s/.test(n.nm)) {
        const words = n.nm.split(/\s+/), full = ctx.measure(n.nm, NS);
        ls = ctx.wrap(n.nm, Math.max(...words.map((w) => ctx.measure(w, NS)), full * 0.55), NS, 2);
      }
      const sub = mode >= 2 ? '' : n.sub;
      const tw = Math.max(...ls.map((s) => ctx.measure(s, NS)), sub ? ctx.measure(sub, SS) : 0);
      const wp = ctx.narrow ? 1.7 : 2.4, cap = ctx.narrow ? 0.28 : 0.42;
      let w = tw + pad * wp, h = Math.max(fsz * 2.6, H * 0.165, ls.length * lh + (sub ? ts * 1.45 : 0) + pad * 1.6);
      if (n.shape === 'diamond') { w = w * 1.45 + h * 0.4; h *= 1.45; }
      else if (n.shape === 'circle') { w = h = Math.max(w, h); }
      else if (n.shape === 'stadium' || n.shape === 'hex' || n.shape === 'flag') w += h * cap;
      else if (n.shape === 'cyl') h += fsz * 0.8;
      else if (n.shape === 'sub') w += pad;
      return { ls, sub, w, h };
    };
    // 틈 폭: 선 이름이 나가는 층 뒤 틈만 이름 자리만큼 넓힘
    const LW = (s) => ctx.measure(s, { size: ts, cls: 'viz-label' });
    const gbase = ctx.narrow ? fsz * 1.4 : fsz * 2;
    let labelsOn = true;
    const gapNeed = (L) => {
      if (!labelsOn) return gbase;
      const lw0 = Math.max(0, ...fwd.filter((e) => e.s.L === L && e.label).map((e) => LW(e.label)));
      return Math.max(gbase, lw0 ? (lw0 + ts * 0.9) / 0.6 : 0);
    };
    const fw0 = ctx.clamp(W * (ctx.narrow ? 0.22 : 0.21), fsz * 7, W * 0.4);
    nodes.forEach((n) => { n.mode = 0; });
    const colNeed = (L) => Math.max(L === F.L ? fw0 : 0, ...layers[L].filter((n) => n !== F).map((n) => plan(n, n.mode).w));
    const need = (a, b) => {
      let s = (a > 0 ? gbase : 0) + (b < Lmax ? gbase : 0);
      for (let L = a; L <= b; L++) s += colNeed(L) + (L < b ? gapNeed(L) : 0);
      return s;
    };
    // 넘치면: 줄이는 폭이 가장 큰 층부터 이름 두 줄 → 딸린 줄 빼기 → 선 이름 빼기, 그래도 넘치면 강조 마디에서 먼 층부터 접음
    let lo = 0, hi = Lmax;
    for (let guard = 0; guard < 200 && need(lo, hi) > W; guard++) {
      let best = -1, gain = 0.5;
      for (let L = lo; L <= hi; L++) {
        const up = layers[L].filter((n) => n !== F && n.mode === 0);
        if (!up.length) continue;
        const before = colNeed(L);
        up.forEach((n) => { n.mode = 1; });
        const g = before - colNeed(L);
        up.forEach((n) => { n.mode = 0; });
        if (g > gain) { gain = g; best = L; }
      }
      if (best >= 0) { layers[best].forEach((n) => { if (n !== F && n.mode === 0) n.mode = 1; }); continue; }
      // 딸린 줄은 모두 함께 뺌(마디마다 정보가 들쭉날쭉하지 않게)
      if (nodes.some((n) => n !== F && n.mode < 2)) { nodes.forEach((n) => { if (n !== F) n.mode = 2; }); continue; }
      if (labelsOn) { labelsOn = false; continue; }
      if (lo === hi) break;
      if (F.L - lo > hi - F.L) lo++; else if (hi > F.L) hi--; else lo++;
    }
    const vis = (n) => !n.gone && n.L >= lo && n.L <= hi;
    nodes.forEach((n) => { if (n !== F) n.p = plan(n, n.mode); });

    // ---------- 가로 자리 ----------
    const cols = [];
    for (let L = lo; L <= hi; L++) cols.push(L);
    const colW = {};
    cols.forEach((L) => { colW[L] = colNeed(L); });
    const lead = lo > 0 ? gbase : 0, tail = hi < Lmax ? gbase : 0;
    let extra = Math.max(0, W - need(lo, hi));
    const gapW = {};
    cols.forEach((L) => { if (L < hi) gapW[L] = gapNeed(L); });
    const nG = cols.length - 1;
    const fGrow = Math.min(extra, Math.max(0, W * 0.3 - colW[F.L]));
    colW[F.L] += fGrow; extra -= fGrow;
    if (nG > 0) {
      const g2 = Math.min(extra / nG, Math.max(fsz * 3.2, W * 0.035));
      Object.keys(gapW).forEach((L) => { gapW[L] += g2; });
      const used = g2 * nG;
      extra -= used;
    }
    if (extra > 0 && cols.length > 1) {
      const others = cols.filter((L) => L !== F.L);
      const share = extra / others.length;
      others.forEach((L) => { colW[L] += Math.min(share, colW[L] * 0.3); });
    }
    const usedW = lead + tail + cols.reduce((s, L) => s + colW[L] + (L < hi ? gapW[L] : 0), 0);
    const colX = {};
    let xx = lead + Math.max(0, (W - usedW) / 2);
    cols.forEach((L) => { colX[L] = xx; xx += colW[L] + (L < hi ? gapW[L] : 0); });

    // ---------- 세로 자리 ----------
    const offs = nodes.filter((n) => vis(n) && !spine.has(n));
    const hasBack = edges.some((e) => e.back && vis(e.s) && vis(e.t));
    const rowH = Math.max(fsz * 2.6, ...offs.map((n) => n.p.h));
    const vg = ctx.clamp(H * 0.04, 10, 22), laneRoom = hasBack ? fsz * 1.3 : 0;
    let K = Math.max(0, ...cols.map((L) => layers[L].filter((n) => !spine.has(n) && n !== F).length));
    let fh = H * 0.5;
    const spineH = Math.max(fsz * 2.6, ...nodes.filter((n) => vis(n) && spine.has(n) && n !== F).map((n) => n.p.h));
    const belowNeed = (k) => (k ? vg + k * rowH + (k - 1) * vg : 0) + laneRoom;
    let hidRows = 0;
    while (K > 0 && Math.max(fh, spineH) + belowNeed(K) > H - 2) {
      if (fh > H * 0.4) fh = H * 0.4;
      else { K--; hidRows++; }
    }
    const cy = K || hasBack ? Math.max(Math.max(fh, spineH) / 2 + 2, Math.min(H * (K ? 0.36 : 0.44), H - Math.max(fh, spineH) / 2 - belowNeed(K) - 2)) : H * 0.5;
    const baseBottom = cy + Math.max(fh, spineH) / 2;
    let hiddenOff = 0;
    cols.forEach((L) => {
      let k = 0;
      layers[L].forEach((n) => {
        if (n === F) { n.x = colX[L]; n.w = colW[L]; n.h = fh; n.y = cy - fh / 2; return; }
        n.w = Math.min(colW[L], Math.max(n.p.w, colW[L] * (spine.has(n) ? 1 : 0.86)));
        n.h = n.p.h;
        n.x = colX[L] + (colW[L] - n.w) / 2;
        if (spine.has(n)) { n.y = cy - n.h / 2; return; }
        k++;
        if (k > K) { n.gone = true; hiddenOff++; return; }
        n.y = baseBottom + vg + (k - 1) * (rowH + vg) + (rowH - n.h) / 2;
      });
    });
    const shown = nodes.filter(vis);
    shown.forEach((n) => { n.cx = n.x + n.w / 2; n.cy = n.y + n.h / 2; });

    // ---------- 마디 윤곽 ----------
    const ind = (n) => (n === F ? (F.shape === 'diamond' || F.shape === 'hex' ? Math.min(n.h * 0.2, n.w * 0.13) : 0)
      : n.shape === 'diamond' ? n.w / 2 : n.shape === 'hex' || n.shape === 'flag' ? Math.min(n.h * 0.3, n.w * 0.2) : 0);
    // y 높이에서 마디 왼쪽·오른쪽 끝 x
    const edgeX = (n, y, side) => {
      const i = ind(n), t = Math.min(1, Math.abs(y - n.cy) / (n.h / 2));
      if (n === F || n.shape === 'hex') return side > 0 ? n.x + n.w - i * t : n.x + i * t;
      if (n.shape === 'diamond') return side > 0 ? n.cx + (n.w / 2) * (1 - t) : n.cx - (n.w / 2) * (1 - t);
      if (n.shape === 'flag') return side > 0 ? n.x + n.w - i * (1 - t) : n.x;
      if (n.shape === 'stadium' || n.shape === 'circle') {
        const r = n.shape === 'circle' ? n.w / 2 : n.h / 2, dy = Math.abs(y - n.cy), dx = r - Math.sqrt(Math.max(0, r * r - dy * dy));
        return side > 0 ? n.x + n.w - dx : n.x + dx;
      }
      return side > 0 ? n.x + n.w : n.x;
    };
    const rad = parseFloat(ctx.css('--mark-radius')) || 0;
    const shapePath = (n) => {
      const { x, y, w, h } = n, i = ind(n);
      if (n === F || n.shape === 'hex') return i ? `M${x + i} ${y}H${x + w - i}L${x + w} ${y + h / 2}L${x + w - i} ${y + h}H${x + i}L${x} ${y + h / 2}Z` : null;
      if (n.shape === 'diamond') return `M${x + w / 2} ${y}L${x + w} ${y + h / 2}L${x + w / 2} ${y + h}L${x} ${y + h / 2}Z`;
      if (n.shape === 'flag') return `M${x} ${y}H${x + w}L${x + w - i} ${y + h / 2}L${x + w} ${y + h}H${x}Z`;
      if (n.shape === 'cyl') { const ry = fsz * 0.4; return `M${x} ${y + ry}A${w / 2} ${ry} 0 0 1 ${x + w} ${y + ry}V${y + h - ry}A${w / 2} ${ry} 0 0 1 ${x} ${y + h - ry}Z`; }
      return null;
    };

    // ---------- 선 ----------
    const lineG = [], labG = [], arrows = [];
    const sep = fsz * 0.95;
    const ports = (n, arr, side) => {
      // 바라는 높이(상대 마디 가운데)를 마디 안으로 자르고 겹치지 않게 벌림
      const lim = n.shape === 'diamond' ? n.h * 0.22 : n.h / 2 - Math.min(pad, n.h * 0.2);
      arr.forEach((a) => { a.want = ctx.clamp(a.other, n.cy - lim, n.cy + lim); });
      arr.sort((a, b) => a.want - b.want);
      arr.forEach((a, i) => { a.y = i ? Math.max(a.want, arr[i - 1].y + sep) : a.want; });
      const over = arr.length ? arr[arr.length - 1].y - (n.cy + lim) : 0;
      if (over > 0) arr.forEach((a) => { a.y = Math.max(n.cy - lim, a.y - over); });
      arr.forEach((a) => { a.e[side === 1 ? 'sy' : 'ty'] = a.y; });
    };
    const live = edges.filter((e) => vis(e.s) && vis(e.t) && !e.back);
    shown.forEach((n) => {
      ports(n, live.filter((e) => e.s === n).map((e) => ({ e, other: e.t.cy })), 1);
      ports(n, live.filter((e) => e.t === n).map((e) => ({ e, other: e.s.cy })), -1);
    });
    const arrowHead = (g, x, y, dir, cls, sw) => {
      const a = Math.max(fsz * 0.42, sw * 2.6), b = a * 0.78;
      const dd = dir === 'up' ? `M${x - b} ${y + a}L${x} ${y}L${x + b} ${y + a}` : `M${x - a} ${y - b}L${x} ${y}L${x - a} ${y + b}`;
      const p = ctx.el('path', { class: cls, d: dd }, g);
      p.style.strokeWidth = Math.max(2, sw * 0.9) + 'px';
      p.style.strokeDasharray = 'none';
      return p;
    };
    const lw = parseFloat(ctx.css('--line-width')) || 2.5;
    const styleLine = (p, e) => {
      const sw = e.thick ? lw * 1.8 : lw;
      p.style.strokeWidth = sw + 'px';
      if (e.dotted) p.style.strokeDasharray = `1 ${Math.round(sw * 2.6)}`;
      return sw;
    };
    const taken = shown.map((n) => ({ x: n.x, y: n.y, w: n.w, h: n.h, n }));
    const free = (b, own) => !taken.some((r) => r.n !== own && r.x < b.x + b.w && b.x < r.x + r.w && r.y < b.y + b.h && b.y < r.y + r.h);
    live.forEach((e) => {
      const toF = e.s === F || e.t === F, cls = 'viz-line' + (toF ? ' is-focus' : '');
      const g = ctx.el('g');
      if (!toF) g.style.opacity = 0.82;
      const x0 = edgeX(e.s, e.sy, 1), x1 = edgeX(e.t, e.ty, -1);
      const lwid = e.label ? ctx.measure(e.label, { size: ts, cls: 'viz-label' }) : 0;
      const xa = e.t.L - e.s.L > 1 ? colX[e.s.L + 1] : x1;
      const stub = Math.min(Math.max((xa - x0) * 0.3, lwid + ts * 0.9), (xa - x0) * 0.62), xs = x0 + stub;
      let dpath;
      if (e.t.L - e.s.L <= 1) {
        dpath = Math.abs(e.sy - e.ty) < 0.5 ? `M${x0} ${e.sy}H${x1}` : `M${x0} ${e.sy}H${xs}C${(xs + x1) / 2} ${e.sy} ${(xs + x1) / 2} ${e.ty} ${x1} ${e.ty}`;
      } else {
        // 층을 건너뛰는 선: 사이 마디를 피한 높이로 가로질러 감
        const mids = shown.filter((n) => n.L > e.s.L && n.L < e.t.L);
        let ly = e.ty;
        if (mids.some((n) => ly > n.y - 6 && ly < n.y + n.h + 6)) ly = e.ty >= cy ? Math.max(...mids.map((n) => n.y + n.h)) + vg * 0.6 : Math.min(...mids.map((n) => n.y)) - vg * 0.6;
        const xb = colX[e.t.L - 1] + colW[e.t.L - 1], m1 = (xs + xa) / 2, m2 = (xb + x1) / 2;
        dpath = `M${x0} ${e.sy}H${xs}C${m1} ${e.sy} ${m1} ${ly} ${xa} ${ly}H${xb}` + (Math.abs(ly - e.ty) < 0.5 ? `H${x1}` : `C${m2} ${ly} ${m2} ${e.ty} ${x1} ${e.ty}`);
      }
      const p = ctx.el('path', { class: cls, d: dpath }, g);
      const sw = styleLine(p, e);
      arrowHead(g, x1, e.ty, 'right', cls, sw);
      lineG.push(g);
      if (labelsOn && e.label && lwid <= stub - ts * 0.4) {
        const below = e.sy > e.s.cy + 1;
        const ly2 = below ? e.sy + sw / 2 + ts * 0.72 : e.sy - sw / 2 - ts * 0.72, lx = x0 + ts * 0.4;
        const bx = { x: lx, y: ly2 - ts * 0.6, w: lwid, h: ts * 1.2 };
        if (free(bx, e.s)) { taken.push(bx); labG.push(ctx.text(ctx.svg, e.label, { x: lx, y: ly2, size: ts, cls: toF ? 'viz-label is-focus' : 'viz-label', keep: false })); }
      }
    });

    // 되돌아가는 선: 마디 아래에서 나와 맨 아래 길로 돌아 들어감
    const backs = edges.filter((e) => e.back && vis(e.s) && vis(e.t));
    backs.forEach((e, k) => {
      const a = Math.min(e.s.L, e.t.L), b = Math.max(e.s.L, e.t.L);
      const span = shown.filter((n) => n.L >= a && n.L <= b);
      const lane = Math.min(H - 3, Math.max(...span.map((n) => n.y + n.h)) + fsz * 0.75 + k * fsz * 0.6);
      const sx = e.s.cx + (k % 2 ? -1 : 1) * k * fsz * 0.5, tx = e.t.cx + k * fsz * 0.5;
      const sb = e.s.y + e.s.h, tb = e.t.y + e.t.h, r = Math.min(fsz * 0.8, (lane - Math.max(sb, tb)) * 0.9, Math.abs(sx - tx) / 2);
      const dir = tx < sx ? -1 : 1;
      const dpath = `M${sx} ${sb}V${lane - r}Q${sx} ${lane} ${sx + dir * r} ${lane}H${tx - dir * r}Q${tx} ${lane} ${tx} ${lane - r}V${tb}`;
      const toF = e.s === F || e.t === F, cls = 'viz-line' + (toF ? ' is-focus' : '');
      const g = ctx.el('g');
      if (!toF) g.style.opacity = 0.82;
      const p = ctx.el('path', { class: cls, d: dpath }, g);
      const sw = styleLine(p, e);
      arrowHead(g, tx, tb, 'up', cls, sw);
      lineG.push(g);
      if (e.label) {
        const lwid = ctx.measure(e.label, { size: ts, cls: 'viz-label' }), lx = (sx + tx) / 2, ly2 = lane - sw / 2 - ts * 0.72;
        const bx = { x: lx - lwid / 2, y: ly2 - ts * 0.6, w: lwid, h: ts * 1.2 };
        if (labelsOn && lwid < Math.abs(sx - tx) - r * 2 && free(bx)) { taken.push(bx); labG.push(ctx.text(ctx.svg, e.label, { x: lx, y: ly2, size: ts, cls: 'viz-label', anchor: 'middle', keep: false })); }
      }
    });

    // 접은 층으로 이어지는 선: 판 끝에서 들어오고 나가는 토막만
    edges.forEach((e) => {
      if (e.back || e.s.gone || e.t.gone) return;
      const inS = vis(e.s), inT = vis(e.t);
      if (inS === inT) return;
      const g = ctx.el('g');
      g.style.opacity = 0.6;
      const p = ctx.el('path', { class: 'viz-line' }, g);
      const sw = styleLine(p, e);
      if (inT) {
        const y = e.t.cy, x1 = edgeX(e.t, y, -1), x0 = Math.max(0, colX[lo] - gbase);
        p.setAttribute('d', `M${x0} ${y}H${x1}`);
        arrowHead(g, x1, y, 'right', 'viz-line', sw);
      } else {
        const y = e.s.cy, x0 = edgeX(e.s, y, 1);
        p.setAttribute('d', `M${x0} ${y}H${Math.min(W, colX[hi] + colW[hi] + gbase)}`);
      }
      lineG.push(g);
    });

    // ---------- 마디 그리기 ----------
    const boxes = [];
    shown.forEach((n) => {
      if (n === F) return;
      const term = n.shape === 'stadium' || n.shape === 'circle';
      const st = spine.has(n) ? (term ? 2 : 0) : 3;
      const g = ctx.el('g');
      const dd = shapePath(n);
      if (dd) ctx.el('path', { class: ctx.step(st), d: dd }, g);
      else if (n.shape === 'circle') ctx.el('circle', { class: ctx.step(st), cx: n.cx, cy: n.cy, r: n.w / 2 }, g);
      else {
        const rr = n.shape === 'stadium' ? n.h / 2 : n.shape === 'round' ? Math.min(n.h * 0.3, fsz) : Math.max(rad * 1.5, 3);
        const rc = ctx.el('rect', { class: ctx.step(st), x: n.x, y: n.y, width: n.w, height: n.h, rx: rr }, g);
        if (n.shape === 'stadium' || n.shape === 'round') rc.style.rx = rr + 'px';
        if (n.shape === 'sub') {
          [n.x + pad * 0.45, n.x + n.w - pad * 0.45].forEach((sx) => { const l = ctx.el('path', { class: 'viz-outline', d: `M${sx} ${n.y}V${n.y + n.h}` }, g); l.style.opacity = 0.5; });
        }
      }
      if (!spine.has(n)) { const o = ctx.el('rect', { class: 'viz-outline is-plan', x: n.x, y: n.y, width: n.w, height: n.h, rx: Math.max(rad * 1.5, 3) }, g); if (dd || n.shape === 'circle' || n.shape === 'stadium') o.remove(); }
      const ls = n.p.ls, sub = n.p.sub && n.h >= ls.length * lh + ts * 1.45 + pad ? n.p.sub : '';
      const inner = n.shape === 'diamond' ? n.w * 0.5 : n.w - pad * 1.4;
      const tot = ls.length * lh + (sub ? ts * 1.4 : 0);
      let ty = n.cy - tot / 2 + lh / 2 + (n.shape === 'cyl' ? fsz * 0.2 : 0);
      ls.forEach((s) => { ctx.text(g, s, { x: n.cx, y: ty, size: fsz, cls: `viz-in-label on-s${st + 1}`, weight: 650, anchor: 'middle', maxW: inner, keep: false }); ty += lh; });
      if (sub) { const t = ctx.text(g, sub, { x: n.cx, y: ty - lh / 2 + ts * 0.82, size: ts, cls: `viz-in-label on-s${st + 1}`, anchor: 'middle', maxW: inner, keep: false }); t.style.opacity = 0.78; }
      boxes.push(g);
    });

    // ---------- 강조 마디: 면 + 숫자 ----------
    const fd = shapePath(F);
    const face = ctx.focusFill(ctx.svg, fd ? { d: fd } : { x: F.x, y: F.y, w: F.w, h: F.h, r: F.shape === 'stadium' ? Math.min(F.h / 2, F.w * 0.12) : Math.max(rad * 2.5, 6) }, { dir: 'x' });
    const fi = ind(F) * 0.85;
    const box = { x: F.x + fi, y: F.y, w: F.w - fi * 2, h: F.h };
    let res = null;
    if (typeof d.value === 'number' && isFinite(d.value)) {
      const big = Math.abs(d.value) >= 1e5;
      const base = { box, value: d.value, unit: d.unit || '', on: face, out: 'none', align: 'bl', format: big ? 'compact' : undefined, digits: 1 };
      res = ctx.numberIn(ctx.svg, { ...base, label: F.nm, sub: F.sub || undefined, min: ctx.fs(30), shrink: false });
      if (!res.g) res = ctx.numberIn(ctx.svg, { ...base, label: F.nm, min: ctx.fs(24), shrink: false });
      if (!res.g) res = ctx.numberIn(ctx.svg, { ...base, min: ctx.fs(20) });
    }
    if (!res || !res.g) {
      // 숫자가 없으면 이름을 면 안에 크게
      const g = ctx.el('g');
      const ns = ctx.fs(Math.min(box.h * 0.2, 34));
      const nl = ctx.wrap(F.nm, box.w - pad * 2, { size: ns, cls: 'viz-in-name' }, 2);
      let ty = box.y + box.h / 2 - ((nl.length - 1) * ns * 1.2) / 2 - (F.sub ? ts * 0.7 : 0);
      nl.forEach((s) => { ctx.text(g, s, { x: F.cx, y: ty, size: ns, cls: 'viz-in-name ' + ctx.onClass(face, F.cx, ty), anchor: 'middle', keep: false }); ty += ns * 1.2; });
      if (F.sub) ctx.text(g, F.sub, { x: F.cx, y: ty - ns * 0.6 + ts * 0.9, size: ts, cls: 'viz-in-sub ' + ctx.onClass(face, F.cx, ty), anchor: 'middle', maxW: box.w - pad * 2, keep: false });
      res = { g };
    }

    // ---------- 접은 것 알림 ----------
    const hint = [];
    const leftN = nodes.filter((n) => !n.gone && n.L < lo).length, rightN = nodes.filter((n) => !n.gone && n.L > hi).length;
    if (leftN) hint.push(ctx.text(ctx.svg, `앞 ${leftN}단계`, { x: 0, y: ts * 0.75, size: ts, cls: 'viz-tick', keep: false }));
    if (rightN) hint.push(ctx.text(ctx.svg, `뒤 ${rightN}단계`, { x: W, y: ts * 0.75, size: ts, cls: 'viz-tick', anchor: 'end', keep: false }));
    const moreN = cutN + hiddenOff;
    if (moreN) hint.push(ctx.text(ctx.svg, `외 ${moreN}개`, { x: W, y: H - ts * 0.6, size: ts, cls: 'viz-tick', anchor: 'end', keep: false }));

    // 순서: 선 아래, 마디, 강조 면, 숫자
    [...lineG].forEach((g) => ctx.svg.insertBefore(g, ctx.svg.firstChild));
    const t1 = ctx.enter(face, { kind: 'grow', axis: 'y', origin: 'center', delay: 60, duration: 420 });
    const t2 = ctx.enter(res.g, { kind: 'fade', dy: 6, delay: t1 - 180, duration: 320 });
    const t3 = ctx.enter(boxes, { kind: 'fade', delay: 120, stagger: 35, duration: 280 });
    ctx.enter([...lineG, ...labG, ...hint], { kind: 'fade', delay: Math.max(t2, t3) - 250, duration: 300 });
  }
});
