# 조각 전체 · Piece catalog

색인에서 `scripts/build-docs.mjs`로 만든 문서다. 손으로 고치지 않는다.

조각 476개를 첫째 질문으로 묶었다. 한 조각이 질문 둘에 답하면 첫째 질문 절에만 싣고 질문 칸에 둘 다 적는다. 갈래는 테마를 바꿔 쓰는 조각 228, 블록 포스터 24, 낱개 표식 25, 덱 인포그래픽 48, 초기 조각 151이다. 갈래 설명은 [README](../README.ko.md#조각-갈래)에 있다.

## 목차

- [비교 · Comparison](#comparison) (49)
- [순위 · Ranking](#ranking) (12)
- [편차 · Deviation](#deviation) (21)
- [추이 · Change over time](#change-over-time) (47)
- [구성 · Part-to-whole](#part-to-whole) (47)
- [분포 · Distribution](#distribution) (35)
- [관계 · Relationship](#relationship) (32)
- [흐름 · Flow](#flow) (35)
- [연결 · Connection](#connection) (14)
- [위계 · Hierarchy](#hierarchy) (24)
- [공간 · Spatial](#spatial) (14)
- [일정 · Schedule](#schedule) (19)
- [과정·구조 · Process and structure](#process-and-structure) (73)
- [개념 비교 · Concept comparison](#concept-comparison) (37)
- [단일 수치 · Single number](#single-number) (17)
- [예시 · Examples](#examples) (15)

<a id="comparison"></a>

## 비교 · Comparison (49)

| 조각 | 이름 | 한 줄 | 데이터 꼴 | 질문 | 갈래 |
|---|---|---|---|---|---|
| [`balance-scale-equal`](../pieces/balance-scale-equal/index.html) | 저울 비교 | 같은 기간의 비용과 절감액을 수평 저울 양쪽 접시에 새겨 균형을 보여 줌 | two-points | 비교, 편차 | 덱 인포그래픽 |
| [`bar-grouped-series`](../pieces/bar-grouped-series/index.html) | 범주별 계열 2-4개 묶은 막대 | 범주마다 계열 2-4개를 나란히 세우고 결론 묶음만 넓게 벌려 가장 크게 벌어진 두 막대 꼭대기 안에 값을 넣는 묶은 세로 막대 | category-series | 비교 | 테마를 바꿔 쓰는 조각 |
| [`bar-overlap-prior-period`](../pieces/bar-overlap-prior-period/index.html) | 전기 윤곽 위에 겹친 이번 기 막대 | 항목마다 전기를 같은 길이 점선 윤곽으로 깔고 이번 기 막대를 겹쳐, 윤곽을 넘어선 한 항목만 왼쪽에 크게 세워 막대 끝 안에 증감률을 넣는 겹친 막대 | two-points | 비교, 편차 | 테마를 바꿔 쓰는 조각 |
| [`bar-single-accent`](../pieces/bar-single-accent/index.html) | 한 막대 강조 가로 막대 | 회색 막대들 속 한 막대만 강조색으로 칠해 제목이 말하는 항목 하나를 가리키는 가로 막대 차트 | - | 비교, 순위 | 테마를 바꿔 쓰는 조각 |
| [`base-bar-3d`](../pieces/base-bar-3d/index.html) | 3차원 막대 | 같은 바닥면에 세운 입체 기둥의 높이로 분기별 출고량을 비교함 | - | 비교 | 초기 조각 |
| [`base-highlight-table`](../pieces/base-highlight-table/index.html) | 강조 표 | 접수 건수를 셀에 적고 같은 척도로 명도를 매긴다. | - | 비교 | 초기 조각 |
| [`base-proportional-symbol`](../pieces/base-proportional-symbol/index.html) | 비례 면적 | 채널별 문의 건수를 원 넓이로 비교한다. | - | 비교 | 초기 조각 |
| [`base-tally`](../pieces/base-tally/index.html) | 바를 정 자 집계 | 항목별 관찰 횟수를 바를 정 자의 획으로 기록하는 집계표 | - | 비교 | 초기 조각 |
| [`base-word-cloud`](../pieces/base-word-cloud/index.html) | 독서 모임 후기에서 자주 나온 단어 | 자주 등장하는 단어를 큰 글씨로 배치한 단어 구름 | - | 비교 | 초기 조각 |
| [`before-after-split`](../pieces/before-after-split/index.html) | 좌우 분할 전후 비교 장면 | 화면을 반으로 나눠 같은 항목 3-5개가 바뀌기 전과 뒤의 값·막대·상태를 나란히 놓고 뒤쪽만 강조색으로 칠하는 장면 | - | 비교, 편차 | 초기 조각 |
| [`block-bars-bleed`](../pieces/block-bars-bleed/index.html) | 결론 비중 숫자와 판 끝까지 닿는 가로 막대 | 1위 항목의 비중을 숫자로 세우고 옆에 판 오른쪽 끝까지 뻗는 가로 막대와 눈금, 나머지 합계 기준선을 붙인다. | category-value | 비교, 순위 | 블록 포스터 |
| [`block-before-after-halves`](../pieces/block-before-after-halves/index.html) | 좌우 대칭 전후 숫자와 같은 축 위 두 막대 | 전과 후 숫자를 1~6단과 7~12단에 대칭으로 세우고 아래 같은 축 위 두 막대에 차이 치수선과 감소 폭을 표시한다. | two-points | 비교, 편차 | 블록 포스터 |
| [`block-grouped-poster`](../pieces/block-grouped-poster/index.html) | 뒤집힌 한 범주의 격차를 숫자로 세운 두 계열 가로 막대 면 | 범주마다 두 계열을 0 기준선에서 뻗은 가로 막대 두 줄로 그리고, 둘째 계열이 앞선 범주의 격차를 왼쪽 단 숫자로 세운다. | category-series | 비교 | 블록 포스터 |
| [`compare-numbers-board`](../pieces/compare-numbers-board/index.html) | 대상 2-3 × 같은 지표, 지표별 막대 | 대상 2-3개를 행, 지표를 열로 놓고 지표마다 눈금을 따로 둔 짧은 막대로 비교해, 지표마다 이긴 막대만 강조 면으로 칠하고 그 끝 안에 값을 넣는 비교판 | options | 비교, 개념 비교 | 테마를 바꿔 쓰는 조각 |
| [`dumbbell-gap`](../pieces/dumbbell-gap/index.html) | 간격 강조 덤벨 차트 | 한 줄에 두 값을 빈 원과 채운 원으로 찍고 사이를 이어 간격을 선 위에 적으며, 간격이 가장 큰 행만 굵은 강조 띠와 큰 숫자로 짚는 덤벨 차트 | - | 비교, 편차 | 초기 조각 |
| [`error-bars-ci`](../pieces/error-bars-ci/index.html) | 신뢰구간 오차 막대 | 집단마다 신뢰구간을 가는 캡슐로, 평균을 캡슐을 가로지르는 선과 흰 고리로 그림. 구간이 서로 겹치지 않는 쌍 하나를 골라 평균이 높은 쪽 구간만 강조 줄기로 칠하고, 줄기 위 끝에 붙은 받침 면 안에 두 평균의 차를 넣음. 낮은 쪽 구간 위 끝에서 그은 점선과 작은 글로 두 구간 사이 빈틈을 보이는 차트 | intervals | 비교, 분포 | 테마를 바꿔 쓰는 조각 |
| [`illustrated-price-stack`](../pieces/illustrated-price-stack/index.html) | 삽화 전후 대비 | 두 견적의 권당 단가를 책등 높이로 비교하고 화살표에 변화율을 표시함 | two-points | 비교, 편차 | 덱 인포그래픽 |
| [`kpi-tiles-countup`](../pieces/kpi-tiles-countup/index.html) | KPI 타일 카운트업 | 핵심 수치 몇 개를 타일로 세우고 결론 수치 하나를 가로 띠로 강조하는 장면 | - | 비교 | 초기 조각 |
| [`line-index-rebased`](../pieces/line-index-rebased/index.html) | 시작 = 100 지수 선 | 규모가 다른 계열을 첫 값 = 100으로 맞춰 함께 그리고, 100에서 가장 멀리 간 선의 끝을 꼬리표 판으로 이어 그 안에 끝 지수를 넣는 선 차트 | time-series | 비교, 추이 | 테마를 바꿔 쓰는 조각 |
| [`line-yoy-overlay`](../pieces/line-yoy-overlay/index.html) | 올해·작년 같은 달 겹침 선 | 올해와 작년을 같은 달끼리 겹쳐 긋고 올해 선이 작년 선 위로 올라선 구간을 강조 면으로 채워 그 안에 올해 마지막 값과 작년 같은 달 대비를 넣는 선 차트 | - | 비교, 추이 | 테마를 바꿔 쓰는 조각 |
| [`mirror-tree-compare`](../pieces/mirror-tree-compare/index.html) | 가운데 이름 줄기에서 좌우로 뻗는 두 편 막대사탕 비교, 가장 벌어진 항목 강조 | 가운데 옅은 줄기 캡슐에 항목 이름을 세로로 쌓고, 항목마다 왼쪽 편 값과 오른쪽 편 값이 줄기에서 양옆으로 뻗는 가는 남색 가지 길이(두 편 같은 눈금). 가지 끝은 흰 고리 마디, 값은 마디 바깥에 작게, 각 줄에서 긴 쪽만 짙은 선과 채운 심. 두 편 차이가 가장 크게 벌어진 항목은 줄을 펼쳐 긴 쪽 가지를 강조 면으로 칠하고, 반대편 값 자리에 가는 금을 그어 그 너머 차이 구간 안에 차이 값과 어느 편이 어느 편보다 큰지 넣음 | category-series | 비교, 개념 비교, 구성 | 테마를 바꿔 쓰는 조각 |
| [`oss-chartist-bar`](../pieces/oss-chartist-bar/index.html) | Chartist 기본 묶은 막대 | 두 계열 막대를 칸마다 나란히 세운 Chartist 기본 막대 차트 | - | 비교 | 초기 조각 |
| [`oss-chartjs-bar`](../pieces/oss-chartjs-bar/index.html) | Chart.js 기본 세로 막대 | 한 계열의 월별 값을 세로 막대로 늘어놓은 Chart.js 기본 막대 차트 | - | 비교 | 초기 조각 |
| [`oss-chartjs-polar`](../pieces/oss-chartjs-polar/index.html) | Chart.js 기본 극좌표 면적 | 같은 각도의 부채꼴 반지름으로 값을 보이는 Chart.js 기본 극좌표 면적 차트 | - | 비교, 구성 | 초기 조각 |
| [`oss-chartjs-radar`](../pieces/oss-chartjs-radar/index.html) | Chart.js 기본 레이더 | 여섯 축의 점수를 두 윤곽으로 겹친 Chart.js 기본 레이더 차트 | - | 비교 | 초기 조각 |
| [`oss-echarts-bar`](../pieces/oss-echarts-bar/index.html) | 세로 막대 | 범주마다 막대 하나를 세워 크기를 견주는 기본 세로 막대 차트 | - | 비교 | 초기 조각 |
| [`oss-echarts-bar-grouped`](../pieces/oss-echarts-bar-grouped/index.html) | 묶음 막대 | 범주마다 계열 막대를 나란히 세워 계열끼리 견주는 기본 묶음 막대 차트 | - | 비교 | 초기 조각 |
| [`oss-echarts-bar-horizontal`](../pieces/oss-echarts-bar-horizontal/index.html) | 가로 막대 | 긴 범주 이름을 왼쪽에 두고 막대를 옆으로 뻗어 크기를 견주는 기본 가로 막대 차트 | - | 비교, 순위 | 초기 조각 |
| [`oss-echarts-parallel`](../pieces/oss-echarts-parallel/index.html) | 평행좌표 | 세로 축 여럿을 나란히 세우고 항목마다 꺾은선을 그어 여러 값의 무늬를 보이는 기본 평행좌표 | - | 비교, 관계 | 초기 조각 |
| [`oss-echarts-radar`](../pieces/oss-echarts-radar/index.html) | 레이더 | 여러 지표를 방사 축에 놓고 이어 두 대상의 모양을 견주는 기본 레이더 차트 | - | 비교 | 초기 조각 |
| [`oss-frappe-mixed`](../pieces/oss-frappe-mixed/index.html) | Frappe 기본 막대와 선 혼합 | 같은 축 위에 한 계열은 막대, 한 계열은 선으로 그린 Frappe Charts 기본 혼합 차트 | - | 비교, 추이 | 초기 조각 |
| [`oss-mermaid-quadrant`](../pieces/oss-mermaid-quadrant/index.html) | Mermaid 사분면 도해 | 노력과 효과 두 축으로 나눈 네 칸에 과제 점을 찍은 Mermaid 기본 사분면 도해 | - | 비교, 분포, 개념 비교 | 초기 조각 |
| [`oss-plot-cell`](../pieces/oss-plot-cell/index.html) | 요일 시간대 셀 히트맵 | 두 범주가 만나는 칸마다 값을 진하기로 칠해 어느 조합에 값이 몰리는지 보이는 셀 히트맵 | - | 비교, 분포 | 초기 조각 |
| [`oss-plot-waffle`](../pieces/oss-plot-waffle/index.html) | 칸 세기 와플 막대 | 막대를 같은 크기 칸으로 쪼개 한 칸이 한 단위가 되게 세운 와플 막대 | - | 비교 | 초기 조각 |
| [`oss-rough-bar`](../pieces/oss-rough-bar/index.html) | roughjs 손그림 막대 | roughjs 로 막대를 빗금 채운 손그림 선으로 그린 기본 세로 막대. 난수 씨앗을 고정해 늘 같은 선이 나옴 | - | 비교 | 초기 조각 |
| [`oss-xkcd-bar`](../pieces/oss-xkcd-bar/index.html) | chart.xkcd 손그림 막대 | 흔들리는 손그림 선으로 그린 chart.xkcd 기본 막대 차트 | - | 비교 | 초기 조각 |
| [`oss-xkcd-radar`](../pieces/oss-xkcd-radar/index.html) | chart.xkcd 손그림 레이더 | 여러 축 점수를 손그림 윤곽으로 겹친 chart.xkcd 기본 레이더 차트 | - | 비교 | 초기 조각 |
| [`parallel-coordinates`](../pieces/parallel-coordinates/index.html) | 항목 × 지표 축 꺾은 선 | 지표마다 세로 축을 세우고 항목마다 꺾은 선을 잇되, 다르게 꺾인 강조 선은 축과 만나는 곳마다 강조 면 마디 안에 값을 넣고 나머지와 가장 멀리 떨어진 축의 마디를 크게 키워 결론 숫자를 넣는 평행 좌표 | xy | 비교, 관계 | 테마를 바꿔 쓰는 조각 |
| [`radar-two-profiles`](../pieces/radar-two-profiles/index.html) | 두 대상 지표 윤곽 | 두 대상의 역량 점수를 레이더 윤곽 두 개로 겹치고, 강조 대상의 가장 낮은 축을 오른쪽으로 돌려 크게 들어간 꼭짓점 바로 안쪽 면에 그 값을 넣는 레이더 | category-series | 비교 | 테마를 바꿔 쓰는 조각 |
| [`scale-contrast-small-vs-large`](../pieces/scale-contrast-small-vs-large/index.html) | 규모 대비 | 세 줄짜리 표본 기록지 한 장을 같은 기록지 137개와 나란히 놓음 | two-points | 비교, 단일 수치 | 덱 인포그래픽 |
| [`slope-before-after`](../pieces/slope-before-after/index.html) | 가장 크게 오른 한 줄 강조 슬로프 | 두 시점 사이 항목마다 기울기선을 긋고 가장 크게 오른 한 줄만 굵은 강조색과 큰 끝값, 변화량으로 짚는 슬로프 차트 | - | 비교, 추이 | 초기 조각 |
| [`table-before-after`](../pieces/table-before-after/index.html) | 전후 변화 배수표 | 지표마다 도입 전 고리에서 도입 후 점으로 화살표를 이어 변화 방향과 폭을 보이고 배수를 오른쪽 끝에 맞춤 | matrix | 비교 | 테마를 바꿔 쓰는 조각 |
| [`table-benchmark-matrix`](../pieces/table-benchmark-matrix/index.html) | 시험별 모델 성능 | 시험마다 같은 척도의 점 띠, 고리는 시험별 최고점 | options | 비교 | 테마를 바꿔 쓰는 조각 |
| [`table-sources`](../pieces/table-sources/index.html) | 각주 출처표 | 각주 번호마다 자료명·발행처·발행일과 본문 인용 횟수를 점으로 | matrix | 비교 | 테마를 바꿔 쓰는 조각 |
| [`table-survey-distribution`](../pieces/table-survey-distribution/index.html) | 응답 분포 | 문항별 척도 비율 열과 만족 칸을 같은 기준선에서 견주는 갈림 막대 | 문항별 척도 비율 열과 만족선에 맞춘 갈림 막대 | 비교, 구성, 문항별 만족 비율은 어떻게 다른가? | 테마를 바꿔 쓰는 조각 |
| [`table-tree-rollup`](../pieces/table-tree-rollup/index.html) | 예산 구성 | 부모 합계 · 들여쓴 자식 · 접힘 표시와 부모 구간 안에서 이어지는 구성비 캡슐 | 들여쓴 계층 표와 부모 구간 안에 이어지는 구성비 캡슐 | 비교, 구성, 어느 비용 항목이 예산에서 가장 큰가? | 테마를 바꿔 쓰는 조각 |
| [`unit-blocks-two-languages`](../pieces/unit-blocks-two-languages/index.html) | 단위 칸 비교 | 같은 안내 문구를 낱말과 음절로 나누고 필요한 칸 수의 배율을 표시함 | category-value | 비교 | 덱 인포그래픽 |
| [`unit-dots-two-groups`](../pieces/unit-dots-two-groups/index.html) | 두 집단 점 격자 나란히 | 크기가 다른 두 집단을 같은 점 간격의 반원 좌석 두 개로 나란히 놓고, 칠한 점이 더 많은 쪽 무리를 강조해 그 수와 몫을 반원 안쪽에 넣는다. | part-whole | 비교, 구성 | 낱개 표식 |
| [`unit-isotype-bars`](../pieces/unit-isotype-bars/index.html) | 아이콘 줄 비교 | 센터별 출고량을 같은 크기의 상자로 쌓고 한 단위 미만의 물량은 끝 상자의 너비로 표시한다. | category-value | 비교 | 낱개 표식 |

<a id="ranking"></a>

## 순위 · Ranking (12)

| 조각 | 이름 | 한 줄 | 데이터 꼴 | 질문 | 갈래 |
|---|---|---|---|---|---|
| [`bar-print-direct-label`](../pieces/bar-print-direct-label/index.html) | 인쇄물 질감 직접 라벨 막대 | 회청색 종이 바탕과 얇은 괘선 위에 축 눈금 없이 막대마다 이름과 값을 직접 적은 가로 막대 차트 | - | 순위, 비교 | 초기 조각 |
| [`bar-ranked-top-n`](../pieces/bar-ranked-top-n/index.html) | 상위 n개 순위 가로 막대, 1등 강조 | 지점별 실적을 값이 큰 순서로 배열한 가로 막대. 가는 캡슐 끝에 실적을 붙이고 세로 눈금으로 이전 값을 표시한다. 강조한 지점은 막대 안에 실적을 표시한다. | category-value | 순위, 비교 | 테마를 바꿔 쓰는 조각 |
| [`base-bar-race`](../pieces/base-bar-race/index.html) | 막대 레이스 | 기간별 값이 바뀌면서 가로 막대가 순위에 맞춰 이동하는 차트 | - | 순위 | 초기 조각 |
| [`block-rank-podium`](../pieces/block-rank-podium/index.html) | 1위 숫자와 순위 가로 막대, 평균 기준선 | 1위 값을 숫자로 세우고 옆에 순위 번호가 붙은 가로 막대와 평균 점선, 눈금 축을 둔다. | category-value | 순위, 비교 | 블록 포스터 |
| [`bump-rank-change`](../pieces/bump-rank-change/index.html) | 한 줄 강조 순위 변화 범프 차트 | 4-8개 항목의 순위가 여러 시점에 걸쳐 바뀌는 길을 곡선으로 잇고, 한 항목의 길만 강조색으로 따라가게 하는 범프 차트 | - | 순위, 추이 | 초기 조각 |
| [`feature-importance-ranked`](../pieces/feature-importance-ranked/index.html) | 특성 중요도: 순열 중요도 평균 막대와 섞기 반복 점, 1위 특성 줄 강조, 불순도 감소(MDI) 막대 곁들임 | 특성을 순열 중요도 평균 순으로 위에서 아래로 세우고, 줄마다 0부터 평균까지 가는 캡슐과 섞기 반복마다 남색 점 하나를 찍어 퍼짐을 보이는 중요도 차트. 1위 줄만 0에서 평균까지 가는 강조 줄기와 이름 자리 받침이 한 몸인 표식으로 그려 받침 안에 평균과 이름을 넣음. 오른쪽 좁은 열의 불순도 감소(MDI) 캡슐과 나란히 놓여 두 잣대가 어긋나는 특성이 같은 줄에서 보임 | category-value | 순위, 분포 | 테마를 바꿔 쓰는 조각 |
| [`lollipop-many-categories`](../pieces/lollipop-many-categories/index.html) | 범주 많은 정렬 롤리팝 | 12-20개 항목을 큰 순 점 줄로 세우고, 강조 항목의 줄기만 오른쪽 빈 자리에 매단 강조 판으로 이어 그 안에 값과 순위를 넣는 롤리팝 차트 | - | 순위, 비교 | 테마를 바꿔 쓰는 조각 |
| [`pareto-cumulative`](../pieces/pareto-cumulative/index.html) | 막대 + 누적 비중선 | 원인을 큰 순으로 세워 누적 비중을 계단으로 쌓고, 기준선(80%)에 닿기 전 원인들을 한 덩어리 강조 계단으로 묶어 그 안에 몫을 넣는 파레토 차트 | - | 순위, 구성 | 테마를 바꿔 쓰는 조각 |
| [`scale-ladder-five`](../pieces/scale-ladder-five/index.html) | 다섯 칸 척도 | 검사 범위가 넓어지는 계단에서 초판에 권하는 교정 수준을 짚음 | steps | 순위, 위계 | 덱 인포그래픽 |
| [`table-risk-register`](../pieces/table-risk-register/index.html) | 위험·가능성·영향·점수·대응·담당 표 | 위험마다 가능성·영향(1-5)과 그 곱인 점수, 대응, 담당, 상태를 한 줄에 놓은 위험 등록부. 칠한 띠 없이 가는 줄과 여백으로 줄을 나누고, 점수 칸은 가는 막대(길이와 짙기 모두 점수)와 오른쪽 정렬 숫자로 보임. 점수가 가장 큰 위험 줄 하나만 흰 면 상자로 띄우고 그 점수 칸 숫자 면 하나에만 강조색을 넣어 키움 | category-value | 순위, 비교 | 테마를 바꿔 쓰는 조각 |
| [`table-scoreboard`](../pieces/table-scoreboard/index.html) | 회차별 득점과 순위 | 팀별 회차 점수와 최종 합계, 마지막 회차 직전 대비 순위 변동 | ranked | 순위 | 테마를 바꿔 쓰는 조각 |
| [`table-top-n-detail`](../pieces/table-top-n-detail/index.html) | 순위 · 이름 · 속성 · 값 막대 · 변동 표 | 순위·이름·속성 2-3·값(오른쪽 정렬 숫자와 칸 안 가는 막대)·순위 변동 화살표를 한 줄씩 두고 1px 가는 줄로 나눈 뒤, 결론 줄도 같은 자로 잰 강조색 막대로 그리고 그 막대 끝에 붙인 숫자 받침 면 안에 값을 넣은 상위 N 목록 표 | category-value | 순위 | 테마를 바꿔 쓰는 조각 |

<a id="deviation"></a>

## 편차 · Deviation (21)

| 조각 | 이름 | 한 줄 | 데이터 꼴 | 질문 | 갈래 |
|---|---|---|---|---|---|
| [`bar-net-change-periods`](../pieces/bar-net-change-periods/index.html) | 기간별 순증감 ± 막대 | 0 기준선 위아래로 기간별 순증감 막대를 세우고 가장 깊게 내려간 음수 막대(또는 지정 기간)만 넓혀 그 끝쪽 안에 부호 값을 넣는 발산 막대. 다른 막대도 끝쪽에 부호 값, 기간 이름은 기준선 건너편이라 바깥 축이 없음 | time-series | 편차, 추이 | 테마를 바꿔 쓰는 조각 |
| [`bar-progress-to-target`](../pieces/bar-progress-to-target/index.html) | 100% 목표선까지 달성률 막대 | 항목별 달성률을 정렬한 가는 캡슐 막대에 점선 목표선을 세우고, 가장 못 미친 항목만 한 줄 두께의 강조 캡슐로 키워 그 안에 달성률, 캡슐 끝에서 목표선까지 남은 틈은 점선 테 캡슐 안에 모자란 %p를 넣는 막대 차트 | category-value | 편차, 비교 | 테마를 바꿔 쓰는 조각 |
| [`bar-reference-average`](../pieces/bar-reference-average/index.html) | 평균선 위아래로 갈린 막대 | 항목 값을 가로 막대로 좋은 순(위)에서 나쁜 순(아래)으로 쌓고 데이터에서 낸 평균을 세로 기준선으로 그은 뒤, 가장 나쁜 막대만 맨 아래에 두껍게 키워 평균까지는 옅은 면(안에 평균값), 평균을 넘친 몫은 강조 면(안에 값·이름·배수)으로 칠하는 막대 차트 | category-value | 편차, 비교 | 테마를 바꿔 쓰는 조각 |
| [`base-spine`](../pieces/base-spine/index.html) | 작업별 목표 달성률 편차 | 공통 목표선을 중심으로 항목별 초과분과 부족분을 양쪽에 표시하는 막대 | - | 편차 | 초기 조각 |
| [`before-after-steps`](../pieces/before-after-steps/index.html) | 위 줄 전 과정, 아래 줄 후 과정 | 바꾸기 전 단계를 위 줄, 바꾼 뒤 단계를 아래 줄에 화살 마디로 잇고 마디 폭을 걸린 시간에 비례시킨 뒤, 아래 줄에서 단계가 사라져 비어 버린 자리 전체를 키 큰 강조 면으로 세워 그 안에 바꾼 뒤 단계 수와 걸린 시간을 넣는 전후 과정 비교. 위 줄의 없앤 단계는 옅은 칠과 점선 윤곽 | steps | 편차, 과정·구조 | 테마를 바꿔 쓰는 조각 |
| [`block-bridge-steps`](../pieces/block-bridge-steps/index.html) | 가로 브리지와 최대 요인 숫자 | 왼쪽에 시작값에서 요인별 증감을 한 줄씩 이어 끝값까지 가는 가로 브리지를 그리고 오른쪽 단에 가장 큰 요인의 증감을 숫자로 세운다. | category-value | 편차, 단일 수치 | 블록 포스터 |
| [`block-diverging-halves`](../pieces/block-diverging-halves/index.html) | 찬반 두 숫자를 좌우 대칭으로 세운 발산 막대 면 | 찬성과 반대 몫을 1-6단과 7-12단에 숫자로 마주 세우고, 아래 가운데 0선에서 좌우로 민 막대와 차이 괄호를 같은 축 위에 붙인다. | part-whole | 편차, 구성 | 블록 포스터 |
| [`block-period-shift`](../pieces/block-period-shift/index.html) | 같은 축 위 사건 전후 월별 막대와 두 기간 평균 | 사건 앞뒤 기간 평균을 좌우 대칭 숫자로 세우고 아래 전체 폭에 같은 축 월별 막대, 두 평균선, 차이 꺾쇠를 붙인다. | two-points | 편차, 추이 | 블록 포스터 |
| [`bullet-target-progress`](../pieces/bullet-target-progress/index.html) | 목표 대비 달성 불릿 그래프 | 행마다 음영 구간 위에 실제 값 막대와 목표 표시선을 겹쳐 목표에 얼마나 닿았는지 보여 주고, 목표를 넘긴 한 행만 강조색으로 짚는 불릿 그래프 | - | 편차, 단일 수치 | 초기 조각 |
| [`diverging-bar-baseline`](../pieces/diverging-bar-baseline/index.html) | 기준선 좌우 발산 막대 | 기준선 0을 가운데 세우고 넘친 쪽은 오른쪽 채운 막대, 모자란 쪽은 왼쪽 빈 막대로 뻗어 기준에서 얼마나 벗어났는지 보여 주는 차트 | - | 편차, 비교 | 초기 조각 |
| [`line-actual-vs-plan`](../pieces/line-actual-vs-plan/index.html) | 누적 실적선과 계획선 사이 격차 | 주차별 누적 계획은 점선, 실적은 실선으로 나타내고 마지막 주차의 두 끝점 사이에서 뻗은 가는 줄기 끝에 격차를 표시하는 선 차트 | - | 편차, 추이 | 테마를 바꿔 쓰는 조각 |
| [`line-control-band`](../pieces/line-control-band/index.html) | 허용 범위 띠 밖으로 나간 점 | 관리 하한·상한 사이를 띠로 깔고 일별 값을 선으로 그린 뒤, 띠 밖으로 가장 멀리 튄 점에서 띠 위 빈 쪽으로 펼친 강조 면 안에 그 값을 넣는 관리도 | time-series | 편차, 추이 | 테마를 바꿔 쓰는 조각 |
| [`oss-plot-arrow`](../pieces/oss-plot-arrow/index.html) | 전후 변화 화살표 | 항목마다 이전 값에서 이후 값으로 화살표를 그어 줄었는지 늘었는지와 그 폭을 함께 보이는 그림 | - | 편차, 비교 | 초기 조각 |
| [`oss-plot-difference`](../pieces/oss-plot-difference/index.html) | 두 선 사이 앞뒤 채움 | 두 시계열 사이를 채우되 어느 쪽이 위인지에 따라 진한 면과 옅은 면으로 나눠 칠한 차이 그림 | - | 편차, 추이 | 초기 조각 |
| [`prediction-error-diagonal`](../pieces/prediction-error-diagonal/index.html) | 시간당 주문량 | 시간당 주문량에서 가장 큰 오차는 과소 예측 | scatter | 편차 | 테마를 바꿔 쓰는 조각 |
| [`radial-bar-goals`](../pieces/radial-bar-goals/index.html) | 목표 3-6개 달성 고리 | 목표마다 12시에서 시계 방향으로 도는 고리를 겹겹이 두고 4분의 3 바퀴를 100%로 삼은 뒤, 가장 짧은 고리를 맨 바깥에 두껍게 놓고 그 끝을 오른쪽 깃발 면으로 이어 그 안에 달성률을 넣는 방사형 막대. 나머지 고리는 시작점에 이름, 끝에 달성률 | category-value | 편차, 단일 수치 | 테마를 바꿔 쓰는 조각 |
| [`surplus-deficit-fill`](../pieces/surplus-deficit-fill/index.html) | 두 선 사이 위·아래 채움 | 유입선과 유출선 사이를 교차점에서 나눠 칠하고, 유출이 넘친 구간 가운데 가장 깊은 면을 강조 면으로 키워 그 안에 최대 순유출을 넣는 선 차트 | time-series | 편차, 추이 | 테마를 바꿔 쓰는 조각 |
| [`table-delta-arrows`](../pieces/table-delta-arrows/index.html) | 전기 · 당기 · 증감 표 | 전기와 당기 값을 나란히 놓고 ▲와 ▼로 증감 방향을 표시한다. 숫자 왼쪽의 가는 선은 증감률의 크기를 나타내며, 실적이 가장 크게 나빠진 항목의 증감률을 큰 숫자로 표시한다. | - | 편차, 비교 | 테마를 바꿔 쓰는 조각 |
| [`table-financial-subtotals`](../pieces/table-financial-subtotals/index.html) | 계정 × 예산 · 실적 · 차이 표 | 계정은 2단 들여쓰기로 구분하고 예산과 실적 옆에 차이와 차이율을 적는다. 음수는 괄호로, 불리한 차이는 붉은 글씨로 표시한다. 소계와 합계 위에는 가로선과 여백을 두고, 합계의 차이율은 크게 표시한다. | - | 편차, 구성 | 테마를 바꿔 쓰는 조각 |
| [`unit-dots-before-after`](../pieces/unit-dots-before-after/index.html) | 같은 100칸 점 중 상태 바뀐 점 | 같은 문의 100건을 두 시점 격자로 놓고, 개선 전 윤곽이던 칸이 개선 후 강조색으로 채워진 무리와 그 수를 보인다. | two-points | 편차, 구성 | 낱개 표식 |
| [`unit-tally-target`](../pieces/unit-tally-target/index.html) | 목표 칸 빈 고리 위 채운 점 | 팀별 목표 수만큼 고리를 놓고 완료한 과제를 채워 남은 일의 수를 보여 준다. | category-value | 편차 | 낱개 표식 |

<a id="change-over-time"></a>

## 추이 · Change over time (47)

| 조각 | 이름 | 한 줄 | 데이터 꼴 | 질문 | 갈래 |
|---|---|---|---|---|---|
| [`area-stacked-share`](../pieces/area-stacked-share/index.html) | 한 층 강조 누적 비중 면 | 시점마다 100으로 맞춘 누적 면에서 한 층만 강조색으로 칠해 그 몫이 커지거나 줄어드는 흐름을 보여 주는 차트 | - | 추이, 구성 | 초기 조각 |
| [`area-stacked-total`](../pieces/area-stacked-total/index.html) | 쌓은 면 총량 + 층 | 기간별 층을 쌓아 총량을 보이되 가장 크게 불어난 층을 맨 위에 올려 그 윗변이 총량 선이 되게 하고, 그 층의 불어난 끝 쪽 면 안에 늘어난 양을 넣는 쌓은 면 차트 | time-series | 추이, 구성 | 테마를 바꿔 쓰는 조각 |
| [`bar-columns-period`](../pieces/bar-columns-period/index.html) | 기간별 세로 막대, 마지막 기간 강조 | 기간별 합계를 세로 막대로 세우고 마지막(또는 지정) 기간 막대만 넓혀 그 위쪽 안에 값을 넣는 막대 차트. 다른 막대도 값과 기간 이름을 막대 안에 품어 바깥 축이 없음 | time-series | 추이, 비교 | 테마를 바꿔 쓰는 조각 |
| [`bar-hatched-forecast`](../pieces/bar-hatched-forecast/index.html) | 빗금 예상치 세로 막대 | 확정 값은 채운 막대, 집계 중이거나 예상인 값은 같은 색 빗금 막대로 나눠 흑백에서도 구분되는 세로 막대 차트 | - | 추이, 비교 | 초기 조각 |
| [`bar-stacked-periods`](../pieces/bar-stacked-periods/index.html) | 기간별 쌓은 막대 | 기간마다 계열을 쌓은 세로 막대. 강조 계열을 모든 막대 바닥에 깔고 그 층끼리 옅은 띠로 이어 몫이 자라는 길을 보이며, 강조 기간 막대만 넓혀 바닥 층 안에 값을 넣음. 막대 꼭대기 뚜껑 안에 합계, 계열 이름은 강조 막대 층 안(범례 없음) | time-series | 추이, 구성 | 테마를 바꿔 쓰는 조각 |
| [`base-control-chart`](../pieces/base-control-chart/index.html) | 관리도 | 공정 측정값을 시간순으로 연결하고 중심선과 관리 한계를 함께 표시하는 차트 | - | 추이 | 초기 조각 |
| [`base-kagi`](../pieces/base-kagi/index.html) | 카기 | 가격이 정한 폭만큼 반전할 때 열을 옮기고 이전 고점과 저점 돌파를 선 굵기로 보인다. | - | 추이 | 초기 조각 |
| [`base-line-step`](../pieces/base-line-step/index.html) | 계단 선 | 이전 값을 유지하는 수평선과 변경 시각에 선 수직선으로 창구 수를 연결함 | - | 추이 | 초기 조각 |
| [`base-point-figure`](../pieces/base-point-figure/index.html) | 가격 지수의 상승과 하락 반전 | 한 방향의 가격 움직임을 같은 열에 쌓고 반전 때 열을 바꾸는 가격 도표 | - | 추이 | 초기 조각 |
| [`base-spiral`](../pieces/base-spiral/index.html) | 나선 그래프 | 월별 건수를 시간 순서대로 나선에 놓아 세 해의 계절 패턴을 비교함 | - | 추이 | 초기 조각 |
| [`calendar-heatmap-days`](../pieces/calendar-heatmap-days/index.html) | 날짜 칸 색 농도 | 날짜 칸을 분기마다 한 판(주 = 열, 요일 = 행)으로 2×2에 놓아 짙기로 칠하고, 최댓값 날이 든 주 열을 넓혀 그 주의 짙은 날 무리를 강조 면 하나로 묶은 뒤 그 안에 최댓값과 날짜를 넣는 캘린더 히트맵 | time-series | 추이, 분포 | 테마를 바꿔 쓰는 조각 |
| [`candlestick-ohlc`](../pieces/candlestick-ohlc/index.html) | 시가·고가·저가·종가 | 기간마다 시가·고가·저가·종가를 캔들로 늘어놓고 몸통이 가장 긴 하락 캔들 한 칸을 넓게 펼쳐 고가-저가 폭은 옅은 면, 몸통은 강조 면으로 칠한 뒤 꼬리 끝 자리에 저가를 넣는 캔들스틱 | time-series | 추이, 분포 | 테마를 바꿔 쓰는 조각 |
| [`cohort-retention-grid`](../pieces/cohort-retention-grid/index.html) | 가입 달 × 경과 달 잔존 삼각 표 | 가입 달 묶음을 줄로, 경과 달을 열로 놓고 잔존률을 짙기와 칸 안 값으로 채운 삼각 표에서 한 묶음 줄을 넓혀 첫 달부터 기준 달까지 한 강조 면으로 잇고 그 끝에 잔존률을 넣는 코호트 표 | matrix | 추이 | 테마를 바꿔 쓰는 조각 |
| [`dual-axis-bar-line`](../pieces/dual-axis-bar-line/index.html) | 월 매출과 전환율 | 매출과 구매 전환율의 월별 방향을 비교할 때 | series | 추이 | 테마를 바꿔 쓰는 조각 |
| [`forecast-fan-band`](../pieces/forecast-fan-band/index.html) | 예측값과 상·하한 띠 | 실적선 끝점에서 오른쪽으로 벌어지는 80% 구간을 강조 면으로, 그 바깥 95% 구간을 빗금으로 칠하고 면 안 끝에 가운데 선 추정값과 상한·하한을 넣는 예측 띠 | time-series | 추이 | 테마를 바꿔 쓰는 조각 |
| [`horizon-many-series`](../pieces/horizon-many-series/index.html) | 계열 13-60개 접은 띠 | 계열마다 얇은 띠 한 줄에 값을 일정 폭으로 접어 겹쳐 칠하고(높을수록 짙음) 가장 짙은 띠 구간이 있는 계열 한 줄만 넓게 펼쳐 그 구간을 강조 면으로, 구간 오른쪽 끝에 최고값을 넣는 범례 없는 호라이즌 차트 | time-series | 추이 | 테마를 바꿔 쓰는 조각 |
| [`learning-curve-gap`](../pieces/learning-curve-gap/index.html) | 학습 점수와 검증 점수 사이 틈을 짚은 학습 곡선 | 학습에 쓴 표본 수를 가로축에 두고 학습 점수와 검증 점수 두 곡선을 ±1 표준편차 띠와 함께 그린 뒤, 표본 수마다 두 점을 가는 선으로 이어 틈의 크기를 보이는 학습 곡선. 고른 표본 수(기본 마지막)의 틈만 강조 줄기로 칠하고 그 아래 이어 붙은 받침 면에 남은 틈을 큰 숫자로 넣음. 곡선 이름은 오른쪽 끝에 붙이고 train score·validation score는 작은 꼬리표. 바탕 모눈 없음 | xy | 추이, 편차 | 테마를 바꿔 쓰는 조각 |
| [`line-annotated-event`](../pieces/line-annotated-event/index.html) | 사건 주석 선 차트 | 선 하나의 흐름에 사건 1-3개를 세로 점선과 짧은 글로 꽂아 언제 무엇이 바뀌었는지 보여 주는 선 차트 | - | 추이 | 테마를 바꿔 쓰는 조각 |
| [`line-many-one-highlight`](../pieces/line-many-one-highlight/index.html) | 여러 선 중 한 선 강조 | 회색 선 여러 개 사이에서 한 선만 강조색으로 띄워 그 항목의 흐름이 나머지와 어떻게 다른지 보여 주는 선 차트 | - | 추이, 비교 | 초기 조각 |
| [`line-short-points`](../pieces/line-short-points/index.html) | 3-7점 짧은 선 | 점 3-7개짜리 짧은 선 아래를 구간 판으로 나누고, 마지막 꺾임 구간 판을 강조해 그 안에 꺾인 폭을 넣는 선 차트. 점마다 위에 값, 끝 값만 굵게 | time-series | 추이 | 테마를 바꿔 쓰는 조각 |
| [`line-step-change`](../pieces/line-step-change/index.html) | 바뀐 시점마다 꺾이는 계단 선 | 값이 바뀐 날부터 다음 변경 전까지 같은 높이의 칸을 깔고 계단 선으로 이은 뒤 가장 큰 계단 한 칸의 바뀐 몫(직전 값과 새 값 사이)을 강조 면으로 세워 윗칸 왼쪽 끝에 새 값을 넣는 계단 선 차트. 칸마다 바뀐 까닭과 값을 칸 안에 | time-series | 추이 | 테마를 바꿔 쓰는 조각 |
| [`log-scale-compare`](../pieces/log-scale-compare/index.html) | 선형축과 로그축 비교 | 규모가 다른 세 계열의 증가 배율을 읽을 때 | series | 추이 | 테마를 바꿔 쓰는 조각 |
| [`loss-curve-epochs`](../pieces/loss-curve-epochs/index.html) | 검증 손실이 다시 오르는 회차를 강조한 학습·검증 손실 곡선 | 회차(epoch)마다 학습 손실과 검증 손실 두 선을 긋고, 검증 손실이 가장 낮은 회차의 바닥 점에서 강조 줄기가 위로 올라가 깃발처럼 펼친 작은 받침 면 안에 그 회차를 넣는 손실 곡선. 바닥 점에서 회차 눈금까지는 가는 점선, 그 회차 뒤로 두 선 사이 벌어지는 틈은 옅은 톤과 가는 테로 칠해 과적합 구간이 모양으로 보이고, 선 끝에 이름·값과 영어 꼬리표를 붙임 | time-series | 추이, 편차 | 테마를 바꿔 쓰는 조각 |
| [`oss-chartist-line`](../pieces/oss-chartist-line/index.html) | Chartist 기본 선 | 두 계열을 점 있는 선으로 그린 Chartist 기본 선 차트 | - | 추이 | 초기 조각 |
| [`oss-chartjs-line`](../pieces/oss-chartjs-line/index.html) | Chart.js 기본 선 | 두 계열의 열두 달 흐름을 검정 선과 회색 선으로 그린 Chart.js 기본 선 차트 | - | 추이 | 초기 조각 |
| [`oss-d3-streamgraph`](../pieces/oss-d3-streamgraph/index.html) | 흔들림 기준 스트림그래프 | 계열 면을 가운데 축 둘레로 흔들리게 쌓아 시기마다 어떤 계열이 부풀고 줄어드는지 보이는 스트림그래프 | - | 추이, 구성 | 초기 조각 |
| [`oss-echarts-area`](../pieces/oss-echarts-area/index.html) | 면 | 선 아래를 옅게 채워 양의 크기와 흐름을 함께 보이는 기본 면 차트 | - | 추이 | 초기 조각 |
| [`oss-echarts-area-stacked`](../pieces/oss-echarts-area-stacked/index.html) | 누적 면 | 계열을 위로 쌓아 합계 흐름과 구성 변화를 함께 보이는 기본 누적 면 차트 | - | 추이, 구성 | 초기 조각 |
| [`oss-echarts-candlestick`](../pieces/oss-echarts-candlestick/index.html) | 캔들 | 시가·종가 몸통과 고가·저가 꼬리로 하루 값의 범위를 보이는 기본 캔들 차트 | - | 추이, 분포 | 초기 조각 |
| [`oss-echarts-line`](../pieces/oss-echarts-line/index.html) | 선 | 시간 순서로 점을 이어 한 값의 오르내림을 보이는 기본 선 차트 | - | 추이 | 초기 조각 |
| [`oss-echarts-line-multi`](../pieces/oss-echarts-line-multi/index.html) | 여러 선 | 여러 계열의 선을 한 축에 겹쳐 흐름을 함께 견주는 기본 선 차트 | - | 추이, 비교 | 초기 조각 |
| [`oss-echarts-themeriver`](../pieces/oss-echarts-themeriver/index.html) | 테마리버 | 가운데 축을 따라 계열 띠를 위아래로 쌓아 주제별 양의 흐름을 보이는 기본 테마리버 | - | 추이, 구성 | 초기 조각 |
| [`oss-frappe-heatmap`](../pieces/oss-frappe-heatmap/index.html) | Frappe 기본 달력 히트맵 | 하루를 칸 하나로, 값을 회색 진하기로 칠한 Frappe Charts 기본 달력 히트맵 | - | 추이, 분포 | 초기 조각 |
| [`oss-mermaid-timeline`](../pieces/oss-mermaid-timeline/index.html) | Mermaid 타임라인 | 연도 넷 아래에 그해 일을 상자로 단 Mermaid 기본 타임라인 | - | 추이, 일정 | 초기 조각 |
| [`oss-plot-facet`](../pieces/oss-plot-facet/index.html) | 지역별 작은 선 그래프 네 칸 | 지역마다 같은 축의 작은 선 그래프를 2 × 2 칸에 나눠 그려 흐름을 나란히 비교하는 작은 배수 | - | 추이, 비교 | 초기 조각 |
| [`oss-uplot-band`](../pieces/oss-uplot-band/index.html) | uPlot 기본 띠 시계열 | 가운데 선 둘레에 위아래 범위를 옅은 띠로 채운 uPlot 기본 띠 시계열 | - | 추이, 분포 | 초기 조각 |
| [`oss-uplot-dense-line`](../pieces/oss-uplot-dense-line/index.html) | uPlot 기본 고밀도 시계열 선 | 분 단위 2천 점을 한 줄로 빠르게 그린 uPlot 기본 시계열 선 | - | 추이 | 초기 조각 |
| [`oss-xkcd-line`](../pieces/oss-xkcd-line/index.html) | chart.xkcd 손그림 선 | 두 계열의 흐름을 손그림 선으로 그린 chart.xkcd 기본 선 차트 | - | 추이 | 초기 조각 |
| [`small-multiples-lines`](../pieces/small-multiples-lines/index.html) | 같은 눈금 선 패널 여럿 | 계열마다 같은 눈금의 작은 선 패널을 깔고 다르게 꺾인 한 계열만 왼쪽 큰 패널로 키워(세로 눈금은 그 계열 값 범위로 늘리고 이름 옆에 확대 표시) 기준 달 높이 아래로 잃은 몫을 강조 면으로 칠하고 그 안에 증감률을 넣는 작은 그림 여러 장 | time-series | 추이, 비교 | 테마를 바꿔 쓰는 조각 |
| [`sparkline-strip`](../pieces/sparkline-strip/index.html) | 표·KPI 옆 띠 선 | 축 없는 띠 선이 오른쪽 알약 모양 강조 면으로 들어가 끝 점이 되고, 끝 점 바로 오른쪽에 마지막 값을 넣는 띠 선. 표·KPI 칸 옆에 붙이는 용도 | time-series | 추이 | 테마를 바꿔 쓰는 조각 |
| [`streamgraph-many`](../pieces/streamgraph-many/index.html) | 계열 5개 이상 흐르는 면 | 계열 5개 이상을 가운데 축 기준 대칭으로 쌓아 흐르는 면으로 그리고, 가장 크게 부푼 계열을 한가운데 층에 강조 면으로 칠해 가장 두꺼운 곳 안에 최고값을 넣는 스트림그래프. 다른 층은 두꺼운 곳 안에 이름만 넣어 범례가 없음 | time-series | 추이, 구성 | 테마를 바꿔 쓰는 조각 |
| [`table-period-summary`](../pieces/table-period-summary/index.html) | 지표 × 기간 실적 요약 표 | 지표별로 5~6개 기간의 실적과 전기 대비·전년 대비 증감을 한 줄에 표시한다. 이번 기간의 실적은 굵은 숫자로 구분하고, 핵심 지표의 이번 실적 한 칸에만 배경색을 넣어 값을 크게 표시한다. | time-series | 추이, 단일 수치 | 테마를 바꿔 쓰는 조각 |
| [`unit-calendar-dots`](../pieces/unit-calendar-dots/index.html) | 날짜 칸 안 사건 점 | 한 달 달력의 날짜마다 사건을 점 하나씩 찍고, 점이 가장 많이 찬 날 칸만 면으로 칠해 그 칸 아래쪽에 건수를 넣는다. | time-series | 추이, 분포 | 낱개 표식 |
| [`unit-columns-over-time`](../pieces/unit-columns-over-time/index.html) | 기간별 쌓은 아이콘 기둥 | 달마다 처리량을 택배 상자 더미로 쌓고, 값의 남는 몫만큼 꼭대기 상자를 잘라 가장 높은 달을 강조색으로 보인다. | time-series | 추이 | 낱개 표식 |
| [`unit-retention-dots`](../pieces/unit-retention-dots/index.html) | 100명 점이 경과 주마다 줄어드는 열 | 한 기수 100명을 점으로 놓고 주차마다 남은 사람 열을 세우며, 빠진 사람은 열 사이 빈 고리로 밀어내 가장 많이 빠진 구간을 강조한다. | time-series | 추이, 흐름 | 낱개 표식 |
| [`validation-curve-sweet`](../pieces/validation-curve-sweet/index.html) | 결정 나무 깊이별 정확도 | 나무가 깊어질수록 학습 정확도는 오르지만 검증 정확도는 중간 깊이에서 정점 | line | 추이 | 테마를 바꿔 쓰는 조각 |
| [`window-rolling-mean`](../pieces/window-rolling-mean/index.html) | 지금 창 하나를 강조한 이동 평균 막대·선 | 하루 값을 가는 캡슐 막대로 세우고 창 평균 선을 그은 뒤, 지금 창 하나를 옅은 관으로 묶어 그 안 막대를 짙게 하고 관 아래에 창 안 값을 적는 이동 평균 도해. 창 마지막 날의 결과 점에서 강조 줄기가 위로 올라가 받침 면이 되고 그 안에 그 창의 평균. 창이 덜 찬 앞쪽 날은 선 없이 빈 값 꼬리표 | time-series | 추이, 과정·구조 | 테마를 바꿔 쓰는 조각 |

<a id="part-to-whole"></a>

## 구성 · Part-to-whole (47)

| 조각 | 이름 | 한 줄 | 데이터 꼴 | 질문 | 갈래 |
|---|---|---|---|---|---|
| [`anatomy-value-cross-section`](../pieces/anatomy-value-cross-section/index.html) | 값 분해 단면 | 같은 판매가에서 제작비만 뺀 값과 포장·출고비까지 차감한 잔액을 맞춰 봄 | part-whole | 구성, 비교 | 덱 인포그래픽 |
| [`base-pie-of-pie`](../pieces/base-pie-of-pie/index.html) | 원형 대 원형 | 전체 주문에서 기타로 묶은 항목을 옆 원에 풀어 보인다. | - | 구성 | 초기 조각 |
| [`base-semi-donut`](../pieces/base-semi-donut/index.html) | 분과별 대표 의석 | 전체 의석에서 각 분과가 차지하는 비율만큼 반원 띠를 나눈 도표 | - | 구성 | 초기 조각 |
| [`base-upset`](../pieces/base-upset/index.html) | 업셋 | 점 행렬로 집합의 조합을 지정하고 열 위의 막대로 해당 조합의 원소 수를 표시하는 차트 | - | 구성 | 초기 조각 |
| [`block-columns-share`](../pieces/block-columns-share/index.html) | 결론 숫자와 비율 띠, 경로 표를 붙인 구성 면 | 1위 경로의 비중을 숫자로 세우고 옆에 0~100% 축의 비율 띠와 기준선, 경로별 건수 표를 붙인다. | part-whole | 구성, 비교 | 블록 포스터 |
| [`block-mosaic-two-ratios`](../pieces/block-mosaic-two-ratios/index.html) | 줄 높이와 칸 폭 두 비율의 모자이크와 절반 기준선 | 결론 몫을 위에 숫자로 세우고 아래 전체 폭에 줄 높이는 지역 몫, 칸 폭은 지역 안 제품 몫인 모자이크와 절반 기준선을 붙인다. | matrix | 구성 | 블록 포스터 |
| [`block-quadrant-areas`](../pieces/block-quadrant-areas/index.html) | 결론 숫자와 칸 넓이 = 항목 수인 2×2 | 강조 칸의 항목 수를 숫자로 세우고 옆에 열 너비와 칸 높이로 넓이를 항목 수에 맞춘 2×2와 항목 수 눈금을 붙인다. | matrix | 구성, 개념 비교 | 블록 포스터 |
| [`block-share-carveout`](../pieces/block-share-carveout/index.html) | 비율 띠에서 떼어 낸 앞 구간 몫 | 순서 있는 구간을 0~100% 비율 띠에 펼쳐 앞 구간 몫만 채우고 꺾쇠로 묶은 뒤 아래에 그 비중 숫자와 근거 줄을 둔다. | part-whole | 구성, 단일 수치, 위계 | 블록 포스터 |
| [`block-split-two`](../pieces/block-split-two/index.html) | 두 몫의 비율 띠와 띠 아래 두 숫자 | 0~100% 비율 띠를 판 전체 폭에 두 몫으로 나누고 기준선과의 차이를 치수선으로 표시한 뒤 각 칸 시작선 아래에 두 비중을 숫자로 둔다. | part-whole | 구성, 비교, 단일 수치 | 블록 포스터 |
| [`block-treemap-slabs`](../pieces/block-treemap-slabs/index.html) | 윤곽 분할 그림과 1위 비중 숫자 | 1위를 한 열로, 나머지를 세 열로 쌓은 윤곽 분할 그림을 누적 비중 축 위에 두고 오른쪽 단에 1위 비중 숫자와 근거 줄을 둔다. | category-value | 구성, 비교 | 블록 포스터 |
| [`branch-tree-values`](../pieces/branch-tree-values/index.html) | 가지 펼침 | 현장 기록에서 파생한 콘텐츠별 분량과 강조 갈래의 최종 원고를 함께 표시함 | tree | 구성, 연결 | 덱 인포그래픽 |
| [`checklist-defs`](../pieces/checklist-defs/index.html) | 체크 표시 + 용어 + 정의의 구성 요소 목록, 한 요소 강조 | 머리말과 한 줄 풀이 아래, 전체를 뜻하는 가는 테 그릇 안에 구성 요소를 단으로 담은 목록. 비강조 요소는 상자 없이 체크 고리, 이름, 정의 글만 두고, 강조 요소 하나만 그림자로 떠오른 흰 상자가 되어 머리에 납작한 강조 판(체크 + 이름)을 얹음. 이름 줄과 정의 줄은 단끼리 맞춤. 좁은 판은 단 대신 줄로 쌓고 강조 줄만 떠오른 상자 | part-whole | 구성, 과정·구조 | 테마를 바꿔 쓰는 조각 |
| [`composition-shift-two`](../pieces/composition-shift-two/index.html) | 두 시점 100% 막대 + 층 잇는 띠 | 두 시점의 구성을 양 끝 100% 기둥으로 세우고 같은 층끼리 띠로 이어, 가장 크게 불어난 층을 앞 칸·띠·뒤 칸 한 덩어리 강조 면으로 칠해 양 끝 칸 안에 전후 몫을 넣는 구성 이동 차트 | category-series | 구성, 편차 | 테마를 바꿔 쓰는 조각 |
| [`confusion-matrix-counts`](../pieces/confusion-matrix-counts/index.html) | 혼동 행렬 칸마다 건수, 놓친 칸 강조, 정밀도·재현율 곁들임 | 실제 정답(행) × 모델 예측(열) 2×2 칸에 건수를 넣고, 강조할 칸(기본 놓친 칸 FN)이 든 행과 열을 넓혀 그 칸을 강조 면으로 칠한 뒤 건수를 넣는 혼동 행렬. 재현율은 실제 양성 행 끝에, 정밀도는 양성 예측 열 아래에 비율 막대로 붙어 어느 줄로 나누는지가 자리로 보임 | matrix | 구성, 개념 비교 | 테마를 바꿔 쓰는 조각 |
| [`doc-shape-icon-set`](../pieces/doc-shape-icon-set/index.html) | 문서 모양 아이콘 | 전시 운영 문서의 용도를 같은 선 굵기의 아이콘으로 구분하고 선택한 서식을 확대한다. | blocks | 구성 | 덱 인포그래픽 |
| [`donut-one-slice`](../pieces/donut-one-slice/index.html) | 한 조각 강조 도넛 | 가는 옅은 고리 조각들 사이 한 조각만 조금 두꺼운 강조 호로 그리고, 고리 안 가운데에 그 조각 이름과 몫을 크게, 나머지 조각 이름과 %는 바깥에 가는 지시선으로 적는 도넛 차트 | - | 구성 | 테마를 바꿔 쓰는 조각 |
| [`icicle-levels`](../pieces/icicle-levels/index.html) | 위계 층 띠 | 원본 저장이 가장 큰 비용 항목 | hierarchy | 구성 | 테마를 바꿔 쓰는 조각 |
| [`marimekko-two-ratios`](../pieces/marimekko-two-ratios/index.html) | 열 폭과 칸 높이 두 비율 | 열 폭은 시장 규모의 몫, 열 안 칸 높이는 그 시장 안 회사별 몫으로 판 전체를 나누고, 넓은 열의 높은 칸 하나를 강조 면으로 칠해 그 안에 몫을, 열 머리에 시장 몫을 넣는 마리메코 | matrix | 구성 | 테마를 바꿔 쓰는 조각 |
| [`oss-chartist-pie`](../pieces/oss-chartist-pie/index.html) | Chartist 기본 파이 | 몫마다 이름을 조각 안에 적은 Chartist 기본 파이 차트 | - | 구성 | 초기 조각 |
| [`oss-chartjs-doughnut`](../pieces/oss-chartjs-doughnut/index.html) | Chart.js 기본 도넛 | 다섯 몫의 구성을 검정에서 옅은 회색까지 칠한 Chart.js 기본 도넛 차트 | - | 구성 | 초기 조각 |
| [`oss-chartjs-pie`](../pieces/oss-chartjs-pie/index.html) | Chart.js 기본 파이 | 네 몫의 비중을 흑백 단계로 나눈 Chart.js 기본 파이 차트 | - | 구성 | 초기 조각 |
| [`oss-echarts-bar-stacked`](../pieces/oss-echarts-bar-stacked/index.html) | 누적 막대 | 한 막대 안에 여러 계열을 쌓아 합계와 구성을 함께 보이는 기본 누적 막대 차트 | - | 구성, 비교 | 초기 조각 |
| [`oss-echarts-donut`](../pieces/oss-echarts-donut/index.html) | 도넛 | 가운데를 비운 고리로 몫을 나누고 범례로 이름을 다는 기본 도넛 차트 | - | 구성 | 초기 조각 |
| [`oss-echarts-pie`](../pieces/oss-echarts-pie/index.html) | 파이 | 전체를 부채꼴로 나눠 몫의 크기를 보이는 기본 파이 차트 | - | 구성 | 초기 조각 |
| [`oss-echarts-treemap`](../pieces/oss-echarts-treemap/index.html) | 트리맵 | 사각형 넓이로 항목의 몫을 나눠 한 화면에 채우는 기본 트리맵 | - | 구성, 위계 | 초기 조각 |
| [`oss-frappe-percentage`](../pieces/oss-frappe-percentage/index.html) | Frappe 기본 퍼센트 막대 | 한 줄 막대를 몫마다 나눠 칠한 Frappe Charts 기본 퍼센트 막대 | - | 구성 | 초기 조각 |
| [`oss-mermaid-pie`](../pieces/oss-mermaid-pie/index.html) | Mermaid 파이 | 네 조각 비율을 백분율과 범례로 보인 Mermaid 기본 파이 | - | 구성 | 초기 조각 |
| [`oss-plot-stack-normalize`](../pieces/oss-plot-stack-normalize/index.html) | 100% 누적 면 | 해마다 계열 몫을 위아래로 쌓아 전체를 100%로 맞춘 면 그래프로 구성 비율의 변화를 보이는 그림 | - | 구성, 추이 | 초기 조각 |
| [`oss-xkcd-pie`](../pieces/oss-xkcd-pie/index.html) | chart.xkcd 손그림 파이 | 몫을 손그림 부채꼴로 나눈 chart.xkcd 기본 파이 차트 | - | 구성 | 초기 조각 |
| [`pie-few-parts`](../pieces/pie-few-parts/index.html) | 2-4 조각 파이 | 반을 넘는 결론 조각을 한쪽으로 펼쳐 살짝 떼어 내 강조 면으로 칠하고 그 조각 안에 몫을, 나머지 2-3 조각은 반대쪽에 모아 조각 안에 이름과 몫을 넣는 파이 차트 | part-whole | 구성 | 테마를 바꿔 쓰는 조각 |
| [`segmented-share-bar`](../pieces/segmented-share-bar/index.html) | 한 줄 비율 막대 | 전체를 판 폭 막대 하나로 놓고 몫대로 칸을 나눈 뒤, 결론 칸 하나만 위아래로 솟게 키워 강조 면으로 칠하고 그 안에 몫과 분모를 넣는 한 줄 비율 막대 | - | 구성 | 테마를 바꿔 쓰는 조각 |
| [`stacked-bar-100`](../pieces/stacked-bar-100/index.html) | 한 구간 강조 100% 누적 가로 막대 | 행마다 100%로 쌓은 가로 막대에서 한 구간만 강조색으로 맨 왼쪽에 모아 그 몫이 행마다 얼마나 다른지 계단으로 보이는 차트 | - | 구성, 비교 | 초기 조각 |
| [`stacked-bar-totals`](../pieces/stacked-bar-totals/index.html) | 범주별 쌓은 막대, 합계 정렬 | 범주를 합계 큰 순서로 쌓은 세로 막대로 세우고 결론 범주의 기둥만 넓게 벌려 바닥의 강조 층 안에 값을, 같은 층은 다른 기둥에도 옅게 깔아 견주고 합계는 기둥 끝에 두는 쌓은 막대 | category-series | 구성, 비교 | 테마를 바꿔 쓰는 조각 |
| [`table-checklist-status`](../pieces/table-checklist-status/index.html) | 상태 점검표 | 완료 항목은 옅게 두고 기한을 날짜 띠의 점으로 찍어 다음 결정 항목의 상태 칩만 강조함 | matrix | 구성 | 테마를 바꿔 쓰는 조각 |
| [`table-pivot-totals`](../pieces/table-pivot-totals/index.html) | 행·열 합계가 있는 피벗 표 | 행과 열을 각각 2단으로 묶은 피벗 표. 오른쪽 합계 열 앞에는 세로선, 맨 아래 합계 행 위에는 가로선이 있다. 강조 칸에는 값과 그 값이 열 합계에서 차지하는 비율을 함께 표시한다. | matrix | 구성, 비교 | 테마를 바꿔 쓰는 조각 |
| [`ternary-shares`](../pieces/ternary-shares/index.html) | 세 몫 삼각 좌표 | 대부분의 작업에서 준비 시간이 과반 | ternary | 구성 | 테마를 바꿔 쓰는 조각 |
| [`treemap-change-color`](../pieces/treemap-change-color/index.html) | 면적은 규모, 색은 증감 | 범주를 올해 규모대로 칸 넓이를 나누고 칸 색으로 전년 대비 증감을 보이는 트리맵. 줄어든 칸은 강조색 옅은 면(많이 줄수록 진함), 늘어난 칸은 회색 단계로 칠하고, 큰 칸 가운데 가장 크게 줄어든 칸 하나를 강조 면으로 칠해 그 안에 이름 아래 증감률을 넣음 | xy | 구성, 편차 | 테마를 바꿔 쓰는 조각 |
| [`treemap-flat`](../pieces/treemap-flat/index.html) | 한 단 트리맵 | 범주 8-30개를 값 크기대로 정사각에 가까운 칸으로 나눠 판 전체를 채우고 결론 칸 하나만 강조 면으로 칠해 그 안에 값과 몫을, 나머지 칸은 큰 칸일수록 진하게 칠해 칸 안 왼쪽 위에 이름과 값을 넣는 트리맵 | category-value | 구성 | 테마를 바꿔 쓰는 조각 |
| [`treemap-nested`](../pieces/treemap-nested/index.html) | 두 단 트리맵, 한 묶음 강조 | 큰 묶음 안에 작은 칸을 넓이 = 값으로 채우고 한 묶음만 강조색 농도로 칠해 전체에서 그 묶음이 차지하는 몫을 보여 주는 트리맵 | - | 구성, 위계 | 초기 조각 |
| [`unit-dots-people-share`](../pieces/unit-dots-people-share/index.html) | 점 하나 = 1명 격자, 몫 무리 | 수강생 한 명을 점 하나로 놓고 완강한 무리의 인원과 비율을 괄호에 붙인다. | part-whole | 구성, 단일 수치 | 낱개 표식 |
| [`unit-icon-stack-groups`](../pieces/unit-icon-stack-groups/index.html) | 범주별 사람 아이콘 줄의 구성 | 범주마다 사람 아이콘을 한 줄로 늘어놓고 앞쪽 강조 무리(신입)와 뒤쪽 회색 무리(경력)의 길이로 구성과 범주 간 크기를 함께 보인다. | category-series | 구성, 비교 | 낱개 표식 |
| [`unit-parliament-seats`](../pieces/unit-parliament-seats/index.html) | 반원 좌석 | 표 하나를 좌석 하나로 반원에 놓고, 꼭대기 틈(과반선)을 넘어간 찬성 무리와 판정 수를 반원 가운데에 보인다. | part-whole | 구성, 단일 수치 | 낱개 표식 |
| [`unit-venn-dots`](../pieces/unit-venn-dots/index.html) | 겹침 영역 안 점 | 고객 한 명을 점 하나로 두 집합 원 안에 나눠 담고, 겹친 영역의 점 무리만 칠해 그 아래에 인원을 넣는다. | part-whole | 구성, 관계 | 낱개 표식 |
| [`unit-waffle-multiples`](../pieces/unit-waffle-multiples/index.html) | 그룹별 10×10 격자 나란히 | 그룹마다 100칸 격자를 아래부터 칠해 나란히 두고, 칠한 칸이 가장 적은 격자를 크게 키워 % 를 칠한 무리 안에 넣는다. | category-value | 구성, 비교 | 낱개 표식 |
| [`venn-sets-overlap`](../pieces/venn-sets-overlap/index.html) | 집합 2-3개 겹침 크기 | 원 넓이를 집합 크기, 두 원이 겹친 넓이를 공통 크기로 맞춰 집합 2-3개를 겹쳐 놓고, 가장 많이 겹친 가운데 칸만 강조 면으로 칠해 그 안에 그 칸 수를 넣는 벤 다이어그램 | part-whole | 구성, 관계 | 테마를 바꿔 쓰는 조각 |
| [`waffle-percent`](../pieces/waffle-percent/index.html) | 강조 묶음 점 와플 | 점 하나를 한 사람으로 두고 묶음별로 채운 뒤 결론 묶음의 점만 강조 칠로 칠하고 바로 아래 이어 붙은 받침에 실제 수를 넣는 점 와플. 묶음 이름표는 그 묶음 점 바로 위 | - | 구성, 단일 수치 | 테마를 바꿔 쓰는 조각 |
| [`waterfall-bridge`](../pieces/waterfall-bridge/index.html) | 끝값 강조 폭포 차트 | 시작값에서 늘어난 몫(칠한 막대)과 줄어든 몫(빗금 막대)을 차례로 거쳐 끝값(강조색)에 닿는 과정을 가는 점선으로 이은 폭포 차트 | - | 구성, 편차 | 초기 조각 |

<a id="distribution"></a>

## 분포 · Distribution (35)

| 조각 | 이름 | 한 줄 | 데이터 꼴 | 질문 | 갈래 |
|---|---|---|---|---|---|
| [`base-frequency-polygon`](../pieces/base-frequency-polygon/index.html) | 도수분포다각형 | 같은 폭으로 나눈 구간의 중앙값에 도수를 찍고 이웃한 점을 직선으로 연결함 | - | 분포 | 초기 조각 |
| [`base-raincloud`](../pieces/base-raincloud/index.html) | 레인클라우드 | 같은 대기 시간 표본의 밀도와 사분위 범위, 개별 관측값을 한 축에 겹쳐 읽는다. | - | 분포 | 초기 조각 |
| [`base-range-bar`](../pieces/base-range-bar/index.html) | 공정별 최소 시간과 최대 시간 | 같은 시간 축 위에 공정별 최솟값에서 최댓값까지 막대를 놓은 범위도 | - | 분포 | 초기 조각 |
| [`box-plot-groups`](../pieces/box-plot-groups/index.html) | 그룹별 상자 | 그룹마다 최소·사분위·중앙값·최대를 가로 상자 줄로 그리고 사분위 폭이 가장 넓은 그룹의 줄만 두껍게 키워 상자를 강조 면으로 칠함. 중앙값 선 끝 쪽 상자 안에 중앙값을, 다른 그룹은 수염 끝에 중앙값을 붙이고 목표선을 세우는 상자 그림 | sample | 분포, 비교 | 테마를 바꿔 쓰는 조각 |
| [`boxen-tails`](../pieces/boxen-tails/index.html) | 꼬리 분위 상자 | 중앙값은 비슷해도 복합 검색의 상단 꼬리가 가장 김 | intervals | 분포 | 테마를 바꿔 쓰는 조각 |
| [`bubble-map-points`](../pieces/bubble-map-points/index.html) | 지점별 관측량 | 섬의 관측소별 수집량과 위치를 함께 비교할 때 | geo-points | 분포 | 테마를 바꿔 쓰는 조각 |
| [`ci-forest-rows`](../pieces/ci-forest-rows/index.html) | 신뢰구간 행 | 각 행의 점은 추정치, 가로선의 양 끝은 신뢰구간, 이름 아래 숫자는 표본 크기를 나타낸다. 세로 기준선(기본값 0)을 걸치는 구간은 양 끝이 둥근 막대로 강조한다. 막대 위의 흰 점이 추정치이고 그 아래에 추정값과 구간이 표시된다. | intervals | 분포, 편차 | 테마를 바꿔 쓰는 조각 |
| [`contour-levels`](../pieces/contour-levels/index.html) | 반응 지수 등고선 | 두 봉우리 중 오른쪽 위에서 반응 최대 | area | 분포 | 테마를 바꿔 쓰는 조각 |
| [`decision-boundary-2d`](../pieces/decision-boundary-2d/index.html) | 두 특성 평면의 점과 모델이 가른 경계, 잘못 갈린 점 수 | 두 특성을 가로·세로로 둔 평면에 점을 찍고(실제 종류는 모양), 모델이 가른 구역을 아주 옅은 톤으로, 구역 사이 경계를 남색 선으로 그린 머신러닝 입문 도해. 자기 구역이 아닌 곳에 놓인 점은 가는 강조 고리이고, 고리마다 가는 선이 점이 없는 빈 자리의 작은 받침 면으로 모여 그 안에 잘못 갈린 점 수를 넣음. 구역 이름은 그 구역의 빈 모서리에 「모델이 ○○로 가른 쪽」. 모델은 가우스 커널 분류기로 그림 안에서 계산 | xy | 분포, 관계, 개념 비교 | 테마를 바꿔 쓰는 조각 |
| [`diverging-likert-stacked`](../pieces/diverging-likert-stacked/index.html) | 순서 있는 응답 발산 누적 | 문항마다 척도 응답을 이어 붙이고 보통 칸의 한가운데를 기준선에 맞춰 부정은 왼쪽, 긍정은 오른쪽으로 뻗게 한 뒤, 부정 쪽으로 가장 길게 나간 문항 한 줄만 두껍게 키워 부정 칸을 강조 면으로 칠하고 왼쪽 끝 안에 부정 합 몫, 오른쪽 끝 안에 긍정 합을 넣는 발산 누적 막대 | category-series | 분포, 편차 | 테마를 바꿔 쓰는 조각 |
| [`dot-strip-distribution`](../pieces/dot-strip-distribution/index.html) | 집단별 점 분포 띠 | 집단마다 값 하나하나를 가로 띠 위 점으로 겹침 없이 쌓아 퍼짐을 보이고 중앙값 막대를 곁들여 한 집단만 강조하는 점 분포 차트 | - | 분포, 비교 | 초기 조각 |
| [`ecdf-cumulative`](../pieces/ecdf-cumulative/index.html) | 누적 몫 곡선 | 값마다 그 값 안에 든 몫을 계단 곡선으로 쌓고 기준 몫(90% 등) 선을 가로로 그음. 곡선이 그 선을 지나는 지점까지의 곡선 아래를 강조 면으로 칠하고 그 높이에서 오른쪽으로 펼친 꼬리표 안에 지나는 지점의 값을 넣고, 지나간 뒤 꼬리는 옅은 면에 남은 건수와 가장 늦은 값을 적는 누적 분포 곡선 | sample | 분포 | 테마를 바꿔 쓰는 조각 |
| [`heatmap-week-hour`](../pieces/heatmap-week-hour/index.html) | 요일 x 시간대 히트맵 | 요일 7행과 시간대 열의 격자를 한 색 농도로 칠하고 가장 진한 칸 하나에만 값과 짧은 주석을 다는 히트맵 | - | 분포, 공간 | 초기 조각 |
| [`histogram-median`](../pieces/histogram-median/index.html) | 중앙값 구간 강조 히스토그램 | 구간 막대로 값이 어떻게 퍼졌는지 보이고 중앙값 세로선과 그 값이 든 구간 하나만 강조하는 히스토그램 | - | 분포 | 초기 조각 |
| [`histogram-threshold-tail`](../pieces/histogram-threshold-tail/index.html) | 기준선 넘은 꼬리 구간 강조 | 구간별 분포를 히스토그램으로 세우고 기준선 오른쪽 구역을 옅게 깐 뒤 꼬리 막대만 강조색으로 칠함. 꼬리 막대를 같은 눈금으로 한 기둥에 모아 구역 끝에 세우고 그 기둥 안에 꼬리 몫을 넣는 히스토그램 | sample | 분포, 편차 | 테마를 바꿔 쓰는 조각 |
| [`kde-overlap-groups`](../pieces/kde-overlap-groups/index.html) | 집단 분포 겹친 넓이 | 집단 2-4개의 표본을 가우스 커널로 부드럽게 편 밀도 곡선을 같은 가로 눈금 위에 겹쳐 그리고, 비교할 두 집단이 겹친 넓이(두 곡선 가운데 낮은 쪽 아래)를 강조 면으로 칠해 그 안에 겹친 몫(%)을 넣는 분포 겹침 그림 | sample | 분포 | 테마를 바꿔 쓰는 조각 |
| [`oss-echarts-boxplot`](../pieces/oss-echarts-boxplot/index.html) | 박스플롯 | 최솟값·사분위·중앙값·최댓값을 상자와 수염으로 그려 묶음별 분포를 견주는 기본 박스플롯 | - | 분포, 비교 | 초기 조각 |
| [`oss-echarts-heatmap`](../pieces/oss-echarts-heatmap/index.html) | 히트맵 | 두 범주 축이 만나는 칸을 명도로 칠해 값의 높낮이 무늬를 보이는 기본 히트맵 | - | 분포, 비교 | 초기 조각 |
| [`oss-plot-beeswarm`](../pieces/oss-plot-beeswarm/index.html) | 겹치지 않게 쌓은 점 분포 | 값마다 점 하나를 놓고 겹치는 점을 위아래로 비켜 쌓아 개별 관측과 분포 모양을 함께 보이는 점 분포 | - | 분포 | 초기 조각 |
| [`oss-plot-box`](../pieces/oss-plot-box/index.html) | 가로 상자 수염 그림 | 묶음마다 중앙값, 사분위 상자, 수염, 벗어난 점을 가로로 그어 퍼짐과 치우침을 비교하는 상자 그림 | - | 분포, 비교 | 초기 조각 |
| [`oss-plot-density`](../pieces/oss-plot-density/index.html) | 2차원 밀도 등고선 | 점 구름 위에 같은 밀도를 잇는 등고선을 겹쳐 무리가 몇 개이고 어디에 모였는지 보이는 그림 | - | 분포, 관계 | 초기 조각 |
| [`oss-plot-hexbin`](../pieces/oss-plot-hexbin/index.html) | 육각 칸 밀도 산점도 | 점이 많아 겹치는 산점도를 육각 칸으로 묶고 칸마다 점 수를 진하기로 칠한 2차원 밀도 그림 | - | 분포, 관계 | 초기 조각 |
| [`oss-plot-histogram`](../pieces/oss-plot-histogram/index.html) | 구간 나눔 히스토그램 | 값의 범위를 같은 폭 구간으로 나누고 구간마다 관측 수를 막대 높이로 세운 히스토그램 | - | 분포 | 초기 조각 |
| [`oss-plot-tick`](../pieces/oss-plot-tick/index.html) | 눈금 띠 분포 그림 | 관측마다 짧은 눈금 하나를 줄 위에 그어 묶음별 값이 어디에 몰렸는지 보이는 띠 그림 | - | 분포, 비교 | 초기 조각 |
| [`polar-wind-rose`](../pieces/polar-wind-rose/index.html) | 풍향별 풍속 분포 | 가상 관측에서 바람이 불어온 방향. 반지름은 전체 관측 중 비율이며 안쪽부터 약풍·중풍·강풍. | radial | 분포 | 테마를 바꿔 쓰는 조각 |
| [`population-pyramid`](../pieces/population-pyramid/index.html) | 나이 구간 양쪽 막대 | 가운데 나이 구간 열을 두고 두 집단을 같은 눈금의 막대로 왼쪽·오른쪽에 뻗은 뒤 불룩한 한 구간 줄만 두껍게 키워 그 쪽 막대를 강조 면으로 칠하고 막대 끝 안에 인원을 넣는 인구 피라미드. 나머지 막대도 끝 안에 값 | category-series | 분포, 비교 | 테마를 바꿔 쓰는 조각 |
| [`qq-plot-normal`](../pieces/qq-plot-normal/index.html) | 정규 Q-Q 그림, 꼬리에서 직선을 벗어난 점 강조 | 값을 작은 순서로 놓아 정규분포라면 그 순서에 올 위치(표준정규 분위)에 찍고, 1·3사분위를 지나는 기준선을 점선으로, 정규분포일 때 점이 들 95% 범위를 옅은 띠로 깖. 점은 흰 고리. 띠 밖으로 벗어난 점이 많은 꼬리를 그 점들을 따라 감싸는 가는 강조 캡슐로 칠하고 빈 모서리 쪽으로 이어 붙은 받침 면 안에 벗어난 점 수, 딸린 글에 끝 점의 실제 값과 기준선 값을 넣는 분포 진단 그림 | xy | 분포 | 테마를 바꿔 쓰는 조각 |
| [`residual-plot`](../pieces/residual-plot/index.html) | 잔차 그림, 깔때기처럼 벌어지는 구간 강조 | 예측값마다 잔차(실제 − 예측)를 찍고 잔차 0을 점선으로 그은 뒤, 예측값 범위를 같은 폭 구간으로 나눠 구간별 잔차 폭(제곱평균제곱근의 2배)을 옅은 톤과 가는 테의 위아래 대칭 깔때기 띠로 깖(점은 흰 고리). 폭이 가장 넓은 구간은 띠 테를 그라디언트로 칠하고 그림 오른쪽에 그 ±폭만큼 선 가는 강조 캘리퍼와 이어 붙은 받침 면 안에 ±폭, 딸린 글에 가장 좁은 구간의 폭을 넣는 모형 진단 산점도. 가장 좁은 구간은 가는 남색 캘리퍼 | xy | 분포, 관계 | 테마를 바꿔 쓰는 조각 |
| [`ridgeline-groups`](../pieces/ridgeline-groups/index.html) | 겹친 산 모양 분포 | 그룹마다 분포를 같은 가로 눈금 위 산 모양으로 한 줄씩 겹쳐 쌓고, 봉우리가 옮겨 간 줄만 칸을 크게 잡아 강조 면으로 칠함. 그 봉우리 아래 안쪽에 봉우리 값을 넣고 비교 줄의 산을 같은 높이 점선으로 겹쳐 어디서 옮겨 왔는지 보이는 릿지라인 | sample | 분포, 추이 | 테마를 바꿔 쓰는 조각 |
| [`silhouette-clusters`](../pieces/silhouette-clusters/index.html) | 군집별 실루엣 분포 | 혼합형 표본 전체가 평균 아래 | distribution | 분포 | 테마를 바꿔 쓰는 조각 |
| [`stem-and-leaf`](../pieces/stem-and-leaf/index.html) | 줄기와 잎 | 완료 시간이 40분대에 가장 많이 집중 | distribution | 분포 | 테마를 바꿔 쓰는 조각 |
| [`tile-grid-repeat-trials`](../pieces/tile-grid-repeat-trials/index.html) | 격자 관찰판 | 반복한 문의의 분류를 순서대로 놓고 관심 범주의 빈도를 집계함 | sample | 분포, 단일 수치 | 덱 인포그래픽 |
| [`unit-dot-histogram`](../pieces/unit-dot-histogram/index.html) | 점 쌓은 히스토그램 | 과제 하나를 표식 하나로 처리 일수 칸에 쌓고, 가장 높은 기둥 꼭대기 덩어리 안에 건수를 넣는다. | sample | 분포 | 낱개 표식 |
| [`unit-people-pyramid`](../pieces/unit-people-pyramid/index.html) | 사람 아이콘 나이 구간 피라미드 | 사람 한 명을 아이콘 하나로 놓고 나이 구간마다 남성은 왼쪽, 여성은 오른쪽으로 쌓아 가장 긴 줄의 연령대와 인원을 가운데 판에 보인다. | category-series | 분포, 구성 | 낱개 표식 |
| [`violin-groups`](../pieces/violin-groups/index.html) | 그룹별 밀도 모양 | 세로 점수 축 위에 그룹마다 표본 밀도를 좌우 대칭 모양으로 그리고, 두 봉우리로 가장 뚜렷이 갈린 그룹의 열을 넓혀 그 바이올린을 강조 면으로 칠한 뒤 두 봉우리 자리 안에 각 봉우리 값과 그 무리 인원을 넣는 바이올린 | sample | 분포 | 테마를 바꿔 쓰는 조각 |

<a id="relationship"></a>

## 관계 · Relationship (32)

| 조각 | 이름 | 한 줄 | 데이터 꼴 | 질문 | 갈래 |
|---|---|---|---|---|---|
| [`anscombe-same-stats`](../pieces/anscombe-same-stats/index.html) | 같은 통계, 다른 모양 | 자료마다 같은 눈금의 작은 산점도 칸에 회귀선과 평균점을 그리고, 네 칸 아래 받침 면 한 장에 네 자료가 같은 상관계수와 같은 평균·기울기를 넣음. 칸마다 평균점에서 받침으로 선을 내려 네 칸이 한 숫자로 묶임. 요약 통계만 보고 판단하면 안 된다는 것을 보이는 데이터 분석 강의용 그림 | xy | 관계, 분포 | 테마를 바꿔 쓰는 조각 |
| [`attention-heatmap`](../pieces/attention-heatmap/index.html) | 어텐션 히트맵(낱말 × 낱말) | 행은 지금 읽는 낱말, 열은 참조하는 낱말이다. 가중치가 클수록 칸의 남색이 짙다. 강조한 행과 열이 만나는 칸은 높이와 폭을 넓혀 가중치를 크게 표시하고, 값이 없는 칸은 비워 둔다. | matrix | 관계, 연결 | 테마를 바꿔 쓰는 조각 |
| [`base-quadrant-scatter`](../pieces/base-quadrant-scatter/index.html) | 4분면 산점도 | 두 수치로 정한 좌표에 관측점을 놓고 기준선 두 개로 네 영역을 구분하는 산점도 | - | 관계 | 초기 조각 |
| [`base-surface-3d`](../pieces/base-surface-3d/index.html) | 3차원 표면 | 온도와 시간을 바닥의 두 축에 놓고 각 조건에서 얻는 수율을 연속 표면의 높이로 표시함 | - | 관계 | 초기 조각 |
| [`bias-variance-tradeoff`](../pieces/bias-variance-tradeoff/index.html) | 복잡도에 따른 두 오차와 합, 가장 낮은 곳에서 올라온 강조 줄기 | 모델 복잡도 단계마다 편향²(아래 면)과 분산(위 면)을 쌓아 두 면의 윗선이 곧 전체 오차가 되게 그린 머신러닝 입문 도해. 두 면은 옅은 톤과 가는 테, 합 곡선은 단계마다 흰 고리 마디. 편향² 면은 오른쪽으로 얇아지고 분산 면은 두꺼워져 합이 U자를 그리고, 합이 가장 낮은 단계에서만 강조 줄기가 위로 올라와 골짜기 위 작은 받침 면 안에 가장 낮은 전체 오차와 단계를 넣음. 면 이름은 한글 풀이를 면 안에, 편향²·분산 용어는 작은 꼬리표. 아래 줄 양 끝에 덜 맞춤·지나치게 맞춤 | xy | 관계, 구성 | 테마를 바꿔 쓰는 조각 |
| [`bubble-three-measures`](../pieces/bubble-three-measures/index.html) | 크기까지 세 값 | 항목마다 가로·세로 두 값으로 자리를 잡고 원 크기로 셋째 값을 보여, 큰 원 가운데 자리가 튀는 하나를 강조 면 원으로 칠해 그 안에 이름과 크기 값을 넣는 버블 차트 | xy | 관계, 비교 | 테마를 바꿔 쓰는 조각 |
| [`calibration-curve`](../pieces/calibration-curve/index.html) | 보정 곡선, 대각선에서 가장 먼 구간 강조 | 왼쪽 판은 예측 확률 구간마다 구간 안 예측 평균과 실제 양성 비율을 찍어 이은 보정 곡선, 예측과 실제가 같은 대각선(점선), 곡선과 대각선 사이 옅은 면. 구간마다 점에서 대각선까지 가는 세로선, 대각선에서 가장 먼 구간은 그 세로선만 그라디언트 강조선. 오른쪽 판은 구간마다 실제 − 예측을 0에서 뻗는 가는 선과 끝 마디(롤리팝)로 놓고 가장 먼 구간은 가는 강조 줄기 끝에 붙은 받침 면 안에 차이(%p), 이름에 구간, 딸린 글에 실제 비율을 넣는 모형 진단 차트. 좁은 판은 오른쪽 막대만 | xy | 관계, 편차 | 테마를 바꿔 쓰는 조각 |
| [`clustermap-reordered`](../pieces/clustermap-reordered/index.html) | 군집 재정렬 열지도 | 비교형 집단에서 함께 높은 조회·비교·저장 | matrix | 관계 | 테마를 바꿔 쓰는 조각 |
| [`connected-scatter-path`](../pieces/connected-scatter-path/index.html) | 시간 순으로 이은 점 | 시점마다 두 값을 점으로 찍어 시간 순으로 잇고 마디마다 방향 화살을 단 뒤, 방향이 꺾인 마디를 모서리로 하는 강조 면을 빈 쪽에 펼쳐 그 안에 시점과 두 값을 넣는 연결 산점도. 꺾인 뒤 경로는 강조색 | xy | 관계, 추이 | 테마를 바꿔 쓰는 조각 |
| [`correlogram-matrix`](../pieces/correlogram-matrix/index.html) | 지표 쌍 상관 칸 | 지표 이름을 대각선 계단에 놓고 아래 삼각 칸마다 상관 세기만큼 큰 원과 계수를 넣되, 가장 강한 쌍을 첫 열·끝 행으로 돌려 왼쪽 아래 모서리 칸을 넓힌 강조 면 안에 그 계수를 넣는 상관 행렬 | matrix | 관계 | 테마를 바꿔 쓰는 조각 |
| [`embedding-space-map`](../pieces/embedding-space-map/index.html) | 임베딩 공간 지도(가장 가까운 이웃) | 낱말을 뜻이 비슷할수록 가깝게 놓은 2차원 지도에 점과 이름으로 펼치고 같은 무리를 옅은 둥근 면으로 묶은 뒤, 물은 낱말 자리에 강조 캡슐을 세워 그 안에 거리를 넣는 산점도. 가장 가까운 이웃까지 거리를 반지름으로 한 점선 원(안에 다른 낱말이 없음)과 이웃에서 캡슐로 들어오는 선, 2·3번째 이웃은 진한 점과 굵은 이름. 좁은 판에서는 보통 낱말 이름을 솎음 | xy | 관계, 분포 | 테마를 바꿔 쓰는 조각 |
| [`formula-term-levers`](../pieces/formula-term-levers/index.html) | 식 분해 | 월 지출을 곱셈 항으로 나누고 각 항의 현재값과 목표값을 경사면으로 연결한다. | blocks | 관계, 구성 | 덱 인포그래픽 |
| [`heatmap-category-matrix`](../pieces/heatmap-category-matrix/index.html) | 범주 × 범주 칸 | 두 범주 축의 칸을 짙기 단계로 칠하고 가장 짙은 칸의 행과 열을 넓혀 그 칸을 큰 강조 면으로 만든 뒤 그 안에 값과 분모를 넣는 히트맵 | matrix | 관계, 비교 | 테마를 바꿔 쓰는 조각 |
| [`hexbin-density`](../pieces/hexbin-density/index.html) | 점 수천 개 육각 농도 | 점 수천 개를 육각 칸에 모아 칸의 짙기와 크기로 몰림을 보이고, 사람이 가장 많이 든 무리를 큰 육각 강조 면으로 덮어 그 안에 든 수를 넣는 육각 묶음 산점도 | xy | 관계, 분포 | 테마를 바꿔 쓰는 조각 |
| [`hinton-matrix`](../pieces/hinton-matrix/index.html) | 부호와 가중치 | 입력 6과 출력 3 사이에 가장 큰 음의 가중치 | matrix | 관계 | 테마를 바꿔 쓰는 조각 |
| [`joint-scatter-marginals`](../pieces/joint-scatter-marginals/index.html) | 산점도와 위·옆 분포 | 산점도 위의 막대는 가로축 값의 분포를, 오른쪽 막대는 세로축 값의 분포를 나타낸다. 테두리 안의 남색 점이 강조 구역에 속하며, 왼쪽 위 모서리에 점의 개수와 전체에서 차지하는 비율이 표시된다. 두 분포에서 이 구역에 해당하는 막대는 짙은 색이다. | xy | 관계, 분포 | 테마를 바꿔 쓰는 조각 |
| [`oss-chartjs-bubble`](../pieces/oss-chartjs-bubble/index.html) | Chart.js 기본 거품 | 가로·세로 위치와 원 크기로 세 수량을 함께 보이는 Chart.js 기본 거품 차트 | - | 관계, 비교 | 초기 조각 |
| [`oss-chartjs-scatter`](../pieces/oss-chartjs-scatter/index.html) | Chart.js 기본 산점도 | 두 수량의 짝 48개를 점으로 찍은 Chart.js 기본 산점도 | - | 관계, 분포 | 초기 조각 |
| [`oss-echarts-bubble`](../pieces/oss-echarts-bubble/index.html) | 거품 | 산점도의 점 크기에 세 번째 값을 실어 세 값을 함께 보이는 기본 거품 차트 | - | 관계, 비교 | 초기 조각 |
| [`oss-echarts-scatter`](../pieces/oss-echarts-scatter/index.html) | 산점 | 두 값을 가로·세로 좌표로 찍어 둘의 관계를 보이는 기본 산점도 | - | 관계, 분포 | 초기 조각 |
| [`oss-mermaid-class`](../pieces/oss-mermaid-class/index.html) | Mermaid 클래스 다이어그램 | 클래스 셋의 속성·메서드 칸과 연관·합성 관계선을 그린 Mermaid 기본 클래스 다이어그램 | - | 관계, 위계, 과정·구조 | 초기 조각 |
| [`oss-mermaid-er`](../pieces/oss-mermaid-er/index.html) | Mermaid 개체 관계도 | 개체 넷의 속성 표와 까마귀발 표기 관계선을 그린 Mermaid 기본 개체 관계도 | - | 관계, 과정·구조 | 초기 조각 |
| [`oss-plot-regression`](../pieces/oss-plot-regression/index.html) | 선형 회귀선과 신뢰 띠 | 산점도 위에 직선 회귀선과 95% 신뢰 띠를 겹쳐 두 값이 함께 움직이는 정도를 보이는 그림 | - | 관계 | 초기 조각 |
| [`pairplot-matrix`](../pieces/pairplot-matrix/index.html) | 지표 쌍 산점도 격자 | 지표 3~4개의 분포는 대각선의 막대로, 두 지표 사이의 관계는 왼쪽 아래의 산점도와 추세선으로 나타낸다. 오른쪽 위에는 상관계수의 절댓값이 가장 큰 쌍이 남색 점과 굵은 추세선으로 확대되어 있고, 모서리에 상관계수 r이 표시된다. | matrix | 관계, 분포 | 테마를 바꿔 쓰는 조각 |
| [`partial-dependence-ice`](../pieces/partial-dependence-ice/index.html) | 건물별 냉방 수요 | 외기온이 높아지면 냉방 수요 예측치의 상승이 가속 | line | 관계 | 테마를 바꿔 쓰는 조각 |
| [`payoff-matrix-2x2`](../pieces/payoff-matrix-2x2/index.html) | 2인 보수 행렬, 균형 칸 강조 | 두 행위자의 전략을 2×2로 배치한다. 각 칸의 왼쪽 아래에는 행 쪽 보수, 오른쪽 위에는 열 쪽 보수를 적는다. 칸 사이 화살표는 상대의 전략에 대한 최선의 대응을 가리킨다. 균형 칸과 그 칸으로 향하는 화살표는 강조색으로, 비교할 칸은 점선 테두리로 표시한다. | matrix | 관계, 개념 비교 | 테마를 바꿔 쓰는 조각 |
| [`permission-matrix-ramp`](../pieces/permission-matrix-ramp/index.html) | 역할 × 자원 권한 단계 표 | 역할별로 각 자원에 대한 권한을 표시한다. 권한이 높을수록 칸의 남색이 짙고 아래쪽 눈금이 많이 채워진다. 점선 테두리는 권한이 없음을 뜻한다. 강조한 역할의 행에서는 최고 권한에 해당하는 칸만 강조색으로 표시한다. | matrix | 관계, 개념 비교 | 테마를 바꿔 쓰는 조각 |
| [`regression-ci-band`](../pieces/regression-ci-band/index.html) | 회귀선과 신뢰 띠 | 점들에 최소제곱 회귀선을 긋고 평균 반응의 95% 신뢰 띠를 옅은 면으로 깖. 회귀선을 빗변으로 하는 기울기 삼각형을 강조 면으로 세워 그 안에 기울기 값을 넣고, 두 다리 옆에 가로 증가와 세로 증가를 적어 기울기 = 세로 ÷ 가로를 보임. 띠가 가장 넓은 끝에 띠 이름 | xy | 관계 | 테마를 바꿔 쓰는 조각 |
| [`roc-pr-curves`](../pieces/roc-pr-curves/index.html) | ROC·PR 곡선 한 쌍, 고른 기준점 강조 | 기준점(임계값)마다 재현율·오탐률·정밀도를 찍어 이은 ROC와 PR 곡선을 나란히 두고, 고른 기준점 1곳에서 오른쪽으로 강조 줄기를 내어 받침 면 안에 재현율과 오탐률·정밀도를 넣는 곡선 한 쌍. PR 쪽 같은 기준점은 큰 고리. 무작위 기준선은 점선(ROC 대각선, PR은 양성 비율 가로선), ROC 곡선 아래는 옅은 면과 AUC 꼬리표. 좁은 판은 ROC만 | line | 관계, 개념 비교 | 테마를 바꿔 쓰는 조각 |
| [`scatter-quadrant`](../pieces/scatter-quadrant/index.html) | 사분면 강조 산점도 | 두 기준선으로 점들을 네 칸에 나누고 한 사분면의 점만 강조색으로 칠해 그 무리를 가리키는 산점도 | - | 관계, 분포 | 초기 조각 |
| [`scatter-trend-outliers`](../pieces/scatter-trend-outliers/index.html) | 추세선과 벗어난 점 | 점들에 직선 추세를 긋고, 추세에서 가장 멀리 벗어난 점의 차이를 윗변이 추세선을 따라가는 면으로 세워 그 안에 이름과 추세 대비 차이를 넣음. 두 번째로 벗어난 점은 옅은 면에 이름과 차이를 적는 산점도 | xy | 관계 | 테마를 바꿔 쓰는 조각 |
| [`unit-matrix-dots`](../pieces/unit-matrix-dots/index.html) | 칸 안 점 개수 | 범주 두 개가 만나는 칸마다 건수만큼 표식을 채우고, 가장 많이 찬 칸만 칠해 그 칸 오른쪽 아래에 건수를 넣는다. | matrix | 관계, 분포 | 낱개 표식 |

<a id="flow"></a>

## 흐름 · Flow (35)

| 조각 | 이름 | 한 줄 | 데이터 꼴 | 질문 | 갈래 |
|---|---|---|---|---|---|
| [`alluvial-membership-shift`](../pieces/alluvial-membership-shift/index.html) | 3-4시점에 걸쳐 무리 소속이 바뀌는 충적도와 끝까지 옮겨 간 무리 하나 | 시점마다 흰 면 + 가는 테 캡슐에 범주를 위에서부터 쌓고(캡슐 길이 = 그 시점 범주 인원), 같은 소속 경로를 밟은 무리마다 시점 사이를 남색 띠로 이음. 띠 굵기는 무리 크기, 그 구간에서 소속을 옮긴 띠는 진하고 머문 띠는 옅음. 끝까지 한 범주로 옮겨 간 무리 하나는 처음부터 끝까지 한 장의 강조 띠로 따라가고, 띠가 곧게 펴진 구간 안에 그 무리 크기와 경로를 넣음. 첫 시점 왼쪽에 범주 이름, 끝 시점 오른쪽에 범주 이름과 인원(넓을 때) | links | 흐름, 추이 | 테마를 바꿔 쓰는 조각 |
| [`block-funnel-slabs`](../pieces/block-funnel-slabs/index.html) | 단계별 막대와 전환율 위에 최대 이탈률을 붙인 깔때기 면 | 단계별 남은 건수를 축 있는 막대로 그리고 막대 사이에 전환율을 적은 뒤, 가장 크게 빠진 구간의 이탈률을 아래 숫자로 세운다. | steps | 흐름, 비교 | 블록 포스터 |
| [`chord-exchange`](../pieces/chord-exchange/index.html) | 그룹 간 주고받은 양 | 그룹마다 바깥 고리에 나간 양만큼 호를 두고 그룹 쌍마다 양 끝 폭이 방향별 양인 띠로 잇되, 가장 굵은 쌍을 타원 판의 왼쪽·오른쪽 끝에 마주 놓아 판을 가로지르는 강조 띠 안에 쌍 합계를, 양 끝 호 위에 방향별 값을 넣는 코드 다이어그램 | links | 흐름, 연결 | 테마를 바꿔 쓰는 조각 |
| [`cone-funnel-select-one`](../pieces/cone-funnel-select-one/index.html) | 선별 원뿔 | 후보 음원이 심사 기준을 거쳐 하나의 안내음으로 좁혀지는 과정 | category-value | 흐름, 분포 | 덱 인포그래픽 |
| [`container-agent-tools`](../pieces/container-agent-tools/index.html) | 묶음 → 실행자 → 도구 | 음원 묶음을 받은 편집기가 작업에 맞는 도구를 고르는 흐름 | links | 흐름, 연결 | 덱 인포그래픽 |
| [`fanout-return-ledger`](../pieces/fanout-return-ledger/index.html) | 쪼개고 되돌리기 | 접수 원장을 처리 결과별 수량 띠로 펼치고 재접수할 갈래를 원장으로 연결함 | links | 흐름, 구성 | 덱 인포그래픽 |
| [`funnel-stage-bars`](../pieces/funnel-stage-bars/index.html) | 단계 세로 단 깔때기, 가장 큰 이탈 강조 | 단계마다 남은 수를 칸 높이를 채우는 세로 단으로 세우고 단 사이를 흐름 면으로 이은 뒤, 다음 단 위에 빠진 몫을 점선 칸으로 남겨 이탈률을 적고, 가장 많이 빠지는 단계 사이 1곳만 그 칸을 강조 면으로 칠해 이탈률과 빠진 수를 넣는 깔때기 | steps | 흐름, 비교 | 테마를 바꿔 쓰는 조각 |
| [`funnel-stage-drop`](../pieces/funnel-stage-drop/index.html) | 구간 이탈 강조 깔때기 | 단계마다 남은 수를 막대로 세우고 단계 사이에 빠진 비율을 적어 가장 많이 빠지는 구간 한 곳만 강조하는 가로 깔때기 | - | 흐름, 비교 | 초기 조각 |
| [`gate-pipeline-stages`](../pieces/gate-pipeline-stages/index.html) | 관문 파이프라인 | 정산 산출물이 계단을 오르고 각 단차의 체크 표시에서 다음 단계로 넘어가는 조건을 읽음 | steps | 흐름, 과정·구조 | 덱 인포그래픽 |
| [`input-agent-checklist`](../pieces/input-agent-checklist/index.html) | 입력·처리·점검 흐름 | 자료집 개정 요청을 처리하고 점검을 마친 자료집 수와 사람의 승인을 연결함 | steps | 흐름, 과정·구조 | 덱 인포그래픽 |
| [`memory-read-write`](../pieces/memory-read-write/index.html) | 기억마다 한 줄, 회차별 쓰기·읽기 | 기억마다 한 줄에 쓰기는 빈 고리, 읽기는 찬 고리로 표시하고 직전 접근에서 다시 읽기까지 가장 긴 구간에 회차 차이를 표시하는 도해 | lanes | 흐름, 구조 | 테마를 바꿔 쓰는 조각 |
| [`metro-concept-lines`](../pieces/metro-concept-lines/index.html) | 개념 노선도 환승역 하나 | 과정·개념 노선마다 제 높이의 가로 줄을 달리다 45도로만 꺾여 가장 많은 노선이 지나는 환승역 하나로 모였다 다시 갈라지는 노선도. 노선은 색 대신 굵기(값)와 무늬(실선·겹줄·끊은 줄·점줄)로 가르고, 환승역만 큰 원으로 세워 그 안에 모이는 노선 수를 넣음. 지금 역은 겹 원 | metro | 흐름, 연결, 구조 | 테마를 바꿔 쓰는 조각 |
| [`object-pipeline-fail-step`](../pieces/object-pipeline-fail-step/index.html) | 실물 노드 공정 | 점토가 찻잔으로 바뀌는 과정에서 균열이 난 단계를 표시함 | steps | 흐름, 과정·구조 | 덱 인포그래픽 |
| [`orchestrator-fanout-return`](../pieces/orchestrator-fanout-return/index.html) | 지휘 에이전트 위임·회수 시간축 | 아래 가는 테 등줄기를 지휘 에이전트의 시간축으로 두고, 가는 위임선이 위로 올라가 하위 막대로 갈라지고 막대 끝에서 굵은 회수선이 내려옴. 다른 하위가 다 돌아온 뒤 하나만 기다린 구간을 등줄기 위 낮은 강조 알약(폭 = 기다린 시간)으로 부풀려 그 안에 기다린 시간을 넣는 위임 도해 | fanout | 흐름, 구조 | 테마를 바꿔 쓰는 조각 |
| [`oss-d3-chord`](../pieces/oss-d3-chord/index.html) | 부서 간 이동 코드 도해 | 원 둘레에 묶음을 호로 놓고 묶음 사이 오간 양을 띠 굵기로 이어 서로 주고받는 관계를 보이는 코드 도해 | - | 흐름, 연결 | 초기 조각 |
| [`oss-dagre-flow`](../pieces/oss-dagre-flow/index.html) | dagre 자동 배치 흐름도 | 노드와 간선 목록만 주면 dagre 가 층과 위치를 정하고 상자와 화살표를 SVG 로 그리는 기본 흐름도. 좁은 판에서는 위에서 아래로 배치 | - | 흐름, 연결, 과정·구조 | 초기 조각 |
| [`oss-echarts-sankey`](../pieces/oss-echarts-sankey/index.html) | 생키 | 마디 사이 흐름의 굵기로 양이 어디서 어디로 가는지 보이는 기본 생키 도표 | - | 흐름 | 초기 조각 |
| [`oss-mermaid-flowchart`](../pieces/oss-mermaid-flowchart/index.html) | Mermaid 순서도 | Mermaid flowchart 문법으로 판단 마름모와 두 갈래가 있는 업무 순서를 그린 기본 순서도 | - | 흐름, 과정·구조 | 초기 조각 |
| [`oss-mermaid-gitgraph`](../pieces/oss-mermaid-gitgraph/index.html) | Mermaid 깃 그래프 | 주 줄기에서 갈라진 기능 갈래가 커밋 둘 뒤 다시 합쳐지는 Mermaid 기본 깃 그래프 | - | 흐름, 일정 | 초기 조각 |
| [`oss-mermaid-journey`](../pieces/oss-mermaid-journey/index.html) | Mermaid 사용자 여정 | 구획 셋의 과업마다 만족 점수를 얼굴 높이로 찍은 Mermaid 기본 사용자 여정도 | - | 흐름, 과정·구조 | 초기 조각 |
| [`oss-mermaid-sankey`](../pieces/oss-mermaid-sankey/index.html) | Mermaid 생키 | 방문에서 가입과 결제로 갈라지는 양을 띠 굵기로 그린 Mermaid 기본 생키 | - | 흐름, 구성 | 초기 조각 |
| [`oss-mermaid-sequence`](../pieces/oss-mermaid-sequence/index.html) | Mermaid 시퀀스 도해 | 참여자 셋 사이에 오가는 요청과 응답을 위에서 아래 시간 순으로 적은 Mermaid 기본 시퀀스 도해 | - | 흐름, 과정·구조 | 초기 조각 |
| [`oss-mermaid-state`](../pieces/oss-mermaid-state/index.html) | Mermaid 상태도 | 시작점과 끝점 사이 상태 넷과 전이 이름을 둥근 상자와 화살표로 그린 Mermaid 기본 상태도 | - | 흐름, 과정·구조 | 초기 조각 |
| [`oss-rough-flow`](../pieces/oss-rough-flow/index.html) | roughjs 손그림 순서 상자 | 단계 상자를 손그림 선으로 그리고 손그림 화살표로 이은 roughjs 기본 순서 흐름. 좁은 판에서는 세로로 쌓음 | - | 흐름, 과정·구조 | 초기 조각 |
| [`parallel-categories`](../pieces/parallel-categories/index.html) | 범주 조합 흐름 띠 | 검색으로 유입돼 문서를 마친 경로가 최다 | flow | 흐름 | 테마를 바꿔 쓰는 조각 |
| [`sankey-three-stage`](../pieces/sankey-three-stage/index.html) | 세 단계 생키, 한 경로 강조 | 세 단계 사이로 양이 갈라지고 합쳐지는 띠를 굵기 = 양으로 그리고 한 경로만 강조색으로 칠한 흐름 그림 | - | 흐름, 구성 | 초기 조각 |
| [`sankey-two-column-shift`](../pieces/sankey-two-column-shift/index.html) | 두 열 사이 옮겨 간 양 | 앞 시점 분류와 뒤 시점 분류를 양 끝 기둥으로 세우고 그 사이를 양만큼 굵은 띠로 이어, 같은 칸에 머문 띠는 옅게, 다른 칸으로 건너간 가장 굵은 띠 하나를 강조 면으로 칠해 내려앉는 오른쪽 끝에 옮긴 양을 넣는 생키 | links | 흐름, 편차 | 테마를 바꿔 쓰는 조각 |
| [`sequence-two-lifelines`](../pieces/sequence-two-lifelines/index.html) | 두 참여자 시퀀스 도해 | 참여자 사이에 요청과 응답이 오가는 순서를 위에서 아래로 보여 주는 도해 | - | 흐름, 과정·구조, 관계 | 초기 조각 |
| [`table-funnel-steps`](../pieces/table-funnel-steps/index.html) | 단계별 전환과 이탈 | 가는 막대로 단계별 도달 인원을 비교하고 가장 낮은 전환율을 강조하는 표 | stages | 흐름 | 테마를 바꿔 쓰는 조각 |
| [`unit-people-funnel`](../pieces/unit-people-funnel/index.html) | 단계마다 줄어드는 사람 줄 | 단계마다 사람 줄을 하나씩 두고 바로 앞 단계에서 빠진 사람을 빈 사람으로 바꿔, 가장 크게 빠진 무리 줄 끝에 인원을 붙인다. | steps | 흐름 | 낱개 표식 |
| [`unit-queue-dots`](../pieces/unit-queue-dots/index.html) | 단계 앞에 줄 선 점 | 처리 단계를 접힌 통로 위 창구로 놓고, 창구마다 기다리는 건을 점 하나씩 줄 세워 가장 길게 밀린 줄 끝에 대기 건수를 붙인다. | steps | 흐름, 과정·구조 | 낱개 표식 |
| [`unit-tokens-routing`](../pieces/unit-tokens-routing/index.html) | 요청 점이 갈래로 나뉨 | 요청 하나를 점 하나로 놓고 분류 줄기에서 갈래로 흘러가 갈래 끝 무리로 쌓이게 해 사람 검토로 빠진 몫을 칠한다. | links | 흐름, 구성 | 낱개 표식 |
| [`vector-field`](../pieces/vector-field/index.html) | 평면 유속 벡터장 | 가상 수조의 동서·남북 유속. 화살 길이는 속력, 가는 선은 흐름이 지나는 길. | grid | 흐름 | 테마를 바꿔 쓰는 조각 |
| [`waveform-to-document`](../pieces/waveform-to-document/index.html) | 실물 변환 흐름 | 대관 회의 녹음이 발언 메모와 쟁점표를 거쳐 운영 결정문이 되는 흐름 | steps | 흐름, 과정·구조 | 덱 인포그래픽 |
| [`wiring-input-model-output`](../pieces/wiring-input-model-output/index.html) | 원리 배선도 | 접수 문장을 분류기에 넣고 후보별 확률을 거쳐 담당 창구 하나에 배정한다. | steps | 흐름, 과정·구조 | 덱 인포그래픽 |

<a id="connection"></a>

## 연결 · Connection (14)

| 조각 | 이름 | 한 줄 | 데이터 꼴 | 질문 | 갈래 |
|---|---|---|---|---|---|
| [`adjacency-matrix`](../pieces/adjacency-matrix/index.html) | 노드 × 노드 칸 | 노드를 같은 영역끼리 이웃하게 정렬해 노드 × 노드 칸을 짙기와 칸 안 값으로 칠하고, 대각선 밖 짙은 칸 덩어리를 강조 면으로 덮은 뒤 옅은 깔때기로 오른쪽 확대 면에 이어 덩어리 칸 값과 합계를 크게 넣는 인접 행렬 | matrix | 연결 | 테마를 바꿔 쓰는 조각 |
| [`arc-ordered-links`](../pieces/arc-ordered-links/index.html) | 한 줄 노드 위 호 | 순서가 있는 노드를 한 줄에 놓고 의존을 반타원 호로 잇되, 가장 멀리 건너뛴 의존 하나를 속이 찬 큰 돔으로 세워 꼭대기에 값과 두 끝 이름을 넣는 호 다이어그램. 나머지 호는 건너뛴 거리만큼 높고 값만큼 굵음 | links | 연결 | 테마를 바꿔 쓰는 조각 |
| [`base-edge-bundling`](../pieces/base-edge-bundling/index.html) | 엣지 번들링 | 문서 간 참조선을 업무 분류의 공통 가지를 따라 묶어 그린다. | - | 연결 | 초기 조각 |
| [`base-hive-plot`](../pieces/base-hive-plot/index.html) | 업무 유형과 처리 단계별 작업 연결 | 작업 유형마다 축을 두고 같은 기준으로 점을 정렬해 유형 사이의 연결을 보이는 도해 | - | 연결 | 초기 조각 |
| [`bipartite-usage`](../pieces/bipartite-usage/index.html) | 누가 무엇을 쓰나, 위아래 이분 사용 지도 | 위 줄에 쓰는 쪽(사람·팀) 흰 칸, 아래 줄에 쓰이는 쪽(도구) 흰 칸을 두고 그 사이를 쓴 횟수만큼 굵은 띠로 잇는 다대다 사용 지도. 칸 폭은 합계. 가장 많은 쪽이 쓰는 도구 하나만 강조 받침으로 칠하고 그 안에 합계·쓰는 쪽 수·몫. 그리로 들어오는 띠는 옅은 강조 그라디언트로 모든 칸에서 한 곳으로 모이는 모양이 보이고, 나머지 띠는 남색을 아주 옅게 겹침 | links | 연결, 관계 | 테마를 바꿔 쓰는 조각 |
| [`ego-network-rings`](../pieces/ego-network-rings/index.html) | 중심에서 몇 단계 떨어졌나, 동심 띠 자아 네트워크 | 흰 고리 마디의 크기는 연결 수를, 중심에서 떨어진 띠는 촌수를 나타낸다. 오른쪽 강조 마디에는 연결 수가 표시되고 그 마디로 들어오는 관계 하나가 강조된다. | links | 연결, 관계 | 테마를 바꿔 쓰는 조각 |
| [`er-diagram`](../pieces/er-diagram/index.html) | 개체 상자 + 관계 차수 | 데이터 표를 머리 띠와 열 목록이 든 상자로, 표 사이 관계를 선으로 잇는 개체 관계도. 강조 표 하나를 판 높이 60% 강조 면으로 가운데 세워 그 안에 열 목록과 행 수를 넣고, 이웃 표는 좌우 열에, 이웃의 이웃은 같은 열에 붙임. 관계선은 맞물린 키 열 줄에서 나가고 선 끝마다 까마귀발 기호와 차수(1·N) 알약. 강조 표에 닿는 선과 알약만 강조색 | links | 연결, 과정·구조 | 테마를 바꿔 쓰는 조각 |
| [`hub-ring-roles`](../pieces/hub-ring-roles/index.html) | 가운데 원과 둘레 일 | 도감 한 호의 제작 업무를 맡은 편집실과 담당 범위를 연결함 | blocks | 연결, 위계 | 덱 인포그래픽 |
| [`icon-mapping-left-right`](../pieces/icon-mapping-left-right/index.html) | 옮겨 붙이기 | 한 부서의 업무 방식을 다른 부서에서 활용할 수 있는 짝으로 연결함 | links | 연결, 개념 비교 | 덱 인포그래픽 |
| [`network-clusters`](../pieces/network-clusters/index.html) | 노드 30-150 군집 | 사람(노드)과 관계(선)를 군집별로 모아 좌우에 두고, 두 군집을 잇는 다리 노드 하나를 가운데 큰 원으로 키워 그 안에 이름과 연결 수를 넣는 노드-링크 그림. 다리 노드의 연결선과 상대만 진하게 | links | 연결, 관계 | 테마를 바꿔 쓰는 조각 |
| [`network-hub`](../pieces/network-hub/index.html) | 중심 노드 연결망 | 중심과 직접 연결된 항목을 묶음별로 배치하고 곡선 띠의 굵기로 연결량을 비교하는 관계도 | links | 연결, 관계 | 초기 조각 |
| [`oss-echarts-graph`](../pieces/oss-echarts-graph/index.html) | 관계 그래프 | 마디와 선으로 항목 사이 연결을 보이는 기본 관계 그래프. 마디 자리는 데이터에 고정 | - | 연결, 관계 | 초기 조각 |
| [`retrieval-two-lanes-merge`](../pieces/retrieval-two-lanes-merge/index.html) | 두 길 합류 | 해안 지형과 등화 신호로 찾은 단서를 한 지점에서 대조해 등대를 식별함 | links | 연결, 흐름 | 덱 인포그래픽 |
| [`unit-people-network`](../pieces/unit-people-network/index.html) | 사람 점 사이 업무 넘김 | 팀원 한 명을 원 하나로 놓고 업무 넘김을 화살로 이어, 화살이 몰린 사람과 그가 받은 건수를 한 표식에 담는다. | links | 연결, 흐름 | 낱개 표식 |

<a id="hierarchy"></a>

## 위계 · Hierarchy (24)

| 조각 | 이름 | 한 줄 | 데이터 꼴 | 질문 | 갈래 |
|---|---|---|---|---|---|
| [`arch-dome-environment`](../pieces/arch-dome-environment/index.html) | 아치 안의 두뇌 | 외부 관측망을 연결한 온실 제어실 안에서 생육 제어핵과 도구의 연결을 보여 줌 | blocks | 위계, 과정·구조 | 덱 인포그래픽 |
| [`base-pyramid`](../pieces/base-pyramid/index.html) | 피라미드 다이어그램 | 삼각형을 가로로 여러 층으로 나누고 층마다 이름을 적어 아래가 넓고 위가 좁은 위계를 보이는 도해 | - | 위계 | 초기 조각 |
| [`block-pyramid-levels`](../pieces/block-pyramid-levels/index.html) | 직급 순서 가로 막대와 비교 층 기준선 | 위계 단계를 위에서부터 가로 막대로 쌓고 비교 층 기준선을 그어 강조 층이 얼마나 넘는지 보이며, 오른쪽 단에 그 인원을 숫자로 세운다. | category-value | 위계, 순위 | 블록 포스터 |
| [`circle-packing`](../pieces/circle-packing/index.html) | 원 안 원 | 묶음 원(계열사) 안에 항목 원(사업부)을 값 넓이대로 맞닿게 쌓고, 묶음 원들을 넓은 판에 가로로 맞물려 놓는 원 묶음 그림. 결론 항목 원(기본: 가장 큰 자식 원)만 강조 면으로 칠해 그 안에 이름·근거·값을, 그 원이 든 묶음 원은 옅은 강조 면으로, 묶음 이름은 원 윗변을 따라 휘어 쓰고 나머지 원은 들어갈 때만 이름과 값을 넣음 | tree | 위계, 구성 | 테마를 바꿔 쓰는 조각 |
| [`cluster-dendrogram`](../pieces/cluster-dendrogram/index.html) | 병합 거리 나무 | 행동 표본이 세 무리로 갈리는 절단 거리 | tree | 위계 | 테마를 바꿔 쓰는 조각 |
| [`decision-tree-leaves`](../pieces/decision-tree-leaves/index.html) | 건수가 흐르는 결정 나무와 잎 점 무리 | 맨 위 뿌리 질문에서 아래로 예·아니오 갈래가 퍼지는 결정 나무. 질문은 흰 알약 안에 쓰고, 갈래 굵기와 짙기가 그 길을 지난 건수라 양이 어디로 쏠리는지 보이며, 예·아니오는 갈래 가운데 작은 알약. 맨 아래 잎 줄은 결론 이름·건수와 건수만큼의 점 무리. 가장 많은 건이 떨어진 잎 하나만 강조 면으로 칠해 그 안에 건수를 넣고, 뿌리에서 그 잎으로 들어가는 갈래만 강조색 | tree | 위계, 흐름 | 테마를 바꿔 쓰는 조각 |
| [`decision-tree-splits`](../pieces/decision-tree-splits/index.html) | 조건마다 갈린 건수가 띠 굵기로 보이는 분류 나무와 가장 큰 잎 | 머신러닝 분류 나무를 왼쪽에서 오른쪽으로 펼쳐 조건(특성 ≤ 기준값 같은 시험)을 흰 상자 안에 쓰고, 갈래마다 남색 관 선의 굵기를 그 조건을 지난 건수로, 예·아니오를 관 가운데 작은 꼬리표로 그림. 오른쪽 잎 줄은 같은 격자의 흰 상자(분류 결과 이름·건수)이고, 건수가 가장 많은 잎 하나만 강조 면으로 칠해 그 안에 건수를 넣고 뿌리에서 그 잎까지 오는 관은 그라디언트 | tree | 위계, 흐름, 과정·구조 | 테마를 바꿔 쓰는 조각 |
| [`folder-tree-indent`](../pieces/folder-tree-indent/index.html) | 들여쓴 폴더 나무 | 폴더를 위에서 아래로 깊이만큼 들여써 꺾인 안내선으로 잇고, 끝 폴더는 줄 끝 막대(길이 = 파일 수), 위 단 폴더는 줄 끝에 아래 합계를 둔 폴더 나무. 파일이 몰린 폴더 줄 하나를 넓힌 강조 면으로 만들어 이름·비중과 큰 파일 수를 넣고, 뿌리에서 그 폴더까지 안내선·아이콘·이름만 강조색으로 이음 | tree | 위계 | 테마를 바꿔 쓰는 조각 |
| [`mindmap-branches`](../pieces/mindmap-branches/index.html) | 중심 주제 + 가지 | 가운데 주제에서 가지가 좌우로 굽은 선으로 뻗는 마인드맵. 가지 끝 마디 안에 가지 이름과 항목 수, 가지 선 굵기도 항목 수이고, 가지마다 그 항목이 잎(점 + 이름)으로 달림. 강조 가지 하나는 선·잎을 강조색으로, 마디는 작은 강조 받침(이름·전체 대비 근거·항목 수)으로. 판이 좁으면 잎을 강조 가지만 남기거나 빼고 마디 안 항목 수로 대신함 | tree | 위계 | 테마를 바꿔 쓰는 조각 |
| [`model-lineage-tree`](../pieces/model-lineage-tree/index.html) | 출시 시점 위로 갈라지는 모델·제품 계보와 지금 쓰는 항목 | 가로 시간축 위에 계열마다 한 줄을 깔고, 부모에서 아이로 가는 남색 가지가 같은 계열이면 곧게 이어지고 다른 계열로 갈라지면 S자로 휘어 들어가는 계통수. 계열은 첫 항목부터 끝 항목까지 옅은 캡슐, 마디는 흰 고리와 남색 심, 가지 굵기·짙기는 항목 값(높을수록 굵고 짙음). 지금 쓰는 항목 하나는 출시 시점에 붙은 작은 강조 받침에 값과 뿌리 대비 차이를 넣고, 뿌리에서 그 항목까지 조상 사슬만 강조로 들어오는 그라디언트 선 | tree | 위계, 추이 | 테마를 바꿔 쓰는 조각 |
| [`nest-concentric-scope`](../pieces/nest-concentric-scope/index.html) | 포함 동심원 | 포함 범위를 바깥 원부터 좁혀 가장 안쪽 업무를 짚는다. | blocks | 위계, 개념 비교 | 덱 인포그래픽 |
| [`orchestrator-three-lines`](../pieces/orchestrator-three-lines/index.html) | 지휘자와 세 라인 | 등록 책임자가 배정한 라인마다 처리량과 담당 도구를 보여 줌 | tree | 위계, 연결 | 덱 인포그래픽 |
| [`org-reporting-tree`](../pieces/org-reporting-tree/index.html) | 보고선 계층 | 공방의 정기 보고선과 수선 담당의 긴급 직보선을 함께 보여 줌 | tree | 위계 | 덱 인포그래픽 |
| [`oss-d3-pack`](../pieces/oss-d3-pack/index.html) | 원 채우기 묶음 | 바깥 원 안에 하위 항목 원을 값 크기대로 빽빽이 채워 묶음과 크기를 함께 보이는 원 채우기 | - | 위계, 구성 | 초기 조각 |
| [`oss-d3-tree-radial`](../pieces/oss-d3-tree-radial/index.html) | 방사형 나무 | 뿌리를 가운데 두고 하위 항목을 바깥 고리로 뻗어 나가게 배치한 방사형 나무 그림 | - | 위계 | 초기 조각 |
| [`oss-echarts-sunburst`](../pieces/oss-echarts-sunburst/index.html) | 선버스트 | 안쪽 고리는 상위, 바깥 고리는 하위 항목으로 나눠 위계와 몫을 함께 보이는 기본 선버스트 | - | 위계, 구성 | 초기 조각 |
| [`oss-echarts-tree`](../pieces/oss-echarts-tree/index.html) | 나무 | 뿌리에서 가지로 마디를 이어 위계 구조를 펼쳐 보이는 기본 나무 그림 | - | 위계 | 초기 조각 |
| [`oss-mermaid-mindmap`](../pieces/oss-mermaid-mindmap/index.html) | Mermaid 마인드맵 | 가운데 주제에서 갈래 셋과 잎 여섯이 뻗는 Mermaid 기본 마인드맵 | - | 위계, 과정·구조 | 초기 조각 |
| [`query-plan-tree`](../pieces/query-plan-tree/index.html) | 쿼리 계획 나무: 마디마다 넘긴 줄 수는 관 굵기, 걸린 시간은 마디 안 시간 막대 | 뿌리(마지막 연산)를 맨 위, 표 읽기 마디를 맨 아래에 둔 쿼리 계획 나무. 아래 마디가 위 마디로 줄을 넘기는 남색 관의 굵기가 넘긴 줄 수라 큰 표에서 오는 줄과 작은 표에서 오는 줄이 굵기로 갈림. 보통 마디는 흰 상자 안에 이름, 고정폭 영어 꼬리표(Seq Scan, Hash Join), 그 마디에서만 걸린 시간과 가장 오래 걸린 마디 대비 가는 시간 막대. 가장 오래 걸린 마디 하나만 강조 면 상자로 칠해 걸린 시간과 전체 대비 몫을 넣음. 관 옆에 줄 수 | tree | 위계, 흐름, 과정·구조 | 테마를 바꿔 쓰는 조각 |
| [`radial-tree-taxonomy`](../pieces/radial-tree-taxonomy/index.html) | 가운데에서 3단까지 퍼지는 분류 나무와 지금 다루는 갈래 | 가운데 흰 타원이 뿌리, 첫째 단 갈래는 뿌리를 둘러싼 옅은 톤 + 가는 테 부채꼴, 그 가장자리에서 뻗는 남색 가지가 바깥 원 위 잎(흰 고리 + 남색 심)에 닿는 방사 분류 나무. 가지 굵기·짙기는 잎 값. 지금 다루는 갈래 하나는 맨 위로 돌려 부채꼴만 강조색으로 칠하고, 그 위에 이어 붙은 가로 받침 안에 갈래 이름·값·전체 대비 몫을 넣으며, 그 갈래 가지는 받침에서 뻗는 그라디언트 선. 잎 이름과 값은 원 밖에 가로로 | tree | 위계, 구성 | 테마를 바꿔 쓰는 조각 |
| [`sunburst-levels`](../pieces/sunburst-levels/index.html) | 2-3단 고리 | 안쪽 고리부터 묶음·화면·기능을 각도로 나눈 2-3단 선버스트. 결론 기능(바깥 고리 한 조각)을 3시 방향으로 돌려 놓고 그 조각을 판 오른쪽 끝까지 넓힌 강조 면 안에 값과 이름·경로를, 그 조각이 든 묶음·화면은 옅은 강조 면으로, 나머지 조각은 칸 안에 이름(바깥 고리는 이름과 값)을 넣음 | tree | 위계, 구성 | 테마를 바꿔 쓰는 조각 |
| [`tree-dendrogram`](../pieces/tree-dendrogram/index.html) | 왼쪽에서 펼친 지표 나무 | 목표를 뿌리로 왼쪽에서 오른쪽으로 과제·지표 가지를 곡선으로 펼치고 잎을 값 길이 막대로 끝내, 목표를 끌어내린 잎 하나를 넓은 강조 면으로 칠해 그 안에 이름과 값, 목표까지 남은 틈은 옅은 면으로 두고 뿌리에서 그 잎까지 가는 길만 진하게 긋는 지표 나무 | tree | 위계 | 테마를 바꿔 쓰는 조각 |
| [`unit-org-people`](../pieces/unit-org-people/index.html) | 팀 상자 안 사람 점 | 본부 아래 팀 상자마다 재직자를 점, 공석을 빈 고리로 넣어 빈 자리가 가장 많은 팀을 칠한다. | tree | 위계, 구성 | 낱개 표식 |
| [`window-boundary-in-out`](../pieces/window-boundary-in-out/index.html) | 창 안과 밖 | 예산선 안의 집행 항목과 다음 회차로 밀린 항목을 보여 줌 | blocks | 위계, 공간 | 덱 인포그래픽 |

<a id="spatial"></a>

## 공간 · Spatial (14)

| 조각 | 이름 | 한 줄 | 데이터 꼴 | 질문 | 갈래 |
|---|---|---|---|---|---|
| [`base-contour-map`](../pieces/base-contour-map/index.html) | 두 봉우리 주변의 지형 높이 | 높이가 같은 지점을 닫힌 곡선으로 이어 지형의 높이와 경사를 나타낸 지도 | - | 공간 | 초기 조각 |
| [`base-dot-density-map`](../pieces/base-dot-density-map/index.html) | 점 밀도 지도 | 구역별 총량을 일정 수량 단위의 점으로 바꾸어 공간 분포를 나타내는 지도 | - | 공간 | 초기 조각 |
| [`base-flow-map`](../pieces/base-flow-map/index.html) | 흐름 지도 | 가상 구역의 거점 간 운송 방향을 화살표로, 운송 건수를 선 굵기로 나타낸다. | - | 공간 | 초기 조각 |
| [`base-heat-density-map`](../pieces/base-heat-density-map/index.html) | 밀도 지도 | 요청 위치마다 매끄러운 밀도 함수를 더해 가상 구역 안에서 요청이 모이는 곳을 표시함 | - | 공간 | 초기 조각 |
| [`cartogram-dorling`](../pieces/cartogram-dorling/index.html) | 지역 위치 원, 크기 = 값 | 지역마다 실제 위치 근처에 넓이가 값인 원을 놓고 겹치지 않게 정해진 횟수만큼 밀어 고정 배치한 뒤, 가장 큰 원을 강조 면으로 칠해 그 안에 이름과 값을 넣는 도링 카토그램. 경계 데이터 없이 위경도 한 점씩만 씀 | geo | 공간, 비교 | 테마를 바꿔 쓰는 조각 |
| [`choropleth-regions`](../pieces/choropleth-regions/index.html) | 시도 육각 단계 색 지도 | 경계 자료 없이 시도 17곳을 같은 크기 육각 칸으로 대략의 자리에 놓고 값을 보기 좋은 경계의 3-5단계로 나눠 단계마다 같은 짙기로 칠한 단계 색 지도. 옆 구간표가 단계별 범위와 시도 수를 알려 주고, 값이 가장 큰 시도 칸을 키워 강조 면으로 칠해 그 안에 이름과 값을 넣음 | geo | 공간, 분포 | 테마를 바꿔 쓰는 조각 |
| [`floor-zone-map`](../pieces/floor-zone-map/index.html) | 건물·창고 구역 배치 칸 | 건물·창고 평면의 구역 자리(x y w h)를 데이터로 받아 칸을 깔고 통로는 틈으로 남긴 뒤, 값이 많을수록 진하게 칠하고 가장 많은 구역은 강조 면으로 칠해 그 안에 이름과 값을 넣는 구역 배치 칸. 출입구 자리를 아래 변에 표시 | geo | 공간 | 테마를 바꿔 쓰는 조각 |
| [`locator-minimap-grid`](../pieces/locator-minimap-grid/index.html) | 위치 표시 미니맵 | 작은 직무 지도에서 선택한 위치와 해당 직무의 역할을 함께 보여 줌 | matrix | 공간, 위계 | 덱 인포그래픽 |
| [`oss-plot-vector`](../pieces/oss-plot-vector/index.html) | 격자 벡터 필드 | 격자 점마다 방향과 세기를 짧은 선분의 각도와 길이로 그어 평면 위 흐름을 보이는 벡터장 | - | 공간, 흐름 | 초기 조각 |
| [`oss-plot-voronoi`](../pieces/oss-plot-voronoi/index.html) | 가장 가까운 점 영역 보로노이 | 평면을 가장 가까운 점 기준으로 나눈 경계를 그어 지점마다 맡는 범위를 보이는 보로노이 그림 | - | 공간 | 초기 조각 |
| [`tile-grid-map`](../pieces/tile-grid-map/index.html) | 시도 타일 지도 | 시도 17곳을 같은 크기 칸으로 대략의 자리에 놓고 값 순위대로 짙게 칠한 타일 지도. 경기는 서울·인천을 감싸는 넓은 땅이라 2×2 칸이고, 강조 시도 칸을 강조 면으로 칠해 그 안에 이름·전체 몫·값을 넣음. 나머지 칸은 안에 약칭과 그 아래 값 | geo | 공간 | 테마를 바꿔 쓰는 조각 |
| [`tile-map-sparklines`](../pieces/tile-map-sparklines/index.html) | 칸마다 작은 추이 선 | 지역을 같은 크기 칸으로 줄인 격자 지도에 칸마다 같은 눈금의 작은 추이 선과 선 끝 값을 넣고, 다른 칸과 반대로 꺾인 칸 하나를 강조 면으로 칠해 빛줄기로 이은 큰 판에 같은 눈금으로 키운 선과 마지막 값을 넣는 타일 격자 지도 | geo | 공간, 추이 | 테마를 바꿔 쓰는 조각 |
| [`unit-seat-map`](../pieces/unit-seat-map/index.html) | 강의실 좌석 배치 점 | 강의실 좌석을 실제 배치대로 의자 하나씩 그려 출석은 채우고, 빈자리가 몰린 구역을 한 면으로 칠해 그 옆 칸에 빈자리 수를 넣는다. | geo | 공간, 구성 | 낱개 표식 |
| [`unit-tile-map-dots`](../pieces/unit-tile-map-dots/index.html) | 시도 칸 안 점 개수 | 시도를 대략적 위치의 칸으로 놓고 칸마다 15자리 중 건수만큼 점을 채워, 점이 가장 많이 찬 칸을 칠하고 그 칸 오른쪽 아래에 수를 넣는다. | geo | 공간, 비교 | 낱개 표식 |

<a id="schedule"></a>

## 일정 · Schedule (19)

| 조각 | 이름 | 한 줄 | 데이터 꼴 | 질문 | 갈래 |
|---|---|---|---|---|---|
| [`block-agenda-steps`](../pieces/block-agenda-steps/index.html) | 목차 표와 시간축 구간 막대를 한 줄씩 맞춘 강의 목차 | 왼쪽 목차 표(순서, 장, 시작, 시간)와 오른쪽 시간축 구간 막대를 같은 줄에 맞추고 지금 장 하나만 채워 짚는다. | intervals | 일정, 구성 | 블록 포스터 |
| [`block-phase-timeline`](../pieces/block-phase-timeline/index.html) | 월 축 위 단계별 가는 막대와 마감까지 남은 주 | 위 전체 폭에 월 축과 단계별 가는 막대, 오늘 선을 깔고 아래에 지금 단계 마감까지 남은 주와 근거 줄을 둔다. | intervals | 일정 | 블록 포스터 |
| [`block-progress-cover`](../pieces/block-progress-cover/index.html) | 진척률 숫자와 계획선이 있는 부문별 진행 막대 | 전체 진척률을 숫자로 세우고 옆에 기간 경과 목표선이 있는 전체 막대와 부문별 진척·계획 막대를 0~100 축 위에 붙인다. | single | 일정, 편차 | 블록 포스터 |
| [`day-axis-automation`](../pieces/day-axis-automation/index.html) | 하루 축 배치 | 온실의 야간 자동 작업과 출근 시각을 하나의 시간 눈금에 놓는다. | intervals | 일정 | 덱 인포그래픽 |
| [`gantt-lanes`](../pieces/gantt-lanes/index.html) | 레인 간트와 오늘선 | 담당 레인마다 기간 막대를 놓고 오늘선 하나와 마일스톤으로 지금 어떤 일이 겹쳐 진행 중인지 보여 주는 일정 차트 | - | 일정 | 초기 조각 |
| [`gantt-today-progress`](../pieces/gantt-today-progress/index.html) | 오늘 선 대비 진척 채움 | 과제마다 계획 기간을 점선 윤곽 막대로, 실제 진척을 그 안 채움으로 그리고 오늘 선을 세운 간트. 오늘 기준 계획보다 가장 덜 채워진 과제 하나를 굵은 줄로 키워 채움을 강조 면으로, 오늘 계획까지 모자란 틈을 옅은 강조 면으로 칠하고 채움 끝에 진척률을 넣음. 다른 늦은 과제는 모자란 틈만 옅게 칠함 | intervals | 일정, 편차 | 테마를 바꿔 쓰는 조각 |
| [`level-stair-you-are-here`](../pieces/level-stair-you-are-here/index.html) | 단계 계단과 현위치 | 재고 관리 방식이 성숙하는 계단에서 현재 사용하는 방식을 핀으로 표시함 | steps | 일정, 위계 | 덱 인포그래픽 |
| [`oss-echarts-calendar`](../pieces/oss-echarts-calendar/index.html) | 달력 히트맵 | 달력 칸마다 그날의 값을 명도로 칠해 날짜별 무늬를 보이는 기본 달력 히트맵 | - | 일정, 분포 | 초기 조각 |
| [`oss-mermaid-gantt`](../pieces/oss-mermaid-gantt/index.html) | Mermaid 간트 | 구획 셋에 나눈 작업 막대를 날짜 축 위에 앞뒤 의존으로 이어 놓은 Mermaid 기본 간트 | - | 일정, 과정·구조 | 초기 조각 |
| [`rising-path-agenda`](../pieces/rising-path-agenda/index.html) | 오르는 길 순서 | 육묘 과정을 오르막길에 놓고 현재 작업과 최종 목적지를 표시함 | steps | 일정, 과정·구조 | 덱 인포그래픽 |
| [`roadmap-quarter-lanes`](../pieces/roadmap-quarter-lanes/index.html) | 주제 줄 × 분기 칸 로드맵 | 주제마다 한 줄, 분기마다 한 칸을 두고 항목을 분기 칸에 걸친 막대로 놓는 로드맵. 이번 분기 열 하나를 넓은 강조 면으로 세워 열 머리에 진행 항목 수를 넣고, 그 열을 지나는 막대는 면 위 밝은 칩으로 이어 그림. 지난 분기 막대는 채움, 다음 분기 막대는 점선 윤곽 | intervals | 일정 | 테마를 바꿔 쓰는 조각 |
| [`table-calendar-month`](../pieces/table-calendar-month/index.html) | 월간 발행 달력 | 요일과 주를 기준으로 일정을 캡슐로 놓고 마감일 칸 하나를 강조한다. | calendar | 일정 | 테마를 바꿔 쓰는 조각 |
| [`table-changelog`](../pieces/table-changelog/index.html) | 변경 이력표 | 판마다 줄기 위 마디와 앞 판과의 간격 일수로 배포 주기를 보이고 최신판 이름만 강조함 | matrix | 일정 | 테마를 바꿔 쓰는 조각 |
| [`table-gantt-grid`](../pieces/table-gantt-grid/index.html) | 주차별 제작 간트표 | 작업별 담당과 기간, 진척을 같은 줄의 주차 캡슐과 대조하고 진행 중 작업의 진척을 그 캡슐 안에 넣는다. | timeline | 일정 | 테마를 바꿔 쓰는 조각 |
| [`table-timetable`](../pieces/table-timetable/index.html) | 트랙별 행사 시간표 | 세션의 시작과 끝을 시간 눈금에 맞추고 선택한 트랙의 진행 중 세션 안에 남은 시간을 넣는다. | timeline | 일정 | 테마를 바꿔 쓰는 조각 |
| [`timeline-intervals`](../pieces/timeline-intervals/index.html) | 묶음 줄별 기간 막대 + 상태 | 항목마다 시작과 끝을 가로 막대로 묶음 줄에 놓고 오늘 선에 걸친 막대 하나를 굵은 강조 면으로 키워 그 안에 이름과 끝 날짜를 넣는 기간 타임라인. 끝난 막대는 채움, 예정 막대는 옅은 면에 점선 윤곽 | intervals | 일정 | 테마를 바꿔 쓰는 조각 |
| [`timeline-milestones`](../pieces/timeline-milestones/index.html) | 위아래 번갈이 가로 연표 | 가로 축 위아래로 사건을 번갈아 놓아 글이 겹치지 않게 하고 한 사건만 강조해 흐름의 분기점을 보여 주는 연표 | - | 일정, 과정·구조 | 초기 조각 |
| [`unit-checklist-progress`](../pieces/unit-checklist-progress/index.html) | 과제 점 줄, 끝난 점 채움 | 영역마다 과제 하나를 점 하나로 쌓아 끝난 점은 채우고, 빈 점이 가장 많이 남은 영역을 키워 그 무리 안에 끝난 수/전체 수를 넣는다. | steps | 일정, 과정·구조 | 낱개 표식 |
| [`unit-incident-dots`](../pieces/unit-incident-dots/index.html) | 시간축 위 사건 점 하나 = 1건 | 사건 하나를 점 하나로 주마다 쌓고 등급을 채움·옅음·고리로 나눠 점이 몰린 주를 칠한다. | time-series | 일정, 분포 | 낱개 표식 |

<a id="process-and-structure"></a>

## 과정·구조 · Process and structure (73)

| 조각 | 이름 | 한 줄 | 데이터 꼴 | 질문 | 갈래 |
|---|---|---|---|---|---|
| [`agent-tool-loop-spiral`](../pieces/agent-tool-loop-spiral/index.html) | 에이전트 도구 순환 나선 | 에이전트가 도구를 부르고 결과를 보는 순환을 바퀴마다 바깥으로 감기는 트랙 나선으로 그림. 위 곧은 길에 부른 도구와 토큰, 아래 곧은 길에 결과, 선 굵기와 짙기는 바퀴마다 쓴 토큰. 답이 나온 마지막 바퀴만 위 길을 따라 밖으로 빠져나가 강조 선으로 답 면에 들어가고, 그 면 안에 답과 답까지 쌓인 토큰 합 | steps | 과정·구조, 흐름 | 테마를 바꿔 쓰는 조각 |
| [`agent-trace-spans`](../pieces/agent-trace-spans/index.html) | 에이전트 한 번 실행의 호출 트리와 가장 오래 걸린 스팬 | 한 줄에 스팬 하나씩, 왼쪽은 들여쓴 호출 트리(누가 누구를 불렀나), 오른쪽은 같은 줄의 시간 막대(언제 시작해 언제 끝났나). 하위 호출을 품은 단계는 옅은 캡슐, 직접 일한 단계는 남색 가는 막대이고 종류는 트리 마디 모양으로 가름. 자기 일로 가장 오래 걸린 스팬 하나만 강조색 막대로 칠하고, 그 막대 아래 빈 칸으로 이어진 받침 안에 걸린 시간을 넣음. 뿌리에서 그 스팬까지 부모 사슬만 짙은 남색 선으로 이음 | intervals | 과정·구조, 일정 | 테마를 바꿔 쓰는 조각 |
| [`anatomy-split-pieces`](../pieces/anatomy-split-pieces/index.html) | 단계 해부도 | 요청 문장의 각 구절을 문서 필드에 대응시키고 끝에서 항목 수를 셈 | blocks | 과정·구조, 구성 | 덱 인포그래픽 |
| [`approval-pin-curve`](../pieces/approval-pin-curve/index.html) | 승인 지점이 있는 길 | 상영 시간과 상영관을 검토한 편성안이 책임자의 승인으로 확정되는 과정을 보여 줌 | steps | 과정·구조, 흐름 | 덱 인포그래픽 |
| [`architecture-components`](../pieces/architecture-components/index.html) | 구성 요소 상자와 연결 | 시스템 구성 요소를 상자로, 호출을 선으로 잇는 구조도. 연결이 모이는 상자 하나를 판 높이 절반이 넘는 강조 면으로 세워 그 안에 들어오는 호출 합을 넣고, 부르는 쪽은 왼쪽 열·불리는 쪽은 오른쪽 열에 층으로 놓음. 상자 높이는 드나드는 호출 합, 선 굵기와 선 위 숫자는 호출 수, DB는 원통 | blocks | 과정·구조, 연결 | 테마를 바꿔 쓰는 조각 |
| [`base-agenda`](../pieces/base-agenda/index.html) | 목차 장 | 운영 회의의 안건을 논의 순서대로 놓고 각 안건의 시간을 표시한다. | - | 과정·구조 | 초기 조각 |
| [`base-packet`](../pieces/base-packet/index.html) | 측정 기록 패킷의 48비트 구조 | 비트 위치에 맞춰 필드 경계를 표시한 고정 길이 패킷 도해 | - | 과정·구조 | 초기 조각 |
| [`base-requirement`](../pieces/base-requirement/index.html) | 요구사항 다이어그램 | 요구사항에 이를 충족하는 구성 요소와 검증하는 시험을 연결한다. | - | 과정·구조 | 초기 조각 |
| [`base-use-case`](../pieces/base-use-case/index.html) | 유스케이스 다이어그램 | 시스템 바깥의 회원과 경계 안의 기능을 연결해 이용 범위를 표시함 | - | 과정·구조 | 초기 조각 |
| [`block-arrow-steps`](../pieces/block-arrow-steps/index.html) | 단계 열과 시간축 막대를 잇는 처리 단계 | 단계 열을 판 전체 폭에 늘어놓고 각 단계를 시간축 막대의 해당 구간으로 끌어내린 뒤 아래에 한 단계의 처리 시간을 숫자로 세운다. | steps | 과정·구조, 단일 수치 | 블록 포스터 |
| [`block-layer-stack`](../pieces/block-layer-stack/index.html) | 층 높이로 비용 몫을 나눈 구조 쌓기와 오른쪽 몫 숫자 | 서비스 구조를 0~100% 눈금이 있는 층 쌓기로 그리고 층마다 구성·금액·비중 줄을 붙인 뒤, 가장 두꺼운 층의 몫을 오른쪽 단 숫자로 세운다. | blocks | 과정·구조, 구성 | 블록 포스터 |
| [`bus-spine-architecture`](../pieces/bus-spine-architecture/index.html) | 공용 띠(버스) 구성도 | 위쪽 구성 요소와 아래쪽 기간 시스템을 하나의 공용 버스로 잇는다. 상자 폭과 남색 실선의 굵기는 하루 교환 건수를 나타내고, 점선은 예외가 생길 때 쓰는 연결이다. 버스에는 위쪽 구성 요소에서 들어오는 건수의 합을 표시한다. | blocks | 과정·구조, 연결 | 테마를 바꿔 쓰는 조각 |
| [`callout-takeaway-box`](../pieces/callout-takeaway-box/index.html) | 큰 한 줄과 형광펜 구절이 든 핵심 정리 상자 | 옅은 판 위에 종류 표식(시사점·점검·언제 쓰나)과 머리말을 두고, 그 아래 핵심 한 줄을 판 폭 가득 굵게 흘려 써 위계를 세운 요지 상자. 남길 구절 하나만 형광펜처럼 강조 면을 깔고, 딸린 글은 판 아래 작은 네모 표식과 함께 단(넓은 판) 또는 줄(좁은 판)로 둠. 긴 글은 말줄임 없이 줄을 접고 글자를 줄여 넣음 | single | 과정·구조, 개념 비교 | 테마를 바꿔 쓰는 조각 |
| [`causal-loop-rings`](../pieces/causal-loop-rings/index.html) | 맞물린 원 위 인과 고리, 강화 고리 하나 강조 | 강화·균형 고리를 맞물린 원으로 그린 인과 고리 그림. 두 고리가 함께 쓰는 변수는 두 원이 만나는 점에 놓고 인과선은 원 둘레를 따라 도는 곡선, 선 끝 +/−로 같은·반대 방향, 이중 빗금으로 늦은 영향. 계속 커지는 강화 고리만 짙은 선이고 그 안의 가는 회전 화살 띠(강조 면)가 한 바퀴마다 커지는 배수를 감쌈. 균형 고리는 옅은 가는 선과 가는 테 회전 화살 | links | 과정·구조, 연결 | 테마를 바꿔 쓰는 조각 |
| [`chapter-takeaways-list`](../pieces/chapter-takeaways-list/index.html) | 동그란 표식 요점 목록, 가장 먼저 가져갈 요점 한 줄 강조 | 머리 띠 없이 작은 머리말 한 줄 아래 장의 요점을 줄마다 동그란 표식(흰 고리 + 남색 심)과 글로 쌓은 목록. 가장 먼저 가져갈 요점 한 줄만 표식을 강조 면 원(안에 체크)으로 키우고 그 줄 글을 굵고 크게 써 옅은 강조 면 위에 올림. 긴 요점은 말줄임 없이 줄을 접고, 판이 남으면 줄 사이를 넓혀 판 높이를 채움 | single | 과정·구조, 구성 | 테마를 바꿔 쓰는 조각 |
| [`concat-axis-union`](../pieces/concat-axis-union/index.html) | 관측표의 행과 열 결합 | 세로로 붙이면 없는 열은 결측 | matrix | 과정·구조 | 테마를 바꿔 쓰는 조각 |
| [`concept-map-links`](../pieces/concept-map-links/index.html) | 선 위 동사로 문장이 되는 개념 지도와 핵심 명제 동사 받침 | 개념은 흰 이름 칸, 두 개념 사이 선 가운데 틈에 동사를 끼워 「개념 → 동사 → 개념」이 한 문장으로 읽히는 개념 지도. 핵심 명제 하나는 판 가운데 줄 양 끝에 두 개념을 띄운 상자로 두고, 사이 강조 관 위 동사 받침에 동사를 크게 넣으며 딸린 글에 그 명제 값. 나머지 개념은 위·아래 줄(많으면 양옆)에 선이 짧고 덜 엇갈리는 자리로 놓고, 남색 선의 굵기·짙기는 명제 값, 이어진 선이 많은 칸은 테가 짙음 | links | 과정·구조, 연결 | 테마를 바꿔 쓰는 조각 |
| [`dag-critical-path`](../pieces/dag-critical-path/index.html) | 단계 열 위 의존 그래프, 임계 경로 등뼈 | 작업을 단계 열에 놓고 임계 경로를 판 가운데 한 줄 등뼈로 곧게 펴 진하게 잇고, 나머지 작업은 등뼈 위아래 옅은 가지로 붙인 의존 그래프. 상자 높이는 계획 기간, 선 굵기는 그 선 뒤에서 기다리는 작업 수라 앞쪽 등뼈가 굵고 끝으로 갈수록 가늚. 임계 경로 위 늦어진 작업 하나만 이웃 상자보다 조금 큰 가로 강조 면으로 칠해 늦어진 날수를 넣음 | links | 과정·구조, 연결 | 테마를 바꿔 쓰는 조각 |
| [`decision-diamond-flow`](../pieces/decision-diamond-flow/index.html) | 조건 분기 흐름 | 질문의 답을 따라 업무 자동화의 다음 조치를 찾음 | tree | 과정·구조, 개념 비교 | 덱 인포그래픽 |
| [`dfd-boundary-flow`](../pieces/dfd-boundary-flow/index.html) | 데이터 흐름도와 경계 밖으로 나가는 개인정보 | 옅은 면을 시스템 경계 안으로 깔고 그 안 왼쪽 열에 열린 막대 저장소, 오른쪽 열에 원 처리, 경계 밖 오른쪽 열에 각진 판 외부 개체를 두는 데이터 흐름도(DFD). 흐름은 끝점 바깥 방향으로 휘는 곡선이고 굵기 = 양, 짙은 선은 개인정보가 든 흐름, 옅은 선은 그 밖, 선 위에 데이터 이름. 개인정보가 경계 밖으로 나가는 흐름 하나만 강조색 선으로 긋고, 그 흐름을 받는 외부 개체를 이름 한 줄과 숫자 높이만 한 낮은 강조 면으로 칠해 그 안에 개체 이름과 나가는 양 | links | 과정·구조, 흐름 | 테마를 바꿔 쓰는 조각 |
| [`document-stations-five`](../pieces/document-stations-five/index.html) | 문서가 지나는 자리 | 열람 신청서에 접수인과 서명이 쌓여 최종 승인을 받는 과정을 보여 줌 | steps | 과정·구조, 흐름 | 덱 인포그래픽 |
| [`estimator-choice-map`](../pieces/estimator-choice-map/index.html) | 자료 조건과 분석 과제에 따른 추정기 선택 | 라벨 유무에서 시작해 분류·회귀·군집·차원 축소의 후보 12개를 펼치고 선택한 추정기로 이어지는 갈래를 강조한다. | tree | 과정·구조, 위계, 어떤 모델을 먼저 검토할까 | 테마를 바꿔 쓰는 조각 |
| [`etl-pipeline-stages`](../pieces/etl-pipeline-stages/index.html) | 추출·변환·적재 단계마다 걸린 시간과 지나간 줄 수, 막힌 단계 | 위에는 단계 상자가 걸린 시간만큼의 폭으로 이어 붙고, 아래에는 줄 수만큼 굵은 남색 흐름이 지나가는 ETL 도해. 왼쪽 원천 줄기들이 모여 추출로 들어가고, 줄 수가 주는 단계에서는 걸러 낸 줄이 아래로 갈라져 나가며, 적재 끝에서 대상별로 갈라짐. 가장 오래 걸린(막힌) 단계 하나만 강조 면으로 칠해 걸린 시간과 전체 대비 몫을 넣고, 나머지 단계는 흰 상자. 영어 이름(extract·transform·load)은 고정폭 작은 꼬리표 | steps | 과정·구조, 흐름 | 테마를 바꿔 쓰는 조각 |
| [`fishbone-causes`](../pieces/fishbone-causes/index.html) | 결과 머리 + 원인 가지 | 오른쪽 결과 머리로 굵어지는 등뼈에 범주마다 비스듬한 갈비뼈를 달고, 갈비뼈에서 왼쪽으로 원인 막대(길이 = 건수)를 뻗어 막대 안 끝에 건수를 적은 피시본. 가장 굵은 원인 하나를 키운 강조 면으로 만들어 그 안에 이름·범주·건수를 넣고, 그 범주 갈비뼈와 등뼈의 그 지점부터 머리까지만 강조색으로 이음 | tree | 과정·구조, 위계 | 테마를 바꿔 쓰는 조각 |
| [`flow-steps-loop`](../pieces/flow-steps-loop/index.html) | 한 단계 강조 순환 흐름도 | 방향이 있는 고리 안에 재검토 횟수를 담고 단계별 설명을 나란히 배치한 순환도 | steps | 과정·구조, 흐름 | 초기 조각 |
| [`folder-anatomy-three`](../pieces/folder-anatomy-three/index.html) | 폴더 해부 | 낭독 편집 폴더에서 작업 지침, 음량 조정 스크립트, 공간음 파일이 갈라지는 구조 | blocks | 과정·구조, 구성 | 덱 인포그래픽 |
| [`git-branch-rails`](../pieces/git-branch-rails/index.html) | 작업 줄기 레일과 충돌 난 합류 | 가로는 시간, 줄기마다 높이만 다른 가는 레일 위에 커밋을 점으로(합친 커밋은 속 빈 고리) 찍고, 갈라지고 합치는 선은 가로 접선 곡선으로 그은 git 그래프. 충돌이 난 합류 커밋 하나는 그 시각 자리를 벌려 강조 표식으로 세움. 합류 커밋에서 내려온 줄기 끝 받침 면이 충돌 줄기 높이에 놓이고, 그 줄기가 곧게 들어와 닿는 곳에 붉은 마디. 받침 안에 충돌 파일 수와 그 줄기가 갈라져 있던 기간. 충돌 줄기 레일만 짙고 나머지는 옅음 | links | 과정·구조, 흐름 | 테마를 바꿔 쓰는 조각 |
| [`gradient-descent-contour`](../pieces/gradient-descent-contour/index.html) | 손실 등고선 위를 내려가는 경사 하강 경로와 도착 손실 | 손실 골짜기의 등고선을 가는 남색 선과 안쪽일수록 짙어지는 옅은 톤으로 그리고, 가중치 두 개를 고쳐 간 걸음 경로를 흰 고리 마디와 지그재그 선으로 이은 뒤, 도착점에서 내린 가는 줄기 끝 받침 안에 도착 손실과 걸음 수를 넣는 경사 하강 도해. 걸음 폭이 바닥에 가까울수록 짧아지는 것이 마디 간격으로 보임 | field | 과정·구조, 공간 | 테마를 바꿔 쓰는 조각 |
| [`groupby-agg-vs-transform`](../pieces/groupby-agg-vs-transform/index.html) | 팀별 합계는 같고 원본 행을 유지하는 쪽은 transform | 같은 매출 합계를 팀 단위로 줄일 때와 원래 행에 붙일 때의 차이를 설명할 때 | matrix | 과정·구조 | 테마를 바꿔 쓰는 조각 |
| [`groupby-split-apply-combine`](../pieces/groupby-split-apply-combine/index.html) | 나누기 → 계산 → 합치기 세 단계 표 | 가는 선을 따라가면 원래 표의 각 행이 어느 키로 묶이는지 보인다. 묶음마다 덧셈식이 있고, 합의 절댓값이 클수록 결과 표로 이어지는 선이 굵다. 결과 표에는 키마다 한 행이 남고 강조한 키의 합이 크게 보인다. | steps | 과정·구조, 구성 | 테마를 바꿔 쓰는 조각 |
| [`index-alignment-nan`](../pieces/index-alignment-nan/index.html) | 같은 라벨끼리 더하고 짝이 없는 칸은 결측 | 순서가 다른 두 재고 목록을 라벨 기준으로 더하는 과정을 설명할 때 | flow | 과정·구조 | 테마를 바꿔 쓰는 조각 |
| [`join-row-explosion`](../pieces/join-row-explosion/index.html) | 중복 키의 일대다 행 확장 | 중복 키에 닿은 주문 한 행의 세 갈래 확장 | flow | 과정·구조 | 테마를 바꿔 쓰는 조각 |
| [`join-semi-anti-asof`](../pieces/join-semi-anti-asof/index.html) | 키 필터와 직전 시점 결합 | 키로 거른 주문과 시각으로 찾은 직전 결제 | timeline | 과정·구조 | 테마를 바꿔 쓰는 조각 |
| [`journey-map`](../pieces/journey-map/index.html) | 단계 × 행동 + 점수 곡선 | 위 띠에 단계 이름과 고객 행동을 늘어놓고 아래에 단계별 만족도를 잇는 곡선과 그 아래 면을 그린 여정도. 곡선이 가장 깊이 꺼진 단계의 점을 큰 강조 원으로 키워 그 안에 점수·단계 이름·불편 한 줄을 넣고, 그 단계 열은 옅은 면으로 머리까지 이어 줌 | steps | 과정·구조, 일정 | 테마를 바꿔 쓰는 조각 |
| [`kanban-board`](../pieces/kanban-board/index.html) | 상태 열 × 카드 | 상태 열마다 머리에 이름과 카드 수를 두고 카드를 쌓은 작업판. 카드가 쌓인 병목 열 하나는 넓은 기둥 전체를 강조 면으로 칠해 위에 큰 카드 수와 평균 대기 일수, 아래에 그 열 카드를 두 줄로 빽빽이 채워 더미가 보이게 함 | steps | 과정·구조, 일정 | 테마를 바꿔 쓰는 조각 |
| [`kfold-cv-grid`](../pieces/kfold-cv-grid/index.html) | k겹 교차검증: 검증 조각이 옮겨 가는 격자와 겹별 점수, 평균 강조 | 겹(행) × 데이터 조각(열) 격자에서 겹마다 한 조각만 짙은 검증 칸이라 검증 칸이 대각선 계단으로 옮겨 가는 교차검증 도해. 격자 위에서 데이터 전체가 k조각으로 갈라지고, 오른쪽 점수 줄에 겹별 검증 점수 점. 평균 자리의 세로 강조 줄기가 점 줄을 꿰고 위로 이어 붙은 받침 면 안에 평균 점수 | matrix | 과정·구조, 단일 수치 | 테마를 바꿔 쓰는 조각 |
| [`layered-architecture`](../pieces/layered-architecture/index.html) | 한 층 강조 계층 구조도 | 3-5층으로 쌓인 시스템이나 조직의 구조를 층마다 칸 1-4개와 층 사이 연결선으로 보이고 한 층을 강조하는 도해 | - | 과정·구조, 위계 | 초기 조각 |
| [`lazy-query-plan`](../pieces/lazy-query-plan/index.html) | 코드에 적은 순서와 실제 실행 계획: 걸러 내기가 앞으로 당겨져 줄어든 줄 수 | 왼쪽은 코드에 적은 단계 순서, 오른쪽은 collect() 때 실제로 도는 계획. 두 쪽 모두 위에서 아래로 단계 마디가 남색 관으로 이어지고 관 굵기가 다음 단계로 넘기는 줄 수(두 쪽 같은 눈금)라, 왼쪽은 걸러 내기 전까지 굵은 관이 이어지고 오른쪽은 첫 단계부터 가늘어짐. 걸러 내기가 읽기 안으로 당겨진 계획 단계 하나만 강조 면 상자로 칠해 넘긴 줄 수를 넣고, 왼쪽 원래 자리에서 그 상자로 그라디언트 화살이 휨. 뒤 단계는 두 쪽 같은 줄에 맞춤. 영어 연산 이름은 고정폭 꼬리표 | steps | 과정·구조, 개념 비교 | 테마를 바꿔 쓰는 조각 |
| [`loop-reject-retry`](../pieces/loop-reject-retry/index.html) | 반려·재시도 순환 | 결재선을 따라가다가 반려되면 보완 대상 단계로 되돌아가는 경로를 보여 줌 | steps | 과정·구조, 흐름 | 덱 인포그래픽 |
| [`mcp-host-servers`](../pieces/mcp-host-servers/index.html) | MCP 호스트와 서버 배선 | 호스트 판 끝에 서버마다 클라이언트 고리 하나를 두고 거기서 서버까지 케이블을 곧게 그어 플러그로 꽂는 MCP 구조도. 케이블 굵기는 요청 수, 서버 오른쪽 핀은 도구 수. 끊긴(권한 막힌) 서버 하나만 다른 서버보다 조금 큰 강조 면으로 칠해 그 안에 돌려보낸 요청 수를 넣고, 그 케이블만 점선과 뽑힌 플러그, 붉은 끊김 표시 | blocks | 과정·구조, 연결 | 테마를 바꿔 쓰는 조각 |
| [`mermaid-diagram-adapter`](../pieces/mermaid-diagram-adapter/index.html) | Mermaid 글을 테마 입힌 도해로 | Mermaid flowchart 글을 그대로 넣으면 직접 읽어 가로 층 흐름도로 그리는 출구 조각. 글에서 class focus로 지정한 마디를 판 높이 절반의 강조 면으로 키워 그 안에 숫자를 넣고, 그 마디를 지나는 가장 긴 길을 가운데 등뼈로, 갈래 마디는 강조 면 아래 줄에, 되돌아가는 선은 맨 아래 길로 돌림. mermaid 꾸러미는 넣지 않고 같은 꼴을 직접 그림 | steps | 과정·구조 | 테마를 바꿔 쓰는 조각 |
| [`missing-value-handling`](../pieces/missing-value-handling/index.html) | 결측 처리별 수위 곡선 | 관측값은 같은 축에 고정하고 삭제, 직전값 채우기, 보간의 차이를 비교함. | line | 과정·구조, 비교 | 테마를 바꿔 쓰는 조각 |
| [`mountain-steps`](../pieces/mountain-steps/index.html) | 산 능선 오르막 단계, 지금 서 있는 곳 강조 | 단계마다 비탈과 평지 한 칸씩 이어 붙인 산 능선(남색 선, 아래는 옅은 톤 면). 평지 높이가 그 단계의 값(난도·누적 시간·누적 건수)이라 오르막이 어디서 가팔라지는지, 정점 뒤 내려가는지가 능선 모양으로 보임. 지나온 단계는 짙은 실선과 채운 마디, 남은 단계는 점선과 빈 마디, 평지마다 작은 값. 지금 서 있는 단계는 능선 토막을 그라디언트 선으로 잇고 그 평지 마디에서 가는 강조 줄기를 세워 받침 안에 그 단계 값(또는 결론 낱말)과 설명을 넣음. 단계 이름은 땅 아래 줄 | steps | 과정·구조, 추이 | 테마를 바꿔 쓰는 조각 |
| [`neural-net-layers`](../pieces/neural-net-layers/index.html) | 신경망 층과 매개변수 | 각 층의 뉴런은 세로로 배열한 원으로, 층 사이 가중치의 크기는 연결선의 굵기와 짙기로 표시한다. 강조 층으로 들어오는 선에는 색을 더하고, 그 층의 줄기 아래에 붙은 받침에는 가중치와 편향을 합한 매개변수 수를 적는다. | links | 과정·구조, 연결 | 테마를 바꿔 쓰는 조각 |
| [`neuron-weighted-sum`](../pieces/neuron-weighted-sum/index.html) | 입력·가중치·편향으로 출력 값을 만드는 뉴런 도식 | 왼쪽 입력 마디(흰 고리) 안에 실제 값을 넣고 강조 출력으로 가는 곡선을 가중치 크기만큼 굵게(음수는 점선) 그은 뒤 선 위 흰 꼬리표에 가중치를 적고, 강조 출력 표식 안에 출력 값과 「가중치×입력 + 편향」 식을 넣는 원리 도식. 다른 출력은 그 아래 흰 상자와 옅은 남색 선 | flow | 과정·구조, 단일 수치 | 테마를 바꿔 쓰는 조각 |
| [`numpy-broadcasting`](../pieces/numpy-broadcasting/index.html) | 모양이 다른 두 배열이 늘어나 맞춰지는 도해 | 두 입력 배열과 덧셈 결과가 나란히 놓인다. 화살표는 값이 반복되는 방향을, 점선 칸은 반복되는 값을 나타낸다. 아래에는 행과 열이 각각 늘어나는 예와 축 길이가 맞지 않아 덧셈이 불가능한 예가 있다. | matrix | 과정·구조 | 테마를 바꿔 쓰는 조각 |
| [`numpy-shape-axes`](../pieces/numpy-shape-axes/index.html) | 2차원 배열을 axis 0·1로 접어 무엇이 남는지 보이는 도해 | 칸 안 값이 든 2차원 배열 위·왼쪽에 axis 1·axis 0 화살과 길이를 달고, 열마다 내려오는 관이 모이는 낮은 강조 띠 한 줄에 위아래로 접은 합을 열 밑에 맞춰 담고, 옆으로 접은 합은 점선 칸으로 비교만 하는 배열 축 도해. 넓은 판에는 1·2·3차원 모양 견본 띠 | matrix | 과정·구조 | 테마를 바꿔 쓰는 조각 |
| [`numpy-slicing-view`](../pieces/numpy-slicing-view/index.html) | 배열 슬라이스의 뷰와 복사 | 두 행에서 같은 열 구간을 잘라 한쪽은 원본을 공유하고 다른 쪽은 복사한 결과를 비교함. | matrix | 과정·구조, 비교 | 테마를 바꿔 쓰는 조각 |
| [`numpy-vectorize-loop`](../pieces/numpy-vectorize-loop/index.html) | 원소 순회와 배열 곱셈 | 원소마다 한 번씩 곱하는 반복과 곱셈 한 번으로 배열 전체를 바꾸는 연산을 같은 열 격자에 맞대어 비교함. | sequence | 과정·구조, 비교 | 테마를 바꿔 쓰는 조각 |
| [`oss-echarts-funnel`](../pieces/oss-echarts-funnel/index.html) | 깔때기 | 단계마다 남는 양을 좁아지는 띠로 쌓아 전환을 보이는 기본 깔때기 차트 | - | 과정·구조, 비교 | 초기 조각 |
| [`oss-mermaid-block`](../pieces/oss-mermaid-block/index.html) | Mermaid 블록 도해 | 세 줄 격자에 화면, 서버, 대기열, 작업기, 저장소 상자를 놓고 화살표로 이은 Mermaid 기본 블록 도해 | - | 과정·구조, 연결 | 초기 조각 |
| [`oss-mermaid-kanban`](../pieces/oss-mermaid-kanban/index.html) | Mermaid 칸반 | 할 일, 진행 중, 완료 세 열에 작업 카드를 놓은 Mermaid 기본 칸반 | - | 과정·구조 | 초기 조각 |
| [`process-one-manual`](../pieces/process-one-manual/index.html) | 한 단계 강조 과정 줄 | 단계들을 한 줄 정거장으로 놓고 결론 단계 하나만 큰 강조 판으로 키워 그 안에 걸리는 시간을 넣는 과정 도해 | - | 과정·구조 | 테마를 바꿔 쓰는 조각 |
| [`process-steps-linear`](../pieces/process-steps-linear/index.html) | 직선 단계 + 단계별 걸린 시간 | 단계를 화살 마디로 한 줄에 잇고 마디 폭을 걸린 시간에 비례시켜, 가장 오래 걸리는 마디만 키 큰 강조 면으로 세워 그 안 아래쪽에 시간을 넣는 과정 띠. 아래는 누적 시간 눈금 | steps | 과정·구조, 흐름 | 테마를 바꿔 쓰는 조각 |
| [`prompt-chain-handoff`](../pieces/prompt-chain-handoff/index.html) | 단계마다 산출 카드가 선 위로 넘어가는 프롬프트 체인과 끝까지 번진 오류 | 왼쪽에서 오른쪽으로 흐르는 남색 선 하나 위에 단계 역(흰 고리 마디)이 서고, 단계 사이 선 위에는 앞 단계가 만든 산출 문서 카드(흰 면 + 가는 테, 요약과 길이만큼의 글줄, 길이)가 얹혀 다음 단계로 넘어감. 선 굵기와 카드 높이는 산출 길이. 틀린 산출이 생긴 역부터 선이 붉게 바뀌어 끝까지 이어지고 그 뒤 카드마다 같은 틀린 조각이 붉은 칩으로 실려 감. 선 끝에는 최종본 카드와 그 아래 강조 받침, 받침 안에 최종본에 남은 틀린 값 | steps | 과정·구조, 흐름 | 테마를 바꿔 쓰는 조각 |
| [`prompt-template-card`](../pieces/prompt-template-card/index.html) | 빈칸이 든 프롬프트 틀과 채운 예 | 프롬프트 틀 글을 판 위에 그대로 흘려 쓰고 [자리]는 점선 칩으로 갈라 고정 글과 채울 자리가 한눈에 구별되는 틀 카드. 강조 자리 칩은 옅은 강조 면으로 칠하고, 오른쪽 말풍선 강조 면이 그 칩을 가리키며 채운 예 값을 크게 넣음. 다른 자리의 채운 값은 말풍선 아래 줄 | blocks | 과정·구조, 개념 비교 | 테마를 바꿔 쓰는 조각 |
| [`rag-retrieve-attach`](../pieces/rag-retrieve-attach/index.html) | RAG 뽑아 붙이기 | 문서 조각 수백 개를 점 더미로 깔고 질문에서 가까울수록 유사도가 높게 놓은 뒤, 상위 k개만 흰 고리 점과 강조 선으로 오른쪽 근거 줄까지 이어 붙이는 RAG 도해. 오른쪽 열은 위부터 질문 상자, 유사도가 붙은 근거 줄, 근거 줄을 왼쪽에서 묶는 강조 줄기와 그 아래 받침 면, 답 상자. 받침 면 안에 붙인 조각 수 | sample | 과정·구조, 관계 | 테마를 바꿔 쓰는 조각 |
| [`reshape-stack-unstack`](../pieces/reshape-stack-unstack/index.html) | 시간대를 행으로 쌓으면 두 품목 열만 유지 | 두 단계 열 이름 가운데 한 층이 행 인덱스가 되는 과정을 보여줄 때 | matrix | 과정·구조 | 테마를 바꿔 쓰는 조각 |
| [`sequence-multi-party`](../pieces/sequence-multi-party/index.html) | 여러 참여자 메시지 순서와 가장 오래 붙잡은 응답 | 참여자 3-5명의 생명선 사이를 머리카락 화살로 오가는 메시지를 시간 순서로 내려 그리고, 아무 일 없이 오래 기다린 틈은 물결 두 줄 사이로 접음. 자기 일로 가장 오래 붙잡은 응답 하나는 그 참여자 칸을 넓혀 요청을 받은 때부터 응답까지를 가는 강조 줄기로 세우고, 응답이 나가는 끝의 낮은 받침 안에 걸린 시간을 넣고, 그 응답 화살만 굵게 그음. 요청 실선, 응답 점선, 상태 알림 점점선, 일하는 구간은 세로 막대 | sequence | 과정·구조, 흐름 | 테마를 바꿔 쓰는 조각 |
| [`sklearn-pipeline-flow`](../pieces/sklearn-pipeline-flow/index.html) | 학습 데이터로 맞춘 값을 시험 데이터에 그대로 쓰는 파이프라인 도해 | 학습 데이터와 시험 데이터 두 줄이 빈칸 채우기·크기 맞추기·분류기 세 정거장을 지나며 실제 값이 든 작은 표가 바뀌는 도해. 빈칸은 점선, 채운 칸은 짙게, 크기를 맞춘 값은 0 근처로 모이고, 정거장 가운데 칩에 학습 데이터로만 맞춘 열 평균·평균·표준편차를 계산해 넣음. 화살은 학습에서 칩으로(fit), 칩에서 시험으로(transform)만 내려가고, 시험 줄 머리를 강조 면으로 키워 fit에 들어간 시험 데이터 줄 수 0을 넣음. 표 아래에 줄×열 모양 | steps | 과정·구조, 흐름 | 테마를 바꿔 쓰는 조각 |
| [`snake-steps`](../pieces/snake-steps/index.html) | 굽이치며 이어지는 단계 길, 지금 단계 강조 | 단계가 많아 한 줄에 안 들어가는 절차를 판 끝에서 가는 U자로 꺾여 다음 줄로 되돌아오는 한 줄기 남색 길로 그림. 단계마다 길 한 토막이고 토막 굵기가 그 단계의 양(투입 일수·건수), 지난 단계는 짙은 실선과 심이 찬 마디, 남은 단계는 같은 굵기의 구슬 점선과 빈 마디. 지금 단계만 길 위에 얹힌 납작한 강조 판이 되고 그 안에 그 단계 값(또는 진척률·결론 낱말)과 이름, 설명은 판 아래 글줄 | steps | 과정·구조, 흐름 | 테마를 바꿔 쓰는 조각 |
| [`state-machine-exception`](../pieces/state-machine-exception/index.html) | 상태 전이 | 대관 신청이 심사에서 시간 조정으로 빠졌다가 정정 제출 후 같은 심사로 돌아옴 | steps | 과정·구조 | 덱 인포그래픽 |
| [`swimlane-handoff`](../pieces/swimlane-handoff/index.html) | 가장 긴 단계 강조 스위밍레인 | 담당 레인 2-4개 사이로 일이 넘어가는 순서를 보이고, 걸린 시간이 가장 긴 단계 하나를 강조하는 도해 | - | 과정·구조, 흐름 | 초기 조각 |
| [`table-raci`](../pieces/table-raci/index.html) | 업무 × 역할 담당 배정표 | 업무를 줄, 역할을 열로 놓고 칸마다 A(채운 네모)·R(채운 원)·C(빈 원)·I(점선 원) 표식에 글자를 함께 넣어 모양과 글자로 구별한 담당 배정표. 오른쪽 끝 열은 업무마다 최종 책임 수. 칠한 띠 없이 가는 줄과 여백으로 줄을 나누고, 최종 책임이 1명이 아닌 업무 줄 하나(또는 일이 몰린 역할 열 하나)만 흰 면 상자로 띄워 그 수 칸 하나에만 강조색을 넣어 면 안 숫자로 키움 | matrix | 과정·구조, 구성 | 테마를 바꿔 쓰는 조각 |
| [`tensor-shape-pipeline`](../pieces/tensor-shape-pipeline/index.html) | 입력부터 출력까지 단계별 텐서 모양 흐름 | 단계마다 세로 칸 하나를 두고 토큰마다 한 줄씩 흰 토큰 칩, 가는 벡터 캡슐, 얇은 블록 층 12장을 가로지르는 남색 선, 점수 캡슐로 이어 그린 뒤, 아래 줄에 단계별 모양 칩 [1, 6, 768]을 두고 강조 단계(기본 마지막) 아래에만 강조 표식을 놓아 마지막 차원(칸 수)을 크게 넣는 원리 도식. 강조 단계로 들어가는 선만 그라디언트, 캡슐 길이는 칸 수의 로그 | flow | 과정·구조, 단일 수치 | 테마를 바꿔 쓰는 조각 |
| [`timeline-vertical-roadmap`](../pieces/timeline-vertical-roadmap/index.html) | 세로 로드맵, 지금 단계 강조 | 왼쪽 시기 열 옆에 가는 세로 줄기 하나를 긋고 단계마다 고리 마디를 단 로드맵·연표. 지난 구간은 실선과 심 찬 마디, 앞으로 할 구간은 점선과 빈 고리. 지금 단계만 마디에서 오른쪽으로 가지가 뻗어 받침 면이 되고 그 안에 진척률(없으면 결론 낱말)과 단계 이름·설명, 아래쪽에 진척 선. 세로 판형(덱 반쪽, 500x560 칸)에 맞음 | steps | 과정·구조, 일정 | 테마를 바꿔 쓰는 조각 |
| [`token-autoregressive-stair`](../pieces/token-autoregressive-stair/index.html) | 자기회귀 토큰 계단 | 줄마다 앞 줄 토큰에 새 토큰 한 칸이 붙는 계단으로, 새 칩 아래 화살이 다음 줄 같은 자리로 내려가 모델이 고른 토큰이 다시 입력이 되는 과정을 보이는 원리 도식. 강조 줄(기본 마지막)의 새 칩은 강조 면으로 칠하고 그 아래 이어 붙은 받침 면 안에 고른 확률. 다른 줄 새 칩 옆에는 작은 확률 | steps | 과정·구조, 흐름 | 테마를 바꿔 쓰는 조각 |
| [`token-split-chips`](../pieces/token-split-chips/index.html) | 글자·바이트·토큰 분해 칩 | 한 문장을 글자 줄, UTF-8 바이트 줄, 토큰 줄 세 단으로 같은 바이트 눈금에 맞춰 쌓고 가는 선으로 어느 바이트가 어느 토큰으로 가는지 이어 어디서 쪼개지는지 보이는 원리 도식. 글자 하나가 통째로 든 토큰은 흰 칩, 글자를 가른 바이트 조각 토큰은 점선 칩. 토큰 줄 오른쪽 끝에 붙은 강조 받침 면 안에 토큰 수 | steps | 과정·구조, 단일 수치 | 테마를 바꿔 쓰는 조각 |
| [`train-val-test-split`](../pieces/train-val-test-split/index.html) | 데이터 띠를 세 몫으로 나누고 시험 몫은 끝까지 잠가 두는 도해 | 가는 눈금 하나가 표본 몇 개인 표본 띠를 학습·검증·시험 몫대로 나누고, 그 아래 일하는 순서(모형 맞추기, 설정 고르기, 마지막 채점)대로 단계 줄을 놓는 도해. 단계마다 쓰는 몫은 띄운 흰 면, 앞에서 쓴 몫은 옅은 톤, 아직 안 쓴 몫은 점선 테. 시험 몫 자리는 앞 단계 내내 점선으로 잠겨 있다가 마지막 단계에서 그 칸 바로 아래로 이어 붙어 왼쪽으로 펼쳐지는 받침 면이 되어 표본 수를 넣음. train·validation·test·fit 같은 영어 이름은 작은 꼬리표 | part-whole | 과정·구조, 구성 | 테마를 바꿔 쓰는 조각 |
| [`trust-zone-topology`](../pieces/trust-zone-topology/index.html) | 신뢰 영역 구성도(경계와 관문) | 사내·클라우드·외부 같은 영역을 옅은 면과 1px 테로 가르고 노드를 그 안 흰 상자로 놓은 구성도. 영역 안 연결은 왼쪽 골에 가는 호, 경계를 넘는 연결만 굵기 = 양인 남색 관과 화살촉으로 긋고 영역 사이 틈에 짙은 관문 알약을 얹음. 강조할 경계 넘는 연결 하나는 그 틈을 넓혀 숫자 높이만 한 낮은 관문 판을 강조 면으로 놓고 관이 판을 지나가게 해, 그 안에 관문 이름 한 줄과 연결의 양 | blocks | 과정·구조, 연결 | 테마를 바꿔 쓰는 조각 |
| [`value-chain-chevrons`](../pieces/value-chain-chevrons/index.html) | 활동 화살 아래로 가치 줄이 모이는 가치 사슬 | 활동 순서대로 이어 붙은 화살 상자 아래로, 활동마다 가는 줄기가 내려와 꺾이며 그 활동에서 붙는 가치만큼 두께를 얻어 한 다발로 모임. 다발에서 가장 굵은 줄이 가치가 붙는 곳. 가장 큰 활동 하나만 강조 면 화살로 칠해 그 안에 가치·이름·몫, 나머지는 흰 화살 상자 안에 이름·값·적용 내용, 다발 끝에 연간 가치 합계 | steps | 과정·구조, 구성 | 테마를 바꿔 쓰는 조각 |
| [`vector-angle-cosine`](../pieces/vector-angle-cosine/index.html) | 원점에서 뻗은 벡터의 사잇각과 코사인 유사도 | 가로·세로 같은 눈금 평면에 원점에서 뻗은 벡터 화살 2-4개를 좌표 꼬리표와 함께 그리고 고른 두 벡터 사이를 옅은 부채꼴로 칠한 뒤, 오른쪽 강조 표식 안에 두 벡터의 코사인 값과 「내적 ÷ 길이 곱 · 사잇각」을, 그 아래 첫 벡터와 나머지 벡터의 코사인을 −1에서 1까지 가는 눈금 위 점으로 두는 원리 도식 | scatter | 과정·구조, 단일 수치 | 테마를 바꿔 쓰는 조각 |
| [`wiring-orthogonal-board`](../pieces/wiring-orthogonal-board/index.html) | 직각으로 꺾이는 배선판, 막힌 선 1개 | 부품을 칸 좌표에 놓고 신호선을 부품 사이 골로만 직각으로 꺾어 잇는 배선도. 엇갈리는 곳은 가로선이 반원으로 건너뛰고, 정상선은 호출 수만큼 굵은 남색. 막힌 선 1개만 강조색 굵은 선으로 부품 앞에서 끊기고, 그 부품만 보통 부품의 1.5배 높이 강조 면으로 칠해 멈춘 호출 수를 넣음 | links | 과정·구조, 연결 | 테마를 바꿔 쓰는 조각 |

<a id="concept-comparison"></a>

## 개념 비교 · Concept comparison (37)

| 조각 | 이름 | 한 줄 | 데이터 꼴 | 질문 | 갈래 |
|---|---|---|---|---|---|
| [`base-bcg-matrix`](../pieces/base-bcg-matrix/index.html) | BCG 매트릭스 | 시장 성장률과 상대 시장점유율에 따라 사업을 네 유형으로 나누는 포트폴리오 도해 | - | 개념 비교 | 초기 조각 |
| [`base-business-model-canvas`](../pieces/base-business-model-canvas/index.html) | 공구 대여점의 사업 모델 | 가치 제안을 중심으로 고객과 운영, 비용과 수익을 아홉 칸에 정리한 사업 모형 | - | 개념 비교 | 초기 조각 |
| [`base-cynefin`](../pieces/base-cynefin/index.html) | 커네빈 | 인과관계가 드러나는 방식에 따라 의사결정 맥락과 대응 순서를 구분하는 도해 | - | 개념 비교 | 초기 조각 |
| [`base-five-forces`](../pieces/base-five-forces/index.html) | 5 Forces | 기존 업체 간 경쟁을 중심에 두고 진입자와 대체재의 위협, 공급자와 구매자의 교섭력을 배치한다. | - | 개념 비교 | 초기 조각 |
| [`base-harvey-ball`](../pieces/base-harvey-ball/index.html) | 하비볼 | 각 보관 방식이 기준을 충족하는 정도를 다섯 단계의 원으로 나타냄 | - | 개념 비교 | 초기 조각 |
| [`base-risk-matrix`](../pieces/base-risk-matrix/index.html) | 리스크 매트릭스 | 발생 가능성과 영향도가 만나는 칸에 위험 요인을 배치함 | - | 개념 비교 | 초기 조각 |
| [`base-swot`](../pieces/base-swot/index.html) | SWOT | 공방 운영의 내부 강점과 약점, 외부 기회와 위협을 네 칸에 배치함 | - | 개념 비교 | 초기 조각 |
| [`block-two-option-verdict`](../pieces/block-two-option-verdict/index.html) | 두 대안 대칭 숫자와 같은 축 누계 막대 | 두 대안의 총액을 1-6단과 7-12단에 대칭으로 세우고 아래 같은 축 위에 기간별로 나눈 두 막대와 차이 칸을 둔다. | options | 개념 비교, 비교 | 블록 포스터 |
| [`blocked-input-gate`](../pieces/blocked-input-gate/index.html) | 넣지 말 것 차단 | 개인정보가 상담 메모에 닿기 전 같은 차단 막대에서 멈춘다. | options | 개념 비교, 과정·구조 | 덱 인포그래픽 |
| [`branch-rails-diverge`](../pieces/branch-rails-diverge/index.html) | 갈라지는 두 레일 | 같은 입고 절차가 건조 상태에서 갈라져 서로 다른 보관 시점으로 이어짐 | tree | 개념 비교, 흐름 | 덱 인포그래픽 |
| [`columnar-vs-row-store`](../pieces/columnar-vs-row-store/index.html) | 같은 표를 행 순서·열 순서로 이어 붙인 띠 두 줄과 한 열 집계가 읽는 칸 | 같은 표를 저장 순서대로 이어 붙인 띠 두 줄(행 저장, 열 저장)을 칸 하나 = 값 하나로 그리고 흰 칸과 가는 테로 그린 저장 구조 도해. 행 저장 띠에서는 집계할 열의 값(옅은 강조 칸)이 띠 곳곳에 흩어져 모든 칸을 읽고, 열 저장 띠에서는 그 열이 한 덩어리라 그 네 칸만 강조 표식으로 칠하고 이어 붙은 받침 면에 읽는 칸 수와 합계를 넣음. 건너뛰는 칸은 점선 테. 넓은 판은 왼쪽에 원래 표 | matrix | 개념 비교, 과정·구조 | 테마를 바꿔 쓰는 조각 |
| [`compare-pros-cons`](../pieces/compare-pros-cons/index.html) | 한 안의 장점·단점 두 열 | 한 안의 장점과 단점을 두 열로 놓고, 항목마다 영향 크기만큼의 높이로 쌓은 두 무더기를 같은 바닥에 세워 어느 쪽이 무거운지 높이로 보이는 장단점 비교판. 무거운 쪽 가장 큰 항목을 강조 면으로 칠해 그 안에 이름·근거·영향 크기를 넣고, 나머지는 칸 안에 이름과 값, 수치로 잡지 않은 항목은 위쪽 점선 칸 | options | 개념 비교 | 테마를 바꿔 쓰는 조각 |
| [`compare-two-columns`](../pieces/compare-two-columns/index.html) | 가운데 기준 두 대안 비교판 | 두 대안을 같은 기준 3-6개로 나란히 놓고, 가운데 기준 줄의 꺾쇠로 행마다 나은 쪽을 가리키며 결론 쪽 열 머리만 강조하는 도해 | - | 개념 비교, 비교 | 초기 조각 |
| [`compare-two-conditions-score`](../pieces/compare-two-conditions-score/index.html) | 대비판 | 같은 검수 과제의 두 조건을 나란히 놓고 정답 건수를 눈금과 분수로 표시한다. | two-points | 개념 비교, 비교 | 덱 인포그래픽 |
| [`compare-weighted-scores`](../pieces/compare-weighted-scores/index.html) | 가중 점수 합 비교판 | 평가 기준을 행, 후보를 열로 놓고 칸마다 옅은 칸 길이로 그 기준의 만점(가중치)을, 채운 막대로 점수 × 가중치를 그려 값을 막대 안에 넣는 가중 평가표. 후보 열은 합계 큰 차례로 정렬하고 1위 열 뒤에 옅은 띠, 맨 아래 합계 줄에서 1위 칸만 판 높이 40% 강조 면으로 키워 그 안에 합계 점수, 나머지 후보는 얇은 막대 안에 합계와 1위와의 차 | options | 개념 비교, 순위 | 테마를 바꿔 쓰는 조각 |
| [`data-leakage-split`](../pieces/data-leakage-split/index.html) | 데이터 누수: 같은 표 2판에서 평균을 구한 행의 범위와 새어 든 시험 행, 판별 시험 점수 | 같은 표를 두 판으로 나란히 두고, 행은 흰 상자 한 줄(시험 행은 점선 상자), 표 오른쪽 괄호 선이 평균(fit)에 들어간 행을 묶는 누수 도해. 나누기 전 판은 괄호가 시험 행까지 묶고 시험 행에서 들어오는 선이 강조 그라디언트, 괄호에서 뻗은 가는 줄기 끝 받침 안에 섞인 평균이 들어감. 나눈 뒤 판은 괄호가 학습 행만 묶어 같은 크기 흰 상자에 학습 평균, 그 값이 점선 화살표로 시험 행에 transform만 줌. 판 머리에 시험 점수 | matrix | 개념 비교, 과정·구조 | 테마를 바꿔 쓰는 조각 |
| [`definition-box`](../pieces/definition-box/index.html) | 번호 달린 용어 정의 상자, 용어 칸 강조 | 사전 표제어처럼 위에 종류·번호, 그 아래 정의하는 용어를 글자 폭만 한 납작한 강조 판에 크게 세우고 원어를 옆에 고정폭 글꼴로 둔 정의 상자. 그 아래 풀이 글을 판 폭 가득 읽기 크기로 흘려 쓰고, 맨 아래 흰 상자 하나에 함께 볼 용어를 고리 표식과 함께 줄로 담아 용어, 풀이, 곁 용어 세 단계 위계를 만듦. 긴 풀이는 말줄임 없이 줄을 접고 글자를 줄여 넣음 | single | 개념 비교, 과정·구조 | 테마를 바꿔 쓰는 조각 |
| [`join-types-four`](../pieces/join-types-four/index.html) | 두 표 + 조인 결과 표 4개 | 왼쪽 표와 오른쪽 표를 inner·left·right·outer 결과 표 4개와 나란히 놓고 같은 키를 같은 높이에 맞춘다. 결과에서 빠진 행은 자리가 비고, 행은 남지만 짝이 없는 값은 점선 칸에 NaN으로 표시된다. 강조한 결과 표에서는 짝이 없는 열의 해당 칸을 묶어 NaN을 크게 표시한다. | matrix | 개념 비교, 과정·구조 | 테마를 바꿔 쓰는 조각 |
| [`matrix-2x2-position`](../pieces/matrix-2x2-position/index.html) | 추천 항목 강조 2x2 매트릭스 | 두 기준 축으로 나눈 네 칸 위에 항목 4-10개를 놓고 사분면 이름과 함께 추천 항목 하나를 강조하는 도해 | - | 개념 비교, 관계 | 초기 조각 |
| [`overfit-underfit-three`](../pieces/overfit-underfit-three/index.html) | 같은 점에 맞춘 곡선 세 칸과 검증 오차 | 같은 점들에 차수만 다른 다항 곡선(직선, 알맞은 곡선, 점을 쫓는 곡선)을 맞춰 흰 칸 셋에 같은 눈금으로 나란히 놓은 머신러닝 입문 도해. 곡선은 속 찬 학습 점으로만 맞추고 빈 고리는 맞출 때 안 쓴 검증 점이며, 검증 점마다 곡선까지 가는 가는 세로 선이 빗나간 크기라 지나치게 맞춘 곡선이 빈 점을 빗나가는 모습이 보임. 검증 오차가 가장 작은 칸만 곡선을 강조색으로 긋고 칸 아래 빈 자리의 작은 받침 면 안에 검증 오차를 넣음. 나머지 칸은 머리 줄에 작은 값으로, 영어 용어는 꼬리표 | small-multiples | 개념 비교, 관계 | 테마를 바꿔 쓰는 조각 |
| [`permission-barrier-lanes`](../pieces/permission-barrier-lanes/index.html) | 권한 경계 통과 | 파일 작업별 경로가 권한 경계를 통과하거나 확인을 기다리거나 차단되는 모습을 나타냄 | options | 개념 비교, 과정·구조 | 덱 인포그래픽 |
| [`photo-pair-verdict`](../pieces/photo-pair-verdict/index.html) | 겹쳐 보기 | 같은 구도의 실물 이미지를 나란히 놓고 판정 차이가 생긴 부분을 짚음 | two-points | 개념 비교 | 덱 인포그래픽 |
| [`reshape-wide-long`](../pieces/reshape-wide-long/index.html) | 넓은 표 + 긴 표, 같은 값 칸 짝 강조 | 실제 값이 든 넓은 표(행 = 지점, 열 = 달)와 긴 표(지점·달·값 세 열)를 나란히 두고, 넓은 표의 한 줄에서 남색 가는 선 네 가닥이 긴 표의 그 지점 네 줄로 퍼지는 모양 바꾸기 도해. 열 이름 하나(1월)는 긴 표 달 열의 값이 되고, 같은 값 칸 1개를 넓은 표에서는 짙은 테 칸으로, 긴 표에서는 그 줄의 값 칸 하나를 강조 면으로 키워 큰 숫자로 넣음. 좁은 칸에서는 긴 표를 두 단으로. melt·pivot 이름은 작은 고정폭 글자 | matrix | 개념 비교, 과정·구조 | 테마를 바꿔 쓰는 조각 |
| [`rubric-score-levels`](../pieces/rubric-score-levels/index.html) | 0·1·2점 판정표, 이번 판정 칸 강조 | 점검 항목 행 × 0·1·2점 수준 열의 판정표. 항목마다 이번 판정 수준까지 칸을 옅은 톤으로 채워 채운 칸 수가 점수로 보이고, 판정 칸은 한 단 짙게, 못 미친 수준은 판정 문구가 든 점선 칸으로 남김. 머리 줄 화살촉은 다음 수준으로 가는 차례. 강조 항목 행을 높게 펼쳐 판정 칸 하나만 강조 면으로 칠하고 그 안에 판정 문구와 점수 | matrix | 개념 비교, 과정·구조 | 테마를 바꿔 쓰는 조각 |
| [`same-input-three-runs`](../pieces/same-input-three-runs/index.html) | 같은 입력 세 번 | 같은 시작음을 받은 두 오르골의 반복 선율과 변주 선율을 비교함 | options | 개념 비교, 편차 | 덱 인포그래픽 |
| [`showcase-three-devices`](../pieces/showcase-three-devices/index.html) | 세 기기 전시 | 가상의 모래곶 답사 기록을 웹 지도와 인쇄 도감, 모바일 수첩에 담아 나란히 보여 줌 | blocks | 개념 비교 | 덱 인포그래픽 |
| [`source-vs-rendered-pair`](../pieces/source-vs-rendered-pair/index.html) | 원문과 보이는 화면 | 공연 큐시트의 원문 표기를 같은 행의 제목과 인용문, 목록에 연결함 | two-points | 개념 비교 | 덱 인포그래픽 |
| [`swot-four-lists`](../pieces/swot-four-lists/index.html) | SWOT 네 칸 목록 | 강점·약점(위), 기회·위협(아래) 자리를 지키면서 칸 넓이를 항목 무게(득표·점수) 합에 비례하게 나눈 SWOT 모자이크. 칸 안 항목은 무게만큼의 높이로 쌓은 흰 상자이고 칸마다 가장 무거운 항목만 한 단 짙음. 결론이 걸린 칸 하나는 항목 옆(좁으면 아래)에 강조 받침 면을 붙여 그 안에 전체 중 몫(%)을 넣음. 무게가 없으면 항목 수로 나눔 | matrix | 개념 비교 | 테마를 바꿔 쓰는 조각 |
| [`table-band-header-options`](../pieces/table-band-header-options/index.html) | 선택지 2-4개 × 기준 글 비교표 | 선택지 2~4개를 같은 폭의 열에 놓고 기준별 설명을 행마다 비교한다. 열 이름은 가는 테두리 안에 놓이며 본문은 한 줄 건너 옅은 배경이다. 고른 선택지는 표 위아래로 조금 돌출된 흰 열로 구분하고 이름 칸에만 강조색을 쓴다. | options | 개념 비교, 비교 | 테마를 바꿔 쓰는 조각 |
| [`table-booktabs-text`](../pieces/table-booktabs-text/index.html) | 글 위주 3선 표 | 위아래 가로선과 열 이름 아래의 가는 선으로 구성한 글 중심 표. 강조 열에는 위아래 선 사이에 옅은 배경을 깔고, 열 이름만 강조색으로 표시한다. | matrix | 개념 비교, 구성 | 테마를 바꿔 쓰는 조각 |
| [`table-feature-check`](../pieces/table-feature-check/index.html) | 기능 × 제품·요금제 체크 비교표 | 제품·요금제 3~5개의 기능별 지원 여부와 한도를 비교한다. 체크가 있는 원은 지원, 반만 채운 원은 일부 지원, 짧은 가로선은 미지원을 뜻한다. 추천 열은 가는 테두리로 구분하고 맨 위에 지원 항목 수를 크게 표시한다. | options | 개념 비교 | 테마를 바꿔 쓰는 조각 |
| [`table-glossary`](../pieces/table-glossary/index.html) | 용어 대조표 | 용어가 쌓이는 순서를 줄기로 잇고 원어, 뜻, 측정 예를 같은 줄에 놓음 | matrix | 개념 비교 | 테마를 바꿔 쓰는 조각 |
| [`table-pricing-plans`](../pieces/table-pricing-plans/index.html) | 요금제 × 값·한도·포함 기능 표 | 요금제 3-4개를 열로 놓고 머리에 이름·값·값 기준·한 줄 소개, 아래에 한도(수치·글)와 포함 기능(체크·줄표)을 줄로 놓은 요금제 표. 칠한 띠 없이 가는 줄과 여백으로 줄을 나누고, 권하는 요금제 열 하나만 추천 꼬리표부터 마지막 줄까지 흰 면 상자로 띄워 그 요금제 값 칸 하나에만 강조색을 넣어 면 안 숫자로 키움 | options | 개념 비교, 비교 | 테마를 바꿔 쓰는 조각 |
| [`table-spec-sheet`](../pieces/table-spec-sheet/index.html) | 제품 사양표 | 고른 제품 열을 흰 면으로 띄우고 항목마다 가는 막대로 제품 값을 대조함 | matrix | 개념 비교 | 테마를 바꿔 쓰는 조각 |
| [`three-trees-scope`](../pieces/three-trees-scope/index.html) | 세 나무 범위 | 가지가 많은 나무부터 외줄기까지 세 범위를 비교하고 알맞은 교정 대상을 강조함 | options | 개념 비교, 비교 | 덱 인포그래픽 |
| [`venn-concept`](../pieces/venn-concept/index.html) | 개념 2-3개 겹침 | 양이 없는 개념 2-3개를 같은 크기 타원으로 겹쳐 놓고, 모두 겹친 가운데 칸만 강조 면으로 칠해 그 안에 핵심 낱말을 크게 넣는 개념 벤. 원 하나 칸에는 개념 이름과 풀이, 둘만 겹친 칸에는 그 겹침의 이름. 판이 넓으면 가로로 늘린 타원으로 판을 채움 | blocks | 개념 비교 | 테마를 바꿔 쓰는 조각 |
| [`wardley-map`](../pieces/wardley-map/index.html) | 가치 사슬 × 진화 단계 | 세로는 고객에게 보이는 정도, 가로는 진화 단계(발생 → 맞춤 제작 → 제품 → 범용)인 와들리 지도. 구성 요소는 점, 의존은 옅은 선이고, 옮겨 갈 구성 요소 하나를 지금 자리에서 옮겨 갈 단계까지 굵은 화살 면으로 칠해 면 안에 이름·지금 단계, 화살 끝에 옮겨 갈 단계 이름을 넣음 | links | 개념 비교, 연결 | 테마를 바꿔 쓰는 조각 |

<a id="single-number"></a>

## 단일 수치 · Single number (17)

| 조각 | 이름 | 한 줄 | 데이터 꼴 | 질문 | 갈래 |
|---|---|---|---|---|---|
| [`base-progress-bar`](../pieces/base-progress-bar/index.html) | 진행 막대 | 전체 목표 길이 가운데 완료한 비율만큼을 채운 가로 막대 | - | 단일 수치 | 초기 조각 |
| [`block-cover-number`](../pieces/block-cover-number/index.html) | 결론 문장과 누계 추이를 붙인 표지 숫자 | 결론 문장 아래 연간 실적 숫자를 세우고 옆에 월별 누계 선과 기준선을 축과 함께 붙인다. | single | 단일 수치, 추이 | 블록 포스터 |
| [`block-kpi-fill`](../pieces/block-kpi-fill/index.html) | 목표선이 있는 진행 막대와 미달 지표 달성률 숫자 | 지표마다 달성률을 목표 100% 점선이 있는 진행 막대와 실적·목표 열로 보이고, 가장 덜 찬 지표의 달성률을 왼쪽 단 숫자로 세운다. | category-value | 단일 수치, 편차 | 블록 포스터 |
| [`block-target-fill`](../pieces/block-target-fill/index.html) | 달성률 숫자와 목표선이 있는 분기 진행 막대 | 달성률 숫자와 근거 줄을 위에 두고 아래 전체 폭 막대에 기간별 실적을 채워 쌓은 뒤 남은 양을 점선 칸, 목표를 세로선으로 표시한다. | single | 단일 수치, 편차 | 블록 포스터 |
| [`document-pile-scale`](../pieces/document-pile-scale/index.html) | 문서 더미 규모 | 가상 문서를 부채처럼 펼치고 앞표지 하단에 전체 분량을 표시함 | single | 단일 수치 | 덱 인포그래픽 |
| [`evidence-capture-highlight`](../pieces/evidence-capture-highlight/index.html) | 원문 캡처 위 강조 상자와 확대 판 | 왼쪽에 원문 쪽(캡처 이미지, 없으면 조각이 그린 가상 논문·문서·도구 화면 모양)을 두고 근거가 적힌 자리에 강조 상자 1개를 침. 원문 쪽은 흰 종이에 가는 잉크 글줄, 근거 자리는 남색 테 상자. 상자 위·아래 끝에서 가는 남색 선 두 줄이 오른쪽 확대 카드(흰 면 상자, 확대한 표 줄)의 근거 줄로 이어지고, 그 줄에 이름과 숫자 면(강조색은 이 면 하나) 하나. 카드 옆에 읽는 법 한 줄 | single | 단일 수치 | 테마를 바꿔 쓰는 조각 |
| [`gauge-arc-target`](../pieces/gauge-arc-target/index.html) | 반원 호 채움 + 목표 눈금 | 가는 반원 트랙에 값까지 찬 호만 조금 두꺼운 강조 선으로 긋고, 값에서 목표까지 남은 틈은 점선 호, 목표 자리에는 호를 가로지르는 눈금과 목표값을 둔 바늘 없는 게이지. 값은 호 안쪽 가운데에 크게, 위에 이름과 목표까지 남은 차이 | single | 단일 수치, 편차 | 테마를 바꿔 쓰는 조각 |
| [`kpi-card-hero`](../pieces/kpi-card-hero/index.html) | 큰 숫자 카드 | 그림 칸 전체를 강조 면 카드로 깔고 마지막 기간 값을 면을 채우는 숫자로, 숫자 끝에 전기 대비 칩, 아래에 같은 면 안의 기간 막대 추이 띠를 붙인 KPI 카드 | single | 단일 수치, 추이 | 테마를 바꿔 쓰는 조각 |
| [`kpi-strip-status`](../pieces/kpi-strip-status/index.html) | 지표 띠, 증감·추이·목표 미달 표시 | 지표 3-6칸을 가로(또는 세로)로 늘어놓고 칸마다 이름, 큰 값과 단위, 증감 칩과 비교 기준 1줄, 마지막 점을 진하게 찍은 작은 추이, 목표 미달 붉은 점을 넣은 뒤 지정한 1칸만 강조 면으로 칠하는 지표 띠. 낮은 칸은 글 왼쪽·추이 오른쪽, 높은 칸은 글 위·추이 아래 | single | 단일 수치, 추이 | 테마를 바꿔 쓰는 조각 |
| [`number-with-proof-chips`](../pieces/number-with-proof-chips/index.html) | 숫자 한 장 | 상자별 온도 칩과 입고 기준을 충족한 상자 수를 함께 표시함 | single | 단일 수치 | 덱 인포그래픽 |
| [`oss-echarts-gauge`](../pieces/oss-echarts-gauge/index.html) | 게이지 | 반원 눈금 위 바늘과 진행 호로 한 값이 범위 안 어디쯤인지 보이는 기본 게이지 | - | 단일 수치 | 초기 조각 |
| [`raw-table-row-flag`](../pieces/raw-table-row-flag/index.html) | 원본 행 데이터 표에서 한 줄을 강조하고 받침에 이름과 숫자를 붙임 | 열 이름과 값을 원본 그대로(고정폭 글꼴, 숫자 열 오른쪽 정렬, 빈 값은 NULL) 6-10줄 깔고 그중 한 줄만 가는 강조 줄기로 칠함. 줄기는 표 오른쪽 끝에서 한 몸인 받침으로 이어져 「이 한 줄이 주문 1건」 같은 이름과 큰 숫자를 담고, 왜 이 줄인지 한 줄은 받침 안(안 들어가면 바로 아래). 표 위에 표 이름과 전체 대비 보인 행·열 수 | table | 단일 수치, 구성 | 테마를 바꿔 쓰는 조각 |
| [`spark-table-metrics`](../pieces/spark-table-metrics/index.html) | 지표 여럿 × 기간 표 | 지표별 추세와 목표선을 한 줄씩 비교하고 강조 지표의 마지막 값에만 색을 채운 표 | - | 단일 수치, 추이 | 테마를 바꿔 쓰는 조각 |
| [`table-base-numeric`](../pieces/table-base-numeric/index.html) | 이름 × 숫자 열 표 | 숫자 열 2~6개는 열마다 자릿수를 맞춰 오른쪽에 정렬하고, 행은 가는 선과 여백으로 구분한다. 강조 행에는 흰 바탕과 가는 테를 두르고, 강조 칸의 숫자를 크게 표시한다. | - | 단일 수치, 비교 | 테마를 바꿔 쓰는 조각 |
| [`table-quote-invoice`](../pieces/table-quote-invoice/index.html) | 견적 내역 | 품목 · 수량 · 단가 · 금액 명세와 공급가액 · 부가세 · 총액 정산, 총액까지 이어 쌓는 누적 캡슐 | 품목 명세 · 정산 줄과 총액까지 이어 쌓는 누적 금액 캡슐 | 단일 수치, 구성, 품목별 금액과 세금을 합친 최종 견적은 얼마인가? | 테마를 바꿔 쓰는 조각 |
| [`table-scorecard-rag`](../pieces/table-scorecard-rag/index.html) | 영역 × 지표 성적표 | 영역별로 묶은 지표마다 한 줄에 실적·목표·달성률 막대·상태(색 + 모양 + 글)·추이 선을 놓고, 목표에서 가장 먼 한 줄을 키워 실적·목표 칸을 강조 면 하나로 합친 운영 성적표 | category-value | 단일 수치, 추이 | 테마를 바꿔 쓰는 조각 |
| [`unit-pictograph-one-in-n`](../pieces/unit-pictograph-one-in-n/index.html) | 「10명 중 3명」 사람 아이콘 줄 | 직원 표본에서 매일 이용하는 사람만 칠하고 마지막 사람 위에 인원 수를 붙인다. | single | 단일 수치, 구성 | 낱개 표식 |

<a id="examples"></a>

## 예시 · Examples (15)

| 예시 | 종류 | 루트 | 테마 | 이름 | 한 줄 |
|---|---|---|---|---|---|
| [`dashboard-finance-budget`](../examples/dashboard-finance-budget/index.html) | dashboard | [`dashboard`](routes.md#dashboard) | `mono` | 제조사 재무팀 월 예산 집행 대시보드 | 가상 자동차 부품 제조사 재무팀의 11월 비용 예산 통제 화면. 머리에 결론 제목, 갱신 시각·원장 마감·예산 버전·통화 단위, 드롭다운 필터 6개를 두고, 당월·누계·연간 숫자 줄(실적·예산·차이·집행률), 월별 실적 채움과 예산 윤곽과 12월 전망 빗금 막대 아래 같은 x축 차이 막대, 계정별 누계 차이 다리 그림, 비용센터 7곳의 당월·누계·연간 실무 표를 흑백으로 놓음. 예산 초과는 검정 채움과 +, 예산 이내는 회색과 −. ?theme=blue 면 당월 실적 막대 1곳만 블루. |
| [`dashboard-marketing-channels`](../examples/dashboard-marketing-channels/index.html) | dashboard | [`dashboard`](routes.md#dashboard) | `mono` | 구독 앱 마케팅팀 월간 유입·전환 대시보드 | 가상 구독 앱 마케팅팀의 2026년 11월 채널 성과 화면. 머리에 결론 제목, 기준 기간·데이터 기준·갱신 시각·귀속 기준, 드롭다운 필터 6개를 두고, 광고비에서 설치·가입·체험·유료 구독·CAC까지 단계 순 숫자 줄(예산·목표·전월·작년 대비), 전체와 채널 5개의 월 CAC 작은 그림 여러 개(한 축척, 목표 점선, 작년 눈금), 광고비 몫 대 유료 고객 몫 기울기 그림, 채널별 광고비·유입·전환·CAC 실무 표를 흑백으로 놓음. 목표 초과와 몫 손실은 검정·▲, 나머지는 회색. ?theme=blue 면 숏폼 광고 선 1곳만 블루. |
| [`dashboard-ops-scorecard`](../examples/dashboard-ops-scorecard/index.html) | dashboard | [`dashboard`](routes.md#dashboard) | `fintech` | 물류 운영 주간 성적표 대시보드 | 가상 물류회사 물류운영팀이 매주 보는 흑백 성적표. 머리에 기준 기간·갱신 시각과 드롭다운 필터 6개, OTIF·OT·IF·출고·실패·리드타임 지표 줄, 4주 일별 출고와 OTIF 목표 대비 차이, 운송사별 OTIF, 노선별 실적·목표·차이 표, 실패 사유를 한 화면에 둠. 그림은 조각 대신 파일 안 SVG로 그림. |
| [`dashboard-people-hr`](../examples/dashboard-people-hr/index.html) | dashboard | [`dashboard`](routes.md#dashboard) | `mono` | 인사팀 분기 인력 현황 대시보드 | 가상 IT 회사 인사팀이 분기마다 보는 흑백 인력 화면. 머리에 결론 제목, 기준 기간·인원 기준·갱신 시각과 드롭다운 필터 6개를 두고, 연환산 이직률·퇴사·1-3년차 퇴사·입사·재직·채용 소요일 지표 줄, 24개월 월별 입사(위)·퇴사(아래) 막대와 같은 x축의 분기 연환산 이직률·목표 점선, 근속 구간별 퇴사 비중 막대와 재직 비중 눈금, 팀 10곳의 인원 변동·이직률 목표 대비 차이·퇴사 근속 표, 팀별 입사 채움 막대와 채용 계획 윤곽을 한 화면에 놓음. 목표 초과와 계획 미달은 검정 채움과 ▲▼. ?theme=blue 면 이직률 지표 칸 1곳만 블루. 그림은 조각 대신 파일 안 SVG. |
| [`dashboard-sales-pipeline`](../examples/dashboard-sales-pipeline/index.html) | dashboard | [`dashboard`](routes.md#dashboard) | `mono` | B2B 소프트웨어 영업팀 분기 대시보드 | 가상 B2B 소프트웨어 회사 영업본부의 4분기 파이프라인 리뷰 화면, 12월 14일 기준. 머리에 결론 제목, CRM 기준 시각·갱신·남은 일수와 드롭다운 필터 6개를 두고, 분기 목표 대비 계약 완료 채움·확정 예상 빗금·가능 윤곽·목표 눈금 막대와 커버리지·계약 건수·성사율·영업 주기 숫자 줄, 영업팀 5곳의 목표·완료·확정·예측·차이 실무 표(칸 안 같은 막대), 단계별 전환율 대 지난 4개 분기 평균 눈금, 주별 계약 완료와 남은 3주 마감 예정 막대와 목표까지 필요한 주당 금액 점선, 12월 마감 예정 기회 14건 표(연기 횟수·단계 체류일)를 흑백으로 놓음. 미달은 검정 채움·굵은 글씨·▼. ?theme=blue 면 예측 차이 숫자 1곳만 블루. |
| [`dashboard-support-queue`](../examples/dashboard-support-queue/index.html) | dashboard | [`dashboard`](routes.md#dashboard) | `mono` | 고객지원 일일 대기열과 처리량 대시보드 | 가상 구독 서비스 회사 고객지원팀이 하루 마감에 보는 흑백 대기열 화면. 머리에 결론 제목, 기준 시간·갱신 시각·비교일과 드롭다운 필터 6개, 미결·접수·처리·첫 응답 대기·첫 응답 전 대기·시간당 처리 지표 줄을 두고, 시간대별 접수·처리 막대 아래 같은 x축으로 시간대 끝 미결 막대와 전주 같은 요일 선, 첫 응답 대기 시간 분포(중앙값·P90 기준선, 전주 선), 상담원 12명의 시간당 처리 실적·목표·차이 표, 문의 분류·접수 경로별 이월·접수·처리·미결 표와 미결 경과 시간 막대를 한 화면에 놓음. 미결이 늘어난 시간대와 목표 미달은 검정 채움과 ▼. ?theme=blue 면 미결이 늘어난 시간대 막대만 블루. 그림은 조각 대신 파일 안 SVG. |
| [`dashboard-support-sla`](../examples/dashboard-support-sla/index.html) | dashboard | [`dashboard`](routes.md#dashboard) | `mono` | 쇼핑몰 고객센터 주간 SLA 대시보드 | 가상 쇼핑몰 고객센터의 한 주 SLA를 보는 흑백 실무 화면. 결론 제목, 기준·갱신 시각, 드롭다운 필터 6개, 첫 응답·해결 준수율과 목표·차이·위반 건 숫자 줄 아래 12주 준수율 추이와 목표선, 접수 요일별 첫 응답 위반, 등급·채널별 준수율 점 그림, 초과 시간 긴 순 위반 건 표를 둠. |
| [`deck-analysis`](../examples/deck-analysis/index.html) | deck | [`analysis`](routes.md#analysis) | `news` | 분석 보고서 덱: 배달 앱 첫 주문 고객의 재주문 이탈 원인 | 가상 배달 앱의 9월 첫 주문 고객 48,000명을 발견, 분포, 관계, 원인, 묶음 비교, 방법 주석 6장으로 따라가 첫 주문 지연과 배차 대기가 재주문 이탈을 가른다는 결론을 근거와 함께 보이는 보도 그래픽 톤 덱. |
| [`deck-exec-report`](../examples/deck-exec-report/index.html) | deck | [`exec-report`](routes.md#exec-report) | `fintech` | 임원 실적 보고 덱: 가상 구독 서비스 2026년 3분기 | 가상 구독 서비스의 3분기 실적을 표지, 핵심 지표, 매출, 구독자, 목표 대비, 해지 원인, 결정 요청 7장으로 이은 임원 보고 덱. 모든 장이 같은 판(결론 제목, 지표·단위 부제, 왼쪽 조각 1개, 오른쪽 근거 글, 각주와 쪽 표기)이고 숫자는 데이터 블록 한 곳에서 계산해 장끼리 맞춤. |
| [`deck-how-it-works`](../examples/deck-how-it-works/index.html) | deck | - | - | 구조와 과정 설명 덱: 도서관 예약 대출 서비스 | 가상 도서관의 예약 대출 서비스를 흐름, 구조, 요청 순서, 담당 넘김, 방식 비교, 도입 일정 순서로 7장에 풀어 처음 듣는 사람이 장마다 한 가지씩 이해하게 한 덱. |
| [`deck-keynote`](../examples/deck-keynote/index.html) | deck | [`keynote`](routes.md#keynote) | `d-block` | 연례 행사 기조 발표 덱: 온라인 교육 회사의 한 해 | 가상 교육 회사 솔길배움의 연례 행사 기조 발표 7장. 흰 바탕에 노랑·파랑·검정 블록 포스터 조각을 장마다 왼쪽 끝까지 닿는 큰 판으로 세우고, 수료생 표지, 목표 대비, 완주율 전후, 상승 요인, 코치 과정 몫, 과제 제출 전후, 분야별 완주율 순서로 결론 한 줄씩 말하는 덱. |
| [`deck-lecture`](../examples/deck-lecture/index.html) | deck | [`lecture`](routes.md#lecture) | `news` | 강의 덱: AI 에이전트가 일을 나눠 처리하는 방식 | 처음 배우는 직장인을 위한 한 회차 강의 덱. 가상 쇼핑몰 고객 메일 180건 사례 하나로 질문, 에이전트 구조, 나누고 모으는 과정, 혼자와 나눔 비교, 한 갈래 따라가기, 나눌지 정하는 질문 순서를 7장에 풂. |
| [`deck-pitch`](../examples/deck-pitch/index.html) | deck | [`pitch`](routes.md#pitch) | `glow` | 사업 소개 덱: 물류 최적화 스타트업 시리즈 A | 가상 물류 최적화 스타트업 루트폴드의 투자자용 소개 7장. 표지, 한 숫자, 시장, 작동 방식, 성장 추이, 일정, 요청 순서로 장마다 조각 하나가 주인공이고 같은 제목·각주·쪽 자리를 지키는 발광 다크 덱. |
| [`deck-project`](../examples/deck-project/index.html) | deck | [`project`](routes.md#project) | `fintech` | 프로젝트 중간 보고 덱: 사내 통합 데이터 플랫폼 1단계 | 가상 핀테크 회사의 통합 데이터 플랫폼 1단계 15주차 중간 보고를 요약, 범위, 일정, 담당 넘김, 진척, 위험, 결정 요청 7장으로 풀어 늦은 과제 하나에서 대안 승인 요청까지 한 줄로 잇는 덱. 판 1벌(왼쪽 그림 판, 오른쪽 근거 3줄)에 장마다 조각 1개가 주인공이고, 모든 수치는 데이터 블록 한 곳에서 계산해 장끼리 맞춤. |
| [`deck-proposal`](../examples/deck-proposal/index.html) | deck | [`proposal`](routes.md#proposal) | `fintech` | 제안 덱: 유통사 문의 응대 자동화 | 가상 컨설팅사가 가상 생활용품 유통사에 배송 조회와 주문 변경 문의를 자동 응답으로 넘기자고 제안하는 7장 덱. 표지, 문제, 전후 비교, 작동 방식, 일정, 근거 사례, 결정 요청 순서로 장마다 그림 1개와 결론 1줄을 둠. |
