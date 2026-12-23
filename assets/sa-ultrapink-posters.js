// ultrapink · the 11 posters (one per track) for the homepage slider (sections/sa-ultrapink.liquid).
// Every poster = a "scene" shader (3D / photo artwork), a "print" shader (type, colour, print effects)
// and a type layout drawn on a canvas, so the lettering can melt, slice and hide behind the artwork.
//
// Live inputs in every shader:
//   uT time · uS page scroll 0..1 (0.5 = poster centred) · uV scroll speed -1..1 · uM pointer -1..1
//   uPlay 0..1 song is playing · uBass/uMid/uHi music levels · uBeat music-driven clock · uHit tap impulse 1 -> 0
// Type layers: texture channels r (headline), g and b (secondary), each 0..1.

const COMMON = `#version 300 es
precision highp float;
uniform vec2 uRes; uniform float uT,uS,uV,uPlay,uBass,uMid,uHi,uBeat,uHit; uniform vec2 uM,uTap;
uniform sampler2D uPh; out vec4 o;
const vec3 INK=vec3(.071), PINK=vec3(.988,.016,.549), HOT=vec3(1.,.22,.66), ROSE=vec3(1.,.62,.84), MILK=vec3(.985,.945,.965),
  WINE=vec3(.36,.0,.20), GREY=vec3(.537), CYAN=vec3(0.,.878,1.);
//ACCENT
#define PI 3.14159265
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
const SCENE_MAIN = `
void main(){vec2 uv=gl_FragCoord.xy/uRes,p=(gl_FragCoord.xy*2.-uRes)/uRes.y;o=scene(p,uv);}`;
const PRINT_HEAD = `
uniform sampler2D uSc,uTy; uniform float uGrain;
vec4 S0(vec2 u){return texture(uSc,clamp(u,.001,.999));}
vec4 S(vec2 u){vec2 t=1./vec2(textureSize(uSc,0));vec3 w=vec3(.3,.55,.15);vec4 M=S0(u);
  float a=dot(S0(u+vec2(-t.x,t.y)).rgb,w),b=dot(S0(u+t).rgb,w),c=dot(S0(u-t).rgb,w),d=dot(S0(u+vec2(t.x,-t.y)).rgb,w),m=dot(M.rgb,w);
  float lo=min(m,min(min(a,b),min(c,d))),hi=max(m,max(max(a,b),max(c,d)));if(hi-lo<.06)return M;
  vec2 v=vec2(-((a+b)-(c+d)),(a+c)-(b+d));v=clamp(v/(min(abs(v.x),abs(v.y))+max((a+b+c+d)*.03,.008)),-6.,6.)*t;
  vec4 A=.5*(S0(u-v*.1667)+S0(u+v*.1667)),B=A*.5+.25*(S0(u-v*.5)+S0(u+v*.5));float l=dot(B.rgb,w);return l<lo||l>hi?A:B;}
vec3 TL(vec2 u,float l){vec2 a=step(0.,u)*step(u,vec2(1.));return textureLod(uTy,u,max(0.,l+log2(float(textureSize(uTy,0).x)/1280.))).rgb*a.x*a.y;}
vec3 T(vec2 u){vec2 a=step(0.,u)*step(u,vec2(1.));return texture(uTy,u).rgb*a.x*a.y;}
float R(vec2 u){return T(u).r;}
`;
const PRINT_MAIN = `
void main(){vec2 uv=gl_FragCoord.xy/uRes,p=(gl_FragCoord.xy*2.-uRes)/uRes.y;
  vec3 c=print(uv,p);
  float l=dot(c,vec3(.3,.6,.1)), g=h21(gl_FragCoord.xy*uGrain+fract(floor(uT*14.)*.137)*913.)-.5;
  float g2=ns(gl_FragCoord.xy*uGrain*.55+floor(uT*14.)*7.3)-.5;
  c+=(g*.12+g2*.07)*(.55+.45*smoothstep(1.,.35,l));
  o=vec4(sat(c),1.);}`;

const head = (p) => COMMON.replace('//ACCENT', `const vec3 ACC=vec3(${p.accent.map((v) => v.toFixed(3)).join()});`);
export const scene = (p) => head(p) + p.scene + SCENE_MAIN;
export const print = (p) => head(p) + PRINT_HEAD + p.print + PRINT_MAIN;

// ---- type helpers -------------------------------------------------------------------------
// Layouts are written for a 1600 x 900 sheet. sm = small screen: less and larger small print.
const F = { grotesk: 'UP Grotesk', jp: 'UP JP', kr: 'UP KR' };
// Headlines: one voice for the whole album. Heavy grotesk, set tight, like on 'dildo of consequences'.
const H = (d, l, str, x, y, s = 262, o = {}) => d.t(l, str, x, y, s, F.grotesk, { track: -0.055, ...o });
const frame = (d, n, opt = {}) => {
  const l = opt.layer || 'g', s = d.sm ? 40 : 23, m = d.sm ? 44 : 40, f = F.grotesk;
  d.t(l, 'ultrapink', m, m, s, f, { base: 'top' });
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
    type(d) { H(d, 'r', 'want u', 40, 318); H(d, 'r', 'so', 40, 538); H(d, 'r', 'badly', 40, 758); frame(d, '01', { foot: 'next stop: your place' }); },
    scene: `
float beat(){float t=fract(uT*.95);return (exp(-t*9.)+.65*exp(-abs(t-.24)*14.))*(1.-.6*uPlay)+uPlay*uBass*1.1+uHit*.9;}
float heart2(vec2 p){p.x=abs(p.x);p.y+=.55;if(p.y+p.x>1.)return sqrt(dot(p-vec2(.25,.75),p-vec2(.25,.75)))-.35355;
  vec2 a=p-vec2(0.,1.),b=p-.5*max(p.x+p.y,0.);return sqrt(min(dot(a,a),dot(b,b)))*sign(p.x-p.y);}
float gB;
float map(vec3 p){float b=.60*(1.+.085*gB);p/=b;
  p.xz*=rot(sin(uT*.6)*.42+uM.x*.5+(uS-.5)*2.2);p.xy*=rot(-.16+.07*sin(uT*.8));
  float R=length(p);if(R>1.75)return (R-1.55)*b;
  // cube-root form of the algebraic heart: no flat spot at the waist, so no crease
  float q=p.x*p.x+p.y*p.y+2.25*p.z*p.z-1.,k=pow(p.x*p.x+.1125*p.z*p.z+.0004,1./3.),w=p.y/(3.*k*k);
  vec3 g=vec3(2.*p.x*(1.-w),2.*p.y-k,p.z*(4.5-.225*w));return clamp((q-p.y*k)/(length(g)+.25),-.3,.3)*b*.7;}
${MARCH(90, '6.')}
vec4 scene(vec2 p,vec2 uv){
  gB=beat();vec2 hc=vec2(.86,.02),q=p-hc;float sp=uT*.35+uBeat*.8+uS*4.;
  // the tunnel: clean light trails racing out of the heart
  float d=pow(pow(abs(q.x)/1.5,4.)+pow(abs(q.y)/.9,4.),.25)+.02,z=1./d,a=atan(q.y,q.x*.62)/6.2832;
  vec3 c=mix(vec3(1.,.80,.91),ROSE,smoothstep(.1,1.5,d));
  for(int i=0;i<3;i++){float f=float(i),n=18.+f*20.,id=floor(a*n),h=h11(id+f*71.),x=abs(fract(a*n)-.5);
    float len=fract(z*(.06+.07*h)+sp*(.35+h*.6)+h*9.),e=fwidth(a*n);e=min(e,.5);
    float s=smoothstep(.0,.75,len)*smoothstep(1.,.97,len)*step(.45,h)*smoothstep(.36+e,.30-e,x);
    vec3 k=h>.90?ACC:h>.70?PINK:h>.57?HOT:MILK;c=mix(c,k,s*smoothstep(.05,.5,d)*.92);}
  float rib=abs(fract(z*.42+sp*.8)-.5);c=mix(c,PINK,smoothstep(.03+.02*z*.3,.0,rib)*.55*smoothstep(4.5,1.,z));
  c=mix(c,MILK,exp(-d*5.)*.9);
  // every beat sends a heart outwards
  for(int i=0;i<3;i++){float t=fract(uT*.32+uBeat*.10+float(i)/3.);float h=heart2(q/(.75+t*1.9)*vec2(.92,.92)-vec2(0.,.06))*(.75+t*1.9);c=mix(c,i==1?ACC:PINK,smoothstep(.012,.006,abs(h))*(1.-t)*(1.-t)*.9);}
  // sparks
  for(int i=0;i<30;i++){float f=float(i),h=h11(f*5.3+.7),k=h11(f*2.1+3.);float t=fract(uT*(.22+.35*h)+uBeat*.22+k);
    float an=6.2832*k+f+.25*sin(uT+f);float R=.38+pow(t,.65)*(1.0+.7*h)*(1.+.35*uHit);vec2 D=vec2(cos(an),sin(an)),g=q-D*R-vec2(0.,-.35*t*t);
    float u=dot(g,D),v=dot(g,vec2(-D.y,D.x)),L=.06+.13*(1.-t);float s=smoothstep(.0055,.002,abs(v)*(1.+3.*smoothstep(0.,-L,u)))*smoothstep(-L,0.,u)*smoothstep(.006,.0,u);
    c=mix(c,mix(ACC,MILK,smoothstep(-L*.5,0.,u)),s*(1.-t)*(.55+.45*uPlay+uHit));}
  float m=0.;vec3 S0=c;
  // sparkles behind and in front of the heart
  vec3 ro=vec3(0.,0.,-3.4),rd=normalize(vec3(q,2.75));float t=march(ro,rd,2.);vec3 hrt=c;float hit=0.;
  float sh=smoothstep(.62,.1,length((q-vec2(.03,-.16))*vec2(1.,1.08)));c=mix(c,PINK*.8,sh*.45);
  if(t>0.){vec3 P=ro+rd*t,n=nrm(P);hrt=balloon(mix(PINK,ACC,.42+.35*n.x),WINE*1.1,n,rd,1.);hit=1.;}
  for(int i=0;i<22;i++){float f=float(i),h=h11(f*7.7+1.),w=uT*(.35+.25*h)+f*2.399+uBeat*.25;float dep=sin(w);
    vec2 o=vec2(cos(w)*(.72+.35*h),(h11(f+4.)-.5)*1.45+.10*sin(w*1.7));float z0=(.085+.14*h*h)*(1.+.30*dep)*(.55+.45*sin(uT*2.6+f*4.))*(1.+.5*gB*h);
    if(dep<0.&&hit>.5)continue;vec2 g=(q-o)/max(z0,.004);g*=rot(.25*sin(uT+f));if(dot(g,g)>1.2)continue;float e=spark(g);float al=smoothstep(.05,-.05,e);
    vec3 k=mix(MILK*1.1,h>.55?ACC:PINK,smoothstep(-.55,.0,e)*.75);if(dep>0.&&hit>.5)hrt=mix(hrt,k,al);else{c=mix(c,k,al);m=max(m,al);}}
  if(hit>.5){c=hrt;m=1.;}
  return vec4(c,m);}`,
    print: `
vec3 print(vec2 uv,vec2 p){
  vec4 s=S(uv);vec3 c=s.rgb;vec2 c0=vec2(.742,.51);float k=.02+.10*abs(uV)+.03*uBass*uPlay+.14*uHit,sm=0.;
  for(int i=1;i<14;i++){float f=float(i)/13.;sm+=R(c0+(uv-c0)*(1.-k*f*1.6))*(1.-f);}
  float t=R(uv);c=mix(c,PINK,sat(sm/3.5)*(1.-t)*(1.-s.a)*.85);c=mix(c,INK,t*(1.-s.a));
  c=mix(c,INK,T(uv).g);return c;}`,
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
      d.t('r', 'ultrapink', m, m, fs, g, { base: 'top' }); d.t('r', 'sin alma', 1600 - m, m, fs, g, { align: 'right', base: 'top' });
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
    accent: [0, .80, .95],
    type(d) { H(d, 'r', 'drifting', 40, 318); [...'away'].reduce((x, c, i) => { H(d, 'b', c, x, 540); return x + [142, 214, 142, 140][i] ; }, 40); frame(d, '03', { mid: 'weightless', foot: 'no signal out here' }); },
    scene: `
float gI;vec3 gQ;
vec3 pos(int i){float t=uT*.35+uBeat*.12,f=float(i);
  if(i==0)return vec3(1.02+.10*sin(t),.20+.05*sin(t*2.6)+.05*uBass*uPlay+.12*uHit,.55+(uS-.5)*2.4+.12*cos(t*.8));
  return i==1?vec3(-.35+.2*sin(t+1.),.16+.04*sin(t*2.2+1.),5.2+(uS-.5)*3.):i==2?vec3(3.6+.2*sin(t+2.),.15+.04*sin(t*2.+2.),9.):vec3(.9,.15,17.);}
float map(vec3 w){float d=1e3;for(int i=0;i<4;i++){vec3 p=w-pos(i);float f=float(i),L=length(p);if(L>1.25){d=min(d,L-1.05);continue;}
    p.yz*=rot(.10*sin(uT*.9+f)+.12*uBass*uPlay-.10*uV);p.xy*=rot(.10*sin(uT*.7+f*2.)+.15*uHit);p.xz*=rot(uT*.22+f*1.3+uBeat*.12+uM.x*.4);
    float a=atan(p.z,p.x);float R=length(p.xz)-.60;float puff=.235-.010*pow(abs(cos(a*4.)),24.);
    float t=length(vec2(R,p.y))-puff;if(t<d){d=t;gI=a;gQ=p;}}
  return d*.9;}
${MARCH(80, '26.')}
vec3 haze(float y){vec3 c=mix(MILK,vec3(1.,.78,.90),smoothstep(.0,.10,y));c=mix(c,ROSE,smoothstep(.05,.20,y));return mix(c,HOT,smoothstep(.16,.42,y));}
vec3 sky(vec3 rd){float y=rd.y;vec3 c=haze(y);
  vec2 s=vec2(rd.x/rd.z-.46,y/rd.z-.165);float r=length(s);c=mix(c,MILK*1.02,smoothstep(.100,.0987,r));
  c=mix(c,mix(ACC,MILK,.25),smoothstep(.0022,.0008,abs(r-.120-.01*uBass*uPlay))*.9);c=mix(c,MILK,smoothstep(.0018,.0006,abs(r-.142-.02*uBass*uPlay))*.8);
  return c;}
vec3 skin(vec3 P,vec3 rd){map(P);float a=gI;vec3 q=gQ;vec3 n=nrm(P);float ao=occ(P,n);
  float k=fract(a/6.2832*8.+.0),e=fwidth(a/6.2832*8.);e=min(e,.1);float st=smoothstep(.0,e+.004,k)*smoothstep(.5+e,.5,k);
  float seam=smoothstep(.030+e,.018,min(abs(k),min(abs(k-.5),abs(k-1.))));
  vec3 col=mix(PINK,vec3(1.,.93,.96),st),sh=mix(WINE*1.2,PINK*.80,st);col=mix(col,ACC,seam);sh=mix(sh,ACC*.5,seam);
  return balloon(col,sh,n,rd,ao);}
vec4 scene(vec2 p,vec2 uv){
  vec3 ro=vec3(.0,1.45,-3.1),rd=normalize(vec3(p.x+.04*uM.x,p.y-.30-.03*uM.y,2.05));rd.yz*=rot(.09);
  vec3 c=sky(rd);float t=march(ro,rd,1.),m=0.;float tw=rd.y<0.?-ro.y/rd.y:1e3;
  if(t>0.&&t<tw){c=mix(skin(ro+rd*t,rd),haze(.05),1.-exp(-pow(max(t-3.,0.)*.055,1.6)));m=smoothstep(7.,5.,t);}
  else if(rd.y<0.){vec3 W=ro+rd*tw;vec3 r0=pos(0);
    // hypnotic water: contour bands running away from the rings
    vec2 x=W.xz;vec2 g=x+vec2(.16*sin(x.y*1.3+uT*.5),.16*sin(x.x*1.6-uT*.4));float D=length(g-r0.xz);
    for(int i=1;i<3;i++){float e=length(g-pos(i).xz);D=smin(D,e*1.25,1.6);}
    float v=D*2.6-uT*.45-uBeat*.6+.35*sin(atan(g.y-r0.z,g.x-r0.x)*3.+uT*.3)*(1.+uBass*uPlay);float e=min(fwidth(v),.5);
    float k=fract(v),id=mod(floor(v),4.);vec3 A=id<1.?PINK:id<2.?MILK:id<3.?HOT:MILK,B=id<1.?MILK:id<2.?HOT:id<3.?MILK:PINK;
    vec3 w=mix(A,B,smoothstep(1.-2.*e-.01,1.,k));w=mix(w,mix(ACC,w,.12),smoothstep(.10+e,.10,k)*step(.5,id)*step(id,1.5));
    w=mix(w,ROSE,.30);w=mix(w,vec3(1.,.72,.87),smoothstep(.2,.9,e));
    float sh=smoothstep(.34,.10,abs(length((x-r0.xz)-vec2(.10,-.02))-.60))*.55;w=mix(w,WINE*1.3,sh);
    // mirror of the ring
    vec3 nn=normalize(vec3(.05*sin(v*6.283),1.,.05*cos(v*6.283))),rr=reflect(rd,nn);float f=.10+.75*pow(1.-sat(-rd.y),5.);float tr=march(W+vec3(0.,.01,0.),rr,.02);
    vec3 re=tr>0.?skin(W+rr*tr,rr):sky(rr);w=mix(w,re,tr>0.?max(f,.42):f);
    c=mix(w,haze(0.),1.-exp(-pow(tw*.055,2.2)));}
  return vec4(c,m);}`,
    print: `
vec3 print(vec2 uv,vec2 p){
  vec4 s=S(uv);vec3 c=s.rgb;float dr=.35+uPlay*.65+uHit*1.2+abs(uV)*2.;
  // 'away' really does: every letter leaves a wake and bobs on its own
  for(int i=8;i>=0;i--){float f=float(i);vec2 v=uv;float L=floor((uv.x*1600.-40.)/160.);
    v.x-=f*.0075*dr;v.y+=.010*dr*sin(uT*1.1+uv.x*9.-f*.35)+f*.0045*dr;v.x+=.004*dr*sin(uT*.8+uv.y*8.+f*.3);
    float t=T(v).b;vec3 k=i==0?INK:mix(PINK,mix(MILK,ACC,step(6.5,f)),f/8.);c=mix(c,k,t*(i==0?1.:.85-.08*f)*(1.-s.a));}
  vec2 u=uv+vec2(0.,.004*dr*sin(uv.x*7.+uT*.9));c=mix(c,INK,R(u)*(1.-s.a));
  c=mix(c,INK,T(uv).g);return c;}`,
  },

  // 04 ------------------------------------------------------------------------------------------
  'glitter-gladiator': {
    accent: [1, .68, .05],
    photo: 'gladiator',
    type(d) {
      H(d, 'r', 'glitter', 40, 318); H(d, 'b', 'gladiator', 40, 770, 262);
      frame(d, '04', { noMid: true, foot: 'Tempelhofer Feld' });
    },
    scene: `
float gM;
float ell(vec3 p,vec3 r){float k=length(p/r);return (k-1.)*min(r.x,min(r.y,r.z))*mix(1.,1.15,sat(k-1.));}
vec3 toH(vec3 p){p-=vec3(0.,-.06+.05*sin(uT*.8)+.05*uBass*uPlay,0.);p.xy*=rot(.05*sin(uT*.6));p.yz*=rot(-.08+uM.y*.15);p.y*=1.;p.xz*=rot(3.1416+.55*sin(uT*.35+3.4)+uM.x*.4+(uS-.5)*2.6+uHit*1.2);return p;}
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
  float cr=max(max(abs(p.x)-.075+.02*sin(rr*30.),rr-1.0-br),.60-rr);cr=max(cr,-(c.x+.42*step(0.,-c.y)-.05));cr=max(cr,c.y-.42);
  float hold=max(max(abs(p.x)-.05,rr-.68),.55-rr);hold=max(hold,-(c.x+.40*step(0.,-c.y)-.02));hold=max(hold,c.y-.45);
  d=min(d,hold);
  if(cr<d){d=cr;gM=1.;}
  return d*.62;}
${MARCH(84, '6.')}
vec4 scene(vec2 p,vec2 uv){
  float set=(uS-.5)*.5;vec2 sun=vec2(-.10,-.16-set);
  float y=p.y;vec3 c=mix(MILK,ROSE,smoothstep(-.42,-.12,y));c=mix(c,PINK,smoothstep(-.2,.35,y+.1*fbm(p*1.5+uT*.03)));c=mix(c,WINE,smoothstep(.2,.95,y));c=mix(c,INK,smoothstep(.75,1.3,y));
  float cl=fbm(vec2(p.x*1.1+uT*.03,p.y*5.));c=mix(c,mix(ROSE,ACC,.55),smoothstep(.52,.8,cl)*.55*smoothstep(.75,-.2,y));
  float sd=length(p-sun);c=mix(c,mix(ACC,MILK,.45)*1.05,smoothstep(.27,.26,sd)*step(.0,sin(p.y*60.+uT)+1.4-smoothstep(.0,-.3,p.y-sun.y)*1.6));c+=PINK*.55*exp(-sd*2.6);
  float ang=atan(p.y-sun.y,p.x-sun.x);c+=ROSE*.16*smoothstep(.2,.9,sin(ang*14.+uT*.3))*smoothstep(2.,.2,sd)*(.5+uMid);
  // Tempelhofer Feld
  float hz=-.44;vec2 f=vec2(uv.x+.01*uM.x,.0);float yy=(p.y-hz);f.y=.735+yy*.62;
  float L=texture(uPh,vec2(f.x,f.y)).r;
  float gr=smoothstep(.015,-.03,yy);
  vec3 grass=mix(INK*.55,mix(WINE,PINK,.65),smoothstep(.12,.75,L));grass=mix(grass,ROSE,smoothstep(.6,1.,L)*.8);
  grass+=mix(PINK,ROSE,.5)*exp(-abs(p.x-sun.x)*3.)*L*.9*smoothstep(-.6,.0,yy);
  float sil=smoothstep(.42,.22,L)*smoothstep(.34,.26,yy);c=mix(c,INK*.7,sil*(1.-gr));c=mix(c,grass,gr);
  vec3 ro=vec3(0.,-.05,-4.),rd=normalize(vec3(p.x-.62,p.y-.06,3.35));float m=0.,t=march(ro,rd,2.6);
  float sh=smoothstep(.75,.0,length((p-vec2(.62,-.86))*vec2(1.,3.6)));c*=1.-.7*sh*gr;
  if(t>0.){vec3 P=ro+rd*t;map(P);float mt=gM;vec3 n=nrm(P),q=toH(P);
    vec2 cell=floor(vec2(atan(q.x,q.z)*110.,q.y*150.));float tw=h21(cell);float spk=pow(sat(sin(tw*90.+uT*(2.+4.*tw)+dot(P,vec3(9.)))),24.)*step(.55,tw);
    vec3 r=reflect(rd,normalize(n+(tw-.5)*.16)),e=studio(r);float f=pow(1.-max(dot(n,-rd),0.),4.);
    if(mt>.5){float br=.5+.5*sin(atan(q.y,q.z)*70.);c=mix(WINE,PINK*1.15,.35+.65*br*sat(.6+.6*n.y));c+=ROSE*spk*2.5;c+=ROSE*f*.6;}
    else{e=soft(r);e=mix(e,smoothstep(vec3(0.),vec3(1.1),e),.8);c=mix(e*mix(vec3(1.),ACC*1.25,.38+.3*n.y),e*ROSE,.3);c=mix(c,MILK,f*.5);c+=MILK*spk*(1.2+2.*uHi*uPlay);
      float in_=smoothstep(.50,.44,length((q-vec3(0.,.1,0.))/vec3(1.,1.12,1.15)));c=mix(c,INK*.3+PINK*(.25+.9*uBass*uPlay)*smoothstep(.3,.0,abs(q.y-.02)),in_);}
    m=1.;}
  return vec4(c,m);}`,
    print: `
vec3 print(vec2 uv,vec2 p){
  vec4 s=S(uv);vec3 c=s.rgb;vec2 u=uv+vec2(0.,(uS-.5)*.06);
  float t=R(u);float sh=fract(uv.x*1.2-uv.y*.5-uT*.12-uBeat*.05);
  vec3 g=mix(MILK,vec3(1.,.86,.94),smoothstep(.75,.35,uv.y));g=mix(g,MILK*1.1,smoothstep(.06,.0,abs(sh-.5)));
  float e=sat(max(R(u+vec2(-.0022,.004)),R(u+vec2(-.0044,.008)))-t);c=mix(c,WINE,e*(1.-s.a));c=mix(c,g,t*(1.-s.a));
  // second line stands in front, on the grass
  vec2 w=uv-vec2(0.,(uS-.5)*.05);float b=T(w).b,be=sat(max(T(w+vec2(-.0022,.004)).b,T(w+vec2(-.0044,.008)).b)-b);
  float sf=0.;for(int i=1;i<6;i++)sf+=T(w+vec2(-.0025,.006)*float(i)*1.6).b;c*=1.-.09*sf*(1.-b);c=mix(c,PINK,be);
  c=mix(c,mix(g,MILK,.5),b);t=max(t,b);
  vec2 k=uv*vec2(96.,54.);vec2 id=floor(k);float h=h21(id);vec2 q=fract(k)-.5-(h22(id)-.5)*.6;
  float st=(.010/(abs(q.x)+.02)*.02/(abs(q.y)+.02))*step(.965-.05*uHi*uPlay-.1*uHit,h)*pow(.5+.5*sin(uT*3.+h*80.),8.);
  c+=MILK*min(st*3.,1.)*(t*.9+s.a*.5+.25);
  c=mix(c,MILK,T(uv).g);return c;}`,
  },

  // 05 ------------------------------------------------------------------------------------------
  'pleasure-prophet': {
    accent: [.36, .08, 1],
    type(d) { H(d, 'r', 'pleasure', 1560, 510, 252, { align: 'right' }); H(d, 'r', 'prophet', 1560, 726, 252, { align: 'right' }); frame(d, '05', { mid: 'the dancefloor is the temple', foot: 'come as you are' }); },
    scene: `
const vec2 C=vec2(-1.02,-.10);
vec4 tile(vec3 n){ // mirror tiles on a ball: centre direction + distance to the joint
  float la=asin(clamp(n.y,-1.,1.)),N=20.,i=floor(la/PI*N+.5),lc=i*PI/N,cnt=max(3.,floor(cos(lc)*N*2.)),lo=atan(n.x,n.z)/6.2832*cnt,j=floor(lo+.5),oc=j*6.2832/cnt;
  float e=min(.5-abs(la/PI*N-i),.5-abs(lo-j));vec3 d=vec3(sin(oc)*cos(lc),sin(lc),cos(oc)*cos(lc));return vec4(d,e);}
float map(vec3 p){p.y-=.80+.03*sin(uT*1.1)+.04*uBass*uPlay+.08*uHit;p.yz*=rot(1.5708-.36+.06*sin(uT*.7));p.xy*=rot(.12);return torus(p,.44,.042);}
${MARCH(60, '7.')}
vec4 scene(vec2 p,vec2 uv){
  float yaw=uT*.28+uBeat*.35+uS*3.+uM.x*.3;vec2 q=p-C-vec2(0.,.015*sin(uT*.9));float r=length(q),a=atan(q.y,q.x);
  vec3 c=mix(HOT,PINK,smoothstep(.2,1.3,r));c=mix(c,mix(ACC,ROSE,.18),smoothstep(1.3,3.4,r+.35*p.y)*.95);
  // revelation: rays and sacred geometry, drawn with a fine pen
  float ray=smoothstep(.0,.9,sin(a*14.+uT*.15)*.5+.5);c=mix(c,ROSE,ray*.45*smoothstep(2.4,.5,r)*(.8+.6*uMid*uPlay));
  float ln=0.;float R0=.52;for(int i=0;i<12;i++){float w=float(i)*.5236+uT*.05+uBeat*.05;ln=max(ln,line(length(q-R0*vec2(cos(w),sin(w)))-R0*1.0,.0012));ln=max(ln,line(length(q-1.02*vec2(cos(w+.2618),sin(w+.2618)))-R0*.52,.0010)*.8);}
  ln=max(ln,line(r-1.04,.002));ln=max(ln,line(r-1.30-.03*uBass*uPlay,.0014));ln=max(ln,line(r-1.55-.05*uBass*uPlay,.001));c=mix(c,MILK,ln*.75);
  // light dots thrown by the mirrors
  vec3 v=normalize(vec3(q*.75,.55));v.xz*=rot(-yaw*.6);vec4 tl=tile(v);float dt=smoothstep(.985,.9985,1.-(1.-dot(v,tl.xyz))*9.);float h=h21(floor(tl.xy*57.)+floor(tl.z*41.));
  c=mix(c,h>.8?mix(ACC,MILK,.35):MILK,dt*step(.38,h)*smoothstep(.62,1.,r)*(.55+.45*sin(uT*2.+h*40.)*.5+.5*uHi*uPlay));
  float m=0.,B=.60*(1.+.025*uBass*uPlay);
  c=mix(c,WINE,smoothstep(.30,.0,abs(r-B))*.35*step(B,r));
  vec3 ro=vec3(0.,0.,-4.),rd=normalize(vec3(q/4.*3.,3.));
  // halo behind and in front of the ball
  float t=march(ro,rd,2.);vec3 hc=c;float hz=9.;if(t>0.){vec3 P=ro+rd*t,n=nrm(P);hz=P.z;hc=chrome(n,rd,vec3(1.,.93,.98),1.);hc=mix(hc,MILK*1.15,.72+.25*uBass*uPlay);}
  if(r<B){vec3 n=vec3(q/B,0.);n.z=-sqrt(max(0.,1.-dot(n.xy,n.xy)));vec3 w=n;w.xz*=rot(yaw);w.xy*=rot(.12);vec4 T=tile(w);float id=h21(floor(T.xy*61.)+floor(T.z*37.));
    vec3 fn=T.xyz+(vec3(id,fract(id*7.3),fract(id*13.7))-.5)*.10;fn.xy*=rot(-.12);fn.xz*=rot(-yaw);fn=normalize(fn);
    vec3 rf=reflect(vec3(0.,0.,1.),fn);vec3 e=soft(rf);e=mix(e,smoothstep(vec3(0.),vec3(1.),e),.9);e*=.55+.9*fract(id*3.7);
    float gl=pow(sat(dot(rf,normalize(vec3(-.5,.6,-.62)))),14.)+pow(sat(dot(rf,normalize(vec3(.75,-.1,-.6)))),30.)*.8;vec3 b=e+vec3(1.)*gl*1.2;b=mix(b,ACC*1.1,smoothstep(.72,.95,id)*.55);
    float tw=step(.93,fract(id*5.1+uT*.35+uBeat*.3));b+=MILK*tw*.9;
    float jw=.055/max(.25,-n.z);b=mix(WINE*.45,b,smoothstep(jw*.5,jw*1.3,T.w));b*=mix(.45,1.,smoothstep(1.02,.55,r/B));b+=ACC*.5*pow(r/B,6.)*smoothstep(-.2,.9,n.x);
    float eA=smoothstep(B,B-.006,r);c=mix(c,b,eA);m=eA;}
  if(t>0.&&(r>B||hz<0.)){c=hc;m=1.;}
  c+=mix(MILK,ACC,.25)*.30*exp(-abs(length((q-vec2(0.,.82))*vec2(1.,2.7))-.44)*9.)*(1.+uBass*uPlay);
  // flares
  for(int i=0;i<5;i++){float f=float(i);vec2 o=vec2(cos(f*2.4+uT*.12),sin(f*1.9+1.))*B*.72;float z0=(.10+.05*h11(f))*pow(.5+.5*sin(uT*1.7+f*2.6),3.)*(1.+uHi*uPlay);vec2 g=(q-o)/max(z0,.003);if(dot(g,g)<1.1)c=mix(c,MILK*1.15,smoothstep(.06,-.10,spark(g)));}
  return vec4(c,m);}`,
    print: `
vec3 print(vec2 uv,vec2 p){
  vec4 s=S(uv);vec3 c=s.rgb;vec2 q=p-vec2(-1.02,-.1);float r=length(q);
  vec2 u=uv+normalize(q)*vec2(.5625,1.)*.5*sin(r*9.-uT*1.6-uBeat*2.)*(.0015+.007*uBass*uPlay+.03*uHit+.03*abs(uV));
  float t=R(u);c=mix(c,INK,t*(1.-s.a));c=mix(c,INK,T(uv).g);return c;}`,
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
    photo: 'dune',
    type(d) {
      H(d, 'r', 'dune', 40, 318); H(d, 'r', 'drifter', 1560, 318, 262, { align: 'right' });
      frame(d, '07', { mid: 'long live the bassline', foot: 'desert power, 4 a.m.' });
    },
    scene: `
float dune(vec2 x){float t=uT*.02+uBeat*.01;x.x+=t*2.;
  float a=sin(x.x*.55+1.3*sin(x.y*.33)+.5),b=sin(x.x*1.2-x.y*.55+1.7*sin(x.y*.21+1.));
  float h=.95*(1.-abs(a))*1.15+.42*(1.-abs(b));return h*.85+.22*sin(x.y*.4)-.35;}
float mono(vec3 p){vec3 a=p-vec3(-3.4,1.6,10.);a.xz*=rot(.5+uS);float d=box3(a,vec3(.55,3.1,.55),.02);
  vec3 b=p-vec3(3.6,2.3+.15*sin(uT*.5)+.3*uBass*uPlay,12.);b.xz*=rot(.7+uT*.15);b.xy*=rot(.25*sin(uT*.2));d=min(d,box3(b,vec3(.5,1.7,.5),.02));
  vec3 c=p-vec3(5.6,1.2,8.);c.xz*=rot(-.4);d=min(d,box3(c,vec3(.32,2.5,.32),.02));
  return d;}
float map(vec3 p){return min((p.y-dune(p.xz))*.62,mono(p));}
vec3 nr(vec3 p,float e){return normalize(vec3(map(p+vec3(e,0,0))-map(p-vec3(e,0,0)),map(p+vec3(0,e,0))-map(p-vec3(0,e,0)),map(p+vec3(0,0,e))-map(p-vec3(0,0,e))));}
vec3 skyd(vec3 rd){float y=rd.y;vec3 c=mix(ROSE,PINK,smoothstep(-.02,.20,y));c=mix(c,WINE,smoothstep(.12,.48,y));c=mix(c,INK*.7,smoothstep(.38,.75,y));
  vec2 s=vec2(rd.x/rd.z-.02,y/rd.z-.13-(uS-.5)*.22);float d=length(s);
  float disc=smoothstep(.262,.258,d);float bn=step(.0,sin(s.y*150.-uT*1.5-uBeat*3.)+.6+s.y*9.);
  c=mix(c,mix(ACC,vec3(1.,.85,.6),smoothstep(-.15,.25,s.y)),disc*bn);c+=PINK*.7*exp(-max(d-.25,0.)*7.)*(1.-disc)*(1.+.6*uBass*uPlay);
  float d2=length(vec2(rd.x/rd.z-.52,y/rd.z-.36));c=mix(c,ROSE*.9,smoothstep(.045,.043,d2)*smoothstep(.03,.06,length(vec2(rd.x/rd.z-.535,y/rd.z-.37))));
  return c;}
vec4 scene(vec2 p,vec2 uv){
  vec3 ro=vec3((uS-.5)*2.2+uM.x*.3,1.62+.05*sin(uT*.3),-1.5),rd=normalize(vec3(p.x,p.y+.10+uM.y*.04,2.05));
  vec3 c=skyd(rd);float t=.6,m=0.;bool hit=false;for(int i=0;i<90;i++){float d=map(ro+rd*t);if(d<.0015*t){hit=true;break;}t+=d;if(t>32.)break;}
  vec3 L=normalize(vec3(.35,.34,.9));
  if(hit){vec3 P=ro+rd*t;bool mn=mono(P)<P.y-dune(P.xz);
    if(mn){vec3 n=nr(P,.004),r=reflect(rd,n);float hh=P.y*.16-.30+.05*sin(P.y*2.+uT*.4);float sd=sat(dot(n,normalize(vec3(-sign(P.x),.05,.35))));
      c=mix(INK*.55,WINE*1.1,smoothstep(.0,5.,P.y));c=mix(c,studio(r),.16);c=mix(c,ACC,pow(sd,1.5)*.9);c+=ACC*.35*pow(sat(1.+dot(n,rd)),3.);c=mix(c,vec3(1.,.8,.62),smoothstep(.06,.0,abs(fract(P.y*.22-uT*.05-uBeat*.05)-.5))*.5*(.3+uPlay));}
    else{vec3 n=nr(P,.03);float rp=sin((P.x*1.2+.6*sin(P.z*1.3)+.35*ns(P.xz*2.))*24.+P.z*7.);n=normalize(n+vec3(.13*rp*smoothstep(14.,1.,t),0.,.05*rp*smoothstep(14.,1.,t)));
      float df=sat(dot(n,L));float s=1.;float q=.15;for(int i=0;i<14;i++){float h=map(P+vec3(0.,.02,0.)+L*q);s=min(s,9.*h/q);q+=clamp(h,.08,.7);if(s<.01)break;}s=sat(s);
      c=mix(INK*.65,WINE*1.1,sat(.4+.6*n.y));c=mix(c,PINK,sat(df*1.3)*s);c=mix(c,ACC,smoothstep(.35,.75,df)*s*.85);c=mix(c,vec3(1.,.80,.62),smoothstep(.70,.98,df)*s);c+=PINK*.35*pow(sat(1.+dot(n,rd)),3.);
      c+=MILK*step(.992,h21(floor(P.xz*90.)))*s*smoothstep(7.,1.,t)*(.4+uHi*uPlay);}
    c=mix(c,mix(ROSE,PINK,.45),1.-exp(-pow(t*.045,2.)));if(t>7.5||mn)m=0.;}
  // Phil on the ridge, the only human for miles
  float zz=5.2;float tz=(zz-ro.z)/rd.z;vec3 W=ro+rd*tz;float gx=-.62+.0*uT,gy=dune(vec2(gx,zz))-.09;
  vec2 g=vec2(W.x-gx,W.y-gy)/vec2(.92,1.24)*1.08+vec2(.5,.0);
  if((!hit||t>tz-.35)&&all(greaterThan(g,vec2(0.)))&&all(lessThan(g,vec2(1.)))){vec4 k=texture(uPh,g);vec3 b=mix(INK*.6,WINE,smoothstep(.2,.8,k.r));b=mix(b,ROSE,smoothstep(.70,1.,k.r)*.55);c=mix(c,b,smoothstep(.3,.7,k.a));}
  // spice
  vec2 dp=p*vec2(5.,9.)+vec2(uT*1.3+uBeat*.6,uT*.15);float sp=smoothstep(.93,.98,ns(dp*2.6))*smoothstep(.2,-.7,p.y);c+=ACC*sp*(.7+uPlay);
  return vec4(c,m);}`,
    print: `
vec3 print(vec2 uv,vec2 p){
  float hz=smoothstep(.45,.25,abs(uv.y-.42));vec2 u=uv;u.x+=sin(uv.y*70.+uT*4.)*.0006*hz*(1.+uBass*uPlay)+.006*uHit*sin(uv.y*40.+uT*20.)*hz;
  vec4 s=S(u);vec3 c=s.rgb;
  vec2 v=uv;float sl=floor(uv.y*70.);v.x+=(h11(sl+floor(uT*9.))-.5)*(.004*uPlay+.10*uHit+.06*abs(uV))*step(.5,h11(sl*3.+floor(uT*9.)));
  float t=R(v),sh=0.;for(int i=0;i<8;i++){float a=float(i)*.785;sh+=R(v+vec2(cos(a)*.5625,sin(a))*.007);}
  c=mix(c,PINK*.85,sat(sh*.22)*(1.-t)*.8);c=mix(c,MILK,t);c=mix(c,ACC,sat(R(v+vec2(.004,0.))-t)*.9*(uPlay*.6+uHit));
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
    accent: [.22, 1, .12],
    // the sound system stands where the t belongs, and splits both words 3 : 4
    type(d) { const s = 290, l = 690, q = 910, o = { align: 'right' };
      H(d, 'r', 'wor', l, 590, s, o); H(d, 'r', 'ship', q, 590, s); H(d, 'r', 'pro', l, 806, s, o); H(d, 'r', 'ocol', q, 806, s); frame(d, '09', { noMid: true, foot: '' }); },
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
  vec3 c=mix(HOT,PINK,smoothstep(.1,1.,r));c=mix(c,mix(PINK,WINE,.75),smoothstep(.8,2.2,r));
  // pressure waves
  float w=r*7.-uT*.6-uBeat*1.6,e=fwidth(w);c=mix(c,ROSE,smoothstep(.5+e,.5,abs(fract(w)-.5)*2.+.35)*.30*smoothstep(2.2,.3,r));
  // lasers, mirrored like a church window
  vec2 g=vec2(abs(p.x),p.y-.42);for(int i=0;i<7;i++){float f=float(i);float an=.32+f*.30+.10*sin(uT*.55+f*.7+uBeat*.6)*(1.+uPlay);vec2 D=vec2(sin(an),-cos(an)*-1.);vec2 D2=vec2(sin(an),cos(an));
    float u=dot(g,D2),v=abs(dot(g,vec2(D2.y,-D2.x)));float on=.55+.45*sin(uT*1.3+f*1.9+uBeat*2.);float L=step(0.,u);
    c=mix(c,mix(ACC,vec3(1.),.45),smoothstep(.007,.003,v)*L*on);c=mix(c,ACC,.55*exp(-v*45.)*L*on);c+=ACC*.12*exp(-v*20.)*L*on*(1.+b);}
  float hz=fbm(p*vec2(1.6,2.6)+vec2(uT*.08,-uT*.05));c=mix(c,ROSE,smoothstep(.45,.85,hz)*.45*smoothstep(.6,-.9,p.y));
  float glow=exp(-max(max(abs(p.x)-.18,abs(p.y-.03)-.9),0.)*4.)+exp(-max(max(abs(p.x)-.55,abs(p.y-.40)-.18),0.)*4.);c=mix(c,MILK,min(glow*.42*(1.+.7*b),.8));
  vec3 ro=vec3(0.,.0,-4.6),rd=normalize(vec3(p/4.43*3.,3.));float t=march(ro,rd,3.4),m=0.;
  if(t>0.){vec3 P=ro+rd*t;map(P);float mt=gM;vec3 n=nrm(P);float ao=occ(P,n);
    if(mt<.5){c=balloon(INK*1.5,INK*.25,n,rd,ao);}
    else if(mt<1.5)c=balloon(PINK,WINE,n,rd,ao*.8+.2);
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
  float t=R(u);c=mix(c,INK,t*(1.-s.a));c=mix(c,ACC,g*t*(1.-s.a)*.9);c=mix(c,MILK,T(uv).g);return c;}`,
  },

  // 10 ------------------------------------------------------------------------------------------
  'neon-lovers': {
    accent: [0, .9, 1], fonts: ['kr'],
    // drawn in real colours: every line is a glass tube
    type(d) {
      const P = '#ff0a86', C = '#00d8ff', Y = '#ffd400', G = '#2bff3c', R = '#ff1a1a', W = '#ffb4dc';
      d.raw((g) => {
        g.lineJoin = g.lineCap = 'round'; const f = F.grotesk;
        const txt = (s, x, y, z, font, col, w, fill) => { g.font = `${z}px "${font}"`; if ('letterSpacing' in g) g.letterSpacing = `${font === f ? -0.03 * z : 0}px`; if (fill) { g.globalAlpha = fill; g.fillStyle = col; g.fillText(s, x, y); g.globalAlpha = 1; } if (w) { g.strokeStyle = col; g.lineWidth = w; g.strokeText(s, x, y); } };
        g.textAlign = 'left'; [['neon', 350], ['lovers', 604]].forEach(([w, y]) => { g.save(); g.globalCompositeOperation = 'source-over'; txt(w, 60, y, 290, f, P, 24); txt(w, 60, y, 290, f, '#000', 0, 1); txt(w, 60, y, 290, f, P, 0, 0.42); g.restore(); });
        // the kiss
        const face = (col, flip, dy, hair) => { g.save(); g.translate(1262 - flip * 5, 86 + dy); g.scale(flip * 1.42, 1.42); g.rotate(-0.03); g.strokeStyle = col; g.lineWidth = 7.5;
          const path = (pts) => { g.beginPath(); g.moveTo(...pts[0]); for (let i = 1; i < pts.length - 1; i++) { const [x, y] = pts[i], [a, b] = pts[i + 1]; g.quadraticCurveTo(x, y, i === pts.length - 2 ? a : (x + a) / 2, i === pts.length - 2 ? b : (y + b) / 2); } g.stroke(); };
          path([[-62, 38], [-44, 52], [-36, 82], [-40, 104], [-30, 118], [-6, 142], [-14, 152], [-22, 154], [-22, 162], [-8, 168], [-6, 176], [-18, 180], [-8, 186], [-10, 196], [-24, 202], [-22, 214], [-28, 234], [-52, 240], [-84, 236], [-96, 262], [-92, 306]]);
          path([[-74, 116], [-64, 124], [-52, 122], [-46, 114]]);
          hair.forEach(path); g.restore(); };
        face(C, 1, 0, [[[-62, 38], [-92, 6], [-150, 14], [-176, 66], [-170, 120], [-150, 160], [-148, 196]], [[-62, 38], [-100, 44], [-122, 76], [-120, 112]], [[-120, 112], [-138, 118], [-134, 144], [-116, 142]], [[-148, 196], [-150, 240], [-170, 300]]]);
        face(P, -1, 0, [[[-62, 38], [-86, 0], [-154, 0], [-192, 60], [-190, 130], [-214, 190], [-200, 250], [-222, 306]], [[-62, 38], [-108, 52], [-128, 96], [-124, 150], [-146, 200], [-136, 252], [-154, 300]]]);
        // signs, real words only: karaoke, love, street bar, open 24 h
        const sign = (s, x, y, w, h, z, col, box, vert) => { g.strokeStyle = box; g.lineWidth = 7; g.beginPath(); g.roundRect(x, y, w, h, 18); g.stroke(); g.textAlign = 'center'; if (vert) [...s].forEach((c, i) => txt(c, x + w / 2, y + z * (0.98 + i * 1.02), z, F.kr, col, 0, 1)); else txt(s, x + w / 2, y + h / 2 + z * 0.36, z, F.kr, col, 0, 1); };
        sign('연인', 1036, 624, 452, 176, 150, R, Y); sign('노래방', 60, 672, 300, 122, 86, Y, R); sign('사랑', 392, 672, 208, 122, 86, W, P); sign('24시', 632, 672, 218, 122, 82, G, P);
        g.textAlign = 'left'; g.strokeStyle = Y; g.lineWidth = 7; // arrow
        g.beginPath(); g.moveTo(60, 832); g.lineTo(820, 832); g.moveTo(790, 812); g.lineTo(822, 832); g.lineTo(790, 852); g.stroke();
      });
      const m = d.sm ? 44 : 40, k = d.sm ? 40 : 23; d.raw((g) => { g.fillStyle = '#ff9fd2'; g.font = `${k}px "${F.grotesk}"`; if ('letterSpacing' in g) g.letterSpacing = '0px'; g.textAlign = 'left'; g.fillText('ultrapink', m, m + k * 0.73); g.textAlign = 'right'; g.fillText('sin alma', 1600 - m, m + k * 0.73); if (!d.sm) { g.textAlign = 'center'; g.fillText('open until love', 800, m + k * 0.73); } });
    },
    scene: `
vec4 scene(vec2 p,vec2 uv){
  // tiled facade between the signs
  vec2 g=vec2(p.x*7.+.5*mod(floor(p.y*16.),2.),p.y*16.),f=fract(g),i=floor(g);float e=fwidth(g.x)*1.5;
  float j=smoothstep(.0,.03+e,f.x)*smoothstep(1.,.97-e,f.x)*smoothstep(.0,.08+e,f.y)*smoothstep(1.,.92-e,f.y);
  float h=h21(i);return vec4(vec3(j*(.55+.45*h)),smoothstep(.55,1.,f.y)*j);}`,
    print: `
float seg(vec2 u){ // which sign is this, so each one can flicker by itself
  float x=u.x*1600.,y=(1.-u.y)*900.;if(x<900.&&y<370.)return 1.;if(x<900.&&y<655.)return 2.;if(x<900.)return y>808.?6.:x<376.?3.:x<616.?4.:5.;return x<1262.?7.:8.;}
float lit(vec2 u){float i=seg(u);float t=uT*1.3+i*7.3;float buzz=1.-.85*step(.965,h11(floor(uT*17.)+i*13.))*step(.80,h11(floor(uT*.8)+i*3.));
  float ch=.5+.5*sin(uBeat*3.+i*1.7);return buzz*mix(1.,.62+.75*ch+.35*uBass,uPlay)*(1.+.5*uHit);}
vec3 glow(vec2 u){vec3 g=vec3(0.);g+=TL(u,2.)*.55;g+=TL(u,3.5)*.75;g+=TL(u,5.)*1.25;g+=TL(u,6.2)*1.5;g+=TL(u,7.4)*1.5;return g;}
vec3 print(vec2 uv,vec2 p){
  float fy=.055;vec2 u=uv;float wet=0.;if(uv.y<fy){wet=1.;u.y=2.*fy-uv.y;u.x+=.0016*sin(uv.y*160.+uT*2.);}
  float L=lit(u);vec4 s=S(uv);vec3 g=glow(u+vec2(0.,.0))*mix(1.,L,.75);
  vec3 wall=mix(vec3(.035,.012,.05),vec3(.30,.10,.26),s.r);vec3 c=wall*(1.+g*4.4)+g*.55;
  c+=TL(u+vec2(.004,.010),1.5)*vec3(0.)-0.;
  // overdriven light keeps its colour instead of clipping
  float mx=max(c.r,max(c.g,c.b));if(mx>1.)c=mix(c/mx,vec3(1.),sat((mx-1.)*.14));
  // unlit glass, shadow on the wall, then gas
  float sh=max(max(TL(u+vec2(-.005,.011),1.2).r,TL(u+vec2(-.005,.011),1.2).g),TL(u+vec2(-.005,.011),1.2).b);c*=1.-.45*sh;
  vec3 t=T(u),w=TL(u,1.3);float I=max(t.r,max(t.g,t.b)),K=max(w.r,max(w.g,w.b));
  vec3 hue=t/max(I,.001);float core=smoothstep(.80,1.,K)*smoothstep(.5,1.,I);
  vec3 tube=mix(hue*1.15,mix(hue,vec3(1.),.86)*1.3,core);c=mix(c,tube*(.25+.85*L),smoothstep(.25,.75,I));c+=t*.20*L*(1.-smoothstep(.25,.75,I));
  // running bulbs around the big sign
  {vec2 b=vec2(u.x*1600.-1262.,(1.-u.y)*900.-712.),h=vec2(258.,120.),q=abs(b)-h;float sd=length(max(q,0.))+min(max(q.x,q.y),0.);if(abs(sd)<40.){
    bool ho=q.y>q.x;float st=ho?h.x*2./17.:h.y*2./8.;float along=ho?b.x+h.x:b.y+h.y,id=floor(along/st+.5);vec2 bc=ho?vec2(id*st-h.x,sign(b.y)*h.y):vec2(sign(b.x)*h.x,id*st-h.y);
    float o=length(b-bc),ph=ho?id*sign(b.y):-id*sign(b.x);float on=.25+.75*step(1.,mod(ph+floor(uT*5.+uBeat*4.),3.));c=mix(c,mix(vec3(1.,.55,.1),vec3(1.,.97,.80),on),smoothstep(8.5,6.5,o));c+=vec3(1.,.62,.15)*on*.55*exp(-o*.085);}}
  // sparks of love where the lips meet
  vec2 k=(uv-vec2(.7889,.665))*vec2(1.7778,1.)*2.;for(int i=0;i<9;i++){float f=float(i),a=f*.698+.2,q=fract(uT*.4+uBeat*.3+h11(f));vec2 o=vec2(cos(a),sin(a))*(.05+.38*q),z=(k-o)/(.055*(1.-q)*(.6+.6*h11(f+3.))+.002);if(dot(z,z)<1.2)c=mix(c,i%3==0?vec3(1.,.95,.6):vec3(1.,.9,.96),smoothstep(.1,-.1,spark(z)));}
  if(wet>.5)c=c*.55+g*.12;
  return pow(c,vec3(.92));}`,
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
  float k=1.-s.a;c+=PINK*g*.5*k;c=mix(c,PINK,a*.85*k);c=mix(c,ACC,b*.8*k*(1.-a));c=mix(c,MILK,t*k);
  float n=T(uv+w*.6).b,ng=0.;for(int i=0;i<8;i++){float f=float(i)*.785;ng+=T(uv+w*.6+vec2(cos(f)*.5625,sin(f))*.010).b;}ng/=8.;
  float fl=.8+.2*step(.12,fract(uT*1.3));c*=1.-.45*ng*k;c+=PINK*ng*.9*fl;c=mix(c,mix(ACC,MILK,.35),n*fl);
  // overexposed breathing
  c+=(MILK-c)*(.05+.05*sin(uT*.6)+.22*uHit+.06*uBass*uPlay)*smoothstep(1.2,.0,length(p-vec2(1.1,.2)));
  c=mix(c,MILK,T(uv).g);return c;}`,
  },
};

export const FONTS = F;
