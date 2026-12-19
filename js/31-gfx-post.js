// Heat Six · The new look, part 2: the sky, the shadows, the screen effects (glow, corner shading, reflections, lens) and
// switching between quality levels while the game runs. gfxRender() draws a frame; gfxApply() puts the settings in GFX into effect.

// ================= sky dome: gradient, sun, moon, stars and moving clouds =================
const SKYM=new THREE.ShaderMaterial({uniforms:Object.assign({},GU),side:THREE.BackSide,depthWrite:false,fog:false,
  vertexShader:'varying vec3 hWP; void main(){ vec4 w=modelMatrix*vec4(position,1.); hWP=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; gl_Position.z=gl_Position.w*.99999; }',
  fragmentShader:`varying vec3 hWP;\n`+GLCOM+`
  float cl(vec2 p,out float fine){ vec2 w=vec2(hT*.0011,hT*.0005); float a=texture2D(hNoi,p*.045+w).r,b=texture2D(hNoi,p*.13+w*1.7+.4).g,c=texture2D(hNoi,p*.41+w*2.6).g,e=texture2D(hNoi,p*1.3+w*3.4).g; fine=c; return a*.56+b*.26+c*.13+e*.05; }
  void main(){ vec3 d=normalize(hWP-cameraPosition); vec3 c=hSkyC(d,0.); float s=dot(d,hSunD), clr=1.-hCloud*.95, dy=hDay*hDay;
   c+=hSunC*dy*clr*(smoothstep(.99935,.9998,s)*16.+.55*pow(max(s,0.),420.)+.16*pow(max(s,0.),48.));
   if(hNight>.25&&d.y>0.){ // the moon (the sun's place in the sky after dark) and the stars
     float k=smoothstep(.25,.8,hNight)*clr; float md=acos(clamp(s,-1.,1.))/.021; if(md<1.){ vec3 u=normalize(cross(hSunD,vec3(0.,1.,0.))); vec2 q=vec2(dot(d,u),dot(d,cross(u,hSunD)))*22.; float cr=texture2D(hNoi,q*.23).r*.7+texture2D(hNoi,q*.6).g*.5; c=mix(c,vec3(.92,.93,.88)*(.55+.75*cr)*1.5,smoothstep(1.,.95,md)*k); }
     c+=vec3(.35,.42,.6)*(.16*pow(max(s,0.),200.)+.05*pow(max(s,0.),20.))*k;
     vec3 a=abs(d); vec2 p=a.y>max(a.x,a.z)?d.xz/d.y:a.x>a.z?d.zy/d.x:d.xy/d.z; p*=95.; vec2 i=floor(p); float h=hH(i+floor(d.x*2.)*31.); vec2 o=vec2(hH(i+4.),hH(i+9.))-.5; float r=length(fract(p)-.5-o*.6); c+=mix(vec3(1.,.85,.7),vec3(.75,.85,1.),hH(i+17.))*smoothstep(.16,0.,r)*step(.955,h)*(h-.95)*26.*k*smoothstep(0.,.3,d.y)*step(1.02,md)*(.75+.25*sin(hT*3.+h*400.)); }
   #if HSKY>1
   if(d.y>.005){ vec2 p=d.xz/(d.y+.09); float f,g; float n=cl(p,f); float cov=mix(.50,.30,hCloud); float den=smoothstep(cov,cov+mix(.17,.3,hCloud),n);
     if(den>.001){ vec2 sd=hSunD.xz/(abs(hSunD.y)+.35)*.5; float n2=cl(p+sd,g); float sh=smoothstep(cov-.04,cov+.34,n2); float li=exp(-sh*mix(1.5,2.2,hCloud))*(.75+.5*f); float sl=pow(max(s,0.),10.)*(1.-den)*1.6;
       vec3 cc=hAU*(1.0-.35*den)+hSunC*(.07+.40*li+sl)*mix(1.,.45,hCloud)+hMid*.18; cc+=hNight*vec3(.034,.025,.021)*(1.-.4*d.y); cc+=vec3(.7,.75,1.)*hFlash*6.*f;
       float a=den*smoothstep(.0,.16,d.y); c=mix(c,cc,a*.96); } }
   #else
   c=mix(c,hAU*1.1,hCloud*.35*smoothstep(0.,.3,d.y));
   #endif
   c+=vec3(.5,.55,.8)*hFlash*1.6;
   #ifdef HINL
   c=hTone(c); c+=(hH(gl_FragCoord.xy)-.5)/255.;
   #endif
   gl_FragColor=vec4(c,1.); }`});
SKYM.defines={HSKY:2};
const SKYD=new THREE.Mesh(new THREE.SphereGeometry(1500,24,16),SKYM); SKYD.frustumCulled=false; SKYD.renderOrder=-10; SKYD.visible=false; SKYD.matrixAutoUpdate=false; scene.add(SKYD);

// ================= screen effects =================
const POST={on:false,rt:null,w:0,h:0,dyn:1,ms:16,bl:[],ao:null,ao2:null,sr:null,need:'',speed:0,hdr:true};
const PVS='varying vec2 u; void main(){ u=position.xy*.5+.5; gl_Position=vec4(position.xy,0.,1.); }';
const pmat=(fs,un,def)=>new THREE.ShaderMaterial({vertexShader:PVS,fragmentShader:fs,uniforms:un,defines:def||{},depthTest:false,depthWrite:false});
const PU={tC:{value:null},tD:{value:null},tA:{value:null},tB:{value:null},tS:{value:null},tR:{value:null},px:{value:new THREE.Vector2()},dir:{value:new THREE.Vector2()},nf:{value:new THREE.Vector2(.3,2800)},ip:{value:new THREE.Vector2(1,1)},iv:{value:new THREE.Matrix4()},vm:{value:new THREE.Matrix4()},pm:{value:new THREE.Matrix4()},camP:{value:new THREE.Vector3()},
  thr:{value:1},amt:{value:.1},sunS:{value:new THREE.Vector3()},ray:{value:0},spd:{value:0},vig:{value:0},grain:{value:0},hurt:{value:0},aoK:{value:1},srK:{value:1},hdr:{value:1}};
const DEPTHF=`uniform sampler2D tD; uniform vec2 nf,ip; float vz(vec2 q){ float d=texture2D(tD,q).x; return nf.x*nf.y/(nf.y-d*(nf.y-nf.x)); } vec3 vp(vec2 q){ float z=vz(q); return vec3((q*2.-1.)*ip*z,-z); }
float ign(vec2 p){ return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715)))); }`;
const PM={
  // soft contact shade from the depth of the scene
  ao:pmat(DEPTHF+`varying vec2 u; uniform vec2 px; vec2 sn(vec2 q){ return (floor(q/px)+.5)*px; } void main(){ vec2 u0=u, u=sn(u0+px*.25); vec3 p=vp(u); float z=-p.z; if(z>220.){ gl_FragColor=vec4(1.); return; }
    vec3 r=vp(u+vec2(px.x,0.)),l=vp(u-vec2(px.x,0.)),t=vp(u+vec2(0.,px.y)),b=vp(u-vec2(0.,px.y)); vec3 dx=abs(r.z-p.z)<abs(p.z-l.z)?r-p:p-l, dy=abs(t.z-p.z)<abs(p.z-b.z)?t-p:p-b; vec3 n=normalize(cross(dx,dy));
    float R=mix(1.1,3.2,smoothstep(6.,90.,z)), sr=min(R/(z*ip.y*2.),.16), a=ign(gl_FragCoord.xy)*6.2831, o=0.; float asp=ip.x/ip.y;
    for(int i=0;i<AON;i++){ float k=(float(i)+.5)/float(AON), th=a+float(i)*2.39996; vec2 q=sn(u+vec2(cos(th)/asp,sin(th))*sr*k); vec3 v=vp(q)-p; float vv=dot(v,v), vn=dot(v,n); float f=max(R*R-vv,0.)/(R*R); o+=f*f*max((vn-.012*z*.12-.01)/(sqrt(vv)+.02),0.); }
    o=clamp(1.-o*AOK/float(AON),0.,1.); gl_FragColor=vec4(mix(o,1.,smoothstep(90.,220.,z)),0.,0.,1.); }`,PU,{AON:10,AOK:'2.6'}),
  aob:pmat(DEPTHF+`varying vec2 u; uniform sampler2D tA; uniform vec2 dir; void main(){ float z=vz(u), s=0.,w=0.; for(int i=-3;i<=3;i++){ vec2 q=u+dir*float(i); float k=exp(-float(i*i)*.16)*max(0.,1.-abs(vz(q)-z)/(.12+z*.02)); s+=texture2D(tA,q).x*k; w+=k; } gl_FragColor=vec4(s/max(w,1e-4),0.,0.,1.); }`,PU),
  // reflections in wet roads, puddles and the lake: walk the reflected ray across the picture until it meets something
  sr:pmat(DEPTHF+GLCOM+`varying vec2 u; uniform sampler2D tC; uniform mat4 iv,vm,pm; uniform vec3 camP; float vzL(vec2 q){ float d=textureLod(tD,q,0.).x; return nf.x*nf.y/(nf.y-d*(nf.y-nf.x)); } void main(){ vec4 c=texture2D(tC,u); float m=1.-c.a; if(m<.015){ gl_FragColor=vec4(0.); return; } float z;
    vec3 p=vp(u); z=-p.z; vec3 w=(iv*vec4(p,1.)).xyz; vec3 V=normalize(w-camP); vec3 n=vec3(0.,1.,0.); bool wat=w.y<-.5; vec2 q=wat?vec2(texture2D(hNoi,w.xz*.047+vec2(hT*.013,hT*.009)).r-.5,texture2D(hNoi,w.zx*.047-vec2(hT*.011,hT*.008)).g-.5)*.34+(vec2(texture2D(hNoi,w.xz*.21+hT*.03).r,texture2D(hNoi,w.zx*.21-hT*.027).g)-.5)*.2:(vec2(textureLod(hNoi,w.xz*.31,2.).g,textureLod(hNoi,w.zx*.31,2.).g)-.5)*.05/(1.+z*.06); n=normalize(vec3(q.x,1.,q.y)*vec3(1.,1.,1.));
    vec3 R=reflect(V,n); if(R.y<.01) R.y=.01; R=normalize(R); vec3 r=mat3(vm)*R; vec3 env=hSkyC(R,.2); float j=ign(gl_FragCoord.xy); float t=.12+z*.004*j, st=.18+z*.012; vec3 hit=vec3(0.); float ok=0.; float pt=0.;
    for(int i=0;i<34;i++){ vec3 s=p+r*t; if(s.z>-.2) break; vec4 h=pm*vec4(s,1.); vec2 k=h.xy/h.w*.5+.5; if(k.x<0.||k.x>1.||k.y<0.||k.y>1.) break; float dz=-s.z-vzL(k); if(dz>0.){ if(dz<st*2.4+.6){ float a=pt,b=t; for(int g=0;g<5;g++){ float mi=(a+b)*.5; vec3 s2=p+r*mi; vec4 h2=pm*vec4(s2,1.); k=h2.xy/h2.w*.5+.5; if(-s2.z-vzL(k)>0.) b=mi; else a=mi; } vec4 hc=textureLod(tC,k,0.); hit=min(hc.rgb,vec3(14.)); vec2 e=smoothstep(vec2(0.),vec2(.12),k)*smoothstep(vec2(0.),vec2(.12),1.-k); ok=e.x*e.y*(1.-smoothstep(120.,260.,t)); } break; } pt=t; st*=1.17; t+=st; }
    gl_FragColor=vec4((hit-env)*ok*m,1.); }`,Object.assign({},GU,PU)),
  srb:pmat(`varying vec2 u; uniform sampler2D tC; uniform vec2 px; void main(){ vec3 s=texture2D(tC,u).rgb; float n=1.; for(int i=1;i<=6;i++){ float k=float(i); float w=exp(-k*k*.06); s+=w*(texture2D(tC,u+px*vec2(.25,1.5)*k).rgb+texture2D(tC,u+px*vec2(-.25,-1.5)*k).rgb+texture2D(tC,u+px*vec2(-.8,.9)*k*.7).rgb+texture2D(tC,u+px*vec2(.8,-.9)*k*.7).rgb); n+=4.*w; } gl_FragColor=vec4(s/n,1.); }`,PU),
  // glow
  pre:pmat(`varying vec2 u; uniform sampler2D tC; uniform vec2 px; uniform float thr; vec3 g(vec2 o){ vec3 c=min(texture2D(tC,u+o*px).rgb,vec3(24.)); return c/(1.+max(c.r,max(c.g,c.b))*.35); } void main(){ vec3 c=(g(vec2(-.5,-.5))+g(vec2(.5,-.5))+g(vec2(-.5,.5))+g(vec2(.5,.5)))*.25; c=c/(1.-min(max(c.r,max(c.g,c.b))*.35,.95)); float l=max(c.r,max(c.g,c.b)); float k=clamp(l-thr*.6,0.,thr*.8); k=k*k/(1.6*thr); c*=max(k,l-thr)/max(l,1e-4); gl_FragColor=vec4(c,1.); }`,PU),
  dn:pmat(`varying vec2 u; uniform sampler2D tC; uniform vec2 px; void main(){ vec3 c=texture2D(tC,u).rgb*.25; c+=(texture2D(tC,u+px*vec2(-1.,-1.)).rgb+texture2D(tC,u+px*vec2(1.,-1.)).rgb+texture2D(tC,u+px*vec2(-1.,1.)).rgb+texture2D(tC,u+px*vec2(1.,1.)).rgb)*.125; c+=(texture2D(tC,u+px*vec2(0.,-1.6)).rgb+texture2D(tC,u+px*vec2(0.,1.6)).rgb+texture2D(tC,u+px*vec2(-1.6,0.)).rgb+texture2D(tC,u+px*vec2(1.6,0.)).rgb)*.0625; gl_FragColor=vec4(c,1.); }`,PU),
  up:pmat(`varying vec2 u; uniform sampler2D tC,tB; uniform vec2 px; uniform float amt; void main(){ vec3 c=vec3(0.); for(int x=-1;x<=1;x++) for(int y=-1;y<=1;y++){ float w=(x==0?2.:1.)*(y==0?2.:1.)/16.; c+=texture2D(tC,u+px*vec2(float(x),float(y))).rgb*w; } gl_FragColor=vec4(texture2D(tB,u).rgb+c*amt,1.); }`,PU),
  // sun rays: smear the bright parts away from the sun (soft, so half size is plenty)
  ray:pmat(GLCOM+`varying vec2 u; uniform sampler2D tB; uniform vec3 sunS; void main(){ vec2 d=(sunS.xy-u)/14.; vec3 a=vec3(0.); vec2 p=u+d*hH(gl_FragCoord.xy); float w=1.; for(int i=0;i<14;i++){ a+=min(texture2D(tB,p).rgb,vec3(1.6))*w; w*=.93; p+=d; } gl_FragColor=vec4(a,1.); }`,Object.assign({},GU,PU)),
  fin:pmat(GLCOM+`varying vec2 u; uniform sampler2D tC,tA,tB,tS,tR; uniform vec2 px,ip; uniform float amt,ray,spd,vig,grain,aoK,srK,hdr; uniform vec3 sunS;
    vec3 col(vec2 q){ return texture2D(tC,q).rgb; }
    void main(){ vec2 q=u-.5; float r2=dot(q*vec2(ip.x/ip.y*.75,1.),q*vec2(ip.x/ip.y*.75,1.)); vec3 c;
    #ifdef SPB
     float k=spd*smoothstep(.05,.34,r2); if(k>.002){ c=vec3(0.); float j=hH(gl_FragCoord.xy+fract(hT)*91.); for(int i=0;i<8;i++) c+=col(u-q*k*(float(i)+j)/8.); c/=8.; } else c=col(u);
    #else
     c=col(u);
    #endif
    #ifdef SRR
     { vec3 d=texture2D(tS,u).rgb*srK; float a=hLum(c); c=c*clamp(1.+hLum(min(d,0.))/max(a,1e-3),.2,1.)+max(d,0.); } // darken evenly, so no odd colours are left
    #endif
    #ifdef AOO
     float ao=texture2D(tA,u).x; c*=mix(1.,ao,aoK*(1.-.55*smoothstep(.5,2.,hLum(c))));
    #endif
    #ifdef BLM
     c+=texture2D(tB,u).rgb*amt;
     #ifdef RAY
     if(ray>.01) c+=texture2D(tR,u).rgb*ray*.018*(hSunC/(hLum(hSunC)+.2));
     #endif
    #endif
    #ifdef LEN
     c*=1.-vig*smoothstep(.08,.62,r2);
    #endif
    if(hdr>.5) c=hTone(c); else { c=clamp((c-.5)*hGr.y+.5,0.,1.)*hGt; c=mix(vec3(dot(c,vec3(.299,.587,.114))),c,hGr.z); c=clamp(pow(max(c,0.),vec3(1./hGr.x)),0.,1.); }
    #ifndef PLN
     float n=hH(gl_FragCoord.xy+fract(hT*7.)*113.)-.5; c+=n*(grain*(1.-.6*hLum(c))+1./255.);
    #endif
    gl_FragColor=vec4(c,1.); }`,Object.assign({},GU,PU))
};
function postFree(){ if(POST.ao1===POST.ao) POST.ao1=null; for(const k of ['rt','ao','ao1','ao2','sr','sr2','ry']) if(POST[k]){ if(POST[k].depthTexture) POST[k].depthTexture.dispose(); POST[k].dispose(); POST[k]=null; } for(const b of POST.bl) b.dispose(); POST.bl=[]; }
function postSize(){ // (re)make the off-screen pictures for the current window and settings
  const v=renderer.getDrawingBufferSize(new THREE.Vector2()), w=v.x|0, h=v.y|0, key=[w,h,GFX.aa,GFX.bloom>0,GFX.ao,GFX.refl>1,GFX.light>0,GFX.lens>1,POST.plain].join(); if(POST.need===key) return; POST.need=key; postFree(); POST.w=w; POST.h=h;
  const hf=POST.hdr&&!POST.plain?THREE.HalfFloatType:THREE.UnsignedByteType, o={minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter,format:THREE.RGBAFormat,type:hf,depthBuffer:true,stencilBuffer:false};
  const ms=GFX.aa>1&&renderer.capabilities.isWebGL2; POST.rt=ms?new THREE.WebGLMultisampleRenderTarget(w,h,o):new THREE.WebGLRenderTarget(w,h,o); if(ms) POST.rt.samples=Math.min(GFX.aa,renderer.getContext().getParameter(renderer.getContext().MAX_SAMPLES)||4);
  // a 24-bit depth texture on every preset but Classic: without one the off-screen picture gets 16-bit depth, too coarse to tell a roof from
  // the parapet on it or an island from the lake under it a few hundred metres away, so they flicker through each other in zig-zag stripes
  if((GFX.ao||GFX.refl>1||!POST.plain)&&(renderer.capabilities.isWebGL2||renderer.extensions.has('WEBGL_depth_texture'))){ const d=new THREE.DepthTexture(w,h); d.type=THREE.UnsignedIntType; d.format=THREE.DepthFormat; d.minFilter=d.magFilter=THREE.NearestFilter; POST.rt.depthTexture=d; }
  const p={minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter,format:THREE.RGBAFormat,type:hf,depthBuffer:false,stencilBuffer:false}, hw=Math.max(1,w>>1), hh=Math.max(1,h>>1);
  if(GFX.ao){ const q=Object.assign({},p,{type:THREE.UnsignedByteType}), f=GFX.ao>1?1:2; POST.ao2=new THREE.WebGLRenderTarget(hw,hh,q); POST.ao=new THREE.WebGLRenderTarget((w/f)|0,(h/f)|0,q); if(f===1) POST.ao1=new THREE.WebGLRenderTarget(hw,hh,q); else POST.ao1=POST.ao; } // High: worked out at half size, sharpened back up along the edges in the last step
  if(GFX.lens>1&&GFX.bloom&&GFX.light) POST.ry=new THREE.WebGLRenderTarget(hw,hh,p);
  if(GFX.refl>1){ POST.sr=new THREE.WebGLRenderTarget(hw,hh,p); POST.sr2=new THREE.WebGLRenderTarget(hw,hh,p); }
  if(GFX.bloom){ let a=hw,b=hh; for(let k=0;k<6&&a>7&&b>7;k++){ POST.bl.push([new THREE.WebGLRenderTarget(a,b,p),k?new THREE.WebGLRenderTarget(a,b,p):new THREE.WebGLRenderTarget(a,b,p)]); a>>=1; b>>=1; } POST.bl=POST.bl.flat(); }
}
const SV3=new THREE.Vector3();
function postRun(){
  const U=PU, W=POST.w, H=POST.h, rt=POST.rt; U.nf.value.set(camera.near,camera.far); const t=Math.tan(camera.fov*Math.PI/360); U.ip.value.set(t*camera.aspect,t); U.tD.value=rt.depthTexture||null; U.hdr.value=GFX.light?1:0;
  if(GFX.ao){ U.px.value.set(1/W,1/H); gfxQuad(PM.ao,POST.ao1); U.tA.value=POST.ao1.texture; const k=GFX.ao>1?.8:1.2; U.dir.value.set(k/POST.ao1.width,0); gfxQuad(PM.aob,POST.ao2); U.tA.value=POST.ao2.texture; U.dir.value.set(0,k/POST.ao1.height); gfxQuad(PM.aob,POST.ao); U.tA.value=POST.ao.texture; }
  if(GFX.refl>1&&GFX.light){ U.tC.value=rt.texture; U.iv.value.copy(camera.matrixWorld); U.vm.value.copy(camera.matrixWorldInverse); U.pm.value.copy(camera.projectionMatrix); U.camP.value.copy(camera.position); gfxQuad(PM.sr,POST.sr); U.tC.value=POST.sr.texture; U.px.value.set(1/POST.sr.width,1/POST.sr.height); gfxQuad(PM.srb,POST.sr2); U.tS.value=POST.sr2.texture; }
  if(GFX.bloom&&POST.bl.length){ const B=POST.bl, n=B.length/2; U.thr.value=GFX.light?1.15/Math.max(.5,GU.hExpo.value):.82; U.tC.value=rt.texture; U.px.value.set(1/W,1/H); gfxQuad(PM.pre,B[0]);
    for(let k=1;k<n;k++){ U.tC.value=B[(k-1)*2].texture; U.px.value.set(1/B[(k-1)*2].width,1/B[(k-1)*2].height); gfxQuad(PM.dn,B[k*2]); }
    let last=B[(n-1)*2]; for(let k=n-2;k>=0;k--){ U.tC.value=last.texture; U.tB.value=B[k*2].texture; U.px.value.set(1/last.width,1/last.height); U.amt.value=.82; gfxQuad(PM.up,B[k*2+1]); last=B[k*2+1]; }
    U.tB.value=last.texture; U.amt.value=GFX.bloom>1?.2:.1; }
  // the sun on the screen, for the rays
  SV3.copy(SUNDIR).multiplyScalar(900).add(camera.position).project(camera); const vis=SV3.z<1&&Math.abs(SV3.x)<1.5&&Math.abs(SV3.y)<1.5; U.sunS.value.set(SV3.x*.5+.5,SV3.y*.5+.5,0); U.ray.value=vis&&GU.hOut.value>.5?Math.max(0,1-NIGHT*1.6)*(1-WX.cloud*.8)*clamp(1.6-Math.max(Math.abs(SV3.x),Math.abs(SV3.y)),0,1):0;
  if(POST.ry&&U.ray.value>.01){ gfxQuad(PM.ray,POST.ry); U.tR.value=POST.ry.texture; }
  U.spd.value=POST.speed; U.vig.value=GFX.lens>1?.42:GFX.lens?.24:0; U.grain.value=GFX.lens>1?.035:0; U.aoK.value=GFX.ao>1?.95:.85; U.srK.value=1; U.px.value.set(1/W,1/H); U.tC.value=rt.texture;
  gfxQuad(PM.fin,null);
}

// ================= shadows =================
const sun2=new THREE.DirectionalLight(0x000000,0); sun2.visible=false; sun2.castShadow=true; sun2.shadow.mapSize.set(2048,2048); Object.assign(sun2.shadow.camera,{left:-420,right:420,top:420,bottom:-420,near:10,far:1600}); sun2.shadow.autoUpdate=false; sun2.shadow.bias=-.0012; sun2.shadow.normalBias=.5; scene.add(sun2); scene.add(sun2.target);
const SHQ={0:null,1:{m:2048,r:150,s:1.2},2:{m:2048,r:95,s:1.35},3:{m:4096,r:120,s:1.7},4:{m:4096,r:78,s:1.9,far:true}}, SHS={t:0,x:1e9,z:1e9,p:new THREE.Vector3(0,260,0),q:new THREE.Vector3()}; // p, q: where the camera code put the sun (a paused game draws the same spot again)
function shadowSet(){ const q=SHQ[GFX.shadow], on=!!q; sun.castShadow=on; const c=q||SHQ[1], s=sun.shadow; if(s.mapSize.x!==c.m){ s.mapSize.set(c.m,c.m); if(s.map){ s.map.dispose(); s.map=null; } }
  Object.assign(s.camera,{left:-c.r,right:c.r,top:c.r,bottom:-c.r}); s.camera.updateProjectionMatrix(); const hd=GFX.light>0; s.bias=hd?-.0006:-.0008; s.normalBias=hd?c.r/c.m*1.6:0; s.radius=hd?c.s:1; sun2.visible=hd&&!!(q&&q.far); SHS.t=0; }
const SA=new THREE.Vector3(), SB=new THREE.Vector3(), SC=new THREE.Vector3();
function shadowAim(dt){ // look a little ahead of the camera, and move in whole shadow pixels so edges don't crawl
  if(!GFX.light||!GFX.shadow) return; if(dt>0){ SHS.p.copy(sun.position); SHS.q.copy(sun.target.position); } else { sun.position.copy(SHS.p); sun.target.position.copy(SHS.q); } const q=SHQ[GFX.shadow], T=sun.target.position, D=SA.copy(sun.position).sub(T), L=D.length(); if(L<1) return; D.divideScalar(L);
  if(q.r<140&&GU.hOut.value>.5&&camera.position.y<60){ camera.getWorldDirection(SB); SB.y=0; SB.normalize(); T.addScaledVector(SB,q.r*.45); }
  const rx=SB.set(0,1,0).cross(D).normalize(), up=SC.copy(D).cross(rx), px=2*q.r/q.m, a=T.dot(rx), b=T.dot(up); T.addScaledVector(rx,Math.round(a/px)*px-a).addScaledVector(up,Math.round(b/px)*px-b); sun.position.copy(T).addScaledVector(D,L);
  if(sun2.visible){ SHS.t-=dt; if(SHS.t<=0||hyp(T.x-SHS.x,T.z-SHS.z)>45){ SHS.t=1.2; SHS.x=T.x; SHS.z=T.z; sun2.target.position.copy(T); sun2.position.copy(T).addScaledVector(D,800); sun2.shadow.needsUpdate=true; } } }

// shadows read by the graphics chip (above Classic): the shadow picture keeps only depth, and four nearby dots are compared and blended in one lookup
const SHW={dummy:null};
function shwNew(n){ const rt=new THREE.WebGLRenderTarget(n,n,{minFilter:THREE.NearestFilter,magFilter:THREE.NearestFilter,format:THREE.RGBAFormat,depthBuffer:true,stencilBuffer:false,generateMipmaps:false}), d=new THREE.DepthTexture(n,n,SHW.t||THREE.UnsignedShortType); d.format=THREE.DepthFormat; d.minFilter=d.magFilter=THREE.LinearFilter; d.generateMipmaps=false;
  d.onUpdate=()=>{ const gl=GP.gl; gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE); gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_COMPARE_FUNC,gl.LEQUAL); }; rt.depthTexture=d; rt._hw=0; return rt; }
function shwInit(rt){ // make it on the card now, then take the colour picture off it (and shrink that to one dot): only depth is drawn
  const gl=GP.gl, pr=renderer.getRenderTarget(), pa=renderer.getActiveCubeFace(), pm=renderer.getActiveMipmapLevel(); renderer.setRenderTarget(rt); gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,null,0);
  renderer.state.bindTexture(gl.TEXTURE_2D,renderer.properties.get(rt.texture).__webglTexture); gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,null); renderer.state.bindTexture(gl.TEXTURE_2D,null); renderer.setRenderTarget(pr,pa,pm); rt._hw=1; }
function shwFrame(){ const on=GQ.shw&&GQ.light>0; for(const L of [sun,sun2]){ const s=L.shadow; if(on&&L.castShadow&&L.visible){ if(!s.map||s.map._hw===undefined){ if(s.map) s.map.dispose(); s.map=shwNew(s.mapSize.x); s.camera.updateProjectionMatrix(); s.needsUpdate=true; } if(!s.map._hw) shwInit(s.map); } else if(s.map&&s.map._hw!==undefined){ s.map.dispose(); s.map=null; s.needsUpdate=true; } }
  if(on){ if(!SHW.dummy){ SHW.dummy=shwNew(1); shwInit(SHW.dummy); } const d=SHW.dummy.depthTexture; GU.hShw0.value=sun.shadow.map?sun.shadow.map.depthTexture:d; GU.hShw1.value=sun2.visible&&sun2.shadow.map?sun2.shadow.map.depthTexture:d; } }

// ================= drawing a frame, and switching quality =================
// cars and people out of view are skipped whole for the main picture: three.js would otherwise test every one of their parts, every frame.
// Their shadows still count: one that falls into view keeps its car or person. Reflections and the game itself see everything as always.
const VCU={F:new THREE.Frustum(),M:new THREE.Matrix4(),S:new THREE.Sphere(),D:new THREE.Vector3(),H:[]};
function vcHide(){ const F=VCU.F, S=VCU.S, H=VCU.H, D=VCU.D.copy(sun.position).sub(sun.target.position); H.length=0; if(sun2.visible&&sun2.shadow.needsUpdate) return; /* the far shadow picture is only redrawn now and then: let it see everything */ F.setFromProjectionMatrix(VCU.M.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
  const L=D.length()||1, sh=sun.castShadow&&L>1, dy=Math.max(.2,D.y/L), kx=-D.x/L/dy, kz=-D.z/L/dy; // where a shadow lands, per metre of height
  const out=(g,x,y,z,r,h)=>{ const s=sh?h:0; S.center.set(x+kx*s*.5,y+h*.5,z+kz*s*.5); S.radius=r+h*.5+Math.hypot(kx,kz)*s*.5+2; if(F.intersectsSphere(S)) return; g.visible=false; H.push(g); };
  for(const v of vehicles){ const g=v.mesh; if(!g||!g.visible||g.parent!==scene||v.isPlayer) continue; const s=v.s, r=Math.max(s.L||5,s.span||s.w||2)*.5+1; out(g,g.position.x,g.position.y,g.position.z,r,s.air?12:4.5); }
  for(const A of [peds,officers]) for(const p of A){ const g=p.g; if(!g||!g.visible||g.parent!==scene) continue; out(g,g.position.x,g.position.y,g.position.z,1.2,2.2); } }
function vcShow(){ const H=VCU.H; for(let i=0;i<H.length;i++) H[i].visible=true; H.length=0; }
let gfxBusy=false;
function gfxRender(){ camera.updateMatrixWorld(); shwFrame(); GU.hCam.value.setFromMatrixPosition(camera.matrixWorld); if(SKYD.visible){ SKYD.matrix.makeTranslation(camera.position.x,camera.position.y,camera.position.z); SKYD.matrixWorldNeedsUpdate=true; } if(POST.on){ postSize(); culFrame(camera); renderer.setRenderTarget(POST.rt); vcHide(); renderer.render(scene,camera); vcShow(); CUL.ready=false; postRun(); } renderer.setRenderTarget(null); if(!POST.on){ culFrame(camera); vcHide(); renderer.render(scene,camera); vcShow(); CUL.ready=false; } }
function gfxPR(){ return Math.min(window.devicePixelRatio||1,1.6)*GFX.scale*(GFX.smart?POST.dyn:1); }
function gfxResize(){ if(GP.busy) return; const r=gfxPR(); if(Math.abs(renderer.getPixelRatio()-r)>.001) renderer.setPixelRatio(r); }
function gfxApply(first){ // make the screen match GFX
  const G=GFX, hd=G.light>0; POST.hdr=renderer.capabilities.isWebGL2&&!!renderer.getContext().getExtension('EXT_color_buffer_float');
  const fx=(G.bloom||G.ao||G.blur||G.lens||(hd&&G.refl>1)); POST.on=!!fx&&POST.hdr; POST.plain=!hd&&!fx; const ca=renderer.getContextAttributes().antialias; if(!POST.on&&POST.hdr&&(hd&&G.aa<2&&ca||G.aa>1&&!ca)) POST.on=true; // (edges off, or on when the screen itself can't: draw through a picture that does it right)
  gfxResize(); SETT.render=G.draw;
  GQ.light=G.light; GQ.tex=hd?G.tex:0; GQ.lamps=hd?G.lamps:0; GQ.refl=hd?(G.refl>1&&!POST.on?1:G.refl):0; GQ.wet=hd?Math.max(0,G.wet-0):0; GQ.water=hd?G.water:0; GQ.shadow=G.shadow; GQ.shw=hd&&G.shadow>0&&renderer.capabilities.isWebGL2&&!SHW.off; GQ.inline=hd&&!POST.on;
  const key=[GQ.light,GQ.tex,GQ.lamps,GQ.refl,GQ.wet,GQ.water,GQ.shadow<3?2:3,GQ.inline?1:0,GQ.shw?1:0].join('.');
  if(hd&&(HBAKE.size!==[256,256,512,1024][GQ.tex])) gfxBake([256,256,512,1024][GQ.tex]);
  GU.hIsl.value=ISLE.tex; shadowSet();
  srtSet(hd); const skyOn=hd&&G.sky>0; SKYD.visible=skyOn; scene.background=skyOn?null:skyTex; moon.material.visible=sunDisc.material.visible=stars.material.visible=!skyOn; SKYM.defines={HSKY:G.sky}; if(GQ.inline) SKYM.defines.HINL=1; SKYM.needsUpdate=true;
  const D=PM.fin.defines={}; if(POST.plain) D.PLN=1; if(G.blur) D.SPB=1; if(G.ao) D.AOO=1; if(G.bloom) D.BLM=1; if(G.lens) D.LEN=1; if(G.lens>1&&G.bloom&&hd) D.RAY=1; if(hd&&G.refl>1&&POST.on) D.SRR=1; PM.fin.needsUpdate=true; PM.ao.defines={AON:G.ao>1?18:10,AOK:G.ao>1?'6.0':'5.2'}; PM.ao.needsUpdate=true;
  if(GQ.key!==key){ GQ.key=key; for(const m of HMATS) m.needsUpdate=true; }
  if(!POST.on) postFree(), POST.need='';
  // brightness and so on: worked into the picture by the new renderer, a simple filter on the old one
  const st=GTONE[G.tone]||GTONE.natural; renderer.domElement.style.filter=hd||POST.on?'':[G.bright!==100?`brightness(${G.bright}%)`:'',G.contrast!==100?`contrast(${G.contrast}%)`:'',G.sat!==100?`saturate(${G.sat}%)`:'',st.css].join(' ').trim();
  if(!hd&&POST.on) GU.hGr.value.set(G.bright/100,G.contrast/100*st.c,G.sat/100*(POST.plain&&st===GTONE.natural?1:st.s),0), GU.hGt.value.set(...st.m);
  if(typeof gfxModels==='function') gfxModels(first); if(typeof gfxCity==='function') gfxCity(first); if(typeof fxSetup==='function') fxSetup(first);
  if(hd){ gfxRefresh(); } else { skyT=0; updateSky(0); }
  if(typeof gfxWarm==='function') gfxWarm();
  $('fps').hidden=!G.showfps; gpBuild(POST.on?[SKYM,PM.fin,...(G.ao?[PM.ao,PM.aob]:[]),...(hd&&G.refl>1?[PM.sr,PM.srb]:[]),...(G.bloom?[PM.pre,PM.dn,PM.up]:[]),...(D.RAY?[PM.ray]:[])]:[]);
}
function gfxLater(){ GP.want=true; stillDirty(); } // put the settings into effect with the next frame (so quick changes in the menu don't pile up)
function gfxWait(dt){ // true while the shaders for new settings are still being built
  if(!GP.busy){ if(!GP.want) return false; GP.want=false; gfxApply(); } gpTick(); gpNote(); if(!GP.busy&&GP.want) return gfxWait(dt); return GP.busy; }
function gfxRefresh(){ updateSky(0); modAll('pose'); if(GFX.light) gfxLight(0); } // light it again after a change while the game stands still
let FPS={t:0,n:0,ms:16.7,slow:0,auto:0,drops:0};
function gfxTick(real){ // real: seconds since the last frame. Frame counter, smart resolution, and the first-visit check
  if(document.hidden||GP.busy) return; if(real>.25){ if(real<2&&GFX.auto&&FPS.drops<4&&(state==='start'||state==='play')) gfxWatch(real); return; } FPS.ms+=(real*1000-FPS.ms)*.06; FPS.t+=real; if(FPS.t>.5){ FPS.t=0; const tx=Math.round(1000/FPS.ms)+' FPS'; if(GFX.showfps) $('fps').textContent=tx; if($('stF')) $('stF').textContent=tx;
    if(GFX.smart){ const lim=GFX.fps?1000/GFX.fps+3:19; const d=POST.dyn; if(FPS.ms>lim+4&&d>.55) POST.dyn=Math.max(.55,d-.08); else if(FPS.ms<lim&&d<1) POST.dyn=Math.min(1,d+.04); if(POST.dyn!==d) gfxResize(); } else if(POST.dyn!==1){ POST.dyn=1; gfxResize(); } }
  if(GFX.auto&&FPS.drops<4&&(state==="start"||state==="play")) gfxWatch(real);
}
// the first guess can be too much for a computer: measure a few seconds at a time (only while the window is in front) and go one step down when it is slow.
// If two steps down change nothing, the graphics were not the problem (a 30 fps battery saver, a busy computer): go back up and leave it alone.
const GWA={w:2,t:0,n:0,k:0,base:0,from:null};
function gfxStep(n){ gfxSetPreset(n); gfxApply(); gfxSave(); FPS.ms=16; GWA.w=2; if(typeof menuTip==="function"&&state==="start") menuTip("start"); }
function gfxWatch(real){ const A=GWA; if(!document.hasFocus()){ A.t=A.n=0; A.w=2; return; } if(A.w>0){ A.w-=real; A.t=A.n=0; return; } A.t+=real; A.n++; if(A.t<(state==="start"?4:8)) return; const ms=A.t*1000/A.n; A.t=A.n=0; if(ms<=36){ A.k=0; return; }
  if(A.k>=2&&ms>A.base*.85){ FPS.drops=9; gfxStep(A.from); return; } const i=GFXPN.indexOf(GFX.preset); if(i<=0) return; if(!A.k){ A.base=ms; A.from=GFX.preset; } A.k++; FPS.drops++; gfxStep(GFXPN[i-1]);
  if(state==="play") toast("Graphics turned down to "+GFXP[GFX.preset].lb+" so it runs smoothly. Change it in Settings.","gold"); }
