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

  // ---------- gears ----------
  // For themes whose weeks are gears. Real involute teeth (20 degrees), all of one size, so every wheel fits its neighbours.
  // Week 1 touches both ends of both loops. As a gear it would close the left loop into a ring of 27 wheels, and a ring with an odd number
  // of gears cannot turn. So week 1 is a clock, and a small extra wheel beside it carries the motion from one loop to the other.
  const COS20 = Math.cos(Math.PI / 9), invol = c => Math.tan(Math.acos(c)) - Math.acos(c), SLACK = .03, TEETH = 24, SMALL = 16;
  const toothHalf = (g, r) => Math.PI / (2 * g.z) + invol(COS20) - invol(Math.min(1, g.r * COS20 / r)) - SLACK / r; // half the angle of a tooth at radius r
  const tip = g => g.r + 1.9 * g.r / g.z, root = g => g.r - 2.4 * g.r / g.z;
  function train(pos) { // -> every wheel with its teeth z, pitch radius r, start angle a and speed w (week 2 turns with speed 1)
    const n = pos.length, first = pos.findIndex(p => p.side === 1), half = m => (LOOP - 2 * GAP0) / (m - 1) / 2, unit = half(first - 1) / TEETH, zr = Math.round(half(n - first) / unit);
    const out = pos.map((p, i) => i ? { week: i, x: p.x, y: p.y, z: i < first ? TEETH : zr, r: (i < first ? TEETH : zr) * unit } : null), small = { week: -1, z: SMALL, r: SMALL * unit };
    const A = out[1], B = out[first], d = Math.hypot(B.x - A.x, B.y - A.y), a = A.r + small.r, b = B.r + small.r, u = (a * a - b * b + d * d) / (2 * d), h = Math.sqrt(a * a - u * u);
    small.x = A.x + (B.x - A.x) * u / d + pos[0].nx * h; small.y = A.y + (B.y - A.y) * u / d + pos[0].ny * h;
    const join = (g, q) => { const t = Math.atan2(q.y - g.y, q.x - g.x); q.a = t + Math.PI - (Math.PI - g.z * (t - g.a)) / q.z; q.w = -g.w * g.z / q.z; q.by = g; }; // a tooth of one meets a gap of the other
    A.a = 0; A.w = 1; for (let i = 2; i < first; i++) join(out[i - 1], out[i]); join(A, small); join(small, B); for (let i = first + 1; i < n; i++) join(out[i - 1], out[i]);
    return [...out.slice(1), small];
  }
  function gearPath(g) { // outline and holes, around 0 0, a tooth at angle 0
    const q = (r, a) => `${f(r * Math.cos(a))} ${f(r * Math.sin(a))}`, R0 = root(g), R1 = tip(g), rs = [0, .25, .5, .75, 1].map(k => R0 + (R1 - R0) * k); let d = '';
    for (let i = 0; i < g.z; i++) { const c = 2 * Math.PI * i / g.z; rs.forEach((r, k) => { d += `${d ? 'L' : 'M'}${q(r, c - toothHalf(g, r))}`; }); [...rs].reverse().forEach(r => { d += 'L' + q(r, c + toothHalf(g, r)); }); }
    d += 'Z'; const k = g.r / 6.41; for (let i = 0; i < 4; i++) { const c = Math.PI / 4 + i * Math.PI / 2, x = 2.75 * k * Math.cos(c), y = 2.75 * k * Math.sin(c), r = f(1.25 * k); d += `M${f(x - r)} ${f(y)}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`; }
    return d;
  }
  const gearUse = (g, metal) => `<path d="${gearPath(g)}" transform="translate(${f(g.x)} ${f(g.y)}) rotate(${f((g.a % (2 * Math.PI / g.z)) * 180 / Math.PI)})" fill="url(#uo-metal${metal})" fill-rule="evenodd" stroke="#1a0f06" stroke-width=".14"/>`;

  // ---------- themes ----------
  // bar: the colour around the page. back: which background of UO_backs (none = the starry sky). gears or bloom: what the weeks are. tail: what follows the pointer.
  // choices: what the user can choose in Settings while this theme is on: a background, a week shape or both, each saved under its key; the first is the usual one.
  // ring: how far days 1 to 4 stand from the middle (4.94 if missing). ray: where the marks of days 5 to 7 begin and end. today: the circle around this week. clear: how far month names stay from a week.
  const THEMES = [{
    id: 'starry-night', name: 'Starry Night', bar: '#050b22', tail: 'star', ray: [6.25, 8], today: [10, 9], clear: 6.44, starSize: 3.9,
    odd: '#3f7bf0', even: '#b4dcff', first: '#d3a4ff', firstHalo: '#2a1157', firstGlow: '#9a5cf0', done: '#ffd75e', doneGlow: '#ffb92e',
    disc: ['#16306e', '#081233'], firstDisc: ['#4a2590', '#150a38'], litDisc: ['#fff0b3', '#e79a1c'],
    letter: { fill: '#fff1c4', odd: '#2450cc', even: '#5ea6f5', title: '#2f63dc' }, letterDark: '#050b22',
    star: { edge: '#4a2a0c', gold: '#e8a52a', light: '#ffe28a', core: '#fffdf2' }, text: '#dfeaff',
  }, {
    id: 'steampunk', name: 'Steampunk', bar: '#120a05', tail: 'gear', back: 'pinhole', gears: true, ray: [7.7, 8.9], today: [9.9, 9.7], clear: 8, starSize: 3.2,
    odd: '#2ba79c', even: '#b4f2de', first: '#ff9a78', firstHalo: '#1c0904', firstGlow: '#ff8a45', done: '#ffd657', doneGlow: '#ff9d2e', halo: '#140b05',
    disc: ['#2a1a0d', '#120a05'], discA: .28, litA: .5, firstDisc: ['#44545f', '#1a2329'], litDisc: ['#fff0b8', '#d97f1a'],
    letter: { fill: '#ffe9bd', odd: '#8c4f20', even: '#cf9450', title: '#a8652a' }, letterDark: '#140a04', metal: [['#c9a060', '#7a5527', '#3b2611'], ['#f0d08c', '#a87c3c', '#57391a'], ['#e0956a', '#9a5230', '#4a2212']],
    star: { edge: '#2b1607', gold: '#c98a35', light: '#f3cf86', core: '#fffbe9' }, text: '#f7e8cd',
  }, {
    id: 'nature', name: 'Nature', bar: '#0b2c1e', tail: 'petal', veil: 'rgba(6,36,23,.06)', back: 'leaves', bloom: 'lotus', ring: 6.05, ray: [7.25, 8.6], today: [9.7, 9.6], clear: 8.8, starSize: 2.1,
    odd: '#1f8f5c', even: '#a9ecb9', first: '#d9b0ff', firstHalo: '#2a1157', firstGlow: '#9a5cf0', done: '#ffdc3e', doneGlow: '#ff9f1c', halo: '#07301f',
    disc: ['#1a5437', '#0c3021'], firstDisc: ['#4a2590', '#150a38'], litDisc: ['#fff0b3', '#e79a1c'],
    letter: { fill: '#fffbe6', odd: '#14613f', even: '#3f9a68', title: '#1a6a46' }, letterDark: '#062417',
    star: { edge: '#5a2a08', gold: '#f0a524', light: '#fff0a8', core: '#ffffff' }, text: '#fffbe6',
  }, {
    id: 'higanbana', name: 'Higanbana', bar: '#08040a', tail: 'lily', veil: 'rgba(0,0,0,.12)', back: 'below', bloom: 'lily', ring: 3.05, ray: [7.7, 8.9], today: [9.9, 9.7], clear: 8.6, starSize: 1.75,
    choices: [{ of: 'back', key: 'higanbana', label: 'Background', list: ['below', 'thread', 'torn', 'plates', 'shore'] }],
    odd: '#ff8d80', even: '#ffe0d2', first: '#d9b8ff', firstHalo: '#160824', firstGlow: '#9a5cf0', done: '#ffd75e', doneGlow: '#ffb92e', halo: '#0c0206',
    disc: ['#2a0a12', '#120408'], firstDisc: ['#3a2050', '#150a28'], litDisc: ['#fff0b3', '#e79a1c'],
    letter: { fill: '#fff0e8', odd: '#8a1420', even: '#cf4a36', title: '#a51c28' }, letterDark: '#080104',
    star: { edge: '#2b0a07', gold: '#e8a52a', light: '#ffe28a', core: '#fffdf2' }, text: '#ffe9e0',
  }, {
    id: 'mosaic', name: 'Mosaic', bar: '#04080f', tail: 'shard', veil: 'rgba(0,0,0,.12)', back: 'mosaic', bloom: 'crown', ring: 6.05, ray: [7.25, 8.6], today: [9.7, 9.6], clear: 8, starSize: 1.9,
    choices: [{ of: 'bloom', key: 'mosaic', label: 'Crystals', list: ['crown', 'opal-tiles', 'ball', 'hyper'] }],
    odd: '#5fb4e6', even: '#dcf6ff', first: '#ff9ee6', firstHalo: '#1c0622', firstGlow: '#e05cd0', done: '#ffd75e', doneGlow: '#ffb02e', halo: '#050912',
    disc: ['#0c2a3c', '#040a14'], firstDisc: ['#3a2050', '#150a28'], litDisc: ['#fff0b3', '#e79a1c'],
    letter: { fill: '#fff6df', odd: '#14607e', even: '#2fa9bd', title: '#1d7f9c' }, letterDark: '#03070f',
    star: { edge: '#1c1206', gold: '#e8a52a', light: '#ffe28a', core: '#fffdf2' }, text: '#e6f6ff',
  }, {
    id: 'cherry', name: 'Cherry', bar: '#3a0f20', tail: 'sakura', veil: 'rgba(70,10,30,.05)', back: 'rain', bloom: 'yae', ring: 6.05, ray: [7.25, 8.6], today: [9.7, 9.6], clear: 8.8, starSize: 1.9,
    choices: [{ of: 'back', key: 'cherry', label: 'Background', list: ['rain', 'brush', 'peace', 'raft', 'night'] }, { of: 'bloom', key: 'blossom', label: 'Flowers', list: ['yae', 'somei', 'coral', 'moonlit'] }],
    odd: '#e0446e', even: '#ffd3dc', first: '#d9b0ff', firstHalo: '#2a1157', firstGlow: '#9a5cf0', done: '#ffdc3e', doneGlow: '#ff9f1c', halo: '#4a0f26',
    disc: ['#7a2340', '#3a0f20'], firstDisc: ['#4a2590', '#150a38'], litDisc: ['#fff0b3', '#e79a1c'],
    letter: { fill: '#fffaf4', odd: '#a82450', even: '#d9527c', title: '#a82450' }, letterDark: '#3a0a1c',
    star: { edge: '#5a2a08', gold: '#f0a524', light: '#fff0a8', core: '#ffffff' }, text: '#fff6f2',
  }];
  /** which background ('back') or week shape ('bloom') a theme shows: the user's choice from its list, or its usual one */
  const chosen = (T, of, S = {}) => { const c = T.choices?.find(c => c.of === of); return c?.list.includes(S[c.key]) ? S[c.key] : T[of]; };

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
  const RING = 4.94;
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

  // The first week of a gear theme: a clock with a brass rim. The hands stand at 12; the app turns them.
  function dial(p, T, font) {
    const [a, b, c] = T.metal[1], x = f(p.x), y = f(p.y), ring = (r, w, col) => `<circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="${col}" stroke-width="${w}"/>`; let s = `<circle cx="${x}" cy="${y}" r="6.75" fill="url(#uo-metal1)" stroke="#1a0f06" stroke-width=".14"/><circle cx="${x}" cy="${y}" r="6.3" fill="#26333b"/>` + ring(6.3, .16, c) + ring(5.55, .1, a);
    ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'].forEach((t, i) => { if (font) s += `<g transform="translate(${x} ${y}) rotate(${i * 30}) translate(0 -5.68)">${lettering(font, t, .5).words.map(d => `<path transform="translate(${f(-lettering(font, t, .5).w / 2)} 0)" d="${d}" fill="${a}" stroke="${a}" stroke-width=".05"/>`).join('')}</g>`; });
    return s;
  }
  const hands = p => { const one = (cls, l, w) => `<path class="hand ${cls}" d="M${-w} .8L${f(-w * .6)} ${-l * .62}Q${f(-w * 2)} ${-l * .74} 0 ${-l}Q${f(w * 2)} ${-l * .74} ${f(w * .6)} ${-l * .62}L${w} .8Z" fill="#fff3d0" stroke="#1c0904" stroke-width=".2" stroke-linejoin="round"/>`; return `<g class="hands" transform="translate(${f(p.x)} ${f(p.y)})">${one('hour', 3, .2)}${one('minute', 4.3, .15)}<circle r=".42" fill="#fff3d0" stroke="#1c0904" stroke-width=".2"/></g>`; };

  const slotShape = (p, slot, [r0, r1], ring = RING) => { // slots 0-3 are the ring, 4-6 the rays
    if (slot < 4) { const g = 34.6 / ring; return arc(p.x, p.y, ring, g + 90 * slot, 90 - g + 90 * slot); }
    const out = Math.atan2(p.nx, -p.ny) * 180 / Math.PI, a = out + (slot - 5) * 34;
    return `M${polar(p.x, p.y, r0, a)}L${polar(p.x, p.y, r1, a)}`;
  };
  const extraShape = (p, i, n, [r0, r1]) => { // under the first week, read left to right
    const step = n > 1 ? Math.min(24, 66 / (n - 1)) : 0, a = Math.atan2(p.nx, -p.ny) * 180 / Math.PI + 180 - (i - (n - 1) / 2) * step;
    return `M${polar(p.x, p.y, r0, a)}L${polar(p.x, p.y, r1 + .5, a)}`;
  };

  function week(w, p, T, done, o = {}) {
    const first = w.index === 0 && !o.legend, isDone = d => !!done[d.date], count = w.days.filter(isDone).length, lit = count >= 4, ring = T.ring || RING;
    const col = d => isDone(d) ? T.done : first ? T.first : d.month % 2 ? T.even : T.odd; // month 0 = January = odd
    let s = o.legend ? '<g>' : `<g class="week" data-week="${w.index}" data-start="${w.start}"><circle class="touch" cx="${f(p.x)}" cy="${f(p.y)}" r="${first ? 9 : 6.3}" fill="transparent"/>`;
    if (first && !T.bloom) s += `<circle cx="${p.x}" cy="${p.y}" r="10.6" fill="url(#uo-moon)"/>`;
    if (first && T.gears) s += dial(p, T, o.font);
    else if (T.gears || T.bloom) s += `<circle cx="${f(p.x)}" cy="${f(p.y)}" r="${ring}" fill="none" stroke="${T.halo}" stroke-width="${T.bloom ? 1 : 1.2}" stroke-opacity="${T.bloom ? .6 : .8}"/>`;
    s += `<circle class="hit" cx="${f(p.x)}" cy="${f(p.y)}" r="${ring}" fill="${T.bloom ? 'transparent' : `url(#${lit ? 'uo-lit' : first ? 'uo-first' : 'uo-disc'})`}"/>`;
    const seg = (d, path, cls) => {
      const dn = isDone(d);
      return `<g class="day${cls}" data-date="${d.date}" data-month="${d.month + 1}" fill="none" stroke-linecap="round">` +
        (dn ? (T.bloom && T.halo ? `<path d="${path}" stroke="${T.halo}" stroke-width="1.5" stroke-opacity=".75"/>` : '') + `<path d="${path}" stroke="${T.doneGlow}" stroke-width="1.9" stroke-opacity=".28"/>` : first || T.halo ? `<path d="${path}" stroke="${first ? T.firstHalo : T.halo}" stroke-width="1.25" stroke-opacity=".9"/>` : '') +
        `<path d="${path}" stroke="${col(d)}" stroke-width="${dn ? .95 : .7}"/></g>`;
    };
    w.days.forEach(d => { s += seg(d, slotShape(p, d.slot, T.ray, ring), ''); });
    w.extras.forEach((d, i) => { s += seg(d, extraShape(p, i, w.extras.length, T.ray), ' extra'); });
    if (lit) s += `<circle cx="${f(p.x)}" cy="${f(p.y)}" r="${ring}" fill="none" stroke="${T.done}" stroke-width=".95"/>`;
    return s + star(p.x, p.y, T.starSize, T, lit) + (first && T.gears && o.hands ? hands(p) : '') + '</g>';
  }

  // Month names sit inside the loops, next to the first week that is mostly theirs, pushed in until they touch nothing.
  function monthLabels(Y, pos, font, cap, portrait, T, small) {
    const placed = [];
    return MONTHS.map((name, m) => {
      let i = Y.weeks.findIndex(w => w.days.filter(d => d.month === m).length >= 4); if (m === 0) i = 0;
      const p = pos[i], w = lettering(font, name, cap).w + 1.6, h = cap + 1.6, jan = m === 0, inward = jan ? (portrait ? Math.PI : -Math.PI / 2) : Math.atan2(-p.ny, -p.nx);
      let x, y, best = null;
      const hits = () => pos.some((q, k) => { const dx = Math.max(0, Math.abs(q.x - x) - w / 2), dy = Math.max(0, Math.abs(q.y - y) - h / 2); return Math.hypot(dx, dy) < (jan ? T.ray[1] + .8 : T.clear); }) || small && Math.hypot(Math.max(0, Math.abs(small.x - x) - w / 2), Math.max(0, Math.abs(small.y - y) - h / 2)) < tip(small) + .8 ||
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
    return '<defs>' + g('uo-disc', T.disc[0], T.disc[1], T.discA || .95, T.discA || .95) + g('uo-first', T.firstDisc[0], T.firstDisc[1]) + g('uo-lit', T.litDisc[0], T.litDisc[1], T.litA && .95, T.litA || 1) +
      g('uo-glow', '#ffe7a0', '#ffc24a', .85, 0) + g('uo-moon', T.firstGlow, T.firstGlow, .7, 0, `<stop offset=".55" stop-color="${T.firstGlow}" stop-opacity=".42"/>`) +
      (T.metal || []).map(([a, b, c], i) => `<linearGradient id="uo-metal${i}" x1=".1" y1="0" x2=".9" y2="1"><stop offset="0" stop-color="${a}"/><stop offset=".5" stop-color="${b}"/><stop offset="1" stop-color="${c}"/></linearGradient>`).join('') + '</defs>';
  }

  function render(year, o = {}) {
    const T = THEMES[o.theme || 0], font = o.font, done = o.done || {}, Y = buildYear(year, o.firstDay || 0), P = !!o.portrait, pos = layout(Y.weeks.length, P), cap = o.cap || 5.6;
    const gears = T.gears ? train(pos) : null, small = gears && gears.at(-1); let s = defs(T);
    if (gears) gears.forEach(g => { const w = Y.weeks[g.week]; g.metal = w ? (w.days[3] || w.days.at(-1)).month % 2 : 2; g.lit = !!w && w.days.filter(d => done[d.date]).length >= 4; });
    if (gears && o.gears !== false) s += `<g class="gears">${gears.map(g => gearUse(g, g.metal)).join('')}</g>`; // the app draws them itself, turning
    const blooms = T.bloom ? Y.weeks.map((w, i) => { const n = w.days.filter(d => done[d.date]).length; return { week: i, x: pos[i].x, y: pos[i].y, first: i === 0, month: (w.days[3] || w.days.at(-1)).month, done: n / 7, lit: n >= 4 }; }) : null; // blooms.js draws them
    if (blooms && o.legend !== false) STEPS.forEach((n, k) => { const { x, y } = stepAt(k, P); blooms.push({ week: 'step' + k, step: true, x, y, first: false, month: 1, done: n / 7, lit: n >= 4 }); }); // the descriptions show the same flower with more and more days
    s += '<g class="links" stroke-width=".7" stroke-linecap="round">';
    if (!gears && !T.bloom) Y.weeks.forEach((w, i) => { // each link takes the colour of the month it leaves
      const a = pos[i], ends = [[a, pos[(i + 1) % pos.length]]], mid = i === Math.ceil((pos.length - 1) / 2), c = w.days.at(-1).month % 2 ? T.even : T.odd;
      if (mid) ends.splice(0, 1, [a, pos[0]], [pos[0], pos[i + 1]]); // the chain crosses the centre here
      ends.forEach(([p, q]) => { const dx = q.x - p.x, dy = q.y - p.y, l = Math.hypot(dx, dy), t = 5.95 / l; s += `<path d="M${f(p.x + dx * t)} ${f(p.y + dy * t)}L${f(q.x - dx * t)} ${f(q.y - dy * t)}" stroke="${c}"/>`; });
    });
    s += '</g>';
    Y.weeks.forEach((w, i) => { s += week(w, pos[i], T, done, { font, hands: o.hands }); });
    if (o.legend !== false) { const q = Math.SQRT1_2, x = pos[0].x - 7.9 * q, y = pos[0].y - 7.9 * q; s += `<path class="arrow" transform="translate(${f(x)} ${f(y)}) rotate(-45)" d="M0 -1.5L1.15 .9L0 .35L-1.15 .9Z" fill="${T.done}" stroke="#000" stroke-width=".22" stroke-linejoin="round"/>`; }
    const L = T.letter, labels = monthLabels(Y, pos, font, cap, P, T, small);
    if (o.months !== false) labels.forEach(l => { s += word(font, l.name, l.x, l.y, cap, 'middle', { cls: 'month', fill: L.fill, stroke: l.month % 2 ? L.even : L.odd, dark: T.letterDark }); });
    if (o.title !== null) {
      s += word(font, o.title || 'UΩ Calendar', 17, 27, 11.5, 'start', { cls: 'title', fill: L.fill, stroke: L.title, dark: T.letterDark, border: 1 });
      s += word(font, String(year), 280, 27, 11.5, 'end', { cls: 'year', fill: T.done, stroke: L.title, dark: T.letterDark, border: 1 });
    }
    if (o.legend !== false) s += legend(T, font, P);
    return { svg: s, year: Y, pos, labels, gears, blooms, theme: T, view: P ? [0, 0, 132, o.legend === false ? 280 : 312] : o.title !== null ? [0, 0, W, H] : o.legend === false ? [6, 40, 285, 130] : [6, 27, 285, 172] };
  }

  const STEPS = [1, 2, 3, 4, 7], stepAt = (k, portrait) => ({ x: (portrait ? 20 : 25) + (portrait ? 23 : 22) * k, y: portrait ? 283 : 182, nx: 0, ny: -1 }); // the five weeks of the descriptions: how many days are marked, and where they stand
  function legend(T, font, portrait) {
    let s = '<g class="legend">'; const o = { fill: T.text, stroke: T.letterDark, dark: T.letterDark, border: T.bloom ? .42 : .2 };
    ['Day 1', 'Day 2', 'Day 3', 'Day 4', 'Days 5, 6, 7'].forEach((name, k) => {
      const p = stepAt(k, portrait), n = STEPS[k], days = [], done = {};
      for (let i = 0; i < 7; i++) { days.push({ slot: i, date: 'x' + i, month: 1 }); if (i < n) done['x' + i] = 1; }
      if (T.gears) s += gearUse({ ...p, z: TEETH, r: 6.41, a: 0 }, 1);
      s += week({ index: k, start: '', days, extras: [] }, p, T, done, { legend: true }) + word(font, name, p.x, p.y + (T.ring < RING ? 13 : 11.6), 2.7, 'middle', o);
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
  G.UO = { chosen, train, toothHalf, tip, root, FIRST, yearNow, noteKey, assignNotes, MONTHS, THEMES, W, H, RING, buildYear, layout, render, lettering, word };
})(typeof window !== 'undefined' ? window : globalThis);
