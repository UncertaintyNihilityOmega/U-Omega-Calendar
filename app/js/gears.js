// The turning weeks of a gear theme, drawn on the graphics card under the calendar. UO.train (engine.js) says how the wheels mesh;
// here one number, the angle of week 2, moves them all. A held week pushes the whole train, and it runs down slowly like a heavy machine.
(function (G) {
  'use strict';
  const VS = `attribute vec2 k;attribute vec2 c;attribute vec4 g;attribute vec2 m;uniform vec4 F;uniform vec4 A;uniform vec4 E;uniform float S;varying vec2 p;varying vec4 a;varying vec2 b;
void main(){float o=g.y+1.9*g.y/g.x+(S>.5?2.6:.25);p=k*o;a=g;b=m;
 vec2 q=((c+p)*F.x+F.yz-A.zw)*F.w;                       // calendar millimetres -> pixels around the point the flight turns about
 vec3 v=vec3(A.x+q.x*E.x,A.y+q.y,q.x*E.y);float w=1.-v.z/1500.;                      // the same turn and depth as #view and #stage in app.css
 gl_Position=vec4((v.x-E.z)/E.z,(E.w-v.y)/E.w,0.,w);}`;
  const FS = `#extension GL_OES_standard_derivatives : enable
precision highp float;varying vec2 p;varying vec4 a;varying vec2 b;uniform float S;
const float PI=3.14159265;
float inv(float c){float s=sqrt(max(0.,1.-c*c));return s/c-atan(s,c);}
float h(vec2 q){q=fract(q*vec2(123.34,456.21));q+=dot(q,q+45.32);return fract(q.x*q.y);}
float ns(vec2 q){vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
void main(){
 float z=a.x,rp=a.y,r=length(p),ro=rp+1.9*rp/z,ri=rp-2.4*rp/z;
 if(S>.5){float s=1.-smoothstep(ri-.6,ro+1.5,length(p-vec2(.45,.8)));gl_FragColor=vec4(0.,0.,0.,s*.62*b.x);return;}
 float w0=atan(p.y,p.x),th=w0-a.z,P=2.*PI/z,am=abs(mod(th+P*.5,P)-P*.5),half_=PI/(2.*z)+.0149044-inv(min(1.,rp*.9396926/max(r,.01)))-.03/max(r,.01);
 float d=max(ri-r,min((half_-am)*r,ro-r));               // depth inside the metal: involute teeth, as in engine.js
 float k=rp/6.41,n=z>24.5?5.:z<20.?3.:4.,s=PI/n,ha=abs(mod(th,2.*s)-s),hole;
 if(n>4.5)hole=min(min(r-1.75*k,4.15*k-r),r*sin(s-ha)-.42*k);                         // five spokes
 else if(n<3.5)hole=1.02*k-length(vec2(r*cos(ha)-2.95*k,r*sin(ha)));                 // three holes
 else hole=1.24*k-length(vec2(r*cos(ha)-2.75*k,r*sin(ha)));                          // four round holes, like the wheels on the hair band
 d=min(d,-hole);
 float px=max(length(dFdx(p)),length(dFdy(p))),cov=smoothstep(-.55*px,.55*px,d);if(cov<=0.)discard;
 vec2 g=vec2(dFdx(d),dFdy(d));g/=length(g)+1e-5;float bev=1.-smoothstep(0.,max(.3,px*1.2),d),lit=dot(-g,normalize(vec2(-.55,.8)))*bev;
 vec3 dark=vec3(.16,.095,.045),base=a.w<.5?vec3(.80,.55,.26):a.w<1.5?vec3(1.,.80,.44):vec3(.95,.52,.32);
 float turn=ns(vec2(r*17.,floor(z)))*.5+ns(vec2(r*41.,3.))*.5,old=ns(vec2(cos(th),sin(th))*r*.9+z)*.6+ns(vec2(cos(th),sin(th))*r*2.6)*.4;
 float sheen=pow(.5+.5*cos(2.*(w0-2.45)),4.);            // the light stays where it is while the wheel turns under it
 vec3 c=base*(.50+.55*sheen+.16*(turn-.5)+.18*(old-.5));
 c+=vec3(1.,.86,.6)*(max(lit,0.)*.42)-c*max(-lit,0.)*(.62-.3*smoothstep(.08,.22,px));
 c=mix(c,vec3(.20,.33,.27)*(.5+.6*sheen),smoothstep(.58,.82,old)*.42*(1.-smoothstep(0.,1.1,d)));   // a little verdigris in the corners
 float hub=smoothstep(1.62*k,1.5*k,r);c*=1.-.35*smoothstep(.16,.0,abs(r-1.55*k));
 if(hub>0.){vec2 t=vec2(cos(th),sin(th))*r;c=mix(c,base*(.62+.5*sheen),hub*.7);c*=1.-.6*hub*smoothstep(.17,.1,min(abs(t.x),abs(t.y)));}
 c=mix(c,c*vec3(1.35,1.18,.85)+vec3(.16,.08,.01),b.y);
 c=mix(mix(dark*.5,c,smoothstep(.10,.26,px)*.75),c,smoothstep(0.,.10,d));
 gl_FragColor=vec4(c*cov*b.x,cov*b.x);}`;
  const N = 10, KS = [-1, -1, 1, -1, 1, 1, -1, -1, 1, 1, -1, 1], TAU = 2 * Math.PI;

  G.UO_gears = function (canvas, o = {}) {
    const gl = canvas.getContext('webgl', { antialias: false, alpha: true, premultipliedAlpha: true }); if (!gl || !gl.getExtension('OES_standard_derivatives')) return null; // then the calendar draws still gears
    let prog, at, list = [], data = new Float32Array(0), angle = o.angle || 0, speed = 0, last = 0, view = [1, 0, 0], pose = { x: 0, y: 0, k: 1, px: 0, py: 0, turn: 0 }, focus = -1, dim = 1, W = 1, H = 1;
    function setup() {
      const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); return x; }; gl.getExtension('OES_standard_derivatives');
      prog = gl.createProgram(); gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS)); const fs = sh(gl.FRAGMENT_SHADER, FS); gl.attachShader(prog, fs); ['k', 'c', 'g', 'm'].forEach((n, i) => gl.bindAttribLocation(prog, i, n)); gl.linkProgram(prog);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(fs) || gl.getProgramInfoLog(prog));
      at = {}; for (const n of ['F', 'A', 'E', 'S']) at[n] = gl.getUniformLocation(prog, n); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      [[2, 0], [2, 2], [4, 4], [2, 8]].forEach(([n, off], i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, N * 4, off * 4); }); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    }
    setup(); canvas.addEventListener('webglcontextlost', e => e.preventDefault()); canvas.addEventListener('webglcontextrestored', () => { setup(); X.paint(); });
    const X = {
      dirty: true, held: -1,
      /** gears from UO.render, and where the calendar's millimetres lie on the screen: scale, x, y */
      set(gears, scale, x, y) { list = gears || []; view = [scale, x, y]; if (data.length !== list.length * 6 * N) data = new Float32Array(list.length * 6 * N); X.dirty = true; },
      resize(w, h, k) { W = w; H = h; canvas.width = Math.round(w * k); canvas.height = Math.round(h * k); X.dirty = true; },
      camera(p) { pose = p; X.dirty = true; },
      fade(week, d) { focus = week; dim = d; X.dirty = true; },
      get speed() { return speed; }, get angle() { return angle; },
      get active() { return X.held >= 0 || speed > .13; },
      /** moves the machine on; idle: does it turn by itself? */
      step(t, idle) {
        const dt = Math.min(.1, Math.max(0, t - last)); last = t; const want = X.held >= 0 ? 2.7 : idle ? .075 : 0; if (!dt) return;
        speed += (want - speed) * (1 - Math.exp(-dt / (X.held >= 0 ? .95 : 1.5))); if (!want && speed < .004) speed = 0; if (speed) { angle += speed * dt; X.dirty = true; }
      },
      paint() {
        X.dirty = false; let i = 0;
        for (const g of list) { const a = (g.a + angle * g.w) % TAU, l = g.week === focus || focus < 0 ? 1 : dim; for (let v = 0; v < 12; v += 2) { data[i++] = KS[v]; data[i++] = KS[v + 1]; data[i++] = g.x; data[i++] = g.y; data[i++] = g.z; data[i++] = g.r; data[i++] = a; data[i++] = g.metal; data[i++] = l; data[i++] = g.lit ? 1 : 0; } }
        gl.viewport(0, 0, canvas.width, canvas.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); if (!list.length) return;
        gl.useProgram(prog); gl.bufferData(gl.ARRAY_BUFFER, data, gl.DYNAMIC_DRAW); const r = pose.turn * Math.PI / 180;
        gl.uniform4f(at.F, ...view, pose.k); gl.uniform4f(at.A, pose.x, pose.y, pose.px, pose.py); gl.uniform4f(at.E, Math.cos(r), Math.sin(r), W / 2, H / 2);
        for (const s of [1, 0]) { gl.uniform1f(at.S, s); gl.drawArrays(gl.TRIANGLES, 0, list.length * 6); } // all shadows first, then all wheels
      },
      /** one still picture of the wheels, for the lock screen */
      still(R, scale, x, y, w, h) { X.resize(w, h, 1); X.set(R.gears, scale, x - R.view[0] * scale, y - R.view[1] * scale); X.camera({ x: 0, y: 0, k: 1, px: 0, py: 0, turn: 0 }); X.paint(); const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(canvas, 0, 0, w, h); X.lose(); return c; },
      lose() { gl.getExtension('WEBGL_lose_context')?.loseContext(); },
    };
    return X;
  };
})(window);
