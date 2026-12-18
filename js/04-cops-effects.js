// Heat Six · Cops on foot, cash pickups, smoke, tracers and fireballs.
// ================= cops on foot =================
// Cop cars that catch up to you stop, and the officers get out. At 1 star they come to cuff you (and shoot back if you pull a gun);
// at 2 stars they shoot while closing in; at 3+ they hold back and fight. Get back in a car and floor it and they run back to theirs.
const officers=[];
const offSees=(o,pp)=>{ const d=hyp(o.x-pp.x,o.z-pp.z), k=disguised()?.45:1; return d<NEARBY*k||(d<70*k&&los(o.x,o.z,pp.x,pp.z)); };
const offUp=o=>o.active&&!o.dead&&o.state!=='fly'&&o.state!=='down';
function spawnOfficer(x,z,h,car,kind){
  const thug=kind==='thug'; // the crew's shooters share the cops' on-foot code: black clothes, shades, an SMG, and no badge
  let o=officers.find(q=>!q.active&&!!q.thug===thug);
  if(!o){ if(officers.length>=20) return null;
    let pr;
    if(thug){ pr=makePerson('#151515','#1d1d1d',pick(SKINS),{thug:true,male:true,wear:'jacket',shades:true}); scene.add(pr.g);
      const sh=new THREE.Mesh(new THREE.BoxGeometry(.38,.07,.06),lam('#050505')); sh.position.set(0,1.86,.2); pr.g.add(sh);
      const gun=makeGun('smg'); gun.position.set(0,-.72,.02); pr.AR.add(gun); }
    else { pr=makePerson('#1d2c4f','#151923',pick(SKINS),{cop:true}); scene.add(pr.g);
      const cap=new THREE.Mesh(new THREE.BoxGeometry(.48,.14,.5),lam('#16213b')); cap.position.set(0,2.0,.04); pr.g.add(cap);
      const gun=makeGun('pistol'); gun.position.set(0,-.72,.02); pr.AR.add(gun); }
    o=Object.assign(pr,{active:false,thug}); officers.push(o); }
  Object.assign(o,{active:true,guard:false,post:null,x,z,y:0,h,vx:0,vy:0,vz:0,hp:100,dead:false,state:'chase',car,fireT:thug?rnd(.6,1.1):rnd(.9,1.5),ph:0,timer:0,flinch:0,strafe:Math.random()<.5?1:-1});
  o.g.visible=true; o.g.rotation.set(0,h,0); o.g.position.set(x,0,z);
  if(car) car.crew.push(o);
  return o;
}
function retireOfficer(o){ o.active=false; o.g.visible=false; if(o.car) o.car.crew=o.car.crew.filter(q=>q!==o); o.car=null; }
function deploy(v){ if(v.s.custom||(v.boxing>0&&v.boxing<6)) return;
  const n=WA.stars>=3?2:1, lx=Math.cos(v.h), lz=-Math.sin(v.h), fx=Math.sin(v.h), fz=Math.cos(v.h), off=v.s.w/2+.7, zo=v.s.cz;
  v.crew=[];
  for(let k=0;k<n;k++){ const sd=k===0?1:-1, o=spawnOfficer(v.pos.x+lx*off*sd+fx*zo, v.pos.z+lz*off*sd+fz*zo, v.h+sd*Math.PI/2, v); if(o) exitAnim(v,sd,'off',o,{keep:true,dur:.72+k*.16}); } // doors open, they climb out
  if(!v.crew.length) return;
  v.driver=false; v.deployed=true; v.ai='none'; v.wp=null; doorSnd('car_open',v);
  if(!P.tipCops){ P.tipCops=true; toast(WA.stars>=2?'Cops on foot. Fight or run.':'Cops on foot. Run, or get cuffed.','gold'); }
}
function boardCar(o){ const c=o.car; retireOfficer(o);
  if(c.crew.some(offUp)) return; // wait for the partner
  c.crew=[]; c.deployed=false; c.driver=true; c.deployCD=5; dressFor(c);
  if(c.role==='crew'?crewOn():WA.stars>0){ c.ai='chase'; c.wp=null; } else snapRoad(c);
}
// ---- the crew's black SUVs: doors locked, a gunman at the passenger window, and two shooters who get out when you stop ----
function deployCrew(v){
  const lx=Math.cos(v.h), lz=-Math.sin(v.h), fx=Math.sin(v.h), fz=Math.cos(v.h), off=v.s.w/2+.7, zo=v.s.cz;
  v.crew=[];
  for(let k=0;k<2;k++){ const sd=k===0?1:-1, o=spawnOfficer(v.pos.x+lx*off*sd+fx*zo, v.pos.z+lz*off*sd+fz*zo, v.h+sd*Math.PI/2, v, 'thug'); if(o) exitAnim(v,sd,'off',o,{keep:true,dur:.62+k*.14}); }
  if(!v.crew.length) return;
  v.driver=false; v.deployed=true; v.ai='none'; v.wp=null; doorSnd('car_open',v);
  if(!P.tipThug){ P.tipThug=true; toast("The crew's getting out. Find cover or shoot first.",'red'); }
}
function crewShoot(v,d){
  if(v.win[1]){ v.win[1]=0; v.m.cabM[1]=NOMAT; } // the passenger window rolls down first
  const pp=playerPos(), m=carToWorld(v,-(v.s.w/2+.2),v.s.cz+.2), my=v.pos.y+1.6;
  const acc=(P.mode==='foot'?(P.moving?.2:.3):.24)*clamp(1.25-d/36,.35,1), hitP=Math.random()<acc;
  const ox=hitP?rnd(-.3,.3):rnd(-2.6,2.6), oz=hitP?rnd(-.3,.3):rnd(-2.6,2.6);
  flash(m.x,my,m.z,.24,'#fff2a0',.05); const clear=foeShot(v.pos.x,my,v.pos.z,m.x,my,m.z,pp.x+ox,1.2,pp.z+oz); gunS('smg',m.x,m.z,.34*clamp(1-d/60,.1,1),.1,3600); scare(m.x,m.z,25);
  if(hitP&&clear&&!lkHigh()){ if(P.car) hitPlayerCar(P.car,m.x,m.z,5); else { hurt(5); flash(pp.x,1.3,pp.z,.2,'#7a0f0f',.08); } }
  if(!P.tipCrewGun){ P.tipCrewGun=true; toast("They're shooting from the SUV. Shoot back, or lose them.",'red'); }
}
function crewAI(dt){
  if(!crewOn()) return; // (the Back Seat ambush, or a story mission that sent them)
  const pp=playerPos(), inCar=P.mode==='car', sp=inCar?hyp(P.car.vx,P.car.vz):0;
  for(const v of vehicles){ if(v.role!=='crew'||!v.driver||v.wrecked||v.isPlayer||v.ai!=='chase') continue;
    const d=hyp(v.pos.x-pp.x,v.pos.z-pp.z);
    // caught up with you and you're stopped: they get out
    if(P.lock<=0&&v.deployCD<=0&&hyp(v.vx,v.vz)<3&&((!inCar&&d<22)||(inCar&&sp<2&&d<14))){ deployCrew(v); continue; }
    if(v.shootT===undefined){ v.shootT=rnd(1,2); v.burst=0; }
    v.shootT-=dt; if(v.shootT>0||P.lock>0||d>30||d<3||!los(v.pos.x,v.pos.z,pp.x,pp.z)) continue;
    if(v.burst>0){ v.burst--; v.shootT=rnd(.14,.22); } else { v.burst=2; v.shootT=rnd(1.2,2); } // three-round bursts
    crewShoot(v,d);
  }
}
function copKilled(label){ addStars(1,label,1,3); } // 10 heat, and never less than 3 stars
function hitOfficer(o,dmg,dx,dz){
  if(o.dead) return; o.hp-=dmg; flash(o.x,1.3,o.z,.2,'#7a0f0f',.08); scare(o.x,o.z,20);
  if(o.hp<=0){ o.dead=true; o.state='fly'; o.vx=dx*4; o.vz=dz*4; o.vy=2.5; o.y=.1; if(o.thug) toast('Crew member down','green'); else copKilled('Cop killed'); }
  else { o.flinch=.25; o.x+=dx*.3; o.z+=dz*.3; if(!o.thug&&P.copShotCD<=0){ P.copShotCD=5; addStars(1,'Attacked a cop'); } }
}
// On foot after you: straight at you when there's a clear line, otherwise through the door of the store you (or they) are in.
function footShop(x,z){ for(const S of SHOPS) if(S.walls&&Math.abs(S.x-x)<13&&Math.abs(S.z-z)<13&&inShop(S,x,z)) return S; return null; }
// A store with a counter right across it (S.via: the gap in it, in store coordinates): from one side to the other, go through the gap
function footVia(S,a,bv){ const vu=S.via[0], vv=S.via[1], sa=a[1]>vv; if(sa===(bv>vv)) return null;
  const w=Math.abs(a[0]-vu)>.35?toW(S,vu,sa?vv+.9:vv-.9):toW(S,vu,sa?vv-.9:vv+.9); return {x:w[0],z:w[1],wp:1}; }
function footGoal(o,t,clear){ if(P.zone) return t;
  o.gsT=(o.gsT||0)-1; if(o.gsT<=0){ o.gsT=12; o.gsA=footShop(o.x,o.z); o.gsB=footShop(t.x,t.z); } // (looked up a few times a second, not every frame)
  const A=o.gsA, B=o.gsB;
  if(A&&A.via){ const q=footVia(A,toL(A,o.x,o.z),A===B?toL(A,t.x,t.z)[1]:0); if(q) return q; } // behind the counter: round it, even when they can see you over it
  if(clear||A===B) return t;
  const S=A||B, v=toL(S,o.x,o.z), p=q=>{ const w=toW(S,0,q); return {x:w[0],z:w[1],wp:1}; };
  if(A) return Math.abs(v[0])<.8||v[1]<.2?p(-2):p(1.1);    // inside: line up with the door, then walk out
  return Math.abs(v[0])<.8&&v[1]>-2.6?p(1.8):p(-1.6); }     // outside: to the front of the door, then in
function pushFromCars(o,r){ for(const v of vehicles){ const h=touchCar(v,o.x,o.z,r); if(h){ o.x+=h.nx*h.depth; o.z+=h.nz*h.depth; } } }
function officerShoot(o,d){
  const pp=playerPos(), sh=Math.sin(o.h), ch=Math.cos(o.h), mx=o.x+.41*ch+.9*sh, mz=o.z-.41*sh+.9*ch, my=1.45;
  // accuracy: point-blank they rarely miss; it falls off with range. Sprinting makes you harder to hit, walking barely does, standing still is worst
  let acc=o.thug?(d<8?.55:clamp(.36-d/80,.1,.3)):d<6?.82:d<16?.82-(d-6)*.025:clamp(.57-(d-16)*.012,.15,.57);
  if(P.mode==='foot'){ acc*=P.moving?(P.spd>7?.62:.88):1.1; if(ENT.on) acc*=1.15; } else if(P.car&&hyp(P.car.vx,P.car.vz)>8) acc*=.7;
  if(!o.thug){ if(WA.stars<2) acc*=.6; else if(WA.stars===2) acc*=.8; else if(WA.stars>=5) acc*=1.15; } acc=Math.min(.92,acc);
  const dmg=o.thug?(d<8?8:5):(d<6?12:d<16?9:7)*(WA.stars<=2?.75:1);
  const hitP=Math.random()<acc, ox=hitP?rnd(-.3,.3):rnd(-2.5,2.5), oz=hitP?rnd(-.3,.3):rnd(-2.5,2.5);
  flash(mx,my,mz,.22,'#fff2a0',.05); const clear=foeShot(o.x,my,o.z,mx,my,mz,pp.x+ox,1.2,pp.z+oz); if(o.thug) gunS('smg',mx,mz,.3*clamp(1-d/60,.08,1),.1,3600); else gunS('cop',mx,mz,.32*clamp(1-d/60,.08,1),.15,2600);
  if(hitP&&clear&&!lkHigh()){ if(P.car) hitPlayerCar(P.car,o.x,o.z,5); else { hurt(dmg); flash(pp.x,1.3,pp.z,.2,'#7a0f0f',.08); } }
}
// a cop round hits your car: maybe a tire, maybe a window; once a window on that side is gone, rounds come straight in
function hitPlayerCar(v,sx,sz,dmg){
  const c=Math.cos(v.h), sn=Math.sin(v.h), wx=sx-v.pos.x, wz=sz-v.pos.z, lx=wx*c-wz*sn, lz=wx*sn+wz*c;
  const face=Math.abs(lx)>Math.abs(lz)*.6?(lx>0?0:1):(lz>0?4:(v.s.cargo?-1:5)), r=Math.random(), d=hyp(wx,wz)||1;
  if(r<.07) tireHit(v,(lx>0?2:0)+(lz>0?1:0));
  else if(r<.45&&face>=0&&v.win[face]){ if(v.s.armored){ damage(v,dmg,0); return; } breakWindow(v,face,-wx/d,-wz/d); hurt(1); } // armoured glass holds
  else if(r<.75&&face>=0&&!v.win[face]) hurt(7);
  else { damage(v,dmg,0); if(!v.s.armored) hurt(1.5); }
}
function updateOfficers(dt){
  const pp=playerPos(), inCar=P.mode==='car', psp=inCar?hyp(P.car.vx,P.car.vz):0;
  for(const o of officers){ if(!o.active) continue;
    if(!isFinite(o.x)||!isFinite(o.z)||!isFinite(o.y)){ if(!(o.guard&&o.post&&gBack(o,true))){ retireOfficer(o); continue; } } // a broken position: nobody could ever find them
    const dx=pp.x-o.x, dz=pp.z-o.z, d=hyp(dx,dz);
    if(d>220&&!o.guard){ retireOfficer(o); continue; }
    if(o.state==='fly'){ o.vy-=22*dt; o.x+=o.vx*dt; o.z+=o.vz*dt; o.y+=o.vy*dt; o.g.rotation.x-=dt*6; resolve(o,.4);
      if(o.y<=0){ o.y=.15; if(o.dead){ o.state='down'; o.timer=40; } else { o.state='getup'; o.timer=1.2; } } }
    else if(o.state==='down'){ o.timer-=dt; if(o.timer<=0&&d>40) retireOfficer(o); }
    else if(o.state==='getup'){ o.timer-=dt; if(o.timer<=0){ o.state='chase'; o.y=0; } }
    else if(o.state==='exit'){} // climbing out of the car: the door animation moves them
    else {
      const carOK=o.car&&!o.car.removed&&!o.car.isPlayer&&!o.car.wrecked&&o.car.deployed;
      const done=o.thug?(o.guard?false:!crewOn()):WA.stars<=0; // the crew quits when the job's over; cops quit when the heat's gone
      if(done||(inCar&&psp>9&&d>22&&carOK)) o.state='return';
      else if(o.state==='return') o.state='chase';
      let mvx=0,mvz=0,spd=0,face=Math.atan2(dx,dz),shooting=false;
      if(o.state==='guard') face=o.h; // standing their post (heist guards): they turn when they spot you
      if(o.guard&&o.post&&(o.state==='chase'||o.state==='home')){ // guards keep to their patch: run off and they go back to their post
        const far=hyp(pp.x-o.post.x,pp.z-o.post.z)>(o.leash||75); if(far&&o.state==='chase') o.state='home'; else if(!far&&o.state==='home') o.state='chase'; }
      if(o.state==='home'){ const ph=hyp(o.post.x-o.x,o.post.z-o.z);
        if(ph<.8){ o.state='guard'; o.h=o.post.h||0; face=o.h; }
        else { const g=footGoal(o,o.post,false), tx=g.x-o.x, tz=g.z-o.z, td=hyp(tx,tz)||1; mvx=tx/td; mvz=tz/td; spd=Math.min(2.6,ph*3); face=Math.atan2(tx,tz); } }
      if(o.state==='return'){
        if(carOK){ const c=o.car, lx=Math.cos(c.h), lz=-Math.sin(c.h), tx=c.pos.x+lx*(c.s.w/2+.7)-o.x, tz=c.pos.z+lz*(c.s.w/2+.7)-o.z, ed=hyp(tx,tz);
          if(ed<1.6||hyp(c.pos.x-o.x,c.pos.z-o.z)<c.r+.7){ boardCar(o); continue; }
          mvx=tx/ed; mvz=tz/ed; spd=5.5; face=Math.atan2(tx,tz); }
        else if(done){ if(d>55){ retireOfficer(o); continue; } mvx=-dx/(d||1); mvz=-dz/(d||1); spd=1.6; face=Math.atan2(mvx,mvz); } // no ride: walk off
        else o.state='chase';
      }
      if(o.state==='chase'){
        const sees=offSees(o,pp), clear=sees&&los(o.x,o.z,pp.x,pp.z), tgt=footGoal(o,o.thug||sees?pp:(WA.lastSeen||pp),clear), tx=tgt.x-o.x, tz=tgt.z-o.z, td=hyp(tx,tz)||1;
        const rush=copRush(o,d,sees); // you're climbing into a car, or sitting in a stopped one: go for the door
        const fireOK=!rush&&(o.thug?clear&&P.lock<=0&&d<40 // the crew just shoots (but nobody shoots at you through a wall)
          :clear&&P.lock<=0&&d<36&&(WA.stars>=2||P.threatT>0)&&(WA.stars>=3||d>(inCar?4:3))); // up close at 1-2 stars cops grab you instead
        const fight=o.thug||WA.stars>=3, keep=tgt.wp?.35:fight&&fireOK?(o.thug?9:11):(inCar?2.6:1.3);
        if(rush){ const rx=rush.x-o.x, rz=rush.z-o.z, rd=hyp(rx,rz)||1; if(rd>.25){ mvx=rx/rd; mvz=rz/rd; spd=Math.min(6.4,rd*6); face=Math.atan2(rx,rz); } }
        else if(td>keep){ mvx=tx/td; mvz=tz/td; spd=fireOK?(fight?3:2.4):5.6; }
        else if(fireOK&&fight){ mvx=-tz/td*o.strafe; mvz=tx/td*o.strafe; spd=1.6; if(Math.random()<dt*.4) o.strafe*=-1; } // sidestep
        if(fireOK){ shooting=true; o.fireT-=dt; if(o.fireT<=0){ o.fireT=o.thug?rnd(.6,1.05):WA.stars>=3?(d<10?rnd(.45,.8):rnd(.6,1.1)):rnd(.8,1.4); officerShoot(o,d); } }
        else o.fireT=Math.max(o.fireT,.6); // a beat before the first shot
        copContact(o,d,dx,dz,dt);
      }
      if(o.flinch>0){ o.flinch-=dt; spd*=.3; }
      o.x+=mvx*spd*dt; o.z+=mvz*spd*dt; resolve(o,.4); pushFromCars(o,.45);
      if(P.mode==='foot'&&d<.95){ o.x-=dx/(d||1)*(.95-d); o.z-=dz/(d||1)*(.95-d); }
      o.h+=angDiff(o.h,face)*Math.min(1,dt*10);
      o.ph+=spd*dt*1.9; animLimbs(o,o.ph,spd>0?Math.min(1,spd/6):0);
      if(shooting){ o.AR.rotation.x=-Math.PI/2; o.AL.rotation.x=-1.1; }
      if(o.lungeT>0){ o.lungeT-=dt; o.AR.rotation.x=o.AL.rotation.x=-1.5; } // the grab
      o.g.rotation.set(o.flinch>0?-.25:o.lungeT>0?.3:0,o.h,0);
      if(o.guard&&o.post){ // stuck somewhere they can't get out of (and you can't get to): back to their post, while you're not looking
        const k=o.gk||(o.gk={x:o.x,z:o.z,t:0,s:0}); k.t+=dt;
        if(k.t>=2){ const mv=hyp(o.x-k.x,o.z-k.z), busy=o.state==='chase'||o.state==='home', seen=o.state==='chase'&&(d<14||los(o.x,o.z,pp.x,pp.z));
          k.x=o.x; k.z=o.z; k.t=0; k.s=busy&&mv<.8&&!seen?k.s+2:0; if(k.s>=16&&gBack(o)) k.s=0; } }
    }
    o.g.position.set(o.x,o.y,o.z);
    if(o.state==='down'||o.state==='getup') o.g.rotation.set(-Math.PI/2,o.h,0);
  }
}
// a guard back at their post. Not where you'd see them pop up, unless they had no real position at all
function gBack(o,force){ const p=o.post, e=camera.matrixWorld.elements, cx=e[12], cz=e[14], dx=p.x-cx, dz=p.z-cz, dd=hyp(dx,dz)||1, fx=-e[8], fz=-e[10], fl=hyp(fx,fz)||1;
  if(!force&&dd<70&&(dx*fx+dz*fz)/(dd*fl)>.3&&los(p.x,p.z,cx,cz)) return false;
  o.x=p.x; o.z=p.z; o.y=0; o.vx=o.vy=o.vz=0; o.h=p.h||0; o.state='guard'; o.flinch=0; if(o.gk){ o.gk.x=p.x; o.gk.z=p.z; o.gk.s=0; } o.g.position.set(o.x,0,o.z); return true; }

// ================= cash pickups =================
const pickups=[], cashGeo=new THREE.BoxGeometry(1.1,.14,.6), cashMat=new THREE.MeshLambertMaterial({color:0x5fd35a,emissive:0x1c5a1a});
function addCash(x,z,amt,world){ const m=new THREE.Mesh(cashGeo,cashMat); m.position.set(x,1,z); scene.add(m); pickups.push({m,x,z,amt,world}); }
function randomSidewalk(){ const b=pick(blocks), tmp={bx:b.cx,bz:b.cz,t:Math.random()*SIDE*8,dir:1}; pedWalkPos(tmp); return tmp; }
for(let k=0;k<24;k++){ const s=randomSidewalk(); addCash(s.x,s.z,(rnd(4,30)|0)*10,true); }
function updatePickups(dt){
  const pp=playerPos(), r=P.mode==='car'?3.4:1.7;
  for(let k=pickups.length-1;k>=0;k--){ const c=pickups[k]; c.m.rotation.y+=dt*2.5; c.m.position.y=1+Math.sin(time*3+k)*.2;
    if(P.lock<=0&&hyp(c.x-pp.x,c.z-pp.z)<r){ P.cash+=c.amt; toast('+$'+c.amt,'green'); chime();
      if(c.world){ let s; for(let t=0;t<20;t++){ s=randomSidewalk(); if(hyp(s.x-pp.x,s.z-pp.z)>90) break; } c.x=s.x; c.z=s.z; c.m.position.set(s.x,1,s.z); c.amt=(rnd(4,30)|0)*10; }
      else { scene.remove(c.m); pickups.splice(k,1); } } }
}

// ================= smoke =================
const smoke=[], smokeGeo=new THREE.SphereGeometry(.6,6,5);
function puff(x,y,z){ let s=smoke.find(q=>!q.live); if(!s){ if(smoke.length>60)return; const m=new THREE.Mesh(smokeGeo,new THREE.MeshBasicMaterial({color:0x3d3d3d,transparent:true,opacity:.6,depthWrite:false})); scene.add(m); s={m,live:false,t:0}; smoke.push(s);} s.live=true; s.t=0; s.m.visible=true; s.m.position.set(x+rnd(-.3,.3),y,z+rnd(-.3,.3)); }
function updateSmoke(dt){ for(const s of smoke){ if(!s.live)continue; s.t+=dt; s.m.position.y+=dt*2.2; s.m.scale.setScalar(1+s.t*2); s.m.material.opacity=.55*(1-s.t/2); if(s.t>2){s.live=false;s.m.visible=false;} } }

// ================= effects: tracers, flashes, fireballs =================
const fxs=[], FXG=new THREE.SphereGeometry(1,10,8), TRG=new THREE.BoxGeometry(.05,.05,1);
function fxGet(geo){ let f=fxs.find(q=>!q.live&&q.geo===geo); if(!f){ const m=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({transparent:true,depthWrite:false})); scene.add(m); f={m,geo,live:false}; fxs.push(f); } f.live=true; f.m.visible=true; f.t=0; return f; }
function tracer(ax,ay,az,bx,by,bz,col){ const f=fxGet(TRG); f.kind='tr'; f.life=.07; f.m.material.color.set(col||'#ffe08a'); f.m.position.set((ax+bx)/2,(ay+by)/2,(az+bz)/2); f.m.scale.set(1,1,Math.max(.1,hyp(bx-ax,by-ay,bz-az))); f.m.lookAt(bx,by,bz); }
function flash(x,y,z,s,col,life){ const f=fxGet(FXG); f.kind='fl'; f.life=life||.05; f.m.material.color.set(col||'#fff2a0'); f.m.position.set(x,y,z); f.m.scale.setScalar(s); }
function fireball(x,z){ const f=fxGet(FXG); f.kind='fb'; f.life=.7; f.m.material.color.set('#ff8a1f'); f.m.position.set(x,2,z); for(let k=0;k<8;k++) puff(x+rnd(-2,2),rnd(1,3),z+rnd(-2,2)); }
function updateFx(dt){ for(const f of fxs){ if(!f.live) continue; f.t+=dt; const k=f.t/f.life; if(k>=1){ f.live=false; f.m.visible=false; continue; }
  if(f.kind==='fb'){ f.m.scale.setScalar(1.5+6.5*k); f.m.material.color.setRGB(1,.55-.35*k,.12); }
  f.m.material.opacity=f.kind==='tr'?.9*(1-k):1-k; } }

