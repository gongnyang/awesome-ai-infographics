#!/usr/bin/env node
/**
 * build.mjs: validate를 통과한 품목만 모아 <root>/index.json을 씀(SPEC.md 「index.json」 꼴).
 *   node scripts/build.mjs [--root <dir>]
 * slug 순 정렬, 시각 값을 넣지 않아 같은 입력이면 같은 파일이 나옴.
 * 먼저 build-routes 로 routes/ 를 다시 만들고, index.json 에 routes 요약을 더함.
 * 나눈 색인도 씀: index/pieces.json·recipes.json·layouts.json·examples.json(전체 메타), index/routes.json(route.json 전부),
 * index/lite.json(조각마다 slug·ko·family·kind·question·shape·track·oneLiner 만 + 조합·배치·예시·루트 요약).
 * index.json 은 기존 꼴(전체 메타) 그대로 둠: build-site·build-docs 와 생성 문서(SKILL.md 의 jq 예)가 그 칸을 읽음.
 * 차트 사전(vocab/vocab.json, vocab/piece-types.json. 먼저 build-vocab·assign-types)을 조각마다 합침:
 *   type(사전 id), typeKo, typeEn, subtypes, aliases(대표 종류의 aliases_ko + en + aliases_en), group, form(meta 의 kind 원문).
 *   kind 는 meta 원문 그대로 둠: build-site 의 FORM_KIND·repsOf·formOf 가 kind 낱말을 읽어 사전 이름으로 바꾸면 형태 51개가 달라짐
 *   (_work/codex/v3/SITE-TODO.md). expression 은 expressions.json 의 map 으로 표준 id 배열(null 버림, 중복 제거), 원래 값은 expressionRaw.
 *   최상위에 vocab 요약과 typeCounts(종류별 대표 조각 수, 사전 순서, 0개 포함)
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { ANSWERS, KINDS, parseRoot, validateAll } from './validate.mjs';
import { buildRoutes, pieceQuestions, writeRoutes } from './build-routes.mjs';

const root = parseRoot(process.argv.slice(2));
const readJson = (p) => JSON.parse(readFileSync(p, 'utf8'));
const vocabPath = path.join(root, 'vocab', 'vocab.json');
const ptPath = path.join(root, 'vocab', 'piece-types.json');
const exprPath = path.join(root, 'vocab', 'src', 'expressions.json');
// 사전이 없는 root(시험용 작은 폴더 등)는 사전 칸 없이 예전 꼴
const vocab = existsSync(vocabPath) ? readJson(vocabPath) : null;
const pieceTypes = vocab && existsSync(ptPath) ? readJson(ptPath) : {};
const exprMap = vocab && existsSync(exprPath) ? readJson(exprPath).map ?? {} : {};
const typeById = new Map((vocab?.types ?? []).map((t) => [t.id, t]));
const vocabWarn = [];
const builtRoutes = buildRoutes(root);
writeRoutes(root, builtRoutes);
const results = validateAll(root);
const pkgPath = path.join(root, 'package.json');
const pkg = existsSync(pkgPath) ? JSON.parse(readFileSync(pkgPath, 'utf8')) : {};

const index = {
  name: 'awesome-ai-viz',
  version: pkg.version ?? '0.1.0',
  counts: {},
  answers: [],
  pieces: [],
  recipes: [],
  layouts: [],
  examples: [],
  routes: [],
};

const skipped = [];
for (const r of results) {
  if (!r.ok) {
    skipped.push(`${r.kind}/${r.slug}`);
    continue;
  }
  const rel = `${r.kind}/${r.slug}`;
  const thumb = existsSync(path.join(root, rel, 'thumb.png')) ? `${rel}/thumb.png` : null;
  index[r.kind].push({ ...(r.kind === 'pieces' ? withVocab(r.meta) : r.meta), files: { html: `${rel}/index.html`, thumb } });
}

/** 조각 meta 에 사전 칸을 더함. meta 는 고치지 않고 색인에만 */
function withVocab(meta) {
  if (!vocab) return meta;
  const pt = pieceTypes[meta.slug];
  const t = pt ? typeById.get(pt.type) : null;
  if (!t) {
    vocabWarn.push(`${meta.slug}: no type`);
    return meta;
  }
  const out = { ...meta };
  out.form = meta.kind ?? null;
  out.type = t.id;
  out.typeKo = t.ko;
  out.typeEn = t.en;
  out.subtypes = pt.subtypes ?? [];
  out.aliases = [...new Set([...(t.aliases_ko ?? []), t.en, ...(t.aliases_en ?? [])])];
  out.group = t.group;
  if (Array.isArray(meta.expression)) {
    const std = [];
    for (const e of meta.expression) {
      if (!Object.hasOwn(exprMap, e)) {
        vocabWarn.push(`${meta.slug}: expression not in map: ${e}`);
        if (!std.includes(e)) std.push(e);
        continue;
      }
      const v = exprMap[e];
      if (v !== null && !std.includes(v)) std.push(v);
    }
    out.expressionRaw = meta.expression;
    out.expression = std;
  }
  return out;
}

for (const kind of Object.keys(KINDS)) {
  index[kind].sort((a, b) => (a.slug < b.slug ? -1 : a.slug > b.slug ? 1 : 0));
}
index.counts = {
  pieces: index.pieces.length,
  recipes: index.recipes.length,
  layouts: index.layouts.length,
  examples: index.examples.length,
};
// 실린 조각이 쓰는 answers 낱말, SPEC 낱말 순서
const used = new Set(index.pieces.flatMap((p) => p.answers));
index.answers = ANSWERS.filter((a) => used.has(a));

// 루트 요약(장 순서만). 장마다 조합·조각 후보는 index/routes.json 과 routes/<slug>/route.json
index.routes = builtRoutes.routes.map((r) => ({
  slug: r.slug,
  ko: r.ko,
  reader: r.reader,
  themes: r.themes,
  slides: r.slides.map((s) => s.slide),
  examples: r.examples,
  file: `routes/${r.slug}/route.json`,
}));
index.counts.routes = index.routes.length;

if (vocab) {
  const typeCounts = Object.fromEntries(vocab.types.map((t) => [t.id, 0]));
  for (const p of index.pieces) if (p.type && Object.hasOwn(typeCounts, p.type)) typeCounts[p.type] += 1;
  const empty = Object.keys(typeCounts).filter((id) => typeCounts[id] === 0);
  index.vocab = {
    file: 'vocab/vocab.json',
    types: vocab.types.length,
    standard: vocab.types.filter((t) => t.origin !== 'own').length,
    own: vocab.types.filter((t) => t.origin === 'own').length,
    groups: vocab.groups.length,
    parts: vocab.parts.length,
    expressionTerms: vocab.expressions.terms.length,
    typesWithPieces: vocab.types.length - empty.length,
    emptyTypes: empty.length,
    piecesWithSubtypes: index.pieces.filter((p) => (p.subtypes ?? []).length > 0).length,
  };
  index.typeCounts = typeCounts;
}

const json = (v) => `${JSON.stringify(v, null, 2)}\n`;
writeFileSync(path.join(root, 'index.json'), json(index));

// 나눈 색인
const idxDir = path.join(root, 'index');
mkdirSync(idxDir, { recursive: true });
for (const kind of Object.keys(KINDS)) writeFileSync(path.join(idxDir, `${kind}.json`), json(index[kind]));
writeFileSync(path.join(idxDir, 'routes.json'), json(builtRoutes.routes));
const lite = {
  name: index.name,
  version: index.version,
  counts: index.counts,
  ...(index.vocab ? { vocab: index.vocab } : {}),
  answers: index.answers,
  files: {
    pieces: 'index/pieces.json',
    recipes: 'index/recipes.json',
    layouts: 'index/layouts.json',
    examples: 'index/examples.json',
    routes: 'index/routes.json',
  },
  routes: index.routes,
  pieces: index.pieces.map((p) => ({
    slug: p.slug,
    ko: p.ko,
    family: p.family,
    kind: p.kind,
    ...(vocab ? { type: p.type ?? null, typeKo: p.typeKo ?? null, aliases: p.aliases ?? [] } : {}),
    question: pieceQuestions(p),
    shape: p.shape ?? null,
    track: p.track ?? null,
    oneLiner: p.oneLiner,
  })),
  recipes: index.recipes.map((r) => {
    const info = builtRoutes.recipeInfo.find((x) => x.slug === r.slug);
    return { slug: r.slug, ko: r.ko, says: r.says, layout: r.layout, slides: info ? info.slides : [], routes: r.routes ?? [] };
  }),
  layouts: index.layouts.map((l) => ({ slug: l.slug, ko: l.ko, oneLiner: l.oneLiner })),
  examples: index.examples.map((e) => ({ slug: e.slug, ko: e.ko, kind: e.kind, route: e.route ?? null })),
};
writeFileSync(path.join(idxDir, 'lite.json'), json(lite));
for (const s of skipped) console.log(`SKIP ${s} (validate FAIL)`);
for (const w of vocabWarn) console.log(`WARN ${w}`);
const c = index.counts;
console.log(
  `BUILD index.json pieces ${c.pieces} recipes ${c.recipes} layouts ${c.layouts} examples ${c.examples} routes ${c.routes} skipped ${skipped.length}`,
);
