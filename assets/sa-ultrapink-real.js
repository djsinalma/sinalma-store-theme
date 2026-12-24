// ultrapink · photoreal posters for the homepage slider (sections/sa-ultrapink.liquid), drawn by the `real` path in sa-ultrapink.js.
// Everything is calculated in linear light. Pictures: photos or path-traced plates (one per lamp), so the lamps can follow the music.
// Each poster brings: plates (P0..), scene (background, alpha = lies in front of the headline), optional mesh and bits (particles), print (lettering, grade).
//
// Extra inputs next to those listed in sa-ultrapink-posters.js:
//   uKick / uHat attacks of the kick and the hi-hats · uBuild 0..1 the seconds before the drop · uDt seconds since the drop (1000 = none)
//   uSp pointer on a spring (x, y, speed x, speed y; -1..1) · uTr what the pointer touched · uNm headline relief · uMe mesh layer · uB1 / uB2 glow

const COMMON = (p) => `#version 300 es
precision highp float;precision highp int;
uniform vec2 uRes; uniform vec4 uBox; uniform float uT,uS,uV,uPlay,uBass,uMid,uHi,uBeat,uHit,uKick,uHat,uDt,uBuild,uHov; uniform vec2 uM; uniform vec4 uL,uSp;
uniform sampler2D uP0,uP1,uP2,uP3,uP4,uP5,uTr;
#define PI 3.14159265
#define sat(x) clamp(x,0.,1.)
const float PA=${p.aspect.toFixed(4)};
const vec3 PINK=vec3(.973,.0012,.262),HOT=vec3(1.,.040,.392),ROSE=vec3(1.,.342,.673),MILK=vec3(.968,.880,.922),CYAN=vec3(0.,.745,1.),YEL=vec3(.95,.98,.003),INK=vec3(.006),SUN=vec3(1.,.50,.16);
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
float h11(float p){p=fract(p*.1031);p*=p+33.33;p*=p+p;return fract(p);}
float h21(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*ns(p);p=rot(.6)*p*2.03+7.1;a*=.5;}return s;}
float lum(vec3 c){return dot(c,vec3(.2126,.7152,.0722));}
// the picture covers the canvas; its middle is the middle of the 16:9 sheet
float PH(){return max(uRes.y,uRes.x/PA);} // height of the picture in pixels
vec2 art(vec2 px){vec2 c=(uBox.xy+uBox.zw*.5)*uRes;return (px-c)/(PH()*vec2(PA,1.))+.5;}
vec2 unart(vec2 a){return (uBox.xy+uBox.zw*.5)*uRes+(a-.5)*PH()*vec2(PA,1.);}
float drop(float k){return uDt>900.?0.:exp(-uDt*k);} // the big moment, fading
${p.common || ''}
`;
const FRAG = 'out vec4 o;\n';
const PRINT = `
uniform sampler2D uSc,uTy,uNm,uMe,uB1,uB2; uniform float uGrain; out vec4 o;
vec3 T(vec2 u){vec2 a=step(0.,u)*step(u,vec2(1.));return texture(uTy,u).rgb*a.x*a.y;}
float TL(vec2 u,float l){float q=log2(float(textureSize(uTy,0).x)/1280.);vec2 a=step(0.,u)*step(u,vec2(1.));return textureLod(uTy,u,max(0.,l+q)).r*a.x*a.y;}
// the scene, a touch of lens sharpness
vec4 SC(vec2 g){vec2 e=1./vec2(textureSize(uSc,0));vec4 c=texture(uSc,g);vec3 b=(texture(uSc,g+vec2(e.x,0.)).rgb+texture(uSc,g-vec2(e.x,0.)).rgb+texture(uSc,g+vec2(0.,e.y)).rgb+texture(uSc,g-vec2(0.,e.y)).rgb)*.25;
  vec3 d=c.rgb-b;c.rgb=max(c.rgb+clamp(d*SHARP,-.25*c.rgb-.004,.25*c.rgb+.004),0.);return c;}
vec4 ME(vec2 g){vec4 m=texture(uMe,g);m.rgb*=m.rgb*4.;return m;}
vec3 GL(vec2 g,float a,float b){return texture(uB1,g).rgb*a+texture(uB2,g).rgb*b;}
// flat face, softly rounded towards the edge, like cut and polished acrylic
vec3 nm(vec2 u){vec2 n=texture(uNm,u).rg;float l=length(n);n*=smoothstep(.42,.93,l)*.96;return vec3(n,sqrt(max(0.,1.-dot(n,n))));}
// wide, round glow of the headline
float TG(vec2 u,float r,float l){float s=0.;for(int i=0;i<16;i++){float f=float(i)+.5,a=f*2.39996;s+=TL(u+vec2(cos(a),sin(a)*1.7778)*r*sqrt(f/16.),l);}return s/16.;}
// lettering as a solid body: how deep the sides run at this point (0 = nothing, 1 = right behind the face). d = direction and depth
float side(vec2 u,vec2 d,int n,int ch){float s=0.,j=0.;for(int i=1;i<=n;i++){float f=float(i)/float(n);s=max(s,smoothstep(.35,.65,T(u-d*f)[ch])*(1.02-f));}return s;}
vec3 shoulder(vec3 c){vec3 x=max(c-.72,0.);return min(c,.72)+.28*(1.-exp(-x/.28));}
vec3 enc(vec3 c){return mix(c*12.92,1.055*pow(max(c,1e-5),vec3(1./2.4))-.055,step(.0031308,c));}
`;
const MAIN = `
void main(){vec2 g=gl_FragCoord.xy/uRes,uv=(g-uBox.xy)/uBox.zw,p=(uv*2.-1.)*vec2(1.77778,1.);vec3 c=print(g,uv,p);
  c=enc(sat(shoulder(max(c,0.))));float l=lum(c);float n=h21(gl_FragCoord.xy*uGrain+fract(floor(uT*14.)*.137)*913.)+h21(gl_FragCoord.xy*uGrain+fract(floor(uT*14.)*.371)*517.)-1.;
  o=vec4(c+n*GRAIN*(.5+.5*smoothstep(1.,.3,l)),1.);}`;

export const scene = (p) => COMMON(p) + FRAG + p.scene + '\nvoid main(){vec2 g=gl_FragCoord.xy/uRes,uv=(g-uBox.xy)/uBox.zw;o=max(scene(art(gl_FragCoord.xy),uv,(uv*2.-1.)*vec2(1.77778,1.)),0.);}';
export const print = (p) => COMMON(p) + `#define GRAIN ${(p.grain ?? 0.03).toFixed(3)}\n#define SHARP ${(p.sharp ?? 0.8).toFixed(2)}\n` + PRINT + p.print + MAIN;
export const frag = (p, src) => COMMON(p) + FRAG + src;
export const vert = (p, src) => COMMON(p) + src;

// ---- type helpers: layouts are written for a 1600 x 900 sheet, sm = small screen (less and larger small print)
const F = 'UP Grotesk';
const H = (d, l, str, x, y, s = 262, o = {}) => d.t(l, str, x, y, s, F, { track: -0.055, ...o });
const frame = (d, n, mid, foot) => {
  const s = d.sm ? 40 : 23, m = d.sm ? 44 : 40;
  d.t('g', 'sin alma', 1600 - m, m, s, F, { align: 'right', base: 'top' }); d.t('g', `${n}/11`, m, 900 - m, s, F, { base: 'bottom' });
  if (!d.sm) { d.t('g', mid, 800, m, s, F, { align: 'center', base: 'top' }); d.t('g', foot, 800, 900 - m, s, F, { align: 'center', base: 'bottom' }); }
};
const SMALLPRINT = 'c=mix(c,MILK,T(uv).g);';

export const POSTERS = {
  // 01 ------------------------------------------------------------------------------------------
  // A foil balloon (cloth simulation, real creases at the seam) floats over the crowd and mirrors the whole evening; foil stars circle it.
  'want-u-so-badly': {
    real: true, drop: 6.44, aspect: 1.7917, grain: 0.022, sharp: 0.9, glow: 0.95,
    plates: [{ src: 'openair2' }, { src: 'env-openair', wrap: true }],
    type(d) { H(d, 'r', 'want u', 40, 318); H(d, 'r', 'so', 40, 538); H(d, 'r', 'badly', 40, 758); frame(d, '01', 'the album', 'next stop: your place'); },
    common: `
const float SIZE=.292;
float pulse(){float t=fract(uT*.95);return (exp(-t*8.)+.55*exp(-abs(t-.24)*13.))*(1.-uPlay)*.55+uPlay*(uKick*.9+uBass*.25)+uHit*.8+drop(1.8)*1.1;}
float swing(){return .055*sin(uT*.7)*(1.+.7*uPlay)-uSp.z*.018-.03*uSp.x+.05*uHit*sin(uT*8.)+.08*drop(.8)*sin(uDt*7.);}
vec2 heartAt(){return vec2(.742*PA,.475)+vec2(.010*sin(uT*.43),.012*sin(uT*.9)+.016*uKick*uPlay+.035*drop(1.1))+vec2(.010,.008)*uSp.xy;} // centre, in picture heights
const vec3 SD=normalize(vec3(.72,.02,-.62)); // where the sun stands
vec3 envi(vec3 r,float l){vec2 q=vec2(atan(r.x,-r.z)/6.28318+.5,asin(clamp(r.y,-1.,1.))/PI+.5);vec3 e=textureLod(uP1,q,l).rgb;return e*(1.+2.6*smoothstep(.45,1.,lum(e)));}`,
    scene: `
vec4 scene(vec2 a,vec2 uv,vec2 p){
  float b=pulse(),k=uKick*uPlay;vec2 u=(a-vec2(.71,.66))/(1.012+.006*b*uPlay)+vec2(.71,.66)+vec2(.006,.004)*uSp.xy*vec2(1.,.6)+vec2(0.,(uS-.5)*.012);
  // the crowd jumps, the front rows higher than the back
  float row=smoothstep(.27,.02,u.y);float ph=u.x*21.+floor(u.x*9.)*1.7;
  u.y-=row*row*(.006*sin(uT*2.1+ph)+(.020*k+.010*uHit+.016*drop(1.))*(.55+.45*sin(ph*1.3)));u.x+=row*.0022*sin(uT*1.4+u.y*30.+u.x*14.);
  // clouds drift
  float sky=smoothstep(.45,.60,u.y)*smoothstep(.50,.36,u.x);u+=sky*vec2(.010*sin(uT*.11),.003*sin(uT*.17+u.x*5.));
  // smoke: the photographed plumes roll on, two overlapping phases
  float band=smoothstep(.13,.19,u.y)*smoothstep(.40,.27,u.y);vec3 c0=texture(uP0,u).rgb;
  vec2 fl=vec2(-.020-.012*ns(u*vec2(7.,9.)),.013+.016*(ns(u*vec2(9.,12.)+3.)-.3));float t0=fract(uT*.16),t1=fract(uT*.16+.5),w=abs(t0*2.-1.);
  vec3 s0=texture(uP0,u-fl*(t0-.5)*1.7).rgb,s1=texture(uP0,u-fl*(t1-.5)*1.7).rgb;vec3 s=mix(s0,s1,w);
  float keep=smoothstep(.035,.11,min(lum(c0),lum(s)))*band;vec3 c=mix(c0,s,keep);
  float smk=smoothstep(.02,.30,c.r-c.g*.9)*band*smoothstep(.03,.12,lum(c));
  c*=1.-.50*uBuild; // dusk falls before the drop
  c+=mix(PINK,ROSE,.35)*smk*lum(c)*(1.6*k+1.1*uHit+3.*drop(.7)); // flares in the smoke
  // fresh pink smoke in front of the first rows
  float f=fbm(vec2(a.x*4.2+uT*.05,a.y*5.-uT*.16+fbm(a*6.-uT*.07)*1.2));float am=(.10+.30*uPlay+.9*drop(.45)+.25*uHit);
  float hz=smoothstep(.40,.74,f+.10*am)*smoothstep(.02,.16,a.y)*smoothstep(.34+.16*drop(.4),.15,a.y)*sat(am*1.2);
  float dn=fbm(vec2(a.x*4.2+uT*.05-.05,a.y*5.-uT*.16+fbm(a*6.-uT*.07)*1.2));vec3 sm=mix(vec3(.42,.02,.10),mix(vec3(1.,.30,.36),SUN,.35),sat(.45+(f-dn)*5.+.4*a.x));
  c=mix(c,sm*(.55+.8*k+1.2*drop(.8)),hz*.62*smoothstep(.0,.05,lum(c)+.03));
  // low sun behind the tower, wide warm air
  vec2 q=(a-vec2(.948,.534))*vec2(PA,1.);float sd=length(q),an=atan(q.y,q.x);
  c+=SUN*(exp(-sd*3.2)*.16+exp(-sd*9.)*.35)*(1.+.8*k+2.5*drop(1.2))*(1.-.6*uBuild)*(.8+.2*sin(an*9.+uT*.2)*sin(an*5.-uT*.13));
  return vec4(c,0.);}`,
    mesh: {
      src: 'heart',
      vert: `
layout(location=0) in vec3 aP;layout(location=1) in vec3 aN;layout(location=2) in float aO;out vec3 vN,vP;out float vO;
void main(){float b=pulse();vec3 p=aP,n=normalize(aN);
  // the pointer presses a dent into the foil
  float yaw=.30*sin(uT*.42)+.75*uSp.x+.05*uSp.z+(uS-.5)*1.2+drop(.55)*6.28318*(1.-exp(-uDt*1.3)),pit=-.10+.06*sin(uT*.6)-.35*uSp.y;
  mat3 Y=mat3(cos(yaw),0.,-sin(yaw),0.,1.,0.,sin(yaw),0.,cos(yaw)),X=mat3(1.,0.,0.,0.,cos(pit),sin(pit),0.,-sin(pit),cos(pit));
  float br=1.+.050*b-.04*uBuild+.010*uBuild*sin(uT*46.);p*=vec3(br*(1.+.012*b),br*(1.-.010*b),1.+.16*b-.10*uBuild);n=normalize(n/vec3(1.,1.,1.+.16*b));
  p+=n*.010*sin(p.y*14.-uT*3.)*uBass*uPlay;
  p=Y*(X*p);n=Y*(X*n);
  float sw=swing();vec2 c=heartAt();
  vec2 cur=(art(uL.xy*uRes))*vec2(PA,1.)-c;vec2 e=p.xy*SIZE-cur;float dent=exp(-dot(e,e)*260.)*uHov*smoothstep(0.,.5,n.z);p.z-=dent*.16;n=normalize(n+vec3(e*18.*dent,0.));
  p.xy=rot(sw)*p.xy;n.xy=rot(sw)*n.xy;
  float z=3.4/(3.4-p.z*.9);vec2 s=(c+p.xy*SIZE*z)/vec2(PA,1.);vec2 nd=unart(s)/uRes*2.-1.;
  gl_Position=vec4(nd,-p.z*.4,1.);vN=n;vP=vec3((s.x-.5)*PA,s.y-.5,p.z*SIZE);vO=aO;}`,
      frag: `in vec3 vN,vP;in float vO;
void main(){vec3 n=normalize(vN);if(!gl_FrontFacing)n=-n;vec3 V=normalize(vec3(-vP.xy*.62,1.));n=normalize(n+V*max(0.,.02-dot(n,V)));vec3 r=reflect(-V,n);
  float fw=length(fwidth(r));float l=clamp(log2(fw*2048./6.28318+1.)-.2,.6,8.);vec3 e=envi(r,l);
  float nv=sat(dot(n,V)),f=pow(1.-nv,5.),b=pulse();float ao=mix(.30,1.,smoothstep(.15,.95,vO));
  // tinted aluminium: hot pink, almost white where it turns away
  vec3 F0=vec3(.98,.030,.225),c=e*mix(F0,vec3(1.,.72,.80),f)*1.55*ao;
  c+=PINK*(.045+.10*sat(n.y*.5+.5))*ao; // light that stays between the creases
  float s=sat(dot(r,SD));float rg=1./(1.+fw*fw*900.);c+=vec3(1.,.62,.42)*(pow(s,900.*rg+20.)*14.*rg+pow(s,60.)*.35)*ao*(1.-.5*uBuild);
  float s2=sat(dot(r,normalize(vec3(-.55,.62,.56))));c+=vec3(1.,.86,.92)*(pow(s2,220.*rg+14.)*1.5*rg+pow(s2,30.)*.12)*ao; // sky panel over our shoulder
  c*=1.+.35*b*uPlay+1.2*drop(1.4)-.35*uBuild;
  o=vec4(sqrt(min(c,4.)*.25),1.);}`,
    },
    bits: { // foil confetti: a few pieces always in the evening light, a cannon shot at the drop and on every tap
      count: 640,
      vert: `out vec2 vQ;out vec3 vC;out float vB;
void main(){float i=float(gl_InstanceID),a=h11(i*1.7+.3),b=h11(i*2.9+7.),c=h11(i*4.3+3.),d=h11(i*6.1+1.);vec2 k=vec2(gl_VertexID==1||gl_VertexID==2||gl_VertexID==4,gl_VertexID==2||gl_VertexID==4||gl_VertexID==5)*2.-1.;vQ=k;
  bool shot=gl_InstanceID>=110;float t,al=1.;vec2 P;float z=shot?mix(.55,2.4,pow(c,2.2)):mix(.5,1.05,c);
  if(!shot){t=fract(uT*(.030+.03*a)+b);P=vec2((a*1.25-.1+.05*sin(uT*.5+i))*PA+(t-.5)*.25,1.08-t*1.2+.02*sin(uT*1.1+i*2.));al=smoothstep(0.,.08,t)*smoothstep(1.,.9,t)*step(.45-.45*uPlay,d);}
  else{bool dr=uDt<900.;t=dr?uDt*(.85+.3*d):0.;float e=1.-exp(-t*2.4);vec2 v=vec2((a-.5)*1.7,.75+.95*b)*vec2(1.,1.)*(.7+.6*c);P=vec2((h11(i*3.3)>.5?.30:.92)*PA,.02)+v*e*.62+vec2(.05*sin(t*2.+i),-.055*t*t*.55*(.6+.6*d)-.05*t);al=dr?smoothstep(0.,.03,t)*smoothstep(8.,6.,uDt):0.;}
  float w1=uT*(2.+5.*b)+i,w2=uT*(1.5+4.*a)+i*2.;vec3 X=vec3(cos(w1),sin(w1)*sin(w2),sin(w1)*cos(w2)),Y=vec3(0.,cos(w2),-sin(w2));vec3 n=cross(X,Y);
  float blur=smoothstep(1.1,2.4,z);vB=blur;float s=(shot?.0074:.0058)*z;vec2 o_=(X.xy*k.x*.75+Y.xy*k.y*1.25)*s*(1.+blur*.6);
  vec2 A=(P+o_)/vec2(PA,1.);A.x+=uSp.x*.012*z;gl_Position=vec4(unart(A)/uRes*2.-1.,z<1.2?.6:-.8,1.);if(al<=.01)gl_Position=vec4(9.);
  vec3 V=vec3(0.,0.,1.);if(n.z<0.)n=-n;vec3 r=reflect(-V,n);vec3 base=d<.45?PINK:d<.68?vec3(.95,.80,.86):d<.86?vec3(1.,.36,.05):vec3(1.,.10,.42);
  float fl=pow(sat(dot(r,SD)),14.)*7.+pow(sat(dot(r,normalize(vec3(.3,.7,.6)))),10.)*1.1;vC=(base*(.16+.35*sat(n.x*.7+.3)+.4*sat(dot(-n,SD))*vec3(1.,.7,.5))+mix(base,vec3(1.,.8,.6),.6)*fl)*(1.-.5*uBuild);vC*=al;vB+=(1.-al)*0.;}`,
      frag: `in vec2 vQ;in vec3 vC;in float vB;
void main(){vec2 d=1.-abs(vQ);float e=min(d.x,d.y);float a=mix(1.,smoothstep(0.,.75,e),smoothstep(0.,.2,vB))*mix(1.,.62,vB);o=vec4(sqrt(min(vC,4.)*.25)*a,a);}`,
    },
    print: `
// 26 four-pointed foil stars on tilted orbits: the kick throws them outwards, the hi-hat makes them flash, the drop is a burst
void stars(inout vec3 c,vec2 q,bool front,float b){
  for(int i=0;i<26;i++){float f=float(i),h=h11(f*7.7+1.),k=h11(f*3.1+4.),w=uT*(.26+.20*h)+f*2.399+uBeat*.30;float dep=sin(w);if((dep>0.)!=front)continue;
    float R=(.255+.115*k)*(1.+.13*uKick*uPlay+.10*b+.16*uHit)+.42*drop(1.7)*(.4+h);vec2 o=vec2(cos(w)*R*1.06,(k-.5)*.60+dep*.05*(h-.5)+.018*sin(w*1.7+f))*(1.+vec2(.0,.5)*drop(1.7));
    float tw=.5+.5*sin(uT*(1.6+1.9*h)+f*4.),fl=pow(tw,6.)*(.35+.65*(1.-uPlay))+uHat*uPlay*step(.45,h11(f+floor(uBeat*2.)));
    float z=(.017+.036*h*h)*(1.+.28*dep)*(.72+.28*tw)*(1.+.55*uKick*uPlay*k+.35*uHit+.5*drop(1.5)-.25*uBuild);
    vec2 g=q-o;float d2=dot(g,g);if(d2>z*z*9.)continue;g/=z;
    vec3 tint=h>.66?vec3(1.,.13,.04):k>.55?vec3(.98,.03,.24):vec3(1.,.66,.80);
    c+=tint*(exp(-d2/(z*z)*2.2)*.10+exp(-d2/(z*z)*.7)*.03)*(.5+2.2*fl);
    float yaw=.75*sin(uT*(.8+h)+f*1.7)+3.*drop(1.),cy=cos(yaw);g*=rot(.22*sin(uT*.7+f)+.3*uSp.x);g.x/=max(abs(cy),.30);
    vec2 e=abs(g)+1e-4;float v=pow(e.x,.56)+pow(e.y,.56)-1.;float px=1.6/(PH()*z);vec2 gr=vec2(pow(max(e.x,.02),-.44),pow(max(e.y,.02),-.44))*.56;float al=smoothstep(px*.75,-px*.75,v/length(gr));if(al<=0.)continue;
    vec3 n=normalize(vec3(sign(g)*normalize(gr)*.62,.78));n=vec3(n.x*cy+n.z*sin(yaw),n.y,-n.x*sin(yaw)+n.z*cy);if(n.z<0.)n=-n;vec3 r=reflect(vec3(0.,0.,-1.),n);
    vec3 e_=envi(r,3.);float sp=pow(sat(dot(r,SD)),24.),s2=pow(sat(dot(r,normalize(vec3(-.45,.60,.66)))),18.);
    vec3 k_=e_*tint*1.7+tint*.05+vec3(1.,.66,.45)*sp*5.+vec3(1.,.90,.94)*s2*1.5;k_*=(1.-.45*uBuild);k_+=mix(tint,vec3(1.),.6)*fl*(.35+1.1*exp(-length(g)*3.));c=mix(c,k_,al);}}
vec3 print(vec2 g,vec2 uv,vec2 p){
  vec4 s=SC(g),m=ME(g);vec3 c=s.rgb;float b=pulse();vec2 hq=art(gl_FragCoord.xy)*vec2(PA,1.)-heartAt();
  // headline: white lacquer on hot pink sides, lit by the low sun on the right
  vec2 u=uv;u.x+=.0016*sin(uv.y*9.+uT*1.7)*uBass*uPlay;vec2 d=vec2(-.0085,-.0105)+vec2(-.0065,-.005)*uSp.xy;d*=1.+.55*b*uPlay+.7*uHit+1.1*drop(2.);
  float sh=TL(u-d*1.5+vec2(.004,.010),4.2);c*=1.-.42*sh;
  float sd=side(u,d,26,0),t=smoothstep(.30,.70,T(u).r);
  vec3 sc_=mix(vec3(.16,.0,.045),PINK*1.05,smoothstep(.0,.95,sd));sc_=mix(sc_,vec3(1.,.36,.22),.35*smoothstep(.55,1.,sd)*smoothstep(-.4,1.4,p.x+1.));c=mix(c,sc_*(1.-.4*uBuild),smoothstep(.0,.04,sd)*(1.-t));
  vec3 n=nm(u);vec3 N=normalize(vec3(n.xy*.80,n.z+.12));vec3 r=reflect(vec3(-p*.10,-1.),N);vec3 L=normalize(vec3(.80,.28,.52));
  float df=sat(dot(N,L)*.62+.40);vec3 f=mix(vec3(.38,.20,.40),vec3(1.02,.96,.95),sat(df*1.12));f*=mix(vec3(.93,.94,1.),vec3(1.,.97,.92),sat(uv.x*1.6));f=mix(f,vec3(1.,.70,.46),.30*pow(sat(dot(N,normalize(vec3(.95,-.05,.25)))),2.));
  float fr=.05+.75*pow(1.-sat(N.z),3.);f=mix(f,envi(normalize(r),3.2)*1.1,fr*.55);f+=vec3(1.,.93,.88)*pow(sat(dot(normalize(r),L)),70.)*1.1+vec3(.75,.86,1.)*pow(sat(dot(normalize(r),normalize(vec3(-.5,.75,.45)))),40.)*.45;
  f*=1.-.45*uBuild;c=mix(c,f,t);
  // balloon and confetti hang in front
  if(dot(hq,hq)<.9)stars(c,hq,false,b);c=mix(c,m.rgb/max(m.a,.01),m.a);if(dot(hq,hq)<.9)stars(c,hq,true,b);
  c+=GL(g,.10,.16)*vec3(1.,.86,.88)*(1.+.7*b*uPlay)+SUN*drop(3.5)*.28;
  float v=length((g-.5)*vec2(.9,.8));c*=1.-.42*smoothstep(.30,.78,v);c*=1.-.35*smoothstep(.87,1.,uv.y)*smoothstep(1.6,.2,abs(p.x-1.6))*.0;
  c=mix(c,c*vec3(1.05,.985,1.03),.8);${SMALLPRINT}return c;}`,
  },

  // 07 ------------------------------------------------------------------------------------------
  // Path-traced beach (Blender): dunes with wind ripples, sea, a lacquered sun ball. Three lamps: ball, sky, sun.
  'dune-drifter': {
    real: true, drop: 6.26, aspect: 2.2, grain: 0.022, sharp: 0.7, glow: 0.85, trail: true,
    plates: [{ src: 'dune-orb', data: true }, { src: 'dune-sky', data: true }, { src: 'dune-sun', data: true }, { src: 'dune-map', data: true }, { src: 'dune-clean', data: true }, { src: 'dune-phil', data: true }],
    type(d) { H(d, 'r', 'dune', 40, 318); H(d, 'b', 'drifter', 1560, 318, 262, { align: 'right' }); frame(d, '07', 'long live the bassline', 'desert power, sea view'); },
    reliefOf: [0, 2],
    common: `
const vec2 ORB=vec2(.5041,.6452);const float OR=.2763; // centre in picture coordinates, radius in picture heights
const vec4 PATCH=vec4(.34,.20,.16,.33);const vec2 FOOT=vec2(.4187,.2268);
float LD(){return max(0.,log2(2816./(PH()*PA))-.3);} // picture level, set by hand: automatic levels break at the borders of the cut-out
float orbD(vec2 a){return length((a-ORB)*vec2(PA,1.))/OR;}
float glow(){return 1.+.16*sin(uT*.7)*(1.-uPlay)+(.75*uKick+.35*uBass)*uPlay+.5*uHit+1.0*drop(.9)-.72*uBuild;}`,
    scene: `
vec3 dec(vec3 c){c=pow(c,vec3(2.2));return -log(max(1.-c,.004))/1.1;}
vec3 mixl(vec3 a,vec3 b,vec3 c){float G=glow();return a*(.95*G)+b*(.60-.30*uBuild+.10*uMid*uPlay)+c*(.95-.45*uBuild+.25*uHat*uPlay+.8*drop(1.5))*vec3(1.,.96,1.04);}
vec3 beach(vec2 u){return mixl(dec(texture(uP0,u).rgb),dec(texture(uP1,u).rgb),dec(texture(uP2,u).rgb));}
vec4 tw(float t){return vec4(sin(t),cos(t),sin(t*.5),cos(t*.5));}
vec4 scene(vec2 a,vec2 uv,vec2 p){
  vec2 u=(a-ORB)/(1.018+.008*uBass*uPlay+.02*drop(2.5))+ORB+vec2(.0045,.003)*uSp.xy+vec2(0.,(uS-.5)*.010);vec4 M=texture(uP3,u);float hor=.4645;
  float dep=exp(M.r*6.2);float sand=M.b,sea=M.g,tr=0.;vec2 tg=vec2(0.);
  // where the pointer went: a furrow in the sand, a wake on the water
  {vec2 g=gl_FragCoord.xy/uRes,e=vec2(3./640.,3./360.);tr=texture(uTr,g).r;tg=vec2(texture(uTr,g+vec2(e.x,0.)).r-texture(uTr,g-vec2(e.x,0.)).r,texture(uTr,g+vec2(0.,e.y)).r-texture(uTr,g-vec2(0.,e.y)).r);}
  // the swell carries the rendered water: long waves towards the beach, short ones across
  vec2 du=vec2(0.);float wv=0.;
  if(sea>.02){float z=.0055/max(hor-u.y,.0016),X=(u.x-.5)*z*60.,Z=z*26.;float am=(hor-u.y)*(1.+.9*uBass*uPlay+.8*drop(.8));
    float w1=sin(Z*2.1+uT*1.15+1.6*ns(vec2(X*.35,Z*.3))),w2=sin(X*1.1-uT*.9+Z*1.7),w3=sin(X*1.9+uT*1.6-Z*2.9+2.);wv=w1*.6+w2*.25+w3*.2;
    du=vec2(w2*.030+w3*.016,w1*.060+w3*.014)*am+tg*.012*(hor-u.y)*6.;du*=smoothstep(.35,.95,texture(uP3,u+du).g)*smoothstep(.35,.95,sea);}
  // heat over the sand
  du+=sand*vec2(.0005*sin(u.y*190.+uT*3.1),.0004*sin(u.x*150.-uT*2.3))*smoothstep(8.,24.,dep);
  vec3 c=beach(u+du);
  // where he stands in the picture the beach behind him was rendered separately
  {vec2 cu=(u+du-PATCH.xy)/PATCH.zw,k=cu;if(min(k.x,k.y)>0.&&max(k.x,k.y)<1.){float edge=smoothstep(0.,.06,k.x)*smoothstep(1.,.94,k.x)*smoothstep(0.,.05,k.y)*smoothstep(1.,.95,k.y);
    vec3 cl=mixl(dec(textureLod(uP4,vec2(cu.x,(cu.y+2.)/3.),LD()).rgb),dec(textureLod(uP4,vec2(cu.x,(cu.y+1.)/3.),LD()).rgb),dec(textureLod(uP4,vec2(cu.x,cu.y/3.),LD()).rgb));c=mix(c,cl,smoothstep(.01,.12,max(textureLod(uP5,k,2.5).r,textureLod(uP5,k,4.).r))*edge);}}
  // sun and ball glitter on the wave tops
  if(sea>.02){float ln=exp(-pow((u.x-ORB.x)/(.055+(hor-u.y)*.55),2.));float gl=0.;vec3 gc=vec3(0.);for(int i=0;i<2;i++){float f=float(i),z=1./max(hor-u.y,.002);vec2 q=vec2((u.x-.5)*(330.+190.*f)+f*7.3,z*(1.5+.9*f)+uT*.10);vec2 id=floor(q),r=fract(q)-.5-(vec2(h21(id+1.7),h21(id+6.1))-.5)*.5;
      float t_=pow(.5+.5*sin(uT*(1.6+3.6*h21(id))+h21(id+3.)*40.),10.),s_=exp(-r.x*r.x*(26.+50.*h21(id+2.))-r.y*r.y*70.);gc+=mix(vec3(1.,.32,.06),vec3(1.,.74,.38),h21(id+9.))*t_*s_*step(.62,h21(id+5.));}
    c+=gc*sea*ln*glow()*(1.5+2.6*uHat*uPlay)*smoothstep(.0,.02,hor-u.y);c*=1.+.22*wv*sea*smoothstep(.0,.03,hor-u.y);}
  // the ball: light runs over the bands from bottom to top
  float od=orbD(u);if(M.a>.8){vec2 q=(u-ORB)*vec2(PA,1.)/OR;float y=q.y+.10*q.x+.12*sqrt(max(0.,1.-dot(q,q)));float r=fract(y*.5-uT*.09-uBeat*.16);float run=exp(-pow((r-.5)*9.,2.));
    c*=1.+run*(.22+.75*uBass*uPlay)+.35*uHit;c+=vec3(1.,.42,.10)*drop(1.2)*.45*(1.-.5*od);c*=mix(1.,.86+.28*ns(q*vec2(3.,26.)+uT*.05),.5);}
  // sand: furrow, blown grains, streaming veils
  if(sand>.02){vec3 L=vec3(-.75,.45,0.);float pw=sand*smoothstep(60.,6.,dep);c*=1.-.45*tr*pw;c*=1.+clamp(dot(tg,L.xy)*2.6,-.7,1.6)*pw;
    float sp=step(.9965-.003*uHat*uPlay,h21(floor(u*vec2(2816.,1280.)*.5)))*pow(.5+.5*sin(uT*3.+h21(floor(u*1408.))*50.+u.x*60.),8.);c+=vec3(1.,.55,.62)*sp*pw*(.55+1.5*uHat*uPlay)*smoothstep(.02,.2,lum(c));}
  // Phil dances: feet stay on the crest, hips and arms go with the beat
  float pm=0.;
  {vec2 q=(a-FOOT)*vec2(PA,1.);float h=sat(q.y/.27);float bt=uT*2.4*(1.-uPlay)+uBeat*6.2832*.5;float amp=.35+.85*uPlay+.5*drop(.6);
    vec2 w=(u-FOOT)*vec2(PA,1.);w.y-=(.010*abs(sin(bt))*amp+.020*uKick*uPlay+.022*drop(1.6)*abs(sin(uDt*7.)))*smoothstep(-.02,.05,w.y)*(.35+.65*h);
    w.x-=(.018*sin(bt)*sin(h*2.6)+.012*sin(bt+.9)*h*h)*amp;float arm=smoothstep(.030,.085,abs(w.x+.005))*smoothstep(.15,.20,w.y);w.y-=arm*(.013*sin(bt*2.+sign(w.x)*.8)+.004)*amp*smoothstep(.03,.12,abs(w.x));
    vec2 v=FOOT+w/vec2(PA,1.);vec2 k=(u-PATCH.xy)/PATCH.zw;float in_=step(0.,k.x)*step(k.x,1.)*step(0.,k.y)*step(k.y,1.);
    if(in_>.5){
      vec2 kv=(v-PATCH.xy)/PATCH.zw;float m1=textureLod(uP5,kv,LD()).r;pm=smoothstep(.35,.75,m1);
      
      c=mix(c,mixl(dec(textureLod(uP0,v,LD()).rgb),dec(textureLod(uP1,v,LD()).rgb),dec(textureLod(uP2,v,LD()).rgb))*(1.+.15*uKick*uPlay),pm);}}
  // wind carries sand off the crests, harder with the bass and when the pointer whips across
  {float wd=uT*.55+uBeat*.35+uSp.x*.25;float sp=.25+.75*uPlay*(.4+uBass)+min(1.,abs(uSp.z)*.12)+2.2*drop(.55);
    float n=fbm(vec2(a.x*7.-wd*2.2,a.y*34.+2.*fbm(vec2(a.x*4.-wd,a.y*8.))));float veil=smoothstep(.50,.86,n)*smoothstep(.45,.30,a.y)*smoothstep(-.02,.10,a.y);
    c=mix(c,(vec3(1.,.13,.27)*.42+SUN*.40*exp(-od))*(.6+.4*glow()),sat(veil*min(sp,1.5)*.17));
    float gr=0.;for(int i=0;i<3;i++){float f=float(i);vec2 q=vec2(a.x*PA*(16.+9.*f)-wd*(7.+5.*f),a.y*(30.+14.*f)+.7*sin(a.x*9.+f+uT*.6));vec2 id=floor(q),r=fract(q)-.5;r-=(vec2(h21(id+f),h21(id+f+9.))-.5)*.6;gr+=smoothstep(.05,.0,length(r*vec2(.30,1.)))*step(.975-.07*min(sp,1.6),h21(id+f*3.))*(.4+.6*h21(id+f+4.));}
    c+=mix(vec3(1.,.35,.30),SUN,.5)*gr*smoothstep(.55,.12,a.y)*min(sp,2.)*.55;}
  // salt haze above the waterline, light around the ball
  float hzz=exp(-pow((u.y-hor)*26.,2.));c=mix(c,mix(vec3(.95,.17,.34),vec3(1.,.42,.26),exp(-od*1.2))*(.42+.22*glow()),hzz*.34*(1.-step(.8,M.a)*.7)*(1.-pm));
  c+=vec3(1.,.20,.16)*(exp(-max(od-1.,0.)*2.6)*.12+exp(-max(od-1.,0.)*9.)*.13)*glow()*(1.-step(.8,M.a))*(1.-pm);
  // the drop: a ring of light runs outwards from the ball
  float rg=uDt<4.?exp(-pow((od-1.-uDt*2.3)*3.4,2.))*exp(-uDt*1.3):0.;c*=1.+rg*.9;c+=vec3(1.,.16,.22)*rg*.20;
  float fr=smoothstep(1.004,.996,od)*step(.8,M.a)*smoothstep(.02,-.02,(u.x-ORB.x)); // its left half covers 'dune'
  c=1.-exp(-c*1.5);c=mix(c,c*c*(3.-2.*c),.62);float l=lum(c);c=max(mix(vec3(l),c,1.30),0.);return vec4(c,fr);}`,
    print: `
vec3 body(vec3 c,vec2 u,int ch,vec2 p,float front){
  float G=glow();vec2 oc=((unart(ORB)/uRes-uBox.xy)/uBox.zw*2.-1.)*vec2(1.77778,1.);vec2 to=oc-p;float ds=length(to);
  vec2 d=vec2(-to.x*.0062,-.012-.002*to.y)+vec2(-.006,-.005)*uSp.xy;d*=1.+.35*uKick*uPlay+.6*uHit+.9*drop(2.);
  float t=smoothstep(.30,.70,T(u)[ch]),sd=side(u,d,24,ch);
  vec3 si=mix(vec3(.10,.005,.03),vec3(.50,.30,.002),smoothstep(0.,1.,sd))*(.55+.45*G);c=mix(c,si,smoothstep(0.,.04,sd)*(1.-t)*front);
  vec3 n=nm(u);vec3 N=normalize(vec3(n.xy*.82,n.z+.10)),L=normalize(vec3(to,.42)),r=reflect(vec3(-p*.08,-1.),N);
  float df=sat(dot(N,L));vec3 f=YEL*(.50+.24*sat(N.y*.6+.5)+.10*N.z);f=mix(f,f*vec3(.95,.52,.40),smoothstep(.1,-.9,N.y)*.75);
  f+=vec3(1.,.44,.05)*df*df*.42*G*exp(-ds*.35);f+=vec3(1.,.66,.36)*pow(sat(dot(r,L)),22.)*.65*G;f+=vec3(1.,.75,.86)*pow(sat(dot(r,normalize(vec3(-.35,.82,.45)))),46.)*.75;
  f=mix(f,vec3(.92,.10,.30),.42*pow(1.-sat(N.z),2.5));f*=1.-.40*uBuild;return mix(c,f,t*front);}
vec3 print(vec2 g,vec2 uv,vec2 p){
  vec4 s=SC(g);vec3 c=s.rgb;vec2 u=uv;float hz=.0007*(1.+2.*uBass*uPlay);u.x+=sin(uv.y*46.+uT*2.6)*hz;
  // 'dune' stands behind the ball, 'drifter' in front of it and drops its shadow on the lacquer
  c=body(c,u,0,p,1.-s.a);
  vec2 so=vec2(.012,.016);float sh=0.;for(int i=0;i<5;i++)sh+=smoothstep(.2,.8,textureLod(uTy,u+so*(.6+.2*float(i)),3.).b);float on=smoothstep(1.01,.98,orbD(art(gl_FragCoord.xy)));c*=1.-.55*(sh/5.)*on;
  c=body(c,u,2,p,1.);
  c+=GL(g,.10,.22)*vec3(1.,.72,.72);float v=length((g-.5)*vec2(.9,.85));c*=1.-.45*smoothstep(.32,.80,v);c*=1.-.62*smoothstep(.0,.45,textureLod(uTy,uv,3.).g);${SMALLPRINT}return c;}`,
  },

  // 10 ------------------------------------------------------------------------------------------
  // One very sharp photo (generated, no real people) + a map of its surface, so a moving lamp can travel over the glitter.
  'neon-lovers': {
    real: true, drop: 7.14, aspect: 1.7917, grain: 0.02, sharp: 0.9, glow: 0.7,
    plates: [{ src: 'neon2' }, { src: 'map-neon', data: true }],
    type(d) { H(d, 'r', 'neon', 40, 540); H(d, 'r', 'lovers', 40, 758); frame(d, '10', 'lights off', 'paint me'); },
    common: `
const vec2 KISS=vec2(.672,.735);
float lamp(){return .5+.5*sin(uT*.55+uBeat*.8);}`,
    scene: `
// the two lean into each other: slow sway from the hips, breath, a small step on the kick
vec2 sway(vec2 u){vec2 q=(u-vec2(.76,-.12))*vec2(PA,1.);float T=uT+uBeat*1.1,a=(.010*sin(T*.9)+.004*sin(T*1.7+1.))*(1.+.9*uPlay)-.010*uSp.x;q*=rot(a*smoothstep(0.,1.1,q.y));q.x+=.0035*sin(T*.9-.6)*sin(q.y*3.1);
  q/=1.030+.006*sin(uT*1.1)+.012*uKick*uPlay+.02*uHit+.05*drop(1.4);return q/vec2(PA,1.)+vec2(.76,-.12);}
vec4 scene(vec2 a,vec2 uv,vec2 p){
  vec2 u=sway(a+vec2(0.,(uS-.5)*.02)),ar=vec2(PA,1.);bool in_=u.x>0.&&u.x<1.&&u.y>0.&&u.y<1.;vec2 e=vec2(1./2752.,1./1536.);
  vec3 ph=texture(uP0,clamp(u,e,1.-e)).rgb;vec4 mp=texture(uP1,clamp(u,e,1.-e));float M=smoothstep(.35,.75,mp.b)*(in_?1.:u.y<0.||u.x>1.?1.:0.);
  vec3 N=vec3(mp.xy*2.-1.,0.);N.z=sqrt(max(.02,1.-dot(N.xy,N.xy)));
  // haze in the dark room, lit from both sides
  float n=fbm(a*ar*2.2+vec2(uT*.05,-uT*.035)),n2=fbm(a*ar*4.4-vec2(uT*.06,uT*.05)+n*1.4);float hz=smoothstep(.25,.85,n*.6+n2*.5);
  float pk=.16+.10*sin(uT*.6)*(1.-uPlay)+(.55*uKick+.22*uBass)*uPlay+.35*uHit,ck=.15+.10*sin(uT*.5+2.)*(1.-uPlay)+(.38*uMid+.45*uHat)*uPlay+.35*uHit;float dk=1.-.88*uBuild,D=drop(.8);
  vec2 k=(a-KISS)*ar;float bk=0.;
  vec3 c=vec3(.0012,.0006,.0018);c+=HOT*hz*exp(-length((a-vec2(.40,.52))*ar*vec2(1.,1.2))*2.6)*(pk+D)*.40*dk;c+=vec3(.0,.30,1.)*hz*exp(-length((a-vec2(1.02,.62))*ar)*2.4)*(ck+D)*.55*dk;
  // beams: they start behind the couple and cut through the haze
  for(int i=0;i<6;i++){float f=float(i),w=(f-2.5)*.30+.16*sin(uT*.33+f*1.9)+.10*sin(uBeat*1.6+f)*uPlay;vec2 d=vec2(sin(w+PI*.5*.0),cos(w));vec2 q=k-vec2(.02,-.10);float al=dot(q,d),ac=abs(q.x*d.y-q.y*d.x);
    float bm=exp(-ac*ac/(.00006+.0009*al*al))*smoothstep(0.,.12,al)*exp(-al*1.6);c+=mix(HOT,vec3(.02,.42,1.),step(2.5,f))*bm*(.05+.60*uKick*uPlay+.30*uHit+1.3*D)*(.35+.9*hz)*dk;}
  // --- skin. The photo is the glitter; light decides which flakes we see
  vec3 fl=textureLod(uP0,clamp(u,e,1.-e),3.6).rgb;float L0=max(ph.r,max(ph.g,ph.b)),Lb=max(fl.r,max(fl.g,fl.b));float det=max(L0-Lb,0.);
  float him=smoothstep(.68,.82,mp.a);
  vec3 P3=vec3((u-.5)*ar,0.);
  // lamps: pink from the left, cyan from the right, one small hard lamp that follows the pointer (or wanders)
  vec2 cur=(sway(art(uL.xy*uRes))-.5)*ar,wn=(vec2(.70+.17*sin(uT*.37),.52+.30*sin(uT*.29+1.))-.5)*ar;vec3 Lp=vec3(mix(wn,cur,uHov),.20);vec3 dv=Lp-P3;float dd=dot(dv,dv);vec3 l0=dv/sqrt(dd);float at=.050/(.030+dd);
  float a1=sat(dot(N,normalize(vec3(-.86,.22,.42)))),a2=sat(dot(N,normalize(vec3(.86,.30,.40)))),a3=sat(dot(N,l0));vec3 H3=normalize(l0+vec3(0.,0.,1.));float sp3=pow(sat(dot(N,H3)),26.);
  float amb=.34+.10*uPlay*uBass;float key=.62+.40*sin(uT*.4)*.3;
  vec3 lt=vec3(amb*dk+.05);lt+=vec3(1.,.55,.80)*a1*(.55+1.9*pk)*dk;lt+=vec3(.50,.85,1.)*a2*(.50+1.9*ck)*dk;lt+=vec3(1.,.93,.97)*at*a3*(.62+.9*uHit+.4*uHat*uPlay);lt+=vec3(3.2)*exp(-uDt*7.)*step(uDt,900.);lt+=vec3(2.2)*uHit*uHit*exp(-dot(k,k)*2.);
  vec3 s=ph*lt*key*1.5;s=max(mix(vec3(lum(s)),s,1.18),0.);
  // each flake is a tiny mirror with its own tilt
  vec2 id=floor(u*vec2(2752.,1536.)/3.);float q1=h21(id),q2=h21(id+31.7);vec3 fn=normalize(N+vec3(q1-.5,q2-.5,0.)*1.15);float ph_=uT*(.7+1.6*q2)+q1*44.;
  float g3=pow(sat(dot(fn,H3)),90.)*at*2.6,g1=pow(sat(dot(fn,normalize(vec3(-.55+.35*sin(ph_*.5),.25,.8)))),70.)*(.35+1.8*pk+2.2*uHat*uPlay)*dk,g2=pow(sat(dot(fn,normalize(vec3(.55+.35*cos(ph_*.45),.30,.8)))),70.)*(.35+1.8*ck+2.2*uHat*uPlay)*dk;
  float fk=smoothstep(.02,.20,det)*step(.004,Lb);vec3 own=ph/max(L0,.02);s+=mix(own,vec3(1.),.45)*fk*(g1+g2+g3)*1.7;
  float st=step(.9972,q1)*fk*pow(.5+.5*sin(ph_*2.2),10.);s+=mix(own,vec3(1.),.75)*st*(2.5+4.*uHat*uPlay)*dk;
  s+=fl*sp3*at*1.1;
  // the drop: they rub off on each other. Pink creeps over him, cyan over her, starting where they touch
  float sw=uDt>900.?0.:smoothstep(0.,.25,uDt*.42-length(k*vec2(1.,.8))+.22*(fbm(u*ar*7.)-.5))*smoothstep(13.,9.,uDt);
  if(sw>.001){float L=max(s.r,max(s.g,s.b)),wh=min(s.r,min(s.g,s.b))/max(L,.001);vec3 to=mix(vec3(.02,.42,1.),vec3(1.,.022,.26),him);float ski=smoothstep(.004,.02,Lb)*M;s=mix(s,mix(to,vec3(1.),wh*wh)*L*1.15,sw*ski);}
  float ed=uDt>900.?0.:exp(-pow((uDt*.42-length(k*vec2(1.,.8))+.22*(fbm(u*ar*7.)-.5)-.06)*16.,2.))*smoothstep(3.6,2.6,uDt);s+=vec3(1.,.8,.95)*ed*(det*5.+.10)*M*smoothstep(.004,.03,Lb);
  // light between their foreheads
  float r=length(k);vec3 kc=mix(HOT,vec3(.15,.55,1.),smoothstep(-.03,.03,k.x));float kp=(.20+.12*sin(uT*.9)+(.9*uKick+.3*uBass)*uPlay+.8*uHit+2.*D)*dk;
  c=mix(c,s,M);c+=kc*(exp(-r*9.)*.10+exp(-r*26.)*.22)*kp*(M>.5?1.:1.5);
  // loose glitter in the air, out of focus near the lens
  for(int i=0;i<46;i++){float f=float(i),r1=h11(f*3.1+.6),r2=h11(f*7.7+2.),r3=h11(f*5.3+9.);float t=fract(uT*(.018+.03*r1)+uBeat*.012+r2);
    vec2 o_=vec2(1.05-t*(.55+.6*r1)+.03*sin(uT*.5+f),r3*1.1-.05-.10*t+.02*sin(uT*.7+f*2.));if(uDt<900.){float t2=1.-exp(-uDt*1.7);o_=mix(o_,KISS+vec2(cos(f*2.4),sin(f*2.4))/ar*(.15+.75*r1)*t2-vec2(0.,.03*uDt*uDt*r2),smoothstep(5.,3.,uDt)*step(.25,r3));}
    o_+=uSp.xy*.02*r1;float z=mix(.0011,.011,r1*r1*r1*r1);vec2 q=(a-o_)*ar;float g=length(q);if(g>z*4.)continue;float tk=pow(.5+.5*sin(uT*(2.5+4.*r2)+f*5.),4.);float far=smoothstep(.004,.009,z);
    vec3 h=r2>.5?HOT:vec3(.05,.55,1.);float disc=smoothstep(z,z*mix(.35,.88,far),g)*(1.+far*.5*smoothstep(z*.55,z*.95,g));c+=mix(h,vec3(1.),(1.-far)*tk*.7)*disc*mix(.5+3.2*tk,.10+.22*tk,far)*sin(3.1416*t)*(.6+.7*uPlay+2.*D)*dk;}
  float v=0.;return vec4(c,v);}`,
    print: `
vec3 print(vec2 g,vec2 uv,vec2 p){
  vec4 s=SC(g);vec3 c=s.rgb;float b=uKick*uPlay,dk=1.-.80*uBuild,D=drop(1.);
  // headline: cast from clear neon-yellow acrylic and lit from inside; the couple stands behind it and throws pink and cyan on its edges
  vec2 u=uv;float fl=1.-.55*step(.93,h11(floor(uT*17.)))*step(.82,uBuild+.0)-.6*uBuild;fl=max(fl,.12);float on=(.86+.10*sin(uT*1.3)*(1.-uPlay)+.28*b+.12*uBass*uPlay+.3*uHit+.7*D)*fl;
  float g1=TG(u,.012,3.),g2=TG(u,.045,4.6),g3=TG(u,.13,5.6);vec2 d=vec2(-.0065,-.0095)+vec2(-.007,-.005)*uSp.xy;d*=1.+.4*b+.6*uHit+D;
  c+=YEL*vec3(1.,.74,1.)*(g1*.10+g2*.11+g3*.055)*on;
  float t=smoothstep(.30,.70,T(u).r),sd=side(u,d,24,0);vec3 si=mix(vec3(.10,.09,.0),vec3(.62,.60,.0),smoothstep(0.,1.,sd))*on+HOT*.20*(1.-sd);c=mix(c,si,smoothstep(0.,.04,sd)*(1.-t));
  vec3 n=nm(u);vec3 N=normalize(vec3(n.xy*.85,n.z+.08)),r=reflect(vec3(-p*.10,-1.),N);
  vec3 f=YEL*(.60+.42*N.z*N.z)*on;f+=HOT*pow(sat(dot(N,normalize(vec3(.75,-.45,.25)))),3.)*.75*(.5+pow(sat(uBass*uPlay+.4),1.));f+=vec3(.0,.5,1.)*pow(sat(dot(N,normalize(vec3(.85,.45,.2)))),4.)*.55;
  f+=vec3(1.)*(pow(sat(dot(r,normalize(vec3(-.40,.78,.48)))),60.)*1.1+smoothstep(.955,.975,dot(r,normalize(vec3(.30,.70,.64))))*.16)*(.4+.6*fl);
  // pointer lamp also runs over the letters
  vec2 lp=(((uL.xy-uBox.xy)/uBox.zw)*2.-1.)*vec2(1.77778,1.);vec3 l3=normalize(vec3(lp-p,.35));f+=vec3(1.,1.,.85)*pow(sat(dot(r,l3)),34.)*.9*uHov;
  c=mix(c,f,t);
  c+=GL(g,.16,.26)*(1.+.5*b);float v=length((g-.5)*vec2(.9,.85));c*=1.-.40*smoothstep(.35,.80,v);${SMALLPRINT}return c;}`,
  },
};
