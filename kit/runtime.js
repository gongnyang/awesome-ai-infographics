/* awesome-ai-viz kit runtime v1.4.0
 * 전역 VIZ 하나. 데이터 읽기·검증, 틀(제목·각주), 칸 맞춤, 글자·눈금·주석 도구, 등장 움직임.
 * 조각은 VIZ.define({ schema, fields, textKeys, draw(ctx, data) }) 한 번만 부름. 쓰는 법: references/embedding.md
 * 데이터는 textContent와 속성으로만 넣음(innerHTML 안 씀). 의존 없음. */
(function () {
  'use strict';
  var VERSION = '1.4.0';
  var NS = 'http://www.w3.org/2000/svg';
  var root = document.documentElement;
  var query = new URLSearchParams(location.search);
  var FLAG = {
    embed: query.get('embed') === '1',
    bare: query.get('bare') === '1',
    static: query.get('static') === '1',
    calm: query.get('calm') === '1'
  };
  var REDUCE = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  var STILL = FLAG.static || REDUCE;
  ['embed', 'bare', 'static'].forEach(function (k) { if (FLAG[k]) root.setAttribute('data-' + k, ''); });
  if (STILL) root.setAttribute('data-still', '');

  var TEXT_KEYS = ['title', 'kicker', 'note', 'source', 'unit'];
  var FORMATS = ['number', 'integer', 'percent', 'compact', 'currency'];
  var MIN_SCREEN_PX = 11;   // embed에서 화면 크기가 이보다 작은 글자 요소는 숨김
  var NARROW_FLOOR = 18;    // 좁은 판 그리는 좌표 글자 하한(SPEC)
  var WIDE_FLOOR = 12;      // 넓은 판 그리는 좌표 글자 하한

  function warn(msg) { if (window.console) console.warn('[viz] ' + msg); }
  var isObj = function (v) { return v !== null && typeof v === 'object' && !Array.isArray(v); };
  var clamp = function (v, lo, hi) { return Math.max(lo, Math.min(hi, v)); };
  var div = function (a, b, fallback) { return b ? a / b : (fallback === undefined ? 0 : fallback); };
  var finite = function (v) { return typeof v === 'number' && isFinite(v); };

  // ---------- 데이터 ----------
  function readBlock() {
    var node = document.getElementById('data'), raw = null;
    try { raw = JSON.parse(node ? node.textContent : '{}'); } catch (e) { warn('데이터 블록 JSON 오류: ' + e.message); }
    if (Array.isArray(raw)) return { rows: raw };
    return isObj(raw) ? raw : {};
  }

  function readHash() {
    var m = /(?:^#|&)data=([^&]*)/.exec(location.hash);
    if (!m) return null;
    try {
      var o = JSON.parse(decodeURIComponent(m[1]));
      if (isObj(o)) return o;
      warn('#data= 가 객체가 아니라 무시함');
    } catch (e) { warn('#data= 해석 실패, 데이터 블록으로 그림'); }
    return null;
  }

  /* #data= 가 오면 예시의 글자 키를 버리고 얕게 덮어씀 */
  function mergeData(textKeys) {
    var base = readBlock(), h = readHash();
    if (h) {
      TEXT_KEYS.concat(textKeys || []).forEach(function (k) { delete base[k]; });
      Object.keys(h).forEach(function (k) { base[k] = h[k]; });
    }
    return base;
  }

  var tokenKeys = [];
  function applyTokens(t) {
    var s = root.style;
    tokenKeys.forEach(function (k) { s.removeProperty(k); });
    tokenKeys = [];
    if (t === undefined || t === null) return;
    if (!isObj(t)) { warn('tokens가 객체가 아님'); return; }
    Object.keys(t).forEach(function (k) {
      var v = t[k];
      if (!/^--[a-z0-9-]+$/i.test(k)) { warn('tokens 키 버림: ' + k); return; }
      if (typeof v !== 'string' && !finite(v)) { warn('tokens 값 버림: ' + k); return; }
      v = String(v);
      if (/[;{}<]|url\(/i.test(v) || v.length > 200) { warn('tokens 값 버림: ' + k); return; }
      s.setProperty(k, v);
      tokenKeys.push(k);
    });
  }

  var THEME_DEFAULT = root.getAttribute('data-theme') || 'fintech';
  function applyTheme(fromData) {
    var list = (root.getAttribute('data-themes') || THEME_DEFAULT).split(/\s+/).filter(Boolean);
    var want = query.get('theme') || (typeof fromData === 'string' ? fromData : '');
    if (want && list.indexOf(want) < 0) { warn('없는 테마: ' + want + ' (있는 것: ' + list.join(', ') + ')'); want = ''; }
    root.setAttribute('data-theme', want || THEME_DEFAULT);
  }

  // ---------- 검증 ----------
  function coerce(v, type) {
    switch (type) {
      case 'text':
        if (typeof v === 'string') return { ok: true, v: v };
        if (finite(v)) return { ok: true, v: String(v) };
        return { ok: false };
      case 'num':
      case 'num+': {
        var n = finite(v) ? v : (typeof v === 'string' && v.trim() !== '' && isFinite(Number(v)) ? Number(v) : NaN);
        if (!isFinite(n) || (type === 'num+' && n < 0)) return { ok: false };
        return { ok: true, v: n };
      }
      case 'bool': return typeof v === 'boolean' ? { ok: true, v: v } : { ok: false };
      case 'list': return Array.isArray(v) ? { ok: true, v: v } : { ok: false };
      case 'any': return v === undefined ? { ok: false } : { ok: true, v: v };
      default: return { ok: false };
    }
  }

  /* 형 문자열: 'text' 'num' 'num+' 'bool' 'list' 'any', 합치기 'text|num', 선택 '?' */
  function check(v, spec) {
    var opt = /\?$/.test(spec), types = spec.replace(/\?$/, '').split('|');
    if (v === undefined || v === null) return opt ? { ok: true, v: undefined } : { ok: false };
    for (var i = 0; i < types.length; i++) { var r = coerce(v, types[i]); if (r.ok) return r; }
    return opt ? { ok: true, v: undefined, bad: true } : { ok: false };
  }

  function validate(data, def) {
    var info = { dropped: {}, more: {}, problem: null, primary: null };
    var schema = def.schema || {};
    var keys = Object.keys(schema);
    info.primary = keys[0] || null;
    // 맨 위 값
    var fields = def.fields || {};
    Object.keys(fields).forEach(function (k) {
      var r = check(data[k], fields[k]);
      if (!r.ok) { if (!info.problem) info.problem = k + (data[k] === undefined ? ' 키가 없음' : ' 값의 형식이 맞지 않음'); return; }
      if (r.bad) warn(k + ' 값 무시(형식이 맞지 않음)');
      data[k] = r.v;
    });
    // 공통 키 가벼운 정리
    ['max', 'min'].forEach(function (k) {
      if (data[k] === undefined || fields[k]) return;
      var r = coerce(data[k], 'num');
      if (r.ok) data[k] = r.v; else { warn(k + ' 값 무시'); delete data[k]; }
    });
    if (data.format !== undefined && FORMATS.indexOf(data.format) < 0) { warn('format 값 무시: ' + data.format); delete data.format; }
    // 배열
    keys.forEach(function (key) {
      var s = schema[key] || {}, arr = data[key];
      var min = s.min === undefined ? 1 : s.min, optional = s.optional || min === 0;
      if (arr === undefined || arr === null) {
        data[key] = [];
        if (!optional && !info.problem) info.problem = key + ' 키가 없음';
        return;
      }
      if (!Array.isArray(arr)) {
        data[key] = [];
        if (!optional && !info.problem) info.problem = key + '가 배열이 아님';
        else warn(key + '가 배열이 아니라 비움');
        return;
      }
      var row = s.row || {}, out = [], bad = 0, why = {};
      arr.forEach(function (r) {
        if (!isObj(r)) { bad++; why['행이 객체가 아님'] = 1; return; }
        var o = {}, ok = true;
        Object.keys(r).forEach(function (k) { o[k] = r[k]; });
        Object.keys(row).forEach(function (f) {
          if (!ok) return;
          var c = check(r[f], row[f]);
          if (!c.ok) { ok = false; why[f + (r[f] === undefined || r[f] === null ? ' 없음' : ' 형식 틀림')] = 1; return; }
          o[f] = c.v;
        });
        if (ok) out.push(o); else bad++;
      });
      if (bad) { info.dropped[key] = bad; warn(key + ': ' + bad + '행 뺌(' + Object.keys(why).join(', ') + ')'); }
      if (s.sort && (data.sort === 'desc' || data.sort === 'asc')) {
        var sign = data.sort === 'desc' ? -1 : 1, f = s.sort;
        out = out.map(function (r, i) { return [r, i]; })
          .sort(function (a, b) { return (a[0][f] - b[0][f]) * sign || a[1] - b[1]; })
          .map(function (p) { return p[0]; });
      }
      if (s.max && out.length > s.max) {
        info.more[key] = out.length - s.max;
        warn(key + ': ' + out.length + '행 중 앞 ' + s.max + '행만 그림');
        out = out.slice(0, s.max);
      }
      data[key] = out;
      if (out.length < min && !info.problem && !optional) {
        info.problem = out.length === 0
          ? (bad ? key + '의 행이 모두 형식이 맞지 않음(' + bad + '행 뺌)' : key + '가 비어 있음')
          : key + '가 ' + out.length + '개, 최소 ' + min + '개';
      }
    });
    return info;
  }

  // ---------- 숫자 표기 ----------
  function numText(v, digits) { return v.toLocaleString('ko-KR', { maximumFractionDigits: digits }); }
  function compactKo(v) {
    var a = Math.abs(v), units = [[1e12, '조'], [1e8, '억'], [1e4, '만']];
    for (var i = 0; i < units.length; i++) {
      if (a >= units[i][0]) { var x = v / units[i][0]; return numText(x, Math.abs(x) < 10 ? 1 : 0) + units[i][1]; }
    }
    return numText(v, a < 10 ? 1 : 0);
  }
  function makeFmt(data) {
    return function fmt(v, o) {
      o = o || {};
      v = Number(v);
      if (!isFinite(v)) return '–';
      var kind = o.format || data.format || 'number';
      var unit = o.unit === false ? '' : (o.unit !== undefined ? String(o.unit) : (data.unit ? String(data.unit) : ''));
      var s;
      switch (kind) {
        case 'integer': s = numText(Math.round(v), 0); break;
        case 'percent':
          s = numText(v, o.digits !== undefined ? o.digits : (Math.abs(v) < 10 ? 1 : 0));
          unit = o.unit === false ? '' : '%';
          break;
        case 'compact': s = compactKo(v); break;
        case 'currency': s = numText(Math.round(v), 0); if (o.unit !== false && !unit) unit = '원'; break;
        default: s = numText(v, o.digits !== undefined ? o.digits : 2);
      }
      return s + unit;
    };
  }

  // ---------- 강조 ----------
  function makeFocus(data) {
    return function focus(rows, spec, o) {
      o = o || {};
      var by = o.by || 'value', name = o.name || 'label', fallback = o.fallback === undefined ? 'max' : o.fallback;
      if (spec === undefined) spec = data.focus;
      if (spec === undefined || spec === null || spec === '') spec = fallback;
      if (!rows || !rows.length || spec === 'none' || spec === false) return -1;
      if (spec === 'max' || spec === 'min') {
        var best = -1;
        rows.forEach(function (r, i) {
          var v = r && r[by];
          if (!finite(v)) return;
          if (best < 0 || (spec === 'max' ? v > rows[best][by] : v < rows[best][by])) best = i;
        });
        return best;
      }
      if (typeof spec === 'number') {
        if (Number.isInteger(spec) && spec >= 0 && spec < rows.length) return spec;
      } else {
        var key = String(spec);
        for (var i = 0; i < rows.length; i++) if (rows[i] && String(rows[i][name]) === key) return i;
      }
      warn('focus를 못 찾음: ' + String(spec) + ', ' + fallback + '로 강조');
      return spec === fallback ? -1 : focus(rows, fallback, { by: by, name: name, fallback: 'none' });
    };
  }

  // ---------- 눈금·범위 ----------
  /* 0으로 나누지 않는 범위. 값이 없으면 [0,1], 한 값이면 그 주변으로 벌림 */
  function extent(values, o) {
    o = o || {};
    var v = (values || []).filter(finite);
    var lo = v.length ? Math.min.apply(null, v) : 0, hi = v.length ? Math.max.apply(null, v) : 1;
    if (o.zero) { lo = Math.min(lo, 0); hi = Math.max(hi, 0); }
    if (finite(o.min)) lo = o.min;
    if (finite(o.max)) hi = o.max;
    if (hi < lo) { var t = lo; lo = hi; hi = t; }
    if (hi === lo) {
      if (lo === 0) hi = 1;
      else { var pad = Math.abs(lo) * 0.1; if (o.zero && lo > 0) hi = lo + pad; else if (o.zero && lo < 0) lo -= pad; else { lo -= pad; hi += pad; } }
    }
    return [lo, hi];
  }

  function niceStep(span, count) {
    var raw = Math.abs(span) / Math.max(1, count || 5);
    if (!(raw > 0) || !isFinite(raw)) return 1;
    var p = Math.pow(10, Math.floor(Math.log10(raw))), m = raw / p;
    return (m <= 1 ? 1 : m <= 2 ? 2 : m <= 2.5 ? 2.5 : m <= 5 ? 5 : 10) * p;
  }

  /* 보기 좋은 눈금. {lo, hi, step, values} */
  function ticks(lo, hi, count) {
    var e = extent([lo, hi]);
    var step = niceStep(e[1] - e[0], count || 5);
    var a = Math.floor(e[0] / step) * step, b = Math.ceil(e[1] / step) * step;
    if (a === b) b = a + step;
    var values = [];
    for (var k = 0, x = a; x <= b + step * 1e-6 && k < 60; k++, x = a + step * k) values.push(Math.round(x / step) * step === 0 ? 0 : +x.toPrecision(12));
    return { lo: a, hi: b, step: step, values: values };
  }

  function linear(domain, range) {
    var d0 = domain[0], d1 = domain[1], r0 = range[0], r1 = range[1];
    var span = d1 - d0 || 1;
    var f = function (v) { return finite(v) ? r0 + (v - d0) / span * (r1 - r0) : r0; };
    f.domain = [d0, d1];
    f.range = [r0, r1];
    f.invert = function (y) { return d0 + div(y - r0, r1 - r0) * span; };
    return f;
  }

  /* 띠: n칸을 [r0,r1]에 나눔. pad는 칸 사이 비율 */
  function band(n, range, o) {
    o = o || {};
    n = Math.max(0, n | 0);
    var r0 = range[0], r1 = range[1], pad = o.pad === undefined ? 0.2 : o.pad;
    var step = n ? (r1 - r0) / n : 0, bw = step * (1 - pad);
    return {
      n: n, step: step, bw: bw,
      start: function (i) { return r0 + step * i + (step - bw) / 2; },
      mid: function (i) { return r0 + step * i + step / 2; }
    };
  }

  /* 점: n개 점을 양 끝에 맞춤. 1개면 가운데 */
  function point(n, range) {
    var r0 = range[0], r1 = range[1];
    return function (i) { return n <= 1 ? (r0 + r1) / 2 : r0 + (r1 - r0) * i / (n - 1); };
  }

  /* 겹침 풀기: items[k][key](가운데)를 size 높이 기준으로 세로로 밀어 겹치지 않게. lo..hi 안에 둠 */
  function dodge(items, o) {
    o = o || {};
    var key = o.key || 'y', size = o.size || 'h', gap = o.gap || 0;
    var lo = finite(o.lo) ? o.lo : -Infinity, hi = finite(o.hi) ? o.hi : Infinity;
    var list = items.slice().sort(function (a, b) { return a[key] - b[key]; });
    var h = function (it) { return finite(it[size]) ? it[size] : 0; };
    for (var i = 0; i < list.length; i++) {
      var minY = i ? list[i - 1][key] + (h(list[i - 1]) + h(list[i])) / 2 + gap : lo + h(list[i]) / 2;
      list[i][key] = Math.max(list[i][key], minY);
    }
    if (list.length) {
      var last = list[list.length - 1], over = last[key] + h(last) / 2 - hi;
      if (over > 0) {
        for (var j = list.length - 1; j >= 0; j--) {
          var maxY = j === list.length - 1 ? hi - h(list[j]) / 2 : list[j + 1][key] - (h(list[j]) + h(list[j + 1])) / 2 - gap;
          list[j][key] = Math.min(list[j][key], maxY);
        }
        for (var k = 0; k < list.length; k++) {
          var floor = k ? list[k - 1][key] + (h(list[k - 1]) + h(list[k])) / 2 + gap : lo + h(list[k]) / 2;
          list[k][key] = Math.max(list[k][key], floor);
        }
      }
    }
    return items;
  }

  /* 토큰끼리 섞기: mix('ink', 58, 'bg') → color-mix(in srgb, var(--ink) 58%, var(--bg)) */
  function mix(a, pct, b) {
    var ref = function (t) { return t === 'transparent' ? t : 'var(--' + String(t).replace(/^--/, '') + ')'; };
    return 'color-mix(in srgb, ' + ref(a) + ' ' + clamp(+pct || 0, 0, 100) + '%, ' + ref(b === undefined ? 'bg' : b) + ')';
  }

  // ---------- 요소 ----------
  function el(name, attrs, parent) {
    var e = document.createElementNS(NS, name);
    if (attrs) for (var k in attrs) if (attrs[k] !== undefined && attrs[k] !== null) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  }
  function h(tag, attrs, parent) {
    var e = document.createElement(tag);
    if (attrs) for (var k in attrs) if (attrs[k] !== undefined && attrs[k] !== null) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  }

  // ---------- 틀 ----------
  var dom = {};
  function frame() {
    if (dom.stage) return dom;
    dom.stage = document.getElementById('stage') || document.querySelector('.stage');
    dom.plot = document.getElementById('plot');
    dom.svg = document.getElementById('chart');
    dom.kicker = document.getElementById('kicker');
    dom.title = document.getElementById('title');
    dom.note = document.getElementById('note');
    dom.source = document.getElementById('source');
    dom.foot = document.getElementById('foot');
    dom.measure = el('svg', { class: 'viz-measure', 'aria-hidden': 'true' }, dom.plot);
    return dom;
  }

  var stageKey = '', geo = { W: 1280, H: 720, scale: 1, narrow: false };
  function fitStage() {
    var iw = window.innerWidth, ih = window.innerHeight;
    if (!(iw > 0 && ih > 0)) return null;
    var w = 1280, hh = 720, s;
    if (FLAG.embed) { w = clamp(iw, 640, 1280); s = iw / w; hh = ih / s; }
    else s = Math.min(iw / 1280, ih / 720);
    dom.stage.style.width = w + 'px';
    dom.stage.style.height = hh + 'px';
    dom.stage.style.transform = 'translate(-50%, -50%) scale(' + s + ')';
    geo = { W: w, H: hh, scale: s, narrow: FLAG.embed && w < 900 };
    if (geo.narrow) root.setAttribute('data-narrow', ''); else root.removeAttribute('data-narrow');
    return Math.round(w) + 'x' + Math.round(hh) + '@' + s.toFixed(4);
  }

  function setText(node, s) {
    if (!node) return;
    var t = s === undefined || s === null ? '' : String(s);
    node.textContent = t;
    if (t) node.removeAttribute('hidden'); else node.setAttribute('hidden', '');
  }

  /* 제목: 강조 구간(titleEm, 없으면 뒤쪽 어절 약 절반)을 <b class="t-em">로 나눔. 꾸밈은 테마 몫 */
  function setTitle(node, s, em) {
    if (!node) return;
    var t = s === undefined || s === null ? '' : String(s);
    while (node.firstChild) node.removeChild(node.firstChild);
    if (!t) { node.setAttribute('hidden', ''); return; }
    node.removeAttribute('hidden');
    var at = typeof em === 'string' && em ? t.lastIndexOf(em) : -1, cut;
    if (at > 0) cut = at;
    else {
      var words = t.split(' ');
      cut = words.length > 2 ? words.slice(0, words.length - Math.ceil(words.length * 0.45)).join(' ').length + 1 : 0;
    }
    if (cut > 0) { var a = document.createElement('span'); a.className = 't-lead'; a.textContent = t.slice(0, cut); node.appendChild(a); }
    var b = document.createElement('b'); b.className = 't-em'; b.textContent = t.slice(cut); node.appendChild(b);
  }

  function cssNum(node, name, fallback) {
    var v = parseFloat(getComputedStyle(node).getPropertyValue(name));
    return isFinite(v) ? v : fallback;
  }

  /* 제목: 2줄까지 줄바꿈, 넘치면 --title-min까지 줄이고, 그래도 넘치면 2줄에서 말줄임(CSS line-clamp) */
  function fitTitle() {
    var t = dom.title;
    if (!t || t.hasAttribute('hidden')) return;
    var max = cssNum(t, '--title-size', 40), min = cssNum(t, '--title-min', 26);
    t.classList.add('is-measuring');
    var fits = function (px) {
      t.style.fontSize = px + 'px';
      var lh = parseFloat(getComputedStyle(t).lineHeight) || px * 1.25;
      return t.scrollHeight <= lh * 2 + 2;
    };
    var size = max;
    if (!fits(max)) {
      var a = min, b = max;
      while (b - a > 1) { var m = Math.floor((a + b) / 2); if (fits(m)) a = m; else b = m; }
      size = a;
    }
    t.style.fontSize = size + 'px';
    t.classList.remove('is-measuring');
  }

  /* embed에서 화면에 보이는 크기가 11px 미만인 머리·각주 요소는 숨김 */
  function hideTinyHead() {
    [dom.kicker, dom.title, dom.foot].forEach(function (n) {
      if (!n) return;
      n.removeAttribute('data-viz-small');
      if (!FLAG.embed) return;
      var px = parseFloat(getComputedStyle(n).fontSize);
      if (n === dom.title) px = cssNum(n, '--title-min', px);
      if (px * geo.scale < MIN_SCREEN_PX) n.setAttribute('data-viz-small', '');
    });
  }

  function sweepTinyText() {
    if (!FLAG.embed) return;
    var list = dom.svg.querySelectorAll('text');
    for (var i = 0; i < list.length; i++) {
      var px = parseFloat(getComputedStyle(list[i]).fontSize);
      if (px * geo.scale < MIN_SCREEN_PX) { list[i].setAttribute('data-viz-small', ''); }
    }
  }

  // ---------- 글자 재기 ----------
  var mcache = new Map();
  function styleOf(o) { return typeof o === 'number' ? { size: o } : (o || {}); }
  function measure(str, o) {
    o = styleOf(o);
    str = str === undefined || str === null ? '' : String(str);
    if (!str) return 0;
    var size = o.size || 16, key = (o.cls || '') + '|' + size + '|' + (o.weight || '') + '|' + str;
    if (mcache.has(key)) return mcache.get(key);
    var t = el('text', { class: o.cls || null, x: 0, y: 0 }, dom.measure);
    t.style.fontSize = size + 'px';
    if (o.weight) t.style.fontWeight = o.weight;
    t.textContent = str;
    var w = t.getComputedTextLength();
    dom.measure.removeChild(t);
    mcache.set(key, w);
    return w;
  }

  /* 말줄임: maxW 안에 들어가는 가장 긴 앞부분 + … */
  function clip(str, maxW, o) {
    str = str === undefined || str === null ? '' : String(str);
    if (!str || measure(str, o) <= maxW) return str;
    var chars = Array.from(str);
    if (measure('…', o) > maxW) return '';
    var a = 0, b = chars.length;
    while (b - a > 1) {
      var m = (a + b) >> 1;
      if (measure(chars.slice(0, m).join('').trimEnd() + '…', o) <= maxW) a = m; else b = m;
    }
    return chars.slice(0, a).join('').trimEnd() + '…';
  }

  /* 어절 줄바꿈(한글 어절 = 띄어쓰기 단위). 한 어절이 폭보다 길면 글자 단위로 나눔. 줄 수를 넘으면 끝 줄 말줄임 */
  function wrap(str, maxW, o, lines) {
    str = str === undefined || str === null ? '' : String(str).trim();
    lines = lines || 2;
    if (!str) return [];
    var words = str.split(/\s+/), out = [], cur = '';
    var pushWord = function (w) {
      var next = cur ? cur + ' ' + w : w;
      if (measure(next, o) <= maxW) { cur = next; return; }
      if (cur) { out.push(cur); cur = ''; }
      if (measure(w, o) <= maxW) { cur = w; return; }
      var chars = Array.from(w), piece = '';
      chars.forEach(function (c) {
        if (measure(piece + c, o) <= maxW || !piece) piece += c;
        else { out.push(piece); piece = c; }
      });
      cur = piece;
    };
    words.forEach(pushWord);
    if (cur) out.push(cur);
    if (out.length > lines) {
      var rest = out.slice(lines - 1).join(' ');
      out = out.slice(0, lines - 1);
      out.push(clip(rest + '…', maxW, o).replace(/……$/, '…'));
    }
    return out;
  }

  // ---------- 움직임 ----------
  var timers = [], frames = [], anims = [];
  function stopMotion() {
    timers.forEach(clearTimeout); timers = [];
    frames.forEach(cancelAnimationFrame); frames = [];
    anims.forEach(function (a) { try { a.cancel(); } catch (e) { /* 이미 지워짐 */ } }); anims = [];
  }

  function makeCtx(data, info, still) {
    var ctx = {
      version: VERSION,
      W: 0, H: 0, narrow: geo.narrow, scale: geo.scale, embed: FLAG.embed, bare: FLAG.bare, still: still, calm: root.hasAttribute('data-calm'),
      svg: dom.svg, plot: dom.plot, data: data,
      more: info.more, dropped: info.dropped,
      numScale: cssNum(dom.stage, '--num-size-scale', 1),
      clamp: clamp, div: div, extent: extent, ticks: ticks, niceStep: niceStep, linear: linear, band: band, point: point,
      dodge: dodge, mix: mix, h: h
    };
    ctx.W = dom.plot.clientWidth;
    ctx.H = dom.plot.clientHeight;
    ctx.fmt = makeFmt(data);
    ctx.focus = makeFocus(data);
    ctx.el = function (name, attrs, parent) { return el(name, attrs, parent || dom.svg); };
    ctx.measure = measure;
    ctx.clip = clip;
    ctx.wrap = wrap;
    /* 글자 하한: 좁은 판 18, 넓은 판 12(그리는 좌표) */
    ctx.fs = function (px) { return Math.round(Math.max(px, geo.narrow ? NARROW_FLOOR : WIDE_FLOOR)); };
    /* 강조 숫자 크기: 테마의 --num-size-scale을 곱함 */
    ctx.num = function (px) { return ctx.fs(px * ctx.numScale); };
    ctx.moreText = function (key) { var n = info.more[key || info.primary]; return n ? '외 ' + n + '개' : ''; };

    /* 글자 요소. o: x y size cls anchor(start|middle|end) baseline(central|auto|hanging) maxW lines lineHeight weight keep(기본 true: 그림 칸 안으로 밀어 넣음) */
    ctx.text = function (parent, str, o) {
      o = o || {};
      var size = o.size || ctx.fs(16), st = { size: size, cls: o.cls, weight: o.weight };
      var anchor = o.anchor || 'start';
      var lines = o.lines > 1 && o.maxW ? wrap(str, o.maxW, st, o.lines) : [o.maxW ? clip(str, o.maxW, st) : (str === undefined || str === null ? '' : String(str))];
      var x = o.x || 0, y = o.y || 0;
      var w = lines.reduce(function (m, s) { return Math.max(m, measure(s, st)); }, 0);
      if (o.keep !== false && ctx.W > 0) {
        var left = anchor === 'end' ? x - w : anchor === 'middle' ? x - w / 2 : x;
        if (w >= ctx.W) left = 0;
        else if (left < 0) x -= left;
        else if (left + w > ctx.W) x -= left + w - ctx.W;
        if (w >= ctx.W) x = anchor === 'end' ? w : anchor === 'middle' ? w / 2 : 0;
      }
      var t = el('text', { class: o.cls || null, x: x, y: y, 'text-anchor': anchor, 'dominant-baseline': o.baseline || 'central' }, parent || dom.svg);
      t.style.fontSize = size + 'px';
      if (o.weight) t.style.fontWeight = o.weight;
      if (lines.length <= 1) t.textContent = lines[0] || '';
      else {
        var lh = size * (o.lineHeight || 1.25), first = (o.baseline || 'central') === 'central' ? -(lines.length - 1) * lh / 2 : 0;
        lines.forEach(function (s, i) { var sp = el('tspan', { x: x, dy: i ? lh : first }, t); sp.textContent = s; });
      }
      if (o.value !== undefined) t.setAttribute('data-value', o.value);
      t.vizW = w;
      t.vizLines = lines.length;
      return t;
    };

    /* 지시선 + 이름표(상자 선택). o: x y(가리키는 점) tx ty(이름표 자리) text size cls anchor box dot maxW */
    ctx.callout = function (parent, o) {
      var g = el('g', { class: 'viz-callout' }, parent || dom.svg);
      var anchor = o.anchor || (o.tx >= o.x ? 'start' : 'end');
      var gap = o.gap === undefined ? 6 : o.gap;
      el('polyline', { class: 'viz-lead', points: o.x + ',' + o.y + ' ' + o.tx + ',' + o.ty }, g);
      if (o.dot !== false) el('circle', { class: 'viz-dot', cx: o.x, cy: o.y, r: o.r || 3 }, g);
      var size = o.size || ctx.fs(16);
      var tx = o.tx + (anchor === 'start' ? gap : anchor === 'end' ? -gap : 0);
      var box = o.box ? el('rect', { class: 'viz-callout-box' }, g) : null;
      var t = ctx.text(g, o.text, { x: tx, y: o.ty, size: size, cls: 'viz-callout-text' + (o.cls ? ' ' + o.cls : ''), anchor: anchor, maxW: o.maxW, lines: o.lines });
      if (box) {
        var pad = size * 0.4, bw = t.vizW + pad * 2, bh = size * 1.25 * t.vizLines + pad;
        var bx = (anchor === 'start' ? tx : anchor === 'end' ? tx - t.vizW : tx - t.vizW / 2) - pad;
        box.setAttribute('x', bx); box.setAttribute('y', o.ty - bh / 2);
        box.setAttribute('width', bw); box.setAttribute('height', bh); box.setAttribute('rx', size * 0.25);
      }
      return g;
    };

    /* 기준선 + 이름표. o: x1 y1 x2 y2 label size at(end|start) cls */
    ctx.refline = function (parent, o) {
      var g = el('g', { class: 'viz-refline' }, parent || dom.svg);
      el('line', { class: 'viz-ref' + (o.cls ? ' ' + o.cls : ''), x1: o.x1, y1: o.y1, x2: o.x2, y2: o.y2 }, g);
      if (o.label) {
        var atEnd = o.at !== 'start', size = o.size || ctx.fs(14), horiz = Math.abs(o.y2 - o.y1) < 1;
        var px = atEnd ? o.x2 : o.x1, py = atEnd ? o.y2 : o.y1;
        ctx.text(g, o.label, horiz
          ? { x: px, y: py - size * 0.8, size: size, cls: 'viz-ref-text', anchor: atEnd ? 'end' : 'start', maxW: o.maxW }
          : { x: px + 6, y: py + (atEnd ? 0 : size * 0.6), size: size, cls: 'viz-ref-text', anchor: 'start', maxW: o.maxW });
      }
      return g;
    };

    /* 괄호. 세로: o.x y1 y2 side(1 오른쪽|-1 왼쪽) w label. 가로: o.y x1 x2 side(1 아래|-1 위) */
    ctx.bracket = function (parent, o) {
      var g = el('g', { class: 'viz-bracket-g' }, parent || dom.svg);
      var s = o.side === -1 ? -1 : 1, w = o.w || 8, size = o.size || ctx.fs(14), d;
      if (o.x1 !== undefined) {
        d = 'M' + o.x1 + ' ' + o.y + 'v' + s * w + 'H' + o.x2 + 'v' + -s * w + 'M' + (o.x1 + o.x2) / 2 + ' ' + (o.y + s * w) + 'v' + s * w / 2;
        el('path', { class: 'viz-bracket', d: d }, g);
        if (o.label) ctx.text(g, o.label, { x: (o.x1 + o.x2) / 2, y: o.y + s * (w * 1.5 + size * 0.75), size: size, cls: 'viz-bracket-text', anchor: 'middle', maxW: o.maxW });
      } else {
        d = 'M' + o.x + ' ' + o.y1 + 'h' + s * w + 'V' + o.y2 + 'h' + -s * w + 'M' + (o.x + s * w) + ' ' + (o.y1 + o.y2) / 2 + 'h' + s * w / 2;
        el('path', { class: 'viz-bracket', d: d }, g);
        if (o.label) ctx.text(g, o.label, { x: o.x + s * (w * 1.5 + 6), y: (o.y1 + o.y2) / 2, size: size, cls: 'viz-bracket-text', anchor: s > 0 ? 'start' : 'end', maxW: o.maxW });
      }
      return g;
    };

    /* 등장. kind: grow(axis x|y, origin left|bottom|center) draw(선 그리기) fade(dx dy) count(data-value 또는 values까지 세기)
       끝 시각(ms)을 돌려줌. still이면 끝 상태로 두고 0 */
    ctx.enter = function (nodes, o) {
      o = o || {};
      nodes = [].concat(nodes || []).filter(Boolean);
      var kind = o.kind || 'fade', stagger = o.stagger || 0, delay = o.delay || 0;
      var dur = o.duration || (kind === 'draw' ? 1200 : kind === 'count' ? 900 : 500);
      var ease = o.easing || 'cubic-bezier(.2,.7,.2,1)';
      if (ctx.still || !nodes.length || typeof Element.prototype.animate !== 'function') return 0;
      nodes.forEach(function (n, i) {
        var d = delay + i * stagger, a = null;
        if (kind === 'grow') {
          var axisY = o.axis === 'y';
          n.style.transformBox = 'fill-box';
          n.style.transformOrigin = o.origin === 'center' ? '50% 50%' : axisY ? '50% 100%' : '0 50%';
          a = n.animate([{ transform: axisY ? 'scaleY(0)' : 'scaleX(0)' }, { transform: 'none' }], { duration: dur, delay: d, easing: ease, fill: 'backwards' });
        } else if (kind === 'draw') {
          var L = n.getTotalLength ? n.getTotalLength() : 0, old = n.style.strokeDasharray;
          if (!(L > 0)) return;
          n.style.strokeDasharray = L;
          a = n.animate([{ strokeDashoffset: L }, { strokeDashoffset: 0 }], { duration: dur, delay: d, easing: ease, fill: 'backwards' });
          a.onfinish = function () { n.style.strokeDasharray = old; };
        } else if (kind === 'count') {
          var to = o.values ? Number(o.values[i]) : Number(n.getAttribute('data-value'));
          var f = o.format || ctx.fmt, final = n.textContent;
          if (!isFinite(to)) return;
          var t0 = null;
          var step = function (now) {
            if (t0 === null) t0 = now;
            var p = clamp((now - t0 - d) / dur, 0, 1), e = 1 - Math.pow(1 - p, 3);
            n.textContent = p >= 1 ? final : f(to * e);
            if (p < 1) frames.push(requestAnimationFrame(step));
          };
          n.textContent = f(0);
          frames.push(requestAnimationFrame(step));
          return;
        } else {
          var from = { opacity: 0 };
          if (o.dx || o.dy) from.transform = 'translate(' + (o.dx || 0) + 'px,' + (o.dy || 0) + 'px)';
          a = n.animate([from, { opacity: 1, transform: 'none' }], { duration: dur, delay: d, easing: o.easing || 'ease-out', fill: 'backwards' });
        }
        if (a) anims.push(a);
      });
      return delay + Math.max(0, nodes.length - 1) * stagger + dur;
    };

    /* ms 뒤에 fn. still이면 바로 */
    ctx.after = function (ms, fn) {
      if (ctx.still || !(ms > 0)) { fn(); return; }
      timers.push(setTimeout(fn, ms));
    };

    // ---------- v1.1 테마 부품: 강조 면, 표식 안 숫자, 표식 안 이름 ----------
    var cssVar = function (name) { return getComputedStyle(dom.stage).getPropertyValue(name).trim(); };
    ctx.theme = root.getAttribute('data-theme');
    ctx.css = cssVar;
    var defs = null;
    function paints() {
      if (defs) return defs;
      defs = el('defs', null, dom.svg);
      var offs = [0, 0.36, 0.66, 0.86, 1];
      var lin = function (id, x1, y1, x2, y2) {
        var g = el('linearGradient', { id: id, x1: x1, y1: y1, x2: x2, y2: y2 }, defs);
        offs.forEach(function (o, i) { el('stop', { offset: o, class: 'viz-stop s' + (i + 1) }, g); });
      };
      lin('viz-paint-x', 0, 0, 1, 0);
      lin('viz-paint-y', 0, 1, 0, 0);
      var rad = function (id, cx, cy, r, cls) {
        var g = el('radialGradient', { id: id, cx: cx, cy: cy, r: r }, defs);
        el('stop', { offset: 0, class: 'viz-stop ' + cls }, g);
        el('stop', { offset: 1, class: 'viz-stop ' + cls + ' end' }, g);
      };
      rad('viz-paint-o1', 0.88, -0.1, 0.75, 'o1');
      rad('viz-paint-o2', 1.04, 1.04, 0.6, 'o2');
      return defs;
    }
    /* 강조 면. shape: {x y w h r} 사각 또는 {d} 경로. o.dir 'x'(끝이 밝음) | 'y'(위가 밝음). 테마 --focus-style: beam mesh solid
       o.soft: 옅은 강조 면(목표까지 남은 틈, 비교 기준 칸). 그림자·빛줄기 없음, 위 글자는 바탕 글자색(onClass → on-bg) */
    ctx.focusFill = function (parent, shape, o) {
      o = o || {};
      var plinth = null;
      /* v1.4 줄기·받침: {stem:{x y w h}, plinth:{x y w h}, side, r, fillet, cap} → 한 몸 경로. 반환 g.vizPlinth = 숫자 받침 상자 */
      if (shape && shape.stem && shape.plinth) { plinth = shape.plinth; shape = { d: stemPath(shape) }; }
      var style = cssVar('--focus-style') || 'solid', dir = o.dir === 'y' ? 'y' : 'x', soft = !!o.soft;
      var g = el('g', { class: 'viz-focus is-' + style + (soft ? ' is-soft' : '') }, parent || dom.svg);
      var mk = function (cls, fill, host) {
        var a = shape.d !== undefined
          ? el('path', { d: shape.d, class: cls }, host || g)
          : el('rect', { x: shape.x, y: shape.y, width: Math.max(0, shape.w), height: Math.max(0, shape.h), rx: shape.r === undefined ? null : shape.r, class: cls }, host || g);
        if (fill) a.setAttribute('fill', fill);
        return a;
      };
      if (style === 'solid') mk('viz-focus-face' + (soft ? ' viz-soft' : ''));
      else {
        paints();
        mk('viz-focus-face', 'url(#viz-paint-' + dir + ')');
        if (style === 'mesh' && !soft) { mk('viz-focus-over', 'url(#viz-paint-o1)'); mk('viz-focus-over', 'url(#viz-paint-o2)'); }
        /* 빛줄기는 가로 면(dir x)의 밝은 끝에만. 면 모양으로 잘라 둥근 모서리를 따라감. 세로 면 윗선은 긋지 않음(12-14 반려) */
        if (style === 'beam' && !soft && dir === 'x' && shape.d === undefined && shape.w > 6 && shape.h > 0) {
          var cid = 'viz-clip-' + (++clipSeq);
          var cp = el('clipPath', { id: cid }, defs);
          mk(null, null, cp);
          var eg = el('g', { class: 'viz-focus-edge' }, g);
          el('rect', { x: shape.x + shape.w - 3, y: shape.y, width: 3, height: Math.max(0, shape.h), 'clip-path': 'url(#' + cid + ')' }, eg);
        }
      }
      g.vizStyle = style; g.vizDir = dir; g.vizShape = shape; g.vizSoft = soft;
      if (plinth) g.vizPlinth = { x: plinth.x, y: plinth.y, w: plinth.w, h: plinth.h };
      return g;
    };

    /* v1.4 줄기·받침 경로. side: 받침이 줄기의 어느 쪽에 붙는지 'bottom'(기본)|'top'|'right'|'left'.
       줄기 끝(받침 반대쪽)은 반원(cap: 'round' 기본 | 'square'), 받침 모서리 r(기본 14), 이음 굽이 fillet(기본 12) */
    function stemPath(sh) {
      var side = sh.side || 'bottom', vert = side === 'bottom' || side === 'top', flip = side === 'top' || side === 'left';
      var S = sh.stem, B = sh.plinth;
      /* 기준 틀: u = 줄기 폭 방향, v = 줄기 길이 방향(받침 쪽이 +) */
      var U = function (r) { return vert ? [r.x, r.x + r.w] : [r.y, r.y + r.h]; };
      var V = function (r) { return vert ? [r.y, r.y + r.h] : [r.x, r.x + r.w]; };
      var su = U(S), bu = U(B), sv = V(S), bv = V(B);
      var tip, v0, v1;
      if (!flip) { tip = sv[0]; v0 = bv[0]; v1 = bv[1]; }
      else { tip = -sv[1]; v0 = -bv[1]; v1 = -bv[0]; }
      var P = function (u, v) { var vv = flip ? -v : v; return vert ? u + ',' + vv : vv + ',' + u; };
      var mirror = (vert ? 0 : 1) ^ (flip ? 1 : 0);   // 축 바꿈·뒤집기 수가 홀수면 호 방향이 바뀜
      var s0 = su[0], s1 = su[1], b0 = bu[0], b1 = bu[1];
      var rs = (s1 - s0) / 2, rb = sh.r === undefined ? 14 : Math.max(0, sh.r);
      rb = Math.min(rb, (b1 - b0) / 2, (v1 - v0) / 2);
      var fl = Math.max(0, Math.min(sh.fillet === undefined ? 12 : sh.fillet, (s0 - b0) * 0.8, (b1 - s1) * 0.8, (v0 - tip) * 0.5));
      var round = sh.cap !== 'square';
      var d = 'M' + P(s0, tip + (round ? rs : 0));
      d += round ? 'A' + rs + ',' + rs + ' 0 0 ' + (mirror ? 0 : 1) + ' ' + P(s1, tip + rs) : 'L' + P(s1, tip);
      d += 'L' + P(s1, v0 - fl) + 'Q' + P(s1, v0) + ' ' + P(s1 + fl, v0);
      d += 'L' + P(b1 - rb, v0) + 'Q' + P(b1, v0) + ' ' + P(b1, v0 + rb);
      d += 'L' + P(b1, v1 - rb) + 'Q' + P(b1, v1) + ' ' + P(b1 - rb, v1);
      d += 'L' + P(b0 + rb, v1) + 'Q' + P(b0, v1) + ' ' + P(b0, v1 - rb);
      d += 'L' + P(b0, v0 + rb) + 'Q' + P(b0, v0) + ' ' + P(b0 + rb, v0);
      d += 'L' + P(s0 - fl, v0) + 'Q' + P(s0, v0) + ' ' + P(s0, v0 - fl) + 'Z';
      return d;
    }
    ctx.stemPath = stemPath;

    /* v1.4 강조 연결선 stroke: 강조로 들어오는 선만. o: x1 y1 x2 y2(선 시작 → 강조 표식 쪽, 사용자 좌표) 또는 dir 'x'|'y'(선마다 자기 상자 기준).
       테마 강조 단계(--focus-1 → --focus-4)를 따라감. solid 테마·차분 모드는 --mark-focus 단색. 반환: stroke 값 문자열 'url(#…)' */
    var strokeSeq = 0;
    ctx.focusStroke = function (o) {
      o = o || {};
      var style = cssVar('--focus-style') || 'solid';
      if (style === 'solid') return 'var(--mark-focus)';
      paints();
      var id = 'viz-stroke-' + (++strokeSeq), a;
      if (finite(o.x1) && finite(o.x2) && finite(o.y1) && finite(o.y2)) a = { id: id, gradientUnits: 'userSpaceOnUse', x1: o.x1, y1: o.y1, x2: o.x2, y2: o.y2 };
      else a = o.dir === 'y' ? { id: id, x1: 0, y1: 1, x2: 0, y2: 0 } : { id: id, x1: 0, y1: 0, x2: 1, y2: 0 };
      var lg = el('linearGradient', a, defs);
      el('stop', { offset: 0, class: 'viz-stop ' + (o.from || 's1') }, lg);
      el('stop', { offset: 1, class: 'viz-stop ' + (o.to || 's4') }, lg);
      return 'url(#' + id + ')';
    };

    /* v1.4 화살촉. o: x y(촉 끝) angle(도, 0 = 오른쪽) 또는 from{x y}(선이 오는 점) 또는 dir 'right'|'left'|'up'|'down'.
       size(기본 fs(10)) width(밑변/길이 비, 기본 .9) cls(기본 'viz-arrow', 강조는 'viz-arrow is-focus') fill(stroke 값을 그대로, 예 focusStroke 반환값)
       반환 path. 선 끝은 촉 길이만큼 덜 그으면 깔끔함(반환 path.vizLen) */
    ctx.arrowHead = function (parent, o) {
      o = o || {};
      var size = o.size || ctx.fs(10), wr = o.width === undefined ? 0.9 : o.width, ang;
      if (finite(o.angle)) ang = o.angle * Math.PI / 180;
      else if (o.from) ang = Math.atan2(o.y - o.from.y, o.x - o.from.x);
      else ang = { right: 0, down: Math.PI / 2, left: Math.PI, up: -Math.PI / 2 }[o.dir || 'right'] || 0;
      var c = Math.cos(ang), sn = Math.sin(ang), hw = size * wr / 2;
      var bx = o.x - c * size, by = o.y - sn * size;
      var pt = function (x, y) { return (+x.toFixed(2)) + ',' + (+y.toFixed(2)); };
      var d = 'M' + pt(o.x, o.y) + 'L' + pt(bx - sn * hw, by + c * hw) + 'L' + pt(bx + c * size * 0.18, by + sn * size * 0.18) + 'L' + pt(bx + sn * hw, by - c * hw) + 'Z';
      var p = el('path', { d: d, class: o.cls || 'viz-arrow' }, parent || dom.svg);
      if (o.fill) p.style.fill = o.fill;
      p.vizLen = size * 0.82;
      return p;
    };
    var clipSeq = 0;
    var numFmt = function (v, o) {
      if (typeof v === 'string') return v;
      var t = ctx.fmt(Math.abs(v), { unit: false, digits: o.digits === undefined ? 1 : o.digits, format: o.format });
      return (v < 0 ? '−' : o.sign && v > 0 ? '+' : '') + t;
    };
    /* 강조 면 위 글자색 클래스. 빛 면(beam) 위에서는 밝은 쪽에 놓인 글자만 어두운 색. 옅은 면(soft) 위는 바탕 글자색 */
    var onClass = function (on, x, y) {
      if (!on) return 'on-bg';
      if (on === 'mark') return 'on-mark';
      if (on.vizSoft) return 'on-bg';
      if (on.vizStyle !== 'beam' || !on.vizShape) return 'on-focus';
      var s = on.vizShape;
      if (s.d !== undefined) { var bb = on.getBBox(); s = { x: bb.x, y: bb.y, w: bb.width, h: bb.height }; }
      var bright = on.vizDir === 'x' ? x > s.x + s.w * 0.62 : y < s.y + s.h * 0.35;
      return bright ? 'on-focus on-hi' : 'on-focus';
    };
    /* 조각용: ctx.onClass(focusFill 반환값, x, y) → 'on-focus' | 'on-focus on-hi' | 'on-bg'. 좌표를 빼면 어두운 쪽 기준 */
    ctx.onClass = onClass;

    /* 글자 상자 비율: 기준선(alphabetic) 위 a, 아래 d(글자 크기 대비). 대문자·숫자 높이 0.74와 달리 실제 상자 */
    var boxOf = function (cls) {
      var key = 'box|' + cls;
      if (mcache.has(key)) return mcache.get(key);
      var t = el('text', { class: cls, x: 0, y: 0, 'dominant-baseline': 'alphabetic' }, dom.measure);
      t.style.fontSize = '100px';
      t.textContent = '0';
      var bb = null;
      try { bb = t.getBBox(); } catch (e) { bb = null; }
      dom.measure.removeChild(t);
      var m = bb && bb.height > 0 ? { a: clamp(-bb.y / 100, 0.74, 1.3), d: clamp((bb.y + bb.height) / 100, 0, 0.6) } : { a: 0.95, d: 0.25 };
      mcache.set(key, m);
      return m;
    };
    /* 단위 글자 크기: 숫자 × 비율, 화면 11px 밑으로 안 내려가게 하한(숫자보다 크지는 않음) */
    var unitSize = function (N, ratio) {
      var floor = Math.max(ctx.fs(12), 11.5 / (geo.scale || 1));
      return Math.min(N, Math.max(N * ratio, floor));
    };

    /* 표식 안 숫자. o: box{x y w h} value unit label sub pre align('bl'|'br'|'tl'|'tr'|'split'|'side'|테마 --num-align. 넓은 면의 bl은 side로)
       on(focusFill 반환값|'mark') out('end'|'top'|'none') max min sign digits shrink(기본 true: 안 들어가면 sub → label → pre 순으로 덜어 내며 다시 넣음)
       반환 {g, inside, size, box(숫자 대문자 높이 상자), glyph(숫자 실제 글자 상자), block(이름·딸린 글 포함), dropped(뺀 키 목록)} */
    var calmScale = function () { var k = parseFloat(cssVar('--num-calm')); return k > 0 && k < 1 ? k : 1; };
    ctx.numberIn = function (parent, o) {
      var p = planNum(o), dropped = [];
      if (!p.inside && o.shrink !== false) {
        var cur = Object.assign({}, o);
        ['sub', 'label', 'pre'].some(function (k) {
          if (!cur[k]) return false;
          cur[k] = undefined; dropped.push(k);
          var q = planNum(cur);
          if (q.inside) { p = q; return true; }
          return false;
        });
        if (!p.inside) dropped = [];
      }
      var res = drawNum(parent, p);
      res.dropped = dropped;
      return res;
    };

    function planNum(o) {
      var b = o.box;
      var align = o.align || cssVar('--num-align') || 'bl';
      var center = align === 'center';
      if (align === 'split' && b.w < b.h * 2.2) align = 'bl';
      if (align === 'bl' && (o.label || o.sub) && b.w > b.h * 2.6) align = 'side';  // 넓은 면: 이름·딸린 글을 숫자 오른쪽에
      var top = align === 'tl' || align === 'tr';
      var ratio = parseFloat(cssVar('--num-unit-ratio')) || 0.4;
      var nmax = o.max || (o.kind === 'diagram' ? ctx.num(92) : ctx.num(parseFloat(cssVar('--num-max')) || 180)), nmin = o.min || ctx.fs(36);
      var num = numFmt(o.value, o), unit = o.unit || '';
      var pad = clamp(Math.min(b.w, b.h) * 0.09, 10, 34);
      var ls = ctx.fs(parseFloat(cssVar('--num-label-size')) || 24), ss = ctx.fs(Math.max(14, ls * 0.75));
      var wOf = function (N) { return measure(num, { size: N, cls: 'viz-num' }) + (unit ? measure(unit, { size: unitSize(N, ratio), cls: 'viz-num-unit' }) + N * 0.04 : 0); };
      var preW = o.pre ? measure(o.pre, { size: ss, cls: 'viz-in-sub' }) + ss * 0.5 : 0;
      /* v1.4 labelLines: 이름을 어절로 n줄(기본 1)까지 접음 */
      var labs = o.label ? [o.label] : [];
      if (o.label && o.labelLines > 1) {
        var lmw = o.labelMaxW || (align === 'split' || align === 'side' ? b.w * 0.42 - pad : b.w - pad * 2);
        labs = wrap(o.label, Math.max(ls * 2, lmw), { size: ls, cls: 'viz-in-name' }, o.labelLines | 0);
        if (!labs.length) labs = [o.label];
      }
      var nl = labs.length || 1;
      var topH = (o.label ? ls * 1.3 * nl : 0) + (o.sub ? ss * 1.45 : 0);
      var labW = Math.max(o.label ? labs.reduce(function (m, s) { return Math.max(m, measure(s, { size: ls, cls: 'viz-in-name' })); }, 0) : 0, o.sub ? measure(o.sub, { size: ss, cls: 'viz-in-sub' }) : 0);
      var M = boxOf('viz-num');
      var availW = align === 'split' || align === 'side' ? b.w - pad * 3 - labW - preW : b.w - pad * 2 - preW;
      /* 세로로 들어가는지: 숫자 실제 글자 상자(위 a, 아래 d)가 box 안, 대문자 높이 위아래에 pad */
      var vfit = function (N) {
        var A = M.a * N, D = M.d * N, cap = 0.74 * N;
        if (align === 'split') return A + D <= b.h && cap <= b.h - pad * 2;
        if (center) return pad + (topH ? topH + pad * 0.3 : 0) + Math.max(A, cap + pad) - pad + Math.max(D, pad) <= b.h;
        if (top) return Math.max(pad + cap, A) + (topH ? Math.max(D, pad * 0.3) + topH + pad : Math.max(D, pad)) <= b.h;
        var bot = Math.max(pad, D);
        if (topH && align !== 'side') return bot + A + pad * 0.3 + topH + pad <= b.h;
        return bot + Math.max(cap + pad, A) <= b.h;
      };
      var fits = function (N) { return vfit(N) && wOf(N) <= availW; };
      var lo = 0, hi = Math.max(0, Math.floor(nmax));
      while (lo < hi) { var m = Math.ceil((lo + hi) / 2); if (fits(m)) lo = m; else hi = m - 1; }
      var N = lo, inside = N >= nmin && labW <= b.w - pad * 2;
      /* 차분 모드: 들어가는 가장 큰 크기에 --num-calm(기본 1)을 곱해 주인공 조각과 위계를 가름. 안/밖 판정은 줄이기 전 크기로 */
      var calmK = calmScale();
      if (calmK < 1 && N > 0) N = Math.max(Math.round(N * calmK), Math.min(N, ctx.fs(20)));
      return {
        o: o, b: b, align: align, top: top, ratio: ratio, nmax: nmax, num: num, unit: unit, pad: pad, ls: ls, ss: ss,
        wOf: wOf, preW: preW, topH: topH, labW: labW, M: M, N: N, labs: labs, nl: nl, center: center,
        inside: inside
      };
    }

    function drawNum(parent, p) {
      var o = p.o, b = p.b, align = p.align, N = p.N, pad = p.pad, ls = p.ls, ss = p.ss, wOf = p.wOf, preW = p.preW, topH = p.topH, labW = p.labW, num = p.num, unit = p.unit;
      var g = el('g', { class: 'viz-numin' }, parent || dom.svg);
      var res = { g: g, inside: p.inside, size: N };
      var put = function (s, x, y, cls, size, anchor, base) {
        return ctx.text(g, s, { x: x, y: y, size: size, cls: cls, anchor: anchor || 'start', baseline: base || 'alphabetic', keep: false });
      };
      var bigText = function (x, y, Nn, anchor, cls) {
        var t = el('text', { class: 'viz-num ' + cls, x: x, y: y, 'text-anchor': anchor, 'dominant-baseline': 'alphabetic' }, g);
        t.style.fontSize = Nn + 'px';
        var a = el('tspan', null, t); a.textContent = num;
        if (unit) { var u = el('tspan', { class: 'viz-num-unit', dx: Nn * 0.04 }, t); u.style.fontSize = unitSize(Nn, p.ratio) + 'px'; u.textContent = unit; }
        return t;
      };
      if (!p.inside) {
        var out = o.out || 'end';
        if (out === 'none') { g.remove(); res.g = null; return res; }
        var No = Math.max(ctx.fs(20), Math.round(Math.min(o.outSize || ctx.num(56), p.nmax) * calmScale()));
        var w = wOf(No);
        if (out === 'top') {
          var yb = b.y - (o.label ? ls * 1.2 : 0) - No * 0.18;
          bigText(b.x, yb, No, 'start', 'on-bg');
          if (o.label) put(o.label, b.x, b.y - ls * 0.35, 'viz-in-name on-bg', ls);
          res.box = { x: b.x, y: yb - No * 0.74, w: w, h: b.y - yb + No * 0.74 };
        } else {
          var x0 = b.x + b.w + pad * 0.6, cy = b.y + b.h / 2;
          bigText(x0, cy + No * 0.36, No, 'start', 'on-bg');
          if (o.label) put(o.label, x0 + w + ls * 0.5, cy + ls * 0.35, 'viz-in-name on-bg', ls);
          res.box = { x: x0, y: cy - No * 0.4, w: w, h: No * 0.8 };
        }
        res.block = res.box;
        res.glyph = res.box;
        return res;
      }
      var A = p.M.a * N, D = p.M.d * N, cap = 0.74 * N;
      var x, y, anchor = 'start', cls, ty, nl = p.nl || 1;
      /* 이름 줄: 1줄이면 v1.3 과 같은 자리, labelLines 로 접히면 줄마다 ls*1.3 씩 */
      var putLab = function (x0, y0, base, a, up) {
        if (!o.label) return;
        if (nl <= 1) { put(o.label, x0, y0, 'viz-in-name ' + base, ls, a); return; }
        p.labs.forEach(function (s, i) { put(s, x0, y0 + (up ? -(nl - 1 - i) : i) * ls * 1.3, 'viz-in-name ' + base, ls, a); });
      };
      if (p.center) {
        var cxm = b.x + b.w / 2, blockH = (topH ? topH + pad * 0.3 : 0) + A + D;
        var top0 = b.y + Math.max(0, (b.h - blockH) / 2);
        if (o.label) putLab(cxm, top0 + ls * 0.95, onClass(o.on, cxm, top0), 'middle');
        if (o.sub) put(o.sub, cxm, top0 + (o.label ? ls * 1.3 * nl : 0) + ss * 1.05, 'viz-in-sub ' + onClass(o.on, cxm, top0), ss, 'middle');
        y = top0 + (topH ? topH + pad * 0.3 : 0) + A;
        x = cxm + preW / 2; anchor = 'middle';
        if (o.pre) put(o.pre, x - wOf(N) / 2 - ss * 0.5, y, 'viz-in-sub ' + onClass(o.on, cxm, y), ss, 'end');
        cls = onClass(o.on, cxm, y - N * 0.37);
        bigText(x, y, N, anchor, cls);
        var wN = wOf(N), bwc = Math.max(wN + preW, labW);
        res.box = { x: x - wN / 2, y: y - cap, w: wN, h: cap };
        res.glyph = { x: x - wN / 2, y: y - A, w: wN, h: A + D };
        res.block = { x: cxm - bwc / 2, y: top0, w: bwc, h: blockH };
        return res;
      }
      if (align === 'split') {
        var cy2 = b.y + b.h / 2, lx = b.x + pad;
        var ly = cy2 - (topH / 2);
        putLab(lx, ly + ls * 0.95, onClass(o.on, lx, cy2));
        if (o.sub) put(o.sub, lx, ly + (o.label ? ls * 1.3 * nl : 0) + ss * 1.05, 'viz-in-sub ' + onClass(o.on, lx, cy2), ss);
        x = b.x + b.w - pad; y = clamp(cy2 + N * 0.37, b.y + A, b.y + b.h - D); anchor = 'end';
      } else if (align === 'side') {
        x = b.x + pad + preW; y = b.y + b.h - Math.max(pad, D);
        if (o.pre) put(o.pre, b.x + pad, y, 'viz-in-sub ' + onClass(o.on, b.x + pad, y), ss);
        var sx = x + wOf(N) + pad * 0.8, sy = y - (o.sub ? ss * 0.2 : 0);
        if (o.sub) put(o.sub, sx, sy, 'viz-in-sub ' + onClass(o.on, sx, sy), ss);
        putLab(sx, sy - (o.sub ? ss * 1.45 : 0), onClass(o.on, sx, sy), undefined, true);
      } else {
        var right = align === 'br' || align === 'tr';
        x = right ? b.x + b.w - pad : b.x + pad + preW; anchor = right ? 'end' : 'start';
        var tx = right ? b.x + b.w - pad : b.x + pad, ta = right ? 'end' : 'start';
        if (p.top) {
          y = b.y + Math.max(pad + cap, A);
          ty = y + Math.max(D, pad * 0.3);  // 이름·딸린 글은 숫자 바로 아래에 붙여 한 덩어리로
        } else {
          y = b.y + b.h - Math.max(pad, D);
          ty = y - A - pad * 0.3 - topH;  // 이름·딸린 글은 숫자 바로 위에 붙여 한 덩어리로
        }
        putLab(tx, ty + ls * 0.95, onClass(o.on, tx, ty), ta);
        if (o.sub) put(o.sub, tx, ty + (o.label ? ls * 1.3 * nl : 0) + ss * 1.05, 'viz-in-sub ' + onClass(o.on, tx, ty), ss, ta);
        if (o.pre) put(o.pre, (right ? x - wOf(N) - ss * 0.5 : b.x + pad), y, 'viz-in-sub ' + onClass(o.on, b.x + pad, y), ss, right ? 'end' : 'start');
      }
      cls = onClass(o.on, anchor === 'end' ? x - wOf(N) / 2 : x + wOf(N) / 2, y - N * 0.37);
      bigText(x, y, N, anchor, cls);
      var nx = anchor === 'end' ? x - wOf(N) : x;
      res.box = { x: nx, y: y - cap, w: wOf(N), h: cap };
      res.glyph = { x: nx, y: y - A, w: wOf(N), h: A + D };
      /* block: 이름·딸린 글·숫자를 합친 영역(무늬 지우기용) */
      if (p.top) {
        var bwt = Math.max(wOf(N) + preW, labW);
        res.block = { x: anchor === 'end' ? x - bwt : b.x + pad, y: y - A, w: bwt, h: A + (topH ? Math.max(D, pad * 0.3) + topH : D) };
        return res;
      }
      var bw = align === 'side' ? wOf(N) + preW + pad * 0.8 + labW : Math.max(wOf(N) + preW, labW), bh = align === 'split' ? b.h - pad * 2 : align === 'side' ? cap : (topH ? A + topH + pad * 0.3 : cap);
      res.block = { x: anchor === 'end' ? x - bw : b.x + pad, y: align === 'split' ? b.y + pad : y - Math.max(bh, align === 'side' ? topH : 0), w: align === 'split' ? b.w - pad * 2 : bw, h: Math.max(bh, align === 'side' ? topH : 0) };
      return res;
    }

    /* 비강조 표식 안 이름·값. o: box label value unit step(1-5) on(강조 면 위면 focusFill 반환값) size layout('row'|'stack'|테마 --label-layout) out('end'|'none')
       lines(2: 이름을 두 줄까지 접어 넣음) dir('y': 세로 막대. 안 들어가면 막대 위로) split(true: 이름은 막대 시작 쪽, 값은 막대 끝 바깥)
       반환 {g, inside, at('in'|'out'|'split'|'none')} */
    ctx.labelIn = function (parent, o) {
      var b = o.box, g = el('g', { class: 'viz-labin' }, parent || dom.svg);
      var size = ctx.fs(o.size || parseFloat(cssVar('--in-label-size')) || 16), vs = ctx.fs(size * 1.15);
      var lab = o.label === undefined || o.label === null ? '' : String(o.label);
      var val = o.value === undefined || o.value === null ? '' : numFmt(o.value, o) + (o.unit ? String(o.unit) : '');
      /* o.on(focusFill 반환값)을 주면 강조 면 위 글자색(--on-focus 계열), 없으면 명도 단계 글자색 */
      var on = o.on ? onClass(o.on, b.x + Math.min(b.w, b.h) * 0.25, b.y + b.h / 2) : 'on-s' + clamp(o.step || 1, 1, 5);
      var lst = { size: size, cls: 'viz-in-label' }, vst = { size: vs, cls: 'viz-in-value' };
      var lw = lab ? measure(lab, lst) : 0, vw = val ? measure(val, vst) : 0;
      var pad = clamp(Math.min(b.w, b.h) * 0.25, 6, 16);
      var layout = o.layout || cssVar('--label-layout') || 'row';
      var t = function (s, x, y, cls, sz, anchor) { return ctx.text(g, s, { x: x, y: y, size: sz, cls: cls, anchor: anchor || 'start', keep: false }); };
      var outEnd = (o.out || 'end') !== 'none';
      var done = function (inside, at) { return { g: g, inside: inside, at: at }; };

      /* 세로 막대: 안은 위쪽 가운데에 이름·값을 쌓고, 안 들어가면 막대 위 바깥 */
      if (o.dir === 'y') {
        var cx = b.x + b.w / 2, padY = clamp(b.w * 0.18, 6, 14);
        var inW = b.w - 8;
        var both = lab && val && b.w >= Math.max(lw, vw) + 8 && b.h >= size * 1.3 + vs * 1.3 + padY * 1.4;
        if (both) {
          t(val, cx, b.y + padY + vs * 0.55, 'viz-in-value ' + on, vs, 'middle');
          t(lab, cx, b.y + padY + vs * 1.3 + size * 0.55, 'viz-in-label ' + on, size, 'middle');
          return done(true, 'in');
        }
        if (!val && lab && lw <= inW && b.h >= size * 1.3 + padY) { t(lab, cx, b.y + padY + size * 0.55, 'viz-in-label ' + on, size, 'middle'); return done(true, 'in'); }
        var vIn = !!val && vw <= inW && b.h >= vs * 1.3 + padY;
        if (vIn) t(val, cx, b.y + padY + vs * 0.55, 'viz-in-value ' + on, vs, 'middle');
        if (!lab && vIn) return done(true, 'in');
        if (!outEnd) return done(false, vIn ? 'in' : 'none');
        var yy = b.y - vs * 0.75;
        if (val && !vIn) { t(val, cx, yy, 'viz-value', vs, 'middle'); yy -= vs * 1.25; }
        if (lab) t(lab, cx, yy, 'viz-label', size, 'middle');
        return done(false, 'out');
      }

      var rowOk = b.h >= vs * 1.35 && b.w >= lw + vw + pad * 3 + (lab && val ? size * 0.6 : 0);
      var stackOk = b.h >= size * 1.3 + vs * 1.3 + pad * 1.4 && b.w >= Math.max(lw, vw) + pad * 2;
      if (layout === 'stack' && stackOk) {
        if (lab) t(lab, b.x + pad, b.y + pad + size * 0.55, 'viz-in-label ' + on, size);
        if (val) t(val, b.x + pad, b.y + pad + size * 1.3 + vs * 0.55, 'viz-in-value ' + on, vs);
        return done(true, 'in');
      }
      if (rowOk) {
        var cy = b.y + b.h / 2;
        if (lab) t(lab, b.x + pad, cy, 'viz-in-label ' + on, size);
        if (val) t(val, lab ? b.x + b.w - pad : b.x + pad, cy, 'viz-in-value ' + on, vs, lab ? 'end' : 'start');
        return done(true, 'in');
      }
      /* 두 줄: 이름을 어절로 접어 넣음(어절이 칸보다 길면 포기). row면 값은 오른쪽, stack이면 아래 */
      if (o.lines === 2 && lab) {
        var lh = size * 1.25, two = function (mw) {
          if (mw < size * 2 || lab.split(/\s+/).some(function (wd) { return measure(wd, lst) > mw; })) return null;
          var ls2 = wrap(lab, mw, lst, 2);
          return ls2.some(function (l) { return /…$/.test(l); }) ? null : ls2;
        };
        var rowL = layout !== 'stack' && val ? two(b.w - vw - pad * 3 - size * 0.6) : null;
        if (rowL && b.h >= lh * rowL.length + pad) {
          var cy4 = b.y + b.h / 2;
          rowL.forEach(function (l, k) { t(l, b.x + pad, cy4 + (k - (rowL.length - 1) / 2) * lh, 'viz-in-label ' + on, size); });
          t(val, b.x + b.w - pad, cy4, 'viz-in-value ' + on, vs, 'end');
          return done(true, 'in');
        }
        var stL = two(b.w - pad * 2);
        if (stL && b.h >= pad * 1.4 + lh * stL.length + (val ? vs * 1.3 : 0) && (!val || vw <= b.w - pad * 2)) {
          stL.forEach(function (l, k) { t(l, b.x + pad, b.y + pad + lh * (k + 0.5), 'viz-in-label ' + on, size); });
          if (val) t(val, b.x + pad, b.y + pad + lh * stL.length + vs * 0.55, 'viz-in-value ' + on, vs);
          return done(true, 'in');
        }
      }
      /* 양 끝 나눔: 이름은 막대 시작 쪽(안, 안 들어가면 앞 바깥), 값은 막대 끝 바깥 */
      if (o.split) {
        var cy5 = b.y + b.h / 2, gap = size * 0.5, lIn = lab && b.w >= lw + pad * 2 && b.h >= size * 1.2;
        if (lIn) t(lab, b.x + pad, cy5, 'viz-in-label ' + on, size);
        if (val) t(val, b.x + b.w + gap, cy5, 'viz-value', vs);
        if (lab && !lIn) {
          if (b.x >= lw + gap) t(lab, b.x - gap, cy5, 'viz-label', size, 'end');
          else if (outEnd) t(lab, b.x + b.w + gap + (val ? vw + gap : 0), cy5, 'viz-label', size);
        }
        return done(lIn || !lab, 'split');
      }
      if (!outEnd) return done(false, 'none');
      var vOnly = b.w >= vw + pad * 2 && b.h >= vs * 1.2;
      var cy3 = b.y + b.h / 2, x = b.x + b.w + size * 0.5;
      if (vOnly && val) { t(val, b.x + pad, cy3, 'viz-in-value ' + on, vs); if (lab) t(lab, x, cy3, 'viz-label', size); }
      else {
        if (lab) { t(lab, x, cy3, 'viz-label', size); x += lw + size * 0.5; }
        if (val) t(val, x, cy3, 'viz-value', vs);
      }
      return done(false, 'out');
    };

    /* 증감 칩: ▲▼ + 값. o: x y(가운데) value format(기본 percent) unit digits good('up' 오르면 좋음 | 'down') anchor(start|middle|end) size on(focusFill 반환값) text(값 글 대신)
       반환 {g, w, h, box, tone('good'|'bad'|'flat')} */
    ctx.delta = function (parent, o) {
      o = o || {};
      var v = Number(o.value), size = o.size || ctx.fs(16);
      var g = el('g', { class: 'viz-delta' }, parent || dom.svg);
      if (!isFinite(v)) { g.remove(); return { g: null, w: 0, h: 0, box: null, tone: 'flat' }; }
      var up = v > 0, down = v < 0, goodUp = o.good !== 'down';
      var tone = !up && !down ? 'flat' : (up === goodUp ? 'good' : 'bad');
      var fmtO = { format: o.format || 'percent', digits: o.digits === undefined ? (Math.abs(v) < 10 && v % 1 ? 1 : 0) : o.digits };
      if (o.unit !== undefined) fmtO.unit = o.unit;
      var s = o.text !== undefined ? String(o.text) : ctx.fmt(Math.abs(v), fmtO);
      s = (up ? '▲ ' : down ? '▼ ' : '– ') + s;
      var tw = measure(s, { size: size, cls: 'viz-delta-text' }), hh = size * 1.6, ww = tw + size * 1.1;
      var anchor = o.anchor || 'start', x0 = anchor === 'end' ? o.x - ww : anchor === 'middle' ? o.x - ww / 2 : o.x, y0 = o.y - hh / 2;
      g.setAttribute('class', 'viz-delta is-' + tone + (o.on ? ' is-on ' + onClass(o.on, x0 + ww / 2, o.y) : ''));
      el('rect', { class: 'viz-delta-bg', x: x0, y: y0, width: ww, height: hh, rx: hh / 2 }, g);
      ctx.text(g, s, { x: x0 + size * 0.55, y: o.y, size: size, cls: 'viz-delta-text', keep: false });
      return { g: g, w: ww, h: hh, box: { x: x0, y: y0, w: ww, h: hh }, tone: tone };
    };
    /* 비강조 표식 단계 클래스: 순위·차례 i(0부터) → 'viz-mark s1'..'s5' */
    ctx.step = function (i) { return 'viz-mark s' + clamp((i | 0) + 1, 1, 5); };

    ctx.empty = function (msg) { drawEmpty(ctx, msg); };
    return ctx;
  }

  function clearPlot() {
    while (dom.svg.firstChild) dom.svg.removeChild(dom.svg.firstChild);
    Array.prototype.slice.call(dom.plot.children).forEach(function (c) {
      if (c !== dom.svg && c !== dom.measure) dom.plot.removeChild(c);
    });
    dom.svg.removeAttribute('data-viz-empty');
  }

  function drawEmpty(ctx, msg) {
    stopMotion();
    clearPlot();
    var text = '데이터 없음: ' + msg;
    dom.svg.setAttribute('data-viz-empty', msg);
    var W = ctx.W, H = ctx.H;
    if (W > 24 && H > 24) el('rect', { class: 'viz-empty-frame', x: 1, y: 1, width: W - 2, height: H - 2, rx: 8 }, dom.svg);
    ctx.text(dom.svg, text, { x: W / 2, y: H / 2, size: ctx.fs(20), cls: 'viz-empty', anchor: 'middle', maxW: Math.max(40, W - 32), lines: 2 });
    state.problem = msg;
  }

  // ---------- 그리기 순환 ----------
  var DEF = null, drawnOnce = false, pending = 0;
  var state = { version: VERSION, draws: 0, problem: null, dropped: {}, more: {} };

  function render(animate) {
    stopMotion();
    mcache.clear();
    var data = mergeData(DEF.textKeys);
    applyTokens(data.tokens);
    applyTheme(data.theme);
    /* 차분 모드(?calm=1 또는 데이터 calm: true): 보조 자리 조각. 강조 면을 테마의 중립 짙은 면으로, 강조 숫자를 작게(테마 css 몫) */
    if (FLAG.calm || data.calm === true) root.setAttribute('data-calm', ''); else root.removeAttribute('data-calm');
    var key = fitStage();
    if (key === null) return false;
    stageKey = key;
    setText(dom.kicker, data.kicker);
    setTitle(dom.title, data.title, data.titleEm);
    setText(dom.note, data.note);
    setText(dom.source, data.source === undefined || data.source === null || data.source === '' ? '' : '출처: ' + data.source);
    if (dom.foot) { if ((dom.note && !dom.note.hasAttribute('hidden')) || (dom.source && !dom.source.hasAttribute('hidden'))) dom.foot.removeAttribute('hidden'); else dom.foot.setAttribute('hidden', ''); }
    hideTinyHead();
    fitTitle();
    clearPlot();
    var info = validate(data, DEF);
    var ctx = makeCtx(data, info, STILL || !animate);
    dom.svg.setAttribute('viewBox', '0 0 ' + ctx.W + ' ' + ctx.H);
    dom.svg.setAttribute('width', ctx.W);
    dom.svg.setAttribute('height', ctx.H);
    dom.svg.setAttribute('aria-label', String(data.title || data.kicker || ''));
    state.draws += 1; state.problem = null; state.dropped = info.dropped; state.more = info.more;
    if (info.problem) drawEmpty(ctx, info.problem);
    else {
      try { DEF.draw(ctx, data); }
      catch (e) { console.error('[viz] draw 오류: ' + (e && e.message)); drawEmpty(ctx, '그리기 오류'); }
    }
    sweepTinyText();
    return true;
  }

  function first() {
    if (drawnOnce) return;
    if (render(true)) drawnOnce = true;
  }

  function boot() {
    frame();
    var ready = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
    ready.then(first, first);
    window.addEventListener('resize', function () {
      if (pending) return;
      pending = requestAnimationFrame(function () {
        pending = 0;
        if (!drawnOnce) { first(); return; }
        // 크기가 실제로 바뀐 때만 다시 그림(같은 크기 알림으로 등장을 지우지 않음)
        var before = stageKey, now = fitStage();
        if (now !== null && now !== before) render(false);
      });
    });
    window.addEventListener('hashchange', function () { if (drawnOnce) render(false); });
  }

  window.VIZ = {
    version: VERSION,
    state: state,
    define: function (def) {
      if (DEF) { console.error('[viz] define은 한 번만'); return; }
      if (!def || typeof def.draw !== 'function') { console.error('[viz] define에 draw 함수가 없음'); return; }
      DEF = def;
      if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
      else boot();
    },
    el: el, h: h, mix: mix, clamp: clamp, div: div, extent: extent, ticks: ticks, niceStep: niceStep,
    linear: linear, band: band, point: point, dodge: dodge,
    measure: function (s, o) { frame(); return measure(s, o); },
    clip: function (s, w, o) { frame(); return clip(s, w, o); },
    wrap: function (s, w, o, n) { frame(); return wrap(s, w, o, n); }
  };
})();
