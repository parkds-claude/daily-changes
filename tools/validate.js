#!/usr/bin/env node
// 콘텐츠 전수 검증 — 외부 의존성 없음. `npm run validate`
// 검사: 필드·타입·분량 / base와 num·파일명 일치 / ko·en 64파일 존재 / 톤 규칙(금지어·빈도)
'use strict';
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const base = JSON.parse(fs.readFileSync(path.join(ROOT, 'content', 'hexagrams.base.json'), 'utf8'));

// 분량 규칙 (설계 D2 — ko는 한글 기준, en은 영문이 1.8~2배 길어지는 것 반영)
const LIMITS = {
  ko: {
    tagline: [6, 40],
    gwasa_translation: [10, 160],
    core: [180, 520],
    lens: [100, 320],
    caution: [8, 70],
    reflection: [8, 90],
    line_translation: [8, 140],
    line_guidance: [100, 320],
  },
  en: {
    tagline: [10, 80],
    gwasa_translation: [20, 320],
    core: [300, 1000],
    lens: [170, 620],
    caution: [15, 140],
    reflection: [15, 170],
    line_translation: [15, 280],
    line_guidance: [170, 620],
  },
};

// 톤 규칙 (설계 D2): 특정 개인·직군·연령 맥락 금지, 과한 회사 용어는 파일당 1회로 제한
const FORBIDDEN = {
  ko: ['특정 연령대는', '우리 아이', '제 아내', '제 남편'], // 특정 개인·가족 맥락을 가정하는 표현
  en: ['your boss', 'your manager', 'salaryman'],
};
const RATIONED = {
  ko: ['결재', '팀장', '연봉', '부장', '과장', '상사', '사표'],
  en: ['manager', 'promotion', 'paycheck'],
};

const errors = [];
function err(file, msg) {
  errors.push(`${file}: ${msg}`);
}

function checkLen(file, field, text, [min, max]) {
  if (typeof text !== 'string') return err(file, `${field}: 문자열 아님`);
  const n = text.trim().length;
  if (n < min || n > max) err(file, `${field}: 길이 ${n} (허용 ${min}~${max})`);
}

function textOf(data) {
  // 파일 내 모든 해설 텍스트를 이어붙여 톤 검사에 사용
  return [
    data.tagline, data.gwasa_translation, data.core,
    ...Object.values(data.lens || {}),
    ...(data.cautions || []), ...(data.reflections || []),
    ...(data.lines || []).flatMap((l) => [l.translation, l.guidance]),
  ].filter(Boolean).join('\n');
}

function validateFile(lang, num) {
  const nn = String(num).padStart(2, '0');
  const rel = `content/${lang}/hexagrams/${nn}.json`;
  const file = path.join(ROOT, rel);
  if (!fs.existsSync(file)) return err(rel, '파일 없음');

  let data;
  try {
    data = JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch (e) {
    return err(rel, 'JSON 파싱 실패: ' + e.message);
  }

  const L = LIMITS[lang];
  if (data.num !== num) err(rel, `num=${data.num} ≠ 파일명 ${num}`);

  checkLen(rel, 'tagline', data.tagline, L.tagline);
  checkLen(rel, 'gwasa_translation', data.gwasa_translation, L.gwasa_translation);
  checkLen(rel, 'core', data.core, L.core);

  const lensKeys = ['work', 'relations', 'money', 'wellbeing'];
  if (!data.lens || typeof data.lens !== 'object') {
    err(rel, 'lens 없음');
  } else {
    for (const k of lensKeys) checkLen(rel, `lens.${k}`, data.lens[k], L.lens);
    const extra = Object.keys(data.lens).filter((k) => !lensKeys.includes(k));
    if (extra.length) err(rel, `lens에 알 수 없는 키: ${extra}`);
  }

  if (!Array.isArray(data.cautions) || data.cautions.length < 2 || data.cautions.length > 4) {
    err(rel, `cautions ${data.cautions?.length}개 (2~4 필요)`);
  } else {
    data.cautions.forEach((c, i) => checkLen(rel, `cautions[${i}]`, c, L.caution));
  }

  if (!Array.isArray(data.reflections) || data.reflections.length < 1 || data.reflections.length > 2) {
    err(rel, `reflections ${data.reflections?.length}개 (1~2 필요)`);
  } else {
    data.reflections.forEach((r, i) => {
      checkLen(rel, `reflections[${i}]`, r, L.reflection);
      if (!/[?？]\s*$/.test(r.trim())) err(rel, `reflections[${i}]: 질문형(?)이어야 함`);
    });
  }

  if (!Array.isArray(data.lines) || data.lines.length !== 6) {
    err(rel, `lines ${data.lines?.length}개 (6 필요)`);
  } else {
    data.lines.forEach((l, i) => {
      checkLen(rel, `lines[${i}].translation`, l.translation, L.line_translation);
      checkLen(rel, `lines[${i}].guidance`, l.guidance, L.line_guidance);
    });
  }

  // 허용 외 최상위 키 (오타 방지)
  const allowed = ['num', 'tagline', 'gwasa_translation', 'core', 'lens', 'cautions', 'reflections', 'lines'];
  for (const k of Object.keys(data)) {
    if (!allowed.includes(k)) err(rel, `알 수 없는 최상위 키: ${k}`);
  }

  // 톤 규칙
  const all = textOf(data);
  const lower = all.toLowerCase();
  for (const w of FORBIDDEN[lang]) {
    if (lower.includes(w.toLowerCase())) err(rel, `금지어 사용: "${w}"`);
  }
  for (const w of RATIONED[lang]) {
    const re = new RegExp(w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi');
    const n = (all.match(re) || []).length;
    if (n > 1) err(rel, `제한 단어 "${w}" ${n}회 (파일당 최대 1회)`);
  }
}

// strings 파일 상호 키 검증 (ko/en 구조 동일해야 함)
function keyShape(obj, prefix = '') {
  if (Array.isArray(obj)) return [`${prefix}[]`];
  if (obj && typeof obj === 'object') {
    return Object.keys(obj).sort().flatMap((k) => keyShape(obj[k], `${prefix}.${k}`));
  }
  return [prefix];
}
function validateStrings() {
  const ko = JSON.parse(fs.readFileSync(path.join(ROOT, 'content', 'strings.ko.json'), 'utf8'));
  const en = JSON.parse(fs.readFileSync(path.join(ROOT, 'content', 'strings.en.json'), 'utf8'));
  const a = keyShape(ko).join('\n');
  const b = keyShape(en).join('\n');
  if (a !== b) err('strings.*.json', 'ko/en 키 구조 불일치');
  if (ko.presets.length !== 7 || en.presets.length !== 7) err('strings.*.json', '프리셋은 7개');
}

// ---------- main ----------
if (base.length !== 64) err('hexagrams.base.json', `64괘가 아님: ${base.length}`);
validateStrings();
// 사용법: node tools/validate.js [ko|en] [시작-끝]  (예: node tools/validate.js ko 9-16)
const langs = process.argv[2] ? [process.argv[2]] : ['ko', 'en'];
const range = /^(\d+)-(\d+)$/.exec(process.argv[3] || '');
const [from, to] = range ? [+range[1], +range[2]] : [1, 64];
for (const lang of langs) {
  for (let num = from; num <= to; num++) validateFile(lang, num);
}

if (errors.length) {
  console.error(`✗ ${errors.length}건 실패`);
  for (const e of errors.slice(0, 80)) console.error('  -', e);
  if (errors.length > 80) console.error(`  … 외 ${errors.length - 80}건`);
  process.exit(1);
}
console.log(`✓ 콘텐츠 검증 통과 (${langs.join(', ')} × 64괘 + strings)`);
