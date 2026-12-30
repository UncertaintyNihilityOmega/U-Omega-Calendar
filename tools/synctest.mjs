// The rules of the sync, with several pretend devices and a pretend Drive: node tools/synctest.mjs
import fs from 'node:fs'; import vm from 'node:vm'; import { pretendDrive } from './pretend-google.mjs';
vm.runInThisContext(fs.readFileSync(new URL('../app/js/sync.js', import.meta.url), 'utf8')); const { join, codec, passKey, engine, Unreadable, same } = globalThis.UO_sync;
let n = 0, bad = 0; const ok = (c, m) => { n++; if (!c) { bad++; if (bad < 15) console.log('FAIL', m); } }, clone = v => JSON.parse(JSON.stringify(v));
const P = (id, html, o = {}) => ({ id, type: 'p', html, depth: 0, ...o }), W = (blocks, updated = '1') => ({ updated, blocks }), Y = (weeks = {}, done = {}) => ({ weeks, done }), K = '2027-03-03', html = y => (y.weeks[K]?.blocks || []).map(b => b.html).join();

const plain = { salt: () => 's', seal: async (y, o) => JSON.stringify(o), open: async (y, t) => { try { return { salt: 's', obj: JSON.parse(t) }; } catch { throw new Unreadable('x'); } } };
function device(drive, code = plain) {
  const d = { years: { 2027: Y() }, state: {}, backups: 0 }; const store = { years: async () => Object.keys(d.years).map(Number), fresh: async y => { d.years[y] ||= Y(); }, peek: y => d.years[y], apply: (y, v, old) => { d.backups++; d.years[y] = v; }, saved: async () => {}, loadSync: async () => clone(d.state), saveSync: async s => { d.state = clone(s); } };
  const e = engine({ call: drive.call, store, code }); d.sync = () => e.round(); d.engine = e; d.y = () => d.years[2027]; return d;
}

{ // ---------- joining two versions ----------
  const base = Y({ [K]: W([P('a', 'one'), P('b', 'two'), P('c', 'three')]) }, { '2027-01-01': 1 }), ed = f => { const v = clone(base); f(v.weeks[K].blocks, v); return v; };
  ok(html(join(base, ed(b => { b[0].html = 'ONE'; }), ed(b => { b[2].html = 'THREE'; }))) === 'ONE,two,THREE', 'different lines: both changes');
  ok(html(join(base, ed(b => b.splice(1, 1)), ed(b => { b[0].html = 'ONE'; }))) === 'ONE,three', 'a deletion and a change elsewhere');
  ok(html(join(base, ed(b => b.splice(1, 1)), ed(b => { b[1].html = 'TWO'; }))) === 'one,TWO,three', 'deleted here, changed there: kept');
  const both = html(join(base, ed(b => { b[1].html = 'left'; }), ed(b => { b[1].html = 'right'; }))); ok(both.includes('left') && both.includes('right'), 'same line on both sides: both kept');
  ok(html(join(base, ed(b => { b[1].html = 'two and'; }), ed(b => { b[1].html = 'two and more'; }))) === 'one,two and more,three', 'typed further: the longer one');
  const tick = join(base, ed(b => { b[1].checked = true; }), ed(b => { b[1].html = 'TWO'; })).weeks[K].blocks; ok(tick.length === 3 && tick[1].checked && tick[1].html === 'TWO', 'ticked here, rewritten there');
  ok(html(join(base, ed(b => b.push(P('d', 'four'))), ed(b => b.unshift(P('z', 'zero'))))) === 'zero,one,two,three,four', 'new lines land in place');
  ok(html(join(base, ed(b => { b[0].html = 'ONE'; }), ed(b => b.reverse()))) === 'three,two,ONE', 'moved there, changed here');
  ok(!join(base, base, ed((b, v) => { delete v.weeks[K]; })).weeks[K], 'a week emptied on one side'); ok(html(join(base, ed(b => { b[0].html = 'ONE'; }), ed((b, v) => { delete v.weeks[K]; }))).includes('ONE'), 'emptied there, changed here: kept');
  const days = join(base, ed((b, v) => { v.done['2027-01-02'] = 1; }), ed((b, v) => { delete v.done['2027-01-01']; })).done; ok(Object.keys(days).join() === '2027-01-02', 'days marked and unmarked');
  { const o = Y({ [K]: W([P('a', 'one'), P('b', 'two')]) }), l = Y({ [K]: W([P('b', 'two')], '2') }), r = Y({ [K]: W([P('a', 'one')], '3') }); ok(!(K in join(o, l, r).weeks) && !(K in join(o, r, l).weeks), 'each side deletes the other line: the week is gone, not empty'); }
  const many = Y(Object.fromEntries([1, 2, 3, 4, 5, 6].map(i => [`2027-0${i}-06`, W([P('x' + i, 'n' + i)])]))); ok(Object.keys(join(many, many, Y()).weeks).length === 6 && Object.keys(join(many, Y(), many).weeks).length === 6, 'everything gone at once is an accident');
}
{ // ---------- accidents ----------
  const D = pretendDrive(), A = device(D), B = device(D); for (let i = 1; i < 7; i++) A.y().weeks[`2027-0${i}-06`] = W([P('n' + i, 'note ' + i)]); await A.sync(); await B.sync(); ok(same(A.y(), B.y()), 'second device gets everything');
  const full = clone(A.y()); D.F.clear(); await A.sync(); await B.sync(); ok(same(A.y(), full) && same(B.y(), full) && D.F.size === 1, 'file deleted in Drive: nothing lost, file made again');
  [...D.F.values()][0].text = '{"broken'; const r = await A.sync(); ok(r.locked.join() === '2027' && same(A.y(), full) && [...D.F.values()][0].text === '{"broken', 'damaged file: notes stay, nothing overwritten'); await A.engine.wipe(); await A.sync(); await B.sync(); ok(same(B.y(), full), 'replaced from a device');
  const e = JSON.parse([...D.F.values()][0].text); [...D.F.values()][0].text = JSON.stringify({ ...e, rev: 'evil', weeks: {}, done: {} }); await A.sync(); await B.sync(); ok(same(A.y(), full) && same(B.y(), full), 'file emptied: notes stay and return');
  A.years[2027] = Y(); await A.sync(); await B.sync(); ok(same(A.y(), full) && same(B.y(), full), 'notes lost on one device come back'); const old = [...D.F.values()][0].text; B.y().weeks['2027-01-06'].blocks[0].html = 'newer'; await B.sync(); await A.sync(); [...D.F.values()][0].text = old; await A.sync(); await B.sync(); ok(A.y().weeks['2027-01-06'].blocks[0].html === 'newer' && same(A.y(), B.y()), 'an older file put back changes nothing');
  D.down = true; B.y().weeks['2027-02-06'].blocks[0].html = 'offline'; await B.sync().then(() => ok(false, 'offline'), () => ok(true)); D.down = false; await B.sync(); await A.sync(); ok(A.y().weeks['2027-02-06'].blocks[0].html === 'offline', 'written without internet, sent later');
  delete A.y().weeks['2027-03-06']; await A.sync(); await B.sync(); await A.sync(); ok(!B.y().weeks['2027-03-06'] && !A.y().weeks['2027-03-06'], 'an ordinary deletion does travel, and stays');
}
{ // ---------- both start at the same moment: each makes a file ----------
  const D = pretendDrive(), A = device(D), B = device(D); A.y().weeks[K] = W([P('a', 'from A')]); B.y().weeks[K] = W([P('b', 'from B')]); await Promise.all([A.sync(), B.sync()]); for (let i = 0; i < 3; i++) { await A.sync(); await B.sync(); } ok(D.F.size === 1 && html(A.y()).includes('from A') && html(A.y()).includes('from B') && same(A.y(), B.y()), 'two first files become one: ' + html(A.y()));
}
// ---------- many devices writing at once, in every order, 400 stories ----------
const notes = v => Object.fromEntries(Object.entries(v.weeks).map(([k, w]) => [k, w.blocks])), rnd = k => Math.floor(Math.random() * k);
for (let story = 0; story < 400; story++) {
  const D = pretendDrive(), dev = Array.from({ length: 2 + rnd(2) }, () => device(D)), words = new Set(), dead = new Set(); let w = 0; const jobs = [];
  for (let s = 0; s < 24; s++) {
    const d = dev[rnd(dev.length)], k = ['2027-03-03', '2027-03-10', '2027-05-05'][rnd(3)], v = d.y().weeks, t = `w${story}_${w++}_`, wk = v[k];
    if (!wk || rnd(3) === 0) { words.add(t); const l = wk ? wk.blocks : []; l.splice(rnd(l.length + 1), 0, P(t, t)); v[k] = W(l, String(s).padStart(3, '0')); }
    else { const b = wk.blocks[rnd(wk.blocks.length)]; if (rnd(4) === 0) { for (const q of words) if (b.html.includes(q)) dead.add(q); wk.blocks = wk.blocks.filter(q => q !== b); if (!wk.blocks.length) delete v[k]; } else { b.html += t; words.add(t); } if (v[k]) v[k].updated = String(s).padStart(3, '0'); }
    if (rnd(2)) jobs.push(dev[rnd(dev.length)]); if (rnd(3) === 0) { const go = [...new Set(jobs.splice(0))]; await Promise.all(go.map(q => q.sync())); } // several devices in the very same moment
  }
  for (let i = 0; i < 6; i++) for (const d of dev) await d.sync();
  const all = JSON.stringify(dev[0].y()); ok(dev.every(d => same(notes(d.y()), notes(dev[0].y()))), `story ${story}: all devices end equal`); for (const q of words) if (!dead.has(q)) ok(all.includes(q), `story ${story}: ${q} was lost`);
}
{ // ---------- encryption ----------
  const keyring = k => ({ get: async () => k }), good = codec(keyring(await passKey('correct horse battery'))), other = codec(keyring(await passKey('correct horse batterz'))), salt = good.salt(), secret = { rev: 'r', weeks: { [K]: W([P('a', 'my secret plan')]) } }, t = await good.seal(2027, secret, salt), fails = async (c, y, x) => c.open(y, x).then(() => false, e => e instanceof Unreadable);
  ok(!/secret|weeks|blocks|2027/.test(t), 'nothing readable in the file'); ok(same((await good.open(2027, t)).obj, secret), 'opens with the password'); ok(await fails(other, 2027, t), 'a wrong password opens nothing'); ok(await fails(good, 2028, t), 'a file cannot pose as another year');
  const f = JSON.parse(t), flip = f.data.slice(0, 20) + (f.data[20] === 'A' ? 'B' : 'A') + f.data.slice(21); ok(await fails(good, 2027, JSON.stringify({ ...f, data: flip })), 'one changed letter is noticed'); ok(await fails(good, 2027, ''), 'an empty file is noticed'); ok(await good.seal(2027, secret, salt) !== t, 'never the same twice');
  const D = pretendDrive(), A = device(D, good), B = device(D, good), C = device(D, other); A.y().weeks[K] = secret.weeks[K]; await A.sync(); await B.sync(); ok(same(A.y(), B.y()) && ![...D.F.values()][0].text.includes('secret'), 'two devices share encrypted notes'); C.y().weeks[K] = W([P('c', 'x')]); const r = await C.sync(); ok(r.locked.length === 1 && html(C.y()) === 'x', 'a device with another password changes nothing'); await A.sync(); ok(html(A.y()) === 'my secret plan', 'and harms nobody');
}
{ // ---------- backup.js: all notes in one file, and back ----------
  vm.runInThisContext(fs.readFileSync(new URL('../app/js/backup.js', import.meta.url), 'utf8')); const { make, read, load, name } = globalThis.UO_backup, store = years => ({ y: years, applied: 0, years: async () => Object.keys(years).map(Number), fresh: async y => { years[y] ||= Y(); }, peek: y => years[y], apply(y, v) { this.applied++; years[y] = v; }, saved: async () => {} }), no = async t => { try { read(t); return ''; } catch (e) { return e.message; } };
  const web = store({ 2027: Y({ [K]: W([P('a', 'one'), P('b', 'two')], '2') }, { '2027-01-01': 1 }), 2028: Y({}, { '2028-02-02': 1 }), 2029: Y() }), f = await make(web); ok(f.weeks === 1 && f.days === 2 && Object.keys(JSON.parse(f.text).years).join() === '2027,2028', 'the file holds every year with something in it');
  const pc = store({}), r = await load(pc, f.text); ok(same(pc.y[2027], web.y[2027]) && same(pc.y[2028], web.y[2028]) && r.weeks === 1 && r.days === 2, 'an empty device gets everything'); const again = await load(pc, f.text); ok(!again.weeks && !again.days && pc.applied === 2, 'the same file again changes nothing');
  const own = store({ 2027: Y({ [K]: W([P('a', 'one'), P('b', 'my newer line'), P('c', 'mine')], '3'), '2027-03-10': W([P('z', 'other week')]) }, { '2027-05-05': 1 }) }); await load(own, f.text); ok(html(own.y[2027]) === 'one,my newer line,two,mine' && own.y[2027].weeks['2027-03-10'] && Object.keys(own.y[2027].done).length === 2, 'joins with the notes that are here, and keeps both lines: ' + html(own.y[2027])); const twice = JSON.stringify(own.y); await load(own, f.text); ok(JSON.stringify(own.y) === twice, 'and never doubles them');
  ok(Object.keys(read(JSON.stringify({ year: 2027, version: 1, ...web.y[2027] }))).join() === '2027', 'a notes file of the PC app works too'); ok(/not a backup/.test(await no('hello')) && /not a backup/.test(await no('{"a":1}')) && /not a backup/.test(await no('null')) && /newer/.test(await no('{"app":"uomega-calendar","backup":2,"years":{}}')) && /empty/.test(await no('{"app":"uomega-calendar","backup":1,"years":{"2027":{},"x":{"done":{"2027-01-01":1}}}}')), 'other files are refused, with a reason'); ok(/^U-Omega-Calendar-notes-2027-01-05\.json$/.test(name(new Date(2027, 0, 5, 1))), 'the name has the date');
}
console.log(`${n - bad}/${n} passed`); process.exitCode = bad ? 1 : 0;
