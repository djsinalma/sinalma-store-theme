// ultrapink · the 11 posters (one per track) for the homepage slider (sections/sa-ultrapink.liquid).
// Every poster = a "scene" shader (3D / photo artwork), a "print" shader (type, colour, print effects)
// and a type layout drawn on a canvas, so the lettering can melt, slice and hide behind the artwork.
//
// Live inputs in every shader:
//   uBox the 16:9 sheet inside the canvas (x, y, width, height, 0..1): lettering stays inside it, the artwork runs on to the canvas edges
//   uT time · uS page scroll 0..1 (0.5 = poster centred) · uV scroll speed -1..1 · uM pointer -1..1
//   uHov 0..1 a mouse is over the poster (artwork leans towards it, lettering leans the other way) · uL where it is (canvas 0..1) and how fast it moves
//   uPlay 0..1 song is playing · uBass/uMid/uHi music levels · uBeat music-driven clock · uHit tap impulse 1 -> 0
// Type layers: texture channels r (headline), g and b (secondary), each 0..1.

const COMMON = `#version 300 es
precision highp float;
uniform vec2 uRes; uniform vec4 uBox; uniform float uT,uS,uV,uPlay,uBass,uMid,uHi,uBeat,uHit; uniform vec2 uM,uTap; uniform float uHov; uniform vec4 uL;
uniform sampler2D uPh; out vec4 o;
const vec3 INK=vec3(.071), PINK=vec3(.988,.016,.549), HOT=vec3(1.,.22,.66), ROSE=vec3(1.,.62,.84), MILK=vec3(.985,.945,.965),
  WINE=vec3(.36,.0,.20), GREY=vec3(.537), CYAN=vec3(0.,.878,1.);
//ACCENT
#define PI 3.14159265
#define EX (uBox.x/uBox.z) // how far the artwork runs on beside the sheet, in sheet widths
#define sat(x) clamp(x,0.,1.)
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
float h11(float p){p=fract(p*.1031);p*=p+33.33;p*=p+p;return fract(p);}
float h21(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec2 h22(vec2 p){float n=h21(p);return vec2(n,h21(p+n+17.7));}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*ns(p);p=rot(.6)*p*2.03;a*=.5;}return s;}
float smin(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return min(a,b)-h*h*k*.25;}
float smax(float a,float b,float k){return -smin(-a,-b,k);}
float cap2(vec2 p,vec2 a,vec2 b,float r,float s){vec2 q=p-a,d=b-a;float h=sat(dot(q,d)/dot(d,d));return length(q-d*h)-mix(r,s,h);}
float cap3(vec3 p,vec3 a,vec3 b,float r,float s){vec3 q=p-a,d=b-a;float h=sat(dot(q,d)/dot(d,d));return length(q-d*h)-mix(r,s,h);}
float box3(vec3 p,vec3 b,float r){vec3 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.)-r;}
float torus(vec3 p,float R,float r){return length(vec2(length(p.xy)-R,p.z))-r;}
float aa(float d){return sat(.5-d/fwidth(d));}
float line(float v,float w){float f=fwidth(v);return smoothstep(w+f,w-f,abs(v));}
// pink photo studio the chrome reflects: soft boxes, a hard horizon and one cyan strip
vec3 studio(vec3 d){
  vec3 c=d.y>0.?mix(MILK,mix(PINK,INK,smoothstep(.45,1.,d.y)),smoothstep(.0,.5,d.y))
              :mix(INK*.5,mix(PINK*.75,ROSE,smoothstep(-.6,-1.,d.y)),smoothstep(-.06,-.75,d.y));
  float a=atan(d.x,d.z);
  c=mix(c,MILK*1.25,smoothstep(.10,.06,abs(abs(a)-1.05))*smoothstep(-.35,-.2,d.y)*smoothstep(.85,.7,d.y));
  c=mix(c,INK*.4,smoothstep(.07,.03,abs(abs(a)-.62))*smoothstep(-.1,.1,d.y)*.8);
  c=mix(c,ACC*1.1,smoothstep(.16,.02,abs(a-2.0))*smoothstep(.7,.2,abs(d.y)));
  return c;}
// soft studio for glossy balloons and polished metal: big light panels, no hard horizon, the accent as a rim light
vec3 soft(vec3 d){float y=d.y;
  vec3 c=mix(WINE*.8,PINK,smoothstep(-.9,-.1,y));c=mix(c,ROSE,smoothstep(-.15,.35,y));c=mix(c,HOT*.8,smoothstep(.45,.95,y));
  float a=atan(d.x,-d.z);
  c=mix(c,vec3(1.35,1.28,1.32),smoothstep(.34,.24,abs(a+.75))*smoothstep(.02,.16,y)*smoothstep(.86,.72,y));
  c=mix(c,MILK*1.15,smoothstep(.12,.06,abs(a-1.0))*smoothstep(-.45,-.25,y)*smoothstep(.75,.6,y));
  c=mix(c,INK*.6,smoothstep(.5,.2,abs(y+.12))*smoothstep(.75,.35,abs(a-.12))*.55);
  c=mix(c,ACC*1.15,smoothstep(.34,.10,abs(a-1.75))*smoothstep(.85,.4,abs(y)));
  return c;}
// glossy balloon skin: soft wrap light, saturated shade, clear coat
vec3 balloon(vec3 col,vec3 shade,vec3 n,vec3 rd,float ao){
  float k=sat(.52+.62*dot(n,normalize(vec3(-.45,.75,-.55))));vec3 c=mix(shade,col,smoothstep(.0,.72,k));c=mix(c,mix(col,vec3(1.),.35),smoothstep(.72,1.05,k)*.6);
  float f=pow(1.-sat(-dot(n,rd)),4.);vec3 r=reflect(rd,n),e=soft(r);
  c=c*mix(.45,1.,ao)+e*(.06+.55*f)*mix(.5,1.,ao);
  float a=atan(r.x,-r.z);c+=vec3(1.)*smoothstep(.30,.20,abs(a+.75))*smoothstep(.10,.2,r.y)*smoothstep(.78,.68,r.y)*.75;
  c+=ACC*.55*pow(sat(1.+dot(n,rd)),2.5)*smoothstep(.1,.9,n.x);return c;}
vec3 chrome(vec3 n,vec3 rd,vec3 tint,float ao){vec3 e=soft(reflect(rd,n));float f=pow(1.-sat(-dot(n,rd)),4.);e=mix(e,smoothstep(vec3(0.),vec3(1.1),e),.8);return mix(e*tint,MILK*1.1,f*.6)*mix(.35,1.,ao);}
// four-pointed sparkle
float spark(vec2 g){g=abs(g);return pow(g.x,.55)+pow(g.y,.55)-1.;}
vec3 irid(float t){return mix(mix(PINK,ROSE,.5+.5*cos(6.283*t)),mix(MILK,CYAN,.35+.35*cos(6.283*(t*1.7+.3))),.5+.5*cos(6.283*(t*.8+.55)));}
`;
const MARCH = (steps, far, k = '1.') => `
vec3 nrm(vec3 p){vec2 e=vec2(1,-1)*.0015;return normalize(e.xyy*map(p+e.xyy)+e.yyx*map(p+e.yyx)+e.yxy*map(p+e.yxy)+e.xxx*map(p+e.xxx));}
float occ(vec3 p,vec3 n){float a=0.;for(int i=1;i<5;i++){float h=.05*float(i);a+=(h-map(p+n*h))/float(i);}return sat(1.-a*3.2);}
float march(vec3 ro,vec3 rd,float t){for(int i=0;i<${steps};i++){float d=map(ro+rd*t);if(d<.0012*t)return t;t+=d*${k};if(t>${far})break;}return -1.;}
`;
// Under the mouse the artwork comes a little closer and slides along; the zoom keeps its edges outside the canvas. Without a mouse nothing changes.
const SCENE_MAIN = `
void main(){vec2 g=(gl_FragCoord.xy/uRes-.5)/(1.+.05*uHov)+.5-.022*uM*uHov;vec2 uv=(g-uBox.xy)/uBox.zw,p=(uv*2.-1.)*vec2(1.77778,1.);o=scene(p,uv);}`;
const PRINT_HEAD = `
uniform sampler2D uSc,uTy; uniform float uGrain;
vec4 S0(vec2 u){return texture(uSc,clamp(uBox.xy+u*uBox.zw,.001,.999));}
vec4 S(vec2 u){vec2 t=1./vec2(textureSize(uSc,0))/uBox.zw;vec3 w=vec3(.3,.55,.15);vec4 M=S0(u);
  float a=dot(S0(u+vec2(-t.x,t.y)).rgb,w),b=dot(S0(u+t).rgb,w),c=dot(S0(u-t).rgb,w),d=dot(S0(u+vec2(t.x,-t.y)).rgb,w),m=dot(M.rgb,w);
  float lo=min(m,min(min(a,b),min(c,d))),hi=max(m,max(max(a,b),max(c,d)));if(hi-lo<.06)return M;
  vec2 v=vec2(-((a+b)-(c+d)),(a+c)-(b+d));v=clamp(v/(min(abs(v.x),abs(v.y))+max((a+b+c+d)*.03,.008)),-6.,6.)*t;
  vec4 A=.5*(S0(u-v*.1667)+S0(u+v*.1667)),B=A*.5+.25*(S0(u-v*.5)+S0(u+v*.5));float l=dot(B.rgb,w);return l<lo||l>hi?A:B;}
vec3 T(vec2 u){u+=vec2(.008,.010)*uM*uHov;vec2 a=step(0.,u)*step(u,vec2(1.));return texture(uTy,u).rgb*a.x*a.y;}
float R(vec2 u){return T(u).r;}
`;
const PRINT_MAIN = `
void main(){vec2 g0=gl_FragCoord.xy/uRes,d=(g0-uL.xy)*vec2(uRes.x/uRes.y,1.);float lens=exp(-dot(d,d)*16.);
  g0-=lens*(uL.zw+(g0-uL.xy)*.14*uHov); // liquid lens: swells under the mouse and is dragged along with it
  vec2 uv=(g0-uBox.xy)/uBox.zw,p=(uv*2.-1.)*vec2(1.77778,1.);
  vec3 c=print(uv,p);
  float l=dot(c,vec3(.3,.6,.1)), g=h21(gl_FragCoord.xy*uGrain+fract(floor(uT*14.)*.137)*913.)-.5;
  float g2=ns(gl_FragCoord.xy*uGrain*.55+floor(uT*14.)*7.3)-.5;
  c+=(g*.12+g2*.07)*GRAIN*(.55+.45*smoothstep(1.,.35,l));
  o=vec4(sat(c),1.);}`;

const head = (p) => COMMON.replace('//ACCENT', `const vec3 ACC=vec3(${p.accent.map((v) => v.toFixed(3)).join()});`);
export const scene = (p) => head(p) + p.scene + SCENE_MAIN;
export const print = (p) => head(p) + `#define GRAIN ${(p.grain ?? 1).toFixed(2)}\n` + PRINT_HEAD + p.print + PRINT_MAIN;

// ---- type helpers -------------------------------------------------------------------------
// Layouts are written for a 1600 x 900 sheet. sm = small screen: less and larger small print.
const F = { grotesk: 'UP Grotesk', jp: 'UP JP', kr: 'UP KR' };
// Headlines: one voice for the whole album. Heavy grotesk, set tight, like on 'dildo of consequences'.
const H = (d, l, str, x, y, s = 262, o = {}) => d.t(l, str, x, y, s, F.grotesk, { track: -0.055, ...o });
const frame = (d, n, opt = {}) => {
  const l = opt.layer || 'g', s = d.sm ? 40 : 23, m = d.sm ? 44 : 40, f = F.grotesk;
  d.t(l, 'sin alma', 1600 - m, m, s, f, { align: 'right', base: 'top' });
  if (!opt.noFoot) d.t(l, `${n}/11`, m, 900 - m, s, f, { base: 'bottom' });
  if (!d.sm) {
    if (!opt.noMid) d.t(l, opt.mid || 'the album', 800, m, s, f, { align: 'center', base: 'top' });
    if (!opt.noFoot) d.t(l, opt.foot ?? 'no labels, no genres', 800, 900 - m, s, f, { align: 'center', base: 'bottom' });
  }
};

export const POSTERS = {
  // 01 ------------------------------------------------------------------------------------------
  'want-u-so-badly': {
    accent: [1, .20, .05],
    photo: 'openair', mirror: true, grain: .35,
    type(d) { H(d, 'r', 'want u', 40, 318); H(d, 'r', 'so', 40, 538); H(d, 'r', 'badly', 40, 758); frame(d, '01', { foot: 'next stop: your place' }); },
    scene: `
float beat(){float t=fract(uT*.95);return (exp(-t*9.)+.65*exp(-abs(t-.24)*14.))*(1.-.6*uPlay)+uPlay*uBass*1.1+uHit*.9;}
float heart2(vec2 p){p.x=abs(p.x);p.y+=.55;if(p.y+p.x>1.)return sqrt(dot(p-vec2(.25,.75),p-vec2(.25,.75)))-.35355;
  vec2 a=p-vec2(0.,1.),b=p-.5*max(p.x+p.y,0.);return sqrt(min(dot(a,a),dot(b,b)))*sign(p.x-p.y);}
float gB;
// the picture is zoomed a little so the crane has room for the heart on its hook
vec2 ph(vec2 uv){return (uv-vec2(.80,.0))/(1.12+.012*gB*uPlay)+vec2(.80+(uS-.5)*.05+.006*uM.x,.0);}
float map(vec3 p){float b=.50*(1.+.095*gB);p/=b;
  p.xz*=rot(sin(uT*.6)*.42+uM.x*.5+(uS-.5)*2.2);p.xy*=rot(-.16+.07*sin(uT*.8));
  float R=length(p);if(R>1.75)return (R-1.55)*b;
  // cube-root form of the algebraic heart: no flat spot at the waist, so no crease
  float q=p.x*p.x+p.y*p.y+2.25*p.z*p.z-1.,k=pow(p.x*p.x+.1125*p.z*p.z+.0004,1./3.),w=p.y/(3.*k*k);
  vec3 g=vec3(2.*p.x*(1.-w),2.*p.y-k,p.z*(4.5-.225*w));return clamp((q-p.y*k)/(length(g)+.25),-.3,.3)*b*.7;}
${MARCH(90, '6.')}
vec4 scene(vec2 p,vec2 uv){
  gB=beat();float sw=.055*sin(uT*.9)*(1.+.6*uPlay)+.10*uHit*sin(uT*9.);
  // the hook follows the crane, the heart swings below it
  vec2 J=vec2((.865-(uS-.5)*.056-.5)*3.5556,.655),hc=J+rot(sw)*vec2(0.,-.70),q=p-hc;
  vec2 u=ph(uv);
  // the crowd jumps on the bass, every row a little later
  float row=smoothstep(.215,.04,u.y);u.y-=row*(.004+.020*uBass*uPlay+.02*uHit)*(.5+.5*sin(uT*7.5+u.x*62.+u.y*40.));u.x+=row*.0025*sin(uT*2.1+u.y*50.);
  // clouds drift, the crane stands still
  float sky=smoothstep(.40,.54,u.y)*smoothstep(.68,.56,u.x);u+=sky*vec2(.012*sin(uT*.16),.004*sin(uT*.21+u.x*5.));
  vec3 c=textureLod(uPh,u,0.).rgb;
  c=mix(c,c*c*(3.-2.*c),.35);
  // coloured smoke rolls over the heads
  float sm=fbm(vec2(p.x*1.5-uT*.10,p.y*2.6-uT*.16))*.65+fbm(vec2(p.x*3.4+uT*.13,p.y*5.-uT*.30))*.35;float band=smoothstep(-.80,-.56,p.y)*smoothstep(.12+.25*uBass*uPlay,-.50,p.y);
  c=mix(c,mix(PINK,vec3(1.,.78,.90),smoothstep(.40,.72,sm)),smoothstep(.34,.74,sm)*band*(.62+.25*uPlay));
  // the sun burns behind the heart
  vec2 so=vec2(((.80-.80-(uS-.5)*.05)*1.12+.80-.5)*3.5556,.355),g0=p-so;float sd=length(g0),sa_=atan(g0.y,g0.x);
  float ray=.6+.4*sin(sa_*9.+uT*.25)*sin(sa_*5.-uT*.17);c+=vec3(1.,.72,.42)*(exp(-sd*2.6)*.42*ray+exp(-sd*7.)*.5)*(1.+.7*gB*uPlay);
  // steel cable
  {vec2 e=hc+rot(sw)*vec2(0.,.26)-J,w=p-J;float h=sat(dot(w,e)/dot(e,e));c=mix(c,vec3(.07,.05,.06),smoothstep(.0085,.0055,length(w-e*h)));}
  // every beat sends a heart outwards
  for(int i=0;i<3;i++){float t=fract(uT*.32+uBeat*.10+float(i)/3.);float h=heart2(q/(.75+t*1.9)*vec2(.92,.92)-vec2(0.,.06))*(.75+t*1.9);c=mix(c,i==1?ACC:PINK,smoothstep(.012,.006,abs(h))*(1.-t)*(1.-t)*.75);}
  // sparks
  for(int i=0;i<30;i++){float f=float(i),h=h11(f*5.3+.7),k=h11(f*2.1+3.);float t=fract(uT*(.22+.35*h)+uBeat*.22+k);
    float an=6.2832*k+f+.25*sin(uT+f);float R=.38+pow(t,.65)*(1.0+.7*h)*(1.+.35*uHit);vec2 D=vec2(cos(an),sin(an)),g=q-D*R-vec2(0.,-.35*t*t);
    float u=dot(g,D),v=dot(g,vec2(-D.y,D.x)),L=.06+.13*(1.-t);float s=smoothstep(.0095,.004,abs(v)*(1.+3.*smoothstep(0.,-L,u)))*smoothstep(-L,0.,u)*smoothstep(.006,.0,u);
    c=mix(c,mix(h>.5?ACC:PINK,MILK*1.15,smoothstep(-L*.4,0.,u)),s*sqrt(1.-t)*(.8+.2*uPlay+uHit));}
  float m=0.;vec3 S0=c;
  // sparkles behind and in front of the heart
  vec3 ro=vec3(0.,0.,-3.4),rd=normalize(vec3(q,2.75));float t=march(ro,rd,2.);vec3 hrt=c;float hit=0.;
  
  if(t>0.){vec3 P=ro+rd*t,n=nrm(P);hrt=balloon(mix(PINK,ACC,.42+.35*n.x),WINE*1.1,n,rd,1.);hit=1.;}
  for(int i=0;i<22;i++){float f=float(i),h=h11(f*7.7+1.),w=uT*(.35+.25*h)+f*2.399+uBeat*.25;float dep=sin(w);
    vec2 o=vec2(cos(w)*(.72+.35*h),(h11(f+4.)-.5)*1.45+.10*sin(w*1.7));float z0=(.085+.14*h*h)*(1.+.30*dep)*(.55+.45*sin(uT*2.6+f*4.))*(1.+.5*gB*h);
    if(dep<0.&&hit>.5)continue;vec2 g=(q-o)/max(z0,.004);g*=rot(.25*sin(uT+f));if(dot(g,g)>1.2)continue;float e=spark(g);float al=smoothstep(.05,-.05,e);
    vec3 k=mix(MILK*1.1,h>.55?ACC:PINK,smoothstep(-.55,.0,e)*.75);if(dep>0.&&hit>.5)hrt=mix(hrt,k,al);else{c=mix(c,k,al);m=max(m,al);}}
  if(hit>.5){c=hrt;m=1.;}
  return vec4(c,m);}`,
    print: `
vec3 print(vec2 uv,vec2 p){
  vec4 s=S(uv);vec3 c=s.rgb;vec2 c0=vec2(.80,.60);float k=.03+.10*abs(uV)+.04*uBass*uPlay+.07*uHit,sm=0.;
  for(int i=1;i<14;i++){float f=float(i)/13.;sm+=R(c0+(uv-c0)*(1.-k*f*1.6))*(1.-f);}
  float t=R(uv);c=mix(c,PINK,sat(sm/2.6)*(1.-t)*(1.-s.a));c=mix(c,MILK,t*(1.-s.a));
  float g=T(uv).g;c*=1.-.35*smoothstep(.86,1.,uv.y)-.35*smoothstep(.14,.0,uv.y);c=mix(c,MILK,g);return c;}`,
  },

  // 02 ------------------------------------------------------------------------------------------
  'dildo-of-consequences': {
    accent: [.78, 1, 0],
    type(d) {
      const g = F.grotesk, o = { track: -0.055 };
      d.t('r', 'dildo of', 40, 318, 262, g, { ...o });
      d.t('r', 'conse', 40, 538, 262, g, { ...o });
      d.t('r', 'quences', 40, 758, 262, g, { ...o });
      // Y2K dialog with the quote: g = window paper, b = window ink
      const w = d.sm ? 600 : 500, h = d.sm ? 262 : 262, x = 1600 - w - (d.sm ? 44 : 70), bh = d.sm ? 54 : 42, y = d.sm ? 330 : 455, s = d.sm ? 46 : 36;
      d.raw((q) => { q.globalCompositeOperation = 'source-over'; q.fillStyle = '#000'; q.fillRect(x, y, w, h); }); // the window covers the headline
      d.rect('g', x, y, w, h); d.rect('b', x, y, w, bh); d.rect('r', x + 4, y + 4, w - 8, bh - 8); // r inside the window = title bar in the accent colour
      d.frame('b', x, y, w, h, 4);
      const ty = y + (d.sm ? 118 : 96);
      ['The dildo of', 'consequences rarely', 'arrives lubricated.'].forEach((l, i) => d.t('b', l, x + 28, ty + i * s * 1.06, s, g, { track: -0.03 }));
      if (!d.sm) { d.frame('b', x + 28, y + h - 58, 110, 38, 3); d.t('b', 'OK', x + 83, y + h - 31, 22, g, { align: 'center' }); d.frame('b', x + 152, y + h - 58, 150, 38, 3); d.t('b', 'OK, but pink', x + 227, y + h - 32, 20, g, { align: 'center' }); }
      const m = d.sm ? 44 : 40, fs = d.sm ? 40 : 23;
      d.t('r', 'sin alma', 1600 - m, m, fs, g, { align: 'right', base: 'top' });
      if (!d.sm) { d.t('r', 'the album', 800, m, fs, g, { align: 'center', base: 'top' }); d.t('r', '02/11', m, 900 - m + 6, fs, g, { base: 'bottom' }); }
    },
    scene: `
float gM;
vec3 bend(vec3 p){float k=.28*sin(uT*1.3)+.45*uHit*sin(uT*22.)+.35*uBass*uPlay*sin(uBeat*2.)+uV*.8;p.xy*=rot(k*(p.y+1.)*.35);return p;}
float map(vec3 q){
  vec3 p=q-vec3(.74,-.06,0.)/1.;p.xy*=rot(-.22+.1*uM.x);p.xz*=rot(uT*.35+uS*5.);p=bend(p);
  float sq=1.+.06*sin(uT*2.6)+.12*uBass*uPlay;p.y/=sq;p.xz*=sqrt(sq);
  // a stack of inflated beads
  float d=length(p-vec3(0.,-.72,0.))-.40;
  d=smin(d,length(p-vec3(0.,-.22,0.))-.31,.10);d=smin(d,length(p-vec3(0.,.20,0.))-.27,.09);
  d=smin(d,length(p-vec3(0.,.56,0.))-.23,.08);d=smin(d,length((p-vec3(0.,.86,0.)))-.19,.08);
  gM=0.;
  vec3 a=p-vec3(0.,-.02,0.);a.yz*=rot(1.35+.2*sin(uT));float t1=torus(a,.52,.055);
  vec3 b=p-vec3(0.,.42,0.);b.yz*=rot(1.75+.25*sin(uT*1.2));float t2=torus(b,.42,.035);
  float t=min(t1,t2);
  for(int i=0;i<4;i++){float f=float(i),w=uT*(.4+.1*f)+f*1.7+uBeat*.4;t=min(t,length(p-vec3(cos(w)*(.75+.1*f),-.7+f*.5+.1*sin(w*2.),sin(w)*.7))-.07-.03*sin(f*5.));}
  if(t<d){d=t;gM=1.;}return d*.85;}
${MARCH(64, '7.')}
vec4 scene(vec2 p,vec2 uv){
  vec2 q=p-vec2(.74,-.05);float a=atan(q.y,q.x),r=length(q);
  vec3 c=mix(ROSE,vec3(1.,.80,.92),smoothstep(1.6,.1,r));
  float ray=smoothstep(-.06,.06,sin(a*22.+uT*.25+uBeat*.3+r*(1.5*sin(uT*.2)+uS*4.-2.)));
  c=mix(c,mix(HOT,ROSE,smoothstep(.2,1.9,r)),ray*.55);
  vec3 ro=vec3(0.,0.,-4.2),rd=normalize(vec3(p,2.6*1.0));float m=0.;
  rd=normalize(vec3(p*.68,2.6));
  float t=march(ro,rd,2.6);
  if(t>0.){vec3 P=ro+rd*t;map(P);float mt=gM;vec3 n=nrm(P),rf=reflect(rd,n);float f=pow(1.-max(dot(n,-rd),0.),4.);
    vec3 e=studio(rf);
    if(mt>.5)c=e*mix(vec3(1.),ROSE,.3);
    else{float df=.55+.45*dot(n,normalize(vec3(-.5,.8,-.6)));c=mix(WINE*1.3,PINK*1.12,smoothstep(.05,.75,df));
      c+=ROSE*.25*pow(sat(1.+dot(n,rd)),2.);c=mix(c,e,.16+.5*f);
      c+=pow(sat(dot(rf,normalize(vec3(-.5,.75,-.45)))),60.)*1.3;c+=pow(sat(dot(rf,normalize(vec3(.8,.2,-.4)))),90.)*CYAN*.8;}
    m=1.;}
  return vec4(c,m);}`,
    print: `
vec3 print(vec2 uv,vec2 p){
  vec4 s=S(uv);vec3 c=s.rgb;
  // headline squashes like rubber
  vec2 u=uv;float w=sin(uv.y*9.+uT*2.)*(.002+.012*uBass*uPlay+.02*uHit+.02*abs(uV));u.x+=w;
  float t=R(u)*(1.-T(u).g);c=mix(c,INK,t*(1.-s.a));
  // on the gloss the letters show up as a pink reflection
  c=mix(c,c*vec3(.55,.2,.4),R(u+vec2(.03,.01))*(1.-T(u+vec2(.03,.01)).g)*s.a*.35);
  // the dialog cascades like a crashed desktop when you tap / play
  float n=6.*max(uPlay*.75,uHit);
  for(int i=6;i>=0;i--){float f=float(i);float on=i==0?1.:sat(n-f+1.);if(on<.01)continue;
    vec2 v=uv-vec2(-.021,.034)*f*(1.+.15*sin(uT*1.5+f));if(i>0)v.y+=.01*uBass*sin(uBeat*2.+f);
    vec3 k=T(v);c=mix(c,i==0?MILK:mix(MILK,ROSE,.25*f/2.),k.g*on);float bar=k.r*k.g*k.b;vec3 ik=i%2==0?INK:PINK;c=mix(c,ik,k.b*on);c=mix(c,i%2==0?ACC:PINK,bar*on);}
  // digital confetti: checker blocks
  vec2 g=floor(vec2(uv.x*64.,uv.y*36.));float b=step(.988-.02*uHi*uPlay,h21(floor(g/3.)+floor(uT*1.4)))*mod(g.x+g.y,2.)*step(.1,uv.y)*step(uv.y,.9)*(1.-T(uv).g);
  c=mix(c,INK,b*(1.-s.a));
  return c;}`,
  },

  // 03 ------------------------------------------------------------------------------------------
  'drifting-away': {
    accent: [.62, 1, .12], photo: 'platz', mirror: true, grain: .5,
    type(d) { H(d, 'r', 'drifting', 1560, 318, 262, { align: 'right' }); [...'away'].reduce((x, c, i) => { H(d, 'b', c, x, 540); return x + [142, 214, 142, 140][i] ; }, 730); frame(d, '03', { mid: 'weightless', foot: 'no signal up here' }); },
    scene: `
float gI;vec3 gQ;
// festival beach balls, batted up again on every beat
vec4 ball(int i){float t=uT*.5+uBeat*.5,f=float(i),h=abs(sin(t*1.5708+f*1.3)),up=(uS-.5)*.8;h=h*(.06+.08*uPlay)+.16*uHit;
  return i==0?vec4(1.86+.06*sin(uT*.5),-1.12+h+up*.4,0.,.56):i==1?vec4(1.10+.08*sin(uT*.4+1.),-1.95+h*1.8+up,2.6,.56):i==2?vec4(-1.35+.15*sin(uT*.3+2.),4.05-h*2.+up*1.5,6.5,.56):vec4(5.0+.2*sin(uT*.35+4.),-3.9+h*3.+up*2.,8.,.56);}
float map(vec3 w){float d=1e3;for(int i=0;i<4;i++){vec4 B=ball(i);vec3 p=w-B.xyz;float f=float(i),L=length(p);if(L>B.w+.3){d=min(d,L-B.w);continue;}
    p.xy*=rot(.55+f*1.1+uT*.22+uBeat*.10);p.yz*=rot(.75+f*.6+uT*.31+uM.y*.3);p.xz*=rot(uT*.2+f+uM.x*.5);
    float a=atan(p.z,p.x),r=length(p.xz)/L;float b=L-B.w+.012*pow(abs(cos(a*3.)),18.)*smoothstep(.15,.6,r)*r;
    if(b<d){d=b;gI=a;gQ=p/B.w;}}
  return d*.9;}
${MARCH(80, '26.')}
const vec3 DEEP=vec3(.018,.105,.060),SEA=vec3(.115,.330,.085),NIGHT=vec3(.008,.050,.030);
vec3 skin(vec3 P,vec3 rd){map(P);float a=gI;vec3 q=gQ,n=nrm(P);
  float v=a/6.2832*6.+.5,e=min(fwidth(v),.12),k=fract(v),id=mod(floor(v),6.);
  vec3 W=vec3(1.,.985,.97),A=id<1.||id==3.?PINK:id==1.?vec3(1.,.86,.04):id==4.?vec3(0.,.70,.95):W;if(id==2.||id==5.)A=W;if(id==3.)A=vec3(1.,.34,.05);
  float cap=smoothstep(.0,.012,length(q.xz)-.24);vec3 col=mix(q.y>0.?W:PINK,A,cap);
  float weld=smoothstep(.022+e,.008,min(k,1.-k))*cap+smoothstep(.022,.010,abs(length(q.xz)-.24));
  float w=min(col.r,min(col.g,col.b));vec3 sh=mix(col*col*.50,vec3(.50,.66,.58),smoothstep(.5,.95,w));
  // inflation valve
  float va=length(vec2((k-.5)*length(q.xz),q.y-.62));if(id==1.)col=mix(col,W,smoothstep(.055,.045,va));
  vec3 c=balloon(col,sh,n,rd,1.);return mix(c,c*.72+.10,weld*.55);}
// the hypnotic sea, now poured into the sky
vec4 waves(vec2 p,vec2 c){
  vec2 g=p+vec2(.13*sin(p.y*2.3+uT*.5)+.05*sin(p.y*5.1-uT*.7),.13*sin(p.x*2.1-uT*.4)+.05*sin(p.x*4.3+uT*.6));
  float D=length(g-c);D=smin(D,length(g-vec2(1.75,1.15))*1.15,.9);D=smin(D,length(g-vec2(-.95,.62))*1.1,.7);D=smin(D,length(g-vec2(-.1,-1.7))*1.3,.7);
  float v=D*4.6-uT*.45-uBeat*.6+.30*sin(atan(g.y-c.y,g.x-c.x)*3.+uT*.3)*(1.+uBass*uPlay),e=min(fwidth(v),.5);
  float k=fract(v);bool o=mod(floor(v),2.)<1.;float A=o?0.:1.;float w=mix(A,1.-A,smoothstep(1.-2.*e-.01,1.,k));
  return vec4(mix(DEEP,SEA,w)*(1.+.16*(k-.5)),w);}
vec4 scene(vec2 p,vec2 uv){
  vec3 ro=vec3(0.,0.,-3.),rd=normalize(vec3(p,2.05));vec4 P0=ball(0);vec2 bc=P0.xy*2.05/3.;
  // the evening at Mariannenplatz, wide; alpha: a third = sky, two thirds = leaves, one = climber, lamp and signs
  vec2 sh=vec2(.006*uM.x,(uS-.5)*-.022),u=(uv-vec2(-EX,.5))/1.03+vec2(.008+min(EX,.01),.5)+sh; // she stays at the left edge of the screen
  vec4 W=waves(p,bc);vec2 w=u+vec2(.0011*sin(uT*2.3+u.y*60.),.0012*sin(uT*2.9+u.x*110.))*(1.+uMid*uPlay);
  vec4 G=textureLod(uPh,w,0.),F=textureLod(uPh,u,0.);float tr=sat((G.a-.36)*3.4),a=sat((F.a-.69)*3.6);
  vec3 g=G.rgb;g=mix(g,g*g*(3.-2.*g),.35)*1.12;
  // the waves lie over the evening sky and, thinner, over the trees; the climber stays in front
  vec3 sky=mix(vec3(.90,.92,.88),vec3(.60,.76,.92),smoothstep(.35,1.,uv.y));
  vec3 c=mix(sky,W.rgb,mix(.95,.90,W.w));c=mix(c,NIGHT,.40*smoothstep(.60,.25,length(p-bc-vec2(.03,-.12))));
  vec3 lv=mix(g,DEEP*(.5+1.6*dot(g,vec3(.3,.6,.1))),.52*(1.-W.w));lv=mix(lv,SEA*1.3,.10*W.w);c=mix(c,lv,tr);
  float so=sat((textureLod(uPh,u+vec2(-.006,.010),3.5).a-.69)*3.2);c=mix(c,NIGHT,so*.42);
  {vec3 f=F.rgb;f=mix(f,f*f*(3.-2.*f),.4)*1.18;c=mix(c,f,a);}
  // the lamp comes on with the bass
  {vec2 l=((u-vec2(.2292,.801))*1.03)*vec2(1600.,900.);float r=length(l*vec2(1.,.9))/450.;c+=vec3(1.,.80,.40)*(exp(-r*20.)*.9+exp(-r*5.)*.32)*(.35+.25*sin(uT*1.3)*(1.-uPlay)+1.1*uBass*uPlay+uHit);}
  float m=0.;
  float t=march(ro,rd,1.);if(t>0.){vec3 P=ro+rd*t;c=mix(skin(P,rd),SEA,.45*(1.-exp(-max(t-3.6,0.)*.09)));m=smoothstep(7.,5.,t);}
  return vec4(c,m);}`,
    print: `
vec3 print(vec2 uv,vec2 p){
  const vec3 Y=vec3(.93,1.,.05);vec4 s=S(uv);vec3 c=s.rgb;float dr=.35+uPlay*.65+uHit*1.2+abs(uV)*2.;
  // 'away' really does: every letter leaves a wake and bobs on its own
  for(int i=8;i>=0;i--){float f=float(i);vec2 v=uv;float L=floor((uv.x*1600.-40.)/160.);
    v.x-=f*.0075*dr;v.y+=.010*dr*sin(uT*1.1+uv.x*9.-f*.35)+f*.0045*dr;v.x+=.004*dr*sin(uT*.8+uv.y*8.+f*.3);
    float t=T(v).b;vec3 k=i==0?Y:i<3?vec3(.008,.05,.03):mix(vec3(.06,.26,.08),vec3(.45,.78,.16),f/8.);c=mix(c,k,t*(i==0?1.:.85-.08*f)*(1.-s.a));}
  vec2 u=uv+vec2(0.,.004*dr*sin(uv.x*7.+uT*.9));float sh=0.;for(int i=1;i<5;i++)sh=max(sh,R(u+vec2(-.0013,.0023)*float(i)));c=mix(c,vec3(.008,.05,.03),sh*(1.-s.a));c=mix(c,Y,R(u)*(1.-s.a));
  c=mix(c,MILK,T(uv).g);return c;}`,
  },

  // 04 ------------------------------------------------------------------------------------------
  'glitter-gladiator': {
    accent: [1, .68, .05], photo: 'vendor', grain: 0.12, // pixel art: keep it clean
    type(d) {
      H(d, 'r', 'glitter', 40, 318); H(d, 'b', 'gladiator', 40, d.sm ? 735 : 770);
      frame(d, '04', { noMid: true, foot: 'Tempelhofer Feld' });
    },
    scene: `
float gM;
#define qT (floor(uT*12.)/12.)
float ell(vec3 p,vec3 r){float k=length(p/r);return (k-1.)*min(r.x,min(r.y,r.z))*mix(1.,1.15,sat(k-1.));}
vec3 toH(vec3 p){p-=vec3(0.,-.06+.05*sin(qT*.8)+.05*uBass*uPlay,0.);p.xy*=rot(.05*sin(qT*.6));p.yz*=rot(-.08+uM.y*.15);p.y*=1.;p.xz*=rot(3.1416+.55*sin(qT*.35+3.4)+uM.x*.4+(uS-.5)*2.6+uHit*1.2);return p;}
float map(vec3 w){vec3 p=toH(w);
  float fl=1.+.30*smoothstep(-.15,-.85,p.y)*(p.z>0.?1.35:.55);
  vec3 q=vec3(p.x/ mix(1.,1.12,smoothstep(-.2,-.8,p.y)),p.y,p.z/fl);
  float dome=ell(q-vec3(0.,.12,0.),vec3(.50,.56,.60));
  float neck=max(length(q.xz*vec2(1.18,1.))-.565,abs(q.y+.33)-.47);
  float d=smin(dome,neck,.10);
  d=smax(d,-(smin(ell(q-vec3(0.,.10,0.),vec3(.45,.51,.55)),max(length(q.xz*vec2(1.18,1.))-.515,abs(q.y+.4)-.6),.1)),.02);
  // bottom edge sweeps up to the back
  d=smax(d,-(p.y+.78-.30*smoothstep(.2,-.5,p.z)),.03);
  // face: almond eyes + slit, nose guard
  float ax=abs(p.x);
  vec2 e=vec2(ax-.215,p.y-.015);e*=rot(-.28);float eye=length(e*vec2(1.,1.9))-.155;
  float slit=max(ax-(.045+.10*smoothstep(-.15,-.8,p.y)),max(p.y+.12,-p.y-1.2));
  float cut=p.z>0.?smin(eye,slit,.06):1.;d=smax(d,-cut,.025);
  // raised brow and rims
  if(p.z>0.){float rim=abs(smin(eye,slit,.06)-.028)-.014;float sh=smin(dome,neck,.1);d=smin(d,max(rim,abs(sh)-.03),.03);}
  float band=max(abs(p.y-.24-.10*sat(p.z))-.03,abs(smin(dome,neck,.1))-.028);d=smin(d,band,.03);
  gM=0.;
  // crest: a brush of glitter
  vec2 c=p.yz-vec2(.10,.0);float an=atan(c.x,-c.y),rr=length(c/vec2(.95,1.));
  float br=.02*sin(an*70.)+.05*uBass*uPlay*sin(an*9.-uBeat*3.);
  float cr=max(max(abs(p.x)-.085,rr-1.0-br),.60-rr);cr=max(cr,-(c.x+.42*step(0.,-c.y)-.05));cr=max(cr,c.y-.42);
  float hold=max(max(abs(p.x)-.05,rr-.68),.55-rr);hold=max(hold,-(c.x+.40*step(0.,-c.y)-.02));hold=max(hold,c.y-.45);
  d=min(d,hold);
  if(cr<d){d=cr;gM=1.;}
  return d*.62;}
vec3 nrm(vec3 p){vec2 e=vec2(1,-1)*.004;return normalize(e.xyy*map(p+e.xyy)+e.yyx*map(p+e.yyx)+e.yxy*map(p+e.yxy)+e.xxx*map(p+e.xxx));}
float occ(vec3 p,vec3 n){float a=0.;for(int i=1;i<5;i++){float h=.05*float(i);a+=(h-map(p+n*h))/float(i);}return sat(1.-a*3.2);}
const vec2 G=vec2(208.,117.); // the size of the little console screen
float disc(vec2 q,float r){return step(dot(q,q),r*r);}
float bx(vec2 q,vec2 a,vec2 b){return step(a.x,q.x)*step(q.x,b.x)*step(a.y,q.y)*step(q.y,b.y);}
// 7 x 6 heart, bottom row first
float heart(vec2 q){if(q.x<0.||q.x>6.||q.y<0.||q.y>5.)return 0.;int y=int(q.y),r=y==0?8:y==1?28:y==2?62:y==3?127:y==4?127:54;return float((r>>int(q.x))&1);}
vec3 dusk(float b){return b<1.?vec3(1.,.87,.30):b<2.?vec3(1.,.62,.22):b<3.?vec3(1.,.36,.33):b<4.?vec3(.99,.13,.52):b<5.?vec3(.80,.04,.60):b<6.?vec3(.56,.04,.60):b<7.?vec3(.35,.04,.50):vec3(.20,.03,.36);}
vec4 scene(vec2 p0,vec2 uv0){
  vec2 I=floor(uv0*G),uv=(I+.5)/G,p=(uv*2.-1.)*vec2(1.7778,1.);float b=uBass*uPlay,T=uT*(1.+.5*uPlay)+uBeat*.8,ck=mod(I.x+I.y,2.);
  float par=(uS-.5)*40.+uM.x*3.;const float GY=22.;
  // evening sky in eight colours, dithered where they meet
  float f=(I.y-GY-8.)/11.5,bd=floor(f)+step(.72,fract(f))*ck;vec3 c=dusk(clamp(bd,0.,7.));
  float st=h21(I);if(I.y>74.&&st>.9955)c=mix(c,MILK,step(.35,fract(st*991.+uT*.5)));
  // sun with scan bars
  vec2 q=I-vec2(92.+floor(par*.1),46.);float sr=19.+floor(2.5*b+2.*uHit);if(disc(q,sr)>0.&&!(q.y<4.&&mod(q.y+40.+floor(uT*2.),5.)<1.+step(q.y,-6.)))c=q.y>7.?vec3(1.,.98,.72):q.y>-4.?vec3(1.,.90,.36):vec3(1.,.74,.22);
  // clouds
  for(int i=0;i<6;i++){float k=float(i),h=h11(k*3.7+1.),z=.6+.7*h11(k*9.1);vec2 o=vec2(mod(h*250.+k*43.-floor(uT*(2.+3.*z)+par*z*.5),262.)-26.,62.+floor(44.*h11(k*5.3+.4)));vec2 d=I-o;
    float r=4.+3.*z;float m=max(max(disc(d,r+2.),disc(d-vec2(r+2.,-1.),r)),max(disc(d+vec2(r+2.,2.),r-1.),disc(d-vec2(2.*r+1.,-3.),r-3.)))*step(-3.,d.y);
    float l=max(max(disc(d-vec2(-1.,2.),r+1.),disc(d-vec2(r+1.,1.),r-1.)),disc(d+vec2(r+3.,0.),r-2.));if(m>0.)c=l>0.?(d.y>r-3.?MILK:vec3(1.,.76,.88)):mix(vec3(.96,.45,.72),vec3(1.,.76,.88),ck*step(-1.,d.y));}
  // Berlin on the horizon, then rolling hills
  float X=I.x+floor(uT*1.5+par*.35)+400.,bi=floor(X/7.),bh=GY+9.+floor(9.*h11(bi))+floor(5.*h11(bi*3.));if(I.y<bh){c=vec3(.42,.03,.44);vec2 w=vec2(mod(X,7.),mod(I.y,4.));if((w.x==2.||w.x==4.)&&w.y==1.&&h21(vec2(bi*7.+w.x,floor(I.y/4.)))>.45)c=vec3(1.,.72,.28);}
  vec2 tv=vec2(mod(X,150.)-46.,I.y-GY);if(tv.y<56.&&abs(tv.x)<1.||tv.y<30.&&abs(tv.x)<2.||tv.y>=56.&&tv.y<68.&&tv.x==0.)c=vec3(.42,.03,.44);if(disc(tv-vec2(0.,43.),5.)>0.)c=tv.x+tv.y*.5<20.?vec3(.86,.12,.60):vec3(.62,.05,.52);if(tv.y==68.&&tv.x==0.)c=mix(c,vec3(1.,.2,.2),step(.5,fract(uT)));
  float hx=I.x+floor(uT*5.+par*.7)+300.;float hl=GY+6.+floor(7.*sin(hx*.045)+4.*sin(hx*.11+1.));if(I.y<=hl){c=I.y>hl-2.?vec3(.98,.20,.60):vec3(.62,.02,.42);if(I.y<hl-3.&&mod(hx+I.y*2.,13.)<2.&&mod(I.y,6.)<3.)c=vec3(.76,.05,.50);}
  // the ground runs past: grass on top, bricks below
  float gx=I.x+floor(uT*14.+par)+900.;
  if(I.y<GY){float ed=GY-4.-floor(2.2*h11(floor(gx/2.)));if(I.y>=GY-1.)c=vec3(.74,1.,.36);else if(I.y>=ed)c=vec3(.18,.80,.30);else if(I.y>=ed-1.)c=vec3(.03,.34,.26);
    else{float rw=floor(I.y/6.),bxp=mod(gx+rw*6.,12.),by=mod(I.y,6.);c=bxp<1.||by<1.?vec3(.22,.0,.20):by>4.||bxp<2.?vec3(.98,.36,.52):vec3(.74,.07,.38);if(I.y<12.)c*=vec3(.38,.42,.55);}}
  // heart blocks and spinning glitter coins between the two lines
  for(int i=0;i<5;i++){float k=float(i);float hop=floor(3.9*max(0.,sin(uBeat*3.1416-k*.9))*uPlay*(.3+b)+5.*uHit*step(abs(k-2.),.5+2.*uHit));vec2 o=vec2(12.+k*15.,49.+hop),d=I-o;
    if(mod(k,2.)<.5){if(bx(d,vec2(0.),vec2(12.))>0.){c=d.x<1.||d.y<1.||d.x>11.||d.y>11.?vec3(.25,.02,.12):d.y>10.||d.x<2.?vec3(1.,.95,.62):d.y<2.||d.x>10.?vec3(.78,.32,.03):vec3(1.,.70,.10);
        if((d.x==3.||d.x==9.)&&(d.y==3.||d.y==9.))c=vec3(.78,.32,.03);if(heart(d-vec2(4.,3.))>0.)c=vec3(.25,.02,.12);if(heart(d-vec2(3.,4.))>0.)c=PINK;}}
    else{vec2 e=d-vec2(6.,6.+floor(1.5*sin(uT*2.+k)));float w=abs(cos(uT*2.6+k*.8)),W=max(1.,floor(5.*w+.5));if(length(e/vec2(W+1.,6.))<=1.03)c=vec3(.25,.02,.12);if(length(e/vec2(W,5.))<=1.02)c=e.x<0.?vec3(1.,.92,.50):vec3(1.,.66,.08);if(W>3.&&abs(e.x)<1.&&abs(e.y)<3.)c=vec3(.78,.32,.03);}}
  // three lives
  for(int i=0;i<3;i++){vec2 d=I-vec2(92.+float(i)*9.,107.+floor(1.5*max(0.,sin(uBeat*3.1416+float(i)*.7))*uPlay));if(max(max(heart(d-vec2(1.,0.)),heart(d+vec2(1.,0.))),max(heart(d-vec2(0.,1.)),heart(d+vec2(0.,1.))))>0.)c=vec3(.16,.0,.18);if(heart(d)>0.)c=d.x==1.&&d.y==4.?MILK:vec3(1.,.10,.34);}
  // the helmet as a sprite: five golds, dark outline, dithered shadow
  vec3 ro=vec3(0.,-.05,-4.),rd=normalize(vec3((p.x-.80)*1.17,(p.y+.62)*1.17-.64,2.86));float m=0.,t=2.6,nd=9.,hit=-1.;for(int i=0;i<84;i++){float d=map(ro+rd*t);nd=min(nd,d);if(d<.003){hit=t;break;}t+=d;if(t>6.)break;}
  vec2 sq=(I-vec2(150.,GY-5.))/vec2(20.,4.);if(I.y<GY&&dot(sq,sq)<1.&&(dot(sq,sq)<.55||ck>0.))c*=vec3(.42,.30,.48);
  if(hit>0.){vec3 P=ro+rd*hit;map(P);float mt=gM;vec3 n=nrm(P),h=toH(P);float ao=occ(P,n);
    float l=dot(n,normalize(vec3(-.62,.62,-.48)))*.5+.5;l=l*l*.95*mix(.45,1.,ao)+.55*pow(sat(dot(reflect(rd,n),normalize(vec3(-.5,.6,-.6)))),14.)+.10*b;l+=.35*pow(sat(1.+dot(n,rd)),3.)*step(0.,-n.x);
    float g=floor(l*5.+(ck-.5)*.42);
    if(mt>.5){float br=sin(atan(h.y,h.z)*34.);g+=br>.35?1.:br<-.5?-1.:0.;c=g<1.?vec3(.40,.0,.26):g<2.?vec3(.74,.0,.42):g<3.?PINK:g<4.?vec3(1.,.42,.70):vec3(1.,.80,.90);}
    else c=g<1.?vec3(.36,.07,.12):g<2.?vec3(.70,.27,.06):g<3.?vec3(.96,.55,.07):g<4.?vec3(1.,.82,.22):vec3(1.,.98,.76);
    if(mt<.5&&length((h-vec3(0.,.1,0.))/vec3(1.,1.12,1.15))<.47)c=abs(h.y-.02)<.09&&b>.25?PINK:vec3(.13,.01,.14);
    float tw=h21(floor(I/3.));if(tw>.90){vec2 e=mod(I,3.)-1.;float ph=fract(uT*.6+tw*37.);if(ph<.16&&(e.x==0.||e.y==0.)||ph<.24&&e.x==0.&&e.y==0.)c=vec3(1.);}
    m=1.;}
  else if(nd<.042){c=vec3(.13,.01,.14);m=1.;}
  // the man with the cool box: two frames, and a speech bubble that pops up again and again
  {float bob=floor(1.6*max(0.,sin(uBeat*3.1416))*uPlay),fr=step(.5,fract(uT*.8+.25));vec2 d=I-vec2(172.,GY-5.);
    vec2 q0=(d-vec2(17.,0.))/vec2(18.,3.);if(m<.5&&dot(q0,q0)<1.&&(dot(q0,q0)<.6||ck>0.))c*=vec3(.42,.30,.48);
    d.y-=bob*step(9.,d.y);if(d.x>=0.&&d.x<36.&&d.y>=0.&&d.y<34.){vec4 k=texelFetch(uPh,ivec2(d+vec2(fr*36.,0.)),0);if(k.a>.5){c=k.rgb;m=1.;}}
    float ph=mod(uT,7.);float on=step(ph,5.8)+uHit;vec2 e=I-vec2(164.,GY+31.+bob+floor(1.5*sin(uT*2.))*step(.4,ph)-3.*step(ph,.16));
    if(on>.5&&e.x>=0.&&e.x<42.&&e.y>=0.&&e.y<23.){vec4 k=texelFetch(uPh,ivec2(e+vec2(73.,11.)),0);if(k.a>.5){c=k.rgb;m=1.;}}}
  // glitter flies off when you tap
  for(int i=0;i<18;i++){float k=float(i),a=k*2.4,r=(1.-uHit)*70.*(.5+h11(k));vec2 d=abs(I-floor(vec2(156.,60.)+vec2(cos(a),sin(a))*r));if(uHit>.05&&d.x+d.y<=1.+step(.6,uHit))c=mod(k,2.)<1.?vec3(1.,.95,.62):vec3(1.,.55,.80);}
  return vec4(c,m);}`,
    print: `
vec3 print(vec2 uv,vec2 p){
  vec4 s=S(uv);vec3 c=s.rgb;vec2 u=uv+vec2(0.,(uS-.5)*.06);
  float t=R(u);float sh=fract(uv.x*1.2-uv.y*.5-uT*.12-uBeat*.05);
  vec3 g=mix(MILK,vec3(1.,.86,.94),smoothstep(.75,.35,uv.y));g=mix(g,MILK*1.1,smoothstep(.06,.0,abs(sh-.5)));
  float e=sat(max(R(u+vec2(-.0022,.004)),R(u+vec2(-.0044,.008)))-t);c=mix(c,WINE,e*(1.-s.a));c=mix(c,g,t*(1.-s.a));
  // second line stands in front, on the grass
  vec2 w=uv-vec2(0.,(uS-.5)*.05);float b=T(w).b,be=sat(max(T(w+vec2(-.0022,.004)).b,T(w+vec2(-.0044,.008)).b)-b);
  float sf=0.;for(int i=0;i<4;i++){float l=3.+float(i)*.8;sf+=textureLod(uTy,w+vec2(-.004,.010)*(.6+float(i)*.5),l).b;}c*=1.-.11*sf*(1.-b);c=mix(c,PINK,be);
  c=mix(c,mix(g,MILK,.5),b);t=max(t,b);
  c=mix(c,MILK,T(uv).g);return c;}`,
  },

  // 05 ------------------------------------------------------------------------------------------
  'pleasure-prophet': {
    accent: [.42, .14, 1], photo: 'prophet', mirror: true, grain: 0.35,
    type(d) { H(d, 'r', 'pleasure', 1560, 520, 226, { align: 'right' }); H(d, 'r', 'prophet', 1560, 712, 226, { align: 'right' }); frame(d, '05', { mid: 'read my lips', foot: 'amen' }); },
    scene: `
const vec2 M=vec2(.269,.511),AS=vec2(1.7778,1.); // her lips
// one laser fan: thin sheets of light that sweep out of a lamp
float fan(vec2 z,vec2 o,float dir,float open,float t){vec2 d=z-o;float r=length(d),a=atan(d.y,d.x)-dir;a=mod(a+3.1416,6.2832)-3.1416;float s=0.;
  for(int i=0;i<6;i++){float f=float(i);float w=open*sin(t*(.50+.09*f)+f*1.05);float k=abs(a-w)*r;s+=(exp(-k*150.)*.55+exp(-k*26.)*.16)*(.55+.45*sin(t*1.3+f*2.));}
  return s*exp(-r*.62);}
vec4 scene(vec2 p,vec2 uv){
  uv.x+=EX;p.x+=EX*3.5556; // the face is cut off on the left, so it stays at the edge of the screen
  float b=uBass*uPlay,T=uT+uBeat*.6;vec2 z=uv*AS;
  // the room: dancers bounce on the beat, lamps flicker, haze rolls through
  vec2 g=uv+vec2(-.010*uM.x-.02*uV,-.006*uM.y);float low=smoothstep(.52,.20,uv.y);g.y+=low*(.006*sin(uT*2.1+uv.x*9.)+.016*b*sin(uv.x*21.+uBeat*3.1416)+.012*uHit);g.x+=low*.006*sin(uT*1.3+uv.x*14.);
  g=(g-vec2(1.,.6))/(1.03+.02*b)+vec2(1.,.6);vec4 G=textureLod(uPh,g,0.);vec3 dark=vec3(.030,.004,.060);vec3 c=mix(G.rgb,dark,smoothstep(.0,.5,textureLod(uPh,g,4.).a));
  float bo=smoothstep(.35,.60,max(G.r,G.b))*low;c*=1.+bo*(.35*sin(uT*2.3+floor(uv.x*6.)*2.)+.9*b);
  float n=fbm(vec2(uv.x*2.6-uT*.05,uv.y*3.2+uT*.03)),n2=fbm(vec2(uv.x*5.+uT*.07,uv.y*5.-uT*.04)+4.);float hz=.35+1.1*n*n2*2.;
  vec3 V=vec3(.36,.10,1.);
  c+=V*fan(z,vec2(1.80,.675),3.14,.42+.18*b,T)*hz*(.75+.9*b+.8*uHit);c+=PINK*fan(z,vec2(1.25,1.12),-1.75,.62+.2*b,T*.8+3.)*hz*(.42+.7*b+.7*uHit);
  c=mix(c,mix(V,PINK,n2)*.55,(.10+.16*b+.12*uHit)*hz*smoothstep(.0,.7,uv.x));
  // her: slow sway of the head, a breath, the lips part a little
  vec2 q=(uv-vec2(.25,-.05))*AS;float a=(.012*sin(uT*.75)+.008*sin(uT*.41+1.)+.010*b*sin(uBeat*1.5708))*smoothstep(.10,.95,q.y);q*=rot(a);q/=1.045+.012*sin(uT*.45)+.018*b+.03*uHit+(uS-.5)*.05;
  vec2 u=q/AS+vec2(.25,-.05)+vec2(.008*uM.x,.004*uM.y);vec2 l=(u-M)*AS;float br=.016*sin(uT*.9)+.026*b+.036*uHit;float lz=smoothstep(.0,.13,abs(l.y))*smoothstep(.52,.20,length(l*vec2(.8,1.)));u.y-=sign(l.y)*br*lz*.5;
  float in_=step(0.,u.x)*step(u.y,1.);vec4 K=textureLod(uPh,clamp(u,.001,.999),0.);vec3 k=K.rgb;l=(u-M)*AS;float L=dot(k,vec3(.3,.55,.15));
  // stage light: magenta edge pumps with the kick, violet washes over the cheek
  float rim=smoothstep(.30,.75,k.r-k.g)*smoothstep(-.050,.015,u.x-.445+.085*u.y);k*=1.+rim*(.12*sin(uT*1.1)+.55*b+.45*uHit);
  float wash=smoothstep(.30,.0,abs(fract(u.x*.55-u.y*.35-uT*.055-uBeat*.045)-.5));k+=k*mix(vec3(.55,.30,1.9),vec3(1.7,.25,.9),.5+.5*sin(uT*.31))*wash*(.42+.6*b);
  // wet gloss travels over the lips, sweat glints on the skin
  float lip=smoothstep(.10,.26,K.r-K.g)*smoothstep(.50,.66,(K.r-K.g)/(K.r+.02))*smoothstep(1.,.80,length(l/vec2(.34,.31)));vec3 kb=textureLod(uPh,clamp(u,.001,.999),3.5).rgb;k*=mix(.62,1.,max(max(lip,rim),max(smoothstep(.30,.52,L),smoothstep(.45,.62,(kb.r-kb.g)/(kb.r+.02)))));float sw=smoothstep(.20,.0,abs(fract(u.x*1.1+u.y*.6-uT*.12-uBeat*.10)-.5));k=mix(k,k*vec3(1.42,1.05,1.22),lip);k+=lip*vec3(1.,.62,.80)*sw*L*L*(1.5+1.6*b);
  // a violet and a pink laser line glide over the lacquer and bend with its shape
  float hgt=dot(textureLod(uPh,clamp(u,.001,.999),5.5).rgb,vec3(.4,.2,.4));for(int i=0;i<3;i++){float f=float(i);float x=l.x*.92+l.y*(.35-.3*f)+hgt*.22-.42*sin(uT*(.42+.09*f)+f*2.1+uBeat*.12);float ln=exp(-x*x*2600.)*.8+.30*exp(-abs(x)*22.);
    k+=(i==1?vec3(1.,.25,.75):mix(V,vec3(1.),.35))*ln*(.06+.94*lip)*(.10+1.5*L)*(.65+.9*b+.6*uHit);}
  float h2=dot(textureLod(uPh,clamp(u,.001,.999),3.).rgb,vec3(.3,.55,.15));float gl=smoothstep(.035,.14,L-h2)*(1.-lip);float h=h21(floor(u*vec2(420.,236.)));k+=vec3(1.,.72,1.)*gl*pow(.5+.5*sin(uT*(1.3+2.*h)+h*50.),5.)*(.55+.9*uHi*uPlay+.5*b);
  c=mix(c,k,K.a*in_);
  // light bleeds around her into the haze
  c+=textureLod(uPh,clamp(u,.001,.999),5.).rgb*(1.-K.a)*(.25+.6*b)*smoothstep(.62,.40,uv.x);
  // two tiny flares on the gloss
  for(int i=0;i<2;i++){float f=float(i);vec2 o=i==0?vec2(.075,-.095):vec2(-.045,.150);float zz=.062*pow(.5+.5*sin(uT*.95+f*2.6),6.)*(1.+.5*b+.4*uHit);vec2 s=(l-o)/max(zz,.003);if(dot(s,s)<1.1)c=mix(c,vec3(1.,.93,1.),smoothstep(.06,-.12,spark(s)));}
  // dust in the beams
  for(int i=0;i<22;i++){float f=float(i),e=h11(f*5.3+.7),r=h11(f*2.9+3.);vec2 o=vec2(.75+1.05*fract(e+uT*.008*(1.+r)),fract(r*7.+uT*.012*(.5+e)));float s=(.0016+.0026*e)*(1.+.6*b);c+=mix(V,vec3(1.,.8,1.),.5)*smoothstep(s,s*.3,length(z-o))*(.25+.6*pow(.5+.5*sin(uT*1.2+f*3.),3.));}
  return vec4(c,0.);}`,
    print: `
vec3 print(vec2 uv,vec2 p){
  vec4 s=S(uv);vec3 c=s.rgb;vec2 q=p-vec2(-.82,.02);float r=length(q),b=uBass*uPlay;
  vec2 u=uv+normalize(q)*vec2(.5625,1.)*.5*sin(r*7.-uT*1.4-uBeat*2.)*(.0015+.007*b+.03*uHit+.03*abs(uV));
  float q2=log2(float(textureSize(uTy,0).x)/1280.);vec3 Y=vec3(.90,1.,.04);c+=Y*(textureLod(uTy,u,max(0.,4.+q2)).r*.30+textureLod(uTy,u,max(0.,5.6+q2)).r*.40+textureLod(uTy,u,max(0.,6.8+q2)).r*.35)*(.16+.30*b+.2*uHit);
  float t=R(u),sh=R(u+vec2(-.0045,.006)*(1.+b+uHit));c=mix(c,PINK,sh*(1.-t));c=mix(c,mix(Y,vec3(1.,.95,.10),(.5+.5*sin(uv.x*6.-uv.y*3.5-uT*.7-uBeat*1.2))*.6),t);c=mix(c,MILK,T(uv).g);return c;}`,
  },

  // 06 ------------------------------------------------------------------------------------------
  'booty-therapy': {
    accent: [.98, .07, .10],
    // the two o's are the artwork itself
    type(d) { H(d, 'r', 'b', 462, 452, 470, { align: 'right' }); H(d, 'r', 'ty', 1102, 452, 470); H(d, 'r', 'therapy', 800, 772, 340, { align: 'center' }); frame(d, '06', { mid: 'doctor’s orders', foot: 'take twice a night' }); },
    scene: `
float gM;vec3 gP;
const vec3 O=vec3(-.028,.285,0.);
float pill(vec3 w,int i){float f=float(i),t=uT*.45+f*2.1+uBeat*.25;vec3 o=i==0?vec3(-1.45,-.02,-.2):i==1?vec3(1.50,-.16,-.1):vec3(.98,.80,.3);
  vec3 p=w-o-vec3(.05*sin(t),.05*cos(t*1.3)+.06*uBass*uPlay,0.);p.xy*=rot(t*.6+f);p.xz*=rot(t*.4+.4);gP=p;return cap3(p,vec3(0.,-.095,0.),vec3(0.,.095,0.),.068,.068);}
float map(vec3 w){
  float b=uPlay*uBass;vec3 p=w-O;p.y-=.012*sin(uT*3.2)+.045*b;p.xy*=rot(.035*sin(uT*1.6)+.10*uV+.05*sin(uBeat*1.5)*uPlay);
  float jl=1.+.025*sin(uT*3.2)+.09*b*sin(uBeat*3.)+.16*uHit*sin(uT*21.),jr=1.+.025*sin(uT*3.2+.7)+.09*b*sin(uBeat*3.+.8)+.16*uHit*sin(uT*21.+1.);
  vec3 l=p-vec3(-.325,0.,0.),r=p-vec3(.325,0.,0.);l.y*=jl;l.x/=sqrt(jl);r.y*=jr;r.x/=sqrt(jr);
  float d=smin(length(l)-.345,length(r)-.345,.035);gM=0.;vec3 q=p;
  for(int i=0;i<3;i++){float k=pill(w,i);if(k<d){d=k;gM=1.;q=gP;}}gP=q;return d*.9;}
${MARCH(70, '7.')}
vec4 scene(vec2 p,vec2 uv){
  vec2 q=p-O.xy;float r=length(q),a=atan(q.y,q.x);
  float w=r*5.2-uT*.35-uBeat*.7+.10*sin(a*4.+uT*.4)*(1.+2.*uBass*uPlay),e=fwidth(w),k=fract(w);
  vec3 c=mix(vec3(1.,.80,.91),ROSE,smoothstep(.0,1.9,r));float bd=smoothstep(.5-e,.5+e,k)*smoothstep(1.+0.,1.-2.*e,k);c=mix(c,mix(HOT,ROSE,smoothstep(.3,1.9,r)),bd*.62);
  float ac=mod(floor(w),5.);c=mix(c,ACC,smoothstep(.055+e,.055,abs(k-.5))*step(3.5,ac)*.95);
  // soft shadow on the paper
  float sh=smoothstep(.42,.0,min(length(q-vec2(-.27,-.13)),length(q-vec2(.39,-.13)))-.22);c=mix(c,PINK*.72,sh*.55);
  vec3 ro=vec3(0.,0.,-4.4),rd=normalize(vec3(p/4.4*3.,3.));float t=march(ro,rd,3.2),m=0.;
  if(t>0.){vec3 P=ro+rd*t;map(P);float mt=gM;vec3 g=gP,n=nrm(P);float ao=occ(P,n);
    if(mt>.5){float h=smoothstep(-.004,.004,g.y);c=balloon(mix(ACC,vec3(1.,.95,.97),h),mix(ACC*.35,ROSE*.8,h),n,rd,1.);}
    else{float sd=g.x<0.?-1.:1.;vec3 l=vec3((g.x-sd*.325)*sd,g.y,g.z);float an=atan(l.y,l.x),rr=acos(clamp(-l.z/length(l),-1.,1.));
      // candy swirl
      float sw=an/6.2832*7.+rr*1.15-(uT*.16+uBeat*.18)+uS*2.;float f=fwidth(sw);f=min(f,.25);float st=smoothstep(.5-f,.5+f,abs(fract(sw)-.5)*2.);
      vec3 A=mix(PINK,HOT,.25),B=vec3(1.,.94,.97);c=balloon(mix(A,B,st),mix(WINE*1.25,PINK*.75,st),n,rd,ao);
      float btn=length(l.xy);c=mix(c,balloon(ACC,ACC*.4,n,rd,1.),smoothstep(.050,.046,btn)*step(l.z,0.));}
    m=1.;}
  return vec4(c,m);}`,
    print: `
vec3 print(vec2 uv,vec2 p){
  vec4 s=S(uv);vec3 c=s.rgb;float j=.0012+.010*uBass*uPlay+.022*uHit+.02*abs(uV);
  vec2 u=uv+vec2(sin(uv.y*9.+uT*3.)*.4,sin(uv.x*10.-uT*3.4-uBeat*2.))*j;
  c=mix(c,INK,R(u)*(1.-s.a));c=mix(c,INK,T(uv).g);return c;}`,
  },

  // 07 ------------------------------------------------------------------------------------------
  'dune-drifter': {
    accent: [1, .42, 0],
    photo: 'dune', grain: .6,
    type(d) {
      H(d, 'r', 'dune', 40, 318); H(d, 'r', 'drifter', 1560, 318, 262, { align: 'right' });
      frame(d, '07', { mid: 'long live the bassline', foot: 'desert power, sea view' });
    },
    scene: `
float dune(vec2 x){float t=uT*.02+uBeat*.01;x.x+=t*2.;
  float a=sin(x.x*.55+1.3*sin(x.y*.33)+.5),b=sin(x.x*1.2-x.y*.55+1.7*sin(x.y*.21+1.));
  float h=.95*(1.-abs(a))*1.15+.42*(1.-abs(b));return mix(h*.62+.16*sin(x.y*.4)-.40,(8.3-x.y)*.11+.02*sin(x.x*.8+x.y),smoothstep(4.9,6.7,x.y));}
// the sea from Phil's photo: long low swell, breakers rolling up the beach
float swell(vec2 x){return x.y*1.05+uT*.85+uBeat*.12+1.5*ns(vec2(x.x*.28,x.y*.10+uT*.05))+.25*sin(x.x*.7);}
float crest(vec2 x){float k=fract(swell(x)/6.2832);return pow(smoothstep(.0,.86,k)*smoothstep(1.,.90,k),3.);}
float sea(vec2 x){float n=smoothstep(26.,9.,x.y);return crest(x)*(.17+.10*uBass*uPlay)*(.35+.65*n)+.018*sin(x.x*3.+uT*1.3+x.y*2.)+.014*sin(x.x*5.3-uT*1.7-x.y*3.1)-1.5*smoothstep(7.2,6.4,x.y);}
float map(vec3 p){return (p.y-max(dune(p.xz),sea(p.xz)))*.62;}
vec3 nr(vec3 p,float e){return normalize(vec3(map(p+vec3(e,0,0))-map(p-vec3(e,0,0)),map(p+vec3(0,e,0))-map(p-vec3(0,e,0)),map(p+vec3(0,0,e))-map(p-vec3(0,0,e))));}
vec3 skyd(vec3 rd){float y=rd.y;vec3 c=mix(ROSE,PINK,smoothstep(-.02,.20,y));c=mix(c,WINE,smoothstep(.12,.48,y));c=mix(c,INK*.7,smoothstep(.38,.75,y));
  // his clouds: small flakes on the left, long veils on the right
  {vec2 k=vec2(rd.x/rd.z,y/rd.z);vec2 g=vec2(k.x*2.6+uT*.015,k.y*8.);g.y+=k.x*.8;float n=fbm(g+fbm(g*1.6+3.)*.9),v=fbm(vec2(k.x*1.3-uT*.01,k.y*13.-k.x*2.5)+7.);
    float cl=mix(smoothstep(.50,.72,n),smoothstep(.46,.74,v)*.8,smoothstep(-.3,.5,k.x))*smoothstep(.03,.14,y)*smoothstep(.62,.36,y);
    c=mix(c,mix(HOT,mix(ROSE,vec3(1.,.80,.62),exp(-length(k-vec2(.02,.13))*3.)),smoothstep(.5,.8,mix(n,v,.5))),cl*.72);}
  vec2 s=vec2(rd.x/rd.z-.02,y/rd.z-.13-(uS-.5)*.22);float d=length(s);
  // a ball: the stripes run around it, light from the upper left, a dark limb with a hot rim
  float disc=smoothstep(.262,.259,d);vec3 N=vec3(s/.262,0.);N.z=sqrt(max(0.,1.-dot(N.xy,N.xy)));float la=asin(clamp(N.y*.94+N.z*.34,-1.,1.));
  float bn=smoothstep(-.10,.10,sin(la*44.-uT*1.2-uBeat*2.4)+.42+la*2.3);float li=sat(dot(N,normalize(vec3(-.50,.62,.60))));
  vec3 b=mix(vec3(.93,.12,.22),ACC,smoothstep(.0,.40,li));b=mix(b,vec3(1.,.80,.42),smoothstep(.42,.95,li));b+=vec3(1.,.95,.8)*pow(sat(dot(N,normalize(vec3(-.36,.48,.80)))),26.)*.55;
  vec3 gr=mix(vec3(.55,.0,.30),vec3(.90,.03,.42),li);b=mix(gr,b,bn);b=mix(b,HOT,pow(1.-N.z,3.)*.75*smoothstep(.3,-.6,N.y));
  c=mix(c,b,disc);c+=PINK*.7*exp(-max(d-.25,0.)*7.)*(1.-disc)*(1.+.6*uBass*uPlay);
  float d2=length(vec2(rd.x/rd.z-.52,y/rd.z-.36));c=mix(c,ROSE*.9,smoothstep(.045,.043,d2)*smoothstep(.03,.06,length(vec2(rd.x/rd.z-.535,y/rd.z-.37))));
  return c;}
vec4 scene(vec2 p,vec2 uv){
  vec3 ro=vec3((uS-.5)*2.2+uM.x*.3,1.62+.05*sin(uT*.3),-1.5),rd=normalize(vec3(p.x,p.y+.10+uM.y*.04,2.05));
  vec3 c=skyd(rd);float t=.6,m=0.;bool hit=false;for(int i=0;i<100;i++){float d=map(ro+rd*t);if(d<.0012*t){hit=true;break;}t+=d;if(t>40.)break;}
  if(!hit&&rd.y<-.0005){hit=true;t=-ro.y/rd.y;}
  vec3 L=normalize(vec3(.12,.30,.9));float zz=4.9;vec2 fo=vec2(-.56,dune(vec2(-.56,zz))-.07),fs=vec2(1.02,1.373)*1.08;
  if(hit){vec3 P=ro+rd*t;float du=dune(P.xz),se=sea(P.xz);
    if(se>du){
      vec3 n=nr(P,.02+.004*t);float rp=ns(P.xz*vec2(3.,7.)+uT*vec2(.3,1.))-.5;n=normalize(n+vec3(.25*rp,0.,.45*rp)*smoothstep(30.,6.,t));
      float fr=pow(1.-sat(-dot(n,rd)),3.);vec3 r=reflect(rd,n);r.y=abs(r.y)+.02;
      c=mix(vec3(.20,.0,.17),WINE*1.25,sat(.5+n.z*1.6));c=mix(c,mix(PINK,ROSE,.25),fr*.62);
      // the sun lies down on the water
      float ln=exp(-pow((rd.x/rd.z-.02)/(.10-rd.y*.55),2.));c=mix(c,ACC,ln*(.30+.55*smoothstep(.0,.35,rp+.18)));c=mix(c,vec3(1.,.85,.6),ln*smoothstep(.20,.40,rp+.12*uHi*uPlay)*.9);
      // foam on the breakers and along the sand
      float k=fract(swell(P.xz)/6.2832),lace=fbm(P.xz*vec2(2.6,5.)+vec2(uT*.1,-uT*.3)),gate=smoothstep(.34,.56,ns(vec2(P.x*.35+floor(swell(P.xz)/6.2832)*7.3,2.)));
      float fo1=smoothstep(.72,.90,k)*smoothstep(1.,.95,k)*smoothstep(.30,.55,lace+.12)*mix(gate,1.,smoothstep(10.5,8.6,P.z));
      float dd=se-du,ed=smoothstep(.045,.005,dd+.05*(lace-.5))+smoothstep(.40,.62,lace)*smoothstep(.20,.05,dd)*.7;
      c=mix(c,mix(ROSE,MILK,.45),sat(fo1+ed)*.92*smoothstep(34.,12.,t));}
    else{vec3 n=nr(P,.03);float rp=sin((P.x*1.2+.6*sin(P.z*1.3)+.35*ns(P.xz*2.))*24.+P.z*7.);n=normalize(n+vec3(.13*rp*smoothstep(14.,1.,t),0.,.05*rp*smoothstep(14.,1.,t)));
      float df=sat(dot(n,L));float s=1.;float q=.15;for(int i=0;i<14;i++){float h=map(P+vec3(0.,.02,0.)+L*q);s=min(s,9.*h/q);q+=clamp(h,.08,.7);if(s<.01)break;}s=sat(s);
      // the dancer throws a long shadow
      if(P.z<zz){vec3 Q=P+L*((zz-P.z)/L.z);vec2 g=(Q.xy-fo)/fs+vec2(.5,0.);if(all(greaterThan(g,vec2(0.)))&&all(lessThan(g,vec2(1.))))s*=1.-.85*smoothstep(.2,.8,textureLod(uPh,g,1.5+(zz-P.z)*.8).a);}
      c=mix(INK*.65,WINE*1.1,sat(.4+.6*n.y));c=mix(c,PINK,sat(df*1.5)*s);c=mix(c,ACC,smoothstep(.35,.75,df)*s*.85);c=mix(c,vec3(1.,.80,.62),smoothstep(.70,.98,df)*s);c+=PINK*.35*pow(sat(1.+dot(n,rd)),3.);
      {float wt=smoothstep(.13,.02,du-se)*smoothstep(6.4,7.2,P.z);c=mix(c,mix(WINE*1.1,PINK,.35),wt*.8);c=mix(c,ACC,wt*.5*exp(-pow((rd.x/rd.z-.02)/.16,2.)));}
      c+=MILK*step(.992,h21(floor(P.xz*90.)))*s*smoothstep(7.,1.,t)*(.4+uHi*uPlay);}
    c=mix(c,mix(ROSE,PINK,.45),(1.-exp(-pow(t*.036,2.)))*.85);}
  // Phil, cast from the same light as the dunes
  {float tz=(zz-ro.z)/rd.z;vec3 W=ro+rd*tz;vec2 g=(W.xy-fo)/fs+vec2(.5,0.);g.x+=.012*sin(uT*2.2)*g.y*uPlay;
  if((!hit||t>tz-.35)&&all(greaterThan(g,vec2(0.)))&&all(lessThan(g,vec2(1.)))){vec4 k=texture(uPh,g);float l=textureLod(uPh,g,1.3).r;
    vec2 e=vec2(.010,.0);float gx=textureLod(uPh,g+e,2.).a-textureLod(uPh,g-e,2.).a,gy=textureLod(uPh,g+e.yx,2.).a-textureLod(uPh,g-e.yx,2.).a;
    vec3 b=mix(INK*.55,vec3(.20,.01,.12),smoothstep(.05,.40,l));b=mix(b,PINK*.75,smoothstep(.48,.90,l)*.7);
    float rim=smoothstep(.10,.50,-gx*.75-gy*.65);b=mix(b,mix(ACC,vec3(1.,.80,.62),smoothstep(.5,1.,rim)),rim);b=mix(b,PINK,.6*smoothstep(.2,.6,gx));
    c=mix(c,b,smoothstep(.3,.7,k.a));}}
  if(!hit){vec2 k=rd.xy/rd.z-vec2(.02,.13+(uS-.5)*.22);m=smoothstep(.262,.259,length(k))*step(k.x,0.);} // left half in front of the lettering
  // spice
  vec2 dp=p*vec2(5.,9.)+vec2(uT*1.3+uBeat*.6,uT*.15);float sp=smoothstep(.93,.98,ns(dp*2.6))*smoothstep(.2,-.7,p.y);c+=ACC*sp*(.7+uPlay);
  return vec4(c,m);}`,
    print: `
vec3 print(vec2 uv,vec2 p){
  float hz=smoothstep(.45,.25,abs(uv.y-.42));vec2 u=uv;u.x+=sin(uv.y*70.+uT*4.)*.0006*hz*(1.+uBass*uPlay)+.006*uHit*sin(uv.y*40.+uT*20.)*hz;
  vec4 s=S(u);vec3 c=s.rgb;
  vec2 v=uv;float sl=floor(uv.y*70.);v.x+=(h11(sl+floor(uT*9.))-.5)*(.004*uPlay+.10*uHit+.06*abs(uV))*step(.5,h11(sl*3.+floor(uT*9.)));
  // where the sun is: it throws a shadow on 'dune' behind it, 'drifter' throws one on the sun
  float sd=length(p-vec2(.041,.1665+(uS-.5)*.451-uM.y*.04))/.537,sun=smoothstep(1.,.99,sd)*(1.-s.a);
  float t=R(v)*(1.-s.a),cs=0.;for(int i=1;i<7;i++)cs+=R(v+vec2(-.0022,.0040)*float(i));c*=1.-.62*sat(cs*.3)*sun*(1.-t);
  float sh=0.;for(int i=0;i<8;i++){float a=float(i)*.785;sh+=R(v+vec2(cos(a)*.5625,sin(a))*.007);}
  c=mix(c,vec3(.30,.0,.20),sat(sh*.45)*(1.-t)*.9*(1.-s.a));c=mix(c,vec3(.93,1.,.05)*mix(1.,.38,smoothstep(1.16,.98,sd)*step(uv.x,.46)),t);c=mix(c,ACC,(1.-s.a)*sat(R(v+vec2(.004,0.))-t)*.9*(uPlay*.6+uHit));
  c=mix(c,MILK,T(uv).g);return c;}`,
  },

  // 08 ------------------------------------------------------------------------------------------
  'sensitive-sensei': {
    accent: [1, .83, 0],
    fonts: ['jp'],
    type(d) {
      const f = F.jp;
      H(d, 'r', 'sensitive', 70, 400, 280, { width: 1250 });
      H(d, 'r', 'sensei', 70, 716, 330, { width: 1080 });
      // real Japanese only: sensai na sensei = "sensitive teacher" · Tokyo · night · music
      const s = d.sm ? 88 : 104, x = 126;
      [...'繊細な先生'].forEach((c, i) => d.t('g', c, 1600 - x, (d.sm ? 296 : 310) + i * s * 1.02, s, f, { align: 'center' }));
      [['東京', 420, 1], ['夜', 660, 0], ['音楽', 880, 1], ['先生', 1140, 1]].forEach(([w, X, two]) => { const z = 72, W = two ? 176 : 100; d.t('b', w, X, 838, z, f, { align: 'center' }); d.frame('b', X - W / 2, 768, W, 88, 5); });
      const m = d.sm ? 44 : 40, k = d.sm ? 40 : 23;
      d.t('g', 'ultrapink', m, m, k, F.grotesk, { base: 'top' }); d.t('g', 'sin alma', 1600 - m, m, k, F.grotesk, { align: 'right', base: 'top' });
      d.t('g', '08/11', m, 900 - m, k, F.grotesk, { base: 'bottom' });
    },
    // The slash runs along this line; both shaders use it. >0 = upper left half
    scene: `
float cutl(vec2 p){return dot(p-vec2(0.,.02),normalize(vec2(-.42,1.)))+.012*p.x*p.x;}
vec4 scene(vec2 p,vec2 uv){
  float d=cutl(p),open=.05+.10*uPlay+.30*uHit+.10*abs(uV)+.03*uBass*uPlay;
  vec3 YEL=ACC;
  // upper half: tracksuit yellow, black stripes, a pink sun
  vec2 q=p-vec2(-.05,-open*.5);vec2 sn=q-vec2(-.55,.42+(uS-.5)*.4);float r=length(sn),a=atan(sn.y,sn.x);
  vec3 A=YEL;float ray=smoothstep(-.05,.05,sin(a*16.+uT*.25+uBeat*.2));A=mix(A,vec3(1.,.91,.22),ray*.8);
  A=mix(A,PINK,smoothstep(.505,.50,r+.012*uBass*uPlay));A=mix(A,HOT,smoothstep(.5,.0,r)*.6*step(r,.5));
  float str=dot(p-vec2(1.05,0.),normalize(vec2(1.,.12)));A=mix(A,INK,smoothstep(.13,.126,abs(str)));A=mix(A,INK,smoothstep(.022,.018,abs(str-.2)));
  // lower half: Tokyo by night, wet street
  vec2 b=p+vec2(-.05,-open*.5);vec3 B=mix(WINE,INK*.6,smoothstep(-.9,.5,b.y));float gy=-.62;float rf=0.;vec2 c=b;
  if(c.y<gy){c.y=2.*gy-c.y;c.x+=.010*sin(c.y*70.+uT*2.);c.y=mix(c.y,-.2,.25);rf=1.;}
  for(int i=0;i<4;i++){float f=float(i),w=.42-.07*f,x=c.x+f*.37+uT*.012*(f+1.)+(uS-.5)*.25*(f+1.)+uM.x*.02*f;float id=floor(x/w),h=h11(id+f*31.);
    float top=.75-.26*f+.42*h-.2;float in_=step(c.y,top)*step(.03,fract(x/w))*step(c.y,2.);
    vec2 g=vec2(fract(x/w)*(4.+f),(c.y-top)*(9.+1.5*f));vec2 gi=floor(g),gf=fract(g);float on=step(.60,h21(gi+id*7.+f*3.+floor(uT*.3+h*5.)*.0));
    float wi=step(.2,gf.x)*step(gf.x,.8)*step(.25,gf.y)*step(gf.y,.75)*on;vec3 k=mix(INK*(.25+.18*f),WINE*.55,.25+.12*f);
    vec3 wl=h21(gi+id)>.86?CYAN:h21(gi*1.7+id)>.45?PINK:ROSE;k+=wl*wi*(.35+.22*f)*(.8+.6*uMid*uPlay);
    k+=PINK*.5*smoothstep(.02,.0,abs(c.y-top+.01))*in_;B=mix(B,k,in_);}
  B+=PINK*.35*exp(-abs(c.y-gy)*5.);if(rf>.5)B=B*.34+PINK*.05;
  vec3 C=mix(B,A,smoothstep(-.002,.002,d));
  // the blade
  float bl=.028+.004*p.x;float x=dot(p,normalize(vec2(1.,.42)));float along=x+1.75-3.9*sat(.35+.65*(.5+.5*uPlay)+uHit);
  float in_=smoothstep(bl+.002,bl-.002,abs(d));float tip=1.;
  float v=d/bl;vec3 st=mix(MILK,GREY*.5,smoothstep(-.2,.5,v));st=mix(st,INK,smoothstep(.02,.0,abs(v+.12+.10*sin(x*24.)+.05*sin(x*61.)))*.35);
  st=mix(st,ROSE,.35+.35*sin(x*3.+uT*.6));st+=MILK*smoothstep(.10,.0,abs(fract(x*.35-uT*.16-uBeat*.05)-.5))*.9;st=mix(st,mix(MILK,CYAN,.3),smoothstep(-.7,-.95,v));
  float hd=x+1.02;if(hd<0.){float hw=.05;in_=smoothstep(hw+.002,hw-.002,abs(d));vec2 k=vec2(fract(hd*7.)-.5,d/hw*.5);float dia=abs(k.x)+abs(k.y);st=mix(INK,PINK,smoothstep(.36,.33,dia));st=mix(st,INK*1.8,smoothstep(.40,.5,abs(d/hw)));}
  if(abs(hd)<.022){in_=smoothstep(.125,.122,abs(d));st=mix(INK*.6,ROSE,smoothstep(.04,-.04,abs(d)-.09));}
  float sh=smoothstep(.10,.0,-d-bl)*step(d,-bl);C*=1.-.5*sh;
  C=mix(C,st,in_);
  // petals
  for(int i=0;i<16;i++){float f=float(i),h=h11(f*3.7),k=h11(f*9.1+2.);float t=fract(uT*(.035+.04*h)+uBeat*.01+k+uS*.3);
    vec2 g=p-vec2(mix(-2.,2.,h11(f+.5))+.35*sin(uT*.6+f)+t*.6,1.2-2.4*t);g*=rot(uT*(.5+h)+f*2.);g.x*=1.+.8*abs(sin(uT*1.4+f*3.));float z=.030+.035*h;g/=z;
    float e=length(g*vec2(1.,.62))-1.+.35*smoothstep(.5,.0,abs(g.x))*smoothstep(.6,1.7,g.y);C=mix(C,mix(PINK,ROSE,sat(.5+g.y*.4)),smoothstep(.08,-.08,e));}
  return vec4(C,in_);}`,
    print: `
float cutl(vec2 p){return dot(p-vec2(0.,.02),normalize(vec2(-.42,1.)))+.012*p.x*p.x;}
vec3 print(vec2 uv,vec2 p){
  vec4 s=S(uv);vec3 c=s.rgb;float d=cutl(p),up=smoothstep(-.002,.002,d);
  float open=.012+.05*uPlay+.13*uHit+.05*abs(uV)+.018*uBass*uPlay;
  // the headline is cut in two and slides along the blade
  vec2 dir=normalize(vec2(1.,.42))*vec2(.5625,1.)*.5;
  vec2 u1=uv+dir*open*1.6,u2=uv-dir*open*1.6;
  float t=mix(R(u2),R(u1),up);
  float sg=T(uv+vec2(.012,-.02)*1.).b*(1.-up);
  float gl=0.;for(int i=0;i<8;i++){float a=float(i)*.785;gl+=T(uv+vec2(.012,-.02)+vec2(cos(a)*.5625,sin(a))*.012).b;}gl*=(1.-up)/8.;
  float fl=.75+.25*step(.1,fract(uT*1.7+floor(uv.x*7.)*.37));
  c+=PINK*gl*.7*(1.-s.a);c=mix(c,mix(HOT,MILK,.35),sg*fl*(1.-s.a)*.95);
  vec3 k=mix(MILK,INK,up);float e=(1.-up)*sat(R(u2+vec2(-.003,.005))-t);
  c=mix(c,PINK,e*(1.-s.a));c=mix(c,k,t*(1.-s.a));
  c=mix(c,up>.5?INK:MILK,T(uv).g*(1.-s.a));return c;}`,
  },

  // 09 ------------------------------------------------------------------------------------------
  'worship-protocol': {
    accent: [.26, .95, .05],
    // the sound system stands where the t belongs, and splits both words 3 : 4
    type(d) { const s = 290, l = 690, q = 910, o = { align: 'right' };
      H(d, 'r', 'wor', l, 590, s, o); H(d, 'r', 'ship', q, 590, s); H(d, 'b', 'pro', l, 806, s, o); H(d, 'b', 'ocol', q, 806, s); frame(d, '09', { noMid: true, foot: '' }); },
    scene: `
float gM;
const float U=.372;
float cab(vec3 p,float id){ // one speaker cabinet
  float b=uPlay*uBass+uHit*.8;float d=box3(p,vec3(U*.485,U*.485,.17),.022);
  float r=length(p.xy);vec3 q=p-vec3(0.,0.,-.17);
  float well=max(r-.135,-(q.z+.0)-.2);well=max(r-.135,abs(q.z)-(.012+.075*smoothstep(.135,.03,r)));d=smax(d,-well,.006);
  gM=0.;float cone=max(r-.137,abs(q.z-.070*smoothstep(.135,.03,r)+.020*b+.004)-.010);if(cone<d){d=cone;gM=1.;}
  float sur=length(vec2(r-.118,q.z-.004+.010*b))-.015;if(sur<d){d=sur;gM=2.;}
  float capd=length(p-vec3(0.,0.,-.105-.030*b))-.046;if(capd<d){d=capd;gM=3.;}
  float rim=length(vec2(r-.146,q.z+.003))-.0095;if(rim<d){d=rim;gM=3.;}
  vec2 s=abs(p.xy)-U*.40;float sc=length(vec3(s,q.z+.004))-.011;if(sc<d){d=sc;gM=3.;}
  return d;}
vec3 toC(vec3 p){p.y-=.03;p.xz*=rot(.42*sin(uT*.35)+uM.x*.35+(uS-.5)*1.7+uHit*.3*sin(uT*9.));p.yz*=rot(-.05+uM.y*.1);return p;}
float map(vec3 w){vec3 p=toC(w);float y=clamp(floor(p.y/U+.5),-2.,2.);vec3 a=vec3(p.x,p.y-y*U,p.z);float x=clamp(floor(p.x/U+.5),-1.,1.);vec3 b=vec3(p.x-x*U,p.y-U,p.z);
  float d=cab(a,y),m=gM,e=cab(b,x+7.);if(e<d)return e*.8;gM=m;return d*.8;}
${MARCH(80, '7.')}
vec4 scene(vec2 p,vec2 uv){
  vec2 q=p-vec2(0.,.40);float r=length(q),a=atan(q.x,q.y),b=uBass*uPlay;float ax=abs(a);
  vec3 RED=vec3(.965,.0,.055);vec3 c=mix(vec3(.94,.0,.36),RED,smoothstep(.0,.75,uv.y));c=mix(c,c*vec3(.80,1.,.90),smoothstep(1.2,2.4,r));
  // pressure waves
  float w=r*7.-uT*.6-uBeat*1.6,e=fwidth(w);c=mix(c,vec3(1.,.13,.30),smoothstep(.5+e,.5,abs(fract(w)-.5)*2.+.35)*.55*smoothstep(2.2,.3,r));
  // lasers, mirrored like a church window
  vec2 g=vec2(abs(p.x),p.y-.42);for(int i=0;i<7;i++){float f=float(i);float an=.32+f*.30+.10*sin(uT*.55+f*.7+uBeat*.6)*(1.+uPlay);vec2 D=vec2(sin(an),-cos(an)*-1.);vec2 D2=vec2(sin(an),cos(an));
    float u=dot(g,D2),v=abs(dot(g,vec2(D2.y,-D2.x)));float on=.55+.45*sin(uT*1.3+f*1.9+uBeat*2.);float L=step(0.,u);
    c=mix(c,mix(ACC,vec3(1.),.45),smoothstep(.007,.003,v)*L*on);c=mix(c,ACC,.55*exp(-v*45.)*L*on);c+=ACC*.12*exp(-v*20.)*L*on*(1.+b);}
  float hz=fbm(p*vec2(1.6,2.6)+vec2(uT*.08,-uT*.05));c=mix(c,vec3(1.,.10,.42),smoothstep(.45,.85,hz)*.5*smoothstep(.6,-.9,p.y));
  float glow=exp(-max(max(abs(p.x)-.18,abs(p.y-.03)-.9),0.)*4.)+exp(-max(max(abs(p.x)-.55,abs(p.y-.40)-.18),0.)*4.);c=mix(c,vec3(1.,.86,.10),min(glow*.17*(1.+1.2*b),.6));
  vec3 ro=vec3(0.,.0,-4.6),rd=normalize(vec3(p/4.43*3.,3.));float t=march(ro,rd,3.4),m=0.;
  if(t>0.){vec3 P=ro+rd*t;map(P);float mt=gM;vec3 n=nrm(P);float ao=occ(P,n);
    if(mt<.5){c=balloon(INK*1.5,INK*.25,n,rd,ao);}
    else if(mt<1.5)c=balloon(ACC,vec3(.02,.26,.05),n,rd,ao*.8+.2);
    else if(mt<2.5)c=balloon(INK*1.2,INK*.2,n,rd,1.);
    else c=chrome(n,rd,vec3(1.),1.);
    c+=ACC*.5*pow(sat(1.+dot(n,rd)),3.)*(1.+b);m=1.;}
  return vec4(c,m);}`,
    print: `
vec3 print(vec2 uv,vec2 p){
  float sl=floor(uv.y*22.),g=step(.985-.14*uPlay*uBass-.55*uHit-.3*abs(uV),h11(sl+floor(uT*7.)*3.1)),sh=(h11(sl*7.+floor(uT*7.))-.5)*.035*g;vec2 u=uv;u.x+=sh*sign(uv.x-.5);
  vec4 s=S(uv);vec3 c=s.rgb;float b=uBass*uPlay;
  // the words get pushed away from the speakers
  u.x-=sign(uv.x-.5)*(.004*sin(uT*2.)+.008*b+.02*uHit);
  float t=R(u);vec2 z=vec2(-.0028,.005)*(1.+b+uHit);float t2=T(u).b;vec3 dk=vec3(.36,.0,.06);c=mix(c,dk,R(u+z)*(1.-s.a));c=mix(c,ACC,t*(1.-s.a));c=mix(c,dk,max(T(u+z).b,T(u-z*vec2(1.,.8)).b*step(.001,t))*(1.-s.a));c=mix(c,ACC,t2*(1.-s.a));t=max(t,t2);c=mix(c,vec3(1.,.95,.10),g*t*(1.-s.a)*.9);c=mix(c,MILK,T(uv).g);return c;}`,
  },

  // 10 ------------------------------------------------------------------------------------------
  'neon-lovers': {
    accent: [0, .85, 1], photo: 'neon', grain: .6,
    type(d) { H(d, 'r', 'neon', 40, 540); H(d, 'r', 'lovers', 40, 758); frame(d, '10', { mid: 'lights off', foot: 'paint me' }); },
    scene: `
// the dancers fill the right 60 % of the sheet; they sway from the hips, breathe and turn a little
vec2 sway(vec2 u,float t){vec2 q=(u-vec2(.72,.0))*vec2(1.7778,1.);float a=(.024*sin(t*.9)+.010*sin(t*1.8+1.))*(.75+.6*uPlay);
  q*=rot(a*smoothstep(-.1,.9,q.y));q.x+=.014*sin(t*.9-.6)*sin(q.y*3.1);q.y+=.006*sin(t*1.8);q/=1.055+.012*sin(t*.9+1.)+.022*uBass*uPlay+.03*uHit;
  return q*vec2(.5625,1.)+vec2(.72,.0);}
vec2 loc(vec2 u){return vec2((u.x-.369)/.631,u.y);}
vec4 pic(vec2 v,float l){float e=smoothstep(.0,.04,v.x)*smoothstep(1.,.99,v.x)*step(v.y,1.);return textureLod(uPh,clamp(v,.002,.998),l)*e;}
float spot(vec2 v,vec2 o,vec2 s){vec2 d=(v-o)/s;return exp(-dot(d,d));}
vec4 scene(vec2 p,vec2 uv){
  uv.x-=EX;p.x-=EX*3.5556; // the couple stays at the right edge of the screen
  float T=uT+uBeat*.9+(uS-.5)*3.;vec2 u=uv+vec2(.012*uM.x+.02*uV,0.);float b=uBass*uPlay;
  // darkness, with a breath of pink on her side and cyan on his
  float n=fbm(p*1.3+vec2(uT*.05,-uT*.03));vec3 c=INK*.30;
  c=mix(c,PINK*.42,exp(-length((p-vec2(.10,.10))*vec2(.9,1.))*1.7)*(.45+.8*n)*(1.+.5*b));c=mix(c,ACC*.34,exp(-length((p-vec2(1.55,.35))*vec2(1.,.9))*1.8)*(.5+.8*n)*(1.+.5*b));
  vec2 v=loc(sway(u,T));
  // a beam runs through the point where their foreheads meet
  vec2 k0=vec2(.452,.722);vec2 r=(v-k0)*vec2(1.122,1.);float sl=r.y-r.x*.135;vec3 side=mix(PINK,ACC,smoothstep(-.10,.10,r.x));
  float pw=.60+.25*sin(uT*.9)+.40*b+.6*uHit;float beam=(exp(-abs(sl)*170.)*.9+exp(-abs(sl)*28.)*.28)*exp(-abs(r.x)*(1.5-.5*min(b,1.)));c+=side*beam*pw*.9;
  // the couple
  vec4 K=pic(v,0.);vec3 k=K.rgb;float hi=max(k.r,max(k.g,k.b)),lo=min(k.r,min(k.g,k.b));float skin=smoothstep(.10,.34,hi)*smoothstep(.12,.40,(hi-lo)/(hi+.02))*K.a;
  c=mix(c,k*1.12+k*k*.35,K.a);
  // every grain of glitter catches the light at its own moment
  vec3 k2=pic(v,2.4).rgb;float h2=max(k2.r,max(k2.g,k2.b));float gl=smoothstep(.05,.26,hi-h2)*skin;
  vec2 id=floor(v*vec2(1010.,900.)/3.2);float q=h21(id);float tw=pow(.5+.5*sin(uT*(1.4+3.2*q)+q*61.+(v.x*9.+v.y*14.)-uBeat*2.6),6.);
  vec3 pure=k2/max(h2,.02);c+=mix(pure,vec3(1.),.45)*gl*(tw*(1.1+1.5*uHi*uPlay+1.4*b)+.10);
  c+=mix(pure,vec3(1.),.6)*step(.9905,h21(id+7.))*tw*skin*smoothstep(.16,.45,h2)*(.7+1.2*b);
  // blown-out patches of projected light wander over the skin and smear sideways
  float a=uT*.33+uBeat*.10;float s=spot(v,vec2(.57+.03*sin(a*1.3),.60+.025*cos(a)),vec2(.070,.030))+spot(v,vec2(.35+.03*cos(a*1.1),.57+.025*sin(a*.9)),vec2(.060,.028))
    +spot(v,vec2(.31+.10*sin(a*.7),.19+.04*cos(a*1.2)),vec2(.110,.045))+spot(v,vec2(.90+.03*sin(a*.8),.29+.08*sin(a)),vec2(.075,.050))+.8*spot(v,vec2(.73+.03*cos(a*.8),.36+.09*cos(a*.9)),vec2(.060,.040));
  if(s>.02){vec3 m=vec3(0.);float ro=floor(v.y*300.);float jl=.45+.9*h11(ro)*h11(floor(ro*.31)+3.);for(int i=-5;i<=5;i++){float f=float(i);vec4 g=pic(v+vec2(f*.011*jl,0.),1.6);m+=g.rgb*g.rgb*(1.-abs(f)*.13);}
    m*=.30;float l=max(m.r,max(m.g,m.b));float w=smoothstep(.04,1.5,s*l*(1.5+.7*b+.8*uHit))*K.a;w*=.72+.9*smoothstep(-.10,.16,hi-h2);c=mix(c,mix(m/max(l,.05),vec3(1.,.96,.98),.30+.45*smoothstep(.3,1.,l)),min(w,.86));}
  // glow and the kiss of light between them
  c+=(pic(v,4.).rgb*.55+pic(v,5.5).rgb*.7)*(.16+.38*b+.25*uHit);
  float d=length(r);c+=vec3(1.,.86,1.)*(exp(-d*58.)*1.5+exp(-d*13.)*.22)*pw;c+=mix(side,vec3(1.),.6)*exp(-abs(sl)*320.)*exp(-abs(r.x)*7.)*pw;
  // glitter dust comes off the skin and drifts through the dark
  for(int i=0;i<34;i++){float f=float(i),q1=h11(f*3.1+.6),q2=h11(f*7.7+2.);float t=fract(uT*(.025+.045*q1)+uBeat*.025+q2);
    vec2 o=vec2(mix(1.35,-.25,h11(f*1.9))-t*(.35+.7*q1)+.08*sin(uT*.7+f),mix(-.7,.85,q2)-.25*t+.05*sin(uT*.8+f*2.));float z=(.0028+.006*q1*q1*q1)*sin(3.1416*t);
    vec3 h=q1>.45?PINK:ACC;float fl=pow(.5+.5*sin(uT*(3.+4.*q2)+f*5.),3.);float g=length(p-o);c+=mix(h,vec3(1.),.35*fl)*(smoothstep(z,z*.5,g)*(.35+1.3*fl)+.16*exp(-g/(z*2.4+.001)))*step(.0006,z);}
  return vec4(c,0.);}`,
    print: `
vec3 print(vec2 uv,vec2 p){
  vec4 s=S(uv);vec3 c=s.rgb;float b=uBass*uPlay;
  // headline: wet fluorescent paint with a slow wave of colour
  vec2 u=uv+vec2(.0016*sin(uv.y*13.+uT*1.3),.003*sin(uv.x*9.+uT*1.1+uBeat))*(1.+2.5*b+6.*uHit+6.*abs(uV));
  float w=.5+.5*sin(uv.x*6.-uv.y*3.5-uT*.7-uBeat*1.2);vec3 Y=vec3(.90,1.,.04),k=mix(Y,vec3(1.,.95,.10),w*.6);
  float q=log2(float(textureSize(uTy,0).x)/1280.);vec3 g=vec3(0.);g+=textureLod(uTy,u,max(0.,4.+q)).r*.30;g+=textureLod(uTy,u,max(0.,5.6+q)).r*.40;g+=textureLod(uTy,u,max(0.,6.8+q)).r*.35;c+=Y*g*(.20+.35*b+.25*uHit);
  float e=.10*(1.+uPlay);float t2=R(u+vec2(-.006,.004)*(1.+1.5*b+2.*uHit)),t=R(u);c=mix(c,PINK,t2*(1.-t)*.95);
  c=mix(c,k*1.05,t);c+=t*.14*vec3(1.,1.,.7)*smoothstep(.55,.95,fbm(uv*vec2(30.,5.)+3.));
  c=mix(c,MILK,T(uv).g);return c;}`,
  },

  // 11 ------------------------------------------------------------------------------------------
  'hungover-in-hongdae': {
    accent: [0, 1, .45],
    photo: 'hongdae', fonts: ['kr'],
    type(d) {
      const f = F.kr;
      H(d, 'r', 'hungover', 40, 330, 270, { width: 960 });
      H(d, 'r', 'in hongdae', 40, 790, 330, { width: 960 });
      // real Korean only: hangover · Hongdae · hangover soup · karaoke · convenience store
      const s = d.sm ? 150 : 130;
      d.t('b', '숙취', 60, 535, s + 20, f, {}); 
      if (!d.sm) { [['해장국', 420, 470, 62], ['노래방', 680, 470, 62], ['편의점', 420, 540, 62], ['홍대', 680, 540, 62]].forEach(([w, x, y, z]) => d.t('b', w, x, y, z, f, {})); }
      const m = d.sm ? 44 : 40, k = d.sm ? 40 : 23;
      d.t('g', 'ultrapink', m, m, k, F.grotesk, { base: 'top' }); d.t('g', 'sin alma', 1600 - m, m, k, F.grotesk, { align: 'right', base: 'top' });
      if (!d.sm) { d.t('g', 'the morning after', 800, m, k, F.grotesk, { align: 'center', base: 'top' }); d.t('g', '11/11', m, 860, k, F.grotesk, { base: 'bottom' }); }
    },
    scene: `
vec3 street(vec2 u){vec2 v=fract(u*.5)*2.;v=min(v,2.-v);return texture(uPh,vec2(v.x*.6667,v.y),3.8).rgb;}
vec3 duo(vec3 c){float l=dot(c,vec3(.35,.5,.15));vec3 k=mix(INK*.4,PINK,smoothstep(.03,.48,l));k=mix(k,ROSE,smoothstep(.4,.7,l));k=mix(k,MILK,smoothstep(.62,.9,l));return mix(k,c*1.15,.28);}
float win(vec2 p,vec2 c,vec2 s){vec2 q=abs(p-c)-s;return max(q.x,q.y);}
vec4 scene(vec2 p,vec2 uv){
  // everything sways, twice
  float sw=.6+1.4*uPlay+3.*uHit;vec2 g=p;float gy=-.40;float wet=0.;
  if(g.y<gy){float dp=gy-g.y;g.y=gy+dp*.85;g.x+=.05*sin(g.y*26.+uT*1.6)*dp*2.+.10*(fbm(vec2(p.x*3.,p.y*14.)+uT*.2)-.5);wet=1.;}
  g+=.035*sw*vec2(sin(g.y*2.4+uT*.8),cos(g.x*1.9+uT*.6));g*=1.+.05*sin(uT*.5)-.06*uBass*uPlay;
  vec2 u=vec2(g.x*.36+.52+(uS-.5)*.35+.02*uM.x,g.y*.36+.66);vec2 of=vec2(.018,.004)*sw*sin(uT*.7);
  vec3 a=street(u),b=street(u+of),e=street(u-of*1.6);vec3 c=vec3(max(a.r,e.r*.8),mix(a.g,b.g,.5),max(a.b,b.b*.8));
  vec3 bl=vec3(0.);for(int i=0;i<8;i++){float f=float(i)*.785;bl+=street(u+vec2(cos(f),sin(f))*.035);}bl/=8.;
  c=duo(c)+PINK*pow(dot(bl,vec3(.4)),2.)*1.1;if(wet>.5){c=mix(duo(bl)*.55,c*.6,.45);c+=PINK*.10;}
  {float mx=max(c.r,max(c.g,c.b));if(mx>1.)c=mix(c/mx,vec3(1.),sat((mx-1.)*.12));c.b=min(c.b,mix(c.r*.72,c.b,.35));}
  // bokeh: the signs of the street, seen without glasses
  for(int i=0;i<18;i++){float f=float(i),h=h11(f*3.3+.4),k=h11(f*8.1+2.);vec2 o=vec2(mix(-1.9,1.9,h11(f*1.7+.2)),mix(-.25,.95,k))+.05*sw*vec2(sin(uT*.4+f),cos(uT*.33+f*2.));float z=.07+.13*h,e=length(g-o)-z*(1.+.12*uBass*uPlay);
    vec3 kc=h>.72?ACC:h>.45?MILK:h>.2?ROSE:HOT;c=mix(c,kc,(smoothstep(.006,-.006,e)*.30+.35*smoothstep(.012,.0,abs(e+.008)))*(wet>.5?.35:.9));}
  // photo booth windows: Phil the morning after, and the gate at night
  float m=0.;
  for(int i=2;i>=0;i--){float f=float(i);vec2 ce=vec2(1.22-f*.075,.14+f*.075)+.012*sw*vec2(sin(uT*.8+f*.5),cos(uT*.7+f*.5))*(f+1.);ce+=f*vec2(-.04,.03)*(uPlay+uHit*2.);vec2 hs=vec2(.45,.45);
    float w=win(p,ce,hs),bar=win(p,ce+vec2(0.,hs.y+.035),vec2(hs.x,.035));float sd=win(p-vec2(.03,-.035),ce+vec2(0.,.035),hs+vec2(0.,.035));
    c=mix(c,INK*.3,smoothstep(.02,.0,sd)*.55);
    if(w<0.){vec2 q=(p-ce)/hs*.5+.5;vec2 z=(q-.5)*(.92-.10*uBass*uPlay)+.5;vec2 k=vec2(.02*sw*sin(uT*.9+f),.0);
      vec3 x=vec3(texture(uPh,vec2(.6667+.3333*sat(z.x+k.x),.5+.5*sat(z.y))).r,texture(uPh,vec2(.6667+.3333*sat(z.x),.5+.5*sat(z.y))).g,texture(uPh,vec2(.6667+.3333*sat(z.x-k.x*1.4),.5+.5*sat(z.y+.01))).b);
      float l=dot(x,vec3(.45,.4,.15));vec3 y=mix(INK*.7,PINK,smoothstep(.05,.42,l));y=mix(y,ROSE,smoothstep(.38,.62,l));y=mix(y,MILK*1.1,smoothstep(.55,.85,l));c=y;m=1.;}
    if(bar<0.){c=i==1?MILK:i==0?ACC:PINK;vec2 bt=p-(ce+vec2(hs.x-.04,hs.y+.035));if(max(abs(bt.x),abs(bt.y))<.018)c=INK;m=1.;}
    if(abs(max(min(w,bar),-1.))<.004)c=INK;}
  {vec2 ce=vec2(.80,-.56)+.012*sw*vec2(sin(uT*.6+3.),cos(uT*.9)),hs=vec2(.24,.24);float w=win(p,ce,hs),bar=win(p,ce+vec2(0.,hs.y+.03),vec2(hs.x,.03));
    float sd=win(p-vec2(.03,-.03),ce+vec2(0.,.03),hs+vec2(0.,.03));c=mix(c,INK*.3,smoothstep(.02,.0,sd)*.55);
    if(w<0.){vec2 q=(p-ce)/hs*.5+.5;q.x+=.012*sw*sin(q.y*12.+uT*1.5);vec3 x=texture(uPh,vec2(.6667+.3333*sat(q.x),.5*sat(q.y))).rgb;float l=dot(x,vec3(.35,.5,.15));c=mix(INK,PINK,smoothstep(.04,.4,l));c=mix(c,MILK,smoothstep(.45,.85,l));c=mix(c,CYAN,.35*smoothstep(.1,.3,x.b-x.r));m=1.;}
    if(bar<0.){c=MILK;m=1.;}if(abs(max(min(w,bar),-1.))<.004)c=INK;}
  return vec4(c,m);}`,
    print: `
vec3 print(vec2 uv,vec2 p){
  float sw=.5+uPlay*1.2+uHit*3.+abs(uV)*3.;vec2 w=vec2(sin(uv.y*7.+uT*.9)*.004,sin(uv.x*5.+uT*.8)*.007)*sw;vec4 s=S(uv);vec3 c=s.rgb;
  vec2 o1=vec2(.010*sin(uT*.7)+.004,.010*cos(uT*.55))*sw;
  float t=R(uv+w),a=R(uv+w+o1*1.3),b=R(uv+w-o1*1.1);float g=0.;for(int i=0;i<8;i++){float f=float(i)*.785;g+=R(uv+w+vec2(cos(f)*.5625,sin(f))*.018);}g/=8.;
  float k=1.-s.a;c+=PINK*g*.5*k;c=mix(c,PINK,a*.85*k);float up=step(.5,uv.y);c=mix(c,mix(ACC,vec3(.10,.0,.10),up),b*.8*k*(1.-a));c=mix(c,mix(MILK,mix(ACC,MILK,.35),up),t*k);
  float n=T(uv+w*.6).b,ng=0.;for(int i=0;i<8;i++){float f=float(i)*.785;ng+=T(uv+w*.6+vec2(cos(f)*.5625,sin(f))*.010).b;}ng/=8.;
  float fl=.8+.2*step(.12,fract(uT*1.3));c*=1.-.45*ng*k;c+=PINK*ng*.9*fl;c=mix(c,mix(ACC,MILK,.35),n*fl);
  // overexposed breathing
  c+=(MILK-c)*(.05+.05*sin(uT*.6)+.22*uHit+.06*uBass*uPlay)*smoothstep(1.2,.0,length(p-vec2(1.1,.2)));
  c=mix(c,MILK,T(uv).g);return c;}`,
  },
};

export const FONTS = F;
