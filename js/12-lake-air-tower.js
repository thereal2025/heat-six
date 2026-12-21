// Heat Six · Boats, aircraft, swimming, and the Tower.
// ================= the lake, the island airport and the Tower =================
// Swimming, cars that go off the quay, speedboats, a helicopter and two planes at the island airport,
// and the Tower: the glass elevator, the lookout deck, the LedgeWalk and the Sharpshooter challenge.
// Boats and aircraft are vehicles with s.custom: the core skips their physics and calls vehicle(v,dt) below.
const LAK={ctl:{thr:0,brake:0,pitch:0,roll:0,up:0,fwd:0,turn:0},lean:0,edge:null,snipe:null,respT:0,drownT:0,strokeT:0,dive:null,climb:null,
  enterT:-99,tip:{},liftY:42,navT:0};
const LK_CUST=[];
const LK_TX=TOWER.x, LK_TZ=TOWER.z, LK_DECK=160, LK_EDGE=181.55, LK_SWIM=WATER_Y-.35, LK_TREAD=WATER_Y-1.4, LK_BOATY=WATER_Y+.15;
const LK_LOB={x:LK_TX,z:LK_TZ-18.4}, LK_HANGAR={x:-232,z:331};
function lkHigh(){ return P.zone==='deck'||P.zone==='edge'||P.zone==='lift'; }        // up the Tower: nothing on the street can touch you
function lkSafe(){ return lkHigh()||!!(P.car&&P.car.s.air&&P.car.air); }              // ...or flying: no cuffs through the window
const lkWater=(x,z)=>z>257.25&&!isLand(x,z);                                            // open water (the quay wall sticks out 1.2 m)
const lkK=(pad,kb)=>inputMode==='pad'?`<kbd class="pad${/^[ABXY]$/.test(pad)?' pad-'+pad:''}">${pad}</kbd>`:`<kbd>${kb}</kbd>`;
function lkSnd(kind,x,z,vol){ if(HSA()){ try{ HSAudio.impact(kind,{x,z},vol); }catch(e){} return; } bang(.22*(vol||1),kind==='bigsplash'?.8:.4,kind==='bigsplash'?650:1300); }

// the Tower's collider was one 18 m box all the way up: from the lookout deck that box is all around you.
// Keep it for the base (42 m) and give the shaft its own thin one.
{ const seen=new Set(); for(const arr of COL.values()) for(const b of arr){ if(seen.has(b)) continue; seen.add(b);
    if(b.h===290&&Math.abs(b.minx-(LK_TX-9))<.01&&Math.abs(b.minz-(LK_TZ-9))<.01){ b.h=42; b.tower=true; } }
  addCollider(LK_TX-2.6,LK_TX+2.6,LK_TZ-2.6,LK_TZ+2.6,290).tower=true; }

// ---- spray: splashes, wakes, bubbles ----
const LK_SPR=[], LK_SPRG=new THREE.SphereGeometry(.16,6,4), LK_SPRM=new THREE.MeshBasicMaterial({color:'#eef6fa',transparent:true,opacity:.75,depthWrite:false});
function lkSpray(x,y,z,n,sp,up){
  for(let k=0;k<n;k++){ let s=null; for(const q of LK_SPR) if(!q.live){ s=q; break; }
    if(!s){ if(LK_SPR.length>=120) return; const m=new THREE.Mesh(LK_SPRG,LK_SPRM); m.visible=false; scene.add(m); s={m,live:false}; LK_SPR.push(s); }
    const a=Math.random()*TAU, r=(.3+Math.random()*.7)*sp; s.live=true; s.t=0; s.life=.45+Math.random()*.5; s.vx=Math.cos(a)*r; s.vz=Math.sin(a)*r; s.vy=(.5+Math.random()*.5)*up;
    s.m.position.set(x+rnd(-.3,.3),y,z+rnd(-.3,.3)); s.m.scale.setScalar(.6+Math.random()*.9); s.m.visible=true; }
}
function lkSprayTick(dt){ for(const s of LK_SPR){ if(!s.live) continue; s.t+=dt; const p=s.m.position; s.vy-=14*dt; p.x+=s.vx*dt; p.y+=s.vy*dt; p.z+=s.vz*dt;
  if(s.t>s.life||p.y<WATER_Y-.25){ s.live=false; s.m.visible=false; } } }
function lkSplash(x,z,big){ lkSpray(x,WATER_Y+.05,z,big?26:10,big?4:2,big?7:4); const pp=playerPos(); if(hyp(x-pp.x,z-pp.z)<90) lkSnd(big?'bigsplash':'splash',x,z,big?1:.6); }

// ---- people in the water: boat drivers you threw overboard swim off ----
const LK_SW=[];
function lkThrow(x,z,vx,vz,dead){
  let s=null; for(const q of LK_SW) if(!q.live){ s=q; break; }
  if(!s){ if(LK_SW.length<4){ const p=makePerson(pick(SHIRTS),'#2b3440',pick(SKINS)); p.g.rotation.order='YXZ'; p.g.visible=false; scene.add(p.g); s={p,live:false}; LK_SW.push(s); } else s=LK_SW[0]; }
  Object.assign(s,{live:true,t:0,x,z,y:WATER_Y+1.3,vx,vz,vy:4.5,h:Math.atan2(vx,vz)+rnd(-.6,.6),wet:false,ph:0,dead:!!dead}); s.p.g.visible=true; return s;
}
function lkThrowTick(dt){ for(const s of LK_SW){ if(!s.live) continue; s.t+=dt; const p=s.p;
  if(!s.wet){ s.vy-=20*dt; s.x+=s.vx*dt; s.z+=s.vz*dt; s.y+=s.vy*dt; p.g.rotation.set(-s.t*5,s.h,0);
    if(s.y<=LK_SWIM){ s.y=LK_SWIM; s.wet=true; lkSplash(s.x,s.z,false); } }
  else if(s.dead){ s.y-=dt*.12; p.g.rotation.set(1.5,s.h,0); if(s.t>12){ s.live=false; p.g.visible=false; } }
  else { s.ph+=dt*5; const fx=Math.sin(s.h), fz=Math.cos(s.h), nx=s.x+fx*1.6*dt, nz=s.z+fz*1.6*dt;
    if(lkWater(nx,nz)){ s.x=nx; s.z=nz; } else s.h+=dt*2;
    if(s.t>16) s.y-=dt*.6;
    p.g.rotation.set(1.3,s.h,0); p.AR.rotation.x=-s.ph; p.AL.rotation.x=-s.ph-Math.PI; p.L.rotation.x=Math.sin(s.ph*3)*.35; p.R.rotation.x=-p.L.rotation.x;
    if(s.t>19){ s.live=false; p.g.visible=false; } }
  p.g.position.set(s.x,s.y,s.z); } }

// ================= boats and aircraft: specs and models =================
function lkSpec(k,o){ const s=Object.assign({custom:true,bh:.6,ch:0,cl:1.2,cz:0},o); s.br=Math.hypot(s.L/2,s.w/2);
  const d=s.drv; s.drvBox={mn:[d.x-.38*d.k,d.hips,d.z-.34],mx:[d.x+.38*d.k,d.hips+.98*d.k,d.z+.34]}; SPEC[k]=s; return s; }
function lkSeat(g,d){ const dg=new THREE.Group(), up=new THREE.Group(); dg.position.set(d.x,d.hips,d.z); dg.scale.setScalar(d.k); dg.visible=false; dg.add(up); g.add(dg);
  const T=new THREE.Mesh(DG.torso,lam('#888888')), A=new THREE.Mesh(DG.arms,lam('#888888')), H=new THREE.Mesh(DG.head,lam('#c68642')), C=new THREE.Mesh(DG.cap,lam('#16213b'));
  H.position.y=.79; C.position.y=.95; C.visible=false; up.add(T,A,H,C); return {g:dg,up,T,A,H,C}; }
function lkAdd(g,geo,mat,x,y,z,sh){ const m=new THREE.Mesh(geo,mat); m.position.set(x,y,z); if(sh!==false) m.castShadow=true; g.add(m); return m; }
function lkWheels(g){ const w=[]; for(let k=0;k<4;k++){ const o=new THREE.Object3D(); g.add(o); w.push(o); } return w; } // tire code wants four; boats and aircraft have none to pop
const LK_NAVG=new THREE.SphereGeometry(.13,6,5), LK_RED=new THREE.MeshBasicMaterial({color:'#ff2a2a'}), LK_GRN=new THREE.MeshBasicMaterial({color:'#2aff5a'}), LK_WHT=new THREE.MeshBasicMaterial({color:'#ffffff'});
function lkNav(g,list){ return list.map(([mat,x,y,z])=>{ const m=new THREE.Mesh(LK_NAVG,mat); m.position.set(x,y,z); g.add(m); return m; }); }
const LK_TINT=new THREE.MeshPhongMaterial({color:'#24394a',transparent:true,opacity:.6,shininess:120,specular:0xcfe4ef,side:THREE.DoubleSide,depthWrite:false});
const LK_BLUR=new THREE.MeshBasicMaterial({color:'#20242a',transparent:true,opacity:0,depthWrite:false,side:THREE.DoubleSide});
function lkDecal(text,w,h,bg,fg){ return new THREE.MeshBasicMaterial({map:canvasTex(256,64,(x)=>{ if(bg){ x.fillStyle=bg; x.fillRect(0,0,256,64); } x.fillStyle=fg; x.textAlign='center'; x.font='40px Anton, Impact, sans-serif'; x.fillText(text,128,48,244); }),transparent:!bg}); }

// ---- the speedboat: pointed hull, white deck, windscreen, outboard ----
const LK_BG=(()=>{
  const hp=[[-1.2,-3.2],[1.2,-3.2],[1.2,1.0],[.55,2.6],[0,3.25],[-.55,2.6],[-1.2,1.0]];
  const hull=new THREE.ExtrudeGeometry(new THREE.Shape(hp.map(p=>new THREE.Vector2(p[0],-p[1]))),{depth:.95,bevelEnabled:false}); hull.rotateX(-Math.PI/2); hull.translate(0,-.45,0);
  const dp=hp.map(p=>new THREE.Vector2(p[0]*.82,-(p[1]*.9+.05))), deck=new THREE.ShapeGeometry(new THREE.Shape(dp)); deck.rotateX(-Math.PI/2); deck.translate(0,.51,0);
  return {hull,deck,screen:new THREE.BoxGeometry(2.0,.55,.07),console:new THREE.BoxGeometry(.7,.55,.5),seat:new THREE.BoxGeometry(1.9,.25,.6),back:new THREE.BoxGeometry(1.9,.5,.14),
    motor:new THREE.BoxGeometry(.45,.9,.5),cowl:new THREE.BoxGeometry(.5,.42,.62),stripe:new THREE.BoxGeometry(2.44,.14,4.1)};
})();
lkSpec('boat',{nm:'Harbourfront Runabout',L:6.5,w:2.4,bh:.5,cz:-.95,cl:1.2,max:26,acc:9,hp:130,mass:1.3,boat:true,R:3.6,snd:'boat',drv:{k:1,hips:.72,x:.45,z:-.95},
  make(color){ const G=LK_BG, g=new THREE.Group(), body=new THREE.MeshLambertMaterial({color}), white=lam('#f4f1ea'), dark=lam('#26282c');
    lkAdd(g,G.hull,body,0,0,0); lkAdd(g,G.deck,white,0,0,0,false); lkAdd(g,G.stripe,white,0,.3,-.9,false);
    const sc=lkAdd(g,G.screen,GLASSW,0,.8,.62,false); sc.rotation.x=-.55; lkAdd(g,G.console,dark,.45,.77,.12); lkAdd(g,G.seat,lam('#e8e2d6'),0,.62,-.95); lkAdd(g,G.back,lam('#e8e2d6'),0,.86,-1.28);
    lkAdd(g,G.motor,dark,0,.15,-3.42); lkAdd(g,G.cowl,white,0,.72,-3.4);
    const drv=lkSeat(g,SPEC.boat.drv), hl=addHeadlights(g,6.5,2.4);
    return {g,body,bar:null,color,cabM:null,wheels:lkWheels(g),hl,drv,nav:null}; }});
SPEC.boat.parts=[{k:'body',mn:[-1.2,-.45,-3.65],mx:[1.2,.6,3.25]},{k:'rider',mn:SPEC.boat.drvBox.mn,mx:SPEC.boat.drvBox.mx}];

// ---- the helicopter ----
const LK_HG={cab:new THREE.SphereGeometry(1.25,14,10), bubble:new THREE.SphereGeometry(1.2,12,8,0,TAU,0,Math.PI/2).rotateX(Math.PI/2), boom:new THREE.CylinderGeometry(.16,.3,4.8,8).rotateX(-Math.PI/2),
  fin:new THREE.BoxGeometry(.1,1.1,.8), stab:new THREE.BoxGeometry(1.6,.08,.45), skid:new THREE.BoxGeometry(.1,.1,3.4), strut:new THREE.BoxGeometry(.08,.62,.08),
  mast:new THREE.CylinderGeometry(.09,.12,.55,6), hub:new THREE.CylinderGeometry(.22,.22,.18,8), blade:new THREE.BoxGeometry(10.4,.05,.3), tblade:new THREE.BoxGeometry(.05,1.5,.14),
  disc:new THREE.CircleGeometry(5.2,28).rotateX(-Math.PI/2), tdisc:new THREE.CircleGeometry(.76,14).rotateY(Math.PI/2), tag:new THREE.PlaneGeometry(2.2,.55)};
lkSpec('heli',{nm:'Loon 400',L:8,w:2.4,bh:1.0,cz:2.2,cl:1.6,max:42,hp:170,mass:1.6,air:'heli',R:5.6,snd:'heli',drv:{k:.92,hips:.8,x:.45,z:2.6},
  make(color){ const G=LK_HG, g=new THREE.Group(), body=new THREE.MeshLambertMaterial({color}), dark=lam('#2a2c30'), metal=lam('#9aa0a6');
    const cab=lkAdd(g,G.cab,body,0,1.3,2.15); cab.scale.set(1,.95,1.5); const bb=lkAdd(g,G.bubble,LK_TINT,0,1.42,2.95,false); bb.scale.set(.92,.78,.85);
    lkAdd(g,G.boom,body,0,1.55,-1.3); lkAdd(g,G.fin,body,0,2.05,-3.7); lkAdd(g,G.stab,body,0,1.55,-3.3);
    for(const sx of [-1,1]){ lkAdd(g,G.skid,metal,sx*.95,.05,2.1); for(const z of [1.4,2.8]){ const s=lkAdd(g,G.strut,metal,sx*.88,.35,z); s.rotation.z=-sx*.18; } }
    lkAdd(g,G.mast,dark,0,2.45,2.1);
    const rotor=new THREE.Group(); rotor.position.set(0,2.75,2.1); g.add(rotor); lkAdd(rotor,G.hub,dark,0,0,0); lkAdd(rotor,G.blade,dark,0,.06,0); const b2=lkAdd(rotor,G.blade,dark,0,.06,0); b2.rotation.y=Math.PI/2;
    const disc=new THREE.Mesh(G.disc,LK_BLUR); disc.position.set(0,2.82,2.1); g.add(disc);
    const tail=new THREE.Group(); tail.position.set(.22,1.98,-3.78); g.add(tail); lkAdd(tail,G.tblade,dark,0,0,0,false); const tb2=lkAdd(tail,G.tblade,dark,0,0,0,false); tb2.rotation.x=Math.PI/2;
    const tdisc=new THREE.Mesh(G.tdisc,LK_BLUR); tdisc.position.set(.24,1.98,-3.78); g.add(tdisc);
    for(const sx of [-1,1]){ const t=new THREE.Mesh(G.tag,lkDecal('SKYCAM 6',220,55,null,'#f4f1ea')); t.position.set(sx*.29,1.6,-1.6); t.rotation.y=sx*Math.PI/2; t.scale.set(.8,.8,1); g.add(t); }
    const nav=lkNav(g,[[LK_RED,1.27,1.2,2.1],[LK_GRN,-1.27,1.2,2.1],[LK_WHT,0,2.62,-3.95],[LK_RED,0,2.55,1.1]]);
    return {g,body,bar:null,color,cabM:null,wheels:lkWheels(g),hl:null,drv:lkSeat(g,SPEC.heli.drv),nav,rotor,tail,disc,tdisc}; }});
SPEC.heli.parts=[{k:'body',mn:[-1.25,.1,.2],mx:[1.25,2.45,3.95]},{k:'body',mn:[-.3,1.2,-4.1],mx:[.3,2.6,.2]}];

// ---- the prop plane (high wing) and the little jet ----
const LK_PG={fus:new THREE.BoxGeometry(1.25,1.35,4.6), cone:new THREE.CylinderGeometry(.22,.62,3.3,8).rotateX(-Math.PI/2), cowl:new THREE.BoxGeometry(1.15,1.1,.7), spin:new THREE.ConeGeometry(.22,.5,8).rotateX(Math.PI/2),
  glass:new THREE.BoxGeometry(1.15,.6,1.3), wing:new THREE.BoxGeometry(11,.14,1.6), strut:new THREE.BoxGeometry(.06,2.2,.06), stab:new THREE.BoxGeometry(3.4,.08,.9), fin:new THREE.BoxGeometry(.09,1.3,1.0),
  stripe:new THREE.BoxGeometry(1.27,.2,4.6), wheel:new THREE.CylinderGeometry(.27,.27,.16,10).rotateZ(Math.PI/2), leg:new THREE.BoxGeometry(.07,.75,.07),
  prop:new THREE.BoxGeometry(.12,2.0,.06), pdisc:new THREE.CircleGeometry(1.02,20), tag:new THREE.PlaneGeometry(2.4,.6)};
const LK_JG={fus:new THREE.CylinderGeometry(.85,.85,8.5,12).rotateX(Math.PI/2), nose:new THREE.ConeGeometry(.85,2.4,12).rotateX(Math.PI/2), tailc:new THREE.ConeGeometry(.85,1.6,12).rotateX(-Math.PI/2),
  canopy:new THREE.SphereGeometry(.7,10,8), fin:new THREE.BoxGeometry(.12,2.1,1.6), stab:new THREE.BoxGeometry(4.2,.1,1.1), pod:new THREE.CylinderGeometry(.42,.42,2.2,10).rotateX(Math.PI/2),
  glow:new THREE.CircleGeometry(.34,12).rotateY(Math.PI), stripe:new THREE.CylinderGeometry(.865,.865,7.6,12,1,true,Math.PI*.35,Math.PI*.3).rotateX(Math.PI/2),
  wing:(()=>{ const pts=[[.6,2.0],[6,-1.4],[6,-2.6],[.6,-1.0],[-.6,-1.0],[-6,-2.6],[-6,-1.4],[-.6,2.0]];
    const w=new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(p=>new THREE.Vector2(p[0],-p[1]))),{depth:.14,bevelEnabled:false}); w.rotateX(-Math.PI/2); return w; })()};
function lkGear(g,list){ const tire=lam('#161616'), leg=lam('#9aa0a6'); for(const [x,y,z,r] of list){ const w=lkAdd(g,LK_PG.wheel,tire,x,y,z); w.scale.setScalar(r/.27); lkAdd(g,LK_PG.leg,leg,x,y+.4,z,false); } }
lkSpec('plane',{nm:'Island Hopper',L:8.8,w:1.4,bh:.9,cz:1.5,cl:1.6,max:62,A:7,vto:27,stall:20,turn:1.15,pitchR:.85,hp:150,mass:1.2,air:'plane',R:6,snd:'plane',drv:{k:.9,hips:1.05,x:.3,z:1.9},
  make(color){ const G=LK_PG, g=new THREE.Group(), body=new THREE.MeshLambertMaterial({color}), red=lam('#d7262e'), dark=lam('#2a2c30');
    lkAdd(g,G.fus,body,0,1.25,.9); lkAdd(g,G.cone,body,0,1.4,-3.05); lkAdd(g,G.cowl,body,0,1.2,3.5); lkAdd(g,G.spin,red,0,1.2,3.95); lkAdd(g,G.stripe,red,0,1.12,.9,false);
    lkAdd(g,G.glass,LK_TINT,0,2.0,2.2,false); lkAdd(g,G.wing,body,0,2.05,1.2); lkAdd(g,G.stab,body,0,1.5,-4.3); lkAdd(g,G.fin,red,0,2.15,-4.3);
    for(const sx of [-1,1]){ const s=lkAdd(g,G.strut,dark,sx*1.6,1.45,1.2,false); s.rotation.z=sx*.9; }
    lkGear(g,[[1.05,.27,.9,.27],[-1.05,.27,.9,.27],[0,.24,2.9,.24]]);
    const prop=new THREE.Group(); prop.position.set(0,1.2,4.05); g.add(prop); lkAdd(prop,G.prop,dark,0,0,0,false);
    const pdisc=new THREE.Mesh(G.pdisc,LK_BLUR); pdisc.position.set(0,1.2,4.1); g.add(pdisc);
    for(const sx of [-1,1]){ const t=new THREE.Mesh(G.tag,lkDecal('C-6IX',240,60,null,'#1b1c1f')); t.position.set(sx*.64,1.35,-.9); t.rotation.y=sx*Math.PI/2; t.scale.set(.9,.9,1); g.add(t); }
    const nav=lkNav(g,[[LK_RED,5.5,2.05,1.2],[LK_GRN,-5.5,2.05,1.2],[LK_WHT,0,2.85,-4.75]]);
    return {g,body,bar:null,color,cabM:null,wheels:lkWheels(g),hl:null,drv:lkSeat(g,SPEC.plane.drv),nav,prop,pdisc}; }});
SPEC.plane.parts=[{k:'body',mn:[-.65,.6,-4.7],mx:[.65,2.3,4.2]},{k:'body',mn:[-5.5,1.95,.4],mx:[5.5,2.15,2.0]},{k:'body',mn:[-1.7,1.4,-4.75],mx:[1.7,2.8,-3.85]}];
lkSpec('jet',{nm:'Goose Sky-6',L:12.4,w:1.8,bh:1.0,cz:2.5,cl:2,max:118,A:14,vto:44,stall:34,turn:.95,pitchR:.8,hp:190,mass:2,air:'plane',jet:true,R:7,snd:'jet',drv:{k:.9,hips:1.35,x:.28,z:3.2},
  make(color){ const G=LK_JG, g=new THREE.Group(), body=new THREE.MeshLambertMaterial({color}), navy=lam('#1f3f8f'), dark=lam('#2a2c30');
    lkAdd(g,G.fus,body,0,1.55,0); lkAdd(g,G.nose,body,0,1.55,5.45); lkAdd(g,G.tailc,body,0,1.55,-5.05); lkAdd(g,G.stripe,navy,0,1.55,0,false);
    const cp=lkAdd(g,G.canopy,LK_TINT,0,2.15,3.2,false); cp.scale.set(.75,.55,1.8);
    lkAdd(g,G.wing,body,0,1.12,0); const fin=lkAdd(g,G.fin,navy,0,2.95,-4.6); fin.rotation.x=-.35; lkAdd(g,G.stab,body,0,3.85,-5.1);
    const glow=[]; for(const sx of [-1,1]){ lkAdd(g,G.pod,dark,sx*1.25,2.1,-3.2); const gl=new THREE.Mesh(G.glow,new THREE.MeshBasicMaterial({color:'#ff9a3d'})); gl.position.set(sx*1.25,2.1,-4.32); gl.visible=false; g.add(gl); glow.push(gl); }
    lkGear(g,[[1.6,.3,-.4,.3],[-1.6,.3,-.4,.3],[0,.28,4.0,.28]]);
    for(const sx of [-1,1]){ const t=new THREE.Mesh(LK_PG.tag,lkDecal('6IX AIR',240,60,null,'#1f3f8f')); t.position.set(sx*.87,1.75,.6); t.rotation.y=sx*Math.PI/2; g.add(t); }
    const nav=lkNav(g,[[LK_RED,6,1.25,-2.0],[LK_GRN,-6,1.25,-2.0],[LK_WHT,0,3.92,-5.45]]);
    return {g,body,bar:null,color,cabM:null,wheels:lkWheels(g),hl:null,drv:lkSeat(g,SPEC.jet.drv),nav,glow}; }});
SPEC.jet.parts=[{k:'body',mn:[-.85,.7,-5.85],mx:[.85,2.4,6.65]},{k:'body',mn:[-6,1.1,-2.6],mx:[6,1.3,2.0]},{k:'body',mn:[-2.1,2.0,-5.8],mx:[2.1,3.95,-3.8]}];

function lkVehicle(type,color,role,x,z,h){
  const s=SPEC[type], m=s.make(color); m.g.rotation.order='YXZ'; scene.add(m.g);
  const v={type,s,m,mesh:m.g,pos:m.g.position,h:h||0,vx:0,vz:0,hp:s.hp,wrecked:false,role,ai:'none',driver:false,isPlayer:false,
    r:s.R,mass:s.mass,ti:0,tj:0,dx:1,dz:0,wait:0,ignore:0,stuck:0,rev:0,wp:null,smokeT:0,hitCD:0,cruise:.55,removed:false,
    win:[0,0,0,0,0,0],tire:[0,0,0,0],flats:0,pull:0,deadDriver:false,slump:0,crew:[],deployed:false,deployCD:0,seed:Math.random()*9,
    vy:0,air:false,airT:0,air0:null,pitch:0,yawRate:0,lean:0,fallen:false,
    roll:0,spd:0,rpm:0,home:{x,z,h:h||0},awayT:0,sinkT:-1,sunk:false,wakeT:0};
  v.pos.set(x,s.boat?LK_BOATY:0,z); m.g.rotation.set(0,v.h,0); vehicles.push(v); LK_CUST.push(v); return v;
}

// ---- where they live ----
const LK_LOOPS=[
  [[-170,312],[120,312],[300,318],[455,322],[455,298],[300,302],[120,300],[-170,296]], // the inner harbour
  [[-500,470],[0,480],[420,450],[600,420],[600,520],[0,560],[-500,540]]                  // out on the open lake
];
for(const [x,z,h,c] of [[-36,262,0,'#c8102e'],[30,262,0,'#1f4e8c'],[44,262.5,0,'#f2b134'],[75,262,0,'#2a9d8f'],[180,258.8,Math.PI/2,'#f4f4f4'],[2.5,327,Math.PI/2,'#e85d75'],[340,330.4,Math.PI/2,'#1f4e8c'],[-300,296.5,Math.PI/2,'#f2b134']])
  lkVehicle('boat',c,'parked',x,z,h);
for(const [li,k,c] of [[0,0,'#f4f4f4'],[0,4,'#c8102e'],[1,1,'#141518']]){ const L=LK_LOOPS[li], p=L[k], q=L[(k+1)%L.length];
  const v=lkVehicle('boat',c,'boatai',p[0],p[1],Math.atan2(q[0]-p[0],q[1]-p[1])); v.loop=L; v.li=li; v.wi=(k+1)%L.length; v.home.wi=v.wi; v.driver=true; v.ai='loop'; v.cruise=rnd(.5,.62); dressFor(v); }
const LK_HELI=lkVehicle('heli','#f2b134','parked',-209.5,316,0);
const LK_PLANE=lkVehicle('plane','#f4f4f4','parked',-225,361,-Math.PI/2); // lined up on the runway, ready to go (the jet waits in the hangar)
const LK_JET=lkVehicle('jet','#f4f4f4','parked',-256,318,0);
// the helipad and a taxi line out of the hangar to the runway
gcirc(-209.5,318.2,5.6,'#f2c230'); gcirc(-209.5,318.2,5.0,'#4a4c51'); R(-211.6,316.2,.8,4,'#f2c230'); R(-208.2,316.2,.8,4,'#f2c230'); R(-211.6,317.8,4.2,.8,'#f2c230');
R(-232.3,329,.6,26,'#f2c230');

// ================= custom vehicle physics =================
// a point on the hull hit land: which way is open water?
function lkShoreN(x,z){ const e=1.5; let nx=(isLand(x-e,z)?1:0)-(isLand(x+e,z)?1:0), nz=(isLand(x,z-e)?1:0)-(isLand(x,z+e)?1:0); if(z<258.6) nz+=1;
  const l=hyp(nx,nz); return l?[nx/l,nz/l]:null; }
const LK_HULL=[[0,1],[-.5,.5],[.5,.5],[-.5,0],[.5,0],[-.5,-.5],[.5,-.5]]; // bow, shoulders, sides, stern corners (x by w, z by L)
function lkBoatShore(v){
  const s=v.s, c=Math.cos(v.h), sn=Math.sin(v.h); let hit=null;
  for(let it=0;it<6;it++){ let any=false;
    for(const [ax,az] of LK_HULL){ const lx=ax*s.w*(az>.9?0:1), lz=az*s.L/2, x=v.pos.x+lx*c+lz*sn, z=v.pos.z-lx*sn+lz*c;
      if(lkWater(x,z)) continue; const n=lkShoreN(x,z)||[-v.vx/(hyp(v.vx,v.vz)||1),-v.vz/(hyp(v.vx,v.vz)||1)];
      v.pos.x+=n[0]*.3; v.pos.z+=n[1]*.3; hit=n; any=true; break; }
    if(!any) break; }
  // the island ferry is a big steel box
  const fx=FERRY.position.x, fz=FERRY.position.z, fr=FERRY.rotation.y||0, dx=v.pos.x-fx, dz=v.pos.z-fz;
  if(Math.abs(dx)<24&&Math.abs(dz)<24){ const cf=Math.cos(fr), sf=Math.sin(fr), lx=dx*cf-dz*sf, lz=dx*sf+dz*cf, hx=17+s.w*.6, hz=5+s.w*.6;
    if(Math.abs(lx)<hx&&Math.abs(lz)<hz){ let nx,nz; if(hx-Math.abs(lx)<hz-Math.abs(lz)){ nx=Math.sign(lx); nz=0; const d=hx-Math.abs(lx); v.pos.x+=nx*d*cf; v.pos.z+=-nx*d*sf; }
      else { nx=0; nz=Math.sign(lz); const d=hz-Math.abs(lz); v.pos.x+=nz*d*sf; v.pos.z+=nz*d*cf; }
      hit=[nx*cf+nz*sf,-nx*sf+nz*cf]; } }
  if(hit){ const vn=v.vx*hit[0]+v.vz*hit[1]; if(vn<0){ v.vx-=1.5*vn*hit[0]; v.vz-=1.5*vn*hit[1]; if(-vn>4){ damage(v,(-vn-4)*3,-vn); if(v.isPlayer) thud(Math.min(1,-vn/14)); } } }
}
function lkBoatAI(v,dt){
  const L=v.loop, w=L[v.wi], dx=w[0]-v.pos.x, dz=w[1]-v.pos.z; if(hyp(dx,dz)<20) v.wi=(v.wi+1)%L.length;
  const want=Math.atan2(dx,dz), diff=angDiff(v.h,want), fx=Math.sin(v.h), fz=Math.cos(v.h); let st=clamp(diff*2,-1,1), thr=v.cruise*(1-Math.min(.6,Math.abs(diff)*.5));
  if(blocked(v,fx,fz)){ thr=-.25; st=-.6; }
  const ex=FERRY.position.x-v.pos.x, ez=FERRY.position.z-v.pos.z, ed=hyp(ex,ez); if(ed<30&&(ex*fx+ez*fz)>0){ thr=Math.min(thr,.15); st=(ex*fz-ez*fx)>0?-1:1; } // steer around the ferry
  return [thr,st];
}
function lkBoat(v,dt){
  const s=v.s; let thr=0,st=0,hb=false;
  if(v.isPlayer){ thr=P.in.thr; st=P.in.st; hb=P.in.hb; } else if(v.driver&&!v.wrecked&&v.marine) [thr,st]=mrBoatAI(v,dt); else if(v.driver&&!v.wrecked&&v.loop) [thr,st]=lkBoatAI(v,dt); else if(v.deadDriver) st=v.slump*.4;
  if(v.wrecked||v.sinkT>=0) thr=0;
  let fx=Math.sin(v.h), fz=Math.cos(v.h), vf=v.vx*fx+v.vz*fz;
  const turn=st*(hb?1.55:1.05)*clamp((Math.abs(vf)+.8)/6,0,1)*(vf<-.3?-1:1);
  v.yawRate+=(turn-v.yawRate)*Math.min(1,dt*4); v.h+=v.yawRate*dt;
  fx=Math.sin(v.h); fz=Math.cos(v.h); vf=v.vx*fx+v.vz*fz;
  let lx=v.vx-fx*vf, lz=v.vz-fz*vf;
  if(thr>0) vf+=s.acc*thr*dt*(vf<0?2:1); else if(thr<0) vf+=s.acc*.6*thr*dt*(vf>0?1.7:1);
  vf-=vf*Math.min(1,(thr?s.acc/s.max:.5)*dt); vf=clamp(vf,-7,s.max);
  const k=Math.exp(-(hb?.9:1.8)*dt); lx*=k; lz*=k;  // low grip: boats slide
  v.vx=fx*vf+lx; v.vz=fz*vf+lz; v.pos.x+=v.vx*dt; v.pos.z+=v.vz*dt;
  lkBoatShore(v);
  const sp=hyp(v.vx,v.vz), t=time+v.seed;
  if(v.sinkT>=0){ lkSinkCustom(v,dt); }
  else { v.pos.y=LK_BOATY+Math.sin(t*1.7)*.06; v.pitch+=(clamp(vf/s.max,0,1)*.13+Math.sin(t*1.3)*.015-v.pitch)*Math.min(1,dt*3); v.roll+=(-v.yawRate*clamp(vf,0,30)*.02+Math.sin(t*1.1)*.02-v.roll)*Math.min(1,dt*3);
    if(v.wrecked) lkSinkStart(v); }
  v.mesh.rotation.set(-v.pitch,v.h,v.roll);
  if(sp>3.5&&v.sinkT<0){ v.wakeT-=dt; if(v.wakeT<=0){ v.wakeT=.06; const pp=playerPos(); if(Math.abs(v.pos.x-pp.x)<130&&Math.abs(v.pos.z-pp.z)<130){
    const c=Math.cos(v.h), sn=Math.sin(v.h), bz=-s.L/2-.2; for(const sx of [-1,1]){ const ox=sx*1.1; lkSpray(v.pos.x+ox*c+bz*sn,WATER_Y+.05,v.pos.z-ox*sn+bz*c,1,1.2,1+sp*.08); }
    if(sp>12) lkSpray(v.pos.x+fx*s.L*.3,WATER_Y+.1,v.pos.z+fz*s.L*.3,1,2.2,2.5); } } }
}
// a boat (or an aircraft that came down in the water) going under
function lkSinkStart(v){ if(v.sinkT>=0) return; v.sinkT=0; v.wrecked=true; if(v.driver&&!v.isPlayer&&v.s.boat){ lkThrow(v.pos.x,v.pos.z,rnd(-2,2),rnd(-2,2)); v.driver=false; } }
function lkSinkCustom(v,dt){
  v.sinkT+=dt; const k=Math.exp(-1.2*dt); v.vx*=k; v.vz*=k; v.spd*=k;
  const top=v.s.boat?LK_BOATY:WATER_Y-.4;
  if(v.sinkT<2) v.pos.y+=(top-v.pos.y)*Math.min(1,dt*3);
  else { v.pos.y-=dt*(.3+(v.sinkT-2)*.2); v.pitch+=((v.s.air?-.25:.3)-v.pitch)*Math.min(1,dt*.6); if(Math.random()<dt*6) lkSpray(v.pos.x+rnd(-1.5,1.5),WATER_Y+.02,v.pos.z+rnd(-1.5,1.5),1,.6,1.4);
    if(v.pos.y<WATER_Y-6){ v.pos.y=WATER_Y-6; v.sunk=true; v.mesh.visible=false; } }
  if(v.isPlayer&&v.sinkT>1.5) lkBail(v);
}

// ---- aircraft ----
// the floor under a point: ground, water, a rooftop (at or below y), the top of the Tower's pod
function lkFloor(x,z,y){
  let f=isLand(x,z)?0:WATER_Y; const arr=COL.get((Math.floor(x/CELL)+100)*1000+Math.floor(z/CELL)+100);
  if(arr) for(const b of arr){ if(b.see||b.h>y+.6||b.h<=f) continue; if(x>b.minx&&x<b.maxx&&z>b.minz&&z<b.maxz) f=b.h; }
  if(y>=181&&hyp(x-LK_TX,z-LK_TZ)<9.8) f=Math.max(f,181.5);
  return f;
}
// does a circle at height y (radius r) touch a wall that's taller than y? (trees don't count)
function lkWall(x,z,y,r){
  const i0=Math.floor((x-r)/CELL), i1=Math.floor((x+r)/CELL), j0=Math.floor((z-r)/CELL), j1=Math.floor((z+r)/CELL);
  for(let i=i0;i<=i1;i++) for(let j=j0;j<=j1;j++){ const arr=COL.get((i+100)*1000+j+100); if(!arr) continue;
    for(const b of arr){ if(b.see||b.h<=y+.2) continue; if(x>b.minx-r&&x<b.maxx+r&&z>b.minz-r&&z<b.maxz+r) return b; } }
  const tr=hyp(x-LK_TX,z-LK_TZ); // the lookout deck, the pod and the SkyPod hang off the shaft
  if(y>158.8&&y<182&&tr<13.5+r) return true; if(y>233.5&&y<238.5&&tr<3.7+r) return true;
  return null;
}
function lkCrash(v,why){
  if(v.exploded) return; const pl=v.isPlayer;
  explode(v); v.vy=Math.min(v.vy,0); v.spd*=.4; v.crashT=0;
  if(pl){ toast(why||'Crashed','red'); if(!LAK.tip.crash){ LAK.tip.crash=true; setTimeout(()=>toast('Tip: fly higher than the towers, and come in slow to land','gold'),2500); } }
}
function lkAirWreck(v,dt){ // what's left falls out of the sky
  if(v.sinkT>=0){ const nx=v.pos.x+v.vx*dt, nz=v.pos.z+v.vz*dt; if(lkWater(nx,nz)){ v.pos.x=nx; v.pos.z=nz; } else { v.vx=v.vz=0; } v.vy=0; v.air=false; lkSinkCustom(v,dt); return; } // in the lake: just goes under
  v.vy-=GRAV*dt; const k=Math.exp(-.4*dt); v.vx*=k; v.vz*=k;
  if(v.air&&(v.vx||v.vz)&&lkWall(v.pos.x+v.vx*dt,v.pos.z+v.vz*dt,v.pos.y,1)){ v.vx*=-.15; v.vz*=-.15; } // slides down the wall it hit instead of through it
  v.pos.x+=v.vx*dt; v.pos.z+=v.vz*dt; let ny=v.pos.y+v.vy*dt;
  const f=lkFloor(v.pos.x,v.pos.z,v.pos.y+.3);
  if(ny<=f){ ny=f; const hard=v.vy<-6; v.vy=0; v.vx*=.3; v.vz*=.3; v.air=false;
    if(f<=WATER_Y+.01){ if(v.sinkT<0){ lkSplash(v.pos.x,v.pos.z,true); lkSinkStart(v); } }
    else if(hard&&v.isPlayer) thud(1);
    if(v.isPlayer&&v.sinkT<0){ hurt(15); const q=carToWorld(v,v.s.w/2+1.6,0); lkLeave(v,q.x,q.z,false); } }
  v.pos.y=ny; if(v.air) v.pitch=Math.max(-.9,v.pitch-dt*.5);
  if(v.sinkT>=0) lkSinkCustom(v,dt);
}
function lkAirHits(v,nx,nz,ny){ // body, wingtips / rotor
  const s=v.s, c=Math.cos(v.h), sn=Math.sin(v.h);
  if(lkWall(nx,nz,ny+.4,1.1)) return 'body';
  if(s.air==='heli'){ const rx=nx+2.1*sn, rz=nz+2.1*c; if(lkWall(rx,rz,ny+2.7,4.8)) return 'rotor'; }
  else { const half=s.jet?5.8:5.3, wy=ny+(s.jet?1.2:2.05); for(const sx of [-1,1]){ if(lkWall(nx+sx*half*c,nz-sx*half*sn,wy,.3)) return 'wing'; }
    if(lkWall(nx+sn*s.L*.45,nz+c*s.L*.45,ny+1.2,.5)) return 'nose'; }
  return null;
}
function lkSpin(v,dt){ const m=v.m, r=v.rpm;
  if(m.rotor){ m.rotor.rotation.y+=dt*(3+42*r); m.tail.rotation.x+=dt*(4+70*r); const on=r>.55; m.rotor.visible=!on||r<.9; m.disc.visible=on; m.tdisc.visible=on; }
  if(m.prop){ m.prop.rotation.z+=dt*(2+70*r); m.prop.visible=r<.8; m.pdisc.visible=r>.4; }
  if(m.glow){ const on=v.isPlayer&&!v.wrecked&&LAK.ctl.thr>.1; for(const gl of m.glow) gl.visible=on; } }
function lkHeli(v,dt){
  const s=v.s, C=LAK.ctl, pl=v.isPlayer&&!v.wrecked&&v.sinkT<0;
  v.rpm=clamp(v.rpm+(pl?dt/2.2:-dt/5),0,1); lkSpin(v,dt); if(LK_BLUR.opacity!==.16) LK_BLUR.opacity=.16;
  if(v.exploded||v.sinkT>=0){ lkAirWreck(v,dt); v.mesh.rotation.set(-v.pitch,v.h,v.roll); return; }
  const up=pl?C.up:0, fwd=pl?C.fwd:0, turn=pl?C.turn:0, yaw=pl?(C.yaw||0):0, lift=v.rpm>=.85, fx=Math.sin(v.h), fz=Math.cos(v.h);
  v.fw=(v.fw||0)+(fwd-(v.fw||0))*Math.min(1,dt*2.4); // the cyclic eases in and out: no lurching
  if(lift){ let want=(!v.air&&up<=0)?0:up*8.5; if(want<0){ const hgt=v.pos.y-lkFloor(v.pos.x,v.pos.z,v.pos.y+.3); if(hgt<12) want=Math.max(want,-(1.3+hgt*.6)); } // auto-flare: holding "down" all the way still sets you down softly
    v.vy+=(want-v.vy)*Math.min(1,dt*1.9); } else v.vy-=GRAV*.55*dt;
  // yaw: the stick (A/D) turns, LB/RB (Q/E) yaw on the spot; both ease in so the nose swings smoothly
  const yt=v.air||v.rpm>.6?(turn*1.2+yaw*1.05):0; v.yawRate+=(yt-v.yawRate)*Math.min(1,dt*(v.air?3:4)); v.h+=v.yawRate*dt;
  if(v.air){ v.vx+=fx*v.fw*12*dt; v.vz+=fz*v.fw*12*dt; let vf=v.vx*fx+v.vz*fz; const lx=(v.vx-fx*vf)*Math.exp(-1.5*dt), lz=(v.vz-fz*vf)*Math.exp(-1.5*dt);
    vf*=Math.exp(-(Math.abs(fwd)>.05?.3:.8)*dt); vf=clamp(vf,-14,s.max); v.vx=fx*vf+lx; v.vz=fz*vf+lz; } // let go of the stick and it settles into a steady hover
  else { const k=Math.exp(-6*dt); v.vx*=k; v.vz*=k; }
  const nx=v.pos.x+v.vx*dt, nz=v.pos.z+v.vz*dt; let ny=v.pos.y+v.vy*dt;
  const hit=v.air||Math.abs(v.vx)+Math.abs(v.vz)>.5?lkAirHits(v,nx,nz,ny):null;
  if(hit){ const sp=hyp(v.vx,v.vz,v.vy); if(sp>(hit==='rotor'?4:7)){ lkCrash(v,hit==='rotor'?'Rotor strike':'Crashed'); return; }
    v.vx*=-.3; v.vz*=-.3; if(v.isPlayer){ thud(.5); damage(v,6,0); } }
  else { v.pos.x=nx; v.pos.z=nz; }
  const f=lkFloor(v.pos.x,v.pos.z,v.pos.y+.3);
  if(ny<=f){ if(v.air){ const imp=-v.vy; if(imp>9){ lkCrash(v,'Hard landing'); return; } if(imp>3.5){ damage(v,(imp-3.5)*5,imp); thud(Math.min(1,imp/10)); } else if(v.isPlayer&&imp>.2&&time-LAK.enterT>6) toast(pick(['Soft landing','Touchdown','Nice and gentle']),'green');
      if(f<=WATER_Y+.01){ lkSplash(v.pos.x,v.pos.z,true); toast('Splashdown. The skids are not floats.','red'); lkSinkStart(v); } }
    ny=f; v.air=false; if(v.vy<0) v.vy=0; }
  else v.air=ny>f+.05;
  if(ny>330){ ny=330; v.vy=Math.min(0,v.vy); }
  v.pos.y=ny;
  // body: the nose dips as you speed up and lifts as you slow, and it banks into turns
  const vf=v.vx*fx+v.vz*fz, vl=v.vx*Math.cos(v.h)-v.vz*Math.sin(v.h), a=v.air?1:0;
  v.pitch+=((-(vf/s.max)*.26-v.fw*.14)*a-v.pitch)*Math.min(1,dt*2.6);
  v.roll+=((-v.yawRate*clamp(.12+Math.abs(vf)/30,0,.42)-vl*.012)*a-v.roll)*Math.min(1,dt*2.6);
  v.spd=hyp(v.vx,v.vz); v.mesh.rotation.set(-v.pitch,v.h,v.roll);
}
function lkPlane(v,dt){
  const s=v.s, C=LAK.ctl, pl=v.isPlayer&&!v.wrecked&&v.sinkT<0;
  v.rpm=clamp(v.rpm+(pl?dt/1.2:-dt/3),0,1); lkSpin(v,dt); if(LK_BLUR.opacity!==.16) LK_BLUR.opacity=.16;
  if(v.exploded||v.sinkT>=0){ lkAirWreck(v,dt); v.mesh.rotation.set(-v.pitch,v.h,v.roll); return; }
  const thr=pl?C.thr:0, brk=pl?C.brake:0, pin=pl?C.pitch:0, rin=pl?C.roll:0, yin=pl?(C.yaw||0):0;
  const t0=v.thrS||0; v.thrS=t0+(thr-t0)*Math.min(1,dt*(thr>t0?.9:1.4)); const T=v.thrS*v.rpm; // the engine spools up and down instead of snapping
  let spd=v.spd, lift=1;
  if(!v.air){ // rolling: throttle, brakes, nose-wheel steering (stick or rudder)
    spd+=(T*s.A-spd*s.A/s.max*.6)*dt;
    if(brk>0){ if(spd>.5) spd-=14*brk*dt; else spd=Math.max(-2.5,spd-2*brk*dt); } else if(thr<=.02) spd-=spd*Math.min(1,.45*dt);
    spd=clamp(spd,-2.5,s.max*.8);
    const st=clamp(rin+yin,-1,1); v.yawRate+=(-st*.85*clamp(Math.abs(spd)/4,0,1)*(spd<0?-1:1)-v.yawRate)*Math.min(1,dt*5); v.h+=v.yawRate*dt;
    v.roll+=(0-v.roll)*Math.min(1,dt*6);
    // rotation: from 3/4 of take-off speed, pulling back raises the nose gently; at take-off speed it lifts by itself
    const rot=spd>s.vto*.75?clamp(Math.max(pin,0)+(spd>s.vto?.7:0),0,1)*.16:0;
    v.pitch+=(rot-v.pitch)*Math.min(1,dt*2.2);
    if(spd>s.vto*.97&&v.pitch>.06){ v.air=true; v.airT=0; v.pv=0; }
  } else {
    v.airT+=dt;
    v.pv=(v.pv||0)+(pin*s.pitchR-(v.pv||0))*Math.min(1,dt*3.5); v.pitch+=v.pv*dt; // the nose follows the stick smoothly
    if(Math.abs(pin)<.05){ const tgt=v.airT<5&&T>.5?.09:-.07+.15*T; v.pitch+=(tgt-v.pitch)*Math.min(1,dt*.7); } // hands off, the throttle sets the path: full climbs gently, half holds level, idle glides down
    v.roll+=(rin*.85-v.roll)*Math.min(1,dt*(Math.abs(rin)>.05?2.2:1.3));             // let go and the wings level themselves
    spd+=(T*s.A-spd*s.A/s.max*(T>.02?1:.6)-GRAV*Math.sin(v.pitch)*.55-brk*5)*dt; spd=clamp(spd,0,s.max*1.15);
    lift=clamp((spd-s.stall*.6)/(s.stall*.4),0,1); if(lift<1) v.pitch-=(1-lift)*.55*dt; // too slow: the nose drops so you pick up speed again
    if(v.pos.y>420) v.pitch=Math.min(v.pitch,-.05);
    v.pitch=clamp(v.pitch,-.75,.6);
    // turning: bank to turn (the nose follows the wings), and the rudder (LB/RB or Q/E) swings the nose left and right
    const yt=-Math.sin(v.roll)*s.turn*1.15*clamp(spd/30,.45,1.35)-yin*.42; v.yawRate+=(yt-v.yawRate)*Math.min(1,dt*4); v.h+=v.yawRate*dt;
    v.roll+=yin*.1*dt; // a touch of roll with the rudder, like the real thing
    // way out over the lake or past the edge of the city: bank home
    const ox=v.pos.x+520, oz=v.pos.z+560; if(Math.abs(ox)>1580||Math.abs(oz)>1350){ v.h+=angDiff(v.h,Math.atan2(-ox,-oz))*Math.min(1,dt*.8); if(!v.backTip&&v.isPlayer){ v.backTip=true; toast('Turning back toward the city',''); } } else v.backTip=false;
  }
  v.spd=spd; const cp=v.air?Math.cos(v.pitch):1; v.vx=Math.sin(v.h)*spd*cp; v.vz=Math.cos(v.h)*spd*cp;
  v.vy=v.air?spd*Math.sin(v.pitch)*(.55+.45*Math.cos(v.roll))-(1-lift)*9:0; // a steep bank costs some climb
  if(v.air&&v.vy<0&&v.pitch>-.3&&Math.abs(v.roll)<.5){ const hg=v.pos.y-lkFloor(v.pos.x,v.pos.z,v.pos.y+.3); if(hg<6) v.vy=Math.max(v.vy,-(1.1+hg*.55)); } // ground effect: a shallow approach flares itself
  const nx=v.pos.x+v.vx*dt, nz=v.pos.z+v.vz*dt; let ny=v.pos.y+v.vy*dt;
  const hit=Math.abs(spd)>.2||v.air?lkAirHits(v,nx,nz,ny):null;
  if(hit){ if(v.air||Math.abs(spd)>9){ lkCrash(v,hit==='wing'?'Clipped a wing':'Crashed'); return; } v.spd=0; if(v.isPlayer){ thud(.4); if(!LAK.tip.taxi){ LAK.tip.taxi=true; toast('Bump. Brake (LT / S) to back up a little, then steer around it.',''); } } }
  else { v.pos.x=nx; v.pos.z=nz; }
  const f=lkFloor(v.pos.x,v.pos.z,v.pos.y+.3);
  if(v.air){
    if(ny<=f){ const imp=-v.vy;
      if(imp>7.5||Math.abs(v.roll)>.6||v.pitch<-.32){ lkCrash(v,'Crash landing'); return; }
      if(f<=WATER_Y+.01){ lkSplash(v.pos.x,v.pos.z,true); toast('Ditched in the lake','red'); v.air=false; ny=f; lkSinkStart(v); }
      else { v.air=false; ny=f; v.pv=0; if(imp>3.2){ damage(v,(imp-3.2)*8,imp); thud(Math.min(1,imp/8)); } else if(v.isPlayer&&v.airT>4) toast(pick(['Smooth landing','Greased it','Textbook landing']),'green'); }
    }
  } else { ny=f; if(f<=WATER_Y+.01&&v.sinkT<0){ lkSplash(v.pos.x,v.pos.z,true); lkSinkStart(v); } }
  v.pos.y=ny; v.mesh.rotation.set(-v.pitch,v.h,v.roll);
}
// ---- the player's car off the quay: falls, floats a moment, goes under; Dev bails out and swims ----
function lkCarSink(c){ c.sink=1; c.floatT=0; c.sunk=false; c.sinkAt=time; c.wrecked=true; c.vy=c.air?c.vy:0; c.air=false; c.roll=0;
  const n=lkShoreN(c.pos.x,c.pos.z); if(n){ const vn=c.vx*n[0]+c.vz*n[1]; if(vn<3){ c.vx+=n[0]*(3-vn); c.vz+=n[1]*(3-vn); } } }
function lkSinkCar(v,dt){
  if(v.sunk&&isLand(v.pos.x,v.pos.z)&&v.pos.y>-.3){ v.sink=0; return; } // fished out and put back on a road
  if(v.sunk){ v.vx=v.vz=0; return; }
  const k=Math.exp(-(v.floatT>0?1.6:.1)*dt); v.vx*=k; v.vz*=k;
  let nx=v.pos.x+v.vx*dt, nz=v.pos.z+v.vz*dt; if(!lkWater(nx,nz)&&v.pos.y<-.3){ nx=v.pos.x; nz=v.pos.z; v.vx*=-.3; v.vz*=-.3; }
  v.pos.x=nx; v.pos.z=nz;
  if(!v.floatT){ v.vy-=GRAV*dt; v.pos.y+=v.vy*dt; v.pitch=Math.max(-.45,v.pitch-.6*dt);
    if(v.pos.y<=WATER_Y-.45){ v.pos.y=WATER_Y-.45; v.floatT=1e-4; v.vy=0; v.vx*=.4; v.vz*=.4; lkSplash(v.pos.x,v.pos.z,true); lkSplash(v.pos.x+Math.sin(v.h)*2,v.pos.z+Math.cos(v.h)*2,true); if(v.isPlayer){ shakeAmt=.7; rumble(.8,.8,300); } } }
  else { v.floatT+=dt;
    if(v.floatT<1.6){ v.pos.y=WATER_Y-.45+Math.sin(v.floatT*5)*.05*(1.6-v.floatT); v.pitch+=(-.08-v.pitch)*Math.min(1,dt*3); }
    else { v.pos.y-=dt*(.35+(v.floatT-1.6)*.25); v.pitch+=(-.35-v.pitch)*Math.min(1,dt*.8); if(Math.random()<dt*8) lkSpray(v.pos.x+rnd(-1,1),WATER_Y+.02,v.pos.z+rnd(-1,1),1,.6,1.5);
      if(v.pos.y<WATER_Y-5){ v.pos.y=WATER_Y-5; v.sunk=true; } }
    if(v.isPlayer&&v.floatT>1.3) lkBail(v); }
  v.mesh.rotation.set(-v.pitch,v.h,0);
}

// ================= getting in and out =================
function lkNearest(){ let best=null,bd=5; for(const v of vehicles){ if(v.wrecked) continue; let d=hyp(v.pos.x-P.x,v.pos.z-P.z);
    if(v.s.custom){ const dx=P.x-v.pos.x, dz=P.z-v.pos.z, f=dx*Math.sin(v.h)+dz*Math.cos(v.h), l=dx*Math.cos(v.h)-dz*Math.sin(v.h); d=hyp(Math.max(0,Math.abs(l)-v.s.w/2),Math.max(0,Math.abs(f)-v.s.L/2))*1.25; } // big hulls (a boat 4 m off the quay is still in reach): how far from the side, not the middle
    if(d<bd){ bd=d; best=v; } } return best; }
function lkEnter(v){
  if(v.driver){ if(v.s.boat){ const lx=Math.cos(v.h), lz=-Math.sin(v.h); lkThrow(v.pos.x+lx*1.6,v.pos.z+lz*1.6,lx*3+v.vx*.4,lz*3+v.vz*.4); } crime(1,v.s.boat?'Boat jacking':'Hijacking',.35,v.pos.x,v.pos.z); }
  else if(v.deadDriver){ const lx=Math.cos(v.h), lz=-Math.sin(v.h); if(v.s.boat) lkThrow(v.pos.x+lx*1.6,v.pos.z+lz*1.6,lx*2,lz*2,true); v.deadDriver=false; }
  if(v.s.air&&!v.stolen){ v.stolen=true; addStars(2,'Stole an aircraft'); }
  P.wet=false; P.yo=null; P.bodyX=0; LAK.dive=LAK.climb=null; animLimbs(dev,0,0);
  P.car=v; P.mode='car'; v.isPlayer=true; v.driver=false; v.ai='none'; v.awayT=0; dev.g.visible=false; door();
  dressDriver(v,'#d9a227','#6b4423','#1e1e1e'); poseDriver(v,false);
  LAK.enterT=time; LAK.ctl.thr=LAK.ctl.brake=LAK.ctl.pitch=LAK.ctl.roll=LAK.ctl.up=LAK.ctl.fwd=LAK.ctl.turn=0;
  const pad=inputMode==='pad', k=v.s.boat?'boat':v.s.air;
  if(!LAK.tip[k]){ LAK.tip[k]=true;
    if(k==='boat') banner('Speedboat',pad?'RT throttle · LT reverse · left stick steers · A: hard turn · Y: get out':'W throttle · S reverse · A/D steer · Space: hard turn · E: get out','gold');
    else if(k==='heli') banner('Helicopter',pad?lkUp(true)+' up · LT down · left stick: fly and turn · LB/RB: yaw · Y: get out (landed)':lkUp(false)+' up · Shift down · W/S fly · A/D turn · Q/E yaw · E: get out (landed)','gold');
    else banner(v.s.jet?'Jet':'Prop plane',(pad?'RT throttle · LT brake · '+(v.s.jet?'stick back':lkUp(true,true))+' climbs, stick forward dives · stick left/right banks · LB/RB rudder':'W/S throttle (it stays put) · '+lkUp(false)+' climbs · Shift dives · A/D bank · Q/E rudder')+` · lifts off at ${Math.round(v.s.vto*3.6)} km/h`,'gold'); }
}
function lkLeave(v,x,z,wet){
  v.isPlayer=false; v.driver=false; v.ai='none'; if(v.role!=='cop'&&v.role!=='crew'&&!v.dev) v.role=v.s.custom?'parked':'abandoned';
  P.car=null; P.mode='foot'; P.dbAim=false; P.aimHit=null; P.in.thr=0; P.in.st=0; P.x=x; P.z=z; P.h=v.h; dev.g.visible=true; door(); hudT=0;
  if(wet) lkStartSwim(true); else { P.wet=false; P.yo=null; resolve(P,.55); }
}
function lkBail(v){ const s=v.s, lx=Math.cos(v.h), lz=-Math.sin(v.h); let x=v.pos.x+lx*(s.w/2+1), z=v.pos.z+lz*(s.w/2+1);
  if(!lkWater(x,z)){ x=v.pos.x-lx*(s.w/2+1); z=v.pos.z-lz*(s.w/2+1); } if(!lkWater(x,z)){ x=v.pos.x; z=v.pos.z; }
  if(v.sink&&!v.s.custom&&!LAK.tip.sink){ LAK.tip.sink=true; toast('Your ride is at the bottom of the lake. Swim for it.','red'); }
  lkLeave(v,x,z,true); }
function lkExit(v){
  const s=v.s, sp=hyp(v.vx,v.vz);
  if(s.air){
    if(v.sinkT>=0){ lkBail(v); return; }
    const f=lkFloor(v.pos.x,v.pos.z,v.pos.y+.5);
    if(v.air||v.pos.y-f>1.5){ toast('Land first. There is no parachute.',''); return; }
    if(sp>4&&!v.wrecked){ toast('Stop first',''); return; }
    if(f>.5){ toast("You can't climb down from up here. Fly back down to the ground.",''); return; }
    const q=carToWorld(v,s.w/2+1.4,s.drv.z); lkLeave(v,q.x,q.z,!isLand(q.x,q.z)); return; }
  if(sp>8&&!v.wrecked){ toast('Slow down to get out',''); return; }
  const c=Math.cos(v.h), sn=Math.sin(v.h);
  for(const [lx,lz] of [[s.w/2+1.1,0],[-(s.w/2+1.1),0],[s.w/2+2.4,0],[-(s.w/2+2.4),0],[0,s.L/2+1.2],[s.w/2+1.2,s.L/3],[-(s.w/2+1.2),s.L/3],[0,s.L/2+2.4]]){
    let x=v.pos.x+lx*c+lz*sn, z=v.pos.z-lx*sn+lz*c; if(!isLand(x,z)) continue; if(z>255.4&&z<257.3&&!isLand(x,z+1.5)) z=255.4; // up onto the quay
    if(solidAt(x,z)) continue; lkLeave(v,x,z,false); return; }
  lkBail(v);
}

// ================= swimming =================
function lkStartSwim(quiet){ P.wet=true; P.yo=LK_PTREAD; P.bodyX=Math.max(P.bodyX||0,.25); LAK.sv=0; LAK.yawV=0; LAK.crawl=P.bodyX>.6?1:0; P.aiming=false; P.aimHit=null; LAK.drownT=0; LAK.strokeT=0; LAK.dive=null; lkSplash(P.x,P.z,!quiet);
  if(!LAK.tip.swim){ LAK.tip.swim=true; setTimeout(()=>toast(inputMode==='pad'?'Swimming: left stick swims, hold A to sprint. Swim into a dock or a beach to climb out.':'Swimming: W/A/S/D, hold Shift to sprint. Swim into a dock or a beach to climb out.','gold'),600); } }
function lkDive(){ // walked off the edge
  const fx=Math.sin(P.h), fz=Math.cos(P.h), y0=0; let x=P.x, z=P.z;
  for(let d=.6;d<=4;d+=.4){ const tx=P.x+fx*d, tz=P.z+fz*d; if(lkWater(tx,tz)){ x=tx; z=tz; break; } }
  if(!lkWater(x,z)){ const n=lkShoreN(P.x,P.z); if(n){ x=P.x+n[0]*2.2; z=P.z+n[1]*2.2; } if(z<257.7&&!isLand(x,z)) z=257.7; }
  LAK.dive={t:0,x0:P.x,z0:P.z,x1:x,z1:z,y0}; P.wet=true; P.yo=y0; P.aiming=false; P.aimHit=null;
}
function lkDiveStep(dt){ const d=LAK.dive; d.t+=dt; const k=Math.min(1,d.t/.5);
  P.x=d.x0+(d.x1-d.x0)*k; P.z=d.z0+(d.z1-d.z0)*k; P.yo=d.y0+(LK_PSWIM-d.y0)*k*k+Math.sin(k*Math.PI)*.45; P.bodyX=k*1.4; dev.AL.rotation.x=dev.AR.rotation.x=-2.9*k; dev.L.rotation.x=dev.R.rotation.x=.12*k;
  if(k>=1){ LAK.dive=null; lkStartSwim(false); } }
function lkClimbFrom(dx,dz){ // a bank right ahead? find dry, open ground just past it
  for(let d=1;d<=4;d+=.5){ const x=P.x+dx*d, z=P.z+dz*d; if(isLand(x,z)){ for(let e=.6;e<=2.4;e+=.6){ const x2=x+dx*e, z2=z+dz*e; if(isLand(x2,z2)&&!solidAt(x2,z2)) return [x2,z2]; } return null; } }
  return null; }
function lkClimbStart(t){ LAK.climb={t:0,x0:P.x,z0:P.z,x1:t[0],z1:t[1],y0:P.yo==null?LK_PTREAD:P.yo,b0:P.bodyX||0}; P.h=Math.atan2(t[0]-P.x,t[1]-P.z); }
function lkClimbStep(dt){ const c=LAK.climb; c.t+=dt; const k=Math.min(1,c.t/.75), e=k*k*(3-2*k), gy=rampH(c.x1,c.z1);
  P.yo=c.y0+(gy-c.y0)*Math.min(1,e*1.3); const m=Math.max(0,(k-.35)/.65); P.x=c.x0+(c.x1-c.x0)*m; P.z=c.z0+(c.z1-c.z0)*m;
  P.bodyX=(c.b0!=null?Math.min(c.b0,1.2):.5)*(1-e); dev.AL.rotation.x=dev.AR.rotation.x=-2.6*(1-e); dev.L.rotation.x=-.9*Math.sin(k*Math.PI); dev.R.rotation.x=0;
  if(k>=1){ LAK.climb=null; P.wet=false; P.yo=null; P.bodyX=0; animLimbs(dev,0,0); resolve(P,.55); if(HSA()) try{ HSAudio.footstep('concrete',null); }catch(e){} } }
function lkSwim(dt){
  const pad=PAD.on, up=keys.KeyW||keys.ArrowUp, dn=keys.KeyS||keys.ArrowDown, lf=keys.KeyA||keys.ArrowLeft, rt=keys.KeyD||keys.ArrowRight;
  P.aiming=false; P.aimHit=null; P.aimT=0;
  const stick=pad&&(PAD.lx||PAD.ly);
  let mag=0, back=false;
  if(stick){ // controller: swim toward where the stick points (relative to the camera). Dev turns at a human rate, so he can never spin on the spot
    const fx=Math.sin(camA), fz=Math.cos(camA), mx=-fx*PAD.ly-fz*PAD.lx, mz=-fz*PAD.ly+fx*PAD.lx; mag=Math.min(1,hyp(mx,mz)); LAK.yawV=0;
    if(mag>.12){ const da=angDiff(P.h,Math.atan2(mx,mz)), r=(1.1+Math.abs(da)*2.2)*dt; P.h+=clamp(da,-r,r);
      mag*=clamp(1-(Math.abs(da)-.9)/1.6,.25,1); } // a hard turn slows the stroke instead of swinging him round
  } else { // keyboard: A/D turn (eased in and out), W swims, S paddles backwards
    const tin=(lf?1:0)-(rt?1:0); LAK.yawV=(LAK.yawV||0)+(tin*1.9-(LAK.yawV||0))*Math.min(1,dt*5); P.h+=LAK.yawV*dt;
    if(up) mag=1; else if(dn){ mag=.45; back=true; } }
  const moving=mag>.12, sprint=moving&&!back&&!P.tired&&(keys.ShiftLeft||keys.ShiftRight||(pad&&PAD.a));
  const want=moving?(sprint?5.4:P.tired?2:3.1)*mag*(back?-.5:1):0, sv0=LAK.sv||0;
  LAK.sv=sv0+(want-sv0)*Math.min(1,dt*(Math.abs(want)>Math.abs(sv0)?1.8:1.1)); // you glide a little between strokes
  const sv=LAK.sv;
  if(Math.abs(sv)>.03){ const dx=Math.sin(P.h), dz=Math.cos(P.h), nx=P.x+dx*sv*dt, nz=P.z+dz*sv*dt;
    if(lkWater(nx,nz)){ P.x=nx; P.z=nz; }
    else { const t=sv>0&&moving?lkClimbFrom(dx,dz):null; if(t){ LAK.sv=0; lkClimbStart(t); return; }
      if(lkWater(nx,P.z)) P.x=nx; else if(lkWater(P.x,nz)) P.z=nz; else LAK.sv*=.5; } }
  resolve(P,.45);
  P.moving=Math.abs(sv)>4;
  stamina(dt,true,moving?(sprint?9:1.4):-4);
  const drowning=P.tired&&P.st<12;
  if(drowning){ LAK.drownT+=dt; if(LAK.drownT>.7){ LAK.drownT=0; hurt(6); lkSpray(P.x,WATER_Y,P.z,3,1,2); if(!LAK.tip.drown){ LAK.tip.drown=true; toast('Out of breath and going under! Stop swimming to float, or get to shore.','red'); } } }
  else LAK.drownT=0;
  // the pose: a flat front crawl while swimming, upright treading water when still. In the water Dev turns about his chest (the pose hook), not his feet
  const cw=LAK.crawl=(LAK.crawl||0)+((moving&&!back?1:0)-(LAK.crawl||0))*Math.min(1,dt*3.2);
  const s0=LAK.strokeT; LAK.strokeT+=dt*(moving?1.8+Math.abs(sv)*.6:1.9); const ph=LAK.strokeT;
  const bob=Math.sin(time*2.1)*.035+Math.sin(ph*2)*.025*cw;
  const wy=LK_PTREAD+(LK_PSWIM-LK_PTREAD)*cw-(drowning?.4:0)+bob; P.yo+=(wy-P.yo)*Math.min(1,dt*4);
  P.bodyX+=((.16+1.26*cw)-P.bodyX)*Math.min(1,dt*4);
  // arms: each one reaches ahead, pulls down under the body, pushes past the hip and swings back over the water; the other is half a stroke behind.
  // treading: arms out to the sides, sculling back and forth
  const crawlA=a=>((a%TAU)+TAU)%TAU-Math.PI, sc=Math.sin(ph*1.6)*.42*(back?1.4:1);
  const tR=-.3-sc, tL=-.3+sc;
  dev.AR.rotation.x=tR+angDiff(tR,crawlA(ph))*cw; dev.AL.rotation.x=tL+angDiff(tL,crawlA(ph+Math.PI))*cw;
  dev.AR.rotation.z=.95*(1-cw); dev.AL.rotation.z=-.95*(1-cw);
  // legs: a quick flutter kick swimming, a slow eggbeater treading
  const kick=Math.sin(ph*3)*.3, egg=Math.sin(ph*1.3)*.4;
  dev.L.rotation.x=(-.15+egg)*(1-cw)+kick*cw; dev.R.rotation.x=(-.15-egg)*(1-cw)-kick*cw;
  if(cw>.5&&Math.floor(ph/Math.PI)!==Math.floor(s0/Math.PI)){ if(HSA()) try{ HSAudio.swim(); }catch(e){}
    if(Math.random()<.75) lkSpray(P.x+Math.sin(P.h)*1.3,WATER_Y+.02,P.z+Math.cos(P.h)*1.3,3,.8,1.8); }
}
function lkNearLand(){ for(let k=0;k<8;k++){ const a=P.h+k*Math.PI/4, t=lkClimbFrom(Math.sin(a),Math.cos(a)); if(t&&hyp(t[0]-P.x,t[1]-P.z)<3.6) return t; } return null; }
function lkBoatNear(r){ let best=null,bd=r; for(const v of LK_CUST){ if(!v.s.boat||v.wrecked||v.sinkT>=0) continue; const d=hyp(v.pos.x-P.x,v.pos.z-P.z); if(d<bd){ bd=d; best=v; } } return best; }

// ================= the Tower: lobby, glass elevator, lookout deck, LedgeWalk, Sharpshooter =================
const lkShaftR=y=>3.2-(y-40)/200*1.4, lkLiftZ=y=>LK_TZ-(lkShaftR(y)+1.0);
const LK_POLAR=(a,r)=>[LK_TX+Math.sin(a)*r,LK_TZ+Math.cos(a)*r];
const LK_ST={lift:{a:Math.PI,r:8.6,t:'elevator'},ledge:{a:0,r:8.6,t:'ledge'},snipe:{a:-Math.PI/2,r:8.6,t:'snipe'}};
for(const k in LK_ST){ const s=LK_ST[k]; [s.x,s.z]=LK_POLAR(s.a,s.r); }
const LK_SPOTS=[Math.PI/3,Math.PI,Math.PI*5/3]; // where to lean out on the ledge
const LK_PROPS=[]; // little round obstacles on the deck (telescopes, benches)
const LK_MARK=[]; // glowing floor rings that pulse
let LK_LIFT=null, LK_HARN=null;
{
  const glass=new THREE.MeshPhongMaterial({color:'#9fc3d8',transparent:true,opacity:.32,shininess:120,specular:0xffffff,side:THREE.DoubleSide,depthWrite:false});
  const frame=lam('#2c3440'), conc=lam('#a19c94'), steel=lam('#5a5d63'), gold=new THREE.MeshBasicMaterial({color:'#ffc23d',transparent:true,opacity:.85,depthWrite:false}), orange=lam('#ff7a1a');
  const ring=(r0,r1,y,mat,a0,al)=>{ const g=new THREE.RingGeometry(r0,r1,56,1,a0==null?0:a0-Math.PI/2,al==null?TAU:al); g.rotateX(-Math.PI/2); const m=new THREE.Mesh(g,mat); m.position.set(LK_TX,y,LK_TZ); m.receiveShadow=true; scene.add(m); return m; };
  const marker=(x,z,y,r)=>{ const g=new THREE.RingGeometry(r*.78,r,32); g.rotateX(-Math.PI/2); const m=new THREE.Mesh(g,gold); m.position.set(x,y+.04,z); scene.add(m); LK_MARK.push(m); return m; };
  // the lobby kiosk on the north side of the base
  const kz=LK_TZ-14, kiosk=new THREE.Mesh(new THREE.BoxGeometry(12,4.4,5),glass); kiosk.position.set(LK_TX,2.2,kz); scene.add(kiosk);
  for(const [x,z,w,h,d] of [[0,0,12.2,.35,5.2],[-6,0,.3,4.4,5.1],[6,0,.3,4.4,5.1],[-2,-2.5,.2,4.4,.2],[2,-2.5,.2,4.4,.2]]) lkAdd(scene,new THREE.BoxGeometry(w,h,d),frame,LK_TX+x,(h<1?4.4:h/2),kz+z);
  addCollider(LK_TX-6,LK_TX+6,kz-2.5,kz+2.5,4.6);
  const sign=new THREE.Mesh(new THREE.PlaneGeometry(10,1.1),new THREE.MeshBasicMaterial({map:canvasTex(512,56,(x)=>{ x.fillStyle='#15161a'; x.fillRect(0,0,512,56); x.fillStyle='#ffc23d'; x.textAlign='center'; x.font='34px Anton, Impact, sans-serif'; x.fillText('THE TOWER  ·  LOOKOUT ELEVATORS  ·  $38',256,41,500); })}));
  sign.position.set(LK_TX,5.3,kz-2.62); sign.rotation.y=Math.PI; scene.add(sign);
  const door=new THREE.Mesh(new THREE.PlaneGeometry(2.2,2.8),new THREE.MeshBasicMaterial({color:'#ffd27a'})); door.position.set(LK_TX,1.4,kz-2.53); door.rotation.y=Math.PI; scene.add(door);
  marker(LK_LOB.x,LK_LOB.z,.02,1.1);
  // the glass elevator on the north face of the shaft, and its rail
  LK_LIFT=new THREE.Group(); scene.add(LK_LIFT);
  lkAdd(LK_LIFT,new THREE.BoxGeometry(1.8,.18,1.6),frame,0,0,0); lkAdd(LK_LIFT,new THREE.BoxGeometry(1.8,.18,1.6),frame,0,2.5,0);
  const cg=new THREE.Mesh(new THREE.BoxGeometry(1.76,2.4,1.56),glass); cg.position.y=1.25; LK_LIFT.add(cg);
  for(const sx of [-1,1]) for(const sz of [-1,1]) lkAdd(LK_LIFT,new THREE.BoxGeometry(.08,2.5,.08),frame,sx*.86,1.25,sz*.76,false);
  const lamp=new THREE.Mesh(new THREE.BoxGeometry(1.2,.06,.9),new THREE.MeshBasicMaterial({color:'#fff4cc'})); lamp.position.y=2.38; LK_LIFT.add(lamp);
  { const y0=42,y1=LK_DECK, z0=LK_TZ-lkShaftR(y0)-.06, z1=LK_TZ-lkShaftR(y1)-.06, rail=new THREE.Mesh(new THREE.BoxGeometry(.5,y1-y0,.12),frame); rail.position.set(LK_TX,(y0+y1)/2,(z0+z1)/2); rail.rotation.x=Math.atan2(z1-z0,y1-y0); scene.add(rail); }
  LK_LIFT.position.set(LK_TX,42,lkLiftZ(42));
  // the deck: concrete ring with a glass floor to the east, an outer glass railing, the glass wall of the lobby inside
  ring(7.45,13.4,LK_DECK+.02,conc,Math.PI/2+.38,TAU-.76); ring(7.45,13.4,LK_DECK-.7,conc,Math.PI/2+.38,TAU-.76).rotation.x=Math.PI;
  ring(7.45,13.4,LK_DECK+.02,glass,Math.PI/2-.38,.76);
  { const e=new THREE.Mesh(new THREE.CylinderGeometry(13.4,13.4,.72,56,1,true),conc); e.position.set(LK_TX,LK_DECK-.34,LK_TZ); scene.add(e);
    const w=new THREE.Mesh(new THREE.CylinderGeometry(7.45,7.45,10.6,32,1,true),glass); w.position.set(LK_TX,LK_DECK+5.3,LK_TZ); scene.add(w);
    const lobby=new THREE.Mesh(new THREE.CylinderGeometry(7.3,7.3,.1,32),lam('#d8d2c6')); lobby.position.set(LK_TX,LK_DECK+.04,LK_TZ); scene.add(lobby);
    const rail=new THREE.Mesh(new THREE.CylinderGeometry(13.1,13.1,1.15,56,1,true),glass); rail.position.set(LK_TX,LK_DECK+.6,LK_TZ); scene.add(rail);
    const top=new THREE.Mesh(new THREE.TorusGeometry(13.1,.05,4,72).rotateX(Math.PI/2),steel); top.position.set(LK_TX,LK_DECK+1.18,LK_TZ); scene.add(top);
    const posts=[], mull=[]; for(let k=0;k<32;k++){ const a=k/32*TAU; posts.push(new THREE.BoxGeometry(.06,1.2,.06).translate(LK_TX+Math.sin(a)*13.1,LK_DECK+.6,LK_TZ+Math.cos(a)*13.1)); }
    for(let k=0;k<16;k++){ const a=(k+.5)/16*TAU; mull.push(new THREE.BoxGeometry(.1,10.6,.1).translate(LK_TX+Math.sin(a)*7.45,LK_DECK+5.3,LK_TZ+Math.cos(a)*7.45)); }
    scene.add(new THREE.Mesh(mergeGeos(posts),steel)); scene.add(new THREE.Mesh(mergeGeos(mull),frame)); }
  // telescopes and benches
  for(const a of [Math.PI/4,-Math.PI/4,Math.PI*3/4,-Math.PI*3/4]){ const [x,z]=LK_POLAR(a,12.25);
    lkAdd(scene,new THREE.CylinderGeometry(.09,.12,1.1,8),steel,x,LK_DECK+.55,z); const sc=lkAdd(scene,new THREE.CylinderGeometry(.16,.2,.75,10),lam('#2f6fb3'),x,LK_DECK+1.2,z); sc.rotation.set(Math.PI/2-.25,a,0,'YXZ');
    LK_PROPS.push({x,z,r:.3}); const [bx,bz]=LK_POLAR(a+.35,9.2), b=lkAdd(scene,new THREE.BoxGeometry(1.8,.45,.55),lam('#6b4a2f'),bx,LK_DECK+.25,bz); b.rotation.y=a+.35+Math.PI/2; LK_PROPS.push({x:bx,z:bz,r:.75}); }
  // the stations: elevator doors (north), the LedgeWalk desk (south), the Sharpshooter counter (west)
  const st=(S,txt,col)=>{ const [x,z]=LK_POLAR(S.a,7.52), p=new THREE.Mesh(new THREE.PlaneGeometry(2.4,.5),new THREE.MeshBasicMaterial({map:canvasTex(256,52,(c)=>{ c.fillStyle='#15161a'; c.fillRect(0,0,256,52); c.fillStyle=col; c.textAlign='center'; c.font='30px Anton, Impact, sans-serif'; c.fillText(txt,128,38,244); })}));
    p.position.set(x,LK_DECK+2.9,z); p.rotation.y=S.a; scene.add(p); const q=p.clone(); q.rotation.y=S.a+Math.PI; scene.add(q); marker(S.x,S.z,LK_DECK,.8); }; // two one-sided faces: reads right from either side
  st(LK_ST.lift,'ELEVATOR · DOWN','#ffd27a'); st(LK_ST.ledge,'LEDGEWALK','#ff9a3d'); st(LK_ST.snipe,'SHARPSHOOTER','#ff5a4a');
  { const [x,z]=LK_POLAR(Math.PI,7.5), d=new THREE.Mesh(new THREE.PlaneGeometry(1.9,2.6),new THREE.MeshBasicMaterial({color:'#c9b98f'})); d.position.set(x,LK_DECK+1.3,z); d.rotation.y=Math.PI; scene.add(d); }
  for(let k=0;k<3;k++){ const [x,z]=LK_POLAR(LK_ST.ledge.a+(k-1)*.22,8.0), h=lkAdd(scene,new THREE.BoxGeometry(.5,.8,.25),orange,x,LK_DECK+1.4,z); h.rotation.y=LK_ST.ledge.a; LK_PROPS.push({x,z,r:.3}); }
  { const [x,z]=LK_POLAR(LK_ST.snipe.a,7.95), c=lkAdd(scene,new THREE.BoxGeometry(1.6,1.0,.6),steel,x,LK_DECK+.5,z); c.rotation.y=LK_ST.snipe.a; const r=lkAdd(scene,new THREE.BoxGeometry(.12,.12,1.3),lam('#2a2c30'),x,LK_DECK+1.08,z); r.rotation.y=LK_ST.snipe.a+Math.PI/2; for(const d of [-.05,.05]){ const [qx,qz]=LK_POLAR(LK_ST.snipe.a+d,8.0); LK_PROPS.push({x:qx,z:qz,r:.4}); } }
  // the LedgeWalk ledge on the roof of the pod: grating, the overhead rail, the orange lean marks
  ring(9.5,11.6,LK_EDGE-.02,lam('#45484e'));
  { const e=new THREE.Mesh(new THREE.CylinderGeometry(11.6,11.6,.3,56,1,true),steel); e.position.set(LK_TX,LK_EDGE-.17,LK_TZ); scene.add(e);
    const rl=new THREE.Mesh(new THREE.TorusGeometry(10.9,.07,6,80).rotateX(Math.PI/2),lam('#d9d4ca')); rl.position.set(LK_TX,LK_EDGE+3.95,LK_TZ); scene.add(rl);
    const ps=[]; for(let k=0;k<12;k++){ const a=(k+.5)/12*TAU, s=Math.sin(a), c=Math.cos(a);
      ps.push(new THREE.BoxGeometry(.12,4.1,.12).translate(LK_TX+s*9.65,LK_EDGE+2.05,LK_TZ+c*9.65)); const arm=new THREE.BoxGeometry(.1,.1,1.35); arm.rotateY(a); arm.translate(LK_TX+s*10.28,LK_EDGE+4.05,LK_TZ+c*10.28); ps.push(arm); }
    scene.add(new THREE.Mesh(mergeGeos(ps),lam('#d9d4ca'))); }
  for(const a of LK_SPOTS){ const g=new THREE.RingGeometry(.0,.62,18); g.rotateX(-Math.PI/2); const m=new THREE.Mesh(g,new THREE.MeshBasicMaterial({color:'#ff7a1a',transparent:true,opacity:.85,depthWrite:false})); const [x,z]=LK_POLAR(a,10.85); m.position.set(x,LK_EDGE+.03,z); scene.add(m); }
  // the harness: an orange vest on Dev and a line up to the rail
  LK_HARN=new THREE.Group(); LK_HARN.visible=false; dev.g.add(LK_HARN);
  lkAdd(LK_HARN,new THREE.BoxGeometry(.68,.5,.42),orange,0,1.28,0,false);
  const line=new THREE.Mesh(new THREE.CylinderGeometry(.025,.025,2.55,5),lam('#1b1c1f')); line.position.set(0,2.85,-.12); LK_HARN.add(line);
}
function lkLiftSet(y){ LAK.liftY=y; LK_LIFT.position.set(LK_TX,y,lkLiftZ(y)); if(P.zone==='lift'){ P.x=LK_TX; P.z=lkLiftZ(y); P.yo=y+.1; } }
function lkToDeck(){ P.zone='deck'; P.yo=LK_DECK; const [x,z]=LK_POLAR(Math.PI,8.9); P.x=x; P.z=z; P.h=Math.PI; camA=P.h; dev.g.visible=true; P.hideDev=false; lkLiftSet(LK_DECK); }
function lkToStreet(){ P.zone=null; P.yo=null; P.x=LK_TX; P.z=LK_TZ-19.8; P.h=Math.PI; camA=P.h; dev.g.visible=true; P.hideDev=false; lkLiftSet(42); }
function lkRideUp(){
  if(WA.stars>0){ say('Attendant','Not with the cops on you, friend.'); return; }
  if(P.cash<38){ say('Attendant','Tickets are $38. Come back with cash.'); return; }
  P.cash-=38; chime(); P.aiming=false; P.aimHit=null;
  cutscene([
    {d:3.6,from:[LK_TX+34,6,LK_TZ-46],to:[LK_TX+27,24,LK_TZ-39],look:()=>[LK_TX,LAK.liftY+1,LK_LIFT.position.z],fov:48,who:'Attendant',text:'Fifty-eight seconds to the top. Your ears might pop.',linear:true,
      start(){ P.zone='lift'; P.h=Math.PI; lkLiftSet(42); dev.g.visible=true; }, at(k){ lkLiftSet(42+38*k); }},
    {d:3.8,from:()=>[LK_TX+2.6,LAK.liftY+2.4,LK_LIFT.position.z-2.6],look:()=>[LK_TX+14,LAK.liftY-60,LK_LIFT.position.z-80],fov:60,who:'Dev',text:"Don't look down. ...Okay. I looked down.",linear:true,
      at(k){ lkLiftSet(80+70*k); }},
    {d:2.8,from:[LK_TX+5.2,LK_DECK+2.4,LK_TZ-13.4],to:[LK_TX+3.8,LK_DECK+2.0,LK_TZ-12.6],look:()=>[P.x,LK_DECK+1.3,P.z],fov:50,
      start(){ lkToDeck(); if(HSA()) try{ HSAudio.transit('elevator_ding',null); }catch(e){} else ding(); }}
  ],()=>{ if(P.zone!=='deck') lkToDeck(); banner('The Lookout','160 m up. LedgeWalk to the south, Sharpshooter to the west, the elevator down is behind you.','gold'); });
}
function lkRideDown(){
  if(LAK.snipe) lkSnipeEnd();
  P.aiming=false; P.aimHit=null;
  cutscene([
    {d:3,from:()=>[LK_TX+3.4,LAK.liftY+3,LK_LIFT.position.z-4.4],look:()=>[LK_TX,LAK.liftY+1.2,LK_LIFT.position.z],fov:52,who:'Dev',text:'Going down. Slower than I came up, hopefully.',linear:true,
      start(){ P.zone='lift'; P.h=Math.PI; lkLiftSet(LK_DECK); }, at(k){ lkLiftSet(LK_DECK-70*k); }},
    {d:2.6,from:[LK_TX+30,5,LK_TZ-44],to:[LK_TX+22,3,LK_TZ-36],look:()=>[LK_TX,LAK.liftY+1,LK_LIFT.position.z],fov:46,linear:true,
      at(k){ lkLiftSet(90-48*k); }, end(){ lkToStreet(); }}
  ],()=>{ if(P.zone) lkToStreet(); });
}
function lkDeckClamp(){
  const dx=P.x-LK_TX, dz=P.z-LK_TZ, r=hyp(dx,dz)||1, rc=clamp(r,8.0,12.55); if(rc!==r){ P.x=LK_TX+dx/r*rc; P.z=LK_TZ+dz/r*rc; }
  for(const o of LK_PROPS){ const ex=P.x-o.x, ez=P.z-o.z, d=hyp(ex,ez), m=o.r+.35; if(d<m&&d>1e-4){ P.x=o.x+ex/d*m; P.z=o.z+ez/d*m; } }
}
function lkStation(){ if(P.zone!=='deck') return null; for(const k in LK_ST){ const s=LK_ST[k]; if(hyp(s.x-P.x,s.z-P.z)<1.9) return k; } return null; }

// ---- the LedgeWalk: clipped to a rail, the full lap around the roof of the pod, lean back at three marks ----
function lkEdgeStart(){
  if(LAK.snipe) lkSnipeEnd();
  fadeThen(()=>{ P.zone='edge'; P.yo=LK_EDGE; const a=0; [P.x,P.z]=LK_POLAR(a,10.8); P.h=Math.PI/2; camA=P.h; P.aiming=false; P.aimHit=null; setWeapon('fists');
    LAK.edge={a,prog:0,done:[false,false,false],hold:0}; LAK.lean=0; LK_HARN.visible=true;
    banner('LedgeWalk',`Walk the full lap. At each orange mark, hold ${KEYL[inputMode].aim} to lean back over the city. ${KEYL[inputMode].use} unclips you.`,'gold'); },1);
}
// the Tower's prizes pay once every 20 minutes of play (online: of online play, kept with the character); runs in between are practice
const PRZ={}, PRZMIN=20;
function prizeLeft(k){ const on=ONL.on&&ONL.op, now=on?ONL.op.play:time, last=on?(ONL.op.prz||{})[k]:PRZ[k]; return last==null?0:Math.max(0,last+PRZMIN*60-now); }
function prizeTake(k){ const on=ONL.on&&ONL.op, now=on?ONL.op.play:time; if(on){ (ONL.op.prz||(ONL.op.prz={}))[k]=now; } else PRZ[k]=now; }
function prizePay(n,why){ if(ONL.on) onlPay(n,why,Math.round(n/20)); else { P.cash+=n; chime(); } }
function lkEdgeEnd(reward){
  fadeThen(()=>{ P.zone='deck'; P.yo=LK_DECK; const S=LK_ST.ledge; [P.x,P.z]=LK_POLAR(S.a,9.4); P.h=S.a; camA=P.h; P.bodyX=0; LAK.lean=0; LAK.edge=null; LK_HARN.visible=false; animLimbs(dev,0,0);
    if(reward){ const w=prizeLeft('ledge'); if(w>0) banner('LedgeWalk complete',`Nerves of steel. Practice lap: the $${reward} prize is back in ${mmss2(w)}.`,'gold'); else { prizeTake('ledge'); prizePay(reward,'LedgeWalk'); banner('LedgeWalk complete',`+$${reward} · nerves of steel`,'gold'); } } },1);
}
function lkEdgeSpot(a){ for(let k=0;k<3;k++) if(Math.abs(angDiff(a,LK_SPOTS[k]))<.2) return k; return -1; }
function lkEdge(dt){
  const E=LAK.edge; if(!E||FADE.t>=0) return; const pad=PAD.on; P.aiming=false; P.aimHit=null;
  const a=Math.atan2(P.x-LK_TX,P.z-LK_TZ), spot=lkEdgeSpot(a), leanKey=(pad&&PAD.lt>.35)||!!keys.KeyK;
  if(leanKey){ const at=spot>=0&&!E.done[spot]; // he leans back wherever you hold it; only at an orange mark you haven't done yet does it count
    LAK.lean=Math.min(1,LAK.lean+dt*1.6); if(at) E.hold+=dt; else E.hold=Math.max(0,E.hold-dt*2); P.h+=angDiff(P.h,Math.atan2(LK_TX-P.x,LK_TZ-P.z))*Math.min(1,dt*6);
    P.bodyX=-.55*LAK.lean; dev.AL.rotation.x=dev.AR.rotation.x=-1.25*LAK.lean; dev.L.rotation.x=dev.R.rotation.x=0; P.moving=false;
    if(at&&E.hold>=3){ E.done[spot]=true; E.hold=0; chime(); rumble(.4,.4,150); const n=E.done.filter(Boolean).length; toast(`Leaned out over the city: ${n}/3`,'gold'); }
    return; }
  E.hold=Math.max(0,E.hold-dt*2); LAK.lean=Math.max(0,LAK.lean-dt*2.2); P.bodyX=-.55*LAK.lean; if(LAK.lean>.05) return;
  // the ledge is a ring, so walking is one-dimensional: any push along the ring walks you round it, and the camera turns with you
  const up=keys.KeyW||keys.ArrowUp, dn=keys.KeyS||keys.ArrowDown, Tx=Math.cos(a), Tz=-Math.sin(a); let s=0;
  if(pad&&(PAD.lx||PAD.ly)){ const fx=Math.sin(camA), fz=Math.cos(camA), mx=-fx*PAD.ly-fz*PAD.lx, mz=-fz*PAD.ly+fx*PAD.lx; s=clamp((mx*Tx+mz*Tz)*1.3,-1,1); if(Math.abs(s)<.2) s=0; }
  else { const fw=Math.sin(P.h)*Tx+Math.cos(P.h)*Tz>=0?1:-1, rgt=-Math.cos(camA)*Tx+Math.sin(camA)*Tz>=0?1:-1, lf=keys.KeyA||keys.ArrowLeft, rt=keys.KeyD||keys.ArrowRight;
    if(up) s=fw; else if(dn) s=-fw*.7; else if(rt) s=rgt; else if(lf) s=-rgt; } // W walks on, S backs up, A/D sidestep along the ledge
  const sp=2.3*Math.abs(s), da=s*2.3*dt/10.8, a2=a+da; [P.x,P.z]=LK_POLAR(a2,10.8);
  if(s){ P.h+=angDiff(P.h,a2+(s>0?Math.PI/2:-Math.PI/2))*Math.min(1,dt*10); camA+=da; }
  E.prog+=da; E.a=a2;
  P.moving=false; P.ph+=sp*dt*1.9; animLimbs(dev,P.ph,sp>0?Math.min(1,sp/7):0);
  if(Math.abs(E.prog)>=TAU-.1){ if(E.done.every(Boolean)) lkEdgeEnd(500); else if(!E.warned){ E.warned=true; toast('Full lap! Now lean back at the orange marks you skipped.','gold'); } }
}

// ---- the Sharpshooter: twelve bullseyes on rooftops around the city, 75 seconds ----
const LK_TG=[], LK_TGG=new THREE.CylinderGeometry(2.1,2.1,.22,24), LK_TGRIM=lam('#f4f1ea'), LK_POSTG=new THREE.BoxGeometry(.25,1,.25), LK_BALG=new THREE.SphereGeometry(2.6,14,10);
let LK_BULL=null, LK_TCAND=null;
const LK_SPLASHHIT={onHit(r){ lkSplash(r.x,r.z,false); }}; // a round that lands in the lake
function lkTargets(){
  if(!LK_BULL) LK_BULL=new THREE.MeshBasicMaterial({map:canvasTex(128,128,(x)=>{ const c=['#d7262e','#f4f1ea']; for(let k=0;k<5;k++){ x.fillStyle=c[k%2]; x.beginPath(); x.arc(64,64,62-k*12.4,0,TAU); x.fill(); } })});
  if(!LK_TCAND){ LK_TCAND=[]; const seen=new Set(); for(const arr of COL.values()) for(const b of arr){ if(seen.has(b)) continue; seen.add(b);
      if(b.see||b.tower||b.h<8||b.h>150||b.maxx-b.minx<5||b.maxz-b.minz<5) continue; const cx=(b.minx+b.maxx)/2, cz=(b.minz+b.maxz)/2, d=hyp(cx-LK_TX,cz-LK_TZ); if(d<80||d>380) continue; LK_TCAND.push({x:cx,z:cz,h:b.h,d}); } }
  const los=(x,y,z)=>{ const a=Math.atan2(x-LK_TX,z-LK_TZ), [ox,oz]=LK_POLAR(a,12.8); return segHit(ox,oz,x,z,LK_DECK+1.5,y)>.985; };
  const pickd=[], buckets=new Set(), cand=LK_TCAND.slice().sort(()=>Math.random()-.5);
  for(const c of cand){ if(pickd.length>=12) break; const b=Math.floor((Math.atan2(c.x-LK_TX,c.z-LK_TZ)+Math.PI)/(TAU/12))%12; if(buckets.has(b)) continue; if(!los(c.x,c.h+2.6,c.z)) continue; buckets.add(b); pickd.push({x:c.x,y:c.h+2.6,z:c.z,base:c.h}); }
  for(const c of cand){ if(pickd.length>=12) break; if(pickd.some(p=>hyp(p.x-c.x,p.z-c.z)<40)) continue; if(!los(c.x,c.h+2.6,c.z)) continue; pickd.push({x:c.x,y:c.h+2.6,z:c.z,base:c.h}); }
  for(let tries=0;pickd.length<12&&tries<80;tries++){ const a=Math.random()*TAU, d=rnd(110,300), x=LK_TX+Math.sin(a)*d, z=LK_TZ+Math.cos(a)*d, y=rnd(45,85); // balloons
    if(pickd.some(p=>hyp(p.x-x,p.z-z)<40)||!los(x,y,z)) continue; pickd.push({x,y,z,base:-1}); }
  for(let k=0;k<pickd.length;k++){ let T=LK_TG[k]; const p=pickd[k];
    if(!T){ T={disc:new THREE.Mesh(LK_TGG,[LK_TGRIM,LK_BULL,LK_BULL]),post:new THREE.Mesh(LK_POSTG,lam('#5a5d63')),ball:new THREE.Mesh(LK_BALG,lam('#d7262e')),r:2.3,live:false,onHit:lkTargetHit};
      scene.add(T.disc,T.post,T.ball); LK_TG.push(T); }
    T.x=p.x; T.y=p.y; T.z=p.z; T.live=true; T.disc.position.set(p.x,p.y,p.z);
    const dx=LK_TX-p.x, dy=LK_DECK+1.5-p.y, dz=LK_TZ-p.z, l=hyp(dx,dy,dz); T.disc.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),new THREE.Vector3(dx/l,dy/l,dz/l));
    T.disc.visible=true; T.post.visible=p.base>=0; T.ball.visible=p.base<0;
    if(p.base>=0){ const h=p.y-2-p.base; T.post.scale.set(1,h,1); T.post.position.set(p.x,p.base+h/2,p.z); } else T.ball.position.set(p.x,p.y+3.4,p.z); }
  for(let k=pickd.length;k<LK_TG.length;k++){ const T=LK_TG[k]; T.live=false; T.disc.visible=T.post.visible=T.ball.visible=false; }
  return pickd.length;
}
function lkTargetHit(r){ const S=LAK.snipe; if(!S||!this.live) return; this.live=false; this.disc.visible=this.post.visible=false; if(this.ball.visible){ this.ball.visible=false; lkSpray(this.x,this.y,this.z,8,3,3); }
  flash(this.x,this.y,this.z,1.6,'#ffffff',.14); S.hits++; const bull=this.lastC<.62; if(bull) S.bulls++; chime(); rumble(.3,.3,90);
  toast(`Target ${S.hits}/${S.n}${bull?' · BULLSEYE':''}`,'gold'); if(S.hits>=S.n) lkSnipeEnd(); }
function lkSnipeStart(){
  const n=lkTargets(), w=prizeLeft('snipe'); LAK.had=!!P.owned.sniper; LAK.hadAmmo=P.ammo.sniper|0; LAK.hadW=P.weapon; P.owned.sniper=true; P.ammo.sniper=Math.max(0,P.ammo.sniper)+20; setWeapon('sniper'); hudT=0;
  LAK.snipe={t:75,hits:0,bulls:0,n,prize:!w};
  banner('Sharpshooter',`Hit ${n} targets on rooftops around the city in 75 seconds. `+tipScope()+(w?` Practice round: the prize is back in ${mmss2(w)}.`:''),'gold');
}
function lkSnipeEnd(){
  const S=LAK.snipe; if(!S) return; LAK.snipe=null;
  const all=S.hits>=S.n, won=S.hits*200+S.bulls*75+(all?1000+Math.round(S.t)*15:0), pay=S.prize?won:0; if(pay){ prizeTake('snipe'); prizePay(pay,'Sharpshooter'); }
  // online, the range's rifle stays at the range (the sniper rifle is a rank 15 unlock); in the story you keep it
  const keep=!ONL.on||LAK.had; if(keep) P.ammo.sniper=ONL.on?LAK.hadAmmo:Math.max(P.ammo.sniper,12); else { P.owned.sniper=false; P.ammo.sniper=LAK.hadAmmo; setWeapon(P.owned[LAK.hadW]&&LAK.hadW!=='sniper'?LAK.hadW:'fists'); } hudT=0;
  for(const T of LK_TG){ T.live=false; T.disc.visible=T.post.visible=T.ball.visible=false; }
  banner(all?'Perfect round':'Time',`${S.hits}/${S.n} targets${S.bulls?` · ${S.bulls} bullseye${S.bulls>1?'s':''}`:''} · ${S.prize?'+$'+pay:'practice round, no prize'}.${keep&&!ONL.on?' Keep the rifle.':''}`,'gold');
}

// ================= input for aircraft =================
// what to press to go up: Punch (Space) or Jump on the keyboard; RT or Jump in a helicopter, the stick or Jump in a plane, whatever you set them to in Controls
function lkUp(pad,plane){ const K=KEYL[pad?'pad':'kb']; if(pad) return (plane?'Stick back':'RT')+(K.jump&&K.jump!=='—'?' or '+K.jump:'');
  return K.jump&&K.jump!==K.punch&&K.jump!=='—'?K.punch+' or '+K.jump:K.punch; }
function lkAirInput(dt){
  const v=P.car, C=LAK.ctl, pad=PAD.on, k=keys, sh=k.ShiftLeft||k.ShiftRight;
  P.aiming=false; P.dbAim=false; P.aimHit=null;
  const up=!!(k.KeyX||(pad&&!v.s.jet&&typeof vxPadDown==='function'&&vxPadDown(2))); // the Jump control lifts you too (in a fighter jet the Jump button fires missiles)
  C.yaw=clamp((k.KeyE?1:0)-(k.KeyQ?1:0)+(pad?(PAD.rb?1:0)-(PAD.lb?1:0):0),-1,1); // rudder / yaw: LB RB on the controller, Q E on the keyboard (+ = nose right)
  if(v.s.air==='heli'){
    C.up=clamp((k.Space||up?1:0)-(sh?1:0)+(pad?PAD.rt-PAD.lt:0),-1,1);
    C.fwd=clamp((k.KeyW||k.ArrowUp?1:0)-(k.KeyS||k.ArrowDown?1:0)-(pad?PAD.ly:0),-1,1);
    C.turn=clamp((k.KeyA||k.ArrowLeft?1:0)-(k.KeyD||k.ArrowRight?1:0)-(pad?PAD.lx:0),-1,1);
    C.yaw=-C.yaw; // the heli's turn axis is + = left
    C.thr=Math.max(0,C.up); P.in.thr=v.rpm*.6+Math.abs(C.up)*.4;
  } else {
    const kt=(k.KeyW?1:0)-(k.KeyS?1:0); v.lever=clamp((v.lever||0)+kt*(kt>0?.7:1.1)*dt,0,1); // keyboard: W/S move a throttle lever that stays where you leave it
    C.thr=clamp(Math.max(v.lever,pad?PAD.rt:0),0,1); C.brake=clamp((k.KeyS&&v.lever<=.001?1:0)+(pad?PAD.lt:0),0,1); // S at idle (or LT) brakes
    C.pitch=clamp((k.Space||k.ArrowDown||up?1:0)-(sh||k.ArrowUp?1:0)+(pad?PAD.ly:0),-1,1);   // stick pulled back (down) = climb
    C.roll=clamp((k.KeyD||k.ArrowRight?1:0)-(k.KeyA||k.ArrowLeft?1:0)+(pad?PAD.lx:0),-1,1);
    P.in.thr=v.thrS!=null?v.thrS:C.thr;
  }
  P.in.st=0; P.in.hb=false;
}
// engine voices: the sound module plays v.s.snd ('boat' / 'heli' / 'plane' / 'jet') with P.in.thr as the throttle

// ================= respawning boats and aircraft =================
function lkResetVehicle(v){
  repair(v); v.tire=[0,0,0,0]; v.sink=0; v.sinkT=-1; v.sunk=false; v.stolen=false; v.mesh.visible=true; v.crashT=undefined;
  v.pos.set(v.home.x,v.s.boat?LK_BOATY:0,v.home.z); v.h=v.home.h; v.vx=v.vz=v.vy=0; v.spd=0; v.rpm=0; v.pitch=v.roll=0; v.yawRate=0; v.air=false; v.awayT=0;
  v.mesh.rotation.set(0,v.h,0);
  if(v.loop){ v.driver=true; v.ai='loop'; v.role='boatai'; v.wi=v.home.wi; dressFor(v); } else { v.driver=false; v.role='parked'; }
}
function lkRespawnTick(){
  const pp=playerPos();
  for(const v of LK_CUST){ if(v.isPlayer||v.busy){ v.awayT=0; continue; } // (busy: it belongs to a mission)
    const atHome=hyp(v.pos.x-v.home.x,v.pos.z-v.home.z)<3, bad=v.wrecked||v.sunk||(v.loop?!v.driver:!atHome);
    if(!bad){ v.awayT=0; continue; } v.awayT+=1;
    if(v.awayT>20&&(v.sunk||hyp(v.pos.x-pp.x,v.pos.z-pp.z)>120)&&hyp(v.home.x-pp.x,v.home.z-pp.z)>40) lkResetVehicle(v); } // a fresh one is waiting at home once the old one is gone or far away
  for(const v of vehicles){ if(!v.sink||v.isPlayer||v.s.custom||!v.sunk||time-(v.sinkAt||0)<15) continue; // cars at the bottom of the lake get fished out
    if(v.dev){ repair(v); v.sink=0; v.sunk=false; v.pos.set(CAR0.x,0,CAR0.z); v.h=-Math.PI/2; v.mesh.rotation.set(0,v.h,0); v.vx=v.vz=v.vy=0; toast('Your car got fished out of the lake. It is back on Front St.','gold'); }
    else if(v.role==='crew') removeVehicle(v);
    else { repair(v); v.sink=0; v.sunk=false; v.out=false; if(v.role!=='cop') v.role='traffic'; placeOnRoad(v,pp.x,pp.z,140,230); v.mesh.rotation.set(0,v.h,0); } }
}

// ================= the module =================
mod({
  use(){
    if(state!=='play') return false;
    const c=P.car;
    if(P.mode==='car'&&c){ if(c.sink&&!c.s.custom){ lkBail(c); return true; } if(c.s.custom){ if(c.s.air&&keys.KeyE&&!c.wrecked&&c.sinkT<0&&(c.air||hyp(c.vx,c.vz)>1.5)) return true; lkExit(c); return true; } return false; }
    if(P.mode!=='foot'||P.fly) return false;
    if(P.zone==='deck'){ const k=lkStation();
      if(k==='lift') lkRideDown(); else if(k==='ledge') lkEdgeStart();
      else if(k==='snipe'){ if(LAK.snipe) toast('Already running. Shoot!',''); else lkSnipeStart(); }
      return true; }
    if(P.zone==='edge'){ if(LAK.edge) lkEdgeEnd(0); return true; }
    if(P.zone==='lift') return true;
    if(P.zone) return false;
    if(LAK.dive||LAK.climb) return true;
    if(P.wet){ const b=lkBoatNear(4.2); if(b){ lkEnter(b); return true; } const t=lkNearLand(); if(t) lkClimbStart(t); return true; }
    if(hyp(LK_LOB.x-P.x,LK_LOB.z-P.z)<2.2){ lkRideUp(); return true; }
    const v=lkNearest(); if(v&&v.s.custom){ lkEnter(v); return true; }
    return false;
  },
  control(dt){
    if(P.mode==='foot'){
      if(P.zone==='edge'){ lkEdge(dt); return true; }
      if(P.zone==='lift') return true;
      if(P.zone) return null;
      if(P.fly) return null;
      if(LAK.dive){ lkDiveStep(dt); return true; }
      if(LAK.climb){ lkClimbStep(dt); return true; }
      if(P.wet){ lkSwim(dt); return true; }
      return null; }
    if(P.mode==='car'&&P.car&&P.car.s.air){ lkAirInput(dt); return true; }
    return null;
  },
  constrain(){
    if(P.zone==='deck'){ lkDeckClamp(); return true; }
    if(P.zone) return null;
    if(P.mode==='foot'&&!P.wet&&!P.fly&&!isLand(P.x,P.z)) lkDive(); // stepped off the quay, a pier or a beach: in you go
    return null;
  },
  vehicle(v,dt){
    if(v.sink&&!v.s.custom){ lkSinkCar(v,dt); return true; }
    if(v.s.boat) lkBoat(v,dt); else if(v.s.air==='heli') lkHeli(v,dt); else if(v.s.air) lkPlane(v,dt);
    return true;
  },
  eject(v){ if(!v.s.custom) return false; if(v.s.boat){ const lx=Math.cos(v.h), lz=-Math.sin(v.h); lkThrow(v.pos.x+lx*1.6,v.pos.z+lz*1.6,lx*3+v.vx*.4,lz*3+v.vz*.4); } return true; },
  ray(R,best){
    let out=null;
    if(LAK.snipe) for(const T of LK_TG){ if(!T.live) continue;
      const ox=T.x-R.ox, oy=T.y-R.oy, oz=T.z-R.oz, b=ox*R.dx+oy*R.dy+oz*R.dz; if(b<0||b>best+T.r) continue;
      const c2=ox*ox+oy*oy+oz*oz-b*b; if(c2>T.r*T.r) continue; const t=b-Math.sqrt(T.r*T.r-c2); if(t<best&&(!out||t<out.t)){ T.lastC=Math.sqrt(c2); out={t,kind:'target',hit:T}; } }
    if(!out&&R.dy<-1e-4){ const tg=(R.oy-.03)/-R.dy; if(Math.abs(tg-best)<1e-6){ const x=R.ox+R.dx*tg, z=R.oz+R.dz*tg; if(!isLand(x,z)) out={t:best-1e-4,kind:'target',hit:LK_SPLASHHIT}; } } // into the lake: splash
    return out;
  },
  camera(dt){
    if(P.zone==='edge'&&LAK.lean>.05){ const a=Math.atan2(P.x-LK_TX,P.z-LK_TZ), ox=Math.sin(a), oz=Math.cos(a), tx=Math.cos(a), tz=-Math.sin(a), y=LK_EDGE;
      return {pos:[P.x+tx*4.8-ox*.4,y+3.8,P.z+tz*4.8-oz*.4],look:[P.x+ox*2.6,y-1.8,P.z+oz*2.6],fov:68}; }
    const v=P.car;
    if(P.mode==='car'&&v&&v.s.custom){ const sp=hyp(v.vx,v.vz,v.vy||0);
      if(v.s.air) return {tx:v.pos.x,ty:v.pos.y+(v.s.camY||1.8),tz:v.pos.z,head:v.h,dist:(v.s.camD||(v.s.air==='heli'?14:v.s.jet?17:15))+Math.min(10,sp*.12),ht:(v.s.camH||4.4)+Math.min(4,sp*.04)};
      return {tx:v.pos.x,ty:v.pos.y+1.5,tz:v.pos.z,head:v.h,dist:10.5+Math.min(6,sp*.15),ht:3.6+sp*.03}; }
    if(P.mode==='foot'&&P.wet&&!P.fly&&!P.zone) return {tx:P.x,ty:WATER_Y+1.1,tz:P.z,head:PAD.on&&inputMode!=='pad'&&(PAD.lx||PAD.ly)?camA:P.h,dist:6.2,ht:2.3}; // never chase the heading while the stick steers relative to the camera (that loop spun Dev in circles)
    if(P.mode==='foot'&&P.zone==='deck'){ // keep the camera out on the deck, not inside the pod's glass wall
      const px=P.x-LK_TX, pz=P.z-LK_TZ, tf=px*Math.sin(camA)+pz*Math.cos(camA), R=7.9; let dist=6.5;
      if(tf>0){ const disc=tf*tf-(px*px+pz*pz)+R*R; if(disc>0) dist=Math.max(1.4,Math.min(dist,tf-Math.sqrt(disc))); }
      return {tx:P.x,ty:LK_DECK+1.6,tz:P.z,head:P.h,dist,ht:2.6+(6.5-dist)*.3}; }
    return null;
  },
  hint(){
    const c=P.car;
    if(P.mode==='car'&&c){
      if(c.sink&&!c.s.custom) return btnK('use')+' bail out and swim';
      if(!c.s.custom) return '';
      if(c.wrecked||c.sinkT>=0) return btnK('use')+' bail out';
      const pad=inputMode==='pad', fresh=time-LAK.enterT<9;
      if(c.s.boat){ if(fresh) return pad?'RT throttle · LT reverse · stick steers · A hard turn':'W throttle · S reverse · A/D steer · Space hard turn';
        return hyp(c.vx,c.vz)<8&&[[2.3,0],[-2.3,0],[0,4.4]].some(([lx,lz])=>{ const q=carToWorld(c,lx,lz); return isLand(q.x,q.z); })?btnK('use')+' step onto the dock':''; }
      if(c.s.air==='heli'){ if(c.rpm<.85) return 'Rotors spinning up...';
        if(fresh) return pad?lkUp(true)+' up · LT down · left stick flies and turns · LB/RB yaw':lkUp(false)+' up · Shift down · W/S fly · A/D turn · Q/E yaw';
        return !c.air&&hyp(c.vx,c.vz)<1?btnK('use')+' get out':''; }
      if(!c.air){ const kmh=Math.abs(c.spd)*3.6, vto=c.s.vto*3.6;
        if(kmh<1.5&&!fresh) return btnK('use')+' get out · '+(pad?'RT':'W')+' throttle up';
        if(kmh<vto*.78) return fresh?(pad?'RT throttle · LT brake · left stick steers · LB/RB rudder':'W/S throttle · A/D steer · Q/E rudder'):(c.thrS<.3&&kmh>8?(pad?'Hold LT to brake':'Hold S to brake'):'Full throttle down the runway');
        return pad?'Pull the left stick back gently to lift off':'Hold '+lkUp(false)+' to lift the nose'; }
      if(fresh) return pad?(c.s.jet?'Stick back':lkUp(true,true))+' climbs · stick left/right banks · LB/RB rudder':lkUp(false)+' climbs · Shift dives · A/D bank · Q/E rudder';
      return '';
    }
    if(P.mode!=='foot'||P.fly) return '';
    if(P.zone==='edge'){ const E=LAK.edge; if(!E) return ''; const a=Math.atan2(P.x-LK_TX,P.z-LK_TZ), s=lkEdgeSpot(a), n=E.done.filter(Boolean).length, pct=Math.min(100,Math.round(Math.abs(E.prog)/TAU*100));
      if(s>=0&&!E.done[s]) return E.hold>0?`Leaning out... ${Math.max(0,3-E.hold).toFixed(1)} s`:`Hold ${btnK('aim')} to lean back over the city`;
      return `LedgeWalk · lap ${pct}% · leans ${n}/3 · ${btnK('use')} unclip`; }
    if(P.zone==='deck'){ const k=lkStation();
      if(LAK.snipe){ const S=LAK.snipe; return `Sharpshooter · ${S.hits}/${S.n} targets · ${Math.ceil(S.t)} s · hold ${btnK('aim')} to scope`; }
      if(k==='lift') return btnK('use')+' elevator down';
      if(k==='ledge'){ const w=prizeLeft('ledge'); return btnK('use')+' LedgeWalk: clip in and walk the ledge'+(w?` (practice · prize back in ${mmss2(w)})`:' (pays $500)'); }
      if(k==='snipe'){ const w=prizeLeft('snipe'); return btnK('use')+' Sharpshooter: 12 targets, 75 seconds'+(w?` (practice · prize back in ${mmss2(w)})`:''); }
      return ''; }
    if(P.zone) return '';
    if(LAK.dive||LAK.climb) return '';
    if(P.wet){ const b=lkBoatNear(4.2); if(b) return btnK('use')+(b.driver?' throw the driver overboard and take the boat':' climb into the boat');
      if(P.tired&&P.st<12) return '<b style="color:#ff6b5b">Drowning</b> · stop swimming to float';
      if(lkNearLand()) return btnK('use')+' climb out';
      return ''; }
    if(hyp(LK_LOB.x-P.x,LK_LOB.z-P.z)<2.2) return WA.stars?'Lose the cops before you buy a ticket':btnK('use')+' ride the elevator to the top · $38';
    const v=lkNearest(); if(v&&v.s.custom){ if(v.sinkT>=0) return '';
      return btnK('use')+(v.s.boat?(v.driver?' throw the driver overboard':' take the boat'):v.s.air==='heli'?' fly the helicopter (2 stars)':v.s.jet?' fly the jet (2 stars)':' fly the plane (2 stars)'); }
    return '';
  },
  update(dt){
    lkSprayTick(dt); lkThrowTick(dt);
    if(P.mode!=='foot'&&P.wet){ P.wet=false; P.yo=null; P.bodyX=0; }
    if(P.mode==='foot'&&!P.wet&&!LAK.dive&&!LAK.climb&&!P.zone&&P.bodyX) P.bodyX=0;
    const c=P.car; if(c&&!c.s.custom&&!c.sink&&!isLand(c.pos.x,c.pos.z)) lkCarSink(c);
    if(LAK.snipe){ LAK.snipe.t-=dt; if(LAK.snipe.t<=0||P.zone!=='deck') lkSnipeEnd(); else for(const T of LK_TG) if(T.live&&T.ball.visible) T.ball.position.y=T.y+3.4+Math.sin(time*1.3+T.x)*.4; }
    if(P.zone!=='edge'&&LK_HARN.visible) LK_HARN.visible=false;
    const pulse=1+Math.sin(time*4)*.08; for(const m of LK_MARK) m.scale.set(pulse,1,pulse);
    // nav lights: steady by day; at night they blink and the tail strobe flashes
    const night=NIGHT>.3, blink=!night||(time*1.1)%1<.7, strobe=night&&(time*.85)%1<.07, pp=playerPos();
    for(const v of LK_CUST){ const n=v.m.nav; if(!n) continue; const near=Math.abs(v.pos.x-pp.x)<500&&Math.abs(v.pos.z-pp.z)<500&&!v.exploded&&!v.sunk;
      n[0].visible=n[1].visible=near&&blink; n[2].visible=near&&strobe; if(n[3]) n[3].visible=near&&night&&(time*1.3)%1<.5; }
    LAK.respT-=dt; if(LAK.respT<=0){ LAK.respT=1; lkRespawnTick(); }
  },
  blast(x,y,z,R){ if(!isLand(x,z)&&y<WATER_Y+3) lkSplash(x,z,true); },
  minimap(ctx,k){ const pp=playerPos(), rot=-(camA-Math.PI);
    for(const v of LK_CUST){ if(v.isPlayer||v.sunk) continue; if(Math.abs(v.pos.x-pp.x)>170||Math.abs(v.pos.z-pp.z)>170) continue;
      ctx.beginPath(); ctx.arc(v.pos.x,v.pos.z,(v.s.air?3.8:3)/k,0,TAU); ctx.fillStyle=v.s.air?'#f2f2f2':'#7fd4ff'; ctx.fill(); ctx.lineWidth=1.2/k; ctx.strokeStyle='#15161a'; ctx.stroke(); }
    if(LAK.snipe) for(const T of LK_TG) if(T.live){ ctx.beginPath(); ctx.arc(T.x,T.z,3.4/k,0,TAU); ctx.fillStyle='#ff3b3b'; ctx.fill(); ctx.lineWidth=1.4/k; ctx.strokeStyle='#fff'; ctx.stroke(); }
    if(Math.abs(LK_LOB.x-pp.x)<170&&Math.abs(LK_LOB.z-pp.z)<170) mapIcon(ctx,LK_LOB.x,LK_LOB.z,'#e0a800','T',7,rot,k);
    if(Math.abs(LK_HANGAR.x-pp.x)<170&&Math.abs(LK_HANGAR.z-pp.z)<170) mapIcon(ctx,LK_HANGAR.x,LK_HANGAR.z,'#5b8def','✈',7,rot,k); },
  bigmap(c,k){ const px=k>1.6?9:7; mapIcon(c,LK_LOB.x,LK_LOB.z,'#e0a800','T',px,0,k); mapIcon(c,LK_HANGAR.x,LK_HANGAR.z,'#5b8def','✈',px,0,k);
    for(const v of LK_CUST){ if(v.isPlayer||v.sunk||!v.s.boat) continue; c.beginPath(); c.arc(v.pos.x,v.pos.z,3/k,0,TAU); c.fillStyle='#7fd4ff'; c.fill(); } },
  reset(){ if(P.car&&P.car.s.custom) lkLeave(P.car,P.car.pos.x,P.car.pos.z,false); P.bodyX=0; LAK.lean=0; LAK.dive=LAK.climb=null; LAK.edge=null; LK_HARN.visible=false; if(LAK.snipe) lkSnipeEnd(); LAK.drownT=0; if(P.zone==='lift'||P.zone==='deck'||P.zone==='edge') lkLiftSet(42); }
});
// dev menu: quick trips for testing
function lkDevTp(x,z,h,msg){ if(CUT.on) return null; if(P.car){ if(P.car.s.custom) lkLeave(P.car,P.car.pos.x,P.car.pos.z,false); else exitCar(true); }
  P.bodyX=0; LAK.dive=LAK.climb=null; LAK.edge=null; LK_HARN.visible=false; if(LAK.snipe) lkSnipeEnd(); P.zone=null; P.yo=null; P.wet=false; P.x=x; P.z=z; P.h=h; camA=h; return msg; }
PLACES.push({nm:'Tower lookout elevator',x:LK_LOB.x,z:LK_LOB.z,cat:'Fun',sub:'Lookout deck · LedgeWalk · Sharpshooter · $38'},
  {nm:'Island Airport hangar',x:LK_HANGAR.x,z:LK_HANGAR.z,cat:'Fun',sub:'Helicopter, prop plane and a jet'},
  {nm:'Harbourfront speedboats',x:-36,z:254.8,cat:'Fun',sub:'Boats at the quay'});
DEVI.push(
  {t:'Teleport: island airport hangar',close:true,f(){ return lkDevTp(-232,334,Math.PI,'At the island airport. The jet is in the hangar, the helicopter on the pad, the prop plane out on the runway.'); }},
  {t:'Teleport: boats at Harbourfront',close:true,f(){ return lkDevTp(-36,255.2,0,'On the quay, a speedboat right in front of you'); }},
  {t:'Teleport: the Tower lobby',close:true,f(){ return lkDevTp(LK_TX,LK_TZ-21,0,'At the Tower lobby. Walk into the gold ring.'); }}
);

