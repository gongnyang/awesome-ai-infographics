// 각 조각에는 해당 도형을 그리는 함수만 포함한다.
import { page, write } from './_shell.mjs';

function canvas(title) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 360 220');
  svg.setAttribute('width', '100%');
  svg.setAttribute('height', '100%');
  svg.setAttribute('role', 'img');
  svg.setAttribute('aria-label', title);
  svg.style.fontFamily = Piece.font();
  Piece.el().replaceChildren(svg);
  const ink = 'var(--ink)', muted = 'var(--muted)', hair = 'var(--hair)', accent = 'var(--accent)';
  function add(tag, attrs) {
    const el = document.createElementNS(svg.namespaceURI, tag);
    for (const [key, value] of Object.entries(attrs)) el.setAttribute(key, value);
    svg.append(el);
    return el;
  }
  function label(x, y, value, anchor = 'start', size = 13, color = ink, weight = 400) {
    const el = add('text', { x, y, 'text-anchor': anchor, 'font-size': size, fill: color, 'font-weight': weight });
    el.textContent = value;
    return el;
  }
  function line(x1, y1, x2, y2, stroke = hair, width = 1, dash = '') {
    return add('line', { x1, y1, x2, y2, stroke, 'stroke-width': width, 'stroke-dasharray': dash });
  }
  function dot(cx, cy, r, fill = ink) { return add('circle', { cx, cy, r, fill }); }
  function rect(x, y, width, height, fill) { return add('rect', { x, y, width, height, fill }); }
  return { add, label, line, dot, rect, ink, muted, hair, accent };
}

function tally(d, { label, line, add, ink, muted }) {
  label(8, 18, '접수 경로');
  label(104, 18, '집계 표시');
  label(350, 18, '건수', 'end');
  const strokes = ['M2 1h17', 'M11 1v19', 'M11 10h8', 'M4 10v10', 'M0 20h22'];
  d.rows.forEach(([name, value], i) => {
    const y = 34 + i * 45;
    line(8, y - 5, 351, y - 5);
    label(8, y + 21, name);
    for (let n = 0; n < value; n += 5) {
      add('path', { d: strokes.slice(0, value - n).join(' '), transform: 'translate(' + (104 + n / 5 * 31) + ' ' + (y + 3) + ')', fill: 'none', stroke: ink, 'stroke-width': 1.9 });
    }
    label(350, y + 21, value, 'end', 16, muted);
  });
}

function race(d, { label, rect, line, ink, muted }) {
  const max = Math.max(...d.months.flatMap(month => month.values));
  const scale = v => 242 * v / max;
  const ranks = d.months.map(({ values }) => {
    const order = values.map((_, i) => i).sort((a, b) => values[b] - values[a] || a - b);
    return values.map((_, i) => order.indexOf(i));
  });
  const period = label(6, 17, '', 'start', 16, ink, 600);
  label(354, 17, '누적 주문량 (건)', 'end', 12, muted);
  line(6, 28, 354, 28);
  const marks = d.names.map(name => ({
    name: label(7, 0, name), bar: rect(63, 0, 0, 17, muted), count: label(0, 0, '')
  }));
  function paint(i, j, t) {
    const mix = (a, b) => a + (b - a) * t;
    period.textContent = d.months[t < 0.5 ? i : j].name;
    marks.forEach((mark, k) => {
      const y = 47 + mix(ranks[i][k], ranks[j][k]) * 43;
      const value = mix(d.months[i].values[k], d.months[j].values[k]);
      mark.name.setAttribute('y', y + 13);
      mark.bar.setAttribute('y', y);
      mark.bar.setAttribute('width', scale(value));
      mark.count.setAttribute('x', 70 + scale(value));
      mark.count.setAttribute('y', y + 13);
      mark.count.textContent = Math.round(value);
    });
  }
  const last = d.months.length - 1;
  if (Piece.isStatic()) { paint(last, last, 0); return; }
  let start, request;
  function animate(now) {
    start ??= now;
    const phase = Math.min(last, (now - start) / 1600);
    const i = Math.floor(phase);
    const t = Math.max(0, (phase - i - 0.4) / 0.6);
    if (Piece.isStatic()) { paint(last, last, 0); return; }
    paint(i, Math.min(last, i + 1), t * t * (3 - 2 * t));
    if (i < last) request = requestAnimationFrame(animate);
  }
  paint(0, 0, 0);
  request = requestAnimationFrame(animate);
  return () => cancelAnimationFrame(request);
}

function control(d, { label, line, add, dot, ink, accent, muted }) {
  const values = [...d.values, d.upper, d.lower];
  const min = Math.min(...values) - 1, max = Math.max(...values) + 1;
  const x = i => 9 + 264 * i / (d.values.length - 1);
  const y = v => 176 - 146 * (v - min) / (max - min);
  label(9, 17, '충전량 (g)');
  for (const [value, name] of [[d.upper, '상한'], [d.center, '중심'], [d.lower, '하한']]) {
    line(9, y(value), 279, y(value), muted, 1, value === d.center ? '' : '4 4');
    label(286, y(value) + 4, name + ' ' + value);
  }
  add('polyline', { points: d.values.map((v, i) => [x(i), y(v)].join(',')).join(' '), fill: 'none', stroke: ink, 'stroke-width': 1.5 });
  d.values.forEach((v, i) => {
    if (v < d.lower || v > d.upper) {
      add('circle', { cx: x(i), cy: y(v), r: 6, fill: 'var(--bg)', stroke: accent, 'stroke-width': 2 });
    }
    dot(x(i), y(v), 2.4);
    if (i === 0 || (i + 1) % 5 === 0) label(x(i), 202, i + 1, 'middle', 12, muted);
  });
  label(350, 202, '측정 회차', 'end', 12, muted);
}

function upset(d, { label, line, rect, dot, muted, hair, ink }) {
  label(7, 18, '조합별 응답자 수 (명)');
  const baseline = 112, peak = Math.max(...d.groups.map(g => g.count));
  line(75, baseline, 354, baseline);
  d.sets.forEach((name, i) => {
    const y = 137 + i * 30;
    label(62, y + 4, name, 'end');
    line(76, y, 354, y);
  });
  d.groups.forEach(({ members, count }, col) => {
    const x = 77 + (col + 0.5) * 277 / d.groups.length;
    const h = 67 * count / peak;
    rect(x - 10, baseline - h, 20, h, muted);
    label(x, baseline - h - 6, count, 'middle');
    const ys = members.map(i => 137 + 30 * i);
    line(x, Math.min(...ys), x, Math.max(...ys), ink, 2);
    d.sets.forEach((_, i) => dot(x, 137 + i * 30, 4.8, members.includes(i) ? ink : hair));
  });
}

function scatter(d, { label, line, dot, muted }) {
  const x = v => 38 + v * 3.02, y = v => 177 - v * 1.42;
  label(8, 17, '만족도 (점)');
  line(x(0), y(0), x(100), y(0), muted);
  line(x(0), y(0), x(0), y(100), muted);
  line(x(d.cutX), y(0), x(d.cutX), y(100), muted, 1, '4 3');
  line(x(0), y(d.cutY), x(100), y(d.cutY), muted, 1, '4 3');
  for (const t of [0, 50, 100]) {
    label(x(t), 195, t, 'middle', 12, muted);
    label(30, y(t) + 4, t, 'end', 12, muted);
  }
  label(343, 216, '이용률 (%)', 'end');
  d.points.forEach(([rate, score]) => dot(x(rate), y(score), 4));
}

function density(d, { label, add, dot, muted }) {
  // 볼록 사각형을 두 삼각형으로 나눈 뒤 넓이에 비례해 고정된 점을 놓는다.
  let seed = 709;
  function sample() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  for (const { corners, households } of d.zones) {
    add('polygon', { points: corners.map(p => p.join(',')).join(' '), fill: 'var(--surface)', stroke: muted, 'stroke-width': 1 });
    const [a, b, c, e] = corners;
    const area = (p, q) => Math.abs((p[0]-a[0])*(q[1]-a[1]) - (p[1]-a[1])*(q[0]-a[0]));
    const ratio = area(b, c) / (area(b, c) + area(c, e));
    const placed = [];
    for (let n = 0; n < Math.floor(households / d.unit); n++) {
      let point;
      for (let attempt = 0; attempt < 100; attempt++) {
        const [p, q] = sample() < ratio ? [b,c] : [c,e];
        const u = Math.sqrt(sample()), v = sample();
        point = a.map((coord, k) => coord*(1-u) + u*(p[k]*(1-v) + q[k]*v));
        if (placed.every(([x,y]) => Math.hypot(x-point[0], y-point[1]) >= 4.5)) break;
      }
      placed.push(point);
      dot(...point, 1.8);
    }
  }
  dot(25, 203, 2);
  label(35, 208, '점 하나당 ' + d.unit + '가구');
}

function progress(d, { label, rect, line, ink, muted, hair }) {
  const ratio = d.done / d.total;
  label(10, 78, '검수 완료', 'start', 17);
  label(350, 79, Math.round(100 * ratio) + '%', 'end', 27, ink, 600);
  rect(10, 98, 340, 13, hair);
  rect(10, 98, 340 * ratio, 13, muted);
  for (const r of [0, 0.5, 1]) {
    const x = 10 + 340 * r;
    line(x, 115, x, 120);
    label(x, 138, r * 100 + '%', r === 0 ? 'start' : r === 1 ? 'end' : 'middle', 12, muted);
  }
  label(10, 172, '전체 ' + d.total + '건 중 ' + d.done + '건 완료');
}

function bcg(d, { label, line, dot, muted, hair }) {
  // 점유율은 왼쪽이 높으며 1배를 중심으로 로그 눈금을 쓴다.
  const x = share => 195 - 145 * Math.log2(share);
  const y = growth => 179 - growth * 7.2;
  label(6, 15, '시장 성장률 (%)');
  for (const g of [0,10,20]) {
    line(49, y(g), 342, y(g), g === 10 ? muted : hair);
    label(38, y(g)+4, g, 'end', 12, muted);
  }
  line(x(1), y(0), x(1), y(20), muted);
  for (const s of [2,1,0.5]) label(x(s), 196, s+'배', 'middle', 12, muted);
  label(342, 216, '상대 시장점유율', 'end');
  for (const [cx, cy, name] of [[56,51,'스타'],[202,51,'물음표'],[56,124,'캐시카우'],[202,124,'도그']]) label(cx,cy,name,'start',12,muted);
  for (const [name, share, growth] of d.products) {
    dot(x(share), y(growth), 4);
    label(x(share)+8, y(growth)+4, name);
  }
}

function cynefin(d, { add, label, muted, ink }) {
  // 유연한 경계가 만나는 중앙에는 아직 맥락을 판단하기 어려운 상황을 둔다.
  const boundaries = [
    'M161 8 Q153 43 170 86', 'M347 94 Q299 85 211 100',
    'M192 211 Q203 161 188 134', 'M10 117 Q73 130 147 113',
    'M170 86 Q193 84 211 100 Q209 124 188 134 Q162 136 147 113 Q150 95 170 86Z'
  ];
  for (const path of boundaries) add('path', {d:path,fill:'none',stroke:muted,'stroke-width':1.2});
  for (const [x,y,name,action] of d.domains) {
    label(x,y,name,'middle',19,ink,600);
    label(x,y+23,action,'middle',12,muted);
  }
  label(179,115,d.center,'middle',13,ink,600);
}

function pyramid(d, { add, label, line, ink, muted, accent }) {
  // 층 폭은 등급 순서만 나타내며 값에 비례하지 않는다. 위층부터 그린다.
  const n = d.tiers.length, top = 12, bottom = 212, gap = 3, cx = 118, half = 112;
  const h = (bottom - top - gap * (n - 1)) / n;
  const w = y => 6 + (half - 6) * (y - top) / (bottom - top); // 꼭대기 이름이 들어가도록 끝을 조금 자름
  const total = d.tiers.reduce((sum, [, value]) => sum + value, 0);
  label(312, 13, '회원 수', 'end', 12, muted);
  label(352, 13, '비중', 'end', 12, muted);
  d.tiers.forEach(([name, value], i) => {
    const y0 = top + i * (h + gap), y1 = y0 + h, mid = (y0 + y1) / 2;
    const focus = i === d.focus;
    const fill = focus ? accent : Piece.mix('--ink', '--bg', Math.max(12, 44 - 8 * i));
    add('polygon', { points: [[cx - w(y0), y0], [cx + w(y0), y0], [cx + w(y1), y1], [cx - w(y1), y1]].map(p => p.join(',')).join(' '), fill });
    label(cx, i === 0 ? y1 - 3 : mid + 5, name, 'middle', i === 0 ? 12 : 13, focus ? 'var(--bg)' : ink, focus ? 600 : 400);
    line(cx + w(mid) + 6, mid, 244, mid);
    label(312, mid + 5, value.toLocaleString('ko-KR') + '명', 'end', 13, ink, focus ? 600 : 400);
    label(352, mid + 5, Math.round(100 * value / total) + '%', 'end', 13, focus ? ink : muted, focus ? 600 : 400);
  });
}

const pieces = [
  {
    id:'tally', ko:'바를 정 자 집계', en:'Tally chart', aliases:['정(正) 자 세기','집계 표시'], group:'비교', render:tally,
    data:{kicker:'문의 접수', title:'창구 문의가 18건으로 가장 많음', note:'한 획은 한 건, 바를 정 자 하나는 다섯 건. 예시 데이터', rows:[['창구',18],['전화',14],['우편',7],['방문',4]]},
    description:'항목별 관찰 횟수를 바를 정 자의 획으로 기록하는 집계표', expression:['한 획당 한 건','다섯 획씩 묶기'],
    shape:'rows: [경로, 음이 아닌 정수 건수][]', use:'적은 수의 사건을 한 건씩 기록하며 항목별로 비교할 때', avoid:'건수가 많아 획을 세기 어려우면 가로 막대를 사용'
  },
  {
    id:'bar-race', ko:'막대 레이스', en:'Bar chart race', aliases:['막대 경주','순위 애니메이션'], group:'순위', render:race,
    data:{kicker:'품목별 누적 주문',title:'종이의 누적 주문이 4월에 1위',note:'월말 누적 주문량 기준. 예시 데이터',names:['종이','연필','봉투','수첩'],months:[
      {name:'1월',values:[20,36,29,12]},{name:'2월',values:[49,52,41,33]},{name:'3월',values:[66,72,57,61]},{name:'4월',values:[98,87,70,78]}]},
    description:'기간별 값이 바뀌면서 가로 막대가 순위에 맞춰 이동하는 차트', expression:['막대 길이로 주문량 표시','기간 사이 순위 이동'],
    shape:'names: 품목명[], months: [{name, values: 품목 순서의 누적 건수[]}]', use:'같은 품목들의 순위가 기간마다 뒤바뀌는 과정을 볼 때', avoid:'여러 기간의 수치를 한 번에 대조하려면 다중 선 차트를 사용'
  },
  {
    id:'control-chart',ko:'관리도',en:'Control chart',aliases:['관리 한계선 차트','SPC 차트'],group:'추이',render:control,
    data:{kicker:'충전 공정',title:'14회차 충전량이 관리 상한을 초과',note:'기준 공정 평균 50g, 표준편차 1g에서 정한 3시그마 관리 한계. 예시 데이터',center:50,upper:53,lower:47,values:[49,50,51,50,49,48,50,51,52,50,49,50,52,54,51,50,49,48,50,51]},
    description:'공정 측정값을 시간순으로 연결하고 중심선과 관리 한계를 함께 표시하는 차트',expression:['중심선과 상하 관리 한계','한계 이탈점에 테두리'],
    shape:'values: 측정값[], center, upper, lower: 기준 공정에서 정한 중심과 관리 한계',use:'안정된 기준 공정에서 벗어나는 변화를 감시할 때',avoid:'기준 공정 자료가 없어 관리 한계를 정하기 어려우면 런 차트를 사용'
  },
  {
    id:'upset',ko:'업셋',en:'UpSet plot',aliases:['집합 교차 막대'],group:'구성',render:upset,
    data:{kicker:'자료 이용 경로',title:'종이와 웹만 함께 이용한 응답자는 18명',note:'채운 점은 해당 경로 이용, 옅은 점은 미이용. 예시 데이터',sets:['종이','웹','앱'],groups:[
      {members:[1],count:25},{members:[0,1],count:18},{members:[2],count:15},{members:[1,2],count:12},{members:[0],count:10},{members:[0,1,2],count:8},{members:[0,2],count:4}]},
    description:'점 행렬로 집합의 조합을 지정하고 열 위의 막대로 해당 조합의 원소 수를 표시하는 차트',expression:['교집합 점 행렬','열별 배타적 교집합 크기'],
    shape:'sets: 집합명[], groups: [{members: 포함 집합의 0 기준 번호[], count: 해당 조합만의 응답자 수}]',use:'중복 응답에서 정확히 어떤 조합이 많은지 비교할 때',avoid:'집합 두 개의 겹치는 관계만 설명할 때는 벤 다이어그램을 사용'
  },
  {
    id:'quadrant-scatter',ko:'4분면 산점도',en:'Four-quadrant scatter',aliases:['사분면 산점도','포지셔닝 맵'],group:'관계',render:scatter,
    data:{kicker:'서비스 이용 조사',title:'서비스별 이용률과 만족도',note:'점 하나는 서비스 하나. 두 기준선은 이용률 50%와 만족도 50점. 예시 데이터',cutX:50,cutY:50,points:[[13,36],[20,28],[29,69],[36,77],[38,49],[44,58],[55,31],[60,43],[65,62],[72,79],[80,70],[88,90]]},
    description:'두 수치로 정한 좌표에 관측점을 놓고 기준선 두 개로 네 영역을 구분하는 산점도',expression:['관측값 좌표','두 기준선'],
    shape:'points: [이용률, 만족도][] (각 0~100), cutX, cutY: 분할 기준',use:'두 지표의 기준을 동시에 충족하는 관측값을 찾을 때',avoid:'분할 기준이 없고 두 변수의 관계만 살피려면 산점도를 사용'
  },
  {
    id:'dot-density-map',ko:'점 밀도 지도',en:'Dot density map',aliases:['점묘도','도트 맵'],group:'공간',render:density,
    data:{kicker:'구역별 가구 분포',title:'서쪽 구역에 모여 있는 가구',note:'가상 구역별 가구 수를 구역 안에 분산해 표시. 예시 데이터',unit:10,zones:[
      {corners:[[24,54],[133,22],[120,94],[40,112]],households:520},
      {corners:[[133,22],[218,31],[227,99],[120,94]],households:220},
      {corners:[[218,31],[318,54],[336,113],[227,99]],households:110},
      {corners:[[40,112],[120,94],[149,174],[62,163]],households:420},
      {corners:[[120,94],[227,99],[224,183],[149,174]],households:280},
      {corners:[[227,99],[336,113],[291,166],[224,183]],households:130}]},
    description:'구역별 총량을 일정 수량 단위의 점으로 바꾸어 공간 분포를 나타내는 지도',expression:['점당 일정 가구 수','가상 구역 안에 분산 배치'],
    shape:'unit: 점당 가구 수, zones: [{corners: 볼록 사각형의 순환 좌표, households: unit의 배수}]',use:'구역별 총량이 공간에 얼마나 조밀하게 분포하는지 보여 줄 때',avoid:'관측한 개별 위치가 중요하면 실제 좌표를 쓰는 점 지도를 사용'
  },
  {
    id:'progress-bar',ko:'진행 막대',en:'Progress bar',aliases:['진척 막대','달성률 막대'],group:'단일 수치',render:progress,
    data:{kicker:'문서 검수',title:'검수 대상의 68% 완료',note:'완료 건수를 전체 검수 대상 건수로 나눈 비율. 예시 데이터',done:85,total:125},
    description:'전체 목표 길이 가운데 완료한 비율만큼을 채운 가로 막대',expression:['전체 대비 채움 길이','완료 건수와 전체 건수'],
    shape:'done: 완료 건수, total: 전체 건수 (0 ≤ done ≤ total, total > 0)',use:'끝점이 정해진 작업 하나의 완료 비율을 알릴 때',avoid:'시간에 따른 진행 속도까지 보려면 누적 선 차트를 사용'
  },
  {
    id:'bcg-matrix',ko:'BCG 매트릭스',en:'BCG matrix',aliases:['성장-점유율 매트릭스','포트폴리오 매트릭스'],group:'개념 비교',family:'infographic',render:bcg,
    data:{kicker:'사업 포트폴리오',title:'성장률과 상대 점유율로 본 네 사업',note:'상대 점유율은 자사 점유율을 최대 경쟁사의 점유율로 나눈 값. 예시 데이터',products:[['포장재',1.52,14],['보냉재',0.79,15],['완충재',1.63,5],['라벨',0.64,4]]},
    description:'시장 성장률과 상대 시장점유율에 따라 사업을 네 유형으로 나누는 포트폴리오 도해',expression:['왼쪽으로 증가하는 상대 점유율','성장률 10%와 점유율 1배 기준'],
    shape:'products: [사업명, 상대 점유율(0.5~2배), 성장률(0~20%)][]',use:'시장 성장이 빠른 사업과 경쟁 지위가 강한 사업을 구분할 때',avoid:'실제 투자 수익과 자금 흐름을 판단할 때는 현금흐름표를 사용'
  },
  {
    id:'cynefin',ko:'커네빈',en:'Cynefin framework',aliases:['커네빈 프레임워크'],group:'개념 비교',family:'infographic',render:cynefin,
    data:{kicker:'상황별 의사결정',title:'상황의 성격에 따라 달라지는 대응 순서',note:'가운데는 어떤 영역에 해당하는지 아직 판단하기 어려운 상태. 예시 데이터',center:'미분류',domains:[
      [85,42,'복잡','탐색 후 감지와 대응'],[265,40,'난해','감지 후 분석과 대응'],[82,163,'혼돈','행동 후 감지와 대응'],[275,156,'명확','감지 후 분류와 대응']]},
    description:'인과관계가 드러나는 방식에 따라 의사결정 맥락과 대응 순서를 구분하는 도해',expression:['네 맥락과 대응 순서','가운데 미분류 영역'],
    shape:'domains: [레이블 중심 x, 기준선 y, 영역명, 대응 순서][], center: 중앙 영역명',use:'상황에 따라 실험, 전문가 분석, 즉각 행동, 표준 절차 중 접근법을 고를 때',avoid:'업무 우선순위를 수치로 정할 때는 영향도와 긴급도의 4분면 산점도를 사용'
  },
  {
    id:'pyramid',ko:'피라미드 다이어그램',en:'Pyramid diagram',aliases:['피라미드','피라미드 차트','삼각형 도해','Pyramid chart'],group:'위계',family:'infographic',render:pyramid,
    data:{kicker:'고객 등급',title:'핵심 고객은 전체 회원의 1%',note:'층 폭은 등급 순서만 나타내며 회원 수에 비례하지 않음. 예시 데이터',focus:0,tiers:[['핵심',1200],['우수',4800],['단골',12000],['일반',30000],['신규',72000]]},
    description:'삼각형을 가로로 여러 층으로 나누고 층마다 이름을 적어 아래가 넓고 위가 좁은 위계를 보이는 도해',expression:['층 안 이름과 오른쪽 수치','강조 층 1개'],
    shape:'tiers: [층 이름, 회원 수][] (위층부터 4개에서 6개), focus: 강조 층의 0 기준 번호',use:'넓은 기반 위에 단계가 쌓여 위로 갈수록 좁아지는 등급이나 위계를 설명할 때',avoid:'층별 실제 수량을 비교할 때는 가로 막대를 사용'
  }
];

const preview = process.argv.includes('--preview');
for (const p of pieces) {
  const slug = 'base-' + p.id;
  const meta = {
    slug, type:p.id, family:p.family ?? 'chart', kind:p.ko, ko:p.ko, en:p.en,
    aliases:[...p.aliases,p.en], oneLiner:p.description, answers:[p.group], expression:p.expression,
    dataShape:p.shape, useWhen:p.use, avoid:p.avoid, motion:p.render === race ? '순위 이동' : 'none',
    motionRef:[], origin:{type:'original',from:p.ko + ' 기본형'}, license:'MIT', credits:[], track:'base', engine:'svg', themes:[]
  };
  const draw = `${canvas}\n${p.render}
    let cleanup;
    function redraw() {
      if (cleanup) cleanup();
      cleanup = ${p.render.name}(D, canvas(D.title));
    }
    redraw();
    Piece.onResize(redraw);`;
  write(slug, page({slug,data:p.data,draw}), meta, {preview});
}
console.log('OSS vocab4 ' + pieces.length);
