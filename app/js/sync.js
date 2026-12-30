// Sync, in one of two ways: through Google Drive, or directly with the user's own PC on the home Wi-Fi. Every device keeps its
// own complete notes; Drive (or the PC's little store) only holds an encrypted copy to compare with.
//  - Each year is one file in the hidden folder that Google gives this app. Nothing readable ever leaves the device.
//  - Every device remembers the last copies it agreed on (its "bases"). Comparing base, own notes and Drive's copy shows who
//    changed what, so changes from both sides are joined, line by line. A line changed on both sides is kept twice.
//  - A missing file, a file that cannot be read, or most notes vanishing at once is an accident, never an order to delete.
(function (G) {
  'use strict';
  const DAY = /^\d{4}-\d\d-\d\d$/, ROUNDS = 600000, KEEP = 3;
  const canon = v => JSON.stringify(v ?? null, (k, x) => x && typeof x === 'object' && !Array.isArray(x) ? Object.fromEntries(Object.keys(x).sort().map(q => [q, x[q]])) : x), same = (a, b) => canon(a) === canon(b);
  const copy = v => JSON.parse(JSON.stringify(v)), rid = () => Array.from(crypto.getRandomValues(new Uint8Array(9)), b => b.toString(16).padStart(2, '0')).join('');

  // ---------- joining ----------
  function tidy(d) { // only what the calendar itself would write
    const weeks = {}, done = {}; for (const [k, w] of Object.entries(d?.weeks || {})) if (DAY.test(k) && Array.isArray(w?.blocks) && w.blocks.length) weeks[k] = { updated: String(w.updated || ''), blocks: w.blocks.filter(b => b && typeof b === 'object' && b.id).map(b => ({ ...b, id: String(b.id) })) };
    for (const [k, v] of Object.entries(d?.done || {})) if (DAY.test(k) && v) done[k] = 1; return { weeks, done };
  }
  const hash = s => { let h = 5381; for (const c of s) h = (h * 33 ^ c.codePointAt(0)) >>> 0; return h.toString(36); };
  function joinBlocks(base, a, b, newer) {
    const map = l => new Map(l.map(x => [x.id, x])), O = map(base), A = map(a), B = map(b), kept = new Map(), twins = new Map();
    for (const id of new Set([...A.keys(), ...B.keys()])) {
      const o = O.get(id), p = A.get(id), q = B.get(id);
      if (!p || !q) { const x = p || q; if (!o || !same(x, o)) kept.set(id, x); continue; } // new here, or deleted there but changed here: keep
      const x = {}, win = newer === 'b' ? q : p, lose = win === p ? q : p;
      for (const f of new Set([...Object.keys(p), ...Object.keys(q)])) { const v = same(p[f], q[f]) || same(q[f], o?.[f]) ? p[f] : same(p[f], o?.[f]) ? q[f] : win[f]; if (v !== undefined) x[f] = v; }
      const h = [win.html || '', lose.html || ''], own = o?.html ?? null;
      if (h[0] !== h[1] && h[0] !== own && h[1] !== own && h[0] && h[1]) { // the same line rewritten on both sides
        if (h[1].startsWith(h[0])) x.html = h[1]; else if (!h[0].startsWith(h[1])) { const t = { ...lose, id: id + '~' + hash(h[1]) }; if (!A.has(t.id) && !B.has(t.id)) twins.set(id, t); }
      }
      kept.set(id, x);
    }
    const moved = l => { const x = l.filter(y => O.has(y.id)).map(y => y.id), s = new Set(x); return base.filter(y => s.has(y.id)).map(y => y.id).join() !== x.join(); };
    const [first, second] = moved(b) && !moved(a) ? [b, a] : [a, b], out = first.filter(x => kept.has(x.id)).map(x => x.id);
    second.forEach((x, i) => { if (!kept.has(x.id) || out.includes(x.id)) return; let at = -1; for (let j = i - 1; j >= 0 && at < 0; j--) at = out.indexOf(second[j].id); out.splice(at + 1, 0, x.id); });
    return out.flatMap(id => twins.has(id) ? [kept.get(id), twins.get(id)] : [kept.get(id)]);
  }
  function joinWeek(o, a, b) {
    const x = o?.blocks, p = a?.blocks, q = b?.blocks; if (same(p, q)) return a && b ? (a.updated > b.updated ? a : b) : a; if (same(p, x)) return b; if (same(q, x)) return a; if (!p) return b; if (!q) return a;
    const newer = b.updated > a.updated ? 'b' : 'a', blocks = joinBlocks(x || [], p, q, newer); return blocks.length ? { updated: newer === 'b' ? b.updated : a.updated, blocks } : undefined; // each side deleted what the other had left: the week is gone
  }
  function joinMap(o, a, b, item, least) {
    const n = Object.keys(o).length, accident = m => { const gone = Object.keys(o).filter(k => !(k in m)).length; return gone >= least && gone * 2 >= n; }, la = accident(a), lb = accident(b), out = {};
    for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) { const v = (la && !(k in a)) ? b[k] : (lb && !(k in b)) ? a[k] : item(o[k], a[k], b[k]); if (v) out[k] = v; }
    return out;
  }
  const join = (o, a, b) => ({ weeks: joinMap(o?.weeks || {}, a.weeks, b.weeks, joinWeek, 3), done: joinMap(o?.done || {}, a.done, b.done, (x, p, q) => (!!p === !!x ? q : p), 6) });

  // ---------- encryption: AES-256-GCM, the key comes from the sync password ----------
  const b64 = u => { let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768)); return btoa(s); }, un64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0)), utf = new TextEncoder();
  class Unreadable extends Error {}
  function codec(keys) {
    const made = new Map();
    const key = async salt => { const base = await keys.get(); if (!base) throw new Unreadable('no password'); let e = made.get(salt); if (!e || e.base !== base) { e = { base, k: crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt: un64(salt), iterations: ROUNDS }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']) }; made.set(salt, e); } return e.k; };
    const about = y => utf.encode(`uomega-calendar|1|${y}`); // ties a file to its year, so files cannot be swapped
    return {
      salt: () => b64(crypto.getRandomValues(new Uint8Array(16))),
      async seal(y, obj, salt) { const iv = crypto.getRandomValues(new Uint8Array(12)), d = await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: about(y) }, await key(salt), utf.encode(JSON.stringify(obj))); return JSON.stringify({ app: 'uomega-calendar', v: 1, salt, iv: b64(iv), data: b64(new Uint8Array(d)) }); },
      async open(y, text) { let f, k; try { f = JSON.parse(text); if (f.app !== 'uomega-calendar' || f.v !== 1 || un64(f.salt).length !== 16) throw 0; k = await key(f.salt); return { salt: f.salt, obj: JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: un64(f.iv), additionalData: about(y) }, k, un64(f.data)))) }; } catch (e) { throw new Unreadable(`${y} cannot be read`); } },
    };
  }
  const passKey = word => crypto.subtle.importKey('raw', utf.encode(word.normalize('NFKC')), 'PBKDF2', false, ['deriveKey']); // cannot be read back, not even by this page
  const box = { // where the browser keeps that key
    db: () => new Promise((ok, no) => { const r = indexedDB.open('uomega-sync', 1); r.onupgradeneeded = () => r.result.createObjectStore('k'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); }),
    async run(mode, f) { const d = await this.db(); try { return await new Promise((ok, no) => { const t = d.transaction('k', mode), r = f(t.objectStore('k')); t.oncomplete = () => ok(r.result); t.onerror = () => no(t.error); }); } finally { d.close(); } },
    async get() { return this.now ||= await this.run('readonly', s => s.get('key')); }, async set(k) { this.now = k; await this.run('readwrite', s => s.put(k, 'key')); }, async clear() { this.now = null; await this.run('readwrite', s => s.delete('key')); },
  };

  // ---------- Drive ----------
  class Offline extends Error {}
  function files(call) {
    const go = async (method, path, type, body) => { const r = await call({ method, path, type, body }); if (r.status === 0) throw new Offline('No connection to Google Drive'); if (r.status === 401) throw Object.assign(new Error('Please connect to Google Drive again'), { signedOut: true }); if (r.status === 404 && method !== 'GET') return null; if (r.status < 200 || r.status > 299) throw new Error(`Google Drive answered ${r.status}`); return r.body; };
    return {
      list: async () => JSON.parse(await go('GET', '/drive/v3/files?spaces=appDataFolder&pageSize=1000&orderBy=createdTime&fields=files(id,name,md5Checksum)')).files.flatMap(f => { const m = f.name.match(/^uomega-(\d{4})\.json$/); return m ? [{ id: f.id, year: +m[1], md5: f.md5Checksum }] : []; }),
      get: id => go('GET', `/drive/v3/files/${id}?alt=media`),
      async put(id, y, text) {
        const q = 'fields=id,md5Checksum'; if (id) { const r = await go('PATCH', `/upload/drive/v3/files/${id}?uploadType=media&${q}`, 'application/json', text); if (r) return JSON.parse(r).md5Checksum; } // gone meanwhile: make a new one
        const m = 'uo' + rid(), body = `--${m}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify({ name: `uomega-${y}.json`, parents: ['appDataFolder'] })}\r\n--${m}\r\nContent-Type: application/json\r\n\r\n${text}\r\n--${m}--`;
        return JSON.parse(await go('POST', `/upload/drive/v3/files?uploadType=multipart&${q}`, `multipart/related; boundary=${m}`, body)).md5Checksum;
      },
      del: id => go('DELETE', `/drive/v3/files/${id}`),
    };
  }

  function homeFiles(call) { // the PC's own store, see wifi.mjs
    const go = async x => { const r = await call(x); if (r.status === 0) throw new Offline(r.body || 'Your PC was not found'); if (r.status === 401) throw Object.assign(new Error('Please connect again'), { signedOut: true }); if (r.status !== 200) throw new Error(`Your PC answered ${r.status}`); return r.body; };
    return { list: async () => JSON.parse(await go({ op: 'list' })), get: id => go({ op: 'get', id }), put: (id, year, text) => go({ op: 'put', id, year, text }), del: id => go({ op: 'del', id }) };
  }

  // ---------- one round ----------
  // store: years() fresh(y) backup(y) apply(y, joined) saved() loadSync() saveSync(state)
  function engine({ call, drive = files(call), store, code, held = () => false }) {
    async function round() {
      const st = { years: {}, ...await store.loadSync() }, all = await drive.list(), years = [...new Set([...all.map(f => f.year), ...await store.years()])].sort(), locked = []; let changed = false;
      for (const y of years) {
        const mine = all.filter(f => f.year === y), s = st.years[y] || { bases: [] }, last = s.bases[0], got = [];
        try { for (const f of mine) { if (last && f.md5 && f.md5 === s.md5) { got.push({ ...last, seen: [] }); continue; } const r = await code.open(y, await drive.get(f.id)); st.salt = r.salt; got.push({ ...tidy(r.obj), rev: String(r.obj.rev), seen: Array.isArray(r.obj.seen) ? r.obj.seen.map(String) : [] }); } } catch (e) { if (e instanceof Unreadable) { locked.push(y); continue; } throw e; }
        await store.fresh(y); if (held()) return { later: true }; // the user is in the middle of a drag: next time
        // from here to apply() nothing waits, so nothing typed can fall in between
        const before = tidy(store.peek(y)); let now = before; for (const r of got) now = join(s.bases.find(b => b.rev === r.rev || r.seen.includes(b.rev)), now, r);
        now = copy(now); if (!got.length && !Object.keys(now.weeks).length && !Object.keys(now.done).length) continue;
        if (!same(before, now)) { store.apply(y, now, before); changed = true; } await store.saved(); // the notes must be on disk before the new base is
        let rev = got[0]?.rev, md5 = mine[0]?.md5; const content = v => ({ w: Object.fromEntries(Object.entries(v.weeks).map(([k, w]) => [k, w.blocks])), d: v.done });
        if (got.length !== 1 || !same(content(now), content(got[0]))) {
          rev = rid(); st.salt ||= code.salt(); const seen = [...new Set([...got.flatMap(r => [r.rev, ...r.seen]), ...s.bases.map(b => b.rev)])].slice(0, 200);
          md5 = await drive.put(mine[0]?.id, y, await code.seal(y, { year: y, rev, seen, ...now }, st.salt)); for (const f of mine.slice(1)) await drive.del(f.id); // two devices had each made a file: now joined in one
        }
        if (rev !== last?.rev || md5 !== s.md5 || !same(last && content(last), content(now))) { st.years[y] = { md5, bases: [{ rev, ...now }, ...s.bases.filter(b => b.rev !== rev)].slice(0, KEEP) }; await store.saveSync(st); }
      }
      return { changed, locked };
    }
    return {
      round,
      async check() { const f = (await drive.list())[0]; if (f) await code.open(f.year, await drive.get(f.id)); return !!f; }, // does the password fit what is in Drive?
      async wipe() { for (const f of await drive.list()) await drive.del(f.id); await store.saveSync({}); }, // empties Drive only; the notes here stay
    };
  }

  // ---------- in the app ----------
  const plain = t => String(t).toUpperCase().replace(/[^A-Z0-9]/g, '').replace(/[1I]/g, 'L'), wifiKey = c => passKey('uomega-wifi|' + plain(c)); // the code is 80 random bits, so it needs no password beside it
  function start(store, links, { held, show, refresh }) {
    const S = { way: 'drive', phase: 'off', at: 0, msg: '', locked: [], code: '', seen: 0 }, way = { drive: files(x => links.drive.call(x)), wifi: homeFiles(x => links.wifi.call(x)) }, drive = Object.fromEntries(['list', 'get', 'put', 'del'].map(k => [k, (...a) => way[S.way][k](...a)]));
    const code = codec(box), run = engine({ drive, store, code, held }); let timer = 0, busy = null, again = false, used = null, linking = false, first = 0, lively = 0; // first: the oldest change not sent yet. lively: until when to look often
    const tell = o => { Object.assign(S, o); show(S); };
    async function look() {
      const w = await links.wifi.status(); if (w.connected && w.code && w.code !== used) { await box.set(await wifiKey(w.code)); used = w.code; } // on the PC the code is always at hand
      if (w.connected && await box.get()) { tell({ way: 'wifi', code: w.code || '', seen: w.seen || 0, note: w.error || '' }); return true; }
      S.way = 'drive'; S.code = ''; const l = await links.drive.status(); if (!l.ready) tell({ phase: 'setup' }); else if (!l.connected) tell({ phase: 'off', msg: l.error || '' }); else if (!await box.get()) tell({ phase: 'password' }); else return true; return false;
    }
    function sync() { // one at a time, also across windows
      if (linking) return; clearTimeout(timer); first = 0; if (busy) { again = true; return busy; }
      return busy = (async () => {
        try {
          if (!await look()) return; tell({ phase: 'busy' }); const job = () => run.round(), r = navigator.locks ? await navigator.locks.request('uomega-sync', { ifAvailable: true }, l => l ? job() : { later: true }) : await job();
          if (r.changed) { lively = Date.now() + 120000; refresh(); } if (r.locked?.length) tell({ phase: 'locked', locked: r.locked }); else tell({ phase: 'ok', msg: '', at: r.later ? S.at : Date.now() });
        } catch (e) { tell(e.signedOut ? { phase: 'off', msg: e.message } : { phase: 'error', msg: e.message }); }
        finally { busy = null; const soon = again; again = false; if (!['setup', 'off', 'password'].includes(S.phase)) timer = setTimeout(sync, soon ? 800 : document.hidden ? 300000 : S.phase === 'error' ? 20000 : S.way === 'wifi' || Date.now() < lively ? 5000 : 15000); }
      })();
    }
    const settle = async () => { linking = true; clearTimeout(timer); await busy; clearTimeout(timer); }; // a check that is still running must not undo a new connection
    store.onEdit(() => { if (['ok', 'busy', 'error'].includes(S.phase)) { lively = Date.now() + 120000; if (busy) again = true; else { first ||= Date.now(); clearTimeout(timer); timer = setTimeout(sync, Math.max(0, Math.min(1200, first + 5000 - Date.now()))); } } }); // just after the last change, and every 5 seconds while somebody keeps typing
    addEventListener('uo-wifi', () => { if (S.way === 'wifi') sync(); }); // the phone has just brought something
    addEventListener('online', sync); addEventListener('focus', () => { if (Date.now() - S.at > 15000 && ['ok', 'error'].includes(S.phase)) sync(); });
    document.addEventListener('visibilitychange', () => { if (['ok', 'error'].includes(S.phase)) sync(); });
    return {
      state: S, sync,
      async connect() { await settle(); tell({ way: 'drive', phase: 'waiting', msg: '' }); try { await links.drive.connect(); } catch (e) { return tell({ phase: 'off', msg: e.message }); } finally { linking = false; } await sync(); },
      async password(word) { await box.set(await passKey(word)); tell({ phase: 'busy' }); try { await run.check(); } catch (e) { await box.clear(); return tell({ phase: 'password', msg: e instanceof Unreadable ? 'This is not the password your other device used.' : e.message }); } await sync(); },
      async wifi(typed) { // the PC makes the code, the phone brings it
        await settle(); tell({ way: 'wifi', phase: 'waiting', msg: '' }); try { const r = await links.wifi.connect(typed && plain(typed)); used = null; if (typed) { await box.set(await wifiKey(typed)); try { await run.check(); } catch (e) { await links.wifi.disconnect(); await box.clear(); throw e; } } else used = (await box.set(await wifiKey(r.code)), r.code); }
        catch (e) { return tell({ way: 'wifi', phase: 'off', msg: e.message }); } finally { linking = false; } await sync();
      },
      async renew() { await settle(); tell({ phase: 'busy' }); try { await links.wifi.renew(); } finally { linking = false; } await sync(); },
      async forget() { clearTimeout(timer); await busy; await box.clear(); await sync(); },
      async replace() { clearTimeout(timer); await busy; try { await run.wipe(); } catch (e) { return tell({ phase: 'error', msg: e.message }); } await sync(); },
      async disconnect() { clearTimeout(timer); await busy; await links[S.way].disconnect(); await box.clear(); used = null; await store.saveSync({}); tell({ msg: '', note: '' }); await look(); },
    };
  }
  G.UO_sync = { join, joinBlocks, tidy, codec, passKey, homeFiles, wifiKey, engine, start, Unreadable, same };
})(typeof window !== 'undefined' ? window : globalThis);
