// 노크 발화 판정 — 순수 함수 (main.js의 tick이 사용, 단위 테스트 대상)
//
// D8: 잠자기·꺼짐으로 노크 시각을 지나쳤으면 +GRACE시간까지는 보충 노크,
//     그 이후는 그날 스킵 (오후에 "아침 노크"가 오는 어색함 방지)
'use strict';

const KNOCK_GRACE_HOURS = 2;

// settings: { knockEnabled, onboarded, knockHour, lastKnockDay }
// now: Date → { knock: boolean, dayKey: string|null }
function shouldKnock(settings, now) {
  if (!settings.knockEnabled || !settings.onboarded) return { knock: false, dayKey: null };
  const h = now.getHours();
  if (h < settings.knockHour || h >= settings.knockHour + 1 + KNOCK_GRACE_HOURS) {
    return { knock: false, dayKey: null };
  }
  const dayKey = now.toDateString();
  if (settings.lastKnockDay === dayKey) return { knock: false, dayKey: null };
  return { knock: true, dayKey };
}

module.exports = { shouldKnock, KNOCK_GRACE_HOURS };
