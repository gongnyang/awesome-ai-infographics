// 오픈소스 라이브러리 조각의 공용 틀. page() 가 단독 HTML 문자열을 돌려줌.
// 라이브러리는 ../../vendor/<파일> 을 script src 로 부름(조각 위치 pieces/<slug>/index.html 기준).
import { mkdirSync, writeFileSync, existsSync, symlinkSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
export const OUT = path.join(ROOT, '_work', 'wave2');
export const PREVIEW = path.join(ROOT, '_work', 'oss', 'preview');

const HEAD_FLAGS = `<script>(function(){var q=new URLSearchParams(location.search),h=document.documentElement;['embed','bare','static'].forEach(function(k){if(q.get(k)==='1')h.setAttribute('data-'+k,'');});var t=q.get('theme');if(t)h.setAttribute('data-theme',t);})();</script>`;

const STYLE = `<style>
:root{--bg:#F4F4F2;--ink:#111111;--muted:#6B6B6B;--accent:#111111;--surface:#FFFFFF;--hair:#D9D9D9;--line:1px;--font:"Pretendard Variable","Pretendard","Noto Sans CJK KR",system-ui,sans-serif}
html[data-theme="blue"]{--bg:#F6F9FC;--ink:#0A2540;--muted:#5E6E84;--accent:#1F4FE0;--hair:#D3DCE8}
*{box-sizing:border-box;margin:0}html,body{height:100%;overflow:hidden;background:var(--bg)}
body{font-family:var(--font);color:var(--ink)}
.stage{position:absolute;inset:0;display:grid;grid-template-rows:auto minmax(0,1fr) auto;padding:56px 64px 40px;background:var(--bg)}
html[data-embed] .stage{padding:20px 22px 16px}
html[data-bare] .head,html[data-bare] .foot{display:none}
html[data-bare] .stage{grid-template-rows:minmax(0,1fr);padding:14px}
.kicker{font-size:16px;color:var(--muted)}
.title{margin-top:8px;font-size:38px;font-weight:600;letter-spacing:-.025em;line-height:1.2}
html[data-embed] .title{font-size:20px}html[data-embed] .kicker{font-size:12px}
.head{margin-bottom:28px}html[data-embed] .head{margin-bottom:12px}
.plot{position:relative;min-height:0;min-width:0}
.plot>#chart{position:absolute;inset:0}
.foot{margin-top:18px;font-size:13px;color:var(--muted)}html[data-embed] .foot{margin-top:8px;font-size:11px}
</style>`;

const TOKENS_OVERRIDE = `<script data-tokens-override>(function(){try{var m=location.hash.match(/data=([^&]+)/);if(!m)return;var o=JSON.parse(decodeURIComponent(m[1]));if(o&&o.tokens)for(var k in o.tokens)document.documentElement.style.setProperty(k,o.tokens[k]);}catch(e){}})();</script>`;

const ADAPTER = `<script>
window.Piece = (function () {
  function rgb(css) { var cv = document.createElement('canvas'); cv.width = cv.height = 1; var x = cv.getContext('2d'); x.fillStyle = css; x.fillRect(0, 0, 1, 1); var p = x.getImageData(0, 0, 1, 1).data; return '#' + [p[0], p[1], p[2]].map(function (v) { return v.toString(16).padStart(2, '0'); }).join(''); }
  function probe(v) { var i = document.createElement('i'); i.style.color = v; document.body.appendChild(i); var c = getComputedStyle(i).color; i.remove(); return rgb(c); }
  var P = {
    data: function () { var d = JSON.parse(document.getElementById('data').textContent); try { var m = location.hash.match(/data=([^&]+)/); if (m) { var o = JSON.parse(decodeURIComponent(m[1])); for (var k in o) if (k !== 'tokens') d[k] = o[k]; } } catch (e) {} return d; },
    /* CSS 변수 색을 #rrggbb 로 */
    tok: function (name) { return probe('var(' + name + ')'); },
    /* 토큰 두 개를 섞은 색. pct 는 a 의 비율 */
    mix: function (a, b, pct) { return probe('color-mix(in srgb, var(' + a + ') ' + pct + '%, var(' + b + '))'); },
    /* 계열 색 n단: 첫 단은 --accent, 뒤로 갈수록 바탕 쪽으로 옅어지는 회색 */
    ramp: function (n) { var o = [P.tok('--accent')]; for (var i = 1; i < n; i++) { var pct = Math.round(62 - (i - 1) * (44 / Math.max(1, n - 2 || 1))); o.push(P.mix('--ink', '--bg', Math.max(16, pct))); } return o; },
    font: function () { return getComputedStyle(document.documentElement).getPropertyValue('--font').trim(); },
    isStatic: function () { return document.documentElement.hasAttribute('data-static') || matchMedia('(prefers-reduced-motion: reduce)').matches; },
    isEmbed: function () { return document.documentElement.hasAttribute('data-embed'); },
    el: function () { return document.getElementById('chart'); },
    size: function () { var r = P.el().getBoundingClientRect(); return { w: Math.round(r.width), h: Math.round(r.height), narrow: r.width < 520 }; },
    onResize: function (fn) { var t; addEventListener('resize', function () { clearTimeout(t); t = setTimeout(fn, 120); }); }
  };
  return P;
})();
</script>`;

/**
 * slug, data{kicker,title,note,...}, libs[vendor 파일 이름...], css[vendor css 파일 이름...](선택), draw(함수 본문 문자열: D, Piece 를 씀)
 */
export function page({ slug, data, libs = [], css = [], draw }) {
  const links = css.map((f) => `<link rel="stylesheet" href="../../vendor/${f}">`).join('\n');
  const scripts = libs.map((f) => `<script src="../../vendor/${f}"></script>`).join('\n');
  return `<!doctype html>
<html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${slug}</title>
${HEAD_FLAGS}
${STYLE}
${links}
${TOKENS_OVERRIDE}
</head><body>
<main class="stage"><header class="head"><p class="kicker" id="k"></p><h1 class="title" id="t"></h1></header><div class="plot"><div id="chart"></div></div><footer class="foot" id="n"></footer></main>
<script type="application/json" id="data">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>
${ADAPTER}
${scripts}
<script>
(function () {
  var D = Piece.data();
  document.getElementById('k').textContent = D.kicker || ''; document.getElementById('t').textContent = D.title || ''; document.getElementById('n').textContent = D.note || '';
${draw}
})();
</script>
</body></html>
`;
}

/** 조각 1개를 씀. preview 가 참이면 _work/oss/preview/pieces/<slug>/ 에도 써서 vendor 상대 경로가 잡히게 함 */
export function write(slug, html, meta, { preview = false } = {}) {
  const dirs = [path.join(OUT, slug)];
  if (preview) {
    mkdirSync(PREVIEW, { recursive: true });
    const link = path.join(PREVIEW, 'vendor');
    if (!existsSync(link)) { try { symlinkSync(path.join(ROOT, 'vendor'), link, 'dir'); } catch { /* 링크를 못 거는 파일 시스템이면 vendor 를 복사해 둠 */ } }
    dirs.push(path.join(PREVIEW, 'pieces', slug));
  }
  for (const d of dirs) {
    mkdirSync(d, { recursive: true });
    writeFileSync(path.join(d, 'index.html'), html);
    writeFileSync(path.join(d, 'meta.json'), JSON.stringify(meta, null, 2) + '\n');
  }
}
