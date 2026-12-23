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
  WINE=vec3(.30,.0,.17), GREY=vec3(.537), CYAN=vec3(0.,.878,1.);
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
  c=mix(c,CYAN*1.1,smoothstep(.10,.02,abs(a-2.0))*smoothstep(.7,.2,abs(d.y)));
  return c;}
vec3 irid(float t){return mix(mix(PINK,ROSE,.5+.5*cos(6.283*t)),mix(MILK,CYAN,.35+.35*cos(6.283*(t*1.7+.3))),.5+.5*cos(6.283*(t*.8+.55)));}
`;
const MARCH = (steps, far, k = '1.') => `
vec3 nrm(vec3 p){vec2 e=vec2(1,-1)*.0015;return normalize(e.xyy*map(p+e.xyy)+e.yyx*map(p+e.yyx)+e.yxy*map(p+e.yxy)+e.xxx*map(p+e.xxx));}
float march(vec3 ro,vec3 rd,float t){for(int i=0;i<${steps};i++){float d=map(ro+rd*t);if(d<.0012*t)return t;t+=d*${k};if(t>${far})break;}return -1.;}
`;
const SCENE_MAIN = `
void main(){vec2 uv=gl_FragCoord.xy/uRes,p=(gl_FragCoord.xy*2.-uRes)/uRes.y;o=scene(p,uv);}`;
const PRINT_HEAD = `
uniform sampler2D uSc,uTy; uniform float uGrain;
vec4 S(vec2 u){return texture(uSc,clamp(u,.001,.999));}
vec3 T(vec2 u){vec2 a=step(0.,u)*step(u,vec2(1.));return texture(uTy,u).rgb*a.x*a.y;}
float R(vec2 u){return T(u).r;}
`;
const PRINT_MAIN = `
void main(){vec2 uv=gl_FragCoord.xy/uRes,p=(gl_FragCoord.xy*2.-uRes)/uRes.y;
  vec3 c=print(uv,p);
  float l=dot(c,vec3(.3,.6,.1)), g=h21(gl_FragCoord.xy*uGrain+fract(floor(uT*14.)*.137)*913.)-.5;
  float g2=ns(gl_FragCoord.xy*uGrain*.55+floor(uT*14.)*7.3)-.5;
  c+=(g*.15+g2*.10)*(.55+.45*smoothstep(1.,.35,l));
  o=vec4(sat(c),1.);}`;

export const scene = (p) => COMMON + p.scene + SCENE_MAIN;
export const print = (p) => COMMON + PRINT_HEAD + p.print + PRINT_MAIN;

// Two people dancing close, as one smooth 2D distance field. x: what separates them, ph: dance clock.
const LOVERS = `
float figure(vec2 p,float ph,float m){ // faces +x, feet at y=-1, head at .75
  float sw=sin(ph)*.05,b=abs(sin(ph*.5+.4))*.03;
  vec2 hip=vec2(.02+sw,-.16-b),wst=vec2(-.015+sw*.4,.06-b),ch=vec2(.02-sw*.7,.28-b),hd=vec2(.075-sw*1.1,.62-b);
  float d=smin(cap2(p,hip,wst,.118,.085),cap2(p,wst,ch,.085,.122),.05);
  d=smin(d,length((p-hip-vec2(-.05,-.02))*vec2(1.,.9))-.115,.06);
  d=smin(d,cap2(p,ch+vec2(0.,.05),hd-vec2(.02,.07),.055,.045),.07);
  d=smin(d,length((p-hd)*vec2(1.12,.92)*rot(.15))-.098,.025);
  vec2 k1=vec2(.16+sw*.5,-.52-b*.5),f1=vec2(.07,-.97),k2=vec2(-.02+sw*.4,-.56),f2=vec2(-.17,-.95);
  d=smin(d,smin(cap2(p,hip+vec2(.03,-.04),k1,.09,.056),cap2(p,k1,f1,.056,.032),.03),.05);
  d=smin(d,smin(cap2(p,hip+vec2(-.04,-.04),k2,.095,.056),cap2(p,k2,f2,.056,.032),.03),.05);
  d=smin(d,min(cap2(p,f1,f1+vec2(.10,-.025),.03,.018),cap2(p,f2,f2+vec2(.09,-.04),.03,.018)),.03);
  vec2 sh=ch+vec2(.02,.07);
  vec2 el=mix(vec2(.30,.12-b),vec2(.20,.50),m)+vec2(sw,0.),ha=mix(vec2(.50,-.02-b),vec2(.42,.60),m)+vec2(-sw,0.);
  d=smin(d,smin(cap2(p,sh,el,.052,.037),cap2(p,el,ha,.037,.026),.02),.04);
  vec2 e2=mix(vec2(-.15,.56),vec2(-.20,.12),m)+vec2(-sw,0.),h2=mix(vec2(.0+sw*2.,.90),vec2(-.02,-.16),m);
  d=smin(d,smin(cap2(p,sh-vec2(.04,.0),e2,.052,.037),cap2(p,e2,h2,.037,.024),.02),.04);
  return d;}
float lovers(vec2 p,float ph,float gap){
  vec2 a=p+vec2(gap,0.),b=vec2(-p.x+gap,p.y);
  return smin(figure(a,ph,0.),figure(b,ph+.35,1.),.045);}
`;

// ---- type helpers -------------------------------------------------------------------------
// Layouts are written for a 1600 x 900 sheet. sm = small screen: less and larger small print.
const F = { grotesk: 'UP Grotesk' };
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
    photo: 'want', fonts: ['unbounded'],
    type(d) {
      const o = { skew: -0.2, fit: 1 };
      d.t('r', 'want u', 800, 395, 330, 'UP Unbounded', { ...o, align: 'center', width: 1330 });
      d.t('r', 'so badly', 800, 700, 330, 'UP Unbounded', { ...o, align: 'center', width: 1450 });
      frame(d, '01', { foot: 'next stop: your place' });
    },
    scene: `
float heart2(vec2 p){p.x=abs(p.x);p.y+=.55;if(p.y+p.x>1.)return sqrt(dot(p-vec2(.25,.75),p-vec2(.25,.75)))-.35355;
  vec2 a=p-vec2(0.,1.),b=p-.5*max(p.x+p.y,0.);return sqrt(min(dot(a,a),dot(b,b)))*sign(p.x-p.y);}
float map(vec3 p){float b=.62*(1.+.10*uBass*uPlay+.03*sin(uT*4.)+.12*uHit);p/=b;
  p.xz*=rot(sin(uT*.7)*.5+uM.x*.5+(uS-.5)*2.4);p.xy*=rot(.12*sin(uT*.5));
  float R=length(p);if(R>1.7)return (R-1.5)*b;
  // the classic algebraic heart, divided by its slope
  float x2=p.x*p.x,z2=p.z*p.z,y3=p.y*p.y*p.y,q=x2+p.y*p.y+2.25*z2-1.;float f=q*q*q-x2*y3-.1125*z2*y3;
  vec3 g=3.*q*q*vec3(2.*p.x,2.*p.y,4.5*p.z)-vec3(2.*p.x*y3,3.*p.y*p.y*(x2+.1125*z2),.225*p.z*y3);
  return clamp(f/(length(g)+.12),-.3,.3)*b*.8;}
${MARCH(80, '6.')}
vec4 scene(vec2 p,vec2 uv){
  vec2 q=p-vec2(.25*uM.x+.12*sin(uT*.4),.1*uM.y+.05);
  float sp=uT*(.55+.0*uPlay)+uBeat*.9+uS*5.;
  // station tunnel: a rounded box that turns into a heart while the song plays
  float bx=pow(pow(abs(q.x)/1.55,5.)+pow(abs(q.y)/.95,5.),.2);
  float hr=max((heart2(q*.55*vec2(.8,1.))+.42)*1.7,.02);
  float d=mix(bx,hr,smoothstep(0.,1.,uPlay)*.55+.25*uHit)+.02;
  float z=1./d,a=atan(q.y,q.x*.62)/6.2832;
  vec3 c=INK*.35;
  vec3 ph=texture(uPh,vec2(a*3.+.1*sin(z*.4),fract(z*.13+sp*.10))).rgb;
  float L=ph.r;c+=mix(PINK,CYAN,smoothstep(.62,.95,fract(a*3.+.2)))*L*L*1.5*smoothstep(7.,1.,z);
  for(int i=0;i<3;i++){float f=float(i),n=60.+f*46.,id=floor(a*n),r=h11(id+f*71.);
    float len=fract(z*(.10+.12*r)+sp*(.6+r*.9)+r*9.);
    float s=smoothstep(.0,.9,len)*smoothstep(1.,.94,len)*step(.55-.2*uPlay,r)*smoothstep(.5,.0,abs(fract(a*n)-.5));
    vec3 k=r>.93?CYAN:r>.8?MILK:PINK;c+=k*s*(.5+1.2*r)*smoothstep(.0,.35,d)*(1.1+uBass);}
  float rib=fract(z*.55+sp*1.2);c*=1.-.65*smoothstep(.12,.0,abs(rib-.5))*smoothstep(8.,2.,z);
  c+=ROSE*smoothstep(.035,.0,abs(rib-.62))*.7*smoothstep(6.,1.5,z);
  c+=mix(PINK,MILK,.6)*exp(-d*7.)*1.5;
  vec3 ro=vec3(0.,0.,-3.),rd=normalize(vec3(p-vec2(0.,.03),2.6));float t=march(ro,rd,1.8);float m=0.;
  if(t>0.){vec3 P=ro+rd*t,n=nrm(P),r=reflect(rd,n);float f=pow(1.-max(dot(n,-rd),0.),3.);
    vec3 e=studio(normalize(r+.10*sin(P.yzx*9.+uT)));
    c=mix(e*mix(ROSE,vec3(1.),.35),MILK,f*.6);c=mix(c,PINK*1.1,.28*(1.-f));m=1.;}
  return vec4(c,m);}`,
    print: `
vec3 print(vec2 uv,vec2 p){
  vec2 c0=vec2(.5,.52);float k=.012+.10*abs(uV)+.05*uBass*uPlay+.16*uHit;
  vec4 s=S(uv);vec3 c=s.rgb;c.r=mix(c.r,S(uv+vec2(.004+.01*uHit,0.)).r,.8);
  float sm=0.,cy=0.;for(int i=0;i<14;i++){float f=float(i)/13.;vec2 u=c0+(uv-c0)*(1.-k*f*2.2);sm+=R(u)*(1.-f);cy+=R(c0+(uv-c0)*(1.+k*f*1.4)+vec2(.004,0.))*(1.-f);}
  sm/=7.;cy/=7.;
  float t=R(uv);
  c=mix(c,PINK*1.05,sat(sm)*.9*(1.-s.a));c+=CYAN*cy*.35*(1.-s.a)*(1.-t);
  c=mix(c,MILK,t*(1.-s.a*.0)*(1.-s.a));
  // the heart is glass: the headline bends through it
  vec2 g=(uv-c0);float gt=R(c0+g*.90);c=mix(c,MILK,gt*s.a*.80);
  float sh=0.;for(int i=0;i<10;i++){float a=float(i)*.628;sh+=T(uv+vec2(cos(a)*.5625,sin(a))*(i%2==0?.003:.006)).g;}
  c=mix(c,INK,sat(sh*.3)*.8);c=mix(c,MILK,T(uv).g);return c;}`,
  },

  // 02 ------------------------------------------------------------------------------------------
  'dildo-of-consequences': {
    fonts: [],
    type(d) {
      const g = F.grotesk, o = { track: -0.055 };
      d.t('r', 'dildo of', 40, 318, 262, g, { ...o });
      d.t('r', 'conse', 40, 538, 262, g, { ...o });
      d.t('r', 'quences', 40, 758, 262, g, { ...o });
      // Y2K dialog with the quote: g = window paper, b = window ink
      const w = d.sm ? 600 : 500, h = d.sm ? 262 : 262, x = 1600 - w - (d.sm ? 44 : 70), y = d.sm ? 330 : 455, s = d.sm ? 46 : 36;
      d.rect('g', x, y, w, h); d.rect('b', x, y, w, d.sm ? 54 : 42);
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
  float t=R(u);c=mix(c,INK,t*(1.-s.a));
  // on the gloss the letters show up as a pink reflection
  c=mix(c,c*vec3(.55,.2,.4),R(u+vec2(.03,.01))*s.a*.35);
  // the dialog cascades like a crashed desktop when you tap / play
  float n=6.*max(uPlay*.75,uHit);
  for(int i=6;i>=0;i--){float f=float(i);float on=i==0?1.:sat(n-f+1.);if(on<.01)continue;
    vec2 v=uv-vec2(-.021,.034)*f*(1.+.15*sin(uT*1.5+f));if(i>0)v.y+=.01*uBass*sin(uBeat*2.+f);
    vec3 k=T(v);c=mix(c,i==0?MILK:mix(MILK,ROSE,.25*f/2.),k.g*on);c=mix(c,i%2==0?INK:PINK,k.b*on);}
  // digital confetti: checker blocks
  vec2 g=floor(vec2(uv.x*64.,uv.y*36.));float b=step(.988-.02*uHi*uPlay,h21(floor(g/3.)+floor(uT*1.4)))*mod(g.x+g.y,2.)*step(.1,uv.y)*step(uv.y,.9)*(1.-T(uv).g);
  c=mix(c,INK,b*(1.-s.a));
  return c;}`,
  },

  // 03 ------------------------------------------------------------------------------------------
  'drifting-away': {
    photo: 'drift', fonts: ['syne'],
    type(d) {
      const y = 330, f = 'UP Syne';
      d.t('r', 'drifting', 800, y, 340, f, { align: 'center', width: 1500 });
      d.t('b', 'away', 800, 845, 340, f, { align: 'center', width: 1130 });
      frame(d, '03', { mid: 'weightless', noFoot: true });
      if (!d.sm) d.t('g', '03/11', 40, 860, 23, F.grotesk, { base: 'bottom' });
    },
    scene: `
float map(vec3 p){
  vec3 a=p-vec3(-1.62,-.42+.12*sin(uT*.6),.6);a.xy*=rot(uT*.3);a.yz*=rot(uT*.23+uS*3.);float d=torus(a,.27,.09);
  vec3 b=p-vec3(1.9,.02+.1*sin(uT*.5+2.),.8);d=min(d,length(b)-.20);
  vec3 e=p-vec3(1.3,-.36+.12*sin(uT*.7+1.),.5);e.xz*=rot(uT*.5);e.xy*=rot(.4+uS*2.);e=abs(e);d=min(d,(e.x+e.y+e.z-.36)*.577-.02);
  vec3 g=p-vec3(-1.05,-.02+.1*sin(uT*.4),1.6);d=min(d,length(g)-.13);
  return d;}
${MARCH(56, '9.')}
float wave(vec2 x){float t=uT*.35+uBeat*.25;float a=1.+1.2*uBass*uPlay;
  return a*(.5*sin(x.x*1.3+t+2.*sin(x.y*.5+t*.6))+.3*sin(x.y*1.9-t*1.3+1.5*sin(x.x*.8))+.16*sin(dot(x,vec2(2.7,2.1))+t*2.));}
vec3 sky(vec2 p){float y=p.y+.1*sin(p.x*1.5+uT*.3);
  vec3 c=mix(MILK,ROSE,smoothstep(.0,.35,abs(y)));c=mix(c,PINK,smoothstep(.25,.95,abs(y)+.15*sin(p.x*2.+uT*.2)));
  return mix(c,WINE,smoothstep(.95,1.8,abs(y)));}
vec4 scene(vec2 p,vec2 uv){
  p.x+=.1*uM.x;float hz=.06*sin(uT*.2)+(uS-.5)*.25;vec2 q=p;q.y-=hz;q*=rot(.05*sin(uT*.23)+uV*.12);
  // liquid floor and its mirror image in the sky; the horizon dissolves between them
  float s=sign(q.y),z=.62/(abs(q.y)+.045);vec2 x=vec2(q.x*z*1.5,z*1.9+uT*.25);
  float e=.05,h=wave(x),hx=wave(x+vec2(e,0.))-h,hy=wave(x+vec2(0.,e))-h;
  vec3 n=normalize(vec3(-hx/e*.55,1.,-hy/e*.55));
  float fr=pow(1.-sat(n.y*.9),1.4);float ph=h*.35+n.x*.6+n.z*.35+uT*.03;
  vec3 liq=irid(ph);liq=mix(liq,WINE,smoothstep(.15,.85,n.x*.9+n.z*.7));liq+=pow(sat(n.x*.6-n.z*.8+.15),6.)*2.;
  liq=mix(liq,PINK,.25);
  float near=smoothstep(.03,.55,abs(q.y));vec3 c=mix(sky(p),liq,near*(s<0.?1.:.0+.55*smoothstep(.55,1.15,q.y)));
  vec3 ro=vec3(0.,.25,-3.),rd=normalize(vec3(p.x,p.y-.05,2.2));float m=0.,t=march(ro,rd,2.2);
  if(t>0.){vec3 P=ro+rd*t,N=nrm(P),r=reflect(rd,N);float f=pow(1.-max(dot(N,-rd),0.),3.);
    c=mix(studio(r),irid(r.y*.5+r.x*.3+uT*.05),.45);c=mix(c,MILK,f*.5);m=1.;}
  // Phil, floating
  float bob=.05*sin(uT*.8)+.06*uBass*uPlay;vec2 g=p-vec2(-.02+.06*sin(uT*.3),.02+bob+hz*.6);g*=rot(-.13+.06*sin(uT*.5)+.25*uHit);
  vec2 pu=g/vec2(1.62,1.62*.6633)+.5;vec2 pr=g;pr.y=-pr.y-.62;pr.x+=.04*sin(pr.y*22.+uT*2.);vec2 ru=pr/vec2(1.62,1.0746)+.5;
  if(all(greaterThan(ru,vec2(0.)))&&all(lessThan(ru,vec2(1.)))){float al=texture(uPh,ru).a;c=mix(c,c*vec3(.45,.1,.3),al*.5);}
  if(all(greaterThan(pu,vec2(0.)))&&all(lessThan(pu,vec2(1.)))){vec4 k=texture(uPh,pu);float l=k.r;
    vec3 b=mix(INK,PINK,smoothstep(.05,.55,l));b=mix(b,MILK,smoothstep(.45,.95,l));
    c=mix(c,b,smoothstep(.2,.8,k.a));m=max(m,smoothstep(.2,.8,k.a));}
  return vec4(c,m);}`,
    print: `
vec3 print(vec2 uv,vec2 p){
  vec4 s=S(uv);vec3 c=s.rgb;
  float dr=.35+uPlay*.9+uHit*1.5+abs(uV)*2.;
  float ec=0.;vec3 col=c;
  for(int i=9;i>=0;i--){float f=float(i);
    vec2 u=uv;u.y+=sin(uv.x*6.+uT*.8+f*.22)*.012*dr*(1.+f*.35)-f*.011*dr;u.x+=sin(uv.y*5.+uT*.5+f*.3)*.006*dr;
    float t=R(u);vec2 v=uv;v.y+=sin(uv.x*6.+uT*.8+2.+f*.22)*.010*dr*(1.+f*.35)+f*.010*dr;t=max(t,T(v).b);
    vec3 k=i==0?MILK:mix(PINK,mix(ROSE,CYAN,.35*step(7.5,f)),f/9.);
    float al=i==0?1.:.55*(1.-f/11.);col=mix(col,k,t*al*(1.-s.a));}
  c=col;c=mix(c,INK,T(uv).g);return c;}`,
  },

  // 04 ------------------------------------------------------------------------------------------
  'glitter-gladiator': {
    photo: 'gladiator', fonts: ['cinzel'],
    type(d) {
      const o = { align: 'center' };
      d.t('r', 'GLITTER', 800, 355, 330, 'UP Cinzel', { ...o, width: 1510 });
      d.t('b', 'GLADIATOR', d.sm ? 720 : 800, 800, 330, 'UP Cinzel', { ...o, width: d.sm ? 1350 : 1510 });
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
  float set=(uS-.5)*.5;vec2 sun=vec2(.62,-.22-set);
  float y=p.y;vec3 c=mix(MILK,ROSE,smoothstep(-.42,-.12,y));c=mix(c,PINK,smoothstep(-.2,.35,y+.1*fbm(p*1.5+uT*.03)));c=mix(c,WINE,smoothstep(.2,.95,y));c=mix(c,INK,smoothstep(.75,1.3,y));
  float cl=fbm(vec2(p.x*1.1+uT*.03,p.y*5.));c=mix(c,mix(ROSE,CYAN,.12),smoothstep(.52,.8,cl)*.55*smoothstep(.75,-.2,y));
  float sd=length(p-sun);c=mix(c,MILK*1.05,smoothstep(.27,.26,sd)*step(.0,sin(p.y*60.+uT)+1.4-smoothstep(.0,-.3,p.y-sun.y)*1.6));c+=PINK*.55*exp(-sd*2.6);
  float ang=atan(p.y-sun.y,p.x-sun.x);c+=ROSE*.16*smoothstep(.2,.9,sin(ang*14.+uT*.3))*smoothstep(2.,.2,sd)*(.5+uMid);
  // Tempelhofer Feld
  float hz=-.44;vec2 f=vec2(uv.x+.01*uM.x,.0);float yy=(p.y-hz);f.y=.735+yy*.62;
  float L=texture(uPh,vec2(f.x,f.y)).r;
  float gr=smoothstep(.015,-.03,yy);
  vec3 grass=mix(INK*.55,mix(WINE,PINK,.65),smoothstep(.12,.75,L));grass=mix(grass,ROSE,smoothstep(.6,1.,L)*.8);
  grass+=mix(PINK,ROSE,.5)*exp(-abs(p.x-sun.x)*3.)*L*.9*smoothstep(-.6,.0,yy);
  float sil=smoothstep(.42,.22,L)*smoothstep(.34,.26,yy);c=mix(c,INK*.7,sil*(1.-gr));c=mix(c,grass,gr);
  vec3 ro=vec3(0.,-.05,-4.),rd=normalize(vec3(p.x+.02,p.y-.16,2.95));float m=0.,t=march(ro,rd,2.6);
  float sh=smoothstep(.75,.0,length((p-vec2(0.,-.86))*vec2(1.,3.6)));c*=1.-.7*sh*gr;
  if(t>0.){vec3 P=ro+rd*t;map(P);float mt=gM;vec3 n=nrm(P),q=toH(P);
    vec2 cell=floor(vec2(atan(q.x,q.z)*110.,q.y*150.));float tw=h21(cell);float spk=pow(sat(sin(tw*90.+uT*(2.+4.*tw)+dot(P,vec3(9.)))),24.)*step(.55,tw);
    vec3 r=reflect(rd,normalize(n+(tw-.5)*.16)),e=studio(r);float f=pow(1.-max(dot(n,-rd),0.),4.);
    if(mt>.5){float br=.5+.5*sin(atan(q.y,q.z)*70.);c=mix(WINE,PINK*1.15,.35+.65*br*sat(.6+.6*n.y));c+=ROSE*spk*2.5;c+=ROSE*f*.6;}
    else{c=mix(e,e*ROSE,.35);c=mix(c,MILK,f*.5);c+=MILK*spk*(1.2+2.*uHi*uPlay);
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
    photo: 'prophet', fonts: ['caprasimo'],
    type(d) {
      const f = 'UP Caprasimo';
      d.arc('r', 'pleasure prophet', 800, 1010, 725, 200, f, 0, 2.3);
      frame(d, '05', { mid: 'the dancefloor is the temple', noFoot: true });
      d.t('g', '05/11', d.sm ? 44 : 40, d.sm ? 856 : 860, d.sm ? 40 : 23, F.grotesk, { base: 'bottom' });
    },
    scene: `
vec4 scene(vec2 p,vec2 uv){
  vec2 c0=vec2(0.,-.10);vec2 q=p-c0;q*=1.+.03*sin(uT*.7)-.05*uBass*uPlay-.10*uHit;float r=length(q),a=atan(q.x,q.y);
  float tw=.25*sin(r*3.-uT*.6)+uV*r+(uS-.5)*1.6;a+=tw*.35;
  vec3 c=INK*.6;
  // fan of light petals, three layers
  for(int i=0;i<3;i++){float f=float(i),n=12.+f*4.,sp=(mod(f,2.)*2.-1.)*(uT*.05+uBeat*.06);
    float s=(a+sp)/6.2832*n;float w=abs(fract(s)-.5)*2.;float len=(1.95-f*.45)*(1.+.12*uBass*uPlay*sin(floor(s)*2.4+uBeat*2.));
    float x=r/len;float pt=w-sin(sat(x)*PI*.92+.15)*.98;float in_=smoothstep(.03,-.03,pt)*step(x,1.);
    float sh=sat(-pt);vec3 k=mix(mix(MILK,ROSE,smoothstep(.0,.35,x)),mix(PINK,WINE,smoothstep(.65,1.05,x)),smoothstep(.22,.62,x));
    k=mix(k*.55+WINE*.2,k,smoothstep(.0,.55,sh));if(f<.5)k=mix(k,CYAN,.35*smoothstep(.75,1.,x));c=mix(c,k,in_);}
  // op-art mandala ring + halos
  float rg=smoothstep(.66,.655,r)*smoothstep(.40,.405,r);
  float ck=sign(sin(a*36.+floor((r-.40)/.065)*PI+uT*.3))*1.;float cc=smoothstep(-.1,.1,sin((a*18.)+uT*.4+floor((r-.4)/.065)*1.5708*2.));
  c=mix(c,mix(INK,MILK,cc),rg);
  c=mix(c,PINK,line(r-.672,.012));c=mix(c,MILK,line(r-.71-.02*uBass*uPlay,.004));c=mix(c,MILK,line(r-.75-.05*uBass*uPlay,.002));
  vec3 halo=mix(MILK*1.08,ROSE,smoothstep(.1,.40,r));c=mix(c,halo,smoothstep(.402,.398,r));
  // Phil as the saint, printed as a coarse halftone
  float sz=1.52;vec2 g=p-vec2(-.105+.02*uM.x,-.44+.015*sin(uT*1.4)+.03*uBass*uPlay);vec2 pu=g/vec2(sz*.841,sz)+.5;float m=0.;
  if(all(greaterThan(pu,vec2(0.,.0)))&&all(lessThan(pu,vec2(.995,1.)))){vec4 k=texture(uPh,pu);float al=smoothstep(.3,.7,k.a);
    float L=pow(k.r,1.5);vec2 hp=rot(.785)*p*(78.);vec2 hc=fract(hp)-.5;float dt=length(hc)*1.35;float ht=smoothstep(-.12,.12,L*1.12-dt*.0-(.5-.5*cos(hp.x*6.283)*cos(hp.y*6.283))*.55-.12);
    vec3 b=mix(INK,PINK,ht);b=mix(b,mix(ROSE,MILK,.6),smoothstep(.74,.95,L)*ht);c=mix(c,b,al);m=al;}
  return vec4(c,m);}`,
    print: `
vec3 print(vec2 uv,vec2 p){
  vec4 s=S(uv);vec3 c=s.rgb;vec2 q=p-vec2(0.,-.1);float r=length(q);
  vec2 u=uv+normalize(q)*vec2(.5625,1.)*.5*(sin(r*14.-uT*2.-uBeat*2.)*(.006+.022*uBass*uPlay+.05*uHit+.05*abs(uV)));
  float t=R(u);float o1=max(max(R(u+vec2(.004,-.007)),R(u+vec2(.0025,-.0045))),R(u+vec2(.0055,-.0095)));
  c=mix(c,INK,sat(max(o1,t))*(1.-s.a));c=mix(c,mix(MILK,ROSE,smoothstep(.95,.55,uv.y)),t*(1.-s.a));
  c=mix(c,MILK,T(uv).g);return c;}`,
  },

  // 06 ------------------------------------------------------------------------------------------
  'booty-therapy': {
    fonts: ['bagel'],
    type(d) {
      d.t('r', 'booty', 800, 420, 420, 'UP Bagel', { align: 'center', width: 1330 });
      d.t('b', 'therapy', 800, 790, 420, 'UP Bagel', { align: 'center', width: 1420 });
      frame(d, '06', { mid: 'doctor’s orders', noFoot: true });
      if (!d.sm) d.t('g', '06/11', 40, 860, 23, F.grotesk, { base: 'bottom' });
    },
    scene: `
float gM;vec3 gP;
float map(vec3 w){
  float j=sin(uT*3.2)*.5+.5,b=uPlay*uBass;vec3 p=w-vec3(0.,-.06+.05*sin(uT*3.2)+.10*b,0.);p.xy*=rot(.10*sin(uT*1.6)+.3*uV+.12*sin(uBeat*1.5)*uPlay);p.xz*=rot((uS-.5)*1.6+uM.x*.4);
  float sq=1.+.05*sin(uT*3.2+.6)+.12*b+.25*uHit*sin(uT*18.);
  vec3 a=vec3(abs(p.x)-.47,p.y,p.z);a.y*=sq;a.xz/=sqrt(sq);
  float d=length(a*vec3(1.02,.96,1.))-.60;float side=p.x;
  float dl=length(vec3((p.x+.47)/sqrt(sq),p.y*sq,p.z/sqrt(sq)))-.60,dr=length(vec3((p.x-.47)/sqrt(sq),p.y*sq,p.z/sqrt(sq)))-.60;
  d=smin(dl,dr,.07);gP=p;gM=0.;
  float o=1e3;for(int i=0;i<5;i++){float f=float(i),t=uT*.5+f*1.2566+uBeat*.3;o=min(o,length(w-vec3(cos(t)*1.55,.62*sin(t*1.+f)+.1,sin(t)*.9))-.13-.05*sin(f*7.)-.03*b);}
  if(o<d){d=o;gM=1.;}
  return d*.85;}
${MARCH(60, '7.')}
vec4 scene(vec2 p,vec2 uv){
  float r=length(p*vec2(.86,1.)+vec2(0.,.05)),a=atan(p.y,p.x);
  float w=r*9.-uT*.9-uBeat*1.4+.35*sin(a*2.+uT*.4)+.25*sin(a*6.-uT)*(.3+uMid);float k=fract(w);
  vec3 c=mix(PINK,ROSE,smoothstep(.0,1.,k));c=mix(c,PINK*.8+WINE*.3,smoothstep(.16,.0,k));c=mix(c,MILK,smoothstep(.93,.99,k)*.35);
  vec3 ro=vec3(0.,.12,-4.4),rd=normalize(vec3(p.x,p.y-.04,3.1));float t=march(ro,rd,2.6),m=0.;
  if(t>0.){vec3 P=ro+rd*t;map(P);float mt=gM;vec3 q=gP,n=nrm(P),rf=reflect(rd,n);float f=pow(1.-max(dot(n,-rd),0.),3.);vec3 e=studio(rf);
    if(mt>.5)c=mix(e,e*ROSE,.4);
    else{vec3 l=vec3(abs(q.x)-.47,q.y,q.z);l.xy*=rot(.5);float an=atan(l.x,-l.z)+l.y*1.6;
      float st=sin(an*9.+sin(l.y*5.+uT)*.8*(1.+uBass*uPlay)+(q.x>0.?1.:-1.)*uT*1.2);float s=smoothstep(-fwidth(st),fwidth(st),st);
      float df=sat(.55+.6*dot(n,normalize(vec3(-.4,.8,-.5))));
      vec3 A=mix(INK*.5,INK*1.6,df),B=mix(vec3(.72,.40,.58),MILK,df);c=mix(A,B,s);
      c=mix(c,e,.10+.35*f);c+=pow(sat(dot(rf,normalize(vec3(-.45,.8,-.4)))),50.)*1.2;c=mix(c,PINK,f*.55);
      c*=.35+.65*smoothstep(.0,.13,abs(q.x)+max(0.,abs(q.z)-.2)*.5+.02);}
    m=1.;}
  else{float sh=smoothstep(1.2,.2,length((p-vec2(0.,-.74))*vec2(1.,5.)));c*=1.-.35*sh;}
  return vec4(c,m);}`,
    print: `
vec3 print(vec2 uv,vec2 p){
  vec4 s=S(uv);vec3 c=s.rgb;
  float jel=.004+.03*uBass*uPlay+.04*uHit+.03*abs(uV);
  vec2 u=uv+vec2(sin(uv.y*11.+uT*3.)*.35,sin(uv.x*13.-uT*3.4-uBeat*2.))*jel;
  float t=R(u),b=T(u).b;float se=.006;
  float to=max(R(u+vec2(se*.56,-se)*1.4),R(u+vec2(se*.56,-se)*.7));
  c=mix(c,WINE,to*(1.-t)*(1.-s.a)*.9);c=mix(c,MILK,t*(1.-s.a));
  float bo=max(T(u+vec2(se*.56,se)*1.4).b,T(u+vec2(se*.56,se)*.7).b);
  c=mix(c,MILK,bo*(1.-b)*.95);float gl=smoothstep(.05,.42,uv.y+.02*sin(uv.x*20.+uT));vec3 k=mix(INK,INK*1.5+PINK*.12,gl);
  c=mix(c,k,b);c+=PINK*b*.9*smoothstep(.03,.0,abs(fract(uv.x*1.3+uv.y*.6-uT*.12)-.5));
  c=mix(c,INK,T(uv).g);
  // pulse line
  float wv=(ns(vec2(uv.x*40.,floor(uT*18.)))-.5)*(.02+.10*uMid*uPlay+.1*uHit)*smoothstep(.0,.3,uv.x)*smoothstep(1.,.7,uv.x);
  c=mix(c,INK,line((uv.y-.045-wv)*9.,.018)*smoothstep(.10,.11,uv.x)*smoothstep(.86,.85,uv.x));
  return c;}`,
  },

  // 07 ------------------------------------------------------------------------------------------
  'dune-drifter': {
    photo: 'dune', fonts: ['michroma'],
    type(d) {
      const f = 'UP Michroma';
      d.t('r', 'DUNE', 800, 262, 190, f, { align: 'center', spread: 1440, bold: d.sm ? 8 : 0 });
      d.t('r', 'DRIFTER', 800, d.sm ? 385 : 372, d.sm ? 92 : 78, f, { align: 'center', spread: 1440, bold: d.sm ? 7 : 2 });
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
  c=mix(c,mix(ROSE,MILK,smoothstep(-.1,.2,s.y)),disc*bn);c+=PINK*.7*exp(-max(d-.25,0.)*7.)*(1.-disc)*(1.+.6*uBass*uPlay);
  float d2=length(vec2(rd.x/rd.z-.52,y/rd.z-.36));c=mix(c,ROSE*.9,smoothstep(.045,.043,d2)*smoothstep(.03,.06,length(vec2(rd.x/rd.z-.535,y/rd.z-.37))));
  return c;}
vec4 scene(vec2 p,vec2 uv){
  vec3 ro=vec3((uS-.5)*2.2+uM.x*.3,1.62+.05*sin(uT*.3),-1.5),rd=normalize(vec3(p.x,p.y+.10+uM.y*.04,2.05));
  vec3 c=skyd(rd);float t=.6,m=0.;bool hit=false;for(int i=0;i<90;i++){float d=map(ro+rd*t);if(d<.0015*t){hit=true;break;}t+=d;if(t>32.)break;}
  vec3 L=normalize(vec3(.35,.34,.9));
  if(hit){vec3 P=ro+rd*t;bool mn=mono(P)<P.y-dune(P.xz);
    if(mn){vec3 n=nr(P,.004),r=reflect(rd,n);float hh=P.y*.16-.30+.05*sin(P.y*2.+uT*.4);c=studio(normalize(vec3(r.x*.6+n.x*.4,hh+.10*r.x,-abs(r.z))));c=mix(c,c*ROSE,.4)*(.45+.55*sat(.55+n.x*sign(-P.x)));}
    else{vec3 n=nr(P,.03);float rp=sin((P.x*1.2+.6*sin(P.z*1.3)+.35*ns(P.xz*2.))*24.+P.z*7.);n=normalize(n+vec3(.13*rp*smoothstep(14.,1.,t),0.,.05*rp*smoothstep(14.,1.,t)));
      float df=sat(dot(n,L));float s=1.;float q=.15;for(int i=0;i<14;i++){float h=map(P+vec3(0.,.02,0.)+L*q);s=min(s,9.*h/q);q+=clamp(h,.08,.7);if(s<.01)break;}s=sat(s);
      c=mix(INK*.65,WINE*1.1,sat(.4+.6*n.y));c=mix(c,PINK,sat(df*1.3)*s);c=mix(c,ROSE,smoothstep(.45,.85,df)*s);c+=PINK*.35*pow(sat(1.+dot(n,rd)),3.);
      c+=MILK*step(.992,h21(floor(P.xz*90.)))*s*smoothstep(7.,1.,t)*(.4+uHi*uPlay);}
    c=mix(c,mix(ROSE,PINK,.45),1.-exp(-pow(t*.045,2.)));if(t>7.5||mn)m=0.;}
  // Phil on the ridge, the only human for miles
  float zz=5.2;float tz=(zz-ro.z)/rd.z;vec3 W=ro+rd*tz;float gx=-.62+.0*uT,gy=dune(vec2(gx,zz))-.09;
  vec2 g=vec2(W.x-gx,W.y-gy)/vec2(.92,1.24)*1.08+vec2(.5,.0);
  if((!hit||t>tz-.35)&&all(greaterThan(g,vec2(0.)))&&all(lessThan(g,vec2(1.)))){vec4 k=texture(uPh,g);vec3 b=mix(INK*.6,WINE,smoothstep(.2,.8,k.r));b=mix(b,ROSE,smoothstep(.70,1.,k.r)*.55);c=mix(c,b,smoothstep(.3,.7,k.a));}
  // spice
  vec2 dp=p*vec2(5.,9.)+vec2(uT*1.3+uBeat*.6,uT*.15);float sp=smoothstep(.93,.98,ns(dp*2.6))*smoothstep(.2,-.7,p.y);c+=ROSE*sp*(.5+uPlay);
  return vec4(c,m);}`,
    print: `
vec3 print(vec2 uv,vec2 p){
  float hz=smoothstep(.45,.25,abs(uv.y-.42));vec2 u=uv;u.x+=sin(uv.y*70.+uT*4.)*.0006*hz*(1.+uBass*uPlay)+.006*uHit*sin(uv.y*40.+uT*20.)*hz;
  vec4 s=S(u);vec3 c=s.rgb;
  vec2 v=uv;float sl=floor(uv.y*70.);v.x+=(h11(sl+floor(uT*9.))-.5)*(.004*uPlay+.10*uHit+.06*abs(uV))*step(.5,h11(sl*3.+floor(uT*9.)));
  float t=R(v),sh=0.;for(int i=0;i<8;i++){float a=float(i)*.785;sh+=R(v+vec2(cos(a)*.5625,sin(a))*.007);}
  c=mix(c,PINK*.85,sat(sh*.22)*(1.-t)*.8);c=mix(c,MILK,t);c=mix(c,CYAN,sat(R(v+vec2(.004,0.))-t)*.6*(uPlay*.6+uHit));
  c=mix(c,MILK,T(uv).g);return c;}`,
  },

  // 08 ------------------------------------------------------------------------------------------
  'sensitive-sensei': {
    fonts: ['dela'],
    type(d) {
      const f = 'UP Dela';
      d.t('r', 'SENSITIVE', 100, 440, 280, f, { width: 1250 });
      d.t('r', 'SENSEI', 100, 700, 330, f, { width: 1250 });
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
  vec3 YEL=vec3(1.,.83,.0);
  // upper half: tracksuit yellow, black stripes, a pink sun
  vec2 q=p-vec2(-.05,-open*.5);vec2 sn=q-vec2(-.55,.42+(uS-.5)*.4);float r=length(sn),a=atan(sn.y,sn.x);
  vec3 A=YEL;float ray=smoothstep(-.05,.05,sin(a*16.+uT*.25+uBeat*.2));A=mix(A,vec3(1.,.91,.22),ray*.8);
  A=mix(A,PINK,smoothstep(.505,.50,r+.012*uBass*uPlay));A=mix(A,HOT,smoothstep(.5,.0,r)*.6*step(r,.5));
  float str=dot(p-vec2(1.05,0.),normalize(vec2(1.,.12)));A=mix(A,INK,smoothstep(.13,.126,abs(str)));A=mix(A,INK,smoothstep(.022,.018,abs(str-.2)));
  // lower half: Tokyo by night, wet street
  vec2 b=p+vec2(-.05,-open*.5);vec3 B=mix(WINE,INK*.6,smoothstep(-.9,.5,b.y));float gy=-.62;float rf=0.;vec2 c=b;
  if(c.y<gy){c.y=2.*gy-c.y;c.x+=.03*sin(c.y*50.+uT*2.);rf=1.;}
  for(int i=0;i<4;i++){float f=float(i),w=.42-.07*f,x=c.x+f*.37+uT*.012*(f+1.)+(uS-.5)*.25*(f+1.)+uM.x*.02*f;float id=floor(x/w),h=h11(id+f*31.);
    float top=.75-.26*f+.42*h-.2;float in_=step(c.y,top)*step(.03,fract(x/w))*step(c.y,2.);
    vec2 g=vec2(fract(x/w)*(4.+f),(c.y-top)*(9.+1.5*f));vec2 gi=floor(g),gf=fract(g);float on=step(.60,h21(gi+id*7.+f*3.+floor(uT*.3+h*5.)*.0));
    float wi=step(.2,gf.x)*step(gf.x,.8)*step(.25,gf.y)*step(gf.y,.75)*on;vec3 k=mix(INK*(.25+.18*f),WINE*.55,.25+.12*f);
    vec3 wl=h21(gi+id)>.86?CYAN:h21(gi*1.7+id)>.45?PINK:ROSE;k+=wl*wi*(.35+.22*f)*(.8+.6*uMid*uPlay);
    k+=PINK*.5*smoothstep(.02,.0,abs(c.y-top+.01))*in_;B=mix(B,k,in_);}
  B+=PINK*.35*exp(-abs(c.y-gy)*5.);if(rf>.5)B=B*.62+PINK*.06;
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
    fonts: ['fraktur'],
    type(d) {
      d.t('r', 'Worship', 800, 395, 400, 'UP Fraktur', { align: 'center', width: 1420 });
      d.t('r', 'Protocol', 800, 745, 400, 'UP Fraktur', { align: 'center', width: 1420 });
      frame(d, '09', { noMid: true, foot: '' });
    },
    scene: `
float gM;
float map(vec3 p){p.x=abs(p.x);float z=mod(p.z,1.9)-.95;
  float R=length(vec2(p.x+.55,max(p.y-.15,0.)));                               // pointed vault
  float rib=max(abs(R-2.42)-.14,abs(z)-.13);
  float col=length(vec2(p.x-1.72,z))-.15-.03*step(abs(fract(p.y*3.)-.5),.08);col=max(col,p.y-.35);
  col=min(col,min(box3(vec3(p.x-1.72,p.y+.92,z),vec3(.25,.10,.25),.02),box3(vec3(p.x-1.72,p.y-.36,z),vec3(.24,.06,.24),.02)));
  float wall=2.62-R,fl=p.y+1.;
  gM=0.;float d=wall,st=min(rib,col);if(st<d){d=st;gM=3.;}if(fl<d){d=fl;gM=1.;}
  // luminous crosses on the pillars
  vec3 q=vec3(p.x-1.53,p.y-.02,z);float cr=min(box3(q,vec3(.012,.30,.022),.005),box3(q-vec3(0.,.10,0.),vec3(.012,.022,.14),.005));if(cr<d){d=cr;gM=2.;}
  return d;}
${MARCH(70, '22.', '.9')}
${LOVERS}
vec3 altar(vec2 q){ // the light at the end: rings + cross
  float r=length(q),a=atan(q.y,q.x);vec3 c=PINK*.9*exp(-r*1.5)+ROSE*.5*exp(-r*4.);
  float b=uBass*uPlay;for(int i=0;i<5;i++){float f=float(i);float R=.34+f*.115+.02*b*f;float seg=smoothstep(-.2,.1,sin(a*(6.+f*6.)+(mod(f,2.)*2.-1.)*(uT*.4+uBeat*.4))+.35*(1.-mod(f,2.))+.2);
    c+=mix(MILK,PINK,f/5.)*smoothstep(.011,.004,abs(r-R))*seg*1.3+PINK*.25*exp(-abs(r-R)*45.)*seg;}
  float x=min(max(abs(q.x)-.016,abs(q.y)-.86),max(abs(q.y-.30)-.016,abs(q.x)-.46));c+=MILK*smoothstep(.006,-.004,x)*1.2+PINK*.9*exp(-max(x,0.)*16.)*.8;
  float ry=pow(sat(.5+.5*sin(a*24.+uT*.2)),4.)*exp(-r*1.4);c+=ROSE*ry*.35*(1.+b*2.);return c;}
vec4 scene(vec2 p,vec2 uv){
  vec2 q=p;q*=rot(uHit*.35*sin(uT*3.)+uV*.15);
  vec3 ro=vec3(0.,-.05,uT*.28+uS*5.+uBeat*.12),rd=normalize(vec3(q.x,q.y+.02,1.0));
  float t=march(ro,rd,.1);vec3 c=INK*.3;vec3 fog=mix(WINE,PINK,.55);
  if(t>0.){vec3 P=ro+rd*t;map(P);float g=gM;vec3 n=nrm(P);float bk=sat(dot(n,normalize(vec3(-P.x*.25,.1,1.)))*.6+.4);
    vec3 k=mix(INK*.25,WINE*1.2,.15+.6*sat(-n.x*sign(P.x))+.35*sat(-n.z));
    vec3 cc=vec3(abs(P.x),P.y,mod(P.z,1.9)-.95)-vec3(1.50,.1,0.);float gl=1./(1.+9.*dot(cc,cc));k+=PINK*gl*.8*(1.+uBass*uPlay)*(.4+.6*bk);
    if(g>2.5)k=mix(INK*.12,INK*.7,sat(-n.x*sign(P.x)))+PINK*gl*.55*(1.+uBass*uPlay)+PINK*.9*pow(sat(n.z*.5+.5),6.);
    else if(g>1.5)k=mix(MILK,ROSE,.3)*1.3;
    if(g>.5&&g<1.5){vec2 tl=P.xz*1.7;float ck=mod(floor(tl.x)+floor(tl.y),2.);vec3 r=reflect(rd,vec3(0.,1.,0.));k=mix(INK*.3,INK*1.1,ck);k+=PINK*.8*exp(-abs(P.x)*2.2)*(.35+.65*smoothstep(0.,9.,t));k+=PINK*gl*.5;}
    c=mix(k,fog,1.-exp(-t*.05));}
  else c=fog;
  float wall=smoothstep(1.35,.55,length(q*vec2(.9,1.)));c=mix(c,INK*.2,.55*smoothstep(.95,.2,length(q)));c+=altar(q-vec2(0.,.06))*(.75+.5*uBass*uPlay)*(.35+.65*wall);
  // two dancers in front of the light
  vec2 f=(p-vec2(0.,-.12))/.86;float ph=uT*1.6+uBeat*1.6;float d=lovers(f,ph,.27);
  float rim=smoothstep(.0,-.05,d);float m=smoothstep(.006,-.006,d);vec3 body=mix(ROSE*1.1,INK*.35,smoothstep(.0,.045,-d));body=mix(body,WINE*.6,.35*smoothstep(.0,.6,-f.y));
  c+=PINK*.35*exp(-max(d,0.)*9.);c=mix(c,body,m);
  if(p.y<-.93){float d2=lovers(vec2(f.x,-2.13-f.y),ph,.27);}
  return vec4(c,m);}`,
    print: `
vec3 print(vec2 uv,vec2 p){
  // mirrored glitch slices keep the symmetry
  float sl=floor(uv.y*26.),g=step(.95-.16*uPlay*uBass-.6*uHit-.3*abs(uV),h11(sl+floor(uT*7.)*3.1));float sh=(h11(sl*7.+floor(uT*7.))-.5)*.05*g*(.25+uPlay+3.*uHit);
  vec2 u=uv;u.x+=sh*sign(uv.x-.5);
  vec4 s=S(u);vec3 c=s.rgb;c.r=mix(c.r,S(u+vec2(.004,0.)).r,.7);
  float t=R(u);float in_=t-min(min(R(u+vec2(.0018,0.)),R(u-vec2(.0018,0.))),min(R(u+vec2(0.,.0032)),R(u-vec2(0.,.0032))));
  vec3 k=mix(MILK,ROSE,smoothstep(.9,.1,uv.y));
  c=mix(c,INK*.4,sat(R(u+vec2(-.003,.006)))*(1.-t)*(1.-s.a)*.7);
  c=mix(c,k,t*(1.-s.a));
  // over the bodies only the outline of the letters stays
  c=mix(c,PINK,sat(in_)*s.a*.9);c=mix(c,CYAN,g*t*.25*(1.-s.a));
  c=mix(c,MILK,T(uv).g);return c;}`,
  },

  // 10 ------------------------------------------------------------------------------------------
  'neon-lovers': {
    fonts: ['monoton'],
    type(d) {
      d.t('r', 'neon', 345, 545, 330, 'UP Monoton', { align: 'center', width: 530 });
      d.t('r', 'lovers', 1250, 545, 330, 'UP Monoton', { align: 'center', width: 550 });
      frame(d, '10', { noMid: true, foot: '' });
    },
    scene: `
${LOVERS}
vec4 scene(vec2 p,vec2 uv){
  float ph=uT*1.7+uBeat*1.7,near=.5+.5*sin(uT*.45);float gap=mix(.30,.20,near)-.05*uPlay-.12*uHit+.10*abs(uS-.5)*2.;
  vec2 f=(p-vec2(.0,-.06))/.90;f.x+=.03*sin(f.y*2.+uT);
  float d=lovers(f,ph,gap);
  // neon ribbons: echoes of the two bodies, warped like silk
  vec2 w=f+.10*vec2(sin(f.y*2.6+uT*.6),cos(f.x*2.2-uT*.5))*smoothstep(0.,.6,d);float e=lovers(w,ph-.5*d,gap);
  vec3 c=mix(INK*.5,WINE*.75,smoothstep(1.4,.0,d));c+=PINK*.30*exp(-max(e,0.)*2.4);
  float k=e*10.5-uT*.55-uBeat*1.1+(uS-.5)*5.;float id=floor(k),fr=abs(fract(k)-.5);float h=h11(id*1.7+.3);
  float ln=.014/(fr*fr*3.2+.012)*.55;ln*=smoothstep(1.5,.05,e)*smoothstep(.0,.04,e);
  vec3 nc=h>.80?CYAN:h>.52?ROSE:PINK;c+=nc*ln*(.42+.75*uBass*uPlay+.3*sin(id*2.+uT*2.)*.5);c+=MILK*smoothstep(.055,.01,fr)*.55*smoothstep(1.3,.05,e)*smoothstep(.0,.04,e);
  // liquid chrome bodies
  float m=smoothstep(.006,-.006,d);
  float fl=fbm(f*vec2(3.2,2.0)+vec2(0.,-uT*.25))+.55*fbm(f*5.+fbm(f*3.+uT*.2)*2.);float bd=.5+.5*sin(fl*17.+f.y*5.-uT*1.1-uBeat);
  vec3 b=mix(INK*.6,PINK,smoothstep(.05,.45,bd));b=mix(b,ROSE,smoothstep(.42,.7,bd));b=mix(b,MILK*1.1,smoothstep(.72,.95,bd));b=mix(b,CYAN,.75*smoothstep(.10,.0,abs(bd-.22)));
  b=mix(MILK*1.15,b,smoothstep(.0,.035,-d));c=mix(c,b,m);
  c+=PINK*.55*exp(-abs(d)*26.)*(1.+uBass*uPlay);
  return vec4(c,m);}`,
    print: `
vec3 print(vec2 uv,vec2 p){
  vec4 s=S(uv);vec3 c=s.rgb;
  // both words lean towards each other
  float pull=.03+.018*uPlay+.03*uHit+.012*sin(uT*.9);vec2 u=uv;u.x+=(uv.x<.5?-1.:1.)*(pull-.05);u.y+=.012*sin(uv.x*7.+uT*1.2)*(1.+3.*abs(uV)+2.*uBass*uPlay);
  float t=R(u),g=0.;for(int i=0;i<12;i++){float a=float(i)*.5236,r=(i%2==0)?.010:.022;g+=R(u+vec2(cos(a)*.5625,sin(a))*r);}g/=12.;
  float fl=.86+.14*step(.08,fract(sin(floor(uT*11.))*43.7));fl=mix(1.,fl,.7)*(1.+.5*uBass*uPlay);
  c*=1.-.35*g*(1.-s.a);c+=PINK*g*1.0*fl*(1.-s.a*.8);c=mix(c,mix(ROSE,MILK,.72)*fl,t*(1.-s.a*.85));
  c=mix(c,MILK,T(uv).g);return c;}`,
  },

  // 11 ------------------------------------------------------------------------------------------
  'hungover-in-hongdae': {
    photo: 'hongdae', fonts: ['hansans'],
    type(d) {
      const f = 'UP Hansans';
      d.t('r', 'hungover', 60, 335, 270, f, { width: 940 });
      d.t('r', 'in hongdae', 60, 790, 330, f, { width: 940 });
      // real Korean only: hangover · Hongdae · hangover soup · karaoke · convenience store
      const s = d.sm ? 150 : 130;
      d.t('b', '숙취', 60, 535, s + 20, f, {}); 
      if (!d.sm) { [['해장국', 420, 470, 62], ['노래방', 680, 470, 62], ['편의점', 420, 540, 62], ['홍대', 680, 540, 62]].forEach(([w, x, y, z]) => d.t('b', w, x, y, z, f, {})); }
      const m = d.sm ? 44 : 40, k = d.sm ? 40 : 23;
      d.t('g', 'ultrapink', m, m, k, F.grotesk, { base: 'top' }); d.t('g', 'sin alma', 1600 - m, m, k, F.grotesk, { align: 'right', base: 'top' });
      if (!d.sm) { d.t('g', 'the morning after', 800, m, k, F.grotesk, { align: 'center', base: 'top' }); d.t('g', '11/11', m, 860, k, F.grotesk, { base: 'bottom' }); }
    },
    scene: `
vec3 street(vec2 u){vec2 v=fract(u*.5)*2.;v=min(v,2.-v);return texture(uPh,vec2(v.x*.6667,v.y)).rgb;}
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
  c=mix(c,INK*.5,.30);
  // photo booth windows: Phil the morning after, and the gate at night
  float m=0.;
  for(int i=2;i>=0;i--){float f=float(i);vec2 ce=vec2(1.22-f*.075,.14+f*.075)+.012*sw*vec2(sin(uT*.8+f*.5),cos(uT*.7+f*.5))*(f+1.);ce+=f*vec2(-.04,.03)*(uPlay+uHit*2.);vec2 hs=vec2(.45,.45);
    float w=win(p,ce,hs),bar=win(p,ce+vec2(0.,hs.y+.035),vec2(hs.x,.035));float sd=win(p-vec2(.03,-.035),ce+vec2(0.,.035),hs+vec2(0.,.035));
    c=mix(c,INK*.3,smoothstep(.02,.0,sd)*.55);
    if(w<0.){vec2 q=(p-ce)/hs*.5+.5;vec2 z=(q-.5)*(.92-.10*uBass*uPlay)+.5;vec2 k=vec2(.02*sw*sin(uT*.9+f),.0);
      vec3 x=vec3(texture(uPh,vec2(.6667+.3333*sat(z.x+k.x),.5+.5*sat(z.y))).r,texture(uPh,vec2(.6667+.3333*sat(z.x),.5+.5*sat(z.y))).g,texture(uPh,vec2(.6667+.3333*sat(z.x-k.x*1.4),.5+.5*sat(z.y+.01))).b);
      float l=dot(x,vec3(.45,.4,.15));vec3 y=mix(INK*.7,PINK,smoothstep(.05,.42,l));y=mix(y,ROSE,smoothstep(.38,.62,l));y=mix(y,MILK*1.1,smoothstep(.55,.85,l));c=y;m=1.;}
    if(bar<0.){c=i==1?MILK:PINK;vec2 bt=p-(ce+vec2(hs.x-.04,hs.y+.035));if(max(abs(bt.x),abs(bt.y))<.018)c=INK;m=1.;}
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
  float k=1.-s.a;c+=PINK*g*.5*k;c=mix(c,PINK,a*.85*k);c=mix(c,CYAN,b*.55*k*(1.-a));c=mix(c,MILK,t*k);
  float n=T(uv+w*.6).b,ng=0.;for(int i=0;i<8;i++){float f=float(i)*.785;ng+=T(uv+w*.6+vec2(cos(f)*.5625,sin(f))*.010).b;}ng/=8.;
  float fl=.8+.2*step(.12,fract(uT*1.3));c*=1.-.45*ng*k;c+=PINK*ng*.9*fl;c=mix(c,mix(ROSE,MILK,.55),n*fl);
  // overexposed breathing
  c+=(MILK-c)*(.05+.05*sin(uT*.6)+.22*uHit+.06*uBass*uPlay)*smoothstep(1.2,.0,length(p-vec2(1.1,.2)));
  c=mix(c,MILK,T(uv).g);return c;}`,
  },
};

export const FONTS = {
  grotesk: 'UP Grotesk', unbounded: 'UP Unbounded', syne: 'UP Syne', cinzel: 'UP Cinzel', caprasimo: 'UP Caprasimo',
  bagel: 'UP Bagel', michroma: 'UP Michroma', fraktur: 'UP Fraktur', monoton: 'UP Monoton', dela: 'UP Dela', hansans: 'UP Hansans',
};
