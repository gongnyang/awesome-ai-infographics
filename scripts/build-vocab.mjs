#!/usr/bin/env node
/**
 * build-vocab.mjs: 차트 사전 원본(vocab/src)을 합쳐 vocab/vocab.json 하나로 씀.
 *   node scripts/build-vocab.mjs [--root <dir>]
 * 읽는 것: vocab/src/part-1.json … part-N.json(표준 종류), own.json(고유 종류), parts.json(부위),
 *   expressions.json(표현 낱말 terms), repo-parts.json(저장소 부품), vocab/alias-exclude.json(뺄 별칭, 없으면 빈 목록)
 * 꼴: {types:[…], groups:[{id, ko, en}], parts, expressions:{terms}, repoParts}
 *   types 는 표준(part 순서) 다음 고유. 항목마다 own 칸(원본 값, 없으면 false)과 origin 칸(standard|own: 온 파일)
 * 검사: id 중복 0, avoidWhen.use·discouraged.use 가 전부 있는 id, 필수 칸 누락 0. 어긋나면 종료 1
 * alias-exclude.json 꼴: [{"type": "<id 또는 생략=전부>", "alias": "<뺄 이름>"}] (문자열 "id:이름" 도 받음)
 * vocab/alias-add.json(더할 별칭, 없으면 빈 것) 꼴: {"<id>": ["별칭", …]}. 한글이 든 이름은 aliases_ko, 아니면 aliases_en 끝에 붙임(이미 있으면 건너뜀)
 * 끝줄 `VOCAB types n standard a own b groups g parts p terms t aliasesExcluded e aliasesAdded d`
 */
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const argv = process.argv.slice(2);
const at = argv.indexOf('--root');
const root = at >= 0 ? path.resolve(argv[at + 1]) : path.resolve(HERE, '..');
const SRC = path.join(root, 'vocab', 'src');
const read = (p) => JSON.parse(readFileSync(p, 'utf8'));

// 갈래 이름. 원본 항목의 group 값이 id. 한국어 갈래는 ko 가 id 와 같고, 새 갈래 4개의 한국어 이름은
// _survey/vocab/V1-taxonomies.md 「묶이지 않은 kind」 표와 「모자란 갈래」의 이름
const GROUP_NAMES = {
  비교: ['비교', 'Comparison'],
  추이: ['추이', 'Change over time'],
  분포: ['분포', 'Distribution'],
  관계: ['관계', 'Correlation'],
  구성: ['구성', 'Part-to-whole'],
  순위: ['순위', 'Ranking'],
  편차: ['편차', 'Deviation'],
  공간: ['공간', 'Spatial'],
  흐름: ['흐름', 'Flow'],
  연결: ['연결', 'Network'],
  위계: ['위계', 'Hierarchy'],
  일정: ['일정', 'Schedule'],
  '단일 수치': ['단일 수치', 'Single value'],
  '과정·구조': ['과정·구조', 'Process and structure'],
  '개념 비교': ['개념 비교', 'Concept comparison'],
  table: ['표', 'Table'],
  'text-box': ['글 상자·주석', 'Text box and annotation'],
  'data-processing': ['데이터 처리 동작', 'Data processing'],
  'model-structure': ['모델 구조·ML 진단', 'Model structure and ML diagnostics'],
};
const NEW_GROUPS = ['table', 'text-box', 'data-processing', 'model-structure'];

const REQUIRED = [
  'id', 'ko', 'en', 'aliases_ko', 'aliases_en', 'group', 'definition', 'says', 'encoding', 'data',
  'useWhen', 'avoidWhen', 'strengths', 'pitfalls', 'expression', 'parts', 'sources',
];
const ARRAYS = ['aliases_ko', 'aliases_en', 'encoding', 'useWhen', 'avoidWhen', 'strengths', 'pitfalls', 'expression', 'parts', 'sources'];

const errors = [];
const partFiles = readdirSync(SRC)
  .filter((f) => /^part-\d+\.json$/.test(f))
  .sort((a, b) => Number(a.match(/\d+/)[0]) - Number(b.match(/\d+/)[0]));
const standard = partFiles.flatMap((f) => read(path.join(SRC, f)));
const own = read(path.join(SRC, 'own.json'));

// 뺄 별칭
const exPath = path.join(root, 'vocab', 'alias-exclude.json');
const excludeRaw = existsSync(exPath) ? read(exPath) : [];
if (!Array.isArray(excludeRaw)) errors.push('alias-exclude.json must be an array');
const exclude = (Array.isArray(excludeRaw) ? excludeRaw : []).map((e) => {
  if (typeof e === 'string') {
    const i = e.indexOf(':');
    return i > 0 ? { type: e.slice(0, i), alias: e.slice(i + 1) } : { type: null, alias: e };
  }
  return { type: e?.type ?? null, alias: e?.alias };
});
const isExcluded = (id, name) => exclude.some((e) => e.alias === name && (e.type === null || e.type === id));
let aliasesExcluded = 0;
const keepAliases = (id, list) =>
  list.filter((a) => {
    if (isExcluded(id, a)) {
      aliasesExcluded += 1;
      return false;
    }
    return true;
  });

// 더할 별칭
const addPath = path.join(root, 'vocab', 'alias-add.json');
const addRaw = existsSync(addPath) ? read(addPath) : {};
if (!addRaw || typeof addRaw !== 'object' || Array.isArray(addRaw)) errors.push('alias-add.json must be an object {id: [alias]}');
const aliasAdd = addRaw && typeof addRaw === 'object' && !Array.isArray(addRaw) ? addRaw : {};
let aliasesAdded = 0;

const types = [...standard.map((t) => ({ t, own: false })), ...own.map((t) => ({ t, own: true }))].map(({ t, own: fromOwn }) => {
  const out = { ...t };
  // 원본에 own 칸이 있으면 그 값, 없으면 표준은 false. 고유 파일 항목은 원본 값 유지
  out.own = typeof t.own === 'boolean' ? t.own : fromOwn ? true : false;
  out.origin = fromOwn ? 'own' : 'standard'; // 어느 원본 파일에서 왔나(own.json 은 own 칸 값이 섞여 있어 따로 둠)
  if ('discouraged' in t === false) out.discouraged = null;
  if (Array.isArray(t.aliases_ko)) out.aliases_ko = keepAliases(t.id, t.aliases_ko);
  if (Array.isArray(t.aliases_en)) out.aliases_en = keepAliases(t.id, t.aliases_en);
  for (const a of Array.isArray(aliasAdd[t.id]) ? aliasAdd[t.id] : []) {
    if (typeof a !== 'string' || !a.trim()) continue;
    const key = /[\uac00-\ud7a3]/.test(a) ? 'aliases_ko' : 'aliases_en';
    const known = [out.ko, out.en, ...(out.aliases_ko ?? []), ...(out.aliases_en ?? [])];
    if (known.includes(a)) continue;
    out[key] = [...(out[key] ?? []), a];
    aliasesAdded += 1;
  }
  return out;
});

// 필수 칸
for (const t of types) {
  const who = t.id ?? '(id 없음)';
  for (const k of REQUIRED) {
    if (t[k] === undefined || t[k] === null || (typeof t[k] === 'string' && t[k].trim() === '')) errors.push(`${who}: missing ${k}`);
  }
  for (const k of ARRAYS) if (t[k] !== undefined && !Array.isArray(t[k])) errors.push(`${who}: ${k} must be an array`);
}
// id 중복
const seen = new Map();
for (const t of types) seen.set(t.id, (seen.get(t.id) ?? 0) + 1);
for (const [id, n] of seen) if (n > 1) errors.push(`duplicate id ${id} x${n}`);
const ids = new Set(types.map((t) => t.id));
for (const [id, list] of Object.entries(aliasAdd)) {
  if (!ids.has(id)) errors.push(`alias-add.json: unknown type ${id}`);
  if (!Array.isArray(list)) errors.push(`alias-add.json: ${id} must be an array`);
}
// avoidWhen.use·discouraged.use
for (const t of types) {
  for (const a of Array.isArray(t.avoidWhen) ? t.avoidWhen : []) {
    if (a && a.use !== null && a.use !== undefined && !ids.has(a.use)) errors.push(`${t.id}: avoidWhen.use ${a.use} not in vocab`);
  }
  if (t.discouraged && t.discouraged.use !== null && t.discouraged.use !== undefined && !ids.has(t.discouraged.use)) {
    errors.push(`${t.id}: discouraged.use ${t.discouraged.use} not in vocab`);
  }
}

// 갈래: 항목 순서대로 모으고 새 갈래 4개를 더함
const groupIds = [];
for (const t of types) if (t.group && !groupIds.includes(t.group)) groupIds.push(t.group);
for (const g of NEW_GROUPS) if (!groupIds.includes(g)) groupIds.push(g);
const groups = groupIds.map((id) => {
  const n = GROUP_NAMES[id];
  if (!n) errors.push(`group ${id}: no name`);
  return { id, ko: n ? n[0] : id, en: n ? n[1] : id, types: types.filter((t) => t.group === id).length };
});

const parts = read(path.join(SRC, 'parts.json'));
const expr = read(path.join(SRC, 'expressions.json'));
const repoParts = read(path.join(SRC, 'repo-parts.json'));
const vocab = { types, groups, parts, expressions: { terms: expr.terms }, repoParts };

for (const e of errors) console.log(`ERROR ${e}`);
if (errors.length) {
  console.log(`VOCAB FAIL ${errors.length}`);
  process.exit(1);
}
writeFileSync(path.join(root, 'vocab', 'vocab.json'), `${JSON.stringify(vocab, null, 2)}\n`);
console.log(
  `VOCAB types ${types.length} standard ${standard.length} own ${own.length} groups ${groups.length} parts ${parts.length} terms ${expr.terms.length} aliasesExcluded ${aliasesExcluded} aliasesAdded ${aliasesAdded}`,
);
