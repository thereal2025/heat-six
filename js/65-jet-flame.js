// Heat Six · Fighter jet afterburners. The Lynx you fly and the Air Force jets that chase you get a real-looking engine flame
// instead of one orange cone: a hot glow deep in the nozzle, a blue-white core, an orange plume that grows with the throttle,
// and shock diamonds (the bright rings in the exhaust) once the afterburner lights near full throttle. The flame is soft at
// its edges and tip (it fades where you look across it), flickers, and fades into the fog with the jet.
const JF={geo:null,on:new Set()};
function jfLathe(pts,seg){ const g=new THREE.LatheGeometry(pts.map(p=>new THREE.Vector2(p[0],p[1])),seg).rotateX(-Math.PI/2); return g; } // height 0..1 runs out the back (-z)
function jfGeo(){ if(JF.geo) return JF.geo;
  const dia=[[.012,.04]]; for(let k=0;k<5;k++){ const c=.13+k*.16, r=.17*(1-k*.14); dia.push([.012,c-.055],[r,c],[.012,c+.055]); } dia.push([.006,.98]);
  JF.geo={ outer:jfLathe([[.30,0],[.40,.035],[.43,.12],[.39,.3],[.31,.5],[.21,.7],[.11,.87],[.02,1]],18),
    core:jfLathe([[.21,0],[.25,.05],[.23,.2],[.17,.45],[.09,.7],[.012,1]],14),
    dia:jfLathe(dia,10), disc:new THREE.CircleGeometry(.36,18).rotateY(Math.PI) };
  return JF.geo; }
const JF_VS=`varying float vT; varying float vF; varying float vA;
void main(){ vec4 mv=modelViewMatrix*vec4(position,1.0); vec3 n=normalize(normalMatrix*normal), e=normalize(-mv.xyz), ax=normalize((modelViewMatrix*vec4(0.0,0.0,-1.0,0.0)).xyz);
  vF=abs(dot(n,e)); vA=abs(dot(ax,e)); vT=-position.z; gl_Position=projectionMatrix*mv; }`;
const JF_FS=`uniform vec3 cA; uniform vec3 cB; uniform float k; uniform float tm; uniform float sd; uniform float tail;
varying float vT; varying float vF; varying float vA;
void main(){ float t=clamp(vT,0.0,1.0); vec3 c=mix(cA,cB,smoothstep(0.0,0.75,t));
  float a=pow(max(vF,0.001),1.7*(1.0-vA*vA))*(1.0-smoothstep(tail,1.0,t))*smoothstep(0.0,0.03,t)*k*(1.0+0.6*vA);
  float fl=0.82+0.18*sin(tm*47.0+t*21.0+sd)*sin(tm*29.0-t*13.0+sd*1.7);
  gl_FragColor=vec4(c*a*fl,1.0); }`;
function jfMat(tail){ return new THREE.ShaderMaterial({uniforms:{cA:{value:new THREE.Color()},cB:{value:new THREE.Color()},k:{value:0},tm:{value:0},sd:{value:Math.random()*9},tail:{value:tail}},
  vertexShader:JF_VS,fragmentShader:JF_FS,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,fog:false}); }
// one set of flames for a jet: par is the group the old cones sit in, olds are the old cones (hidden for good)
function jfAttach(par,olds){ const G=jfGeo(), M={outer:jfMat(.3),core:jfMat(.25),dia:jfMat(.55),disc:new THREE.MeshBasicMaterial({color:0,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending})}, E=[];
  for(const o of olds){ o.material.visible=false; const e=new THREE.Group(); e.position.set(o.position.x,o.position.y,-8.66); e.visible=false;
    const mk=(g,m)=>{ const q=new THREE.Mesh(g,m); q._noHD=true; q.renderOrder=6; q.frustumCulled=false; e.add(q); return q; };
    e.outer=mk(G.outer,M.outer); e.core=mk(G.core,M.core); e.dia=mk(G.dia,M.dia); e.disc=mk(G.disc,M.disc); e.disc.position.z=.06; par.add(e); E.push(e); }
  return {E,M,T:0}; }
// T: how hard the engine is working (0 off, 1 full); the afterburner lights over the last part of the throttle
const JFC={a:new THREE.Color(),b:new THREE.Color()}, JFV=new THREE.Vector3();
function jfSet(F,T,x,y,z){ const on=T>.02; for(const e of F.E) if(e.visible!==on) e.visible=on; if(!on) return;
  const ab=clamp((T-.72)/.24,0,1), s=ab*ab*(3-2*ab), cam=camera.position, d=Math.hypot(x-cam.x,y-cam.y,z-cam.z);
  const fog=scene.fog&&scene.fog.far?clamp(1-(d-scene.fog.near)/Math.max(1,scene.fog.far-scene.fog.near),0,1):1, day=1-clamp(NIGHT,0,1)*.35;
  const fl=1+Math.sin(time*23+F.E[0].id)*.05+Math.sin(time*37.7)*.04, L=(1.0+1.9*T+4.8*s)*fl, M=F.M;
  for(const e of F.E){ e.outer.scale.z=L; e.core.scale.z=L*(.5+.15*s); e.dia.scale.z=L*.82; e.dia.visible=s>.05; }
  M.outer.uniforms.k.value=(.22*T+1.0*s)*fog*day; M.outer.uniforms.cA.value.setRGB(1,.42+.25*s,.12+.1*s); M.outer.uniforms.cB.value.setRGB(.7,.16,.03);
  M.core.uniforms.k.value=(.18*T+1.25*s)*fog; M.core.uniforms.cA.value.setRGB(.62+.2*s,.72+.15*s,1); M.core.uniforms.cB.value.setRGB(1,.5,.25);
  M.dia.uniforms.k.value=1.5*s*fog; M.dia.uniforms.cA.value.setRGB(1,.95,.78); M.dia.uniforms.cB.value.setRGB(1,.62,.32);
  for(const k of ['outer','core','dia']) M[k].uniforms.tm.value=time;
  M.disc.color.setRGB((.35+.65*T)*fog,(.08+.42*T*T+.3*s)*fog,(.02+.25*s)*fog); // the nozzle glows red-hot at idle, orange-white on afterburner
  if(s>.1&&typeof glowNow==='function'&&d<900){ const e=F.E[0]; e.getWorldPosition(JFV); glowNow(JFV.x,JFV.y,JFV.z,1.4+2.2*s,4*s,1.9*s,.6*s); } }
mod({ update(){
  if(typeof SPEC==='undefined'||!SPEC.fighter) return;
  for(const v of vehicles){ if(v.s!==SPEC.fighter||!v.m||!v.m.glow) continue; if(!v.m.jf) v.m.jf=jfAttach(v.m.g,v.m.glow);
    const T=v.isPlayer&&!v.wrecked?clamp((v.thrS||0)*(v.rpm||0),0,1):0; jfSet(v.m.jf,T,v.pos.x,v.pos.y,v.pos.z); }
  if(typeof VXJ!=='undefined') for(const J of VXJ.L){ if(!J.fl||!J.fl.length) continue; if(!J.jf){ J.jf=jfAttach(J.fl[0].parent,J.fl); }
    const T=J.dead||!J.g.visible?0:clamp(.6+(J.spd-95)/90*.4,.6,1); jfSet(J.jf,T,J.x,J.y,J.z); } } });
