# 2026-12-11 작업 기록 (Claude)

## 결과 화면 "공유하기" · 트레이 메뉴 아이콘

사용자 요청 2건이다. 결정은 설계 문서 D16 에 적었다.

### 1. 결과 화면 맨 아래에 "공유하기"
- 사용자 요청: 뽑은 괘사와 내용을 다른 사람에게 보낼 수 있게, 화면 가장 아래에.
- `windows/result.html`: "다시 뽑기 · 영어로 보기" 옆에 세 번째 단추 "공유하기"(`#share`)를 두었다.
- 누르면 메뉴 2개가 단추 아래에 뜬다.
  - "보내기 ▸": macOS 공유 메뉴(메시지 · 메일 · AirDrop · 메모 · 켠 공유 확장). 글 + 비니 그림을 보낸다.
  - "글 복사": 같은 글을 클립보드에 넣는다. 카카오톡처럼 공유 확장이 꺼진 앱에 붙여 넣는 길이다.
- 새 모듈 `lib/share.js` `buildShareText()`: 괘 이름 · 한 줄 요약 → 괘사(한문 · 음독 · 번역) → 오늘의 흐름 → 변효(효사 · 번역) → 지괘 → 앱 이름. 화면에 보이는 언어로 만든다.
- 던질 때의 질문은 넣지 않는다.
- `main.js`: IPC `share-reading`(결과 창에서만, 메뉴 자리는 창 안으로 좁힘), `shareImage()`(비니 그림을 `$TMPDIR/DailyChanges-share/s-XXXX/DailyChanges-NN.png` 로 복사, 10분 넘은 사본과 앱을 끌 때 전체를 지움), `lowerWhileSharing()`(공유 동안 결과 창의 맨 위 고정을 풂).
- `preload.js`: 허용 목록에 `share-reading` 을 더했다.
- 문자열 키 3개(ko · en): `result.share` · `share_send` · `share_copy`.

### 2. 트레이 메뉴 아이콘
- 사용자 판정: 메뉴 앞의 이모지(🪙 🔮 📜 🚀)가 유치하고 싸구려 느낌.
- 이모지를 문구에서 뺐다. `main.js` `MENU_SYMBOLS` + `nativeImage.createMenuSymbol()` 로 SF Symbols 흑백 선 아이콘을 붙였다.
- 지금 뽑기 `sparkles`, 마지막 괘 `doc.text`, 히스토리 `clock.arrow.circlepath`, 언어 `globe`, 노크 시간 `bell`, 자동 시작 `power`, 종료 `xmark.rectangle`.
- 아이콘 파일은 저장소에 넣지 않는다.

### 시험
- `npm test`: 30 passed, 0 failed (공유 글 시험 4개 추가: 49괘 ko · en 견본, 64괘 × ko/en × 변효 없음/모두 변효에서 빈 값 없음, 질문 제외).
- `npm run validate`: 통과.
- 실제 앱을 띄워(`electron -r <대본> .`, 시험용 `DC_USER_DATA`) 확인했다.
  - 49괘 결과 창 맨 아래: "다시 뽑기 | 영어로 보기 | 공유하기".
  - 공유하기 → 단추 아래에 "보내기 ▸ / 글 복사". 영어 화면에서는 "Send to ▸ / Copy text".
  - 메뉴가 떠 있는 동안 맨 위 고정이 풀리고, 닫은 뒤 2초 안에 돌아온다.
  - 임시 사본은 공유마다 다른 하위 폴더에 생기고, 앱을 끄면 폴더가 지워진다.
  - 트레이 메뉴: 9개 항목 중 7개에 선 아이콘이 붙는다(화면을 찍어 눈으로 봤다).
- 확인 못 함: "보내기" 하위 메뉴에서 메시지 · 메일을 실제로 골라 보내는 것. 메시지 창이 결과 창 앞에 뜨는지도 눈으로 보지 못했다.

### 독립 검토(code-reviewer)와 고친 것
- 높음 0건, 중간 2건, 낮음 3건이었다.
- 중간: 메뉴를 취소하거나 "글 복사"를 고르면 맨 위 고정이 돌아오지 않을 수 있었다. 여러 번 누르면 focus 처리기가 쌓였다.
  - 고침: 메뉴가 닫히고 1.5초 뒤 결과 창이 포커스를 가지고 있으면 되돌린다. 처리기는 창마다 하나만 둔다(`floatRestorers`).
- 중간: 다시 공유하면 임시 사본을 통째로 지워, 메일 · AirDrop 이 읽던 파일이 사라질 수 있었다.
  - 고침: 공유마다 `mkdtemp` 하위 폴더를 쓰고, 10분 넘은 폴더만 지운다.
- 낮음: IPC 를 결과 창이 아닌 창도 부를 수 있었다. 메뉴 자리 값을 검사하지 않았다. → 결과 창만 받고, 자리를 창 안으로 좁혔다.
- 낮음: 메뉴 글이 설정 언어였다. → 화면에 보이는 언어로 바꿨다("공유하기" 단추와 같게).
- 낮음(그대로 둠): 보이는 괘가 없으면 렌더러에 false 만 돌려준다. 콘솔에 한 줄 남기게만 했다.

## 공유 글 끝에 설치 안내 링크

- 사용자 요청: 공유하면 그림 + 글 + GitHub 링크(설치하라는 안내)가 함께 가게.
- 그림과 글은 이미 함께 갔다. 글 맨 끝에 한 줄을 더했다: "맥에서 무료로 써 보기: https://github.com/parkds-claude/daily-changes" (영어: "Try it free on your Mac: …").
- 주소의 정본: `package.json` 에 `homepage` 를 새로 넣었다. `main.js` `INSTALL_URL` 이 읽어 `buildShareText(payload, { link })` 에 넘긴다.
- 링크를 글 안에 넣었다(`sharingItem.urls` 를 따로 쓰지 않음). "글 복사"로 붙여 넣어도 링크가 따라간다.
- 저장소 공개 여부를 `gh repo view` 로 확인했다: PUBLIC.
- 문자열 키 1개(ko · en): `result.share_install`.
- 시험: `npm test` 31 passed(링크 시험 1개 추가), `npm run validate` 통과.
- 실제 앱: 공유 메뉴의 글 끝 두 줄이 앱 이름 · 설치 안내 링크이고, 첨부에 `DailyChanges-49.png` 가 실린 것을 확인했다.
