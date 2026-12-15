#!/usr/bin/env node
/**
 * build-docs.mjs: 색인에서 레포 문서를 만듦.
 *   node scripts/build-docs.mjs [--index <index.json>]
 * 읽는 것: index.json(조각·조합·배치·예시), index/routes.json(루트와 장 순서), ontology.json(장 유형 이름),
 *   kit/themes/*.css(테마 색), LICENSE(라이선스 이름), scripts/find.mjs 실행 결과(SKILL.md 출력 예).
 * 만드는 것: SKILL.md, README.md, README.ko.md, ATTRIBUTIONS.md,
 *   references/catalog.md, decision-table.md, recipes.md, layouts.md, routes.md, embedding.md,
 *   references/vocabulary.md(차트 사전 목차), references/vocabulary/<갈래>.md, references/chart-parts.md
 *   (사전 셋은 vocab/vocab.json, vocab/piece-types.json 이 있을 때만)
 * 개수는 전부 색인에서 셈. 정렬을 고정하고 날짜를 넣지 않아 같은 입력이면 같은 파일이 나옴.
 * LICENSE, SPEC.md는 손으로 쓰는 파일이라 만들지 않음.
 * 끝줄: DOCS <파일 수> files (pieces n recipes n layouts n examples n routes n)
 */
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { pieceQuestions, readPieceTypeNames, splitSlideKo } from './build-routes.mjs';

const SIBLING_URL = 'https://github.com/gongnyang/awesome-ai-motion';
const ZTD_URL = 'https://github.com/Junhan2/ztd-charts';
const SKILL_NAME = 'awesome-ai-viz';

// README 썸네일: 대시보드 3, 덱 3. 없는 slug는 건너뜀
const FEATURED = {
  dashboard: ['dashboard-finance-budget', 'dashboard-support-sla', 'dashboard-sales-pipeline'],
  deck: ['deck-exec-report', 'deck-keynote', 'deck-pitch'],
};

// SKILL.md와 embedding.md에 싣는 실제 실행 예
const DEMO_ROUTE = 'exec-report';
const DEMO_SLIDE = 'target-gap';
const DEMO_PIECE = 'histogram-threshold-tail';
const DEMO_QUERY = ['--question', '추이', '--shape', 'time-series', '--limit', '5'];

// 질문 15개. 순서와 낱말은 ontology.json axes.question과 같음
const QUESTIONS = [
  { key: '비교', en: 'Comparison', id: 'comparison' },
  { key: '순위', en: 'Ranking', id: 'ranking' },
  { key: '편차', en: 'Deviation', id: 'deviation' },
  { key: '추이', en: 'Change over time', id: 'change-over-time' },
  { key: '구성', en: 'Part-to-whole', id: 'part-to-whole' },
  { key: '분포', en: 'Distribution', id: 'distribution' },
  { key: '관계', en: 'Relationship', id: 'relationship' },
  { key: '흐름', en: 'Flow', id: 'flow' },
  { key: '연결', en: 'Connection', id: 'connection' },
  { key: '위계', en: 'Hierarchy', id: 'hierarchy' },
  { key: '공간', en: 'Spatial', id: 'spatial' },
  { key: '일정', en: 'Schedule', id: 'schedule' },
  { key: '과정·구조', en: 'Process and structure', id: 'process-and-structure' },
  { key: '개념 비교', en: 'Concept comparison', id: 'concept-comparison' },
  { key: '단일 수치', en: 'Single number', id: 'single-number' },
];

// 조각 갈래 5개. 판정은 groupOf()
const GROUPS = [
  {
    key: 'theme', ko: '테마를 바꿔 쓰는 조각', en: 'Themeable pieces',
    desc: '공용 틀(`kit/`)로 그린 조각이다. `?theme=`로 테마를 고르고, 보조 칸에서는 `?calm=1`로 강조를 가라앉힌다. 결론 숫자는 강조 표식 안에 들어간다.',
    descEn: 'Drawn with the shared kit. Pick a theme with `?theme=` and quiet a supporting slot with `?calm=1`. The key number sits inside the highlighted mark.',
  },
  {
    key: 'block', ko: '블록 포스터', en: 'Block posters',
    desc: '큰 색 면과 굵은 숫자로 한 장을 채우는 포스터 꼴이다. 표지, 한 숫자 장, 행사 장표에 맞는다.',
    descEn: 'Poster-style slides built from large color blocks and heavy numbers. Suited to covers, one-number slides and keynotes.',
  },
  {
    key: 'unit', ko: '낱개 표식', en: 'Unit marks',
    desc: '점, 사람, 칸 같은 낱개 표식을 세어 양을 보인다. 몇 명 중 몇 명처럼 셀 수 있는 양에 맞는다.',
    descEn: 'Dots, people and cells counted one by one. Suited to countable amounts such as n out of m people.',
  },
  {
    key: 'deck', ko: '덱 인포그래픽', en: 'Deck infographics',
    desc: '강의와 설명 덱에서 개념, 구조, 과정을 그리는 도해다.',
    descEn: 'Diagrams for concepts, structures and processes in lecture and explainer decks.',
  },
  {
    key: 'early', ko: '초기 조각', en: 'Early pieces',
    desc: '처음 만든 조각이다. 조각마다 고유 색이 있고 테마를 받지 않는다. 다른 조각과 한 장에 둘 때는 `tokens`로 색을 맞춘다.',
    descEn: 'The first pieces. Each has its own palette and ignores themes; match colors with `tokens` when it shares a slide with other pieces.',
  },
];

// 테마 설명. 색 값은 kit/themes/<이름>.css에서 읽음
const THEMES = [
  { key: 'glow', ko: '검은 바탕, 강조는 빛줄기', en: 'Black background, the highlight is a beam of light' },
  { key: 'fintech', ko: '옅은 청회색 바탕과 흰 판, 강조는 그라디언트 면. 기본 테마', en: 'Pale blue-gray background, white panels and a gradient highlight; the default' },
  { key: 'news', ko: '흰 지면, 강조는 진분홍 단색 면', en: 'White page, solid magenta highlight' },
  { key: 'plain', ko: '그림자와 질감이 없는 평면', en: 'Flat, no shadow or texture' },
];

const ROUTE_EN = {
  analysis: ['Analysis report', 'Practitioners and reviewers who follow the evidence'],
  dashboard: ['Operations dashboard', 'The person who checks it every day'],
  'exec-report': ['Executive results deck', 'Executives who need the conclusion in three seconds'],
  keynote: ['Event keynote', 'An audience watching from a distance'],
  lecture: ['Lecture deck', 'First-time learners'],
  pitch: ['Business pitch deck', 'Investors and partners'],
  project: ['Project kickoff and status', 'Project stakeholders'],
  proposal: ['Sales proposal deck', 'The client contact and the approver'],
  'chart-report': ['Basic chart report', 'Analysts reviewing how operating metrics change and spread'],
  'technical-guide': ['Technical guide diagrams', 'Developers and operators who implement data structures and processing steps'],
};

const SLIDE_EN = {
  cover: 'Cover: the conclusion in one sentence',
  question: 'Opening question',
  'one-number': 'One number and its proof',
  'kpi-trend': 'KPI strip and trend',
  'kpi-row': 'KPI strip',
  'target-gap': 'Against target',
  cause: 'Cause: where it leaks',
  finding: 'One finding',
  distribution: 'Distribution',
  relation: 'Relationship',
  'segment-compare': 'Segment comparison',
  problem: 'Problem statement',
  'before-after': 'Before and after',
  compare: 'Comparing options',
  'how-it-works': 'How it works',
  process: 'Process',
  'concept-structure': 'Concept and its parts',
  'example-walk': 'Walking through one case',
  'recap-structure': 'Recap map',
  plan: 'Schedule',
  handoff: 'Handoffs',
  status: 'Progress',
  risk: 'Risks',
  'scope-structure': 'Scope',
  market: 'Market size',
  traction: 'Growth',
  proof: 'Evidence',
  decide: 'Decision request',
  ask: 'The ask',
  'main-trend': 'Main trend',
  breakdown: 'Breakdown',
  flow: 'Flow',
  'detail-table': 'Detail table',
  'method-note': 'Method note',
  'big-statement-proof': 'Big statement with proof',
};

// ---------- 입력 ----------
const HERE = path.dirname(fileURLToPath(import.meta.url));
const argv = process.argv.slice(2);
const at = argv.indexOf('--index');
if (at >= 0 && !argv[at + 1]) throw new Error('--index needs a path');
const INDEX = at >= 0 ? path.resolve(argv[at + 1]) : path.resolve(HERE, '..', 'index.json');
const OUT = path.dirname(INDEX);
const readJson = (rel, fallback) => {
  const f = path.join(OUT, rel);
  return existsSync(f) ? JSON.parse(readFileSync(f, 'utf8')) : fallback;
};
const idx = JSON.parse(readFileSync(INDEX, 'utf8'));
const ontology = readJson('ontology.json', { axes: {} });
const routesFull = readJson('index/routes.json', idx.routes ?? []);

const bySlug = (a, b) => (a.slug < b.slug ? -1 : a.slug > b.slug ? 1 : 0);
const pieces = [...(idx.pieces ?? [])].sort(bySlug);
const layouts = [...(idx.layouts ?? [])].sort(bySlug);
const recipes = [...(idx.recipes ?? [])].sort(bySlug);
const examples = [...(idx.examples ?? [])].sort(bySlug);
const routes = [...routesFull].sort(bySlug);
const pieceMap = new Map(pieces.map((p) => [p.slug, p]));
const layoutMap = new Map(layouts.map((l) => [l.slug, l]));
const recipeMap = new Map(recipes.map((r) => [r.slug, r]));
const exampleMap = new Map(examples.map((e) => [e.slug, e]));
const slideKo = ontology.axes?.slide?.values ?? {};
const shapeKo = Object.fromEntries(Object.entries(ontology.axes?.shape?.values ?? {}).map(([k, v]) => [k, v.ko]));

const groupOf = (p) => {
  if ((p.themes ?? []).length) return 'theme';
  if (['block', 'unit', 'deck'].includes(p.track)) return p.track;
  return 'early';
};
const groupMap = new Map(GROUPS.map((g) => [g.key, g]));
const groupCount = (k) => pieces.filter((p) => groupOf(p) === k).length;
const themedPieces = pieces.filter((p) => groupOf(p) === 'theme');
const dashboards = examples.filter((e) => e.kind === 'dashboard');
const decks = examples.filter((e) => e.kind === 'deck');

const counts = {
  pieces: pieces.length,
  recipes: recipes.length,
  layouts: layouts.length,
  examples: examples.length,
  routes: routes.length,
};

// 테마 색: kit/themes/<이름>.css의 첫 --bg, --ink, --accent
function themeColors(key) {
  const f = path.join(OUT, 'kit', 'themes', `${key}.css`);
  if (!existsSync(f)) return null;
  const css = readFileSync(f, 'utf8');
  const pick = (name) => (new RegExp(`${name}:\\s*([^;]+);`).exec(css) ?? [])[1]?.trim() ?? '';
  return { bg: pick('--bg'), ink: pick('--ink'), accent: pick('--accent') };
}
const themeFiles = existsSync(path.join(OUT, 'kit', 'themes'))
  ? readdirSync(path.join(OUT, 'kit', 'themes')).filter((f) => f.endsWith('.css')).map((f) => f.slice(0, -4)).sort()
  : [];
const themeList = THEMES.filter((t) => themeFiles.includes(t.key));
const themeNames = themeList.map((t) => t.key);

// 루트 권장 테마 이름(a-glow, d-block) → 실제 쓰임
function routeTheme(name, lang) {
  const base = String(name).replace(/^[a-z]-/, '');
  if (themeNames.includes(base)) return lang === 'en' ? `\`${base}\` theme` : `테마 \`${base}\``;
  const g = groupMap.get(base);
  if (g) return lang === 'en' ? `${g.en.toLowerCase()}` : g.ko;
  return '`' + name + '`';
}

// LICENSE 첫 줄에서 라이선스 이름
const licenseName = (() => {
  const f = path.join(OUT, 'LICENSE');
  if (!existsSync(f)) return '';
  const first = readFileSync(f, 'utf8').split(/\r?\n/).find((l) => l.trim()) ?? '';
  return first.replace(/\s*License\s*$/i, '').trim();
})();

// find.mjs 실제 실행 결과
function runFind(args) {
  const file = path.join(OUT, 'scripts', 'find.mjs');
  if (!existsSync(file)) return '';
  try {
    return execFileSync(process.execPath, [file, '--root', OUT, ...args], { encoding: 'utf8' }).trimEnd();
  } catch (e) {
    return '';
  }
}
const firstLines = (text, n) => text.split('\n').slice(0, n).join('\n');

// ---------- 도우미 ----------
const cell = (s) => String(s ?? '').replace(/\r?\n/g, ' ').replace(/\|/g, '\\|').trim();
const code = (s) => '`' + String(s) + '`';
const dirOf = (files) => (files?.html ? path.posix.dirname(files.html) : '');
const up = (rel) => '../' + rel;
const qOf = (p) => pieceQuestions(p);
const qMeta = (k) => QUESTIONS.find((q) => q.key === k) ?? { key: k, en: k, id: k };
const shapeText = (p) => (p.shape ? `${p.shape}` : '-');
const pieceLink = (s, prefix) => {
  const p = pieceMap.get(s);
  return p ? `[${code(s)}](${prefix}${dirOf(p.files)}/index.html)` : code(s);
};
const recipeAnchor = (s, file) => (recipeMap.has(s) ? `[${code(s)}](${file}#${s})` : code(s));
const layoutAnchor = (s, file) => (layoutMap.has(s) ? `[${code(s)}](${file}#${s})` : code(s));
const exampleLink = (s, prefix) => {
  const e = exampleMap.get(s);
  return e ? `[${code(s)}](${prefix}${dirOf(e.files)}/index.html)` : code(s);
};

function countLine(lang) {
  const ko = lang === 'ko';
  const parts = [
    [counts.routes, '루트', 'routes'],
    [counts.pieces, '조각', 'pieces'],
    [counts.recipes, '조합', 'recipes'],
    [counts.layouts, '배치', 'layouts'],
    [counts.examples, '예시', 'examples'],
  ].filter(([n]) => n > 0);
  return parts.map(([n, k, e]) => (ko ? `${k} ${n}개` : `${n} ${e}`)).join(' · ');
}

function write(rel, lines) {
  const file = path.join(OUT, rel);
  mkdirSync(path.dirname(file), { recursive: true });
  const text = lines.filter((l) => l !== null && l !== undefined).join('\n').replace(/\n{3,}/g, '\n\n').trimEnd() + '\n';
  writeFileSync(file, text);
  return rel;
}

const GEN = '<!-- 생성 문서. node scripts/build-docs.mjs 로 다시 만든다. Generated by scripts/build-docs.mjs. -->';
const GEN_REF = '색인에서 `scripts/build-docs.mjs`로 만든 문서다. 손으로 고치지 않는다.';

// ---------- SKILL.md ----------
// 맨 위 사용 규칙. 부품 정의는 vocab.json repoParts 를 줄여 씀. 20줄 안
function usageRules() {
  const bad = vTypes.filter((t) => t.discouraged).map((t) => t.ko);
  const out = [
    '## 사용 규칙',
    '',
    '- 다섯 부분',
    '  - 조각 `pieces/`: 그림 1개짜리 HTML. 주소 끝 `#data=`로 데이터를 받음. 그림 하나가 필요할 때 iframe으로 끼움',
    '  - 조합 `recipes/`: 배치 1개의 칸마다 조각을 끼운 16:9 장 한 장의 본보기. 끼우는 방식을 그대로 따르고 데이터만 바꿈',
    '  - 배치 `layouts/`: 16:9 한 장의 칸 나누기. 맞는 조합이 없는 장을 새로 짤 때 씀',
    '  - 루트 `routes/`: 덱 용도마다 독자, 권장 테마, 장 유형 순서를 정한 입구. 덱을 만들 때 가장 먼저 고름',
    '  - 예시 `examples/`: 완성 대시보드와 완성 덱. 화면 짜임과 덱 흐름의 본보기',
    '- 찾는 순서',
    '  1. 장 유형이 정해졌으면 루트: `node scripts/find.mjs --route <slug>`, 장 하나는 `--slide <slug>`',
    '  2. 말할 것이 정해졌으면 종류 이름으로 조각: `node scripts/find.mjs --type <이름>`',
    '  3. 한 장에 조각이 여럿이면 조합을 본보기로 삼고, 맞는 조합이 없으면 배치 칸에 조각을 넣음',
  ];
  if (vocab) {
    out.push('- 종류 이름은 [차트 사전](references/vocabulary.md)이 정본. 실무 별칭이나 영어 이름으로 찾아도 같은 종류');
    if (bad.length) out.push(`- 비권장 종류(${bad.join(', ')})는 쓰지 않고 사전에 적힌 대안을 씀`);
  }
  out.push(
    '- 색은 흑백이 기본. 강조는 `?theme=blue`로 한 장에 1곳만 줌',
    ...(vocab ? ['- 그림 안 부분 이름과 레포 부품 이름: [references/chart-parts.md](references/chart-parts.md)'] : []),
    '',
  );
  return out;
}

function skill() {
  const routesOut = runFind(['--routes']);
  const routeOut = runFind(['--route', DEMO_ROUTE]);
  const queryOut = runFind(DEMO_QUERY);
  const pieceOut = runFind(['--piece', DEMO_PIECE]);
  const pieceLines = pieceOut.split('\n');
  const keep = pieceLines.filter((l) => /^(데이터 블록 키|끼우는 주소|  #data=)/.test(l));
  const pieceExcerpt = [pieceLines[0], ...keep].join('\n');
  const dashList = dashboards.map((e) => code(e.slug)).join(', ');
  const themedCount = themedPieces.length;
  const otherGroups = GROUPS.filter((g) => g.key !== 'theme')
    .map((g) => `${g.ko} ${groupCount(g.key)}개`)
    .join(', ');

  const out = [
    '---',
    `name: ${SKILL_NAME}`,
    `description: HTML 덱이나 대시보드를 만들기 전에 가져다 쓰는 시각화 모음. 덱이면 루트로 장 순서와 장마다 조합을 받고, 대시보드면 dashboard 루트와 예시 대시보드를 본보기로 삼고, 그림 1개면 차트 종류 이름·질문·데이터 꼴·낱말로 조각을 찾는다. 조각은 iframe으로 끼우고 #data=로 자기 데이터를 넘긴다. 슬라이드 덱, 보고서 장표, 운영 대시보드, 차트·도해 고르기에 쓴다. A collection of visualization pieces to pull from before building an HTML deck or dashboard: get a slide order and per-slide recipes from a route, then embed pieces by iframe and pass your own data in the #data= hash.`,
    '---',
    '',
    GEN,
    '',
    `# ${SKILL_NAME}`,
    '',
    countLine('ko'),
    '',
    ...usageRules(),
    'HTML 덱이나 대시보드를 만들 때 그림을 새로 그리기 전에 여기서 찾는다. 명령은 레포 루트에서 Node.js로 돌린다. 의존성은 없다.',
    '',
    '## 길 고르기',
    '',
    '| 만들 것 | 시작 명령 | 본보기 |',
    '|---|---|---|',
    `| 덱 | \`node scripts/find.mjs --routes\` | 루트마다 예시 덱 1개 |`,
    `| 대시보드 | \`node scripts/find.mjs --route dashboard\` | 예시 대시보드 ${dashboards.length}개 |`,
    '| 그림 1개 | `node scripts/find.mjs --question <질문> --shape <데이터 꼴>` | 조각 파일 |',
    '',
    '## 1. 덱을 만든다',
    '',
    '1. `--routes`로 덱 용도(루트)를 고른다.',
    '2. `--route <slug>`로 장 순서와 장마다 조합·대안 조각을 받는다.',
    '3. 장마다 조합 `recipes/<slug>/index.html`을 본보기로 연다.',
    '4. 조각의 데이터 키는 `--piece <slug>`로 확인한다.',
    '',
    '```text',
    `$ node scripts/find.mjs --routes`,
    firstLines(routesOut, 3),
    '...',
    '```',
    '',
    '```text',
    `$ node scripts/find.mjs --route ${DEMO_ROUTE}`,
    firstLines(routeOut, 10),
    '...',
    '```',
    '',
    `장 유형 1개만 볼 때는 \`--slide <slug>\`를 쓴다. 예: \`node scripts/find.mjs --slide ${DEMO_SLIDE}\`. 루트 전체 표는 [references/routes.md](references/routes.md)에 있다.`,
    '',
    '## 2. 대시보드를 만든다',
    '',
    `\`--route dashboard\`가 지표 띠, 주 추이, 구성 분해, 흐름, 상세 표 순서와 칸마다 조합을 준다. 화면 짜임은 예시 대시보드 ${dashboards.length}개(${dashList})의 \`examples/<slug>/index.html\`을 본보기로 삼는다. 예시는 데이터 블록 하나에서 화면의 모든 숫자를 계산해 조각마다 \`#data=\`로 넘긴다.`,
    '',
    '## 3. 그림 1개만 필요하다',
    '',
    '질문(`--question`), 데이터 꼴(`--shape`), 낱말(`--text`)로 조각을 찾는다. 여럿 주면 교집합이다. 갈래(`--family`), 트랙(`--track`)으로도 거른다.',
    '',
    '```text',
    `$ node scripts/find.mjs ${DEMO_QUERY.join(' ')}`,
    queryOut,
    '```',
    '',
    `질문 값: ${QUESTIONS.map((q) => q.key).join(', ')}.`,
    `데이터 꼴 값: ${Object.keys(shapeKo).join(', ')}.`,
    '',
    '## 조각 끼우는 법',
    '',
    '```text',
    `$ node scripts/find.mjs --piece ${DEMO_PIECE}`,
    pieceExcerpt,
    '```',
    '',
    '- 주소 꼴: `pieces/<slug>/index.html?embed=1&bare=1&static=1&theme=<테마>#data=<encodeURIComponent(JSON)>`',
    '- `embed=1` 창에 맞춤, `bare=1` 조각 제목·각주 숨김(장 제목은 덱이 쓴다), `static=1` 움직임 없이 끝 상태.',
    `- 테마는 ${themeFiles.map(code).join(', ')} ${themeFiles.length}개다. 테마를 받는 조각은 ${themedCount}개이고 \`--piece\` 출력의 끼우는 주소에 \`theme=\`이 붙어 나온다. 나머지(${otherGroups})는 \`theme=\`을 무시한다.`,
    '- 색은 `#data=` 객체의 `tokens`로 덮는다. 예: `{"tokens": {"--bg": "#FFFFFF"}}`. 한 장의 조각에는 같은 값을 넣고, `--bg`를 바꾸면 `--ink`와 `--muted`도 같이 바꾼다.',
    '- 보조 칸의 강조는 가라앉힌다. 테마를 받는 조각은 `calm=1`(또는 데이터 `"calm": true`), 나머지는 `tokens`의 `--accent`를 `--muted`와 같은 회색으로 준다.',
    '- 자세한 옵션과 코드 예는 [references/embedding.md](references/embedding.md).',
    '',
    '## 지킬 것',
    '',
    '1. 숫자는 서로 맞아야 한다. 장 제목, 옆 글, 조각 안 숫자를 데이터 하나에서 계산해 넣는다. 부분의 합은 전체와 같고, 표지 숫자와 본문 숫자가 같다.',
    '2. 제목은 측정 항목 이름이 아니라 결론 문장으로 쓴다. 단위와 출처는 각주에 둔다.',
    '3. 조각에 든 예시 데이터는 지어낸 값이다. 자기 데이터로 바꾼다.',
    '4. 데이터가 조각의 `dataShape` 범위를 벗어나거나 `avoid`에 걸리면 다른 조각을 고른다.',
    '',
    '## 하지 말 것',
    '',
    '- 조각 `index.html`을 복사해 안쪽 그리기 코드를 고치지 않는다. 데이터와 색은 `#data=`로 넘긴다.',
    '- 조각 밖에 조각 안 숫자를 같은 크기로 또 세우지 않는다. 그림 안 숫자는 근거다.',
    '- 테마를 받지 않는 조각에 `theme=`만 주고 색이 바뀌길 기대하지 않는다. `tokens`를 쓴다.',
    '- 썸네일 `thumb.png`를 그림 대신 장에 붙이지 않는다.',
    '',
    '## 더 읽을 것',
    '',
    ...(vocab ? [`- [references/vocabulary.md](references/vocabulary.md): 차트 사전. 종류 ${vTypes.length}개의 이름, 다른 이름, 정의, 쓸 때, 표현법`, '- [references/chart-parts.md](references/chart-parts.md): 부위, 표현 낱말, 레포 부품 이름'] : []),
    `- [references/routes.md](references/routes.md): 루트 ${routes.length}개의 장 순서와 조합`,
    '- [references/decision-table.md](references/decision-table.md): 하려는 말에서 장 유형, 조합, 조각으로',
    '- [references/recipes.md](references/recipes.md): 조합 전체와 칸마다 조각',
    '- [references/layouts.md](references/layouts.md): 16:9 한 장의 칸 배치',
    '- [references/catalog.md](references/catalog.md): 질문별 조각 전체 표',
    '- [references/embedding.md](references/embedding.md): 끼우는 주소, 옵션, 테마, tokens',
    '- [index/lite.json](index/lite.json): 가벼운 색인. 전체 메타는 [index.json](index.json)',
  ];
  return out;
}

// ---------- README ----------
const REPO_URL = 'https://github.com/gongnyang/awesome-ai-infographics';
const README_TITLE = 'AWESOME AI INFOGRAPHICS';

// README 머리 훅. 후보는 보고에 남기고 1개만 씀
const README_HOOK = {
  ko: 'AI가 만든 장표가 밋밋한 이유는 재료다.',
  en: 'AI-made slides look flat because the agent has nothing good to build with.',
};

// vendor/ 라이브러리: 조각 meta의 engine 값 → 표에 쓰는 이름
const README_LIBS = {
  echarts: 'Apache ECharts',
  d3: 'D3',
  plot: 'Observable Plot',
  chartjs: 'Chart.js',
  mermaid: 'Mermaid',
  uplot: 'uPlot',
  frappe: 'Frappe Charts',
  chartxkcd: 'chart.xkcd',
  chartist: 'Chartist',
  roughjs: 'Rough.js',
  dagre: 'dagre',
};

// README 수치 줄: 조각을 앞에 둠
function readmeCounts(lang) {
  const ko = lang === 'ko';
  const parts = [
    [counts.pieces, '조각', 'pieces'],
    [counts.recipes, '조합', 'recipes'],
    [counts.layouts, '배치', 'layouts'],
    [counts.examples, '예시', 'examples'],
    [counts.routes, '장표 루트', 'deck routes'],
  ].filter(([n]) => n > 0);
  return parts.map(([n, k, e]) => (ko ? `${k} ${n}` : `${n} ${e}`)).join(' · ');
}

function readme(lang) {
  const ko = lang === 'ko';
  const ossPieces = pieces.filter((p) => p.slug.startsWith('oss-'));
  const demoRoute = routes.find((r) => r.slug === DEMO_ROUTE);
  const demoPiece = pieceMap.get(DEMO_PIECE);

  // 머리: 워드마크 → 제목 → 훅 → 수치 → 링크 → 대표 그림
  const out = [GEN, ''];
  out.push(
    '<p align="center"><img src="assets/brand/gnworks.png" alt="GNWORKS" width="200"></p>',
    '',
    `<h1 align="center">${README_TITLE}</h1>`,
    '',
    `<h3 align="center">${ko ? README_HOOK.ko : README_HOOK.en}</h3>`,
    '',
    ko
      ? '<p align="center">Claude Code, Codex 같은 AI 에이전트가 HTML 덱과 대시보드를 만들 때 가져다 쓰는 시각화 조각 모음이다.</p>'
      : '<p align="center">A library of visualization pieces that AI agents such as Claude Code and Codex pull into HTML decks and dashboards.</p>',
    '',
    `<p align="center"><b>${readmeCounts(lang)}</b></p>`,
    '',
  );
  const nav = [
    ko ? '<a href="README.md">English</a>' : '<a href="README.ko.md">한국어</a>',
    `<a href="#${ko ? '30초-만에-써-보기' : 'try-it-in-30-seconds'}">${ko ? '써 보기' : 'Try it'}</a>`,
    `<a href="SKILL.md">${ko ? '에이전트용 안내' : 'Agent guide'}</a>`,
    `<a href="references/catalog.md">${ko ? '조각 전체' : 'All pieces'}</a>`,
    `<a href="references/routes.md">${ko ? '장표 루트' : 'Deck routes'}</a>`,
  ];
  out.push('<p align="center">', nav.join(' · '), '</p>', '');
  if (existsSync(path.join(OUT, 'assets', 'readme', 'hero.png'))) {
    out.push(
      `<p align="center"><a href="references/catalog.md"><img src="assets/readme/hero.png" alt="${ko ? '조각 썸네일 모음' : 'A grid of piece thumbnails'}" width="100%"></a></p>`,
      '',
    );
  }

  out.push(
    ko
      ? '조각 1개는 빌드 없이 열리는 HTML 파일 1개다. 파일 안 데이터 블록만 바꾸면 내 숫자로 그린다. 덱 용도(장표 루트)를 고르면 장 순서가 나오고, 장마다 쓸 조합과 추천 조각이 달려 있다. 에이전트는 [SKILL.md](SKILL.md)와 색인 [index.json](index.json)을 읽고 이 순서대로 조각을 고른다.'
      : 'Each piece is one HTML file that opens without a build. Swap its data block and it draws your numbers. Pick a deck purpose (a route) and you get the slide order, with a recipe and suggested pieces for every slide. Agents read [SKILL.md](SKILL.md) and the [index.json](index.json) index and pick pieces in that order.',
    '',
  );

  // 30초 써 보기
  out.push(ko ? '## 30초 만에 써 보기' : '## Try it in 30 seconds', '');
  out.push(ko ? '### 에이전트에게 맡기기' : '### Hand it to your agent', '');
  out.push(ko ? '레포를 받는다.' : 'Clone the repository.', '', '```bash', `git clone ${REPO_URL}`, `cd ${REPO_URL.split('/').pop()}`, '```', '');
  const routeKo = demoRoute?.ko ?? '덱';
  const routeEn = (ROUTE_EN[DEMO_ROUTE]?.[0] ?? 'deck').toLowerCase();
  out.push(
    ko
      ? '받은 폴더에서 Claude Code나 Codex를 열고, 아래 문장 뒤에 내 데이터를 붙여 보낸다.'
      : 'Open Claude Code or Codex in that folder and send this line with your data pasted after it.',
    '',
    '```text',
    ko
      ? `이 폴더의 SKILL.md를 먼저 읽고, ${DEMO_ROUTE} 루트의 장 순서대로 조각을 골라 아래 데이터로 ${routeKo}을 HTML로 만들어 줘.`
      : `Read SKILL.md in this folder first, then follow the ${DEMO_ROUTE} route, pick pieces for each slide and build an HTML ${routeEn} from the data below.`,
    '```',
    '',
    ko
      ? 'Claude Code에서 어느 폴더에서나 스킬로 쓰려면 레포를 스킬 폴더에 연결한다.'
      : 'To use it as a Claude Code skill from any folder, link the repository into the skills folder.',
    '',
    '```bash',
    'mkdir -p ~/.claude/skills',
    `ln -s "$PWD" ~/.claude/skills/${SKILL_NAME}`,
    '```',
    '',
  );
  out.push(ko ? '### 조각 1개 직접 열기' : '### Open one piece yourself', '');
  const demoHref = demoPiece ? `${dirOf(demoPiece.files)}/index.html` : 'pieces/';
  out.push(
    ko
      ? `1. 브라우저로 [\`${demoHref}\`](${demoHref})을 연다. 설치할 것은 없다.`
      : `1. Open [\`${demoHref}\`](${demoHref}) in a browser. Nothing to install.`,
    ko
      ? '2. 주소 끝에 `?theme=blue`를 붙인다. 흑백 기본 테마가 파랑 강조로 바뀐다.'
      : '2. Add `?theme=blue` to the URL. The default black-and-white theme switches to a blue highlight.',
    ko
      ? '3. 파일 안 `<script type="application/json" id="data">` 블록의 숫자를 바꾸고 새로 고친다.'
      : '3. Edit the numbers in the `<script type="application/json" id="data">` block and reload.',
    '',
    ko
      ? `덱에 끼울 때는 iframe 주소를 아래 꼴로 쓰고 데이터는 \`#data=\`로 넘긴다. 옵션은 [references/embedding.md](references/embedding.md)에 있다.`
      : `To embed a piece in a deck, use an iframe URL like the one below and pass your data in \`#data=\`. Options are in [references/embedding.md](references/embedding.md).`,
    '',
    '```text',
    'pieces/<slug>/index.html?embed=1&bare=1&static=1&theme=blue#data=<encodeURIComponent(JSON)>',
    '```',
    '',
  );

  // 무엇이 들어 있나
  out.push(ko ? '## 무엇이 들어 있나' : "## What's inside", '');
  const kinds = [
    [counts.pieces, '조각', 'Pieces', 'pieces/', '그림 1개. 단독 HTML, `meta.json`, 썸네일로 되어 있다.', 'One figure: a standalone HTML file, `meta.json` and a thumbnail.'],
    [counts.recipes, '조합', 'Recipes', 'recipes/', '배치 1개에 조각 여러 개를 끼운 16:9 한 장이다.', 'One 16:9 slide: a layout filled with several pieces.'],
    [counts.layouts, '배치', 'Layouts', 'layouts/', '16:9 한 장의 칸 나누기다.', 'Slot layouts for a 16:9 slide.'],
    [counts.examples, '예시', 'Examples', 'examples/', '조각으로 짠 완성 대시보드와 덱이다.', 'Finished dashboards and decks built from the pieces.'],
    [counts.routes, '장표 루트', 'Deck routes', 'routes/', '덱 용도별 장 순서다. 장마다 조합과 추천 조각이 달려 있다.', 'Slide order for one deck purpose, with a recipe and suggested pieces per slide.'],
  ].filter(([n]) => n > 0);
  out.push(ko ? '| 종류 | 개수 | 무엇인가 | 폴더 |' : '| Kind | Count | What it is | Folder |', '|---|---|---|---|');
  for (const [n, k, e, dir, dk, de] of kinds) {
    out.push(`| ${ko ? k : e} | ${n} | ${ko ? dk : de} | [\`${dir}\`](${dir}) |`);
  }
  out.push('');
  const accent = groupCount('theme');
  out.push(
    ko
      ? `조각 가운데 ${accent}개는 결론 한 곳에 강조를 세우고 테마를 받는 강조형 조각이고, ${ossPieces.length}개는 오픈소스 라이브러리의 기본 차트다. 기본 테마는 흑백이고 \`?theme=blue\`로 파랑 강조를 쓴다.`
      : `Of the pieces, ${accent} put a single highlight on the key point and accept themes, and ${ossPieces.length} are stock charts from open-source libraries. The default theme is black and white; \`?theme=blue\` switches to a blue highlight.`,
    '',
  );

  // 예시 썸네일
  const pick = (list) => list.map((s) => exampleMap.get(s)).filter((e) => e?.files?.thumb);
  const rowsOf = [pick(FEATURED.dashboard), pick(FEATURED.deck)].filter((r) => r.length);
  if (rowsOf.length) {
    out.push(ko ? '## 예시' : '## Examples', '');
    out.push(
      ko
        ? `그림을 누르면 예시 파일이 열린다. 예시 ${counts.examples}개 전체는 [\`examples/\`](examples/)에 있다.`
        : `Click an image to open the example file. All ${counts.examples} examples are in [\`examples/\`](examples/).`,
      '',
    );
    out.push('<table>');
    for (const row of rowsOf) {
      out.push('<tr>');
      for (const e of row) {
        const name = ko ? e.ko : e.en || e.ko;
        out.push(
          `<td align="center" width="33%"><a href="${e.files.html}"><img src="${e.files.thumb}" alt="${cell(name)}" width="100%"></a><br><sub>${cell(name)}</sub></td>`,
        );
      }
      out.push('</tr>');
    }
    out.push('</table>', '');
  }

  // 장표 루트 표(접기)
  out.push(ko ? '## 장표 루트' : '## Deck routes', '');
  out.push(
    ko
      ? '장표 루트는 덱 용도마다 정한 장 순서다. 장마다 조합(배치 1개와 조각 여러 개)과 대안 조각이 달려 있다. `node scripts/find.mjs --routes`로도 볼 수 있다.'
      : 'A route is the slide order for one deck purpose. Each slide comes with recipes (one layout plus several pieces) and alternative pieces. `node scripts/find.mjs --routes` prints the same list.',
    '',
    '<details>',
    `<summary>${ko ? `장표 루트 ${routes.length}개와 장 순서 보기` : `Show all ${routes.length} routes and their slide order`}</summary>`,
    '',
  );
  out.push(ko ? '| 루트 | 독자 | 장 순서 | 예시 |' : '| Route | Reader | Slide order | Example |', '|---|---|---|---|');
  for (const r of routes) {
    const en = ROUTE_EN[r.slug];
    const name = ko ? r.ko : en?.[0] ?? r.ko;
    const reader = ko ? r.reader : en?.[1] ?? r.reader;
    const order = r.slides.map((s) => s.slide).join(' → ');
    const exs = (r.examples ?? []).map((s) => exampleLink(s, '')).join(' ');
    out.push(`| [${code(r.slug)}](routes/${r.slug}/README.md)<br>${cell(name)} | ${cell(reader)} | ${order} | ${exs || '-'} |`);
  }
  out.push('', '</details>', '');

  // 오픈소스 기본 차트
  if (ossPieces.length) {
    out.push(ko ? '## 오픈소스 기본 차트' : '## Open-source stock charts', '');
    out.push(
      ko
        ? `\`oss-\`로 시작하는 조각 ${ossPieces.length}개는 아래 라이브러리의 기본 차트를 같은 데이터 블록 방식으로 감쌌다.`
        : `The ${ossPieces.length} pieces whose slug starts with \`oss-\` wrap the stock charts of these libraries in the same data-block format.`,
      '',
    );
    const byLib = new Map();
    for (const p of ossPieces) {
      const k = p.engine ?? p.slug.split('-')[1];
      if (!byLib.has(k)) byLib.set(k, []);
      byLib.get(k).push(p.slug);
    }
    const libRows = [...byLib.entries()].sort((a, b) => b[1].length - a[1].length || (a[0] < b[0] ? -1 : 1));
    out.push(ko ? '| 라이브러리 | 조각 수 | 예 |' : '| Library | Pieces | Example |', '|---|---|---|');
    for (const [k, slugs] of libRows) {
      out.push(`| ${README_LIBS[k] ?? k} | ${slugs.length} | ${pieceLink(slugs[0], '')} |`);
    }
    out.push(
      '',
      ko
        ? '`oss-` 조각은 `vendor/`의 라이브러리 파일을 불러 쓴다. 조각을 다른 곳으로 옮길 때는 `vendor/`의 해당 파일과 라이선스 파일을 같이 옮긴다.'
        : 'These pieces load library files from `vendor/`. When you copy a piece elsewhere, copy the matching `vendor/` file and its license file with it.',
      '',
    );
  }

  // 폴더 구조(접기)
  out.push(ko ? '## 폴더 구조' : '## Repository layout', '');
  const tree = ko
    ? [
        ['SKILL.md', '에이전트가 먼저 읽는 안내'],
        ['routes/<slug>/', '루트별 장 순서(README.md, route.json)'],
        ['examples/<slug>/', '완성 대시보드와 덱'],
        ['recipes/<slug>/', '배치 1개에 조각 여러 개를 끼운 한 장'],
        ['layouts/<slug>/', '16:9 한 장의 칸 배치'],
        ['pieces/<slug>/', '조각. index.html, meta.json, thumb.png'],
        ['src/<slug>/', '테마를 받는 조각의 원본(draw.js, data.json, meta.json)'],
        ['kit/', '테마를 받는 조각의 공용 틀과 테마 CSS'],
        ['vendor/', 'oss- 조각이 부르는 라이브러리 파일과 라이선스'],
        ['index.json', '전체 색인'],
        ['index/', '나눈 색인. lite.json이 가장 가벼움'],
        ['ontology.json', '분류 낱말(질문, 데이터 꼴, 장 유형, 루트)'],
        ['references/', '생성 문서(루트, 조합, 배치, 조각 표, 끼우는 법)'],
        ['scripts/', '찾기(find.mjs), 검사, 색인과 문서 생성'],
      ]
    : [
        ['SKILL.md', 'What the agent reads first'],
        ['routes/<slug>/', 'Slide order for each route (README.md, route.json)'],
        ['examples/<slug>/', 'Finished dashboards and decks'],
        ['recipes/<slug>/', 'One slide: a layout filled with several pieces'],
        ['layouts/<slug>/', 'Slot layouts for a 16:9 slide'],
        ['pieces/<slug>/', 'Pieces: index.html, meta.json, thumb.png'],
        ['src/<slug>/', 'Sources of the themeable pieces (draw.js, data.json, meta.json)'],
        ['kit/', 'Shared runtime and theme CSS for the themeable pieces'],
        ['vendor/', 'Library files and licenses loaded by the oss- pieces'],
        ['index.json', 'Full index'],
        ['index/', 'Split indexes; lite.json is the lightest'],
        ['ontology.json', 'Vocabulary: questions, data shapes, slide types, routes'],
        ['references/', 'Generated docs: routes, recipes, layouts, piece tables, embedding'],
        ['scripts/', 'Lookup (find.mjs), validation, index and doc builds'],
      ];
  const w = Math.max(...tree.map(([a]) => a.length)) + 2;
  out.push(
    '<details>',
    `<summary>${ko ? '폴더 구조와 색인 다시 만들기' : 'Folder layout and rebuilding the index'}</summary>`,
    '',
    '```text',
    ...tree.map(([a, b]) => a.padEnd(w) + b),
    '```',
    '',
    ko ? '색인과 문서는 아래 순서로 다시 만든다.' : 'Rebuild the index and docs in this order.',
    '',
    '```bash',
    'node scripts/validate.mjs',
    'node scripts/build.mjs',
    'node scripts/build-docs.mjs',
    '```',
    '',
    '</details>',
    '',
  );

  // 라이선스와 출처
  out.push(ko ? '## 라이선스와 출처' : '## License and sources', '');
  out.push(
    ko
      ? `[${licenseName || 'LICENSE'}](LICENSE). 같이 실은 라이브러리와 참고한 출처는 [ATTRIBUTIONS.md](ATTRIBUTIONS.md)에 있다. 예시 데이터와 회사는 전부 가상이다. 등장 움직임 기법은 형제 레포 [awesome-ai-motion](${SIBLING_URL})에 있다.`
      : `[${licenseName || 'LICENSE'}](LICENSE). Bundled libraries and referenced sources are listed in [ATTRIBUTIONS.md](ATTRIBUTIONS.md). All sample data and companies are fictional. Entrance motion techniques live in the sibling repository [awesome-ai-motion](${SIBLING_URL}).`,
    '',
    ko ? '<p align="center"><sub>GNWORKS가 만들었다.</sub></p>' : '<p align="center"><sub>Made by GNWORKS.</sub></p>',
    '',
  );
  return out;
}

// ---------- references/routes.md ----------
// 루트 문서의 조각 표기: 사전 종류 이름(slug). 루트 README 와 같은 원본(build-routes.mjs readPieceTypeNames)
const routeTypeNames = readPieceTypeNames(OUT);
const routePieceLink = (s) => {
  const p = pieceMap.get(s);
  const label = routeTypeNames.has(s) ? `${cell(routeTypeNames.get(s))}(${s})` : s;
  return p ? `[${label}](../${dirOf(p.files)}/index.html)` : label;
};

function routesDoc() {
  const out = ['# 루트 · Routes', '', GEN_REF, ''];
  out.push(
    `루트는 덱 용도마다 정한 장 순서다. 장마다 조합(배치 1개와 조각 여러 개)과 대안 조각 후보가 있다. 같은 내용을 \`node scripts/find.mjs --route <slug>\`로 볼 수 있다. 루트 ${routes.length}개. 대안 조각은 사전 종류 이름(조각 slug) 꼴이고 종류 정의는 [차트 사전](vocabulary.md)에 있다.`,
    '',
  );
  out.push('| 루트 | 이름 | 독자 | 권장 테마 | 장 수 | 예시 |', '|---|---|---|---|---|---|');
  for (const r of routes) {
    out.push(
      `| [${code(r.slug)}](#${r.slug}) | ${cell(r.ko)} | ${cell(r.reader)} | ${(r.themes ?? []).map((t) => routeTheme(t, 'ko')).join(', ')} | ${r.slides.length} | ${(r.examples ?? []).map((s) => exampleLink(s, '../')).join(' ') || '-'} |`,
    );
  }
  out.push('');
  out.push(
    `권장 테마의 \`a-glow\`, \`b-fintech\`, \`c-news\`는 테마 파일 \`kit/themes/<이름>.css\`를 가리킨다. \`d-block\`은 블록 포스터 조각, \`e-unit\`은 낱개 표식 조각으로 장을 채우라는 뜻이다. 테마 파일은 따로 없다.`,
    '',
  );
  for (const r of routes) {
    out.push(`<a id="${r.slug}"></a>`, '', `## ${r.slug}: ${r.ko}`, '');
    out.push(`- 독자: ${cell(r.reader)}`);
    out.push(`- 권장 테마: ${(r.themes ?? []).map((t) => `${code(t)}(${routeTheme(t, 'ko')})`).join(', ')}`);
    if ((r.examples ?? []).length) out.push(`- 예시: ${r.examples.map((s) => exampleLink(s, '../')).join(' ')}`);
    out.push(`- 장 순서 파일: [routes/${r.slug}/README.md](../routes/${r.slug}/README.md)`);
    out.push('');
    out.push('| 순서 | 장 유형 | 하려는 말 | 조합 | 대안 조각 |', '|---|---|---|---|---|');
    r.slides.forEach((s, i) => {
      const { name, says } = splitSlideKo(s.ko ?? slideKo[s.slide] ?? s.slide);
      const rs = (s.recipes ?? []).map((x) => recipeAnchor(x, 'recipes.md')).join('<br>') || '-';
      const ps = (s.pieces ?? []).map((x) => routePieceLink(x)).join('<br>') || '-';
      out.push(`| ${i + 1} | ${cell(name || s.slide)} ${code(s.slide)} | ${cell(says) || '-'} | ${rs} | ${ps} |`);
    });
    out.push('');
  }
  return out;
}

// ---------- references/decision-table.md ----------
function decisionTable() {
  const out = ['# 하려는 말로 고르기 · Decision table', '', GEN_REF, ''];
  out.push(
    '한 장이 하려는 말을 먼저 정하고, 그 말에 맞는 장 유형을 고른 뒤 조합이나 조각을 정한다. 조합이 맞으면 조합 파일을 본보기로 쓰고, 맞지 않으면 대안 조각을 하나 골라 배치에 넣는다. 그림 1개만 필요하면 아래 2절의 질문과 데이터 꼴 표를 쓴다.',
    '',
  );
  // 장 유형별로 모음
  const slides = new Map();
  for (const r of routes) {
    r.slides.forEach((s, i) => {
      if (!slides.has(s.slide)) slides.set(s.slide, { slide: s.slide, ko: s.ko ?? slideKo[s.slide], routes: [], recipes: [], pieces: [] });
      const e = slides.get(s.slide);
      e.routes.push(`${r.slug} ${i + 1}`);
      for (const x of s.recipes ?? []) if (!e.recipes.includes(x)) e.recipes.push(x);
      for (const x of s.pieces ?? []) if (!e.pieces.includes(x)) e.pieces.push(x);
    });
  }
  const order = Object.keys(slideKo).filter((k) => slides.has(k)).concat([...slides.keys()].filter((k) => !(k in slideKo)).sort());

  out.push('## 1. 하려는 말 → 장 유형 → 조합·조각', '');
  out.push('| 하려는 말(장 유형) | 쓰는 루트와 순서 | 조합 | 대안 조각 |', '|---|---|---|---|');
  for (const k of order) {
    const e = slides.get(k);
    out.push(
      `| [${cell(e.ko)}](#slide-${k}) ${code(k)} | ${e.routes.join(', ')} | ${e.recipes.map((x) => recipeAnchor(x, 'recipes.md')).join('<br>') || '-'} | ${e.pieces.map((x) => pieceLink(x, '../')).join(' ') || '-'} |`,
    );
  }
  out.push('');
  for (const k of order) {
    const e = slides.get(k);
    out.push(`<a id="slide-${k}"></a>`, '', `### ${k}: ${e.ko}`, '');
    if (e.recipes.length) {
      out.push('| 조합 | 하는 말 | 배치 | 칸마다 조각 |', '|---|---|---|---|');
      for (const x of e.recipes) {
        const r = recipeMap.get(x);
        if (!r) continue;
        const steps = (r.steps ?? []).map((st) => `${st.slot}: ${pieceLink(st.piece, '../')}`).join('<br>');
        out.push(`| ${recipeAnchor(x, 'recipes.md')} | ${cell(r.says)} | ${layoutAnchor(r.layout, 'layouts.md')} | ${steps} |`);
      }
      out.push('');
    }
    if (e.pieces.length) {
      out.push('| 대안 조각 | 이름 | 데이터 꼴 | 질문 | 고를 때 |', '|---|---|---|---|---|');
      for (const x of e.pieces) {
        const p = pieceMap.get(x);
        if (!p) continue;
        out.push(`| ${pieceLink(x, '../')} | ${cell(p.ko)} | ${shapeText(p)} | ${qOf(p).join(', ')} | ${cell(p.useWhen)} |`);
      }
      out.push('');
    }
  }

  out.push('## 2. 그림 1개: 질문 × 데이터 꼴', '');
  out.push(
    '질문은 그림이 답하는 물음이고, 데이터 꼴은 가진 데이터의 모양이다. 칸의 조각은 그 질문에 답하고 그 꼴의 데이터를 받는다. 데이터 꼴이 비어 있는 조각은 `-` 줄에 있다. 조각 설명은 [catalog.md](catalog.md)에 있다.',
    '',
  );
  out.push('| 데이터 꼴 | 뜻 |', '|---|---|');
  for (const [k, v] of Object.entries(shapeKo)) out.push(`| ${code(k)} | ${cell(v)} |`);
  out.push('');
  for (const q of QUESTIONS) {
    const ps = pieces.filter((p) => qOf(p).includes(q.key));
    if (!ps.length) continue;
    out.push(`### ${q.key} · ${q.en} (${ps.length})`, '');
    const byShape = new Map();
    for (const p of ps) {
      const s = p.shape || '-';
      if (!byShape.has(s)) byShape.set(s, []);
      byShape.get(s).push(p.slug);
    }
    const shapes = Object.keys(shapeKo).filter((s) => byShape.has(s)).concat([...byShape.keys()].filter((s) => !(s in shapeKo)).sort());
    for (const s of shapes) out.push(`- ${code(s)}: ${byShape.get(s).map(code).join(', ')}`);
    out.push('');
  }
  return out;
}

// ---------- references/catalog.md ----------
function catalog() {
  const out = ['# 조각 전체 · Piece catalog', '', GEN_REF, ''];
  out.push(
    `조각 ${pieces.length}개를 첫째 질문으로 묶었다. 한 조각이 질문 둘에 답하면 첫째 질문 절에만 싣고 질문 칸에 둘 다 적는다. 갈래는 ${GROUPS.map((g) => `${g.ko} ${groupCount(g.key)}`).join(', ')}이다. 갈래 설명은 [README](../README.ko.md#조각-갈래)에 있다.`,
    '',
  );
  const first = (p) => qOf(p)[0] ?? '-';
  const present = QUESTIONS.filter((q) => pieces.some((p) => first(p) === q.key));
  const extra = [...new Set(pieces.map(first))].filter((k) => !QUESTIONS.some((q) => q.key === k)).sort();
  const sections = [...present, ...extra.map((k) => ({ key: k, en: k, id: `q-${k}` }))];
  out.push('## 목차', '');
  for (const q of sections) out.push(`- [${q.key} · ${q.en}](#${q.id}) (${pieces.filter((p) => first(p) === q.key).length})`);
  if (examples.length) out.push(`- [예시 · Examples](#examples) (${examples.length})`);
  out.push('');
  for (const q of sections) {
    const ps = pieces.filter((p) => first(p) === q.key);
    out.push(`<a id="${q.id}"></a>`, '', `## ${q.key} · ${q.en} (${ps.length})`, '');
    out.push('| 조각 | 이름 | 한 줄 | 데이터 꼴 | 질문 | 갈래 |', '|---|---|---|---|---|---|');
    for (const p of ps) {
      out.push(
        `| ${pieceLink(p.slug, '../')} | ${cell(p.ko)} | ${cell(p.oneLiner)} | ${shapeText(p)} | ${qOf(p).join(', ')} | ${groupMap.get(groupOf(p)).ko} |`,
      );
    }
    out.push('');
  }
  if (examples.length) {
    out.push('<a id="examples"></a>', '', `## 예시 · Examples (${examples.length})`, '');
    out.push('| 예시 | 종류 | 루트 | 테마 | 이름 | 한 줄 |', '|---|---|---|---|---|---|');
    for (const e of examples) {
      out.push(
        `| ${exampleLink(e.slug, '../')} | ${cell(e.kind)} | ${e.route ? `[${code(e.route)}](routes.md#${e.route})` : '-'} | ${e.theme ? code(e.theme) : '-'} | ${cell(e.ko)} | ${cell(e.oneLiner)} |`,
      );
    }
    out.push('');
  }
  return out;
}

// ---------- references/layouts.md ----------
function layoutsDoc() {
  const out = ['# 배치 · Layouts', '', GEN_REF, ''];
  out.push(
    `배치는 16:9 한 장(1280x720) 안에서 조각을 어디에 얼마나 크게 놓는지 정한 틀이다. 주인공 칸은 한 장에 1개이고, 비율은 가로:세로다. 배치 ${layouts.length}개.`,
    '',
  );
  if (!layouts.length) return out;
  const hero = (slots) => (slots ?? []).filter((s) => s.role === '주인공').map((s) => s.name);
  out.push('| 배치 | 이름 | 주인공 칸 | 고를 때 |', '|---|---|---|---|');
  for (const l of layouts) out.push(`| [${code(l.slug)}](#${l.slug}) | ${cell(l.ko)} | ${cell(hero(l.slots).join(', '))} | ${cell(l.useWhen)} |`);
  out.push('');
  for (const l of layouts) {
    out.push(`<a id="${l.slug}"></a>`, '', `## ${l.slug}`, '');
    out.push(`${cell(l.ko)} · ${cell(l.en)}`, '');
    if (l.oneLiner) out.push(cell(l.oneLiner), '');
    out.push('| 칸 | 역할 | 비율 |', '|---|---|---|');
    for (const s of l.slots ?? []) out.push(`| ${code(s.name)} | ${cell(s.role)} | ${cell(s.ratio)} |`);
    out.push('');
    out.push(`- 고를 때: ${cell(l.useWhen)}`);
    if (l.avoid) out.push(`- 안 쓸 때: ${cell(l.avoid)}`);
    out.push(`- 파일: [${dirOf(l.files)}/index.html](${up(dirOf(l.files))}/index.html)`);
    const used = recipes.filter((r) => r.layout === l.slug).map((r) => recipeAnchor(r.slug, 'recipes.md'));
    if (used.length) out.push(`- 쓰는 조합: ${used.join(' ')}`);
    const ex = examples.filter((e) => (e.uses?.layouts ?? []).includes(l.slug)).map((e) => exampleLink(e.slug, '../'));
    if (ex.length) out.push(`- 쓰는 예시: ${ex.join(' ')}`);
    out.push('');
  }
  return out;
}

// ---------- references/recipes.md ----------
function recipesDoc() {
  const out = ['# 조합 · Recipes', '', GEN_REF, ''];
  out.push(
    `조합은 한 장이 하려는 말에 맞춰 배치 1개의 칸에 조각을 끼운 한 장이다. 조합 파일 \`recipes/<slug>/index.html\`은 조각을 복사하지 않고 iframe으로 끼우며, 칸마다 넘기는 데이터가 파일 안 데이터 블록에 있다. 덱을 만들 때 이 파일을 본보기로 삼는다. 조합 ${recipes.length}개.`,
    '',
  );
  if (!recipes.length) return out;
  out.push('| 조합 | 하는 말 | 배치 | 장 유형 |', '|---|---|---|---|');
  for (const r of recipes) {
    out.push(`| [${code(r.slug)}](#${r.slug}) | ${cell(r.says)} | ${layoutAnchor(r.layout, 'layouts.md')} | ${(r.slides ?? []).map(code).join(' ') || '-'} |`);
  }
  out.push('');
  for (const r of recipes) {
    out.push(`<a id="${r.slug}"></a>`, '', `## ${r.slug}`, '');
    out.push(`${cell(r.ko)} · ${cell(r.en)}`, '');
    if (r.oneLiner) out.push(cell(r.oneLiner), '');
    out.push(`- 하는 말: ${cell(r.says)}`);
    out.push(`- 배치: ${layoutAnchor(r.layout, 'layouts.md')}`);
    if ((r.slides ?? []).length) out.push(`- 장 유형: ${r.slides.map(code).join(' ')}`);
    if ((r.routes ?? []).length) out.push(`- 루트: ${r.routes.map((x) => `[${code(x)}](routes.md#${x})`).join(' ')}`);
    if (r.theme) out.push(`- 테마: ${code(r.theme)}`);
    out.push(`- 고를 때: ${cell(r.useWhen)}`);
    if (r.avoid) out.push(`- 안 쓸 때: ${cell(r.avoid)}`);
    if (r.files?.html) out.push(`- 파일: [${r.files.html}](${up(r.files.html)})`);
    out.push('');
    out.push('| 칸 | 조각 | 역할 | 대안 | 메모 |', '|---|---|---|---|---|');
    for (const s of r.steps ?? []) {
      const alt = (r.alternates?.[s.slot] ?? []).map((x) => pieceLink(x, '../')).join(' ') || '-';
      out.push(`| ${code(s.slot)} | ${pieceLink(s.piece, '../')} | ${cell(s.role)} | ${alt} | ${cell(s.note)} |`);
    }
    out.push('');
  }
  return out;
}

// ---------- references/embedding.md ----------
function embeddingDoc() {
  const pieceOut = runFind(['--piece', DEMO_PIECE]);
  const line = pieceOut.split('\n').filter((l) => /^(끼우는 주소|  #data=)/.test(l)).join('\n');
  const out = ['# 조각 끼우는 법 · Embedding', '', GEN_REF, ''];
  out.push(
    '조각은 복사하지 않고 iframe으로 끼운다. 데이터, 테마, 색은 주소로 넘긴다. 조각 하나의 데이터 키와 주소 꼴은 `node scripts/find.mjs --piece <slug>`가 알려 준다.',
    '',
    '```text',
    `$ node scripts/find.mjs --piece ${DEMO_PIECE}`,
    line,
    '```',
    '',
    '## 주소 꼴',
    '',
    '```text',
    'pieces/<slug>/index.html?embed=1&bare=1&static=1&theme=<테마>#data=<encodeURIComponent(JSON)>',
    '```',
    '',
    '| 옵션 | 뜻 | 받는 조각 |',
    '|---|---|---|',
    '| `embed=1` | 무대가 iframe 창을 채우고 창 비율을 따른다. 바깥 여백이 없다. | 전부 |',
    '| `bare=1` | 조각의 제목, kicker, 각주를 숨기고 그림만 남긴다. 장 제목은 덱이 쓴다. | 전부 |',
    '| `static=1` | 등장 움직임 없이 끝 상태로 그린다. 인쇄, PDF, 캡처에 쓴다. `prefers-reduced-motion`에서도 끝 상태다. | 전부 |',
    `| \`theme=<이름>\` | 테마를 고른다. ${themeNames.map(code).join(', ')}. 데이터의 \`"theme"\` 키로도 준다. | 테마를 받는 조각 ${themedPieces.length}개 |`,
    `| \`calm=1\` | 보조 칸용. 강조 면을 테마의 중립 색으로 바꾸고 강조 숫자를 줄인다. 데이터의 \`"calm": true\`로도 준다. | 테마를 받는 조각 ${themedPieces.length}개 |`,
    '| `#data=` | JSON 객체를 데이터 블록 위에 얕게 덮는다. 같은 키는 통째로 바뀐다. 해석에 실패하면 원래 데이터로 그린다. | 전부 |',
    '',
    '테마를 받는 조각은 `#data=`가 오면 본보기 글 키(`title`, `kicker`, `note`, `source`, `unit` 등)를 비우고 넘긴 값만 쓴다.',
    '',
    '## 테마',
    '',
    '| 테마 | 꼴 | `--bg` | `--ink` | `--accent` |',
    '|---|---|---|---|---|',
  );
  for (const t of themeList) {
    const c = themeColors(t.key) ?? {};
    out.push(`| ${code(t.key)} | ${t.ko} | ${code(c.bg)} | ${code(c.ink)} | ${code(c.accent)} |`);
  }
  out.push(
    '',
    `테마 파일은 \`kit/themes/<이름>.css\`이고 기본은 \`fintech\`다. 테마를 받는 조각은 ${themedPieces.length}개, 받지 않는 조각은 ${pieces.length - themedPieces.length}개다. 갈래별로 보면 다음과 같다.`,
    '',
    '| 갈래 | 개수 | `theme=` | `calm=1` | `tokens` |',
    '|---|---|---|---|---|',
  );
  for (const g of GROUPS) {
    const n = groupCount(g.key);
    if (!n) continue;
    const yes = g.key === 'theme';
    out.push(`| ${g.ko} | ${n} | ${yes ? '받음' : '무시'} | ${yes ? '받음' : '무시'} | 받음 |`);
  }
  out.push(
    '',
    '루트의 권장 테마 `a-glow`, `b-fintech`, `c-news`는 위 테마 파일을 가리킨다. `d-block`은 블록 포스터 조각, `e-unit`은 낱개 표식 조각으로 장을 채우라는 뜻이다.',
    '',
    '## tokens로 색 덮기',
    '',
    '`#data=` 객체의 `tokens` 키는 조각 `:root`의 CSS 변수를 덮는다. 키는 `--`로 시작하는 이름이어야 한다.',
    '',
    '| 변수 | 뜻 |',
    '|---|---|',
    '| `--bg` | 무대 바탕 |',
    '| `--surface` | 칸과 패널 바탕 |',
    '| `--ink` | 본문 글자와 축 |',
    '| `--muted` | 보조 글자, 눈금, 강조 아닌 도형 |',
    '| `--accent` | 강조 1색 |',
    '| `--accent-2` | 둘째 계열이 꼭 필요할 때만 |',
    '| `--line` | 선 굵기 기준 |',
    '| `--font` | 글꼴 묶음 |',
    '',
    '- 한 장의 조각에는 같은 tokens를 넣는다. `--bg`를 바꾸면 `--ink`와 `--muted`도 같이 바꾼다.',
    '- 테마를 받는 조각은 테마를 먼저 고르고 tokens는 바탕을 맞추는 데만 쓴다(예: `{"--bg": "#FFFFFF"}`). 테마 파일이 강조 변수(`--mark-focus`, `--focus-1`부터 `--focus-5`)를 따로 정하므로 `--accent`만 바꿔서는 강조색이 다 바뀌지 않는다.',
    '- 테마를 받지 않는 조각은 조각마다 고유 색이 있다. 테마를 받는 조각과 한 장에 둘 때는 `--bg`, `--ink`, `--muted`, `--accent`를 함께 넘겨 맞춘다.',
    '- 토큰에 없는 색은 `color-mix`로 토큰끼리 섞어 만든다.',
    '',
    '## 강조는 한 장에 1곳',
    '',
    '주인공 칸 하나만 강조색을 쓴다. 보조 칸은 테마를 받는 조각이면 `calm=1`, 나머지는 `tokens`의 `--accent`와 `--accent-2`를 `--muted` 값으로 준다.',
    '',
    '## 코드 예',
    '',
    '예시 덱이 쓰는 방식이다. 데이터 블록 하나에서 숫자를 계산하고, 조각마다 주소를 만든다.',
    '',
    '```js',
    "const theme = 'fintech';",
    "const tokens = { '--bg': '#FFFFFF' };",
    'function frame(slug, body, title) {',
    "  const f = document.createElement('iframe');",
    '  f.title = title;',
    "  f.src = 'pieces/' + slug + '/index.html?embed=1&bare=1&static=1&theme=' + theme +",
    "    '#data=' + encodeURIComponent(JSON.stringify(Object.assign({ tokens }, body)));",
    '  return f;',
    '}',
    "frame('bar-columns-period', {",
    "  unit: '억 원',",
    "  rows: [{ label: '26.2Q', value: 130 }, { label: '26.3Q', value: 142 }],",
    "}, '분기 매출');",
    '```',
    '',
    '## 숫자 맞추기',
    '',
    '- 장 제목, 옆 글, 조각 안 숫자는 같은 데이터에서 계산한다. 손으로 따로 적지 않는다.',
    '- 부분의 합은 전체와 같고, 비율은 같은 분모로 계산한다. 예시 덱은 맞지 않으면 콘솔에 오류를 낸다.',
    '- 같은 숫자가 장마다 다르게 반올림되지 않게 반올림 함수 하나를 쓴다.',
    '',
    '## 본보기 파일',
    '',
    `- 조합 ${recipes.length}개: \`recipes/<slug>/index.html\`. 칸마다 조각, 테마, tokens, 데이터가 파일 안 데이터 블록에 있다. 목록은 [recipes.md](recipes.md).`,
    `- 예시 ${examples.length}개: \`examples/<slug>/index.html\`. 대시보드 ${dashboards.length}개, 덱 ${decks.length}개. 목록은 [catalog.md](catalog.md#examples).`,
  );
  return out;
}

// ---------- ATTRIBUTIONS.md ----------
// 차트 사전 조사 체계 절. 사전 항목의 sources 에 실린 체계만, 실린 항목 수와 함께
function vocabSourcesSection() {
  if (!vocab) return [];
  const used = VOCAB_SOURCES.filter(([abbr]) => vSourceCount(abbr) > 0);
  if (!used.length) return [];
  return [
    '<a id="vocab-sources"></a>',
    '',
    '## 차트 사전 조사 체계 · Chart vocabulary sources',
    '',
    '- [차트 사전](references/vocabulary.md)의 종류 이름, 다른 이름, 갈래는 아래 분류 체계를 조사해 정함',
    '- 정의, 전하는 말, 쓸 때 같은 사전 글은 체계의 문장을 옮기지 않고 우리 말로 다시 씀',
    '',
    'The chart vocabulary drew type names, aliases and groupings from the taxonomies below. Definitions and usage notes were rewritten in our own words, not copied.',
    '',
    '| 약칭 · Key | 체계 · Taxonomy | 사전 항목 수 · Entries |',
    '|---|---|---|',
    ...used.map(([abbr, name, url]) => `| ${abbr} | [${cell(name)}](${url}) | ${vSourceCount(abbr)} |`),
    '',
  ];
}

function attributions() {
  const out = [
    GEN,
    '',
    '# Attributions',
    '',
    '출처와 라이선스 고지 · Sources and licenses',
    '',
    `이 레포의 조각은 ${licenseName || 'LICENSE 파일의 라이선스'}로 배포한다. 다른 코드나 규칙을 참고한 조각은 아래 표에 출처를 적는다. 조각에는 글꼴 파일을 넣지 않는다.`,
    `Pieces in this repository are released under ${licenseName || 'the license in LICENSE'}. Pieces that referenced other code or rules list their sources below. No font files are bundled with the pieces.`,
    '',
    '## 분류 · Taxonomy',
    '',
    `- [ztd-charts](${ZTD_URL}) (MIT): 차트 종류 분류를 참고했다. Referenced for the chart type taxonomy.`,
    '',
    ...vocabSourcesSection(),
    '## 조각별 출처 · Sources cited by pieces',
    '',
  ];
  // vendor/ 에 통째로 실은 라이브러리. oss-* 조각이 ../../vendor/<파일> 로 부름
  const BUNDLED = [
    ['Apache ECharts 6.1.0', 'https://github.com/apache/echarts', 'Apache-2.0', 'echarts.min.js', 'LICENSE-echarts.txt, NOTICE-echarts.txt'],
    ['D3 7.9.2', 'https://github.com/d3/d3', 'ISC', 'd3.min.js', 'LICENSE-d3.txt'],
    ['Observable Plot 0.6.19', 'https://github.com/observablehq/plot', 'ISC', 'plot.umd.min.js', 'LICENSE-plot.txt'],
    ['Chart.js 4.6.3', 'https://github.com/chartjs/Chart.js', 'MIT', 'chart.umd.min.js', 'LICENSE-chartjs.txt'],
    ['Mermaid 12.4.1', 'https://github.com/mermaid-js/mermaid', 'MIT', 'mermaid.min.js', 'LICENSE-mermaid.txt'],
    ['uPlot 1.6.32', 'https://github.com/leeoniya/uPlot', 'MIT', 'uPlot.iife.min.js, uPlot.min.css', 'LICENSE-uplot.txt'],
    ['Frappe Charts 2.3.0', 'https://github.com/frappe/charts', 'MIT', 'frappe-charts.umd.js', 'LICENSE-frappe.txt'],
    ['chart.xkcd 2.0.12', 'https://github.com/timqian/chart.xkcd', 'MIT', 'chart.xkcd.min.js', 'LICENSE-chartxkcd.txt'],
    ['Chartist 2.4.0', 'https://github.com/chartist-js/chartist', 'MIT', 'chartist.umd.js', 'LICENSE-chartist.txt'],
    ['Rough.js 4.6.6', 'https://github.com/rough-stuff/rough', 'MIT', 'rough.js', 'LICENSE-roughjs.txt'],
    ['dagre 3.1.5', 'https://github.com/dagrejs/dagre', 'MIT', 'dagre.min.js', 'LICENSE-dagre.txt'],
  ];
  const head = out.splice(out.length - 2, 2);
  out.push(
    '## 같이 실은 라이브러리 · Bundled libraries',
    '',
    '`oss-` 로 시작하는 조각은 `vendor/` 의 라이브러리 파일을 고치지 않은 채 불러 쓴다. 라이선스 원문은 같은 폴더에 있다. 이 조각을 옮길 때는 `vendor/` 의 해당 파일과 라이선스 파일을 같이 옮긴다.',
    'Pieces whose slug starts with `oss-` load unmodified library files from `vendor/`. Full license texts sit in the same folder. Copy the library file and its license file together with the piece.',
    '',
    '| 라이브러리 · Library | 라이선스 · License | 파일 · Files | 라이선스 원문 · License text |',
    '|---|---|---|---|',
    ...BUNDLED.map(([t, u, l, f, lic]) => `| [${t}](${u}) | ${l} | \`${f}\` | \`${lic}\` |`),
    '',
    ...head,
  );
  const LICENSES = /\b(MIT|Apache[- ]2\.0|BSD[-\w]*|ISC|MPL[- ]2\.0|CC[- ][A-Z-]+[\d.]*)\b/;
  const norm = (c) => {
    if (typeof c === 'string') {
      const url = (/(https?:\/\/[^\s),]+)/.exec(c) ?? [])[1] ?? '';
      return { title: c, url, license: (LICENSES.exec(c) ?? [])[1] ?? '' };
    }
    return { title: c?.title ?? '', url: c?.url ?? '', license: c?.license ?? '' };
  };
  const groups = new Map();
  for (const p of pieces) {
    for (const raw of p.credits ?? []) {
      const c = norm(raw);
      const k = `${c.url}\u0000${c.title}\u0000${c.license}`;
      if (!groups.has(k)) groups.set(k, { c, slugs: [] });
      groups.get(k).slugs.push(p.slug);
    }
  }
  const entries = [...groups.entries()].sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0)).map(([, v]) => v);
  if (!entries.length) {
    out.push('조각 meta에 적힌 출처가 없다. No credits recorded in piece metadata.', '');
    return out;
  }
  out.push('| 출처 · Source | 라이선스 · License | 조각 · Pieces |', '|---|---|---|');
  for (const { c, slugs } of entries) {
    const title = cell(c.title);
    const src = c.url && !c.title.includes(c.url) ? `[${title}](${c.url})` : c.url ? title.replace(c.url, `<${c.url}>`) : title;
    out.push(`| ${src} | ${cell(c.license) || '-'} | ${[...slugs].sort().map(code).join(' ')} |`);
  }
  out.push('');
  return out;
}

// ---------- 차트 사전: references/vocabulary.md, references/vocabulary/<갈래>.md, references/chart-parts.md ----------
// 원본 vocab/vocab.json(build-vocab.mjs 생성)과 vocab/piece-types.json(조각 → 대표·부 종류). 글은 그대로 옮기고 더하지 않음
const vocab = readJson('vocab/vocab.json', null);
const pieceTypesFile = readJson('vocab/piece-types.json', {});
const vTypes = vocab?.types ?? [];
const vTypeById = new Map(vTypes.map((t) => [t.id, t]));
// 갈래 id 가 한글이면 영어 이름으로 파일 이름을 만듦(비교 → comparison)
const vGroupSlug = (g) => (/^[a-z0-9-]+$/.test(g.id) ? g.id : String(g.en).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''));
const vGroups = (vocab?.groups ?? []).map((g) => ({ ...g, slug: vGroupSlug(g), types: vTypes.filter((t) => t.group === g.id) }));
const vGroupOfType = new Map(vGroups.flatMap((g) => g.types.map((t) => [t.id, g])));
// 조각 → 종류. piece-types.json 을 먼저(루트 README 와 같은 원본), 없으면 색인 칸
const pieceTypeOf = (p) => pieceTypesFile[p.slug] ?? { type: p.type ?? null, subtypes: p.subtypes ?? [] };
const vMainPieces = new Map();
const vSubPieces = new Map();
for (const p of pieces) {
  const pt = pieceTypeOf(p);
  if (pt.type) (vMainPieces.get(pt.type) ?? vMainPieces.set(pt.type, []).get(pt.type)).push(p.slug);
  for (const s of pt.subtypes ?? []) (vSubPieces.get(s) ?? vSubPieces.set(s, []).get(s)).push(p.slug);
}

// 사전 출처 체계. 이름과 주소는 조사 기록(_survey/vocab/V1-taxonomies.md 가 표)에서 옮김. 약칭은 vocab.json sources 값
const VOCAB_SOURCES = [
  ['FT', 'Financial Times Visual Vocabulary', 'https://github.com/Financial-Times/chart-doctor/tree/main/visual-vocabulary'],
  ['DVP', 'Data Viz Project (Ferdio)', 'https://datavizproject.com/'],
  ['DVC', 'The Data Visualisation Catalogue', 'https://datavizcatalogue.com/'],
  ['D2V', 'From Data to Viz', 'https://www.data-to-viz.com/'],
  ['Abela', 'Chart Chooser (Andrew Abela)', 'https://jsoma.github.io/data-studio-2024/assets/chart-chooser-2020.pdf'],
  ['Xeno', 'Xenographics', 'https://xeno.graphics/'],
  ['DW', 'Datawrapper', 'https://www.datawrapper.de/developer/visualization-types'],
  ['Excel', 'Office 차트 종류', 'https://support.microsoft.com/en-us/office/available-chart-types-in-office-a6187218-807e-4103-9e0a-27cdb19afb90'],
  ['SmartArt', 'PowerPoint SmartArt 그래픽 선택', 'https://support.microsoft.com/ko-kr/Office/graphics-visuals/choose-a-smartart-graphic'],
  ['Tableau', 'Tableau 차트 종류 안내', 'https://help.tableau.com/current/pro/desktop/en-us/what_chart_example.htm'],
  ['PowerBI', 'Power BI 시각화 개요', 'https://learn.microsoft.com/en-us/power-bi/visuals/power-bi-visualizations-overview'],
  ['Sheets', 'Google Sheets 차트 종류', 'https://support.google.com/docs/answer/190718?hl=en'],
  ['ECharts', 'Apache ECharts option series', 'https://echarts.apache.org/en/llms.txt'],
  ['VegaLite', 'Vega-Lite mark', 'https://vega.github.io/vega-lite/docs/mark.html'],
  ['Plotly', 'Plotly.js trace 종류', 'https://plotly.com/javascript/reference/'],
  ['Mermaid', 'Mermaid Diagram Syntax', 'https://mermaid.js.org/intro/'],
  ['think-cell', 'think-cell 사용 설명서 목차', 'https://www.thinkcell.com/en/resources/manual'],
  ['Umbrex', "The Busy Consultant's Guide to Quantitative Charts", 'https://umbrex.com/resources/the-busy-consultants-guide-to-quantitative-charts/'],
  ['생글', '한경 생글생글 수치형 자료는 히스토그램, 범주형은 막대 그래프', 'https://sgsg.hankyung.com/article/2025071120401'],
  ['ztd', 'ztd-charts', ZTD_URL],
];
const vSourceCount = (abbr) => vTypes.filter((t) => (t.sources ?? []).includes(abbr)).length;

// 종류 링크. here 는 지금 쓰는 갈래 파일 slug, 목차(references/)에서는 null
function typeRef(id, here) {
  const t = vTypeById.get(id);
  const g = vGroupOfType.get(id);
  if (!t || !g) return code(id);
  const href = here === null ? `vocabulary/${g.slug}.md#${id}` : g.slug === here ? `#${id}` : `${g.slug}.md#${id}`;
  return `[${t.ko}](${href})`;
}
const typeFlags = (t) => {
  const f = [];
  if (t.origin === 'own') f.push(t.own ? '고유 종류(이 레포 이름)' : '고유 종류');
  if (t.discouraged) f.push('비권장');
  return f;
};
const noDot = (s) => String(s ?? '').trim().replace(/\.$/, '');

function typeEntry(t, here) {
  const out = [`<a id="${t.id}"></a>`, '', `### ${t.ko} / ${t.en}`, ''];
  const flags = typeFlags(t);
  out.push(`- id: ${code(t.id)}${flags.length ? ` · ${flags.join(' · ')}` : ''}`);
  if (t.discouraged) out.push(`- 비권장: ${noDot(t.discouraged.why)}. 대안 ${t.discouraged.use ? typeRef(t.discouraged.use, here) : '없음'}`);
  out.push(`- 다른 이름: ${[...(t.aliases_ko ?? []), ...(t.aliases_en ?? [])].join(', ') || '없음'}`);
  out.push(`- 정의: ${t.definition}`);
  out.push(`- 전하는 말: ${t.says}`);
  out.push(`- 데이터: ${t.data}`);
  out.push('', '| 시각 요소 | 뜻 |', '|---|---|');
  for (const e of t.encoding ?? []) out.push(`| ${cell(e.channel)} | ${cell(e.means)} |`);
  out.push('');
  const list = (label, items) => {
    if (!items?.length) return;
    out.push(`- ${label}`);
    for (const x of items) out.push(`  - ${x}`);
  };
  list('쓸 때', t.useWhen);
  if (t.avoidWhen?.length) {
    out.push('- 피할 때와 대안');
    for (const a of t.avoidWhen) out.push(`  - ${noDot(a.when)}: ${a.use ? typeRef(a.use, here) : '대안 없음'}`);
  }
  list('유리한 점', t.strengths);
  list('흔한 잘못', t.pitfalls);
  list('표현법', t.expression);
  if (t.parts?.length) out.push(`- 부위: ${t.parts.join(', ')}`);
  const main = vMainPieces.get(t.id) ?? [];
  const sub = (vSubPieces.get(t.id) ?? []).filter((s) => !main.includes(s));
  out.push(`- 대표 조각(${main.length}): ${main.map((s) => pieceLink(s, '../../')).join(' ') || '없음'}`);
  if (sub.length) out.push(`- 부 종류로 걸린 조각(${sub.length}): ${sub.map((s) => pieceLink(s, '../../')).join(' ')}`);
  if (t.sources?.length) out.push(`- 조사 체계: ${t.sources.join(', ')} ([출처](../../ATTRIBUTIONS.md#vocab-sources))`);
  out.push('');
  return out;
}

function vocabGroupDoc(g) {
  const out = [GEN, '', `# ${g.ko} · ${g.en}`, ''];
  out.push(`- 종류 ${g.types.length}개. 갈래 목차: [차트 사전](../vocabulary.md)`);
  out.push(`- 이 갈래의 종류: ${g.types.map((t) => `[${t.ko}](#${t.id})`).join(', ')}`);
  out.push('');
  for (const t of g.types) out.push(...typeEntry(t, g.slug));
  return out;
}

function vocabularyDoc() {
  const std = vTypes.filter((t) => t.origin !== 'own').length;
  const out = [GEN, '', '# 차트 사전 · Chart vocabulary', ''];
  out.push(
    `- 종류 ${vTypes.length}개(표준 ${std}, 고유 ${vTypes.length - std}), 갈래 ${vGroups.length}개. 원본은 \`vocab/vocab.json\``,
    '- 이름으로 찾기: `node scripts/find.mjs --type <이름>`. 대표 이름, 다른 이름, 영어 이름을 받음',
    '- 항목 칸: 이름(ko / en), 다른 이름, 정의, 전하는 말, 데이터, 시각 부호화, 쓸 때, 피할 때와 대안, 유리한 점, 흔한 잘못, 표현법, 부위, 대표 조각, 부 종류로 걸린 조각',
    '- 표시: 고유 종류는 조사한 분류 체계 밖에서 이 레포가 더한 종류. 그중 원본 `own` 칸이 참인 종류는 이 레포 이름 표시를 붙임. 비권장은 실무 지침이 피하라는 종류로, 항목에 이유와 대안이 있음',
    '- 조각은 대표 종류 1개와 부 종류 여러 개를 가짐. 대표 조각 수는 대표로만 셈',
    '- 그림 안 부분 이름(축, 범례, 주석), 표현 낱말, 레포 부품 이름: [chart-parts.md](chart-parts.md)',
    '',
    '## 갈래',
    '',
    '| 갈래 | 영어 | 종류 | 파일 |',
    '|---|---|---|---|',
  );
  for (const g of vGroups) {
    const file = g.types.length ? `[vocabulary/${g.slug}.md](vocabulary/${g.slug}.md)` : '종류 없음';
    out.push(`| ${cell(g.ko)} | ${cell(g.en)} | ${g.types.length} | ${file} |`);
  }
  out.push('', '## 종류 전체', '', '| 종류 | 영어 | 갈래 | 대표 조각 | 표시 |', '|---|---|---|---|---|');
  for (const g of vGroups) {
    for (const t of g.types) {
      out.push(`| ${typeRef(t.id, null)} | ${cell(t.en)} | ${cell(g.ko)} | ${(vMainPieces.get(t.id) ?? []).length} | ${typeFlags(t).join(', ') || '-'} |`);
    }
  }
  out.push('');
  return out;
}

function chartPartsDoc() {
  const parts = vocab?.parts ?? [];
  const terms = vocab?.expressions?.terms ?? [];
  const repo = vocab?.repoParts ?? [];
  const out = [GEN, '', '# 차트 부위와 표현 낱말 · Chart parts and terms', ''];
  out.push(
    `- 부위 ${parts.length}개: 그림 한 장 안의 부분 이름. 축, 눈금, 범례, 주석 같은 것`,
    `- 표현 낱말 ${terms.length}개: 그리는 방식을 가리키는 낱말. 조각 \`meta.json\` 의 \`expression\` 칸 표준 어휘`,
    `- 레포 부품 ${repo.length}개: 조각, 조합, 배치, 루트, 예시처럼 이 레포를 이루는 품목과 메타 칸 이름`,
    '- 종류 이름과 정의: [차트 사전](vocabulary.md)',
    '',
    '## 1. 부위',
    '',
    '| 부위 | 영어 | 다른 이름 | 정의 | 쓰는 곳 | 요령 |',
    '|---|---|---|---|---|---|',
  );
  for (const p of parts) {
    const alias = [...(p.aliases_ko ?? []), ...(p.aliases_en ?? [])].join(', ') || '-';
    out.push(`| <a id="part-${p.id}"></a>${cell(p.ko)} | ${cell(p.en)} | ${cell(alias)} | ${cell(p.definition)} | ${cell(p.where)} | ${cell(p.tip)} |`);
  }
  out.push('', '## 2. 표현 낱말', '', '| 낱말 | 영어 | 정의 | 예시 조각 | 조각 메타에 쓰인 다른 표기 |', '|---|---|---|---|---|');
  for (const t of terms) {
    const ex = String(t.example ?? '');
    const slug = ex.replace(/^pieces\//, '').replace(/\/$/, '');
    const exCell = ex ? pieceLink(slug, '../') : '-';
    out.push(`| ${cell(t.ko)} | ${cell(t.en)} | ${cell(t.definition)} | ${exCell} | ${cell((t.aliases_ko ?? []).join(', ')) || '-'} |`);
  }
  out.push('', '## 3. 레포 부품', '', '| 부품 | 영어 | 정의 | 담는 것 | 쓸 때 | 위치 |', '|---|---|---|---|---|---|');
  for (const r of repo) {
    out.push(`| <a id="repo-${r.id}"></a>${cell(r.ko)} ${code(r.id)} | ${cell(r.en)} | ${cell(r.definition)} | ${cell(r.holds)} | ${cell(r.usedFor)} | ${cell(r.path)} |`);
  }
  const confusing = repo.filter((r) => (r.notes ?? []).length);
  out.push('', '## 4. 헷갈리는 곳', '');
  out.push('- 같은 낱말이 다른 뜻으로 쓰이거나 같은 것이 여러 이름으로 불리는 곳. 부품마다 모음', '');
  for (const r of confusing) {
    out.push(`### ${r.ko} ${code(r.id)}`, '');
    for (const n of r.notes) out.push(`- ${n}`);
    out.push('');
  }
  return out;
}

const vocabDocs = vocab
  ? [
      ['references/vocabulary.md', vocabularyDoc()],
      ...vGroups.filter((g) => g.types.length).map((g) => [`references/vocabulary/${g.slug}.md`, vocabGroupDoc(g)]),
      ['references/chart-parts.md', chartPartsDoc()],
    ]
  : [];

// ---------- 쓰기 ----------
const written = [
  write('SKILL.md', skill()),
  write('README.md', readme('en')),
  write('README.ko.md', readme('ko')),
  write('ATTRIBUTIONS.md', attributions()),
  write('references/catalog.md', catalog()),
  write('references/decision-table.md', decisionTable()),
  write('references/recipes.md', recipesDoc()),
  write('references/layouts.md', layoutsDoc()),
  write('references/routes.md', routesDoc()),
  write('references/embedding.md', embeddingDoc()),
  ...vocabDocs.map(([rel, lines]) => write(rel, lines)),
];
if (!existsSync(path.join(OUT, 'LICENSE'))) console.log('NOTE LICENSE missing (hand-written file)');
console.log(
  `DOCS ${written.length} files (pieces ${counts.pieces} recipes ${counts.recipes} layouts ${counts.layouts} examples ${counts.examples} routes ${counts.routes})`,
);
