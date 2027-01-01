// ultrapink · engine of the homepage poster slider: renders the live posters (WebGL2), plays the songs, handles swipe/scroll.
// The artwork itself lives in sa-ultrapink-posters.js (posters with `real: true` in sa-ultrapink-real.js). Loaded by sections/sa-ultrapink.liquid when the section comes close.
//
// `real` posters are lit live: photos or path-traced plates (one picture per lamp) + 3D meshes + lettering with a computed relief.
// Their passes: scene (full resolution, linear light) -> mesh and particles (anti-aliased) -> glow -> print.
//
// Songs are the teaser snippets assets/sa-up-teaser-<track>.mp3 (already levelled to the same loudness).
// While a poster plays, Sin Radio pauses ("sa-radio:hold" event, see snippets/sa-radio.liquid) and comes back afterwards.

const T = (w) => window.sinAlma?.words?.[w] || w; // German / Spanish, see snippets/sa-body-end.liquid

const VERT = `#version 300 es
void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,0.,1.);}`;
// Swiping: a wave of liquid chrome rolls through, one poster in front of it, the next one behind it.
const MELT = `#version 300 es
precision highp float;uniform sampler2D uA,uB;uniform vec2 uRes;uniform float uK,uDir,uT;out vec4 o;
float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float edge(vec2 u){float x=uDir>0.?1.-u.x:u.x;return uK*1.75-.37-x+(n(vec2(u.y*2.4,uT*.55))-.5)*.34+(n(vec2(u.y*6.+3.,uT*.8))-.5)*.07;}
// height of the liquid, squared: a rolling bead along the front plus drops that merge with it
float body(vec2 u){float a=uRes.x/uRes.y,d=edge(u)*a,w=.045+.12*n(vec2(u.y*3.1-uT*.3,uT*.5+9.));float q=w*w-d*d*.8;
  for(int i=0;i<9;i++){float f=float(i),y=(f+.5+.6*(h(vec2(f,3.))-.5))/9.,z=h(vec2(f,7.)),r=.014+.055*z*z,c=(h(vec2(f,5.))-.5)*.44*(.6+.4*sin(uT*1.3+f*2.));
    vec2 p=vec2(d-c,u.y-y-.03*sin(uT*.9+f));float b=r*r-dot(p,p),k=.0022,m=max(k-abs(q-b),0.)/k;q=max(q,b)+m*m*k*.25;}
  return q;}
vec3 room(vec3 r){float y=r.y+r.x*.25*uDir;vec3 c=mix(vec3(.05,0.,.03),vec3(.60,.01,.30),smoothstep(-.9,-.15,y));c=mix(c,vec3(.02,0.,.015),smoothstep(-.10,-.02,y));c=mix(c,vec3(1.,.35,.68),smoothstep(.10,.55,y));
  float s=smoothstep(.56,.60,y)*smoothstep(.86,.80,y);return c+vec3(1.25,1.18,1.22)*s;}
void main(){vec2 u=gl_FragCoord.xy/uRes,a=vec2(uRes.x/uRes.y,1.);float e=1.5/uRes.y,q=body(u);
  vec2 g=vec2(body(u+vec2(e/a.x,0.))-q,body(u+vec2(0.,e))-q)/e;
  float d=edge(u),m=smoothstep(-.7,.7,q/(length(g)*1.5/uRes.y+1e-6));
  vec2 lens=g/a*.10*exp(min(q,0.)*900.);
  vec3 A_=texture(uA,clamp(u-lens*(1.-m),.001,.999)).rgb,B_=texture(uB,clamp(u-lens*(1.-m),.001,.999)).rgb;
  vec3 c=mix(A_,B_,step(0.,d))*(1.-.55*exp(min(q,0.)*420.));
  if(m>0.){vec2 w=vec2(n(u*a*9.+uT*.7),n(u*a*9.+31.-uT*.6))-.5;vec3 N=normalize(vec3(-g*.5-w*.012,sqrt(max(q,0.))+.003));vec3 r=reflect(vec3((u-.5)*.35,-1.),N);r=normalize(r);
    vec2 v=abs(fract((u+r.xy*vec2(.34,.42))*.5+.0)*2.);v=1.-abs(1.-v);vec3 P=r.x*uDir>0.?texture(uB,v).rgb:texture(uA,v).rgb;P*=P;
    float f=.10+.90*pow(1.-max(N.z,0.),4.);vec3 k=P*vec3(1.05,.72,.88)*1.25+room(r)*(.55+.45*f);
    k+=vec3(1.)*pow(max(dot(r,normalize(vec3(-.4,.62,.66))),0.),220.)*2.5;k=1.-exp(-k*k*(1.6+k));c=mix(c,pow(k,vec3(.4545)),m);}
  o=vec4(c,1.);}`;
// ---- helpers for `real` posters
const DOWN = `#version 300 es
precision highp float;uniform sampler2D uA,uB;uniform vec2 uRes;uniform float uK;out vec4 o;
void main(){vec2 u=gl_FragCoord.xy/uRes,e=.5/uRes;vec3 c=vec3(0.);
  for(int i=0;i<4;i++){vec2 v=u+e*vec2(i<2?-1.:1.,(i&1)==0?-1.:1.);vec3 a=texture(uA,v).rgb;vec4 m=texture(uB,v);m.rgb*=m.rgb*4.;a=mix(a,m.rgb/max(m.a,.02),m.a);
    float l=max(a.r,max(a.g,a.b));c+=min(a,vec3(6.))*smoothstep(uK,uK+.9,l);}
  o=vec4(c*.25,1.);}`;
const BLUR = `#version 300 es
precision highp float;uniform sampler2D uA;uniform vec2 uRes,uPx;out vec4 o;
void main(){vec2 u=gl_FragCoord.xy/uRes;vec3 c=texture(uA,u).rgb*.196;float w[4]=float[4](.175,.121,.066,.040);
  for(int i=0;i<4;i++){vec2 d=uPx*(float(i)*2.+1.4);c+=(texture(uA,u+d).rgb+texture(uA,u-d).rgb)*w[i];}o=vec4(c,1.);}`;
// what the pointer has touched, slowly healing: r = pressed, g/b = direction
const TRAIL = `#version 300 es
precision highp float;uniform sampler2D uA;uniform vec2 uRes;uniform vec4 uL,uPx;uniform float uK,uHov;out vec4 o;
void main(){vec2 u=gl_FragCoord.xy/uRes,a=vec2(uRes.x/uRes.y,1.);vec4 p=texture(uA,u);p.r=max(0.,p.r-uK*.10)*exp(-uK*.12);
  vec2 q=(u-uPx.xy)*a,d=(uL.xy-uPx.xy)*a;float l=dot(d,d),t=l>1e-9?clamp(dot(q,d)/l,0.,1.):0.;float r=length(q-d*t);float s=exp(-r*r*2600.)*uHov*smoothstep(1e-8,4e-6,l);
  p.r=max(p.r,s);o=vec4(p.r,0.,0.,1.);}`;
const UNI = ['uRes', 'uBox', 'uT', 'uS', 'uV', 'uPlay', 'uBass', 'uMid', 'uHi', 'uBeat', 'uHit', 'uM', 'uHov', 'uL', 'uTap', 'uPh', 'uSc', 'uTy', 'uGrain', 'uA', 'uB', 'uK', 'uDir',
  'uP0', 'uP1', 'uP2', 'uP3', 'uP4', 'uP5', 'uNm', 'uMe', 'uB1', 'uB2', 'uTr', 'uKick', 'uHat', 'uDt', 'uBuild', 'uSp', 'uPx', 'uFlip'];

/** One library out of the poster files; `real` posters replace the older ones of the same name. */
export function combine(a, b) {
  if (!b) return a;
  const pick = (f) => (p) => (p.real ? b : a)[f](p);
  return { ...a, POSTERS: { ...a.POSTERS, ...b.POSTERS }, scene: pick('scene'), print: pick('print'), frag: b.frag, vert: b.vert };
}

/** Draws posters into a canvas. Knows nothing about the page: call draw() with the state you want to see. */
export class Stage {
  constructor(canvas, lib, assets) {
    this.canvas = canvas; this.lib = lib; this.assets = assets; this.scale = 1; this.box = [0, 0, 1, 1];
    const gl = (this.gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance' }));
    if (!gl) throw new Error('no webgl2');
    this.par = gl.getExtension('KHR_parallel_shader_compile');
    this.max = gl.getParameter(gl.MAX_TEXTURE_SIZE);
    this.posters = new Map(); this.fonts = new Map(); this.targets = {};
    this.vao = gl.createVertexArray();
    this.blank = this.texture(); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
    this.melt = this.program(MELT);
    this.hdr = !!(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float')); // both bring RGBA16F targets
  }
  texture(mip) {
    const gl = this.gl, t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
    return t;
  }
  program(frag, vert = VERT) { // compiled in the background where the browser can; ready() tells when
    const gl = this.gl, p = gl.createProgram(), sh = [[gl.VERTEX_SHADER, vert], [gl.FRAGMENT_SHADER, frag]].map(([k, s]) => { const x = gl.createShader(k); gl.shaderSource(x, s); gl.compileShader(x); gl.attachShader(p, x); return x; });
    gl.linkProgram(p);
    return { p, sh, u: null };
  }
  ready(g) {
    const gl = this.gl;
    if (g.u) return true;
    if (g.bad || (this.par && !gl.getProgramParameter(g.p, this.par.COMPLETION_STATUS_KHR))) return false;
    if (!gl.getProgramParameter(g.p, gl.LINK_STATUS)) { g.bad = true; console.warn('[ultrapink] shader', gl.getShaderInfoLog(g.sh[1]) || gl.getProgramInfoLog(g.p)); return false; }
    g.u = {}; UNI.forEach((n) => (g.u[n] = gl.getUniformLocation(g.p, n)));
    return true;
  }
  font(key) {
    if (!this.fonts.has(key)) {
      const f = new FontFace(this.lib.FONTS[key], `url("${this.assets.fonts[key]}") format("woff2")`);
      this.fonts.set(key, f.load().then((x) => document.fonts.add(x)).catch(() => {}));
    }
    return this.fonts.get(key);
  }
  /** Starts loading a poster (shaders, photo, fonts, lettering). Safe to call often. */
  load(key) {
    let x = this.posters.get(key);
    if (x) { if (x.freed) { x.freed = false; this.loadPlates(x); } return x; }
    const def = this.lib.POSTERS[key];
    if (!def) return null;
    x = { key, def, scene: this.program(this.lib.scene(def)), print: this.program(this.lib.print(def)), photo: null, type: null, typeW: 0, fontsOk: false, photoOk: !def.photo };
    this.posters.set(key, x);
    if (def.real) this.loadReal(x);
    Promise.all(['grotesk', ...(def.fonts || [])].map((f) => this.font(f))).then(() => { x.fontsOk = true; x.typeW = 0; });
    if (def.photo) {
      const im = new Image(); im.crossOrigin = 'anonymous'; im.decoding = 'async';
      im.onload = () => {
        const gl = this.gl; x.photo = this.texture(true);
        if (def.mirror) { gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.MIRRORED_REPEAT); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.MIRRORED_REPEAT); }
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
        gl.generateMipmap(gl.TEXTURE_2D); x.photoOk = true;
      };
      im.onerror = () => { x.photoOk = true; };
      im.src = this.assets.photos[def.photo];
    }
    return x;
  }
  /** Plates (sRGB pictures), 3D mesh and the extra programs of a `real` poster. */
  loadReal(x) {
    const gl = this.gl, def = x.def;
    this.kit = this.kit || { down: this.program(DOWN), blur: this.program(BLUR), trail: this.program(TRAIL) };
    x.wait = 0; this.loadPlates(x);
    if (def.bits) x.bits = this.program(this.lib.frag(def, def.bits.frag), this.lib.vert(def, def.bits.vert));
    if (def.mesh) {
      x.mesh = this.program(this.lib.frag(def, def.mesh.frag), this.lib.vert(def, def.mesh.vert)); x.wait++;
      import(this.assets.meshes[def.mesh.src]).then((m) => Uint8Array.from(atob(m.default), (x) => x.charCodeAt(0)).buffer).then((b) => {
        const [nv, ni] = new Uint32Array(b, 0, 2), p1 = 12 + nv * 6 + ((4 - ((nv * 6) % 4)) % 4), p2 = p1 + nv * 4, buf = (t, d) => { const o = gl.createBuffer(); gl.bindBuffer(t, o); gl.bufferData(t, d, gl.STATIC_DRAW); };
        x.vao = gl.createVertexArray(); gl.bindVertexArray(x.vao);
        buf(gl.ARRAY_BUFFER, new Int16Array(b, 12, nv * 3)); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.SHORT, true, 0, 0);
        buf(gl.ARRAY_BUFFER, new Uint8Array(b, p1, nv * 4)); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.BYTE, true, 4, 0); gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 1, gl.UNSIGNED_BYTE, true, 4, 3);
        buf(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(b, p2, ni)); gl.bindVertexArray(null); x.count = ni; x.wait--;
      }).catch(() => { x.dead = true; });
    }
  }
  loadPlates(x) {
    const gl = this.gl, def = x.def;
    x.plates = []; x.wait += def.plates.length;
    def.plates.forEach((p, i) => {
      const im = new Image(); im.crossOrigin = 'anonymous'; im.decoding = 'async';
      im.onload = async () => {
        try { await im.decode(); } catch { /* draw it anyway */ }
        const t = (x.plates[i] = this.texture(true)); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
        gl.texImage2D(gl.TEXTURE_2D, 0, p.data ? gl.RGBA8 : gl.SRGB8_ALPHA8, gl.RGBA, gl.UNSIGNED_BYTE, im); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
        if (p.wrap) gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
        gl.generateMipmap(gl.TEXTURE_2D); x.wait--;
      };
      im.onerror = () => { x.dead = true; };
      im.src = this.assets.photos[p.src];
    });
  }
  /** Phones have little picture memory: only the posters named here keep their plates, the others fetch them again (from the browser cache). */
  keep(keys) {
    const gl = this.gl;
    this.posters.forEach((x, key) => {
      if (keys.includes(key) || !x.def.real || x.freed || x.wait || x.busy) return;
      x.plates.forEach((t) => gl.deleteTexture(t)); x.plates = []; x.freed = true;
      if (x.type) { gl.deleteTexture(x.type); x.type = null; x.typeW = 0; }
    });
  }
  isReady(key) {
    const x = this.load(key); if (!x || x.dead || !x.fontsOk || !x.photoOk) return false;
    const real = x.def.real, all = [x.scene, x.print, this.melt, ...(real ? [this.kit.down, this.kit.blur, this.kit.trail, x.mesh, x.bits].filter(Boolean) : [])].map((g) => this.ready(g)).every(Boolean);
    if (!all) return false;
    if (real && !x.wait && !x.relief && !x.busy) this.relief(x);
    return !real || (!x.wait && !!x.relief);
  }
  /** Blows the headline up like a cushion: solves the shape of an inflated membrane over the letters and keeps its surface direction as a texture. */
  async relief(x) {
    x.busy = true;
    const gl = this.gl, W = 1200, H = 675, c = document.createElement('canvas'); c.width = W; c.height = H;
    const g = c.getContext('2d', { willReadFrequently: true }); this.sheet(x, g, W, H, false);
    const px = g.getImageData(0, 0, W, H).data, m = new Float32Array(W * H), ch = x.def.reliefOf || [0]; for (let i = 0; i < m.length; i++) m[i] = Math.max(...ch.map((k) => px[i * 4 + k])) / 255;
    let u = null, pw = 0, ph = 0;
    for (const [q, n] of [[8, 60], [4, 40], [2, 24], [1, 14]]) {
      await new Promise((r) => setTimeout(r)); // stay out of the way of scrolling
      const w = W / q | 0, h = H / q | 0, a = new Float32Array(w * h), v = new Float32Array(w * h);
      for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { let s = 0; for (let b = 0; b < q; b++) for (let d = 0; d < q; d++) s += m[(j * q + b) * W + i * q + d]; a[j * w + i] = s / (q * q); if (u) v[j * w + i] = u[Math.min(ph - 1, j >> 1) * pw + Math.min(pw - 1, i >> 1)]; }
      for (let k = 0; k < n; k++) for (let j = 1; j < h - 1; j++) for (let i = 1 + ((j + k) & 1); i < w - 1; i++) { const p = j * w + i; if (a[p] < 0.5) { v[p] = 0; continue; } const z = (v[p - 1] + v[p + 1] + v[p - w] + v[p + w] + q * q) / 4; v[p] += (z - v[p]) * 1.7; if (v[p] < 0) v[p] = 0; }
      u = v; pw = w; ph = h;
    }
    const out = new Float32Array(W * H * 2);
    for (let j = 1; j < H - 1; j++) for (let i = 1; i < W - 1; i++) { const p = j * W + i, o = ((H - 1 - j) * W + i) * 2; if (u[p] <= 0) continue; const f = 1 / Math.sqrt(2 * u[p]), X = (u[p - 1] - u[p + 1]) * 0.5 * f, Y = (u[p + W] - u[p - W]) * 0.5 * f, l = 1 / Math.sqrt(1 + X * X + Y * Y); out[o] = X * l; out[o + 1] = Y * l; }
    for (let k = 0; k < 3; k++) { // carry the direction a little over the edge, so nothing flickers along the outline
      const q = out.slice(); for (let j = 1; j < H - 1; j++) for (let i = 1; i < W - 1; i++) { const o = (j * W + i) * 2; if (q[o] || q[o + 1]) continue; let a = 0, b = 0, n = 0; for (const d of [-2, 2, -2 * W, 2 * W]) if (q[o + d] || q[o + d + 1]) { a += q[o + d]; b += q[o + d + 1]; n++; } if (n) { out[o] = a / n; out[o + 1] = b / n; } }
    }
    if (gl.isContextLost()) return;
    const t = this.texture(); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RG16F, W, H, 0, gl.RG, gl.FLOAT, out); x.relief = t; x.busy = false;
  }
  resize(w, h) {
    w = Math.round(w); h = Math.round(h);
    if (this.canvas.width === w && this.canvas.height === h) return;
    this.canvas.width = w; this.canvas.height = h;
  }
  target(name, w, h, hdr) {
    const gl = this.gl; let t = this.targets[name];
    if (t && t.w === w && t.h === h) return t;
    if (!t) t = this.targets[name] = { tex: this.texture(), fb: gl.createFramebuffer() };
    t.w = w; t.h = h;
    gl.bindTexture(gl.TEXTURE_2D, t.tex); if (hdr && this.hdr) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null); else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.bindFramebuffer(gl.FRAMEBUFFER, t.fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t.tex, 0);
    return t;
  }
  // The lettering: a 1600 x 900 sheet where red, green and blue are three separate printing plates.
  letter(x, w, small) {
    if (x.typeW === w && x.typeSm === small) return;
    const gl = this.gl, c = document.createElement('canvas'), W = (c.width = w), H = (c.height = Math.round(w * 9 / 16));
    this.sheet(x, c.getContext('2d'), W, H, small);
    if (!x.type) x.type = this.texture(true);
    gl.bindTexture(gl.TEXTURE_2D, x.type);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.generateMipmap(gl.TEXTURE_2D); x.typeW = w; x.typeSm = small;
  }
  sheet(x, g, W, H, small) {
    g.fillStyle = '#000'; g.fillRect(0, 0, W, H); g.scale(W / 1600, H / 900); g.globalCompositeOperation = 'lighter';
    const ink = { r: '#f00', g: '#0f0', b: '#00f' };
    const set = (l, s, f, o) => { g.fillStyle = g.strokeStyle = ink[l]; g.font = `${s}px "${f}", "Arial Black", Arial, sans-serif`; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; if ('letterSpacing' in g) g.letterSpacing = `${(o.track || 0) * s}px`; };
    const d = {
      sm: small,
      // free drawing, straight on the sheet
      raw: (fn) => { g.save(); fn(g); g.restore(); },
      rect: (l, X, Y, a, b) => { g.fillStyle = ink[l]; g.fillRect(X, Y, a, b); },
      frame: (l, X, Y, a, b, t) => { g.strokeStyle = ink[l]; g.lineWidth = t; g.strokeRect(X + t / 2, Y + t / 2, a - t, b - t); },
      t: (l, str, X, Y, s, f, o = {}) => {
        set(l, s, f, o);
        const m = g.measureText(str); let k = 1, wd = m.width;
        if (o.width) { k = o.width / wd; wd = o.width; }
        const y = o.base === 'top' ? Y + s * 0.73 : Y; // cap height, so margins look even
        if (o.spread) { // letters set far apart, first and last on the edges
          const cs = [...str], ws = cs.map((q) => g.measureText(q).width), gap = (o.spread - ws.reduce((p, q) => p + q, 0)) / (cs.length - 1);
          let q = X - o.spread / 2; g.lineWidth = o.bold || 0; g.lineJoin = 'round';
          cs.forEach((ch, i) => { g.fillText(ch, q, y); if (o.bold) g.strokeText(ch, q, y); q += ws[i] + gap; });
          return;
        }
        g.save(); g.translate(o.align === 'center' ? X - wd / 2 : o.align === 'right' ? X - wd : X, y);
        if (o.skew) g.transform(1, 0, o.skew, 1, 0, 0);
        g.scale(k, o.tall ? k * o.tall : k); g.fillText(str, 0, 0); g.restore();
      },
      // text on a circle: centre (X, Y), radius rad, around angle mid (0 = top), spread over span radians
      arc: (l, str, X, Y, rad, s, f, mid, span) => {
        set(l, s, f, {});
        const cs = [...str], ws = cs.map((q) => g.measureText(q).width), sum = ws.reduce((p, q) => p + q, 0); let a = mid - span / 2;
        cs.forEach((ch, i) => { const w1 = ws[i] / sum * span; g.save(); g.translate(X, Y); g.rotate(a + w1 / 2); const k = (w1 * rad) / ws[i]; g.scale(k, k); g.fillText(ch, -ws[i] / 2, -rad / k); g.restore(); a += w1; });
      },
    };
    x.def.type(d);
  }
  use(g, fb, w, h, s) {
    const gl = this.gl, u = g.u;
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.viewport(0, 0, w, h); gl.useProgram(g.p);
    gl.uniform2f(u.uRes, w, h); if (u.uBox) gl.uniform4f(u.uBox, ...this.box); gl.uniform1f(u.uT, s.t);
    if (u.uS) gl.uniform1f(u.uS, s.scroll); if (u.uV) gl.uniform1f(u.uV, s.speed); if (u.uPlay) gl.uniform1f(u.uPlay, s.play);
    if (u.uBass) gl.uniform1f(u.uBass, s.bass); if (u.uMid) gl.uniform1f(u.uMid, s.mid); if (u.uHi) gl.uniform1f(u.uHi, s.hi);
    if (u.uBeat) gl.uniform1f(u.uBeat, s.beat); if (u.uHit) gl.uniform1f(u.uHit, s.hit); if (u.uM) gl.uniform2f(u.uM, s.mx, s.my);
    if (u.uHov) gl.uniform1f(u.uHov, s.hov); if (u.uL) gl.uniform4f(u.uL, s.lx, s.ly, s.vx, s.vy);
    if (u.uKick) gl.uniform1f(u.uKick, s.kick || 0); if (u.uHat) gl.uniform1f(u.uHat, s.hat || 0); if (u.uDt) gl.uniform1f(u.uDt, s.dt ?? 1e3); if (u.uBuild) gl.uniform1f(u.uBuild, s.build || 0);
    if (u.uSp) gl.uniform4f(u.uSp, s.spx || 0, s.spy || 0, s.svx || 0, s.svy || 0);
  }
  real(x, fb, s) {
    const gl = this.gl, W = this.canvas.width, H = this.canvas.height, q = Math.max(0.5, Math.min(1, this.scale / Math.min(1, 1280 / W))), w = Math.round(W * q), h = Math.round(H * q), tri = () => gl.drawArrays(gl.TRIANGLES, 0, 3);
    const plates = (g) => x.plates.forEach((t, i) => g.u[`uP${i}`] && this.bind(i, t, g.u[`uP${i}`]));
    if (x.def.trail && x.trailT !== s.t) { // pointer marks
      const a = this.target('trail0', 640, 360, true), b = this.target('trail1', 640, 360, true), src = this.odd ? b : a, dst = this.odd ? a : b; this.odd = !this.odd;
      const g = this.kit.trail; this.use(g, dst.fb, 640, 360, s); this.bind(0, x.trailed ? src.tex : this.blank, g.u.uA); gl.uniform1f(g.u.uK, Math.min(0.1, Math.max(0, s.t - (x.trailT || 0)))); gl.uniform4f(g.u.uPx, x.px ?? s.lx, x.py ?? s.ly, 0, 0); tri();
      x.px = s.lx; x.py = s.ly; x.trailT = s.t; x.trailed = true; x.trail = dst.tex;
    }
    const sc = this.target('real', w, h, true); this.use(x.scene, sc.fb, w, h, s); plates(x.scene); this.bind(9, x.trail || this.blank, x.scene.u.uTr); tri();
    let me = this.blank;
    if (x.mesh || x.bits) {
      const ms = this.msaa(w, h), out = this.target('mesh', w, h);
      gl.bindFramebuffer(gl.FRAMEBUFFER, ms.fb); gl.clearColor(0, 0, 0, 0); gl.clearDepth(1); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      if (x.mesh) { this.use(x.mesh, ms.fb, w, h, s); plates(x.mesh); gl.bindVertexArray(x.vao); gl.drawElements(gl.TRIANGLES, x.count, gl.UNSIGNED_SHORT, 0); }
      if (x.bits) { this.use(x.bits, ms.fb, w, h, s); plates(x.bits); gl.bindVertexArray(this.vao); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, x.def.bits.count); gl.disable(gl.BLEND); gl.depthMask(true); }
      gl.disable(gl.DEPTH_TEST); gl.bindVertexArray(this.vao);
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, ms.fb); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, out.fb); gl.blitFramebuffer(0, 0, w, h, 0, 0, w, h, gl.COLOR_BUFFER_BIT, gl.NEAREST); me = out.tex;
    }
    // glow: a tight one and a wide one
    const bw = Math.max(8, W >> 2), bh = Math.max(8, H >> 2), cw = Math.max(4, W >> 4), chh = Math.max(4, H >> 4), { down, blur } = this.kit;
    const soft = (n, tex, tw, th, k) => {
      const a = this.target(`${n}a`, tw, th, true), b = this.target(`${n}b`, tw, th, true);
      this.use(down, a.fb, tw, th, s); this.bind(0, tex, down.u.uA); this.bind(1, k ? me : this.blank, down.u.uB); gl.uniform1f(down.u.uK, k ? x.def.glow ?? 0.8 : -1); tri();
      [[1.4, 0], [0, 1.4]].forEach((d, i) => { this.use(blur, i ? a.fb : b.fb, tw, th, s); this.bind(0, i ? b.tex : a.tex, blur.u.uA); gl.uniform2f(blur.u.uPx, d[0] / tw, d[1] / th); tri(); });
      return a.tex;
    };
    const b1 = soft('g1', sc.tex, bw, bh, true), b2 = soft('g2', b1, cw, chh, false), g = x.print;
    this.use(g, fb, W, H, s); plates(g); this.bind(6, sc.tex, g.u.uSc); this.bind(7, x.type, g.u.uTy); this.bind(8, x.relief, g.u.uNm); this.bind(9, x.trail || this.blank, g.u.uTr); this.bind(10, me, g.u.uMe); this.bind(11, b1, g.u.uB1); this.bind(12, b2, g.u.uB2);
    gl.uniform1f(g.u.uGrain, Math.min(1, 1280 / W * Math.max(1, s.dpr * .75))); tri();
  }
  msaa(w, h) {
    const gl = this.gl; let t = this.targets.msaa; if (t && t.w === w && t.h === h) return t;
    if (!t) t = this.targets.msaa = { fb: gl.createFramebuffer(), c: gl.createRenderbuffer(), d: gl.createRenderbuffer() };
    t.w = w; t.h = h; const n = Math.min(4, gl.getParameter(gl.MAX_SAMPLES)); gl.bindFramebuffer(gl.FRAMEBUFFER, t.fb);
    gl.bindRenderbuffer(gl.RENDERBUFFER, t.c); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, n, gl.RGBA8, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, t.c);
    gl.bindRenderbuffer(gl.RENDERBUFFER, t.d); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, n, gl.DEPTH_COMPONENT24, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, t.d);
    return t;
  }
  bind(unit, tex, loc) { const gl = this.gl; gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, tex); if (loc) gl.uniform1i(loc, unit); }
  poster(key, fb, s) {
    const gl = this.gl, x = this.load(key), W = this.canvas.width, H = this.canvas.height;
    gl.activeTexture(gl.TEXTURE0);
    this.letter(x, Math.round(Math.min(W * this.box[2], x.def.real ? 2560 : 1920, this.max)), s.small);
    if (x.def.real) { this.real(x, fb, s); return; }
    const w = Math.max(16, Math.round(W * this.scale)), h = Math.max(9, Math.round(H * this.scale)), sc = this.target('scene', w, h);
    this.use(x.scene, sc.fb, w, h, s); this.bind(0, x.photo || this.blank, x.scene.u.uPh); gl.drawArrays(gl.TRIANGLES, 0, 3);
    this.use(x.print, fb, W, H, s); this.bind(1, sc.tex, x.print.u.uSc); this.bind(2, x.type, x.print.u.uTy);
    gl.uniform1f(x.print.u.uGrain, Math.min(1, 1280 / W * Math.max(1, s.dpr * .75))); gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  /** s: { t, scroll, speed, play, bass, mid, hi, beat, hit, mx, my, hov, lx, ly, vx, vy, small, dpr }; to + k (0..1) + dir: melting into another poster. */
  draw(key, s, to, k = 0, dir = 1) {
    const gl = this.gl, W = this.canvas.width, H = this.canvas.height;
    gl.bindVertexArray(this.vao); gl.disable(gl.BLEND);
    if (!to || k <= 0) { this.poster(key, null, s); return; }
    const a = this.target('a', W, H), b = this.target('b', W, H);
    this.poster(key, a.fb, s); this.poster(to, b.fb, { ...s, play: s.play * k });
    this.use(this.melt, null, W, H, s); this.bind(0, a.tex, this.melt.u.uA); this.bind(1, b.tex, this.melt.u.uB);
    gl.uniform1f(this.melt.u.uK, k); gl.uniform1f(this.melt.u.uDir, dir); gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
}

/** Plays one teaser at a time and measures it for the visuals. */
class Player {
  constructor(on) {
    this.on = on; this.ctx = null; this.cur = null; this.playing = false; this.peak = [0.4, 0.3, 0.2]; this.lv = [0, 0, 0]; this.token = 0;
    this.el = new Audio(); this.el.crossOrigin = 'anonymous'; this.el.preload = 'none'; this.el.setAttribute('playsinline', '');
    this.el.addEventListener('playing', () => { this.fade(1, 0.5); this.set(true, false); });
    this.el.addEventListener('waiting', () => this.playing && this.set(true, true));
    this.el.addEventListener('pause', () => { if (!this.switching) this.set(false, false); });
    this.el.addEventListener('timeupdate', () => { if (this.busy && this.playing && !this.el.paused && !this.el.seeking) this.set(true, false); });
    this.el.addEventListener('ended', () => this.on.ended());
    this.el.addEventListener('error', () => { if (this.cur && this.el.getAttribute('src')) { this.set(false, false); this.on.error(); } });
  }
  set(p, busy) { this.playing = p; this.busy = busy; this.on.state(); }
  graph() {
    if (this.ctx) return;
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    const c = (this.ctx = new AC({ latencyHint: 'playback' }));
    this.gain = c.createGain(); this.gain.gain.value = 0; this.level = c.createGain(); this.an = c.createAnalyser(); this.an.fftSize = 1024; this.an.smoothingTimeConstant = 0.55; this.buf = new Uint8Array(this.an.frequencyBinCount);
    c.createMediaElementSource(this.el).connect(this.level).connect(this.an); this.level.connect(this.gain).connect(c.destination);
  }
  fade(v, s) { if (!this.ctx) return; const g = this.gain.gain, t = this.ctx.currentTime; g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(v, t + s); }
  async play(track) {
    const me = ++this.token;
    this.graph(); if (this.ctx && this.ctx.state !== 'running') this.ctx.resume().catch(() => {});
    if (this.cur && this.cur.id === track.id && this.el.getAttribute('src') && !this.el.ended) { this.el.play().catch(() => this.set(false, false)); return; }
    this.cur = track; this.set(true, true);
    this.switching = true; this.fade(0, 0.12);
    if (!this.el.paused) await new Promise((r) => setTimeout(r, 130));
    if (me !== this.token) return;
    this.el.src = track.src;
    const p = this.el.play(); this.switching = false;
    p.catch((e) => { if (me === this.token && e && e.name !== 'AbortError') { this.set(false, false); if (e.name !== 'NotAllowedError') this.on.error(); } });
  }
  pause() { this.token++; this.fade(0, 0.18); const me = this.token; this.set(false, false); setTimeout(() => { if (me === this.token) this.el.pause(); }, 190); }
  /** Bass, mids and highs, each 0..1 relative to how loud this song gets. */
  levels() {
    if (!this.playing || !this.an) { this.lv = this.lv.map((v) => v * 0.9); return this.lv; }
    this.an.getByteFrequencyData(this.buf);
    [[1, 4], [8, 60], [90, 260]].forEach(([a, b], i) => {
      let s = 0; for (let k = a; k <= b; k++) s += this.buf[k]; s /= (b - a + 1) * 255;
      this.peak[i] = Math.max(s, this.peak[i] * 0.9985, 0.12);
      const v = Math.pow(Math.max(0, s / this.peak[i] - 0.45) / 0.55, 1.5); this.lv[i] += (v - this.lv[i]) * (v > this.lv[i] ? 0.6 : 0.16);
    });
    return this.lv;
  }
}

const fmt = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

export async function start(root, cfg) {
  const $ = (s) => root.querySelector(s), sheet = $('[data-up-sheet]'), canvas = $('canvas'), still = $('[data-up-still]'), print = $('[data-up-frame]');
  const thumbs = [...root.querySelectorAll('[data-up-thumb]')], items = thumbs.map((b) => ({ id: b.dataset.id, title: b.dataset.title, src: b.dataset.src, still: b.dataset.still }));
  const N = items.length; if (!N) return;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  let cur = 0, stage = null, lib = null, visible = false, raf = 0, last = 0, lastDraw = 0, active = 0;
  const s = { t: 0, scroll: 0.5, speed: 0, play: 0, bass: 0, mid: 0, hi: 0, beat: 0, hit: 0, mx: 0, my: 0, hov: 0, lx: 0.5, ly: 0.5, vx: 0, vy: 0, small: false, dpr: 1,
    kick: 0, hat: 0, dt: 1e3, build: 0, spx: 0, spy: 0, svx: 0, svy: 0 }; // kick / hat: attacks only · dt: seconds since the drop · build: 0..1 on the way there · sp: pointer on a spring, sv: its speed
  const slow3 = [0, 0, 0];
  let mx = 0, my = 0, over = false, scrollY0 = scrollY, vel = 0;
  const go = { to: -1, k: 0, dir: 1, goal: 0, drag: false }; // running change of poster
  let queued = 0, shown = 0; // shown: the track named under the poster (changes as soon as a change starts)

  const player = new Player({ state: ui, ended: () => step(1, true), error: () => { $('[data-up-note]').textContent = T('this one is still in the oven, try another'); } });
  const wrap = (i) => (i + N) % N;

  function hold(on) { if (hold.on !== on) { hold.on = on; document.dispatchEvent(new CustomEvent('sa-radio:hold', { detail: on })); } }
  function ui() {
    const it = items[shown], p = player.playing;
    root.classList.toggle('is-playing', p); root.classList.toggle('is-busy', !!player.busy);
    root.querySelectorAll('[data-up-play]').forEach((b) => b.setAttribute('aria-label', `${T(p ? 'Pause' : 'Play')} ${it.title}`));
    hold(p); if (p) wake();
  }
  function label(i = cur) {
    shown = i; const it = items[i];
    $('[data-up-title]').textContent = it.title; $('[data-up-num]').textContent = String(i + 1).padStart(2, '0'); $('[data-up-note]').textContent = T('teaser');
    sheet.setAttribute('aria-label', `${T('Poster')} ${i + 1} ${T('of')} ${N}: ${it.title}`);
    thumbs.forEach((b, n) => { b.classList.toggle('is-active', n === i); if (n === i) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); });
    const b = thumbs[i], bar = b.closest('[data-up-thumbs]'); bar.scrollTo({ left: b.offsetLeft - (bar.clientWidth - b.offsetWidth) / 2, behavior: reduce.matches ? 'auto' : 'smooth' });
    ui();
  }
  function showStill(i) { still.src = items[i].still; sheet.style.setProperty('--up-still', `url("${still.src}")`); }
  function play(i = shown) { player.play(items[i]); s.hit = 1; wake(); }
  function toggle() { if (player.playing) { player.pause(); s.hit = 0.5; wake(); } else play(); }

  // Change poster. `song`: keep the music going with the new poster's track.
  function settle(i) { cur = wrap(i); go.to = -1; go.k = 0; label(); preload(); if (!canDraw(cur)) showStill(cur); if (queued) { const q = queued; queued = 0; step(q, player.playing); } }
  function jump(i, dir, song) {
    i = wrap(i); if (i === cur) return;
    if (go.to >= 0 && !go.drag) { const t = go.to; go.to = -1; cur = t; if (i === cur) { settle(cur); return; } }
    if (song) player.play(items[i]);
    if (!stage || reduce.matches || !canDraw(cur)) { showStill(i); root.classList.remove('is-live'); settle(i); wake(); return; }
    go.to = i; go.dir = dir; go.k = go.drag ? go.k : 0; go.goal = 1; go.drag = false; stage.load(items[i].id); label(i); wake();
  }
  function step(d, song = player.playing) { jump(cur + d, d, song); }
  const canDraw = (i) => !!stage && stage.isReady(items[i].id);
  function preload() { if (stage) { clearTimeout(preload.t); stage.load(items[cur].id); preload.t = setTimeout(() => { if (stage && visible) { const near = [1, -1].map((d) => items[wrap(cur + d)].id); if (go.to < 0) stage.keep([items[cur].id, ...near]); near.forEach((k) => stage.load(k)); } }, 900); } }

  // ---- input: tap plays, swipe or arrows change, page scroll and pointer move the artwork
  let down = null;
  sheet.addEventListener('pointerdown', (e) => { if (e.button || e.target.closest('button')) return; down = { x: e.clientX, y: e.clientY, t: performance.now(), id: e.pointerId, moved: false }; });
  sheet.addEventListener('pointermove', (e) => {
    const r = sheet.getBoundingClientRect(); mx = ((e.clientX - r.left) / r.width) * 2 - 1; my = 1 - ((e.clientY - r.top) / r.height) * 2; active = performance.now(); wake();
    if (e.pointerType !== 'touch') { if (!over && s.hov < 0.05) { s.lx = (mx + 1) / 2; s.ly = (my + 1) / 2; } over = true; }
    if (!down || e.pointerId !== down.id) return;
    const dx = e.clientX - down.x;
    if (!down.moved && Math.abs(dx) > 10) { down.moved = true; try { sheet.setPointerCapture(e.pointerId); } catch { /* gone */ } }
    if (down.moved && N > 1 && !reduce.matches && canDraw(cur) && (go.to < 0 || go.drag)) { go.drag = true; go.dir = dx < 0 ? 1 : -1; go.to = wrap(cur + go.dir); go.k = Math.min(0.98, Math.abs(dx) / r.width); stage.load(items[go.to].id); }
  });
  const up = (e, cancel) => {
    if (!down || e.pointerId !== down.id) return;
    const dx = e.clientX - down.x, fast = Math.abs(dx) / Math.max(1, performance.now() - down.t) > 0.45, m = down.moved; down = null;
    if (!m) { if (!cancel) toggle(); return; }
    const yes = !cancel && (Math.abs(dx) > sheet.clientWidth * 0.2 || (fast && Math.abs(dx) > 30));
    if (go.drag) { if (yes) jump(go.to, go.dir, player.playing); else { go.drag = false; go.goal = 0; } wake(); } else if (yes) step(dx < 0 ? 1 : -1);
  };
  sheet.addEventListener('pointerup', (e) => up(e, false)); sheet.addEventListener('pointercancel', (e) => up(e, true));
  sheet.addEventListener('pointerleave', () => { mx = my = 0; over = false; active = performance.now(); wake(); });
  root.querySelectorAll('[data-up-play]').forEach((b) => b.addEventListener('click', toggle));
  // tapping while a change runs acts on the poster that is coming in
  const arrow = (d) => () => { if (go.to >= 0) queued = d; else step(d); };
  $('[data-up-prev]').addEventListener('click', arrow(-1)); $('[data-up-next]').addEventListener('click', arrow(1));
  thumbs.forEach((b, i) => b.addEventListener('click', () => { if (i === shown) toggle(); else { jump(i, i > cur ? 1 : -1, false); play(i); } }));
  root.addEventListener('keydown', (e) => { if (e.key === 'ArrowRight') { e.preventDefault(); arrow(1)(); } if (e.key === 'ArrowLeft') { e.preventDefault(); arrow(-1)(); } });
  $('[data-up-bar]').addEventListener('click', (e) => { const d = player.el.duration; if (player.cur && player.cur.id === items[shown].id && d) { const r = e.currentTarget.getBoundingClientRect(); player.el.currentTime = d * Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)); } else play(); });
  // The boombox stays the remote control: its skip keys and N / B change posters while one plays, opening it hands over to Sin Radio.
  document.addEventListener('click', (e) => {
    if (!player.playing || !e.target.closest) return;
    const key = e.target.closest('.fx-bb__key, .fx-skip');
    if (key) { e.stopImmediatePropagation(); e.preventDefault(); step(/prev/i.test(key.getAttribute('aria-label')) ? -1 : 1, true); }
  }, true);
  document.addEventListener('sa-radio:take', () => player.pause());
  document.addEventListener('keydown', (e) => {
    if (!player.playing || e.metaKey || e.ctrlKey || e.altKey || (e.target.closest && e.target.closest('input,textarea,select'))) return;
    const k = e.key.toLowerCase(); if (k === 'n' || k === 'b') { e.stopImmediatePropagation(); step(k === 'n' ? 1 : -1, true); } if (k === 'm') { e.stopImmediatePropagation(); player.pause(); }
  }, true);
  if ('mediaSession' in navigator) player.el.addEventListener('playing', () => {
    try {
      navigator.mediaSession.metadata = new MediaMetadata({ title: items[shown].title, artist: 'Sin Alma', album: 'ultrapink', artwork: [{ src: new URL(items[shown].still, location.href).href, sizes: '1280x720', type: 'image/jpeg' }] });
      navigator.mediaSession.setActionHandler('nexttrack', () => step(1, true)); navigator.mediaSession.setActionHandler('previoustrack', () => step(-1, true));
    } catch { /* unsupported */ }
  });

  // ---- drawing
  // The canvas fills the whole section, the 16:9 poster sits in the frame above the controls.
  function size() {
    const a = sheet.getBoundingClientRect(), b = print.getBoundingClientRect(), dpr = Math.min(devicePixelRatio || 1, a.width < 700 ? 3 : 2);
    s.small = b.width < 620; s.dpr = dpr; if (!stage || !a.width || !a.height) return;
    const W = Math.min(2560, a.width * dpr); stage.box = [(b.left - a.left) / a.width, (a.bottom - b.bottom) / a.height, b.width / a.width, b.height / a.height];
    stage.resize(W, W * a.height / a.width);
  }
  let slow = 0, quick = 0, avg = 16, limit = 26, trial = null;
  // Keep it fluid on weak graphics chips: draw the artwork smaller, the lettering stays sharp. A display that is
  // locked to 30 frames (battery saver) looks slow as well, so every cut is a trial: no gain, full size again.
  function budget(dt) {
    avg += (dt - avg) * 0.12;
    if (trial) {
      if (++trial.n < 24) return;
      const helped = avg < trial.avg * 0.85; stage.scale = trial.scale * (helped ? 0.78 : 1); if (helped) stage.cap = stage.scale; else limit = Math.max(limit, trial.avg * 1.4);
      trial = null; slow = quick = 0; return;
    }
    if (dt > limit) { slow++; quick = 0; } else { quick++; slow = Math.max(0, slow - 0.5); }
    if (slow > 14 && stage.scale > 0.4 * base()) { trial = { n: 0, avg, scale: stage.scale }; stage.scale *= 0.6; }
    if (quick > 600 && stage.scale < Math.min(base(), (stage.cap || 1) * 1.1)) { stage.scale = Math.min(base(), stage.scale * 1.1); quick = 0; }
  }
  const base = () => Math.min(1, 1280 / Math.max(1, canvas.width));
  function frame(now) {
    raf = 0; if (!visible || document.hidden || !stage) return;
    const calm = !player.playing && go.to < 0 && now - active > 1500 && s.hit < 0.01 && Math.abs(vel) < 0.01;
    if (!reduce.matches || go.to >= 0) wake();
    if (calm && now - lastDraw < 30) return; // 30 fps are plenty while nobody touches it
    const gap = Math.min(100, now - last), dt = gap / 1000; last = now; if (!calm && now - lastDraw < 80) budget(now - lastDraw); lastDraw = now;
    const lv = player.levels(), still1 = reduce.matches;
    if (!still1) s.t += dt;
    s.play += ((player.playing && !player.busy ? 1 : 0) - s.play) * Math.min(1, dt * 3.5);
    [s.bass, s.mid, s.hi] = still1 ? [0, 0, 0] : lv; s.beat += still1 ? 0 : dt * (s.bass * 2.4 + 0.25) * s.play;
    s.hit = still1 ? 0 : s.hit * Math.exp(-dt * 3.2);
    lv.forEach((v, i) => { slow3[i] += (v - slow3[i]) * Math.min(1, dt * 5); });
    s.kick = still1 ? 0 : Math.max(s.kick * Math.exp(-dt * 9), Math.min(1, Math.max(0, lv[0] - slow3[0]) * 2.6) * s.play); s.hat = still1 ? 0 : Math.max(s.hat * Math.exp(-dt * 16), Math.min(1, Math.max(0, lv[2] - slow3[2]) * 3) * s.play);
    { const def = lib.POSTERS[items[shown].id], d = def && def.drop, on = d && player.playing && player.cur === items[shown], pt = on ? player.el.currentTime - d : 1e3; s.dt = on && pt >= 0 && !still1 ? pt : 1e3; const b = on && pt < 0 && !still1 ? Math.max(0, 1 + pt / Math.min(3, d)) : 0; s.build += (b * b - s.build) * Math.min(1, dt * (b ? 6 : 14)); }
    const r = sheet.getBoundingClientRect(), H = innerHeight; const target = Math.min(1, Math.max(0, (H - r.top) / (H + r.height)));
    s.scroll = still1 ? 0.5 : s.scroll + (target - s.scroll) * Math.min(1, dt * 9);
    const dy = scrollY - scrollY0; scrollY0 = scrollY; vel += (Math.max(-1, Math.min(1, dy / Math.max(gap, 8) / 3)) - vel) * Math.min(1, dt * 7); s.speed = still1 ? 0 : vel;
    const ease = Math.min(1, dt * 6), near = still1 ? 0 : 1;
    s.mx += (mx * near - s.mx) * ease; s.my += (my * near - s.my) * ease; s.hov += ((over ? near : 0) - s.hov) * Math.min(1, dt * 5);
    for (let n = 0; n < 2; n++) { const q = dt / 2, hx = mx * near, hy = my * near; s.svx += ((hx - s.spx) * 60 - s.svx * 3.2) * q; s.svy += ((hy - s.spy) * 60 - s.svy * 3.2) * q; s.spx += s.svx * q; s.spy += s.svy * q; }
    // the lens trails the mouse a little; how far it trails is how hard it drags the picture
    const px = over ? (mx + 1) / 2 - s.lx : 0, py = over ? (my + 1) / 2 - s.ly : 0, pull = (v) => Math.max(-0.05, Math.min(0.05, v * 0.4)) * near;
    s.lx += px * Math.min(1, dt * 9); s.ly += py * Math.min(1, dt * 9); s.vx += (pull(px) - s.vx) * Math.min(1, dt * 10); s.vy += (pull(py) - s.vy) * Math.min(1, dt * 10);
    if (go.to >= 0 && !go.drag) {
      if (go.goal === 1 && !canDraw(go.to)) { if (!go.wait) go.wait = now; if (now - go.wait > 2500) { go.wait = 0; showStill(go.to); root.classList.remove('is-live'); settle(go.to); } }
      else { go.wait = 0; go.k += (go.goal ? 1 : -1.6) * dt / 0.85; if (go.k >= 1) settle(go.to); else if (go.k <= 0) { go.to = -1; go.k = 0; } }
    }
    if (canDraw(cur)) {
      const e = go.k * go.k * (3 - 2 * go.k), to = go.to >= 0 && canDraw(go.to) ? items[go.to].id : null;
      stage.draw(items[cur].id, s, to, go.drag ? go.k : e, go.dir);
      if (!root.classList.contains('is-live')) root.classList.add('is-live');
    } else if (reduce.matches) setTimeout(wake, 200);
    progress();
  }
  function wake() { if (!raf && visible && stage) raf = requestAnimationFrame(frame); }
  function progress() {
    const it = items[shown], on = player.cur && player.cur.id === it.id, d = (on && player.el.duration) || 0, t = on ? player.el.currentTime : 0;
    const k = d ? (t / d).toFixed(4) : 0; if (k !== progress.k) { progress.k = k; root.style.setProperty('--up-pos', k); $('[data-up-time]').textContent = d ? `${fmt(t)} / ${fmt(d)}` : ''; }
    root.style.setProperty('--up-bass', s.bass.toFixed(2));
  }
  player.el.addEventListener('timeupdate', progress);

  label(); progress();
  try { lib = combine(await import(cfg.posters), cfg.real && await import(cfg.real)); stage = new Stage(canvas, lib, cfg.assets); } catch (e) { console.info('[ultrapink] still posters only:', e.message); stage = null; }
  if (stage) {
    canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); stage = null; root.classList.remove('is-live'); showStill(cur); });
    size(); stage.scale = base(); new ResizeObserver(() => { size(); if (stage) { stage.scale = Math.min(stage.cap || 1, base()); active = performance.now(); wake(); } }).observe(sheet);
    preload();
  }
  new IntersectionObserver((en) => { visible = en[0].isIntersecting; last = performance.now(); if (visible) { preload(); wake(); } }, { rootMargin: '80px' }).observe(sheet);
  addEventListener('scroll', () => { active = performance.now(); wake(); }, { passive: true });
  document.addEventListener('visibilitychange', () => { last = performance.now(); wake(); });
  document.addEventListener('shopify:block:select', (e) => { const i = thumbs.indexOf(e.target); if (i >= 0) jump(i, i > cur ? 1 : -1, false); });
  document.addEventListener('shopify:section:unload', (e) => { if (e.target.contains(root)) { player.pause(); visible = false; } });
}
