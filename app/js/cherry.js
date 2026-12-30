// The four flowers of the Cherry theme, all painted here by hand, without any picture file. A petal is an outline (petal) and a way to paint
// every point inside it (its shader): wet watercolour, gouache, silk, or pearl with a light behind it.
(function (G) {
'use strict';
const { sin, cos, abs, min, max, exp, sqrt, floor, atan2, PI } = Math, hypot = (a, b) => sqrt(a * a + b * b), TAU = PI * 2, clamp = v => v < 0 ? 0 : v > 1 ? 1 : v, lerp = (a, b, t) => a + (b - a) * t, sm = (a, b, v) => { v = clamp((v - a) / (b - a)); return v * v * (3 - 2 * v); };
let seed = 1; const rnd = (a = 0, b = 1) => { seed = seed * 16807 % 2147483647; return a + seed / 2147483647 * (b - a); };
const NT = new Float32Array(16384), FT = new Float32Array(65536), ET = new Float32Array(1025);
/** soft noise 0..1 that comes again after m + 1 steps; the same in three sizes together (worked out once, by mix); and a quick exp(-v) */
const ns = (x, y, m = 127) => { const i = floor(x), j = floor(y), a = i & m, b = (j & m) * 128, c = i + 1 & m, d = (j + 1 & m) * 128; x -= i; y -= j; x *= x * (3 - 2 * x); y *= y * (3 - 2 * y); const p = NT[b + a], q = NT[d + a]; return (p + (NT[b + c] - p) * x) * (1 - y) + (q + (NT[d + c] - q) * x) * y; };
const mix = () => { if (ET[0]) return; seed = 4711; for (let i = 0; i < NT.length; i++) NT[i] = rnd(); for (let i = 0; i < 1025; i++) ET[i] = exp(-i / 128); for (let j = 0; j < 256; j++) for (let i = 0; i < 256; i++) { const x = i / 8, y = j / 8; FT[j * 256 + i] = ns(x, y, 31) * .55 + ns(x * 2, y * 2, 63) * .29 + ns(x * 4, y * 4) * .16; } }; // only when a cherry flower is shown for the first time
const fb = (x, y) => { x *= 8; y *= 8; const i = floor(x), j = floor(y), a = i & 255, b = (j & 255) << 8, c = i + 1 & 255, d = (j + 1 & 255) << 8, p = FT[b + a], q = FT[d + a]; x -= i; y -= j; return (p + (FT[b + c] - p) * x) * (1 - y) + (q + (FT[d + c] - q) * x) * y; };
const fall = v => v <= 0 ? 1 : v >= 8 ? 0 : ET[v * 128 | 0];
/** a row of colours as 256 steps, asked for with 0..1 */
const ramp = s => { const c = s.split(' ').map(h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16))), T = new Float32Array(768); for (let i = 0; i < 256; i++) { const t = i / 255 * (c.length - 1), k = min(c.length - 2, floor(t)); for (let j = 0; j < 3; j++) T[i * 3 + j] = lerp(c[k][j], c[k + 1][j], t - k); } return T; };
const F = new Float32Array(4), C = new Float32Array(4), ink = (T, v) => { const i = (v <= 0 ? 0 : v >= 1 ? 255 : v * 255 | 0) * 3; C[0] = T[i]; C[1] = T[i + 1]; C[2] = T[i + 2]; }, over = (r, g, b, a) => { C[0] += (r - C[0]) * a; C[1] += (g - C[1]) * a; C[2] += (b - C[2]) * a; };
const plain = (a, b, c) => { C[0] = a * 255; C[1] = b * 255; C[2] = c * 255; };
let S = 33, KEEP = new Map(), who = ''; // points for each millimetre; the shapes of this flower, which are the same for all three kinds of week: only their colours change
/** a picture made point by point. form(X, Y) puts three numbers 0..1 and the cover into F, tint(a, b, c) makes a colour C of them (C[3] is the cover). Y goes up. fine: less than 1 for soft things, which need fewer points */
function field(x, name, X0, Y0, X1, Y1, form, tint, fine = 1) {
  const m = x.getTransform(); S = min(70, hypot(m.a, m.b)) * fine; const w = Math.ceil((X1 - X0) * S), h = Math.ceil((Y1 - Y0) * S); let M = KEEP.get(name), i = 0;
  if (!M || M.length !== w * h * 4) { M = new Uint8ClampedArray(w * h * 4); for (let b = 0; b < h; b++) { const Y = Y1 - (b + .5) / S; for (let a = 0; a < w; a++, i += 4) { F[3] = 0; form(X0 + (a + .5) / S, Y); if (F[3] > 0) for (let j = 0; j < 4; j++) M[i + j] = F[j] * 255; } } KEEP.set(name, M); }
  const c = document.createElement('canvas'); c.width = w; c.height = h; const y = c.getContext('2d'), I = y.createImageData(w, h), D = I.data;
  for (i = 0; i < M.length; i += 4) if (M[i + 3]) { C[3] = M[i + 3] / 255; tint(M[i] / 255, M[i + 1] / 255, M[i + 2] / 255); D[i] = C[0]; D[i + 1] = C[1]; D[i + 2] = C[2]; D[i + 3] = C[3] * 255; }
  y.putImageData(I, 0, 0); return () => x.drawImage(c, X0, -Y1, w / S, h / S);
}
/** the outline of a cherry petal that points up: r0..r1 from the middle, w half its width, n the depth of the notch, ruf how wavy, bend how far the tip leans, even: both sides alike */
function outline({ r0 = .5, r1 = 5.8, w = 2.5, n = .1, ruf = .06, bend = 0, even = 0, fine = 0, top = .42 }) {
  const L = r1 - r0, cy = r0 + L * .56, N = 512, R = new Float32Array(N + 1), K = new Float32Array(N + 1), pts = [], s1 = rnd(0, 99);
  for (const s of [-1, 1]) { const j = even ? 1 : rnd(.93, 1.06), l = even ? 0 : rnd(-.03, .02), P = [[.10, 0], [.26, .13], [.98 * j, .26], [j, .60], [j, .80], [.80 * j, .985 + l], [top, 1 + l], [top * .55, 1.012 + l], [.10, 1 - n * .55], [0, 1 - n]];
    for (let k = 0; k < 9; k += 3) for (let i = 0; i < 26; i++) { const t = i / 26, u = 1 - t, q = d => u * u * u * P[k][d] + 3 * u * u * t * P[k + 1][d] + 3 * u * t * t * P[k + 2][d] + t * t * t * P[k + 3][d], X = s * q(0) * w, Y = r0 + q(1) * L - cy; pts.push([atan2(X, Y), hypot(X, Y)]); } }
  pts.sort((a, b) => a[0] - b[0]); let k = 0; const at = i => pts[(i % pts.length + pts.length) % pts.length], turn = i => floor(i / pts.length) * TAU;
  for (let i = 0; i <= N; i++) { const q = -PI + i / N * TAU; while (k < pts.length && pts[k][0] < q) k++; const a = at(k - 1), b = at(k), qa = a[0] + turn(k - 1), qb = b[0] + turn(k), t = clamp((q - qa) / (qb - qa || 1)), up = .25 + .75 * sm(-.5, .8, cos(q)); R[i] = lerp(a[1], b[1], t) + ruf * up * (2 * fb(cos(q) * 2.2 + s1, sin(q) * 2.2 + s1) - 1) * 1.6 + fine * up * up * (ns(q * 7 + s1, 3) - .5); }
  R[N] = R[0]; for (let i = 0; i <= N; i++) { const s = (R[(i + 1) % N] - R[(i + N - 1) % N]) / (2 * TAU / N) / R[i]; K[i] = 1 / Math.sqrt(1 + s * s); }
  return { r0, r1, w, L, cy, R, K, bend, s: rnd(0, 90) };
}
/** a petal as a field. form(d = how far inside the edge, X, Y, v = 0 at the foot 1 at the tip, u = -1..1 across, q = angle around the petal, s = its own number) */
function petal(x, name, o, form, tint, fine = .74) {
  const { r0, r1, w, L, cy, R, K, bend, s } = o, b = abs(bend);
  return field(x, name, -w * 1.16 - b, r0 - .1, w * 1.16 + b, r1 + .25, (X, Y) => { const v = (Y - r0) / L; X -= bend * v * v; const q = atan2(X, Y - cy), r = hypot(X, Y - cy), i = (q + PI) / TAU * 512, j = min(511, i | 0), t = i - j, d = (R[j] + (R[j + 1] - R[j]) * t - r) * (K[j] + (K[j + 1] - K[j]) * t); if (d < -.2) return; const z = 1 - clamp(v / .62); F[3] = clamp(d * S + .5); form(d, X, Y, clamp(v), X / (w * (.10 + .90 * (1 - z * z * (.6 + .4 * z)))), q, s); }, tint, fine);
}
const spin = (x, a, f, c, b, y = 0) => { x.save(); x.rotate(a); if (c) { x.shadowColor = c; x.shadowBlur = b; x.shadowOffsetY = y; } f(); x.restore(); };
/** a thread from r0 to r1 at angle a (0 = up), bowed; gives back where it ends */
function thread(x, a, r0, r1, bow, w, c) { const X = sin(a + bow) * r1, Y = -cos(a + bow) * r1; x.beginPath(); x.moveTo(sin(a) * r0, -cos(a) * r0); x.quadraticCurveTo(sin(a - bow * .2) * r1 * .62, -cos(a - bow * .2) * r1 * .62, X, Y); x.strokeStyle = c; x.lineWidth = w; x.stroke(); return [X, Y]; }
const dot = (x, [X, Y], a, r, q, c) => { x.beginPath(); x.ellipse(X, Y, r, r * q, a, 0, 7); x.fillStyle = c; x.fill(); }, glow = (x, r, ...c) => { const g = x.createRadialGradient(0, 0, 0, 0, 0, r); c.forEach((q, i) => g.addColorStop(i / (c.length - 1), q)); x.fillStyle = g; x.beginPath(); x.arc(0, 0, r, 0, 7); x.fill(); };

/** the dark ground under a flower, out to the middle of the ring of days */
const pool = (x, c) => { x.beginPath(); x.arc(0, 0, 5.95, 0, 7); x.fillStyle = c; x.fill(); };

// ---------- Ink and Water: wet colour that dries darker at its edges, and a thin pen line that does not quite follow it ----------
const WET = [ // colour from thin to thick, how much colour, the stain behind, pen, threads, their tips
  { c: ramp('#fff6f4 #ffc4ce #f4708f #d43866 #96184a'), k: .36, m: .72, tip: .34, g: ramp('#a83c66 #7c2350 #561038 #360822'), ga: .96, pen: [70, 10, 36], s: '#ffeceb', t: ['#7a2a10', '#ffc247'] },
  { c: ramp('#fffdfb #fff0f0 #ffd0d9 #f590aa #d4527c'), k: .11, m: .90, tip: .20, g: ramp('#e07c9a #c44a74 #9c2856 #6c1440'), ga: .92, pen: [104, 26, 52], s: '#c02a56', t: ['#7a2a10', '#ffb52e'] },
  { c: ramp('#fdf7ff #e2caFA #b684ea #8450cc #4f2494'), k: .30, m: .74, tip: .32, g: ramp('#7c50bc #5a3296 #3c1a70 #260e4e'), ga: .96, pen: [44, 14, 84], s: '#fbeaff', t: ['#5a2a4a', '#ffd257'] }];
function wash(x, K) { field(x, 'wash', -6.3, -6.3, 6.3, 6.3, (X, Y) => { const r = hypot(X, Y); if (r > 6.3) return; const n = fb(X * .55 + 40, Y * .55 + 7), d = 5.75 + (n - .5) * 1.1 + .25 * (ns(X * 2.4 + 50, Y * 2.4 + 50) - .5) - r; if (d < -.05) return; F[0] = .10 + .55 * n + .32 * fall(d / .10) + .25 * fall((r - 1) / 2.2) + .10 * (ns(X * 9 + 90, Y * 9 + 90) - .5); F[3] = clamp(d * S * .5 + .5) * (.80 + .20 * fall(d / .3)); }, a => { ink(K.g, a); C[3] *= K.ga; }, .4)(); }
function wet(x, K, name, a, o) {
  const thick = rnd(-.08, .10), side = rnd(-.14, .14);
  spin(x, a, petal(x, name, o, (d, X, Y, v, u, q, s) => {
    const n = fb(X * .42 + s, Y * .42 + s), m = fb(X * 1.5 + s + 9, Y * 1.5), run = n - .50 + .16 * (m - .5), e = d + .06 * (m - .5), qx = cos(q), qy = sin(q), dry = sm(.60, .74, ns(qx * 1.9 + s + 40, qy * 1.9 + 60)) * sm(.34, .16, d + .3 * (m - .5)); // here the brush left the paper white
    let k = thick + side * u + .60 * fall(v * 3.2) + 1.05 * (n - .42) + .26 * fall(e / .07) + .22 * fall(e / .40) * (.3 + m) + (run > 0 ? .17 * fall(run * 26) : 0); // a second drop pushed the colour away: a dark line, soft on one side only
    k += .09 * fall(abs(sin(u * 9.5 + (m - .5) * 1.6)) * 7) * (1 - v * .7) + .07 * (ns(X * 13 + s, Y * 13 + 40) - .5); k -= dry * .9; F[0] = k * .5 + .25;
    const i = d - .07 - .22 * (ns(qx * 3 + s, qy * 3 + 8) - .5), w = .012 + .070 * ns(qx * 5 + 60, qy * 5 + s), l = clamp((w - abs(i)) * S * .8 + .5) * sm(.20, .40, ns(qx * 4.2 + s + 20, qy * 4.2 + 9)), c = clamp((.026 - abs(X - .10 * sin(Y * 1.4 + s))) * S + .5) * sm(.62, .78, v) * sm(.02, .2, d) * .5; F[1] = max(l * .85, c); F[2] = v; F[3] = max(F[3], F[1]);
  }, (k, p, v) => { ink(K.c, (k * 2 - .5) * K.m + K.k - K.tip * sm(.5, 1, v)); over(K.pen[0], K.pen[1], K.pen[2], p); }), 'rgba(60,6,34,.42)', 9, 2);
}
function stamens(x, K, n, r0, r1) { for (let i = 0; i < n; i++) { const a = i / n * TAU + rnd(-.09, .09), l = i % 2 ? rnd(r1 * .84, r1) : rnd(r1 * .60, r1 * .78), b = rnd(-.16, .16); thread(x, a, r0, l, b, .17, 'rgba(70,8,34,.35)'); const p = thread(x, a, r0, l, b, .095, K.s); dot(x, p, a + 1, .21, .74, K.t[0]); dot(x, p, a + 1, .145, .70, K.t[1]); } }

// ---------- Coral Heart: thick flat gouache, one stroke of the brush beside the other ----------
const GOU = [ // colour from dark to white, how light, heart, threads, tips, shadow
  { c: ramp('#8e0f28 #c42a3c #ee5a5c #ff8d84 #ffb9ae #ffe0d8'), k: .62, h: ramp('#4a0416 #7a0a22 #b31c34 #e04a4c'), s: '#7a0a22', t: '#4a0416', g: 'rgba(74,6,36,.88)' },
  { c: ramp('#b5203a #ee6a68 #ffaea4 #ffd9d1 #fff3ec #ffffff'), k: .72, h: ramp('#5a0618 #930f28 #cc2e3e #f06a62'), s: '#8e1028', t: '#5a0618', g: 'rgba(140,14,54,.80)' },
  { c: ramp('#4a1c94 #7a44cc #a878ea #cda6f8 #e8d2ff #fbf2ff'), k: .60, h: ramp('#220850 #42148a #6e34c0 #a070e8'), s: '#42148a', t: '#220850', g: 'rgba(44,12,92,.86)' }];
function gouache(x, K, name, a, o) {
  const lit = rnd(-.05, .05); spin(x, a, petal(x, name, o, (d, X, Y, v, u, q, s) => {
    const b = fb(u * 5 + s, v * 1.5 + s), h = ns(u * 17 + s + 30, v * 2.6 + s); // the brush runs from the foot to the rim
    let k = lit + .30 * u + .70 * (b - .5) - .72 * fall((v - .10 - .22 * (b - .3)) * 4.2) + .16 * sm(.55, .95, v); k += .20 * sm(.30, .10, d + .15 * (b - .5)) * sm(-.4, .3, u) - .20 * sm(.32, .12, d + .2 * (h - .5)) * sm(.1, -.5, u); F[0] = k * .5 + .5; F[1] = h; },
  (k, h) => { const t = (k * 2 - 1 + K.k) * 6 + .55 * (h - .5), f = floor(t); ink(K.c, (f + sm(.40, .60, t - f)) / 6 + .035 * (h - .5)); }), 'rgba(70,4,24,.50)', 9, 2);
}
function core(x, K) { field(x, 'core', -2.6, -2.6, 2.6, 2.6, (X, Y) => { const r = hypot(X, Y), q = atan2(X, Y), n = ns(cos(q) * 9 + 20, sin(q) * 9 + 20), d = 1.55 + .30 * cos(q * 5) + .9 * (n - .5) - r; if (d < -.05) return; F[3] = clamp(d * S * .6 + .5); F[0] = .62 * r / 1.5 + .5 * (ns(cos(q) * 6 + 40, r * 2 + sin(q) * 6 + 40) - .5); }, a => ink(K.h, a))(); }

// ---------- Eightfold: silk petals in four crowded rings ----------
const SILK = [
  { c: ramp('#5e0a34 #9c1a50 #d83f78 #f57fa4 #ffb6c8 #ffe6ea'), k: .0, dark: 'rgba(70,2,34,.66)', g: 'rgba(76,4,42,.88)' },
  { c: ramp('#a83a68 #e07a9c #f9adc2 #ffd3dc #fff0f1 #ffffff'), k: .06, dark: 'rgba(120,20,62,.64)', g: 'rgba(150,36,82,.80)' },
  { c: ramp('#2c0f66 #5a2aa8 #8f5cd8 #bd92f2 #dfc6fd #f8eeff'), k: .0, dark: 'rgba(34,6,84,.62)', g: 'rgba(40,12,92,.86)' }];
function whorl(x, K, name, n, o, light, turn = 0) {
  const P = [0, 1, 2].map(i => petal(x, name + i, outline(o), (d, X, Y, v, u, q, s) => { const m = fb(X * 1.1 + s, Y * .5), f = sin(u * 6.5 + s + 2.2 * m) * sm(.25, .95, v), e = fall(d / .11); F[0] = .80 * v ** 1.5 + .10 * f + .20 * (m - .5) + .18 * e * v - .10 * fall(abs(d - .30) / .16) * v - .05 * fall(abs(sin(u * 12 + s)) * 5) * (1 - v * .6) + .1; }, k => ink(K.c, k - .1 + K.k + light + (i - 1) * .04), .68));
  const J = P.concat(P, P).map(() => rnd(-.07, .07)); for (const odd of [0, 1]) for (let i = odd; i < n; i += 2) spin(x, turn + i * TAU / n + J[i], P[(i + odd * 2) % 3], K.dark, 14, 4);
}

// ---------- Moonlit: petals of thin pearl; where two lie over each other more light stays inside ----------
const PEARL = [
  { c: ramp('#c22a72 #f0609c #ff9cc0 #ffd0e0 #fff4f8'), n: 'rgba(52,8,62,.90)', l: 'rgba(255,150,190,', s: '#ffe2ec' },
  { c: ramp('#a09cf0 #d0c4fa #f2e2f8 #fff6f8 #ffffff'), n: 'rgba(34,24,92,.88)', l: 'rgba(214,220,255,', s: '#fff6e0' },
  { c: ramp('#5c1ed0 #8a4cf0 #b684ff #dabfff #f8eeff'), n: 'rgba(28,6,84,.90)', l: 'rgba(190,140,255,', s: '#f6e6ff' }];
function pearl(x, K, name, a, o, al, g) {
  const c = cos(a), sn = sin(a); spin(x, a, petal(x, name, o, (d, X, Y, v, u, q, s) => { const m = fb(X * .45 + s, Y * .45), e = fall(d / .10), h = fall(d / .55), vein = fall(abs(sin(u * 8 + (m - .5) * 1.5)) * 12) * (1 - v * .5);
    if (g) { const nx = u * .7 + (m - .5) * 1.4, ny = (v - .5) * .8 + (fb(X + 5, Y + s) - .5); F[0] = .5 + .47 * max(-1, min(1, nx * c + ny * sn)); F[1] = .5 - .47 * max(-1, min(1, ny * c - nx * sn)); F[2] = .47 * (.4 + .6 * m) * sm(0, .5, d) + .35 * e; return; }
    F[0] = .16 + .55 * m + .34 * h + .55 * fall(v * 3) + .15 * vein; F[1] = m; F[3] *= clamp(al * (.50 + .30 * m + .5 * h * h + .16 * vein + .35 * fall(v * 3)) + .7 * e * min(1, al)); },
  g ? plain : (k, m) => { ink(K.c, k); over(150 + 105 * sin(m * 14 + 1), 225, 255, .17 * sm(.42, .75, m)); }, g || al < .5 ? .4 : .7));
}

const five = (x, o, which, f) => { const P = [0, 1, 2, 3, 4].map(() => [outline(o), rnd(-.05, .05)]); for (const i of which) f(i, i * TAU / 5 + (o.even ? 0 : P[i][1]), P[i][0]); };
/** the shapes are kept while the three kinds of one flower are painted, then forgotten */
const flower = (o, draw) => ({ size: 7.8, kinds: 3, ...o, draw(x, l, k) { mix(); if (who !== o.id) KEEP.clear(); who = o.id; draw(x, l, k); if (k === 2 && l === o.layers.length - 1) KEEP.clear(); } });
(G.UO_blooms ||= []).push(
flower({ id: 'somei', name: 'Ink and Water', about: 'Wet colour on paper, and a thin line of ink around it. The colour dried darker at the edges.',
  layers: [{ sway: .02 }, { sway: .05, open: [.94, 1.06], twist: -.05, lean: .10 }, { sway: -.045, open: [.93, 1.07], twist: .07, lean: .22 }, { sway: .08, open: [.88, 1.24], twist: .30, lean: .34 }] },
  (x, l, k) => { const K = WET[k], o = { r0: .35, r1: 5.85, w: 2.62, n: .13, ruf: .10 }; seed = 311; if (l === 0) wash(x, K); if (l === 1 || l === 2) five(x, o, l === 1 ? [2, 3, 0] : [1, 4], (i, a, p) => wet(x, K, 'p' + i, a, p)); if (l === 3) stamens(x, K, 21, .5, 3.35); }),
flower({ id: 'coral', name: 'Coral Heart', about: 'White and coral, one stroke of thick paint beside the other. Long stamens fan out of a dark red heart.',
  layers: [{ sway: .04, open: [.94, 1.06], twist: -.06, lean: .10 }, { sway: -.04, open: [.93, 1.05], twist: .08, lean: .20 }, { sway: .07, open: [.86, 1.26], twist: .36, lean: .34 }] },
  (x, l, k) => { const K = GOU[k], o = { r0: .4, r1: 5.72, w: 2.33, n: .15, ruf: .05, bend: .75, top: .50 }; seed = 77; if (l === 0) pool(x, K.g); if (l < 2) five(x, o, l ? [1, 4] : [2, 3, 0], (i, a, p) => gouache(x, K, 'p' + i, a, p)); else { core(x, K);
      for (let i = 0; i < 27; i++) { const a = i / 27 * TAU + rnd(-.08, .08), r = i % 3 === 1 ? rnd(2.5, 2.9) : rnd(3.2, 4.0), p = thread(x, a, 1, r, rnd(-.14, .14), .10, K.s); dot(x, p, a, .19, .85, K.t); if (i % 3 === 0) dot(x, p, a, .10, .85, '#ffcf6a'); } } }),
flower({ id: 'yae', name: 'Eightfold', about: 'The full cherry flower of late April. Ring after ring of silk petals opens under your hand.',
  layers: [{ sway: .03, open: [.96, 1.07], twist: -.08, lean: .06 }, { sway: -.04, open: [.94, 1.10], twist: .14, lean: .14 }, { sway: .05, open: [.90, 1.18], twist: -.24, lean: .24 }, { sway: -.07, open: [.80, 1.30], twist: .40, lean: .36 }] },
  (x, l, k) => { const K = SILK[k], q = { n: .11, ruf: .12, fine: .05 + l * .07, top: .46 }; seed = 500 + l * 17; if (l === 0) pool(x, K.g);
    const [n, r0, r1, w, light, turn] = [[7, .8, 5.8, 2.45, .06, 0], [6, .6, 4.65, 2.35, .03, .45], [5, .5, 3.5, 2.05, -.02, .2], [5, .3, 2.4, 1.35, -.10, .8]][l]; whorl(x, K, 'w' + l, n, { ...q, r0, r1, w }, light, turn); }),
flower({ id: 'moonlit', name: 'Moonlit', about: 'Petals as thin as breath, and the moon is inside them.',
  layers: [{}, { sway: -.05, open: [.95, 1.16], twist: -.30, lean: .06 }, { sway: .05, open: [.95, 1.08], twist: .14, lean: .16 }, { sway: .05, open: [.95, 1.08], twist: .14, lean: .16, gleam: 1 }, { sway: .09, open: [.86, 1.26], twist: .34, lean: .30 }] },
  (x, l, k) => { const K = PEARL[k], o = { r0: .3, r1: 5.8, w: 2.4, n: .15, ruf: .08 }, all = [0, 2, 4, 1, 3]; seed = 640;
    if (l === 0) { pool(x, K.n); glow(x, 5.4, K.l + '.75)', K.l + '.30)', K.l + '0)'); } if (l === 1) five(x, { ...o, w: 2, r1: 5.1 }, all, (i, a, p) => pearl(x, K, 'b' + i, a + PI / 5, p, .16)); if (l === 2 || l === 3) five(x, o, all, (i, a, p) => pearl(x, K, l + 'p' + i, a, p, 1.05, l === 3));
    if (l === 4) { glow(x, 2.6, 'rgba(255,250,230,.95)', 'rgba(255,240,220,.45)', 'rgba(255,240,230,0)'); for (let i = 0; i < 18; i++) { const a = i / 18 * TAU + rnd(-.1, .1), p = thread(x, a, .6, i % 2 ? rnd(2.9, 3.4) : rnd(2.1, 2.6), rnd(-.2, .2), .07, K.s); x.save(); x.translate(...p); glow(x, .42, 'rgba(255,236,170,.95)', 'rgba(255,226,160,.25)', 'rgba(255,220,160,0)'); dot(x, [0, 0], 0, .13, 1, '#fffbe6'); x.restore(); } } }));
})(window);
