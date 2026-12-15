#!/usr/bin/env node
// 도해 라이브러리(Mermaid, roughjs, dagre) 기본 표현 조각 생성기.
//   node scripts/oss/gen-diagram.mjs [--preview]
// 끝줄: OSS diagram <조각 수>
import { page, write } from './_shell.mjs';

const PREVIEW = process.argv.includes('--preview');

const CRED = {
  mermaid: { title: 'Mermaid 12.4.1', url: 'https://github.com/mermaid-js/mermaid', license: 'MIT' },
  rough: { title: 'roughjs 4.6.6', url: 'https://github.com/rough-stuff/rough', license: 'MIT' },
  dagre: { title: 'dagre 3.1.5', url: 'https://github.com/dagrejs/dagre', license: 'MIT' },
};
const LIBNAME = { mermaid: 'Mermaid', rough: 'roughjs', dagre: 'dagre' };

function meta(p) {
  return {
    slug: p.slug,
    family: 'infographic',
    kind: p.kind,
    ko: p.ko,
    en: p.en,
    oneLiner: p.oneLiner,
    answers: p.answers,
    expression: p.expression,
    dataShape: p.dataShape,
    useWhen: p.useWhen,
    avoid: p.avoid,
    motion: '없음',
    motionRef: [],
    origin: { type: 'original', from: `${LIBNAME[p.engine]} 기본 예제 꼴` },
    license: 'MIT',
    credits: [CRED[p.engine]],
    track: 'base',
    engine: p.engine === 'rough' ? 'roughjs' : p.engine,
  };
}

/* ---------------- Mermaid ---------------- */

const MERMAID_DRAW = String.raw`
  var css = document.createElement('style');
  css.textContent = '#chart{display:flex;align-items:center;justify-content:center}'
    + '#chart svg{display:block}'
    + '#chart svg *{filter:none!important}'
    + '#chart svg .edgeLabel,#chart svg .edgeLabel p,#chart svg .labelBkg,#chart svg .edgeLabel rect{background-color:var(--bg)!important;fill:var(--bg)!important}'
    + '#chart svg .edgeLabel span,#chart svg .edgeLabel text{color:var(--ink)!important;fill:var(--ink)!important}'
    + '#chart svg .face{fill:var(--bg)!important;stroke:var(--ink)!important}'
    + '#chart svg .journey-section,#chart svg .task{fill:color-mix(in srgb,var(--ink) 8%,var(--bg))!important}'
    + '#chart svg .legend circle,#chart svg circle.actor-0,#chart svg circle[class^="actor-"]{fill:var(--ink)!important;stroke:var(--ink)!important}'
    + '#chart svg .node rect,#chart svg .node polygon,#chart svg .node circle,#chart svg .node path{stroke:var(--ink)}'
    + '#chart svg [class*="section-edge"]{stroke:var(--ink)!important}'
    + '#chart svg .section-root circle,#chart svg .section-root rect,#chart svg .section-root path{fill:var(--bg)!important;stroke:var(--ink)!important;stroke-width:1.5px}'
    + '#chart svg .section-root text,#chart svg .section-root span,#chart svg .section-root .nodeLabel{fill:var(--ink)!important;color:var(--ink)!important}'
    + '#chart svg text.sankey-node-label, #chart svg .sankey text{fill:var(--ink)!important}';
  document.head.appendChild(css);
  var n = 0;
  function vars() {
    var bg = Piece.tok('--bg'), ink = Piece.tok('--ink'), muted = Piece.tok('--muted');
    var soft = Piece.mix('--ink', '--bg', 8), hair = Piece.mix('--ink', '--bg', 18), mid = Piece.mix('--ink', '--bg', 30);
    var r = Piece.ramp(9);
    var v = {
      darkMode: false, background: bg, fontFamily: Piece.font(), fontSize: '15px', useGradient: false, dropShadow: 'none',
      primaryColor: bg, primaryBorderColor: ink, primaryTextColor: ink,
      secondaryColor: soft, secondaryBorderColor: ink, secondaryTextColor: ink,
      tertiaryColor: bg, tertiaryBorderColor: muted, tertiaryTextColor: ink,
      lineColor: ink, textColor: ink, mainBkg: bg, secondBkg: soft, border1: ink, border2: muted, arrowheadColor: ink,
      nodeBkg: bg, nodeBorder: ink, nodeTextColor: ink, clusterBkg: bg, clusterBorder: hair, titleColor: ink,
      edgeLabelBackground: bg, labelBackground: bg, errorBkgColor: bg, errorTextColor: ink,
      noteBkgColor: bg, noteBorderColor: muted, noteTextColor: ink,
      actorBkg: bg, actorBorder: ink, actorTextColor: ink, actorLineColor: muted, signalColor: ink, signalTextColor: ink,
      labelBoxBkgColor: bg, labelBoxBorderColor: ink, labelTextColor: ink, loopTextColor: ink,
      activationBkgColor: soft, activationBorderColor: ink, sequenceNumberColor: bg,
      sectionBkgColor: soft, altSectionBkgColor: bg, sectionBkgColor2: soft, excludeBkgColor: soft,
      taskBkgColor: mid, taskBorderColor: ink, taskTextColor: ink, taskTextLightColor: ink, taskTextDarkColor: ink,
      taskTextOutsideColor: ink, taskTextClickableColor: ink,
      activeTaskBkgColor: mid, activeTaskBorderColor: ink, doneTaskBkgColor: hair, doneTaskBorderColor: ink,
      critBkgColor: mid, critBorderColor: ink, gridColor: hair, todayLineColor: muted,
      pieStrokeColor: bg, pieStrokeWidth: '2px', pieOuterStrokeColor: ink, pieOuterStrokeWidth: '1px',
      pieTitleTextColor: ink, pieSectionTextColor: bg, pieLegendTextColor: ink, pieSectionTextSize: '15px', pieLegendTextSize: '15px', pieOpacity: '1',
      quadrant1Fill: bg, quadrant2Fill: soft, quadrant3Fill: bg, quadrant4Fill: soft,
      quadrant1TextFill: ink, quadrant2TextFill: ink, quadrant3TextFill: ink, quadrant4TextFill: ink,
      quadrantPointFill: ink, quadrantPointTextFill: ink, quadrantXAxisTextFill: ink, quadrantYAxisTextFill: ink,
      quadrantInternalBorderStrokeFill: hair, quadrantExternalBorderStrokeFill: ink, quadrantTitleFill: ink,
      commitLabelColor: ink, commitLabelBackground: bg, commitLabelFontSize: '13px', tagLabelColor: ink, tagLabelBackground: bg, tagLabelBorder: ink, tagLabelFontSize: '13px',
      attributeBackgroundColorOdd: bg, attributeBackgroundColorEven: soft, classText: ink, relationColor: ink, relationLabelBackground: bg, relationLabelColor: ink,
      stateBkg: bg, stateLabelColor: ink, stateBorder: ink, compositeBackground: bg, compositeTitleBackground: soft, compositeBorder: ink,
      altBackground: soft, transitionColor: ink, transitionLabelColor: ink, specialStateColor: ink, innerEndBackground: ink,
      labelColor: ink, faceColor: bg, personBorder: ink, personBkg: bg,
      archEdgeColor: ink, archEdgeArrowColor: ink, archGroupBorderColor: hair,
      requirementBackground: bg, requirementBorderColor: ink, requirementTextColor: ink
    };
    for (var i = 0; i < 12; i++) {
      v['pie' + (i + 1)] = r[Math.min(i, 3)];
      v['cScale' + i] = i === 0 ? soft : bg; v['cScalePeer' + i] = ink; v['cScaleLabel' + i] = ink; v['cScaleInv' + i] = ink;
      v['surface' + i] = bg; v['surfacePeer' + i] = ink;
    }
    for (var j = 0; j < 8; j++) {
      v['git' + j] = r[Math.min(j * 2, 8)]; v['gitInv' + j] = bg; v['gitBranchLabel' + j] = j < 2 ? bg : ink;
      v['fillType' + j] = j % 2 ? bg : soft; v['actor' + j] = ink;
    }
    return { v: v, ramp: r, ink: ink, bg: bg, mid: mid };
  }
  function fit(el) {
    var svg = el.querySelector('svg'); if (!svg) return;
    var vb = (svg.getAttribute('viewBox') || '').split(/[ ,]+/).map(Number);
    svg.style.maxWidth = 'none'; svg.style.backgroundColor = 'transparent';
    svg.setAttribute('preserveAspectRatio', 'xMidYMid meet');
    var s = Piece.size();
    if (vb.length === 4 && vb[2] > 0 && vb[3] > 0) {
      var k = Math.min(s.w / vb[2], s.h / vb[3], D.maxScale || 1.5);
      svg.setAttribute('width', Math.floor(vb[2] * k)); svg.setAttribute('height', Math.floor(vb[3] * k));
    } else { svg.setAttribute('width', '100%'); svg.setAttribute('height', '100%'); }
  }
  async function draw() {
    var el = Piece.el(); var s = Piece.size();
    var c = vars();
    var code = (s.narrow && D.codeNarrow) || D.code;
    mermaid.initialize({
      startOnLoad: false, theme: 'base', securityLevel: 'strict', fontFamily: Piece.font(), themeVariables: c.v,
      flowchart: { htmlLabels: true, curve: 'basis', padding: 12 },
      sequence: { mirrorActors: false, showSequenceNumbers: false, actorMargin: 40 },
      gantt: { useWidth: Math.max(360, s.w), barHeight: 22, barGap: 6, topPadding: 40, leftPadding: 80, gridLineStartPadding: 30, fontSize: 13, sectionFontSize: 13, numberSectionStyles: 2, tickInterval: s.narrow ? '2week' : '1week', axisFormat: '%m/%d' },
      pie: { textPosition: 0.72 },
      quadrantChart: { chartWidth: 520, chartHeight: 440, pointLabelFontSize: 14, pointRadius: 6, quadrantLabelFontSize: 15, xAxisLabelFontSize: 14, yAxisLabelFontSize: 14, titleFontSize: 16 },
      sankey: { showValues: false, linkColor: c.mid, nodeAlignment: 'justify', width: 640, height: 360 },
      journey: { actorColours: [c.ink], sectionFills: [c.v.secondaryColor, c.bg], sectionColours: [c.ink] },
      timeline: { disableMulticolor: true },
      gitGraph: { showCommitLabel: true, rotateCommitLabel: false },
      block: { padding: 10 }
    });
    var id = 'mmd' + (++n);
    try {
      var out = await mermaid.render(id, code);
      el.innerHTML = out.svg;
      if (D.post === 'sankey') {
        el.querySelectorAll('.node rect, rect.node').forEach(function (r) { r.setAttribute('fill', c.ink); r.style.fill = c.ink; });
      }
      if (D.labels) {
        el.querySelectorAll('svg text').forEach(function (t) { var k = t.textContent.trim(); if (Object.prototype.hasOwnProperty.call(D.labels, k)) t.textContent = D.labels[k]; });
      }
      fit(el);
    } catch (e) { console.error(e && e.message ? e.message : e); }
  }
  draw();
  Piece.onResize(draw);
`;

const NOTE = '예시 데이터';
const MER = [
  {
    t: 'flowchart', kind: '흐름도(flowchart)', ko: 'Mermaid 순서도', en: 'Mermaid flowchart',
    one: 'Mermaid flowchart 문법으로 판단 마름모와 두 갈래가 있는 업무 순서를 그린 기본 순서도',
    answers: ['흐름', '과정·구조'], expr: ['도형 마디', '화살표 연결', '선 이름'],
    use: '판단 한두 개가 끼는 짧은 업무 순서를 글로 적어 두고 그대로 그릴 때', avoid: '마디가 15개를 넘을 때, 시간 길이가 중요할 때',
    kicker: '업무 흐름', title: '조건을 통과한 요청만 처리 단계로 넘어감',
    code: 'flowchart LR\n  A[요청 접수] --> B{조건 충족}\n  B -->|예| C[처리]\n  B -->|아니오| D[반려]\n  C --> E[결과 통지]\n  D --> E',
    codeNarrow: 'flowchart TD\n  A[요청 접수] --> B{조건 충족}\n  B -->|예| C[처리]\n  B -->|아니오| D[반려]\n  C --> E[결과 통지]\n  D --> E',
  },
  {
    t: 'sequence', kind: '시퀀스 다이어그램(여러 참여자)', ko: 'Mermaid 시퀀스 도해', en: 'Mermaid sequence diagram',
    one: '참여자 셋 사이에 오가는 요청과 응답을 위에서 아래 시간 순으로 적은 Mermaid 기본 시퀀스 도해',
    answers: ['흐름', '과정·구조'], expr: ['생명선', '화살표 연결', '선 이름'],
    use: '여러 참여자가 메시지를 주고받는 순서를 보일 때', avoid: '참여자가 6명을 넘거나 메시지가 20개를 넘을 때',
    kicker: '로그인 과정', title: '서버가 저장소를 거쳐 사용자에게 인증 결과를 돌려줌',
    code: 'sequenceDiagram\n  participant U as 사용자\n  participant S as 서버\n  participant B as 저장소\n  U->>S: 로그인 요청\n  S->>B: 계정 조회\n  B-->>S: 계정 정보\n  S-->>U: 인증 결과',
  },
  {
    t: 'state', kind: '상태도', ko: 'Mermaid 상태도', en: 'Mermaid state diagram',
    one: '시작점과 끝점 사이 상태 넷과 전이 이름을 둥근 상자와 화살표로 그린 Mermaid 기본 상태도',
    answers: ['흐름', '과정·구조'], expr: ['둥근 상자', '화살표 연결', '선 이름'],
    use: '대상이 어떤 사건으로 어떤 상태로 바뀌는지 보일 때', avoid: '상태가 10개를 넘거나 시간 길이가 중요할 때',
    kicker: '작업 상태', title: '실행 중인 작업은 멈췄다가 다시 이어질 수 있음',
    code: 'stateDiagram-v2\n  state "대기" as idle\n  state "실행" as run\n  state "일시 정지" as pause\n  state "완료" as done\n  [*] --> idle\n  idle --> run: 시작\n  run --> pause: 멈춤\n  pause --> run: 재개\n  run --> done: 끝남\n  done --> [*]',
  },
  {
    t: 'er', kind: '개체 관계도(ER)', ko: 'Mermaid 개체 관계도', en: 'Mermaid entity relationship diagram',
    one: '개체 넷의 속성 표와 까마귀발 표기 관계선을 그린 Mermaid 기본 개체 관계도',
    answers: ['관계', '과정·구조'], expr: ['속성 표', '까마귀발 표기', '선 이름'],
    use: '표 사이의 일대다 관계와 키를 보일 때', avoid: '개체가 8개를 넘거나 속성이 많을 때',
    kicker: '주문 자료 구조', title: '주문 한 건은 여러 품목 줄을 가짐',
    code: 'erDiagram\n  CUSTOMER["고객"] {\n    int id PK\n    string name\n  }\n  ORDER["주문"] {\n    int id PK\n    int customer_id FK\n  }\n  LINE["품목 줄"] {\n    int order_id FK\n    int qty\n  }\n  PRODUCT["상품"] {\n    int id PK\n    int price\n  }\n  CUSTOMER ||--o{ ORDER : "남김"\n  ORDER ||--|{ LINE : "포함"\n  PRODUCT ||--o{ LINE : "담김"',
  },
  {
    t: 'class', kind: '클래스 다이어그램', ko: 'Mermaid 클래스 다이어그램', en: 'Mermaid class diagram',
    one: '클래스 셋의 속성·메서드 칸과 연관·합성 관계선을 그린 Mermaid 기본 클래스 다이어그램',
    answers: ['관계', '위계', '과정·구조'], expr: ['칸 나눈 상자', '관계 표기', '다중도'],
    use: '객체의 속성과 서로의 관계를 함께 보일 때', avoid: '클래스가 8개를 넘을 때, 실행 순서를 보일 때',
    kicker: '주문 모형', title: '고객이 주문을 남기고 주문은 품목을 품음',
    code: 'classDiagram\n  class Customer["고객"] {\n    +이름 string\n    +주문하기()\n  }\n  class Order["주문"] {\n    +번호 int\n    +합계() int\n  }\n  class Item["품목"] {\n    +이름 string\n    +가격 int\n  }\n  Customer "1" --> "*" Order : 남김\n  Order "1" *-- "*" Item : 포함',
  },
  {
    t: 'gantt', kind: '간트', ko: 'Mermaid 간트', en: 'Mermaid Gantt chart',
    one: '구획 셋에 나눈 작업 막대를 날짜 축 위에 앞뒤 의존으로 이어 놓은 Mermaid 기본 간트',
    answers: ['일정', '과정·구조'], expr: ['구간 막대', '구획 띠', '날짜 축'],
    use: '작업 기간과 앞뒤 순서를 한 장에 보일 때', avoid: '작업이 15개를 넘거나 기간이 1년을 넘을 때',
    kicker: '제작 일정', title: '기획에서 배포까지 다섯 작업이 이어짐',
    code: 'gantt\n  dateFormat YYYY-MM-DD\n  axisFormat %m/%d\n  todayMarker off\n  section 기획\n  요구 정리 :a1, 2026-01-05, 5d\n  설계 :a2, after a1, 6d\n  section 제작\n  화면 구현 :b1, after a2, 8d\n  시험 :b2, after b1, 4d\n  section 공개\n  배포 :c1, after b2, 2d',
    maxScale: 1,
  },
  {
    t: 'mindmap', kind: '마인드맵', ko: 'Mermaid 마인드맵', en: 'Mermaid mindmap',
    one: '가운데 주제에서 갈래 셋과 잎 여섯이 뻗는 Mermaid 기본 마인드맵',
    answers: ['위계', '과정·구조'], expr: ['방사 가지', '둥근 마디'],
    use: '한 주제의 하위 갈래를 한눈에 펼칠 때', avoid: '잎이 20개를 넘거나 갈래 사이 연결이 중요할 때',
    kicker: '업무 자동화', title: '자동화 범위는 수집, 처리, 보고 세 갈래로 나뉨',
    code: 'mindmap\n  root((업무 자동화))\n    수집\n      메일\n      양식\n    처리\n      분류\n      요약\n    보고\n      주간 표\n      알림',
  },
  {
    t: 'quadrant', kind: '2x2 매트릭스', ko: 'Mermaid 사분면 도해', en: 'Mermaid quadrant chart',
    one: '노력과 효과 두 축으로 나눈 네 칸에 과제 점을 찍은 Mermaid 기본 사분면 도해',
    answers: ['비교', '분포', '개념 비교'], expr: ['네 칸', '점 이름', '축 양끝 이름'],
    use: '항목을 두 기준으로 네 무리로 가를 때', avoid: '점이 15개를 넘거나 정확한 수치를 읽어야 할 때',
    kicker: '과제 우선순위', title: '노력이 적고 효과가 큰 과제부터 함',
    code: 'quadrantChart\n  x-axis 적은 노력 --> 많은 노력\n  y-axis 작은 효과 --> 큰 효과\n  quadrant-1 큰 과제\n  quadrant-2 먼저 할 일\n  quadrant-3 미룰 일\n  quadrant-4 뺄 일\n  자동 분류: [0.25, 0.80]\n  보고서 틀: [0.35, 0.62]\n  새 화면: [0.78, 0.72]\n  옛 기능 정리: [0.70, 0.25]\n  알림 문구: [0.20, 0.30]',
  },
  {
    t: 'timeline', kind: '연표', ko: 'Mermaid 타임라인', en: 'Mermaid timeline',
    one: '연도 넷 아래에 그해 일을 상자로 단 Mermaid 기본 타임라인',
    answers: ['추이', '일정'], expr: ['시점 상자', '가로 시간 줄'],
    use: '몇 해에 걸친 주요 사건을 차례로 보일 때', avoid: '기간 길이가 중요하거나 시점이 8개를 넘을 때',
    kicker: '도입 경과', title: '시범 운영 세 해 만에 외부 공개에 이름',
    code: 'timeline\n  2023 : 시범 운영\n  2024 : 부서 확대\n  2025 : 전사 도입\n  2026 : 외부 공개',
  },
  {
    t: 'journey', kind: '사용자 여정도', ko: 'Mermaid 사용자 여정', en: 'Mermaid user journey',
    one: '구획 셋의 과업마다 만족 점수를 얼굴 높이로 찍은 Mermaid 기본 사용자 여정도',
    answers: ['흐름', '과정·구조'], expr: ['구획 띠', '점수 얼굴', '과업 상자'],
    use: '사용 단계별 만족이 오르내리는 곳을 보일 때', avoid: '정확한 점수 비교가 결론일 때',
    kicker: '가입 경험', title: '양식 입력에서 만족이 가장 낮음',
    code: 'journey\n  section 찾기\n    검색 결과 보기: 3: 고객\n  section 가입\n    양식 입력: 1: 고객\n    메일 인증: 3: 고객\n  section 사용\n    첫 작업 완료: 5: 고객',
  },
  {
    t: 'gitgraph', kind: 'git 그래프(줄기 레일)', ko: 'Mermaid 깃 그래프', en: 'Mermaid git graph',
    one: '주 줄기에서 갈라진 기능 갈래가 커밋 둘 뒤 다시 합쳐지는 Mermaid 기본 깃 그래프',
    answers: ['흐름', '일정'], expr: ['줄기 레일', '커밋 점', '합침 선'],
    use: '갈래를 나눠 작업하고 합치는 순서를 보일 때', avoid: '갈래가 5개를 넘을 때',
    kicker: '변경 이력', title: '기능 갈래는 시험을 마친 뒤 주 줄기로 합쳐짐',
    code: 'gitGraph\n  commit id: "시작"\n  branch feature\n  commit id: "화면"\n  commit id: "시험"\n  checkout main\n  commit id: "수정"\n  merge feature id: "합침"\n  commit id: "배포"',
  },
  {
    t: 'kanban', kind: '칸반', ko: 'Mermaid 칸반', en: 'Mermaid kanban board',
    one: '할 일, 진행 중, 완료 세 열에 작업 카드를 놓은 Mermaid 기본 칸반',
    answers: ['과정·구조'], expr: ['열 상자', '카드'],
    use: '작업이 지금 어느 단계에 있는지 나눠 보일 때', avoid: '카드가 15장을 넘을 때',
    kicker: '이번 주 작업', title: '진행 중인 작업은 하나뿐임',
    code: 'kanban\n  todo[할 일]\n    t1[요구 정리]\n    t2[화면 초안]\n  doing[진행 중]\n    t3[로그인 구현]\n  done[완료]\n    t4[저장소 설정]\n    t5[도메인 연결]',
  },
  {
    t: 'pie', kind: '파이', ko: 'Mermaid 파이', en: 'Mermaid pie chart',
    one: '네 조각 비율을 백분율과 범례로 보인 Mermaid 기본 파이',
    answers: ['구성'], expr: ['조각 비율', '범례'],
    use: '네 몫 안팎의 구성비를 보일 때', avoid: '조각이 6개를 넘거나 비슷한 크기를 비교할 때',
    kicker: '유입 경로', title: '방문의 절반 가까이가 검색에서 옴',
    code: 'pie\n  "검색" : 42\n  "추천" : 28\n  "광고" : 18\n  "기타" : 12',
  },
  {
    t: 'sankey', kind: '생키', ko: 'Mermaid 생키', en: 'Mermaid sankey diagram',
    one: '방문에서 가입과 결제로 갈라지는 양을 띠 굵기로 그린 Mermaid 기본 생키',
    answers: ['흐름', '구성'], expr: ['띠 굵기', '마디 막대'],
    use: '한 양이 여러 갈래로 나뉘어 흘러가는 크기를 보일 때', avoid: '마디가 12개를 넘거나 되돌아가는 흐름이 있을 때',
    kicker: '가입 전환', title: '방문 1000명 가운데 120명이 결제에 이름',
    code: 'sankey-beta\nvisit,signup,400\nvisit,leave,600\nsignup,pay,120\nsignup,free,280',
    labels: { visit: '방문', signup: '가입', leave: '이탈', pay: '결제', free: '무료 사용' },
    post: 'sankey',
  },
  {
    t: 'block', kind: '구조도(블록·아키텍처·C4)', ko: 'Mermaid 블록 도해', en: 'Mermaid block diagram',
    one: '세 줄 격자에 화면, 서버, 대기열, 작업기, 저장소 상자를 놓고 화살표로 이은 Mermaid 기본 블록 도해',
    answers: ['과정·구조', '연결'], expr: ['격자 상자', '화살표 연결'],
    use: '시스템 구성 요소의 층과 연결을 단순하게 보일 때', avoid: '구성 요소가 12개를 넘을 때',
    kicker: '서비스 구성', title: '요청은 대기열을 거쳐 작업기에서 처리됨',
    code: 'block-beta\n  columns 3\n  ui["화면"]:3\n  space:3\n  api["서버"] q["대기열"] w["작업기"]\n  space:3\n  db["저장소"]:3\n  ui --> api\n  api --> q\n  q --> w\n  w --> db',
  },
];

/* ---------------- roughjs ---------------- */

const ROUGH_COMMON = String.raw`
  var NS = 'http://www.w3.org/2000/svg';
  function txt(svg, x, y, s, o) { var t = document.createElementNS(NS, 'text'); t.setAttribute('x', x); t.setAttribute('y', y); t.setAttribute('font-family', Piece.font()); t.setAttribute('font-size', o.size || 13); t.setAttribute('fill', o.fill); t.setAttribute('text-anchor', o.anchor || 'middle'); if (o.weight) t.setAttribute('font-weight', o.weight); t.textContent = s; svg.appendChild(t); return t; }
  function base() { var el = Piece.el(); el.innerHTML = ''; var s = Piece.size(); var svg = document.createElementNS(NS, 'svg'); svg.setAttribute('width', s.w); svg.setAttribute('height', s.h); svg.setAttribute('viewBox', '0 0 ' + s.w + ' ' + s.h); el.appendChild(svg); return { svg: svg, s: s, rc: rough.svg(svg) }; }
`;

const ROUGH_BAR_DRAW = ROUGH_COMMON + String.raw`
  function draw() {
    var b = base(), svg = b.svg, s = b.s, rc = b.rc;
    var ink = Piece.tok('--ink'), muted = Piece.tok('--muted'), hair = Piece.mix('--ink', '--bg', 18), c = Piece.ramp(1)[0];
    var m = { l: 44, r: 10, t: 24, b: 30 };
    var W = s.w - m.l - m.r, H = s.h - m.t - m.b;
    var max = D.max, nt = s.narrow ? 2 : 4;
    for (var i = 0; i <= nt; i++) {
      var v = max * i / nt, y = m.t + H - H * v / max;
      svg.appendChild(rc.line(m.l, y, m.l + W, y, { seed: D.seed + 100 + i, roughness: 0.6, stroke: hair, strokeWidth: 1 }));
      txt(svg, m.l - 8, y + 4, String(v), { fill: muted, anchor: 'end', size: 12 });
    }
    var n = D.rows.length, band = W / n, bw = Math.min(band * 0.62, 90);
    D.rows.forEach(function (r, i) {
      var x = m.l + band * i + (band - bw) / 2, h = H * r.value / max, y = m.t + H - h;
      svg.appendChild(rc.rectangle(x, y, bw, h, { seed: D.seed + i, roughness: 1.3, stroke: c, strokeWidth: 1.4, fill: c, fillStyle: 'hachure', hachureGap: s.narrow ? 5 : 7, fillWeight: 1.3 }));
      txt(svg, x + bw / 2, y - 7, String(r.value), { fill: ink, size: 13 });
      txt(svg, x + bw / 2, m.t + H + 20, r.label, { fill: ink, size: 13 });
    });
    svg.appendChild(rc.line(m.l, m.t + H, m.l + W, m.t + H, { seed: D.seed + 200, roughness: 0.8, stroke: ink, strokeWidth: 1.4 }));
  }
  draw();
  Piece.onResize(draw);
`;

const ROUGH_FLOW_DRAW = ROUGH_COMMON + String.raw`
  function draw() {
    var b = base(), svg = b.svg, s = b.s, rc = b.rc;
    var ink = Piece.tok('--ink');
    var n = D.steps.length, vert = s.narrow;
    var gap = vert ? 18 : 36, bw, bh, xs = [], ys = [];
    if (!vert) {
      bw = Math.min(170, (s.w - gap * (n - 1) - 8) / n); bh = Math.min(96, s.h * 0.4);
      for (var i = 0; i < n; i++) { xs.push(4 + (s.w - 8 - (bw * n + gap * (n - 1))) / 2 + i * (bw + gap)); ys.push((s.h - bh) / 2); }
    } else {
      bw = Math.min(220, s.w - 16); bh = Math.min(52, (s.h - gap * (n - 1) - 8) / n);
      for (var j = 0; j < n; j++) { xs.push((s.w - bw) / 2); ys.push(4 + (s.h - 8 - (bh * n + gap * (n - 1))) / 2 + j * (bh + gap)); }
    }
    D.steps.forEach(function (st, i) {
      svg.appendChild(rc.rectangle(xs[i], ys[i], bw, bh, { seed: D.seed + i, roughness: 1.2, stroke: ink, strokeWidth: 1.5 }));
      if (vert) {
        txt(svg, xs[i] + bw / 2, ys[i] + bh / 2 + 5, (i + 1) + '. ' + st, { fill: ink, size: 14 });
      } else {
        txt(svg, xs[i] + bw / 2, ys[i] + bh / 2 - 6, String(i + 1), { fill: ink, size: 13 });
        txt(svg, xs[i] + bw / 2, ys[i] + bh / 2 + 16, st, { fill: ink, size: 15 });
      }
      if (i < n - 1) {
        var x1, y1, x2, y2;
        if (vert) { x1 = x2 = xs[i] + bw / 2; y1 = ys[i] + bh + 3; y2 = ys[i + 1] - 3; }
        else { y1 = y2 = ys[i] + bh / 2; x1 = xs[i] + bw + 4; x2 = xs[i + 1] - 4; }
        var o = { seed: D.seed + 50 + i, roughness: 0.9, stroke: ink, strokeWidth: 1.4 };
        svg.appendChild(rc.line(x1, y1, x2, y2, o));
        var hs = 7;
        if (vert) svg.appendChild(rc.linearPath([[x2 - hs, y2 - hs], [x2, y2], [x2 + hs, y2 - hs]], o));
        else svg.appendChild(rc.linearPath([[x2 - hs, y2 - hs], [x2, y2], [x2 - hs, y2 + hs]], o));
      }
    });
  }
  draw();
  Piece.onResize(draw);
`;

/* ---------------- dagre ---------------- */

const DAGRE_DRAW = String.raw`
  var NS = 'http://www.w3.org/2000/svg';
  var cv = document.createElement('canvas').getContext('2d');
  function mk(tag, at, parent) { var e = document.createElementNS(NS, tag); for (var k in at) e.setAttribute(k, at[k]); if (parent) parent.appendChild(e); return e; }
  function draw() {
    var el = Piece.el(); el.innerHTML = ''; var s = Piece.size();
    var ink = Piece.tok('--ink'), bg = Piece.tok('--bg'), muted = Piece.tok('--muted');
    var font = Piece.font(), fs = 14;
    cv.font = fs + 'px ' + font;
    var g = new dagre.graphlib.Graph();
    g.setGraph({ rankdir: s.narrow ? 'TB' : 'LR', nodesep: s.narrow ? 16 : 26, ranksep: s.narrow ? 26 : 46, edgesep: 12, marginx: 8, marginy: 8 });
    g.setDefaultEdgeLabel(function () { return {}; });
    D.nodes.forEach(function (nd) { g.setNode(nd.id, { label: nd.label, width: Math.ceil(cv.measureText(nd.label).width) + 28, height: 38 }); });
    D.edges.forEach(function (e) { var lw = e.label ? Math.ceil(cv.measureText(e.label).width) + 10 : 0; g.setEdge(e.from, e.to, { label: e.label || '', width: lw, height: e.label ? 20 : 0, labelpos: 'c' }); });
    dagre.layout(g);
    var gw = g.graph().width, gh = g.graph().height;
    var k = Math.min(s.w / gw, s.h / gh, 1.5);
    var svg = mk('svg', { width: Math.floor(gw * k), height: Math.floor(gh * k), viewBox: '0 0 ' + gw + ' ' + gh, 'font-family': font }, el);
    el.style.display = 'flex'; el.style.alignItems = 'center'; el.style.justifyContent = 'center';
    var defs = mk('defs', {}, svg), mkr = mk('marker', { id: 'dg-arrow', viewBox: '0 0 10 10', refX: 9, refY: 5, markerWidth: 7, markerHeight: 7, orient: 'auto-start-reverse' }, defs);
    mk('path', { d: 'M0,0 L10,5 L0,10 z', fill: ink }, mkr);
    g.edges().forEach(function (e) {
      var ed = g.edge(e), p = ed.points;
      var d = 'M' + p.map(function (q) { return q.x.toFixed(1) + ',' + q.y.toFixed(1); }).join(' L');
      mk('path', { d: d, fill: 'none', stroke: ink, 'stroke-width': 1.4, 'marker-end': 'url(#dg-arrow)' }, svg);
      if (ed.label) {
        mk('rect', { x: ed.x - ed.width / 2, y: ed.y - 10, width: ed.width, height: 20, fill: bg }, svg);
        var t = mk('text', { x: ed.x, y: ed.y + 5, 'text-anchor': 'middle', 'font-size': 13, fill: muted }, svg); t.textContent = ed.label;
      }
    });
    g.nodes().forEach(function (id) {
      var nd = g.node(id);
      mk('rect', { x: nd.x - nd.width / 2, y: nd.y - nd.height / 2, width: nd.width, height: nd.height, rx: 4, fill: bg, stroke: ink, 'stroke-width': 1.4 }, svg);
      var t = mk('text', { x: nd.x, y: nd.y + 5, 'text-anchor': 'middle', 'font-size': fs, fill: ink }, svg); t.textContent = nd.label;
    });
  }
  draw();
  Piece.onResize(draw);
`;

/* ---------------- 조각 목록 ---------------- */

const pieces = [];

for (const m of MER) {
  const data = { kicker: m.kicker, title: m.title, note: `Mermaid ${m.ko.replace('Mermaid ', '')} 기본 문법. ${NOTE}`, code: m.code };
  if (m.codeNarrow) data.codeNarrow = m.codeNarrow;
  if (m.post) data.post = m.post;
  if (m.labels) data.labels = m.labels;
  if (m.maxScale) data.maxScale = m.maxScale;
  pieces.push({
    slug: `oss-mermaid-${m.t}`, engine: 'mermaid', libs: ['mermaid.min.js'], draw: MERMAID_DRAW, data,
    kind: m.kind, ko: m.ko, en: m.en, oneLiner: m.one, answers: m.answers, expression: m.expr,
    dataShape: '{kicker, title, note, code: Mermaid 원문, labels: 그린 뒤 글자를 바꿀 이름 표(선택, 생키 문법이 한글을 못 읽어 씀), codeNarrow: 좁은 판(520px 미만)용 원문(선택), maxScale: 확대 상한(기본 1.5)}',
    useWhen: m.use, avoid: m.avoid,
  });
}

pieces.push({
  slug: 'oss-rough-bar', engine: 'rough', libs: ['rough.js'], draw: ROUGH_BAR_DRAW,
  data: {
    kicker: '분기 문의 수', title: '문의는 3분기에 가장 많음', note: `roughjs 손그림 막대. ${NOTE}`, seed: 7, max: 400,
    rows: [{ label: '1분기', value: 180 }, { label: '2분기', value: 240 }, { label: '3분기', value: 320 }, { label: '4분기', value: 260 }],
  },
  kind: '막대', ko: 'roughjs 손그림 막대', en: 'roughjs hand-drawn bar chart',
  oneLiner: 'roughjs 로 막대를 빗금 채운 손그림 선으로 그린 기본 세로 막대. 난수 씨앗을 고정해 늘 같은 선이 나옴',
  answers: ['비교'], expression: ['손그림 선', '빗금 채움', '직접 라벨'],
  dataShape: '{kicker, title, note, seed: 정수, max: 축 최댓값, rows: [{label, value}]} 2-8행',
  useWhen: '정확한 수치보다 대략의 크기 차이를 가볍게 보일 때, 초안이라는 느낌을 줄 때', avoid: '작은 차이를 정확히 읽어야 할 때, 항목이 8개를 넘을 때',
});

pieces.push({
  slug: 'oss-rough-flow', engine: 'rough', libs: ['rough.js'], draw: ROUGH_FLOW_DRAW,
  data: { kicker: '글 쓰는 순서', title: '초안은 네 단계를 거쳐 공개됨', note: `roughjs 손그림 상자 흐름. ${NOTE}`, seed: 11, steps: ['자료 모음', '초안 작성', '검토', '공개'] },
  kind: '과정 흐름도', ko: 'roughjs 손그림 순서 상자', en: 'roughjs hand-drawn step boxes',
  oneLiner: '단계 상자를 손그림 선으로 그리고 손그림 화살표로 이은 roughjs 기본 순서 흐름. 좁은 판에서는 세로로 쌓음',
  answers: ['흐름', '과정·구조'], expression: ['손그림 선', '번호 상자', '화살표 연결'],
  dataShape: '{kicker, title, note, seed: 정수, steps: [단계 이름]} 3-5단계, 이름은 8자 안팎',
  useWhen: '갈림 없는 짧은 단계 순서를 가볍게 보일 때', avoid: '갈림이나 되돌아감이 있을 때, 단계가 5개를 넘을 때',
});

pieces.push({
  slug: 'oss-dagre-flow', engine: 'dagre', libs: ['dagre.min.js'], draw: DAGRE_DRAW,
  data: {
    kicker: '자료 처리 경로', title: '수집한 자료는 검증을 거쳐 두 곳으로 나감', note: `dagre 자동 배치. ${NOTE}`,
    nodes: [
      { id: 'a', label: '수집' }, { id: 'b', label: '정리' }, { id: 'c', label: '검증' },
      { id: 'd', label: '보고서' }, { id: 'e', label: '알림' }, { id: 'f', label: '재수집' },
    ],
    edges: [
      { from: 'a', to: 'b' }, { from: 'b', to: 'c' }, { from: 'c', to: 'd', label: '통과' },
      { from: 'c', to: 'e', label: '통과' }, { from: 'c', to: 'f', label: '실패' }, { from: 'f', to: 'b' },
    ],
  },
  kind: '흐름도(flowchart)', ko: 'dagre 자동 배치 흐름도', en: 'dagre auto-layout flow graph',
  oneLiner: '노드와 간선 목록만 주면 dagre 가 층과 위치를 정하고 상자와 화살표를 SVG 로 그리는 기본 흐름도. 좁은 판에서는 위에서 아래로 배치',
  answers: ['흐름', '연결', '과정·구조'], expression: ['자동 배치', '화살표 연결', '선 이름'],
  dataShape: '{kicker, title, note, nodes: [{id, label}], edges: [{from, to, label?}]} 노드 3-12개',
  useWhen: '좌표 없이 연결 목록만 있는 흐름을 그릴 때', avoid: '노드가 15개를 넘거나 위치에 뜻이 있을 때',
});

for (const p of pieces) {
  const html = page({ slug: p.slug, data: p.data, libs: p.libs, draw: p.draw });
  write(p.slug, html, meta(p), { preview: PREVIEW });
}
console.log(`OSS diagram ${pieces.length}`);
