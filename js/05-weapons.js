// Heat Six · Guns, aiming, drive-bys and bullets.
// ================= weapons =================
const WEAPONS={
  fists:{name:'Fists'},
  pistol:{name:'Pistol',auto:false,rate:.26,veh:9,dmg:50,range:55,spread:.025,pellets:1,give:48,snd:[.45,.18,3000]},
  smg:{name:'SMG',auto:true,rate:.09,veh:6,dmg:34,range:45,spread:.06,pellets:1,give:120,snd:[.32,.1,3600]},
  shotgun:{name:'Shotgun',auto:false,rate:.85,veh:7,dmg:30,range:26,spread:.15,pellets:6,give:16,snd:[.7,.35,1700]},
  rifle:{name:'Assault rifle',auto:true,rate:.105,veh:10,dmg:46,range:80,spread:.032,pellets:1,give:90,snd:[.5,.12,2500]},
  sniper:{name:'Sniper rifle',auto:false,rate:1.15,veh:45,dmg:260,range:430,spread:.0015,pellets:1,give:12,snd:[.95,.55,1400],scope:true},
  launcher:{name:'Grenade launcher',auto:false,rate:.95,veh:0,dmg:0,range:60,spread:.015,pellets:1,give:6,snd:[.55,.3,500],nade:true,unit:'grenades'},
  // melee: no ammo, swung with the punch button or the trigger (range is only for the aim check)
  stick:{name:'Hockey stick',melee:true,reach:2.6,dmg:45,range:2.6},
  revolver:{name:'Heavy revolver',auto:false,rate:.6,veh:16,dmg:110,range:60,spread:.02,pellets:1,give:18,snd:[.65,.3,1900]},
  lmg:{name:'Combat MG',auto:true,rate:.075,veh:9,dmg:36,range:60,spread:.07,pellets:1,give:200,snd:[.45,.12,2300],slow:.82}, // slow: heavy, you walk a bit slower holding it
  dmr:{name:'Marksman rifle',auto:false,rate:.45,veh:22,dmg:120,range:250,spread:.004,pellets:1,give:30,snd:[.8,.35,1700],scope:true},
  rpg:{name:'Rocket launcher',auto:false,rate:1.4,veh:0,dmg:0,range:250,spread:.004,pellets:1,give:4,snd:[.75,.5,420],rocket:true,unit:'rockets'}
};
const WORDER=['fists','stick','pistol','revolver','smg','shotgun','rifle','lmg','dmr','sniper','launcher','rpg'];
const WKEYS=['Digit1','Digit2','Digit3','Digit4','Digit5','Digit6','Digit7','Digit8','Digit9','Digit0','Minus','Equal']; // the keyboard's weapon keys, in wheel order
const CARW=['pistol','revolver','smg','shotgun','rifle']; // what you can shoot one-handed out of a car window
const melee=k=>k==='fists'||!!(WEAPONS[k]&&WEAPONS[k].melee); // no ammo, no crosshair
Object.assign(P,{owned:{fists:true},ammo:{pistol:0,revolver:0,smg:0,shotgun:0,rifle:0,lmg:0,dmr:0,sniper:0,launcher:0,rpg:0},weapon:'fists',fireT:0,aimT:0,aiming:false,aimHit:null,trigPrev:false,shotCD:0,copShotCD:0,pitch:-.02,threatT:0,moving:false});
function makeGun(kind){
  const g=new THREE.Group(), m=lam('#1d1e21'), wood=lam('#6b4a2f');
  const add=(w,h,d,x,y,z,mat)=>{ const b=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat||m); b.position.set(x,y,z); g.add(b); };
  if(kind==='pistol'){ add(.08,.34,.11,0,-.12,.02); add(.07,.09,.2,0,.02,-.09); }
  else if(kind==='smg'){ add(.1,.52,.14,0,-.2,.02); add(.06,.09,.24,0,-.12,-.14); add(.07,.09,.18,0,.04,-.08); }
  else if(kind==='shotgun'){ add(.08,.9,.1,0,-.38,.03); add(.09,.32,.17,0,.14,-.02,wood); add(.1,.2,.12,0,-.3,-.04,wood); }
  else if(kind==='rifle'){ add(.08,1,.1,0,-.4,.03); add(.07,.12,.22,0,-.22,-.13); add(.09,.3,.15,0,.16,-.01); add(.05,.16,.08,0,-.62,.1); }
  else if(kind==='sniper'){ add(.06,1.3,.07,0,-.56,.03); add(.08,.34,.09,0,-.12,.14); add(.1,.34,.16,0,.2,-.02,wood); add(.06,.12,.16,0,-.02,-.12); }
  else if(kind==='stick'){ // a hockey stick: the shaft leans forward through the glove, the taped blade sits near the ice
    const navy=lam('#1b2a4a'), tape=lam('#f2f2f2'), part=(w,h,d,x,y,z,mat,rx)=>{ const b=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat); b.position.set(x,y,z); b.rotation.x=rx||0; b.castShadow=true; g.add(b); };
    part(.045,1.3,.032,0,-.226,.267,navy,-.87); part(.055,.1,.042,0,.174,-.206,tape,-.87); // shaft, knob tape
    part(.04,.11,.34,0,-.645,.93,navy); part(.046,.116,.2,0,-.645,.96,tape); } // blade, blade tape
  else if(kind==='revolver'){ add(.06,.38,.07,0,-.2,.03); add(.11,.13,.12,0,-.01,.02); add(.07,.1,.2,0,.06,-.1,wood); add(.03,.05,.03,0,-.37,.08); }
  else if(kind==='lmg'){ add(.12,.7,.16,0,-.22,.03); add(.05,.5,.05,0,-.8,.05); add(.15,.18,.2,0,-.2,-.13,lam('#3d4a2c')); add(.09,.32,.14,0,.28,-.02); add(.04,.22,.05,0,-.3,.14); add(.03,.24,.03,0,-.9,-.08); }
  else if(kind==='dmr'){ add(.06,1.15,.07,0,-.5,.03); add(.07,.3,.08,0,-.14,.13); add(.09,.32,.15,0,.2,-.02,lam('#3b3f36')); add(.06,.14,.14,0,-.2,-.1); add(.06,.12,.12,0,-.02,-.11); }
  else if(kind==='rpg'){ const olive=lam('#4b5a35'); add(.16,1.3,.16,0,-.35,.1,olive); add(.07,.09,.2,0,-.12,-.07); add(.06,.09,.16,0,-.42,-.06); add(.05,.1,.08,0,-.45,.22);
    const w=new THREE.Mesh(new THREE.ConeGeometry(.13,.32,8).rotateX(Math.PI),lam('#2f3a22')); w.position.set(0,-1.16,.1); g.add(w); } // the warhead pokes out the front
  else { add(.17,.72,.17,0,-.26,.06,lam('#3d4a2c')); add(.24,.22,.24,0,-.02,.02); add(.07,.2,.13,0,.12,-.12); }
  return g;
}
const handGuns={};
for(const k of WORDER.slice(1)){ const gg=makeGun(k); gg.position.set(0,-.72,.02); gg.visible=false; dev.AR.add(gg); handGuns[k]=gg; }
// the gun Dev holds out the window in a drive-by (moved into whichever car or bike he's driving)
const carGuns={}; for(const k of CARW){ const gg=makeGun(k); gg.rotation.x=-Math.PI/2; gg.position.set(0,.55,.6); gg.visible=false; carGuns[k]=gg; }
function setWeapon(w){ P.weapon=w; for(const k in handGuns) handGuns[k].visible=k===w; hudT=0; }
function cycleWeapon(dir){ const own=WORDER.filter(w=>P.owned[w]); if(own.length<2) return; const i=own.indexOf(P.weapon); setWeapon(own[(i+dir+own.length)%own.length]); blip(500,.05,'square',.08); }
// weapon pickups: they come back 45 seconds after you grab them
const GOLD=new THREE.MeshLambertMaterial({color:'#ffb52e',emissive:'#7a4a00'});
const gunPickups=[{k:'pistol',x:279.5,z:149},{k:'smg',x:-250.5,z:-112},{k:'shotgun',x:-188,z:186},{k:'pistol',x:-120,z:-22},{k:'smg',x:200,z:-150.5}].map(s=>{
  const outer=new THREE.Group(), gun=makeGun(s.k); gun.rotation.x=Math.PI/2; gun.scale.setScalar(2.2); gun.traverse(o=>{ if(o.isMesh) o.material=GOLD; });
  outer.add(gun); outer.position.set(s.x,1.1,s.z); scene.add(outer);
  const ring=new THREE.Mesh(new THREE.TorusGeometry(1.1,.07,6,24),new THREE.MeshBasicMaterial({color:'#ff9f1c'})); ring.rotation.x=Math.PI/2; ring.position.set(s.x,.08,s.z); scene.add(ring);
  return Object.assign(s,{outer,ring,cd:0});
});
function updateGunPickups(dt){
  const pp=playerPos(), r=P.mode==='car'?3.4:1.8;
  for(const g of gunPickups){
    if(g.cd>0){ g.cd-=dt; if(g.cd<=0) g.outer.visible=g.ring.visible=true; continue; }
    g.outer.rotation.y+=dt*2; g.outer.position.y=1.1+Math.sin(time*3)*.15;
    if(P.lock<=0&&hyp(g.x-pp.x,g.z-pp.z)<r){
      const w=WEAPONS[g.k], first=!P.owned[g.k]; P.owned[g.k]=true; P.ammo[g.k]+=w.give; g.cd=45; g.outer.visible=g.ring.visible=false; chime();
      if(first){ if(P.mode==='foot') setWeapon(g.k); toast('Picked up: '+w.name,'gold');
        if(!P.gunTip){ P.gunTip=true; banner('Armed',tipAim(),'gold'); } }
      else toast(`+${w.give} ${w.name} ammo`,'gold');
    }
  }
}
function rayCircle(ox,oz,dx,dz,cx,cz,r){ const fx=cx-ox, fz=cz-oz, b=fx*dx+fz*dz; if(b<0) return null; const disc=b*b-(fx*fx+fz*fz-r*r); if(disc<0) return null; return Math.max(0,b-Math.sqrt(disc)); }
// Free aim: bullets go exactly where Dev is pointing (left/right AND up/down). The crosshair shows what you'd hit.
function makeRay(a,p,ox,oz,oy){ const cp=Math.cos(p); return {a,p,cp,hx:Math.sin(a),hz:Math.cos(a),dx:Math.sin(a)*cp,dy:Math.sin(p),dz:Math.cos(a)*cp,ox,oy,oz}; }
const AIMUP=.95; // how far up you can aim (about 54 degrees: enough for a police helicopter circling overhead)
function aimRay(){ const a=P.h; return makeRay(a,P.pitch,P.x+Math.sin(a)*.6,P.z+Math.cos(a)*.6,1.3+pY()); }
// drive-by: from Dev's head height in the driver's seat, toward P.dbYaw (relative to the car; + is the driver's side)
function carAimRay(){ const v=P.car, a=v.h+P.dbYaw, d=v.s.drv, o=carToWorld(v,d.x,d.z); return makeRay(a,P.dbPitch,o.x+Math.sin(a)*.45,o.z+Math.cos(a)*.45,v.pos.y+d.hips+.62*d.k); }
function ownWindow(v){ if(v.s.bike) return -1; const lx=Math.sin(P.dbYaw), lz=Math.cos(P.dbYaw); return Math.abs(lx)>Math.abs(lz)*.6?(lx>0?0:1):(lz>0?4:(v.s.cargo?-1:5)); }
// ray vs box: entry distance and which face it came through (ax 0/1/2 = x/y/z, sg = +1 for the max face)
function slab(o,d,mn,mx){ let t0=-1e9,t1=1e9,ax=-1,sg=0,ex=-1,es=0;
  for(let i=0;i<3;i++){ if(Math.abs(d[i])<1e-9){ if(o[i]<mn[i]||o[i]>mx[i]) return null; continue; }
    let a=(mn[i]-o[i])/d[i], b=(mx[i]-o[i])/d[i], s=-1; if(a>b){ const q=a; a=b; b=q; s=1; }
    if(a>t0){ t0=a; ax=i; sg=s; } if(b<t1){ t1=b; ex=i; es=-s; } }
  if(t0>t1||t0<0||ax<0) return null; return {t:t0,t1,ax,sg,ex,es}; }
const faceOf=(ax,sg)=>ax===0?(sg>0?0:1):ax===2?(sg>0?4:5):-1;
// world -> the vehicle's own space: heading, then nose up/down (ramps), then (bikes) the lean or lying on its side.
// The hit boxes live in that space, so they tilt and lean exactly like the model you see.
function toVehicle(v,x,y,z,dir){
  const c=Math.cos(v.h), sn=Math.sin(v.h); let lx=x*c-z*sn, ly=y, lz=x*sn+z*c;
  const p=v.pitch||0; if(p){ const cp=Math.cos(p), sp=Math.sin(p), y2=ly*cp-lz*sp; lz=ly*sp+lz*cp; ly=y2; }
  if(v.s.bike){ if(!dir) ly-=v.m.inner.position.y; const L=v.lean||0, cl=Math.cos(L), sl=Math.sin(L), x2=lx*cl+ly*sl; ly=-lx*sl+ly*cl; lx=x2; }
  return [lx,ly,lz];
}
function vehicleRay(v,R,maxT){
  const s=v.s, o=toVehicle(v,R.ox-v.pos.x,R.oy-v.pos.y,R.oz-v.pos.z), d=toVehicle(v,R.dx,R.dy,R.dz,true);
  let best=null; for(const pt of s.parts){ if(pt.k==='rider'&&!v.driver) continue; const r=slab(o,d,pt.mn,pt.mx); if(r&&r.t<maxT&&(!best||r.t<best.r.t)) best={pt,r}; }
  if(!best) return null; const {pt,r}=best;
  if(pt.k==='tire') return {t:r.t,part:'tire',i:pt.i};
  if(pt.k==='rider') return {t:r.t,part:'driver'}; // a bike rider has nothing between him and you
  if(pt.k!=='cab') return {t:r.t,part:'body'};
  const f=faceOf(r.ax,r.sg); if(f<0||(f===5&&s.cargo)) return {t:r.t,part:'body'};
  if(s.armored) return {t:r.t,part:'body'};                  // armoured glass: it never breaks and nothing gets through to the driver
  if(v.win[f]) return {t:r.t,part:'glass',face:f};           // intact glass stops the round and shatters
  if(v.driver||v.deadDriver){ const q=slab(o,d,s.drvBox.mn,s.drvBox.mx); if(q&&q.t<r.t1+.05) return {t:Math.max(q.t,r.t),part:'driver'}; }
  const ef=faceOf(r.ex,r.es); if(ef>=0&&v.win[ef]) return {t:r.t1,part:'glass',face:ef}; // straight through the cab and out the other window
  return {t:r.t1,part:'through'};
}
function shootRay(R,range){
  let best=range, hit=null, kind=null, info=null;
  if(R.dy<-1e-4){ const tg=(R.oy-.03-(P.zone==='subway'?P.yo:0))/-R.dy; if(tg<best){ best=tg; kind='ground'; } } // underground, the floor is the platform
  { const w=segHit(R.ox,R.oz,R.ox+R.dx*best,R.oz+R.dz*best,R.oy,R.oy+R.dy*best); if(w<=1){ best*=w; kind='wall'; } }
  const person=(x,z)=>{ const th=rayCircle(R.ox,R.oz,R.hx,R.hz,x,z,.5); if(th===null) return null; const t=th/R.cp, y=R.oy+R.dy*t; const fl=P.zone==='subway'&&P.yo!=null?P.yo:0; return y>fl&&y<fl+1.95?t:null; };
  for(const p of peds){ if(p.state!=='walk'&&p.state!=='flee') continue; const t=person(p.x,p.z); if(t!==null&&t<best){ best=t; hit=p; kind='ped'; } }
  for(const o of officers){ if(!offUp(o)&&!(o.active&&o.state==='getup')) continue; const t=person(o.x,o.z); if(t!==null&&t<best){ best=t; hit=o; kind='cop'; } }
  for(const v of vehicles){ if(v.isPlayer||v.exploded) continue; if(rayCircle(R.ox,R.oz,R.hx,R.hz,v.pos.x,v.pos.z,v.r+.9)===null) continue;
    const r=vehicleRay(v,R,best); if(r&&r.t<best){ best=r.t; hit=v; kind='veh'; info=r; } }
  for(const m of MODS){ if(!m.ray) continue; const mr=m.ray(R,best); if(mr&&mr.t<best){ best=mr.t; hit=mr.hit; kind=mr.kind; } } // every module gets a look (the nearest hit wins)
  if(kind!=='veh') info=null;
  return {t:best,hit,kind,info,x:R.ox+R.dx*best,y:R.oy+R.dy*best,z:R.oz+R.dz*best};
}
// ---- glass, tires, drivers ----
const shards=[], SHG=new THREE.BoxGeometry(.1,.1,.02), SHM=new THREE.MeshBasicMaterial({color:'#d8eef7',transparent:true,opacity:.85});
function spawnShards(x,y,z,dx,dz,n){ for(let k=0;k<n;k++){ let s=shards.find(q=>!q.live); if(!s){ if(shards.length>=140) return; const m=new THREE.Mesh(SHG,SHM); scene.add(m); s={m,live:false}; shards.push(s); }
  s.live=true; s.t=0; s.m.visible=true; s.m.position.set(x+rnd(-.4,.4),y+rnd(-.2,.2),z+rnd(-.4,.4)); s.m.rotation.set(rnd(0,3),rnd(0,3),0);
  s.vx=dx*rnd(1,4)+rnd(-1.5,1.5); s.vz=dz*rnd(1,4)+rnd(-1.5,1.5); s.vy=rnd(.5,3); s.rx=rnd(-12,12); s.ry=rnd(-12,12); } }
function updateShards(dt){ for(const s of shards){ if(!s.live) continue; s.t+=dt; const p=s.m.position;
  if(p.y>.03){ s.vy-=18*dt; p.x+=s.vx*dt; p.y+=s.vy*dt; p.z+=s.vz*dt; s.m.rotation.x+=s.rx*dt; s.m.rotation.y+=s.ry*dt; if(p.y<=.03){ p.y=.03; s.m.rotation.set(-Math.PI/2,0,s.m.rotation.y); } }
  if(s.t>2.5){ s.live=false; s.m.visible=false; } } }
function carToWorld(v,lx,lz){ const c=Math.cos(v.h), sn=Math.sin(v.h); return {x:v.pos.x+lx*c+lz*sn, z:v.pos.z-lx*sn+lz*c}; }
function breakWindow(v,f,dx,dz){
  if(!v.win[f]) return false; v.win[f]=0; v.m.cabM[f]=NOMAT;
  const s=v.s, cw=s.w*.86, p=carToWorld(v,f===0?cw/2:f===1?-cw/2:0, s.cz+(f===4?s.cl/2:f===5?-s.cl/2:0));
  spawnShards(p.x,CLR+s.bh+s.ch/2,p.z,dx,dz,12);
  const pp=playerPos(); if(hyp(p.x-pp.x,p.z-pp.z)<70){ if(HSA()) HSAudio.impact('glass',{x:p.x,z:p.z}); else { bang(.4,.22,7000); blip(2600,.12,'sine',.06,1800); blip(3400,.1,'sine',.04); } }
  return true;
}
function tireHit(v,i){
  if(v.bt) return false; // bulletproof tires from the garage
  if(v.s.bike) i&=1; // a bike only has two
  if(v.tire[i]<=0) return false; v.tire[i]--; if(v.tire[i]>0) return false;
  const w=v.m.wheels[i], wk=v.s.ws||1; w.scale.set(wk,.6*wk,wk); w.position.y=.25*wk; v.flats++; v.pull+=i>=2?1:-1;
  const pp=playerPos(); if(hyp(v.pos.x-pp.x,v.pos.z-pp.z)<70){ if(HSA()) HSAudio.impact('tire',{x:v.pos.x,z:v.pos.z}); else { bang(.55,.2,1300); bang(.15,.6,5000); } }
  if(v.isPlayer){ toast('Tire blown','red'); rumble(.6,.6,200); }
  return true;
}
function killDriver(v){
  if(!v.driver) return; const x=v.pos.x, z=v.pos.z;
  v.driver=false; v.deadDriver=true; v.ai='none'; v.slump=rnd(-.5,.5); poseDriver(v,true); scare(x,z,25);
  if(v.s.bike) v.fallen=true; // the bike goes down with him
  if(v.role==='cop') copKilled('Cop killed'); else crime(1,'Murder',.7,x,z,true);
}
function dumpBody(v){ // pull a dead driver out so you can take the car
  let far=peds[0],fd=-1; const pp=playerPos(); for(const p of peds){ const d=hyp(p.x-pp.x,p.z-pp.z); if(d>fd){fd=d;far=p;} }
  const q=carToWorld(v,-(v.s.w/2+1),0); far.x=q.x; far.z=q.z; far.y=.15; far.state='down'; far.timer=12; far.h=v.h;
  v.deadDriver=false; poseDriver(v,false);
}
function fire(){
  const w=WEAPONS[P.weapon], v=P.car;
  if(melee(P.weapon)){ if(!v) punch(); return; } // fists and the stick: the trigger swings too
  if(P.fireT>0) return;
  if(P.ammo[P.weapon]<=0&&!infAmmo()){ P.fireT=.3; blip(900,.05,'square',.08); toast(`Out of ${w.name} ammo`,''); const own=WORDER.filter(k=>k==='fists'||(P.owned[k]&&!WEAPONS[k].nade&&!WEAPONS[k].rocket&&(melee(k)||P.ammo[k]>0))); // (never hands you explosives mid-fight)
    setWeapon(own[own.length-1]); return; }
  P.fireT=w.rate; if(!infAmmo()) P.ammo[P.weapon]--; P.aimT=.6; P.threatT=5;
  // aiming on foot steadies your hands; shooting one-handed out of a moving car does the opposite
  const base=v?carAimRay():aimRay(), ang=base.a, spread=w.spread*(v?1.5+Math.min(1,hyp(v.vx,v.vz)/30):(P.aiming&&w.pellets===1?.3:1));
  let mx,my,mz;
  if(v){ mx=base.ox+base.dx*.35; my=base.oy+base.dy*.35; mz=base.oz+base.dz*.35;
    const f=ownWindow(v); if(f>=0&&v.win[f]&&!v.s.armored){ breakWindow(v,f,base.hx,base.hz); if(!P.tipOwnGlass){ P.tipOwnGlass=true; toast('First shot took out your own window. Now you have a clear shot.','gold'); } } } // (an armoured truck has gun ports instead)
  else { const sh=Math.sin(ang), ch=Math.cos(ang); mx=P.x+.41*ch+.9*sh; mz=P.z-.41*sh+.9*ch; my=1.45+pY(); if(segHit(P.x,P.z,mx,mz,my,my)<=1){ mx=P.x; mz=P.z; } } // (nose against a wall: the barrel doesn't poke through to the other side)
  if(w.nade){ flash(mx,my,mz,.4,'#fff2a0',.06); gunS('launcher',mx,mz,...w.snd); rumble(.5,.4,120); const sp=31;
    launchNade(mx,my,mz,base.dx*sp,base.dy*sp+3.5,base.dz*sp); modAll('shot',mx,my,mz,null,P.weapon); if(P.shotCD<=0){ P.shotCD=4; crime(1,'Shots fired',.5,P.x,P.z,true); } return; }
  if(w.rocket){ flash(mx,my,mz,.55,'#ffd27a',.09); gunS('rpg',mx,mz,...w.snd); rumble(.8,.6,220); shakeAmt=Math.max(shakeAmt,.35);
    // fly at whatever the crosshair is on (the tube sits off to the side of Dev's eyes)
    const aim=shootRay(makeRay(ang+rnd(-spread,spread),base.p+rnd(-spread,spread)*.6,base.ox,base.oz,base.oy),w.range); let dx=aim.x-mx, dy=aim.y-my, dz=aim.z-mz, dl=hyp(dx,dy,dz);
    if(dl<3){ dx=base.dx; dy=base.dy; dz=base.dz; dl=1; }
    launchRocket(mx,my,mz,dx/dl,dy/dl,dz/dl); modAll('shot',mx,my,mz,null,P.weapon); if(P.shotCD<=0){ P.shotCD=4; crime(1,'Shots fired',.5,P.x,P.z,true); } return; }
  flash(mx,my,mz,.28,'#fff2a0',.05); gunS(P.weapon,mx,mz,...w.snd); rumble(P.weapon==='shotgun'?.7:.25,.5,P.weapon==='shotgun'?160:60);
  const ends=[];
  for(let k=0;k<w.pellets;k++){
    const R=makeRay(ang+rnd(-spread,spread),base.p+rnd(-spread,spread)*.6,base.ox,base.oz,base.oy), r=shootRay(R,w.range);
    tracer(mx,my,mz,r.x,r.y,r.z); ends.push(r.x,r.y,r.z);
    if(r.kind==='ped'){ const p=r.hit; p.state='fly'; p.vx=R.hx*4; p.vz=R.hz*4; p.vy=2.5; p.y=.1; if(Math.random()<.4) addCash(p.x,p.z,rnd(10,70)|0,false); crime(1,'Assault',.6,p.x,p.z,true); }
    else if(r.kind==='cop') hitOfficer(r.hit,w.dmg,R.hx,R.hz);
    else if(r.kind==='veh'){ const v=r.hit, part=r.info.part; v.meT=time;
      if(part==='glass'){ breakWindow(v,r.info.face,R.hx,R.hz); damage(v,1,0); if(!P.tipGlass){ P.tipGlass=true; toast('Window smashed. Next shot goes through.','gold'); } }
      else if(part==='driver'){ flash(r.x,r.y,r.z,.24,'#7a0f0f',.1); killDriver(v); }
      else if(part==='tire'){ flash(r.x,r.y,r.z,.14,'#ffcf6a',.05); damage(v,1,0); if(tireHit(v,r.info.i)&&!P.tipTire){ P.tipTire=true; toast('Tire popped. Pop more and it can barely drive.','gold'); } }
      else if(part==='body'){ damage(v,w.veh,0); flash(r.x,r.y,r.z,.18,'#ffcf6a',.06); }
      if(v.role==='cop'&&(v.driver||v.deployed)&&P.copShotCD<=0){ P.copShotCD=5; addStars(1,'Shot at a cop'); } }
    else if(r.kind==='target'){ if(r.hit&&r.hit.onHit) r.hit.onHit(r,R); }
    else if(r.kind==='wall'||r.kind==='ground') flash(r.x,r.y,r.z,.12,'#d9d2c4',.05);
  }
  modAll('shot',mx,my,mz,ends,P.weapon); // online: the others see the tracers and hear it
  if(P.shotCD<=0&&!lkHigh()){ P.shotCD=4; crime(1,v?'Drive-by shooting':'Shots fired',.5,P.x,P.z,true); }
}
// A wreck only counts as your crime if you caused it (v.meT: the last time you shot, rammed or blew something up next to it).
// Cars that other players, the cops or bad luck destroy near you don't put stars on you.
function explode(v){
  if(v.exploded) return; const mine=v.isPlayer||time-(v.meT??-99)<20; onExplode(v); v.exploded=true; v.wrecked=true; v.hp=-999; v.driver=false; v.deadDriver=false; v.m.body.color.set('#141312'); v.vx*=.3; v.vz*=.3;
  const x=v.pos.x, z=v.pos.z, pp=playerPos(), dP=hyp(pp.x-x,pp.z-z);
  for(const f of WINF) breakWindow(v,f,0,0);
  for(const o of officers){ if(!offUp(o)) continue; const dx=o.x-x, dz=o.z-z, d=hyp(dx,dz); if(d<9&&blastHits(x,1,z,o.x,o.z)){ o.hp-=(9-d)*25; o.dead=o.hp<=0; o.state='fly'; o.vx=dx/(d||1)*8; o.vz=dz/(d||1)*8; o.vy=7; o.y=.1; if(o.dead&&!o.thug&&mine) copKilled('Cop killed'); } }
  fireball(x,z); if(HSA()) HSAudio.explosion({x,z},1.3); else { bang(1,1.3,500); thud(1); } shakeAmt=Math.max(shakeAmt,clamp(2-dP/20,0,1.6)); rumble(clamp(1-dP/40,0,1),1,400);
  if(P.car===v) hurt(40); else if(P.mode==='foot'&&dP<9&&blastHits(x,1,z,P.x,P.z)){ hurt((9-dP)*7); const k=(9-dP)/(dP||1)*.6; P.x+=(P.x-x)*k; P.z+=(P.z-z)*k; }
  for(const p of peds){ if(p.state==='down') continue; const dx=p.x-x, dz=p.z-z, d=hyp(dx,dz); if(d<9){ p.state='fly'; p.vx=dx/(d||1)*8; p.vz=dz/(d||1)*8; p.vy=7; p.y=.1; } }
  for(const o of vehicles){ if(o===v||o.exploded) continue; const dx=o.pos.x-x, dz=o.pos.z-z, d=hyp(dx,dz); if(d<9&&blastHits(x,1,z,o.pos.x,o.pos.z)){ if(mine) o.meT=time; o.vx+=dx/(d||1)*(9-d)*2; o.vz+=dz/(d||1)*(9-d)*2; damage(o,(9-d)*6,0); } }
  modAll('boom',x,1,z,9);
  if(mine&&dP<120) crime(2,'Explosion',.9,x,z,true);
}

// ---- drive-by: hold LB (or K) to lean out and aim, RB (or F) to shoot. Without aiming, RB fires where the camera looks ----
let dbCar=null;
function driveBy(dt,pad){
  const v=P.car, aimKey=(pad&&PAD.lb)||!!keys.KeyK, trig=(pad&&PAD.rb)||!!keys.KeyF;
  if((aimKey||trig)&&!CARW.includes(P.weapon)){ // grab the best gun you've got with rounds in it (rifles and launchers stay on the back seat)
    const own=CARW.filter(k=>P.owned[k]&&(P.ammo[k]>0||infAmmo()));
    if(own.length) setWeapon(own[own.length-1]);
    else if(!P.dbKeyPrev) toast('No gun. Grab one, then you can shoot from the car.','');
  }
  P.dbKeyPrev=aimKey||trig;
  const armed=CARW.includes(P.weapon);
  if(aimKey&&armed&&!P.dbAim){ P.dbAim=true; P.dbYaw=angDiff(v.h,camA); P.dbPitch=-.02; } // start aiming wherever the camera is looking
  if(!aimKey||!armed) P.dbAim=false;
  if(P.dbAim){
    if(pad){ P.dbYaw-=PAD.rx*Math.abs(PAD.rx)*2.3*dt; P.dbPitch=clamp(P.dbPitch-PAD.ry*Math.abs(PAD.ry)*.9*dt,-.35,.25); }
    P.dbYaw=angDiff(0,P.dbYaw+((keys.KeyJ?1:0)-(keys.KeyL?1:0))*1.9*dt);
  } else { P.dbYaw=angDiff(v.h,camA); P.dbPitch=-.02; }
  if(P.aimT>0) P.aimT-=dt;
  P.aimHit=armed&&(P.dbAim||P.aimT>0)?shootRay(carAimRay(),WEAPONS[P.weapon].range):null;
  if(armed&&trig&&(!P.trigPrev||WEAPONS[P.weapon].auto)) fire();
  P.trigPrev=trig;
}
function dbPose(){ // Dev turns in his seat and holds the gun out toward the aim
  const v=P.car, on=!!v&&P.weapon!=='fists'&&(P.dbAim||P.aimT>0);
  if(dbCar&&dbCar!==v){ dbCar.m.drv.up.rotation.y=0; dbCar=null; }
  for(const k in carGuns){ const g=carGuns[k], vis=on&&k===P.weapon; if(vis&&g.parent!==v.m.drv.up) v.m.drv.up.add(g); g.visible=vis; }
  if(!v) return; dbCar=v; v.m.drv.up.rotation.y=on?clamp(P.dbYaw,-1.4,1.4):0;
}
