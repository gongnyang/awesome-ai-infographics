# 하려는 말로 고르기 · Decision table

색인에서 `scripts/build-docs.mjs`로 만든 문서다. 손으로 고치지 않는다.

한 장이 하려는 말을 먼저 정하고, 그 말에 맞는 장 유형을 고른 뒤 조합이나 조각을 정한다. 조합이 맞으면 조합 파일을 본보기로 쓰고, 맞지 않으면 대안 조각을 하나 골라 배치에 넣는다. 그림 1개만 필요하면 아래 2절의 질문과 데이터 꼴 표를 쓴다.

## 1. 하려는 말 → 장 유형 → 조합·조각

| 하려는 말(장 유형) | 쓰는 루트와 순서 | 조합 | 대안 조각 |
|---|---|---|---|
| [표지: 덱의 결론 한 문장](#slide-cover) `cover` | exec-report 1, keynote 1, pitch 1, proposal 1 | [`cover-statement-figure`](recipes.md#cover-statement-figure) | [`block-cover-number`](../pieces/block-cover-number/index.html) [`kpi-card-hero`](../pieces/kpi-card-hero/index.html) [`number-with-proof-chips`](../pieces/number-with-proof-chips/index.html) [`raw-table-row-flag`](../pieces/raw-table-row-flag/index.html) [`definition-box`](../pieces/definition-box/index.html) [`base-progress-bar`](../pieces/base-progress-bar/index.html) |
| [오늘의 질문 장면](#slide-question) `question` | lecture 1 | [`question-scene`](recipes.md#question-scene) | [`compare-two-conditions-score`](../pieces/compare-two-conditions-score/index.html) [`photo-pair-verdict`](../pieces/photo-pair-verdict/index.html) [`source-vs-rendered-pair`](../pieces/source-vs-rendered-pair/index.html) [`same-input-three-runs`](../pieces/same-input-three-runs/index.html) [`scale-contrast-small-vs-large`](../pieces/scale-contrast-small-vs-large/index.html) [`base-bcg-matrix`](../pieces/base-bcg-matrix/index.html) |
| [한 숫자와 근거](#slide-one-number) `one-number` | exec-report 3, keynote 3, pitch 3 | [`one-number-proof`](recipes.md#one-number-proof)<br>[`oss-member-return`](recipes.md#oss-member-return) | [`kpi-strip-status`](../pieces/kpi-strip-status/index.html) [`number-with-proof-chips`](../pieces/number-with-proof-chips/index.html) [`block-cover-number`](../pieces/block-cover-number/index.html) [`unit-pictograph-one-in-n`](../pieces/unit-pictograph-one-in-n/index.html) [`raw-table-row-flag`](../pieces/raw-table-row-flag/index.html) [`oss-plot-waffle`](../pieces/oss-plot-waffle/index.html) [`kpi-card-hero`](../pieces/kpi-card-hero/index.html) |
| [지표 띠와 추이](#slide-kpi-trend) `kpi-trend` | chart-report 1, exec-report 4 | [`oss-bookings-proof`](recipes.md#oss-bookings-proof)<br>[`oss-monthly-visits`](recipes.md#oss-monthly-visits)<br>[`kpi-then-trend`](recipes.md#kpi-then-trend)<br>[`kpi-strip-main-trend`](recipes.md#kpi-strip-main-trend) | [`kpi-card-hero`](../pieces/kpi-card-hero/index.html) [`kpi-strip-status`](../pieces/kpi-strip-status/index.html) [`spark-table-metrics`](../pieces/spark-table-metrics/index.html) [`sparkline-strip`](../pieces/sparkline-strip/index.html) [`table-period-summary`](../pieces/table-period-summary/index.html) [`oss-echarts-line`](../pieces/oss-echarts-line/index.html) [`base-progress-bar`](../pieces/base-progress-bar/index.html) |
| [지표 띠](#slide-kpi-row) `kpi-row` | dashboard 1 | [`kpi-strip-main-trend`](recipes.md#kpi-strip-main-trend)<br>[`oss-bookings-proof`](recipes.md#oss-bookings-proof) | [`kpi-strip-status`](../pieces/kpi-strip-status/index.html) [`spark-table-metrics`](../pieces/spark-table-metrics/index.html) [`block-cover-number`](../pieces/block-cover-number/index.html) [`gauge-arc-target`](../pieces/gauge-arc-target/index.html) [`oss-echarts-gauge`](../pieces/oss-echarts-gauge/index.html) [`block-target-fill`](../pieces/block-target-fill/index.html) |
| [목표 대비](#slide-target-gap) `target-gap` | exec-report 5 | [`target-gap-with-laggards`](recipes.md#target-gap-with-laggards)<br>[`gap-to-target`](recipes.md#gap-to-target) | [`radial-bar-goals`](../pieces/radial-bar-goals/index.html) [`block-target-fill`](../pieces/block-target-fill/index.html) [`gauge-arc-target`](../pieces/gauge-arc-target/index.html) [`unit-tally-target`](../pieces/unit-tally-target/index.html) [`table-scorecard-rag`](../pieces/table-scorecard-rag/index.html) [`oss-echarts-gauge`](../pieces/oss-echarts-gauge/index.html) |
| [원인: 어디서 새는지](#slide-cause) `cause` | analysis 5, exec-report 6 | [`cause-bridge-then-rank`](recipes.md#cause-bridge-then-rank)<br>[`where-it-leaks`](recipes.md#where-it-leaks)<br>[`oss-visit-conversion`](recipes.md#oss-visit-conversion) | [`block-bridge-steps`](../pieces/block-bridge-steps/index.html) [`block-funnel-slabs`](../pieces/block-funnel-slabs/index.html) [`unit-people-funnel`](../pieces/unit-people-funnel/index.html) [`waterfall-bridge`](../pieces/waterfall-bridge/index.html) [`fishbone-causes`](../pieces/fishbone-causes/index.html) [`oss-echarts-funnel`](../pieces/oss-echarts-funnel/index.html) |
| [발견 한 가지](#slide-finding) `finding` | analysis 2, chart-report 6 | [`finding-number-evidence`](recipes.md#finding-number-evidence)<br>[`oss-member-return`](recipes.md#oss-member-return)<br>[`rank-and-why`](recipes.md#rank-and-why)<br>[`where-it-leaks`](recipes.md#where-it-leaks) | [`bar-progress-to-target`](../pieces/bar-progress-to-target/index.html) [`bar-ranked-top-n`](../pieces/bar-ranked-top-n/index.html) [`bar-reference-average`](../pieces/bar-reference-average/index.html) [`bar-overlap-prior-period`](../pieces/bar-overlap-prior-period/index.html) [`block-rank-podium`](../pieces/block-rank-podium/index.html) [`oss-echarts-bar-horizontal`](../pieces/oss-echarts-bar-horizontal/index.html) [`oss-echarts-bar`](../pieces/oss-echarts-bar/index.html) |
| [분포](#slide-distribution) `distribution` | analysis 3, chart-report 3 | [`distribution-with-threshold`](recipes.md#distribution-with-threshold)<br>[`oss-service-time`](recipes.md#oss-service-time) | [`box-plot-groups`](../pieces/box-plot-groups/index.html) [`ecdf-cumulative`](../pieces/ecdf-cumulative/index.html) [`histogram-threshold-tail`](../pieces/histogram-threshold-tail/index.html) [`unit-dot-histogram`](../pieces/unit-dot-histogram/index.html) [`violin-groups`](../pieces/violin-groups/index.html) [`base-frequency-polygon`](../pieces/base-frequency-polygon/index.html) [`oss-plot-box`](../pieces/oss-plot-box/index.html) [`oss-plot-histogram`](../pieces/oss-plot-histogram/index.html) |
| [관계](#slide-relation) `relation` | analysis 4, chart-report 4 | [`oss-outreach-response`](recipes.md#oss-outreach-response)<br>[`relation-scatter-outliers`](recipes.md#relation-scatter-outliers) | [`anscombe-same-stats`](../pieces/anscombe-same-stats/index.html) [`bubble-three-measures`](../pieces/bubble-three-measures/index.html) [`connected-scatter-path`](../pieces/connected-scatter-path/index.html) [`embedding-space-map`](../pieces/embedding-space-map/index.html) [`hexbin-density`](../pieces/hexbin-density/index.html) [`base-quadrant-scatter`](../pieces/base-quadrant-scatter/index.html) [`oss-plot-regression`](../pieces/oss-plot-regression/index.html) |
| [묶음 비교](#slide-segment-compare) `segment-compare` | analysis 6 | [`oss-outreach-response`](recipes.md#oss-outreach-response)<br>[`segment-compare-multiples`](recipes.md#segment-compare-multiples)<br>[`rank-and-why`](recipes.md#rank-and-why) | [`block-rank-podium`](../pieces/block-rank-podium/index.html) [`bar-grouped-series`](../pieces/bar-grouped-series/index.html) [`radar-two-profiles`](../pieces/radar-two-profiles/index.html) [`oss-chartist-bar`](../pieces/oss-chartist-bar/index.html) [`oss-chartjs-radar`](../pieces/oss-chartjs-radar/index.html) [`unit-waffle-multiples`](../pieces/unit-waffle-multiples/index.html) |
| [문제 제기](#slide-problem) `problem` | proposal 3 | [`problem-number-then-leak`](recipes.md#problem-number-then-leak) | [`block-period-shift`](../pieces/block-period-shift/index.html) [`gauge-arc-target`](../pieces/gauge-arc-target/index.html) [`balance-scale-equal`](../pieces/balance-scale-equal/index.html) [`document-pile-scale`](../pieces/document-pile-scale/index.html) [`oss-plot-arrow`](../pieces/oss-plot-arrow/index.html) [`scale-contrast-small-vs-large`](../pieces/scale-contrast-small-vs-large/index.html) |
| [전후 비교](#slide-before-after) `before-after` | keynote 4, proposal 4 | [`before-after-process`](recipes.md#before-after-process)<br>[`before-after-two-up`](recipes.md#before-after-two-up) | [`block-before-after-halves`](../pieces/block-before-after-halves/index.html) [`illustrated-price-stack`](../pieces/illustrated-price-stack/index.html) [`oss-plot-arrow`](../pieces/oss-plot-arrow/index.html) [`balance-scale-equal`](../pieces/balance-scale-equal/index.html) [`bar-overlap-prior-period`](../pieces/bar-overlap-prior-period/index.html) [`before-after-split`](../pieces/before-after-split/index.html) |
| [대안 비교](#slide-compare) `compare` | lecture 5 | [`scale-compare-units`](recipes.md#scale-compare-units)<br>[`before-after-two-up`](recipes.md#before-after-two-up)<br>[`decide-with-matrix`](recipes.md#decide-with-matrix)<br>[`decide-two-options`](recipes.md#decide-two-options) | [`block-two-option-verdict`](../pieces/block-two-option-verdict/index.html) [`compare-numbers-board`](../pieces/compare-numbers-board/index.html) [`compare-two-conditions-score`](../pieces/compare-two-conditions-score/index.html) [`compare-pros-cons`](../pieces/compare-pros-cons/index.html) [`same-input-three-runs`](../pieces/same-input-three-runs/index.html) [`oss-mermaid-quadrant`](../pieces/oss-mermaid-quadrant/index.html) |
| [작동 방식](#slide-how-it-works) `how-it-works` | pitch 5, proposal 5, technical-guide 2 | [`how-it-works`](recipes.md#how-it-works)<br>[`structure-then-sequence`](recipes.md#structure-then-sequence)<br>[`oss-order-record`](recipes.md#oss-order-record) | [`etl-pipeline-stages`](../pieces/etl-pipeline-stages/index.html) [`flow-steps-loop`](../pieces/flow-steps-loop/index.html) [`gate-pipeline-stages`](../pieces/gate-pipeline-stages/index.html) [`object-pipeline-fail-step`](../pieces/object-pipeline-fail-step/index.html) [`process-steps-linear`](../pieces/process-steps-linear/index.html) [`oss-dagre-flow`](../pieces/oss-dagre-flow/index.html) [`oss-mermaid-sequence`](../pieces/oss-mermaid-sequence/index.html) |
| [과정](#slide-process) `process` | lecture 4, technical-guide 4 | [`process-with-gate`](recipes.md#process-with-gate)<br>[`how-it-works`](recipes.md#how-it-works)<br>[`oss-release-plan`](recipes.md#oss-release-plan) | [`etl-pipeline-stages`](../pieces/etl-pipeline-stages/index.html) [`flow-steps-loop`](../pieces/flow-steps-loop/index.html) [`gate-pipeline-stages`](../pieces/gate-pipeline-stages/index.html) [`object-pipeline-fail-step`](../pieces/object-pipeline-fail-step/index.html) [`process-steps-linear`](../pieces/process-steps-linear/index.html) [`oss-dagre-flow`](../pieces/oss-dagre-flow/index.html) [`oss-mermaid-flowchart`](../pieces/oss-mermaid-flowchart/index.html) |
| [개념 정의와 부분 구조](#slide-concept-structure) `concept-structure` | lecture 3, technical-guide 1 | [`concept-structure-parts`](recipes.md#concept-structure-parts)<br>[`oss-order-record`](recipes.md#oss-order-record)<br>[`structure-then-sequence`](recipes.md#structure-then-sequence) | [`nest-concentric-scope`](../pieces/nest-concentric-scope/index.html) [`unit-org-people`](../pieces/unit-org-people/index.html) [`folder-tree-indent`](../pieces/folder-tree-indent/index.html) [`venn-concept`](../pieces/venn-concept/index.html) [`anatomy-split-pieces`](../pieces/anatomy-split-pieces/index.html) [`oss-d3-pack`](../pieces/oss-d3-pack/index.html) [`oss-mermaid-er`](../pieces/oss-mermaid-er/index.html) |
| [사례 1건 따라가기](#slide-example-walk) `example-walk` | lecture 6 | [`example-walk-one-case`](recipes.md#example-walk-one-case)<br>[`oss-reading-week`](recipes.md#oss-reading-week) | [`document-stations-five`](../pieces/document-stations-five/index.html) [`waveform-to-document`](../pieces/waveform-to-document/index.html) [`journey-map`](../pieces/journey-map/index.html) [`oss-mermaid-journey`](../pieces/oss-mermaid-journey/index.html) [`agent-tool-loop-spiral`](../pieces/agent-tool-loop-spiral/index.html) [`approval-pin-curve`](../pieces/approval-pin-curve/index.html) |
| [정리 구조도](#slide-recap-structure) `recap-structure` | lecture 7 | [`recap-structure-map`](recipes.md#recap-structure-map) | [`folder-tree-indent`](../pieces/folder-tree-indent/index.html) [`mindmap-branches`](../pieces/mindmap-branches/index.html) [`oss-mermaid-mindmap`](../pieces/oss-mermaid-mindmap/index.html) [`tree-dendrogram`](../pieces/tree-dendrogram/index.html) [`unit-org-people`](../pieces/unit-org-people/index.html) [`architecture-components`](../pieces/architecture-components/index.html) |
| [일정](#slide-plan) `plan` | pitch 7, project 3, proposal 6, technical-guide 3 | [`ask-number-plan`](recipes.md#ask-number-plan)<br>[`schedule-and-status`](recipes.md#schedule-and-status)<br>[`oss-release-plan`](recipes.md#oss-release-plan) | [`timeline-intervals`](../pieces/timeline-intervals/index.html) [`block-agenda-steps`](../pieces/block-agenda-steps/index.html) [`gantt-today-progress`](../pieces/gantt-today-progress/index.html) [`oss-mermaid-gantt`](../pieces/oss-mermaid-gantt/index.html) [`rising-path-agenda`](../pieces/rising-path-agenda/index.html) [`table-gantt-grid`](../pieces/table-gantt-grid/index.html) [`block-phase-timeline`](../pieces/block-phase-timeline/index.html) |
| [담당 넘김](#slide-handoff) `handoff` | project 4, technical-guide 5 | [`handoff-lanes-owner`](recipes.md#handoff-lanes-owner)<br>[`oss-order-record`](recipes.md#oss-order-record)<br>[`oss-release-plan`](recipes.md#oss-release-plan)<br>[`handoff-bottleneck`](recipes.md#handoff-bottleneck) | [`oss-mermaid-sequence`](../pieces/oss-mermaid-sequence/index.html) [`sequence-multi-party`](../pieces/sequence-multi-party/index.html) [`kanban-board`](../pieces/kanban-board/index.html) [`retrieval-two-lanes-merge`](../pieces/retrieval-two-lanes-merge/index.html) [`unit-checklist-progress`](../pieces/unit-checklist-progress/index.html) [`agent-tool-loop-spiral`](../pieces/agent-tool-loop-spiral/index.html) [`oss-mermaid-flowchart`](../pieces/oss-mermaid-flowchart/index.html) |
| [진척 현황](#slide-status) `status` | project 5 | [`status-progress-risk`](recipes.md#status-progress-risk)<br>[`schedule-and-status`](recipes.md#schedule-and-status) | [`gantt-today-progress`](../pieces/gantt-today-progress/index.html) [`block-progress-cover`](../pieces/block-progress-cover/index.html) [`level-stair-you-are-here`](../pieces/level-stair-you-are-here/index.html) [`unit-checklist-progress`](../pieces/unit-checklist-progress/index.html) [`kanban-board`](../pieces/kanban-board/index.html) [`oss-mermaid-gantt`](../pieces/oss-mermaid-gantt/index.html) |
| [위험](#slide-risk) `risk` | project 6 | [`status-progress-risk`](recipes.md#status-progress-risk) | [`attention-heatmap`](../pieces/attention-heatmap/index.html) [`heatmap-category-matrix`](../pieces/heatmap-category-matrix/index.html) [`unit-matrix-dots`](../pieces/unit-matrix-dots/index.html) [`permission-barrier-lanes`](../pieces/permission-barrier-lanes/index.html) [`block-quadrant-areas`](../pieces/block-quadrant-areas/index.html) [`oss-mermaid-quadrant`](../pieces/oss-mermaid-quadrant/index.html) |
| [범위 구조](#slide-scope-structure) `scope-structure` | project 2 | [`scope-structure-tree`](recipes.md#scope-structure-tree)<br>[`structure-then-sequence`](recipes.md#structure-then-sequence) | [`unit-org-people`](../pieces/unit-org-people/index.html) [`folder-tree-indent`](../pieces/folder-tree-indent/index.html) [`oss-echarts-treemap`](../pieces/oss-echarts-treemap/index.html) [`tree-dendrogram`](../pieces/tree-dendrogram/index.html) [`nest-concentric-scope`](../pieces/nest-concentric-scope/index.html) [`oss-d3-tree-radial`](../pieces/oss-d3-tree-radial/index.html) |
| [시장 규모](#slide-market) `market` | pitch 4 | [`market-size-nested`](recipes.md#market-size-nested) | [`marimekko-two-ratios`](../pieces/marimekko-two-ratios/index.html) [`block-mosaic-two-ratios`](../pieces/block-mosaic-two-ratios/index.html) [`block-treemap-slabs`](../pieces/block-treemap-slabs/index.html) [`circle-packing`](../pieces/circle-packing/index.html) [`oss-echarts-treemap`](../pieces/oss-echarts-treemap/index.html) [`sunburst-levels`](../pieces/sunburst-levels/index.html) |
| [성장 추이](#slide-traction) `traction` | pitch 6 | [`oss-activity-calendar`](recipes.md#oss-activity-calendar)<br>[`traction-growth-proof`](recipes.md#traction-growth-proof) | [`bar-columns-period`](../pieces/bar-columns-period/index.html) [`bar-stacked-periods`](../pieces/bar-stacked-periods/index.html) [`line-short-points`](../pieces/line-short-points/index.html) [`line-step-change`](../pieces/line-step-change/index.html) [`loss-curve-epochs`](../pieces/loss-curve-epochs/index.html) [`base-line-step`](../pieces/base-line-step/index.html) |
| [근거·사례](#slide-proof) `proof` | proposal 7 | [`oss-bookings-proof`](recipes.md#oss-bookings-proof) | [`bar-overlap-prior-period`](../pieces/bar-overlap-prior-period/index.html) [`block-before-after-halves`](../pieces/block-before-after-halves/index.html) [`bar-progress-to-target`](../pieces/bar-progress-to-target/index.html) [`bar-reference-average`](../pieces/bar-reference-average/index.html) [`bar-columns-period`](../pieces/bar-columns-period/index.html) [`oss-plot-arrow`](../pieces/oss-plot-arrow/index.html) |
| [결정 요청](#slide-decide) `decide` | exec-report 7, project 7, proposal 8 | [`decide-two-options`](recipes.md#decide-two-options)<br>[`decide-with-matrix`](recipes.md#decide-with-matrix) | [`block-two-option-verdict`](../pieces/block-two-option-verdict/index.html) [`compare-pros-cons`](../pieces/compare-pros-cons/index.html) [`compare-numbers-board`](../pieces/compare-numbers-board/index.html) [`block-quadrant-areas`](../pieces/block-quadrant-areas/index.html) [`branch-rails-diverge`](../pieces/branch-rails-diverge/index.html) [`base-bcg-matrix`](../pieces/base-bcg-matrix/index.html) |
| [요청](#slide-ask) `ask` | pitch 8 | [`ask-number-plan`](recipes.md#ask-number-plan) | [`pie-few-parts`](../pieces/pie-few-parts/index.html) [`block-share-carveout`](../pieces/block-share-carveout/index.html) [`block-split-two`](../pieces/block-split-two/index.html) [`block-cover-number`](../pieces/block-cover-number/index.html) [`kpi-card-hero`](../pieces/kpi-card-hero/index.html) [`oss-chartist-pie`](../pieces/oss-chartist-pie/index.html) |
| [주 추이](#slide-main-trend) `main-trend` | dashboard 2 | [`kpi-strip-main-trend`](recipes.md#kpi-strip-main-trend)<br>[`oss-activity-calendar`](recipes.md#oss-activity-calendar)<br>[`oss-monthly-visits`](recipes.md#oss-monthly-visits)<br>[`oss-reading-week`](recipes.md#oss-reading-week)<br>[`kpi-then-trend`](recipes.md#kpi-then-trend) | [`line-short-points`](../pieces/line-short-points/index.html) [`line-step-change`](../pieces/line-step-change/index.html) [`loss-curve-epochs`](../pieces/loss-curve-epochs/index.html) [`bar-columns-period`](../pieces/bar-columns-period/index.html) [`surplus-deficit-fill`](../pieces/surplus-deficit-fill/index.html) [`base-line-step`](../pieces/base-line-step/index.html) |
| [구성 분해](#slide-breakdown) `breakdown` | chart-report 2, dashboard 3 | [`oss-bookings-proof`](recipes.md#oss-bookings-proof)<br>[`oss-monthly-visits`](recipes.md#oss-monthly-visits)<br>[`flow-of-volume`](recipes.md#flow-of-volume)<br>[`breakdown-share-then-shift`](recipes.md#breakdown-share-then-shift) | [`oss-echarts-donut`](../pieces/oss-echarts-donut/index.html) [`composition-shift-two`](../pieces/composition-shift-two/index.html) [`base-semi-donut`](../pieces/base-semi-donut/index.html) [`block-treemap-slabs`](../pieces/block-treemap-slabs/index.html) [`donut-one-slice`](../pieces/donut-one-slice/index.html) [`oss-echarts-bar-stacked`](../pieces/oss-echarts-bar-stacked/index.html) [`oss-chartjs-doughnut`](../pieces/oss-chartjs-doughnut/index.html) |
| [흐름](#slide-flow) `flow` | chart-report 5, dashboard 4 | [`oss-visit-conversion`](recipes.md#oss-visit-conversion)<br>[`flow-of-volume`](recipes.md#flow-of-volume) | [`chord-exchange`](../pieces/chord-exchange/index.html) [`oss-echarts-sankey`](../pieces/oss-echarts-sankey/index.html) [`oss-d3-chord`](../pieces/oss-d3-chord/index.html) [`sankey-two-column-shift`](../pieces/sankey-two-column-shift/index.html) [`unit-people-funnel`](../pieces/unit-people-funnel/index.html) [`container-agent-tools`](../pieces/container-agent-tools/index.html) [`unit-tokens-routing`](../pieces/unit-tokens-routing/index.html) [`funnel-stage-bars`](../pieces/funnel-stage-bars/index.html) |
| [상세 표](#slide-detail-table) `detail-table` | dashboard 5 | [`detail-table-with-sparks`](recipes.md#detail-table-with-sparks) | [`spark-table-metrics`](../pieces/spark-table-metrics/index.html) [`compare-numbers-board`](../pieces/compare-numbers-board/index.html) [`heatmap-category-matrix`](../pieces/heatmap-category-matrix/index.html) [`bar-grouped-series`](../pieces/bar-grouped-series/index.html) [`compare-weighted-scores`](../pieces/compare-weighted-scores/index.html) [`oss-plot-cell`](../pieces/oss-plot-cell/index.html) |
| [방법 주석](#slide-method-note) `method-note` | analysis 7 | [`finding-number-evidence`](recipes.md#finding-number-evidence)<br>[`oss-service-time`](recipes.md#oss-service-time) | [`ecdf-cumulative`](../pieces/ecdf-cumulative/index.html) [`tile-grid-repeat-trials`](../pieces/tile-grid-repeat-trials/index.html) [`block-arrow-steps`](../pieces/block-arrow-steps/index.html) [`flow-steps-loop`](../pieces/flow-steps-loop/index.html) [`mermaid-diagram-adapter`](../pieces/mermaid-diagram-adapter/index.html) [`oss-dagre-flow`](../pieces/oss-dagre-flow/index.html) |
| [큰 문장과 근거](#slide-big-statement-proof) `big-statement-proof` | keynote 6 | [`big-statement-proof`](recipes.md#big-statement-proof)<br>[`oss-member-return`](recipes.md#oss-member-return)<br>[`one-number-proof`](recipes.md#one-number-proof) | [`kpi-strip-status`](../pieces/kpi-strip-status/index.html) [`number-with-proof-chips`](../pieces/number-with-proof-chips/index.html) [`scale-contrast-small-vs-large`](../pieces/scale-contrast-small-vs-large/index.html) [`block-cover-number`](../pieces/block-cover-number/index.html) [`document-pile-scale`](../pieces/document-pile-scale/index.html) [`base-progress-bar`](../pieces/base-progress-bar/index.html) |
| [목차: 덱 지도와 지금 위치, 오늘 답할 질문](#slide-agenda) `agenda` | lecture 2, project 1, proposal 2 | - | [`rising-path-agenda`](../pieces/rising-path-agenda/index.html) [`level-stair-you-are-here`](../pieces/level-stair-you-are-here/index.html) [`journey-map`](../pieces/journey-map/index.html) [`document-stations-five`](../pieces/document-stations-five/index.html) [`token-autoregressive-stair`](../pieces/token-autoregressive-stair/index.html) [`base-agenda`](../pieces/base-agenda/index.html) |
| [요약: 결론 한 문장과 근거 몇 줄](#slide-summary) `summary` | analysis 1, exec-report 2 | [`oss-member-return`](recipes.md#oss-member-return) | [`kpi-strip-status`](../pieces/kpi-strip-status/index.html) [`block-cover-number`](../pieces/block-cover-number/index.html) [`evidence-capture-highlight`](../pieces/evidence-capture-highlight/index.html) [`gauge-arc-target`](../pieces/gauge-arc-target/index.html) [`number-with-proof-chips`](../pieces/number-with-proof-chips/index.html) [`oss-plot-arrow`](../pieces/oss-plot-arrow/index.html) |
| [마무리: 맺음 요청 한 문장과 다음 단계](#slide-closing) `closing` | keynote 7 | - | [`roadmap-quarter-lanes`](../pieces/roadmap-quarter-lanes/index.html) [`timeline-intervals`](../pieces/timeline-intervals/index.html) [`block-cover-number`](../pieces/block-cover-number/index.html) [`kpi-card-hero`](../pieces/kpi-card-hero/index.html) [`gantt-today-progress`](../pieces/gantt-today-progress/index.html) [`base-progress-bar`](../pieces/base-progress-bar/index.html) |
| [인용: 현장 한 마디와 받치는 숫자](#slide-quote) `quote` | keynote 5 | - | [`unit-pictograph-one-in-n`](../pieces/unit-pictograph-one-in-n/index.html) [`unit-dots-people-share`](../pieces/unit-dots-people-share/index.html) [`unit-parliament-seats`](../pieces/unit-parliament-seats/index.html) [`block-cover-number`](../pieces/block-cover-number/index.html) [`evidence-capture-highlight`](../pieces/evidence-capture-highlight/index.html) [`oss-plot-waffle`](../pieces/oss-plot-waffle/index.html) |
| [한 문장: 큰 문장 하나와 근거 띠](#slide-statement) `statement` | keynote 2, pitch 2 | - | [`kpi-strip-status`](../pieces/kpi-strip-status/index.html) [`number-with-proof-chips`](../pieces/number-with-proof-chips/index.html) [`scale-contrast-small-vs-large`](../pieces/scale-contrast-small-vs-large/index.html) [`block-cover-number`](../pieces/block-cover-number/index.html) [`document-pile-scale`](../pieces/document-pile-scale/index.html) [`base-progress-bar`](../pieces/base-progress-bar/index.html) |

<a id="slide-cover"></a>

### cover: 표지: 덱의 결론 한 문장

| 조합 | 하는 말 | 배치 | 칸마다 조각 |
|---|---|---|---|
| [`cover-statement-figure`](recipes.md#cover-statement-figure) | 이 덱이 말하려는 것은 이 한 문장이고, 그 근거 현상은 이것임. | [`statement-beside-figure`](layouts.md#statement-beside-figure) | figure: [`bar-columns-period`](../pieces/bar-columns-period/index.html) |

| 대안 조각 | 이름 | 데이터 꼴 | 질문 | 고를 때 |
|---|---|---|---|---|
| [`block-cover-number`](../pieces/block-cover-number/index.html) | 결론 문장과 누계 추이를 붙인 표지 숫자 | single | 단일 수치, 추이 | 덱 표지나 장 구분에서 한 실적을 결론으로 세우고 그 근거 추이까지 한 면에 보일 때 |
| [`kpi-card-hero`](../pieces/kpi-card-hero/index.html) | 큰 숫자 카드 | single | 단일 수치, 추이 | 지표 하나의 이번 기간 값이 결론이고 직전 기간 대비 증감과 한 해 흐름을 한눈에 붙여 보여 줄 때 |
| [`number-with-proof-chips`](../pieces/number-with-proof-chips/index.html) | 숫자 한 장 | single | 단일 수치 | 기준을 통과한 개수를 개별 측정값과 대조할 때 |
| [`raw-table-row-flag`](../pieces/raw-table-row-flag/index.html) | 원본 행 데이터 표에서 한 줄을 강조하고 받침에 이름과 숫자를 붙임 | table | 단일 수치, 구성 | 강의의 데이터 읽기 장·단위 정의 장, 분석 보고 덱의 원자료 장. 가공 전 표를 그대로 보이면서 한 줄이 무엇인지(주문 1건, 이상값 1건, 취소 1건) 짚을 때 |
| [`definition-box`](../pieces/definition-box/index.html) | 번호 달린 용어 정의 상자, 용어 칸 강조 | single | 개념 비교, 과정·구조 | 학술·개념 장에서 「정의 2-1 ~」, 「~란」처럼 용어 하나를 못 박을 때. 덱에서는 처음 나오는 용어를 한 판으로 풀 때 |
| [`base-progress-bar`](../pieces/base-progress-bar/index.html) | 진행 막대 | - | 단일 수치 | 끝점이 정해진 작업 하나의 완료 비율을 알릴 때 |

<a id="slide-question"></a>

### question: 오늘의 질문 장면

| 조합 | 하는 말 | 배치 | 칸마다 조각 |
|---|---|---|---|
| [`question-scene`](recipes.md#question-scene) | 같은 입력인데 결과가 이렇게 갈림. 오늘은 그 이유를 묻는 시간임. | [`question-band-pair`](layouts.md#question-band-pair) | hero: [`tile-grid-repeat-trials`](../pieces/tile-grid-repeat-trials/index.html)<br>side: [`unit-dot-histogram`](../pieces/unit-dot-histogram/index.html) |

| 대안 조각 | 이름 | 데이터 꼴 | 질문 | 고를 때 |
|---|---|---|---|---|
| [`compare-two-conditions-score`](../pieces/compare-two-conditions-score/index.html) | 대비판 | two-points | 개념 비교, 비교 | 동일한 평가 기준에서 조건에 따른 성공 건수를 비교할 때 |
| [`photo-pair-verdict`](../pieces/photo-pair-verdict/index.html) | 겹쳐 보기 | two-points | 개념 비교 | 육안으로 드러나는 물성이나 결함을 대조할 때 |
| [`source-vs-rendered-pair`](../pieces/source-vs-rendered-pair/index.html) | 원문과 보이는 화면 | two-points | 개념 비교 | 마크다운 기호에 따라 문서에서 달라지는 모양을 설명할 때 |
| [`same-input-three-runs`](../pieces/same-input-three-runs/index.html) | 같은 입력 세 번 | options | 개념 비교, 편차 | 같은 조건으로 반복 실행한 두 방식의 결과를 비교할 때 |
| [`scale-contrast-small-vs-large`](../pieces/scale-contrast-small-vs-large/index.html) | 규모 대비 | two-points | 비교, 단일 수치 | 개별 기록의 내용과 전체 보관 규모를 함께 볼 때 |
| [`base-bcg-matrix`](../pieces/base-bcg-matrix/index.html) | BCG 매트릭스 | - | 개념 비교 | 시장 성장이 빠른 사업과 경쟁 지위가 강한 사업을 구분할 때 |

<a id="slide-one-number"></a>

### one-number: 한 숫자와 근거

| 조합 | 하는 말 | 배치 | 칸마다 조각 |
|---|---|---|---|
| [`one-number-proof`](recipes.md#one-number-proof) | 이 숫자 하나가 핵심이고, 근거는 이 비교임. | [`big-number-with-proof`](layouts.md#big-number-with-proof) | number: [`waffle-percent`](../pieces/waffle-percent/index.html)<br>proof: [`bar-single-accent`](../pieces/bar-single-accent/index.html) |
| [`oss-member-return`](recipes.md#oss-member-return) | 가입자 10명 중 6명이 다음 달에 다시 방문한다 | [`big-number-with-proof`](layouts.md#big-number-with-proof) | number: [`unit-pictograph-one-in-n`](../pieces/unit-pictograph-one-in-n/index.html)<br>proof: [`oss-echarts-bar`](../pieces/oss-echarts-bar/index.html) |

| 대안 조각 | 이름 | 데이터 꼴 | 질문 | 고를 때 |
|---|---|---|---|---|
| [`kpi-strip-status`](../pieces/kpi-strip-status/index.html) | 지표 띠, 증감·추이·목표 미달 표시 | single | 단일 수치, 추이 | 대시보드 맨 위 지표 띠(1240x110)나 옆 세로 띠(200x560)에서 지표 3-6개의 값, 전 기간 대비, 흐름, 목표 미달을 한 번에 보일 때 |
| [`number-with-proof-chips`](../pieces/number-with-proof-chips/index.html) | 숫자 한 장 | single | 단일 수치 | 기준을 통과한 개수를 개별 측정값과 대조할 때 |
| [`block-cover-number`](../pieces/block-cover-number/index.html) | 결론 문장과 누계 추이를 붙인 표지 숫자 | single | 단일 수치, 추이 | 덱 표지나 장 구분에서 한 실적을 결론으로 세우고 그 근거 추이까지 한 면에 보일 때 |
| [`unit-pictograph-one-in-n`](../pieces/unit-pictograph-one-in-n/index.html) | 「10명 중 3명」 사람 아이콘 줄 | single | 단일 수치, 구성 | 표본에서 특정 행동을 하는 사람의 빈도를 말할 때 |
| [`raw-table-row-flag`](../pieces/raw-table-row-flag/index.html) | 원본 행 데이터 표에서 한 줄을 강조하고 받침에 이름과 숫자를 붙임 | table | 단일 수치, 구성 | 강의의 데이터 읽기 장·단위 정의 장, 분석 보고 덱의 원자료 장. 가공 전 표를 그대로 보이면서 한 줄이 무엇인지(주문 1건, 이상값 1건, 취소 1건) 짚을 때 |
| [`oss-plot-waffle`](../pieces/oss-plot-waffle/index.html) | 칸 세기 와플 막대 | - | 비교 | 건수처럼 셀 수 있는 양을 몇 개 범주로 비교할 때 |
| [`kpi-card-hero`](../pieces/kpi-card-hero/index.html) | 큰 숫자 카드 | single | 단일 수치, 추이 | 지표 하나의 이번 기간 값이 결론이고 직전 기간 대비 증감과 한 해 흐름을 한눈에 붙여 보여 줄 때 |

<a id="slide-kpi-trend"></a>

### kpi-trend: 지표 띠와 추이

| 조합 | 하는 말 | 배치 | 칸마다 조각 |
|---|---|---|---|
| [`oss-bookings-proof`](recipes.md#oss-bookings-proof) | 6월 수주액 50억 원 중 30억 원은 갱신 계약이다 | [`big-number-with-proof`](layouts.md#big-number-with-proof) | number: [`kpi-card-hero`](../pieces/kpi-card-hero/index.html)<br>proof: [`oss-echarts-bar-horizontal`](../pieces/oss-echarts-bar-horizontal/index.html) |
| [`oss-monthly-visits`](recipes.md#oss-monthly-visits) | 6월 방문자는 1만 명이고 절반은 검색으로 들어온다 | [`hero-left-stack-right`](layouts.md#hero-left-stack-right) | hero: [`oss-echarts-line`](../pieces/oss-echarts-line/index.html)<br>note: [`oss-echarts-donut`](../pieces/oss-echarts-donut/index.html)<br>support: [`oss-echarts-bar-horizontal`](../pieces/oss-echarts-bar-horizontal/index.html) |
| [`kpi-then-trend`](recipes.md#kpi-then-trend) | 지금 지표는 이 수준이고, 이 사건 뒤로 이렇게 움직임. | [`kpi-row-hero-below`](layouts.md#kpi-row-hero-below) | kpi-band: [`kpi-tiles-countup`](../pieces/kpi-tiles-countup/index.html)<br>hero: [`line-annotated-event`](../pieces/line-annotated-event/index.html) |
| [`kpi-strip-main-trend`](recipes.md#kpi-strip-main-trend) | 이번 달 지표는 이렇고, 대표 지표는 올해 내내 작년보다 위에 있으며, 이번 달 값은 이렇게 나뉨. | [`dash-kpi-main-side`](layouts.md#dash-kpi-main-side) | hero: [`line-yoy-overlay`](../pieces/line-yoy-overlay/index.html)<br>side-1: [`lollipop-many-categories`](../pieces/lollipop-many-categories/index.html)<br>side-2: [`segmented-share-bar`](../pieces/segmented-share-bar/index.html) |

| 대안 조각 | 이름 | 데이터 꼴 | 질문 | 고를 때 |
|---|---|---|---|---|
| [`kpi-card-hero`](../pieces/kpi-card-hero/index.html) | 큰 숫자 카드 | single | 단일 수치, 추이 | 지표 하나의 이번 기간 값이 결론이고 직전 기간 대비 증감과 한 해 흐름을 한눈에 붙여 보여 줄 때 |
| [`kpi-strip-status`](../pieces/kpi-strip-status/index.html) | 지표 띠, 증감·추이·목표 미달 표시 | single | 단일 수치, 추이 | 대시보드 맨 위 지표 띠(1240x110)나 옆 세로 띠(200x560)에서 지표 3-6개의 값, 전 기간 대비, 흐름, 목표 미달을 한 번에 보일 때 |
| [`spark-table-metrics`](../pieces/spark-table-metrics/index.html) | 지표 여럿 × 기간 표 | - | 단일 수치, 추이 | 지표 4-10개의 기간 흐름을 한 표로 보이면서 목표를 벗어난 지표 하나가 결론일 때 |
| [`sparkline-strip`](../pieces/sparkline-strip/index.html) | 표·KPI 옆 띠 선 | time-series | 추이 | 표나 KPI 옆에서 흐름의 모양과 마지막 값만 짧게 보일 때. 칸 역할 strip |
| [`table-period-summary`](../pieces/table-period-summary/index.html) | 지표 × 기간 실적 요약 표 | time-series | 추이, 단일 수치 | 실적 지표 4-12개를 여러 기간에 걸쳐 한 표로 보이면서 이번 기간 한 지표가 결론일 때. IR·경영 보고의 한 숫자(요약) 장 |
| [`oss-echarts-line`](../pieces/oss-echarts-line/index.html) | 선 | - | 추이 | 한 지표가 시간에 따라 어떻게 바뀌는지 보일 때 |
| [`base-progress-bar`](../pieces/base-progress-bar/index.html) | 진행 막대 | - | 단일 수치 | 끝점이 정해진 작업 하나의 완료 비율을 알릴 때 |

<a id="slide-kpi-row"></a>

### kpi-row: 지표 띠

| 조합 | 하는 말 | 배치 | 칸마다 조각 |
|---|---|---|---|
| [`kpi-strip-main-trend`](recipes.md#kpi-strip-main-trend) | 이번 달 지표는 이렇고, 대표 지표는 올해 내내 작년보다 위에 있으며, 이번 달 값은 이렇게 나뉨. | [`dash-kpi-main-side`](layouts.md#dash-kpi-main-side) | hero: [`line-yoy-overlay`](../pieces/line-yoy-overlay/index.html)<br>side-1: [`lollipop-many-categories`](../pieces/lollipop-many-categories/index.html)<br>side-2: [`segmented-share-bar`](../pieces/segmented-share-bar/index.html) |
| [`oss-bookings-proof`](recipes.md#oss-bookings-proof) | 6월 수주액 50억 원 중 30억 원은 갱신 계약이다 | [`big-number-with-proof`](layouts.md#big-number-with-proof) | number: [`kpi-card-hero`](../pieces/kpi-card-hero/index.html)<br>proof: [`oss-echarts-bar-horizontal`](../pieces/oss-echarts-bar-horizontal/index.html) |

| 대안 조각 | 이름 | 데이터 꼴 | 질문 | 고를 때 |
|---|---|---|---|---|
| [`kpi-strip-status`](../pieces/kpi-strip-status/index.html) | 지표 띠, 증감·추이·목표 미달 표시 | single | 단일 수치, 추이 | 대시보드 맨 위 지표 띠(1240x110)나 옆 세로 띠(200x560)에서 지표 3-6개의 값, 전 기간 대비, 흐름, 목표 미달을 한 번에 보일 때 |
| [`spark-table-metrics`](../pieces/spark-table-metrics/index.html) | 지표 여럿 × 기간 표 | - | 단일 수치, 추이 | 지표 4-10개의 기간 흐름을 한 표로 보이면서 목표를 벗어난 지표 하나가 결론일 때 |
| [`block-cover-number`](../pieces/block-cover-number/index.html) | 결론 문장과 누계 추이를 붙인 표지 숫자 | single | 단일 수치, 추이 | 덱 표지나 장 구분에서 한 실적을 결론으로 세우고 그 근거 추이까지 한 면에 보일 때 |
| [`gauge-arc-target`](../pieces/gauge-arc-target/index.html) | 반원 호 채움 + 목표 눈금 | single | 단일 수치, 편차 | 값 하나가 목표에 얼마나 다가갔는지, 특히 목표 바로 앞에서 멈췄다는 것이 결론일 때 |
| [`oss-echarts-gauge`](../pieces/oss-echarts-gauge/index.html) | 게이지 | - | 단일 수치 | 한 지표가 목표 범위 어디쯤인지 보일 때 |
| [`block-target-fill`](../pieces/block-target-fill/index.html) | 달성률 숫자와 목표선이 있는 분기 진행 막대 | single | 단일 수치, 편차 | 값 하나가 목표에 얼마나 다가섰는지, 어느 기간에 얼마씩 쌓였고 얼마가 남았는지를 한 면에 보일 때 |

<a id="slide-target-gap"></a>

### target-gap: 목표 대비

| 조합 | 하는 말 | 배치 | 칸마다 조각 |
|---|---|---|---|
| [`target-gap-with-laggards`](recipes.md#target-gap-with-laggards) | 전체는 목표에 이만큼 못 미쳤고, 모자란 몫은 대부분 이 항목들에서 나옴. | [`dash-two-by-two-lead`](layouts.md#dash-two-by-two-lead) | hero: [`bar-progress-to-target`](../pieces/bar-progress-to-target/index.html)<br>side-1: [`gauge-arc-target`](../pieces/gauge-arc-target/index.html)<br>side-2: [`segmented-share-bar`](../pieces/segmented-share-bar/index.html) |
| [`gap-to-target`](recipes.md#gap-to-target) | 목표까지 이만큼 남았고, 어디서 벌어졌는지 보임. | [`hero-top-three-below`](layouts.md#hero-top-three-below) | hero: [`bullet-target-progress`](../pieces/bullet-target-progress/index.html)<br>support-1: [`dumbbell-gap`](../pieces/dumbbell-gap/index.html)<br>support-2: [`histogram-median`](../pieces/histogram-median/index.html) |

| 대안 조각 | 이름 | 데이터 꼴 | 질문 | 고를 때 |
|---|---|---|---|---|
| [`radial-bar-goals`](../pieces/radial-bar-goals/index.html) | 목표 3-6개 달성 고리 | category-value | 편차, 단일 수치 | 목표 3-6개의 달성률을 키노트 한 장에 요약하고 가장 덜 찬 하나가 결론일 때 |
| [`block-target-fill`](../pieces/block-target-fill/index.html) | 달성률 숫자와 목표선이 있는 분기 진행 막대 | single | 단일 수치, 편차 | 값 하나가 목표에 얼마나 다가섰는지, 어느 기간에 얼마씩 쌓였고 얼마가 남았는지를 한 면에 보일 때 |
| [`gauge-arc-target`](../pieces/gauge-arc-target/index.html) | 반원 호 채움 + 목표 눈금 | single | 단일 수치, 편차 | 값 하나가 목표에 얼마나 다가갔는지, 특히 목표 바로 앞에서 멈췄다는 것이 결론일 때 |
| [`unit-tally-target`](../pieces/unit-tally-target/index.html) | 목표 칸 빈 고리 위 채운 점 | category-value | 편차 | 팀마다 완료한 일과 남은 과제 수를 함께 읽을 때 |
| [`table-scorecard-rag`](../pieces/table-scorecard-rag/index.html) | 영역 × 지표 성적표 | category-value | 단일 수치, 추이 | 운영·사업 지표 5-14개를 영역별로 묶어 실적·목표·상태를 한 표로 보이고, 목표에서 가장 먼 지표 하나가 결론일 때. 대시보드 성적표 칸, 덱 표 1장 |
| [`oss-echarts-gauge`](../pieces/oss-echarts-gauge/index.html) | 게이지 | - | 단일 수치 | 한 지표가 목표 범위 어디쯤인지 보일 때 |

<a id="slide-cause"></a>

### cause: 원인: 어디서 새는지

| 조합 | 하는 말 | 배치 | 칸마다 조각 |
|---|---|---|---|
| [`cause-bridge-then-rank`](recipes.md#cause-bridge-then-rank) | 값이 이렇게 바뀌었고, 가장 큰 원인은 이것이며 그 안에서는 이 항목이 첫째임. | [`two-compare`](layouts.md#two-compare) | side-a: [`waterfall-bridge`](../pieces/waterfall-bridge/index.html)<br>side-b: [`pareto-cumulative`](../pieces/pareto-cumulative/index.html) |
| [`where-it-leaks`](recipes.md#where-it-leaks) | 이 단계에서 가장 많이 빠짐. | [`note-left-hero-right`](layouts.md#note-left-hero-right) | hero: [`funnel-stage-drop`](../pieces/funnel-stage-drop/index.html) |
| [`oss-visit-conversion`](recipes.md#oss-visit-conversion) | 방문자 100명 중 80명이 안내를 열고 32명이 신청한다 | [`two-compare`](layouts.md#two-compare) | side-a: [`oss-echarts-sankey`](../pieces/oss-echarts-sankey/index.html)<br>side-b: [`oss-echarts-funnel`](../pieces/oss-echarts-funnel/index.html) |

| 대안 조각 | 이름 | 데이터 꼴 | 질문 | 고를 때 |
|---|---|---|---|---|
| [`block-bridge-steps`](../pieces/block-bridge-steps/index.html) | 가로 브리지와 최대 요인 숫자 | category-value | 편차, 단일 수치 | 시작과 끝 사이를 2~4개 요인으로 나눠 가장 큰 요인을 짚을 때 |
| [`block-funnel-slabs`](../pieces/block-funnel-slabs/index.html) | 단계별 막대와 전환율 위에 최대 이탈률을 붙인 깔때기 면 | steps | 흐름, 비교 | 3~5단계 전환에서 어느 구간에서 가장 많이 빠지는지를 결론으로 세우고 단계별 전환율까지 한 면에 보일 때 |
| [`unit-people-funnel`](../pieces/unit-people-funnel/index.html) | 단계마다 줄어드는 사람 줄 | steps | 흐름 | 지원·가입·구매처럼 사람이 단계마다 빠지는 흐름에서 가장 크게 빠진 단계를 짚을 때 |
| [`waterfall-bridge`](../pieces/waterfall-bridge/index.html) | 끝값 강조 폭포 차트 | - | 구성, 편차 | 한 값이 무엇 때문에 얼마나 늘고 줄어 지금 값이 됐는지 항목별로 쪼개 말할 때 |
| [`fishbone-causes`](../pieces/fishbone-causes/index.html) | 결과 머리 + 원인 가지 | tree | 과정·구조, 위계 | 한 결과(지연·불량·이탈)의 원인을 범주 3-6개로 나눠 건수를 셌고, 어느 원인 가지가 가장 굵은지가 결론일 때 |
| [`oss-echarts-funnel`](../pieces/oss-echarts-funnel/index.html) | 깔때기 | - | 과정·구조, 비교 | 단계를 지나며 양이 얼마나 줄어드는지 보일 때 |

<a id="slide-finding"></a>

### finding: 발견 한 가지

| 조합 | 하는 말 | 배치 | 칸마다 조각 |
|---|---|---|---|
| [`finding-number-evidence`](recipes.md#finding-number-evidence) | 이번에 찾은 것은 이것 하나이고, 우연이 아님은 이 반복으로 보이며, 이렇게 셌음. | [`big-number-with-proof`](layouts.md#big-number-with-proof) | number: [`unit-pictograph-one-in-n`](../pieces/unit-pictograph-one-in-n/index.html)<br>proof: [`bar-grouped-series`](../pieces/bar-grouped-series/index.html) |
| [`oss-member-return`](recipes.md#oss-member-return) | 가입자 10명 중 6명이 다음 달에 다시 방문한다 | [`big-number-with-proof`](layouts.md#big-number-with-proof) | number: [`unit-pictograph-one-in-n`](../pieces/unit-pictograph-one-in-n/index.html)<br>proof: [`oss-echarts-bar`](../pieces/oss-echarts-bar/index.html) |
| [`rank-and-why`](recipes.md#rank-and-why) | 순위가 이렇게 뒤집혔고, 이유는 이 세 가지임. | [`hero-left-note-right`](layouts.md#hero-left-note-right) | hero: [`bump-rank-change`](../pieces/bump-rank-change/index.html) |
| [`where-it-leaks`](recipes.md#where-it-leaks) | 이 단계에서 가장 많이 빠짐. | [`note-left-hero-right`](layouts.md#note-left-hero-right) | hero: [`funnel-stage-drop`](../pieces/funnel-stage-drop/index.html) |

| 대안 조각 | 이름 | 데이터 꼴 | 질문 | 고를 때 |
|---|---|---|---|---|
| [`bar-progress-to-target`](../pieces/bar-progress-to-target/index.html) | 100% 목표선까지 달성률 막대 | category-value | 편차, 비교 | 같은 단위 %로 여러 항목이 한 목표에 얼마나 닿았는지 보이고 가장 못 미친 한 곳과 그 모자람이 결론일 때 |
| [`bar-ranked-top-n`](../pieces/bar-ranked-top-n/index.html) | 상위 n개 순위 가로 막대, 1등 강조 | category-value | 순위, 비교 | 지점·상품·담당자 5-10곳의 순위에서 1등(또는 한 곳)이 결론일 때. 대시보드 400-700px 칸에 끼워도 이름·값이 빠지지 않음 |
| [`bar-reference-average`](../pieces/bar-reference-average/index.html) | 평균선 위아래로 갈린 막대 | category-value | 편차, 비교 | 기준이 데이터에서 나온 평균·중앙값이고 그 기준에서 가장 크게 처진 한 항목이 결론일 때 |
| [`bar-overlap-prior-period`](../pieces/bar-overlap-prior-period/index.html) | 전기 윤곽 위에 겹친 이번 기 막대 | two-points | 비교, 편차 | 같은 범주를 두 기간으로 보는데 이번 기가 주인공이고 전기를 넘어선 한 항목이 결론일 때 |
| [`block-rank-podium`](../pieces/block-rank-podium/index.html) | 1위 숫자와 순위 가로 막대, 평균 기준선 | category-value | 순위, 비교 | 3~6개 항목에서 1위가 무엇이고 2위·평균과 얼마나 벌어졌는지가 결론일 때 |
| [`oss-echarts-bar-horizontal`](../pieces/oss-echarts-bar-horizontal/index.html) | 가로 막대 | - | 비교, 순위 | 범주 이름이 길거나 순위를 보일 때 |
| [`oss-echarts-bar`](../pieces/oss-echarts-bar/index.html) | 세로 막대 | - | 비교 | 범주 수가 적고 값의 크기를 나란히 견줄 때 |

<a id="slide-distribution"></a>

### distribution: 분포

| 조합 | 하는 말 | 배치 | 칸마다 조각 |
|---|---|---|---|
| [`distribution-with-threshold`](recipes.md#distribution-with-threshold) | 대부분은 기준 안에 들지만 기준을 넘는 꼬리가 이만큼 있고, 그 꼬리는 이것으로 이뤄져 이렇게 자라는 중임. | [`dash-two-by-two-lead`](layouts.md#dash-two-by-two-lead) | hero: [`histogram-threshold-tail`](../pieces/histogram-threshold-tail/index.html)<br>side-1: [`ecdf-cumulative`](../pieces/ecdf-cumulative/index.html)<br>side-2: [`segmented-share-bar`](../pieces/segmented-share-bar/index.html)<br>side-3: [`sparkline-strip`](../pieces/sparkline-strip/index.html) |
| [`oss-service-time`](recipes.md#oss-service-time) | 정밀 점검은 일반 점검보다 소요 시간의 편차가 크다 | [`two-compare`](layouts.md#two-compare) | side-a: [`oss-plot-histogram`](../pieces/oss-plot-histogram/index.html)<br>side-b: [`oss-plot-box`](../pieces/oss-plot-box/index.html) |

| 대안 조각 | 이름 | 데이터 꼴 | 질문 | 고를 때 |
|---|---|---|---|---|
| [`box-plot-groups`](../pieces/box-plot-groups/index.html) | 그룹별 상자 | sample | 분포, 비교 | 같은 단위로 잰 그룹 3-10개의 퍼짐을 비교하고 한 그룹만 퍼짐이 크거나 치우친 것이 결론일 때 |
| [`ecdf-cumulative`](../pieces/ecdf-cumulative/index.html) | 누적 몫 곡선 | sample | 분포 | 소요 시간·크기 같은 값의 분포에서 기준 몫(90%, 95%)이 어디서 채워지는지가 결론일 때. 서비스 수준 약속, 조치 기한, 응답 시간 백분위 |
| [`histogram-threshold-tail`](../pieces/histogram-threshold-tail/index.html) | 기준선 넘은 꼬리 구간 강조 | sample | 분포, 편차 | 분포에서 기준(약속 기한, 한도, 합격선)을 넘긴 꼬리의 몫이 결론일 때 |
| [`unit-dot-histogram`](../pieces/unit-dot-histogram/index.html) | 점 쌓은 히스토그램 | sample | 분포 | 표본 30-300건의 값이 어디에 몰리는지와 기준을 넘긴 꼬리를 같이 보일 때 |
| [`violin-groups`](../pieces/violin-groups/index.html) | 그룹별 밀도 모양 | sample | 분포 | 같은 척도로 잰 그룹 2-6개의 분포 모양을 견주고, 한 그룹만 봉우리가 둘로 갈리거나 모양이 다르다는 것이 결론일 때 |
| [`base-frequency-polygon`](../pieces/base-frequency-polygon/index.html) | 도수분포다각형 | - | 분포 | 연속 자료의 구간별 빈도와 분포 모양을 읽을 때 |
| [`oss-plot-box`](../pieces/oss-plot-box/index.html) | 가로 상자 수염 그림 | - | 분포, 비교 | 여러 묶음의 중앙값과 퍼짐을 한 번에 비교할 때 |
| [`oss-plot-histogram`](../pieces/oss-plot-histogram/index.html) | 구간 나눔 히스토그램 | - | 분포 | 연속 값의 모양, 치우침, 봉우리 수를 볼 때 |

<a id="slide-relation"></a>

### relation: 관계

| 조합 | 하는 말 | 배치 | 칸마다 조각 |
|---|---|---|---|
| [`oss-outreach-response`](recipes.md#oss-outreach-response) | 네 권역 모두 상담 횟수가 많은 지점에서 신청도 많다 | [`two-compare`](layouts.md#two-compare) | side-a: [`oss-plot-regression`](../pieces/oss-plot-regression/index.html)<br>side-b: [`oss-plot-facet`](../pieces/oss-plot-facet/index.html) |
| [`relation-scatter-outliers`](recipes.md#relation-scatter-outliers) | 두 지표는 대체로 이렇게 같이 움직이는데 여기 한 곳만 크게 벗어났고, 그 까닭은 이것임. | [`hero-top-three-below`](layouts.md#hero-top-three-below) | hero: [`scatter-trend-outliers`](../pieces/scatter-trend-outliers/index.html)<br>support-1: [`sparkline-strip`](../pieces/sparkline-strip/index.html)<br>support-2: [`segmented-share-bar`](../pieces/segmented-share-bar/index.html)<br>support-3: [`gauge-arc-target`](../pieces/gauge-arc-target/index.html) |

| 대안 조각 | 이름 | 데이터 꼴 | 질문 | 고를 때 |
|---|---|---|---|---|
| [`anscombe-same-stats`](../pieces/anscombe-same-stats/index.html) | 같은 통계, 다른 모양 | xy | 관계, 분포 | 요약 통계(평균, 상관, 회귀선)가 같아도 자료 모양이 다를 수 있어 먼저 그려 봐야 한다는 것을 보일 때. 데이터 분석 강의의 탐색 단계 첫 장, 분석 보고에서 통계값 하나만 믿으면 안 되는 이유 |
| [`bubble-three-measures`](../pieces/bubble-three-measures/index.html) | 크기까지 세 값 | xy | 관계, 비교 | 항목 5-20개를 두 지표로 놓고 셋째 지표(규모)까지 함께 볼 때, 큰 항목 가운데 자리가 튀는 하나가 결론일 때 |
| [`connected-scatter-path`](../pieces/connected-scatter-path/index.html) | 시간 순으로 이은 점 | xy | 관계, 추이 | 두 지표가 시간에 따라 함께 움직이다 어느 시점에 관계가 바뀐 것(늘려도 안 오름, 방향 반전)이 결론일 때 |
| [`embedding-space-map`](../pieces/embedding-space-map/index.html) | 임베딩 공간 지도(가장 가까운 이웃) | xy | 관계, 분포 | 임베딩이 낱말의 뜻을 좌표로 바꿔 비슷한 말끼리 모인다는 원리, 검색·추천이 가장 가까운 이웃을 찾는다는 원리를 처음 배우는 사람에게 보일 때 |
| [`hexbin-density`](../pieces/hexbin-density/index.html) | 점 수천 개 육각 농도 | xy | 관계, 분포 | 점이 1천 개 이상이라 산점도가 뭉개지고, 두 값 조합 가운데 어디에 가장 많이 몰렸는지가 결론일 때 |
| [`base-quadrant-scatter`](../pieces/base-quadrant-scatter/index.html) | 4분면 산점도 | - | 관계 | 두 지표의 기준을 동시에 충족하는 관측값을 찾을 때 |
| [`oss-plot-regression`](../pieces/oss-plot-regression/index.html) | 선형 회귀선과 신뢰 띠 | - | 관계 | 한 값이 늘 때 다른 값이 어느 정도 따라 느는지 보일 때 |

<a id="slide-segment-compare"></a>

### segment-compare: 묶음 비교

| 조합 | 하는 말 | 배치 | 칸마다 조각 |
|---|---|---|---|
| [`oss-outreach-response`](recipes.md#oss-outreach-response) | 네 권역 모두 상담 횟수가 많은 지점에서 신청도 많다 | [`two-compare`](layouts.md#two-compare) | side-a: [`oss-plot-regression`](../pieces/oss-plot-regression/index.html)<br>side-b: [`oss-plot-facet`](../pieces/oss-plot-facet/index.html) |
| [`segment-compare-multiples`](recipes.md#segment-compare-multiples) | 묶음마다 같은 잣대로 놓고 보면 대부분 같은 길을 가는데, 이 묶음만 다르게 움직임. | [`kpi-row-hero-below`](layouts.md#kpi-row-hero-below) | kpi-band: [`sparkline-strip`](../pieces/sparkline-strip/index.html)<br>hero: [`small-multiples-lines`](../pieces/small-multiples-lines/index.html) |
| [`rank-and-why`](recipes.md#rank-and-why) | 순위가 이렇게 뒤집혔고, 이유는 이 세 가지임. | [`hero-left-note-right`](layouts.md#hero-left-note-right) | hero: [`bump-rank-change`](../pieces/bump-rank-change/index.html) |

| 대안 조각 | 이름 | 데이터 꼴 | 질문 | 고를 때 |
|---|---|---|---|---|
| [`block-rank-podium`](../pieces/block-rank-podium/index.html) | 1위 숫자와 순위 가로 막대, 평균 기준선 | category-value | 순위, 비교 | 3~6개 항목에서 1위가 무엇이고 2위·평균과 얼마나 벌어졌는지가 결론일 때 |
| [`bar-grouped-series`](../pieces/bar-grouped-series/index.html) | 범주별 계열 2-4개 묶은 막대 | category-series | 비교 | 범주 여럿을 계열 2-4개로 나란히 비교하는데 한 범주 안의 벌어짐이 결론일 때 |
| [`radar-two-profiles`](../pieces/radar-two-profiles/index.html) | 두 대상 지표 윤곽 | category-series | 비교 | 두 대상(사람, 제품, 팀)의 여러 지표 윤곽을 겹쳐 한 대상이 한 축에서 크게 들어간 것이 결론일 때 |
| [`oss-chartist-bar`](../pieces/oss-chartist-bar/index.html) | Chartist 기본 묶은 막대 | - | 비교 | 범주마다 두 계열의 크기를 나란히 볼 때 |
| [`oss-chartjs-radar`](../pieces/oss-chartjs-radar/index.html) | Chart.js 기본 레이더 | - | 비교 | 두 대상의 여러 기준 점수 윤곽을 겹쳐 볼 때 |
| [`unit-waffle-multiples`](../pieces/unit-waffle-multiples/index.html) | 그룹별 10×10 격자 나란히 | category-value | 구성, 비교 | 여러 그룹의 이행률·달성률이 % 로 있고 한 그룹만 크게 뒤처질 때 |

<a id="slide-problem"></a>

### problem: 문제 제기

| 조합 | 하는 말 | 배치 | 칸마다 조각 |
|---|---|---|---|
| [`problem-number-then-leak`](recipes.md#problem-number-then-leak) | 문제는 이만큼 크고 계속 커지며, 대부분 이 몇 곳에서 샘. | [`big-number-with-proof`](layouts.md#big-number-with-proof) | number: [`kpi-card-hero`](../pieces/kpi-card-hero/index.html)<br>proof: [`pareto-cumulative`](../pieces/pareto-cumulative/index.html) |

| 대안 조각 | 이름 | 데이터 꼴 | 질문 | 고를 때 |
|---|---|---|---|---|
| [`block-period-shift`](../pieces/block-period-shift/index.html) | 같은 축 위 사건 전후 월별 막대와 두 기간 평균 | two-points | 편차, 추이 | 한 사건 전후로 평균 수준이 얼마나 달라졌는지 두 숫자와 월별 근거로 한 면에 보일 때 |
| [`gauge-arc-target`](../pieces/gauge-arc-target/index.html) | 반원 호 채움 + 목표 눈금 | single | 단일 수치, 편차 | 값 하나가 목표에 얼마나 다가갔는지, 특히 목표 바로 앞에서 멈췄다는 것이 결론일 때 |
| [`balance-scale-equal`](../pieces/balance-scale-equal/index.html) | 저울 비교 | two-points | 비교, 편차 | 동일 기간의 비용과 효과가 같은 규모에 도달했을 때 |
| [`document-pile-scale`](../pieces/document-pile-scale/index.html) | 문서 더미 규모 | single | 단일 수치 | 기록물의 실물감과 전체 분량을 함께 보여 줄 때 |
| [`oss-plot-arrow`](../pieces/oss-plot-arrow/index.html) | 전후 변화 화살표 | - | 편차, 비교 | 같은 항목의 전후 두 시점 값을 비교할 때 |
| [`scale-contrast-small-vs-large`](../pieces/scale-contrast-small-vs-large/index.html) | 규모 대비 | two-points | 비교, 단일 수치 | 개별 기록의 내용과 전체 보관 규모를 함께 볼 때 |

<a id="slide-before-after"></a>

### before-after: 전후 비교

| 조합 | 하는 말 | 배치 | 칸마다 조각 |
|---|---|---|---|
| [`before-after-process`](recipes.md#before-after-process) | 이 단계들을 없애 과정이 이만큼 짧아짐. | [`note-left-hero-right`](layouts.md#note-left-hero-right) | hero: [`before-after-steps`](../pieces/before-after-steps/index.html) |
| [`before-after-two-up`](recipes.md#before-after-two-up) | 바꾸기 전과 후가 이렇게 다름 | [`two-compare`](layouts.md#two-compare) | side-a: [`bar-single-accent`](../pieces/bar-single-accent/index.html)<br>side-b: [`bar-single-accent`](../pieces/bar-single-accent/index.html) |

| 대안 조각 | 이름 | 데이터 꼴 | 질문 | 고를 때 |
|---|---|---|---|---|
| [`block-before-after-halves`](../pieces/block-before-after-halves/index.html) | 좌우 대칭 전후 숫자와 같은 축 위 두 막대 | two-points | 비교, 편차 | 한 지표가 바뀐 전과 후 두 값만으로 결론이 날 때 |
| [`illustrated-price-stack`](../pieces/illustrated-price-stack/index.html) | 삽화 전후 대비 | two-points | 비교, 편차 | 같은 물건의 전후 단가 변화를 보여 줄 때 |
| [`oss-plot-arrow`](../pieces/oss-plot-arrow/index.html) | 전후 변화 화살표 | - | 편차, 비교 | 같은 항목의 전후 두 시점 값을 비교할 때 |
| [`balance-scale-equal`](../pieces/balance-scale-equal/index.html) | 저울 비교 | two-points | 비교, 편차 | 동일 기간의 비용과 효과가 같은 규모에 도달했을 때 |
| [`bar-overlap-prior-period`](../pieces/bar-overlap-prior-period/index.html) | 전기 윤곽 위에 겹친 이번 기 막대 | two-points | 비교, 편차 | 같은 범주를 두 기간으로 보는데 이번 기가 주인공이고 전기를 넘어선 한 항목이 결론일 때 |
| [`before-after-split`](../pieces/before-after-split/index.html) | 좌우 분할 전후 비교 장면 | - | 비교, 편차 | 도입·개편·정책 하나로 여러 지표가 함께 바뀐 결과를 한 장에서 보일 때 |

<a id="slide-compare"></a>

### compare: 대안 비교

| 조합 | 하는 말 | 배치 | 칸마다 조각 |
|---|---|---|---|
| [`scale-compare-units`](recipes.md#scale-compare-units) | 두 대상은 크기가 이만큼 다르고, 그 안에서 차지하는 몫은 이렇게 다름. | [`hero-left-note-right`](layouts.md#hero-left-note-right) | hero: [`unit-dots-two-groups`](../pieces/unit-dots-two-groups/index.html) |
| [`before-after-two-up`](recipes.md#before-after-two-up) | 바꾸기 전과 후가 이렇게 다름 | [`two-compare`](layouts.md#two-compare) | side-a: [`bar-single-accent`](../pieces/bar-single-accent/index.html)<br>side-b: [`bar-single-accent`](../pieces/bar-single-accent/index.html) |
| [`decide-with-matrix`](recipes.md#decide-with-matrix) | 선택지는 이렇게 놓이고, 추천은 이것임 | [`note-left-hero-right`](layouts.md#note-left-hero-right) | hero: [`matrix-2x2-position`](../pieces/matrix-2x2-position/index.html) |
| [`decide-two-options`](recipes.md#decide-two-options) | 두 안을 같은 기준으로 재면 이 안이 앞서고, 그래서 이 안을 승인해 달라는 것임. | [`hero-top-three-below`](layouts.md#hero-top-three-below) | hero: [`compare-weighted-scores`](../pieces/compare-weighted-scores/index.html)<br>support-1: [`compare-numbers-board`](../pieces/compare-numbers-board/index.html) |

| 대안 조각 | 이름 | 데이터 꼴 | 질문 | 고를 때 |
|---|---|---|---|---|
| [`block-two-option-verdict`](../pieces/block-two-option-verdict/index.html) | 두 대안 대칭 숫자와 같은 축 누계 막대 | options | 개념 비교, 비교 | 대안 두 개를 한 기준 수치로 견주고 어느 쪽으로 정했는지와 그 차이가 어디서 생기는지를 보일 때 |
| [`compare-numbers-board`](../pieces/compare-numbers-board/index.html) | 대상 2-3 × 같은 지표, 지표별 막대 | options | 비교, 개념 비교 | 선택지 2-3개를 단위가 다른 지표 여러 개로 나란히 놓고 지표마다 누가 이기는지가 결론일 때 |
| [`compare-two-conditions-score`](../pieces/compare-two-conditions-score/index.html) | 대비판 | two-points | 개념 비교, 비교 | 동일한 평가 기준에서 조건에 따른 성공 건수를 비교할 때 |
| [`compare-pros-cons`](../pieces/compare-pros-cons/index.html) | 한 안의 장점·단점 두 열 | options | 개념 비교 | 대안 하나를 할지 말지 정할 때, 장점과 단점을 같은 단위(돈, 시간, 사용자 수)로 어림해 어느 쪽이 무거운지가 결론일 때 |
| [`same-input-three-runs`](../pieces/same-input-three-runs/index.html) | 같은 입력 세 번 | options | 개념 비교, 편차 | 같은 조건으로 반복 실행한 두 방식의 결과를 비교할 때 |
| [`oss-mermaid-quadrant`](../pieces/oss-mermaid-quadrant/index.html) | Mermaid 사분면 도해 | - | 비교, 분포, 개념 비교 | 항목을 두 기준으로 네 무리로 가를 때 |

<a id="slide-how-it-works"></a>

### how-it-works: 작동 방식

| 조합 | 하는 말 | 배치 | 칸마다 조각 |
|---|---|---|---|
| [`how-it-works`](recipes.md#how-it-works) | 이 일은 이 순서로 돌아가고, 지금 짚을 단계는 여기임 | [`hero-left-note-right`](layouts.md#hero-left-note-right) | hero: [`flow-steps-loop`](../pieces/flow-steps-loop/index.html) |
| [`structure-then-sequence`](recipes.md#structure-then-sequence) | 구조는 이렇게 쌓여 있고, 요청 한 건은 이렇게 지나감 | [`hero-left-note-right`](layouts.md#hero-left-note-right) | hero: [`layered-architecture`](../pieces/layered-architecture/index.html)<br>note: [`sequence-two-lifelines`](../pieces/sequence-two-lifelines/index.html) |
| [`oss-order-record`](recipes.md#oss-order-record) | 주문 한 건에는 품목이 하나 이상 포함된다 | [`two-compare`](layouts.md#two-compare) | side-a: [`oss-mermaid-er`](../pieces/oss-mermaid-er/index.html)<br>side-b: [`oss-mermaid-sequence`](../pieces/oss-mermaid-sequence/index.html) |

| 대안 조각 | 이름 | 데이터 꼴 | 질문 | 고를 때 |
|---|---|---|---|---|
| [`etl-pipeline-stages`](../pieces/etl-pipeline-stages/index.html) | 추출·변환·적재 단계마다 걸린 시간과 지나간 줄 수, 막힌 단계 | steps | 과정·구조, 흐름 | 데이터 엔지니어링·분석 입문 강의에서 ETL 파이프라인의 단계마다 줄 수가 어떻게 바뀌고 어느 단계가 시간을 붙잡는지 한 장으로 보일 때 |
| [`flow-steps-loop`](../pieces/flow-steps-loop/index.html) | 한 단계 강조 순환 흐름도 | steps | 과정·구조, 흐름 | 반복되는 업무·운영 주기를 보이면서 그 가운데 한 단계를 이 장의 주제로 짚을 때 |
| [`gate-pipeline-stages`](../pieces/gate-pipeline-stages/index.html) | 관문 파이프라인 | steps | 흐름, 과정·구조 | 단계마다 담당과 산출물이 바뀌고 인계 전 확인 기준이 있을 때 |
| [`object-pipeline-fail-step`](../pieces/object-pipeline-fail-step/index.html) | 실물 노드 공정 | steps | 흐름, 과정·구조 | 재료의 형태 변화와 불량이 생긴 지점을 함께 설명할 때 |
| [`process-steps-linear`](../pieces/process-steps-linear/index.html) | 직선 단계 + 단계별 걸린 시간 | steps | 과정·구조, 흐름 | 담당 없이 한 줄로 이어지는 과정에서 한 단계가 전체 시간의 큰 몫을 먹는다는 것이 결론일 때 |
| [`oss-dagre-flow`](../pieces/oss-dagre-flow/index.html) | dagre 자동 배치 흐름도 | - | 흐름, 연결, 과정·구조 | 좌표 없이 연결 목록만 있는 흐름을 그릴 때 |
| [`oss-mermaid-sequence`](../pieces/oss-mermaid-sequence/index.html) | Mermaid 시퀀스 도해 | - | 흐름, 과정·구조 | 여러 참여자가 메시지를 주고받는 순서를 보일 때 |

<a id="slide-process"></a>

### process: 과정

| 조합 | 하는 말 | 배치 | 칸마다 조각 |
|---|---|---|---|
| [`process-with-gate`](recipes.md#process-with-gate) | 일은 이 순서로 가고, 이 지점에서 판정해 걸리면 이 단계로 되돌아감. 되돌아가는 양은 이만큼임. | [`hero-top-support-note`](layouts.md#hero-top-support-note) | hero: [`loop-reject-retry`](../pieces/loop-reject-retry/index.html)<br>support: [`unit-tokens-routing`](../pieces/unit-tokens-routing/index.html) |
| [`how-it-works`](recipes.md#how-it-works) | 이 일은 이 순서로 돌아가고, 지금 짚을 단계는 여기임 | [`hero-left-note-right`](layouts.md#hero-left-note-right) | hero: [`flow-steps-loop`](../pieces/flow-steps-loop/index.html) |
| [`oss-release-plan`](recipes.md#oss-release-plan) | 배포는 시험을 통과한 뒤 시작한다 | [`two-compare`](layouts.md#two-compare) | side-a: [`oss-mermaid-gantt`](../pieces/oss-mermaid-gantt/index.html)<br>side-b: [`oss-mermaid-flowchart`](../pieces/oss-mermaid-flowchart/index.html) |

| 대안 조각 | 이름 | 데이터 꼴 | 질문 | 고를 때 |
|---|---|---|---|---|
| [`etl-pipeline-stages`](../pieces/etl-pipeline-stages/index.html) | 추출·변환·적재 단계마다 걸린 시간과 지나간 줄 수, 막힌 단계 | steps | 과정·구조, 흐름 | 데이터 엔지니어링·분석 입문 강의에서 ETL 파이프라인의 단계마다 줄 수가 어떻게 바뀌고 어느 단계가 시간을 붙잡는지 한 장으로 보일 때 |
| [`flow-steps-loop`](../pieces/flow-steps-loop/index.html) | 한 단계 강조 순환 흐름도 | steps | 과정·구조, 흐름 | 반복되는 업무·운영 주기를 보이면서 그 가운데 한 단계를 이 장의 주제로 짚을 때 |
| [`gate-pipeline-stages`](../pieces/gate-pipeline-stages/index.html) | 관문 파이프라인 | steps | 흐름, 과정·구조 | 단계마다 담당과 산출물이 바뀌고 인계 전 확인 기준이 있을 때 |
| [`object-pipeline-fail-step`](../pieces/object-pipeline-fail-step/index.html) | 실물 노드 공정 | steps | 흐름, 과정·구조 | 재료의 형태 변화와 불량이 생긴 지점을 함께 설명할 때 |
| [`process-steps-linear`](../pieces/process-steps-linear/index.html) | 직선 단계 + 단계별 걸린 시간 | steps | 과정·구조, 흐름 | 담당 없이 한 줄로 이어지는 과정에서 한 단계가 전체 시간의 큰 몫을 먹는다는 것이 결론일 때 |
| [`oss-dagre-flow`](../pieces/oss-dagre-flow/index.html) | dagre 자동 배치 흐름도 | - | 흐름, 연결, 과정·구조 | 좌표 없이 연결 목록만 있는 흐름을 그릴 때 |
| [`oss-mermaid-flowchart`](../pieces/oss-mermaid-flowchart/index.html) | Mermaid 순서도 | - | 흐름, 과정·구조 | 판단 한두 개가 끼는 짧은 업무 순서를 글로 적어 두고 그대로 그릴 때 |

<a id="slide-concept-structure"></a>

### concept-structure: 개념 정의와 부분 구조

| 조합 | 하는 말 | 배치 | 칸마다 조각 |
|---|---|---|---|
| [`concept-structure-parts`](recipes.md#concept-structure-parts) | 이 개념은 한 문장으로 이것이고, 이런 부분들로 이루어지며, 이 범위 안에 속함. | [`hero-left-stack-right`](layouts.md#hero-left-stack-right) | hero: [`hub-ring-roles`](../pieces/hub-ring-roles/index.html)<br>support: [`nest-concentric-scope`](../pieces/nest-concentric-scope/index.html) |
| [`oss-order-record`](recipes.md#oss-order-record) | 주문 한 건에는 품목이 하나 이상 포함된다 | [`two-compare`](layouts.md#two-compare) | side-a: [`oss-mermaid-er`](../pieces/oss-mermaid-er/index.html)<br>side-b: [`oss-mermaid-sequence`](../pieces/oss-mermaid-sequence/index.html) |
| [`structure-then-sequence`](recipes.md#structure-then-sequence) | 구조는 이렇게 쌓여 있고, 요청 한 건은 이렇게 지나감 | [`hero-left-note-right`](layouts.md#hero-left-note-right) | hero: [`layered-architecture`](../pieces/layered-architecture/index.html)<br>note: [`sequence-two-lifelines`](../pieces/sequence-two-lifelines/index.html) |

| 대안 조각 | 이름 | 데이터 꼴 | 질문 | 고를 때 |
|---|---|---|---|---|
| [`nest-concentric-scope`](../pieces/nest-concentric-scope/index.html) | 포함 동심원 | blocks | 위계, 개념 비교 | 전체 업무 중 이번에 다룰 범위를 한정할 때 |
| [`unit-org-people`](../pieces/unit-org-people/index.html) | 팀 상자 안 사람 점 | tree | 위계, 구성 | 본부·팀 구조와 팀별 인원·공석을 한 장에서 같이 셀 때 |
| [`folder-tree-indent`](../pieces/folder-tree-indent/index.html) | 들여쓴 폴더 나무 | tree | 위계 | 폴더·분류 구조에서 깊이와 경로가 결론이고, 파일·항목이 한 폴더에 몰린 것을 보일 때 |
| [`venn-concept`](../pieces/venn-concept/index.html) | 개념 2-3개 겹침 | blocks | 개념 비교 | 개념 2-3개가 실제로 겹치고, 모두 겹친 자리의 이름이 결론일 때 |
| [`anatomy-split-pieces`](../pieces/anatomy-split-pieces/index.html) | 단계 해부도 | blocks | 과정·구조, 구성 | 한 문장을 양식으로 옮길 때 어떤 구절이 어느 필드에 들어가는지 설명할 때 |
| [`oss-d3-pack`](../pieces/oss-d3-pack/index.html) | 원 채우기 묶음 | - | 위계, 구성 | 2단 묶음의 구성과 대략의 크기를 한눈에 보일 때 |
| [`oss-mermaid-er`](../pieces/oss-mermaid-er/index.html) | Mermaid 개체 관계도 | - | 관계, 과정·구조 | 표 사이의 일대다 관계와 키를 보일 때 |

<a id="slide-example-walk"></a>

### example-walk: 사례 1건 따라가기

| 조합 | 하는 말 | 배치 | 칸마다 조각 |
|---|---|---|---|
| [`example-walk-one-case`](recipes.md#example-walk-one-case) | 이 한 건은 이렇게 판단되어 여기에 닿음. | [`full-bleed-one`](layouts.md#full-bleed-one) | hero: [`wiring-input-model-output`](../pieces/wiring-input-model-output/index.html) |
| [`oss-reading-week`](recipes.md#oss-reading-week) | 금요일까지 읽은 분량은 80쪽이다 | [`two-compare`](layouts.md#two-compare) | side-a: [`oss-xkcd-bar`](../pieces/oss-xkcd-bar/index.html)<br>side-b: [`oss-xkcd-line`](../pieces/oss-xkcd-line/index.html) |

| 대안 조각 | 이름 | 데이터 꼴 | 질문 | 고를 때 |
|---|---|---|---|---|
| [`document-stations-five`](../pieces/document-stations-five/index.html) | 문서가 지나는 자리 | steps | 과정·구조, 흐름 | 같은 문서에 처리 흔적이 쌓이는 경로를 설명할 때 |
| [`waveform-to-document`](../pieces/waveform-to-document/index.html) | 실물 변환 흐름 | steps | 흐름, 과정·구조 | 한 기록이 단계마다 어떤 형식과 분량으로 바뀌는지 보일 때 |
| [`journey-map`](../pieces/journey-map/index.html) | 단계 × 행동 + 점수 곡선 | steps | 과정·구조, 일정 | 고객이 거치는 단계마다 조사한 만족도·감정 점수가 있고, 어느 단계에서 가장 크게 꺼지는지가 결론일 때. 점수는 조사 근거가 있을 때만 |
| [`oss-mermaid-journey`](../pieces/oss-mermaid-journey/index.html) | Mermaid 사용자 여정 | - | 흐름, 과정·구조 | 사용 단계별 만족이 오르내리는 곳을 보일 때 |
| [`agent-tool-loop-spiral`](../pieces/agent-tool-loop-spiral/index.html) | 에이전트 도구 순환 나선 | steps | 과정·구조, 흐름 | 에이전트가 생각 → 도구 호출 → 결과 보기를 몇 바퀴 돈 뒤에 답을 냈다는 것, 바퀴가 돌수록 쌓이는 양이 결론일 때(원리 설명, 교재 개념 장) |
| [`approval-pin-curve`](../pieces/approval-pin-curve/index.html) | 승인 지점이 있는 길 | steps | 과정·구조, 흐름 | 검토 지점과 최종 승인 주체를 함께 보여 줄 때 |

<a id="slide-recap-structure"></a>

### recap-structure: 정리 구조도

| 조합 | 하는 말 | 배치 | 칸마다 조각 |
|---|---|---|---|
| [`recap-structure-map`](recipes.md#recap-structure-map) | 오늘 다룬 것은 이 갈래들이고 가장 큰 갈래는 이것임. 다음 시간은 여기로 이어짐. | [`hero-left-stack-right`](layouts.md#hero-left-stack-right) | hero: [`mindmap-branches`](../pieces/mindmap-branches/index.html)<br>support: [`rising-path-agenda`](../pieces/rising-path-agenda/index.html) |

| 대안 조각 | 이름 | 데이터 꼴 | 질문 | 고를 때 |
|---|---|---|---|---|
| [`folder-tree-indent`](../pieces/folder-tree-indent/index.html) | 들여쓴 폴더 나무 | tree | 위계 | 폴더·분류 구조에서 깊이와 경로가 결론이고, 파일·항목이 한 폴더에 몰린 것을 보일 때 |
| [`mindmap-branches`](../pieces/mindmap-branches/index.html) | 중심 주제 + 가지 | tree | 위계 | 한 주제를 갈래 몇 개로 나누고 갈래마다 든 항목까지 한눈에 보이면서, 한 갈래가 가장 크거나 지금 다룰 갈래라는 것이 결론일 때 |
| [`oss-mermaid-mindmap`](../pieces/oss-mermaid-mindmap/index.html) | Mermaid 마인드맵 | - | 위계, 과정·구조 | 한 주제의 하위 갈래를 한눈에 펼칠 때 |
| [`tree-dendrogram`](../pieces/tree-dendrogram/index.html) | 왼쪽에서 펼친 지표 나무 | tree | 위계 | 목표를 과제·지표로 나눈 나무에서 값이 잎에 있고, 한 잎이 전체를 끌어내린 것이 결론일 때 |
| [`unit-org-people`](../pieces/unit-org-people/index.html) | 팀 상자 안 사람 점 | tree | 위계, 구성 | 본부·팀 구조와 팀별 인원·공석을 한 장에서 같이 셀 때 |
| [`architecture-components`](../pieces/architecture-components/index.html) | 구성 요소 상자와 연결 | blocks | 과정·구조, 연결 | 여러 구성 요소 가운데 호출·의존이 한 곳으로 몰린다는 것이 결론일 때(병목, 단일 장애점) |

<a id="slide-plan"></a>

### plan: 일정

| 조합 | 하는 말 | 배치 | 칸마다 조각 |
|---|---|---|---|
| [`ask-number-plan`](recipes.md#ask-number-plan) | 이만큼을 이 기간 동안 요청하고, 이렇게 나눠 이 순서로 씀. | [`kpi-row-hero-below`](layouts.md#kpi-row-hero-below) | kpi-band: [`segmented-share-bar`](../pieces/segmented-share-bar/index.html)<br>hero: [`timeline-intervals`](../pieces/timeline-intervals/index.html) |
| [`schedule-and-status`](recipes.md#schedule-and-status) | 일정은 여기까지 왔고, 항목별 진척은 이럼 | [`dash-timeline-detail`](layouts.md#dash-timeline-detail) | hero: [`gantt-lanes`](../pieces/gantt-lanes/index.html)<br>detail-1: [`bar-single-accent`](../pieces/bar-single-accent/index.html)<br>detail-2: [`stacked-bar-100`](../pieces/stacked-bar-100/index.html) |
| [`oss-release-plan`](recipes.md#oss-release-plan) | 배포는 시험을 통과한 뒤 시작한다 | [`two-compare`](layouts.md#two-compare) | side-a: [`oss-mermaid-gantt`](../pieces/oss-mermaid-gantt/index.html)<br>side-b: [`oss-mermaid-flowchart`](../pieces/oss-mermaid-flowchart/index.html) |

| 대안 조각 | 이름 | 데이터 꼴 | 질문 | 고를 때 |
|---|---|---|---|---|
| [`timeline-intervals`](../pieces/timeline-intervals/index.html) | 묶음 줄별 기간 막대 + 상태 | intervals | 일정 | 여러 일·캠페인의 기간이 한 해 안에서 어떻게 놓이고 지금 무엇이 돌고 있는지가 결론일 때 |
| [`block-agenda-steps`](../pieces/block-agenda-steps/index.html) | 목차 표와 시간축 구간 막대를 한 줄씩 맞춘 강의 목차 | intervals | 일정, 구성 | 한 회차 안 시간 배분과 지금 진행 중인 장을 목차 한 장으로 보일 때 |
| [`gantt-today-progress`](../pieces/gantt-today-progress/index.html) | 오늘 선 대비 진척 채움 | intervals | 일정, 편차 | 과제 여러 개의 계획 기간과 실제 진척을 오늘 날짜에 맞춰 보이고, 계획보다 늦은 과제(특히 가장 늦은 하나)가 결론일 때 |
| [`oss-mermaid-gantt`](../pieces/oss-mermaid-gantt/index.html) | Mermaid 간트 | - | 일정, 과정·구조 | 작업 기간과 앞뒤 순서를 한 장에 보일 때 |
| [`rising-path-agenda`](../pieces/rising-path-agenda/index.html) | 오르는 길 순서 | steps | 일정, 과정·구조 | 과정의 순서와 지금 있는 곳을 함께 보여 줄 때 |
| [`table-gantt-grid`](../pieces/table-gantt-grid/index.html) | 주차별 제작 간트표 | timeline | 일정 | 여러 작업의 중첩과 진행 상태를 함께 보고할 때 |
| [`block-phase-timeline`](../pieces/block-phase-timeline/index.html) | 월 축 위 단계별 가는 막대와 마감까지 남은 주 | intervals | 일정 | 3~6단계 달력 일정에서 지금 어느 단계이고 그 단계 마감까지 얼마 남았는지 한 장에 보일 때 |

<a id="slide-handoff"></a>

### handoff: 담당 넘김

| 조합 | 하는 말 | 배치 | 칸마다 조각 |
|---|---|---|---|
| [`handoff-lanes-owner`](recipes.md#handoff-lanes-owner) | 일은 이 담당 순서로 넘어가고, 이 담당 앞에서 대기가 쌓여 전체가 늦어짐. | [`hero-left-stack-right`](layouts.md#hero-left-stack-right) | hero: [`kanban-board`](../pieces/kanban-board/index.html)<br>support: [`bar-columns-period`](../pieces/bar-columns-period/index.html) |
| [`oss-order-record`](recipes.md#oss-order-record) | 주문 한 건에는 품목이 하나 이상 포함된다 | [`two-compare`](layouts.md#two-compare) | side-a: [`oss-mermaid-er`](../pieces/oss-mermaid-er/index.html)<br>side-b: [`oss-mermaid-sequence`](../pieces/oss-mermaid-sequence/index.html) |
| [`oss-release-plan`](recipes.md#oss-release-plan) | 배포는 시험을 통과한 뒤 시작한다 | [`two-compare`](layouts.md#two-compare) | side-a: [`oss-mermaid-gantt`](../pieces/oss-mermaid-gantt/index.html)<br>side-b: [`oss-mermaid-flowchart`](../pieces/oss-mermaid-flowchart/index.html) |
| [`handoff-bottleneck`](recipes.md#handoff-bottleneck) | 일이 담당 사이를 이렇게 넘어가고, 여기서 가장 오래 걸림 | [`full-bleed-one`](layouts.md#full-bleed-one) | hero: [`swimlane-handoff`](../pieces/swimlane-handoff/index.html) |

| 대안 조각 | 이름 | 데이터 꼴 | 질문 | 고를 때 |
|---|---|---|---|---|
| [`oss-mermaid-sequence`](../pieces/oss-mermaid-sequence/index.html) | Mermaid 시퀀스 도해 | - | 흐름, 과정·구조 | 여러 참여자가 메시지를 주고받는 순서를 보일 때 |
| [`sequence-multi-party`](../pieces/sequence-multi-party/index.html) | 여러 참여자 메시지 순서와 가장 오래 붙잡은 응답 | sequence | 과정·구조, 흐름 | 에이전트·서비스·사람 여럿이 메시지를 주고받는 순서를 보이면서, 한 참여자의 응답이 전체를 붙잡았다는 것이 결론일 때(A2A 위임, 도구 호출, API 연쇄) |
| [`kanban-board`](../pieces/kanban-board/index.html) | 상태 열 × 카드 | steps | 과정·구조, 일정 | 작업판의 상태 열 가운데 한 열에 카드가 몰려 흐름이 막혔다는 것이 결론일 때. 카드 20장 안쪽 |
| [`retrieval-two-lanes-merge`](../pieces/retrieval-two-lanes-merge/index.html) | 두 길 합류 | links | 연결, 흐름 | 두 방식으로 모은 단서가 하나의 결과로 이어지는 과정을 보여 줄 때 |
| [`unit-checklist-progress`](../pieces/unit-checklist-progress/index.html) | 과제 점 줄, 끝난 점 채움 | steps | 일정, 과정·구조 | 출시·행사 점검표처럼 영역별 과제 수가 적고 어디에 남은 일이 몰렸는지 보일 때 |
| [`agent-tool-loop-spiral`](../pieces/agent-tool-loop-spiral/index.html) | 에이전트 도구 순환 나선 | steps | 과정·구조, 흐름 | 에이전트가 생각 → 도구 호출 → 결과 보기를 몇 바퀴 돈 뒤에 답을 냈다는 것, 바퀴가 돌수록 쌓이는 양이 결론일 때(원리 설명, 교재 개념 장) |
| [`oss-mermaid-flowchart`](../pieces/oss-mermaid-flowchart/index.html) | Mermaid 순서도 | - | 흐름, 과정·구조 | 판단 한두 개가 끼는 짧은 업무 순서를 글로 적어 두고 그대로 그릴 때 |

<a id="slide-status"></a>

### status: 진척 현황

| 조합 | 하는 말 | 배치 | 칸마다 조각 |
|---|---|---|---|
| [`status-progress-risk`](recipes.md#status-progress-risk) | 전체는 이만큼 왔고 계획과는 이만큼 벌어졌으며, 가장 큰 위험은 이 영역임. | [`dash-kpi-main-side`](layouts.md#dash-kpi-main-side) | kpi-band: [`segmented-share-bar`](../pieces/segmented-share-bar/index.html)<br>hero: [`unit-checklist-progress`](../pieces/unit-checklist-progress/index.html)<br>side-1: [`line-actual-vs-plan`](../pieces/line-actual-vs-plan/index.html)<br>side-2: [`gauge-arc-target`](../pieces/gauge-arc-target/index.html) |
| [`schedule-and-status`](recipes.md#schedule-and-status) | 일정은 여기까지 왔고, 항목별 진척은 이럼 | [`dash-timeline-detail`](layouts.md#dash-timeline-detail) | hero: [`gantt-lanes`](../pieces/gantt-lanes/index.html)<br>detail-1: [`bar-single-accent`](../pieces/bar-single-accent/index.html)<br>detail-2: [`stacked-bar-100`](../pieces/stacked-bar-100/index.html) |

| 대안 조각 | 이름 | 데이터 꼴 | 질문 | 고를 때 |
|---|---|---|---|---|
| [`gantt-today-progress`](../pieces/gantt-today-progress/index.html) | 오늘 선 대비 진척 채움 | intervals | 일정, 편차 | 과제 여러 개의 계획 기간과 실제 진척을 오늘 날짜에 맞춰 보이고, 계획보다 늦은 과제(특히 가장 늦은 하나)가 결론일 때 |
| [`block-progress-cover`](../pieces/block-progress-cover/index.html) | 진척률 숫자와 계획선이 있는 부문별 진행 막대 | single | 일정, 편차 | 경과율과 진척률 두 값으로 일정 대비 지연이나 앞섬을 말하고 어느 부문이 늦은지까지 한 면에 보일 때 |
| [`level-stair-you-are-here`](../pieces/level-stair-you-are-here/index.html) | 단계 계단과 현위치 | steps | 일정, 위계 | 성숙 단계와 지금 도달한 수준을 함께 보여 줄 때 |
| [`unit-checklist-progress`](../pieces/unit-checklist-progress/index.html) | 과제 점 줄, 끝난 점 채움 | steps | 일정, 과정·구조 | 출시·행사 점검표처럼 영역별 과제 수가 적고 어디에 남은 일이 몰렸는지 보일 때 |
| [`kanban-board`](../pieces/kanban-board/index.html) | 상태 열 × 카드 | steps | 과정·구조, 일정 | 작업판의 상태 열 가운데 한 열에 카드가 몰려 흐름이 막혔다는 것이 결론일 때. 카드 20장 안쪽 |
| [`oss-mermaid-gantt`](../pieces/oss-mermaid-gantt/index.html) | Mermaid 간트 | - | 일정, 과정·구조 | 작업 기간과 앞뒤 순서를 한 장에 보일 때 |

<a id="slide-risk"></a>

### risk: 위험

| 조합 | 하는 말 | 배치 | 칸마다 조각 |
|---|---|---|---|
| [`status-progress-risk`](recipes.md#status-progress-risk) | 전체는 이만큼 왔고 계획과는 이만큼 벌어졌으며, 가장 큰 위험은 이 영역임. | [`dash-kpi-main-side`](layouts.md#dash-kpi-main-side) | kpi-band: [`segmented-share-bar`](../pieces/segmented-share-bar/index.html)<br>hero: [`unit-checklist-progress`](../pieces/unit-checklist-progress/index.html)<br>side-1: [`line-actual-vs-plan`](../pieces/line-actual-vs-plan/index.html)<br>side-2: [`gauge-arc-target`](../pieces/gauge-arc-target/index.html) |

| 대안 조각 | 이름 | 데이터 꼴 | 질문 | 고를 때 |
|---|---|---|---|---|
| [`attention-heatmap`](../pieces/attention-heatmap/index.html) | 어텐션 히트맵(낱말 × 낱말) | matrix | 관계, 연결 | 언어 모델이 한 낱말을 읽을 때 앞 낱말 가운데 어디를 가장 많이 보는지(대명사가 가리키는 말 등) 어텐션 원리를 처음 배우는 사람에게 보일 때 |
| [`heatmap-category-matrix`](../pieces/heatmap-category-matrix/index.html) | 범주 × 범주 칸 | matrix | 관계, 비교 | 두 범주의 조합(부서 × 유형, 채널 × 지역) 가운데 한 칸에 몰려 있다는 것이 결론일 때 |
| [`unit-matrix-dots`](../pieces/unit-matrix-dots/index.html) | 칸 안 점 개수 | matrix | 관계, 분포 | 두 범주가 만나는 칸의 건수가 0-20 정수이고 한 칸이 두드러질 때 |
| [`permission-barrier-lanes`](../pieces/permission-barrier-lanes/index.html) | 권한 경계 통과 | options | 개념 비교, 과정·구조 | 같은 파일에서도 행동에 따라 달라지는 권한을 설명할 때 |
| [`block-quadrant-areas`](../pieces/block-quadrant-areas/index.html) | 결론 숫자와 칸 넓이 = 항목 수인 2×2 | matrix | 구성, 개념 비교 | 2×2 분류에서 항목 이름보다 칸별 개수와 한 칸의 몫이 결론일 때 |
| [`oss-mermaid-quadrant`](../pieces/oss-mermaid-quadrant/index.html) | Mermaid 사분면 도해 | - | 비교, 분포, 개념 비교 | 항목을 두 기준으로 네 무리로 가를 때 |

<a id="slide-scope-structure"></a>

### scope-structure: 범위 구조

| 조합 | 하는 말 | 배치 | 칸마다 조각 |
|---|---|---|---|
| [`scope-structure-tree`](recipes.md#scope-structure-tree) | 전체 범위는 이렇게 생겼고, 이번에는 이 갈래만 다룸. | [`kpi-row-hero-below`](layouts.md#kpi-row-hero-below) | kpi-band: [`segmented-share-bar`](../pieces/segmented-share-bar/index.html)<br>hero: [`mindmap-branches`](../pieces/mindmap-branches/index.html) |
| [`structure-then-sequence`](recipes.md#structure-then-sequence) | 구조는 이렇게 쌓여 있고, 요청 한 건은 이렇게 지나감 | [`hero-left-note-right`](layouts.md#hero-left-note-right) | hero: [`layered-architecture`](../pieces/layered-architecture/index.html)<br>note: [`sequence-two-lifelines`](../pieces/sequence-two-lifelines/index.html) |

| 대안 조각 | 이름 | 데이터 꼴 | 질문 | 고를 때 |
|---|---|---|---|---|
| [`unit-org-people`](../pieces/unit-org-people/index.html) | 팀 상자 안 사람 점 | tree | 위계, 구성 | 본부·팀 구조와 팀별 인원·공석을 한 장에서 같이 셀 때 |
| [`folder-tree-indent`](../pieces/folder-tree-indent/index.html) | 들여쓴 폴더 나무 | tree | 위계 | 폴더·분류 구조에서 깊이와 경로가 결론이고, 파일·항목이 한 폴더에 몰린 것을 보일 때 |
| [`oss-echarts-treemap`](../pieces/oss-echarts-treemap/index.html) | 트리맵 | - | 구성, 위계 | 항목이 많아 파이로는 몫이 안 보일 때 |
| [`tree-dendrogram`](../pieces/tree-dendrogram/index.html) | 왼쪽에서 펼친 지표 나무 | tree | 위계 | 목표를 과제·지표로 나눈 나무에서 값이 잎에 있고, 한 잎이 전체를 끌어내린 것이 결론일 때 |
| [`nest-concentric-scope`](../pieces/nest-concentric-scope/index.html) | 포함 동심원 | blocks | 위계, 개념 비교 | 전체 업무 중 이번에 다룰 범위를 한정할 때 |
| [`oss-d3-tree-radial`](../pieces/oss-d3-tree-radial/index.html) | 방사형 나무 | - | 위계 | 가지 수가 많은 조직이나 분류를 좁은 판에 담을 때 |

<a id="slide-market"></a>

### market: 시장 규모

| 조합 | 하는 말 | 배치 | 칸마다 조각 |
|---|---|---|---|
| [`market-size-nested`](recipes.md#market-size-nested) | 시장은 이만큼 크고, 그 안에서 우리가 겨누는 곳과 가져갈 몫은 이만큼임. | [`hero-left-note-right`](layouts.md#hero-left-note-right) | hero: [`nest-concentric-scope`](../pieces/nest-concentric-scope/index.html) |

| 대안 조각 | 이름 | 데이터 꼴 | 질문 | 고를 때 |
|---|---|---|---|---|
| [`marimekko-two-ratios`](../pieces/marimekko-two-ratios/index.html) | 열 폭과 칸 높이 두 비율 | matrix | 구성 | 시장·지역 같은 범주의 크기와 그 안 구성이 둘 다 다르고, 큰 범주 안의 한 칸 몫이 결론일 때 |
| [`block-mosaic-two-ratios`](../pieces/block-mosaic-two-ratios/index.html) | 줄 높이와 칸 폭 두 비율의 모자이크와 절반 기준선 | matrix | 구성 | 2~4개 묶음 각각의 크기와 그 안의 두 갈래 몫을 한 장에서 같이 읽히고 한 칸을 결론으로 세울 때 |
| [`block-treemap-slabs`](../pieces/block-treemap-slabs/index.html) | 윤곽 분할 그림과 1위 비중 숫자 | category-value | 구성, 비교 | 5~10개 항목의 구성에서 한 항목이 전체의 큰 몫을 차지함을 나머지 구성과 함께 보일 때 |
| [`circle-packing`](../pieces/circle-packing/index.html) | 원 안 원 | tree | 위계, 구성 | 두 단 묶음 구조에서 가장 큰 항목 하나가 어느 묶음에 들었고 얼마나 큰지가 결론이고, 정밀한 넓이 비교는 필요 없을 때 |
| [`oss-echarts-treemap`](../pieces/oss-echarts-treemap/index.html) | 트리맵 | - | 구성, 위계 | 항목이 많아 파이로는 몫이 안 보일 때 |
| [`sunburst-levels`](../pieces/sunburst-levels/index.html) | 2-3단 고리 | tree | 위계, 구성 | 2-3단 위계에서 바깥 고리 잎 하나가 전체에서 차지하는 몫과 그 잎이 어느 갈래에 들었는지가 함께 결론일 때(잎 20개 이하) |

<a id="slide-traction"></a>

### traction: 성장 추이

| 조합 | 하는 말 | 배치 | 칸마다 조각 |
|---|---|---|---|
| [`oss-activity-calendar`](recipes.md#oss-activity-calendar) | 6월 첫 네 주 동안 매주 평일 방문자가 주말보다 많다 | [`two-compare`](layouts.md#two-compare) | side-a: [`oss-echarts-calendar`](../pieces/oss-echarts-calendar/index.html)<br>side-b: [`oss-echarts-line`](../pieces/oss-echarts-line/index.html) |
| [`traction-growth-proof`](recipes.md#traction-growth-proof) | 매출이 이만큼 자랐고 그 성장은 이 갈래에서 나오며, 유지·전환·이탈 지표가 그 성장을 받침. | [`hero-top-three-below`](layouts.md#hero-top-three-below) | hero: [`area-stacked-total`](../pieces/area-stacked-total/index.html)<br>support-1: [`sparkline-strip`](../pieces/sparkline-strip/index.html)<br>support-2: [`sparkline-strip`](../pieces/sparkline-strip/index.html)<br>support-3: [`sparkline-strip`](../pieces/sparkline-strip/index.html) |

| 대안 조각 | 이름 | 데이터 꼴 | 질문 | 고를 때 |
|---|---|---|---|---|
| [`bar-columns-period`](../pieces/bar-columns-period/index.html) | 기간별 세로 막대, 마지막 기간 강조 | time-series | 추이, 비교 | 주·달·분기 합계(건수·금액)의 흐름에서 마지막 한 기간이 결론일 때 |
| [`bar-stacked-periods`](../pieces/bar-stacked-periods/index.html) | 기간별 쌓은 막대 | time-series | 추이, 구성 | 분기·달 같은 기간 합계와 그 안 구성이 함께 바뀌고, 한 계열의 몫이 커지거나 줄어든 것이 결론일 때 |
| [`line-short-points`](../pieces/line-short-points/index.html) | 3-7점 짧은 선 | time-series | 추이 | 비율·단가처럼 수준 값의 짧은 흐름에서 마지막 한 구간의 꺾임이 결론일 때 |
| [`line-step-change`](../pieces/line-step-change/index.html) | 바뀐 시점마다 꺾이는 계단 선 | time-series | 추이 | 바뀌기 전까지 그대로인 값(요금, 단가, 정책, 정원)의 변경 이력에서 가장 큰 변경 한 번이 결론일 때 |
| [`loss-curve-epochs`](../pieces/loss-curve-epochs/index.html) | 검증 손실이 다시 오르는 회차를 강조한 학습·검증 손실 곡선 | time-series | 추이, 편차 | 모델 학습에서 검증 손실이 바닥을 찍고 다시 오르는 지점(조기 종료, 과적합 시작)을 처음 배우는 사람에게 보여 줄 때 |
| [`base-line-step`](../pieces/base-line-step/index.html) | 계단 선 | - | 추이 | 요금이나 인력처럼 특정 시점에만 값이 바뀔 때 |

<a id="slide-proof"></a>

### proof: 근거·사례

| 조합 | 하는 말 | 배치 | 칸마다 조각 |
|---|---|---|---|
| [`oss-bookings-proof`](recipes.md#oss-bookings-proof) | 6월 수주액 50억 원 중 30억 원은 갱신 계약이다 | [`big-number-with-proof`](layouts.md#big-number-with-proof) | number: [`kpi-card-hero`](../pieces/kpi-card-hero/index.html)<br>proof: [`oss-echarts-bar-horizontal`](../pieces/oss-echarts-bar-horizontal/index.html) |

| 대안 조각 | 이름 | 데이터 꼴 | 질문 | 고를 때 |
|---|---|---|---|---|
| [`bar-overlap-prior-period`](../pieces/bar-overlap-prior-period/index.html) | 전기 윤곽 위에 겹친 이번 기 막대 | two-points | 비교, 편차 | 같은 범주를 두 기간으로 보는데 이번 기가 주인공이고 전기를 넘어선 한 항목이 결론일 때 |
| [`block-before-after-halves`](../pieces/block-before-after-halves/index.html) | 좌우 대칭 전후 숫자와 같은 축 위 두 막대 | two-points | 비교, 편차 | 한 지표가 바뀐 전과 후 두 값만으로 결론이 날 때 |
| [`bar-progress-to-target`](../pieces/bar-progress-to-target/index.html) | 100% 목표선까지 달성률 막대 | category-value | 편차, 비교 | 같은 단위 %로 여러 항목이 한 목표에 얼마나 닿았는지 보이고 가장 못 미친 한 곳과 그 모자람이 결론일 때 |
| [`bar-reference-average`](../pieces/bar-reference-average/index.html) | 평균선 위아래로 갈린 막대 | category-value | 편차, 비교 | 기준이 데이터에서 나온 평균·중앙값이고 그 기준에서 가장 크게 처진 한 항목이 결론일 때 |
| [`bar-columns-period`](../pieces/bar-columns-period/index.html) | 기간별 세로 막대, 마지막 기간 강조 | time-series | 추이, 비교 | 주·달·분기 합계(건수·금액)의 흐름에서 마지막 한 기간이 결론일 때 |
| [`oss-plot-arrow`](../pieces/oss-plot-arrow/index.html) | 전후 변화 화살표 | - | 편차, 비교 | 같은 항목의 전후 두 시점 값을 비교할 때 |

<a id="slide-decide"></a>

### decide: 결정 요청

| 조합 | 하는 말 | 배치 | 칸마다 조각 |
|---|---|---|---|
| [`decide-two-options`](recipes.md#decide-two-options) | 두 안을 같은 기준으로 재면 이 안이 앞서고, 그래서 이 안을 승인해 달라는 것임. | [`hero-top-three-below`](layouts.md#hero-top-three-below) | hero: [`compare-weighted-scores`](../pieces/compare-weighted-scores/index.html)<br>support-1: [`compare-numbers-board`](../pieces/compare-numbers-board/index.html) |
| [`decide-with-matrix`](recipes.md#decide-with-matrix) | 선택지는 이렇게 놓이고, 추천은 이것임 | [`note-left-hero-right`](layouts.md#note-left-hero-right) | hero: [`matrix-2x2-position`](../pieces/matrix-2x2-position/index.html) |

| 대안 조각 | 이름 | 데이터 꼴 | 질문 | 고를 때 |
|---|---|---|---|---|
| [`block-two-option-verdict`](../pieces/block-two-option-verdict/index.html) | 두 대안 대칭 숫자와 같은 축 누계 막대 | options | 개념 비교, 비교 | 대안 두 개를 한 기준 수치로 견주고 어느 쪽으로 정했는지와 그 차이가 어디서 생기는지를 보일 때 |
| [`compare-pros-cons`](../pieces/compare-pros-cons/index.html) | 한 안의 장점·단점 두 열 | options | 개념 비교 | 대안 하나를 할지 말지 정할 때, 장점과 단점을 같은 단위(돈, 시간, 사용자 수)로 어림해 어느 쪽이 무거운지가 결론일 때 |
| [`compare-numbers-board`](../pieces/compare-numbers-board/index.html) | 대상 2-3 × 같은 지표, 지표별 막대 | options | 비교, 개념 비교 | 선택지 2-3개를 단위가 다른 지표 여러 개로 나란히 놓고 지표마다 누가 이기는지가 결론일 때 |
| [`block-quadrant-areas`](../pieces/block-quadrant-areas/index.html) | 결론 숫자와 칸 넓이 = 항목 수인 2×2 | matrix | 구성, 개념 비교 | 2×2 분류에서 항목 이름보다 칸별 개수와 한 칸의 몫이 결론일 때 |
| [`branch-rails-diverge`](../pieces/branch-rails-diverge/index.html) | 갈라지는 두 레일 | tree | 개념 비교, 흐름 | 하나의 판정이 어떤 후속 조치를 결정하는지 설명할 때 |
| [`base-bcg-matrix`](../pieces/base-bcg-matrix/index.html) | BCG 매트릭스 | - | 개념 비교 | 시장 성장이 빠른 사업과 경쟁 지위가 강한 사업을 구분할 때 |

<a id="slide-ask"></a>

### ask: 요청

| 조합 | 하는 말 | 배치 | 칸마다 조각 |
|---|---|---|---|
| [`ask-number-plan`](recipes.md#ask-number-plan) | 이만큼을 이 기간 동안 요청하고, 이렇게 나눠 이 순서로 씀. | [`kpi-row-hero-below`](layouts.md#kpi-row-hero-below) | kpi-band: [`segmented-share-bar`](../pieces/segmented-share-bar/index.html)<br>hero: [`timeline-intervals`](../pieces/timeline-intervals/index.html) |

| 대안 조각 | 이름 | 데이터 꼴 | 질문 | 고를 때 |
|---|---|---|---|---|
| [`pie-few-parts`](../pieces/pie-few-parts/index.html) | 2-4 조각 파이 | part-whole | 구성 | 전체를 2-4갈래로 나눈 몫 가운데 반을 넘는 한 갈래가 결론이고 합계 자체는 말하지 않을 때 |
| [`block-share-carveout`](../pieces/block-share-carveout/index.html) | 비율 띠에서 떼어 낸 앞 구간 몫 | part-whole | 구성, 단일 수치, 위계 | 시점·단계 순서가 있는 구성에서 앞쪽 몇 구간이 전체의 큰 몫을 차지함을 보일 때 |
| [`block-split-two`](../pieces/block-split-two/index.html) | 두 몫의 비율 띠와 띠 아래 두 숫자 | part-whole | 구성, 비교, 단일 수치 | 두 경로 중 한쪽이 절반 같은 기준을 넘었다는 것이 결론일 때 |
| [`block-cover-number`](../pieces/block-cover-number/index.html) | 결론 문장과 누계 추이를 붙인 표지 숫자 | single | 단일 수치, 추이 | 덱 표지나 장 구분에서 한 실적을 결론으로 세우고 그 근거 추이까지 한 면에 보일 때 |
| [`kpi-card-hero`](../pieces/kpi-card-hero/index.html) | 큰 숫자 카드 | single | 단일 수치, 추이 | 지표 하나의 이번 기간 값이 결론이고 직전 기간 대비 증감과 한 해 흐름을 한눈에 붙여 보여 줄 때 |
| [`oss-chartist-pie`](../pieces/oss-chartist-pie/index.html) | Chartist 기본 파이 | - | 구성 | 몫 서너 개의 비중을 범례 없이 보일 때 |

<a id="slide-main-trend"></a>

### main-trend: 주 추이

| 조합 | 하는 말 | 배치 | 칸마다 조각 |
|---|---|---|---|
| [`kpi-strip-main-trend`](recipes.md#kpi-strip-main-trend) | 이번 달 지표는 이렇고, 대표 지표는 올해 내내 작년보다 위에 있으며, 이번 달 값은 이렇게 나뉨. | [`dash-kpi-main-side`](layouts.md#dash-kpi-main-side) | hero: [`line-yoy-overlay`](../pieces/line-yoy-overlay/index.html)<br>side-1: [`lollipop-many-categories`](../pieces/lollipop-many-categories/index.html)<br>side-2: [`segmented-share-bar`](../pieces/segmented-share-bar/index.html) |
| [`oss-activity-calendar`](recipes.md#oss-activity-calendar) | 6월 첫 네 주 동안 매주 평일 방문자가 주말보다 많다 | [`two-compare`](layouts.md#two-compare) | side-a: [`oss-echarts-calendar`](../pieces/oss-echarts-calendar/index.html)<br>side-b: [`oss-echarts-line`](../pieces/oss-echarts-line/index.html) |
| [`oss-monthly-visits`](recipes.md#oss-monthly-visits) | 6월 방문자는 1만 명이고 절반은 검색으로 들어온다 | [`hero-left-stack-right`](layouts.md#hero-left-stack-right) | hero: [`oss-echarts-line`](../pieces/oss-echarts-line/index.html)<br>note: [`oss-echarts-donut`](../pieces/oss-echarts-donut/index.html)<br>support: [`oss-echarts-bar-horizontal`](../pieces/oss-echarts-bar-horizontal/index.html) |
| [`oss-reading-week`](recipes.md#oss-reading-week) | 금요일까지 읽은 분량은 80쪽이다 | [`two-compare`](layouts.md#two-compare) | side-a: [`oss-xkcd-bar`](../pieces/oss-xkcd-bar/index.html)<br>side-b: [`oss-xkcd-line`](../pieces/oss-xkcd-line/index.html) |
| [`kpi-then-trend`](recipes.md#kpi-then-trend) | 지금 지표는 이 수준이고, 이 사건 뒤로 이렇게 움직임. | [`kpi-row-hero-below`](layouts.md#kpi-row-hero-below) | kpi-band: [`kpi-tiles-countup`](../pieces/kpi-tiles-countup/index.html)<br>hero: [`line-annotated-event`](../pieces/line-annotated-event/index.html) |

| 대안 조각 | 이름 | 데이터 꼴 | 질문 | 고를 때 |
|---|---|---|---|---|
| [`line-short-points`](../pieces/line-short-points/index.html) | 3-7점 짧은 선 | time-series | 추이 | 비율·단가처럼 수준 값의 짧은 흐름에서 마지막 한 구간의 꺾임이 결론일 때 |
| [`line-step-change`](../pieces/line-step-change/index.html) | 바뀐 시점마다 꺾이는 계단 선 | time-series | 추이 | 바뀌기 전까지 그대로인 값(요금, 단가, 정책, 정원)의 변경 이력에서 가장 큰 변경 한 번이 결론일 때 |
| [`loss-curve-epochs`](../pieces/loss-curve-epochs/index.html) | 검증 손실이 다시 오르는 회차를 강조한 학습·검증 손실 곡선 | time-series | 추이, 편차 | 모델 학습에서 검증 손실이 바닥을 찍고 다시 오르는 지점(조기 종료, 과적합 시작)을 처음 배우는 사람에게 보여 줄 때 |
| [`bar-columns-period`](../pieces/bar-columns-period/index.html) | 기간별 세로 막대, 마지막 기간 강조 | time-series | 추이, 비교 | 주·달·분기 합계(건수·금액)의 흐름에서 마지막 한 기간이 결론일 때 |
| [`surplus-deficit-fill`](../pieces/surplus-deficit-fill/index.html) | 두 선 사이 위·아래 채움 | time-series | 편차, 추이 | 두 계열(유입·유출, 수입·지출, 계획·실적) 가운데 어느 쪽이 위인지가 구간마다 바뀌고, 뒤집힌 구간의 깊이가 결론일 때 |
| [`base-line-step`](../pieces/base-line-step/index.html) | 계단 선 | - | 추이 | 요금이나 인력처럼 특정 시점에만 값이 바뀔 때 |

<a id="slide-breakdown"></a>

### breakdown: 구성 분해

| 조합 | 하는 말 | 배치 | 칸마다 조각 |
|---|---|---|---|
| [`oss-bookings-proof`](recipes.md#oss-bookings-proof) | 6월 수주액 50억 원 중 30억 원은 갱신 계약이다 | [`big-number-with-proof`](layouts.md#big-number-with-proof) | number: [`kpi-card-hero`](../pieces/kpi-card-hero/index.html)<br>proof: [`oss-echarts-bar-horizontal`](../pieces/oss-echarts-bar-horizontal/index.html) |
| [`oss-monthly-visits`](recipes.md#oss-monthly-visits) | 6월 방문자는 1만 명이고 절반은 검색으로 들어온다 | [`hero-left-stack-right`](layouts.md#hero-left-stack-right) | hero: [`oss-echarts-line`](../pieces/oss-echarts-line/index.html)<br>note: [`oss-echarts-donut`](../pieces/oss-echarts-donut/index.html)<br>support: [`oss-echarts-bar-horizontal`](../pieces/oss-echarts-bar-horizontal/index.html) |
| [`flow-of-volume`](recipes.md#flow-of-volume) | 양이 어디서 와서 어디로 가는지 한눈에 보이고, 그중 한 갈래가 결론임. | [`full-bleed-one`](layouts.md#full-bleed-one) | hero: [`sankey-three-stage`](../pieces/sankey-three-stage/index.html) |
| [`breakdown-share-then-shift`](recipes.md#breakdown-share-then-shift) | 지금 구성은 이렇고, 두 시점 사이 몫이 가장 크게 커진 묶음은 이것임. | [`note-left-hero-right`](layouts.md#note-left-hero-right) | note: [`treemap-flat`](../pieces/treemap-flat/index.html)<br>hero: [`composition-shift-two`](../pieces/composition-shift-two/index.html) |

| 대안 조각 | 이름 | 데이터 꼴 | 질문 | 고를 때 |
|---|---|---|---|---|
| [`oss-echarts-donut`](../pieces/oss-echarts-donut/index.html) | 도넛 | - | 구성 | 몫이 서너 개이고 이름은 범례로 충분할 때 |
| [`composition-shift-two`](../pieces/composition-shift-two/index.html) | 두 시점 100% 막대 + 층 잇는 띠 | category-series | 구성, 편차 | 같은 항목 3-6개의 몫이 두 시점 사이에 어떻게 옮겨 갔는지, 특히 한 항목이 몫을 크게 가져간 것이 결론일 때 |
| [`base-semi-donut`](../pieces/base-semi-donut/index.html) | 분과별 대표 의석 | - | 구성 | 소수 집단의 의석 구성과 전체 규모를 함께 보일 때 |
| [`block-treemap-slabs`](../pieces/block-treemap-slabs/index.html) | 윤곽 분할 그림과 1위 비중 숫자 | category-value | 구성, 비교 | 5~10개 항목의 구성에서 한 항목이 전체의 큰 몫을 차지함을 나머지 구성과 함께 보일 때 |
| [`donut-one-slice`](../pieces/donut-one-slice/index.html) | 한 조각 강조 도넛 | - | 구성 | 전체를 이루는 몇 조각 가운데 한 조각의 몫이 결론일 때 |
| [`oss-echarts-bar-stacked`](../pieces/oss-echarts-bar-stacked/index.html) | 누적 막대 | - | 구성, 비교 | 범주마다 합계와 그 구성을 같이 보일 때 |
| [`oss-chartjs-doughnut`](../pieces/oss-chartjs-doughnut/index.html) | Chart.js 기본 도넛 | - | 구성 | 전체를 이루는 몫이 대여섯 개 이하일 때 |

<a id="slide-flow"></a>

### flow: 흐름

| 조합 | 하는 말 | 배치 | 칸마다 조각 |
|---|---|---|---|
| [`oss-visit-conversion`](recipes.md#oss-visit-conversion) | 방문자 100명 중 80명이 안내를 열고 32명이 신청한다 | [`two-compare`](layouts.md#two-compare) | side-a: [`oss-echarts-sankey`](../pieces/oss-echarts-sankey/index.html)<br>side-b: [`oss-echarts-funnel`](../pieces/oss-echarts-funnel/index.html) |
| [`flow-of-volume`](recipes.md#flow-of-volume) | 양이 어디서 와서 어디로 가는지 한눈에 보이고, 그중 한 갈래가 결론임. | [`full-bleed-one`](layouts.md#full-bleed-one) | hero: [`sankey-three-stage`](../pieces/sankey-three-stage/index.html) |

| 대안 조각 | 이름 | 데이터 꼴 | 질문 | 고를 때 |
|---|---|---|---|---|
| [`chord-exchange`](../pieces/chord-exchange/index.html) | 그룹 간 주고받은 양 | links | 흐름, 연결 | 그룹 여러 개가 서로 주고받은 양(인력 이동, 고객 이탈 전환, 부서 간 요청) 가운데 한 쌍 사이가 가장 많다는 것이 결론일 때 |
| [`oss-echarts-sankey`](../pieces/oss-echarts-sankey/index.html) | 생키 | - | 흐름 | 양이 단계를 거쳐 나뉘고 모이는 경로를 보일 때 |
| [`oss-d3-chord`](../pieces/oss-d3-chord/index.html) | 부서 간 이동 코드 도해 | - | 흐름, 연결 | 묶음 사이 양방향 이동이나 교류를 한 장에 보일 때 |
| [`sankey-two-column-shift`](../pieces/sankey-two-column-shift/index.html) | 두 열 사이 옮겨 간 양 | links | 흐름, 편차 | 두 시점·두 분류 사이에서 양이 어디서 어디로 옮겨 갔는지, 특히 한 갈래로 크게 건너간 양이 결론일 때 |
| [`unit-people-funnel`](../pieces/unit-people-funnel/index.html) | 단계마다 줄어드는 사람 줄 | steps | 흐름 | 지원·가입·구매처럼 사람이 단계마다 빠지는 흐름에서 가장 크게 빠진 단계를 짚을 때 |
| [`container-agent-tools`](../pieces/container-agent-tools/index.html) | 묶음 → 실행자 → 도구 | links | 흐름, 연결 | 입력 묶음과 실행자, 사용 가능한 도구의 역할을 설명할 때 |
| [`unit-tokens-routing`](../pieces/unit-tokens-routing/index.html) | 요청 점이 갈래로 나뉨 | links | 흐름, 구성 | 몇 백 건 안쪽 요청이 자동·사람 같은 갈래로 나뉘는 몫을 건수째 보일 때 |
| [`funnel-stage-bars`](../pieces/funnel-stage-bars/index.html) | 단계 세로 단 깔때기, 가장 큰 이탈 강조 | steps | 흐름, 비교 | 가입, 구매, 채용, 수강처럼 단계를 거치며 수가 줄어드는 과정에서 어느 단계 사이가 가장 새는지가 결론일 때. 대시보드 400-700px 칸(높이 200-300)에 끼워도 단이 납작해지지 않음 |

<a id="slide-detail-table"></a>

### detail-table: 상세 표

| 조합 | 하는 말 | 배치 | 칸마다 조각 |
|---|---|---|---|
| [`detail-table-with-sparks`](recipes.md#detail-table-with-sparks) | 지표 가운데 이것만 목표를 벗어났고, 그 지표가 가장 나쁜 곳은 여기임. | [`dash-filter-table-chart`](layouts.md#dash-filter-table-chart) | table: [`spark-table-metrics`](../pieces/spark-table-metrics/index.html)<br>chart: [`lollipop-many-categories`](../pieces/lollipop-many-categories/index.html) |

| 대안 조각 | 이름 | 데이터 꼴 | 질문 | 고를 때 |
|---|---|---|---|---|
| [`spark-table-metrics`](../pieces/spark-table-metrics/index.html) | 지표 여럿 × 기간 표 | - | 단일 수치, 추이 | 지표 4-10개의 기간 흐름을 한 표로 보이면서 목표를 벗어난 지표 하나가 결론일 때 |
| [`compare-numbers-board`](../pieces/compare-numbers-board/index.html) | 대상 2-3 × 같은 지표, 지표별 막대 | options | 비교, 개념 비교 | 선택지 2-3개를 단위가 다른 지표 여러 개로 나란히 놓고 지표마다 누가 이기는지가 결론일 때 |
| [`heatmap-category-matrix`](../pieces/heatmap-category-matrix/index.html) | 범주 × 범주 칸 | matrix | 관계, 비교 | 두 범주의 조합(부서 × 유형, 채널 × 지역) 가운데 한 칸에 몰려 있다는 것이 결론일 때 |
| [`bar-grouped-series`](../pieces/bar-grouped-series/index.html) | 범주별 계열 2-4개 묶은 막대 | category-series | 비교 | 범주 여럿을 계열 2-4개로 나란히 비교하는데 한 범주 안의 벌어짐이 결론일 때 |
| [`compare-weighted-scores`](../pieces/compare-weighted-scores/index.html) | 가중 점수 합 비교판 | options | 개념 비교, 순위 | 선택지 2-4개를 기준 여러 개에 가중치를 매겨 한 점수로 합쳤고, 어느 후보가 몇 점으로 1위인지와 그 점수가 어느 기준에서 왔는지가 결론일 때 |
| [`oss-plot-cell`](../pieces/oss-plot-cell/index.html) | 요일 시간대 셀 히트맵 | - | 비교, 분포 | 요일 × 시간대처럼 두 범주 조합의 크기를 훑을 때 |

<a id="slide-method-note"></a>

### method-note: 방법 주석

| 조합 | 하는 말 | 배치 | 칸마다 조각 |
|---|---|---|---|
| [`finding-number-evidence`](recipes.md#finding-number-evidence) | 이번에 찾은 것은 이것 하나이고, 우연이 아님은 이 반복으로 보이며, 이렇게 셌음. | [`big-number-with-proof`](layouts.md#big-number-with-proof) | number: [`unit-pictograph-one-in-n`](../pieces/unit-pictograph-one-in-n/index.html)<br>proof: [`bar-grouped-series`](../pieces/bar-grouped-series/index.html) |
| [`oss-service-time`](recipes.md#oss-service-time) | 정밀 점검은 일반 점검보다 소요 시간의 편차가 크다 | [`two-compare`](layouts.md#two-compare) | side-a: [`oss-plot-histogram`](../pieces/oss-plot-histogram/index.html)<br>side-b: [`oss-plot-box`](../pieces/oss-plot-box/index.html) |

| 대안 조각 | 이름 | 데이터 꼴 | 질문 | 고를 때 |
|---|---|---|---|---|
| [`ecdf-cumulative`](../pieces/ecdf-cumulative/index.html) | 누적 몫 곡선 | sample | 분포 | 소요 시간·크기 같은 값의 분포에서 기준 몫(90%, 95%)이 어디서 채워지는지가 결론일 때. 서비스 수준 약속, 조치 기한, 응답 시간 백분위 |
| [`tile-grid-repeat-trials`](../pieces/tile-grid-repeat-trials/index.html) | 격자 관찰판 | sample | 분포, 단일 수치 | 동일 입력에 대한 응답의 변동과 빈도를 함께 읽을 때 |
| [`block-arrow-steps`](../pieces/block-arrow-steps/index.html) | 단계 열과 시간축 막대를 잇는 처리 단계 | steps | 과정·구조, 단일 수치 | 3~6단계 과정에서 한 단계가 전체 시간 대부분을 차지한다는 것이 결론일 때 |
| [`flow-steps-loop`](../pieces/flow-steps-loop/index.html) | 한 단계 강조 순환 흐름도 | steps | 과정·구조, 흐름 | 반복되는 업무·운영 주기를 보이면서 그 가운데 한 단계를 이 장의 주제로 짚을 때 |
| [`mermaid-diagram-adapter`](../pieces/mermaid-diagram-adapter/index.html) | Mermaid 글을 테마 입힌 도해로 | steps | 과정·구조 | 이미 Mermaid로 적어 둔 흐름·절차가 있고, 그 가운데 한 마디가 시간·비용·위험을 다 먹는다는 것이 결론일 때. 손 조각에 없는 도해의 출구 |
| [`oss-dagre-flow`](../pieces/oss-dagre-flow/index.html) | dagre 자동 배치 흐름도 | - | 흐름, 연결, 과정·구조 | 좌표 없이 연결 목록만 있는 흐름을 그릴 때 |

<a id="slide-big-statement-proof"></a>

### big-statement-proof: 큰 문장과 근거

| 조합 | 하는 말 | 배치 | 칸마다 조각 |
|---|---|---|---|
| [`big-statement-proof`](recipes.md#big-statement-proof) | 오늘 한 문장은 이것이고, 근거는 이 그림 하나임. | [`statement-over-figure`](layouts.md#statement-over-figure) | figure: [`block-rank-podium`](../pieces/block-rank-podium/index.html) |
| [`oss-member-return`](recipes.md#oss-member-return) | 가입자 10명 중 6명이 다음 달에 다시 방문한다 | [`big-number-with-proof`](layouts.md#big-number-with-proof) | number: [`unit-pictograph-one-in-n`](../pieces/unit-pictograph-one-in-n/index.html)<br>proof: [`oss-echarts-bar`](../pieces/oss-echarts-bar/index.html) |
| [`one-number-proof`](recipes.md#one-number-proof) | 이 숫자 하나가 핵심이고, 근거는 이 비교임. | [`big-number-with-proof`](layouts.md#big-number-with-proof) | number: [`waffle-percent`](../pieces/waffle-percent/index.html)<br>proof: [`bar-single-accent`](../pieces/bar-single-accent/index.html) |

| 대안 조각 | 이름 | 데이터 꼴 | 질문 | 고를 때 |
|---|---|---|---|---|
| [`kpi-strip-status`](../pieces/kpi-strip-status/index.html) | 지표 띠, 증감·추이·목표 미달 표시 | single | 단일 수치, 추이 | 대시보드 맨 위 지표 띠(1240x110)나 옆 세로 띠(200x560)에서 지표 3-6개의 값, 전 기간 대비, 흐름, 목표 미달을 한 번에 보일 때 |
| [`number-with-proof-chips`](../pieces/number-with-proof-chips/index.html) | 숫자 한 장 | single | 단일 수치 | 기준을 통과한 개수를 개별 측정값과 대조할 때 |
| [`scale-contrast-small-vs-large`](../pieces/scale-contrast-small-vs-large/index.html) | 규모 대비 | two-points | 비교, 단일 수치 | 개별 기록의 내용과 전체 보관 규모를 함께 볼 때 |
| [`block-cover-number`](../pieces/block-cover-number/index.html) | 결론 문장과 누계 추이를 붙인 표지 숫자 | single | 단일 수치, 추이 | 덱 표지나 장 구분에서 한 실적을 결론으로 세우고 그 근거 추이까지 한 면에 보일 때 |
| [`document-pile-scale`](../pieces/document-pile-scale/index.html) | 문서 더미 규모 | single | 단일 수치 | 기록물의 실물감과 전체 분량을 함께 보여 줄 때 |
| [`base-progress-bar`](../pieces/base-progress-bar/index.html) | 진행 막대 | - | 단일 수치 | 끝점이 정해진 작업 하나의 완료 비율을 알릴 때 |

<a id="slide-agenda"></a>

### agenda: 목차: 덱 지도와 지금 위치, 오늘 답할 질문

| 대안 조각 | 이름 | 데이터 꼴 | 질문 | 고를 때 |
|---|---|---|---|---|
| [`rising-path-agenda`](../pieces/rising-path-agenda/index.html) | 오르는 길 순서 | steps | 일정, 과정·구조 | 과정의 순서와 지금 있는 곳을 함께 보여 줄 때 |
| [`level-stair-you-are-here`](../pieces/level-stair-you-are-here/index.html) | 단계 계단과 현위치 | steps | 일정, 위계 | 성숙 단계와 지금 도달한 수준을 함께 보여 줄 때 |
| [`journey-map`](../pieces/journey-map/index.html) | 단계 × 행동 + 점수 곡선 | steps | 과정·구조, 일정 | 고객이 거치는 단계마다 조사한 만족도·감정 점수가 있고, 어느 단계에서 가장 크게 꺼지는지가 결론일 때. 점수는 조사 근거가 있을 때만 |
| [`document-stations-five`](../pieces/document-stations-five/index.html) | 문서가 지나는 자리 | steps | 과정·구조, 흐름 | 같은 문서에 처리 흔적이 쌓이는 경로를 설명할 때 |
| [`token-autoregressive-stair`](../pieces/token-autoregressive-stair/index.html) | 자기회귀 토큰 계단 | steps | 과정·구조, 흐름 | 모델이 한 번에 토큰 하나씩 이어 쓰고 그 토큰이 다음 입력이 된다는 원리, 낮은 확률 토큰도 뽑힐 수 있다는 점을 보이는 장 |
| [`base-agenda`](../pieces/base-agenda/index.html) | 목차 장 | - | 과정·구조 | 발표나 회의 시작에 안건과 논의 순서를 공유할 때 |

<a id="slide-summary"></a>

### summary: 요약: 결론 한 문장과 근거 몇 줄

| 조합 | 하는 말 | 배치 | 칸마다 조각 |
|---|---|---|---|
| [`oss-member-return`](recipes.md#oss-member-return) | 가입자 10명 중 6명이 다음 달에 다시 방문한다 | [`big-number-with-proof`](layouts.md#big-number-with-proof) | number: [`unit-pictograph-one-in-n`](../pieces/unit-pictograph-one-in-n/index.html)<br>proof: [`oss-echarts-bar`](../pieces/oss-echarts-bar/index.html) |

| 대안 조각 | 이름 | 데이터 꼴 | 질문 | 고를 때 |
|---|---|---|---|---|
| [`kpi-strip-status`](../pieces/kpi-strip-status/index.html) | 지표 띠, 증감·추이·목표 미달 표시 | single | 단일 수치, 추이 | 대시보드 맨 위 지표 띠(1240x110)나 옆 세로 띠(200x560)에서 지표 3-6개의 값, 전 기간 대비, 흐름, 목표 미달을 한 번에 보일 때 |
| [`block-cover-number`](../pieces/block-cover-number/index.html) | 결론 문장과 누계 추이를 붙인 표지 숫자 | single | 단일 수치, 추이 | 덱 표지나 장 구분에서 한 실적을 결론으로 세우고 그 근거 추이까지 한 면에 보일 때 |
| [`evidence-capture-highlight`](../pieces/evidence-capture-highlight/index.html) | 원문 캡처 위 강조 상자와 확대 판 | single | 단일 수치 | 강의·분석 보고 덱의 증거 장. 논문 표·보고서 단락·도구 화면에서 근거가 적힌 한 자리를 짚고 그 값과 읽는 법을 같이 보일 때 |
| [`gauge-arc-target`](../pieces/gauge-arc-target/index.html) | 반원 호 채움 + 목표 눈금 | single | 단일 수치, 편차 | 값 하나가 목표에 얼마나 다가갔는지, 특히 목표 바로 앞에서 멈췄다는 것이 결론일 때 |
| [`number-with-proof-chips`](../pieces/number-with-proof-chips/index.html) | 숫자 한 장 | single | 단일 수치 | 기준을 통과한 개수를 개별 측정값과 대조할 때 |
| [`oss-plot-arrow`](../pieces/oss-plot-arrow/index.html) | 전후 변화 화살표 | - | 편차, 비교 | 같은 항목의 전후 두 시점 값을 비교할 때 |

<a id="slide-closing"></a>

### closing: 마무리: 맺음 요청 한 문장과 다음 단계

| 대안 조각 | 이름 | 데이터 꼴 | 질문 | 고를 때 |
|---|---|---|---|---|
| [`roadmap-quarter-lanes`](../pieces/roadmap-quarter-lanes/index.html) | 주제 줄 × 분기 칸 로드맵 | intervals | 일정 | 분기 단위로 굵게 잡은 제품·사업 계획에서 이번 분기에 무엇이 몰리는지가 결론일 때 |
| [`timeline-intervals`](../pieces/timeline-intervals/index.html) | 묶음 줄별 기간 막대 + 상태 | intervals | 일정 | 여러 일·캠페인의 기간이 한 해 안에서 어떻게 놓이고 지금 무엇이 돌고 있는지가 결론일 때 |
| [`block-cover-number`](../pieces/block-cover-number/index.html) | 결론 문장과 누계 추이를 붙인 표지 숫자 | single | 단일 수치, 추이 | 덱 표지나 장 구분에서 한 실적을 결론으로 세우고 그 근거 추이까지 한 면에 보일 때 |
| [`kpi-card-hero`](../pieces/kpi-card-hero/index.html) | 큰 숫자 카드 | single | 단일 수치, 추이 | 지표 하나의 이번 기간 값이 결론이고 직전 기간 대비 증감과 한 해 흐름을 한눈에 붙여 보여 줄 때 |
| [`gantt-today-progress`](../pieces/gantt-today-progress/index.html) | 오늘 선 대비 진척 채움 | intervals | 일정, 편차 | 과제 여러 개의 계획 기간과 실제 진척을 오늘 날짜에 맞춰 보이고, 계획보다 늦은 과제(특히 가장 늦은 하나)가 결론일 때 |
| [`base-progress-bar`](../pieces/base-progress-bar/index.html) | 진행 막대 | - | 단일 수치 | 끝점이 정해진 작업 하나의 완료 비율을 알릴 때 |

<a id="slide-quote"></a>

### quote: 인용: 현장 한 마디와 받치는 숫자

| 대안 조각 | 이름 | 데이터 꼴 | 질문 | 고를 때 |
|---|---|---|---|---|
| [`unit-pictograph-one-in-n`](../pieces/unit-pictograph-one-in-n/index.html) | 「10명 중 3명」 사람 아이콘 줄 | single | 단일 수치, 구성 | 표본에서 특정 행동을 하는 사람의 빈도를 말할 때 |
| [`unit-dots-people-share`](../pieces/unit-dots-people-share/index.html) | 점 하나 = 1명 격자, 몫 무리 | part-whole | 구성, 단일 수치 | 한 기수의 실제 인원과 완강 몫을 함께 셀 때 |
| [`unit-parliament-seats`](../pieces/unit-parliament-seats/index.html) | 반원 좌석 | part-whole | 구성, 단일 수치 | 정해진 총 좌석·표 안에서 한 무리가 과반을 넘겼는지 보일 때 |
| [`block-cover-number`](../pieces/block-cover-number/index.html) | 결론 문장과 누계 추이를 붙인 표지 숫자 | single | 단일 수치, 추이 | 덱 표지나 장 구분에서 한 실적을 결론으로 세우고 그 근거 추이까지 한 면에 보일 때 |
| [`evidence-capture-highlight`](../pieces/evidence-capture-highlight/index.html) | 원문 캡처 위 강조 상자와 확대 판 | single | 단일 수치 | 강의·분석 보고 덱의 증거 장. 논문 표·보고서 단락·도구 화면에서 근거가 적힌 한 자리를 짚고 그 값과 읽는 법을 같이 보일 때 |
| [`oss-plot-waffle`](../pieces/oss-plot-waffle/index.html) | 칸 세기 와플 막대 | - | 비교 | 건수처럼 셀 수 있는 양을 몇 개 범주로 비교할 때 |

<a id="slide-statement"></a>

### statement: 한 문장: 큰 문장 하나와 근거 띠

| 대안 조각 | 이름 | 데이터 꼴 | 질문 | 고를 때 |
|---|---|---|---|---|
| [`kpi-strip-status`](../pieces/kpi-strip-status/index.html) | 지표 띠, 증감·추이·목표 미달 표시 | single | 단일 수치, 추이 | 대시보드 맨 위 지표 띠(1240x110)나 옆 세로 띠(200x560)에서 지표 3-6개의 값, 전 기간 대비, 흐름, 목표 미달을 한 번에 보일 때 |
| [`number-with-proof-chips`](../pieces/number-with-proof-chips/index.html) | 숫자 한 장 | single | 단일 수치 | 기준을 통과한 개수를 개별 측정값과 대조할 때 |
| [`scale-contrast-small-vs-large`](../pieces/scale-contrast-small-vs-large/index.html) | 규모 대비 | two-points | 비교, 단일 수치 | 개별 기록의 내용과 전체 보관 규모를 함께 볼 때 |
| [`block-cover-number`](../pieces/block-cover-number/index.html) | 결론 문장과 누계 추이를 붙인 표지 숫자 | single | 단일 수치, 추이 | 덱 표지나 장 구분에서 한 실적을 결론으로 세우고 그 근거 추이까지 한 면에 보일 때 |
| [`document-pile-scale`](../pieces/document-pile-scale/index.html) | 문서 더미 규모 | single | 단일 수치 | 기록물의 실물감과 전체 분량을 함께 보여 줄 때 |
| [`base-progress-bar`](../pieces/base-progress-bar/index.html) | 진행 막대 | - | 단일 수치 | 끝점이 정해진 작업 하나의 완료 비율을 알릴 때 |

## 2. 그림 1개: 질문 × 데이터 꼴

질문은 그림이 답하는 물음이고, 데이터 꼴은 가진 데이터의 모양이다. 칸의 조각은 그 질문에 답하고 그 꼴의 데이터를 받는다. 데이터 꼴이 비어 있는 조각은 `-` 줄에 있다. 조각 설명은 [catalog.md](catalog.md)에 있다.

| 데이터 꼴 | 뜻 |
|---|---|
| `category-value` | 범주 + 값 |
| `category-series` | 범주 + 계열 여럿 |
| `two-points` | 항목 + 두 시점·두 값 |
| `time-series` | 시간 + 값(계열) |
| `part-whole` | 부분과 전체 |
| `sample` | 표본 값 다수 |
| `xy` | 항목 + 수치 둘 이상 |
| `matrix` | 범주 × 범주 + 값 |
| `links` | 출발 + 도착(+ 양) |
| `tree` | 부모와 자식 |
| `intervals` | 항목 + 시작 + 끝 |
| `steps` | 순서 있는 단계 |
| `blocks` | 구성 요소와 포함 관계 |
| `options` | 대안 × 기준 |
| `single` | 값 1개(+ 기준) |
| `geo` | 지역 + 값 |

### 비교 · Comparison (102)

- `category-value`: `bar-progress-to-target`, `bar-ranked-top-n`, `bar-reference-average`, `block-bars-bleed`, `block-rank-podium`, `block-treemap-slabs`, `table-risk-register`, `unit-blocks-two-languages`, `unit-isotype-bars`, `unit-waffle-multiples`
- `category-series`: `bar-grouped-series`, `block-grouped-poster`, `mirror-tree-compare`, `population-pyramid`, `radar-two-profiles`, `stacked-bar-totals`, `unit-icon-stack-groups`
- `two-points`: `balance-scale-equal`, `bar-overlap-prior-period`, `block-before-after-halves`, `compare-two-conditions-score`, `illustrated-price-stack`, `scale-contrast-small-vs-large`
- `time-series`: `bar-columns-period`, `line-index-rebased`, `small-multiples-lines`
- `part-whole`: `anatomy-value-cross-section`, `block-columns-share`, `block-split-two`, `unit-dots-two-groups`
- `sample`: `box-plot-groups`
- `xy`: `bubble-three-measures`, `parallel-coordinates`
- `matrix`: `heatmap-category-matrix`, `numpy-slicing-view`, `table-before-after`, `table-pivot-totals`, `table-sources`
- `intervals`: `error-bars-ci`
- `steps`: `block-funnel-slabs`, `funnel-stage-bars`
- `options`: `block-two-option-verdict`, `compare-numbers-board`, `table-band-header-options`, `table-benchmark-matrix`, `table-pricing-plans`, `three-trees-scope`
- `geo`: `cartogram-dorling`, `unit-tile-map-dots`
- `-`: `bar-hatched-forecast`, `bar-print-direct-label`, `bar-single-accent`, `base-bar-3d`, `base-highlight-table`, `base-proportional-symbol`, `base-tally`, `base-word-cloud`, `before-after-split`, `compare-two-columns`, `diverging-bar-baseline`, `dot-strip-distribution`, `dumbbell-gap`, `funnel-stage-drop`, `kpi-tiles-countup`, `line-many-one-highlight`, `line-yoy-overlay`, `lollipop-many-categories`, `oss-chartist-bar`, `oss-chartjs-bar`, `oss-chartjs-bubble`, `oss-chartjs-polar`, `oss-chartjs-radar`, `oss-echarts-bar`, `oss-echarts-bar-grouped`, `oss-echarts-bar-horizontal`, `oss-echarts-bar-stacked`, `oss-echarts-boxplot`, `oss-echarts-bubble`, `oss-echarts-funnel`, `oss-echarts-heatmap`, `oss-echarts-line-multi`, `oss-echarts-parallel`, `oss-echarts-radar`, `oss-frappe-mixed`, `oss-mermaid-quadrant`, `oss-plot-arrow`, `oss-plot-box`, `oss-plot-cell`, `oss-plot-facet`, `oss-plot-tick`, `oss-plot-waffle`, `oss-rough-bar`, `oss-xkcd-bar`, `oss-xkcd-radar`, `slope-before-after`, `stacked-bar-100`, `table-base-numeric`, `table-delta-arrows`
- `line`: `missing-value-handling`
- `sequence`: `numpy-vectorize-loop`
- `들여쓴 계층 표와 부모 구간 안에 이어지는 구성비 캡슐`: `table-tree-rollup`
- `문항별 척도 비율 열과 만족선에 맞춘 갈림 막대`: `table-survey-distribution`

### 순위 · Ranking (17)

- `category-value`: `bar-ranked-top-n`, `block-bars-bleed`, `block-pyramid-levels`, `block-rank-podium`, `feature-importance-ranked`, `table-risk-register`, `table-top-n-detail`
- `steps`: `scale-ladder-five`
- `options`: `compare-weighted-scores`
- `-`: `bar-print-direct-label`, `bar-single-accent`, `base-bar-race`, `bump-rank-change`, `lollipop-many-categories`, `oss-echarts-bar-horizontal`, `pareto-cumulative`
- `ranked`: `table-scoreboard`

### 편차 · Deviation (43)

- `category-value`: `bar-progress-to-target`, `bar-reference-average`, `block-bridge-steps`, `block-kpi-fill`, `radial-bar-goals`, `unit-tally-target`
- `category-series`: `composition-shift-two`, `diverging-likert-stacked`
- `two-points`: `balance-scale-equal`, `bar-overlap-prior-period`, `block-before-after-halves`, `block-period-shift`, `illustrated-price-stack`, `unit-dots-before-after`
- `time-series`: `bar-net-change-periods`, `line-control-band`, `loss-curve-epochs`, `surplus-deficit-fill`
- `part-whole`: `block-diverging-halves`
- `sample`: `histogram-threshold-tail`
- `xy`: `calibration-curve`, `learning-curve-gap`, `treemap-change-color`
- `links`: `sankey-two-column-shift`
- `intervals`: `ci-forest-rows`, `gantt-today-progress`
- `steps`: `before-after-steps`
- `options`: `same-input-three-runs`
- `single`: `block-progress-cover`, `block-target-fill`, `gauge-arc-target`
- `-`: `base-spine`, `before-after-split`, `bullet-target-progress`, `diverging-bar-baseline`, `dumbbell-gap`, `line-actual-vs-plan`, `oss-plot-arrow`, `oss-plot-difference`, `table-delta-arrows`, `table-financial-subtotals`, `waterfall-bridge`
- `scatter`: `prediction-error-diagonal`

### 추이 · Change over time (70)

- `category-value`: `table-scorecard-rag`
- `two-points`: `block-period-shift`
- `time-series`: `area-stacked-total`, `bar-columns-period`, `bar-net-change-periods`, `bar-stacked-periods`, `calendar-heatmap-days`, `candlestick-ohlc`, `forecast-fan-band`, `horizon-many-series`, `line-control-band`, `line-index-rebased`, `line-short-points`, `line-step-change`, `loss-curve-epochs`, `small-multiples-lines`, `sparkline-strip`, `streamgraph-many`, `surplus-deficit-fill`, `table-period-summary`, `unit-calendar-dots`, `unit-columns-over-time`, `unit-retention-dots`, `window-rolling-mean`
- `sample`: `ridgeline-groups`
- `xy`: `connected-scatter-path`, `learning-curve-gap`
- `matrix`: `cohort-retention-grid`
- `links`: `alluvial-membership-shift`
- `tree`: `model-lineage-tree`
- `steps`: `mountain-steps`
- `single`: `block-cover-number`, `kpi-card-hero`, `kpi-strip-status`
- `geo`: `tile-map-sparklines`
- `-`: `area-stacked-share`, `bar-hatched-forecast`, `base-control-chart`, `base-kagi`, `base-line-step`, `base-point-figure`, `base-spiral`, `bump-rank-change`, `line-actual-vs-plan`, `line-annotated-event`, `line-many-one-highlight`, `line-yoy-overlay`, `oss-chartist-line`, `oss-chartjs-line`, `oss-d3-streamgraph`, `oss-echarts-area`, `oss-echarts-area-stacked`, `oss-echarts-candlestick`, `oss-echarts-line`, `oss-echarts-line-multi`, `oss-echarts-themeriver`, `oss-frappe-heatmap`, `oss-frappe-mixed`, `oss-mermaid-timeline`, `oss-plot-difference`, `oss-plot-facet`, `oss-plot-stack-normalize`, `oss-uplot-band`, `oss-uplot-dense-line`, `oss-xkcd-line`, `slope-before-after`, `spark-table-metrics`
- `line`: `validation-curve-sweet`
- `series`: `dual-axis-bar-line`, `log-scale-compare`

### 구성 · Part-to-whole (90)

- `category-value`: `block-treemap-slabs`, `treemap-flat`, `unit-waffle-multiples`
- `category-series`: `composition-shift-two`, `mirror-tree-compare`, `stacked-bar-totals`, `unit-icon-stack-groups`, `unit-people-pyramid`
- `two-points`: `unit-dots-before-after`
- `time-series`: `area-stacked-total`, `bar-stacked-periods`, `streamgraph-many`
- `part-whole`: `anatomy-value-cross-section`, `block-columns-share`, `block-diverging-halves`, `block-share-carveout`, `block-split-two`, `checklist-defs`, `pie-few-parts`, `train-val-test-split`, `unit-dots-people-share`, `unit-dots-two-groups`, `unit-parliament-seats`, `unit-venn-dots`, `venn-sets-overlap`
- `xy`: `bias-variance-tradeoff`, `treemap-change-color`
- `matrix`: `block-mosaic-two-ratios`, `block-quadrant-areas`, `confusion-matrix-counts`, `marimekko-two-ratios`, `table-booktabs-text`, `table-checklist-status`, `table-pivot-totals`, `table-raci`
- `links`: `fanout-return-ledger`, `unit-tokens-routing`
- `tree`: `branch-tree-values`, `circle-packing`, `radial-tree-taxonomy`, `sunburst-levels`, `unit-org-people`
- `intervals`: `block-agenda-steps`
- `steps`: `groupby-split-apply-combine`, `value-chain-chevrons`
- `blocks`: `anatomy-split-pieces`, `block-layer-stack`, `doc-shape-icon-set`, `folder-anatomy-three`, `formula-term-levers`
- `single`: `chapter-takeaways-list`, `unit-pictograph-one-in-n`
- `geo`: `unit-seat-map`
- `-`: `area-stacked-share`, `base-pie-of-pie`, `base-semi-donut`, `base-upset`, `donut-one-slice`, `oss-chartist-pie`, `oss-chartjs-doughnut`, `oss-chartjs-pie`, `oss-chartjs-polar`, `oss-d3-pack`, `oss-d3-streamgraph`, `oss-echarts-area-stacked`, `oss-echarts-bar-stacked`, `oss-echarts-donut`, `oss-echarts-pie`, `oss-echarts-sunburst`, `oss-echarts-themeriver`, `oss-echarts-treemap`, `oss-frappe-percentage`, `oss-mermaid-pie`, `oss-mermaid-sankey`, `oss-plot-stack-normalize`, `oss-xkcd-pie`, `pareto-cumulative`, `sankey-three-stage`, `segmented-share-bar`, `stacked-bar-100`, `table-financial-subtotals`, `treemap-nested`, `waffle-percent`, `waterfall-bridge`
- `hierarchy`: `icicle-levels`
- `table`: `raw-table-row-flag`
- `ternary`: `ternary-shares`
- `들여쓴 계층 표와 부모 구간 안에 이어지는 구성비 캡슐`: `table-tree-rollup`
- `문항별 척도 비율 열과 만족선에 맞춘 갈림 막대`: `table-survey-distribution`
- `품목 명세 · 정산 줄과 총액까지 이어 쌓는 누적 금액 캡슐`: `table-quote-invoice`

### 분포 · Distribution (58)

- `category-value`: `cone-funnel-select-one`, `feature-importance-ranked`
- `category-series`: `diverging-likert-stacked`, `population-pyramid`, `unit-people-pyramid`
- `time-series`: `calendar-heatmap-days`, `candlestick-ohlc`, `unit-calendar-dots`, `unit-incident-dots`
- `sample`: `box-plot-groups`, `ecdf-cumulative`, `histogram-threshold-tail`, `kde-overlap-groups`, `ridgeline-groups`, `tile-grid-repeat-trials`, `unit-dot-histogram`, `violin-groups`
- `xy`: `anscombe-same-stats`, `decision-boundary-2d`, `embedding-space-map`, `hexbin-density`, `joint-scatter-marginals`, `qq-plot-normal`, `residual-plot`
- `matrix`: `pairplot-matrix`, `unit-matrix-dots`
- `intervals`: `boxen-tails`, `ci-forest-rows`, `error-bars-ci`
- `geo`: `choropleth-regions`
- `-`: `base-frequency-polygon`, `base-raincloud`, `base-range-bar`, `dot-strip-distribution`, `heatmap-week-hour`, `histogram-median`, `oss-chartjs-scatter`, `oss-echarts-boxplot`, `oss-echarts-calendar`, `oss-echarts-candlestick`, `oss-echarts-heatmap`, `oss-echarts-scatter`, `oss-frappe-heatmap`, `oss-mermaid-quadrant`, `oss-plot-beeswarm`, `oss-plot-box`, `oss-plot-cell`, `oss-plot-density`, `oss-plot-hexbin`, `oss-plot-histogram`, `oss-plot-tick`, `oss-uplot-band`, `scatter-quadrant`
- `area`: `contour-levels`
- `distribution`: `silhouette-clusters`, `stem-and-leaf`
- `geo-points`: `bubble-map-points`
- `radial`: `polar-wind-rose`

### 관계 · Relationship (49)

- `part-whole`: `unit-venn-dots`, `venn-sets-overlap`
- `sample`: `rag-retrieve-attach`
- `xy`: `anscombe-same-stats`, `bias-variance-tradeoff`, `bubble-three-measures`, `calibration-curve`, `connected-scatter-path`, `decision-boundary-2d`, `embedding-space-map`, `hexbin-density`, `joint-scatter-marginals`, `parallel-coordinates`, `regression-ci-band`, `residual-plot`, `scatter-trend-outliers`
- `matrix`: `attention-heatmap`, `clustermap-reordered`, `correlogram-matrix`, `heatmap-category-matrix`, `hinton-matrix`, `pairplot-matrix`, `payoff-matrix-2x2`, `permission-matrix-ramp`, `unit-matrix-dots`
- `links`: `bipartite-usage`, `ego-network-rings`, `network-clusters`, `network-hub`
- `blocks`: `formula-term-levers`
- `-`: `base-quadrant-scatter`, `base-surface-3d`, `matrix-2x2-position`, `oss-chartjs-bubble`, `oss-chartjs-scatter`, `oss-echarts-bubble`, `oss-echarts-graph`, `oss-echarts-parallel`, `oss-echarts-scatter`, `oss-mermaid-class`, `oss-mermaid-er`, `oss-plot-density`, `oss-plot-hexbin`, `oss-plot-regression`, `scatter-quadrant`, `sequence-two-lifelines`
- `line`: `partial-dependence-ice`, `roc-pr-curves`
- `small-multiples`: `overfit-underfit-three`

### 흐름 · Flow (58)

- `category-value`: `cone-funnel-select-one`
- `time-series`: `unit-retention-dots`
- `links`: `alluvial-membership-shift`, `chord-exchange`, `container-agent-tools`, `dfd-boundary-flow`, `fanout-return-ledger`, `git-branch-rails`, `retrieval-two-lanes-merge`, `sankey-two-column-shift`, `unit-people-network`, `unit-tokens-routing`
- `tree`: `branch-rails-diverge`, `decision-tree-leaves`, `decision-tree-splits`, `query-plan-tree`
- `steps`: `agent-tool-loop-spiral`, `approval-pin-curve`, `block-funnel-slabs`, `document-stations-five`, `etl-pipeline-stages`, `flow-steps-loop`, `funnel-stage-bars`, `gate-pipeline-stages`, `input-agent-checklist`, `loop-reject-retry`, `object-pipeline-fail-step`, `process-steps-linear`, `prompt-chain-handoff`, `sklearn-pipeline-flow`, `snake-steps`, `token-autoregressive-stair`, `unit-people-funnel`, `unit-queue-dots`, `waveform-to-document`, `wiring-input-model-output`
- `-`: `funnel-stage-drop`, `oss-d3-chord`, `oss-dagre-flow`, `oss-echarts-sankey`, `oss-mermaid-flowchart`, `oss-mermaid-gitgraph`, `oss-mermaid-journey`, `oss-mermaid-sankey`, `oss-mermaid-sequence`, `oss-mermaid-state`, `oss-plot-vector`, `oss-rough-flow`, `sankey-three-stage`, `sequence-two-lifelines`, `swimlane-handoff`
- `fanout`: `orchestrator-fanout-return`
- `flow`: `parallel-categories`
- `grid`: `vector-field`
- `lanes`: `memory-read-write`
- `metro`: `metro-concept-lines`
- `sequence`: `sequence-multi-party`
- `stages`: `table-funnel-steps`

### 연결 · Connection (33)

- `matrix`: `adjacency-matrix`, `attention-heatmap`
- `links`: `arc-ordered-links`, `bipartite-usage`, `causal-loop-rings`, `chord-exchange`, `concept-map-links`, `container-agent-tools`, `dag-critical-path`, `ego-network-rings`, `er-diagram`, `icon-mapping-left-right`, `network-clusters`, `network-hub`, `neural-net-layers`, `retrieval-two-lanes-merge`, `unit-people-network`, `wardley-map`, `wiring-orthogonal-board`
- `tree`: `branch-tree-values`, `orchestrator-three-lines`
- `blocks`: `architecture-components`, `bus-spine-architecture`, `hub-ring-roles`, `mcp-host-servers`, `trust-zone-topology`
- `-`: `base-edge-bundling`, `base-hive-plot`, `oss-d3-chord`, `oss-dagre-flow`, `oss-echarts-graph`, `oss-mermaid-block`
- `metro`: `metro-concept-lines`

### 위계 · Hierarchy (35)

- `category-value`: `block-pyramid-levels`
- `part-whole`: `block-share-carveout`
- `matrix`: `locator-minimap-grid`
- `tree`: `circle-packing`, `cluster-dendrogram`, `decision-tree-leaves`, `decision-tree-splits`, `estimator-choice-map`, `fishbone-causes`, `folder-tree-indent`, `mindmap-branches`, `model-lineage-tree`, `orchestrator-three-lines`, `org-reporting-tree`, `query-plan-tree`, `radial-tree-taxonomy`, `sunburst-levels`, `tree-dendrogram`, `unit-org-people`
- `steps`: `level-stair-you-are-here`, `scale-ladder-five`
- `blocks`: `arch-dome-environment`, `hub-ring-roles`, `nest-concentric-scope`, `window-boundary-in-out`
- `-`: `base-pyramid`, `layered-architecture`, `oss-d3-pack`, `oss-d3-tree-radial`, `oss-echarts-sunburst`, `oss-echarts-tree`, `oss-echarts-treemap`, `oss-mermaid-class`, `oss-mermaid-mindmap`, `treemap-nested`

### 공간 · Spatial (17)

- `matrix`: `locator-minimap-grid`
- `blocks`: `window-boundary-in-out`
- `geo`: `cartogram-dorling`, `choropleth-regions`, `floor-zone-map`, `tile-grid-map`, `tile-map-sparklines`, `unit-seat-map`, `unit-tile-map-dots`
- `-`: `base-contour-map`, `base-dot-density-map`, `base-flow-map`, `base-heat-density-map`, `heatmap-week-hour`, `oss-plot-vector`, `oss-plot-voronoi`
- `field`: `gradient-descent-contour`

### 일정 · Schedule (25)

- `time-series`: `unit-incident-dots`
- `matrix`: `table-changelog`
- `intervals`: `agent-trace-spans`, `block-agenda-steps`, `block-phase-timeline`, `day-axis-automation`, `gantt-today-progress`, `roadmap-quarter-lanes`, `timeline-intervals`
- `steps`: `journey-map`, `kanban-board`, `level-stair-you-are-here`, `rising-path-agenda`, `timeline-vertical-roadmap`, `unit-checklist-progress`
- `single`: `block-progress-cover`
- `-`: `gantt-lanes`, `oss-echarts-calendar`, `oss-mermaid-gantt`, `oss-mermaid-gitgraph`, `oss-mermaid-timeline`, `timeline-milestones`
- `calendar`: `table-calendar-month`
- `timeline`: `table-gantt-grid`, `table-timetable`

### 과정·구조 · Process and structure (108)

- `time-series`: `window-rolling-mean`
- `part-whole`: `checklist-defs`, `train-val-test-split`
- `sample`: `rag-retrieve-attach`
- `matrix`: `columnar-vs-row-store`, `concat-axis-union`, `data-leakage-split`, `groupby-agg-vs-transform`, `join-types-four`, `kfold-cv-grid`, `numpy-broadcasting`, `numpy-shape-axes`, `numpy-slicing-view`, `reshape-stack-unstack`, `reshape-wide-long`, `rubric-score-levels`, `table-raci`
- `links`: `causal-loop-rings`, `concept-map-links`, `dag-critical-path`, `dfd-boundary-flow`, `er-diagram`, `git-branch-rails`, `neural-net-layers`, `wiring-orthogonal-board`
- `tree`: `decision-diamond-flow`, `decision-tree-splits`, `estimator-choice-map`, `fishbone-causes`, `query-plan-tree`
- `intervals`: `agent-trace-spans`
- `steps`: `agent-tool-loop-spiral`, `approval-pin-curve`, `before-after-steps`, `block-arrow-steps`, `document-stations-five`, `etl-pipeline-stages`, `flow-steps-loop`, `gate-pipeline-stages`, `groupby-split-apply-combine`, `input-agent-checklist`, `journey-map`, `kanban-board`, `lazy-query-plan`, `loop-reject-retry`, `mermaid-diagram-adapter`, `mountain-steps`, `object-pipeline-fail-step`, `process-steps-linear`, `prompt-chain-handoff`, `rising-path-agenda`, `sklearn-pipeline-flow`, `snake-steps`, `state-machine-exception`, `timeline-vertical-roadmap`, `token-autoregressive-stair`, `token-split-chips`, `unit-checklist-progress`, `unit-queue-dots`, `value-chain-chevrons`, `waveform-to-document`, `wiring-input-model-output`
- `blocks`: `anatomy-split-pieces`, `arch-dome-environment`, `architecture-components`, `block-layer-stack`, `bus-spine-architecture`, `folder-anatomy-three`, `mcp-host-servers`, `prompt-template-card`, `trust-zone-topology`
- `options`: `blocked-input-gate`, `permission-barrier-lanes`
- `single`: `callout-takeaway-box`, `chapter-takeaways-list`, `definition-box`
- `-`: `base-agenda`, `base-packet`, `base-requirement`, `base-use-case`, `layered-architecture`, `oss-dagre-flow`, `oss-echarts-funnel`, `oss-mermaid-block`, `oss-mermaid-class`, `oss-mermaid-er`, `oss-mermaid-flowchart`, `oss-mermaid-gantt`, `oss-mermaid-journey`, `oss-mermaid-kanban`, `oss-mermaid-mindmap`, `oss-mermaid-sequence`, `oss-mermaid-state`, `oss-rough-flow`, `process-one-manual`, `sequence-two-lifelines`, `swimlane-handoff`, `timeline-milestones`
- `field`: `gradient-descent-contour`
- `flow`: `index-alignment-nan`, `join-row-explosion`, `neuron-weighted-sum`, `tensor-shape-pipeline`
- `line`: `missing-value-handling`
- `scatter`: `vector-angle-cosine`
- `sequence`: `numpy-vectorize-loop`, `sequence-multi-party`
- `timeline`: `join-semi-anti-asof`

### 개념 비교 · Concept comparison (52)

- `category-series`: `mirror-tree-compare`
- `two-points`: `compare-two-conditions-score`, `photo-pair-verdict`, `source-vs-rendered-pair`
- `xy`: `decision-boundary-2d`
- `matrix`: `block-quadrant-areas`, `columnar-vs-row-store`, `confusion-matrix-counts`, `data-leakage-split`, `join-types-four`, `payoff-matrix-2x2`, `permission-matrix-ramp`, `reshape-wide-long`, `rubric-score-levels`, `swot-four-lists`, `table-booktabs-text`, `table-glossary`, `table-spec-sheet`
- `links`: `icon-mapping-left-right`, `wardley-map`
- `tree`: `branch-rails-diverge`, `decision-diamond-flow`
- `steps`: `lazy-query-plan`
- `blocks`: `nest-concentric-scope`, `prompt-template-card`, `showcase-three-devices`, `venn-concept`
- `options`: `block-two-option-verdict`, `blocked-input-gate`, `compare-numbers-board`, `compare-pros-cons`, `compare-weighted-scores`, `permission-barrier-lanes`, `same-input-three-runs`, `table-band-header-options`, `table-feature-check`, `table-pricing-plans`, `three-trees-scope`
- `single`: `callout-takeaway-box`, `definition-box`
- `-`: `base-bcg-matrix`, `base-business-model-canvas`, `base-cynefin`, `base-five-forces`, `base-harvey-ball`, `base-risk-matrix`, `base-swot`, `compare-two-columns`, `matrix-2x2-position`, `oss-mermaid-quadrant`
- `line`: `roc-pr-curves`
- `small-multiples`: `overfit-underfit-three`

### 단일 수치 · Single number (34)

- `category-value`: `block-bridge-steps`, `block-kpi-fill`, `radial-bar-goals`, `table-scorecard-rag`
- `two-points`: `scale-contrast-small-vs-large`
- `time-series`: `table-period-summary`
- `part-whole`: `block-share-carveout`, `block-split-two`, `unit-dots-people-share`, `unit-parliament-seats`
- `sample`: `tile-grid-repeat-trials`
- `matrix`: `kfold-cv-grid`
- `steps`: `block-arrow-steps`, `token-split-chips`
- `single`: `block-cover-number`, `block-target-fill`, `document-pile-scale`, `evidence-capture-highlight`, `gauge-arc-target`, `kpi-card-hero`, `kpi-strip-status`, `number-with-proof-chips`, `unit-pictograph-one-in-n`
- `-`: `base-progress-bar`, `bullet-target-progress`, `oss-echarts-gauge`, `spark-table-metrics`, `table-base-numeric`, `waffle-percent`
- `flow`: `neuron-weighted-sum`, `tensor-shape-pipeline`
- `scatter`: `vector-angle-cosine`
- `table`: `raw-table-row-flag`
- `품목 명세 · 정산 줄과 총액까지 이어 쌓는 누적 금액 캡슐`: `table-quote-invoice`
