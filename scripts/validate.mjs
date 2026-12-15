#!/usr/bin/env node
/**
 * validate.mjs: SPEC.md 규격 검사.
 *   node scripts/validate.mjs [--root <dir>] [--json]
 * 품목마다 PASS/FAIL 한 줄, 끝줄 `VALIDATE PASS n` 또는 `VALIDATE FAIL 실패수/전체수`. 실패가 있으면 종료 코드 1.
 * build.mjs가 validateAll()을 가져다 씀.
 * routes/<slug>/route.json 도 검사함(validateRoutes, 결과 줄은 routes/<slug>). recipe.json 의 선택 칸 slides·routes·theme·alternates 는 있으면 꼴을 검사.
 */
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

// 종류 폴더 → 메타 파일 이름
export const KINDS = {
  pieces: 'meta.json',
  layouts: 'layout.json',
  recipes: 'recipe.json',
  examples: 'example.json',
};

// SPEC.md 「meta.json」 절의 값 (규격이 바뀌면 여기도 같이 바꿈)
export const FAMILIES = ['chart', 'infographic', 'motion', 'scene'];
export const ANSWERS = [
  '비교', '순위', '편차', '추이', '구성', '분포', '관계', '흐름', '연결', '위계', '공간', '일정', '과정·구조', '개념 비교', '단일 수치',
];
export const PIECE_KEYS = [
  'slug', 'family', 'kind', 'ko', 'en', 'oneLiner', 'answers', 'expression', 'dataShape',
  'useWhen', 'avoid', 'motion', 'origin', 'license', 'credits',
];
export const TOKENS = ['--bg', '--ink', '--muted', '--accent', '--font'];

export function parseRoot(argv) {
  const i = argv.indexOf('--root');
  if (i >= 0) {
    if (!argv[i + 1]) throw new Error('--root needs a path');
    return path.resolve(argv[i + 1]);
  }
  return REPO_ROOT;
}

/** root 아래 종류별 품목 폴더 목록. [{kind, slug, dir}] slug 순. */
export function listItems(root) {
  const items = [];
  for (const kind of Object.keys(KINDS)) {
    const base = path.join(root, kind);
    if (!existsSync(base)) continue;
    for (const slug of readdirSync(base).sort()) {
      if (slug.startsWith('.') || slug.startsWith('_')) continue;
      const dir = path.join(base, slug);
      if (!statSync(dir).isDirectory()) continue;
      items.push({ kind, slug, dir });
    }
  }
  return items;
}

const EXT = String.raw`(?:https?:|//)`;

/** 외부 요청 흔적. 글자로만 보이는 주소, SVG xmlns, <a href>는 걸리지 않음. */
export function externalRefs(html) {
  const hits = [];
  // 태그 속성: <a> 말고 모든 태그의 src·href·xlink:href·srcset·poster·action·data
  const tagRe = /<([a-zA-Z][\w:-]*)\b([^>]*)>/g;
  let m;
  while ((m = tagRe.exec(html))) {
    const tag = m[1].toLowerCase();
    if (tag === 'a') continue;
    const attrRe = new RegExp(String.raw`(?:^|\s)(src|href|xlink:href|srcset|poster|action|data)\s*=\s*["']?\s*${EXT}`, 'gi');
    let a;
    while ((a = attrRe.exec(m[2]))) hits.push(`<${tag} ${a[1]}>`);
  }
  const patterns = [
    [new RegExp(String.raw`url\(\s*["']?\s*${EXT}`, 'gi'), 'url()'],
    [new RegExp(String.raw`@import\s+(?:url\()?\s*["']?\s*${EXT}`, 'gi'), '@import'],
    [new RegExp(String.raw`\bfetch\s*\(\s*["'\x60]\s*${EXT}`, 'g'), 'fetch()'],
    [new RegExp(String.raw`\bimport\s*\(?\s*["'\x60]\s*${EXT}`, 'g'), 'import'],
    [new RegExp(String.raw`\bfrom\s+["'\x60]\s*${EXT}`, 'g'), 'import from'],
    [new RegExp(String.raw`\.(?:src|href)\s*=\s*["'\x60]\s*${EXT}`, 'g'), '.src='],
    [new RegExp(String.raw`setAttribute\(\s*["'](?:src|href)["']\s*,\s*["'\x60]\s*${EXT}`, 'g'), 'setAttribute src'],
  ];
  for (const [re, label] of patterns) if (re.test(html)) hits.push(label);
  return [...new Set(hits)];
}

function dataBlock(html) {
  const re = /<script\b([^>]*)>([\s\S]*?)<\/script>/gi;
  let m;
  while ((m = re.exec(html))) {
    const attrs = m[1];
    if (/\btype\s*=\s*["']application\/json["']/i.test(attrs) && /\bid\s*=\s*["']data["']/i.test(attrs)) return m[2];
  }
  return null;
}

function checkHtml(html, errors) {
  const ext = externalRefs(html);
  if (ext.length) errors.push(`external request: ${ext.join(', ')}`);
  if (/Math\.random/.test(html)) errors.push('Math.random used');
  if (/Date\.now/.test(html)) errors.push('Date.now used');
}

function checkPieceMeta(meta, errors) {
  const missing = PIECE_KEYS.filter((k) => !(k in meta));
  if (missing.length) errors.push(`meta missing: ${missing.join(', ')}`);
  if ('family' in meta && !FAMILIES.includes(meta.family)) errors.push(`family not in ${FAMILIES.join('|')}: ${meta.family}`);
  if ('answers' in meta) {
    if (!Array.isArray(meta.answers) || meta.answers.length === 0) errors.push('answers must be a non-empty array');
    else {
      const bad = meta.answers.filter((a) => !ANSWERS.includes(a));
      if (bad.length) errors.push(`answers not in SPEC vocabulary: ${bad.join(', ')}`);
    }
  }
}

function checkPieceHtml(html, errors) {
  const data = dataBlock(html);
  if (data === null) errors.push('no <script type="application/json" id="data">');
  else {
    try {
      JSON.parse(data);
    } catch (e) {
      errors.push(`data block not JSON: ${e.message}`);
    }
  }
  if (!/\bclass\s*=\s*["'](?:[^"']*\s)?stage(?:\s[^"']*)?["']/.test(html)) errors.push('no class="stage"');
  const undef = TOKENS.filter((t) => !new RegExp(`${t}\\s*:`).test(html));
  if (undef.length) errors.push(`token not defined: ${undef.join(' ')}`);
}

function exists(root, kind, slug) {
  return typeof slug === 'string' && slug !== '' && existsSync(path.join(root, kind, slug));
}

/** ontology.json 의 route·slide 값. 파일이 없으면 null(검사 생략) */
export function ontologyAxes(root) {
  const p = path.join(root, 'ontology.json');
  if (!existsSync(p)) return null;
  try {
    const o = JSON.parse(readFileSync(p, 'utf8'));
    return {
      routes: Object.keys(o.axes?.route?.values ?? {}),
      slides: Object.keys(o.axes?.slide?.values ?? {}),
    };
  } catch {
    return null;
  }
}

/** recipe.json 의 선택 칸 slides·routes·theme·alternates. 있으면 꼴과 값을 검사, 없으면 통과 */
function checkRecipeRouteFields(root, meta, errors) {
  const ax = ontologyAxes(root);
  for (const [key, axis] of [['slides', 'slides'], ['routes', 'routes']]) {
    if (meta[key] === undefined) continue;
    if (!Array.isArray(meta[key]) || meta[key].some((v) => typeof v !== 'string')) {
      errors.push(`${key} must be an array of strings`);
      continue;
    }
    if (ax) {
      const bad = meta[key].filter((v) => !ax[axis].includes(v));
      if (bad.length) errors.push(`${key} not in ontology axes.${key === 'slides' ? 'slide' : 'route'}: ${bad.join(', ')}`);
    }
  }
  if (meta.theme !== undefined && (typeof meta.theme !== 'string' || meta.theme === '')) errors.push('theme must be a non-empty string');
  if (meta.alternates !== undefined) {
    const alt = meta.alternates;
    if (!alt || typeof alt !== 'object' || Array.isArray(alt)) errors.push('alternates must be an object {slot: [piece slug]}');
    else {
      for (const [slot, list] of Object.entries(alt)) {
        if (!Array.isArray(list)) {
          errors.push(`alternates.${slot} must be an array`);
          continue;
        }
        const bad = list.filter((p) => !exists(root, 'pieces', p));
        if (bad.length) errors.push(`alternates.${slot} piece not found: ${bad.map((p) => `pieces/${p}`).join(', ')}`);
      }
    }
  }
}

/** routes/<slug>/route.json 검사: ontology 에 있는 루트인지, 가리키는 조합·조각·예시가 meta 파일까지 있는지 */
export function validateRoutes(root) {
  const base = path.join(root, 'routes');
  if (!existsSync(base)) return [];
  const ax = ontologyAxes(root);
  const has = (kind, slug) => exists(root, kind, slug) && existsSync(path.join(root, kind, slug, KINDS[kind]));
  const out = [];
  for (const slug of readdirSync(base).sort()) {
    const dir = path.join(base, slug);
    if (slug.startsWith('.') || slug.startsWith('_') || !statSync(dir).isDirectory()) continue;
    const errors = [];
    const p = path.join(dir, 'route.json');
    let r = null;
    if (!existsSync(p)) errors.push('no route.json');
    else {
      try {
        r = JSON.parse(readFileSync(p, 'utf8'));
      } catch (e) {
        errors.push(`route.json not JSON: ${e.message}`);
      }
    }
    if (r) {
      if (r.slug !== slug) errors.push(`slug "${r.slug}" != folder "${slug}"`);
      if (ax && !ax.routes.includes(slug)) errors.push('route not in ontology axes.route');
      if (!Array.isArray(r.slides)) errors.push('slides must be an array');
      else {
        for (const s of r.slides) {
          if (ax && !ax.slides.includes(s.slide)) errors.push(`slide not in ontology axes.slide: ${s.slide}`);
          const badR = (s.recipes ?? []).filter((x) => !has('recipes', x));
          const badP = (s.pieces ?? []).filter((x) => !has('pieces', x));
          const badE = (s.examples ?? []).filter((x) => !has('examples', x.slug) || !existsSync(path.join(root, x.href)));
          if (badR.length) errors.push(`${s.slide}: recipe not found: ${badR.join(', ')}`);
          if (badP.length) errors.push(`${s.slide}: piece not found: ${badP.join(', ')}`);
          if (badE.length) errors.push(`${s.slide}: example not found: ${badE.map((x) => x.href).join(', ')}`);
        }
      }
      const badEx = (r.examples ?? []).filter((x) => !has('examples', x));
      if (badEx.length) errors.push(`example not found: ${badEx.join(', ')}`);
    }
    out.push({ kind: 'routes', slug, ok: errors.length === 0, errors, meta: r });
  }
  return out;
}

/** 품목 1개 검사. {kind, slug, ok, errors, meta} */
export function validateItem(root, item) {
  const { kind, slug, dir } = item;
  const errors = [];
  let meta = null;
  const metaName = KINDS[kind];
  const metaPath = path.join(dir, metaName);
  const htmlPath = path.join(dir, 'index.html');
  if (!existsSync(metaPath)) errors.push(`no ${metaName}`);
  else {
    try {
      meta = JSON.parse(readFileSync(metaPath, 'utf8'));
      if (meta === null || typeof meta !== 'object' || Array.isArray(meta)) {
        errors.push(`${metaName} is not an object`);
        meta = null;
      }
    } catch (e) {
      errors.push(`${metaName} not JSON: ${e.message}`);
    }
  }
  if (meta && meta.slug !== slug) errors.push(`slug "${meta.slug}" != folder "${slug}"`);
  let html = null;
  if (!existsSync(htmlPath)) errors.push('no index.html');
  else {
    html = readFileSync(htmlPath, 'utf8');
    checkHtml(html, errors);
  }
  if (kind === 'pieces') {
    if (meta) checkPieceMeta(meta, errors);
    if (html !== null) checkPieceHtml(html, errors);
  }
  if (kind === 'recipes' && meta) {
    checkRecipeRouteFields(root, meta, errors);
    if (!exists(root, 'layouts', meta.layout)) errors.push(`layout not found: layouts/${meta.layout}`);
    if (!Array.isArray(meta.steps)) errors.push('steps must be an array');
    else {
      const bad = meta.steps.map((s) => s && s.piece).filter((p) => !exists(root, 'pieces', p));
      if (bad.length) errors.push(`step piece not found: ${bad.map((p) => `pieces/${p}`).join(', ')}`);
    }
  }
  if (kind === 'examples' && meta) {
    const uses = meta.uses;
    if (!uses || typeof uses !== 'object') errors.push('uses missing');
    else {
      for (const k of ['pieces', 'recipes', 'layouts']) {
        if (uses[k] === undefined) continue;
        if (!Array.isArray(uses[k])) {
          errors.push(`uses.${k} must be an array`);
          continue;
        }
        const bad = uses[k].filter((s) => !exists(root, k, s));
        if (bad.length) errors.push(`uses.${k} not found: ${bad.map((s) => `${k}/${s}`).join(', ')}`);
      }
    }
  }
  return { kind, slug, ok: errors.length === 0, errors, meta };
}

export function validateAll(root) {
  return listItems(root).map((item) => validateItem(root, item));
}

function main() {
  const argv = process.argv.slice(2);
  const root = parseRoot(argv);
  const results = [...validateAll(root), ...validateRoutes(root)];
  const failed = results.filter((r) => !r.ok);
  if (argv.includes('--json')) {
    const out = {
      root,
      ok: failed.length === 0,
      total: results.length,
      failed: failed.length,
      items: results.map(({ kind, slug, ok, errors }) => ({ kind, slug, ok, errors })),
    };
    console.log(JSON.stringify(out, null, 2));
  } else {
    for (const r of results) {
      console.log(r.ok ? `PASS ${r.kind}/${r.slug}` : `FAIL ${r.kind}/${r.slug}: ${r.errors.join('; ')}`);
    }
    console.log(failed.length ? `VALIDATE FAIL ${failed.length}/${results.length}` : `VALIDATE PASS ${results.length}`);
  }
  process.exitCode = failed.length ? 1 : 0;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
