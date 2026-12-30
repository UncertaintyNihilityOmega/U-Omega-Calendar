// Draws the 20 UΩ fonts from scratch: letter skeletons + a broad-nib pen + a style per font.
// Output: fonts/fonts-data.js (all 20), app/js/font.js (the chosen one) and tools/.build/fonts.json (for build_ttf.py).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const CHOSEN = 2; // Looking Glass, picked by the user on 2026-12-30
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');

// ---------- skeletons (cap height 1, y up) ----------
// End tags: S serif · T arm end · C+/C- free end that may curl (left/right turn) · W+/W- leg swash · '' join
const L = (x1, y1, x2, y2, a = '', b = '', k = 1) => ({ t: 'L', p: [x1, y1, x2, y2], a, b, k });
const A = (cx, cy, rx, ry, a0, a1, a = '', b = '', k = 1) => ({ t: 'A', p: [cx, cy, rx, ry, a0, a1], a, b, k });
const B = (pts, a = '', b = '', k = 1) => ({ t: 'B', p: pts, a, b, k });
const DOT = (x, y, k = 1) => ({ t: 'D', p: [x, y], a: '', b: '', k });

function caps(s) {
  const h = s.waist; // height of bars and joins
  const G = {
    A: [L(.37, 1.03, .02, 0, 'T', 'S'), L(.37, 1.03, .76, 0, '', 'S'), L(.37 - .35 * (1 - h * .72), h * .72, .37 + .39 * (1 - h * .72), h * .72 + s.tilt, '', '', .9)],
    B: [L(.12, 1, .12, 0, 'S', 'S'), A(.13, (1 + h) / 2, .37, (1 - h) / 2, 90, -90), A(.13, h / 2, .46, h / 2, 90, -90)],
    C: [A(.44, .5, .42, .52, 48, 312, 'C-', 'C+')],
    D: [L(.12, 1, .12, 0, 'S', 'S'), A(.13, .5, .58, .5, 90, -90)],
    E: [L(.12, 1, .12, 0, 'S', 'S'), L(.12, .98, .56, 1, '', 'T'), L(.12, h, .46, h + s.tilt, '', 'T'), L(.12, .02, .62, .03, '', 'T')],
    F: [L(.12, 1, .12, 0, 'S', 'S'), L(.12, .98, .58, 1, '', 'T'), L(.12, h, .47, h + s.tilt, '', 'T')],
    G: [A(.44, .5, .42, .52, 48, 325, 'C-', ''), L(.78, .4, .78, .14), L(.58, .41, .92, .42, 'T', 'T')],
    H: [L(.12, 1, .12, 0, 'S', 'S'), L(.7, 1, .7, 0, 'S', 'S'), L(.12, h - s.tilt / 2, .7, h + s.tilt / 2)],
    I: [L(.14, 1, .14, 0, 'S', 'S')],
    J: [L(.42, 1, .42, .25, 'S', ''), B([.42, .25, .42, -.16, .1, -.2, .03, .06], '', 'C-')],
    K: [L(.12, 1, .12, 0, 'S', 'S'), L(.64, 1, .13, h * .9, 'S', ''), L(.27, h * 1.12, .74, 0, '', 'W+')],
    L: [L(.12, 1, .12, 0, 'S', 'S'), L(.12, .02, .6, .03, '', 'T')],
    M: [L(.16, 1, .1, 0, 'S', 'S'), L(.16, 1, .47, .15), L(.47, .15, .78, 1), L(.78, 1, .86, 0, 'S', 'S')],
    N: [L(.12, 1, .12, 0, 'S', 'S'), L(.12, 1, .7, 0), L(.7, 1, .7, 0, 'S', '')],
    O: [A(.45, .5, .43, .52, 0, 360)],
    P: [L(.12, 1, .12, 0, 'S', 'S'), A(.13, (1 + h * .86) / 2, .44, (1 - h * .86) / 2, 90, -90)],
    Q: [A(.45, .5, .43, .52, 0, 360), B([.42, .2, .58, .12, .66, -.14, .96, -.1], 'C+', 'W+')],
    R: [L(.12, 1, .12, 0, 'S', 'S'), A(.13, (1 + h * .94) / 2, .42, (1 - h * .94) / 2, 90, -90), L(.3, h * .94, .74, 0, '', 'W+')],
    S: [A(.34, .76, .26, .26, 28, 270, 'C-', ''), A(.34, .24, .3, .26, 90, -152, '', 'C-')],
    T: [L(0, .97, .76, .99, 'T', 'T'), L(.38, .98, .38, 0, '', 'S')],
    U: [L(.12, 1, .12, .32, 'S', ''), B([.12, .32, .12, -.12, .68, -.12, .68, .32]), L(.68, .32, .68, 1, '', 'S')],
    V: [L(.02, 1, .38, 0, 'S', ''), L(.38, 0, .74, 1, '', 'S')],
    W: [L(.02, 1, .3, 0, 'S', ''), L(.3, 0, .53, .86), L(.53, .86, .8, 0), L(.8, 0, 1.08, 1, '', 'S')],
    X: [L(.04, 1, .72, 0, 'S', 'W+'), L(.7, 1, .03, 0, 'S', 'S')],
    Y: s.ytail
      ? [L(.02, 1, .37, .46, 'S', ''), B([.74, 1, .6, .72, .42, .2, .1, -.12], 'S', 'C-')]
      : [L(.02, 1, .37, .47, 'S', ''), L(.74, 1, .37, .47, 'S', ''), L(.37, .47, .36, 0, '', 'S')],
    Z: [L(.05, .97, .66, .98, 'T', ''), L(.66, .98, .04, .02, '', '', 1.35), L(.04, .02, .7, .03, '', 'T')],
  };
  return G;
}
function others(s) {
  const h = s.waist;
  return {
    '0': [A(.31, .5, .29, .51, 0, 360)],
    '1': [L(.22, 1, .22, 0, '', 'S'), L(.22, 1, .05, .82, '', 'T')],
    '2': [A(.3, .72, .26, .29, 165, -30, 'C+', ''), B([.525, .575, .42, .35, .2, .2, .04, .02]), L(.04, .02, .62, .03, '', 'T')],
    '3': [A(.28, .77, .23, .24, 150, -90, 'C+', ''), A(.27, .26, .29, .27, 90, -155, '', 'C-')],
    '4': [L(.44, 1, .02, .32), L(.02, .32, .68, .33, '', 'T'), L(.44, 1, .44, 0, '', 'S')],
    '5': [L(.14, .97, .54, 1, '', 'T'), L(.14, .97, .12, .57), A(.27, .3, .3, .31, 120, -155, '', 'C-')],
    '6': [B([.5, 1, .22, .92, .04, .62, .05, .3], 'C-', ''), A(.31, .29, .26, .3, 0, 360)],
    '7': [L(.03, .97, .6, .98, 'T', ''), B([.6, .98, .42, .7, .24, .4, .22, 0], '', 'S', 1.2)],
    '8': [A(.3, .76, .21, .24, 0, 360), A(.3, .27, .27, .28, 0, 360)],
    '9': [A(.31, .7, .26, .3, 0, 360), B([.57, .72, .6, .4, .4, .06, .12, 0], '', 'C-')],
    'Ω': [A(.47, .56, .42, .47, -62, 242), L(.667, .145, .64, .03), L(.64, .03, .94, .03, '', 'T'), L(.273, .145, .3, .03), L(.3, .03, 0, .03, '', 'T')],
    '.': [DOT(.08, .03)], ':': [DOT(.08, .06), DOT(.08, .5)],
    ',': [DOT(.1, .03), B([.12, .04, .14, -.06, .08, -.13, .02, -.17], '', '', .6)],
    "'": [L(.08, 1, .06, .78, '', '', .9)],
    '-': [L(.04, .42, .36, .42, '', '', 1.3)],
    '!': [L(.1, 1, .1, .3, 'S', ''), DOT(.1, .03)],
    '?': [A(.26, .76, .22, .25, 165, -60, 'C+', ''), B([.37, .543, .25, .45, .24, .4, .24, .27]), DOT(.24, .03)],
    '(': [B([.26, 1.08, .02, .8, .02, .2, .26, -.1])], ')': [B([.04, 1.08, .28, .8, .28, .2, .04, -.1])],
    '/': [L(.42, 1.05, .02, -.08)],
    '&': [B([.76, 0, .5, .25, .16, .55, .16, .78], 'W+', ''), B([.16, .78, .16, 1.06, .48, 1.06, .48, .8]), B([.48, .8, .48, .55, .04, .5, .05, .24]), B([.05, .24, .06, -.1, .6, -.1, .72, .44], '', 'T')],
  };
}
// lowercase forms that are not just small capitals (drawn in cap units, then scaled)
const LOWER = {
  a: () => [A(.3, .74, .24, .27, 160, 0, 'C+', ''), L(.54, .74, .56, .08, '', 'W+'), A(.3, .27, .26, .28, 65, 300), L(.4, .52, .55, .5), L(.43, .04, .55, .16)],
  i: () => [L(.14, .76, .14, 0, 'S', 'S'), DOT(.15, 1.06, 1.05)],
  e: s => [A(.38, .46, .35, .47, 4, 318, '', 'C+'), L(.05, .44, .73, .5 + s.tilt)],
};
const ACCENT = {
  'Ö': ['O', 'dia'], 'Ü': ['U', 'dia'], 'İ': ['I', 'dot'], 'Ğ': ['G', 'breve'], 'Ç': ['C', 'ced'], 'Ş': ['S', 'ced'], 'Â': ['A', 'circ'],
  'ö': ['o', 'dia'], 'ü': ['u', 'dia'], 'ğ': ['g', 'breve'], 'ç': ['c', 'ced'], 'ş': ['s', 'ced'], 'â': ['a', 'circ'],
};

// ---------- the 20 styles ----------
// nib: pen angle, wt: half-thickness, con: thin/thick, flare, serif, sl: serif length, curl, swash, jag (rough edge), facet (cut-paper corners),
// slant, wx: width, bow: bent stems, bounce, sc: small-cap size, sq: 2 = round bowls, higher = squarer
const base = { nib: 18, wt: .062, con: .38, flare: .45, serif: 'wedge', sl: .13, curl: 0, swash: .16, jag: .006, facet: .004, slant: 0, wx: 1, bow: .03, bounce: .02, sc: .74, sq: 2, waist: .5, tilt: .03, low: 'ai', ytail: true, wonk: .02, gap: .1 };
const STYLES = [
  ['Rabbit Hole', 'closest to your reference: flared, pointed, hand-cut', { curl: .5, swash: .24, jag: .011, facet: .009, wonk: .032, bow: .05, sl: .16, wt: .064, con: .3 }],
  ['Looking Glass', 'fine and high-contrast, hairline curls', { wt: .05, con: .2, serif: 'hair', sl: .16, curl: 1, swash: .3, jag: 0, facet: .0025, wonk: .008, bounce: 0, low: 'ai' }],
  ['Mad Tea Party', 'heavy, bouncing, ball ends', { wt: .088, con: .42, serif: 'ball', sl: .1, curl: .35, bounce: .07, wonk: .04, jag: 0, facet: .003, sc: .8, waist: .46, low: 'aei', gap: .09 }],
  ['Cheshire', 'slanted and curly, a grin in every letter', { slant: .14, wt: .06, con: .3, curl: 1.25, swash: .34, serif: 'flare', jag: 0, facet: .003, bow: .06, low: 'aei' }],
  ['Queen of Thorns', 'sharp spikes, dramatic', { wt: .066, con: .25, serif: 'thorn', sl: .19, curl: 0, swash: .3, flare: .7, jag: 0, facet: .006, wonk: .02, bow: .02 }],
  ['Paper Moon', 'scissor-cut facets, no curves', { wt: .086, con: .5, serif: 'slab', sl: .1, flare: .8, jag: .006, facet: .03, wonk: .035, bounce: .03, sq: 2.3 }],
  ['Moonquill', 'steep pen angle, true calligraphy', { nib: 45, wt: .08, con: .12, serif: 'hair', sl: .08, curl: .3, swash: .28, jag: 0, facet: .0025, wonk: .008, low: 'aei', bow: .02 }],
  ['Stardust', 'light, with little diamonds on every end', { wt: .036, con: .62, serif: 'diamond', sl: .075, curl: .4, swash: .2, flare: 0, jag: 0, facet: .0025, wonk: .008, bounce: .01, gap: .13 }],
  ['Tall Nocturne', 'narrow and tall, elegant', { wx: .68, wt: .058, con: .36, serif: 'wedge', sl: .1, waist: .62, curl: .3, jag: .002, facet: .003, bow: .015, wonk: .01, sc: .78, gap: .09 }],
  ['Caterpillar', 'round, thick, big rolled curls', { wt: .076, con: .55, serif: 'ball', sl: .06, curl: 1.4, swash: .24, flare: .1, jag: 0, facet: .003, wx: 1.08, low: 'aei', bounce: .03 }],
  ['Jabberwock', 'rough, torn, a little scary', { wt: .08, con: .42, jag: .036, facet: .006, serif: 'thorn', sl: .14, swash: .2, wonk: .045, bounce: .04, flare: .6 }],
  ['Clockwork', 'solid slab feet, storybook title page', { wt: .066, con: .5, serif: 'slab', sl: .14, curl: .2, swash: .12, jag: .003, facet: .003, flare: .1, bow: 0, wonk: .012, ytail: false, bounce: .01 }],
  ['Velvet', 'smooth flared strokes, no serifs', { wt: .066, con: .34, serif: 'flare', flare: 1.05, curl: 0, swash: .14, jag: 0, facet: .0025, wx: 1.08, bow: .02, wonk: .006, bounce: 0, low: '', ytail: false }],
  ['Astrolabe', 'squared bowls, old star-map lettering', { sq: 4.6, wt: .06, con: .45, serif: 'wedge', sl: .11, curl: 0, swash: .16, jag: .003, facet: .004, waist: .56, wonk: .01, low: 'e' }],
  ['Hatter', 'top-heavy, crooked, very playful', { waist: .34, wt: .07, con: .34, serif: 'wedge', sl: .17, curl: .7, swash: .3, wonk: .06, bounce: .08, tilt: .09, bow: .07, facet: .005, sc: .7, jag: .004 }],
  ['Dormouse', 'soft, rounded and sleepy', { wt: .082, con: .78, serif: 'flare', flare: .22, curl: .3, swash: .1, jag: 0, facet: .003, wonk: .02, bounce: .03, low: 'aei', gap: .1, sq: 2.2 }],
  ['Comet', 'forward lean with long tails', { slant: .24, wt: .056, con: .24, serif: 'hair', sl: .1, curl: .2, swash: .5, flare: .5, jag: 0, facet: .003, wonk: .006, bounce: 0, wx: .95 }],
  ['Briar Rose', 'medium weight with thorns and curls', { wt: .058, con: .3, serif: 'thorn', sl: .12, curl: .95, swash: .28, jag: .004, facet: .004, bow: .05, waist: .57, tilt: .05 }],
  ['Lantern', 'round medieval shapes', { nib: 30, wt: .076, con: .26, serif: 'diamond', sl: .09, curl: .15, swash: .18, flare: .2, wx: 1.06, sq: 1.85, waist: .54, jag: 0, facet: .003, low: 'aei', wonk: .01, sc: .8 }],
  ['Swirling Night', 'big spirals, made for the starry theme', { wt: .056, con: .34, serif: 'curl', sl: .1, curl: 1.7, swash: .36, flare: .3, jag: 0, facet: .003, bow: .05, waist: .53, wonk: .012, gap: .12 }],
].map(([name, note, o], i) => ({ ...base, ...o, id: i + 1, name, note }));

// ---------- pen ----------
function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const rad = d => d * Math.PI / 180;
const lerp = (a, b, t) => a + (b - a) * t;

function sample(st, s) {
  const pts = [], p = st.p;
  if (st.t === 'L') {
    const [x1, y1, x2, y2] = p, dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy), n = Math.max(6, Math.ceil(len / .03));
    const b = Math.abs(dy) > .5 ? s.bow * st.sgn : 0;
    for (let i = 0; i <= n; i++) { const t = i / n, o = Math.sin(Math.PI * t) * b; pts.push([x1 + dx * t - dy / len * o, y1 + dy * t + dx / len * o]); }
  } else if (st.t === 'A') {
    const [cx, cy, rx, ry, a0, a1] = p, n = Math.ceil(Math.abs(a1 - a0) / 7), e = 2 / s.sq;
    for (let i = 0; i <= n; i++) { const a = rad(lerp(a0, a1, i / n)), c = Math.cos(a), q = Math.sin(a); pts.push([cx + rx * Math.sign(c) * Math.abs(c) ** e, cy + ry * Math.sign(q) * Math.abs(q) ** e]); }
  } else if (st.t === 'B') {
    for (let i = 0; i <= 20; i++) { const t = i / 20, u = 1 - t, k = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t]; pts.push([0, 1].map(c => k.reduce((m, v, j) => m + v * p[j * 2 + c], 0))); }
  }
  return pts;
}
// A pen path is [[x, y, radiusFactor], ...]
function spiral(x, y, ang, sign, r0, turn, w0, w1) {
  const out = []; const n = Math.max(6, Math.ceil(turn / 14)); let a = ang;
  for (let i = 0; i <= n; i++) {
    const t = i / n; out.push([x, y, lerp(w0, w1, t)]);
    const r = r0 * (1 - .68 * t), st = rad(turn / n); a += sign * st; x += Math.cos(a) * r * st; y += Math.sin(a) * r * st;
  }
  return out;
}
function terminal(tag, x, y, ang, s, rand, paths, k, sz) {
  const kind = tag[0], sign = tag[1] === '-' ? -1 : 1, j = () => 1 + (rand() - .5) * s.wonk * 14;
  const vert = Math.abs(Math.sin(ang)) > .5;
  if (kind === 'S' || (kind === 'T' && s.serif !== 'ball' && s.serif !== 'curl')) {
    const len = (kind === 'S' ? s.sl * 1.2 : s.sl * .85) * sz, tl = (rand() - .5) * s.wonk * 5;
    const up = Math.sin(ang) > 0 ? 1 : -1;
    // the cross stroke: horizontal at stem ends, vertical at arm ends
    const ux = kind === 'S' ? Math.cos(tl) : Math.sin(tl) + .18, uy = kind === 'S' ? Math.sin(tl) : Math.cos(tl);
    const l1 = len * j(), l2 = len * j(), cup = kind === 'S' ? up * .02 : 0;
    const cross = (w, e, c = cup) => paths.push([[x - ux * l1, y - uy * l1 + c, e], [x - ux * l1 * .45, y - uy * l1 * .45 + c * .3, lerp(w, e, .45)], [x, y, w], [x + ux * l2 * .45, y + uy * l2 * .45 + c * .3, lerp(w, e, .45)], [x + ux * l2, y + uy * l2 + c, e]]);
    if (s.serif === 'wedge') { cross(1.9 * k, .15, up * .035); if (kind === 'S') paths.push([[x, y - up * .16 * sz, .95 * k], [x, y, 1.75 * k]]); }
    if (s.serif === 'hair') cross(.5 * k, .3, 0);
    if (s.serif === 'slab') cross(1.7 * k, 1.6, 0);
    if (s.serif === 'thorn') { cross(2 * k, 0, up * .075); if (kind === 'S') paths.push([[x, y, 1 * k], [x + (rand() - .5) * .03, y + up * s.sl * .8 * sz, 0]]); }
    if (s.serif === 'diamond') paths.push({ poly: [[x, y + s.sl * 1.25 * sz], [x + s.sl * .85 * sz, y], [x, y - s.sl * 1.25 * sz], [x - s.sl * .85 * sz, y]] });
    if (s.serif === 'ball') { cross(1.3 * k, 1, 0); for (const q of [-l1, l2]) paths.push({ ball: [x + ux * q, y + uy * q, s.wt * .72 * sz] }); }
    if (s.serif === 'curl') { const d = rand() < .5 ? 1 : -1; cross(.8 * k, .3, 0); if (up < 0 && rand() < .7) paths.push(spiral(x + d * len, y, d > 0 ? 0 : Math.PI, d * up, .085 * sz, 250, .5, .35)); }
    return;
  }
  if (kind === 'T' && s.serif === 'ball') { paths.push({ ball: [x, y, s.wt * 1.12 * sz] }); return; }
  if (kind === 'T' && s.serif === 'curl') { paths.push(spiral(x, y, ang, rand() < .5 ? 1 : -1, .08 * sz, 260, .9 * k, .4)); return; }
  if (kind === 'C') {
    if (s.curl > .1) { const sp = spiral(x, y, ang, sign, (.09 + .055 * s.curl) * sz, 90 + 170 * Math.min(1.5, s.curl), k, .5); paths.push(sp); if (s.serif === 'ball') { const e = sp.at(-1); paths.push({ ball: [e[0], e[1], s.wt * 1.05 * sz] }); } return; }
    if (s.serif === 'diamond') { paths.push({ poly: [[x, y + s.sl * 1.25], [x + s.sl * .85, y], [x, y - s.sl * 1.25], [x - s.sl * .85, y]] }); return; }
    const a = ang + sign * 1.9; paths.push([[x, y, 1 * k], [x + Math.cos(a) * s.sl * .8 * sz, y + Math.sin(a) * s.sl * .8 * sz, .1]]); return;
  }
  if (kind === 'W') { paths.push(spiral(x, y, ang, sign, s.swash * (sz < 1 ? .62 : .9), 95 + 60 * s.curl, k, .12)); }
}

function buildPaths(strokes, s, rand, scale, wtk) {
  const sz = scale < 1 ? .92 : 1;
  const paths = [];
  const fx = { ax: rand() * 6, ay: rand() * 6 };
  const wob = (x, y) => [x * s.wx + s.wonk * Math.sin(2.1 * y + fx.ax) * .9, y + s.wonk * Math.sin(2.7 * x + fx.ay) * .7];
  const bowSign = rand() < .5 ? -1 : 1;
  strokes.forEach(st => {
    if (st.t === 'D') { const [x, y] = wob(...st.p); if (s.serif === 'diamond' || s.serif === 'thorn') { const r = s.wt * 1.9 * st.k; paths.push({ poly: [[x, y + r * 1.3], [x + r, y], [x, y - r * 1.3], [x - r, y]] }); } else paths.push({ ball: [x, y, s.wt * 1.25 * st.k] }); return; }
    const pts = sample({ ...st, sgn: bowSign }, s).map(q => wob(...q)), n = pts.length - 1;
    const fa = /^[SW]/.test(st.a) ? 1 : 0, fb = /^[SW]/.test(st.b) ? 1 : 0;
    paths.push(pts.map((q, i) => { const t = i / n; return [q[0], q[1], st.k * (1 + s.flare * (fa * Math.max(0, 1 - 2.6 * t) ** 2 + fb * Math.max(0, 1 - 2.6 * (1 - t)) ** 2) - .06 * s.flare)]; }));
    const a0 = Math.atan2(pts[0][1] - pts[1][1], pts[0][0] - pts[1][0]), a1 = Math.atan2(pts[n][1] - pts[n - 1][1], pts[n][0] - pts[n - 1][0]);
    if (st.a) terminal(st.a, ...pts[0], a0, s, rand, paths, st.k, sz);
    if (st.b) terminal(st.b, ...pts[n], a1, s, rand, paths, st.k, sz);
  });
  const slant = (x, y) => x + s.slant * y;
  return paths.map(p => {
    if (p.poly) return { poly: p.poly.map(([x, y]) => [slant(x, y) * scale, y * scale]) };
    if (p.ball) return { ball: [slant(p.ball[0], p.ball[1]) * scale, p.ball[1] * scale, p.ball[2] * scale * wtk] };
    return { line: p.map(([x, y, r]) => [slant(x, y) * scale, y * scale, Math.max(0, r) * s.wt * scale * wtk]) };
  });
}

// ---------- distance field -> outline ----------
const STEP = .0125;
function noise2(seed) {
  const v = (x, y) => { let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(seed, 1274126177); n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296 * 2 - 1; };
  return (x, y) => { const X = Math.floor(x), Y = Math.floor(y), a = x - X, b = y - Y, f = a * a * (3 - 2 * a), g = b * b * (3 - 2 * b); return lerp(lerp(v(X, Y), v(X + 1, Y), f), lerp(v(X, Y + 1), v(X + 1, Y + 1), f), g); };
}
function outline(shapes, s, seed) {
  const c = Math.cos(rad(s.nib)), q = Math.sin(rad(s.nib)), ic = 1 / s.con;
  const T = (x, y) => [x * c + y * q, (-x * q + y * c) * ic]; // nib space: the oval pen becomes a circle
  let x0 = 9, y0 = 9, x1 = -9, y1 = -9;
  const grow = (x, y, r) => { x0 = Math.min(x0, x - r); x1 = Math.max(x1, x + r); y0 = Math.min(y0, y - r); y1 = Math.max(y1, y + r); };
  shapes.forEach(p => { if (p.poly) p.poly.forEach(v => grow(v[0], v[1], 0)); else if (p.ball) grow(...p.ball); else p.line.forEach(v => grow(...v)); });
  x0 -= .06; y0 -= .06; x1 += .06; y1 += .06;
  const W = Math.ceil((x1 - x0) / STEP), H = Math.ceil((y1 - y0) / STEP), F = new Float32Array((W + 1) * (H + 1)).fill(1);
  const each = (bx0, by0, bx1, by1, fn) => {
    const i0 = Math.max(0, Math.floor((bx0 - x0) / STEP)), i1 = Math.min(W, Math.ceil((bx1 - x0) / STEP)), j0 = Math.max(0, Math.floor((by0 - y0) / STEP)), j1 = Math.min(H, Math.ceil((by1 - y0) / STEP));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const k = j * (W + 1) + i, d = fn(x0 + i * STEP, y0 + j * STEP); if (d < F[k]) F[k] = d; }
  };
  const M = .05;
  shapes.forEach(p => {
    if (p.ball) { const [x, y, r] = p.ball; each(x - r - M, y - r - M, x + r + M, y + r + M, (a, b) => Math.hypot(a - x, b - y) - r); return; }
    if (p.poly) {
      const xs = p.poly.map(v => v[0]), ys = p.poly.map(v => v[1]), cx = xs.reduce((a, b) => a + b) / xs.length, cy = ys.reduce((a, b) => a + b) / ys.length;
      each(Math.min(...xs) - M, Math.min(...ys) - M, Math.max(...xs) + M, Math.max(...ys) + M, (a, b) => {
        let d = -9; p.poly.forEach((v, i) => { const w = p.poly[(i + 1) % p.poly.length]; let nx = w[1] - v[1], ny = v[0] - w[0]; const l = Math.hypot(nx, ny); nx /= l; ny /= l; if ((cx - v[0]) * nx + (cy - v[1]) * ny > 0) { nx = -nx; ny = -ny; } d = Math.max(d, (a - v[0]) * nx + (b - v[1]) * ny); }); return d;
      }); return;
    }
    for (let i = 0; i < p.line.length - 1; i++) {
      const a = p.line[i], b = p.line[i + 1], r = Math.max(a[2], b[2]) + M, A1 = T(a[0], a[1]), B1 = T(b[0], b[1]), dx = B1[0] - A1[0], dy = B1[1] - A1[1], dd = dx * dx + dy * dy || 1e-9;
      each(Math.min(a[0], b[0]) - r, Math.min(a[1], b[1]) - r, Math.max(a[0], b[0]) + r, Math.max(a[1], b[1]) + r, (x, y) => {
        const P = T(x, y), t = Math.max(0, Math.min(1, ((P[0] - A1[0]) * dx + (P[1] - A1[1]) * dy) / dd)), R = lerp(a[2], b[2], t);
        const ex = P[0] - A1[0] - dx * t, ey = P[1] - A1[1] - dy * t, e = Math.hypot(ex, ey) || 1e-9;
        const g = Math.hypot(ex, ey * ic) / e; // gradient length, turns nib distance back into page distance
        return (e - R) / g;
      });
    }
  });
  if (s.jag) { const n = noise2(seed), f = s.jag > .015 ? 17 : 11; for (let j = 0; j <= H; j++) for (let i = 0; i <= W; i++) F[j * (W + 1) + i] += s.jag * (n(i * STEP * f, j * STEP * f) + .5 * n(i * STEP * f * 2.3 + 9, j * STEP * f * 2.3)); }
  // marching squares, ink on the left-hand side of each segment
  const seg = new Map(), pt = {}, V = (i, j) => F[j * (W + 1) + i];
  const edge = (i, j, h) => { const k = (j * (W + 1) + i) * 2 + h; if (!pt[k]) { const a = V(i, j), b = h ? V(i, j + 1) : V(i + 1, j), t = a / (a - b); pt[k] = h ? [x0 + i * STEP, y0 + (j + t) * STEP] : [x0 + (i + t) * STEP, y0 + j * STEP]; } return k; };
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const m = (V(i, j) < 0 ? 1 : 0) | (V(i + 1, j) < 0 ? 2 : 0) | (V(i + 1, j + 1) < 0 ? 4 : 0) | (V(i, j + 1) < 0 ? 8 : 0);
    if (!m || m === 15) continue;
    const b = () => edge(i, j, 0), r = () => edge(i + 1, j, 1), t = () => edge(i, j + 1, 0), l = () => edge(i, j, 1);
    const add = (p, n) => seg.set(p, n);
    switch (m) {
      case 1: add(b(), l()); break; case 2: add(r(), b()); break; case 3: add(r(), l()); break; case 4: add(t(), r()); break;
      case 5: add(b(), r()); add(t(), l()); break; case 6: add(t(), b()); break; case 7: add(t(), l()); break; case 8: add(l(), t()); break;
      case 9: add(b(), t()); break; case 10: add(l(), b()); add(r(), t()); break; case 11: add(r(), t()); break; case 12: add(l(), r()); break;
      case 13: add(b(), r()); break; case 14: add(l(), b()); break;
    }
  }
  const loops = [];
  while (seg.size) { const s0 = seg.keys().next().value; let k = s0; const lp = []; do { lp.push(pt[k]); const n = seg.get(k); seg.delete(k); k = n; } while (k !== s0 && seg.has(k)); loops.push(lp); }
  return loops.map(l => simplify(l, s.facet)).filter(l => l.length > 2 && Math.abs(area(l)) > .0006).map(l => mark(l, s));
}
const area = l => l.reduce((m, p, i) => { const q = l[(i + 1) % l.length]; return m + p[0] * q[1] - q[0] * p[1]; }, 0) / 2;
function rdp(p, e) {
  if (p.length < 3) return p; const a = p[0], b = p.at(-1), dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1e-9; let m = 0, k = 0;
  for (let i = 1; i < p.length - 1; i++) { const d = Math.abs((p[i][0] - a[0]) * dy - (p[i][1] - a[1]) * dx) / l; if (d > m) { m = d; k = i; } }
  return m > e ? [...rdp(p.slice(0, k + 1), e).slice(0, -1), ...rdp(p.slice(k), e)] : [a, b];
}
function simplify(l, e) { let k = 0, m = 0; l.forEach((p, i) => { const d = Math.hypot(p[0] - l[0][0], p[1] - l[0][1]); if (d > m) { m = d; k = i; } }); return [...rdp(l.slice(0, k + 1), e).slice(0, -1), ...rdp([...l.slice(k), l[0]], e).slice(0, -1)]; }
// each point: [x, y, onCurve]. Gentle turns become curve control points, sharp ones stay corners.
function mark(l, s) {
  return l.map((p, i) => { const a = l.at(i - 1), b = l[(i + 1) % l.length]; let t = Math.atan2(b[1] - p[1], b[0] - p[0]) - Math.atan2(p[1] - a[1], p[0] - a[0]); t = Math.abs(Math.atan2(Math.sin(t), Math.cos(t))); return [p[0], p[1], s.facet > .015 || t > .95 ? 1 : 0]; });
}

// ---------- assemble ----------
const U = 1000, CAP = 700;
function glyph(ch, s) {
  const rand = rng(s.id * 7919 + ch.codePointAt(0) * 104729);
  const C = caps(s), O = others(s); let key = ch, acc = null;
  if (ACCENT[ch]) [key, acc] = ACCENT[ch];
  if (key === 'ı') key = 'I_small';
  let strokes, sc = 1;
  if (O[key]) strokes = O[key];
  else if (C[key]) strokes = C[key];
  else if (key === 'I_small') { strokes = C.I; sc = s.sc; }
  else { sc = s.sc; strokes = s.low.includes(key) && LOWER[key] ? LOWER[key](s) : C[key.toUpperCase()]; }
  strokes = [...strokes];
  if (acc) {
    const mid = { O: .45, U: .4, I: .14, G: .46, C: .46, S: .34, A: .37 }[key.toUpperCase()], k = key === 'a' && s.low.includes('a') ? .3 : mid;
    if (acc === 'dia') strokes.push(DOT(k - .15, 1.24, .9), DOT(k + .15, 1.24, .9));
    if (acc === 'dot') strokes.push(DOT(k, 1.24));
    if (acc === 'breve') strokes.push(B([k - .17, 1.33, k - .1, 1.13, k + .1, 1.13, k + .17, 1.33]));
    if (acc === 'circ') strokes.push(L(k - .15, 1.16, k, 1.34), L(k, 1.34, k + .15, 1.16));
    if (acc === 'ced') strokes.push(B([k, -.02, k + .16, -.1, k + .1, -.27, k - .1, -.23], '', '', .8));
  }
  const letter = /\p{L}/u.test(ch) && ch !== 'Ω', loops = outline(buildPaths(strokes, s, rand, sc, sc < 1 ? 1.14 : 1), s, s.id * 131 + ch.codePointAt(0));
  const dy = letter ? (rand() - .5) * 2 * s.bounce : 0;
  let x0 = 9, x1 = -9; loops.flat().forEach(p => { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); });
  const sb = s.gap / 2;
  const out = loops.map(l => l.map(([x, y, on]) => [Math.round((x - x0 + sb) * CAP), Math.round((y + dy) * CAP), on]));
  // edge profile for kerning
  const bands = 16, lo = -.2, hi = 1.1, Lf = Array(bands).fill(null), Rt = Array(bands).fill(null);
  out.flat().forEach(([x, y]) => { const b = Math.floor((y / CAP - lo) / (hi - lo) * bands); for (const k of [b - 1, b, b + 1]) if (k >= 0 && k < bands) { Lf[k] = Lf[k] === null ? x : Math.min(Lf[k], x); Rt[k] = Rt[k] === null ? x : Math.max(Rt[k], x); } });
  return { adv: Math.round((x1 - x0 + 2 * sb) * CAP), loops: out, Lf, Rt };
}
const toPath = loops => loops.map(l => { // y down for SVG; quadratic with implied midpoints, like TrueType
  const n = l.length, m = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], f = p => `${+p[0].toFixed(1)} ${+(-p[1]).toFixed(1)}`;
  let s = l.findIndex(p => p[2]), start = s >= 0 ? l[s] : m(l[n - 1], l[0]); if (s < 0) s = -1; let d = `M${f(start)}`;
  for (let i = 1; i <= n; i++) { const p = l[(s + i + n) % n], q = l[(s + i + 1 + n) % n]; if (p[2]) d += `L${f(p)}`; else d += `Q${f(p)} ${f(q[2] ? q : m(p, q))}`; }
  return d + 'Z';
}).join('');

const CHARS = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789Ω.,:\'-!?()/&', ...Object.keys(ACCENT), 'ı'];
const only = process.argv[2] ? process.argv[2].split(',').map(Number) : null;
const data = [], full = [];
for (const s of STYLES) {
  if (only && !only.includes(s.id)) continue;
  const g = {}; for (const ch of CHARS) g[ch] = glyph(ch, s);
  const kern = {}, letters = CHARS.filter(c => /[\p{L}\d]/u.test(c)), target = s.gap * CAP;
  for (const a of letters) for (const b of letters) {
    const isUp = c => c === c.toUpperCase(); if (!isUp(a) && isUp(b) && !/\d/.test(b)) continue;
    let gap = 1e9; g[a].Rt.forEach((r, i) => { const l = g[b].Lf[i]; if (r !== null && l !== null) gap = Math.min(gap, g[a].adv - r + l); });
    if (gap > 9999) continue; const k = Math.round(Math.max(-240, Math.min(60, (target - gap) * .85))); if (Math.abs(k) > 12) kern[a + b] = k;
  }
  data.push({ id: s.id, name: s.name, note: s.note, cap: CAP, space: Math.round(.34 * CAP * s.wx), kern, glyphs: Object.fromEntries(CHARS.map(c => [c, [g[c].adv, toPath(g[c].loops)]])) });
  full.push({ id: s.id, name: s.name, space: Math.round(.34 * CAP * s.wx), kern, glyphs: Object.fromEntries(CHARS.map(c => [c, { adv: g[c].adv, loops: g[c].loops }])) });
}
fs.mkdirSync(path.join(ROOT, 'tools/.build'), { recursive: true }); fs.mkdirSync(path.join(ROOT, 'app/js'), { recursive: true });
const G = "// Generated by tools/make-fonts.mjs. Do not edit.\n(typeof window!=='undefined'?window:globalThis).";
fs.writeFileSync(path.join(ROOT, 'fonts/fonts-data.js'), `${G}UO_FONTS=${JSON.stringify(data)};\n`);
const pick = data.find(d => d.id === CHOSEN); if (pick) fs.writeFileSync(path.join(ROOT, 'app/js/font.js'), `${G}UO_FONT=${JSON.stringify(pick)};\n`);
fs.writeFileSync(path.join(ROOT, 'tools/.build/fonts.json'), JSON.stringify(full));
console.log(data.length, 'fonts,', CHARS.length, 'glyphs each');
