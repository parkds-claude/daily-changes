// 렌더러 ↔ 메인 최소 통로 — 화이트리스트 밖의 채널은 노출하지 않는다 (설계 D3)
'use strict';
const { contextBridge, ipcRenderer } = require('electron');

const INVOKE = new Set([
  'get-init',      // → { lang, strings, settings }
  'do-toss',       // → { coins, value }  (랜덤은 메인에서 — 단일 소스)
  'finish-cast',   // (values, question) → 결과 카드 데이터 전체
  'get-history',   // → 최신순 목록 (표시용 요약 포함)
  'get-reading',   // (ts) → 과거 리딩 재구성 + 결과 창 열기
  'get-strings',   // (lang) → 해당 언어 UI 문구 (온보딩 언어 미리보기용)
  'get-reading-lang', // (lang) → 지금 보는 괘를 그 언어로 (결과 화면 "영어로 보기")
  'share-reading', // ({lang, x, y}) → 공유 메뉴 띄우기 (결과 화면 "공유하기")
]);

const SEND = new Set([
  'knock-accept', 'knock-dismiss',
  'open-throw', 'open-history', 'close-window', 'throw-again',
  'onboarding-done', // (설정 객체)
]);

contextBridge.exposeInMainWorld('dc', {
  invoke(channel, ...args) {
    if (!INVOKE.has(channel)) throw new Error('blocked channel: ' + channel);
    return ipcRenderer.invoke(channel, ...args);
  },
  send(channel, ...args) {
    if (!SEND.has(channel)) throw new Error('blocked channel: ' + channel);
    ipcRenderer.send(channel, ...args);
  },
});
