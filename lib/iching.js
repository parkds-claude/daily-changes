// 동전법·변효·지괘 코어 — 순수 함수, Electron/DOM 무관 (단위 테스트 대상)
//
// 정통 3동전법: 동전 3개, 앞=3점·뒤=2점, 합계로 효를 정한다.
//   앞 0개 = 6 노음(老陰, 음 변효)   확률 1/8
//   앞 1개 = 7 소양(少陽, 양)        확률 3/8
//   앞 2개 = 8 소음(少陰, 음)        확률 3/8
//   앞 3개 = 9 노양(老陽, 양 변효)   확률 1/8
// lines 배열은 아래(초효) → 위(상효). hexagrams.base.json과 동일 규격.
'use strict';

const YANG = new Set([7, 9]);
const MOVING = new Set([6, 9]);

// 동전 3개를 던져 효 하나를 얻는다. rng 주입식(테스트 재현용).
// coins: [1,0,1] 식 앞(1)/뒤(0) — 렌더러의 동전 애니메이션이 그대로 사용.
function toss(rng = Math.random) {
  const coins = [0, 0, 0].map(() => (rng() < 0.5 ? 1 : 0));
  const heads = coins.reduce((a, b) => a + b, 0);
  return { coins, value: heads + 6 }; // 앞n개 → n+6 = 6/7/8/9
}

// 효 값 6개 → 본괘 lines (양=1, 음=0)
function linesFromValues(values) {
  return values.map((v) => (YANG.has(v) ? 1 : 0));
}

// 변효 인덱스 배열 (0=초효 … 5=상효)
function movingLines(values) {
  return values.map((v, i) => (MOVING.has(v) ? i : -1)).filter((i) => i >= 0);
}

// 지괘 lines — 변효(6↔9)만 음양 반전. 변효가 없으면 null.
function transformedLines(values) {
  if (!values.some((v) => MOVING.has(v))) return null;
  return values.map((v) => (v === 9 ? 0 : v === 6 ? 1 : YANG.has(v) ? 1 : 0));
}

// lines → base 항목 (King Wen 번호 조회)
function findHexagram(base, lines) {
  const key = lines.join('');
  const hit = base.find((h) => h.lines.join('') === key);
  if (!hit) throw new Error('unknown hexagram: ' + key);
  return hit;
}

// 던지기 6회 결과 전체를 리딩으로 조립
function castReading(values, base) {
  if (!Array.isArray(values) || values.length !== 6) throw new Error('need 6 values');
  if (!values.every((v) => v === 6 || v === 7 || v === 8 || v === 9)) {
    throw new Error('values must be 6..9');
  }
  const lines = linesFromValues(values);
  const primary = findHexagram(base, lines);
  const moving = movingLines(values);
  const tLines = transformedLines(values);
  const transformed = tLines ? findHexagram(base, tLines) : null;
  return { values, lines, primary, moving, transformed };
}

module.exports = { toss, linesFromValues, movingLines, transformedLines, findHexagram, castReading };
