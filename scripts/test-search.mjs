#!/usr/bin/env node
/**
 * test-search.mjs: 차트 이름 검색 시험. vocab/search-tests.tsv(칸: term, expect_type_id[, source]. 첫 줄 머리)를 읽어
 * 낱말마다 find.mjs 의 search({text: term}) 를 부르고, 결과 앞 LIMIT(기본 20)개 안에 대표 종류가 expect_type_id 인 조각이 있으면 통과.
 *   node scripts/test-search.mjs [--limit n] [--json]
 * 파일이 없으면 `TESTS 0` 을 찍고 종료 0. 실패 줄: `FAIL <term> → <기대 id>: <사유>`
 *   사유: no-piece(기대 종류의 대표 조각 0개) | no-type-match(이름이 어느 종류에도 안 맞음) | other-type(다른 종류로 맞음) | out-of-limit
 * 끝줄 `SEARCH PASS n/n` 또는 `SEARCH FAIL k/n`(k = 실패 수). 실패가 있으면 종료 1
 */
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { resolveTypes, search } from './find.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const argv = process.argv.slice(2);
const li = argv.indexOf('--limit');
const LIMIT = li >= 0 && Number(argv[li + 1]) > 0 ? Number(argv[li + 1]) : 20;
const JSON_OUT = argv.includes('--json');

const file = path.join(ROOT, 'vocab', 'search-tests.tsv');
if (!existsSync(file)) {
  console.log('TESTS 0');
  process.exit(0);
}
const rows = readFileSync(file, 'utf8')
  .split(/\r?\n/)
  .filter((l) => l.trim())
  .map((l) => l.split('\t'))
  .filter((c, i) => !(i === 0 && c[0] === 'term'))
  .map(([term, expect, source = '']) => ({ term: term.trim(), expect: (expect ?? '').trim(), weak: /\sweak\s*$/.test(source) }));

const pieces = JSON.parse(readFileSync(path.join(ROOT, 'index', 'pieces.json'), 'utf8'));
const repCount = new Map();
for (const p of pieces) if (p.type) repCount.set(p.type, (repCount.get(p.type) ?? 0) + 1);

const results = rows.map((r) => {
  const { list } = search({ text: r.term });
  const top = list.slice(0, LIMIT);
  const ok = top.some((p) => p.type === r.expect);
  let reason = null;
  if (!ok) {
    const types = resolveTypes(r.term);
    if (!repCount.get(r.expect)) reason = 'no-piece';
    else if (list.some((p) => p.type === r.expect)) reason = 'out-of-limit';
    else if (types.length) reason = `other-type ${types.join(',')}`;
    else reason = 'no-type-match';
  }
  return { ...r, ok, reason, hits: list.length };
});

const failed = results.filter((r) => !r.ok);
if (JSON_OUT) console.log(JSON.stringify({ total: results.length, passed: results.length - failed.length, failed }, null, 2));
else {
  for (const r of failed) console.log(`FAIL ${r.term} → ${r.expect}${r.weak ? ' (weak)' : ''}: ${r.reason}`);
  const by = {};
  for (const r of failed) {
    const k = r.reason.split(' ')[0];
    by[k] = (by[k] ?? 0) + 1;
  }
  if (failed.length) console.log(`REASONS ${Object.entries(by).map(([k, v]) => `${k} ${v}`).join(', ')}`);
  console.log(failed.length ? `SEARCH FAIL ${failed.length}/${results.length}` : `SEARCH PASS ${results.length}/${results.length}`);
}
process.exitCode = failed.length ? 1 : 0;
