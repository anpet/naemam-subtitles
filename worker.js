'use strict';
chrome.action.onClicked.addListener(async tab => {
  if (!Number.isInteger(tab.id)) return;
  try {
    await chrome.scripting.executeScript({target: {tabId: tab.id}, files: ['overlay.js']});
    // An optional player bridge must never prevent the normal overlay from opening.
    if (/^https:\/\/([\w-]+\.)*disneyplus\.com\//i.test(tab.url || '')) {
      try {
        await chrome.scripting.executeScript({target: {tabId: tab.id}, world: 'MAIN', files: ['disney.js']});
      } catch { /* The isolated overlay still has its ordinary HTML video clock. */ }
    }
    await chrome.action.setBadgeText({tabId: tab.id, text: ''});
    await chrome.action.setTitle({tabId: tab.id, title: '내맘대로 자막 · 설정 열기'});
  } catch {
    await chrome.action.setBadgeText({tabId: tab.id, text: '!'});
    await chrome.action.setBadgeBackgroundColor({tabId: tab.id, color: '#994633'});
    await chrome.action.setTitle({tabId: tab.id, title: '유튜브 등 일반 웹페이지에서 열어주세요. 크롬 설정·웹스토어·내장 PDF 등에서는 실행할 수 없습니다.'});
  }
});
