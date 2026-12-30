// The phone's side of the home Wi-Fi sync, for the tests. It speaks exactly like Wifi.java does.
import net from 'node:net'; import dgram from 'node:dgram'; import crypto from 'node:crypto'; import { codeKeys, sealFrame, openFrame } from '../wifi.mjs';
const mac = (k, ...p) => { const h = crypto.createHmac('sha256', k); p.forEach(x => h.update(x)); return h.digest(); };
export function find(code, port, ms = 500) { // true only when the PC proves that it has the same code
  const { find: k } = codeKeys(code), n = crypto.randomBytes(16); return new Promise(ok => { const s = dgram.createSocket('udp4'), end = v => { clearTimeout(t); s.close(); ok(v); }, t = setTimeout(() => end(false), ms); s.on('message', m => { if (m.length === 37 && m.toString('latin1', 0, 3) === 'UO!' && crypto.timingSafeEqual(m.subarray(3, 35), mac(k, 'here', n, m.subarray(35)))) end(true); }); s.send(Buffer.concat([Buffer.from('UO?'), n, mac(k, 'ask', n)]), port, '127.0.0.1'); });
}
export function raw(port, make, ms = 1500) { // connects, sends what make(hello) gives, returns { hello, sent, got }
  return new Promise(ok => { const s = net.connect(port, '127.0.0.1'), parts = []; let hello = null, sent = null; const end = () => { clearTimeout(t); s.destroy(); ok({ hello, sent, got: Buffer.concat(parts).subarray(16) }); }, t = setTimeout(end, ms); s.on('error', end); s.on('close', end); s.on('data', c => { parts.push(c); const all = Buffer.concat(parts); if (!hello && all.length >= 16) { hello = all.subarray(0, 16); sent = make(hello); if (sent) s.write(sent); } }); });
}
export async function call(code, port, q) {
  const { seal } = codeKeys(code), r = await raw(port, h => sealFrame(seal, 'uomega-wifi|1|ask|', h, JSON.stringify(q)), 8000); if (r.got.length < 32) return { status: 0, body: 'Your PC was not found' };
  return JSON.parse(openFrame(seal, 'uomega-wifi|1|answer|', r.hello, r.got.subarray(4)));
}
