// Paints the watercolour branches of the Nature theme, pixel by pixel: two pictures side by side, each hanging from its own corner.
// Left half: the branch of the top right corner. Right half: the branch of the bottom left corner. Used by tools/make-leaves.mjs.
window.paintLeaves = function (S) {
  'use strict';
  const W = S * 2, H = S, col = new Float32Array(W * H * 3), al = new Float32Array(W * H), clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t, step = (a, b, v) => { v = clamp((v - a) / (b - a)); return v * v * (3 - 2 * v); };
  let seed = 7; const rnd = (a = 0, b = 1) => { seed = (seed * 1664525 + 1013904223) >>> 0; return a + (seed / 4294967296) * (b - a); };
  const P = new Float32Array(65536).map(() => rnd()), h = (x, y) => P[((x & 255) + (y & 255) * 256)];
  const ns = (x, y) => { const i = Math.floor(x), j = Math.floor(y); let f = x - i, g = y - j; f = f * f * (3 - 2 * f); g = g * g * (3 - 2 * g); return mix(mix(h(i, j), h(i + 1, j), f), mix(h(i, j + 1), h(i + 1, j + 1), f), g); };
  const fb = (x, y, n = 4) => { let s = 0, a = .5, t = 0; for (let i = 0; i < n; i++) { s += a * ns(x, y); t += a; a *= .5; const q = x * 1.6 + y * 1.2 + 3.1; y = -x * 1.2 + y * 1.6 + 7.7; x = q; } return s / t; };
  const rgb = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16) / 255);
  // each paint: thick (where pigment gathers), middle, thin (where water washed it out)
  const PAINT = { night: ['#03231a', '#0a4030', '#1f6b4c'], forest: ['#063524', '#12583d', '#3f8f68'], emerald: ['#0a5236', '#1c7d52', '#66b98a'], jade: ['#1d7a55', '#46a87a', '#a5d9b8'], sage: ['#5f927a', '#93bca3', '#cfe2cf'], olive: ['#22381b', '#47602f', '#8a9c5c'] }; for (const k in PAINT) PAINT[k] = PAINT[k].map(rgb);
  const put = (x, y, c, a) => { if (x < 0 || y < 0 || x >= W || y >= H || a <= 0) return; const i = y * W + x, k = i * 3, b = al[i], o = a + b * (1 - a); for (let q = 0; q < 3; q++) col[k + q] = (c[q] * a + col[k + q] * b * (1 - a)) / o; al[i] = o; };

  // A leaf from its stem to its tip, bent like a bow. body: how solid the paint is
  function leaf(half, x, y, ang, len, wide, paint, body = .95, bend = 0) {
    const [deep, mid, thin] = PAINT[paint], s0 = rnd(0, 200), ca = Math.cos(ang), sa = Math.sin(ang), r = len * 1.2, x0 = Math.max(half * S + 2, x - r | 0), x1 = Math.min((half + 1) * S - 3, x + r | 0), y0 = Math.max(0, y - r | 0), y1 = Math.min(H - 1, y + r | 0), side = rnd() < .5 ? 1 : -1, wash = rnd(.25, .8), tipLong = rnd(.95, 1.35), dry = rnd(), nv = 6 + (rnd() * 3 | 0);
    for (let j = y0; j <= y1; j++) for (let i = x0; i <= x1; i++) {
      const dx = i - x, dy = j - y; let u = (dx * ca + dy * sa) / len, v = (-dx * sa + dy * ca) / len; if (u < -.03 || u > 1.03) continue; v -= bend * u * (1 - u) * 1.6 + bend * .5 * u * u * u; if (Math.abs(v) > wide) continue;
      const n1 = fb(i * 9 / S + s0, j * 9 / S), n2 = fb(i * 46 / S + s0, j * 46 / S, 3), t = clamp(u), w = wide * .5 * Math.pow(t, .62) * Math.pow(1 - t, tipLong) / (Math.pow(.62 / (.62 + tipLong), .62) * Math.pow(tipLong / (.62 + tipLong), tipLong)) + (n1 - .5) * .026 * Math.sin(Math.PI * t) + .0035; // a drawn-out tip
      const d = (w - Math.abs(v)) * len, cov = clamp(d * .9 + .5); if (cov <= 0) continue; const q = v / (w + 1e-4); // -1 edge, 0 midrib, 1 edge
      let k = .42 + .55 * (n1 - .5) * 2 + .30 * (n2 - .5) * 2 + (q * side > 0 ? .16 : -.10) + (t - .5) * -.3; // pigment
      k += .55 * Math.exp(-((d / S * 1024 - 1.2) ** 2) / 5); // paint gathers at the rim as it dries
      k -= wash * step(.52, .78, fb(i * 5 / S + s0 + 40, j * 5 / S + 9)) * .75; // washed out with water
      const rib = Math.abs(v) * len / S * 1024, vein = Math.abs(((t * nv - Math.abs(q) * 1.15 * (.6 + .4 * t) + 20) % 1) - .5) * len / nv / S * 1024;
      const light = Math.exp(-((rib / 1.5) ** 2)) * (1 - t * .55) + .42 * Math.exp(-((vein / 1.5) ** 2)) * (1 - Math.abs(q)) * step(.03, .2, t) * (.4 + n2); k -= light * .52; k += .3 * Math.exp(-(((rib - 3.4) / 1.8) ** 2)) * (1 - t);
      k = clamp(k); const c = [0, 1, 2].map(z => k < .5 ? mix(thin[z], mid[z], k * 2) : mix(mid[z], deep[z], k * 2 - 1)); let a = cov * body * (.80 + .2 * k);
if (dry > .55) a *= 1 - .6 * step(.50, .70, fb((dx * ca + dy * sa) * 16 / S + s0, (-dx * sa + dy * ca) * 150 / S, 3)) * step(.3, .95, t); // a dry brush towards the tip
      put(i, j, c, a);
    }
  }
  function twig(half, pts, w0, w1, paint, body = 1) { // a tapering stroke through points
    const c = PAINT[paint], n = 260; for (let i = 0; i <= n; i++) { const t = i / n * (pts.length - 1), k = Math.min(pts.length - 2, t | 0), f = t - k, p = [pts[Math.max(0, k - 1)], pts[k], pts[k + 1], pts[Math.min(pts.length - 1, k + 2)]], s = z => .5 * (2 * p[1][z] + (p[2][z] - p[0][z]) * f + (2 * p[0][z] - 5 * p[1][z] + 4 * p[2][z] - p[3][z]) * f * f + (3 * p[1][z] - p[0][z] - 3 * p[2][z] + p[3][z]) * f ** 3), x = s(0) * S + half * S, y = s(1) * S, r = mix(w0, w1, i / n) * S * (.8 + .5 * ns(i * .12, w0 * 900)); for (let b = -r - 1 | 0; b <= r + 1; b++) for (let a = -r - 1 | 0; a <= r + 1; a++) { const X = x + a | 0, Y = y + b | 0; if (X >= half * S && X < (half + 1) * S) put(X, Y, c[a - b > 0 ? 0 : 1], clamp(r - Math.hypot(a, b) + .5) * body * .5); } }
  }
  const D = Math.PI / 180;
  function sprig(half, pts, size, paints, o = {}) { // a branch with leaves on both sides
    const n = o.n || 9, at = t => { const q = t * (pts.length - 1), k = Math.min(pts.length - 2, q | 0), f = q - k; return [mix(pts[k][0], pts[k + 1][0], f), mix(pts[k][1], pts[k + 1][1], f), Math.atan2(pts[k + 1][1] - pts[k][1], pts[k + 1][0] - pts[k][0])]; };
    if (!o.under) twig(half, pts, o.w || .006, .0016, o.wood || 'night', o.body || 1);
    for (let i = 0; i < n; i++) { const t = mix(o.from ?? .12, .97, i / (n - 1)), [x, y, a] = at(t), s = i % 2 ? 1 : -1, z = size * mix(1.12, .62, t) * rnd(.82, 1.15), p = paints[rnd(0, paints.length) | 0], last = i === n - 1; leaf(half, x * S + half * S, y * S, a + (last ? 0 : s * rnd(34, 66) * D), z * S, rnd(.44, .60), p, o.body || .95, rnd(-.16, .16)); }
  }
  // ---- top right corner (0 0 is top left of its half, the corner is at 1 0) ----
  sprig(0, [[1.05, .30], [.80, .36], [.56, .52], [.42, .72]], .30, ['sage', 'sage', 'jade'], { n: 9, body: .42, wood: 'sage' });
  sprig(0, [[.86, -.05], [.66, .10], [.42, .16], [.20, .20]], .25, ['sage', 'jade'], { n: 9, body: .5, wood: 'sage' });
  sprig(0, [[1.02, .44], [.90, .58], [.85, .70], [.82, .80]], .18, ['jade', 'emerald', 'sage'], { n: 10, body: .85, wood: 'forest', w: .005 });
  sprig(0, [[.98, -.04], [.76, .05], [.52, .06], [.30, .10], [.12, .10]], .22, ['emerald', 'jade', 'forest', 'emerald'], { n: 11, w: .007 });
  sprig(0, [[1.04, .05], [.88, .20], [.70, .32], [.55, .42], [.44, .56]], .31, ['night', 'forest', 'night', 'emerald'], { n: 9, w: .011 });
  sprig(0, [[1.05, .20], [.96, .38], [.86, .52], [.70, .64]], .22, ['forest', 'emerald', 'olive', 'night'], { n: 9, w: .008 });
  leaf(0, S * 1.12, S * -.10, 135 * D, S * .5, .8, 'night', .98, 0); leaf(0, S * .98, S * .02, 118 * D, S * .40, .56, 'night', .97, .1); leaf(0, S * 1.0, S * .12, 160 * D, S * .36, .5, 'forest', .97, -.1); leaf(0, S * .80, S * -.03, 96 * D, S * .24, .55, 'forest', .97, .1);
  // ---- bottom left corner (its corner is at 0 1) ----
  sprig(1, [[-.05, .62], [.16, .56], [.34, .42], [.46, .24]], .27, ['sage', 'jade', 'sage'], { n: 9, body: .45, wood: 'sage' });
  sprig(1, [[.20, 1.05], [.44, .88], [.66, .82], [.84, .80]], .25, ['sage', 'jade'], { n: 9, body: .5, wood: 'sage' });
  sprig(1, [[-.02, .72], [.10, .56], [.15, .38], [.13, .18]], .20, ['emerald', 'sage', 'jade', 'forest'], { n: 10, body: .85, wood: 'forest', w: .005 });
  sprig(1, [[.05, 1.04], [.30, .93], [.56, .93], [.74, .95], [.86, .93]], .22, ['jade', 'emerald', 'forest'], { n: 10, w: .007 });
  sprig(1, [[-.04, 1.02], [.14, .84], [.30, .70], [.46, .58], [.62, .44]], .32, ['emerald', 'forest', 'night', 'emerald'], { n: 9, w: .011 });
  sprig(1, [[-.04, .88], [.08, .76], [.24, .66], [.32, .52]], .20, ['olive', 'forest', 'night'], { n: 8, w: .007 });
  leaf(1, S * .88, S * 1.10, -45 * D, S * .5, .8, 'night', .98, 0); leaf(1, S * 1.02, S * .98, -62 * D, S * .42, .54, 'night', .97, -.1); leaf(1, S * 1.0, S * .84, -24 * D, S * .38, .5, 'forest', .97, .12); leaf(1, S * 1.16, S * 1.03, -80 * D, S * .28, .55, 'night', .97, .1);
  const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = W; c.height = H; const I = x.createImageData(W, H);
  for (let i = 0; i < W * H; i++) { for (let q = 0; q < 3; q++) I.data[i * 4 + q] = clamp(col[i * 3 + q]) * 255; I.data[i * 4 + 3] = clamp(al[i]) * 255; } x.putImageData(I, 0, 0); return c;
};
