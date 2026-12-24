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
// >> shared by the lettering of several posters
// a cast letter: side walls (sa far back, sb right behind the face), lit face, two studio lights. t = face, sd = side(), L = main light, gl = gloss
vec3 solid(vec3 c,float t,float sd,vec3 n,vec2 p,vec3 face,vec3 sa,vec3 sb,vec3 L,vec3 rim,float gl){
  c=mix(c,mix(sa,sb,smoothstep(0.,1.,sd)),smoothstep(0.,.04,sd)*(1.-t));vec3 N=normalize(vec3(n.xy*.82,n.z+.10)),r=reflect(vec3(-p*.09,-1.),N);
  float df=sat(dot(N,L)*.6+.42);vec3 f=face*mix(.42,1.08,df);f=mix(f,rim,.40*pow(1.-sat(N.z),2.5)+.12*sat(-N.y)*sat(1.2-N.z*1.2));
  f+=vec3(1.,.98,.96)*(pow(sat(dot(r,L)),46.)*.95+pow(sat(dot(r,normalize(vec3(-L.x*.7,.78,.5)))),70.)*.55)*gl;return mix(c,f,t);}
// <<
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

  // 02 ------------------------------------------------------------------------------------------
  // A real 3D body: soft pink silicone that lets the light through, two chrome rings and drops, a pleated paper fan behind. It wobbles after the pointer like rubber.
  'dildo-of-consequences': {
    real: true, drop: 2.76, aspect: 1.7778, grain: 0.018, sharp: 0.6, glow: 0.7,
    plates: [{ src: 'env-studio', wrap: true }],
    type(d) {
      const o = { track: -0.055 };
      H(d, 'r', 'dildo of', 40, 318, 262, o); H(d, 'r', 'conse', 40, 538, 262, o); H(d, 'r', 'quences', 40, 758, 262, o);
      // Y2K dialog with the quote: g = window paper, b = window ink, r inside the window = title bar
      const w = d.sm ? 600 : 500, h = 262, x = 1600 - w - (d.sm ? 44 : 70), bh = d.sm ? 54 : 42, y = d.sm ? 330 : 455, s = d.sm ? 46 : 36;
      d.raw((q) => { q.globalCompositeOperation = 'source-over'; q.fillStyle = '#000'; q.fillRect(x, y, w, h); });
      d.rect('g', x, y, w, h); d.rect('b', x, y, w, bh); d.rect('r', x + 4, y + 4, w - 8, bh - 8); d.frame('b', x, y, w, h, 4);
      const ty = y + (d.sm ? 118 : 96);
      ['The dildo of', 'consequences rarely', 'arrives lubricated.'].forEach((l, i) => d.t('b', l, x + 28, ty + i * s * 1.06, s, F, { track: -0.03 }));
      if (!d.sm) { d.frame('b', x + 28, y + h - 58, 110, 38, 3); d.t('b', 'OK', x + 83, y + h - 31, 22, F, { align: 'center' }); d.frame('b', x + 152, y + h - 58, 150, 38, 3); d.t('b', 'OK, but pink', x + 227, y + h - 32, 20, F, { align: 'center' }); }
      const m = d.sm ? 44 : 40, fs = d.sm ? 40 : 23;
      d.t('b', 'sin alma', 1600 - m, m, fs, F, { align: 'right', base: 'top' });
      if (!d.sm) { d.t('b', 'the album', 800, m, fs, F, { align: 'center', base: 'top' }); d.t('b', '02/11', m, 900 - m + 6, fs, F, { base: 'bottom' }); }
    },
    common: `
const vec3 LIME=vec3(.57,1.,.0);const vec2 C=vec2(.80,-.05);
vec3 envi(vec3 r,float l){vec2 q=vec2(atan(r.x,-r.z)/6.28318+.5,asin(clamp(r.y,-1.,1.))/PI+.5);vec3 e=textureLod(uP0,q,l).rgb;return e*(1.+2.2*smoothstep(.55,1.,lum(e)));}
// how far the body leans at height y (-1 foot .. 1 tip), like a rubber rod
float leans(float y){float k=.075*sin(uT*1.3)+.12*uBass*uPlay*sin(uBeat*3.14)+.30*uHit*sin(uT*22.)+drop(1.1)*.42*sin(uDt*13.)-.30*uSp.x-.05*uSp.z+uV*.2;float h=max(0.,y+1.1);return -.07-k*h*.62;}
float stretch(){return 1.+.022*sin(uT*2.6)+.075*uKick*uPlay+.10*uHit-.13*uBuild+.20*drop(1.6)*cos(uDt*11.);}
vec2 onAxis(float y){return C+rot(-leans(y))*vec2(0.,y*stretch());}
// pleated paper: every ray is a fold with a lit and a shaded side
vec3 fan(vec2 p){vec2 q=p-C-vec2(0.,-.02);float r=length(q),a=atan(q.y,q.x)+.02*uSp.x;float w=a*22./6.28318*1.+(uT*.035+uBeat*.055)+r*(.10*sin(uT*.2)+(uS-.5)*.6)+drop(.9)*1.6;
  float k=fract(w),id=floor(w);bool up=k<.5;float f=up?k*2.:k*2.-1.;float e=min(.5,3.5*4./max(r,.01)/PH());
  float dir=(id+(up?.25:.75))/22.*6.28318;vec2 nn=vec2(-sin(dir),cos(dir))*(up?-1.:1.);float lit=.5+.5*dot(normalize(vec3(nn*.75,.66)),normalize(vec3(-.55,.62,.56)));
  vec3 A=up?vec3(1.,.56,.79):vec3(1.,.30,.62);vec3 c=pow(A,vec3(1.25-.35*lit))*mix(.74,1.10,lit);
  c*=1.-.20*smoothstep(.16+e,.0,min(f,1.-f)*1.)*(up?.5:1.);c+=vec3(1.,.85,.93)*smoothstep(.05+e,.0,up?1.-f:f)*.16*lit;
  float fib=ns(q*rot(dir)*vec2(300.,34.))*.5+ns(p*420.)*.5;c*=.965+.07*fib;
  c*=mix(1.10,.86,smoothstep(.15,2.2,r));c*=mix(.62,1.,smoothstep(.0,.22,r));return c;}`,
    scene: `
vec4 scene(vec2 a,vec2 uv,vec2 p){
  vec2 q=p+vec2(.012,.010)*uSp.xy;vec3 c=fan(q);
  // the body throws a soft shadow down and to the right onto the paper
  float sh=1.;for(int i=0;i<9;i++){float y=mix(-1.05,.98,float(i)/8.),R=mix(.40,.20,float(i)/8.);float d=length(p-onAxis(y)-vec2(.16,-.15))-R*.72;sh=min(sh,smoothstep(-.10,.34,d));}
  c*=mix(vec3(.62,.20,.36),vec3(1.),sh);
  // spotlight breathing with the bass, a flash ring at the drop
  float r=length(p-C);c*=.90+.12*sin(uT*.8)*(1.-uPlay)+(.10*uBass+.26*uKick*exp(-r*.8))*uPlay+.25*uHit;c*=1.-.35*uBuild;
  float rg=uDt<3.?exp(-pow((r-.3-uDt*2.2)*4.,2.))*exp(-uDt*1.2):0.;c*=1.+1.1*rg;
  return vec4(c*1.02,0.);}`,
    mesh: {
      src: 'toy',
      vert: `
layout(location=0) in vec3 aP;layout(location=1) in vec3 aN;layout(location=2) in float aO;out vec3 vN,vP,vQ;out float vO;
void main(){float id=floor(aO*255.+.5);vec3 p=aP*1.2,n=normalize(aN);vQ=p;float st=stretch(),D=drop(.9);
  if(id>120.&&id<150.){bool a=id<135.;float y0=a?-.02:.42,t=uT*(a?1.:1.2);float jump=(uDt<900.?exp(-uDt*1.2)*abs(sin(uDt*4.2+(a?0.:.6))):0.)*(a?.75:.55)+(a?.05:.09)*uKick*uPlay+.10*uHit;
    float ax=(a?.23:-.20)+.16*sin(t)+.10*uSp.y+D*sin(uDt*9.),az=(a?-.10:.16)+.10*cos(t*.8)+.20*uSp.x;
    p.yz=rot(-ax)*p.yz;n.yz=rot(-ax)*n.yz;p.xy=rot(-az)*p.xy;n.xy=rot(-az)*n.xy;p.y+=y0+jump;}
  else if(id>150.){float i=floor((id-160.)/10.+.5),w=uT*(.4+.07*i)+i*1.7+uBeat*.35,s=.060+.030*sin(i*5.);float out_=1.+.9*D+.12*uKick*uPlay;
    p*=s*(1.+vec3(-.10,.20,-.10)*sin(uT*3.+i*2.));p+=vec3(cos(w)*(.74+.07*i),(-.72+i*.36+.09*sin(w*2.))*(1.+.2*D),sin(w)*.70)*vec3(out_,1.,out_);}
  else{p.y=(p.y+1.1)*st-1.1;p.xz/=sqrt(st);n=normalize(n*vec3(sqrt(st),1./st,sqrt(st)));float rip=.012*sin(p.y*16.-uT*9.)*uBass*uPlay+.03*D*sin(p.y*9.-uDt*16.);p.xz*=1.+rip*2.;}
  float A=-leans(id>150.?-1.:p.y);mat2 R=rot(A);p.xy=R*p.xy;n.xy=R*n.xy;
  float z=4.6/(4.6-p.z);vec2 s=C+p.xy*z*1.02;vec2 nd=(uBox.xy+(s/vec2(1.77778,1.)*.5+.5)*uBox.zw)*2.-1.;
  gl_Position=vec4(nd,-p.z*.4,1.);vN=n;vP=vec3(s,p.z);vO=id;}`,
      frag: `in vec3 vN,vP,vQ;in float vO;
void main(){vec3 n=normalize(vN);if(!gl_FrontFacing)n=-n;vec3 V=normalize(vec3(-vP.xy*.20,1.));vec3 r=reflect(-V,n);float nv=sat(dot(n,V)),f=pow(1.-nv,5.);
  float fw=length(fwidth(r));float l=clamp(log2(fw*1536./6.28318+1.)-.4,0.,8.);vec3 e=envi(r,l),c;float G=1.+.25*uKick*uPlay+.35*uHit+.5*drop(1.5)-.3*uBuild;
  if(vO>120.){ // chrome: rings and drops see the studio and the pink body
    float body=0.;if(vO<150.){vec3 in_=normalize(vec3(-vQ.xz,0.));body=0.;}
    e=mix(e,pow(e,vec3(1.35))*1.25,.7);c=e*vec3(1.,.93,.96);float tc=sat(dot(r,normalize(vec3(C-vP.xy,-vP.z)))*1.6-.6);if(vO<150.)c=mix(c,vec3(.85,.02,.22)*(.35+.65*sat(n.y*.5+.5)),tc*.62);c=mix(c,vec3(1.,.97,.98),f*.5);}
  else{float y=vQ.y,ao=smoothstep(.0,1.,vO/100.);
    vec3 L=normalize(vec3(-.55,.62,.56));float wrap_=sat(dot(n,L)*.55+.50);
    // light that enters the silicone: deep magenta in the core, bright where the body is thin or the paper glows through
    vec3 deep=vec3(.17,.0,.030),lit=vec3(.90,.010,.215);c=mix(deep,lit,smoothstep(.12,1.02,wrap_))*mix(.45,1.,ao);c*=mix(1.,.55,smoothstep(-.3,-1.1,vP.y));
    vec2 rf=vP.xy-n.xy*(.34*nv+.10);vec3 back=fan(rf);float thin=pow(1.-nv,1.7);c+=back*vec3(1.,.07,.33)*(.05+.50*thin);
    float bl=sat(dot(-n,L)*.5+.5);c+=vec3(1.,.06,.34)*bl*thin*.30;
    // tiny bubbles caught inside
    vec3 g3=vec3(rf.x*13.,vQ.y*13.,1.);vec2 bi=floor(g3.xy),bf=fract(g3.xy)-.5-(vec2(h21(bi),h21(bi+7.))-.5)*.6;float bs=.05+.10*h21(bi+3.),bd=length(bf);float bb=step(.72,h21(bi+11.))*smoothstep(.25,.7,nv);
    c+=vec3(1.,.55,.78)*bb*(smoothstep(bs,bs*.6,bd)*smoothstep(bs*.3,bs*.9,bd)*.22+smoothstep(bs*.45,.0,length(bf-vec2(-bs*.4,bs*.4)))*.5);
    // shade under the rings
    c*=1.-.42*exp(-pow((y+.10)*8.,2.))-.36*exp(-pow((y-.35)*10.,2.));
    // clear coat with two layers: wet skin, faint fine structure below
    float F=.045+.95*f;c=c*(1.-F)+e*F*1.35;vec3 n2=normalize(n+.03*vec3(ns(vQ.xy*60.)-.5,ns(vQ.yz*60.)-.5,0.)),r2=reflect(-V,n2);c+=envi(r2,5.2)*.045;
    c+=vec3(1.,.96,.98)*smoothstep(.62,.86,lum(textureLod(uP0,vec2(atan(r.x,-r.z)/6.28318+.5,asin(clamp(r.y,-1.,1.))/PI+.5),l).rgb))*.34*ao;}
  c*=G;o=vec4(sqrt(min(c,4.)*.25),1.);}`,
    },
    print: `
vec3 print(vec2 g,vec2 uv,vec2 p){
  vec4 s=SC(g),m=ME(g);vec3 c=s.rgb;float b=uKick*uPlay;
  // headline: thick black vinyl that squashes like rubber
  vec2 u=uv;u.x+=sin(uv.y*9.+uT*2.)*(.0012+.0045*uBass*uPlay+.012*uHit+.012*drop(1.6));
  vec2 d=vec2(-.0050,-.0085)+vec2(-.006,-.004)*uSp.xy;d*=1.+.4*b+.6*uHit+drop(2.);float win=1.-smoothstep(.2,.6,T(u).g);
  float so=TL(u-d*1.7+vec2(-.004,.010),4.4);c*=1.-.40*so;
  float t=smoothstep(.30,.70,T(u).r)*win,sd=side(u,d,22,0)*win;vec3 N=nm(u);vec3 L=normalize(vec3(-.45,.62,.60));
  c=solid(c,t,sd,N,p,vec3(.0105,.008,.0095),vec3(.10,.0,.03),vec3(.62,.004,.17),L,vec3(.55,.05,.22),.55);
  {vec3 n=normalize(vec3(N.xy*.8,N.z+.12));c+=envi(reflect(vec3(-p*.12,-1.),n),2.5)*(.018+.32*pow(1.-n.z,2.))*t;}
  // the toy stands in front
  c=mix(c,m.rgb/max(m.a,.01),m.a);
  // the dialog cascades like a crashed desktop
  float n=6.*max(uPlay*.75,max(uHit,sat(uDt<900.?1.4-uDt*.12:0.)));
  for(int i=6;i>=0;i--){float f=float(i);float on=i==0?1.:sat(n-f+1.);if(on<.01)continue;
    vec2 v=uv-vec2(-.021,.034)*f*(1.+.15*sin(uT*1.5+f)+.8*drop(1.5)*sin(uDt*8.-f));if(i>0)v.y+=.007*uBass*uPlay*sin(uBeat*2.+f);v+=vec2(.004,.004)*uSp.xy*(1.+f*.35);
    float sh=TL(v+vec2(-.007,.014),4.)*0.;{vec2 w=v+vec2(-.008,.016);float gs=0.;for(int j=0;j<4;j++)gs+=textureLod(uTy,w+vec2(float(j%2)-.5,float(j/2)-.5)*.010,4.).g*.25;sh=gs*step(0.,w.x)*step(w.x,1.)*step(0.,w.y)*step(w.y,1.);}c*=1.-.40*sh*on*(i==0?1.:.55);
    vec3 k=T(v);float gg=smoothstep(.3,.7,k.g)*on;vec3 pa=i==0?vec3(.93,.90,.925):mix(vec3(.93,.90,.925),vec3(1.,.40,.70),.14*f);pa*=.90+.12*v.y+.05*smoothstep(.55,.35,v.x*.6+v.y*.4);c=mix(c,pa,gg);
    float ink=smoothstep(.3,.7,k.b)*on*(i==0?1.:gg),bar=smoothstep(.3,.7,k.r)*ink*gg;c=mix(c,i%2==0?vec3(.011):PINK,ink);c=mix(c,(i%2==0?LIME:PINK)*(.82+.30*smoothstep(.41,.51,v.y)),bar);}
  c+=GL(g,.05,.08);
  // desktop debris: checker blocks
  vec2 q=floor(vec2(uv.x*64.,uv.y*36.));float ck=step(.988-.02*uHat*uPlay-.03*drop(2.),h21(floor(q/3.)+floor(uT*1.4)))*mod(q.x+q.y,2.)*step(.1,uv.y)*step(uv.y,.9)*step(0.,uv.x)*step(uv.x,1.)*(1.-T(uv).g)*(1.-m.a);c=mix(c,vec3(.010),ck);
  float v=length((g-.5)*vec2(.9,.85));c*=1.-.26*smoothstep(.40,.85,v);return c;}`,
  },

  // 03 ------------------------------------------------------------------------------------------
  // Phil's evening at Mariannenplatz, taken again from the original file. The sky is poured lacquer, beach balls (exact spheres) are batted up by the beat; the pointer hits them away.
  'drifting-away': {
    real: true, drop: 16.24, aspect: 1.7778, grain: 0.02, sharp: 0.8, glow: 0.8, trail: true,
    plates: [{ src: 'platz2' }, { src: 'map-platz', data: true }, { src: 'env-park', wrap: true }],
    type(d) { H(d, 'r', 'drifting', 1560, 318, 262, { align: 'right' }); [...'away'].reduce((x, c, i) => { H(d, 'b', c, x, 540); return x + [142, 214, 142, 140][i]; }, 730); frame(d, '03', 'weightless', 'no signal up here'); },
    reliefOf: [0, 2],
    common: `
float EX(){return uBox.x/uBox.z;}
vec3 envi(vec3 r,float l){vec2 q=vec2(atan(r.x,-r.z)/6.28318+.5,asin(clamp(r.y,-1.,1.))/PI+.5);vec3 e=textureLod(uP2,q,l).rgb;return e*(1.+2.4*smoothstep(.45,1.,lum(e)));}
float up(){return drop(.42)*smoothstep(0.,.9,uDt);} // after the drop everything floats
// xy = centre on the sheet, z = radius, w = distance (0 near .. 1 far)
vec4 ball(int i){float f=float(i),t=uT*.5+uBeat*.5,h=abs(sin(t*1.5708+f*1.3));h=h*(.045+.075*uPlay)+.10*uHit;float U=up();vec2 k=uSp.xy*vec2(.05,.035)+uSp.zw*.012;
  if(i==0)return vec4(vec2(1.27+.04*sin(uT*.5),-.80+h+U*1.05)-k,.44,0.);
  if(i==1)return vec4(vec2(.21+.05*sin(uT*.4+1.),-.74+h*1.3+U*1.3)-k*.7,.215,.35);
  if(i==2)return vec4(vec2(-.24+.05*sin(uT*.3+2.),.86-h*.9+U*.3)-k*.5,.130,.6);
  return vec4(vec2(.63+.04*sin(uT*.35+4.),-.71+h*1.2+U*1.1)-k*.4,.115,.8);}`,
    scene: `
const vec3 LD=vec3(-.50,.66,.56);
const vec3 DEEP=vec3(.0012,.013,.0060),SEA=vec3(.018,.150,.012);
// distance field of the lacquer rings, then their height: every ring is a thick, rounded bead
float field(vec2 p,vec2 c){vec2 g=p+vec2(.13*sin(p.y*2.3+uT*.5)+.05*sin(p.y*5.1-uT*.7),.13*sin(p.x*2.1-uT*.4)+.05*sin(p.x*4.3+uT*.6));
  float D=length(g-c),k=.9,q;q=length(g-vec2(1.75,1.15))*1.15;float h=max(k-abs(D-q),0.)/k;D=min(D,q)-h*h*k*.25;k=.7;q=length(g-vec2(-.95,.62))*1.1;h=max(k-abs(D-q),0.)/k;D=min(D,q)-h*h*k*.25;q=length(g-vec2(-.1,-1.7))*1.3;h=max(k-abs(D-q),0.)/k;D=min(D,q)-h*h*k*.25;
  return D*4.6-uT*.45-uBeat*.6+.30*sin(atan(g.y-c.y,g.x-c.x)*3.+uT*.3)*(1.+uBass*uPlay)-2.2*up();}
vec4 lacquer(vec2 p,vec2 c){
  vec2 gp=gl_FragCoord.xy/uRes;vec2 te=vec2(3./640.,3./360.);vec2 tg=vec2(texture(uTr,gp+vec2(te.x,0.)).r-texture(uTr,gp-vec2(te.x,0.)).r,texture(uTr,gp+vec2(0.,te.y)).r-texture(uTr,gp-vec2(0.,te.y)).r);
  float e=.004,v=field(p,c),vx=field(p+vec2(e,0.),c),vy=field(p+vec2(0.,e),c);vec2 G=vec2(vx-v,vy-v)/e;float gl=max(length(G),1e-3);
  float k=fract(v),o=mod(floor(v),2.);float x=k*2.-1.;float s=sign(x)*pow(abs(x),2.6);float hi=1.-o; // light bands are raised, dark ones lie deeper
  vec3 n=normalize(vec3(-G/gl*s*mix(.75,1.05,hi)-tg*1.1,mix(.95,.72,hi)));
  float w=gl*2./PH()*1.6;float ed=smoothstep(0.,w,min(k,1.-k));vec3 A=mix(DEEP,SEA,hi);
  vec3 L=normalize(LD);float df=sat(dot(n,L)*.55+.45);vec3 c_=A*mix(.35,1.55,df);
  vec3 r=reflect(vec3(-p*.10,-1.),n);r=normalize(r);float F=.04+.80*pow(1.-sat(n.z),3.);vec3 ev=envi(r,3.2);c_+=ev*F*mix(.55,.85,hi)*vec3(.75,1.,.65);c_+=vec3(1.,.96,.75)*pow(sat(dot(r,L)),90.)*1.1+vec3(.7,1.,.5)*pow(sat(dot(r,L)),14.)*.045;
  // the raised band throws a shadow into the deep one
  float sd=hi>.5?0.:(dot(G,L.xy)>0.?1.-k:k);c_*=1.-(1.-hi)*.62*exp(-sd*5.);c_*=mix(.35,1.,ed);
  c_*=1.+(.30*uKick*exp(-fract(v*.16-uBeat)*2.)+.10*uBass)*uPlay+.8*drop(1.4)+.3*uHit-.35*uBuild;return vec4(c_,hi);}
// PVC ball: six panels, welded seams with small puckers, valve, clear coat
void pvc(inout vec3 c,inout float m,vec2 p,int i,vec3 fog){
  vec4 B=ball(i);vec2 q=(p-B.xy)/B.z;float l=length(q),px=2./(PH()*B.z);if(l>1.+px*2.)return;float f=float(i);float z=sqrt(max(0.,1.-l*l));vec3 n=normalize(vec3(q,z+1e-3)),P=vec3(q,z);
  vec3 a=P;a.xy=rot(.55+f*1.1+uT*.22+uBeat*.10+uSp.x*.5+up()*2.)*a.xy;a.yz=rot(.75+f*.6+uT*.31+uSp.y*.3)*a.yz;a.xz=rot(uT*.2+f)*a.xz;
  float an=atan(a.z,a.x),r=length(a.xz),v=an/6.28318*6.+.5,k=fract(v),id=mod(floor(v),6.),sm=min(k,1.-k)*r*1.047; // sm = distance to the seam
  vec3 W=vec3(.93,.91,.90),A=id<1.?PINK:id<2.?vec3(1.,.66,.0):id<3.?W:id<4.?vec3(1.,.105,.004):id<5.?vec3(.0,.33,.86):W;
  float e=px*1.5,cap=smoothstep(-e,e,r-.24);vec3 b=mix(a.y>0.?W:PINK,A,cap);
  // seams: flat welded strip, puckers radiate from it
  float sd=min(mix(1.,sm,step(.24,r)),abs(r-.24)),st=smoothstep(.026,.016,sd);float pk=sin(a.y*46.+f*7.+id*2.)*exp(-sm*13.)*smoothstep(.98,.6,abs(a.y))*step(.26,r);
  vec3 tn=normalize(vec3(-a.z,0.,a.x));vec3 dn=tn*sign(k-.5)*(exp(-pow((sd-.024)/.012,2.))*.35)+vec3(0.,1.,0.)*pk*.085; // back into view space
  dn.xz=dn.xz*rot(uT*.2+f);dn.yz=dn.yz*rot(.75+f*.6+uT*.31+uSp.y*.3);dn.xy=dn.xy*rot(.55+f*1.1+uT*.22+uBeat*.10+uSp.x*.5+up()*2.);n=normalize(n+dn);
  {float va=length(vec2((k-.5)*r*1.047,a.y-.62));if(id==1.||id==4.){b=mix(b,W,smoothstep(.060,.055,va));b*=1.-.45*smoothstep(.012,.0,abs(va-.036));}}
  vec3 L=normalize(LD);float df=dot(n,L),wr=sat(df*.62+.42);float mn=min(b.r,min(b.g,b.b));vec3 sh=mix(b*b*.22,vec3(.17,.26,.20),smoothstep(.3,.9,mn));
  vec3 col=mix(sh,b*vec3(1.12,1.08,1.),smoothstep(.02,.98,wr));col+=b*vec3(1.,.95,.6)*pow(1.-z,2.2)*.32; // light shines through the skin at the rim
  col+=b*vec3(.10,.34,.03)*sat(-n.y)*.8;col=mix(col,col*.80+.02,st*.6);
  vec3 r_=reflect(vec3(-p*.08,-1.),n);float F=.045+.95*pow(1.-sat(n.z),5.);float lod=mix(1.6,3.,B.w);col=col*(1.-F)+envi(r_,lod)*F*1.15;col+=envi(r_,lod+1.)*.035;
  // window-like glare of the evening sky, folded by the puckers
  vec2 g=vec2(dot(r_,normalize(vec3(.75,.55,0.))),dot(r_,normalize(vec3(-.55,.75,.1))));float wd=dot(normalize(r_),normalize(vec3(-.42,.66,.62)));float win=smoothstep(.80,.90,wd)*.40+pow(sat(wd),26.)*.45;col+=vec3(1.,.98,.92)*win*(.75+.25*smoothstep(-.05,.05,g.x));
  col*=1.+.14*uKick*uPlay+.20*uHit+.3*drop(1.4)-.22*uBuild;col=mix(col,fog,B.w*.22);
  float bl=px*(1.+5.*B.w*step(.9,B.w));float al=smoothstep(1.+bl*.5,1.-bl*.5,l);c=mix(c,col,al);m=max(m,al);}
vec4 scene(vec2 a,vec2 uv,vec2 p){
  // she stays at the left edge of the screen, however wide it is
  vec2 sh=vec2(.005,.0035)*uSp.xy+vec2(0.,(uS-.5)*-.022),u=(uv-vec2(-EX(),.5))/1.03+vec2(.008+min(EX(),.01),.5)+sh;u.x=u.x>1.?2.-u.x:u.x;
  vec4 B0=ball(0);vec4 W=lacquer(p,vec2(1.27,-.72));
  float gust=(1.+uMid*uPlay+2.*up());vec2 w=u+vec2(.0009*sin(uT*2.3+u.y*60.)+.0011*sin(uT*1.1+u.x*17.),.0009*sin(uT*2.9+u.x*110.))*gust;
  vec2 mk=texture(uP1,u).rg;float cl=mk.g,lv=texture(uP1,w).r*(1.-cl);vec3 leaf=texture(uP0,w).rgb,her=texture(uP0,u).rgb;
  vec3 c=W.rgb;
  // light behind the leaves rims them; they shade the lacquer
  float ls=textureLod(uP1,u+vec2(-.007,.012),3.5).r,cs=textureLod(uP1,u+vec2(-.008,.012),3.5).g;c*=1.-.55*max(ls*.8,cs);
  leaf=leaf*leaf*(3.-2.*leaf)*.55+leaf*.75;leaf*=mix(vec3(.55,.75,.62),vec3(1.25,1.12,.75),smoothstep(.10,.75,u.x));leaf*=1.+.35*uBass*uPlay+.9*drop(1.2)-.35*uBuild;
  float edge=smoothstep(.0,.9,1.-textureLod(uP1,w+vec2(.0,.010),2.5).r);leaf+=leaf*vec3(1.,.85,.35)*edge*(.35+1.0*uKick*uPlay);
  c=mix(c,leaf,lv);
  // the lamp comes on with the bass and lights her
  vec2 lp=(u-vec2(.2292,.801))*vec2(1.7778,1.);float lr=length(lp),lo=.22+.14*sin(uT*1.3)*(1.-uPlay)+(.8*uBass+.5*uKick)*uPlay+uHit+1.5*drop(1.);
  vec3 hc=her*1.06;hc=mix(hc,hc*hc*(3.-2.*hc),.35);hc*=1.+vec3(1.,.74,.36)*exp(-lr*4.5)*lo*1.5;hc*=1.-.25*uBuild;c=mix(c,hc,cl);
  c+=vec3(1.,.66,.24)*(exp(-lr*34.)*1.1+exp(-lr*9.)*.10)*lo;
  // drifting pollen in the last sun
  for(int i=0;i<30;i++){float f=float(i),r1=h11(f*3.3+.2),r2=h11(f*6.7+4.),r3=h11(f*9.1+1.);vec2 o_=vec2(mix(-1.9,1.9,fract(r1+uT*.008*(.5+r2))),mix(-1.1,1.1,fract(r2+uT*(.006+.02*r3)+up()*.35)))+vec2(.05*sin(uT*.5+f),0.)+uSp.xy*.05*r3;float zz=mix(.0016,.012,r3*r3*r3*r3),g=length(p-o_);if(g>zz)continue;c+=vec3(1.,.90,.45)*smoothstep(zz,zz*.4,g)*mix(.8,.09,smoothstep(.002,.008,zz))*(.5+.5*sin(uT*(1.+r1)+f));}
  float m=0.;pvc(c,m,p,2,SEA);pvc(c,m,p,3,SEA);
  {vec4 B=ball(1);c*=1.-.40*smoothstep(1.5,.7,length((p-B.xy-vec2(.06,-.09))/B.z))*(1.-m);}pvc(c,m,p,1,SEA);{vec4 B=B0;c*=1.-.45*smoothstep(1.4,.8,length((p-B.xy-vec2(-.05,-.05))/B.z));}pvc(c,m,p,0,SEA);
  return vec4(c,max(m,0.));}`,
    bits: { // leaves let go: a few now and then, a whole swarm rises after the drop
      count: 260,
      vert: `out vec2 vQ;out vec3 vC;out float vB;
void main(){float i=float(gl_InstanceID),a=h11(i*1.9+.4),b=h11(i*2.7+5.),c=h11(i*4.1+2.),d=h11(i*6.3+9.);vec2 k=vec2(gl_VertexID==1||gl_VertexID==2||gl_VertexID==4,gl_VertexID==2||gl_VertexID==4||gl_VertexID==5)*2.-1.;vQ=k;
  bool sw=gl_InstanceID>=22;float z=mix(.55,2.2,pow(c,2.5)),al=1.;vec2 P;
  if(!sw){float t=fract(uT*(.025+.02*a)+b);P=vec2(mix(-1.9,1.9,a)+.6*(t-.5)+.10*sin(uT*.8+i),mix(-.75,1.2,t));al=smoothstep(0.,.1,t)*smoothstep(1.,.9,t);}
  else{bool on=uDt<900.;float t=on?max(0.,uDt-.5*b)*(.7+.5*d):0.;P=vec2(mix(-1.9,1.9,a)+.12*sin(t*2.+i)+.10*t*(a-.3),-.95+.35*b+t*(.20+.32*c)+.05*t*t);al=on?smoothstep(0.,.15,t)*smoothstep(7.5,5.5,uDt):0.;}
  float w1=uT*(1.2+2.4*b)+i,w2=uT*(.9+2.*a)+i*2.;vec3 X=vec3(cos(w1),sin(w1)*sin(w2),sin(w1)*cos(w2)),Y=vec3(0.,cos(w2),-sin(w2)),n=cross(X,Y);if(n.z<0.)n=-n;
  vec2 o_=(X.xy*k.x*.8+Y.xy*k.y*1.15)*.020*z;vec2 s=(P+o_+uSp.xy*.03*z)/vec2(1.77778,1.)*.5+.5;gl_Position=vec4((uBox.xy+s*uBox.zw)*2.-1.,-.5,1.);if(al<.01)gl_Position=vec4(9.);
  vec3 g=mix(vec3(.10,.28,.015),vec3(.95,.55,.02),d);float bk=sat(dot(-n,normalize(vec3(.4,.5,-.6)))*.5+.5);vC=(g*(.35+.9*bk)+pow(sat(n.x*.3+n.y*.7+n.z*.3),10.)*.6)*al;vB=smoothstep(1.2,2.2,z);if(al<1.)vB=max(vB,.0);}`,
      frag: `in vec2 vQ;in vec3 vC;in float vB;
void main(){vec2 q=vQ;q.x+=.10*q.y*q.y;float y=q.y*.5+.5,W_=.62*pow(sat(y),.55)*pow(sat(1.-y),.80)*1.75;W_*=1.+.05*sin(y*60.);float w=mix(.05,.30,vB);float a=smoothstep(w,-w,abs(q.x)-W_+.02)*mix(1.,.7,vB);float v=smoothstep(.05,.0,abs(q.x))*.30+smoothstep(.55,1.,abs(fract(y*7.+abs(q.x)*2.2)*2.-1.))*.16;o=vec4(sqrt(min(vC*(1.-v*(1.-vB)),4.)*.25)*a,a);}`,
    },
    print: `
vec3 print(vec2 g,vec2 uv,vec2 p){
  vec4 s=SC(g),m=ME(g);vec3 c=s.rgb;float dr=.35+.65*uPlay+uHit+1.4*up(),b=uKick*uPlay,K=1.-s.a;vec3 L=normalize(vec3(-.50,.66,.56));vec3 gr=vec3(.16,.34,.02);
  // 'away' really does: every letter leaves a wake of lacquer and bobs on its own
  for(int i=7;i>=1;i--){float f=float(i);vec2 v=uv;v.x-=f*.0080*dr;v.y+=.008*dr*sin(uT*1.1+uv.x*9.-f*.35)+f*.0046*dr;v.x+=.003*dr*sin(uT*.8+uv.y*8.+f*.3);
    float t=smoothstep(.3,.7,T(v).b);vec3 n=nm(v);vec3 k=mix(vec3(.50,.72,.01),vec3(.010,.075,.012),f/7.)*(.55+.6*sat(dot(vec3(n.xy*.8,n.z),L)))+vec3(1.,1.,.7)*pow(sat(dot(reflect(vec3(0.,0.,-1.),normalize(vec3(n.xy*.8,n.z+.1))),L)),40.)*.35;c=mix(c,k,t*(.92-.06*f)*K);}
  vec2 v=uv+vec2(.003*dr*sin(uT*.8+uv.y*8.),.008*dr*sin(uT*1.1+uv.x*9.)),d=vec2(.0052,-.0095)+vec2(-.007,-.005)*uSp.xy;d*=1.+.4*b+.5*uHit;
  vec3 o=solid(c,smoothstep(.30,.70,T(v).b),side(v,d,20,2),nm(v),p,YEL*.97,vec3(.012,.030,.004),gr,L,vec3(.35,.60,.02),1.);
  vec2 u=uv+vec2(0.,.0035*dr*sin(uv.x*7.+uT*.9));o*=1.-.45*TL(u-d*1.6,4.2)*(1.-smoothstep(.3,.7,T(v).b)*.6);
  o=solid(o,smoothstep(.30,.70,T(u).r),side(u,d,22,0),nm(u),p,YEL*.97,vec3(.012,.030,.004),gr,L,vec3(.35,.60,.02),1.);c=mix(c,o,K);
  c=mix(c,m.rgb/max(m.a,.01),m.a);
  c+=GL(g,.07,.12);float w=length((g-.5)*vec2(.9,.85));c*=1.-.40*smoothstep(.36,.82,w);c*=1.-.55*smoothstep(0.,.45,textureLod(uTy,uv,3.).g);${SMALLPRINT}return c;}`,
  },

  // 04 ------------------------------------------------------------------------------------------
  // The pixel world keeps every pixel, but each one is now a little lacquered block with height: the low sun lights edges, blocks throw shadows. The pointer lifts the blocks under it.
  'glitter-gladiator': {
    real: true, drop: 6.52, aspect: 1.7778, grain: 0.0, sharp: 0.0, glow: 0.9,
    plates: [{ src: 'vendor', data: true }],
    type(d) { H(d, 'r', 'glitter', 40, 318); H(d, 'b', 'gladiator', 40, d.sm ? 735 : 770); frame(d, '04', '', 'Tempelhofer Feld'); },
    reliefOf: [0, 2],
    common: `
const vec2 G=vec2(208.,117.); // the size of the little console screen
const vec2 SUNP=vec2(92.,46.);
float smin(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return min(a,b)-h*h*k*.25;}
float smax(float a,float b,float k){return -smin(-a,-b,k);}`,
    scene: `
float gM;
#define qT (floor(uT*12.)/12.)
float ell(vec3 p,vec3 r){float k=length(p/r);return (k-1.)*min(r.x,min(r.y,r.z))*mix(1.,1.15,sat(k-1.));}
vec3 toH(vec3 p){p-=vec3(0.,-.06+.05*sin(qT*.8)+.05*uBass*uPlay,0.);p.xy*=rot(.05*sin(qT*.6));p.yz*=rot(-.08+uM.y*.15);p.y*=1.;p.xz*=rot(3.1416+.55*sin(qT*.35+3.4)+uM.x*.4+(uS-.5)*2.6+uHit*1.2+drop(.7)*6.28*(1.-exp(-min(uDt,9.)*1.5)));return p;}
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
float disc(vec2 q,float r){return step(dot(q,q),r*r);}
float bx(vec2 q,vec2 a,vec2 b){return step(a.x,q.x)*step(q.x,b.x)*step(a.y,q.y)*step(q.y,b.y);}
// 7 x 6 heart, bottom row first
float heart(vec2 q){if(q.x<0.||q.x>6.||q.y<0.||q.y>5.)return 0.;int y=int(q.y),r=y==0?8:y==1?28:y==2?62:y==3?127:y==4?127:54;return float((r>>int(q.x))&1);}
vec3 dusk(float b){return b<1.?vec3(1.,.87,.30):b<2.?vec3(1.,.62,.22):b<3.?vec3(1.,.36,.33):b<4.?vec3(.99,.13,.52):b<5.?vec3(.80,.04,.60):b<6.?vec3(.56,.04,.60):b<7.?vec3(.35,.04,.50):vec3(.20,.03,.36);}
vec4 scene(vec2 a0,vec2 uv0,vec2 p0){float hg=.0,D=drop(.9);
  vec2 I=floor(uv0*G),uv=(I+.5)/G,p=(uv*2.-1.)*vec2(1.7778,1.);float b=uBass*uPlay,T=uT*(1.+.5*uPlay)+uBeat*.8,ck=mod(I.x+I.y,2.);
  float par=(uS-.5)*40.+uM.x*3.;const float GY=22.;
  // evening sky in eight colours, dithered where they meet
  float f=(I.y-GY-8.)/11.5,bd=floor(f)+step(.72,fract(f))*ck;vec3 c=dusk(clamp(bd,0.,7.));
  float st=h21(I);if(I.y>74.&&st>.9955)c=mix(c,vec3(.985,.945,.965),step(.35,fract(st*991.+uT*.5)));
  // sun with scan bars
  vec2 q=I-vec2(92.+floor(par*.1),46.);float sr=19.+floor(2.5*b+2.*uHit);if(disc(q,sr)>0.&&!(q.y<4.&&mod(q.y+40.+floor(uT*2.),5.)<1.+step(q.y,-6.)))hg=.06,c=q.y>7.?vec3(1.,.98,.72):q.y>-4.?vec3(1.,.90,.36):vec3(1.,.74,.22);
  // clouds
  for(int i=0;i<6;i++){float k=float(i),h=h11(k*3.7+1.),z=.6+.7*h11(k*9.1);vec2 o=vec2(mod(h*250.+k*43.-floor(uT*(2.+3.*z)+par*z*.5),262.)-26.,62.+floor(44.*h11(k*5.3+.4)));vec2 d=I-o;
    float r=4.+3.*z;float m=max(max(disc(d,r+2.),disc(d-vec2(r+2.,-1.),r)),max(disc(d+vec2(r+2.,2.),r-1.),disc(d-vec2(2.*r+1.,-3.),r-3.)))*step(-3.,d.y);
    float l=max(max(disc(d-vec2(-1.,2.),r+1.),disc(d-vec2(r+1.,1.),r-1.)),disc(d+vec2(r+3.,0.),r-2.));if(m>0.)hg=.14,c=l>0.?(d.y>r-3.?vec3(.985,.945,.965):vec3(1.,.76,.88)):mix(vec3(.96,.45,.72),vec3(1.,.76,.88),ck*step(-1.,d.y));}
  // Berlin on the horizon, then rolling hills
  float X=I.x+floor(uT*1.5+par*.35)+400.,bi=floor(X/7.),bh=GY+9.+floor(9.*h11(bi))+floor(5.*h11(bi*3.));if(I.y<bh){hg=.20;c=vec3(.42,.03,.44);vec2 w=vec2(mod(X,7.),mod(I.y,4.));if((w.x==2.||w.x==4.)&&w.y==1.&&h21(vec2(bi*7.+w.x,floor(I.y/4.)))>.45)c=vec3(1.,.72,.28);}
  vec2 tv=vec2(mod(X,150.)-46.,I.y-GY);if(tv.y<56.&&abs(tv.x)<1.||tv.y<30.&&abs(tv.x)<2.||tv.y>=56.&&tv.y<68.&&tv.x==0.)hg=.22,c=vec3(.42,.03,.44);if(disc(tv-vec2(0.,43.),5.)>0.)hg=.25,c=tv.x+tv.y*.5<20.?vec3(.86,.12,.60):vec3(.62,.05,.52);if(tv.y==68.&&tv.x==0.)c=mix(c,vec3(1.,.2,.2),step(.5,fract(uT)));
  float hx=I.x+floor(uT*5.+par*.7)+300.;float hl=GY+6.+floor(7.*sin(hx*.045)+4.*sin(hx*.11+1.));if(I.y<=hl){hg=.28;c=I.y>hl-2.?vec3(.98,.20,.60):vec3(.62,.02,.42);if(I.y<hl-3.&&mod(hx+I.y*2.,13.)<2.&&mod(I.y,6.)<3.)c=vec3(.76,.05,.50);}
  // the ground runs past: grass on top, bricks below
  float gx=I.x+floor(uT*14.+par)+900.;
  if(I.y<GY){hg=.36+.04*step(GY-4.,I.y);float ed=GY-4.-floor(2.2*h11(floor(gx/2.)));if(I.y>=GY-1.)c=vec3(.74,1.,.36);else if(I.y>=ed)c=vec3(.18,.80,.30);else if(I.y>=ed-1.)c=vec3(.03,.34,.26);
    else{float rw=floor(I.y/6.),bxp=mod(gx+rw*6.,12.),by=mod(I.y,6.);c=bxp<1.||by<1.?vec3(.22,.0,.20):by>4.||bxp<2.?vec3(.98,.36,.52):vec3(.74,.07,.38);if(I.y<12.)c*=vec3(.38,.42,.55);}}
  // heart blocks and spinning glitter coins between the two lines
  for(int i=0;i<5;i++){float k=float(i);float hop=floor(3.9*max(0.,sin(uBeat*3.1416-k*.9))*uPlay*(.3+b)+5.*uHit*step(abs(k-2.),.5+2.*uHit));vec2 o=vec2(12.+k*15.,49.+hop),d=I-o;
    if(mod(k,2.)<.5){if(bx(d,vec2(0.),vec2(12.))>0.){hg=.44+.03*step(1.5,min(min(d.x,d.y),min(12.-d.x,12.-d.y)));c=d.x<1.||d.y<1.||d.x>11.||d.y>11.?vec3(.25,.02,.12):d.y>10.||d.x<2.?vec3(1.,.95,.62):d.y<2.||d.x>10.?vec3(.78,.32,.03):vec3(1.,.70,.10);
        if((d.x==3.||d.x==9.)&&(d.y==3.||d.y==9.))c=vec3(.78,.32,.03);if(heart(d-vec2(4.,3.))>0.)c=vec3(.25,.02,.12);if(heart(d-vec2(3.,4.))>0.)c=vec3(.988,.016,.549);}}
    else{vec2 e=d-vec2(6.,6.+floor(1.5*sin(uT*2.+k)));float w=abs(cos(uT*2.6+k*.8)),W=max(1.,floor(5.*w+.5));if(length(e/vec2(W+1.,6.))<=1.03)hg=.44,c=vec3(.25,.02,.12);if(length(e/vec2(W,5.))<=1.02)hg=.47,c=e.x<0.?vec3(1.,.92,.50):vec3(1.,.66,.08);if(W>3.&&abs(e.x)<1.&&abs(e.y)<3.)c=vec3(.78,.32,.03);}}
  if(uDt<7.)for(int i=0;i<16;i++){float k=float(i),t=uDt*(.8+.5*h11(k*3.1))-.5*h11(k*7.7);if(t<0.)continue;vec2 e=I-vec2(floor(208.*fract(k*.618+.07)),floor(124.-26.*t-15.*t*t));float w=abs(cos(uDt*6.+k)),W=max(1.,floor(5.*w+.5));if(length(e/vec2(W+1.,6.))<=1.03)hg=.44,c=vec3(.25,.02,.12);if(length(e/vec2(W,5.))<=1.02)hg=.47,c=e.x<0.?vec3(1.,.92,.50):vec3(1.,.66,.08);if(W>3.&&abs(e.x)<1.&&abs(e.y)<3.)c=vec3(.78,.32,.03);}
  // three lives
  for(int i=0;i<3;i++){vec2 d=I-vec2(92.+float(i)*9.,107.+floor(1.5*max(0.,sin(uBeat*3.1416+float(i)*.7))*uPlay));if(max(max(heart(d-vec2(1.,0.)),heart(d+vec2(1.,0.))),max(heart(d-vec2(0.,1.)),heart(d+vec2(0.,1.))))>0.)hg=.42,c=vec3(.16,.0,.18);if(heart(d)>0.)hg=.47,c=d.x==1.&&d.y==4.?vec3(.985,.945,.965):vec3(1.,.10,.34);}
  // the helmet as a sprite: five golds, dark outline, dithered shadow
  vec3 ro=vec3(0.,-.05,-4.),rd=normalize(vec3((p.x-.80)*1.17,(p.y+.62)*1.17-.64,2.86));float m=0.,t=2.6,nd=9.,hit=-1.;for(int i=0;i<84;i++){float d=map(ro+rd*t);nd=min(nd,d);if(d<.003){hit=t;break;}t+=d;if(t>6.)break;}
  vec2 sq=(I-vec2(150.,GY-5.))/vec2(20.,4.);if(I.y<GY&&dot(sq,sq)<1.&&(dot(sq,sq)<.55||ck>0.))c*=vec3(.42,.30,.48);
  if(hit>0.){vec3 P=ro+rd*hit;map(P);float mt=gM;vec3 n=nrm(P),h=toH(P);float ao=occ(P,n);
    float l=dot(n,normalize(vec3(-.62,.62,-.48)))*.5+.5;l=l*l*.95*mix(.45,1.,ao)+.55*pow(sat(dot(reflect(rd,n),normalize(vec3(-.5,.6,-.6)))),14.)+.10*b;l+=.35*pow(sat(1.+dot(n,rd)),3.)*step(0.,-n.x);
    float g=floor(l*5.+(ck-.5)*.42);
    if(mt>.5){float br=sin(atan(h.y,h.z)*34.);g+=br>.35?1.:br<-.5?-1.:0.;c=g<1.?vec3(.40,.0,.26):g<2.?vec3(.74,.0,.42):g<3.?vec3(.988,.016,.549):g<4.?vec3(1.,.42,.70):vec3(1.,.80,.90);}
    else c=g<1.?vec3(.36,.07,.12):g<2.?vec3(.70,.27,.06):g<3.?vec3(.96,.55,.07):g<4.?vec3(1.,.82,.22):vec3(1.,.98,.76);
    if(mt<.5&&length((h-vec3(0.,.1,0.))/vec3(1.,1.12,1.15))<.47)c=abs(h.y-.02)<.09&&b>.25||D>.1?vec3(.988,.016,.549):vec3(.13,.01,.14);
    float tw=h21(floor(I/3.));if(tw>.90){vec2 e=mod(I,3.)-1.;float ph=fract(uT*.6+tw*37.);if(ph<.16&&(e.x==0.||e.y==0.)||ph<.24&&e.x==0.&&e.y==0.)c=vec3(1.);}
    m=1.;hg=.54+.30*sat((4.15-hit)/1.1);}
  else if(nd<.042){c=vec3(.13,.01,.14);m=1.;hg=.54;}
  // the man with the cool box: two frames, and a speech bubble that pops up again and again
  {float bob=floor(1.6*max(0.,sin(uBeat*3.1416))*uPlay),fr=step(.5,fract(uT*.8+.25));vec2 d=I-vec2(172.,GY-5.);
    vec2 q0=(d-vec2(17.,0.))/vec2(18.,3.);if(m<.5&&dot(q0,q0)<1.&&(dot(q0,q0)<.6||ck>0.))c*=vec3(.42,.30,.48);
    d.y-=bob*step(9.,d.y);if(d.x>=0.&&d.x<36.&&d.y>=0.&&d.y<34.){vec4 k=texelFetch(uP0,ivec2(d+vec2(fr*36.,0.)),0);if(k.a>.5){c=k.rgb;m=1.;hg=.64;}}
    float ph=mod(uT,7.);float on=step(ph,5.8)+uHit;vec2 e=I-vec2(164.,GY+31.+bob+floor(1.5*sin(uT*2.))*step(.4,ph)-3.*step(ph,.16));
    if(on>.5&&e.x>=0.&&e.x<42.&&e.y>=0.&&e.y<23.){vec4 k=texelFetch(uP0,ivec2(e+vec2(73.,11.)),0);if(k.a>.5){c=k.rgb;m=1.;hg=.80;}}}
  // glitter flies off when you tap
  for(int i=0;i<18;i++){float k=float(i),a=k*2.4,r=(1.-uHit)*70.*(.5+h11(k));vec2 d=abs(I-floor(vec2(156.,60.)+vec2(cos(a),sin(a))*r));if(uHit>.05&&d.x+d.y<=1.+step(.6,uHit))c=mod(k,2.)<1.?vec3(1.,.95,.62):vec3(1.,.55,.80);}
  if(uHit>.05){}return vec4(pow(max(c,0.),vec3(2.2)),hg);}`,
    print: `
vec4 cell(vec2 I){return textureLod(uSc,clamp(uBox.xy+(I+.5)/G*uBox.zw,.0005,.9995),0.);}
// blocks near the pointer and on the wave of the drop come forward
float lift(vec2 I){vec2 cu=((uL.xy-uBox.xy)/uBox.zw)*G,d=I+.5-cu;float r=length(d);float l=uHov*.20*exp(-r*r*.006)*(.7+.3*sin(r*.55-uT*5.));if(uDt<6.){float q=length(I-SUNP);l+=.30*exp(-pow((q-uDt*62.)*.10,2.))*exp(-uDt*.35);}return l+uHit*.18*exp(-r*.05)*(.5+.5*sin(r*.5-uT*16.));}
vec3 word(vec3 c,vec2 u,int ch,vec2 p,float K){
  vec2 d=vec2(.0055,-.0095)+vec2(-.007,-.005)*uSp.xy;d*=1.+.4*uKick*uPlay+.6*uHit+drop(2.);float t=smoothstep(.30,.70,T(u)[ch]),sd=side(u,d,22,ch);vec3 n=nm(u);
  vec3 L=normalize(vec3(-.45,.62,.62));vec3 o=solid(c*(1.-.45*TL(u-d*1.5,3.6)*(ch==0?1.:.0)),t,sd,n,p,vec3(.95,.86,.92),vec3(.07,.0,.05),vec3(.80,.004,.26),L,vec3(1.,.30,.20),1.);
  // real glitter in the lacquer: every flake its own mirror
  vec2 g=(u*vec2(1600.,900.))/3.2;vec2 id=floor(g),f=fract(g)-.5;float h=h21(id),k=h21(id+17.);vec3 fn=normalize(vec3(h-.5,k-.5,.55));vec3 l2=normalize(vec3(sin(uT*.7+uBeat*.4)*.6+uSp.x,.4+uSp.y*.6,.8));
  float gl=pow(sat(dot(fn,l2)),60.)*smoothstep(.50,.30,length(f))*(1.2+4.*uHat*uPlay+4.*uHit+5.*drop(1.2));o+=mix(vec3(1.,.55,.80),vec3(1.,.92,.55),k)*gl*t;return mix(c,o,K);}
vec3 print(vec2 g,vec2 uv,vec2 p){
  float b=uKick*uPlay;vec2 q=uv*G;vec2 cu=((uL.xy-uBox.xy)/uBox.zw)*G;
  // blocks that come forward look a little bigger
  vec2 I=floor(q),f=q-I-.5;vec4 C=cell(I);float lf=lift(I),h=C.a+lf;
  float aa=G.y/(uBox.w*uRes.y); // one screen pixel in blocks
  // neighbours: where they lie lower we see a cut edge
  vec4 E=cell(I+vec2(1.,0.)),Wn=cell(I-vec2(1.,0.)),N=cell(I+vec2(0.,1.)),S_=cell(I-vec2(0.,1.));vec2 hx=vec2(Wn.a+lift(I-vec2(1.,0.)),E.a+lift(I+vec2(1.,0.))),hy=vec2(S_.a+lift(I-vec2(0.,1.)),N.a+lift(I+vec2(0.,1.)));
  vec2 sg=sign(f),nb=vec2(f.x>0.?hx.y:hx.x,f.y>0.?hy.y:hy.x);vec2 st=sat((h-nb)*9.);vec2 w=mix(vec2(.07),vec2(.20),st);w=max(w,vec2(aa));
  vec2 e=smoothstep(.5-w,vec2(.5),abs(f));vec3 n=normalize(vec3(sg*e*mix(vec2(.40),vec2(1.15),st),1.));
  // light: the sun in the picture for everything in front of it, a soft key from the upper left for the shape
  float sky=1.-smoothstep(.10,.18,C.a),sunny=smoothstep(.03,.05,C.a)*(1.-smoothstep(.07,.09,C.a));vec2 ts=SUNP+vec2(0.,4.)-q;float ds=length(ts);vec3 Ls=normalize(vec3(ts/max(ds,1.),.55)),Lk=normalize(vec3(-.55,.70,.62));
  float G_=1.+.45*b+.4*uHit+1.1*drop(1.)-.45*uBuild;vec3 c=C.rgb;
  float sh=1.;if(C.a>.12||lf>.02){vec2 dr=ts/max(ds,1.);for(int i=1;i<9;i++){float fi=float(i);vec2 J=floor(q+dr*fi*.9);float H=cell(J).a+lift(J);sh=min(sh,1.-.60*smoothstep(.02,.10,H-h-fi*.018));}}
  {vec2 J;float ks=1.;for(int i=1;i<7;i++){float fi=float(i);J=floor(q+vec2(-.62,.78)*fi*.95);float H=cell(J).a+lift(J);ks=min(ks,1.-.50*smoothstep(.03,.12,H-h-fi*.022));}sh*=ks;}
  float flat_=mix(1.,.45,sky);float dk=dot(n,Lk)/Lk.z,dl=max(dot(n,Ls),0.)/Ls.z;
  c*=mix(1.,.42+.58*dk,.75*flat_);c+=C.rgb*vec3(1.,.62,.30)*(dl-1.)*.35*flat_*exp(-ds*.012)*G_;c*=mix(1.,sh,1.-sky*.85);
  // thin joint between the blocks
  vec2 jo=smoothstep(vec2(.5-max(.028,aa*.8)),vec2(.5),abs(f));c*=1.-.42*max(jo.x,jo.y)*mix(1.,.30,sky);
  // lacquer: a small window light on every block, larger where metal
  vec3 r=reflect(vec3(-p*.10,-1.),n);float metal=smoothstep(.50,.56,C.a)*smoothstep(.10,.5,C.r-C.b);float sp=pow(sat(dot(r,Lk)),30.),s2=pow(sat(dot(r,Ls)),18.);
  c+=vec3(1.,.93,.96)*sp*(.16+.30*metal)*flat_*(.4+lum(C.rgb));c+=vec3(1.,.66,.30)*s2*(.20+.8*metal)*flat_*sh*exp(-ds*.010)*G_;
  c*=mix(1.,G_,sunny*.8+sky*.12);c+=vec3(1.,.50,.70)*lf*.35;
  // gold and coins glitter: single blocks flash like foil
  float hr=h21(I*1.31),ph=fract(uT*.35+hr*31.+uBeat*.12);float fl=step(.90-.10*uHat*uPlay,hr)*metal*exp(-ph*9.)*(1.+2.*uHat*uPlay);{vec2 a_=abs(f+0.);float star=exp(-(a_.x*a_.y)*160.)*exp(-dot(f,f)*7.);c+=vec3(1.,.96,.80)*fl*(.8+2.2*star);}
  // rays of the evening sun, drawn fine, not in pixels
  vec2 rp=(q-SUNP-vec2(0.,4.))/G.y;float ra=atan(rp.y,rp.x),rr=length(rp);float ry=ns(vec2(ra*7.+uT*.05,1.))*ns(vec2(ra*17.-uT*.09,4.));c+=vec3(1.,.36,.22)*smoothstep(.16,.5,ry)*exp(-rr*2.4)*.34*G_*(1.-metal*.6)*smoothstep(.15,.26,rr);c+=vec3(1.,.34,.26)*exp(-rr*4.2)*.13*G_;
  // the road is polished: the world stands on its head in the bricks
  if(C.a>.35&&C.a<.39&&I.y<18.){vec2 J=vec2(I.x,44.-I.y);J.x+=floor(1.2*sin(I.y*.9+uT*2.));vec4 M=cell(J);c+=M.rgb*vec3(1.,.8,.95)*.22*smoothstep(4.,17.,I.y)*(.5+.5*n.y+.5);}
  // drifting glitter in front, sharp near the plane, soft close to the lens
  for(int i=0;i<34;i++){float k=float(i),r1=h11(k*3.7+.2),r2=h11(k*6.1+3.),r3=h11(k*9.3+6.);vec2 o=vec2(mix(-1.95,1.95,fract(r1+uT*.010*(.4+r2))),mix(-1.1,1.1,fract(r2+uT*(.012+.03*r3)+uBeat*.01)))+uSp.xy*.06*r3;float z=mix(.0035,.022,r3*r3*r3);vec2 v=(p-o)*rot(uT*(.6+r1)+k);float d=max(abs(v.x),abs(v.y));if(d>z)continue;float tw=pow(.5+.5*sin(uT*(2.+3.*r1)+k*4.),3.),nr=smoothstep(.007,.014,z);c=mix(c,mix(vec3(1.,.74,.22),vec3(1.,.32,.62),step(.5,r2))*(.5+2.2*tw),mix(.95,.32,nr)*smoothstep(z,z*mix(.8,.3,nr),d));}
  float K=1.-smoothstep(.50,.53,C.a);c=word(c,uv,0,p,K);
  {float sf=0.;for(int i=0;i<4;i++)sf+=textureLod(uTy,uv+vec2(-.004,.010)*(.6+float(i)*.5),3.+float(i)*.8).b;c*=1.-.11*sf*K;}c=word(c,uv,2,p,1.-.0*K);
  c+=GL(g,.10,.17);float v=length((g-.5)*vec2(.9,.85));c*=1.-.34*smoothstep(.38,.84,v);${SMALLPRINT}return c;}`,
  },

  // 05 ------------------------------------------------------------------------------------------
  // One sharp photo (generated, nobody real) + a map of its surface. The lips speak along with the song; the pointer is a lamp that slides over the gloss.
  'pleasure-prophet': {
    real: true, drop: 6.26, aspect: 1.7917, grain: 0.022, sharp: 0.9, glow: 0.9,
    plates: [{ src: 'lips' }, { src: 'map-lips', data: true }, { src: 'env-studio', wrap: true }],
    type(d) { H(d, 'r', 'pleasure', 1560, 520, 226, { align: 'right' }); H(d, 'r', 'prophet', 1560, 712, 226, { align: 'right' }); frame(d, '05', 'read my lips', 'amen'); },
    common: `
const vec3 VIO=vec3(.16,.03,1.);
float say(){return uPlay*(.40*uMid+.55*uHat+.35*uKick)+.16*(.5+.5*sin(uT*.9))*(1.-uPlay)+.8*uHit+.75*drop(1.1);}
// thin sheets of laser light that sweep out of a lamp; k = how sharp
vec2 fan(vec2 z,vec2 o,float dir,float open,float t){vec2 d=z-o;float r=length(d),a=atan(d.y,d.x)-dir;a=mod(a+PI,2.*PI)-PI;float s=0.,g=0.;
  for(int i=0;i<7;i++){float f=float(i),w=open*sin(t*(.42+.08*f)+f*1.05),k=abs(a-w)*r,b=.5+.5*sin(t*1.3+f*2.);s+=exp(-k*k*90000.)*b;g+=exp(-k*42.)*b;}return vec2(s,g*.22)*exp(-r*.55);}`,
    scene: `
// jaw and lips move in the photo itself: the lower lip drops, the corners pull in
vec2 talk(vec2 u){float s=say();vec2 q=u-vec2(.235,.545);float line=.545+.010*sin((u.x-.12)*12.);float in_=smoothstep(.02,.12,u.x)*smoothstep(.62,.30,u.x);
  float lo=smoothstep(line+.012,line-.030,u.y)*smoothstep(.02,.40,u.y);float hi=smoothstep(line-.005,line+.06,u.y)*smoothstep(.80,.66,u.y);
  u.y+=(.030*lo-.010*hi)*s*in_;u.x+=.016*s*exp(-dot(q*vec2(5.,7.),q*vec2(5.,7.)))*(q.x+.05)*4.;return u;}
vec4 scene(vec2 a,vec2 uv,vec2 p){
  vec2 ar=vec2(PA,1.);vec2 z=(a-vec2(0.,.5))/(1.03+.010*uKick*uPlay+.05*drop(1.4)+.008*sin(uT*.5))+vec2(.004,.5)+vec2(.004,.003)*uSp.xy+vec2(0.,(uS-.5)*.016);vec2 u=talk(z);vec2 e=vec2(1./2752.,1./1536.);u=clamp(u,e,1.-e);
  vec3 ph=texture(uP0,u).rgb;vec4 mp=texture(uP1,u);float M=smoothstep(.30,.70,mp.b),lip=smoothstep(.62,.88,mp.a)*M;vec3 N=vec3(mp.xy*2.-1.,0.);N.z=sqrt(max(.05,1.-dot(N.xy,N.xy)));
  float dk=1.-.85*uBuild,D=drop(.9),b=uKick*uPlay,T=uT+uBeat*.7;vec2 q=a*ar;
  // the club: haze in slow layers, two laser lamps far right, one behind her
  float n=fbm(q*2.1+vec2(-uT*.05,uT*.02)),n2=fbm(q*4.7+vec2(uT*.07,-uT*.04)+n*1.6),hz=smoothstep(.22,.88,n*.62+n2*.46);
  vec3 c=textureLod(uP0,vec2(max(u.x,.36),u.y),1.).rgb*(1.-M)*(1.1+1.2*b);c+=VIO*.018*hz+vec3(.002,.0,.004);
  vec2 f1=fan(q,vec2(1.90,.66),PI,.62+.5*D,T),f2=fan(q,vec2(1.62,1.12),-2.35,.55+.6*D,T*.9+4.),f3=fan(q,vec2(.52,.44),.10,.85,T*.8+9.);
  float on=(.40+.75*uBass+.8*uHat)*uPlay+.42*(1.-uPlay)+.8*uHit+2.4*D;
  c+=(VIO*(f1.x*1.5+f1.y*(.25+1.1*hz))+mix(VIO,HOT,.75)*(f2.x*1.2+f2.y*(.2+1.*hz)))*on*dk;c+=HOT*(f3.x*.9+f3.y*(.15+.9*hz))*(on*.7)*dk;
  c+=HOT*hz*exp(-length((q-vec2(.56,.56))*vec2(1.,1.1))*2.7)*(.10+.40*b+.35*uHit+0.8*D)*dk;c+=vec3(1.,.8,1.)*D*exp(-length(q-vec2(1.90,.66))*3.)*.5;
  // dust in the beams
  for(int i=0;i<34;i++){float f=float(i),r1=h11(f*3.7+.4),r2=h11(f*7.1+2.),r3=h11(f*5.9+8.);vec2 o_=vec2(.62+1.25*fract(r1+uT*(.006+.012*r2)),fract(r2*3.+uT*(.010+.02*r3)+.02*sin(uT*.4+f)));o_+=uSp.xy*.03*r3;float zz=mix(.0009,.010,r3*r3*r3*r3),g=length(q-o_);if(g>zz*3.)continue;c+=mix(VIO,ROSE,r1)*smoothstep(zz,zz*.4,g)*mix(.9,.10,smoothstep(.002,.006,zz))*(.3+on)*pow(.5+.5*sin(uT*(1.+2.*r1)+f),2.)*dk;}
  // --- her skin: the photo gives the detail, live lamps the light
  vec2 cur=talk((art(uL.xy*uRes)-vec2(0.,.5))/1.03+vec2(.004,.5))*ar,wn=vec2(.30+.22*sin(uT*.41),.60+.16*cos(uT*.33));vec3 Lp=vec3(mix(wn,cur,uHov),.17),P3=vec3(u*ar,0.),dv=Lp-P3;float dd=dot(dv,dv);vec3 l0=dv/sqrt(dd);float at=.034/(.022+dd);
  vec3 soft_=textureLod(uP0,u,4.2).rgb;float L0=max(ph.r,max(ph.g,ph.b)),Lb=max(soft_.r,max(soft_.g,soft_.b)),det=max(L0-Lb,0.);
  float rim=smoothstep(.12,.55,ph.b)*smoothstep(.30,.36,u.x+.02);
  float a1=sat(dot(N,normalize(vec3(.88,.15,.30)))),a2=sat(dot(N,normalize(vec3(-.70,.30,.60)))),a3=sat(dot(N,l0));vec3 H3=normalize(l0+vec3(0.,0.,1.));
  vec3 lt=vec3(.78*dk+.04)+vec3(1.,.10,.72)*pow(a1,1.5)*(.25+2.6*b+1.6*uHit+4.*D)*dk+vec3(.42,.22,1.)*a2*(.20+1.5*uHat*uPlay+1.8*D)*dk+vec3(1.,.90,.95)*at*a3*(.55+.5*uHit);
  vec3 s=ph*lt*1.45;s=max(mix(vec3(lum(s)),s,1.12),0.);s+=soft_*vec3(1.,.25,.8)*pow(a1,3.)*(.35*b+1.*D);
  // pores and sweat catch the lamp
  float fine=clamp((L0-max(textureLod(uP0,u,2.2).r,textureLod(uP0,u,2.2).b))*6.,-.2,1.);s+=vec3(1.,.80,.92)*max(fine,0.)*at*pow(sat(dot(N,H3)),7.)*.28*(1.-lip);
  // lips: wet vinyl. A second reflection of the lamps runs over the lacquer
  if(lip>.01){vec3 r=reflect(vec3(0.,0.,-1.),normalize(N+vec3(0.,0.,.10)));r.xz*=rot(.5*sin(uT*.3)+.9*uSp.x+uBeat*.10);vec2 eq=vec2(atan(r.x,-r.z)/6.28318+.5,asin(clamp(r.y,-1.,1.))/PI+.5);vec3 ev=textureLod(uP2,eq,4.6).rgb;
    float crk=.55+.9*smoothstep(.0,.16,L0);vec3 k=s*mix(vec3(1.),vec3(1.20,.80,1.),.6);k+=vec3(1.,.86,.94)*pow(sat(dot(N,H3)),34.)*at*1.25*crk;k+=vec3(1.,.70,.88)*smoothstep(.10,.95,lum(ev))*.15*crk*(.7+1.2*b+uHit)*dk;
    // the drop: for a few seconds they are liquid chrome
    float cr=uDt>900.?0.:smoothstep(.0,.22,uDt*.9-abs(u.x-.235)*2.6+.10*(fbm(u*ar*9.)-.5))*smoothstep(5.2,3.2,uDt+u.y*2.);
    vec3 Ns=vec3(textureLod(uP1,u,3.4).xy*2.-1.,0.);Ns.z=sqrt(max(.05,1.-dot(Ns.xy,Ns.xy)));vec3 rs=reflect(vec3(0.,0.,-1.),Ns);rs.xz*=rot(.5*sin(uT*.3)+.9*uSp.x+uBeat*.10);vec2 es=vec2(atan(rs.x,-rs.z)/6.28318+.5,asin(clamp(rs.y,-1.,1.))/PI+.5);
    vec3 ch=pow(textureLod(uP2,es,2.6).rgb,vec3(1.3))*vec3(1.06,.82,.96)*(.30+.9*smoothstep(.0,.10,Lb+.03))+vec3(1.)*pow(sat(dot(N,H3)),50.)*at*1.2+soft_*.25+det*vec3(1.,.8,.9)*.5;k=mix(k,ch,cr);s=mix(s,k,lip);}
  s+=vec3(1.,.95,.98)*det*step(.004,Lb)*(1.6*uHat*uPlay+1.5*uHit+.4*D)*lip;
  c=mix(c,s,M);c+=HOT*exp(-pow((u.x-.335)*18.,2.))*(1.-M)*(.02+.10*b+.4*D)*dk;return vec4(c,M);}`,
    print: `
vec3 print(vec2 g,vec2 uv,vec2 p){
  vec4 s=SC(g);vec3 c=s.rgb;float b=uKick*uPlay,dk=1.-.70*uBuild,D=drop(1.);float on=(.88+.08*sin(uT*1.1)*(1.-uPlay)+.20*b+.25*uHit+.5*D)*(1.-.45*uBuild);
  vec2 u=uv;u.x+=.0012*sin(uv.y*12.+uT*1.6)*uBass*uPlay;vec2 d=vec2(-.0065,-.0095)+vec2(-.007,-.005)*uSp.xy;d*=1.+.4*b+.6*uHit+1.2*D;
  float g1=TG(u,.012,3.),g2=TG(u,.05,4.8),g3=TG(u,.14,5.7);c+=YEL*vec3(1.,.72,1.)*(g1*.07+g2*.08+g3*.045)*on;
  float t=smoothstep(.30,.70,T(u).r),sd=side(u,d,22,0);
  c=solid(c,t,sd,nm(u),p,YEL*.94*on,vec3(.10,.0,.05),PINK*(.55+.6*b)*dk+vec3(.10,.0,.03),normalize(vec3(-.45,.66,.60)),mix(HOT,VIO,.35),.9);
  // light of the lips and lasers on the edges of the letters
  vec3 N=nm(u);c+=HOT*pow(sat(dot(N,normalize(vec3(-.95,.05,.12)))),3.)*(.35+.9*b+D)*t*exp(-max(p.x+.2,0.)*.9);c+=VIO*pow(sat(dot(N,normalize(vec3(.92,.30,.12)))),3.)*(.5+.9*uHat*uPlay+D)*t;
  c+=GL(g,.14,.24)*(1.+.4*b);float v=length((g-.5)*vec2(.9,.85));c*=1.-.36*smoothstep(.38,.82,v);${SMALLPRINT}return c;}`,
  },

  // 06 ------------------------------------------------------------------------------------------
  // Two hard candies (exact spheres, so every edge stays razor-sharp) in front of stacked paper rings; gelatine capsules drift past. A tap is a slap.
  'booty-therapy': {
    real: true, drop: 7.98, aspect: 1.7778, grain: 0.018, sharp: 0.5, glow: 0.7,
    plates: [{ src: 'env-studio', wrap: true }],
    type(d) { H(d, 'r', 'b', 462, 452, 470, { align: 'right' }); H(d, 'r', 'ty', 1102, 452, 470); H(d, 'r', 'therapy', 800, 772, 340, { align: 'center' }); frame(d, '06', 'doctor’s orders', 'take twice a night'); },
    common: `
const vec3 RED=vec3(.90,.010,.016);const vec2 O=vec2(-.028,.285);
vec3 envi(vec3 r,float l){vec2 q=vec2(atan(r.x,-r.z)/6.28318+.5,asin(clamp(r.y,-1.,1.))/PI+.5);vec3 e=textureLod(uP0,q,l).rgb;return e*(1.+2.2*smoothstep(.55,1.,lum(e)));}
// jiggle: x = sideways, y = up, z = squash. s = -1 left, 1 right
vec3 jig(float s){float b=uKick*uPlay,h=s>0.?.7:0.,D=drop(1.25);
  return vec3(.018*sin(uT*1.6+h)*(1.-uPlay)+.020*uSp.z*.4+.030*uSp.x+s*(.012*b+.05*uHit*sin(uT*21.+h)+.13*D*abs(sin(uDt*7.))),
    .010*sin(uT*3.2+h)*(1.-uPlay)+.050*uBass*uPlay*sin(uBeat*6.2832+h)+.05*uHit*sin(uT*23.+h)+.16*D*sin(uDt*12.+h)+.02*uSp.y,
    1.+.018*sin(uT*3.2+h)+.050*b+.08*uHit*sin(uT*21.+h)-.05*uBuild+.12*D*sin(uDt*14.+h));}`,
    scene: `
const float R=.348;const vec3 LD=vec3(-.52,.62,.59);
vec4 bal(float s){vec3 j=jig(s);return vec4(O+vec2(s*.330,0.)+j.xy,R*sqrt(j.z),R/j.z);}
// paper discs, stacked like a stage set, every ring a step deeper
vec3 paper(vec2 p){vec2 q=p-O*vec2(1.,.8)+vec2(.014,.010)*uSp.xy;float r=length(q),a=atan(q.y,q.x);
  float w=r*4.9-uT*.22-uBeat*.35-1.6*drop(.8)+.09*sin(a*4.+uT*.4)*(1.+1.6*uBass*uPlay)+.03*sin(a*7.-uT*.3),k=fract(w),id=floor(w);float e=4.9*2./PH();
  float alt=mod(id,2.);vec3 A=mix(vec3(1.,.60,.81),vec3(1.,.23,.56),alt);float ac=step(4.5,mod(id,6.));A=mix(A,RED,ac*0.);
  vec2 dir=q/max(r,1e-3);float lit=dot(dir,normalize(LD.xy));
  // the next ring lies above: its edge throws a shadow away from the light, its cut edge catches it
  float sd=(1.-k)/4.9;float sh=mix(.030,.105,sat(.5+.5*lit))+.02*uKick*uPlay;vec3 c=A*(1.-(.18+.40*sat(.5+.5*lit))*exp(-sd*sd/(sh*sh*.35)));
  c*=1.+.10*exp(-k/4.9*90.)*sat(.3-lit);c=mix(c,mix(vec3(1.,.85,.93),A,.35),smoothstep(e*1.6,0.,k-.012)*.8);
  c*=.965+.07*(ns(p*430.)*.6+ns(q*rot(id)*vec2(60.,400.))*.4);
  // one red thread
  float th=abs(r-1.02-.012*sin(a*5.+uT*.6)*(1.+3.*uBass*uPlay)-.5*(1.-exp(-max(0.,uDt>900.?0.:uDt)*2.))*0.);float tw=.0065;c*=1.-.45*smoothstep(tw*3.2,tw,length(vec2(th)-vec2(0.)))*step(tw,th);
  {float x=(r-1.02-.012*sin(a*5.+uT*.6)*(1.+3.*uBass*uPlay))/tw;if(abs(x)<1.){vec3 n=vec3(dir*x,sqrt(1.-x*x));c=RED*(.35+.75*sat(dot(n,LD)))+pow(sat(dot(reflect(vec3(0.,0.,-1.),n),LD)),20.)*.5;}}
  return c*mix(1.10,.80,smoothstep(.3,2.2,r));}
// a sphere: returns its lit colour in c
void candy(inout vec3 c,inout float m,vec2 p,float s){
  vec4 B=bal(s),B2=bal(-s);vec2 q=(p-B.xy)/B.zw;float l=length(q),px=2.2/(PH()*R);if(l>1.+px)return;
  float z=sqrt(max(0.,1.-l*l));vec3 n=normalize(vec3(q,z+1e-3));vec3 V=vec3(0.,0.,1.);
  // the swirl turns; pointing at it winds it up
  float an=atan(n.y,n.x)*s,rr=acos(clamp(n.z,-1.,1.));float tn=uT*.16+uBeat*.16+uSp.x*s*.25+drop(.7)*2.2*(1.-exp(-min(uDt,9.)*1.2))+uHit*.12;float sw=an/6.28318*7.+rr*1.10-tn;
  float w=min(.35,(7./6.28318/max(sin(rr),.02)+1.1)*px*1.2/max(z,.12)),k=abs(fract(sw)-.5)*2.;float st=smoothstep(.5-w,.5+w,k);
  // the stripes are poured: tiny grooves where they meet
  float gr=exp(-pow((k-.5)*13.,2.))*smoothstep(.10,.35,rr);vec2 tg=vec2(-n.y,n.x)/max(length(n.xy),.05);n=normalize(n+vec3(tg*sign(fract(sw)-.5)*sign(k-.5)*gr*.10*s,0.));
  vec3 L=normalize(LD);float df=dot(n,L),wr=sat(df*.60+.42);
  // sugar glass: light enters, the red stripes bleed into the white ones
  vec3 A=vec3(.93,.012,.20),W=vec3(.98,.86,.89);W=mix(W,vec3(1.,.42,.60),.34*smoothstep(.95,.45,k)+.10);vec3 b=mix(A,W,st);
  vec3 col=b*mix(vec3(.28,.09,.15),vec3(1.10,1.06,1.05),smoothstep(.02,.98,wr));col+=b*vec3(1.,.35,.55)*pow(1.-z,2.5)*.30*sat(.6-df);
  // the neighbour takes light away and gives pink back
  vec3 P=vec3(p,z*B.w);vec3 to=vec3(B2.xy,0.)-P;float D=length(to);float oc=sat(dot(n,to/D))*R*R/(D*D);col*=1.-.78*sat(oc*1.35);col+=vec3(.9,.03,.22)*b*oc*.22;
  float bo=sat(-n.y*.5+.5);col*=1.-.32*bo*bo;col+=b*vec3(1.,.30,.55)*sat(-n.y)*.16;
  // the red drop in the middle
  float bt=length(q);float br=.150;
  if(bt<br*1.5){float sh=smoothstep(br*1.5,br*.9,length(q+vec2(-.03,.035)));col*=1.-.55*sh;}
  vec3 r=reflect(-V,n);float F=.045+.95*pow(1.-sat(n.z),5.);float lod=1.2;
  if(bt<br){vec2 x=q/br;float z2=sqrt(max(0.,1.-dot(x,x)));vec3 n2=normalize(vec3(x*.92,z2+.25));vec3 k2=RED*mix(.22,1.1,sat(dot(n2,L)*.6+.4));k2+=vec3(1.,.10,.08)*pow(1.-n2.z,2.)*.4;r=reflect(-V,n2);F=.05+.9*pow(1.-n2.z,5.);col=mix(col,k2,smoothstep(br,br-px*1.5,bt));}
  // the reflection of the other ball, then the studio
  vec3 e=envi(r,lod);{vec3 o_=P-vec3(B2.xy,0.);float bq=dot(o_,r),cq=dot(o_,o_)-R*R,h=bq*bq-cq;if(h>0.&&bq<0.){vec3 hp=normalize(o_+r*(-bq-sqrt(h)));e=mix(e,mix(vec3(.60,.01,.13),vec3(.80,.45,.55),smoothstep(-.1,.1,sin(atan(hp.y,hp.x)*7.+acos(sat(hp.z))*7.)))*.7,smoothstep(0.,.004,h));}}
  col=col*(1.-F)+e*F*1.25;col+=vec3(1.,.97,.98)*smoothstep(.60,.88,lum(textureLod(uP0,vec2(atan(r.x,-r.z)/6.28318+.5,asin(clamp(r.y,-1.,1.))/PI+.5),lod).rgb))*.55;
  col*=1.+.16*uKick*uPlay+.25*uHit+.5*drop(1.6)-.28*uBuild;
  float al=smoothstep(1.+px*.5,1.-px*.5,l);c=mix(c,col,al);m=max(m,al);}
float capI(vec3 ro,vec3 a,vec3 b,float r){vec3 ba=b-a,oa=ro-a;float bb=dot(ba,ba),bd=-ba.z,bo=dot(ba,oa),dO=-oa.z,oo=dot(oa,oa);float A=bb-bd*bd,B=bb*dO-bo*bd,C=bb*oo-bo*bo-r*r*bb,h=B*B-A*C;
  if(h>=0.){float t=(-B-sqrt(h))/A,y=bo+t*bd;if(y>0.&&y<bb)return t;vec3 oc=y<=0.?oa:ro-b;B=-oc.z;C=dot(oc,oc)-r*r;h=B*B-C;if(h>0.)return -B-sqrt(h);}return -1.;}
// gelatine capsule at o, seen straight on. f = which one
void pill(inout vec3 c,inout float m,vec2 p,vec2 o,float r,float f,bool front){
  float px=2./PH();if(length(p-o)>r*3.4+.12)return;float t=uT*.45+f*2.1+uBeat*.2+uSp.x*.5+drop(.8)*5.;float a=t*.6+f,b=.55*sin(t*.7+f*2.);vec3 ax=vec3(sin(a)*cos(b),cos(a)*cos(b),sin(b)),A=vec3(o,0.)-ax*r*1.45,B=vec3(o,0.)+ax*r*1.45;
  {vec2 s=p-o-vec2(.045,-.055);vec2 d=(ax*r*1.45).xy;float h=clamp(dot(s,d)/dot(d,d),-1.,1.);if(!front||m<.5)c*=1.-.42*smoothstep(r*1.7,r*.35,length(s-d*h));}
  vec2 s=p-o,d=(ax*r*1.45).xy;float h=clamp(dot(s,d)/dot(d,d),-1.,1.);float sd=length(s-d*h)-r;if(sd>px)return;
  vec2 pp=sd>-px?o+(p-o)*(1.-2.*px/r):p;vec3 ro=vec3(pp,2.);float T_=capI(ro,A,B,r);if(T_<0.)return;vec3 P=ro-vec3(0.,0.,T_);float y=dot(P-vec3(o,0.),ax);vec3 n=normalize(P-vec3(o,0.)-ax*clamp(y,-r*1.45,r*1.45));
  float hf=smoothstep(-px,px,y);float rim=smoothstep(r*.10,.0,abs(y-r*.05))*step(0.,y);vec3 b_=mix(RED,vec3(.95,.92,.93),hf);vec3 L=normalize(LD);float wr=sat(dot(n,L)*.6+.42);
  vec3 col=b_*mix(mix(vec3(.25,.05,.08),vec3(.55,.28,.42),hf),vec3(1.05),wr);col+=b_*vec3(1.,.4,.5)*pow(1.-n.z,2.)*.25;col*=1.-.30*exp(-pow((y+px)/(r*.05),2.));n=normalize(n+ax*rim*.10);
  vec3 r_=reflect(vec3(0.,0.,-1.),n);float F=.05+.95*pow(1.-sat(n.z),5.);vec3 e=envi(r_,2.2);col=col*(1.-F)+e*F*1.2+vec3(1.)*smoothstep(.55,.9,lum(textureLod(uP0,vec2(atan(r_.x,-r_.z)/6.28318+.5,asin(clamp(r_.y,-1.,1.))/PI+.5),2.2).rgb))*.62;
  float al=smoothstep(px*.6,-px*.6,sd);c=mix(c,col*(1.-.2*uBuild),al);m=max(m,al);}
vec4 scene(vec2 a,vec2 uv,vec2 p){
  vec3 c=paper(p);float m=0.;
  // shadow of the candies on the paper, soft and pink
  float sh=0.;for(int i=0;i<2;i++){vec4 B=bal(i==0?-1.:1.);sh+=(1.-smoothstep(.55,1.75,length((p-B.xy-vec2(.105,-.130))/B.zw)))*.62;}c*=mix(vec3(1.),vec3(.55,.10,.24),sat(sh));
  float bt=uBass*uPlay;
  pill(c,m,p,vec2(-1.45,-.02)+vec2(.05*sin(uT*.45),.05*cos(uT*.58)+.05*bt)+vec2(.02,.016)*uSp.xy,.072,0.,false);
  pill(c,m,p,vec2(.98,.80)+vec2(.05*sin(uT*.45+4.),.04*cos(uT*.5)+.05*bt)+vec2(.02,.016)*uSp.xy,.070,2.,false);
  candy(c,m,p,-1.);candy(c,m,p,1.);
  pill(c,m,p,vec2(1.50,-.16)+vec2(.04*sin(uT*.4+2.),.05*cos(uT*.55+2.)-.05*bt)+vec2(.05,.035)*uSp.xy,.082,1.,true);
  // the drop: the pharmacy opens
  if(uDt<6.)for(int i=0;i<14;i++){float f=float(i),h=h11(f*3.1+.7),k=h11(f*7.3+2.);float t=uDt*(.75+.5*h)-.25*k;if(t<0.)continue;vec2 o=vec2(mix(-1.8,1.8,fract(f*.618+.1)),1.35+.4*k-t*(.35+.55*t));if(o.y<-1.4)continue;pill(c,m,p,o,.050+.045*k,f+3.,true);}
  c*=1.+.10*uKick*uPlay*exp(-length(p-O)*1.2)-.10*uBuild;return vec4(c,m);}`,
    print: `
vec3 print(vec2 g,vec2 uv,vec2 p){
  vec4 s=SC(g);vec3 c=s.rgb;float b=uKick*uPlay,k=1.-s.a;float j=.0010+.0040*uBass*uPlay+.012*uHit+.014*drop(1.3);
  vec2 u=uv+vec2(sin(uv.y*9.+uT*3.)*.4,sin(uv.x*10.-uT*3.4-uBeat*2.))*j;vec2 d=vec2(.0060,-.0100)+vec2(-.007,-.005)*uSp.xy;d*=1.+.4*b+.6*uHit+drop(2.);
  float so=TL(u-d*1.6+vec2(-.002,.010),4.4);c*=1.-.42*so*k;
  float t=smoothstep(.30,.70,T(u).r),sd=side(u,d,24,0);vec3 N=nm(u);vec3 o=solid(c,t,sd,N,p,vec3(.0105,.008,.0095),vec3(.10,.0,.03),vec3(.66,.006,.19),normalize(vec3(-.52,.62,.59)),vec3(.55,.05,.22),.55);
  {vec3 n=normalize(vec3(N.xy*.8,N.z+.12));o+=envi(reflect(vec3(-p*.12,-1.),n),2.5)*(.018+.32*pow(1.-n.z,2.))*t;}
  // candies mirror softly in the vinyl next to them
  for(int i=0;i<2;i++){vec3 q=jig(i==0?-1.:1.);float l=length(p-O-vec2(i==0?-.33:.33,0.)-q.xy);o+=vec3(1.,.04,.30)*t*exp(-max(l-.35,0.)*9.)*.10;}
  c=mix(c,o,k);c+=GL(g,.05,.08);float v=length((g-.5)*vec2(.9,.85));c*=1.-.26*smoothstep(.40,.85,v);c=mix(c,vec3(.012),T(uv).g);return c;}`,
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

  // 08 ------------------------------------------------------------------------------------------
  // One cut splits the picture: yellow silk above, a wet Tokyo alley below. The headline is cut too and slides along the blade.
  'sensitive-sensei': {
    real: true, drop: 3.25, aspect: 1.7778, grain: 0.022, sharp: 0.7, glow: 0.6, fonts: ['jp'],
    plates: [{ src: 'tokyo' }, { src: 'satin-a', data: true }, { src: 'satin-b', data: true }],
    type(d) {
      const f = 'UP JP';
      H(d, 'r', 'sensitive', 70, 400, 280, { width: 1250 }); H(d, 'r', 'sensei', 70, 716, 330, { width: 1080 });
      // real Japanese only: sensai na sensei = "sensitive teacher" · Tokyo · night · music
      const s = d.sm ? 88 : 104, x = 126;
      [...'繊細な先生'].forEach((c, i) => d.t('b', c, 1600 - x, (d.sm ? 296 : 310) + i * s * 1.02, s, f, { align: 'center' }));
      [['東京', 420, 1], ['夜', 660, 0], ['音楽', 880, 1], ['先生', 1140, 1]].forEach(([w, X, two]) => { const z = 72, W = two ? 176 : 100; d.t('b', w, X, 838, z, f, { align: 'center' }); d.frame('b', X - W / 2, 768, W, 88, 5); });
      const m = d.sm ? 44 : 40, k = d.sm ? 40 : 23;
      d.t('g', 'ultrapink', m, m, k, F, { base: 'top' }); d.t('g', 'sin alma', 1600 - m, m, k, F, { align: 'right', base: 'top' }); d.t('g', '08/11', m, 860, k, F, { base: 'bottom' });
    },
    common: `
const vec2 BD=vec2(.92198,.38723); // along the blade
float cutl(vec2 p){return dot(p-vec2(0.,.02),vec2(-.38723,.92198))+.012*p.x*p.x;}
// how far the two halves have slid apart
float gap(){float s=uDt<900.?exp(-uDt*1.1)*(1.-exp(-uDt*30.)):0.;return .010+.022*uKick*uPlay+.010*uBass*uPlay+.07*uHit+.03*abs(uV)+.17*s;}`,
    scene: `
float dec(float c){return -log(max(1.-pow(c,2.2),.004))/1.1;}
vec3 silk(vec2 a,vec2 p,out float hi){
  float t=uT*.35+uBeat*.10;vec2 w=vec2(ns(p*1.3+vec2(t*.5,1.)),ns(p*1.3+vec2(4.,-t*.4)))-.5;w*=.022+.016*uBass*uPlay+.02*uHit; // the cloth breathes
  vec2 cu=((uL.xy-uBox.xy)/uBox.zw*2.-1.)*vec2(1.7778,1.),dc=p-cu;w-=dc*uHov*.10*exp(-dot(dc,dc)*7.); // and gives under the pointer
  vec2 u=a+w+uSp.xy*vec2(.006,.004);float A=dec(texture(uP1,u).r),B=dec(texture(uP2,u).r);
  float As=min(dec(textureLod(uP1,u,3.5).r),1.4),Bs=min(dec(textureLod(uP2,u,3.5).r),1.4);vec2 q=p+(vec2(Bs-As,As-.7)*.022)+w;vec2 sn=q-vec2(-.55,.42+(uS-.5)*.4);float r=length(sn),an=atan(sn.y,sn.x),px=2.2/uRes.y;
  vec3 al=vec3(.92,.47,.0);al=mix(al,vec3(1.,.66,.015),smoothstep(-.03,.03,sin(an*16.+uT*.10+uBeat*.10)));
  float R=.50+.012*uBass*uPlay+.05*drop(1.5);al=mix(al,vec3(.93,.006,.25),smoothstep(px,-px,r-R));
  float st=dot(q-vec2(1.05,0.),vec2(.9929,.1191));al=mix(al,vec3(.010,.008,.010),max(smoothstep(px,-px,abs(st)-.128),smoothstep(px,-px,abs(st-.2)-.020)));
  float sw=.5+.5*uSp.x,g=.5+.5*sin(uT*.4);float wa=mix(1.15,.75,sw)*(1.+.18*uKick*uPlay),wb=mix(.35,.95,sw)+.25*g+.7*uHat*uPlay*.4+1.1*drop(1.);
  hi=pow(sat(B*.9),3.)*wb+pow(sat(A*.8),4.)*wa*.6;
  return al*(A*wa*1.0+B*wb*.55)*1.12+mix(al,vec3(1.,.90,.62),.55)*hi*.15*(.25+.75*smoothstep(.02,.3,al.r));}
vec3 alley(vec2 a,float l){vec2 u=(a-.5)/1.16+.5+vec2(0.,.075)+uSp.xy*vec2(.010,.005);float rd=smoothstep(.36,.10,u.y);
  u.x+=rd*(.0016*sin(u.y*230.+uT*2.3)+.0026*sin(u.y*80.-uT*1.6+u.x*9.))*(.5+1.7*uBass*uPlay+2.*drop(1.));
  vec3 c=textureLod(uP0,clamp(u,.001,.999),l).rgb;float mx=max(c.r,max(c.g,c.b)),nn=smoothstep(.22,.7,mx),id=floor(u.x*11.)+floor(u.y*4.)*17.;
  float fl=.88+.12*sin(uT*(1.+3.*h11(id))+id)-.5*step(.95,h11(id+floor(uT*9.)))*step(.75,h11(id*3.1));float on=mix(fl,.60+.95*uKick+.25*uMid,uPlay);
  return c*(1.15+nn*(on*1.5+1.4*uHit+2.4*drop(1.)))*(1.-.6*uBuild);}
float streak(vec2 p,float s,float sp){vec2 q=p*rot(-.10);q*=vec2(s,s*.075);float col=floor(q.x);q.y+=uT*sp*(.8+.4*h11(col))+h11(col*1.7)*9.;float k=h21(vec2(col,floor(q.y)));float f=fract(q.y),x=abs(fract(q.x)-.5);return step(.72,k)*smoothstep(.09,.0,x)*smoothstep(0.,.25,f)*smoothstep(.55,.25,f);}
vec4 scene(vec2 a,vec2 uv,vec2 p){
  float d=cutl(p),o=gap(),b=uBass*uPlay,x=dot(p,BD),ds=uDt<900.?uDt:99.,px=2./uRes.y;vec2 N=vec2(-.38723,.92198),mv=N*o*.55+BD*o*.8;float D=drop(1.);
  float hi;vec3 A=silk(a-mv*vec2(.28,.5),p-mv,hi),B=alley(a+mv*vec2(.28,.5),0.);
  // rain in the alley, lit by the signs behind it
  vec3 bl=alley(a,5.);float rn=streak(p,34.,3.4)*.55+streak(p+3.1,19.,4.2)*.9;B+=rn*(bl*1.7+vec3(.10,.01,.06))*(.55+.6*uHat*uPlay+D);
  // splashes on the road
  for(int i=0;i<10;i++){float f=float(i),t=uT*(1.1+.5*h11(f))+h11(f*3.);float n=floor(t),k=fract(t);vec2 c=vec2(mix(-1.5,1.4,h21(vec2(f,n))),mix(-1.,-.52,h21(vec2(n,f+5.))));vec2 e=(p-c)*vec2(1.,2.9);float r=length(e),R=k*.10*(1.3-c.y*.3-.6);B+=(bl+.05)*smoothstep(.007,.0,abs(r-R))*(1.-k)*1.2;}
  B*=mix(1.,.62,smoothstep(.0,.9,p.y+.4)*0.);
  // dark slit between the halves, silk edge above throws a shade on the picture below
  float up=smoothstep(-px,px,d);B*=1.-.72*exp(min(d+.03,0.)*9.);A*=1.-.70*exp(-max(d-.030,0.)*16.);vec3 C=mix(B,A,up);
  C+=vec3(1.,.02,.34)*exp(-abs(d)*22.)*(.10+.5*D+.25*uKick*uPlay)*(1.-up);
  // --- the blade: flat back, ridge line, polished edge with the cloud of the temper line
  float half_=.032+.0035*p.x,v=d/half_,hd=x+1.02;float m=smoothstep(px,-px,abs(d)-half_)*step(0.,hd);
  if(m>0.){
    float ridge=.18,ham=-.42+.085*sin(x*21.)+.05*sin(x*47.+1.)+.03*sin(x*93.);
    vec3 n=v>ridge?normalize(vec3(N*.55,1.)):normalize(vec3(-N*.38*(1.+.5*sat(-v)),1.));n.xy+=BD*.02*sin(x*3.+uT*.3);
    vec3 r=reflect(vec3(-p*.18,-1.),n);
    vec2 ra=a+vec2(r.xy*vec2(.30,.42));vec3 e;if(r.y>.0){float A2=dec(textureLod(uP1,vec2(ra.x*.35+x*.10,.55),4.).r);e=vec3(1.,.58,.03)*A2*.85;}else e=alley(clamp(vec2(a.x+.05*sin(x*7.),.40+.10*v),.02,.98),4.5)*1.5+.02;
    vec3 st=mix(vec3(.34,.33,.37),e,.68)*(.72+.28*smoothstep(-1.,.3,v));
    float br=.86+.14*ns(vec2(x*3.,v*70.))+.05*ns(vec2(x*160.,v*3.));st*=br;
    st=mix(st,vec3(.93,.90,.95)*(.50+.30*ns(vec2(x*90.,v*20.))),smoothstep(ham+.05,ham-.05,v)*.62); // misty edge
    st+=vec3(1.)*smoothstep(.055,.0,abs(v-ridge))*.55;st*=1.-.55*smoothstep(.80,1.,v);st+=vec3(1.,.95,1.)*smoothstep(-.90,-.98,v)*.9;
    float gx=fract(x*.27-uT*.05-uBeat*.035-uSp.x*.12+.35)-.5;st+=vec3(1.,.97,.99)*(exp(-gx*gx*900.)*1.6+exp(-gx*gx*90.)*.35)*(.55+1.2*uHat*uPlay+.8*uHit);
    st*=1.-.5*smoothstep(.10,.0,hd);C=mix(C,st,m);}
  // --- handle: black ray skin, pink silk wrap, brass and black guard
  if(hd<.0){float hw=.052+.004*cos(hd*3.),y=d/hw;float hm=smoothstep(px,-px,abs(d)-hw);if(hm>0.){
    vec3 n=normalize(vec3(N*y*1.3,sqrt(max(1.-y*y*.9,.05))));vec2 k=vec2(fract(hd*6.4)-.5,y*.5);float dia=abs(k.x)+abs(k.y)*1.05;float w=smoothstep(.30,.33,dia);
    float th=.5+.5*sin((k.x*sign(k.x*k.y)+k.y)*150.);vec3 al=mix(vec3(.05,.045,.05)*(.5+1.4*smoothstep(.35,.0,length(fract(vec2(hd,d)*150.)-.5))),vec3(.86,.012,.24)*(.72+.35*th),w);
    float cr=smoothstep(.0,.10,abs(k.x))*.4+.6;float df=sat(dot(n,normalize(vec3(-.35,.75,.55))));vec3 h=al*(df*1.35+.10)*mix(1.,cr,w)*mix(.45+.55*smoothstep(.33,.22,dia),1.,w);
    vec3 rr=reflect(vec3(0.,0.,-1.),n);h+=vec3(1.,.85,.90)*pow(sat(dot(rr,normalize(vec3(-.3,.75,.5)))),24.)*mix(.55,.16+.2*th,w);h+=vec3(.9,.02,.35)*pow(sat(-y),3.)*.35;C=mix(C,h,hm);m=max(m,hm);}}
  {float gx=abs(hd-.004)-.017,gy=abs(d)-.128;vec2 q=vec2(max(gx+.006,0.),max(gy+.006,0.));float g=length(q)-.006;float gm=smoothstep(px,-px,g);vec2 bo=vec2(abs(hd-.034)-.012,abs(d)-half_-.007);float bm=smoothstep(px,-px,max(bo.x,bo.y));
    C*=1.-.5*exp(-max(g,0.)*30.)*(1.-m);
    float yy=d/half_*.8;C=mix(C,vec3(1.,.56,.13)*(.22+1.1*pow(sat(.5+.5*sin(yy*3.+.6)),3.)),bm);
    float k=(hd-.004)/.017;vec3 h=vec3(.02,.016,.02)+vec3(1.,.70,.24)*(.12+.9*pow(sat(1.-abs(k+.45)*2.2),2.)+.35*pow(sat(1.-abs(k-.6)*3.),2.))*(.45+.55*sin(d*16.+1.2)*sin(d*16.+1.2));C=mix(C,h,gm);m=max(m,max(gm,bm));}
  // the cut itself: a line of light that races along the blade at the drop
  if(ds<1.2){float hx=-2.2+ds*13.,t=exp(-ds*3.2);C+=vec3(1.,.90,.95)*(exp(-abs(d)*170.)*3.+exp(-abs(d)*26.)*.7)*t*smoothstep(0.,.3,hx-x);}
  return vec4(C,m);}`,
    print: `
// a cherry petal: thin, cupped, notched, light shines through
void petal(inout vec3 c,vec2 g,float z,float a1,float a2,float so,float br){g*=rot(a1);float fl=.28+.72*abs(cos(a2));g.x/=fl;g/=z;if(dot(g,g)>4.5)return;
  float y=g.y*.62,w=.80*sqrt(max(0.,1.-y*y))*(1.+.30*y),nt=.20*smoothstep(.30,.0,abs(g.x))*smoothstep(.4,1.,y);float e=max(abs(g.x)-w,(abs(y)-1.+nt))*.8;float s=max(so,2.6/(uRes.y*z));float al=smoothstep(s,-s,e);if(al<=0.)return;
  float cup=g.x*.9*cos(a2)+.35*g.y*sin(a2);vec3 n=normalize(vec3(cup,.35*g.y,1.));float df=.55+.55*dot(n,normalize(vec3(-.45,.6,.6)));vec3 k=mix(vec3(.93,.10,.36),vec3(1.,.56,.70),smoothstep(-1.2,.8,g.y));k*=df;k*=1.-.10*smoothstep(.06,.0,abs(fract(g.x*3.4*(1.2-.3*g.y))-.5)-.02);k+=vec3(1.,.8,.85)*pow(sat(dot(reflect(vec3(0.,0.,-1.),n),normalize(vec3(-.45,.6,.6)))),12.)*.28;
  c=mix(c,k*br,al*(so>.2?.72:1.));}
vec3 print(vec2 g,vec2 uv,vec2 p){
  vec4 s=SC(g);vec3 c=s.rgb;float d=cutl(p),px=2./uRes.y,up=smoothstep(-px,px,d),b=uKick*uPlay,o=gap(),K=1.-s.a;
  // the headline is cut in two and slides along the blade
  vec2 dir=BD*vec2(.5625,1.)*.5,ut=uv+dir*(d>0.?-1.:1.)*(o*1.6+.006);
  vec2 dv=(d>0.?vec2(.0040,-.0085):vec2(.0055,-.0090))+vec2(-.007,-.005)*uSp.xy;dv*=1.+.4*b+.6*uHit;
  c*=1.-mix(.45,.55,up)*TL(ut-dv*1.6,3.4)*K;
  float t=smoothstep(.30,.70,T(ut).r),sd=side(ut,dv,22,0);vec3 n=nm(ut),L=normalize(vec3(-.42,.62,.64));
  vec3 k;if(d>0.)k=solid(c,t,sd,n,p,vec3(.011,.008,.012),vec3(.30,.10,.0),vec3(.10,.030,.0),L,vec3(.30,.13,.01),1.);else k=solid(c,t,sd,n,p,vec3(.93,.88,.92),vec3(.10,.0,.04),vec3(.90,.006,.30),L,vec3(1.,.02,.36),1.);
  if(d>0.){vec3 N=normalize(vec3(n.xy*.9+.05*vec2(sin(p.x*3.+p.y*2.),0.),n.z+.1));vec3 r=reflect(vec3(-p*.2,-1.),N);float w=smoothstep(.16,.10,abs(r.x*.6+r.y-.10-.25*uSp.y))+.5*smoothstep(.04,.02,abs(r.x*.6+r.y+.16));k+=vec3(1.,.80,.45)*w*.022*t;}
  c=mix(c,k,K);
  // Japanese signs: glass tubes with a white core
  float dn=(1.-up)*K;float id=floor(uv.x*7.)+floor(uv.y*5.)*3.,fl=mix(.90+.10*sin(uT*3.+id)-.6*step(.965,h11(id+floor(uT*8.))),.70+.55*uKick+.4*uHat*step(.5,h11(id)),uPlay)*(1.+1.6*drop(1.))*(1.-.7*uBuild);
  float t0=T(uv).b,n0=smoothstep(.25,.75,t0),n1=0.,n2=0.;for(int i=0;i<12;i++){float f=float(i)+.5,q=f*2.39996,r=sqrt(f/12.);vec2 v=vec2(cos(q),sin(q)*1.7778)*r;n1+=textureLod(uTy,uv+v*.009,2.).b;n2+=textureLod(uTy,uv+v*.040,4.).b;}n1/=12.;n2/=12.;
  c*=1.-.45*n1*dn;c+=vec3(1.,.012,.32)*(n1*.85+n2*.55)*fl*dn;c=mix(c,mix(vec3(1.,.10,.46),vec3(1.,.84,.92),smoothstep(.42,.90,t0))*(.75+.75*fl),n0*dn);
  c=mix(c,mix(MILK,INK*.4,up),T(uv).g*K);
  // petals fall through both worlds; the cut throws them up
  float ds=uDt<900.?uDt:99.;for(int i=0;i<26;i++){float f=float(i),h=h11(f*3.7),k2=h11(f*9.1+2.),z0=h11(f*5.3+7.),t2=fract(uT*(.030+.045*h)+uBeat*.008+k2+uS*.3),near=0.;
    float z=near>.5?.13+.10*h:.022+.034*z0;vec2 c0=vec2(mix(-2.3,1.9,h11(f+.5))+.30*sin(uT*.6+f)+t2*.7,1.35-2.7*t2);
    c0+=vec2(-.38723,.92198)*sign(cutl(c0))*.55*exp(-ds*1.3)*(1.-exp(-ds*9.))*(.4+h)+uSp.xy*.12*z0+.10*uHit*normalize(c0+.01);
    petal(c,p-c0,z,uT*(.4+h)+f*2.+3.*drop(1.),uT*(1.1+.8*k2)+f*3.,near>.5?.34:.02,mix(.95,.55,near));}
  c+=GL(g,.12,.20);float v=length((g-.5)*vec2(.9,.85));c*=1.-.34*smoothstep(.36,.84,v);return c;}`,
  },

  // 09 ------------------------------------------------------------------------------------------
  // Path-traced sound system (Blender): seven cabinets, three lamps (front, poison-green lasers, red room). Every woofer pumps with the kick, the pointer turns the lamps.
  'worship-protocol': {
    real: true, drop: 8.02, aspect: 1.7778, grain: 0.022, sharp: 0.7, glow: 1.0, trail: true,
    plates: [{ src: 'pa-key', data: true }, { src: 'pa-grn', data: true }, { src: 'pa-red', data: true }],
    // the sound system stands where the t belongs, and splits both words 3 : 4
    type(d) { const s = 290, l = 690, q = 910, o = { align: 'right' };
      H(d, 'r', 'wor', l, 590, s, o); H(d, 'r', 'ship', q, 590, s); H(d, 'b', 'pro', l, 806, s, o); H(d, 'b', 'ocol', q, 806, s); frame(d, '09', '', ''); },
    reliefOf: [0, 2],
    common: `
const vec3 ACID=vec3(.055,.90,.004),RED=vec3(.92,.0,.012);
const vec2 X0=vec2(.0,.045);const float PLH=2.02; // cross: middle and height of the picture on the sheet
vec2 plate(vec2 p){vec2 q=p-X0;q/=1.+.010*uKick*uPlay+.02*uHit+.05*drop(1.6)*abs(cos(uDt*7.));q+=vec2(-.010,-.006)*uSp.xy+vec2(0.,(uS-.5)*.05);return q/PLH;} // picture heights, 0 = middle
float loud(){return uPlay*(uKick*.9+uBass*.25)+.8*uHit+1.2*drop(1.2);}`,
    scene: `
const vec2 C0=vec2(-0.02957,0.00939),AX=vec2(0.16859,0.00789),AY=vec2(0.00000,0.17924),ZO=vec2(0.02366,-0.00751),IX=vec2(16.22470,0.00000),IY=vec2(-0.71392,15.26081); // where the cones sit in the picture
vec3 dec(vec4 c){return -log(max(1.-pow(c.rgb,vec3(2.2)),.004))/1.1;}
vec4 tx(sampler2D t,vec2 q){vec2 u=vec2(q.x*1.5+.5,q.y+.5);vec2 a=step(.002,u)*step(u,vec2(.998));return texture(t,u)*a.x*a.y;}
float beam(vec2 p,vec2 o,vec2 d,float w){vec2 q=p-o;float al=dot(q,d),ac=abs(q.x*d.y-q.y*d.x);return al<0.?0.:exp(-ac*ac/(w*w*(1.+al*1.5)));}
vec4 scene(vec2 a,vec2 uv,vec2 p){
  float L=loud(),b=uKick*uPlay,D=drop(.8),dk=1.-.80*uBuild;vec2 o=vec2(0.,.42),q=p-o;float r=length(q);
  vec2 g=gl_FragCoord.xy/uRes;float tr=texture(uTr,g).r;
  // red room full of haze, two depths, lit from the middle of the cross
  float t=uT+uBeat*.6;float n=fbm(p*1.5+vec2(t*.05,-t*.07)),n2=fbm(p*3.4+n*2.2+vec2(-t*.09,-t*.05)),n3=fbm(p*vec2(1.2,2.8)-vec2(t*.04,t*.10)+n2);float hz=smoothstep(.22,.92,n*.45+n2*.42+n3*.22);
  hz=mix(hz,hz*.35,sat(tr*1.2)); // the pointer parts the smoke
  float gl=.62+.12*sin(uT*.8)*(1.-uPlay)+.42*L;vec3 c=RED*(.030+.34*exp(-r*1.05)*gl)*(.35+1.3*hz);c+=vec3(1.,.07,.02)*exp(-r*2.6)*.38*gl*(.5+.8*hz);c+=vec3(.55,.0,.16)*hz*smoothstep(.2,-1.1,p.y)*.22;c*=mix(1.,.45,uBuild);
  // rings of pressure run through the haze with every kick
  float w=fract(uBeat+.02);float ring=exp(-pow((r-w*2.6)*5.5,2.))*uPlay*(1.-w)+exp(-pow((r-uDt*2.2)*3.5,2.))*exp(-uDt*.8)*2.;c*=1.+1.1*ring;c+=vec3(1.,.16,.03)*ring*hz*.10;
  // green lasers: fans from behind the cross, thin core, glow lives in the smoke
  float on=(.30+.55*uHat+.8*uMid)*uPlay+.42*(1.-uPlay)+.9*uHit+2.2*D;vec3 ls=vec3(0.);
  for(int i=0;i<9;i++){float f=float(i),s=f<4.5?-1.:1.;float an=(f-4.)*.36+.16*sin(t*.37+f*1.7)+.10*sin(t*.61+f)*uPlay+.35*uSp.x*.4;vec2 d=vec2(sin(an),cos(an)*mix(1.,-1.,step(.5,fract(f*.5))));float fl=.55+.45*sin(t*1.7+f*2.4);
    float co=beam(p,o,d,.0032),gw=beam(p,o,d,.030);ls+=ACID*(co*.95+gw*(.05+.30*hz))*fl*exp(-r*.35)+vec3(.55,1.,.35)*co*co*.35*fl;}
  c+=ls*on*dk*smoothstep(.10,.45,r);
  // --- the sound system
  vec2 k=plate(p);float m0=tx(uP0,k).a;vec2 kk=k;float pump=0.;vec2 best=vec2(9.);float rr=9.;
  for(int i=0;i<7;i++){vec2 id=i<5?vec2(0.,float(i)-2.):vec2(i==5?-1.:1.,1.);vec2 v=k-(C0+id.x*AX+id.y*AY);vec2 l=vec2(IX.x*v.x+IX.y*v.y,IY.x*v.x+IY.y*v.y);float x=length(l);if(x<rr){rr=x;best=v;}} // l: units of one cone radius
  if(rr<1.){float ph=loud()*.75+.10*sin(uT*2.)*(1.-uPlay)+uPlay*uBass*.30*sin(uT*92.)*.35;pump=ph;kk=k-best*(.17*ph)*(1.-rr*rr)-ZO*ph*.55*(1.-rr*rr);}
  vec4 K=tx(uP0,kk),G=tx(uP1,kk),R=tx(uP2,kk);vec3 s=dec(K)*(.95-.35*uBuild+.35*b+.6*uHit+.9*D)*mix(vec3(1.),vec3(1.,.88,.92),.5);
  float side_=.5+.5*uSp.x;s+=dec(G)*(.42+1.35*on*dk)*mix(.8,1.25,side_);s+=dec(R)*(.55+1.6*gl)*mix(1.,.5,uBuild);
  s*=1.+.5*pump*smoothstep(1.,.3,rr);float ar=abs(p.x);
  // contact glow and shade in the haze around it
  float sh=textureLod(uP0,vec2((k.x+.018)*1.5+.5,k.y-.012+.5),5.).a;c*=1.-.50*sat(sh)*(1.-m0);
  c=mix(c,s,K.a);
  // smoke in front of the lower cabinets, lit red and green
  float fr=smoothstep(.45,.95,fbm(p*vec2(1.9,2.6)+vec2(-t*.10,-t*.05))+.22*hz)*smoothstep(-.10,-1.05,p.y)*(1.-.8*tr);c=mix(c,(RED*.40+vec3(1.,.10,.05)*.12)*(.45+.6*gl)+ACID*.05*on,fr*.60);
  // sparks from the drop and dust in the beams
  for(int i=0;i<30;i++){float f=float(i),r1=h11(f*3.1+.3),r2=h11(f*5.7+3.),r3=h11(f*8.3+1.);vec2 o_=vec2(mix(-1.9,1.9,fract(r1+uT*.006*(r2-.3))),mix(-1.05,1.1,fract(r2+uT*(.010+.02*r3))));o_+=uSp.xy*.05*r3;float zz=mix(.0014,.010,r3*r3*r3*r3),g_=length(p-o_);if(g_>zz)continue;c+=mix(vec3(1.,.25,.08),ACID,step(.6,r1))*smoothstep(zz,zz*.3,g_)*mix(1.2,.12,smoothstep(.002,.006,zz))*(.25+on)*(.5+.5*sin(uT*(1.+2.*r1)+f));}
  return vec4(c*1.10,K.a);}`,
    print: `
vec3 word(vec3 c,vec2 u,int ch,vec2 p,float K,float on){
  float b=uKick*uPlay;vec2 d=vec2(sign(p.x)*.0065,-.0090)+vec2(-.007,-.005)*uSp.xy;d*=1.+.5*b+.6*uHit+1.2*drop(2.);float t=smoothstep(.30,.70,T(u)[ch]),sd=side(u,d,22,ch);vec3 n=nm(u);vec3 to=vec3(vec2(0.,.42)-p,.55);
  vec3 L=normalize(vec3(-.40,.62,.66));vec3 o=solid(c,t,sd,n,p,ACID*vec3(1.,.94,1.)*(.92+.22*b),vec3(.03,.0,.004),vec3(.012,.20,.004),L,vec3(.75,.05,.02),.8);
  vec3 N=normalize(vec3(n.xy*.85,n.z+.08));o+=vec3(1.,.10,.03)*pow(sat(dot(N,normalize(to))),3.)*t*.20*(.5+loud())*exp(-length(to.xy)*.8);return mix(c,o,K);}
vec3 print(vec2 g,vec2 uv,vec2 p){
  vec4 s=SC(g);vec3 c=s.rgb;float b=uKick*uPlay,K=1.-s.a,dk=1.-.6*uBuild;vec2 u=uv;float w=.0009+.0028*uBass*uPlay+.010*drop(1.4);u.x+=sin(uv.y*30.-uT*7.)*w*uPlay*.6;
  float g1=0.,g2=0.;for(int i=0;i<14;i++){float f=float(i)+.5,a=f*2.39996,r=sqrt(f/14.);vec2 v=u+vec2(cos(a),sin(a)*1.7778)*r*.05;vec3 q=textureLod(uTy,v,4.6).rgb;g1+=max(q.r,q.b);v=u+vec2(cos(a),sin(a)*1.7778)*r*.015+vec2(-.003,.012);q=textureLod(uTy,v,3.6).rgb;g2+=max(q.r,q.b);}
  c*=1.-.50*g2/14.*K;c+=ACID*g1/14.*(.07+.14*b+.2*drop(1.))*K*dk;
  c=word(c,u,0,p,K,1.);c=word(c,u,2,p,K,1.);
  c+=GL(g,.14,.22);float v=length((g-.5)*vec2(.9,.85));c*=1.-.42*smoothstep(.34,.82,v);${SMALLPRINT}return c;}`,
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

  // 11 ------------------------------------------------------------------------------------------
  // The street through a wet bar window: drops hang and run, every one shows the street upside down. The pointer wipes the steam off the glass.
  'hungover-in-hongdae': {
    real: true, drop: 10.02, aspect: 1.7917, grain: 0.024, sharp: 0.8, glow: 0.9, trail: true, fonts: ['kr'],
    plates: [{ src: 'street' }, { src: 'hongdae2' }],
    type(d) {
      const f = 'UP KR', s = d.sm ? 170 : 150, m = d.sm ? 44 : 40, k = d.sm ? 40 : 23;
      H(d, 'r', 'hungover', 40, 330, 270, { width: 960 }); H(d, 'r', 'in hongdae', 40, 790, 330, { width: 960 });
      // real Korean only: hangover · Hongdae · hangover soup · karaoke · convenience store
      d.t('b', '숙취', 60, 535, s, f, {});
      if (!d.sm) { [['해장국', 420, 470, 62], ['노래방', 680, 470, 62], ['편의점', 420, 540, 62], ['홍대', 680, 540, 62]].forEach(([w, x, y, z]) => d.t('b', w, x, y, z, f, {})); }
      d.t('g', 'ultrapink', m, m, k, F, { base: 'top' }); d.t('g', 'sin alma', 1600 - m, m, k, F, { align: 'right', base: 'top' });
      if (!d.sm) { d.t('g', 'the morning after', 800, m, k, F, { align: 'center', base: 'top' }); d.t('g', '11/11', m, 860, k, F, { base: 'bottom' }); }
    },
    common: `
const vec3 MINT=vec3(.02,.93,.36);
float woozy(){return .55+.55*uPlay+1.2*uHit+2.2*drop(.55);}
vec2 sway(){return vec2(sin(uT*.62)+.4*sin(uT*1.13+1.),.55*cos(uT*.49))*woozy();}`,
    scene: `
vec2 view(vec2 a){vec2 w=sway();vec2 q=(a-.5)*vec2(PA,1.);q*=rot(.006*w.x+.9*drop(1.6)*sin(min(uDt,4.)*2.2)*.10);q/=1.045+.012*uBass*uPlay+.05*drop(1.3);return q/vec2(PA,1.)+.5+w*.0032+uSp.xy*vec2(.007,.004)+vec2(0.,(uS-.5)*.02);}
// one look at the street: signs hum, the wet road ripples with the bass
vec3 look(vec2 u,float l){float rd=smoothstep(.36,.16,u.y);u.x+=rd*(.0022*sin(u.y*210.+uT*2.1)+.0030*sin(u.y*70.-uT*1.5+u.x*8.))*(.6+1.6*uBass*uPlay+2.*drop(1.));
  vec3 c=textureLod(uP0,clamp(u,.001,.999),l).rgb;float mx=max(c.r,max(c.g,c.b)),mn=min(c.r,min(c.g,c.b)),neon=smoothstep(.16,.5,mx)*smoothstep(.2,.6,(mx-mn)/max(mx,.01));
  float id=floor(u.x*9.)+floor(u.y*4.)*13.,fl=.82+.18*sin(uT*(1.+3.*h11(id))+id)-.55*step(.93,h11(id+floor(uT*9.)))*step(.7,h11(id*3.1));
  float on=mix(fl,.62+.85*uKick+.25*uMid,uPlay);c*=1.-.80*uBuild*step(.25,h11(id+7.));return c*(1.+neon*(on*1.5+1.2*uHit+2.*drop(1.1)))*1.25;}
// double vision: two pictures that never quite meet
vec3 street(vec2 u,float l){vec2 o=vec2(.0085,.0022)*sway();vec3 a=look(u,l),b=look(u-o*1.7,l+.6);return mix(a,max(a*.86,b),.52);}
// drops: xy = slope of the water, z = how much water, w = wiped by a run
vec4 rain(vec2 q,float t){vec4 r=vec4(0.);
  for(int k=0;k<2;k++){float f=float(k),sc=k==0?17.:31.;vec2 g=q*sc+f*4.7,id=floor(g),z=fract(g)-.5;float h=h21(id+f*9.),h2=h21(id+3.7+f);vec2 o=(vec2(h2,h21(id+8.1))-.5)*.55;float R=mix(.10,.34,h*h)*step(.60,h2),life=fract(t*.05*(.4+h)+h2);R*=smoothstep(0.,.08,life)*smoothstep(1.,.86,life);
    vec2 d=(z-o)*vec2(1.,.86);d.x+=.05*sin(z.y*9.+h*20.);float l=length(d);if(R>.02&&l<R){float x=l/R;r=vec4(d/R*x,smoothstep(1.,.86,x),0.);}}
  {vec2 g=q*vec2(8.5,1.9);float col=floor(g.x),h=h11(col+2.3);g.y+=t*(.16+.22*h)+h*7.;float row=floor(g.y),k=h21(vec2(col,row));vec2 z=vec2(fract(g.x)-.5,fract(g.y));
    if(k>.38){float w=(k-.7)*.7+.10*sin(q.y*17.+k*30.)*.35,y=.16+.12*sin(t*1.3+k*20.);vec2 d=vec2(z.x-w,(z.y-y)*4.47);float R=.13+.11*fract(k*17.),dl=length(d*vec2(1.,d.y>0.?.72:1.05));
      float tr=smoothstep(R*.75,R*.45,abs(d.x))*smoothstep(y,y+.03,z.y)*smoothstep(1.,.45,z.y);r.w=max(r.w,tr);
      if(dl<R){float x=dl/R;r=vec4(d/R*x,smoothstep(1.,.88,x),1.);}
      else{float by=floor(z.y*17.);vec2 b=vec2(d.x-.02*sin(by*7.),(fract(z.y*17.)-.5)*.26);float br=.052*(.4+h21(vec2(by,k)))*step(y+.06,z.y)*smoothstep(1.,.6,z.y),bl=length(b);if(bl<br){float x=bl/br;r=vec4(b/br*x,smoothstep(1.,.8,x),1.);}}}}
  return r;}
float box(vec2 q,vec2 s,float r){vec2 d=abs(q)-s+r;return length(max(d,0.))+min(max(d.x,d.y),0.)-r;}
vec3 shot(vec2 z,float up){z=clamp(z,.004,.996);return texture(uP1,vec2(z.x,(z.y+up)*.5)).rgb;}
// a glossy print stuck on the glass. bar = colour of the header
void card(inout vec3 c,inout float m,vec2 q,vec2 s,vec3 bar,float up,float ghost,float front){
  float px=1.4/PH()*2.,H=.052,d=box(q-vec2(0.,H*.5),s+vec2(0.,H*.5),.012);float sh=box(q-vec2(.022,-.030),s+vec2(0.,H*.5),.03);c*=1.-.62*exp(-max(sh,0.)*22.)*smoothstep(-.02,.02,d+.02);
  if(d>px)return;vec2 z=q/s*.5+.5;vec3 k;
  float hb=smoothstep(-.5,.5,(q.y-s.y)/px);vec3 kb;{kb=bar*(.80+.30*z.x);vec2 b=abs(q-vec2(s.x-.045,s.y+H*.5));kb=mix(kb,INK,smoothstep(px,-px,max(b.x,b.y)-.012));}
  {vec2 v=(z-.5)*(.955-.04*uBass*uPlay-.10*drop(1.5))+.5;vec2 o=vec2(.011,.002)*sway();vec3 a=shot(v,up),b=shot(v+o*1.4,up);k=mix(a,max(a,b),.55);float L=lum(k);
    k=mix(k,mix(vec3(.05,.0,.03),vec3(1.,.42,.62),smoothstep(.0,.55,L))*(.22+1.7*L),.58);k=k*k*(1.+k)/(k*k+.09)*.50+k*.22;k=k/(1.+.42*k);k*=.90+.30*uKick*uPlay+.6*drop(1.4);}k=mix(k,kb,hb);
  float gl=smoothstep(.030,.0,abs(fract((q.x*.55+q.y*.35)-uSp.x*.12-uT*.012+.1)-.5)-.10);k+=vec3(1.,.86,.94)*gl*.045*front;k+=vec3(1.,.8,.9)*smoothstep(.010,.0,abs(d+.004))*.20;
  k*=mix(.40,1.,front);float al=smoothstep(px,-px*.2,d);c=mix(c,k,al);m=max(m,al);}
vec4 scene(vec2 a,vec2 uv,vec2 p){
  vec2 q=a*vec2(PA,1.),u=view(a);float t=uT+uBeat*.8;vec4 r=rain(q+vec2(0.,.0),t);float wipe=texture(uTr,gl_FragCoord.xy/uRes).r;
  // steam on the glass, thicker at the edges; runs, the pointer and the drop take it away
  float n=fbm(q*2.3+vec2(0.,uT*.02)),ed=smoothstep(.12,.62,length((a-.5)*vec2(1.,.9)));float fog=sat(1.05*ed*n*1.3+.06*n-.02+.35*uBuild)*(1.-r.w)*(1.-sat(wipe*1.25));
  fog*=uDt>900.?1.:smoothstep(.0,.22,length((a-.5)*vec2(PA,1.))-uDt*1.7)+smoothstep(3.,8.,uDt);
  vec3 c=street(u,0.);vec3 bl=(look(u,5.)+look(u+vec2(.022,.010),5.)+look(u-vec2(.020,.013),5.5))/3.;
  float fine=.88+.24*h21(floor(gl_FragCoord.xy/max(1.,PH()/1300.)));c=mix(c,bl*(.92+.1*fine)+vec3(.010,.004,.009),fog*.80);
  // photo prints hang behind the drops
  float m=0.;vec2 w=sway();
  for(int i=2;i>=0;i--){float f=float(i);vec2 ce=vec2(1.22-f*.075,.12+f*.080)+.012*w*(f*1.6+.4)+f*vec2(-.05,.03)*(uHit+drop(1.));vec2 k=(p-ce)*rot(.012*w.x*(f+1.)-.02+.02*f);
    card(c,m,k,vec2(.45),i==0?MINT:i==1?MILK:PINK,1.,f,i==0?1.:.55);}
  {vec2 k=(p-vec2(.80,-.57)-.010*w.yx)*rot(.045+.012*w.y);card(c,m,k,vec2(.25),MILK,0.,0.,1.);}
  // water: the street stands on its head in every drop
  if(r.z>.01){float x=length(r.xy);vec2 v=view(a)-vec2(r.x/PA,r.y)*.34;vec3 k=look(clamp(v,.02,.98),2.6)*1.25+.004;k*=mix(1.15,.28,smoothstep(.55,1.,x));
    k+=vec3(1.,.93,.97)*smoothstep(.13,.05,length(r.xy-vec2(-.30,.34)))*(.9+1.5*uHat*uPlay)+PINK*smoothstep(.3,.9,x)*sat(-r.y)*.35;c=mix(c,k,r.z);}
  c*=1.+.35*drop(1.8);return vec4(c,m);}`,
    print: `
vec3 print(vec2 g,vec2 uv,vec2 p){
  vec4 s=SC(g);vec3 c=s.rgb;float k=1.-s.a,b=uKick*uPlay,wz=woozy();vec2 w=vec2(sin(uv.y*6.+uT*.9)*.0016,sin(uv.x*4.+uT*.8)*.0030)*wz,sw=sway();vec2 u=uv+w;
  float up=smoothstep(.49,.51,uv.y);vec3 face=mix(vec3(.93,.90,.94),MINT*.98,up);
  // the second picture of the headline: a tube-lit echo that swims beside it
  vec2 e=vec2(.0125,.010)*sw+vec2(.004,.0);float gh=smoothstep(.3,.7,T(u+e).r);float g1=TG(u,.03,4.2),g2=TG(u,.10,5.4);
  c*=1.-.40*TL(u+vec2(-.006,.012),4.)*k;c+=mix(PINK,MINT,up)*(g1*.10+g2*.08)*(.7+.9*b+.9*drop(1.2))*k;
  c=mix(c,mix(MINT*.75,PINK*.95,up)*(.75+.5*b),gh*.80*k);
  vec2 d=vec2(-.0060,-.0090)+vec2(-.006,-.004)*uSp.xy;d*=1.+.4*b+.6*uHit+drop(2.);float t=smoothstep(.30,.70,T(u).r),sd=side(u,d,20,0);vec3 L=normalize(vec3(.45,.55,.62));
  vec3 o=solid(c,t,sd,nm(u),p,face,mix(vec3(.10,.0,.03),vec3(.0,.05,.03),up),mix(PINK*.85,vec3(.0,.36,.16),up),L,mix(PINK,vec3(.0,.50,.30),up),1.);c=mix(c,o,k);
  // Korean signs: real tubes, white core, mint gas
  float n=smoothstep(.25,.75,T(uv+w*.6).b),n1=0.,n2=0.;for(int i=0;i<12;i++){float f=float(i)+.5,q=f*2.39996,r=sqrt(f/12.);vec2 v=vec2(cos(q),sin(q)*1.7778)*r;n1+=textureLod(uTy,uv+w*.6+v*.010,2.).b;n2+=textureLod(uTy,uv+w*.6+v*.040,4.).b;}
  float id=floor(uv.x*6.),fl=1.-.7*step(.90,h11(id+floor(uT*11.)))*step(.45,h11(id+3.))*(1.-uPlay)-.5*uBuild;fl*=.85+.6*uHat*uPlay+.4*uHit;c+=MINT*(n1/12.*.42+n2/12.*.34)*fl*k;c=mix(c,mix(MINT,vec3(.80,1.,.90),.72)*(.55+.6*fl),n*k);
  c+=GL(g,.16,.24);float v=length((g-.5)*vec2(.9,.85));c*=1.-.42*smoothstep(.36,.80,v);c*=1.-.35*smoothstep(0.,.45,textureLod(uTy,uv,3.).g);${SMALLPRINT}return c;}`,
  },
};
