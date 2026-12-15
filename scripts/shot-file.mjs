#!/usr/bin/env node
/**
 * 서버·포트 없이 file:// 로 찍는 캡처(네트워크 listen 이 막힌 샌드박스용).
 * 예: node scripts/shot-file.mjs _work/wave2/<slug>/index.html "static=1&embed=1&bare=1" 820x372 out.png
 * 콘솔 오류 수는 세지 못함(끝줄 SHOTFILE <out> WxH nB). 오류 검사는 shot.mjs 가 맡음.
 */
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, statSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { chromePath } from './_cdp.mjs';

const [file, query = 'static=1', size = '1280x720', out] = process.argv.slice(2);
if (!file || !out) { console.error('usage: shot-file.mjs <html> <query> <WxH> <out.png>'); process.exit(2); }
const [w, h] = size.split('x').map(Number);
const prof = mkdtempSync(path.join(process.env.SHOT_TMP || os.tmpdir(), 'shotfile-'));
const url = pathToFileURL(path.resolve(file)).href + (query ? '?' + query : '');
const r = spawnSync(chromePath(), ['--headless', '--no-sandbox', '--disable-gpu', '--hide-scrollbars', '--allow-file-access-from-files',
  `--user-data-dir=${prof}`, `--window-size=${w},${h}`, '--virtual-time-budget=2500', `--screenshot=${path.resolve(out)}`, url], { encoding: 'utf8', timeout: 40000 });
rmSync(prof, { recursive: true, force: true });
try { console.log(`SHOTFILE ${out} ${w}x${h} ${statSync(out).size}B`); } catch { console.error('SHOTFILE ERROR ' + (r.stderr || '').slice(-300)); process.exit(1); }
