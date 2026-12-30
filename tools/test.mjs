// Engine self-test: node tools/test.mjs
import '../fonts/fonts-data.js'; import '../app/js/engine.js';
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
ok(UO_FONTS.length === 20 && UO_FONTS.every(F => [...'UΩCalendar2027JFMASONDjfmsobgyptuvhiİğş'].every(c => F.glyphs[c]?.[1].length > 20)), '20 fonts with all letters');
ok(new Set(UO_FONTS.map(F => F.glyphs.R[1])).size === 20, 'fonts are all different');
console.log(`${n - bad}/${n} passed`); process.exit(bad ? 1 : 0);
