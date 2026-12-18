// Heat Six · Rook's two big story heists, run again in Online: Red Rocket (a streetcar full of money on King Street)
// and The Relief Line (the subway station that never opened). They work like the others in 20-heists.js: preps first, then the finale,
// and other players can join the crew. They reuse the story's pieces: the "not in service" streetcar (23) and the station under King and Sherbourne (24).

HEISTS.splice(HEISTS.findIndex(h=>h.r>10),0,
  {id:'rocket',nm:'Red Rocket',r:10,pay:40000,rp:3000,cd:2400,desc:'Car 4118 runs the length of King Street, not in service and full of a bookie\'s money. Drive beside it and Rook\'s man on board throws the bags into your truck.',
    preps:[{id:'pick',nm:'The pickup',d:'Rook wants a pickup with a big bed. Take one off a building site crew and park it just off King Street West.'}]});
HEISTS.push({id:'relief',nm:'The Relief Line',r:20,pay:150000,rp:8000,cd:4800,desc:'The station under King and Sherbourne has been "opening soon" since 2017. Under it sits forty years of dirty money. Drill the vault, grab what you can carry, and outrun the lake.',
    preps:[{id:'mixer',nm:'The cement truck',d:'Nobody looks twice at a cement truck. Take one from a building site and park it near the station.'},
      {id:'keys',nm:'The station keycard',d:'A transit supervisor carries the station keycard and drives around downtown all day. Stop his SUV and take it off him.'}]});
{ const ok=hjOK, stash=hjStash;
  hjOK=function(H){ if(H.id==='rocket') return TTC.routes.some(q=>q.id==='504'); if(H.id==='relief') return true; return ok(H); };
  hjStash=function(id){ if(id==='rocket') return hFix(4047,-430,70,20,60); if(id==='relief') return hFix(4048,RLK.x,RLK.z,20,50); return stash(id); }; }
// a grab that isn't money (a breaker, say): no "+$0 in the bag", but the crew still sees it done
function hjMark(J,i){ if(hjTake(J,i,false)&&!J.lead) hjTo(J,{t:'hx',l:i}); }
const hjLive=v=>!!v&&!v.removed&&!v.wrecked&&!v.exploded;
const hjBagsOf=J=>J.loot.reduce((n,L)=>n+(L.kind==='bag'&&L.taken?1:0),0);

// ================= Red Rocket =================
const RRO={n:10,s0:-478,end:548,v:9.6,wait:3,man:null};
// Rook's man on the streetcar: one body, made once, shown only during the job
function rroMan(){ if(!RRO.man){ const p=RRO.man=makePerson('#c8102e','#23252b','#8d5524'); scene.add(p.g); } return RRO.man; }
HPREP.rocket=[J=>{ const sp=hCurb(J.R,-200,0,250,520), st=hjStash('rocket'), X=J.x, live=()=>hjLive(X.v);
  return [
  {o:J=>X.v?`Take the pickup${gLeft(J.gs)?` · ${gLeft(J.gs)} ${gLeft(J.gs)===1?'guard':'guards'}`:''}`:'Find the pickup at the building site',mk:false,tg:()=>live()?X.v.pos:sp,
   tick(J){ const pp=playerPos(); if(!X.v&&hyp(sp.x-pp.x,sp.z-pp.z)<170){ X.v=hjCar(J,'pickup','#8a5a2b',sp); for(let k=0;k<3;k++){ const a=k/3*TAU+.9; const g=gSpawn(sp.x+Math.sin(a)*6.5,sp.z+Math.cos(a)*6.5,a,{r:24}); if(g) J.gs.push(g); } }
     gTick(J.gs); if(X.v&&!live()){ hjLose(J,'The pickup is wrecked. Rook wanted it in one piece.'); return false; } return !!X.v&&P.car===X.v; }},
  {o:'Lose the cops',lead:true,tick:()=>!WA.stars},
  {o:()=>`Park the pickup on ${streetName(st.x,st.z)}, just off King`,tg:()=>st,r:4,
   tick(J){ if(X.v&&!live()){ hjLose(J,'The pickup is wrecked.'); return false; } return P.car===X.v&&!WA.stars&&inMk(st.x,st.z,5,true); },
   off(){ if(P.car===X.v) exitCar(true); }}]; }];
HFIN.rocket=J=>{ const X=J.x, st=hjStash('rocket'), wait={x:-462,z:78.6}, drop=hCurb(J.R,-440,80,650,950), live=()=>hjLive(X.tk);
  for(let i=0;i<RRO.n;i++) hjLoot(J,'bag',0,0,J.H.pay/RRO.n,{walk:false});
  J.undo.push(()=>{ if(RRO.man) RRO.man.g.visible=false; for(const f of X.fly||[]) scene.remove(f.m); });
  // the streetcar's place on King comes from the job's clock, so everyone in the crew sees it in the same spot
  const tramAt=(J,dt)=>{ const t=X.tram; if(!t) return; if(J.lead) X.ts=J.T; else { X.ts=(X.ts==null?J.T:X.ts)-dt; if(Math.abs(X.ts-J.T)>1.5) X.ts=J.T; }
    const s=clamp(RRO.end-Math.max(0,X.ts)*RRO.v,RRO.s0,RRO.end); X.sp=s>RRO.s0&&s<RRO.end?RRO.v:0; t.nis.v=0; t.s=s; ttcPose(t); };
  const start=J=>{ if(X.tram) return; X.tram=nisStart(RRO.s0,0); const u=ST.undo.pop(); J.undo.push(()=>{ try{ u(); }catch(e){} }); };
  return [
  {o:()=>WA.stars?'Lose the cops, then get in the pickup':'Get in the pickup on '+streetName(st.x,st.z),mk:false,tg:()=>live()?X.tk.pos:st,
   on(J){ X.tk=hjCar(J,'pickup','#8a5a2b',st); X.tk.hp=X.tk.hp0=460; X.tk.armK=.7; X.tk.tune=1.15; X.pile=0; },
   tick(J){ if(!live()){ hjLose(J,'The pickup is wrecked. No truck, no job.'); return false; } return P.car===X.tk&&!WA.stars; }},
  {o:'Wait for the streetcar at King and Dufferin',tg:()=>wait,r:7,
   tick(J){ if(!live()){ hjLose(J,'The pickup is wrecked. No truck, no job.'); return false; } return (P.car===X.tk||!J.lead)&&inMk(wait.x,wait.z,12); }},
  {o:J=>{ const t=X.tram; if(!t||X.sp===0&&J.bags===0) return 'Here it comes. Pull up beside the streetcar'; return X.ok?`Stay beside the streetcar: ${J.bags} of ${RRO.n} bags`:`Get beside the streetcar and match its speed: ${J.bags} of ${RRO.n} bags`; },mk:false,lead:true,
   tg:()=>X.tram?{x:X.tram.x,z:79.4}:wait,
   on(J){ start(J); J.T=(RRO.end-RRO.s0)/RRO.v+RRO.wait; X.ts=J.T; X.hold=0; X.fly=X.fly||[]; X.al=0; const m=rroMan(); m.g.visible=true;
     toast('Car 4118. Not in service. Rook\'s man is on board.','gold'); },
   tick(J,dt){ tramAt(J,dt); const t=X.tram, v=X.tk, m=rroMan(); if(!t) return false;
     stYield({pos:t.g.position,h:t.h,vx:X.sp,vz:0,hz:1e9},dt,60);
     const mine=live()&&P.car===v, f=mine?v.pos.x-t.x:99, lat=mine?Math.abs(v.pos.z-t.z):99, ok=mine&&X.sp>0&&Math.abs(f)<8&&lat>2.2&&lat<6.6&&Math.abs(v.vx-X.sp)<4.5; X.ok=ok;
     // he hangs out of the doorway on your side (on the step, outside the wall), moves along the car towards you, and throws when you're right there
     const side=mine&&v.pos.z<t.z?-1:1, gx=t.x+clamp(mine?f:0,-6,6); m.g.position.set(gx,.5,t.z+side*1.62); m.g.rotation.set(0,side<0?Math.PI:0,0);
     const each=X.al?3.6:4.4; X.hold=ok?X.hold+dt:Math.max(0,X.hold-dt*.5); m.AR.rotation.x=m.AL.rotation.x=-1.1-Math.sin(clamp(X.hold/each,0,1)*Math.PI)*1.4;
     if(X.hold>each){ X.hold=0; const L=J.loot.find(q=>!q.taken&&!q.fly); if(L){ L.fly=1; const b=lootMesh('bag'); b.position.set(gx,2.3,m.g.position.z); X.fly.push({m:b,t:0,x:gx,z:m.g.position.z,L}); } }
     for(let i=X.fly.length-1;i>=0;i--){ const q=X.fly[i]; q.t+=dt/.55; const c=live()?carToWorld(v,0,-v.s.L/2+1):{x:q.x,z:q.z}, ax=q.x+X.sp*q.t*.55;
       q.m.position.set(ax+(c.x-ax)*q.t,2.3+Math.sin(Math.min(q.t,1)*Math.PI)*1.1-q.t*1.1,q.z+(c.z-q.z)*q.t); q.m.rotation.x+=dt*6;
       if(q.t>=1){ scene.remove(q.m); X.fly.splice(i,1); q.L.fly=0; if(live()&&hyp(c.x-v.pos.x,c.z-v.pos.z)<4){ if(!q.L.taken){ hjGrab(J,q.L.i); rrBag(X); } } } }
     // the driver isn't in on it: a few bags in, he pulls the alarm
     if(J.bags>=3&&X.al<1){ X.al=1; hStars(J,2,'Streetcar robbery',2,t.x,t.z); toast('The driver pulled the alarm!','red'); }
     if(J.bags>=7&&X.al<2){ X.al=2; hStars(J,3,'Streetcar robbery',3,t.x,t.z); }
     if(J.bags>=RRO.n) return true;
     if(X.ts<=0){ if(J.bags>=4) return true; hjLose(J,'The streetcar made it to the yard with the money still on it.'); }
     return false; },
   off(J){ if(RRO.man) RRO.man.g.visible=false; for(const q of X.fly||[]){ scene.remove(q.m); q.L.fly=0; } if(X.fly) X.fly.length=0; J.T=0; if(X.tram&&X.tram.nis) X.tram.nis.v=14; },
   mm(ctx,k){ const t=X.tram; if(t){ ctx.beginPath(); ctx.arc(t.x,t.z,5/k,0,TAU); ctx.fillStyle='#ffc23d'; ctx.fill(); } }},
  {o:'Lose the cops',lead:true,tick(J){ if(J.lead&&!live()){ hjLose(J,'The pickup went up, and the bags with it.'); return false; } return !WA.stars; }},
  {o:J=>`Take the pickup and the ${J.bags} bags to the drop`,tg:()=>drop,r:6,
   tick(J){ if(J.lead&&!live()){ hjLose(J,'The pickup went up, and the bags with it.'); return false; } return (J.lead?P.car===X.tk:!!P.car)&&!WA.stars&&inMk(drop.x,drop.z,7,true); }}]; };

// ================= The Relief Line =================
const RLO={dm:null,dg:null};
const rlDrill=()=>{ if(!RLO.dm){ const m=RLO.dm=new THREE.Mesh(new THREE.BoxGeometry(1.4,.6,.6),lam('#ff7a1a')); m.position.set(rlx(125),1.9,rlz(.4)); m.visible=false; scene.add(m); } return RLO.dm; };
function hjMixer(J,p){ const v=hjCar(J,'armored','#e9e4da',p);
  if(!RLO.dg) RLO.dg=[new THREE.CylinderGeometry(.95,1.45,3.5,14),new THREE.CylinderGeometry(1.3,1.5,.5,14),new THREE.CylinderGeometry(.5,.95,.7,12)];
  const d=new THREE.Group(), b=new THREE.Mesh(RLO.dg[0],lam('#f4f4f4')), s=new THREE.Mesh(RLO.dg[1],lam('#ff7a1a')), n=new THREE.Mesh(RLO.dg[2],lam('#9aa3a8'));
  s.position.y=-.8; n.position.y=2.05; d.add(b,s,n); d.position.set(0,2.5,-1); d.rotation.x=-1.25; v.mesh.add(d); v.drum=b; v.hp=v.hp0=700; return v; }
// nobody calls the police from forty metres underground
{ const c0=crime; crime=function(){ if(ONL.on&&rlIn()) return; return c0.apply(null,arguments); }; }
HPREP.relief=[J=>{ const sp=hCurb(J.R,RLK.x,RLK.z,380,700), st=hjStash('relief'), X=J.x, live=()=>hjLive(X.v);
  return [
  {o:J=>X.v?`Take the cement truck${gLeft(J.gs)?` · ${gLeft(J.gs)} ${gLeft(J.gs)===1?'guard':'guards'}`:''}`:'Find the cement truck at the building site',mk:false,tg:()=>live()?X.v.pos:sp,
   tick(J){ const pp=playerPos(); if(!X.v&&hyp(sp.x-pp.x,sp.z-pp.z)<170){ X.v=hjMixer(J,sp); for(let k=0;k<4;k++){ const a=k/4*TAU+.5; const g=gSpawn(sp.x+Math.sin(a)*7,sp.z+Math.cos(a)*7,a,{r:26}); if(g) J.gs.push(g); } }
     gTick(J.gs); if(X.v&&!live()){ hjLose(J,'The cement truck is wrecked.'); return false; } return !!X.v&&P.car===X.v; }},
  {o:'Lose the cops',lead:true,tick:()=>!WA.stars},
  {o:()=>`Park the cement truck on ${streetName(st.x,st.z)}, by the station`,tg:()=>st,r:5,
   tick(J){ if(X.v&&!live()){ hjLose(J,'The cement truck is wrecked.'); return false; } return P.car===X.v&&!WA.stars&&inMk(st.x,st.z,6,true); },
   off(){ if(P.car===X.v) exitCar(true); }}]; },
 J=>{ const st=hCurb(J.R,RLK.x,RLK.z,250,550), X=J.x; hjLoot(J,'card',st.x,st.z,0);
  const live=()=>hjLive(X.v), rear=()=>{ const v=X.v; return {x:v.pos.x-Math.sin(v.h)*(v.s.L/2+1.4),z:v.pos.z-Math.cos(v.h)*(v.s.L/2+1.4)}; };
  return [
  {o:()=>X.go?'Stop the supervisor\'s SUV: ram it, shoot the tires or box it in':'Find the transit supervisor\'s white SUV',mk:false,tg:()=>live()?X.v.pos:st,
   on(J){ X.v=hjCar(J,'suv','#eef0f2',st); X.go=false; X.stopT=0; },
   tick(J,dt){ const v=X.v; if(!live()){ hjLose(J,'The SUV went up, keycard and all.'); return false; }
     const pp=playerPos(), d=hyp(v.pos.x-pp.x,v.pos.z-pp.z);
     if(!X.go&&d<120){ X.go=true; v.driver=true; dressFor(v); v.ai='goto'; v.busy=true; v.wp=null; X.g=hCurb(J.R,v.pos.x,v.pos.z,300,600); v.goal={x:X.g.x,z:X.g.z}; toast('He\'s seen you. He\'s driving off!','gold'); }
     if(!X.go) return false;
     if(hyp(v.pos.x-X.g.x,v.pos.z-X.g.z)<22){ X.g=hCurb(J.R,v.pos.x,v.pos.z,300,600); v.goal={x:X.g.x,z:X.g.z}; v.wp=null; }
     if(J.st>4&&hyp(v.vx,v.vz)<1&&d<40) X.stopT+=dt; else X.stopT=Math.max(0,X.stopT-dt*.5);
     return v.flats>=2||v.hp<=(v.hp0||v.s.hp)*.55||X.stopT>3; },
   off(J){ const v=X.v; if(!live()) return; v.ai='none'; v.driver=false; v.vx*=.3; v.vz*=.3; const p=rear(); const g=gSpawn(p.x,p.z,v.h+Math.PI,{chase:true,hp:140}); if(g){ J.gs.push(g); X.boss=g; } toast('He\'s getting out. He\'s armed!','red'); }},
  {o:()=>X.boss&&offUp(X.boss)?'Take the keycard off the supervisor':'Pick up the keycard',mk:false,tg:J=>X.boss&&offUp(X.boss)?{x:X.boss.x,z:X.boss.z}:J.loot[0].taken?null:J.loot[0],
   tick(J){ gTick(J.gs); const b=X.boss, L=J.loot[0]; if(b&&offUp(b)) return false; if(!L.g) hjShow(L,b?b.x:(live()?rear().x:st.x),b?b.z:(live()?rear().z:st.z)); if(J.st<.3) return false; hjWalk(J); return L.taken; }},
  {o:'Lose the cops',lead:true,tick:()=>!WA.stars}]; }];

const RLM=52; // seconds before the lake fills the vault
HFIN.relief=J=>{ const X=J.x, st=hjStash('relief'), ent={x:RLK.x,z:84}, drop=hCurb(J.R,330,206,550,850), live=()=>hjLive(X.mx);
  RLPL.forEach(q=>hjLoot(J,'bag',rlx(q[0]),rlz(q[1]),J.H.pay/RLPL.length,{walk:false}));
  const B0=J.loot.length; rlBrk.forEach(q=>hjLoot(J,'brk',rlx(q[0]),rlz(q[1]),0,{walk:false}));
  const brk=i=>J.loot[B0+i], nBrk=()=>(brk(0).taken?1:0)+(brk(1).taken?1:0);
  J.undo.push(()=>{ if(rlIn()) rlLeave(RLK.x-5,RLK.z+.4,Math.PI/2); rlReset(); if(RLO.dm) RLO.dm.visible=false; });
  // the set below stays the way the job left it (dying sends you up top, and the game's reset shuts the vault again)
  const keep=J=>{ for(let i=0;i<2;i++) if(RL.lamp[i]) RL.lamp[i].material.color.set(brk(i).taken?'#2bd66b':'#ff3b3b'); if(J.s>=3){ RL.vdc.h=0; RL.vd.rotation.y+=(-1.9-RL.vd.rotation.y)*.06; } if(J.lead) J.bags=hjBagsOf(J); };
  const down=()=>{ if(rlIn()||X.fd) return; X.fd=1; fadeThen(()=>{ X.fd=0; rlEnter(5,0,Math.PI/2); },.9); };
  // after a respawn: walk back to the plywood door on King and go down again
  const back=J=>{ if(rlIn()) return false; const pp=playerPos(); if(P.mode==='foot'&&hyp(pp.x-RLK.x,pp.z-(RLK.z+2))<3.2) down(); return true; };
  const BACK='Get back down into the station: the door on King, by Sherbourne';
  const bx=()=>({x:RLK.x,z:RLK.z+2});
  return [
  {o:()=>WA.stars?'Lose the cops before you go near the station':'Drive the cement truck to the station at King and Sherbourne',mk:false,tg:()=>live()&&P.car!==X.mx?X.mx.pos:ent,r:6,
   on(J){ X.mx=hjMixer(J,st); rlBuild(); rlReset(); },
   tick(J){ if(J.lead&&!live()){ hjLose(J,'The cement truck is wrecked.'); return false; } if(WA.stars) return false; return (P.car===X.mx||!J.lead)&&inMk(ent.x,ent.z,9,true); }},
  {o:J=>rlIn()?`Cut both breakers: ${nBrk()} of 2${gLeft(J.gs)?` · ${gLeft(J.gs)} ${gLeft(J.gs)===1?'guard':'guards'}`:''}`:BACK,mk:false,
   tg:J=>{ if(!rlIn()) return bx(); const [x,z]=rlP(); let b=null, bd=1e9; rlBrk.forEach((q,i)=>{ const d=hyp(q[0]-x,q[1]-z); if(!brk(i).taken&&d<bd){ bd=d; b={x:rlx(q[0]),z:rlz(q[1])}; } }); return b; },
   on(J){ if(P.car) exitCar(true); down(); rlBuild(); if(!X.gs1){ X.gs1=1; for(const [x,z,h] of [[14,-6,-1.5],[20,6,-1.5],[28,-4,-1.5],[30,8,-1.5],[50,-5,-1.5],[60,-11,-1.5],[70,-2,-1.5],[88,-6,-1.5],[96,-12,-1.5],[104,2,-1.5],[91,-22,0]]){ const g=gSpawn(rlx(x),rlz(z),h,{r:22,hp:90}); if(g) J.gs.push(g); } }
     banner('The Relief Line','Two breakers: one past the gates on the left, one at the far end of the platform. They lock the vault.','gold'); },
   hint(J){ if(!rlIn()) return null; const [x,z]=rlP(), i=rlBrk.findIndex((q,j)=>!brk(j).taken&&hyp(q[0]-x,q[1]-z)<2.6); return i>=0?`${btnK('use')} pull the breaker`:null; },
   use(J){ if(!rlIn()) return false; const [x,z]=rlP(), i=rlBrk.findIndex((q,j)=>!brk(j).taken&&hyp(q[0]-x,q[1]-z)<2.6); if(i<0) return false;
     hjMark(J,B0+i); thud(1); stSfx('select'); toast(`Breaker ${nBrk()} of 2`,'green'); return true; },
   tick(J){ keep(J); if(back(J)) return false; gTick(J.gs); return nBrk()>=2; },
   mm(ctx,k){ rlBrk.forEach((q,i)=>{ if(brk(i).taken) return; ctx.beginPath(); ctx.arc(rlx(q[0]),rlz(q[1]),4/k,0,TAU); ctx.fillStyle='#ffc23d'; ctx.fill(); }); }},
  {o:J=>!rlIn()?BACK:X.jam?'The drill jammed! Hit it':X.dr>0?`Drilling the vault: ${Math.floor(X.dr*100)}% · keep them off the drill`:'Set up the drill on the vault door',mk:false,r:1.4,
   tg:J=>!rlIn()?bx():X.dr>0&&!X.jam?null:{x:rlx(124.6),z:rlz(0)},
   on(J){ X.dr=0; X.jam=0; X.js=0; X.w=0; X.nx=2; rlDrill().visible=false; },
   hint(J){ if(!rlIn()) return null; const [x,z]=rlP(); if(hyp(x-124.6,z)>2.8) return null; return X.jam?`${btnK('use')} hit the drill`:X.dr>0?null:`${btnK('use')} set up the drill`; },
   use(J){ if(!rlIn()||P.mode!=='foot') return false; const [x,z]=rlP(); if(hyp(x-124.6,z)>2.8) return false;
     if(!(X.dr>0)){ X.dr=.001; rlDrill().visible=true; toast('Drill on. It takes a minute, and they\'ll come.','gold'); return true; }
     if(X.jam){ X.jam=0; punchS(); toast('Drilling','green'); return true; } return false; },
   tick(J,dt){ keep(J); if(back(J)) return false; gTick(J.gs); if(!(X.dr>0)) return false; const m=rlDrill();
     if(!X.jam){ X.dr+=dt/48; m.position.y=1.9+Math.sin(time*60)*.02; if(Math.random()<dt*9) flash(rlx(125.7),1.9,rlz(.4),.16,'#ffd27a',.05); if(X.js<2&&X.dr>[.34,.7][X.js]){ X.js++; X.jam=1; thud(.6); toast('The drill jammed!','red'); } }
     // they come in waves: down the stairs from the lobby, then up the tunnel behind you
     if(gLeft(J.gs)<3){ X.nx-=dt; if(X.nx<=0&&X.dr<.94){ X.w++; X.nx=5; const L=X.w%2?[[42,-2],[42,2],[40,0],[44,-5],[46,0]]:[[103,50],[101,44],[105,46],[103,40],[104,34]];
       for(const q of L.slice(0,X.w>2?5:4)){ const g=gSpawn(rlx(q[0]),rlz(q[1]),0,{chase:true,hp:80}); if(g) J.gs.push(g); } toast('More guards!','red'); } }
     return X.dr>=1; },
   off(){ if(RLO.dm) RLO.dm.visible=false; thud(1); shakeAmt=Math.max(shakeAmt,1.2); }},
  {o:J=>!rlIn()?BACK:`Grab the money: ${J.bags} of ${RLPL.length}${J.bags>=2?'. Leave through the vault door when you\'re ready':''} · the lake is coming in`,mk:false,lead:true,
   tg:J=>{ if(!rlIn()) return bx(); const [x,z]=rlP(); let b=null, bd=1e9; J.loot.forEach(L=>{ if(L.kind!=='bag'||L.taken) return; const d=hyp(L.x-RL.X-x,L.z-RL.Z-z); if(d<bd){ bd=d; b={x:L.x,z:L.z}; } }); return b||{x:rlx(126),z:rlz(0)}; },
   on(J){ J.T=RLM; X.ho=0; RL.vdc.h=0; RL.wat.visible=true; RL.wat.position.y=.06; banner('The lake is coming in','Stand by a pallet to fill a bag. Get out before the water does it for you.','red'); },
   tick(J,dt){ keep(J); if(back(J)) return J.T<=0; RL.wat.visible=true; RL.wat.position.y=.06+(RLM-J.T)/RLM*.5; if(Math.random()<dt*.35){ shakeAmt=Math.max(shakeAmt,.5); thud(.6); }
     const [x,z]=rlP(), q=J.loot.find(L=>L.kind==='bag'&&!L.taken&&hyp(L.x-RL.X-x,L.z-RL.Z-z)<2.9);
     X.ho=q&&q===X.cur?X.ho+dt:0; X.cur=q||null; if(q&&X.ho>=2.4){ X.ho=0; hjGrab(J,q.i); }
     if(J.T<=0){ if(!J.bags) hjLose(J,'The lake got to the money first.'); return true; }
     return J.bags>=RLPL.length||J.bags>=2&&x<129.6; },
   mm(ctx,k){ for(const L of J.loot) if(L.kind==='bag'&&!L.taken){ ctx.beginPath(); ctx.arc(L.x,L.z,3.4/k,0,TAU); ctx.fillStyle='#5fd35a'; ctx.fill(); } }},
  {o:()=>rlIn()?'RUN! Follow the tunnel to the ladder':'Wait for the crew up top',mk:false,lead:true,
   tg:()=>{ if(!rlIn()) return null; const [x,z]=rlP(), s=rlAlong(x,z)+16, q=rlPt(Math.min(s,RLWL-1)); return {x:rlx(s>RLWL-20?228:q.x),z:rlz(s>RLWL-20?51:q.z)}; },
   on(J){ J.T=0; X.s=-9; X.eq=0; X.up=0; if(rlIn()){ RL.wat.visible=RL.foam.visible=true; camA=P.h=-Math.PI/2; } },
   tick(J,dt){ keep(J); if(!rlIn()) return !!X.up||J.st>1; const [x,z]=rlP(), me=rlAlong(x,z); X.s+=dt*(X.s<me-15?9.5:6.5); const q=rlPt(Math.max(0,X.s)), gap=me-X.s;
     RL.foam.visible=true; RL.foam.position.set(q.x,0,q.z); RL.foam.rotation.y=q.h; RL.wat.position.y=.55+Math.min(.5,J.st*.012);
     X.eq-=dt; if(X.eq<=0){ X.eq=rnd(1.6,3); shakeAmt=Math.max(shakeAmt,.7); thud(.8); const a=rlPt(me+rnd(6,16)); puff(rlx(a.x),5,rlz(a.z)); }
     if(gap<1.2&&!X.up){ X.up=1; if(J.lead){ hjLose(J,'The lake got you.'); return false; } hjTo(J,{t:'hx',d:1}); toast('The lake washed you out. Rook takes a cut for the trouble.','red'); fadeThen(()=>{ rlReset(); rlLeave(330.4,206,Math.PI); },.8); return false; }
     if(x>226&&!X.up){ X.up=1; fadeThen(()=>{ rlReset(); rlLeave(330.4,206,Math.PI); },.8); }
     return false; }},
  {o:'Lose the cops',lead:true,
   on(J){ if(rlIn()) rlLeave(330.4,206,Math.PI); rlReset(); bagShow(J.bags); if(!X.su){ X.su=hjCar(J,'suv','#2f3a2a',{x:325.2,z:197,h:Math.PI}); X.su.hp=X.su.hp0=420; X.su.tune=1.25; }
     hStars(J,3,'Bank robbery',3,330,206); toast('Rook left a car by the ladder.','gold'); },
   tick:()=>!WA.stars},
  {o:J=>`Take the ${J.bags} bags to the drop`,tg:()=>drop,r:6,tick:()=>!WA.stars&&inMk(drop.x,drop.z,7,true)}]; };
