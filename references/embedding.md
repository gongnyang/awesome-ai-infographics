# 조각 끼우는 법 · Embedding

색인에서 `scripts/build-docs.mjs`로 만든 문서다. 손으로 고치지 않는다.

조각은 복사하지 않고 iframe으로 끼운다. 데이터, 테마, 색은 주소로 넘긴다. 조각 하나의 데이터 키와 주소 꼴은 `node scripts/find.mjs --piece <slug>`가 알려 준다.

```text
$ node scripts/find.mjs --piece histogram-threshold-tail
끼우는 주소: pieces/histogram-threshold-tail/index.html?embed=1&bare=1&static=1&theme=<blue|fintech|glow|news|plain>#data=<encodeURIComponent(JSON)>
  #data= 객체는 데이터 블록에 얕게 덮어씀(같은 키 통째 교체). tokens 키로 색 덮어쓰기. bare=1 은 제목·각주 숨김
```

## 주소 꼴

```text
pieces/<slug>/index.html?embed=1&bare=1&static=1&theme=<테마>#data=<encodeURIComponent(JSON)>
```

| 옵션 | 뜻 | 받는 조각 |
|---|---|---|
| `embed=1` | 무대가 iframe 창을 채우고 창 비율을 따른다. 바깥 여백이 없다. | 전부 |
| `bare=1` | 조각의 제목, kicker, 각주를 숨기고 그림만 남긴다. 장 제목은 덱이 쓴다. | 전부 |
| `static=1` | 등장 움직임 없이 끝 상태로 그린다. 인쇄, PDF, 캡처에 쓴다. `prefers-reduced-motion`에서도 끝 상태다. | 전부 |
| `theme=<이름>` | 테마를 고른다. `glow`, `fintech`, `news`, `plain`. 데이터의 `"theme"` 키로도 준다. | 테마를 받는 조각 228개 |
| `calm=1` | 보조 칸용. 강조 면을 테마의 중립 색으로 바꾸고 강조 숫자를 줄인다. 데이터의 `"calm": true`로도 준다. | 테마를 받는 조각 228개 |
| `#data=` | JSON 객체를 데이터 블록 위에 얕게 덮는다. 같은 키는 통째로 바뀐다. 해석에 실패하면 원래 데이터로 그린다. | 전부 |

테마를 받는 조각은 `#data=`가 오면 본보기 글 키(`title`, `kicker`, `note`, `source`, `unit` 등)를 비우고 넘긴 값만 쓴다.

## 테마

| 테마 | 꼴 | `--bg` | `--ink` | `--accent` |
|---|---|---|---|---|
| `glow` | 검은 바탕, 강조는 빛줄기 | `#010102` | `#F7F8F8` | `#828FFF` |
| `fintech` | 옅은 청회색 바탕과 흰 판, 강조는 그라디언트 면. 기본 테마 | `#F4F4F2` | `#111111` | `#111111` |
| `news` | 흰 지면, 강조는 진분홍 단색 면 | `#FFFFFF` | `#0D2B33` | `#C81E5B` |
| `plain` | 그림자와 질감이 없는 평면 | `#F4F5F7` | `#111318` | `#2448F5` |

테마 파일은 `kit/themes/<이름>.css`이고 기본은 `fintech`다. 테마를 받는 조각은 228개, 받지 않는 조각은 248개다. 갈래별로 보면 다음과 같다.

| 갈래 | 개수 | `theme=` | `calm=1` | `tokens` |
|---|---|---|---|---|
| 테마를 바꿔 쓰는 조각 | 228 | 받음 | 받음 | 받음 |
| 블록 포스터 | 24 | 무시 | 무시 | 받음 |
| 낱개 표식 | 25 | 무시 | 무시 | 받음 |
| 덱 인포그래픽 | 48 | 무시 | 무시 | 받음 |
| 초기 조각 | 151 | 무시 | 무시 | 받음 |

루트의 권장 테마 `a-glow`, `b-fintech`, `c-news`는 위 테마 파일을 가리킨다. `d-block`은 블록 포스터 조각, `e-unit`은 낱개 표식 조각으로 장을 채우라는 뜻이다.

## tokens로 색 덮기

`#data=` 객체의 `tokens` 키는 조각 `:root`의 CSS 변수를 덮는다. 키는 `--`로 시작하는 이름이어야 한다.

| 변수 | 뜻 |
|---|---|
| `--bg` | 무대 바탕 |
| `--surface` | 칸과 패널 바탕 |
| `--ink` | 본문 글자와 축 |
| `--muted` | 보조 글자, 눈금, 강조 아닌 도형 |
| `--accent` | 강조 1색 |
| `--accent-2` | 둘째 계열이 꼭 필요할 때만 |
| `--line` | 선 굵기 기준 |
| `--font` | 글꼴 묶음 |

- 한 장의 조각에는 같은 tokens를 넣는다. `--bg`를 바꾸면 `--ink`와 `--muted`도 같이 바꾼다.
- 테마를 받는 조각은 테마를 먼저 고르고 tokens는 바탕을 맞추는 데만 쓴다(예: `{"--bg": "#FFFFFF"}`). 테마 파일이 강조 변수(`--mark-focus`, `--focus-1`부터 `--focus-5`)를 따로 정하므로 `--accent`만 바꿔서는 강조색이 다 바뀌지 않는다.
- 테마를 받지 않는 조각은 조각마다 고유 색이 있다. 테마를 받는 조각과 한 장에 둘 때는 `--bg`, `--ink`, `--muted`, `--accent`를 함께 넘겨 맞춘다.
- 토큰에 없는 색은 `color-mix`로 토큰끼리 섞어 만든다.

## 강조는 한 장에 1곳

주인공 칸 하나만 강조색을 쓴다. 보조 칸은 테마를 받는 조각이면 `calm=1`, 나머지는 `tokens`의 `--accent`와 `--accent-2`를 `--muted` 값으로 준다.

## 코드 예

예시 덱이 쓰는 방식이다. 데이터 블록 하나에서 숫자를 계산하고, 조각마다 주소를 만든다.

```js
const theme = 'fintech';
const tokens = { '--bg': '#FFFFFF' };
function frame(slug, body, title) {
  const f = document.createElement('iframe');
  f.title = title;
  f.src = 'pieces/' + slug + '/index.html?embed=1&bare=1&static=1&theme=' + theme +
    '#data=' + encodeURIComponent(JSON.stringify(Object.assign({ tokens }, body)));
  return f;
}
frame('bar-columns-period', {
  unit: '억 원',
  rows: [{ label: '26.2Q', value: 130 }, { label: '26.3Q', value: 142 }],
}, '분기 매출');
```

## 숫자 맞추기

- 장 제목, 옆 글, 조각 안 숫자는 같은 데이터에서 계산한다. 손으로 따로 적지 않는다.
- 부분의 합은 전체와 같고, 비율은 같은 분모로 계산한다. 예시 덱은 맞지 않으면 콘솔에 오류를 낸다.
- 같은 숫자가 장마다 다르게 반올림되지 않게 반올림 함수 하나를 쓴다.

## 본보기 파일

- 조합 48개: `recipes/<slug>/index.html`. 칸마다 조각, 테마, tokens, 데이터가 파일 안 데이터 블록에 있다. 목록은 [recipes.md](recipes.md).
- 예시 15개: `examples/<slug>/index.html`. 대시보드 7개, 덱 8개. 목록은 [catalog.md](catalog.md#examples).
