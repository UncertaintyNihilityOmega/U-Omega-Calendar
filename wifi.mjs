// Home Wi-Fi sync for the PC app: the PC keeps a small encrypted store, and the user's phone reads and writes it directly.
//  - Off until the user turns it on. Then a code is made (16 signs, 80 random bits) that is typed once on the phone.
//  - Only someone with the code gets an answer. Every question and answer is encrypted (AES-256-GCM) and tied to a number
//    that is used once, so nothing can be read, changed or played again by others on the same Wi-Fi.
//  - Inside, the notes are encrypted a second time by the page, with the same rules as for Google Drive.
//  - The calendar itself still answers this computer only. This door knows four requests: list, get, put and delete.
import fs from 'node:fs'; import path from 'node:path'; import net from 'node:net'; import dgram from 'node:dgram'; import crypto from 'node:crypto';
const SIGNS = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ', LIMIT = 2e7, ID = /^[a-z0-9]{8,40}$/;
export const cleanCode = t => String(t).toUpperCase().replace(/[^A-Z0-9]/g, '').replace(/[1I]/g, 'L');
const mac = (k, ...p) => { const h = crypto.createHmac('sha256', k); p.forEach(x => h.update(x)); return h.digest(); }, same = (a, b) => a.length === b.length && crypto.timingSafeEqual(a, b);
export const codeKeys = code => { const m = crypto.createHash('sha256').update('uomega-wifi|1|' + cleanCode(code)).digest(); return { seal: mac(m, 'seal'), find: mac(m, 'find') }; };
export function sealFrame(key, about, hello, text) { const iv = crypto.randomBytes(12), c = crypto.createCipheriv('aes-256-gcm', key, iv); c.setAAD(Buffer.concat([Buffer.from(about), hello])); const d = Buffer.concat([iv, c.update(text, 'utf8'), c.final(), c.getAuthTag()]), n = Buffer.alloc(4); n.writeUInt32BE(d.length); return Buffer.concat([n, d]); }
export function openFrame(key, about, hello, d) { const c = crypto.createDecipheriv('aes-256-gcm', key, d.subarray(0, 12), { authTagLength: 16 }); c.setAAD(Buffer.concat([Buffer.from(about), hello])); c.setAuthTag(d.subarray(-16)); return Buffer.concat([c.update(d.subarray(12, -16)), c.final()]).toString('utf8'); }
const near = a => { const p = String(a).replace(/^::ffff:/, '').split('.').map(Number); return p.length === 4 && (p[0] === 10 || p[0] === 127 || (p[0] === 192 && p[1] === 168) || (p[0] === 172 && p[1] > 15 && p[1] < 32) || (p[0] === 169 && p[1] === 254)); }; // home addresses only

export function makeWifi({ dir, port, host = '0.0.0.0', lock, unlock, changed }) {
  const keyFile = path.join(dir, '.sync', 'wifi.key'), store = path.join(dir, '.sync', 'wifi'); let code = null, keys = null, tcp = null, udp = null, error = '', seen = 0, live = 0;
  const md5 = t => crypto.createHash('md5').update(t).digest('hex'), all = () => { try { return fs.readdirSync(store).flatMap(f => { const m = f.match(/^([a-z0-9]{8,40})\.(\d{4})\.json$/); return m ? [{ id: m[1], year: +m[2], file: path.join(store, f) }] : []; }).sort((a, b) => a.id < b.id ? -1 : 1); } catch { return []; } };
  function call(q) { // the whole store: one encrypted file for each year
    const no = { status: 400, body: '' }, f = q?.id === undefined ? null : ID.test(q.id) ? all().find(x => x.id === q.id) : undefined;
    try {
      if (q?.op === 'list') return { status: 200, body: JSON.stringify(all().map(({ id, year, file }) => ({ id, year, md5: md5(fs.readFileSync(file)) }))) };
      if (q?.op === 'get') return f ? { status: 200, body: fs.readFileSync(f.file, 'utf8') } : { status: 404, body: '' };
      if (q?.op === 'del') { if (f) fs.rmSync(f.file, { force: true }); return { status: 200, body: '' }; }
      if (q?.op !== 'put' || f === undefined && q.id !== undefined && !ID.test(q.id) || !/^\d{4}$/.test(q.year) || typeof q.text !== 'string' || q.text.length > LIMIT || (f && f.year !== +q.year)) return no;
      const id = f ? f.id : Date.now().toString(36).padStart(9, '0') + crypto.randomBytes(5).toString('hex'), to = path.join(store, `${id}.${q.year}.json`); fs.mkdirSync(store, { recursive: true }); fs.writeFileSync(to + '.tmp', q.text); fs.renameSync(to + '.tmp', to); return { status: 200, body: md5(q.text) };
    } catch (e) { console.error(e); return { status: 500, body: '' }; }
  }
  function door(s) { // one question and one answer for each connection
    s.on('error', () => {}); if (!near(s.remoteAddress) || live > 15) return s.destroy(); live++; const end = setTimeout(() => s.destroy(), 40000); s.on('close', () => { live--; clearTimeout(end); }); s.setTimeout(10000, () => s.destroy());
    const hello = crypto.randomBytes(16), mine = keys; let parts = [], size = 0, want = 0, done = false; s.write(hello);
    s.on('data', c => {
      if (done) return s.destroy(); parts.push(c); size += c.length; if (!want && size >= 4) { parts = [Buffer.concat(parts)]; want = 4 + parts[0].readUInt32BE(0); if (want > LIMIT * 1.5 || want < 32) return s.destroy(); } if (!want || size < want) return; done = true; if (size > want) return s.destroy();
      let q; try { q = JSON.parse(openFrame(mine.seal, 'uomega-wifi|1|ask|', hello, Buffer.concat(parts).subarray(4))); } catch { return s.destroy(); } // wrong code or changed on the way: no answer
      if (mine !== keys) return s.destroy(); seen = Date.now(); const a = call(q); s.end(sealFrame(mine.seal, 'uomega-wifi|1|answer|', hello, JSON.stringify(a))); if (a.status === 200 && (q.op === 'put' || q.op === 'del')) changed();
    });
  }
  const shut = () => { tcp?.close(); try { udp?.close(); } catch {} tcp = udp = null; };
  function listen() {
    shut(); error = ''; const fail = e => { error = e.code === 'EADDRINUSE' ? 'Another program is using the Wi-Fi door of the calendar' : 'The calendar could not listen on the Wi-Fi'; console.error(e.message); };
    tcp = net.createServer(door).on('error', fail).listen(port, host);
    udp = dgram.createSocket({ type: 'udp4', reuseAddr: true }).on('error', e => { fail(e); try { udp?.close(); } catch {} udp = null; }); // "where is my PC?": answered only when the question proves the code
    const u = udp; u.on('message', (m, from) => { if (!keys || m.length !== 51 || m.toString('latin1', 0, 3) !== 'UO?' || !near(from.address)) return; const n = m.subarray(3, 19); if (!same(m.subarray(19), mac(keys.find, 'ask', n))) return; const p = Buffer.alloc(2); p.writeUInt16BE(port); u.send(Buffer.concat([Buffer.from('UO!'), mac(keys.find, 'here', n, p), p]), from.port, from.address, () => {}); }); u.bind(port, host);
  }
  let refused = false; // the Mac Keychain said no: the code is still there, so it must not be replaced by a new one
  const make = async () => { const c = Array.from(crypto.randomBytes(16), b => SIGNS[b & 31]).join(''), locked = await lock(c); fs.mkdirSync(path.dirname(keyFile), { recursive: true }); fs.writeFileSync(keyFile, locked, { mode: 0o600 }); code = c; keys = codeKeys(c); };
  const load = async () => { refused = false; let t; try { t = fs.readFileSync(keyFile, 'utf8'); } catch { return; } try { code = await unlock(t); keys = codeKeys(code); listen(); } catch (e) { code = null; if (e.keychain) { refused = true; error = e.message; } } }, loaded = load();
  const status = async () => { await loaded; return { ready: true, connected: !!code, code: code || '', error, seen }; };
  return {
    status, async call(q) { await loaded; return code ? call(q) : { status: 401, body: '' }; },
    async connect() { await loaded; if (!code && refused) { await load(); if (refused) throw new Error(error); } if (!code) { fs.rmSync(store, { recursive: true, force: true }); await make(); listen(); } return status(); },
    async renew() { await loaded; if (!code) return status(); fs.rmSync(store, { recursive: true, force: true }); await make(); seen = 0; return status(); }, // phones with the old code are locked out
    async disconnect() { await loaded; shut(); code = keys = null; seen = 0; error = ''; refused = false; fs.rmSync(keyFile, { force: true }); fs.rmSync(store, { recursive: true, force: true }); return {}; },
  };
}
