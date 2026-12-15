#!/usr/bin/env node
// 색인(index.json, index/routes.json)과 ontology.json 을 읽어 site/ 카탈로그를 통째로 만듦.
// 사용: node scripts/build-site.mjs [--root <레포 루트>] [--out <출력 폴더>] [--copy <화면 고정 문구 목록 파일>]
// 화면: index(루트 입구, 예시 진열, 조각 고르기 길), route/<slug>, pieces, piece/<slug>, recipes, layouts, examples, for-agents
// 조각·예시 원본은 사이트 폴더 밖 상대 경로(../pieces/...)로 가리킴. 배포 때 레포 루트를 통째로 올림
import fs from 'node:fs';
import path from 'node:path';
import { tmpdir } from 'node:os';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const arg = (k, d) => { const i = args.indexOf(k); return i >= 0 && args[i + 1] ? path.resolve(args[i + 1]) : d; };
const ROOT = arg('--root', path.resolve(HERE, '..'));
const OUT = arg('--out', path.join(ROOT, 'site'));
const COPY_OUT = arg('--copy', null);

const readJson = rel => { const p = path.join(ROOT, rel); if (!fs.existsSync(p)) { console.error(`${rel} 없음. 먼저 node scripts/build.mjs`); process.exit(1); } return JSON.parse(fs.readFileSync(p, 'utf8')); };
const idx = readJson('index.json');
const routesFull = readJson('index/routes.json');
const onto = readJson('ontology.json');
const pieces = idx.pieces || [], recipes = idx.recipes || [], layouts = idx.layouts || [], examples = idx.examples || [];
const warn = m => console.error('경고: ' + m);
// 차트 사전: vocab/vocab.json(종류, 갈래). 별칭이 늘 수 있어 빌드마다 다시 읽음
const vocab = readJson('vocab/vocab.json');
const vTypes = vocab.types || [], vGroups = vocab.groups || [];
const typeById = Object.fromEntries(vTypes.map(x => [x.id, x]));
const otherNames = p => (p.aliases || []).filter(a => a && a !== p.typeKo && a !== p.typeEn);

// ---------- 공용 ----------
const COPY = new Set();
const t = s => { COPY.add(s); return s; };
const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const ko = v => (v && typeof v === 'object' && !Array.isArray(v)) ? (v.ko ?? '') : (v ?? '');
const enOf = (v, alt) => (v && typeof v === 'object' && !Array.isArray(v)) ? (v.en || '') : (alt || '');
const bi = (k, e) => { k = ko(k); e = e || ''; return e && e !== k ? `<span lang="ko">${esc(k)}</span><span lang="en">${esc(e)}</span>` : esc(k); };
const biF = (obj, key) => bi(obj[key], enOf(obj[key], obj[key + 'En']));
// 고정 문구. 영문은 있으면 전환, 없으면 한국어만
const ui = (k, e) => { t(k); return e ? `<span lang="ko">${esc(k)}</span><span lang="en">${esc(e)}</span>` : esc(k); };
const jsonForScript = o => JSON.stringify(o).replace(/</g, '\\u003c').replace(/>/g, '\\u003e').replace(/&/g, '\\u0026').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');
const exists = rel => rel && fs.existsSync(path.join(ROOT, rel));
const readRel = rel => (rel && fs.existsSync(path.join(ROOT, rel))) ? fs.readFileSync(path.join(ROOT, rel), 'utf8') : null;
const fileOf = (item, dir) => (item.files && item.files.html) || `${dir}/${item.slug}/index.html`;
const thumbOf = (item, dir) => (item.files && item.files.thumb) || `${dir}/${item.slug}/thumb.png`;
const enc = encodeURIComponent;

const FAM = { chart: ['차트', 'Chart'], infographic: ['도해', 'Diagram'], scene: ['장면', 'Scene'], motion: ['모션', 'Motion'] };
const TRACK = {
  base: ['테마를 바꿔 쓰는 조각', 'Themeable pieces'], block: ['블록 포스터', 'Block posters'], unit: ['낱개 표식', 'Unit marks'],
  deck: ['덱 인포그래픽', 'Deck infographics'], legacy: ['초기 조각', 'Early pieces'],
};
const ANS = {
  '비교': 'Comparison', '순위': 'Ranking', '편차': 'Deviation', '추이': 'Change over time', '구성': 'Part-to-whole',
  '분포': 'Distribution', '관계': 'Correlation', '흐름': 'Flow', '연결': 'Network', '위계': 'Hierarchy',
  '공간': 'Spatial', '일정': 'Schedule', '과정·구조': 'Process and structure', '개념 비교': 'Concept comparison', '단일 수치': 'Single figure',
};
const MOTION = { 'none': ['정지', 'Static'], '등장': ['등장', 'Entrance'], '반복': ['반복', 'Loop'], '카운트업': ['숫자 올라감', 'Count-up'] };
const KIND = { dashboard: ['대시보드', 'Dashboard'], deck: ['덱', 'Deck'] };
// 킷 테마(kit/themes) 이름과 루트 권장 테마 이름
const THEMES = [['glow', '발광 다크', 'Glow dark'], ['fintech', '핀테크 정밀', 'Fintech precise'], ['news', '보도 그래픽', 'News graphic'], ['plain', '평면', 'Plain']];
const ROUTE_THEME = {
  'a-glow': ['발광 다크', 'Glow dark', null], 'b-fintech': ['핀테크 정밀', 'Fintech precise', null], 'c-news': ['보도 그래픽', 'News graphic', null],
  'd-block': ['블록 포스터', 'Block posters', 'block'], 'e-unit': ['낱개 표식', 'Unit marks', 'unit'],
};
const ROUTE_ORDER = ['exec-report', 'proposal', 'lecture', 'analysis', 'pitch', 'project', 'dashboard', 'keynote'];
const ACCENTS = [['#2448F5', '코발트'], ['#E5484D', '빨강'], ['#0E9F6E', '초록'], ['#F59E0B', '주황']];
const MODES = {
  light: ['--bg:#FFFFFF', '--ink:#111318', '--muted:#8A9099', '--surface:color-mix(in srgb,#FFFFFF 94%,#111318)'],
  dark: ['--bg:#0F1218', '--ink:#F2F4F7', '--muted:#7C8594', '--surface:color-mix(in srgb,#0F1218 88%,#F2F4F7)'],
};
const famLabel = f => FAM[f] ? ui(FAM[f][0], FAM[f][1]) : esc(f);
const trkLabel = k => TRACK[k] ? ui(TRACK[k][0], TRACK[k][1]) : esc(k);
const ansLabel = a => ANS[a] ? ui(a, ANS[a]) : esc(a);
const motionLabel = m => MOTION[m] ? ui(MOTION[m][0], MOTION[m][1]) : esc(m);

// 장 유형 이름: ontology 값 「이름: 뜻」을 나눔
const SLIDE = (onto.axes && onto.axes.slide && onto.axes.slide.values) || {};
const slideName = s => String(SLIDE[s] || s).split(':')[0].trim();
const slideMeaning = s => { const v = String(SLIDE[s] || ''); const i = v.indexOf(':'); return i >= 0 ? v.slice(i + 1).trim() : ''; };

// ---------- 색인 정리 ----------
const slugs = new Set();
for (const p of pieces) {
  if (!p.slug) { warn('slug 없는 조각'); continue; }
  if (slugs.has(p.slug)) warn(`slug 중복: ${p.slug}`);
  slugs.add(p.slug);
  if (!exists(fileOf(p, 'pieces'))) warn(`조각 파일 없음: ${fileOf(p, 'pieces')}`);
}
const answerOrder = [...(idx.answers && idx.answers.length ? idx.answers : Object.keys(ANS))];
const pieceBySlug = Object.fromEntries(pieces.map(p => [p.slug, p]));
const layoutBySlug = Object.fromEntries(layouts.map(l => [l.slug, l]));
const recipeBySlug = Object.fromEntries(recipes.map(r => [r.slug, r]));
const exampleBySlug = Object.fromEntries(examples.map(e => [e.slug, e]));
const routes = ROUTE_ORDER.map(s => routesFull.find(r => r.slug === s)).filter(Boolean).concat(routesFull.filter(r => !ROUTE_ORDER.includes(r.slug)));
const routeBySlug = Object.fromEntries(routes.map(r => [r.slug, r]));

// 조각 → 조합(칸 조각), 예시, 후보로 걸린 장
const recipesOf = {}, examplesOf = {}, slidesOf = {};
for (const r of recipes) for (const s of r.steps || []) (recipesOf[s.piece] ||= new Set()).add(r.slug);
for (const e of examples) for (const s of (e.uses && e.uses.pieces) || []) (examplesOf[s] ||= new Set()).add(e.slug);
for (const r of routes) for (const s of r.slides || []) for (const p of s.pieces || []) (slidesOf[p] ||= []).push([r.slug, s.slide]);
// 조합 → 루트 장(routes.json 기준)
const routeSlidesOfRecipe = {};
for (const r of routes) for (const s of r.slides || []) for (const rc of s.recipes || []) (routeSlidesOfRecipe[rc] ||= []).push([r.slug, s.slide]);

// 조각 테마: 조각 HTML 의 data-themes / data-theme
const pieceTheme = {};
for (const p of pieces) {
  const h = readRel(fileOf(p, 'pieces')) || '';
  const tag = (h.match(/<html\b[^>]*>/i) || [''])[0];
  const list = ((tag.match(/\bdata-themes\s*=\s*["']([^"']*)["']/i) || [])[1] || '').split(/\s+/).filter(Boolean);
  const def = (tag.match(/\bdata-theme\s*=\s*["']([^"']*)["']/i) || [])[1] || '';
  pieceTheme[p.slug] = { list, def: def || list[0] || '' };
}

// 덱 예시의 장 그림: slides/N.png 또는 NN.png. 장 유형은 routes.json 의 장별 예시 그림, 없으면 덱 HTML 이 장마다 적은 type/kind(그림 수와 같을 때만)
function deckSlides(e) {
  const dir = `examples/${e.slug}/slides`;
  if (!exists(dir)) return [];
  const files = fs.readdirSync(path.join(ROOT, dir)).filter(f => /^\d+\.png$/.test(f)).sort((a, b) => parseInt(a, 10) - parseInt(b, 10));
  if (!files.length) return [];
  const explicit = {};
  for (const r of routes) for (const s of r.slides || []) for (const x of s.examples || []) if (x && x.slug === e.slug && /\.png$/.test(x.href || '')) explicit[path.basename(x.href)] = s.slide;
  const html = readRel(fileOf(e, 'examples')) || '';
  const types = [];
  const re = /"type"\s*:\s*"([a-z-]+)"|\bkind\s*:\s*'([a-z-]+)'/g;
  let m;
  while ((m = re.exec(html))) { const v = m[1] || m[2]; if (SLIDE[v]) types.push(v); }
  return files.map((f, i) => ({ src: `${dir}/${f}`, n: i + 1, type: explicit[f] || (types.length === files.length ? types[i] : '') }));
}
const slidesOfExample = Object.fromEntries(examples.map(e => [e.slug, e.kind === 'deck' ? deckSlides(e) : []]));

// ---------- 틀 ----------
function page({ title, depth, on, body, desc }) {
  const up = depth ? '../'.repeat(depth) : '';
  const nav = [
    ['pieces.html', '조각', 'Pieces', 'pieces'],
    ['recipes.html', '조합', 'Recipes', 'recipes'],
    ['layouts.html', '배치', 'Layouts', 'layouts'],
    ['examples.html', '예시', 'Examples', 'examples'],
    ['vocab.html', '사전', 'Dictionary', 'vocab'],
    ['index.html#routes', '장표 루트', 'Routes', 'routes'],
    ['for-agents.html', '에이전트용 안내', 'For agents', 'agents'],
  ].map(n => `<a href="${up}${n[0]}"${on === n[3] ? ' class="on" aria-current="page"' : ''}>${ui(n[1], n[2])}</a>`).join('');
  return `<!doctype html>
<html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<script>(function(){var l='ko';try{var q=new URLSearchParams(location.search).get('lang');if(q==='ko'||q==='en'){l=q;localStorage.setItem('av-lang',q)}else if(localStorage.getItem('av-lang')==='en')l='en'}catch(e){}document.documentElement.dataset.lang=l;document.documentElement.lang=l})()</script>
<title>${esc(title)}</title>${desc ? `<meta name="description" content="${esc(desc)}">` : ''}
<link rel="icon" href="data:,">
<link rel="stylesheet" href="${up}assets/site.css">
</head><body>
<a class="skip" href="#main">${ui('본문으로', 'Skip to content')}</a>
<header class="top"><div class="wrap topin">
<a class="brand" href="${up}index.html"><span class="gn" aria-label="GNWORKS"><i aria-hidden="true"></i>GNWORKS</span><span class="bname">AWESOME AI INFOGRAPHICS</span></a>
<nav aria-label="사이트">${nav}</nav><button class="lang" type="button" aria-label="언어 전환 / language"></button>
</div></header>
<main id="main">
${body}
</main>
<footer class="foot"><div class="wrap footin"><span>awesome-ai-infographics</span><span class="fl"><a href="${up}../index/lite.json">index/lite.json</a><a href="${up}../index/routes.json">index/routes.json</a><a href="${up}../index.json">index.json</a></span></div></footer>
<script src="${up}assets/app.js"></script>
</body></html>
`;
}

// 썸네일. up = 사이트 안 깊이 접두어. 썸네일이 없으면 축소 iframe
function shot(item, dir, up, cls = 'frame', eager = false) {
  const th = thumbOf(item, dir);
  if (exists(th)) return `<div class="${cls}"><img src="${up}../${esc(th)}" alt="" ${eager ? '' : 'loading="lazy" '}decoding="async"></div>`;
  return `<div class="${cls} fit"><iframe data-src="${up}../${esc(fileOf(item, dir))}?embed=1&amp;static=1" title="${esc(ko(item.ko))}" tabindex="-1" aria-hidden="true" loading="lazy"></iframe></div>`;
}
const imgFrame = (rel, up, cls = 'frame', eager = false) => `<div class="${cls}"><img src="${up}../${esc(rel)}" alt="" ${eager ? '' : 'loading="lazy" '}decoding="async"></div>`;
const isMover = p => p.motion && p.motion !== 'none';
const routeName = (slug) => routeBySlug[slug] ? esc(routeBySlug[slug].ko) : esc(slug);
const routeLink = (slug, up) => routeBySlug[slug] ? `<a href="${up}route/${esc(slug)}.html">${esc(routeBySlug[slug].ko)}</a>` : `<code>${esc(slug)}</code>`;
const pieceLink = (slug, up) => pieceBySlug[slug] ? `<a href="${up}piece/${esc(slug)}.html">${bi(pieceBySlug[slug].ko, pieceBySlug[slug].en)}</a>` : `<code>${esc(slug)}</code>`;
const exampleRoute = e => e.route || (routes.find(r => (r.examples || []).includes(e.slug)) || {}).slug || '';

// 작은 썸네일 띠: 조각
const pieceThumb = (slug, up) => {
  const p = pieceBySlug[slug];
  if (!p) return '';
  return `<a class="pt" href="${up}piece/${esc(slug)}.html">${shot(p, 'pieces', up, 'frame sm')}<span class="cap">${esc(ko(p.ko))}</span><code>${esc(slug)}</code></a>`;
};
const recipeThumb = (slug, up, big) => {
  const r = recipeBySlug[slug];
  if (!r) return '';
  return `<a class="rt${big ? ' big' : ''}" href="${up}recipes.html#${esc(slug)}">${shot(r, 'recipes', up)}<span class="cap">${bi(r.ko, r.en)}</span></a>`;
};
const exampleThumb = (e, up) => `<a class="et" href="${up}examples.html#${esc(e.slug)}">${shot(e, 'examples', up)}<span class="cap">${bi(e.ko, e.en)}</span>${exampleRoute(e) ? `<span class="sub">${routeName(exampleRoute(e))}</span>` : ''}</a>`;

// ---------- 형태 ----------
// 조각의 눈에 보이는 꼴. 덱 트랙은 원리 도해, 나머지는 kind 낱말 → shape 순으로 가름
const FORMS = [
  ['bar', '막대', 'Bars'], ['line', '선·추이', 'Lines'], ['part', '구성·비율', 'Part-to-whole'], ['dist', '분포', 'Distributions'],
  ['xy', '산점·관계', 'Scatter'], ['matrix', '행렬·히트맵', 'Matrices'], ['table', '표·비교판', 'Tables'], ['network', '연결·흐름', 'Networks and flows'],
  ['flow', '과정·단계', 'Processes'], ['tree', '나무·위계', 'Trees'], ['map', '지도', 'Maps'], ['timeline', '일정·타임라인', 'Timelines'],
  ['kpi', '큰 수치', 'Single figures'], ['diagram', '구조 도해', 'Structure diagrams'], ['explainer', '원리 도해', 'Explainer diagrams'],
];
const FORM = Object.fromEntries(FORMS.map(f => [f[0], f]));
const FORM_KIND = [
  ['diagram', /와들리|구조도/], ['map', /지도|카토그램/], ['timeline', /간트|타임라인|연표/], ['matrix', /히트맵|행렬|코호트|마리메코|사분면|매트릭스/],
  ['table', /지표 표|비교판/], ['dist', /히스토그램|분포|박스|바이올린|릿지|비스웜/], ['xy', /산점|버블|평행 좌표/],
  ['tree', /트리맵|선버스트|원 묶음|트리|덴드로|마인드맵|조직도|피시본/], ['network', /생키|코드 다이어그램|호 다이어그램|네트워크|연결망|개체 관계도/],
  ['flow', /흐름도|과정|여정|칸반|퍼널|깔때기|시퀀스|스위밍/], ['kpi', /KPI|게이지|불릿/], ['line', /^영역/], ['part', /파이|도넛|와플|벤|비율 막대|100%|점 묶음|누적 면/],
  ['line', /선|영역|스트림|호라이즌|스파크라인|캔들|예측 띠|슬로프|범프/], ['bar', /막대|롤리팝|폭포|파레토|덤벨|피라미드|아이소타입|레이더/],
];
const FORM_SHAPE = {
  matrix: 'matrix', blocks: 'diagram', 'part-whole': 'part', steps: 'flow', links: 'network', 'time-series': 'line', 'two-points': 'bar',
  'category-series': 'bar', 'category-value': 'bar', intervals: 'timeline', single: 'kpi', tree: 'tree', options: 'table', sample: 'dist', xy: 'xy', geo: 'map',
};
function formOf(p) {
  if (p.track === 'deck') return 'explainer';
  const k = String(p.kind || '');
  for (const [f, re] of FORM_KIND) if (re.test(k)) return f;
  return FORM_SHAPE[p.shape] || 'diagram';
}
const formById = Object.fromEntries(pieces.map(p => [p.slug, formOf(p)]));
const formLabel = f => FORM[f] ? ui(FORM[f][1], FORM[f][2]) : esc(f);
const formsUsed = FORMS.map(f => f[0]).filter(f => pieces.some(p => formById[p.slug] === f));
const useScore = p => (recipesOf[p.slug] ? recipesOf[p.slug].size * 2 : 0) + (examplesOf[p.slug] ? examplesOf[p.slug].size * 2 : 0) + (slidesOf[p.slug] ? slidesOf[p.slug].length : 0);
// 진열 점수: 테마를 받는 조각(핀테크 정밀로 통일해 보임) > 쓰임 > 움직임. 초기 조각은 뒤로
const showScore = p => (p.track === 'base' ? 20 : 0) + (p.track === 'legacy' ? -30 : 0) + useScore(p) + (isMover(p) ? 2 : 0);

// 눈으로 보고 첫 화면 진열에서 뺀 조각(사용자 반려 포함)
const SHOWCASE_SKIP = [
  'flow-steps-loop', 'kpi-tiles-countup', 'donut-one-slice', 'network-hub',
  'sparkline-strip', 'number-with-proof-chips', 'segmented-share-bar',
];
const skipShow = new Set(SHOWCASE_SKIP);
const byShow = (a, b) => showScore(b) - showScore(a) || a.slug.localeCompare(b.slug);
// 형태별 대표 n개. kind 가 겹치지 않게 고름
function repsOf(form, n, taken = new Set()) {
  const out = [], kinds = new Set();
  const pool = pieces.filter(p => formById[p.slug] === form && !skipShow.has(p.slug) && !taken.has(p.slug)).sort(byShow);
  for (const p of pool) { if (out.length >= n) break; if (kinds.has(p.kind)) continue; out.push(p); kinds.add(p.kind); }
  for (const p of pool) { if (out.length >= n) break; if (!out.includes(p)) out.push(p); }
  return out;
}

// 첫 화면 모자이크. 칸 이름은 CSS grid-template-areas 와 같음. min = iframe 을 그리는 최소 폭(px)
const MOSAIC = [
  { a: 'a', form: 'network', min: 900 }, { a: 'b', form: 'tree', min: 760 }, { a: 'c', form: 'line', min: 800 },
  { a: 'd', form: 'bar', min: 640 }, { a: 'e', form: 'dist', min: 640 }, { a: 'f', example: 'dashboard', min: 1280 },
  { a: 'g', form: 'part', min: 640 }, { a: 'h', form: 'map', min: 640 }, { a: 'i', form: 'matrix', min: 640 },
  { a: 'j', form: 'explainer', min: 800 }, { a: 'k', form: 'table', min: 900 }, { a: 'l', form: 'timeline', min: 800 },
  { a: 'm', example: 'deck' },
];
// 예시 칸에 넣을 예시 slug(눈으로 고름)
const MOSAIC_EXAMPLE = { dashboard: 'dashboard-sales-pipeline', deck: 'deck-keynote' };
// 표지 수치는 원본 덱에서 읽고 작은 칸의 판면에 맞게 조판한다.
function deckCover(e) {
  const deck = JSON.parse(extractData(readRel(fileOf(e, 'examples'))));
  const cover = deck?.slides?.find(slide => slide.type === 'cover')?.data;
  if (cover?.value == null) return `<div class="mv"><img src="../${esc(thumbOf(e, 'examples'))}" alt=""></div>`;
  return `<div class="deck-cover"><span>${esc(cover.label)}</span><strong>${esc(cover.value)}<small>${esc(cover.unit)}</small></strong></div>`;
}

function mosaicCell(c, taken) {
  if (c.example) {
    const e = exampleBySlug[MOSAIC_EXAMPLE[c.example]] || examples.find(x => x.kind === c.example);
    if (!e) return '';
    const k = KIND[e.kind];
    const label = c.example === 'deck' ? ui('덱 장면', 'Deck slide') : ui(k[0], k[1]);
    const vis = c.min
      ? `<div class="mv fit" data-min="${c.min}"><iframe src="../${esc(fileOf(e, 'examples'))}?embed=1&amp;static=1" title="${esc(ko(e.ko))}" tabindex="-1" aria-hidden="true" loading="lazy"></iframe></div>`
      : deckCover(e);
    return `<a class="mc${c.min ? '' : ' slide'}" style="grid-area:${c.a}" href="examples.html#${esc(e.slug)}" aria-label="${esc(ko(e.ko))}">${vis}<span class="ml">${label}</span></a>`;
  }
  const p = repsOf(c.form, 1, taken)[0];
  if (!p) return '';
  taken.add(p.slug);
  const th = pieceTheme[p.slug] || { list: [] };
  const q = `embed=1&amp;bare=1&amp;static=1${th.list.includes('fintech') ? '&amp;theme=fintech' : ''}`;
  console.log(`모자이크 ${c.a} ${c.form}: ${p.slug}`);
  return `<a class="mc" style="grid-area:${c.a}" href="piece/${esc(p.slug)}.html" aria-label="${esc(ko(p.ko))}"><div class="mv fit" data-min="${c.min}"><iframe src="../${esc(fileOf(p, 'pieces'))}?${q}" title="${esc(ko(p.ko))}" tabindex="-1" aria-hidden="true" loading="lazy"></iframe></div><span class="ml">${formLabel(c.form)}</span></a>`;
}

function buildIndex() {
  const taken = new Set();
  const cells = MOSAIC.map(c => mosaicCell(c, taken)).join('\n');
  const nEx = examples.length;
  const hero = `<section class="hero" aria-labelledby="h-name">
<div class="mosaic">
<div class="mt" style="grid-area:t">
<h1 id="h-name">AWESOME AI INFOGRAPHICS</h1>
<p class="mt-sub">${ui('덱·대시보드에 끼워 쓰는 시각화 조각', 'Visualization pieces for decks and dashboards')}</p>
<p class="mt-n"><a href="pieces.html"><b>${pieces.length}</b>${ui('조각', 'pieces')}</a><a href="#forms"><b>${formsUsed.length}</b>${ui('형태', 'forms')}</a><a href="recipes.html"><b>${recipes.length}</b>${ui('조합', 'recipes')}</a><a href="examples.html"><b>${nEx}</b>${ui('예시', 'examples')}</a></p>
</div>
${cells}
</div>
</section>`;

  // 형태별 둘러보기
  const formBands = formsUsed.map(f => {
    const n = pieces.filter(p => formById[p.slug] === f).length;
    const reps = repsOf(f, 3, taken);
    return `<a class="fb" href="pieces.html#form=${enc(f)}">
<span class="fh"><b>${formLabel(f)}</b><small>${n}</small><i aria-hidden="true">→</i></span>
<span class="ft">${reps.map(p => shot(p, 'pieces', '', 'frame')).join('')}</span>
</a>`;
  }).join('\n');

  // 조합·배치·예시 대표
  const recUse = r => (routeSlidesOfRecipe[r.slug] || []).length * 2 + examples.filter(e => ((e.uses || {}).recipes || []).includes(r.slug)).length;
  const topRecipes = [...recipes].filter(r => exists(thumbOf(r, 'recipes'))).sort((a, b) => recUse(b) - recUse(a) || a.slug.localeCompare(b.slug)).slice(0, 4);
  const layUse = l => recipes.filter(r => r.layout === l.slug).length;
  const topLayouts = [...layouts].filter(l => exists(thumbOf(l, 'layouts'))).sort((a, b) => layUse(b) - layUse(a) || a.slug.localeCompare(b.slug)).slice(0, 4);
  const thumbA = (href, item, dir, cap) => `<a class="et" href="${href}">${shot(item, dir, '')}<span class="cap">${cap}</span></a>`;
  const shelf = (id, h, e, n, href, items) => `<div class="shelf" id="${id}">
<div class="shh"><h3>${ui(h, e)}<small>${n}</small></h3><a href="${href}">${ui('모두 보기', 'See all')} <i aria-hidden="true">→</i></a></div>
<div class="egrid">
${items}
</div>
</div>`;
  const dashEx = examples.filter(e => e.kind === 'dashboard'), deckEx = examples.filter(e => e.kind === 'deck');
  const pickEx = (list, first) => [...list.filter(e => e.slug === first), ...list.filter(e => e.slug !== first)].slice(0, 4);
  const shelves = [
    shelf('s-dash', '예시 대시보드', 'Example dashboards', dashEx.length, 'examples.html', pickEx(dashEx, '').map(e => exampleThumb(e, '')).join('\n')),
    shelf('s-deck', '예시 덱', 'Example decks', deckEx.length, 'examples.html', pickEx(deckEx, '').map(e => exampleThumb(e, '')).join('\n')),
    shelf('s-rec', '조합', 'Recipes', recipes.length, 'recipes.html', topRecipes.map(r => thumbA(`recipes.html#${esc(r.slug)}`, r, 'recipes', bi(r.ko, r.en))).join('\n')),
    shelf('s-lay', '배치', 'Layouts', layouts.length, 'layouts.html', topLayouts.map(l => thumbA(`layouts.html#${esc(l.slug)}`, l, 'layouts', bi(l.ko, l.en))).join('\n')),
  ].join('\n');

  const entries = routes.map(r => {
    const ex = (r.examples || []).map(s => exampleBySlug[s]).filter(Boolean)[0];
    const names = (r.slides || []).map(s => slideName(s.slide));
    return `<a class="re" href="route/${esc(r.slug)}.html">
${ex ? shot(ex, 'examples', '') : '<div class="frame"></div>'}
<h3>${esc(r.ko)}</h3>
<p class="rd">${esc(r.reader || '')}</p>
<p class="seq">${names.map(esc).join('<i aria-hidden="true">·</i>')}</p>
</a>`;
  }).join('\n');

  const chipA = (href, label) => `<a class="chip" href="${href}">${label}</a>`;
  const ansChips = answerOrder.filter(a => pieces.some(p => (p.answers || []).includes(a))).map(a => chipA(`pieces.html#ans=${enc(a)}`, ansLabel(a))).join('');
  const idxFiles = [
    ['index/lite.json', '덱을 만들기 전에 먼저 읽는 가벼운 색인. 조각마다 고르는 데 필요한 항목만 담음.', 'Light index read first.'],
    ['index/routes.json', '루트 배열. 장 유형 순서와 장마다 조합·조각 후보.', 'Array of routes with slide order and candidates.'],
    ['index/pieces.json', '조각 전체 메타', 'Full piece metadata'],
    ['index.json', '조각, 조합, 배치, 예시, 루트 전체 색인', 'Full index of pieces, recipes, layouts, examples, routes'],
  ];

  const body = `${hero}

<section class="sec" id="forms" aria-labelledby="h-forms"><div class="wrap">
<div class="shead"><h2 class="sh" id="h-forms">${ui('형태별 조각', 'Pieces by form')}</h2><a class="more" href="pieces.html">${ui('조각 전체', 'All pieces')} <b>${pieces.length}</b> <i aria-hidden="true">→</i></a></div>
<div class="fgrid">
${formBands}
</div>
<div class="frow ansrow"><span class="k">${ui('답하는 질문', 'Answers')}</span><div class="chips">${ansChips}</div></div>
</div></section>

<section class="sec" aria-labelledby="h-kits"><div class="wrap">
<h2 class="sh" id="h-kits">${ui('조합과 예시', 'Recipes and examples')}</h2>
${shelves}
</div></section>

<section class="sec" id="routes" aria-labelledby="h-routes"><div class="wrap">
<h2 class="sh" id="h-routes">${ui('무슨 장표를 만드나', 'What are you making')}</h2>
<div class="rgrid">
${entries}
</div>
</div></section>

<section class="sec last agents" aria-labelledby="h-agents"><div class="wrap">
<div class="shead"><h2 class="sh" id="h-agents">${ui('에이전트용 안내', 'For agents')}</h2><a class="more" href="for-agents.html">${ui('전체 안내', 'Full guide')} <i aria-hidden="true">→</i></a></div>
<div class="ag">
<ul class="ixf">${idxFiles.map(([f, k, e]) => `<li><a href="../${f}"><code>${f}</code></a><span>${ui(k, e)}</span></li>`).join('')}</ul>
<div class="agcmd"><p class="k">${ui('루트 1개의 장 순서. 장마다 조합과 조각 후보, 권장 테마, 예시', 'Slide order of one route, with recipe and piece candidates per slide')}</p><pre><code>node scripts/find.mjs --route exec-report</code></pre>
<p class="k">${ui('조각을 조건으로 바로 찾을 때', 'Query pieces directly')}</p><pre><code>node scripts/find.mjs --question 추이 --shape time-series --track base --limit 10</code></pre></div>
</div>
</div></section>`;
  return page({ title: 'Awesome AI Infographics · 덱·대시보드에 끼워 쓰는 시각화 조각', depth: 0, on: 'home', body, desc: '덱·대시보드에 끼워 쓰는 시각화 조각.' });
}

// ---------- 루트 화면 ----------
function themeChip(tk, up) {
  const v = ROUTE_THEME[tk];
  if (!v) return `<span class="tchip"><code>${esc(tk)}</code></span>`;
  const label = `${ui(v[0], v[1])} <code>${esc(tk)}</code>`;
  return v[2] ? `<a class="tchip" href="${up}pieces.html#trk=${esc(v[2])}">${label}</a>` : `<span class="tchip">${label}</span>`;
}

function buildRoute(r) {
  const exs = (r.examples || []).map(s => exampleBySlug[s]).filter(Boolean);
  // 이 루트 예시 덱의 장 그림을 장 유형별로
  const shotsByType = {};
  for (const e of exs) for (const s of slidesOfExample[e.slug] || []) if (s.type) (shotsByType[s.type] ||= []).push([e, s]);
  const rows = (r.slides || []).map((s, i) => {
    const meaning = slideMeaning(s.slide) || ko((recipeBySlug[(s.recipes || [])[0]] || {}).says);
    const recs = (s.recipes || []).map(rc => recipeThumb(rc, '../', true)).join('');
    const alts = (s.pieces || []).map(p => pieceThumb(p, '../')).join('');
    const shotsHere = (shotsByType[s.slide] || []).slice(0, 2);
    const exCol = shotsHere.length ? `<div class="band exs-here"><p class="k">${ui('예시 덱의 이 장', 'This slide in the example deck')}</p>${shotsHere.map(([e, sh]) => `<a class="xs" href="../examples.html#${esc(e.slug)}">${imgFrame(sh.src, '../')}<span class="cap">${esc(ko(e.ko))} · ${sh.n}${ui('장', '')}</span></a>`).join('')}</div>` : '';
    return `<li class="srow" id="${esc(s.slide)}">
<div class="sl"><p class="ord">${ui('장', 'Slide')} ${i + 1}</p><h2>${esc(slideName(s.slide))}</h2>${meaning ? `<p class="mn">${esc(meaning)}</p>` : ''}<code>${esc(s.slide)}</code></div>
<div class="sr${shotsHere.length ? ' has-ex' : ''}">
<div class="band recs"><p class="k">${ui('조합', 'Recipes')}</p><div class="rlist">${recs || `<p class="muted">${ui('조합 없음. 아래 조각에서 고름', 'No recipe. Pick from the pieces below')}</p>`}</div></div>
${exCol}
<div class="band alts"><p class="k">${ui('대신 쓸 조각', 'Alternative pieces')}</p><div class="plist">${alts}</div></div>
</div>
</li>`;
  }).join('\n');
  const head = `<header class="rhead">
<div class="rt-txt">
<p class="crumb"><a href="../index.html#routes">${ui('장표 루트', 'Routes')}</a></p>
<h1>${esc(r.ko)}</h1>
<dl class="kv">
<dt>${ui('독자', 'Reader')}</dt><dd>${esc(r.reader || '')}</dd>
<dt>${ui('권장 테마', 'Themes')}</dt><dd class="tchips">${(r.themes || []).map(tk => themeChip(tk, '../')).join('')}</dd>
<dt>${ui('장 순서', 'Order')}</dt><dd>${(r.slides || []).map(s => `<a href="#${esc(s.slide)}">${esc(slideName(s.slide))}</a>`).join('<i class="sep" aria-hidden="true">·</i>')}</dd>
</dl>
</div>
<div class="rt-ex">${exs.slice(0, 3).map(e => exampleThumb(e, '../')).join('')}</div>
</header>`;
  const body = `<div class="wrap route">
${head}
<ol class="slides">
${rows}
</ol>
</div>`;
  return page({ title: `${r.ko} · Awesome AI Infographics`, depth: 1, on: 'routes', body, desc: `${r.ko}. 장 순서와 장마다 쓸 조합·조각.` });
}

// ---------- 조각 격자 ----------
function pieceCard(p) {
  const q = [p.slug, ko(p.ko), p.en, p.kind, p.typeKo, p.typeEn, ...(p.aliases || []), FORM[formById[p.slug]] ? FORM[formById[p.slug]][1] : '', ko(p.oneLiner), ...(p.expression || []), ...(p.answers || []), p.useWhen].join(' ');
  const live = isMover(p) ? ` data-live="../${esc(fileOf(p, 'pieces'))}?embed=1"` : '';
  return `<article class="card" data-form="${esc(formById[p.slug] || '')}" data-fam="${esc(p.family)}" data-ans="${esc((p.answers || []).join('|'))}" data-trk="${esc(p.track || '')}" data-q="${esc(q)}"${live}>
${shot(p, 'pieces', '', 'media frame')}
<h3><a class="stretch" href="piece/${esc(p.slug)}.html">${bi(p.ko, p.en)}</a></h3>
<p class="pm"><span>${esc(p.kind || '')}</span><code>${esc(p.slug)}</code></p>
</article>`;
}

function buildPieces() {
  const count = (fn) => pieces.filter(fn).length;
  const chip = (k, v, label, n) => `<button type="button" class="chip" data-k="${k}" data-v="${esc(v)}" aria-pressed="false">${label}<small>${n}</small></button>`;
  const ansChips = answerOrder.map(a => [a, count(p => (p.answers || []).includes(a))]).filter(x => x[1]).map(([a, n]) => chip('ans', a, ansLabel(a), n)).join('');
  const famChips = Object.keys(FAM).map(f => [f, count(p => p.family === f)]).filter(x => x[1]).map(([f, n]) => chip('fam', f, famLabel(f), n)).join('');
  const trkChips = Object.keys(TRACK).map(k => [k, count(p => p.track === k)]).filter(x => x[1]).map(([k, n]) => chip('trk', k, trkLabel(k), n)).join('');
  const formChips = formsUsed.map(f => chip('form', f, formLabel(f), count(p => formById[p.slug] === f))).join('');
  const row = (label, chips) => `<div class="frow" role="group" aria-label="${esc(label[0])}"><span class="k">${ui(label[0], label[1])}</span><div class="chips">${chips}</div></div>`;
  // 순서: 형태를 번갈아 하나씩. 형태 안에서는 진열 점수순(테마를 바꿔 쓰는 조각 먼저, 초기 조각 뒤)
  const queues = formsUsed.map(f => pieces.filter(p => formById[p.slug] === f).sort(byShow));
  const sorted = [];
  while (queues.some(q => q.length)) for (const q of queues) if (q.length) sorted.push(q.shift());
  // 입력칸 안내 글(placeholder)은 렌더 글자가 아니라 고정 문구 목록에 넣지 않음
  const body = `<div class="wrap">
<header class="lhead"><h1>${ui('조각', 'Pieces')}</h1><span class="cnt" id="cnt" aria-live="polite"></span></header>
<div class="filters">
<label class="search"><span class="vh">${ui('검색', 'Search')}</span><input id="q" type="search" autocomplete="off" data-ph-ko="이름, 형태, 표현으로 찾기" data-ph-en="Search by name, kind, expression" placeholder="이름, 형태, 표현으로 찾기"></label>
${row(['형태', 'Form'], formChips)}
${row(['답하는 질문', 'Answers'], ansChips)}
${row(['종류', 'Family'], famChips)}
${row(['만든 꼴', 'Made as'], trkChips)}
<div class="fclear"><button type="button" class="clear" id="clear" hidden>${ui('거르기 해제', 'Clear filters')}</button></div>
</div>
<div class="pgrid" id="cards">
${sorted.map(pieceCard).join('\n')}
</div>
<p class="none" id="none" hidden>${ui('맞는 조각 없음', 'No matching pieces')}</p>
<p class="morep"><button type="button" class="btn ghost" id="morebtn" hidden>${ui('더 보기', 'Show more')} <small id="morecnt"></small></button></p>
</div>`;
  return page({ title: '조각 · Awesome AI Infographics', depth: 0, on: 'pieces', body, desc: '형태, 질문, 종류, 만든 꼴, 낱말로 거르는 조각 격자.' });
}

// ---------- 조각 상세 ----------
function extractData(html) {
  if (!html) return null;
  const m = html.match(/<script\b(?=[^>]*\btype=["']application\/json["'])(?=[^>]*\bid=["']data["'])[^>]*>([\s\S]*?)<\/script>/i);
  return m ? m[1].replace(/^\s*\n/, '').replace(/\s+$/, '') + '\n' : null;
}

function buildPiece(p) {
  const rel = fileOf(p, 'pieces');
  const html = readRel(rel);
  const data = extractData(html);
  if (html && !data) warn(`데이터 블록 없음: ${rel}`);
  const shape = ko(p.dataShape);
  const th = pieceTheme[p.slug] || { list: [], def: '' };
  const themed = th.list.length > 0;
  const embed = `pieces/${p.slug}/index.html?embed=1&bare=1&static=1${themed ? `&theme=<${th.list.join('|')}>` : ''}#data=<encodeURIComponent(JSON)>`;
  const agentKo = `awesome-ai-infographics의 ${rel}(${ko(p.ko)})을 통째로 복사하고 <script type="application/json" id="data"> 블록만 바꿔. 데이터 꼴: ${shape}.${themed ? ` 테마는 주소의 ?theme= 로 고름(${th.list.join(', ')}).` : ' 색과 글꼴은 :root 의 --bg, --ink, --muted, --accent, --accent-2, --line, --font 변수만 덮어써.'}`;
  const agentEn = `Copy ${rel} (${p.en || ko(p.ko)}) from awesome-ai-infographics as a whole file and replace only the <script type="application/json" id="data"> block. Data shape: ${shape}.${themed ? ` Pick the theme with ?theme= (${th.list.join(', ')}).` : ' Restyle only by overriding the :root variables --bg, --ink, --muted, --accent, --accent-2, --line, --font.'}`;
  const copy = { agent: { ko: agentKo, en: agentEn }, embed };
  if (html) copy.html = html;
  if (data) copy.data = data;
  copy.modes = MODES;

  const inRecipes = [...(recipesOf[p.slug] || [])].map(s => recipeBySlug[s]).filter(Boolean);
  const inExamples = [...(examplesOf[p.slug] || [])].map(s => exampleBySlug[s]).filter(Boolean);
  const inSlides = slidesOf[p.slug] || [];
  const used = [
    inRecipes.length ? `<div class="r"><div class="k">${ui('쓰인 조합', 'Used in recipes')}</div><div class="tl">${inRecipes.map(r => recipeThumb(r.slug, '../')).join('')}</div></div>` : '',
    inExamples.length ? `<div class="r"><div class="k">${ui('쓰인 예시', 'Used in examples')}</div><div class="tl">${inExamples.map(e => exampleThumb(e, '../')).join('')}</div></div>` : '',
    inSlides.length ? `<div class="r"><div class="k">${ui('후보로 걸린 장', 'Listed for slides')}</div><div class="tags">${inSlides.map(([rs, ss]) => `<a href="../route/${esc(rs)}.html#${esc(ss)}">${routeName(rs)} · ${esc(slideName(ss))}</a>`).join('')}</div></div>` : '',
  ].join('');

  const origin = p.origin || {};
  const originTxt = origin.type === 'extracted' ? `${ui('추출', 'Extracted')} ${esc(origin.from || '')}` : ui('이 레포에서 새로 만든 조각', 'Made for this repo');
  const credits = (p.credits || []).map(c => `<li>${c.url ? `<a href="${esc(c.url)}" rel="noopener">${esc(c.title || c.url)}</a>` : esc(c.title)}${c.license ? `<span class="lic">${esc(c.license)}</span>` : ''}</li>`).join('');

  const buttons = [
    html ? `<button type="button" class="copy" data-copy="html">${ui('HTML 복사', 'Copy HTML')}</button>` : '',
    data ? `<button type="button" class="copy" data-copy="data">${ui('데이터 블록만 복사', 'Copy data block')}</button>` : '',
    `<button type="button" class="copy" data-copy="embed">${ui('끼우는 주소 복사', 'Copy embed address')}</button>`,
    `<button type="button" class="copy" data-copy="agent">${ui('에이전트에게 줄 문장 복사', 'Copy agent instruction')}</button>`,
  ].join('');

  const themeBar = themed ? `<div class="themes" role="group" aria-label="테마" data-default="${esc(th.def)}">
<span class="tk">${ui('테마', 'Theme')}</span>${THEMES.filter(x => th.list.includes(x[0])).map(x => `<button type="button" class="th" data-theme="${x[0]}" aria-pressed="${x[0] === th.def ? 'true' : 'false'}">${ui(x[1], x[2])}<code>${x[0]}</code></button>`).join('')}
</div>` : (html ? `<div class="tokens" role="group" aria-label="색 바꿔 보기">
<span class="tk">${ui('강조색', 'Accent')}</span><button type="button" class="sw orig" data-accent="" aria-pressed="true">${ui('원래', 'Original')}</button>${ACCENTS.map(a => `<button type="button" class="sw" data-accent="${a[0]}" style="--c:${a[0]}" aria-pressed="false" aria-label="${esc(t(a[1]))}"><i></i></button>`).join('')}
<span class="tk">${ui('바탕', 'Base')}</span><button type="button" class="sw orig" data-mode="" aria-pressed="true">${ui('원래', 'Original')}</button><button type="button" class="sw md" data-mode="light" aria-pressed="false">${ui('밝음', 'Light')}</button><button type="button" class="sw md dk" data-mode="dark" aria-pressed="false">${ui('어두움', 'Dark')}</button>
</div>` : '');

  const body = `<div class="wrap">
<p class="crumb"><a href="../pieces.html">${ui('조각', 'Pieces')}</a> / <a href="../pieces.html#fam=${enc(p.family)}">${famLabel(p.family)}</a> / <a href="../pieces.html#trk=${enc(p.track || '')}">${trkLabel(p.track)}</a></p>
<header class="dhead"><h1>${bi(p.ko, p.en)}</h1><p class="one-big">${biF(p, 'oneLiner')}</p><p class="sub"><code>${esc(p.slug)}</code><span>${esc(p.kind || '')}</span><span>${motionLabel(p.motion || 'none')}</span></p></header>
<section class="stage" aria-label="${esc(ko(p.ko))}">
<div class="frame big fit" data-min="960"><iframe id="live" src="../../${esc(rel)}" data-base="../../${esc(rel)}" title="${esc(ko(p.ko))}"></iframe></div>
<div class="stagebar">
${themeBar}
<button type="button" class="ghostbtn" id="replay">${ui('다시 재생', 'Replay')}</button>
<a id="openfile" href="../../${esc(rel)}">${ui('새 창에서 열기', 'Open file')}</a>
</div>
${!themed && html ? `<p class="tokline"><span class="k">${ui('덮어쓴 변수', 'Override')}</span><code id="tokcss">${ui('없음. 조각 원래 색', 'None. Original colors')}</code></p>` : ''}
</section>
<section class="copybar" aria-label="복사">${buttons}</section>
<div class="cols">
<section class="gb"><div class="g"><h2>${ui('언제 고르나', 'Use when')}</h2><p>${biF(p, 'useWhen')}</p></div><div class="b"><h2>${ui('언제 안 쓰나', 'Avoid when')}</h2><p>${biF(p, 'avoid')}</p></div></section>
<section class="rows">
${typeById[p.type] ? `<div class="r"><div class="k">${ui('그림 종류', 'Chart type')}</div><div><p><a class="tlink" href="../vocab/${esc(p.type)}.html">${esc(p.typeKo || typeById[p.type].ko)}</a>${p.typeEn ? ` <span class="muted">${esc(p.typeEn)}</span>` : ''}</p>${otherNames(p).length ? `<p class="note">${otherNames(p).map(esc).join(' · ')}</p>` : ''}</div></div>` : ''}
<div class="r"><div class="k">${ui('받는 데이터 꼴', 'Data shape')}</div><div><code class="shape">${esc(shape)}</code></div></div>
<div class="r"><div class="k">${ui('끼우는 주소', 'Embed address')}</div><div><code class="shape" id="embedcode">${esc(embed)}</code><p class="note">${ui('#data= 객체는 데이터 블록에 얕게 덮어씀. bare=1 은 제목·각주를 숨김. static=1 은 움직임 없는 끝 상태.', '')}${themed ? '' : ` ${ui('이 조각은 theme= 를 받지 않음.', '')}`}</p></div></div>
<div class="r"><div class="k">${ui('답하는 질문', 'Answers')}</div><div class="tags">${(p.answers || []).map(a => `<a href="../pieces.html#ans=${enc(a)}">${ansLabel(a)}</a>`).join('')}</div></div>
<div class="r"><div class="k">${ui('표현', 'Expression')}</div><div class="tags">${(p.expression || []).map(e => `<a href="../pieces.html#q=${enc(e)}">${esc(e)}</a>`).join('')}</div></div>
${used}
<div class="r"><div class="k">${ui('출처·라이선스', 'Origin and license')}</div><div><p>${originTxt}${p.license ? ` · ${esc(p.license)}` : ''}</p>${credits ? `<ul class="src">${credits}</ul>` : ''}</div></div>
</section>
</div>
${data ? `<section class="datab"><h2>${ui('데이터 블록', 'Data block')}</h2><pre><code>${esc(data)}</code></pre></section>` : ''}
</div>
<script type="application/json" id="copy-src">${jsonForScript(copy)}</script>`;
  return page({ title: `${ko(p.ko)} · Awesome AI Infographics`, depth: 1, on: 'pieces', body, desc: ko(p.oneLiner) });
}

// ---------- 조합·배치·예시 ----------
const ROLE = { '주인공': ['주인공', 'Lead'], '보조': ['보조', 'Support'], '글': ['글', 'Text'] };
const roleUi = r => ROLE[r] ? ui(ROLE[r][0], ROLE[r][1]) : esc(r);
const listHead = (h, e) => `<div class="wrap"><header class="lhead"><h1>${ui(h, e)}</h1></header>`;

function buildRecipes() {
  const items = recipes.map(r => {
    const lay = layoutBySlug[r.layout];
    const steps = (r.steps || []).map(s => `<tr><td>${esc(s.slot)}</td><td>${pieceLink(s.piece, '')}</td><td>${roleUi(s.role)}</td><td>${esc(ko(s.note))}</td></tr>`).join('');
    const says = ko(r.says) ? biF(r, 'says') : bi(r.ko, r.en);
    const rs = routeSlidesOfRecipe[r.slug] || [];
    const slideTypes = [...new Set((r.slides || []).concat(rs.map(x => x[1])))];
    const routeSlugs = [...new Set((r.routes || []).concat(rs.map(x => x[0])))].filter(s => routeBySlug[s]);
    return `<article class="item rc" id="${esc(r.slug)}">
<div class="ivis"><a href="../${esc(fileOf(r, 'recipes'))}">${shot(r, 'recipes', '')}</a><a class="open" href="../${esc(fileOf(r, 'recipes'))}">${ui('열기', 'Open')}</a></div>
<div class="itxt">
<p class="kind">${bi(r.ko, r.en)}</p>
<h2>${says}</h2>
${ko(r.oneLiner) ? `<p class="muted">${biF(r, 'oneLiner')}</p>` : ''}
<dl class="kv">
${slideTypes.length ? `<dt>${ui('맡는 장', 'Slides')}</dt><dd>${slideTypes.map(s => esc(slideName(s))).join(' · ')}</dd>` : ''}
${routeSlugs.length ? `<dt>${ui('루트', 'Routes')}</dt><dd>${routeSlugs.map(s => {
      const sl = rs.find(x => x[0] === s);
      return `<a href="route/${esc(s)}.html${sl ? `#${esc(sl[1])}` : ''}">${esc(routeBySlug[s].ko)}</a>`;
    }).join(' · ')}</dd>` : ''}
<dt>${ui('배치', 'Layout')}</dt><dd>${lay ? `<a href="layouts.html#${esc(lay.slug)}">${bi(lay.ko, lay.en)}</a>` : `<code>${esc(r.layout || '')}</code>`}</dd>
${ko(r.useWhen) ? `<dt>${ui('언제 고르나', 'Use when')}</dt><dd>${biF(r, 'useWhen')}</dd>` : ''}
${ko(r.avoid) ? `<dt>${ui('언제 안 쓰나', 'Avoid when')}</dt><dd>${biF(r, 'avoid')}</dd>` : ''}</dl>
${steps ? `<div class="tbl"><table><thead><tr><th>${ui('자리', 'Slot')}</th><th>${ui('조각', 'Piece')}</th><th>${ui('역할', 'Role')}</th><th>${ui('메모', 'Note')}</th></tr></thead><tbody>${steps}</tbody></table></div>` : ''}
</div></article>`;
  }).join('\n');
  return page({ title: '조합 · Awesome AI Infographics', depth: 0, on: 'recipes', body: listHead('조합', 'Recipes') + items + '</div>' });
}

function buildLayouts() {
  const items = layouts.map(l => {
    const usedBy = recipes.filter(r => r.layout === l.slug);
    const slots = (l.slots || []).map(s => `<tr><td>${esc(s.name)}</td><td>${roleUi(s.role)}</td><td class="val">${esc(s.ratio || '')}</td></tr>`).join('');
    return `<article class="item" id="${esc(l.slug)}">
<div class="ivis"><a href="../${esc(fileOf(l, 'layouts'))}">${shot(l, 'layouts', '')}</a><a class="open" href="../${esc(fileOf(l, 'layouts'))}">${ui('열기', 'Open')}</a></div>
<div class="itxt">
<h2>${bi(l.ko, l.en)}</h2>
<p class="muted">${biF(l, 'oneLiner')}</p>
${slots ? `<div class="tbl"><table><thead><tr><th>${ui('자리', 'Slot')}</th><th>${ui('역할', 'Role')}</th><th>${ui('비율', 'Ratio')}</th></tr></thead><tbody>${slots}</tbody></table></div>` : ''}
<dl class="kv">
${l.useWhen ? `<dt>${ui('언제 고르나', 'Use when')}</dt><dd>${biF(l, 'useWhen')}</dd>` : ''}
${l.avoid ? `<dt>${ui('언제 안 쓰나', 'Avoid when')}</dt><dd>${biF(l, 'avoid')}</dd>` : ''}
${(l.fitsFamilies || []).length ? `<dt>${ui('맞는 종류', 'Fits')}</dt><dd>${l.fitsFamilies.map(famLabel).join(' · ')}</dd>` : ''}
${usedBy.length ? `<dt>${ui('쓰는 조합', 'Used by')}</dt><dd>${usedBy.map(r => `<a href="recipes.html#${esc(r.slug)}">${bi(r.ko, r.en)}</a>`).join(' · ')}</dd>` : ''}
</dl></div></article>`;
  }).join('\n');
  return page({ title: '배치 · Awesome AI Infographics', depth: 0, on: 'layouts', body: listHead('배치', 'Layouts') + items + '</div>' });
}

function buildExamples() {
  const item = e => {
    const u = e.uses || {};
    const k = KIND[e.kind];
    const href = `../${esc(fileOf(e, 'examples'))}`;
    const rt = exampleRoute(e);
    const uses = [
      rt ? `<dt>${ui('루트', 'Route')}</dt><dd>${routeLink(rt, '')}</dd>` : '',
      e.theme ? `<dt>${ui('테마', 'Theme')}</dt><dd><code>${esc(e.theme)}</code></dd>` : '',
      (u.recipes || []).length ? `<dt>${ui('조합', 'Recipes')}</dt><dd>${u.recipes.map(s => recipeBySlug[s] ? `<a href="recipes.html#${esc(s)}">${bi(recipeBySlug[s].ko, recipeBySlug[s].en)}</a>` : `<code>${esc(s)}</code>`).join(' · ')}</dd>` : '',
      (u.layouts || []).length ? `<dt>${ui('배치', 'Layouts')}</dt><dd>${u.layouts.map(s => layoutBySlug[s] ? `<a href="layouts.html#${esc(s)}">${bi(layoutBySlug[s].ko, layoutBySlug[s].en)}</a>` : `<code>${esc(s)}</code>`).join(' · ')}</dd>` : '',
    ].join('');
    const pieceStrip = (u.pieces || []).length ? `<div class="useP"><p class="k">${ui('쓴 조각', 'Pieces used')}</p><div class="plist">${u.pieces.map(s => pieceThumb(s, '')).join('')}</div></div>` : '';
    const sl = slidesOfExample[e.slug] || [];
    const strip = sl.length ? `<div class="sstrip"><p class="k">${ui('장별', 'Slide by slide')}</p><ol class="ss">${sl.map(s => `<li><a href="../${esc(s.src)}">${imgFrame(s.src, '')}</a><span class="cap"><b>${s.n}</b>${s.type ? ` ${esc(slideName(s.type))}` : ''}</span></li>`).join('')}</ol></div>` : '';
    return `<article class="ex${e.kind === 'deck' ? ' deck' : ''}" id="${esc(e.slug)}">
<a class="exvis" href="${href}" aria-label="${esc(ko(e.ko))}">${shot(e, 'examples', '')}</a>
<div class="extxt">
<div class="exhead"><div>${k ? `<p class="kind">${ui(k[0], k[1])}</p>` : ''}<h2><a href="${href}">${bi(e.ko, e.en)}</a></h2></div><a class="btn" href="${href}">${ui('열기', 'Open')}</a></div>
${ko(e.oneLiner) ? `<p class="muted">${biF(e, 'oneLiner')}</p>` : ''}
${uses ? `<dl class="kv">${uses}</dl>` : ''}
</div>
${pieceStrip}
${strip}
</article>`;
  };
  const body = listHead('예시', 'Examples')
    + `<h2 class="sub-h">${ui('대시보드', 'Dashboards')}</h2><div class="exs">${examples.filter(e => e.kind === 'dashboard').map(item).join('\n')}</div>`
    + `<h2 class="sub-h">${ui('덱', 'Decks')}</h2><div class="exs decks">${examples.filter(e => e.kind !== 'dashboard').map(item).join('\n')}</div>`
    + '</div>';
  return page({ title: '예시 · Awesome AI Infographics', depth: 0, on: 'examples', body });
}

// ---------- 에이전트용 ----------
function runFind(argsList) {
  const dir = fs.mkdtempSync(path.join(tmpdir(), 'site-find-'));
  const output = path.join(dir, 'output.txt');
  try {
    const fd = fs.openSync(output, 'w');
    try {
      execFileSync(process.execPath, [path.join(ROOT, 'scripts/find.mjs'), ...argsList, '--root', ROOT],
        { cwd: ROOT, stdio: ['ignore', fd, 'inherit'] });
    } finally {
      fs.closeSync(fd);
    }
    return fs.readFileSync(output, 'utf8').trimEnd();
  } finally {
    fs.rmSync(dir, { recursive: true });
  }
}

function buildAgents() {
  const R = 'exec-report', S = 'target-gap', P = 'gauge-arc-target';
  const out = [
    ['--route', R, '루트 1개의 장 순서. 장마다 조합과 조각 후보, 권장 테마, 예시', 'Slide order of one route, with recipe and piece candidates per slide'],
    ['--slide', S, '장 유형 1개의 조합과 조각 후보. 조각마다 이름, 종류와 데이터 꼴, 질문', 'Recipes and piece candidates for one slide type'],
    ['--piece', P, '조각 1개의 데이터 꼴, 데이터 블록 키, 끼우는 주소, 쓰인 조합과 예시', 'Data shape, data keys, embed address, recipes and examples of one piece'],
  ].map(([flag, val, dk, de]) => {
    const res = runFind([flag, val]);
    return `<li><p class="cmd"><code>node scripts/find.mjs ${flag} &lt;slug&gt;</code></p><p>${ui(dk, de)}</p>${res ? `<p class="k">${ui('실행', 'Run')} <code>node scripts/find.mjs ${flag} ${esc(val)}</code></p><pre><code>${esc(res)}</code></pre>` : ''}</li>`;
  }).join('');
  const routeRows = routes.map(r => `<tr><td><code>${esc(r.slug)}</code></td><td><a href="route/${esc(r.slug)}.html">${esc(r.ko)}</a></td><td>${esc(r.reader || '')}</td></tr>`).join('');
  const tbl = (head, rows) => `<div class="tbl"><table><thead><tr>${head.map(h => `<th>${h}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr><td><code>${esc(r[0])}</code></td><td>${ui(r[1], r[2])}</td></tr>`).join('')}</tbody></table></div>`;
  const nAns = (idx.answers || []).length;
  const lite = [
    ['name, version', '레포 이름과 색인 판', 'Repo name and index version'],
    ['counts', '조각, 조합, 배치, 예시, 루트 수', 'Counts of pieces, recipes, layouts, examples, routes'],
    ['answers', `조각이 답하는 질문 낱말 ${nAns}개`, 'Question words a piece can answer'],
    ['files', '분할 색인 파일 경로. 조각 전체 메타는 index/pieces.json', 'Paths of the split index files'],
    ['routes[]', 'slug, ko, reader, themes, slides(장 유형 순서), examples, file', 'Route summary'],
    ['pieces[]', 'slug, ko, family, kind, question, shape, track, oneLiner', 'Piece summary'],
    ['recipes[]', 'slug, ko, says, layout, slides, routes', 'Recipe summary'],
    ['layouts[]', 'slug, ko, oneLiner', 'Layout summary'],
    ['examples[]', 'slug, ko, kind, route', 'Example summary'],
  ];
  const routesKeys = [
    ['slug, ko, reader', '루트 이름과 독자', 'Route name and reader'],
    ['themes', '권장 테마. a-glow, b-fintech, c-news 는 kit/themes 의 테마, d-block 은 블록 포스터, e-unit 은 낱개 표식', 'Recommended themes'],
    ['slides[].slide, ko', '장 유형 slug 와 이름', 'Slide type slug and name'],
    ['slides[].recipes', '그 장에 맞는 조합 slug', 'Recipes for the slide'],
    ['slides[].pieces', '조합 대신 쓸 조각 slug', 'Alternative pieces'],
    ['slides[].examples', '예시 덱의 그 장 그림 경로(있을 때)', 'Example slide image when present'],
    ['examples', '이 루트의 예시 slug', 'Examples of the route'],
  ];
  const trackRows = Object.entries(TRACK).map(([k, v]) => [k, v[0], v[1]]);
  const params = [
    ['embed=1', '다른 화면에 끼울 때', 'For embedding'],
    ['bare=1', '제목·각주 숨김', 'Hide title and notes'],
    ['static=1', '움직임 없는 끝 상태', 'Still end state'],
    ['theme=<이름>', '테마 고르기. 조각 HTML 의 data-themes 에 있는 이름만 받음', 'Pick a theme listed in data-themes'],
    ['#data=<JSON>', '데이터 블록에 얕게 덮어씀(같은 키 통째 교체). tokens 키로 색 덮어쓰기', 'Shallow override of the data block'],
  ];
  const body = `<div class="wrap doc">
<header class="lhead"><h1>${ui('에이전트용 안내', 'For agents')}</h1></header>
<section><h2>${ui('쓰는 순서', 'How to use')}</h2>
<p>${ui('루트를 고르고, 장 유형을 보고, 조각을 확인하는 순서. 의존성 없는 node 스크립트.', 'Pick a route, read the slide type, then check the piece.')} <code>--routes</code> ${ui('루트 목록', 'route list')}, <code>--json</code> ${ui('JSON 출력', 'JSON output')}.</p>
<ol class="ord steps">${out}</ol>
<p>${ui('조각을 조건으로 바로 찾을 때', 'Query pieces directly')} <code>node scripts/find.mjs --question 추이 --shape time-series --family chart --track base --text 목표 --limit 10</code></p>
</section>
<section><h2>${ui('루트 slug', 'Route slugs')}</h2><div class="tbl"><table><thead><tr><th>slug</th><th>${ui('루트', 'Route')}</th><th>${ui('독자', 'Reader')}</th></tr></thead><tbody>${routeRows}</tbody></table></div></section>
<section><h2>index/lite.json</h2><p>${ui('덱을 만들기 전에 먼저 읽는 가벼운 색인. 조각마다 고르는 데 필요한 항목만 담음.', 'Light index read first.')}</p>${tbl([ui('키', 'Key'), ui('뜻', 'Meaning')], lite)}</section>
<section><h2>index/routes.json</h2><p>${ui('루트 배열. 장 유형 순서와 장마다 조합·조각 후보.', 'Array of routes with slide order and candidates.')}</p>${tbl([ui('키', 'Key'), ui('뜻', 'Meaning')], routesKeys)}</section>
<section><h2>${ui('조각 만든 꼴', 'How pieces are made')} <code>track</code></h2>${tbl([ui('값', 'Value'), ui('뜻', 'Meaning')], trackRows)}</section>
<section><h2>${ui('끼우는 주소', 'Embed address')}</h2><p><code>pieces/&lt;slug&gt;/index.html?embed=1&amp;bare=1&amp;static=1&amp;theme=&lt;이름&gt;#data=&lt;encodeURIComponent(JSON)&gt;</code></p>${tbl([ui('붙이는 값', 'Parameter'), ui('뜻', 'Meaning')], params)}</section>
</div>`;
  return page({ title: '에이전트용 안내 · Awesome AI Infographics', depth: 0, on: 'agents', body });
}

// ---------- 차트 사전 ----------
// 종류별 조각: 대표 종류(type)로 쓴 조각 먼저, 부 종류(subtypes)로 쓴 조각 뒤. 각각 진열 점수순
const piecesOfType = {};
for (const x of vTypes) {
  const main = pieces.filter(p => p.type === x.id).sort(byShow);
  const sub = pieces.filter(p => p.type !== x.id && (p.subtypes || []).includes(x.id)).sort(byShow);
  piecesOfType[x.id] = { main, sub };
}
const groupIndex = Object.fromEntries(vGroups.map((g, i) => [g.id, i]));
const groupOf = id => vGroups[groupIndex[id]] || { id, ko: id, en: '' };
const typeLink = (id, up) => typeById[id] ? `<a href="${up}vocab/${esc(id)}.html">${esc(typeById[id].ko)}</a>` : `<code>${esc(id)}</code>`;
const vocabNames = x => [...(x.aliases_ko || []), ...(x.aliases_en || [])];
// 대표 썸네일: 썸네일 파일이 있는 조각을 먼저, 진열 점수순
function vocabRep(x) {
  const { main, sub } = piecesOfType[x.id];
  const all = [...main, ...sub].filter(p => !skipShow.has(p.slug));
  return all.find(p => exists(thumbOf(p, 'pieces'))) || all[0] || main[0] || sub[0] || null;
}
const discTag = () => `<span class="disc">${ui('비권장', 'Not recommended')}</span>`;

function vocabCard(x) {
  const { main, sub } = piecesOfType[x.id];
  const n = main.length + sub.length;
  const rep = vocabRep(x);
  const few = [...(x.aliases_ko || []).slice(0, 2), ...(x.aliases_en || []).slice(0, 1)];
  const q = [x.id, x.ko, x.en, ...vocabNames(x)].join(' ');
  return `<article class="card vcard${rep ? '' : ' bare'}" data-q="${esc(q)}">
${rep ? shot(rep, 'pieces', '', 'media frame') : ''}
<h3><a class="stretch" href="vocab/${esc(x.id)}.html">${esc(x.ko)}</a></h3>
<p class="ven">${esc(x.en)}</p>
${rep && few.length ? `<p class="pm">${few.map(a => `<span>${esc(a)}</span>`).join('')}</p>` : ''}
${rep ? `<p class="pm">${x.discouraged ? discTag() : ''}<span>${ui('조각', 'Pieces')} ${n}</span></p>` : (x.discouraged ? `<p class="pm">${discTag()}</p>` : '')}
</article>`;
}

function buildVocab() {
  const bands = vGroups.map((g, i) => {
    const list = vTypes.filter(x => x.group === g.id);
    if (!list.length) return '';
    return `<section class="vgroup" id="g-${i}" aria-labelledby="gh-${i}">
<div class="shead"><h2 class="sh" id="gh-${i}">${esc(g.ko)}<small class="ven">${esc(g.en)}</small></h2><span class="cnt">${list.length}</span></div>
<div class="pgrid">
${list.map(vocabCard).join('\n')}
</div>
</section>`;
  }).join('\n');
  const orphan = vTypes.filter(x => !(x.group in groupIndex));
  if (orphan.length) warn(`갈래 없는 종류: ${orphan.map(x => x.id).join(', ')}`);
  const body = `<div class="wrap">
<header class="lhead"><h1>${ui('사전', 'Dictionary')}</h1><span class="cnt" id="vcnt" aria-live="polite"></span></header>
<div class="filters">
<label class="search"><span class="vh">${ui('검색', 'Search')}</span><input id="vq" type="search" autocomplete="off" data-ph-ko="이름, 다른 이름으로 찾기" data-ph-en="Search by name or other name" placeholder="이름, 다른 이름으로 찾기"></label>
</div>
<div id="vcards">
${bands}
</div>
<p class="none" id="vnone" hidden>${ui('맞는 종류 없음', 'No matching types')}</p>
<div class="vend"></div>
</div>`;
  return page({ title: '사전 · Awesome AI Infographics', depth: 0, on: 'vocab', body, desc: '차트와 도해 종류 사전.' });
}

function buildVocabType(x) {
  const g = groupOf(x.group);
  const { main, sub } = piecesOfType[x.id];
  const li = arr => `<ul class="vl">${arr.map(s => `<li>${esc(s)}</li>`).join('')}</ul>`;
  const row = (k, e, v) => v ? `<div class="r"><div class="k">${ui(k, e)}</div><div>${v}</div></div>` : '';
  const names = vocabNames(x);
  const enc_ = (x.encoding || []).length ? `<div class="tbl vtbl"><table><thead><tr><th>${ui('시각 채널', 'Channel')}</th><th>${ui('나타내는 것', 'Means')}</th></tr></thead><tbody>${x.encoding.map(c => `<tr><td>${esc(c.channel)}</td><td>${esc(c.means)}</td></tr>`).join('')}</tbody></table></div>` : '';
  const avoid = (x.avoidWhen || []).length ? `<ul class="vl">${x.avoidWhen.map(a => `<li>${esc(a.when)}${a.use ? `<span class="alt">${ui('대안', 'Instead')} ${typeLink(a.use, '../')}</span>` : ''}</li>`).join('')}</ul>` : '';
  const disc = x.discouraged ? `<p>${esc(x.discouraged.why || '')}${x.discouraged.use ? `<span class="alt">${ui('대안', 'Instead')} ${typeLink(x.discouraged.use, '../')}</span>` : ''}</p>` : '';
  const parts = (x.parts || []).length ? `<div class="tags vtags">${x.parts.map(s => `<span>${esc(s)}</span>`).join('')}</div>` : '';
  const grid = (h, e, list) => list.length ? `<div class="vp"><p class="k">${ui(h, e)} ${list.length}</p><div class="plist">${list.map(p => pieceThumb(p.slug, '../')).join('')}</div></div>` : '';
  const piecesSec = main.length + sub.length
    ? `<section class="vpieces" aria-labelledby="h-vp"><h2 class="sh" id="h-vp">${ui('이 종류의 조각', 'Pieces of this type')}</h2>${grid('대표 종류', 'Main type', main)}${grid('부 종류', 'Secondary type', sub)}</section>`
    : '';
  const body = `<div class="wrap">
<p class="crumb"><a href="../vocab.html">${ui('사전', 'Dictionary')}</a> / <a href="../vocab.html#g-${groupIndex[x.group] ?? ''}">${esc(g.ko)}</a></p>
<header class="dhead"><h1>${esc(x.ko)}</h1><p class="sub"><span>${esc(x.en)}</span><code>${esc(x.id)}</code>${x.discouraged ? discTag() : ''}</p>${x.definition ? `<p class="one-big">${esc(x.definition)}</p>` : ''}</header>
<section class="rows vrows">
${row('다른 이름', 'Other names', names.length ? `<p>${names.map(esc).join(' · ')}</p>` : '')}
${row('비권장', 'Not recommended', disc)}
${row('전하는 말', 'What it says', x.says ? `<p>${esc(x.says)}</p>` : '')}
${row('시각 부호화', 'Encoding', enc_)}
${row('데이터', 'Data', x.data ? `<p>${esc(x.data)}</p>` : '')}
${row('쓸 때', 'Use when', (x.useWhen || []).length ? li(x.useWhen) : '')}
${row('피할 때와 대안', 'Avoid when', avoid)}
${row('유리한 점', 'Strengths', (x.strengths || []).length ? li(x.strengths) : '')}
${row('흔한 잘못', 'Pitfalls', (x.pitfalls || []).length ? li(x.pitfalls) : '')}
${row('표현법', 'Expression', (x.expression || []).length ? li(x.expression) : '')}
${row('부위', 'Parts', parts)}
</section>
${piecesSec}
<div class="vend"></div>
</div>`;
  return page({ title: `${x.ko} · Awesome AI Infographics`, depth: 1, on: 'vocab', body, desc: x.definition || x.ko });
}

// ---------- 자산 ----------
const CSS = `/* awesome-ai-infographics 카탈로그: 흰 바탕, 코발트 한 색, 넓은 판면 같은 왼쪽 선 */
:root{
  --bg:#FFFFFF;--panel:#F4F5F7;--grid:#ECEEF2;--ink:#111318;--ink2:#4A505A;--ink3:#8A9099;--rule:#E1E4E9;
  --accent:#2448F5;--accent-soft:#E9EDFE;
  --font:"Pretendard","Pretendard Variable",system-ui,sans-serif;
  --mono:ui-monospace,"SFMono-Regular",Menlo,Consolas,monospace;
  --t-xs:12px;--t-s:14px;--t-m:16px;--t-l:20px;--t-xl:28px;--t-2xl:40px;
  --gut:40px;--wmax:1400px;
}
*{box-sizing:border-box}
html{scroll-behavior:smooth}
body{margin:0;background:var(--bg);color:var(--ink);font-family:var(--font);font-size:var(--t-m);line-height:1.6;-webkit-font-smoothing:antialiased;word-break:keep-all;overflow-wrap:anywhere}
a{color:inherit;text-decoration:none}
a:hover{text-decoration:underline;text-underline-offset:3px}
:focus-visible{outline:2px solid var(--accent);outline-offset:2px}
img{display:block;max-width:100%}
code{font-family:var(--mono);font-size:.88em}
h1,h2,h3{margin:0;letter-spacing:-.02em}
.wrap{max-width:var(--wmax);margin:0 auto;padding:0 var(--gut)}
.muted{color:var(--ink2)}
.vh{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
.skip{position:absolute;left:-9999px}
.skip:focus{left:12px;top:12px;z-index:100;background:var(--ink);color:var(--bg);padding:8px 12px}
html:not([data-lang="en"]) [lang="en"]{display:none!important}
html[data-lang="en"] [lang="ko"]{display:none!important}

/* 머리 */
.top{border-bottom:1px solid var(--rule);background:var(--bg)}
.topin{display:flex;align-items:center;justify-content:space-between;gap:12px 24px;min-height:64px;flex-wrap:wrap;padding-top:10px;padding-bottom:10px}
.brand{display:flex;align-items:center;gap:10px;margin-right:auto;font-weight:800;font-size:var(--t-s);letter-spacing:.14em;white-space:nowrap}
.brand:hover{text-decoration:none}
.gn{display:inline-flex;align-items:center;gap:7px;font-weight:800;font-size:20px;letter-spacing:-.015em;line-height:1;color:var(--ink)}
.gn i{display:block;width:3px;height:15px;background:var(--ink)}
.bname{padding-left:12px;border-left:1px solid var(--rule);color:var(--ink3)}
@media (max-width:520px){.bname{display:none}}
.mark{display:inline-flex;align-items:flex-end;gap:2px;height:16px}
.mark i{display:block;width:4px;background:var(--ink3)}
.mark i:nth-child(1){height:7px}.mark i:nth-child(2){height:16px;background:var(--accent)}.mark i:nth-child(3){height:11px}
.top nav{display:flex;align-items:center;gap:6px 22px;flex-wrap:wrap}
.top nav a{font-size:var(--t-s);color:var(--ink2);padding:4px 0;border-bottom:2px solid transparent}
.top nav a:hover{color:var(--ink);text-decoration:none}
.top nav a.on{color:var(--ink);font-weight:600;border-bottom-color:var(--accent)}
.lang{background:none;border:1px solid var(--rule);border-radius:4px;padding:3px 8px;font:inherit;font-size:var(--t-xs);color:var(--ink2);cursor:pointer}
.lang b{color:var(--ink);font-weight:700}

/* 그림 상자 */
.frame{position:relative;aspect-ratio:16/9;background:var(--panel);border:1px solid var(--rule);overflow:hidden}
.frame img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.fit iframe{position:absolute;left:0;top:0;width:100%;height:100%;border:0;display:block;pointer-events:none;transform-origin:0 0;background:transparent}
a:hover .frame,a:focus-visible .frame{border-color:var(--accent)}
.cap{display:block;font-size:var(--t-s);font-weight:600;line-height:1.4;margin-top:8px}
a:hover .cap{color:var(--accent)}
.k{font-size:var(--t-xs);font-weight:700;color:var(--ink3);margin:0 0 8px}
.stretch::after{content:"";position:absolute;inset:0;z-index:1}

/* 첫 화면 */
.sec{padding:40px 0 8px}
.sec.first{padding-top:36px}
.sec.last{padding-bottom:64px}
.sh{font-size:var(--t-xl);font-weight:800;line-height:1.3;border-top:2px solid var(--ink);padding-top:12px}
.sub-h{font-size:var(--t-m);font-weight:700;color:var(--ink2);margin:24px 0 12px}
.rgrid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:32px 24px;margin-top:20px}
.re{display:block;min-width:0}
.re:hover{text-decoration:none}
.re .frame{border-color:var(--ink3)}
.re h3{font-size:var(--t-l);font-weight:800;line-height:1.35;margin-top:12px}
.re:hover h3{color:var(--accent)}
.re .rd{margin:4px 0 0;font-size:var(--t-s);color:var(--ink2)}
.seq{margin:8px 0 0;font-size:var(--t-xs);color:var(--ink3);line-height:1.7}
.seq i{font-style:normal;margin:0 6px}
.egrid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:24px 20px}
.et{display:block;min-width:0}
.et:hover{text-decoration:none}
.et .cap{overflow-wrap:anywhere}
.et .sub{display:block;font-size:var(--t-xs);color:var(--ink3);margin-top:2px}
.shead{display:flex;justify-content:space-between;align-items:baseline;gap:8px 20px;flex-wrap:wrap;border-top:2px solid var(--ink);padding-top:12px}
.shead .sh{border-top:0;padding-top:0}
.more{font-size:var(--t-s);font-weight:600;color:var(--ink2);white-space:nowrap}
.more b{color:var(--ink);font-variant-numeric:tabular-nums}
.more:hover{color:var(--accent);text-decoration:none}
.more i{font-style:normal}

/* 첫 화면 모자이크: 크기가 다른 칸에 살아 있는 조각 */
.hero{background:var(--panel);border-bottom:1px solid var(--rule)}
.mosaic{--mg:10px;display:grid;gap:var(--mg);padding:var(--mg) 16px 16px;height:calc(100svh - 65px);min-height:600px;max-height:1000px;max-width:1760px;margin:0 auto;
  grid-template-columns:repeat(12,minmax(0,1fr));grid-template-rows:repeat(6,minmax(0,1fr));
  grid-template-areas:"a a a a b b b c c c d d" "a a a a b b b c c c d d" "a a a a e e f f f f g g" "h h i i e e f f f f g g" "h h i i j j j k k l l l" "t t t t j j j m m l l l"}
.mc{position:relative;display:block;min-width:0;min-height:0;background:var(--bg);border:1px solid var(--rule);border-radius:10px;overflow:hidden;box-shadow:0 1px 2px rgba(17,19,24,.05),0 6px 18px -8px rgba(17,19,24,.12);transition:border-color .15s,box-shadow .15s,transform .15s}
.mc:hover,.mc:focus-visible{text-decoration:none;border-color:var(--accent);box-shadow:0 1px 2px rgba(17,19,24,.06),0 10px 24px -10px rgba(36,72,245,.35);transform:translateY(-1px)}
.mv{position:absolute;inset:0;overflow:hidden}
.mv img{width:100%;height:100%;object-fit:contain;object-position:center}
.ml{position:absolute;left:8px;bottom:8px;z-index:1;font-size:11px;font-weight:700;line-height:1;letter-spacing:.02em;color:var(--ink);background:rgba(255,255,255,.92);border:1px solid var(--rule);border-radius:999px;padding:5px 9px;backdrop-filter:blur(4px)}
.mc.slide{container-type:size;background:#ffd60a}
.deck-cover{position:absolute;inset:0 0 26px;display:flex;flex-direction:column;justify-content:center;padding:0 6%;line-height:1.15;color:#0d0d0f}
.deck-cover>span{font-size:min(7cqw,14cqh);font-weight:700}
.deck-cover strong{font-size:min(30cqw,44cqh);line-height:1.05;font-variant-numeric:tabular-nums}
.deck-cover small{font-size:.36em;margin-left:.25em}
.mc.slide .ml{left:auto;right:8px}
.mc:hover .ml,.mc:focus-visible .ml{background:var(--accent);border-color:var(--accent);color:#fff}
.mt{grid-area:t;min-width:0;min-height:0;display:flex;flex-direction:column;justify-content:center;gap:6px;background:var(--ink);color:var(--bg);border-radius:10px;padding:14px 22px;overflow:hidden}
.mt h1{font-size:clamp(18px,1.6vw,26px);font-weight:800;letter-spacing:.06em;line-height:1.1;white-space:nowrap}
.mt-sub{margin:0;font-size:var(--t-s);color:#C9CED6;line-height:1.3}
.mt-n{margin:2px 0 0;display:flex;gap:4px 16px;flex-wrap:wrap;font-size:var(--t-xs);color:#C9CED6}
.mt-n a{display:inline-flex;align-items:baseline;gap:5px}
.mt-n a:hover{color:#fff;text-decoration:none}
.mt-n b{font-size:var(--t-m);font-weight:800;color:#fff;font-variant-numeric:tabular-nums}

/* 형태별 둘러보기 */
.fgrid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px 28px;margin-top:20px}
.fb{display:block;min-width:0;padding:12px 0 6px;border-top:1px solid var(--rule)}
.fb:hover{text-decoration:none}
.fh{display:flex;align-items:baseline;gap:8px;margin-bottom:10px}
.fh b{font-size:var(--t-m);font-weight:800}
.fh small{font-size:var(--t-xs);color:var(--ink3);font-variant-numeric:tabular-nums}
.fh i{font-style:normal;margin-left:auto;color:var(--ink3);transition:transform .15s}
.fb:hover .fh b,.fb:hover .fh i{color:var(--accent)}
.fb:hover .fh i{transform:translateX(3px)}
.ft{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}
.ft .frame{border-radius:6px}
.fb:hover .ft .frame{border-color:var(--accent)}
.ansrow{margin-top:20px;border-top:1px solid var(--rule);padding-top:14px}

/* 조합·예시 진열 */
.shelf{margin-top:24px}
.shh{display:flex;justify-content:space-between;align-items:baseline;gap:12px;margin-bottom:12px}
.shh h3{font-size:var(--t-l);font-weight:800;display:flex;align-items:baseline;gap:8px}
.shh h3 small{font-size:var(--t-s);font-weight:600;color:var(--ink3);font-variant-numeric:tabular-nums}
.shh a{font-size:var(--t-s);font-weight:600;color:var(--ink2);white-space:nowrap}
.shh a:hover{color:var(--accent);text-decoration:none}
.shh a i{font-style:normal}
.egrid .frame,.rgrid .frame{border-radius:6px}

/* 에이전트용 */
.ag{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:32px;margin-top:18px}
.ixf{list-style:none;margin:0;padding:0}
.ixf li{display:grid;grid-template-columns:170px minmax(0,1fr);gap:4px 16px;border-top:1px solid var(--rule);padding:10px 0;font-size:var(--t-s)}
.ixf a{color:var(--accent);font-weight:600}
.ixf span{color:var(--ink2)}
.agcmd .k{margin:0 0 6px}
.agcmd pre{margin-bottom:16px;font-size:12.5px}
.btn[hidden]{display:none}.btn{display:inline-block;background:var(--ink);color:var(--bg);border:1px solid var(--ink);border-radius:4px;padding:9px 14px;font:inherit;font-size:var(--t-s);font-weight:600;white-space:nowrap;cursor:pointer}
.btn:hover{text-decoration:none;background:var(--accent);border-color:var(--accent)}
.btn.ghost{background:var(--bg);color:var(--ink)}
.btn.ghost:hover{color:var(--bg)}
.btn small{font-weight:400;color:inherit;opacity:.7}

/* 거르기 */
.frow{display:grid;grid-template-columns:96px 1fr;gap:4px 12px;align-items:baseline;padding:4px 0}
.frow .k{margin:0}
.chips{display:flex;flex-wrap:wrap;gap:6px}
.chip{display:inline-flex;align-items:baseline;gap:5px;background:var(--bg);border:1px solid var(--rule);border-radius:999px;padding:4px 11px;font:inherit;font-size:var(--t-s);color:var(--ink2);cursor:pointer}
.chip:hover{border-color:var(--ink3);color:var(--ink);text-decoration:none}
.chip small{font-size:11px;color:var(--ink3);font-variant-numeric:tabular-nums}
.chip[aria-pressed="true"]{background:var(--accent);border-color:var(--accent);color:#fff;font-weight:600}
.chip[aria-pressed="true"] small{color:#fff}
.filters{border-bottom:1px solid var(--rule);padding:6px 0 10px}
.search{display:flex;border:1px solid var(--ink);border-radius:4px;padding:0 12px;margin-bottom:8px}
.search input{flex:1;min-width:0;border:0;outline:0;background:none;font:inherit;font-size:var(--t-m);padding:10px 0;color:var(--ink)}
.search:focus-within{outline:2px solid var(--accent);outline-offset:1px}
.fclear{display:flex;justify-content:flex-end}
.clear{background:none;border:0;font:inherit;font-size:var(--t-xs);color:var(--accent);cursor:pointer;padding:4px 0;text-decoration:underline;text-underline-offset:3px}
.pgrid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:28px 24px;margin-top:24px}
.card{position:relative;min-width:0}
.card[hidden]{display:none}
.card .media{aspect-ratio:16/9}
.card:hover .media,.card:focus-within .media{border-color:var(--accent)}
.card h3{font-size:var(--t-m);font-weight:700;line-height:1.4;margin-top:10px}
.card h3 a:hover{text-decoration:none}
.card:hover h3{color:var(--accent)}
.pm{display:flex;gap:4px 10px;flex-wrap:wrap;margin:2px 0 0;font-size:var(--t-xs);color:var(--ink3)}
.none{padding:48px 0;color:var(--ink2)}
.morep{display:flex;justify-content:center;margin:32px 0 64px}
.cnt{font-size:var(--t-s);color:var(--ink3);font-variant-numeric:tabular-nums}

/* 루트 화면 */
.crumb{font-size:var(--t-s);color:var(--ink3);margin:0}
.crumb a{color:var(--ink2)}
.rhead{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.25fr);gap:32px;align-items:start;padding:28px 0 28px;border-bottom:2px solid var(--ink)}
.rhead h1{font-size:var(--t-2xl);font-weight:800;line-height:1.2;margin-top:8px}
.rhead .kv{margin-top:18px}
.rt-ex{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px}
.rt-ex .et:only-child{grid-column:1/-1}
/* 예시·조합·배치 미리보기: 16:9 바탕 위에 그림 한 장을 여백 두고 올림. 끝까지 칠한 장도 테두리 안에 온전히 보이게 */
.rt-ex .frame,.ivis .frame,.exvis .frame{background:var(--panel);border-color:var(--rule)}
.rt-ex .frame img,.ivis .frame img,.exvis .frame img{inset:5%;width:90%;height:90%;object-fit:contain;background:var(--bg);box-shadow:0 0 0 1px var(--rule),0 4px 14px -6px rgba(17,19,24,.18)}
.tchips{display:flex;flex-wrap:wrap;gap:6px}
.tchip{display:inline-flex;gap:6px;align-items:baseline;border:1px solid var(--rule);border-radius:999px;padding:2px 10px;font-size:var(--t-s)}
.tchip code{font-size:11px;color:var(--ink3)}
a.tchip:hover{border-color:var(--accent);text-decoration:none}
.sep{font-style:normal;color:var(--ink3);margin:0 8px}
.slides{list-style:none;margin:0;padding:0 0 64px}
.srow{display:grid;grid-template-columns:240px minmax(0,1fr);gap:32px;border-bottom:1px solid var(--rule);padding:28px 0;scroll-margin-top:16px}
.srow:target{box-shadow:inset 3px 0 0 var(--accent);padding-left:16px}
.sl .ord{font-size:var(--t-xs);font-weight:700;color:var(--accent);margin:0 0 4px}
.sl h2{font-size:var(--t-l);font-weight:800;line-height:1.35}
.sl .mn{margin:6px 0 8px;font-size:var(--t-s);color:var(--ink2)}
.sl code{font-size:var(--t-xs);color:var(--ink3)}
.sr{display:grid;grid-template-columns:minmax(0,1fr);gap:20px}
.sr.has-ex{grid-template-columns:minmax(0,1fr) minmax(0,300px)}
.sr .alts{grid-column:1/-1}
.rlist{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:16px}
.has-ex .rlist{grid-template-columns:repeat(2,minmax(0,1fr))}
.rt{display:block;min-width:0}
.rt:hover{text-decoration:none}
.rt .frame{border-color:var(--ink3)}
.exs-here{display:grid;gap:12px;align-content:start}
.exs-here .k{margin:0}
.xs{display:block}
.xs:hover{text-decoration:none}
.xs .cap{font-weight:400;font-size:var(--t-xs);color:var(--ink2)}
.plist{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:12px}
.pt{display:block;min-width:0}
.pt:hover{text-decoration:none}
.pt .cap{font-size:var(--t-xs);font-weight:600;margin-top:6px;overflow-wrap:anywhere}
.pt code{display:block;font-size:11px;color:var(--ink3);overflow-wrap:anywhere}

/* 조각 상세 */
.wrap>.crumb{padding:24px 0 0}
.dhead{padding:10px 0 18px}
.dhead h1{font-size:var(--t-2xl);font-weight:800;line-height:1.2}
.dhead .sub{display:flex;gap:14px;flex-wrap:wrap;margin:10px 0 0;font-size:var(--t-s);color:var(--ink3)}
.one-big{font-size:var(--t-l);font-weight:500;line-height:1.55;margin:10px 0 0;max-width:900px;color:var(--ink2)}
.frame.big{border-color:var(--ink3);width:min(100%,max(480px,calc((100svh - 340px) * 16 / 9)))}
.frame.big iframe{position:absolute;left:0;top:0;width:100%;height:100%;border:0;display:block;background:var(--bg);pointer-events:auto}
.stagebar{display:flex;justify-content:space-between;align-items:center;gap:10px 16px;flex-wrap:wrap;margin-top:10px;font-size:var(--t-s)}
.themes,.tokens{display:flex;align-items:center;flex-wrap:wrap;gap:6px;margin-right:auto}
.tk{font-size:var(--t-xs);font-weight:700;color:var(--ink3);margin:0 4px 0 10px}
.tk:first-child{margin-left:0}
.th{display:inline-flex;align-items:baseline;gap:6px;border:1px solid var(--rule);border-radius:999px;background:var(--bg);padding:5px 12px;font:inherit;font-size:var(--t-s);color:var(--ink2);cursor:pointer}
.th code{font-size:11px;color:var(--ink3)}
.th:hover{border-color:var(--ink3)}
.th[aria-pressed="true"]{background:var(--ink);border-color:var(--ink);color:var(--bg);font-weight:600}
.th[aria-pressed="true"] code{color:var(--bg);opacity:.7}
.sw{display:inline-flex;align-items:center;justify-content:center;min-width:30px;height:30px;padding:0 9px;border:1px solid var(--rule);border-radius:999px;background:var(--bg);font:inherit;font-size:var(--t-xs);color:var(--ink2);cursor:pointer}
.sw i{display:block;width:16px;height:16px;border-radius:50%;background:var(--c)}
.sw[data-accent]:not(.orig){padding:0;width:30px}
.sw.dk{background:#0F1218;color:#F2F4F7;border-color:#0F1218}
.sw:hover{border-color:var(--ink3)}
.sw[aria-pressed="true"]{border-color:var(--ink);box-shadow:0 0 0 1px var(--ink)}
.tokline{display:flex;gap:10px;align-items:baseline;flex-wrap:wrap;margin:8px 0 0;font-size:var(--t-s)}
.tokline .k{margin:0}
.tokline code{color:var(--ink2)}
.stagebar a{color:var(--ink2);text-decoration:underline;text-underline-offset:3px}
.ghostbtn{background:none;border:1px solid var(--rule);border-radius:4px;padding:5px 10px;font:inherit;font-size:var(--t-s);color:var(--ink2);cursor:pointer}
.ghostbtn:hover{border-color:var(--ink)}
.copybar{display:flex;gap:8px;flex-wrap:wrap;margin:28px 0 8px}
.copy{background:var(--ink);color:var(--bg);border:1px solid var(--ink);border-radius:4px;padding:9px 14px;font:inherit;font-size:var(--t-s);font-weight:600;cursor:pointer}
.copy:hover,.copy.ok{background:var(--accent);border-color:var(--accent)}
.cols{display:grid;grid-template-columns:1fr 1.6fr;gap:40px;margin-top:28px}
.gb{display:grid;gap:20px;align-content:start}
.gb h2,.datab h2{font-size:var(--t-s);font-weight:700;color:var(--ink2);margin-bottom:6px}
.gb .g{border-top:2px solid var(--accent);padding-top:10px}
.gb .b{border-top:2px solid var(--ink3);padding-top:10px}
.gb p{margin:0}
.rows .r{display:grid;grid-template-columns:140px minmax(0,1fr);gap:6px 20px;border-top:1px solid var(--rule);padding:12px 0}
.rows .r>.k{font-size:var(--t-s);font-weight:700;color:var(--ink2);margin:0}
.rows p{margin:0}
.rows .note{margin-top:6px;font-size:var(--t-xs);color:var(--ink3)}
.shape{display:inline-block;font-size:var(--t-s);background:var(--panel);padding:2px 6px;border-radius:3px}
.tags{display:flex;flex-wrap:wrap;gap:6px}
.tags a{border:1px solid var(--rule);border-radius:999px;padding:2px 10px;font-size:var(--t-s);color:var(--ink2)}
.tags a:hover{border-color:var(--accent);color:var(--accent);text-decoration:none}
.tl{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px}
.src{margin:6px 0 0;padding-left:18px;font-size:var(--t-s)}
.src a{text-decoration:underline;text-underline-offset:3px}
.lic{font-size:var(--t-xs);color:var(--ink3);margin-left:8px}
.datab{margin:36px 0 64px}
pre{margin:0;padding:16px 18px;background:var(--panel);border-left:3px solid var(--accent);overflow:auto;white-space:pre-wrap;overflow-wrap:anywhere;font-family:var(--mono);font-size:13px;line-height:1.6;max-height:420px}

/* 목록 */
.lhead{display:flex;align-items:baseline;gap:12px;padding:32px 0 8px}
.lhead h1{font-size:var(--t-xl);font-weight:800}
.item{display:grid;grid-template-columns:minmax(0,1.1fr) minmax(0,1fr);gap:32px;border-top:1px solid var(--rule);padding:28px 0;scroll-margin-top:16px}
.item:target{box-shadow:inset 3px 0 0 var(--accent);padding-left:16px}
.ivis{min-width:0}
.ivis .open{display:inline-block;margin-top:8px;font-size:var(--t-s);color:var(--accent);font-weight:600}
.itxt{min-width:0}
.itxt h2{font-size:var(--t-l);font-weight:800;line-height:1.35}
.itxt .muted{margin:6px 0 0;font-size:var(--t-s)}
.kind{margin:0 0 4px;font-size:var(--t-xs);font-weight:700;color:var(--accent)}
.kv{display:grid;grid-template-columns:110px minmax(0,1fr);gap:6px 16px;margin:14px 0 0;font-size:var(--t-s)}
.kv dt{color:var(--ink3);font-weight:600}
.kv dd{margin:0}
.kv a,.tbl a{color:var(--accent)}
.tbl{overflow-x:auto;margin-top:14px}
.tbl table{border-collapse:collapse;width:100%;font-size:var(--t-s)}
.tbl th{text-align:left;font-size:var(--t-xs);font-weight:600;color:var(--ink3);border-bottom:1px solid var(--ink);padding:6px 12px 6px 0}
.tbl td{border-bottom:1px solid var(--rule);padding:8px 12px 8px 0;vertical-align:top}
.tbl td.val{font-variant-numeric:tabular-nums;white-space:nowrap}
.item.rc .itxt h2{font-size:var(--t-xl);line-height:1.3}
.exs{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:40px 32px;border-top:1px solid var(--rule);padding:28px 0 40px}
.ex{min-width:0;scroll-margin-top:16px}
.ex:target .exvis .frame{border-color:var(--accent);box-shadow:0 0 0 1px var(--accent)}
.exvis{display:block}
.extxt{margin-top:14px;min-width:0}
.exhead{display:flex;justify-content:space-between;align-items:flex-start;gap:16px}
.exhead h2{font-size:var(--t-l);font-weight:800;line-height:1.35}
.extxt .muted{margin:6px 0 0;font-size:var(--t-s)}
.useP{margin-top:16px}
.ex .plist{grid-template-columns:repeat(4,minmax(0,1fr))}
.exs.decks{grid-template-columns:1fr;gap:0;padding-top:0}
.exs.decks .ex{display:grid;grid-template-columns:minmax(0,1.1fr) minmax(0,1fr);gap:16px 32px;border-bottom:1px solid var(--rule);padding:32px 0}
.exs.decks .extxt{margin-top:0}
.exs.decks .useP,.exs.decks .sstrip{grid-column:1/-1;margin-top:0}
.exs.decks .ex .plist{grid-template-columns:repeat(8,minmax(0,1fr))}
.ss{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:12px}
.ss .cap{font-weight:400;font-size:var(--t-xs);color:var(--ink2);margin-top:6px}
.ss .cap b{font-weight:700;color:var(--ink);margin-right:2px}
.doc section{margin:28px 0 0}
.doc h2{font-size:var(--t-l);font-weight:800;border-top:1px solid var(--rule);padding-top:16px;margin-bottom:8px}
.doc p{max-width:960px}
.ord{margin:8px 0 0;padding-left:22px}
.steps>li{margin:18px 0 0}
.steps .cmd{margin:0;font-size:var(--t-m);font-weight:700}
.steps p{margin:4px 0}
.steps .k{margin:10px 0 6px}
.steps pre{max-height:520px;font-size:12.5px}
pre code{display:block;white-space:pre-wrap;word-break:normal;overflow-wrap:anywhere;tab-size:4}
.doc{padding-bottom:64px}

.foot{border-top:1px solid var(--rule)}
.footin{display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap;padding-top:18px;padding-bottom:28px;font-size:var(--t-xs);color:var(--ink3)}
.fl{display:flex;gap:16px;flex-wrap:wrap}

/* 차트 사전 */
.vgroup{margin-top:36px}
.vgroup .pgrid{margin-top:16px}
.sh small.ven{display:inline;margin-left:10px;font-size:var(--t-s);font-weight:600;color:var(--ink3);letter-spacing:0}
.ven{margin:2px 0 0;font-size:var(--t-xs);color:var(--ink3)}
.vcard.bare{border-top:1px solid var(--rule);padding-top:10px}
.vcard.bare h3{margin-top:0}
.disc{display:inline-block;border:1px solid var(--ink);border-radius:999px;padding:0 8px;color:var(--ink);font-size:var(--t-xs);font-weight:700;line-height:1.6}
.vrows{margin-top:8px}
.vl{margin:0;padding-left:18px}
.vl li+li{margin-top:4px}
.alt{display:inline-block;margin-left:10px;font-size:var(--t-s);color:var(--ink3)}
.alt a,.tlink{color:var(--accent);font-weight:600}
.vtags span{border:1px solid var(--rule);border-radius:999px;padding:2px 10px;font-size:var(--t-s);color:var(--ink2)}
.tbl.vtbl{margin-top:0}
.vpieces{margin-top:40px}
.vp{margin-top:16px}
.vend{height:64px}

@media (max-width:1100px){
  .rgrid,.egrid,.pgrid{grid-template-columns:repeat(3,minmax(0,1fr))}
  .qgrid{grid-template-columns:repeat(3,minmax(0,1fr))}
  .plist,.exs.decks .ex .plist{grid-template-columns:repeat(4,minmax(0,1fr))}
  .fgrid{grid-template-columns:repeat(2,minmax(0,1fr))}
}
@media (max-width:760px){
  .mosaic{height:auto;min-height:0;max-height:none;padding:10px 12px 14px;grid-template-columns:repeat(2,minmax(0,1fr));grid-template-rows:none;grid-auto-rows:150px;
    grid-template-areas:"t t" "a a" "a a" "f f" "b c" "d e" "g h" "j j" "l l" "k k" "i m"}
  .mt{padding:14px 16px}
  .mt h1{white-space:normal;font-size:20px}
  .ag{grid-template-columns:1fr;gap:20px}
  .topin{flex-wrap:wrap;gap:8px 12px;padding-bottom:0}
  .top nav{order:3;flex:0 0 100%;min-width:0;flex-wrap:nowrap;gap:12px;overflow-x:auto;white-space:nowrap;scrollbar-width:none;padding:0 0 6px}
  .top nav::-webkit-scrollbar{display:none}
  .top nav a{flex:none}
}
@media (max-width:1000px){
  :root{--gut:24px}
  .rhead,.cols,.item,.exs.decks .ex{grid-template-columns:1fr;gap:20px}
  .srow{grid-template-columns:1fr;gap:16px}
  .sr.has-ex{grid-template-columns:1fr}
  .exs{grid-template-columns:1fr}
  .ss{grid-template-columns:repeat(4,minmax(0,1fr))}
}
@media (max-width:640px){
  :root{--gut:16px;--t-xl:24px;--t-2xl:28px}
  .rgrid,.egrid,.pgrid,.rlist,.has-ex .rlist,.tl,.rt-ex{grid-template-columns:1fr 1fr}
  .qgrid,.plist,.ex .plist,.exs.decks .ex .plist,.ss{grid-template-columns:1fr 1fr}
  .frow{grid-template-columns:1fr}
  .rows .r,.kv{grid-template-columns:1fr;gap:2px}
  .one-big{font-size:var(--t-m)}
  .exhead{flex-direction:column;gap:8px}
  .fgrid{grid-template-columns:1fr}
  .ixf li{grid-template-columns:1fr}
}
@media (prefers-reduced-motion:reduce){html{scroll-behavior:auto}}
`;

// 복사됨은 누른 뒤에만 보이는 글이라 고정 문구 목록에 넣지 않음
const JS_STR = { copied: '복사됨', unit: t('개'), more: t('남음') };
const JS = `/* awesome-ai-infographics 카탈로그 동작: 언어, 맞춰 넣기, 지연 로드, 카드 재생, 거르기와 더 보기, 상세 테마·색 견본, 복사 */
(function(){
  var $=function(s,r){return (r||document).querySelector(s)};
  var $$=function(s,r){return Array.prototype.slice.call((r||document).querySelectorAll(s))};
  var store={get:function(k){try{return localStorage.getItem(k)}catch(e){return null}},set:function(k,v){try{localStorage.setItem(k,v)}catch(e){}}};
  var root=document.documentElement;
  var reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
  var isEn=function(){return root.dataset.lang==='en'};
  var addQ=function(u,q){return u+(u.indexOf('?')<0?'?':'&')+q};

  function drawLang(){$$('.lang').forEach(function(b){b.innerHTML=isEn()?'한 / <b>EN</b>':'<b>한</b> / EN'});$$('[data-ph-ko]').forEach(function(i){i.placeholder=isEn()?i.dataset.phEn:i.dataset.phKo});if(window.__count)window.__count()}
  $$('.lang').forEach(function(b){b.addEventListener('click',function(){
    var nx=isEn()?'ko':'en';root.dataset.lang=nx;root.lang=nx;store.set('av-lang',nx);
    try{var u=new URL(location.href);if(u.searchParams.has('lang')){u.searchParams.set('lang',nx);history.replaceState(null,'',u.toString())}}catch(e){}
    drawLang();
  })});
  drawLang();

  // 맞춰 넣기: .fit 안 iframe 을 960px 이상 폭으로 그리고 상자에 맞게 줄임
  function fit(box){var f=$('iframe',box);if(!f)return;var w=box.clientWidth,h=box.clientHeight;if(!w||!h)return;var W=Math.max(w,+box.dataset.min||960),s=w/W;f.style.width=W+'px';f.style.height=Math.ceil(h/s)+'px';f.style.transform=s<1?'scale('+s+')':''}
  var ro='ResizeObserver' in window?new ResizeObserver(function(es){es.forEach(function(e){fit(e.target)})}):null;
  function watch(box){box.classList.add('fit');fit(box);if(ro)ro.observe(box)}
  $$('.fit').forEach(function(b){if($('iframe',b))watch(b)});
  if(!ro)window.addEventListener('resize',function(){$$('.fit').forEach(fit)});
  var still=function(u){return reduce&&u.indexOf('static=1')<0?addQ(u,'static=1'):u};
  var lazy=$$('iframe[data-src]');
  if('IntersectionObserver' in window){
    var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){var f=e.target;f.src=still(f.dataset.src);f.removeAttribute('data-src');io.unobserve(f)}})},{rootMargin:'300px 0px'});
    lazy.forEach(function(f){io.observe(f)});
  }else lazy.forEach(function(f){f.src=still(f.dataset.src)});

  // 카드: 마우스를 올리거나 포커스하면 그 조각이 한 번 재생. 한 번에 1장
  var liveCard=null;
  function cardOn(c){
    if(reduce||liveCard===c)return;cardOff();
    var box=$('.media',c);if(!box)return;
    var f=document.createElement('iframe');f.src=c.dataset.live;f.title='';f.tabIndex=-1;f.setAttribute('aria-hidden','true');
    box.appendChild(f);liveCard=c;watch(box);
  }
  function cardOff(){if(!liveCard)return;var box=$('.media',liveCard),f=box&&$('iframe',box);if(f){if(ro)ro.unobserve(box);f.remove()}liveCard=null}
  $$('.card[data-live]').forEach(function(c){
    c.addEventListener('mouseenter',function(){cardOn(c)});
    c.addEventListener('mouseleave',function(){if(liveCard===c)cardOff()});
    c.addEventListener('focusin',function(){cardOn(c)});
    c.addEventListener('focusout',function(e){if(!c.contains(e.relatedTarget)&&liveCard===c)cardOff()});
  });

  var srcEl=$('#copy-src');var copy=srcEl?JSON.parse(srcEl.textContent):{};
  var live=$('#live'),rp=$('#replay');

  // 상세: 테마 전환. iframe 의 ?theme= 을 바꾸고 이 화면 주소에도 ?theme= 을 남김
  var thBtns=$$('.th[data-theme]');
  if(live&&thBtns.length){
    var base=live.dataset.base,cur=$('.themes').dataset.default,open=$('#openfile');
    var setTheme=function(th,keep){
      cur=th;thBtns.forEach(function(b){b.setAttribute('aria-pressed',b.dataset.theme===th?'true':'false')});
      var u=still(addQ(base,'theme='+encodeURIComponent(th)));live.src=u;if(open)open.href=u;
      if(!keep){try{var x=new URL(location.href);x.searchParams.set('theme',th);history.replaceState(null,'',x.toString())}catch(e){}}
    };
    thBtns.forEach(function(b){b.addEventListener('click',function(){setTheme(b.dataset.theme)})});
    var want=new URLSearchParams(location.search).get('theme');
    if(want&&thBtns.some(function(b){return b.dataset.theme===want}))setTheme(want,true);else if(reduce)live.src=still(base);
    if(rp)rp.addEventListener('click',function(){var s=live.src;live.src='about:blank';setTimeout(function(){live.src=s},30)});
  }else if(live){
    // 테마를 안 받는 조각: 강조색·바탕 견본(조각 HTML 에 :root 덮어쓰기 style 을 붙인 srcdoc)
    var b0=live.getAttribute('src'),tok={accent:'',mode:''},tokcss=$('#tokcss'),tokOrig=tokcss?tokcss.innerHTML:'';
    if(reduce)live.src=still(b0);
    var css=function(){var v=[];if(tok.accent)v.push('--accent:'+tok.accent);if(tok.mode&&copy.modes)v=v.concat(copy.modes[tok.mode]);return v.length?':root{'+v.join(';')+'}':''};
    var show=function(){
      var c=css();
      if(tokcss){if(c)tokcss.textContent=c;else tokcss.innerHTML=tokOrig}
      if(c&&copy.html){var st='<style>'+c+'</style>';var h=copy.html;var k=h.lastIndexOf('</head>');var nf=live.cloneNode(false);nf.removeAttribute('src');nf.srcdoc=k>=0?h.slice(0,k)+st+h.slice(k):h+st;live.replaceWith(nf);live=nf}
      else{live.removeAttribute('srcdoc');live.src='about:blank';setTimeout(function(){live.src=still(b0)},30)}
    };
    $$('.sw').forEach(function(b){b.addEventListener('click',function(){
      var k=b.hasAttribute('data-accent')?'accent':'mode';tok[k]=b.getAttribute(k==='accent'?'data-accent':'data-mode');
      $$('.sw[data-'+k+']').forEach(function(x){x.setAttribute('aria-pressed',x===b?'true':'false')});
      show();
    })});
    if(rp)rp.addEventListener('click',function(){if(live.hasAttribute('srcdoc')){var d=live.srcdoc;live.srcdoc='';setTimeout(function(){live.srcdoc=d},30)}else{live.src='about:blank';setTimeout(function(){live.src=still(b0)},30)}});
  }

  // 복사
  $$('.copy').forEach(function(b){b.addEventListener('click',function(){
    var v=copy[b.dataset.copy];if(v&&typeof v==='object')v=isEn()?v.en:v.ko;v=v||'';
    var done=function(){b.classList.add('ok');var old=b.innerHTML;b.innerHTML=isEn()?'Copied':${JSON.stringify(JS_STR.copied)};setTimeout(function(){b.innerHTML=old;b.classList.remove('ok')},1200)};
    if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(v).then(done,function(){fallback(v);done()});else{fallback(v);done()}
  })});
  function fallback(t){var ta=document.createElement('textarea');ta.value=t;ta.setAttribute('readonly','');ta.style.position='fixed';ta.style.opacity='0';document.body.appendChild(ta);ta.select();try{document.execCommand('copy')}catch(e){}ta.remove()}

  // 조각 격자: 형태, 질문, 종류, 만든 꼴, 낱말로 거르고 24개씩 보임
  var cards=$('#cards');
  if(cards){
    var items=$$('.card',cards),moreB=$('#morebtn'),moreC=$('#morecnt');
    var STEP=24,lim=STEP,st={form:'',ans:'',fam:'',trk:'',q:''};
    var norm=function(s){return (s||'').toLowerCase().replace(/\\s+/g,'')};
    var fromHash=function(){var h=new URLSearchParams(location.hash.slice(1));Object.keys(st).forEach(function(k){st[k]=h.get(k)||''})};
    var toHash=function(){var h=new URLSearchParams();Object.keys(st).forEach(function(k){if(st[k])h.set(k,st[k])});var s=h.toString();history.replaceState(null,'',s?'#'+s:location.pathname+location.search)};
    var n=0;
    window.__count=function(){$('#cnt').textContent=isEn()?n+' pieces':n+${JSON.stringify(JS_STR.unit)}};
    function apply(){
      var q=norm(st.q);n=0;
      items.forEach(function(c){
        var ok=(!st.form||c.dataset.form===st.form)&&(!st.fam||c.dataset.fam===st.fam)&&(!st.trk||c.dataset.trk===st.trk)&&(!st.ans||c.dataset.ans.split('|').indexOf(st.ans)>=0)&&(!q||norm(c.dataset.q).indexOf(q)>=0);
        if(ok)n++;c.hidden=!ok||n>lim;
      });
      $$('.chip[data-k]').forEach(function(b){b.setAttribute('aria-pressed',st[b.dataset.k]===b.dataset.v?'true':'false')});
      $('#none').hidden=n>0;$('#q').value=st.q;
      $('#clear').hidden=!(st.form||st.fam||st.ans||st.trk||st.q);
      var left=n-lim;moreB.hidden=left<=0;if(left>0)moreC.textContent=isEn()?left+' left':left+${JSON.stringify(JS_STR.unit + ' ' + JS_STR.more)};
      window.__count();
    }
    var reset=function(){lim=STEP;toHash();apply()};
    $$('.chip[data-k]').forEach(function(b){b.addEventListener('click',function(){var k=b.dataset.k;st[k]=st[k]===b.dataset.v?'':b.dataset.v;reset()})});
    $('#q').addEventListener('input',function(e){st.q=e.target.value;reset()});
    $('#clear').addEventListener('click',function(){st={form:'',ans:'',fam:'',trk:'',q:''};reset();$('#q').focus()});
    moreB.addEventListener('click',function(){lim+=STEP;apply()});
    window.addEventListener('hashchange',function(){fromHash();lim=STEP;apply()});
    document.addEventListener('keydown',function(e){if(e.key==='/'&&document.activeElement!==$('#q')&&!/INPUT|TEXTAREA/.test((document.activeElement||{}).tagName||'')){e.preventDefault();$('#q').focus()}});
    fromHash();apply();
  }

  // 사전 목록: 이름·다른 이름으로 거름. 조각 격자와 같은 맞춤(공백 빼고 소문자)
  var vc=$('#vcards');
  if(vc){
    var vi=$$('.vcard',vc),vg=$$('.vgroup',vc),vq=$('#vq'),vn=0;
    var vnorm=function(s){return (s||'').toLowerCase().replace(/\s+/g,'')};
    window.__count=function(){$('#vcnt').textContent=isEn()?vn+' types':vn+${JSON.stringify(JS_STR.unit)}};
    var vapply=function(){
      var q=vnorm(vq.value);vn=0;
      vi.forEach(function(c){var ok=!q||vnorm(c.dataset.q).indexOf(q)>=0;c.hidden=!ok;if(ok)vn++});
      vg.forEach(function(g){g.hidden=!$$('.vcard',g).some(function(c){return !c.hidden})});
      $('#vnone').hidden=vn>0;window.__count();
    };
    var vhash=function(){vq.value=new URLSearchParams(location.hash.slice(1)).get('q')||'';vapply()};
    vq.addEventListener('input',function(){var v=vq.value;history.replaceState(null,'',v?'#q='+encodeURIComponent(v):location.pathname+location.search);vapply()});
    window.addEventListener('hashchange',function(){if(/^#q=/.test(location.hash))vhash()});
    document.addEventListener('keydown',function(e){if(e.key==='/'&&document.activeElement!==vq&&!/INPUT|TEXTAREA/.test((document.activeElement||{}).tagName||'')){e.preventDefault();vq.focus()}});
    if(/^#q=/.test(location.hash))vhash();else vapply();
  }
})();
`;

// ---------- 쓰기 ----------
if (path.basename(OUT) !== 'site') { console.error(`출력 폴더 이름은 site 여야 함: ${OUT}`); process.exit(1); }
fs.rmSync(OUT, { recursive: true, force: true });
for (const d of ['assets', 'piece', 'route', 'vocab']) fs.mkdirSync(path.join(OUT, d), { recursive: true });
const written = [];
const write = (rel, s) => { fs.writeFileSync(path.join(OUT, rel), s); written.push(rel); };
write('index.html', buildIndex());
for (const r of routes) write(`route/${r.slug}.html`, buildRoute(r));
write('pieces.html', buildPieces());
for (const p of pieces) if (p.slug) write(`piece/${p.slug}.html`, buildPiece(p));
write('recipes.html', buildRecipes());
write('layouts.html', buildLayouts());
write('examples.html', buildExamples());
write('for-agents.html', buildAgents());
write('vocab.html', buildVocab());
for (const x of vTypes) write(`vocab/${x.id}.html`, buildVocabType(x));
write('assets/site.css', CSS);
write('assets/app.js', JS);
for (const e of examples) {
  const sl = slidesOfExample[e.slug];
  if (sl && sl.length) console.log(`장 그림 ${e.slug}: ${sl.map(s => `${s.n}=${s.type || '?'}`).join(' ')}`);
}
if (COPY_OUT) { fs.mkdirSync(path.dirname(COPY_OUT), { recursive: true }); fs.writeFileSync(COPY_OUT, [...COPY].join('\n') + '\n'); }
const nHtml = written.filter(f => f.endsWith('.html')).length;
console.log(`site 생성: ${OUT} · html ${nHtml}개(루트 ${routes.length}, 조각 ${pieces.length}, 조합 ${recipes.length}, 배치 ${layouts.length}, 예시 ${examples.length}, 사전 ${1 + vTypes.length})`);
