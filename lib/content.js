// 정적 콘텐츠 로더 — 시작 시 1회 읽고 캐시 (완전 오프라인)
'use strict';
const fs = require('fs');
const path = require('path');

const cache = new Map();

function readJson(file) {
  return JSON.parse(fs.readFileSync(file, 'utf8'));
}

function cached(key, loader) {
  if (!cache.has(key)) cache.set(key, loader());
  return cache.get(key);
}

// hexagrams.base.json — 언어 무관 메타 (이름 3종, lines, 한문 원문)
function loadBase(rootDir) {
  return cached('base', () => readJson(path.join(rootDir, 'content', 'hexagrams.base.json')));
}

function loadStrings(rootDir, lang) {
  return cached('strings:' + lang, () =>
    readJson(path.join(rootDir, 'content', `strings.${lang}.json`))
  );
}

// base 메타 + 언어별 해설 병합 → 결과 화면이 쓰는 완성형 객체
function loadHexagram(rootDir, lang, num) {
  return cached(`hex:${lang}:${num}`, () => {
    const base = loadBase(rootDir).find((h) => h.num === num);
    if (!base) throw new Error('bad hexagram num: ' + num);
    const nn = String(num).padStart(2, '0');
    const localized = readJson(path.join(rootDir, 'content', lang, 'hexagrams', `${nn}.json`));
    return { ...base, ...localized, num }; // num은 base가 정본
  });
}

function clearCache() {
  cache.clear();
}

module.exports = { loadBase, loadStrings, loadHexagram, clearCache };
