// UΩ Calendar on this PC: serves the app to this computer only and keeps the notes as files.
//   notes/2027.json    everything written in 2027, all weeks in one file
//   notes/settings.json
// Started by "UΩ Calendar.lnk". It closes itself a minute after the last window is closed.
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url'; import { spawn } from 'node:child_process';
const ROOT = path.dirname(fileURLToPath(import.meta.url)), APP = path.join(ROOT, 'app');
const arg = (k, d) => { const i = process.argv.indexOf(k); return i < 0 ? d : process.argv[i + 1]; };
const PORT = +arg('--port', 47270), DATA = path.resolve(arg('--data', path.join(ROOT, 'notes'))), OPEN = process.argv.includes('--open'), STAY = process.argv.includes('--stay');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.webp': 'image/webp', '.ico': 'image/x-icon', '.ttf': 'font/ttf', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json' };
const HEAD = { 'X-Content-Type-Options': 'nosniff', 'Cache-Control': 'no-cache', 'Content-Security-Policy': "default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'" };

function read(file, empty) { // a missing file is empty; a damaged one is an error, so it can never be overwritten by accident
  let t; try { t = fs.readFileSync(file, 'utf8'); } catch (e) { if (e.code === 'ENOENT') return empty; throw e; }
  return JSON.parse(t);
}
function write(file, data) { fs.mkdirSync(DATA, { recursive: true }); const tmp = file + '.tmp'; fs.writeFileSync(tmp, JSON.stringify(data, null, 1)); fs.renameSync(tmp, file); }
export function applyPatch(year, patch) { // only the weeks and days in the patch change
  if (patch.weeks) for (const [k, w] of Object.entries(patch.weeks)) if (/^\d{4}-\d\d-\d\d$/.test(k)) { if (w && Array.isArray(w.blocks) && w.blocks.length) year.weeks[k] = w; else delete year.weeks[k]; }
  if (patch.done) for (const [k, v] of Object.entries(patch.done)) if (/^\d{4}-\d\d-\d\d$/.test(k)) { if (v) year.done[k] = 1; else delete year.done[k]; }
  return year;
}

const streams = new Set(); let bye = null;
const maybeQuit = () => { clearTimeout(bye); if (!STAY && !streams.size) bye = setTimeout(() => process.exit(0), 60000); };
const server = http.createServer((q, r) => {
  const send = (code, body, type = 'application/json') => { r.writeHead(code, { ...HEAD, 'Content-Type': type + (/text|json|javascript/.test(type) ? '; charset=utf-8' : '') }); r.end(typeof body === 'string' || Buffer.isBuffer(body) ? body : JSON.stringify(body)); };
  const port = server.address().port, hosts = [`127.0.0.1:${port}`, `localhost:${port}`];
  // other websites open in the browser must not be able to read or change the notes
  if (!hosts.includes(q.headers.host) || (q.headers.origin && !hosts.some(h => q.headers.origin === 'http://' + h))) return send(403, { error: 'forbidden' });
  let p; try { p = decodeURIComponent(new URL(q.url, 'http://x').pathname); } catch { return send(400, { error: 'bad address' }); }
  if (p === '/api/ping') return send(200, { app: 'uomega-calendar' });
  if (p === '/api/alive') { r.writeHead(200, { ...HEAD, 'Content-Type': 'text/event-stream' }); r.write(':\n\n'); streams.add(r); clearTimeout(bye); q.on('close', () => { streams.delete(r); maybeQuit(); }); return; }
  const m = p.match(/^\/api\/(settings|notes\/(\d{4}))$/);
  if (m) {
    const file = path.join(DATA, (m[2] || 'settings') + '.json'), empty = m[2] ? { year: +m[2], version: 1, done: {}, weeks: {} } : {};
    const run = f => { try { f(); } catch (e) { console.error(e); send(500, { error: `${path.basename(file)} could not be read or saved` }); } };
    if (q.method === 'GET') return run(() => send(200, read(file, empty)));
    if (q.method !== 'POST' || !/^application\/json/.test(q.headers['content-type'] || '')) return send(405, { error: 'not allowed' });
    const parts = []; let size = 0; q.on('data', c => { size += c.length; if (size > 2e7) q.destroy(); else parts.push(c); });
    q.on('end', () => { let b; try { b = JSON.parse(Buffer.concat(parts)); } catch { return send(400, { error: 'bad data' }); } run(() => { const now = read(file, empty); write(file, m[2] ? applyPatch(now, b) : { ...now, ...b }); send(200, { ok: true }); }); });
    return;
  }
  if (q.method !== 'GET') return send(405, { error: 'not allowed' });
  const file = path.join(APP, p === '/' ? 'index.html' : p); if (!file.startsWith(APP + path.sep)) return send(403, { error: 'forbidden' });
  fs.readFile(file, (e, d) => e ? send(404, 'Not found', 'text/plain') : send(200, d, TYPES[path.extname(file)] || 'application/octet-stream'));
});
function openWindow(port) {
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
server.on('listening', () => { const { port } = server.address(); console.log(`UΩ Calendar on http://127.0.0.1:${port}/`); if (OPEN) openWindow(port); maybeQuit(); });
server.listen(PORT, '127.0.0.1');
