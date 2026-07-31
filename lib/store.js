// 설정·히스토리 저장 — 경로 주입식(테스트 격리), 파손 시 안전 복구
'use strict';
const fs = require('fs');
const path = require('path');

const DEFAULT_SETTINGS = {
  lang: 'ko',        // 'ko' | 'en'
  knockHour: 9,      // 매일 노크 시각 (0~23)
  knockMinute: 0,    // 노크 분 (0~59) — 트레이 프리셋은 정시, 분 단위는 settings.json 직접 편집
  knockEnabled: true,
  onboarded: false,  // 첫 실행 온보딩 완료 여부
};

const HISTORY_MAX = 1000; // 오래된 기록부터 롤링 (로컬 전용 데이터)

function readJson(file, fallback) {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch (e) {
    // 파일이 존재하는데 파싱이 실패한 경우 = 파손 — 조용히 덮어쓰기 전에 백업을 남긴다
    if (e.code !== 'ENOENT' && fs.existsSync(file)) {
      try { fs.copyFileSync(file, file + '.bak'); } catch { /* 백업 실패해도 진행 */ }
      console.error(`[store] 파손된 파일을 기본값으로 대체 (백업: ${file}.bak)`);
    }
    return fallback;
  }
}

// 원자적 쓰기: tmp에 쓴 뒤 rename — 쓰기 도중 크래시로 파일이 잘리는 것을 방지
function writeJson(file, data) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const tmp = file + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(data, null, 1));
  fs.renameSync(tmp, file);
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
