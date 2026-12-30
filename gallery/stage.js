// Shared by bench.html and the gallery: shows a set (UO_set) as a living calendar. UO_stage.show(back, bloom)
(async function () {
  const $ = id => document.getElementById(id), set = UO_set, P = new URLSearchParams(location.search);
  set.backs.forEach(b => UO_backs.push(b)); (set.blooms || []).forEach(b => UO_blooms.push(b));
  const BASE = Object.assign({}, UO.THEMES[1], { gears: undefined, metal: undefined }), T = Object.assign({}, BASE, set.theme); UO.THEMES.push(T);
  const bg = UO_steam($('back')), bl = UO_bloom($('blooms')); let R, last = 0, cur = [0, 0];
  const done = {}; for (let d = Date.UTC(2027, 0, 1); d < Date.UTC(2027, 1, 24); d += 864e5) { const w = Math.floor((d - Date.UTC(2027, 0, 3)) / 6048e5); if ([0, 1, 3, 4, 6].includes(w) || (w === 2 && (d / 864e5) % 2 === 0)) done[new Date(d).toISOString().slice(0, 10)] = 1; } // some marked days
  function layout() {
    const portrait = innerHeight > innerWidth * 1.1, B = set.blooms[cur[1]]; for (const k in T) delete T[k]; Object.assign(T, BASE, set.theme, B.theme || {}, set.backs[cur[0]].theme || {}, { bloom: B.id });
    R = UO.render(2027, { font: UO_FONT, theme: UO.THEMES.length - 1, done: P.has('plain') ? {} : done, title: null, portrait, legend: false, gears: false });
    $('cal').setAttribute('viewBox', R.view.join(' ')); $('cal').innerHTML = R.svg; const [vx, vy, vw, vh] = R.view, s = Math.min(innerWidth / vw, innerHeight / vh); X.scale = s; X.at = i => [(R.pos[i].x - vx) * s + (innerWidth - vw * s) / 2, (R.pos[i].y - vy) * s + (innerHeight - vh * s) / 2];
    bl.use(B); bl.resize(innerWidth, innerHeight, Math.min(2, Math.max(1.5, devicePixelRatio || 1))); bl.camera({ x: 0, y: 0, k: 1, px: 0, py: 0, turn: 0 }); bl.set(R.blooms, s, (innerWidth - vw * s) / 2 - vx * s, (innerHeight - vh * s) / 2 - vy * s); bg.resize();
  }
  const X = window.UO_stage = { set, bg, bl, T, get cur() { return cur; }, get R() { return R; }, paused: false,
    async show(back = cur[0], bloom = cur[1]) { cur = [back, bloom]; layout(); await bg.set(UO_backs.length - set.backs.length + back); if (cur[0] === back && cur[1] === bloom) { layout(); X.shown = cur.join(); } },
    lines(host, text, cap = 10) { const t = UO.lettering(UO_FONT, text, cap); host.innerHTML = `<svg role="img" aria-label="${text.replace(/[<&"]/g, '')}" viewBox="-1.5 -13 ${t.w + 3} 18">${UO.word(UO_FONT, text, 0, 0, cap, 'start', { fill: T.letter.fill, stroke: T.letter.title, dark: T.letterDark, border: .95 })}</svg>`; } };
  const area = $('stage'), hit = e => { const g = e.target.closest?.('.week'); return g ? +g.dataset.week : -1; };
  area.addEventListener('pointermove', e => { bg.move(e.clientX, e.clientY); bl.hand(e.clientX, e.clientY); });
  area.addEventListener('pointerdown', e => { bg.move(e.clientX, e.clientY); bg.touch(e.clientX, e.clientY); bl.hand(e.clientX, e.clientY); bl.held = hit(e); });
  for (const t of ['pointerup', 'pointercancel']) addEventListener(t, () => { bg.lift(); bl.held = -1; }); area.addEventListener('pointerleave', () => { bg.rest(); bl.hand(); });
  addEventListener('resize', layout);
  requestAnimationFrame(function loop(t) { if (!document.hidden && !X.paused && t - last > 15) { bg.draw(t / 1000); bl.step(t / 1000, true); if (bl.dirty) bl.paint(); last = t; } requestAnimationFrame(loop); });
  addEventListener('error', e => { X.error = e.message; }); addEventListener('unhandledrejection', e => { X.error = String(e.reason?.message || e.reason); console.error(e.reason); });
  await X.show(+P.get('back') || 0, +P.get('bloom') || 0); if (P.has('nocal')) { $('cal').style.display = 'none'; } if (P.has('noblooms')) $('blooms').style.display = 'none'; X.ready = true;
})();
