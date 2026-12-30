// The living sky. It takes the finished picture app/sky.webp (painted by tools/make-sky.mjs) and drifts, bends and lights it
// on the graphics card, with twinkling stars on top. The picture is much wider than the screen, so it can turn with the calendar.
(function (G) {
  'use strict';
  const LIVE = `precision highp float;uniform vec2 R;uniform float T;uniform sampler2D K;uniform vec3 C;uniform float Q;uniform vec4 P[4];uniform vec4 V[4];uniform vec4 W[4];
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float stars(vec2 p,float g,float keep,float r){vec2 q=p*g,i=floor(q),f=fract(q);float k=h(i+3.3);if(k>keep)return 0.;vec2 c=vec2(h(i),h(i+17.17))*.7+.15;float z=r*(.4+.9*h(i+9.1)),tw=.62+.38*sin(T*(.5+1.6*h(i+5.))+40.*k*9.);return smoothstep(z,z*.3,length(f-c))*tw;}
void main(){
 vec2 uv=(gl_FragCoord.xy-.5*R)/R.y;uv=(uv-C.xy)/C.z+C.xy;
 float lit=0.;vec2 push=vec2(0.);
 for(int i=0;i<4;i++){vec2 d=uv-P[i].xy;float g=exp(-dot(d,d)*P[i].z)*P[i].w;push+=(V[i].xy+vec2(-d.y,d.x)*V[i].z)*g;lit+=g*.13;   // the pointer stirs the sky slowly
  vec4 q=W[i];vec2 e=uv-q.xy;float l=length(e)+1e-4,a=q.z,ring=exp(-pow((l-.03-a*.085)*9.,2.))*smoothstep(0.,.9,a)*(1.-smoothstep(1.2,4.5,a))*q.w;push+=e/l*ring*.034;lit+=ring*.26;}   // a tap: one soft, slow ring
 vec2 p=uv-push+vec2(Q,0.);
 vec2 flow=vec2(sin(p.y*5.+T*.11)+.6*sin(p.x*7.-T*.07),cos(p.x*4.6-T*.09)+.6*sin(p.y*8.+T*.06))*.0065;
 vec2 drift=vec2(sin(T*.021),cos(T*.017))*.055;
 vec2 t=(p+flow+drift)/vec2(3.297,1.22)+vec2(.303,.5);t=1.-abs(1.-mod(t,2.));
 vec3 c=texture2D(K,t).rgb;vec2 s=p+drift*1.7;
 float st=stars(s+1.7,58.,.10,.15)*.7+stars(s+4.4,27.,.12,.085)+stars(s+6.1,12.,.10,.048)*1.2;
 c+=mix(vec3(.80,.88,1.),vec3(1.,.90,.68),h(floor(s*27.)))*st*.85;
 vec2 e=(gl_FragCoord.xy-.5*R)/R.y;c*=1.-.24*dot(e*vec2(.95,1.2),e*vec2(.95,1.2));c+=c*lit*1.5+vec3(.75,.72,.62)*lit*.10;gl_FragColor=vec4(c,1.);}`;
  const VS = 'attribute vec2 a;void main(){gl_Position=vec4(a,0,1);}';
  function liveSky(canvas, o = {}) {
    const gl = canvas.getContext('webgl', { antialias: false, alpha: false }), dead = { resize() {}, draw() {}, touch() {}, move() {}, rest() {}, camera() {}, active: false, ready: Promise.resolve() };
    if (!gl) { canvas.style.background = 'url(sky.webp) 30% 50%/cover'; return dead; }
    const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); return x; };
    const prog = f => { const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, f)); gl.bindAttribLocation(p, 0, 'a'); gl.linkProgram(p); return p; };
    let live, tex; const rings = Array.from({ length: 4 }, () => [0, 0, 9, 0]), trail = Array.from({ length: 4 }, () => ({ x: 0, y: 0, vx: 0, vy: 0 })); let at = 0, cam = [0, 0, 1], pan = 0, last = 0, goal = null, power = 0, want = 0, idle = 0;
    const spot = (x, y) => [(x - innerWidth / 2) / innerHeight, (innerHeight / 2 - y) / innerHeight];
    function setup() {
      live = prog(LIVE); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]].forEach(([a, b]) => gl.texParameteri(gl.TEXTURE_2D, a, b)); if (pic.naturalWidth) upload();
    }
    const pic = new Image(), upload = () => { let src = pic; const max = gl.getParameter(gl.MAX_TEXTURE_SIZE); if (pic.naturalWidth > max) { src = document.createElement('canvas'); src.width = max; src.height = pic.naturalHeight * max / pic.naturalWidth; src.getContext('2d').drawImage(pic, 0, 0, src.width, src.height); } gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, src); };
    setup(); canvas.addEventListener('webglcontextlost', e => e.preventDefault()); canvas.addEventListener('webglcontextrestored', () => { setup(); S.resize(); });
    const par = gl.getExtension('KHR_parallel_shader_compile'), check = () => [live].forEach(p => { if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(gl.getProgramInfoLog(p)); });
    const S = {
      ready: (async () => { pic.src = 'sky.webp'; await pic.decode(); const t0 = Date.now(); while (par && Date.now() - t0 < 20000 && !gl.getProgramParameter(live, par.COMPLETION_STATUS_KHR)) await new Promise(r => setTimeout(r, 30)); check(); upload(); })(),
      resize() {
        const k = Math.min(1, 1600 / Math.max(innerWidth, innerHeight)) * Math.min(devicePixelRatio || 1, 1.25); canvas.width = innerWidth * k; canvas.height = innerHeight * k;
        S.draw(last);
      },
      touch(x, y) { rings[at] = [...spot(x, y), 0, 1]; at = (at + 1) % 4; },
      move(x, y) { goal = spot(x, y); if (power < .02) trail.forEach(p => { [p.x, p.y] = goal; p.vx = p.vy = 0; }); want = 1; idle = 0; },
      rest() { want = 0; },
      camera(x, y, z, turn = 0) { cam = [...spot(x, y), z]; pan = turn; },
      get active() { return power > .004 || want > 0 || rings.some(p => p[3] > 0); },
      draw(t) {
        const dt = Math.min(.1, Math.max(0, t - last)); last = t; rings.forEach(p => { p[2] += dt; if (p[2] > 4.6) p[3] = 0; });
        // four points follow the pointer, each one lazily after the one before, so every movement starts and ends softly
        if ((idle += dt) > .5) want = 0; power += (want - power) * (1 - Math.exp(-dt / (want ? .45 : 1.2)));
        if (goal) trail.forEach((p, i) => { const g = i ? trail[i - 1] : { x: goal[0], y: goal[1] }, f = 1 - Math.exp(-dt / (.2 + i * .1)), ox = p.x, oy = p.y; p.x += (g.x - p.x) * f; p.y += (g.y - p.y) * f; const s = 1 - Math.exp(-dt / .55), k = dt > 0 ? 1 / dt : 0; p.vx += ((p.x - ox) * k - p.vx) * s; p.vy += ((p.y - oy) * k - p.vy) * s; });
        const soft = p => { const l = Math.hypot(p.vx, p.vy) || 1e-6, m = .062 * (1 - Math.exp(-l * 2.4)) / l; return [p.vx * m, p.vy * m, .26 * (1 - Math.exp(-l * 1.8)), 0]; }; // however fast the hand moves, the sky never moves far
        gl.viewport(0, 0, canvas.width, canvas.height); gl.useProgram(live); const u = n => gl.getUniformLocation(live, n); gl.uniform2f(u('R'), canvas.width, canvas.height); gl.uniform1f(u('T'), t); gl.uniform3f(u('C'), ...cam); gl.uniform1f(u('Q'), pan); gl.uniform4fv(u('P'), trail.flatMap((p, i) => [p.x, p.y, 17 - i * 2.5, power * (1 - i * .18)])); gl.uniform4fv(u('V'), trail.flatMap(soft)); gl.uniform4fv(u('W'), rings.flat()); gl.bindTexture(gl.TEXTURE_2D, tex); gl.uniform1i(u('K'), 0); gl.drawArrays(gl.TRIANGLES, 0, 3);
      },
    };
    return S;
  }
  G.UO_liveSky = liveSky;
})(window);
