#!/usr/bin/env node
// Apache ECharts 기본 표현 조각 생성기. node scripts/oss/gen-echarts.mjs [--preview]
// 종류마다 option 을 만드는 build(D, c, H) 함수를 조각 안에 그대로 넣음. 데이터는 고정 값(난수·시각 없음).
import { page, write } from './_shell.mjs';

const PREVIEW = process.argv.includes('--preview');
const LIB = 'echarts.min.js';
const CREDITS = [{ title: 'Apache ECharts 6.1.0', url: 'https://github.com/apache/echarts', license: 'Apache-2.0' }];

// 조각 안에서 쓰는 공용 도우미. c 는 토큰·크기 묶음
const HELPERS = `
var chart = echarts.init(Piece.el(), null, { renderer: 'svg' });
function ctx(n) {
  var s = Piece.size();
  return { ink: Piece.tok('--ink'), muted: Piece.tok('--muted'), hair: Piece.tok('--hair'), bg: Piece.tok('--bg'), surface: Piece.tok('--surface'), accent: Piece.tok('--accent'),
    ramp: Piece.ramp(Math.max(2, n)), font: Piece.font(), narrow: s.narrow, w: s.w, h: s.h };
}
var H = {
  base: function (c, anim) {
    return { animation: anim, color: c.ramp, backgroundColor: 'transparent',
      textStyle: { fontFamily: c.font, color: c.ink, fontSize: 12 },
      tooltip: { backgroundColor: c.surface, borderColor: c.hair, textStyle: { color: c.ink, fontFamily: c.font, fontSize: 12 } } };
  },
  legend: function (c, names) {
    return { show: true, data: names, bottom: 0, left: 'center', icon: 'roundRect', itemWidth: 12, itemHeight: 8, itemGap: c.narrow ? 10 : 18,
      textStyle: { color: c.muted, fontFamily: c.font, fontSize: 12 }, inactiveColor: c.hair };
  },
  grid: function (c, legend, extra) {
    var g = { left: 6, right: c.narrow ? 12 : 22, top: 14, bottom: legend ? 30 : 4, containLabel: true };
    for (var k in (extra || {})) g[k] = extra[k];
    return g;
  },
  cat: function (c, data, extra) {
    var a = { type: 'category', data: data, axisLine: { lineStyle: { color: c.muted } }, axisTick: { show: false },
      axisLabel: { color: c.muted, fontSize: 12, hideOverlap: true, fontFamily: c.font }, splitLine: { show: false } };
    for (var k in (extra || {})) a[k] = extra[k];
    return a;
  },
  val: function (c, extra) {
    var a = { type: 'value', splitNumber: c.narrow ? 3 : 5, axisLine: { show: false }, axisTick: { show: false },
      axisLabel: { color: c.muted, fontSize: 12, fontFamily: c.font }, splitLine: { lineStyle: { color: c.hair } } };
    for (var k in (extra || {})) a[k] = extra[k];
    return a;
  },
  /* 칠한 면 위 글자색: 어두운 앞 단은 바탕색, 옅은 뒤 단은 글자색 */
  onFill: function (c, i) { return i <= 1 ? c.bg : c.ink; },
  every: function (arr, n) { return arr.map(function (v, i) { return i % n === 0 ? v : ''; }); }
};
`;

function piece(slug, spec) {
  const draw = `${HELPERS}
var build = ${spec.build.toString()};
var first = true;
function render() {
  var c = ctx(${spec.rampN || 5});
  var o = build(D, c, H);
  var b = H.base(c, first && !Piece.isStatic());
  for (var k in b) if (!(k in o)) o[k] = b[k];
  if (o.tooltip && b.tooltip && o.tooltip !== b.tooltip) { for (var t in b.tooltip) if (!(t in o.tooltip)) o.tooltip[t] = b.tooltip[t]; }
  chart.setOption(o, true);
  first = false;
}
render();
Piece.onResize(function () { chart.resize(); render(); });
`;
  const html = page({ slug, data: spec.data, libs: [LIB], draw });
  const meta = {
    slug,
    family: 'chart',
    kind: spec.kind,
    ko: spec.ko,
    en: spec.en,
    oneLiner: spec.oneLiner,
    answers: spec.answers,
    expression: spec.expression,
    dataShape: spec.dataShape,
    useWhen: spec.useWhen,
    avoid: spec.avoid,
    motion: spec.motion || '등장',
    origin: { type: 'original', from: 'Apache ECharts 기본 예제 꼴' },
    license: 'MIT',
    credits: CREDITS,
    track: 'base',
    engine: 'echarts',
  };
  write(slug, html, meta, { preview: PREVIEW });
}

const MONTHS = ['1월', '2월', '3월', '4월', '5월', '6월', '7월', '8월', '9월', '10월', '11월', '12월'];

// 결정적 수열(난수 대신)
function wave(i, a, b, c) { return Math.round((a + b * Math.sin(i * 0.7 + c) + (b / 2) * Math.cos(i * 1.3 + c * 2)) * 10) / 10; }

const S = {};

S['bar'] = {
  kind: '막대', ko: '세로 막대', en: 'Vertical bar', rampN: 2,
  oneLiner: '범주마다 막대 하나를 세워 크기를 견주는 기본 세로 막대 차트',
  answers: ['비교'], expression: ['한 계열', '값 축 격자선', '툴팁'],
  dataShape: '{kicker, title, note, unit, rows: [{label, value}]} 3-12행',
  useWhen: '범주 수가 적고 값의 크기를 나란히 견줄 때', avoid: '범주 이름이 길거나 12개를 넘을 때, 시간 흐름이 핵심일 때',
  data: { kicker: '지점별 판매', title: '월평균 판매량은 다 지점이 가장 많음', note: '단위 건. 예시 데이터', unit: '건',
    rows: [{ label: '가 지점', value: 320 }, { label: '나 지점', value: 410 }, { label: '다 지점', value: 520 }, { label: '라 지점', value: 280 }, { label: '마 지점', value: 360 }, { label: '바 지점', value: 240 }] },
  build: function (D, c, H) {
    return { grid: H.grid(c, false), tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
      xAxis: H.cat(c, D.rows.map(function (r) { return r.label; })), yAxis: H.val(c),
      series: [{ type: 'bar', name: D.unit, data: D.rows.map(function (r) { return r.value; }), itemStyle: { color: c.ink }, barMaxWidth: 48 }] };
  },
};

S['bar-horizontal'] = {
  kind: '막대(가로)', ko: '가로 막대', en: 'Horizontal bar', rampN: 2,
  oneLiner: '긴 범주 이름을 왼쪽에 두고 막대를 옆으로 뻗어 크기를 견주는 기본 가로 막대 차트',
  answers: ['비교', '순위'], expression: ['한 계열', '값 순 정렬', '툴팁'],
  dataShape: '{kicker, title, note, unit, rows: [{label, value}]} 3-15행, 값 큰 순으로 위에서 아래',
  useWhen: '범주 이름이 길거나 순위를 보일 때', avoid: '시간 순서가 있는 범주일 때',
  data: { kicker: '문의 유형', title: '배송 문의가 전체 문의 가운데 가장 많음', note: '단위 건. 예시 데이터', unit: '건',
    rows: [{ label: '배송 문의', value: 842 }, { label: '교환·반품', value: 615 }, { label: '결제 오류', value: 433 }, { label: '회원 정보', value: 297 }, { label: '쿠폰 사용', value: 214 }, { label: '기타', value: 120 }] },
  build: function (D, c, H) {
    var rows = D.rows.slice().reverse();
    return { grid: H.grid(c, false), tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
      yAxis: H.cat(c, rows.map(function (r) { return r.label; })), xAxis: H.val(c),
      series: [{ type: 'bar', name: D.unit, data: rows.map(function (r) { return r.value; }), itemStyle: { color: c.ink }, barMaxWidth: 28 }] };
  },
};

S['bar-stacked'] = {
  kind: '누적 막대', ko: '누적 막대', en: 'Stacked bar', rampN: 3,
  oneLiner: '한 막대 안에 여러 계열을 쌓아 합계와 구성을 함께 보이는 기본 누적 막대 차트',
  answers: ['구성', '비교'], expression: ['계열 쌓기', '회색 단계 계열', '범례', '툴팁'],
  dataShape: '{kicker, title, note, labels: [범주], series: [{name, values: [수]}]} 계열 2-5개',
  useWhen: '범주마다 합계와 그 구성을 같이 보일 때', avoid: '가운데 계열끼리 정확히 견줘야 할 때',
  data: { kicker: '분기별 매출 구성', title: '온라인 매출이 분기마다 늘어 합계를 끌어올림', note: '단위 억 원. 예시 데이터',
    labels: ['1분기', '2분기', '3분기', '4분기'],
    series: [{ name: '온라인', values: [42, 51, 63, 74] }, { name: '매장', values: [58, 55, 57, 52] }, { name: '도매', values: [21, 24, 22, 25] }] },
  build: function (D, c, H) {
    return { grid: H.grid(c, true), legend: H.legend(c, D.series.map(function (s) { return s.name; })), tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
      xAxis: H.cat(c, D.labels), yAxis: H.val(c),
      series: D.series.map(function (s, i) { return { type: 'bar', name: s.name, stack: 'all', data: s.values, barMaxWidth: 56, itemStyle: { color: c.ramp[i], borderColor: c.bg, borderWidth: 1 } }; }) };
  },
};

S['bar-grouped'] = {
  kind: '묶은 막대', ko: '묶음 막대', en: 'Grouped bar', rampN: 3,
  oneLiner: '범주마다 계열 막대를 나란히 세워 계열끼리 견주는 기본 묶음 막대 차트',
  answers: ['비교'], expression: ['계열 나란히', '회색 단계 계열', '범례', '툴팁'],
  dataShape: '{kicker, title, note, labels: [범주], series: [{name, values: [수]}]} 계열 2-4개, 범주 2-8개',
  useWhen: '범주 안에서 계열끼리 크기를 바로 견줄 때', avoid: '계열이 5개를 넘거나 합계가 핵심일 때',
  data: { kicker: '연도별 만족도', title: '세 서비스 모두 올해 만족도가 지난해보다 높음', note: '5점 만점 평균. 예시 데이터',
    labels: ['앱', '웹', '전화', '방문'],
    series: [{ name: '올해', values: [4.3, 4.1, 3.7, 4.0] }, { name: '지난해', values: [4.0, 3.9, 3.5, 3.8] }, { name: '재작년', values: [3.6, 3.7, 3.4, 3.6] }] },
  build: function (D, c, H) {
    return { grid: H.grid(c, true), legend: H.legend(c, D.series.map(function (s) { return s.name; })), tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
      xAxis: H.cat(c, D.labels), yAxis: H.val(c, { min: 0, max: 5 }),
      series: D.series.map(function (s, i) { return { type: 'bar', name: s.name, data: s.values, barMaxWidth: 28, itemStyle: { color: c.ramp[i] } }; }) };
  },
};

S['line'] = {
  kind: '선', ko: '선', en: 'Line', rampN: 2,
  oneLiner: '시간 순서로 점을 이어 한 값의 오르내림을 보이는 기본 선 차트',
  answers: ['추이'], expression: ['한 계열', '점 표시', '툴팁'],
  dataShape: '{kicker, title, note, labels: [시점], values: [수]} 4-24점',
  useWhen: '한 지표가 시간에 따라 어떻게 바뀌는지 보일 때', avoid: '시점이 서너 개뿐이거나 순서가 없는 범주일 때',
  data: { kicker: '월별 방문자', title: '방문자는 여름에 정점을 찍고 가을에 줄어듦', note: '단위 천 명. 예시 데이터',
    labels: MONTHS, values: [32, 35, 41, 48, 56, 63, 71, 69, 58, 49, 43, 39] },
  build: function (D, c, H) {
    return { grid: H.grid(c, false), tooltip: { trigger: 'axis' },
      xAxis: H.cat(c, D.labels, { boundaryGap: false }), yAxis: H.val(c),
      series: [{ type: 'line', name: '방문자', data: D.values, symbol: 'circle', symbolSize: 6, lineStyle: { color: c.ink, width: 2 }, itemStyle: { color: c.ink } }] };
  },
};

S['line-multi'] = {
  kind: '선', ko: '여러 선', en: 'Multi-series line', rampN: 3,
  oneLiner: '여러 계열의 선을 한 축에 겹쳐 흐름을 함께 견주는 기본 선 차트',
  answers: ['추이', '비교'], expression: ['여러 계열', '회색 단계 계열', '범례', '툴팁'],
  dataShape: '{kicker, title, note, labels: [시점], series: [{name, values: [수]}]} 계열 2-5개',
  useWhen: '두세 지표의 흐름을 같은 단위로 견줄 때', avoid: '계열이 6개를 넘어 선이 엉킬 때',
  data: { kicker: '채널별 가입자', title: '모바일 가입이 상반기 중 웹 가입을 앞지름', note: '단위 천 명. 예시 데이터',
    labels: MONTHS,
    series: [{ name: '모바일', values: [12, 14, 17, 21, 24, 28, 31, 33, 36, 38, 41, 44] }, { name: '웹', values: [22, 23, 23, 24, 24, 25, 25, 24, 24, 23, 23, 22] }, { name: '제휴', values: [5, 6, 6, 7, 8, 8, 9, 10, 10, 11, 12, 12] }] },
  build: function (D, c, H) {
    return { grid: H.grid(c, true), legend: H.legend(c, D.series.map(function (s) { return s.name; })), tooltip: { trigger: 'axis' },
      xAxis: H.cat(c, D.labels, { boundaryGap: false }), yAxis: H.val(c),
      series: D.series.map(function (s, i) { return { type: 'line', name: s.name, data: s.values, symbol: 'circle', symbolSize: 5, lineStyle: { color: c.ramp[i], width: 2 }, itemStyle: { color: c.ramp[i] } }; }) };
  },
};

S['area'] = {
  kind: '면', ko: '면', en: 'Area', rampN: 2,
  oneLiner: '선 아래를 옅게 채워 양의 크기와 흐름을 함께 보이는 기본 면 차트',
  answers: ['추이'], expression: ['한 계열', '옅은 채움', '툴팁'],
  dataShape: '{kicker, title, note, labels: [시점], values: [수]} 4-30점',
  useWhen: '누적량이나 규모의 흐름을 강조 없이 보일 때', avoid: '여러 계열을 겹쳐 그릴 때',
  data: { kicker: '주간 처리량', title: '처리량은 7주 차부터 꾸준히 늘어남', note: '단위 천 건. 예시 데이터',
    labels: ['1주', '2주', '3주', '4주', '5주', '6주', '7주', '8주', '9주', '10주', '11주', '12주'],
    values: [18, 17, 19, 18, 16, 17, 20, 23, 25, 28, 30, 33] },
  build: function (D, c, H) {
    return { grid: H.grid(c, false), tooltip: { trigger: 'axis' },
      xAxis: H.cat(c, D.labels, { boundaryGap: false }), yAxis: H.val(c),
      series: [{ type: 'line', name: '처리량', data: D.values, symbol: 'none', lineStyle: { color: c.ink, width: 2 }, areaStyle: { color: c.ink, opacity: 0.12 } }] };
  },
};

S['area-stacked'] = {
  kind: '누적 면', ko: '누적 면', en: 'Stacked area', rampN: 3,
  oneLiner: '계열을 위로 쌓아 합계 흐름과 구성 변화를 함께 보이는 기본 누적 면 차트',
  answers: ['추이', '구성'], expression: ['계열 쌓기', '회색 단계 계열', '범례', '툴팁'],
  dataShape: '{kicker, title, note, labels: [시점], series: [{name, values: [수]}]} 계열 2-5개',
  useWhen: '합계의 흐름과 그 안 구성을 함께 보일 때', avoid: '가운데 계열의 변화를 정확히 읽어야 할 때',
  data: { kicker: '요금제별 이용자', title: '전체 이용자는 늘고 그 증가분은 대부분 기본 요금제', note: '단위 만 명. 예시 데이터',
    labels: MONTHS,
    series: [{ name: '기본', values: [20, 22, 25, 27, 30, 33, 35, 38, 41, 43, 46, 49] }, { name: '표준', values: [14, 14, 15, 15, 16, 16, 17, 17, 18, 18, 18, 19] }, { name: '고급', values: [6, 6, 6, 7, 7, 7, 7, 8, 8, 8, 8, 9] }] },
  build: function (D, c, H) {
    return { grid: H.grid(c, true), legend: H.legend(c, D.series.map(function (s) { return s.name; })), tooltip: { trigger: 'axis' },
      xAxis: H.cat(c, D.labels, { boundaryGap: false }), yAxis: H.val(c),
      series: D.series.map(function (s, i) { return { type: 'line', name: s.name, stack: 'all', data: s.values, symbol: 'none', lineStyle: { color: c.bg, width: 1 }, itemStyle: { color: c.ramp[i] }, areaStyle: { color: c.ramp[i], opacity: 1 } }; }) };
  },
};

S['pie'] = {
  kind: '파이', ko: '파이', en: 'Pie', rampN: 5,
  oneLiner: '전체를 부채꼴로 나눠 몫의 크기를 보이는 기본 파이 차트',
  answers: ['구성'], expression: ['부채꼴', '바깥 라벨', '회색 단계', '툴팁'],
  dataShape: '{kicker, title, note, rows: [{label, value}]} 2-6행',
  useWhen: '몫이 서너 개이고 합이 전체일 때', avoid: '몫이 비슷해 크기 차이를 읽기 어려울 때, 7개를 넘을 때',
  data: { kicker: '유입 경로', title: '검색 유입이 전체 방문의 절반 가까이 차지함', note: '단위 %. 예시 데이터',
    rows: [{ label: '검색', value: 46 }, { label: '직접 방문', value: 22 }, { label: '소셜', value: 15 }, { label: '추천 링크', value: 11 }, { label: '기타', value: 6 }] },
  build: function (D, c, H) {
    return { tooltip: { trigger: 'item', formatter: '{b} {c}%' },
      series: [{ type: 'pie', radius: c.narrow ? '46%' : '66%', center: ['50%', '50%'],
        data: D.rows.map(function (r, i) { return { name: r.label, value: r.value, itemStyle: { color: c.ramp[i] } }; }),
        itemStyle: { borderColor: c.bg, borderWidth: 2 }, label: { color: c.ink, fontSize: 12, formatter: '{b} {c}%' }, labelLine: { lineStyle: { color: c.muted } } }] };
  },
};

S['donut'] = {
  kind: '도넛', ko: '도넛', en: 'Donut', rampN: 4,
  oneLiner: '가운데를 비운 고리로 몫을 나누고 범례로 이름을 다는 기본 도넛 차트',
  answers: ['구성'], expression: ['고리', '범례', '회색 단계', '툴팁'],
  dataShape: '{kicker, title, note, rows: [{label, value}]} 2-6행',
  useWhen: '몫이 서너 개이고 이름은 범례로 충분할 때', avoid: '몫 사이 작은 차이를 견줘야 할 때',
  data: { kicker: '비용 구성', title: '인건비가 운영비의 절반을 넘음', note: '단위 %. 예시 데이터',
    rows: [{ label: '인건비', value: 54 }, { label: '임대료', value: 21 }, { label: '장비', value: 15 }, { label: '기타', value: 10 }] },
  build: function (D, c, H) {
    return { legend: H.legend(c, D.rows.map(function (r) { return r.label; })), tooltip: { trigger: 'item', formatter: '{b} {c}%' },
      series: [{ type: 'pie', radius: c.narrow ? ['38%', '62%'] : ['44%', '70%'], center: ['50%', '46%'],
        data: D.rows.map(function (r, i) { return { name: r.label, value: r.value, itemStyle: { color: c.ramp[i] } }; }),
        itemStyle: { borderColor: c.bg, borderWidth: 2 }, label: { show: false }, labelLine: { show: false } }] };
  },
};

S['scatter'] = {
  kind: '산점도', ko: '산점', en: 'Scatter', rampN: 2,
  oneLiner: '두 값을 가로·세로 좌표로 찍어 둘의 관계를 보이는 기본 산점도',
  answers: ['관계', '분포'], expression: ['점', '두 값 축', '툴팁'],
  dataShape: '{kicker, title, note, xName, yName, points: [[x, y]]} 10-300점',
  useWhen: '두 수치가 함께 움직이는지 볼 때', avoid: '점이 수천 개라 겹칠 때',
  data: { kicker: '광고비와 매출', title: '광고비가 많은 매장일수록 매출도 높은 편', note: '매장 36곳. 예시 데이터', xName: '광고비(백만 원)', yName: '매출(억 원)',
    points: Array.from({ length: 36 }, (_, i) => { const x = 2 + (i * 7) % 36 / 2 + (i % 5) * 0.3; return [Math.round(x * 10) / 10, Math.round((3 + x * 0.6 + 2.2 * Math.sin(i * 2.3)) * 10) / 10]; }) },
  build: function (D, c, H) {
    return { grid: H.grid(c, false, { top: 30, right: c.narrow ? 16 : 40, bottom: 22 }), tooltip: { trigger: 'item', formatter: function (p) { return p.value[0] + ', ' + p.value[1]; } },
      xAxis: H.val(c, { name: D.xName, nameLocation: 'middle', nameGap: 26, nameTextStyle: { color: c.muted, fontSize: 12 }, splitLine: { show: false }, axisLine: { show: true, lineStyle: { color: c.muted } } }),
      yAxis: H.val(c, { name: D.yName, nameTextStyle: { color: c.muted, fontSize: 12, align: 'left' } }),
      series: [{ type: 'scatter', data: D.points, symbolSize: c.narrow ? 7 : 9, itemStyle: { color: c.ink, opacity: 0.75 } }] };
  },
};

S['bubble'] = {
  kind: '버블', ko: '거품', en: 'Bubble', rampN: 2,
  oneLiner: '산점도의 점 크기에 세 번째 값을 실어 세 값을 함께 보이는 기본 거품 차트',
  answers: ['관계', '비교'], expression: ['점 크기', '두 값 축', '툴팁'],
  dataShape: '{kicker, title, note, xName, yName, rows: [{label, x, y, size}]} 4-30행',
  useWhen: '항목마다 세 수치가 있고 규모도 함께 보일 때', avoid: '점 크기 차이를 정밀하게 읽어야 할 때',
  data: { kicker: '제품군 위치', title: '성장률이 높은 제품군은 대체로 이익률도 높음', note: '거품 크기는 매출. 예시 데이터', xName: '성장률(%)', yName: '이익률(%)',
    rows: [{ label: '가', x: 4, y: 8, size: 120 }, { label: '나', x: 9, y: 12, size: 80 }, { label: '다', x: 15, y: 18, size: 60 }, { label: '라', x: 2, y: 5, size: 150 }, { label: '마', x: 12, y: 10, size: 40 }, { label: '바', x: 19, y: 22, size: 30 }, { label: '사', x: 7, y: 15, size: 70 }, { label: '아', x: 17, y: 14, size: 50 }] },
  build: function (D, c, H) {
    var mx = Math.max.apply(null, D.rows.map(function (r) { return r.size; }));
    var top = c.narrow ? 34 : 56;
    return { grid: H.grid(c, false, { top: 30, right: c.narrow ? 16 : 40, bottom: 22 }), tooltip: { trigger: 'item', formatter: function (p) { return p.data.name + ' ' + p.value[2]; } },
      xAxis: H.val(c, { name: D.xName, nameLocation: 'middle', nameGap: 26, nameTextStyle: { color: c.muted, fontSize: 12 }, splitLine: { show: false }, axisLine: { show: true, lineStyle: { color: c.muted } } }),
      yAxis: H.val(c, { name: D.yName, nameTextStyle: { color: c.muted, fontSize: 12, align: 'left' } }),
      series: [{ type: 'scatter', data: D.rows.map(function (r) { return { name: r.label, value: [r.x, r.y, r.size] }; }),
        symbolSize: function (v) { return Math.max(8, Math.sqrt(v[2] / mx) * top); },
        itemStyle: { color: c.ink, opacity: 0.35, borderColor: c.ink, borderWidth: 1 } }] };
  },
};

S['radar'] = {
  kind: '레이더', ko: '레이더', en: 'Radar', rampN: 2,
  oneLiner: '여러 지표를 방사 축에 놓고 이어 두 대상의 모양을 견주는 기본 레이더 차트',
  answers: ['비교'], expression: ['방사 축', '두 계열', '범례', '툴팁'],
  dataShape: '{kicker, title, note, axes: [{name, max}], series: [{name, values: [수]}]} 축 4-8개, 계열 1-3개',
  useWhen: '여러 지표에서 두 대상의 강약 모양을 견줄 때', avoid: '지표 단위가 서로 달라 같은 축척이 맞지 않을 때',
  data: { kicker: '역량 평가', title: '가 팀은 실행력, 나 팀은 기획력이 높음', note: '10점 만점. 예시 데이터',
    axes: [{ name: '기획', max: 10 }, { name: '실행', max: 10 }, { name: '협업', max: 10 }, { name: '품질', max: 10 }, { name: '속도', max: 10 }, { name: '소통', max: 10 }],
    series: [{ name: '가 팀', values: [6, 9, 7, 8, 9, 6] }, { name: '나 팀', values: [9, 6, 8, 7, 5, 8] }] },
  build: function (D, c, H) {
    return { legend: H.legend(c, D.series.map(function (s) { return s.name; })), tooltip: { trigger: 'item' },
      radar: { indicator: D.axes, radius: c.narrow ? '58%' : '66%', center: ['50%', '46%'], splitNumber: 4,
        axisName: { color: c.muted, fontSize: 12, fontFamily: c.font }, axisLine: { lineStyle: { color: c.hair } },
        splitLine: { lineStyle: { color: c.hair } }, splitArea: { show: false } },
      series: [{ type: 'radar', data: D.series.map(function (s, i) { return { name: s.name, value: s.values, symbol: 'circle', symbolSize: 5,
        lineStyle: { color: c.ramp[i], width: 2 }, itemStyle: { color: c.ramp[i] } }; }) }] };
  },
};

S['heatmap'] = {
  kind: '히트맵', ko: '히트맵', en: 'Heatmap', rampN: 2,
  oneLiner: '두 범주 축이 만나는 칸을 명도로 칠해 값의 높낮이 무늬를 보이는 기본 히트맵',
  answers: ['분포', '비교'], expression: ['칸 명도', '연속 범례', '툴팁'],
  dataShape: '{kicker, title, note, xLabels: [범주], yLabels: [범주], cells: [[x번호, y번호, 값]]}',
  useWhen: '요일×시간처럼 두 범주가 만나는 칸의 무늬를 볼 때', avoid: '칸 값을 정확히 읽어야 할 때',
  data: { kicker: '요일·시간대별 주문', title: '주문은 평일 저녁 시간대에 몰림', note: '단위 건. 예시 데이터',
    xLabels: ['0시', '3시', '6시', '9시', '12시', '15시', '18시', '21시'], yLabels: ['월', '화', '수', '목', '금', '토', '일'],
    cells: (() => { const o = []; for (let y = 0; y < 7; y++) for (let x = 0; x < 8; x++) { const eve = x >= 6 ? 40 : x >= 4 ? 25 : x === 3 ? 18 : 6; const wk = y >= 5 ? (x >= 3 && x <= 5 ? 14 : -8) : 0; o.push([x, y, Math.max(2, Math.round(eve + wk + 4 * Math.sin(x * 1.7 + y)))]); } return o; })() },
  build: function (D, c, H) {
    var mx = Math.max.apply(null, D.cells.map(function (v) { return v[2]; }));
    return { grid: H.grid(c, true, { top: 6, bottom: c.narrow ? 32 : 40 }), tooltip: { trigger: 'item', formatter: function (p) { return D.yLabels[p.value[1]] + ' ' + D.xLabels[p.value[0]] + ' ' + p.value[2]; } },
      xAxis: H.cat(c, D.xLabels, { axisLine: { show: false } }), yAxis: H.cat(c, D.yLabels, { axisLine: { show: false }, inverse: true }),
      visualMap: { min: 0, max: mx, calculable: false, orient: 'horizontal', left: 'center', bottom: 0, itemHeight: c.narrow ? 120 : 200, itemWidth: 10,
        inRange: { color: [c.surface, c.ink] }, textStyle: { color: c.muted, fontSize: 12 } },
      series: [{ type: 'heatmap', data: D.cells, itemStyle: { borderColor: c.bg, borderWidth: 1 } }] };
  },
};

S['treemap'] = {
  kind: '트리맵', ko: '트리맵', en: 'Treemap', rampN: 6,
  oneLiner: '사각형 넓이로 항목의 몫을 나눠 한 화면에 채우는 기본 트리맵',
  answers: ['구성', '위계'], expression: ['넓이 비례', '칸 안 라벨', '회색 단계', '툴팁'],
  dataShape: '{kicker, title, note, rows: [{label, value}]} 3-12행',
  useWhen: '항목이 많아 파이로는 몫이 안 보일 때', avoid: '작은 항목끼리 정확히 견줘야 할 때',
  data: { kicker: '부서별 예산', title: '개발과 영업이 예산의 절반 이상을 씀', note: '단위 억 원. 예시 데이터',
    rows: [{ label: '개발', value: 48 }, { label: '영업', value: 32 }, { label: '마케팅', value: 21 }, { label: '운영', value: 15 }, { label: '인사', value: 9 }, { label: '재무', value: 7 }] },
  build: function (D, c, H) {
    return { tooltip: { trigger: 'item', formatter: '{b} {c}' },
      series: [{ type: 'treemap', roam: false, nodeClick: false, breadcrumb: { show: false }, left: 0, right: 0, top: 0, bottom: 0,
        data: D.rows.map(function (r, i) { return { name: r.label, value: r.value, itemStyle: { color: c.ramp[i] }, label: { color: H.onFill(c, i) } }; }),
        itemStyle: { borderColor: c.bg, borderWidth: 2, gapWidth: 2 }, label: { fontSize: 12, fontFamily: c.font, formatter: '{b}\n{c}' } }] };
  },
};

S['sunburst'] = {
  kind: '선버스트', ko: '선버스트', en: 'Sunburst', rampN: 4,
  oneLiner: '안쪽 고리는 상위, 바깥 고리는 하위 항목으로 나눠 위계와 몫을 함께 보이는 기본 선버스트',
  answers: ['위계', '구성'], expression: ['동심 고리', '회색 단계', '툴팁'],
  dataShape: '{kicker, title, note, tree: [{name, children: [{name, value}]}]} 2단, 상위 2-5개',
  useWhen: '두 단계 위계의 몫을 한 그림에 보일 때', avoid: '세 단계를 넘거나 작은 조각이 많을 때',
  data: { kicker: '매출 구성', title: '의류 매출의 절반이 상의에서 나옴', note: '단위 억 원. 예시 데이터',
    tree: [{ name: '의류', children: [{ name: '상의', value: 30 }, { name: '하의', value: 18 }, { name: '외투', value: 12 }] },
      { name: '잡화', children: [{ name: '가방', value: 14 }, { name: '신발', value: 11 }] },
      { name: '생활', children: [{ name: '침구', value: 8 }, { name: '주방', value: 7 }] }] },
  build: function (D, c, H) {
    var data = D.tree.map(function (g, i) {
      return { name: g.name, itemStyle: { color: c.ramp[i] }, label: { color: H.onFill(c, i) },
        children: g.children.map(function (k) { return { name: k.name, value: k.value, itemStyle: { color: c.ramp[Math.min(i + 1, c.ramp.length - 1)], opacity: 0.85 }, label: { color: H.onFill(c, i + 1) } }; }) };
    });
    return { tooltip: { trigger: 'item', formatter: '{b} {c}' },
      series: [{ type: 'sunburst', data: data, radius: [0, c.narrow ? '86%' : '90%'], nodeClick: false, sort: null,
        itemStyle: { borderColor: c.bg, borderWidth: 2 }, label: { fontSize: 12, fontFamily: c.font, rotate: 0, minAngle: 14 },
        levels: [{}, { r0: '0%', r: '42%' }, { r0: '42%' }] }] };
  },
};

S['sankey'] = {
  kind: '생키', ko: '생키', en: 'Sankey', rampN: 4,
  oneLiner: '마디 사이 흐름의 굵기로 양이 어디서 어디로 가는지 보이는 기본 생키 도표',
  answers: ['흐름'], expression: ['흐름 띠 굵기', '마디 라벨', '툴팁'],
  dataShape: '{kicker, title, note, nodes: [{name}], links: [{source, target, value}]} 마디 4-15개',
  useWhen: '양이 단계를 거쳐 나뉘고 모이는 경로를 보일 때', avoid: '흐름이 순환하거나 마디가 20개를 넘을 때',
  data: { kicker: '방문 경로', title: '검색 방문의 절반가량이 상품 페이지로 이어짐', note: '단위 백 명. 예시 데이터',
    nodes: [{ name: '검색' }, { name: '소셜' }, { name: '직접' }, { name: '상품' }, { name: '이벤트' }, { name: '구매' }, { name: '이탈' }],
    links: [{ source: '검색', target: '상품', value: 40 }, { source: '검색', target: '이벤트', value: 15 }, { source: '검색', target: '이탈', value: 25 },
      { source: '소셜', target: '이벤트', value: 20 }, { source: '소셜', target: '이탈', value: 12 }, { source: '직접', target: '상품', value: 22 },
      { source: '상품', target: '구매', value: 30 }, { source: '상품', target: '이탈', value: 32 }, { source: '이벤트', target: '구매', value: 12 }, { source: '이벤트', target: '이탈', value: 23 }] },
  build: function (D, c, H) {
    return { tooltip: { trigger: 'item' },
      series: [{ type: 'sankey', left: 4, right: c.narrow ? 44 : 60, top: 8, bottom: 8, nodeWidth: c.narrow ? 10 : 14, nodeGap: c.narrow ? 8 : 12, draggable: false, layoutIterations: 0,
        data: D.nodes.map(function (n, i) { return { name: n.name, itemStyle: { color: c.ramp[i % 3], borderColor: c.ramp[i % 3] } }; }),
        links: D.links, lineStyle: { color: c.muted, opacity: 0.28, curveness: 0.5 },
        label: { color: c.ink, fontSize: 12, fontFamily: c.font }, emphasis: { focus: 'adjacency' } }] };
  },
};

S['funnel'] = {
  kind: '깔때기', ko: '깔때기', en: 'Funnel', rampN: 5,
  oneLiner: '단계마다 남는 양을 좁아지는 띠로 쌓아 전환을 보이는 기본 깔때기 차트',
  answers: ['과정·구조', '비교'], expression: ['좁아지는 띠', '칸 안 라벨', '회색 단계', '툴팁'],
  dataShape: '{kicker, title, note, rows: [{label, value}]} 3-7단계, 값이 줄어드는 순',
  useWhen: '단계를 지나며 양이 얼마나 줄어드는지 보일 때', avoid: '단계 사이 값이 늘어나기도 할 때',
  data: { kicker: '가입 전환', title: '방문자 100명 중 12명이 결제까지 감', note: '단위 명. 예시 데이터',
    rows: [{ label: '방문', value: 100 }, { label: '상품 보기', value: 64 }, { label: '장바구니', value: 31 }, { label: '주문서', value: 18 }, { label: '결제', value: 12 }] },
  build: function (D, c, H) {
    return { tooltip: { trigger: 'item', formatter: '{b} {c}' },
      series: [{ type: 'funnel', left: '8%', right: '8%', top: 6, bottom: 6, min: 0, max: D.rows[0].value, sort: 'descending', gap: 2,
        data: D.rows.map(function (r, i) { return { name: r.label, value: r.value, itemStyle: { color: c.ramp[i] }, label: { color: H.onFill(c, i) } }; }),
        itemStyle: { borderColor: c.bg, borderWidth: 1 }, label: { position: 'inside', fontSize: 12, fontFamily: c.font, formatter: '{b} {c}' } }] };
  },
};

S['gauge'] = {
  kind: '게이지', ko: '게이지', en: 'Gauge', rampN: 2, motion: '등장',
  oneLiner: '반원 눈금 위 바늘과 진행 호로 한 값이 범위 안 어디쯤인지 보이는 기본 게이지',
  answers: ['단일 수치'], expression: ['진행 호', '바늘', '가운데 숫자'],
  dataShape: '{kicker, title, note, value, min, max, unit}',
  useWhen: '한 지표가 목표 범위 어디쯤인지 보일 때', avoid: '여러 값을 견주거나 흐름을 보일 때',
  data: { kicker: '설비 가동률', title: '이번 달 가동률은 78%', note: '목표 85%. 예시 데이터', value: 78, min: 0, max: 100, unit: '%' },
  build: function (D, c, H) {
    return { series: [{ type: 'gauge', min: D.min, max: D.max, radius: c.narrow ? '92%' : '96%', center: ['50%', '60%'], startAngle: 200, endAngle: -20, splitNumber: c.narrow ? 5 : 10,
      progress: { show: true, width: c.narrow ? 10 : 14, itemStyle: { color: c.ink } },
      axisLine: { lineStyle: { width: c.narrow ? 10 : 14, color: [[1, c.hair]] } },
      axisTick: { show: !c.narrow, distance: 4, length: 5, lineStyle: { color: c.muted } },
      splitLine: { distance: 4, length: c.narrow ? 8 : 12, lineStyle: { color: c.muted, width: 1 } },
      axisLabel: { color: c.muted, fontSize: 12, distance: c.narrow ? 14 : 20, fontFamily: c.font },
      pointer: { width: 4, length: '58%', itemStyle: { color: c.ink } }, anchor: { show: true, size: 10, itemStyle: { color: c.ink } },
      title: { show: false },
      detail: { valueAnimation: true, formatter: '{value}' + D.unit, color: c.ink, fontSize: c.narrow ? 22 : 34, fontWeight: 600, fontFamily: c.font, offsetCenter: [0, c.narrow ? '34%' : '38%'] },
      data: [{ value: D.value }] }] };
  },
};

S['candlestick'] = {
  kind: '캔들스틱', ko: '캔들', en: 'Candlestick', rampN: 2,
  oneLiner: '시가·종가 몸통과 고가·저가 꼬리로 하루 값의 범위를 보이는 기본 캔들 차트',
  answers: ['추이', '분포'], expression: ['빈 몸통 상승', '찬 몸통 하락', '툴팁'],
  dataShape: '{kicker, title, note, labels: [날짜], rows: [[시가, 종가, 저가, 고가]]} 10-60행',
  useWhen: '날마다 값의 시작·끝·범위를 함께 보일 때', avoid: '종가 흐름만 필요할 때',
  data: { kicker: '일별 지수', title: '지수는 둘째 주 하락 뒤 셋째 주에 회복함', note: '빈 몸통 상승, 찬 몸통 하락. 예시 데이터',
    labels: Array.from({ length: 20 }, (_, i) => `11-${String(i + 3).padStart(2, '0')}`),
    rows: (() => { const o = []; let p = 100; for (let i = 0; i < 20; i++) { const d = i < 6 ? 1.2 : i < 11 ? -2.1 : 1.8; const open = p; const close = Math.round((p + d + 1.6 * Math.sin(i * 1.9)) * 10) / 10; const lo = Math.round((Math.min(open, close) - 0.8 - Math.abs(Math.sin(i)) * 1.2) * 10) / 10; const hi = Math.round((Math.max(open, close) + 0.6 + Math.abs(Math.cos(i * 1.3)) * 1.1) * 10) / 10; o.push([open, close, lo, hi]); p = close; } return o; })() },
  build: function (D, c, H) {
    return { grid: H.grid(c, false), tooltip: { trigger: 'axis' },
      xAxis: H.cat(c, D.labels, { axisLabel: { color: c.muted, fontSize: 12, hideOverlap: true, interval: c.narrow ? 4 : 1 } }), yAxis: H.val(c, { scale: true }),
      series: [{ type: 'candlestick', name: '지수', data: D.rows, barMaxWidth: 14,
        itemStyle: { color: c.bg, color0: c.ink, borderColor: c.ink, borderColor0: c.ink, borderWidth: 1 } }] };
  },
};

S['boxplot'] = {
  kind: '박스 플롯', ko: '박스플롯', en: 'Box plot', rampN: 2,
  oneLiner: '최솟값·사분위·중앙값·최댓값을 상자와 수염으로 그려 묶음별 분포를 견주는 기본 박스플롯',
  answers: ['분포', '비교'], expression: ['상자와 수염', '중앙값 선', '툴팁'],
  dataShape: '{kicker, title, note, labels: [묶음], rows: [[최소, 1사분위, 중앙, 3사분위, 최대]]} 2-10묶음',
  useWhen: '여러 묶음의 분포 폭과 가운데를 견줄 때', avoid: '표본이 적어 사분위가 뜻이 없을 때',
  data: { kicker: '응답 시간', title: '야간 근무조의 응답 시간이 가장 넓게 퍼짐', note: '단위 분. 예시 데이터',
    labels: ['오전', '오후', '저녁', '야간'], rows: [[2, 4, 6, 8, 13], [3, 5, 7, 10, 15], [3, 6, 8, 11, 17], [4, 7, 11, 16, 26]] },
  build: function (D, c, H) {
    return { grid: H.grid(c, false), tooltip: { trigger: 'item' },
      xAxis: H.cat(c, D.labels), yAxis: H.val(c),
      series: [{ type: 'boxplot', name: '응답 시간', data: D.rows, boxWidth: [12, 48], itemStyle: { color: c.surface, borderColor: c.ink, borderWidth: 1.5 } }] };
  },
};

S['parallel'] = {
  kind: '평행 좌표', ko: '평행좌표', en: 'Parallel coordinates', rampN: 3,
  oneLiner: '세로 축 여럿을 나란히 세우고 항목마다 꺾은선을 그어 여러 값의 무늬를 보이는 기본 평행좌표',
  answers: ['비교', '관계'], expression: ['나란한 축', '항목별 꺾은선', '회색 단계', '범례'],
  dataShape: '{kicker, title, note, axes: [축 이름], series: [{name, rows: [[값...]]}]} 축 3-7개',
  useWhen: '항목마다 여러 지표가 있고 묶음끼리 무늬를 견줄 때', avoid: '항목이 수백 개라 선이 덮일 때',
  data: { kicker: '차종별 사양', title: '소형차는 연비가 높고 출력이 낮은 쪽에 모임', note: '차종 15대. 예시 데이터',
    axes: ['연비(km/L)', '출력(마력)', '무게(t)', '가격(천만 원)'],
    series: [{ name: '소형', rows: [[18, 110, 1.1, 2.1], [17, 120, 1.2, 2.3], [19, 100, 1.0, 1.9], [16, 125, 1.2, 2.5], [18, 115, 1.1, 2.2]] },
      { name: '중형', rows: [[13, 170, 1.5, 3.2], [12, 185, 1.6, 3.5], [14, 160, 1.5, 3.0], [12, 190, 1.6, 3.6], [13, 175, 1.5, 3.3]] },
      { name: '대형', rows: [[9, 260, 2.0, 5.5], [10, 240, 1.9, 5.0], [8, 290, 2.1, 6.2], [9, 270, 2.0, 5.8], [10, 250, 1.9, 5.2]] }] },
  build: function (D, c, H) {
    return { legend: H.legend(c, D.series.map(function (s) { return s.name; })), tooltip: { trigger: 'item' },
      parallel: { left: c.narrow ? 24 : 50, right: c.narrow ? 40 : 70, top: 30, bottom: 44,
        parallelAxisDefault: { nameTextStyle: { color: c.muted, fontSize: 12 }, axisLine: { lineStyle: { color: c.muted } }, axisTick: { show: false },
          axisLabel: { color: c.muted, fontSize: 12 }, splitNumber: 3, nameGap: 12 } },
      parallelAxis: D.axes.map(function (n, i) { return { dim: i, name: c.narrow ? n.replace(/\(.*\)/, '') : n, scale: true }; }),
      series: D.series.map(function (s, i) { return { type: 'parallel', name: s.name, data: s.rows, smooth: false, lineStyle: { color: c.ramp[i], width: 1.5, opacity: 0.8 } }; }) };
  },
};

S['calendar'] = {
  kind: '캘린더 히트맵', ko: '달력 히트맵', en: 'Calendar heatmap', rampN: 2,
  oneLiner: '달력 칸마다 그날의 값을 명도로 칠해 날짜별 무늬를 보이는 기본 달력 히트맵',
  answers: ['일정', '분포'], expression: ['달력 칸', '칸 명도', '연속 범례', '툴팁'],
  dataShape: '{kicker, title, note, range: [시작일, 끝일], days: [[YYYY-MM-DD, 값]]} 1-12개월',
  useWhen: '날짜별 값의 요일·계절 무늬를 볼 때', avoid: '정확한 값을 읽어야 할 때',
  data: { kicker: '일별 커밋', title: '커밋은 평일에 몰리고 주말에는 드묾', note: '단위 건. 예시 데이터', range: ['2025-01-01', '2025-06-30'],
    days: (() => { const o = []; const t0 = Date.UTC(2025, 0, 1); for (let i = 0; i < 181; i++) { const d = new Date(t0 + i * 864e5); const dow = d.getUTCDay(); const base = dow === 0 || dow === 6 ? 1 : 7; o.push([d.toISOString().slice(0, 10), Math.max(0, Math.round(base + 4 * Math.sin(i * 0.37) + 3 * Math.cos(i * 1.1)))]); } return o; })() },
  build: function (D, c, H) {
    var mx = Math.max.apply(null, D.days.map(function (v) { return v[1]; }));
    return { tooltip: { trigger: 'item', formatter: function (p) { return p.value[0] + ' ' + p.value[1]; } },
      visualMap: { min: 0, max: mx, orient: 'horizontal', left: 'center', bottom: 0, itemHeight: c.narrow ? 120 : 200, itemWidth: 10,
        inRange: { color: [c.surface, c.ink] }, textStyle: { color: c.muted, fontSize: 12 } },
      calendar: { range: D.range, top: c.narrow ? 26 : 34, left: c.narrow ? 30 : 40, right: 8, bottom: c.narrow ? 46 : 56, cellSize: ['auto', 'auto'],
        itemStyle: { color: c.surface, borderColor: c.bg, borderWidth: 2 }, splitLine: { lineStyle: { color: c.muted, width: 1 } },
        yearLabel: { show: false }, dayLabel: { color: c.muted, fontSize: 12, firstDay: 1, nameMap: ['일', '월', '화', '수', '목', '금', '토'], margin: 6 },
        monthLabel: { color: c.muted, fontSize: 12, nameMap: ['1월', '2월', '3월', '4월', '5월', '6월', '7월', '8월', '9월', '10월', '11월', '12월'] } },
      series: [{ type: 'heatmap', coordinateSystem: 'calendar', data: D.days }] };
  },
};

S['themeriver'] = {
  kind: '스트림그래프', ko: '테마리버', en: 'Theme river', rampN: 4,
  oneLiner: '가운데 축을 따라 계열 띠를 위아래로 쌓아 주제별 양의 흐름을 보이는 기본 테마리버',
  answers: ['추이', '구성'], expression: ['가운데 기준 쌓기', '회색 단계', '범례', '툴팁'],
  dataShape: '{kicker, title, note, rows: [[YYYY-MM-DD, 값, 계열 이름]]} 계열 2-6개',
  useWhen: '여러 주제의 양이 시간에 따라 부풀고 줄어드는 흐름을 볼 때', avoid: '값을 정확히 읽거나 합계가 핵심일 때',
  data: { kicker: '주제별 문의', title: '여름에는 배송 문의, 겨울에는 결제 문의가 늘어남', note: '단위 백 건. 예시 데이터',
    rows: (() => { const names = ['배송', '결제', '교환', '회원']; const o = []; for (let m = 0; m < 12; m++) { const d = `2025-${String(m + 1).padStart(2, '0')}-01`; o.push([d, Math.round(10 + 8 * Math.sin((m - 3) / 11 * Math.PI)), names[0]]); o.push([d, Math.round(10 + 6 * Math.cos(m / 11 * Math.PI * 2)), names[1]]); o.push([d, Math.round(6 + 2 * Math.sin(m * 0.9)), names[2]]); o.push([d, Math.round(4 + m * 0.4), names[3]]); } return o; })() },
  build: function (D, c, H) {
    var names = []; D.rows.forEach(function (r) { if (names.indexOf(r[2]) < 0) names.push(r[2]); });
    return { color: c.ramp, legend: H.legend(c, names), tooltip: { trigger: 'axis', axisPointer: { type: 'line', lineStyle: { color: c.muted } } },
      singleAxis: { type: 'time', top: 10, bottom: 52, left: 16, right: 16, axisLine: { lineStyle: { color: c.muted } }, axisTick: { show: false },
        splitNumber: c.narrow ? 3 : 6, axisLabel: { color: c.muted, fontSize: 12, formatter: function (v) { return (new Date(v).getMonth() + 1) + '월'; } }, splitLine: { show: true, lineStyle: { color: c.hair } } },
      series: [{ type: 'themeRiver', data: D.rows, label: { show: false }, itemStyle: { borderColor: c.bg, borderWidth: 1 } }] };
  },
};

S['tree'] = {
  kind: '트리·덴드로그램', ko: '나무', en: 'Tree', rampN: 2,
  oneLiner: '뿌리에서 가지로 마디를 이어 위계 구조를 펼쳐 보이는 기본 나무 그림',
  answers: ['위계'], expression: ['가로 펼침', '굽은 가지', '마디 라벨'],
  dataShape: '{kicker, title, note, tree: {name, children: [...]}} 3단 이하, 잎 20개 이하',
  useWhen: '조직·분류처럼 위계가 있는 구조를 보일 때', avoid: '마디가 수십 개를 넘어 글자가 겹칠 때',
  data: { kicker: '서비스 구성', title: '서비스는 세 갈래 기능 묶음으로 나뉨', note: '예시 데이터',
    tree: { name: '서비스', children: [
      { name: '주문', children: [{ name: '장바구니' }, { name: '결제' }, { name: '배송 조회' }] },
      { name: '회원', children: [{ name: '가입' }, { name: '로그인' }] },
      { name: '고객 지원', children: [{ name: '문의' }, { name: '공지' }, { name: '자주 묻는 질문' }] }] } },
  build: function (D, c, H) {
    return { tooltip: { show: false },
      series: [{ type: 'tree', data: [D.tree], orient: 'LR', left: c.narrow ? 54 : 80, right: c.narrow ? 96 : 140, top: 12, bottom: 12, expandAndCollapse: false, roam: false,
        symbol: 'circle', symbolSize: 7, itemStyle: { color: c.ink, borderColor: c.ink }, lineStyle: { color: c.muted, width: 1, curveness: 0.5 },
        label: { position: 'left', verticalAlign: 'middle', align: 'right', color: c.ink, fontSize: 12, fontFamily: c.font },
        leaves: { label: { position: 'right', verticalAlign: 'middle', align: 'left', color: c.ink } } }] };
  },
};

S['graph'] = {
  kind: '네트워크(노드-링크)', ko: '관계 그래프', en: 'Graph', rampN: 3,
  oneLiner: '마디와 선으로 항목 사이 연결을 보이는 기본 관계 그래프. 마디 자리는 데이터에 고정',
  answers: ['연결', '관계'], expression: ['고정 배치', '묶음별 회색 단계', '마디 라벨', '범례'],
  dataShape: '{kicker, title, note, categories: [이름], nodes: [{name, x, y, size, category}], links: [{source, target}]} x·y 는 0-100',
  useWhen: '항목 사이 연결과 묶음을 보일 때', avoid: '마디가 50개를 넘어 선이 엉킬 때',
  data: { kicker: '부서 협업', title: '기획팀이 세 묶음을 잇는 가운데에 있음', note: '선은 공동 과제. 예시 데이터',
    categories: ['기획', '개발', '사업'],
    nodes: [{ name: '기획팀', x: 50, y: 50, size: 30, category: 0 }, { name: '디자인', x: 34, y: 22, size: 18, category: 0 },
      { name: '프론트', x: 16, y: 50, size: 20, category: 1 }, { name: '백엔드', x: 22, y: 80, size: 20, category: 1 }, { name: '데이터', x: 44, y: 86, size: 16, category: 1 },
      { name: '영업', x: 82, y: 30, size: 20, category: 2 }, { name: '마케팅', x: 70, y: 14, size: 16, category: 2 }, { name: '고객 지원', x: 80, y: 74, size: 16, category: 2 }],
    links: [['기획팀', '디자인'], ['기획팀', '프론트'], ['기획팀', '백엔드'], ['기획팀', '영업'], ['기획팀', '마케팅'], ['기획팀', '고객 지원'], ['기획팀', '데이터'],
      ['디자인', '프론트'], ['프론트', '백엔드'], ['백엔드', '데이터'], ['영업', '마케팅'], ['영업', '고객 지원'], ['데이터', '고객 지원']].map(([s, t]) => ({ source: s, target: t })) },
  build: function (D, c, H) {
    var k = c.narrow ? 0.7 : 1;
    return { legend: H.legend(c, D.categories), tooltip: { trigger: 'item', formatter: '{b}' },
      series: [{ type: 'graph', layout: 'none', roam: false, left: c.narrow ? 40 : 70, right: c.narrow ? 40 : 70, top: 20, bottom: 44,
        categories: D.categories.map(function (n, i) { return { name: n, itemStyle: { color: c.ramp[i] } }; }),
        data: D.nodes.map(function (n) { return { name: n.name, x: n.x, y: n.y, symbolSize: n.size * k, category: n.category, label: { position: n.x > 70 ? 'left' : 'right' } }; }),
        links: D.links, lineStyle: { color: c.muted, width: 1, opacity: 0.6, curveness: 0 },
        itemStyle: { borderColor: c.bg, borderWidth: 1 },
        label: { show: true, position: 'right', color: c.ink, fontSize: 12, fontFamily: c.font } }] };
  },
};

let n = 0;
for (const [kind, spec] of Object.entries(S)) { piece(`oss-echarts-${kind}`, spec); n++; }
console.log(`OSS echarts ${n}`);
