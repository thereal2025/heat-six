// Heat Six · The wanted level, the first mission (Back Seat), GPS and the player's basic actions.
// ================= wanted level =================
// Cops only know where you are while one of them can SEE you (or right after a crime is called in).
// Break line of sight and they drive to where they last saw you; stay hidden long enough and the stars clear.
const WA={stars:0,evade:0,seen:false,spawnT:0,cuff:0,alert:0,lastSeen:null,heat:0,sStars:0,rbT:12};
// Heat: crimes add heat and the stars come from it. 1★ at 1 heat, 2★ at 4, 3★ at 10, 4★ at 22, 5★ at 40, 6★ (the 6ix) at 65.
// Cops have to see it, or a witness on the street has to call it in (a call counts for less). A chase in plain sight slowly
// adds heat, but only up to 4★: 5 and 6 stars take real mayhem (cop kills, explosions, their cars). Escaping works like before.
const HEAT_T=[0,1,4,10,22,40,65], MAXSTARS=6;
const HEAT_OF={'Reckless driving':1,'Hit & run':2,'Assault':1.5,'Shots fired':2,'Drive-by shooting':3,'Carjacking':2,'Bike jacking':2,'Boat jacking':2,'Hijacking':3,
  'Murder':4,'Explosion':4,'Armed robbery':5,'Rammed a cop':2.5,'Hit a cop':3,'Attacked a cop':3,'Shot at a cop':3,'Silent alarm: armed robbery':6,
  'Somebody called it in':6,'Stole an aircraft':6,'Cop killed':10,'Ran down a cop':10};
const STAR_NOTE=['','','','3 stars: they shoot on sight','4 stars: roadblocks ahead','5 stars: tactical units','6 stars: the whole 6ix is after you'];
const starsFor=h=>{ let s=0; while(s<MAXSTARS&&h>=HEAT_T[s+1]) s++; return s; };
function waSync(){ if(WA.stars!==WA.sStars){ WA.stars=clamp(WA.stars,0,MAXSTARS); WA.heat=HEAT_T[WA.stars]; WA.sStars=WA.stars; } } // something set the stars directly (a respray, a clear)
function heatFor(label,n){ if(label==='Stole a cop car') return n>=2?6:3.5; const h=HEAT_OF[label]; return h!=null?h:n*3; }
function starNote(s){ if(s>=3&&STAR_NOTE[s]) setTimeout(()=>toast(STAR_NOTE[s],'red'),1300); }
const isCop=v=>v.role==='cop'&&v.driver&&!v.wrecked&&!v.isPlayer;
function solidAt(x,z){
  const arr=COL.get((Math.floor(x/CELL)+100)*1000+Math.floor(z/CELL)+100);
  if(arr) for(const b of arr) if(!b.see&&x>b.minx&&x<b.maxx&&z>b.minz&&z<b.maxz) return true;
  for(const t of trams){ const b=t.box; if(x>b.minx&&x<b.maxx&&z>b.minz&&z<b.maxz) return true; }
  return false;
}
// the first wall a straight line (a -> b, at heights ay -> by) runs into: a fraction 0..1, or 2 if nothing's in the way.
// Exact box tests, so even a thin shop wall stops a bullet; trees, posts and pillars (see:true) don't.
function segBox(ax,az,dx,dz,ay,dy,b,h,best){
  let t0=0,t1=1;
  if(Math.abs(dx)<1e-9){ if(ax<=b.minx||ax>=b.maxx) return best; } else { let u=(b.minx-ax)/dx, w=(b.maxx-ax)/dx; if(u>w){const q=u;u=w;w=q;} if(u>t0)t0=u; if(w<t1)t1=w; }
  if(Math.abs(dz)<1e-9){ if(az<=b.minz||az>=b.maxz) return best; } else { let u=(b.minz-az)/dz, w=(b.maxz-az)/dz; if(u>w){const q=u;u=w;w=q;} if(u>t0)t0=u; if(w<t1)t1=w; }
  if(t0>t1||t0>=best) return best;
  if(ay+dy*t0>=h){ if(dy>=0||ay+dy*t1>=h) return best; t0=(h-ay)/dy; if(t0>t1||t0>=best) return best; } // over the top (or coming down onto it)
  return t0;
}
function segHit(ax,az,bx,bz,ay,by){
  if(ay===undefined) ay=1.4; if(by===undefined) by=ay; const dx=bx-ax, dz=bz-az, dy=by-ay; let best=2;
  const i0=Math.floor(Math.min(ax,bx)/CELL), i1=Math.floor(Math.max(ax,bx)/CELL), j0=Math.floor(Math.min(az,bz)/CELL), j1=Math.floor(Math.max(az,bz)/CELL);
  for(let i=i0;i<=i1;i++) for(let j=j0;j<=j1;j++){ const arr=COL.get((i+100)*1000+j+100); if(arr) for(const b of arr) if(!b.see) best=segBox(ax,az,dx,dz,ay,dy,b,b.h,best); }
  for(const t of trams) best=segBox(ax,az,dx,dz,ay,dy,t.box,3.6,best);
  return best;
}
function los(ax,az,bx,bz){ return segHit(ax,az,bx,bz,1.5,1.5)>1; }
// Every shot at you goes through here (cops, guards, gunmen, boats, helicopters): from the shooter (ax,ay,az), out of the muzzle at
// (mx,my,mz), toward (tx,ty,tz). The first wall stops it: the tracer ends there with a puff of dust, and it can't hurt you. true = it got through.
function foeShot(ax,ay,az,mx,my,mz,tx,ty,tz){
  const t=segHit(ax,az,tx,tz,ay,ty); if(t>1){ tracer(mx,my,mz,tx,ty,tz,'#ffd27a'); return true; }
  const x=ax+(tx-ax)*t, y=ay+(ty-ay)*t, z=az+(tz-az)*t; if(hyp(x-ax,z-az)>hyp(mx-ax,mz-az)+.3) tracer(mx,my,mz,x,y,z,'#ffd27a'); flash(x,y,z,.14,'#d9d2c4',.06); return false; }
// does a blast at (x,y,z) reach (tx,tz), or is there a wall in between?
function blastHits(x,y,z,tx,tz,ty){ return segHit(x,z,tx,tz,Math.max(y,.6),ty===undefined?1.1:ty)>1; }
const NEARBY=5; // this close they notice you even round a corner (but they still need a clear line to shoot)
function copSees(v,pp){ const d=hyp(v.pos.x-pp.x,v.pos.z-pp.z), k=disguised()?.45:1; return d<NEARBY*k||(d<65*k&&los(v.pos.x,v.pos.z,pp.x,pp.z)); } // a new paint job: they have to get much closer to recognise you
function addStars(n,label,k,minStars){ // k: how sure they are (a witness's call counts for less) · minStars: never less than this
  if(DEV.on&&DEV.ghost) return; // dev: cops ignore you
  waSync(); const b=WA.stars, pp=playerPos();
  if(label==='Dev: wanted') WA.heat=HEAT_T[Math.min(MAXSTARS,WA.stars+n)];
  else WA.heat=Math.max(WA.heat+heatFor(label,n)*(k||1),HEAT_T[1],minStars?HEAT_T[minStars]:0);
  WA.stars=WA.sStars=starsFor(WA.heat); WA.evade=0; WA.alert=6; WA.lastSeen={x:pp.x,z:pp.z}; WA.look=lookSig(P.car); WA.disg=false;
  if(WA.stars>b){ toast('★'.repeat(WA.stars-b)+' '+label,'red'); starNote(WA.stars); }
  if(b===0&&!P.heatTip){ P.heatTip=true; setTimeout(()=>toast('Get out of sight to lose them','gold'),1400); }
}
function crime(n,label,chance,x,z,loud){
  scare(x,z,loud?45:22); const pp=playerPos();
  const seen=vehicles.some(v=>isCop(v)&&(copSees(v,pp)||(loud&&hyp(v.pos.x-pp.x,v.pos.z-pp.z)<90)))
    || officers.some(o=>offUp(o)&&!o.thug&&(offSees(o,pp)||(loud&&hyp(o.x-pp.x,o.z-pp.z)<90)));
  if(seen) addStars(n,label);
  else if(Math.random()<chance&&peds.some(p=>(p.state==='walk'||p.state==='flee')&&Math.abs(p.x-x)<38&&Math.abs(p.z-z)<38)) addStars(n,label,.6); // a witness calls it in
}
function clearStars(){ WA.stars=0; WA.heat=0; WA.sStars=0; WA.evade=0; WA.cuff=0; WA.alert=0; WA.lastSeen=null; for(const v of vehicles) if(v.role==='cop'&&v.ai==='chase'){ snapRoad(v); } }
function spawnChaser(role){
  const pp=playerPos(), tac=role==='cop'&&WA.stars>=5&&Math.random()<.5, v=newVehicle(role==='cop'&&!tac?'sedan':'suv',role==='cop'&&!tac?'#f4f4f4':'#141518',role); // 5+ stars: black tactical SUVs join in
  if(!placeOnRoad(v,pp.x,pp.z,role==='cop'?90:55,role==='cop'?160:115,role==='crew')){ removeVehicle(v); return null; }
  v.ai='chase'; return v;
}
function wanted(dt){
  waSync(); if(WA.stars<=0){ WA.cuff=0; return; }
  const pp=playerPos(), inCar=P.mode==='car', sp=inCar?hyp(P.car.vx,P.car.vz):0; let near=1e9, seen=false, chasing=0, grab=false;
  WA.alert=Math.max(0,WA.alert-dt);
  for(const v of vehicles){ if(!isCop(v)) continue; const d=hyp(v.pos.x-pp.x,v.pos.z-pp.z);
    v.sees=copSees(v,pp);
    if(v.sees){ seen=true; if(v.ai!=='chase'){ v.ai='chase'; v.wp=null; } }
    else if(WA.alert>0&&v.ai!=='chase'&&d<200){ v.ai='chase'; v.wp=null; }
    // caught up and stopped: the officers get out
    if(v.ai==='chase'&&v.sees&&P.lock<=0&&v.deployCD<=0&&hyp(v.vx,v.vz)<2.5&&((!inCar&&d<24)||(inCar&&sp<4&&d<16))) deploy(v);
    if(v.ai==='chase'){ chasing++; if(d<near&&v.sees&&los(v.pos.x,v.pos.z,pp.x,pp.z)) near=d; } } // (they can't cuff you through a wall)
  for(const o of officers){ if(!offUp(o)||o.thug) continue; chasing++; const d=hyp(o.x-pp.x,o.z-pp.z); if(offSees(o,pp)) seen=true; if(o.state!=='return'&&d<(inCar?3.4:2.3)&&los(o.x,o.z,pp.x,pp.z)) grab=true; }
  if(airSees()) seen=true; // the police helicopter has eyes on you
  WA.seen=seen; const known=seen||WA.alert>0;
  if(known){ WA.lastSeen={x:pp.x,z:pp.z}; WA.evade=0; }
  if(seen){ WA.look=lookSig(P.car); WA.disg=false; } // they've seen what you're driving now
  else { WA.evade+=dt; if(WA.evade>5+WA.stars*2){ clearStars(); toast('Lost the heat','green'); return; } }
  // a long chase in plain sight escalates on its own, but only as far as 4 stars
  if(seen&&chasing>0&&P.lock<=0&&WA.heat<HEAT_T[4]+3){ WA.heat=Math.min(HEAT_T[4]+3,WA.heat+dt*.09); const s=starsFor(WA.heat);
    if(s>WA.stars){ const b=WA.stars; WA.stars=WA.sStars=s; toast('★'.repeat(s-b)+' The chase drags on: more units','red'); starNote(s); } }
  WA.spawnT-=dt; if(known&&chasing<WA.stars&&WA.spawnT<=0){ spawnChaser('cop'); WA.spawnT=[4,4.5,4,3.5,3,2.6,2.2][WA.stars]; }
  if(P.lock<=0&&!god()&&!TRANSIT.riding()&&!lkSafe()&&(grab||near<(inCar?7.5:6.5))&&(!inCar||sp<3)) WA.cuff+=COPX.upT>0?0:dt/(P.fly&&grab?2.4:P.wet?1.9:2.6); else WA.cuff=Math.max(0,WA.cuff-dt*.8); // they can't cuff you through a bus window
  if(WA.cuff>=1){ WA.cuff=0; knockout('cuffed'); return; }
  // at 3+ stars, cops who can see you open fire
  if(WA.stars>=3&&P.lock<=0) for(const v of vehicles){
    if(!isCop(v)||v.ai!=='chase'||!v.sees) continue; const d=hyp(v.pos.x-pp.x,v.pos.z-pp.z); if(d>32||!los(v.pos.x,v.pos.z,pp.x,pp.z)) continue;
    if(v.shootT===undefined) v.shootT=rnd(.6,1.4); v.shootT-=dt; if(v.shootT>0) continue; v.shootT=WA.stars>=5?rnd(.75,1.5):rnd(1.1,2.1);
    const hitP=Math.random()<(P.mode==='foot'?.4:.28), ox=hitP?0:rnd(-3,3), oz=hitP?0:rnd(-3,3);
    const clear=foeShot(v.pos.x,1.5,v.pos.z,v.pos.x,1.5,v.pos.z,pp.x+ox,1.2,pp.z+oz); gunS('cop',v.pos.x,v.pos.z,.3*(1-d/45),.15,2800);
    if(hitP&&clear&&!lkHigh()){ if(P.car) hitPlayerCar(P.car,v.pos.x,v.pos.z,5); else hurt(7); }
  }
}

// ================= mission: Back Seat =================
const M={phase:0,crew:[]};
let objText='', objTarget=null;
function setObj(t,target){ objText=t; objTarget=target||null; }
function mission(){
  if(ONL.on){ onlObjective(); return; } // online: no story, just what you're doing right now
  const pp=playerPos();
  if(M.phase===0){ setObj("Get in your car. The duffel's in the back seat.",devCar.pos);
    if(P.car===devCar){ M.phase=1; bagCut(jobIntro); } }
  else if(M.phase===1){ setObj('Drive the duffel to Kensington Market',KENS);
    if(hyp(pp.x-KENS.x,pp.z-KENS.z)<11) startAmbush(); }
  else if(M.phase===2){
    const onFoot=c=>c.crew.some(o=>o.active&&!o.dead); // its shooters are out and still fighting
    M.crew=M.crew.filter(c=>{ if(c.removed) return false;
      if(onFoot(c)) return true;
      if(!c.isPlayer&&hyp(c.pos.x-pp.x,c.pos.z-pp.z)>140){ toast('Shook a crew SUV','green'); removeVehicle(c); return false; }
      if(c.wrecked||c.deadDriver||c.isPlayer||!c.driver){ if(!c.isPlayer){c.role='abandoned';c.driver=false;c.ai='none';} toast('Crew SUV down','green'); return false; }
      return true; });
    const thugs=officers.filter(o=>o.thug&&offUp(o)).length;
    setObj(M.crew.length?`Shake the crew: ${M.crew.length} black SUV${M.crew.length>1?'s':''}${thugs?` · ${thugs} shooter${thugs>1?'s':''} on foot`:' on your tail'}`:'Now lose the cops');
    if(!M.crew.length&&WA.stars===0){ M.phase=3; toast('Clear. Stash the bag.','gold'); } }
  else if(M.phase===3){ const d=hyp(pp.x-LOCK.x,pp.z-LOCK.z);
    setObj(WA.stars?'Lose the heat, then take the bag to the ferry lockers'
      :P.mode==='car'?(d>40?'Take the bag to the ferry lockers':'Park, then walk the bag to locker 66')
      :'Carry the bag to locker 66 (the gold door)',LOCK); }
  else if(!modAny('story')) setObj(`Free roam: rob stores, ride the TTC, explore. Replay "Back Seat" from Jobs on your phone (${KEYL[inputMode].phone})`);
}
// ---- the locker: walk up with the bag and press use; the door swings open, the bag goes in, done ----
const STASH={t:-1,from:null};
function nearLocker(){ return M.phase===3&&BAG.where==='held'&&P.mode==='foot'&&!P.fly&&STASH.t<0&&hyp(P.x-LOCK.x,P.z-LOCK.z)<2.6; }
function stashBag(){
  if(WA.stars>0){ toast('Not with cops on you. Lose the heat first.','red'); return; }
  STASH.t=0; P.h=Math.atan2(LOCK.x-P.x,LKZ-P.z); P.aimT=0;
  BAG.m.getWorldPosition(V3); STASH.from={x:V3.x,y:V3.y,z:V3.z}; scene.add(BAG.m); BAG.m.position.copy(V3); BAG.m.rotation.set(0,0,0);
  BAG.where='anim'; strap.visible=false; door();
}
function updateStash(dt){
  if(STASH.t<0) return; const t=STASH.t+=dt;
  const open=t<.4?t/.4:t<1.15?1:Math.max(0,1-(t-1.15)/.35); lockDoor.rotation.y=-1.8*Math.sin(open*Math.PI/2);
  const k=clamp((t-.35)/.6,0,1), e=k*k*(3-2*k), f=STASH.from, tx=LOCK.x, ty=1.35, tz=LKZ-.3; // the bag arcs from Dev's back into the locker
  BAG.m.position.set(f.x+(tx-f.x)*e, f.y+(ty-f.y)*e+Math.sin(e*Math.PI)*.35, f.z+(tz-f.z)*e);
  if(t>=1.55){ STASH.t=-1; lockDoor.rotation.y=0; blip(160,.1,'square',.15,90); finishJob(); }
}
function jobIntro(){ banner('Back Seat','A passenger ditched a duffel full of cash in your car. Then a text: "Bring it to Kensington. Now."'); }
function startAmbush(){ const pp=playerPos(); M.phase=2;
  for(let k=0;k<2;k++){ const c=spawnChaser('crew'); if(c) M.crew.push(c); }
  scare(pp.x,pp.z,40);
  ambushCut(M.crew[0],()=>{ addStars(2,'Somebody called it in'); banner("It's a setup","Nobody's waiting for you. Two black SUVs are. And someone called the cops.",'red'); }); }
function finishJob(){ M.phase=4; BAG.where='locker'; P.cash+=25000; chime(); banner('Job done',"+$25,000. The bag's in locker 66 by the ferry. Nobody followed you. Probably.",'gold'); }
function bsQuit(quiet){ if(!STORY.bs||M.phase>=4) return; // end a replay of Back Seat: back to free roam, story progress untouched
  for(const c of M.crew) if(!c.removed&&!c.isPlayer) removeVehicle(c); M.crew=[]; for(const o of officers) if(o.thug&&o.active) retireOfficer(o);
  STASH.t=-1; lockDoor.rotation.y=0; M.phase=4; BAG.where='locker'; clearStars(); if(!quiet) toast('Back Seat: you walked away. Your story progress is safe.',''); }
function resetMission(){
  for(const c of M.crew) if(!c.removed&&!c.isPlayer) removeVehicle(c); M.crew=[]; M.phase=0;
  for(const o of officers) if(o.thug&&o.active) retireOfficer(o);
  BAG.where='car'; STASH.t=-1; lockDoor.rotation.y=0; P.fly=null;
  if(P.car) exitCar(true);
  repair(devCar); devCar.pos.set(CAR0.x,0,CAR0.z); devCar.h=-Math.PI/2; devCar.mesh.rotation.set(0,devCar.h,0); devCar.vx=devCar.vz=0; devCar.driver=false; devCar.ai='none';
  for(const v of vehicles) if(v!==devCar&&hyp(v.pos.x-CAR0.x,v.pos.z-CAR0.z)<6) v.pos.x-=10;
  P.x=START.x; P.z=START.z; P.h=START.h;
}

// ================= GPS =================
// Fastest legal drive to the objective: roads only, one-way streets respected, no U-turns at intersections,
// a time cost for every turn, and quick roads (Lake Shore) preferred over the streetcar streets (Queen, King).
// It re-plans four times a second from wherever you are, so missing a turn just gives you a new route.
const GH=JMAX-JMIN+1, GN=(IMAX-IMIN+1)*GH*4, gDist=new Float64Array(GN), gPrev=new Int32Array(GN), gDone=new Uint8Array(GN);
// the queue of crossings still to look at, nearest first (a tie goes to the lower number, the order the plain search used, so the route comes out exactly the same)
const gHK=new Float64Array(GN*4+8), gHI=new Int32Array(GN*4+8); let gHN=0;
function gPush(c,q){ let i=gHN++; while(i>0){ const p=(i-1)>>1; if(gHK[p]<c||gHK[p]===c&&gHI[p]<q) break; gHK[i]=gHK[p]; gHI[i]=gHI[p]; i=p; } gHK[i]=c; gHI[i]=q; }
function gPop(){ const c=gHK[--gHN], q=gHI[gHN]; let i=0; for(;;){ let l=2*i+1; if(l>=gHN) break; const r=l+1; if(r<gHN&&(gHK[r]<gHK[l]||gHK[r]===gHK[l]&&gHI[r]<gHI[l])) l=r; if(gHK[l]>c||gHK[l]===c&&gHI[l]>q) break; gHK[i]=gHK[l]; gHI[i]=gHI[l]; i=l; } gHK[i]=c; gHI[i]=q; }
const sid=(i,j,d)=>((i-IMIN)*GH+(j-JMIN))*4+d;      // search state: intersection + the direction you arrived in
const dirIx=(dx,dz)=>dx>0?0:dx<0?1:dz>0?2:3;        // index into DIRS; d^1 is the opposite direction
const roadSpeed=(i,j,d)=>d>1?1:j===JMAX?1.3:(j===0||j===1||j===-2)?.8:1; // Lake Shore is quick; streetcar streets are slow (the DVP is up on the highway now, not a street)
const tieBias=(i,j,d)=>((i*73+j*151+d*37)&7)*.06;  // breaks exact ties the same way every time, so the line doesn't flicker
const TURN=22, UTURN=70;
const GPS={route:null,t:0,wrong:false};
function nearRoad(x,z){ // nearest point on a road centreline, and the block (a to b) it sits on
  const vi=clamp(Math.round(x/CELL),IMIN,IMAX), vz=clamp(z,JMIN*CELL,JMAX*CELL), dv=hyp(x-vi*CELL,z-vz);
  const hj=clamp(Math.round(z/CELL),JMIN,JMAX), hx=clamp(x,IMIN*CELL,IMAX*CELL), dh=hyp(x-hx,z-hj*CELL);
  if(dv<dh){ const j0=clamp(Math.floor(vz/CELL),JMIN,JMAX-1); return {x:vi*CELL,z:vz,a:[vi,j0],b:[vi,j0+1],off:dv}; }
  const i0=clamp(Math.floor(hx/CELL),IMIN,IMAX-1); return {x:hx,z:hj*CELL,a:[i0,hj],b:[i0+1,hj],off:dh};
}
function gpsRoute(sx,sz,hd,tx,tz,car){
  const pts=[], add=(x,z)=>{ const l=pts[pts.length-1]; if(!l||hyp(l[0]-x,l[1]-z)>.5) pts.push([x,z]); };
  if(hyp(tx-sx,tz-sz)<45){ const d=hyp(tx-sx,tz-sz); return {pts:[[sx,sz],[tx,tz]],cum:[0,d],man:[{k:1,type:'arrive',side:''}],street0:''}; } // it's right there
  const fx=Math.sin(hd), fz=Math.cos(hd), S=nearRoad(sx,sz), T=nearRoad(tx,tz);
  const pen=d=>car&&DIRS[d][0]*fx+DIRS[d][1]*fz<-.5?UTURN:0; // facing the wrong way costs a U-turn
  gDist.fill(1e9); gPrev.fill(-1); gDone.fill(0);
  const sd=dirIx(S.b[0]-S.a[0],S.b[1]-S.a[1]);
  for(const [n,d] of [[S.b,sd],[S.a,sd^1]]){ if(car&&!legalDir(n[0],n[1],d)) continue;
    const k=sid(n[0],n[1],d), c=hyp(n[0]*CELL-S.x,n[1]*CELL-S.z)+pen(d); if(c<gDist[k]) gDist[k]=c; }
  gHN=0; for(let q=0;q<GN;q++) if(gDist[q]<1e9) gPush(gDist[q],q);
  for(;;){ let k=-1, b=1e9; while(gHN){ const q=gHI[0], c=gHK[0]; gPop(); if(gDone[q]||c!==gDist[q]) continue; k=q; b=c; break; } if(k<0) break; gDone[k]=1;
    const din=k&3, nn=k>>2, i=Math.floor(nn/GH)+IMIN, j=nn%GH+JMIN;
    for(let d=0;d<4;d++){ if(car&&d===(din^1)) continue; const ni=i+DIRS[d][0], nj=j+DIRS[d][1];
      if(!validNode(ni,nj)||(car&&!legalDir(i,j,d))) continue;
      const c=b+CELL/roadSpeed(i,j,d)+(d!==din?TURN:0)+tieBias(i,j,d), q=sid(ni,nj,d); if(c<gDist[q]){ gDist[q]=c; gPrev[q]=k; gPush(c,q); } } }
  const td=dirIx(T.b[0]-T.a[0],T.b[1]-T.a[1]); let best=1e9, bestK=-1, direct=-1;
  for(const [n,d] of [[T.a,td],[T.b,td^1]]){ if(car&&!legalDir(n[0],n[1],d)) continue; const leg=hyp(n[0]*CELL-T.x,n[1]*CELL-T.z);
    for(let din=0;din<4;din++){ if(car&&din===(d^1)) continue; const k=sid(n[0],n[1],din), c=gDist[k]+leg+(din!==d?TURN:0); if(c<best){ best=c; bestK=k; } } }
  if(S.a[0]===T.a[0]&&S.a[1]===T.a[1]&&S.b[0]===T.b[0]&&S.b[1]===T.b[1]){ // same block: maybe just carry on to it
    const al=(T.x-S.x)*(S.b[0]-S.a[0])+(T.z-S.z)*(S.b[1]-S.a[1]), d=al>=0?sd:sd^1;
    if(!car||legalDir(S.a[0],S.a[1],d)){ const c=Math.abs(al)+pen(d); if(c<=best){ best=c; direct=d; } } }
  if(bestK<0&&direct<0) return null;
  add(S.x,S.z);
  if(direct<0){ const ch=[]; for(let k=bestK;k>=0;k=gPrev[k]) ch.push(k); for(let q=ch.length-1;q>=0;q--){ const nn=ch[q]>>2; add((Math.floor(nn/GH)+IMIN)*CELL,(nn%GH+JMIN)*CELL); } }
  add(T.x,T.z); const iT=pts.length-1; if(T.off>2) add(tx,tz);
  const cum=[0]; for(let k=1;k<pts.length;k++) cum.push(cum[k-1]+hyp(pts[k][0]-pts[k-1][0],pts[k][1]-pts[k-1][1]));
  const dir=k=>{ const dx=pts[k+1][0]-pts[k][0], dz=pts[k+1][1]-pts[k][1], l=hyp(dx,dz)||1; return [dx/l,dz/l]; };
  const man=[];
  if(car&&pts.length>1){ const a=dir(0); if(a[0]*fx+a[1]*fz<-.5) man.push({k:0,type:'uturn',street:''}); }
  for(let k=1;k<iT;k++){ const a=dir(k-1), b=dir(k), dot=a[0]*b[0]+a[1]*b[1]; if(dot>.7) continue;
    const cr=a[0]*b[1]-a[1]*b[0], street=Math.abs(b[1])>Math.abs(b[0])?nsName(Math.round(pts[k][0]/CELL)):ewName(Math.round(pts[k][1]/CELL),pts[k][0]+b[0]*40);
    man.push({k,type:dot<-.7?'uturn':cr>0?'right':'left',street}); } // x is east and z is south, so a positive cross is a right turn
  let side=''; if(T.off>3&&iT>0){ const a=dir(iT-1), cr=a[0]*(tz-T.z)-a[1]*(tx-T.x); side=cr>0?'right':'left'; }
  man.push({k:iT,type:'arrive',side});
  return {pts,cum,man,street0:S.a[0]===S.b[0]?nsName(S.a[0]):ewName(S.a[1],S.x)};
}
function gpsUpdate(dt){
  GPS.t-=dt; if(GPS.t>0) return; GPS.t=.25;
  const pp=playerPos(), c=P.car; GPS.wrong=false;
  if(c&&!c.s.custom&&hyp(c.vx,c.vz)>3){ const S=nearRoad(pp.x,pp.z); if(S.off<6){ const ux=S.b[0]-S.a[0], uz=S.b[1]-S.a[1], al=c.vx*ux+c.vz*uz;
    if(Math.abs(al)>2&&!legalDir(S.a[0],S.a[1],dirIx(ux*Math.sign(al),uz*Math.sign(al)))) GPS.wrong=true; } }
  const tg=navTarget(), offRoad=(c&&c.s.custom)||P.wet||lkHigh(); GPS.route=tg&&!offRoad&&P.lock<=0&&P.zone!=='subway'&&P.zone!=='tunnel'&&!(TRANSIT.riding()&&TRANSIT.riding().kind==='subway')?gpsRoute(pp.x,pp.z,c?c.h:P.h,tg.x,tg.z,!!c):null; // your own waypoint wins over the story
}
const fmtD=d=>d>=1000?(Math.round(d/100)/10)+' km':(d>=200?Math.round(d/50)*50:Math.max(10,Math.round(d/10)*10))+' m';
const GPSI={
  right:'<path d="M13 35V21a7 7 0 0 1 7-7h11"/><path d="M25 7l7 7-7 7"/>',
  left:'<path d="M27 35V21a7 7 0 0 0-7-7H9"/><path d="M15 7l-7 7 7 7"/>',
  uturn:'<path d="M28 35V17a8 8 0 0 0-16 0v13"/><path d="M6 24l6 7 6-7"/>',
  arrive:'<path d="M20 37s-11-11.5-11-19a11 11 0 0 1 22 0c0 7.5-11 19-11 19z" fill="#ffc23d" stroke="none"/><circle cx="20" cy="18" r="4" fill="#15161a" stroke="none"/>',
  wrong:'<circle cx="20" cy="20" r="16" fill="#d7262e" stroke="none"/><rect x="9" y="16.5" width="22" height="7" rx="1.5" fill="#fff" stroke="none"/>'
};
let gpsIcon='';
function gpsHud(){
  const el=$('gps'); let icon='', txt='', sub='';
  if(GPS.wrong){ icon='wrong'; txt='Wrong way'; sub='This street is one-way'; }
  else if(GPS.route){ const r=GPS.route, pp=playerPos(), m=r.man[0], base=r.pts.length>1?hyp(r.pts[1][0]-pp.x,r.pts[1][1]-pp.z)-r.cum[1]:0, d=m.k?Math.max(0,r.cum[m.k]+base):0;
    if(m.type==='arrive'){ icon='arrive'; txt=d<20?'You have arrived':'Destination in '+fmtD(d); sub=m.side&&d<160?'On your '+m.side:r.street0?'Continue on '+r.street0:''; }
    else if(m.type==='uturn'){ icon='uturn'; txt=d<30?'Make a U-turn now':'Make a U-turn in '+fmtD(d); sub=m.street?'back onto '+m.street:'then follow the gold line'; }
    else { icon=m.type; txt=d<30?`Turn ${m.type} now`:`Turn ${m.type} in ${fmtD(d)}`; sub='onto '+m.street; }
    if(P.mode==='car'&&!P.gpsTip&&m.type!=='arrive'){ P.gpsTip=true; toast('GPS: follow the gold line. Turns show top right.','gold'); } }
  el.hidden=!icon; if(!icon) return;
  el.classList.toggle('wrong',icon==='wrong');
  if(icon!==gpsIcon){ gpsIcon=icon; $('gpsi').innerHTML=GPSI[icon]; }
  $('gpsT').textContent=txt; $('gpsS').textContent=sub;
}

// ================= player actions =================
function hurt(n){ if(P.lock>0||god()||CUT.on) return; if(P.armor>0){ const a=Math.min(P.armor,n*.75); P.armor-=a; n-=a; } P.hp-=n; P.hurtT=0; rumble(.9,.9,260); $('hurt').style.opacity=Math.min(1,n/25+.35); setTimeout(()=>$('hurt').style.opacity=0,220); if(P.hp<=0){P.hp=0;knockout('out');} }
function knockout(kind){ if(P.lock>0||god()) return; P.lock=3.2; P.koKind=kind; P.respawned=false;
  banner(kind==='cuffed'?'Cuffed':'Out cold', kind==='cuffed'?'Processing fee: 10% of your cash. And they kept your guns.':'Hospital bill: $400. Welcome to the 6ix.','red'); }
function respawn(){
  const failed=M.phase>=1&&M.phase<=3;
  if(P.koKind==='cuffed'){ P.cash=Math.floor(P.cash*.9); P.owned={fists:true}; for(const k in P.ammo) P.ammo[k]=0; P.armor=0; setWeapon('fists'); }
  else P.cash=Math.max(0,P.cash-400);
  P.aimT=0; P.aiming=false; P.dbAim=false; P.fly=null;
  clearStars(); modAll('reset'); P.zone=null; P.yo=null; P.wet=false; P.hideDev=false; if(P.car) exitCar(true); P.mode='foot'; dev.g.visible=true; P.hp=100; P.st=stMax(); P.tired=false;
  if(failed&&STORY.bs){ bsQuit(true); const s=P.koKind==='cuffed'?POLICE:HOSP; P.x=s.x; P.z=s.z; P.h=s.h; setTimeout(()=>banner('Replay over','Back Seat still counts as done. Replay it any time from Jobs on your phone.','red'),900); } // a replay: the story stays where it was
  else if(failed){ resetMission(); setTimeout(()=>banner('Job failed',"Back to Front St. The duffel's still in your back seat. Try again.",'red'),900); }
  else { const s=P.koKind==='cuffed'?POLICE:HOSP; P.x=s.x; P.z=s.z; P.h=s.h; }
  P.respawned=true;
}
function ejectDriver(v){ if(modAny('eject',v)) return;
  const lx=Math.cos(v.h), lz=-Math.sin(v.h);
  if(v.role==='cop'){ const o=spawnOfficer(v.pos.x+lx*(v.s.w/2+.9),v.pos.z+lz*(v.s.w/2+.9),v.h+Math.PI/2,null); if(o) exitAnim(v,1,'off',o,{dur:.6}); return; } // the cop gets out swinging
  let far=peds[0],fd=-1; const pp=playerPos(); for(const p of peds){ const d=hyp(p.x-pp.x,p.z-pp.z); if(d>fd){fd=d;far=p;} }
  far.x=v.pos.x-lx*(v.s.w/2+.9); far.z=v.pos.z-lz*(v.s.w/2+.9); far.y=0;
  far.state='flee'; far.timer=8; far.vx=-lx*6+rnd(-2,2); far.vz=-lz*6+rnd(-2,2); far.g.rotation.set(0,0,0);
  exitAnim(v,1,'ped',far,{dur:.62}); // yanked out of the driver's seat, then they run
}
function tryEnter(){
  let best=null,bd=5; for(const v of vehicles){ if(v.wrecked) continue; const d=hyp(v.pos.x-P.x,v.pos.z-P.z); if(d<bd){bd=d;best=v;} }
  if(!best) return;
  if(best.role==='crew'&&best.driver){ // armed men inside, doors locked: you're not just pulling one of them out
    if(time-(P.lockT??-9)>1.5){ P.lockT=time; toast('Locked. The crew is inside, armed. Shoot the driver or make them stop.','red'); blip(300,.12,'square',.1,200); } return; }
  if(ENT.on||EXIT.dev) return;
  if(entBlocked(best)) return; // the officers by the cruiser won't let you near it
  if(!entStart(best)) enterNow(best,true);
}
function enterNow(best,instant){ // you're in (instant: no climb-in animation, used when there's no time for one)
  if(instant){ if(best.driver){ ejectDriver(best); if(best.role==='cop') addStars(2,'Stole a cop car'); else if(best.role!=='crew') crime(1,best.s.bike?'Bike jacking':'Carjacking',.35,best.pos.x,best.pos.z); }
    else if(best.deadDriver) dumpBody(best);
    else if(best.role==='cop'&&!best.stolen) addStars(1,'Stole a cop car'); }
  best.deployed=false; best.fallen=false; if(best.role==='cop') best.stolen=true;
  P.car=best; P.mode='car'; best.isPlayer=true; best.driver=false; best.ai='none'; dev.g.visible=false; door();
  dressDriver(best,'#d9a227','#6b4423','#1e1e1e'); poseDriver(best,false); // that's Dev behind the wheel (or on the bike)
  if(best===devCar&&BAG.where==='car') BAG.where='held';
  if(!P.dbTip&&WORDER.some(k=>k!=='fists'&&P.owned[k])){ P.dbTip=true;
    setTimeout(()=>toast(tipDriveBy(),'gold'),1500); }
}
function exitCar(force){
  const v=P.car; if(!v) return;
  if(!force&&hyp(v.vx,v.vz)>12){ toast('Too fast to bail. Slow down.',''); return; }
  v.isPlayer=false; v.driver=false; v.ai='none'; if(v.role!=='cop'&&v.role!=='crew'&&!v.dev) v.role='abandoned';
  P.car=null; P.mode='foot'; P.dbAim=false; P.aimHit=null; const lx=Math.cos(v.h), lz=-Math.sin(v.h);
  P.x=v.pos.x+lx*(v.s.w/2+.9); P.z=v.pos.z+lz*(v.s.w/2+.9); P.h=v.h; resolve(P,.55); dev.g.visible=true; if(!force){ door(); exitAnim(v,1,'dev',null,{dur:v.s.bike?.5:.85}); }
}
function throwDev(v,imp){ // crashed the bike: off you go
  const vx=v.vx, vz=v.vz, y=v.pos.y; exitCar(true); P.x=v.pos.x; P.z=v.pos.z;
  P.fly={vx:vx*.55,vz:vz*.55,vy:3+Math.min(6,imp*.18),y:1.1+y,rx:0,down:0};
  hurt(Math.min(30,imp*1.4)); thud(.9); shakeAmt=1.2; rumble(1,1,350);
  toast('Thrown off the bike','red');
}
function flyDev(dt){
  const f=P.fly; P.moving=false;
  if(f.down>0){ f.down-=dt; if(f.down<=0){ P.fly=null; } return; } // lie there a second, then get up
  f.vy-=22*dt; P.x+=f.vx*dt; P.z+=f.vz*dt; f.y+=f.vy*dt; f.rx-=dt*6; const k=Math.exp(-.5*dt); f.vx*=k; f.vz*=k; resolve(P,.55);
  if(f.y<=.15){ f.y=.15; f.down=f.dn||1.2; f.rx=-Math.PI/2; thud(.6); }
}
const STICK_T=.45; // one hockey-stick swing: wind up, slash through, follow through (see the pose hook after blast())
function punch(){
  if(P.punchT>0) return; const stk=P.weapon==='stick', W=WEAPONS.stick; P.punchT=stk?STICK_T:.35; const fx=Math.sin(P.h), fz=Math.cos(P.h);
  if(stk) swingS();
  if(modAny('punch',fx,fz)) return; // online: another player in reach takes the hit
  const reach=stk?W.reach:2.3, kb=(stk?7.5:5)*SPK.p, hitS=stk?()=>stickS():punchS; // the stick reaches further and hits harder
  for(const p of peds){ if(p.state==='fly'||p.state==='down') continue; const dx=p.x-P.x, dz=p.z-P.z, d=hyp(dx,dz);
    if(d<reach&&(dx*fx+dz*fz)/(d||1)>.3){ p.state='fly'; p.vx=fx*kb; p.vz=fz*kb; p.vy=stk?4.5:3.5; p.y=.1; hitS(); rumble(stk?.5:.3,.7,stk?130:90);
      if(Math.random()<.6) addCash(p.x+fx,p.z+fz,rnd(15,90)|0,false); crime(1,'Assault',.45,p.x,p.z); return; } }
  for(const o of officers){ if(!offUp(o)) continue; const dx=o.x-P.x, dz=o.z-P.z, d=hyp(dx,dz);
    if(d<reach&&(dx*fx+dz*fz)/(d||1)>.3){ hitS(); rumble(stk?.5:.3,.7,stk?130:90); P.threatT=5; hitOfficer(o,(stk?W.dmg:25)*SPK.p,fx,fz); return; } }
}
function swingS(){ if(HSA()) try{ HSAudio.gun('swing',null); }catch(e){} else blip(300,.12,'sawtooth',.05,900); }
function stickS(){ if(HSA()) try{ HSAudio.impact('stick',null,.9); }catch(e){} else { bang(.4,.08,2200); thud(.3); } }

