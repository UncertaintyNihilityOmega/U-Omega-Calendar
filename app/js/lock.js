// Android app only. Asks the phone for things (UO_ask), and draws the year as a lock-screen picture (UO_lockPicture).
(function (G) {
  'use strict';
  const app = G.UOApp, wait = new Map(); let n = 0;
  G.UO_answer = (id, good, value) => { const w = wait.get(id); wait.delete(id); if (w) good ? w[0](value) : w[1](new Error(value)); }; // the app calls this
  G.UO_ask = app && ((what, arg = {}) => new Promise((ok, no) => { wait.set(++n, [ok, no]); app.ask(n, what, JSON.stringify(arg)); }));
  const picture = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error('The picture could not be drawn')); i.src = src; });
  // The picture has no mark for today: the phone adds it by itself after midnight, so it needs to know where every day is.
  G.UO_lockPicture = async (year, S, done, w, h) => {
    const T = UO.THEMES[S.theme] || UO.THEMES[0], wheels = T.gears ? UO_gears(document.createElement('canvas')) : T.bloom ? UO_bloom(document.createElement('canvas')) : null, R = UO.render(year, { gears: !wheels, font: UO_FONT, firstDay: S.firstDay, theme: S.theme, done, title: null, portrait: true, months: S.months, legend: false }), [, , vw, vh] = R.view, k = Math.min(w / vw, h * .94 / vh), dx = (w - vw * k) / 2, dy = (h - vh * k) / 2; // in the middle of the screen, as big as in the app
    const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = w; c.height = h; const back = T.back && await UO_steam.picture(UO_backs.findIndex(b => b.id === UO.chosen(T, 'back', S)), w, h); // the background and the wheels of the theme in use
    if (back) x.drawImage(back, 0, 0); else if (T.back) { x.fillStyle = T.bar; x.fillRect(0, 0, w, h); } else { const sky = await picture('sky.webp'), z = h / sky.height; x.drawImage(sky, (w - sky.width * z) / 2, 0, sky.width * z, h); }
    x.fillStyle = T.veil || (T.gears ? 'rgba(14,7,3,.3)' : 'rgba(3,7,26,.3)'); x.fillRect(0, 0, w, h); if (wheels) x.drawImage(wheels.still(R, k, dx, dy, w, h, UO.chosen(T, 'bloom', S)), 0, 0);
    const url = URL.createObjectURL(new Blob([`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${R.view.join(' ')}" width="${vw * k}" height="${vh * k}">${R.svg}</svg>`], { type: 'image/svg+xml' })); try { x.drawImage(await picture(url), dx, dy, vw * k, vh * k); } finally { URL.revokeObjectURL(url); }
    const box = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), days = {}; box.style.cssText = 'position:fixed;width:0;height:0;visibility:hidden'; box.innerHTML = R.svg; document.body.append(box);
    try { box.querySelectorAll('.week').forEach((g, i) => g.querySelectorAll('.day').forEach(d => { const p = d.lastElementChild, l = p.getTotalLength(), m = l > 4 ? 8 : 1, a = [R.pos[i].x * k + dx, R.pos[i].y * k + dy, T.today[i ? 1 : 0] * k]; for (let j = 0; j <= m; j++) { const q = p.getPointAtLength(l * j / m); a.push(q.x * k + dx, q.y * k + dy); } days[d.dataset.date] = a.map(v => Math.round(v * 10) / 10); })); } finally { box.remove(); }
    return { picture: c.toDataURL('image/jpeg', .93).split(',')[1], days: { line: Math.round(k * 13) / 10, days } };
  };
})(window);
