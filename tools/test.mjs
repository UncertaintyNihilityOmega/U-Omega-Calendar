// Engine self-test: node tools/test.mjs
import fs from 'node:fs'; import '../fonts/fonts-data.js'; import '../app/js/engine.js';
const { UO, UO_FONTS } = globalThis; let bad = 0, n = 0; const ok = (c, m) => { n++; if (!c) { bad++; console.log('FAIL', m); } };
const Y = UO.buildYear(2027), W = Y.weeks;
ok(W.length === 52, '2027 has 52 weeks'); ok(W[0].start === '2027-01-03', 'first Sunday is 3 Jan'); ok(W[0].extras.map(d => d.date).join() === '2027-01-01,2027-01-02', 'extras are 1 and 2 Jan');
ok(W[51].days.length === 6 && W[51].days.at(-1).date === '2027-12-31', 'last week stops on 31 Dec');
for (let y = 1970; y <= 2199; y++) for (const fd of [0, 1]) { // every day exactly once, in order, on the right weekday
  const V = UO.buildYear(y, fd), all = [...V.weeks[0].extras, ...V.weeks.flatMap(w => w.days)], len = (Date.UTC(y + 1, 0, 1) - Date.UTC(y, 0, 1)) / 864e5;
  ok(all.length === len && new Set(all.map(d => d.date)).size === len && all.every((d, i) => !i || d.date > all[i - 1].date), `${y}/${fd} days`);
  ok(V.weeks.every(w => new Date(w.start).getUTCDay() === fd && w.days.length > 0) && V.weeks.slice(0, -1).every(w => w.days.length === 7), `${y}/${fd} weeks`);
  ok(V.weeks.length === 52 || V.weeks.length === 53, `${y}/${fd} count`);
}
// ring centres against the original PDF (index, x, y)
const P = UO.layout(52); [[1, 138.46, 94.96], [4, 111.25, 67.75], [7, 76.65, 53.03], [13, 23.36, 98.6], [20, 76.65, 156.97], [26, 138.46, 115.04], [27, 158.54, 94.96], [33, 223.56, 53.02], [39, 274.04, 105], [51, 158.54, 115.04]].forEach(([i, x, y]) => ok(Math.hypot(P[i].x - x, P[i].y - y) < .6, `ring ${i} is ${Math.hypot(P[i].x - x, P[i].y - y).toFixed(2)} mm off`));
for (const c of [52, 53]) { const q = UO.layout(c); ok(q.every((a, i) => q.every((b, j) => i >= j || Math.hypot(a.x - b.x, a.y - b.y) > 12)), `${c} rings do not touch`); }
// labels: clear of rings and of each other, on the page, for every font and every kind of year
for (const F of UO_FONTS) for (const [y, fd] of [[2027, 0], [2028, 0], [2023, 0], [2032, 1], [2029, 0]]) {
  for (const portrait of [false, true]) { const r = UO.render(y, { font: F, firstDay: fd, portrait }), B = r.labels.map(l => l.box);
  B.forEach((a, i) => { ok(!r.pos.some(p => Math.hypot(Math.max(0, Math.abs(p.x - a[0] - a[2] / 2) - a[2] / 2), Math.max(0, Math.abs(p.y - a[1] - a[3] / 2) - a[3] / 2)) < UO.RING), `${F.name} ${y} ${r.labels[i].name} on a ring`); B.forEach((b, j) => ok(i >= j || a[0] + a[2] < b[0] || b[0] + b[2] < a[0] || a[1] + a[3] < b[1] || b[1] + b[3] < a[1], `${F.name} ${y} labels ${r.labels[i].name}/${r.labels[j].name}`)); });
  ok(!/NaN|undefined/.test(r.svg), `${F.name} ${y} clean svg`);
  ok(B.every(b => b[0] > r.view[0] && b[0] + b[2] < r.view[0] + r.view[2]), `${F.name} ${y} portrait=${portrait} labels on the page`); }
}
// notes: switching the first day never loses, moves or doubles one
for (let y = 1970; y <= 2199; y++) {
  const S = UO.buildYear(y, 0), M = UO.buildYear(y, 1), ks = S.weeks.map(w => UO.noteKey(w, 0)), km = M.weeks.map(w => UO.noteKey(w, 1)), all = [...new Set([...ks, ...km])];
  for (const V of [S, M]) { const a = UO.assignNotes(V, all); ok(a.flat().length === all.length && all.every(k => a.flat().includes(k)), `${y} every note shown once`);
    a.forEach((l, i) => ok(l.length < 3, `${y} week ${i} crowded`)); }
  ok(ks.filter(k => km.includes(k)).length >= 51, `${y} notes stay on their Wednesday`);
}
// colours: a week between two months uses both; the first week is black
const s = UO.render(2027, { font: UO_FONTS[0] }).svg, T = UO.THEMES[0], day = d => s.split(`data-date="${d}"`)[1].split('</g>')[0];
ok(day('2027-01-31').includes(T.odd) && day('2027-02-01').includes(T.even), 'Jan 31 / Feb 1 colours'); ok(['2027-01-01', '2027-01-03', '2027-01-09'].every(d => day(d).includes(`"${T.first}"`)) && ![T.odd, T.even, T.done].includes(T.first), 'first week has its own colour'); ok(!s.includes('data-date="2028'), 'no 2028 day');
{ const off = UO.render(2027, { font: UO_FONTS[1], legend: false }).svg; ok(s.includes('class="arrow"') && !off.includes('class="arrow"') && !off.includes('class="legend"'), 'arrow and descriptions switch off together'); }
// gears: every wheel meets its neighbours tooth in gap while turning, no tooth ever cuts into another, and nothing is closed into a ring that would jam
for (const count of [52, 53]) for (const portrait of [false, true]) {
  const pos = UO.layout(count, portrait), G = UO.train(pos), name = `${count}${portrait ? ' portrait' : ''}`, inside = (g, th, x, y) => { // how deep a point lies inside a wheel, in mm
    const r = Math.hypot(x - g.x, y - g.y); if (r >= UO.tip(g)) return UO.tip(g) - r; const p = 2 * Math.PI / g.z, a = Math.atan2(y - g.y, x - g.x) - g.a - th * g.w, m = Math.abs(((a + p / 2) % p + p) % p - p / 2);
    return Math.max(UO.root(g) - r, Math.min(UO.tip(g) - r, (UO.toothHalf(g, r) - m) * r)); };
  ok(G.length === count && G.every(g => Number.isInteger(g.z) && [g.x, g.y, g.a, g.w].every(Number.isFinite)), `${name} gears`);
  const pairs = []; G.forEach((g, i) => G.forEach((q, j) => { if (i < j && Math.hypot(g.x - q.x, g.y - q.y) < UO.tip(g) + UO.tip(q)) pairs.push([g, q]); }));
  ok(pairs.length === G.length - 1 && pairs.every(([g, q]) => g.by === q || q.by === g), `${name}: ${pairs.length} contacts for ${G.length} wheels`); // one contact fewer than wheels: one open chain, so it can turn
  ok(pairs.every(([g, q]) => g.w * q.w < 0 && Math.abs(g.w * g.z + q.w * q.z) < 1e-9), `${name}: neighbours turn against each other, tooth by tooth`);
  let cut = 0, deep = 9; for (const [g, q] of pairs) { let reach = 0; for (let k = 0; k < 24; k++) { const th = k / 24 * 2 * Math.PI / 24; for (const [A, B] of [[g, q], [q, g]]) for (let i = 0; i < A.z; i++) for (const e of [-1, 1]) for (let r = UO.root(A) + .25; r <= UO.tip(A); r += .1) { const a = A.a + th * A.w + i * 2 * Math.PI / A.z + e * UO.toothHalf(A, r), x = A.x + r * Math.cos(a), y = A.y + r * Math.sin(a); if (Math.hypot(x - B.x, y - B.y) > UO.tip(B)) continue; cut = Math.max(cut, inside(B, th, x, y)); reach = Math.max(reach, UO.tip(B) - Math.hypot(x - B.x, y - B.y)); } } deep = Math.min(deep, reach); }
  ok(cut < .02, `${name}: teeth cut ${cut.toFixed(3)} mm into each other`); ok(deep > .6, `${name}: teeth reach only ${deep.toFixed(2)} mm into the gaps`);
  ok((pos.filter(p => p.side === -1).length + 1) % 2 === 1, `${name}: with week 1 as a gear the left loop would be an odd ring, which cannot turn`);
  const c = pos[0]; ok(G.every(g => Math.hypot(g.x - c.x, g.y - c.y) > UO.tip(g) + 6.75), `${name}: the clock touches no gear`);
}
{ const at = f => new URL('../' + f, import.meta.url), sw = fs.readFileSync(at('app/sw.js'), 'utf8'), backs = UO.THEMES.flatMap(T => T.choices?.find(c => c.of === 'back')?.list || T.back || []), page = fs.readFileSync(at('app/index.html'), 'utf8'); ok(backs.length === 13 && backs.every(b => ['wide', 'tall'].every(k => fs.existsSync(at(`app/soon/${b}-${k}.webp`)) && sw.includes(`'soon/${b}-${k}.webp'`))), 'every background has its small pictures (tools/make-soon.mjs), saved for offline use'); ok([...page.matchAll(/src="(js\/[\w-]+\.js)"/g)].every(m => sw.includes(`'${m[1]}'`)), 'every script of the page is saved for offline use'); }
// The Petal Raft: petals are pushed aside whole and come back; the koi wander alone and flee from a tap
{ globalThis.window ||= globalThis; await import('../app/js/steam.js'); await import('../app/js/cherry-backs.js'); const back = globalThis.UO_backs.find(b => b.id === 'raft'), dt = 1 / 60;
  for (const A of [1.78, .46]) {
    const f = globalThis.UO_steam.flock(back.pieces.make(A), A), at = i => [f.dyn[i * 4], f.dyn[i * 4 + 1]], x = -A * .4, y = -.4, near = r => { let k = 0; for (let i = 0; i < f.n; i++) if (Math.hypot(at(i)[0] - x, at(i)[1] - y) < r) k++; return k; }, far = [...Array(f.n).keys()].filter(i => Math.hypot(f.hx[i] - x, f.hy[i] - y) > f.R * 1.6 && f.dyn[i * 4 + 3] >= 0), before = near(f.R * .95);
    ok(f.n > 1000 && before > 40, `raft ${A}: petals lie there: ${f.n}, ${before}`); for (let i = 0; i < 90; i++) f.step(dt, [x, y, x, y]); ok(near(f.R * .95) === 0 && near(f.R * 1.5) > before, `raft ${A}: the hand has free water, the petals lie around it`); ok(far.every(i => at(i)[0] === f.hx[i] && at(i)[1] === f.hy[i]), `raft ${A}: petals outside the hand do not move`);
    for (let i = 0; i < 60 * 40; i++) f.step(dt, null); ok(near(f.R * .95) > before * .8 && f.dyn.every(Number.isFinite), `raft ${A}: they come back`);
    const k = back.mind(); k.step(dt, A); const way = [0, 0]; let out = 0, close = 9; for (let i = 0; i < 60 * 180; i++) { const old = k.fish.map(q => [q.x, q.y]); k.step(dt, A); k.fish.forEach((q, j) => { way[j] += Math.hypot(q.x - old[j][0], q.y - old[j][1]); if (Math.abs(q.x) > A / 2 + .05 || Math.abs(q.y) > .55) out++; }); } ok(way.every(w => w > 5) && out < 60 * 10, `koi ${A}: swim by themselves, inside the picture: ${way.map(w => w.toFixed(1))}, ${out}`);
    const [p, q] = k.fish, tap = [(p.x + q.x) / 2, (p.y + q.y) / 2], d = () => k.fish.map(z => Math.hypot(z.x - tap[0], z.y - tap[1])), d0 = d(); k.scare(...tap); let top = 0; for (let i = 0; i < 60; i++) { k.step(dt, A); top = Math.max(top, p.v); } ok(d().every((v, i) => v > d0[i] + .15) && top > .4, `koi ${A}: flee from a tap`); for (let i = 0; i < 60 * 12; i++) k.step(dt, A); ok(k.fish.every(z => z.v < .16 && Math.abs(z.x) < A / 2 + .1 && Math.abs(z.y) < .6), `koi ${A}: calm again and back`);
  } }
{ const C = UO.THEMES.flatMap(T => (T.choices || []).map(c => [T, c])); ok(C.map(([T, c]) => T.id + '-' + c.of).join() === 'higanbana-back,mosaic-bloom,cherry-back,cherry-bloom' && new Set(C.map(c => c[1].key)).size === 4 && C.every(([T, c]) => c.list[0] === T[c.of] && UO.chosen(T, c.of, { [c.key]: c.list[2] }) === c.list[2] && UO.chosen(T, c.of, { [c.key]: 'gone' }) === T[c.of] && UO.chosen(T, c.of) === T[c.of]) && UO.chosen(UO.THEMES[0], 'back', { mosaic: 'ball' }) === undefined, 'choices: the first is the usual one, unknown ones fall back');
  for (const theme of [3, 4, 5]) for (const y of [2027, 2028, 2023, 2032]) for (const portrait of [false, true]) { const r = UO.render(y, { font: UO_FONTS[1], theme, portrait }); ok(!/NaN|undefined/.test(r.svg) && r.labels.every(l => r.pos.every(p => Math.hypot(Math.max(0, Math.abs(p.x - l.box[0] - l.box[2] / 2) - l.box[2] / 2), Math.max(0, Math.abs(p.y - l.box[1] - l.box[3] / 2) - l.box[3] / 2)) > 6.4)) && r.labels.every(l => l.box[0] > r.view[0] && l.box[0] + l.box[2] < r.view[0] + r.view[2]), `${UO.THEMES[theme].name} ${y} portrait=${portrait}: month names touch no week`); } }
{ const R = UO.render(2027, { font: UO_FONTS[1], theme: 2, done: { '2027-02-07': 1, '2027-02-08': 1, '2027-02-09': 1, '2027-02-10': 1 } }), T = UO.THEMES[2]; { const weeks = R.blooms.filter(b => !b.step); ok(weeks.length === 52 && !R.gears && !/NaN|undefined/.test(R.svg) && weeks[0].first && weeks.filter(b => b.lit).length === 1 && weeks.every((b, i) => b.x === R.pos[i].x), 'nature knows its flowers'); }
  for (const theme of [2, 3, 4, 5]) for (const portrait of [false, true]) { const at = { font: UO_FONTS[1], theme, portrait }, r = UO.render(2027, at), q = r.blooms.filter(b => b.step), v = r.view; ok(q.map(b => Math.round(b.done * 7) + (b.lit ? '*' : '')).join() === '1,2,3,4*,7*' && q.every(b => b.x - 9 > v[0] && b.x + 9 < v[0] + v[2] && b.y > 170 && b.y < v[1] + v[3]) && !UO.render(2027, { ...at, legend: false }).blooms.some(b => b.step), `the descriptions of theme ${theme} show the flower with 1, 2, 3, 4 and 7 days, and go away with them`); }
  for (const y of [2027, 2028, 2023, 2032]) for (const portrait of [false, true]) { const r = UO.render(y, { font: UO_FONTS[1], theme: 2, portrait }); ok(r.labels.every(l => r.pos.every(p => Math.hypot(Math.max(0, Math.abs(p.x - l.box[0] - l.box[2] / 2) - l.box[2] / 2), Math.max(0, Math.abs(p.y - l.box[1] - l.box[3] / 2) - l.box[3] / 2)) > T.ring + .6)) && r.labels.every(l => l.box[0] > r.view[0] && l.box[0] + l.box[2] < r.view[0] + r.view[2]), `nature ${y} portrait=${portrait}: month names touch no flower`); } }
{ const R = UO.render(2027, { font: UO_FONTS[1], theme: 1, done: { '2027-02-08': 1 } }), svg = R.svg; ok(R.gears.length === 52 && svg.includes('class="gears"') && !UO.render(2027, { font: UO_FONTS[1], theme: 1, gears: false }).svg.includes('class="gears"') && !/NaN|undefined/.test(svg), 'steampunk draws its gears');
  for (const y of [2027, 2028, 2023, 2032]) for (const portrait of [false, true]) { const r = UO.render(y, { font: UO_FONTS[1], theme: 1, portrait }); ok(r.labels.every(l => r.gears.every(g => Math.hypot(Math.max(0, Math.abs(g.x - l.box[0] - l.box[2] / 2) - l.box[2] / 2), Math.max(0, Math.abs(g.y - l.box[1] - l.box[3] / 2) - l.box[3] / 2)) > UO.tip(g))) && r.labels.every(l => l.box[0] > r.view[0] && l.box[0] + l.box[2] < r.view[0] + r.view[2]), `steampunk ${y} portrait=${portrait}: month names touch no gear`); } }
ok(UO_FONTS.length === 20 && UO_FONTS.every(F => [...'UΩCalendar2027JFMASONDjfmsobgyptuvhiİğş'].every(c => F.glyphs[c]?.[1].length > 20)), '20 fonts with all letters');
ok(new Set(UO_FONTS.map(F => F.glyphs.R[1])).size === 20, 'fonts are all different');
console.log(`${n - bad}/${n} passed`); process.exit(bad ? 1 : 0);
