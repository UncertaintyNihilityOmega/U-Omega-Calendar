// A pretend Google for the tests: sign-in (with the PKCE check), keys that run out, and the few Drive calls the calendar uses.
import http from 'node:http'; import { createHash, randomBytes } from 'node:crypto';
const md5 = t => createHash('md5').update(t).digest('hex');

export function pretendDrive(slow = 0) { // the small part of Google Drive that the calendar uses
  const F = new Map(); let id = 0, down = false; const nap = () => new Promise(r => slow ? setTimeout(r, Math.random() * slow) : setImmediate(r));
  return { F, set down(v) { down = v; }, call: async ({ method, path, body }) => {
    await nap(); if (down) return { status: 0, body: '' }; const u = new URL(path, 'http://x'), fid = u.pathname.match(/files\/([\w-]+)$/)?.[1]; let r;
    if (method === 'GET' && !fid) r = { files: [...F].map(([i, f]) => ({ id: i, name: f.name, md5Checksum: md5(f.text) })) };
    else if (method === 'POST') { const p = body.split(/\r\n--/)[0].split('\r\n\r\n')[1], t = body.split('\r\n\r\n')[2].split('\r\n--')[0], i = 'f' + ++id; F.set(i, { name: JSON.parse(p).name, text: t }); r = { id: i, md5Checksum: md5(t) }; }
    else if (!F.has(fid)) return { status: 404, body: '' };
    else if (method === 'GET') { const t = F.get(fid).text; await nap(); return { status: 200, body: t }; }
    else if (method === 'PATCH') { F.get(fid).text = body; r = { id: fid, md5Checksum: md5(body) }; } else { F.delete(fid); return { status: 204, body: '' }; }
    await nap(); return { status: 200, body: JSON.stringify(r) };
  } };
}

export async function pretendGoogle() {
  const drive = pretendDrive(), codes = new Map(), keys = new Set(), passes = new Set(), log = [], rnd = () => randomBytes(12).toString('hex'), G = { drive, log, keys, passes };
  const srv = http.createServer(async (q, r) => {
    const parts = []; for await (const c of q) parts.push(c); const body = Buffer.concat(parts).toString(), u = new URL(q.url, 'http://x'), P = u.searchParams, send = (c, b, h = {}) => { r.writeHead(c, { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*', 'Access-Control-Allow-Methods': '*', ...h }); r.end(typeof b === 'string' ? b : JSON.stringify(b)); };
    if (q.method === 'OPTIONS') return send(204, ''); log.push(q.method + ' ' + u.pathname);
    if (u.pathname === '/auth') { G.asked = Object.fromEntries(P); const c = rnd(); codes.set(c, G.asked); return send(302, '', { Location: `${P.get('redirect_uri')}?code=${c}&state=${encodeURIComponent(P.get('state'))}` }); }
    if (u.pathname === '/token') { if (G.slow) await new Promise(r => setTimeout(r, G.slow)); const f = new URLSearchParams(body), pass = rnd(); if (f.get('client_secret') !== 'test-secret') return send(401, { error: 'invalid_client' });
      if (f.get('grant_type') === 'refresh_token') { if (!keys.has(f.get('refresh_token'))) return send(400, { error: 'invalid_grant' }); passes.add(pass); return send(200, { access_token: pass, expires_in: 3600 }); }
      const c = codes.get(f.get('code')); codes.delete(f.get('code')); if (!c || createHash('sha256').update(f.get('code_verifier') || '').digest('base64url') !== c.code_challenge || f.get('redirect_uri') !== c.redirect_uri) return send(400, { error: 'invalid_grant' }); const k = rnd(); keys.add(k); passes.add(pass); return send(200, { access_token: pass, refresh_token: k, expires_in: 3600, scope: c.scope }); }
    if (u.pathname === '/revoke') { keys.delete(new URLSearchParams(body).get('token')); return send(200, {}); }
    if (!passes.has((q.headers.authorization || '').slice(7))) return send(401, {}); const a = await drive.call({ method: q.headers['x-http-method-override'] || q.method, path: q.url, body }); send(a.status || 503, a.body);
  });
  await new Promise(r => srv.listen(0, '127.0.0.1', r)); G.url = `http://127.0.0.1:${srv.address().port}`; G.close = () => { srv.closeAllConnections(); srv.close(); }; return G;
}
