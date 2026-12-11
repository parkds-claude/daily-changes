// 공유 글 만들기 — 결과 화면의 "공유하기" (설계 D16 · D17)
// 입력: main.js buildReadingPayload() 가 만든 객체(화면에 보이는 언어), opts.link = 설치 안내 주소(package.json homepage).
// 출력: 공유 카드 그림과 함께 보내는 글. 꼴은 2026-12-11 사용자가 정했다:
//   오늘의 괘 - 풍지관
//   제물을 올리기 전, 가장 고요한 순간이에요
//   (빈 줄) 오늘의 흐름 (빈 줄)
//   DailyChanges · 비엔나소시지 비니가 뽑아 주는 주역 64괘   ← 카드 아래 내용과 같다
//   맥에서 무료로 써 보기: <주소>
// 던질 때의 질문은 넣지 않는다 (사적인 글일 수 있다).
'use strict';

function buildShareText(p, opts = {}) {
  if (!p || !p.primary || !p.strings) throw new Error('share: payload 없음');
  const s = p.strings;
  const r = s.result;
  const h = p.primary;
  const name = p.lang === 'ko' ? h.name_ko : h.name_en;
  return [
    r.share_title.replace('{name}', name),
    h.tagline,
    '',
    h.core,
    '',
    `${s.app_name} · ${s.tagline}`,
    ...(opts.link ? [r.share_install.replace('{url}', opts.link)] : []),
  ].join('\n');
}

module.exports = { buildShareText };
