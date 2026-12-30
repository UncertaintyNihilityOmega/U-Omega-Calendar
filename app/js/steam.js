// The machine behind the Steampunk background (the background itself is in steam-backs.js; the list can hold more).
// It is painted once into a picture (paint) and then brought to life every frame (live). A small grid of numbers remembers the hand:
// heat that fades fast, a trace that fades slowly, the wind of the movement, and water waves.
(function (G) {
  'use strict';
  const HEAD = `#extension GL_OES_standard_derivatives : enable
precision highp float;
uniform vec2 R;uniform float T;uniform sampler2D K;uniform sampler2D KL;uniform sampler2D HG;uniform sampler2D HN;uniform vec3 C;uniform float Q;uniform vec4 M;uniform vec4 W[4];uniform vec4 B;uniform float A;uniform float Y;uniform vec2 D;
#define PI 3.14159265
float px;
float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
vec2 h2(vec2 p){return vec2(h1(p),h1(p+17.17));}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*ns(p);p=mat2(1.6,1.2,-1.2,1.6)*p+3.1;a*=.5;}return s;}
float fb2(vec2 p){return ns(p)*.65+ns(mat2(1.6,1.2,-1.2,1.6)*p+3.1)*.35;}
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
float seg(vec2 p,vec2 a,vec2 b){vec2 q=p-a,d=b-a;return length(q-d*clamp(dot(q,d)/dot(d,d),0.,1.));}
float line(float d,float w){return 1.-smoothstep(w,w+px*1.5,abs(d));}
float cog(vec2 p,float r,float z,float a){float l=length(p),w=2.*PI/z,m=r/z,t=abs(mod(atan(p.y,p.x)-a+w*.5,w)-w*.5);return max(r-2.4*m-l,min(w*.24*r-(l-r)*.36-t*l,r+1.9*m-l));}
vec2 knob(vec2 d,float r){float l=length(d);return vec2(1.-smoothstep(r-px,r+px,l),.45+.75*dot(d/r,vec2(-.55,.8)));}   // a rivet: where it is, and its light
vec4 pic(vec2 p){vec2 t=(p-B.xy)/B.zw;return texture2D(K,1.-abs(1.-mod(t,2.)));}
vec3 hot(float h){return vec3(1.35*h,1.05*h*h,.75*h*h*h*h);}
`, NS = HEAD.match(/float ns\(vec2 p\)\{.*\}\n/)[0], // the same noise, looked up in a small picture instead of computed: the graphics driver prepares such a shader several times faster
    LOOK = 'uniform sampler2D NZ;float ns(vec2 p){vec2 i=floor(p),f=p-i;f=f*f*(3.-2.*f);vec4 h=texture2DLodEXT(NZ,(i+.5)/256.,0.);return mix(mix(h.x,h.y,f.x),mix(h.z,h.w,f.x),f.y);}\n',
    NOISE = `precision highp float;float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float w(vec2 i){return h1(mod(i+128.,256.)-128.);}void main(){vec2 i=floor(gl_FragCoord.xy);gl_FragColor=vec4(w(i),w(i+vec2(1,0)),w(i+vec2(0,1)),w(i+1.));}`, HAND = `
vec4 hand(vec2 s){vec4 g=texture2D(HG,s/vec2(A,1.)+.5);return vec4(g.xy,(g.zw-.502)*2.);}    // heat, trace, wind
vec3 wave(vec2 s){return (texture2D(HN,s/vec2(A,1.)+.5).xyz-.502)*2.;}                       // slope and height of the water
vec2 toS(vec2 p){return (p-vec2(Q,0.)-C.xy)*C.z+C.xy;}
float rings(vec2 s){float r=0.;for(int i=0;i<4;i++){float a=W[i].z,l=length(s-W[i].xy);r+=exp(-pow((l-.02-a*.24)*16.,2.))*smoothstep(0.,.12,a)*(1.-smoothstep(.7,2.6,a))*W[i].w;}return r;}
`, PAINT = `
void main(){vec2 p=B.xy+gl_FragCoord.xy/R*B.zw;px=B.w/R.y;gl_FragColor=clamp(paint(p),0.,1.);}`, LIVE = `
void main(){vec2 s=(gl_FragCoord.xy-.5*R)/R.y,p=(s-C.xy)/C.z+C.xy+vec2(Q,0.);px=1./R.y;vec3 c=max(live(p,s),0.);
 c*=1.-.42*dot(s*vec2(min(1.,1./A),1.05),s*vec2(min(1.,1./A),1.05));c+=(h1(gl_FragCoord.xy*.37+fract(T))-.5)/200.;gl_FragColor=vec4(c,1.);}`;
  const VS = 'attribute vec2 a;void main(){gl_Position=vec4(a,0,1);}', clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  function create(canvas, o = {}) {
    const gl = canvas.getContext('webgl', { antialias: false, alpha: false }); if (!gl || !gl.getExtension('OES_standard_derivatives')) return null;
    const box = () => [canvas.width, canvas.height]; let cur = null, wanted = -1, tick = 0, w = 1, h = 1, gw = 0, gh = 0, heat, trace, wx, wy, z, v, tg, tn, tz = null, lod, bg, bn, energy = 0, left = 0;
    let cam = [0, 0, 1], pan = 0, last = 0, goal = null, prev = null, power = 0, want = 0, idle = 0, down = 0, stir = 0, dial = null; const soft = [0, 0], rings = Array.from({ length: 4 }, () => [0, 0, 9, 0]); let at = 0;
    const spot = (x, y) => [(x - w / 2) / h, (h / 2 - y) / h];
    const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); return x; }, par = gl.getExtension('KHR_parallel_shader_compile');
    const prog = f => { const p = gl.createProgram(), fs = sh(gl.FRAGMENT_SHADER, f); gl.attachShader(p, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(p, fs); gl.bindAttribLocation(p, 0, 'a'); gl.linkProgram(p); p.fs = fs; return p; };
    const good = p => { if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(p.fs) || gl.getProgramInfoLog(p)); p.u = {}; for (let i = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) - 1; i >= 0; i--) { const n = gl.getActiveUniform(p, i).name.replace('[0]', ''); p.u[n] = gl.getUniformLocation(p, n); } };
    const texture = () => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]].forEach(([a, b]) => gl.texParameteri(gl.TEXTURE_2D, a, b)); return t; };
    function setup() { lod = gl.getExtension('EXT_shader_texture_lod'); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); tg = texture(); tn = texture(); gl.getExtension('OES_standard_derivatives');
      if (lod) { const n = prog(NOISE), f = gl.createFramebuffer(); tz = texture(); for (const [k, q] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.REPEAT], [gl.TEXTURE_WRAP_T, gl.REPEAT]]) gl.texParameteri(gl.TEXTURE_2D, k, q); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 256, 256, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tz, 0); gl.viewport(0, 0, 256, 256); gl.useProgram(n); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.deleteFramebuffer(f); gl.deleteProgram(n); } }
    const head = () => lod ? '#extension GL_EXT_shader_texture_lod : enable\n' + HEAD.replace(NS, LOOK) : HEAD;
    setup(); canvas.addEventListener('webglcontextlost', e => e.preventDefault()); canvas.addEventListener('webglcontextrestored', () => { setup(); const n = wanted; cur = null; wanted = -1; leaf.clear(); made.clear(); X.set(n); });

    const leaf = new Map(); // finished pictures a background brings along (back.image), as KL
    async function image(src) { if (!src || leaf.has(src)) return; const i = new Image(); i.src = src; await i.decode(); const t = texture(); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, i); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.generateMipmap(gl.TEXTURE_2D); leaf.set(src, t); }
    const made = new Map(); // the graphics driver needs seconds to translate a new background, but only once: what is made stays
    function programs(back) {
      let m = made.get(back.id); if (m) return m; m = { paint: prog(head() + (back.paint || 'vec4 paint(vec2 p){return vec4(0.);}') + PAINT), live: prog(HEAD + HAND + back.live + LIVE) }; const both = [m.paint, m.live]; made.set(back.id, m);
      m.ready = (async () => { if (par && !o.now) { const t0 = Date.now(); while (Date.now() - t0 < 25000 && !both.every(p => gl.getProgramParameter(p, par.COMPLETION_STATUS_KHR))) await new Promise(r => setTimeout(r, 30)); } both.forEach(good); await image(back.image); })(); m.ready.catch(() => { made.delete(back.id); if (cur?.back !== back) wanted = -1; }); return m;
    }
    function common(p, size, B) { const u = p.u; gl.useProgram(p); gl.uniform2f(u.R || null, ...size); gl.uniform4f(u.B || null, ...B); gl.uniform1f(u.A || null, w / h); }
    const noise = p => { if (!lod) return; gl.activeTexture(gl.TEXTURE5); gl.bindTexture(gl.TEXTURE_2D, tz); gl.uniform1i(p.u.NZ || null, 5); gl.activeTexture(gl.TEXTURE0); };
    function paint() { // the still picture, wide enough for the turn of the calendar
      const a = w / h, m = .16, B = [-a / 2 - m, -.5 - m, a * 1.48 + 2 * m, 1 + 2 * m], max = Math.min(4096, gl.getParameter(gl.MAX_TEXTURE_SIZE)), H = Math.min(canvas.height * B[3], max * B[3] / B[2]) | 0, W = H * B[2] / B[3] | 0; if (cur.tex) gl.deleteTexture(cur.tex);
      cur.tex = texture(); cur.B = B; gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, W, H, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); const fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, cur.tex, 0);
      gl.viewport(0, 0, W, H); common(cur.paint, [W, H], B); noise(cur.paint); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.deleteFramebuffer(fb);
    }
    function grid() {
      const a = w / h; gh = a > 1 ? 90 : 150; gw = Math.max(8, Math.round(gh * a)); const n = gw * gh; [heat, trace, wx, wy, z, v] = Array.from({ length: 6 }, () => new Float32Array(n)); bg = new Uint8Array(n * 4); bn = new Uint8Array(n * 4); bg2 = new Float32Array(n); energy = 0; prev = null; upload();
    }
    let bg2;
    function dab(x, y, r, f) { // calls f(cell, strength) around a point
      const cx = (x / (w / h) + .5) * gw - .5, cy = (y + .5) * gh - .5, q = r * gh, x0 = Math.max(0, Math.ceil(cx - 2.4 * q)), x1 = Math.min(gw - 1, cx + 2.4 * q | 0), y0 = Math.max(0, Math.ceil(cy - 2.4 * q)), y1 = Math.min(gh - 1, cy + 2.4 * q | 0);
      for (let j = y0; j <= y1; j++) for (let i = x0; i <= x1; i++) f(j * gw + i, Math.exp(-((i - cx) ** 2 + (j - cy) ** 2) / (q * q)));
    }
    function remember(dt) { // one step of the grid
      const b = cur?.back || {}, size = b.size || .05;
      if (goal && want) {
        const g = goal, p = prev || g, dx = g[0] - p[0], dy = g[1] - p[1], d = Math.hypot(dx, dy), n = Math.min(24, 1 + Math.ceil(d / (size * .5))), vx = clamp(dx / dt, -3, 3), vy = clamp(dy / dt, -3, 3), moving = Math.min(1, d / dt * 2.2);
        const add = down ? 1 : moving; // resting does nothing, pressing does
        if (add > .02) for (let i = 1; i <= n; i++) { const x = p[0] + dx * i / n, y = p[1] + dy * i / n, k = 1 / Math.sqrt(n); dab(x, y, size, (c, s) => { heat[c] += (1 - heat[c]) * Math.min(1, s * add * dt * 11 * k); trace[c] += (1 - trace[c]) * Math.min(1, s * add * dt * 26 * k); wx[c] += (vx - wx[c]) * s * .22 * k; wy[c] += (vy - wy[c]) * s * .22 * k; }); dab(x, y, .028, (c, s) => { v[c] -= s * (moving * 1.5 + down * .4) * dt * 9 * k; }); }
        energy = 1; stir += d; prev = [...g];
      } else prev = null;
      if (energy <= 0) return; const fh = Math.exp(-dt / (b.heat || 1.9)), ft = Math.exp(-dt / (b.trace || 7)), fw = Math.exp(-dt / .9), rise = (b.rise || 0) * dt * gh, blow = (b.blow ?? .25) * dt * gh; let e = 0; bg2.set(heat);
      for (let j = 0, c = 0; j < gh; j++) for (let i = 0; i < gw; i++, c++) { // the wind carries the heat along
        let x = clamp(i - wx[c] * blow, 0, gw - 1.001), y = clamp(j - wy[c] * blow - rise, 0, gh - 1.001); const xi = x | 0, yi = y | 0, k = yi * gw + xi; x -= xi; y -= yi;
        const f = blow || rise ? (bg2[k] * (1 - x) + bg2[k + 1] * x) * (1 - y) + (bg2[k + gw] * (1 - x) + bg2[k + gw + 1] * x) * y : bg2[c]; heat[c] = f * fh; trace[c] *= ft; wx[c] *= fw; wy[c] *= fw; e = Math.max(e, heat[c], trace[c], Math.abs(z[c]) * 3);
      }
      left = Math.min(.1, left + dt); while (left > 0) { const s = 1 / 90; left -= s; const q = (.36 * s * gh) ** 2; for (let j = 0, c = 0; j < gh; j++) for (let i = 0; i < gw; i++, c++) v[c] += ((i ? z[c - 1] : z[c]) + (i < gw - 1 ? z[c + 1] : z[c]) + (j ? z[c - gw] : z[c]) + (j < gh - 1 ? z[c + gw] : z[c]) - 4 * z[c]) * q / s; for (let c = 0; c < z.length; c++) { v[c] *= .988; z[c] = (z[c] + v[c] * s) * .9985; } }
      energy = e > .006 ? e : 0; if (!energy) for (const a of [heat, trace, wx, wy, z, v]) a.fill(0); upload();
    }
    function upload() {
      const s = q => clamp(q * 127 + 128, 0, 255);
      for (let j = 0, c = 0, k = 0; j < gh; j++) for (let i = 0; i < gw; i++, c++, k += 4) { bg[k] = heat[c] * 255; bg[k + 1] = trace[c] * 255; bg[k + 2] = s(wx[c] * .5); bg[k + 3] = s(wy[c] * .5); bn[k] = s(((i < gw - 1 ? z[c + 1] : z[c]) - (i ? z[c - 1] : z[c])) * 7); bn[k + 1] = s(((j < gh - 1 ? z[c + gw] : z[c]) - (j ? z[c - gw] : z[c])) * 7); bn[k + 2] = s(z[c] * 5); }
      gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); [[tg, bg], [tn, bn]].forEach(([t, d]) => { gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gw, gh, 0, gl.RGBA, gl.UNSIGNED_BYTE, d); });
    }

    const X = {
      get n() { return wanted; },
      get shown() { return cur?.back.id; }, // the background on the screen now
      /** gets background n ready without showing it, so that changing to it is quick */
      warm(n) { const b = UO_backs[n]; return b ? programs(b).ready : Promise.resolve(); },
      /** prepares background n while the old one keeps moving, then changes over */
      async set(n) {
        n = clamp(n | 0, 0, UO_backs.length - 1); if (n === wanted) return X.ready; wanted = n; const my = ++tick, back = UO_backs[n];
        return X.ready = (async () => {
          if (cur && !o.now && !made.has(back.id)) { await new Promise(r => setTimeout(r, 140)); if (my !== tick) return; } // someone clicking on quickly needs only the last one
          const m = programs(back); await m.ready; if (my !== tick) return; if (cur) gl.deleteTexture(cur.tex); cur = { back, paint: m.paint, live: m.live }; if (gw) { [heat, trace, wx, wy, z, v].forEach(a => a.fill(0)); energy = 0; upload(); paint(); X.draw(last); }
        })();
      },
      ready: Promise.resolve(),
      resize(W = innerWidth, H = innerHeight, k = Math.min(1, 1200 / Math.max(W, H)) * Math.min(devicePixelRatio || 1, 1.25)) { const q = [Math.round(W * k), Math.round(H * k)]; if (W === w && H === h && gw && canvas.width === q[0] && canvas.height === q[1]) return X.draw(last); w = W; h = H; [canvas.width, canvas.height] = q; grid(); if (cur) paint(); X.draw(last); },
      touch(x, y) { rings[at] = [...spot(x, y), 0, 1]; at = (at + 1) % 4; goal = spot(x, y); if (power < .02) [soft[0], soft[1]] = goal; want = 1; idle = 0; down = 1; stir += .15; if (gw) { dab(...goal, .05, (c, s) => { v[c] -= s * 1.1; heat[c] += (1 - heat[c]) * s * .7; trace[c] += (1 - trace[c]) * s * .8; }); energy = 1; } },
      lift() { down = 0; },
      move(x, y) { goal = spot(x, y); if (power < .02) [soft[0], soft[1]] = goal; want = 1; idle = 0; },
      rest() { want = 0; down = 0; prev = null; },
      camera(x, y, zoom, turn = 0) { cam = [...spot(x, y), zoom]; pan = turn; },
      get active() { return power > .004 || want > 0 || energy > 0 || rings.some(p => p[3] > 0); },
      draw(t) {
        const dt = clamp(t - last, 0, .1); last = t; if (!cur || !gw) return; rings.forEach(p => { p[2] += dt; if (p[2] > 4.6) p[3] = 0; });
        if ((idle += dt) > 1.2 && !down) want = 0; power += (want - power) * (1 - Math.exp(-dt / (want ? .35 : 1.1))); if (goal) { const f = 1 - Math.exp(-dt / .16); soft[0] += (goal[0] - soft[0]) * f; soft[1] += (goal[1] - soft[1]) * f; } if (dt) remember(dt);
        // the hands of the Clock Tower: the real time, or towards the pointer
        const now = new Date(), mi = now.getMinutes() / 60 + now.getSeconds() / 3600, to = [Math.PI / 2 - mi * 2 * Math.PI, Math.PI / 2 - (now.getHours() % 12 + mi) / 12 * 2 * Math.PI], pa = Math.atan2(soft[1], soft[0]); if (!dial) dial = [...to]; if (power > .3) { to[0] = pa; to[1] = pa + 2.1; } to.forEach((g, i) => { let d = (g - dial[i]) % (2 * Math.PI); if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; dial[i] += d * (1 - Math.exp(-dt / (.35 + i * .35))); });
        gl.viewport(0, 0, ...box()); common(cur.live, box(), cur.B); const u = cur.live.u; gl.uniform1f(u.T || null, t % 7200); gl.uniform3f(u.C || null, ...cam); gl.uniform1f(u.Q || null, pan); gl.uniform4f(u.M || null, ...soft, power, down); gl.uniform4fv(u.W || null, rings.flat()); gl.uniform1f(u.Y || null, stir); gl.uniform2f(u.D || null, ...dial);
        [[cur.tex, 'K'], [tg, 'HG'], [tn, 'HN'], [leaf.get(cur.back.image) || cur.tex, 'KL']].forEach(([x, n], i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, x); gl.uniform1i(u[n] || null, i); }); gl.activeTexture(gl.TEXTURE0); gl.drawArrays(gl.TRIANGLES, 0, 3);
      },
      lose() { gl.getExtension('WEBGL_lose_context')?.loseContext(); },
    };
    return X;
  }
  G.UO_steam = create;
  /** A still picture of background n, for the lock screen. */
  G.UO_steam.picture = async (n, w, h) => {
    const c = document.createElement('canvas'), S = create(c, { now: true }), out = document.createElement('canvas'); out.width = w; out.height = h; if (!S) return null;
    await S.set(n); S.resize(w, h, Math.min(1, 2400 / Math.max(w, h))); S.draw(20); S.draw(20); out.getContext('2d').drawImage(c, 0, 0, w, h); S.lose(); return out;
  };
})(window);
