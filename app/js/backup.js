// Backup: all notes in one file that the user keeps, and back again. It also moves notes from the website to the PC or the Android app.
// Loading joins the file with the notes that are here, with the same rules as the sync: nothing is deleted, and a line that differs is kept twice.
(function (G) {
  'use strict';
  const APP = 'uomega-calendar', { tidy, join, same } = G.UO_sync, count = d => Object.keys(d.weeks).length + Object.keys(d.done).length;
  /** -> { text, weeks, days }: every year that holds something */
  async function make(store) {
    await store.saved(); const years = {}; let weeks = 0, days = 0;
    for (const y of (await store.years()).sort()) { await store.fresh(y); const d = tidy(store.peek(y)); if (!count(d)) continue; years[y] = d; weeks += Object.keys(d.weeks).length; days += Object.keys(d.done).length; }
    return { text: JSON.stringify({ app: APP, backup: 1, made: new Date().toISOString(), years }, null, 1), weeks, days };
  }
  /** what a backup file holds, or an error the user can understand */
  function read(text) {
    let f; try { f = JSON.parse(text.replace(/^\uFEFF/, '')); } catch { throw new Error('This file cannot be read. It is not a backup of this calendar, or it is damaged'); }
    const one = f && !f.app && Number.isInteger(f.year) && f.weeks && f.done; // a notes file of the PC app, such as notes/2027.json, is welcome too
    if (!one && (f?.app !== APP || !f.years || typeof f.years !== 'object')) throw new Error('This file is not a backup of this calendar'); if (!one && f.backup !== 1) throw new Error('This backup comes from a newer version of the calendar. Please update first');
    const years = {}; for (const [y, d] of Object.entries(one ? { [f.year]: f } : f.years)) if (/^\d{4}$/.test(y) && +y >= 1970 && +y <= 2199) { const t = tidy(d); if (count(t)) years[y] = t; } if (!Object.keys(years).length) throw new Error('This backup is empty'); return years;
  }
  /** joins the file with the notes here -> { years, weeks, days }: how much was new */
  async function load(store, text) {
    const years = read(text), sum = { years: Object.keys(years), weeks: 0, days: 0 }; await store.saved();
    for (const y of sum.years) {
      await store.fresh(y); const before = tidy(store.peek(y)), now = JSON.parse(JSON.stringify(join(null, before, years[y]))); if (same(before, now)) continue;
      sum.weeks += Object.keys(now.weeks).filter(k => !same(now.weeks[k].blocks, before.weeks[k]?.blocks)).length; sum.days += Object.keys(now.done).length - Object.keys(before.done).length; store.apply(y, now, before); await store.saved();
    }
    return sum;
  }
  G.UO_backup = { make, read, load, name: (now = new Date()) => `U-Omega-Calendar-notes-${new Date(now - now.getTimezoneOffset() * 6e4).toISOString().slice(0, 10)}.json` };
})(typeof window !== 'undefined' ? window : globalThis);
