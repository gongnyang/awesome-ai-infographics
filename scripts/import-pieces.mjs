#!/usr/bin/env node
/**
 * import-pieces.mjs: 새로 만든 조각을 전부 pieces/ 로 편입하고 index.json 을 다시 만듦. 다시 돌려도 같은 결과.
 *   node scripts/import-pieces.mjs [--no-thumbs]
 *
 * 입력(읽기만)
 *   src/<slug>/                     킷 조각 원본 → scripts/build-pieces.mjs --out pieces --force
 *   _work/wave1/<slug>/index.html   단독 조각
 *   _work/wave2/<slug>/index.html   단독 조각
 *   _work/remake/<slug>/index.html  재제작(옛 조각 교체)
 *   _work/backlog.tsv, _work/backlog-deck.tsv  meta 빈 칸 채움(slug 로 찾음)
 * 단계
 *   1. pieces/ 에 같은 slug 의 옛 조각이 있으면 처음 한 번만 _work/old-pieces/<slug>/ 로 옮김(이미 옮겼으면 건드리지 않음)
 *   2. 킷 조각 빌드, 단독 조각은 index.html·meta.json·thumb.png 만 복사(embed.png, NOTES.md 는 안 옮김)
 *   3. meta 정규화: family(ontology 낱말), answers(SPEC 낱말), track, themes, 빈 필수 칸 기본값
 *   4. thumb.png: 없거나, 킷 조각 index.html 이 마지막 촬영 뒤 바뀌었으면 scripts/thumbs.mjs 로 찍음(브라우저 1개, 차례로)
 *   5. scripts/build.mjs 로 index.json 재생성
 * 끝줄: IMPORT kit N standalone M replaced K pieces T
 */
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { copyFileSync, cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ANSWERS, PIECE_KEYS } from './validate.mjs';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const P = (...a) => path.join(REPO, ...a);
const PIECES = P('pieces');
const OLD = P('_work', 'old-pieces');
// 실행 상태: imported = 이 스크립트가 pieces/ 에 넣은 slug(다음 실행에서 옛 조각으로 오인하지 않게), thumbs = 킷 조각 slug → 촬영 때 index.html sha1
const STATE_FILE = path.join(OLD, '.import-state.json');
const KIT_THEMES = ['glow', 'fintech', 'news', 'plain'];
const STANDALONE_SRC = [
  ['wave1', P('_work', 'wave1')],
  ['wave2', P('_work', 'wave2')],
  ['remake', P('_work', 'remake')],
];
const COPY_FILES = ['index.html', 'meta.json', 'thumb.png'];
// 조각 쪽 family 값 → ontology 낱말(ontology 가 정본)
const FAMILY_ALIAS = { diagram: 'infographic' };
// SPEC 낱말 밖 answers → SPEC 낱말(기계적 대응만)
const ANSWER_ALIAS = { 과정: '과정·구조' };
const BACKLOG_FILL = ['kind', 'ko', 'question', 'shape', 'focus_device', 'domain', 'track'];

const noThumbs = process.argv.includes('--no-thumbs');
const warn = [];
const read = (f) => readFileSync(f, 'utf8');
const readJSON = (f) => JSON.parse(read(f));
const writeJSON = (f, o) => writeFileSync(f, `${JSON.stringify(o, null, 2)}\n`);
const sha = (f) => (existsSync(f) ? createHash('sha1').update(readFileSync(f)).digest('hex') : null);
const isDir = (d) => existsSync(d) && readdirSync(d) !== null;

// ontology family 낱말
const ontology = readJSON(P('ontology.json'));
const FAMILIES = Object.keys(ontology.axes.family.values);

// --- 입력 목록 ---
const kitSlugs = readdirSync(P('src')).filter((s) => existsSync(P('src', s, 'draw.js'))).sort();
const standalone = []; // {group, slug, dir}
for (const [group, base] of STANDALONE_SRC) {
  if (!isDir(base)) continue;
  for (const slug of readdirSync(base).sort()) {
    const dir = path.join(base, slug);
    if (existsSync(path.join(dir, 'index.html'))) standalone.push({ group, slug, dir });
  }
}
const all = [...kitSlugs, ...standalone.map((s) => s.slug)];
const dup = all.filter((s, i) => all.indexOf(s) !== i);
if (dup.length) {
  console.error(`IMPORT ERROR 같은 slug 가 두 입력에 있음: ${[...new Set(dup)].join(', ')}`);
  process.exit(1);
}
for (const s of standalone) {
  for (const f of ['meta.json']) if (!existsSync(path.join(s.dir, f))) warn.push(`${s.group}/${s.slug}: ${f} 없음`);
}
const newSet = new Set(all);

// --- backlog ---
function loadTsv(file, slugCol) {
  const map = new Map();
  if (!existsSync(file)) return map;
  const lines = read(file).split('\n').filter((l) => l.trim());
  const head = lines[0].split('\t');
  for (const line of lines.slice(1)) {
    const cells = line.split('\t');
    const row = Object.fromEntries(head.map((h, i) => [h, (cells[i] ?? '').trim()]));
    if (row[slugCol]) map.set(row[slugCol], row);
  }
  return map;
}
const backlog = loadTsv(P('_work', 'backlog.tsv'), 'slug');
const backlogDeck = loadTsv(P('_work', 'backlog-deck.tsv'), 'slug');

// --- 1. 옛 조각 보관 ---
mkdirSync(OLD, { recursive: true });
const state = existsSync(STATE_FILE) ? readJSON(STATE_FILE) : {};
state.imported ??= [];
state.thumbs ??= {};
const importedBefore = new Set(state.imported);
let replaced = 0;
for (const slug of [...newSet].sort()) {
  const cur = path.join(PIECES, slug);
  const bak = path.join(OLD, slug);
  if (existsSync(bak)) {
    replaced += 1; // 앞 실행에서 이미 옮김
    continue;
  }
  if (!existsSync(cur) || importedBefore.has(slug)) continue; // 앞 실행이 넣은 것은 옛 조각이 아님
  const html = path.join(cur, 'index.html');
  const isKitOut = existsSync(html) && read(html).slice(0, 400).includes('awesome-ai-viz kit');
  if (isKitOut) continue; // 킷 산출은 옛 조각이 아님
  cpSync(cur, bak, { recursive: true });
  rmSync(cur, { recursive: true, force: true });
  replaced += 1;
  console.log(`moved pieces/${slug} → _work/old-pieces/${slug}`);
}

// --- 2a. 킷 조각 빌드 ---
const before = Object.fromEntries(kitSlugs.map((s) => [s, sha(path.join(PIECES, s, 'index.html'))]));
const b = spawnSync(process.execPath, [P('scripts', 'build-pieces.mjs'), '--out', 'pieces', '--force'], {
  cwd: REPO,
  encoding: 'utf8',
});
const bLast = (b.stdout ?? '').trim().split('\n').at(-1);
if (b.status !== 0) {
  console.error(b.stdout, b.stderr);
  console.error('IMPORT ERROR build-pieces 실패');
  process.exit(1);
}
console.log(bLast);
const kitOut = Number(/out (\d+)/.exec(bLast)?.[1] ?? 0);

// --- 2b. 단독 조각 복사 ---
for (const s of standalone) {
  const target = path.join(PIECES, s.slug);
  mkdirSync(target, { recursive: true });
  for (const f of COPY_FILES) {
    const from = path.join(s.dir, f);
    if (existsSync(from)) copyFileSync(from, path.join(target, f));
  }
}

// --- 3. meta 정규화 ---
function fixAnswers(meta, where, extraQuestion) {
  if (!Array.isArray(meta.answers)) {
    if (typeof meta.answers === 'string') meta.answers = meta.answers.split(/[,/]/).map((x) => x.trim()).filter(Boolean);
    else return;
  }
  const bad = meta.answers.filter((a) => !ANSWERS.includes(a));
  if (!bad.length) return;
  const out = [];
  for (const a of meta.answers) {
    const v = ANSWERS.includes(a) ? a : ANSWER_ALIAS[a];
    if (v && !out.includes(v)) out.push(v);
  }
  // 조각이 스스로 적은 question 칸(없으면 backlog)에서 SPEC 낱말을 보탬
  const q = [meta.question, extraQuestion].find((x) => typeof x === 'string' && x) ?? '';
  for (const v of q.split(/[,/]/).map((x) => x.trim())) if (ANSWERS.includes(v) && !out.includes(v)) out.push(v);
  if (out.length) {
    warn.push(`${where}: answers ${JSON.stringify(bad)} → ${JSON.stringify(out)}`);
    meta.answers = out;
  } else warn.push(`${where}: answers ${JSON.stringify(bad)} 를 SPEC 낱말로 못 바꿈`);
}

function fixFamily(meta, where) {
  if (FAMILIES.includes(meta.family)) return;
  const v = FAMILY_ALIAS[meta.family];
  if (v && FAMILIES.includes(v)) meta.family = v;
  else warn.push(`${where}: family ${meta.family} 가 ontology 에 없음`);
}

function fillDefaults(meta) {
  const d = {
    motion: 'none',
    motionRef: [],
    license: 'MIT',
    credits: [],
    origin: { type: 'original', from: '' },
  };
  for (const [k, v] of Object.entries(d)) if (meta[k] === undefined || meta[k] === null) meta[k] = v;
  if (meta.origin && typeof meta.origin === 'object' && meta.origin.from === undefined) meta.origin.from = '';
}

const trackFallback = [];
function normalize(slug, mode) {
  const file = path.join(PIECES, slug, 'meta.json');
  if (!existsSync(file)) {
    warn.push(`pieces/${slug}: meta.json 없음`);
    return;
  }
  const meta = readJSON(file);
  const where = `pieces/${slug}`;
  if (meta.slug === undefined) meta.slug = slug;
  let row = null;
  if (mode === 'standalone') {
    const deck = backlogDeck.get(slug);
    const base = backlog.get(slug);
    row = deck ?? base ?? null;
    if (row) {
      for (const k of BACKLOG_FILL) {
        if (k === 'track') continue;
        if ((meta[k] === undefined || meta[k] === '') && row[k]) meta[k] = row[k];
      }
    }
    if (!meta.track) {
      if (deck) meta.track = 'deck';
      else if (base?.track) meta.track = base.track;
      else {
        meta.track = 'base';
        trackFallback.push(slug);
      }
    }
    meta.themes = [];
  } else if (mode === 'kit') {
    meta.track = 'base';
    meta.themes = [...KIT_THEMES];
  } else {
    meta.track = 'legacy';
    if (!Array.isArray(meta.themes)) meta.themes = [];
  }
  fillDefaults(meta);
  fixFamily(meta, where);
  fixAnswers(meta, where, row?.question);
  for (const k of PIECE_KEYS) if (!(k in meta)) warn.push(`${where}: 필수 칸 ${k} 없음`);
  writeJSON(file, meta);
}

const standaloneSet = new Set(standalone.map((s) => s.slug));
const kitSet = new Set(kitSlugs);
const pieceDirs = readdirSync(PIECES).filter((s) => !s.startsWith('.') && !s.startsWith('_') && existsSync(path.join(PIECES, s, 'index.html'))).sort();
for (const slug of pieceDirs) normalize(slug, kitSet.has(slug) ? 'kit' : standaloneSet.has(slug) ? 'standalone' : 'legacy');

// --- 4. thumb ---
const needShot = [];
for (const slug of pieceDirs) {
  const html = path.join(PIECES, slug, 'index.html');
  const thumb = path.join(PIECES, slug, 'thumb.png');
  if (!existsSync(thumb)) needShot.push(slug);
  else if (kitSet.has(slug) && (state.thumbs[slug] !== sha(html) || before[slug] !== sha(html))) needShot.push(slug);
}
const shotFailed = new Set();
let thumbLine = 'THUMBS skipped (--no-thumbs)';
if (needShot.length && !noThumbs) {
  const t = spawnSync(process.execPath, [P('scripts', 'thumbs.mjs'), '--root', REPO, ...needShot.map((s) => `pieces/${s}`)], {
    cwd: REPO,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'inherit'],
    maxBuffer: 64 * 1024 * 1024,
  });
  const lines = (t.stdout ?? '').trim().split('\n');
  for (const l of lines) {
    if (!l.startsWith('FAIL ')) continue;
    warn.push(`thumb ${l}`);
    const m = /^FAIL pieces\/([^:]+):/.exec(l);
    if (m) shotFailed.add(m[1]);
  }
  thumbLine = lines.at(-1);
} else if (!needShot.length) thumbLine = 'THUMBS nothing to do';
for (const slug of kitSlugs) {
  if (noThumbs && needShot.includes(slug)) continue;
  if (shotFailed.has(slug)) delete state.thumbs[slug];
  else if (existsSync(path.join(PIECES, slug, 'thumb.png'))) state.thumbs[slug] = sha(path.join(PIECES, slug, 'index.html'));
}
state.imported = [...new Set([...state.imported, ...newSet])].sort();
state.thumbs = Object.fromEntries(Object.keys(state.thumbs).sort().map((k) => [k, state.thumbs[k]]));
writeJSON(STATE_FILE, { imported: state.imported, thumbs: state.thumbs });
console.log(`${thumbLine} (asked ${noThumbs ? 0 : needShot.length})`);
const noThumb = pieceDirs.filter((s) => !existsSync(path.join(PIECES, s, 'thumb.png')));
if (noThumb.length) warn.push(`thumb.png 없음: ${noThumb.join(', ')}`);

// --- 5. index.json ---
const ix = spawnSync(process.execPath, [P('scripts', 'build.mjs')], { cwd: REPO, encoding: 'utf8' });
const ixOut = (ix.stdout ?? '').trim().split('\n');
for (const l of ixOut) if (l.startsWith('SKIP ')) warn.push(l);
console.log(ixOut.at(-1));

if (trackFallback.length) warn.push(`backlog 에 없어 track base 로 둠: ${trackFallback.join(', ')}`);
for (const w of warn) console.log(`WARN ${w}`);
const total = readdirSync(PIECES).filter((s) => existsSync(path.join(PIECES, s, 'index.html'))).length;
console.log(`IMPORT kit ${kitOut} standalone ${standalone.length} replaced ${replaced} pieces ${total}`);
