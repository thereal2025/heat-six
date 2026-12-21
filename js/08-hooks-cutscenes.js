// Heat Six · The hooks bigger systems plug into, cutscenes, stamina, armour, grenades and the list menus.
// ================= shared hooks: the bigger systems (shops, transit, the lake, aircraft, the tower) plug in here =================
// A module is an object with any of these (all optional):
//   use() -> true if it handled the use button      control(dt) -> true if it moved the player itself this frame
//   constrain() -> true to skip the normal wall check on foot (it kept the player in bounds itself)
//   camera(dt) -> null | {pos:[x,y,z],look:[x,y,z],fov} | {tx,ty,tz,head,dist,ht}
//   hint() -> HTML for the hint pill               update(dt): every frame in play     vehicle(v,dt) -> true if it moved that vehicle
//   ray(R,best) -> {t,kind,hit} | null (extra things bullets can hit)    minimap(ctx,S) / bigmap(ctx,k): draw in world units
//   hud(): 10 times a second                        reset(): after a knockout / respawn
const MODS=[];
function mod(m){ MODS.push(m); return m; }
function modAny(name,a,b,c){ for(const m of MODS){ const f=m[name]; if(f){ const r=f.call(m,a,b,c); if(r) return r; } } return null; }
function modAll(name,a,b,c,d,e){ for(const m of MODS){ const f=m[name]; if(f) f.call(m,a,b,c,d,e); } } // up to five: 'shot' passes (x,y,z,ends,weapon)
const groundAt=(x,z)=>isLand(x,z)?rampH(x,z):WATER_Y;

// ---- quick fade to black and back (for doors, stairs, elevators); fn runs while the screen is black ----
const FADE={t:-1,fn:null,len:.8};
function fadeThen(fn,len){ FADE.t=0; FADE.fn=fn; FADE.len=len||.8; }
function updateFade(dt){ if(FADE.t<0) return; const h=FADE.len/2, b=FADE.t; FADE.t+=dt;
  if(b<h&&FADE.t>=h&&FADE.fn){ const f=FADE.fn; FADE.fn=null; f(); }
  $('fade').style.opacity=FADE.t<h?FADE.t/h:Math.max(0,1-(FADE.t-h)/h); if(FADE.t>=FADE.len){ FADE.t=-1; $('fade').style.opacity=0; } }

// ---- subtitles (and a voice, when the audio engine has one) ----
let sayT=0, sayH=null;
function say(who,text,secs){ $('subw').textContent=who?who+':':''; $('subt').textContent=text; $('sub').classList.add('on'); sayT=secs||Math.max(2.6,text.length*.065);
  if(window.HSAudio&&HSAudio.say&&!muted&&SETT.voices!==false) try{ sayH=HSAudio.say(String(text).replace(/6ix/gi,'six'),VOICES[String(who||'').replace(/^Text, .*/,'')]||{who}); }catch(e){} } // the voice says "six" for the 6ix; everybody in the story has their own voice (VOICES)
function sayClear(){ sayT=0; $('sub').classList.remove('on'); }

// ================= cutscenes: letterbox bars, a few camera shots, subtitles. A (or Enter) skips =================
// shot: {d: seconds, from:[x,y,z] (or a function returning one), to, look, look2, fov, who, text, start(), at(k,dt), end()}
// end() always runs, even when skipped, so a shot can leave the world in the right state.
const CUT={on:false,shots:null,i:0,t:0,all:0,end:null,started:-1};
const cineEl=$('cine');
const v3=a=>typeof a==='function'?a():a;
function cutscene(shots,onEnd){
  if(CUT.on) endCut(true);
  Object.assign(CUT,{on:true,shots,i:0,t:0,all:0,end:onEnd||null,started:-1});
  cineEl.classList.add('on'); $('hud').classList.add('cine'); $('skip').innerHTML=inputMode==='pad'?'<kbd class="pad pad-A">A</kbd> skip':'<kbd>Enter</kbd> skip';
  if(wheel.open){ wheel.open=false; wheelEl.hidden=true; } P.aiming=false; P.dbAim=false; P.in.thr=0; P.in.st=0; P.in.hb=true;
  if(window.HSAudio&&HSAudio.stinger) try{ HSAudio.stinger('cutscene'); }catch(e){}
}
function endCut(skipped){
  if(!CUT.on) return; const sh=CUT.shots;
  if(skipped) for(let k=CUT.i;k<sh.length;k++){ if(k>CUT.started&&sh[k].start) sh[k].start(); if(sh[k].end) sh[k].end(); }
  if(skipped&&sayH&&sayH.cancel) try{ sayH.cancel(); }catch(e){} // (don't keep talking after a skip)
  CUT.on=false; CUT.shots=null; cineEl.classList.remove('on'); $('hud').classList.remove('cine'); sayClear(); hudT=0;
  camA=P.car?P.car.h:P.h; camPull=1; camDrop=-1; lookOff=0;
  const f=CUT.end; CUT.end=null; if(f) f(skipped);
}
function skipCut(){ if(CUT.on&&CUT.all>.4) endCut(true); }
function updateCut(dt){
  const sh=CUT.shots, s=sh[CUT.i]; if(!s){ endCut(false); return; }
  if(CUT.started<CUT.i){ CUT.started=CUT.i; if(s.start) s.start(); if(s.text) say(s.who||'',s.text,s.d+.2); }
  CUT.t+=dt; CUT.all+=dt; P.in.thr=0; P.in.st=0; P.in.hb=true;
  if(s.at) s.at(clamp(CUT.t/s.d,0,1),dt);
  if(CUT.t>=s.d){ if(s.end) s.end(); CUT.i++; CUT.t=0; if(CUT.i>=sh.length) endCut(false); }
}
function camInWall(x,y,z){ const i=Math.floor(x/CELL), j=Math.floor(z/CELL), m=.3; for(let a=i-1;a<=i+1;a++) for(let b=j-1;b<=j+1;b++){ const arr=COL.get((a+100)*1000+b+100); if(arr) for(const q of arr){ if(q.see) continue; if(x>q.minx-m&&x<q.maxx+m&&z>q.minz-m&&z<q.maxz+m&&y<q.h+m) return q; } } return null; }
function cutCamera(){
  const s=CUT.shots&&CUT.shots[CUT.i]; if(!s) return;
  const k=clamp(CUT.t/s.d,0,1), e=s.linear?k:k*k*(3-2*k), a=v3(s.from), b=v3(s.to||s.from), la=v3(s.look), lb=v3(s.look2||s.look);
  let cx=a[0]+(b[0]-a[0])*e, cy=a[1]+(b[1]-a[1])*e, cz=a[2]+(b[2]-a[2])*e;
  const lx=la[0]+(lb[0]-la[0])*e, ly=la[1]+(lb[1]-la[1])*e, lz=la[2]+(lb[2]-la[2])*e;
  if(!s.noClip){ // keep the camera on the near side of walls: look from the subject back toward the camera, stop short of anything solid
    const dx=cx-lx, dy=cy-ly, dz=cz-lz, L=Math.hypot(dx,dy,dz);
    if(L>1.5&&L<25){ const o=Math.min(1,L*.25), ax=lx+dx/L*o, ay=ly+dy/L*o, az=lz+dz/L*o, t=segHit(ax,az,cx,cz,ay,cy);
      if(t>.02&&t<=1){ const k=Math.max(0,t-.7/Math.max(.5,L-o)); cx=ax+(cx-ax)*k; cy=ay+(cy-ay)*k; cz=az+(cz-az)*k; } }
    if(cy>-5){ cy=Math.max(cy,groundAt(cx,cz)+.35); // (underground sets live far below the street: leave them alone)
      const q=camInWall(cx,cy,cz); if(q){ const m=.35, px=[q.minx-m-cx,q.maxx+m-cx], pz=[q.minz-m-cz,q.maxz+m-cz], up=q.h+m-cy; // still inside something: out the nearest side (or over the top)
        const ox=Math.abs(px[0])<Math.abs(px[1])?px[0]:px[1], oz=Math.abs(pz[0])<Math.abs(pz[1])?pz[0]:pz[1], best=Math.min(Math.abs(ox),Math.abs(oz),up);
        if(best===up) cy+=up; else if(best===Math.abs(ox)) cx+=ox; else cz+=oz; } } }
  camera.position.set(cx,cy,cz); camera.lookAt(lx,ly,lz);
  const fov=s.fov||50; if(Math.abs(camera.fov-fov)>.05){ camera.fov=fov; camera.updateProjectionMatrix(); }
  sun.position.set(lx+SUNDIR.x*260,SUNDIR.y*260,lz+SUNDIR.z*260); sun.target.position.set(lx,0,lz);
}
// where to put a camera relative to a vehicle: car space (x right... +x is the driver's side, +z forward)
const carPt=(v,lx,ly,lz)=>{ const q=carToWorld(v,lx,lz); return [q.x,v.pos.y+ly,q.z]; };
const behind=(x,z,h,d,y)=>[x-Math.sin(h)*d,y,z-Math.cos(h)*d];

// ---- the story's cutscenes ----
function introCut(){
  const bag=()=>carPt(devCar,-.4,1.25,-.95);
  cutscene([
    {d:5.2,from:[470,70,560],to:[400,55,470],look:[60,70,-40],look2:[20,55,-20],fov:46,text:'Toronto. Everybody calls it the 6ix. Nobody can tell you why.'},
    {d:4.4,from:[236,1.7,156.5],to:[252,1.9,156.5],look:[290,1.4,150],fov:44,who:'Dev',text:'Twelve hours of rideshare. Three stars. One tip, and it was advice.'},
    {d:4.2,from:()=>carPt(devCar,-2.6,1.75,-.3),to:()=>carPt(devCar,-2.1,1.6,-.8),look:bag,fov:38,who:'Dev',text:'Then my last fare got out at Union... and left this in my back seat.'},
    {d:3,from:()=>behind(P.x,P.z,P.h,12,5.5),to:()=>behind(P.x,P.z,P.h,6.5,4.2),look:()=>[P.x+Math.sin(P.h)*4,2.4,P.z+Math.cos(P.h)*4],fov:55,who:'Dev',text:"Somebody's going to want it back."}
  ],()=>{ camA=P.h; });
}
function bagCut(onEnd){ // first time in the car with the bag: the phone buzzes
  const v=devCar;
  cutscene([
    {d:3,from:()=>carPt(v,.35,1.55,.9),to:()=>carPt(v,.3,1.5,.6),look:()=>carPt(v,-.4,1.2,-1),fov:52,who:'Text, unknown number',text:'"You have our bag. Bring it to Kensington Market. Now."',start(){ if(window.HSPhone&&HSPhone.receive) try{ HSPhone.receive('unknown','You have our bag. Bring it to Kensington Market. Now.'); }catch(e){} blip(990,.08,'sine',.12); setTimeout(()=>blip(990,.08,'sine',.12),160); }},
    {d:2.8,from:()=>carPt(v,1.2,.9,9),to:()=>carPt(v,.6,1.1,7),look:()=>carPt(v,0,1.1,0),fov:44,who:'Dev',text:'Kensington. Sure. What could possibly go wrong.'}
  ],onEnd);
}
function ambushCut(suv,onEnd){
  const v=P.car||devCar;
  cutscene([
    {d:2.4,from:()=>carPt(v,3,3.2,-8),to:()=>carPt(v,2,2.6,-5),look:()=>carPt(v,0,1.2,6),fov:50,who:'Dev',text:"Okay. I'm here. Where are you?"},
    {d:2.8,from:()=>suv&&!suv.removed?carPt(suv,-2.5,.8,11):carPt(v,0,1,10),to:()=>suv&&!suv.removed?carPt(suv,-2.2,.9,8.5):carPt(v,0,1,9),look:()=>suv&&!suv.removed?[suv.pos.x,1.4,suv.pos.z]:[v.pos.x,1,v.pos.z],fov:42,who:'Dev',text:'Black SUVs. Tinted. No plates. Oh, come on.'}
  ],onEnd);
}
function lockerCut(){ // the bag goes in locker 66: walk up, door, bag, click, then the crane shot over the docks
  const sx=P.x, sz=P.z, sh=P.h, lx=LOCK.x, lz=LOCK.z+.15, wh=Math.atan2(lx-sx,lz-sz);
  cutscene([
    {d:1.5,from:[lx-6,1.1,lz-5.5],to:[lx-4.5,1.2,lz-4.8],look:()=>[P.x,1.3,P.z],fov:40,
      at(k){ const e=k*k*(3-2*k); P.x=sx+(lx-sx)*e; P.z=sz+(lz-sz)*e; P.h=k<.75?sh+angDiff(sh,wh)*Math.min(1,k*4):wh+angDiff(wh,0)*(k-.75)*4; P.ph+=.12; animLimbs(dev,P.ph,.8); },
      end(){ P.x=lx; P.z=lz; P.h=Math.atan2(LOCK.x-lx,LKZ-lz); animLimbs(dev,0,0); }},
    {d:1.7,from:[lx+1.6,1.6,lz-1.6],to:[lx+1.3,1.5,lz-1.3],look:[LOCK.x,1.35,LKZ],fov:40,start(){ stashBag(); }},
    {d:1.2,from:[lx+.4,1.4,lz-1.1],to:[lx+.3,1.38,lz-.95],look:[LOCK.x+.3,1.35,LKZ],fov:34,end(){ if(STASH.t>=0){ STASH.t=1.6; updateStash(0); } }},
    {d:4,from:[lx+3,2.2,lz-6],to:[lx+14,74,lz-26],look:[LOCK.x,1.5,LKZ],look2:[lx+40,8,lz+70],fov:48,linear:true,noClip:true,who:'Dev',text:'Locker 66. Nobody followed me. Probably.'} // a crane straight up the terminal's face, then out over the docks
  ],()=>{ if(M.phase===3) finishJob(); camA=P.h; });
}

// ================= stamina, food buffs, armour =================
const buff=k=>P.buffs[k]&&P.buffs[k].until>time?P.buffs[k]:null;
function stMax(){ const b=buff('max'); return clamp(100+(b?b.k:0),40,160); }
function stamina(){ P.st=stMax(); P.tired=false; } // no stamina any more: sprinting (and swimming) never runs out
const drunk=()=>!!buff('drunk');
function eat(f){ // f: {name, hp, st, buff:{kind,k,dur}}
  if(f.hp) P.hp=clamp(P.hp+f.hp,1,100);
  if(f.st) P.st=clamp(P.st+f.st,0,stMax()+(f.buff&&f.buff.kind==='max'?f.buff.k:0));
  if(f.buff) P.buffs[f.buff.kind]={k:f.buff.k,until:time+f.buff.dur};
  if(f.armor) P.armor=Math.min(100,P.armor+f.armor);
  P.hurtT=Math.max(P.hurtT,6); hudT=0;
}

// ================= grenades =================
const nades=[], NADEG=new THREE.SphereGeometry(.13,8,6), NADEM=lam('#3d4a2c');
function launchNade(x,y,z,vx,vy,vz){ const m=new THREE.Mesh(NADEG,NADEM); m.position.set(x,y,z); scene.add(m); nades.push({m,vx,vy,vz,t:0}); }
function updateNades(dt){
  updateRockets(dt); // (rockets live just below blast())
  for(let k=nades.length-1;k>=0;k--){ const n=nades[k], p=n.m.position; n.t+=dt; n.vy-=GRAV*dt;
    const nx=p.x+n.vx*dt, ny=p.y+n.vy*dt, nz=p.z+n.vz*dt; let hit=n.t>4;
    if(!hit&&segHit(p.x,p.z,nx,nz,p.y,ny)<=1) hit=true;
    if(!hit&&ny<=groundAt(nx,nz)+.1) hit=true;
    if(!hit) for(const v of vehicles){ if(v.isPlayer) continue; if(touchCar(v,nx,nz,.25)&&ny<v.pos.y+CLR+v.s.bh+(v.s.ch||0)+.4&&ny>v.pos.y-.2){ hit=true; break; } }
    if(!hit) for(const q of peds) if((q.state==='walk'||q.state==='flee')&&hyp(q.x-nx,q.z-nz)<.6&&ny<2){ hit=true; break; }
    if(!hit) for(const o of officers) if(offUp(o)&&hyp(o.x-nx,o.z-nz)<.6&&ny<2){ hit=true; break; }
    p.set(nx,ny,nz); n.m.rotation.x+=dt*9;
    if(hit){ scene.remove(n.m); nades.splice(k,1); const q=1.2/Math.max(1,hyp(n.vx,n.vz)); blast(nx-n.vx*q*.5,Math.max(ny,groundAt(nx,nz)+.4),nz-n.vz*q*.5,10); } } // (a step back, so it goes off on your side of the wall)
}
// an explosion that isn't a car: grenades (and anything else that goes bang). Walls stop it. other: somebody else did it, so it isn't your crime
function blast(x,y,z,R,other){
  const pp=playerPos(), dP=hyp(pp.x-x,pp.z-z);
  fireball(x,z); flash(x,y,z,3.2,'#ffd27a',.16); shakeAmt=Math.max(shakeAmt,clamp(2-dP/25,0,1.6)); rumble(clamp(1-dP/45,0,1),1,400);
  if(window.HSAudio&&HSAudio.explosion) try{ HSAudio.explosion({x,z},1); }catch(e){} else { bang(1,1.3,500); thud(1); }
  if(!isLand(x,z)) for(let k=0;k<10;k++) puff(x+rnd(-2,2),WATER_Y+rnd(0,2),z+rnd(-2,2));
  for(const o of [...vehicles]){ if(o.exploded) continue; const dx=o.pos.x-x, dz=o.pos.z-z, d=hyp(dx,dz); if(d>R||!blastHits(x,y,z,o.pos.x,o.pos.z,o.pos.y+1)) continue; if(!other) o.meT=time;
    if(d<R*.42&&!o.isPlayer&&!o.s.armored){ explode(o); continue; }
    o.vx+=dx/(d||1)*(R-d)*1.4; o.vz+=dz/(d||1)*(R-d)*1.4; damage(o,(R-d)*10,0); }
  for(const q of peds){ if(q.state==='down') continue; const dx=q.x-x, dz=q.z-z, d=hyp(dx,dz); if(d<R&&blastHits(x,y,z,q.x,q.z)){ q.state='fly'; q.vx=dx/(d||1)*9; q.vz=dz/(d||1)*9; q.vy=7; q.y=.1; q.g.rotation.set(0,0,0); } }
  for(const o of officers){ if(!offUp(o)) continue; const dx=o.x-x, dz=o.z-z, d=hyp(dx,dz); if(d<R&&blastHits(x,y,z,o.x,o.z)){ o.hp-=(R-d)*30; o.dead=o.hp<=0; o.state='fly'; o.vx=dx/(d||1)*9; o.vz=dz/(d||1)*9; o.vy=7; o.y=.1; if(o.dead&&!o.thug&&!other) copKilled('Cop killed'); } }
  if(P.mode==='foot'&&dP<R*.8&&P.lock<=0&&!P.zone&&blastHits(x,y,z,P.x,P.z,pY()+1.1)){ hurt((R*.8-dP)*10); if(!P.fly&&P.lock<=0){ const k=1/(dP||1); P.fly={vx:(P.x-x)*k*8,vz:(P.z-z)*k*8,vy:5,y:.4+pY(),rx:0,down:0}; } }
  modAll('blast',x,y,z,R); modAll('boom',x,y,z,R);
  if(!other&&dP<140) crime(2,'Explosion',.9,x,z,true);
}
// ---- rockets: fly dead straight at 60 m/s with a little smoke trail, and go off against whatever they touch (walls, the ground, cars, people) ----
const rockets=[], rkTrail=[], RK_SPEED=60, RKM=lam('#4b5a35'), RKF=new THREE.MeshBasicMaterial({color:'#ffb347'});
const RKG={body:new THREE.CylinderGeometry(.07,.07,.62,8).rotateX(Math.PI/2), tip:new THREE.ConeGeometry(.1,.26,8).rotateX(Math.PI/2).translate(0,0,.44),
  fin:new THREE.BoxGeometry(.3,.02,.12).translate(0,0,-.26), fin2:new THREE.BoxGeometry(.02,.3,.12).translate(0,0,-.26), puff:new THREE.SphereGeometry(.16,6,5)};
function launchRocket(x,y,z,dx,dy,dz){
  const g=new THREE.Group(), fl=new THREE.Mesh(FXG,RKF); fl.scale.setScalar(.13); fl.position.z=-.42; // the motor's glow out the back
  g.add(new THREE.Mesh(RKG.body,RKM),new THREE.Mesh(RKG.tip,RKM),new THREE.Mesh(RKG.fin,RKM),new THREE.Mesh(RKG.fin2,RKM),fl);
  g.position.set(x,y,z); g.lookAt(x+dx,y+dy,z+dz); scene.add(g);
  rockets.push({g,fl,a:Math.atan2(dx,dz),p:Math.asin(clamp(dy,-1,1)),t:0}); }
function rkPuff(x,y,z){ let s=rkTrail.find(q=>!q.live);
  if(!s){ if(rkTrail.length>=90) return; const m=new THREE.Mesh(RKG.puff,new THREE.MeshBasicMaterial({color:'#d8d6d2',transparent:true,opacity:.5,depthWrite:false})); scene.add(m); s={m,live:false}; rkTrail.push(s); }
  s.live=true; s.t=0; s.m.visible=true; s.m.position.set(x+rnd(-.08,.08),y+rnd(-.08,.08),z+rnd(-.08,.08)); s.m.scale.setScalar(1); }
function updateRockets(dt){
  for(const s of rkTrail){ if(!s.live) continue; s.t+=dt; s.m.position.y+=dt*.5; s.m.scale.setScalar(1+s.t*3.5); s.m.material.opacity=.5*(1-s.t/.9); if(s.t>.9){ s.live=false; s.m.visible=false; } }
  for(let k=rockets.length-1;k>=0;k--){ const r=rockets[k], p=r.g.position, step=RK_SPEED*dt; r.t+=dt;
    const R=makeRay(r.a,r.p,p.x,p.z,p.y), h=shootRay(R,step), nx=p.x+R.dx*step, ny=p.y+R.dy*step, nz=p.z+R.dz*step; // the same test as a bullet, one frame's flight long
    let hit=h.kind?h:null;
    if(!hit&&ny<=groundAt(nx,nz)+.05) hit={x:nx,y:ny,z:nz}; // ramps and the lake
    if(!hit&&r.t>4.5) hit={x:p.x,y:p.y,z:p.z}; // out of fuel: it goes off in the air
    const len=hit?hyp(hit.x-p.x,hit.y-p.y,hit.z-p.z):step, n=Math.max(1,Math.round(len/1.5)); for(let i=0;i<n;i++){ const q=len*i/n-.4; rkPuff(p.x+R.dx*q,p.y+R.dy*q,p.z+R.dz*q); } // smoke every metre and a half
    if(hit){ scene.remove(r.g); rockets.splice(k,1); const v=h.kind==='veh'?h.hit:null; if(v) v.meT=time;
      if(v&&v.s.armored&&!v.exploded) damage(v,240,0); if(v&&!v.exploded&&!v.s.armored) explode(v); // a direct hit on a car: it goes up (and throws everything near it)
      else blast(hit.x-R.dx*.4,Math.max(hit.y,groundAt(hit.x,hit.z)+.4),hit.z-R.dz*.4,10); // (just short of the wall it hit, so the wall shields whoever is behind it)
      continue; }
    p.set(nx,ny,nz); r.fl.scale.setScalar(.1+Math.random()*.08); }
}
// ---- the hockey stick's swing and the machine gun's weight (module hooks: they run after the core has moved and posed Dev) ----
const WPN={x0:null,z0:0,sw:false};
mod({
  control(){ WPN.x0=P.mode==='foot'&&!P.fly&&WEAPONS[P.weapon].slow?P.x:null; WPN.z0=P.z; return false; }, // where Dev stood before this frame's step...
  constrain(){ const k=WPN.x0!=null&&WEAPONS[P.weapon].slow; if(k){ P.x=WPN.x0+(P.x-WPN.x0)*k; P.z=WPN.z0+(P.z-WPN.z0)*k; } WPN.x0=null; return false; }, // ...so the heavy gun can shorten it
  pose(){ const sw=P.weapon==='stick'&&P.punchT>0&&P.mode==='foot'&&!P.fly;
    if(sw){ const k=1-P.punchT/STICK_T; // 0 -> 1 through the swing: wind up behind, slash across, follow through and settle
      dev.AR.rotation.x=k<.22?1.1*k/.22:k<.5?1.1-2.7*(k-.22)/.28:-1.6*(1-(k-.5)/.5);
      dev.AR.rotation.z=k<.22?.3*k/.22:k<.5?.3-.75*(k-.22)/.28:-.45*(1-(k-.5)/.5);
      dev.g.rotation.y+=k<.22?.35*k/.22:k<.5?.35-.65*(k-.22)/.28:-.3*(1-(k-.5)/.5); } // the shoulders turn into it
    else if(WPN.sw) dev.AR.rotation.z=0;
    WPN.sw=sw; }
});

// ================= menus: one list UI for shops, the gun counter and the garage (d-pad / stick, A buys, B leaves) =================
const MENU={o:null,items:[],sel:0,navT:0};
function openMenu(o){ if(CUT.on) return; // o: {title, sub, build()->[{label, sub, right, head, dis, why, fn()->false to close}], help, cam(dt), onClose()}
  MENU.o=o; MENU.sel=-1; state='menu'; for(const k in keys) keys[k]=false; P.aiming=false; P.dbAim=false;
  $('menu').hidden=false; $('menuT').textContent=o.title; $('menuS').textContent=o.sub||''; renderMenu(); menuNav(1);
  if(window.HSAudio&&HSAudio.ui) try{ HSAudio.ui('select'); }catch(e){}
}
function renderMenu(){
  const o=MENU.o; if(!o) return; MENU.items=o.build(); const L=$('menuL'); L.innerHTML='';
  MENU.items.forEach((it,i)=>{ const d=document.createElement('div'); d.className='mi'+(it.head?' head':'')+(it.dis?' dis':'')+(it.info?' info':'')+(it.read?' read':'')+(i===MENU.sel?' sel':'');
    if(it.head) d.textContent=it.label;
    else { d.innerHTML='<span></span><b></b>'; d.firstChild.textContent=it.label; if(it.sub){ const s=document.createElement('small'); s.textContent=it.sub; d.firstChild.appendChild(s); } d.lastChild.textContent=it.right||'';
      d.addEventListener('mouseenter',()=>{ MENU.sel=i; hlMenu(); }); d.addEventListener('click',()=>{ MENU.sel=i; menuPick(); }); }
    L.appendChild(d); });
  const vb=o.verb||'buy'; // must: a choice you can't walk away from
  $('menuH').innerHTML=(o.help||'')+(inputMode==='pad'?`<kbd class="pad pad-A">A</kbd> ${vb}${o.must?'':' · <kbd class="pad pad-B">B</kbd> leave'}`:`<kbd>Enter</kbd> ${vb}${o.must?'':' · <kbd>Esc</kbd> leave'}`);
  $('cash').textContent=money(P.cash);
}
function hlMenu(){ [...$('menuL').children].forEach((d,i)=>d.classList.toggle('sel',i===MENU.sel)); const d=$('menuL').children[MENU.sel]; if(d&&d.scrollIntoView) d.scrollIntoView({block:'nearest'});
  if(MENU.o&&MENU.o.onSel) try{ MENU.o.onSel(MENU.items[MENU.sel]); }catch(e){} } // a menu can show what the highlighted row would do (the paint shop previews colours)
function menuNav(d){ const n=MENU.items.length; if(!n) return; let i=MENU.sel, ok=false; for(let k=0;k<n;k++){ i=(i+d+n)%n; if(!MENU.items[i].head&&!MENU.items[i].info){ ok=true; break; } } if(!ok){ MENU.sel=-1; hlMenu(); return; } // (a page you only read: nothing to pick)
  MENU.sel=i; if(MENU.items[i].amt){ DAMT.fresh=true; renderMenu(); } hlMenu(); blip(700,.03,'sine',.05); }
function menuPick(){ const it=MENU.items[MENU.sel]; if(!it||it.head) return;
  if(it.dis){ blip(220,.12,'square',.08); if(it.why) $('menuS').textContent=it.why; return; }
  const keep=it.fn(); if(keep===false) closeMenu(true); else renderMenu(); }
function closeMenu(done){ if(!MENU.o||(MENU.o.must&&done!==true)) return; const f=MENU.o.onClose; MENU.o=null; $('menu').hidden=true; state='play'; hudT=0; camPull=1; if(f) f(); }
function menuInput(e){ // keyboard while a menu is open
  const c=e.code, it=MENU.items[MENU.sel]; if(it&&it.amt&&!e.ctrlKey&&!e.metaKey&&damtKey(e)){ renderMenu(); return; } // a row with an amount of money: type it
  if(['ArrowUp','KeyW'].includes(c)) menuNav(-1); else if(['ArrowDown','KeyS'].includes(c)) menuNav(1);
  else if(['Enter','NumpadEnter','Space','KeyE'].includes(c)){ if(!e.repeat) menuPick(); } else if(['Escape','Backspace','KeyQ','KeyP'].includes(c)) closeMenu(); }
function menuPad(edge,ly){
  if(edge(12)) menuNav(-1); if(edge(13)) menuNav(1); if(edge(0)) menuPick(); else if(edge(1)||edge(9)) closeMenu();
  { const it=MENU.items[MENU.sel]; if(it&&it.amt&&(edge(14)||edge(15))){ damtStep(edge(15)?1:-1); renderMenu(); } }
  MENU.navT-=1/60; if(Math.abs(ly)>.55){ if(MENU.navT<=0){ menuNav(ly>0?1:-1); MENU.navT=.2; } } else MENU.navT=0; }
const money=n=>'$'+n.toLocaleString('en-CA',{minimumFractionDigits:n%1?2:0,maximumFractionDigits:2});
function pay(n){ if(P.cash<n){ blip(220,.12,'square',.08); $('menuS').textContent="You're $"+(n-P.cash).toLocaleString('en-CA')+' short.'; return false; } P.cash-=n; chime(); return true; }

