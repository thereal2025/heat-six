// Heat Six · Vehicle fixes. Missiles you can watch (a motor flame, a smoke trail, a real explosion, an airburst when they miss),
// police interceptor jets that scramble when you fly off in a plane with 3+ stars (they lock on to you, and you to them), the police
// helicopter on the lock-on list too, explosions that go off where they happen (up in the air, on a roof, on a highway deck), the
// LedgeWalk lean back you can actually see, the radio's Off (hold the radio button), and a word when the Far camera goes on or off.
// The fighter's lock-on and the missiles' flight live with the fighter in js/49-pearson.js; this file has what they use.

const VXF={fy:null,W:null}, VXV=new THREE.Vector3(), VXV2=new THREE.Vector3(), VXE=new THREE.Euler(0,0,0,'YXZ');
// a controller button by what the game calls it (0 A, 1 B, 2 X...), through your own Controls while you play
function vxPadDown(i){ let gp=null; try{ gp=getPad(); }catch(e){} if(!gp) return false; const j=remapOn()?PADMAP[i]:i, b=j>=0?gp.buttons[j]:null; return !!(b&&b.pressed); }
// one toast that changes its words instead of stacking up new ones (radio stations, the camera)
function vxToast1(o,t){ let d=o.el; if(!d||!d.isConnected||d.classList.contains('out')){ d=o.el=document.createElement('div'); d.className='toast panel'; toastsEl.appendChild(d); while(toastsEl.children.length>4) toastsEl.firstChild.remove(); }
  d.textContent=t; clearTimeout(o.t1); clearTimeout(o.t2); o.t1=setTimeout(()=>d.classList.add('out'),2300); o.t2=setTimeout(()=>d.remove(),2700); }

// ================= explosions where they happen =================
// Explosions used to go off at street level whatever blew up (fireball(x,z)): a jet hit at 300 m left a fireball on the road below.
// Up in the air, on a roof or a highway deck they now go off right there: a fireball in a ball of black smoke, sparks, bits of wreck
// and a few burning pieces that arc down trailing smoke, with the boom and a shake that fades with distance.
const VXDEB=[];
function vxAirFx(x,y,z,k){ k=k||1;
  if(!FXQ){ const f=fxGet(FXG); f.kind='fb'; f.life=.7; f.m.material.color.set('#ff8a1f'); f.m.position.set(x,y,z); for(let i=0;i<8;i++) puff(x+rnd(-2,2)*k,y+rnd(-1.2,1.2)*k,z+rnd(-2,2)*k); flash(x,y,z,3.2*k,'#ffd27a',.16); return; } // Classic: the old fireball, just where it belongs
  const c=camera.position, d=Math.hypot(x-c.x,y-c.y,z-c.z), far=d>320?.4:d>160?.7:1, R=Math.random;
  light(x,y,z,520*k,235*k,66*k,70*k,.8,12); light(x,y,z,90*k,34*k,8*k,34*k,2.2,4);
  fx('glow',x,y,z,0,0,0,{s:17*k,c:[9,5,2],l:1.6}); fx('star',x,y,z,0,0,0,{s:10*k,m:.8,l:1.4});
  for(let i=0,n=Math.max(8,some(30*k)*far);i<n;i++){ const a=R()*TAU, e=Math.acos(R()*2-1), q=(3.5+R()*10)*k; fx('blast',x+r11()*.6,y+r11()*.6,z+r11()*.6,Math.cos(a)*Math.sin(e)*q,Math.cos(e)*q+1,Math.sin(a)*Math.sin(e)*q,{s:(1.05+R()*.8)*k,m:.45+R()*1.1,l:1.25}); }
  for(let i=0,n=Math.max(4,some(12*k)*far);i<n;i++) fx('fire',x+r11()*2*k,y+r11()*2*k,z+r11()*2*k,r11()*3,r11()*3+1,r11()*3,{s:(2.4+R()*1.6)*k,l:1.6}); // the heart of the fireball
  for(let i=0,n=Math.max(6,some(22*k)*far);i<n;i++){ const a=R()*TAU, e=Math.acos(R()*2-1), q=(1.5+R()*5)*k; fx('black',x+r11()*k,y+r11()*k,z+r11()*k,Math.cos(a)*Math.sin(e)*q,Math.cos(e)*q*.6+1.5,Math.sin(a)*Math.sin(e)*q,{s:(.95+R()*.6)*k,l:1.3}); }
  for(let i=0,n=some(70*k)*far;i<n;i++){ const a=R()*TAU, e=Math.acos(R()*2-1), q=10+R()*22; fx('spark',x,y,z,Math.cos(a)*Math.sin(e)*q,Math.cos(e)*q,Math.sin(a)*Math.sin(e)*q,{l:2,s:1.5}); }
  for(let i=0,n=some(24*k)*far;i<n;i++) fx('ember',x+r11()*2*k,y+r11()*2*k,z+r11()*2*k,r11()*6,r11()*6+2,r11()*6);
  if(d<260) for(let i=0,n=some(16*k);i<n;i++){ const a=R()*TAU, q=4+R()*12; bit('chip',x,y,z,Math.cos(a)*q,R()*10-2,Math.sin(a)*q,.06+R()*.2,.02+R()*.05,.06+R()*.22,['#1b1b1c','#2b2a29','#3a3836','#55504a'][R()*4|0],5+R()*4); }
  for(let i=0,n=Math.round((3+R()*3)*k*Math.min(1,FQ+.3));i<n&&VXDEB.length<24;i++){ const a=R()*TAU, e=Math.acos(R()*1.6-.6), q=(9+R()*16)*k; VXDEB.push({x,y,z,vx:Math.cos(a)*Math.sin(e)*q,vy:Math.cos(e)*q+4,vz:Math.sin(a)*Math.sin(e)*q,t:0,l:1.6+R()*1.6,e:0}); } }
// the burning pieces: fall, trail fire and smoke, go out
function vxDebTick(dt){ for(let i=VXDEB.length-1;i>=0;i--){ const b=VXDEB[i]; b.t+=dt; b.vy-=GRAV*.55*dt; const k=Math.exp(-.6*dt); b.vx*=k; b.vz*=k; b.x+=b.vx*dt; b.y+=b.vy*dt; b.z+=b.vz*dt;
    if(b.t>b.l||!FXQ||b.y<groundAt(b.x,b.z)){ VXDEB.splice(i,1); continue; }
    const f=1-b.t/b.l; fx('fire',b.x,b.y,b.z,r11()*.5,r11()*.5,r11()*.5,{s:.45+.5*f,l:.7}); b.e+=dt; if(b.e>.05){ b.e=0; fx('black',b.x,b.y,b.z,r11()*.4,.6,r11()*.4,{s:.28+.25*f,l:.55}); } } }
// the explosion you see and hear (and feel, close up)
function vxAirBoom(x,y,z,k){ k=k||1; vxAirFx(x,y,z,k); const c=camera.position, d=Math.hypot(x-c.x,y-c.y,z-c.z);
  if(HSA()){ try{ HSAudio.explosion({x,z},clamp(1.3*k,.5,2)); }catch(e){} } else if(d<600){ bang(Math.min(1,k),1.3,500); thud(Math.min(1,k)); }
  shakeAmt=Math.max(shakeAmt,clamp((2-d/45)*k,0,1.6)); if(d<120) rumble(clamp(1-d/120,0,1)*k,1,400); }
// blast() for when it isn't at street level: what's near gets hurt by the real distance, not by what's on the street below.
// Low down (a roof, a highway deck) the game's own blast hooks still hear about it; high up only what flies can be in reach.
function vxAirBlast(x,y,z,R,other,k){ vxAirBoom(x,y,z,k===undefined?clamp(R/11,.5,1.3):k); const gy=groundAt(x,z), low=y-gy<30;
  for(const o of [...vehicles]){ if(o.exploded) continue; const dx=o.pos.x-x, dy=o.pos.y+(o.s.wy||1)-y, dz=o.pos.z-z, d=Math.hypot(dx,dy,dz); if(d>R||(low&&!blastHits(x,y,z,o.pos.x,o.pos.z,o.pos.y+1))) continue; if(!other) o.meT=time;
    if(d<R*.42&&!o.isPlayer&&!o.s.armored){ explode(o); continue; } o.vx+=dx/(d||1)*(R-d)*1.4; o.vz+=dz/(d||1)*(R-d)*1.4; damage(o,(R-d)*10,o.isPlayer?R-d:0); }
  if(P.mode==='foot'&&P.lock<=0&&(!P.zone||P.zone==='sky')){ const py=P.zone==='sky'?P.yo:pY(), d=Math.hypot(P.x-x,py+1-y,P.z-z); if(d<R*.8&&(!low||blastHits(x,y,z,P.x,P.z,py+1.1))) hurt((R*.8-d)*10); }
  const U=AIRU.u; if(U&&!U.dead&&Math.hypot(U.x-x,U.y-y,U.z-z)<R+3) airHurt(999);
  for(const J of VXJ.L) if(!J.dead){ const d=Math.hypot(J.x-x,J.y-y,J.z-z); if(d<R+5) vxJetHurt(J,(R+5-d)*45); }
  if(low) modAll('blast',x,y,z,R); modAll('boom',x,y,z,R);
  if(!other&&low){ const pp=playerPos(); if(hyp(pp.x-x,pp.z-z)<140) crime(2,'Explosion',.9,x,z,true); } }
{ const B0=blast; blast=function(x,y,z,R,other){ if(y>groundAt(x,z)+8) return vxAirBlast(x,y,z,R,other); return B0(x,y,z,R,other); }; }
{ const E0=explode; explode=function(v){ if(v.exploded||!(v.pos.y>groundAt(v.pos.x,v.pos.z)+2.5)) return E0(v); VXF.fy=v.pos.y+(v.s.wy||1); try{ return E0(v); } finally { VXF.fy=null; } }; }
{ const F0=fireball; fireball=function(x,z){ if(VXF.fy!=null){ const y=VXF.fy; VXF.fy=null; return vxAirFx(x,y,z,1); } return F0(x,z); }; }
// online: someone else's explosion up in the air (their missile, their jet) goes off up there for you too
{ const NB=netBoom; netBoom=function(m){ const x=+m.x, y=+m.y, z=+m.z; if(!isFinite(x)||!isFinite(y)||!isFinite(z)||y<=groundAt(x,z)+8) return NB(m);
    const c=camera.position, R=clamp(+m.R||9,1,16); if(Math.hypot(x-c.x,y-c.y,z-c.z)>1500) return; vxAirBoom(x,y,z,clamp(R/11,.5,1.3));
    if(netSafe(m.f)||P.lock>0||CUT.on||!netInGame()) return;
    if(P.mode==='car'&&P.car){ const v=P.car, d=Math.hypot(v.pos.x-x,v.pos.y+(v.s.wy||1)-y,v.pos.z-z); if(d<R){ NET.hit={id:m.f,w:'boom',t:performance.now()}; damage(v,(R-d)*10,0); } }
    else if(P.mode==='foot'&&(!P.zone||P.zone==='sky')){ const d=Math.hypot(P.x-x,(P.zone==='sky'?P.yo:pY())+1-y,P.z-z); if(d<R*.8){ NET.hit={id:m.f,w:'boom',t:performance.now()}; hurt((R*.8-d)*10); } } }; }

// ================= the missiles you can see =================
// A flame out of the motor (two cones, the white-hot core inside the orange), a glow and a moving light on the graphics that have
// them, and a long smoke trail that hangs in the air and spreads. Classic keeps its old rocket puffs.
const VXTC=[.92,.91,.89], VXFLG=new THREE.ConeGeometry(.16,1.8,10,1,true).rotateX(-Math.PI/2).translate(0,0,-.9), VXFLG2=new THREE.ConeGeometry(.08,.9,8,1,true).rotateX(-Math.PI/2).translate(0,0,-.45);
const VXFLM=new THREE.MeshBasicMaterial({color:'#ff9a3d',transparent:true,opacity:.9,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide}), VXFLM2=new THREE.MeshBasicMaterial({color:'#fff1c4',transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide});
function vxMisFlame(g){ const f=new THREE.Group(), a=new THREE.Mesh(VXFLG,VXFLM), b=new THREE.Mesh(VXFLG2,VXFLM2); f.position.z=-1.42; a._noHD=b._noHD=true; a.renderOrder=b.renderOrder=6; f.add(a,b); g.add(f); return f; }
// the motor lights: a flash and a puff of smoke where it dropped off the rail
function vxMisLit(M){ const x=M.x-M.dx*1.5, y=M.y-M.dy*1.5, z=M.z-M.dz*1.5; if(!FXQ){ flash(x,y,z,.8,'#ffb347',.08); return; }
  fx('glow',x,y,z,0,0,0,{s:3.4,c:[9,5.4,2.4],l:2}); light(x,y,z,160,80,24,24,.25,5); for(let i=0,n=some(10);i<n;i++) fx('smoke',x,y,z,r11()*3-M.dx*4,r11()*2,r11()*3-M.dz*4,{c:[.6,.59,.57],s:.6,s1:.9,a:.7}); }
function vxMisGlow(M){ M.fl.scale.set(1,1,.75+Math.random()*.55); if(!FXQ) return; const x=M.x-M.dx*1.9, y=M.y-M.dy*1.9, z=M.z-M.dz*1.9, c=camera.position, d=Math.hypot(x-c.x,y-c.y,z-c.z);
  glowNow(x,y,z,clamp(d*.011,.75,3.2)*(.85+Math.random()*.3),7,3.6,1.2); lampNow(x,y,z,110,52,14,26,3); } // (the glow grows with distance: a bright spark far off, not a ball of light close up)
// the smoke trail: long soft puffs laid end to end along the flight (each one stretched along it, so they join up into one trail),
// further apart on lower particle settings, and paler at night so it still shows against the dark (the city's glow on it)
const VXTO={c:VXTC,m:1,s:2,s1:1.25,a:1.5,l:1,dx:0,dy:0,dz:0};
function vxMisTrail(M,step){ const gap=FXQ?clamp(M.sp/75,1.2,4)/clamp(FQ,.6,1.2):2.2, o=VXTO, L=Math.max(3,gap*2.3); M.puff+=step;
  while(M.puff>gap){ M.puff-=gap; const b=M.puff+1.6, x=M.x-M.dx*b, y=M.y-M.dy*b, z=M.z-M.dz*b;
    if(FXQ){ o.m=1.4+NIGHT*1.8; o.l=.55+.5*Math.min(1,FQ); o.dx=M.dx*L; o.dy=M.dy*L; o.dz=M.dz*L; fx('smoke',x,y,z,r11()*.4,r11()*.3+.15,r11()*.4,o); if(M.t<1.2&&Math.random()<.35) fx('fire',x,y,z,r11(),r11(),r11(),{s:.45,l:.5}); }
    else rkPuff(x,y,z); } }

// ================= the police in the air, on the fighter's lock-on list =================
// VXAIR: stand-ins for things that fly but aren't vehicles (the police helicopter, the police jets), shaped enough like a vehicle for
// the lock-on and the missiles: pos (1 m under the middle), s, mesh, exploded/removed, velocity, cop, nm, and hit(damage).
const VXAIR=[], VXJS={air:true,wy:1}, VXHT={pos:new THREE.Vector3(),s:VXJS,mesh:null,exploded:false,removed:false,vx:0,vy:0,vz:0,cop:true,nm:'Police helicopter',hit(n){ airHurt(n); }};
function vxAirList(){ VXAIR.length=0; const U=AIRU.u; if(U&&!U.dead){ const T=VXHT; T.pos.set(U.x+Math.sin(U.h)*1.2,U.y+.5,U.z+Math.cos(U.h)*1.2); T.vx=U.vx; T.vy=0; T.vz=U.vz; T.mesh=U.m.g; VXAIR.push(T); }
  for(const J of VXJ.L) if(!J.dead) VXAIR.push(J.T); }
// a police helicopter shot down goes up in a fireball, burnt black, and burns all the way down
{ const AH=airHurt; airHurt=function(n){ const U=AIRU.u, was=!!U&&!U.dead; AH(n); if(was&&U.dead){ vxAirBoom(U.x+Math.sin(U.h)*1.2,U.y+1.5,U.z+Math.cos(U.h)*1.2,1.35); if(U.m.body&&U.m.body.color) U.m.body.color.set('#1d1b19'); } }; }
function vxHeliBurn(){ const U=AIRU.u; if(!U||!U.dead||!FXQ) return; const x=U.x+Math.sin(U.h)*1.2, y=U.y+1.5, z=U.z+Math.cos(U.h)*1.2;
  for(let i=0,n=some(2)||1;i<n;i++) fx('fire',x+r11()*.8,y+r11()*.5,z+r11()*.8,r11(),1+Math.random(),r11(),{s:1.1}); if(Math.random()<.6) fx('black',x,y+.5,z,r11(),2,r11(),{s:.7}); }

// ================= police interceptor jets =================
// Fly off in a plane with 3 or more stars and the police send interceptors after you: one at 3 stars, two at 4, three from 5. They
// come in from behind faster than you, fire cannon bursts as they close, shoot past and swing round for another pass (a Lynx flat out outruns them below 5 stars); from 4 stars each carries two missiles, and locks on before it fires
// (a warning tone, MISSILE LOCK on the flight display, INCOMING MISSILE once one is on its way: turn hard). They turn slower than the
// Lynx, so a hard turn shakes them, and one missile brings one down (it counts like a downed police helicopter). They go home when
// you land, lose the stars, bail out or die. Kinematic, like the helicopter: they fly a chase path, not the flight model.
const VXJ={L:[],cd:5,outT:0,lock:0,inc:false,beep:0,tip:false,geo:null,burnt:null,el:null,txt:'',cls:''};
const VXJFG=new THREE.ConeGeometry(.36,2.4,12,1,true).rotateX(-Math.PI/2), VXJFM=new THREE.MeshBasicMaterial({color:'#ff9a3d',transparent:true,opacity:.85,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide});
const VXJSG=new THREE.SphereGeometry(.14,8,6), VXJSM=[new THREE.MeshBasicMaterial({color:'#ff2a2a'}),new THREE.MeshBasicMaterial({color:'#2a5bff'})], VXJTG=new THREE.PlaneGeometry(2.3,.58);
const VXJTQ=new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(-1,0,0),new THREE.Vector3(0,0,1),new THREE.Vector3(0,1,0))); // lying on the wing, reading from behind
// the Lynx in police colours: navy with white tails (and a burnt one for the way down)
function vxJetGeo(burnt){ if(!VXJ.geo){ const g=pxFighterGeo().clone(), c=g.attributes.color.array, b8=h=>rgb(h).map(v=>clamp(Math.round(v*255),0,255)), A=b8('#8d969e'), B=b8('#6f7880'), N=b8('#1b2c5e'), W=b8('#e9ecef');
    const eq=(i,T)=>Math.abs(c[i]-T[0])<3&&Math.abs(c[i+1]-T[1])<3&&Math.abs(c[i+2]-T[2])<3; for(let i=0;i<c.length;i+=3){ const T=eq(i,A)?N:eq(i,B)?W:null; if(T){ c[i]=T[0]; c[i+1]=T[1]; c[i+2]=T[2]; } }
    VXJ.geo=g; const h=g.clone(), d=h.attributes.color.array; for(let i=0;i<d.length;i++) d[i]=Math.round(d[i]*.16+6); VXJ.burnt=h; }
  return burnt?VXJ.burnt:VXJ.geo; }
function vxJetSpawn(){ const v=P.car, k=VXJ.L.length, a=v.h+Math.PI+rnd(-.6,.6), r=rnd(1000,1250), x=v.pos.x+Math.sin(a)*r, z=v.pos.z+Math.cos(a)*r, y=clamp(v.pos.y+rnd(10,60),groundAt(x,z)+80,420);
  const g=new THREE.Group(), inn=new THREE.Group(); g.rotation.order='YXZ'; inn.position.y=-1.95; g.add(inn); const mesh=new THREE.Mesh(vxJetGeo(false),MULTI); mesh.castShadow=true; inn.add(mesh);
  for(const s of [-1,1]){ const t=new THREE.Mesh(VXJTG,AIRTAG); t.position.set(s*3.5,2.0,-3.1); t.quaternion.copy(VXJTQ); t._noHD=true; inn.add(t); }
  const fl=[], st=[]; for(const s of [-1,1]){ const q=new THREE.Mesh(VXJFG,VXJFM); q.position.set(s*.56,1.97,-9.9); q._noHD=true; inn.add(q); fl.push(q); const w=new THREE.Mesh(VXJSG,VXJSM[s<0?0:1]); w.position.set(s*1.78,4.98,-7.3); w._noHD=true; inn.add(w); st.push(w); }
  scene.add(g);
  const J={g,mesh,fl,st,k,x,y,z,h:Math.atan2(v.pos.x-x,v.pos.z-z),p:0,r:0,yr:0,spd:clamp((v.spd||80)+45,120,205),vx:0,vy:0,vz:0,hp:220,dead:false,gunT:rnd(1.5,3),burst:0,bT:0,misN:WA.stars>=4?2:0,misT:rnd(9,13),lockT:0,eng:null,sees:false,seeT:0,lv:0,spin:0,T:null};
  J.T={pos:new THREE.Vector3(x,y-1,z),s:VXJS,mesh:g,exploded:false,removed:false,vx:0,vy:0,vz:0,cop:true,nm:'Police jet',hit(n){ vxJetHurt(J,n); }};
  VXJ.L.push(J); vxJetPose(J);
  toast(k?'Another police jet joins the chase':'Police jets scrambled to intercept you','red');
  if(!VXJ.tip&&v.s.mis){ VXJ.tip=true; setTimeout(()=>toast('Nose on a police jet to lock on, then fire','gold'),2600); } }
function vxJetPose(J){ J.g.position.set(J.x,J.y,J.z); J.g.rotation.set(-J.p,J.h,J.r); const T=J.T; T.pos.set(J.x,J.y-1,J.z); T.vx=J.vx; T.vy=J.vy; T.vz=J.vz; }
function vxJetRemove(J){ const i=VXJ.L.indexOf(J); if(i>=0) VXJ.L.splice(i,1); scene.remove(J.g); J.T.removed=true; if(J.eng){ try{ J.eng.stop(); }catch(e){} J.eng=null; } }
function vxJetHurt(J,n){ if(J.dead||!(n>0)) return; J.hp-=n;
  if(J.hp>0){ if(FXQ) for(let i=0,m=some(8);i<m;i++) fx('spark',J.x,J.y,J.z,r11()*9,r11()*9,r11()*9,{l:1.4}); return; }
  J.dead=true; J.T.exploded=true; J.lockT=0; J.burst=0; VXJ.cd=Math.max(VXJ.cd,20); J.spin=(Math.random()<.5?-1:1)*rnd(2,3.2); J.vy=Math.max(J.vy,4);
  vxAirBoom(J.x,J.y,J.z,1.6); J.mesh.geometry=vxJetGeo(true); for(const q of J.fl) q.visible=false; for(const q of J.st) q.visible=false;
  addStars(2,'Cop killed'); toast('Police jet down','gold'); }
// one round from the cannon: most go wide far out, more of them hit close in and dead astern
function vxJetShot(J,v,d,c,qx,qy,qz){ const mx=J.x+qx*8.8, my=J.y+qy*8.8-.1, mz=J.z+qz*8.8, hit=Math.random()<clamp(.62-d/900,.1,.5)*(c>.996?1.15:.75), o=hit?0:6+d*.02;
  const tx=v.pos.x+r11()*o, ty=v.pos.y+(v.s.wy||1.5)+r11()*o*.6, tz=v.pos.z+r11()*o, clear=foeShot(J.x,J.y,J.z,mx,my,mz,tx,ty,tz); flash(mx,my,mz,.4,'#fff2a0',.05);
  if(!(J.burst&1)) gunS('lmg',mx,mz,...WEAPONS.lmg.snd); if(hit&&clear&&!god()){ damage(v,5,0); shakeAmt=Math.max(shakeAmt,.22); flash(tx,ty,tz,.2,'#ffcf6a',.06); } }
function vxJetTick(J,dt,leave){ if(J.dead) return vxJetFall(J,dt);
  const v=P.car, ok=!leave&&!!v, qx=Math.sin(J.h)*Math.cos(J.p), qy=Math.sin(J.p), qz=Math.cos(J.h)*Math.cos(J.p); let tx, ty, tz, d=1e9, ex=0, ey=0, ez=0;
  if(ok){ const cy=v.pos.y+(v.s.wy||1.5), sp=Math.hypot(v.vx,v.vz), hx=sp>1?v.vx/sp:Math.sin(v.h), hz=sp>1?v.vz/sp:Math.cos(v.h); ex=v.pos.x-J.x; ey=cy-J.y; ez=v.pos.z-J.z; d=Math.hypot(ex,ey,ez);
    const off=(J.k-(VXJ.L.length-1)/2)*70*clamp((d-120)/300,0,1), ld=clamp(d/320,0,1.6); // at you (where you'll be), side by side when there are a few: it shoots past and has to swing round
    tx=v.pos.x+v.vx*ld+hz*off; tz=v.pos.z+v.vz*ld-hx*off; ty=cy+(v.vy||0)*ld+(d<400?8:25); J.lv=0; }
  else { const pp=playerPos(), ah=Math.atan2(J.x-pp.x,J.z-pp.z); tx=J.x+Math.sin(ah)*600; tz=J.z+Math.cos(ah)*600; ty=J.y+60; J.lv+=dt; } // going home: away from you, and up
  // keep clear of the ground and the towers
  const gy=groundAt(J.x,J.z); ty=Math.max(ty,gy+45); { const L=Math.max(60,J.spd*1.1), w=lkWall(J.x+qx*L,J.z+qz*L,J.y-4,8); if(w) ty=Math.max(ty,(w===true?J.y:w.h)+45,J.y+30); } ty=Math.min(ty,440);
  const dx=tx-J.x, dz=tz-J.z, dh=hyp(dx,dz), turn=WA.stars>=4?1.25:1.08;
  J.yr+=(clamp(angDiff(J.h,Math.atan2(dx,dz))*1.8,-turn,turn)-J.yr)*Math.min(1,dt*2.5); J.h+=J.yr*dt;
  J.p+=clamp(clamp(Math.atan2(ty-J.y,Math.max(dh,60)),-.5,.55)-J.p,-.8*dt,.8*dt); J.r+=(clamp(-J.yr*.95,-1.2,1.2)-J.r)*Math.min(1,dt*2.5);
  const ps=ok?Math.hypot(v.vx,v.vz,v.vy||0):0, fast=WA.stars>=5?185:160, want=!ok?190:clamp(d>700?fast:ps+50,95,fast); J.spd+=clamp(want-J.spd,-8*dt,12*dt); // its own pace, 50 m/s faster than you up to its top speed (a Lynx flat out outruns it below 5 stars); it can't brake to sit on your tail
  const cp=Math.cos(J.p); J.vx=Math.sin(J.h)*cp*J.spd; J.vz=Math.cos(J.h)*cp*J.spd; J.vy=Math.sin(J.p)*J.spd; J.x+=J.vx*dt; J.y+=J.vy*dt; J.z+=J.vz*dt; if(J.y<gy+12) J.y=gy+12;
  vxJetPose(J);
  // can it see you? (looked at four times a second: it's a long line to check)
  J.seeT-=dt; if(J.seeT<=0){ J.seeT=.25; J.sees=ok&&P.lock<=0&&!airHidden()&&d<1600&&segHit(J.x,J.z,v.pos.x,v.pos.z,J.y,v.pos.y+1.5)>1; } if(!ok) J.sees=false;
  if(ok&&J.sees&&!CUT.on){ const c=(ex*qx+ey*qy+ez*qz)/(d||1);
    if(J.burst>0){ J.bT-=dt; if(J.bT<=0){ J.bT=.085; J.burst--; if(J.burst<=0) J.gunT=rnd(2.2,3.8); vxJetShot(J,v,d,c,qx,qy,qz); } }
    else if(d<560&&c>.985){ J.gunT-=dt; if(J.gunT<=0) J.burst=6+(Math.random()*5|0); }
    if(J.misN>0){ J.misT-=dt; J.lockT=d>220&&d<1400&&c>.95&&J.misT<2.6?Math.min(3,J.lockT+dt):Math.max(0,J.lockT-dt*1.5); // (it locks on only when it is about to fire: the warning means it)
      if(J.lockT>2.4&&J.misT<=0){ J.misN--; J.misT=rnd(9,14); J.lockT=0; VXV.set(J.misN&1?3.8:-3.8,-.55,-3.1).applyQuaternion(J.g.quaternion).add(J.g.position); pxMisFire(VXV.x,VXV.y,VXV.z,qx,qy,qz,J.spd+15,v,J,true); } } }
  else { J.burst=0; J.lockT=Math.max(0,J.lockT-dt*1.5); }
  // the look and the sound of it: afterburners, red and blue strobes, the engines
  const cam=camera.position, dc=Math.hypot(J.x-cam.x,J.y-cam.y,J.z-cam.z), fog=scene.fog?scene.fog.far:1300, vis=dc<fog+300; if(J.g.visible!==vis) J.g.visible=vis;
  if(vis){ const f=.85+Math.random()*.3; for(const q of J.fl) q.scale.set(1,1,f); const on=(time*3.2|0)%2; J.st[0].visible=!!on; J.st[1].visible=!on;
    if(FXQ&&dc<900){ const q=J.st[on?0:1]; q.getWorldPosition(VXV2); glowNow(VXV2.x,VXV2.y,VXV2.z,1.3,on?9:1.2,on?1:2.4,on?1:9); } }
  if(dc<1400&&window.HSAudio&&HSAudio.ready){ if(!J.eng) try{ J.eng=HSAudio.engine('jet'); }catch(e){} if(J.eng) J.eng.set({speed:J.spd,throttle:1,rpm:1,pos:{x:J.x,y:J.y,z:J.z}}); }
  else if(J.eng){ try{ J.eng.stop(); }catch(e){} J.eng=null; }
  if(!ok&&(J.lv>25||d>1800&&dc>1800)) vxJetRemove(J); }
// shot down: it rolls over, falls burning and blows up where it comes down
function vxJetFall(J,dt){ J.vy-=GRAV*.6*dt; const k=Math.exp(-.35*dt); J.vx*=k; J.vz*=k; J.x+=J.vx*dt; J.y+=J.vy*dt; J.z+=J.vz*dt; J.r+=J.spin*dt; J.p+=(-.9-J.p)*Math.min(1,dt*.8); J.h+=J.spin*.15*dt; vxJetPose(J);
  const qx=Math.sin(J.h)*Math.cos(J.p), qy=Math.sin(J.p), qz=Math.cos(J.h)*Math.cos(J.p), tx=J.x-qx*6, ty=J.y-qy*6, tz=J.z-qz*6;
  if(FXQ){ for(let i=0,n=some(3)||1;i<n;i++) fx('fire',tx+r11(),ty+r11()*.6,tz+r11(),r11()*2,1+Math.random()*2,r11()*2,{s:1.4}); if(Math.random()<.8) fx('black',tx,ty+.5,tz,r11()*2,2,r11()*2,{s:1.1}); } else if(Math.random()<dt*16) puff(tx,ty,tz);
  if(J.eng){ try{ J.eng.set({speed:J.spd*.6,throttle:.2,rpm:.4,pos:{x:J.x,y:J.y,z:J.z}}); }catch(e){} }
  const gy=groundAt(J.x,J.z), w=lkWall(J.x,J.z,J.y,2); if(J.y<=gy+1||w){ vxJetRemove(J); const y=Math.max(J.y,gy+1); if(y>gy+8) vxAirBlast(J.x,y,J.z,10,true,1.1); else blast(J.x,gy+1,J.z,10,true); } }
function vxJetSees(){ for(const J of VXJ.L) if(!J.dead&&J.sees) return true; return false; }
{ const AS=airSees; airSees=function(){ return AS()||vxJetSees(); }; } // while a jet has eyes on you your stars don't drop (like the helicopter)
function vxJetsTick(dt){ const v=P.car, ghost=DEV.on&&DEV.ghost, plane=P.mode==='car'&&!!v&&v.s.air==='plane'&&!v.exploded&&!v.wrecked&&!(v.sinkT>=0), fly=plane&&v.air&&v.pos.y-groundAt(v.pos.x,v.pos.z)>25;
  VXJ.outT=plane&&v.air?0:VXJ.outT+dt; const leave=WA.stars<3||ghost||P.lock>0||VXJ.outT>5||airHidden(); let alive=0; for(const J of VXJ.L) if(!J.dead) alive++;
  const want=WA.stars>=5?3:WA.stars>=4?2:WA.stars>=3?1:0;
  if(fly&&!leave&&!CUT.on&&alive<want&&(WA.seen||WA.alert>0)){ VXJ.cd-=dt; if(VXJ.cd<=0){ vxJetSpawn(); VXJ.cd=8; } } else if(!alive) VXJ.cd=Math.max(VXJ.cd,4);
  for(let i=VXJ.L.length-1;i>=0;i--) if(VXJ.L[i]) vxJetTick(VXJ.L[i],dt,leave);
  // the warnings on the flight display, and their tones
  let lock=0, inc=false; for(const J of VXJ.L) if(!J.dead) lock=Math.max(lock,J.lockT); for(const M of PX.mis) if(M.cop&&M.tg===v) inc=true; alive=0; for(const J of VXJ.L) if(!J.dead) alive++;
  const txt=!plane?'':inc?'INCOMING MISSILE · TURN HARD':leave?'':lock>.3?'MISSILE LOCK':alive?(alive>1?'POLICE JETS IN PURSUIT ×'+alive:'POLICE JET IN PURSUIT'):'', cls=inc||lock>.3?'blink':'info';
  VXJ.beep-=dt; if(plane&&(inc||lock>.3)&&VXJ.beep<=0){ VXJ.beep=inc?.15:lock>1.6?.22:.5; uiSnd('blip'); }
  if(txt!==VXJ.txt||cls!==VXJ.cls){ VXJ.txt=txt; VXJ.cls=cls; let e=VXJ.el; if(!e||!e.isConnected){ const f=$('fhud'); if(f){ e=VXJ.el=document.createElement('div'); e.id='vxRwr'; f.appendChild(e); } } if(e){ e.textContent=txt; e.className=cls; } } }
function vxJetsClear(){ for(const J of [...VXJ.L]) vxJetRemove(J); VXJ.cd=5; VXJ.outT=0; for(let k=PX.mis.length-1;k>=0;k--) if(PX.mis[k].cop) pxMisEnd(k); }
{ const SR=svResetWorld; svResetWorld=function(){ vxJetsClear(); return SR.apply(this,arguments); }; } // loading a save or going online: no jets left over

// ================= the LedgeWalk lean =================
// Holding Aim (right mouse or K, LT on a controller: whatever Controls says) leans Dev back over the city at the orange marks. The
// smooth bodies' walk animation used to stand him straight back up (it turns a small body tilt into a little lean of the chest), so it
// looked like the button did nothing. Now he really leans back: straight from the heels, arms out wide, the harness line staying
// straight up to the rail. Classic leans the right way at all three marks (it used to tip sideways at two of them).
const VXL={on:false};
function vxLeanLine(t){ const H=LK_HARN&&LK_HARN.children[1]; if(!H) return; H.rotation.x=-t; H.position.set(0,1.575+Math.cos(t)*1.275,-.12+Math.sin(-t)*1.275); }
function vxLeanHD(p){ const L=clamp(LAK.lean,0,1), t=P.bodyX||0, b=p.an.b; VXE.set(t,P.h,0); p.g.quaternion.setFromEuler(VXE); p.g.position.set(b[18],b[19],b[20]);
  animRest(p); for(const s of [-1,1]) leg(p,s,.02,0,.07,.06,-t*.9); chest(p,-.08*L,0,0); p.H.rotation.set(-.28*L,0,0);
  for(const s of [-1,1]) armTo(p,s,VXV.set(s*lerp(.26,.8,L),lerp(1.02,1.5,L),lerp(.12,.14,L)),1,VXV2.set(s,-.3,-.5)); }
{ const APv=animPerson; animPerson=function(p,dt,lite){ APv(p,dt,lite); if(p===dev&&!lite&&p.an&&p.an.b&&P.zone==='edge'&&LAK.lean>.01) vxLeanHD(p); }; }
function vxLeanPose(){ const on=P.zone==='edge'&&LAK.lean>.01;
  if(on){ VXL.on=true; const L=LAK.lean, t=P.bodyX||0; vxLeanLine(t);
    if(!(ANIM.on&&dev.hdOn)){ VXE.set(t,P.h,0); dev.g.quaternion.setFromEuler(VXE); dev.AL.rotation.set(-.15*L,0,-1.3*L); dev.AR.rotation.set(-.15*L,0,1.3*L); dev.H.rotation.x=-.28*L; } }
  else if(VXL.on){ VXL.on=false; vxLeanLine(0); dev.H.rotation.x=0; dev.AL.rotation.set(0,0,0); dev.AR.rotation.set(0,0,0); } }

// ================= the radio's Off =================
// Off was already in the station list (after the last station) but hard to find. Now: tap the radio button (R, or the d-pad left or
// right in a car) for the next station or Off, or hold it to switch the radio straight off; a tap after that brings back what was on.
// Off stays off for the rest of the session in every car you get into (js/audio.js remembers it). A toast names each choice.
const VXR={h:0,done:false,res:-1,prev:-1,el:null,t1:0,t2:0};
const vxRadioKey=()=>inputMode==='pad'?'d-pad ◀ ▶':keyName(BIND.kb.radio);
function vxRadioSay(){ const R=HSAudio.radio; if(R.index<0) return vxToast1(VXR,'Radio off · '+vxRadioKey()+' turns it back on'); const np=R.nowPlaying(); vxToast1(VXR,`${np.station}${String(np.station).includes(np.freq)?'':' '+np.freq} · hold ${vxRadioKey()} for off`); }
{ const RS=radioStep; radioStep=function(d){ const R=window.HSAudio&&HSAudio.radio; if(!R||!HSA()) return RS(d); const was=R.isOn&&!R.isOn()?-1:R.index;
    if(was<0&&VXR.res>=0){ const i=VXR.res; VXR.res=-1; VXR.prev=-1; R.set(i); R.on(true); SND.flash=3.5; uiSnd('move'); radioHud(true); vxRadioSay(); return; } // back to what was on before you held it off
    VXR.res=-1; VXR.prev=was; RS(d); vxRadioSay(); }; }
function vxRadioHold(dt){ const R=window.HSAudio&&HSAudio.radio, pv=PAD.prevV||[], held=state==='play'&&!CUT.on&&P.mode==='car'&&!!R&&HSA()&&(!!keys.KeyR||(PAD.on&&!P.dbAim&&!!(pv[14]||pv[15])));
  if(!held){ VXR.h=0; VXR.done=false; return; } VXR.h+=dt; if(VXR.h<.55||VXR.done) return; VXR.done=true;
  if(R.index>=0||VXR.prev>=0){ VXR.res=VXR.prev>=0?VXR.prev:R.index; R.set(-1); uiSnd('back'); radioHud(true); vxRadioSay(); } }

// ================= the Far camera says so =================
// It used to switch silently (and the right stick's click, easy to press by accident while looking around, did it too: that's now
// unbound, see js/17), so the camera seemed to zoom far out by itself.
const VXC={el:null,t1:0,t2:0};
{ const AC=actCam; actCam=function(){ AC(); if(state==='play') vxToast1(VXC,(farCam?'Far camera':'Close camera')+' · '+(inputMode==='pad'?(PADN[BIND.pad.cam]||'View'):keyName(BIND.kb.cam))+' switches it'); }; }

// ================= warming up the new materials with the rest (no hitch the first time a missile flies) =================
// A hidden group with one of each new material, built with everything else: here if the start-up build is still going (it usually
// is when this file runs; it sorts the new shaders out with the rest when it ends), and with every later picture-settings change.
function vxWarm(){ if(VXF.W) return; const W=VXF.W=new THREE.Group(); W.visible=false; W._noHD=true;
  for(const [g,m] of [[VXFLG,VXFLM],[VXFLG2,VXFLM2],[VXJFG,VXJFM],[VXJSG,VXJSM[0]],[VXJSG,VXJSM[1]],[VXJTG,AIRTAG]]){ const o=new THREE.Mesh(g,m); o._noHD=true; W.add(o); } scene.add(W); }
{ const GW=gfxWarm; gfxWarm=function(){ GW(); vxWarm(); }; }
if(GP.busy&&GP.ext){ vxWarm(); const n0=GP.pend.size; GP.quiet=true; try{ renderer.compile(scene,camera); }catch(e){} finally{ GP.quiet=false; } GP.all+=GP.pend.size-n0; }

// ================= the module =================
mod({
  update(dt){ vxAirList(); if(!PX.ready&&PX.mis.length) pxMisTick(dt); if(VXDEB.length) vxDebTick(dt); vxHeliBurn();
    if(state==='play') vxJetsTick(dt); vxRadioHold(dt); },
  pose(){ vxLeanPose(); },
  reset(){ vxJetsClear(); VXDEB.length=0; VXR.h=0; VXR.done=true; if(VXL.on){ VXL.on=false; vxLeanLine(0); } },
  minimap(c,k){ for(const J of VXJ.L){ if(J.dead) continue; c.save(); c.translate(J.x,J.z); c.rotate(-J.h); c.scale(1/k,1/k); c.beginPath(); c.moveTo(0,9); c.lineTo(6,-6); c.lineTo(0,-2.5); c.lineTo(-6,-6); c.closePath();
      c.fillStyle=(time*6|0)%2?'#ff3b3b':'#3b6bff'; c.fill(); c.lineWidth=1.4; c.strokeStyle='#fff'; c.stroke(); c.restore(); } },
  bigmap(c,k){ for(const J of VXJ.L){ if(J.dead) continue; c.beginPath(); c.arc(J.x,J.z,6/k,0,TAU); c.fillStyle=(time*4|0)%2?'#ff3b3b':'#3b6bff'; c.fill(); c.lineWidth=1.5/k; c.strokeStyle='#fff'; c.stroke(); } }
});
// dev menu: straight into a police jet chase
DEVI.push({t:'Police jets: a fighter in the air over Pearson, 4 stars',close:true,f(){ if(CUT.on) return null; if(DEV.ghost){ devMsg('Turn off "Cops ignore you" first'); return null; }
  if(P.car){ if(P.car.s.custom) lkLeave(P.car,P.car.pos.x,P.car.pos.z,false); else exitCar(true); }
  const v=lkVehicle('fighter','#ffffff','parked',-1180,-1180,Math.PI*.5); v.dev=true; v.stolen=true; v.pos.y=260; v.air=true; v.airT=9; v.spd=130; v.thrS=.85; v.rpm=1; lkEnter(v); v.lever=.9; camA=v.h;
  for(let i=0;i<6&&WA.stars<4;i++) addStars(1,'Dev: wanted'); return 'In a Lynx at 260 m with 4 stars. Police jets are on the way: point the nose at one to lock on, then fire.'; }});
