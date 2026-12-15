import { page, write } from './_shell.mjs';

// All coordinates use one scalable drawing surface. Each renderer receives the
// current data from the page adapter, including any supplied data overrides.
function renderChart(D, draw) {
  const container = Piece.el();
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', '0 0 360 240');
  svg.setAttribute('width', '100%');
  svg.setAttribute('height', '100%');
  svg.setAttribute('role', 'img');
  svg.setAttribute('aria-label', D.title);
  svg.style.fontFamily = Piece.font();
  container.replaceChildren(svg);
  function mark(tag, attrs) {
    const node = document.createElementNS(ns, tag);
    for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, value);
    svg.append(node);
    return node;
  }
  const ink = 'var(--ink)', muted = 'var(--muted)', hair = 'var(--hair)';
  function label(x, y, value, size = 13, anchor = 'middle', color = ink) {
    const node = mark('text', { x, y, 'font-size': size, 'text-anchor': anchor, fill: color });
    node.textContent = value;
    return node;
  }
  function line(x1, y1, x2, y2, stroke = hair, width = 1) {
    return mark('line', { x1, y1, x2, y2, stroke, 'stroke-width': width });
  }
  function rect(x, y, width, height, fill = 'none', stroke = 'none') {
    return mark('rect', { x, y, width, height, fill, stroke });
  }
  draw(D, { mark, label, line, rect, ink, muted, hair });
}

function cloud(D, { label, ink, muted }) {
  const peak = Math.max(...D.words.map(word => word[1]));
  for (const [word, count, x, y] of D.words) {
    const node = label(x, y, word, 12 + 32 * count / peak, 'middle', count >= peak / 2 ? ink : muted);
    node.setAttribute('font-weight', count === peak ? 650 : 450);
  }
}

function spine(D, { line, label, rect, muted }) {
  const x = v => 203 + v * 5.8;
  const colors = Piece.ramp(2);
  D.rows.forEach(([name, actual], i) => {
    const delta = actual - D.target, y = 48 + i * 32;
    label(54, y + 5, name, 13, 'end');
    rect(x(Math.min(0, delta)), y - 7, Math.abs(delta) * 5.8, 14, colors[delta < 0 ? 1 : 0]);
    label(x(delta) + Math.sign(delta) * 5, y + 5, (delta > 0 ? '+' : '') + delta, 12, delta < 0 ? 'end' : 'start');
  });
  line(x(0), 25, x(0), 197, muted);
  label(x(0), 219, '목표 ' + D.target + '% 기준 편차 (%p)');
}

function pointFigure(D, { line, mark, label, ink, muted }) {
  const values = D.columns.flat();
  const lo = Math.min(...values), hi = Math.max(...values);
  const cell = Math.min(304 / D.columns.length, 170 / (hi - lo + 1));
  const left = (360 - cell * D.columns.length) / 2 + 15;
  const top = (190 - cell * (hi - lo + 1)) / 2 + 10;
  const y = value => top + (hi - value + 0.5) * cell;
  for (let v = lo; v <= hi; v++) {
    line(left, y(v) + cell / 2, left + D.columns.length * cell, y(v) + cell / 2);
    if ((v - lo) % 2 === 0) label(left - 8, y(v) + 4, v, 12, 'end');
  }
  D.columns.forEach((column, i) => {
    const x = left + (i + 0.5) * cell, r = cell * 0.31;
    for (const v of column) {
      if (column[0] < column.at(-1)) {
        line(x-r, y(v)-r, x+r, y(v)+r, ink, 1.7);
        line(x-r, y(v)+r, x+r, y(v)-r, ink, 1.7);
      } else mark('circle', { cx: x, cy: y(v), r, fill: 'none', stroke: muted, 'stroke-width': 1.7 });
    }
  });
  label(180, 220, '상승 ×    하락 ○    한 칸 1점    반전 3칸');
}

function donut(D, { mark, rect, label }) {
  const total = D.rows.reduce((sum, row) => sum + row[1], 0);
  const colors = Piece.ramp(D.rows.length);
  const point = (angle, r) => [180 + r*Math.cos(angle), 163 + r*Math.sin(angle)].join(' ');
  let start = Math.PI;
  D.rows.forEach(([name, value], i) => {
    const end = start + Math.PI * value / total;
    mark('path', { d: `M${point(start,139)} A139 139 0 0 1 ${point(end,139)} L${point(end,86)} A86 86 0 0 0 ${point(start,86)} Z`, fill: colors[i], stroke: 'var(--bg)', 'stroke-width': 2 });
    const x = 16 + i * 85;
    rect(x, 193, 8, 8, colors[i]);
    label(x+12, 201, name + ' ' + value, 12, 'start');
    start = end;
  });
  label(180, 150, '전체 ' + total + '석', 16);
}

function ranges(D, { label, line, rect, muted }) {
  const max = Math.ceil(Math.max(...D.rows.map(r => r[2])) / 10) * 10;
  const x = v => 62 + 279 * v / max;
  for (let v = 0; v <= max; v += 10) {
    line(x(v), 22, x(v), 190);
    label(x(v), 208, v, 12);
  }
  D.rows.forEach(([name, min, max], i) => {
    const y = 40 + 35 * i;
    label(50, y+4, name, 13, 'end');
    rect(x(min), y-5, x(max)-x(min), 10, muted);
    line(x(min), y-9, x(min), y+9, muted);
    line(x(max), y-9, x(max), y+9, muted);
  });
  label(200, 231, '소요 시간 (분)');
}

function hive(D, { mark, label, line, ink, muted }) {
  const angles = [-90, 30, 150].map(a => a * Math.PI / 180);
  const point = (a, r) => [180 + Math.cos(a)*r, 135 + Math.sin(a)*r];
  const top = Math.max(...D.nodes.map(n => n[1]));
  const radius = value => 14 + value / top * 84;
  const node = ([axis, value]) => point(angles[axis], radius(value));
  for (const [from, to] of D.edges) {
    const [ia, va] = D.nodes[from], [ib, vb] = D.nodes[to];
    let turn = angles[ib] - angles[ia];
    turn = Math.atan2(Math.sin(turn), Math.cos(turn));
    const mid = angles[ia] + turn / 2;
    const a = node(D.nodes[from]), b = node(D.nodes[to]);
    const c1 = point(mid, radius(va) * 0.72), c2 = point(mid, radius(vb) * 0.72);
    mark('path', { d: `M${a} C${c1} ${c2} ${b}`, fill: 'none', stroke: muted, 'stroke-opacity': 0.62 });
  }
  D.groups.forEach((group, i) => {
    line(...point(angles[i], 14), ...point(angles[i], 104), ink);
    const [x,y] = point(angles[i], 118);
    label(x, y+4, group);
  });
  D.nodes.forEach(n => {
    const [cx,cy] = node(n);
    mark('circle', { cx, cy, r: 3.6, fill: ink });
  });
  label(180, 230, '바깥쪽일수록 처리 단계가 높음', 12);
}

function contour(D, { mark, label, muted }) {
  mark('path', { d: D.boundary, fill: Piece.mix('--ink','--bg',5), stroke: 'var(--hair)' });
  for (const [cx, cy, width, height, peak] of D.hills) {
    for (let level = D.interval; level < peak; level += D.interval) {
      const scale = Math.sqrt(1-level/peak);
      const points = Array.from({ length: 100 }, (_, i) => {
        const a = i * 2*Math.PI/100, warp = 1 + 0.09*Math.sin(3*a) + 0.06*Math.cos(2*a);
        return [cx + width*warp*scale*Math.cos(a), cy + height*warp*scale*Math.sin(a)];
      });
      mark('path', { d: 'M' + points.join(' L') + ' Z', fill: 'none', stroke: muted });
      if (level === D.interval || level === peak-D.interval) {
        const [x,y] = points[25];
        const node = label(x,y+4,level,12);
        node.setAttribute('paint-order','stroke');
        node.setAttribute('stroke','var(--bg)');
        node.setAttribute('stroke-width',3);
      }
    }
  }
  label(180, 227, '등고선 간격 ' + D.interval + 'm');
}

function packet(D, { label, line, rect, muted }) {
  const x = bit => 24 + bit*19.5;
  label(24, 27, '행 안의 비트 위치', 13, 'start');
  for (let bit = 0; bit < 16; bit++) {
    line(x(bit), 55, x(bit), 63, muted);
    if (!(bit % 2) || bit === 15) label(x(bit+0.5), 50, bit, 12);
  }
  D.rows.forEach((row, i) => {
    let start = 0;
    for (const [name,bits] of row) {
      const y = 64+i*48;
      rect(x(start), y, bits*19.5, 48, 'none', muted);
      label(x(start+bits/2), y+29, name);
      start += bits;
    }
  });
  label(180, 231, '한 행 16비트');
}

function canvas(D, { rect, label, muted }) {
  const w = 70, h = 78;
  D.blocks.forEach(([col,row,cols,rows,heading,detail]) => {
    const x = 5+col*w, y = 7+row*h;
    rect(x,y,cols*w,rows*h,'none',muted);
    label(x+6, y+21, heading, 12, 'start').setAttribute('font-weight',650);
    label(x+6, y+44, detail, 12, 'start', muted);
  });
}

const pieces = [
  {
    type: 'word-cloud', kind: '워드 클라우드', en: 'Word cloud', aliases: ['단어 구름','태그 클라우드'], answer: '비교', draw: cloud,
    title: '독서 모임 후기에서 자주 나온 단어', note: '단어 크기는 언급 횟수를 나타냄',
    oneLiner: '자주 등장하는 단어를 큰 글씨로 배치한 단어 구름', expression: ['빈도별 글자 크기','단어 밀집 배치'],
    dataShape: 'words: [단어, 언급 횟수, 가로 위치, 기준선 높이] 배열',
    useWhen: '후기에 반복해서 등장하는 주제를 훑어볼 때', avoid: '횟수 차이와 순위가 중요하면 정렬 막대 사용',
    data: { words: [['이야기',40,172,134],['공감',27,167,89],['질문',22,76,114],['발견',19,246,94],['대화',17,265,129],['기억',15,101,156],['경험',13,164,163],['문장',12,225,158],['표현',9,93,81],['시선',8,209,60],['감상',7,291,102],['생각',6,146,59],['여운',5,73,136],['주제',4,268,153],['공유',4,193,185]] }
  }, {
    type: 'spine', kind: '척추 차트', en: 'Spine chart', aliases: ['기준선 막대'], answer: '편차', draw: spine,
    title: '작업별 목표 달성률 편차', note: '막대 끝 수치는 목표 달성률과의 퍼센트포인트 차이',
    oneLiner: '공통 목표선을 중심으로 항목별 초과분과 부족분을 양쪽에 표시하는 막대', expression: ['중앙 목표선','부호가 있는 막대'],
    dataShape: 'target: 목표 달성률, rows: [작업명, 실제 달성률] 배열',
    useWhen: '같은 목표를 적용한 여러 작업의 초과와 미달을 비교할 때', avoid: '항목마다 기준이나 단위가 다르면 개별 불릿 차트 사용',
    data: { target: 75, rows: [['접수',62],['분류',69],['검토',79],['포장',86],['발송',91]] }
  }, {
    type: 'point-figure', kind: 'P&F 차트', en: 'Point & figure chart', aliases: ['삼선전환도 계열','P&F'], answer: '추이', draw: pointFigure,
    title: '가격 지수의 상승과 하락 반전', note: '지수가 세 칸 이상 반대로 움직이면 다음 열로 이동',
    oneLiner: '한 방향의 가격 움직임을 같은 열에 쌓고 반전 때 열을 바꾸는 가격 도표', expression: ['상승 교차표','하락 원','세 칸 반전'],
    dataShape: 'columns: 한 칸이 1점인 연속 지수 배열의 목록. 상승열과 하락열이 번갈아 등장',
    useWhen: '시간 간격을 걷어내고 일정 폭 이상의 가격 반전을 볼 때', avoid: '변화 시점과 경과 시간이 중요하면 시계열 선 차트 사용',
    data: { columns: [[100,101,102,103,104],[103,102,101],[102,103,104,105,106],[105,104,103,102],[103,104,105,106,107,108],[107,106,105],[106,107,108,109],[108,107,106,105],[106,107,108]] }
  }, {
    type: 'semi-donut', kind: '반원 도넛', en: 'Semi-circle donut', aliases: ['의석 차트','반원 차트','파를리아먼트 차트'], answer: '구성', draw: donut,
    title: '분과별 대표 의석', note: '반원 전체는 대표 100석',
    oneLiner: '전체 의석에서 각 분과가 차지하는 비율만큼 반원 띠를 나눈 도표', expression: ['반원 띠','중심각 비례'],
    dataShape: 'rows: [분과명, 의석 수] 배열', useWhen: '소수 집단의 의석 구성과 전체 규모를 함께 보일 때', avoid: '의석 차이가 작으면 공통 축의 막대 차트 사용',
    data: { rows: [['운영',38],['기획',28],['교육',21],['연구',13]] }
  }, {
    type: 'range-bar', kind: '범위 막대', en: 'Span chart', aliases: ['구간 막대','최소-최대 막대'], answer: '분포', draw: ranges,
    title: '공정별 최소 시간과 최대 시간', note: '막대 양 끝은 관측된 최솟값과 최댓값',
    oneLiner: '같은 시간 축 위에 공정별 최솟값에서 최댓값까지 막대를 놓은 범위도', expression: ['최소와 최대 사이의 막대','양 끝 눈금'],
    dataShape: 'rows: [공정명, 최소 소요 시간, 최대 소요 시간] 배열', useWhen: '공정마다 걸리는 시간의 범위와 겹침을 볼 때', avoid: '중앙값이나 사분위까지 비교하려면 상자 그림 사용',
    data: { rows: [['검수',8,22],['세척',12,30],['건조',25,48],['포장',10,20],['출하',18,36]] }
  }, {
    type: 'hive-plot', kind: '하이브 플롯', en: 'Hive plot', aliases: ['벌집 축 그림'], answer: '연결', draw: hive,
    title: '업무 유형과 처리 단계별 작업 연결', note: '점은 작업 하나이며 곡선은 함께 처리하는 두 작업을 연결',
    oneLiner: '작업 유형마다 축을 두고 같은 기준으로 점을 정렬해 유형 사이의 연결을 보이는 도해', expression: ['유형별 방사 축','단계별 반지름','축 사이 곡선'],
    dataShape: 'groups: 유형 세 개, nodes: [유형 번호, 단계] 배열, edges: [두 작업의 번호] 배열',
    useWhen: '노드의 유형과 순서가 정해져 있고 유형 간 연결을 비교할 때', avoid: '유형 구분 없이 개별 경로를 따라가려면 노드 연결도 사용',
    data: { groups: ['접수','심사','정산'], nodes: [[0,1],[0,2],[0,3],[0,4],[0,5],[1,1],[1,2],[1,3],[1,4],[1,5],[2,1],[2,2],[2,3],[2,4],[2,5]], edges: [[0,5],[0,11],[1,7],[1,12],[2,6],[2,13],[2,8],[3,9],[3,10],[4,8],[4,14],[5,12],[6,10],[7,13],[8,11],[9,14]] }
  }, {
    type: 'contour-map', kind: '등치선도', en: 'Contour map', aliases: ['등고선 지도','지형도'], answer: '공간', draw: contour,
    title: '두 봉우리 주변의 지형 높이', note: '가상 구역의 지표면 높이. 단위는 미터',
    oneLiner: '높이가 같은 지점을 닫힌 곡선으로 이어 지형의 높이와 경사를 나타낸 지도', expression: ['동일 높이 곡선','일정한 등고 간격'],
    dataShape: 'boundary: 가상 경계 SVG 경로, hills: [중심 가로, 중심 세로, 가로 반경, 세로 반경, 정상 높이] 배열, interval: 등고 간격',
    useWhen: '연속적인 지표면의 봉우리와 경사를 파악할 때', avoid: '구역별 집계값만 있으면 단계 구분도 사용',
    data: { boundary: 'M12 91 Q23 35 80 26 Q128 7 173 27 Q202 46 253 35 Q312 23 341 78 Q360 130 330 166 Q305 207 252 191 Q207 182 170 201 Q121 216 72 190 Q24 174 15 137 Z', hills: [[107,113,79,69,120],[259,119,68,55,80]], interval: 20 }
  }, {
    type: 'packet', kind: '패킷 도해', en: 'Packet diagram', aliases: ['패킷 구조도'], answer: '과정·구조', family: 'infographic', draw: packet,
    title: '측정 기록 패킷의 48비트 구조', note: '필드는 위 행 왼쪽부터 차례로 배치',
    oneLiner: '비트 위치에 맞춰 필드 경계를 표시한 고정 길이 패킷 도해', expression: ['비트 위치 눈금','필드 너비 비례'],
    dataShape: 'rows: 각 행을 이루는 [필드명, 비트 수]의 배열. 행마다 합계 16비트',
    useWhen: '필드의 순서와 길이를 비트 단위로 설명할 때', avoid: '송수신 시점과 메시지 순서가 중요하면 시퀀스 도해 사용',
    data: { rows: [[['버전',4],['종류',4],['자료 길이',8]],[['측정 번호',12],['상태',4]],[['측정값',16]]] }
  }, {
    type: 'business-model-canvas', kind: '비즈니스 모델 캔버스', en: 'Business model canvas', aliases: ['BMC','린 캔버스'], answer: '개념 비교', family: 'infographic', draw: canvas,
    title: '공구 대여점의 사업 모델', note: '공유 공구를 빌려주는 동네 대여점',
    oneLiner: '가치 제안을 중심으로 고객과 운영, 비용과 수익을 아홉 칸에 정리한 사업 모형', expression: ['가운데 가치 제안','운영과 고객 영역','하단 재무 영역'],
    dataShape: 'blocks: [열, 행, 열 너비, 행 높이, 구성 요소, 내용] 배열. 가로 다섯 칸, 세로 세 칸',
    useWhen: '사업의 고객 가치와 이를 뒷받침하는 운영 방식을 함께 검토할 때', avoid: '수익성의 월별 변화를 분석하려면 손익 추이 차트 사용',
    data: { blocks: [[0,0,1,2,'핵심 파트너','수리점'],[1,0,1,1,'핵심 활동','공구 정비'],[1,1,1,1,'핵심 자원','대여 공구'],[2,0,1,2,'가치 제안','단기 대여'],[3,0,1,1,'고객 관계','사용 상담'],[3,1,1,1,'채널','예약 앱'],[4,0,1,2,'고객 집단','동네 주민'],[0,2,2.5,0.9,'비용 구조','공구 매입비와 수리비'],[2.5,2,2.5,0.9,'수익원','일일 대여료와 정기 회비']] }
  }
];

for (const piece of pieces) {
  const { type, kind, en, aliases, answer, title, note, family = 'chart', draw,
    oneLiner, expression, dataShape, useWhen, avoid } = piece;
  const slug = 'base-' + type;
  const data = { kicker: kind, title, note: note + '. 예시 데이터', ...piece.data };
  const html = page({ slug, data, draw: `const render = () => (${renderChart})(D, ${draw}); render(); Piece.onResize(render);` });
  write(slug, html, {
    slug, type, kind, family, ko: title, en, aliases: [...aliases, en], oneLiner,
    answers: [answer], expression, dataShape, useWhen, avoid, motion: 'none', motionRef: [],
    origin: { type: 'original', from: 'SVG 기본형 직접 구현' }, license: 'MIT', credits: [], track: 'base', engine: 'svg'
  }, { preview: process.argv.includes('--preview') });
}
console.log(`OSS vocab3 ${pieces.length}`);
