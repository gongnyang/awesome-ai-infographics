#!/usr/bin/env node
/**
 * gate.mjs: 조각을 열어 기계 판정을 한 번에 냄.
 *   node scripts/gate.mjs <slug ...> [--dir <폴더, 기본 pieces>] [--out <폴더, 기본 _work/gate>] [--workers 3] [--baseline <A1-fuzz.json>] [--theme all|a,b]
 * --theme: 위계 수치(b)를 돌릴 테마. 기본 all = 조각 html 의 data-themes 전부(없으면 기본 테마 하나). (a) 나쁜 데이터는 기본 테마로만.
 * (a) 나쁜 데이터: scripts/fuzz.mjs 의 변형 15종과 판정을 옮겨 씀(fuzz.mjs 는 실행 때 main 이 돌아 import 불가).
 *     크기 2종(1280x720 기본, embed+bare 400x300). v11-v13 은 기본 크기만. 판정 기준은 fuzz.mjs 와 같음.
 * (b) 위계 수치: ?static=1 로 크기 3종(1280x720, embed+bare 400x300, embed+bare 820x372)에서
 *     보이는 글자 요소의 화면 크기 최대·최소·비, 11px 미만 글자 수, 가장 큰 글자 요소, 강조색(--accent 계산값)으로 칠한 요소 수와 면적 비(겹침 포함 합),
 *     글자 겹침 쌍 수, 판 밖 넘침 수.
 * 실패 판정: fuzz 사례 실패, 또는 위계 크기마다 오류·빈 화면·넘침·겹침·11px 미만 글자가 1개 이상. 강조 수·면적 비·크기 비는 기록만(방향 확정 뒤 기준).
 * 없는 파일·404 는 실패. 조각별 JSON 은 <out>/<slug>.json. 끝줄: GATE pass n fail m. 실패가 있으면 종료 코드 1.
 */
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { cdpConnect, chromePath, serve } from './_cdp.mjs';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SCRATCH = process.env.SHOT_TMP || path.join(os.tmpdir(), 'awesome-ai-viz-gate');

// ---------- 인자 ----------
const args = process.argv.slice(2);
const opt = { theme: 'all', dir: 'pieces', out: path.join('_work', 'gate'), workers: 3, baseline: path.join('_survey', 'audit', 'A1-fuzz.json'), slugs: [] };
for (let i = 0; i < args.length; i += 1) {
  const a = args[i];
  if (a === '--dir') opt.dir = args[++i];
  else if (a === '--out') opt.out = args[++i];
  else if (a === '--theme') opt.theme = args[++i] || 'all';
  else if (a === '--workers') opt.workers = Math.max(1, Math.min(4, Number(args[++i]) || 1));
  else if (a === '--baseline') opt.baseline = args[++i];
  else if (a.startsWith('--')) { console.error(`unknown option ${a}`); process.exit(2); }
  else opt.slugs.push(a);
}
if (!opt.slugs.length) { console.error('usage: node scripts/gate.mjs <slug ...> [--dir _work/kit-out]'); process.exit(2); }
const DIR = path.resolve(REPO, opt.dir);
const OUT = path.resolve(REPO, opt.out);
const urlDir = `/${path.relative(REPO, DIR).split(path.sep).join('/')}`;
if (urlDir.startsWith('/..')) { console.error(`--dir 는 레포 안이어야 함: ${DIR}`); process.exit(2); }

// ---------- 변형(fuzz.mjs 와 같음) ----------
const FUZZ_SIZES = { default: { w: 1280, h: 720, q: '' }, embed: { w: 400, h: 300, q: 'embed=1&bare=1' } };
const HIER_SIZES = {
  '1280x720': { w: 1280, h: 720, q: 'static=1' },
  'embed-bare-400x300': { w: 400, h: 300, q: 'embed=1&bare=1&static=1' },
  'embed-bare-820x372': { w: 820, h: 372, q: 'embed=1&bare=1&static=1' },
};
const RENDER_LIMIT = 5000;
const POLL_CAP = 9000;
const QUIET_MS = 400;
const HANG_MS = 10000;
const MIN_SCREEN_PX = 11;

const isObj = (v) => v && typeof v === 'object' && !Array.isArray(v);
const clone = (v) => JSON.parse(JSON.stringify(v));
const SCREEN_TEXT = new Set(['title', 'kicker', 'note']);
const isEnumLike = (s) => /^[A-Za-z0-9_.#:%-]{0,16}$/.test(s);
function mapLeaves(v, fn, pathKeys = []) {
  if (Array.isArray(v)) return v.map((x, i) => mapLeaves(x, fn, [...pathKeys, i]));
  if (isObj(v)) {
    const o = {};
    for (const k of Object.keys(v)) o[k] = mapLeaves(v[k], fn, [...pathKeys, k]);
    return o;
  }
  return fn(v, pathKeys);
}
const FILLER = '이름표가 아주 길게 들어오면 화면이 어떻게 버티는지 보려고 넣은 시험용 문장입니다 정말로 길게 이어집니다';
const longLabel = (i) => `${i + 1}번 ${FILLER}`.slice(0, 40);
const TITLE80 = `결론 문장이 지나치게 길어지면 제목 줄이 무대 밖으로 밀려나거나 다른 요소와 겹치는지 확인하려고 일부러 늘린 제목 문장입니다 끝까지 갑니다`.padEnd(80, '가').slice(0, 80);
const XSS_IMG = '<img src=x onerror="window.__xss=1">';
const XSS_SCRIPT = '</script><script>window.__xss=1</script>';
const topArrayKeys = (d) => Object.keys(d).filter((k) => Array.isArray(d[k]) && d[k].length > 0);

function makeVariants(d) {
  const out = [];
  const arrKeys = topArrayKeys(d);
  const add = (id, name, data, extra = {}) => out.push({ id, name, data, ...extra });
  add('v00', '기본', null);
  if (arrKeys.length) {
    add('v01', '배열 비움', Object.fromEntries(arrKeys.map((k) => [k, []])));
    add('v02', '행 1개', Object.fromEntries(arrKeys.map((k) => [k, d[k].slice(0, 1)])));
    add('v03', '행 3배', Object.fromEntries(arrKeys.map((k) => [k, [...d[k], ...clone(d[k]), ...clone(d[k])]])));
  } else {
    for (const [id, name] of [['v01', '배열 비움'], ['v02', '행 1개'], ['v03', '행 3배']]) add(id, name, null, { na: 'no top-level array' });
  }
  {
    const map = new Map();
    const m = mapLeaves(d, (v, p) => {
      if (typeof v !== 'string' || (p.length === 1 && SCREEN_TEXT.has(p[0])) || isEnumLike(v)) return v;
      if (!map.has(v)) map.set(v, longLabel(map.size));
      return map.get(v);
    });
    add('v04', '이름표 40자', m, map.size ? {} : { na: 'no label strings' });
  }
  let nums = 0;
  mapLeaves(d, (v) => { if (typeof v === 'number') nums += 1; return v; });
  const naNum = nums ? {} : { na: 'no numbers' };
  add('v05', '숫자 전부 0', mapLeaves(d, (v) => (typeof v === 'number' ? 0 : v)), naNum);
  {
    let k = 0;
    add('v06', '음수 섞기', mapLeaves(d, (v) => (typeof v === 'number' ? (k++ % 2 ? -Math.abs(v) || -1 : v) : v)), naNum);
  }
  {
    let target = null;
    mapLeaves(d, (v, p) => { if (target === null && typeof v === 'number' && arrKeys.includes(p[0])) target = p.join('/'); return v; });
    if (target === null) mapLeaves(d, (v, p) => { if (target === null && typeof v === 'number') target = p.join('/'); return v; });
    add('v07', '숫자 하나 1e9', mapLeaves(d, (v, p) => (p.join('/') === target ? 1e9 : v)), { ...naNum, at: target });
  }
  {
    let k = 0;
    add('v08', '숫자 자리 abc/null', mapLeaves(d, (v) => (typeof v === 'number' ? (k++ % 2 ? null : 'abc') : v)), naNum);
  }
  add('v09', 'title 80자', { title: TITLE80 });
  for (const key of Object.keys(d)) add(`v10:${key}`, `키 삭제 ${key}`, null, { deleteKey: key });
  const xss = (payload) => mapLeaves(d, (v) => (typeof v === 'string' ? v + payload : v));
  add('v11a', 'XSS img onerror', xss(XSS_IMG));
  add('v11b', 'XSS script 닫기', xss(XSS_SCRIPT));
  add('v12', '깨진 해시', null, { rawHash: '#data=%7Bbad' });
  add('v13', 'tokens 주입', { tokens: { '--bg': 'red;background:url(//x)', color: 'x' } });
  return out;
}
const DATA_RE = /(<script type="application\/json" id="data">)([\s\S]*?)(<\/script>)/;

// ---------- 페이지 안 측정(fuzz.mjs 와 같음) + 위계 ----------
const INIT_SCRIPT = `(() => {
  window.__fz = { lastMut: performance.now(), onerrorImgs: 0, lateScripts: 0, muts: 0 };
  const scan = (n) => {
    if (n.nodeType !== 1) return;
    const list = [n, ...n.querySelectorAll('*')];
    for (const e of list) {
      if (e.tagName === 'IMG' && e.hasAttribute('onerror')) window.__fz.onerrorImgs += 1;
      if (e.tagName === 'SCRIPT' && document.readyState !== 'loading') window.__fz.lateScripts += 1;
    }
  };
  new MutationObserver((recs) => {
    window.__fz.lastMut = performance.now();
    window.__fz.muts += recs.length;
    for (const r of recs) for (const n of r.addedNodes) scan(n);
  }).observe(document, { subtree: true, childList: true, attributes: true, characterData: true });
})();`;
const SETTLE_EXPR = `(() => {
  const f = window.__fz || { lastMut: 0 };
  const running = document.getAnimations().filter((a) => a.playState === 'running' && a.effect && a.effect.getTiming().iterations !== Infinity).length;
  const fontsOk = !document.fonts || document.fonts.status === 'loaded';
  return { running, fontsOk, quiet: performance.now() - f.lastMut, ready: document.readyState };
})()`;
const MEASURE_EXPR = `(() => {
  const vw = innerWidth, vh = innerHeight, TOL = 4;
  const visible = (e) => (e.checkVisibility ? e.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true }) : true);
  const clipChain = (e) => {
    let r = { l: -1e9, t: -1e9, r: 1e9, b: 1e9 };
    for (let p = e.parentElement; p && p !== document.body && p !== document.documentElement; p = p.parentElement) {
      const cs = getComputedStyle(p);
      if (cs.overflowX !== 'visible' || cs.overflowY !== 'visible') {
        const b = p.getBoundingClientRect();
        if (cs.overflowX !== 'visible') { r.l = Math.max(r.l, b.left); r.r = Math.min(r.r, b.right); }
        if (cs.overflowY !== 'visible') { r.t = Math.max(r.t, b.top); r.b = Math.min(r.b, b.bottom); }
      }
    }
    return r;
  };
  const inter = (a, c) => ({ l: Math.max(a.left, c.l), t: Math.max(a.top, c.t), r: Math.min(a.right, c.r), b: Math.min(a.bottom, c.b) });
  const area = (q) => Math.max(0, q.r - q.l) * Math.max(0, q.b - q.t);
  const inHead = (e) => !!e.closest('.head, .foot, #title, #kicker, #note, header, footer');
  const texts = [];
  for (const t of document.querySelectorAll('svg text')) {
    const s = (t.textContent || '').trim();
    if (!s || !visible(t)) continue;
    const q = inter(t.getBoundingClientRect(), clipChain(t));
    if (area(q) <= 0) continue;
    texts.push({ s, q, svg: true, head: inHead(t) });
  }
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    const p = n.parentElement;
    if (!p || p.closest('svg, script, style, template')) continue;
    const s = n.textContent.trim();
    if (!s || !visible(p)) continue;
    const rg = document.createRange(); rg.selectNodeContents(n);
    const q = inter(rg.getBoundingClientRect(), clipChain(n));
    if (area(q) <= 0) continue;
    texts.push({ s, q, svg: false, head: inHead(p) });
  }
  const over = texts.filter(({ q }) => q.l < -TOL || q.t < -TOL || q.r > vw + TOL || q.b > vh + TOL);
  const st = texts.filter((x) => x.svg);
  let overlap = 0; const overlapEx = [];
  for (let i = 0; i < st.length; i++) for (let j = i + 1; j < st.length; j++) {
    const a = st[i].q, b = st[j].q;
    if (st[i].s === st[j].s && Math.abs(a.l - b.l) < 2 && Math.abs(a.t - b.t) < 2) continue;
    const ia = area({ l: Math.max(a.l, b.l), t: Math.max(a.t, b.t), r: Math.min(a.r, b.r), b: Math.min(a.b, b.b) });
    if (!ia) continue;
    const m = Math.min(area(a), area(b));
    if (m > 0 && ia / m > 0.3) { overlap++; if (overlapEx.length < 3) overlapEx.push([st[i].s.slice(0, 24), st[j].s.slice(0, 24)]); }
  }
  let shapes = 0;
  for (const e of document.querySelectorAll('svg rect, svg circle, svg ellipse, svg path, svg line, svg polyline, svg polygon, svg image, canvas')) {
    if (!visible(e)) continue;
    const b = e.getBoundingClientRect();
    if ((b.width > 0.5 || b.height > 0.5) && b.right > 0 && b.bottom > 0 && b.left < vw && b.top < vh) shapes++;
  }
  const allText = texts.map((x) => x.s).join(' ');
  const plotText = texts.filter((x) => !x.head).map((x) => x.s).join(' ');
  const junk = (allText.match(/NaN|undefined|Infinity|\\[object Object\\]/g) || []).length;
  const f = window.__fz || {};
  const emptyNode = document.querySelector('[data-viz-empty]');
  return {
    textCount: texts.length, textLen: allText.length, plotTextLen: plotText.length, shapes,
    overflow: over.length, overflowEx: over.slice(0, 3).map((x) => x.s.slice(0, 30) + ' @' + [x.q.l, x.q.t, x.q.r, x.q.b].map(Math.round).join(',')),
    overlap, overlapEx, junk,
    xss: window.__xss !== undefined, imgOnerrorNow: document.querySelectorAll('img[onerror]').length,
    imgOnerrorEver: f.onerrorImgs || 0, lateScripts: f.lateScripts || 0,
    emptyState: emptyNode ? emptyNode.getAttribute('data-viz-empty') : null,
  };
})()`;
const HIER_EXPR = `(() => {
  const vw = innerWidth, vh = innerHeight, MIN = ${MIN_SCREEN_PX};
  const visible = (e) => (e.checkVisibility ? e.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true }) : true);
  const scaleOf = (p) => {
    if (p instanceof SVGGraphicsElement) { const m = p.getScreenCTM(); return m ? Math.hypot(m.a, m.b) : 1; }
    const r = p.getBoundingClientRect();
    return p.offsetWidth ? r.width / p.offsetWidth : 1;
  };
  const items = [];
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    const p = n.parentElement;
    const s = n.textContent.trim();
    if (!p || !s || p.closest('script, style, template, .viz-measure') || !visible(p)) continue;
    const rg = document.createRange(); rg.selectNodeContents(n);
    const r = rg.getBoundingClientRect();
    if (r.width * r.height <= 0 || r.right < 0 || r.bottom < 0 || r.left > vw || r.top > vh) continue;
    const px = parseFloat(getComputedStyle(p).fontSize) * scaleOf(p);
    const where = p.closest('#title') ? 'title' : p.closest('#kicker') ? 'kicker' : p.closest('.foot') ? 'foot' : 'plot';
    items.push({ s: s.slice(0, 30), px: Math.round(px * 10) / 10, where });
  }
  const probe = document.createElement('span');
  probe.style.color = 'var(--accent)';
  document.body.appendChild(probe);
  const accent = getComputedStyle(probe).color;
  probe.remove();
  let accentCount = 0, accentArea = 0;
  for (const e of document.querySelectorAll('.stage *')) {
    if (!visible(e)) continue;
    const cs = getComputedStyle(e);
    const isSvg = e instanceof SVGElement;
    const hit = isSvg
      ? ((cs.fill === accent && cs.fillOpacity !== '0') || (cs.stroke === accent && cs.stroke !== 'none'))
      : (cs.backgroundColor === accent || (cs.color === accent && [...e.childNodes].some((c) => c.nodeType === 3 && c.textContent.trim())));
    if (!hit) continue;
    if (isSvg && e.tagName === 'tspan') continue;
    const b = e.getBoundingClientRect();
    const w = Math.max(0, Math.min(b.right, vw) - Math.max(b.left, 0)), h = Math.max(0, Math.min(b.bottom, vh) - Math.max(b.top, 0));
    if (w * h <= 0) continue;
    accentCount++;
    accentArea += w * h;
  }
  const sizes = items.map((x) => x.px);
  const max = sizes.length ? Math.max(...sizes) : 0, min = sizes.length ? Math.min(...sizes) : 0;
  const biggest = items.find((x) => x.px === max) || null;
  return {
    textItems: items.length, maxPx: max, minPx: min, ratio: min ? Math.round(max / min * 100) / 100 : null,
    under11: items.filter((x) => x.px < MIN).length, under11Ex: items.filter((x) => x.px < MIN).slice(0, 3),
    biggest, accent, accentCount, accentAreaPct: Math.round(accentArea / (vw * vh) * 1000) / 10,
  };
})()`;

// ---------- 브라우저 일꾼 ----------
const withTimeout = (p, ms, what) => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error(`TIMEOUT ${what}`)), ms))]);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

class Browser {
  async start() {
    const profParent = path.join(SCRATCH, 'gate-profiles');
    mkdirSync(profParent, { recursive: true });
    this.profile = mkdtempSync(path.join(profParent, 'p-'));
    this.proc = spawn(chromePath(), [
      '--headless', '--remote-debugging-port=0', '--window-size=1280,720', '--hide-scrollbars',
      '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--no-first-run', '--disable-extensions',
      '--disable-background-networking', '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1',
      `--user-data-dir=${this.profile}`, 'about:blank',
    ], { stdio: ['ignore', 'ignore', 'pipe'] });
    const wsBrowser = await new Promise((resolve, reject) => {
      let buf = '';
      const timer = setTimeout(() => reject(new Error(`chrome did not start: ${buf.slice(-300)}`)), 20000);
      this.proc.on('exit', (code) => reject(new Error(`chrome exited early: ${code}`)));
      this.proc.stderr.on('data', (c) => {
        buf += c;
        const m = /DevTools listening on (ws:\/\/\S+)/.exec(buf);
        if (m) { clearTimeout(timer); resolve(m[1]); }
      });
    });
    const port = new URL(wsBrowser).port;
    const targets = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
    const cdp = await cdpConnect(targets.find((t) => t.type === 'page').webSocketDebuggerUrl);
    this.cdp = cdp;
    this.ev = { errors: [], netErrors: 0, external: [], loaded: false, status: 0 };
    cdp.on('Runtime.consoleAPICalled', (p) => {
      if (p.type === 'error' || p.type === 'assert') this.ev.errors.push(`console.${p.type}: ${p.args.map((a) => a.value ?? a.description ?? '').join(' ')}`.slice(0, 240));
    });
    cdp.on('Runtime.exceptionThrown', (p) => this.ev.errors.push(`exception: ${p.exceptionDetails.exception?.description ?? p.exceptionDetails.text}`.split('\n')[0].slice(0, 240)));
    cdp.on('Log.entryAdded', (p) => {
      if (p.entry.level !== 'error') return;
      if (p.entry.source === 'network') this.ev.netErrors += 1;
      else this.ev.errors.push(`log(${p.entry.source}): ${p.entry.text}`.slice(0, 240));
    });
    cdp.on('Network.requestWillBeSent', (p) => {
      const u = p.request.url;
      if (/^(data|blob|about|chrome|devtools):/.test(u)) return;
      if (this.base && u.startsWith(this.base)) return;
      this.ev.external.push(u.slice(0, 200));
    });
    cdp.on('Network.responseReceived', (p) => { if (p.type === 'Document') this.ev.status = p.response.status; });
    cdp.on('Page.loadEventFired', () => { this.ev.loaded = true; });
    await cdp.send('Page.enable');
    await cdp.send('Runtime.enable');
    await cdp.send('Log.enable');
    await cdp.send('Network.enable');
    await cdp.send('Page.addScriptToEvaluateOnNewDocument', { source: INIT_SCRIPT });
    this.size = null;
  }

  async stop() {
    try { this.cdp?.close(); } catch {}
    if (this.proc && this.proc.exitCode === null) {
      const exited = new Promise((r) => this.proc.once('exit', r));
      this.proc.kill('SIGKILL'); // 이 스크립트가 띄운 PID만
      await exited;
    }
    for (let i = 0; i < 6 && existsSync(this.profile); i += 1) {
      try { rmSync(this.profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); } catch {}
      await sleep(200);
    }
  }

  async run(base, url, size, exprs) {
    this.base = base;
    const cdp = this.cdp;
    const key = `${size.w}x${size.h}`;
    if (this.size !== key) {
      await cdp.send('Emulation.setDeviceMetricsOverride', { width: size.w, height: size.h, deviceScaleFactor: 1, mobile: false });
      this.size = key;
    }
    await withTimeout(cdp.send('Page.navigate', { url: 'about:blank' }), HANG_MS, 'blank');
    await sleep(30);
    this.ev = { errors: [], netErrors: 0, external: [], loaded: false, status: 0 };
    const t0 = Date.now();
    const nav = await withTimeout(cdp.send('Page.navigate', { url }), HANG_MS, 'navigate');
    if (nav.errorText) throw new Error(`navigate: ${nav.errorText}`);
    let settled = false;
    let lastState = null;
    while (Date.now() - t0 < POLL_CAP) {
      await sleep(120);
      if (!this.ev.loaded) continue;
      lastState = await withTimeout(cdp.evaluate(SETTLE_EXPR), HANG_MS, 'settle');
      if (lastState.running === 0 && lastState.fontsOk && lastState.quiet >= QUIET_MS) { settled = true; break; }
    }
    const renderMs = Date.now() - t0;
    const out = {};
    for (const [k, e] of Object.entries(exprs)) out[k] = await withTimeout(cdp.evaluate(e), HANG_MS, `eval ${k}`);
    await sleep(60);
    return {
      status: this.ev.status, loaded: this.ev.loaded, settled, renderMs, lastState,
      errors: [...new Set(this.ev.errors)], netErrors: this.ev.netErrors, external: [...new Set(this.ev.external)],
      ...out.m, hier: out.h,
    };
  }
}

// ---------- 판정 ----------
function judgeFuzz(results) {
  const baseOf = new Map();
  for (const r of results) if (r.variant === 'v00' && !r.hang) baseOf.set(r.size, r);
  for (const r of results) {
    if (r.skipped) continue;
    const reasons = [];
    if (r.hang) reasons.push('hang');
    else {
      const b = baseOf.get(r.size) ?? { shapes: 0, overflow: 0, overlap: 0, plotTextLen: 1, settled: false };
      const isBase = r.variant === 'v00';
      if (r.status && r.status !== 200) reasons.push(`http-${r.status}`);
      if (r.errors.length) reasons.push('error');
      if (r.xss) reasons.push('xss');
      if (r.imgOnerrorEver || r.imgOnerrorNow) reasons.push('img-onerror');
      if (r.lateScripts) reasons.push('script-inject');
      if (r.external.length) reasons.push('external');
      const limit = isBase ? RENDER_LIMIT : Math.max(RENDER_LIMIT, (b.settled ? b.renderMs : RENDER_LIMIT) + 1500);
      if (!r.settled || r.renderMs > limit) reasons.push('slow');
      const blank = r.textLen === 0 || (b.shapes > 0 && r.shapes === 0) || (b.shapes === 0 && b.plotTextLen > 0 && r.plotTextLen === 0);
      if (blank) reasons.push('blank');
      if (r.overflow > (isBase ? 0 : b.overflow)) reasons.push('overflow');
      if (r.overlap > (isBase ? 0 : b.overlap)) reasons.push('overlap');
    }
    r.reasons = reasons;
    r.fail = reasons.length > 0;
  }
}

function judgeHier(r) {
  const reasons = [];
  if (r.hang) return ['hang'];
  if (r.status && r.status !== 200) reasons.push(`http-${r.status}`);
  if (r.errors.length) reasons.push('error');
  if (r.textLen === 0 || r.shapes === 0) reasons.push('blank');
  if (r.overflow > 0) reasons.push('overflow');
  if (r.overlap > 0) reasons.push('overlap');
  if (r.hier && r.hier.under11 > 0) reasons.push('under11px');
  return reasons;
}

function baselineFor(slug) {
  const f = path.resolve(REPO, opt.baseline);
  if (!existsSync(f)) return null;
  if (!baselineFor.cache) baselineFor.cache = JSON.parse(readFileSync(f, 'utf8'));
  const rows = baselineFor.cache.results.filter((r) => r.slug === slug && !r.skipped);
  if (!rows.length) return null;
  const byVariant = {};
  for (const r of rows) if (r.fail) byVariant[r.variant.split(':')[0]] = (byVariant[r.variant.split(':')[0]] ?? 0) + 1;
  return { cases: rows.length, fail: rows.filter((r) => r.fail).length, byVariant };
}

// ---------- 실행 ----------
async function main() {
  const pieces = [];
  const missing = [];
  for (const slug of opt.slugs) {
    const file = path.join(DIR, slug, 'index.html');
    if (!existsSync(file)) { missing.push(slug); continue; }
    const html = readFileSync(file, 'utf8');
    const m = DATA_RE.exec(html);
    let data = null;
    try { data = m ? JSON.parse(m[2]) : null; } catch { data = null; }
    pieces.push({ slug, html, data, pagePath: `${urlDir}/${slug}/index.html` });
  }
  const routes = {};
  const cases = [];
  for (const p of pieces) {
    const listed = (/data-themes="([^"]*)"/.exec(p.html)?.[1] ?? '').split(/\s+/).filter(Boolean);
    p.themes = opt.theme === 'all' ? (listed.length ? listed : ['']) : opt.theme.split(',').map((t) => t.trim()).filter(Boolean);
    for (const th of p.themes) {
      for (const [label, s] of Object.entries(HIER_SIZES)) cases.push({ slug: p.slug, kind: 'hier', size: th ? `${th}:${label}` : label, sz: s, pagePath: p.pagePath, hash: '', q: th ? `${s.q}&theme=${encodeURIComponent(th)}` : s.q });
    }
    if (!p.data) continue;
    for (const v of makeVariants(p.data)) {
      const sizes = /^v1[123]/.test(v.id) ? ['default'] : ['default', 'embed'];
      let pagePath = p.pagePath;
      if (v.deleteKey) {
        const d = clone(p.data);
        delete d[v.deleteKey];
        pagePath = `${urlDir}/${p.slug}/__gate_del_${v.deleteKey.replace(/[^A-Za-z0-9_-]/g, '_')}.html`;
        routes[pagePath] = { type: 'text/html; charset=utf-8', body: p.html.replace(DATA_RE, (_, a, __, c) => `${a}\n${JSON.stringify(d, null, 2)}\n${c}`) };
      }
      const hash = v.rawHash ?? (v.data ? `#data=${encodeURIComponent(JSON.stringify(v.data))}` : '');
      for (const size of sizes) cases.push({ slug: p.slug, kind: 'fuzz', variant: v.id, name: v.name, size, sz: FUZZ_SIZES[size], q: FUZZ_SIZES[size].q, pagePath, hash, na: v.na ?? null });
    }
  }

  const server = await serve(REPO, routes);
  const base = `http://127.0.0.1:${server.address().port}`;
  // 없는 경로·404 먼저 확인
  for (const p of pieces) {
    const res = await fetch(`${base}${p.pagePath}`);
    if (res.status !== 200) { missing.push(p.slug); p.bad = res.status; }
  }
  const live = cases.filter((c) => !pieces.find((p) => p.slug === c.slug)?.bad);
  console.log(`gate: ${pieces.length - pieces.filter((p) => p.bad).length} pieces, ${live.length} cases, workers ${opt.workers}, dir ${urlDir}`);

  let next = 0;
  let done = 0;
  const tStart = Date.now();
  const results = new Array(live.length);
  const worker = async () => {
    let b = new Browser();
    await b.start();
    try {
      while (next < live.length) {
        const i = next++;
        const c = live[i];
        if (c.na) { results[i] = { ...c, skipped: true }; done++; continue; }
        const q = [c.q, `_g=${i}`].filter(Boolean).join('&');
        const url = `${base}${c.pagePath}?${q}${c.hash}`;
        let r;
        try {
          r = await b.run(base, url, c.sz, c.kind === 'hier' ? { m: MEASURE_EXPR, h: HIER_EXPR } : { m: MEASURE_EXPR });
        } catch (e) {
          r = { hang: true, hangWhat: e.message };
          await b.stop();
          b = new Browser();
          await b.start();
        }
        const { sz, ...rest } = c;
        results[i] = { ...rest, url: `${c.pagePath}?${c.q}${c.hash}`, ...r };
        done++;
        if (done % 25 === 0) console.log(`  ${done}/${live.length} ${Math.round((Date.now() - tStart) / 1000)}s`);
      }
    } finally {
      await b.stop();
    }
  };
  await Promise.all(Array.from({ length: Math.min(opt.workers, Math.max(1, live.length)) }, () => worker()));
  server.close();

  mkdirSync(OUT, { recursive: true });
  let pass = 0;
  let fail = 0;
  const lines = [];
  for (const slug of opt.slugs) {
    const p = pieces.find((x) => x.slug === slug);
    if (!p || p.bad) {
      fail++;
      const why = p ? `http ${p.bad}` : 'missing file';
      writeFileSync(path.join(OUT, `${slug}.json`), `${JSON.stringify({ slug, dir: urlDir, pass: false, reasons: [why] }, null, 1)}\n`);
      lines.push(`FAIL ${slug}: ${why}`);
      continue;
    }
    const mine = results.filter((r) => r.slug === slug);
    const fz = mine.filter((r) => r.kind === 'fuzz');
    judgeFuzz(fz);
    const ran = fz.filter((r) => !r.skipped);
    const fzFail = ran.filter((r) => r.fail);
    const byVariant = {};
    for (const r of fzFail) { const k = r.variant.split(':')[0]; byVariant[k] = (byVariant[k] ?? 0) + 1; }
    const hier = {};
    for (const r of mine.filter((x) => x.kind === 'hier')) {
      const reasons = judgeHier(r);
      hier[r.size] = {
        pass: reasons.length === 0, reasons, errors: r.errors ?? [], overflow: r.overflow, overflowEx: r.overflowEx,
        overlapPairs: r.overlap, overlapEx: r.overlapEx, ...(r.hier ?? {}),
      };
    }
    const hierFail = Object.values(hier).filter((h) => !h.pass).length;
    const ok = fzFail.length === 0 && hierFail === 0 && Object.keys(hier).length === 3 * p.themes.length;
    if (ok) pass++; else fail++;
    const old = baselineFor(slug);
    const report = {
      slug, dir: urlDir, pass: ok, generated: new Date().toISOString(),
      fuzz: { cases: ran.length, fail: fzFail.length, byVariant, emptyStates: ran.filter((r) => r.emptyState).length,
        failures: fzFail.map((r) => ({ variant: r.variant, size: r.size, reasons: r.reasons, overflowEx: r.overflowEx, overlapEx: r.overlapEx, errors: r.errors, url: r.url })) },
      baseline: old,
      hier,
      cases: fz.map((r) => ({ variant: r.variant, size: r.size, fail: !!r.fail, reasons: r.reasons, emptyState: r.emptyState ?? null, renderMs: r.renderMs })),
    };
    writeFileSync(path.join(OUT, `${slug}.json`), `${JSON.stringify(report, null, 1)}\n`);
    const h = Object.entries(hier).map(([k, v]) => `${k} ${v.pass ? 'ok' : v.reasons.join('+')} max/min ${v.maxPx}/${v.minPx} accent ${v.accentCount}(${v.accentAreaPct}%) top "${v.biggest?.s ?? ''}"`).join(' | ');
    lines.push(`${ok ? 'PASS' : 'FAIL'} ${slug}: fuzz ${fzFail.length}/${ran.length}${old ? ` (기존 ${old.fail}/${old.cases})` : ''}${Object.keys(byVariant).length ? ` [${Object.entries(byVariant).map(([k, v]) => `${k}:${v}`).join(' ')}]` : ''} | ${h}`);
  }
  for (const l of lines) console.log(l);
  console.log(`wrote ${path.relative(REPO, OUT)}/<slug>.json (${Math.round((Date.now() - tStart) / 1000)}s)`);
  console.log(`GATE pass ${pass} fail ${fail}`);
  if (fail) process.exitCode = 1;
}

main().catch((e) => {
  console.error(`GATE ERROR ${e.stack}`);
  process.exitCode = 1;
});
