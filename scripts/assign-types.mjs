#!/usr/bin/env node
/**
 * assign-types.mjs: 조각마다 사전의 대표 종류 1개와 부 종류를 정해 vocab/piece-types.json 에 씀.
 *   node scripts/assign-types.mjs [--root <dir>]
 * 조각 meta.json 은 고치지 않음(읽기만). 같은 입력이면 같은 파일.
 * 대표 종류 순서: vocab/piece-types.overrides.json({slug: id} 또는 {slug: {type}}) > meta 의 type 칸(base-*) >
 *   _work/vocab/kind2id.json(kind 원문 → id) > vocab/src/own-map.json(kind 원문 → 고유 id)
 * 부 종류: vocab/piece-types.subtypes.json({slug: [id…]}). 두 종류에 걸치는 조각에만 둠. 대표와 같은 id 는 뺌
 * 검사: 모든 id 가 vocab/vocab.json 에 있음, 대표를 못 정한 조각 0. 어긋나면 종료 1
 * 끝줄 `TYPES pieces n mapped a base b override c subtypes s`
 */
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const argv = process.argv.slice(2);
const at = argv.indexOf('--root');
const root = at >= 0 ? path.resolve(argv[at + 1]) : path.resolve(HERE, '..');
const read = (p) => JSON.parse(readFileSync(p, 'utf8'));
const readOpt = (p, d) => (existsSync(p) ? read(p) : d);

const vocab = read(path.join(root, 'vocab', 'vocab.json'));
const ids = new Set(vocab.types.map((t) => t.id));
const kind2id = readOpt(path.join(root, '_work', 'vocab', 'kind2id.json'), {});
const ownMap = readOpt(path.join(root, 'vocab', 'src', 'own-map.json'), {});
const overrides = readOpt(path.join(root, 'vocab', 'piece-types.overrides.json'), {});
const subtypes = readOpt(path.join(root, 'vocab', 'piece-types.subtypes.json'), {});

const errors = [];
const out = {};
const n = { mapped: 0, base: 0, override: 0, subtypes: 0 };
const base = path.join(root, 'pieces');
const slugs = readdirSync(base)
  .filter((s) => !s.startsWith('.') && !s.startsWith('_') && existsSync(path.join(base, s, 'meta.json')))
  .sort();
for (const slug of slugs) {
  const meta = read(path.join(base, slug, 'meta.json'));
  let type = null;
  const ov = overrides[slug];
  if (ov) {
    type = typeof ov === 'string' ? ov : ov.type;
    n.override += 1;
  } else if (typeof meta.type === 'string' && meta.type) {
    type = meta.type;
    n.base += 1;
  } else if (kind2id[meta.kind] || ownMap[meta.kind]) {
    type = kind2id[meta.kind] || ownMap[meta.kind];
    n.mapped += 1;
  }
  if (!type) {
    errors.push(`${slug}: no type for kind ${JSON.stringify(meta.kind)} (add to vocab/piece-types.overrides.json)`);
    continue;
  }
  if (!ids.has(type)) errors.push(`${slug}: type ${type} not in vocab`);
  const subs = [...new Set(subtypes[slug] ?? [])].filter((s) => s !== type);
  for (const s of subs) if (!ids.has(s)) errors.push(`${slug}: subtype ${s} not in vocab`);
  if (subs.length) n.subtypes += 1;
  out[slug] = { type, subtypes: subs };
}
for (const s of Object.keys(subtypes)) if (!out[s]) errors.push(`subtypes: unknown piece ${s}`);
for (const s of Object.keys(overrides)) if (!out[s]) errors.push(`overrides: unknown piece ${s}`);

for (const e of errors) console.log(`ERROR ${e}`);
if (errors.length) {
  console.log(`TYPES FAIL ${errors.length}`);
  process.exit(1);
}
writeFileSync(path.join(root, 'vocab', 'piece-types.json'), `${JSON.stringify(out, null, 2)}\n`);
console.log(
  `TYPES pieces ${slugs.length} mapped ${n.mapped} base ${n.base} override ${n.override} subtypes ${n.subtypes}`,
);
