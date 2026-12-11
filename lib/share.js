// 공유 글 만들기 — 결과 화면의 "공유하기" (설계 D16 · D17)
// 입력: main.js buildReadingPayload() 가 만든 객체(화면에 보이는 언어), opts.link = 설치 안내 주소(package.json homepage).
// 출력: 공유 카드 그림과 함께 보내는 글. 꼴은 2026-12-11 사용자가 정했다:
//   오늘의 괘 - 풍지관
//   제물을 올리기 전, 가장 고요한 순간이에요
//   (빈 줄) 오늘의 흐름 (빈 줄)
//   DailyChanges · 비엔나소시지 비니가 뽑아 주는 주역 64괘   ← 카드 아래 내용과 같다
//   맥에서 무료로 써 보기: <주소>
// 기록에서 연 지난 괘는 첫 줄이 "12월 9일의 괘 - 풍지관" 이다 (오늘 뽑은 괘만 "오늘의 괘").
// 던질 때의 질문은 넣지 않는다 (사적인 글일 수 있다).
'use strict';

const sameLocalDay = (a, b) => new Date(a).toDateString() === new Date(b).toDateString();

function titleLine(p, now) {
  const r = p.strings.result;
  const name = p.lang === 'ko' ? p.primary.name_ko : p.primary.name_en;
  if (!p.ts || sameLocalDay(p.ts, now)) return r.share_title.replace('{name}', name);
  const date = new Date(p.ts).toLocaleDateString(p.lang === 'ko' ? 'ko-KR' : 'en-US', { month: 'long', day: 'numeric' });
  return r.share_title_dated.replace('{date}', date).replace('{name}', name);
}

// opts.link = 설치 안내 주소, opts.now = 오늘을 가를 기준 시각 (시험용, 기본은 지금)
function buildShareText(p, opts = {}) {
  if (!p || !p.primary || !p.strings) throw new Error('share: payload 없음');
  const s = p.strings;
  const r = s.result;
  const h = p.primary;
  return [
    titleLine(p, opts.now ?? Date.now()),
    h.tagline,
    '',
    h.core,
    '',
    `${s.app_name} · ${s.tagline}`,
    ...(opts.link ? [r.share_install.replace('{url}', opts.link)] : []),
  ].join('\n');
}

module.exports = { buildShareText };
