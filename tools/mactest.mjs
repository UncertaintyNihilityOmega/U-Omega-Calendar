// What can be tested of the Mac version without a Mac: node tools/mactest.mjs
// The shell scripts run in Git Bash with pretend Mac tools; server.mjs, drive.mjs and wifi.mjs run as if on a Mac, with a
// pretend `open` and `security`. Nothing is opened, and only this computer is listened to.
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import net from 'node:net'; import cp from 'node:child_process'; import { EventEmitter } from 'node:events'; import { syncBuiltinESMExports } from 'node:module'; import { fileURLToPath } from 'node:url';
const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url))), tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'uo-mac-')), fwd = p => p.replace(/\\/g, '/'), wait = ms => new Promise(r => setTimeout(r, ms));
let n = 0, bad = 0; const ok = (c, m) => { n++; if (!c) { bad++; console.log('FAIL', m); } };
const put = (file, text, mode) => { fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, text, mode ? { mode } : undefined); }, get = file => { try { return fs.readFileSync(file, 'utf8'); } catch { return ''; } };
const realSpawn = cp.spawn, realPlatform = process.platform;

// ---------- the scripts ----------
const gitBash = () => { if (realPlatform !== 'win32') return 'bash'; const core = cp.execFileSync('git', ['--exec-path']).toString().trim(); return path.resolve(core, '../../../bin/bash.exe'); }, BASH = gitBash();
const SCRIPTS = ['START-HERE.command', 'app/launch.sh', 'tools/mac-common.sh', 'tools/make-launcher.sh'];
const NEW = /declare\s+-[a-zA-Z]*[Agn]|local\s+-[a-zA-Z]*[Agn]|\b(mapfile|readarray|coproc|globstar)\b|\$\{\w+(\[[^\]]*\])?(,,?|\^\^?|@[QEPAa])|&>>|\|&|;;&|;&|wait\s+-n|\[\[\s+-v|%\(.*\)T|\$\{\w+\[-\d|\{\d+\.\.\d+\.\.\d+\}|\$'[^']*\\u/; // things bash 3.2 does not know
const shell = text => { ok(!NEW.test(text), 'no syntax newer than bash 3.2: ' + (text.match(NEW) || [''])[0]); ok(!text.includes('\r'), 'LF line endings'); ok(!/\bsudo\b/.test(text), 'no sudo'); };
for (const s of SCRIPTS) { const t = get(path.join(ROOT, s)); ok(cp.spawnSync(BASH, ['-n', fwd(path.join(ROOT, s))]).status === 0, 'bash -n ' + s); shell(t); if (s !== 'tools/mac-common.sh') ok(t.startsWith('#!/bin/bash\n'), 'first line of ' + s); }

// Each story has its own copy of the folder (spaces and Ω in its name), its own pretend home and log. They run side by side.
const tools = path.join(tmp, 'tools'), nodeDir = path.join(tmp, 'node');
const fake = (dir, name, body) => put(path.join(dir, name), '#!/bin/bash\n' + body + '\n', 0o755), note = name => `printf '%s\\n' "${name} $*" >> "$LOG"\n`;
fake(tools, 'osascript', note('osascript') + `printf '%s\\n' "$ANSWER"`);
fake(tools, 'open', note('open') + `case "$1" in *.app) bash "$1/Contents/MacOS/calendar" ;; esac`);
const QUIET = `sips() { printf '%s' "$4" > "\${@: -1}"; }; iconutil() { [ -z "$NO_ICON" ] && : > "\${@: -1}"; }; xattr() { :; }; export -f sips iconutil xattr; `; // as functions: starting programs is slow in Git Bash
const fakeNode = (dir, version) => fake(dir, 'node', `[ "$1" = --version ] && { echo ${version}; exit 0; }\n` + note('node ' + version) + 'exit ${NO_START:-0}');
fakeNode(nodeDir, 'v20.11.1');
function world(name) {
  const w = { folder: path.join(tmp, name, 'My Ω things', "U-Omega's Calendar (1)"), home: path.join(tmp, name, 'home of Ω') }, log = path.join(tmp, name + '.log');
  for (const f of [...SCRIPTS, 'server.mjs', 'drive.mjs', 'wifi.mjs', 'app/index.html', ...['week', 'sakura', 'lily'].map(i => `app/icons/${i}-512.png`)]) { fs.mkdirSync(path.dirname(path.join(w.folder, f)), { recursive: true }); fs.copyFileSync(path.join(ROOT, f), path.join(w.folder, f)); }
  const app = path.join(w.home, 'Applications', 'UΩ Calendar.app'); w.inApp = f => path.join(app, 'Contents', f);
  w.sh = (script, { dirs = [tools, nodeDir], env = {}, args = [] } = {}) => new Promise(done => { // runs a script like a double-click: only the pretend tools and the basic ones are found
    fs.writeFileSync(log, ''); let out = '';
    const p = cp.spawn(BASH, ['-c', QUIET + 'P=; IFS="|"; for d in $1; do P="$P$(cygpath -u "$d" 2>/dev/null || printf %s "$d"):"; done; unset IFS; PATH="${P}/usr/bin:/bin"; export PATH; shift; exec bash "$@"', 'sh', dirs.map(fwd).join('|'), fwd(script), ...args], { env: { ...process.env, HOME: fwd(w.home), LOG: fwd(log), LANG: 'C.UTF-8', ANSWER: '', NO_ICON: '', NO_START: '', ...env }, timeout: 150000 });
    p.stdout.on('data', d => { out += d; }); p.stderr.on('data', d => { out += d; }); p.on('close', code => done({ code, out, log: get(log) }));
  });
  w.start = o => w.sh(path.join(w.folder, 'START-HERE.command'), o); w.run = o => w.sh(w.inApp('MacOS/calendar'), o);
  return w;
}
const started = l => /^node v20\.11\.1 .*server\.mjs --open --background$/m.test(l);

async function firstDay() {
  const w = world('first'); let r = await w.start();
  ok(r.code === 0, 'START-HERE ends well: ' + r.out); ok(get(w.inApp('Info.plist')).includes('<string>UΩ Calendar</string>') && get(w.inApp('Info.plist')).includes('<key>CFBundleExecutable</key><string>calendar</string>'), 'the app is made'); ok(fs.existsSync(w.inApp('Resources/icon.icns')), 'with its picture');
  ok(get(w.inApp('Resources/folder.txt')).trim().endsWith("My Ω things/U-Omega's Calendar (1)"), 'it knows the folder'); ok(r.log.includes('open ') && started(r.log), 'and the calendar opens through it: ' + r.log); ok(r.out.includes('Done.'), 'the user is told');
  const made = get(w.inApp('MacOS/calendar')); ok(cp.spawnSync(BASH, ['-n', fwd(w.inApp('MacOS/calendar'))]).status === 0 && made.startsWith('#!/bin/bash\n'), 'the script inside the app is sound'); shell(made);
  r = await w.run(); ok(r.code === 0 && started(r.log), 'the icon opens the calendar again: ' + r.out);
  const art = () => get(w.inApp('Resources/icon.iconset/icon_512x512.png')).split('/').pop(), again = icon => w.sh(path.join(ROOT, 'tools', 'make-launcher.sh'), { args: [fwd(w.folder), get(w.inApp('Resources/node.txt')).trim(), icon] }), node = get(w.inApp('Resources/node.txt'));
  ok(art() === 'week-512.png', 'One Week is the usual icon: ' + art()); r = await again('lily'); ok(r.code === 0 && art() === 'lily-512.png' && get(w.inApp('Resources/node.txt')) === node, 'another icon from Settings: ' + art() + r.out);
  put(path.join(w.folder, 'notes', 'settings.json'), '{\n "theme": 1,\n "icon": "sakura"\n}'); r = await w.start(); ok(r.code === 0 && art() === 'sakura-512.png', 'START-HERE keeps the chosen icon: ' + art()); put(path.join(w.folder, 'notes', 'settings.json'), '{"icon":"../../x"}'); r = await w.start(); ok(r.code === 0 && art() === 'week-512.png', 'a strange name is not used');
  r = await w.run({ env: { NO_START: '1' } }); ok(r.code === 1 && r.log.includes('mac.log'), 'a server that cannot start is told');
  const moved = path.join(tmp, 'first', 'moved Ω'); fs.renameSync(w.folder, moved); w.folder = moved;
  r = await w.run(); ok(r.code === 1 && r.log.includes('open START-HERE.command in it again') && !started(r.log), 'a moved folder is explained');
  r = await w.start({ env: { ANSWER: 'button returned:Show me the app' } }); ok(r.code === 0 && r.log.includes('open -R ') && get(w.inApp('Resources/folder.txt')).trim().endsWith('/moved Ω') && started(r.log), 'START-HERE again repairs the app, and Show me the app');
}
async function troubles() {
  const w = world('troubles'); let r = await w.start({ env: { NO_ICON: '1' } }); ok(r.code === 0 && started(r.log) && !fs.existsSync(w.inApp('Resources/icon.icns')), 'no picture, everything else works');
  put(w.inApp('Info.plist'), 'someone else'); r = await w.start(); ok(get(w.inApp('Info.plist')) === 'someone else' && started(r.log) && r.log.includes('its app could not be made'), 'another app is not written over, the calendar still opens');
  fs.rmSync(path.join(w.folder, 'wifi.mjs')); r = await w.start(); ok(r.code === 1 && r.log.includes('unzip the whole folder'), 'a half unzipped folder is explained');
}
async function findingNode() {
  if (['/usr/local/bin/node', '/opt/homebrew/bin/node', '/usr/bin/node', '/bin/node', '/opt/local/bin/node'].some(f => fs.existsSync(f))) return console.log('(a real Node.js is in a usual place: the "no Node.js" tests are left out)');
  const w = world('node'); let r = await w.start({ dirs: [tools] }); ok(r.code === 1 && r.log.includes('needs Node.js') && !/^open /m.test(r.log), 'no Node.js: explained, nothing opened unasked: ' + r.log);
  r = await w.start({ dirs: [tools], env: { ANSWER: 'button returned:Open website' } }); ok(/^open https:\/\/nodejs\.org\/en\/download$/m.test(r.log), 'and its website on request');
  const old = path.join(tmp, 'old'); fakeNode(old, 'v16.20.0'); r = await w.start({ dirs: [tools, old] }); ok(r.code === 1 && r.log.includes('too old') && r.log.includes('18 or newer'), 'an old Node.js is explained');
  for (const v of ['v9.9.0', 'v20.11.1', 'v18.2.0']) fakeNode(path.join(w.home, '.nvm/versions/node', v, 'bin'), v);
  r = await w.start({ dirs: [tools, old] }); ok(r.code === 0 && get(w.inApp('Resources/node.txt')).includes('.nvm/versions/node/v20.11.1/bin/node'), 'the newest of nvm, also past an old one');
  put(w.inApp('Resources/node.txt'), '/gone/node\n'); r = await w.run({ dirs: [tools] }); ok(r.code === 0 && started(r.log), 'Node.js moved: the app finds it again');
}
const stories = Promise.all([firstDay(), troubles(), findingNode()]);

// ---------- server.mjs as on a Mac ----------
const PRELOAD = 'data:text/javascript,' + encodeURIComponent(`
import cp from 'node:child_process'; import fs from 'node:fs'; import { EventEmitter } from 'node:events'; import { syncBuiltinESMExports } from 'node:module';
const say = o => fs.appendFileSync(process.env.UO_LOG, JSON.stringify(o) + '\\n'), real = cp.spawn, exists = fs.existsSync, has = JSON.parse(process.env.UO_HAS);
say({ pid: process.pid }); Object.defineProperty(process, 'platform', { value: process.env.UO_PLATFORM });
cp.spawn = (cmd, args, o) => { if (cmd === process.execPath) return real(cmd, args, o); say({ cmd, args, shell: !!o.shell }); const p = new EventEmitter(); p.unref = () => {}; setImmediate(() => p.emit('exit', process.env.UO_FAIL && args.includes('-na') ? 1 : 0)); return p; };
fs.existsSync = f => /\\.(app|exe)$/.test(f) ? has.includes(String(f)) : exists(f); syncBuiltinESMExports();`);
const freePort = () => new Promise(done => { const s = net.createServer().listen(0, '127.0.0.1', () => { const { port } = s.address(); s.close(() => done(port)); }); });
const running = []; let count = 0;
async function server(args, { platform = 'darwin', has = [], port, data, env = {} } = {}) {
  port ||= await freePort(); data ||= path.join(tmp, 'data ' + ++count); const said = path.join(tmp, `server ${++count}.log`);
  const p = realSpawn(process.execPath, ['--import', PRELOAD, path.join(ROOT, 'server.mjs'), '--port', port, '--data', data, '--wifi-host', '127.0.0.1', ...args], { env: { ...process.env, HOME: '/Users/pretend', UO_LOG: said, UO_PLATFORM: platform, UO_HAS: JSON.stringify(has), UO_FAIL: '', ...env }, stdio: ['ignore', 'pipe', 'pipe'] });
  running.push(p); let out = '', err = ''; p.stderr.on('data', d => { err += d; }); const ended = new Promise(done => p.on('exit', done));
  await Promise.race([ended, new Promise(done => p.stdout.on('data', d => { out += d; if (out.includes('\n')) done(); })), wait(30000)]);
  const lines = () => get(said).trim().split('\n').filter(Boolean).map(l => JSON.parse(l)), wanted = !args.includes('--open') ? 0 : env.UO_FAIL ? 2 : 1;
  for (const t = Date.now(); lines().filter(l => l.cmd).length < wanted && Date.now() - t < 15000;) await wait(40); await wait(80); // a busy computer is slow
  return { p, port, data, ended, url: `http://127.0.0.1:${port}/`, opened: () => lines().filter(l => l.cmd), pids: () => lines().flatMap(l => l.pid || []), err: () => err };
}
const args = o => o.map(x => x.args), ping = port => fetch(`http://127.0.0.1:${port}/api/ping`, { signal: AbortSignal.timeout(8000) }).then(r => r.json()).then(j => j.app === 'uomega-calendar').catch(() => false);
const CHROME = '/Applications/Google Chrome.app', EDGE = '/Users/pretend/Applications/Microsoft Edge.app', same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

let s = await server(['--open', '--stay'], { has: [CHROME] });
ok(same(args(s.opened()), [['-na', CHROME, '--args', `--app=${s.url}`]]) && s.opened()[0].cmd === '/usr/bin/open' && !s.opened()[0].shell, 'Chrome: a window of its own ' + JSON.stringify(s.opened()) + s.err());
const two = await server(['--open'], { has: [CHROME], port: s.port, data: s.data }); ok(await two.ended === 0 && two.opened().length === 1 && await ping(s.port), 'already running: only a window opens');
put(path.join(s.data, 'google-client.json'), JSON.stringify({ installed: { client_id: 'test', client_secret: 'test' } }));
await fetch(s.url + 'api/drive/connect', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' }); const sign = s.opened()[1];
ok(sign?.cmd === '/usr/bin/open' && sign.args.length === 1 && sign.args[0].startsWith('https://accounts.google.com/') && sign.args[0].includes('&state=') && !sign.shell, 'Google sign-in: open, the address as one argument'); s.p.kill();
s = await server(['--open', '--stay']); ok(same(args(s.opened()), [[s.url]]), 'no such browser: the usual one'); s.p.kill();
s = await server(['--open', '--stay'], { has: [EDGE] }); ok(args(s.opened())[0]?.[1] === EDGE, 'a browser only for this user is found'); s.p.kill();
s = await server(['--open', '--stay'], { has: [CHROME], env: { UO_FAIL: '1' } }); ok(same(args(s.opened())[1], [s.url]), 'when the window cannot open: the usual browser'); s.p.kill();

const exe = `${process.env.ProgramFiles}/Google/Chrome/Application/chrome.exe`;
s = await server(['--open', '--stay'], { platform: 'win32', has: [exe] }); ok(s.opened()[0]?.cmd === exe && same(s.opened()[0].args, [`--app=${s.url}`, '--start-maximized']), 'Windows as before'); s.p.kill();
s = await server(['--open', '--stay'], { platform: 'win32' }); ok(s.opened()[0]?.cmd === 'cmd' && same(s.opened()[0].args, ['/c', 'start', '', s.url]), 'Windows without such a browser as before'); s.p.kill();

s = await server(['--open', '--stay', '--background'], { has: [CHROME] }); ok(await s.ended === 0, '--background comes back: ' + s.err()); await wait(100);
ok(await ping(s.port) && get(path.join(s.data, '.sync/mac.log')).includes('UΩ Calendar on') && s.opened().length === 1, 'and the server goes on alone');
for (const pid of s.pids().slice(1)) try { process.kill(pid); } catch {} // the one that went on
s = await server(['--background'], { port: 70000 }); ok(await s.ended === 1, '--background tells when the server cannot start');

await stories; // before child_process is changed below

// ---------- the Keychain ----------
const chain = new Map(), calls = []; let deny = false, forget = false;
cp.spawn = (cmd, argv) => {
  const p = new EventEmitter(); p.stdout = new EventEmitter(); const call = { cmd, argv, input: '' }; calls.push(call);
  p.stdin = { on() {}, end(input) { call.input = input || ''; setImmediate(() => {
    let code = 0, out = ''; const item = a => a[a.indexOf('-s') + 1] + '/' + a[a.indexOf('-a') + 1];
    if (deny) code = 51;
    else if (argv[0] === '-i') { for (const line of call.input.split('\n').filter(Boolean)) { const a = line.split(' '); if (a[0] === 'add-generic-password' && !forget && !chain.has(item(a))) chain.set(item(a), a[a.indexOf('-w') + 1]); } }
    else if (argv[0] === 'find-generic-password') { if (chain.has(item(argv))) out = chain.get(item(argv)) + '\n'; else code = 44; }
    else code = 2;
    if (out) p.stdout.emit('data', out); p.emit('close', code);
  }); } };
  return p;
};
const as = platform => Object.defineProperty(process, 'platform', { value: platform, configurable: true });
as('darwin'); syncBuiltinESMExports();
const { lock, unlock, makeDrive } = await import('../drive.mjs'), { makeWifi } = await import('../wifi.mjs');
const fails = f => f().then(() => null, e => e), adds = () => calls.filter(c => c.input.includes('add-generic-password')).length;
const secret = 'refresh-token Ω 1234567890', [a, b] = await Promise.all([lock(secret), lock(secret)]);
ok(adds() === 1 && chain.size === 1, 'two first uses make one key');
ok(a.startsWith('mac1:') && a !== b && !a.includes(secret) && !Buffer.from(a.slice(5), 'base64').toString('latin1').includes(Buffer.from(secret).toString('base64')), 'locked, never the same twice');
ok(await unlock(a) === secret && await unlock(b) === secret, 'and unlocked again');
const key = [...chain.values()][0], shown = calls.map(c => c.cmd + ' ' + c.argv.join(' ')).join('\n');
ok(/^[0-9a-f]{64}$/.test(key) && !shown.includes(key) && !shown.includes(secret) && !shown.includes(Buffer.from(secret).toString('base64')), 'no secret among the arguments');
ok(calls.every(c => c.cmd === '/usr/bin/security'), 'only the Mac\'s own tool');
const changed = a.slice(0, 20) + (a[20] === 'A' ? 'B' : 'A') + a.slice(21); ok(await fails(() => unlock(changed)), 'a changed file is refused');
let before = calls.length; ok(/connect again/.test((await fails(() => unlock('AQAAANCMnd8')))?.message) && calls.length === before, 'a file locked on Windows: connect again');
chain.clear(); before = adds(); ok(/connect again/.test((await fails(() => unlock(a)))?.message) && adds() === before && !chain.size, 'the key is gone: no new one while reading');
forget = true; ok((await fails(() => lock(secret)))?.keychain, 'a Keychain that keeps nothing: an error, nothing locked'); forget = false;
deny = true; const no = await fails(() => lock(secret)); ok(no?.keychain && /Keychain/.test(no.message), 'the Keychain says no: a clear error'); ok((await fails(() => unlock(a)))?.keychain, 'also when reading'); deny = false;

// home Wi-Fi with the Keychain
const dir = path.join(tmp, 'wifi data'), keyFile = path.join(dir, '.sync', 'wifi.key'), wport = await freePort(), wifi = () => makeWifi({ dir, port: wport, host: '127.0.0.1', lock, unlock, changed() {} });
deny = true; let w = wifi(); ok(/Keychain/.test((await fails(() => w.connect()))?.message) && !fs.existsSync(keyFile), 'no Keychain: no code, and nothing saved'); deny = false;
const { code } = await w.connect(); ok(code.length === 16 && get(keyFile).startsWith('mac1:') && !get(keyFile).includes(code), 'the code is locked on disk'); const kept = get(keyFile); await w.disconnect(); put(keyFile, kept);
deny = true; w = wifi(); ok(/Keychain/.test((await w.status()).error) && !(await w.status()).connected, 'Keychain locked at the start: told'); ok(/Keychain/.test((await fails(() => w.connect()))?.message) && get(keyFile) === kept, 'and the old code is not replaced');
deny = false; ok((await w.connect()).code === code && !(await w.status()).error, 'the same code once the Keychain allows it'); await w.disconnect();
put(keyFile, 'made on Windows'); w = wifi(); ok((await w.connect()).code.length === 16, 'a key from another computer is made again'); await w.disconnect();

// Google Drive with the Keychain
const gdir = path.join(tmp, 'drive data'); put(path.join(gdir, '.sync', 'google.key'), await lock('lasting-key'));
deny = true; const drive = makeDrive({ dir: gdir, port: () => 1, open() {} }); let st = await drive.status(); ok(!st.connected && /Keychain/.test(st.error), 'Drive: told when the Keychain says no'); deny = false; st = await drive.status(); ok(st.connected && !st.error, 'and connected once it allows it');

as('linux'); before = calls.length; ok(await lock('abc') === 'YWJj' && await unlock('YWJj') === 'abc' && calls.length === before, 'Linux as before'); as(realPlatform); cp.spawn = realSpawn; syncBuiltinESMExports();

for (const p of running) p.kill(); await wait(200); try { fs.rmSync(tmp, { recursive: true, force: true }); } catch {}
console.log(`mac: ${n - bad}/${n} passed`); process.exit(bad ? 1 : 0);
