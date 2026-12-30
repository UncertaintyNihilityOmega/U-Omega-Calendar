// Golden Crest, the cherry flower that was not chosen for the app (2026-12-30). The tools at the top are the ones of app/js/cherry.js.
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

// ---------- Golden Crest: enamel between gold threads, on lacquer ----------
const KEY = [-.56, .72], GOLD = ramp('#3a1604 #7d4310 #c98a2a #f3c65e #fff0b4 #ffffff'), LAC = [
  { e: ramp('#7d0c3a #c01f54 #e8487a #ff86a4'), d: ramp('#12040c #2a0a1c #4a1430') },
  { e: ramp('#f2a2b4 #ffcfd6 #ffe9e6 #fffaf4'), d: ramp('#5c0c26 #8c1a3c #b83258') },
  { e: ramp('#4c1c9c #7c40cc #a874ec #d4b0ff'), d: ramp('#0c0626 #1c1048 #342070') }];
/** gold thread: n = which way its round side looks here, a = its cover. It keeps how light it is, or for the gleam (g) the direction itself */
const gild = (nx, ny, a, g, b = 1) => { if (a <= 0) return; if (g) { F[0] = .5 + .47 * nx; F[1] = .5 - .47 * ny; F[2] = .78 * b; F[3] = max(F[3], a); return; } F[2] = lerp(F[2], .50 + .48 * (nx * KEY[0] + ny * KEY[1]), F[1] > 0 ? a : 1); F[1] = max(F[1], a); F[3] = max(F[3], a); };
const goldOn = (a, l) => { const r = C[0], g = C[1], b = C[2], c = C[3]; ink(GOLD, l); const R = C[0], Q = C[1], Z = C[2]; C[0] = r; C[1] = g; C[2] = b; over(R, Q, Z, a); C[3] = c; };
function lacquer(x, K) { spin(x, 0, field(x, 'disc', -6, -6, 6, 6, (X, Y) => { const r = hypot(X, Y), d = 5.88 - r; if (d < -.05) return; F[3] = clamp(d * S + .5); F[0] = .42 + .40 * (X * KEY[0] + Y * KEY[1]) / 6 - .35 * fall(d / .4); // waves of the sea in thin gold
    let w = 0; const f = floor(Y / .8); for (let j = -5; j <= 5; j++) { const cy = (f - j) * .8, k = f - j & 1, cx = (floor(X / 1.6 + k * .5) + .5 - k * .5) * 1.6, q = hypot(X - cx, Y - cy); if (q < 1.05 && Y > cy) { for (const R of [.99, .66, .33]) w = max(w, clamp((.035 - abs(q - R)) * S + .5)); break; } } F[1] = w; }, (a, w) => { ink(K.d, a); over(214, 158, 78, w * .42); }, .6), 'rgba(30,2,18,.55)', 12, 2); }
function enamel(x, K, name, a, o, g) {
  const c = cos(a), s = sin(a); spin(x, a, petal(x, name, o, (d, X, Y, v, u, q) => { F[0] = .12 + .86 * v ** 1.1 + .05 * sin(u * 26) * (1 - v) + .10 * (1 - abs(u)) - .22 * fall(abs(d - .27) / .10); F[1] = F[2] = 0; if (g) F[3] = 0;
    const w = .15, t = (d - w) / w; if (abs(t) < 1.15) { const nx = -sin(q) * t, ny = -cos(q) * t; gild(nx * c + ny * s, -nx * s + ny * c, clamp((w - abs(d - w)) * S + .5), g); }
    for (let i = -1; i < 2; i++) { const e = X - i * .336 * o.w * (.10 + .90 * v), l = i ? .60 : .74; if (abs(e) < .09) gild(e * 18 * c, -e * 18 * s, clamp((.050 - abs(e)) * S + .5) * sm(l, l - .02, v) * .9, g, .8); } },
  g ? plain : (k, a, l) => { ink(K.e, k); goldOn(a, l); }, g ? .42 : .8), g ? 0 : 'rgba(16,0,10,.62)', 10, 2);
}
function crown(x, g) { field(x, 'crown' + g, -3.4, -3.4, 3.4, 3.4, (X, Y) => { const r = hypot(X, Y); if (r > 3.4) return; const q = atan2(X, Y) + TAU, k = floor(q / (TAU / 15) + .5), a = q - k * TAU / 15, l = k % 3 ? 2.35 : 2.95, X1 = r * sin(a), Y1 = r * cos(a), w = .075, h = .24, dd = hypot(X1, Y1 - l), b = k * TAU / 15, c = cos(b), s = sin(b); F[1] = F[2] = 0;
    if (!g) F[3] = max(clamp((.15 - abs(X1)) * S + .5) * (Y1 < l ? 1 : 0), clamp((h + .08 - dd) * S + .5)) * .8;
    if (Y1 < l && Y1 > .3 && abs(X1) < .11) gild(X1 / w * c, -X1 / w * s, clamp((w - abs(X1)) * S + .5), g, .8); if (dd < h + .03) { const nx = X1 / h, ny = (Y1 - l) / h; gild(nx * c + ny * s, -nx * s + ny * c, clamp((h - dd) * S + .5), g); }
    const t = (r - 1.05) / .16; if (abs(t) < 1.2) gild(X / r * t, Y / r * t, clamp((1 - abs(t)) * .16 * S + .5), g); }, g ? plain : (k, a, l) => { C[0] = 40; C[1] = 4; C[2] = 20; goldOn(a, l); }, g ? .6 : 1)(); }

const five = (x, o, which, f) => { const P = [0, 1, 2, 3, 4].map(() => [outline(o), rnd(-.05, .05)]); for (const i of which) f(i, i * TAU / 5 + (o.even ? 0 : P[i][1]), P[i][0]); };
/** the shapes are kept while the three kinds of one flower are painted, then forgotten */
const flower = (o, draw) => ({ size: 7.8, kinds: 3, ...o, draw(x, l, k) { mix(); if (who !== o.id) KEEP.clear(); who = o.id; draw(x, l, k); if (k === 2 && l === o.layers.length - 1) KEEP.clear(); } });
(G.UO_blooms ||= []).push(
flower({ id: 'crest', name: 'Golden Crest', about: 'The old crest of the cherry flower: enamel between gold threads, on lacquer with waves.',
  layers: [{}, { sway: .05, open: [.95, 1.03], twist: .22, lean: .06 }, { sway: .05, open: [.95, 1.03], twist: .22, lean: .06, gleam: 1 }, { sway: -.07, open: [.92, 1.22], twist: -.42, lean: .16 }, { sway: -.07, open: [.92, 1.22], twist: -.42, lean: .16, gleam: 1 }] },
  (x, l, k) => { const K = LAC[k], o = { r0: .5, r1: 5.55, w: 2.28, n: .16, ruf: 0, even: 1, top: .46 }; seed = 9; if (l === 0) lacquer(x, K); if (l === 1 || l === 2) five(x, o, [0, 1, 2, 3, 4], (i, a, p) => enamel(x, K, l + 'p' + i, a, p, l === 2)); if (l > 2) crown(x, l === 4); }));
})(window);
