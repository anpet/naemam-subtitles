// Runs in the Disney+ page only. No extension APIs, subtitle data, or background timers.
(() => {
  'use strict';
  if (location.protocol !== 'https:' || !/(^|\.)disneyplus\.com$/i.test(location.hostname)) return;
  const request = 'naemam:disney:1:request', response = 'naemam:disney:1:response';
  // Reopening settings should not multiply handlers or apply a seek twice.
  const detach = 'naemam:disney:1:detach';
  document.dispatchEvent(new Event(detach));
  const controller = new AbortController();
  document.addEventListener(detach, () => controller.abort(), {once: true, signal: controller.signal});

  const isObject = x => x && typeof x === 'object';
  function clock(player) {
    try {
      const info = player?.timeline?.info;
      const ms = info?.playheadPositionMs, end = info?.programDurationMs;
      if (Number.isFinite(ms) && ms >= 0 && ms <= 86400000) {
        return {ms, end: Number.isFinite(end) && end > 0 ? end : null};
      }
    } catch { /* A player being replaced may already be disposed. */ }
    return null;
  }

  // Older players can be held by a component above the video instead of the web element.
  // Inspect only shallow, local data properties. Never walk the React application recursively.
  function componentPlayer(start) {
    const visited = new Set();
    function inspect(obj) {
      if (!isObject(obj) || visited.has(obj)) return null;
      visited.add(obj);
      if (clock(obj)) return obj;
      for (const name of Object.keys(obj).slice(0, 60)) {
        const item = Object.getOwnPropertyDescriptor(obj, name)?.value;
        if (!isObject(item)) continue;
        if (clock(item)) return item;
        const nested = Object.getOwnPropertyDescriptor(item, 'mediaPlayer')?.value;
        if (clock(nested)) return nested;
      }
      return null;
    }
    let node = start;
    for (let i = 0; node && i < 10; i++, node = node.parentElement || node.getRootNode().host) {
      const key = Object.keys(node).find(k => k.startsWith('__reactFiber$') || k.startsWith('__reactInternalInstance$'));
      let fiber = key && node[key];
      for (let level = 0; fiber && level < 100 && !visited.has(fiber); level++, fiber = fiber.return) {
        visited.add(fiber);
        let match = inspect(fiber.memoizedProps) || inspect(fiber.stateNode);
        if (match) return match;
        let hook = fiber.memoizedState;
        for (let n = 0; hook && n < 24; n++, hook = hook.next) {
          match = inspect(hook.memoizedState);
          if (match) return match;
        }
      }
    }
    return null;
  }

  let cache = null;
  function playerFor(video) {
    const web = video?.closest('disney-web-player') || document.querySelector('disney-web-player');
    for (const element of [web, video]) {
      if (!element) continue;
      for (const name of ['mediaPlayer', 'player', 'hivePlayer']) {
        const direct = element[name];
        if (clock(direct)) return direct;
        if (clock(direct?.mediaPlayer)) return direct.mediaPlayer;
      }
    }
    const now = performance.now();
    if (cache && cache.video === video && cache.web === web && cache.route === location.pathname &&
        now < cache.until && (!cache.value || clock(cache.value))) return cache.value;
    const value = componentPlayer(video) || componentPlayer(web);
    cache = {video, web, route: location.pathname, value, until: now + (value ? 2000 : 900)};
    return value;
  }
  document.addEventListener(request, e => {
    try {
      const cmd = e.detail;
      if (cmd === 'reset') { cache = null; return; }
      if (cmd !== 'read' && cmd !== 'pause' && cmd !== 'play' && !Number.isFinite(cmd)) return;
      const source = e.composedPath()[0];
      const video = source instanceof HTMLVideoElement ? source :
        document.querySelector('video.hive-video, disney-web-player video') || document.querySelector('video');
      const player = playerFor(video), time = clock(player);
      if (!time) return;
      if (cmd === 'read') {
        document.dispatchEvent(new CustomEvent(response, {detail: JSON.stringify(time)}));
        return;
      }
      const seeking = typeof cmd === 'number';
      if (seeking && (cmd < 0 || cmd > (time.end || 86400000))) return;
      const action = seeking ? 'seek' : cmd;
      if (typeof player[action] !== 'function') return;
      const result = seeking ? player.seek(Math.round(cmd)) : player[action]();
      if (result === false) return;
      e.preventDefault(); // Handled. The overlay still waits for the real position.
      Promise.resolve(result).catch(() => {
        if (!controller.signal.aborted) document.dispatchEvent(new Event('naemam:disney:1:failed'));
      });
    } catch { /* The player is optional. Never interfere with the site's playback. */ }
  }, {signal: controller.signal});
})();
