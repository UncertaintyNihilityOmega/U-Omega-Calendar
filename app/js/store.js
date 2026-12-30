// Saving. On the PC the little local server writes notes/<year>.json, in the Android app the app does the same in its own
// private folder, and on the website the data stays in this browser. Either way it is local to the device.
(function (G) {
  'use strict';
  const app = G.UOApp, name = k => k.replace(/^uo-(year-)?/, '') + '.json'; let server = false, timer = null, state = 'saved'; const cache = {}, pending = {}, listeners = new Set(), edits = new Set();
  const tell = (s, msg) => { state = s; listeners.forEach(f => f(s, msg)); };
  const post = (url, body, last) => fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body, keepalive: last && body.length < 60000 }).then(r => { if (!r.ok) return r.json().then(j => { throw new Error(j.error); }); });
  const local = (k, v) => { if (app) { if (v === undefined) { const t = app.read(name(k)); return t ? JSON.parse(t) : null; } const e = app.write(name(k), JSON.stringify(v)); if (e) throw new Error(e); return; } if (v === undefined) { const t = localStorage.getItem(k); return t ? JSON.parse(t) : null; } localStorage.setItem(k, JSON.stringify(v)); };
  const Store = {
    async init() {
      if (!app && /^(127\.0\.0\.1|localhost)$/.test(location.hostname)) server = await fetch('/api/ping').then(r => r.ok ? r.json() : {}).then(j => j.app === 'uomega-calendar').catch(() => false);
      if (server) new EventSource('/api/alive').addEventListener('wifi', () => dispatchEvent(new Event('uo-wifi'))); else if (!app) navigator.storage?.persist?.(); // ask the browser not to clear the notes by itself
      return (server ? await fetch('/api/settings').then(r => r.ok ? r.json() : {}).catch(() => ({})) : local('uo-settings')) || {};
    },
    get onDisk() { return server; }, get app() { return !!app; }, get state() { return state; },
    async year(y) {
      if (cache[y]) return cache[y];
      let d; if (server) { const r = await fetch('/api/notes/' + y); d = await r.json(); if (!r.ok) throw new Error(d.error); } else d = local('uo-year-' + y);
      return cache[y] = { year: y, version: 1, done: {}, weeks: {}, ...d };
    },
    setWeek(y, key, blocks) { const w = blocks.length ? { updated: new Date().toISOString(), blocks } : null; if (w) cache[y].weeks[key] = w; else delete cache[y].weeks[key]; queue(y, 'weeks', key, w); },
    setDone(y, date, on) { if (on) cache[y].done[date] = 1; else delete cache[y].done[date]; queue(y, 'done', date, on ? 1 : 0); },
    settings(s) { if (server) post('/api/settings', JSON.stringify(s)).catch(e => tell('error', e.message)); else local('uo-settings', s); },
    // ---------- for the sync ----------
    onEdit(f) { edits.add(f); }, peek: y => cache[y],
    async years() { if (server) return (await fetch('/api/years')).json(); if (app) return JSON.parse(app.years()); return Object.keys(localStorage).flatMap(k => k.match(/^uo-year-(\d{4})$/)?.[1] || []).map(Number); },
    async fresh(y) { // another window may have changed the file: what is on disk counts, plus anything typed here since
      await this.year(y); if (!server) return; await this.saved(); const r = await fetch('/api/notes/' + y), d = await r.json(); if (!r.ok) throw new Error(d.error); const c = cache[y], p = pending[y] || {};
      for (const part of ['weeks', 'done']) { for (const k of new Set([...Object.keys(c[part]), ...Object.keys(d[part])])) if (!(k in (p[part] || {}))) { if (d[part][k]) c[part][k] = d[part][k]; else delete c[part][k]; } }
    },
    apply(y, v, old) { // take over what the sync joined; a copy of the old file is kept first
      if (server) busy = busy.then(() => post('/api/backup/' + y, '{}')).catch(() => {}); else if (app) app.backup(y); const c = cache[y], quiet = true;
      for (const part of ['weeks', 'done']) for (const k of new Set([...Object.keys(old[part]), ...Object.keys(v[part])])) if (JSON.stringify(old[part][k]) !== JSON.stringify(v[part][k])) { if (v[part][k]) c[part][k] = v[part][k]; else delete c[part][k]; queue(y, part, k, v[part][k] || (part === 'done' ? 0 : null), quiet); }
    },
    async saved() { await flush(); if (Object.keys(pending).length) await flush(); if (state === 'error') throw new Error('The notes could not be saved on this device'); },
    async loadSync() { if (server) { const r = await fetch('/api/sync'); return r.ok ? r.json() : {}; } return local('uo-sync') || {}; },
    saveSync(s) { if (server) return post('/api/sync', JSON.stringify(s)); local('uo-sync', s); },
    onState(f) { listeners.add(f); f(state); }, flush,
  };
  function queue(y, part, key, v, quiet) { if (!quiet) edits.forEach(f => f()); ((pending[y] ||= {})[part] ||= {})[key] = v; tell('saving'); clearTimeout(timer); timer = setTimeout(flush, 500); }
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
