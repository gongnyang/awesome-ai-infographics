#!/usr/bin/env node
/**
 * shot.mjs: 레포 안 아무 페이지나 원하는 창 크기·쿼리로 PNG 캡처.
 *   node scripts/shot.mjs <레포 루트 기준 경로와 쿼리> [--size 1280x720] [--out <png>] [--wait <ms, 기본 600>] [--full]
 *   node scripts/shot.mjs --grid <경로1,경로2,...> [--cols 3] [--size 400x300] [--out <png>] [--wait <ms>]
 * 예: node scripts/shot.mjs "pieces/waffle-percent/index.html?embed=1&bare=1" --size 400x300 --out /tmp/x.png
 * --wait: 로드 이벤트 뒤 기다리는 ms(모션 중간 화면). --full: 페이지 전체 높이(최대 8000px).
 * --grid: 격자 HTML을 임시 서버의 가상 경로로 만들고 칸마다 iframe(--size 크기) + 경로 이름표, 한 번 캡처.
 * 끝줄: SHOT <out> <가로>x<세로> <바이트>B console-errors <n>. 콘솔 오류는 그 윗줄에 찍고 종료 코드 0.
 * 동시 실행: 서버·브라우저 포트는 빈 포트, 브라우저 프로필은 실행마다 새 폴더. 끝에 자기 PID만 끄고 프로필 삭제.
 */
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { cdpConnect, chromePath, pngSize, serve } from './_cdp.mjs';
import { REPO_ROOT } from './validate.mjs';

const SCRATCH = process.env.AIV_TMP || process.env.SHOT_TMP || path.join(tmpdir(), 'awesome-ai-infographics');
const MAX_H = 8000;
const GRID_PATH = '/__shot_grid__.html';

function usage(msg) {
  if (msg) console.error(`SHOT ERROR ${msg}`);
  console.error('usage: node scripts/shot.mjs <path?query> [--size WxH] [--out file.png] [--wait ms] [--full] [--grid p1,p2,... --cols 3]');
  process.exit(2);
}

function parseArgs(argv) {
  const o = { target: null, w: 1280, h: 720, out: null, wait: 600, full: false, grid: null, cols: 3 };
  for (let i = 0; i < argv.length; i += 1) {
    const a = argv[i];
    const next = () => {
      if (i + 1 >= argv.length) usage(`${a} needs a value`);
      i += 1;
      return argv[i];
    };
    if (a === '--size') {
      const m = /^(\d+)x(\d+)$/.exec(next());
      if (!m) usage('--size must be WxH');
      o.w = Number(m[1]);
      o.h = Number(m[2]);
    } else if (a === '--out') o.out = path.resolve(next());
    else if (a === '--wait') o.wait = Number(next());
    else if (a === '--full') o.full = true;
    else if (a === '--grid') o.grid = next().split(',').map((s) => s.trim()).filter(Boolean);
    else if (a === '--cols') o.cols = Math.max(1, Number(next()));
    else if (a === '-h' || a === '--help') usage();
    else if (a.startsWith('--')) usage(`unknown option: ${a}`);
    else if (o.target) usage(`extra argument: ${a}`);
    else o.target = a;
  }
  if (!o.grid && !o.target) usage('path required');
  if (o.grid && !o.grid.length) usage('--grid needs paths');
  if (!Number.isFinite(o.wait) || o.wait < 0) usage('--wait must be ms >= 0');
  return o;
}

/** 'pieces/x/index.html?a=1' → '/pieces/x/index.html?a=1' */
const toUrlPath = (p) => `/${p.replace(/^\.?\/+/, '')}`;
const safeName = (s) => s.replace(/^\.?\/+/, '').replace(/[^A-Za-z0-9._-]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 150) || 'page';
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const GAP = 12;
const LABEL_H = 18;

function gridHtml(paths, w, h, cols) {
  const cells = paths
    .map(
      (p) =>
        `<figure><figcaption>${esc(p)}</figcaption><iframe src="${esc(toUrlPath(p))}" width="${w}" height="${h}" scrolling="no"></iframe></figure>`,
    )
    .join('\n');
  return `<!doctype html><html><head><meta charset="utf-8"><style>
html,body{margin:0;background:#e9e9ec}
main{display:grid;grid-template-columns:repeat(${cols},${w}px);gap:${GAP}px;padding:${GAP}px;width:max-content}
figure{margin:0}
figcaption{height:${LABEL_H}px;line-height:${LABEL_H}px;font:11px/1 ui-monospace,Menlo,Consolas,monospace;color:#444;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;width:${w}px;line-height:${LABEL_H}px}
iframe{display:block;border:0;background:#fff;width:${w}px;height:${h}px}
</style></head><body><main>
${cells}
</main></body></html>`;
}

async function main() {
  const o = parseArgs(process.argv.slice(2));
  const routes = {};
  let pagePath;
  let vw = o.w;
  let vh = o.h;
  if (o.grid) {
    routes[GRID_PATH] = { type: 'text/html; charset=utf-8', body: gridHtml(o.grid, o.w, o.h, o.cols) };
    pagePath = GRID_PATH;
    const cols = Math.min(o.cols, o.grid.length);
    const rows = Math.ceil(o.grid.length / o.cols);
    vw = cols * o.w + (cols + 1) * GAP;
    vh = rows * (o.h + LABEL_H) + (rows + 1) * GAP;
  } else {
    pagePath = toUrlPath(o.target);
  }
  const out =
    o.out ?? path.join(SCRATCH, 'shots', `${o.grid ? `grid_${o.grid.length}_${safeName(o.grid.join('+'))}` : safeName(o.target)}.png`);
  mkdirSync(path.dirname(out), { recursive: true });

  const server = await serve(REPO_ROOT, routes);
  const base = `http://127.0.0.1:${server.address().port}`;
  const profParent = path.join(SCRATCH, 'shot-profiles');
  mkdirSync(profParent, { recursive: true });
  const profile = mkdtempSync(path.join(profParent, 'p-'));
  const chrome = spawn(
    chromePath(),
    [
      '--headless',
      '--remote-debugging-port=0',
      `--window-size=${vw},${vh}`,
      '--hide-scrollbars',
      '--use-angle=swiftshader',
      '--enable-unsafe-swiftshader',
      '--no-first-run',
      '--disable-extensions',
      '--disable-background-networking',
      `--user-data-dir=${profile}`,
      'about:blank',
    ],
    { stdio: ['ignore', 'ignore', 'pipe'] },
  );
  const errors = [];
  let result;
  try {
    const wsBrowser = await new Promise((resolve, reject) => {
      let buf = '';
      const timer = setTimeout(() => reject(new Error(`chrome did not start: ${buf.slice(-400)}`)), 20000);
      chrome.on('exit', (code) => reject(new Error(`chrome exited early: ${code}`)));
      chrome.stderr.on('data', (chunk) => {
        buf += chunk;
        const m = /DevTools listening on (ws:\/\/\S+)/.exec(buf);
        if (m) {
          clearTimeout(timer);
          resolve(m[1]);
        }
      });
    });
    const port = new URL(wsBrowser).port;
    const targets = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
    const target = targets.find((t) => t.type === 'page');
    const cdp = await cdpConnect(target.webSocketDebuggerUrl);

    cdp.on('Runtime.consoleAPICalled', (p) => {
      if (p.type === 'error' || p.type === 'assert')
        errors.push(`console.${p.type}: ${p.args.map((a) => a.value ?? a.description ?? '').join(' ')}`.slice(0, 300));
    });
    cdp.on('Runtime.exceptionThrown', (p) =>
      errors.push(`exception: ${p.exceptionDetails.exception?.description ?? p.exceptionDetails.text}`.slice(0, 300)),
    );
    cdp.on('Log.entryAdded', (p) => {
      if (p.entry.level === 'error') errors.push(`log: ${p.entry.text} ${p.entry.url ?? ''}`.trim().slice(0, 300));
    });
    let loaded = null;
    cdp.on('Page.loadEventFired', () => loaded && loaded());

    await cdp.send('Emulation.setDeviceMetricsOverride', { width: vw, height: vh, deviceScaleFactor: 1, mobile: false });
    await cdp.send('Page.enable');
    await cdp.send('Runtime.enable');
    await cdp.send('Log.enable');

    const done = new Promise((resolve, reject) => {
      const t = setTimeout(() => reject(new Error('load timeout 20s')), 20000);
      loaded = () => {
        clearTimeout(t);
        resolve();
      };
    });
    const nav = await cdp.send('Page.navigate', { url: `${base}${pagePath}` });
    if (nav.errorText) throw new Error(`navigate: ${nav.errorText}`);
    await done;
    await new Promise((r) => setTimeout(r, o.wait));

    let cw = vw;
    let ch = vh;
    if (o.full && !o.grid) {
      const docH = await cdp.evaluate(
        'Math.max(document.documentElement.scrollHeight, document.body ? document.body.scrollHeight : 0)',
      );
      ch = Math.min(Math.max(vh, Math.ceil(docH)), MAX_H);
      if (docH > MAX_H) console.log(`note: page height ${docH}px cut to ${MAX_H}px`);
    }
    const shot = await cdp.send('Page.captureScreenshot', {
      format: 'png',
      clip: { x: 0, y: 0, width: cw, height: ch, scale: 1 },
      captureBeyondViewport: ch > vh,
    });
    writeFileSync(out, Buffer.from(shot.data, 'base64'));
    // 늦게 오는 오류 이벤트를 잠깐 기다림
    await new Promise((r) => setTimeout(r, 50));
    cdp.close();
    result = pngSize(out);
  } finally {
    server.close();
    const exited = new Promise((r) => (chrome.exitCode !== null ? r() : chrome.once('exit', r)));
    chrome.kill('SIGKILL'); // 이 스크립트가 띄운 PID만
    await exited;
    // 자식 프로세스가 캐시를 늦게 써서 폴더가 다시 생길 수 있어 몇 번 확인하며 지움
    for (let i = 0; i < 6 && existsSync(profile); i += 1) {
      try {
        rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
      } catch {}
      await new Promise((r) => setTimeout(r, 250));
    }
  }
  const uniq = [...new Set(errors)];
  for (const e of uniq) console.log(e);
  console.log(`SHOT ${out} ${result?.width}x${result?.height} ${result?.bytes}B console-errors ${uniq.length}`);
}

main().catch((e) => {
  console.error(`SHOT ERROR ${e.message}`);
  process.exitCode = 1;
});
