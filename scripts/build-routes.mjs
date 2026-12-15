#!/usr/bin/env node
/**
 * build-routes.mjs: ontology.json 의 axes.route 마다 routes/<route>/route.json 과 README.md 를 만듦.
 *   node scripts/build-routes.mjs [--root <dir>]
 * 끝줄 `ROUTES n slides m gaps k`. 다시 돌려도 같은 입력이면 같은 파일(시각 값 없음).
 *
 * 길: route → slides(장 유형 순서) → 장마다 recipes(조합) + pieces(직접 고를 조각 상위 6개).
 * - 조합의 장 연결은 recipes/<slug>/recipe.json 의 slides·routes 칸. 그 칸이 없는 옛 조합은 LEGACY_RECIPE_SLIDES 표로 붙임(recipe.json 은 고치지 않음)
 * - 조각 후보는 SLIDE_HINTS(장 유형 → 질문·데이터 꼴·형태 낱말)로 조각 meta 의 answers·question·shape·form(없으면 kind, 옛 형태 낱말) 을 점수 매겨 고름. track legacy 는 뒤로 밀림
 * - 예시는 examples/<slug>/example.json 의 route 가 같은 것. example.slides 에 장별 조각이 적혀 있으면 그 조각을 그 장 후보 앞에 둠
 * - 배치 후보는 ontology.json layoutSlides(배치 → 장 유형·루트). routes 칸이 있으면 그 루트의 장에만 붙음. held 는 잇지 않음. layouts/<slug>/layout.json 이 없으면 건너뜀
 *   그 장에 붙은 배치의 칸(slots[].pieces)에 적힌 조각은 조각 후보 점수를 더 받음
 * - meta 파일이 없는 폴더(다른 작업이 만드는 중)는 건너뛰고 수만 셈
 * - gaps = 조합도 조각 후보도 없는 장 유형
 * - README 는 조각을 사전 종류 이름(slug) 꼴로, 장 유형은 한글 이름과 하려는 말을 나눠 적음. 이름은 vocab/ 에서 읽고 route.json 에는 넣지 않음
 */
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
export const REPO_ROOT = path.resolve(HERE, '..');
export const PIECE_LIMIT = 6;

// 옛 조합 12개(slides·routes 칸 없음)의 장 유형. 조합 says·조각을 보고 붙임
export const LEGACY_RECIPE_SLIDES = {
  'before-after-two-up': ['before-after', 'compare'],
  'decide-with-matrix': ['decide', 'compare'],
  'flow-of-volume': ['flow', 'breakdown'],
  'gap-to-target': ['target-gap'],
  'handoff-bottleneck': ['handoff'],
  'how-it-works': ['how-it-works', 'process'],
  'kpi-then-trend': ['kpi-trend', 'main-trend'],
  'one-number-proof': ['one-number', 'big-statement-proof'],
  'rank-and-why': ['segment-compare', 'finding'],
  'schedule-and-status': ['plan', 'status'],
  'structure-then-sequence': ['concept-structure', 'how-it-works', 'scope-structure'],
  'where-it-leaks': ['cause', 'finding'],
};

// 장 유형 → 조각 고르는 단서. q: 질문 낱말(앞일수록 무겁게), shapes: 데이터 꼴, kinds: kind 에 들어가면 가산할 낱말
export const SLIDE_HINTS = {
  cover: { q: ['단일 수치'], shapes: ['single'], kinds: ['큰 숫자', 'number'] },
  question: { q: ['개념 비교', '단일 수치'], shapes: ['two-points', 'single', 'options'], kinds: ['contrast', 'pair'] },
  'one-number': { q: ['단일 수치'], shapes: ['single', 'part-whole'], kinds: ['큰 숫자', '와플', 'number', '아이소타입'] },
  'kpi-trend': { q: ['단일 수치', '추이'], shapes: ['single', 'time-series'], kinds: ['KPI', '지표 표', '스파크'] },
  'kpi-row': { q: ['단일 수치'], shapes: ['single', 'category-value'], kinds: ['KPI', '지표 표', '큰 숫자', '게이지'] },
  'target-gap': { q: ['편차', '단일 수치'], shapes: ['category-value', 'single', 'two-points'], kinds: ['불릿', '게이지', '목표', '덤벨', '방사형'] },
  cause: { q: ['편차', '구성', '흐름'], shapes: ['tree', 'steps', 'category-value'], kinds: ['퍼널', '깔때기', '폭포', '피시본', '원인', '파레토'] },
  finding: { q: ['편차', '비교', '순위'], shapes: ['category-value', 'two-points', 'time-series'], kinds: ['막대', '선'] },
  distribution: { q: ['분포'], shapes: ['sample'], kinds: ['히스토그램', '박스', '바이올린', '분포'] },
  relation: { q: ['관계'], shapes: ['xy', 'matrix'], kinds: ['산점도', '버블', '상관'] },
  'segment-compare': { q: ['비교', '순위'], shapes: ['category-series', 'category-value'], kinds: ['묶은 막대', '작은 그림', '레이더', '정렬'] },
  problem: { q: ['편차', '단일 수치'], shapes: ['two-points', 'single'], kinds: ['scale', 'pile', '전후'] },
  'before-after': { q: ['편차', '비교'], shapes: ['two-points'], kinds: ['전후', 'before', '슬로프'] },
  compare: { q: ['개념 비교', '비교'], shapes: ['options', 'two-points'], kinds: ['비교판', '대조', 'contrast'] },
  'how-it-works': { q: ['과정·구조', '흐름'], shapes: ['steps', 'blocks', 'links'], kinds: ['흐름도', '구조도', 'pipeline', 'wiring'] },
  process: { q: ['과정·구조', '흐름'], shapes: ['steps'], kinds: ['과정', '흐름도', 'pipeline'] },
  'concept-structure': { q: ['위계', '구성', '개념 비교'], shapes: ['blocks', 'tree'], kinds: ['구조도', 'anatomy', '벤', 'concentric'] },
  'example-walk': { q: ['과정·구조', '흐름'], shapes: ['steps'], kinds: ['여정', 'stations', 'document', 'transformation'] },
  'recap-structure': { q: ['위계', '과정·구조'], shapes: ['tree', 'blocks'], kinds: ['마인드맵', '구조도', '트리'] },
  plan: { q: ['일정'], shapes: ['intervals'], kinds: ['간트', '타임라인', '연표', 'path'] },
  handoff: { q: ['흐름', '과정·구조'], shapes: ['steps', 'links'], kinds: ['스위밍레인', 'lanes', '시퀀스', '칸반'] },
  status: { q: ['일정', '편차'], shapes: ['intervals', 'steps', 'category-value'], kinds: ['간트', '칸반', '불릿', 'stair'] },
  risk: { q: ['관계', '개념 비교', '편차'], shapes: ['matrix', 'options'], kinds: ['사분면', '2x2', '히트맵', 'barrier'] },
  'scope-structure': { q: ['위계', '구성'], shapes: ['tree', 'blocks'], kinds: ['트리', '조직도', 'scope', '구조도'] },
  market: { q: ['구성', '단일 수치'], shapes: ['part-whole', 'tree', 'matrix'], kinds: ['마리메코', '트리맵', '원 묶음', '선버스트'] },
  traction: { q: ['추이'], shapes: ['time-series'], kinds: ['막대', '선', '코호트'] },
  proof: { q: ['비교', '편차'], shapes: ['two-points', 'category-value'], kinds: ['evidence', '막대', '전후'] },
  decide: { q: ['개념 비교'], shapes: ['options', 'matrix'], kinds: ['비교판', '사분면', 'verdict', 'decision'] },
  ask: { q: ['단일 수치', '구성'], shapes: ['single', 'part-whole'], kinds: ['파이', '비율', '큰 숫자'] },
  'main-trend': { q: ['추이'], shapes: ['time-series'], kinds: ['선', '면'] },
  breakdown: { q: ['구성'], shapes: ['part-whole', 'tree', 'category-series'], kinds: ['트리맵', '쌓은', '누적', '도넛', '폭포'] },
  flow: { q: ['흐름', '연결'], shapes: ['links', 'steps'], kinds: ['생키', '퍼널', '코드'] },
  'detail-table': { q: ['단일 수치', '비교'], shapes: ['category-series', 'matrix'], kinds: ['지표 표', '스파크 표', '히트맵', '비교판'] },
  'method-note': { q: ['분포', '과정·구조'], shapes: ['sample', 'steps'], kinds: ['repeat', '누적 분포', '흐름도'] },
  'big-statement-proof': { q: ['단일 수치', '비교'], shapes: ['single', 'two-points'], kinds: ['evidence', 'scale', '큰 숫자'] },
  agenda: { q: ['과정·구조', '일정'], shapes: ['steps', 'intervals'], kinds: ['agenda', 'path', 'stair', '여정', 'stations'] },
  summary: { q: ['단일 수치', '비교', '편차'], shapes: ['single', 'two-points', 'category-value'], kinds: ['evidence', '큰 숫자', 'KPI'] },
  closing: { q: ['단일 수치', '일정'], shapes: ['single', 'intervals'], kinds: ['큰 숫자', 'verdict', 'decision', '타임라인'] },
  quote: { q: ['단일 수치', '구성'], shapes: ['single', 'part-whole'], kinds: ['아이소타입', '와플', '큰 숫자', 'evidence'] },
  statement: { q: ['단일 수치', '비교'], shapes: ['single', 'two-points'], kinds: ['scale', '큰 숫자', 'evidence'] },
};

export function parseRoot(argv) {
  const i = argv.indexOf('--root');
  if (i >= 0) {
    if (!argv[i + 1]) throw new Error('--root needs a path');
    return path.resolve(argv[i + 1]);
  }
  return REPO_ROOT;
}

const bySlug = (a, b) => (a.slug < b.slug ? -1 : a.slug > b.slug ? 1 : 0);

/** kind 폴더의 meta 를 읽음. meta 파일 없음·JSON 오류는 incomplete 로 셈 */
export function readKind(root, kind, metaName) {
  const base = path.join(root, kind);
  const items = [];
  const incomplete = [];
  if (!existsSync(base)) return { items, incomplete };
  for (const slug of readdirSync(base).sort()) {
    if (slug.startsWith('.') || slug.startsWith('_')) continue;
    const dir = path.join(base, slug);
    if (!statSync(dir).isDirectory()) continue;
    const p = path.join(dir, metaName);
    if (!existsSync(p)) {
      incomplete.push(slug);
      continue;
    }
    try {
      const meta = JSON.parse(readFileSync(p, 'utf8'));
      items.push({ ...meta, slug: meta.slug ?? slug });
    } catch {
      incomplete.push(slug);
    }
  }
  return { items: items.sort(bySlug), incomplete };
}

/** ontology layoutSlides → [{slug, slides, routes, pieces}]. held·layout.json 없는 배치는 빠짐(skipped 로 셈) */
export function readLayoutLinks(root, onto) {
  const table = onto.layoutSlides?.values ?? {};
  const held = new Set(onto.layoutSlides?.held ?? []);
  const links = [];
  const skipped = [];
  for (const slug of Object.keys(table).sort()) {
    if (held.has(slug)) continue;
    const p = path.join(root, 'layouts', slug, 'layout.json');
    if (!existsSync(p)) {
      skipped.push(slug);
      continue;
    }
    let meta = {};
    try {
      meta = JSON.parse(readFileSync(p, 'utf8'));
    } catch {
      skipped.push(slug);
      continue;
    }
    const pieces = [];
    for (const sl of Array.isArray(meta.slots) ? meta.slots : []) {
      for (const pc of Array.isArray(sl?.pieces) ? sl.pieces : []) if (typeof pc === 'string' && !pieces.includes(pc)) pieces.push(pc);
    }
    const v = table[slug] ?? {};
    links.push({ slug, slides: v.slides ?? [], routes: v.routes ?? [], pieces });
  }
  return { links, held: [...held].sort(), skipped };
}

/** 조각의 질문 낱말: answers ∪ question(문자열 "a/b", "a,b" 또는 배열) */
export function pieceQuestions(m) {
  const out = [];
  const add = (v) => {
    if (typeof v !== 'string') return;
    for (const s of v.split(/[\/,]/)) {
      const t = s.trim();
      if (t && !out.includes(t)) out.push(t);
    }
  };
  for (const a of m.answers ?? []) add(a);
  if (Array.isArray(m.question)) m.question.forEach(add);
  else add(m.question);
  return out;
}

/** 조합이 맡는 장 유형과 루트 */
export function recipeSlides(r) {
  if (Array.isArray(r.slides) && r.slides.length) return { slides: r.slides, source: 'recipe.json' };
  if (LEGACY_RECIPE_SLIDES[r.slug]) return { slides: LEGACY_RECIPE_SLIDES[r.slug], source: 'legacy-table' };
  return { slides: [], source: 'none' };
}

/** 조각의 옛 형태 낱말. 색인(index.json)은 form 칸, 조각 meta 는 kind 칸. 사전 이름(typeKo)으로 점수가 바뀌지 않게 이것만 읽음 */
export function formOfPiece(p) {
  return p.form ?? p.kind;
}

function scorePiece(p, hint, slideSlug, exampleBoost) {
  const qs = pieceQuestions(p);
  let s = 0;
  hint.q.forEach((q, i) => {
    if (qs[0] === q) s += 6 - i;
    else if (qs.includes(q)) s += 4 - i;
  });
  if (p.shape && hint.shapes.includes(p.shape)) s += 3 - Math.min(2, hint.shapes.indexOf(p.shape));
  const kind = `${formOfPiece(p) ?? ''} ${(p.en ?? '').toLowerCase()}`;
  if (hint.kinds.some((k) => kind.includes(k.toLowerCase()))) s += 7;
  // 예시가 이 장에 실제로 쓴 조각은 단서와 안 맞아도 후보에 넣음
  if (exampleBoost.has(p.slug)) s += 5;
  if (s <= 0) return 0;
  if (p.track === 'legacy') s -= 4;
  return s;
}

export function pickPieces(pieces, slideSlug, exampleBoost = new Set(), limit = PIECE_LIMIT, recipePieces = new Set()) {
  const hint = SLIDE_HINTS[slideSlug];
  if (!hint || limit <= 0) return [];
  const scored = pieces
    .map((p) => ({ p, s: scorePiece(p, hint, slideSlug, exampleBoost) }))
    .filter((x) => x.s > 0)
    .sort((a, b) => b.s - a.s || bySlug(a.p, b.p));
  // 같은 kind 는 2개까지(형태가 한 가지로 몰리지 않게)
  // 기본 차트 한 자리를 먼저 잡되 최종 표시 순서는 원래 점수를 따른다.
  const reserved = scored.find(({ p }) => p.engine && recipePieces.has(p.slug))
    ?? scored.find(({ p }) => p.engine);
  const chosen = new Set();
  const perKind = new Map();
  if (reserved) {
    chosen.add(reserved.p.slug);
    perKind.set(formOfPiece(reserved.p) ?? reserved.p.slug, 1);
  }
  for (const { p } of scored) {
    if (chosen.size >= limit) break;
    const kind = formOfPiece(p) ?? p.slug;
    const count = perKind.get(kind) ?? 0;
    if (chosen.has(p.slug) || count >= 2) continue;
    chosen.add(p.slug);
    perKind.set(kind, count + 1);
  }
  return scored.filter(({ p }) => chosen.has(p.slug)).map(({ p }) => p.slug);
}

/** example.slides → {slide: Set(piece)}, {slide: Set(recipe)} */
function exampleSlideMap(ex) {
  const pieces = {};
  const recipes = {};
  if (!Array.isArray(ex.slides)) return { pieces, recipes };
  for (const s of ex.slides) {
    if (!s || typeof s !== 'object' || typeof s.slide !== 'string') continue;
    for (const p of Array.isArray(s.pieces) ? s.pieces : []) (pieces[s.slide] ??= new Set()).add(p);
    const rs = Array.isArray(s.recipes) ? s.recipes : typeof s.recipe === 'string' ? [s.recipe] : [];
    for (const r of rs) (recipes[s.slide] ??= new Set()).add(r);
  }
  return { pieces, recipes };
}

function exampleSlideList(ex) {
  if (!Array.isArray(ex.slides)) return [];
  return ex.slides.map((s) => (typeof s === 'string' ? s : s && s.slide)).filter((s) => typeof s === 'string');
}

/** 예시에서 그 장을 보여 주는 링크(장 그림이 있으면 그것, 없으면 예시 페이지) */
function exampleSlideLink(root, ex, slideSlug) {
  const list = Array.isArray(ex.slides) ? ex.slides : [];
  const idx = list.findIndex((s) => (typeof s === 'string' ? s : s && s.slide) === slideSlug);
  if (idx < 0) return null;
  const item = list[idx];
  const n = item && typeof item === 'object' && Number.isInteger(item.n) ? item.n : idx + 1;
  const png = `examples/${ex.slug}/slides/${n}.png`;
  return existsSync(path.join(root, png)) ? png : `examples/${ex.slug}/index.html`;
}

export function buildRoutes(root = REPO_ROOT) {
  const ontoPath = path.join(root, 'ontology.json');
  // ontology 가 없는 root(시험용 작은 폴더 등)는 루트 없이 빈 결과
  const onto = existsSync(ontoPath) ? JSON.parse(readFileSync(ontoPath, 'utf8')) : {};
  const routeAxis = onto.axes?.route?.values ?? {};
  const slideAxis = onto.axes?.slide?.values ?? {};
  const P = readKind(root, 'pieces', 'meta.json');
  const R = readKind(root, 'recipes', 'recipe.json');
  const E = readKind(root, 'examples', 'example.json');
  const pieceSet = new Set(P.items.map((p) => p.slug));
  const recipeSet = new Set(R.items.map((r) => r.slug));
  const L = readLayoutLinks(root, onto);
  const unknownLayoutSlides = [];
  for (const l of L.links) for (const s of l.slides) if (!(s in slideAxis)) unknownLayoutSlides.push(`${l.slug}/${s}`);

  const recipeInfo = R.items.map((r) => ({
    slug: r.slug,
    ...recipeSlides(r),
    routes: Array.isArray(r.routes) ? r.routes : [],
  }));

  const routes = [];
  const gaps = [];
  const noRecipe = [];
  const unknownSlides = [];
  let slideCount = 0;
  for (const routeSlug of Object.keys(routeAxis).sort()) {
    const rv = routeAxis[routeSlug];
    const exs = E.items.filter((e) => e.route === routeSlug);
    const exPieces = {};
    const exRecipes = {};
    for (const ex of exs) {
      const m = exampleSlideMap(ex);
      for (const [k, v] of Object.entries(m.pieces)) for (const p of v) (exPieces[k] ??= new Set()).add(p);
      for (const [k, v] of Object.entries(m.recipes)) for (const p of v) (exRecipes[k] ??= new Set()).add(p);
    }
    const slides = (rv.slides ?? []).map((slideSlug) => {
      slideCount += 1;
      if (!(slideSlug in slideAxis)) unknownSlides.push(`${routeSlug}/${slideSlug}`);
      const own = recipeInfo.filter((r) => r.slides.includes(slideSlug));
      // 이 루트를 routes 칸에 적은 조합 먼저, 그다음 루트 지정 없는 조합, 다른 루트 전용 조합은 뒤
      const rank = (r) => (r.routes.includes(routeSlug) ? 0 : r.routes.length === 0 ? 1 : 2);
      const recipes = own.sort((a, b) => rank(a) - rank(b) || bySlug(a, b)).map((r) => r.slug);
      for (const r of exRecipes[slideSlug] ?? []) if (recipeSet.has(r) && !recipes.includes(r)) recipes.push(r);
      // routes 칸이 있으면 그 루트에서만 붙임(대시보드 판이 덱 장에 섞이지 않게). 이름순
      const lays = L.links.filter((l) => l.slides.includes(slideSlug) && (!l.routes.length || l.routes.includes(routeSlug))).sort(bySlug);
      const layouts = lays.map((l) => l.slug);
      const boost = new Set([...(exPieces[slideSlug] ?? [])].filter((p) => pieceSet.has(p)));
      for (const l of lays) for (const p of l.pieces) if (pieceSet.has(p)) boost.add(p);
      const recipePieces = new Set();
      if (routeSlug === 'chart-report' || routeSlug === 'technical-guide') {
        for (const r of R.items) {
          if (!r.routes?.includes(routeSlug) || !r.slides?.includes(slideSlug)) continue;
          for (const step of r.steps ?? []) recipePieces.add(step.piece);
        }
      }
      for (const slug of recipePieces) boost.add(slug);
      const pieces = pickPieces(P.items, slideSlug, boost, PIECE_LIMIT, recipePieces);
      if (!recipes.length && !pieces.length) gaps.push(`${routeSlug}/${slideSlug}`);
      if (!recipes.length) noRecipe.push(`${routeSlug}/${slideSlug}`);
      const examples = exs
        .map((ex) => ({ slug: ex.slug, href: exampleSlideLink(root, ex, slideSlug) }))
        .filter((x) => x.href);
      return { slide: slideSlug, ko: slideAxis[slideSlug] ?? null, recipes, layouts, pieces, examples };
    });
    routes.push({
      slug: routeSlug,
      ko: rv.ko,
      reader: rv.reader,
      themes: rv.themes ?? [],
      slides,
      examples: exs.map((e) => e.slug),
    });
  }
  return {
    routes,
    slideCount,
    gaps,
    noRecipe,
    unknownSlides,
    layoutLinks: L,
    unknownLayoutSlides,
    incomplete: { recipes: R.incomplete, examples: E.incomplete, pieces: P.incomplete },
    recipeInfo,
    examplesBySlug: Object.fromEntries(E.items.map((e) => [e.slug, e])),
  };
}

function esc(s) {
  return String(s ?? '').replace(/\|/g, '\\|');
}

/** README 표기용 조각 slug → 사전 종류 이름(typeKo). vocab/piece-types.json + vocab/vocab.json. 없으면 빈 Map(slug 만 표기). route.json 에는 안 들어감 */
export function readPieceTypeNames(root) {
  const vp = path.join(root, 'vocab', 'vocab.json');
  const pp = path.join(root, 'vocab', 'piece-types.json');
  const out = new Map();
  if (!existsSync(vp) || !existsSync(pp)) return out;
  try {
    const ko = new Map((JSON.parse(readFileSync(vp, 'utf8')).types ?? []).map((t) => [t.id, t.ko]));
    for (const [slug, v] of Object.entries(JSON.parse(readFileSync(pp, 'utf8')))) if (ko.has(v?.type)) out.set(slug, ko.get(v.type));
  } catch {
    return new Map();
  }
  return out;
}

/** 장 유형 한글 값 "표지: 덱의 결론 한 문장" → 이름 "표지", 하려는 말 "덱의 결론 한 문장" */
export function splitSlideKo(ko) {
  const s = String(ko ?? '');
  const i = s.indexOf(':');
  return i < 0 ? { name: s, says: '' } : { name: s.slice(0, i).trim(), says: s.slice(i + 1).trim() };
}

function readme(route, exampleMeta, typeNames = new Map()) {
  const pieceLabel = (p) => (typeNames.has(p) ? `${typeNames.get(p)}(${p})` : p);
  const lines = [];
  lines.push(`# ${route.ko} (\`${route.slug}\`)`);
  lines.push('');
  lines.push('`scripts/build-routes.mjs` 생성물. 직접 고치지 않음.');
  lines.push('');
  lines.push(`- 독자: ${route.reader}`);
  lines.push(`- 권장 테마: ${route.themes.map((t) => `\`${t}\``).join(', ') || '-'}`);
  if (route.examples.length) {
    lines.push(`- 예시: ${route.examples.map((e) => `[${exampleMeta[e]?.ko ?? e}](../../examples/${e}/index.html)`).join(', ')}`);
  } else lines.push('- 예시: 없음');
  lines.push('');
  lines.push('| 순서 | 장 유형 | 하려는 말 | 조합 | 배치 | 대안 조각 | 예시 |');
  lines.push('|---|---|---|---|---|---|---|');
  route.slides.forEach((s, i) => {
    const { name, says } = splitSlideKo(s.ko ?? s.slide);
    const rc = s.recipes.map((r) => `[${r}](../../recipes/${r}/index.html)`).join('<br>') || '-';
    const lc = (s.layouts ?? []).map((l) => `[${l}](../../layouts/${l}/index.html)`).join('<br>') || '-';
    const pc = s.pieces.map((p) => `[${esc(pieceLabel(p))}](../../pieces/${p}/index.html)`).join('<br>') || '-';
    const ex = s.examples.map((e) => `[${e.slug}](../../${e.href})`).join('<br>') || '-';
    lines.push(`| ${i + 1} | ${esc(name || s.slide)} \`${s.slide}\` | ${esc(says) || '-'} | ${rc} | ${lc} | ${pc} | ${ex} |`);
  });
  lines.push('');
  lines.push('대안 조각은 사전 종류 이름(조각 slug) 꼴. 종류 정의는 [차트 사전](../../references/vocabulary.md).');
  lines.push('');
  lines.push(`찾기: \`node scripts/find.mjs --route ${route.slug}\``);
  lines.push('');
  return lines.join('\n');
}

export function writeRoutes(root, built) {
  if (!built.routes.length) return;
  const dir = path.join(root, 'routes');
  mkdirSync(dir, { recursive: true });
  const typeNames = readPieceTypeNames(root);
  for (const r of built.routes) {
    const rd = path.join(dir, r.slug);
    mkdirSync(rd, { recursive: true });
    writeFileSync(path.join(rd, 'route.json'), `${JSON.stringify(r, null, 2)}\n`);
    writeFileSync(path.join(rd, 'README.md'), readme(r, built.examplesBySlug, typeNames));
  }
}

function main() {
  const root = parseRoot(process.argv.slice(2));
  const built = buildRoutes(root);
  writeRoutes(root, built);
  const inc = built.incomplete;
  for (const k of ['recipes', 'examples', 'pieces']) {
    if (inc[k].length) console.log(`SKIP ${k} without meta ${inc[k].length}: ${inc[k].join(', ')}`);
  }
  for (const u of built.unknownSlides) console.log(`UNKNOWN slide ${u} (ontology axes.slide 에 없음)`);
  for (const u of built.unknownLayoutSlides) console.log(`UNKNOWN layout slide ${u} (ontology axes.slide 에 없음)`);
  const LL = built.layoutLinks;
  if (LL.skipped.length) console.log(`SKIP layouts without layout.json ${LL.skipped.length}: ${LL.skipped.join(', ')}`);
  const used = new Set(built.routes.flatMap((r) => r.slides.flatMap((s) => s.layouts)));
  const unused = LL.links.map((l) => l.slug).filter((s) => !used.has(s));
  console.log(`LAYOUTS linked ${used.size} held ${LL.held.length} unused ${unused.length}: ${unused.join(', ') || '-'}`);
  console.log(`NO-RECIPE ${built.noRecipe.length}: ${built.noRecipe.join(', ') || '-'}`);
  console.log(`GAPS ${built.gaps.length}: ${built.gaps.join(', ') || '-'}`);
  console.log(`ROUTES ${built.routes.length} slides ${built.slideCount} gaps ${built.gaps.length}`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
