// 설정·히스토리 저장 — 경로 주입식(테스트 격리), 파손 시 안전 복구
'use strict';
const fs = require('fs');
const path = require('path');

const DEFAULT_SETTINGS = {
  lang: 'ko',        // 'ko' | 'en'
  knockHour: 9,      // 매일 노크 시각 (0~23)
  knockEnabled: true,
  onboarded: false,  // 첫 실행 온보딩 완료 여부
};

const HISTORY_MAX = 1000; // 오래된 기록부터 롤링 (로컬 전용 데이터)

function readJson(file, fallback) {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch {
    return fallback;
  }
}

function writeJson(file, data) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(data, null, 1));
}

function loadSettings(file) {
  const raw = readJson(file, {});
  return { ...DEFAULT_SETTINGS, ...(raw && typeof raw === 'object' ? raw : {}) };
}

function saveSettings(file, settings) {
  writeJson(file, settings);
}

// entry: { ts, lang, question, values, primaryNum, movingLines, transformedNum }
function appendHistory(file, entry) {
  const list = loadHistoryRaw(file);
  list.push(entry);
  if (list.length > HISTORY_MAX) list.splice(0, list.length - HISTORY_MAX);
  writeJson(file, list);
}

function loadHistoryRaw(file) {
  const raw = readJson(file, []);
  return Array.isArray(raw) ? raw : [];
}

// 최신순으로 반환 (히스토리 화면·트레이 "마지막 괘"가 [0]을 쓴다)
function loadHistory(file) {
  return loadHistoryRaw(file).slice().reverse();
}

module.exports = { DEFAULT_SETTINGS, loadSettings, saveSettings, appendHistory, loadHistory };
