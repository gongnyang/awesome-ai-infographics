#!/usr/bin/env node
/**
 * build.mjs: validate를 통과한 품목만 모아 <root>/index.json을 씀(SPEC.md 「index.json」 꼴).
 *   node scripts/build.mjs [--root <dir>]
 * slug 순 정렬, 시각 값을 넣지 않아 같은 입력이면 같은 파일이 나옴.
 * 먼저 build-routes 로 routes/ 를 다시 만들고, index.json 에 routes 요약을 더함.
 * 나눈 색인도 씀: index/pieces.json·recipes.json·layouts.json·examples.json(전체 메타), index/routes.json(route.json 전부),
 * index/lite.json(조각마다 slug·ko·family·kind·question·shape·track·oneLiner 만 + 조합·배치·예시·루트 요약).
 * index.json 은 기존 꼴(전체 메타) 그대로 둠: build-site·build-docs 와 생성 문서(SKILL.md 의 jq 예)가 그 칸을 읽음.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { ANSWERS, KINDS, parseRoot, validateAll } from './validate.mjs';
import { buildRoutes, pieceQuestions, writeRoutes } from './build-routes.mjs';

const root = parseRoot(process.argv.slice(2));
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
  index[r.kind].push({ ...r.meta, files: { html: `${rel}/index.html`, thumb } });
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
const c = index.counts;
console.log(
  `BUILD index.json pieces ${c.pieces} recipes ${c.recipes} layouts ${c.layouts} examples ${c.examples} routes ${c.routes} skipped ${skipped.length}`,
);
