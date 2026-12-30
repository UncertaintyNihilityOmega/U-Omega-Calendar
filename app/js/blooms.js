// The flowers and crystals of a theme whose weeks are living things, drawn on the graphics card under the calendar.
// Every bloom (UO_blooms) paints its layers once, with ordinary canvas commands, into one big picture; here they are only moved:
// each layer sways, opens and turns by itself, leans to the hand, and a held week sends a wave through all the others.
//
// A bloom: { id, name, size, kinds, kind(g), tint(g), turns, layers: [{ sway, open: [shut, wide], twist, spin, lean, gleam, tint }], draw(x, layer, kind) }
//   size    half the width of the picture in millimetres. Weeks stand 12.8 apart, the ring of days has radius 4.94, the rays go out to about 9.
//   draw    gets a canvas context with 0 0 in the middle, 1 unit = 1 millimetre, y down. Bottom layer first. Everything must stay inside size.
//   A week with step: true belongs to the descriptions: it shows its number of days and does not open for the hand.
//   gleam   a layer that is not seen but shines: red and green say where a facet leans (128 = flat, more red = right, more green = down), blue how strongly it shines.
(function (G) {
  'use strict';
  const VS = `attribute vec2 p;attribute vec2 u;attribute vec4 m;attribute vec3 t;attribute vec2 l;uniform vec4 F;uniform vec4 A;uniform vec4 E;varying vec2 U;varying vec4 a;varying vec3 b;varying vec2 L;
void main(){U=u;a=m;b=t;L=l;vec2 q=(p*F.x+F.yz-A.zw)*F.w;                                // calendar millimetres -> pixels around the point the flight turns about
 vec3 v=vec3(A.x+q.x*E.x,A.y+q.y,q.x*E.y);float w=1.-v.z/1500.;                      // the same turn and depth as #view and #stage in app.css
 gl_Position=vec4((v.x-E.z)/E.z,(E.w-v.y)/E.w,0.,w);}`;
  const FS = `precision mediump float;varying vec2 U;varying vec4 a;varying vec3 b;varying vec2 L;uniform sampler2D K;
void main(){vec4 c=texture2D(K,U,-.7);                                                    // a: light, lit, gleam, angle
 if(a.z>.5){vec2 n=c.a>.01?c.rg/c.a*2.-1.004:vec2(0.);float s=sin(a.w),o=cos(a.w);n=vec2(n.x*o-n.y*s,n.x*s+n.y*o);float g=pow(clamp(dot(n,L)*.5+.5,0.,1.),7.)*c.b;gl_FragColor=vec4(mix(b,vec3(1.),.55)*g*(1.+.5*a.y)*a.x,0.);return;}
 c.rgb*=b;c.rgb=mix(c.rgb,c.rgb*vec3(1.22,1.14,.92)+vec3(.10,.07,.01)*c.a,a.y);gl_FragColor=c*a.x;}`;
  const N = 13, KS = [-1, -1, 1, -1, 1, 1, -1, -1, 1, 1, -1, 1], WHITE = [1, 1, 1], phase = i => (i * 2.39996) % 6.28318;

  /** paints every layer of every kind; the pictures lie in a grid */
  function atlas(B) {
    const kinds = B.kinds || 3, n = kinds * B.layers.length, cell = n > 16 ? 256 : 512, pow = v => 2 ** Math.ceil(Math.log2(v)), cols = Math.min(n, pow(Math.sqrt(n))), c = document.createElement('canvas'), x = c.getContext('2d'); c.width = pow(cols) * cell; c.height = pow(Math.ceil(n / cols)) * cell;
    const at = (layer, kind) => { const i = kind * B.layers.length + layer; return [i % cols * cell, (i / cols | 0) * cell]; };
    for (let k = 0; k < kinds; k++) B.layers.forEach((_, l) => { const [X, Y] = at(l, k); x.save(); x.beginPath(); x.rect(X + 2, Y + 2, cell - 4, cell - 4); x.clip(); x.translate(X + cell / 2, Y + cell / 2); x.scale(cell / 2 / B.size, cell / 2 / B.size); x.lineCap = x.lineJoin = 'round'; B.draw(x, l, k); x.restore(); });
    return { canvas: c, cell, at: (l, k) => { const [X, Y] = at(l, k); return [X / c.width, Y / c.height, cell / c.width, cell / c.height]; } };
  }

  G.UO_bloom = function (canvas) {
    const gl = canvas.getContext('webgl', { antialias: true, alpha: true, premultipliedAlpha: true }); if (!gl) return null; // then the calendar shows plain discs
    let prog, at, tex, B = null, map = null, list = [], data = new Float32Array(0), open = [], last = 0, time = 0, view = [1, 0, 0], pose = { x: 0, y: 0, k: 1, px: 0, py: 0, turn: 0 }, focus = -1, dim = 1, W = 1, H = 1, hand = null, near = 0, held = 0, busy = false;
    function setup() {
      const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); return x; }; prog = gl.createProgram(); const fs = sh(gl.FRAGMENT_SHADER, FS); gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, fs); ['p', 'u', 'm', 't', 'l'].forEach((n, i) => gl.bindAttribLocation(prog, i, n)); gl.linkProgram(prog);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(fs) || gl.getProgramInfoLog(prog));
      at = {}; for (const n of ['F', 'A', 'E', 'K']) at[n] = gl.getUniformLocation(prog, n); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      [[2, 0], [2, 2], [4, 4], [3, 8], [2, 11]].forEach(([n, off], i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, N * 4, off * 4); }); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]].forEach(([a, b]) => gl.texParameteri(gl.TEXTURE_2D, a, b));
      if (map) load();
    }
    const load = () => { gl.bindTexture(gl.TEXTURE_2D, tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, map.canvas); gl.generateMipmap(gl.TEXTURE_2D); };
    setup(); canvas.addEventListener('webglcontextlost', e => e.preventDefault()); canvas.addEventListener('webglcontextrestored', () => { setup(); X.paint(); });
    const X = {
      dirty: true, held: -1,
      get bloom() { return B; },
      /** which flower or crystal to draw */
      use(b) { if (b === B) return; B = b; if (b) { map = atlas(b); load(); } X.dirty = true; },
      /** weeks from UO.render, and where the calendar's millimetres lie on the screen: scale, x, y */
      set(weeks, scale, x, y) { if ((weeks || []).length !== list.length) open = (weeks || []).map(g => g.done * .35); list = weeks || []; view = [scale, x, y]; X.dirty = true; },
      resize(w, h, k) { W = w; H = h; canvas.width = Math.round(w * k); canvas.height = Math.round(h * k); X.dirty = true; },
      camera(p) { pose = p; X.dirty = true; },
      fade(week, d) { focus = week; dim = d; X.dirty = true; },
      /** the pointer, in pixels of the screen; nothing = it left */
      hand(x, y) { if (x === undefined) { near = 0; busy = true; return; } hand = [((x - pose.x) / pose.k + pose.px - view[1]) / view[0], ((y - pose.y) / pose.k + pose.py - view[2]) / view[0]]; near = 1; busy = true; },
      get active() { return X.held >= 0 || busy; }, get open() { return open; },
      /** moves everything on; idle: does it sway by itself? */
      step(t, idle) {
        const dt = Math.min(.1, Math.max(0, t - last)); last = t; if (!dt || !B || !list.length) return; held = X.held >= 0 ? held + dt : 0; const h = list.find(g => g.week === X.held); let far = 0;
        list.forEach((g, i) => {
          let to = g.done * .35; if (g.step) { open[i] = to; return; } if (near && hand) to += .5 * Math.exp(-((g.x - hand[0]) ** 2 + (g.y - hand[1]) ** 2) / 160);
          if (h) { const d = Math.hypot(g.x - h.x, g.y - h.y); to = g === h ? 1.15 : to + .75 * Math.exp(-(((d - (held * 62) % 190) / 11) ** 2)); } // a held week opens wide and sends rings through the others
          const q = to - (open[i] || 0); open[i] = (open[i] || 0) + q * (1 - Math.exp(-dt / (g === h ? .5 : q > 0 ? .28 : .9))); far = Math.max(far, Math.abs(q));
        });
        busy = far > .004; if (idle) time += dt; if (idle || busy) X.dirty = true;
      },
      paint() {
        X.dirty = false; gl.viewport(0, 0, canvas.width, canvas.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); if (!B || !list.length) return;
        const n = list.length * B.layers.length * 6 * N; if (data.length !== n) data = new Float32Array(n); let i = 0;
        B.layers.forEach((Y, l) => list.forEach((g, j) => { // the bottom layer of all weeks first, so no flower lies wholly over its neighbour
          const o = open[j] || 0, f = g.step ? 0 : phase(g.week), kind = B.kind ? B.kind(g) : g.first ? 2 : g.month % 2, [ux, uy, uw, uh] = map.at(l, kind), s = B.size * (Y.open ? Y.open[0] + (Y.open[1] - Y.open[0]) * o : 1) * (g.first && B.first || 1), dx = hand ? hand[0] - g.x : 0, dy = hand ? hand[1] - g.y : 0, dd = Math.hypot(dx, dy) || 1, pull = hand && near ? Math.exp(-dd * dd / 500) : 0;
          const an = (B.turns === false ? 0 : f) + (Y.sway || 0) * Math.sin(time * .55 + f * 3) + (Y.twist || 0) * o + (Y.spin || 0) * time, c = Math.cos(an) * s, d = Math.sin(an) * s, lean = (Y.lean || 0) * pull, gx = g.x + dx / dd * lean, gy = g.y + dy / dd * lean, tint = Y.tint === false || !B.tint ? WHITE : B.tint(g), li = g.week === focus || focus < 0 ? 1 : g.step ? Math.max(0, (dim - .3) / .7) : dim;
          const la = time * .35 + f * .5, lx = Math.cos(la) * (1 - pull) + dx / dd * pull, ly = Math.sin(la) * (1 - pull) + dy / dd * pull;
          for (let v = 0; v < 12; v += 2) { const kx = KS[v], ky = KS[v + 1]; data[i++] = gx + kx * c - ky * d; data[i++] = gy + kx * d + ky * c; data[i++] = ux + (kx + 1) / 2 * uw; data[i++] = uy + (ky + 1) / 2 * uh; data[i++] = li; data[i++] = g.lit ? 1 : 0; data[i++] = Y.gleam ? 1 : 0; data[i++] = an; data[i++] = tint[0]; data[i++] = tint[1]; data[i++] = tint[2]; data[i++] = lx; data[i++] = ly; }
        }));
        gl.useProgram(prog); gl.bindTexture(gl.TEXTURE_2D, tex); gl.uniform1i(at.K, 0); gl.bufferData(gl.ARRAY_BUFFER, data, gl.DYNAMIC_DRAW); const r = pose.turn * Math.PI / 180;
        gl.uniform4f(at.F, ...view, pose.k); gl.uniform4f(at.A, pose.x, pose.y, pose.px, pose.py); gl.uniform4f(at.E, Math.cos(r), Math.sin(r), W / 2, H / 2); gl.drawArrays(gl.TRIANGLES, 0, i / N);
      },
      /** one still picture of all weeks, for the lock screen */
      still(R, scale, x, y, w, h, id) { X.use(UO_blooms.find(b => b.id === id)); X.resize(w, h, 1); X.set(R.blooms, scale, x - R.view[0] * scale, y - R.view[1] * scale); X.camera({ x: 0, y: 0, k: 1, px: 0, py: 0, turn: 0 }); X.paint(); const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(canvas, 0, 0, w, h); X.lose(); return c; },
      lose() { gl.getExtension('WEBGL_lose_context')?.loseContext(); },
    };
    return X;
  };
  G.UO_blooms = G.UO_blooms || [];
})(window);
