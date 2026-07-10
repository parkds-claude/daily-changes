# DailyChanges Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 매일 아침 9시 노크 → 동전법으로 주역 64괘를 뽑아 하루 해설(한/영)을 보여주는 macOS Electron 메뉴바 앱.

**Architecture:** peu-tutor의 검증된 패턴(트레이 상주 + 20초 tick 스케줄러 + frameless HTML 창)을 계승. 콘텐츠는 정적 JSON(ko/en × 64괘), 앱은 완전 오프라인. 순수 JS 코어(`lib/`)와 Electron 셸(`main.js`)을 분리해 코어는 node 단위 테스트로 검증.

**Tech Stack:** Electron ^33, 순수 JS (프레임워크 없음), node:test 스타일 자체 테스트 러너, JSON Schema 자체 검증기.

**Spec:** `docs/specs/2026-07-10-daily-changes-design.md` (D1~D5 결정 포함)

---

## 파일 구조 (책임 지도)

```
daily-changes/
├── package.json            # electron 단일 devDependency, test/smoke 스크립트
├── .gitignore              # node_modules, .DS_Store, *.log
├── LICENSE                 # MIT
├── main.js                 # Electron 셸: 트레이·스케줄러·창 관리·IPC·히스토리 파일 IO
├── preload.js              # contextBridge 최소 통로 (invoke/send 화이트리스트)
├── windows/
│   ├── shared.css          # 디자인 토큰(색·타이포·모션), 공용 컴포넌트
│   ├── knock.html          # 9시 노크 카드
│   ├── throw.html          # 질문 입력 + 동전 6회 던지기 (핵심 경험)
│   ├── result.html         # 결과 카드 (해설 전체)
│   ├── history.html        # 히스토리 목록/재열람
│   └── onboarding.html     # 첫 실행: 언어·노크시간·자동시작
├── lib/
│   ├── iching.js           # 동전법·변효·지괘·괘 조회 (순수 JS, DOM/Electron 무관)
│   ├── content.js          # 콘텐츠 로더 (lang → hexagram JSON/strings 캐시)
│   └── store.js            # settings/history 로드·저장 (경로 주입식 — 테스트 격리)
├── content/
│   ├── schema.json         # 괘 콘텐츠 JSON Schema
│   ├── hexagrams.base.json # 64괘 공통 메타 (num, 이름 3종, lines, 한문 원문)
│   ├── ko/hexagrams/NN.json × 64
│   ├── en/hexagrams/NN.json × 64
│   ├── strings.ko.json / strings.en.json
├── tools/
│   ├── validate.js         # 스키마 + 상호참조 전수 검증
│   └── review_report.js    # 검수용 통합 리포트 생성 (전문 텍스트 덤프)
├── scripts/test-unit.js    # lib/ 단위 테스트
└── README.md               # 한/영 병기
```

**콘텐츠 데이터 분리 원칙:** 언어 무관 데이터(괘번호·lines·한문 원문·음독)는 `hexagrams.base.json` 한 곳에만 둔다(DRY). 언어별 파일에는 번역·해설만 둔다.

---

### Task 0: 스캐폴딩

**Files:** Create `package.json`, `.gitignore`, `LICENSE`, 폴더 구조

- [ ] package.json: `{ name: "daily-changes", productName: "DailyChanges", main: "main.js", scripts: { start, test: "node scripts/test-unit.js", validate: "node tools/validate.js", "smoke:*" }, devDependencies: { electron: "^33.0.0" } }`
- [ ] .gitignore: `node_modules/ .DS_Store *.log docs/screenshots/raw/`
- [ ] LICENSE: MIT (저작권자 parkds-claude)
- [ ] `npm install` 후 `npx electron --version` 확인
- [ ] Commit: `chore: 프로젝트 스캐폴딩 (Electron, MIT)`

### Task 1: 코어 로직 `lib/iching.js` (TDD)

**Files:** Create `lib/iching.js`, `scripts/test-unit.js`, `content/hexagrams.base.json`

**동전법 규칙 (정통 3동전법):** 동전 3개, 앞(head)=3·뒤(tail)=2, 합계
- 6 = 노음(老陰, 음 변효) / 7 = 소양(양) / 8 = 소음(음) / 9 = 노양(老陽, 양 변효)
- lines 배열은 **아래(초효)→위(상효)**, coreink base64gua.json과 동일 규격

**API (전부 순수 함수, rng 주입식):**

```js
// lib/iching.js
'use strict';

// heads: 0~3 (앞면 수) → 효 값 6/7/8/9
function lineFromHeads(heads) {
  if (![0, 1, 2, 3].includes(heads)) throw new Error('heads must be 0..3');
  return 6 + heads; // 뒤3(0앞)=6, 앞1=7, 앞2=8... ❗주의: 이건 틀린 공식이다. 아래 표가 정답.
}
```

**❗정답 공식:** 앞=3점·뒤=2점 → 합 = heads*3 + (3-heads)*2 = heads + 6.
heads=0→6(노음), 1→7(소양), 2→8(소음), 3→9(노양). 즉 `return heads + 6;` 이 맞다 (위 주석은 계획 작성 중 자기검증 흔적 — 구현 시 `heads + 6` 사용).

```js
function toss(rng = Math.random) {
  // 동전 3개 각각 앞/뒤 → coins 배열도 반환 (애니메이션용)
  const coins = [0, 0, 0].map(() => (rng() < 0.5 ? 1 : 0)); // 1=앞
  const heads = coins.reduce((a, b) => a + b, 0);
  return { coins, value: heads + 6 }; // 6/7/8/9
}

const YANG = new Set([7, 9]);
const MOVING = new Set([6, 9]);

function linesFromValues(values) {           // [9,7,8,...]×6 → [1,1,0,...] (본괘)
  return values.map((v) => (YANG.has(v) ? 1 : 0));
}
function movingLines(values) {               // 변효 인덱스 배열 (0=초효)
  return values.map((v, i) => (MOVING.has(v) ? i : -1)).filter((i) => i >= 0);
}
function transformedLines(values) {          // 지괘 lines (변효 뒤집기), 변효 없으면 null
  if (!values.some((v) => MOVING.has(v))) return null;
  return values.map((v) => (v === 9 ? 0 : v === 6 ? 1 : YANG.has(v) ? 1 : 0));
}
function findHexagram(base, lines) {         // lines → base 항목 (King Wen 번호)
  const key = lines.join('');
  const hit = base.find((h) => h.lines.join('') === key);
  if (!hit) throw new Error('unknown hexagram: ' + key);
  return hit;
}
function castReading(values, base) {         // 던지기 6회 결과 → 리딩 전체
  if (values.length !== 6) throw new Error('need 6 values');
  const lines = linesFromValues(values);
  const primary = findHexagram(base, lines);
  const moving = movingLines(values);
  const tLines = transformedLines(values);
  const transformed = tLines ? findHexagram(base, tLines) : null;
  return { values, lines, primary, moving, transformed };
}
module.exports = { toss, linesFromValues, movingLines, transformedLines, findHexagram, castReading };
```

- [ ] `content/hexagrams.base.json` 생성: coreink `base64gua.json`(num/name_ko/name_hanja/lines) + 영문명(Wilhelm 표준, 리서치 결과 반영) + 각 괘 `gwasa`(hanmun/eumdok)·`lines_text[].hanmun/eumdok`을 coreink 데이터에서 추출해 병합 (스크립트로 1회 변환, 손코딩 금지)
- [ ] 실패 테스트 먼저: toss 분포(고정 rng로 4결과 전부), 6/9만 변효, 수천수 `[1,1,1,0,1,0]`→num 5, 지괘 계산(예: 건괘 초효 9 → 천풍구 44), 변효 없음 → transformed null, 64괘 lines 유일성
- [ ] `node scripts/test-unit.js` FAIL 확인 → 구현 → PASS 확인
- [ ] Commit: `feat: 동전법·변효·지괘 코어 로직 + 단위 테스트`

### Task 2: 콘텐츠 스키마 + 검증 도구

**Files:** Create `content/schema.json`, `tools/validate.js`

**언어별 괘 파일 스키마 (`content/{ko,en}/hexagrams/NN.json`):**

```json
{
  "num": 5,
  "name": "수천수",            // en은 "Waiting"
  "tagline": "구름은 가득한데 비는 아직",
  "gwasa_translation": "수는 믿음이 있으면...",
  "core": "…핵심 해설 (280~460자 ko / 200~380단어 상당 en)…",
  "lens": { "work": "…", "relations": "…", "money": "…", "wellbeing": "…" },
  "cautions": ["…", "…"],          // 2~4개, 실천 문장
  "reflections": ["…?"],           // 1~2개, 질문형
  "lines": [ { "translation": "…", "guidance": "…" } × 6 ]
}
```

**분량 규칙(스키마 강제):** core 180~500자, lens 각 100~300자, cautions 항목 ≤70자, lines.guidance 100~300자. en은 문자수 대신 동일 필드 min/max를 넉넉히(스키마 분리: `schema.ko.json`/`schema.en.json`이 아니라 schema.json 하나에 lang 파라미터로 min/max 분기 — validate.js에서 처리).

- [ ] `tools/validate.js`: (외부 의존성 없이) ①스키마 필드·타입·길이 검사 ②base와 num/파일명 일치 ③ko/en 64개 파일 모두 존재 ④lines 6개 ⑤금지어 검사 — ko: "50대","전환점의 나","일곱 살","아내" 등 개인 맥락 단어 + 과한 직장인 단어("결재","팀장","연봉") 빈도 상한, en: "manager" 빈도 상한
- [ ] `npm run validate` 실행 시 미생성 파일 목록이 에러로 나오는지 확인 (콘텐츠 생성 전이므로 128개 누락이 정상 출력)
- [ ] Commit: `feat: 콘텐츠 스키마 + 전수 검증 도구`

### Task 3: 한국어 콘텐츠 64괘 (병렬 생성 + 검수)

**Files:** Create `content/ko/hexagrams/01.json` … `64.json`, `content/strings.ko.json`

- [ ] 생성 가이드 문서 `tools/CONTENT_GUIDE.ko.md` 작성: D2 톤 규칙(보편적 성인, 동료·상하관계 순화, 존댓말, 특정 직군·연령 금지), 필드별 분량, 좋은 예/나쁜 예 각 1건
- [ ] 서브에이전트 8개 병렬 × 8괘씩 생성 (입력: coreink 원본 해설 + base 메타 + 가이드 / 출력: 새 JSON). coreink 해설은 "의미 참조용"이며 문장 재사용 금지 명시
- [ ] `npm run validate` 0 오류까지 수정 반복
- [ ] 검수: `tools/review_report.js`로 전문 덤프 → 별도 검수 서브에이전트가 톤·사실성(괘 의미 왜곡 여부)·중복 표현 검사 → 지적사항 수정
- [ ] Commit: `feat: 한국어 64괘 해설 (검수 통과)`

### Task 4: 영어 콘텐츠 64괘

**Files:** Create `content/en/hexagrams/01.json` … `64.json`, `content/strings.en.json`

- [ ] `tools/CONTENT_GUIDE.en.md`: 로컬라이즈 원칙 (직역 금지, "those above you" 식 표현, 차분한 2인칭, Wilhelm 괘명 사용)
- [ ] 서브에이전트 8개 병렬 × 8괘 (입력: 한국어 완성본 + base + 가이드)
- [ ] validate 0 오류 + 원어민 톤 검수 에이전트 1회
- [ ] Commit: `feat: 영어 64괘 해설 (검수 통과)`

### Task 5: `lib/content.js` + `lib/store.js` (TDD)

```js
// lib/content.js — 로더 (sync, 시작 시 1회 캐시)
function loadBase(rootDir)                    // hexagrams.base.json
function loadHexagram(rootDir, lang, num)     // 병합: base[num] + lang별 콘텐츠
function loadStrings(rootDir, lang)
// lib/store.js — 경로 주입식 (peu-tutor progress.js 패턴)
function loadSettings(file)  // { lang:'ko', knockHour:9, knockEnabled:true, onboarded:false }
function saveSettings(file, s)
function appendHistory(file, entry) // { ts, lang, question, values, primaryNum, movingLines, transformedNum }
function loadHistory(file)          // 최신순, 파손 시 [] (한 줄 JSONL 아님 — JSON 배열, 상한 1000건 롤링)
```

- [ ] 실패 테스트 → 구현 → PASS (임시 디렉토리 사용, 파손 파일 복구 케이스 포함)
- [ ] Commit: `feat: 콘텐츠 로더 + 설정/히스토리 스토어`

### Task 6: Electron 셸 `main.js` + `preload.js`

**peu-tutor main.js 패턴 계승:** single instance lock, `DC_USER_DATA` 테스트 격리, dock 숨김, 20초 tick(단 `knockHour`시 0분, 하루 1회 key 중복 방지), tray 메뉴, frameless 창, 스모크 테스트 훅(`DC_TEST=knock|throw|result|onboarding` → 스크린샷 저장 후 종료).

**IPC 표면 (preload contextBridge 화이트리스트):**
- `invoke: get-init` → { lang, strings, presets } (창 초기화 데이터)
- `invoke: do-toss` → main이 `iching.toss()` 실행 결과 반환 (**랜덤은 메인 프로세스에서** — 렌더러 변조 방지·단일 소스)
- `invoke: finish-cast(values, question)` → castReading + 히스토리 저장 + 결과 데이터 반환
- `invoke: get-history` / `invoke: get-reading(ts)` (재열람)
- `send: open-result` / `open-throw` / `close-window` / `save-settings(s)`
- 트레이 메뉴: 🪙 지금 뽑기 / 🔁 마지막 괘 다시 보기 / 📜 히스토리 / 언어(한국어·English 라디오) / 노크 시간(8·9·10시) / 로그인 시 자동 시작 / 종료

- [ ] main.js + preload.js 구현 (첫 실행 `onboarded=false` → onboarding 창)
- [ ] `DC_TEST=knock npm start` 스크린샷 저장 확인
- [ ] Commit: `feat: Electron 셸 (트레이·노크 스케줄러·IPC)`

### Task 7: UI — windows/ 5종 + 디자인 시안

**순서: 디자인 토큰 먼저.** `windows/shared.css`에 시안 3종( ① 캔디팝 키치 ② 소프트 파스텔+캐릭터 ③ 레트로 픽셀 )을 CSS 변수 테마로 구현 → `DC_THEME` env로 전환하며 스크린샷 비교 → 랄프모드에서는 자체 심사(가독성·D4 부합·촌스러움 여부)로 1개 선정, 근거 기록.

**throw.html (핵심 경험) 요구사항:**
- 질문: 텍스트 입력 + 프리셋 7 버튼칩, 건너뛰기 가능
- "던지기" 6회: CSS 3D 회전 동전 3개 (ko=100원 이미지/SVG, en=1¢), 결과에 따라 효 블록이 아래부터 쌓임 (bouncy cubic-bezier), 변효는 반짝임 표시
- 6회 완료 → 자동으로 result로 전환 (같은 창 내 페이지 전환이 아닌 main에 open-result 요청)
- reduced-motion 미디어쿼리 대응

**result.html:** 괘 헤더(이름 3종·태그라인·괘 그림) → core → 4렌즈 카드 → ⚠경계/🔍돌아볼 → 변효 섹션(있을 때만: 효 guidance + 지괘 미니 카드) → "다시 뽑기" 버튼. 스크롤 가능(높이 720).

- [ ] shared.css 토큰 + 시안 3종 → 스크린샷 비교 → 1종 확정 (결정 D6로 기록)
- [ ] onboarding / knock / throw / result / history 구현 (각각 커밋)
- [ ] 각 화면 `DC_TEST=*` 스크린샷으로 육안 검증
- [ ] Commit: 화면별 `feat: ...`

### Task 8: 통합 검증

- [ ] `npm test` + `npm run validate` 전부 PASS
- [ ] `DC_TEST=cycle`: 노크→던지기 6회(do-toss 6번)→finish-cast→히스토리 1건 기록 자동 검증
- [ ] `npm audit` 0 취약점 (electron devDep만이라 사실상 0)
- [ ] console.log 스윕 (테스트 훅 내부 제외)
- [ ] 실기 실행: 실제 `npm start` → 트레이·온보딩·뽑기 1회 전체 경로
- [ ] Commit: `test: 통합 검증`

### Task 9: 문서·오픈소스 마무리

- [ ] README.md: 한/영 병기, 스크린샷, 설치(`npm install && npm start`), 동전법 설명, 라이선스, 개인정보(완전 오프라인·로컬 저장) 명시
- [ ] docs/screenshots/ 대표 화면 3~4장
- [ ] Commit: `docs: README 한/영 + 스크린샷`

### Task 10: 품질 루프 (랄프모드 반복)

- [ ] code-reviewer 서브에이전트로 전체 리뷰 → 지적사항 수정 → 재검증 (반복)
- [ ] 자체 평가표(기능 완결성/코드 품질/콘텐츠 품질/디자인/문서/보안 — 각 항목 근거 필수) 99점까지 반복. 매 루프 결과를 docs/plans/quality-log.md에 기록

---

## Self-Review 결과
- 스펙 커버리지: 온보딩·노크·던지기·결과·히스토리·설정·한/영·오프라인·MIT 전부 태스크에 매핑 ✓
- 타입 일관성: castReading 반환 형태 = finish-cast IPC = result.html 소비 데이터 ✓
- 의도적 결정: UI 태스크는 전체 코드 대신 요구사항 명세 (인라인 실행 + 시안 비교가 코드 선작성보다 적합 — 디자인은 스크린샷 피드백 루프로 수렴)
