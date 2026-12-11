#!/usr/bin/env node
// lib/ 단위 테스트 — 외부 의존성 없는 자체 러너
'use strict';
const path = require('path');
const fs = require('fs');
const os = require('os');

let pass = 0;
let fail = 0;
function test(name, fn) {
  try {
    fn();
    pass++;
    console.log(`  ✓ ${name}`);
  } catch (e) {
    fail++;
    console.error(`  ✗ ${name}\n    ${e.message}`);
  }
}
function eq(a, b, msg) {
  const ja = JSON.stringify(a);
  const jb = JSON.stringify(b);
  if (ja !== jb) throw new Error(`${msg || 'assert'}: ${ja} !== ${jb}`);
}
function ok(v, msg) {
  if (!v) throw new Error(msg || 'expected truthy');
}

// ---------- iching ----------
const iching = require('../lib/iching');
const base = JSON.parse(
  fs.readFileSync(path.join(__dirname, '..', 'content', 'hexagrams.base.json'), 'utf8')
);

console.log('lib/iching.js');

test('toss: 고정 rng로 4가지 결과 전부 재현', () => {
  // rng 3개 값 = 동전 3개. <0.5 = 앞(1)
  const mk = (vals) => { let i = 0; return () => vals[i++]; };
  eq(iching.toss(mk([0.9, 0.9, 0.9])).value, 6, '뒤뒤뒤=노음 6');
  eq(iching.toss(mk([0.1, 0.9, 0.9])).value, 7, '앞뒤뒤=소양 7');
  eq(iching.toss(mk([0.1, 0.1, 0.9])).value, 8, '앞앞뒤=소음 8');
  eq(iching.toss(mk([0.1, 0.1, 0.1])).value, 9, '앞앞앞=노양 9');
  eq(iching.toss(mk([0.1, 0.9, 0.1])).coins, [1, 0, 1], 'coins 배열 보존');
});

test('toss: 확률 분포 2:6:6:2/16 (10만회 몬테카를로)', () => {
  const n = 100000;
  const cnt = { 6: 0, 7: 0, 8: 0, 9: 0 };
  for (let i = 0; i < n; i++) cnt[iching.toss().value]++;
  // 기대: 6→1/8, 7→3/8, 8→3/8, 9→1/8 (±1.5%p 허용)
  ok(Math.abs(cnt[6] / n - 0.125) < 0.015, `노음 분포 이탈: ${cnt[6] / n}`);
  ok(Math.abs(cnt[7] / n - 0.375) < 0.015, `소양 분포 이탈: ${cnt[7] / n}`);
  ok(Math.abs(cnt[8] / n - 0.375) < 0.015, `소음 분포 이탈: ${cnt[8] / n}`);
  ok(Math.abs(cnt[9] / n - 0.125) < 0.015, `노양 분포 이탈: ${cnt[9] / n}`);
});

test('linesFromValues: 7/9=양(1), 6/8=음(0)', () => {
  eq(iching.linesFromValues([9, 7, 8, 6, 7, 8]), [1, 1, 0, 0, 1, 0]);
});

test('movingLines: 6과 9만 변효', () => {
  eq(iching.movingLines([9, 7, 8, 6, 7, 8]), [0, 3]);
  eq(iching.movingLines([7, 8, 7, 8, 7, 8]), []);
});

test('transformedLines: 변효 뒤집기, 없으면 null', () => {
  eq(iching.transformedLines([9, 7, 8, 6, 7, 8]), [0, 1, 0, 1, 1, 0]);
  eq(iching.transformedLines([7, 8, 7, 8, 7, 8]), null);
});

test('findHexagram: 수천수 [1,1,1,0,1,0] → 5번', () => {
  eq(iching.findHexagram(base, [1, 1, 1, 0, 1, 0]).num, 5);
  eq(iching.findHexagram(base, [1, 1, 1, 1, 1, 1]).num, 1);
  eq(iching.findHexagram(base, [0, 0, 0, 0, 0, 0]).num, 2);
});

test('findHexagram: 64괘 lines 전부 유일 + 조회 가능', () => {
  const seen = new Set();
  for (const h of base) {
    const key = h.lines.join('');
    ok(!seen.has(key), `중복 lines: ${key}`);
    seen.add(key);
    eq(iching.findHexagram(base, h.lines).num, h.num);
  }
  eq(seen.size, 64);
});

test('castReading: 건괘 초효 노양 → 지괘 천풍구(44)', () => {
  // 건(1) 여섯 효 전부 양, 초효만 9(변효) → 초효가 음으로 → 天風姤(44) [0,1,1,1,1,1]
  const r = iching.castReading([9, 7, 7, 7, 7, 7], base);
  eq(r.primary.num, 1);
  eq(r.moving, [0]);
  eq(r.transformed.num, 44);
});

test('castReading: 변효 없으면 transformed null', () => {
  const r = iching.castReading([7, 8, 7, 8, 7, 8], base);
  eq(r.primary.num, 63, '아래부터 양음양음양음 [1,0,1,0,1,0] = 수화기제(63)');
  eq(r.transformed, null);
});

test('castReading: 6개 아니면 throw', () => {
  let threw = false;
  try { iching.castReading([7, 7, 7], base); } catch { threw = true; }
  ok(threw);
});

test('castReading: 6~9 밖의 값이면 throw (IPC 방어)', () => {
  let threw = false;
  try { iching.castReading([7, 7, 7, 7, 7, 'x'], base); } catch { threw = true; }
  ok(threw, '문자열 거부');
  threw = false;
  try { iching.castReading([5, 7, 7, 7, 7, 7], base); } catch { threw = true; }
  ok(threw, '범위 밖 숫자 거부');
});

// ---------- store ----------
const store = require('../lib/store');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'dc-test-'));

console.log('lib/store.js');

test('settings: 기본값 → 저장 → 로드 왕복', () => {
  const f = path.join(tmp, 'settings.json');
  const s = store.loadSettings(f);
  eq(s.lang, 'ko');
  eq(s.knockHour, 9);
  eq(s.onboarded, false);
  s.lang = 'en';
  s.onboarded = true;
  store.saveSettings(f, s);
  eq(store.loadSettings(f).lang, 'en');
});

test('settings: 파손 파일 → 기본값 복구', () => {
  const f = path.join(tmp, 'broken.json');
  fs.writeFileSync(f, '{invalid json');
  eq(store.loadSettings(f).lang, 'ko');
});

test('history: append → load 최신순', () => {
  const f = path.join(tmp, 'history.json');
  store.appendHistory(f, { ts: 1000, lang: 'ko', question: 'q1', values: [7, 7, 7, 7, 7, 7], primaryNum: 1, movingLines: [], transformedNum: null });
  store.appendHistory(f, { ts: 2000, lang: 'ko', question: 'q2', values: [8, 8, 8, 8, 8, 8], primaryNum: 2, movingLines: [], transformedNum: null });
  const h = store.loadHistory(f);
  eq(h.length, 2);
  eq(h[0].question, 'q2', '최신이 먼저');
});

test('history: 1000건 초과 시 오래된 것부터 롤링', () => {
  const f = path.join(tmp, 'roll.json');
  for (let i = 0; i < 1005; i++) {
    store.appendHistory(f, { ts: i, lang: 'ko', question: 'q' + i, values: [7, 7, 7, 7, 7, 7], primaryNum: 1, movingLines: [], transformedNum: null });
  }
  const h = store.loadHistory(f);
  eq(h.length, 1000);
  eq(h[0].question, 'q1004', '가장 최신 유지');
  eq(h[999].question, 'q5', '가장 오래된 5건 제거');
});

test('history: 파손 파일 → 빈 배열', () => {
  const f = path.join(tmp, 'hbroken.json');
  fs.writeFileSync(f, 'not json');
  eq(store.loadHistory(f), []);
});

// ---------- schedule ----------
const schedule = require('../lib/schedule');

console.log('lib/schedule.js');

test('shouldKnock: 노크 시각 정시에 발화 + dayKey 반환', () => {
  const s = { knockEnabled: true, onboarded: true, knockHour: 9, lastKnockDay: '' };
  const now = new Date(2026, 6, 10, 9, 0, 10);
  const r = schedule.shouldKnock(s, now);
  eq(r.knock, true);
  eq(r.dayKey, now.toDateString());
});

test('shouldKnock: grace 구간(+2h) 내 보충 발화, 그 이후는 스킵', () => {
  const s = { knockEnabled: true, onboarded: true, knockHour: 9, lastKnockDay: '' };
  eq(schedule.shouldKnock(s, new Date(2026, 6, 10, 11, 59)).knock, true, '11:59 = grace 안');
  eq(schedule.shouldKnock(s, new Date(2026, 6, 10, 12, 0)).knock, false, '12:00 = grace 밖');
  eq(schedule.shouldKnock(s, new Date(2026, 6, 10, 8, 59)).knock, false, '노크 시각 전');
});

test('shouldKnock: knockMinute 분 단위 시각 지원 (07:10)', () => {
  const s = { knockEnabled: true, onboarded: true, knockHour: 7, knockMinute: 10, lastKnockDay: '' };
  eq(schedule.shouldKnock(s, new Date(2026, 6, 10, 7, 9)).knock, false, '07:09 = 노크 전');
  eq(schedule.shouldKnock(s, new Date(2026, 6, 10, 7, 10)).knock, true, '07:10 = 발화');
  eq(schedule.shouldKnock(s, new Date(2026, 6, 10, 10, 9)).knock, true, '10:09 = grace 안');
  eq(schedule.shouldKnock(s, new Date(2026, 6, 10, 10, 10)).knock, false, '10:10 = grace 밖');
});

test('shouldKnock: 같은 날 중복 발화 방지', () => {
  const now = new Date(2026, 6, 10, 9, 5);
  const s = { knockEnabled: true, onboarded: true, knockHour: 9, lastKnockDay: now.toDateString() };
  eq(schedule.shouldKnock(s, now).knock, false);
  // 다음 날은 다시 발화
  const tomorrow = new Date(2026, 6, 11, 9, 5);
  eq(schedule.shouldKnock(s, tomorrow).knock, true);
});

test('shouldKnock: 꺼짐/온보딩 전에는 발화하지 않음', () => {
  const now = new Date(2026, 6, 10, 9, 0);
  eq(schedule.shouldKnock({ knockEnabled: false, onboarded: true, knockHour: 9 }, now).knock, false);
  eq(schedule.shouldKnock({ knockEnabled: true, onboarded: false, knockHour: 9 }, now).knock, false);
});

test('store: 파손 파일은 .bak으로 백업 후 기본값 복구', () => {
  const f = path.join(tmp, 'corrupt.json');
  fs.writeFileSync(f, '{broken!!');
  store.loadSettings(f);
  ok(fs.existsSync(f + '.bak'), '.bak 백업 생성');
  eq(fs.readFileSync(f + '.bak', 'utf8'), '{broken!!', '백업 내용 = 원본 파손 파일');
});

// ---------- autostart ----------
const autostart = require('../lib/autostart');

console.log('lib/autostart.js');

test('autostart: plist 생성·확인·삭제 왕복', () => {
  const f = path.join(tmp, 'com.dailychanges.app.plist');
  eq(autostart.isEnabled(f), false);
  autostart.enable('/usr/local/bin/electron', '/Users/x/daily changes & more', f);
  ok(autostart.isEnabled(f));
  const xml = fs.readFileSync(f, 'utf8');
  ok(xml.includes('<string>/usr/local/bin/electron</string>'), '실행 파일 경로');
  ok(xml.includes('daily changes &amp; more'), 'XML 이스케이프');
  ok(xml.includes('<key>RunAtLoad</key><true/>'), 'RunAtLoad');
  autostart.disable(f);
  eq(autostart.isEnabled(f), false);
});

// ---------- content ----------
const content = require('../lib/content');
const root = path.join(__dirname, '..');

console.log('lib/content.js');

test('loadBase: 64괘', () => {
  eq(content.loadBase(root).length, 64);
});

test('loadStrings: ko/en 필수 키 존재', () => {
  for (const lang of ['ko', 'en']) {
    const s = content.loadStrings(root, lang);
    ok(s.app_name, `${lang} app_name`);
    ok(Array.isArray(s.presets) && s.presets.length === 7, `${lang} 프리셋 7개`);
  }
});

test('loadHexagram: base+lang 병합 (콘텐츠 파일 존재 시)', () => {
  const p = path.join(root, 'content', 'ko', 'hexagrams', '05.json');
  if (!fs.existsSync(p)) { console.log('    (콘텐츠 미생성 — 건너뜀)'); return; }
  const h = content.loadHexagram(root, 'ko', 5);
  eq(h.num, 5);
  ok(h.name_hanja === '水天需');
  ok(h.core && h.lens && h.lens.work, '병합된 해설 필드');
  ok(h.gwasa.hanmun.startsWith('需'), 'base 병합 유지');
});

// ---------- share ----------
const share = require('../lib/share');

console.log('lib/share.js');

// main.js buildReadingPayload() 와 같은 모양을 만든다 (Electron 없이)
function payloadFor(values, lang, question) {
  const r = iching.castReading(values, content.loadBase(root));
  const t = r.transformed ? content.loadHexagram(root, lang, r.transformed.num) : null;
  return {
    lang, question, values, moving: r.moving,
    primary: content.loadHexagram(root, lang, r.primary.num),
    transformed: t && { num: t.num, name_ko: t.name_ko, name_hanja: t.name_hanja, name_en: t.name_en, unicode: t.unicode, tagline: t.tagline },
    strings: content.loadStrings(root, lang),
  };
}

test('buildShareText: 49괘 (ko) — 이름 · 괘사 · 음독 · 오늘의 흐름만, 변효 · 지괘 · 질문은 뺀다', () => {
  const p = payloadFor([7, 8, 9, 7, 9, 8], 'ko', '비밀 질문');
  const text = share.buildShareText(p);
  ok(text.startsWith('䷰ 49번째 괘 · 택화혁 澤火革'), '첫 줄: ' + text.split('\n')[0]);
  ok(text.includes(p.primary.gwasa.hanmun) && text.includes(`(${p.primary.gwasa.eumdok})`), '괘사 + 음독');
  ok(text.includes('[오늘의 흐름]') && text.includes(p.primary.core), '오늘의 흐름');
  ok(!text.includes('변효') && !text.includes('[흐름이 향하는 곳]'), '변효 · 지괘가 들어가면 안 된다');
  ok(!text.includes('비밀 질문'), '질문이 들어가면 안 된다');
});

test('buildShareText: 영어는 음독이 없고 영문 이름을 쓴다', () => {
  const p = payloadFor([7, 8, 9, 7, 9, 8], 'en', '');
  const text = share.buildShareText(p);
  ok(text.startsWith('䷰ Hexagram 49 · Revolution · 澤火革'), '첫 줄: ' + text.split('\n')[0]);
  ok(!text.includes(p.primary.gwasa.eumdok || '@@'), '음독 없음');
  ok(!text.includes('moving') && !text.includes('Where this is heading'), '변효 · 지괘 없음');
});

test('buildShareText: 64괘 × ko/en, 변효 없음 · 모두 변효 — 빈 값(undefined/null) 없음', () => {
  for (const lang of ['ko', 'en']) {
    for (const h of content.loadBase(root)) {
      const still = h.lines.map((b) => (b ? 7 : 8));
      const all = h.lines.map((b) => (b ? 9 : 6));
      for (const values of [still, all]) {
        const text = share.buildShareText(payloadFor(values, lang, ''));
        ok(!/undefined|null|\[object/.test(text), `${lang} ${h.num}괘: 빈 값`);
        ok(text.includes(h.gwasa.hanmun), `${lang} ${h.num}괘: 괘사`);
      }
    }
  }
});

test('buildShareText: 설치 안내 링크는 글 맨 끝 한 줄, 주지 않으면 없다', () => {
  const p = payloadFor([7, 8, 9, 7, 9, 8], 'ko', '');
  const url = require('../package.json').homepage;
  ok(/^https:\/\/github\.com\/[\w-]+\/daily-changes$/.test(url), 'package.json homepage: ' + url);
  const lines = share.buildShareText(p, { link: url }).split('\n');
  eq(lines[lines.length - 1], `맥에서 무료로 써 보기: ${url}`);
  ok(!share.buildShareText(p).includes('http'), '링크 없이 부르면 주소가 없다');
  const en = share.buildShareText(payloadFor([7, 8, 9, 7, 9, 8], 'en', ''), { link: url }).split('\n');
  eq(en[en.length - 1], `Try it free on your Mac: ${url}`);
});

test('buildShareCaption: 이름 · 요약 · 설치 안내 3줄만 (해설 · 질문 없음)', () => {
  const p = payloadFor([7, 8, 9, 7, 9, 8], 'ko', '비밀 질문');
  const url = require('../package.json').homepage;
  const lines = share.buildShareCaption(p, { link: url }).split('\n');
  eq(lines.length, 3);
  ok(lines[0].startsWith('䷰ 49번째 괘'), lines[0]);
  eq(lines[1], p.primary.tagline);
  eq(lines[2], `맥에서 무료로 써 보기: ${url}`);
  eq(share.buildShareCaption(p).split('\n').length, 2, '링크 없이 부르면 2줄');
});

test('buildShareText: payload 가 없으면 throw', () => {
  let threw = false;
  try { share.buildShareText(null); } catch (_) { threw = true; }
  ok(threw);
});

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
