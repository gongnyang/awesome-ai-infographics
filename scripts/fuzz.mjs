#!/usr/bin/env node
/**
 * fuzz.mjs: 조각마다 나쁜 데이터를 #data= 로 넣어 열고 깨지는 곳을 기계로 판정.
 *   node scripts/fuzz.mjs [--only slug1,slug2] [--workers 4] [--embed-all | --embed-min] [--out-json <file>] [--out-md <file>]
 * 기본 데이터는 각 조각의 <script type="application/json" id="data"> 에서 읽어 변형을 기계적으로 만듦.
 * 변형 v10(키 삭제)만은 #data= 얕은 덮어쓰기로 표현할 수 없어(빠진 키를 원래 블록이 채움) 데이터 블록에서 키를 뺀 가상 페이지로 염.
 * 브라우저: _cdp.mjs의 내장 chrome-headless-shell + 임시 http 서버. 외부 이름 풀이는 막아 실제로 나가지 않게 함(요청 시도는 셈).
 * 끝줄: FUZZ cases N fail M
 */
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { cdpConnect, chromePath, serve } from './_cdp.mjs';
import { REPO_ROOT } from './validate.mjs';

const SCRATCH = process.env.AIV_TMP || process.env.SHOT_TMP || path.join(tmpdir(), 'awesome-ai-infographics');
const SIZES = {
  default: { w: 1280, h: 720, q: '' },
  embed: { w: 400, h: 300, q: 'embed=1&bare=1' },
};
const RENDER_LIMIT = 5000; // 렌더가 이 안에 가라앉아야 함(기본 데이터부터 더 걸리는 조각은 기본 시간+1.5초)
const POLL_CAP = 9000; // 멈춤과 느림을 가르려고 이만큼까지는 기다림
const QUIET_MS = 400; // DOM 변화가 이만큼 없으면 렌더 끝으로 봄
const HANG_MS = 10000; // evaluate 한 번이 이보다 오래 걸리면 멈춤(메인 스레드 잠김). 4초로는 동시 실행 부하에서 헛잡힘이 나와 늘림

// ---------- 인자 ----------
const args = process.argv.slice(2);
const opt = { only: null, workers: 4, embed: 'all', outJson: null, outMd: null };
for (let i = 0; i < args.length; i += 1) {
  const a = args[i];
  if (a === '--only') opt.only = args[++i].split(',');
  else if (a === '--workers') opt.workers = Math.max(1, Math.min(4, Number(args[++i])));
  else if (a === '--embed-min') opt.embed = 'min';
  else if (a === '--embed-all') opt.embed = 'all';
  else if (a === '--out-json') opt.outJson = path.resolve(args[++i]);
  else if (a === '--out-md') opt.outMd = path.resolve(args[++i]);
  else {
    console.error(`unknown arg ${a}`);
    process.exit(2);
  }
}
const AUDIT = path.join(REPO_ROOT, '_survey', 'audit');
opt.outJson ??= path.join(AUDIT, 'A1-fuzz.json');

// ---------- 변형 만들기 ----------
const isObj = (v) => v && typeof v === 'object' && !Array.isArray(v);
const clone = (v) => JSON.parse(JSON.stringify(v));
const SCREEN_TEXT = new Set(['title', 'kicker', 'note']);
// 영문 소문자·숫자·기호만인 짧은 값은 열거값(kind, status, pick 등)으로 보고 이름표 변형에서 뺌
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

function topArrayKeys(d) {
  return Object.keys(d).filter((k) => Array.isArray(d[k]) && d[k].length > 0);
}

/** 조각 데이터 → [{id, name, hash|null, deleteKey|null, rawHash|null, na}] */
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
  // v04 이름표 40자: 같은 원문은 같은 문장으로(참조 키 유지)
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
    // 배열 안 첫 숫자(없으면 아무 첫 숫자)를 1e9로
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

function loadPieces() {
  const dir = path.join(REPO_ROOT, 'pieces');
  return readdirSync(dir)
    .filter((s) => existsSync(path.join(dir, s, 'index.html')))
    .filter((s) => !opt.only || opt.only.includes(s))
    .sort()
    .map((slug) => {
      const html = readFileSync(path.join(dir, slug, 'index.html'), 'utf8');
      const m = DATA_RE.exec(html);
      if (!m) return { slug, html, data: null };
      return { slug, html, data: JSON.parse(m[2]) };
    });
}

// ---------- 페이지 안 측정 ----------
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

  // 글자 조각: SVG text 요소, HTML은 글자 노드의 Range 사각형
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
    // 같은 글자를 같은 자리에 두 번 그리고 clip-path로 색을 나누는 기법(두 색 글자)은 겹침이 아님
    if (st[i].s === st[j].s && Math.abs(a.l - b.l) < 2 && Math.abs(a.t - b.t) < 2) continue;
    const ia = area({ l: Math.max(a.l, b.l), t: Math.max(a.t, b.t), r: Math.min(a.r, b.r), b: Math.min(a.b, b.b) });
    if (!ia) continue;
    const m = Math.min(area(a), area(b));
    if (m > 0 && ia / m > 0.3) { overlap++; if (overlapEx.length < 3) overlapEx.push([st[i].s.slice(0, 24), st[j].s.slice(0, 24)]); }
  }

  // 그려진 도형: 보이는 SVG 도형 중 뷰포트 안에 크기가 있는 것 + canvas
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
  return {
    textCount: texts.length, textLen: allText.length, plotTextLen: plotText.length, shapes,
    overflow: over.length, overflowEx: over.slice(0, 3).map((x) => x.s.slice(0, 30) + ' @' + [x.q.l, x.q.t, x.q.r, x.q.b].map(Math.round).join(',')),
    overlap, overlapEx, junk,
    xss: window.__xss !== undefined, imgOnerrorNow: document.querySelectorAll('img[onerror]').length,
    imgOnerrorEver: f.onerrorImgs || 0, lateScripts: f.lateScripts || 0,
  };
})()`;

// ---------- 브라우저 일꾼 ----------
const withTimeout = (p, ms, what) =>
  Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error(`TIMEOUT ${what}`)), ms))]);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

class Browser {
  async start() {
    const profParent = path.join(SCRATCH, 'fuzz-profiles');
    mkdirSync(profParent, { recursive: true });
    this.profile = mkdtempSync(path.join(profParent, 'p-'));
    this.proc = spawn(
      chromePath(),
      [
        '--headless',
        '--remote-debugging-port=0',
        '--window-size=1280,720',
        '--hide-scrollbars',
        '--use-angle=swiftshader',
        '--enable-unsafe-swiftshader',
        '--no-first-run',
        '--disable-extensions',
        '--disable-background-networking',
        // 외부 이름 풀이를 막아 실제 요청이 나가지 않게 함(시도는 Network 이벤트로 셈)
        '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1',
        `--user-data-dir=${this.profile}`,
        'about:blank',
      ],
      { stdio: ['ignore', 'ignore', 'pipe'] },
    );
    const wsBrowser = await new Promise((resolve, reject) => {
      let buf = '';
      const timer = setTimeout(() => reject(new Error(`chrome did not start: ${buf.slice(-300)}`)), 20000);
      this.proc.on('exit', (code) => reject(new Error(`chrome exited early: ${code}`)));
      this.proc.stderr.on('data', (c) => {
        buf += c;
        const m = /DevTools listening on (ws:\/\/\S+)/.exec(buf);
        if (m) {
          clearTimeout(timer);
          resolve(m[1]);
        }
      });
    });
    const port = new URL(wsBrowser).port;
    const targets = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
    const cdp = await cdpConnect(targets.find((t) => t.type === 'page').webSocketDebuggerUrl);
    this.cdp = cdp;
    this.ev = { errors: [], netErrors: 0, external: [], loaded: false };
    cdp.on('Runtime.consoleAPICalled', (p) => {
      if (p.type === 'error' || p.type === 'assert')
        this.ev.errors.push(`console.${p.type}: ${p.args.map((a) => a.value ?? a.description ?? '').join(' ')}`.slice(0, 240));
    });
    cdp.on('Runtime.exceptionThrown', (p) =>
      this.ev.errors.push(`exception: ${p.exceptionDetails.exception?.description ?? p.exceptionDetails.text}`.split('\n')[0].slice(0, 240)),
    );
    cdp.on('Log.entryAdded', (p) => {
      if (p.entry.level !== 'error') return;
      if (p.entry.source === 'network') this.ev.netErrors += 1; // 404 등 자원 실패는 따로 셈
      else this.ev.errors.push(`log(${p.entry.source}): ${p.entry.text}`.slice(0, 240));
    });
    cdp.on('Network.requestWillBeSent', (p) => {
      const u = p.request.url;
      if (/^(data|blob|about|chrome|devtools):/.test(u)) return;
      if (this.base && u.startsWith(this.base)) return;
      this.ev.external.push(u.slice(0, 200));
    });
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

  async run(base, url, size) {
    this.base = base;
    const cdp = this.cdp;
    if (this.size !== size) {
      const s = SIZES[size];
      await cdp.send('Emulation.setDeviceMetricsOverride', { width: s.w, height: s.h, deviceScaleFactor: 1, mobile: false });
      this.size = size;
    }
    await withTimeout(cdp.send('Page.navigate', { url: 'about:blank' }), HANG_MS, 'blank');
    await sleep(30);
    this.ev = { errors: [], netErrors: 0, external: [], loaded: false };
    const t0 = Date.now();
    const nav = await withTimeout(cdp.send('Page.navigate', { url }), HANG_MS, 'navigate');
    if (nav.errorText) throw new Error(`navigate: ${nav.errorText}`);
    let settled = false;
    let lastState = null;
    while (Date.now() - t0 < POLL_CAP) {
      await sleep(120);
      if (!this.ev.loaded) continue;
      lastState = await withTimeout(cdp.evaluate(SETTLE_EXPR), HANG_MS, 'settle');
      if (lastState.running === 0 && lastState.fontsOk && lastState.quiet >= QUIET_MS) {
        settled = true;
        break;
      }
    }
    const renderMs = Date.now() - t0;
    const m = await withTimeout(cdp.evaluate(MEASURE_EXPR), HANG_MS, 'measure');
    await sleep(60); // 늦게 오는 오류 이벤트
    return {
      loaded: this.ev.loaded, settled, renderMs, lastState,
      errors: [...new Set(this.ev.errors)], netErrors: this.ev.netErrors, external: [...new Set(this.ev.external)],
      ...m,
    };
  }
}

// ---------- 실행 ----------
async function main() {
  const pieces = loadPieces();
  const routes = {};
  const cases = [];
  for (const p of pieces) {
    if (!p.data) {
      console.log(`skip ${p.slug}: no data block`);
      continue;
    }
    for (const v of makeVariants(p.data)) {
      const sizes = /^v1[123]/.test(v.id) ? ['default'] : opt.embed === 'all' || ['v00', 'v01', 'v02', 'v03', 'v04'].includes(v.id) ? ['default', 'embed'] : ['default'];
      let pagePath = `/pieces/${p.slug}/index.html`;
      if (v.deleteKey) {
        const d = clone(p.data);
        delete d[v.deleteKey];
        pagePath = `/pieces/${p.slug}/__fuzz_del_${v.deleteKey.replace(/[^A-Za-z0-9_-]/g, '_')}.html`;
        routes[pagePath] = {
          type: 'text/html; charset=utf-8',
          body: p.html.replace(DATA_RE, (_, a, __, c) => `${a}\n${JSON.stringify(d, null, 2)}\n${c}`),
        };
      }
      const hash = v.rawHash ?? (v.data ? `#data=${encodeURIComponent(JSON.stringify(v.data))}` : '');
      for (const size of sizes) {
        cases.push({ slug: p.slug, variant: v.id, name: v.name, size, pagePath, hash, na: v.na ?? null, at: v.at ?? null });
      }
    }
  }
  const server = await serve(REPO_ROOT, routes);
  const base = `http://127.0.0.1:${server.address().port}`;
  console.log(`cases ${cases.length} over ${pieces.length} pieces, workers ${opt.workers}`);

  let next = 0;
  let done = 0;
  const tStart = Date.now();
  const results = new Array(cases.length);
  const worker = async (wi) => {
    let b = new Browser();
    await b.start();
    try {
      while (next < cases.length) {
        const i = next++;
        const c = cases[i];
        if (c.na) {
          results[i] = { ...c, skipped: true };
          done++;
          continue;
        }
        const q = [SIZES[c.size].q, `_fz=${i}`].filter(Boolean).join('&');
        const url = `${base}${c.pagePath}?${q}${c.hash}`;
        let r;
        try {
          r = await b.run(base, url, c.size);
        } catch (e) {
          r = { hang: true, hangWhat: e.message };
          await b.stop();
          b = new Browser();
          await b.start();
        }
        results[i] = { ...c, url: `${c.pagePath}?${SIZES[c.size].q}${c.hash}`, ...r };
        done++;
        if (done % 50 === 0) console.log(`  ${done}/${cases.length} ${Math.round((Date.now() - tStart) / 1000)}s`);
      }
    } finally {
      await b.stop();
    }
  };
  await Promise.all(Array.from({ length: Math.min(opt.workers, cases.length) }, (_, i) => worker(i)));
  server.close();

  // ---------- 판정 ----------
  const baseOf = new Map();
  for (const r of results) if (r.variant === 'v00' && !r.hang) baseOf.set(`${r.slug}|${r.size}`, r);
  for (const r of results) {
    if (r.skipped) continue;
    const reasons = [];
    if (r.hang) reasons.push('hang');
    else {
      const b = baseOf.get(`${r.slug}|${r.size}`) ?? { shapes: 0, overflow: 0, overlap: 0, plotTextLen: 1, settled: false };
      const isBase = r.variant === 'v00';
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
  const ran = results.filter((r) => !r.skipped);
  const fails = ran.filter((r) => r.fail);
  const secs = Math.round((Date.now() - tStart) / 1000);
  mkdirSync(path.dirname(opt.outJson), { recursive: true });
  writeFileSync(
    opt.outJson,
    JSON.stringify(
      {
        generated: new Date().toISOString(), seconds: secs, embedMode: opt.embed, sizes: SIZES,
        cases: ran.length, skipped: results.length - ran.length, fail: fails.length, results,
      },
      null,
      1,
    ),
  );
  console.log(`wrote ${opt.outJson} (${secs}s)`);
  console.log(`FUZZ cases ${ran.length} fail ${fails.length}`);
}

main().catch((e) => {
  console.error(`FUZZ ERROR ${e.stack}`);
  process.exitCode = 1;
});
