// The five backgrounds of the Cherry theme; Settings switches between them. The contract of a background (paint, live, hand, wave, rings) is in steam.js.
// The branches, blossoms, petals and lanterns are finished pictures painted by tools/make-cherry.mjs: cherry.webp (ink), cherry-soft.webp (gouache, soft, things), cherry-night.webp.
(function () {
'use strict';
const COM = `
vec2 fold(vec2 p){p.x=A*.5+.02-abs(A*.5+.02-p.x);return p;}                                    // beyond the right edge everything is mirrored, for the turn of the calendar
vec3 lift(vec3 c,vec2 s){vec2 q=s*vec2(min(1.,1./A),1.05);return c/(1.-.34*dot(q,q));}         // light paper stays light in the corners
vec4 cut(vec2 t,vec4 r,float b){vec2 e=smoothstep(vec2(0.),vec2(.012),t)*smoothstep(vec2(0.),vec2(.012),1.-t);if(e.x*e.y<=0.)return vec4(0.);return texture2D(KL,r.xy+t*r.zw,b)*e.x*e.y;}   // one picture out of the sheet; t: 0 to 1, from its top left
vec4 over(vec4 a,vec4 b){return b+a*(1.-b.a);}
float nz(vec2 p){return pic(p).a;}                                                                // a cheap noise: the fourth number of the still picture, where it is one
// one layer of loose petals: z cells in the height of the screen, v: how it drifts, r: the row of four petals on the sheet (left, top, width, height of one)
vec4 loose(vec2 p,vec4 h,float z,vec2 v,float k,float many,vec4 r,float far,float np){p-=h.zw*.13;vec2 g=(p-v)*z,i=floor(g),q=h2(i+k);if(h1(i+k*1.7+3.)>many)return vec4(0.);float w=T*(.5+.6*q.y)+q.x*40.;
 vec2 c=(i+.5+(q-.5)*.36)/z+v+vec2(sin(w),.5*cos(w*.8))*.10/z,d=rot(q.x*6.3+T*(q.y-.5)*1.1+h.z*.9+sin(w)*.5)*(p-c)*z;d.x/=.42+.58*abs(cos(T*(.35+.5*q.x)+q.y*30.+h.w*2.));
 d=d/(.23+.15*q.y)+.5;d.y=1.-d.y;if(min(d.x,d.y)<0.||max(d.x,d.y)>1.)return vec4(0.);return texture2D(KL,r.xy+(vec2(floor(h1(i+k+9.)*np),0.)+d)*r.zw,far);}
`;
const RIP = `
vec3 drop_(vec2 s,float sq){vec3 r=vec3(0.);for(int i=0;i<4;i++){if(W[i].w<.5)continue;float a=W[i].z;vec2 d=(s-W[i].xy)*vec2(1.,sq);float l=length(d),x=l-a*.17,e=exp(-x*x*(x>0.?900.:70.))*smoothstep(0.,.15,a)*(1.-smoothstep(1.2,3.6,a));r+=vec3(d/(l+.01),1.)*sin(x*105.)*e;}return r;}   // round waves from every tap: their slope, their height. sq: flattened by the distance
`;
const WASH = `
float wash(vec2 p,float at,out float rim){float n=fb(p),e=n-at;rim=exp(-pow((e-.006)/.011,2.));return smoothstep(0.,.05,e);}
`;
const SEI = `
float sei(vec2 p,float z){p*=z;float j=floor((p.y-.5)*4.)+1.,l=1.;for(int k=0;k<3;k++){float f=j+float(k),x=fract(p.x+.5*mod(f,2.))-.5,m=length(vec2(x,p.y-f*.25));if(m<.5&&l>.9)l=m;}float a=abs(mod(l+.055,.115)-.0575);return (1.-smoothstep(.0,.022,abs(a-.0575)))*step(l,.5);}   // seigaiha: the old pattern of waves
`;
// ---------- The Petal Raft: where the petals lie, and what the koi do ----------
const mod1 = v => v - Math.floor(v), h1 = (x, y) => { x = mod1(x * 123.34); y = mod1(y * 456.21); const d = x * (x + 45.32) + y * (y + 45.32); return mod1((x + d) * (y + d)); }, step = (a, b, v) => { v = Math.max(0, Math.min(1, (v - a) / (b - a))); return v * v * (3 - 2 * v); };
const ns = (x, y) => { const i = Math.floor(x), j = Math.floor(y); x -= i; y -= j; x *= x * (3 - 2 * x); y *= y * (3 - 2 * y); const a = h1(i, j), b = h1(i, j + 1); return (a + (h1(i + 1, j) - a) * x) * (1 - y) + (b + (h1(i + 1, j + 1) - b) * x) * y; }, fb2 = (x, y) => ns(x, y) * .65 + ns(1.6 * x - 1.2 * y + 3.1, 1.2 * x + 1.6 * y + 3.1) * .35;
/** the carpet: five layers of petals, thick at the edges, open water inside both loops; and some big ones that drift alone */
function raft(A) {
  const H = A / 2, wide = H > .55, out = [];
  for (let f = 0; f < 5; f++) { const z = (wide ? 20 : 25) + f * 1.6, c = Math.cos(f * .7 + .2) / z, s = Math.sin(f * .7 + .2) / z, m = Math.ceil(Math.hypot(H + .2, .7) * z);
    for (let j = -m; j <= m; j++) for (let i = -m; i <= m; i++) {
      const rx = h1(i + f * 31, j + f * 3), ry = h1(i + 17.17 + f * 31, j + 17.17), a = i + .5 + (rx - .5) * .5, b = j + .5 + (ry - .5) * .5, x = a * c + b * s, y = b * c - a * s; if (x < -H - .14 || x > H + .05 || Math.abs(y) > .62) continue;
      const ex = Math.abs(x) / H, ey = Math.abs(y) * 2, l = wide ? Math.min(Math.hypot(x + .42, y), Math.hypot(x - .42, y)) : Math.min(Math.hypot(x, y - .235), Math.hypot(x, y + .235)), t = Math.cos(.5), u = Math.sin(.5);
      const d = Math.max(ex * 1.02, ey * .97) * .62 + ex * ey * .42 + (fb2(x * 2.3 + 7, y * 2.3 + 3) - .5) * .95 + (fb2((x * t - y * u) * 1.6 + 21, (x * u + y * t) * 5 + 21) - .5) * .85 - .62 * (1 - step(.12, wide ? .34 : .24, l)) + .05, q = h1(i + f + 7, j + f + 40);
      if (d + (q - .5) * .16 >= .50 + (f < 3 ? .10 : 0)) out.push({ x, y, turn: rx * 6.283 + f, size: .62 * (.62 + .16 * ry) / z, kind: Math.floor(h1(i + 5, j + f * 9 + 5) * 32), light: .93 + .09 * q, shade: 1 });
    } }
  const n = Math.round(6 + 10 * A); for (let i = 0; i < n; i++) out.push({ x: (h1(i + 3, 8) - .5) * (A + .14), y: ((i + h1(i, 3)) / n - .5) * 1.1, turn: h1(i, 5) * 6.283, size: (wide ? 1 : .75) * (.024 + .014 * h1(i, 6)), kind: -1 - i % 4, light: 1, shade: 1.1, flow: 1 }); return out;
}
/** two koi with a mind of their own: they wander, keep apart, and dart away from a tap; one that leaves the picture comes in from the other side */
function koi() {
  const F = new Float32Array(8), G = new Float32Array(4), wrap = v => Math.atan2(Math.sin(v), Math.cos(v)); let fish = null, t = 0;
  return { get fish() { return fish; },
    step(dt, A) {
      const X = A / 2 - (A > 1.1 ? .16 : .10), Y = .37, body = A > 1.1 ? .18 : .135, some = k => (Math.random() * 2 - 1) * k; t += dt; fish ||= [0, 1].map(i => ({ x: A > 1.1 ? (i ? -.38 : .36) * A : (i ? -.1 : .08), y: A > 1.1 ? (i ? -.1 : .06) : (i ? .22 : -.2), a: i ? .3 : 2.5, v: .06, w: 0, beat: i * 2, fear: 0, away: 0, to: null, until: 0 }));
      fish.forEach((f, i) => {
        const o = fish[1 - i], gap = Math.hypot(f.x - o.x, f.y - o.y); let want, go; f.fear = Math.max(0, f.fear - dt);
        if (f.fear) { want = f.away; go = .85 * Math.min(1, f.fear / .9); }
        else { if (!f.to || t > f.until || Math.hypot(f.to[0] - f.x, f.to[1] - f.y) < .09) { f.to = [some(X), some(Y)]; f.until = t + 9 + Math.random() * 9; } // a new place to look at
          want = Math.atan2(f.to[1] - f.y, f.to[0] - f.x) + .45 * Math.sin(t * .55 + i * 2.4); if (gap < .2) want = f.a + wrap(Math.atan2(f.y - o.y, f.x - o.x) - f.a) * .7; go = .062 + .026 * Math.sin(t * .37 + i * 3) + .02 * (1 - i); if (Math.abs(f.x) > A / 2 - .03 || Math.abs(f.y) > .46) want = Math.atan2(-f.y, -f.x); }
        const most = f.fear ? 8 : Math.abs(f.x) > A / 2 - .03 ? 1.5 : .85, near = f.fear ? 14 : 2.2; f.w += (Math.max(-most, Math.min(most, wrap(want - f.a) * (f.fear ? 9 : 1.4))) - f.w) * (1 - Math.exp(-dt * near)); f.a += f.w * dt; f.v += (go - f.v) * (1 - Math.exp(-dt * (go > f.v ? 9 : 1.5)));
        f.x += Math.cos(f.a) * f.v * dt; f.y += Math.sin(f.a) * f.v * dt; const ox = A / 2 + body, oy = .5 + body; // out of the picture with its whole body: at once it comes in from the other side, and slows down there
        if (Math.abs(f.x) > ox) { f.x = -Math.sign(f.x) * ox; f.fear = Math.min(f.fear, .7); } if (Math.abs(f.y) > oy) { f.y = -Math.sign(f.y) * oy; f.fear = Math.min(f.fear, .7); } f.beat = (f.beat + dt * (2.4 + f.v * 26)) % 6.2831853;
        const turn = Math.max(-.42, Math.min(.42, f.w * .32)); f.bend = (f.bend || 0) + (turn - (f.bend || 0)) * (1 - Math.exp(-dt * 6)); F.set([f.x, f.y, f.a, f.beat], i * 4); G.set([f.bend, .85 + Math.min(1.1, f.v * 2)], i * 2);
      });
      return [F, G];
    },
    scare(x, y) { fish?.forEach((f, i) => { const d = Math.hypot(f.x - x, f.y - y); f.away = Math.atan2(f.y - y, f.x - x) + (i - .5) * .3; f.fear = 1.7 - Math.min(.7, d * .5); f.to = null; }); },
  };
}
(window.UO_backs ||= []).push(
{ id: 'rain', name: 'Cherry Rain', about: 'Your hand wets the paper, and rose paint blooms in it. The petals fly from the wind of your hand.', image: 'cherry.webp', heat: 2.4, trace: 6.5, blow: .12, size: .080,
  // paper and washes. Alpha: how the paper drinks
  paint: WASH + `
vec4 paint(vec2 p){float A2=(B.z-.32)/1.48*.5;vec2 e=vec2(p.x/A2,p.y*2.);float g=fb(p*60.),f=fb(p*170.),n=fb(p*1.6+5.),m=fb(p*3.1+19.);
 vec3 c=mix(vec3(1.,.972,.960),vec3(.985,.900,.905),smoothstep(.30,.72,n));c=mix(c,vec3(.935,.915,.925),smoothstep(.50,.78,fb(p*1.9+vec2(41.,3.)))*.38);   // white, blush, and a breath of grey
 float a=max(0.,dot(e,normalize(vec2(1.,.80)))),b=max(0.,dot(e,normalize(vec2(-.75,-1.))));c=mix(c,vec3(.985,.735,.765),smoothstep(.45,1.45,a+(n-.5)*1.3)*.85);c=mix(c,vec3(.900,.375,.460),smoothstep(.55,1.30,a+(m-.5)*1.3)*.88);
 c=mix(c,vec3(.985,.760,.765),smoothstep(.50,1.5,b+(m-.5)*1.2)*.80);c=mix(c,vec3(.955,.560,.590),smoothstep(1.0,1.8,b+(n-.5)*1.3)*.60);
 float r,w=wash(p*2.1+vec2(3.,8.),.52,r);c*=1.-w*vec3(.012,.075,.062);c*=1.-r*.10*vec3(.35,1.,.85);w=wash(p*3.5+vec2(21.,2.),.57,r);c*=1.-w*vec3(.018,.095,.080);c*=1.-r*.13*vec3(.35,1.,.85);
 w=wash(p*1.3+vec2(9.,31.),.56,r);c=mix(c,vec3(1.,.985,.975),w*.45);c*=1.-r*.06*vec3(.4,1.,.8);c=mix(c,vec3(1.,.985,.978),.55*exp(-dot(e,e)*1.6));
 for(int k=0;k<4;k++){float s=k==0?13.:k==1?27.:k==2?52.:88.;vec2 q=p*s+float(k)*7.,i=floor(q),o=q-i-.2-.6*h2(i);float z=.03+.15*pow(h1(i+4.),4.),y=smoothstep(z,z*.6,length(o))*step(h1(i+9.),.30)*smoothstep(.42,.62,fb(p*2.3+float(k)*5.+2.));c=mix(c,h1(i+21.)<.55?vec3(1.,.995,.985):vec3(.845,.300,.400),y*.80);}   // splashes, white and rose
 c*=.968+.064*g;c*=.982+.036*f;return vec4(c,clamp(fb(p*7.+2.)*.75+.25*g,0.,1.));}`,
  live: COM + `
vec4 lf(vec2 t,float side,float b){float o=side>.5?t.x:1.-t.x,q=side>.5?1.-t.y:t.y;if(o>1.||q>1.||(side<.5&&t.x<.52&&t.y>.86))return vec4(0.);t=clamp(t,.004,.996);return texture2D(KL,vec2((t.x+side)*.5,t.y),b)*smoothstep(0.,.015+.02*b,1.-max(o,q));}
float splat(vec2 s,vec2 f){float m=0.;for(int i=0;i<4;i++){float a=W[i].z;vec2 d=s-W[i].xy;float l=length(d);if(W[i].w<.5||l>.34)continue;float g=1.-exp(-a*8.),v=0.,r;vec2 u=d/(l+.001);v=.5+.27*sin(u.x*6.+u.y*3.5+float(i)*9.+s.x)+.23*sin(u.y*9.-u.x*5.+float(i)*4.);r=(.030+.080*v*v)*g;vec2 q=s*34.+float(i)*5.,c=floor(q),z=h2(c);   // a tap: a blot with fingers, and drops around it
 float dr=(1.-smoothstep(.0,.09,length(q-c-.3-.4*z)-.30*z.x*z.x))*step(l,(.10+.19*z.y)*g)*step(.45,z.x);m=max(m,max(1.-smoothstep(-.007,.007,l-r+(f.x-.5)*.018),dr)*(1.-smoothstep(1.4,4.2,a)));}return m;}
vec3 live(vec2 p0,vec2 s){vec2 p=fold(p0);vec4 h=hand(s);vec3 w=wave(s);float z=A>1.?1.:clamp(A*1.12,.50,1.);vec2 e=p+w.xy*.020;vec4 k=pic(e);vec3 c=k.rgb;vec2 g=vec2(ns(p*1.3+vec2(T*.16,3.)),ns(p*1.3+vec2(7.,T*.13)))-.5;
 float sun=.5+.5*sin(p.x*2.1+p.y*2.7+T*.11+2.*g.x);c*=.975+.040*sun*vec3(1.,.96,.93);
 // wet paint: it runs on slowly, dries with a dark uneven rim, and flowers show through it
 float ta=splat(s,k.aa),tr=hand(s+(vec2(nz(p+.31),nz(p.yx+.13))-.5)*.13+(vec2(k.a,ns(p*21.+T*.07))-.5)*.030).y,on=smoothstep(.0,.22,tr),wet=tr*1.15+((k.a-.5)*.42+(nz(p*.55+.2)-.5)*.34)*on+ta*.8,m=smoothstep(.31,.52,wet),rim=(exp(-pow((wet-.37)/.030,2.))+.45*exp(-pow((wet-.60)/.030,2.)))*smoothstep(.02,.10,tr+ta),deep=smoothstep(.45,1.05,wet);
 vec3 ink=mix(vec3(.985,.665,.705),vec3(.920,.430,.520),clamp(deep*.75+(k.a-.45)*1.3,0.,1.));c=mix(c,c*ink,m*(.70+.22*deep));c*=1.-rim*vec3(.08,.36,.27);
 vec2 u=rot(.6)*e*1.35+vec2(.13,.42);u=abs(mod(u+1.,2.)-1.);vec4 gh=lf(u,1.,1.5);c=mix(c,c*vec3(1.10,1.22,1.18)+.07,gh.a*m*.85);
 float gl=w.x*-.6+w.y*.8;c+=(gl*.13+smoothstep(.10,.5,gl)*.30)*vec3(1.,.93,.93)*(.4+.6*m);                                   // the wet shines
 // branches in two corners: the far twigs move more
 vec2 fl=vec2(sin(T*.9+p.y*13.+p.x*5.),cos(T*.8+p.x*12.))*.0014,push=h.zw*.036-w.xy*.012;
 vec2 a=vec2(A*.5+.02-p.x,.52-p.y),b=vec2(p.x+A*.5+.02,p.y+.52),oa=(g*.052+fl-push)*min(1.,dot(a,a)*1.8),ob=(g.yx*.052-fl-push)*min(1.,dot(b,b)*1.8);
 vec2 A1=vec2(1.-(a.x-oa.x)/z,(a.y-oa.y)/z),B1=vec2((b.x+ob.x)/z,1.-(b.y+ob.y)/z);
 float sh=max(lf(A1+vec2(.012,-.022),0.,3.2).a,lf(B1+vec2(.012,-.022),1.,3.2).a);c*=1.-sh*vec3(.10,.24,.19);
 vec4 l=lf(A1,0.,-.4),l2=lf(B1,1.,-.4);l=over(l,l2);float up=clamp(h.x*1.1,0.,1.);l.rgb+=l.rgb*up*vec3(.10,.03,.05);c=c*(1.-l.a)+l.rgb;
 vec4 r=vec4(0.,.875,.0625,.125),f=loose(p0,h,7.5,vec2(T*.010,-T*.030),3.,.45,r,.4,4.);c=c*(1.-f.a*.85)+f.rgb*.85;f=loose(p0,h,4.4,vec2(T*.018,-T*.046),8.,.50,r,-.3,4.);c=c*(1.-f.a)+f.rgb;
 return lift(c,s);}` },
{ id: 'brush', name: 'The Painted Garden', about: 'Your hand is the brush. Flowers open where it goes, and close again behind it.', image: 'cherry-soft.webp', heat: 2.4, trace: 5, blow: .05, size: .075,
  // flat broad strokes on cream. Alpha: the bristles of the brush
  paint: `
float dab(vec2 p,vec2 c,float a,vec2 z,float s){vec2 q=rot(a)*(p-c);q.y+=.10*z.y*sin(q.x/z.x*2.+s);float b=ns(vec2(q.x*5.+s,q.y/z.y*16.))*.6+ns(vec2(q.x*9.,q.y/z.y*38.+s))*.4,x=abs(q.x)/z.x+(b-.5)*.55,y=abs(q.y)/z.y+(ns(q*14.+s)-.5)*.22;return (1.-smoothstep(.93,1.,x))*(1.-smoothstep(.94,1.,y))*mix(1.,smoothstep(.30,.42,b+.55*(1.-x)),smoothstep(.2,.9,x));}   // one stroke, dry at its ends
vec4 paint(vec2 p){float A2=(B.z-.32)/1.48*.5;vec2 e=vec2(p.x/A2,p.y*2.);float f=fb(p*150.),br=ns(rot(.35)*p*vec2(4.,90.)),n=fb(p*1.5+vec2(3.,11.)),m=fb(p*2.6+31.)+(br-.5)*.06;
 vec3 c=mix(vec3(1.,.960,.930),vec3(.995,.895,.885),smoothstep(.46,.50,n+(br-.5)*.05));c=mix(c,vec3(1.,.985,.955),smoothstep(.56,.60,m)*.85);c=mix(c,vec3(.985,.835,.835),smoothstep(.58,.62,fb(p*2.+vec2(71.,8.))+(br-.5)*.05)*.75);
 float d=dot(e,normalize(vec2(.35,-1.)));c=mix(c,vec3(.965,.735,.735),smoothstep(.62,.70,d*.62+(m-.5)*1.1+.12)*.70);c=mix(c,vec3(.920,.570,.580),smoothstep(.86,.92,d*.68+(n-.5)*1.2+.05)*.55);d=dot(e,normalize(vec2(1.,.7)));c=mix(c,vec3(.975,.745,.735),smoothstep(.72,.79,d*.66+(m-.5)*1.2)*.75);
 float w=A2*2.;for(int i=0;i<5;i++){vec4 o=vec4(-w*.36,.40,.30,.035),k=vec4(.985,.800,.790,.8);vec2 a=vec2(.10,2.);if(i==1){o=vec4(-w*.42,.30,.22,.022);k=vec4(1.,.975,.950,.9);a=vec2(.06,6.);}if(i==2){o=vec4(w*.33,-.435,.21,.020);k=vec4(.880,.330,.350,.72);a=vec2(-.12,4.);}if(i==3){o=vec4(w*.40,-.375,.24,.026);k=vec4(.955,.600,.590,.75);a=vec2(-.10,8.);}if(i==4){o=vec4(w*.27,-.475,.20,.012);k=vec4(1.,.965,.940,.9);a=vec2(-.08,5.);}c=mix(c,k.rgb,dab(p,o.xy,a.x,o.zw,a.y)*k.a);}
 for(int k=0;k<3;k++){float s=k==0?10.:k==1?21.:40.;vec2 q=p*s+float(k)*7.+3.,i=floor(q),r=h2(i),o=rot(r.x*6.3)*(q-i-.25-.5*r)*vec2(1.,1.+1.6*h1(i+2.));float z=.05+.13*pow(h1(i+4.),3.),y=smoothstep(z,z*.86,length(o))*step(h1(i+9.),.20)*smoothstep(.46,.58,fb(p*2.2+float(k)*5.+12.));c=mix(c,h1(i+21.)<.35?vec3(1.,.99,.96):h1(i+5.)<.5?vec3(.830,.200,.250):vec3(.955,.610,.590),y*.9);}
 c*=.984+.032*f;c*=.990+.020*br;return vec4(c,clamp(.5*ns(rot(.5)*p*vec2(9.,120.))+.3*ns(rot(.5)*p*vec2(16.,46.)+4.)+.2*f,0.,1.));}`,
  live: COM + `
vec4 lf(vec2 t,float side,float b){float o=side>.5?t.x:1.-t.x,q=side>.5?1.-t.y:t.y;if(o>1.||q>1.)return vec4(0.);t=clamp(t,.004,.996);return texture2D(KL,(t+vec2(side,0.))*.5,b)*smoothstep(0.,.015+.02*b,1.-max(o,q));}
vec3 live(vec2 p0,vec2 s){vec2 p=fold(p0);vec4 h=hand(s);vec3 w=wave(s);float z=A>1.?1.:clamp(A*1.15,.50,1.);vec4 k=pic(p+w.xy*.010);vec3 c=k.rgb;float ta=rings(s);
 float m=smoothstep(.30,.40,h.y*1.05+(k.a-.5)*.75+ta*.12),m2=smoothstep(.62,.72,h.y*1.05+(k.a-.5)*.9);c=mix(c,vec3(.975,.690,.690),m*.72);c=mix(c,vec3(.905,.420,.440),m2*.50);                        // a broad stroke under the hand
 // flowers that open one after the other: four neighbours of an uneven net
 float N=A>1.?6.4:8.6;vec2 G=p*N,i0=floor(G-.5);for(int y=0;y<2;y++)for(int x=0;x<2;x++){vec2 i=i0+vec2(float(x),float(y)),r=h2(i+5.),o=(i+.5+(r-.5)*.5)/N;vec4 g=hand(toS(o+p0-p));float n=h1(i+3.),op=smoothstep(.06+.24*n,.34+.32*n,g.y+g.x*.25);if(op<=.01)continue;
  float S=(.52+.22*r.y)/N*op*(1.+.06*sin(op*3.14))*(1.+.03*sin(T*1.3+n*20.));vec2 d=rot(n*6.3+(1.-op)*2.4+.06*sin(T*.7+r.x*9.)+g.z*.5)*(p-o-g.zw*.018)/S;if(dot(d,d)>1.3)continue;vec2 t=vec2(d.x,-d.y)*.47+.5;vec4 q=vec4(.5+.125*floor(r.x*4.),.5,.125,.125);
  float sh=texture2D(KL,q.xy+clamp(t+vec2(-.03,-.06),.02,.98)*q.zw,2.6).a;c*=1.-sh*op*vec3(.16,.32,.28)*.8;vec4 f=cut(t,q,-.3)*smoothstep(0.,.25,op);c=c*(1.-f.a)+f.rgb;}
 vec2 g=vec2(ns(p*1.2+vec2(T*.13,3.)),ns(p*1.2+vec2(7.,T*.11)))-.5,push=h.zw*.030-w.xy*.012,a=vec2(A*.5+.02-p.x,.52-p.y),b=vec2(p.x+A*.5+.02,p.y+.52),oa=(g*.044-push)*min(1.,dot(a,a)*1.8),ob=(g.yx*.044-push)*min(1.,dot(b,b)*1.8);
 vec2 A1=vec2(1.-(a.x-oa.x)/z,(a.y-oa.y)/z),B1=vec2((b.x+ob.x)/z,1.-(b.y+ob.y)/z);float sh=max(lf(A1+vec2(.012,-.020),0.,2.6).a,lf(B1+vec2(.012,-.020),1.,2.6).a);c*=1.-sh*vec3(.08,.20,.17);
 vec4 l=over(lf(A1,0.,-.4),lf(B1,1.,-.4));l.rgb+=l.rgb*h.x*vec3(.08,.05,.04);c=c*(1.-l.a)+l.rgb;
 vec4 f=loose(p0,h,4.2,vec2(T*.016,-T*.026),4.,.34,vec4(.5,.875,.0625,.0625),-.3,4.);c=c*(1.-f.a)+f.rgb;return lift(c,s);}` },
{ id: 'peace', name: 'Peace at the Lake', about: 'Touch the lake and it ripples, touch a lantern and it glows. In the sky your hand draws waves of gold.', image: 'cherry-soft.webp', heat: 2.6, trace: 5.5, blow: .2, size: .085,
  // the sky, the mountain, hills in the mist, golden clouds. Alpha: what is gold
  paint: SEI + `
float cap(vec2 p,vec2 c,float w,float r){p-=c;p.x-=clamp(p.x,-w,w);return length(p)-r;}
float kumo(vec2 p,float z){p/=z;float r=.105,d=min(min(cap(p,vec2(0.,0.),.62,r),cap(p,vec2(.22,.20),.40,r)),cap(p,vec2(-.18,-.20),.50,r));return min(d,cap(p,vec2(.10,.40),.16,r))*z;}
float ridge(float x,float s){return fb(vec2(x*3.+s,s))*.075+fb(vec2(x*14.,s+4.))*.016;}
vec4 paint(vec2 p){float A2=(B.z-.32)/1.48*.5,W2=A2>.55?1.:0.,H=mix(-.300,-.255,W2),g=fb(p*140.),y=p.y-H,al=0.;vec3 c=mix(vec3(.985,.840,.830),vec3(1.,.935,.895),smoothstep(-.02,.55,y));c=mix(c,vec3(.985,.880,.885),smoothstep(.40,.75,p.y+.35)*.6);
 vec2 pk=vec2(mix(-.055,-.02,W2),mix(-.095,.055,W2)),su=p-pk-vec2(mix(.13,.17,W2),mix(.035,.045,W2));float R=mix(.085,.120,W2);c=mix(c,vec3(1.,.975,.945),exp(-dot(su,su)*26.)*.7);c=mix(c,vec3(.985,.720,.690),(1.-smoothstep(R-.0015,R+.0015,length(su)))*(.75-.55*smoothstep(.2,-1.,su.y/R)));   // a rose sun behind the mountain
 float x=p.x-pk.x,ax=abs(x),D=mix(.34,.62,W2),sl=pk.y-H,t=ax/D,top=sl*(pow(max(0.,1.-t),1.75)*1.08)-(1.-smoothstep(.0,.045,ax))*sl*.085+.004*(ns(vec2(x*90.,3.))-.5);float in_=smoothstep(.0,.0025,top-y);
 float fold_=fb(vec2(x*(9.+30.*(1.-y/sl))/(1.2-y/sl)*.35+7.,y*2.2)),ln=fold_+.25*sign(x)*-.35;vec3 m=mix(vec3(.835,.690,.760),vec3(.920,.785,.810),smoothstep(.22,.74,ln));float sn=smoothstep(-.02,.045,y/sl-.50+(ns(vec2(x*40./(1.25-y/sl)*.5,1.))-.5)*.42+(fold_-.5)*.45);m=mix(m,mix(vec3(.930,.885,.915),vec3(1.,.985,.975),smoothstep(.36,.60,ln)),sn);m=mix(m,vec3(.985,.850,.845),1.-smoothstep(-.02,sl*.55,y));c=mix(c,m,in_);
 for(int i=0;i<3;i++){float f=float(i),q=ridge(p.x,f*7.+2.)*(1.25-.35*f)+.052-.022*f+.045*smoothstep(.25,.95,abs(p.x)/A2)*(1.-.2*f),b=smoothstep(0.,.0025,q-y);c=mix(c,mix(vec3(.975,.830,.835),mix(vec3(.860,.700,.760),vec3(.800,.610,.680),f*.5),smoothstep(-.015,q,y)*.72),b);}
 float tr=.010+.013*pow(ns(vec2(p.x*70.,5.)),2.)+.006*ns(vec2(p.x*190.,2.));c=mix(c,vec3(.905,.640,.690),smoothstep(0.,.002,tr*smoothstep(.10,.5,ns(vec2(p.x*5.,8.)))-y)*.8);c=mix(c,vec3(1.,.925,.905),exp(-y*y*2600.)*.55);
 for(int i=0;i<5;i++){vec3 k=i==0?vec3(-.80,.175,.155):i==1?vec3(.86,.045,.150):i==2?vec3(-.98,-.075,.125):i==3?vec3(.60,.455,.120):vec3(-.30,.470,.100);if(W2<.5)k=i==0?vec3(-.95,.100,.105):i==1?vec3(.98,.200,.110):i==2?vec3(-.90,-.165,.070):i==3?vec3(.80,-.060,.080):vec3(.10,.455,.075);
  vec2 q=p-vec2(k.x*A2,k.y);if(k.x<0.)q.x=-q.x;float d=kumo(q,k.z),i_=1.-smoothstep(-px,px,d),se=mod(float(i),2.)<.5?sei(q+3.,1./(k.z*.36)):0.;c=mix(c,mix(vec3(1.,.900,.870),vec3(.990,.800,.800),smoothstep(-.3,.6,q.y/k.z)),i_*.55);float go=max(1.-smoothstep(.0010,.0010+px*1.4,abs(d)),max(se*i_*.60,(1.-smoothstep(.0004,.0004+px*1.4,abs(d+.0075)))*.6*i_));c=mix(c,vec3(.845,.640,.400),go*.62);al=max(al,go);}
 vec2 q=p*30.,i=floor(q);float z=.02+.07*pow(h1(i+4.),3.),sp=smoothstep(z,z*.5,length(q-i-.2-.6*h2(i)))*step(h1(i+9.),.35)*smoothstep(.55,.68,fb(p*2.4+15.))*step(0.,y-.1);c=mix(c,vec3(.850,.650,.400),sp*.6);al=max(al,sp);return vec4(c*(.985+.030*g),al);}`,
  live: COM + SEI + RIP + `
vec3 live(vec2 p0,vec2 s){vec2 p=fold(p0);float W2=A>1.1?1.:0.,H=mix(-.300,-.255,W2),A2=A*.5;vec4 h=hand(s);vec3 w=wave(s),c;float ta=rings(s),y=p.y-H,fl=.93+.07*sin(T*5.+3.*sin(T*1.7));
 // where things stand: the gate to the right, a stone lantern to the left, a paper lantern in the top right corner; both lanterns remember the hand
 float ts=mix(.235,.430,W2),ty=mix(-.385,-.375,W2),ls=mix(.235,.360,W2),ly=mix(-.455,-.425,W2),ps=mix(.235,.330,W2),aw=.05*sin(T*.7)+.02*sin(T*1.13+1.);vec2 pt=vec2(A2-mix(.085,.105,W2),.515),pm=pt-vec2(-aw*.35*ps,.345*ps),lm=vec2(-A2+.25*ls,ly+.395*ls);
 vec2 off=p0-p;float gp=clamp(.38+hand(toS(pm+off)).y*1.1,0.,1.)*fl,gl=clamp(.30+hand(toS(lm+off)).y*1.1,0.,1.)*fl;aw+=hand(toS(pm+off)).z*.25;
 float rp=y>0.?0.:1.,d=max(-y,0.),z0=1./(d+.10),n1=ns(rp<.5?vec2(p.x*2.6-T*.05,p.y*11.+T*.02):vec2(p.x*z0*2.2+T*.10,z0*9.-T*.35)),n2=ns(rp<.5?vec2(p.x*6.+T*.04,p.y*23.):vec2(p.x*z0*5.-T*.16,z0*21.+T*.5));
 if(y>0.){vec4 k=pic(p);c=k.rgb;
  float mi=y>.24?0.:smoothstep(.36,.80,n1*.65+n2*.35)*exp(-pow((y-.050)*13.,2.));c=mix(c,vec3(1.,.955,.940),mi*.85*(1.-.95*smoothstep(.05,.6,h.x)));                                   // mist over the shore, the hand clears it
  float t=h.y,se=sei(p+vec2(0.,.006*sin(T*.4)),A>1.1?15.:20.),up=smoothstep(.0,.10,y),on=smoothstep(.10,.55,t+(n1-.5)*.30)*up;c=mix(c,c*vec3(1.,.905,.850),on*.55);float gli=.65+.35*sin(p.x*60.+p.y*37.+T*2.5);c=mix(c,mix(vec3(.800,.560,.300),vec3(1.,.840,.560),gli*gli),se*on*.85);c+=vec3(.30,.22,.08)*k.a*(.18+.25*sin(T*.8+p.x*9.)+t)*.6;c+=vec3(.10,.06,.02)*ta*up;}
 else{vec2 n=vec2(n1-.5+(n2-.5)*.5,(n1-.5)*.8+(n2-.5));float am=.010+.05*d;vec3 dp=drop_(s,2.7);
  vec2 q=vec2(p.x+n.x*am*(.7+h.y)+w.x*.085,H+d*.92+n.y*am*(1.+h.y)+w.y*.095+dp.z*.012+.002);c=pic(vec2(q.x,max(q.y,H+.002))).rgb;c=mix(c*vec3(.975,.940,.965),vec3(.945,.835,.870),.10+d*.9);c=mix(c,vec3(.790,.690,.785),smoothstep(.52,.86,n2*.45+n1*.55+d*.5)*.28);
  float cr=dot(w.xy,vec2(-.45,.89))*1.6+dp.z*(.20+.24*n2);c+=vec3(1.,.66,.30)*smoothstep(.58,.80,n2*.55+n1*.45+h.y*.08)*h.y*.60;c+=vec3(1.,.96,.93)*(smoothstep(.05,.6,cr)*.55+smoothstep(.66,.84,n2*.6+n1*.4)*.16+smoothstep(.03,.5,cr)*smoothstep(.45,.8,n2)*.35);c*=1.-vec3(.24,.36,.25)*smoothstep(.03,.5,-cr);c+=vec3(.95,.62,.30)*(.8*gl*exp(-abs(p.x-lm.x+n.x*.05+w.x*.1)*14.)+.35*gp*exp(-abs(p.x-pm.x+n.x*.06+w.x*.1)*17.))*exp(-d*2.)*(.35+.65*n1)*.50;}
 // the gate and the stone lantern, each with its own picture in the water
 float yy=p.y-ty;vec2 rq=yy<0.?vec2((n2+n1-1.)*.06+w.x*.05,w.y*.05)*(.25+3.*-yy):vec2(0.);vec2 t=vec2(1.-(A2+.018-p.x-rq.x)/ts,.918-abs(yy+rq.y)/ts);vec4 o=vec4(0.);if(t.x>0.&&t.y>.0)o=cut(vec2(min(t.x,.988),t.y),vec4(.5,.625,.25,.25),0.);o.rgb=mix(o.rgb,vec3(.985,.850,.850)*o.a,yy<0.?.42:.20);if(yy<0.)o*=.62;c=c*(1.-o.a)+o.rgb;
 yy=p.y-ly;rq=yy<0.?vec2((n2+n1-1.)*.06+w.x*.05,w.y*.05)*(.25+3.*-yy):vec2(0.);t=vec2((p.x+A2+.004+rq.x)/(ls*.5),.945-abs(yy+rq.y)/ls);o=vec4(0.);if(t.x<1.&&t.y>.0)o=cut(vec2(max(t.x,.015),t.y),vec4(.75,.625,.125,.25),0.);o.rgb=mix(o.rgb,vec3(.985,.850,.850)*o.a,yy<0.?.42:.08);if(yy<0.)o*=.62;c=c*(1.-o.a)+o.rgb;
 float gd=length((p-lm)*vec2(1.,.9))/ls;c+=vec3(1.,.66,.28)*gl*(exp(-gd*gd*60.)*.55+exp(-gd*7.)*.32);
 // the branch in the top left corner, and the paper lantern
 vec2 g=vec2(ns(p*1.3+vec2(T*.15,3.)),ns(p*1.3+vec2(7.,T*.12)))-.5,a=vec2(p.x+A2+.02,.52-p.y),push=h.zw*.036-w.xy*.010*(1.-rp);float z=mix(.50,.80,W2);a-=(g*.050+vec2(sin(T*.9+p.y*13.),cos(T*.8+p.x*12.))*.0014-push)*vec2(1.,-1.)*min(1.,dot(a,a)*2.2);a/=z;
 if(max(a.x,a.y)<1.){vec2 u=vec2(1.-a.x,a.y);float fa=smoothstep(0.,.02,1.-max(a.x,a.y));vec4 l=texture2D(KL,vec2(0.,.5)+clamp(u,.004,.996)*.5,-.4)*fa;c*=1.-texture2D(KL,vec2(0.,.5)+clamp(u+vec2(.012,-.022),.004,.996)*.5,3.).a*fa*vec3(.08,.18,.15);l.rgb+=l.rgb*h.x*vec3(.10,.05,.03);c=c*(1.-l.a)+l.rgb;}
 t=rot(-aw)*(p-pt);t=vec2(t.x/(ps*.5)+.5,-t.y/ps);if(t.x>0.&&t.x<1.&&t.y<1.){t.y=max(t.y,.013);o=cut(t,vec4(.875,.625,.125,.25),-.3);vec2 b=(t-vec2(.5,.348))*vec2(1.5,2.3);float li=exp(-dot(b,b)*2.2);o.rgb=mix(o.rgb,o.a*vec3(1.,.80,.50)*(.72+.5*li),gp*gp*li*.62);c=c*(1.-o.a)+o.rgb;}gd=length(p-pm)/ps;c+=vec3(1.,.60,.26)*gp*gp*exp(-gd*5.)*.42;
 vec4 f=loose(p0,h,5.,vec2(T*.013,-T*.026),5.,.34,vec4(.75,.875,.0625,.0625),-.3,4.);c=c*(1.-f.a*.95)+f.rgb*.95;return lift(c,s);}` },
{ id: 'raft', name: 'The Petal Raft', about: 'Fallen petals cover the water, and your hand pushes them aside. Two koi swim where they like, until a click scares them away.', image: 'cherry-soft.webp', heat: 2.4, trace: 6, blow: .15, size: .085,
  mind: koi, pieces: { make: raft, sheet: [.75, .875, .0625, .0625], art: `
vec4 art(vec2 z,float n){vec2 i=vec2(n*1.7+3.,n*2.3+11.),r=h2(i),q=z*.62;float fl=.55+.45*h1(i+31.);q.x/=fl;float u=q.y+.52,v=q.x+.12*(r.y-.5)*u*u,W=.40*pow(clamp(u,0.,1.),.6)*sqrt(max(0.,1.-pow(clamp(u,0.,1.),3.4)))*1.25,x=min(W-abs(v),(1.-.10*exp(-abs(v)*14.)-u)*.8);
 float s=smoothstep(-.10,.03,min(.40*pow(clamp(u+.05,0.,1.),.6)*1.2-abs(v-.03),1.04-u))*step(0.,u+.02)*.22,cv=smoothstep(-.012,.022,x);vec3 pe=mix(vec3(1.,.955,.950),vec3(.985,.780,.825),h1(i+2.)*1.02);pe=mix(pe,vec3(.905,.420,.545),exp(-u*u*16.)*.75);pe=mix(pe,vec3(.950,.610,.690),smoothstep(.07,.0,x)*.45);
 pe*=.96+.06*ns(vec2(v*26.,u*3.)+i)+.05*q.y*(r.x-.4);pe=mix(pe,vec3(.985,.815,.850),.20);return vec4(mix(vec3(.42,.10,.20)*s,pe,cv),mix(s,1.,cv));}` },
  live: COM + RIP + `
uniform vec4 F[2];uniform vec2 G[2];
// a koi. f: where it is, where it looks, the beat of its tail. g: how much it bends into its turn, how hard it swims
vec4 koi(vec2 p,vec4 f,vec2 g,float k){vec2 q=p-f.xy;if(dot(q,q)>.034)return vec4(0.);float l=A>1.1?.32-.05*k:.235-.04*k;vec2 d=vec2(cos(f.z),sin(f.z));q=vec2(dot(q,d),dot(q,vec2(-d.y,d.x)))/l;if(abs(q.x)>.52||abs(q.y)>.32)return vec4(0.);q.y+=sin(q.x*7.+f.w)*.030*g.y*(.62-q.x)-g.x*q.x*q.x;return cut(vec2(q.x+.5,q.y*4.+.5),vec4(.5+.25*k,.9375,.25,.0625),.3);}
vec3 live(vec2 p0,vec2 s){vec2 p=fold(p0);vec4 h=hand(s);vec3 w=wave(s),dp=drop_(s,1.);w.xy+=dp.xy*.26;
 float n1=ns(p*vec2(5.,7.)+vec2(T*.11,-T*.07)),n2=ns(p*vec2(13.,17.)+vec2(-T*.16,T*.12));vec2 n=vec2(n1-.5,n2-.5);
 // the water: sky in it, the branches above it, koi under it
 vec2 q=p+n*.022+w.xy*.050;float cl=ns(q*vec2(1.7,2.6)+vec2(T*.015,4.))*.65+ns(rot(.6)*q*vec2(4.,6.)+vec2(3.,T*.02))*.35;vec3 c=mix(vec3(.330,.600,.625),vec3(.560,.790,.780),clamp(.5-p.x*.35-p.y*.5+(cl-.5)*1.1,0.,1.));c=mix(c,vec3(.985,.930,.915),smoothstep(.48,.80,cl)*.62);
 float ri=1.-abs(2.*ns(p*vec2(5.5,8.)+n*1.8+w.xy*2.5+vec2(T*.10,-T*.06))-1.);ri*=ri;ri*=ri;c+=vec3(.70,.82,.80)*ri*(.10+.9*n2*n2)*.26;
 vec4 k1=koi(p+w.xy*.030+n*.006,F[0],G[0],0.),k2=koi(p+w.xy*.030+n*.006,F[1],G[1],1.);c*=1.-.32*koi(p-vec2(.014,-.026),F[0],G[0],0.).a;c=mix(c,k2.rgb/max(k2.a,.01)*vec3(.80,.90,.88),k2.a*.72);c=mix(c,k1.rgb/max(k1.a,.01)*vec3(.88,.95,.93),k1.a*.84);
 vec2 b=vec2(q.x+A*.5+.03,q.y+.53)/(A>1.1?1.15:.70);if(max(b.x,b.y)<1.){vec4 l=texture2D(KL,vec2(0.,.5)+clamp(vec2(1.-b.x,b.y),.004,.996)*.5,1.)*smoothstep(0.,.06,1.-max(b.x,b.y));c=mix(c,l.rgb/max(l.a,.01)*vec3(.88,.80,.87),l.a*.52);}
 float cr=dot(w.xy,vec2(-.55,.83))*1.7+dp.z*(.12+.26*n2);c+=vec3(.95,1.,.98)*smoothstep(.05,.55,cr)*.45;c*=1.-vec3(.40,.24,.22)*smoothstep(.04,.55,-cr);
 return lift(c,s);}` },
{ id: 'night', name: 'Night of Lanterns', about: 'Your hand carries a warm light through the night. The blossoms glow in it and gold dust stays behind.', image: 'cherry-night.webp', heat: 2.6, trace: 5, blow: .3, size: .10,
  // the night sky, a hazy moon, hills of blossom lit from below, far lights out of focus
  paint: `
vec4 paint(vec2 p){float A2=(B.z-.32)/1.48*.5,W2=A2>.55?1.:0.,y=p.y+.5;vec3 c=mix(vec3(.210,.095,.190),vec3(.052,.046,.125),smoothstep(.0,.75,y));c=mix(c,vec3(.120,.075,.190),smoothstep(.45,.75,fb(p*vec2(1.6,3.2)+4.))*.55);
 vec2 mo=p-mix(vec2(.02,.245),vec2(-.445,.030),W2);float R=mix(.062,.088,W2),l=length(mo),hz=fb(p*vec2(3.,7.)+13.);c+=vec3(.50,.30,.40)*(exp(-l*7.)*.42+exp(-l*2.6)*.10);c=mix(c,vec3(.900,.760,.740)*(.80+.35*fb(p*11.+2.)),(1.-smoothstep(R-.003,R+.003,l))*(.86-.60*smoothstep(.46,.70,hz)));
 vec2 q=p*24.,i=floor(q);float z=.012+.05*pow(h1(i+4.),5.);c+=vec3(.80,.75,.95)*smoothstep(z,0.,length(q-i-.2-.6*h2(i)))*step(h1(i+9.),.35)*smoothstep(.45,.9,y);
 for(int k=0;k<5;k++){float f=float(k),s=(W2>.5?15.:19.)-f*1.5;mat2 mr=rot(f*.9+.45);vec2 g=mr*p*s+f*7.3,i0=floor(g-.5);for(int j=0;j<4;j++){vec2 ii=i0+vec2(mod(float(j),2.),floor(float(j)*.5)),r=h2(ii+f*2.),o=ii+.5+(r-.5)*.5;vec2 w=(o-f*7.3)*mr/s;float ex=abs(w.x)/A2,t=.115+.13*smoothstep(.35,1.,ex)*ex+.10*(ns(vec2(w.x*3.2+f*4.,f))-.5)-.022*f;if(w.y+.5>t)continue;   // soft round clouds of blossom, out of focus
   vec2 dd=g-o;float d=length(dd),ra=.30+.32*r.x,b=smoothstep(ra,ra-.16-.05*f,d),li=clamp(1.05-(w.y+.5)*(4.2-.4*f)+(dd*mr).y*-.35,0.,1.);vec3 bl=mix(vec3(.170,.085,.185),mix(vec3(.66,.22,.36),vec3(1.,.58,.60),r.y*li),li*(.42+.38*r.y));c=mix(c,bl*(.86+.28*smoothstep(ra*.3,ra*.9,d)),b*(.80-.05*f));}}
 for(int k=0;k<2;k++){float f=float(k),s=6.5+f*5.;vec2 g=p*s+f*5.,j=floor(g),r=h2(j+f),o=g-j-.32-.36*r;float d=length(o),ra=.10+.17*r.x,b=(1.-smoothstep(ra-.025,ra,d))*(.55+.45*smoothstep(ra*.4,ra,d));c+=mix(vec3(.95,.42,.26),vec3(.95,.45,.55),r.y)*b*step(h1(j+3.),.55)*smoothstep(.34,.02,y+.06*r.x)*(.20+.10*f);}
 return vec4(c,fb(p*5.));}`,
  live: COM + `
vec4 twig(vec2 p,vec2 s,float cw,float k,float b,float mn,float mx,vec2 wi){float d=.52-p.y;p.x-=(.030*sin(T*.55+p.x*2.3+k)+.010*sin(T*1.3+p.x*7.)+wi.x*.16)*d*(.4+d);d+=wi.y*.03*d;float x=p.x/cw+k,i=floor(x),f=x-i,r=h1(vec2(i,k)),L=mix(mn,mx,smoothstep(.25,.95,abs((i+.5-k)*cw)/(A*.5)))*(.62+.62*r),H8=cw*8.,v=(d+H8*.90-L)/H8;   // a curtain of weeping twigs, cw wide each; short in the middle, long at the sides
 if(v>.997||v<.003)return vec4(0.);return texture2D(KL,vec2((floor(h1(vec2(i,k+5.))*6.)+clamp(f,.01,.99))*.125,v),b)*smoothstep(0.,.045,f)*smoothstep(0.,.045,1.-f);}
vec3 live(vec2 p0,vec2 s){vec2 p=fold(p0);vec4 h=hand(s);float A2=A*.5,W2=A>1.1?1.:0.,ta=rings(s);vec4 k=pic(p);vec3 c=k.rgb;vec2 md=s-M.xy;float hl=M.z*exp(-dot(md,md)*22.)*(.85+.15*M.w),tr=h.y,lum=hl*.95+h.x*.45+tr*.30+ta*.35;
 float co=M.z*exp(-length(md)*8.);c+=vec3(1.,.55,.27)*(co*.38+tr*tr*.07+ta*.09)*(.75+.5*k.a);c*=1.+lum*.18;
 vec2 wi=h.zw;vec4 f=twig(p,s,W2>.5?.082:.070,3.,.9,.10,W2>.5?.62:.66,wi*.6);vec3 am=vec3(.400,.270,.490)+vec3(.70,.28,.22)*exp(-(p.y+.5)*2.2);c=c*(1.-f.a*.92)+f.rgb*(am*.62+vec3(1.05,.60,.42)*lum*.75);
 // three lanterns between the twigs: they sway, light what is near, and burn brighter after a touch
 float li=0.;vec4 lan=vec4(0.);for(int i=0;i<3;i++){float n=float(i);vec3 o=W2>.5?(i==0?vec3(-.880,.515,.33):i==1?vec3(.880,.515,.42):vec3(.02,.625,.34)):(i==0?vec3(-.80,.515,.21):i==1?vec3(.80,.515,.25):vec3(.03,.530,.14));vec2 a=vec2(o.x*A2,o.y);vec2 g0=a-vec2(0.,o.z*.34);vec4 hh=hand(toS(g0+p0-p));float w=.07*sin(T*(.62+.1*n)+n*2.)+hh.z*.30;vec2 q=rot(-w)*(p-a);float on=(.86+.70*hh.y)*(.94+.06*sin(T*6.+n*9.+2.*sin(T*2.3+n)));vec2 g=q+vec2(0.,o.z*.345);float l=length(g)/o.z;li+=on*(exp(-l*4.2)*.95+exp(-l*1.7)*.32);vec2 t=vec2(q.x/(o.z*.5)+.5,-q.y/o.z);
  if(t.x>0.&&t.x<1.&&t.y<1.){vec4 v=cut(vec2(t.x,max(t.y,.013)),vec4(.75,0.,.25,.5),-.3);float bo=smoothstep(.255,.20,abs(t.y-.348)),cr=exp(-dot(g,g)/(o.z*o.z)*22.);v.rgb*=mix(vec3(.50,.34,.40),mix(vec3(1.06,.56,.28),vec3(1.32,1.00,.64),cr)*on,bo);lan=over(lan,v);}}
 c+=vec3(1.,.46,.22)*li*.27;f=twig(p+vec2(.03,0.),s,W2>.5?.118:.096,11.,-.3,W2>.5?.07:.05,W2>.5?.80:.78,wi);
 float lx=lum+li*.85;vec3 lit=f.rgb*(am+vec3(1.10,.66,.46)*lx*1.15);lit+=f.rgb*f.rgb*vec3(1.,.50,.36)*lx*.45;c=c*(1.-f.a)+lit;c=c*(1.-lan.a)+lan.rgb;
 // gold dust where the light was, and falling petals that catch it
 vec2 q=p*46.+vec2(T*.10,T*.55),i=floor(q);vec2 r=h2(i);float tw=max(0.,sin(T*(1.6+2.*r.x)+r.y*40.));c+=vec3(1.,.76,.38)*smoothstep(.13,.0,length(q-i-.25-.5*r))*step(h1(i+7.),.42)*tw*tw*clamp(tr*1.5+hl*.5,0.,1.)*1.1;
 f=loose(p0,h,7.,vec2(T*.012,-T*.026),3.,.40,vec4(.75,.5,.125,.125),1.,2.);c=c*(1.-f.a*.8)+f.rgb*(am*1.1+vec3(1.2,.75,.5)*(lum+li*.6+h.x*.5))*.8;f=loose(p0,h,4.4,vec2(T*.018,-T*.040),8.,.40,vec4(.75,.625,.125,.125),.2,2.);c=c*(1.-f.a)+f.rgb*(am*1.15+vec3(1.25,.80,.52)*(lum+li*.6+h.x*.6));
 return c;}` },
);
})();
