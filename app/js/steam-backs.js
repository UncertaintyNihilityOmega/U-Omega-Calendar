// The background of the Steampunk theme: Pinhole Planetarium, a mix of gears, star map and lifting plates (the user's choice, 2026-12-30).
// paint(p) makes the still picture (p: height 1, middle 0 0): the star map in the fourth number, the wall of sand in the first three.
// live(p, s) moves it (s: place on the screen). hand(s) = heat, trace, wind; rings(s) = taps. See steam.js.
(function () {
'use strict';
// lines of the star map: circles, degrees, stars and what joins them
const MAP = `vec2 st(vec2 i){return i+.5+(h2(i+31.)-.5)*.78;}
vec4 map(vec2 p){float n=fb(p*4.),g=fb(p*38.);vec3 c=mix(vec3(.050,.058,.085),vec3(.105,.095,.10),n)*(.8+.35*g);c=mix(c,c*vec3(1.5,1.12,.75),smoothstep(.5,.8,fb(p*2.+4.)));float k=0.,l=length(p),a=atan(p.y,p.x);
 k=max(k,line(l-.462,.0012));k=max(k,line(l-.452,.0005));k=max(k,line(l-.418,.0008));k=max(k,line(l-.30,.0006)*.7);k=max(k,line(l-.17,.0006)*.7);k=max(k,line(length(p-vec2(.075,.045))-.30,.0011));k=max(k,line(length(p-vec2(.075,.045))-.292,.0004)*.6);
 float de=a*180./PI;if(l>.418&&l<.452){float t=abs(mod(de+1.,2.)-1.),u=abs(mod(de+5.,10.)-5.),v=abs(mod(de+15.,30.)-15.);k=max(k,line(t*l*PI/180.,.0004)*step(l,.426)*.8);k=max(k,line(u*l*PI/180.,.0006)*step(l,.434));k=max(k,line(v*l*PI/180.,.0009));}if(l<.418&&l>.02)k=max(k,line(abs(mod(de+15.,30.)-15.)*l*PI/180.,.0004)*.55);
 if(l>.47){k=max(k,line(abs(mod(l,.17)-.085),.0004)*.30);k=max(k,line(abs(mod(de+7.5,15.)-7.5)*l*PI/180.,.0004)*.28);}
 vec2 q=p*8.,i=floor(q);for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 j=i+vec2(float(x),float(y)),s=st(j);float r=.010+.034*pow(h1(j+2.),3.);vec2 d=abs(q-s);float star=max(smoothstep(r,r*.55,length(d)),.8*smoothstep(1.,0.,(d.x*9.+d.y*1.)/(r*4.))*step(d.y,r*4.)+.8*smoothstep(1.,0.,(d.y*9.+d.x)/(r*4.))*step(d.x,r*4.));k=max(k,min(1.,star));
  if(h1(j+7.)<.44)k=max(k,line(seg(q,s,st(j+vec2(1.,0.)))/8.,.0005)*.65);if(h1(j+13.)<.34)k=max(k,line(seg(q,s,st(j+vec2(0.,1.)))/8.,.0005)*.65);if(h1(j+17.)<.16)k=max(k,line(seg(q,s,st(j+vec2(1.,-1.)))/8.,.0005)*.65);}
 return vec4(c,k);}
`;
// an endless net of equal wheels, each turning against its four neighbours
const WHEEL = `vec4 wheel(vec2 p,float s,float z,float spin,vec3 col,float lampR,vec2 lamp){  // an endless net of equal wheels, each turning against its four neighbours
 vec2 i=floor(p/s+.5),f=p/s-i,o=abs(f.x)>abs(f.y)?vec2(sign(f.x),0.):vec2(0.,sign(f.y));vec4 c=vec4(0.);
 for(int k=0;k<2;k++){vec2 j=k==0?i+o:i,q=p-j*s;float od=mod(j.x+j.y,2.),a=(1.-2.*od)*spin+od*PI/z,l=length(q)/s,w0=atan(q.y,q.x),th=w0-a,d=cog(q,s*.5,z,a);
  float n=5.+od,e=PI/n,ha=abs(mod(th,2.*e)-e),ho=min(min(l-.13,.36-l),l*sin(e-ha)-.032)*s;d=min(d,-ho);d=min(d,(l-.035)*s);float cov=smoothstep(-px,px,d);if(cov<=0.)continue;
  vec2 g=vec2(dFdx(d),dFdy(d));g/=length(g)+1e-5;float b=1.-smoothstep(0.,.011,d),sh=pow(.5+.5*cos(2.*(w0-2.4)),3.);
  vec3 m=col*(.35+.55*sh+.25*ns(vec2(l*60.,od)))*(.75+.5*ns(q*30.+j*7.));m+=col*b*dot(-g,vec2(-.55,.8))*.7;m*=smoothstep(0.,.004,d)*.7+.3;m*=.55+1.9*exp(-dot(p-lamp,p-lamp)*lampR);c=mix(c,vec4(m,1.),cov);}
 return c;}`;
// the wall behind the wheels: brass-coloured sand, rippled by the wind. Light, grains, and which grains can glint
const WALL = `
float dune(vec2 p){p*=1.75;float w=fb(p*1.5),r=(p.y+.32*p.x+.55*w)*21.+1.7*fb(p*3.6+3.),t=fract(r/2.),h=t<.72?t/.72:(1.-t)/.28;h=h*h*(3.-2.*h);return (.35+.65*smoothstep(.22,.60,fb(p*2.3+8.)))*h*.092+.06*w+.006*fb(p*50.);}
vec3 wall(vec2 p){float e=.0022,h=dune(p);vec2 n=vec2(dune(p+vec2(e,0.))-h,dune(p+vec2(0.,e))-h)/e*.13,g=floor(p*560.);float k=h1(g);return vec3(clamp(.44+dot(n,vec2(.62,-.78))*1.35+(fb(p*3.+4.)-.5)*.55,0.,1.),k,step(.9955,h1(g+9.)));}`;
const LIB = WHEEL + `
const vec3 GOLD=vec3(.80,.57,.27);const vec3 AMBER=vec3(1.,.50,.13);
vec3 hx(vec2 p,float g,out vec2 d){const vec2 h=vec2(1.,1.7320508);vec2 q=p*g,a=mod(q,h)-h*.5,b=mod(q-h*.5,h)-h*.5;d=dot(a,a)<dot(b,b)?a:b;vec2 k=abs(d);return vec3((q-d)/g,.5-max(k.x,dot(k,vec2(.5,.8660254))));}  // middle of the plate, distance to its edge
float name_(vec2 o,float g){return h1(floor(o*g*2.+.5)+3.);}
float lift(vec2 o){vec2 t=toS(o);return smoothstep(0.,1.,clamp(hand(t).x*1.35+rings(t)*.8,0.,1.));}
vec4 plate(vec2 p,vec2 s,float g,vec3 a,vec3 b,float gap,float up){vec2 d;vec3 x=hx(p,g,d);vec2 o=x.xy,aw=normalize(o-(M.xy+p-s)+1e-4);float id=name_(o,g),m=x.z-mix(.016,gap,up),w=px*g,n=fb2(p*vec2(16.,95.)+id*30.),sh=dot(normalize(vec3(aw*up*.75+(h2(o*7.)-.5)*.16,1.)),normalize(vec3(-.35,.55,.75)));
 vec3 c=mix(a,b,id)*(.18+.95*pow(max(0.,sh),2.2))*(.68+.6*n);vec2 gr=vec2(dFdx(m),dFdy(m));gr/=length(gr)+1e-5;c+=b*1.5*dot(-gr,vec2(-.55,.8))*(1.-smoothstep(0.,.06,m))*.40;return vec4(c*(1.+.25*up),smoothstep(-w,w,m));}
float turnY(){return T*.05+Y*.35;}
`;
(window.UO_backs ||= []).push(
{ id: 'pinhole', name: 'Pinhole Planetarium', heat: 2.8, blow: .1, size: .10, // light behind the plates shines through the pierced map; the wheels pass in front of it
  paint: MAP + WALL + 'vec4 paint(vec2 p){return vec4(wall(p),map(p).a);}',
  live: LIB + `
const float GLASS=.68;                                                               // how solid a closed plate is: 1 hides everything behind it
vec3 live(vec2 p,vec2 s){float g=8.;vec2 d;vec3 x=hx(p,g,d);float up=lift(x.xy),h=hand(s).x+rings(s),sp=turnY();vec4 f=plate(p,s,g,vec3(.085,.060,.042),vec3(.145,.100,.064),.56,up);f.a*=1.-smoothstep(.90,1.,up);  // .56 is more than a whole plate, so it shrinks to nothing
 vec2 lamp=mix(vec2(-.35,.25),M.xy,M.z)+p-s;vec4 w=wheel(p+vec2(.21,-.13),.66,36.,-sp,vec3(.40,.26,.13),2.4,lamp+vec2(.21,-.13)),w2=wheel(rot(.35)*p+vec2(.1,.05),.34,24.,sp*1.6,vec3(.22,.14,.075),3.,rot(.35)*lamp+vec2(.1,.05));
 float li=(1.-.80*w.a)*(1.-.45*w2.a);vec3 col=mix(vec3(.62,.78,1.),vec3(1.,.66,.26),clamp(h*1.2+up*.6+.25*ns(p*2.+T*.05),0.,1.));float gl=0.;for(int i=0;i<8;i++){float a=float(i)*2.4,r=.004+.0016*float(i);gl+=1.5*pic(p+r*vec2(cos(a),sin(a))).a;}
 vec3 t=pic(p).rgb,sand=mix(vec3(.13,.064,.030),vec3(.98,.68,.34),t.r)*(.74+.52*t.g),sky=sand*mix(vec3(.62,.72,.95),vec3(1.10,.92,.70),up)*(.36+.86*up+.9*exp(-dot(p-lamp,p-lamp)*5.)*(.15+.45*up))*(.72+.5*fb2(p*3.+vec2(T*.03,0.))),back=mix(sky,w2.rgb*(.80+.25*up),w2.a);back=mix(back*(1.-.3*w.a),w.rgb*(.80+.08*up),w.a);   // the machine in front of the light
 back+=vec3(1.,.84,.52)*t.b*(1.-w.a)*(1.-w2.a)*pow(.5+.5*sin(T*1.1+t.g*60.+dot(M.xy,vec2(9.,7.))),8.)*(.25+.75*up);float k=pic(p).a,shut=f.a;vec3 c=mix(back,f.rgb,f.a*GLASS);c=mix(c,col*li*(.85+1.3*h)+.012,k*shut);c+=GOLD*k*(1.-shut)*.35+col*gl*li*(.022+.060*h)*shut;
 float m=x.z-mix(.016,.56,up);c+=col*(1.-smoothstep(0.,.05,abs(m)))*smoothstep(.03,.25,up)*(1.-smoothstep(.85,1.,up))*.55;                                  // the light catches the edge of an opening plate
 float ra=0.;for(int i=1;i<5;i++)ra+=pic(p*(1.-.026*float(i))).a*(1.1-.2*float(i));return c+col*ra*li*(.012+.04*h)*shut;}` },
);
})();
