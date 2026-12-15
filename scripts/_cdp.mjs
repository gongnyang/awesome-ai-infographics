/**
 * _cdp.mjs: thumbs.mjs와 shot.mjs가 같이 쓰는 함수.
 *   chromePath: hyperframes 내장 chrome-headless-shell 경로
 *   serve: 레포 파일을 127.0.0.1 빈 포트로 서빙하는 임시 http 서버(routes로 가상 페이지 추가)
 *   cdpConnect: Node 내장 WebSocket으로 여는 최소 CDP 세션
 *   pngSize: PNG 머리에서 가로·세로·바이트
 */
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { REPO_ROOT } from './validate.mjs';

export const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
};

/** routes: { '/가상/경로': { type, body } } 는 파일보다 먼저 응답 */
export function serve(root, routes = {}) {
  const server = http.createServer((req, res) => {
    const url = new URL(req.url, 'http://x');
    const route = routes[url.pathname];
    if (route) {
      res.writeHead(200, { 'content-type': route.type }).end(route.body);
      return;
    }
    const file = path.resolve(root, `.${decodeURIComponent(url.pathname)}`);
    if (!file.startsWith(root + path.sep) || !existsSync(file)) {
      res.writeHead(404).end('not found');
      return;
    }
    try {
      const body = readFileSync(file);
      res.writeHead(200, { 'content-type': TYPES[path.extname(file)] ?? 'application/octet-stream' }).end(body);
    } catch {
      res.writeHead(404).end('not found');
    }
  });
  return new Promise((resolve) => server.listen(0, '127.0.0.1', () => resolve(server)));
}

export function chromePath() {
  const cache = path.join(os.homedir(), '.cache', 'hyperframes', 'chrome', 'chrome-headless-shell');
  if (existsSync(cache)) {
    const found = readdirSync(cache)
      .sort()
      .reverse()
      .map((v) => path.join(cache, v, 'chrome-headless-shell-linux64', 'chrome-headless-shell'))
      .find((f) => existsSync(f));
    if (found) return found;
  }
  const result = spawnSync('npx', ['--no-install', 'hyperframes', 'browser', 'path'], { cwd: REPO_ROOT, encoding: 'utf8' });
  const file = (result.stdout ?? '').trim().split('\n').at(-1);
  if (!file || !existsSync(file)) throw new Error('chrome-headless-shell not found: run `npx hyperframes browser ensure`');
  return file;
}

/** 최소 CDP 세션(Node 내장 WebSocket). 이벤트 구독 추가. */
export async function cdpConnect(wsUrl) {
  const ws = new WebSocket(wsUrl);
  await new Promise((resolve, reject) => {
    ws.onopen = resolve;
    ws.onerror = () => reject(new Error(`CDP connect failed: ${wsUrl}`));
  });
  let id = 0;
  const pending = new Map();
  const listeners = new Map();
  ws.onmessage = (event) => {
    const msg = JSON.parse(event.data);
    if (msg.method) {
      for (const fn of listeners.get(msg.method) ?? []) fn(msg.params);
      return;
    }
    if (!msg.id || !pending.has(msg.id)) return;
    const { resolve, reject } = pending.get(msg.id);
    pending.delete(msg.id);
    if (msg.error) reject(new Error(msg.error.message));
    else resolve(msg.result);
  };
  const send = (method, params = {}) =>
    new Promise((resolve, reject) => {
      id += 1;
      pending.set(id, { resolve, reject });
      ws.send(JSON.stringify({ id, method, params }));
    });
  const evaluate = async (expression) => {
    const res = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
    if (res.exceptionDetails) throw new Error(res.exceptionDetails.exception?.description ?? res.exceptionDetails.text);
    return res.result.value;
  };
  const on = (method, fn) => {
    if (!listeners.has(method)) listeners.set(method, []);
    listeners.get(method).push(fn);
  };
  return { send, evaluate, on, close: () => ws.close() };
}

export function pngSize(file) {
  const b = readFileSync(file);
  if (b.length < 24 || b.toString('ascii', 1, 4) !== 'PNG') return null;
  return { width: b.readUInt32BE(16), height: b.readUInt32BE(20), bytes: b.length };
}
