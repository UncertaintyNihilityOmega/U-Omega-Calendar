// The Higanbana theme: a dark other shore, and the red spider lily (higanbana), the flower that Japanese stories plant between the living and the dead.
// Five backgrounds, all chosen by the user (2026-12-30) from hybrids of earlier ones; Settings switches between them. The contract of a background is in steam.js, that of a flower in blooms.js.
(function () {
'use strict';
const COM = `
vec2 loopA(){return A>1.1?vec2(-.44,0.):vec2(0.,.235);} vec2 loopB(){return -loopA();}                              // the middles of the two loops
float inLoop(vec2 p){vec2 a=p-loopA(),b=p-loopB();return exp(-min(dot(a,a),dot(b,b))*(A>1.1?16.:34.));}              // 1 in the middle of a loop, 0 at the chain
float box(vec2 p,vec2 b){vec2 d=abs(p)-b;return length(max(d,0.))+min(max(d.x,d.y),0.);}
float un(float a,float b,float k){float h=clamp(.5+.5*(b-a)/k,0.,1.);return mix(b,a,h)-k*h*(1.-h);}
float fill(float d){return 1.-smoothstep(-px,px,d);}
`, VOR = `
vec4 vor(vec2 p,float j){vec2 i=floor(p),f=p-i,mg=vec2(0.),mr=vec2(0.);float md=9.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(float(x),float(y)),r=g+.5+(h2(i+g)-.5)*j-f;float d=dot(r,r);if(d<md){md=d;mr=r;mg=g;}}
 float e=9.;for(int y=-2;y<=2;y++)for(int x=-2;x<=2;x++){vec2 g=mg+vec2(float(x),float(y)),r=g+.5+(h2(i+g)-.5)*j-f;if(dot(mr-r,mr-r)>1e-5)e=min(e,dot(.5*(mr+r),normalize(r-mr)));}return vec4(e,i+mg,sqrt(md));}  // distance to the edge, name of the cell, distance to its middle
`, TCH = `
float tch(vec2 s){return clamp(hand(s).x*1.15+rings(s)*.75,0.,1.);}
`;
const HEADS = `
vec2 head(vec2 q){float d=9.,e=9.;vec2 a=vec2(abs(q.x),q.y);for(int i=0;i<6;i++){float f=float(i),X=.22+.155*f+.03*sin(f*5.),Y=.98-.115*f,u=clamp(a.x/X,0.,1.4),y=Y*pow(u,2.3)-.16*sin(u*2.6)*(1.-.1*f),dy=(Y*2.3*pow(u,1.3)-.42*cos(u*2.6))/X;if(a.x<X)d=min(d,abs(a.y-y)/sqrt(1.+dy*dy)-.011);d=min(d,length(a-vec2(X,Y-.16*sin(2.6)*(1.-.1*f)))-.032);}
 for(int i=0;i<5;i++){float f=float(i),X=.24+.115*f,u=clamp(a.x/X,0.,1.),A1=.46-.075*f,B1=.05+.13*f,y=A1*sin(u*2.55)-B1*u*u*u,dy=(A1*2.55*cos(u*2.55)-3.*B1*u*u)/X,w=.017*(1.1-u*.5);if(a.x<X)e=min(e,abs(a.y-y)/sqrt(1.+dy*dy)-w);vec2 c=vec2(X-.050,A1*sin(2.55)-B1-.012);float l=length(a-c);e=min(e,max(abs(l-.050)-.012,a.y-c.y-.01));}return vec2(d,min(e,length(q*vec2(1.,.8)+vec2(0.,.02))-.055));}
vec2 lil(vec2 p,float g,float S,float y0,float hr,float sd){vec2 m=vec2(0.);for(int i=-1;i<=1;i++){float n=floor(p.x/g)+float(i);vec2 r=h2(vec2(n,sd));float cx=(n+.5+(r.x-.5)*.5)*g,hy=y0+hr*(.45+.55*r.y);vec2 q=p-vec2(cx,hy);q.x-=(r.x-.5)*.30*q.y;float st=max(max(abs(q.x+.012*sin(q.y*17.+n))-S*.034,q.y),y0-p.y);
 q=rot((r.y-.5)*.5)*q/(S*(.82+.32*r.x));float d=9.;if(abs(q.x)<1.25&&abs(q.y)<1.3){vec2 z=head(q)*S;d=min(z.x,z.y);}m=max(m,vec2(fill(min(st,d)),fill(d)));}return m;}   // a row of lilies from the side: all of it, only the flowers
`, SHARD = `
float ang(float i,float n){return (i+(h1(vec2(mod(i,n),4.))-.5)*.74)*2.*PI/n;}
vec3 shard(vec2 p,vec2 o,float n,float R0,out float e,out vec2 cen){float lo=0.,hi=1.6;vec2 d=p-o;d+=.004*vec2(ns(p*26.),ns(p*26.+7.));float r=length(d)+1e-4,an=atan(d.y,d.x)+PI,i=floor(an/(2.*PI)*n);if(an<ang(i,n))i-=1.;else if(an>=ang(i+1.,n))i+=1.;float a0=ang(i,n)-PI,a1=ang(i+1.,n)-PI,id=mod(i,n);vec2 e0=vec2(cos(a0),sin(a0)),e1=vec2(cos(a1),sin(a1)),m=normalize(e0+e1);
 e=min(abs(d.x*e0.y-d.y*e0.x),abs(d.x*e1.y-d.y*e1.x));float x=dot(d,m),y=dot(d,vec2(-m.y,m.x)),k=0.;for(int j=0;j<5;j++){float f=float(j);vec2 q=h2(vec2(id,f+2.));float R=R0*pow(2.05,f)*(.72+.7*q.x),t=(q.y-.5)*1.5,l=(x-R-t*y)/sqrt(1.+t*t);e=min(e,abs(l));if(l>0.){k+=1.;lo=max(lo,R);}else hi=min(hi,R);}
 cen=o+m*min(lo+.12,(lo+hi)*.5);vec2 c=vec2(id,k+20.);return vec3(h2(c+3.),h1(c+9.));}    // two numbers and a name for the piece; e: distance to its edge, cen: its middle
vec2 pack(vec2 c){return clamp((c-B.xy)/B.zw,0.,1.);}
`, SOUL = `
vec3 flame(vec2 d,float S,float ln,float f){float y=d.y/S;if(y<-1.||y>4.4||abs(d.x)>S*4.)return vec3(0.);float x=d.x/S+ln*max(y,0.)*.34+.22*sin(y*1.5-T*3.4+f*5.)*smoothstep(0.,2.6,y),w=y<0.?sqrt(max(0.,1.-y*y)):pow(max(0.,1.-y/4.4),1.5)*(1.+.12*sin(y*3.-T*5.)),co=1.-smoothstep(w*.25,w+.04,abs(x));return mix(vec3(.10,.42,.85),vec3(.78,.97,1.),smoothstep(.25,.95,co)*exp(-max(y,0.)*.42))*co;}
vec2 roam(float f,float r,vec2 pan){float t=T*(.10+.05*r)+f*2.4,a=f*.8976+T*(.55+.12*r);vec2 hm=vec2(min(A*.5,.9)*.92*sin(t*.83+f*1.7),.38*sin(t*1.21+f*.9)+.02),rd=M.xy+pan+vec2(cos(a),sin(a)*.8)*(.075+.050*r+.012*sin(T*1.1+f));return mix(hm,rd,M.z*(.62+.30*r));}   // where soul f is: on its way, or round the hand
`, SILK = `
float fold(vec2 p){vec2 q=rot(.5)*p;float w=ns(q*vec2(1.6,.8)+4.),v=ns(q*vec2(3.4,1.2)+9.),u=q.x*10.+5.2*w+2.4*v+.9*sin(q.y*2.3+w*4.);float a=abs(sin(u)),b=abs(sin(u*.53+1.7*v+1.)),c=abs(sin(u*1.9+q.y*2.));return .62*pow(a,.75)+.50*pow(b,.9)+.10*c*a+.22*w;}
vec2 slope(vec2 p){float e=.004;return vec2(fold(p+vec2(e,0.))-fold(p-vec2(e,0.)),fold(p+vec2(0.,e))-fold(p-vec2(0.,e)))/(2.*e)*.085;}
`, PRESS = `
vec2 mid(vec4 k){return B.xy+k.rg*B.zw;} vec2 name(vec4 k){return h2(floor(k.rg*255.+.5)+2.);}   // the middle of a mirror piece, and two numbers of its own
vec2 press(vec2 s){float e=.016;return vec2(hand(s+vec2(e,0.)).x-hand(s-vec2(e,0.)).x,hand(s+vec2(0.,e)).x-hand(s-vec2(0.,e)).x);}
vec3 satin(vec2 n,vec2 d){vec3 N=normalize(vec3(-n,1.)),H=normalize(normalize(vec3(d,.62))+vec3(0.,0.,1.));float nh=max(0.,dot(N,H));return vec3(pow(nh,9.),pow(nh,38.),pow(1.-N.z,2.2));}   // soft shine, sharp shine, edge light
`;
(window.UO_backs ||= []).push(
{ id: 'below', name: 'The Field Below', about: 'Above the water the lilies are dead. Your hand wakes their reflection.', heat: 2.8, trace: 5, blow: .25, size: .09,
  paint: COM + HEADS + `vec4 paint(vec2 p){float y=p.y,cl=fb(vec2(p.x*1.5+2.,y*6.)),c2=fb(vec2(p.x*3.+8.,y*17.)),h=smoothstep(.55,.0,y);vec3 c=mix(vec3(.022,.020,.040),vec3(.105,.070,.115),h);c=mix(c,vec3(.37,.235,.20),pow(h,3.5)*.85);c+=vec3(.50,.34,.24)*exp(-y*y*60.)*.40*(.5+cl);c*=1.-.60*smoothstep(.42,.75,cl)*smoothstep(.02,.22,y);c+=vec3(.13,.08,.08)*smoothstep(.55,.8,c2)*h*.7;
 float al=0.,hl=.018+.030*fb(vec2(p.x*2.6,5.))+.006*ns(vec2(p.x*80.,3.));c=mix(c,vec3(.100,.070,.090),(1.-smoothstep(hl,hl+.004,y))*.85);
 vec2 m=lil(p,.040,.022,-.02,.060,3.);c=mix(c,vec3(.060,.042,.058),m.x);m=lil(p,.110,.044,-.03,.115,7.);c=mix(c,vec3(.030,.021,.031),m.x);al=m.y*.70;m=lil(p,A>1.1?.255:.215,A>1.1?.088:.070,-.05,A>1.1?.235:.215,11.);c=mix(c,vec3(.007,.005,.009),m.x);al=mix(al,m.y,m.x);
 float gr=.004+.022*pow(ns(vec2(p.x*46.,2.)),2.)+.012*pow(ns(vec2(p.x*130.,6.)),2.);float g=1.-smoothstep(gr-px,gr+px,y);c=mix(c,vec3(.010,.008,.012),g);al*=1.-g;if(y<-.005){c=vec3(fb(p*vec2(6.,13.)+3.));al=0.;}return vec4(c,al);}`,
  live: COM + TCH + `vec3 live(vec2 p,vec2 s){vec4 g=hand(s);vec3 w=wave(s);float h=tch(s),y=-p.y;vec2 sm=vec2(s.x,-s.y);vec4 g2=hand(sm);float t=max(max(h,g.y*.8),max(g2.x,g2.y*.8)*.9);float sway=.0030*sin(T*.7+p.x*5.);
 if(y<0.){float up=smoothstep(.0,.30,p.y);vec4 k=pic(p-vec2((sway*2.+g.z*.035)*up,0.));vec3 c=k.rgb*(1.+.30*h);return c+vec3(.30,.20,.17)*exp(-p.y*p.y*40.)*(h*.30+rings(s)*.25)+vec3(.45,.10,.12)*k.a*h*.10;}
 float d=.20/(y+.10);vec2 u=vec2(p.x*d*1.6,d*2.2);float a=pic(vec2(u.x*.4+T*.005,-.33+.27*sin(u.y*1.1+T*.03))).r,b=ns(vec2(u.x*9.-T*.12,u.y*22.+T*.55)),q=ns(vec2(u.x*21.+T*.2,u.y*47.+T*.8));
 vec2 n=vec2(a-.47+(b-.5)*.22,(b-.5)*.35+(q-.5)*.25);float am=.007+.040*y;vec2 r=vec2(p.x+n.x*am*1.3+w.x*.030+sway,y*.97+n.y*am+w.y*.030);vec4 k=pic(vec2(r.x,max(r.y,.004)));vec3 c=k.rgb*vec3(.62,.60,.80)*(1.15-.95*y);c+=vec3(.060,.050,.090)*(1.-.9*y)*smoothstep(.45,.75,b);
 float al=k.a*(.80+.14*sin(T*.9+p.x*9.)+.80*t);c+=mix(vec3(.72,.040,.065),vec3(1.,.27,.20),clamp(al*.8,0.,1.))*al*(1.05-.5*y);float cr=dot(w.xy,vec2(-.55,.83));c+=vec3(.55,.36,.36)*(smoothstep(.03,.6,cr)*.42+smoothstep(.10,.5,cr*(.4+1.4*q))*.35);c*=1.-.3*smoothstep(.05,.6,-cr);
 c+=vec3(.62,.42,.34)*exp(-y*26.)*(.18+.35*smoothstep(.5,.8,q))+vec3(.24,.10,.12)*rings(s)*(.2+a)*.6;return c+vec3(.20,.04,.06)*t*.10;}` },
{ id: 'thread', name: 'The Stitched Field', about: 'Silver lilies are sewn on black silk. Your hand turns their thread into living red.', heat: 2.4, trace: 6, blow: .2, size: .10,
  paint: COM + HEADS + SILK + `vec4 paint(vec2 p){vec2 n=slope(rot(.32)*p*.8+vec2(1.7,.4));p+=n*.012;float y0=A>1.1?-.46:-.40,m=0.,al=0.;for(int k=0;k<3;k++){float f=float(k);vec2 z=k==0?lil(p,.118,.060,y0+.05,A>1.1?.33:.27,23.):k==1?lil(p,.215,.100,y0,A>1.1?.56:.72,31.):lil(p,.440,.150,y0-.06,A>1.1?.74:.80,A>1.1?48.:45.);float st=.72+.28*sin(dot(p,vec2(340.+90.*f,520.-160.*f)));m=mix(m*(1.-.35*z.x),(.38+.30*f)*st*mix(.72,1.,z.y),z.x);al=max(al*(1.-z.x),z.y*(.45+.27*f));}
 vec2 mo=p-(A>1.1?vec2(.0,.335):vec2(.0,.40));float l=length(mo),an=atan(mo.y,mo.x),R=A>1.1?.082:.062;float d=(1.-smoothstep(R-.002,R+.001,l))*(.40+.30*sin(an*90.+l*120.))*(.75+.25*sin(l*260.));d=max(d,(1.-smoothstep(.0008,.0022,abs(l-R*1.16)))*.8);float cy=p.y-mo.y*0.;for(int i=0;i<4;i++){float f=float(i),yy=(A>1.1?.24:.30)+.052*f+.012*sin(p.x*(5.+f)+f*2.);float x=abs(p.x-(h1(vec2(f,4.))-.5)*A*.9),W=.14+.16*h1(vec2(f,8.));d=max(d*(1.-(1.-smoothstep(W-.02,W,x))*(1.-smoothstep(.004,.009,abs(p.y-yy)))),(1.-smoothstep(.0007,.0020,abs(abs(p.y-yy)-.0065)))*(1.-smoothstep(W-.01,W,x))*.55);}
 for(int i=0;i<3;i++){float f=float(i),yy=y0-.012-.030*f+.008*sin(p.x*9.+f*3.);m=max(m,(1.-smoothstep(.0008,.0022,abs(p.y-yy)))*(.5+.5*step(0.,sin(p.x*260.+f)))*.42);}
 return vec4(clamp(n*.5+.5,0.,1.),clamp(max(m,d*.9),0.,1.),al>0.02?.5+al*.5:(d>.05?.25:0.));}`,
  live: COM + TCH + PRESS + `vec3 live(vec2 p,vec2 s){vec4 g=hand(s);float h=tch(s),t=clamp(max(h,g.y),0.,1.),up=smoothstep(-.46,.0,p.y);vec2 mv=vec2(.0016*sin(T*.6+p.x*6.)+(g.z*.028+.006*t*sin(T*1.7+p.x*14.))*up,0.);vec4 k=pic(p-mv);vec4 sh=pic(p-mv+vec2(-.004,.006)*(1.+t*2.));vec2 n=(k.rg*2.-1.)*1.35-press(s)*1.6+wave(s).xy*.6;
 vec3 q=satin(n,mix(vec2(-.35,.55)+.12*vec2(sin(T*.21),cos(T*.17)),(M.xy-s)*1.6,M.z*.5));vec3 c=vec3(.010,.009,.013)+vec3(.120,.104,.150)*q.x+vec3(.30,.27,.34)*q.y*.50+vec3(.070,.062,.105)*q.z;c*=1.-.55*sh.b;
 float fl=smoothstep(.45,.60,k.a),mo=step(.12,k.a)*(1.-step(.40,k.a)),li=.44+.62*q.x+.60*q.y;vec3 si=vec3(.60,.60,.68)*li,go=vec3(.78,.60,.34)*li*1.05,re=mix(vec3(.72,.030,.055),vec3(1.,.30,.20),k.b)*(.70+.35*sin(T*1.5+p.x*22.+p.y*9.)*.4+.5*q.y);vec3 th=mix(si,go,mo);th=mix(th,re,fl*smoothstep(.10,.70,t));th=mix(th,vec3(.34,.44,.30)*li*1.1,(1.-fl)*(1.-mo)*smoothstep(.15,.8,t)*.7);c=mix(c,th,clamp(k.b*1.15,0.,1.));
 c+=vec3(.80,.10,.09)*max(sh.a-.5,0.)*2.*t*t*.16;return c*(1.+.35*h)+vec3(.12,.10,.13)*rings(s)*(.25+q.x+k.b*2.);}` },
{ id: 'torn', name: 'Torn Like Glass', about: 'The silk is broken like a mirror. Its pieces part under your hand and pale light comes through.', heat: 2.4, blow: .05, size: .13,
  paint: COM + SHARD + SILK + `vec4 paint(vec2 p){float e;vec2 o=A>1.1?vec2(.44,.02):vec2(.02,-.22);vec2 cn;vec3 n=shard(p,o,9.,.070,e,cn);float a=(n.x-.5)*2.6;vec2 q=rot(a)*(p*(.85+.4*n.y))+n.xy*5.;vec2 sl=slope(q)*rot(a);float fr=e+.0016*(ns(p*95.)-.5)*2.+.0012*(ns(p*330.)-.5);sl+=(n.xy-.5)*.30;sl*=smoothstep(.0,.012,e)*.6+.4;return vec4(clamp(sl*.5+.5,0.,1.),clamp(fr*22.,0.,1.),n.z);}`,
  live: COM + TCH + PRESS + `vec3 live(vec2 p,vec2 s){vec4 k=pic(p);float h=tch(s),id=k.a*40.,r=rings(s);vec2 ti=vec2(sin(id+T*.35),cos(id*1.7+T*.3));vec2 n=(k.rg*2.-1.)*1.45+ti*(.05+.34*h)-press(s)*.9+wave(s).xy*.6;vec3 q=satin(n,mix(vec2(-.35,.55)+.14*vec2(sin(T*.21),cos(T*.17)),(M.xy-s)*1.5,M.z*.55));
 vec3 c=vec3(.011,.009,.013)+vec3(.150,.122,.170)*q.x*(.55+.6*k.a)+vec3(.40,.35,.42)*q.y*.60+vec3(.085,.070,.115)*q.z;c*=1.+.5*h;float ga=.0014+.0007*sin(T*.5+id)+.0062*smoothstep(0.,1.,h)+.002*r,e=k.b/22.,fa=.22+.78*smoothstep(.03,A>1.1?.26:.36,length(p-(A>1.1?vec2(.44,.02):vec2(.02,-.22))));ga*=fa;float op=1.-smoothstep(ga-.0008,ga+.0014,e);
 float cl=fb2(p*vec2(2.4,4.)+vec2(T*.03,0.));vec3 li=mix(vec3(.42,.36,.40),vec3(1.,.88,.74),cl)*(.26+.42*cl+.75*h);float rim=exp(-max(e-ga,0.)*150.);c+=li*rim*(.14+.48*h*fa)*(.5+q.x);c+=li*exp(-max(e-ga,0.)*30.)*(.020+.26*h*fa*fa);c*=1.-.35*(1.-smoothstep(.0,.004,abs(e-ga-.005)));c=mix(c,li*(.40+.40*fa+.20*h),op);return c+vec3(.13,.11,.10)*r*(.25+q.x);}` },
{ id: 'plates', name: 'The Shattered River', about: 'The river broke into mirrors that hold the last light. Your hand rocks them and they flash.', heat: 2.4, trace: 5, blow: .2, size: .10,
  paint: COM + VOR + HEADS + `vec4 paint(vec2 p){float H=.16,y=p.y-H;vec3 c;float al=0.;if(y>-.003){float cl=fb(vec2(p.x*1.6+5.,p.y*7.)),c2=fb(vec2(p.x*3.+1.,p.y*19.)),h=smoothstep(.36,.0,y);c=mix(vec3(.020,.024,.046),vec3(.125,.088,.125),h);c=mix(c,vec3(.62,.330,.210),pow(h,5.)*.90);vec2 su=p-vec2(A>1.1?.44:.05,H+.060);float sl=length(su);c+=vec3(.70,.36,.22)*exp(-sl*8.)*.45;c*=1.-.66*smoothstep(.40,.72,cl)*smoothstep(.01,.12,y);c+=vec3(.30,.17,.12)*smoothstep(.52,.8,c2)*h*h*.8;c=mix(c,vec3(1.,.80,.62)*(.80+.25*cl),(1.-smoothstep(.058,.061,sl))*(1.-.6*smoothstep(.50,.72,c2)));
  float f=.012+.040*fb(vec2(p.x*2.2,7.));c=mix(c,vec3(.120,.075,.066),(1.-smoothstep(f,f+.004,y))*.85);vec2 m=lil(p,.036,.019,H-.01,.055,3.);c=mix(c,vec3(.055,.034,.034),m.x);m=lil(p,.088,.040,H-.02,.115,9.);c=mix(c,vec3(.022,.014,.018),m.x);c=mix(c,vec3(.012,.008,.010),1.-smoothstep(.004,.007,y-.010*pow(ns(vec2(p.x*90.,3.)),2.)));}
 else{float z=1./(-y+.13);vec2 u=vec2(p.x*z,z*1.25)*1.15;u+=.10*vec2(fb(u*2.),fb(u*2.+4.));vec4 v=vor(u,.95);vec2 i=h2(v.yz+3.);float sc=1./(z*1.15),e=v.x*sc;float gap=.0016+.012*sc;float in_=smoothstep(gap,gap+.0016,e);c=vec3(i,in_*(1.-.42*(1.-smoothstep(gap+.001,gap+.0035+.012*sc,e))));}
 float by=A>1.1?-.52:-.50,ed=A>1.1?smoothstep(.10,.80,abs(p.x)):smoothstep(.02,.20,abs(p.x));vec2 m=lil(p,.235,.098,by,.16+.24*ed,A>1.1?19.:21.);float gr=by+.05+.05*pow(ns(vec2(p.x*24.,2.)),2.);m.x=max(m.x,1.-smoothstep(gr-px,gr+px,p.y));return vec4(c,m.x*.5+m.y*.5);}`,
  live: COM + TCH + `vec3 live(vec2 p,vec2 s){float H=.16,y=H-p.y;vec4 g=hand(s);vec3 w=wave(s);float h=tch(s),t=max(h,g.y*.8),up=smoothstep(-.5,-.1,p.y);vec4 k=pic(p);float a=pic(p-vec2((.0035*sin(T*.7+p.x*5.)+g.z*.035)*up,0.)).a;vec3 c;
 if(y<0.)c=k.rgb*(1.+.06*sin(T*.3)+.30*h);else{float id=h1(k.rg*7.)*40.;vec2 n=(k.rg-.5)*vec2(.55,.60)+vec2(sin(T*.55+id),cos(T*.47+id*1.3))*(.045+.16*h)+w.xy*.42;float ry=.012+y*.62+n.y*(.12+.95*y);vec2 q=vec2(p.x+n.x*(.10+.90*y),H+clamp(abs(ry),.006,.46));vec3 re=pic(q).rgb;re*=1.20-.45*y;re*=.66+.7*k.r;re+=vec3(.95,.60,.33)*pow(max(0.,1.-abs(n.y+.10-.25*M.z*(M.y-s.y))*3.2),6.)*(.10+.55*h);vec3 wa=vec3(.007,.008,.014)+vec3(.040,.030,.040)*ns(vec2(p.x*22.,p.y*60.+T*.4))*exp(-y*3.);c=mix(wa,re,k.b);c+=vec3(.70,.46,.30)*k.b*(1.-k.b)*(.55+1.3*h)*exp(-y*1.1);c+=vec3(.55,.36,.25)*smoothstep(.04,.6,dot(w.xy,vec2(-.55,.83)))*(.12+.3*k.b);}
 c+=vec3(.75,.44,.24)*exp(-abs(y)*26.)*.16;float si=smoothstep(.0,.45,a),hd=smoothstep(.55,.95,a);c=mix(c,vec3(.007,.005,.008),si);c+=vec3(.86,.070,.085)*hd*(.050+.95*t)*(.85+.15*sin(T*2.+p.x*20.));return c+vec3(.26,.17,.11)*rings(s)*(.15+.6*k.b)*(1.-si*.7);}` },
{ id: 'shore', name: 'The Other Shore', about: 'The torn shroud opens under your hand, and the broken mirror behind it shows the other shore.', heat: 2.6, trace: 5, blow: .1, size: .13,
  paint: COM + HEADS + SILK + `float hole(vec2 p){vec2 a=p-loopA(),b=p-loopB();if(A<=1.1){a.y*=.92;b.y*=.92;}float la=length(a*vec2(.86,1.)),lb=length(b*vec2(.86,1.));float l=min(la,lb);vec2 d=la<lb?a:b;float t=atan(d.y,d.x);return l+.030*(ns(vec2(cos(t),sin(t))*2.3+(la<lb?3.:9.))-.5)*2.+.010*(ns(d*40.)-.5);}
float cloth(vec2 p){float l=hole(p);vec2 a=p-loopA(),b=p-loopB(),d=dot(a,a)<dot(b,b)?a:b;float t=atan(d.y,d.x),R=A>1.1?.235:.165,la=length(a),lb=length(b),k=exp(-max(l-R,0.)*7.)*smoothstep(.0,.16,abs(la-lb));float u=t*9.+4.*ns(d*3.+4.)+l*9.;return mix(fold(p*.9),.62*pow(abs(sin(u)),.8)+.4*pow(abs(sin(t*4.+2.*ns(d*5.))),.9)+.35*smoothstep(R+.05,R,l),k);}
vec4 paint(vec2 p){float e=.0035;vec2 n=vec2(cloth(p+vec2(e,0.))-cloth(p-vec2(e,0.)),cloth(p+vec2(0.,e))-cloth(p-vec2(0.,e)))/(2.*e)*.075;float l=hole(p),ho=clamp((l-(A>1.1?.10:.06))*4.,0.,1.);vec2 q=p;float H=A>1.1?-.015:(p.y>0.?.215:-.255),y=q.y-H;float cl=fb(q*vec2(3.,13.)+8.);float L;vec2 mo=A>1.1?vec2(-.40,.085):vec2(.03,.305);
 if(y>0.){float m=length(q-mo),R=A>1.1?.052:.040;L=.17+.26*exp(-y*7.)+.13*smoothstep(.35,.8,cl)+.20*exp(-m*11.);L=mix(L,.98*(.78+.30*fb(q*26.)),(1.-smoothstep(R-.0015,R+.0015,m))*(1.-.5*smoothstep(.45,.7,cl)));float f=.008+.026*fb(vec2(q.x*4.,3.));L=mix(L,.20,1.-smoothstep(f,f+.003,y));L*=1.-lil(q,.030,.017,H-.006,.046,3.).x*.86;}
 else L=(.20+.22*exp(y*9.))*(.55+.95*smoothstep(.38,.62,fb(vec2(q.x*5.,1.6/(.10-y)))))+.40*exp(-pow((q.x-mo.x)/(.018-.16*y),2.))*step(mo.y,H+.2)*step(H,mo.y)*smoothstep(.42,.60,ns(vec2(q.x*26.,3.2/(.05-y))));
 float by=H-(A>1.1?.215:.145);L*=1.-lil(q,A>1.1?.098:.074,A>1.1?.050:.036,by,A>1.1?.165:.115,A>1.1?16.:14.).x*.93;return vec4(clamp(n*.5+.5,0.,1.),clamp(L,0.,1.),ho);}`,
  live: COM + TCH + PRESS + SOUL + `vec3 live(vec2 p,vec2 s){vec4 g=hand(s);vec3 w=wave(s);float h=tch(s),t=max(h,g.y*.7);vec2 pr=press(s);vec4 k=pic(p+.003*sin(vec2(p.y*5.+T*.35,p.x*4.-T*.3)));float R=(A>1.1?.135:.105)*4.,op=1.-smoothstep(0.,.022,k.a-R*.98-.34*t-.012*sin(T*.5)),li=k.a-R*.98-.34*t;vec3 c=vec3(0.);
 if(op<1.){vec2 n=(k.rg*2.-1.)*1.45-pr*1.7+w.xy*.7;vec3 q=satin(n,mix(vec2(-.35,.55)+.12*vec2(sin(T*.21),cos(T*.17)),(M.xy-s)*1.6,M.z*.5));c=vec3(.010,.009,.014)+vec3(.120,.102,.165)*q.x+vec3(.33,.30,.41)*q.y*.52+vec3(.075,.066,.13)*q.z;c*=1.+.6*h;c+=vec3(.16,.34,.42)*exp(-max(li,0.)*13.)*(.16+.55*q.x);c*=.35+.65*smoothstep(.0,.07,li);}
 if(op>0.){vec2 a=p-loopA(),b=p-loopB();bool f0=dot(a,a)<dot(b,b);vec2 o=(f0?loopA():loopB())+(f0?vec2(.05,.045):vec2(-.045,-.02)),d=p-o;float N=8.,an=(atan(d.y,d.x)+PI)/(2.*PI)*N+(f0?0.:.4),i0=floor(an),j1=.5+(h1(vec2(mod(i0,N),f0?3.:5.))-.5)*.6,f1=an-i0,i=f1<j1?i0-1.:i0;i=mod(i+N,N);float rr=length(d),ed=abs(f1-j1)/N*2.*PI*rr,rc=.060+.075*h1(vec2(i,8.))+.022*(f1-.5);ed=min(ed,abs(rr-rc));vec2 z=h2(vec2(i,f0?11.:17.)+step(rc,rr)*5.)-.5;
  z=z*(.055+.03*sin(T*.3+i))+h*.030*vec2(sin(i*3.+T*.8),cos(i*5.+T*.65));float H=A>1.1?-.015:(p.y>0.?.215:-.255);vec2 q=p+z;if(q.y<H)q+=vec2(.004*sin(q.y*210.+T*1.6+q.x*30.),0.)+w.xy*.014;float L=pic(q).b;vec3 e=mix(vec3(.004,.007,.012),vec3(.20,.32,.38),smoothstep(0.,.55,L));e=mix(e,vec3(.90,.94,.92),smoothstep(.52,1.,L));vec3 gl=vec3(0.),fl=vec3(0.);
  for(int u=0;u<5;u++){float f=float(u),r=h1(vec2(f,3.)),sd=mod(f,2.)<.5?1.:-1.,tt=T*(.16+.06*r)+f*2.;vec2 b1=(sd>0.?loopB():loopA())+vec2(.13*sin(tt),.06*sin(tt*1.3+f)-.01)*(A>1.1?1.:.62),mm=M.xy+p-s;b1=mix(b1,mm+.05*vec2(cos(tt*3.+f*2.),sin(tt*3.+f*2.)),M.z*.85*exp(-dot(b1-mm,b1-mm)*9.));float S=(.0105+.004*r)*(A>1.1?1.:.75);vec2 v=q-b1;fl+=flame(v,S,-.5*cos(tt),f);float l=length(v),x=exp(-l*17.);gl+=vec3(.18,.56,.86)*(x*.50+x*x*x*.45);}
  e=e*(1.+.35*t)+gl*(.18+1.4*L)+fl;e*=.80+.5*(z.x*8.+.3)*.5;float cr=1.-smoothstep(.0006,.0019,ed);e+=cr*(vec3(.34,.42,.46)*(.45+.6*h)+gl);e*=.45+.55*smoothstep(.0,.10,-li);c=mix(c,e,op);}
 return c+vec3(.10,.15,.18)*rings(s)*.55;}` },
);
})();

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
(window.UO_blooms ||= []).push({ id: 'lily', name: 'Spider lily', size: 10, kinds: 3, layers: [{ sway: .06, open: [.93, 1.04], twist: -.12 }, { sway: -.03, open: [.93, 1.08], twist: .08, lean: .12 }, { sway: .04, open: [.84, 1.12], twist: -.14, lean: .25 }, { sway: .07, open: [.92, 1.05], twist: .18, lean: .35 }],
  draw(x, layer, kind) { const K = C[kind]; seed = 77 + layer * 31;
    if (layer === 0) { const g = x.createRadialGradient(0, 0, 2, 0, 0, 7); g.addColorStop(0, 'rgba(6,0,4,.85)'); g.addColorStop(.8, 'rgba(6,0,4,.5)'); g.addColorStop(1, 'rgba(6,0,4,0)'); x.fillStyle = g; x.beginPath(); x.arc(0, 0, 7, 0, 7); x.fill(); for (let i = 0; i < 12; i++) hair(x, K, (i + .5) * TAU / 12 + rnd(-.08, .08), rnd(9.0, 9.6), i % 2 ? .85 : -.85, .24); }
    if (layer === 1) for (const s of [1, -1]) for (let i = 0; i < 6; i++) ribbon(x, K, i * TAU / 6 + s * .20 + rnd(-.05, .05), rnd(8.2, 8.9), 1.05, s, 3.0);
    if (layer === 2) for (let i = 0; i < 6; i++) ribbon(x, K, (i + .5) * TAU / 6 + rnd(-.08, .08), rnd(6.2, 6.8), .95, i % 2 ? 1 : -1, 2.8);
    if (layer === 3) { for (let i = 0; i < 6; i++) hair(x, K, i * TAU / 6 + .25 + rnd(-.1, .1), rnd(8.8, 9.3), i % 2 ? 1.0 : -1.0, .24); const g = x.createRadialGradient(0, 0, 0, 0, 0, 1.1); g.addColorStop(0, kind === 2 ? '#f6e6a0' : '#b7c24a'); g.addColorStop(.6, K.p[1]); g.addColorStop(1, K.p[0]); x.fillStyle = g; x.beginPath(); x.arc(0, 0, .8, 0, 7); x.fill(); }
  } });
})();
