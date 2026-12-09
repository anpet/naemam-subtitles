'use strict';
chrome.action.onClicked.addListener(async tab => {
  if (!Number.isInteger(tab.id)) return;
  let opened = false;
  try {
    await chrome.scripting.executeScript({target: {tabId: tab.id}, files: ['overlay.js']});
    opened = true;
  } catch { /* Restricted page or a tab that has already closed. */ }
  // Badge updates must not create an unhandled rejection if the tab closes meanwhile.
  try {
    await chrome.action.setBadgeText({tabId: tab.id, text: opened ? '' : '!'});
    if (!opened) await chrome.action.setBadgeBackgroundColor({tabId: tab.id, color: '#994633'});
    await chrome.action.setTitle({tabId: tab.id, title: opened ? '내맘대로 자막 · 설정 열기' : '유튜브 등 일반 웹페이지에서 열어주세요. 크롬 설정·웹스토어·내장 PDF 등에서는 실행할 수 없습니다.'});
  } catch { /* Nothing to update after the tab is gone. */ }
});
