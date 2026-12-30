// The spider lily from straight above, made to read when it is small: slim ribbons with dark gaps, curling away from each other, and long bowed stamens.
(function () {
const C = [ // deep, body, light, rim | stamen, its light | anther
  { p: ['#5c0212', '#c40d22', '#ff4a3f', '#ff9a86'], s: ['#d3142a', '#ff7a6c'], a: ['#5a2c08', '#f0b13c'] },
  { p: ['#7a0d10', '#ea3022', '#ff7a55', '#ffd0b4'], s: ['#ee4430', '#ffb494'], a: ['#5a2c08', '#ffd066'] },
  { p: ['#3a1466', '#8f4fd0', '#c99af5', '#f3e2ff'], s: ['#a468e0', '#ead2ff'], a: ['#4a2c10', '#ffe08a'] }];
let seed = 5; const rnd = (a, b) => { seed = seed * 16807 % 2147483647; return a + seed / 2147483647 * (b - a); }, TAU = Math.PI * 2;
/** one ribbon: goes out at angle a, then rolls to its side at the end */
function ribbon(x, K, a, len, wide, side, hook, start = .35) {
  const N = 46, mid = [], L = [], R = []; let X = Math.cos(a) * start, Y = Math.sin(a) * start; const f = rnd(4.6, 6), ph = rnd(0, 6), lean = rnd(.12, .3);
  for (let n = 0; n <= N; n++) { const t = n / N, h = a + side * (-lean * .6 + lean * 2 * t + hook * Math.max(0, (t - .52) / .48) ** 1.5), w = wide * .5 * (.30 + .70 * Math.min(1, t * 2.4)) * Math.min(1, (1 - t) * 2.1) ** .75, ruf = .16 * wide * Math.min(1, t * 3) * (1 - t * .6), nx = -Math.sin(h), ny = Math.cos(h), l = w + ruf * Math.sin(t * f * TAU + ph), r = w + ruf * Math.sin(t * f * TAU + ph + 2.4);
    mid.push([X, Y]); L.push([X + nx * l, Y + ny * l]); R.push([X - nx * r, Y - ny * r]); X += Math.cos(h) * len / N; Y += Math.sin(h) * len / N; }
  const path = pts => { x.beginPath(); pts.forEach((p, i) => i ? x.lineTo(...p) : x.moveTo(...p)); }, all = [...L, ...[...R].reverse()];
  x.save(); x.shadowColor = 'rgba(8,0,4,.9)'; x.shadowBlur = 9; x.shadowOffsetY = 2; path(all); x.closePath(); x.fillStyle = K.p[0]; x.fill(); x.restore();
  const g = x.createRadialGradient(0, 0, .4, 0, 0, 5.9); g.addColorStop(0, K.p[0]); g.addColorStop(.34, K.p[1]); g.addColorStop(.8, K.p[2]); g.addColorStop(1, K.p[2]); path(all); x.closePath(); x.fillStyle = g; x.fill();
  x.save(); path(all); x.closePath(); x.clip(); path(side > 0 ? R : L); x.strokeStyle = K.p[0]; x.globalAlpha = .75; x.lineWidth = wide * .42; x.stroke(); // the side that rolls under lies in shadow
  path(side > 0 ? L : R); x.strokeStyle = K.p[3]; x.globalAlpha = .85; x.lineWidth = wide * .20; x.stroke(); path(mid); x.strokeStyle = K.p[3]; x.globalAlpha = .5; x.lineWidth = .07; x.stroke();
  for (let n = 5; n < N - 5; n += 2) { x.beginPath(); x.moveTo(...mid[n]); x.lineTo(...L[n + 3]); x.moveTo(...mid[n]); x.lineTo(...R[n + 3]); x.strokeStyle = K.p[0]; x.globalAlpha = .22; x.lineWidth = .06; x.stroke(); } x.restore();
}
function hair(x, K, a, len, bow, w) { // a stamen, bowed, with its anther lying across the tip
  let X = Math.cos(a) * .4, Y = Math.sin(a) * .4, h = a; const pts = []; for (let n = 0; n <= 30; n++) { pts.push([X, Y]); const t = n / 30; h = a - bow * .45 + bow * (t * .8 + .9 * t ** 4); X += Math.cos(h) * len / 30; Y += Math.sin(h) * len / 30; }
  for (const [c, q, d] of [['rgba(10,0,5,.75)', w * 2.1, 0], [K.s[0], w, 0], [K.s[1], w * .4, -.03]]) { x.beginPath(); pts.forEach((p, i) => i ? x.lineTo(p[0] + d, p[1] + d) : x.moveTo(p[0] + d, p[1] + d)); x.strokeStyle = c; x.lineWidth = q; x.stroke(); }
  x.save(); x.translate(...pts[30]); x.rotate(h + 1.2); x.beginPath(); x.ellipse(0, 0, .5, .26, 0, 0, 7); x.fillStyle = K.a[1]; x.fill(); x.strokeStyle = K.a[0]; x.lineWidth = .1; x.stroke(); x.restore();
}
window.UO_lily = { id: 'lily2', name: 'Open spider lily', size: 10, theme: { ring: 3.05, ray: [7.7, 8.9], today: [9.9, 9.7], clear: 8.6, starSize: 1.75 }, kinds: 3, layers: [{ sway: .06, open: [.93, 1.04], twist: -.12 }, { sway: -.03, open: [.93, 1.08], twist: .08, lean: .12 }, { sway: .04, open: [.84, 1.12], twist: -.14, lean: .25 }, { sway: .07, open: [.92, 1.05], twist: .18, lean: .35 }],
  draw(x, layer, kind) { const K = C[kind]; seed = 77 + layer * 31;
    if (layer === 0) { const g = x.createRadialGradient(0, 0, 2, 0, 0, 7); g.addColorStop(0, 'rgba(6,0,4,.85)'); g.addColorStop(.8, 'rgba(6,0,4,.5)'); g.addColorStop(1, 'rgba(6,0,4,0)'); x.fillStyle = g; x.beginPath(); x.arc(0, 0, 7, 0, 7); x.fill(); for (let i = 0; i < 12; i++) hair(x, K, (i + .5) * TAU / 12 + rnd(-.08, .08), rnd(9.0, 9.6), i % 2 ? .85 : -.85, .24); }
    if (layer === 1) for (const s of [1, -1]) for (let i = 0; i < 6; i++) ribbon(x, K, i * TAU / 6 + s * .20 + rnd(-.05, .05), rnd(8.2, 8.9), 1.05, s, 3.0);
    if (layer === 2) for (let i = 0; i < 6; i++) ribbon(x, K, (i + .5) * TAU / 6 + rnd(-.08, .08), rnd(6.2, 6.8), .95, i % 2 ? 1 : -1, 2.8);
    if (layer === 3) { for (let i = 0; i < 6; i++) hair(x, K, i * TAU / 6 + .25 + rnd(-.1, .1), rnd(8.8, 9.3), i % 2 ? 1.0 : -1.0, .24); const g = x.createRadialGradient(0, 0, 0, 0, 0, 1.1); g.addColorStop(0, kind === 2 ? '#f6e6a0' : '#b7c24a'); g.addColorStop(.6, K.p[1]); g.addColorStop(1, K.p[0]); x.fillStyle = g; x.beginPath(); x.arc(0, 0, .8, 0, 7); x.fill(); }
  } };
})();
