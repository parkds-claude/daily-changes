# 2026-11-30 작업 기록 (Claude)

## 결과 화면: 글 복사 + 괘사 · 효사 원문

사용자 요청 2건이다.

### 1. 글을 선택하고 복사할 수 있다
- 원인: `windows/shared.css` 의 `body { user-select: none }` 이 모든 창의 글 선택을 막았다.
- `windows/result.html`: `.content` 에 `user-select: text` 를 주었다. 단추와 비니 그림은 제외한다.
- `main.js` `openWindow()`: 오른쪽 단추 메뉴를 더했다. 고른 글이 있으면 "복사", 결과 창에서는 "전체 선택", 입력 칸에서는 "붙여넣기"가 나온다.
- Cmd+C 는 Electron 기본 메뉴의 편집 항목이 처리한다.
- 다른 창(노크 · 뽑기 · 온보딩 · 히스토리)은 그대로 선택할 수 없다.

### 2. 한문 원문을 보여 준다
- 자료는 이미 `content/hexagrams.base.json` 에 있었다(`gwasa.hanmun` · `gwasa.eumdok` · `lines_hanmun`). 화면이 쓰지 않았을 뿐이다. 자료는 고치지 않았다.
- 한 줄 요약 아래에 "괘사 원문" 상자를 넣었다. 차례는 한문 → 음독 → 번역이다. 한문이 16자를 넘으면 글자를 줄인다(23px → 17px).
- 변효 카드에 효사 한문과 음독을 넣었다.
- 영어 화면에서는 음독을 감춘다(음독은 한국 한자음이다).
- "오늘의 흐름" 아래에 있던 기울인 한 줄(번역 + 한문)은 뺐다. 원문 상자와 겹친다.
- 문자열 키 3개를 더했다: `result.gwasa_title` · `result.copy` · `result.select_all` (ko · en).

### 시험
- `npm test`: 26 passed, 0 failed.
- `npm run validate`: 통과(ko · en 키 구조 같음).
- 결과 창을 띄워 확인: `.content` 의 `user-select` 는 `text`, 단추는 `none`. 원문 상자와 변효 카드의 글이 선택된다.
- 화면 그림으로 원문 상자와 변효 카드를 눈으로 확인했다(5번 수천수, 삼효 변효).

### 함정 메모
- 창 안에서 스크립트를 돌려 볼 때는 `electron -r <스크립트> .` 로 띄운다. 스크립트에서 `main.js` 를 직접 `require` 하면 `loadFile` 이 스크립트 폴더를 기준으로 찾아서 `ERR_FILE_NOT_FOUND` 가 난다.

## 오른쪽 단추 메뉴: 그림 저장 · 그림 복사 (사용자 추가 요청)

- `main.js`: `pictureAt()` 이 누른 자리의 그림을 찾고, `savePicture()` 가 저장 창을 띄워 PNG 로 쓴다. 기본 폴더는 다운로드다.
- 비니 그림: `assets/` 안의 원본 파일(512×512)을 그대로 저장한다. 기본 이름 `vienni-05.png`.
- 괘 그림(효 6줄 · 괘 글자): 그림 파일이 아니라 화면 요소다. 그래서 창의 그 자리를 찍어 저장한다. 기본 이름 `hexagram-수천수.png`. 배경은 창의 바탕색이다.
- 모든 창(노크 · 뽑기 · 온보딩 · 결과)의 비니 그림에서 된다.
- 문자열 키 2개를 더했다: `result.save_image` · `result.copy_image`.
- 시험: 메뉴를 가짜로 눌러 두 그림을 실제 파일로 저장했다(512×512, 228×192 안팎). `npm test` 26 passed, `npm run validate` 통과. 진짜 마우스로 누르는 것은 시험하지 못했다.
