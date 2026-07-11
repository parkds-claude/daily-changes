// 로그인 시 자동 시작 — LaunchAgent 방식 (D13)
//
// dev 실행(npm start)에서는 app.setLoginItemSettings가 Electron 껍데기만 등록해
// 앱 경로가 빠지는 허점이 있다. LaunchAgent plist에 실행 파일과 앱 경로를
// 명시적으로 적어 재부팅 후에도 터미널 없이 뜨게 한다.
// (패키징된 .app에서는 main.js가 표준 API로 폴백)
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');

const PLIST_ID = 'com.dailychanges.app';

function defaultPlistPath() {
  return path.join(os.homedir(), 'Library', 'LaunchAgents', `${PLIST_ID}.plist`);
}

function plistXml(execPath, appDir) {
  const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  return `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>Label</key><string>${PLIST_ID}</string>
  <key>ProgramArguments</key>
  <array>
    <string>${esc(execPath)}</string>
    <string>${esc(appDir)}</string>
  </array>
  <key>RunAtLoad</key><true/>
  <key>ProcessType</key><string>Interactive</string>
</dict>
</plist>
`;
}

function enable(execPath, appDir, file = defaultPlistPath()) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, plistXml(execPath, appDir));
}

function disable(file = defaultPlistPath()) {
  try { fs.unlinkSync(file); } catch { /* 이미 없음 */ }
}

function isEnabled(file = defaultPlistPath()) {
  return fs.existsSync(file);
}

module.exports = { enable, disable, isEnabled, defaultPlistPath, PLIST_ID };
