// Heat Six · Story missions 2 to 4, and the police helicopter.
// ================= the story after Back Seat: Southbound, Low Water, Seventh Inning =================
// The people who paid for locker 66 call themselves the Bullpen: a crew that buys Jaybirds games and cashes in on the LongShot betting app.
// The duffel was $400,000 for the closer to blow a save; he lost his nerve and dumped it in the first rideshare he saw (Dev's).
// Wren Okafor, a CP6 News reporter, has been chasing the Bullpen for a year. Progress is saved in localStorage 'heatsix-story'.
const STORY={bs:0,done:0}; // a fresh game: loading a save (the save-slot code, SV) fills this in
function storySave(){ SV.autoPending=true; } // a mission was passed: autosave once things calm down
CONTACTS.push({id:'wren',name:'Wren Okafor',sub:'CP6 News · investigations',color:'#e0a800',initials:'WO',text:true,call:true});
const SGEO=()=>TTC.stations.find(s=>s.name==='St George');
const SJ=[
  {id:'southbound',name:'Southbound',who:'unk',reward:5000,start:{x:LOCK.x,z:LOCK.z,h:Math.atan2(LOCK.x-LOCK.x,LKZ-LOCK.z)},
    desc:'Locker 66 again. An envelope, a man in a red cap on the St George subway platform, and $5,000. Don\'t open it.'},
  {id:'lowwater',name:'Low Water',who:'wren',reward:10000,start:{x:-36,z:252.6,h:0},
    desc:'A reporter says your employers move their books by boat. Take a speedboat and stop theirs before the ledger reaches the Port Lands.'},
  {id:'seventh',name:'Seventh Inning',who:'wren',reward:20000,start:{x:-200,z:176.2,h:Math.PI},
    desc:'Jaybirds game night. Vale\'s lookouts, a rifle on the Tower\'s observation deck, and one black SUV that must not leave the stadium lot.'}];
const SM={act:-1,st:'',t:0,armed:-1,offered:-1,offT:0,ko:null,q:[],tip:0,
  npc:{},boat:null,case:null,suv:null,cop:null,offs:[],look:[],rideStops:0,rideKey:-1,ledger:false,timer:0,roof:0,roofSet:false,fired:0};
const smAlive=()=>state==='play'&&!CUT.on&&P.lock<=0;
const smLater=(t,f)=>SM.q.push({t:time+t,f});
const smTxt=(id,t)=>{ if(hasPhone()) try{ HSPhone.receive(id,t); }catch(e){} };
const smMail=(m)=>{ if(hasPhone()) try{ HSPhone.email({from:m.from,subject:m.subject,body:m.body}); }catch(e){} };
const smSting=n=>{ if(HSA()) try{ HSAudio.stinger(n); }catch(e){} };
function smPerson(shirt,pants,skin,cap,shades){ const p=makePerson(shirt,pants,skin,{male:true,cap:cap||null,shades:!!shades,hair:['#1d1512','short'],wear:shades?'suit':'jacket'}); scene.add(p.g); p.g.visible=false;
  if(cap){ const c=new THREE.Mesh(new THREE.BoxGeometry(.48,.14,.5),lam(cap)); c.position.set(0,2.0,.04); p.g.add(c); const b=new THREE.Mesh(new THREE.BoxGeometry(.4,.04,.26),lam(cap)); b.position.set(0,1.95,.34); p.g.add(b); }
  if(shades){ const s=new THREE.Mesh(new THREE.BoxGeometry(.38,.07,.06),lam('#050505')); s.position.set(0,1.86,.2); p.g.add(s); }
  return Object.assign(p,{x:0,y:0,z:0,h:0,ph:0,on:false,down:false,ft:0,fireT:1}); }
function smPut(p,x,y,z,h){ p.x=x; p.y=y; p.z=z; p.h=h; p.on=true; p.down=false; p.ft=0; p.g.visible=true; p.g.position.set(x,y,z); p.g.rotation.set(0,h,0); animLimbs(p,0,0); }
function smHide(p){ if(p){ p.on=false; p.g.visible=false; } }
function smNpc(k){ const N=SM.npc; if(N[k]) return N[k];
  N[k]=k==='cap'?smPerson('#2f3440','#3a3f4a','#c68642','#c8102e',false)
    :k==='wren'?smPerson('#d4a017','#2b2f3a','#5c3a21',null,false)
    :k==='vale'?smPerson('#2a2d3a','#1f2129','#f1c27d',null,true)
    :smPerson('#151515','#1d1d1d',pick(SKINS),null,true); return N[k]; }
// the start markers: a gold ring on the ground and a soft column you can see from down the street
const SMK=(()=>{ const g=new THREE.Group(), m=new THREE.MeshBasicMaterial({color:'#ffc23d',transparent:true,opacity:.85,depthWrite:false});
  const ring=new THREE.Mesh(new THREE.RingGeometry(1.05,1.45,32).rotateX(-Math.PI/2),m); ring.position.y=.06;
  const col=new THREE.Mesh(new THREE.CylinderGeometry(1.1,1.1,7,20,1,true),new THREE.MeshBasicMaterial({color:'#ffc23d',transparent:true,opacity:.16,depthWrite:false,side:THREE.DoubleSide})); col.position.y=3.5;
  g.add(ring,col); g.visible=false; scene.add(g); return {g,ring,col}; })();
const SCASE=(()=>{ const g=new THREE.Group(); const b=new THREE.Mesh(new THREE.BoxGeometry(.75,.32,.55),lam('#4a2f1a')); b.position.y=.1; const h=new THREE.Mesh(new THREE.BoxGeometry(.3,.08,.06),lam('#c9a227')); h.position.set(0,.3,0);
  const r=new THREE.Mesh(new THREE.RingGeometry(1.6,2,28).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:'#ffc23d',transparent:true,opacity:.8,depthWrite:false})); r.position.y=.05; g.add(b,h,r); g.visible=false; scene.add(g); return g; })();
// the envelope: Dev holds it in the locker scene and hands it over on the platform
const SENV=new THREE.Mesh(new THREE.BoxGeometry(.05,.3,.22),lam('#f4efe2')); SENV.position.set(0,-.74,.14); SENV.visible=false; dev.AR.add(SENV);
function smMarkerK(){ if(ONL.on||M.phase!==4||storyBusy()) return -1; if(SM.armed>=0) return SM.armed; return STORY.done<3&&SM.offered>=STORY.done?STORY.done:-1; }

// ---- getting the player somewhere safe (out of the subway, off the Tower, out of a boat) ----
function smFree(){ if(TTC.ride) ttcAbandon(); if(P.zone==='subway') ttcLeftUnder();
  if(P.car){ if(P.car.s.custom) lkLeave(P.car,P.car.pos.x,P.car.pos.z,false); else exitCar(true); }
  if(P.zone==='lift'||P.zone==='deck'||P.zone==='edge') lkLiftSet(42);
  P.bodyX=0; LAK.dive=LAK.climb=null; LAK.edge=null; LK_HARN.visible=false; if(LAK.snipe) lkSnipeEnd(); P.scoped=false;
  P.zone=null; P.yo=null; P.wet=false; P.fly=null; P.mode='foot'; P.hideDev=false; dev.g.visible=true; P.aiming=false; }
function smToStart(k){ const s=SJ[k].start; smFree(); clearStars(); P.x=s.x; P.z=s.z; P.h=s.h; camA=P.h; resolve(P,.55); }

// ---- starting, finishing, failing ----
function smStart(k,retry){
  smClean(); SM.act=k; SM.t=0; SM.armed=-1; SM.ko=null; WPT.p=null; SM.tip=0;
  if(!retry) smSting('mission_start');
  if(k===0){ SM.st=retry?'toStation':'intro'; if(!retry) smCut0(); else banner('Southbound','You have the envelope. Get it to the man in the red cap at St George.'); }
  else if(k===1){ smPut(smNpc('wren'),-31.4,0,252.4,Math.PI*.15); smBoatSpawn(); SM.ledger=false;
    if(!retry){ SM.st='intro'; smCut1(); } else { SM.st='boat'; banner('Low Water','The Bullpen boat is out in the harbour. Grab a speedboat.'); } }
  else { smPut(smNpc('wren'),-202.6,0,176.4,Math.PI*.6); smLookouts(); if(!SM.roofSet){ SM.roof=SPT.force; SM.roofSet=true; } SPT.force=1; smGun();
    if(!retry){ SM.st='intro'; smCut2(); } else { SM.st='up'; banner('Seventh Inning','Up to the observation deck. Three lookouts. Then Vale.'); } }
}
function smGun(){ P.owned.sniper=true; P.ammo.sniper=Math.max(P.ammo.sniper,16); hudT=0; }
function smClean(){
  for(const k in SM.npc) smHide(SM.npc[k]); for(const o of SM.look) { smHide(o); if(o.mark) o.mark.visible=false; } SM.look=[];
  for(const o of SM.offs) if(o.active&&!o.dead){ o.tw=null; o.wet=false; retireOfficer(o); } SM.offs=[];
  if(SM.boat){ const v=SM.boat; if(!v.isPlayer){ removeVehicle(v); const i=LK_CUST.indexOf(v); if(i>=0) LK_CUST.splice(i,1); } else v.bullpen=false; SM.boat=null; }
  SCASE.visible=false; SM.case=null;
  if(SM.suv){ if(!SM.suv.isPlayer&&!SM.suv.removed) removeVehicle(SM.suv); SM.suv=null; }
  if(SM.cop){ if(!SM.cop.isPlayer&&!SM.cop.removed) removeVehicle(SM.cop); SM.cop=null; }
  if(SM.roofSet){ SPT.force=SM.roof; SM.roofSet=false; }
}
function smAbort(){ if(SM.act<0) return; smClean(); SM.act=-1; SM.st=''; }
function smDone(k){
  const J=SJ[k]; P.cash+=J.reward; chime(); smSting('mission_pass');
  celebrate({kick:'Mission passed',title:J.name,pay:J.reward,line:(k===0?'The transit cops got a good look at your back. Nothing else.':k===1?'The ledger is in a reporter\'s hands. The Bullpen will notice.':'Vale is in cuffs and the story is live on CP6.')});
  const first=STORY.done<=k; STORY.done=Math.max(STORY.done,k+1); storySave();
  SM.act=-1; SM.st=''; const keep=k; smLater(25,()=>{ if(SM.act<0&&keep!==2) smClean(); });
  if(!first) return;
  if(k===0){ smLater(4,()=>smTxt('unk','You were never supposed to get on that train.'));
    smLater(5,()=>newsPush('Transit sting at St George ends in a sprint','Plainclothes TTC officers chased a suspect who "simply got on a train." The TTC says the train was, for once, on time.','Transit')); }
  else if(k===1){ smLater(5,()=>{ smMail({from:'Wren Okafor <wren@cp6news.ca>',subject:'The ledger',body:'Dev,\n\nIt is coded, but not well. Six seasons of Jaybirds games, every one tied to a LongShot account. One name is not coded at all: Thurston Vale.\n\nThe founder of LongShot doesn\'t bet on games. He buys them.\n\nI\'ll be in touch tonight. Don\'t check the app.\n\nW.'}); });
    smLater(6,()=>newsPush('Speedboat sinks after harbour chase','Harbour police say a black speedboat went down off the Island after "a disagreement" with another boat. Nobody has claimed it.','Local')); }
  else { smLater(3,()=>newsPush('LongShot founder arrested in Jaybirds fixing probe','Thurston Vale was taken into custody outside the SkyLid Centre during the seventh-inning stretch. CP6 News obtained the ledger. LongShot says its app is "temporarily very sorry."','Breaking'));
    smLater(9,()=>smMail({from:'Wren Okafor <wren@cp6news.ca>',subject:'We did it',body:'Dev,\n\nThe story ran at 11. Vale is talking. The closer is talking. Everybody is talking.\n\nAbout the $25,000 from locker 66: I didn\'t see anything. You were never on my camera.\n\nIf you ever get tired of driving, CP6 needs a getaway driver. For the news van. Mostly.\n\nW.'}));
    smLater(16,()=>smTxt('unk','You should have kept driving.')); }
}
function smFail(why){ const k=SM.act; if(k<0||SM.st==='failing') return; SM.st='failing'; SM.t=0; banner('Job failed',why+' Back to the start.','red');
  smLater(2.4,()=>{ if(SM.act!==k) return; fadeThen(()=>{ smClean(); smToStart(k); smStart(k,true); },1.2); }); }

// ---- Southbound: locker 66 -> St George platform -> the sting -> out ----
const CAPX=24, CAPZ=2596.6;
function smCut0(){ const lx=LOCK.x, lz=LOCK.z+.15;
  P.x=lx; P.z=lz; P.h=Math.atan2(LOCK.x-lx,LKZ-lz); camA=P.h; animLimbs(dev,0,0);
  cutscene([
    {d:2.6,from:[lx+1.6,1.6,lz-1.6],to:[lx+1.3,1.5,lz-1.3],look:[LOCK.x,1.35,LKZ],fov:40,who:'Dev',text:'Locker 66. Again.',at(k){ lockDoor.rotation.y=-1.8*Math.sin(Math.min(1,k*1.6)*Math.PI/2); }},
    {d:3.6,from:[lx+1.7,1.62,lz-1.5],to:[lx+1.45,1.58,lz-1.25],look:[lx,1.45,lz],fov:40,at(k){ const e=Math.min(1,k*3); P.h=1.9*e; dev.AR.rotation.x=-1.25*e; SENV.visible=true; },who:'Text, unknown number',text:'"Envelope inside. St George, subway platform. Man in a red cap. Don\'t open it."',start(){ smTxt('unk','Envelope inside. St George, subway platform. Man in a red cap. Don\'t open it. $5,000.'); }},
    {d:3,from:[lx-6,1.1,lz-5.5],to:[lx-4.5,1.2,lz-4.8],look:()=>[P.x,1.3,P.z],fov:40,who:'Dev',text:'"Don\'t open it." That went great last time.',at(){ dev.AR.rotation.x=-1.25; SENV.visible=true; },end(){ lockDoor.rotation.y=0; SENV.visible=false; dev.AR.rotation.x=0; }}
  ],()=>{ camA=P.h; if(SM.act===0){ SM.st='toStation'; banner('Southbound','Take the envelope to St George. Union station is right here: Line 1, six stops north.'); } });
}
function smCapNear(){ const c=SM.npc.cap; return c&&c.on&&P.zone==='subway'&&HALLG.visible&&P.mode==='foot'&&hyp(P.x-c.x,P.z-c.z)<2.1; }
function smAtSG(){ const s=SGEO(); return P.zone==='subway'&&!TTC.ride&&TTC.plat&&TTC.plat.s===s; }
function smHandoff(){ const c=SM.npc.cap; P.x=c.x; P.z=c.z+1.55; P.h=Math.PI; camA=P.h; P.moving=false; animLimbs(dev,0,0); c.h=0; c.g.rotation.y=0;
  cutscene([
    {d:3,from:[27.5,-58.3,2599.5],to:[26.6,-58.4,2599.2],look:[24,-58.6,2597.4],fov:44,who:'Red cap',text:'You\'re the driver? Huh. Thought you\'d be taller.'},
    {d:2.6,from:[21.4,-58.5,2595.3],to:[21.8,-58.5,2595.7],look:[24.2,-58.5,2597.6],fov:40,who:'Dev',text:'I get that a lot. This is yours.',at(k){ dev.AR.rotation.x=-1.25*Math.min(1,k*2.5); SENV.visible=true; c.AR.rotation.x=-1.2*Math.min(1,k*2); },end(){ SENV.visible=false; dev.AR.rotation.x=0; }},
    {d:3.6,from:[26.6,-58.3,2598.4],to:[26.3,-58.35,2598.1],look:[24,-58.7,2596.8],fov:40,who:'Red cap',text:'Tonight\'s lineup cards. Signed by the manager. The closer is back in.',start(){ c.AR.add(SENV); SENV.visible=true; c.AL.rotation.x=-1.1; c.AR.rotation.x=-1.1; },end(){ dev.AR.add(SENV); SENV.visible=false; c.AL.rotation.x=c.AR.rotation.x=0; }}
  ],()=>{ camA=P.h; if(SM.act!==0) return; SM.st='talk'; SM.t=0; const T=TTC.plat, L=T.L, i=T.i; let nx=99;
    // the sting lands about 8 s before a train opens its doors, so there is always a way out
    for(const d of [1,-1]) if(!subEnds(L,i,d)) nx=Math.min(nx,subNext(L,i,d,time+6.6)-time);
    SM.timer=clamp(nx-8,10.6,60); });
}
function smSting0(){ SM.st='sting'; SM.t=0; const c=SM.npc.cap; c.run=true;
  say('Transit cop','TRANSIT ENFORCEMENT! Nobody move!',2.6); addStars(1,'Transit sting',1,2);
  banner("It's a sting","Plainclothes transit cops. Get on a train, or get out of the station.",'red');
  SM.offs=[]; if(!SUBW||SUBW.fr!==1) return; const F=twFrame(SUBW.s,1,{}), q={};
  for(const [u,w] of [[44,4.2],[47,11.4]]){ twW(F,u,w,q); const o=spawnOfficer(q.x,q.z,-Math.PI/2,null); if(!o) continue; o.tw={s:SUBW.s,u,w,t:0}; o.wet=true; o.y=HALL.yP; o.g.position.y=HALL.yP; SM.offs.push(o); }
}

// ---- Low Water: a speedboat chase in the harbour ----
const SM_LOOP=[[-170,312],[120,312],[300,318],[455,322],[455,298],[300,302],[120,300],[-170,296]];
const SM_W1={x:168,z:251.6};
function smBoatSpawn(){ const v=lkVehicle('boat','#141518','bullpen',150,306,Math.atan2(300-150,318-306)); v.loop=SM_LOOP; v.wi=2; v.home.wi=2; v.driver=true; v.ai='loop'; v.cruise=.6; v.busy=true; v.bullpen=true; dressFor(v); v.shootT=2; v.burst=0; SM.boat=v; SM.bhp=v.hp;
  const lamp=(c,x,y,z,sz)=>{ const b=new THREE.Mesh(new THREE.BoxGeometry(sz,sz,sz),new THREE.MeshBasicMaterial({color:c})); b.position.set(x,y,z); v.mesh.add(b); return b; };
  v.smLamps=[lamp('#ff3030',0,1.42,.62,.24),lamp('#ffffff',0,1.04,-3.4,.2),lamp('#ffffff',0,.64,2.9,.2)]; return v; }
function smCut1(){ const w=SM.npc.wren; P.x=-33.6; P.z=252.6; P.h=1.66; camA=P.h; animLimbs(dev,0,0); w.h=-1.48; w.g.rotation.y=w.h; const B=()=>SM.boat?[SM.boat.pos.x,1,SM.boat.pos.z]:[150,1,306];
  cutscene([
    {d:3.6,from:[-31.4,1.8,248.0],to:[-32.1,1.75,248.5],look:[-32.5,1.45,252.5],fov:44,who:'Wren',text:'Wren Okafor, CP6 News. The people paying you call themselves the Bullpen.'},
    {d:4.2,from:[70,34,246],to:[100,30,262],look:B,fov:30,noClip:true,who:'Wren',text:'That black boat is theirs. Their bookkeeper is aboard, with the only copy of the ledger.'},
    {d:3,from:[-29.1,1.68,250.7],to:[-29.3,1.66,250.9],look:[-33.6,1.5,252.6],fov:40,who:'Dev',text:'And you want me to take it. With what?'},
    {d:2.8,from:[-35.9,1.66,254.3],to:[-35.7,1.64,254.1],look:[-31.4,1.5,252.4],fov:38,who:'Wren',text:'The speedboats. The keys are in them. This is Toronto.'}
  ],()=>{ camA=P.h; if(SM.act===1){ SM.st='boat'; banner('Low Water','Grab a speedboat and stop the black boat. Ram it or shoot it.'); } });
}
function smBoatGun(dt){ const v=SM.boat; if(!v||v.wrecked||!v.driver||v.deadDriver||P.lock>0) return;
  const pp=playerPos(), d=hyp(v.pos.x-pp.x,v.pos.z-pp.z); if(d>46||d<2) return;
  v.shootT-=dt; if(v.shootT>0) return; if(v.burst>0){ v.burst--; v.shootT=rnd(.15,.24); } else { v.burst=2; v.shootT=rnd(1.3,2.1); }
  const hit=Math.random()<clamp(.36-d/120,.12,.3), ox=hit?rnd(-.3,.3):rnd(-2.6,2.6), oz=hit?rnd(-.3,.3):rnd(-2.6,2.6), sy=v.pos.y+1.7;
  flash(v.pos.x,sy,v.pos.z,.22,'#fff2a0',.05); const clear=foeShot(v.pos.x,sy,v.pos.z,v.pos.x,sy,v.pos.z,pp.x+ox,1.1,pp.z+oz); gunS('smg',v.pos.x,v.pos.z,.3*clamp(1-d/60,.1,1),.1,3600);
  if(hit&&clear){ if(P.car){ damage(P.car,3.5,0); if(P.car.s.boat) hurt(2.5); } else hurt(5); }
  if(!SM.tip){ SM.tip=1; toast('They\'re shooting from the boat. Keep moving, ram them, shoot back.','red'); } }
function smCut1b(){ const w=SM.npc.wren; P.x=SM_W1.x-1.7; P.z=SM_W1.z-.2; P.h=Math.PI/2; camA=P.h; animLimbs(dev,0,0); w.h=-Math.PI/2; w.g.rotation.y=w.h;
  cutscene([
    {d:3.6,from:[SM_W1.x-.8,1.7,SM_W1.z-4.4],to:[SM_W1.x-.8,1.65,SM_W1.z-3.8],look:[SM_W1.x-.8,1.5,SM_W1.z],fov:42,who:'Wren',text:'It\'s coded. Badly. Six seasons of Jaybirds games, every one tied to a LongShot account.'},
    {d:3,from:[SM_W1.x+2.4,1.65,SM_W1.z-2.2],to:[SM_W1.x+2,1.6,SM_W1.z-1.9],look:[SM_W1.x-1.7,1.6,SM_W1.z-.2],fov:38,who:'Dev',text:'LongShot. The betting app. The one on my phone.'},
    {d:4.4,from:[SM_W1.x-4.2,1.64,SM_W1.z-3.2],to:[SM_W1.x-3.8,1.62,SM_W1.z-2.9],look:[SM_W1.x,1.5,SM_W1.z],fov:38,who:'Wren',text:'Its founder doesn\'t bet on games. He buys them. That duffel was $400,000 for the closer to blow a save.'},
    {d:3.6,from:[SM_W1.x-.8,2.2,SM_W1.z-6],to:[SM_W1.x-.8,2.6,SM_W1.z-7.5],look:[SM_W1.x-.8,1.5,SM_W1.z],fov:44,who:'Wren',text:'The closer got cold feet and dumped it in the first rideshare he saw.'},
    {d:2.4,from:[SM_W1.x+2.4,1.65,SM_W1.z-2.2],to:[SM_W1.x+2.2,1.62,SM_W1.z-2],look:[SM_W1.x-1.7,1.6,SM_W1.z-.2],fov:36,who:'Dev',text:'Mine.'}
  ],()=>{ camA=P.h; if(SM.act===1) smDone(1); });
}

// ---- Seventh Inning: three lookouts from the Tower's observation deck, then Vale's SUV ----
// out in the open, where the deck can see them: the plaza by the stadium, its south end, and the parking lot to the north (not under the Gardiner)
const SM_LOOK=[[-252,172,1.2],[-250,224,-2.4],[-252,120,2.9]];
// a red marker over each lookout while you're up the Tower: from 160 m up, three people in black are three dots
const SMARK=(()=>{ const c=document.createElement('canvas'); c.width=c.height=64; const x=c.getContext('2d'); x.lineJoin='round'; x.lineWidth=6; x.strokeStyle='#2a0505'; x.fillStyle='#ff3434';
  x.beginPath(); x.moveTo(12,12); x.lineTo(52,12); x.lineTo(32,48); x.closePath(); x.stroke(); x.fill(); const t=new THREE.CanvasTexture(c);
  return new THREE.SpriteMaterial({map:t,depthTest:false,depthWrite:false,transparent:true,fog:false}); })();
const SM_SUV0={x:-252,z:160}, SM_GOAL={x:420,z:120};
function smLookouts(){ SM.look=[]; SM_LOOK.forEach(([x,z,h],k)=>{ let o=SM.npc['look'+k]; if(!o){ o=smNpc('look'); SM.npc['look'+k]=o; delete SM.npc.look; }
  smPut(o,x,0,z,h); o.x0=x; o.z0=z; o.pt=Math.random()*TAU; o.onHit=smLookHit; o.fireT=rnd(.8,1.4); SM.look.push(o); }); }
function smLookHit(){ if(!this.on||this.down) return; this.down=true; if(this.mark) this.mark.visible=false; this.ft=0; flash(this.x,1.3,this.z,.3,'#7a0f0f',.1); scare(this.x,this.z,25);
  const n=SM.look.filter(o=>!o.down).length; toast(n?`Lookout down. ${n} to go.`:'All three lookouts down.','green'); }
function smLookTick(dt){ const pp=playerPos(), high=(SM.st==='snipe'||SM.st==='up')&&lkHigh();
  for(const o of SM.look){ if(!o.on) continue;
    if(!o.mark){ o.mark=new THREE.Sprite(SMARK); o.mark.renderOrder=990; scene.add(o.mark); }
    // (the same size on screen near or far; a bit bigger without the scope)
    o.mark.visible=high&&!o.down; if(o.mark.visible){ const ms=camera.position.distanceTo(V3.set(o.x,o.y+2.4,o.z))*.012*Math.max(1,camera.fov/30); o.mark.scale.set(ms,ms,1); o.mark.position.set(o.x,o.y+2.5+ms*.5,o.z); }
    if(o.down){ o.ft=Math.min(1,o.ft+dt*3); o.g.rotation.set(-Math.PI/2*o.ft*o.ft,o.h,0); o.g.position.set(o.x,.12*o.ft+o.y,o.z); continue; }
    o.pt+=dt*.35; const s=Math.sin(o.pt); o.x=o.x0+Math.cos(o.h)*s*3; o.z=o.z0-Math.sin(o.h)*s*3; o.ph+=dt*4*Math.abs(Math.cos(o.pt));
    const fh=o.h+(Math.cos(o.pt)>0?Math.PI/2:-Math.PI/2); o.g.position.set(o.x,o.y,o.z); o.g.rotation.set(0,fh,0); animLimbs(o,o.ph,.5*Math.abs(Math.cos(o.pt)));
    // a lookout who sees you up close shoots back
    const d=hyp(o.x-pp.x,o.z-pp.z); if(!CUT.on&&P.lock<=0&&!lkHigh()&&d<36&&los(o.x,o.z,pp.x,pp.z)){ o.g.rotation.y=Math.atan2(pp.x-o.x,pp.z-o.z); o.AR.rotation.x=-1.5; o.fireT-=dt;
      if(o.fireT<=0){ o.fireT=rnd(.9,1.5); const hit=Math.random()<clamp(.34-d/90,.1,.3), ox=hit?0:rnd(-2.4,2.4), oz=hit?0:rnd(-2.4,2.4);
        const clear=foeShot(o.x,1.45,o.z,o.x,1.45,o.z,pp.x+ox,1.2,pp.z+oz); gunS('pistol',o.x,o.z,.3*clamp(1-d/60,.1,1),.12,3000); if(hit&&clear){ if(P.car) damage(P.car,4,0); else hurt(5); } } }
    else o.AR.rotation.x=0; } }
function smCut2(){ const w=SM.npc.wren; P.x=-200.4; P.z=174.4; P.h=-Math.PI*.35; camA=P.h; animLimbs(dev,0,0);
  cutscene([
    {d:3.8,from:[-198.6,1.75,178.6],to:[-198.9,1.72,178.3],look:[-201.5,1.45,175.4],fov:44,who:'Wren',text:'Vale is in the owner\'s box tonight. Roof open, Jaybirds up two.'},
    {d:4,from:[-198.4,1.7,175.0],to:[-198.7,1.68,175.1],look:[-202.6,1.5,176.4],fov:36,who:'Wren',text:'At the seventh-inning stretch his bagman pays off the umpire in the north lot. My camera is across the street.'},
    {d:4.2,from:[-215,72,100],to:[-232,62,108],look:[-262,6,200],look2:[-252,3,175],fov:46,noClip:true,who:'Wren',text:'Vale has three lookouts sweeping for cameras. If they find mine, there\'s no story. Maybe no me.'},
    {d:3,from:[-203.8,1.7,171.6],to:[-203.4,1.68,172],look:[-200.4,1.6,174.4],fov:38,who:'Dev',text:'And the rifle case is for...'},
    {d:3.4,from:[-203.8,1.7,171.6],to:[-203.6,1.68,171.8],look:[-202.6,1.6,176.4],fov:34,who:'Wren',text:'The observation deck. You can see the whole lot from up there. Don\'t miss.'}
  ],()=>{ camA=P.h; if(SM.act===2){ SM.st='up'; banner('Seventh Inning','Ride the Tower elevator up to the observation deck. Sniper rifle: '+tipScope()); } });
}
function smValeGo(){ const v=newVehicle('suv','#141518','crew',SM_SUV0.x,SM_SUV0.z,Math.PI/2); placeOnRoad(v,SM_SUV0.x,SM_SUV0.z,0,45);
  v.driver=true; v.ai='goto'; v.goal={x:SM_GOAL.x,z:SM_GOAL.z}; v.busy=true; v.vale=true; dressFor(v); SM.suv=v; SM.st='vale'; SM.t=0;
  say('Wren','He made my camera! Black SUV, heading east. Stop it! Tires, engine, driver: I don\'t care.',4.2);
  banner('Stop Vale','Black SUV leaving the stadium lot. Shoot out the tires or the engine before it gets away.','red'); }
function smValeStopped(v){ return v.wrecked||v.deadDriver||!v.driver||v.flats>=2||v.hp<=v.s.hp*.45; }
function smFinale(){ const v=SM.suv; v.ai='none'; v.vx*=.2; v.vz*=.2; const S={x:v.pos.x,z:v.pos.z}, h=v.h, fx=Math.sin(h), fz=Math.cos(h), lx=Math.cos(h), lz=-Math.sin(h);
  const c=newVehicle('sedan','#f4f4f4','cop',S.x-fx*11,S.z-fz*11,h); c.role='parked'; c.deployed=true; c.busy=true; c.ai='none'; c.driver=false; SM.cop=c;
  const val=smNpc('vale'); smPut(val,S.x+lx*2.6-fx*1,0,S.z+lz*2.6-fz*1,h-Math.PI/2); val.AL.rotation.x=val.AR.rotation.x=-2.9;
  const onEdge=P.zone==='deck'||P.zone==='edge', ex=P.x, ez=P.z, ey=pY();
  const shots=[
    {d:3.2,from:[S.x-fx*20+lx*8,6,S.z-fz*20+lz*8],to:[S.x-fx*16+lx*7,4.5,S.z-fz*16+lz*7],look:[S.x,1.2,S.z],fov:46,who:'Wren',text:'Smile, Mr. Vale. You\'re live on CP6.'},
    {d:3,from:[S.x-fx*4.6+lx*.9,1.7,S.z-fz*4.6+lz*.9],to:[S.x-fx*4.1+lx*1.1,1.68,S.z-fz*4.1+lz*1.1],look:()=>[val.x,1.6,val.z],fov:44,who:'Vale',text:'Do you know who I am? I own LongShot!'},
    {d:4.4,from:[S.x-fx*8+lx*1.6,2.8,S.z-fz*8+lz*1.6],to:[S.x-fx*7.2+lx*1.5,2.5,S.z-fz*7.2+lz*1.5],look:()=>[val.x,1.4,val.z],fov:44,who:'Wren',text:'Thurston Vale. You bought tonight\'s game, and the payoff rode around the 6ix in the back of a rideshare.',start(){ if(typeof spHorn==='function'&&SP_HORNS[0]) spHorn(SP_HORNS[0],'The horn is going at the SkyLid Centre. It is not a home run.'); }}];
  if(onEdge){ const a=Math.atan2(ex-LK_TX,ez-LK_TZ); shots.push({d:3.6,from:[LK_TX+Math.sin(a+.25)*22,ey+3,LK_TZ+Math.cos(a+.25)*22],to:[LK_TX+Math.sin(a+.18)*20,ey+2.6,LK_TZ+Math.cos(a+.18)*20],look:[ex,ey+1.4,ez],fov:46,noClip:true,who:'Dev',text:'Twelve hours of rideshare. Three stars. I think tonight is a five.'}); }
  else shots.push({d:3.2,from:[S.x+lx*10,3,S.z+lz*10],to:[S.x+lx*9,2.6,S.z+lz*9],look:[S.x,1.2,S.z],fov:44,who:'Dev',text:'Twelve hours of rideshare. Three stars. I think tonight is a five.'});
  cutscene(shots,()=>{ camA=P.car?P.car.h:P.h; if(SM.act===2) smDone(2); smLater(40,()=>{ if(SM.act<0) smClean(); }); });
}

// ---- the module ----
MODS.unshift({ // first in line: the story's own buttons and hints win where they apply, and it says nothing anywhere else
  skipIntro(){ if(!STORY.bs) return false; M.phase=4; BAG.where='locker'; camA=P.h;
    setTimeout(()=>banner('Welcome back to the 6ix',STORY.done>=3?stWelcome():`Story so far: Back Seat${STORY.done?' + '+STORY.done+' more':''}. The next job is marked on your map.`,'gold'),600); return true; },
  jobs(){ const ok=M.phase===4&&STORY.bs; const L=SJ.map((J,k)=>({id:J.id,name:J.name,desc:J.desc,reward:J.reward,
      state:SM.act===k?'active':k<STORY.done?'done':ok&&k===STORY.done?'available':'locked'}));
    if(SM.act>=0) L.push({id:'story_quit',name:'Walk away from '+SJ[SM.act].name,desc:'Quit the job you are on. You can start it again from here.',state:'available',reward:null});
    if(STORY.bs&&M.phase<4) L.unshift({id:'bs_quit',name:'Walk away from Back Seat',desc:'Stop the replay and go back to free roam. Your story progress stays.',state:'available',reward:null});
    L.push({id:'story_reset',name:'New game',desc:'Start the whole game over from the opening scene. Your save slots stay, so you can load one any time.',state:'available',reward:null});
    return L; },
  phoneAction(name,arg){ if(name!=='start_job') return false; const k=SJ.findIndex(J=>J.id===arg);
    if(arg==='story_reset'){ newGame(); return true; }
    if(arg==='story_quit'){ if(SM.act>=0){ const n=SJ[SM.act].name; smAbort(); SM.armed=-1; WPT.p=null; toast(n+': you walked away. Start it again from Jobs.',''); } return true; }
    if(arg==='bs_quit'){ bsQuit(); return true; }
    if(k<0) return false;
    if(M.phase!==4){ toast('Finish Back Seat first.',''); return true; }
    if(SM.act>=0){ toast(SJ[SM.act].name+' is already under way.',''); return true; }
    if(k>STORY.done){ toast('Not yet.',''); return true; }
    SM.armed=k; const s=SJ[k].start; setWaypoint(s.x,s.z,true); toast(`${SJ[k].name}: walk into the gold marker to start. Waypoint set.`,'gold'); return true; },
  call(id){ const d=STORY.done, a=SM.act;
    if(id==='unk'&&M.phase===4){ if(d>=1) return {lines:[D_('Recording','The number you have dialed is not in service. Please hang up.')]};
      return {lines:[D_('Unknown','Locker 66. St George. Red cap.'),D_('Dev','What\'s in the envelope?'),D_('Unknown','Paper. Don\'t open it.')]}; }
    if(id==='wren'){ if(d<1) return {lines:[D_('Voicemail','This is Wren Okafor, CP6 News. Leave a tip.')]};
      if(a===1) return {lines:[D_('Wren','Why are you calling me? Stop that boat!')]};
      if(a===2) return {lines:[D_('Wren','I\'m watching the lot. Focus.')]};
      if(d===1) return {lines:[D_('Wren','Harbourfront quay, by the speedboats. Don\'t be late.')]};
      if(d===2) return {lines:[D_('Wren','Tower lobby. Bring nothing. I have what you need.')]};
      return {lines:[D_('Wren','Dev! The story has a million views. Vale\'s lawyers have a million lawyers.'),D_('Dev','You\'re welcome.'),D_('Wren','I said thank you on air. Watch it.')]}; }
    return null; },
  textReply(id){ if(id==='wren') return pick(STORY.done>=3?['Story\'s live. Thank you, Dev.','CP6 owes you a coffee. A large one.','Vale says hi. From a cell.']:['Not on this phone.','Meet me. Don\'t text.','Delete this thread.']);
    if(id==='unk'&&M.phase===4&&STORY.done>=1) return 'Message failed: this number is not in service.'; return null; },
  quickTexts(id){ return id==='wren'?['On my way','Who are you really?','I want my cut']:null; },
  mission(){ const k=SM.act; if(k<0||SM.st==='failing') return null; // the pause screen's Restart mission / Quit mission
    return {name:SJ[k].name,restart(){ if(SM.act<0) return; const k=SM.act; smClean(); smToStart(k); P.hp=100; smStart(k,true); },quit(){ const n=SJ[k].name; smAbort(); SM.armed=-1; WPT.p=null; toast(n+': you walked away. Start it again from the marker, or from Jobs on your phone.',''); }}; },
  use(){ if(SM.act===0&&SM.st==='platform'&&smCapNear()){ smHandoff(); return true; } return false; },
  hint(){ const pp=playerPos();
    if(SM.act===0&&SM.st==='platform'&&smCapNear()) return `${btnK('use')} hand over the envelope`;
    const k=smMarkerK(); if(k>=0&&P.car){ const s=SJ[k].start; if(hyp(pp.x-s.x,pp.z-s.z)<9) return `Get out to start <b>${SJ[k].name}</b>`; }
    return null; },
  story(){ // mission(): the objective line and the GPS target while Back Seat is done
    if(M.phase!==4) return false; const pp=playerPos(), k=SM.act;
    if(k<0){ const mk=smMarkerK();
      if(SM.ko) setObj('Job failed. Back to the start.');
      else if(mk>=0) setObj(`New job: ${SJ[mk].name}. Walk into the gold marker (map: ${KEYL[inputMode].map}), or start it from Jobs on your phone.`);
      else if(STORY.done>=3) setObj(`Story complete. Free roam: rob stores, ride the TTC, explore. Replay any job from Jobs on your phone (${KEYL[inputMode].phone})`);
      else return false;
      return true; }
    const dt=clamp(time-(SM.lt??time),0,.1); SM.lt=time;
    if(k===0){ const S=SGEO();
      if(SM.st==='toStation'){
        if(smAtSG()){ SM.st='platform'; const c=smNpc('cap'); smPut(c,CAPX,HALL.yP,CAPZ,0); c.run=false; }
        else if(TTC.ride&&TTC.ride.kind==='sub'){ const R=TTC.ride; setObj(R.L.st[R.ni]===S&&!R.at?`Next stop St George: press ${KEYL[inputMode].use} to get off`:R.L.st.includes(S)?'Ride to St George':'Wrong line. Get off and change to St George'); }
        else if(P.zone==='subway') setObj(TTC.plat&&TTC.plat.s.lines.some(L=>L.st.includes(S))?'Take a train to St George':'Take the subway to St George');
        else setObj('Take the envelope to St George station (the subway works: Union is right by the lockers)',{x:S.ent.x,z:S.ent.z}); }
      if(SM.st==='platform'){ if(!smAtSG()){ SM.st='toStation'; smHide(SM.npc.cap); return true; }
        setObj(SUBW&&(SUBW.fr===0||SUBW.u<38.6)?'Go down to the platform. Look for a red cap.':'Hand the envelope to the man in the red cap'); }
      else if(SM.st==='talk') setObj('Wait for him to read it');
      else if(SM.st==='sting'||SM.st==='escape'){ SM.st='escape';
        if(TTC.ride) setObj('Ride a few stops, then get off and walk up to the street');
        else if(P.zone==='subway') setObj(WA.stars?'Get on a train, or get out of the station':'Walk up to the street');
        else { SM.st=WA.stars?'lose':'won'; } }
      if(SM.st==='lose'){ if(!WA.stars) SM.st='won'; else setObj('Lose the heat'); }
      if(SM.st==='won'){ smDone(0); } }
    else if(k===1){ const v=SM.boat;
      if(SM.st==='boat'){ if(P.car&&P.car.s.boat&&P.car!==v){ SM.st='chase'; v.cruise=.66; }
        else { let best=null,bd=1e9; for(const b of LK_CUST) if(b.s.boat&&b.role==='parked'&&!b.wrecked){ const d=hyp(b.pos.x-pp.x,b.pos.z-pp.z); if(d<bd){ bd=d; best=b; } }
          setObj('Get in a speedboat at the quay',best?{x:best.pos.x,z:best.pos.z}:{x:-36,z:262}); } }
      if(SM.st==='chase'){ if(!v||v.removed){ smFail('The Bullpen boat is gone.'); return true; }
        if(!v.wrecked){ const lost=SM.bhp-v.hp; if(lost>.5) damage(v,lost*.6,0); SM.bhp=v.hp; }
        const d=hyp(v.pos.x-pp.x,v.pos.z-pp.z); if(d<110&&v.cruise<.75){ v.cruise=.78; toast('They\'ve seen you. The black boat is running.','red'); }
        if(d>520){ SM.timer+=dt; if(SM.timer>20){ smFail('The Bullpen boat got away.'); return true; } } else SM.timer=0;
        if(v.wrecked||v.deadDriver||!v.driver){ SM.st='grab'; SM.t=0; SM.case={x:v.pos.x+rnd(-2,2),z:v.pos.z+rnd(-2,2),t:60}; SCASE.visible=true; v.driver=false; v.ai='none';
          toast('The boat is dead in the water. The ledger case went over the side!','gold'); }
        else if(!P.car||!P.car.s.boat){ let best=null,bd=1e9; for(const b of LK_CUST) if(b!==v&&b.s.boat&&!b.wrecked&&!b.driver&&!b.sunk){ const d=hyp(b.pos.x-pp.x,b.pos.z-pp.z); if(d<bd){ bd=d; best=b; } }
          setObj(P.wet?'Swim to a boat and get back after them':'Get back in a boat',best?{x:best.pos.x,z:best.pos.z}:v.pos); }
        else setObj(`Stop the black boat: ram it or shoot it${v.hp<v.s.hp?` · hull ${Math.max(0,Math.round(v.hp/v.s.hp*100))}%`:''}`,v.pos); }
      if(SM.st==='grab'){ const c=SM.case; c.t-=dt; if(c.t<=0){ smFail('The ledger sank.'); return true; }
        setObj(`Grab the floating ledger case before it sinks · ${Math.ceil(c.t)} s`,c);
        if(hyp(c.x-pp.x,c.z-pp.z)<(P.car?3.6:2.2)){ SM.ledger=true; SCASE.visible=false; SM.st='deliver'; chime(); smPut(SM.npc.wren,SM_W1.x,0,SM_W1.z,-Math.PI/2);
          addStars(1,'Shots on the water',1,2); banner('Got the ledger','Somebody called in the gunfire. Lose the cops, then bring it to Wren at Sugar Beach.','gold'); } }
      if(SM.st==='deliver'){ if(WA.stars) setObj('Lose the cops. Then bring the ledger to Wren');
        else { setObj(P.mode==='foot'?'Bring the ledger to Wren at Sugar Beach':'Bring the ledger to Wren at Sugar Beach (on foot)',SM_W1);
          if(P.mode==='foot'&&!P.wet&&!P.zone&&hyp(P.x-SM_W1.x,P.z-SM_W1.z)<2.6){ SM.st='outro'; smCut1b(); } } } }
    else { const v=SM.suv;
      if(SM.st==='up'){ if(SM.look.every(o=>o.down)) smValeGo();
        else if(P.zone==='deck'||P.zone==='edge'){ SM.st='snipe'; SM.timer=150; if(P.zone==='deck'&&P.weapon!=='sniper'){ P.ammo.sniper=Math.max(P.ammo.sniper,12); setWeapon('sniper'); hudT=0; }
          toast('Scope in on the stadium, west of the Tower. Three lookouts in black, marked in red.','gold'); }
        else setObj(P.zone==='lift'?'Going up...':'Ride the Tower elevator to the observation deck',LK_LOB); }
      if(SM.st==='snipe'){ SM.timer-=dt; const n=SM.look.filter(o=>!o.down).length;
        if(!n) smValeGo(); else if(SM.timer<=0){ smFail('A lookout found Wren\'s camera.'); return true; }
        else { const tl=`${Math.floor(SM.timer/60)}:${String(Math.floor(SM.timer%60)).padStart(2,'0')}`;
          if(P.zone==='edge') setObj(`No shooting while clipped to the LedgeWalk: unclip (${KEYL[inputMode].use}) and scope in from the deck · ${tl}`);
          else if(!lkHigh()) setObj(`Get back up the Tower: ${n} lookout${n>1?'s':''} left · ${tl}`,LK_LOB);
          else setObj(`Take out Vale's lookouts in the stadium lot, west of the Tower: ${n} left · ${tl}`); } }
      if(SM.st==='vale'){ const v=SM.suv; if(!v||v.removed){ smFail('Vale got away.'); return true; }
        if(smValeStopped(v)){ SM.st='caught'; smFinale(); return true; }
        if(hyp(v.pos.x-LK_TX,v.pos.z-LK_TZ)>470||hyp(v.pos.x-SM_GOAL.x,v.pos.z-SM_GOAL.z)<30){ smFail('Vale got away.'); return true; }
        setObj('Stop Vale\'s black SUV: shoot the tires, the engine or the driver',v.pos); } }
    return true; },
  update(dt){
    for(let i=SM.q.length-1;i>=0;i--){ const e=SM.q[i]; if(time>=e.t&&!CUT.on&&state==='play'){ SM.q.splice(i,1); try{ e.f(); }catch(err){} } }
    if(M.phase===4&&!STORY.bs&&!ONL.on){ STORY.bs=1; storySave(); } // (online sets phase 4 too, but that isn't the story)
    if(SM.act>=0&&(M.phase!==4||ONL.on)) smAbort(); // Back Seat started over
    if(SM.ko){ const K=SM.ko; if(!K.placed){ smToStart(K.k); K.placed=true; } else if(P.lock<=0){ SM.ko=null; smStart(K.k,true); banner('Job failed',(K.kind==='cuffed'?'Busted.':'Knocked out.')+` Back to the start of ${SJ[K.k].name}. Try again.`,'red'); } }
    // the next job gets offered once you're free
    if(!ONL.on&&M.phase===4&&STORY.bs&&!storyBusy()&&STORY.done<3&&SM.offered<STORY.done&&smAlive()&&WA.stars===0){ SM.offT+=dt;
      if(SM.offT>(STORY.done===0?14:9)){ SM.offT=0; const k=STORY.done; SM.offered=k;
        if(k===0) smTxt('unk','You did good, driver. One more delivery. Locker 66, at the ferry docks. $5,000.');
        else if(k===1){ if(hasPhone()&&HSPhone.ring) try{ HSPhone.ring('wren',[D_('Wren','Dev? Wren Okafor, CP6 News. Don\'t hang up.'),D_('Wren','The people paying you just tried to hand you to the transit cops.'),D_('Dev','How do you know that?'),D_('Wren','Because I\'ve been following their money for a year. Harbourfront quay, by the speedboats.')]); }catch(e){}
          smTxt('wren','Harbourfront quay, by the speedboats. Come alone. - Wren, CP6 News'); }
        else smTxt('wren','Tower lobby, at the base of the Tower. Tonight. Bring nothing, I have what you need.');
        toast(`New job: ${SJ[k].name}. It's marked on your map.`,'gold'); } }
    // the start marker
    const mk=smMarkerK(); SMK.g.visible=mk>=0;
    if(mk>=0){ const s=SJ[mk].start; SMK.g.position.set(s.x,0,s.z); SMK.ring.rotation.y+=dt*.8; SMK.col.material.opacity=.12+.06*Math.sin(time*3);
      if(smAlive()&&P.mode==='foot'&&!P.zone&&!P.wet&&!P.fly&&hyp(P.x-s.x,P.z-s.z)<1.6){ if(WA.stars){ if(time-(SM.wt||0)>3){ SM.wt=time; toast('Lose the heat first.','red'); } } else smStart(mk,false); } }
    if(SM.act<0) return;
    // Southbound: the man in the red cap, the sting
    const c=SM.npc.cap; if(c&&c.on){ c.g.visible=P.zone==='subway'&&HALLG.visible&&smAtSG()||(SM.st==='sting'&&HALLG.visible);
      if(c.run){ c.x-=dt*6.5; c.ph+=dt*11; c.h=-Math.PI/2; c.g.rotation.set(0,c.h,0); c.g.position.set(c.x,HALL.yP,c.z); animLimbs(c,c.ph,1); if(c.x<-56) smHide(c); }
      else { c.ph+=dt; c.g.position.set(c.x,HALL.yP,c.z); if(SM.st!=='talk') c.H.rotation.y=Math.sin(c.ph*.7)*.5; } }
    if(SM.act===0&&SM.st==='talk'&&!CUT.on){ SM.t+=dt; const t=SM.t;
      if(t>.3&&SM.tip<1){ SM.tip=1; say('Red cap','Tell your people the eighth is still for sale. Same price as the bag.',3.6); }
      if(t>4.2&&SM.tip<2){ SM.tip=2; say('Dev','What bag?',1.5); }
      if(t>6&&SM.tip<3){ SM.tip=3; say('Red cap','Four hundred grand in the back of a rideshare? The whole Bullpen knows about you, driver.',4.2); }
      if(t>13&&SM.tip<4&&SM.timer>17){ SM.tip=4; say('Red cap',"Train's late. Train's always late.",2.8); }
      if(t>20&&SM.tip<5&&SM.timer>24){ SM.tip=5; say('Dev',"So who's the closer?",2); }
      if(t>23&&SM.tip<6&&SM.timer>27){ SM.tip=6; say('Red cap',"You don't want to know. Stand there. Look normal.",3.2); }
      if(t>32&&SM.tip<7&&SM.timer>36){ SM.tip=7; say('Red cap','That guy by the stairs has been here as long as we have.',3.4); }
      if(t>=SM.timer||(c&&hyp(P.x-c.x,P.z-c.z)>9)||P.zone!=='subway') smSting0(); }
    // Low Water: the gunman on the black boat, the floating case
    if(SM.act===1){ if(SM.boat&&SM.boat.smLamps) SM.boat.smLamps[0].visible=!SM.boat.wrecked&&Math.sin(time*7)>0; if(SM.st==='chase'&&!CUT.on) smBoatGun(dt);
      const w=SM.npc.wren; if(w&&w.on){ w.ph+=dt; w.H.rotation.y=Math.sin(w.ph*.6)*.4; }
      if(SM.case&&SCASE.visible){ SCASE.position.set(SM.case.x,WATER_Y+.05+Math.sin(time*2)*.05,SM.case.z); SCASE.rotation.y+=dt*.5; }
      if(SM.boat&&SM.boat.sunk&&SM.st!=='chase'){ const v=SM.boat; removeVehicle(v); const i=LK_CUST.indexOf(v); if(i>=0) LK_CUST.splice(i,1); SM.boat=null; } }
    // Seventh Inning
    if(SM.act===2){ smLookTick(dt); const w=SM.npc.wren; if(w&&w.on){ w.ph+=dt; w.H.rotation.y=Math.sin(w.ph*.6)*.4; if(SM.st!=='intro'&&hyp(P.x-w.x,P.z-w.z)>60) smHide(w); } }
    const v=SM.npc.vale; if(v&&v.on&&SM.suv){ v.g.position.set(v.x,0,v.z); }
  },
  ray(R,best){ if(SM.act!==2) return null; let out=null;
    for(const o of SM.look){ if(!o.on||o.down) continue; const fx=o.x-R.ox, fz=o.z-R.oz, b=fx*R.hx+fz*R.hz; if(b<0) continue;
      const disc=b*b-(fx*fx+fz*fz-.3), cp=Math.max(R.cp,1e-3); if(disc<0) continue; const q=Math.sqrt(disc), t0=Math.max(0,b-q)/cp, t1=(b+q)/cp;
      const y0=R.oy+R.dy*t0, y1=R.oy+R.dy*t1, top=o.y+1.95; if(Math.max(y0,y1)<o.y||Math.min(y0,y1)>top) continue;
      let t=t0; if(y0>top&&R.dy<0) t=(top-R.oy)/R.dy; else if(y0<o.y&&R.dy>0) t=(o.y-R.oy)/R.dy;
      if(t<best&&(!out||t<out.t)) out={t,kind:'target',hit:o}; }
    return out; },
  blast(x,y,z,R){ if(SM.act===2) for(const o of SM.look) if(o.on&&!o.down&&hyp(o.x-x,o.z-z)<R) smLookHit.call(o); },
  reset(){ if(SM.act>=0&&SM.st!=='failing'){ const k=SM.act; smClean(); SM.act=-1; SM.st=''; SM.ko={k,kind:P.koKind,placed:false}; } },
  minimap(ctx,k){ const mk=smMarkerK(); if(mk>=0){ const s=SJ[mk].start, rot=-(camA-Math.PI); mapIcon(ctx,s.x,s.z,'#ffc23d',SJ[mk].who==='wren'?'W':'?',7,rot,k); }
    const dot=(x,z,c)=>{ ctx.beginPath(); ctx.arc(x,z,3.6/k,0,TAU); ctx.fillStyle=c; ctx.fill(); ctx.lineWidth=1.3/k; ctx.strokeStyle='#fff'; ctx.stroke(); };
    if(SM.act===1&&SM.boat&&SM.st==='chase') dot(SM.boat.pos.x,SM.boat.pos.z,'#ff3b3b');
    if(SM.act===2){ for(const o of SM.look) if(o.on&&!o.down) dot(o.x,o.z,'#ff3b3b'); if(SM.suv&&SM.st==='vale') dot(SM.suv.pos.x,SM.suv.pos.z,'#ff3b3b'); } },
  bigmap(c,k){ const mk=smMarkerK(); if(mk>=0){ const s=SJ[mk].start; mapIcon(c,s.x,s.z,'#ffc23d',SJ[mk].who==='wren'?'W':'?',k>1.6?10:8,0,k); } }
});

// ================= air police: a police helicopter joins the chase, so flying off no longer loses the cops =================
// It only comes when you're up in the air yourself with stars on you, and it goes home a few seconds after you land. On the ground and
// on the water there are no helicopters, however many stars you have. While it can see you, your stars don't drop. At 2+ stars its
// gunner shoots. Shoot it down (about 26 rifle rounds, or one rocket) and another comes after a while.
const AIRU={u:null,cd:0}, AIRTAG=lkDecal('POLICE',220,55,null,'#f4f1ea'), AIRDOWN=new THREE.Vector3(0,-1,0), AIRV=new THREE.Vector3();
const AIRBEAM=new THREE.CylinderGeometry(.35,7,1,18,1,true).translate(0,-.5,0), AIRBEAMM=new THREE.MeshBasicMaterial({color:'#fff3cf',transparent:true,opacity:.1,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide});
const airFlying=()=>!!(P.mode==='car'&&P.car&&P.car.s.air&&P.car.pos.y>(isLand(P.car.pos.x,P.car.pos.z)?rampH(P.car.pos.x,P.car.pos.z):WATER_Y)+4); // really up there, not sitting on the pad
const airPY=()=>P.mode==='car'&&P.car?(P.car.pos.y||0):pY();
function airSees(){ const U=AIRU.u; return !!(U&&U.sees); }
function airHidden(){ return P.zone==='subway'||!!TRANSIT.riding()||!!P.hideDev||(ONL.on&&!!ONL.inside); }
function airSpawn(){ const pp=playerPos(), a=Math.random()*TAU, m=SPEC.heli.make('#1b2f6e');
  m.g.traverse(o=>{ if(o.isMesh&&o.geometry===LK_HG.tag) o.material=AIRTAG; });
  m.rotor.visible=false; m.disc.visible=true; m.tdisc.visible=true; m.g.rotation.order='YXZ'; scene.add(m.g);
  const beam=new THREE.Mesh(AIRBEAM,AIRBEAMM); beam.visible=false; beam.frustumCulled=false; scene.add(beam);
  AIRU.u={m,beam,x:pp.x+Math.cos(a)*300,z:pp.z+Math.sin(a)*300,y:Math.max(60,airPY()+30),h:a+Math.PI,vx:0,vz:0,vy:0,hp:260,shootT:2.5,dead:false,sees:false,lost:0,flyT:0,orb:Math.random()*TAU,lx:pp.x,lz:pp.z};
  toast('Police helicopter on its way','red'); }
function airRemove(){ const U=AIRU.u; if(!U) return; scene.remove(U.m.g); scene.remove(U.beam); AIRU.u=null; }
function airHurt(n){ const U=AIRU.u; if(!U||U.dead) return; U.hp-=n;
  if(U.hp<=0){ U.dead=true; U.vy=1.5; U.beam.visible=false; AIRU.cd=75; flash(U.x,U.y+1.5,U.z,2.4,'#ffd27a',.14); addStars(2,'Cop killed'); toast('Police helicopter down. Another one will come.','gold'); } }
const AIRHIT={info:true,onHit(r){ flash(r.x,r.y,r.z,.2,'#ffcf6a',.06); airHurt(WEAPONS[P.weapon].veh||8); }};
function airPose(U){ const g=U.m.g, sn=Math.sin(U.h), cs=Math.cos(U.h), fs=U.vx*sn+U.vz*cs, ss=U.vx*cs-U.vz*sn;
  g.position.set(U.x,U.y,U.z); g.rotation.set(clamp(fs/90,-.2,.3),U.h,clamp(ss/90,-.3,.3)); }
function airTick(dt){
  let U=AIRU.u; const fly=airFlying(), ghost=DEV.on&&DEV.ghost;
  if(!U){ AIRU.cd-=dt; if(WA.stars>0&&fly&&!ghost&&P.lock<=0&&AIRU.cd<=0&&(WA.seen||WA.alert>0)) airSpawn(); return; }
  const m=U.m, pp=playerPos(), py=airPY(); m.rotor.rotation.y+=dt*40; m.tail.rotation.x+=dt*60;
  if(U.dead){ U.vy-=9.8*dt; U.x+=U.vx*dt; U.z+=U.vz*dt; U.y+=U.vy*dt; U.h+=dt*4.5; U.vx*=1-dt*.3; U.vz*=1-dt*.3;
    if(Math.random()<dt*14) puff(U.x+rnd(-1,1),U.y+1.6,U.z+rnd(-1,1));
    const gy=isLand(U.x,U.z)?rampH(U.x,U.z):WATER_Y; if(U.y<=gy+.4){ blast(U.x,gy+1,U.z,9,true); airRemove(); return; }
    airPose(U); return; }
  if(fly) U.flyT=0; else U.flyT+=dt;
  const leave=WA.stars===0||U.flyT>4||ghost||P.lock>0, d=hyp(U.x-pp.x,U.z-pp.z);
  U.sees=!leave&&!airHidden()&&d<240&&(d<14||segHit(U.x,U.z,pp.x,pp.z,U.y,py+1.2)>1);
  if(U.sees){ U.lx=pp.x; U.lz=pp.z; U.lost=0; } else U.lost+=dt;
  let tx, tz, ty;
  if(leave){ tx=U.x+Math.sin(U.h)*400; tz=U.z+Math.cos(U.h)*400; ty=U.y+20; if(d>420){ airRemove(); return; } }
  else { U.orb+=dt*(fly?.6:.32); const near=U.sees||U.lost<1.5, cx=near?pp.x:U.lx, cz=near?pp.z:U.lz, r=fly?26:40; // lost you: it circles where it saw you last
    tx=cx+Math.cos(U.orb)*r; tz=cz+Math.sin(U.orb)*r; ty=Math.max(fly?py+8:py+30,fly?20:42); }
  const ps=P.mode==='car'&&P.car?hyp(P.car.vx,P.car.vz):0, maxS=leave?45:Math.max(42,ps*1.2+8)>75&&P.car&&P.car.s.air&&P.car.s.air!=='heli'?75:Math.max(42,ps*1.2+8); // it keeps up with a car, a boat or a helicopter; after a plane it tops out at 270 km/h, so you can fly away from it
  const dx=tx-U.x, dz=tz-U.z, dd=hyp(dx,dz), s=Math.min(maxS,dd*1.1), k=Math.min(1,dt*1.5);
  U.vx+=((dd>.1?dx/dd*s:0)-U.vx)*k; U.vz+=((dd>.1?dz/dd*s:0)-U.vz)*k; U.x+=U.vx*dt; U.z+=U.vz*dt; U.y+=(ty-U.y)*Math.min(1,dt*(fly?1.5:.7));
  const fh=leave?Math.atan2(U.vx,U.vz):Math.atan2((U.sees?pp.x:U.lx)-U.x,(U.sees?pp.z:U.lz)-U.z); U.h+=angDiff(U.h,fh)*Math.min(1,dt*2);
  airPose(U);
  // the spotlight, after dark
  const bx=(U.sees?pp.x:U.lx)-U.x, bz=(U.sees?pp.z:U.lz)-U.z, by=(U.sees?py:0)-(U.y-.3), bl=hyp(bx,by,bz);
  U.beam.visible=!leave&&NIGHT>.3&&bl>2; if(U.beam.visible){ U.beam.position.set(U.x,U.y-.3,U.z); U.beam.scale.set(1,bl,1); U.beam.quaternion.setFromUnitVectors(AIRDOWN,AIRV.set(bx/bl,by/bl,bz/bl)); }
  // the gunner
  if(!leave&&fly&&U.sees&&P.lock<=0&&WA.stars>=2&&hyp(d,U.y-py)<110){ U.shootT-=dt;
    if(U.shootT<=0){ U.shootT=fly?rnd(.5,1.1):rnd(1,1.9); const hit=Math.random()<(fly?.45:P.mode==='foot'?.3:.25), ox=hit?0:rnd(-3,3), oz=hit?0:rnd(-3,3);
      const clear=foeShot(U.x,U.y+.6,U.z,U.x,U.y+.6,U.z,pp.x+ox,py+1.1,pp.z+oz); gunS('cop',U.x,U.z,.3,.15,2800);
      if(hit&&clear&&!god()){ if(fly) damage(P.car,7,0); else if(P.mode==='car'&&P.car) hitPlayerCar(P.car,U.x,U.z,5); else if(!lkHigh()) hurt(6); } } }
}
mod({
  update(dt){ airTick(dt); },
  reset(){ airRemove(); },
  ray(R,best){ const U=AIRU.u; if(!U||U.dead) return null; const cx=U.x+Math.sin(U.h)*1.2, cz=U.z+Math.cos(U.h)*1.2, cy=U.y+1.5, r=2.6;
    const ox=cx-R.ox, oy=cy-R.oy, oz=cz-R.oz, b=ox*R.dx+oy*R.dy+oz*R.dz; if(b<0||b>best+r) return null; const c2=ox*ox+oy*oy+oz*oz-b*b; if(c2>r*r) return null;
    const t=b-Math.sqrt(r*r-c2); return t<best?{t,kind:'target',hit:AIRHIT}:null; },
  blast(x,y,z,R){ const U=AIRU.u; if(U&&!U.dead&&hyp(U.x-x,U.y-y,U.z-z)<R+3) airHurt(999); },
  minimap(c,S){ const U=AIRU.u; if(!U) return; const f=(time*6|0)%2; c.lineWidth=1.6/S; c.strokeStyle='#fff';
    c.beginPath(); c.moveTo(U.x-7/S,U.z); c.lineTo(U.x+7/S,U.z); c.moveTo(U.x,U.z-7/S); c.lineTo(U.x,U.z+7/S); c.stroke();
    c.beginPath(); c.arc(U.x,U.z,4.2/S,0,TAU); c.fillStyle=f?'#ff3b3b':'#3b6bff'; c.fill(); c.stroke(); },
  bigmap(c,k){ const U=AIRU.u; if(!U) return; c.beginPath(); c.arc(U.x,U.z,6/k,0,TAU); c.fillStyle=(time*4|0)%2?'#ff3b3b':'#3b6bff'; c.fill(); c.lineWidth=1.5/k; c.strokeStyle='#fff'; c.stroke(); }
});

/*@MODULES*/
