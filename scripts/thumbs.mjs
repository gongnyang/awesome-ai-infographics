#!/usr/bin/env node
/**
 * thumbs.mjs: 품목마다 index.html?static=1 을 1280x720으로 찍어 그 폴더 thumb.png로 저장.
 *   node scripts/thumbs.mjs [--root <dir>] [--missing] [slug|kind ...]
 *   kind: pieces layouts recipes examples (단수형도 받음)
 * 브라우저: hyperframes 내장 chrome-headless-shell을 raw CDP WebSocket으로 몲(scrolline-v2/tools/smoke.mjs 방식).
 * 파일은 스크립트 안 임시 http 서버(127.0.0.1, 빈 포트)로 서빙. 결과는 <root>/thumbs-report.json.
 * 콘솔 오류, 외부 요청, .stage 없음, 무대 빔 → FAIL, 종료 코드 1. 띄운 브라우저 PID만 끝에 끔.
 */
import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { cdpConnect, chromePath, pngSize, serve } from './_cdp.mjs';
import { KINDS, listItems, parseRoot } from './validate.mjs';

export { chromePath };

const W = 1280;
const H = 720;

function parseArgs(argv) {
  const opts = { root: parseRoot(argv), missing: false, filters: [] };
  for (let i = 0; i < argv.length; i += 1) {
    const a = argv[i];
    if (a === '--root') i += 1;
    else if (a === '--missing') opts.missing = true;
    else if (a.startsWith('--')) throw new Error(`unknown option: ${a}`);
    else opts.filters.push(a);
  }
  return opts;
}

function pickItems(opts) {
  const kindOf = (f) => (KINDS[f] ? f : KINDS[`${f}s`] ? `${f}s` : null);
  let items = listItems(opts.root);
  if (opts.filters.length) {
    items = items.filter((it) =>
      opts.filters.some((f) => kindOf(f) === it.kind || f === it.slug || f === `${it.kind}/${it.slug}`),
    );
  }
  if (opts.missing) items = items.filter((it) => !existsSync(path.join(it.dir, 'thumb.png')));
  return items;
}

const PROBE = `(async () => {
  if (document.fonts && document.fonts.ready) await document.fonts.ready;
  await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  await new Promise((r) => setTimeout(r, 400));
  const stage = document.querySelector('.stage');
  if (!stage) return { stage: false, svg: 0, canvas: 0, elements: 0, svgShapes: 0, text: 0 };
  return {
    stage: true,
    svg: stage.querySelectorAll('svg').length,
    canvas: stage.querySelectorAll('canvas').length,
    iframe: stage.querySelectorAll('iframe').length,
    elements: stage.querySelectorAll('*').length,
    svgShapes: stage.querySelectorAll('svg *').length,
    text: (stage.innerText || '').trim().length,
  };
})()`;

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  const root = opts.root;
  const items = pickItems(opts);
  if (!items.length) {
    console.log('THUMBS nothing to do');
    return;
  }
  const server = await serve(root);
  const base = `http://127.0.0.1:${server.address().port}`;
  const profile = mkdtempSync(path.join(process.env.THUMBS_TMP || os.tmpdir(), 'aiviz-thumbs-'));
  const chrome = spawn(
    chromePath(),
    [
      '--headless',
      '--remote-debugging-port=0',
      `--window-size=${W},${H}`,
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
  const reportPath = path.join(root, 'thumbs-report.json');
  let report = {};
  if (existsSync(reportPath)) {
    try {
      report = JSON.parse(readFileSync(reportPath, 'utf8'));
    } catch {
      report = {};
    }
  }
  const results = [];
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

    let errors = [];
    let external = [];
    let loaded = null;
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
    cdp.on('Network.requestWillBeSent', (p) => {
      const u = p.request.url;
      if (/^(https?|wss?):/.test(u) && !u.startsWith(base)) external.push(u);
    });
    cdp.on('Page.loadEventFired', () => loaded && loaded());

    await cdp.send('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 1, mobile: false });
    await cdp.send('Page.enable');
    await cdp.send('Runtime.enable');
    await cdp.send('Log.enable');
    await cdp.send('Network.enable');

    for (const it of items) {
      const rel = `${it.kind}/${it.slug}`;
      const entry = { status: 'FAIL', thumb: null, reasons: [] };
      errors = [];
      external = [];
      try {
        if (!existsSync(path.join(it.dir, 'index.html'))) throw new Error('no index.html');
        const done = new Promise((resolve, reject) => {
          const t = setTimeout(() => reject(new Error('load timeout 20s')), 20000);
          loaded = () => {
            clearTimeout(t);
            resolve();
          };
        });
        await cdp.send('Page.navigate', { url: `${base}/${rel}/index.html?static=1` });
        await done;
        const probe = await cdp.evaluate(PROBE);
        const shot = await cdp.send('Page.captureScreenshot', {
          format: 'png',
          clip: { x: 0, y: 0, width: W, height: H, scale: 1 },
        });
        const out = path.join(it.dir, 'thumb.png');
        writeFileSync(out, Buffer.from(shot.data, 'base64'));
        const size = pngSize(out);
        Object.assign(entry, probe, { thumb: `${rel}/thumb.png`, png: size });
        if (!probe.stage) entry.reasons.push('no .stage');
        else if (probe.elements === 0 && probe.text === 0) entry.reasons.push('stage empty');
        if (!size || size.width !== W || size.height !== H) entry.reasons.push(`png size ${size?.width}x${size?.height}`);
      } catch (e) {
        entry.reasons.push(`capture: ${e.message}`);
      }
      // 이벤트가 늦게 오는 것을 잠깐 기다림
      await new Promise((r) => setTimeout(r, 50));
      entry.consoleErrors = [...new Set(errors)];
      entry.externalRequests = [...new Set(external)];
      if (entry.consoleErrors.length) entry.reasons.push(`console errors ${entry.consoleErrors.length}`);
      if (entry.externalRequests.length) entry.reasons.push(`external requests ${entry.externalRequests.length}`);
      entry.status = entry.reasons.length ? 'FAIL' : 'PASS';
      report[rel] = entry;
      results.push([rel, entry]);
      console.log(
        entry.status === 'PASS'
          ? `PASS ${rel} svg ${entry.svg} canvas ${entry.canvas} elements ${entry.elements} png ${entry.png.bytes}B`
          : `FAIL ${rel}: ${entry.reasons.join('; ')}`,
      );
    }
    cdp.close();
  } finally {
    server.close();
    const exited = new Promise((r) => (chrome.exitCode !== null ? r() : chrome.once('exit', r)));
    chrome.kill('SIGKILL'); // 이 스크립트가 띄운 PID만
    await exited;
    try {
      rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
    } catch {}
  }
  const sorted = Object.fromEntries(Object.keys(report).sort().map((k) => [k, report[k]]));
  writeFileSync(reportPath, `${JSON.stringify(sorted, null, 2)}\n`);
  const failed = results.filter(([, e]) => e.status === 'FAIL').length;
  console.log(failed ? `THUMBS FAIL ${failed}/${results.length}` : `THUMBS PASS ${results.length}`);
  process.exitCode = failed ? 1 : 0;
}

main().catch((e) => {
  console.error(`THUMBS ERROR ${e.message}`);
  process.exitCode = 1;
});
