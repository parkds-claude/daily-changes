# 2026-07-26 작업 기록 (Claude)

## 맥미니에서 아침 노크가 안 뜨는 문제 해결 + 분 단위 노크 시각 지원

### 원인
- 맥미니에서는 앱이 실행된 적도, 자동 시작(LaunchAgent) 등록도 된 적이 없었음 (userData 폴더 자체가 없었음).
- 아침 노크는 앱 내부 폴링 타이머라 앱이 떠 있어야만 발화.

### 변경 사항
1. **분 단위 노크 시각 지원 (`knockMinute`)** — 사용자 요구: 07:10 발화
   - `lib/schedule.js` — shouldKnock을 분 단위 비교로 확장 (`knockHour*60 + knockMinute`). 창은 기존과 동일하게 노크 시각부터 +3시간(1h + grace 2h).
   - `lib/store.js` — `DEFAULT_SETTINGS.knockMinute: 0` 추가.
   - `main.js` — 트레이 정시 프리셋 선택 시 `knockMinute=0` 초기화, 라디오 checked 조건에 `!knockMinute` 반영. 온보딩 완료 시에도 동일.
   - `scripts/test-unit.js` — 07:10 발화/경계(07:09, 10:09, 10:10) 테스트 추가. **26 passed, 0 failed.**
   - `README.md` — settings.json 직접 편집 안내 추가.
2. **맥미니 초기 설정**
   - `~/Library/Application Support/DailyChanges/settings.json` — ko / 07:10 / knockEnabled / onboarded.
   - `~/Library/LaunchAgents/com.dailychanges.app.plist` — lib/autostart.js와 동일 형식으로 생성, `launchctl bootstrap` 완료. 앱 상주 확인.

### 함정 메모
- Claude Code(VSCode 확장) 셸에는 `ELECTRON_RUN_AS_NODE=1`이 박혀 있어 `npm start`가 일반 Node로 실행되며 `app` undefined 크래시. 실행 시 `env -u ELECTRON_RUN_AS_NODE` 필요.
- 커밋은 아직 하지 않음 (사용자 요청 시).
