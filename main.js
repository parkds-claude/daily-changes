// DailyChanges — 매일 아침 노크, 동전 여섯 번, 오늘의 괘
// 구조: 트레이 상주 + 폴링 스케줄러 + frameless 창 (검증된 메뉴바 앱 패턴)
'use strict';
const { app, BrowserWindow, Tray, Menu, ipcMain, screen, nativeImage, powerMonitor, dialog, clipboard } = require('electron');
const { fileURLToPath } = require('url');
const path = require('path');
const fs = require('fs');

const iching = require('./lib/iching');
const content = require('./lib/content');
const store = require('./lib/store');
const schedule = require('./lib/schedule');
const autostart = require('./lib/autostart');
const share = require('./lib/share');

const ROOT = __dirname;

// 테스트 격리: 실제 사용자 설정/기록을 건드리지 않도록 데이터 경로 재지정 가능
if (process.env.DC_USER_DATA) app.setPath('userData', process.env.DC_USER_DATA);

// 단일 실행 잠금 — 두 번째 인스턴스는 조용히 종료 (트레이 중복 방지)
if (!process.env.DC_TEST && !app.requestSingleInstanceLock()) {
  app.quit();
}

let tray = null;
const wins = { knock: null, throw: null, result: null, history: null, onboarding: null };
let settings = null;
let lastReading = null; // { reading, question, ts } — "마지막 괘 다시 보기"용

const settingsPath = () => path.join(app.getPath('userData'), 'settings.json');
const historyPath = () => path.join(app.getPath('userData'), 'history.json');

function saveSettings() {
  store.saveSettings(settingsPath(), settings);
}

// 자동 시작 (D13): dev 실행은 LaunchAgent, 패키징된 .app은 표준 API
function setAutostart(on) {
  if (app.isPackaged) {
    app.setLoginItemSettings({ openAtLogin: on });
    return;
  }
  if (on) autostart.enable(process.execPath, ROOT);
  else autostart.disable();
}
function autostartEnabled() {
  return app.isPackaged ? app.getLoginItemSettings().openAtLogin : autostart.isEnabled();
}

// ---------- 리딩 데이터 조립 ----------
// 렌더러(result.html)가 바로 그릴 수 있는 완성형 객체를 만든다.
// lang 을 주면 그 언어로 만든다 (결과 화면의 "영어로 보기"). 기본은 설정 언어.
function buildReadingPayload(values, question, ts, lang = settings.lang) {
  const base = content.loadBase(ROOT);
  const r = iching.castReading(values, base);
  const primary = content.loadHexagram(ROOT, lang, r.primary.num);
  const transformed = r.transformed ? content.loadHexagram(ROOT, lang, r.transformed.num) : null;
  // 괘별 비니 일러스트 (D11/D14) — 파일이 있으면 결과 카드가 사용, 없으면 괘 문자 폴백
  const mascotFile = `${String(r.primary.num).padStart(2, '0')}.png`;
  const mascotImage = fs.existsSync(path.join(ROOT, 'assets', 'mascot', mascotFile))
    ? `../assets/mascot/${mascotFile}` : null;
  return {
    mascotImage,
    ts, lang, question: question || '',
    values, lines: r.lines, moving: r.moving,
    primary,
    transformed: transformed && {
      num: transformed.num, name_ko: transformed.name_ko, name_hanja: transformed.name_hanja,
      name_en: transformed.name_en, unicode: transformed.unicode, lines: transformed.lines,
      tagline: transformed.tagline,
    },
    strings: content.loadStrings(ROOT, lang),
  };
}

// ---------- windows ----------
function bottomRight(w, h) {
  const { workArea } = screen.getPrimaryDisplay();
  return {
    x: Math.round(workArea.x + workArea.width - w - 24),
    y: Math.round(workArea.y + workArea.height - h - 24),
  };
}

function baseWinOpts(w, h, pos) {
  return {
    width: w, height: h, ...(pos || {}),
    frame: false, transparent: true, resizable: false,
    alwaysOnTop: true, skipTaskbar: true, hasShadow: false, show: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  };
}

function openWindow(kind, file, w, h, opts = {}) {
  if (wins[kind]) { wins[kind].focus(); return wins[kind]; }
  const win = new BrowserWindow({ ...baseWinOpts(w, h, opts.pos), ...(opts.win || {}) });
  wins[kind] = win;
  win.setAlwaysOnTop(true, opts.top || 'floating');
  const query = { theme: process.env.DC_THEME || 'chrome', ...(opts.query || {}) };
  win.loadFile(path.join('windows', file), { query });
  win.once('ready-to-show', () => {
    if (win.isDestroyed()) return;
    if (opts.inactive) win.showInactive();
    else win.show();
  });
  win.on('closed', () => { if (wins[kind] === win) wins[kind] = null; });
  // 외부 URL 열기 차단 (완전 오프라인 앱 — 설계 D3)
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  win.webContents.on('will-navigate', (e) => e.preventDefault());
  // 오른쪽 단추 메뉴: 글 복사 · 전체 선택 · 그림 저장 (입력 칸에서는 붙여넣기도)
  win.webContents.on('context-menu', async (_e, params) => {
    const s = content.loadStrings(ROOT, settings.lang).result;
    const items = [];
    if (params.selectionText) items.push({ role: 'copy', label: s.copy });
    if (params.isEditable) items.push({ role: 'paste' });
    if (kind === 'result' || params.isEditable) items.push({ role: 'selectAll', label: s.select_all });
    const pic = await pictureAt(win, params);
    if (win.isDestroyed()) return;
    if (pic) {
      if (items.length) items.push({ type: 'separator' });
      items.push(
        { label: s.save_image, click: () => savePicture(win, pic) },
        { label: s.copy_image, click: async () => clipboard.writeImage(await pic.image()) },
      );
    }
    if (items.length) Menu.buildFromTemplate(items).popup({ window: win });
  });
  return win;
}

// ---------- 그림 저장 (오른쪽 단추 메뉴) ----------
// 누른 자리의 그림을 찾는다. 비니 그림은 원본 파일, 괘 그림(효 6줄 · 괘 글자)은 화면의 그 자리를 찍는다.
// 돌려주는 값: { name: 저장할 때의 기본 이름, image: () => NativeImage } 또는 null
async function pictureAt(win, params) {
  const assetsDir = path.join(ROOT, 'assets') + path.sep;
  if (params.mediaType === 'image' && params.srcURL.startsWith('file:')) {
    let file = null;
    try { file = fileURLToPath(params.srcURL); } catch (_) { /* 잘못된 주소는 무시 */ }
    if (file && file.startsWith(assetsDir)) {
      return { name: `vienni-${path.basename(file, path.extname(file))}.png`, image: () => nativeImage.createFromPath(file) };
    }
  }
  const x = Math.round(params.x), y = Math.round(params.y);
  const hit = await win.webContents.executeJavaScript(`(() => {
    const el = document.elementFromPoint(${x}, ${y});
    const box = el && el.closest('.minihex, .hexlines, .glyph');
    if (!box) return null;
    const r = box.getBoundingClientRect();
    const title = document.getElementById('name');
    return { x: r.x, y: r.y, width: r.width, height: r.height, title: title ? title.textContent : '' };
  })()`).catch(() => null);
  if (!hit || win.isDestroyed()) return null;
  // 오른쪽: 변효 표시(●)가 상자 밖으로 18px 나온다. 왼쪽: 결과 머리의 이름 칸(간격 16px)이 걸리지 않게 좁힌다.
  // 위아래: 닫기 단추가 걸리지 않게 좁힌다.
  const padL = 10, padR = 20, padY = 8;
  const [winW, winH] = win.getContentSize();
  const left = Math.max(0, Math.floor(hit.x - padL)), top = Math.max(0, Math.floor(hit.y - padY));
  const rect = {
    x: left, y: top,
    width: Math.min(winW, Math.ceil(hit.x + hit.width + padR)) - left,
    height: Math.min(winH, Math.ceil(hit.y + hit.height + padY)) - top,
  };
  if (rect.width <= 0 || rect.height <= 0) return null;
  // 메뉴가 뜨기 전에 찍어 둔다 (저장 창이 그 자리를 가리기 전에)
  const shot = await win.webContents.capturePage(rect);
  const safe = (hit.title || '').replace(/[\\/:*?"<>|]/g, '').trim();
  return { name: `hexagram${safe ? '-' + safe : ''}.png`, image: () => shot };
}

async function savePicture(win, pic) {
  const owner = win.isDestroyed() ? undefined : win;
  const opts = {
    defaultPath: path.join(app.getPath('downloads'), pic.name),
    filters: [{ name: 'PNG', extensions: ['png'] }],
  };
  const r = owner ? await dialog.showSaveDialog(owner, opts) : await dialog.showSaveDialog(opts);
  if (r.canceled || !r.filePath) return;
  try {
    fs.writeFileSync(r.filePath, (await pic.image()).toPNG());
  } catch (err) {
    dialog.showErrorBox('DailyChanges', String(err.message || err));
  }
}

// ---------- 공유하기 (결과 화면 맨 아래 단추, 설계 D16 · D17) ----------
// 메뉴: 보내기 ▸ (macOS 공유 메뉴: 공유 카드 그림 + 글) / 알림 한 줄 (글을 미리 복사해 둠)
// 카카오톡 공유 확장은 그림과 글을 함께 주면 그림만 보낸다. 그래서 메뉴를 띄울 때 글을 클립보드에 넣어 두고,
// 사용자가 카톡 대화창에 붙여 넣게 한다 (설계 D17, 2026-12-11).
// 앱은 네트워크에 직접 보내지 않는다. 보내는 일은 사용자가 고른 앱이 한다 (D3 유지).
const shareDir = () => path.join(app.getPath('temp'), 'DailyChanges-share');
const INSTALL_URL = require('./package.json').homepage; // 공유 글 끝의 설치 안내 주소 (정본: package.json)

const SHARE_KEEP_MS = 10 * 60 * 1000; // 공유한 그림 사본을 남겨 두는 시간 (메일 · AirDrop 이 다 읽도록)

// 10분 넘은 사본 폴더만 지운다. 방금 공유한 사본은 받는 앱이 아직 읽고 있을 수 있다.
function pruneShareDir() {
  const now = Date.now();
  for (const name of fs.readdirSync(shareDir())) {
    const p = path.join(shareDir(), name);
    try {
      if (now - fs.statSync(p).mtimeMs > SHARE_KEEP_MS) fs.rmSync(p, { recursive: true, force: true });
    } catch (_) { /* 이미 지워졌으면 그만 */ }
  }
}

// 공유 카드(D17): 숨은 창에 windows/share-card.html 을 열어 그리고 찍는다. 폭 540pt × 2배 = 1080px.
const CARD_WIDTH = 540;
const CARD_MAX_HEIGHT = 6000;

const CARD_PAINT_TIMEOUT_MS = 3000;

// 숨은 창(offscreen)의 장면(paint)을 받는다. 창 크기를 바꾸면 한두 장면 뒤에야 새 크기가 나오므로
// 원하는 크기(px)의 장면이 올 때까지 다시 그리기를 시킨다.
function frameOfSize(wc, width, height, timeoutMs) {
  return new Promise((resolve, reject) => {
    const onPaint = (_e, _dirty, image) => {
      const s = image.getSize();
      if (!image.isEmpty() && s.width === width && s.height === height) { done(); resolve(image); }
    };
    const timer = setTimeout(() => { done(); reject(new Error('카드 장면 시간 초과')); }, timeoutMs);
    const again = setInterval(() => { if (!wc.isDestroyed()) wc.invalidate(); }, 100);
    function done() { clearTimeout(timer); clearInterval(again); if (!wc.isDestroyed()) wc.removeListener('paint', onPaint); }
    if (wc.isDestroyed()) { done(); reject(new Error('카드 창이 닫힘')); return; }
    wc.on('paint', onPaint);
    wc.invalidate();
  });
}

// 카드 전체(열기 · 그리기 · 받기)에 거는 시간 제한. 넘으면 비니 그림으로 대신한다.
const CARD_TOTAL_TIMEOUT_MS = 6000;
function withTimeout(promise, ms, what) {
  let timer;
  const limit = new Promise((_r, reject) => { timer = setTimeout(() => reject(new Error(`${what} 시간 초과`)), ms); });
  return Promise.race([promise, limit]).finally(() => clearTimeout(timer));
}

async function renderShareCard(payload) {
  const win = new BrowserWindow({
    width: CARD_WIDTH, height: 1000, show: false, frame: false,
    webPreferences: {
      offscreen: { deviceScaleFactor: 2 },
      contextIsolation: true, nodeIntegration: false, sandbox: true,
    },
  });
  try {
    return await withTimeout(drawCard(win, payload), CARD_TOTAL_TIMEOUT_MS, '공유 카드');
  } finally {
    if (!win.isDestroyed()) win.destroy(); // 시간 초과여도 숨은 창을 남기지 않는다
  }
}

async function drawCard(win, payload) {
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  win.webContents.on('will-navigate', (e) => e.preventDefault());
  await win.loadFile(path.join('windows', 'share-card.html'), { query: { theme: process.env.DC_THEME || 'chrome' } });
  const card = { payload: { ...payload, question: '' }, link: INSTALL_URL }; // 질문은 카드에 넘기지 않는다
  const height = await win.webContents.executeJavaScript(`renderCard(${JSON.stringify(card)})`);
  const h = Math.min(Math.max(Number(height) || 0, 200), CARD_MAX_HEIGHT);
  if (height > CARD_MAX_HEIGHT) console.warn(`공유 카드가 길어 아래를 자름: ${height}px`);
  win.setContentSize(CARD_WIDTH, h);
  // 숨은 창은 capturePage 가 실패할 때가 있다(UnknownVizError, 2026-12-11). 장면(paint)을 받는다.
  return await frameOfSize(win.webContents, CARD_WIDTH * 2, h * 2, CARD_PAINT_TIMEOUT_MS);
}

// 보낼 그림 파일: 공유마다 새 하위 폴더에 둔다. 카드를 못 그리면 비니 그림 사본으로 대신한다.
async function shareFiles(payload) {
  const name = `DailyChanges-${String(payload.primary.num).padStart(2, '0')}.png`;
  let dest;
  try {
    fs.mkdirSync(shareDir(), { recursive: true });
    pruneShareDir();
    dest = path.join(fs.mkdtempSync(path.join(shareDir(), 's-')), name);
  } catch (err) {
    console.error('공유 폴더 준비 실패:', err.message);
    return []; // 그림 없이 글만 보낸다
  }
  try {
    fs.writeFileSync(dest, (await renderShareCard(payload)).toPNG());
    return [dest];
  } catch (err) {
    console.error('공유 카드 실패, 비니 그림으로 대신:', err.message);
  }
  if (!payload.mascotImage) return [];
  try {
    fs.copyFileSync(path.join(ROOT, 'assets', 'mascot', path.basename(payload.mascotImage)), dest);
    return [dest];
  } catch (err) {
    console.error('비니 그림 사본 실패:', err.message);
    return [];
  }
}

// 결과 창은 맨 위 고정(floating)이다. 공유 창(메시지 · 메일)이 그 뒤에 숨지 않게, 공유하는 동안 고정을 푼다.
// 되돌리는 때: 공유 창이 포커스를 가져갔으면 사용자가 결과 창을 다시 누를 때(focus),
// 메뉴를 닫은 뒤에도 결과 창이 포커스를 가지고 있으면(취소 · 글 복사) 1.5초 뒤.
const SHARE_SETTLE_MS = 1500;
const floatRestorers = new WeakMap(); // 창 → focus 처리기 (여러 번 눌러도 하나만 둔다)

function restoreFloat(win) {
  if (win.isDestroyed()) return;
  const fn = floatRestorers.get(win);
  if (fn) { win.removeListener('focus', fn); floatRestorers.delete(win); }
  win.setAlwaysOnTop(true, 'floating');
}

function lowerWhileSharing(win) {
  if (!floatRestorers.has(win)) {
    const fn = () => restoreFloat(win);
    floatRestorers.set(win, fn);
    win.on('focus', fn);
  }
  win.setAlwaysOnTop(false);
}

async function popupShareMenu(win, payload, pos) {
  const ui = payload.strings.result; // 메뉴 글은 화면에 보이는 언어로 ("공유하기" 단추와 같게)
  const files = await shareFiles(payload);
  if (win.isDestroyed()) return;
  const text = share.buildShareText(payload, { link: INSTALL_URL });
  clipboard.writeText(text); // 그림만 받는 앱(카카오톡)에 붙여 넣을 글. 메뉴 마지막 줄로 알린다
  const menu = Menu.buildFromTemplate([
    { role: 'shareMenu', label: ui.share_send, sharingItem: { texts: [text], filePaths: files } },
    { type: 'separator' },
    { label: ui.share_copied_note, enabled: false },
  ]);
  lowerWhileSharing(win);
  menu.popup({
    window: win, x: pos.x, y: pos.y,
    callback: () => setTimeout(() => {
      if (!win.isDestroyed() && win.isFocused()) restoreFloat(win);
    }, SHARE_SETTLE_MS),
  });
}

function closeWin(kind) {
  if (wins[kind]) wins[kind].close();
}

function showKnock() {
  if (wins.knock || wins.throw || wins.result) return;
  const win = openWindow('knock', 'knock.html', 340, 330, {
    pos: bottomRight(340, 330), top: 'screen-saver', inactive: true,
  });
  win.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });
  const t = setTimeout(() => closeWin('knock'), 75000); // 조용히 사라짐
  win.on('closed', () => clearTimeout(t));
}

function openThrow() {
  closeWin('knock');
  closeWin('result');
  openWindow('throw', 'throw.html', 480, 540);
}

function openResult() {
  if (!lastReading) return;
  closeWin('throw');
  // 결과 창이 이미 열려 있으면(예: 기록에서 다른 괘를 누름) 새 괘로 다시 그린다.
  // 그대로 두면 화면은 옛 괘인데 lastReading 은 새 괘라서 "영어로 보기"가 다른 괘를 그린다.
  const open = wins.result && !wins.result.isDestroyed();
  const win = openWindow('result', 'result.html', 500, 720, { win: { resizable: false } });
  if (open) win.webContents.reload();
}

function openHistory() {
  openWindow('history', 'history.html', 460, 640);
}

function openOnboarding() {
  openWindow('onboarding', 'onboarding.html', 480, 620);
}

// ---------- 노크 스케줄러 ----------
// 교훈(리서치): 장기 타이머는 잠자기에서 밀리므로 20초 폴링 + "오늘 실행" 키 저장 +
// powerMonitor resume 시 즉시 재확인. 판정 규칙(D8 포함)은 lib/schedule.js 참고.
function tick() {
  const { knock, dayKey } = schedule.shouldKnock(settings, new Date());
  if (!knock) return;
  settings.lastKnockDay = dayKey;
  saveSettings();
  showKnock();
}

// ---------- tray ----------
function trayIcon() {
  const iconPath = path.join(__dirname, 'assets', 'tray.png');
  if (fs.existsSync(iconPath)) {
    const icon = nativeImage.createFromPath(iconPath).resize({ width: 18, height: 18 });
    icon.setTemplateImage(true); // 메뉴바 다크/라이트 자동 반전
    return icon;
  }
  return nativeImage.createEmpty();
}

// 트레이 메뉴 아이콘 = SF Symbols (macOS 가 그리는 흑백 선 아이콘, 2026-12-11 이모지 대체)
// 파일을 저장소에 넣지 않는다. 이름이 없는 기호면 아이콘 없이 보인다.
const MENU_SYMBOLS = {
  throw_now: 'sparkles',
  last_reading: 'doc.text',
  history: 'clock.arrow.circlepath',
  language: 'globe',
  knock_time: 'bell',
  autostart: 'power',
  quit: 'xmark.rectangle',
};
function menuIcon(key) {
  if (process.platform !== 'darwin' || !nativeImage.createMenuSymbol) return undefined;
  const img = nativeImage.createMenuSymbol(MENU_SYMBOLS[key]);
  return img.isEmpty() ? undefined : img;
}

function buildTray() {
  tray = new Tray(trayIcon());
  refreshTray();
}

function refreshTray() {
  if (!tray) return;
  const s = content.loadStrings(ROOT, settings.lang);
  // 오늘 뽑은 괘가 있으면 괘 문자(䷄ 등)를 메뉴바에 살짝 표시
  const today = new Date().toDateString();
  const glyph = lastReading && new Date(lastReading.ts).toDateString() === today
    ? lastReading.reading.primary.unicode
    : '';
  tray.setTitle(glyph, { fontType: 'monospacedDigit' });
  tray.setToolTip(`${s.app_name} — ${s.tagline}`);

  const menu = Menu.buildFromTemplate([
    { label: s.tray.throw_now, icon: menuIcon('throw_now'), click: () => openThrow() },
    { label: s.tray.last_reading, icon: menuIcon('last_reading'), enabled: !!lastReading, click: () => openResult() },
    { label: s.tray.history, icon: menuIcon('history'), click: () => openHistory() },
    { type: 'separator' },
    {
      label: s.tray.language, icon: menuIcon('language'),
      submenu: [
        { label: '한국어', type: 'radio', checked: settings.lang === 'ko', click: () => setLang('ko') },
        { label: 'English', type: 'radio', checked: settings.lang === 'en', click: () => setLang('en') },
      ],
    },
    {
      label: s.tray.knock_time, icon: menuIcon('knock_time'),
      submenu: [
        ...s.onboarding.knock_choices.map((h) => ({
          label: s.tray.knock_at.replace('{hour}', h),
          type: 'radio',
          checked: settings.knockEnabled && settings.knockHour === h && !settings.knockMinute,
          click: () => { settings.knockEnabled = true; settings.knockHour = h; settings.knockMinute = 0; saveSettings(); refreshTray(); },
        })),
        {
          label: s.tray.knock_off, type: 'radio', checked: !settings.knockEnabled,
          click: () => { settings.knockEnabled = false; saveSettings(); refreshTray(); },
        },
      ],
    },
    {
      label: s.tray.autostart, icon: menuIcon('autostart'), type: 'checkbox',
      checked: autostartEnabled(),
      click: (item) => setAutostart(item.checked),
    },
    { type: 'separator' },
    { label: s.tray.quit, icon: menuIcon('quit'), click: () => app.quit() },
  ]);
  tray.setContextMenu(menu);
}

function setLang(lang) {
  settings.lang = lang;
  saveSettings();
  // 열린 창은 언어가 섞이지 않게 닫는다 (다음 열기부터 새 언어)
  for (const k of Object.keys(wins)) closeWin(k);
  lastReading = null; // 캐시된 payload가 옛 언어라 무효화 (히스토리에서 언제든 재열람 가능)
  refreshTray();
}

// ---------- ipc ----------
const mascotPath = (name) => {
  const p = path.join(ROOT, 'assets', 'mascot', `${name}.png`);
  return fs.existsSync(p) ? `../assets/mascot/${name}.png` : null;
};

ipcMain.handle('get-init', () => ({
  lang: settings.lang,
  strings: content.loadStrings(ROOT, settings.lang),
  settings: { knockHour: settings.knockHour, knockEnabled: settings.knockEnabled },
  lastReading: lastReading ? lastReading.payload : null,
  mascots: { idle: mascotPath('default'), knock: mascotPath('knock') },
}));

ipcMain.handle('do-toss', () => iching.toss());

ipcMain.handle('finish-cast', (e, values, question) => {
  question = String(question || '').slice(0, 200); // UI maxlength의 메인 프로세스측 방어
  const ts = Date.now();
  const payload = buildReadingPayload(values, question, ts);
  const base = content.loadBase(ROOT);
  const r = iching.castReading(values, base);
  store.appendHistory(historyPath(), {
    ts, lang: settings.lang, question: question || '',
    values, primaryNum: r.primary.num, movingLines: r.moving,
    transformedNum: r.transformed ? r.transformed.num : null,
  });
  lastReading = { reading: r, payload, ts };
  refreshTray();
  openResult();
  return payload;
});

ipcMain.handle('get-history', () => {
  const base = content.loadBase(ROOT);
  const byNum = new Map(base.map((h) => [h.num, h]));
  return store.loadHistory(historyPath()).map((e) => {
    const h = byNum.get(e.primaryNum);
    if (!h) return null; // 손상·구버전 항목은 건너뜀 (전체 목록이 죽지 않게)
    return {
      ...e,
      name_ko: h.name_ko, name_hanja: h.name_hanja, name_en: h.name_en,
      unicode: h.unicode, lines: h.lines,
    };
  }).filter(Boolean);
});

ipcMain.handle('get-reading', (e, ts) => {
  const entry = store.loadHistory(historyPath()).find((x) => x.ts === ts);
  if (!entry) return null;
  // 과거 리딩은 현재 언어로 재구성해 보여준다 (해설 텍스트는 정적이라 항상 재현 가능)
  const payload = buildReadingPayload(entry.values, entry.question, entry.ts);
  const base = content.loadBase(ROOT);
  lastReading = { reading: iching.castReading(entry.values, base), payload, ts: entry.ts };
  refreshTray();
  openResult();
  return payload;
});

// 결과 화면의 "영어로 보기 / 한국어로 보기": 지금 보는 괘를 다른 언어로 다시 만든다.
// 설정 언어 · 기록은 바꾸지 않는다 (보기만 바꾼다).
ipcMain.handle('get-reading-lang', (e, lang) => {
  if (!lastReading || !lastReading.payload) return null;
  const p = lastReading.payload;
  return buildReadingPayload(p.values, p.question, p.ts, lang === 'en' ? 'en' : 'ko');
});

// 결과 화면의 "공유하기": 지금 보이는 언어의 괘를 글로 만들어 공유 메뉴를 띄운다.
ipcMain.handle('share-reading', async (e, opts) => {
  const win = BrowserWindow.fromWebContents(e.sender);
  if (!win || win !== wins.result) return false; // 결과 창에서만 부를 수 있다
  if (!lastReading || !lastReading.payload) {
    console.error('공유: 보이는 괘가 없음');
    return false;
  }
  const p = lastReading.payload;
  const lang = opts && opts.lang === 'en' ? 'en' : 'ko';
  // 메뉴 자리는 창 안으로 좁힌다. 값이 없으면 마우스 자리에 뜬다.
  const [w, h] = win.getContentSize();
  const clamp = (v, max) => (Number.isFinite(v) ? Math.min(Math.max(Math.round(v), 0), max) : undefined);
  const payload = buildReadingPayload(p.values, p.question, p.ts, lang);
  await popupShareMenu(win, payload, { x: clamp(opts && opts.x, w), y: clamp(opts && opts.y, h) });
  return true;
});

ipcMain.handle('get-strings', (e, lang) => content.loadStrings(ROOT, lang === 'en' ? 'en' : 'ko'));

ipcMain.on('knock-accept', () => openThrow());
ipcMain.on('knock-dismiss', () => closeWin('knock'));
ipcMain.on('open-throw', () => openThrow());
ipcMain.on('open-history', () => openHistory());
ipcMain.on('throw-again', () => openThrow());
ipcMain.on('close-window', (e) => {
  const win = BrowserWindow.fromWebContents(e.sender);
  if (win) win.close();
});
ipcMain.on('onboarding-done', (e, prefs) => {
  settings.lang = prefs.lang === 'en' ? 'en' : 'ko';
  settings.knockEnabled = !!prefs.knockEnabled;
  const choices = content.loadStrings(ROOT, settings.lang).onboarding.knock_choices;
  if (choices.includes(prefs.knockHour)) { settings.knockHour = prefs.knockHour; settings.knockMinute = 0; }
  settings.onboarded = true;
  saveSettings();
  if (prefs.autostart) setAutostart(true);
  closeWin('onboarding');
  refreshTray();
  openThrow(); // 온보딩 직후 바로 첫 뽑기 경험으로
});

// ---------- app ----------
app.whenReady().then(() => {
  if (app.dock) app.dock.hide();
  settings = store.loadSettings(settingsPath());
  buildTray();
  setInterval(tick, 20000);
  tick();
  powerMonitor.on('resume', tick); // 잠자기 복귀 직후 놓친 노크 확인

  if (!settings.onboarded && !process.env.DC_TEST) openOnboarding();

  // ---------- 스모크 테스트 훅 (DC_TEST=knock|throw|result|onboarding|history → 스크린샷 후 종료) ----------
  const shot = async (kind, file) => {
    const win = wins[kind];
    if (win) {
      const img = await win.webContents.capturePage();
      fs.writeFileSync(process.env.DC_SHOT || `/tmp/dc-${kind}.png`, img.toPNG());
      console.log(`${kind} screenshot saved`);
    } else {
      console.error(`${kind} window missing`);
      process.exitCode = 1;
    }
    app.quit();
  };
  const delay = parseInt(process.env.DC_SHOT_DELAY || '2500', 10);
  const t = process.env.DC_TEST;
  if (t === 'knock') { showKnock(); setTimeout(() => shot('knock'), delay); }
  if (t === 'onboarding') { openOnboarding(); setTimeout(() => shot('onboarding'), delay); }
  if (t === 'history') { openHistory(); setTimeout(() => shot('history'), delay); }
  if (t === 'throw') { openThrow(); setTimeout(() => shot('throw'), delay); }
  if (t === 'result') {
    // 고정 리딩(기본: 수천수, 3효 변효 → 지괘 수택절)으로 결과 화면 확인
    try {
      lastReading = { reading: null, payload: null, ts: Date.now() };
      // DC_TEST_VALUES=7,8,9,7,9,8 처럼 주면 그 괘로 본다 (아래 → 위)
      const values = (process.env.DC_TEST_VALUES || '7,7,9,8,7,8').split(',').map(Number);
      const payload = buildReadingPayload(values, '결과 화면 테스트', lastReading.ts);
      const base = content.loadBase(ROOT);
      lastReading.reading = iching.castReading(values, base);
      lastReading.payload = payload;
      openResult();
      setTimeout(() => shot('result'), delay);
    } catch (err) {
      console.error('result smoke 실패:', err.message);
      app.exit(1);
    }
  }
  if (t === 'demo') {
    // 데모 영상용 자동 재생: 던지기 6회 → 결과 스크롤. 프레임을 DC_FRAMES에 저장
    // (화면 녹화 권한 없이 창 내용만 캡처 → ffmpeg로 조립)
    (async () => {
      const framesDir = process.env.DC_FRAMES || '/tmp/dc-frames';
      fs.mkdirSync(framesDir, { recursive: true });
      let frame = 0;
      const activeWin = () => wins.result || wins.throw || wins.knock;
      const grabber = setInterval(async () => {
        const w = activeWin();
        if (!w || w.isDestroyed()) return;
        try {
          const img = await w.webContents.capturePage();
          fs.writeFileSync(path.join(framesDir, `f-${String(frame++).padStart(4, '0')}.png`), img.toPNG());
        } catch { /* 창 전환 순간은 건너뜀 */ }
      }, 100);
      const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
      const js = (w, code) => w.webContents.executeJavaScript(code).catch(() => {});

      openThrow();
      await sleep(1500);
      await js(wins.throw, `document.querySelectorAll('.chip')[1].click()`); // "지금 하고 있는 일"
      await sleep(1000);
      await js(wins.throw, `document.getElementById('draw').click()`); // 고양이가 여섯 효를 뽑는다
      await sleep(6 * 900 + 1200); // 뽑기 완료 대기
      await sleep(2200); // finish-cast → 결과 창 전환 대기
      for (let y = 0; y <= 1600 && wins.result; y += 40) {
        await js(wins.result, `document.getElementById('content').scrollTo({top:${y}})`);
        await sleep(90);
      }
      await sleep(1200);
      clearInterval(grabber);
      console.log('demo frames:', frame);
      app.quit();
    })();
  }
  if (t === 'cycle') {
    // 전체 사이클: 노크 → 수락(던지기 창) → 6회 토스 → finish-cast → 히스토리 1건 검증
    (async () => {
      const { ipcMain: ipc } = require('electron');
      showKnock();
      await new Promise((r) => setTimeout(r, 800));
      console.log('cycle: knock 표시됨 =', !!wins.knock);
      openThrow(); // knock-accept와 동일 경로
      await new Promise((r) => setTimeout(r, 800));
      console.log('cycle: throw 표시됨 =', !!wins.throw, '/ knock 닫힘 =', !wins.knock);
      const values = [];
      for (let i = 0; i < 6; i++) values.push(iching.toss().value);
      const payload = buildReadingPayload(values, '사이클 테스트', Date.now());
      const base = content.loadBase(ROOT);
      const r = iching.castReading(values, base);
      store.appendHistory(historyPath(), {
        ts: Date.now(), lang: settings.lang, question: '사이클 테스트',
        values, primaryNum: r.primary.num, movingLines: r.moving,
        transformedNum: r.transformed ? r.transformed.num : null,
      });
      const hist = store.loadHistory(historyPath());
      console.log('cycle: 리딩 생성 =', payload.primary.num, '/ 히스토리 =', hist.length, '건');
      console.log('cycle: OK =', hist.length >= 1 && !!payload.primary.core);
      app.quit();
    })();
  }
});

// 공유하려고 복사해 둔 그림은 앱을 끌 때 지운다
app.on('will-quit', () => {
  try { fs.rmSync(shareDir(), { recursive: true, force: true }); } catch (_) { /* 없으면 그만 */ }
});

app.on('window-all-closed', () => { /* 트레이 상주 — 종료하지 않음 */ });
