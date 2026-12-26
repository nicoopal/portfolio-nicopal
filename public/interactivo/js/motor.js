/* Motor de dibujo: WebGL2 a mano, sin librerías.
   1. sombras  2. geometría a tres texturas (color+cuarto, normal+sol, luz+objeto)
   3. oclusión ambiental  4. el dibujo: cada cuarto se resuelve con otra técnica  5. salida */
import { M } from './mate.js';

const VS_FULL = `#version 300 es
void main(){ vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2); gl_Position=vec4(p*2.-1.,0.,1.); }`;

const VTX = `
layout(location=0) in vec3 aP; layout(location=1) in vec3 aN; layout(location=2) in vec2 aU; layout(location=3) in vec4 aC; layout(location=4) in vec4 aM;
uniform mat4 uVP,uM; uniform float uCut,uT;
vec3 mundo(){
  vec3 w=(uM*vec4(aP,1.)).xyz; int fl=int(aM.y*255.+.5);
  float s=aM.z; if(s>0.) { w.x+=sin(uT*1.1+w.x*.6+w.z*.8)*s*.11; w.z+=cos(uT*.9+w.x*.7)*s*.07; }
  if(uCut<50.){ if((fl&4)!=0&&uCut<2.12) return vec3(0.,-60.,0.); else w.y=min(w.y,uCut); }
  return w;
}`;

const GEO_VS = `#version 300 es
precision highp float;${VTX}
out vec3 vP; out vec3 vN; out vec2 vU; out vec4 vC; flat out vec4 vMx;
void main(){ vec3 w=mundo(); vP=w; vN=mat3(uM)*aN; vU=aU; vC=aC; vMx=aM; gl_Position=uVP*vec4(w,1.); }`;

const GEO_FS = (corta) => `#version 300 es
precision highp float; precision highp int; precision highp sampler2DArray; precision highp sampler2DShadow;
in vec3 vP; in vec3 vN; in vec2 vU; in vec4 vC; flat in vec4 vMx;
layout(location=0) out vec4 o0; layout(location=1) out vec4 o1; layout(location=2) out vec4 o2;
uniform sampler2DArray uTex,uDyn; uniform sampler2DShadow uSh; uniform mat4 uSVP; uniform vec3 uSunDir; uniform float uClip,uShT,uT; uniform vec3 uTint;
uniform vec4 uRooms[8]; uniform vec4 uLP[28]; uniform vec4 uLC[28]; uniform ivec2 uLR[9]; uniform vec4 uPlano; uniform float uEsp; uniform mat4 uEVP; uniform sampler2D uETx; uniform vec3 uOjo;
float cuarto(vec2 q){ for(int i=0;i<8;i++){ vec4 r=uRooms[i]; if(q.x>r.x&&q.x<r.z&&q.y>r.y&&q.y<r.w) return float(i+1); } return 0.; }
void main(){
  ${corta ? 'if(vP.y>uClip||dot(uPlano,vec4(vP,1.))<0.) discard;' : ''}
  int fl=int(vMx.y*255.+.5); float tl=floor(vC.a*255.+.5);
  vec3 a=vC.rgb*uTint;
  vec2 gx=dFdx(vU), gy=dFdy(vU);
  if(tl<64.) a*=textureGrad(uTex,vec3(vU,tl),gx,gy).rgb; else if(tl<128.) a*=textureLod(uDyn,vec3(vU,tl-64.),0.).rgb;
  vec3 n=normalize(vN);
  float room=cuarto(vP.xz+n.xz*.13);
  float nl=dot(n,uSunDir), sh=1.;
  vec4 sp=uSVP*vec4(vP+n*.05,1.); vec3 sc=sp.xyz*.5+.5;
  if(nl>0.&&all(greaterThan(sc,vec3(0.)))&&all(lessThan(sc,vec3(1.)))){ vec4 k=vec4(-.8,-.3,.8,.3)*uShT; float z=sc.z-.0009; sh=(texture(uSh,vec3(sc.xy+k.xy,z))+texture(uSh,vec3(sc.xy+k.wx,z))+texture(uSh,vec3(sc.xy+k.zw,z))+texture(uSh,vec3(sc.xy+k.yz,z)))*.25; }
  float s=smoothstep(0.,.45,nl)*sh;
  vec3 L=vec3(0.);
  ivec2 lr=uLR[int(room+.5)]; for(int i=lr.x;i<lr.y;i++){ vec3 d=uLP[i].xyz-vP; float r=length(d); float k=max(0.,1.-r/uLP[i].w); L+=uLC[i].rgb*k*k*(.35+.65*max(0.,dot(n,d/r))); }
  float flag=0.; if((fl&1)!=0) flag=1.; else if((fl&2)!=0) flag=2.; else if((fl&8)!=0) flag=3.; else if((fl&16)!=0) flag=1.;
  if(uEsp>.5&&(fl&24)!=0){ /* reflejo: el punto se proyecta con la cámara espejada */
    vec4 h=uEVP*vec4(vP,1.); vec2 e=h.xy/h.w*.5+.5;
    if(uEsp>2.5){ if((fl&16)!=0){ a=textureLod(uETx,vU,0.).rgb; flag=4.; } }
    else if(uEsp<1.5&&(fl&16)!=0){ a=textureLod(uETx,e,0.).rgb; flag=4.; }
    else if(uEsp>1.5&&(fl&8)!=0){ e+=vec2(sin(vP.x*9.+uT*1.3+vP.z*4.),cos(vP.z*11.-uT*1.1))*.006; float k=1.-abs(normalize(uOjo-vP).y); a=mix(a,textureLod(uETx,e,0.).rgb,.22+.6*k*k); } }
  o0=vec4(a,(room+flag*16.)/255.); o1=vec4(n*.5+.5,s); o2=vec4(L*.5,vMx.x);
}`;

const SH_VS = `#version 300 es
precision highp float;${VTX}
out float vY; out vec3 vT; void main(){ vec3 w=mundo(); vY=w.y; vT=vec3(aU,aC.a*255.); gl_Position=uVP*vec4(w,1.); }`;
const SH_FS = `#version 300 es
precision highp float; in float vY; uniform float uClip; void main(){ if(vY>uClip) discard; }`;

const COMUN = `
uniform sampler2D uC,uN,uL,uD; uniform vec3 uCam,uCF,uCR,uCU; uniform vec2 uNF; uniform vec2 uRes; uniform float uMez;
struct G{ vec3 a; float room; float flag; vec3 n; float s; vec3 l; float id; vec3 p; float d; };
vec3 ray(vec2 c){ vec2 u=(c+.5)/uRes*2.-1.; return uCF+uCR*u.x+uCU*u.y; }
vec3 pos(ivec2 c,float d){ return uCam+ray(vec2(c))/mix(uNF.x,uNF.y,d); }
G lee(ivec2 c){ c=clamp(c,ivec2(0),ivec2(uRes)-1); G g; vec4 A=texelFetch(uC,c,0),B=texelFetch(uN,c,0),E=texelFetch(uL,c,0); g.d=texelFetch(uD,c,0).r;
  float k=floor(A.a*255.+.5); g.room=mod(k,16.); if(uMez>.5&&g.room<6.5) g.room=mod(g.room+uMez,7.); g.flag=floor(k/16.); g.a=A.rgb; g.n=normalize(B.xyz*2.-1.); g.s=B.a; g.l=E.rgb*2.; g.id=floor(E.a*255.+.5); g.p=pos(c,g.d); return g; }`;

const AO_FS = `#version 300 es
precision highp float; precision highp int;${COMUN}
uniform float uFocal; out vec4 o;
void main(){
  ivec2 c=ivec2(gl_FragCoord.xy)*3+1; float d=texelFetch(uD,c,0).r; if(d>=1.){ o=vec4(1.); return; }
  vec3 p=pos(c,d), n=normalize(texelFetch(uN,c,0).xyz*2.-1.);
  ivec2 q=ivec2(gl_FragCoord.xy)&3; float rot=float((q.x*5+q.y*3+q.x*q.y*7)&15)/16.*6.2831;
  float R=.55, pr=clamp(R*uFocal/distance(p,uCam),6.,140.), ac=0.;
  for(int i=0;i<7;i++){ float f=(float(i)+.6)/7., an=rot+float(i)*2.4; ivec2 s=c+ivec2(vec2(cos(an),sin(an))*pr*f); if(any(lessThan(s,ivec2(0)))||any(greaterThanEqual(s,ivec2(uRes)))) continue;
    float ds=texelFetch(uD,s,0).r; if(ds>=1.) continue; vec3 v=pos(s,ds)-p; float vv=dot(v,v); ac+=max(0.,dot(v,n)-.02)/(vv+.02)*max(0.,1.-vv/(R*R)); }
  o=vec4(clamp(1.-ac*.165,0.,1.));
}`;

/* ─────────── El dibujo ─────────── */
const DIB_FS = `#version 300 es
precision highp float; precision highp int;${COMUN}
uniform sampler2D uAO,uPaint; uniform float uPx0,uPx,uT,uFocal,uNight,uAll; uniform vec3 uAmb,uSun,uBg,uBg2; uniform sampler2D uRuido; uniform int uModo; uniform vec2 uProf; uniform vec2 uAnchor; uniform vec4 uKid;
out vec4 o;
float h1(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
vec2 h2(vec2 p){ return vec2(h1(p),h1(p+17.7)); }
/* ruido horneado en una textura: 128 celdas, 4 muestras por celda; el verde ya es la suma de octavas */
float vn(vec2 p){ return textureLod(uRuido,p/128.,0.).r; }
float fbm(vec2 p){ return textureLod(uRuido,p/128.,0.).g; }
float lum(vec3 c){ return dot(c,vec3(.3,.59,.11)); }
vec3 satu(vec3 c,float k){ return max(vec3(0.),mix(vec3(lum(c)),c,k)); }
vec2 sup(vec3 p,vec3 n){ vec3 a=abs(n); return a.y>.62?p.xz:(a.x>a.z?p.zy:p.xy); }
/* contorno: silueta, cambio de objeto y quiebre de plano */
vec2 borde(ivec2 c,G g,float w){
  if(g.d>=1.){ int r=max(1,int(w+.5)); float m=min(min(texelFetch(uD,min(c+ivec2(r,0),ivec2(uRes)-1),0).r,texelFetch(uD,max(c-ivec2(r,0),ivec2(0)),0).r),min(texelFetch(uD,min(c+ivec2(0,r),ivec2(uRes)-1),0).r,texelFetch(uD,max(c-ivec2(0,r),ivec2(0)),0).r)); return vec2(m<1.?1.:0.,0.); }
  float e=0.,q=0.; int r=max(1,int(w+.5)); float th=.035+distance(g.p,uCam)*.0022;
  for(int i=0;i<4;i++){ ivec2 k=clamp(c+(i==0?ivec2(r,0):i==1?ivec2(-r,0):i==2?ivec2(0,r):ivec2(0,-r)),ivec2(0),ivec2(uRes)-1);
    float d=texelFetch(uD,k,0).r; if(d>=1.){ e=1.; continue; }
    float id=floor(texelFetch(uL,k,0).a*255.+.5); bool ser=id>231.5&&g.id>231.5; /* dentro de un personaje la línea es más suave */
    if(abs(id-g.id)>.5) e=max(e,ser?.45:.92); if(ser) continue;
    vec3 n=texelFetch(uN,k,0).xyz*2.-1., v=pos(k,d)-g.p; if(min(abs(dot(v,g.n)),abs(dot(v,n)))>th) e=1.;
    q=max(q,smoothstep(.25,.6,1.-dot(g.n,n))); }
  return vec2(e,q);
}
vec3 fondo(vec3 dir){
  float y=dir.y; vec3 c=mix(uBg,uBg2,smoothstep(-.05,.75,y)); if(uModo<0) return c;
  if(y>.02){ vec2 q=dir.xz/(y+.12)*1.1; float n=fbm(q+uT*.012); float k=smoothstep(.52,.56,n)*smoothstep(.02,.16,y); c=mix(c,mix(vec3(1.),vec3(.36,.38,.62),uNight),k*mix(.75,.35,uNight));
    vec2 sq=floor(q*26.); float st=step(.985,h1(sq))*uNight*(1.-k); vec2 sf=fract(q*26.)-.5; c+=st*smoothstep(.28,.0,length(sf)); }
  return c;
}
void main(){
  ivec2 c=ivec2(gl_FragCoord.xy); G g=lee(c);
  float room=g.room; vec2 fc=gl_FragCoord.xy;
  if(uModo>0&&(room<7.5||g.d>=1.)){ /* capas del motor, sin estilos: las palancas de la sala de máquinas */
    if(g.d>=1.){ o=vec4(uModo==1?vec3(.98,.97,.94):vec3(.05,.07,.12),1.); return; }
    vec2 e=borde(c,g,1.2*uPx); vec3 k; float ao=texture(uAO,(vec2(c)+.5)/uRes).r;
    if(uModo==1) k=mix(vec3(.98,.97,.94),vec3(.10,.10,.18),max(e.x,e.y*.7));
    else if(uModo==2) k=g.n*.5+.5;
    else if(uModo==3){ float z=distance(g.p,uCam),q=clamp((z-uProf.x)/(uProf.y-uProf.x),0.,1.); k=.5+.5*cos(6.283*(q*.85+vec3(.0,.33,.60))); k*=.55+.45*fract(q*28.); }
    else if(uModo==4){ vec3 L=uAmb*mix(.25,1.,ao)+uSun*g.s+g.l; k=L*.62; }
    else if(uModo==5) k=g.a*(uAmb*mix(.42,1.,ao)+uSun*g.s+g.l);
    else if(uModo==6){ float r=room; k=.5+.42*cos(6.283*(r*.137+vec3(.05,.38,.71))); k*=.7+.3*g.n.y; k=mix(k,k*.35,e.x); }
    else { float i=g.id; k=.25+.75*vec3(h1(vec2(i,1.3)),h1(vec2(i,7.1)),h1(vec2(i,3.7))); k*=.72+.28*g.n.y; }
    o=vec4(clamp(k,0.,1.),1.); return; }
  /* depósito: todo el cuarto se muestrea en bloques */
  float bl=max(2.,floor(3.*uPx+.5)); vec2 cel=floor((fc-mod(uAnchor,bl))/bl);
  bool px=false;
  if(room==6.&&g.d<1.){ ivec2 cc=ivec2((cel+.5)*bl+mod(uAnchor,bl)); G k=lee(cc); if(k.room==6.&&k.d<1.){ g=k; c=cc; px=true; } }
  /* crayón y risografía: la línea tiembla */
  if(room==4.&&g.d<1.){ vec2 w=(vec2(vn(fc/(9.*uPx)),vn(fc/(9.*uPx)+40.))-.5)*2.6*uPx; ivec2 cc=c+ivec2(w); G k=lee(cc); if(k.d<1.&&k.room==4.){ g=k; c=cc; } }
  if(g.d>=1.){ vec3 b=fondo(normalize(ray(fc))); vec2 e=borde(c,g,1.*uPx); b=mix(b,vec3(.13,.13,.2),e.x*.75); o=vec4(b,1.); return; }
  float ao=1.; { vec2 u=(vec2(c)+.5)/uRes; vec2 t=3./uRes; ao=0.; for(int y=0;y<2;y++)for(int x=0;x<2;x++) ao+=texture(uAO,u+(vec2(x,y)*2.-1.)*t).r; ao*=.25; }
  vec3 L=uAmb*(.88+.12*g.n.y)*mix(.42,1.,ao)+uSun*g.s+g.l*mix(.6,1.,ao);
  float t=clamp(lum(L)/1.1,0.,1.25); vec3 tint=L/max(lum(L),.001);
  if(g.flag==1.){ L=vec3(1.12); t=1.; tint=vec3(1.); }
  float dist=distance(g.p,uCam), ppm=uFocal/uPx0/dist; float kz=exp2(floor(log2(max(ppm,1.)/62.)+.5));
  vec2 q=sup(g.p,g.n); vec3 col; vec3 a=g.a;
  if(g.flag==4.){ /* espejo: ya viene dibujado */ vec2 e=borde(c,g,1.2*uPx); float br=smoothstep(.06,.0,abs(fract((g.p.y+g.p.z*.6)*.9)-.5)); o=vec4(mix(a*.97+vec3(.01,.02,.03)+br*.05,vec3(.24,.17,.40),e.x),1.); return; }
  if(g.flag==2.){ /* corte de muro */ vec2 e=borde(c,g,1.*uPx); vec3 tp=mix(vec3(.19,.18,.23),vec3(.08,.08,.16),uNight); o=vec4(mix(tp,vec3(.09,.08,.12),e.x*.6),1.); return; }

  if(room<1.5){ /* jardín y hall: gouache */
    float n=fbm(q*2.6*kz), m=fbm(q*vec2(9.,3.)*kz+5.);
    float b=smoothstep(.60,.68,t+(n-.5)*.16), b2=smoothstep(.36,.46,t+(m-.5)*.12);
    vec3 A=a*(1.+(m-.5)*.16)*(1.+(n-.5)*.10);
    vec3 som=mix(vec3(.60,.62,.84),vec3(.74,.62,.70),room);
    float k=mix(t,mix(.30,mix(.70,1.04,b),b2),.8);
    col=satu(A,1.06)*mix(som,vec3(1.),clamp(k*1.05-.12,0.,1.))*tint*k*1.0;
    col=mix(col,A*L,uNight*.55);
    if(g.flag==3.){ float r=sin(q.x*7.+uT*.8+sin(q.y*5.+uT*.5)*1.4); col=mix(col,vec3(.86,.95,.95)*mix(1.,.45,uNight),smoothstep(.86,.93,r*vn(q*2.+uT*.1)*1.35)); }
    vec2 e=borde(c,g,1.15*uPx); float li=max(e.x*.86,e.y*.42)*(.75+.35*n);
    col=mix(col,a*vec3(.20,.16,.24)*mix(1.,.6,uNight),clamp(li,0.,1.));
  }
  else if(room<2.5){ /* taller: plano técnico sobre papel cuadriculado */
    float sa=max(a.r,max(a.g,a.b))-min(a.r,min(a.g,a.b));
    vec3 pap=vec3(.975,.985,.97); vec3 A=mix(mix(pap,a,.22),a,g.flag==1.?1.:smoothstep(.16,.34,sa)); 
    vec3 ink=vec3(.02,.27,.18); float d1=1.4/ppm;
    if(g.id<2.5){ vec2 f=abs(fract(q*4.+.5)-.5)/4., f5=abs(fract(q+.5)-.5); float l=max(step(f.x,d1*.45),step(f.y,d1*.45)), l5=max(step(f5.x,d1*.8),step(f5.y,d1*.8)); A=mix(A,vec3(.45,.74,.60),max(l*.33,l5*.72)); }
    float per=.092/kz, u1=(q.x+q.y)/per, u2=(q.x-q.y)/per;
    float w=.5*per; float ha=smoothstep(.36,.30,abs(fract(u1)-.5)*2.*1.0), hb=smoothstep(.36,.30,abs(fract(u2)-.5)*2.);
    float k1=smoothstep(.82,.74,t), k2=smoothstep(.44,.36,t);
    col=A*mix(vec3(1.),L*.92+.1,uNight*.8); col=mix(col,ink,(ha*k1*.42+hb*k2*.45)); col*=mix(vec3(1.),vec3(.88,.95,.93),k1);
    vec2 e=borde(c,g,1.25*uPx); col=mix(col,ink*mix(1.,.6,uNight),max(e.x,e.y*.72));
  }
  else if(room<3.5){ /* biblioteca: grabado iluminado a mano */
    vec3 pap=vec3(.965,.915,.80); vec3 ink=vec3(.20,.09,.08);
    float per=.074/kz; float cv=q.y+sin(q.x*3.1)*.03+(vn(q*3.)-.5)*.03; if(abs(g.n.y)>.62) cv=(q.x+q.y)*.7071+(vn(q*3.)-.5)*.03;
    float v=abs(fract(cv/per)-.5)*2.; float dk=clamp(1.05-t*(.55+.5*lum(a)),0.,.92);
    float aa=2.2/(per*ppm); float li=smoothstep(dk+aa*.5,dk-aa*.5,v)*smoothstep(.05,.14,dk);
    float v2=abs(fract((q.x-q.y)*.7071/per)-.5)*2.; float dk2=clamp(.62-t,0.,.6); li=max(li,smoothstep(dk2+aa*.5,dk2-aa*.5,v2)*smoothstep(.02,.1,dk2));
    vec3 A=mix(pap*mix(vec3(lum(a)*.7+.42),vec3(1.),.35),a*1.18,.62);
    col=A*mix(vec3(1.),L,.35+.5*uNight); col=mix(col,ink*mix(1.,.7,uNight),li*.80);
    col*=.95+.1*fbm(q*5.); vec2 e=borde(c,g,1.1*uPx); col=mix(col,ink*.8,max(e.x,e.y*.8));
  }
  else if(room<4.5){ /* cuarto de los chicos: libro para colorear; el color aparece por donde pasás */
    vec2 pu=(g.p.xz-g.n.xz*.1-uKid.xy)/(uKid.zw-uKid.xy); float mk=max(uAll,texture(uPaint,pu).r);
    float st=vn(vec2((q.x+q.y)*3.2,(q.x-q.y)*30.)*kz), gr=vn(q*62.*kz), ed=fbm(q*3.);
    float cu=smoothstep(.30,.58,mk+(ed-.5)*.5);
    float wax=smoothstep(.16,.52,st*.62+gr*.5); vec3 pap=vec3(.995,.985,.965);
    vec3 A=satu(a,1.15); vec3 cr=mix(mix(A,pap,.62),A*(.96+.1*st),wax);
    float k1=smoothstep(.80,.62,t); float s2=vn(vec2((q.x-q.y)*3.,(q.x+q.y)*26.)*kz); cr=mix(cr,cr*vec3(.66,.60,.86),k1*smoothstep(.25,.6,s2+k1*.25));
    vec3 bl0=mix(pap,vec3(.86,.85,.93),k1*.75*smoothstep(.35,.7,s2+.1));
    col=mix(bl0,cr,cu)*mix(vec3(1.),L,uNight*.8);
    vec2 e=borde(c,g,1.7*uPx); float bk=.72+.4*vn(fc/(2.4*uPx)); col=mix(col,vec3(.24,.17,.40)*mix(1.,.7,uNight),clamp(max(e.x,e.y*.75)*bk,0.,1.));
  }
  else if(room<5.5){ /* ocio: risografía a tres tintas, corrida de registro */
    G k=lee(c+ivec2(vec2(2.2,-1.6)*uPx)); vec3 A=(k.room==5.&&k.d<1.)?k.a:a; if(g.flag==1.) A=a;
    vec2 s=(fc-uAnchor)/uPx; float an=.42; mat2 R=mat2(cos(an),sin(an),-sin(an),cos(an)); vec2 p=R*s/5.6; vec2 f=fract(p)-.5; float dd=length(f);
    float dk=clamp(1.12-t*1.05,0.,1.); float dot_=smoothstep(.06,-.06,dd-sqrt(dk)*.60);
    vec2 p2=mat2(cos(1.2),sin(1.2),-sin(1.2),cos(1.2))*s/5.6; float d3=length(fract(p2)-.5); float pk=smoothstep(.07,-.05,d3-sqrt(clamp(t-.72,0.,1.))*.52);
    vec3 S=mix(vec3(.20,.09,.36),vec3(.09,.05,.24),uNight);
    col=satu(A,1.12)*mix(vec3(1.),tint*mix(1.,clamp(t+.25,0.,1.1),uNight),.65); vec3 os=mix(S,col*vec3(.42,.28,.62),.30);
    if(g.flag!=1.){ col=mix(col,os,dot_*.88); col=mix(col,mix(col,vec3(1.,.45,.34),.55),pk*.38*(1.-dot_)); }
    col*=.94+.12*h1(floor(s*1.2)); vec2 e=borde(c,g,1.5*uPx); col=mix(col,vec3(.12,.05,.25),max(e.x,e.y*.55));
  }
  else if(room<6.5){ /* descargas: píxeles y tramado ordenado */
    vec3 A=satu(a,1.12)*mix(L,vec3(lum(L)),.3); ivec2 b=ivec2(mod(cel,4.));
    int bx=b.x,by=b.y; int v=((bx^by)&1)*8+(by&1)*4*0; float m[16]=float[16](0.,8.,2.,10.,12.,4.,14.,6.,3.,11.,1.,9.,15.,7.,13.,5.); float th=(m[by*4+bx]+.5)/16.-.5;
    float N=6.; col=floor(pow(clamp(A,0.,1.),vec3(.85))*N+.5+th*.92)/N; col=pow(clamp(col,0.,1.),vec3(1./.85));
    if(px){ vec2 e=borde(c,g,bl); col=mix(col,vec3(.07,.09,.20),step(.5,e.x)*.95); if(e.x<.5&&e.y>.5) col=mix(col,min(col*1.35+.06,vec3(1.)),.65); }
  }
  else if(room>7.5){ /* sala de máquinas: plano sobre azul */
    vec3 az=vec3(.055,.17,.34); vec2 e=borde(c,g,1.3*uPx); float w=1.2/ppm; vec2 f=abs(fract(q*2.+.5)-.5)/2., f5=abs(fract(q*.5+.5)-.5)*2.; float gr=max(step(f.x,w*.5),step(f.y,w*.5))*.16+max(step(f5.x,w),step(f5.y,w))*.22;
    float sa=max(a.r,max(a.g,a.b))-min(a.r,min(a.g,a.b)); col=mix(az*(.55+t*.95),a*(.35+.75*t),g.flag==1.?1.:g.id<2.5?.10:mix(.22,.72,smoothstep(.28,.55,sa))); if(g.flag==1.) col=a; if(g.id<2.5) col+=vec3(.45,.75,1.)*gr;
    float ht=abs(fract((q.x-q.y)*9.*kz)-.5)*2.; if(g.flag!=1.) col+=vec3(.3,.55,.85)*.16*smoothstep(.25,.1,ht)*smoothstep(.5,.2,t); col=mix(col,vec3(.80,.93,1.),max(e.x*.95,e.y*.65));
  }
  else { /* capilla: vitral */
    float sc=g.id<2.5?1.9:(g.flag==1.?0.:4.2); bool ob=g.id>2.5; vec2 e=borde(c,g,(ob?1.2:1.8)*uPx); col=satu(a,1.2)*L; if(g.flag==1.) col=a*1.08;
    if(sc>0.){ vec2 p=q*sc; vec2 ip=floor(p); float d1=9.,d2=9.; vec2 id=vec2(0.); for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){ vec2 b=ip+vec2(x,y); vec2 r=b+.5+(h2(b)-.5)*.75; float d=length(p-r); if(d<d1){ d2=d1; d1=d; id=b; } else if(d<d2) d2=d; }
      float r=h1(id+3.3); vec3 hu=mix(vec3(1.18,.92,.86),vec3(.82,1.0,1.2),step(.5,r)); col*=mix(vec3(1.),hu,.6)*(.74+.55*h1(id+9.1)); col*=1.+.22*smoothstep(.5,0.,d1);
      float w=1.5/(ppm/sc); if(ob) col=mix(col,satu(a,1.2)*L,.62); /* los objetos: esmalte, sin plomo encima */ else col=mix(col,vec3(.06,.05,.08),smoothstep(w*1.35,w*.7,d2-d1)); }
    col=mix(col,vec3(.05,.04,.07),max(e.x,e.y));
  }
  o=vec4(clamp(col,0.,1.),1.);
}`;

const OUT_FS = `#version 300 es
precision highp float; uniform sampler2D uC; uniform vec2 uRes,uOut; uniform float uT,uFade; uniform vec3 uFadeC; out vec4 o;
float h1(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float L(vec3 c){ return dot(c,vec3(.3,.59,.11)); }
void main(){ vec2 u=gl_FragCoord.xy/uOut, t=1./uRes; vec3 m=texture(uC,u).rgb;
  vec3 a=texture(uC,u+vec2(-1,-1)*t).rgb,b=texture(uC,u+vec2(1,-1)*t).rgb,c=texture(uC,u+vec2(-1,1)*t).rgb,d=texture(uC,u+vec2(1,1)*t).rgb;
  if(uRes.x>uOut.x*1.4){ m=(texture(uC,u+vec2(-.5,-.5)*t).rgb+texture(uC,u+vec2(.5,-.5)*t).rgb+texture(uC,u+vec2(-.5,.5)*t).rgb+texture(uC,u+vec2(.5,.5)*t).rgb)*.25; }
  else { float la=L(a),lb=L(b),lc=L(c),ld=L(d),lm=L(m),mn=min(lm,min(min(la,lb),min(lc,ld))),mx=max(lm,max(max(la,lb),max(lc,ld)));
    if(mx-mn>.08){ vec2 r=vec2(-((la+lb)-(lc+ld)),(la+lc)-(lb+ld)); float k=1./(min(abs(r.x),abs(r.y))+max((la+lb+lc+ld)*.03,.008)); r=clamp(r*k,-6.,6.)*t; vec3 A=.5*(texture(uC,u+r*(1./3.-.5)).rgb+texture(uC,u+r*(2./3.-.5)).rgb); vec3 B=A*.5+.25*(texture(uC,u-r*.5).rgb+texture(uC,u+r*.5).rgb); float lB=L(B); m=(lB<mn||lB>mx)?A:B; } }
  m+=(h1(gl_FragCoord.xy+.5)-.5)*.022; vec2 v=u-.5; m*=1.-dot(v,v)*.22; o=vec4(mix(m,uFadeC,uFade),1.); }`;

export class Motor {
  constructor(canvas, { capas, movil }) {
    const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance', preserveDrawingBuffer: false });
    if (!gl) throw new Error('sin-webgl2');
    this.gl = gl; this.cv = canvas; this.movil = movil; this.q = movil ? 1 : 1; this.shN = movil ? 1024 : 2048;
    this.p = { geo: this.prog(GEO_VS, GEO_FS(false)), geoC: this.prog(GEO_VS, GEO_FS(true)), sh: this.prog(SH_VS, SH_FS), ao: this.prog(VS_FULL, AO_FS), dib: this.prog(VS_FULL, DIB_FS), out: this.prog(VS_FULL, OUT_FS) };
    this.vao0 = gl.createVertexArray();
    this.fbS = gl.createFramebuffer(); this.txS = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, this.txS);
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, this.shN, this.shN); this.par(gl.TEXTURE_2D, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbS); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, this.txS, 0); gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE);
    this.cargar(capas); this.pinta = gl.createTexture(); this.W = 0; this.H = 0; this.hornear();
  }
  hornear() {
    const gl = this.gl, C = 128, K = 4, N = C * K, base = new Float32Array(C * C), d = new Uint8Array(N * N * 4); for (let i = 0; i < base.length; i++) base[i] = Math.random();
    const vn = (x, y) => { let i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j; f = f * f * (3 - 2 * f); g = g * g * (3 - 2 * g); const b = (a, c) => base[(((c % C) + C) % C) * C + (((a % C) + C) % C)]; return (b(i, j) * (1 - f) + b(i + 1, j) * f) * (1 - g) + (b(i, j + 1) * (1 - f) + b(i + 1, j + 1) * f) * g; };
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const u = x / K, v = y / K, k = (y * N + x) * 4, a = vn(u, v); d[k] = a * 255; d[k + 1] = (a * 0.55 + vn(u * 2 + 31, v * 2 + 7) * 0.29 + vn(u * 4 + 11, v * 4 + 53) * 0.16) * 255; }
    this.ruido = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.bindTexture(gl.TEXTURE_2D, this.ruido); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, N, N, 0, gl.RGBA, gl.UNSIGNED_BYTE, d); this.par(gl.TEXTURE_2D, gl.LINEAR, gl.REPEAT);
  }
  prog(v, f) {
    const gl = this.gl, p = gl.createProgram();
    for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(o)); gl.attachShader(p, o); }
    gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(gl.getProgramInfoLog(p));
    const u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i); u[a.name.replace('[0]', '')] = gl.getUniformLocation(p, a.name); }
    return { p, u };
  }
  par(t, f, w) { const gl = this.gl; gl.texParameteri(t, gl.TEXTURE_MIN_FILTER, f); gl.texParameteri(t, gl.TEXTURE_MAG_FILTER, f === gl.LINEAR_MIPMAP_LINEAR ? gl.LINEAR : f); gl.texParameteri(t, gl.TEXTURE_WRAP_S, w || gl.CLAMP_TO_EDGE); gl.texParameteri(t, gl.TEXTURE_WRAP_T, w || gl.CLAMP_TO_EDGE); }
  cargar({ fijas, vivas }) {
    const gl = this.gl; gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    const N = fijas[0].width; this.tx = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.tx); gl.texStorage3D(gl.TEXTURE_2D_ARRAY, Math.log2(N) + 1, gl.RGBA8, N, N, fijas.length);
    fijas.forEach((c, i) => gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, i, N, N, 1, gl.RGBA, gl.UNSIGNED_BYTE, c)); gl.generateMipmap(gl.TEXTURE_2D_ARRAY); this.par(gl.TEXTURE_2D_ARRAY, gl.LINEAR_MIPMAP_LINEAR, gl.REPEAT);
    const an = gl.getExtension('EXT_texture_filter_anisotropic'); if (an) gl.texParameterf(gl.TEXTURE_2D_ARRAY, an.TEXTURE_MAX_ANISOTROPY_EXT, 4);
    const V = vivas[0].width; this.dy = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.dy); gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 1, gl.RGBA8, V, V, vivas.length); this.par(gl.TEXTURE_2D_ARRAY, gl.LINEAR);
    vivas.forEach((c, i) => this.viva(i, c));
  }
  repintar(fijas) { const gl = this.gl, N = fijas[0].width; gl.activeTexture(gl.TEXTURE0); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.tx); fijas.forEach((c, i) => gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, i, N, N, 1, gl.RGBA, gl.UNSIGNED_BYTE, c)); gl.generateMipmap(gl.TEXTURE_2D_ARRAY); }
  viva(i, c) { const gl = this.gl; gl.activeTexture(gl.TEXTURE0); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.dy); gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, i, c.width, c.width, 1, gl.RGBA, gl.UNSIGNED_BYTE, c); }
  mascara(data, w, h) { const gl = this.gl; gl.activeTexture(gl.TEXTURE0); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.bindTexture(gl.TEXTURE_2D, this.pinta); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, w, h, 0, gl.RED, gl.UNSIGNED_BYTE, data); this.par(gl.TEXTURE_2D, gl.LINEAR); }
  malla(m) {
    const gl = this.gl, { buf, idx, big } = m.pack(), vao = gl.createVertexArray(); gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, buf, gl.STATIC_DRAW); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW);
    [[3, gl.FLOAT, false, 0], [3, gl.FLOAT, false, 12], [2, gl.FLOAT, false, 24], [4, gl.UNSIGNED_BYTE, true, 32], [4, gl.UNSIGNED_BYTE, true, 36]].forEach(([n, t, nm, o], i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, t, nm, 40, o); });
    gl.bindVertexArray(null); return { vao, n: idx.length, t: big ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT };
  }
  medidas() {
    const gl = this.gl, r = this.cv.getBoundingClientRect(), dpr = Math.min(window.devicePixelRatio || 1, 2);
    const ow = Math.max(2, Math.round(r.width * dpr)), oh = Math.max(2, Math.round(r.height * dpr));
    const area = r.width * r.height || 1; /* q lo regula `regular()` según lo que tarda la placa */
    const max = Math.min(this.movil ? 1.6 : 2, Math.sqrt((this.movil ? 1.5e6 : 5.2e6) / area)), esc = Math.min(max, this.q); this.topeQ = max;
    const w = Math.max(2, Math.round(r.width * esc)), h = Math.max(2, Math.round(r.height * esc));
    if (this.cv.width !== ow || this.cv.height !== oh) { this.cv.width = ow; this.cv.height = oh; }
    this.css = [r.width || 1, r.height || 1]; if (w === this.W && h === this.H) return; this.W = w; this.H = h;
    this.soltar(this.A); this.A = this.conjunto(w, h); this.soltar(this.B); this.B = null; /* el del reflejo se crea cuando hace falta */
  }
  soltar(c) { if (!c) return; c.tg.forEach((t) => this.gl.deleteTexture(t)); [c.fbG, c.fbA, c.fbD].forEach((f) => this.gl.deleteFramebuffer(f)); }
  conjunto(w, h) {
    const gl = this.gl, mk = (fmt, W, H, f = gl.NEAREST) => { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, fmt, W, H); this.par(gl.TEXTURE_2D, f); return t; };
    const fb = (cs, d) => { const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); cs.forEach((t, i) => gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.TEXTURE_2D, t, 0)); if (d) gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, d, 0); gl.drawBuffers(cs.map((_, i) => gl.COLOR_ATTACHMENT0 + i)); return f; };
    const a = mk(gl.RGBA8, w, h), b = mk(gl.RGBA8, w, h), c = mk(gl.RGBA8, w, h), d = mk(gl.DEPTH_COMPONENT24, w, h), ao = mk(gl.R8, Math.ceil(w / 3), Math.ceil(h / 3), gl.LINEAR), di = mk(gl.RGBA8, w, h, gl.LINEAR);
    return { W: w, H: h, tg: [a, b, c, d, ao, di], fbG: fb([a, b, c], d), fbA: fb([ao]), fbD: fb([di]) };
  }
  /* Mide lo que tarda la GPU y ajusta la resolución interna para quedar cerca de 13 ms por cuadro. */
  reloj(ini) {
    const gl = this.gl; if (this.ext === undefined) this.ext = gl.getExtension('EXT_disjoint_timer_query_webgl2') || null; if (!this.ext) return;
    if (ini) { if (this.cons) { if (gl.getQueryParameter(this.cons, gl.QUERY_RESULT_AVAILABLE)) { if (!gl.getParameter(this.ext.GPU_DISJOINT_EXT)) this.regular(gl.getQueryParameter(this.cons, gl.QUERY_RESULT) / 1e6); gl.deleteQuery(this.cons); this.cons = null; } else return; } this.cons = gl.createQuery(); gl.beginQuery(this.ext.TIME_ELAPSED_EXT, this.cons); this.mide = true; }
    else if (this.mide) { gl.endQuery(this.ext.TIME_ELAPSED_EXT); this.mide = false; }
  }
  regular(ms) {
    this.ms = this.ms ? this.ms * 0.8 + ms * 0.2 : ms; this.nm = (this.nm || 0) + 1; if (this.nm < 14) return; const q = Math.min(this.q, this.topeQ || 1);
    if (this.ms > 19 || (this.ms < 8 && q < this.topeQ - 0.02)) { this.q = Math.max(0.6, Math.min(this.topeQ, q * Math.max(0.72, Math.min(1.3, Math.sqrt(13 / this.ms))))); this.nm = 0; this.ms = 0; } else this.nm = 14;
  }
  lote(P, items, sombra, corta, refl) {
    const gl = this.gl; for (const it of items) {
      if (it.oculto || (sombra ? it.sinSombra : it.soloSombra && !refl)) continue; if (!sombra && !refl && corta !== (it.clip < 99)) continue;
      gl.uniformMatrix4fv(P.u.uM, false, it.m || ID); gl.uniform1f(P.u.uCut, it.corte === undefined ? 99 : it.corte); gl.uniform1f(P.u.uClip, it.clip === undefined ? 99 : it.clip);
      if (P.u.uTint) gl.uniform3fv(P.u.uTint, it.tinte || UNO);
      gl.bindVertexArray(it.g.vao); gl.drawElements(gl.TRIANGLES, it.g.n, it.g.t, 0); this.ndib++; this.ntri += it.g.n / 3;
    }
  }
  tex(P, n, u, t, tipo) { const gl = this.gl; gl.activeTexture(gl.TEXTURE0 + u); gl.bindTexture(tipo || gl.TEXTURE_2D, t); gl.uniform1i(P.u[n], u); }
  dibujar(e, items) {
    const gl = this.gl, sd = e.sol, casa = e.pantalla ? e.pantalla.items : items; let P; this.reloj(true); this.ndib = 0; this.ntri = 0;
    gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); this.par2 = (this.par2 || 0) + 1;
    if (!this.SVP || this.par2 % (this.q <= 0.61 ? 4 : 2) === 0) { /* sombras cuadro por medio, o uno de cada cuatro si la placa no da más */
      P = this.p.sh; gl.useProgram(P.p); gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbS); gl.viewport(0, 0, this.shN, this.shN); gl.clear(gl.DEPTH_BUFFER_BIT);
      const c = e.centro, ex = e.radio, V = M.look([c[0] + sd[0] * 40, sd[1] * 40, c[2] + sd[2] * 40], [c[0], 0, c[2]], [0, 0, -1]); this.SVP = M.mul(M.ortho(-ex, ex, -ex, ex, 5, 80), V);
      gl.uniformMatrix4fv(P.u.uVP, false, this.SVP); gl.uniform1f(P.u.uT, e.t); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.5, 2); this.lote(P, casa, true); gl.disable(gl.POLYGON_OFFSET_FILL);
    }
    if (e.pantalla) { if (!this.B) this.B = this.conjunto(Math.ceil(this.W * 0.6), Math.ceil(this.H * 0.6)); if (this.par2 & 1 || !e.pantalla.hecho) this.escena({ ...e, ...e.pantalla }, casa, this.B, false); }
    else if (e.reflejo) { if (!this.B) this.B = this.conjunto(Math.ceil(this.W * 0.6), Math.ceil(this.H * 0.6)); this.escena({ ...e, ...e.reflejo }, items, this.B, true); }
    this.escena(e, items, this.A, false);
    P = this.p.out; gl.useProgram(P.p); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, this.cv.width, this.cv.height); this.tex(P, 'uC', 0, this.A.tg[5]); gl.uniform2f(P.u.uRes, this.W, this.H); gl.uniform2f(P.u.uOut, this.cv.width, this.cv.height); gl.uniform1f(P.u.uFade, e.velo || 0); gl.uniform3fv(P.u.uFadeC, e.bg); gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.bindVertexArray(null); this.reloj(false);
  }
  /* geometría + oclusión + dibujo, sobre un conjunto de texturas. Con `refl` es la pasada del espejo. */
  escena(e, items, C, refl) {
    const gl = this.gl, { W, H, tg } = C; let P;
    gl.enable(gl.DEPTH_TEST); gl.bindFramebuffer(gl.FRAMEBUFFER, C.fbG); gl.viewport(0, 0, W, H); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.enable(gl.CULL_FACE);
    const esp = refl || C === this.B ? null : e.pantalla ? { tipo: 3, VP: ID } : e.reflejo || null;
    for (const corta of refl ? [true] : [false, true]) { if (corta && !refl && !items.some((i) => i.clip < 99)) break;
      P = corta ? this.p.geoC : this.p.geo; gl.useProgram(P.p); this.tex(P, 'uTex', 0, this.tx, gl.TEXTURE_2D_ARRAY); this.tex(P, 'uDyn', 1, this.dy, gl.TEXTURE_2D_ARRAY); this.tex(P, 'uSh', 2, this.txS); this.tex(P, 'uETx', 3, esp ? this.B.tg[5] : this.ruido);
      gl.uniformMatrix4fv(P.u.uVP, false, e.VP); gl.uniformMatrix4fv(P.u.uSVP, false, this.SVP); gl.uniform3fv(P.u.uSunDir, e.sol); gl.uniform1f(P.u.uShT, 1 / this.shN); gl.uniform1f(P.u.uT, e.t); gl.uniform4fv(P.u.uRooms, e.cuartos);
      gl.uniform1f(P.u.uEsp, esp ? esp.tipo : 0); gl.uniformMatrix4fv(P.u.uEVP, false, esp ? esp.VP : ID); gl.uniform3fv(P.u.uOjo, e.cam); if (P.u.uPlano) gl.uniform4fv(P.u.uPlano, refl ? e.plano : [0, 0, 0, 1]);
      gl.uniform4fv(P.u.uLP, e.lp); gl.uniform4fv(P.u.uLC, e.lc); gl.uniform2iv(P.u.uLR, e.lr); this.lote(P, items, false, corta, refl); }
    gl.disable(gl.CULL_FACE); gl.bindVertexArray(this.vao0); gl.disable(gl.DEPTH_TEST);
    const comun = (P) => { gl.useProgram(P.p); this.tex(P, 'uC', 0, tg[0]); this.tex(P, 'uN', 1, tg[1]); this.tex(P, 'uL', 2, tg[2]); this.tex(P, 'uD', 3, tg[3]); gl.uniform3fv(P.u.uCF, e.eje.f); gl.uniform3fv(P.u.uCR, e.eje.r); gl.uniform3fv(P.u.uCU, e.eje.u); gl.uniform2f(P.u.uNF, 1 / e.eje.n, 1 / e.eje.l); gl.uniform2f(P.u.uRes, W, H); gl.uniform3fv(P.u.uCam, e.cam); gl.uniform1f(P.u.uFocal, H / 2 / Math.tan(e.fov / 2)); };
    P = this.p.ao; gl.bindFramebuffer(gl.FRAMEBUFFER, C.fbA); gl.viewport(0, 0, Math.ceil(W / 3), Math.ceil(H / 3)); comun(P); gl.drawArrays(gl.TRIANGLES, 0, 3);
    P = this.p.dib; gl.bindFramebuffer(gl.FRAMEBUFFER, C.fbD); gl.viewport(0, 0, W, H); comun(P); this.tex(P, 'uAO', 4, tg[4]); this.tex(P, 'uPaint', 5, this.pinta); this.tex(P, 'uRuido', 6, this.ruido);
    const px = W / this.css[0]; gl.uniform1f(P.u.uPx0, px); gl.uniform1f(P.u.uPx, px * e.trazo); gl.uniform1f(P.u.uT, e.t); gl.uniform1f(P.u.uNight, e.noche); gl.uniform1f(P.u.uAll, e.mezcla ? 1 : e.todo); gl.uniform1f(P.u.uMez, e.mezcla || 0); gl.uniform1i(P.u.uModo, e.modo || 0); gl.uniform2f(P.u.uProf, e.prof ? e.prof[0] : 20, e.prof ? e.prof[1] : 60); gl.uniform3fv(P.u.uAmb, e.amb); gl.uniform3fv(P.u.uSun, e.solC); gl.uniform3fv(P.u.uBg, e.bg); gl.uniform3fv(P.u.uBg2, e.bg2); gl.uniform4fv(P.u.uKid, e.chicos);
    const an = M.pt(e.VP, [0, 0, 0]); gl.uniform2f(P.u.uAnchor, e.fpv ? 0 : (an[0] * 0.5 + 0.5) * W, e.fpv ? 0 : (an[1] * 0.5 + 0.5) * H); gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
}
const ID = M.id(), UNO = [1, 1, 1];
