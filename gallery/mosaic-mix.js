// Ten hybrids of the user's favourite Mosaic shapes: Caged Icosahedron, Fire Opal, Penrose Star and Tesseract. Background and tools are those of mosaic.js.
(function () {
'use strict';
// ---------- the background ----------
// A net of glass: a grid with pushed corners, every cell cut into two shards, some joined again, some cut once more. All edges stay straight.
const NET = `float X(vec2 a,vec2 b){return a.x*b.y-a.y*b.x;}
vec2 V(vec2 i){return i+(h2(i*.731+7.)-.5)*.80;}
vec2 mid,ge,Q0;float id,ed,found;                                                   // middle of the pane, direction to its nearest edge, its name, distance to that edge
void edge(vec2 a,vec2 b){vec2 d=b-a;float l=X(d,Q0-a)/length(d);if(abs(l)<abs(ed)){ed=l;ge=normalize(vec2(-d.y,d.x))*sign(l);}}
void cell(vec2 a,vec2 b,vec2 c,vec2 d,vec2 j){
 if(found>.5)return;float s=X(c-a,b-a)*X(c-a,d-a),u=X(d-b,a-b)*X(d-b,c-b);bool one=s<-.02&&u<-.02&&h1(j+5.3)<.30;
 if(!(s<0.&&(u>=0.||h1(j+3.1)<.5))){vec2 t=a;a=b;b=c;c=d;d=t;}
 bool L=X(c-a,Q0-a)>0.;vec2 e=L?c:b,f=L?d:c;if(X(e-a,Q0-a)<0.||X(f-e,Q0-e)<0.||X(a-f,Q0-f)<0.)return;
 found=1.;id=h1(j+(L&&!one?.37:0.));mid=one?(a+b+c+d)*.25:(a+e+f)/3.;if(!(one&&L))edge(a,e);edge(e,f);if(!(one&&!L))edge(f,a);
 if(!one&&id<.52){float r=fract(id*37.);if(r<.33){vec2 t=a;a=e;e=f;f=t;}else if(r<.66){vec2 t=a;a=f;f=e;e=t;}
  if(id<.17){vec2 m=(a+e+f)/3.+(h2(vec2(id,.3))-.5)*.22;float A=X(m-a,Q0-a),B=X(m-e,Q0-e),C=X(m-f,Q0-f);edge(a,m);edge(e,m);edge(f,m);if(A<0.&&B>=0.){mid=(a+e+m)/3.;id=fract(id*7.3+.1);}else if(B<0.&&C>=0.){mid=(e+f+m)/3.;id=fract(id*7.3+.43);}else{mid=(f+a+m)/3.;id=fract(id*7.3+.76);}}
  else{vec2 m=mix(e,f,.28+.44*fract(id*91.));edge(a,m);if(X(m-a,Q0-a)>0.){mid=(a+m+f)/3.;id=fract(id*5.7+.31);}else{mid=(a+e+m)/3.;id=fract(id*5.7+.77);}}}}
void net(vec2 q){Q0=q;ed=9.;found=0.;id=0.;mid=q;ge=vec2(0.,1.);vec2 i=floor(q-.5),o=vec2(1.,0.),a=V(i),b=V(i+o),c=V(i+2.*o),d=V(i+o.yx),e=V(i+1.),f=V(i+vec2(2.,1.)),g=V(i+2.*o.yx),h=V(i+vec2(1.,2.)),k=V(i+2.);
 cell(a,b,e,d,i);cell(b,c,f,e,i+o);cell(d,e,h,g,i+o.yx);cell(e,f,k,h,i+1.);ed=abs(ed);}
`;
const back = { id: 'mosaic', name: 'Mosaic', heat: 2.6, trace: 6, blow: .12, size: .085,
  // the light behind the glass: rivers of colour broken into thin inner facets; the stars in the fourth number
  paint: NET + `
vec3 hue(float t){t=clamp(t,0.,.999)*9.;vec3 a=vec3(.86,.10,.46),b=vec3(.42,.10,.80),c=vec3(.05,.12,.62),d=vec3(.02,.36,.86),e=vec3(.03,.74,.86),f=vec3(.03,.60,.50),g=vec3(.30,.62,.26),h=vec3(1.,.70,.14),i=vec3(1.,.36,.08),j=vec3(.95,.16,.30);
 return t<1.?mix(a,b,t):t<2.?mix(b,c,t-1.):t<3.?mix(c,d,t-2.):t<4.?mix(d,e,t-3.):t<5.?mix(e,f,t-4.):t<6.?mix(f,g,t-5.):t<7.?mix(g,h,t-6.):t<8.?mix(h,i,t-7.):mix(i,j,t-8.);}
vec4 paint(vec2 p){float v=1.,t=(fb(rot(.6)*p*vec2(1.5,2.1)+vec2(3.7,9.2))-.47)*2.5+.44;
 for(int k=0;k<3;k++){float g=k==0?4.3:k==1?7.7:12.5;net(rot(1.1+float(k)*.83)*p*g+float(k)*11.3);vec2 d=h2(vec2(id,.7))-.5;v*=mix(1.,.62+.76*fract(id*13.7)+dot(Q0-mid,normalize(d+1e-3))*.55,k==0?.8:.62);t+=(fract(id*29.3)-.5)*(k==0?.17:.09);v+=.10*(1.-smoothstep(0.,.05,ed))*step(.6,fract(id*3.3));}
 float n=fb(p*5.+2.*fb(p*3.)),m=fb(p*17.+n*2.);vec3 c=hue(t)*v*(.52+.95*n*n+.30*m);c=mix(c,vec3(dot(c,vec3(.33))),.08)+vec3(.5,.7,.8)*pow(m,4.)*n*.8;
 float s=0.;for(int k=0;k<4;k++){float g=k==0?7.:k==1?17.:k==2?41.:78.;vec2 q=rot(float(k)+.4)*p*g+float(k)*5.7,i=floor(q),f=q-i-.5,o=h2(i+3.);float r=h1(i+9.),w=(k==0?.036:k==1?.072:.085)*(.45+.55*fract(r*17.)),dens=(k==0?.26:k==1?.26:k==2?.34:.42)*smoothstep(.30,.62,ns(p*4.+float(k)*3.));s=max(s,step(r,dens)*(k<2?.95:.35+.5*fract(r*51.))*(1.-smoothstep(w-px*g*.6,w+px*g*.9,length(f-(o-.5)*.8))));}
 return vec4(c,s);}`,
  live: NET + `
#define G (A<1.?7.6:5.3)
vec3 live(vec2 p,vec2 s){net(rot(.42)*p*G+(A<1.?vec2(14.6,-6.2):vec2(2.3,5.1)));vec2 c=(Q0-mid)*rot(.42)/G,o=p-c,so=toS(o);   // the whole pane feels the hand at its middle
 vec4 H=hand(so);float k1=fract(id*13.13),k2=fract(id*57.7),k3=fract(id*91.7),near=exp(-dot(so-M.xy,so-M.xy)*22.)*M.z,up=clamp(H.x*1.15+rings(so)*1.0+near*.30,0.,1.);up=up*up*(3.-2.*up);
 vec2 tilt=(vec2(k1,k2)-.5)*2.,w=wave(so).xy;tilt+=.35*vec2(sin(T*.23+k1*40.),cos(T*.19+k2*40.))+w*2.2+normalize(M.xy-so+1e-4)*near*.8;
 vec2 at=o+c*(.86+.10*k3)+(vec2(k2,k3)-.5)*.34+tilt*.012;vec3 a=pic(at).rgb,b=pic(at+tilt*.016+c.yx*.35).rgb;                       // each pane looks at its own piece of the light, bent a little
 float op=k1<.31?.05:k1<.54?.20+.16*k2:k1<.90?.52+.26*k2:.86;op*=.80+.35*ns(o*2.3+vec2(T*.02,3.));float cream=step(.945,k3)*step(.31,k1);
 vec3 g=a*.80+b*b*.55;g=mix(g,vec3(1.,.80,.50)*(.50+.95*dot(a,vec3(.4))),cream*.88);
 float side=dot(c,normalize(tilt+1e-3))*G,sheen=pow(clamp(.5+.5*sin(side*2.6+T*.25+k2*30.+dot(M.xy,tilt)*3.),0.,1.),6.);
 float lit=max(0.,dot(normalize(vec3(tilt*.7,1.)),normalize(vec3((M.xy-so)*2.2*M.z+vec2(-.4,.5)*(1.-M.z),.75))));
 vec3 col=g*mix(op,.98,up)*(.72+.42*side+.55*lit*lit)+(g*.7+.10)*sheen*mix(op*.45+.02,.30,up);
 float e=ed/G;col+=(g+.05)*(op+up*.8+.05)*(1.-smoothstep(.001,.012,e))*(.35+.65*max(0.,dot(ge*rot(.42),vec2(-.55,.8))));                                             // the cut edge of the glass
 float st=pic(p*.985-M.xy*.008*M.z).a;col+=vec3(.86,.94,1.)*st*(.62+.38*sin(T*.9+p.x*31.+p.y*23.))*(1.-.45*op)*(1.+up*.4);
 vec4 h=hand(s);float ln=1.-smoothstep(.0011,.0011+px*1.4,e),au=.55+.45*sin(p.x*9.+p.y*13.+T*.15),hot=clamp(h.y*1.1+rings(s)*.9,0.,1.);
 vec3 gold=mix(vec3(.72,.42,.12),vec3(1.,.78,.33),au*.66+.34*hot);col=mix(col,gold*(.80+.75*hot),ln*.94);col+=vec3(1.,.60,.18)*hot*(.42*exp(-e*210.)+.13*exp(-e*48.));
 return col*mix(A<1.?.84:.74,.98,clamp(up+hot,0.,1.));}` };

// ---------- the week shapes ----------
// Tools of the gem cutter. Millimetres, y down, light from the upper left. v = how bright (0..1), h = how far towards the second colour of the glass.
const TAU = Math.PI * 2, sin = Math.sin, cos = Math.cos, at = (r, a) => [r * sin(a), -r * cos(a)], lerp = (a, b, t) => a + (b - a) * t, cut = v => Math.max(0, Math.min(1, v));
const dice = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), memo = new Map(), stops = s => { let m = memo.get(s); if (!m) memo.set(s, m = s.split(' ').map(rgb)); return m; };
const ramp = (s, v) => { const c = stops(s), q = cut(v) * (c.length - 1), i = Math.min(c.length - 2, q | 0); return c[i].map((a, k) => lerp(a, c[i + 1][k], q - i)); };
const ink = (P, v, h = 0, a = 1) => { const A = ramp(P[0], v), B = ramp(P[1], v), t = cut(h); return `rgba(${A.map((q, i) => Math.round(lerp(q, B[i], t))).join()},${a})`; };
const GLASS = [['#03111f #0a3a5c #128aa6 #5fe0e4 #f0ffff', '#0b0726 #2b1f7d #5650d8 #a6a8ff #f4f2ff'], ['#062a30 #148a92 #45d6cf #b5fff0 #ffffff', '#0b2c55 #2b7ecf #6fc4ff #cbeeff #ffffff'], ['#250630 #8a1a7d #e04fbc #ffb4e4 #fff4fc', '#2a0a12 #a8321c #ff8a3c #ffd890 #fffbe8']];
const CLEAR = [['#0d1216 #39434a #7f8c92 #ccd6d8 #ffffff', '#100e26 #3c3c78 #7e7ac8 #cdc6f6 #ffffff'], ['#1a2226 #56646b #a3b1b5 #e2ebec #ffffff', '#1c1a38 #5e5ca0 #a8a0e4 #e6defc #ffffff'], ['#161d2c #56708c #a9cfe4 #e6f8ff #ffffff', '#2a1630 #9a5a9c #f0a8c8 #ffe6d0 #ffffff']]; // to be coloured by the month
const MONTH = [[.10, .82, .80], [.30, .98, 1.12], [.12, .84, .46], [.62, 1.04, .36], [1.14, .70, .16], [1.22, .56, .24], [1.06, .28, .24], [1.24, .50, .66], [.98, .24, .80], [.86, .54, 1.24], [.34, .34, 1.14], [.34, .68, 1.24]], tint = g => g.first ? [1, 1, 1] : MONTH[g.month]; // the colours flow along the year like the glass behind
const poly = (x, p) => { x.beginPath(); p.forEach((q, i) => i ? x.lineTo(q[0], q[1]) : x.moveTo(q[0], q[1])); x.closePath(); }, mid = p => [p.reduce((s, q) => s + q[0], 0) / p.length, p.reduce((s, q) => s + q[1], 0) / p.length];
const N3 = v => { const l = Math.hypot(...v) || 1; return v.map(q => q / l); }, dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], sub = (a, b) => a.map((q, i) => q - b[i]), cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const KEY = N3([-.5, -.65, .6]), RIM = N3([.75, .5, .4]), light = n => .13 + .66 * Math.max(0, dot(n, KEY)) ** 1.6 + .34 * Math.max(0, dot(n, RIM)) ** 5, slope = (a, s) => [sin(a) * s, -cos(a) * s, Math.sqrt(1 - s * s)]; // brightness of a facet that leans towards a
/** one polished facet: a gradient from the lit to the dark side and a bright edge */
function facet(x, p, P, v, o = {}) {
  const { h = 0, a = 1, dv = .15, edge = .4, ew = .07 } = o, d = p.map(q => -q[0] * .6 - q[1] * .8), m = mid(p), c = -m[0] * .6 - m[1] * .8, hi = Math.max(...d) - c, lo = Math.min(...d) - c, g = x.createLinearGradient(m[0] - .6 * lo, m[1] - .8 * lo, m[0] - .6 * hi, m[1] - .8 * hi);
  g.addColorStop(0, ink(P, v - dv, h + .1, a)); g.addColorStop(.55, ink(P, v, h, a)); g.addColorStop(1, ink(P, v + dv * 1.2, h - .08, a)); poly(x, p); x.fillStyle = g; x.fill(); if (a === 1) { x.strokeStyle = g; x.lineWidth = .06; x.stroke(); } if (edge) { x.strokeStyle = ink(P, v + .42, h, edge); x.lineWidth = ew; x.stroke(); }
}
/** what one sees deeper in the stone: splinters of light and shade */
function depth(x, p, P, R, n = 4, a = .26) { x.save(); poly(x, p); x.clip(); const any = () => { const u = p[R() * p.length | 0], w = p[R() * p.length | 0], t = R(); return [lerp(u[0], w[0], t), lerp(u[1], w[1], t)]; }; for (let i = 0; i < n; i++) { poly(x, [any(), any(), any()]); x.fillStyle = ink(P, R() < .55 ? .85 + .15 * R() : .05, R(), a * (.4 + .6 * R())); x.fill(); } x.restore(); }
const GOLD = '#fff6c4 #f0bf58 #a8691f #5f340c #d99a3a #ffe9a0 #b87a28', gold = (x, r = 7, a = 1) => { const g = x.createLinearGradient(-r * .7, -r * .8, r * .7, r * .8), c = GOLD.split(' '); c.forEach((q, i) => { g.addColorStop(i / (c.length - 1), q); }); return g; };
/** strokes the current path as a gold wire */
function wire(x, w = .3, r = 7) { x.strokeStyle = 'rgba(14,7,2,.85)'; x.lineWidth = w * 1.9; x.stroke(); x.strokeStyle = gold(x, r); x.lineWidth = w; x.stroke(); x.strokeStyle = 'rgba(255,248,214,.55)'; x.lineWidth = w * .28; x.stroke(); }
const ring = (x, r, cx = 0, cy = 0) => { x.beginPath(); x.arc(cx, cy, r, 0, TAU); };
function bead(x, [cx, cy], r) { ring(x, r * 1.25, cx, cy); x.fillStyle = 'rgba(14,7,2,.8)'; x.fill(); const g = x.createRadialGradient(cx - r * .35, cy - r * .4, 0, cx, cy, r); g.addColorStop(0, '#fffbe0'); g.addColorStop(.4, '#f0bf58'); g.addColorStop(1, '#6b3c10'); ring(x, r, cx, cy); x.fillStyle = g; x.fill(); }
function halo(x, r, c = '3,6,14', a = .75, inner = .55) { const g = x.createRadialGradient(0, 0, r * inner, 0, 0, r); g.addColorStop(0, `rgba(${c},${a})`); g.addColorStop(1, `rgba(${c},0)`); ring(x, r); x.fillStyle = g; x.fill(); }
/** a small star of light on a corner */
function glint(x, [cx, cy], r, a = .9, c = '255,255,255') { const g = x.createRadialGradient(cx, cy, 0, cx, cy, r); g.addColorStop(0, `rgba(${c},${a})`); g.addColorStop(.22, `rgba(${c},${a * .35})`); g.addColorStop(1, `rgba(${c},0)`); x.fillStyle = g; x.beginPath(); for (let i = 0; i < 8; i++) { const q = i % 2 ? r * .13 : r, t = i * TAU / 8; x.lineTo(cx + q * sin(t), cy - q * cos(t)); } x.closePath(); x.fill(); ring(x, r * .3, cx, cy); x.fill(); }
/** the same facet on a gleam layer: n = where it leans, b = how strongly it flashes */
function flash(x, p, nx, ny, b = .7) { const l = Math.hypot(nx, ny); if (l > .98) { nx *= .98 / l; ny *= .98 / l; } poly(x, p); x.fillStyle = `rgb(${128 + 127 * nx | 0},${128 + 127 * ny | 0},${165 * Math.min(1.5, b) | 0})`; x.fill(); }
const away = (p, k = 1, R = null) => { const m = mid(p), l = Math.hypot(...m) || 1, w = R ? (R() - .5) * 1.6 : 0; return [(m[0] * cos(w) - m[1] * sin(w)) / l * k, (m[0] * sin(w) + m[1] * cos(w)) / l * k]; };
// solid bodies: v = corners, f = faces (lists of corners); every face looks outwards
const turnX = (v, a) => v.map(([x, y, z]) => [x, y * cos(a) - z * sin(a), y * sin(a) + z * cos(a)]), turnY = (v, a) => v.map(([x, y, z]) => [x * cos(a) + z * sin(a), y, -x * sin(a) + z * cos(a)]), turnZ = (v, a) => v.map(([x, y, z]) => [x * cos(a) - y * sin(a), x * sin(a) + y * cos(a), z]);
function faces(v, f, s = 1, mx = 0, my = 0) { return f.map(q => { let n = N3(cross(sub(v[q[1]], v[q[0]]), sub(v[q[2]], v[q[0]]))); const c = q.reduce((a, i) => a.map((w, k) => w + v[i][k] / q.length), [0, 0, 0]); if (dot(n, c) < 0) n = n.map(w => -w); return { n, z: c[2], p: q.map(i => [v[i][0] * s + mx, v[i][1] * s + my]) }; }).sort((a, b) => a.z - b.z); }
const PHI = (1 + Math.sqrt(5)) / 2, ICO = (() => { const v = []; for (const a of [-1, 1]) for (const b of [-PHI, PHI]) v.push([0, a, b], [a, b, 0], [b, 0, a]); const V = v.map(N3), f = [], d = (a, b) => Math.hypot(...sub(a, b)); for (let i = 0; i < 12; i++) for (let j = i + 1; j < 12; j++) for (let k = j + 1; k < 12; k++) if (d(V[i], V[j]) < 1.1 && d(V[j], V[k]) < 1.1 && d(V[i], V[k]) < 1.1) f.push([i, j, k]); return { v: V, f }; })();
const face3 = (v, f) => { const c = N3(f.reduce((a, i) => a.map((q, k) => q + v[i][k]), [0, 0, 0])), y = Math.atan2(c[0], c[2]); let w = turnY(v, -y); return turnX(w, Math.atan2(c[1], Math.hypot(c[0], c[2]))); }; // turns a body so that this face (or corner) looks up

// ---------- opal, gold bars and tiles: what the ten hybrids are made of ----------
const FIRE = [['#12e6c4', '#2c8cff', '#8c50ff', '#2ce470', '#ff4c9c', '#ffa030', '#12c0ff', '#ff5a40'], ['#50fae0', '#78bcff', '#c8a0ff', '#90f898', '#ff94c8', '#ffd080', '#60e4ff', '#ff9c88'], ['#ff7ca4', '#ffb468', '#c89cff', '#ff6c58', '#ffe08c', '#70f0d8', '#ff94e0', '#ffa088']].map(l => l.map(rgb));
const MILK = [['#04142a #0c4470 #1c88b8 #70dcec #f2ffff', '#0a0824 #2a2468 #5a50b4 #b4acf0 #f8f6ff'], ['#125674 #3cb0cc #8ce6ec #d8fcf8 #ffffff', '#44308c #8c6ce0 #c4a8ff #ece4ff #ffffff'], ['#50182c #b85470 #f4a8b0 #ffe2d8 #ffffff', '#4c2414 #c47848 #f8c898 #fff0d8 #ffffff']]; // the stone under the fire, where the month does not colour it
/** the patches of an opal: a net of small cells, worked out once for every stone */
const CELLS = (() => { const R = dice(4242), n = 11, s = 1.62, G = (i, j) => pts[(i + n) % n * n + (j + n) % n], pts = Array.from({ length: n * n }, () => [(R() - .5) * .8, (R() - .5) * .8]), out = []; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const o = G(i, j), c = [(i - 5 + o[0]) * s, (j - 5 + o[1]) * s]; let p = [[c[0] - 3, c[1] - 3], [c[0] + 3, c[1] - 3], [c[0] + 3, c[1] + 3], [c[0] - 3, c[1] + 3]]; for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) { if (!a && !b) continue; const w = G(i + a, j + b), d = [(i + a - 5 + w[0]) * s, (j + b - 5 + w[1]) * s], m = mid([c, d]), N = [d[0] - c[0], d[1] - c[1]], f = q => (q[0] - m[0]) * N[0] + (q[1] - m[1]) * N[1], q = []; p.forEach((u, t) => { const v = p[(t + 1) % p.length], A = f(u), B = f(v); if (A <= 0) q.push(u); if (A * B < 0) q.push([lerp(u[0], v[0], A / (A - B)), lerp(u[1], v[1], A / (A - B))]); }); p = q; } out.push({ c, p, r: [R(), R(), R()] }); } return out; })();
/** the fire of an opal inside a facet; v = how much light falls on the facet, seed = which piece of the stone, m = its middle */
function fire(x, p, k, v, seed, m = mid(p), z = 1, a = 1) {
  const R = dice(seed), t = R() * TAU, ox = (R() - .5) * 7, oy = (R() - .5) * 7, far = Math.max(...p.map(q => Math.hypot(q[0] - m[0], q[1] - m[1]))) / z + 1.4, sh = R() * 8 | 0; x.save(); poly(x, p); x.clip(); x.translate(m[0], m[1]); x.rotate(t); x.scale(z, z); x.translate(ox, oy);
  for (const { c, p: q, r } of CELLS) { if (Math.hypot(c[0] + ox, c[1] + oy) > far) continue; const h = FIRE[k][(r[0] * 5 + sh | 0) % 8].map(u => Math.min(255, u * (.60 + .62 * v) + 60 * Math.max(0, v - .65)) | 0).join(), al = Math.min(1, a * (.34 + .80 * r[1])), w = r[2] * TAU, g = x.createLinearGradient(c[0] - sin(w), c[1] - cos(w), c[0] + sin(w), c[1] + cos(w)); g.addColorStop(0, `rgba(${h},${al})`); g.addColorStop(.55, `rgba(${h},${al * .62})`); g.addColorStop(1, `rgba(${h},${al * .08})`); poly(x, q); x.fillStyle = g; x.fill(); } x.restore();
}
/** a round gold bar with a dark rim and a light on it */
const BAR = '#ffeecb #e6ad66 #9c5a26 #4c290c #cc8a48 #ffdca4 #aa6a30', brass = (x, r) => { const g = x.createLinearGradient(-r * .7, -r * .8, r * .7, r * .8); BAR.split(' ').forEach((q, i) => g.addColorStop(i / 6, q)); return g; };
function rod(x, w, r = 7) { x.strokeStyle = 'rgba(8,4,4,.92)'; x.lineWidth = w * 1.75; x.stroke(); x.strokeStyle = brass(x, r); x.lineWidth = w; x.stroke(); x.strokeStyle = 'rgba(255,246,222,.62)'; x.lineWidth = w * .26; x.stroke(); }
const bar = (x, a, b, w, r) => { x.beginPath(); x.moveTo(a[0], a[1]); x.lineTo(b[0], b[1]); rod(x, w, r); }, frame = (x, p, w, r) => { poly(x, p); rod(x, w, r); };
function knob(x, [cx, cy], r) { ring(x, r * 1.22, cx, cy); x.fillStyle = 'rgba(8,4,4,.9)'; x.fill(); const g = x.createRadialGradient(cx - r * .35, cy - r * .4, 0, cx, cy, r); g.addColorStop(0, '#fff8e4'); g.addColorStop(.42, '#e2a560'); g.addColorStop(1, '#5a2f10'); ring(x, r, cx, cy); x.fillStyle = g; x.fill(); }
/** a tile cut like a gem: slanting sides around a flat table. f(points, normal, isTable) */
const jewel = (p, q, f) => { const c = mid(p), t = p.map(u => [lerp(c[0], u[0], q), lerp(c[1], u[1], q)]); p.forEach((u, i) => { const j = (i + 1) % p.length, m = mid([u, p[j]]), e = [p[j][1] - u[1], u[0] - p[j][0]], s = (m[0] - c[0]) * e[0] + (m[1] - c[1]) * e[1] < 0 ? -1 : 1; f([u, p[j], t[j], t[i]], slope(Math.atan2(e[0] * s, -e[1] * s), .78), 0); }); f(t, [0, 0, 1], 1); };
const PH = (v, k = 0) => light(v) * 1.12 - .02 + k; // light on a facet, strong enough to be seen when small
// rosettes: n directions of equal length; ring r holds n tiles of angle r * 360 / n. n = 10 gives the tiles of Penrose, n = 8 the windows of a tesseract
const rosette = (n, u, a0 = 0) => { const e = Array.from({ length: n }, (_, i) => at(u, a0 + i * TAU / n)), V = (r, k) => { let q = [0, 0]; for (let j = 0; j < r; j++) q = [q[0] + e[(k + j) % n][0], q[1] + e[(k + j) % n][1]]; return q; }; return { V, tile: (r, k) => [V(r - 1, k + 1), V(r, k), V(r + 1, k), V(r, k + 1)] }; };
const DOD = ICO.f.map(f => N3(f.reduce((a, j) => a.map((q, d) => q + ICO.v[j][d]), [0, 0, 0]))), DODE = (() => { const E = []; ICO.f.forEach((f, i) => ICO.f.forEach((g, j) => { if (i < j && f.filter(q => g.includes(q)).length === 2) E.push([i, j]); })); return E; })(), ICOE = (() => { const E = []; ICO.v.forEach((a, i) => ICO.v.forEach((b, j) => { if (i < j && Math.hypot(...sub(a, b)) < 1.1) E.push([i, j]); })); return E; })();
const lookAt = (v, c) => { const y = Math.atan2(c[0], c[2]); return u => { const w = turnY(u, -y), z = turnY([c], -y)[0]; return turnX(w, Math.atan2(z[1], z[2])); }; }; // turns bodies so that the direction c looks up
const TIP = lookAt(null, ICO.v[0]), FACE = lookAt(null, DOD[0]), icoTip = TIP(ICO.v), icoFace = FACE(ICO.v), dodTip = TIP(DOD), dodFace = FACE(DOD), P2 = (v, s) => [v[0] * s, v[1] * s];
/** an icosahedron from above. f(points, normal, number) for every face one can see */
const ico = (V, s, f) => faces(V, ICO.f, s).forEach((q, i) => q.n[2] > .02 && f(q.p, q.n, i));

const blooms = [
{ id: 'mix-heart', name: 'Opal in a Cage', about: 'An icosahedron cut from fire opal floats inside a gold cage that turns around it.', from: 'Caged Icosahedron + Fire Opal', size: 8.6, fit: .79, kinds: 3, tint,
  layers: [{ sway: .10, open: [.94, 1.12] }, { sway: .10, open: [.94, 1.12], tint: false }, { sway: .10, open: [.94, 1.12], gleam: 1 }, { spin: -.07, twist: -.63, open: [.95, 1.24], tint: false }],
  draw(x, l, k) {
    const P = CLEAR[k], s = 6.3;
    if (l === 0) { ico(icoTip, s, (p, n) => facet(x, p, P, PH(n, .06), { h: .1, edge: 0, dv: .2 })); return; }
    if (l === 1) { ico(icoTip, s, (p, n, i) => fire(x, p, k, light(n), 11 + i * 7, mid(p), .95, k === 1 ? .60 : .66)); ico(icoTip, s, p => { poly(x, p); x.strokeStyle = 'rgba(4,4,16,.55)'; x.lineWidth = .3; x.stroke(); x.strokeStyle = 'rgba(255,255,255,.72)'; x.lineWidth = .12; x.stroke(); }); glint(x, [-2.9, -3.6], 1.7); glint(x, [3.4, 2.6], 1.1, .8); return; }
    if (l === 2) { ico(icoTip, s, (p, n) => flash(x, p, n[0] * 1.2, n[1] * 1.2, .85)); return; }
    const W = dodTip, r = 7.55; DODE.map(([i, j]) => [W[i], W[j]]).sort((a, b) => a[0][2] + a[1][2] - b[0][2] - b[1][2]).forEach(([a, b]) => { const z = (a[2] + b[2]) / 2; if (z > -.2) bar(x, P2(a, r), P2(b, r), .30 + .16 * Math.max(0, z)); }); W.forEach(a => a[2] > -.3 && knob(x, P2(a, r), .42 + .16 * Math.max(0, a[2])));
  } },
{ id: 'mix-star-cage', name: 'Star Cage', about: 'A glass icosahedron sits in the middle of a tesseract, held by an eight-pointed star of gold bars.', from: 'Caged Icosahedron + Tesseract', size: 8.4, fit: .80, kinds: 3, tint,
  layers: [{ spin: .05, twist: .785, open: [.95, 1.24] }, { spin: .05, twist: .785, open: [.95, 1.24], tint: false }, { sway: .14, twist: -.5, open: [.95, 1.28] }, { sway: .14, twist: -.5, open: [.95, 1.28], gleam: 1 }],
  draw(x, l, k) {
    const P = CLEAR[k], T = Array.from({ length: 8 }, (_, i) => at(7.3, i * TAU / 8)), S = dice(5 + k);
    if (l === 0) { poly(x, T); x.fillStyle = ink(P, .10, .9, .8); x.fill(); for (let i = 0; i < 8; i++) { const a = T[i], b = T[(i + 1) % 8], c = T[(i + 3) % 8], o = [0, 0], q = at(5.25, (i + .5) * TAU / 8); facet(x, [a, b, q], P, i % 2 ? .62 : .44, { h: .1, edge: 0, dv: .16 }); facet(x, [a, q, o], P, .30 + .22 * (i % 2), { h: .8, edge: 0, a: .9 }); facet(x, [b, q, o], P, .12 + .20 * (i % 2), { h: 1, edge: 0, a: .9 }); } return; }
    if (l === 1) { for (let i = 0; i < 8; i++) bar(x, T[i], T[(i + 3) % 8], .34); frame(x, T, .46); T.forEach(p => knob(x, p, .58)); return; }
    if (l === 3) { ico(icoFace, 4.5, (p, n) => flash(x, p, n[0] * 1.2, n[1] * 1.2, .8)); return; }
    halo(x, 5.3, '2,3,10', .85, .7); ico(icoFace, 4.5, (p, n) => { facet(x, p, P, PH(n, .08), { h: S() * .8, edge: 0, dv: .24 }); depth(x, p, P, S, 3, .3); }); ico(icoFace, 4.5, p => { poly(x, p); x.strokeStyle = ink(P, 1, 0, .95); x.lineWidth = .15; x.stroke(); });
  } },
{ id: 'mix-opal-tiles', name: 'Opal Mosaic', about: 'Penrose tiles cut from fire opal wake up one after another around a gold-rimmed star.', from: 'Fire Opal + Penrose Star', size: 8, fit: .82, kinds: 3, tint,
  layers: [{ sway: .05, open: [.95, 1.12] }, { sway: .05, open: [.95, 1.12], tint: false }, { sway: .05, open: [.95, 1.12], gleam: 1 }, { sway: -.08, twist: -1.257, open: [.92, 1.4], tint: false }],
  draw(x, l, k) {
    const P = CLEAR[k], S = dice(31 + k), G = (a, b) => [a[0] + (b[0] - a[0]) / PHI, a[1] + (b[1] - a[1]) / PHI]; let T = []; for (let i = 0; i < 10; i++) { const b = at(7.2, (2 * i - 1) * Math.PI / 10), c = at(7.2, (2 * i + 1) * Math.PI / 10); T.push(i % 2 ? [0, [0, 0], b, c] : [0, [0, 0], c, b]); }
    for (let s = 0; s < 2; s++) { const N = []; T.forEach(([t, a, b, c]) => { if (!t) { const p = G(a, b); N.push([0, c, p, b], [1, p, c, a]); } else { const q = G(b, a), r = G(b, c); N.push([1, r, c, a], [1, q, r, b], [0, r, q, a]); } }); T = N; }
    const key = m => Math.round(m[0] * 7) * 131 + Math.round(m[1] * 7) * 7919;
    if (l === 3) { const st = (r, q) => Array.from({ length: 10 }, (_, i) => at(i % 2 ? q : r, i * TAU / 10)), o = st(3.5, 1.55); halo(x, 3.9, '2,3,12', .8, .4); for (let i = 0; i < 10; i++) { const p = [[0, 0], o[i], o[(i + 1) % 10]], n = slope((i + .5) * TAU / 10 + (i % 2 ? -.7 : .7), .75); facet(x, p, MILK[k], PH(n, .05), { edge: 0 }); fire(x, p, k, light(n) + .1, 70 + (i / 2 | 0), [0, 0], .8, .5); } frame(x, o, .30, 3); return; }
    if (l === 2) { T.forEach(([, a, b, c]) => { const w = dice(key(mid([b, c]))), q = w() * TAU; flash(x, [a, b, c], sin(q), cos(q), .85); }); return; }
    if (l === 0) { T.forEach(([t, a, b, c]) => { const m = mid([b, c]), n = slope(Math.atan2(m[0] - a[0], -(m[1] - a[1])), .72); facet(x, [a, b, c], P, PH(n, t ? -.04 : .14), { h: t ? .7 : 0, edge: 0 }); }); return; }
    T.forEach(([, a, b, c]) => { const m = mid([b, c]), n = slope(Math.atan2(m[0] - a[0], -(m[1] - a[1])), .72); fire(x, [a, b, c], k, light(n) + .10, key(m), m, .9, k === 1 ? .58 : .64); }); T.forEach(([, a, b, c]) => { x.beginPath(); x.moveTo(...c); x.lineTo(...a); x.lineTo(...b); rod(x, .22); }); frame(x, Array.from({ length: 10 }, (_, i) => at(7.2, (2 * i + 1) * Math.PI / 10)), .42);
  } },
{ id: 'mix-diamonds', name: 'Diamond Tesseract', about: 'A cube of many dimensions whose windows are Penrose diamonds, with a smaller one turning inside.', from: 'Penrose Star + Tesseract', size: 8.4, fit: .80, kinds: 3, tint,
  layers: [{ sway: .07, twist: .2, open: [.95, 1.22] }, { sway: .07, twist: .2, open: [.95, 1.22], gleam: 1 }, { sway: .07, twist: .2, open: [.95, 1.22], tint: false }, { spin: -.06, twist: -.942, open: [.92, 1.42], tint: false }],
  draw(x, l, k) {
    const P = CLEAR[k], S = dice(41 + k), R = rosette(10, 2.8), D = Array.from({ length: 10 }, (_, i) => R.V(3, i)), tiles = f => { for (let i = 0; i < 10; i++) f(R.tile(2, i), 2, i); };
    if (l === 0) { poly(x, D); x.fillStyle = ink(P, .06, .9, .7); x.fill(); for (let i = 0; i < 10; i++) { const a = D[i], b = D[(i + 1) % 10], c = R.V(2, i + 1); facet(x, [a, b, c], P, i % 2 ? .22 : .12, { h: 1, a: .75, edge: 0 }); } tiles(p => jewel(p, .58, (q, n, top) => { facet(x, q, P, top ? .40 + .16 * S() : PH(n, .06), { h: top ? .55 : 0, edge: .4, dv: .2 }); top && depth(x, q, P, S, 3, .34); })); return; }
    if (l === 1) { tiles((p, r, i) => jewel(p, .58, (q, n, top) => flash(x, q, top ? sin(i * 2.4) : n[0] * 1.25, top ? cos(i * 2.4) : n[1] * 1.25, .9))); return; }
    if (l === 2) { tiles(p => frame(x, p, .26)); frame(x, D, .42); D.forEach(p => knob(x, p, .48)); return; }
    halo(x, 3.9, '2,3,12', .85, .7); const Q = rosette(10, 1.24, TAU / 20); for (let i = 0; i < 10; i++) jewel(Q.tile(2, i), .5, (q, n, top) => facet(x, q, MILK[k], top ? (i % 2 ? .74 : .30) : PH(n, .08), { h: i % 2 ? 1 : 0, edge: 0 })); for (let i = 0; i < 10; i++) { facet(x, Q.tile(1, i), MILK[k], i % 2 ? .5 : .2, { h: i % 2, edge: 0 }); frame(x, Q.tile(2, i), .15, 3); } const E = Array.from({ length: 10 }, (_, i) => Q.V(3, i)); frame(x, E, .26, 3); E.forEach(p => knob(x, p, .28));
  } },
{ id: 'mix-ball', name: 'Diamond Sun', about: 'A ball made of thirty Penrose diamonds, with ten long glass diamonds turning behind it as rays.', from: 'Caged Icosahedron + Penrose Star', size: 8.8, fit: .78, kinds: 3, tint,
  layers: [{ spin: .06, twist: .628, open: [.92, 1.42] }, { sway: -.10, twist: -.4, open: [.96, 1.16] }, { sway: -.10, twist: -.4, open: [.96, 1.16], gleam: 1 }, { sway: -.10, twist: -.4, open: [.96, 1.16], tint: false }],
  draw(x, l, k) {
    const P = CLEAR[k], S = dice(51 + k), s = 5.25, A = icoTip.map(v => P2(v, s)), B = dodTip.map(v => P2(v, s * 1.732 / 1.902)), F = ICOE.map(([i, j]) => { const g = ICO.f.map((f, q) => f.includes(i) && f.includes(j) ? q : -1).filter(q => q >= 0), n = N3(icoTip[i].map((q, d) => q + icoTip[j][d])); return { p: [A[i], B[g[0]], A[j], B[g[1]]], n, z: n[2] }; }).filter(f => f.z > .02).sort((a, b) => a.z - b.z);
    if (l === 0) { for (let i = 0; i < 10; i++) { const a = i * TAU / 10, big = i % 2, p = [at(2, a), at(5.3, a - .20), at(big ? 7.0 : 8.0, a), at(5.3, a + .20)]; [[p[0], p[1], p[2]], [p[0], p[3], p[2]]].forEach((q, j) => { facet(x, q, P, j ? .34 : .84, { h: big ? .6 : 0, edge: 0, dv: .2 }); }); poly(x, p); x.strokeStyle = 'rgba(4,4,14,.8)'; x.lineWidth = .3; x.stroke(); x.strokeStyle = ink(P, .95, 0, .9); x.lineWidth = .13; x.stroke(); } halo(x, 6.4, '2,3,10', .8, .72); return; }
    if (l === 2) { F.forEach(f => flash(x, f.p, f.n[0] * 1.2, f.n[1] * 1.2, .95)); return; }
    if (l === 1) { F.forEach(f => jewel(f.p, .62, (q, n, top) => { const m = N3([f.n[0] + n[0] * .55, f.n[1] + n[1] * .55, f.n[2] + .1]); facet(x, q, P, top ? PH(f.n, .02) : PH(m, .06), { h: top ? .75 : .05, edge: top ? .5 : 0, dv: .22 }); top && depth(x, q, P, S, 3, .3); })); return; }
    F.forEach(f => frame(x, f.p, .20 + .10 * f.z, 6)); A.forEach((p, i) => icoTip[i][2] > .3 && i && knob(x, p, .40)); B.forEach((p, i) => dodTip[i][2] > .1 && knob(x, p, .26));
  } },
{ id: 'mix-cubes', name: 'Opal Hypercube', about: 'A cube of fire opal inside a cube of glass and gold: the inner one turns and grows when held.', from: 'Fire Opal + Tesseract', size: 8.8, fit: .78, kinds: 3, tint, turns: false,
  layers: [{ sway: .09, open: [.94, 1.20] }, { sway: .09, open: [.94, 1.20], tint: false }, { sway: -.16, twist: 1.571, open: [.92, 1.42] }, { sway: -.16, twist: 1.571, open: [.92, 1.42], tint: false }, { sway: -.16, twist: 1.571, open: [.92, 1.42], gleam: 1 }],
  draw(x, l, k) {
    const P = CLEAR[k], C = [0, 1, 2, 3, 4, 5, 6, 7].map(i => [i & 1 ? 1 : -1, i & 2 ? 1 : -1, i & 4 ? 1 : -1]), CF = [[0, 1, 3, 2], [4, 5, 7, 6], [0, 1, 5, 4], [2, 3, 7, 6], [0, 2, 6, 4], [1, 3, 7, 5]], V = turnZ(turnX(turnY(C, .62), -.50), 0), W = turnZ(turnX(turnY(C, Math.PI / 4), -.6155), 0), O = V.map(v => { const f = 4.55 * (1 + v[2] * .10); return [v[0] * f, v[1] * f]; }), s = 2.75;
    if (l === 0) { CF.map(q => { const n = N3(q.reduce((a, i) => a.map((w, d) => w + V[i][d]), [0, 0, 0])); return { q, n }; }).sort((a, b) => a.n[2] - b.n[2]).forEach(({ q, n }) => { const back = n[2] < 0; facet(x, q.map(i => O[i]), P, back ? .16 + .4 * light(n.map(u => -u)) : PH(n, -.02), { h: back ? 1 : .2, a: back ? .95 : .42, edge: 0, dv: .22 }); }); return; }
    if (l === 1) { const E = []; for (let i = 0; i < 8; i++) for (const b of [1, 2, 4]) if (!(i & b)) E.push([i, i | b]); for (let i = 0; i < 8; i++) bar(x, O[i], P2(W[i], s * .9), .22); E.sort((a, b) => V[a[0]][2] + V[a[1]][2] - V[b[0]][2] - V[b[1]][2]).forEach(([a, b]) => { const z = V[a][2] + V[b][2]; bar(x, O[a], O[b], z > 0 ? .50 : .32); }); V.forEach((v, i) => knob(x, O[i], v[2] > 0 ? .62 : .46)); return; }
    const F = faces(W, CF, s).filter(q => q.n[2] > .02); if (l === 2) { halo(x, 4.9, '2,3,10', .85, .6); F.forEach(q => facet(x, q.p, P, PH(q.n, .02), { h: .3, edge: 0, dv: .22 })); return; }
    if (l === 4) { F.forEach(q => flash(x, q.p, q.n[0] * 1.25, q.n[1] * 1.25, .6)); return; }
    F.forEach((q, i) => fire(x, q.p, k, light(q.n) + .05, 300 + i * 13, mid(q.p), .95, k === 1 ? .84 : .98)); F.forEach(q => frame(x, q.p, .24, 4)); glint(x, F[0].p[0], 1.3, .8);
  } },
{ id: 'mix-hyper', name: 'Hyper Opal', about: 'A gold icosahedron holds a smaller one of fire opal by twelve bars, like a tesseract holds its inner cube.', from: 'Caged Icosahedron + Fire Opal + Tesseract', size: 8.4, fit: .80, kinds: 3, tint,
  layers: [{ sway: -.08, open: [.95, 1.24] }, { sway: -.08, open: [.95, 1.24], tint: false }, { sway: .12, twist: 1.047, open: [.92, 1.36] }, { sway: .12, twist: 1.047, open: [.92, 1.36], tint: false }, { sway: .12, twist: 1.047, open: [.92, 1.36], gleam: 1 }],
  draw(x, l, k) {
    const P = CLEAR[k], O = icoFace.map(v => P2(v, 7.6)), s = 4.2;
    if (l === 0) { ICO.f.map(q => ({ p: q.map(i => O[i]), n: N3(q.reduce((a, i) => a.map((w, d) => w + icoFace[i][d]), [0, 0, 0])) })).filter(q => q.n[2] > -.02).forEach(({ p, n }) => facet(x, p, P, PH(n, -.02), { h: .6, a: .9, edge: 0, dv: .26 })); return; }
    if (l === 1) { ICOE.map(([i, j]) => ({ i, j, z: icoFace[i][2] + icoFace[j][2] })).sort((a, b) => a.z - b.z).forEach(({ i, j, z }) => z > -.9 && bar(x, O[i], O[j], z > .2 ? .44 : .34)); O.forEach((p, i) => { if (icoFace[i][2] > -.3) knob(x, p, .56); }); return; }
    if (l === 2) { halo(x, 4.9, '2,3,10', .7, .8); ico(icoFace, s, (p, n) => facet(x, p, P, PH(n, .04), { h: .2, edge: 0, dv: .22 })); return; }
    if (l === 4) { ico(icoFace, s, (p, n) => flash(x, p, n[0] * 1.25, n[1] * 1.25, .72)); return; }
    ico(icoFace, s, (p, n, i) => fire(x, p, k, light(n) + .06, 500 + i * 11, mid(p), .85, k === 1 ? .80 : .94)); ico(icoFace, s, p => { poly(x, p); x.strokeStyle = 'rgba(4,4,16,.6)'; x.lineWidth = .3; x.stroke(); x.strokeStyle = 'rgba(255,255,255,.85)'; x.lineWidth = .13; x.stroke(); }); glint(x, [-2, -2.8], 1.4);
  } },
{ id: 'mix-starheart', name: 'Star of the Opal', about: 'Five great Penrose diamonds open like a star around a many-sided opal heart.', from: 'Caged Icosahedron + Fire Opal + Penrose Star', size: 9, fit: .76, kinds: 3, tint,
  layers: [{ sway: -.10, twist: -.628, open: [.94, 1.40] }, { sway: .08, twist: .628, open: [.94, 1.30] }, { sway: .08, twist: .628, open: [.94, 1.30], tint: false }, { sway: -.06, open: [.95, 1.25], tint: false }, { sway: -.06, open: [.95, 1.25], gleam: 1 }],
  draw(x, l, k) {
    const P = CLEAR[k], S = dice(81 + k), R = rosette(5, 4.95, -TAU / 10), Q = rosette(5, 4.3, 0), s = 3.7;
    if (l === 0) { for (let i = 0; i < 5; i++) jewel(Q.tile(1, i), .66, (q, n, top) => facet(x, q, P, top ? .16 : PH(n, -.12), { h: 1, edge: .3, dv: .16 })); for (let i = 0; i < 5; i++) { poly(x, Q.tile(1, i)); x.strokeStyle = ink(P, .8, 1, .9); x.lineWidth = .16; x.stroke(); } return; }
    if (l === 1) { halo(x, 6.4, '2,3,10', .55, .6); for (let i = 0; i < 5; i++) { const p = R.tile(1, i), c = mid([p[1], p[3]]); [[p[0], p[1], c], [p[1], p[2], c], [p[2], p[3], c], [p[3], p[0], c]].forEach((q, j) => { const m = mid(q), n = slope(Math.atan2(m[0] - c[0], -(m[1] - c[1])), .72); facet(x, q, P, PH(n, .08), { h: j % 2 * .35, edge: .5, dv: .22 }); depth(x, q, P, S, 3, .32); }); } return; }
    if (l === 2) { for (let i = 0; i < 5; i++) frame(x, R.tile(1, i), .36); for (let i = 0; i < 5; i++) { knob(x, R.V(2, i), .58); knob(x, R.V(1, i), .42); } return; }
    if (l === 4) { ico(icoTip, s, (p, n) => flash(x, p, n[0] * 1.25, n[1] * 1.25, .72)); return; }
    halo(x, 4.6, '2,3,10', .9, .7); ico(icoTip, s, (p, n, i) => { facet(x, p, MILK[k], PH(n, .02), { edge: 0, dv: .2 }); fire(x, p, k, light(n) + .10, 700 + i * 9, mid(p), .82, .85); }); ico(icoTip, s, p => { poly(x, p); x.strokeStyle = 'rgba(4,4,16,.55)'; x.lineWidth = .28; x.stroke(); x.strokeStyle = 'rgba(255,255,255,.8)'; x.lineWidth = .12; x.stroke(); }); frame(x, icoTip.filter(v => Math.abs(v[2]) < .9).map(v => P2(v, s)).sort((a, b) => Math.atan2(a[0], a[1]) - Math.atan2(b[0], b[1])), .32, 4);
  } },
{ id: 'mix-eight', name: 'Opal Star of Eight', about: 'The windows of a tesseract become opal diamonds and squares, with a second star turning in its heart.', from: 'Fire Opal + Penrose Star + Tesseract', size: 8.8, fit: .78, kinds: 3, tint,
  layers: [{ sway: .08, twist: .393, open: [.94, 1.24] }, { sway: .08, twist: .393, open: [.94, 1.24], tint: false }, { sway: .08, twist: .393, open: [.94, 1.24], gleam: 1 }, { spin: -.07, twist: -1.178, open: [.92, 1.45], tint: false }],
  draw(x, l, k) {
    const P = CLEAR[k], R = rosette(8, 3.12), T = f => { for (let i = 0; i < 8; i++) f(R.tile(1, i), 0, i); for (let i = 0; i < 8; i++) f(R.tile(2, i), 1, i); };
    if (l === 0) { T((p, sq, i) => jewel(p, sq ? .62 : .5, (q, n, top) => facet(x, q, P, top ? (sq ? .46 : .34) : PH(n, .06), { h: sq ? 0 : .8, edge: 0, dv: .22 }))); return; }
    if (l === 1) { T((p, sq, i) => { if (sq) jewel(p, .62, (q, n, top) => { if (top) { fire(x, q, k, .72, 900 + i * 17, mid(q), .85, .9); poly(x, q); x.strokeStyle = 'rgba(255,255,255,.75)'; x.lineWidth = .11; x.stroke(); } }); }); T((p, sq) => frame(x, p, sq ? .36 : .24)); for (let i = 0; i < 8; i++) { knob(x, R.V(3, i), .52); knob(x, R.V(2, i), .36); } return; }
    if (l === 2) { T((p, sq, i) => jewel(p, sq ? .62 : .5, (q, n, top) => flash(x, q, top ? sin(i * 2.4 + sq) : n[0] * 1.25, top ? cos(i * 2.4 + sq) : n[1] * 1.25, top ? 1.1 : .8))); return; }
    halo(x, 4.2, '2,3,10', .9, .72); const Q = rosette(8, 1.52, TAU / 16); for (let i = 0; i < 8; i++) { const p = Q.tile(2, i), n = slope((i + 1.5) * TAU / 8, .7); facet(x, p, MILK[k], PH(n, .04), { edge: 0 }); fire(x, p, k, light(n) + .15, 990 + i * 7, mid(p), .7, .8); } for (let i = 0; i < 8; i++) facet(x, Q.tile(1, i), MILK[k], i % 2 ? .62 : .16, { h: 1, edge: 0 }); for (let i = 0; i < 8; i++) { frame(x, Q.tile(2, i), .20, 3); knob(x, Q.V(3, i), .27); }
  } },
{ id: 'mix-crown', name: 'Crown of Four', about: 'All four in one: an opal icosahedron in a gold tesseract star, crowned by Penrose diamonds that spread out.', from: 'Caged Icosahedron + Fire Opal + Penrose Star + Tesseract', size: 9.2, fit: .74, kinds: 3, tint,
  layers: [{ sway: .06, twist: .393, open: [.93, 1.40] }, { sway: .06, twist: .393, open: [.93, 1.40], tint: false }, { spin: -.06, twist: -.785, open: [.95, 1.18], tint: false }, { sway: -.08, twist: .6, open: [.95, 1.3], tint: false }, { sway: -.08, twist: .6, open: [.95, 1.3], gleam: 1 }],
  draw(x, l, k) {
    const P = CLEAR[k], S = dice(101 + k), s = 4.45, dia = (a, r0, r1, w) => [at(r0, a), at((r0 + r1) / 2, a - w), at(r1, a), at((r0 + r1) / 2, a + w)], pet = f => { for (let i = 0; i < 8; i++) f(dia((i + .5) * TAU / 8, 4.4, 7.4, .20), 0, i); for (let i = 0; i < 8; i++) f(dia(i * TAU / 8, 4.4, 8.4, .33), 1, i); };
    if (l === 0) { pet((p, b) => jewel(p, .55, (q, n, top) => { facet(x, q, P, top ? (b ? .52 : .26) : PH(n, b ? .10 : -.10), { h: b ? .05 : 1, edge: .3, dv: .2 }); })); return; }
    if (l === 1) { pet((p, b, i) => { if (b) jewel(p, .55, (q, n, top) => top && fire(x, q, k, .7, 1200 + i * 19, mid(q), .75, .62)); if (b) frame(x, p, .34); else { poly(x, p); x.strokeStyle = 'rgba(255,255,255,.5)'; x.lineWidth = .1; x.stroke(); } if (b) knob(x, p[2], .40); }); return; }
    if (l === 2) { const T = Array.from({ length: 8 }, (_, i) => at(5.75, i * TAU / 8 + TAU / 16)); poly(x, T); x.fillStyle = ['#0b1230', '#20385a', '#3c1230'][k]; x.fill(); for (let i = 0; i < 8; i++) bar(x, T[i], T[(i + 3) % 8], .32, 5); frame(x, T, .42, 5); T.forEach(p => knob(x, p, .52)); return; }
    if (l === 4) { ico(icoFace, s, (p, n) => flash(x, p, n[0] * 1.25, n[1] * 1.25, .72)); return; }
    halo(x, 5.0, '2,3,10', .9, .72); ico(icoFace, s, (p, n, i) => { facet(x, p, MILK[k], PH(n, .02), { edge: 0, dv: .2 }); fire(x, p, k, light(n) + .10, 1400 + i * 9, mid(p), .9, 1); }); ico(icoFace, s, p => { poly(x, p); x.strokeStyle = 'rgba(4,4,16,.6)'; x.lineWidth = .28; x.stroke(); x.strokeStyle = 'rgba(255,255,255,.85)'; x.lineWidth = .12; x.stroke(); });
  } },
];

blooms.forEach(b => { const f = b.fit, draw = b.draw; b.size = Math.max(7.6, b.size * f); b.draw = (x, l, k) => { if (!l) halo(x, 7.5, '2,4,11', .80, .74); x.save(); x.scale(f, f); draw(x, l, k); x.restore(); }; }); // the ring of days lies around the shape, long tips look out between the rays
const theme = { id: 'mosaic', name: 'Mosaic', ring: 6.05, ray: [7.25, 8.6], today: [9.7, 9.6], clear: 8, starSize: 1.9,
  odd: '#5fb4e6', even: '#dcf6ff', first: '#ff9ee6', firstHalo: '#1c0622', firstGlow: '#e05cd0', done: '#ffd75e', doneGlow: '#ffb02e', halo: '#050912',
  disc: ['#0c2a3c', '#040a14'], discA: .3, litA: .5, firstDisc: ['#3a2050', '#150a28'], litDisc: ['#fff0b3', '#e79a1c'],
  letter: { fill: '#fff6df', odd: '#14607e', even: '#2fa9bd', title: '#1d7f9c' }, letterDark: '#03070f', star: { edge: '#1c1206', gold: '#e8a52a', light: '#ffe28a', core: '#fffdf2' }, text: '#e6f6ff' };

window.UO_set = { name: 'Mosaic', titles: ['Mosaic'], theme, backs: [back], blooms };
})();
