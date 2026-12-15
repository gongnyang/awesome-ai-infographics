# 배치 · Layouts

색인에서 `scripts/build-docs.mjs`로 만든 문서다. 손으로 고치지 않는다.

배치는 16:9 한 장(1280x720) 안에서 조각을 어디에 얼마나 크게 놓는지 정한 틀이다. 주인공 칸은 한 장에 1개이고, 비율은 가로:세로다. 배치 35개.

| 배치 | 이름 | 주인공 칸 | 고를 때 |
|---|---|---|---|
| [`agenda-tracker`](#agenda-tracker) | 덱 지도와 오늘의 질문 | map | 덱 앞에서 오늘 답할 질문과 순서를 함께 보이거나, 구간이 바뀔 때 지금 어디쯤인지 다시 짚을 때 고름. |
| [`big-number-with-proof`](#big-number-with-proof) | 큰 숫자와 근거 | number | 한 장의 결론이 숫자 하나이고 그 숫자가 어디서 나왔는지 같이 보일 때 고름. |
| [`closing-ask`](#closing-ask) | 맺음 요청 1문장과 숫자·기한, 다음 단계 | ask | 덱 마지막 장에서 무엇을 언제까지 얼마로 승인해 달라는지 한 문장으로 말하고, 승인 뒤 일정을 같이 보일 때 고름. |
| [`cover-title-visual`](#cover-title-visual) | 표지 결론 문장과 판 끝 그림 | visual | 덱 첫 장에서 결론 문장을 크게 걸고 그 결론이 나온 숫자 그림 하나를 같이 보일 때 고름. |
| [`dash-filter-table-chart`](#dash-filter-table-chart) | 대시보드 거르기, 표, 조각 | table | 읽는 사람이 조건을 바꿔 개별 행까지 따라가 확인하는 상세 탭에서 고름. |
| [`dash-kpi-main-side`](#dash-kpi-main-side) | 대시보드 숫자 띠와 주인공, 옆 보조 | hero | 대시보드 요약 화면에서 핵심 지표 띠와 주된 차트 하나, 곁들일 분포나 순위 둘을 한 화면에 둘 때 고름. |
| [`dash-kpi-rail-left`](#dash-kpi-rail-left) | 대시보드 왼쪽 세로 지표 띠 | hero | 인사·회원·고객처럼 현황 지표 5개 안팎을 늘 옆에 두고, 가운데에서 한 항목의 상세와 추이, 오른쪽에서 원인과 유입 단계를 같이 볼 때 고름. |
| [`dash-kpi-three-cols-table`](#dash-kpi-three-cols-table) | 대시보드 지표 띠, 상세 3열, 아래 표 | col-3 | 영업·판매·지원·재무처럼 지표 띠로 현황을 먼저 보이고, 추이·단계·순위 세 갈래 상세와 항목별 표까지 한 화면에서 따라 내려가게 할 때 고름. |
| [`dash-map-focus`](#dash-map-focus) | 대시보드 지도 중심 | map | 충전·배송·매장처럼 시도별 값이 결론이고, 한 시도가 규모와 증가 모두에서 앞선다는 식으로 지도, 순위, 추이를 한 화면에 묶을 때 고름. 주인공은 지도. |
| [`dash-metric-columns`](#dash-metric-columns) | 대시보드 지표별 세로 열 | rank-2 | 마케팅·채널·배달처럼 같은 무게의 지표 3개를 같은 순서(숫자, 추이, 분해)로 나란히 읽혀 지표 사이를 가로로 견줄 때 고름. 주인공은 결론이 걸린 열의 분해 칸 1곳. |
| [`dash-scorecard-rows`](#dash-scorecard-rows) | 대시보드 영역별 성적표 줄 | bottom-1 | 운영·생산·물류처럼 영역마다 같은 지표 묶음을 주간 성적표로 보이고, 목표를 넘긴 한 줄의 원인을 아래에서 바로 풀 때 고름. |
| [`dash-small-multiples`](#dash-small-multiples) | 대시보드 같은 눈금 작은 그림 9칸 |  | 지점·제품·부문 6-9곳을 같은 그림과 같은 눈금으로 반복해 한 곳만 꼴이 다르다는 것이 결론일 때 고름. 주인공은 다른 꼴을 보인 1칸만, 칸마다 max를 같은 값으로 넘겨 눈금을 맞춤. |
| [`dash-table-first`](#dash-table-first) | 대시보드 표 우선 판 | table | 호텔·매장·상품처럼 항목 6-10개를 한 표로 훑고, 표에서 목표를 벗어난 한 줄을 골라 그 줄의 추이와 원인을 옆에서 바로 볼 때 고름. 주인공은 표. |
| [`dash-target-subunits`](#dash-target-subunits) | 대시보드 목표 대비 전체 + 하위 단위 줄 |  | 발전소·부서·지점 4곳의 연 계획 대비 진척을 보이고, 전체 모자란 양이 어느 한 곳에 몰렸다는 것이 결론일 때 고름. 하위 칸은 모두 같은 조각, 주인공은 모자란 양이 가장 큰 1칸. |
| [`dash-timeline-detail`](#dash-timeline-detail) | 대시보드 추이와 구간 상세 | hero | 시간 흐름에서 한 구간을 골라 그 구간의 원인이나 구성을 아래로 풀어 보일 때 고름. |
| [`dash-two-by-two-lead`](#dash-two-by-two-lead) | 대시보드 큰 칸 있는 2x2 | hero | 지표 넷을 한 화면에 두되 먼저 읽을 지표가 정해진 대시보드에서 고름. |
| [`exec-summary`](#exec-summary) | 결론 1문장과 근거 3줄 | proof-2 | 보고 첫머리에서 결론 1문장과 그 근거 3개를 한 장에 보이고, 근거마다 숫자 그림으로 바로 확인시키려 할 때 고름. |
| [`full-bleed-one`](#full-bleed-one) | 조각 하나 전면 | hero | 한 장이 그림 하나로 결론을 다 말하고 덧붙일 글이 없을 때 고름. |
| [`grid-four-equal`](#grid-four-equal) | 같은 크기 4칸 격자, 1칸 강조 | cell-1 | 같은 기준으로 잰 4개(사유, 부문, 사례)를 같은 조각·같은 눈금으로 나란히 보이고 그중 1칸이 결론일 때 고름. 강조 칸은 데이터의 focus 하나로 정하고 칸 순서는 바꾸지 않음. |
| [`hero-left-note-right`](#hero-left-note-right) | 왼쪽 주인공 오른쪽 글 | hero | 그림을 먼저 보이고 읽는 법을 옆 칸에서 짚어 줄 때 고름. |
| [`hero-left-stack-right`](#hero-left-stack-right) | 왼쪽 주인공, 오른쪽 글과 보조 | hero | 구조 하나를 크게 보이면서 그 구조의 정의 한 문장과 그것이 놓인 자리나 다음 순서를 옆에서 같이 짚을 때 고름. |
| [`hero-top-support-note`](#hero-top-support-note) | 위 주인공, 아래 보조와 글 | hero | 가로로 긴 과정을 먼저 보이고 그 안 한 지점의 양과 기준을 아래에서 함께 풀 때 고름. |
| [`hero-top-three-below`](#hero-top-three-below) | 위 주인공 아래 보조 셋 | hero | 전체 그림 하나와 그것을 세 갈래로 쪼갠 사례나 구성 요소를 한 장에 보일 때 고름. |
| [`kpi-row-hero-below`](#kpi-row-hero-below) | 숫자 띠 아래 주인공 | hero | 요약 숫자 몇 개를 먼저 보이고 그중 하나의 추이나 구성을 크게 풀 때 고름. |
| [`note-left-hero-right`](#note-left-hero-right) | 왼쪽 글 오른쪽 주인공 | hero | 결론을 먼저 알아야 그림을 제대로 읽는 주장형 장에서 고름. |
| [`question-band-pair`](#question-band-pair) | 장면 둘과 질문 띠 | hero | 강의 첫머리에서 이상해 보이는 현상 두 장면을 먼저 보이고 그 현상이 남기는 질문 하나로 수업을 열 때 고름. |
| [`quote-attribution`](#quote-attribution) | 인용문과 받치는 숫자 | quote | 고객·현장 한 사람의 말로 문제를 체감시키고, 그 말이 한 사람의 의견이 아니라 숫자로 큰 몫임을 같은 장에서 보일 때 고름. |
| [`section-tracker`](#section-tracker) | 구간 표지와 진행 띠 | section | 덱이 3-6구간으로 나뉘고 구간이 바뀌는 자리에서 지금 위치, 이 구간이 답할 질문, 그 답을 낼 그림을 한 장에 먼저 보일 때 고름. 덱 첫머리 질문 장은 agenda-tracker. |
| [`statement-beside-figure`](#statement-beside-figure) | 왼쪽 큰 문장 오른쪽 그림 | figure | 덱 표지나 장 첫머리에서 결론 문장 하나를 크게 걸고 그 말이 무엇에서 나왔는지 그림 하나로 바로 보일 때 고름. |
| [`statement-only`](#statement-only) | 큰 문장 한 장과 근거 띠 | statement | 한 장에 주장 1개만 남기고 그 주장을 숫자 1개로 바로 받칠 때 고름. 그림을 크게 읽혀야 하면 statement-over-figure, 숫자가 주인공이면 big-number-with-proof. |
| [`statement-over-figure`](#statement-over-figure) | 큰 문장 아래 판 끝까지 그림 | figure | 객석이 멀리서 보는 키노트에서 문장 하나가 장의 결론이고 근거 그림 하나를 포스터처럼 크게 붙일 때 고름. |
| [`steps-strip`](#steps-strip) | 단계 띠 | step-2 | 과정을 순서대로 보이면서 그중 한 단계를 짚어 설명할 때 고르고, 단계 수는 3-5칸으로 열과 칸을 함께 더하고 뺌. |
| [`table-one-wide`](#table-one-wide) | 넓은 표 1장과 읽는 법 | table | 지표 여러 개나 대상 여러 개를 같은 기준으로 한 번에 훑게 하고, 표 읽는 법을 한 줄로 짚어 줄 때 고름. |
| [`three-compare`](#three-compare) | 같은 무게 3단 비교, 권하는 단 강조 | col-1 | 대안 3개를 같은 기준과 같은 눈금으로 나란히 보이고 그중 1개를 권할 때 고름. 권하는 단은 pick 판(--pick: 1-3)이 3줄을 걸쳐 덮음. |
| [`two-compare`](#two-compare) | 둘 나란히 비교 | side-b | 같은 척도의 두 상태를 나란히 놓아 차이를 보일 때 고르고, 강조할 쪽을 오른쪽 주인공 칸에 둠. |

<a id="agenda-tracker"></a>

## agenda-tracker

덱 지도와 오늘의 질문 · Agenda tracker

왼쪽 판 끝까지 붙은 짙은 띠에 덱 지도(지난 구간은 결론, 남은 구간은 질문)를 세우고 지금 위치 1곳만 키우며, 오른쪽에 오늘의 질문 2줄과 그 질문이 나온 그림 1개를 두는 순서 장 배치. 구간 머리마다 지금 위치만 바꿔 다시 씀.

| 칸 | 역할 | 비율 |
|---|---|---|
| `map` | 주인공 | 372:720 |
| `kicker` | 글 | 796:24 |
| `question` | 글 | 796:150 |
| `visual` | 보조 | 796:444 |
| `foot` | 글 | 796:20 |

- 고를 때: 덱 앞에서 오늘 답할 질문과 순서를 함께 보이거나, 구간이 바뀔 때 지금 어디쯤인지 다시 짚을 때 고름.
- 안 쓸 때: 구간 이름과 시간만 늘어놓는 시간표, 구간이 2개 이하이거나 7개 넘는 덱이면 쓰지 않음.
- 파일: [layouts/agenda-tracker/index.html](../layouts/agenda-tracker/index.html)

<a id="big-number-with-proof"></a>

## big-number-with-proof

큰 숫자와 근거 · Big number with proof

왼쪽에 큰 숫자 1개 칸, 오른쪽에 그 숫자를 받치는 조각을 두는 배치.

| 칸 | 역할 | 비율 |
|---|---|---|
| `title` | 글 | 1184:56 |
| `number` | 주인공 | 480:500 |
| `proof` | 보조 | 680:500 |
| `foot` | 글 | 1184:20 |

- 고를 때: 한 장의 결론이 숫자 하나이고 그 숫자가 어디서 나왔는지 같이 보일 때 고름.
- 안 쓸 때: 같은 무게의 숫자가 둘 이상이면 쓰지 않고 kpi-row-hero-below를 씀.
- 파일: [layouts/big-number-with-proof/index.html](../layouts/big-number-with-proof/index.html)
- 쓰는 조합: [`finding-number-evidence`](recipes.md#finding-number-evidence) [`one-number-proof`](recipes.md#one-number-proof) [`oss-bookings-proof`](recipes.md#oss-bookings-proof) [`oss-member-return`](recipes.md#oss-member-return) [`problem-number-then-leak`](recipes.md#problem-number-then-leak)
- 쓰는 예시: [`deck-how-it-works`](../examples/deck-how-it-works/index.html)

<a id="closing-ask"></a>

## closing-ask

맺음 요청 1문장과 숫자·기한, 다음 단계 · Closing ask

왼쪽에 요청 1문장을 큰 글자 2줄로, 오른쪽에 예산·효과·기한 숫자 3개를 세로로 두고, 아래 좌우 판 끝까지 붙은 흰 띠에 승인부터 결과 보고까지 다음 단계 일정을 펼치는 맺음 장 배치.

| 칸 | 역할 | 비율 |
|---|---|---|
| `kicker` | 글 | 772:24 |
| `ask` | 주인공 | 772:269 |
| `sub` | 글 | 772:29 |
| `numbers` | 보조 | 340:322 |
| `next` | 보조 | 1280:290 |
| `foot` | 글 | 1280:40 |

- 고를 때: 덱 마지막 장에서 무엇을 언제까지 얼마로 승인해 달라는지 한 문장으로 말하고, 승인 뒤 일정을 같이 보일 때 고름.
- 안 쓸 때: 요청 없이 감사 인사로 끝나는 장, 선택지 비교가 아직 필요한 장이면 쓰지 않고 three-compare를 앞에 둠.
- 파일: [layouts/closing-ask/index.html](../layouts/closing-ask/index.html)

<a id="cover-title-visual"></a>

## cover-title-visual

표지 결론 문장과 판 끝 그림 · Cover, title and bleed visual

왼쪽 아래에 덱 결론 문장 2-3줄과 숫자 부제, 발표 부서·날짜를 쌓고, 오른쪽 540 폭 칸에 그 결론이 나온 그림 1개를 위·아래·오른쪽 판 끝까지 붙인 표지 배치.

| 칸 | 역할 | 비율 |
|---|---|---|
| `kicker` | 글 | 628:24 |
| `title` | 글 | 628:126 |
| `subtitle` | 글 | 628:30 |
| `meta` | 글 | 628:22 |
| `visual` | 주인공 | 540:720 |

- 고를 때: 덱 첫 장에서 결론 문장을 크게 걸고 그 결론이 나온 숫자 그림 하나를 같이 보일 때 고름.
- 안 쓸 때: 그림 없이 이름만 거는 표지, 결론이 아직 없는 덱이면 쓰지 않음. 장 첫머리의 큰 문장과 그림은 statement-beside-figure.
- 파일: [layouts/cover-title-visual/index.html](../layouts/cover-title-visual/index.html)

<a id="dash-filter-table-chart"></a>

## dash-filter-table-chart

대시보드 거르기, 표, 조각 · Dashboard filter, table, chart

왼쪽 좁은 거르기 칸, 가운데 표·크로스탭 주인공, 오른쪽 선택 행 조각을 둔 탐색형 대시보드 배치.

| 칸 | 역할 | 비율 |
|---|---|---|
| `title` | 글 | 1184:56 |
| `filter` | 보조 | 200:500 |
| `table` | 주인공 | 529:500 |
| `chart` | 보조 | 407:500 |
| `foot` | 글 | 1184:20 |

- 고를 때: 읽는 사람이 조건을 바꿔 개별 행까지 따라가 확인하는 상세 탭에서 고름.
- 안 쓸 때: 결론 한 줄을 보이는 요약 화면에는 쓰지 않음.
- 파일: [layouts/dash-filter-table-chart/index.html](../layouts/dash-filter-table-chart/index.html)
- 쓰는 조합: [`detail-table-with-sparks`](recipes.md#detail-table-with-sparks)

<a id="dash-kpi-main-side"></a>

## dash-kpi-main-side

대시보드 숫자 띠와 주인공, 옆 보조 · Dashboard KPI, main, side

위 KPI 띠, 가운데 큰 주인공, 오른쪽 좁은 보조 2칸을 세로로 둔 대시보드 요약 화면 배치.

| 칸 | 역할 | 비율 |
|---|---|---|
| `title` | 글 | 1184:56 |
| `kpi-band` | 보조 | 1184:104 |
| `hero` | 주인공 | 820:372 |
| `side-1` | 보조 | 340:174 |
| `side-2` | 보조 | 340:174 |
| `foot` | 글 | 1184:20 |

- 고를 때: 대시보드 요약 화면에서 핵심 지표 띠와 주된 차트 하나, 곁들일 분포나 순위 둘을 한 화면에 둘 때 고름.
- 안 쓸 때: 옆 보조 칸이 주인공만큼 중요하면 쓰지 않고 화면을 나눔.
- 파일: [layouts/dash-kpi-main-side/index.html](../layouts/dash-kpi-main-side/index.html)
- 쓰는 조합: [`kpi-strip-main-trend`](recipes.md#kpi-strip-main-trend) [`status-progress-risk`](recipes.md#status-progress-risk)
- 쓰는 예시: [`dashboard-sales-pipeline`](../examples/dashboard-sales-pipeline/index.html)

<a id="dash-kpi-rail-left"></a>

## dash-kpi-rail-left

대시보드 왼쪽 세로 지표 띠 · Dashboard KPI rail on the left

왼쪽 세로 지표 띠 5칸, 가운데 주 단(위 주인공 + 아래 추이), 오른쪽 보조 단(위아래 2칸)을 둔 대시보드 배치. 지표 띠가 세로라 그림 칸이 위아래로 넓음.

| 칸 | 역할 | 비율 |
|---|---|---|
| `title` | 글 | 784:52 |
| `filter` | 글 | 432:52 |
| `rail` | 보조 | 224:576 |
| `hero` | 주인공 | 572:306 |
| `main-2` | 보조 | 572:270 |
| `side-1` | 보조 | 432:306 |
| `side-2` | 보조 | 432:270 |
| `foot` | 글 | 1240:16 |

- 고를 때: 인사·회원·고객처럼 현황 지표 5개 안팎을 늘 옆에 두고, 가운데에서 한 항목의 상세와 추이, 오른쪽에서 원인과 유입 단계를 같이 볼 때 고름.
- 안 쓸 때: 지표가 3개 이하이면 세로 띠가 비므로 dash-kpi-main-side를 씀. 그림 칸이 넷 넘게 필요하면 쓰지 않음. 보조 단은 420px 아래로 줄이지 않음(조각 이름표가 빠짐).
- 파일: [layouts/dash-kpi-rail-left/index.html](../layouts/dash-kpi-rail-left/index.html)

<a id="dash-kpi-three-cols-table"></a>

## dash-kpi-three-cols-table

대시보드 지표 띠, 상세 3열, 아래 표 · Dashboard KPI band, three detail columns, table

위 지표 띠 5-6칸, 가운데 같은 높이 상세 3열(추이, 단계, 순위), 아래 전폭 표를 쌓은 대시보드 배치. 실물 대시보드에 가장 흔한 판(R4 C 꼴).

| 칸 | 역할 | 비율 |
|---|---|---|
| `title` | 글 | 820:50 |
| `filter` | 글 | 420:50 |
| `kpi-band` | 보조 | 1240:104 |
| `col-1` | 보조 | 384:262 |
| `col-2` | 보조 | 412:262 |
| `col-3` | 주인공 | 420:262 |
| `table` | 보조 | 1240:206 |
| `foot` | 글 | 1240:16 |

- 고를 때: 영업·판매·지원·재무처럼 지표 띠로 현황을 먼저 보이고, 추이·단계·순위 세 갈래 상세와 항목별 표까지 한 화면에서 따라 내려가게 할 때 고름.
- 안 쓸 때: 상세 칸이 둘뿐이면 dash-kpi-main-side를 쓰고, 표가 주인공이면 dash-filter-table-chart를 씀. 3열은 칸마다 폭 380px 아래로 줄이지 않음(조각 이름표가 빠짐).
- 파일: [layouts/dash-kpi-three-cols-table/index.html](../layouts/dash-kpi-three-cols-table/index.html)

<a id="dash-map-focus"></a>

## dash-map-focus

대시보드 지도 중심 · Dashboard with a large tile map, ranking and trend

왼쪽에 큰 시도 타일 지도(주인공, 2행 높이), 오른쪽 위에 다른 기준 순위, 오른쪽 아래에 강조 지역의 추이를 둔 대시보드 배치(R4 B 꼴의 지도 칸을 키움).

| 칸 | 역할 | 비율 |
|---|---|---|
| `title` | 글 | 700:52 |
| `filter` | 글 | 528:52 |
| `map` | 주인공 | 700:590 |
| `rank` | 보조 | 528:304 |
| `trend` | 보조 | 528:274 |
| `foot` | 글 | 1240:16 |

- 고를 때: 충전·배송·매장처럼 시도별 값이 결론이고, 한 시도가 규모와 증가 모두에서 앞선다는 식으로 지도, 순위, 추이를 한 화면에 묶을 때 고름. 주인공은 지도.
- 안 쓸 때: 시군구처럼 지역이 20곳을 넘으면 tile-grid-map 칸이 잘리므로 쓰지 않음. 순위 자체가 결론이면 dash-kpi-main-side를 씀. 순위 칸에 지도와 같은 값을 다시 넣지 않음(같은 숫자 반복).
- 파일: [layouts/dash-map-focus/index.html](../layouts/dash-map-focus/index.html)

<a id="dash-metric-columns"></a>

## dash-metric-columns

대시보드 지표별 세로 열 · Dashboard metric columns

같은 폭 세로 열 3개를 나란히 두고 열마다 머리 숫자, 올해·작년 추이, 항목별 분해를 같은 높이에 맞춘 대시보드 배치(R4 D 꼴). 열 머리 숫자가 곧 지표 띠.

| 칸 | 역할 | 비율 |
|---|---|---|
| `title` | 글 | 820:58 |
| `filter` | 글 | 405:58 |
| `head-1` | 보조 | 405:96 |
| `head-2` | 보조 | 405:96 |
| `head-3` | 보조 | 405:96 |
| `trend-1` | 보조 | 405:250 |
| `trend-2` | 보조 | 405:250 |
| `trend-3` | 보조 | 405:250 |
| `rank-1` | 보조 | 405:250 |
| `rank-2` | 주인공 | 405:250 |
| `rank-3` | 보조 | 405:250 |
| `foot` | 글 | 1240:16 |

- 고를 때: 마케팅·채널·배달처럼 같은 무게의 지표 3개를 같은 순서(숫자, 추이, 분해)로 나란히 읽혀 지표 사이를 가로로 견줄 때 고름. 주인공은 결론이 걸린 열의 분해 칸 1곳.
- 안 쓸 때: 지표가 4개 이상이면 열 폭이 380px 아래로 줄어 조각 이름표가 빠지므로 쓰지 않음. 지표 하나만 깊게 볼 때는 kpi-row-hero-below를 씀.
- 파일: [layouts/dash-metric-columns/index.html](../layouts/dash-metric-columns/index.html)

<a id="dash-scorecard-rows"></a>

## dash-scorecard-rows

대시보드 영역별 성적표 줄 · Dashboard scorecard rows

영역 4-5개를 한 줄씩 세워 줄마다 영역 이름, 지표 3칸(처리량, 핵심 지표와 12주 추이, 품질)을 같은 세로선에 맞추고, 아래에 목표를 넘긴 줄의 원인 그림 2칸을 둔 대시보드 배치(R4 F 꼴).

| 칸 | 역할 | 비율 |
|---|---|---|
| `title` | 글 | 776:52 |
| `filter` | 글 | 452:52 |
| `colhead` | 글 | 1240:16 |
| `name-1` | 글 | 128:82 |
| `metrics-1` | 보조 | 1100:82 |
| `bottom-1` | 주인공 | 776:236 |
| `bottom-2` | 보조 | 452:236 |
| `foot` | 글 | 1240:16 |

- 고를 때: 운영·생산·물류처럼 영역마다 같은 지표 묶음을 주간 성적표로 보이고, 목표를 넘긴 한 줄의 원인을 아래에서 바로 풀 때 고름.
- 안 쓸 때: 영역이 6개 이상이면 줄 높이가 모자라 spark-table-metrics 표 한 칸으로 바꿈. 영역마다 지표가 다르면 줄 정렬이 깨지므로 쓰지 않음.
- 파일: [layouts/dash-scorecard-rows/index.html](../layouts/dash-scorecard-rows/index.html)

<a id="dash-small-multiples"></a>

## dash-small-multiples

대시보드 같은 눈금 작은 그림 9칸 · Dashboard small multiples on a shared scale

같은 크기 칸 3x3에 같은 조각을 같은 가로 눈금으로 반복해 지점·제품을 나란히 견주는 대시보드 배치. 다르게 움직인 1칸만 주인공, 나머지 8칸은 차분 모드.

| 칸 | 역할 | 비율 |
|---|---|---|
| `title` | 글 | 820:52 |
| `filter` | 글 | 405:52 |
| `m-1` | 보조 | 405:184 |
| `m-2` | 보조 | 405:184 |
| `m-3` | 보조 | 405:184 |
| `m-4` | 보조 | 405:184 |
| `m-5` | 보조 | 405:184 |
| `m-6` | 보조 | 405:184 |
| `m-7` | 보조 | 405:184 |
| `m-8` | 보조 | 405:184 |
| `m-9` | 보조 | 405:184 |
| `foot` | 글 | 1240:16 |

- 고를 때: 지점·제품·부문 6-9곳을 같은 그림과 같은 눈금으로 반복해 한 곳만 꼴이 다르다는 것이 결론일 때 고름. 주인공은 다른 꼴을 보인 1칸만, 칸마다 max를 같은 값으로 넘겨 눈금을 맞춤.
- 안 쓸 때: 단위가 5곳 이하이면 칸이 비므로 dash-metric-columns나 hero-top-three-below를 씀. 단위마다 눈금이 달라야 읽히는 값(규모 차이가 10배 이상)이면 쓰지 않음. 칸에 넣을 조각은 고정 눈금(max)을 받는 것만 씀.
- 파일: [layouts/dash-small-multiples/index.html](../layouts/dash-small-multiples/index.html)

<a id="dash-table-first"></a>

## dash-table-first

대시보드 표 우선 판 · Dashboard table-first with detail of the picked row

제목 아래 전폭 필터 줄, 왼쪽 넓은 표(주인공), 오른쪽에 표에서 고른 줄 1개의 상세 그림 2칸을 둔 대시보드 배치. 필터 줄 끝 칩이 고른 줄을 밝힘.

| 칸 | 역할 | 비율 |
|---|---|---|
| `title` | 글 | 1240:52 |
| `filter` | 글 | 1240:34 |
| `table` | 주인공 | 808:540 |
| `detail-1` | 보조 | 420:264 |
| `detail-2` | 보조 | 420:264 |
| `foot` | 글 | 1240:16 |

- 고를 때: 호텔·매장·상품처럼 항목 6-10개를 한 표로 훑고, 표에서 목표를 벗어난 한 줄을 골라 그 줄의 추이와 원인을 옆에서 바로 볼 때 고름. 주인공은 표.
- 안 쓸 때: 항목이 5개 이하이면 표가 비므로 dash-kpi-rail-left를 씀. 지표 여러 개를 큰 숫자로 먼저 보여야 하면 dash-kpi-three-cols-table을 씀. 상세 단은 420px 아래로 줄이지 않음(조각 이름표가 빠짐).
- 파일: [layouts/dash-table-first/index.html](../layouts/dash-table-first/index.html)

<a id="dash-target-subunits"></a>

## dash-target-subunits

대시보드 목표 대비 전체 + 하위 단위 줄 · Dashboard target vs plan with sub-unit row

위 1줄은 전체의 누적 실적과 계획(전폭), 아래 1줄은 하위 단위 4곳을 같은 꼴 게이지로 나란히 둔 대시보드 배치(R4 E 꼴). 모자란 양이 가장 큰 1곳만 주인공.

| 칸 | 역할 | 비율 |
|---|---|---|
| `title` | 글 | 924:58 |
| `filter` | 글 | 301:58 |
| `total` | 보조 | 1240:330 |
| `sub-1` | 보조 | 301:236 |
| `sub-2` | 보조 | 301:236 |
| `sub-3` | 보조 | 301:236 |
| `sub-4` | 보조 | 301:236 |
| `foot` | 글 | 1240:16 |

- 고를 때: 발전소·부서·지점 4곳의 연 계획 대비 진척을 보이고, 전체 모자란 양이 어느 한 곳에 몰렸다는 것이 결론일 때 고름. 하위 칸은 모두 같은 조각, 주인공은 모자란 양이 가장 큰 1칸.
- 안 쓸 때: 하위 단위가 5곳 이상이면 칸이 300px 아래로 줄어 게이지 숫자가 작아지므로 dash-scorecard-rows를 씀. 목표가 없는 값이면 쓰지 않음. 하위 칸에 line-actual-vs-plan을 넣지 않음(300px 칸에서 격차 판 글이 빠져 빈 판만 남음).
- 파일: [layouts/dash-target-subunits/index.html](../layouts/dash-target-subunits/index.html)

<a id="dash-timeline-detail"></a>

## dash-timeline-detail

대시보드 추이와 구간 상세 · Dashboard timeline with detail

위에 전체 폭 긴 추이, 가운데 선택 구간 라벨, 아래에 그 구간의 상세 2칸을 두는 대시보드 배치.

| 칸 | 역할 | 비율 |
|---|---|---|
| `title` | 글 | 1184:56 |
| `hero` | 주인공 | 1184:236 |
| `range` | 글 | 1184:28 |
| `detail-1` | 보조 | 580:188 |
| `detail-2` | 보조 | 580:188 |
| `foot` | 글 | 1184:20 |

- 고를 때: 시간 흐름에서 한 구간을 골라 그 구간의 원인이나 구성을 아래로 풀어 보일 때 고름.
- 안 쓸 때: 시간축이 없거나 아래 상세가 특정 구간에 묶이지 않으면 쓰지 않음.
- 파일: [layouts/dash-timeline-detail/index.html](../layouts/dash-timeline-detail/index.html)
- 쓰는 조합: [`schedule-and-status`](recipes.md#schedule-and-status)

<a id="dash-two-by-two-lead"></a>

## dash-two-by-two-lead

대시보드 큰 칸 있는 2x2 · Dashboard 2x2 with lead

2x2 격자에서 왼쪽 위 칸을 두 배로 키워 주인공을 정하고 나머지 3칸을 보조로 둔 대시보드 배치.

| 칸 | 역할 | 비율 |
|---|---|---|
| `title` | 글 | 1184:56 |
| `hero` | 주인공 | 773:317 |
| `side-1` | 보조 | 387:317 |
| `side-2` | 보조 | 773:159 |
| `side-3` | 보조 | 387:159 |
| `foot` | 글 | 1184:20 |

- 고를 때: 지표 넷을 한 화면에 두되 먼저 읽을 지표가 정해진 대시보드에서 고름.
- 안 쓸 때: 네 지표의 무게가 같아 주인공을 못 고르면 쓰지 않음.
- 파일: [layouts/dash-two-by-two-lead/index.html](../layouts/dash-two-by-two-lead/index.html)
- 쓰는 조합: [`distribution-with-threshold`](recipes.md#distribution-with-threshold) [`target-gap-with-laggards`](recipes.md#target-gap-with-laggards)
- 쓰는 예시: [`dashboard-support-queue`](../examples/dashboard-support-queue/index.html)

<a id="exec-summary"></a>

## exec-summary

결론 1문장과 근거 3줄 · Executive summary

위에 결론 1문장을 걸고 아래 3줄에 근거를 쌓되, 줄마다 왼쪽에 굵은 첫 구 + 한 줄, 오른쪽에 그 근거의 작은 그림을 붙인 요약 장 배치. 결론을 가장 세게 받치는 줄 1개만 강조색.

| 칸 | 역할 | 비율 |
|---|---|---|
| `kicker` | 글 | 1168:24 |
| `title` | 글 | 1168:59 |
| `point-1` | 글 | 660:160 |
| `proof-1` | 보조 | 468:160 |
| `point-2` | 글 | 660:160 |
| `proof-2` | 주인공 | 468:160 |
| `point-3` | 글 | 660:160 |
| `proof-3` | 보조 | 468:160 |
| `foot` | 글 | 1168:20 |

- 고를 때: 보고 첫머리에서 결론 1문장과 그 근거 3개를 한 장에 보이고, 근거마다 숫자 그림으로 바로 확인시키려 할 때 고름.
- 안 쓸 때: 근거가 2개 이하이거나 4개를 넘을 때, 근거마다 그림을 크게 읽어야 할 때는 쓰지 않고 장을 나눔.
- 파일: [layouts/exec-summary/index.html](../layouts/exec-summary/index.html)

<a id="full-bleed-one"></a>

## full-bleed-one

조각 하나 전면 · Full-bleed single piece

제목 한 줄 아래 조각 1개가 화면 전체를 차지하는 배치.

| 칸 | 역할 | 비율 |
|---|---|---|
| `title` | 글 | 1184:56 |
| `hero` | 주인공 | 1184:500 |
| `foot` | 글 | 1184:20 |

- 고를 때: 한 장이 그림 하나로 결론을 다 말하고 덧붙일 글이 없을 때 고름.
- 안 쓸 때: 결론을 받치는 숫자나 설명 칸이 따로 필요하면 쓰지 않음.
- 파일: [layouts/full-bleed-one/index.html](../layouts/full-bleed-one/index.html)
- 쓰는 조합: [`example-walk-one-case`](recipes.md#example-walk-one-case) [`flow-of-volume`](recipes.md#flow-of-volume) [`handoff-bottleneck`](recipes.md#handoff-bottleneck)
- 쓰는 예시: [`deck-how-it-works`](../examples/deck-how-it-works/index.html)

<a id="grid-four-equal"></a>

## grid-four-equal

같은 크기 4칸 격자, 1칸 강조 · Four equal grid

결론 제목 아래 같은 크기 2x2 칸에 칸마다 이름 + 한 줄 + 같은 조각·같은 눈금 그림을 두고, 결론이 가리키는 칸 1개만 흰 판을 깔고 강조색으로 남기며 나머지 3칸은 판 없이 차분 모드로 낮추는 비교 배치.

| 칸 | 역할 | 비율 |
|---|---|---|
| `title` | 글 | 1168:44 |
| `cell-1` | 주인공 | 566:262 |
| `cell-2` | 보조 | 566:262 |
| `cell-3` | 보조 | 566:262 |
| `cell-4` | 보조 | 566:262 |
| `foot` | 글 | 1168:20 |

- 고를 때: 같은 기준으로 잰 4개(사유, 부문, 사례)를 같은 조각·같은 눈금으로 나란히 보이고 그중 1칸이 결론일 때 고름. 강조 칸은 데이터의 focus 하나로 정하고 칸 순서는 바꾸지 않음.
- 안 쓸 때: 칸마다 다른 조각이나 다른 눈금을 써야 할 때, 칸이 3개면 three-compare, 2개면 two-compare. 5개 이상이거나 강조할 칸이 없으면 쓰지 않음.
- 파일: [layouts/grid-four-equal/index.html](../layouts/grid-four-equal/index.html)

<a id="hero-left-note-right"></a>

## hero-left-note-right

왼쪽 주인공 오른쪽 글 · Hero left, note right

왼쪽 큰 조각이 주인공이고 오른쪽 좁은 칸에 결론 1문장과 근거 3줄을 두는 배치.

| 칸 | 역할 | 비율 |
|---|---|---|
| `title` | 글 | 1184:56 |
| `hero` | 주인공 | 800:500 |
| `note` | 글 | 360:500 |
| `foot` | 글 | 1184:20 |

- 고를 때: 그림을 먼저 보이고 읽는 법을 옆 칸에서 짚어 줄 때 고름.
- 안 쓸 때: 옆 글이 근거 3줄을 넘거나 그림 없이도 말이 통하면 쓰지 않음.
- 파일: [layouts/hero-left-note-right/index.html](../layouts/hero-left-note-right/index.html)
- 쓰는 조합: [`how-it-works`](recipes.md#how-it-works) [`market-size-nested`](recipes.md#market-size-nested) [`rank-and-why`](recipes.md#rank-and-why) [`scale-compare-units`](recipes.md#scale-compare-units) [`structure-then-sequence`](recipes.md#structure-then-sequence)
- 쓰는 예시: [`deck-analysis`](../examples/deck-analysis/index.html) [`deck-exec-report`](../examples/deck-exec-report/index.html) [`deck-how-it-works`](../examples/deck-how-it-works/index.html) [`deck-keynote`](../examples/deck-keynote/index.html) [`deck-lecture`](../examples/deck-lecture/index.html) [`deck-project`](../examples/deck-project/index.html) [`deck-proposal`](../examples/deck-proposal/index.html)

<a id="hero-left-stack-right"></a>

## hero-left-stack-right

왼쪽 주인공, 오른쪽 글과 보조 · Hero left, note over support right

왼쪽 큰 조각이 주인공이고 오른쪽 칸을 위아래로 나눠 위에 정의·요지 1문장, 아래에 그것을 받치는 작은 조각을 두는 배치.

| 칸 | 역할 | 비율 |
|---|---|---|
| `title` | 글 | 1184:56 |
| `hero` | 주인공 | 700:500 |
| `note` | 글 | 460:150 |
| `support` | 보조 | 460:326 |
| `foot` | 글 | 1184:20 |

- 고를 때: 구조 하나를 크게 보이면서 그 구조의 정의 한 문장과 그것이 놓인 자리나 다음 순서를 옆에서 같이 짚을 때 고름.
- 안 쓸 때: 옆 조각이 주인공만큼 중요하거나 오른쪽 글이 두 문장을 넘으면 쓰지 않음.
- 파일: [layouts/hero-left-stack-right/index.html](../layouts/hero-left-stack-right/index.html)
- 쓰는 조합: [`concept-structure-parts`](recipes.md#concept-structure-parts) [`handoff-lanes-owner`](recipes.md#handoff-lanes-owner) [`oss-monthly-visits`](recipes.md#oss-monthly-visits) [`recap-structure-map`](recipes.md#recap-structure-map)

<a id="hero-top-support-note"></a>

## hero-top-support-note

위 주인공, 아래 보조와 글 · Hero top, support and note below

위 전체 폭에 긴 흐름 조각을 주인공으로 두고, 아래 왼쪽에 그 흐름의 양을 보이는 보조 조각, 오른쪽에 판정 기준 같은 글 3줄을 두는 배치.

| 칸 | 역할 | 비율 |
|---|---|---|
| `title` | 글 | 1184:56 |
| `hero` | 주인공 | 1184:256 |
| `support` | 보조 | 760:220 |
| `note` | 글 | 400:220 |
| `foot` | 글 | 1184:20 |

- 고를 때: 가로로 긴 과정을 먼저 보이고 그 안 한 지점의 양과 기준을 아래에서 함께 풀 때 고름.
- 안 쓸 때: 과정이 세로로 길거나 아래 두 칸이 위 흐름과 따로 노는 내용이면 쓰지 않음.
- 파일: [layouts/hero-top-support-note/index.html](../layouts/hero-top-support-note/index.html)
- 쓰는 조합: [`process-with-gate`](recipes.md#process-with-gate)

<a id="hero-top-three-below"></a>

## hero-top-three-below

위 주인공 아래 보조 셋 · Hero top, three below

위쪽 전체 폭 큰 조각 아래에 같은 크기 보조 칸 3개를 두는 배치.

| 칸 | 역할 | 비율 |
|---|---|---|
| `title` | 글 | 1184:56 |
| `hero` | 주인공 | 1184:317 |
| `support-1` | 보조 | 379:159 |
| `support-2` | 보조 | 379:159 |
| `support-3` | 보조 | 379:159 |
| `foot` | 글 | 1184:20 |

- 고를 때: 전체 그림 하나와 그것을 세 갈래로 쪼갠 사례나 구성 요소를 한 장에 보일 때 고름.
- 안 쓸 때: 아래 세 칸끼리 서로 비교하는 장이거나 보조 거리가 셋이 아니면 쓰지 않음.
- 파일: [layouts/hero-top-three-below/index.html](../layouts/hero-top-three-below/index.html)
- 쓰는 조합: [`decide-two-options`](recipes.md#decide-two-options) [`gap-to-target`](recipes.md#gap-to-target) [`relation-scatter-outliers`](recipes.md#relation-scatter-outliers) [`traction-growth-proof`](recipes.md#traction-growth-proof)
- 쓰는 예시: [`deck-how-it-works`](../examples/deck-how-it-works/index.html)

<a id="kpi-row-hero-below"></a>

## kpi-row-hero-below

숫자 띠 아래 주인공 · KPI row over hero

위에 숫자 타일 3-4개 띠, 아래에 그 숫자의 흐름이나 구성을 보이는 큰 조각을 두는 배치.

| 칸 | 역할 | 비율 |
|---|---|---|
| `title` | 글 | 1184:56 |
| `kpi-band` | 보조 | 1184:112 |
| `hero` | 주인공 | 1184:364 |
| `foot` | 글 | 1184:20 |

- 고를 때: 요약 숫자 몇 개를 먼저 보이고 그중 하나의 추이나 구성을 크게 풀 때 고름.
- 안 쓸 때: 숫자 하나만 강조하는 장이면 쓰지 않고 big-number-with-proof를 씀.
- 파일: [layouts/kpi-row-hero-below/index.html](../layouts/kpi-row-hero-below/index.html)
- 쓰는 조합: [`ask-number-plan`](recipes.md#ask-number-plan) [`kpi-then-trend`](recipes.md#kpi-then-trend) [`scope-structure-tree`](recipes.md#scope-structure-tree) [`segment-compare-multiples`](recipes.md#segment-compare-multiples)

<a id="note-left-hero-right"></a>

## note-left-hero-right

왼쪽 글 오른쪽 주인공 · Note left, hero right

왼쪽 좁은 칸의 주장을 먼저 읽히고 오른쪽 큰 조각으로 증명하는 배치.

| 칸 | 역할 | 비율 |
|---|---|---|
| `title` | 글 | 1184:56 |
| `note` | 글 | 360:500 |
| `hero` | 주인공 | 800:500 |
| `foot` | 글 | 1184:20 |

- 고를 때: 결론을 먼저 알아야 그림을 제대로 읽는 주장형 장에서 고름.
- 안 쓸 때: 그림만 봐도 결론이 바로 보이면 쓰지 않고 hero-left-note-right를 씀.
- 파일: [layouts/note-left-hero-right/index.html](../layouts/note-left-hero-right/index.html)
- 쓰는 조합: [`before-after-process`](recipes.md#before-after-process) [`breakdown-share-then-shift`](recipes.md#breakdown-share-then-shift) [`decide-with-matrix`](recipes.md#decide-with-matrix) [`where-it-leaks`](recipes.md#where-it-leaks)
- 쓰는 예시: [`deck-how-it-works`](../examples/deck-how-it-works/index.html) [`deck-proposal`](../examples/deck-proposal/index.html)

<a id="question-band-pair"></a>

## question-band-pair

장면 둘과 질문 띠 · Two scenes over a question band

왼쪽 넓은 주인공 장면과 오른쪽 좁은 보조 장면을 나란히 두고, 아래 전체 폭 띠에 그 장면이 던지는 질문 1문장을 크게 두는 배치.

| 칸 | 역할 | 비율 |
|---|---|---|
| `title` | 글 | 1184:56 |
| `hero` | 주인공 | 760:400 |
| `side` | 보조 | 400:400 |
| `question` | 글 | 1184:76 |
| `foot` | 글 | 1184:20 |

- 고를 때: 강의 첫머리에서 이상해 보이는 현상 두 장면을 먼저 보이고 그 현상이 남기는 질문 하나로 수업을 열 때 고름.
- 안 쓸 때: 답을 이미 말하는 장이거나 장면이 하나뿐이면 쓰지 않고 full-bleed-one을 씀.
- 파일: [layouts/question-band-pair/index.html](../layouts/question-band-pair/index.html)
- 쓰는 조합: [`question-scene`](recipes.md#question-scene)

<a id="quote-attribution"></a>

## quote-attribution

인용문과 받치는 숫자 · Quote with attribution

왼쪽 넓은 칸에 세로 강조 표식을 세우고 인용문 2-3줄을 따옴표 없이 큰 글로, 그 아래 말한 이의 역할과 출처를 두며, 오른쪽 위·아래·오른쪽 판 끝까지 붙은 흰 칸에 그 말이 몇 명의 말인지 보이는 수치 그림 1개를 두는 인용 장 배치.

| 칸 | 역할 | 비율 |
|---|---|---|
| `kicker` | 글 | 680:24 |
| `quote` | 주인공 | 680:250 |
| `who` | 글 | 680:60 |
| `side` | 보조 | 488:720 |
| `foot` | 글 | 680:20 |

- 고를 때: 고객·현장 한 사람의 말로 문제를 체감시키고, 그 말이 한 사람의 의견이 아니라 숫자로 큰 몫임을 같은 장에서 보일 때 고름.
- 안 쓸 때: 인용이 4줄을 넘을 때, 받칠 숫자가 없을 때, 실존 인물의 이름·사진을 허락 없이 쓰게 될 때는 쓰지 않음.
- 파일: [layouts/quote-attribution/index.html](../layouts/quote-attribution/index.html)

<a id="section-tracker"></a>

## section-tracker

구간 표지와 진행 띠 · Section tracker

짙은 판 맨 위 전체 폭에 덱 진행 띠(지난 구간은 결론, 남은 구간은 질문)를 깔고 지금 구간 1칸만 밝히며, 아래 왼쪽에 구간 이름을 가장 크게, 그 아래 이 구간이 답할 질문 1문장, 오른쪽 흰 판에 이 구간의 핵심 그림 1개를 미리 보이는 구간 넘김 배치. 구간마다 now 와 미리보기만 바꿔 다시 씀.

| 칸 | 역할 | 비율 |
|---|---|---|
| `progress` | 보조 | 1168:84 |
| `section` | 주인공 | 572:118 |
| `question` | 글 | 572:200 |
| `preview` | 보조 | 540:460 |
| `foot` | 글 | 1168:20 |

- 고를 때: 덱이 3-6구간으로 나뉘고 구간이 바뀌는 자리에서 지금 위치, 이 구간이 답할 질문, 그 답을 낼 그림을 한 장에 먼저 보일 때 고름. 덱 첫머리 질문 장은 agenda-tracker.
- 안 쓸 때: 구간 이름만 크게 두는 빈 표지, 구간이 2개 이하이거나 7개 넘는 덱, 미리 보일 그림이 아직 없는 구간에는 쓰지 않음.
- 파일: [layouts/section-tracker/index.html](../layouts/section-tracker/index.html)

<a id="statement-beside-figure"></a>

## statement-beside-figure

왼쪽 큰 문장 오른쪽 그림 · Statement beside figure

위 한 줄에 회사·행사 이름, 왼쪽 좁은 칸에 결론 한 문장을 큰 글자로, 오른쪽 넓은 칸에 그 문장을 받치는 그림 1개를 두는 표지 배치.

| 칸 | 역할 | 비율 |
|---|---|---|
| `kicker` | 글 | 1184:24 |
| `statement` | 글 | 440:556 |
| `figure` | 주인공 | 720:556 |
| `foot` | 글 | 1184:20 |

- 고를 때: 덱 표지나 장 첫머리에서 결론 문장 하나를 크게 걸고 그 말이 무엇에서 나왔는지 그림 하나로 바로 보일 때 고름.
- 안 쓸 때: 문장이 4줄을 넘거나 그림 없이 문장만 세우는 표지면 쓰지 않음.
- 파일: [layouts/statement-beside-figure/index.html](../layouts/statement-beside-figure/index.html)
- 쓰는 조합: [`cover-statement-figure`](recipes.md#cover-statement-figure)

<a id="statement-only"></a>

## statement-only

큰 문장 한 장과 근거 띠 · Statement only

판 가운데 높이에 결론 문장 1줄을 판에서 가장 큰 굵은 글로 세우고 바로 아래 풀이 1줄을 옅게 붙인 뒤, 문장과 같은 왼쪽 끝선에 그 문장을 받치는 숫자 1개짜리 근거 띠를 두는 주장 장 배치. 숫자는 문장에 넣지 않고 근거 띠로 미룸.

| 칸 | 역할 | 비율 |
|---|---|---|
| `kicker` | 글 | 1168:24 |
| `statement` | 주인공 | 1168:225 |
| `proof` | 보조 | 780:168 |
| `foot` | 글 | 1168:20 |

- 고를 때: 한 장에 주장 1개만 남기고 그 주장을 숫자 1개로 바로 받칠 때 고름. 그림을 크게 읽혀야 하면 statement-over-figure, 숫자가 주인공이면 big-number-with-proof.
- 안 쓸 때: 문장이 3줄을 넘거나 근거가 2개 이상일 때, 근거 숫자 없이 글만 두게 될 때는 쓰지 않음.
- 파일: [layouts/statement-only/index.html](../layouts/statement-only/index.html)

<a id="statement-over-figure"></a>

## statement-over-figure

큰 문장 아래 판 끝까지 그림 · Statement over full-bleed figure

위에 큰 문장 2줄을 세우고 아래 그림 1개를 판 양끝까지 닿게 펼치는 키노트 배치.

| 칸 | 역할 | 비율 |
|---|---|---|
| `kicker` | 글 | 1184:24 |
| `statement` | 글 | 1184:150 |
| `figure` | 주인공 | 1280:358 |
| `foot` | 글 | 1184:20 |

- 고를 때: 객석이 멀리서 보는 키노트에서 문장 하나가 장의 결론이고 근거 그림 하나를 포스터처럼 크게 붙일 때 고름.
- 안 쓸 때: 문장이 2줄을 넘거나 근거가 그림 둘 이상이어야 하면 쓰지 않음.
- 파일: [layouts/statement-over-figure/index.html](../layouts/statement-over-figure/index.html)
- 쓰는 조합: [`big-statement-proof`](recipes.md#big-statement-proof)

<a id="steps-strip"></a>

## steps-strip

단계 띠 · Steps strip

가로로 이어지는 단계 칸 중 짚을 단계 하나를 넓히고 아래에 과정 요약 1줄을 두는 배치.

| 칸 | 역할 | 비율 |
|---|---|---|
| `title` | 글 | 1184:56 |
| `step-1` | 보조 | 247:412 |
| `step-2` | 주인공 | 371:412 |
| `step-3` | 보조 | 247:412 |
| `step-4` | 보조 | 247:412 |
| `summary` | 글 | 1184:64 |
| `foot` | 글 | 1184:20 |

- 고를 때: 과정을 순서대로 보이면서 그중 한 단계를 짚어 설명할 때 고르고, 단계 수는 3-5칸으로 열과 칸을 함께 더하고 뺌.
- 안 쓸 때: 단계 사이에 갈림길이나 되돌림이 있으면 쓰지 않고 흐름 도해 1개를 full-bleed-one에 넣음.
- 파일: [layouts/steps-strip/index.html](../layouts/steps-strip/index.html)

<a id="table-one-wide"></a>

## table-one-wide

넓은 표 1장과 읽는 법 · One wide table

결론 제목과 표 이름·기간 줄 아래에 좌우 판 끝까지 붙은 흰 띠로 넓은 표 1개를 펼치고, 표 바로 밑에 읽는 법 한 줄과 각주를 두는 표 장 배치.

| 칸 | 역할 | 비율 |
|---|---|---|
| `title` | 글 | 1168:44 |
| `subtitle` | 글 | 748:20 |
| `table` | 주인공 | 1280:484 |
| `read` | 글 | 1168:47 |
| `foot` | 글 | 1168:20 |

- 고를 때: 지표 여러 개나 대상 여러 개를 같은 기준으로 한 번에 훑게 하고, 표 읽는 법을 한 줄로 짚어 줄 때 고름.
- 안 쓸 때: 줄이 4개 이하라 막대나 숫자 하나로 말이 통하거나, 표가 10줄을 넘어 글자가 14px 밑으로 줄 때는 쓰지 않음.
- 파일: [layouts/table-one-wide/index.html](../layouts/table-one-wide/index.html)

<a id="three-compare"></a>

## three-compare

같은 무게 3단 비교, 권하는 단 강조 · Three-way compare

결론 제목 아래 같은 폭 3단에 안 이름, 같은 조각·같은 눈금 그림, 같은 기준 숫자 3개를 맞춰 세우고, 권하는 단 1개만 흰 판을 깔고 강조색으로 남기며 나머지 2단은 차분 모드로 낮추는 비교 배치.

| 칸 | 역할 | 비율 |
|---|---|---|
| `title` | 글 | 1168:44 |
| `head-1` | 글 | 368:64 |
| `head-2` | 글 | 368:64 |
| `head-3` | 글 | 368:64 |
| `col-1` | 주인공 | 368:415 |
| `col-2` | 보조 | 368:415 |
| `col-3` | 보조 | 368:415 |
| `fact-1` | 글 | 368:54 |
| `fact-2` | 글 | 368:54 |
| `fact-3` | 글 | 368:54 |
| `foot` | 글 | 1168:20 |

- 고를 때: 대안 3개를 같은 기준과 같은 눈금으로 나란히 보이고 그중 1개를 권할 때 고름. 권하는 단은 pick 판(--pick: 1-3)이 3줄을 걸쳐 덮음.
- 안 쓸 때: 대안이 2개면 two-compare, 4개 이상이면 쓰지 않음. 단마다 다른 조각을 써야 하거나 권하는 안이 없으면 쓰지 않음.
- 파일: [layouts/three-compare/index.html](../layouts/three-compare/index.html)

<a id="two-compare"></a>

## two-compare

둘 나란히 비교 · Two-up compare

같은 크기 두 칸을 가운데 구분선 양쪽에 두고 위에 라벨을 다는 전후, A 대 B 배치.

| 칸 | 역할 | 비율 |
|---|---|---|
| `title` | 글 | 1184:56 |
| `label-a` | 글 | 568:36 |
| `label-b` | 글 | 568:36 |
| `side-a` | 보조 | 568:440 |
| `side-b` | 주인공 | 568:440 |
| `foot` | 글 | 1184:20 |

- 고를 때: 같은 척도의 두 상태를 나란히 놓아 차이를 보일 때 고르고, 강조할 쪽을 오른쪽 주인공 칸에 둠.
- 안 쓸 때: 비교 대상이 셋 이상이거나 두 칸의 척도와 단위가 다르면 쓰지 않음.
- 파일: [layouts/two-compare/index.html](../layouts/two-compare/index.html)
- 쓰는 조합: [`before-after-two-up`](recipes.md#before-after-two-up) [`cause-bridge-then-rank`](recipes.md#cause-bridge-then-rank) [`oss-activity-calendar`](recipes.md#oss-activity-calendar) [`oss-order-record`](recipes.md#oss-order-record) [`oss-outreach-response`](recipes.md#oss-outreach-response) [`oss-reading-week`](recipes.md#oss-reading-week) [`oss-release-plan`](recipes.md#oss-release-plan) [`oss-service-time`](recipes.md#oss-service-time) [`oss-visit-conversion`](recipes.md#oss-visit-conversion)
