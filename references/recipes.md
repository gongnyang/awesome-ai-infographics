# 조합 · Recipes

색인에서 `scripts/build-docs.mjs`로 만든 문서다. 손으로 고치지 않는다.

조합은 한 장이 하려는 말에 맞춰 배치 1개의 칸에 조각을 끼운 한 장이다. 조합 파일 `recipes/<slug>/index.html`은 조각을 복사하지 않고 iframe으로 끼우며, 칸마다 넘기는 데이터가 파일 안 데이터 블록에 있다. 덱을 만들 때 이 파일을 본보기로 삼는다. 조합 48개.

| 조합 | 하는 말 | 배치 | 장 유형 |
|---|---|---|---|
| [`ask-number-plan`](#ask-number-plan) | 이만큼을 이 기간 동안 요청하고, 이렇게 나눠 이 순서로 씀. | [`kpi-row-hero-below`](layouts.md#kpi-row-hero-below) | `ask` `plan` |
| [`before-after-process`](#before-after-process) | 이 단계들을 없애 과정이 이만큼 짧아짐. | [`note-left-hero-right`](layouts.md#note-left-hero-right) | `before-after` |
| [`before-after-two-up`](#before-after-two-up) | 바꾸기 전과 후가 이렇게 다름 | [`two-compare`](layouts.md#two-compare) | - |
| [`big-statement-proof`](#big-statement-proof) | 오늘 한 문장은 이것이고, 근거는 이 그림 하나임. | [`statement-over-figure`](layouts.md#statement-over-figure) | `big-statement-proof` |
| [`breakdown-share-then-shift`](#breakdown-share-then-shift) | 지금 구성은 이렇고, 두 시점 사이 몫이 가장 크게 커진 묶음은 이것임. | [`note-left-hero-right`](layouts.md#note-left-hero-right) | `breakdown` |
| [`cause-bridge-then-rank`](#cause-bridge-then-rank) | 값이 이렇게 바뀌었고, 가장 큰 원인은 이것이며 그 안에서는 이 항목이 첫째임. | [`two-compare`](layouts.md#two-compare) | `cause` |
| [`concept-structure-parts`](#concept-structure-parts) | 이 개념은 한 문장으로 이것이고, 이런 부분들로 이루어지며, 이 범위 안에 속함. | [`hero-left-stack-right`](layouts.md#hero-left-stack-right) | `concept-structure` |
| [`cover-statement-figure`](#cover-statement-figure) | 이 덱이 말하려는 것은 이 한 문장이고, 그 근거 현상은 이것임. | [`statement-beside-figure`](layouts.md#statement-beside-figure) | `cover` |
| [`decide-two-options`](#decide-two-options) | 두 안을 같은 기준으로 재면 이 안이 앞서고, 그래서 이 안을 승인해 달라는 것임. | [`hero-top-three-below`](layouts.md#hero-top-three-below) | `decide` `compare` |
| [`decide-with-matrix`](#decide-with-matrix) | 선택지는 이렇게 놓이고, 추천은 이것임 | [`note-left-hero-right`](layouts.md#note-left-hero-right) | - |
| [`detail-table-with-sparks`](#detail-table-with-sparks) | 지표 가운데 이것만 목표를 벗어났고, 그 지표가 가장 나쁜 곳은 여기임. | [`dash-filter-table-chart`](layouts.md#dash-filter-table-chart) | `detail-table` |
| [`distribution-with-threshold`](#distribution-with-threshold) | 대부분은 기준 안에 들지만 기준을 넘는 꼬리가 이만큼 있고, 그 꼬리는 이것으로 이뤄져 이렇게 자라는 중임. | [`dash-two-by-two-lead`](layouts.md#dash-two-by-two-lead) | `distribution` |
| [`example-walk-one-case`](#example-walk-one-case) | 이 한 건은 이렇게 판단되어 여기에 닿음. | [`full-bleed-one`](layouts.md#full-bleed-one) | `example-walk` |
| [`finding-number-evidence`](#finding-number-evidence) | 이번에 찾은 것은 이것 하나이고, 우연이 아님은 이 반복으로 보이며, 이렇게 셌음. | [`big-number-with-proof`](layouts.md#big-number-with-proof) | `finding` `method-note` |
| [`flow-of-volume`](#flow-of-volume) | 양이 어디서 와서 어디로 가는지 한눈에 보이고, 그중 한 갈래가 결론임. | [`full-bleed-one`](layouts.md#full-bleed-one) | - |
| [`gap-to-target`](#gap-to-target) | 목표까지 이만큼 남았고, 어디서 벌어졌는지 보임. | [`hero-top-three-below`](layouts.md#hero-top-three-below) | - |
| [`handoff-bottleneck`](#handoff-bottleneck) | 일이 담당 사이를 이렇게 넘어가고, 여기서 가장 오래 걸림 | [`full-bleed-one`](layouts.md#full-bleed-one) | - |
| [`handoff-lanes-owner`](#handoff-lanes-owner) | 일은 이 담당 순서로 넘어가고, 이 담당 앞에서 대기가 쌓여 전체가 늦어짐. | [`hero-left-stack-right`](layouts.md#hero-left-stack-right) | `handoff` |
| [`how-it-works`](#how-it-works) | 이 일은 이 순서로 돌아가고, 지금 짚을 단계는 여기임 | [`hero-left-note-right`](layouts.md#hero-left-note-right) | - |
| [`kpi-strip-main-trend`](#kpi-strip-main-trend) | 이번 달 지표는 이렇고, 대표 지표는 올해 내내 작년보다 위에 있으며, 이번 달 값은 이렇게 나뉨. | [`dash-kpi-main-side`](layouts.md#dash-kpi-main-side) | `kpi-row` `main-trend` `kpi-trend` |
| [`kpi-then-trend`](#kpi-then-trend) | 지금 지표는 이 수준이고, 이 사건 뒤로 이렇게 움직임. | [`kpi-row-hero-below`](layouts.md#kpi-row-hero-below) | - |
| [`market-size-nested`](#market-size-nested) | 시장은 이만큼 크고, 그 안에서 우리가 겨누는 곳과 가져갈 몫은 이만큼임. | [`hero-left-note-right`](layouts.md#hero-left-note-right) | `market` |
| [`one-number-proof`](#one-number-proof) | 이 숫자 하나가 핵심이고, 근거는 이 비교임. | [`big-number-with-proof`](layouts.md#big-number-with-proof) | - |
| [`oss-activity-calendar`](#oss-activity-calendar) | 6월 첫 네 주 동안 매주 평일 방문자가 주말보다 많다 | [`two-compare`](layouts.md#two-compare) | `main-trend` `traction` |
| [`oss-bookings-proof`](#oss-bookings-proof) | 6월 수주액 50억 원 중 30억 원은 갱신 계약이다 | [`big-number-with-proof`](layouts.md#big-number-with-proof) | `kpi-trend` `kpi-row` `breakdown` `proof` |
| [`oss-member-return`](#oss-member-return) | 가입자 10명 중 6명이 다음 달에 다시 방문한다 | [`big-number-with-proof`](layouts.md#big-number-with-proof) | `finding` `summary` `one-number` `big-statement-proof` |
| [`oss-monthly-visits`](#oss-monthly-visits) | 6월 방문자는 1만 명이고 절반은 검색으로 들어온다 | [`hero-left-stack-right`](layouts.md#hero-left-stack-right) | `kpi-trend` `main-trend` `breakdown` |
| [`oss-order-record`](#oss-order-record) | 주문 한 건에는 품목이 하나 이상 포함된다 | [`two-compare`](layouts.md#two-compare) | `concept-structure` `how-it-works` `handoff` |
| [`oss-outreach-response`](#oss-outreach-response) | 네 권역 모두 상담 횟수가 많은 지점에서 신청도 많다 | [`two-compare`](layouts.md#two-compare) | `relation` `segment-compare` |
| [`oss-reading-week`](#oss-reading-week) | 금요일까지 읽은 분량은 80쪽이다 | [`two-compare`](layouts.md#two-compare) | `example-walk` `main-trend` |
| [`oss-release-plan`](#oss-release-plan) | 배포는 시험을 통과한 뒤 시작한다 | [`two-compare`](layouts.md#two-compare) | `plan` `process` `handoff` |
| [`oss-service-time`](#oss-service-time) | 정밀 점검은 일반 점검보다 소요 시간의 편차가 크다 | [`two-compare`](layouts.md#two-compare) | `distribution` `method-note` |
| [`oss-visit-conversion`](#oss-visit-conversion) | 방문자 100명 중 80명이 안내를 열고 32명이 신청한다 | [`two-compare`](layouts.md#two-compare) | `flow` `cause` |
| [`problem-number-then-leak`](#problem-number-then-leak) | 문제는 이만큼 크고 계속 커지며, 대부분 이 몇 곳에서 샘. | [`big-number-with-proof`](layouts.md#big-number-with-proof) | `problem` |
| [`process-with-gate`](#process-with-gate) | 일은 이 순서로 가고, 이 지점에서 판정해 걸리면 이 단계로 되돌아감. 되돌아가는 양은 이만큼임. | [`hero-top-support-note`](layouts.md#hero-top-support-note) | `process` |
| [`question-scene`](#question-scene) | 같은 입력인데 결과가 이렇게 갈림. 오늘은 그 이유를 묻는 시간임. | [`question-band-pair`](layouts.md#question-band-pair) | `question` |
| [`rank-and-why`](#rank-and-why) | 순위가 이렇게 뒤집혔고, 이유는 이 세 가지임. | [`hero-left-note-right`](layouts.md#hero-left-note-right) | - |
| [`recap-structure-map`](#recap-structure-map) | 오늘 다룬 것은 이 갈래들이고 가장 큰 갈래는 이것임. 다음 시간은 여기로 이어짐. | [`hero-left-stack-right`](layouts.md#hero-left-stack-right) | `recap-structure` |
| [`relation-scatter-outliers`](#relation-scatter-outliers) | 두 지표는 대체로 이렇게 같이 움직이는데 여기 한 곳만 크게 벗어났고, 그 까닭은 이것임. | [`hero-top-three-below`](layouts.md#hero-top-three-below) | `relation` |
| [`scale-compare-units`](#scale-compare-units) | 두 대상은 크기가 이만큼 다르고, 그 안에서 차지하는 몫은 이렇게 다름. | [`hero-left-note-right`](layouts.md#hero-left-note-right) | `compare` |
| [`schedule-and-status`](#schedule-and-status) | 일정은 여기까지 왔고, 항목별 진척은 이럼 | [`dash-timeline-detail`](layouts.md#dash-timeline-detail) | - |
| [`scope-structure-tree`](#scope-structure-tree) | 전체 범위는 이렇게 생겼고, 이번에는 이 갈래만 다룸. | [`kpi-row-hero-below`](layouts.md#kpi-row-hero-below) | `scope-structure` |
| [`segment-compare-multiples`](#segment-compare-multiples) | 묶음마다 같은 잣대로 놓고 보면 대부분 같은 길을 가는데, 이 묶음만 다르게 움직임. | [`kpi-row-hero-below`](layouts.md#kpi-row-hero-below) | `segment-compare` |
| [`status-progress-risk`](#status-progress-risk) | 전체는 이만큼 왔고 계획과는 이만큼 벌어졌으며, 가장 큰 위험은 이 영역임. | [`dash-kpi-main-side`](layouts.md#dash-kpi-main-side) | `status` `risk` |
| [`structure-then-sequence`](#structure-then-sequence) | 구조는 이렇게 쌓여 있고, 요청 한 건은 이렇게 지나감 | [`hero-left-note-right`](layouts.md#hero-left-note-right) | - |
| [`target-gap-with-laggards`](#target-gap-with-laggards) | 전체는 목표에 이만큼 못 미쳤고, 모자란 몫은 대부분 이 항목들에서 나옴. | [`dash-two-by-two-lead`](layouts.md#dash-two-by-two-lead) | `target-gap` |
| [`traction-growth-proof`](#traction-growth-proof) | 매출이 이만큼 자랐고 그 성장은 이 갈래에서 나오며, 유지·전환·이탈 지표가 그 성장을 받침. | [`hero-top-three-below`](layouts.md#hero-top-three-below) | `traction` |
| [`where-it-leaks`](#where-it-leaks) | 이 단계에서 가장 많이 빠짐. | [`note-left-hero-right`](layouts.md#note-left-hero-right) | - |

<a id="ask-number-plan"></a>

## ask-number-plan

요청 금액과 쓰임 일정 · The ask, its uses, and the schedule

제목에 요청 금액과 기간을 걸고, 위 띠에 그 돈이 나뉘는 갈래를, 아래 기간 타임라인에 그 돈으로 무엇을 언제 하는지를 연·월 눈금으로 두는 요청·일정 한 장.

- 하는 말: 이만큼을 이 기간 동안 요청하고, 이렇게 나눠 이 순서로 씀.
- 배치: [`kpi-row-hero-below`](layouts.md#kpi-row-hero-below)
- 장 유형: `ask` `plan`
- 루트: [`pitch`](routes.md#pitch) [`project`](routes.md#project) [`proposal`](routes.md#proposal)
- 테마: `news`
- 고를 때: 사업 소개·프로젝트 덱 끝에서 요청 금액·기간을 말하고 그 돈의 쓰임을 일정으로 바로 보일 때 고름.
- 안 쓸 때: 금액 없이 일정만 말하면 schedule-and-status를 쓰고, 쓰임 갈래가 6개 이상이거나 기간이 2년을 넘으면 쓰지 않음.
- 파일: [recipes/ask-number-plan/index.html](../recipes/ask-number-plan/index.html)

| 칸 | 조각 | 역할 | 대안 | 메모 |
|---|---|---|---|---|
| `kpi-band` | [`segmented-share-bar`](../pieces/segmented-share-bar/index.html) | 보조 | [`pie-few-parts`](../pieces/pie-few-parts/index.html) [`block-treemap-slabs`](../pieces/block-treemap-slabs/index.html) | 요청 금액을 쓰임 갈래 5개 이하로 나눈 한 줄 막대. 합계는 제목의 요청 금액과 같아야 함. tokens로 강조를 가라앉히고 sub에 가장 큰 갈래의 실물(대수·인원)을 적음. |
| `hero` | [`timeline-intervals`](../pieces/timeline-intervals/index.html) | 주인공 | [`gantt-today-progress`](../pieces/gantt-today-progress/index.html) [`roadmap-quarter-lanes`](../pieces/roadmap-quarter-lanes/index.html) [`block-phase-timeline`](../pieces/block-phase-timeline/index.html) | 위 띠의 갈래를 group 줄 이름과 맞추고 요청 기간 안의 일을 시작·끝 날짜(YYYY-MM-DD) 막대로 둠. 해를 넘는 축은 연도가 눈금에 찍힘. today는 돈이 들어오는 날, focus는 첫 번째 큰 일. 예정 막대는 점선. |

<a id="before-after-process"></a>

## before-after-process

전후 과정과 줄어든 몫 · Process before and after, with the cut share

왼쪽 글 칸에서 무엇을 바꿨고 얼마가 줄었는지 먼저 읽히고, 오른쪽 전후 단계 띠로 없어진 단계와 남은 시간을 실물처럼 보이는 전후 비교 한 장.

- 하는 말: 이 단계들을 없애 과정이 이만큼 짧아짐.
- 배치: [`note-left-hero-right`](layouts.md#note-left-hero-right)
- 장 유형: `before-after`
- 루트: [`proposal`](routes.md#proposal) [`keynote`](routes.md#keynote)
- 테마: `news`
- 고를 때: 제안·키노트에서 일하는 순서를 바꿔 단계와 시간이 줄어든 것을 결론으로 보일 때 고름.
- 안 쓸 때: 바뀐 것이 화면이나 문서 실물이면 쓰지 않고, 단계 수는 같고 각 단계 시간만 줄었으면 before-after-two-up을 씀.
- 파일: [recipes/before-after-process/index.html](../recipes/before-after-process/index.html)

| 칸 | 조각 | 역할 | 대안 | 메모 |
|---|---|---|---|---|
| `hero` | [`before-after-steps`](../pieces/before-after-steps/index.html) | 주인공 | [`block-before-after-halves`](../pieces/block-before-after-halves/index.html) [`unit-dots-before-after`](../pieces/unit-dots-before-after/index.html) [`process-steps-linear`](../pieces/process-steps-linear/index.html) | 위 줄에 바꾸기 전 단계, 아래 줄에 바꾼 뒤 단계. 없앤 단계는 cut로 점선 처리하고, 강조 면 숫자는 바꾼 뒤 합계. 왼쪽 note 칸에는 바꾼 내용 1문장과 근거 3줄(전 총시간, 없앤 몫, 남은 사람 손)을 띠의 마디 값과 맞춰 적음. |

<a id="before-after-two-up"></a>

## before-after-two-up

전후 나란히 · Before and after, two-up

같은 막대 조각에 전과 후 데이터만 달리 넣어 좌우로 놓고 바뀐 항목 하나를 같은 자리에서 강조하는 한 장.

- 하는 말: 바꾸기 전과 후가 이렇게 다름
- 배치: [`two-compare`](layouts.md#two-compare)
- 고를 때: 같은 항목 목록이 개선 전후에 어떻게 달라졌는지 나란히 보이고 그중 한 항목의 변화가 결론일 때 고름.
- 안 쓸 때: 전후 항목 목록이 다르거나 두 그래프의 최댓값이 크게 달라 막대 길이를 견줄 수 없으면 쓰지 않음.
- 파일: [recipes/before-after-two-up/index.html](../recipes/before-after-two-up/index.html)

| 칸 | 조각 | 역할 | 대안 | 메모 |
|---|---|---|---|---|
| `side-a` | [`bar-single-accent`](../pieces/bar-single-accent/index.html) | 보조 | - | 전 데이터. 행 순서와 이름을 후와 똑같이 둠 |
| `side-b` | [`bar-single-accent`](../pieces/bar-single-accent/index.html) | 주인공 | - | 후 데이터. 같은 항목에 focus |

<a id="big-statement-proof"></a>

## big-statement-proof

큰 문장과 근거 그림 · Big statement with one proof figure

위에 객석 끝에서도 읽히는 큰 문장 2줄을 세우고, 아래에 판 양끝까지 닿는 블록 포스터 그림 하나로 그 문장의 근거를 붙이는 키노트 한 장.

- 하는 말: 오늘 한 문장은 이것이고, 근거는 이 그림 하나임.
- 배치: [`statement-over-figure`](layouts.md#statement-over-figure)
- 장 유형: `big-statement-proof`
- 루트: [`keynote`](routes.md#keynote)
- 테마: `block`
- 고를 때: 행사·키노트에서 의외의 결론 한 문장을 크게 던지고 그 근거를 그림 하나로 바로 받칠 때 고름.
- 안 쓸 때: 문장이 2줄을 넘거나 근거가 숫자 여럿의 표여야 하면 쓰지 않고, 숫자 하나가 결론이면 block-cover-number를 표지로 씀.
- 파일: [recipes/big-statement-proof/index.html](../recipes/big-statement-proof/index.html)

| 칸 | 조각 | 역할 | 대안 | 메모 |
|---|---|---|---|---|
| `figure` | [`block-rank-podium`](../pieces/block-rank-podium/index.html) | 주인공 | [`block-columns-share`](../pieces/block-columns-share/index.html) [`block-bars-bleed`](../pieces/block-bars-bleed/index.html) [`block-period-shift`](../pieces/block-period-shift/index.html) [`block-diverging-halves`](../pieces/block-diverging-halves/index.html) | 문장이 짚는 1위를 블록 높이로 세움. 문장에는 숫자를 넣지 않고 값은 블록 안에만 둠. 판 양끝까지 펼쳐 포스터처럼 씀. |

<a id="breakdown-share-then-shift"></a>

## breakdown-share-then-shift

구성 몫과 몫의 변화 · Share breakdown, then shift

왼쪽 좁은 칸에 올해 전체를 세부 항목으로 나눈 트리맵을 두고, 오른쪽 큰 칸에서 그 항목들을 묶음 3-5개로 모아 두 시점의 100% 기둥 사이 띠로 잇고 가장 크게 불어난 묶음을 강조하는 한 장.

- 하는 말: 지금 구성은 이렇고, 두 시점 사이 몫이 가장 크게 커진 묶음은 이것임.
- 배치: [`note-left-hero-right`](layouts.md#note-left-hero-right)
- 장 유형: `breakdown`
- 루트: [`dashboard`](routes.md#dashboard) [`analysis`](routes.md#analysis)
- 테마: `fintech`
- 고를 때: 매출·비용·인원 구성을 보이면서 어느 몫이 커지고 줄었는지가 결론인 장에서 고름.
- 안 쓸 때: 시점이 셋 이상이면 area-stacked-share 계열을 쓰고, 세부 항목과 묶음이 같은 것이면 왼쪽 칸을 빼고 full-bleed-one을 씀.
- 파일: [recipes/breakdown-share-then-shift/index.html](../recipes/breakdown-share-then-shift/index.html)

| 칸 | 조각 | 역할 | 대안 | 메모 |
|---|---|---|---|---|
| `note` | [`treemap-flat`](../pieces/treemap-flat/index.html) | 보조 | [`pie-few-parts`](../pieces/pie-few-parts/index.html) [`segmented-share-bar`](../pieces/segmented-share-bar/index.html) [`marimekko-two-ratios`](../pieces/marimekko-two-ratios/index.html) | 올해 값을 세부 항목 6-12개로. 글 칸 자리에 조각을 넣음. 오른쪽 묶음의 뒤 시점 값 = 이 칸 항목들의 합이 되게 맞추고 묶는 법은 각주에 적음. |
| `hero` | [`composition-shift-two`](../pieces/composition-shift-two/index.html) | 주인공 | [`sankey-two-column-shift`](../pieces/sankey-two-column-shift/index.html) [`treemap-change-color`](../pieces/treemap-change-color/index.html) | 묶음 3-5개의 두 시점 값. focus는 몫이 가장 크게 는 묶음. 몫(%)은 조각이 계산하므로 제목에 같은 % 숫자를 쓰지 않음. |

<a id="cause-bridge-then-rank"></a>

## cause-bridge-then-rank

증감 다리와 큰 원인 순위 · Bridge, then rank the biggest cause

왼쪽 증감 다리로 시작값이 요인별로 깎이고 더해져 끝값에 닿는 길을 보이고, 오른쪽에서 가장 크게 깎은 요인 하나를 하위 항목 순위로 쪼개 첫째 항목을 강조하는 한 장.

- 하는 말: 값이 이렇게 바뀌었고, 가장 큰 원인은 이것이며 그 안에서는 이 항목이 첫째임.
- 배치: [`two-compare`](layouts.md#two-compare)
- 장 유형: `cause`
- 루트: [`exec-report`](routes.md#exec-report) [`analysis`](routes.md#analysis)
- 테마: `fintech`
- 고를 때: 이익·비용·건수가 왜 바뀌었는지 요인별로 쪼개 보이고, 가장 큰 요인 하나를 다시 쪼개 무엇부터 손볼지 짚을 때 고름.
- 안 쓸 때: 요인이 7개 이상이거나 가장 큰 요인을 더 쪼갤 하위 자료가 없으면 쓰지 않고 다리 하나를 full-bleed-one에 넣음.
- 파일: [recipes/cause-bridge-then-rank/index.html](../recipes/cause-bridge-then-rank/index.html)

| 칸 | 조각 | 역할 | 대안 | 메모 |
|---|---|---|---|---|
| `side-a` | [`waterfall-bridge`](../pieces/waterfall-bridge/index.html) | 보조 | [`block-bridge-steps`](../pieces/block-bridge-steps/index.html) | 시작값, 요인 3-6개, 끝값. 끝값은 조각이 계산하므로 끝값을 따로 넣지 않고 label-a에 시작과 끝을 글로 적음. 강조는 오른쪽에만 두어 tokens로 --accent를 회청색으로 낮춤. |
| `side-b` | [`pareto-cumulative`](../pieces/pareto-cumulative/index.html) | 주인공 | [`bar-single-accent`](../pieces/bar-single-accent/index.html) [`lollipop-many-categories`](../pieces/lollipop-many-categories/index.html) [`treemap-flat`](../pieces/treemap-flat/index.html) | 다리에서 가장 큰 감소 요인 하나를 하위 항목 4-8개로 쪼갬. 항목 합 = 다리의 그 요인 값. 조각이 값을 정수로만 적으므로 소수가 생기면 단위를 한 단계 내림(억 → 백만 원). cut을 첫 항목 누적 몫 바로 위로 두어 첫째 항목만 강조 묶음이 되게 함. |

<a id="concept-structure-parts"></a>

## concept-structure-parts

개념 정의와 부분 구조 · Concept definition and its parts

가운데 개념을 둘러싼 부분 3-5개를 주인공으로 크게 보이고, 오른쪽에 개념 정의 한 문장과 그 개념이 들어 있는 상위 범위를 작은 동심원으로 붙인 한 장.

- 하는 말: 이 개념은 한 문장으로 이것이고, 이런 부분들로 이루어지며, 이 범위 안에 속함.
- 배치: [`hero-left-stack-right`](layouts.md#hero-left-stack-right)
- 장 유형: `concept-structure`
- 루트: [`lecture`](routes.md#lecture)
- 테마: `plain`
- 고를 때: 강의에서 새 낱말을 처음 정의하면서 그 개념의 부분과 그것이 속한 범위를 한 장에 같이 잡아 줄 때 고름.
- 안 쓸 때: 부분 사이에 순서나 흐름이 있으면 쓰지 않고 process 장을 씀. 부분이 6개를 넘으면 장을 나눔.
- 파일: [recipes/concept-structure-parts/index.html](../recipes/concept-structure-parts/index.html)

| 칸 | 조각 | 역할 | 대안 | 메모 |
|---|---|---|---|---|
| `hero` | [`hub-ring-roles`](../pieces/hub-ring-roles/index.html) | 주인공 | [`arch-dome-environment`](../pieces/arch-dome-environment/index.html) [`venn-concept`](../pieces/venn-concept/index.html) [`block-layer-stack`](../pieces/block-layer-stack/index.html) | 가운데 원에 개념 이름과 하는 일을, 둘레에 부분 3-5개와 각 부분의 역할 한 줄을 둠. 정의 문장의 낱말과 부분 이름을 같은 말로 맞춤. |
| `support` | [`nest-concentric-scope`](../pieces/nest-concentric-scope/index.html) | 보조 | [`locator-minimap-grid`](../pieces/locator-minimap-grid/index.html) [`three-trees-scope`](../pieces/three-trees-scope/index.html) | 개념이 어느 상위 범위 안에 있는지 바깥부터 좁혀 보임. 맨 안쪽 이름이 주인공 가운데 원의 개념과 같아야 하고, 칸 tokens로 강조를 가라앉힘. |

<a id="cover-statement-figure"></a>

## cover-statement-figure

결론 문장 표지 · Cover: one statement, one figure

위 한 줄에 회사·자리·날짜, 왼쪽에 덱 전체의 결론 한 문장을 큰 글자로, 오른쪽에 그 문장이 나온 현상을 그림 하나로 보이는 표지 한 장.

- 하는 말: 이 덱이 말하려는 것은 이 한 문장이고, 그 근거 현상은 이것임.
- 배치: [`statement-beside-figure`](layouts.md#statement-beside-figure)
- 장 유형: `cover`
- 루트: [`pitch`](routes.md#pitch) [`proposal`](routes.md#proposal) [`keynote`](routes.md#keynote) [`exec-report`](routes.md#exec-report)
- 테마: `glow`
- 고를 때: 사업 소개·제안·키노트 덱의 첫 장에서 결론을 먼저 말하고 그 말이 나온 현상 하나를 바로 보여 줄 때 고름.
- 안 쓸 때: 표지에 숫자 하나만 세우려면 block-cover-number를 쓰고, 그림이 문장을 받치지 않는 장식이면 그림 칸을 비우지 말고 다른 표지를 씀.
- 파일: [recipes/cover-statement-figure/index.html](../recipes/cover-statement-figure/index.html)

| 칸 | 조각 | 역할 | 대안 | 메모 |
|---|---|---|---|---|
| `figure` | [`bar-columns-period`](../pieces/bar-columns-period/index.html) | 주인공 | [`line-annotated-event`](../pieces/line-annotated-event/index.html) [`kpi-card-hero`](../pieces/kpi-card-hero/index.html) [`calendar-heatmap-days`](../pieces/calendar-heatmap-days/index.html) [`block-cover-number`](../pieces/block-cover-number/index.html) | 문장이 짚는 시간·기간 하나를 focus로 넓혀 그 막대 안에 값을 넣음. deltaText에 왜 그 칸이 중요한지 짧게. 왼쪽 문장에는 숫자를 넣지 않음. |

<a id="decide-two-options"></a>

## decide-two-options

두 안 비교와 권고 · Two options and a recommendation

위 넓은 칸에 두 안의 기준별 가중 점수와 합계를 놓아 이긴 안을 강조하고, 아래 왼쪽에 점수의 근거인 실제 수치 4개를, 아래 오른쪽에 권고 1문장과 이유·위험 3줄을 두는 결정 요청 한 장.

- 하는 말: 두 안을 같은 기준으로 재면 이 안이 앞서고, 그래서 이 안을 승인해 달라는 것임.
- 배치: [`hero-top-three-below`](layouts.md#hero-top-three-below)
- 장 유형: `decide` `compare`
- 루트: [`exec-report`](routes.md#exec-report) [`project`](routes.md#project) [`proposal`](routes.md#proposal)
- 테마: `fintech`
- 고를 때: 두 대안 가운데 하나를 골라 결재·승인을 요청하는 장에서, 판단 기준과 근거 수치를 같이 보일 때 고름.
- 안 쓸 때: 대안이 셋 이상이거나 기준 가중치를 합의하지 않았으면 쓰지 않고 decide-with-matrix를 씀.
- 파일: [recipes/decide-two-options/index.html](../recipes/decide-two-options/index.html)

| 칸 | 조각 | 역할 | 대안 | 메모 |
|---|---|---|---|---|
| `hero` | [`compare-weighted-scores`](../pieces/compare-weighted-scores/index.html) | 주인공 | [`compare-two-columns`](../pieces/compare-two-columns/index.html) [`block-two-option-verdict`](../pieces/block-two-option-verdict/index.html) [`radar-two-profiles`](../pieces/radar-two-profiles/index.html) | 기준 3-4개, 후보 2개, 가중치 합 100. 기준이 5개 이상이면 칸 높이에서 「외 n개 기준」으로 접히므로 4개 안으로 묶음. 권고안에 focus. |
| `support-1` | [`compare-numbers-board`](../pieces/compare-numbers-board/index.html) | 보조 | [`compare-pros-cons`](../pieces/compare-pros-cons/index.html) [`bar-grouped-series`](../pieces/bar-grouped-series/index.html) | 같은 두 안의 실제 수치 3-4개(비용, 기간 등). 위 점수와 방향이 맞아야 하고, 권고안이 지는 지표도 하나 남겨 비교가 한쪽으로 쏠려 보이지 않게 함. tokens로 강조를 회색으로. |

<a id="decide-with-matrix"></a>

## decide-with-matrix

2x2로 고르고 추천 · Decide with a 2x2

왼쪽 칸에 추천 1문장과 이유 2줄을 먼저 두고 오른쪽 2x2 위치도에서 추천 선택지를 강조하는 한 장.

- 하는 말: 선택지는 이렇게 놓이고, 추천은 이것임
- 배치: [`note-left-hero-right`](layouts.md#note-left-hero-right)
- 고를 때: 선택지 여러 개를 두 기준으로 놓고 그중 하나를 추천하는 결정 장에서 고름.
- 안 쓸 때: 기준이 셋 이상이거나 실측 수치의 정확한 위치가 요점이면 쓰지 않음.
- 파일: [recipes/decide-with-matrix/index.html](../recipes/decide-with-matrix/index.html)

| 칸 | 조각 | 역할 | 대안 | 메모 |
|---|---|---|---|---|
| `hero` | [`matrix-2x2-position`](../pieces/matrix-2x2-position/index.html) | 주인공 | - | 선택지 4-10개, 추천 항목에 focus. note 칸에 추천 1문장과 이유 2줄 |

<a id="detail-table-with-sparks"></a>

## detail-table-with-sparks

스파크라인 표와 상위 항목 · Spark table with top items

왼쪽 좁은 칸에 거르기 조건을 적고, 가운데 지표 표에서 지표마다 기간 흐름 선과 목표선, 끝 칸 값을 둬 목표를 벗어난 한 줄을 키우며, 오른쪽에서 그 지표를 지점·항목별로 큰 순 줄 세워 가장 나쁜 곳을 짚는 상세 탭 한 장.

- 하는 말: 지표 가운데 이것만 목표를 벗어났고, 그 지표가 가장 나쁜 곳은 여기임.
- 배치: [`dash-filter-table-chart`](layouts.md#dash-filter-table-chart)
- 장 유형: `detail-table`
- 루트: [`dashboard`](routes.md#dashboard) [`analysis`](routes.md#analysis)
- 테마: `glow`
- 고를 때: 대시보드 상세 탭에서 조건을 걸어 지표 여러 개를 훑고, 벗어난 지표 하나를 개별 항목까지 따라갈 때 고름.
- 안 쓸 때: 결론 한 줄만 보이는 요약 화면이거나 지표가 하나뿐이면 쓰지 않음.
- 파일: [recipes/detail-table-with-sparks/index.html](../recipes/detail-table-with-sparks/index.html)

| 칸 | 조각 | 역할 | 대안 | 메모 |
|---|---|---|---|---|
| `table` | [`spark-table-metrics`](../pieces/spark-table-metrics/index.html) | 주인공 | [`compare-numbers-board`](../pieces/compare-numbers-board/index.html) | 지표 4-6줄, 기간 6-12점. 목표를 벗어난 줄을 focus. better: down 지표도 섞어 방향을 적음. |
| `chart` | [`lollipop-many-categories`](../pieces/lollipop-many-categories/index.html) | 보조 | [`bar-single-accent`](../pieces/bar-single-accent/index.html) [`bar-reference-average`](../pieces/bar-reference-average/index.html) [`tile-map-sparklines`](../pieces/tile-map-sparklines/index.html) | 표의 focus 지표를 항목 8-15개로 나눔. 항목 평균(또는 합)이 표 끝 칸 값과 같게 맞추고 그 계산을 각주에 적음. 강조는 tokens로 회색. |

<a id="distribution-with-threshold"></a>

## distribution-with-threshold

분포와 기준선 너머 꼬리 · Distribution with a threshold tail

큰 칸에 전체 분포와 기준선 너머 꼬리를 세우고, 옆 세 칸에서 같은 표본의 누적 몫, 꼬리의 구성, 꼬리 몫의 주별 흐름을 받치는 분석 한 장.

- 하는 말: 대부분은 기준 안에 들지만 기준을 넘는 꼬리가 이만큼 있고, 그 꼬리는 이것으로 이뤄져 이렇게 자라는 중임.
- 배치: [`dash-two-by-two-lead`](layouts.md#dash-two-by-two-lead)
- 장 유형: `distribution`
- 루트: [`analysis`](routes.md#analysis) [`dashboard`](routes.md#dashboard)
- 테마: `news`
- 고를 때: 처리 시간·금액·점수처럼 한 표본의 값이 퍼진 모양을 보이면서, 정해 둔 기준을 넘는 꼬리가 얼마이고 무엇으로 이뤄졌는지까지 한 장에 따라갈 때 고름.
- 안 쓸 때: 기준선이 없거나 꼬리가 아니라 가운데 몰림이 결론이면 쓰지 않고 histogram-median 같은 분포 조각 하나를 씀. 꼬리 구성과 추이 데이터가 없으면 칸을 비우지 말고 배치를 바꿈.
- 파일: [recipes/distribution-with-threshold/index.html](../recipes/distribution-with-threshold/index.html)

| 칸 | 조각 | 역할 | 대안 | 메모 |
|---|---|---|---|---|
| `hero` | [`histogram-threshold-tail`](../pieces/histogram-threshold-tail/index.html) | 주인공 | [`unit-dot-histogram`](../pieces/unit-dot-histogram/index.html) [`box-plot-groups`](../pieces/box-plot-groups/index.html) | 전체 분포를 구간 막대로 세우고 기준선 너머 꼬리 막대를 한 기둥에 모아 꼬리 몫을 그 안에 넣음. 장에서 강조색은 이 칸에만 둠. |
| `side-1` | [`ecdf-cumulative`](../pieces/ecdf-cumulative/index.html) | 보조 | [`box-plot-groups`](../pieces/box-plot-groups/index.html) | 주인공과 같은 표본을 구간 끝 값으로 누적해 95%가 응답받기까지 걸린 시간을 보임. tokens로 강조를 가라앉힘. |
| `side-2` | [`segmented-share-bar`](../pieces/segmented-share-bar/index.html) | 보조 | [`bar-single-accent`](../pieces/bar-single-accent/index.html) [`pie-few-parts`](../pieces/pie-few-parts/index.html) | 꼬리 건수만 유형별로 한 줄 막대에 나눔. 합계는 주인공 꼬리 기둥과 같아야 함. |
| `side-3` | [`sparkline-strip`](../pieces/sparkline-strip/index.html) | 보조 | [`line-short-points`](../pieces/line-short-points/index.html) | 같은 꼬리 몫을 주별로 이어 지금 자라는지 줄어드는지 보임. 주별 값의 평균이 주인공의 꼬리 몫과 맞아야 함. |

<a id="example-walk-one-case"></a>

## example-walk-one-case

사례 1건 따라가기 · Walk one case end to end

실제 문장 1건이 분류기를 지나 유형별 확률을 거쳐 한 창구에 배정되기까지를 판 전체에 한 그림으로 따라가는 한 장.

- 하는 말: 이 한 건은 이렇게 판단되어 여기에 닿음.
- 배치: [`full-bleed-one`](layouts.md#full-bleed-one)
- 장 유형: `example-walk`
- 루트: [`lecture`](routes.md#lecture) [`proposal`](routes.md#proposal)
- 테마: `plain`
- 고를 때: 강의에서 원리를 설명한 뒤 실제 입력 1건이 처음부터 끝까지 어떻게 처리되는지 따라가 보여 줄 때 고름.
- 안 쓸 때: 사례가 여러 건이거나 결과 통계를 말하는 장이면 쓰지 않음. 처리 단계가 넷 이상이면 document-stations-five 같은 단계 조각으로 바꿈.
- 파일: [recipes/example-walk-one-case/index.html](../recipes/example-walk-one-case/index.html)

| 칸 | 조각 | 역할 | 대안 | 메모 |
|---|---|---|---|---|
| `hero` | [`wiring-input-model-output`](../pieces/wiring-input-model-output/index.html) | 주인공 | [`waveform-to-document`](../pieces/waveform-to-document/index.html) [`document-stations-five`](../pieces/document-stations-five/index.html) [`input-agent-checklist`](../pieces/input-agent-checklist/index.html) [`anatomy-split-pieces`](../pieces/anatomy-split-pieces/index.html) | 실제 문장 한 건을 왼쪽에 그대로 싣고, 분류기를 지나 후보 확률을 거쳐 아래 배정 결과로 돌아오는 끝까지를 한 그림에 담음. 확률 합은 100, 고른 후보는 가장 큰 값, 결과 이름은 제목과 같은 말. |

<a id="finding-number-evidence"></a>

## finding-number-evidence

발견 한 가지와 근거, 방법 한 줄 · One finding, evidence, method line

왼쪽에 발견 하나를 사람 그림 빈도로 세우고, 오른쪽에 같은 차이가 묶음마다 되풀이됨을 묶은 막대로 받친 뒤, 아래 한 줄에 표본과 셈법을 적는 한 장.

- 하는 말: 이번에 찾은 것은 이것 하나이고, 우연이 아님은 이 반복으로 보이며, 이렇게 셌음.
- 배치: [`big-number-with-proof`](layouts.md#big-number-with-proof)
- 장 유형: `finding` `method-note`
- 루트: [`analysis`](routes.md#analysis)
- 테마: `fintech`
- 고를 때: 분석 보고서 앞머리에 이번에 찾은 것 하나를 세우고, 그 근거 반복과 표본·셈법을 같은 장에서 밝혀야 할 때 고름.
- 안 쓸 때: 발견이 둘 이상이면 장을 나누고, 근거가 한 번의 비교뿐이면 one-number-proof를 씀. 방법이 한 줄을 넘으면 method-note 장을 따로 둠.
- 파일: [recipes/finding-number-evidence/index.html](../recipes/finding-number-evidence/index.html)

| 칸 | 조각 | 역할 | 대안 | 메모 |
|---|---|---|---|---|
| `number` | [`unit-pictograph-one-in-n`](../pieces/unit-pictograph-one-in-n/index.html) | 주인공 | [`unit-dots-two-groups`](../pieces/unit-dots-two-groups/index.html) [`waffle-percent`](../pieces/waffle-percent/index.html) [`kpi-card-hero`](../pieces/kpi-card-hero/index.html) | 발견을 사람 10명 중 몇 명으로 바꿔 세움. 오른쪽 근거의 평균 유지율과 같은 값이어야 함. |
| `proof` | [`bar-grouped-series`](../pieces/bar-grouped-series/index.html) | 보조 | [`cohort-retention-grid`](../pieces/cohort-retention-grid/index.html) [`bar-overlap-prior-period`](../pieces/bar-overlap-prior-period/index.html) | 같은 차이가 가입 달마다 되풀이됨을 묶은 막대로 보여 한 달의 우연이 아님을 받침. tokens로 강조를 가라앉힘. |

<a id="flow-of-volume"></a>

## flow-of-volume

양의 흐름 한눈에 · Flow of volume

제목 한 줄 아래 3단 생키 하나로 양이 어디서 들어와 어디로 나가는지와 결론 갈래 하나를 보이는 한 장.

- 하는 말: 양이 어디서 와서 어디로 가는지 한눈에 보이고, 그중 한 갈래가 결론임.
- 배치: [`full-bleed-one`](layouts.md#full-bleed-one)
- 고를 때: 들어온 곳에서 나간 곳까지 양이 어떻게 나뉘고 모이는지를 한 장으로 보이고 그중 한 갈래를 결론으로 짚을 때 고름.
- 안 쓸 때: 단계가 넷 이상이거나 되돌아가는 흐름이 있거나 결론이 한 구간의 이탈 하나면 쓰지 않음.
- 파일: [recipes/flow-of-volume/index.html](../recipes/flow-of-volume/index.html)

| 칸 | 조각 | 역할 | 대안 | 메모 |
|---|---|---|---|---|
| `hero` | [`sankey-three-stage`](../pieces/sankey-three-stage/index.html) | 주인공 | - | 단계 3개, 단계마다 노드 2-5개로 줄이고 결론 갈래 하나를 focus 세 노드로 지정함. |

<a id="gap-to-target"></a>

## gap-to-target

목표까지 남은 거리 · Gap to target

위에 항목별 목표 대비 달성 막대를 두고, 아래 두 칸에서 가장 뒤처진 항목이 어느 달에 벌어졌는지와 하루 실적 분포를 보이는 한 장.

- 하는 말: 목표까지 이만큼 남았고, 어디서 벌어졌는지 보임.
- 배치: [`hero-top-three-below`](layouts.md#hero-top-three-below)
- 고를 때: 여러 항목의 목표 달성을 한눈에 보이고, 가장 뒤처진 항목 하나가 어디서 벌어졌는지 두 갈래 근거로 이어 갈 때 고름.
- 안 쓸 때: 목표가 없는 값이거나 아래 두 칸이 서로 다른 항목을 다루면 쓰지 않음.
- 파일: [recipes/gap-to-target/index.html](../recipes/gap-to-target/index.html)

| 칸 | 조각 | 역할 | 대안 | 메모 |
|---|---|---|---|---|
| `hero` | [`bullet-target-progress`](../pieces/bullet-target-progress/index.html) | 주인공 | - | 항목 3-5개의 목표 대비 달성을 나란히 두고 가장 뒤처진 항목에 focus를 줌. 아래 두 칸은 이 항목 하나만 다룸. |
| `support-1` | [`dumbbell-gap`](../pieces/dumbbell-gap/index.html) | 보조 | - | 뒤처진 항목의 월 목표와 월 실적을 아령 모양으로 잇고 가장 크게 벌어진 달에 focus를 줌. |
| `support-2` | [`histogram-median`](../pieces/histogram-median/index.html) | 보조 | - | 뒤처진 항목의 하루 실적이 어디에 몰렸는지 중앙값으로 짚음. |

<a id="handoff-bottleneck"></a>

## handoff-bottleneck

담당 사이 넘김과 병목 · Handoff bottleneck

담당별 레인 위로 일이 넘어가는 길과 단계별 소요 시간을 전면에 깔고 가장 오래 걸린 단계를 강조하는 한 장.

- 하는 말: 일이 담당 사이를 이렇게 넘어가고, 여기서 가장 오래 걸림
- 배치: [`full-bleed-one`](layouts.md#full-bleed-one)
- 고를 때: 여러 담당을 거치는 업무에서 어디서 넘어가고 어디서 가장 오래 멈추는지를 한 장으로 보일 때 고름.
- 안 쓸 때: 분기·반려 경로가 여럿이거나 담당이 5곳 이상이면 쓰지 않음.
- 파일: [recipes/handoff-bottleneck/index.html](../recipes/handoff-bottleneck/index.html)

| 칸 | 조각 | 역할 | 대안 | 메모 |
|---|---|---|---|---|
| `hero` | [`swimlane-handoff`](../pieces/swimlane-handoff/index.html) | 주인공 | - | 담당 2-4개, 단계 4-9개. time 최댓값 단계가 강조됨 |

<a id="handoff-lanes-owner"></a>

## handoff-lanes-owner

담당 넘김과 막힌 곳 · Handoff by owner, where it stalls

담당 단계를 열로 둔 작업판에 처리 중인 일을 카드로 쌓아 카드가 몰린 담당 열 하나를 강조 기둥으로 세우고, 옆에 넘김 순서 한 문단과 그 열 대기의 8주 흐름을 받치는 한 장.

- 하는 말: 일은 이 담당 순서로 넘어가고, 이 담당 앞에서 대기가 쌓여 전체가 늦어짐.
- 배치: [`hero-left-stack-right`](layouts.md#hero-left-stack-right)
- 장 유형: `handoff`
- 루트: [`project`](routes.md#project)
- 테마: `news`
- 고를 때: 프로젝트·운영 보고에서 일이 담당 사이를 넘어가는 순서와 담당마다 쌓인 양을 같이 보여, 넘김 하나가 막혔음을 말할 때 고름.
- 안 쓸 때: 담당이 5곳을 넘거나 넘김에 갈림길·되돌림이 있으면 handoff-bottleneck(스윔레인 한 장)을 씀.
- 파일: [recipes/handoff-lanes-owner/index.html](../recipes/handoff-lanes-owner/index.html)

| 칸 | 조각 | 역할 | 대안 | 메모 |
|---|---|---|---|---|
| `hero` | [`kanban-board`](../pieces/kanban-board/index.html) | 주인공 | [`unit-queue-dots`](../pieces/unit-queue-dots/index.html) [`gate-pipeline-stages`](../pieces/gate-pipeline-stages/index.html) | 담당 단계를 넘김 순서대로 cols에 두고 처리 중인 일 1건을 카드 1장으로 쌓음. 카드가 몰린 열을 focus로 세워 큰 카드 수와 평균 대기 일수를 기둥 안에 둠. 카드 days는 그 단계에 머문 일수. |
| `support` | [`bar-columns-period`](../pieces/bar-columns-period/index.html) | 보조 | [`sparkline-strip`](../pieces/sparkline-strip/index.html) [`line-annotated-event`](../pieces/line-annotated-event/index.html) | 막힌 열의 주별 대기 건수. calm으로 강조를 가라앉히고 마지막 주 값이 주인공 기둥의 카드 수와 같아야 함. |

<a id="how-it-works"></a>

## how-it-works

순환 과정과 짚을 단계 · How it works

반복되는 업무 주기를 순환도로 크게 보이고 옆 칸에 짚을 단계의 결론과 설명 2줄을 두는 한 장.

- 하는 말: 이 일은 이 순서로 돌아가고, 지금 짚을 단계는 여기임
- 배치: [`hero-left-note-right`](layouts.md#hero-left-note-right)
- 고를 때: 반복되는 업무 주기를 처음 설명하면서 그중 한 단계를 이번 논의 대상으로 짚을 때 고름.
- 안 쓸 때: 시작과 끝이 있는 한 방향 과정이거나 단계가 7개 이상이면 쓰지 않음.
- 파일: [recipes/how-it-works/index.html](../recipes/how-it-works/index.html)

| 칸 | 조각 | 역할 | 대안 | 메모 |
|---|---|---|---|---|
| `hero` | [`flow-steps-loop`](../pieces/flow-steps-loop/index.html) | 주인공 | - | 3-6단계 순환, focus로 짚을 단계 1개를 강조. note 칸에 결론 1문장과 지금과 바꿀 점 2줄 |

<a id="kpi-strip-main-trend"></a>

## kpi-strip-main-trend

지표 띠와 작년선 주 추이 · KPI strip with year-over-year trend

위 지표 띠에 이번 달 숫자 4개와 작년 같은 달 비교, 최근 6개월 막대를 두고, 가운데 큰 칸에 같은 지표의 올해 선을 작년 선과 겹쳐 앞선 구간을 칠하며, 오른쪽 두 칸에 이번 달 값을 지역·종류로 나눈 대시보드 요약 한 장.

- 하는 말: 이번 달 지표는 이렇고, 대표 지표는 올해 내내 작년보다 위에 있으며, 이번 달 값은 이렇게 나뉨.
- 배치: [`dash-kpi-main-side`](layouts.md#dash-kpi-main-side)
- 장 유형: `kpi-row` `main-trend` `kpi-trend`
- 루트: [`dashboard`](routes.md#dashboard) [`exec-report`](routes.md#exec-report)
- 테마: `glow`
- 고를 때: 매일·매주 보는 운영 대시보드 첫 화면에서 핵심 지표 몇 개와 대표 지표의 작년 대비 흐름, 이번 달 구성 둘을 한 화면에 둘 때 고름.
- 안 쓸 때: 작년 자료가 없거나 대표 지표가 둘 이상이면 쓰지 않고 kpi-then-trend나 화면 나눔을 씀.
- 파일: [recipes/kpi-strip-main-trend/index.html](../recipes/kpi-strip-main-trend/index.html)

| 칸 | 조각 | 역할 | 대안 | 메모 |
|---|---|---|---|---|
| `hero` | [`line-yoy-overlay`](../pieces/line-yoy-overlay/index.html) | 주인공 | [`line-annotated-event`](../pieces/line-annotated-event/index.html) [`line-actual-vs-plan`](../pieces/line-actual-vs-plan/index.html) [`bar-columns-period`](../pieces/bar-columns-period/index.html) | 띠 첫 칸 지표의 월별 값. 올해가 안 끝났으면 뒤 달 value를 비움. 띠 첫 칸 값과 증감률이 이 조각의 마지막 달 값과 같아야 함. |
| `side-1` | [`lollipop-many-categories`](../pieces/lollipop-many-categories/index.html) | 보조 | [`treemap-flat`](../pieces/treemap-flat/index.html) [`bar-single-accent`](../pieces/bar-single-accent/index.html) | 이번 달 값을 지역 4-6개로 나눔. 합 = 띠 첫 칸 값. 강조를 가라앉히는 tokens에 --accent도 글자색 계열로. |
| `side-2` | [`segmented-share-bar`](../pieces/segmented-share-bar/index.html) | 보조 | [`donut-one-slice`](../pieces/donut-one-slice/index.html) [`pie-few-parts`](../pieces/pie-few-parts/index.html) | 이번 달 값을 종류 2-4개 몫으로 나눔. 합 = 띠 첫 칸 값. 칸 높이가 190px 아래면 다른 칸 이름이 숨으므로 이 칸을 조금 더 높게 둠. |

<a id="kpi-then-trend"></a>

## kpi-then-trend

지표 요약 뒤 추이 · KPI band, then trend

위 숫자 띠로 이번 달 수준을 세우고, 아래 선 차트로 같은 지표가 사건 하나를 지나며 어떻게 움직였는지 보이는 한 장.

- 하는 말: 지금 지표는 이 수준이고, 이 사건 뒤로 이렇게 움직임.
- 배치: [`kpi-row-hero-below`](layouts.md#kpi-row-hero-below)
- 고를 때: 월간·분기 보고에서 이번 값 몇 개를 먼저 세우고 그중 대표 지표의 흐름을 같은 장에서 보일 때 고름.
- 안 쓸 때: 숫자 하나만 말하는 장이거나 띠의 숫자와 아래 차트가 서로 다른 지표를 말하면 쓰지 않음.
- 파일: [recipes/kpi-then-trend/index.html](../recipes/kpi-then-trend/index.html)

| 칸 | 조각 | 역할 | 대안 | 메모 |
|---|---|---|---|---|
| `kpi-band` | [`kpi-tiles-countup`](../pieces/kpi-tiles-countup/index.html) | 보조 | - | 첫 칸에 아래 선 차트와 같은 지표의 이번 값을 두고, 나머지 칸은 그 값을 읽는 데 필요한 비교·맥락 수치로 채움. |
| `hero` | [`line-annotated-event`](../pieces/line-annotated-event/index.html) | 주인공 | - | KPI 첫 칸과 같은 지표를 한 줄 추이로 그리고, 흐름을 바꾼 사건 하나를 세로선으로 짚음. 장 전체가 한 색 체계라 tokens로 조각 색을 맞춤. |

<a id="market-size-nested"></a>

## market-size-nested

겹친 시장 범위와 우리 몫 · Nested market size and our share

전체 시장에서 우리가 닿는 시장, 다시 우리가 가져갈 몫까지 안으로 좁혀 가는 겹 원을 왼쪽에 크게 두고, 오른쪽 글 칸에 가장 안쪽 몫을 셈한 근거 3줄을 두는 시장 규모 한 장.

- 하는 말: 시장은 이만큼 크고, 그 안에서 우리가 겨누는 곳과 가져갈 몫은 이만큼임.
- 배치: [`hero-left-note-right`](layouts.md#hero-left-note-right)
- 장 유형: `market`
- 루트: [`pitch`](routes.md#pitch) [`proposal`](routes.md#proposal)
- 테마: `fintech`
- 고를 때: 사업 소개·제안 덱에서 TAM·SAM·SOM처럼 포함 관계로 좁아지는 시장 크기와 그 안의 우리 몫을 한 장에 보일 때 고름.
- 안 쓸 때: 시장 여러 개를 나란히 견주거나 시장마다 경쟁사 몫을 보이려면 marimekko-two-ratios를 쓰고, 겹 사이가 포함 관계가 아니면 쓰지 않음.
- 파일: [recipes/market-size-nested/index.html](../recipes/market-size-nested/index.html)

| 칸 | 조각 | 역할 | 대안 | 메모 |
|---|---|---|---|---|
| `hero` | [`nest-concentric-scope`](../pieces/nest-concentric-scope/index.html) | 주인공 | [`block-share-carveout`](../pieces/block-share-carveout/index.html) [`circle-packing`](../pieces/circle-packing/index.html) [`marimekko-two-ratios`](../pieces/marimekko-two-ratios/index.html) | 바깥부터 전체 시장, 닿는 시장, 겨누는 시장, 우리 몫 순으로 3-5겹. 겹마다 detail에 연 금액과 범위 한 줄. 가장 안쪽이 강조 면. 오른쪽 note 칸에는 가장 안쪽 몫을 셈한 식(곳 수 × 사용량 × 단가)을 3줄로 적고 겹의 금액과 곱이 맞게 함. |

<a id="one-number-proof"></a>

## one-number-proof

숫자 하나와 근거 비교 · One number with proof

왼쪽에 결론 숫자 하나를 백 칸 와플로 세우고, 오른쪽 막대 비교로 그 숫자가 왜 나오는지 받치는 한 장.

- 하는 말: 이 숫자 하나가 핵심이고, 근거는 이 비교임.
- 배치: [`big-number-with-proof`](layouts.md#big-number-with-proof)
- 고를 때: 한 장의 결론이 비율 숫자 하나이고, 그 숫자가 왜 나오는지 항목별 비교 하나로 받칠 수 있을 때 고름.
- 안 쓸 때: 같은 무게로 말할 숫자가 둘 이상이거나 근거가 시간 흐름이면 쓰지 않음.
- 파일: [recipes/one-number-proof/index.html](../recipes/one-number-proof/index.html)

| 칸 | 조각 | 역할 | 대안 | 메모 |
|---|---|---|---|---|
| `number` | [`waffle-percent`](../pieces/waffle-percent/index.html) | 주인공 | - | 결론 숫자 하나를 백 칸 와플로 세움. 칸 수로 셀 수 있게 보여 숫자의 무게를 키움. |
| `proof` | [`bar-single-accent`](../pieces/bar-single-accent/index.html) | 보조 | - | 왼쪽 숫자와 같은 항목을 다른 잣대로 비교해 그 숫자가 우연이 아님을 보임. 행은 5개 안팎으로 줄여 막대 끝 강조 숫자가 왼쪽 큰 숫자보다 작게 보이게 함. |

<a id="oss-activity-calendar"></a>

## oss-activity-calendar

방문 달력과 주간 합계 · Visit calendar and weekly totals

하루 방문자 수를 날짜별 명암으로 표시한다. 같은 기간의 일별 방문자 수를 주 단위로 더한다.

- 하는 말: 6월 첫 네 주 동안 매주 평일 방문자가 주말보다 많다
- 배치: [`two-compare`](layouts.md#two-compare)
- 장 유형: `main-trend` `traction`
- 루트: [`dashboard`](routes.md#dashboard) [`chart-report`](routes.md#chart-report) [`pitch`](routes.md#pitch)
- 고를 때: 일별 방문 패턴과 주 단위 규모를 함께 볼 때.
- 안 쓸 때: 영업일을 알 수 없는 기간을 비교할 때.
- 파일: [recipes/oss-activity-calendar/index.html](../recipes/oss-activity-calendar/index.html)

| 칸 | 조각 | 역할 | 대안 | 메모 |
|---|---|---|---|---|
| `side-a` | [`oss-echarts-calendar`](../pieces/oss-echarts-calendar/index.html) | 주인공 | - | 하루 방문자 수를 날짜별 명암으로 표시한다. |
| `side-b` | [`oss-echarts-line`](../pieces/oss-echarts-line/index.html) | 보조 | - | 같은 기간의 일별 방문자 수를 주 단위로 더한다. |

<a id="oss-bookings-proof"></a>

## oss-bookings-proof

월간 수주와 계약 구성 · Bookings and contract mix

6월 수주액과 전월 대비 증감을 표시한다. 같은 달의 수주액을 신규 계약과 갱신 계약으로 나눈다.

- 하는 말: 6월 수주액 50억 원 중 30억 원은 갱신 계약이다
- 배치: [`big-number-with-proof`](layouts.md#big-number-with-proof)
- 장 유형: `kpi-trend` `kpi-row` `breakdown` `proof`
- 루트: [`chart-report`](routes.md#chart-report) [`exec-report`](routes.md#exec-report) [`dashboard`](routes.md#dashboard) [`proposal`](routes.md#proposal)
- 고를 때: 당월 수주액과 계약 유형별 기여도를 함께 볼 때.
- 안 쓸 때: 계약 유형별 금액 합이 당월 수주액과 다를 때.
- 파일: [recipes/oss-bookings-proof/index.html](../recipes/oss-bookings-proof/index.html)

| 칸 | 조각 | 역할 | 대안 | 메모 |
|---|---|---|---|---|
| `number` | [`kpi-card-hero`](../pieces/kpi-card-hero/index.html) | 주인공 | - | 6월 수주액과 전월 대비 증감을 표시한다. |
| `proof` | [`oss-echarts-bar-horizontal`](../pieces/oss-echarts-bar-horizontal/index.html) | 보조 | - | 같은 달의 수주액을 신규 계약과 갱신 계약으로 나눈다. |

<a id="oss-member-return"></a>

## oss-member-return

재방문 비율과 가입 시점 · Member return by cohort

전체 재방문 비율을 가입자 열 명 기준으로 환산한다. 월별 가입자 백 명 중 다음 달에 돌아온 인원을 비교한다.

- 하는 말: 가입자 10명 중 6명이 다음 달에 다시 방문한다
- 배치: [`big-number-with-proof`](layouts.md#big-number-with-proof)
- 장 유형: `finding` `summary` `one-number` `big-statement-proof`
- 루트: [`chart-report`](routes.md#chart-report) [`analysis`](routes.md#analysis) [`keynote`](routes.md#keynote)
- 고를 때: 전체 재방문 비율을 가입 시점별로 검토할 때.
- 안 쓸 때: 집단 크기가 다른데 단순 평균만 알 때.
- 파일: [recipes/oss-member-return/index.html](../recipes/oss-member-return/index.html)

| 칸 | 조각 | 역할 | 대안 | 메모 |
|---|---|---|---|---|
| `number` | [`unit-pictograph-one-in-n`](../pieces/unit-pictograph-one-in-n/index.html) | 주인공 | - | 전체 재방문 비율을 가입자 열 명 기준으로 환산한다. |
| `proof` | [`oss-echarts-bar`](../pieces/oss-echarts-bar/index.html) | 보조 | - | 월별 가입자 백 명 중 다음 달에 돌아온 인원을 비교한다. |

<a id="oss-monthly-visits"></a>

## oss-monthly-visits

월별 방문과 유입 경로 · Monthly visits by source

월별 방문 규모를 선으로 잇는다. 6월 첫 방문 경로별 비율을 표시한다. 같은 경로를 방문자 수 순으로 정렬한다.

- 하는 말: 6월 방문자는 1만 명이고 절반은 검색으로 들어온다
- 배치: [`hero-left-stack-right`](layouts.md#hero-left-stack-right)
- 장 유형: `kpi-trend` `main-trend` `breakdown`
- 루트: [`chart-report`](routes.md#chart-report) [`dashboard`](routes.md#dashboard) [`exec-report`](routes.md#exec-report)
- 고를 때: 월간 규모와 마지막 달의 유입원을 함께 검토할 때.
- 안 쓸 때: 채널별 중복 방문자를 제거할 수 없을 때.
- 파일: [recipes/oss-monthly-visits/index.html](../recipes/oss-monthly-visits/index.html)

| 칸 | 조각 | 역할 | 대안 | 메모 |
|---|---|---|---|---|
| `hero` | [`oss-echarts-line`](../pieces/oss-echarts-line/index.html) | 주인공 | - | 월별 방문 규모를 선으로 잇는다. |
| `note` | [`oss-echarts-donut`](../pieces/oss-echarts-donut/index.html) | 보조 | - | 6월 첫 방문 경로별 비율을 표시한다. |
| `support` | [`oss-echarts-bar-horizontal`](../pieces/oss-echarts-bar-horizontal/index.html) | 보조 | - | 같은 경로를 방문자 수 순으로 정렬한다. |

<a id="oss-order-record"></a>

## oss-order-record

주문 구조와 저장 순서 · Order records and writes

고객과 주문 및 품목 사이의 대응 관계를 표시한다. 주문 접수부터 저장 확인까지 메시지를 시간순으로 잇는다.

- 하는 말: 주문 한 건에는 품목이 하나 이상 포함된다
- 배치: [`two-compare`](layouts.md#two-compare)
- 장 유형: `concept-structure` `how-it-works` `handoff`
- 루트: [`technical-guide`](routes.md#technical-guide) [`lecture`](routes.md#lecture) [`project`](routes.md#project)
- 고를 때: 자료 간 관계와 저장 요청 순서를 함께 설명할 때.
- 안 쓸 때: 인덱스나 물리 저장 방식을 검토할 때.
- 파일: [recipes/oss-order-record/index.html](../recipes/oss-order-record/index.html)

| 칸 | 조각 | 역할 | 대안 | 메모 |
|---|---|---|---|---|
| `side-a` | [`oss-mermaid-er`](../pieces/oss-mermaid-er/index.html) | 주인공 | - | 고객과 주문 및 품목 사이의 대응 관계를 표시한다. |
| `side-b` | [`oss-mermaid-sequence`](../pieces/oss-mermaid-sequence/index.html) | 보조 | - | 주문 접수부터 저장 확인까지 메시지를 시간순으로 잇는다. |

<a id="oss-outreach-response"></a>

## oss-outreach-response

상담 횟수와 신청 건수 · Outreach and applications

지점별 관측값과 전체 회귀선을 겹친다. 같은 지점을 권역별로 나눠 상담 횟수 순으로 잇는다.

- 하는 말: 네 권역 모두 상담 횟수가 많은 지점에서 신청도 많다
- 배치: [`two-compare`](layouts.md#two-compare)
- 장 유형: `relation` `segment-compare`
- 루트: [`chart-report`](routes.md#chart-report) [`analysis`](routes.md#analysis)
- 고를 때: 전체 지점의 관계가 권역 안에서도 나타나는지 볼 때.
- 안 쓸 때: 상담의 인과 효과를 추정할 때.
- 파일: [recipes/oss-outreach-response/index.html](../recipes/oss-outreach-response/index.html)

| 칸 | 조각 | 역할 | 대안 | 메모 |
|---|---|---|---|---|
| `side-a` | [`oss-plot-regression`](../pieces/oss-plot-regression/index.html) | 주인공 | - | 지점별 관측값과 전체 회귀선을 겹친다. |
| `side-b` | [`oss-plot-facet`](../pieces/oss-plot-facet/index.html) | 보조 | - | 같은 지점을 권역별로 나눠 상담 횟수 순으로 잇는다. |

<a id="oss-reading-week"></a>

## oss-reading-week

독서량과 누적 진도 · Daily and cumulative reading

요일마다 새로 읽은 쪽수를 표시한다. 당일까지 읽은 쪽수를 누적한다.

- 하는 말: 금요일까지 읽은 분량은 80쪽이다
- 배치: [`two-compare`](layouts.md#two-compare)
- 장 유형: `example-walk` `main-trend`
- 루트: [`lecture`](routes.md#lecture) [`dashboard`](routes.md#dashboard)
- 고를 때: 하루치와 누적량의 차이를 설명할 때.
- 안 쓸 때: 서로 다른 책의 진도율을 비교할 때.
- 파일: [recipes/oss-reading-week/index.html](../recipes/oss-reading-week/index.html)

| 칸 | 조각 | 역할 | 대안 | 메모 |
|---|---|---|---|---|
| `side-a` | [`oss-xkcd-bar`](../pieces/oss-xkcd-bar/index.html) | 주인공 | - | 요일마다 새로 읽은 쪽수를 표시한다. |
| `side-b` | [`oss-xkcd-line`](../pieces/oss-xkcd-line/index.html) | 보조 | - | 당일까지 읽은 쪽수를 누적한다. |

<a id="oss-release-plan"></a>

## oss-release-plan

배포 일정과 승인 절차 · Release schedule and approval

설계부터 배포까지의 예정 기간을 표시한다. 시험 결과에 따라 배포 또는 수정으로 이어지는 분기를 표시한다.

- 하는 말: 배포는 시험을 통과한 뒤 시작한다
- 배치: [`two-compare`](layouts.md#two-compare)
- 장 유형: `plan` `process` `handoff`
- 루트: [`technical-guide`](routes.md#technical-guide) [`project`](routes.md#project) [`proposal`](routes.md#proposal)
- 고를 때: 계획 날짜와 배포 승인 조건을 함께 공유할 때.
- 안 쓸 때: 여러 제품이 서로 다른 승인 절차를 따를 때.
- 파일: [recipes/oss-release-plan/index.html](../recipes/oss-release-plan/index.html)

| 칸 | 조각 | 역할 | 대안 | 메모 |
|---|---|---|---|---|
| `side-a` | [`oss-mermaid-gantt`](../pieces/oss-mermaid-gantt/index.html) | 주인공 | - | 설계부터 배포까지의 예정 기간을 표시한다. |
| `side-b` | [`oss-mermaid-flowchart`](../pieces/oss-mermaid-flowchart/index.html) | 보조 | - | 시험 결과에 따라 배포 또는 수정으로 이어지는 분기를 표시한다. |

<a id="oss-service-time"></a>

## oss-service-time

점검 시간 분포 · Inspection time distribution

점검 시간을 구간별 건수로 묶는다. 점검 유형별 중앙값과 사분위 범위를 비교한다.

- 하는 말: 정밀 점검은 일반 점검보다 소요 시간의 편차가 크다
- 배치: [`two-compare`](layouts.md#two-compare)
- 장 유형: `distribution` `method-note`
- 루트: [`chart-report`](routes.md#chart-report) [`analysis`](routes.md#analysis)
- 고를 때: 전체 분포의 긴 꼬리가 어느 유형에서 생기는지 확인할 때.
- 안 쓸 때: 유형별 소요 시간을 같은 단위로 잴 수 없을 때.
- 파일: [recipes/oss-service-time/index.html](../recipes/oss-service-time/index.html)

| 칸 | 조각 | 역할 | 대안 | 메모 |
|---|---|---|---|---|
| `side-a` | [`oss-plot-histogram`](../pieces/oss-plot-histogram/index.html) | 주인공 | - | 점검 시간을 구간별 건수로 묶는다. |
| `side-b` | [`oss-plot-box`](../pieces/oss-plot-box/index.html) | 보조 | - | 점검 유형별 중앙값과 사분위 범위를 비교한다. |

<a id="oss-visit-conversion"></a>

## oss-visit-conversion

방문 경로와 신청 전환 · Visit paths and conversion

같은 방문자가 거친 경로를 인원에 비례하는 폭으로 잇는다. 각 단계까지 도달한 방문자 수를 표시한다.

- 하는 말: 방문자 100명 중 80명이 안내를 열고 32명이 신청한다
- 배치: [`two-compare`](layouts.md#two-compare)
- 장 유형: `flow` `cause`
- 루트: [`chart-report`](routes.md#chart-report) [`dashboard`](routes.md#dashboard)
- 고를 때: 유입원별 이동과 단계별 잔존 인원을 함께 확인할 때.
- 안 쓸 때: 방문자 한 명이 여러 경로에 중복 집계될 때.
- 파일: [recipes/oss-visit-conversion/index.html](../recipes/oss-visit-conversion/index.html)

| 칸 | 조각 | 역할 | 대안 | 메모 |
|---|---|---|---|---|
| `side-a` | [`oss-echarts-sankey`](../pieces/oss-echarts-sankey/index.html) | 주인공 | - | 같은 방문자가 거친 경로를 인원에 비례하는 폭으로 잇는다. |
| `side-b` | [`oss-echarts-funnel`](../pieces/oss-echarts-funnel/index.html) | 보조 | - | 각 단계까지 도달한 방문자 수를 표시한다. |

<a id="problem-number-then-leak"></a>

## problem-number-then-leak

문제 숫자와 새는 곳 · Problem number, then where it leaks

왼쪽 큰 숫자 카드로 문제의 크기와 그 숫자가 불어난 흐름을 세우고, 오른쪽 파레토로 그 손실이 어느 사유 몇 개에 몰리는지 짚는 문제 제기 한 장.

- 하는 말: 문제는 이만큼 크고 계속 커지며, 대부분 이 몇 곳에서 샘.
- 배치: [`big-number-with-proof`](layouts.md#big-number-with-proof)
- 장 유형: `problem`
- 루트: [`proposal`](routes.md#proposal) [`pitch`](routes.md#pitch)
- 테마: `fintech`
- 고를 때: 제안·소개 덱 앞쪽에서 풀 문제를 숫자 하나로 세우고 그 숫자가 어디서 생기는지 몇 갈래로 좁혀 보일 때 고름.
- 안 쓸 때: 원인이 고르게 퍼져 몇 갈래에 몰리지 않거나, 문제 숫자가 기간 흐름 없이 한 번 잰 값뿐이면 쓰지 않음.
- 파일: [recipes/problem-number-then-leak/index.html](../recipes/problem-number-then-leak/index.html)

| 칸 | 조각 | 역할 | 대안 | 메모 |
|---|---|---|---|---|
| `number` | [`kpi-card-hero`](../pieces/kpi-card-hero/index.html) | 주인공 | [`block-cover-number`](../pieces/block-cover-number/index.html) [`kpi-card-hero`](../pieces/kpi-card-hero/index.html) | 문제의 크기를 마지막 기간 값으로 세우고 같은 카드 안 막대 띠로 그 값이 불어난 흐름을 보임. 마지막 값이 오른쪽 파레토의 합계와 같아야 함. |
| `proof` | [`pareto-cumulative`](../pieces/pareto-cumulative/index.html) | 보조 | [`treemap-flat`](../pieces/treemap-flat/index.html) [`fishbone-causes`](../pieces/fishbone-causes/index.html) [`block-bridge-steps`](../pieces/block-bridge-steps/index.html) | 같은 기간 손실을 사유별로 나눠 큰 순으로 쌓음. 합계를 왼쪽 마지막 값과 맞추고, tokens로 강조 면을 회청색으로 가라앉혀 왼쪽 카드가 먼저 읽히게 함. |

<a id="process-with-gate"></a>

## process-with-gate

판정과 되돌림이 있는 과정 · Process with a gate and a return path

위 전체 폭에 단계 흐름과 판정 지점, 걸리면 앞 단계로 돌아가는 굵은 되돌림 길을 주인공으로 두고, 아래에 판정에서 통과와 되돌림으로 갈린 양과 판정 기준 3줄을 붙인 한 장.

- 하는 말: 일은 이 순서로 가고, 이 지점에서 판정해 걸리면 이 단계로 되돌아감. 되돌아가는 양은 이만큼임.
- 배치: [`hero-top-support-note`](layouts.md#hero-top-support-note)
- 장 유형: `process`
- 루트: [`lecture`](routes.md#lecture) [`project`](routes.md#project)
- 테마: `plain`
- 고를 때: 강의에서 과정을 가르치되 그 안의 판정 지점과 실패 때 어디로 돌아가는지를 같이 보여야 할 때 고름.
- 안 쓸 때: 되돌림이 없는 곧은 과정이면 쓰지 않고 how-it-works나 steps-strip을 씀. 판정이 둘 이상이면 장을 나눔.
- 파일: [recipes/process-with-gate/index.html](../recipes/process-with-gate/index.html)

| 칸 | 조각 | 역할 | 대안 | 메모 |
|---|---|---|---|---|
| `hero` | [`loop-reject-retry`](../pieces/loop-reject-retry/index.html) | 주인공 | [`state-machine-exception`](../pieces/state-machine-exception/index.html) [`gate-pipeline-stages`](../pieces/gate-pipeline-stages/index.html) [`approval-pin-curve`](../pieces/approval-pin-curve/index.html) | 단계 5개를 한 줄로 잇고 판정 단계를 마름모로, 걸렸을 때 돌아가는 길을 굵은 강조 면으로 그림. 되돌림이 닿는 단계가 판정 기준이 고치라는 단계와 같아야 함. |
| `support` | [`unit-tokens-routing`](../pieces/unit-tokens-routing/index.html) | 보조 | [`unit-dots-people-share`](../pieces/unit-dots-people-share/index.html) [`bar-single-accent`](../pieces/bar-single-accent/index.html) [`fanout-return-ledger`](../pieces/fanout-return-ledger/index.html) | 판정에 들어온 전체를 점 하나 = 1건으로 판정 줄기에서 통과·되돌림 갈래로 나눔. 되돌림 갈래에 focus, 갈래 이름은 주인공의 되돌림 길과 같은 말. tokens --accent를 주인공 강조색의 옅은 색으로 둬 같은 길임을 잇되 주인공보다 가라앉힘. 숫자는 갈래 면 안에 들어감. |

<a id="question-scene"></a>

## question-scene

오늘의 질문 장면 · Question scene

같은 입력을 여러 번 넣은 결과가 갈리는 장면 둘을 나란히 보이고, 아래 띠에 그 장면이 남기는 질문 1문장을 크게 세워 수업을 여는 한 장.

- 하는 말: 같은 입력인데 결과가 이렇게 갈림. 오늘은 그 이유를 묻는 시간임.
- 배치: [`question-band-pair`](layouts.md#question-band-pair)
- 장 유형: `question`
- 루트: [`lecture`](routes.md#lecture)
- 테마: `plain`
- 고를 때: 강의 첫머리에서 수강생이 당연하다고 여기는 것과 다른 현상을 두 장면으로 보이고 오늘 다룰 질문을 세울 때 고름.
- 안 쓸 때: 그 장에서 답이나 원인까지 말해야 하면 쓰지 않음. 두 장면의 반복 횟수가 다르면 비교가 흐려지니 맞춘 뒤 씀.
- 파일: [recipes/question-scene/index.html](../recipes/question-scene/index.html)

| 칸 | 조각 | 역할 | 대안 | 메모 |
|---|---|---|---|---|
| `hero` | [`tile-grid-repeat-trials`](../pieces/tile-grid-repeat-trials/index.html) | 주인공 | [`same-input-three-runs`](../pieces/same-input-three-runs/index.html) [`photo-pair-verdict`](../pieces/photo-pair-verdict/index.html) | 같은 문의 한 문장을 24번 넣은 결과를 칸 하나씩 깔고, 드물게 나온 분류를 강조 칸과 오른쪽 면의 횟수로 세움. 장에서 가장 큰 숫자는 이 면의 횟수 하나. |
| `side` | [`unit-dot-histogram`](../pieces/unit-dot-histogram/index.html) | 보조 | [`unit-pictograph-one-in-n`](../pieces/unit-pictograph-one-in-n/index.html) [`compare-two-conditions-score`](../pieces/compare-two-conditions-score/index.html) | 같은 현상을 다른 일(요약)에서 한 번 더 보임. 표식 합이 주인공과 같은 24번이 되게 맞추고, 칸 tokens로 강조색을 회색으로 가라앉힘. |

<a id="rank-and-why"></a>

## rank-and-why

순위 변화와 이유 · Rank change and why

왼쪽 순위 흐름 그림으로 한 항목이 뒤집힌 경로를 보이고, 오른쪽 글 칸에 결론 1문장과 이유 3줄을 두는 한 장.

- 하는 말: 순위가 이렇게 뒤집혔고, 이유는 이 세 가지임.
- 배치: [`hero-left-note-right`](layouts.md#hero-left-note-right)
- 고를 때: 값보다 순서가 결론이고, 순위가 바뀐 까닭을 세 줄 안팎으로 짚어야 할 때 고름.
- 안 쓸 때: 이유가 그림에 이미 보이거나 네 줄을 넘으면 쓰지 않고, 순위 사이 값 차이가 요점이면 선 차트 조합을 씀.
- 파일: [recipes/rank-and-why/index.html](../recipes/rank-and-why/index.html)

| 칸 | 조각 | 역할 | 대안 | 메모 |
|---|---|---|---|---|
| `hero` | [`bump-rank-change`](../pieces/bump-rank-change/index.html) | 주인공 | - | 순위가 바뀐 항목 하나를 강조하고, 시점은 바뀐 시점들이 다 들어가게 잡음. 옆 note 칸에 결론 1문장과 이유 3줄을 글로 씀. |

<a id="recap-structure-map"></a>

## recap-structure-map

정리 구조도 · Recap structure map

한 회차에서 다룬 주제를 가운데 주제와 가지로 펼친 마인드맵을 주인공으로 두고, 오른쪽에 다음 시간 한 문장과 전체 과정에서 지금 위치를 짚는 오르는 길을 붙인 한 장.

- 하는 말: 오늘 다룬 것은 이 갈래들이고 가장 큰 갈래는 이것임. 다음 시간은 여기로 이어짐.
- 배치: [`hero-left-stack-right`](layouts.md#hero-left-stack-right)
- 장 유형: `recap-structure`
- 루트: [`lecture`](routes.md#lecture)
- 테마: `fintech`
- 고를 때: 강의 끝에서 그 회차 주제를 한 그림으로 묶고 다음 시간으로 넘기는 정리 장에서 고름.
- 안 쓸 때: 가지가 8개를 넘거나 회차가 하나뿐인 특강이면 쓰지 않음. 정리할 것이 순서라면 process 장을 씀.
- 파일: [recipes/recap-structure-map/index.html](../recipes/recap-structure-map/index.html)

| 칸 | 조각 | 역할 | 대안 | 메모 |
|---|---|---|---|---|
| `hero` | [`mindmap-branches`](../pieces/mindmap-branches/index.html) | 주인공 | [`hub-ring-roles`](../pieces/hub-ring-roles/index.html) [`branch-tree-values`](../pieces/branch-tree-values/index.html) [`tree-dendrogram`](../pieces/tree-dendrogram/index.html) | 가운데에 회차 이름, 가지마다 그 회차에서 다룬 주제 목록을 넣고 가장 큰 가지를 강조 면으로 펼침. 가지 이름은 강의 장 제목과 같은 말로 씀. |
| `support` | [`rising-path-agenda`](../pieces/rising-path-agenda/index.html) | 보조 | [`block-agenda-steps`](../pieces/block-agenda-steps/index.html) [`level-stair-you-are-here`](../pieces/level-stair-you-are-here/index.html) | 전체 과정 회차를 오르는 길로 놓고 지금 회차를 고리로 짚음. 오른쪽 위 글의 다음 시간이 이 길의 다음 지점과 같아야 하고 칸 tokens로 강조를 가라앉힘. |

<a id="relation-scatter-outliers"></a>

## relation-scatter-outliers

두 지표의 관계와 벗어난 곳 · Relation with an outlier

위 전체 폭 산점도에 추세선을 긋고 가장 멀리 벗어난 점 하나를 짚은 뒤, 아래 세 칸에서 그 점이 언제부터, 무엇 때문에, 어떤 상태인지 받치는 한 장.

- 하는 말: 두 지표는 대체로 이렇게 같이 움직이는데 여기 한 곳만 크게 벗어났고, 그 까닭은 이것임.
- 배치: [`hero-top-three-below`](layouts.md#hero-top-three-below)
- 장 유형: `relation`
- 루트: [`analysis`](routes.md#analysis)
- 테마: `fintech`
- 고를 때: 두 지표가 함께 움직이는 관계를 먼저 보이고, 그 관계에서 벗어난 한 곳을 골라 까닭까지 짚는 분석 장에서 고름.
- 안 쓸 때: 관계 자체가 약해 추세선이 뜻이 없거나 벗어난 곳이 셋 이상 같은 무게면 쓰지 않음. 벗어난 곳을 풀 자료가 없으면 note-left-hero-right에 산점도 하나만 둠.
- 파일: [recipes/relation-scatter-outliers/index.html](../recipes/relation-scatter-outliers/index.html)

| 칸 | 조각 | 역할 | 대안 | 메모 |
|---|---|---|---|---|
| `hero` | [`scatter-trend-outliers`](../pieces/scatter-trend-outliers/index.html) | 주인공 | [`bubble-three-measures`](../pieces/bubble-three-measures/index.html) [`hexbin-density`](../pieces/hexbin-density/index.html) | 모든 센터를 점으로 찍고 추세선에서 가장 멀리 벗어난 센터 하나를 면으로 세워 추세 대비 차이를 넣음. |
| `support-1` | [`sparkline-strip`](../pieces/sparkline-strip/index.html) | 보조 | [`line-short-points`](../pieces/line-short-points/index.html) | 벗어난 센터 하나의 같은 지표를 시간으로 펼쳐 언제부터 벗어났는지 보임. 끝 값이 산점도의 점과 같아야 함. |
| `support-2` | [`segmented-share-bar`](../pieces/segmented-share-bar/index.html) | 보조 | [`pie-few-parts`](../pieces/pie-few-parts/index.html) | 같은 값을 비용 항목으로 쪼개 무엇이 끌어올렸는지 보임. 합계가 산점도 값과 같아야 함. |
| `support-3` | [`gauge-arc-target`](../pieces/gauge-arc-target/index.html) | 보조 | [`bar-progress-to-target`](../pieces/bar-progress-to-target/index.html) | 벗어난 까닭으로 짚는 운영 상태 하나를 목표 대비로 보임. |

<a id="scale-compare-units"></a>

## scale-compare-units

낱개 표식 크기·몫 비교 · Size and share with unit marks

점 하나 = 1명인 반원 좌석 두 개를 같은 점 간격으로 나란히 놓아 두 집단의 크기와 그 안의 몫을 한눈에 보이고, 옆 칸에 읽는 법 3줄을 붙인 한 장.

- 하는 말: 두 대상은 크기가 이만큼 다르고, 그 안에서 차지하는 몫은 이렇게 다름.
- 배치: [`hero-left-note-right`](layouts.md#hero-left-note-right)
- 장 유형: `compare`
- 루트: [`lecture`](routes.md#lecture) [`analysis`](routes.md#analysis)
- 테마: `plain`
- 고를 때: 강의의 비교 장에서 크기가 다른 두 대상을 같은 낱개 단위로 놓아 「많다」와 「비율이 높다」를 구분해 가르칠 때 고름.
- 안 쓸 때: 두 대상의 단위가 다르거나 한쪽이 600을 넘어 점이 너무 작아지면 쓰지 않고 몫만 비교하는 unit-waffle-multiples를 씀.
- 파일: [recipes/scale-compare-units/index.html](../recipes/scale-compare-units/index.html)

| 칸 | 조각 | 역할 | 대안 | 메모 |
|---|---|---|---|---|
| `hero` | [`unit-dots-two-groups`](../pieces/unit-dots-two-groups/index.html) | 주인공 | [`unit-parliament-seats`](../pieces/unit-parliament-seats/index.html) [`scale-contrast-small-vs-large`](../pieces/scale-contrast-small-vs-large/index.html) [`unit-blocks-two-languages`](../pieces/unit-blocks-two-languages/index.html) | 두 집단을 같은 점 간격의 반원으로 놓아 크기 차이가 넓이로 보이고, 칠한 점으로 몫을 보임. 칠한 점이 더 많은 쪽이 강조되니 제목이 그 쪽 인원을 먼저 말하게 씀. |

<a id="schedule-and-status"></a>

## schedule-and-status

일정과 항목별 진척 · Schedule and status

위에 담당별 일정과 오늘 위치를 길게 두고 아래 두 칸에 지금 구간의 항목별 진척과 구성을 보이는 한 장.

- 하는 말: 일정은 여기까지 왔고, 항목별 진척은 이럼
- 배치: [`dash-timeline-detail`](layouts.md#dash-timeline-detail)
- 고를 때: 진행 중인 프로젝트의 일정 위치와 항목별 진척을 한 장으로 보고할 때 고름.
- 안 쓸 때: 선후 의존 화살표가 요점이거나 아래 두 칸이 지금 구간과 묶이지 않으면 쓰지 않음.
- 파일: [recipes/schedule-and-status/index.html](../recipes/schedule-and-status/index.html)

| 칸 | 조각 | 역할 | 대안 | 메모 |
|---|---|---|---|---|
| `hero` | [`gantt-lanes`](../pieces/gantt-lanes/index.html) | 주인공 | - | 레인 3-4개. 칸 높이가 낮아 마일스톤은 비우고 마감은 막대 글에 넣음. range 칸에 구간 이름과 아래 두 칸의 측정 항목. 강조색은 아래 가장 늦은 항목 한 곳에만 두므로 오늘 선은 tokens로 글자색 |
| `detail-1` | [`bar-single-accent`](../pieces/bar-single-accent/index.html) | 보조 | - | 항목별 진척률. 가장 늦은 항목에 focus |
| `detail-2` | [`stacked-bar-100`](../pieces/stacked-bar-100/index.html) | 보조 | - | 같은 항목의 상태 구성비. 강조 구간은 tokens로 글자색 계열로 낮춤. range 칸에 구간 순서를 글로 적음 |

<a id="scope-structure-tree"></a>

## scope-structure-tree

범위 구조와 이번에 다루는 곳 · Scope tree and this phase

위 띠에 전체 범위의 갈래별 몫을 한 줄로 깔고, 아래에 범위를 가운데 주제에서 갈래로 펼쳐 이번 차수가 다루는 갈래 하나만 강조 면으로 뻗어 항목까지 담는 한 장.

- 하는 말: 전체 범위는 이렇게 생겼고, 이번에는 이 갈래만 다룸.
- 배치: [`kpi-row-hero-below`](layouts.md#kpi-row-hero-below)
- 장 유형: `scope-structure`
- 루트: [`project`](routes.md#project)
- 테마: `fintech`
- 고를 때: 프로젝트 착수 보고에서 전체 범위의 모양을 먼저 보이고 이번 차수가 그중 어디를 다루는지 정할 때 고름.
- 안 쓸 때: 범위가 갈래 없이 한 줄 목록이면 쓰지 않고, 일정이 결론이면 plan 장의 조합을 씀. 범위 안과 밖 경계를 따로 밝혀야 하면 window-boundary-in-out을 옆 장에 둠.
- 파일: [recipes/scope-structure-tree/index.html](../recipes/scope-structure-tree/index.html)

| 칸 | 조각 | 역할 | 대안 | 메모 |
|---|---|---|---|---|
| `kpi-band` | [`segmented-share-bar`](../pieces/segmented-share-bar/index.html) | 보조 | [`treemap-flat`](../pieces/treemap-flat/index.html) | 전체 범위를 문서량으로 한 줄에 나눠 이번 갈래가 전체에서 얼마인지 먼저 세움. 강조는 가라앉힘. |
| `hero` | [`mindmap-branches`](../pieces/mindmap-branches/index.html) | 주인공 | [`tree-dendrogram`](../pieces/tree-dendrogram/index.html) [`folder-tree-indent`](../pieces/folder-tree-indent/index.html) [`sunburst-levels`](../pieces/sunburst-levels/index.html) [`nest-concentric-scope`](../pieces/nest-concentric-scope/index.html) | 전체 범위를 가운데 주제에서 갈래로 펼치고 이번 차수가 다루는 갈래 하나만 강조 면으로 뻗어 항목을 담음. |

<a id="segment-compare-multiples"></a>

## segment-compare-multiples

묶음별 같은 그림 여러 개 · Segment small multiples

위 띠에 전체 합계 흐름을 한 줄로 깔고, 아래에 묶음마다 같은 눈금의 작은 선 그림을 늘어놓아 혼자 다르게 꺾인 묶음 하나를 크게 펼치는 한 장.

- 하는 말: 묶음마다 같은 잣대로 놓고 보면 대부분 같은 길을 가는데, 이 묶음만 다르게 움직임.
- 배치: [`kpi-row-hero-below`](layouts.md#kpi-row-hero-below)
- 장 유형: `segment-compare`
- 루트: [`analysis`](routes.md#analysis) [`dashboard`](routes.md#dashboard)
- 테마: `news`
- 고를 때: 지역·채널·고객층처럼 같은 지표를 묶음마다 나눠 볼 때, 한 그림에 겹치면 엉키는 선을 같은 눈금으로 나란히 놓고 다른 묶음 하나를 짚을 때 고름.
- 안 쓸 때: 묶음이 둘뿐이면 two-compare를 쓰고, 묶음끼리 크기 순위가 결론이면 막대 하나로 끝냄.
- 파일: [recipes/segment-compare-multiples/index.html](../recipes/segment-compare-multiples/index.html)

| 칸 | 조각 | 역할 | 대안 | 메모 |
|---|---|---|---|---|
| `kpi-band` | [`sparkline-strip`](../pieces/sparkline-strip/index.html) | 보조 | [`segmented-share-bar`](../pieces/segmented-share-bar/index.html) [`kpi-card-hero`](../pieces/kpi-card-hero/index.html) | 묶음을 모두 더한 전체 흐름을 한 줄로 먼저 깔아 아래에서 한 묶음만 거꾸로 감을 대비시킴. 아래 그림 값의 합과 같아야 하고 강조는 가라앉힘. |
| `hero` | [`small-multiples-lines`](../pieces/small-multiples-lines/index.html) | 주인공 | [`tile-map-sparklines`](../pieces/tile-map-sparklines/index.html) [`unit-waffle-multiples`](../pieces/unit-waffle-multiples/index.html) [`horizon-many-series`](../pieces/horizon-many-series/index.html) | 묶음마다 같은 꼴 작은 선 그림을 깔고 혼자 꺾인 묶음 하나를 크게 키워 고점 대비 빠진 몫을 넣음. |

<a id="status-progress-risk"></a>

## status-progress-risk

진척 현황과 가장 큰 위험 · Progress status and the top risk

위 띠에 전체 과제 상태를 한 줄로 깔고, 가운데에 영역별 과제 점으로 가장 뒤처진 영역을 키운 뒤, 옆 두 칸에 차분하게 가라앉힌 계획 대비 누적과 위험 영역의 계획 대비 진척을 받치는 한 장.

- 하는 말: 전체는 이만큼 왔고 계획과는 이만큼 벌어졌으며, 가장 큰 위험은 이 영역임.
- 배치: [`dash-kpi-main-side`](layouts.md#dash-kpi-main-side)
- 장 유형: `status` `risk`
- 루트: [`project`](routes.md#project) [`exec-report`](routes.md#exec-report)
- 테마: `fintech`
- 고를 때: 프로젝트 진행 보고에서 전체 진척을 한 번에 세우고, 그중 일정을 가장 위협하는 영역 하나를 같은 장에서 위험으로 짚을 때 고름.
- 안 쓸 때: 일정 막대가 결론이면 schedule-and-status를 쓰고, 위험이 여럿이고 무게가 같으면 위험 목록 장을 따로 둠.
- 파일: [recipes/status-progress-risk/index.html](../recipes/status-progress-risk/index.html)

| 칸 | 조각 | 역할 | 대안 | 메모 |
|---|---|---|---|---|
| `kpi-band` | [`segmented-share-bar`](../pieces/segmented-share-bar/index.html) | 보조 | - | 전체 과제를 상태별 몫 한 줄로 깔아 진척 수준을 먼저 세움. calm으로 강조 면을 중립색으로, tokens --num-align split과 --num-label-size 18로 이름이 띠 위 끝에 붙지 않게 함. 합계가 가운데 그림의 과제 수와 같아야 함. |
| `hero` | [`unit-checklist-progress`](../pieces/unit-checklist-progress/index.html) | 주인공 | [`bar-progress-to-target`](../pieces/bar-progress-to-target/index.html) [`gantt-today-progress`](../pieces/gantt-today-progress/index.html) | 과제 하나를 점 하나로 영역마다 쌓아 남은 점이 가장 많은 영역을 키움. 이 영역이 장의 위험. |
| `side-1` | [`line-actual-vs-plan`](../pieces/line-actual-vs-plan/index.html) | 보조 | [`sparkline-strip`](../pieces/sparkline-strip/index.html) [`bar-progress-to-target`](../pieces/bar-progress-to-target/index.html) | 전체 누적을 계획선과 겹쳐 벌어진 양을 보임. calm으로 강조 면을 가라앉힘. 끝 값이 위 띠의 끝남과 같아야 함. |
| `side-2` | [`gauge-arc-target`](../pieces/gauge-arc-target/index.html) | 보조 | [`bar-single-accent`](../pieces/bar-single-accent/index.html) | 위험 영역 하나의 진척을 이번 주 계획과 견줌. calm. 가운데 그림의 끝난 수/전체 수와 맞아야 함. |

<a id="structure-then-sequence"></a>

## structure-then-sequence

구조와 요청 순서 · Structure, then sequence

왼쪽에 층 구조를 크게 두고 오른쪽 칸에 요청 한 건이 그 층들을 지나는 순서를 시퀀스 도해로 붙이는 한 장.

- 하는 말: 구조는 이렇게 쌓여 있고, 요청 한 건은 이렇게 지나감
- 배치: [`hero-left-note-right`](layouts.md#hero-left-note-right)
- 고를 때: 시스템이나 조직의 층 구조를 보이면서 대표 요청 한 건이 그 층들을 어떤 순서로 지나는지 함께 설명할 때 고름.
- 안 쓸 때: 층을 건너뛰는 연결이 많거나 시퀀스 참여자가 4개 이상이면 쓰지 않음.
- 파일: [recipes/structure-then-sequence/index.html](../recipes/structure-then-sequence/index.html)

| 칸 | 조각 | 역할 | 대안 | 메모 |
|---|---|---|---|---|
| `hero` | [`layered-architecture`](../pieces/layered-architecture/index.html) | 주인공 | - | 3-5층, 요점 층에 focus |
| `note` | [`sequence-two-lifelines`](../pieces/sequence-two-lifelines/index.html) | 보조 | - | 위에 제목과 설명 1줄, 아래에 주인공과 같은 높이로 참여자 2-3개·메시지 4-5개 시퀀스. 강조색은 구조도에만 두고 시퀀스는 글자색 계열 tokens |

<a id="target-gap-with-laggards"></a>

## target-gap-with-laggards

목표 대비와 뒤처진 항목 · Target gap with laggards

왼쪽 위 큰 칸에 항목별 목표 달성률을 정렬해 가장 못 미친 항목을 강조하고, 오른쪽 위에 전체 달성률, 아래 넓은 띠에 모자란 양을 항목별 몫으로 나눠 미달 항목이 그 몫을 얼마나 차지하는지 보이는 한 장.

- 하는 말: 전체는 목표에 이만큼 못 미쳤고, 모자란 몫은 대부분 이 항목들에서 나옴.
- 배치: [`dash-two-by-two-lead`](layouts.md#dash-two-by-two-lead)
- 장 유형: `target-gap`
- 루트: [`exec-report`](routes.md#exec-report) [`dashboard`](routes.md#dashboard)
- 테마: `fintech`
- 고를 때: 임원 실적 보고에서 목표 대비 전체 수준과 함께, 목표를 못 채운 원인이 특정 항목 몇 개에 몰려 있음을 한 장에 보일 때 고름.
- 안 쓸 때: 항목이 4개 이하이거나 모든 항목이 고르게 못 미쳐 몰림이 없으면 쓰지 않고 gap-to-target을 씀. 목표가 없는 값이면 쓰지 않음.
- 파일: [recipes/target-gap-with-laggards/index.html](../recipes/target-gap-with-laggards/index.html)

| 칸 | 조각 | 역할 | 대안 | 메모 |
|---|---|---|---|---|
| `hero` | [`bar-progress-to-target`](../pieces/bar-progress-to-target/index.html) | 주인공 | [`bullet-target-progress`](../pieces/bullet-target-progress/index.html) [`radial-bar-goals`](../pieces/radial-bar-goals/index.html) [`block-kpi-fill`](../pieces/block-kpi-fill/index.html) | 항목 5-10개의 달성률. 가장 못 미친 항목에 focus, sub에 그 항목의 목표와 실적을 적음. 칸 높이가 330px 아래면 막대 이름이 숨으므로 위 줄을 키움. |
| `side-1` | [`gauge-arc-target`](../pieces/gauge-arc-target/index.html) | 보조 | [`line-actual-vs-plan`](../pieces/line-actual-vs-plan/index.html) [`block-target-fill`](../pieces/block-target-fill/index.html) | 항목 합계의 달성률 하나. 주인공 항목 목표 합과 실적 합에서 계산해 맞춤. 게이지 값 글자도 강조색이라 tokens에 --accent를 회청색으로 넣음. |
| `side-2` | [`segmented-share-bar`](../pieces/segmented-share-bar/index.html) | 보조 | [`treemap-flat`](../pieces/treemap-flat/index.html) [`pie-few-parts`](../pieces/pie-few-parts/index.html) | 모자란 양(목표 − 실적)을 항목별 몫으로 나눈 띠. 미달 항목 1-2개를 한 칸으로 묶어 focus, 나머지는 2-3칸으로 묶어 6칸 안에 둠. 칸 합 = 전체 모자란 양. |

<a id="traction-growth-proof"></a>

## traction-growth-proof

성장 추이와 근거 지표 · Growth trend with proof metrics

위 전체 폭 쌓은 면으로 매출이 어느 갈래에서 불어났는지 보이고, 아래 띠 선 3개로 그 성장이 일회성이 아님을 받치는 유지율·전환율·이탈률을 같은 기간으로 붙이는 성장 추이 한 장.

- 하는 말: 매출이 이만큼 자랐고 그 성장은 이 갈래에서 나오며, 유지·전환·이탈 지표가 그 성장을 받침.
- 배치: [`hero-top-three-below`](layouts.md#hero-top-three-below)
- 장 유형: `traction`
- 루트: [`pitch`](routes.md#pitch) [`exec-report`](routes.md#exec-report)
- 테마: `glow`
- 고를 때: 투자자·파트너용 소개 덱에서 성장 곡선 하나를 크게 보이고, 그 성장이 남는 성장임을 지표 3개로 받칠 때 고름.
- 안 쓸 때: 기간이 8개 이하면 주인공을 bar-stacked-periods로 바꾸고, 근거 지표가 기간 흐름 없이 한 번 잰 값뿐이면 쓰지 않음.
- 파일: [recipes/traction-growth-proof/index.html](../recipes/traction-growth-proof/index.html)

| 칸 | 조각 | 역할 | 대안 | 메모 |
|---|---|---|---|---|
| `hero` | [`area-stacked-total`](../pieces/area-stacked-total/index.html) | 주인공 | [`bar-stacked-periods`](../pieces/bar-stacked-periods/index.html) [`bar-columns-period`](../pieces/bar-columns-period/index.html) [`line-index-rebased`](../pieces/line-index-rebased/index.html) | 요금제·제품 갈래별 매출을 기간마다 쌓아 총량 선을 보이고, 가장 크게 불어난 갈래를 맨 위 강조 층으로 둠. |
| `support-1` | [`sparkline-strip`](../pieces/sparkline-strip/index.html) | 보조 | [`cohort-retention-grid`](../pieces/cohort-retention-grid/index.html) [`line-short-points`](../pieces/line-short-points/index.html) | 기존 고객 매출 유지율. 위 차트와 같은 기간, 끝 값과 1년 전 값을 deltaText로. tokens로 끝 알약을 가라앉힘. |
| `support-2` | [`sparkline-strip`](../pieces/sparkline-strip/index.html) | 보조 | - | 새 고객 유입의 질을 보이는 전환율. 같은 기간과 같은 가라앉힌 tokens. |
| `support-3` | [`sparkline-strip`](../pieces/sparkline-strip/index.html) | 보조 | - | 이탈률처럼 낮을수록 좋은 지표 1개를 둬 근거가 한쪽으로만 쏠리지 않게 함. |

<a id="where-it-leaks"></a>

## where-it-leaks

새는 단계 짚기 · Where it leaks

왼쪽 글 칸에 가장 많이 빠지는 단계와 할 일을 먼저 적고, 오른쪽 깔때기로 그 단계를 증명하는 한 장.

- 하는 말: 이 단계에서 가장 많이 빠짐.
- 배치: [`note-left-hero-right`](layouts.md#note-left-hero-right)
- 고를 때: 단계를 거치며 사람이 줄어드는 과정에서 한 구간을 짚고 바로 할 일을 붙일 때 고름.
- 안 쓸 때: 단계가 일곱 개를 넘거나 흐름이 갈래로 나뉘면 쓰지 않고 flow-of-volume을 씀.
- 파일: [recipes/where-it-leaks/index.html](../recipes/where-it-leaks/index.html)

| 칸 | 조각 | 역할 | 대안 | 메모 |
|---|---|---|---|---|
| `hero` | [`funnel-stage-drop`](../pieces/funnel-stage-drop/index.html) | 주인공 | - | 4-6단계로 줄이고 가장 많이 빠지는 구간이 저절로 강조되게 둠. 옆 note 칸에 결론과 할 일 2-3줄을 글로 씀. |
