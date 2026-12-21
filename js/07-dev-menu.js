// Heat Six · The dev menu.
// ================= dev mode =================
// Only for the owners' accounts (cmOwnerSet in 50-community.js): ` (backquote) on the keyboard, or pause and press X on the controller.
// Settings are remembered in this browser, but dev mode stays off until the game knows an owner is signed in.
const DEV={on:false,god:true,ghost:false,ammo:true,boxes:false};
try{ const s=JSON.parse(localStorage.getItem('heatsix-dev')||'{}'); for(const k in DEV) if(typeof s[k]==='boolean') DEV[k]=s[k]; }catch(e){}
let devWas=DEV.on; DEV.on=false; // (cmOwnerSet turns it back on for an owner)
function devSave(){ try{ localStorage.setItem('heatsix-dev',JSON.stringify(DEV)); }catch(e){} }
function god(){ return DEV.on&&DEV.god; }
function infAmmo(){ return DEV.on&&DEV.ammo; }
const STEPS=['Get in your car','Drive to Kensington','Shake the crew','Stash the bag','Replay the job'];
const onOff=b=>b?'On':'Off';
let devSel=0, devSpawned=null, devRamp=0, devRide=0; const DEVRIDES=['super','muscle','pickup','offroad','armored','sportbike'];
// ---- an amount of money to add or take away: type any number, or step through round amounts with left and right (both dev menus use it) ----
const DAMT={v:10000,fresh:true,P:[100,500,1000,5000,10000,25000,50000,100000,250000,500000,1000000,5000000,10000000]};
function damtStep(d){ const L=DAMT.P; let i=L.findIndex(x=>x>=DAMT.v); if(i<0) i=L.length; i=d>0?(L[i]===DAMT.v?i+1:i):i-1; DAMT.v=L[clamp(i,0,L.length-1)]; DAMT.fresh=true; }
function damtKey(e){ const c=e.code; // true: the key changed the amount
  if(/^(Digit|Numpad)[0-9]$/.test(c)){ const d=+c.slice(-1); DAMT.v=DAMT.fresh?d:Math.min(999999999,DAMT.v*10+d); DAMT.fresh=false; return true; }
  if(c==='Backspace'||c==='Delete'){ DAMT.v=DAMT.fresh?0:Math.floor(DAMT.v/10); DAMT.fresh=false; return true; }
  if(c==='ArrowLeft'||c==='KeyA'){ damtStep(-1); return true; } if(c==='ArrowRight'||c==='KeyD'){ damtStep(1); return true; } return false; }
const damtTxt=()=>'$'+DAMT.v.toLocaleString('en-CA')+(DAMT.fresh?'':'_');
const DEVI=[
  {t:'Dev mode',v:()=>onOff(DEV.on),f(){ DEV.on=!DEV.on; if(DEV.on&&DEV.ghost) clearStars(); return DEV.on?'Dev mode on. Everything below works now.':'Dev mode off. Back to normal rules.'; }},
  {t:'God mode: no damage, no cuffs',v:()=>onOff(DEV.god),f(){ DEV.god=!DEV.god; return 'God mode '+onOff(DEV.god).toLowerCase(); }},
  {t:'Cops ignore you',v:()=>onOff(DEV.ghost),f(){ DEV.ghost=!DEV.ghost; if(DEV.ghost) clearStars(); return DEV.ghost?'Cops will ignore you':'Cops are back on the job'; }},
  {t:'Infinite ammo',v:()=>onOff(DEV.ammo),f(){ DEV.ammo=!DEV.ammo; return 'Infinite ammo '+onOff(DEV.ammo).toLowerCase(); }},
  {t:'Show hitboxes',v:()=>onOff(DEV.boxes),f(){ DEV.boxes=!DEV.boxes; return DEV.boxes?'Hitboxes on: yellow body, cyan glass, orange tires, red people':'Hitboxes off'; }},
  {t:'Amount: type a number, or ← →',amt:true,v:damtTxt,f(){ damtStep(1); return null; }},
  {t:'Add that much money',v:()=>'+$'+DAMT.v.toLocaleString('en-CA'),f(){ P.cash+=DAMT.v; DAMT.fresh=true; return 'Added $'+DAMT.v.toLocaleString('en-CA')+'. You now have $'+P.cash.toLocaleString('en-CA'); }},
  {t:'Take that much away',v:()=>'−$'+DAMT.v.toLocaleString('en-CA'),f(){ const n=Math.min(P.cash,DAMT.v); P.cash-=n; DAMT.fresh=true; return 'Took away $'+n.toLocaleString('en-CA')+'. You now have $'+P.cash.toLocaleString('en-CA'); }},
  {t:'Give every gun and ammo',f(){ for(const k of WORDER){ if(k==='fists') continue; P.owned[k]=true; if(!melee(k)) P.ammo[k]=Math.max(P.ammo[k]||0,WEAPONS[k].give*4); } if(P.weapon==='fists') setWeapon('pistol'); return 'Every weapon, fully loaded (hold '+KEYL[inputMode].wheel+' for the wheel)'; }},
  {t:'Heal Dev and fix the car',f(){ P.hp=100; if(P.car) repair(P.car); return P.car?'Healed, and the car is like new':'Healed'; }},
  {t:'Add a wanted star',f(){ if(DEV.ghost){ devMsg('Turn off "Cops ignore you" first'); return null; } addStars(1,'Dev: wanted'); return 'Wanted level: '+WA.stars+' star'+(WA.stars>1?'s':''); }},
  {t:'Max wanted level (6 stars)',f(){ if(DEV.ghost){ devMsg('Turn off "Cops ignore you" first'); return null; } addStars(MAXSTARS,'Dev: wanted'); return 'Wanted level: '+WA.stars+' stars'; }},
  {t:'Clear wanted level',f(){ clearStars(); return 'Heat cleared'; }},
  {t:'Skip mission step',v:()=>ST.m?ST.m.name+' '+(ST.i+1)+'/'+ST.steps.length:SM.act>=0?SJ[SM.act].name:STEPS[M.phase],close:true,f(){ return skipStep(); }},
  {t:'Teleport to GPS target',close:true,f(){ return devTeleport(); }},
  {t:'Spawn a sports car',close:true,f(){ return devSpawnCar('sports'); }},
  {t:'Spawn a motorcycle',close:true,f(){ return devSpawnCar('bike'); }},
  {t:'Spawn a new ride (press again for the next)',v:()=>SPEC[DEVRIDES[devRide%DEVRIDES.length]].nm,close:true,f(){ return devSpawnCar(DEVRIDES[devRide++%DEVRIDES.length]); }},
  {t:'Teleport to a stunt ramp',v:()=>'#'+(devRamp%RAMPS.length+1),close:true,f(){ return devToRamp(); }}
];
const devEl=$('devl');
function devMsg(t){ $('devmsg').textContent=t; }
function renderDev(){
  devEl.innerHTML=DEVI.map((it,i)=>{ const v=it.v?it.v():''; return `<button class="dv${i===devSel?' sel':''}${i&&!DEV.on?' off':''}" data-i="${i}" tabindex="-1"><span>${it.t}</span>${v?`<b class="${v==='On'?'on':v==='Off'?'no':''}">${v}</b>`:''}</button>`; }).join('');
}
function devHL(){ [...devEl.children].forEach((b,i)=>b.classList.toggle('sel',i===devSel)); }
function devNav(d){ devSel=(devSel+d+DEVI.length)%DEVI.length; if(DEVI[devSel].amt){ DAMT.fresh=true; renderDev(); } devHL(); const b=devEl.children[devSel]; if(b&&b.scrollIntoView) b.scrollIntoView({block:'nearest'}); }
function devAct(){
  const it=DEVI[devSel]; if(devSel>0&&!DEV.on){ devMsg('Turn dev mode on first (top row)'); return; }
  const msg=it.f(); devSave(); renderDev(); if(msg==null) return; devMsg(msg);
  // actions never close the menu: you close it yourself (B / Esc / `), so you can teleport, then spawn a car, then close
}
function openDev(){ if(state!=='play'&&state!=='pause') return; if(!ONL.devOk) return; if(ONL.on){ if(state==='pause') setPause(false); onlDevMenu(); return; } state='dev'; $('pause').hidden=true; $('devm').hidden=false; for(const k in keys) keys[k]=false;
  $('devh').textContent=inputMode==='pad'?'D-pad or left stick to pick, A to use, B to close.':'Arrow keys or W/S to pick, Enter to use, Esc or ` to close. Or just click.';
  devMsg(DEV.on?'':'Dev mode is off. Turn it on to use the rest.'); renderDev(); holdAudio(true); }
function closeDev(){ if(state!=='dev') return; $('devm').hidden=true; state='play'; holdAudio(false); }
devEl.addEventListener('click',e=>{ const b=e.target.closest('.dv'); if(!b) return; devSel=+b.dataset.i; devAct(); });
devEl.addEventListener('mousemove',e=>{ const b=e.target.closest('.dv'); if(b&&+b.dataset.i!==devSel){ devSel=+b.dataset.i; devHL(); } });
$('devbtn').addEventListener('click',()=>openDev());
function skipStep(){
  if(ST.m){ const m=ST.m, i=ST.i; if(CUT.on) endCut(true); if(ST.m===m&&ST.i===i&&!ST.failing&&!ST.ko) stGo(i+1); return 'Skipped: '+m.name+', step '+(i+1); } // story missions: on to the next step
  if(SM.act>=0){ const k=SM.act; if(CUT.on) endCut(true); if(SM.act===k){ smClean(); smDone(k); } return 'Skipped: '+SJ[k].name; } // Southbound, Low Water, Seventh Inning have no steps: pass the whole job
  const p=M.phase;
  if(p===0){ M.phase=1; BAG.where='held'; jobIntro(); } // you grab the bag on your way
  else if(p===1) startAmbush();
  else if(p===2){ for(const c of M.crew) if(!c.removed&&!c.isPlayer) removeVehicle(c); M.crew=[]; for(const o of officers) if(o.thug&&o.active) retireOfficer(o); clearStars(); M.phase=3; }
  else if(p===3){ clearStars(); STASH.t=-1; lockDoor.rotation.y=0; finishJob(); }
  else { resetMission(); banner('Back Seat','Run it back. The duffel is in your car on Front St.'); }
  return 'Skipped: '+STEPS[p];
}
function devTeleport(){
  const tg=objTarget; if(!tg){ devMsg('No GPS target right now (free roam has none)'); return null; }
  if(tg===devCar.pos&&!P.car){ const q=carToWorld(devCar,devCar.s.w/2+1.2,0); P.x=q.x; P.z=q.z; resolve(P,.55); return 'Teleported next to your car'; }
  const T=nearRoad(tg.x,tg.z), k=T.off>3?3/T.off:0, x=T.x+(tg.x-T.x)*k, z=T.z+(tg.z-T.z)*k;
  for(const v of [...vehicles]) if(v!==P.car&&v.role==='traffic'&&hyp(v.pos.x-x,v.pos.z-z)<9) placeOnRoad(v,x,z,60,200);
  if(P.car){ const v=P.car, ux=T.b[0]-T.a[0], uz=T.b[1]-T.a[1]; let s=Math.sin(v.h)*ux+Math.cos(v.h)*uz>=0?1:-1;
    if(!legalDir(T.a[0],T.a[1],[ux*s,uz*s])) s=-s; // land facing the legal way
    v.pos.set(x,0,z); v.air=false; v.vy=0; v.vx=v.vz=0; v.h=Math.atan2(ux*s,uz*s); v.mesh.rotation.set(0,v.h,0); camA=v.h; }
  P.x=x; P.z=z; GPS.t=0; return 'Teleported to the GPS target';
}
function devSpawnCar(type){
  if(devSpawned&&!devSpawned.removed&&!devSpawned.isPlayer&&devSpawned.role==='parked') removeVehicle(devSpawned);
  const pp=playerPos(), h=P.car?P.car.h:P.h, fx=Math.sin(h), fz=Math.cos(h), bk=!!SPEC[type].bike, o=bk?4:SPEC[type].L/2+4.2;
  const v=newVehicle(type,pick(['#d7262e','#ffc23d','#1f4e8c','#f2f2f2']),'parked',pp.x+fx*o,pp.z+fz*o,h); resolveCar(v); devSpawned=v;
  return SPEC[type].nm+' parked in front of you';
}
function devToRamp(){ // line up 70 m before a ramp, pointed at it
  const r=RAMPS[devRamp++%RAMPS.length], x=r.x-r.dx*70, z=r.z-r.dz*70, h=Math.atan2(r.dx,r.dz);
  for(const v of [...vehicles]) if(v!==P.car&&v.role==='traffic'&&hyp(v.pos.x-x,v.pos.z-z)<12) placeOnRoad(v,x,z,60,200);
  if(P.car){ const v=P.car; v.pos.set(x,0,z); v.air=false; v.vy=0; v.pitch=0; v.vx=v.vz=0; v.h=h; v.mesh.rotation.set(0,h,0); }
  P.x=x; P.z=z; P.h=h; camA=h; return P.car?'Lined up with a ramp. Floor it.':'At a ramp. Grab a ride and floor it.';
}

// ---- dev: draw the hit boxes (the same boxes the bullets test against) ----
const HBG=new THREE.EdgesGeometry(new THREE.BoxGeometry(1,1,1)), HBC={body:'#ffd23d',cab:'#3ddcff',tire:'#ff8a1f',rider:'#ff3b3b',drv:'#ff3b3b'}, HBM={};
const hbMat=k=>HBM[k]||(HBM[k]=new THREE.LineBasicMaterial({color:HBC[k]||'#fff',depthTest:false,transparent:true}));
const HBP=[]; let hbOn=false;
function hbPerson(k,x,y,z,r,h){ let m=HBP[k]; if(!m){ m=new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.CylinderGeometry(1,1,1,10)),hbMat('rider')); m.renderOrder=9; scene.add(m); HBP[k]=m; } m.visible=true; m.position.set(x,y+h/2,z); m.scale.set(r,h,r); }
function debugBoxes(){
  const on=DEV.on&&DEV.boxes, pp=playerPos();
  for(const v of vehicles){ const near=on&&hyp(v.pos.x-pp.x,v.pos.z-pp.z)<60;
    if(!v.hb){ if(!near) continue; v.hb=[]; const par=v.s.bike?v.m.inner:v.mesh;
      for(const pt of [...v.s.parts,...(v.s.bike?[]:[{k:'drv',mn:v.s.drvBox.mn,mx:v.s.drvBox.mx}])]){ const m=new THREE.LineSegments(HBG,hbMat(pt.k)); m.renderOrder=9;
        m.position.set((pt.mn[0]+pt.mx[0])/2,(pt.mn[1]+pt.mx[1])/2,(pt.mn[2]+pt.mx[2])/2); m.scale.set(pt.mx[0]-pt.mn[0],pt.mx[1]-pt.mn[1],pt.mx[2]-pt.mn[2]); m.userData.k=pt.k; par.add(m); v.hb.push(m); } }
    for(const m of v.hb) m.visible=near&&((m.userData.k!=='rider'&&m.userData.k!=='drv')||v.driver||v.isPlayer||v.deadDriver); }
  let k=0;
  if(on){ for(const p of peds) if((p.state==='walk'||p.state==='flee')&&hyp(p.x-pp.x,p.z-pp.z)<60) hbPerson(k++,p.x,p.y,p.z,.5,1.95);
    for(const o of officers) if(o.active&&hyp(o.x-pp.x,o.z-pp.z)<60) hbPerson(k++,o.x,o.y,o.z,.5,1.95);
    if(P.mode==='foot') hbPerson(k++,P.x,dev.g.position.y,P.z,.55,1.95); }
  for(;k<HBP.length;k++) HBP[k].visible=false;
}

