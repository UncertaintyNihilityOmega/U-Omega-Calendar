// Google Drive for the PC app: signs in and passes requests on. The page never sees a key.
//  - Sign-in happens on Google's own page in the normal browser (OAuth for desktop apps, with PKCE).
//  - The only right asked for is "the app's own hidden folder". The user's other files stay out of reach.
//  - The lasting key is kept in notes/.sync/, locked with Windows' own protection for this Windows user.
import fs from 'node:fs'; import path from 'node:path'; import crypto from 'node:crypto'; import { spawn } from 'node:child_process';
const SCOPE = 'https://www.googleapis.com/auth/drive.appdata', b64u = b => b.toString('base64url');

function protect(text, how) { // Windows data protection: only this user on this computer can undo it
  if (process.platform !== 'win32') return Promise.resolve(text);
  const ps = `Add-Type -AssemblyName System.Security;$b=[Convert]::FromBase64String([Console]::In.ReadToEnd());[Console]::Out.Write([Convert]::ToBase64String([Security.Cryptography.ProtectedData]::${how}($b,$null,'CurrentUser')))`;
  return new Promise((ok, no) => { const p = spawn('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', ps], { windowsHide: true, stdio: ['pipe', 'pipe', 'ignore'] }); let out = ''; p.stdout.on('data', d => { out += d; }); p.on('error', no); p.on('close', c => c || !out ? no(new Error('Windows could not protect the key')) : ok(out)); p.stdin.end(text); });
}
export const lock = async t => protect(Buffer.from(t).toString('base64'), 'Protect'), unlock = async t => Buffer.from(await protect(t, 'Unprotect'), 'base64').toString();

export function makeDrive({ dir, port, google, open }) { // google: a pretend Google for the tests
  const G = google ? { auth: google + '/auth', token: google + '/token', revoke: google + '/revoke', api: google } : { auth: 'https://accounts.google.com/o/oauth2/v2/auth', token: 'https://oauth2.googleapis.com/token', revoke: 'https://oauth2.googleapis.com/revoke', api: 'https://www.googleapis.com' };
  const keyFile = path.join(dir, '.sync', 'google.key'); let login = null, ending = false, key, token = null, error = '';
  const client = () => { try { const f = fs.readdirSync(dir).find(n => /^(google-client|client_secret.*)\.json$/.test(n)), c = f && JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')).installed; return c?.client_id && c.client_secret ? c : null; } catch { return null; } };
  const lasting = async () => { if (key === undefined) { let t = null; try { t = fs.readFileSync(keyFile, 'utf8'); } catch {} try { key = t ? await unlock(t) : null; } catch { key = null; error = 'Please connect again'; } } return key; };
  const drop = () => { key = null; token = null; fs.rmSync(keyFile, { force: true }); };
  const ask = async o => { const c = client(); const r = await fetch(G.token, { method: 'POST', body: new URLSearchParams({ client_id: c.client_id, client_secret: c.client_secret, ...o }), signal: AbortSignal.timeout(20000) }), j = await r.json().catch(() => ({})); if (!r.ok) throw Object.assign(new Error('Google refused the sign-in'), { code: j.error }); return j; };
  const keep = j => { token = { value: j.access_token, until: Date.now() + (j.expires_in - 60) * 1000 }; };
  async function access(fresh) {
    if (!fresh && token && token.until > Date.now()) return token.value; const k = await lasting(); if (!k || !client()) return null;
    try { keep(await ask({ grant_type: 'refresh_token', refresh_token: k })); return token.value; } catch (e) { if (e.code === 'invalid_grant') { drop(); error = 'Google ended the connection. Please connect again'; return null; } throw e; }
  }
  return {
    async status() { const waiting = ending || (!!login && login.until > Date.now()), connected = !!await lasting(); return { ready: !!client(), connected, waiting, error }; },
    async connect() {
      const c = client(); if (!c) throw new Error('The Google client file is missing'); const v = b64u(crypto.randomBytes(48)); login = { v, state: b64u(crypto.randomBytes(24)), until: Date.now() + 6e5, back: `http://127.0.0.1:${port()}/oauth` }; error = '';
      const url = G.auth + '?' + new URLSearchParams({ client_id: c.client_id, redirect_uri: login.back, response_type: 'code', scope: SCOPE, state: login.state, code_challenge: b64u(crypto.createHash('sha256').update(v).digest()), code_challenge_method: 'S256', access_type: 'offline', prompt: 'consent' }); open(url);
    },
    async callback(q) { // Google sends the browser back here
      const l = login, given = Buffer.from(q.get('state') || ''), want = Buffer.from(l?.state || ''); if (!l || l.until < Date.now() || given.length !== want.length || !crypto.timingSafeEqual(given, want)) return 'This sign-in is out of date. Please start again in the calendar.'; login = null; ending = true; // still waiting until the key is safely stored
      try { return await this.finish(q, l); } finally { ending = false; }
    },
    async finish(q, l) {
      if (!q.get('code')) { error = 'The sign-in was cancelled'; return 'Nothing was connected. You can close this page.'; }
      try { const j = await ask({ grant_type: 'authorization_code', code: q.get('code'), code_verifier: l.v, redirect_uri: l.back }); if (!String(j.scope).split(' ').includes(SCOPE) || !j.refresh_token) { error = 'The calendar was not allowed to use its folder in Drive'; return error + '. Please connect again and allow it.'; } const locked = await lock(j.refresh_token); fs.mkdirSync(path.dirname(keyFile), { recursive: true }); fs.writeFileSync(keyFile, locked, { mode: 0o600 }); key = j.refresh_token; keep(j); return 'Connected. You can close this page and go back to the calendar.'; } catch (e) { error = e.message; return 'The connection failed. Please try again in the calendar.'; }
    },
    async disconnect() { const k = await lasting(); drop(); error = ''; login = null; if (k) await fetch(G.revoke, { method: 'POST', body: new URLSearchParams({ token: k }), signal: AbortSignal.timeout(8000) }).catch(() => {}); },
    async call({ method, path: p, type, body }) { // Drive's file calls only
      if (!['GET', 'POST', 'PATCH', 'DELETE'].includes(method) || !/^\/(upload\/)?drive\/v3\/files(\/[\w-]+)?(\?[\w=&,();:.%-]*)?$/.test(p || '')) return { status: 400, body: '' };
      try { for (const fresh of [false, true]) { const t = await access(fresh); if (!t) return { status: 401, body: '' }; const r = await fetch(G.api + p, { method, headers: { Authorization: 'Bearer ' + t, ...(type ? { 'Content-Type': type } : {}) }, body: body ?? undefined, redirect: 'error', signal: AbortSignal.timeout(30000) }); if (r.status === 401 && !fresh) continue; return { status: r.status, body: await r.text() }; } } catch { return { status: 0, body: '' }; }
    },
  };
}
