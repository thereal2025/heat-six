// Heat Six · The new look, part 1: how every surface is lit and what it's made of.
// With Lighting on Classic none of this runs and three.js draws everything exactly as before. Otherwise every built-in material
// in the game is compiled with the shader below instead: real light maths (sun, sky, street lamps, sirens, headlights, blasts),
// and surfaces worked out from what they are (asphalt, sidewalk, grass, brick, windows, car paint, cloth, skin, water).
// A material says what it's made of in material.userData.surf; anything without one is a plain painted prop.

// ================= shared values every shader reads =================
const V4=THREE.Vector4, HLMAX=14, GU={ // GU: one object per value, shared by every material, filled in once a frame by gfxLight()
  hCam:{value:new THREE.Vector3()}, hT:{value:0}, hNight:{value:0}, hOut:{value:1}, hWet:{value:0}, hRain:{value:0}, hExpo:{value:1}, hLampI:{value:0}, hDL:{value:new THREE.Vector4(1e5,1e5,1e5,1e5)}, hWind:{value:.4}, hCloud:{value:0}, hSunD:{value:new THREE.Vector3(0,1,0)}, hDay:{value:1},
  hSunC:{value:new THREE.Vector3()}, hTop:{value:new THREE.Vector3()}, hMid:{value:new THREE.Vector3()}, hHor:{value:new THREE.Vector3()}, hFogC:{value:new THREE.Vector3()}, hAU:{value:new THREE.Vector3()}, hAD:{value:new THREE.Vector3()}, hGrd:{value:new THREE.Vector3()},
  hGr:{value:new THREE.Vector4(1,1,1,0)}, hGt:{value:new THREE.Vector3(1,1,1)}, hFlash:{value:0}, hShw0:{value:null}, hShw1:{value:null},
  hNoi:{value:null}, hAsp:{value:null}, hCon:{value:null}, hGrs:{value:null}, hIsl:{value:null},
  hLP:{value:Array.from({length:HLMAX},()=>new THREE.Vector4())}, hLC:{value:Array.from({length:HLMAX},()=>new THREE.Vector4())}, hLD:{value:Array.from({length:HLMAX},()=>new THREE.Vector4(0,-1,0,0))} };
const GQ={shw:false,light:0,tex:0,lamps:0,refl:0,wet:0,water:0,shadow:1,inline:false,key:''}; // the quality the shaders are compiled for right now

// ================= textures, painted by the graphics card at start-up (nothing is downloaded) =================
const HBAKE={done:0,size:0};
function gfxBake(size){
  if(HBAKE.size===size) return; HBAKE.size=size;
  const N=`float h1(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
  vec2 h2(vec2 p){ return vec2(h1(p),h1(p+19.7)); }
  float vn(vec2 x,float per,float s){ vec2 i=floor(x),f=fract(x); f=f*f*f*(f*(f*6.-15.)+10.); vec2 a=mod(i,per),b=mod(i+1.,per);
    return mix(mix(h1(a+s),h1(vec2(b.x,a.y)+s),f.x),mix(h1(vec2(a.x,b.y)+s),h1(b+s),f.x),f.y); }
  float vn2(vec2 x,vec2 per,float s){ vec2 i=floor(x),f=fract(x); f=f*f*f*(f*(f*6.-15.)+10.); vec2 a=mod(i,per),b=mod(i+1.,per);
    return mix(mix(h1(a+s),h1(vec2(b.x,a.y)+s),f.x),mix(h1(vec2(a.x,b.y)+s),h1(b+s),f.x),f.y); } // (stretched noise that still wraps at the tile edge)
  float fbm(vec2 u,float per,float s){ float a=.5,r=0.,n=0.; for(int k=0;k<6;k++){ r+=a*vn(u*per,per,s+float(k)*7.3); n+=a; a*=.5; per*=2.; } return r/n; }
  vec3 wor(vec2 u,float per,float s){ vec2 x=u*per,i=floor(x),f=fract(x); float d=9.,d2=9.,id=0.; for(int a=-1;a<=1;a++) for(int b=-1;b<=1;b++){ vec2 o=vec2(float(a),float(b)),c=mod(i+o,per); float q=length(o+h2(c+s)-f); if(q<d){ d2=d; d=q; id=h1(c+s+3.1); } else if(q<d2) d2=q; } return vec3(d,d2,id); }`;
  const bake=(sz,body)=>{ const rt=new THREE.WebGLRenderTarget(sz,sz,{wrapS:THREE.RepeatWrapping,wrapT:THREE.RepeatWrapping,minFilter:THREE.LinearMipmapLinearFilter,magFilter:THREE.LinearFilter,generateMipmaps:true,depthBuffer:false,stencilBuffer:false});
    rt.texture.anisotropy=MAXANI; const m=new THREE.RawShaderMaterial({vertexShader:'precision highp float; attribute vec3 position; varying vec2 u; void main(){ u=position.xy*.5+.5; gl_Position=vec4(position.xy,0.,1.); }',fragmentShader:'precision highp float; varying vec2 u; '+N+body,depthTest:false,depthWrite:false});
    if(GP.ext) GP.bakes.push({m,rt}); else { gfxQuad(m,rt); m.dispose(); } return rt.texture; };
  const nrm=(k)=>`void main(){ float e=1./${size}.; vec4 c=H(u); float x=H(u+vec2(e,0.)).w-H(u-vec2(e,0.)).w, y=H(u+vec2(0.,e)).w-H(u-vec2(0.,e)).w; vec2 n=clamp(-vec2(x,y)*${k},-1.,1.); gl_FragColor=vec4(n*.5+.5,c.x,c.w); }`; // rg normal, b shade, a height
  for(const k of ['hNoi','hAsp','hCon','hGrs']) if(GU[k].value) GU[k].value.dispose();
  GU.hNoi.value=bake(512,`void main(){ gl_FragColor=vec4(fbm(u,4.,0.),fbm(u+.37,8.,31.),1.-wor(u,14.,5.).x,fbm(u,64.,77.)); }`);
  GU.hAsp.value=bake(size,`vec4 H(vec2 u){ vec3 w=wor(u,90.,1.), w2=wor(u,47.,9.); float st=smoothstep(.62,.1,w.x), s2=smoothstep(.5,.1,w2.x)*step(.62,w2.z); float n=fbm(u,12.,3.);
    float sh=.42+.2*(w.z-.5)*st+.3*s2*(w2.z-.4)+.34*(n-.5); return vec4(sh,0.,0.,.55*st+.5*s2+.3*n); }`+nrm('2.6'));
  GU.hCon.value=bake(size,`vec4 H(vec2 u){ float a=fbm(u,6.,2.), b=fbm(u,48.,8.); vec3 w=wor(u,40.,4.); float po=smoothstep(.16,.05,w.x)*step(.72,w.z); float sh=.5+.42*(a-.5)+.3*(b-.5)-.22*po; return vec4(sh,0.,0.,.6*a+.35*b-.5*po); }`+nrm('3.'));
  GU.hGrs.value=bake(size,`vec4 H(vec2 u){ float w=fbm(u,5.,6.); vec2 q=u+vec2(fbm(u,10.,1.),fbm(u,10.,2.))*.03; float a=vn2(q*vec2(170.,60.),vec2(170.,60.),1.);
    float b1=wor(u,70.,3.).x, b2=wor(u+.31,110.,8.).x; float h=1.-min(b1,b2*1.1); return vec4(.3+.5*h*h+.4*(w-.5)+.12*(a-.5),0.,0.,h); }`+nrm('2.2'));
}
const FSQ=(()=>{ const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.BufferAttribute(new Float32Array([-1,-1,0,3,-1,0,-1,3,0]),3)); g.boundingSphere=new THREE.Sphere(new THREE.Vector3(),1e9);
  const m=new THREE.Mesh(g,new THREE.MeshBasicMaterial()); m.frustumCulled=false; const s=new THREE.Scene(); s.add(m); s.autoUpdate=false; return {m,s,c:new THREE.Camera()}; })();
function gfxQuad(mat,target){ const sh=renderer.shadowMap.autoUpdate, ac=renderer.autoClear; renderer.shadowMap.autoUpdate=false; renderer.autoClear=false; FSQ.m.material=mat; renderer.setRenderTarget(target||null); GP.must=true; renderer.render(FSQ.s,FSQ.c); GP.must=false; renderer.shadowMap.autoUpdate=sh; renderer.autoClear=ac; }

// ================= the shader =================
const GLCOM=`
uniform float hT,hNight,hOut,hWet,hRain,hExpo,hLampI,hCloud,hFlash,hDay; uniform vec4 hDL; uniform vec3 hCam,hSunD,hSunC,hTop,hMid,hHor,hFogC,hAU,hAD,hGrd; uniform vec4 hGr; uniform vec3 hGt;
uniform sampler2D hNoi;
float hH(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
vec3 hLin(vec3 c){ c=max(c,0.); return c*(c*(c*.305306011+.682171111)+.012522878); }
float hLum(vec3 c){ return dot(c,vec3(.2126,.7152,.0722)); }
// the colour of the sky in direction d. b: how blurred (0 sharp .. 1 very soft)
vec3 hSkyC(vec3 d,float b){ float y=max(d.y,0.); vec3 c=mix(hHor,hMid,smoothstep(0.,.3+b*.2,y)); c=mix(c,hTop,smoothstep(.16,.85,y));
  float s=max(dot(d,hSunD),0.); c+=hSunC*(.05*pow(s,6.)+.12*pow(s,40.))*(1.-.8*hCloud)*(1.-b*.4);
  return mix(c,mix(hGrd,hHor,.25),smoothstep(.03+b*.3,-.1-b*.35,d.y)); }
vec3 hTone(vec3 c){ // light values to screen colours: exposure, a film curve, then your brightness, contrast and colour
  c*=hExpo*hGt;
  c=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777)*c; c=(c*(c+.0245786)-.000090537)/(c*(.983729*c+.4329510)+.238081);
  c=clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*c,0.,1.);
  c=mix(c*12.92,1.055*pow(max(c,1e-5),vec3(.41666))-.055,step(.0031308,c));
  c=clamp((c-.5)*hGr.y+.5,0.,1.); c=mix(vec3(dot(c,vec3(.299,.587,.114))),c,hGr.z); return clamp(pow(max(c,0.),vec3(1./hGr.x)),0.,1.); }
#ifdef USE_FOG
 uniform vec3 fogColor; uniform float fogNear,fogFar; varying float fogDepth;
 vec3 hFogF(vec3 c,vec3 dir,float h,out float f){ float x=clamp((fogDepth-fogNear*.25)/(fogFar-fogNear*.25),0.,1.); f=1.-exp(-3.4*x*x-.5*x); f=clamp(f*1.04,0.,1.)*mix(1.,.62,hOut*smoothstep(40.,320.,h));
  vec3 fc=mix(hLin(fogColor),hSkyC(normalize(vec3(dir.x,max(dir.y,.02),dir.z)),.35),hOut); return mix(c,fc,f); }
#endif
`;
const GLVERT=`
#include <common>
#include <uv_pars_vertex>
#include <color_pars_vertex>
#ifdef USE_FOG
 varying float fogDepth;
#endif
#include <shadowmap_pars_vertex>
varying vec3 hWP,hWN,hOP,hON; uniform float hT,hWind;
#if SURF==2||SURF==3
 attribute vec4 hsF,hsS; varying vec4 hF; flat varying vec4 hS;
#endif
#if SURF==13
 flat varying vec3 hSc;
#endif
#if SURF==16||SURF==17
 attribute float hK; flat varying float hKi;
#endif
#include <skinning_pars_vertex>
void main(){
 #if SURF==16||SURF==17
  hKi=hK;
 #endif
 #include <uv_vertex>
 #include <color_vertex>
 #include <beginnormal_vertex>
 #include <skinbase_vertex>
 #include <skinnormal_vertex>
 #include <defaultnormal_vertex>
 #include <begin_vertex>
 #include <skinning_vertex>
 mat4 hM=modelMatrix;
 #ifdef USE_INSTANCING
  hM=modelMatrix*instanceMatrix;
 #endif
 vec3 hsc=vec3(length(hM[0].xyz),length(hM[1].xyz),length(hM[2].xyz)); hOP=position*hsc; hON=normal/max(hsc,1e-4);
 #if SURF==13
  hSc=hsc;
 #endif
 vec4 worldPosition=hM*vec4(transformed,1.);
 #if SURF==8
  { float w=sin(hT*1.7+worldPosition.x*.35+worldPosition.z*.21)+.5*sin(hT*3.9+worldPosition.x*1.3+worldPosition.y); float a=hWind*smoothstep(1.5,6.,worldPosition.y); worldPosition.xz+=vec2(w,w*.6)*a*.085; worldPosition.y+=sin(hT*5.3+dot(worldPosition.xyz,vec3(2.1,1.7,2.9)))*a*.03; }
 #endif
 #if SURF==14
  { float w=sin(hT*2.1+worldPosition.x*.6+worldPosition.z*.4)+.4*sin(hT*5.+worldPosition.x*3.); worldPosition.xz+=vec2(w,w*.5)*hWind*.12*position.y*position.y*6.; }
 #endif
 hWP=worldPosition.xyz; vec4 mvPosition=viewMatrix*worldPosition; gl_Position=projectionMatrix*mvPosition;
 hWN=inverseTransformDirection(transformedNormal,viewMatrix);
 #if SURF==2||SURF==3
  hF=hsF; hS=hsS;
 #endif
 #include <shadowmap_vertex>
 #ifdef USE_FOG
  fogDepth=-mvPosition.z;
 #endif
}`;
// ---- what each surface is made of ----
const GLSURF=`
float hInt(float x,float a,float b){ return floor(x)*(b-a)+clamp(fract(x),a,b)-a; }
float hPul(float x,float a,float b,float w){ w=max(w,1e-4); return (hInt(x+.5*w,a,b)-hInt(x-.5*w,a,b))/w; } // a repeating stripe from a to b, averaged over the pixel: never shimmers
struct HS{ vec3 alb,N,emi; float ro,f0,metal,ao,refl,wrap,wet; };
vec3 hBump(vec3 N,vec3 T,vec3 B,vec2 n){ return normalize(N+T*n.x+B*n.y); }
#if HTX>0
uniform sampler2D hAsp,hCon,hGrs;
vec4 hTexN(sampler2D s,vec2 u){ vec4 t=texture2D(s,u); t.xy=t.xy*2.-1.; return t; }
#endif
#if SURF==0||SURF==4||SURF==6||SURF==7||SURF==9||SURF==10||SURF==11||SURF==12||SURF==15||SURF==16||SURF==17
// pick the flat side a point is on, so a pattern can be laid on it without stretching
void hTri(out vec2 u,out vec3 T,out vec3 B){ vec3 a=abs(hON); vec3 W=normalize(hWN); vec3 up=abs(W.y)>.9?vec3(1.,0.,0.):vec3(0.,1.,0.); T=normalize(cross(up,W)); B=cross(W,T); u=a.y>a.x&&a.y>a.z?hOP.xz:a.x>a.z?hOP.zy:hOP.xy; }
#endif

#if SURF==1
// ---- the ground: roads, sidewalks, lots, grass, sand. The painted map says which; the street grid gives crisp curbs and lines ----
float hRip(vec2 p,float t){ vec2 c=floor(p),f=fract(p)-.5; float h=hH(c); vec2 o=(vec2(hH(c+7.),hH(c+13.))-.5)*.5; float d=length(f-o),k=fract(t+h); return sin((d-k*.45)*55.)*smoothstep(.07,0.,abs(d-k*.45))*(1.-k); }
void hGround(inout HS s,vec3 m){
  vec2 p=hWP.xz; float dist=length(hCam-hWP), fw=max(length(fwidth(p)),1e-4);
  float L=dot(m,vec3(.299,.587,.114)), mx=max(m.r,max(m.g,m.b)), sa=mx-min(m.r,min(m.g,m.b));
  float gr=smoothstep(.015,.07,m.g-max(m.r,m.b)), asph=(1.-smoothstep(.29,.43,L))*(1.-smoothstep(.07,.16,sa)), sand=smoothstep(.13,.2,m.r-m.b)*smoothstep(.6,.7,L)*(1.-gr);
  vec2 cell=floor(p/80.+.5), q=p-cell*80.; vec2 bl=abs(p-(floor(p/80.)+.5)*80.); // q: metres from the nearest street centre lines, bl: from the middle of the block
  bool ns=cell.x>=-10.&&cell.x<=10.&&p.y<248., ew=cell.y>=-9.&&cell.y<=3.&&p.y<250.;
  vec2 c2=max(bl-29.5,0.); float sd=(max(bl.x,bl.y)>29.5?length(c2):max(bl.x,bl.y)-29.5)-2.5; // under 0: inside the block (rounded corners)
  bool inC=p.x>-880.&&p.x<880.&&p.y>-800.&&p.y<247.5; bool nr=inC&&hWP.y<.02&&((ns&&abs(q.x)<14.)||(ew&&abs(q.y)<14.));
  vec4 n1=texture2D(hNoi,p*.011), n2=texture2D(hNoi,p*.071+.3);
  vec2 nn=vec2(0.); float road=asph, paint=0., curb=0., walk=0.; vec3 base=m;
  const vec3 AC=vec3(.272,.270,.272);
  if(nr){ road=smoothstep(-fw*.5,fw*.5,sd); walk=1.-road;
    float fr=clamp(max((L-.25)/.5,(sa-.06)*1.5),0.,1.); // how much road paint is on this spot
    float ax=abs(q.x)<8.&&ns?abs(q.x):99., az=abs(q.y)<8.&&ew?abs(q.y):99.; float cen=min(ax,az), oth=ax<az?abs(q.y):abs(q.x); bool onV=ax<az;
    bool one=onV?cell.x==1.:cell.y==-1.;
    paint=smoothstep(.38,.62,fr); base=mix(AC,AC+(m-AC)/max(fr,.35),step(.02,fr)); base=mix(base,vec3(dot(base,vec3(.33)))*1.02,step(sa,.1));
    if(!one&&oth>8.){ paint*=smoothstep(.5,.7,cen); float y=hPul(cen*.5,.09,.145,fw*.5)*step(12.6,oth)*step(cen,1.); base=mix(base,vec3(.93,.72,.16),step(.01,y)); paint=max(paint,y); // crisp double yellow
      float sb=smoothstep(fw,0.,abs(oth-12.6)-.2)*step(.5,cen)*step((onV?q.x*q.y:-q.x*q.y),0.)*step(cen,7.4); base=mix(base,vec3(.9),step(.01,sb)); paint=max(paint,sb); } // stop bars
    float wear=smoothstep(.28,.5,n2.a*.55+n1.g*.5+.06); paint*=mix(.45,1.,wear);
    if(walk>0.){ // sidewalk: slabs, a banded strip and the curb stone
      float e=-sd; curb=1.-smoothstep(.2-fw*.5,.2+fw*.5,e); float strip=smoothstep(.2,.2+fw,e)*(1.-smoothstep(1.0-fw*.5,1.0+fw*.5,e));
      base=mix(base,vec3(.70,.685,.655),step(L,.6)); }
  } else { float isl=max(step(300.,p.y),max(step(.02,hWP.y),step(0.,max(abs(p.x)-880.,-800.-p.y)))), wf=mix(smoothstep(.84,.92,L),clamp((L-.29)/.64,0.,1.),isl)*(1.-smoothstep(.03,.055,sa)), yf=isl*clamp((sa-.05)/.66,0.,1.)*step(m.b,m.g*.74)*step(.02,m.r-m.g)*smoothstep(.22,.32,sa), f=max(wf,yf), mk=smoothstep(.04,.14,f); // paint on the runway, the helipad and parking lots
    paint=smoothstep(.5-min(.4,fw*2.),.5+min(.4,fw*2.),f)*mix(.35,1.,smoothstep(.28,.48,n2.a*.55+n1.g*.5+.08)); sand*=1.-mk; gr*=1.-mk; asph=max(asph,mk); road=max(road,mk); base=mix(base,yf>wf?vec3(.93,.72,.16):vec3(.92),mk); m=mix(m,AC,mk); }
  #if HTX>0
  vec3 alb=base;
  if(road>.001&&(nr||asph>.02)){ // asphalt
    vec4 a=hTexN(hAsp,p*.31), a2=hTexN(hAsp,p.yx*.083+.2); float sh=mix(a.z,a2.z,.35);
    vec3 ac=(nr?AC:mix(m,AC,.5))*(.55+.95*sh)*(.8+.42*n1.r+.18*(n2.g-.5));
    #if HTX>1
    vec4 n3=texture2D(hNoi,p*.037+.61); float cr=smoothstep(.010+fw*.06,.002,abs(n3.r-.5+.10*(n2.a-.5)))*smoothstep(.50,.60,n1.g*.6+n2.r*.4)*smoothstep(.30,.02,fw); ac*=1.-.42*cr; // cracks
    if(nr){ float cen=min(abs(q.x)+(ns?0.:99.),abs(q.y)+(ew?0.:99.)); float tw=exp(-pow((abs(abs(cen-4.)-.85))*2.2,2.)); ac*=1.-.13*tw*(.5+n1.g); float oil=exp(-pow((cen-4.)*1.5,2.))*smoothstep(.45,.7,n2.r); ac*=1.-.28*oil; // tire tracks and oil drips
      vec2 pc=floor(p/vec2(9.,6.)); float ph=hH(pc+3.); vec2 pf=abs(fract(p/vec2(9.,6.))-.5)*vec2(9.,6.); float pa=step(.86,ph)*smoothstep(0.,fw+.02,min(1.2+2.*hH(pc)-pf.x,.9+1.4*hH(pc+9.)-pf.y)); ac*=1.-.2*pa; // patched squares
      vec2 mc=floor(p/40.), mo=(mc+vec2(.5))*40.+vec2(hH(mc)-.5,hH(mc+5.)-.5)*vec2(30.); vec2 mq=mo-floor(mo/80.+.5)*80.; if((ns&&abs(mq.x)<6.5)||(ew&&abs(mq.y)<6.5)){ float md=length(p-mo); if(md<.6){ float lid=smoothstep(.42,.42-fw,md), rim=smoothstep(fw+.02,0.,abs(md-.45)-.02); float gp=hPul(p.x*5.,.2,.8,fw*5.)*hPul(p.y*5.,.2,.8,fw*5.); ac=mix(ac,vec3(.2,.185,.17)*(.6+.6*gp),lid); ac*=1.-.6*rim; s.ro=mix(s.ro,.45,lid); } } // manholes
    }
    #endif
    nn+=a.xy*.5*(1.-paint*.6);
    vec3 pc2=base*(.86+.3*a.z); alb=mix(alb,mix(ac,pc2,paint),road); s.ro=mix(s.ro,.86,road);
    // streetcar tracks: steel rails set in a concrete bed
    { float ez=min(abs(p.y),min(abs(p.y-80.),abs(p.y+160.))); float ex=abs(p.x+240.); bool hz=p.x>-480.&&p.x<560.&&ez<5.5, vt=p.y>-320.&&p.y<240.&&ex<5.5; float rd=hz?ez:99.; if(vt) rd=min(rd,ex); float tk=min(hz?abs(ez-4.):99.,vt?abs(ex-4.):99.);
      if(ex<17.&&p.y>-177.&&p.y<97.){ vec2 d=p-vec2(-240.,p.y>40.?80.:p.y>-80.?0.:-160.); if(abs(d.y)<17.){ vec2 sg=sign(d), e=d-sg*10.6; if(e.x*sg.x<=0.&&e.y*sg.y<=0.) tk=min(tk,abs(length(e)-6.6)); } } // the tracks also curve round every corner where two tram streets cross
      if(nr&&tk<1.5&&road>.5){ float bed=smoothstep(fw+.02,0.,tk-1.15); float jt=hz&&!(vt&&ex<ez)?p.x:p.y; float bj=hPul(jt/4.,0.,.012,fw/4.); alb=mix(alb,vec3(.43,.42,.40)*(.7+.6*hTexN(hCon,p*.21).z)*(1.-.4*bj),bed*(1.-paint)*.85);
        float rl=abs(tk-.7); float st=smoothstep(fw,0.,rl-.045), gv=smoothstep(fw,0.,abs(rl-.085)-.035); alb=mix(alb,vec3(.06),gv); alb=mix(alb,vec3(.62,.6,.58),st); s.ro=mix(s.ro,.3,st); s.metal=max(s.metal,st*.9); } }
  }
  float hard=(1.-gr)*(1.-sand)*(nr?walk:1.-asph);
  if(hard>.001){ vec4 c=hTexN(hCon,p*.27), c2=hTexN(hCon,p*.061+.4); float lot=nr?smoothstep(4.4,4.6,-sd):1.; // concrete: big slabs by the road, pavers in the lots
    vec2 sz=mix(vec2(1.5),vec2(1.2,.6),lot); vec2 u=p/sz; u.x+=lot*.5*mod(floor(u.y),2.); vec2 fq=fw/sz; float j=1.-(1.-hPul(u.x,0.,.018,fq.x))*(1.-hPul(u.y,0.,.018*sz.x/sz.y,fq.y)); float sl=hH(floor(u)+.5)-.5; sl*=1.-smoothstep(.3,1.,max(fq.x,fq.y));
    vec3 cc=base*(.50+.42*c.z+.30*c2.z)*(1.+.13*sl)*(.86+.3*n1.r); cc=mix(vec3(dot(cc,vec3(.33))),cc,1.25); cc*=1.-.42*j;
    #if HTX>1
    float gum=smoothstep(.035,.02,length(fract(p*.9)-.2-.6*vec2(hH(floor(p*.9)),hH(floor(p*.9)+4.)))/.9)*step(.5,hH(floor(p*.9)+8.)); cc*=1.-.3*gum*(1.-lot); float stn=smoothstep(.56,.74,n2.r+.2*(n1.g-.5)); cc*=1.-.2*stn;
    #endif
    if(nr){ vec2 b9=p/9.; float ej=max(hPul(b9.x,0.,.004,fw/9.),hPul(b9.y,0.,.004,fw/9.)); cc*=1.-.5*ej*(1.-lot); float e=-sd; float strip=smoothstep(.2,.2+fw,e)*(1.-smoothstep(1.05-fw*.5,1.05+fw*.5,e)); vec2 b=p/vec2(.22,.11); float bj=1.-(1.-hPul(b.x+.5*mod(floor(b.y),2.),0.,.08,fw/.22))*(1.-hPul(b.y,0.,.12,fw/.11)); vec3 bk=vec3(.5,.36,.30)*(.7+.5*hH(floor(b+vec2(.5*mod(floor(b.y),2.),0.))))*(1.-.35*bj)*(.75+.5*c.z); cc=mix(cc,bk,strip*.85);
      cc=mix(cc,vec3(.66,.65,.63)*(.7+.6*c.z)*(1.-.5*hPul((bl.x>bl.y?p.y:p.x)/2.,0.,.008,fw/2.)),curb); }
    nn+=c.xy*.4*(1.-j)*hard; alb=mix(alb,cc,hard); s.ro=mix(s.ro,.8,hard); }
  if(nr){ float gut=smoothstep(.55,0.,sd)*road; alb*=1.-.42*gut*(.6+.8*n2.g); s.ao*=1.-.35*smoothstep(.14,0.,abs(sd-.02))*smoothstep(2.,.05,fw*20.); } // grime in the gutter
  if(gr>.001){ vec4 g1=hTexN(hGrs,p*.4), g2=hTexN(hGrs,p.yx*.09+.6);
    // half of a turned, rescaled copy, so the 2.5 m tile never lines up into a grid (the spread put back up around the average, .554)
    { vec2 pr=vec2(p.x*.8-p.y*.6,p.x*.6+p.y*.8); vec4 g1b=hTexN(hGrs,pr*.43+.29); g1.xy=(g1.xy+vec2(g1b.x*.8+g1b.y*.6,g1b.y*.8-g1b.x*.6))*.71; g1.z=.554+(g1.z+g1b.z-1.108)*.71; }
    vec3 gc=m*(.34+.9*g1.z)*(.72+.6*g2.z)*(.78+.5*n1.r); gc=mix(gc,gc*vec3(1.25,1.08,.6),smoothstep(.5,.75,n2.r)*.6);
    float mow=.5+.5*sin(p.x*.9+p.y*.35); gc*=1.+.05*(step(.5,mow)-.5); alb=mix(alb,gc,gr); nn+=g1.xy*.75*gr; s.ro=mix(s.ro,.95,gr); s.wrap=max(s.wrap,.35*gr); }
  if(sand>.001){ vec4 c=hTexN(hCon,p*.5); alb=mix(alb,m*(.6+.75*c.z)*(.85+.3*n1.g),sand); nn+=c.xy*.6*sand; }
  #else
  vec3 alb=mix(base,mix(AC*(.8+.4*n1.r),base,paint),road*(nr?1.:0.)); alb*=.86+.28*n1.r; alb=mix(alb,vec3(.66,.65,.63),curb);
  #endif
  s.alb=hLin(alb); s.N=normalize(vec3(nn.x,1.,nn.y)*vec3(1.,1.+.4*smoothstep(10.,60.,dist),1.));
  if(nr&&curb>0.){ vec2 cd=normalize(max(bl-29.5,0.)*sign(p-(floor(p/80.)+.5)*80.)+1e-4); float bev=smoothstep(.1,0.,-sd); s.N=normalize(s.N+vec3(cd.x,0.,cd.y)*bev*.9); }
  if(hWet>.01&&hOut>.5){ float por=mix(.62,1.,gr); float pd=0.;
    #if HWET>0
    float w0=n1.g*.62+n2.r*.38; pd=smoothstep(.56,.6,w0+(nr?.1*smoothstep(1.4,0.,abs(sd-.5)):0.))*(1.-gr)*(1.-sand)*smoothstep(.15,.7,hWet)*(1.-curb); // puddles
    #endif
    s.alb*=mix(1.,por*(1.-.35*pd),hWet); s.ro=mix(s.ro,mix(.36,.75,gr),hWet); s.ro=mix(s.ro,.05,pd); s.N=normalize(mix(s.N,vec3(0.,1.,0.),max(pd*.97,hWet*.72*(1.-gr))));
    #if HWET>1
    if(dist<45.&&hRain>.05){ vec2 r=vec2(hRip(p*2.2,hT*1.4),hRip(p.yx*2.2+3.,hT*1.4+.5)); s.N=normalize(s.N+vec3(r.x,0.,r.y)*.22*hRain*max(pd,.25)*(1.-dist/45.)); }
    #endif
    s.wet=hWet*(1.-gr)*(1.-sand); s.refl=max(s.refl,s.wet*mix(.4,1.,pd)); s.f0=max(s.f0,.03+.02*pd); }
}
#endif

#if SURF==2||SURF==3
// ---- buildings: windows are worked out per pixel, so they're crisp up close and calm far away ----
varying vec4 hF; flat varying vec4 hS;
vec3 hBrick(vec3 c,vec2 w,vec2 fw,out float mo){ vec2 b=w/vec2(.24,.08); vec2 f=fw/vec2(.24,.08); float row=floor(b.y); b.x+=.5*mod(row,2.); mo=1.-(1.-hPul(b.x,0.,.055,f.x))*(1.-hPul(b.y,0.,.15,f.y)); float k=1.-smoothstep(.4,1.4,max(f.x,f.y)); float h=hH(vec2(floor(b.x),row))-.5; c*=1.+.42*h*k; return mix(c,vec3(.62,.58,.53)*.9,mo*.62); }
vec3 hRoom(vec2 f,vec3 V,vec3 T,vec3 N,vec2 sz,vec2 id,float lit,vec3 lc){ // a little box room behind the glass, looked into at the right angle
  vec3 d=vec3(dot(-V,T)/sz.x,-V.y/sz.y,max(dot(V,N),.05)/4.2); vec3 t=vec3((d.x>0.?1.-f.x:f.x)/max(abs(d.x),1e-3),(d.y>0.?1.-f.y:f.y)/max(abs(d.y),1e-3),1./d.z); float k=min(t.x,min(t.y,t.z)); vec3 h=vec3(f,0.)+d*k;
  float hu=hH(id+2.3); vec3 wall=mix(vec3(.6,.5,.38),vec3(.42,.47,.5),hu); vec3 c;
  if(k==t.z){ c=wall; float pic=step(abs(h.x-.3-.4*hu),.11)*step(abs(h.y-.58),.12); c=mix(c,vec3(.16,.2,.26)+.3*vec3(hu,fract(hu*7.),fract(hu*13.)),pic); float fur=step(h.y,.22+.16*fract(hu*5.))*step(abs(h.x-.6+.3*hu),.24); c=mix(c,vec3(.11,.085,.07),fur); }
  else if(k==t.y){ c=d.y>0.?vec3(.75)+lit*1.6*step(length(vec2(h.x-.5,h.z-.45)),.14):vec3(.2,.14,.1); } else c=wall*.78;
  c*=c; float lamp=1.15/(1.+2.2*dot(h-vec3(.5,.85,.45),h-vec3(.5,.85,.45))); return c*(hAU*.6+lc*lit*lamp); }
void hFacade(inout HS s,vec3 col,vec3 V,float dist){
  vec3 N=s.N, T=normalize(cross(vec3(0.,1.,0.),N)); vec2 u=hF.xy, fw=max(fwidth(u),vec2(1e-4)); float sd=hS.x; vec2 sz=hS.yz; vec2 w=vec2(dot(hWP,T),hWP.y), fww=max(fwidth(w),vec2(1e-4));
  vec2 id=floor(u)+vec2(0.,floor(sd*97.)); float nf=1.-smoothstep(.25,.9,max(fw.x,fw.y)); // nf: 1 near, 0 when a window is under a pixel or two
  float ground=hS.w*(1.-step(1.,u.y)); float top=step(hF.w-1.,u.y); float side=hH(vec2(sd*31.,dot(N,vec3(3.,0.,7.))));
  vec4 n1=texture2D(hNoi,w*.023+sd), n2=texture2D(hNoi,w*.11+sd*3.); vec3 vt=vec3(dot(V,T),V.y,max(dot(V,N),.08));
  float h0=hH(id), h1b=hH(id+11.1), bay=mod(floor(u.x),2.); float st=fract(sd*7.31);
  #if SURF==2
  // ---- brick, stone and stucco with punched windows ----
  vec2 a=vec2(.25,.2), b=vec2(.75,.78); if(st<.25){ a=vec2(.16,.22); b=vec2(.84,.76); } else if(st<.5){ a=vec2(.3,.14); b=vec2(.7,.82); } else if(st<.65){ a=vec2(.12,.16); b=vec2(.88,.8); }
  vec3 c=col; float red=smoothstep(.16,.3,col.r-col.b)*step(col.r,.86)*smoothstep(.9,.6,col.g*1.35); float br=max(red,step(.8,fract(sd*3.7))); float mo=0.;
  #if HTX>0
  vec4 ct=hTexN(hCon,w*.23); if(br>.02){ vec3 bk=hBrick(c,w,fww,mo); c=mix(c*(.7+.6*ct.z),bk*(.8+.4*ct.z),br); } else { c*=.66+.68*ct.z; } N=hBump(N,T,vec3(0.,1.,0.),ct.xy*mix(.35,.13,br)); c*=.82+.36*n1.r; c*=1.-.22*smoothstep(.5,.8,n2.r*smoothstep(0.,1.,n1.g+.2));
  #endif
  // stone bands: above the ground floor, and the cornice at the top
  float hy=(hF.w-u.y)*sz.y, gy=(u.y-1.)*sz.y; float band=smoothstep(fww.y,0.,abs(gy-.16)-.16)*hS.w+smoothstep(fww.y,0.,hy-.5); float bsh=smoothstep(.0,.35,hy-.5)*smoothstep(1.3,.5,hy)+smoothstep(0.,.02,-gy)*smoothstep(-.45,0.,gy)*hS.w; c=mix(c,mix(col,vec3(.8,.77,.7),.6)*(.85+.3*n2.g),clamp(band,0.,1.)*step(2.5,hF.w)*.85); c*=1.-.35*clamp(bsh,0.,1.)*step(2.5,hF.w);
  float wx=hPul(u.x,a.x,b.x,fw.x), wy=hPul(u.y,a.y,b.y,fw.y); float win=wx*wy; vec2 f=fract(u);
  float sil=hPul(u.x,a.x-.05,b.x+.05,fw.x)*hPul(u.y,a.y-.055,a.y,fw.y), lin=hPul(u.x,a.x-.04,b.x+.04,fw.x)*hPul(u.y,b.y,b.y+.085,fw.y); // sills and lintels
  float dr=0.; if(ground>.5){ float slot=floor(side*hF.z); if(floor(u.x)==slot){ dr=hPul(u.x,.3,.7,fw.x)*step(u.y,.74); win=0.; sil=lin=0.; lin=hPul(u.x,.24,.76,fw.x)*step(u.y,.8)*(1.-dr); } } // a front door on each side
  c=mix(c,mix(vec3(.82,.8,.75),col,.25)*(.8+.3*n2.g),clamp(sil+lin,0.,1.)*.8); c*=1.-.3*hPul(u.x,a.x,b.x,fw.x)*hPul(u.y,a.y-.16,a.y-.055,fw.y)*nf; // drip stains
  c=mix(c,mix(vec3(.15,.07,.05),mix(vec3(.08,.16,.2),vec3(.35,.08,.07),step(.5,side)),step(.4,fract(side*5.))),dr);
  s.alb=hLin(c); s.ro=mix(.88,.6,dr); s.ao*=mix(.62,1.,smoothstep(0.,1.2,hWP.y));
  if(win>.002){ vec2 dp=clamp(vec2(vt.x,vt.y)/vt.z,-1.5,1.5)*vec2(.11)/sz; vec2 g=f-dp*nf; // the glass sits 16 cm back in the wall
    vec2 r=(g-a)/(b-a); float inn=step(0.,r.x)*step(r.x,1.)*step(0.,r.y)*step(r.y,1.); vec2 fr=fw/(b-a); vec2 sm=sz*(b-a); // r: 0..1 across the pane
    vec2 ed=min(r,1.-r)*sm; float frm=max(smoothstep(.055+fww.x,.055,ed.x),smoothstep(.055+fww.y,.055,ed.y)); float mul=max(smoothstep(.028+fww.y,.028,abs(r.y-.52)*sm.y),st<.5?0.:smoothstep(.02+fww.x,.02,abs(r.x-.5)*sm.x)); frm=max(frm,mul)*nf;
    float lit=step(1.-.3*smoothstep(-.1,.7,hNight),h0)*smoothstep(0.,.3,hNight); vec3 lc=mix(vec3(1.,.62,.28),vec3(1.,.82,.58),h1b); lc=mix(lc,vec3(.5,.7,1.),step(.93,h1b))*(1.5+1.2*fract(h0*31.));
    float bl=step(.45,h1b)*step(1.-(.15+.75*fract(h1b*17.)),r.y); vec3 gc; float curt=step(.7,fract(h0*13.))*step(.3,abs(r.x-.5)); bl=max(bl,curt);
    #if HSQ>2
    gc=hRoom(clamp(r,0.,1.),V,T,N,sm*vec2(1.5,1.35),id,lit,lc); gc=mix(gc,mix(vec3(.06),vec3(.16),h1b)*hAU+lc*lit*.13,1.-nf);
    #else
    gc=vec3(.012,.016,.02)+lc*lit*(.16+.22*smoothstep(1.,.2,length(r-vec2(.5,.8))));
    #endif
    vec3 bc=hLin(mix(vec3(.82,.76,.64),vec3(.55,.57,.6),fract(h1b*9.))); gc=mix(gc,bc*(hAU*.5+hSunC*.07+lc*vec3(1.,.8,.55)*lit*.16*(.6+.6*r.y)),bl*mix(.5,.92,nf));
    float Fz=.04+.96*pow(1.-clamp(vt.z/length(vt),0.,1.),5.);
    vec3 fc=hLin(st<.4?vec3(.86,.85,.82):st<.75?vec3(.13,.13,.14):vec3(.36,.22,.14));
    float k=win*mix(1.,inn,nf); float gl=k*(1.-frm); s.alb=mix(s.alb,vec3(.0),gl); s.alb=mix(s.alb,fc,k*frm); s.alb*=mix(1.,.42,win*(1.-mix(1.,inn,nf))); s.emi+=gc*gl;
    s.ro=mix(s.ro,.06,gl); s.refl=mix(s.refl,1.,gl); s.f0=mix(s.f0,.13,gl); N=normalize(mix(N,normalize(s.N+T*(h0-.5)*.05+vec3(0.,(h1b-.5)*.04,0.)),gl)); s.ao=mix(s.ao,1.,gl); }
  #else
  // ---- glass towers: tinted panels in a metal grid ----
  vec3 tint=hLin(col); float lob=hS.w*smoothstep(1.+fw.y,1.,u.y)*step(6.,hF.w), mech=smoothstep(hF.w-1.02,hF.w-1.,u.y)*step(9.,hF.w);
  float mx=1.-hPul(u.x+.04,.08,1.,fw.x), my=1.-hPul(u.y+.03,.06,1.,fw.y); float spn=hPul(u.y,.0,st<.5?.26:.14,fw.y); float big=st>.7?1.-hPul(u.x/4.+.015,.03,1.,fw.x/4.):0.;
  float fin=clamp(max(max(mx,my),big),0.,1.); float off=step(.45,hH(vec2(floor(u.y),floor(sd*53.)))); float lit=step(1.-mix(.1,.62,off)*smoothstep(-.12,.7,hNight),h0)*smoothstep(0.,.3,hNight);
  vec3 lc=mix(vec3(1.,.84,.6),vec3(.8,.9,1.),step(.5,hH(vec2(floor(u.y),sd*9.))))*(.9+.8*h1b); lit=mix(mix(.1,.5,.5)*smoothstep(.04,.66,hNight)*.8,lit,nf);
  vec2 f=fract(u); vec3 gc;
  #if HSQ>2
  gc=hRoom(f,V,T,N,sz*vec2(2.2,1.),floor(u/vec2(2.,1.))+sd*41.,lit,lc*1.1); gc=mix(gc,tint*.05*hAU+lc*lit*.14,1.-nf);
  #else
  gc=tint*.05*hAU+lc*lit*(.1+.2*f.y);
  #endif
  gc*=mix(vec3(1.),tint*1.7+.12,.75); gc=mix(gc,tint*.22*(hAU+.35*hSunC*max(dot(N,hSunD),0.)),spn*.9); float bld=step(.68,h1b)*step(1.-fract(h0*23.)*.8,f.y)*(1.-spn); gc=mix(gc,vec3(.5)*(hAU*.35+hSunC*.03+lc*lit*.17),bld*.8*nf);
  vec3 fc=st<.35?vec3(.72,.75,.78):st<.7?vec3(.16,.17,.19):mix(vec3(.5),tint,.5);
  if(lob>.01){ float px=1.-hPul(u.x/3.+.04,.08,1.,fw.x/3.); vec3 lo=vec3(1.,.78,.5)*(.06+.75*smoothstep(.03,.6,hNight))*(.45+.55*smoothstep(0.,.7,u.y)); gc=mix(gc,lo+.04*hAU,lob); fin=mix(fin,max(px,smoothstep(.82,.82+fw.y,u.y)),lob); spn*=1.-lob; fc=mix(fc,vec3(.55,.52,.48),lob); }
  if(mech>.01){ float lv=hPul(u.y*9.,0.,.5,fw.y*9.); gc=mix(gc,vec3(0.),mech); fin=mix(fin,1.,mech); fc=mix(fc,vec3(.34,.35,.37)*(.5+.5*lv),mech); }
  fin=mix(fin,.17,(1.-nf)*(1.-max(lob,mech))*.0);
  s.alb=mix(tint*.07,hLin(fc)*(.75+.4*n2.g),fin); s.emi+=gc*(1.-fin); s.ro=mix(.045,.42,fin); s.metal=fin*.5; s.f0=mix(.16+.2*hLum(tint),.04,fin); s.refl=1.-fin*.75; s.ao*=mix(.75,1.,smoothstep(0.,1.5,hWP.y));
  vec2 wb=(vec2(h0,h1b)-.5)*.022*nf+(n1.rg-.5)*.03; N=normalize(N+(T*wb.x+vec3(0.,wb.y,0.))*(1.-fin)); // every pane sits a hair off true, which breaks up the reflections
  #endif
  if(hWet>.01){ s.alb*=1.-.28*hWet; s.ro=mix(s.ro,s.ro*.7,hWet); }
  s.N=N; }
#endif

#if SURF==0||SURF==4||SURF==9||SURF==10||SURF==11||SURF==12||SURF==15||SURF==6||SURF==7
void hProp(inout HS s,vec3 col){ vec2 u; vec3 T,B;
  #if SURF==0
  s.alb=hLin(col); s.ro=.62;
  #if HTX>0
  hTri(u,T,B); vec4 c=hTexN(hCon,u*.55), n=texture2D(hNoi,hWP.xz*.09+hWP.y*.07); s.alb*=(.74+.52*c.z)*(.84+.32*n.r); s.N=hBump(s.N,T,B,c.xy*.16); s.ro=clamp(.5+.35*c.z,.3,.9); s.alb*=mix(.8,1.,smoothstep(0.,.5,hWP.y));
  #endif
  if(hWet>.01&&hOut>.5&&s.N.y>.3){ s.alb*=1.-.3*hWet; s.ro=mix(s.ro,.25,hWet); }
  #elif SURF==4
  s.alb=hLin(col); s.ro=.9; // roofs: gravel and tar, shingles on the slopes
  #if HTX>0
  vec2 p=hWP.xz; float fw=max(length(fwidth(p)),1e-4); if(s.N.y>.9){ vec4 c=hTexN(hAsp,p*.4), n=texture2D(hNoi,p*.03); s.alb*=(.45+1.1*c.z)*(.72+.55*n.r); float sm=hPul(p.x/3.2,0.,.02,fw/3.2)+hPul(p.y/9.,0.,.008,fw/9.); s.alb*=1.-.35*min(sm,1.); float pud=smoothstep(.58,.63,n.g); s.alb*=1.-.25*pud; s.N=normalize(vec3(c.x*.4,1.,c.y*.4)); s.ro=mix(.92,mix(.3,.06,hWet),pud*(.3+.7*hWet)); }
  else if(s.N.y>.15){ T=normalize(cross(vec3(0.,1.,0.),s.N)); vec2 w=vec2(dot(hWP,T),hWP.y/max(sqrt(1.-s.N.y*s.N.y),.2)); vec2 b=w/vec2(.5,.26); vec2 f=max(fwidth(b),vec2(1e-4)); b.x+=.5*mod(floor(b.y),2.); float k=1.-smoothstep(.3,1.2,max(f.x,f.y)); s.alb*=1.+.4*(hH(floor(b))-.5)*k; s.alb*=1.-.5*hPul(b.y,0.,.12,f.y); s.alb*=1.-.35*hPul(b.x,0.,.05,f.x); }
  else { vec4 c=hTexN(hCon,hWP.xy*.3+hWP.z*.3); s.alb*=.7+.6*c.z; }
  #endif
  s.alb*=1.-.3*hWet;
  #elif SURF==6
  s.alb=hLin(col); s.ro=.93; s.wrap=.22; // cloth: a fine weave and a soft edge
  #if HTX>0
  hTri(u,T,B); vec2 q=u*190.; float k=1.-smoothstep(.6,2.2,max(fwidth(q.x),fwidth(q.y))); float w=sin(q.x)*sin(q.y); vec4 c=hTexN(hCon,u*1.7); s.alb*=(1.+.14*w*k)*(.78+.44*c.z); s.N=hBump(s.N,T,B,c.xy*.34+vec2(cos(q.x),cos(q.y))*.06*k);
  #endif
  #elif SURF==7
  s.alb=hLin(col); s.ro=.52; s.wrap=.3; s.f0=.032; // skin: light softens round the edge and warms up
  #if HTX>1
  hTri(u,T,B); vec4 c=hTexN(hCon,u*6.); s.alb*=.93+.14*c.z; s.N=hBump(s.N,T,B,c.xy*.07); s.ro=.44+.16*c.z;
  #endif
  #elif SURF==9
  s.alb=hLin(col); s.ro=.28; s.f0=.045; s.refl=1.; // car paint under clear coat, a little road dirt low down
  #if HTX>0
  { vec4 n=texture2D(hNoi,hOP.zy*.35+hOP.x*.2); float d=smoothstep(.62,.28,hOP.y+.35*n.r); s.alb=mix(s.alb,vec3(.07,.062,.05),d*.34); s.ro=mix(.2,.6,d); s.alb*=.9+.2*n.g; float fl=hH(floor(hOP.xy*260.)+floor(hOP.z*260.)); s.alb*=1.+.22*(fl-.5)*(1.-smoothstep(0.,14.,length(hCam-hWP))); }
  #endif
  #elif SURF==10
  s.alb=hLin(col); s.ro=.2; s.metal=1.; s.refl=1.; s.f0=.6; // chrome and bare metal
  #elif SURF==11
  s.alb=hLin(col); s.ro=.78; // rubber and black plastic
  #if HTX>0
  hTri(u,T,B); vec4 c=hTexN(hAsp,u*.8); s.alb*=.7+.7*c.z; s.N=hBump(s.N,T,B,c.xy*.12);
  #endif
  #elif SURF==12
  s.alb=hLin(col); s.ro=.46; s.wrap=.25; // hair
  { float q=sin(atan(hOP.x,hOP.z)*46.+hOP.y*14.)+sin(atan(hOP.x,hOP.z)*97.); s.alb*=1.+.14*q; s.N=normalize(s.N+cross(s.N,vec3(0.,1.,0.))*q*.07); }
  #else
  s.alb=hLin(col); s.ro=.35; s.f0=.05; s.refl=.5; // glossy painted things: mailboxes, hydrants, streetcars
  #if HTX>0
  hTri(u,T,B); vec4 c=hTexN(hCon,u*.6); s.alb*=.82+.36*c.z; s.ro=.3+.25*c.z;
  #endif
  #endif
}
#endif
`;
const GLMULTI=`
#if SURF==16||SURF==17
flat varying float hKi; uniform float hMul;
#if SURF==17
// what shiny things indoors mirror: a warm room with lamps in the ceiling, not the sky
vec3 hInEnv(vec3 R,float ro){ float a=atan(R.x,R.z); vec4 n=texture2D(hNoi,vec2(a*.48,R.y*.8)); vec3 w=mix(vec3(.20,.15,.11),vec3(.50,.45,.39),smoothstep(-.25,.45,R.y)); w*=mix(1.,.35+1.3*n.r,1.-ro); vec2 q=abs(fract(R.xz/max(R.y,.15)*1.1)-.5); w+=vec3(2.6,2.3,1.9)*smoothstep(.16+.25*ro,.10,max(q.x*.6,q.y))*smoothstep(.12,.45,R.y)*(1.-ro); return w*mix(.80,.50,hNight); }
// what rooms are made of: floor tiles, boards, painted walls, bricks, ceiling tiles, marble, garage floor, carpet, slats, a dance floor, brushed steel, lamps
void hRoom(inout HS s,int K,vec2 u,vec3 T,vec3 B,vec4 c,vec3 col){ vec2 f=max(fwidth(u),vec2(1e-4)); vec4 n=texture2D(hNoi,u*.07);
  if(K==15){ vec2 q=u/.45, w=f/.45; float g=min(1.,hPul(q.x,0.,.022,w.x)+hPul(q.y,0.,.022,w.y)); float id=hH(floor(q)+3.); s.alb*=(.88+.20*id)*(.86+.28*n.r)*(.90+.20*c.z); s.alb*=1.-.45*g; s.ro=mix(.22+.22*n.g+.10*c.z,.85,g); s.refl=.45*(1.-g); s.f0=.045; s.N=hBump(s.N,T,B,c.xy*.05); }
  else if(K==16){ vec2 q=vec2(u.x/.13,u.y/1.7), w=f/vec2(.13,1.7); float r=floor(q.x); q.y+=hH(vec2(r,7.))*5.; float id=hH(vec2(r,floor(q.y))); float g=min(1.,hPul(q.x,0.,.035,w.x)+hPul(q.y,0.,.004,w.y)); float gr=texture2D(hNoi,vec2(u.x*3.1+id*5.,u.y*.23+id*3.)).r, g2=texture2D(hNoi,vec2(u.x*9.,u.y*.5+id)).g; s.alb*=(.66+.58*id)*(.62+.55*gr+.28*g2); s.alb*=1.-.6*g; s.ro=.34+.28*gr; s.refl=.35; s.N=hBump(s.N,T,B,vec2((g2-.5)*.10,0.)); }
  else if(K==17){ s.alb*=(.90+.20*n.r)*(.955+.09*c.z); s.ro=.82; s.N=hBump(s.N,T,B,c.xy*.05); }
  else if(K==18){ vec2 q=u/vec2(.23,.078), w=f/vec2(.23,.078); q.x+=.5*mod(floor(q.y),2.); float g=min(1.,hPul(q.x,0.,.05,w.x)+hPul(q.y,0.,.14,w.y)); float id=hH(floor(q)+11.), k=1.-smoothstep(.4,1.4,max(w.x,w.y)); s.alb*=mix(1.,.62+.72*id,k)*(.70+.60*c.z); s.alb=mix(s.alb,vec3(.36,.33,.29)*(.7+.6*c.z),g); s.ro=.92; s.N=hBump(s.N,T,B,c.xy*.30*(1.-g)); }
  else if(K==19){ vec2 q=u/.6, w=f/.6; float g=min(1.,hPul(q.x,0.,.035,w.x)+hPul(q.y,0.,.035,w.y)); s.alb*=.93+.10*hH(floor(q)); float sp=step(.80,hH(floor(u*70.)))*(1.-smoothstep(.5,1.6,max(f.x,f.y)*70.)); s.alb*=1.-.30*sp; s.alb=mix(s.alb,vec3(.72),g); s.ro=.9; }
  else if(K==20){ vec2 q=u/.8, w=f/.8; float g=min(1.,hPul(q.x,0.,.007,w.x)+hPul(q.y,0.,.007,w.y)); float id=hH(floor(q)); vec4 a=texture2D(hNoi,u*.21+id*4.), b=texture2D(hNoi,u.yx*.47+id*2.+a.rg*.35); float v=pow(1.-abs(b.r*2.-1.),9.)*.6+pow(1.-abs(a.g*2.-1.),14.)*.5; s.alb*=(.84+.30*a.r)*(1.-.42*v); s.alb*=1.-.35*g; s.ro=.10+.10*a.b; s.refl=.8; s.f0=.045; }
  else if(K==21){ vec4 a=texture2D(hNoi,u*.19); float st=smoothstep(.60,.78,a.r*.7+n.g*.4); s.alb*=(.72+.46*c.z)*(.80+.36*n.r); s.alb*=1.-.5*st; s.ro=mix(.46,.22,smoothstep(.35,.65,a.g)); s.refl=.4; s.N=hBump(s.N,T,B,c.xy*.08); float g=hPul(u.x/4.,0.,.004,f.x/4.)+hPul(u.y/4.,0.,.004,f.y/4.); s.alb*=1.-.5*min(g,1.); }
  else if(K==22){ vec4 a=texture2D(hNoi,u*2.3), b=texture2D(hNoi,u*7.1); s.alb*=(.66+.40*a.r+.30*b.g); s.ro=.97; s.wrap=.2; s.N=hBump(s.N,T,B,(b.rg-.5)*.5); }
  else if(K==23){ float q=u.x/.11, w=f.x/.11; float g=hPul(q,0.,.10,w); float id=hH(vec2(floor(q),5.)); float gr=texture2D(hNoi,vec2(u.x*2.6+id*5.,u.y*.4+id*2.)).r; s.alb*=(.74+.42*id)*(.62+.66*gr); s.alb*=1.-.62*g; s.ro=.50; s.refl=.2; float e=fract(q); s.N=hBump(s.N,T,B,vec2((smoothstep(.20,.10,e)-smoothstep(.90,1.,e))*.5*(1.-smoothstep(.3,.9,w)),0.)); }
  else if(K==24){ vec2 q=u/.78, w=f/.78; vec2 id=floor(q); float t=floor(hT*2.), h=hH(id+t*3.17), h1=hH(id+(t-1.)*3.17), k=smoothstep(0.,.35,fract(hT*2.)); h=mix(h1,h,k); vec3 hue=clamp(abs(fract(h+vec3(0.,.667,.333))*6.-3.)-1.,0.,1.); vec2 e=abs(fract(q)-.5); float in1=smoothstep(.47,.42,max(e.x,e.y)), gl=mix(.55,1.,smoothstep(.5,.0,length(e))); float pulse=.45+.55*pow(.5+.5*sin(hT*13.1+h*6.),2.); s.alb=mix(vec3(.02),vec3(.05),in1); s.emi=mix(vec3(0.),hue*hue*1.15+.04,in1)*gl*pulse*step(.22,hH(id*1.7+t)); s.ro=.12; s.refl=.6; }
  else if(K==25){ float g=texture2D(hNoi,vec2(u.x*.6,u.y*14.)).r; s.alb*=.80+.34*g; s.metal=.85; s.ro=.26+.16*g; s.refl=.6; s.N=hBump(s.N,T,B,vec2(0.,(g-.5)*.12)); }
  else if(K==26){ s.emi=s.alb*(2.3+.9*hNight); s.alb*=.4; s.ro=.5; } // lamps and neon tubes
  else if(K==27){ float q=u.x/.076, w=f.x/.076; float a=q*6.2832, k=1.-smoothstep(.3,1.,w); s.alb*=(.82+.30*c.z)*(1.+.16*sin(a)*k); s.N=hBump(s.N,T,B,vec2(cos(a)*.55*k,0.)); s.ro=.45; s.metal=.35; s.refl=.2; } // corrugated sheet
  else { vec2 q=vec2(u.x*1.6,u.y*1.1); float t=hT*1.6, b=0.; float x=floor(u.x/.11); float lv=.35+.65*abs(sin(x*1.7+floor(t*5.)*2.3)*sin(x*.6+t*2.)); vec2 e=vec2(fract(u.x/.11),fract(u.y/.11)); float cell=step(.14,e.x)*step(.14,e.y)*(1.-smoothstep(.35,1.2,max(f.x,f.y)/.11)*.0); float y=clamp((u.y-col.r*0.-1.5)/1.9,0.,1.); vec3 c1=mix(vec3(.10,.55,1.4),vec3(1.5,.12,.75),y); s.alb=vec3(.02); s.emi=c1*cell*step(y,lv)*1.5+c1*cell*.03; s.ro=.4; } } // the wall of lights behind the DJ
#endif
// kind 40 is awning cloth: it fades away when it hangs right in front of the camera
void hMulti(inout HS s,vec3 col){ int K=int(hKi+.5); if(K==40){ K=0; if(smoothstep(4.2,6.,length(hCam-hWP))<=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))) discard; } s.alb=hLin(col); vec2 u; vec3 T,B; hTri(u,T,B); float far=length(hCam-hWP);
  #if HTX>0
  vec4 c=hTexN(hCon,u*1.3);
  #else
  vec4 c=vec4(0.,0.,.5,.5);
  #endif
  if(K<=1){ s.ro=.93; s.wrap=.20; // cloth and denim: a weave up close, soft folds
   #if HTX>0
    vec4 f=texture2D(hNoi,vec2(hOP.x*1.1+hOP.z*.8,hOP.y*.55+hOP.x*.2)); s.alb*=(.80+.40*c.z)*(.86+.28*f.r); vec2 fo=(f.rg-.5)*.9+(texture2D(hNoi,vec2(hOP.x*2.3-hOP.z*1.7,hOP.y*1.5)).rg-.5)*.5; float kn=1.-smoothstep(5.,14.,far); vec2 q=u*(K==1?vec2(640.,640.):vec2(520.,520.)); float w=K==1?sin(q.x+q.y):sin(q.x)*sin(q.y); float k=1.-smoothstep(.35,1.1,max(fwidth(q.x),fwidth(q.y))); s.alb*=1.+(K==1?.16:.09)*w*k; s.N=hBump(s.N,T,B,fo*.55+c.xy*.22);
   #endif
  } else if(K==2){ s.ro=.50; s.wrap=.32; s.f0=.030;
   #if HTX>1
    vec4 q=hTexN(hCon,u*5.); s.alb*=.94+.12*q.z; s.N=hBump(s.N,T,B,q.xy*.06); s.ro=.42+.18*q.z;
   #endif
  } else if(K==3){ s.ro=.58; s.f0=.022; s.wrap=.22; float q=sin(hOP.x*210.+hOP.y*35.)+sin(hOP.z*190.-hOP.y*28.); float k=1.-smoothstep(3.,14.,far); s.alb*=1.+.16*q*k; s.N=normalize(s.N+T*q*.05*k); }
  else if(K==4){ s.ro=.42+.2*c.z; s.f0=.045; s.refl=.15; s.alb*=.8+.4*c.z; s.N=hBump(s.N,T,B,c.xy*.10); }
  else if(K==5){ s.ro=.10; s.f0=.05; s.refl=.8; s.wrap=.35; }
  else if(K==6){ s.ro=.16; s.metal=1.; s.refl=1.; }
  else if(K==7){ s.ro=.70; s.alb*=.75+.5*c.z; s.N=hBump(s.N,T,B,c.xy*.08); }
  else if(K==8){ s.ro=.26; s.f0=.045; s.refl=.7; s.alb*=.9+.2*c.z; }
  else if(K==9){ s.ro=.05; s.f0=.05; s.refl=.55; }
  else if(K==10){ s.emi=s.alb*hMul*(.35+2.6*hNight); s.ro=.12; s.refl=.6; s.alb*=.6; }
  else if(K==11){ s.ro=.42+.2*c.z; s.metal=.75; s.refl=.35; s.alb*=.75+.5*c.z; }
  else if(K==12){ float g=texture2D(hNoi,vec2(hOP.x*.4+hOP.z*.4,(hOP.y+hOP.x*.05)*4.)).r; s.alb*=.6+.8*g; s.ro=.75; }
  else if(K==14){ vec4 n=texture2D(hNoi,hOP.xz*.31+hOP.y*.17); s.ro=.88; s.alb*=(.74+.52*c.z)*(.80+.40*n.r); s.N=hBump(s.N,T,B,c.xy*.30); }
  #if SURF==17
  else if(K>=15){ hRoom(s,K,u,T,B,c,col); }
  #endif
  else { s.ro=.8; s.wrap=.5; s.alb*=.75+.5*c.z; }
  #if SURF==17
  if(K!=10&&K!=24&&K!=26) s.emi+=s.alb*vec3(1.,.87,.70)*(.10+.16*hNight)*(.85+.25*s.N.y); // light bouncing around the room
  #elif 1
  if(hWet>.01&&hOut>.5&&K!=10){ s.alb*=1.-.22*hWet; s.ro=mix(s.ro,s.ro*.6,hWet); }
  #endif
}
#endif
`;
const GLFRAG=`
uniform vec3 diffuse,emissive; uniform float opacity;
#include <common>
#include <packing>
varying vec3 hWP,hWN,hOP,hON;
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <emissivemap_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <shadowmap_pars_fragment>
`+GLCOM+GLSURF+GLMULTI+`
#if HLN>0
uniform vec4 hLP[${HLMAX}],hLC[${HLMAX}],hLD[${HLMAX}];
#endif
#if SURF==13
 flat varying vec3 hSc;
#endif
#if SURF==5
uniform sampler2D hIsl;
#endif
float hIGN(vec2 p){ return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715)))); }
#if defined(USE_SHADOWMAP)&&NUM_DIR_LIGHT_SHADOWS>0
#ifdef HSHW
// the graphics chip compares the four nearest shadow dots and blends them itself (same sums, one lookup instead of four)
#define HSM highp sampler2DShadow
#define HMAP0 hShw0
#define HMAP1 hShw1
uniform HSM hShw0;
#if NUM_DIR_LIGHT_SHADOWS>1
uniform HSM hShw1;
#endif
float hBil(HSM m,vec2 u,float z,vec2 ms){ return textureLod(m,vec3(u,z),0.); }
#else
#define HSM sampler2D
#define HMAP0 directionalShadowMap[0]
#define HMAP1 directionalShadowMap[1]
float hCmp(sampler2D m,vec2 u,float z){ return step(z,unpackRGBAToDepth(texture2D(m,u))); }
float hBil(sampler2D m,vec2 u,float z,vec2 ms){ vec2 p=u*ms-.5,f=fract(p); vec2 b=(floor(p)+.5)/ms,e=1./ms; return mix(mix(hCmp(m,b,z),hCmp(m,b+vec2(e.x,0.),z),f.x),mix(hCmp(m,b+vec2(0.,e.y),z),hCmp(m,b+e,z),f.x),f.y); }
#endif
float hSh(HSM m,vec3 c,vec2 ms,float r){
  #if HSHD<3
  vec2 e=r/ms; return (hBil(m,c.xy,c.z,ms)*2.+hBil(m,c.xy+vec2(e.x,e.y*.4),c.z,ms)+hBil(m,c.xy+vec2(-e.x*.4,e.y),c.z,ms)+hBil(m,c.xy+vec2(-e.x,-e.y*.4),c.z,ms)+hBil(m,c.xy+vec2(e.x*.4,-e.y),c.z,ms))/6.;
  #else
  // the middle and the rim first: when those all agree (full sun or full shade, so nearly everywhere) the rest would say the same
  float a=hIGN(gl_FragCoord.xy)*6.2831,s=0.; for(int i=0;i<8;i++){ if(i==5&&(s<.001||s>4.999)) return s/5.; int j=i==0?0:8-i; float q=sqrt((float(j)+.5)/8.), t=float(j)*2.39996+a; s+=hBil(m,c.xy+vec2(cos(t),sin(t))*q*r/ms,c.z,ms); } return s/8.;
  #endif
}
float hSun(vec3 N,float nl){ vec3 c=vDirectionalShadowCoord[0].xyz; c.z+=directionalLightShadows[0].shadowBias; vec2 e=abs(c.xy-.5); float k=max(e.x,e.y), s=1.;
  #if NUM_DIR_LIGHT_SHADOWS>1
  vec3 d=vDirectionalShadowCoord[1].xyz; d.z+=directionalLightShadows[1].shadowBias; float fa=1.; if(k>.46&&max(abs(d.x-.5),abs(d.y-.5))<.495&&d.z<1.) fa=hSh(HMAP1,d,directionalLightShadows[1].shadowMapSize,1.4);
  #else
  float fa=1.;
  #endif
  if(k<.5&&c.z<1.) s=hSh(HMAP0,c,directionalLightShadows[0].shadowMapSize,directionalLightShadows[0].shadowRadius);
  return mix(s,fa,smoothstep(.46,.495,k)); }
#else
float hSun(vec3 N,float nl){ return 1.; }
#endif
// rough up shiny bumps that are smaller than a pixel, so wet roads glisten instead of sparkling
float hSAA(vec3 N,float ro){ vec3 a=dFdx(N),b=dFdy(N); float k=min(.5*(dot(a,a)+dot(b,b)),.22); return sqrt(sqrt(clamp(ro*ro*ro*ro+k,0.,1.))); }
// ---- one light on one surface: soft diffuse plus a highlight ----
vec3 hBR(HS s,vec3 V,vec3 L,vec3 I,out vec3 sp){ float nl=dot(s.N,L), d=clamp((nl+s.wrap)/(1.+s.wrap)/(1.+s.wrap),0.,1.); sp=vec3(0.); if(nl>0.){ vec3 H=normalize(L+V); float nh=max(dot(s.N,H),0.),nv=max(dot(s.N,V),.05),lh=max(dot(L,H),.05),a=max(s.ro*s.ro,.012),a2=a*a,q=nh*nh*(a2-1.)+1.; vec3 F0=mix(vec3(s.f0),s.alb,s.metal); vec3 F=F0+(1.-F0)*pow(1.-lh,5.); sp=I*nl*F*min(a2/(3.1416*q*q)*.25/(lh*lh*(s.ro+.5)),40.); }
  return I*d*s.alb*(1.-s.metal); }
// ---- every street lamp in the city, from the street grid itself (but not the posts in hDL: up to two that a car knocked over, see 27-fire-falls.js) ----
#if HSQ>1
vec3 hLampAt(HS s,vec3 V,vec3 p,vec2 l){ vec3 d=vec3(l.x,6.85,l.y)-p; float r2=dot(d,d); if(r2>900.||d.y<.2) return vec3(0.); vec2 e1=l-hDL.xy, e2=l-hDL.zw; if(min(dot(e1,e1),dot(e2,e2))<1.) return vec3(0.); vec3 L=d*inversesqrt(r2); float co=smoothstep(.12,.75,L.y), at=1./(r2+6.)*smoothstep(900.,250.,r2); vec3 sp,c=hBR(s,V,L,vec3(1.,.66,.34)*hLampI*co*at,sp); return c+sp*(.4+.6*s.wet); }
vec3 hStreet(HS s,vec3 V){ vec3 p=hWP,c=vec3(0.); if(hLampI<.01||p.y>9.||p.y<-2.||p.z>262.) return c; p.y=max(p.y,0.);
  float j=floor(p.z/80.+.5), i=floor(p.x/80.+.5), bx=floor((p.x-20.)/40.+.5)*40.+20., bz=floor((p.z-20.)/40.+.5)*40.+20.; float sx=p.x>bx?40.:-40., sz=p.z>bz?40.:-40.;
  if(j>=-9.&&j<=3.&&abs(p.z-j*80.)<36.) for(int k=-1;k<=1;k+=2){ float z=j*80.+float(k)*9.7; if(j==3.&&k==1) continue; float g3=j==3.?372.:-865.; if(bx>g3&&bx<865.) c+=hLampAt(s,V,p,vec2(bx,z)); if(bx+sx>g3&&bx+sx<865.) c+=hLampAt(s,V,p,vec2(bx+sx,z)); }
  if(i>=-10.&&i<=10.&&abs(p.x-i*80.)<36.) for(int k=-1;k<=1;k+=2){ float x=i*80.+float(k)*9.7; if(bz>-785.&&bz<235.) c+=hLampAt(s,V,p,vec2(x,bz)); if(bz+sz>-785.&&bz+sz<235.) c+=hLampAt(s,V,p,vec2(x,bz+sz)); }
  return c; }
#endif
vec3 hEnv(vec3 d,float ro){
  #if SURF==5
  vec3 c=hSkyC(vec3(d.x,d.y+.12,d.z),0.);
  #else
  vec3 c=hSkyC(d,ro);
  #endif
  #if HREF>0
  if(hOut>.5){
    #if HSQ>1
    if(d.y>.03){ vec2 q=d.xz/(d.y+.12)*.16+hT*.0016;
    #if SURF==5
    float n=texture2D(hNoi,q,4.5).r*.65+texture2D(hNoi,q*2.7+.2,5.).g*.35;
    #else
    float n=texture2D(hNoi,q).r*.65+texture2D(hNoi,q*2.7+.2).g*.35;
    #endif
    float k=smoothstep(.56-.36*hCloud-ro*.2,.80-.2*hCloud+ro*.2,n)*smoothstep(.03,.2,d.y)*(1.-ro*.5); c=mix(c,hAU*.95+hSunC*.2,k*.6); }
    #endif
    float az=atan(d.z,d.x)*5.4, f=floor(az), h=.07+.36*hH(vec2(f,3.))*hH(vec2(f,9.))+.05; float b=smoothstep(h+.015+ro*.4,h-.015-ro*.4,d.y)*smoothstep(-.22,-.02,d.y); { vec2 pa=abs(hWP.xz-vec2(-1545.,-1418.))-vec2(500.,430.); b*=smoothstep(0.,150.,max(pa.x,pa.y)); } vec2 wq=vec2(fract(az)*9.,d.y*70.); float wl=step(.55,hH(floor(wq)+f*7.))*step(.25,fract(wq.x))*step(.3,fract(wq.y));
    #if SURF==5
    b*=.22;
    #endif
    #if SURF==1
    wl=.12;
    #endif
    vec3 bc=mix(hAU*.3+hHor*.16+hSunC*.03*hH(vec2(f,5.)),vec3(1.,.72,.4)*.55,wl*hNight*(1.-ro)); c=mix(c,bc,b*.82); } // the city, as seen in windows and paint
  #endif
  return c; }
#if SURF==5
vec2 hWv(vec2 p,float t,float near){ vec4 a=texture2D(hNoi,p*.021+vec2(t*.008,t*.005)), b=texture2D(hNoi,p.yx*.047+vec2(-t*.013,t*.009)), c=texture2D(hNoi,p*.13+vec2(t*.03,-t*.021)), d=texture2D(hNoi,p.yx*.31+vec2(-t*.05,t*.06)); return vec2(.16*(a.r-.5)+.26*(b.g-.5)+.55*(c.r-.5)+.75*(d.g-.5)*near,.16*(a.g-.5)+.26*(b.r-.5)+.55*(c.g-.5)+.75*(d.r-.5)*near); }
#endif
void main(){
 vec4 dc=vec4(diffuse,opacity);
 #if SURF==2||SURF==13
  dc.rgb*=vec3(.945,.925,.894); // (the far skyline too: its window picture stretched over a whole box made a zig-zag lattice; the windows are drawn below)
 #elif SURF==3
  dc.rgb*=vec3(.45,.55,.66);
 #elif defined(USE_MAP)
  vec4 tx=texture2D(map,vUv); dc*=tx;
 #endif
 #ifdef USE_COLOR
  dc.rgb*=vColor.rgb;
 #endif
 #ifdef ALPHATEST
  if(dc.a<ALPHATEST) discard;
 #endif
 vec3 V=hCam-hWP; float dist=length(V); V/=dist; vec3 N=normalize(hWN);
 #ifdef DOUBLE_SIDED
  if(!gl_FrontFacing) N=-N;
 #endif
 #ifdef FLAT_SHADED
  N=normalize(cross(dFdx(hWP),dFdy(hWP))); if(dot(N,V)<0.) N=-N;
 #endif
 HS s; s.alb=vec3(.5); s.N=N; s.emi=vec3(0.); s.ro=.7; s.f0=.04; s.metal=0.; s.ao=1.; s.refl=0.; s.wrap=0.; s.wet=0.;
 #if SURF==1
  hGround(s,dc.rgb);
 #elif SURF==2||SURF==3
  hFacade(s,dc.rgb,V,dist);
 #elif SURF==5
  { float t=hT; vec2 p=hWP.xz; float far=smoothstep(30.,500.,dist); float nrw=smoothstep(160.,10.,dist); vec2 w=hWv(p,t,nrw); { vec4 e=texture2D(hNoi,p*.62+vec2(t*.09,-t*.07)), e2=texture2D(hNoi,p.yx*1.15+vec2(-t*.12,t*.10)); w+=((e.rg-.5)*.75+(e2.gr-.5)*.45)*nrw; } w*=(1.+1.2*hWind5())*mix(1.,.3,far); s.N=normalize(vec3(w.x*1.2,1.,w.y*1.2));
   float sh=0.,fo=0.;
   #if HWAT>1
   vec2 iu=vec2((p.x+560.)/1024.,(512.-p.y)/256.); float land=0.; if(iu.x>0.&&iu.x<1.&&iu.y>0.&&iu.y<1.){ land=textureLod(hIsl,iu,5.5).a; sh=smoothstep(.02,.5,land); } vec2 fp=p*.075+w*.05; float n0=texture2D(hNoi,p*.021+t*.002).r, r1=1.-abs(texture2D(hNoi,fp+t*.004).r*2.-1.), r2=1.-abs(texture2D(hNoi,fp.yx*1.9-t*.006).g*2.-1.); // foam: thin lace close to land, and a wash right at the edge
   float lace=smoothstep(.91,.99,r1*.62+r2*.38), near=smoothstep(.30,1.,sh+(n0-.5)*.5); fo=clamp(lace*near*.9+smoothstep(.46,.60,land+.30*(r2-.86)+.02*sin(t*.9+p.x*.35+p.y*.3))*.7,0.,1.)*mix(1.,.5,far);
   #endif
   vec3 deep=hLin(dc.rgb)*.42; deep=mix(vec3(dot(deep,vec3(.25,.55,.2))),deep,.62)*vec3(1.,1.06,.92); vec3 shal=hLin(vec3(.36,.62,.6)); s.alb=mix(deep,shal,sh*.55); s.alb=mix(s.alb,vec3(.75),fo*.8); s.ro=mix(.07,.6,fo); s.f0=.025; s.refl=1.-fo*.8;
   s.emi=s.alb*pow(clamp(dot(V,-normalize(hSunD*vec3(1.,-.3,1.))),0.,1.),3.)*hSunC*.06*(1.-fo); }
 #elif SURF==8||SURF==14
  s.alb=hLin(dc.rgb); s.ro=.75; s.wrap=.5; { float tr=pow(clamp(dot(-V,hSunD),0.,1.),2.)*.55; s.emi=s.alb*vec3(1.1,1.15,.5)*hSunC*tr*.5; }
  #if SURF==14
   s.alb*=.45+.9*clamp(hOP.y*2.2,0.,1.); s.N=normalize(mix(s.N,vec3(0.,1.,0.),.8));
  #endif
 #elif SURF==13
  // the far skyline: boxes with rows of windows
  { vec2 u=vec2(abs(hON.x)>abs(hON.z)?hOP.z:hOP.x,hOP.y)/vec2(3.4,3.4); vec2 fw=max(fwidth(u),vec2(1e-4)); float w=hPul(u.x,.25,.75,fw.x)*hPul(u.y,.25,.75,fw.y)*step(abs(N.y),.5); float nf=1.-smoothstep(.4,1.2,max(fw.x,fw.y)); float l=mix(.2,step(.75,hH(floor(u)+floor(hWP.xz*.0))),nf)*smoothstep(.2,.7,hNight); vec3 c=dc.rgb; s.alb=mix(hLin(c),vec3(.02,.03,.04),w); s.emi=vec3(1.,.72,.42)*w*l*.8; s.refl=w*.6; s.ro=mix(.9,.15,w); }
 #elif SURF==16||SURF==17
  hMulti(s,dc.rgb);
 #else
  hProp(s,dc.rgb);
 #endif
 #if SURF==17&&!defined(HOPAQ)
  s.alb*=.05; s.refl=.8;
 #endif
 #if defined(HGLASS)
  s.N=N; s.ro=.06; s.f0=.05; s.refl=1.; s.alb*=.5;
 #endif
 #if HTX>0&&SURF!=2&&SURF!=3
  s.ro=hSAA(s.N,s.ro);
 #endif
 #if SURF==2||SURF==3
 #elif defined(USE_EMISSIVEMAP)
  s.emi+=hLin(emissive)*hLin(texture2D(emissiveMap,vUv).rgb)*1.6;
 #else
  s.emi+=hLin(emissive)*1.5;
 #endif
 // ---- light it ----
 vec3 sp,c; float nl=dot(s.N,hSunD); float shd=nl>-s.wrap&&hLum(hSunC)>.002?hSun(N,nl):0.;
 #if SURF==17
 shd*=smoothstep(3.45,3.25,hOP.y); // indoors the sun only comes in through the windows and the open doors
 #endif
 c=hBR(s,V,hSunD,hSunC*shd,sp);
 float up=s.N.y*.5+.5; vec3 amb=mix(hAD,hAU,smoothstep(0.,1.,up)); amb+=hSkyC(normalize(vec3(s.N.x,.25,s.N.z)),1.)*.1*hOut; amb+=hSunC*max(-s.N.y*.5+.25,0.)*.07*hOut*smoothstep(12.,0.,hWP.y); // sky above, light bounced off the ground below
 c+=amb*s.alb*(1.-s.metal)*s.ao;
 #if HSQ>1
 c+=hStreet(s,V);
 #else
 if(hLampI>.01&&hWP.y<9.&&hWP.y>-2.){ vec2 q=hWP.xz; q-=floor(q/80.+.5)*80.; vec2 l=vec2(min(abs(abs(q.x)-20.),99.),abs(abs(q.y)-9.7)); vec2 l2=vec2(abs(abs(q.x)-9.7),abs(abs(q.y)-20.)); float d2=min(dot(l,l),dot(l2,l2))+pow(6.8-min(hWP.y,6.),2.); c+=s.alb*vec3(1.,.66,.34)*hLampI/(d2+6.)*smoothstep(700.,60.,d2)*max(s.N.y*.6+.4,0.)*step(hWP.z,250.); }
 #endif
 #if HLN>0
 for(int i=0;i<HLN;i++){ vec4 L=hLP[i]; if(L.w<=0.) break; vec3 d=L.xyz-hWP; float r2=dot(d,d); if(r2<L.w*L.w){ vec3 l=d*inversesqrt(max(r2,1e-4)); float at=1./(r2+.6+hLC[i].w)*pow(clamp(1.-r2/(L.w*L.w),0.,1.),2.); if(hLC[i].w>0.){ float q=clamp((dot(-l,hLD[i].xyz)-hLD[i].w)/(1.-hLD[i].w),0.,1.); at*=q*q*(3.-2.*q); } if(at>1e-5){ vec3 q; c+=hBR(s,V,l,hLC[i].rgb*at,q); sp+=q; } } }
 #endif
 #if NUM_POINT_LIGHTS>0
 { vec3 vp=(viewMatrix*vec4(hWP,1.)).xyz; mat3 vi=mat3(viewMatrix); for(int i=0;i<NUM_POINT_LIGHTS;i++){ vec3 d=pointLights[i].position-vp; float r=length(d); vec3 l=(d/r)*vi; float at=pointLights[i].distance>0.?pow(clamp(1.-r/pointLights[i].distance,0.,1.),max(pointLights[i].decay,1.)):1.; vec3 q; c+=hBR(s,V,l,hLin(pointLights[i].color)*1.1*at,q); sp+=q; } }
 #endif
 // ---- what it mirrors ----
 float nv=clamp(dot(s.N,V),0.,1.), g=1.-s.ro; vec3 F0=mix(vec3(s.f0),s.alb,s.metal); vec3 Fr=F0+(max(vec3(g),F0)-F0)*pow(1.-nv,5.); float mir=0.;
 #if HREF>0
  vec3 R=reflect(-V,s.N);
  #if SURF==5
   R=reflect(-V,normalize(mix(vec3(0.,1.,0.),s.N,.62))); R.y=abs(R.y)+.02; R=normalize(R); vec3 ev=hEnv(R,.6); ev=mix(vec3(hLum(ev)),ev,.72);
  #elif SURF==17
   vec3 ev=hInEnv(R,s.ro);
  #else
   vec3 ev=hEnv(R,s.ro);
  #endif
  #if SURF==9
   { vec3 R2=reflect(-V,N); float f2=.045+.955*pow(1.-clamp(dot(N,V),0.,1.),5.); ev=hEnv(R2,.05); Fr=vec3(min(f2*1.15,.9)); }
  #endif
  c+=ev*Fr*mix(g*.35,1.,s.refl)*mix(s.ao,1.,.3); mir=hLum(Fr)*s.refl*smoothstep(.5,.1,s.ro);
 #elif SURF==17
  c+=hInEnv(reflect(-V,s.N),max(s.ro,.3))*Fr*mix(g*.3,.9,s.refl);
 #else
  c+=hSkyC(reflect(-V,s.N),max(s.ro,.3))*Fr*mix(g*.3,.9,s.refl);
 #endif
 #if SURF==6||SURF==7||SURF==12
  c+=s.alb*amb*pow(1.-nv,3.)*.45; // a soft rim so people stand out
 #endif
 c+=sp+s.emi; float al=dc.a;
 #ifndef HOPAQ
  #ifdef HPANE
   al*=.35;
  #endif
  #if HREF>0&&!defined(HDEC)
   al=clamp(al*(.45+.25*hOut)+hLum(Fr)*s.refl*.9,0.,1.); c/=max(al,.25);
  #endif
 #endif
 #ifdef USE_FOG
  float ff; c=hFogF(c,-V,hWP.y,ff); mir*=1.-ff;
 #endif
 #ifdef HOPAQ
  al=1.-clamp(mir,0.,.95)*step(.8,s.N.y)*HSSR;
 #endif
 #ifdef HINL
  c=hTone(c);
  #ifdef HOPAQ
   al=1.;
  #endif
 #endif
 gl_FragColor=vec4(c,al);
}`.replace('hWind5()','hRain');
// ---- flat-colour things (signs, lamps, flashes, smoke, lines): same colours, but in the same light values as the rest ----
const GLFLAT=`
 { vec3 hc=hLin(gl_FragColor.rgb)*HGLOW; vec3 hd=normalize(hWP-hCam);
 #ifdef USE_FOG
  float ff; hc=hFogF(hc,hd,hWP.y,ff);
 #endif
 #ifdef HINL
  hc=hTone(hc);
 #endif
 gl_FragColor.rgb=hc; }`;
const GSURFID={prop:0,ground:1,res:2,glass:3,roof:4,water:5,cloth:6,skin:7,leaf:8,paint:9,chrome:10,rubber:11,hair:12,far:13,grass:14,gloss:15};
const HMATS=new Set(); // every material that has been compiled, so a settings change can rebuild them
const hsDrop=e=>{ HMATS.delete(e.target); };
function hsTrack(m){ if(!HMATS.has(m)){ HMATS.add(m); m.addEventListener('dispose',hsDrop); } }
function hsKey(){ const s=this.userData.surf||'', gl=this.userData.glow||0; return GQ.light?'hs'+GQ.key+'|'+s+'|'+gl+'|'+(this.transparent?1:0):'classic'; }
function hsDef(m){ const s=GSURFID[m.userData.surf]||0; return `#define SURF ${s}\n#define HSQ ${GQ.light}\n#define HTX ${GQ.tex}\n#define HLN ${GQ.lamps}\n#define HREF ${GQ.refl}\n#define HWET ${GQ.wet}\n#define HWAT ${GQ.water}\n#define HSHD ${GQ.shadow}\n#define HSSR ${GQ.refl>1?'1.':'0.'}\n`+(GQ.shw?'#define HSHW\n':'')+(GQ.inline?'#define HINL\n':'')+(m.transparent?'':'#define HOPAQ\n')+(m.userData.surf==='glassy'||(m.isMeshPhongMaterial&&m.transparent)?'#define HGLASS\n':'')+(m.userData.surf==='glassy'?'#define HPANE\n':'')+(m.userData.decal?'#define HDEC\n':''); }
function hsLit(sh){ hsTrack(this); Object.assign(sh.uniforms,GU); if(!GQ.light) return; const d=hsDef(this); sh.vertexShader=d+GLVERT; sh.fragmentShader=d+GLFRAG; }
function hsFlat(sh){ hsTrack(this); Object.assign(sh.uniforms,GU); if(!GQ.light) return; const d=hsDef(this)+`#define HGLOW ${(this.userData.glow||(this.blending===THREE.AdditiveBlending?.9:1.05)).toFixed(2)}\n`;
  sh.vertexShader=d+'varying vec3 hWP;\n'+sh.vertexShader.replace('#include <fog_vertex>','#include <fog_vertex>\n hWP=(inverse(viewMatrix)*mvPosition).xyz;');
  sh.fragmentShader=d+'varying vec3 hWP;\n'+sh.fragmentShader.replace('#include <fog_pars_fragment>',GLCOM).replace('#include <fog_fragment>',GLFLAT); }
for(const C of [THREE.MeshLambertMaterial,THREE.MeshPhongMaterial]){ C.prototype.onBeforeCompile=hsLit; C.prototype.customProgramCacheKey=hsKey; }
for(const C of [THREE.MeshBasicMaterial,THREE.PointsMaterial,THREE.LineBasicMaterial]){ C.prototype.onBeforeCompile=hsFlat; C.prototype.customProgramCacheKey=hsKey; }

// ================= what's made of what =================
function gfxTag(){ const s=(m,k,g)=>{ if(m){ if(k) m.userData.surf=k; if(g) m.userData.glow=g; } };
  s(MAT.res,'res'); s(MAT.glass,'glass'); s(MAT.roof,'roof'); s(MAT.plain,'prop'); s(MAT.neon,null,2.6); s(waterMat,'water'); s(SKYLINE.mat,'far'); s(farGround.material,'ground'); s(TIRE,'rubber');
  s(HEAD,null,2.4); s(TAIL,null,1.7); s(lampHeadMat,null,2.2); s(cashMat,'cloth'); s(GOLD,'chrome');
  scene.traverse(o=>{ if(!o.isMesh||Array.isArray(o.material)) return; const t=o.material.map; if(t&&GT.some(q=>q.tex===t)) o.material.userData.surf='ground'; }); }

// ================= the light, worked out once a frame from the game's own clock and weather =================
const HC1=new THREE.Color(), lin1=x=>Math.pow(Math.max(0,x),2.2), toLin=(c,k,o)=>o.set(lin1(c.r)*k,lin1(c.g)*k,lin1(c.b)*k);
let hAdapt=1;
function gfxLight(dt){ // runs after updateSky and after the modules have had their say (tunnels and story sets change the light)
  const out=Math.abs(scene.fog.color.r-SKYC.fog.r)+Math.abs(scene.fog.color.g-SKYC.fog.g)+Math.abs(scene.fog.color.b-SKYC.fog.b)<.02&&camera.position.y>-20&&camera.position.x<1200, N=NIGHT, G=GU;
  const day=1-N; G.hT.value=time; G.hNight.value=N; G.hOut.value=out?1:0; G.hDay.value=day; G.hCloud.value=WX.cloud; G.hRain.value=out?WX.rain:0; G.hWind.value=.35+WX.rain*.5+(WX.cur==='storm'?.6:0)+WX.cloud*.15; G.hFlash.value=Math.max(0,WX.flash);
  GFXR.wet+=((out&&WX.rain>.15?1:0)-GFXR.wet)*Math.min(1,dt*(WX.rain>.15?.12:.02)); G.hWet.value=out&&GFX.wet?GFXR.wet:0; // roads stay wet a while after the rain
  G.hSunD.value.copy(SUNDIR); const si=sun.intensity;
  toLin(sun.color,out?(Math.pow(si,1.35)*(2.85*day*day+.12*N)*(1-WX.cloud*.35)):si*1.2,G.hSunC.value);
  const tk=out?1.0:0; toLin(SKYC.top,1.05,G.hTop.value); toLin(SKYC.mid,1.1,G.hMid.value); toLin(SKYC.hor,1.12,G.hHor.value); toLin(scene.fog.color,1,G.hFogC.value);
  if(N>.3){ const g=(N-.3)*.05; G.hHor.value.x+=g*.9; G.hHor.value.y+=g*.62; G.hHor.value.z+=g*.5; G.hMid.value.x+=g*.12; G.hMid.value.y+=g*.1; G.hMid.value.z+=g*.16; } // city glow on the night sky
  if(out){ const u=G.hAU.value, h=HEMI.intensity*(1+.35*day), dk=1+.50*day; toLin(HEMI.color,h*.36,u); u.x=u.x*.5+(G.hMid.value.x*.45+G.hTop.value.x*.25)*(.55+.45*day)*.55; u.y=u.y*.5+(G.hMid.value.y*.45+G.hTop.value.y*.25)*(.55+.45*day)*.55; u.z=u.z*.5+(G.hMid.value.z*.45+G.hTop.value.z*.25)*(.55+.45*day)*.55;
    u.multiplyScalar(dk); u.x+=N*.026; u.y+=N*.032; u.z+=N*.050; const sb=hsLumV(G.hSunC.value)*Math.max(.15,SUNDIR.y); G.hAD.value.set(u.x*.42+sb*.055,u.y*.4+sb*.05,u.z*.38+sb*.042); G.hGrd.value.set(u.x*.34+sb*.1,u.y*.33+sb*.095,u.z*.32+sb*.085); }
  else { toLin(HEMI.color,HEMI.intensity*.62,G.hAU.value); toLin(HEMI.groundColor,HEMI.intensity*.8,G.hAD.value); G.hAD.value.x+=G.hAU.value.x*.35; G.hAD.value.y+=G.hAU.value.y*.35; G.hAD.value.z+=G.hAU.value.z*.35; G.hGrd.value.copy(G.hAD.value); toLin(HEMI.color,HEMI.intensity*.3,G.hTop.value); G.hMid.value.copy(G.hTop.value); G.hHor.value.copy(G.hTop.value).multiplyScalar(.7); }
  G.hLampI.value=out||camera.position.y>-20?clamp((N-.16)/.5,0,1)*92:0;
  if(GFX.light>1&&(shadeT-=dt)<0){ shadeT=.25; shadeV=out&&day>.3?inShade():0; }
  const want=out?(.80+.95*N*N+.22*WX.cloud*day+.42*clamp(N/.14,0,1)*clamp((.75-N)/.4,0,1))*(1+.75*Math.min(1,shadeV*1.5)*day*(1-WX.cloud*.6)):1.0; hAdapt+=(want-hAdapt)*Math.min(1,dt*1.5||1); G.hExpo.value=hAdapt; // eyes get used to the dark
  // your picture settings
  const st=GTONE[GFX.tone]||GTONE.natural; G.hGr.value.set(GFX.bright/100,GFX.contrast/100*st.c,GFX.sat/100*st.s,0); G.hGt.value.set(st.m[0],st.m[1],st.m[2]);
  poolMat.opacity*=.0; HLMAT.opacity*=GFX.lamps?.22:.6; MAT.neon.color.setScalar(.75+.65*N);
}
// standing on the shady side of the street? (then the picture brightens, like your eyes do)
let shadeT=0, shadeV=0; const SHDV=new THREE.Vector3();
function inShade(){ if(!CDS.hash||SUNDIR.y<.05) return 0; camera.getWorldDirection(SHDV); let n=0; for(const [d,u] of [[4,0],[9,-3],[9,3],[18,-5],[18,5],[30,0]]){ let x=camera.position.x+SHDV.x*d-SHDV.z*u, z=camera.position.z+SHDV.z*d+SHDV.x*u, y=Math.max(1.2,camera.position.y+SHDV.y*d*.5), hit=0; for(let s=2;s<150&&y<170;s+=4){ if(cdIn(x+SUNDIR.x*s,y+SUNDIR.y*s,z+SUNDIR.z*s)){ hit=1; break; } } n+=hit; } return n/6; }
const hsLumV=v=>v.x*.2126+v.y*.7152+v.z*.0722;
const GTONE={natural:{c:1,s:1.04,m:[1,1,1],css:''},warm:{c:1.02,s:1.1,m:[1.12,1,.82],css:'sepia(.22) saturate(1.15)'},cold:{c:1.05,s:.86,m:[.88,1,1.16],css:'saturate(.82) hue-rotate(8deg)'},film:{c:1.1,s:.9,m:[1.04,1,.94],css:'contrast(1.08) saturate(.9) sepia(.08)'},noir:{c:1.24,s:0,m:[1,1,1],css:'grayscale(1) contrast(1.25)'},comic:{c:1.16,s:1.5,m:[1.03,1,1.02],css:'contrast(1.15) saturate(1.5)'}};
const GFXR={wet:0};
