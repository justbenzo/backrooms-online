// WebGL2. Light is baked per light into packed textures when a room loads, then mixed every frame,
// so flicker is free. Everything is computed at art resolution and scaled by a whole number.
(function (g) {
  const H = g.HUM, N = H.MAXL;
  const VS = `#version 300 es
void main(){ vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2); gl_Position=vec4(p*2.-1.,0,1); }`;
  const HEAD = `#version 300 es
precision highp float; precision highp int; precision highp sampler2D;
#define NL ${N}
`;
  const LIGHT = `
uniform vec4 uLp[NL]; uniform vec4 uLs[NL]; uniform vec3 uLd[NL]; uniform int uN;
float lit1(int i, vec3 P, vec3 n, vec3 S){
  vec3 d=S-P; float r2=dot(d,d), r=sqrt(r2); vec3 l=d/r; float nd=n.z>.99?max(dot(n,l),0.):max((dot(n,l)+.22)/1.22,0.);
  float lobe=dot(uLd[i],uLd[i])<.5?1.:max(dot(-l,uLd[i]),0.); float w=max(1.-pow(r/uLs[i].z,4.),0.);
  return nd*lobe*w*w*uLs[i].w/(r2+.6); }`;

  const BAKE = HEAD + `uniform sampler2D tP,tH,tQ; uniform int uBase; uniform vec2 uG; out vec4 o;` + LIGHT + `
float hash(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
float vis(vec3 P, vec3 S, float j){
  vec3 d=S-P; float tm=1.; if(d.z>0.) tm=min(1.,(5.1-P.z)/d.z);
  float len=length(d.xy)*tm; int n=int(clamp(len*7.,6.,46.)); float st=tm/float(n);
  for(int k=0;k<n;k++){ float t=(float(k)+j)*st; vec3 q=P+d*t; ivec2 c=ivec2(floor(q.xy*${H.SUB}.)); if(c.x<0||c.y<0||c.x>=int(uG.x)||c.y>=int(uG.y)) continue;
    vec3 h=texelFetch(tH,c,0).rgb*5.1; if((q.z<h.r-.01&&q.z>h.g+.01)||q.z<h.b-2.5-.02) return 0.; }
  return 1.; }
void main(){ ivec2 w=ivec2(gl_FragCoord.xy); vec4 p=texelFetch(tP,w,0); o=vec4(0); int c=int(p.w+.5)&127; if(c>=64||(c&8)>0) return;
  int f=c&3; vec3 n=f==0?vec3(0,0,1):f==1?vec3(1,0,0):vec3(0,1,0); if(f==3) n=normalize(texelFetch(tQ,w,0).xyz*255.-128.); vec3 P=p.xyz+n*(f==3?.16:.045); vec4 r=vec4(0);
  for(int k=0;k<4;k++){ int i=uBase+k; if(i>=uN) break; vec3 L=uLp[i].xyz; if(distance(L,P)>uLs[i].z) continue; float s=0.;
    for(int a=0;a<20;a++){ float q=float(a); vec2 u=vec2(fract(q*.618+hash(vec2(w))),(q+.5)/20.)*2.-1.; vec3 S=L+vec3(u*uLs[i].xy,0.); float e=lit1(i,P,n,S); if(e>.0005) s+=e*vis(P,S,hash(vec2(w)+q)); }
    r[k]=sqrt(clamp(s/20./4.,0.,1.)); } o=r; }`;

  const MAIN = HEAD + `uniform sampler2D tA,tP,tM,tL0,tL1,tL2,tL3,tHC,tHN,tR; uniform vec4 uView,uTorch; uniform ivec2 uCam,uRes,uSize; uniform float uT,uWz,uStir; uniform vec3 uLc[NL],uAmb,uVoid,uWater;
uniform float uVis[NL],uEm[NL+1]; uniform vec3 uHero; uniform ivec4 uCell; uniform ivec2 uSpr; uniform ivec2 uMark; uniform ivec2 uHot; uniform int uSky; uniform vec3 uS0,uS1,uS2; uniform vec4 uSight,uBeast; uniform vec3 uMurk; uniform vec2 uLand; uniform vec3 uTint; uniform float uRide; out vec4 o;` + LIGHT + `
const int B[16]=int[16](0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5);
float bay(ivec2 w){ return (float(B[(w.x&3)+(w.y&3)*4])+.5)/16.; }
vec3 lin(vec3 c){ return c*c*(c*.305+.695); }
float hs(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
float vn(vec2 p){ vec2 i=floor(p), f=p-i; f=f*f*(3.-2.*f); return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+vec2(1,1)),f.x),f.y); }
// what is behind the room: nothing, a day sky full of cloud, or dusk
vec3 sky(ivec2 v){ if(uSky==0) return uVoid; float h=float(v.y)/float(uRes.y), b=bay(v)-.5; vec2 p=vec2(v);
  vec3 c=mix(uS0,uS1,floor(clamp(h+b*.09,0.,1.)*14.)/14.);
  if(uSky==1) for(int k=0;k<2;k++){ float q=float(k), s=k==0?1.:1.9; vec2 u=(p+vec2(uT*(2.+q*4.)+q*331.,q*97.))/vec2(96.,38.)*(2./s)/2.; float n=vn(u)*.56+vn(u*2.3+7.)*.28+vn(u*5.1+3.)*.16, up=vn(u+vec2(0.,-.16))*.56+vn((u+vec2(0.,-.16))*2.3+7.)*.28+vn((u+vec2(0.,-.16))*5.1+3.)*.16;
    float e=n-.60+.10*h*q+b*.03; if(e>0.) c=mix(c,mix(uS2*.80+uS1*.12,uS2,step(.0,n-up+.015+b*.03)),k==0?.62:.95); }
  if(uSky==2){ vec2 sc=vec2(.085,.40)*vec2(uRes), sd=p-sc; float sr=length(sd)/30.; if(sr<1.&&!(sd.y>4.&&mod(sd.y,7.)<2.+sd.y*.09)) c=mix(uS2*1.1,vec3(1.,.86,.58),clamp(.9-(sd.y+30.)/60.+b*.2,0.,1.)); else c+=uS2*.22*exp(-max(sr-1.,0.)*1.1)*(1.+b*.5); float st=hs(floor(p/2.)+.5); if(st>.9972&&h<.55&&(v.x&1)==0&&(v.y&1)==0) c+=uS2*(.5+.5*sin(uT*1.3+st*9000.))*(1.-h*1.8); float n=vn(vec2(p.x/150.+uT*.012,p.y/13.)); c=mix(c,uS2,.16*smoothstep(.50,.74,n+b*.10)*smoothstep(.15,.7,h)); }
  return c; }
bool inb(ivec2 w){ return w.x>=0&&w.y>=0&&w.x<uSize.x&&w.y<uSize.y; }
float cap(vec3 P, vec3 L){ vec2 d=L.xy-P.xy; float t=clamp(dot(uHero.xy-P.xy,d)/max(dot(d,d),1e-3),0.,1.); float z=mix(P.z,L.z,t), m=length(P.xy+d*t-uHero.xy), sf=.10+t*.9;
  float v=1.-smoothstep(.20-sf*.2,.24+sf,m); return 1.-.82*v*smoothstep(uHero.z+2.5,uHero.z+1.7,z)*step(uHero.z-.3,z); }
vec3 band(vec3 L, ivec2 w){ float m=max(max(L.r,L.g),L.b)+1e-5, s=sqrt(m); const float Q=11.; float q=floor(s*Q+.12+.76*bay(w))/Q; return L*(q*q/m); }
float caus(vec2 p){ float t=uT*.55; vec2 q=p; float c=0.; for(int i=0;i<3;i++){ q+=vec2(sin(q.y*1.9+t+float(i)*1.7),cos(q.x*1.7-t*1.1+float(i)))*.42; c+=1.-abs(sin(q.x*2.3+q.y*1.3+float(i)*2.1)); } return pow(c/3.,5.); }
// tR holds how far you can see on each of 512 bearings: r past head height, g past the waist. uView: strength, aim, -, -. uTorch: aim, power, reach, half angle
float past(vec2 d, int ch){ float a=atan(d.y,d.x)/6.2831853*${H.grid.RAYS}., r=length(d), s=0.; for(int k=-1;k<=1;k++){ int i=int(floor(a+float(k)*.8+.5)); i=(i+${H.grid.RAYS * 4})%${H.grid.RAYS}; s+=1.-smoothstep(.30,.62,r-texelFetch(tR,ivec2(i,0),0)[ch]); } return s/3.; }
float turned(vec2 d, float aim){ float a=abs(atan(d.y,d.x)-aim); return min(a,abs(6.2831853-a)); }
float seen(vec2 P){ vec2 d=P-uHero.xy; float r=length(d); if(r<.6) return 1.; float back=1.-smoothstep(1.35,2.05,turned(d,uView.y)); return past(d,0)*(1.-(1.-back)*smoothstep(1.2,3.,r)*.55); }
vec3 beam(vec3 P, int f){ vec2 d=P.xy-uHero.xy; float r=length(d); if(r>uTorch.z||r<.05) return vec3(0); float a=turned(d,uTorch.x), e=1.-smoothstep(uTorch.w*.62,uTorch.w,a), hot=1.-smoothstep(0.,uTorch.w*.5,a), w=1.-r/uTorch.z; vec2 u=d/r;
  float nd=f==0?.85:f==3?.62:f==1?max(-u.x,0.)+.06:max(-u.y,0.)+.06; return vec3(1.,.94,.80)*uTorch.y*(e*(.75+.8*hot)*w*w*nd*smoothstep(.25,1.3,r)*past(d,P.z>uHero.z+.9?0:1)*3.1+.05*w*w*max(1.-r/2.4,0.)); }
// colour of one baked room pixel, lit. shadow=false for mirror lookups
vec3 room(ivec2 w, vec2 wob, bool sh){
  vec4 p=texelFetch(tP,w,0); int c=int(p.w+.5)&127; if(c>=64) return uVoid;
  vec4 a=texelFetch(tA,w,0), m=texelFetch(tM,w,0); vec3 k=lin(a.rgb);
  if((c&8)>0) return k;
  vec4 l[4]; l[0]=texelFetch(tL0,w,0); l[1]=texelFetch(tL1,w,0); l[2]=texelFetch(tL2,w,0); l[3]=texelFetch(tL3,w,0);
  bool near=sh&&distance(p.xy,uHero.xy)<5.5; vec3 L=vec3(0); float tot=0.;
  for(int i=0;i<uN;i++){ float e=l[i>>2][i&3]; if(e<.004) continue; e=e*e*4.; if(near&&uLp[i].w<.5) e*=cap(p.xyz+vec3(0,0,.02),uLp[i].xyz); L+=e*uLc[i]; tot+=e; }
  vec3 bounce=L*.16; L+=(uAmb+bounce)*a.a; if(uSight.w>0.){ float e=max(1.-distance(p.xy,uHero.xy)/uSight.w,0.); L+=uSight.rgb*e*e*a.a; }
  if(uTorch.y>0.) L+=beam(p.xyz,c&3)*a.a;
  if((c&4)>0){ float d=uWz-p.z, cs=caus(p.xy*1.15+p.z*.6); L*=1.+1.6*cs*smoothstep(0.,.35,d); }
  L=band(L,w);
  int gi=(c&3)==3?0:int(m.a*255.+.5); float em=m.r*uEm[gi];
  return k*L*1.25+k*em*1.9; }
vec4 spr(ivec2 q){ if(q.x<0||q.y<0||q.x>=uSpr.x||q.y>=uSpr.y) return vec4(0); return texelFetch(tHC,uCell.xy+q,0); }
vec3 heroCol(ivec2 q, vec4 s, float z, ivec2 w){ if(uTint.r>=0.&&texelFetch(tHN,uCell.xy+q,0).a>.998){ float l=dot(s.rgb,vec3(.299,.587,.114)), d=max(max(s.r,s.g),s.b)-min(min(s.r,s.g),s.b); s.rgb=mix(s.rgb,min(vec3(1),l*uTint*1.1),clamp(d*4.,0.,1.)); } vec3 nc=texelFetch(tHN,uCell.xy+q,0).rgb*2.-1.; vec3 n=normalize(vec3((nc.x+nc.y)*.7071,(nc.y-nc.x)*.7071,nc.z)); vec3 L=uAmb*3.2+.15;
  vec3 P=vec3(uHero.xy,uHero.z+1.3);
  for(int i=0;i<uN;i++){ vec3 d=uLp[i].xyz-P; float r2=dot(d,d), r=sqrt(r2); vec3 u=d/r; float lobe=dot(uLd[i],uLd[i])<.5?1.:max(dot(-u,uLd[i]),0.); float wd=max(1.-pow(r/uLs[i].z,4.),0.); L+=uLc[i]*uVis[i]*lobe*wd*wd*uLs[i].w/(r2+1.6)*(.62+.70*max(dot(n,u)*.8+.2,0.))*1.05; }
  return lin(s.rgb)*band(min(L,vec3(1.7)),w)*1.25; }
void main(){
  ivec2 v=ivec2(int(gl_FragCoord.x),uRes.y-1-int(gl_FragCoord.y)), w=v+uCam; vec3 c=sky(v); ivec2 q=w-uCell.zw; vec4 s=spr(q); float hz=uHero.z+float(uCell.w+uMark.y-w.y)/20.; 
  bool ins=inb(w); if(!ins&&uSky==0){ o=vec4(sqrt(uVoid),1); return; }
  if(!ins||int(texelFetch(tP,w,0).w+.5)==64){ if(spr(q).a<.5||!ins){ o=vec4(sqrt(c),1); return; } }
  vec4 p=texelFetch(tP,w,0), m=texelFetch(tM,w,0); int code=int(p.w+.5)&127, sid=int(p.w+.5)>>7; bool wet=(code&4)>0&&code<64; float gl=m.g; vec3 S=p.xyz; vec2 wob=vec2(0); float ring=0., edge=1.;
  if(wet){ float t=(uWz-p.z)/.8; S=p.xyz+t*vec3(1,1,.8); float hd=distance(S.xy,uHero.xy); ring=uStir*sin(hd*9.-uT*9.)*exp(-hd*1.1);
    wob=vec2(sin(S.y*5.+uT*1.5)+sin(S.x*3.1-uT*1.1),cos(S.x*4.3+uT*1.2))*(.75+min(t,1.)*.9)+ring*2.4;
    ivec2 w2=w+ivec2(round(wob*vec2(1.,.6))); if(inb(w2)){ int c2=int(texelFetch(tP,w2,0).w+.5)&127; if((c2&4)>0&&c2<64) c=room(w2,wob,true); else c=room(w,wob,true);} 
    float dp=uWz-p.z; vec3 tint=lin(uWater); c=mix(c,c*tint*2.6,clamp(dp*.62,0.,.85)); c+=tint*.010*dp;
    if(uMurk.x>0.){ // no bottom: lamps far down glow through the water, and something can come between you and them
      vec3 gl0=vec3(0); const vec3 rd=vec3(.6155,.6155,.4924); for(int i=0;i<uN;i++) if(uLp[i].w>.5&&uLp[i].z<-2.2){ vec3 e=uLp[i].xyz-(S+vec3(wob*.10,0.)); float d=length(e-rd*dot(e,rd)); gl0+=uLc[i]*uLs[i].w*(.085*exp(-d*d/9.)+.030*exp(-d*.42)); }
      float mk=0.; if(uMurk.y>0.){ vec2 b=S.xy-vec2(uMurk.z/.8)+wob*.14-uBeast.xy; vec2 q2=vec2(b.x*uBeast.z+b.y*uBeast.w,b.y*uBeast.z-b.x*uBeast.w); float u=q2.x/7.5; q2.y+=sin(u*2.4-uT*.8)*.5*(1.-u)*.6;
        float w0=u>-1.&&u<1.?2.1*sqrt(max(1.-u*u,0.))*(.34+.66*smoothstep(-1.,.35,u)):-1.; float d=abs(q2.y)-w0;
        d=min(d,max(abs(q2.x+7.2+abs(q2.y)*.55)-.75,abs(q2.y)-2.5)); d=min(d,max(abs(q2.x-2.1+(abs(q2.y)-1.6)*.75)-.8*(1.-(abs(q2.y)-1.6)*.28),abs(q2.y)-4.4)); mk=smoothstep(.45,-.35,d+(bay(w)-.5)*.5)*uMurk.y; }
      vec2 ed=min(S.xy,uLand-S.xy); edge=smoothstep(.5,6.5,min(ed.x,ed.y)+(bay(w)-.5)*.6); c+=gl0*tint*.8*(1.-.95*mk); c*=edge; }
  } else if(code<64) c=room(w,wob,true);
  if(uView.x>0.&&code<64&&(code&8)==0){ float k=(1.-seen(S.xy))*uView.x; k=clamp(k+(bay(w)-.5)*.10*step(.03,k),0.,1.); c=mix(c,mix(vec3(dot(c,vec3(.3,.5,.2))),c,.45)*vec3(.085,.095,.125),k); }
  if(uHot.x>0&&sid==uHot.x){ bool ed=false; for(int k=0;k<4;k++){ ivec2 n=w+ivec2(k==0?1:k==1?-1:0,k==2?1:k==3?-1:0); if(!inb(n)||int(texelFetch(tP,n,0).w+.5)>>7!=sid) ed=true; } if(uHot.y>0) c=ed?vec3(1.,.86,.52):c*1.22+.012; else c=ed?mix(c,vec3(.45,.42,.40),.6):c; }
  // the player, below the surface first
  float hd=uHero.x+uHero.y, sd=p.x+p.y; bool front=s.a>.5&&(code>=64||hd+.5>sd||(code&3)==0&&sd-hd<1.0&&p.z<=uHero.z+.06); if(uRide>0.&&s.a>.5&&code<64&&(code&3)==3) front=(code&16)>0?hd+.85>sd:hd-(uRide>1.5?1.5:.45)>sd; if(uRide>1.5&&(code>=64||(code&3)!=3)) s.a=0., front=false;      // on a slide: its near wall hides you, its inside never does
  bool sub=front&&hz<uWz&&uHero.z<uWz-.05;
  if(sub){ ivec2 q2=q+ivec2(int(round(wob.x*.7)),0); vec4 s2=spr(q2); if(s2.a>.5){ vec3 hc=heroCol(q2,s2,hz,w); c=mix(hc*lin(uWater)*2.2,c,.30); } }
  bool tube=(code&3)==3&&code<64; if(tube&&!wet&&gl>.02&&!front){ // water running down a slide: threads of light that travel
    float ph=m.b*255.-uT*88., la=floor(m.a*255.+.5), a1=hs(vec2(floor(mod(ph+la*37.,256.)/7.),la)), a2=hs(vec2(floor(mod(ph*.62+la*11.,256.)/13.),floor(la/3.)+9.)); c*=1.+gl*(step(.80,a1)*.75+step(.72,a2)*.35-.12); c+=gl*step(.95,a1)*(c+.02)*.9; }
  if(gl>.02&&code<64&&(!tube||wet)){
    int k=int(m.b*255.+.5); vec3 R=uVoid*.6; ivec2 jw=wet?ivec2(round(wob*vec2(1.1,1.6))):ivec2(0);
    if(k>0){ ivec2 r=w-ivec2(0,k)+jw; if(inb(r)) R=room(r,vec2(0),false); }
    else for(int i=0;i<uN;i++) if(uLd[i].z<-.5){ float t=(uLp[i].z-S.z)/.8; vec2 h=S.xy-t+vec2(wob.x-wob.y,wob.x+wob.y)*.10*float(wet)-uLp[i].xy; vec2 e=smoothstep(uLs[i].xy+.16,uLs[i].xy-.04,abs(h)); R+=uLc[i]*e.x*e.y*(uMurk.x>0.?0.:2.4); }
    int fy=uCell.w+uMark.y; float lift=wet?(uWz-uHero.z)*20.:0.; ivec2 mq=ivec2(w.x+jw.x,2*fy-int(2.*lift)-w.y+jw.y)-uCell.zw; vec4 ms=spr(mq); if(ms.a>.5&&w.y>fy-int(lift)-2&&abs(S.z-(wet?uWz:uHero.z))<.1) R=heroCol(mq,ms,1.,w);
    float fr=wet?.30+.25*smoothstep(.0,1.,abs(wob.x)*.3):gl*.62; fr*=.75+.5*bay(w)*.5; c=mix(c,R,fr*(wet?.85:1.)*edge);
    if(wet){ float g=sin(S.x*6.+wob.y*2.+uT)*sin(S.y*7.-wob.x*2.-uT*1.3)+ring*.9; if(g>.88) c+=(c+(uMurk.x>0.?.0015:.02))*.8*edge; }
  }
  if(wet){ int up=int(texelFetch(tP,w-ivec2(0,1),0).w+.5)&127; if((up&4)==0&&up<64) c=mix(c,c*1.6+.05,.6); }
  if(front&&!sub){ c=heroCol(q,s,hz,w); if(uHero.z<uWz-.05&&hz<uWz+.05) c=mix(c,vec3(.45,.80,.78),.45); }
  else if(s.a>.5&&!front&&uRide>0.&&tube) c=c*.40+heroCol(q,s,hz,w)*.15;      // a shape through the plastic
  else if(s.a>.5&&!front&&((w.x+w.y)&1)==0) c=mix(c,heroCol(q,s,hz,w)+vec3(.01,.02,.025),.62);
  float mx=max(max(c.r,c.g),c.b); c*=(1.+mx*.10)/(1.+mx*.52); c*=1.14; o=vec4(sqrt(clamp(c,0.,1.)),1); }`;

  const BLUR = HEAD + `uniform sampler2D tS; uniform vec2 uD; uniform float uK; out vec4 o; void main(){ vec2 sz=vec2(textureSize(tS,0)), u=gl_FragCoord.xy*uK/sz; vec3 c=vec3(0); float W=0.; for(int i=-5;i<=5;i++){ float g=exp(-float(i*i)/9.); vec3 s=texture(tS,u+uD*float(i)/sz).rgb; if(uK>1.) s=max(s-.56,0.)*1.6; c+=s*g; W+=g; } o=vec4(c/W,1); }`;
  const POST = HEAD + `uniform sampler2D tS,tB; uniform vec2 uRes,uFoc; uniform float uS,uT,uFade,uDim,uLid,uOff; out vec4 o; const int B[16]=int[16](0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5);
float h(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
void main(){ vec2 fc=gl_FragCoord.xy-vec2(0,uOff), a=floor(fc/uS);
  vec3 c=texelFetch(tS,ivec2(a),0).rgb; vec2 u=fc/(uRes*uS); c+=texture(tB,u).rgb*.42;
  vec2 q=u-.5; float vg=1.-dot(q,q)*1.05; c*=mix(1.,vg,.85); c+=(h(a+floor(uT*12.)*7.)-.5)*.018;
  float d=length((a-vec2(uFoc.x,uRes.y-uFoc.y))*vec2(1.,1.35))/length(uRes)*1.15; float b=(float(B[(int(a.x)&3)+(int(a.y)&3)*4])+.5)/16.; if(d*.75+b*.25>uFade*1.3-.01) c=vec3(0); if(uDim<1.) c*=floor(uDim*24.+b)/24.;
  if(uLid<1.){ vec2 e=(a+.5)/uRes*2.-1.; float w=1.05+.65*uLid, l=(1.-e.x*e.x/(w*w))*uLid*1.95, m=-.20*(1.-uLid), k=min(m+l-e.y,e.y-m+l); c*=floor((1.-(1.-uLid)*(1.-smoothstep(0.,.5,k))*.85)*16.+b)/16.; if(k<=b*.07) c=vec3(0); }      // eyelids: two curves that meet a little below the middle
  o=vec4(c,1); }`;

  // small things lying about: one quad each, lit by the colour the game works out for that spot
  const SVS = `#version 300 es
uniform vec4 uBox; uniform vec2 uView; void main(){ vec2 p=vec2(gl_VertexID&1,gl_VertexID>>1); vec2 q=(uBox.xy+p*uBox.zw)/uView; gl_Position=vec4(q.x*2.-1.,1.-q.y*2.,0,1); }`;
  const SPR = HEAD + `uniform sampler2D tP,tHC,tI; uniform ivec2 uCam,uRes,uSize,uSpr; uniform ivec4 uCell; uniform vec4 uAt; uniform vec4 uBox; uniform ivec3 uIcon; uniform vec3 uL,uWater; uniform float uWz,uHd; out vec4 o;
vec4 ic(ivec2 q){ return q.x<0||q.y<0||q.x>15||q.y>15?vec4(0):texelFetch(tI,ivec2(uIcon.x*16,uIcon.y*16)+q,0); }
void main(){ ivec2 v=ivec2(int(gl_FragCoord.x),uRes.y-1-int(gl_FragCoord.y)), w=v+uCam, q=v-ivec2(uBox.xy)-1; vec4 s=ic(q);
  if(w.x>=0&&w.y>=0&&w.x<uSize.x&&w.y<uSize.y){ vec4 p=texelFetch(tP,w,0); int c=int(p.w+.5)&127; if(c<64&&p.x+p.y>uAt.x+uAt.y+.55&&!((c&3)==0&&p.z<=uAt.z+.06)) discard; }
  ivec2 h=w-uCell.zw; if(uHd>uAt.x+uAt.y&&h.x>=0&&h.y>=0&&h.x<uSpr.x&&h.y<uSpr.y&&texelFetch(tHC,uCell.xy+h,0).a>.5) discard;
  if(s.a<.5){ if(uIcon.z>0&&(ic(q+ivec2(1,0)).a>.5||ic(q-ivec2(1,0)).a>.5||ic(q+ivec2(0,1)).a>.5||ic(q-ivec2(0,1)).a>.5)){ o=uIcon.z>1?vec4(1.,.93,.72,1):vec4(.62,.60,.58,1); return; }
    vec2 e=(vec2(q)-vec2(7.5,13.5))/vec2(6.8,2.4); if(dot(e,e)<1.&&uAt.z>uWz) { o=vec4(0,0,0,.34); return; } discard; }
  vec3 k=s.rgb*s.rgb*(s.rgb*.305+.695), c=k*uL*1.25; if(uAt.z<uWz) c=mix(c,c*uWater*2.4+uWater*.02,.75);
  ${'float mx=max(max(c.r,c.g),c.b); c*=(1.+mx*.10)/(1.+mx*.52); c*=1.14;'} o=vec4(sqrt(clamp(c,0.,1.)),1); }`;

  // anyone else in the room: same sheets and the same light as the player, one quad each. uAt.w fades by dither; uGlow is a thing that gives its own light
  const FOLK = HEAD + `uniform sampler2D tP,tHC,tC,tN; uniform ivec2 uCam,uRes,uSize,uSpr,uMark; uniform ivec4 uCell,uFc; uniform vec4 uAt,uBox; uniform vec3 uLc[NL],uAmb,uPlus,uWater; uniform float uVis[NL],uWz,uHd,uGlow; uniform vec3 uTint; uniform float uRide; uniform vec2 uCut; out vec4 o;` + LIGHT + `
const int B[16]=int[16](0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5); float bay(ivec2 w){ return (float(B[(w.x&3)+(w.y&3)*4])+.5)/16.; }
vec3 lin(vec3 c){ return c*c*(c*.305+.695); }
vec3 band(vec3 L, ivec2 w){ float m=max(max(L.r,L.g),L.b)+1e-5, s=sqrt(m); const float Q=11.; float q=floor(s*Q+.12+.76*bay(w))/Q; return L*(q*q/m); }
void main(){ ivec2 v=ivec2(int(gl_FragCoord.x),uRes.y-1-int(gl_FragCoord.y)), w=v+uCam, q=v-ivec2(uBox.xy); if(uAt.w<bay(w)) discard; if(uCut.y!=0.&&(float(w.x)-uCut.x)*uCut.y<0.) discard; vec4 s=texelFetch(tC,uFc.xy+q,0), p0=vec4(0); bool fl=false; float dim=1.;
  if(w.x>=0&&w.y>=0&&w.x<uSize.x&&w.y<uSize.y){ vec4 p=texelFetch(tP,w,0); int c=int(p.w+.5)&127; fl=c<64&&(c&3)==0; p0=p; float at=uAt.x+uAt.y; if(uRide>0.&&uRide<2.5&&c<64&&(c&3)==3){ if((c&16)>0?at+.85<=p.x+p.y:at-(uRide>1.5?1.5:.45)<=p.x+p.y){ if(s.a<.5) discard; dim=.56; } } else if(uRide>1.5&&uRide<2.5) discard;  else if(uGlow>=0.&&c<64&&p.x+p.y>uAt.x+uAt.y+.5&&!(fl&&(uRide>2.5||p.x+p.y<uAt.x+uAt.y+1.)&&p.z<=uAt.z+.06)) discard; }
  ivec2 h=w-uCell.zw; if(uHd>uAt.x+uAt.y&&h.x>=0&&h.y>=0&&h.x<uSpr.x&&h.y<uSpr.y&&texelFetch(tHC,uCell.xy+h,0).a>.5) discard;
  if(uGlow<0.){ if(s.a<.5||!fl||p0.z>uAt.z+.9) discard; o=vec4(.015,.05,.09,-uGlow); return; }   // a shadow: only ever on the ground
  if(s.a<.5){ if(uGlow>0.||!fl||uAt.z<uWz) discard; vec2 e=(vec2(q)-vec2(uMark))/vec2(9.5,4.6); float d=dot(e,e); if(d>1.||(1.-d)*1.4<bay(w)) discard; o=vec4(0,0,0,.36); return; }
  if(uGlow>0.){ o=vec4(s.rgb*uGlow,1); return; }
  if(uTint.r>=0.&&texelFetch(tN,uFc.xy+q,0).a>.998){ float l=dot(s.rgb,vec3(.299,.587,.114)), d=max(max(s.r,s.g),s.b)-min(min(s.r,s.g),s.b); s.rgb=mix(s.rgb,min(vec3(1),l*uTint*1.1),clamp(d*4.,0.,1.)); }
  vec3 nc=texelFetch(tN,uFc.xy+q,0).rgb*2.-1., n=normalize(vec3((nc.x+nc.y)*.7071,(nc.y-nc.x)*.7071,nc.z)), L=uAmb*2.2+uPlus, P=vec3(uAt.xy,uAt.z+1.3);
  for(int i=0;i<uN;i++){ vec3 d=uLp[i].xyz-P; float r2=dot(d,d), r=sqrt(r2); vec3 u=d/r; float lobe=dot(uLd[i],uLd[i])<.5?1.:max(dot(-u,uLd[i]),0.), wd=max(1.-pow(r/uLs[i].z,4.),0.); L+=uLc[i]*uVis[i]*lobe*wd*wd*uLs[i].w/(r2+1.6)*(.62+.70*max(dot(n,u)*.8+.2,0.))*1.05; }
  vec3 c=lin(s.rgb)*band(min(L,vec3(1.7)),w)*1.25; float z=uAt.z+float(uMark.y-q.y)/20.; if(uAt.z<uWz&&z<uWz) c=mix(c,c*uWater*2.4+uWater*.02,.75);
  if(dim<1.) c*=.12; float mx=max(max(c.r,c.g),c.b); c*=(1.+mx*.10)/(1.+mx*.52); c*=1.14; o=vec4(sqrt(clamp(c,0.,1.)),dim); }`;

  H.Renderer = function (canvas) {
    const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, preserveDrawingBuffer: !!H.TEST }); if (!gl) return null;
    const prog = (fs, vs = VS) => { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(h)); gl.attachShader(p, h); } gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(p)); const u = {}; const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const q = gl.getActiveUniform(p, i).name.replace('[0]', ''); u[q] = gl.getUniformLocation(p, q); } return { p, u }; };
    const bake = prog(BAKE), main = prog(MAIN), blur = prog(BLUR), post = prog(POST), spr = prog(SPR, SVS), folk = prog(FOLK, SVS), vao = gl.createVertexArray(); gl.bindVertexArray(vao);
    const tex = (w, h, fi, f, t, d, lin) => { const x = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, x); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texImage2D(gl.TEXTURE_2D, 0, fi, w, h, 0, f, t, d); for (const q of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, q, lin ? gl.LINEAR : gl.NEAREST); for (const q of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, q, gl.CLAMP_TO_EDGE); return x; };
    const t8 = (w, h, d, lin) => tex(w, h, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, d, lin);
    const fbo = t => { const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return f; };
    const bind = (pr, list) => { let i = 0; for (const k in list) { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, list[k]); if (pr.u[k]) gl.uniform1i(pr.u[k], i); i++; } };
    let VW = 0, VH = 0, S = 1, rt = {}, hero = {}, icons = null; const NR = H.grid.RAYS, rays = tex(NR, 1, gl.RG32F, gl.RG, gl.FLOAT, new Float32Array(NR * 2).fill(99)), OPEN = new Float32Array(NR * 2).fill(99); let sent = OPEN;
    const R = { gl, get VW() { return VW; }, get VH() { return VH; }, get S() { return S; } };
    const up = im => { const t = t8(1, 1, null); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, im); return t; };
    R.addLook = (id, c, n) => { hero[id] = { c: up(c), n: typeof n === 'string' ? hero[n].n : up(n) }; };      // n: a picture, or the name of a look whose normals fit
    R.repaint = (id, x, w, h, c, n) => { gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); for (const [t, d] of [[hero[id].c, c], [hero[id].n, n]]) if (d) { gl.bindTexture(gl.TEXTURE_2D, t); gl.texSubImage2D(gl.TEXTURE_2D, 0, x, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, d); } };
    R.setIcons = im => { icons = up(im); };
    const lenses = new Map(), mk = (a, b, l) => { const t = t8(a, b, null, l); return { t, f: fbo(t), w: a, h: b }; };
    R.lens = (w, h, s) => { S = s; VW = w; VH = h; const id = [w, h].join(); rt = lenses.get(id); if (!rt) { const bw = Math.ceil(w / 4), bh = Math.ceil(h / 4); lenses.set(id, rt = { s: mk(w, h), a: mk(bw, bh, 1), b: mk(bw, bh, 1) }); } };      // another pixel size on the same canvas, so one picture can dissolve into another
    R.resize = (w, h, s) => { canvas.width = w * s; canvas.height = h * s; for (const l of lenses.values()) for (const k in l) { gl.deleteTexture(l[k].t); gl.deleteFramebuffer(l[k].f); } lenses.clear(); R.lens(w, h, s); };
    const lu = (pr, q) => { const n = q.lights.length; gl.uniform1i(pr.u.uN, n); if (!n) return; gl.uniform4fv(pr.u.uLp, q.lights.flatMap(l => [l.x, l.y, l.z, l.under ? 1 : 0])); gl.uniform4fv(pr.u.uLs, q.lights.flatMap(l => [l.s[0], l.s[1], l.r, l.k])); gl.uniform3fv(pr.u.uLd, q.lights.flatMap(l => l.dir)); };
    R.load = q => {
      const t = { tA: t8(q.PW, q.PH, q.alb), tP: tex(q.PW, q.PH, gl.RGBA32F, gl.RGBA, gl.FLOAT, q.pos), tM: t8(q.PW, q.PH, q.mis) }, tH = t8(q.gw, q.gh, q.hg), tQ = q.nrm ? t8(q.PW, q.PH, q.nrm) : t8(1, 1, new Uint8Array(4));
      gl.useProgram(bake.p); lu(bake, q); gl.uniform2f(bake.u.uG, q.gw, q.gh); gl.viewport(0, 0, q.PW, q.PH);
      for (let i = 0; i < 4; i++) { const x = t8(q.PW, q.PH, null), f = fbo(x); t['tL' + i] = x; bind(bake, { tP: t.tP, tH, tQ }); gl.uniform1i(bake.u.uBase, i * 4); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.deleteFramebuffer(f); }
      gl.deleteTexture(tH); gl.deleteTexture(tQ); q.gpu = t; q.alb = q.mis = q.hg = q.nrm = null;
    };
    R.unload = q => { if (q && q.gpu) { for (const k in q.gpu) gl.deleteTexture(q.gpu[k]); q.gpu = null; } };
    R.draw = (q, s) => {
      const u = main.u; gl.useProgram(main.p); gl.bindFramebuffer(gl.FRAMEBUFFER, rt.s.f); gl.viewport(0, 0, VW, VH); const A = g.LOOKS[s.look], hc = hero[s.look]; if ((s.rays || OPEN) !== sent || s.rays) { sent = s.rays || OPEN; gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, rays); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, NR, 1, gl.RG, gl.FLOAT, sent); } bind(main, { ...q.gpu, tHC: hc.c, tHN: hc.n, tR: rays }); lu(main, q); gl.uniform4fv(u.uView, s.view || [0, 0, 0, 0]); gl.uniform4fv(u.uTorch, s.torch || [0, 0, 1, 1]);
      gl.uniform2i(u.uCam, s.cam[0], s.cam[1]); gl.uniform2i(u.uRes, VW, VH); gl.uniform2i(u.uSize, q.PW, q.PH); gl.uniform1f(u.uT, s.t); gl.uniform1f(u.uWz, q.th.wz ?? -99); gl.uniform1f(u.uStir, s.stir);
      if (s.lc.length) { gl.uniform3fv(u.uLc, s.lc); gl.uniform1fv(u.uVis, s.vis); } gl.uniform1fv(u.uEm, s.em); const amb = s.amb || q.th.amb; gl.uniform3fv(u.uAmb, amb); gl.uniform3fv(u.uVoid, q.th.void.map(x => (x / 255) ** 2)); gl.uniform3fv(u.uWater, q.th.water || [0, 0, 0]);
      const K = q.th.sky, lin = c => c.map(x => (x / 255) ** 2); gl.uniform1i(u.uSky, K ? K.kind : 0); if (K) { gl.uniform3fv(u.uS0, lin(K.top)); gl.uniform3fv(u.uS1, lin(K.low)); gl.uniform3fv(u.uS2, lin(K.cloud)); } gl.uniform4f(u.uSight, ...(s.sight || q.th.sight || [0, 0, 0, 0])); gl.uniform3f(u.uMurk, q.th.murk ? 1 : 0, s.beast ? s.beast[4] : 0, 2.6); gl.uniform2f(u.uLand, q.w, q.h); gl.uniform4f(u.uBeast, ...(s.beast || [0, 0, 1, 0]).slice(0, 4)); gl.uniform2i(u.uHot, s.hot || 0, s.hotNear ? 1 : 0);
      const cell = [s.cell[0] * A.w, s.cell[1] * A.h, s.foot[0] - A.ax, s.foot[1] - A.ay]; gl.uniform3fv(u.uHero, s.hero); gl.uniform3fv(u.uTint, s.tint || [-1, 0, 0]); gl.uniform1f(u.uRide, s.ride || 0); gl.uniform4i(u.uCell, ...cell); gl.uniform2i(u.uSpr, A.w, A.h); gl.uniform2i(u.uMark, A.ax, A.ay); gl.drawArrays(gl.TRIANGLES, 0, 3);
      const rest = [...(icons && s.things || []), ...(s.folk || [])].sort((a, b) => !!b.shade - !!a.shade || (a.x + a.y + (a.sort || 0)) - (b.x + b.y + (b.sort || 0))); let on = null;
      if (rest.length) { gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); }
      for (const t of rest) {                          // furthest first, so whoever is nearer covers whoever is behind
        const pr = t.look ? folk : spr, v = pr.u; if (pr !== on) { on = pr; gl.useProgram(pr.p); gl.uniform2i(v.uCam, s.cam[0], s.cam[1]); gl.uniform2i(v.uRes, VW, VH); gl.uniform2i(v.uSize, q.PW, q.PH); gl.uniform2i(v.uSpr, A.w, A.h); gl.uniform4i(v.uCell, ...cell); gl.uniform2f(v.uView, VW, VH); gl.uniform1f(v.uWz, q.th.wz ?? -99); gl.uniform3fv(v.uWater, (q.th.water || [0, 0, 0]).map(x => x * x)); gl.uniform1f(v.uHd, s.hero[0] + s.hero[1]); if (pr === folk) { lu(folk, q); gl.uniform3fv(v.uAmb, amb); if (s.lc.length) gl.uniform3fv(v.uLc, s.lc); } }
        if (t.look) { const K = g.LOOKS[t.look], im = hero[t.look]; gl.uniform1f(v.uHd, t.hd ?? s.hero[0] + s.hero[1]); gl.uniform1f(v.uRide, t.ride || 0); bind(folk, { tP: q.gpu.tP, tHC: hc.c, tC: im.c, tN: im.n }); gl.uniform4f(v.uBox, t.foot[0] - K.ax - s.cam[0], t.foot[1] - K.ay - s.cam[1], K.w, K.h); gl.uniform2i(v.uMark, K.cast ? -999 : K.ax, K.ay); gl.uniform4i(v.uFc, t.cell[0] * K.w, t.cell[1] * K.h, K.w, K.h); gl.uniform4f(v.uAt, t.x + (t.deep || 0), t.y + (t.deep || 0), t.z, t.a ?? 1); if (t.vis && t.vis.length) gl.uniform1fv(v.uVis, t.vis); gl.uniform3fv(v.uPlus, t.plus || [0, 0, 0]); gl.uniform1f(v.uGlow, t.shade ? -t.shade : t.glow || 0); gl.uniform3fv(v.uTint, t.tint || [-1, 0, 0]); gl.uniform2f(v.uCut, t.cut ? t.cut[0] : 0, t.cut ? t.cut[1] : 0); }      // cut: [world pixel column, side]: only that side shows (someone stepping out of a wall)
        else { bind(spr, { tP: q.gpu.tP, tHC: hc.c, tI: icons }); gl.uniform4f(v.uBox, t.sx - 1, t.sy - 1, 18, 18); gl.uniform4f(v.uAt, t.x, t.y, t.z, 0); gl.uniform3i(v.uIcon, t.icon % 16, t.icon >> 4, t.hot || 0); gl.uniform3fv(v.uL, t.L); }
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      }
      if (rest.length) gl.disable(gl.BLEND);
      gl.useProgram(blur.p); gl.viewport(0, 0, rt.a.w, rt.a.h); gl.bindFramebuffer(gl.FRAMEBUFFER, rt.a.f); bind(blur, { tS: rt.s.t }); gl.uniform2f(blur.u.uD, 4, 0); gl.uniform1f(blur.u.uK, 4); gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.bindFramebuffer(gl.FRAMEBUFFER, rt.b.f); bind(blur, { tS: rt.a.t }); gl.uniform2f(blur.u.uD, 0, 1); gl.uniform1f(blur.u.uK, 1); gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.useProgram(post.p); gl.bindFramebuffer(gl.FRAMEBUFFER, null); const off = canvas.height - VH * S; gl.viewport(0, off, VW * S, VH * S); bind(post, { tS: rt.s.t, tB: rt.b.t }); gl.uniform2f(post.u.uRes, VW, VH); gl.uniform1f(post.u.uS, S); gl.uniform1f(post.u.uT, s.t); gl.uniform1f(post.u.uFade, s.fade); gl.uniform1f(post.u.uDim, s.dim ?? 1); gl.uniform1f(post.u.uLid, s.lid ?? 1); gl.uniform1f(post.u.uOff, off); gl.uniform2f(post.u.uFoc, ...(s.foc || [s.foot[0] - s.cam[0], s.foot[1] - s.cam[1] - 20])); gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
    return R;
  };
})(window);
