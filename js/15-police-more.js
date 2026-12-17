// Heat Six · Arrests, cops in cars, the Marine Unit.
// ================= police, round 3: hands-on cops, getting into cars, and the Marine Unit =================
// Up close, cops don't just stand there: they tackle you (1-2 stars) or pistol-whip you (3+) and get the cuffs on, and they shoot
// straighter the closer you are and the slower you move. Getting into a car takes a moment (the door opens, Dev climbs in), so a cop
// within reach drags you back out, and officers standing by their own cruiser won't let you near it. Sit still in a car and they
// come to the driver's door and pull you out. On the lake, police boats come after you.
const ENT={on:false,v:null,side:1,t:0,dur:.85,app:0,x0:0,z0:0,h0:0,hs:0,yank:-1,ai:null,lastY:null,door:false};
const COPX={tipTackle:false,tipDrag:false,tipGuard:false,tipPull:false,pt:-1,puller:null,upT:0,wasFly:false};
function entDoor(v,side){ const s=v.s; side=side||1; return carToWorld(v,side*(s.bike?1.05:s.w/2+.72),s.bike?-.1:s.drv.z-.12); } // where you stand to climb in (and where exitPose stands you up)
function entSide(v){ const dx=P.x-v.pos.x, dz=P.z-v.pos.z; return dx*Math.cos(v.h)-dz*Math.sin(v.h)>=0?1:-1; }      // the door on your side (the passenger door: Dev slides across)
// the cruiser's own officers, or any cop right beside it, won't let you near it
function entBlocked(v){
  if(v.role!=='cop'||v.driver||god()) return false;
  const q=entDoor(v,entSide(v));
  for(const o of officers){ if(!offUp(o)||o.thug||o.state==='exit') continue;
    if(hyp(o.x-q.x,o.z-q.z)>3.4&&hyp(o.x-P.x,o.z-P.z)>2.6) continue;
    const dx=P.x-o.x, dz=P.z-o.z, l=hyp(dx,dz)||1; o.grabCD=1.2; o.lungeT=.4; o.h=Math.atan2(dx,dz); if(o.state==='return') o.state='chase';
    P.fly={vx:dx/l*3,vz:dz/l*3,vy:1.6,y:.5+pY(),rx:0,down:0,dn:.8}; hurt(3); punchS(); rumble(.8,.8,200); shakeAmt=.4;
    if(WA.stars<=0) addStars(1,'Tried to steal a cop car'); else WA.cuff=Math.max(WA.cuff,.3);
    if(!COPX.tipGuard){ COPX.tipGuard=true; toast('The officer shoves you away from the cruiser','red'); }
    return true; }
  return false;
}
function entStart(v){
  if(CUT.on||P.fly||P.wet||P.zone) return false;
  const side=entSide(v), q=entDoor(v,side), d=hyp(q.x-P.x,q.z-P.z);
  Object.assign(ENT,{on:true,v,side,t:0,app:clamp(d/7,.06,.7),x0:P.x,z0:P.z,h0:Math.atan2(q.x-P.x,q.z-P.z),yank:v.driver?.22:-1,ai:v.driver?v.ai:null,lastY:null,door:false});
  ENT.dur=v.s.bike?.42:v.role==='cop'?1.0:.85; ENT.hs=ENT.h0;
  if(v.driver) v.ai='none'; // the driver hits the brakes
  else if(v.deadDriver) dumpBody(v);
  else if(v.role==='cop'&&!v.stolen) addStars(1,'Stole a cop car'); // breaking into a cruiser: they see that
  P.aiming=false; P.aimHit=null; P.dbAim=false; P.moving=false;
  return true;
}
function entYank(v){ // carjacking: the driver comes out first
  const cop=v.role==='cop'; ejectDriver(v); v.driver=false; v.ai='none';
  if(cop) addStars(2,'Stole a cop car'); else if(v.role!=='crew') crime(1,v.s.bike?'Bike jacking':'Carjacking',.35,v.pos.x,v.pos.z);
}
function entEnd(abort){
  const v=ENT.v; ENT.on=false; if(ENT.lastY!==null&&P.yo===ENT.lastY) P.yo=null; ENT.lastY=null; animLimbs(dev,0,0);
  if(abort&&v&&v.driver&&ENT.ai&&!v.removed) v.ai=ENT.ai; // never got the door open: off they drive
}
function entTick(dt){
  if(!ENT.on) return; const v=ENT.v;
  if(v.removed||v.exploded||P.mode!=='foot'||P.lock>0||P.fly||CUT.on||P.wet||P.zone||state!=='play'){ entEnd(true); return; }
  if(v.driver||(ENT.yank>=0&&ENT.t<ENT.app+ENT.yank+.8)){ const k=Math.exp(-4*dt); v.vx*=k; v.vz*=k; } // held while you get the door
  else if(hyp(v.vx,v.vz)>4.5){ entEnd(true); return; } // shoved away
  ENT.t+=dt; P.moving=false;
  if(ENT.t<ENT.app){ // run to the door
    const k=ENT.t/ENT.app, q=entDoor(v,ENT.side); P.x=ENT.x0+(q.x-ENT.x0)*k; P.z=ENT.z0+(q.z-ENT.z0)*k; P.h=ENT.h0; P.ph+=dt*14; animLimbs(dev,P.ph,1); return; }
  const t=ENT.t-ENT.app;
  if(!ENT.door){ ENT.door=true; const r=doorRig(v,ENT.side); if(r) doorOpen(r,false,time+ENT.dur+(ENT.yank>=0?.95:.4)); if(!v.s.bike) doorSnd('car_open',v); }
  const Y=ENT.yank, YD=.78;
  if(Y>=0&&t<Y+YD){ // at the open door: reach in, haul the driver out, step back while they tumble out, step back in
    const s=v.s, q=entDoor(v,ENT.side), b=carToWorld(v,ENT.side*(s.bike?1.15:s.w/2+.95),(s.bike?-.1:s.drv.z-.12)-1.05);
    const k=t<Y?0:t<Y+.2?(t-Y)/.2:t<Y+.58?1:1-(t-Y-.58)/.2, kk=k*k*(3-2*k);
    P.x=q.x+(b.x-q.x)*kk; P.z=q.z+(b.z-q.z)*kk; P.h=ENT.hs=Math.atan2(v.pos.x-P.x,v.pos.z-P.z); animLimbs(dev,0,0);
    dev.AR.rotation.x=dev.AL.rotation.x=k<.5?-1.25-.25*Math.sin(t*14):-.4;
    if(t>=Y&&v.driver) entYank(v); return; }
  const tc=t-(Y>=0?Y+YD:0), u=clamp(tc/ENT.dur,0,1);
  const q=exitPose({v,side:ENT.side,t:ENT.dur*(1-u),dur:ENT.dur,bike:!!v.s.bike}); // getting out, played backwards
  P.x=q.x; P.z=q.z; P.h=ENT.hs+angDiff(ENT.hs,q.h)*Math.min(1,u/.22); P.yo=ENT.lastY=q.y;
  dev.L.rotation.x=dev.R.rotation.x=q.leg; dev.AL.rotation.x=dev.AR.rotation.x=q.arm;
  if(u>=1){ entEnd(false); enterNow(v,false); }
}
// a cop gets a hand on you while you're climbing in: out you come
function entDrag(o){
  const v=ENT.v, side=ENT.side; entEnd(true); const q=entDoor(v,side); P.x=q.x; P.z=q.z; resolve(P,.55);
  const ox=q.x-v.pos.x, oz=q.z-v.pos.z, l=hyp(ox,oz)||1;
  P.fly={vx:ox/l*3.4,vz:oz/l*3.4,vy:2.6,y:.9+pY(),rx:0,down:0,dn:WA.stars>=4?1.4:.9}; hurt(5); WA.cuff=Math.max(WA.cuff,WA.stars>=4?.4:.25);
  punchS(); rumble(1,1,300); shakeAmt=.55; o.lungeT=.4;
  if(!COPX.tipDrag){ COPX.tipDrag=true; toast('Dragged out of the car! You can\'t get in with a cop in reach.','red'); } else toast('Dragged out of the car!','red');
}
// sitting in a stopped car: an officer opens the driver's door and pulls you out
function copPullOut(o,v){
  exitCar(true); const q=entDoor(v,1); P.x=q.x; P.z=q.z; resolve(P,.55);
  const lx=Math.cos(v.h), lz=-Math.sin(v.h); P.fly={vx:lx*3.6,vz:lz*3.6,vy:2.4,y:1+pY(),rx:0,down:0,dn:WA.stars>=4?1.4:.9};
  hurt(4); WA.cuff=Math.max(WA.cuff,WA.stars>=4?.4:.25); punchS(); rumble(1,1,300); shakeAmt=.6; o.lungeT=.4;
  toast(COPX.tipPull?'Dragged out of the car!':'Dragged out of the car! Don\'t sit still with cops on foot around you.','red'); COPX.tipPull=true;
}
// at 3+ stars only the nearest officer goes for your door; the rest keep shooting
function copPuller(){ if(COPX.pt===time) return COPX.puller; COPX.pt=time; let best=null,bd=16; const pp=playerPos();
  for(const o of officers){ if(!offUp(o)||o.thug||o.state!=='chase') continue; const d=hyp(o.x-pp.x,o.z-pp.z); if(d<bd){ bd=d; best=o; } }
  return COPX.puller=best; }
// where an officer runs instead of at you: the door of the car you're climbing into, or the driver's door of the car you're sitting in
function copRush(o,d,sees){
  if(o.thug||P.lock>0||WA.stars<=0||god()) return null;
  if(ENT.on){ const v=ENT.v; if((d<14&&(sees||d<6))||(o.car===v&&d<30)) return entDoor(v,ENT.side); return null; }
  if(P.mode==='car'&&P.car&&!P.car.s.custom&&hyp(P.car.vx,P.car.vz)<2.2&&sees&&d<22){ if(WA.stars>=3&&copPuller()!==o) return null; return entDoor(P.car,1); }
  return null;
}
// hands on: tackles, pistol-whips, dragging you out of cars
function copGrace(dt){ // once you're back on your feet you get a moment before the cuffs or another tackle
  if(P.fly) COPX.wasFly=true; else if(COPX.wasFly){ COPX.wasFly=false; if(WA.stars>0&&P.lock<=0) COPX.upT=.9; }
  if(COPX.upT>0) COPX.upT-=dt; }
function copContact(o,d,dx,dz,dt){
  if(o.grabCD>0){ o.grabCD-=dt; return; }
  if(P.lock>0||god()||CUT.on||lkSafe()||P.zone||(o.thug&&(o.guard||M.phase!==2))) return;
  if(ENT.on){ if(o.thug||WA.stars<=0) return; const q=entDoor(ENT.v,ENT.side); if(ENT.t>ENT.app*.5&&(hyp(q.x-o.x,q.z-o.z)<1.7||d<1.7)){ o.grabCD=2.2; entDrag(o); } return; }
  if(P.mode==='car'){ const v=P.car; if(!v||o.thug||v.s.custom||hyp(v.vx,v.vz)>2.2||WA.stars<=0){ o.pullT=0; return; }
    const q=entDoor(v,1); if(hyp(q.x-o.x,q.z-o.z)>1.3){ o.pullT=0; return; }
    if(!o.pullT){ const r=doorRig(v,1); if(r) doorOpen(r,false,time+1.6); doorSnd('car_open',v); }
    o.pullT=(o.pullT||0)+dt; o.h=Math.atan2(v.pos.x-o.x,v.pos.z-o.z); if(o.pullT<.6) return;
    o.pullT=0; o.grabCD=2.5; copPullOut(o,v); return; }
  if(P.mode!=='foot'||P.fly||P.wet||EXIT.dev||d>1.75||o.flinch>0||COPX.upT>0||!los(o.x,o.z,P.x,P.z)) return; // a beat to scramble away after you get up
  // on foot, in reach
  o.grabCD=o.thug?1.4:2.2; o.lungeT=.4; o.h=Math.atan2(dx,dz);
  const l=d||1, ux=dx/l, uz=dz/l, run=P.spd>7, tackle=!o.thug&&(WA.stars<=2||Math.random()<.4);
  if(tackle){ P.fly={vx:ux*3.4+(run?Math.sin(P.h)*2:0),vz:uz*3.4+(run?Math.cos(P.h)*2:0),vy:2,y:.6+pY(),rx:0,down:0,dn:WA.stars<=1?.8:1}; hurt(3);
    WA.cuff=Math.max(WA.cuff,.2); o.x+=ux*.7; o.z+=uz*.7; // he goes down on top of you
    if(!COPX.tipTackle){ COPX.tipTackle=true; toast('Tackled! Get up and run before the cuffs go on.','red'); } }
  else { hurt(o.thug?10:13); P.fly={vx:ux*2.2,vz:uz*2.2,vy:1.4,y:.45+pY(),rx:0,down:0,dn:.7}; if(!o.thug) WA.cuff=Math.max(WA.cuff,.15); }
  punchS(); rumble(1,1,260); shakeAmt=.55; flash(P.x,1.3,P.z,.2,'#7a0f0f',.08);
}

// ---- the Marine Unit: police boats on the lake ----
// They come out when you're wanted and on the water (driving a boat, swimming, or in a car that's going under). They chase, come
// alongside and shoulder you, ram at 3+ stars (the cop-car rules have them shooting from the deck at 3+), and pull swimmers out.
// Lose them the usual way: get out of sight (behind the Island, the piers) and far enough away, or get ashore.
const MRG={band:new THREE.BoxGeometry(2.46,.2,4.3),post:new THREE.BoxGeometry(.07,.78,.07),beam:new THREE.BoxGeometry(1.86,.08,.12),lb:new THREE.BoxGeometry(.5,.16,.26),tag:new THREE.PlaneGeometry(2.3,.48)};
const MR_TAG=lkDecal('MARINE UNIT',230,48,null,'#1f3f8f'), MR_BLUE=lam('#1f3f8f'), MR_DARK=lam('#2a2c30');
SPEC.pboat=Object.assign({},SPEC.boat,{nm:'Harbour Patrol',max:27,acc:11,hp:240,mass:1.7,marine:true,
  make(){ const m=SPEC.boat.make('#f4f6f8'), g=m.g;
    lkAdd(g,MRG.band,MR_BLUE,0,.08,-.85,false);
    for(const sx of [-1,1]){ lkAdd(g,MRG.post,MR_DARK,sx*.88,.99,-.4,false); const t=new THREE.Mesh(MRG.tag,MR_TAG); t.position.set(sx*1.235,.12,-.95); t.rotation.y=sx*Math.PI/2; g.add(t); }
    lkAdd(g,MRG.beam,MR_DARK,0,1.4,-.4,false);
    const on=['#ff3030','#3a6bff'], off=['#661111','#112266'], rm=new THREE.MeshBasicMaterial({color:off[0]}), bm=new THREE.MeshBasicMaterial({color:off[1]});
    const l=new THREE.Mesh(MRG.lb,rm); l.position.set(-.36,1.52,-.4); const r=new THREE.Mesh(MRG.lb,bm); r.position.set(.36,1.52,-.4); g.add(l,r);
    const mate=lkSeat(g,{k:1,hips:.72,x:-.45,z:-.95}); mate.T.material=mate.A.material=lam('#1d2c4f'); mate.H.material=lam(pick(SKINS)); mate.C.material=lam('#16213b'); mate.C.visible=true; mate.g.visible=true;
    m.bar={rm,bm,on,off}; m.mate=mate; return m; }});
const MR={list:[],spawnT:3,offT:0,tip:false,fishTip:false,fished:false};
const MR_N=[0,1,1,2,2,3,3]; // boats out at each star level
function mrOnWater(){ const c=P.car; if(c) return !!(c.s.boat||(c.sink&&!c.s.custom)); return P.mode==='foot'&&!!P.wet&&!P.zone; }
function mrSpot(pp){ // open water 105-150 m out with a clear run to you: off to one side and ahead of where you're going, so they cut you off
  const cfx=Math.sin(camA), cfz=Math.cos(camA), ps=hyp(pp.vx,pp.vz); let best=null,bs=-1e9;
  for(let k=0;k<36;k++){ const a=Math.random()*TAU, r=rnd(105,150), x=pp.x+Math.sin(a)*r, z=pp.z+Math.cos(a)*r;
    if(z>640||Math.abs(x)>720||!lkWater(x,z)||!lkWater(x+7,z)||!lkWater(x-7,z)||!lkWater(x,z+7)||!lkWater(x,z-7)) continue;
    const ux=(x-pp.x)/r, uz=(z-pp.z)/r, cd=ux*cfx+uz*cfz, md=ps>3?(ux*pp.vx+uz*pp.vz)/ps:.5;
    let open=true; for(let q=10;q<r-8;q+=8) if(!lkWater(pp.x+ux*q,pp.z+uz*q)){ open=false; break; }
    const sc=(open?2:0)-Math.abs(md-.3)-.5*Math.max(0,cd-.6)+Math.random()*.2; if(sc>bs){ bs=sc; best={x,z}; } }
  return best; }
function mrSpawn(){ const pp=playerPos(), s=mrSpot(pp); if(!s) return null;
  const v=lkVehicle('pboat','#f4f6f8','cop',s.x,s.z,Math.atan2(pp.x-s.x,pp.z-s.z));
  const i=LK_CUST.indexOf(v); if(i>=0) LK_CUST.splice(i,1); // not one of the lake's own boats: it has no slip to go home to
  v.s=Object.assign({},SPEC.pboat); v.marine=true; v.driver=true; v.ai='chase'; v.hp=v.s.hp; v.side=Math.random()<.5?1:-1; v.mrRev=0; v.mrStuck=0; dressFor(v);
  MR.list.push(v); WA.alert=Math.max(WA.alert,6); // dispatched to where you are
  if(!MR.tip){ MR.tip=true; toast('Marine Unit on the water. Lose them, or get ashore.','red'); }
  return v; }
// steering for a police boat (called from the lake's boat physics)
function mrOpen(x,z,a,r){ const sx=Math.sin(a), sz=Math.cos(a); for(const k of [.3,.65,1]) if(!lkWater(x+sx*r*k,z+sz*r*k)) return false; return true; }
function mrSteer(v,tx,tz,dt){ // head for the target, or for the nearest heading that stays in open water (round the Island, off the piers)
  const me=v.pos, ha=Math.atan2(tx-me.x,tz-me.z); v.navT=(v.navT||0)-dt; if(v.navT>0) return ha+(v.navO||0); v.navT=.15;
  const r=Math.min(hyp(tx-me.x,tz-me.z),10+hyp(v.vx,v.vz)*1.4);
  if(r<4||mrOpen(me.x,me.z,ha,r)){ v.navO=0; return ha; }
  const pref=v.navS||1, rr=Math.max(12,r*.6);
  for(let i=1;i<=9;i++) for(const sg of [pref,-pref]){ const o=sg*i*.3; if(mrOpen(me.x,me.z,ha+o,rr)){ v.navS=sg; v.navO=o; return ha+o; } }
  v.navO=0; return ha; }
function mrBoatAI(v,dt){
  const me=v.pos, fx=Math.sin(v.h), fz=Math.cos(v.h), vf=v.vx*fx+v.vz*fz;
  if(v.mrRev>0){ v.mrRev-=dt; return [-.6,-v.side]; }
  let tx,tz,want;
  if(WA.stars<=0||v.ai!=='chase'){ const pp=playerPos(), ax=me.x-pp.x, az=me.z-pp.z, l=hyp(ax,az)||1; tx=me.x+ax/l*60; tz=me.z+az/l*60; want=12; } // stood down: head off
  else { const pp=playerPos(), sees=v.sees||WA.alert>0, tg=sees?pp:(WA.lastSeen?{x:WA.lastSeen.x,z:WA.lastSeen.z,vx:0,vz:0}:pp), tvx=sees?pp.vx:0, tvz=sees?pp.vz:0;
    const d=hyp(tg.x-me.x,tg.z-me.z), ps=hyp(tvx,tvz), boat=!!(P.car&&P.car.s.boat), swim=P.mode==='foot'&&P.wet;
    if(WA.stars>=3&&boat&&d<45&&ps>4){ const k=Math.min(1.1,d/26); tx=tg.x+tvx*k; tz=tg.z+tvz*k; want=v.s.max; } // ram
    else if(d>30){ const k=Math.min(2,d/30)*.7; tx=tg.x+tvx*k; tz=tg.z+tvz*k; want=v.s.max;
      if(ps>4){ const on=((me.x-tg.x)*tvx+(me.z-tg.z)*tvz)/(d*ps); if(on>.4){ tx=tg.x+tvz/ps*v.side*6; tz=tg.z-tvx/ps*v.side*6; want=Math.min(want,14+d*.2); } } } // you're coming straight at them: pull off to one side, then swing in beside you
    else if(swim||!boat){ const ax=me.x-tg.x, az=me.z-tg.z, l=hyp(ax,az)||1; tx=tg.x+ax/l*3.6; tz=tg.z+az/l*3.6; want=Math.min(v.s.max,hyp(tx-me.x,tz-me.z)*.9); } // ease up alongside a swimmer
    else { const h=P.car.h, hx=Math.sin(h), hz=Math.cos(h), lx=Math.cos(h), lz=-Math.sin(h), off=WA.stars>=2?3.1:4.6;
      tx=tg.x+lx*v.side*off+hx*(ps>2?2.5:0); tz=tg.z+lz*v.side*off+hz*(ps>2?2.5:0); want=clamp(ps+hyp(tx-me.x,tz-me.z)*.9,0,v.s.max); } }
  const diff=angDiff(v.h,mrSteer(v,tx,tz,dt)); let st=clamp(diff*2.2,-1,1), thr=clamp((want*(1-Math.min(.55,Math.abs(diff)*.35))-vf)*.35+want/v.s.max,-.6,1);
  if(Math.abs(vf)<1.2&&thr>.5){ v.mrStuck+=dt; if(v.mrStuck>1.4){ v.mrStuck=0; v.mrRev=1.1; } } else v.mrStuck=0; // nosed into a pier or the beach: back off
  return [thr,st];
}
function mrNearest(r){ let best=null,bd=r; const pp=playerPos(); for(const v of MR.list){ if(v.removed||v.wrecked||!v.driver) continue; const d=hyp(v.pos.x-pp.x,v.pos.z-pp.z); if(d<bd){ bd=d; best=v; } } return best; }
function mrTick(dt){
  const pp=playerPos(), onW=mrOnWater(); MR.offT=onW?0:MR.offT+dt;
  const mx=23.6+Math.min(WA.stars,5)*.8; // 1-2★ a little slower than your boat, 3★ the same, 4★+ a little faster
  for(let i=MR.list.length-1;i>=0;i--){ const v=MR.list[i];
    if(v.removed){ MR.list.splice(i,1); continue; }
    const d=hyp(v.pos.x-pp.x,v.pos.z-pp.z);
    if(v.isPlayer){ if(!v.stolen){ v.stolen=true; addStars(2,'Stole a police boat'); } continue; }
    v.s.max=mx;
    if(v.sunk||(v.wrecked&&d>120)||d>650||((WA.stars<=0||MR.offT>30||!v.driver)&&d>170)){ removeVehicle(v); MR.list.splice(i,1); continue; }
    if(WA.stars<=0&&v.ai==='chase') v.ai='none';
    if(WA.stars>=3&&v.driver&&!v.sees&&d>140){ v.lostT=(v.lostT||0)+dt; if(v.lostT>4){ removeVehicle(v); MR.list.splice(i,1); continue; } } else v.lostT=0; // left behind at 3★+: radio ahead for a fresh boat
    const B=v.m.bar; if(B){ const on=v.driver&&!v.wrecked&&WA.stars>0, f=(time*6|0)%2; B.rm.color.set(on&&f?B.on[0]:B.off[0]); B.bm.color.set(on&&!f?B.on[1]:B.off[1]); }
    if(v.m.mate) v.m.mate.g.visible=v.driver&&v.sinkT<0;
  }
  const want=onW&&WA.stars>0&&P.lock<=0&&!CUT.on?MR_N[Math.min(6,WA.stars)]:0, have=MR.list.filter(v=>v.driver&&!v.wrecked&&!v.isPlayer).length;
  if(want>have){ MR.spawnT-=dt; if(MR.spawnT<=0){ MR.spawnT=have?7:3; if(!mrSpawn()) MR.spawnT=1; } } else MR.spawnT=Math.max(MR.spawnT,have?5:2.5);
  // swimmers get fished out
  if(P.lock<=0&&P.wet&&WA.cuff>.25&&!MR.fishTip&&mrNearest(8)){ MR.fishTip=true; toast('An officer is hauling you out of the water!','red'); }
  if(P.lock>0&&P.koKind==='cuffed'&&P.wet&&!MR.fished){ const b=mrNearest(10); if(b){ MR.fished=true; const q=carToWorld(b,-.3,-2.3); P.wet=false; P.bodyX=0; LAK.crawl=0; P.x=q.x; P.z=q.z; P.yo=LK_BOATY+.5; P.h=b.h; animLimbs(dev,0,0);
    banner('Fished out','The Marine Unit pulled you out of the lake. Processing fee: 10% of your cash. And they kept your guns.','red'); } }
  if(P.lock<=0) MR.fished=false;
}
{ const csP=copSees; copSees=function(v,pp){ // out on the open lake a Marine Unit sees a lot further than a cruiser in traffic
  if(v.marine&&v.driver&&mrOnWater()){ const d=hyp(v.pos.x-pp.x,v.pos.z-pp.z), k=disguised()?.5:1; return d<NEARBY*k||(d<[65,85,105,120,120,120,120][Math.min(6,WA.stars)]*k&&los(v.pos.x,v.pos.z,pp.x,pp.z)); }
  return csP(v,pp); }; }
function mrClear(){ for(const v of MR.list) if(!v.removed&&!v.isPlayer) removeVehicle(v); MR.list.length=0; MR.spawnT=3; }

mod({
  control(dt){ if(ENT.on){ P.in.thr=0; P.in.st=0; P.in.hb=false; P.aiming=false; P.aimHit=null; return true; } return null; }, // climbing in: hands busy
  use(){ return ENT.on; },
  update(dt){ entTick(dt); mrTick(dt); copGrace(dt); },
  reset(){ if(ENT.on) entEnd(true); mrClear(); COPX.upT=0; COPX.wasFly=false; }
});

