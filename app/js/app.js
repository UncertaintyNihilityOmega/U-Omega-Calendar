// UΩ Calendar: the calendar view, the top bar, the flight to a week, and the notes view.
(async function () {
  'use strict';
  const $ = id => document.getElementById(id), still = matchMedia('(prefers-reduced-motion: reduce)');
  const S = { title: 'UΩ Calendar', firstDay: 0, theme: 0, moving: true, months: true, legend: true, ring: true, turn: 120, glass: 55, hold: 2.5, lock: false, lockYear: 'auto', zoom: 1, higanbana: 'below', mosaic: 'crown', cherry: 'rain', blossom: 'yae', icon: 'week' }, Store = UO_store;
  const saved = await Store.init(); for (const k in S) if (typeof saved[k] === typeof S[k]) S[k] = saved[k]; if (!UO.THEMES[S.theme]) S.theme = 0;
  const saveSettings = () => Store.settings(S), localDay = (now = new Date()) => new Date(now - now.getTimezoneOffset() * 6e4).toISOString().slice(0, 10); let today = localDay();
  let year = UO.yearNow(), data = null, R = null, view = 'calendar', week = 0, editors = [];
  const cam = { x: 0, y: 0, k: 1 }, stage = $('stage'), cal = $('cal');

  // ---------- background and gears ----------
  const none = { resize() {}, draw() {}, touch() {}, lift() {}, move() {}, rest() {}, camera() {}, active: false }; let sky = none, starry = null, steam = null, tail = null, lastDraw = 0, warped = false;
  const gears = UO_gears($('gears')), theme = () => UO.THEMES[S.theme], flat = { x: 0, y: 0, k: 1, px: 0, py: 0, turn: 0 }; let flowers = null; // gears is null without a graphics card; then they stand still in the picture
  const art = () => theme().gears ? gears : theme().bloom ? flowers ||= UO_bloom($('blooms')) : null; // what draws the weeks of this theme: turning gears, or flowers (blooms.js)
  $('gears').machine = gears; Object.defineProperty($('blooms'), 'machine', { get: () => flowers }); Object.defineProperty($('steam'), 'machine', { get: () => steam }); // for tools/apptest.mjs
  document.body.dataset.theme = theme().id;
  requestAnimationFrame(function loop(t) {
    const quick = sky.active || view === 'moving' || warped, on = S.moving && !still.matches, wheels = art();
    if (!document.hidden && t - lastDraw > (quick || wheels?.active ? 15 : 32)) { if (on || quick) sky.draw(t / 1000); if (wheels && !still.matches) wheels.step(t / 1000, on); lastDraw = t; warped = view === 'moving'; }
    if (wheels?.dirty && view !== 'moving') wheels.paint(); requestAnimationFrame(loop);
  });
  // A small picture of the next background fills the time until the real one is ready.
  const soon = $('soon'), backOf = T => UO.chosen(T, 'back', S), preview = id => `soon/${id}-${innerHeight > innerWidth * 1.1 ? 'tall' : 'wide'}.webp`, spotOf = id => UO_backs.findIndex(b => b.id === id);
  function showSoon(id) { if (!id || steam?.shown === id) return soon.classList.remove('on'); soon.style.backgroundImage = `url(${preview(id)})`; soon.classList.add('on'); }
  /** gets the other backgrounds ready, one after another, while nothing else happens. The browser remembers them, so this is work for one time */
  let warming = false; async function warmUp() {
    if (warming || !steam?.warm) return; warming = true; const T = UO.THEMES, after = [...T.slice(S.theme + 1), ...T.slice(0, S.theme)].map(backOf), own = theme().choices?.find(c => c.of === 'back')?.list || [];
    try { for (const id of [...own, ...after]) if (id) { do await new Promise(r => setTimeout(r, 900)); while (document.hidden || view === 'moving' || sky.active); new Image().src = preview(id); await steam.warm(spotOf(id)); } } catch (e) { console.warn(e); } warming = false;
  }
  async function useTheme(first) { // the background, the colours and the tail of the theme in use
    const T = theme(); document.body.dataset.theme = T.id; document.querySelector('meta[name=theme-color]').content = T.bar; window.UO_ask?.('look', { color: T.bar }).catch(() => {}); tail?.kind(T.tail); showSoon(backOf(T)); for (const a of [gears, flowers]) if (a && a !== art()) { a.held = -1; a.set([], 1, 0, 0); a.paint(); }
    let next; try { if (T.back) { steam ||= UO_steam($('steam')) || { ...none, plain: true, set() {} }; await steam.set(spotOf(backOf(T))); next = steam; } else { if (!starry) { const s = UO_liveSky($('sky'), { light: .8 }); await s.ready; starry = s; } next = starry; } } catch (e) { console.error(e); if (!first) toast('This background does not work on this device'); return; }
    if (T !== theme()) return; sky = next; sky.resize(); $('sky').classList.toggle('on', !T.back); $('steam').classList.toggle('on', !!T.back && !steam.plain); if (!steam?.plain && (!T.back || steam.shown === backOf(T))) soon.classList.remove('on'); if (view === 'notes') pose(week, 1); else if (view === 'calendar') place();
  }

  // ---------- words in the calendar's own lettering ----------
  function letters(host, text, fill, label) {
    const T = UO.THEMES[S.theme], cap = 10, t = UO.lettering(UO_FONT, text, cap); host.innerHTML = `<svg role="img" viewBox="-1.500 -13 ${t.w + 3} 18">${UO.word(UO_FONT, text, 0, 0, cap, 'start', { fill, stroke: T.letter.title, dark: T.letterDark, border: .95 })}</svg>`; host.firstChild.setAttribute('aria-label', label || text);
  }
  const names = () => { const T = UO.THEMES[S.theme]; letters($('title'), S.title, T.letter.fill); letters($('yo'), String(year), T.done); document.title = S.title; };

  // ---------- calendar ----------
  const MON = UO.MONTHS, WD = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const range = (w, short) => { const all = [...w.extras, ...w.days], a = all[0], b = all.at(-1); return (a.month === b.month ? `${a.day}${b === a ? '' : '–' + b.day} ${MON[b.month]}` : short ? `${a.day} ${MON[a.month].slice(0, 3)} – ${b.day} ${MON[b.month].slice(0, 3)}` : `${a.day} ${MON[a.month]} – ${b.day} ${MON[b.month]}`) + ' ' + year; };
  function draw() {
    const portrait = innerHeight > innerWidth * 1.1, focus = document.activeElement?.closest?.('.week')?.dataset.week;
    R = UO.render(year, { font: UO_FONT, firstDay: S.firstDay, theme: S.theme, done: data.done, title: null, portrait, months: S.months, legend: S.legend, gears: !gears, hands: true }); cal.setAttribute('viewBox', R.view.join(' ')); cal.innerHTML = R.svg; const a = art(); if (a) { const f = fit(), [x, y] = f.at({ x: 0, y: 0 }); a.resize(innerWidth, innerHeight, Math.min(2, Math.max(R.blooms ? 1.5 : 1, devicePixelRatio || 1))); if (R.blooms) a.use(UO_blooms.find(b => b.id === UO.chosen(R.theme, 'bloom', S))); a.set(R.gears || R.blooms, f.s, x, y); } setHands();
    const keys = UO.assignNotes(R.year, Object.keys(data.weeks));
    cal.querySelectorAll('.week').forEach((g, i) => {
      const w = R.year.weeks[i], n = keys[i].some(k => data.weeks[k]); g.setAttribute('role', 'button'); g.setAttribute('tabindex', i === week ? 0 : -1); g.setAttribute('aria-label', `Week ${i + 1}, ${range(w)}${n ? ', has notes' : ''}`);
      if (S.ring && [...w.extras, ...w.days].some(d => d.date === today)) g.insertAdjacentHTML('beforeend', `<circle class="today" cx="${R.pos[i].x}" cy="${R.pos[i].y}" r="${R.theme.today[i ? 1 : 0]}"/>`);
    });
    if (view === 'notes') cal.querySelector(`[data-week="${week}"]`).classList.add('focus');
    if (focus) cal.querySelector(`[data-week="${focus}"]`)?.focus({ preventScroll: true });
  }
  function setHands() { const h = cal.querySelector('.hands'); if (!h) return; const d = new Date(), m = d.getMinutes(); h.querySelector('.hour').setAttribute('transform', `rotate(${(d.getHours() % 12) * 30 + m / 2})`); h.querySelector('.minute').setAttribute('transform', `rotate(${m * 6})`); } setInterval(setHands, 5000); // week 1 of a gear theme shows the time
  const fit = () => { const [vx, vy, vw, vh] = R.view, s = Math.min(innerWidth / vw, innerHeight / vh); return { s, at: p => [(p.x - vx) * s + (innerWidth - vw * s) / 2, (p.y - vy) * s + (innerHeight - vh * s) / 2] }; };
  const FINE = 4, fine = on => { const v = on ? FINE * 100 + '%' : ''; if (cal.style.width !== v) { cal.style.width = v; cal.style.height = v; } }; // drawn 4x larger during the flight, so the big week stays sharp
  function place() { fine(false); const m = 80; cam.k = Math.max(1, Math.min(14, cam.k)); const lx = innerWidth * (1 - cam.k), ly = innerHeight * (1 - cam.k), e = cam.k > 1.001 ? m : 0; cam.x = Math.max(lx - e, Math.min(e, cam.x)); cam.y = Math.max(ly - e, Math.min(e, cam.y)); stage.style.transform = `translate(${cam.x}px,${cam.y}px) scale(${cam.k})`; art()?.camera({ ...flat, x: cam.x, y: cam.y, k: cam.k }); sky.camera(innerWidth / 2, innerHeight / 2, 1 + Math.log2(cam.k) * .05); if (!S.moving) sky.draw(performance.now() / 1000); }
  function zoomAt(x, y, k) { k = Math.max(1, Math.min(14, k)); const f = k / cam.k; cam.x = x - (x - cam.x) * f; cam.y = y - (y - cam.y) * f; cam.k = k; place(); }

  async function goYear(y) {
    y = Math.max(1970, Math.min(2199, y)); let d; await Store.flush(); try { d = await Store.year(y); } catch (e) { return toast(e.message); }
    year = y; data = d; const has = UO.buildYear(y, S.firstDay).weeks.findIndex(w => [...w.extras, ...w.days].some(q => q.date === today)); week = Math.max(0, has); closeCard(); names(); draw(); place();
  }

  // ---------- pointer: tap = week card, hold = notes, drag = move, wheel or pinch = zoom ----------
  const V = $('view'), ptr = new Map(); let hold = null, press = null; const feel = e => { sky.move(e.clientX, e.clientY); if (R.blooms) flowers?.hand(e.clientX, e.clientY); }, letGo = () => { sky.rest(); flowers?.hand(); }; // the background and the flowers feel the pointer
  const stopHold = () => { const a = art(); if (a) a.held = -1; if (hold) { clearTimeout(hold.t); hold.ring?.remove(); clearTimeout(hold.r); hold = null; } };
  function startHold(i) {
    stopHold(); const p = R.pos[i]; hold = { i };
    hold.r = setTimeout(() => { const c = document.createElementNS('http://www.w3.org/2000/svg', 'circle'); for (const [k, v] of Object.entries({ class: 'hold', cx: p.x, cy: p.y, r: Math.max(R.theme.ring || 0, 5.4) + .9, pathLength: 1, transform: `rotate(-90 ${p.x} ${p.y})` })) c.setAttribute(k, v); c.style.animationDuration = S.hold * 1000 - 200 + 'ms'; cal.append(c); if (hold) hold.ring = c; }, 200); if (art()) art().held = i;
    hold.t = setTimeout(() => { stopHold(); press = null; document.body.classList.add('held'); openNotes(i); }, S.hold * 1000);
  }
  V.addEventListener('pointerdown', e => {
    if (view !== 'calendar' || (e.pointerType === 'mouse' && e.button)) return; const g = e.target.closest('.week'); V.setPointerCapture(e.pointerId); ptr.set(e.pointerId, [e.clientX, e.clientY]); feel(e); sky.touch(e.clientX, e.clientY); hideToast();
    if (ptr.size === 1) { press = { x: e.clientX, y: e.clientY, cx: cam.x, cy: cam.y, t: performance.now(), i: g ? +g.dataset.week : -1, moved: false, card: !$('card').hidden }; closeCard(); if (g) startHold(press.i); }
    else { stopHold(); press = null; const [a, b] = [...ptr.values()]; V.pinch = { d: Math.hypot(a[0] - b[0], a[1] - b[1]), k: cam.k, m: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2] }; }
  });
  V.addEventListener('pointermove', e => {
    if (view !== 'calendar') return; feel(e);
    if (!ptr.has(e.pointerId)) return; ptr.set(e.pointerId, [e.clientX, e.clientY]);
    if (ptr.size > 1 && V.pinch) { const [a, b] = [...ptr.values()], m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; cam.x += m[0] - V.pinch.m[0]; cam.y += m[1] - V.pinch.m[1]; V.pinch.m = m; return zoomAt(m[0], m[1], V.pinch.k * Math.hypot(a[0] - b[0], a[1] - b[1]) / V.pinch.d); }
    if (press) { const dx = e.clientX - press.x, dy = e.clientY - press.y; if (!press.moved && Math.hypot(dx, dy) > (e.pointerType === 'mouse' ? 8 : 14)) { press.moved = true; stopHold(); } if (press.moved) { cam.x = press.cx + dx; cam.y = press.cy + dy; place(); } }
  });
  const up = e => { sky.lift?.(); const p = press; ptr.delete(e.pointerId); if (ptr.size < 2) V.pinch = null; if (!p || ptr.size) return; press = null; stopHold(); if (e.type === 'pointercancel' || p.moved) return; const held = performance.now() - p.t; if (p.i >= 0) held < Math.min(450, S.hold * 700) ? openCard(p.i) : toast(`Keep holding for ${S.hold} second${S.hold === 1 ? '' : 's'} to open the notes`); };
  // the finger that opened the notes must not press anything in them when it lifts
  for (const t of ['pointerup', 'pointercancel']) addEventListener(t, () => setTimeout(() => document.body.classList.remove('held'), 350), true); addEventListener('pointerdown', () => document.body.classList.remove('held'), true);
  V.addEventListener('pointerup', up); V.addEventListener('pointercancel', up); V.addEventListener('pointerleave', letGo); V.addEventListener('contextmenu', e => e.preventDefault());
  V.addEventListener('wheel', e => { e.preventDefault(); if (view === 'calendar') { closeCard(); zoomAt(e.clientX, e.clientY, cam.k * Math.exp(-e.deltaY * (e.ctrlKey ? .01 : .0016))); } }, { passive: false });
  cal.addEventListener('keydown', e => {
    const g = e.target.closest('.week'); if (!g || view !== 'calendar') return; const i = +g.dataset.week, n = R.year.weeks.length, to = { ArrowRight: i + 1, ArrowDown: i + 1, ArrowLeft: i - 1, ArrowUp: i - 1, Home: 0, End: n - 1 }[e.key];
    if (to !== undefined) { e.preventDefault(); week = (to + n) % n; cal.querySelectorAll('.week').forEach((q, k) => q.setAttribute('tabindex', k === week ? 0 : -1)); cal.querySelector(`[data-week="${week}"]`).focus({ preventScroll: true }); }
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openCard(i, true); }
  });

  // ---------- marking days ----------
  function dayButtons(host, i) {
    const w = R.year.weeks[i], T = UO.THEMES[S.theme]; host.replaceChildren();
    [...w.extras.map(d => [d, 1]), ...w.days.map(d => [d, 0])].forEach(([d, x]) => { const b = document.createElement('button'); b.type = 'button'; if (x) b.className = 'x'; b.style.setProperty('--c', d.month % 2 ? T.even : T.odd); b.innerHTML = `<small>${WD[d.wd]}</small>${d.day}`; b.setAttribute('aria-pressed', !!data.done[d.date]); b.setAttribute('aria-label', `${WD[d.wd]} ${d.day} ${MON[d.month]} done`); b.onclick = () => { const on = !data.done[d.date]; Store.setDone(year, d.date, on); b.setAttribute('aria-pressed', on); draw(); lockSoon(); }; host.append(b); });
  }
  let opener = -1;
  function openCard(i, focus) {
    week = i; opener = i; const c = $('card'), w = R.year.weeks[i]; c.innerHTML = `<h2>Week ${i + 1}</h2><p>${range(w)}${S.legend ? '. Mark the days you kept.' : ''}</p><div class="days"></div><button class="main">Open notes</button>`; dayButtons(c.querySelector('.days'), i); c.querySelector('.main').onclick = () => { closeCard(); openNotes(i); }; c.hidden = false;
    const f = fit().at(R.pos[i]), x = f[0] * cam.k + cam.x, y = f[1] * cam.k + cam.y, r = 9 * fit().s * cam.k; c.style.left = Math.max(12, Math.min(innerWidth - c.offsetWidth - 12, x - c.offsetWidth / 2)) + 'px'; c.style.top = Math.max(12, Math.min(innerHeight - c.offsetHeight - 12, y + r + c.offsetHeight + 12 < innerHeight ? y + r + 8 : y - r - c.offsetHeight - 8)) + 'px'; if (focus) c.querySelector('button').focus();
  }
  function closeCard() { $('card').hidden = true; }

  // ---------- the flight: the calendar turns left (120 degrees unless changed in Settings) and the camera ends just behind the week ----------
  const ease = t => t < .5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2, span = (t, a, b) => Math.max(0, Math.min(1, (t - a) / (b - a))), out = t => 1 - (1 - t) ** 3, mix = (a, b, t) => a + (b - a) * t;
  function pose(i, t) { // t = 0 calendar, 1 parked beside the notes
    const f = fit(), P = f.at(R.pos[i]), wide = innerWidth > 820, end = wide ? [$('notes').offsetLeft / 2, innerHeight / 2] : [innerWidth / 2, innerHeight / 2], k1 = Math.min(150, innerWidth * .11 + 30) / (Math.max(R.theme.ring || 0, UO.RING) * f.s), a = art();
    fine(true); const r = ease(span(t, 0, .82)), e = ease(span(t, .12, 1)), k = Math.exp(mix(Math.log(cam.k), Math.log(k1), e)), x = mix(P[0] * cam.k + cam.x, end[0], e), y = mix(P[1] * cam.k + cam.y, end[1], e);
    stage.style.transform = `translate(${x}px,${y}px) rotateY(${-S.turn * r}deg) scale(${k / FINE}) translate(${-P[0] * FINE}px,${-P[1] * FINE}px)`; if (a) { a.camera({ x, y, k, px: P[0], py: P[1], turn: S.turn * r }); a.fade(i, 1 - .7 * span(t, 0, .25)); a.paint(); } sky.camera(innerWidth / 2, innerHeight / 2, 1 + .35 * e, S.turn / 120 * .48 * r * innerWidth / innerHeight);
  }
  function fly(i, dir, ms) {
    const N = $('notes'), show = t => { const p = out(span(t, .7, 1)), q = 1 - p, dx = innerWidth > 820 ? -(N.offsetLeft / 2 + N.offsetWidth / 2) : 0; N.style.opacity = Math.min(1, p * 1.6); N.style.transform = p < 1 ? `perspective(1600px) translateX(${dx * q}px) rotateY(${q * 70}deg) scale(${.15 + .85 * p})` : 'none'; }; // the window grows out of the week
    if (still.matches) ms = 1;
    return new Promise(done => { const t0 = performance.now(); let over = false; const step = () => { if (over) return; const q = Math.min(1, (performance.now() - t0) / ms), t = dir > 0 ? q : 1 - q; pose(i, t); show(t); if (q >= 1) { over = true; done(); } else requestAnimationFrame(step); }; step(); setTimeout(() => { if (!over) { over = true; pose(i, dir > 0 ? 1 : 0); show(dir > 0 ? 1 : 0); done(); } }, ms + 400); }); // the timer finishes the flight if the window is hidden
  }
  async function openNotes(i) {
    if (view !== 'calendar') return; view = 'moving'; week = i; closeCard(); hideToast(); ptr.clear(); hideBar(); fill(i); $('notes').hidden = false; $('notes').inert = true; $('bar').inert = true; V.inert = true;
    document.body.classList.add('away'); cal.querySelector(`[data-week="${i}"]`).classList.add('focus'); letGo(); await fly(i, 1, 2400); view = 'notes'; $('notes').inert = false; if (matchMedia('(hover:hover)').matches) editors[0].focusEnd(); else $('back').focus({ preventScroll: true });
  }
  async function closeNotes() {
    if (view !== 'notes') return; view = 'moving'; UO_closeMenu(); Store.flush(); $('notes').inert = true; document.body.classList.remove('away'); await fly(week, -1, 1700); $('notes').hidden = true; editors = []; view = 'calendar'; art()?.fade(-1, 1); $('bar').inert = false; V.inert = false; draw(); place(); cal.querySelector(`[data-week="${week}"]`).focus({ preventScroll: true });
  }

  // ---------- notes ----------
  function fill(i) {
    const w = R.year.weeks[i], keys = UO.assignNotes(R.year, Object.keys(data.weeks))[i]; $('nt').textContent = `Week ${i + 1}, ${range(w, true)}`; $('nt').title = `Week ${i + 1}, ${range(w)}`; $('wp').disabled = i === 0; $('wn').disabled = i === R.year.weeks.length - 1;
    const host = $('sections'); host.replaceChildren(); active = null; $('page').scrollTop = 0;
    editors = keys.map((key, n) => { const s = document.createElement('div'); s.className = 'sec'; if (n) { const d = new Date(key + 'T00:00Z'), h = document.createElement('h3'); h.className = 'from'; h.textContent = `Also here: the week of ${d.getUTCDate()} ${MON[d.getUTCMonth()]}`; s.append(h); } const b = document.createElement('div'); s.append(b); host.append(s); const y = year, ed = new UO_Editor(b, data.weeks[key]?.blocks, () => Store.setWeek(y, key, ed.value())); b.addEventListener('focusin', () => { active = ed; }); ed.week = key; return ed; }); active = editors[0];
  }
  let active = null;
  async function step(d) { const i = week + d; if (view !== 'notes' || i < 0 || i >= R.year.weeks.length) return; UO_closeMenu(); await Store.flush(); cal.querySelector('.week.focus')?.classList.remove('focus'); week = i; cal.querySelector(`[data-week="${i}"]`).classList.add('focus'); pose(i, 1); if (!S.moving) sky.draw(performance.now() / 1000); fill(i); }
  $('back').onclick = closeNotes; $('wp').onclick = () => step(-1); $('wn').onclick = () => step(1);
  $('page').addEventListener('pointerdown', e => { if (e.pointerType === 'mouse' && !editors.some(q => q.root.contains(e.target))) editors.reduce((a, b) => { const far = q => { const r = q.root.getBoundingClientRect(); return Math.max(r.top - e.clientY, e.clientY - r.bottom, 0); }; return far(b) < far(a) ? b : a; }).begin(e); }); // dragging may also start in the margin
  $('page').addEventListener('click', e => { if (editors.some(q => q.pulled)) return; if (e.target === $('page') || e.target === $('sections')) editors.at(-1).focusEnd(); });
  const textZoom = z => { S.zoom = Math.round(Math.max(.7, Math.min(2.6, z)) * 100) / 100; $('page').style.setProperty('--z', S.zoom); saveSettings(); }; $('page').style.setProperty('--z', S.zoom); $('zi').onclick = () => textZoom(S.zoom + .1); $('zo').onclick = () => textZoom(S.zoom - .1);
  $('notes').addEventListener('wheel', e => { if (e.ctrlKey) { e.preventDefault(); textZoom(S.zoom * Math.exp(-e.deltaY * .002)); } }, { passive: false });
  { let p = null; const d = t => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY); $('page').addEventListener('touchmove', e => { if (e.touches.length !== 2) return; e.preventDefault(); p ||= [d(e.touches), S.zoom]; textZoom(p[1] * d(e.touches) / p[0]); }, { passive: false }); $('page').addEventListener('touchend', () => { p = null; }); }
  { // toolbar
    const T = $('tools'), btn = (html, label, run, cls = '') => { const b = document.createElement('button'); b.type = 'button'; b.innerHTML = html; b.title = label; b.setAttribute('aria-label', label); b.className = cls; b.onpointerdown = e => e.preventDefault(); b.onclick = () => active && run(active); T.append(b); return b; }, sep = () => { const s = document.createElement('span'); s.className = 'sep'; T.append(s); };
    [['todo', 'To-do'], ['ul', 'Bullets'], ['ol', 'Numbers'], ['h1', 'H1'], ['h2', 'H2'], ['h3', 'H3'], ['toggle', 'Toggle']].forEach(([t, n]) => btn(n, { h1: 'Heading 1', h2: 'Heading 2', h3: 'Heading 3' }[t] || n, e => e.setType(t))); sep();
    btn('<b>B</b>', 'Bold', e => e.format('bold')); btn('<i>I</i>', 'Italic', e => e.format('italic')); btn('<u>U</u>', 'Underline', e => e.format('underline')); btn('<s>S</s>', 'Strikethrough', e => e.format('strikeThrough')); sep();
    btn('<svg viewBox="0 0 24 24"><path d="M4 6h16M4 12h16M4 18h9"/><path d="M17 15.500v6M14 18.500h6" /></svg>', 'Select several lines', e => e.choose()); sep();
    for (const c in UO_COLORS) btn('<i></i>', c === 'none' ? 'Normal text colour' : `${c[0].toUpperCase() + c.slice(1)} text`, e => e.color(c), 'c').style.setProperty('--c', UO_COLORS[c]);
  }
  Store.onState((s, msg) => { $('save').textContent = { saved: 'Saved', saving: 'Saving…', error: `Not saved: ${msg || 'trying again'}` }[s]; $('save').className = s; if (s === 'error' && view === 'calendar') toast(`Not saved: ${msg}`); });

  // ---------- top bar: hides after a while, comes back when the top of the screen is touched ----------
  const bar = $('bar'); let barTimer = 0; const hideBar = () => { clearTimeout(barTimer); bar.classList.add('up'); };
  const showBar = (ms = 3500) => { if (view !== 'calendar') return; bar.classList.remove('up'); clearTimeout(barTimer); barTimer = setTimeout(function wait() { if (bar.matches(':hover') || bar.querySelector(':focus-visible') || $('dlg').open) barTimer = setTimeout(wait, 1000); else bar.classList.add('up'); }, ms); };
  const nearTop = e => { if (e.clientY < 80 + parseFloat(getComputedStyle(bar).paddingTop)) showBar(); }; addEventListener('pointermove', nearTop); addEventListener('pointerdown', nearTop); bar.addEventListener('focusin', () => showBar());
  $('yp').onclick = () => goYear(year - 1); $('yn').onclick = () => goYear(year + 1);
  $('theme').onclick = () => { const n = UO.THEMES.length; S.theme = (S.theme + 1) % n; saveSettings(); names(); closeCard(); draw(); useTheme(); lockSoon(); toast(UO.THEMES[S.theme].name); };

  // ---------- settings ----------
  function glass() { $('notes').style.setProperty('--a', 1 - S.glass / 100); $('s-clear').textContent = S.glass + '%'; } glass();
  $('settings').onclick = () => { $('s-title').value = S.title; document.querySelector(`[name=fd][value="${S.firstDay}"]`).checked = true; $('s-move').checked = S.moving; $('s-glass').value = S.glass; glass(); $('s-hold').value = S.hold; $('s-sec').textContent = S.hold + ' s'; $('s-turn').value = S.turn; $('s-deg').textContent = S.turn + '°'; $('s-months').checked = S.months; $('s-legend').checked = S.legend; $('s-ring').checked = S.ring; choices(); warmUp(); $('s-lock').checked = S.lock; lockYears(); $('s-where').textContent = Store.app ? 'Notes are saved in this app, one file for each year.' : Store.onDisk ? 'Notes are saved in the notes folder of the app, one file for each year.' : homeless ? `Safari deletes the notes after 7 days without a visit. To keep them, ${HOME}, and write there.` : 'Notes are saved on this device, in this browser.'; $('dlg').showModal(); };
  $('s-get').hidden = Store.onDisk || Store.app; $('s-ways').hidden = !$('s-get').hidden; // downloads: only on the website, where there is no sync
  $('s-pc').onclick = () => toast('Unzip it, then double-click START-HERE. It puts an icon on your Desktop', 9000); $('s-mac').onclick = () => toast('Unzip it, then right-click START-HERE.command and choose Open. If your Mac blocks it: System Settings, Privacy & Security, Open Anyway', 14000);
  // On an iPhone or iPad the website itself is the app, once it is on the Home Screen. Only there it keeps the notes for good: Safari clears a site that was not visited for 7 days
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1, homeless = ios && !navigator.standalone, HOME = 'tap the Share button, then Add to Home Screen'; $('s-ios').onclick = () => toast(ios ? homeless ? `In Safari, ${HOME}. Then open the calendar from there` : 'You already have it: this is the app' : `On the iPhone, open this page in Safari, ${HOME}`, 14000); if (ios) document.querySelector('meta[name=viewport]').content += ',maximum-scale=1'; // no sudden zoom when a text field is touched
  $('s-title').oninput = e => { S.title = e.target.value.trim() || 'UΩ Calendar'; names(); saveSettings(); };
  document.querySelectorAll('[name=fd]').forEach(r => { r.onchange = () => { S.firstDay = +r.value; saveSettings(); draw(); lockSoon(); }; }); 
  $('s-hold').oninput = e => { S.hold = +e.target.value; $('s-sec').textContent = S.hold + ' s'; }; $('s-hold').onchange = saveSettings;
  $('s-turn').oninput = e => { S.turn = +e.target.value; $('s-deg').textContent = S.turn + '°'; }; $('s-turn').onchange = saveSettings; $('s-glass').oninput = e => { S.glass = +e.target.value; glass(); }; $('s-glass').onchange = saveSettings; $('s-try').onclick = () => { $('dlg').close(); openNotes(week); };
  function choices() { // some themes have several backgrounds or week shapes; only the theme in use shows its own
    const T = theme(), box = $('s-choice'), make = (tag, text = '') => { const e = document.createElement(tag); e.textContent = text; return e; }; box.hidden = !T.choices;
    box.replaceChildren(...(T.choices || []).map(C => {
      const set = make('fieldset'), list = make('div'), about = make('p'), pool = C.of === 'back' ? UO_backs : UO_blooms, tell = () => { about.textContent = pool.find(b => b.id === UO.chosen(T, C.of, S)).about; }; set.dataset.key = C.key; tell();
      list.append(...C.list.map(id => { const l = make('label'), i = make('input'); l.className = 'pick'; i.type = 'radio'; i.name = 'choice-' + C.key; i.value = id; i.checked = id === UO.chosen(T, C.of, S); i.onchange = () => { S[C.key] = id; saveSettings(); if (C.of === 'back') useTheme(); else draw(); tell(); lockSoon(); }; l.append(i, pool.find(b => b.id === id).name); return l; }));
      set.append(make('legend', `${C.label} of ${T.name}`), list, about); return set;
    }));
  }
  for (const k of ['months', 'legend', 'ring']) $('s-' + k).onchange = e => { S[k] = e.target.checked; saveSettings(); draw(); lockSoon(); };
  $('s-move').onchange = e => { S.moving = e.target.checked; saveSettings(); };
  $('dlg').addEventListener('click', e => { if (e.target === $('dlg')) $('dlg').close(); }); $('dlg').addEventListener('close', () => showBar());

  // ---------- the icon: in the browser tab at once, and on the PC, the Mac or the phone too ----------
  const ICONS = { week: 'One Week', sakura: 'Cherry Star', lily: 'Red Spider Lily' }; if (!ICONS[S.icon]) S.icon = 'week';
  function useIcon() { const set = (rel, to) => { const l = document.querySelector(`link[rel="${rel}"]`); if (l.getAttribute('href') !== to) l.href = to; }, at = S.icon === 'week' ? 'icon' : 'icons/' + S.icon; set('icon', at + '.png'); set('apple-touch-icon', at + '-512.png'); set('manifest', S.icon === 'week' ? 'manifest.webmanifest' : `manifest-${S.icon}.webmanifest`); } useIcon();
  $('s-icon').append(...Object.entries(ICONS).map(([id, name]) => { const l = document.createElement('label'), i = document.createElement('input'), p = new Image(40, 40); l.title = name; i.type = 'radio'; i.name = 'icon'; i.value = id; i.checked = id === S.icon; i.setAttribute('aria-label', name); p.alt = ''; p.src = `icons/${id}.png`; i.onchange = () => { S.icon = id; saveSettings(); useIcon(); newIcon(id).catch(e => toast(e.message)); }; l.append(i, p); return l; }));
  async function newIcon(id) {
    if (window.UO_ask) { await UO_ask('icon', { id }); return toast('The new icon shows on your home screen in a moment. If it is missing there, you find it in the list of all apps', 9000); }
    if (Store.onDisk) { await send('icon', '', { id }); return toast('The icon that opens the calendar changes in a moment'); } if (ios) toast(homeless ? `Now ${HOME}: it takes this icon` : 'The iPhone keeps the icon from when you added it. To change it, save your notes to a file, then add the calendar to the Home Screen again', 14000);
  }

  // ---------- backup: all notes in one file ----------
  const many = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`, held = (n, m) => [n && many(n, 'week') + ' of notes', m && many(m, 'marked day')].filter(Boolean).join(' and ');
  $('s-save').onclick = async () => {
    try {
      const b = await UO_backup.make(Store), name = UO_backup.name(); if (!b.weeks && !b.days) return toast('There are no notes to save yet'); if (window.UO_ask) { if (!await UO_ask('backup.save', { name, text: b.text })) return; }
      else if (ios) { const f = new File([b.text], name, { type: 'application/json' }); if (!navigator.canShare?.({ files: [f] })) throw new Error('this browser cannot save files'); try { await navigator.share({ files: [f] }); } catch (e) { if (e.name === 'AbortError') return; throw e; } } // the share sheet has Save to Files
      else { const a = document.createElement('a'), url = URL.createObjectURL(new Blob([b.text], { type: 'application/json' })); a.href = url; a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(url), 60000); } toast(`Saved to a file: ${held(b.weeks, b.days)}. Anyone who has the file can read it`);
    } catch (e) { toast(`Not saved: ${e.message}`); }
  };
  async function loadBackup(text) { try { const r = await UO_backup.load(Store, text); if (r.weeks || r.days) { if (!r.years.includes(String(year))) await goYear(+r.years[0]); refresh(); sync?.sync(); } toast(r.weeks || r.days ? `Loaded: ${held(r.weeks, r.days)}. Nothing was deleted` : 'Everything in this file is already here'); } catch (e) { toast(e.message); } }
  $('s-load').onclick = async () => { if (!window.UO_ask) return $('s-file').click(); try { const t = await UO_ask('backup.open'); if (t) await loadBackup(t); } catch (e) { toast(e.message); } };
  $('s-file').onchange = async e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; if (f.size > 5e7) return toast('This file is too large to be a backup of this calendar'); await loadBackup(await f.text()); };

  // ---------- today's calendar on the lock screen (Android app) ----------
  let lockTimer = 0; const lockSoon = () => { if (!S.lock || !window.UO_ask) return; clearTimeout(lockTimer); lockTimer = setTimeout(() => lockNow().catch(e => toast(e.message)), 1500); };
  // 'auto': the current year, but not before the calendar's first one. 'now': the current year. Otherwise always that year.
  const lockWhen = () => { const real = new Date().getFullYear(), fixed = +S.lockYear || 0, first = S.lockYear === 'auto' ? UO.FIRST : 0; return { fixed, first, year: fixed || Math.max(first, real), real }; };
  async function lockNow() { const { fixed, first, year: y, real } = lockWhen(), [w, h] = JSON.parse(UOApp.screen()); for (const q of !fixed && y === real && new Date().getMonth() > 9 ? [y, y + 1] : [y]) { const p = await UO_lockPicture(q, S, (await Store.year(q)).done, w, h); await UO_ask('lock.picture', { year: q, picture: p.picture, days: p.days }); } if (!await UO_ask('lock.show', { fixed, first, ring: S.ring })) { S.lock = false; saveSettings(); } }
  function lockYears() { const { fixed, year: y, real } = lockWhen(), list = [...new Set([y, year, ...Array.from({ length: 11 }, (_, i) => real + i)])].sort((a, b) => a - b); $('s-lyear').replaceChildren(new Option(`Current year (${real})`, 'now'), ...list.map(q => new Option(q, q))); $('s-lyear').value = fixed || y !== real ? y : 'now'; }
  $('s-lyear').onchange = e => { S.lockYear = e.target.value; saveSettings(); lockSoon(); };
  if (window.UO_ask) { $('s-lrow').hidden = false; $('s-lock').disabled = false; $('s-lockwhy').textContent = 'Your own picture returns when you turn it off'; }
  $('s-lock').onchange = async e => { const box = e.target, on = box.checked; box.disabled = true; try { if (on) { if (!await UO_ask('lock.on')) { box.checked = false; return; } S.lock = true; await lockNow(); toast('The calendar is on your lock screen'); } else { await UO_ask('lock.off'); S.lock = false; toast('Your old lock screen is back'); } } catch (x) { S.lock = box.checked = false; toast(x.message); } finally { box.disabled = false; saveSettings(); } };

  // ---------- updates of the Android app ----------
  const built = v => { const t = String(v); return t.length === 9 ? `Version of ${+t.slice(4, 6)} ${MON[t.slice(2, 4) - 1]} 20${t.slice(0, 2)}` : 'Version ' + t; };
  function showUpdate(u, looked) { $('s-update').checked = u.on && u.allowed; $('s-unow').hidden = !(u.on && u.allowed); $('s-unow').textContent = u.ready ? 'Install the update now' : 'Look for an update'; $('s-uwhy').textContent = built(u.version) + (!u.on || !u.allowed ? '. Android asks you to allow it once' : u.ready ? '. A new one is ready and installs when you leave the app' : u.problem ? `. ${u.problem}` : looked ? '. This is the newest one' : ''); $('s-unow').onclick = async () => { const b = $('s-unow'); b.disabled = true; try { if (u.ready) await UO_ask('update.now'); else showUpdate(await UO_ask('update.check'), true); } catch (e) { toast(`No update: ${e.message}`); } finally { b.disabled = false; } }; }
  const seeUpdate = async () => { const u = await UO_ask('update.state'); if (typeof u?.version !== 'number') return u; $('s-urow').hidden = false; showUpdate(u); return u; }; // an older app does not know it
  if (window.UO_ask) { seeUpdate().then(u => { if (u?.fresh) toast('The calendar has been updated'); }).catch(() => {}); $('settings').addEventListener('click', () => seeUpdate().catch(() => {})); }
  $('s-update').onchange = async e => { const box = e.target; box.disabled = true; try { await UO_ask(box.checked ? 'update.on' : 'update.off'); const u = await seeUpdate(); if (u.on && u.allowed) showUpdate(await UO_ask('update.check'), true); } catch (x) { toast(x.message); seeUpdate().catch(() => {}); } finally { box.disabled = false; } };

  // ---------- sync: Google Drive or the home Wi-Fi, one at a time ----------
  const send = (way, what, x = {}) => fetch(`/api/${way}${what && '/' + what}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(x) }).then(async r => { const j = await r.json(); if (!r.ok) throw new Error(j.error); return j; }), state = way => fetch(`/api/${way}/status`).then(r => r.json());
  const phone = way => ({ status: () => UO_ask(way + '.status'), disconnect: () => UO_ask(way + '.disconnect'), call: x => UO_ask(way + '.call', x) }), pc = way => ({ status: () => state(way), disconnect: () => send(way, 'disconnect'), call: x => send(way, 'call', x) });
  const links = window.UO_ask ? { drive: { ...phone('drive'), connect: () => UO_ask('drive.connect') }, wifi: { ...phone('wifi'), connect: code => UO_ask('wifi.connect', { code }) } } : Store.onDisk ? {
    drive: { ...pc('drive'), async connect() { await send('drive', 'connect'); for (;;) { await new Promise(r => setTimeout(r, 1200)); const s = await state('drive'); if (s.connected) return; if (!s.waiting) throw new Error(s.error || 'The sign-in took too long'); } } },
    wifi: { ...pc('wifi'), connect: () => send('wifi', 'connect'), renew: () => send('wifi', 'renew') } } : null;
  let sync = null, tab = 'drive'; const twice = (label, sure, f) => [label, e => { if (e.target.dataset.sure) f(); else { e.target.dataset.sure = 1; e.target.textContent = sure; } }];
  const goNow = ['Sync now', () => sync.sync()], again = ['Try again', () => sync.sync()], stop = ['Disconnect', () => sync.disconnect()], clock = t => new Date(t).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  const web = 'The website keeps its notes in this browser only. Sync works between the PC app and the Android app.', ask = {
    drive: {
      none: [web], soon: ['One moment…'],
      setup: ['Google has to know this app once before it lets it in. The steps are in the file docs/google-drive-setup.md. After that, open this window again.', ['Check again', () => sync.sync()]],
      off: ['Your devices stay the same wherever they are. Google opens in your browser and asks you. The calendar can only use its own hidden folder, never your other files.', ['Connect', () => sync.connect()]],
      waiting: ['Waiting for you to finish on Google’s page…'],
      password: ['Make up a new password for your notes. It is not your Google password. It locks your notes before they leave this device, so nobody else can read them, not even Google.\n\nType the same one on every device, and write it down: nobody can recover it.', ['Start syncing', () => { const w = $('y-word').value; if (w.trim().length < 12) { $('y-text').textContent = 'Please use at least 12 characters. A few random words are easy to remember and hard to guess.'; return $('y-word').focus(); } $('y-word').value = ''; sync.password(w); }], stop],
      busy: ['Comparing with Google Drive…'], ok: ['', goNow, stop], error: ['', again, stop],
      locked: ['', ['Enter the password again', () => sync.forget()], twice('Replace the copy in Drive', 'Really replace it with the notes on this device?', () => sync.replace())],
      other: ['Home Wi-Fi sync is on. Only one way can be used at a time. Your notes stay on every device when you change.', ['Change to Google Drive', async () => { await sync.disconnect(); sync.connect(); }]],
    },
    wifi: {
      none: [web], soon: ['One moment…'],
      off: Store.app ? ['Your phone and your PC talk to each other directly, without the internet. Both must be on the same Wi-Fi, with the calendar open.\n\nOn the PC: Settings, Home Wi-Fi sync, Turn on. Then type its code here.', ['Connect', () => { const w = $('y-word').value; if (w.replace(/[^a-z0-9]/gi, '').length !== 16) { $('y-text').textContent = 'The code has 16 letters and numbers. You find it on the PC: Settings, Home Wi-Fi sync.'; return $('y-word').focus(); } $('y-word').value = ''; sync.wifi(w); }]]
        : ['Your PC and your phone talk to each other directly, without the internet. Both must be on the same Wi-Fi, with the calendar open.\n\nYour computer may ask once whether Node.js may use this network: please allow it. Use this only on a network you trust, such as your own at home.', ['Turn on', () => sync.wifi()]],
      waiting: [Store.app ? 'Looking for your PC…' : 'Making the code…'], busy: ['Comparing…'],
      ok: ['', goNow, ...(Store.app ? [stop] : [twice('New code', 'Really? Every phone has to connect again', () => sync.renew()), ['Turn off', () => sync.disconnect()]])], error: ['', again, Store.app ? stop : ['Turn off', () => sync.disconnect()]],
      locked: ['', Store.app ? stop : ['Turn off', () => sync.disconnect()], twice('Replace the shared copy', 'Really replace it with the notes on this device?', () => sync.replace())],
      other: ['Google Drive sync is on. Only one way can be used at a time. Your notes stay on every device when you change.', ['Change to home Wi-Fi', async () => { await sync.disconnect(); if (Store.app) { shown = ''; showSync(sync.state); } else sync.wifi(); }]],
    },
  };
  let shown = '', warned = false; function showSync(s) {
    const on = s && !['off', 'setup'].includes(s.phase), names = { ok: 'on', busy: 'on', error: 'waiting', locked: 'needs you' }[s?.phase], p = !s ? links ? 'soon' : 'none' : s.way === tab ? s.phase : on ? 'other' : tab === 'wifi' ? 'off' : 'setup';
    $('s-sync').textContent = names && s.way === 'drive' ? 'Drive sync: ' + names : 'Google Drive sync'; $('s-wifi').textContent = names && s.way === 'wifi' ? 'Wi-Fi sync: ' + names : 'Home Wi-Fi sync'; if (s?.phase !== 'locked') { if (s?.phase === 'ok') warned = false; } else if (!warned && !$('sy').open) { warned = true; toast('The sync needs you: see Settings'); }
    const wifi = tab === 'wifi', [text, ...buttons] = ask[tab][p], mine = s?.way === tab, synced = s?.at ? ' at ' + clock(s.at) : '';
    const extra = p === 'ok' ? wifi && !Store.app ? `${s.note ? s.note + '.\n\n' : ''}On your phone: Settings, Home Wi-Fi sync, and type this code once. Do not show it to others.\n\n${s.seen ? `Your phone was last here at ${clock(s.seen)}.` : 'No phone has connected yet.'}` : `Synced${synced}. Your notes are encrypted before they leave this device.` : p === 'error' ? `${s.msg}. Your notes are safe on this device, and the calendar tries again by itself.` : p === 'locked' ? `The ${wifi ? 'shared copy' : 'copy'} of ${s.locked.join(', ')}${wifi ? '' : ' in Google Drive'} could not be opened. It was made with another ${wifi ? 'code' : 'password'}, or it is damaged. Nothing was changed, and your notes on this device are safe.` : '';
    $('y-text').textContent = [mine && s.msg && p !== 'error' ? s.msg + (/[.?!]$/.test(s.msg) ? '' : '.') : '', extra || text].filter(Boolean).join('\n\n'); const code = wifi && mine && ['ok', 'busy'].includes(p) && s.code; $('y-code').hidden = !code; $('y-code').textContent = code ? s.code.match(/.{4}/g).join('-') : '';
    if (shown === tab + p) return; shown = tab + p; const typed = wifi && Store.app && p === 'off'; $('syt').textContent = wifi ? 'Home Wi-Fi sync' : 'Google Drive sync';
    $('y-pass').hidden = p !== 'password' && !typed; $('y-name').textContent = typed ? 'Code from the PC' : 'Sync password'; $('y-show').hidden = typed; $('y-word').type = typed || $('y-see').checked ? 'text' : 'password'; $('y-word').className = typed ? 'code' : ''; $('y-word').autocapitalize = typed ? 'characters' : 'off';
    $('y-do').replaceChildren(...buttons.map(([t, f]) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = t; b.onclick = f; return b; }));
  }
  const newDay = () => { if (document.hidden || today === localDay() || view === 'moving') return; today = localDay(); draw(); lockSoon(); }; addEventListener('focus', newDay); document.addEventListener('visibilitychange', newDay); setInterval(newDay, 60000); // the app may stay open overnight
  const openSync = way => { tab = way; $('dlg').close(); shown = ''; showSync(sync?.state); $('sy').showModal(); if (sync && ['off', 'setup'].includes(sync.state.phase)) sync.sync(); };
  $('s-sync').onclick = () => openSync('drive'); $('s-wifi').onclick = () => openSync('wifi'); $('sy').addEventListener('click', e => { if (e.target === $('sy')) $('sy').close(); }); $('sy').addEventListener('close', () => { $('y-word').value = ''; showBar(); }); $('y-see').onchange = e => { $('y-word').type = e.target.checked ? 'text' : 'password'; };
  $('y-word').onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); $('y-do').firstChild.click(); } };
  let composing = false; addEventListener('compositionstart', () => { composing = true; }, true); addEventListener('compositionend', () => { composing = false; }, true);
  const refresh = () => { if (view === 'moving') return setTimeout(refresh, 300); if (view === 'notes') { const keys = UO.assignNotes(R.year, Object.keys(data.weeks))[week]; editors.forEach(e => e.update(data.weeks[e.week]?.blocks)); if (keys.join() !== editors.map(e => e.week).join() && !$('sections').contains(document.activeElement)) fill(week); } draw(); lockSoon(); };
  // Android's back button: closes what is open; false = nothing was open, leave the app
  window.UO_back = () => { for (const d of ['sy', 'dlg']) if ($(d).open) { $(d).close(); return true; } if (!$('card').hidden) { closeCard(); return true; } if (view === 'calendar') return false; if (active?.many) { active.choose(); return true; } UO_closeMenu(); closeNotes(); return true; };

  let toastTimer = 0; function toast(t, ms = 3200) { $('toast').textContent = t; $('toast').hidden = false; clearTimeout(toastTimer); toastTimer = setTimeout(hideToast, ms); } function hideToast() { $('toast').hidden = true; }
  addEventListener('keydown', async e => { if (!(e.ctrlKey || e.metaKey) || e.altKey || e.key.toLowerCase() !== 's') return; e.preventDefault(); if (e.repeat) return; await Store.flush(); if (Store.state !== 'error') toast('Saved'); }, true); // Ctrl+S
  addEventListener('keydown', e => { if (e.key !== 'Escape' || $('dlg').open || $('sy').open) return; if (!$('card').hidden) { closeCard(); cal.querySelector(`[data-week="${opener}"]`)?.focus({ preventScroll: true }); } else closeNotes(); });
  let rs = 0; addEventListener('resize', () => { clearTimeout(rs); rs = setTimeout(() => { sky.resize(); closeCard(); draw(); if (view === 'notes') pose(week, 1); else place(); }, 120); });
  await goYear(year); if (!data) toast('The notes file could not be opened. Nothing was changed.');
  await new Promise(r => setTimeout(r, 30)); tail = UO_tail($('tail')); await useTheme(true); setTimeout(() => { steam ||= UO_steam($('steam')); warmUp(); }, 4000); $('sky').dataset.ms = Math.round(performance.now()); showBar(6000);
  if (links) { sync = UO_sync.start(Store, links, { show: showSync, refresh, held: () => composing || document.body.classList.contains('dragging') || view === 'moving' }); sync.sync(); } lockSoon();
  if (!Store.onDisk && !Store.app && 'serviceWorker' in navigator) navigator.serviceWorker.register('sw.js'); // on the website: opens without internet too
})();
