// UΩ Calendar on this PC: serves the app to this computer only and keeps the notes as files.
//   notes/2027.json    everything written in 2027, all weeks in one file
//   notes/settings.json
//   notes/backup/      a copy from before each time the sync changed something
//   notes/.sync/       what the sync remembers, and the locked keys for Google Drive and home Wi-Fi
// Started by "UΩ Calendar.lnk" (on a Mac by "UΩ Calendar.app"). It closes itself a minute after the last window is closed.
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url'; import { spawn } from 'node:child_process'; import { makeDrive, lock, unlock } from './drive.mjs'; import { makeWifi } from './wifi.mjs';
const ROOT = path.dirname(fileURLToPath(import.meta.url)), APP = path.join(ROOT, 'app');
const arg = (k, d) => { const i = process.argv.indexOf(k); return i < 0 ? d : process.argv[i + 1]; };
const PORT = +arg('--port', 47270), DATA = path.resolve(arg('--data', path.join(ROOT, 'notes'))), OPEN = process.argv.includes('--open'), STAY = process.argv.includes('--stay');
if (process.argv.includes('--background')) { // the Mac app: the server goes on alone, so its icon works again while the calendar runs
  const log = path.join(DATA, '.sync', 'mac.log'); fs.mkdirSync(path.dirname(log), { recursive: true }); const out = fs.openSync(log, 'a');
  const child = spawn(process.execPath, [...process.execArgv, fileURLToPath(import.meta.url), ...process.argv.slice(2).filter(a => a !== '--background')], { detached: true, stdio: ['ignore', out, out, 'ipc'] });
  process.exit(await new Promise(done => { child.on('message', () => done(0)); child.on('error', () => done(1)); child.on('exit', c => done(c === 0 ? 0 : 1)); setTimeout(done, 20000, 0); })); // 1: it could not start
}
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.webp': 'image/webp', '.ico': 'image/x-icon', '.ttf': 'font/ttf', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json' };
const HEAD = { 'X-Content-Type-Options': 'nosniff', 'Cache-Control': 'no-cache', 'Content-Security-Policy': "default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'" };

function read(file, empty) { // a missing file is empty; a damaged one is an error, so it can never be overwritten by accident
  let t; try { t = fs.readFileSync(file, 'utf8'); } catch (e) { if (e.code === 'ENOENT') return empty; throw e; }
  return JSON.parse(t);
}
function write(file, data) { fs.mkdirSync(path.dirname(file), { recursive: true }); const tmp = file + '.tmp'; fs.writeFileSync(tmp, JSON.stringify(data, null, 1)); fs.renameSync(tmp, file); }
export function applyPatch(year, patch) { // only the weeks and days in the patch change
  if (patch.weeks) for (const [k, w] of Object.entries(patch.weeks)) if (/^\d{4}-\d\d-\d\d$/.test(k)) { if (w && Array.isArray(w.blocks) && w.blocks.length) year.weeks[k] = w; else delete year.weeks[k]; }
  if (patch.done) for (const [k, v] of Object.entries(patch.done)) if (/^\d{4}-\d\d-\d\d$/.test(k)) { if (v) year.done[k] = 1; else delete year.done[k]; }
  return year;
}

function backup(y) { // the last 30 copies are kept
  const dir = path.join(DATA, 'backup'), from = path.join(DATA, y + '.json'); if (!fs.existsSync(from)) return; fs.mkdirSync(dir, { recursive: true });
  fs.copyFileSync(from, path.join(dir, `${y} ${new Date().toISOString().replace(/[:T]/g, '-').slice(0, 19)}.json`)); fs.readdirSync(dir).filter(f => /^\d{4} [\d-]+\.json$/.test(f)).sort((a, b) => a.slice(5) < b.slice(5) ? -1 : 1).slice(0, -30).forEach(f => fs.rmSync(path.join(dir, f)));
}
const ICONS = ['week', 'sakura', 'lily'], macApp = `${process.env.HOME}/Applications/UΩ Calendar.app`;
function newIcon(id) { // changes the icons that open the app, where they exist. Only for the real notes, so that tests touch nothing
  if (DATA !== path.join(ROOT, 'notes')) return; const run = (exe, args) => spawn(exe, args, { windowsHide: true, stdio: 'ignore' }).on('error', e => console.error(e.message));
  if (process.platform === 'win32') run('powershell.exe', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', path.join(ROOT, 'tools', 'make-launcher.ps1'), '-Existing', '-Icon', id]); else if (process.platform === 'darwin' && fs.existsSync(macApp + '/Contents/Resources/node.txt')) run('/bin/bash', [path.join(ROOT, 'tools', 'make-launcher.sh'), ROOT, fs.readFileSync(macApp + '/Contents/Resources/node.txt', 'utf8').trim(), id]);
}
const macOpen = args => { const p = spawn('/usr/bin/open', args, { detached: true, stdio: 'ignore' }); p.on('error', e => console.error(e.message)); p.unref(); return p; }; // arguments only, never a shell
const browse = url => { if (process.platform === 'win32') spawn('rundll32', ['url.dll,FileProtocolHandler', url], { detached: true, stdio: 'ignore' }).unref(); else if (process.platform === 'darwin') macOpen([url]); }, GOOGLE = arg('--google', '');
const drive = makeDrive({ dir: DATA, port: () => server.address().port, google: GOOGLE, open: GOOGLE ? url => fetch(url).catch(() => {}) : browse });

const streams = new Set(); let bye = null;
const wifi = makeWifi({ dir: DATA, port: +arg('--wifi-port', 47290), host: arg('--wifi-host', '0.0.0.0'), lock, unlock, changed: () => streams.forEach(r => r.write('event: wifi\ndata: 1\n\n')) }), ways = { drive, wifi };
const maybeQuit = () => { clearTimeout(bye); if (!STAY && !streams.size) bye = setTimeout(() => process.exit(0), 60000); };
const server = http.createServer((q, r) => {
  const send = (code, body, type = 'application/json') => { r.writeHead(code, { ...HEAD, 'Content-Type': type + (/text|json|javascript/.test(type) ? '; charset=utf-8' : '') }); r.end(typeof body === 'string' || Buffer.isBuffer(body) ? body : JSON.stringify(body)); };
  const port = server.address().port, hosts = [`127.0.0.1:${port}`, `localhost:${port}`];
  // other websites open in the browser must not be able to read or change the notes
  if (!hosts.includes(q.headers.host) || (q.headers.origin && !hosts.some(h => q.headers.origin === 'http://' + h))) return send(403, { error: 'forbidden' });
  let p; try { p = decodeURIComponent(new URL(q.url, 'http://x').pathname); } catch { return send(400, { error: 'bad address' }); }
  if (p === '/api/ping') return send(200, { app: 'uomega-calendar' });
  if (p === '/api/alive') { r.writeHead(200, { ...HEAD, 'Content-Type': 'text/event-stream' }); r.write(':\n\n'); streams.add(r); clearTimeout(bye); q.on('close', () => { streams.delete(r); maybeQuit(); }); return; }
  if (p === '/oauth' && q.method === 'GET') return void drive.callback(new URL(q.url, 'http://x').searchParams).then(t => send(200, `<!DOCTYPE html><meta charset="utf-8"><title>UΩ Calendar</title><body style="margin:0;height:100vh;display:grid;place-items:center;background:#050b22;color:#e6eeff;font:20px Segoe UI,sans-serif"><p>${t}</p>`, 'text/html'));
  if (p === '/api/icon' && q.method === 'POST' && /^application\/json/.test(q.headers['content-type'] || '')) { let t = ''; q.on('data', d => { t += d; if (t.length > 200) q.destroy(); }); return void q.on('end', () => { let id; try { id = JSON.parse(t).id; } catch {} if (!ICONS.includes(id)) return send(400, { error: 'unknown icon' }); newIcon(id); send(200, { ok: true }); }); }
  if (p === '/api/years' && q.method === 'GET') return send(200, fs.existsSync(DATA) ? fs.readdirSync(DATA).filter(f => /^\d{4}\.json$/.test(f)).map(f => +f.slice(0, 4)) : []);
  if (p === '/api/drive/status' && q.method === 'GET') return void drive.status().then(s => send(200, s));
  if (p === '/api/wifi/status' && q.method === 'GET') return void wifi.status().then(s => send(200, s));
  const act = p.match(/^\/api\/(?:(drive|wifi)\/(connect|disconnect|call|renew)|backup\/(\d{4}))$/);
  const m = p.match(/^\/api\/(settings|sync|notes\/(\d{4}))$/) || act;
  if (m) {
    const file = path.join(DATA, m[1] === 'sync' ? '.sync/state.json' : (m[2] || 'settings') + '.json'), empty = m[2] && !act ? { year: +m[2], version: 1, done: {}, weeks: {} } : {};
    const run = f => { try { f(); } catch (e) { console.error(e); send(500, { error: `${path.basename(file)} could not be read or saved` }); } };
    if (q.method === 'GET' && !act) return run(() => send(200, read(file, empty)));
    if (q.method !== 'POST' || !/^application\/json/.test(q.headers['content-type'] || '')) return send(405, { error: 'not allowed' });
    const parts = []; let size = 0; q.on('data', c => { size += c.length; if (size > 2e7) q.destroy(); else parts.push(c); });
    q.on('end', () => { let b; try { b = JSON.parse(Buffer.concat(parts)); } catch { return send(400, { error: 'bad data' }); }
      if (act) return act[3] ? run(() => { backup(act[3]); send(200, { ok: true }); }) : void Promise.resolve(ways[act[1]][act[2]]?.(b)).then(x => send(200, x || { ok: true }), e => send(500, { error: e.message }));
      run(() => { if (m[1] === 'sync') write(file, b); else { const now = read(file, empty); write(file, m[2] ? applyPatch(now, b) : { ...now, ...b }); } send(200, { ok: true }); }); });
    return;
  }
  if (q.method !== 'GET') return send(405, { error: 'not allowed' });
  const file = path.join(APP, p === '/' ? 'index.html' : p); if (!file.startsWith(APP + path.sep)) return send(403, { error: 'forbidden' });
  fs.readFile(file, (e, d) => e ? send(404, 'Not found', 'text/plain') : send(200, d, TYPES[path.extname(file)] || 'application/octet-stream'));
});
function macWindow(url) { // a window of its own when a browser that can do it is installed, else the usual browser
  const app = ['Google Chrome', 'Microsoft Edge', 'Brave Browser', 'Chromium'].flatMap(n => [`/Applications/${n}.app`, `${process.env.HOME}/Applications/${n}.app`]).find(f => fs.existsSync(f));
  if (app) macOpen(['-na', app, '--args', `--app=${url}`]).on('exit', failed => { if (failed) macOpen([url]); }); else macOpen([url]); // -n: a running browser gets the arguments too
}
function openWindow(port) {
  if (process.platform === 'darwin') return macWindow(`http://127.0.0.1:${port}/`);
  const url = `http://127.0.0.1:${port}/`, exe = [`${process.env.ProgramFiles}/Google/Chrome/Application/chrome.exe`, `${process.env['ProgramFiles(x86)']}/Microsoft/Edge/Application/msedge.exe`, `${process.env.ProgramFiles}/Microsoft/Edge/Application/msedge.exe`].find(f => fs.existsSync(f));
  if (exe) spawn(exe, [`--app=${url}`, '--start-maximized'], { detached: true, stdio: 'ignore' }).unref(); else spawn('cmd', ['/c', 'start', '', url], { detached: true, stdio: 'ignore' }).unref();
}
let tries = 0;
server.on('error', async e => {
  if (e.code !== 'EADDRINUSE') throw e;
  const port = PORT + tries, ours = await fetch(`http://127.0.0.1:${port}/api/ping`, { signal: AbortSignal.timeout(2000) }).then(r => r.json()).then(j => j.app === 'uomega-calendar').catch(() => false);
  if (ours) { if (OPEN) openWindow(port); setTimeout(() => process.exit(0), 500); return; } // already running: just open a window
  if (++tries > 9) throw e; server.listen(PORT + tries, '127.0.0.1');
});
server.on('listening', () => { const { port } = server.address(); console.log(`UΩ Calendar on http://127.0.0.1:${port}/`); if (OPEN) openWindow(port); maybeQuit(); process.send?.('up', () => process.disconnect()); }); // send: only after --background
server.listen(PORT, '127.0.0.1');
