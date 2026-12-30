// Paints the starry night. Slow, so it only runs in the tools: tools/make-sky.mjs saves the picture the app uses.
// light < 0 leaves out the twinkling and the dark edges, which the app adds itself.
(function (G) {
  'use strict';
  const FS = `precision highp float;uniform vec2 R;uniform float T;uniform float S;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
vec2 h2(vec2 p){return vec2(h(p),h(p+17.17));}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<6;i++){s+=a*n(p);p=mat2(.8,-.6,.6,.8)*p*2.03+7.1;a*=.5;}return s;}
float dust(vec2 p,float g,float keep,float r){vec2 q=p*g,i=floor(q),f=fract(q);vec2 c=h2(i)*.7+.15;float k=h(i+3.3);if(k>keep)return 0.;float z=r*(.35+.9*h(i+9.1));return smoothstep(z,z*.35,length(f-c));}
void main(){
 vec2 uv=(gl_FragCoord.xy-.5*R)/R.y*1.55;if(S<0.)uv.x+=.197*R.x/R.y*1.55;float t=T*.012;
 vec2 p=uv+vec2(t*.7,-t*.25);
 vec2 w=vec2(fbm(p*1.3+t*.6),fbm(p*1.3+5.2-t*.5));
 vec2 q=p+1.15*(w-.5);
 float c=fbm(q*1.5+2.);
 float str=fbm(vec2(q.x*1.6-q.y*.9,q.y*6.5+q.x*2.2)+w*2.2);       // long brush strokes
 float fine=fbm(q*vec2(5.,13.)+w*4.);
 float v=smoothstep(.30,.74,c*.72+str*.34);
 vec3 col=mix(vec3(.018,.042,.125),vec3(.036,.092,.270),smoothstep(.0,.45,v));
 col=mix(col,vec3(.095,.205,.50),smoothstep(.36,.78,v));
 col=mix(col,vec3(.27,.42,.70),smoothstep(.74,1.05,v+.22*(str-.5))*.75);
 col*=.66+.70*fine;col+=vec3(.05,.10,.21)*smoothstep(.52,.74,str)*smoothstep(.35,.6,c);
 float veil=smoothstep(.57,.72,fbm(q*vec2(1.1,2.6)+11.3));col+=vec3(.10,.16,.27)*veil*(.4+.8*str);
 col*=1.-.42*smoothstep(.54,.76,fbm(p*1.1+31.));                    // dark voids
 float rid=1.-abs(2.*fbm(q*1.35+20.)-1.);float vein=smoothstep(.86,.985,rid)*smoothstep(.42,.62,fbm(p*2.1+40.));
 vec3 gold=vec3(.95,.70,.30);
 float g=0.;g+=dust(p,150.,.06+.62*vein,.42)*.85;g+=dust(p+3.,85.,.03+.36*vein,.40);g+=dust(p+8.,42.,.02+.10*vein,.26);
 col+=gold*g*(.55+.6*n(p*30.));col+=gold*vein*.16*fine;
 float tw=.75+.25*sin(T*1.3+40.*n(p*9.));if(S<0.)tw=0.;
 float s=dust(p+1.7,58.,.10,.17)*.8+dust(p+4.4,27.,.12,.10)+dust(p+6.1,12.,.10,.055)*1.2;
 col+=mix(vec3(.80,.88,1.),vec3(1.,.90,.68),h(floor(p*27.)))*s*tw*.9;
 if(S>0.)col*=1.-.28*dot(uv*vec2(.62,.8),uv*vec2(.62,.8));
 col+=(h(gl_FragCoord.xy)-.5)*.018;
 gl_FragColor=vec4(col*abs(S),1.);}`;
  function sky(canvas, o = {}) {
    const gl = canvas.getContext('webgl', { antialias: false, preserveDrawingBuffer: !!o.still }); if (!gl) { canvas.style.background = 'radial-gradient(#142f74,#040818)'; return { draw() {} }; }
    const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); return x; };
    const P = gl.createProgram(); gl.attachShader(P, sh(gl.VERTEX_SHADER, 'attribute vec2 a;void main(){gl_Position=vec4(a,0,1);}')); gl.attachShader(P, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(P); gl.useProgram(P);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.bindAttribLocation(P, 0, 'a'); gl.vertexAttribPointer(gl.getAttribLocation(P, 'a'), 2, gl.FLOAT, false, 0, 0);
    const u = k => gl.getUniformLocation(P, k), uR = u('R'), uT = u('T'), uS = u('S');
    return { draw(t) { gl.viewport(0, 0, canvas.width, canvas.height); gl.uniform2f(uR, canvas.width, canvas.height); gl.uniform1f(uT, t); gl.uniform1f(uS, o.light || 1); gl.drawArrays(gl.TRIANGLES, 0, 3); } };
  }

  G.UO_sky = sky;
})(window);
