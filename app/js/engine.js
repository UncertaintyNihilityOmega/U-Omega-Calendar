// UΩ Calendar engine: turns a year into weeks, places them on the infinity chain and draws them as SVG.
// Works in the browser and in Node. Units are millimetres on an A4 landscape page (297 x 210).
(function (G) {
  'use strict';
  const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const DAY = 864e5, W = 297, H = 210, CX = 148.5, CY = 105, PX = 66, PY = 140;
  const iso = t => new Date(t).toISOString().slice(0, 10);
  const parts = t => { const d = new Date(t); return { date: iso(t), month: d.getUTCMonth(), day: d.getUTCDate(), wd: d.getUTCDay() }; };

  // ---------- dates ----------
  // Week 0 starts on the first Sunday (or Monday) of the year. The days before it are its "extras".
  // The last week stops on 31 December.
  function buildYear(year, firstDay = 0) {
    const jan1 = Date.UTC(year, 0, 1), end = Date.UTC(year + 1, 0, 1);
    const lead = (firstDay - new Date(jan1).getUTCDay() + 7) % 7, weeks = [];
    for (let t = jan1 + lead * DAY; t < end; t += 7 * DAY) {
      const days = []; for (let i = 0; i < 7; i++) if (t + i * DAY < end) days.push({ slot: i, ...parts(t + i * DAY) });
      weeks.push({ index: weeks.length, start: iso(t), days, extras: [] });
    }
    for (let i = 0; i < lead; i++) weeks[0].extras.push(parts(jan1 + i * DAY));
    return { year, firstDay, weeks };
  }

  // ---------- notes ----------
  // A week's notes are filed under its Wednesday. A Sunday week and the Monday week beside it share that day,
  // so changing the first day of the week never moves a note. Keys with no week of their own (they can appear at
  // the edges of a year) are shown inside the nearest week, never dropped.
  const noteKey = (w, firstDay) => iso(Date.parse(w.start) + (3 - firstDay) * DAY);
  function assignNotes(Y, keys) { // -> one list of keys per week, its own key first
    const own = Y.weeks.map(w => noteKey(w, Y.firstDay)), out = own.map(k => [k]);
    [...keys].sort().forEach(k => { if (own.includes(k)) return; let b = 0; own.forEach((o, i) => { if (Math.abs(Date.parse(o) - Date.parse(k)) < Math.abs(Date.parse(own[b]) - Date.parse(k))) b = i; }); out[b].push(k); });
    return out;
  }

  // ---------- the infinity chain ----------
  // Two circles joined by 45 degree lines, measured from the original PDF.
  const R = 51.97, D = R * Math.SQRT2, LINE = R, ARC = R * 1.5 * Math.PI, LOOP = 2 * LINE + ARC, GAP0 = 14.2;
  function onLoop(s, side) { // side -1 = left loop, 1 = right loop; both start at the centre going up
    const q = Math.SQRT1_2; let x, y, nx, ny;
    if (s <= LINE) { x = -s * q; y = -s * q; nx = q; ny = -q; }
    else if (s >= LINE + ARC) { const r = LOOP - s; x = -r * q; y = r * q; nx = q; ny = q; }
    else { const a = Math.PI / 4 + (s - LINE) / R; nx = Math.cos(a); ny = -Math.sin(a); x = -D + R * nx; y = R * ny; }
    return { x: CX - side * x, y: CY + y, nx: -side * nx, ny };
  }
  function layout(n, portrait) {
    if (portrait) return layout(n).map((p, i) => ({ x: PX + p.y - CY, y: PY + p.x - CX, nx: i ? p.ny : -1, ny: i ? p.nx : 0, side: p.side }));
    const left = Math.ceil((n - 1) / 2), right = n - 1 - left, out = [{ x: CX, y: CY, nx: 0, ny: -1, side: 0 }];
    [[left, -1], [right, 1]].forEach(([m, side]) => { for (let i = 0; i < m; i++) out.push({ ...onLoop(GAP0 + (LOOP - 2 * GAP0) * i / (m - 1), side), side }); });
    return out;
  }

  // ---------- themes ----------
  const THEMES = [{
    id: 'starry-night', name: 'Starry Night',
    odd: '#3f7bf0', even: '#b4dcff', first: '#d3a4ff', firstHalo: '#2a1157', firstGlow: '#9a5cf0', done: '#ffd75e', doneGlow: '#ffb92e',
    disc: ['#16306e', '#081233'], firstDisc: ['#4a2590', '#150a38'], litDisc: ['#fff0b3', '#e79a1c'],
    letter: { fill: '#fff1c4', odd: '#2450cc', even: '#5ea6f5', title: '#2f63dc' }, letterDark: '#050b22',
    star: { edge: '#4a2a0c', gold: '#e8a52a', light: '#ffe28a', core: '#fffdf2' }, text: '#dfeaff',
  }];

  // ---------- lettering ----------
  function lettering(font, str, cap) { // -> one path per word and the width. Some graphics drivers lose the fill of one very long path
    const k = cap / font.cap; let x = 0, prev = '', d = ''; const words = [], next = () => { if (d) words.push(d); d = ''; };
    for (const c of str) {
      if (c === ' ') { next(); x += font.space; prev = ''; continue; }
      const g = font.glyphs[c]; if (!g) { x += font.space; prev = ''; continue; }
      x += font.kern[prev + c] || 0;
      d += g[1].replace(/([MLQ])([-\d. ]+)/g, (_, op, nums) => op + nums.trim().split(' ').map((v, i) => +((+v + (i % 2 ? 0 : x)) * k).toFixed(3)).join(' '));
      x += g[0]; prev = c;
    }
    next(); return { words, w: x * k };
  }
  // A dark rim, then the coloured border, then the interior: all wrapped around the letter shapes.
  function word(font, str, x, y, cap, anchor, o) {
    const t = lettering(font, str, cap), tx = x - (anchor === 'middle' ? t.w / 2 : anchor === 'end' ? t.w : 0), b = o.border || cap * .13;
    return `<g transform="translate(${f(tx)} ${f(y)})" class="${o.cls || ''}" stroke-linejoin="round">` +
      t.words.map(d => `<path d="${d}" fill="none" stroke="${o.dark}" stroke-width="${f(b * 2 + cap * .12)}" stroke-opacity=".8"/>`).join('') +
      t.words.map(d => `<path d="${d}" fill="${o.fill}" stroke="${o.stroke}" stroke-width="${f(b * 2)}" paint-order="stroke"/>`).join('') + '</g>';
  }

  // ---------- drawing ----------
  const f = n => +n.toFixed(3), rad = d => d * Math.PI / 180;
  const RING = 4.94, RAY0 = 6.25, RAY1 = 8;
  const polar = (x, y, r, deg) => `${f(x + r * Math.sin(rad(deg)))} ${f(y - r * Math.cos(rad(deg)))}`;
  const arc = (x, y, r, a, b) => `M${polar(x, y, r, a)}A${r} ${r} 0 0 1 ${polar(x, y, r, b)}`;

  // Four-pointed star after star-example.jpg: long thin points, concave sides, beads near the tips, bright core.
  function star(x, y, r, T, lit) {
    const sh = (v, w, u, q) => `M0 ${f(-v)}Q${f(q)} ${f(-q)} ${f(w)} 0Q${f(q)} ${f(q)} 0 ${f(u)}Q${f(-q)} ${f(q)} ${f(-w)} 0Q${f(-q)} ${f(-q)} 0 ${f(-v)}Z`;
    const S = T.star, bead = (bx, by, a, b) => `<ellipse cx="${f(bx * r)}" cy="${f(by * r)}" rx="${f(a * r)}" ry="${f(b * r)}"/>`;
    return `<g class="star" transform="translate(${f(x)} ${f(y)})"><circle r="${f(r * (lit ? 1.15 : .8))}" fill="url(#uo-glow)" opacity="${lit ? 1 : .55}"/>` +
      `<path d="${sh(r, r * .76, r * 1.06, r * .15)}" fill="${S.edge}" stroke="${S.edge}" stroke-width="${f(r * .035)}" stroke-linejoin="round"/>` +
      `<g fill="${S.edge}">${bead(0, -.7, .045, .07)}${bead(0, -.84, .032, .05)}${bead(0, .74, .045, .07)}${bead(0, .89, .032, .05)}${bead(.55, 0, .06, .04)}${bead(-.55, 0, .06, .04)}</g>` +
      `<path d="${sh(r * .86, r * .64, r * .91, r * .105)}" fill="${S.gold}"/><path d="${sh(r * .6, r * .45, r * .63, r * .075)}" fill="${S.light}"/>` +
      `<path d="${sh(r * .34, r * .3, r * .36, r * .05)}" fill="${S.core}"/><circle r="${f(r * .1)}" fill="${S.core}"/></g>`;
  }

  const slotShape = (p, slot) => { // slots 0-3 are the ring, 4-6 the rays
    if (slot < 4) return arc(p.x, p.y, RING, 7 + 90 * slot, 83 + 90 * slot);
    const out = Math.atan2(p.nx, -p.ny) * 180 / Math.PI, a = out + (slot - 5) * 34;
    return `M${polar(p.x, p.y, RAY0, a)}L${polar(p.x, p.y, RAY1, a)}`;
  };
  const extraShape = (p, i, n) => { // under the first week, read left to right
    const step = n > 1 ? Math.min(24, 66 / (n - 1)) : 0, a = Math.atan2(p.nx, -p.ny) * 180 / Math.PI + 180 - (i - (n - 1) / 2) * step;
    return `M${polar(p.x, p.y, RAY0, a)}L${polar(p.x, p.y, RAY1 + .5, a)}`;
  };

  function week(w, p, T, done, o = {}) {
    const first = w.index === 0 && !o.legend, isDone = d => !!done[d.date], count = w.days.filter(isDone).length, lit = count >= 4;
    const col = d => isDone(d) ? T.done : first ? T.first : d.month % 2 ? T.even : T.odd; // month 0 = January = odd
    let s = o.legend ? '<g>' : `<g class="week" data-week="${w.index}" data-start="${w.start}"><circle class="touch" cx="${f(p.x)}" cy="${f(p.y)}" r="${first ? 9 : 6.3}" fill="transparent"/>`;
    if (first) s += `<circle cx="${p.x}" cy="${p.y}" r="10.6" fill="url(#uo-moon)"/>`;
    s += `<circle class="hit" cx="${f(p.x)}" cy="${f(p.y)}" r="${RING}" fill="url(#${lit ? 'uo-lit' : first ? 'uo-first' : 'uo-disc'})"/>`;
    const seg = (d, path, cls) => {
      const dn = isDone(d);
      return `<g class="day${cls}" data-date="${d.date}" data-month="${d.month + 1}" fill="none" stroke-linecap="round">` +
        (dn ? `<path d="${path}" stroke="${T.doneGlow}" stroke-width="1.9" stroke-opacity=".28"/>` : first ? `<path d="${path}" stroke="${T.firstHalo}" stroke-width="1.25" stroke-opacity=".9"/>` : '') +
        `<path d="${path}" stroke="${col(d)}" stroke-width="${dn ? .95 : .7}"/></g>`;
    };
    w.days.forEach(d => { s += seg(d, slotShape(p, d.slot), ''); });
    w.extras.forEach((d, i) => { s += seg(d, extraShape(p, i, w.extras.length), ' extra'); });
    if (lit) s += `<circle cx="${f(p.x)}" cy="${f(p.y)}" r="${RING}" fill="none" stroke="${T.done}" stroke-width=".95"/>`;
    return s + star(p.x, p.y, 3.9, T, lit) + '</g>';
  }

  // Month names sit inside the loops, next to the first week that is mostly theirs, pushed in until they touch nothing.
  function monthLabels(Y, pos, font, cap, portrait) {
    const placed = [];
    return MONTHS.map((name, m) => {
      let i = Y.weeks.findIndex(w => w.days.filter(d => d.month === m).length >= 4); if (m === 0) i = 0;
      const p = pos[i], w = lettering(font, name, cap).w + 1.6, h = cap + 1.6, jan = m === 0, inward = jan ? (portrait ? Math.PI : -Math.PI / 2) : Math.atan2(-p.ny, -p.nx);
      let x, y, best = null;
      const hits = () => pos.some((q, k) => { const dx = Math.max(0, Math.abs(q.x - x) - w / 2), dy = Math.max(0, Math.abs(q.y - y) - h / 2); return Math.hypot(dx, dy) < (jan ? RAY1 + .8 : RING + 1.5); }) ||
        placed.some(b => Math.abs(b.x - x) < (b.w + w) / 2 + 2 && Math.abs(b.y - y) < (b.h + h) / 2 + 1.5);
      for (const turn of jan ? [0] : [0, 10, -10, 20, -20, 30, -30, 40, -40, 50, -50]) { // try straight in first, then a little to each side
        const a = inward + rad(turn); let d = RING;
        do { d += .4; x = p.x + Math.cos(a) * d; y = p.y + Math.sin(a) * d; } while (hits() && d < 60);
        const cost = d + Math.abs(turn) * .12; if (d < 60 && (!best || cost < best.cost)) best = { cost, x, y };
      }
      ({ x, y } = best || { x: p.x + Math.cos(inward) * 20, y: p.y + Math.sin(inward) * 20 }); placed.push({ x, y, w, h });
      return { month: m, name, x, y: y + cap / 2, box: [x - w / 2, y - h / 2, w, h], week: i };
    });
  }

  function defs(T) {
    const g = (id, a, b, o1 = 1, o2 = 1, mid) => `<radialGradient id="${id}"><stop offset="0" stop-color="${a}" stop-opacity="${o1}"/>${mid || ''}<stop offset="1" stop-color="${b}" stop-opacity="${o2}"/></radialGradient>`;
    return '<defs>' + g('uo-disc', T.disc[0], T.disc[1], .95, .95) + g('uo-first', T.firstDisc[0], T.firstDisc[1]) + g('uo-lit', T.litDisc[0], T.litDisc[1]) +
      g('uo-glow', '#ffe7a0', '#ffc24a', .85, 0) + g('uo-moon', T.firstGlow, T.firstGlow, .7, 0, `<stop offset=".55" stop-color="${T.firstGlow}" stop-opacity=".42"/>`) + '</defs>';
  }

  function render(year, o = {}) {
    const T = THEMES[o.theme || 0], font = o.font, done = o.done || {}, Y = buildYear(year, o.firstDay || 0), P = !!o.portrait, pos = layout(Y.weeks.length, P), cap = o.cap || 5.6;
    let s = defs(T);
    s += '<g class="links" stroke-width=".7" stroke-linecap="round">';
    Y.weeks.forEach((w, i) => { // each link takes the colour of the month it leaves
      const a = pos[i], ends = [[a, pos[(i + 1) % pos.length]]], mid = i === Math.ceil((pos.length - 1) / 2), c = w.days.at(-1).month % 2 ? T.even : T.odd;
      if (mid) ends.splice(0, 1, [a, pos[0]], [pos[0], pos[i + 1]]); // the chain crosses the centre here
      ends.forEach(([p, q]) => { const dx = q.x - p.x, dy = q.y - p.y, l = Math.hypot(dx, dy), t = 5.95 / l; s += `<path d="M${f(p.x + dx * t)} ${f(p.y + dy * t)}L${f(q.x - dx * t)} ${f(q.y - dy * t)}" stroke="${c}"/>`; });
    });
    s += '</g>';
    Y.weeks.forEach((w, i) => { s += week(w, pos[i], T, done); });
    if (o.legend !== false) { const q = Math.SQRT1_2, x = pos[0].x - 7.9 * q, y = pos[0].y - 7.9 * q; s += `<path class="arrow" transform="translate(${f(x)} ${f(y)}) rotate(-45)" d="M0 -1.5L1.15 .9L0 .35L-1.15 .9Z" fill="${T.done}" stroke="#000" stroke-width=".22" stroke-linejoin="round"/>`; }
    const L = T.letter, labels = monthLabels(Y, pos, font, cap, P);
    if (o.months !== false) labels.forEach(l => { s += word(font, l.name, l.x, l.y, cap, 'middle', { cls: 'month', fill: L.fill, stroke: l.month % 2 ? L.even : L.odd, dark: T.letterDark }); });
    if (o.title !== null) {
      s += word(font, o.title || 'UΩ Calendar', 17, 27, 11.5, 'start', { cls: 'title', fill: L.fill, stroke: L.title, dark: T.letterDark, border: 1 });
      s += word(font, String(year), 280, 27, 11.5, 'end', { cls: 'year', fill: T.done, stroke: L.title, dark: T.letterDark, border: 1 });
    }
    if (o.legend !== false) s += legend(T, font, P);
    return { svg: s, year: Y, pos, labels, view: P ? [0, 0, 132, o.legend === false ? 280 : 312] : o.title !== null ? [0, 0, W, H] : o.legend === false ? [6, 40, 285, 130] : [6, 27, 285, 172] };
  }

  function legend(T, font, portrait) {
    let s = '<g class="legend">'; const o = { fill: T.text, stroke: T.letterDark, dark: T.letterDark, border: .2 };
    ['Day 1', 'Day 2', 'Day 3', 'Day 4', 'Days 5, 6, 7'].forEach((name, k) => {
      const p = { x: (portrait ? 20 : 25) + (portrait ? 23 : 22) * k, y: portrait ? 283 : 182, nx: 0, ny: -1 }, n = k < 4 ? k + 1 : 7, days = [], done = {};
      for (let i = 0; i < 7; i++) { days.push({ slot: i, date: 'x' + i, month: 1 }); if (i < n) done['x' + i] = 1; }
      s += week({ index: k, start: '', days, extras: [] }, p, T, done, { legend: true }) + word(font, name, p.x, p.y + 11.6, 2.7, 'middle', o);
    });
    if (portrait) {
      [['Four days in a week close the ring and light its star.', T.done], ['Days five, six and seven add the rays.', T.text], ['A half-done week stays half done.', T.text]].forEach(([t, c], i) => { s += word(font, t, PX, 301.5 + i * 4.6, 2.5, 'middle', { ...o, fill: c }); });
      return s + '</g>';
    }
    const line = (t, y, cap, fill) => word(font, t, 132, y, cap, 'start', { ...o, fill });
    s += line('Four days in a week close the ring and light its star.', 180.6, 3.5, T.done);
    s += line('Days five, six and seven add the rays.', 186.8, 3.1, T.text);
    s += line('A half-done week stays half done. Carry on from the next star.', 192.6, 3.1, T.text);
    return s + '</g>';
  }

  const FIRST = 2027, yearNow = () => Math.max(FIRST, new Date().getFullYear()); // the calendar begins in 2027
  G.UO = { FIRST, yearNow, noteKey, assignNotes, MONTHS, THEMES, W, H, RING, buildYear, layout, render, lettering, word };
})(typeof window !== 'undefined' ? window : globalThis);
