// Saving. On the PC the little local server writes notes/<year>.json. Anywhere else (a phone, a website)
// the same data stays in this browser. Either way it is local to the device.
(function (G) {
  'use strict';
  let server = false, timer = null, state = 'saved'; const cache = {}, pending = {}, listeners = new Set();
  const tell = (s, msg) => { state = s; listeners.forEach(f => f(s, msg)); };
  const post = (url, body, last) => fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body, keepalive: last && body.length < 60000 }).then(r => { if (!r.ok) return r.json().then(j => { throw new Error(j.error); }); });
  const local = (k, v) => { if (v === undefined) { const t = localStorage.getItem(k); return t ? JSON.parse(t) : null; } localStorage.setItem(k, JSON.stringify(v)); };
  const Store = {
    async init() {
      if (/^(127\.0\.0\.1|localhost)$/.test(location.hostname)) server = await fetch('/api/ping').then(r => r.ok ? r.json() : {}).then(j => j.app === 'uomega-calendar').catch(() => false);
      if (server) new EventSource('/api/alive'); else navigator.storage?.persist?.(); // ask the browser not to clear the notes by itself
      return (server ? await fetch('/api/settings').then(r => r.ok ? r.json() : {}).catch(() => ({})) : local('uo-settings')) || {};
    },
    get onDisk() { return server; }, get state() { return state; },
    async year(y) {
      if (cache[y]) return cache[y];
      let d; if (server) { const r = await fetch('/api/notes/' + y); d = await r.json(); if (!r.ok) throw new Error(d.error); } else d = local('uo-year-' + y);
      return cache[y] = { year: y, version: 1, done: {}, weeks: {}, ...d };
    },
    setWeek(y, key, blocks) { const w = blocks.length ? { updated: new Date().toISOString(), blocks } : null; if (w) cache[y].weeks[key] = w; else delete cache[y].weeks[key]; queue(y, 'weeks', key, w); },
    setDone(y, date, on) { if (on) cache[y].done[date] = 1; else delete cache[y].done[date]; queue(y, 'done', date, on ? 1 : 0); },
    settings(s) { if (server) post('/api/settings', JSON.stringify(s)).catch(e => tell('error', e.message)); else local('uo-settings', s); },
    onState(f) { listeners.add(f); f(state); }, flush,
  };
  function queue(y, part, key, v) { ((pending[y] ||= {})[part] ||= {})[key] = v; tell('saving'); clearTimeout(timer); timer = setTimeout(flush, 500); }
  let busy = Promise.resolve();
  function flush(last) {
    clearTimeout(timer);
    for (const y of Object.keys(pending)) {
      const p = pending[y]; delete pending[y];
      const back = e => { const now = pending[y] || {}; pending[y] = { weeks: { ...p.weeks, ...now.weeks }, done: { ...p.done, ...now.done } }; tell('error', e.message); clearTimeout(timer); timer = setTimeout(flush, 5000); }; // keep it and try again
      if (server) { const go = () => post('/api/notes/' + y, JSON.stringify(p), last === true).then(() => { if (!Object.keys(pending).length) tell('saved'); }, back); if (last === true) go(); else busy = busy.then(go); }
      else try { local('uo-year-' + y, cache[y]); tell('saved'); } catch (e) { back(e); }
    }
    return busy;
  }
  addEventListener('pagehide', () => flush(true)); document.addEventListener('visibilitychange', () => { if (document.hidden) flush(); });
  G.UO_store = Store;
})(window);
