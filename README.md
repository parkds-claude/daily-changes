# 🪙 DailyChanges

**비엔나소시지 비니가 뽑아 주는 주역 64괘 — macOS 메뉴바 앱**
**Vienni the octopus wiener draws your daily I Ching hexagram — a sleek macOS menubar app**

<p align="center">
  <img src="docs/screenshots/throw.png" width="380" alt="동전 던지기 화면">
</p>

---

## 한국어

### 무엇인가요?

매일 아침 정해진 시간(기본 9시)에 메뉴바에서 살짝 노크해요.
"괘 뽑기"를 누르면 **여덟 다리에 팔괘를 새긴 문어 소시지, 비니**가
여섯 효를 차례로 뽑아 64괘 중 하나를 완성하고,
오늘 하루를 살피는 해설을 보여줍니다.
(비니가 누구냐고요? → [비니 이야기](docs/VIENNI.md))

- ☀️ **오늘의 흐름** — 괘 전체의 의미
- 💼🤝💰🌱 **네 가지 렌즈** — 일·과업 / 관계 / 재물 / 마음·컨디션
- ⚠️ **오늘 경계할 것** / 🔍 **돌아볼 질문**
- ✦ **변효** — 움직이는 효가 나오면 그 효의 풀이와 흐름이 향하는 괘(지괘)까지. 나머지 효는 눌러서 펼쳐 볼 수 있어요
- 🌐 **영어로 보기**: 결과 화면 맨 아래 단추로 같은 괘를 영어로 바꿔 볼 수 있어요
- 📤 **공유하기**: 비니 그림 · 괘 그림 · 괘사 · 오늘의 흐름을 한 장에 담은 공유 카드를 메시지 · 메일 · AirDrop · 카카오톡으로 보내요. 오늘의 흐름과 설치 안내 링크를 담은 글도 함께 가요. 카카오톡처럼 그림만 받는 앱에는 미리 복사해 둔 글을 붙여 넣으면 돼요. 던질 때의 질문은 보내지 않아요

### 비니가 뽑지만, 속은 정통이에요

화면에서는 비니가 뽑아 주지만, 내부는 **정통 3동전법**을 그대로 구현했어요.
효마다 동전 3개를 던져 노음(6)·소양(7)·소음(8)·노양(9)이 **1:3:3:1** 확률로
나옵니다 — 실제 동전점과 동일한 확률 구조이고, 단위 테스트(10만 회 몬테카를로)로
검증합니다. 같은 날에도 질문이 바뀌면 얼마든지 다시 뽑을 수 있어요.
주역은 "무엇을 생각하며 뽑는가"가 본질이니까요.

### 설치·실행

```bash
git clone https://github.com/parkds-claude/daily-changes.git
cd daily-changes
npm install
npm start
```

첫 실행에서 언어(한국어/English)와 노크 시간을 고르면 끝이에요.

트레이 메뉴의 노크 시간은 정시(예: 7시, 8시…)만 제공해요. 07:10처럼 분 단위로 맞추고 싶다면
`~/Library/Application Support/DailyChanges/settings.json`의 `knockMinute`(0~59)를 직접 편집하면 됩니다.
(트레이에서 정시 프리셋을 다시 고르면 `knockMinute`은 0으로 돌아가요.)

### 프라이버시

- **완전 오프라인** — 네트워크 요청이 한 건도 없어요 (API 키·계정·텔레메트리 없음)
- 공유하기는 macOS 공유 메뉴를 열 뿐이에요. 보내는 일은 직접 고른 앱(메시지 · 메일 등)이 해요
- 뽑은 기록은 `~/Library/Application Support/DailyChanges/` 에만 저장돼요

---

## English

### What is this?

A tiny macOS menubar app. Every morning (9 AM by default) it knocks gently.
Press "Draw my hexagram" and **Vienni — an octopus-cut wiener with one of the
eight trigrams on each leg** — picks the six lines one by one, landing on one
of the 64 hexagrams with a short take on the day ahead
(who is Vienni? → [the story](docs/VIENNI.md)):

- ☀️ **Today's current** — what the hexagram means
- 💼🤝💰🌱 **Four lenses** — work / relationships / money / body & mind
- ⚠️ **Watch out for** / 🔍 **Worth asking yourself**
- ✦ **Moving lines** — with the transformed hexagram when lines move. The other lines unfold on a click
- 🌐 **View in Korean / English**: one button at the bottom of the result switches the same reading to the other language
- 📤 **Share**: one share card image holds Vienni's picture, the hexagram, the judgment and today's current. Send it through Messages, Mail, AirDrop or any share extension, together with a short text (today's current and an install link). The text is also copied, so you can paste it in apps that take only the picture. Your question is never included

### Vienni draws it — but the engine is authentic

On screen Vienni does the drawing; underneath, each line is cast with the
traditional three-coin method: old yin (6), young yang (7), young yin (8),
old yang (9) at the authentic **1:3:3:1** probabilities, verified by a
100k-toss Monte Carlo unit test. Cast as often as you like — in the I Ching,
what matters is the question you hold while you cast.

Hexagram names follow the Wilhelm-Baynes convention. All interpretations
are original text written for this project (Korean and English, localized
separately — not machine-translated).

### Install & run

```bash
git clone https://github.com/parkds-claude/daily-changes.git
cd daily-changes
npm install
npm start
```

### Privacy

- **Fully offline** — zero network requests, no API keys, no accounts, no telemetry
- Share only opens the macOS share menu. The app you pick (Messages, Mail …) does the sending
- Readings are stored only in `~/Library/Application Support/DailyChanges/`

---

## 개발 / Development

```bash
npm test              # 코어 로직 단위 테스트 (동전법 확률·변효·지괘)
npm run validate      # 콘텐츠 전수 검증 (128 files × schema & tone rules)
npm run smoke:knock   # 화면별 스모크 테스트 (스크린샷 저장 후 종료)
npm run smoke:throw   # (+ smoke:result / smoke:onboarding / smoke:cycle)
npm run demo          # 자동 시연 → 프레임 캡처 (ffmpeg로 영상 조립용)
```

| 폴더 | 역할 |
|------|------|
| `lib/` | 동전법·변효·지괘 계산, 콘텐츠 로더, 설정/기록 저장 (순수 JS, 테스트 대상) |
| `content/` | 64괘 × 한/영 해설 JSON + UI 문구 (앱과 분리된 정적 데이터) |
| `windows/` | 온보딩·노크·던지기·결과·히스토리 화면 (HTML/CSS/JS) |
| `tools/` | 콘텐츠 검증기, 데이터 빌드 스크립트 |

숨은 테마: `DC_THEME=noir npm start` 또는 `DC_THEME=ivory npm start` 🎨

## 해설에 의견이 있다면 / Improving the interpretations

64괘 해설은 별도 데이터셋 저장소
**[iching-daily-dataset](https://github.com/parkds-claude/iching-daily-dataset)**에서 관리해요.
"이 괘 해설이 어색해요" 같은 의견, 문장을 다듬는 PR은 그쪽에 남겨 주세요 —
이슈 템플릿이 준비되어 있고, 모든 PR은 자동 검증을 거칩니다.
이 저장소의 `content/`는 데이터셋의 사본이며 릴리즈 전 `tools/sync_content.sh`로 갱신됩니다.

The interpretations live in a separate dataset repository,
**[iching-daily-dataset](https://github.com/parkds-claude/iching-daily-dataset)** —
please send content feedback and wording PRs there. This repo's `content/` is a
vendored copy, refreshed via `tools/sync_content.sh` before each release.

## License

- Code: [MIT](LICENSE)
- Interpretations (`content/`): [CC BY-SA 4.0](content/NOTICE.md) — from
  [iching-daily-dataset](https://github.com/parkds-claude/iching-daily-dataset)
- Hexagram names follow Wilhelm-Baynes (conventional usage).
