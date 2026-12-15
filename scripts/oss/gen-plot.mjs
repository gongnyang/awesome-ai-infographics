#!/usr/bin/env node
// Observable Plot 0.6.19 와 D3 7.9.2 기본 표현 조각 생성기.
//   node scripts/oss/gen-plot.mjs [--preview]
// 난수 데이터는 고정 씨앗으로 여기서 만들어 data 블록에 넣음. 다시 돌려도 같은 결과.
import { page, write } from './_shell.mjs';

const PREVIEW = process.argv.includes('--preview');

// 고정 씨앗 난수(mulberry32)와 정규 분포
function rng(seed) {
  let a = seed >>> 0;
  const u = () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const n = () => { let x = 0; while (x === 0) x = u(); return Math.sqrt(-2 * Math.log(x)) * Math.cos(2 * Math.PI * u()); };
  return { u, n };
}
const r1 = (v) => Math.round(v * 10) / 10;
const r2 = (v) => Math.round(v * 100) / 100;

const PLOT_CREDIT = { title: 'Observable Plot 0.6.19', url: 'https://github.com/observablehq/plot', license: 'ISC' };
const D3_CREDIT = { title: 'D3 7.9.2', url: 'https://github.com/d3/d3', license: 'ISC' };
const PLOT_LIBS = ['d3.min.js', 'plot.umd.min.js'];
const D3_LIBS = ['d3.min.js'];

// Plot 조각 공용 그리기 본문. spec(s, c) 는 Plot.plot 옵션(크기·글꼴 제외)을 돌려줌. c 는 토큰 색 묶음.
function plotDraw(spec) {
  return `
  function colors() { return { ink: Piece.tok('--ink'), muted: Piece.tok('--muted'), accent: Piece.tok('--accent'), bg: Piece.tok('--bg'), hair: Piece.mix('--ink', '--bg', 18), light: Piece.mix('--ink', '--bg', 10), ramp: Piece.ramp } }
  var spec = ${spec};
  function render() {
    var el = Piece.el(); el.innerHTML = '';
    var s = Piece.size(); if (s.w < 10 || s.h < 10) return;
    var c = colors();
    var o = spec(s, c);
    var legend = o.color && o.color.legend;
    var base = { marginTop: 28, marginBottom: 44, width: s.w, height: legend ? s.h - 34 : s.h, style: { background: 'transparent', color: c.ink, fontFamily: Piece.font(), fontSize: '12px', overflow: 'visible' } };
    for (var k in base) if (!(k in o)) o[k] = base[k];
    var node = Plot.plot(o);
    if (legend) { node.style.fontFamily = Piece.font(); node.style.fontSize = '12px'; node.style.color = c.ink; node.style.background = 'transparent'; }
    el.appendChild(node);
  }
  render(); Piece.onResize(render);`;
}

// D3 조각 공용 그리기 본문. body 는 (svg, s, c) 로 그림.
function d3Draw(body) {
  return `
  function colors() { return { ink: Piece.tok('--ink'), muted: Piece.tok('--muted'), accent: Piece.tok('--accent'), bg: Piece.tok('--bg'), hair: Piece.mix('--ink', '--bg', 18), light: Piece.mix('--ink', '--bg', 10), ramp: Piece.ramp } }
  var body = ${body};
  function render() {
    var el = Piece.el(); el.innerHTML = '';
    var s = Piece.size(); if (s.w < 10 || s.h < 10) return;
    var c = colors();
    var svg = d3.select(el).append('svg').attr('width', s.w).attr('height', s.h).attr('viewBox', [0, 0, s.w, s.h])
      .style('font-family', Piece.font()).style('font-size', '12px').style('color', c.ink).style('display', 'block');
    body(svg, s, c);
  }
  render(); Piece.onResize(render);`;
}

// ---------- 데이터 ----------
function dataBeeswarm() {
  const g = rng(11); const rows = [];
  for (let i = 0; i < 150; i++) rows.push(r2(Math.exp(0.35 + 0.45 * g.n())));
  return rows;
}
function dataHistogram() {
  const g = rng(12); const rows = [];
  for (let i = 0; i < 420; i++) { const v = 3.2 + 0.55 * g.n(); rows.push(r1(Math.exp(v))); }
  return rows.filter((v) => v < 120);
}
function dataHexbin() {
  const g = rng(13); const rows = [];
  for (let i = 0; i < 900; i++) { const h = Math.max(0, 6 + 2.6 * g.n()); const s = Math.min(100, Math.max(20, 42 + 5.5 * h + 9 * g.n())); rows.push([r1(h), r1(s)]); }
  return rows;
}
function dataDensity() {
  const g = rng(14); const rows = [];
  for (let i = 0; i < 260; i++) rows.push([r1(Math.max(0.2, 2.5 + 1.1 * g.n())), r1(Math.max(1, 3 + 1.2 * g.n()))]);
  for (let i = 0; i < 200; i++) rows.push([r1(Math.max(0.2, 8 + 1.6 * g.n())), r1(Math.max(1, 9 + 1.8 * g.n()))]);
  return rows;
}
function dataDifference() {
  const g = rng(15); const rows = []; let a = 52, b = 50;
  for (let w = 1; w <= 52; w++) { a += 1.6 * g.n() + 0.15; b += 1.4 * g.n() + 0.05; rows.push({ w, a: r1(a + 6 * Math.sin(w / 8)), b: r1(b + 5 * Math.sin(w / 8 + 0.6)) }); }
  return rows;
}
function dataBox() {
  const g = rng(16); const teams = ['접수팀', '상담팀', '배송팀', '정산팀', '지원팀']; const rows = [];
  teams.forEach((t, i) => { const m = [18, 26, 34, 22, 30][i], sd = [4, 7, 9, 5, 12][i]; for (let k = 0; k < 60; k++) rows.push({ g: t, v: r1(Math.max(3, m + sd * g.n())) }); });
  return rows;
}
function dataTick() {
  const g = rng(17); const groups = ['기초 과정', '실무 과정', '심화 과정', '특강']; const rows = [];
  groups.forEach((t, i) => { const m = [4.1, 3.7, 4.3, 3.4][i], sd = [0.4, 0.6, 0.3, 0.7][i]; for (let k = 0; k < 45; k++) rows.push({ g: t, v: r2(Math.min(5, Math.max(1, m + sd * g.n()))) }); });
  return rows;
}
function dataCell() {
  const g = rng(18); const days = ['월', '화', '수', '목', '금', '토', '일']; const rows = [];
  days.forEach((d, di) => { for (let h = 0; h < 24; h += 2) { const peak = Math.exp(-((h - 13) ** 2) / 30) + 0.6 * Math.exp(-((h - 21) ** 2) / 10); const wk = di >= 5 ? 0.7 : 1; rows.push({ d, h, v: Math.round(Math.max(0, 120 * peak * wk + 18 + 8 * g.n())) }); } });
  return rows;
}
function dataFacet() {
  const g = rng(19); const regions = ['북부', '남부', '동부', '서부']; const rows = [];
  regions.forEach((r, i) => { let v = [40, 55, 30, 48][i]; const tr = [0.9, -0.3, 1.4, 0.2][i]; for (let m = 1; m <= 24; m++) { v += tr + 2.4 * g.n(); rows.push({ r, col: i % 2, row: Math.floor(i / 2), m, v: r1(v + 4 * Math.sin(m / 2)) }); } });
  return rows;
}
function dataStack() {
  const kinds = ['검색', '직접 방문', '추천 링크', '광고']; const rows = [];
  for (let y = 2015; y <= 2026; y++) { const t = y - 2015; const v = [30 + 2.2 * t, 35 - 1.4 * t, 15 + 0.8 * t, 20 - 0.6 * t + (t > 6 ? 1.5 : 0)]; kinds.forEach((k, i) => rows.push({ y, k, v: r1(v[i]) })); }
  return { kinds, rows };
}
function dataArrow() {
  return [
    { label: '접수', a: 42, b: 28 }, { label: '심사', a: 65, b: 47 }, { label: '승인', a: 30, b: 33 }, { label: '발송', a: 55, b: 31 },
    { label: '정산', a: 38, b: 36 }, { label: '보관', a: 22, b: 14 }, { label: '회신', a: 48, b: 52 }, { label: '종결', a: 26, b: 18 },
  ];
}
function dataVoronoi() {
  const g = rng(20); const rows = [];
  for (let i = 0; i < 42; i++) rows.push([r1(g.u() * 20), r1(g.u() * 12)]);
  return rows;
}
function dataRegression() {
  const g = rng(21); const rows = [];
  for (let i = 0; i < 64; i++) { const x = 5 + g.u() * 95; rows.push([r1(x), r1(Math.max(2, 14 + 0.62 * x + 9 * g.n()))]); }
  return rows;
}
function dataVector() {
  const rows = [];
  for (let i = 0; i < 14; i++) for (let j = 0; j < 9; j++) {
    const x = i, y = j; const dx = x - 6.5, dy = y - 4; const ang = (Math.atan2(dy, dx) * 180) / Math.PI + 90 + 25; const sp = Math.min(1, Math.hypot(dx, dy) / 6);
    rows.push({ x, y, a: Math.round(ang), s: r2(0.3 + 0.7 * sp) });
  }
  return rows;
}
const PACK = {
  name: '전체', children: [
    { name: '제품', children: [{ name: '앱', value: 34 }, { name: '웹', value: 26 }, { name: '설계', value: 14 }, { name: '시험', value: 9 }] },
    { name: '영업', children: [{ name: '국내', value: 22 }, { name: '해외', value: 15 }, { name: '제휴', value: 8 }] },
    { name: '운영', children: [{ name: '고객', value: 18 }, { name: '물류', value: 12 }, { name: '구매', value: 6 }] },
    { name: '경영', children: [{ name: '재무', value: 9 }, { name: '인사', value: 7 }, { name: '법무', value: 4 }] },
  ],
};
const TREE = {
  name: '본부', children: [
    { name: '기획', children: [{ name: '전략' }, { name: '조사' }, { name: '예산' }] },
    { name: '개발', children: [{ name: '앱' }, { name: '웹' }, { name: '서버' }, { name: '데이터' }] },
    { name: '디자인', children: [{ name: '화면' }, { name: '브랜드' }] },
    { name: '운영', children: [{ name: '고객' }, { name: '물류' }, { name: '정산' }] },
    { name: '영업', children: [{ name: '국내' }, { name: '해외' }, { name: '제휴' }] },
  ],
};
function dataStream() {
  const keys = ['문서', '영상', '음성', '이미지', '코드']; const rows = [];
  for (let m = 0; m < 24; m++) {
    const o = { m: m + 1 };
    keys.forEach((k, i) => { o[k] = r1(6 + 5 * Math.sin(m / (3 + i) + i * 1.3) + 4 * Math.exp(-((m - 6 - i * 3.5) ** 2) / 18) + i * 0.6 + 6); });
    rows.push(o);
  }
  return { keys, rows };
}
const CHORD = {
  names: ['기획', '개발', '디자인', '운영', '영업'],
  matrix: [
    [0, 14, 8, 5, 6],
    [9, 0, 11, 7, 3],
    [6, 12, 0, 4, 5],
    [4, 8, 3, 0, 10],
    [7, 4, 6, 9, 0],
  ],
};

// ---------- 종류 정의 ----------
const KINDS = [
  {
    slug: 'oss-plot-beeswarm', kind: '점 분포(비스웜)', ko: '겹치지 않게 쌓은 점 분포', en: 'Dodged dot distribution',
    oneLiner: '값마다 점 하나를 놓고 겹치는 점을 위아래로 비켜 쌓아 개별 관측과 분포 모양을 함께 보이는 점 분포',
    answers: ['분포'], expression: ['점 하나가 관측 하나', '비켜 쌓기(dodge)', '흑백 기본'],
    dataShape: '{kicker, title, note, xLabel, values: [숫자] 30-300개}', useWhen: '관측 수가 수백 개 이하이고 개별 값이 보여야 할 때',
    avoid: '관측이 수천 개라 점이 판 밖으로 넘칠 때', credit: 'plot',
    data: { kicker: '응답 시간', title: '요청 대부분이 2초 안에 끝남', note: '요청 150건의 응답 시간. 예시 데이터', xLabel: '응답 시간(초)', values: dataBeeswarm() },
    spec: `function (s, c) {
      var r = s.narrow ? 2.2 : 3.4;
      return { marginLeft: 14, marginRight: 14, x: { label: D.xLabel, ticks: s.narrow ? 4 : 8, labelAnchor: 'center', labelArrow: 'none' },
        marks: [Plot.dotX(D.values, Plot.dodgeY('middle', { x: function (d) { return d; }, r: r, fill: c.accent }))] };
    }`,
  },
  {
    slug: 'oss-plot-histogram', kind: '히스토그램', ko: '구간 나눔 히스토그램', en: 'Binned histogram',
    oneLiner: '값의 범위를 같은 폭 구간으로 나누고 구간마다 관측 수를 막대 높이로 세운 히스토그램',
    answers: ['분포'], expression: ['구간 묶기(binX)', '0 기준선', '흑백 기본'],
    dataShape: '{kicker, title, note, xLabel, yLabel, values: [숫자] 50개 이상}', useWhen: '연속 값의 모양, 치우침, 봉우리 수를 볼 때',
    avoid: '관측이 30개 미만이거나 범주 값일 때', credit: 'plot',
    data: { kicker: '주문 금액', title: '주문 금액은 20만 원대에 몰리고 오른쪽 꼬리가 긺', note: '주문 400여 건. 예시 데이터', xLabel: '주문 금액(만 원)', yLabel: '주문 수', values: dataHistogram() },
    spec: `function (s, c) {
      return { marginLeft: s.narrow ? 34 : 44, x: { label: D.xLabel, ticks: s.narrow ? 4 : 8, labelAnchor: 'center', labelArrow: 'none' }, y: { label: D.yLabel, grid: true, ticks: s.narrow ? 4 : 6, labelArrow: 'none' },
        marks: [Plot.rectY(D.values, Plot.binX({ y: 'count' }, { x: function (d) { return d; }, thresholds: s.narrow ? 14 : 24, fill: c.accent, insetLeft: 0.5, insetRight: 0.5 })), Plot.ruleY([0])] };
    }`,
  },
  {
    slug: 'oss-plot-hexbin', kind: '육각 묶음 산점도', ko: '육각 칸 밀도 산점도', en: 'Hexbin scatter',
    oneLiner: '점이 많아 겹치는 산점도를 육각 칸으로 묶고 칸마다 점 수를 진하기로 칠한 2차원 밀도 그림',
    answers: ['분포', '관계'], expression: ['육각 묶기(hexbin)', '진하기 = 점 수', '흑백 기본'],
    dataShape: '{kicker, title, note, xLabel, yLabel, points: [[x, y]] 300개 이상}', useWhen: '점이 수백 개 이상이라 일반 산점도가 뭉개질 때',
    avoid: '점이 100개 미만이라 칸이 듬성듬성할 때', credit: 'plot',
    data: { kicker: '공부 시간과 점수', title: '공부 시간이 늘수록 점수 띠가 위로 이동함', note: '응시자 900명. 예시 데이터', xLabel: '주간 공부 시간(시간)', yLabel: '점수', points: dataHexbin() },
    spec: `function (s, c) {
      return { marginLeft: s.narrow ? 34 : 44, x: { label: D.xLabel, ticks: s.narrow ? 4 : 8, labelAnchor: 'center', labelArrow: 'none' }, y: { label: D.yLabel, ticks: s.narrow ? 4 : 6, labelArrow: 'none' },
        color: { type: 'linear', range: [c.light, c.accent] },
        marks: [Plot.hexgrid({ binWidth: s.narrow ? 14 : 20, stroke: c.hair, clip: true }), Plot.dot(D.points, Plot.hexbin({ fill: 'count' }, { x: '0', y: '1', binWidth: s.narrow ? 14 : 20, clip: true }))] };
    }`,
  },
  {
    slug: 'oss-plot-density', kind: '밀도 등고선', ko: '2차원 밀도 등고선', en: 'Density contours',
    oneLiner: '점 구름 위에 같은 밀도를 잇는 등고선을 겹쳐 무리가 몇 개이고 어디에 모였는지 보이는 그림',
    answers: ['분포', '관계'], expression: ['밀도 등고선(density)', '옅은 점 바탕', '흑백 기본'],
    dataShape: '{kicker, title, note, xLabel, yLabel, points: [[x, y]] 100개 이상}', useWhen: '두 값의 결합 분포에서 무리의 수와 위치를 볼 때',
    avoid: '점이 50개 미만이거나 한 축이 범주일 때', credit: 'plot',
    data: { kicker: '방문 행동', title: '짧게 보고 나가는 무리와 오래 머무는 무리로 갈림', note: '방문 460건의 체류 시간과 열람 쪽수. 예시 데이터', xLabel: '체류 시간(분)', yLabel: '열람 쪽수', points: dataDensity() },
    spec: `function (s, c) {
      return { marginLeft: s.narrow ? 30 : 40, x: { label: D.xLabel, ticks: s.narrow ? 4 : 8, labelAnchor: 'center', labelArrow: 'none' }, y: { label: D.yLabel, ticks: s.narrow ? 4 : 6, labelArrow: 'none' },
        marks: [Plot.dot(D.points, { x: '0', y: '1', r: 1.5, fill: c.hair }), Plot.density(D.points, { x: '0', y: '1', stroke: c.accent, strokeWidth: 1, bandwidth: s.narrow ? 14 : 20 })] };
    }`,
  },
  {
    slug: 'oss-plot-waffle', kind: '와플 막대', ko: '칸 세기 와플 막대', en: 'Waffle bar',
    oneLiner: '막대를 같은 크기 칸으로 쪼개 한 칸이 한 단위가 되게 세운 와플 막대',
    answers: ['비교'], expression: ['칸 하나 = 한 단위(waffleY)', '0 기준선', '흑백 기본'],
    dataShape: '{kicker, title, note, yLabel, unit, rows: [{label, value}] 3-10행}', useWhen: '건수처럼 셀 수 있는 양을 몇 개 범주로 비교할 때',
    avoid: '값이 수천 이상이라 칸이 너무 작아질 때, 음수 값', credit: 'plot',
    data: { kicker: '요일별 문의', title: '문의는 월요일에 가장 많고 주말에 줄어듦', note: '한 주 문의 건수. 한 칸이 1건. 예시 데이터', yLabel: '문의 수(건)', unit: 1,
      rows: [{ label: '월', value: 58 }, { label: '화', value: 44 }, { label: '수', value: 41 }, { label: '목', value: 39 }, { label: '금', value: 35 }, { label: '토', value: 17 }, { label: '일', value: 12 }] },
    spec: `function (s, c) {
      return { marginLeft: s.narrow ? 30 : 40, x: { label: null, domain: D.rows.map(function (d) { return d.label; }) }, y: { label: D.yLabel, ticks: s.narrow ? 4 : 6, grid: true, labelArrow: 'none' },
        marks: [Plot.waffleY(D.rows, { x: 'label', y: 'value', unit: D.unit, fill: c.accent }), Plot.ruleY([0])] };
    }`,
  },
  {
    slug: 'oss-plot-difference', kind: '두 선 사이 채움', ko: '두 선 사이 앞뒤 채움', en: 'Difference chart',
    oneLiner: '두 시계열 사이를 채우되 어느 쪽이 위인지에 따라 진한 면과 옅은 면으로 나눠 칠한 차이 그림',
    answers: ['편차', '추이'], expression: ['위아래 바뀜에 따라 면 색 교대(differenceY)', '두 선', '흑백 기본'],
    dataShape: '{kicker, title, note, xLabel, yLabel, aLabel, bLabel, rows: [{w, a, b}] 10-200행}', useWhen: '두 계열이 서로 앞서거니 뒤서거니 할 때 앞선 구간을 보일 때',
    avoid: '계열이 셋 이상일 때', credit: 'plot',
    data: { kicker: '주간 방문 수', title: '올해 방문은 상반기 대부분 작년을 앞섬', note: '진한 면은 올해가 많은 주, 옅은 면은 작년이 많은 주. 단위 천 명. 예시 데이터', xLabel: '주차', yLabel: '방문 수(천 명)', aLabel: '올해', bLabel: '작년', rows: dataDifference() },
    spec: `function (s, c) {
      var g = c.ramp(3);
      return { marginLeft: s.narrow ? 30 : 40, x: { label: D.xLabel, ticks: s.narrow ? 4 : 10, labelAnchor: 'center', labelArrow: 'none' }, y: { label: D.yLabel, grid: true, ticks: s.narrow ? 4 : 6, labelArrow: 'none' },
        marks: [Plot.differenceY(D.rows, { x: 'w', y1: 'b', y2: 'a', positiveFill: g[0], negativeFill: g[2], fillOpacity: 0.45, stroke: c.ink, strokeWidth: 1.2 })] };
    }`,
  },
  {
    slug: 'oss-plot-box', kind: '박스 플롯', ko: '가로 상자 수염 그림', en: 'Horizontal box plot',
    oneLiner: '묶음마다 중앙값, 사분위 상자, 수염, 벗어난 점을 가로로 그어 퍼짐과 치우침을 비교하는 상자 그림',
    answers: ['분포', '비교'], expression: ['사분위 상자(boxX)', '벗어난 점 표시', '흑백 기본'],
    dataShape: '{kicker, title, note, xLabel, rows: [{g, v}] 묶음 2-10개, 묶음당 10개 이상}', useWhen: '여러 묶음의 중앙값과 퍼짐을 한 번에 비교할 때',
    avoid: '봉우리가 둘인 분포처럼 모양 자체가 중요할 때', credit: 'plot',
    data: { kicker: '팀별 처리 시간', title: '지원팀은 중앙값보다 퍼짐이 큼', note: '팀별 60건의 건당 처리 시간. 예시 데이터', xLabel: '처리 시간(분)', rows: dataBox() },
    spec: `function (s, c) {
      return { marginLeft: s.narrow ? 52 : 64, x: { label: D.xLabel, grid: true, ticks: s.narrow ? 4 : 8, labelAnchor: 'center', labelArrow: 'none' }, y: { label: null },
        marks: [Plot.boxX(D.rows, { x: 'v', y: 'g', fill: c.hair, stroke: c.ink, r: 2 })] };
    }`,
  },
  {
    slug: 'oss-plot-tick', kind: '눈금 띠 분포', ko: '눈금 띠 분포 그림', en: 'Tick strip plot',
    oneLiner: '관측마다 짧은 눈금 하나를 줄 위에 그어 묶음별 값이 어디에 몰렸는지 보이는 띠 그림',
    answers: ['분포', '비교'], expression: ['관측마다 눈금(tickX)', '반투명 겹침', '흑백 기본'],
    dataShape: '{kicker, title, note, xLabel, rows: [{g, v}] 묶음 2-8개}', useWhen: '묶음별 관측이 수십 개이고 개별 값과 쏠림을 함께 볼 때',
    avoid: '관측이 수천 개라 눈금이 한 덩어리로 칠해질 때', credit: 'plot',
    data: { kicker: '과정별 만족도', title: '심화 과정 점수가 가장 좁게 모임', note: '과정별 수강생 45명의 5점 만점 만족도. 예시 데이터', xLabel: '만족도(5점 만점)', rows: dataTick() },
    spec: `function (s, c) {
      return { marginLeft: s.narrow ? 62 : 72, x: { label: D.xLabel, domain: [1, 5], grid: true, ticks: s.narrow ? 4 : 8, labelAnchor: 'center', labelArrow: 'none' }, y: { label: null },
        marks: [Plot.tickX(D.rows, { x: 'v', y: 'g', stroke: c.accent, strokeOpacity: 0.45, strokeWidth: 1.5 })] };
    }`,
  },
  {
    slug: 'oss-plot-cell', kind: '히트맵(범주 × 범주)', ko: '요일 시간대 셀 히트맵', en: 'Cell heatmap',
    oneLiner: '두 범주가 만나는 칸마다 값을 진하기로 칠해 어느 조합에 값이 몰리는지 보이는 셀 히트맵',
    answers: ['비교', '분포'], expression: ['칸 진하기 = 값(cell)', '연속 회색 단계', '흑백 기본'],
    dataShape: '{kicker, title, note, xLabel, rows: [{d, h, v}] 행 범주 2-12개 × 열 범주 2-24개}', useWhen: '요일 × 시간대처럼 두 범주 조합의 크기를 훑을 때',
    avoid: '정확한 값을 읽어야 할 때', credit: 'plot',
    data: { kicker: '시간대별 방문', title: '평일 낮 1시 무렵에 방문이 몰림', note: '요일과 2시간 구간별 방문 수. 진할수록 많음. 예시 데이터', xLabel: '시작 시각(시)', rows: dataCell() },
    spec: `function (s, c) {
      return { marginLeft: 30, x: { label: D.xLabel, ticks: s.narrow ? [0, 6, 12, 18] : undefined, labelAnchor: 'center', labelArrow: 'none' }, y: { label: null, domain: ['월', '화', '수', '목', '금', '토', '일'] },
        color: { type: 'linear', range: [c.light, c.accent] },
        marks: [Plot.cell(D.rows, { x: 'h', y: 'd', fill: 'v', inset: 0.5 })] };
    }`,
  },
  {
    slug: 'oss-plot-facet', kind: '작은 그림 여러 장(small multiples)', ko: '지역별 작은 선 그래프 네 칸', en: 'Faceted line small multiples',
    oneLiner: '지역마다 같은 축의 작은 선 그래프를 2 × 2 칸에 나눠 그려 흐름을 나란히 비교하는 작은 배수',
    answers: ['추이', '비교'], expression: ['칸 나누기(facet)', '같은 축척', '칸 이름 직접 표기', '흑백 기본'],
    dataShape: '{kicker, title, note, xLabel, yLabel, rows: [{r, col, row, m, v}] 칸 4개}', useWhen: '같은 지표를 여러 묶음에서 따로 보되 축은 같게 둘 때',
    avoid: '묶음이 9개를 넘어 칸이 너무 작아질 때', credit: 'plot',
    data: { kicker: '지역별 월 판매', title: '동부만 두 해 내내 꾸준히 오름', note: '지역별 24개월 판매량. 단위 천 개. 예시 데이터', xLabel: '개월', yLabel: '판매(천 개)', rows: dataFacet() },
    spec: `function (s, c) {
      var names = []; D.rows.forEach(function (d) { if (!names.some(function (n) { return n.r === d.r; })) names.push({ r: d.r, col: d.col, row: d.row }); });
      return { marginLeft: s.narrow ? 30 : 40, insetTop: 20, fx: { axis: null, padding: 0.08 }, fy: { axis: null, padding: 0.12 },
        x: { label: D.xLabel, ticks: s.narrow ? 3 : 6, labelAnchor: 'center', labelArrow: 'none' }, y: { label: D.yLabel, grid: true, ticks: s.narrow ? 3 : 4, labelArrow: 'none' },
        marks: [Plot.frame({ stroke: c.hair }), Plot.lineY(D.rows, { x: 'm', y: 'v', fx: 'col', fy: 'row', stroke: c.accent, strokeWidth: 1.6 }),
          Plot.text(names, { fx: 'col', fy: 'row', text: 'r', frameAnchor: 'top-left', dx: 6, dy: 6, fill: c.ink, fontWeight: 600 })] };
    }`,
  },
  {
    slug: 'oss-plot-stack-normalize', kind: '영역(쌓은·100%)', ko: '100% 누적 면', en: 'Normalized stacked area',
    oneLiner: '해마다 계열 몫을 위아래로 쌓아 전체를 100%로 맞춘 면 그래프로 구성 비율의 변화를 보이는 그림',
    answers: ['구성', '추이'], expression: ['정규화 쌓기(stackY normalize)', '회색 단계 계열', '범례', '흑백 기본'],
    dataShape: '{kicker, title, note, xLabel, yLabel, kinds: [이름] 2-6개, rows: [{y, k, v}]}', useWhen: '전체 크기보다 구성 몫의 변화가 결론일 때',
    avoid: '전체 크기 변화가 중요할 때, 계열이 7개 이상일 때', credit: 'plot',
    data: { kicker: '유입 경로 구성', title: '검색 몫이 열두 해 동안 꾸준히 커짐', note: '해마다 유입 경로별 몫. 예시 데이터', xLabel: '연도', yLabel: '몫(%)', ...dataStack() },
    spec: `function (s, c) {
      return { marginLeft: s.narrow ? 34 : 40, x: { label: D.xLabel, ticks: s.narrow ? 4 : 8, tickFormat: 'd', labelAnchor: 'center', labelArrow: 'none' }, y: { label: D.yLabel, percent: true, ticks: s.narrow ? 4 : 5, labelArrow: 'none' },
        color: { domain: D.kinds, range: c.ramp(D.kinds.length), legend: true },
        marks: [Plot.areaY(D.rows, Plot.stackY({ offset: 'normalize', order: D.kinds }, { x: 'y', y: 'v', fill: 'k', stroke: c.bg, strokeWidth: 0.6 })), Plot.ruleY([0, 1])] };
    }`,
  },
  {
    slug: 'oss-plot-arrow', kind: '전후 비교(before/after)', ko: '전후 변화 화살표', en: 'Before-after arrows',
    oneLiner: '항목마다 이전 값에서 이후 값으로 화살표를 그어 줄었는지 늘었는지와 그 폭을 함께 보이는 그림',
    answers: ['편차', '비교'], expression: ['화살표 방향 = 증감(arrow)', '시작점 표시', '흑백 기본'],
    dataShape: '{kicker, title, note, xLabel, rows: [{label, a, b}] 3-15행}', useWhen: '같은 항목의 전후 두 시점 값을 비교할 때',
    avoid: '시점이 셋 이상일 때', credit: 'plot',
    data: { kicker: '단계별 처리 시간', title: '여덟 단계 중 여섯 단계가 짧아짐', note: '개편 전 평균에서 개편 후 평균으로. 예시 데이터', xLabel: '처리 시간(분)', rows: dataArrow() },
    spec: `function (s, c) {
      return { marginLeft: s.narrow ? 40 : 48, x: { label: D.xLabel, grid: true, ticks: s.narrow ? 4 : 8, labelAnchor: 'center', labelArrow: 'none' }, y: { label: null, domain: D.rows.map(function (d) { return d.label; }) },
        marks: [Plot.dot(D.rows, { x: 'a', y: 'label', r: 2.5, fill: c.muted }), Plot.arrow(D.rows, { x1: 'a', x2: 'b', y1: 'label', y2: 'label', stroke: c.accent, strokeWidth: 1.6, headLength: 7, inset: 1 })] };
    }`,
  },
  {
    slug: 'oss-plot-voronoi', kind: '보로노이', ko: '가장 가까운 점 영역 보로노이', en: 'Voronoi mesh',
    oneLiner: '평면을 가장 가까운 점 기준으로 나눈 경계를 그어 지점마다 맡는 범위를 보이는 보로노이 그림',
    answers: ['공간'], expression: ['보로노이 경계(voronoiMesh)', '지점 점', '흑백 기본'],
    dataShape: '{kicker, title, note, xLabel, yLabel, points: [[x, y]] 5-300개}', useWhen: '지점마다 가장 가까운 구역이 어디까지인지 보일 때',
    avoid: '지점 사이 거리가 실제 이동 거리와 크게 다를 때', credit: 'plot',
    data: { kicker: '보관소 담당 구역', title: '외곽 보관소는 맡는 구역이 넓음', note: '보관소 42곳과 직선거리 기준 담당 구역. 예시 데이터', xLabel: '동서(km)', yLabel: '남북(km)', points: dataVoronoi() },
    spec: `function (s, c) {
      return { marginLeft: s.narrow ? 30 : 36, x: { label: D.xLabel, domain: [0, 20], ticks: s.narrow ? 4 : 8, labelAnchor: 'center', labelArrow: 'none' }, y: { label: D.yLabel, domain: [0, 12], ticks: s.narrow ? 3 : 6, labelArrow: 'none' },
        marks: [Plot.frame({ stroke: c.hair }), Plot.voronoiMesh(D.points, { x: '0', y: '1', stroke: c.muted, strokeOpacity: 0.7 }), Plot.dot(D.points, { x: '0', y: '1', r: 2.6, fill: c.accent })] };
    }`,
  },
  {
    slug: 'oss-plot-regression', kind: '회귀선과 신뢰 띠(regression with confidence band)', ko: '선형 회귀선과 신뢰 띠', en: 'Linear regression with band',
    oneLiner: '산점도 위에 직선 회귀선과 95% 신뢰 띠를 겹쳐 두 값이 함께 움직이는 정도를 보이는 그림',
    answers: ['관계'], expression: ['회귀선(linearRegressionY)', '95% 신뢰 띠', '흑백 기본'],
    dataShape: '{kicker, title, note, xLabel, yLabel, points: [[x, y]] 10개 이상}', useWhen: '한 값이 늘 때 다른 값이 어느 정도 따라 느는지 보일 때',
    avoid: '관계가 곡선이거나 묶음별로 기울기가 다를 때', credit: 'plot',
    data: { kicker: '광고비와 문의', title: '광고비 10만 원당 문의가 6건가량 늘어남', note: '64개 지점의 월 광고비와 문의 수. 띠는 95% 신뢰 구간. 예시 데이터', xLabel: '월 광고비(만 원)', yLabel: '문의 수(건)', points: dataRegression() },
    spec: `function (s, c) {
      return { marginLeft: s.narrow ? 30 : 40, x: { label: D.xLabel, ticks: s.narrow ? 4 : 8, labelAnchor: 'center', labelArrow: 'none' }, y: { label: D.yLabel, grid: true, ticks: s.narrow ? 4 : 6, labelArrow: 'none' },
        marks: [Plot.dot(D.points, { x: '0', y: '1', r: 3, fill: c.muted, fillOpacity: 0.7 }), Plot.linearRegressionY(D.points, { x: '0', y: '1', stroke: c.accent, fill: c.accent, strokeWidth: 1.6 })] };
    }`,
  },
  {
    slug: 'oss-plot-vector', kind: '평면 유속 벡터장', ko: '격자 벡터 필드', en: 'Vector field',
    oneLiner: '격자 점마다 방향과 세기를 짧은 선분의 각도와 길이로 그어 평면 위 흐름을 보이는 벡터장',
    answers: ['공간', '흐름'], expression: ['선분 각도 = 방향, 길이 = 세기(vector)', '격자 배치', '흑백 기본'],
    dataShape: '{kicker, title, note, xLabel, yLabel, rows: [{x, y, a(도), s(0-1)}]}', useWhen: '바람, 물, 이동처럼 위치마다 방향과 세기가 있는 값을 보일 때',
    avoid: '방향 없이 크기만 있을 때', credit: 'plot',
    data: { kicker: '실내 공기 흐름', title: '가운데를 돌며 바깥으로 갈수록 빨라짐', note: '바닥 격자 126점의 바람 방향과 세기. 예시 데이터', xLabel: '가로 위치(m)', yLabel: '세로 위치(m)', rows: dataVector() },
    spec: `function (s, c) {
      return { marginLeft: s.narrow ? 28 : 34, inset: 10, x: { label: D.xLabel, ticks: s.narrow ? 4 : 7, labelAnchor: 'center', labelArrow: 'none' }, y: { label: D.yLabel, ticks: s.narrow ? 3 : 5, labelArrow: 'none' },
        length: { range: [2, s.narrow ? 12 : 22] },
        marks: [Plot.vector(D.rows, { x: 'x', y: 'y', rotate: 'a', length: 's', anchor: 'middle', stroke: c.accent, strokeWidth: 1.3 })] };
    }`,
  },
  // ---------- D3 ----------
  {
    slug: 'oss-d3-pack', kind: '원 묶음(circle packing)', ko: '원 채우기 묶음', en: 'Circle packing',
    oneLiner: '바깥 원 안에 하위 항목 원을 값 크기대로 빽빽이 채워 묶음과 크기를 함께 보이는 원 채우기',
    answers: ['위계', '구성'], expression: ['원 넓이 = 값(d3.pack)', '깊이별 회색 단계', '흑백 기본'],
    dataShape: '{kicker, title, note, tree: {name, children: [{name, children: [{name, value}]}]}} 2단, 잎 5-40개', useWhen: '2단 묶음의 구성과 대략의 크기를 한눈에 보일 때',
    avoid: '크기를 정확히 비교해야 할 때(막대가 나음)', credit: 'd3',
    data: { kicker: '부서별 인원', title: '제품 부문이 인원의 3분의 1을 넘음', note: '부문과 팀별 인원. 원 넓이가 인원. 예시 데이터', tree: PACK },
    body: `function (svg, s, c) {
      var pad = 4, size = Math.min(s.w, s.h) - pad * 2;
      var root = d3.pack().size([size, size]).padding(function (d) { return d.depth === 0 ? 6 : 3; })(d3.hierarchy(D.tree).sum(function (d) { return d.value || 0; }).sort(function (a, b) { return b.value - a.value; }));
      var g = svg.append('g').attr('transform', 'translate(' + ((s.w - size) / 2) + ',' + ((s.h - size) / 2) + ')');
      var fills = [c.light, c.hair, Piece.mix('--ink', '--bg', 34)];
      g.selectAll('circle').data(root.descendants()).join('circle').attr('cx', function (d) { return d.x; }).attr('cy', function (d) { return d.y; }).attr('r', function (d) { return d.r; })
        .attr('fill', function (d) { return d.depth === 0 ? 'none' : fills[d.depth]; }).attr('stroke', function (d) { return d.depth === 0 ? c.hair : d.depth === 1 ? c.muted : 'none'; });
      var leaves = root.leaves().filter(function (d) { return d.r > 15; });
      var t = g.selectAll('text.leaf').data(leaves).join('text').attr('class', 'leaf').attr('x', function (d) { return d.x; }).attr('y', function (d) { return d.y; }).attr('text-anchor', 'middle').attr('fill', c.ink);
      t.append('tspan').attr('x', function (d) { return d.x; }).attr('dy', function (d) { return d.r > 24 ? '-0.2em' : '0.35em'; }).text(function (d) { return d.data.name; });
      t.filter(function (d) { return d.r > 24; }).append('tspan').attr('x', function (d) { return d.x; }).attr('dy', '1.2em').attr('fill', c.muted).text(function (d) { return d.value; });
      g.selectAll('text.grp').data(root.children).join('text').attr('class', 'grp').attr('x', function (d) { return d.x; }).attr('y', function (d) { return d.y - d.r + 2; }).attr('dy', '-0.25em')
        .attr('text-anchor', 'middle').attr('font-weight', 600).attr('fill', c.ink).attr('stroke', c.bg).attr('stroke-width', 3).attr('paint-order', 'stroke').text(function (d) { return d.data.name; });
    }`,
  },
  {
    slug: 'oss-d3-tree-radial', kind: '트리·덴드로그램', ko: '방사형 나무', en: 'Radial tree',
    oneLiner: '뿌리를 가운데 두고 하위 항목을 바깥 고리로 뻗어 나가게 배치한 방사형 나무 그림',
    answers: ['위계'], expression: ['방사 배치(d3.tree radial)', '곡선 가지', '흑백 기본'],
    dataShape: '{kicker, title, note, tree: {name, children: [...]}} 2-3단, 잎 6-30개, 이름 4자 이하 권장', useWhen: '가지 수가 많은 조직이나 분류를 좁은 판에 담을 때',
    avoid: '이름이 길거나 잎이 40개를 넘을 때', credit: 'd3',
    data: { kicker: '본부 조직', title: '다섯 부서 아래 열다섯 팀', note: '본부의 부서와 팀 구성. 예시 데이터', tree: TREE },
    body: `function (svg, s, c) {
      var R = Math.max(40, Math.min(s.w, s.h) / 2 - (s.narrow ? 34 : 48));
      var root = d3.tree().size([2 * Math.PI, R]).separation(function (a, b) { return (a.parent === b.parent ? 1 : 2) / a.depth; })(d3.hierarchy(D.tree));
      var g = svg.append('g').attr('transform', 'translate(' + s.w / 2 + ',' + s.h / 2 + ')');
      g.append('g').attr('fill', 'none').attr('stroke', c.muted).attr('stroke-opacity', 0.6).attr('stroke-width', 1.2).selectAll('path').data(root.links()).join('path')
        .attr('d', d3.linkRadial().angle(function (d) { return d.x; }).radius(function (d) { return d.y; }));
      g.append('g').selectAll('circle').data(root.descendants()).join('circle')
        .attr('transform', function (d) { return 'rotate(' + (d.x * 180 / Math.PI - 90) + ') translate(' + d.y + ',0)'; })
        .attr('fill', function (d) { return d.children ? c.accent : c.muted; }).attr('r', 2.8);
      g.append('g').attr('stroke-linejoin', 'round').attr('stroke-width', 3).selectAll('text').data(root.leaves()).join('text')
        .attr('transform', function (d) { return 'rotate(' + (d.x * 180 / Math.PI - 90) + ') translate(' + d.y + ',0) rotate(' + (d.x >= Math.PI ? 180 : 0) + ')'; })
        .attr('dy', '0.32em').attr('x', function (d) { return (d.x < Math.PI) === !d.children ? 6 : -6; })
        .attr('text-anchor', function (d) { return (d.x < Math.PI) === !d.children ? 'start' : 'end'; })
        .attr('paint-order', 'stroke').attr('stroke', c.bg).attr('fill', c.ink)
        .text(function (d) { return d.data.name; });
      g.append('g').selectAll('text').data(root.children).join('text')
        .attr('transform', function (d) { var a = d.x - Math.PI / 2; return 'translate(' + d.y * Math.cos(a) + ',' + d.y * Math.sin(a) + ')'; })
        .attr('dy', '-0.6em').attr('text-anchor', 'middle').attr('font-weight', 600).attr('fill', c.ink)
        .attr('paint-order', 'stroke').attr('stroke', c.bg).attr('stroke-width', 3).attr('stroke-linejoin', 'round').text(function (d) { return d.data.name; });
      g.append('text').attr('text-anchor', 'middle').attr('dy', '-0.7em').attr('font-weight', 600).attr('fill', c.ink).attr('paint-order', 'stroke').attr('stroke', c.bg).attr('stroke-width', 3).text(root.data.name);
    }`,
  },
  {
    slug: 'oss-d3-streamgraph', kind: '스트림그래프', ko: '흔들림 기준 스트림그래프', en: 'Streamgraph',
    oneLiner: '계열 면을 가운데 축 둘레로 흔들리게 쌓아 시기마다 어떤 계열이 부풀고 줄어드는지 보이는 스트림그래프',
    answers: ['추이', '구성'], expression: ['흔들림 쌓기(stack wiggle)', '안쪽부터 큰 계열', '계열 이름 직접 표기', '흑백 기본'],
    dataShape: '{kicker, title, note, xLabel, keys: [이름] 3-8개, rows: [{m, <key>: 값}] 10행 이상}', useWhen: '여러 계열의 흐름과 부풂의 시기를 인상으로 전할 때',
    avoid: '계열별 정확한 값이나 합계를 읽어야 할 때', credit: 'd3',
    data: { kicker: '자료 형태별 업로드', title: '음성과 이미지 업로드가 차례로 부풀었다 줄어듦', note: '24개월 동안 형태별 업로드 수. 예시 데이터', xLabel: '개월', ...dataStream() },
    body: `function (svg, s, c) {
      var m = { t: 8, r: 10, b: 42, l: 10 };
      var series = d3.stack().keys(D.keys).offset(d3.stackOffsetWiggle).order(d3.stackOrderInsideOut)(D.rows);
      var x = d3.scaleLinear().domain(d3.extent(D.rows, function (d) { return d.m; })).range([m.l, s.w - m.r]);
      var y = d3.scaleLinear().domain([d3.min(series, function (sr) { return d3.min(sr, function (d) { return d[0]; }); }), d3.max(series, function (sr) { return d3.max(sr, function (d) { return d[1]; }); })]).range([s.h - m.b, m.t]);
      var col = c.ramp(D.keys.length);
      var area = d3.area().x(function (d) { return x(d.data.m); }).y0(function (d) { return y(d[0]); }).y1(function (d) { return y(d[1]); }).curve(d3.curveBasis);
      svg.append('g').selectAll('path').data(series).join('path').attr('d', area).attr('fill', function (d) { return col[D.keys.indexOf(d.key)]; }).attr('stroke', c.bg).attr('stroke-width', 0.8);
      svg.append('g').selectAll('text').data(series).join('text').each(function (sr) {
        var best = sr[0], bw = -1; sr.forEach(function (d, i) { if (i > 1 && i < sr.length - 2 && d[1] - d[0] > bw) { bw = d[1] - d[0]; best = d; } });
        var ok = y(best[0]) - y(best[1]) > 15;
        d3.select(this).attr('x', x(best.data.m)).attr('y', (y(best[0]) + y(best[1])) / 2).attr('dy', '0.35em').attr('text-anchor', 'middle')
          .attr('fill', D.keys.indexOf(sr.key) === 0 ? c.bg : c.ink).text(ok ? sr.key : '');
      });
      var ax = svg.append('g').attr('transform', 'translate(0,' + (s.h - m.b + 6) + ')').call(d3.axisBottom(x).ticks(s.narrow ? 4 : 8).tickSizeOuter(0));
      ax.selectAll('text').attr('fill', c.ink).style('font-size', '12px'); ax.selectAll('line,path').attr('stroke', c.muted);
      svg.append('text').attr('x', s.w / 2).attr('y', s.h - 2).attr('text-anchor', 'middle').attr('fill', c.ink).text(D.xLabel);
    }`,
  },
  {
    slug: 'oss-d3-chord', kind: '코드 다이어그램', ko: '부서 간 이동 코드 도해', en: 'Chord diagram',
    oneLiner: '원 둘레에 묶음을 호로 놓고 묶음 사이 오간 양을 띠 굵기로 이어 서로 주고받는 관계를 보이는 코드 도해',
    answers: ['흐름', '연결'], expression: ['호 길이 = 내보낸 양(d3.chord)', '띠 굵기 = 오간 양', '회색 단계 묶음', '흑백 기본'],
    dataShape: '{kicker, title, note, names: [이름] 3-10개, matrix: n × n 숫자, matrix[i][j] 는 i 에서 j 로}', useWhen: '묶음 사이 양방향 이동이나 교류를 한 장에 보일 때',
    avoid: '묶음이 10개를 넘거나 방향과 순서를 정확히 읽어야 할 때', credit: 'd3',
    data: { kicker: '부서 간 이동', title: '개발과 기획 사이 이동이 가장 잦음', note: '지난 3년 부서 간 이동 인원. 띠 굵기가 인원. 예시 데이터', ...CHORD },
    body: `function (svg, s, c) {
      var outer = Math.max(40, Math.min(s.w, s.h) / 2 - (s.narrow ? 26 : 34)), inner = outer - 10;
      var chords = d3.chord().padAngle(0.05).sortSubgroups(d3.descending)(D.matrix);
      var col = c.ramp(D.names.length);
      var g = svg.append('g').attr('transform', 'translate(' + s.w / 2 + ',' + s.h / 2 + ')');
      g.append('g').attr('fill-opacity', 0.55).selectAll('path').data(chords).join('path').attr('d', d3.ribbon().radius(inner - 1))
        .attr('fill', function (d) { return col[d.source.index]; }).attr('stroke', c.bg).attr('stroke-width', 0.5);
      var grp = g.append('g').selectAll('g').data(chords.groups).join('g');
      grp.append('path').attr('d', d3.arc().innerRadius(inner).outerRadius(outer)).attr('fill', function (d) { return col[d.index]; }).attr('stroke', c.bg);
      grp.append('text').each(function (d) { d.angle = (d.startAngle + d.endAngle) / 2; })
        .attr('dy', '0.35em').attr('transform', function (d) { return 'rotate(' + (d.angle * 180 / Math.PI - 90) + ') translate(' + (outer + 6) + ')' + (d.angle > Math.PI ? ' rotate(180)' : ''); })
        .attr('text-anchor', function (d) { return d.angle > Math.PI ? 'end' : null; }).attr('fill', c.ink).text(function (d) { return D.names[d.index]; });
    }`,
  },
];

let n = 0;
for (const k of KINDS) {
  const isPlot = k.credit === 'plot';
  const html = page({ slug: k.slug, data: k.data, libs: isPlot ? PLOT_LIBS : D3_LIBS, draw: isPlot ? plotDraw(k.spec) : d3Draw(k.body) });
  const meta = {
    slug: k.slug, family: 'chart', kind: k.kind, ko: k.ko, en: k.en, oneLiner: k.oneLiner, answers: k.answers, expression: k.expression,
    dataShape: k.dataShape, useWhen: k.useWhen, avoid: k.avoid, motion: 'none', motionRef: [],
    origin: { type: 'original', from: isPlot ? 'Observable Plot 기본 예제 꼴' : 'D3 기본 예제 꼴' },
    license: 'MIT', credits: [isPlot ? PLOT_CREDIT : D3_CREDIT], track: 'base', engine: isPlot ? 'plot' : 'd3',
  };
  write(k.slug, html, meta, { preview: PREVIEW });
  n++;
}
console.log(`OSS plot ${n}`);
