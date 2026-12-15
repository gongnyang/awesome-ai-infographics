#!/usr/bin/env node
// 작은 차트 라이브러리 5개(Chart.js, Frappe Charts, uPlot, chart.xkcd, Chartist)의 기본 꼴 조각을 씀.
//   node scripts/oss/gen-small.mjs [--preview]
// 난수는 고정 씨앗(mulberry32). 다시 돌려도 같은 결과.
import { page, write } from './_shell.mjs';

const PREVIEW = process.argv.includes('--preview');

function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const r1 = (v) => Math.round(v * 10) / 10;

const LIBS = {
  chartjs: { name: 'Chart.js', ver: '4.6.3', url: 'https://github.com/chartjs/Chart.js', spdx: 'MIT', engine: 'chartjs', libs: ['chart.umd.min.js'] },
  frappe: { name: 'Frappe Charts', ver: '2.3.0', url: 'https://github.com/frappe/charts', spdx: 'MIT', engine: 'frappe', libs: ['frappe-charts.umd.js'] },
  uplot: { name: 'uPlot', ver: '1.6.32', url: 'https://github.com/leeoniya/uPlot', spdx: 'MIT', engine: 'uplot', libs: ['uPlot.iife.min.js'], css: ['uPlot.min.css'] },
  xkcd: { name: 'chart.xkcd', ver: '2.0.12', url: 'https://github.com/timqian/chart.xkcd', spdx: 'MIT', engine: 'chartxkcd', libs: ['chart.xkcd.min.js'] },
  chartist: { name: 'Chartist', ver: '2.4.0', url: 'https://github.com/chartist-js/chartist', spdx: 'MIT OR WTFPL', engine: 'chartist', libs: ['chartist.umd.js'] },
};

// ---------- 조각 안에서 도는 그리기 함수(문자열로 옮겨 넣음) ----------

function drawChartjs(D, Piece) {
  var el = Piece.el();
  var cv = document.createElement('canvas');
  el.appendChild(cv);
  var Chart = window.Chart;
  Chart.defaults.color = Piece.tok('--muted');
  Chart.defaults.font.family = Piece.font();
  Chart.defaults.font.size = 12;
  var narrow = Piece.size().narrow;
  var ink = Piece.tok('--ink'), hair = Piece.tok('--hair'), bg = Piece.tok('--bg');
  var n = D.type === 'bar' || D.type === 'line' || D.type === 'radar' || D.type === 'scatter' || D.type === 'bubble' ? D.series.length : D.values.length;
  var ramp = Piece.ramp(Math.max(2, n));
  var data, scales = {}, legend = { display: false };
  var tick = { font: { size: 12 }, maxTicksLimit: narrow ? 4 : 7, autoSkip: true, maxRotation: 0 };
  var grid = { color: hair };
  if (D.type === 'doughnut' || D.type === 'pie' || D.type === 'polarArea') {
    data = { labels: D.labels, datasets: [{ data: D.values, backgroundColor: ramp.slice(0, D.values.length), borderColor: bg, borderWidth: 2 }] };
    legend = { display: true, position: narrow ? 'right' : 'right', labels: { boxWidth: 12, font: { size: 12 }, color: ink } };
    if (D.type === 'polarArea') scales = { r: { grid: grid, angleLines: { color: hair }, ticks: { display: false } } };
  } else if (D.type === 'radar') {
    data = { labels: D.labels, datasets: D.series.map(function (s, i) { return { label: s.name, data: s.values, borderColor: ramp[i], backgroundColor: Piece.mix('--accent', '--bg', 8), fill: i === 0, pointBackgroundColor: ramp[i], borderWidth: 2 }; }) };
    scales = { r: { grid: grid, angleLines: { color: hair }, ticks: { display: false, maxTicksLimit: 4 }, pointLabels: { font: { size: 12 }, color: ink }, suggestedMin: 0 } };
    legend = { display: true, position: 'bottom', labels: { boxWidth: 12, font: { size: 12 }, color: ink } };
  } else if (D.type === 'scatter' || D.type === 'bubble') {
    data = { datasets: D.series.map(function (s, i) { return { label: s.name, data: s.points, backgroundColor: D.type === 'bubble' ? Piece.mix(i === 0 ? '--accent' : '--ink', '--bg', i === 0 ? 55 : 30) : ramp[i], borderColor: ramp[i], borderWidth: 1, pointRadius: D.type === 'scatter' ? 3.5 : undefined }; }) };
    scales = {
      x: { type: 'linear', grid: grid, ticks: tick, title: { display: !narrow, text: D.xLabel, color: Piece.tok('--muted') } },
      y: { grid: grid, ticks: tick, title: { display: !narrow, text: D.yLabel, color: Piece.tok('--muted') } },
    };
    legend = { display: D.series.length > 1, position: 'bottom', labels: { boxWidth: 12, font: { size: 12 }, color: ink } };
  } else {
    data = { labels: D.labels, datasets: D.series.map(function (s, i) { return { label: s.name, data: s.values, backgroundColor: ramp[i], borderColor: ramp[i], borderWidth: D.type === 'line' ? 2.5 : 0, pointRadius: D.type === 'line' ? 2.5 : undefined, tension: 0.25 }; }) };
    scales = { x: { grid: { display: false }, ticks: tick }, y: { grid: grid, ticks: tick, beginAtZero: true, border: { display: false } } };
    legend = { display: D.series.length > 1, position: 'bottom', labels: { boxWidth: 12, font: { size: 12 }, color: ink } };
  }
  var chart = new Chart(cv, {
    type: D.type,
    data: data,
    options: { responsive: true, maintainAspectRatio: false, animation: Piece.isStatic() ? false : { duration: 700 }, scales: scales, plugins: { legend: legend, tooltip: { enabled: !Piece.isStatic() } } },
  });
  Piece.onResize(function () { chart.resize(); });
}

function drawFrappe(D, Piece) {
  var FC = window['frappe-charts'];
  var st = document.createElement('style');
  st.textContent = '#chart .chart-container{font-family:var(--font)}#chart .chart-container text{fill:var(--muted);font-size:12px}#chart .chart-container .title{display:none}#chart .chart-container .legend-dataset-text,#chart .chart-legend text{fill:var(--ink);font-size:12px}#chart .chart-container .line-horizontal,#chart .chart-container .line-vertical{stroke:var(--hair)}#chart .chart-container .axis line,#chart .chart-container .x.axis line{stroke:var(--hair)}#chart .graph-svg-tip{display:none}#chart .chart-container .legend-dot{border-radius:2px}#chart .chart-legend .legend-dataset-text,#chart .chart-container .legend-dataset-text{color:var(--ink);font-size:12px}#chart .chart-legend{font-size:12px;color:var(--ink)}#chart .indicator{font-size:12px;color:var(--ink)}';
  document.head.appendChild(st);
  var el = Piece.el();
  function draw() {
    el.innerHTML = '';
    var s = Piece.size();
    var box = document.createElement('div');
    if (D.type !== 'mixed') { el.style.display = 'flex'; el.style.flexDirection = 'column'; el.style.justifyContent = 'center'; el.style.alignItems = 'center'; box.style.width = D.type === 'percentage' ? '100%' : 'auto'; }
    el.appendChild(box);
    var opt = { data: null, type: D.type, height: s.h, animate: Piece.isStatic() ? 0 : 1, disableEntryAnimation: Piece.isStatic() ? 1 : 0, truncateLegends: 0 };
    if (D.type === 'heatmap') {
      var days = s.narrow ? D.narrowDays : D.days.length;
      var pts = {}, start = D.start + (D.days.length - days) * 86400;
      for (var i = D.days.length - days; i < D.days.length; i++) pts[D.start + i * 86400] = D.days[i];
      opt.data = { dataPoints: pts, start: new Date(start * 1000), end: new Date((D.start + (D.days.length - 1) * 86400) * 1000) };
      opt.countLabel = D.unit;
      opt.discreteDomains = 1;
      opt.radius = 2;
      opt.colors = [Piece.mix('--ink', '--bg', 6), Piece.mix('--ink', '--bg', 22), Piece.mix('--ink', '--bg', 42), Piece.mix('--ink', '--bg', 66), Piece.tok('--accent')];
      opt.height = Math.min(s.h, 200);
    } else if (D.type === 'percentage') {
      opt.data = { labels: D.labels, datasets: [{ values: D.values }] };
      opt.colors = Piece.ramp(D.values.length);
      opt.maxSlices = D.values.length;
      opt.height = Math.min(s.h, 200);
    } else {
      opt.type = 'axis-mixed';
      opt.data = { labels: D.labels, datasets: D.series.map(function (x) { return { name: x.name, chartType: x.chartType, values: x.values }; }) };
      opt.colors = Piece.ramp(D.series.length);
      opt.axisOptions = { xIsSeries: 1, xAxisMode: 'tick', yAxisMode: 'span', shortenYAxisNumbers: 1 };
      opt.barOptions = { spaceRatio: 0.45 };
      opt.lineOptions = { dotSize: 4, regionFill: 0 };
      opt.height = s.h;
    }
    new FC.Chart(box, opt);
  }
  draw();
  Piece.onResize(draw);
}

function drawUplot(D, Piece) {
  var el = Piece.el();
  var ink = Piece.tok('--ink'), muted = Piece.tok('--muted'), hair = Piece.tok('--hair');
  var font = '12px ' + Piece.font();
  function axis(isX, narrow) {
    var fmt = isX ? function (u, splits) { return splits.map(function (t) { var d = new Date(t * 1000); return D.type === 'band' ? (d.getMonth() + 1) + '/' + d.getDate() : String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); }); } : undefined;
    return { values: fmt, stroke: muted, font: font, grid: { stroke: hair, width: 1 }, ticks: { stroke: hair, width: 1, size: 4 }, space: isX ? (narrow ? 90 : 80) : (narrow ? 50 : 40), size: isX ? 34 : 52 };
  }
  var u;
  function opts() {
    var s = Piece.size();
    var o = { width: s.w, height: s.h, legend: { show: false }, cursor: { show: !Piece.isStatic(), points: { show: false } }, scales: { x: { time: true } }, axes: [axis(true, s.narrow), axis(false, s.narrow)], series: [{}] };
    if (D.type === 'band') {
      var lo = Piece.mix('--ink', '--bg', 40);
      o.series.push({ label: D.names[0], stroke: lo, width: 1 });
      o.series.push({ label: D.names[1], stroke: lo, width: 1 });
      o.series.push({ label: D.names[2], stroke: Piece.tok('--accent'), width: 2 });
      o.bands = [{ series: [1, 2], fill: Piece.mix('--ink', '--bg', 10) }];
    } else {
      o.series.push({ label: D.names[0], stroke: Piece.tok('--accent'), width: 1 });
    }
    return o;
  }
  function draw() {
    if (u) u.destroy();
    el.innerHTML = '';
    u = new window.uPlot(opts(), D.cols, el);
  }
  draw();
  Piece.onResize(function () { var s = Piece.size(); if (u) u.setSize({ width: s.w, height: s.h }); });
  void ink;
}

function drawXkcd(D, Piece) {
  var el = Piece.el();
  var X = window.chartXkcd;
  function draw() {
    el.innerHTML = '';
    var s = Piece.size();
    var w = Math.max(200, Math.min(s.w, Math.floor(s.h * 1.5)));
    var wrap = document.createElement('div');
    wrap.style.cssText = 'width:' + w + 'px;height:' + Math.floor((w * 2) / 3) + 'px;margin:0 auto;position:relative;top:' + Math.max(0, Math.floor((s.h - (w * 2) / 3) / 2)) + 'px';
    var svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    wrap.appendChild(svg);
    el.appendChild(wrap);
    var n = D.type === 'Pie' ? D.values.length : D.series.length;
    var options = { fontFamily: 'xkcd, ' + Piece.font(), strokeColor: Piece.tok('--ink'), backgroundColor: Piece.tok('--bg'), dataColors: Piece.ramp(Math.max(2, n)), yTickCount: 3 };
    var cfg = { options: options };
    if (D.type === 'Pie') {
      cfg.data = { labels: D.labels, datasets: [{ data: D.values }] };
      options.innerRadius = D.inner || 0;
      options.legendPosition = X.config.positionType.upRight;
    } else {
      cfg.data = { labels: D.labels, datasets: D.series.map(function (x) { return { label: x.name, data: x.values }; }) };
      if (D.xLabel && !s.narrow) cfg.xLabel = D.xLabel;
      if (D.yLabel && !s.narrow) cfg.yLabel = D.yLabel;
      if (D.type === 'Line') options.legendPosition = X.config.positionType.upLeft;
      if (D.type === 'Radar') { options.showLegend = D.series.length > 1; options.showLabels = true; options.ticksCount = 3; options.legendPosition = X.config.positionType.upLeft; }
    }
    new X[D.type](svg, cfg);
    svg.querySelectorAll('text').forEach(function (t) { t.style.fontSize = s.narrow ? '12px' : '15px'; });
  }
  draw();
  Piece.onResize(draw);
}

function drawChartist(D, Piece) {
  var C = window.Chartist;
  var n = D.type === 'pie' ? D.values.length : D.series.length;
  var ramp = Piece.ramp(Math.max(2, n));
  var css = '#chart .ct-label{fill:var(--muted);color:var(--muted);font-size:12px;line-height:1}#chart .ct-chart-line .ct-label,#chart .ct-chart-bar .ct-label{display:flex}#chart .ct-label.ct-horizontal.ct-end{justify-content:flex-start;align-items:flex-start;text-align:left}#chart .ct-chart-bar .ct-label.ct-horizontal.ct-end{justify-content:center;text-align:center}#chart .ct-label.ct-vertical.ct-start{justify-content:flex-end;align-items:flex-end;text-align:right}#chart .ct-grid{stroke:var(--hair);stroke-width:1px;stroke-dasharray:2px}#chart .ct-line{fill:none;stroke-width:3px}#chart .ct-point{stroke-width:8px;stroke-linecap:round}#chart .ct-bar{fill:none;stroke-width:18px}#chart .ct-chart-pie .ct-label{fill:var(--bg);font-size:13px;dominant-baseline:central}#chart svg{display:block}';
  for (var i = 0; i < n; i++) {
    css += '#chart .s' + i + ' .ct-line,#chart .s' + i + ' .ct-point,#chart .s' + i + ' .ct-bar{stroke:' + ramp[i] + '}#chart .s' + i + ' .ct-slice-pie{fill:' + ramp[i] + ';stroke:var(--bg);stroke-width:2px}';
  }
  var st = document.createElement('style');
  st.textContent = css;
  document.head.appendChild(st);
  var el = Piece.el();
  var chart;
  function draw() {
    if (chart && chart.detach) chart.detach();
    el.innerHTML = '';
    var s = Piece.size();
    if (D.type === 'pie') {
      var tot = D.values.reduce(function (a, b) { return a + b; }, 0);
      chart = new C.PieChart(el, { labels: D.labels, series: D.values.map(function (v, i) { return { value: v, className: 's' + i }; }) }, {
        width: s.w, height: s.h, chartPadding: 20, labelOffset: Math.min(s.w, s.h) * 0.12,
        labelInterpolationFnc: function (label, idx) { var v = D.values[idx]; return Math.round((v / tot) * 100) >= 8 ? D.labels[idx] : ''; },
      });
      return;
    }
    var data = { labels: D.labels, series: D.series.map(function (x, i) { return { name: x.name, className: 's' + i, data: x.values }; }) };
    var every = s.narrow ? Math.ceil(D.labels.length / 4) : Math.ceil(D.labels.length / 8);
    var common = {
      width: s.w, height: s.h, chartPadding: { top: 14, right: 18, bottom: 4, left: 4 },
      axisX: { showGrid: D.type === 'line', labelInterpolationFnc: function (v, idx) { return idx % every === 0 ? v : null; } },
      axisY: { onlyInteger: true, offset: 44, scaleMinSpace: s.narrow ? 36 : 30 },
    };
    if (D.type === 'line') { common.fullWidth = true; common.lineSmooth = false; chart = new C.LineChart(el, data, common); }
    else { common.seriesBarDistance = s.narrow ? 10 : 16; chart = new C.BarChart(el, data, common); }
  }
  draw();
  Piece.onResize(draw);
}

const body = (fn) => `  (${fn.toString()})(D, Piece);`;

// ---------- 데이터 ----------
const MONTHS = ['1월', '2월', '3월', '4월', '5월', '6월', '7월', '8월', '9월', '10월', '11월', '12월'];

function scatterPoints() {
  const r = rng(301);
  const pts = [];
  for (let i = 0; i < 48; i++) {
    const x = r1(2 + r() * 18);
    const y = r1(8 + x * 2.1 + (r() - 0.5) * 14);
    pts.push({ x, y });
  }
  return pts;
}
function bubblePoints(seed, n, cx) {
  const r = rng(seed);
  const pts = [];
  for (let i = 0; i < n; i++) pts.push({ x: r1(cx + (r() - 0.5) * 30), y: r1(20 + r() * 60), r: Math.round(5 + r() * 16) });
  return pts;
}
function heatDays() {
  const r = rng(77);
  const days = [];
  for (let i = 0; i < 182; i++) {
    const wd = (i + 3) % 7; // 2025-01-01 은 수요일
    const base = wd === 5 || wd === 6 ? 1 : 5;
    const v = r() < 0.12 ? 0 : Math.round(base + r() * 6 + (i / 182) * 3);
    days.push(v);
  }
  return days;
}
function longSeries() {
  const r = rng(2026);
  const x = [], y = [];
  const t0 = 1767225600; // 2026-01-01 00:00 UTC
  let v = 180;
  for (let i = 0; i < 2000; i++) {
    x.push(t0 + i * 60);
    v += (r() - 0.5) * 14 + (180 - v) * 0.04;
    const spike = r() < 0.006 ? 120 + r() * 160 : 0;
    y.push(Math.round(Math.max(40, v + spike)));
  }
  return [x, y];
}
function bandSeries() {
  const r = rng(909);
  const x = [], mid = [], lo = [], hi = [];
  const t0 = 1767225600;
  let v = 42;
  for (let i = 0; i < 90; i++) {
    x.push(t0 + i * 86400);
    v += (r() - 0.45) * 2.4;
    const spread = 4 + r() * 3 + (i % 7 >= 5 ? 3 : 0);
    mid.push(r1(v));
    lo.push(r1(v - spread));
    hi.push(r1(v + spread * 1.2));
  }
  return [x, hi, lo, mid];
}

const COMMON_MOTION = { chartjs: '등장', frappe: '등장', uplot: 'none', xkcd: 'none', chartist: 'none' };

function meta(lib, o) {
  const L = LIBS[lib];
  return {
    slug: o.slug,
    family: 'chart',
    kind: o.kind,
    ko: o.ko,
    en: o.en,
    oneLiner: o.oneLiner,
    answers: o.answers,
    expression: o.expression,
    dataShape: o.dataShape,
    useWhen: o.useWhen,
    avoid: o.avoid,
    motion: o.motion || COMMON_MOTION[lib],
    origin: { type: 'original', from: `${L.name} 기본 예제 꼴` },
    license: 'MIT',
    credits: [{ title: `${L.name} ${L.ver}`, url: L.url, license: L.spdx }],
    track: 'base',
    engine: L.engine,
  };
}

const P = [];
const add = (lib, draw, o) => P.push({ lib, draw, o });

// Chart.js 8
const CJ_SERIES_SHAPE = '{kicker, title, note, type, labels: [문자열], series: [{name, values: [수]}]}';
add('chartjs', drawChartjs, { slug: 'oss-chartjs-bar', kind: '막대', ko: 'Chart.js 기본 세로 막대', en: 'Chart.js basic bar', oneLiner: '한 계열의 월별 값을 세로 막대로 늘어놓은 Chart.js 기본 막대 차트', answers: ['비교'], expression: ['라이브러리 기본 꼴', '흑백', '캔버스'], dataShape: CJ_SERIES_SHAPE + ' 1-3계열, 3-24칸', useWhen: '범주 몇 개의 크기를 나란히 볼 때', avoid: '범주가 30개를 넘을 때, 한 항목을 결론으로 짚어야 할 때',
  data: { kicker: '월별 주문', title: '상반기 월별 주문 건수', note: '단위 건. 예시 데이터', type: 'bar', labels: MONTHS.slice(0, 6), series: [{ name: '주문 건수', values: [412, 388, 455, 501, 476, 534] }] } });
add('chartjs', drawChartjs, { slug: 'oss-chartjs-line', kind: '선', ko: 'Chart.js 기본 선', en: 'Chart.js basic line', oneLiner: '두 계열의 열두 달 흐름을 검정 선과 회색 선으로 그린 Chart.js 기본 선 차트', answers: ['추이'], expression: ['라이브러리 기본 꼴', '흑백', '범례', '캔버스'], dataShape: CJ_SERIES_SHAPE + ' 1-4계열, 4-60칸', useWhen: '시간에 따른 값의 흐름을 두세 계열로 볼 때', avoid: '시점이 서너 개뿐일 때, 계열이 다섯을 넘을 때',
  data: { kicker: '월별 방문', title: '올해와 지난해 월별 방문 수', note: '단위 천 회. 예시 데이터', type: 'line', labels: MONTHS, series: [{ name: '올해', values: [42, 45, 51, 49, 56, 61, 64, 62, 68, 71, 74, 80] }, { name: '지난해', values: [38, 40, 43, 44, 47, 50, 52, 51, 55, 56, 59, 63] }] } });
add('chartjs', drawChartjs, { slug: 'oss-chartjs-doughnut', kind: '도넛', ko: 'Chart.js 기본 도넛', en: 'Chart.js basic doughnut', oneLiner: '다섯 몫의 구성을 검정에서 옅은 회색까지 칠한 Chart.js 기본 도넛 차트', answers: ['구성'], expression: ['라이브러리 기본 꼴', '흑백', '범례', '캔버스'], dataShape: '{kicker, title, note, type, labels: [문자열], values: [수]} 2-6몫', useWhen: '전체를 이루는 몫이 대여섯 개 이하일 때', avoid: '몫끼리 작은 차이를 정확히 비교할 때, 몫이 일곱 개를 넘을 때',
  data: { kicker: '유입 경로', title: '방문 유입 경로 구성', note: '단위 퍼센트. 예시 데이터', type: 'doughnut', labels: ['검색', '직접 입력', '소셜', '메일', '기타'], values: [38, 24, 18, 12, 8] } });
add('chartjs', drawChartjs, { slug: 'oss-chartjs-pie', kind: '파이', ko: 'Chart.js 기본 파이', en: 'Chart.js basic pie', oneLiner: '네 몫의 비중을 흑백 단계로 나눈 Chart.js 기본 파이 차트', answers: ['구성'], expression: ['라이브러리 기본 꼴', '흑백', '범례', '캔버스'], dataShape: '{kicker, title, note, type, labels: [문자열], values: [수]} 2-5몫', useWhen: '몫이 서너 개이고 큰 몫이 뚜렷할 때', avoid: '몫이 비슷해 크기 차이가 안 보일 때, 시간 비교',
  data: { kicker: '기기 비중', title: '접속 기기 비중', note: '단위 퍼센트. 예시 데이터', type: 'pie', labels: ['휴대폰', '데스크톱', '태블릿', '기타'], values: [57, 31, 9, 3] } });
add('chartjs', drawChartjs, { slug: 'oss-chartjs-polar', kind: '극좌표 면적', ko: 'Chart.js 기본 극좌표 면적', en: 'Chart.js basic polar area', oneLiner: '같은 각도의 부채꼴 반지름으로 값을 보이는 Chart.js 기본 극좌표 면적 차트', answers: ['비교', '구성'], expression: ['라이브러리 기본 꼴', '흑백', '범례', '캔버스'], dataShape: '{kicker, title, note, type, labels: [문자열], values: [수]} 3-8칸', useWhen: '고르게 나뉜 범주들의 크기를 둥근 꼴로 보일 때', avoid: '정확한 크기 비교가 결론일 때(막대가 나음)',
  data: { kicker: '요일별 문의', title: '요일별 고객 문의 건수', note: '단위 건. 예시 데이터', type: 'polarArea', labels: ['월', '화', '수', '목', '금'], values: [64, 48, 41, 52, 77] } });
add('chartjs', drawChartjs, { slug: 'oss-chartjs-radar', kind: '레이더', ko: 'Chart.js 기본 레이더', en: 'Chart.js basic radar', oneLiner: '여섯 축의 점수를 두 윤곽으로 겹친 Chart.js 기본 레이더 차트', answers: ['비교'], expression: ['라이브러리 기본 꼴', '흑백', '범례', '캔버스'], dataShape: '{kicker, title, note, type, labels: [축 이름], series: [{name, values}]} 1-3계열, 4-8축', useWhen: '두 대상의 여러 기준 점수 윤곽을 겹쳐 볼 때', avoid: '축의 순서에 뜻이 없어 면적이 오해를 줄 때, 계열이 셋을 넘을 때',
  data: { kicker: '역량 점수', title: '두 팀의 역량 점수 윤곽', note: '10점 만점. 예시 데이터', type: 'radar', labels: ['기획', '설계', '구현', '시험', '운영', '소통'], series: [{ name: '가 팀', values: [8, 7, 9, 6, 7, 8] }, { name: '나 팀', values: [6, 8, 7, 8, 6, 5] }] } });
add('chartjs', drawChartjs, { slug: 'oss-chartjs-scatter', kind: '산점도', ko: 'Chart.js 기본 산점도', en: 'Chart.js basic scatter', oneLiner: '두 수량의 짝 48개를 점으로 찍은 Chart.js 기본 산점도', answers: ['관계', '분포'], expression: ['라이브러리 기본 꼴', '흑백', '캔버스'], dataShape: '{kicker, title, note, type, xLabel, yLabel, series: [{name, points: [{x, y}]}]} 1-3계열', useWhen: '두 수량 사이의 관계와 흩어짐을 볼 때', avoid: '점이 수천 개라 겹칠 때, 한 축이 범주일 때',
  data: { kicker: '광고와 문의', title: '광고비가 늘면 문의도 늘어남', note: '점 하나가 한 주. 예시 데이터', type: 'scatter', xLabel: '광고비(백만 원)', yLabel: '문의(건)', series: [{ name: '주', points: scatterPoints() }] } });
add('chartjs', drawChartjs, { slug: 'oss-chartjs-bubble', kind: '버블', ko: 'Chart.js 기본 거품', en: 'Chart.js basic bubble', oneLiner: '가로·세로 위치와 원 크기로 세 수량을 함께 보이는 Chart.js 기본 거품 차트', answers: ['관계', '비교'], expression: ['라이브러리 기본 꼴', '흑백', '범례', '캔버스'], dataShape: '{kicker, title, note, type, xLabel, yLabel, series: [{name, points: [{x, y, r}]}]} 1-3계열, r은 화면 반지름(px)', useWhen: '항목마다 세 수량이 있고 그 셋의 관계를 한눈에 볼 때', avoid: '원 크기를 정확히 읽어야 할 때, 항목이 서른을 넘을 때',
  data: { kicker: '매장 비교', title: '두 지역 매장의 면적, 만족도, 매출', note: '원 크기가 매출. 예시 데이터', type: 'bubble', xLabel: '면적(평)', yLabel: '만족도(점)', series: [{ name: '도심', points: bubblePoints(11, 8, 35) }, { name: '외곽', points: bubblePoints(12, 8, 70) }] } });

// Frappe 3
const days = heatDays();
add('frappe', drawFrappe, { slug: 'oss-frappe-heatmap', kind: '캘린더 히트맵', ko: 'Frappe 기본 달력 히트맵', en: 'Frappe Charts calendar heatmap', oneLiner: '하루를 칸 하나로, 값을 회색 진하기로 칠한 Frappe Charts 기본 달력 히트맵', answers: ['추이', '분포'], expression: ['라이브러리 기본 꼴', '흑백', '달력 칸'], dataShape: '{kicker, title, note, type, unit, start(유닉스 초, 첫날), days: [하루 값], narrowDays(좁은 판에서 보일 마지막 날 수)} 30-365일', useWhen: '날마다 쌓인 횟수의 요일·계절 무늬를 볼 때', avoid: '하루 값의 정확한 크기를 읽어야 할 때',
  data: { kicker: '작업 기록', title: '상반기 날마다 남긴 작업 기록 수', note: '진할수록 기록이 많음. 예시 데이터', type: 'heatmap', unit: '건', start: 1735689600, days, narrowDays: 91 } });
add('frappe', drawFrappe, { slug: 'oss-frappe-percentage', kind: '비율 막대(한 줄)', ko: 'Frappe 기본 퍼센트 막대', en: 'Frappe Charts percentage bar', oneLiner: '한 줄 막대를 몫마다 나눠 칠한 Frappe Charts 기본 퍼센트 막대', answers: ['구성'], expression: ['라이브러리 기본 꼴', '흑백', '범례'], dataShape: '{kicker, title, note, type, labels: [문자열], values: [수]} 2-6몫', useWhen: '전체 하나를 몇 몫으로 나눈 비중을 한 줄로 보일 때', avoid: '몫이 일곱을 넘을 때, 여러 전체를 비교할 때',
  data: { kicker: '예산 구성', title: '올해 운영 예산 구성', note: '단위 백만 원. 예시 데이터', type: 'percentage', labels: ['인건비', '서버', '마케팅', '교육', '기타'], values: [420, 180, 150, 60, 40] } });
add('frappe', drawFrappe, { slug: 'oss-frappe-mixed', kind: '막대와 선 혼합', ko: 'Frappe 기본 막대와 선 혼합', en: 'Frappe Charts axis mixed', oneLiner: '같은 축 위에 한 계열은 막대, 한 계열은 선으로 그린 Frappe Charts 기본 혼합 차트', answers: ['비교', '추이'], expression: ['라이브러리 기본 꼴', '흑백', '범례'], dataShape: '{kicker, title, note, type, labels: [문자열], series: [{name, chartType: bar|line, values}]} 2-3계열, 같은 단위', useWhen: '같은 단위의 실적과 목표처럼 두 계열을 겹쳐 볼 때', avoid: '두 계열의 단위가 달라 축이 둘 필요할 때',
  data: { kicker: '분기 실적', title: '월별 가입 실적과 목표', note: '단위 명. 예시 데이터', type: 'mixed', labels: MONTHS.slice(0, 8), series: [{ name: '실적', chartType: 'bar', values: [120, 135, 128, 150, 162, 158, 171, 180] }, { name: '목표', chartType: 'line', values: [130, 130, 140, 140, 150, 150, 165, 165] }] } });

// uPlot 2
add('uplot', drawUplot, { slug: 'oss-uplot-dense-line', kind: '선', ko: 'uPlot 기본 고밀도 시계열 선', en: 'uPlot dense time-series line', oneLiner: '분 단위 2천 점을 한 줄로 빠르게 그린 uPlot 기본 시계열 선', answers: ['추이'], expression: ['라이브러리 기본 꼴', '흑백', '캔버스', '고밀도'], dataShape: '{kicker, title, note, type, names: [계열 이름], cols: [[유닉스 초...], [값...]]} 수백-수십만 점', useWhen: '점이 수천 개를 넘는 긴 시계열의 흐름과 튀는 곳을 볼 때', avoid: '점이 수십 개라 막대나 기본 선이 더 읽기 쉬울 때',
  data: { kicker: '응답 시간', title: '1분 간격 서버 응답 시간', note: '단위 ms, 2천 점. 예시 데이터', type: 'line', names: ['응답 시간'], cols: longSeries() } });
add('uplot', drawUplot, { slug: 'oss-uplot-band', kind: '예측 띠(팬 차트)', ko: 'uPlot 기본 띠 시계열', en: 'uPlot time series with band', oneLiner: '가운데 선 둘레에 위아래 범위를 옅은 띠로 채운 uPlot 기본 띠 시계열', answers: ['추이', '분포'], expression: ['라이브러리 기본 꼴', '흑백', '캔버스', '범위 띠'], dataShape: '{kicker, title, note, type, names: [위, 아래, 가운데], cols: [[유닉스 초...], [위...], [아래...], [가운데...]]}', useWhen: '값의 흐름과 함께 날마다 흔들린 범위를 볼 때', avoid: '범위의 뜻(분위, 신뢰구간)을 주에 적을 수 없을 때',
  data: { kicker: '대기 시간', title: '날마다 대기 시간 중앙값과 범위', note: '선은 중앙값, 띠는 10-90 분위. 단위 분. 예시 데이터', type: 'band', names: ['90 분위', '10 분위', '중앙값'], cols: bandSeries() } });

// chart.xkcd 4
add('xkcd', drawXkcd, { slug: 'oss-xkcd-bar', kind: '막대', ko: 'chart.xkcd 손그림 막대', en: 'chart.xkcd hand-drawn bar', oneLiner: '흔들리는 손그림 선으로 그린 chart.xkcd 기본 막대 차트', answers: ['비교'], expression: ['라이브러리 기본 꼴', '흑백', '손그림'], dataShape: '{kicker, title, note, type, xLabel, yLabel, labels: [문자열], series: [{name, values}]} 1계열, 3-8칸', useWhen: '정확한 값보다 가벼운 분위기로 크기 차이를 보일 때', avoid: '정확한 값을 읽어야 할 때, 공식 보고',
  data: { kicker: '하루 커피', title: '요일별 마신 커피 잔 수', note: '단위 잔. 예시 데이터', type: 'Bar', xLabel: '요일', yLabel: '잔', labels: ['월', '화', '수', '목', '금'], series: [{ name: '커피', values: [4, 3, 3, 2, 5] }] } });
add('xkcd', drawXkcd, { slug: 'oss-xkcd-line', kind: '선', ko: 'chart.xkcd 손그림 선', en: 'chart.xkcd hand-drawn line', oneLiner: '두 계열의 흐름을 손그림 선으로 그린 chart.xkcd 기본 선 차트', answers: ['추이'], expression: ['라이브러리 기본 꼴', '흑백', '손그림', '범례'], dataShape: '{kicker, title, note, type, xLabel, yLabel, labels: [문자열], series: [{name, values}]} 1-3계열, 4-12칸', useWhen: '흐름의 방향을 가볍게 보일 때', avoid: '정확한 값을 읽어야 할 때, 공식 보고',
  data: { kicker: '마감 주간', title: '마감 주간 할 일과 잠', note: '단위 시간. 예시 데이터', type: 'Line', xLabel: '요일', yLabel: '시간', labels: ['월', '화', '수', '목', '금', '토'], series: [{ name: '할 일', values: [3, 4, 6, 8, 10, 2] }, { name: '잠', values: [8, 7, 6, 5, 4, 10] }] } });
add('xkcd', drawXkcd, { slug: 'oss-xkcd-pie', kind: '파이', ko: 'chart.xkcd 손그림 파이', en: 'chart.xkcd hand-drawn pie', oneLiner: '몫을 손그림 부채꼴로 나눈 chart.xkcd 기본 파이 차트', answers: ['구성'], expression: ['라이브러리 기본 꼴', '흑백', '손그림', '범례'], dataShape: '{kicker, title, note, type, labels: [문자열], values: [수], inner(0-1, 가운데 구멍 비율)} 2-5몫', useWhen: '몫 서너 개의 비중을 가볍게 보일 때', avoid: '몫이 비슷하거나 많을 때, 공식 보고',
  data: { kicker: '하루 시간', title: '회의가 많은 날의 시간 쓰임', note: '단위 시간. 예시 데이터', type: 'Pie', labels: ['회의', '메일', '집중 작업', '점심'], values: [4, 2, 1.5, 1], inner: 0 } });
add('xkcd', drawXkcd, { slug: 'oss-xkcd-radar', kind: '레이더', ko: 'chart.xkcd 손그림 레이더', en: 'chart.xkcd hand-drawn radar', oneLiner: '여러 축 점수를 손그림 윤곽으로 겹친 chart.xkcd 기본 레이더 차트', answers: ['비교'], expression: ['라이브러리 기본 꼴', '흑백', '손그림', '범례'], dataShape: '{kicker, title, note, type, labels: [축 이름], series: [{name, values}]} 1-2계열, 4-7축', useWhen: '두 대상의 여러 기준 윤곽을 가볍게 비교할 때', avoid: '정확한 점수 비교, 공식 보고',
  data: { kicker: '여행지 고르기', title: '두 여행지의 다섯 기준 점수', note: '5점 만점. 예시 데이터', type: 'Radar', labels: ['음식', '날씨', '비용', '거리', '볼거리'], series: [{ name: '바닷가', values: [4, 5, 2, 3, 4] }, { name: '산골', values: [3, 3, 4, 4, 2] }] } });

// Chartist 3
add('chartist', drawChartist, { slug: 'oss-chartist-line', kind: '선', ko: 'Chartist 기본 선', en: 'Chartist basic line', oneLiner: '두 계열을 점 있는 선으로 그린 Chartist 기본 선 차트', answers: ['추이'], expression: ['라이브러리 기본 꼴', '흑백', 'SVG'], dataShape: '{kicker, title, note, type, labels: [문자열], series: [{name, values}]} 1-3계열, 4-24칸', useWhen: '두세 계열의 흐름을 가벼운 SVG로 보일 때', avoid: '계열이 넷을 넘을 때, 범례가 꼭 필요할 때',
  data: { kicker: '주간 사용자', title: '새 사용자와 돌아온 사용자', note: '검정은 새 사용자, 회색은 돌아온 사용자. 단위 백 명. 예시 데이터', type: 'line', labels: ['1주', '2주', '3주', '4주', '5주', '6주', '7주', '8주'], series: [{ name: '새 사용자', values: [12, 15, 14, 18, 21, 19, 24, 27] }, { name: '돌아온 사용자', values: [8, 9, 11, 10, 13, 15, 14, 17] }] } });
add('chartist', drawChartist, { slug: 'oss-chartist-bar', kind: '묶은 막대', ko: 'Chartist 기본 묶은 막대', en: 'Chartist basic grouped bar', oneLiner: '두 계열 막대를 칸마다 나란히 세운 Chartist 기본 막대 차트', answers: ['비교'], expression: ['라이브러리 기본 꼴', '흑백', 'SVG'], dataShape: '{kicker, title, note, type, labels: [문자열], series: [{name, values}]} 1-3계열, 3-12칸', useWhen: '범주마다 두 계열의 크기를 나란히 볼 때', avoid: '계열이 넷을 넘을 때, 범주가 열둘을 넘을 때',
  data: { kicker: '분기 판매', title: '분기별 온라인과 매장 판매', note: '검정은 온라인, 회색은 매장. 단위 억 원. 예시 데이터', type: 'bar', labels: ['1분기', '2분기', '3분기', '4분기'], series: [{ name: '온라인', values: [14, 17, 19, 23] }, { name: '매장', values: [18, 16, 15, 16] }] } });
add('chartist', drawChartist, { slug: 'oss-chartist-pie', kind: '파이', ko: 'Chartist 기본 파이', en: 'Chartist basic pie', oneLiner: '몫마다 이름을 조각 안에 적은 Chartist 기본 파이 차트', answers: ['구성'], expression: ['라이브러리 기본 꼴', '흑백', 'SVG', '직접 라벨'], dataShape: '{kicker, title, note, type, labels: [문자열], values: [수]} 2-5몫, 8% 미만 몫은 이름 생략', useWhen: '몫 서너 개의 비중을 범례 없이 보일 때', avoid: '몫이 비슷하거나 다섯을 넘을 때',
  data: { kicker: '문의 유형', title: '고객 문의 유형 구성', note: '단위 퍼센트. 예시 데이터', type: 'pie', labels: ['배송', '결제', '반품', '기타'], values: [46, 27, 19, 8] } });

const count = {};
for (const { lib, draw, o } of P) {
  const L = LIBS[lib];
  const html = page({ slug: o.slug, data: o.data, libs: L.libs, css: L.css || [], draw: body(draw) });
  write(o.slug, html, meta(lib, o), { preview: PREVIEW });
  count[lib] = (count[lib] || 0) + 1;
}
for (const k of Object.keys(LIBS)) console.log(`OSS ${k} ${count[k] || 0}`);
console.log(`OSS small ${P.length}`);
