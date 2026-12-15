#!/usr/bin/env node
/**
 * find.mjs: 덱을 만드는 에이전트용 찾기. 의존성 없음. 색인(index/*.json)과 routes/ 를 읽음.
 * 색인이 없거나 낡았으면 먼저 `node scripts/build.mjs`.
 *
 *   node scripts/find.mjs --routes                       루트 목록
 *   node scripts/find.mjs --route <slug>                 장 순서, 장마다 조합·조각 후보, 권장 테마, 예시
 *   node scripts/find.mjs --slide <slug>                 그 장 유형의 조합과 조각
 *   node scripts/find.mjs --question 추이 --shape time-series --family chart --track base --text 목표 --limit 10
 *                                                        조각 조회(함께 쓰면 교집합, 기본 limit 20)
 *   node scripts/find.mjs --piece <slug>                 조각 1개 요약(dataShape, 끼우는 주소 꼴, 쓰인 조합·예시)
 *   node scripts/find.mjs --type 폭포                     사전 종류(id, 한국어·영어 이름, 별칭)로 조각 조회. 대표 종류 먼저, 부 종류 다음
 *   node scripts/find.mjs --types                         사전 종류 목록(id, ko, 대표 조각 수)
 *   종류 이름 맞추기는 띄어쓰기·대소문자·꼬리(차트/그래프/도/다이어그램/chart/graph/diagram)를 흡수함. --text 도 종류 이름·별칭을 봄
 *   search({type, text, question, shape, family, track}) 를 내보냄(test-search.mjs 가 씀)
 *   --json 을 붙이면 JSON 으로 출력. --root <dir> 로 레포 위치를 바꿈
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));

const USAGE = `쓰는 법: node scripts/find.mjs <명령> [--json]
  --routes                     루트(장표 용도) 목록
  --route <slug>               루트의 장 순서와 장마다 조합·조각 후보, 권장 테마, 예시
  --slide <slug>               장 유형 1개의 조합과 조각
  --question <값> --shape <값> --family <값> --track <값> --text <낱말> [--limit n]
                               조각 조회. 여럿 주면 교집합. 기본 limit 20. --text 는 종류 이름·별칭도 봄
  --piece <slug>               조각 1개 요약: dataShape, 끼우는 주소 꼴, 쓰인 조합·예시
  --type <이름>                사전 종류(id, 한국어·영어 이름, 별칭)로 조각 조회. 대표 먼저, 부 종류 다음
                               다른 조회 칸과 함께 쓰면 교집합
  --types                      사전 종류 목록: id, ko, 대표 조각 수
  --json                       JSON 출력
처음이면: node scripts/find.mjs --routes → --route <slug> → --piece <slug>`;

// ---------- 인자 ----------
const argv = process.argv.slice(2);
const flags = {};
for (let i = 0; i < argv.length; i++) {
  const a = argv[i];
  if (!a.startsWith('--')) continue;
  const key = a.slice(2);
  const next = argv[i + 1];
  if (next !== undefined && !next.startsWith('--')) {
    flags[key] = next;
    i++;
  } else flags[key] = true;
}
const ROOT = typeof flags.root === 'string' ? path.resolve(flags.root) : path.resolve(HERE, '..');
const JSON_OUT = flags.json === true;

function fail(msg) {
  console.error(msg);
  process.exit(1);
}

function readJson(rel, required = true) {
  const p = path.join(ROOT, rel);
  if (!existsSync(p)) {
    if (required) fail(`${rel} 없음. 먼저 node scripts/build.mjs 를 돌림`);
    return null;
  }
  return JSON.parse(readFileSync(p, 'utf8'));
}

// ---------- 데이터 ----------
let _cache = null;
function data() {
  if (_cache) return _cache;
  const pieces = readJson('index/pieces.json');
  const recipes = readJson('index/recipes.json');
  const examples = readJson('index/examples.json');
  const layouts = readJson('index/layouts.json', false) ?? [];
  // routes 는 생성물 폴더가 정본(색인보다 새로울 수 있음). 없으면 색인 사본
  let routes = [];
  const rdir = path.join(ROOT, 'routes');
  if (existsSync(rdir)) {
    for (const s of readdirSync(rdir).sort()) {
      const p = path.join(rdir, s, 'route.json');
      if (existsSync(p)) routes.push(JSON.parse(readFileSync(p, 'utf8')));
    }
  }
  if (!routes.length) routes = readJson('index/routes.json', false) ?? [];
  const onto = readJson('ontology.json', false);
  const vocab = readJson('vocab/vocab.json', false);
  _cache = {
    vocab,
    typeBy: new Map((vocab?.types ?? []).map((t) => [t.id, t])),
    pieces,
    recipes,
    examples,
    layouts,
    routes,
    onto,
    pieceBy: new Map(pieces.map((p) => [p.slug, p])),
    recipeBy: new Map(recipes.map((r) => [r.slug, r])),
    exampleBy: new Map(examples.map((e) => [e.slug, e])),
  };
  return _cache;
}

/** answers ∪ question("a/b", "a,b", 배열) */
function questions(p) {
  const out = [];
  const add = (v) => {
    if (typeof v !== 'string') return;
    for (const s of v.split(/[\/,]/)) {
      const t = s.trim();
      if (t && !out.includes(t)) out.push(t);
    }
  };
  for (const a of p.answers ?? []) add(a);
  if (Array.isArray(p.question)) p.question.forEach(add);
  else add(p.question);
  return out;
}

/** ontology 테마 이름(b-fintech) → kit/themes 파일 */
function themeFile(t) {
  const name = String(t).replace(/^[a-z]-/, '');
  const rel = `kit/themes/${name}.css`;
  return existsSync(path.join(ROOT, rel)) ? rel : null;
}

function pieceBrief(p) {
  return {
    slug: p.slug,
    ko: p.ko,
    family: p.family,
    kind: p.kind,
    type: p.type ?? null,
    typeKo: p.typeKo ?? null,
    subtypes: p.subtypes ?? [],
    question: questions(p),
    shape: p.shape ?? null,
    track: p.track ?? null,
    oneLiner: p.oneLiner,
  };
}

function recipeBrief(slug) {
  const r = data().recipeBy.get(slug);
  if (!r) return { slug, ko: null, layout: null, pieces: [], note: '색인에 없음(만드는 중이거나 validate FAIL)' };
  return { slug, ko: r.ko, says: r.says, layout: r.layout, pieces: (r.steps ?? []).map((s) => s.piece) };
}

function pieceLine(slug) {
  const p = data().pieceBy.get(slug);
  if (!p) return `${slug} (색인에 없음)`;
  return `${slug} (${p.ko}${p.track === 'legacy' ? ', legacy' : ''})`;
}

function out(obj, lines) {
  if (JSON_OUT) console.log(JSON.stringify(obj, null, 2));
  else console.log(lines.join('\n'));
}

// ---------- 명령 ----------
function cmdRoutes() {
  const { routes } = data();
  const obj = routes.map((r) => ({
    slug: r.slug,
    ko: r.ko,
    reader: r.reader,
    themes: r.themes,
    slides: r.slides.map((s) => s.slide),
    examples: r.examples,
  }));
  const lines = [`루트 ${routes.length}개. 다음: --route <slug>`];
  for (const r of obj) {
    lines.push(`${r.slug.padEnd(12)} ${r.ko} | 독자: ${r.reader}`);
    lines.push(`${' '.repeat(13)}장: ${r.slides.join(' → ')}${r.examples.length ? ` | 예시: ${r.examples.join(', ')}` : ''}`);
  }
  out(obj, lines);
}

function cmdRoute(slug) {
  const { routes, exampleBy } = data();
  const r = routes.find((x) => x.slug === slug);
  if (!r) fail(`루트 없음: ${slug}. 있는 루트: ${routes.map((x) => x.slug).join(', ')}`);
  const obj = {
    ...r,
    themes: r.themes.map((t) => ({ theme: t, file: themeFile(t) })),
    slides: r.slides.map((s) => ({ ...s, recipes: s.recipes.map(recipeBrief) })),
    examples: r.examples.map((e) => ({ slug: e, ko: exampleBy.get(e)?.ko ?? null, html: `examples/${e}/index.html` })),
  };
  const lines = [];
  lines.push(`${r.slug}: ${r.ko}`);
  lines.push(`독자: ${r.reader}`);
  lines.push(`권장 테마: ${obj.themes.map((t) => (t.file ? `${t.theme}(${t.file})` : `${t.theme}(kit 파일 없음)`)).join(', ')}`);
  lines.push(`예시: ${obj.examples.map((e) => `${e.slug} ${e.html}`).join(', ') || '없음'}`);
  obj.slides.forEach((s, i) => {
    lines.push('');
    lines.push(`${i + 1}. ${s.slide}: ${s.ko ?? ''}`);
    lines.push(`   추천 배치 ${s.layouts?.join(', ') || '없음'}`);
    if (s.recipes.length) {
      for (const rc of s.recipes) {
        lines.push(`   조합 ${rc.slug}${rc.ko ? ` (${rc.ko}, 배치 ${rc.layout}, 조각 ${rc.pieces.join('+')})` : ` (${rc.note})`}`);
      }
    } else lines.push('   조합 없음: 아래 조각으로 직접 짬');
    lines.push(`   조각 ${s.pieces.join(', ') || '-'}`);
    if (s.examples?.length) lines.push(`   예시 ${s.examples.map((e) => e.href).join(', ')}`);
  });
  lines.push('');
  lines.push('다음: --piece <slug> 로 데이터 꼴과 끼우는 주소 확인');
  out(obj, lines);
}

function cmdSlide(slug) {
  const { routes, onto, recipes } = data();
  const ko = onto?.axes?.slide?.values?.[slug] ?? null;
  const hits = [];
  for (const r of routes) {
    r.slides.forEach((s, i) => {
      if (s.slide === slug) hits.push({ route: r.slug, order: i + 1, s });
    });
  }
  if (!hits.length && !ko) {
    const all = onto ? Object.keys(onto.axes?.slide?.values ?? {}) : [];
    fail(`장 유형 없음: ${slug}. 있는 값: ${all.join(', ')}`);
  }
  const recipeSlugs = [];
  const pieceSlugs = [];
  for (const h of hits) {
    for (const x of h.s.recipes) if (!recipeSlugs.includes(x)) recipeSlugs.push(x);
    for (const x of h.s.pieces) if (!pieceSlugs.includes(x)) pieceSlugs.push(x);
  }
  // 루트에 안 걸린 조합이라도 recipe.json slides 에 이 장이 있으면 더함
  for (const r of recipes) if (Array.isArray(r.slides) && r.slides.includes(slug) && !recipeSlugs.includes(r.slug)) recipeSlugs.push(r.slug);
  const obj = {
    slide: slug,
    ko,
    routes: hits.map((h) => ({ route: h.route, order: h.order })),
    recipes: recipeSlugs.map(recipeBrief),
    pieces: pieceSlugs.map((x) => (data().pieceBy.get(x) ? pieceBrief(data().pieceBy.get(x)) : { slug: x })),
  };
  const lines = [`${slug}: ${ko ?? ''}`];
  lines.push(`쓰는 루트: ${obj.routes.map((h) => `${h.route}(${h.order}번째)`).join(', ') || '없음'}`);
  if (obj.recipes.length) {
    for (const rc of obj.recipes) lines.push(`조합 ${rc.slug}${rc.ko ? ` (${rc.ko}, 배치 ${rc.layout}, 조각 ${rc.pieces.join('+')})` : ` (${rc.note})`}`);
  } else lines.push('조합 없음: 아래 조각으로 직접 짬');
  for (const p of obj.pieces) lines.push(`조각 ${p.slug.padEnd(30)} ${p.ko ?? ''} | ${p.family ?? ''}/${p.shape ?? '-'} | ${(p.question ?? []).join('/')}${p.track === 'legacy' ? ' | legacy' : ''}`);
  out(obj, lines);
}

// ---------- 종류 이름 맞추기 ----------
const TAIL = /(?:다이어그램|diagrams?|charts?|graphs?|plots?|visuals?|시각적개체|시각화|차트|그래프|도)$/;
/**
 * 띄어쓰기·대소문자·기호를 지우고, 끝 「지도」는 「맵」으로 맞추고, 꼬리(차트/그래프/도/다이어그램/시각적 개체…)를 뗀 뒤
 * 끝 「형」(엑셀식 「막대형」)을 뗌. 꼬리를 떼면 1자만 남는 이름(선 차트, 원 그래프)은 꼬리를 「#」 하나로 바꿔 같은 꼬리끼리 맞게 함
 */
export function normName(v) {
  let s = String(v ?? '')
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[\s\-_·・/(),.'"’‘“”:;!?]+/g, '')
    .replace(/지도$/, '맵');
  const cut = s.replace(TAIL, '');
  if (cut !== s) s = cut.length >= 2 ? cut : `${cut}#`;
  const cut2 = s.replace(/형$/, '');
  if (cut2.length >= 2) s = cut2;
  return s;
}

/** 종류 1개의 이름 목록: id, ko, en, aliases_ko, aliases_en */
function typeNames(t) {
  return [t.id, t.ko, t.en, ...(t.aliases_ko ?? []), ...(t.aliases_en ?? [])].filter((x) => typeof x === 'string' && x);
}

let _nameIndex = null;
/** 정규화한 이름 → 종류 id 집합 */
function nameIndex() {
  if (_nameIndex) return _nameIndex;
  _nameIndex = new Map();
  for (const t of data().vocab?.types ?? []) {
    for (const n of typeNames(t)) {
      const k = normName(n);
      if (!k) continue;
      if (!_nameIndex.has(k)) _nameIndex.set(k, new Set());
      _nameIndex.get(k).add(t.id);
    }
  }
  return _nameIndex;
}

/**
 * 낱말 → 맞는 종류 id 목록. 사전 순서.
 * 1) 정규화한 이름이 같은 종류. 2) 없으면 낱말이 어떤 이름(2자 이상)으로 끝나는 종류 중 가장 긴 이름
 *    (「가로 조직도」→ 조직도, 「100% 누적 영역 차트」→ 누적 영역. 한국어·영어 모두 머리말이 끝에 옴)
 */
export function resolveTypes(q) {
  const key = normName(q);
  const idx = nameIndex();
  let hit = idx.get(key);
  if (!hit && key.length >= 3) {
    let best = 0;
    for (const [k, ids] of idx) {
      if (k.length < 2 || k.length >= key.length || !key.endsWith(k)) continue;
      if (k.length > best) {
        best = k.length;
        hit = new Set(ids);
      } else if (k.length === best) for (const id of ids) hit.add(id);
    }
  }
  if (!hit) return [];
  return (data().vocab?.types ?? []).map((t) => t.id).filter((id) => hit.has(id));
}

/**
 * 조각 조회. f = {type, text, question, shape, family, track}. 여럿이면 교집합.
 * 돌려줌 {types: 맞은 종류 id, list: 정렬된 조각}. 순서: 종류 대표 → 종류 부 → 글자만 맞음, 각 안에서 legacy 뒤, slug 순
 */
export function search(f) {
  const { pieces } = data();
  let list = pieces;
  const rank = new Map();
  if (f.question) list = list.filter((p) => questions(p).includes(f.question));
  if (f.shape) list = list.filter((p) => p.shape === f.shape);
  if (f.family) list = list.filter((p) => p.family === f.family);
  if (f.track) list = list.filter((p) => p.track === f.track);
  let types = [];
  const byType = (ids) => {
    const set = new Set(ids);
    const r = new Map();
    for (const p of list) {
      if (set.has(p.type)) r.set(p.slug, 0);
      else if ((p.subtypes ?? []).some((x) => set.has(x))) r.set(p.slug, 1);
    }
    return r;
  };
  if (f.type) {
    types = resolveTypes(f.type);
    const r = byType(types);
    list = list.filter((p) => r.has(p.slug));
    for (const [k, v] of r) rank.set(k, v);
  }
  if (f.text) {
    const t = f.text.toLowerCase();
    const tn = t.replace(/\s+/g, '');
    const textTypes = resolveTypes(f.text);
    for (const id of textTypes) if (!types.includes(id)) types.push(id);
    const r = byType(textTypes);
    list = list.filter((p) => {
      if (r.has(p.slug)) {
        if (!rank.has(p.slug)) rank.set(p.slug, r.get(p.slug));
        return true;
      }
      const hit = [p.slug, p.ko, p.en, p.kind, p.form, p.typeKo, p.typeEn, p.oneLiner, p.useWhen, ...(p.aliases ?? [])].some(
        (v) => typeof v === 'string' && (v.toLowerCase().includes(t) || (tn && v.toLowerCase().replace(/\s+/g, '').includes(tn))),
      );
      if (hit && !rank.has(p.slug)) rank.set(p.slug, 2);
      return hit;
    });
  }
  list = [...list].sort(
    (a, b) =>
      (rank.get(a.slug) ?? 0) - (rank.get(b.slug) ?? 0) ||
      (a.track === 'legacy') - (b.track === 'legacy') ||
      (a.slug < b.slug ? -1 : 1),
  );
  return { types, list, rank };
}

const QUERY_KEYS = ['type', 'question', 'shape', 'family', 'track', 'text'];

function cmdQuery() {
  const f = {};
  for (const k of QUERY_KEYS) if (typeof flags[k] === 'string') f[k] = flags[k];
  const { types, list, rank } = search(f);
  const total = list.length;
  const limit = Number.parseInt(flags.limit, 10) > 0 ? Number.parseInt(flags.limit, 10) : 20;
  const match = ['type', 'subtype', 'text'];
  const shown = list.slice(0, limit).map((p) => ({ ...pieceBrief(p), match: match[rank.get(p.slug) ?? 2] ?? 'text' }));
  if (!f.text && !f.type) for (const p of shown) delete p.match;
  const { typeBy } = data();
  const typeInfo = types.map((id) => ({ id, ko: typeBy.get(id)?.ko ?? null, en: typeBy.get(id)?.en ?? null }));
  const obj = { filter: f, types: typeInfo, total, shown: shown.length, pieces: shown };
  const lines = [`조각 ${total}개 중 ${shown.length}개 (${Object.entries(f).map(([k, v]) => `${k}=${v}`).join(' ')})`];
  if (f.type || f.text) lines.push(`맞은 종류: ${typeInfo.map((t) => `${t.id}(${t.ko})`).join(', ') || '없음'}`);
  for (const p of shown) {
    const m = p.match === 'subtype' ? ' | 부 종류' : '';
    lines.push(`${p.slug.padEnd(30)} ${p.ko} | ${p.typeKo ?? '-'}${m} | ${p.family}/${p.shape ?? '-'} | ${p.question.join('/')}${p.track === 'legacy' ? ' | legacy' : ''}`);
  }
  if (total > shown.length) lines.push(`... ${total - shown.length}개 더. --limit 로 늘림`);
  if (f.type && !types.length) lines.push(`종류 이름 없음: ${f.type}. 목록은 --types`);
  out(obj, lines);
}

function cmdTypes() {
  const { vocab, pieces } = data();
  if (!vocab) fail('vocab/vocab.json 없음. 먼저 node scripts/build-vocab.mjs');
  const rep = new Map();
  const sub = new Map();
  for (const p of pieces) {
    if (p.type) rep.set(p.type, (rep.get(p.type) ?? 0) + 1);
    for (const x of p.subtypes ?? []) sub.set(x, (sub.get(x) ?? 0) + 1);
  }
  const obj = vocab.types.map((t) => ({
    id: t.id,
    ko: t.ko,
    en: t.en,
    group: t.group,
    pieces: rep.get(t.id) ?? 0,
    subPieces: sub.get(t.id) ?? 0,
  }));
  const empty = obj.filter((t) => t.pieces === 0).length;
  const lines = [`종류 ${obj.length}개(대표 조각 0개 ${empty}). 다음: --type <id 나 이름>`];
  for (const t of obj) lines.push(`${t.id.padEnd(28)} ${t.ko} | ${t.en} | ${t.group} | 대표 ${t.pieces}${t.subPieces ? ` 부 ${t.subPieces}` : ''}`);
  out(obj, lines);
}

/** 조각 index.html 의 데이터 블록 최상위 키 */
function dataKeys(slug) {
  const p = path.join(ROOT, 'pieces', slug, 'index.html');
  if (!existsSync(p)) return null;
  const html = readFileSync(p, 'utf8');
  const re = /<script\b([^>]*)>([\s\S]*?)<\/script>/gi;
  let m;
  while ((m = re.exec(html))) {
    if (/application\/json/i.test(m[1]) && /\bid\s*=\s*["']data["']/i.test(m[1])) {
      try {
        const v = JSON.parse(m[2]);
        return v && typeof v === 'object' && !Array.isArray(v) ? Object.keys(v) : null;
      } catch {
        return null;
      }
    }
  }
  return null;
}

/** 조각 <html data-themes="..."> 값. 없으면 [] */
function pieceThemes(slug) {
  const p = path.join(ROOT, 'pieces', slug, 'index.html');
  if (!existsSync(p)) return [];
  const m = /<html\b[^>]*\bdata-themes\s*=\s*["']([^"']*)["']/i.exec(readFileSync(p, 'utf8'));
  return m ? m[1].split(/\s+/).filter(Boolean) : [];
}

function cmdPiece(slug) {
  const { pieceBy, recipes, examples, routes } = data();
  const p = pieceBy.get(slug);
  if (!p) {
    const near = [...pieceBy.keys()].filter((k) => k.includes(slug) || slug.includes(k)).slice(0, 8);
    fail(`조각 없음: ${slug}${near.length ? `. 비슷한 것: ${near.join(', ')}` : ''}`);
  }
  const usedIn = [];
  for (const r of recipes) {
    for (const s of r.steps ?? []) if (s.piece === slug) usedIn.push({ recipe: r.slug, slot: s.slot, as: 'step' });
    for (const [slot, list] of Object.entries(r.alternates ?? {})) if (Array.isArray(list) && list.includes(slug)) usedIn.push({ recipe: r.slug, slot, as: 'alternate' });
  }
  const inExamples = examples.filter((e) => (e.uses?.pieces ?? []).includes(slug)).map((e) => e.slug);
  const inRoutes = [];
  for (const r of routes) for (const s of r.slides) if (s.pieces.includes(slug)) inRoutes.push(`${r.slug}/${s.slide}`);
  const keys = dataKeys(slug);
  const themes = pieceThemes(slug);
  const themePart = themes.length ? `&theme=<${themes.join('|')}>` : '';
  const embed = `pieces/${slug}/index.html?embed=1&bare=1&static=1${themePart}#data=<encodeURIComponent(JSON)>`;
  const obj = {
    ...pieceBrief(p),
    dataShape: p.dataShape,
    dataKeys: keys,
    useWhen: p.useWhen,
    avoid: p.avoid,
    expression: p.expression,
    aliases: p.aliases ?? [],
    embed,
    themes,
    embedNote: '#data= 객체는 데이터 블록에 얕게 덮어씀(같은 키 통째 교체). tokens 키로 색 덮어쓰기. bare=1 은 제목·각주 숨김',
    files: { html: `pieces/${slug}/index.html`, meta: `pieces/${slug}/meta.json`, thumb: p.files?.thumb ?? null },
    recipes: usedIn,
    examples: inExamples,
    routeSlides: inRoutes,
  };
  const lines = [];
  lines.push(`${slug}: ${p.ko}`);
  lines.push(`종류 ${p.typeKo ?? '-'}(${p.type ?? '-'})${(p.subtypes ?? []).length ? ` 부 종류 ${p.subtypes.join(', ')}` : ''}`);
  lines.push(`갈래 ${p.family} | 형태 ${p.form ?? p.kind} | 질문 ${obj.question.join('/')} | 데이터 꼴 ${p.shape ?? '-'} | track ${p.track ?? '-'}`);
  lines.push(`한 줄: ${p.oneLiner}`);
  lines.push(`쓸 때: ${p.useWhen}`);
  lines.push(`피할 때: ${p.avoid}`);
  lines.push(`dataShape: ${p.dataShape}`);
  if (keys) lines.push(`데이터 블록 키: ${keys.join(', ')}`);
  lines.push(`끼우는 주소: ${embed}`);
  lines.push(`  ${obj.embedNote}${themes.length ? '' : '. 이 조각은 data-themes 가 없어 theme= 를 안 받음'}`);
  lines.push(`파일: ${obj.files.html}${obj.files.thumb ? `, ${obj.files.thumb}` : ''}`);
  lines.push(`쓰인 조합: ${usedIn.map((u) => `${u.recipe}(${u.slot}${u.as === 'alternate' ? ', 대안' : ''})`).join(', ') || '없음'}`);
  lines.push(`쓰인 예시: ${inExamples.join(', ') || '없음'}`);
  lines.push(`후보로 걸린 장: ${inRoutes.join(', ') || '없음'}`);
  out(obj, lines);
}

// ---------- 분기 ----------
function main() {
  if (flags.routes) cmdRoutes();
  else if (flags.types) cmdTypes();
  else if (typeof flags.route === 'string') cmdRoute(flags.route);
  else if (typeof flags.slide === 'string') cmdSlide(flags.slide);
  else if (typeof flags.piece === 'string') cmdPiece(flags.piece);
  else if (QUERY_KEYS.some((k) => typeof flags[k] === 'string')) cmdQuery();
  else console.log(USAGE);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
