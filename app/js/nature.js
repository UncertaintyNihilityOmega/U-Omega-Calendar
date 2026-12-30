// The Nature theme: its background (watercolour leaves over wet paper) and its weeks (lotus flowers on their pads, from above).
// The leaves are a finished picture, app/leaves.webp, painted by tools/make-leaves.mjs: left half = top right corner, right half = bottom left corner.
(function (G) {
'use strict';
(G.UO_backs ||= []).push({ id: 'leaves', name: 'Leaves', image: 'leaves.webp', heat: 2.2, trace: 6, blow: .12, size: .085,
  // the paper: cream, with washes that dried with a dark rim, stains, drips and splashes. Alpha: how the paper drinks water
  paint: `
float wash(vec2 p,float at,out float rim){float n=fb(p),e=n-at;rim=exp(-pow((e-.006)/.011,2.));return smoothstep(0.,.05,e);}
vec4 paint(vec2 p){float A2=(B.z-.32)/1.48*.5;vec2 e=vec2(p.x/A2,p.y*2.);float g=fb(p*60.),f=fb(p*160.),n=fb(p*1.7+5.);
 vec3 c=mix(vec3(.965,.930,.830),vec3(.915,.890,.770),n);                                     // paper
 float far=max(0.,dot(e,normalize(vec2(-1.,-1.))))*.8+max(0.,dot(e,normalize(vec2(1.,.75))))*.62,edge=smoothstep(.35,1.5,far+(n-.5)*1.1);
 c=mix(c,vec3(.60,.74,.63),edge*.75);c=mix(c,vec3(.20,.42,.33),smoothstep(.75,1.7,far+(fb(p*3.+9.)-.5)*1.3)*.85);   // green gathers in the corners
 float r,w=wash(p*2.3+vec2(3.,8.),.52,r);c=mix(c,c*vec3(.86,.93,.84),w*.7);c*=1.-r*.13*vec3(1.,.72,.9);
 w=wash(p*3.7+vec2(21.,2.),.57,r);c=mix(c,c*vec3(.80,.90,.80),w*.6);c*=1.-r*.17*vec3(1.,.70,.92);
 w=wash(p*1.4+vec2(9.,31.),.55,r);c=mix(c,c*vec3(1.04,1.02,.96)+.02,w*.8);c*=1.-r*.10*vec3(.8,.7,1.);
 w=wash(vec2(p.x*9.,p.y*1.3)+40.,.63,r);c*=1.-(w*.05+r*.07)*vec3(1.,.7,.9)*smoothstep(-.1,.45,p.y);                      // drips
 for(int k=0;k<3;k++){float s=k==0?14.:k==1?31.:58.;vec2 q=p*s+float(k)*7.,i=floor(q),o=q-i-.2-.6*h2(i);float z=.03+.13*pow(h1(i+4.),4.),y=smoothstep(z,z*.6,length(o))*step(h1(i+9.),.16)*smoothstep(.40,.62,fb(p*2.6+float(k)*5.));c=mix(c,vec3(.10,.27,.20),y*.72);}
 c*=.955+.09*g;c*=.975+.05*f;return vec4(c,clamp(fb(p*7.+2.)*.75+.25*g,0.,1.));}`,
  live: `
vec4 lf(vec2 t,float half_,float b){float o=half_>.5?t.x:1.-t.x,q=half_>.5?1.-t.y:t.y;if(o>1.||q>1.)return vec4(0.);t=clamp(t,.005,.995);return texture2D(KL,vec2((t.x+half_)*.5,t.y),b)*smoothstep(0.,.015+.02*b,1.-max(o,q));}   // solid up to its corner of the screen, soft at the far ends
vec3 live(vec2 p,vec2 s){vec4 h=hand(s);vec3 w=wave(s);float ta=rings(s),z=clamp(A*1.22,.56,1.06);
 vec2 e=p+w.xy*.022;vec4 k=pic(e);vec3 c=k.rgb;
 float sun=.5+.5*sin(p.x*2.3+p.y*3.1+T*.13+2.*ns(p*1.7+T*.05));c*=.95+.10*sun*vec3(1.05,1.,.82);                       // light that wanders over the paper
 // the hand paints: the paper gets wet, green runs out to an uneven rim, hidden leaves come up, and all of it dries again
 float wet=h.y*1.15+(k.a-.5)*.42+ta*.16,m=smoothstep(.33,.47,wet),rim=exp(-pow((wet-.40)/.035,2.))*step(.03,h.y+ta);vec2 u=rot(.5)*e*1.25+vec2(.13,.42);u=abs(mod(u+1.,2.)-1.);vec4 gh=lf(u,step(.5,fract((p.x+p.y)*.35+.2)),1.);
 c=mix(c,c*vec3(.60,.86,.71),m*.62);c*=1.-m*gh.a*vec3(.52,.25,.40)*.85;c*=1.-rim*vec3(.50,.24,.38)*.55;c+=(w.x*-.5+w.y*.8)*.10+max(0.,w.z)*.05;
 // two branches in two corners. The wind moves the far leaves more, the hand pushes them aside
 vec2 g=vec2(ns(p*1.3+vec2(T*.16,3.)),ns(p*1.3+vec2(7.,T*.13)))-.5,fl=vec2(sin(T*.9+p.y*13.+p.x*5.),cos(T*.8+p.x*12.))*.0016,push=h.zw*.040-w.xy*.012;
 vec2 a=vec2(abs(A*.5+.02-p.x),.52-p.y),b=vec2(abs(p.x+A*.5+.02),p.y+.52);float da=dot(a,a),db=dot(b,b);
 vec2 oa=(g*.060+fl-push)*min(1.,da*1.8),ob=(g.yx*.060-fl-push)*min(1.,db*1.8);float mx=sign(A*.5+.02-p.x);
 vec2 A1=vec2(1.-(a.x-oa.x*mx)/z,(a.y-oa.y)/z),B1=vec2((b.x+ob.x)/z,1.-(b.y+ob.y)/z);
 float sh=max(lf(A1+vec2(.012,-.026),0.,3.5).a,lf(B1+vec2(.012,-.026),1.,3.5).a);c*=1.-sh*vec3(.34,.22,.28);                 // their soft shadow on the paper
 vec4 l=lf(A1,0.,0.),l2=lf(B1,1.,0.);l=l+l2*(1.-l.a);float up=clamp(h.x*1.1+ta*.5,0.,1.);
 l.rgb*=.93+.16*sun;l.rgb+=l.a*up*(l.rgb*vec3(.55,.75,.25)+vec3(.06,.085,.015));                                      // sun through the leaves under the hand
 return c*(1.-l.a)+l.rgb;}` });

// ---------- the lotus ----------
const TAU = Math.PI * 2, KINDS = [ // odd months, even months, week 1
  { out: ['#fbe3dc', '#f7a3bd', '#de3f7f', '#a81a57'], inn: ['#fff0c4', '#fbb7c0', '#e6558c', '#b3205f'], vein: '#b8326a', pad: ['#2f7a4d', '#1a5437', '#0c3021'] },
  { out: ['#fff6ea', '#ffd0d4', '#f88fae', '#d4577f'], inn: ['#fff6d2', '#ffdcd2', '#f99fb4', '#d9668b'], vein: '#dd7795', pad: ['#4b9a63', '#2a6d47', '#13402b'] },
  { out: ['#fdf4ff', '#dcbcf6', '#a56be0', '#6a31ad'], inn: ['#fff3d8', '#ead2fb', '#b884ea', '#7a40bd'], vein: '#8450c4', pad: ['#2c6f5c', '#17493f', '#0a2a26'] }];
let seed = 1; const rnd = (a = 0, b = 1) => { seed = (seed * 16807) % 2147483647; return a + seed / 2147483647 * (b - a); };
const hex = (c, a) => c + Math.round(a * 255).toString(16).padStart(2, '0');
/** one petal, pointing up. r0..r1 from the middle, w its width, curl: how much the rim folds up */
function petal(x, r0, r1, w, C, vein, o = {}) {
  const L = r1 - r0, tip = o.tip || 0, shape = () => { x.beginPath(); x.moveTo(-w * .16, -r0); x.bezierCurveTo(-w * .58, -r0 - L * .22, -w * .64, -r0 - L * .62, tip - w * .10, -r1 + L * .07); x.quadraticCurveTo(tip - w * .02, -r1 + L * .02, tip, -r1); x.quadraticCurveTo(tip + w * .02, -r1 + L * .02, tip + w * .10, -r1 + L * .07); x.bezierCurveTo(w * .64, -r0 - L * .62, w * .58, -r0 - L * .22, w * .16, -r0); x.closePath(); };
  x.save(); x.shadowColor = 'rgba(40,5,30,.55)'; x.shadowBlur = 13; x.shadowOffsetY = 3; const g = x.createLinearGradient(0, -r0, 0, -r1); g.addColorStop(0, C[0]); g.addColorStop(.38, C[1]); g.addColorStop(.86, C[2]); g.addColorStop(1, C[3]); shape(); x.fillStyle = g; x.fill(); x.restore();
  x.save(); shape(); x.clip();
  const s = x.createLinearGradient(-w * .55, 0, w * .55, 0); s.addColorStop(0, hex(C[3], .50)); s.addColorStop(.24, hex(C[2], .08)); s.addColorStop(.5, 'rgba(255,255,255,.26)'); s.addColorStop(.74, hex(C[2], .05)); s.addColorStop(1, hex(C[3], .38)); x.fillStyle = s; x.fillRect(-w, -r1 - 1, w * 2, L + 2); // cupped like a spoon
  for (let i = -5; i <= 5; i++) { const q = i / 5.6; x.beginPath(); x.moveTo(q * w * .16, -r0); x.bezierCurveTo(q * w * .62, -r0 - L * .25, q * w * .66, -r0 - L * .62, tip + q * w * .08, -r1 + L * .05); x.strokeStyle = hex(i % 2 ? vein : C[3], i % 2 ? .30 : .20); x.lineWidth = .055; x.stroke(); x.translate(.05, 0); x.strokeStyle = 'rgba(255,255,255,.16)'; x.stroke(); x.translate(-.05, 0); }
  if (o.curl) { const c = x.createRadialGradient(0, -r0 - L * .45, L * .2, 0, -r0 - L * .5, L * .62); c.addColorStop(0, 'rgba(0,0,0,0)'); c.addColorStop(.72, hex(C[2], .15)); c.addColorStop(1, hex(C[3], .6)); x.fillStyle = c; x.fillRect(-w, -r1 - 1, w * 2, L + 2); x.beginPath(); x.moveTo(-w * .46, -r0 - L * .45); x.bezierCurveTo(-w * .5, -r0 - L * .8, tip - w * .1, -r1 + L * .16, tip, -r1 + L * .13); x.bezierCurveTo(tip + w * .1, -r1 + L * .16, w * .5, -r0 - L * .8, w * .46, -r0 - L * .45); x.strokeStyle = 'rgba(255,240,244,.5)'; x.lineWidth = .17 * o.curl; x.stroke(); }
  x.restore(); shape(); x.strokeStyle = hex(C[3], .75); x.lineWidth = .07; x.stroke();
}
function ring(x, n, r0, r1, w, C, vein, o = {}) { for (const odd of [0, 1]) for (let i = odd; i < n; i += 2) { x.save(); x.rotate((i + (o.at || 0)) * TAU / n + rnd(-.05, .05)); const k = rnd(.95, 1.05); petal(x, r0, r1 * k, w * rnd(.95, 1.05), C, vein, { ...o, tip: rnd(-.18, .18) * w * .5 }); x.restore(); } }
function pad(x, [a, b, c]) { // the leaf it floats on, with its notch and ribs
  const R = 7.1, edge = q => R * (1 + .012 * Math.sin(q * 9) + .008 * Math.sin(q * 17 + 1)), shape = () => { x.beginPath(); x.moveTo(0, 0); for (let i = 0; i <= 120; i++) { const q = .16 + i / 120 * (TAU - .32); x.lineTo(edge(q) * Math.cos(q), edge(q) * Math.sin(q)); } x.closePath(); };
  x.save(); x.shadowColor = 'rgba(6,28,20,.6)'; x.shadowBlur = 12; x.shadowOffsetX = 2; x.shadowOffsetY = 4; const g = x.createRadialGradient(-1.5, -2, .5, 0, 0, R); g.addColorStop(0, a); g.addColorStop(.62, b); g.addColorStop(1, c); shape(); x.fillStyle = g; x.fill(); x.restore(); x.save(); shape(); x.clip();
  for (let i = 0; i < 18; i++) { const q = .16 + (i + .5) / 18 * (TAU - .32); for (const [d, col, w] of [[.035, 'rgba(4,26,16,.5)', .22], [0, 'rgba(178,226,170,.55)', .10]]) { x.beginPath(); x.moveTo(0, 0); const f = 5 + rnd(-.5, .5), X = Math.cos(q + d) * f, Y = Math.sin(q + d) * f; x.lineTo(X, Y); for (const t of [-.13, .13]) { x.moveTo(X, Y); x.quadraticCurveTo(Math.cos(q + t * .5 + d) * 6.1, Math.sin(q + t * .5 + d) * 6.1, Math.cos(q + t + d) * R, Math.sin(q + t + d) * R); } x.strokeStyle = col; x.lineWidth = w; x.stroke(); } }
  for (let i = 0; i < 90; i++) { const q = rnd(0, TAU), r = rnd(3, R), z = rnd(.3, 1.3); x.fillStyle = i % 2 ? 'rgba(200,240,180,.05)' : 'rgba(0,30,20,.09)'; x.beginPath(); x.arc(Math.cos(q) * r, Math.sin(q) * r, z, 0, 7); x.fill(); } // watercolour stains
  x.restore(); shape(); x.strokeStyle = 'rgba(190,230,170,.55)'; x.lineWidth = .13; x.stroke();
}
function heart(x, first) { // golden threads around the seed pod
  const g = x.createRadialGradient(0, 0, 1, 0, 0, 3.7); g.addColorStop(0, 'rgba(255,196,40,.95)'); g.addColorStop(.6, 'rgba(255,205,70,.55)'); g.addColorStop(1, 'rgba(255,210,90,0)'); x.fillStyle = g; x.beginPath(); x.arc(0, 0, 3.7, 0, 7); x.fill();
  for (let i = 0; i < 74; i++) { const q = i / 74 * TAU + rnd(-.04, .04), r = rnd(2.65, 3.75), b = rnd(-.12, .12), X = Math.cos(q + b) * r, Y = Math.sin(q + b) * r; x.beginPath(); x.moveTo(Math.cos(q) * 1.7, Math.sin(q) * 1.7); x.quadraticCurveTo(Math.cos(q) * r * .7, Math.sin(q) * r * .7, X, Y); x.strokeStyle = i % 3 ? '#d98a12' : '#f4b83a'; x.lineWidth = .085; x.stroke(); x.save(); x.translate(X, Y); x.rotate(q + b * 3); x.beginPath(); x.ellipse(0, 0, .27, .115, 0, 0, 7); x.fillStyle = i % 2 ? '#fff3c0' : '#ffe08a'; x.fill(); x.strokeStyle = 'rgba(150,80,10,.6)'; x.lineWidth = .035; x.stroke(); x.restore(); }
  x.save(); x.shadowColor = 'rgba(90,45,0,.6)'; x.shadowBlur = 9; const p = x.createRadialGradient(-.6, -.7, .2, 0, 0, 2.15); p.addColorStop(0, first ? '#fbf6b0' : '#f6ee7a'); p.addColorStop(.7, '#d9c23a'); p.addColorStop(1, '#93941f'); x.fillStyle = p; x.beginPath(); for (let i = 0; i <= 60; i++) { const q = i / 60 * TAU, r = 2.05 + .05 * Math.sin(q * 11); x.lineTo(Math.cos(q) * r, Math.sin(q) * r); } x.fill(); x.restore();
  for (let i = 0; i < 16; i++) { const q = i * 2.39996, r = .43 * Math.sqrt(i + .4), X = Math.cos(q) * r, Y = Math.sin(q) * r; x.beginPath(); x.arc(X, Y, .17, 0, 7); x.fillStyle = 'rgba(120,96,16,.55)'; x.fill(); x.beginPath(); x.arc(X - .03, Y - .04, .10, 0, 7); x.fillStyle = '#f2b84a'; x.fill(); }
}
(G.UO_blooms ||= []).push({ id: 'lotus', name: 'Lotus', size: 7.8, kinds: 3,
  layers: [{ sway: .035 }, { sway: .05, open: [.95, 1.10], twist: .10, lean: .12 }, { sway: -.045, open: [.88, 1.14], twist: -.22, lean: .28 }, { sway: .06, open: [.96, 1.12], twist: .3, lean: .4 }],
  draw(x, layer, kind) {
    const K = KINDS[kind]; seed = 91 + layer * 13 + kind;
    if (layer === 0) pad(x, K.pad);
    if (layer === 1) { const [a, b, c, d] = K.out; ring(x, 8, 1, 6.55, 3.5, [b, b, c, d], K.vein); ring(x, 8, 1, 5.15, 3.0, [a, a, b, d], K.vein, { at: .5 }); }
    if (layer === 2) { const [a, b, c, d] = K.inn; ring(x, 7, .8, 3.85, 2.3, [a, b, c, d], K.vein, { curl: .6 }); ring(x, 5, .6, 2.95, 2.1, [a, a, b, c], K.vein, { curl: .6, at: .5 }); }
    if (layer === 3) { x.scale(.66, .66); heart(x, kind === 2); }
  } });
})(window);
