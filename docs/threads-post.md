# 쓰레드 게시용 (최종본)

**첨부 미디어 위치:**
- 작동 영상: `docs/media/demo.mp4` (16초 — 질문 선택→고양이 뽑기→결과 스크롤)
- 스크린샷: `docs/screenshots/` — throw.png(던지기) / result.png(한국어 결과) / result-en.png(영어 결과) / knock.png(노크) / history.png / onboarding.png

## 본문 (한국어)

매일 아침 9시, 맥 메뉴바가 조용히 노크해요.
버튼 하나를 누르면 — 고양이가 오늘의 주역 괘를 뽑아줍니다. 🐱

"DailyChanges"라는 macOS 앱을 만들어 오픈소스로 공개했어요.

✅ 겉은 고양이, 속은 정통 3동전법 (노양·노음 확률까지 1:3:3:1, 몬테카를로 테스트로 검증)
✅ 변효가 나오면 효사 풀이 + 흐름이 향하는 괘(지괘)까지
✅ 64괘 해설 전부 새로 썼어요 — 점집 말투 대신, 하루를 살피는 차분한 문장으로
✅ 한국어/영어 완전 지원 (영어는 번역이 아니라 별도 로컬라이즈)
✅ 완전 오프라인 — 네트워크 요청 0건, 계정도 구독도 광고도 없음
✅ 기록은 내 맥에만 저장

주역은 "무엇을 생각하며 뽑는가"가 본질이라
질문을 적고(또는 골라서) 던지고, 하루에 몇 번이든 다시 물을 수 있게 했어요.

GitHub에서 받아서 npm install && npm start 하면 끝!
🔗 github.com/parkds-claude/daily-changes

#오픈소스 #주역 #사이드프로젝트 #macOS #ClaudeCode

## 본문 (영어 — 선택)

Every morning at 9, a tiny app knocks on my Mac's menubar.
One tap — and a little cat draws today's I Ching hexagram. 🐱

Just open-sourced "DailyChanges":
✅ Cute on the outside, authentic three-coin method inside (1:3:3:1, Monte-Carlo tested)
✅ Moving lines + transformed hexagram
✅ All 64 interpretations freshly written — calm, not fortune-teller-y
✅ Korean & English (localized, not machine-translated)
✅ Fully offline. No account, no subscription, no ads.

🔗 github.com/parkds-claude/daily-changes

## 첨부 미디어 계획

1. **작동 영상** (docs/media/demo.mp4) — 질문 선택 → 고양이가 여섯 효 뽑기 → 결과 카드 스크롤 (~16초)
2. **스크린샷 1** — 뽑기 화면 (고양이 + 쌓이는 효)
3. **스크린샷 2** — 결과 카드 상단 (괘 이름 + 4렌즈)
4. **스크린샷 3** — 노크 카드 (아침 알림)
5. **스크린샷 4** — 영어 버전 결과 (글로벌 어필)

## 게시 팁

- 첫 줄이 승부처 — "매일 아침 9시, 맥 메뉴바가 조용히 노크해요"로 시작
- 영상을 첫 미디어로 (자동재생 어필)
- 댓글에 "만든 과정" 스레드 이어달기: Claude Code 랄프모드로 하루 만에,
  64괘×2개 언어 해설 1,600블록을 8개 에이전트 병렬 생성+독립 검수 등
