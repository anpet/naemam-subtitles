(() => {
  'use strict';
  const singleton = '__offlineSrtOverlayV1';
  if (globalThis[singleton]) { globalThis[singleton].reveal(); return; }
  const abort = new AbortController(), signal = abort.signal;
  const host = document.createElement('div');
  host.id = 'offline-srt-overlay';
  host.setAttribute('popover', 'manual');
  const root = host.attachShadow({mode: 'closed'});
  const style = document.createElement('style');
  style.textContent = `
    :host{all:initial!important;position:fixed!important;inset:auto!important;left:var(--overlay-left,40px)!important;top:var(--overlay-top,40px)!important;width:var(--overlay-width,720px)!important;max-width:calc(100vw - 20px)!important;height:auto!important;margin:0!important;padding:0!important;background:transparent!important;border:0!important;overflow:visible!important;z-index:2147483647!important;pointer-events:auto!important;color-scheme:dark!important;box-sizing:border-box!important}
    :host::backdrop{background:transparent!important;pointer-events:none!important}*{box-sizing:border-box}button,input,select{font:inherit}button,input,select{color:#f0f9f4}button,select{cursor:pointer}button,input[type=text],input[type=number],input[type=search],select{border:1px solid #557061;border-radius:6px;background:#1b3128;padding:6px 9px;font-size:12px}button:hover{background:#31523f}button:disabled{opacity:.4;cursor:default}[hidden]{display:none!important}button:focus-visible,input:focus-visible,select:focus-visible{outline:2px solid #bde7ca;outline-offset:2px}
    .stage{position:relative;font-family:-apple-system,BlinkMacSystemFont,'Apple SD Gothic Neo','Malgun Gothic',sans-serif;color:#fff;border-radius:8px;background:rgba(0,0,0,var(--alpha,.5));padding:12px 20px;min-height:42px;outline:none;cursor:grab;user-select:none;touch-action:none}.stage.dragging{cursor:grabbing}.stage.no-cue:not(.editing){background:transparent}.stage:focus-visible{box-shadow:0 0 0 1px #bde7ca80}.subtitle{font-size:var(--font-size,30px);line-height:1.4;font-weight:700;text-align:center;white-space:pre-wrap;overflow-wrap:anywhere;max-height:48vh;overflow:auto;text-shadow:-1px -1px 2px #000,1px -1px 2px #000,-1px 1px 2px #000,1px 1px 2px #000,0 2px 5px #000;letter-spacing:normal}.empty{font-size:18px;color:#dcf1e2}
    .quick{position:absolute;right:3px;top:-27px;display:flex;align-items:center;gap:5px;opacity:0;transition:opacity .12s;pointer-events:none}.stage:hover .quick,.stage:focus-within .quick,.stage.editing .quick{opacity:1;pointer-events:auto}.quick button{font-size:10px;background:#14251fe8;padding:3px 7px}.clock{font:11px ui-monospace,SFMono-Regular,Menlo,monospace;background:#14251fe8;color:#dbf0e2;padding:4px 7px;border-radius:5px;white-space:nowrap}
    .settings{position:fixed;top:16px;right:16px;width:350px;max-width:calc(100vw - 24px);max-height:calc(100vh - 32px);overflow-y:auto;overscroll-behavior:contain;scrollbar-width:thin;background:#10231ff5;color:#dceddf;border:1px solid #516b5b;border-radius:12px;padding:16px;box-shadow:0 12px 40px #0006;cursor:default;touch-action:auto;font:12px/1.6 -apple-system,BlinkMacSystemFont,'Apple SD Gothic Neo','Malgun Gothic',sans-serif;user-select:text;z-index:1}.row{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin:9px 0}.row label{display:flex;gap:6px;align-items:center}.row input[type=range]{width:140px;accent-color:#9ed6b0}.file{overflow-wrap:anywhere;font-size:11px;color:#9fb9ab;max-width:100%}.play{background:#285d40;min-width:94px}.time-input{width:72px;font-family:ui-monospace,SFMono-Regular,Menlo,monospace}.time{font-family:ui-monospace,SFMono-Regular,Menlo,monospace}.note{font-size:11px;color:#adc8b7;margin:8px 0 0}.error{color:#ffb39e}.spacer{flex:1}.value{min-width:33px;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:11px}.drag-hint{font-size:10px;color:#9cb6a5}.title{font-size:15px;font-weight:650}.section-title{font-size:12px;font-weight:650;margin:15px 0 7px;padding-top:12px;border-top:1px solid #365246}.timeline{display:block;width:100%;margin:10px 0 4px;accent-color:#9ed6b0}.time-display{display:flex;justify-content:space-between;gap:8px;color:#b3cdbc;font:11px ui-monospace,SFMono-Regular,Menlo,monospace}.search{width:100%;margin:0 0 7px}.cue-list{position:relative;max-height:190px;overflow-y:auto;overscroll-behavior:contain;scrollbar-width:thin;border:1px solid #365246;border-radius:6px}.cue{display:block;width:100%;text-align:left;border:0;border-bottom:1px solid #294338;border-radius:0;background:transparent;padding:7px 9px;line-height:1.5}.cue:last-child{border-bottom:0}.cue.active{background:#285d40;box-shadow:inset 3px 0 #a8e7ba}.cue-time{display:block;color:#a9c8b5;font:10px/1.6 ui-monospace,SFMono-Regular,Menlo,monospace}.cue-text{display:block;white-space:pre-wrap;overflow-wrap:anywhere}.list-empty{padding:10px;color:#adc8b7}.pager{font-size:10px;color:#adc8b7}.pager button{font-size:10px;padding:3px 7px}.title-row{margin-top:0}
    @media(max-width:600px){.stage{padding:9px 12px}.subtitle{font-size:min(var(--font-size,30px),28px)}.settings{right:12px;top:12px;max-height:calc(100vh - 24px);padding:12px}.row{gap:6px}}
  `;
  root.append(style);
  const make = (tag, cls, text = '') => { const el = document.createElement(tag); el.className = cls; el.textContent = text; return el; };
  const on = (el, type, fn, opts = {}) => el.addEventListener(type, fn, {...opts, signal});
  const btn = (text, fn, cls = '', title = '') => { const el = make('button', cls, text); el.type = 'button'; el.title = title; on(el, 'click', fn); return el; };
  const stage = make('div', 'stage editing'); stage.tabIndex = 0; stage.setAttribute('role', 'region'); stage.setAttribute('aria-label', '내맘대로 자막');
  const quick = make('div', 'quick'), clock = make('span', 'clock', '00:00:00.000');
  const subtitle = make('div', 'subtitle empty', 'SRT 또는 SMI 파일을 열어주세요.');
  const settings = make('div', 'settings'); settings.setAttribute('role', 'region'); settings.setAttribute('aria-label', '자막 설정');
  let cues = [], total = 0, position = 0, playing = false, speed = 1, anchorTime = 0, anchorPosition = 0, raf = 0, disposed = false, keyboardActive = false, loadId = 0, lastBytes = null, lastName = '', drag = null, displayKey = '';
  let autoSync = false, delayMs = 0, syncHasTime = false, syncTarget = null, syncAbort = null, syncRaf = 0, syncTimer = 0, videoSerial = 0;
  const videoIds = new WeakMap();
  let x = 40, y = 40, width = Math.min(760, innerWidth - 32);
  const fmt = ms => { ms = Math.max(0, Math.floor(ms)); return String(Math.floor(ms / 3600000)).padStart(2, '0') + ':' + String(Math.floor(ms / 60000) % 60).padStart(2, '0') + ':' + String(Math.floor(ms / 1000) % 60).padStart(2, '0') + '.' + String(ms % 1000).padStart(3, '0'); };
  function setPosition() { host.style.setProperty('--overlay-left', x + 'px'); host.style.setProperty('--overlay-top', y + 'px'); host.style.setProperty('--overlay-width', width + 'px'); }
  function clamp() { if (disposed) return; width = Math.max(Math.min(320, innerWidth - 20), Math.min(width, innerWidth - 20)); setPosition(); const rect = host.getBoundingClientRect(); x = Math.max(10, Math.min(x, innerWidth - rect.width - 10)); y = Math.max(32, Math.min(y, innerHeight - rect.height - 12)); setPosition(); }
  function reveal() { if (!host.isConnected) showOnTop(); settings.hidden = false; stage.classList.add('editing'); activate(); }
  function hideSettings() { settings.hidden = true; stage.classList.remove('editing'); activate(); }
  function activate() { keyboardActive = true; stage.focus({preventScroll: true}); }
  function dispose() { if (disposed) return; disposed = true; playing = false; cancelAnimationFrame(raf); stopSync(); abort.abort(); host.remove(); delete globalThis[singleton]; lastBytes = null; cues = []; loadedSubtitles = null; }
  quick.append(clock, btn('설정', () => settings.hidden ? reveal() : hideSettings()), btn('×', dispose, '', '자막 오버레이 닫기'));
  stage.append(quick, subtitle); root.append(stage, settings);
  const titleRow = make('div', 'row title-row'), title = make('span', 'title', '내맘대로 자막'), spacer = make('span', 'spacer'); titleRow.append(title, spacer, btn('자막만 보기', hideSettings), btn('×', dispose, '', '자막 오버레이 닫기'));
  const fileRow = make('div', 'row'), fileInput = document.createElement('input'); fileInput.type = 'file'; fileInput.accept = '.srt,.smi,.sami'; fileInput.hidden = true;
  const encoding = document.createElement('select'); encoding.setAttribute('aria-label', '문자 인코딩'); for (const [value, label] of [['auto', '인코딩 자동'], ['utf-8', 'UTF-8'], ['euc-kr', '한국어 CP949'], ['utf-16le', 'UTF-16 LE'], ['utf-16be', 'UTF-16 BE']]) { const o = document.createElement('option'); o.value = value; o.textContent = label; encoding.append(o); }
  fileRow.append(btn('자막 파일 열기', () => fileInput.click()), fileInput, encoding);
  const languageRow = make('div', 'row'), languageLabel = make('label', '', '자막 언어'), languageInput = document.createElement('select'); languageInput.setAttribute('aria-label', '자막 언어'); languageInput.style.maxWidth = '230px'; languageLabel.append(languageInput); languageRow.append(languageLabel); languageRow.hidden = true;
  let loadedSubtitles = null, loadedName = '';
  const fileLabel = make('div', 'file', '파일은 이 기기에서만 읽습니다. 원본은 수정하지 않습니다.');
  const syncRow = make('div', 'row'), syncLabel = make('label', ''), syncInput = document.createElement('input'); syncInput.type = 'checkbox'; syncInput.setAttribute('aria-label', '자동 싱크'); syncLabel.append(syncInput, document.createTextNode('자동 싱크 · 영상 시간 따라가기')); syncRow.append(syncLabel);
  const syncOptions = make('div', 'sync-options'); syncOptions.hidden = true;
  const videoRow = make('div', 'row'), videoLabel = make('label', '', '기준 영상'), videoInput = document.createElement('select'); videoInput.setAttribute('aria-label', '기준 영상'); videoInput.style.maxWidth = '170px'; videoLabel.append(videoInput); videoRow.append(videoLabel, btn('다시 찾기', () => discoverVideos(true)));
  const delayRow = make('div', 'row'), delayLabel = make('label', '', '자막 지연'), delayInput = document.createElement('input'); delayInput.type = 'number'; delayInput.className = 'time-input'; delayInput.min = '-86400'; delayInput.max = '86400'; delayInput.step = '0.1'; delayInput.value = '0'; delayInput.setAttribute('aria-label', '자막 지연 초'); delayLabel.append(delayInput, document.createTextNode('초')); delayRow.append(delayLabel, btn('초기화', () => setDelay(0)));
  const delayButtons = make('div', 'row'); delayButtons.append(btn('0.1초 빠르게', () => setDelay(delayMs - 100)), btn('0.1초 늦게', () => setDelay(delayMs + 100)));
  const syncStatus = make('div', 'note'); syncStatus.setAttribute('role', 'status');
  syncOptions.append(videoRow, syncStatus, delayRow, delayButtons, make('div', 'note', '+는 자막을 늦게, −는 빠르게 표시합니다. 자동 싱크 중에는 아래 재생·이동 버튼과 단축키가 영상도 함께 조작합니다.'));
  const transport = make('div', 'row');
  const prev = btn('← 이전', previous, '', '이전 자막'), playButton = btn('▶ 재생', togglePlay, 'play'), next = btn('다음 →', following, '', '다음 자막');
  transport.append(prev, playButton, next);
  const fineRow = make('div', 'row');
  const backFive = btn('−5초', () => nudge(-5000)), forwardFive = btn('+5초', () => nudge(5000));
  const minus = btn('−0.1초', () => nudge(-100)), plus = btn('+0.1초', () => nudge(100)); fineRow.append(backFive, forwardFive, minus, plus);
  const timeline = document.createElement('input'); timeline.type = 'range'; timeline.className = 'timeline'; timeline.min = '0'; timeline.max = '0'; timeline.step = '1'; timeline.value = '0'; timeline.setAttribute('aria-label', '재생 위치');
  const timeDisplay = make('div', 'time-display'), currentTime = make('span', 'current-time', fmt(0)), endTime = make('span', '', fmt(0)); timeDisplay.append(currentTime, endTime);
  const timeRow = make('div', 'row');
  function timeField(unit, className, max, step) { const label = make('label', ''), input = document.createElement('input'); input.type = 'number'; input.className = 'time-input ' + className; input.min = '0'; input.max = String(max); input.step = String(step); input.value = '0'; input.setAttribute('aria-label', '이동할 ' + unit); label.append(input, make('span', '', unit)); timeRow.append(label); return input; }
  const minuteInput = timeField('분', 'minutes', 99999999, 1), secondInput = timeField('초', 'seconds', 59.999, .001);
  let jumpDirty = false;
  const jumpButton = btn('이동', jump); timeRow.append(jumpButton);
  const speedRow = make('div', 'row'), speedLabel = make('label', '', '재생 속도'), speedInput = document.createElement('select'); speedInput.setAttribute('aria-label', '재생 속도'); for (const r of [.5, .75, 1, 1.25, 1.5, 2]) { const o = document.createElement('option'); o.value = String(r); o.textContent = r + '×'; o.selected = r === 1; speedInput.append(o); } speedLabel.append(speedInput); speedRow.append(speedLabel);
  const cueHeader = make('div', 'row'), cueTitle = make('span', 'title', '대사로 이동'), findCurrent = btn('현재 자막 찾기', showCurrentCue); cueHeader.append(cueTitle, make('span', 'spacer'), findCurrent);
  const cueSearch = document.createElement('input'); cueSearch.type = 'search'; cueSearch.className = 'search'; cueSearch.placeholder = '대사를 검색하고 눌러서 이동'; cueSearch.setAttribute('aria-label', '자막 대사 검색');
  const cueList = make('div', 'cue-list'); cueList.setAttribute('aria-label', '자막 목록');
  const listPager = make('div', 'row pager'), listCount = make('span', ''), pagePrev = btn('앞 목록', () => { listPage--; drawCueList(); }), pageNext = btn('뒤 목록', () => { listPage++; drawCueList(); }); listPager.append(listCount, make('span', 'spacer'), pagePrev, pageNext);
  const pageSize = 80, visibleRows = new Map(); let filteredCues = [], listPage = 0;
  function slider(labelText, min, max, value, suffix, action) { const label = make('label', '', labelText), input = document.createElement('input'), output = make('span', 'value', value + suffix); input.type = 'range'; input.min = String(min); input.max = String(max); input.value = String(value); input.setAttribute('aria-label', labelText); on(input, 'input', () => { output.textContent = input.value + suffix; action(Number(input.value)); }); label.append(input, output); return label; }
  const look = make('div', 'row');
  look.append(slider('배경 불투명도', 0, 100, 50, '%', value => stage.style.setProperty('--alpha', String(value / 100))), slider('글자', 16, 64, 30, 'px', value => { stage.style.setProperty('--font-size', value + 'px'); clamp(); }));
  const sizeRow = make('div', 'row'); sizeRow.append(slider('폭', 25, 95, Math.round(width / innerWidth * 100), '%', value => { const center = x + width / 2; width = innerWidth * value / 100; x = center - width / 2; clamp(); }), make('span', 'drag-hint', '자막 배경을 끌어 위치 이동'));
  const note = make('div', 'note', 'Space 재생·일시정지 / ← 이전 / → 다음. 자막을 클릭한 상태에서 적용됩니다. 자동 싱크를 끄면 자막만 따로 재생합니다. 전용 전체 화면에서 보이지 않으면 극장 모드를 사용하세요.');
  const status = make('div', 'note', '불투명도 0%는 배경이 완전히 투명합니다.'); status.setAttribute('role', 'status');
  settings.append(titleRow, fileRow, fileLabel, languageRow, make('div', 'section-title', '시간 맞추기'), syncRow, syncOptions, transport, timeline, timeDisplay, timeRow, fineRow, speedRow, status, make('div', 'section-title', '자막 모양'), look, sizeRow, cueHeader, cueSearch, cueList, listPager, note);
  const enable = value => { for (const b of [prev, playButton, next, minus, plus, backFive, forwardFive, jumpButton, minuteInput, secondInput, timeline, cueSearch, findCurrent]) b.disabled = !value; }; enable(false);
  const showStatus = (message, error = false) => { status.textContent = message; status.classList.toggle('error', error); };
  // Read the media clock itself, never a second wall clock that can drift during buffering.
  function connected(entry) {
    if (!entry?.video.isConnected) return false;
    try {
      let doc = document;
      for (const frame of entry.frames) { if (!frame.isConnected || frame.ownerDocument !== doc || !frame.contentDocument) return false; doc = frame.contentDocument; }
      return entry.video.ownerDocument === doc;
    } catch { return false; }
  }
  function readableVideo() { return connected(syncTarget) && !syncTarget.video.error && syncTarget.video.readyState >= 1 && Number.isFinite(syncTarget.video.currentTime); }
  function syncMessage(message) { if (syncStatus.textContent !== message) syncStatus.textContent = message; }
  function stopSync() {
    cancelAnimationFrame(syncRaf); clearInterval(syncTimer); syncRaf = syncTimer = 0;
    syncAbort?.abort(); syncAbort = null; syncTarget = null; syncHasTime = false;
  }
  function visibleArea(element) {
    if (element.checkVisibility && !element.checkVisibility({checkOpacity: true, checkVisibilityCSS: true})) return 0;
    const rect = element.getBoundingClientRect(), view = element.ownerDocument.defaultView;
    const css = view.getComputedStyle(element);
    if (css.display === 'none' || css.visibility === 'hidden' || css.opacity === '0') return 0;
    return Math.max(0, Math.min(rect.right, view.innerWidth) - Math.max(0, rect.left)) * Math.max(0, Math.min(rect.bottom, view.innerHeight) - Math.max(0, rect.top));
  }
  function discoverVideos(reselect = false) {
    if (!autoSync || disposed) return;
    const found = [], visited = new Set();
    function visit(tree, frames = []) {
      if (!tree || visited.has(tree)) return; visited.add(tree);
      for (const element of tree.querySelectorAll('*')) {
        if (element === host) continue;
        if (element.tagName === 'VIDEO') {
          if (!videoIds.has(element)) videoIds.set(element, String(++videoSerial));
          const area = frames.every(frame => visibleArea(frame) > 0) ? visibleArea(element) : 0;
          found.push({video: element, frames, id: videoIds.get(element), area});
        }
        if (element.shadowRoot) visit(element.shadowRoot, frames);
        if (element.tagName === 'IFRAME') {
          // Only same-origin documents are readable. Never request broader site permissions.
          try { visit(element.contentDocument, [...frames, element]); } catch { /* Cross-origin frame. */ }
        }
      }
    }
    visit(document);
    const selected = videoInput.value || 'auto';
    const options = [['auto', '자동 선택'], ...found.map(entry => [entry.id, '영상 ' + entry.id + (entry.video.paused ? ' · 정지' : ' · 재생 중') + (entry.area ? '' : ' · 화면 밖')])];
    videoInput.replaceChildren(...options.map(([value, label]) => { const option = document.createElement('option'); option.value = value; option.textContent = label; return option; }));
    videoInput.value = selected === 'auto' || found.some(entry => entry.id === selected) ? selected : 'auto';
    let target = found.find(entry => entry.id === videoInput.value);
    if (!target && !reselect && connected(syncTarget) && readableVideo()) target = found.find(entry => entry.video === syncTarget.video);
    if (!target) target = found.filter(entry => entry.area > 0 && !entry.video.error).sort((a, b) => {
      const rank = entry => (entry.video.readyState >= 1 ? 4 : 0) + (!entry.video.paused && !entry.video.ended ? 2 : 0);
      return rank(b) - rank(a) || b.area - a.area;
    })[0];
    bindVideo(target || null);
  }
  function bindVideo(entry) {
    if (syncTarget?.video === entry?.video) { syncTarget = entry; syncVideoNow(); return; }
    syncAbort?.abort(); cancelAnimationFrame(syncRaf); syncRaf = 0; syncTarget = entry;
    if (entry) {
      syncAbort = new AbortController();
      for (const event of ['play', 'pause', 'playing', 'waiting', 'stalled', 'seeking', 'seeked', 'timeupdate', 'ratechange', 'loadedmetadata', 'durationchange', 'emptied', 'ended', 'error']) entry.video.addEventListener(event, syncVideoNow, {signal: syncAbort.signal});
    } else syncAbort = null;
    syncVideoNow();
  }
  function syncVideoNow() {
    if (!autoSync || disposed) return;
    cancelAnimationFrame(syncRaf); syncRaf = 0;
    syncHasTime = readableVideo();
    if (syncHasTime) {
      const video = syncTarget.video;
      position = video.currentTime * 1000 - delayMs; playing = !video.paused && !video.ended;
      const state = video.ended ? '종료' : video.seeking ? '이동 중' : video.paused ? '일시정지' : video.readyState < 3 ? '버퍼링' : '재생 중';
      syncMessage('영상 ' + syncTarget.id + ' 연결 · ' + state + ' · ' + video.playbackRate + '×');
      if (playing) syncRaf = requestAnimationFrame(syncVideoNow);
    } else {
      playing = false;
      syncMessage(connected(syncTarget) ? '영상 시간을 기다리는 중입니다. 영상 플레이어에서 재생해 주세요.' : '연결할 영상을 찾는 중입니다. 영상을 재생한 뒤 다시 찾기를 누르세요. 다른 사이트의 삽입 영상은 읽지 못할 수 있습니다.');
    }
    if (cues.length) render();
  }
  function setAutoSync(enabled) {
    if (enabled === autoSync) return;
    if (enabled) {
      pause(); autoSync = true; syncInput.checked = true; syncOptions.hidden = false; speedRow.hidden = true;
      discoverVideos(true);
      syncTimer = setInterval(() => {
        if (!readableVideo()) discoverVideos(); else syncVideoNow();
      }, 1000);
    } else {
      if (readableVideo()) position = syncTarget.video.currentTime * 1000 - delayMs;
      autoSync = false; stopSync(); playing = false; position = Math.max(0, Math.min(total, position));
      syncInput.checked = false; syncOptions.hidden = true; speedRow.hidden = false;
      if (cues.length) render(true);
    }
  }
  function setDelay(value) {
    if (!Number.isFinite(value) || Math.abs(value) > 86400000) { showStatus('자막 지연은 −86400초부터 86400초까지 입력해 주세요.', true); delayInput.value = String(delayMs / 1000); return; }
    delayMs = Math.round(value); delayInput.value = String(delayMs / 1000); syncVideoNow();
  }
  function requireVideo() {
    if (autoSync && readableVideo()) return syncTarget.video;
    showStatus('먼저 영상 플레이어에서 재생하고 기준 영상이 연결됐는지 확인해 주세요.', true); return null;
  }
  on(syncInput, 'change', () => setAutoSync(syncInput.checked));
  on(videoInput, 'change', () => discoverVideos(true));
  on(delayInput, 'change', () => setDelay(delayInput.valueAsNumber * 1000));
  on(delayInput, 'keydown', e => { if (e.key === 'Enter') { e.preventDefault(); setDelay(delayInput.valueAsNumber * 1000); } });
  function stamp(text) { const m = text.trim().match(/^(\d{1,6}):([0-5]\d):([0-5]\d)[,.](\d{1,3})$/); return m ? (Number(m[1]) * 3600 + Number(m[2]) * 60 + Number(m[3])) * 1000 + Number(m[4].padEnd(3, '0')) : null; }
  // Bounded, forward-only tag scanning avoids regex backtracking on broken files.
  function scanTags(source) {
    const tags = []; let cursor = 0;
    while (cursor < source.length) {
      const start = source.indexOf('<', cursor); if (start < 0) break;
      if (source.startsWith('<!--', start)) {
        const close = source.indexOf('-->', start + 4), end = close < 0 ? source.length : close + 3;
        tags.push({name: '!--', closing: false, start, end, attributes: ''});
        if (tags.length > 250000) throw Error('자막 태그가 너무 많습니다. 파일을 나누어 주세요.');
        cursor = end; continue;
      }
      let end = start + 1, quote = '';
      for (; end < source.length; end++) {
        if (end - start > 4096) throw Error('너무 길거나 닫히지 않은 자막 태그가 있습니다.');
        const char = source[end];
        if (quote) { if (char === quote) quote = ''; }
        else if (char === '"' || char === "'") quote = char;
        else if (char === '>' || char === '<') break;
      }
      if (source[end] === '>') {
        const text = source.slice(start + 1, end), match = text.match(/^(\/?)([a-z][a-z0-9:-]*)(?=\s|\/|$)/i);
        if (match) tags.push({name: match[2].toLowerCase(), closing: !!match[1], start, end: end + 1, attributes: text.slice(match[0].length)});
        cursor = end + 1;
      } else cursor = end;
      if (tags.length > 250000) throw Error('자막 태그가 너무 많습니다. 파일을 나누어 주세요.');
    }
    return tags;
  }
  function mapTags(source, action) {
    let result = '', cursor = 0;
    for (const tag of scanTags(source)) { result += source.slice(cursor, tag.start) + action(tag, source.slice(tag.start, tag.end)); cursor = tag.end; }
    return result + source.slice(cursor);
  }
  function limitCaption(text) { if (text.length > 32768) throw Error('한 자막의 글자는 32,768자 이하여야 합니다.'); return text; }
  function clean(text) {
    limitCaption(text);
    return mapTags(text, (tag, raw) => tag.name === 'br' ? '\n' : ['i', 'b', 'u', 's', 'font'].includes(tag.name) ? '' : raw).replace(/\{\\[^{}]*\}/g, '').replace(/&(#x[0-9a-f]+|#\d+|amp|lt|gt|quot|apos|nbsp);/gi, (all, part) => { const p = part.toLowerCase(), known = {amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' '}; if (p in known) return known[p]; const n = p.startsWith('#x') ? parseInt(p.slice(2), 16) : parseInt(p.slice(1), 10); return n > 0 && n <= 0x10ffff && !(n >= 0xd800 && n <= 0xdfff) ? String.fromCodePoint(n) : '\uFFFD'; }).trim();
  }
  function parseSrt(raw) { const lines = raw.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n').split('\n'), found = []; let skipped = 0;
    for (let i = 0; i < lines.length; i++) { if (!lines[i].includes('-->')) continue; const m = lines[i].match(/^\s*(\d{1,6}:\d{2}:\d{2}[,.]\d{1,3})\s*-->\s*(\d{1,6}:\d{2}:\d{2}[,.]\d{1,3})(?:\s+.*)?\s*$/); if (!m) { skipped++; continue; } const start = stamp(m[1]), end = stamp(m[2]), body = []; let j = i + 1; while (j < lines.length && lines[j].trim()) { if (/^\s*\d{1,6}:\d{2}:\d{2}[,.]\d{1,3}\s*-->/.test(lines[j]) || (/^\s*\d+\s*$/.test(lines[j]) && /^\s*\d{1,6}:\d{2}:\d{2}[,.]\d{1,3}\s*-->/.test(lines[j + 1] || ''))) break; body.push(lines[j++]); } i = j - 1; const text = clean(body.join('\n')); if (start === null || end === null || end <= start || !text) { skipped++; continue; } found.push({start, end, text, id: found.length}); if (found.length > 30000) throw Error('자막 30,000개 이하의 파일을 선택해 주세요.'); }
    found.sort((a, b) => a.start - b.start || a.id - b.id); return {found, skipped};
  }
  // SAMI is read as text only. Its HTML, CSS, images and scripts are never inserted into the page.
  const samiEntities = {"AElig":"Æ","Aacute":"Á","Acirc":"Â","Agrave":"À","Alpha":"Α","Aring":"Å","Atilde":"Ã","Auml":"Ä","Beta":"Β","Ccedil":"Ç","Chi":"Χ","Dagger":"‡","Delta":"Δ","ETH":"Ð","Eacute":"É","Ecirc":"Ê","Egrave":"È","Epsilon":"Ε","Eta":"Η","Euml":"Ë","Gamma":"Γ","Iacute":"Í","Icirc":"Î","Igrave":"Ì","Iota":"Ι","Iuml":"Ï","Kappa":"Κ","Lambda":"Λ","Mu":"Μ","Ntilde":"Ñ","Nu":"Ν","OElig":"Œ","Oacute":"Ó","Ocirc":"Ô","Ograve":"Ò","Omega":"Ω","Omicron":"Ο","Oslash":"Ø","Otilde":"Õ","Ouml":"Ö","Phi":"Φ","Pi":"Π","Prime":"″","Psi":"Ψ","Rho":"Ρ","Scaron":"Š","Sigma":"Σ","THORN":"Þ","Tau":"Τ","Theta":"Θ","Uacute":"Ú","Ucirc":"Û","Ugrave":"Ù","Upsilon":"Υ","Uuml":"Ü","Xi":"Ξ","Yacute":"Ý","Yuml":"Ÿ","Zeta":"Ζ","aacute":"á","acirc":"â","acute":"´","aelig":"æ","agrave":"à","alefsym":"ℵ","alpha":"α","amp":"&","and":"∧","ang":"∠","aring":"å","asymp":"≈","atilde":"ã","auml":"ä","bdquo":"„","beta":"β","brvbar":"¦","bull":"•","cap":"∩","ccedil":"ç","cedil":"¸","cent":"¢","chi":"χ","circ":"ˆ","clubs":"♣","cong":"≅","copy":"©","crarr":"↵","cup":"∪","curren":"¤","dArr":"⇓","dagger":"†","darr":"↓","deg":"°","delta":"δ","diams":"♦","divide":"÷","eacute":"é","ecirc":"ê","egrave":"è","empty":"∅","emsp":" ","ensp":" ","epsilon":"ε","equiv":"≡","eta":"η","eth":"ð","euml":"ë","euro":"€","exist":"∃","fnof":"ƒ","forall":"∀","frac12":"½","frac14":"¼","frac34":"¾","frasl":"⁄","gamma":"γ","ge":"≥","gt":">","hArr":"⇔","harr":"↔","hearts":"♥","hellip":"…","iacute":"í","icirc":"î","iexcl":"¡","igrave":"ì","image":"ℑ","infin":"∞","int":"∫","iota":"ι","iquest":"¿","isin":"∈","iuml":"ï","kappa":"κ","lArr":"⇐","lambda":"λ","lang":"〈","laquo":"«","larr":"←","lceil":"⌈","ldquo":"“","le":"≤","lfloor":"⌊","lowast":"∗","loz":"◊","lrm":"‎","lsaquo":"‹","lsquo":"‘","lt":"<","macr":"¯","mdash":"—","micro":"µ","middot":"·","minus":"−","mu":"μ","nabla":"∇","nbsp":" ","ndash":"–","ne":"≠","ni":"∋","not":"¬","notin":"∉","nsub":"⊄","ntilde":"ñ","nu":"ν","oacute":"ó","ocirc":"ô","oelig":"œ","ograve":"ò","oline":"‾","omega":"ω","omicron":"ο","oplus":"⊕","or":"∨","ordf":"ª","ordm":"º","oslash":"ø","otilde":"õ","otimes":"⊗","ouml":"ö","para":"¶","part":"∂","permil":"‰","perp":"⊥","phi":"φ","pi":"π","piv":"ϖ","plusmn":"±","pound":"£","prime":"′","prod":"∏","prop":"∝","psi":"ψ","quot":"\"","rArr":"⇒","radic":"√","rang":"〉","raquo":"»","rarr":"→","rceil":"⌉","rdquo":"”","real":"ℜ","reg":"®","rfloor":"⌋","rho":"ρ","rlm":"‏","rsaquo":"›","rsquo":"’","sbquo":"‚","scaron":"š","sdot":"⋅","sect":"§","shy":"­","sigma":"σ","sigmaf":"ς","sim":"∼","spades":"♠","sub":"⊂","sube":"⊆","sum":"∑","sup":"⊃","sup1":"¹","sup2":"²","sup3":"³","supe":"⊇","szlig":"ß","tau":"τ","there4":"∴","theta":"θ","thetasym":"ϑ","thinsp":" ","thorn":"þ","tilde":"˜","times":"×","trade":"™","uArr":"⇑","uacute":"ú","uarr":"↑","ucirc":"û","ugrave":"ù","uml":"¨","upsih":"ϒ","upsilon":"υ","uuml":"ü","weierp":"℘","xi":"ξ","yacute":"ý","yen":"¥","yuml":"ÿ","zeta":"ζ","zwj":"‍","zwnj":"‌","apos":"'"};
  function decodeEntities(text) {
    return text.replace(/&(#x[0-9a-f]+|#\d+|[a-z][a-z0-9]+);/gi, (all, part) => {
      if (part[0] !== '#') return Object.prototype.hasOwnProperty.call(samiEntities, part) ? samiEntities[part] : all;
      const n = /^#x/i.test(part) ? parseInt(part.slice(2), 16) : parseInt(part.slice(1), 10);
      return n > 0 && n <= 0x10ffff && !(n >= 0xd800 && n <= 0xdfff) ? String.fromCodePoint(n) : '\uFFFD';
    });
  }
  function attributes(source) {
    const attrs = new Map();
    for (const m of source.matchAll(/([^\s=<>/"']+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g)) attrs.set(m[1].toLowerCase(), decodeEntities(m[2] ?? m[3] ?? m[4] ?? ''));
    return attrs;
  }
  function captionText(source) {
    limitCaption(source);
    return decodeEntities(mapTags(source.replace(/\s+/g, ' '), tag => tag.name === 'br' || (tag.closing && ['p','div','center','li','tr','h1','h2','h3','h4','h5','h6','blockquote'].includes(tag.name)) ? '\n' : '')).split('\n').map(line => line.trim()).join('\n').trim();
  }
  function parseSmi(raw) {
    const metadata = new Map(), tracks = new Map(); let skipped = 0, serial = 0, maxStart = 0;
    const rawTags = scanTags(raw);
    // Extract bounded metadata blocks without repeatedly searching an unmatched opener.
    let duration = 0;
    for (let i = 0; i < rawTags.length; i++) {
      const tag = rawTags[i]; if (tag.closing || !['style', 'samiparam'].includes(tag.name)) continue;
      let close = i + 1; while (close < rawTags.length && !(rawTags[close].closing && rawTags[close].name === tag.name)) close++;
      if (close === rawTags.length) break;
      const contents = raw.slice(tag.end, rawTags[close].start); i = close;
      if (contents.length > 65536) throw Error('SMI의 스타일 또는 메타데이터가 너무 큽니다.');
      if (tag.name === 'samiparam') { const match = contents.match(/\bduration\s*:\s*(\d+)\s*(?:;|})/i); if (match) duration = Number(match[1]); continue; }
      const css = contents.replace(/<!--|-->/g, '').replace(/\/\*[\s\S]*?(?:\*\/|$)/g, ''); let cursor = 0;
      while (cursor < css.length) {
        const open = css.indexOf('{', cursor); if (open < 0) break;
        const closeBrace = css.indexOf('}', open + 1); if (closeBrace < 0) break;
        const nextOpen = css.indexOf('{', open + 1); if (nextOpen >= 0 && nextOpen < closeBrace) { cursor = closeBrace + 1; continue; }
        const selectors = css.slice(cursor, open).split(','), props = new Map();
        const declarations = css.slice(open + 1, closeBrace), parts = []; let partStart = 0, quote = '';
        for (let j = 0; j < declarations.length; j++) {
          const char = declarations[j];
          if (quote) { if (char === quote) quote = ''; }
          else if (char === '"' || char === "'") quote = char;
          else if (char === ';') { parts.push(declarations.slice(partStart, j)); partStart = j + 1; }
        }
        parts.push(declarations.slice(partStart));
        for (const part of parts) {
          const colon = part.indexOf(':'); if (colon < 0) continue;
          const key = part.slice(0, colon).trim(); if (!/^[\w-]+$/.test(key)) continue;
          let value = part.slice(colon + 1).trim();
          if ((value[0] === '"' || value[0] === "'") && value.at(-1) === value[0]) value = value.slice(1, -1);
          props.set(key.toLowerCase(), decodeEntities(value));
        }
        for (const selector of selectors) { const match = selector.trim().match(/^\.([a-z_][\w-]*)$/i); if (match) metadata.set(match[1].toLowerCase(), {name: props.get('name') || '', lang: props.get('lang') || ''}); }
        cursor = closeBrace + 1;
      }
    }
    const blocked = new Set(['script', 'style', 'head', 'title', 'iframe', 'object', 'svg', 'math']);
    let safe = '', cursor = 0;
    for (let i = 0; i < rawTags.length; i++) {
      const tag = rawTags[i];
      if (tag.name !== '!--' && (tag.closing || !blocked.has(tag.name))) continue;
      safe += raw.slice(cursor, tag.start);
      if (tag.name === '!--') { cursor = tag.end; continue; }
      let close = i + 1; while (close < rawTags.length && !(rawTags[close].closing && rawTags[close].name === tag.name)) close++;
      cursor = close < rawTags.length ? rawTags[close].end : raw.length; i = close;
    }
    safe += raw.slice(cursor);
    const bodyTags = scanTags(safe), bodyOpen = bodyTags.find(tag => tag.name === 'body' && !tag.closing), bodyClose = bodyOpen && bodyTags.find(tag => tag.name === 'body' && tag.closing && tag.start >= bodyOpen.end);
    const body = bodyOpen ? safe.slice(bodyOpen.end, bodyClose?.start ?? safe.length) : safe;
    const asMatch = tag => Object.assign([body.slice(tag.start, tag.end), tag.attributes], {index: tag.start});
    const blocks = scanTags(body).filter(tag => tag.name === 'sync' && !tag.closing).map(asMatch);
    if (blocks.length > 100000) throw Error('SMI 시간 표시 100,000개 이하의 파일을 선택해 주세요.');
    for (let i = 0; i < blocks.length; i++) {
      const block = blocks[i], startText = attributes(block[1]).get('start');
      if (!startText || !/^\d+$/.test(startText) || !Number.isSafeInteger(Number(startText)) || Number(startText) > Number.MAX_SAFE_INTEGER - 5000) { skipped++; continue; }
      const start = Number(startText); maxStart = Math.max(maxStart, start);
      const contents = body.slice(block.index + block[0].length, blocks[i + 1]?.index ?? body.length);
      const paragraphs = scanTags(contents).filter(tag => tag.name === 'p' && !tag.closing).map(tag => Object.assign([contents.slice(tag.start, tag.end), tag.attributes], {index: tag.start})), grouped = new Map();
      const add = (className, text) => { const id = className.toLowerCase(); if (!grouped.has(id)) grouped.set(id, {className, parts: []}); grouped.get(id).parts.push(text); };
      if (paragraphs.length) {
        const prefix = captionText(contents.slice(0, paragraphs[0].index)); if (prefix) add('', prefix);
        for (let j = 0; j < paragraphs.length; j++) { const p = paragraphs[j], className = (attributes(p[1]).get('class') || '').trim(); add(className, captionText(contents.slice(p.index + p[0].length, paragraphs[j + 1]?.index ?? contents.length))); }
      } else add('', captionText(contents));
      for (const [id, entry] of grouped) {
        if (!tracks.has(id)) { if (tracks.size >= 128) throw Error('SMI 언어 종류가 너무 많습니다. 128개 이하의 파일을 선택해 주세요.'); tracks.set(id, {id, className: entry.className, events: []}); }
        tracks.get(id).events.push({start, text: entry.parts.filter(Boolean).join('\n'), order: serial++});
      }
    }
    // Language streams may have independent updates. A blank paragraph clears only its own stream.
    let cueId = 0, inferredEnd = false;
    const declaredEnd = Number.isSafeInteger(duration) && duration > maxStart ? duration : 0, tailEnd = declaredEnd || maxStart + 5000;
    for (const track of tracks.values()) {
      track.events.sort((a, b) => a.start - b.start || a.order - b.order); const events = [];
      for (const event of track.events) { if (events.at(-1)?.start === event.start) events[events.length - 1] = event; else events.push(event); }
      track.cues = [];
      for (let i = 0; i < events.length; i++) {
        const event = events[i]; if (!event.text) continue;
        const end = events[i + 1]?.start ?? tailEnd; if (end <= event.start) continue;
        if (i === events.length - 1 && !declaredEnd) inferredEnd = true;
        track.cues.push({start: event.start, end, text: event.text, id: cueId++});
        if (cueId > 30000) throw Error('자막 30,000개 이하의 파일을 선택해 주세요.');
      }
      delete track.events;
      const meta = metadata.get(track.id) || {name: '', lang: ''};
      track.korean = /^ko(?:-|$)/i.test(meta.lang) || /한국|korean/i.test(meta.name) || /^(?:krcc|kokrcc|kocc|kr|ko)$/i.test(track.id);
      const name = track.korean ? '한국어' : meta.name || track.className || '기본 자막'; track.label = track.className && name !== track.className ? name + ' (' + track.className + ')' : name;
    }
    const named = [...tracks.values()].filter(track => track.id && track.cues.length), shared = tracks.get('')?.cues || [];
    const available = named.length ? named : shared.length ? [{id: '', label: '기본 자막', cues: shared}] : [];
    return {tracks: available, common: named.length ? shared : [], skipped, inferredEnd, defaultId: (available.find(track => track.korean) || available[0])?.id || '', total: Math.max(maxStart, ...[...tracks.values()].map(track => track.cues.reduce((end, c) => Math.max(end, c.end), 0)))};
  }
  function decode(bytes) { let enc = encoding.value; const b = new Uint8Array(bytes); if (enc === 'auto') { if (b[0] === 255 && b[1] === 254) enc = 'utf-16le'; else if (b[0] === 254 && b[1] === 255) enc = 'utf-16be'; else { try { return new TextDecoder('utf-8', {fatal: true}).decode(bytes); } catch { enc = 'euc-kr'; } } } try { return new TextDecoder(enc, {fatal: true}).decode(bytes); } catch { throw Error('인코딩을 바꿔 다시 열어주세요.'); } }
  function installTrack(id, reset = false) {
    const selected = loadedSubtitles.tracks.find(track => track.id === id); if (!selected) return;
    const at = time(), resume = playing && !reset; pause();
    cues = [...selected.cues, ...loadedSubtitles.common].sort((a, b) => a.start - b.start || a.id - b.id);
    total = loadedSubtitles.total; position = reset ? 0 : Math.min(at, total); displayKey = ''; jumpDirty = false;
    timeline.max = String(total); minuteInput.max = String(Math.floor(total / 60000)); endTime.textContent = fmt(total); cueSearch.value = ''; filterCueList();
    fileLabel.textContent = loadedName + ' · ' + cues.length + '개 · ' + fmt(total);
    const notices = []; if (loadedSubtitles.skipped) notices.push(loadedSubtitles.skipped + '개의 잘못된 시간 표시는 건너뛰었습니다.');
    if (loadedSubtitles.inferredEnd) notices.push('SMI에 마지막 종료 시간이 없어 마지막 시간 표시 뒤 5초까지 재생합니다.');
    showStatus(notices.join(' ') || '분과 초를 입력하거나, 아래 대사 목록에서 골라주세요.', !!loadedSubtitles.skipped);
    enable(true); render(true); clamp(); if (autoSync) syncVideoNow(); else if (resume && position < total) togglePlay();
  }
  function loadBytes(bytes, name, preserve = false) {
    const raw = decode(bytes); let result;
    if (/\.(smi|sami)$/i.test(name)) result = parseSmi(raw);
    else { const parsed = parseSrt(raw); result = {tracks: [{id: '', label: '기본 자막', cues: parsed.found}], common: [], skipped: parsed.skipped, inferredEnd: false, total: parsed.found.reduce((end, c) => Math.max(end, c.end), 0), defaultId: ''}; }
    if (!result.tracks.length || !result.tracks.some(track => track.cues.length || result.common.length)) throw Error('유효한 자막을 찾지 못했습니다. 파일 형식이나 인코딩을 확인해 주세요.');
    // Bound simultaneous rendering as well as file size. Keep the prior file on rejection.
    for (const track of result.tracks) {
      const events = [...track.cues, ...result.common].flatMap(cue => [{time: cue.start, count: 1, chars: cue.text.length}, {time: cue.end, count: -1, chars: -cue.text.length}]);
      events.sort((a, b) => a.time - b.time || a.count - b.count);
      let count = 0, chars = 0;
      for (const event of events) { count += event.count; chars += event.chars; if (count > 256 || chars > 131072) throw Error('같은 시간에 겹치는 자막이 너무 많습니다. 자막 파일을 확인해 주세요.'); }
    }
    const preferred = preserve && result.tracks.some(track => track.id === languageInput.value) ? languageInput.value : result.defaultId;
    loadedSubtitles = result; loadedName = name; languageInput.replaceChildren();
    for (const track of result.tracks) { const option = document.createElement('option'); option.value = track.id; option.textContent = track.label; languageInput.append(option); }
    if (!preserve) { delayMs = 0; delayInput.value = '0'; }
    languageInput.value = preferred; languageRow.hidden = result.tracks.length < 2; installTrack(preferred, !preserve);
  }
  async function openFile(file) { if (!file) return; const ticket = ++loadId; if (!/\.(srt|smi|sami)$/i.test(file.name) || file.size > 10 * 1024 * 1024) { showStatus('10MB 이하의 .srt, .smi 또는 .sami 파일을 선택해 주세요.', true); return; } try { const bytes = await file.arrayBuffer(); if (disposed || ticket !== loadId) return; loadBytes(bytes, file.name); lastBytes = bytes; lastName = file.name; } catch (e) { showStatus(e.message, true); } }
  on(fileInput, 'change', e => { openFile(e.target.files[0]); e.target.value = ''; });
  on(encoding, 'change', () => { if (lastBytes) { try { loadBytes(lastBytes, lastName, true); } catch (e) { showStatus(e.message, true); } } });
  on(languageInput, 'change', () => { if (loadedSubtitles) installTrack(languageInput.value); });
  function time() { if (autoSync) return readableVideo() ? syncTarget.video.currentTime * 1000 - delayMs : position; return playing ? Math.min(total, anchorPosition + (performance.now() - anchorTime) * speed) : position; }
  function pause() { if (playing) position = time(); playing = false; cancelAnimationFrame(raf); if (cues.length) render(); }
  function togglePlay() {
    if (!cues.length) return;
    if (autoSync) {
      const video = requireVideo(); if (!video) return;
      if (!video.paused && !video.ended) video.pause();
      else video.play().catch(() => { if (!disposed && autoSync && syncTarget?.video === video) showStatus('영상 플레이어의 재생 버튼을 직접 눌러주세요.', true); });
      return;
    }
    if (playing) { pause(); return; } if (position >= total) position = 0; playing = true; anchorPosition = position; anchorTime = performance.now(); tick();
  }
  function tick() { if (!playing || autoSync || disposed) return; position = time(); if (position >= total) playing = false; render(); if (playing) raf = requestAnimationFrame(tick); }
  function seek(ms) {
    if (!cues.length || !Number.isFinite(ms)) return false;
    if (autoSync) {
      const video = requireVideo(); if (!video) return false;
      const target = (ms + delayMs) / 1000;
      if (target < 0 || (Number.isFinite(video.duration) && target > video.duration)) { showStatus('지연값을 적용하면 영상 범위를 벗어나는 시간입니다.', true); return false; }
      if (video.seekable.length && !Array.from({length: video.seekable.length}, (_, i) => target >= video.seekable.start(i) && target <= video.seekable.end(i)).some(Boolean)) { showStatus('이 영상에서 이동할 수 없는 시간입니다.', true); return false; }
      try { video.currentTime = target; } catch { showStatus('이 영상에서는 시간을 이동할 수 없습니다.', true); return false; }
      jumpDirty = false; syncVideoNow(); fillTimeFields(position); return true;
    }
    position = Math.round(Math.max(0, Math.min(total, ms))); jumpDirty = false; fillTimeFields(position); if (playing) { anchorPosition = position; anchorTime = performance.now(); } render(true); return true;
  }
  function nudge(ms) { seek(time() + ms); }
  function previous() { const t = time(); let latest = null; for (const c of cues) { if (c.start <= t) latest = c; else break; } let target = latest; if (latest && t < latest.end) { target = null; for (const c of cues) { if (c.start < latest.start) target = c; else break; } } seek(target ? target.start : 0); }
  function following() { const t = time(), next = cues.find(c => c.start > t); seek(next ? next.start : total); }
  function fillTimeFields(ms) { const whole = Math.max(0, Math.floor(ms)); minuteInput.value = String(Math.floor(whole / 60000)); secondInput.value = String((whole % 60000) / 1000); }
  function render(force = false) {
    clock.textContent = currentTime.textContent = autoSync && !syncHasTime ? '영상 연결 대기' : (position < 0 ? '−' : '') + fmt(Math.abs(position)); timeline.value = String(Math.floor(position)); timeline.setAttribute('aria-valuetext', currentTime.textContent);
    if (!jumpDirty && root.activeElement !== minuteInput && root.activeElement !== secondInput) fillTimeFields(position);
    playButton.textContent = playing ? 'Ⅱ 일시정지' : '▶ 재생';
    const active = autoSync && !syncHasTime ? [] : cues.filter(c => c.start <= position && position < c.end), key = active.map(c => c.id).join(',');
    if (force || displayKey !== key) { displayKey = key; subtitle.textContent = active.map(c => c.text).join('\n\n'); subtitle.classList.remove('empty'); stage.classList.toggle('no-cue', !active.length); highlightCueList(); requestAnimationFrame(clamp); }
  }
  function jump() {
    if (!cues.length) return;
    const minutes = minuteInput.value === '' ? 0 : minuteInput.valueAsNumber, seconds = secondInput.value === '' ? 0 : secondInput.valueAsNumber;
    if (minuteInput.validity.badInput || secondInput.validity.badInput || !Number.isInteger(minutes) || minutes < 0 || !Number.isFinite(seconds) || seconds < 0 || seconds >= 60) { showStatus('분에는 0 이상의 정수, 초에는 0부터 59.999까지 입력해 주세요.', true); return; }
    const value = Math.round((minutes * 60 + seconds) * 1000);
    if (!Number.isFinite(value) || value > total) { showStatus('이 파일의 마지막 시간은 ' + Math.floor(total / 60000) + '분 ' + (total % 60000 / 1000) + '초입니다.', true); return; }
    if (seek(value)) showStatus(minutes + '분 ' + seconds + '초로 이동했습니다.');
  }
  for (const input of [minuteInput, secondInput]) {
    on(input, 'input', () => { jumpDirty = true; });
    on(input, 'keydown', e => { if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); jump(); } });
  }
  on(timeline, 'input', () => seek(Number(timeline.value)));
  function filterCueList() { const query = cueSearch.value.trim().toLocaleLowerCase(); filteredCues = cues.map((cue, index) => ({cue, index})).filter(item => !query || item.cue.text.toLocaleLowerCase().includes(query)); listPage = 0; drawCueList(); }
  function drawCueList() {
    listPage = Math.max(0, Math.min(listPage, Math.ceil(filteredCues.length / pageSize) - 1)); visibleRows.clear(); cueList.replaceChildren(); cueList.scrollTop = 0;
    const first = listPage * pageSize, items = filteredCues.slice(first, first + pageSize);
    for (const {cue, index} of items) {
      const row = make('button', 'cue'); row.type = 'button'; row.dataset.cueId = String(cue.id);
      row.append(make('span', 'cue-time', String(index + 1) + ' · ' + fmt(cue.start)), make('span', 'cue-text', cue.text)); cueList.append(row); visibleRows.set(cue.id, row);
    }
    if (!items.length) cueList.append(make('div', 'list-empty', cues.length ? '일치하는 대사가 없습니다.' : '자막 파일을 열면 대사가 표시됩니다.'));
    listCount.textContent = items.length ? (first + 1) + '–' + (first + items.length) + ' / ' + filteredCues.length + '개' : '0개';
    pagePrev.disabled = listPage === 0; pageNext.disabled = first + pageSize >= filteredCues.length; pagePrev.hidden = pageNext.hidden = filteredCues.length <= pageSize; highlightCueList();
  }
  function highlightCueList() { const activeIds = new Set((autoSync && !syncHasTime ? [] : cues.filter(c => c.start <= position && position < c.end)).map(c => c.id)); for (const [id, row] of visibleRows) { const active = activeIds.has(id); row.classList.toggle('active', active); if (active) row.setAttribute('aria-current', 'true'); else row.removeAttribute('aria-current'); } }
  function showCurrentCue() {
    if (!cues.length) return; let index = 0; const t = time(); for (let i = 0; i < cues.length && cues[i].start <= t; i++) index = i;
    cueSearch.value = ''; filterCueList(); listPage = Math.floor(index / pageSize); drawCueList(); const row = visibleRows.get(cues[index].id); if (row) { cueList.scrollTop = Math.max(0, row.offsetTop - cueList.clientHeight / 2 + row.offsetHeight / 2); row.focus({preventScroll: true}); }
  }
  on(cueSearch, 'input', filterCueList);
  on(cueList, 'click', e => { const row = e.target.closest('button[data-cue-id]'); if (!row) return; const cue = cues.find(c => c.id === Number(row.dataset.cueId)); if (cue && seek(cue.start)) showStatus('선택한 대사로 이동했습니다.'); });
  drawCueList();
  on(speedInput, 'change', () => { position = time(); speed = Number(speedInput.value); anchorPosition = position; anchorTime = performance.now(); });
  on(window, 'keydown', e => { if (!keyboardActive || !cues.length || e.ctrlKey || e.altKey || e.metaKey || e.isComposing) return; const path = [root.activeElement, ...e.composedPath()]; if (path.some(el => el?.isContentEditable || ['INPUT', 'SELECT', 'TEXTAREA'].includes(el?.tagName))) return; const key = e.key, space = e.code === 'Space' || key === ' '; if (space && path.some(el => el?.tagName === 'BUTTON')) return; if (!space && key !== 'ArrowLeft' && key !== 'ArrowRight') return; e.preventDefault(); e.stopImmediatePropagation(); if (space) { if (!e.repeat) togglePlay(); } else if (e.shiftKey) nudge(key === 'ArrowLeft' ? -100 : 100); else if (key === 'ArrowLeft') previous(); else following(); }, {capture: true});
  on(window, 'pointerdown', e => { if (!e.composedPath().includes(host)) keyboardActive = false; }, {capture: true});
  on(stage, 'pointerdown', e => { keyboardActive = true; if (e.button !== 0 || e.composedPath().some(el => ['BUTTON', 'INPUT', 'SELECT', 'LABEL'].includes(el?.tagName)) || settings.contains(e.target)) return; activate(); const rect = host.getBoundingClientRect(); drag = {id: e.pointerId, x: e.clientX, y: e.clientY, left: rect.left, top: rect.top}; stage.setPointerCapture(e.pointerId); stage.classList.add('dragging'); e.preventDefault(); e.stopPropagation(); });
  on(stage, 'pointermove', e => { if (!drag || drag.id !== e.pointerId) return; x = drag.left + e.clientX - drag.x; y = drag.top + e.clientY - drag.y; clamp(); });
  const endDrag = () => { drag = null; stage.classList.remove('dragging'); }; on(stage, 'pointerup', endDrag); on(stage, 'pointercancel', endDrag); on(stage, 'lostpointercapture', endDrag);
  on(root, 'focusin', () => { keyboardActive = true; });
  on(settings, 'pointerdown', () => { keyboardActive = true; });
  on(window, 'resize', clamp);
  function fullscreenParent() {
    // document.fullscreenElement is retargeted to a web component's host.
    // Follow every open shadow tree to the actual fullscreen player.
    let element = document.fullscreenElement;
    while (element?.shadowRoot?.fullscreenElement) element = element.shadowRoot.fullscreenElement;
    // A fullscreen component can itself own a shadow tree with no <slot>.
    // Append inside that tree, so the overlay remains part of its rendered content.
    return element?.shadowRoot || element || document.documentElement;
  }
  function showOnTop() {
    if (disposed) return;
    try {
      if (host.matches(':popover-open')) host.hidePopover();
      const parent = fullscreenParent();
      if (parent !== host && parent !== root && host.parentNode !== parent) parent.append(host);
      host.showPopover();
    } catch { showStatus('전체 화면 위에 표시할 수 없습니다. 일반 창 또는 극장 모드로 사용해 주세요.', true); }
    requestAnimationFrame(clamp);
  }
  on(document, 'fullscreenchange', showOnTop);
  on(window, 'pagehide', dispose);
  document.documentElement.append(host); x = Math.max(10, (innerWidth - width) / 2); y = Math.max(32, innerHeight - 112); setPosition(); showOnTop();
  globalThis[singleton] = {reveal};
  reveal();
})();
