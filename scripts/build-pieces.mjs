#!/usr/bin/env node
/**
 * build-pieces.mjs: src/<slug>/(draw.js, data.json, meta.json, style.css 선택) + kit/ 을 인라인해 단독 HTML 1파일로 냄.
 *   node scripts/build-pieces.mjs [slug ...] [--out <폴더, 기본 pieces>] [--force]
 * 산출: <out>/<slug>/index.html, <out>/<slug>/meta.json. 머리 주석에 킷 판 번호.
 * 테마: kit/themes/*.css 를 전부 인라인(선택자가 html[data-theme="<이름>"] 로 시작해야 함). 기본 테마는 meta.theme, 없으면 fintech.
 * 안전: --out 의 대상 index.html 이 킷 산출이 아니면(손으로 쓴 조각) --force 없이는 덮지 않음.
 * 끝줄: BUILD in N out M
 */
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const KIT = path.join(REPO, 'kit');
const SRC = path.join(REPO, 'src');
const MARK = 'awesome-ai-viz kit';

const args = process.argv.slice(2);
let out = path.join(REPO, 'pieces');
let force = false;
const only = [];
for (let i = 0; i < args.length; i += 1) {
  if (args[i] === '--out') out = path.resolve(REPO, args[++i]);
  else if (args[i] === '--force') force = true;
  else if (args[i].startsWith('--')) { console.error(`unknown option ${args[i]}`); process.exit(2); }
  else only.push(args[i]);
}

const read = (f) => readFileSync(f, 'utf8');
const fail = (msg) => { console.error(`BUILD ERROR ${msg}`); process.exitCode = 1; };

const runtime = read(path.join(KIT, 'runtime.js'));
const version = /VERSION = '([^']+)'/.exec(runtime)?.[1] ?? '0.0.0';
const base = read(path.join(KIT, 'base.css'));
const themeDir = path.join(KIT, 'themes');
const themes = readdirSync(themeDir).filter((f) => f.endsWith('.css')).sort().map((f) => {
  const name = f.replace(/\.css$/, '');
  const css = read(path.join(themeDir, f));
  // 테마 범위 검사: 주석을 뺀 뒤 규칙 선택자가 전부 html[data-theme="name"] 로 시작
  const body = css.replace(/\/\*[\s\S]*?\*\//g, '');
  const sels = [...body.matchAll(/(^|})\s*([^{}@]+)\{/g)].map((m) => m[2].trim());
  const bad = sels.flatMap((s) => s.split(',').map((x) => x.trim())).filter((s) => !s.startsWith(`html[data-theme="${name}"]`));
  if (bad.length) fail(`theme ${name}: 범위 밖 선택자 ${bad.slice(0, 3).join(' | ')}`);
  return { name, css };
});
const themeNames = themes.map((t) => t.name);

const noCloser = (s, what) => {
  if (/<\/script/i.test(s)) throw new Error(`${what} 안에 </script 가 있음`);
  return s;
};
const noStyleCloser = (s, what) => {
  if (/<\/style/i.test(s)) throw new Error(`${what} 안에 </style 이 있음`);
  return s;
};
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

function build(slug) {
  const dir = path.join(SRC, slug);
  for (const f of ['draw.js', 'data.json', 'meta.json']) {
    if (!existsSync(path.join(dir, f))) throw new Error(`${slug}: ${f} 없음`);
  }
  const draw = noCloser(read(path.join(dir, 'draw.js')), `${slug}/draw.js`);
  const data = JSON.parse(read(path.join(dir, 'data.json')));
  const meta = JSON.parse(read(path.join(dir, 'meta.json')));
  if (meta.slug !== slug) throw new Error(`${slug}: meta.slug 가 ${meta.slug}`);
  if (/innerHTML|insertAdjacentHTML|outerHTML\s*=|document\.write/.test(draw)) throw new Error(`${slug}: draw.js 에 HTML 문자열 주입`);
  const style = existsSync(path.join(dir, 'style.css')) ? noStyleCloser(read(path.join(dir, 'style.css')), `${slug}/style.css`) : '';
  const theme = meta.theme ?? 'fintech';
  if (!themeNames.includes(theme)) throw new Error(`${slug}: 없는 테마 ${theme}`);
  // JSON 안 < 를 < 로 바꿔 </script> 로 끊기지 않게 함
  const dataText = JSON.stringify(data, null, 2).replace(/</g, '\\u003c');

  const html = `<!doctype html>
<!-- ${MARK} v${version} | piece ${slug} | built by scripts/build-pieces.mjs from src/${slug}/ (이 파일은 생성물. 고칠 곳은 src/${slug}) -->
<html lang="ko" data-theme="${esc(theme)}" data-themes="${esc(themeNames.join(' '))}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(slug)}</title>
<style id="kit-base">
${noStyleCloser(base, 'base.css')}</style>
<style id="kit-themes">
${themes.map((t) => noStyleCloser(t.css, `theme ${t.name}`)).join('\n')}</style>
${style ? `<style id="piece-style">\n${style}</style>\n` : ''}</head>
<body>
<main class="stage" id="stage">
  <header class="head">
    <p class="kicker" id="kicker"></p>
    <h1 class="title" id="title"></h1>
  </header>
  <div class="plot" id="plot"><svg class="viz-chart" id="chart" role="img"></svg></div>
  <footer class="foot" id="foot"><span id="note"></span><span id="source"></span></footer>
</main>

<script type="application/json" id="data">
${dataText}
</script>

<script id="kit-runtime">
${noCloser(runtime, 'runtime.js')}</script>
<script id="piece-draw">
${draw}</script>
</body>
</html>
`;
  const target = path.join(out, slug);
  const file = path.join(target, 'index.html');
  if (existsSync(file) && !force && !read(file).slice(0, 400).includes(MARK)) {
    throw new Error(`${slug}: ${path.relative(REPO, file)} 는 손으로 쓴 조각이라 덮지 않음(--force 로만)`);
  }
  mkdirSync(target, { recursive: true });
  writeFileSync(file, html);
  writeFileSync(path.join(target, 'meta.json'), `${JSON.stringify(meta, null, 2)}\n`);
  return file;
}

const slugs = (only.length ? only : readdirSync(SRC).filter((s) => existsSync(path.join(SRC, s, 'draw.js')))).sort();
let done = 0;
for (const slug of slugs) {
  try {
    const f = build(slug);
    done += 1;
    console.log(`built ${path.relative(REPO, f)} (${readFileSync(f).length}B)`);
  } catch (e) {
    fail(e.message);
  }
}
console.log(`BUILD kit v${version} in ${slugs.length} out ${done}`);
if (done !== slugs.length) process.exitCode = 1;
