// Heat Six · The story engine: everything the missions in 22 to 25 are built from.
// ================= what a mission looks like =================
// mission({id, name, who, at:{x,z,h}, need:[ids], reward, desc, offer(), intro(done), steps:X=>[...], won(first), clean()})
//   who: whose job it is (a contact id): picks the letter and colour on the map      need: missions that must be done first
//   offer(): the call or text that tells you about it       intro(done): the opening cutscene, call done() when it's over
// step({o, tg, r, ...}): o: the objective line (or a function)   tg: where to go, {x,z} (or a function)
//   on(X,retry): set the step up      tick(X,dt) -> true when it's done      off(X)      use(X) -> true, hint(X): the use button
//   cp: a checkpoint. If you fail later you come back here, so on() has to put back everything the step needs
//   ride: a car type (or a function that returns one of your own) you're sitting in when you come back to this checkpoint
//   T + late: a countdown, and why you lost when it runs out       foot / car / clear: only counts on foot / in a car / with no stars
// Progress lives in STORY.ids (missions done) and STORY.f (choices and favours), and goes into your save with the rest.
const MI=[], MIX={};
STORY.ids={}; STORY.f={};
const ST={m:null,i:-1,S:null,steps:null,t:0,T:0,x:{},cars:[],cast:[],seats:[],gs:[],bw:[],undo:[],rel:[],people:{},bodies:{},
  cp:0,cpP:null,snap:{},kit:null,cash:0,ko:null,failing:false,crew:false,armed:null,offT:0,talk:[],talkT:0,talkC:{},bar:null,mk:null,mks:{},wt:0,pk:0};
const STWHO={unk:['?','#3a3d46'],mom:['M','#ff4f8b'],rico:['R','#1fbf5f'],wren:['W','#e0a800'],goose:['G','#1f6fd4'],mari:['V','#e2492f'],rook:['K','#7c4dff'],hop:['H','#14b8a6'],connie:['C','#7c1f3a']};
const STCH={2:'The Phone',3:'The Crew',4:'The Line'};
function mission_(m){ m.need=m.need||[]; MI.push(m); MIX[m.id]=m; return m; }
const stOn=()=>!ONL.on&&M.phase===4&&!!STORY.bs;
const stDone=id=>id==='seventh'?STORY.done>=3:!!STORY.ids[id];
const stAvail=m=>stOn()&&m.need.every(stDone);
const stHeist=m=>/^HEIST\./.test(m.desc||'');
// how many story missions are left before (and including) this one: everything it needs that isn't done yet
const stAway=m=>{ const seen=new Set(); let n=0; const go=id=>{ if(seen.has(id)||stDone(id)) return; seen.add(id); const q=MIX[id]; if(q){ n++; q.need.forEach(go); } else if(id==='seventh') n+=Math.max(1,3-STORY.done); }; go(m.id); return n; };
const stMain=()=>MI.filter(m=>!m.side);
const storyBusy=()=>SM.act>=0||!!SM.ko||!!ST.m||!!ST.ko;          // on a story job of any kind
const storyBusyName=()=>ST.m?ST.m.name:SM.act>=0?SJ[SM.act].name:'your job';
const storyCount=()=>({n:(STORY.bs?1:0)+STORY.done+stMain().filter(m=>STORY.ids[m.id]).length,of:4+stMain().length});
const stAllDone=()=>STORY.done>=3&&stMain().every(m=>STORY.ids[m.id]);
const crewOn=()=>M.phase===2||ST.crew;                             // are the black SUVs allowed to hunt you?

// ================= the cast =================
// s: shirt, p: trousers, k: skin, hair: [colour, style], and whatever else makes them who they are
const CAST={
  Wren:{s:'#d4a017',p:'#2b2f3a',k:'#5c3a21',hair:['#1a1412','bun'],v:{voice:'female',pitch:1.02,rate:1.06}},
  Mom:{s:'#7b2d43',p:'#3a3330',k:'#6b4423',hair:['#6f6a66','short'],apron:'#e9e4da',v:{voice:'female',pitch:.84,rate:.98}},
  Rico:{s:'#1f7a4d',p:'#1f7a4d',k:'#6b4423',hair:['#15110e','short'],chain:'#ffc23d',stripe:'#f4f4f4',v:{voice:'male',pitch:1.2,rate:1.14}},
  Goose:{s:'#1f3f8f',p:'#2b2b2b',k:'#f1c27d',hair:['#8a5a2b','long'],beard:'#8a5a2b',band:'#f4f4f4',big:1.13,v:{voice:'male',pitch:.66,rate:.94}},
  Mari:{s:'#2a5d8f',p:'#2a5d8f',k:'#c68642',hair:['#221512','bun'],wrap:'#c8102e',v:{voice:'female',pitch:1.12,rate:1.1}},
  Rook:{s:'#5b4b8a',p:'#4a4a4f',k:'#ffdbac',hair:['#efeae2','bun'],glasses:true,big:.94,v:{voice:'female',pitch:.72,rate:.9}},
  Bellamy:{s:'#1d2c4f',p:'#151923',k:'#e0ac69',cap:'#16213b',tash:'#6b5a48',v:{voice:'male',pitch:.8,rate:.96}},
  Gage:{s:'#24324f',p:'#24324f',k:'#ffdbac',hair:['#c9a96a','short'],tie:'#c8102e',v:{voice:'male',pitch:1.08,rate:1.1}},
  Connie:{s:'#efe6d6',p:'#2b2b2b',k:'#f1c27d',hair:['#f4f4f4','bob'],shades:true,scarf:'#7c1f3a',v:{voice:'female',pitch:.78,rate:.9}},
  Vale:{s:'#2a2d3a',p:'#1f2129',k:'#f1c27d',hair:['#3a3a3a','short'],shades:true,v:{voice:'male',pitch:.9,rate:1}},
  Kyle:{s:'#f2f2f2',p:'#31415f',k:'#e0ac69',hair:['#5a3a22','short'],tie:'#14b8a6',v:{voice:'male',pitch:1.25,rate:1.18}},
  Fan:{s:'#1f4e8c',p:'#d9d2c4',k:'#ffdbac',cap:'#1f4e8c',v:{voice:'male',pitch:1.1,rate:1.12}},
  Fan2:{s:'#f4f4f4',p:'#1f4e8c',k:'#8d5524',cap:'#c8102e',v:{voice:'female',pitch:1.18,rate:1.12}},
  Tiny:{s:'#101114',p:'#2b2b2b',k:'#e0ac69',hair:['#101010','short'],beard:'#101010',big:1.24,v:{voice:'male',pitch:.5,rate:.92}},
  Driver:{s:'#8a1c1c',p:'#1f2129',k:'#c68642',cap:'#8a1c1c',v:{voice:'male',pitch:.95,rate:1}},
  Nurse:{s:'#3aa6a0',p:'#3aa6a0',k:'#8d5524',hair:['#221512','bun'],v:{voice:'female',pitch:1.05,rate:1.1}},
  Rider:{s:'#8e3b8a',p:'#2b3440',k:'#f1c27d',hair:['#2b2017','short'],v:{voice:'any'}}
};
for(let i=0;i<8;i++) CAST['Goon'+i]={s:['#141414','#2b1d1d','#1d242b','#26211a'][i%4],p:'#1d1d1d',k:SKINS[i%SKINS.length],hair:[['#15110e','#5a3a22','#8a5a2b','#2b2b2b'][i%4],'short'],band:i%2?'#c8102e':null};
for(let i=0;i<4;i++) CAST['Hat'+i]={s:'#ff7a1a',p:'#31415f',k:SKINS[(i*2+1)%SKINS.length],cap:'#ffd43b',vest:true};
// everyone has their own voice (say() looks speakers up here by name)
const VOICES={Dev:{voice:'male',pitch:1,rate:1.04},'Unknown':{voice:'female',pitch:.55,rate:.86},'TTC':{voice:'female',pitch:1,rate:1},Dispatch:{voice:'male',pitch:.9,rate:1.1}};
for(const k in CAST) if(CAST[k].v) VOICES[k]=CAST[k].v;
VOICES['Red cap']={voice:'male',pitch:.85,rate:1};
const HAIRG={short:new THREE.SphereGeometry(.236,10,8,0,TAU,0,Math.PI*.46), long:new THREE.BoxGeometry(.4,.34,.16), bun:new THREE.SphereGeometry(.12,8,6), bob:new THREE.BoxGeometry(.46,.3,.3), beard:new THREE.BoxGeometry(.26,.16,.14)};
const FACEM=new THREE.MeshBasicMaterial({color:'#15110e'}), EYEG=new THREE.BoxGeometry(.05,.045,.04), MOUG=new THREE.BoxGeometry(.1,.022,.04);
function stHead(H,L,k){ // hair, hat and face on a head (k: 1 standing, smaller in a car seat)
  const add=(geo,col,x,y,z,sx,sy,sz)=>{ const m=new THREE.Mesh(geo,typeof col==='string'?lam(col):col); m.position.set(x*k,y*k,z*k); m.scale.set((sx||1)*k,(sy||1)*k,(sz||1)*k); H.add(m); return m; };
  for(const s of [-.075,.075]) add(EYEG,FACEM,s,.05,.195); add(MOUG,FACEM,0,-.065,.2);
  if(L.hair){ const [c,st]=L.hair; add(HAIRG.short,c,0,.025,-.02); if(st==='long') add(HAIRG.long,c,0,-.12,-.17); if(st==='bun') add(HAIRG.bun,c,0,.16,-.2); if(st==='bob') add(HAIRG.bob,c,0,-.04,-.1); }
  if(L.beard) add(HAIRG.beard,L.beard,0,-.13,.13); if(L.tash) add(MOUG,L.tash,0,-.03,.215,1.5,1.7,1);
  if(L.cap){ add(SELB,L.cap,0,.18,.02,.48,.14,.5); add(SELB,L.cap,0,.13,.33,.4,.04,.24); } if(L.wrap) add(SELB,L.wrap,0,.13,0,.47,.1,.47);
  if(L.shades) add(SELB,'#050505',0,.045,.2,.38,.08,.06); if(L.glasses){ add(SELB,'#2b2b2b',-.08,.045,.215,.12,.09,.02); add(SELB,'#2b2b2b',.08,.045,.215,.12,.09,.02); } }
const SELB=new THREE.BoxGeometry(1,1,1);
function stBody(key){ const L=CAST[key], p=makePerson(L.s,L.p,L.k,L), add=(col,x,y,z,w,h,d)=>{ const m=new THREE.Mesh(SELB,lam(col)); m.position.set(x,y,z); m.scale.set(w,h,d); p.g.add(m); return m; };
  stHead(p.H,L,1);
  if(L.apron) add(L.apron,0,1.1,.19,.46,.62,.03); if(L.chain) add(L.chain,0,1.5,.19,.26,.04,.03); if(L.tie) add(L.tie,0,1.32,.19,.08,.46,.03);
  if(L.stripe) for(const s of [-1,1]) add(L.stripe,s*.315,1.21,0,.02,.78,.1); if(L.band) add(L.band,0,1.12,0,.64,.1,.38); if(L.scarf) add(L.scarf,0,1.58,.04,.46,.13,.4);
  if(L.vest) for(const s of [-.16,.16]) add('#d8ff3a',s,1.21,.005,.08,.79,.375);
  scene.add(p.g); p.g.rotation.order='YXZ'; p.g.scale.setScalar(L.big||1); p.g.visible=false;
  return Object.assign(p,{key,nm:key,x:0,y:0,z:0,h:0,ph:Math.random()*9,on:false,down:false,ft:0,mode:'idle',tx:null,tz:null,sp:1.7,fireT:1,seat:null,gun:null}); }
// put somebody from the cast in the world. mode: idle (looks around, watches you when you're close), walk, ally (follows you, gets in your
// car and shoots back), brawl (follows and throws punches), hands (hands up), still
function stCast(key,x,z,h,o){ const n=ST.people[key]||(ST.people[key]=stBody(key)); if(n.seat) stUnseat(n);
  Object.assign(n,{mode:'idle',tx:null,tz:null,then:null,down:false,face:null,hitF:null,range:0,hp:0,onDown:null,onOut:null,out:null,ghost:false},o||{}); if(n.cone) n.cone.visible=false; smPut(n,x,(o&&o.y)||0,z,h||0); if(n.gun) n.gun.visible=false;
  n.AL.rotation.set(0,0,0); n.AR.rotation.set(0,0,0); n.H.rotation.set(0,0,0); const r=ST.rel.findIndex(q=>q.n===n); if(r>=0) ST.rel.splice(r,1);
  if(!ST.cast.includes(n)) ST.cast.push(n); return n; }
function stGone(n){ if(!n) return; if(n.cone) n.cone.visible=false; n.range=0; if(n.seat) stUnseat(n); smHide(n); const i=ST.cast.indexOf(n); if(i>=0) ST.cast.splice(i,1); }
const stN=key=>ST.cast.find(n=>n.key===key&&(n.on||n.seat))||null;
function stWalk(n,x,z,sp,then){ if(!n) return; n.mode='walk'; n.tx=x; n.tz=z; n.sp=sp||1.7; n.then=then||null; }
function stLook(a,b){ if(a&&b) a.h=Math.atan2(b.x-a.x,b.z-a.z); if(a&&a.g) a.g.rotation.y=a.h; }

// ---- seats: 0 front passenger, 1 behind the passenger, 2 behind the driver, 'bed' standing in a pickup's bed ----
function stSeatBody(key){ if(ST.bodies[key]) return ST.bodies[key]; const L=CAST[key], g=new THREE.Group(), T=new THREE.Mesh(DG.torso,lam(L.s)), A=new THREE.Mesh(DG.arms,lam(L.s)), H=new THREE.Mesh(DG.head,lam(L.k));
  H.position.y=.79; A.rotation.x=.75; A.position.y=-.02; g.add(T,A,H); stHead(H,L,.86); if(L.scarf){ const s=new THREE.Mesh(SELB,lam(L.scarf)); s.scale.set(.38,.11,.34); s.position.y=.6; g.add(s); }
  return ST.bodies[key]={g,T,A,H}; }
function stSeat(v,n,slot){ if(typeof n==='string') n=ST.people[n]||(ST.people[n]=stBody(n)); if(n.seat) stUnseat(n);
  const d=v.s.drv; n.seat={v,slot}; smHide(n); if(!ST.cast.includes(n)) ST.cast.push(n);
  if(slot==='bed'){ n.g.visible=true; return n; } const b=stSeatBody(n.key), bk=slot>0;
  v.mesh.add(b.g); b.g.visible=true; b.g.scale.setScalar(d.k*(CAST[n.key].big||1)); b.g.position.set(slot===2?d.x:-d.x,d.hips,d.z-(bk?.92:0)); b.g.rotation.set(0,0,0); return n; }
function stUnseat(n,drop){ const s=n.seat; if(!s) return; n.seat=null; const b=ST.bodies[n.key]; if(b&&b.g.parent) b.g.parent.remove(b.g);
  if(drop){ const v=s.v, sd=s.slot===2?1:-1, q=carToWorld(v,sd*(v.s.w/2+.9),s.slot>0?-.9:.1); CC.x=q.x; CC.z=q.z; CC.wet=false; resolve(CC,.4); smPut(n,CC.x,0,CC.z,v.h+sd*Math.PI/2); if(!v.removed) doorSnd('car_open',v); } }
const stSeatFree=v=>{ const used=ST.cast.filter(n=>n.seat&&n.seat.v===v).map(n=>n.seat.slot); return (v.s.cargo||v.s.bed||v.type==='sports'||v.type==='super'||v.type==='muscle'?[0]:[0,1,2]).find(k=>!used.includes(k)); };

// ---- how they move and fight ----
let stNav=(n,t)=>t; // how allies find their way to you (24-story-line.js teaches them the tunnels)
function stFoes(){ const L=ST.gs.filter(g=>g&&offUp(g)&&g.state!=='guard'); if(ST.crew) for(const o of officers) if(o.thug&&offUp(o)&&!L.includes(o)) L.push(o); return L; }
function stNear(list,x,z,r){ let b=null,bd=r; for(const o of list){ const d=hyp(o.x-x,o.z-z); if(d<bd&&los(x,z,o.x,o.z)){ bd=d; b=o; } } return b; }
function stGunHand(n,on){ if(on&&!n.gun){ n.gun=makeGun('smg'); n.gun.position.set(0,-.72,.02); n.AR.add(n.gun); } if(n.gun) n.gun.visible=on; }
function stNpcTick(n,dt){
  const pp=playerPos();
  if(n.seat){ const v=n.seat.v; // in a car: get out when you do (allies), or when the car is finished
    if(n.seat.slot==='bed'){ const q=carToWorld(v,0,-v.s.L/2+1.1); n.x=q.x; n.z=q.z; n.h=v.h; n.g.visible=true; n.g.position.set(q.x,v.pos.y+CLR+v.s.bh*.75,q.z); n.g.rotation.set(0,v.h+(n.turn||0),0); if(v.removed||v.exploded) n.seat=null; return; }
    if(v.removed||v.exploded){ stUnseat(n); if(n.mode==='ally'||n.mode==='brawl') smPut(n,v.pos.x+2,0,v.pos.z+2,v.h); return; }
    if((n.mode==='ally'||n.mode==='brawl')&&P.car!==v&&!CUT.on) stUnseat(n,true); else { n.x=v.pos.x; n.z=v.pos.z; } return; }
  if(!n.on) return;
  if(n.down){ n.ft=Math.min(1,n.ft+dt*3); n.g.rotation.set(-Math.PI/2*n.ft*n.ft,n.h,0); n.g.position.set(n.x,n.y+.12*n.ft,n.z); return; }
  let spd=0, face=n.h, aim=false; n.ph+=dt;
  if(CUT.on&&n.mode!=='walk'){ n.g.position.set(n.x,n.y,n.z); n.g.rotation.set(0,n.h,0); return; }
  if(n.mode==='walk'&&n.tx!=null){ const dx=n.tx-n.x, dz=n.tz-n.z, d=hyp(dx,dz); if(d<.25){ n.mode='idle'; n.tx=null; const f=n.then; n.then=null; if(f) f(n); } else { spd=Math.min(n.sp,d/dt); face=Math.atan2(dx,dz); n.x+=dx/d*spd*dt; n.z+=dz/d*spd*dt; } }
  else if(n.mode==='ally'||n.mode==='brawl'){ const v=P.mode==='car'?P.car:null, d=hyp(pp.x-n.x,pp.z-n.z);
    if(v&&!v.s.bike&&!v.s.custom&&!v.wrecked){ const k=stSeatFree(v); if(k!==undefined&&((d<8&&hyp(v.vx,v.vz)<5)||d>60)){ stSeat(v,n,k); doorSnd('car_close',v); return; } }
    const foe=n.mode==='ally'&&!n.noGun?stNear(stFoes(),n.x,n.z,32):null;
    if(foe){ face=Math.atan2(foe.x-n.x,foe.z-n.z); aim=true; n.fireT-=dt; const fd=hyp(foe.x-n.x,foe.z-n.z);
      if(fd>15){ spd=3; n.x+=Math.sin(face)*spd*dt; n.z+=Math.cos(face)*spd*dt; }
      if(n.fireT<=0){ n.fireT=rnd(.55,1.1); const hit=Math.random()<clamp(.75-fd/60,.25,.7), mx=n.x+Math.sin(face)*.9, mz=n.z+Math.cos(face)*.9;
        flash(mx,1.45,mz,.22,'#fff2a0',.05); tracer(mx,1.45,mz,foe.x+(hit?0:rnd(-1.4,1.4)),1.2,foe.z+(hit?0:rnd(-1.4,1.4))); gunS('smg',mx,mz,.3*clamp(1-d/60,.1,1),.1,3600); if(hit) hitOfficer(foe,30,Math.sin(face),Math.cos(face)); } }
    else if(n.mode==='brawl'&&ST.bw.some(b=>b.hp>0)) stAllySwing(n,dt);
    else if(d>48&&!P.zone){ const q=behind(pp.x,pp.z,camA,9,0); n.x=q[0]; n.z=q[2]; resolve(n,.4); } // left way behind: catches up round the corner
    else if(d>3.2){ const q=stNav(n,pp), dx=q.x-n.x, dz=q.z-n.z, l=hyp(dx,dz)||1; spd=d>7?6.8:3.6; face=Math.atan2(dx,dz); n.x+=dx/l*spd*dt; n.z+=dz/l*spd*dt; }
    else face=n.h; }
  else if(n.mode==='hands'){ n.AL.rotation.x=n.AR.rotation.x=-2.8; }
  if(n.mode!=='still'&&n.mode!=='hands'&&!n.ghost&&P.zone!=='tunnel2') resolve(n,.4);
  if(n.mode==='idle'||n.mode==='hands'){ if(n.face) face=Math.atan2(n.face.x-n.x,n.face.z-n.z); const a=angDiff(n.h,Math.atan2(pp.x-n.x,pp.z-n.z)), near=hyp(pp.x-n.x,pp.z-n.z)<9; n.H.rotation.y+=((near&&Math.abs(a)<1.3?a:Math.sin(n.ph*.6)*.4)-n.H.rotation.y)*Math.min(1,dt*4); }
  else n.H.rotation.y=0;
  n.h+=angDiff(n.h,face)*Math.min(1,dt*9); n.step=(n.step||0)+spd*dt*1.9;
  if(n.mode!=='hands'&&!(n.swT>0)) animLimbs(n,n.step,spd>0?Math.min(1,spd/6+.15):0);
  if(aim){ n.AR.rotation.x=-Math.PI/2; n.AL.rotation.x=-1.1; } if(n.mode==='ally') stGunHand(n,!n.noGun&&(aim||!!stFoes().length));
  if(n.swT>0){ n.swT-=dt; n.AR.rotation.x=n.swT>.2?.9:-1.9; }
  n.g.position.set(n.x,n.y,n.z); n.g.rotation.set(0,n.h,0); }

// ================= fist fights =================
// Brawlers come at you two at a time (the rest circle), wind up before they swing, and go down after a few good hits.
function stBrawler(key,x,z,hp,o){ const n=stCast(key,x,z,0,Object.assign({mode:'still'},o||{})); n.hp=n.hp0=hp||100; n.st='up'; n.cd=rnd(.6,1.6); n.wu=0; n.dmg=n.dmg||7; n.orb=Math.random()<.5?1:-1; n.vx=n.vz=n.vy=0; n.y=0; ST.bw.push(n); return n; }
function stHitB(b,dmg,fx,fz,kb){ if(b.hp<=0) return; b.hp-=dmg; b.st='fly'; b.vx=fx*kb; b.vz=fz*kb; b.vy=b.hp<=0?4.2:1.6; b.wu=0; b.cd=rnd(.5,1); flash(b.x,1.5,b.z,.22,'#fff2c0',.06);
  if(b.hp<=0){ b.down=false; toast(b.out||'One down','green'); if(b.onOut) b.onOut(b); } }
function stBwTick(dt){ if(!ST.bw.length) return; const up=ST.bw.filter(b=>b.hp>0&&b.on), pp={x:P.x,z:P.z}, foot=P.mode==='foot'&&P.lock<=0&&!CUT.on;
  up.sort((a,b)=>hyp(a.x-pp.x,a.z-pp.z)-hyp(b.x-pp.x,b.z-pp.z));
  ST.bw.forEach(b=>{ if(!b.on) return;
    if(b.st==='fly'){ b.vy-=18*dt; b.x+=b.vx*dt; b.z+=b.vz*dt; b.y=Math.max(0,b.y+b.vy*dt); resolve(b,.4); b.vx*=1-dt*2; b.vz*=1-dt*2; b.lean=Math.min(1,(b.lean||0)+dt*5);
      if(b.y<=0){ if(b.hp<=0){ b.st='out'; b.lean=1; } else { b.st='up'; b.lean=0; b.stun=.35; } }
      b.g.position.set(b.x,b.y+.1*b.lean,b.z); b.g.rotation.set((b.hp<=0?-Math.PI/2:-.35)*b.lean,b.h,0); return; }
    if(b.st==='out'){ b.g.position.set(b.x,.14,b.z); b.g.rotation.set(-Math.PI/2,b.h,0); return; }
    if(CUT.on) return; const i=up.indexOf(b), ally=ST.cast.find(n=>n.mode==='brawl'&&n.on&&!n.seat), tgt=ally&&i>1&&i%2?ally:pp, dx=tgt.x-b.x, dz=tgt.z-b.z, d=hyp(dx,dz)||1; let spd=0, mx=0, mz=0;
    if(b.stun>0){ b.stun-=dt; } else if(b.wu>0){ b.wu-=dt; if(b.wu<=0){ b.swT=.18; b.cd=rnd(.9,1.7); if(d<2.15&&tgt===pp&&foot&&!P.fly){ hurt(b.dmg); punchS(); shakeAmt=Math.max(shakeAmt,.35); } } }
    else { b.cd-=dt; const want=tgt===pp&&i>1?4.6:1.45; // two at a time
      if(d>want+.2){ mx=dx/d; mz=dz/d; spd=d>7?5.4:3.4; } else if(want>3){ mx=-dz/d*b.orb; mz=dx/d*b.orb; spd=1.4; if(Math.random()<dt*.3) b.orb*=-1; }
      else if(b.cd<=0){ b.wu=.42; } }
    b.x+=mx*spd*dt; b.z+=mz*spd*dt; for(const o of up) if(o!==b){ const ex=b.x-o.x, ez=b.z-o.z, e=hyp(ex,ez); if(e<.9&&e>.01){ b.x+=ex/e*(.9-e)*.5; b.z+=ez/e*(.9-e)*.5; } }
    if(d<.85&&tgt===pp){ b.x-=dx/d*(.85-d); b.z-=dz/d*(.85-d); } resolve(b,.4); pushFromCars(b,.45); b.h+=angDiff(b.h,Math.atan2(dx,dz))*Math.min(1,dt*9);
    b.step=(b.step||0)+spd*dt*1.9; animLimbs(b,b.step,spd>0?Math.min(1,spd/6+.15):0); if(!spd){ b.AL.rotation.x=b.AR.rotation.x=-1.15; }
    if(b.wu>0) b.AR.rotation.x=1.1; if(b.swT>0){ b.swT-=dt; b.AR.rotation.x=-1.7; } b.g.position.set(b.x,0,b.z); b.g.rotation.set(0,b.h,0); }); }
function stAllySwing(n,dt){ let t=null,bd=1e9; for(const b of ST.bw) if(b.hp>0&&b.on){ const d=hyp(b.x-n.x,b.z-n.z); if(d<bd){ bd=d; t=b; } } if(!t) return; const dx=(t.x-n.x)/(bd||1), dz=(t.z-n.z)/(bd||1);
  n.h+=angDiff(n.h,Math.atan2(dx,dz))*Math.min(1,dt*9); n.cd=(n.cd==null?1:n.cd)-dt; if(bd>1.6){ n.x+=dx*5*dt; n.z+=dz*5*dt; n.step=(n.step||0)+9*dt; animLimbs(n,n.step,.9); } else if(n.cd<=0){ n.cd=rnd(1.1,1.8); n.swT=.35; punchS(); stHitB(t,30,dx,dz,5); } }
const stBwLeft=()=>ST.bw.filter(b=>b.on&&b.hp>0).length;

// ================= sneaking =================
// Lookouts walk a loop (pts) with their field of view drawn on the ground. stWatch() adds up how much they can see of you:
// X.spot goes 0 to 1, and 1 means they've made you. Come up behind one and swing: out cold, no noise.
const CONEG=(()=>{ const g=new THREE.BufferGeometry(), p=[0,0,0], ix=[], N=14, A=.62; for(let i=0;i<=N;i++){ const a=-A+2*A*i/N; p.push(Math.sin(a),0,Math.cos(a)); if(i) ix.push(0,i,i+1); } g.setAttribute('position',new THREE.Float32BufferAttribute(p,3)); g.setIndex(ix); return g; })();
function stWatcher(key,pts,o){ o=o||{}; const n=stCast(key,pts[0][0],pts[0][1],o.h||0,{ghost:!!o.ghost,y:o.y||0}); n.pts=pts; n.wi=pts.length>1?1:0; n.wait=rnd(0,1.5); n.range=o.range||15; n.wsp=o.sp||1.6; n.h0=o.h; n.sees=false;
  if(!n.cone){ n.cone=new THREE.Mesh(CONEG,new THREE.MeshBasicMaterial({color:'#ffd43b',transparent:true,opacity:.26,depthWrite:false,side:THREE.DoubleSide})); n.cone.renderOrder=2; scene.add(n.cone); } n.cone.visible=true; return n; }
const stWatchers=()=>ST.cast.filter(n=>n.range&&n.on&&!n.down);
function stWatch(X,dt){ let m=0; const py=P.yo||0; for(const n of ST.cast){ if(!n.range||!n.cone) continue; if(!n.on||n.down){ n.cone.visible=false; continue; }
    if(n.mode==='idle'&&n.pts.length>1&&!n.sees){ n.wait-=dt; if(n.wait<=0){ const q=n.pts[n.wi]; n.wi=(n.wi+1)%n.pts.length; stWalk(n,q[0],q[1],n.wsp,()=>{ n.wait=rnd(.8,2.2); }); } }
    if(n.mode==='idle'&&n.pts.length===1&&n.h0!=null&&!n.sees) n.h=n.h0+Math.sin(time*.7+n.ph)*.75;
    const q=playerPos(), run=hyp(q.x-(X.wx==null?q.x:X.wx),q.z-(X.wz==null?q.z:X.wz))/Math.max(dt,.001)>5.6, dx=q.x-n.x, dz=q.z-n.z, d=hyp(dx,dz), a=Math.abs(angDiff(n.h,Math.atan2(dx,dz))), R=P.mode==='car'?n.range*1.25:n.range; let s=0;
    if(d<R&&a<.66&&los(n.x,n.z,q.x,q.z)) s=.45+1.5*(1-d/R); else if(d<1||(d<7&&P.mode==='foot'&&run)) s=.5; // breathing down their neck, or running up behind them
    n.sees=s>0; if(s){ m+=s; if(n.mode==='walk') n.mode='idle'; n.h+=angDiff(n.h,Math.atan2(dx,dz))*Math.min(1,dt*3); }
    n.cone.material.color.set(n.sees?'#ff3b3b':'#ffd43b'); n.cone.material.opacity=n.sees?.4:.24; n.cone.position.set(n.x,(n.y||0)+.07,n.z); n.cone.rotation.y=n.h; n.cone.scale.setScalar(n.range); }
  const q=playerPos(); X.wx=q.x; X.wz=q.z; X.spot=clamp((X.spot||0)+(m?Math.min(m,1.8)*dt*.75:-dt*.22),0,1); return X.spot>=1; }
const stSpotBar=X=>{ ST.bar={l:'Spotted',v:X.spot||0,t:X.spot>.6?'Hide!':'',c:'#42d66b',bad:.5,inv:true}; };
// a ring in the sky to fly through
const RINGG=new THREE.TorusGeometry(12,.55,8,36);
function stRing3(x,y,z,h){ const m=new THREE.Mesh(RINGG,new THREE.MeshBasicMaterial({color:'#ffc23d',transparent:true,opacity:.75})); m.position.set(x,y,z); m.rotation.y=h||0; scene.add(m); ST.undo.push(()=>{ scene.remove(m); m.material.dispose(); }); return m; }

// ================= cars, guards, chases =================
const stOK=v=>!!v&&!v.removed&&!v.wrecked&&!v.exploded&&!v.sink&&!(v.s.custom&&v.sinkT>=0);
function stClear(x,z,r){ for(const o of [...vehicles]){ if(o.isPlayer||o.busy||o.s.custom||hyp(o.pos.x-x,o.pos.z-z)>r) continue; if(o.dev){ if(stOK(o)) continue; } if(!placeOnRoad(o,x,z,60,260)) removeVehicle(o); } }
function stCar(type,col,p,o){ o=o||{}; stClear(p.x,p.z,o.clear||5); const v=SPEC[type]&&SPEC[type].custom?lkVehicle(type,col,'parked',p.x,p.z,p.h||0):newVehicle(SPEC[type]?type:'sedan',col,o.role||'parked',p.x,p.z,p.h||0);
  v.busy=true; v.st=1; if(!v.s.custom&&!o.raw) try{ resolveCar(v); }catch(e){} if(o.hp){ v.hp=v.hp0=o.hp; } if(o.arm) v.armK=o.arm; ST.cars.push(v); return v; }
function stDrop(v){ if(!v||v.removed) return; v.busy=false; v.kin=null; v.st=0; v.fast=0; if(v.isPlayer||P.car===v||v.dev) return; const i=LK_CUST.indexOf(v); if(i>=0) LK_CUST.splice(i,1); removeVehicle(v); }
function stDrive(v,x,z,fast,dress){ v.driver=true; v.deadDriver=false; v.ai='goto'; v.goal={x,z}; v.fast=fast||0; v.busy=true; v.wp=null; v.path=null; if(dress) dressDriver(v,dress[0],dress[1],dress[2]); else dressFor(v); poseDriver(v,false); }
function stPath(v,pts,fast){ stDrive(v,pts[0][0],pts[0][1],fast); v.path=pts.slice(1); }
function stPathTick(){ for(const v of ST.cars) if(v.path&&v.path.length&&v.goal&&hyp(v.goal.x-v.pos.x,v.goal.z-v.pos.z)<22){ const q=v.path.shift(); v.goal={x:q[0],z:q[1]}; v.wp=null; } }
// hazards on, hand on the horn: traffic ahead of v squeezes over to the curb and lets it by
function stYield(v,dt,range){ const fx=Math.sin(v.h), fz=Math.cos(v.h), sp=hyp(v.vx,v.vz); for(const o of vehicles){ if(o===v||o.busy||o.isPlayer||o.s.custom||!o.driver||o.role==='cop') continue; const dx=o.pos.x-v.pos.x, dz=o.pos.z-v.pos.z, f=dx*fx+dz*fz, l=dx*fz-dz*fx; if(f<-4||f>(range||70)||Math.abs(l)>34) continue;
    if(Math.abs(Math.sin(o.h)*fx+Math.cos(o.h)*fz)<.4){ if(Math.abs(l)>8&&(Math.sin(o.h)*fz-Math.cos(o.h)*fx)*l<0){ o.vx*=Math.max(0,1-dt*9); o.vz*=Math.max(0,1-dt*9); } continue; } if(Math.abs(l)>9) continue; // cross traffic waits
    const ax=Math.abs(Math.sin(o.h))>.7?'z':'x', c=Math.round(o.pos[ax]/CELL)*CELL, off=o.pos[ax]-c; if(Math.abs(off)>9||Math.abs(Math.sin(o.h))>.2&&Math.abs(Math.cos(o.h))>.2) continue; const side=off<0?-1:1, d=c+side*7-o.pos[ax]; o.pos[ax]+=clamp(d,-6*dt,6*dt); if(f<45){ o.vx*=1-dt*1.5; o.vz*=1-dt*1.5; } }
  if(sp>8&&time-(v.hz||0)>rnd(3,7)){ v.hz=time; if(HSA()) try{ HSAudio.horn('car',{x:v.pos.x,z:v.pos.z}); }catch(e){} } }
// Dev's own car, fixed up and parked where the mission needs it
function stDevCar(x,z,h){ if(P.car===devCar) exitCar(true); const v=devCar; repair(v); v.sink=0; v.sunk=false; v.out=false; v.mesh.visible=true; v.pos.set(x,0,z); v.h=h; v.mesh.rotation.set(0,h,0); v.vx=v.vz=v.vy=0; v.driver=false; v.ai='none'; stClear(x,z,5);
  for(const o of vehicles) if(o!==v&&hyp(o.pos.x-x,o.pos.z-z)<4.5) o.pos.x-=9; if(!vehicles.includes(v)){ scene.add(v.mesh); vehicles.push(v); v.removed=false; } return v; }
function stG(x,z,h,o){ const g=gSpawn(x,z,h||0,o); if(g){ g.fireT=rnd(.8,1.6); resolve(g,.4); ST.gs.push(g); } return g; }
function stSquad(n,x,z,r,o){ const L=[]; for(let k=0;k<n;k++){ const a=k/n*TAU+.4; const g=stG(x+Math.sin(a)*r,z+Math.cos(a)*r,a,o); if(g) L.push(g); } return L; }
// a carload of trouble: a black SUV pulls up at (gx,gz) and n shooters get out
function stDropOff(from,gx,gz,n,o){ const v=stCar('suv','#141518',from,{role:'crew',clear:8}); v.role='abandoned'; stDrive(v,gx,gz,20,['#151515',pick(SKINS),null]); v.drop={n,x:gx,z:gz,t:0,o:o||{chase:true}}; return v; }
function stDropTick(dt){ for(const v of ST.cars){ const D=v.drop; if(!D) continue; D.t+=dt; const d=hyp(D.x-v.pos.x,D.z-v.pos.z); if(v.removed){ v.drop=null; continue; }
    if((d<15&&hyp(v.vx,v.vz)<3)||D.t>16||v.wrecked||v.deadDriver){ v.drop=null; if(v.exploded) continue; v.ai='none'; v.driver=false; v.vx*=.2; v.vz*=.2; const lx=Math.cos(v.h), lz=-Math.sin(v.h), fx=Math.sin(v.h), fz=Math.cos(v.h); doorSnd('car_open',v);
      const n=v.deadDriver?D.n-1:D.n; for(let k=0;k<n;k++){ const s=k%2?-1:1, f=k>1?-1.3:.4; stG(v.pos.x+lx*s*(v.s.w/2+.9)+fx*f,v.pos.z+lz*s*(v.s.w/2+.9)+fz*f,v.h+s*Math.PI/2,D.o); } if(D.then) D.then(); } } }
const stDropsLeft=()=>ST.cars.filter(v=>v.drop&&!v.removed).length;
function stHunt(n){ ST.crew=true; const L=[]; for(let k=0;k<n;k++){ const v=spawnChaser('crew'); if(v){ v.busy=true; ST.cars.push(v); L.push(v); } } return L; }
function stHuntLeft(L){ const pp=playerPos(); for(let i=L.length-1;i>=0;i--){ const v=L[i], crew=v.crew&&v.crew.some(o=>o.active&&!o.dead); if(v.removed){ L.splice(i,1); continue; } if(crew) continue;
    if(!v.isPlayer&&hyp(v.pos.x-pp.x,v.pos.z-pp.z)>145){ toast('Shook a black SUV','green'); L.splice(i,1); stDrop(v); continue; }
    if(v.wrecked||v.deadDriver||v.isPlayer||!v.driver){ toast('Black SUV down','green'); v.role='abandoned'; v.busy=false; L.splice(i,1); } }
  if(!L.length) ST.crew=false; return L.length; }
const stHuntTxt=L=>`Shake the black SUVs: ${L.length} left`;

// ================= talking: queued lines while you play, scenes with cameras when you don't =================
const stDur=t=>Math.max(2.2,String(t).length*.064+.6);
function stTalk(L,o){ ST.talk=L.map(q=>({who:q[0],t:q[1],d:q[2]})); ST.talkT=(o&&o.wait)||.7; ST.talkC=o||{}; }
function stSay(who,t,d){ d=d||stDur(t); say(who,t,d); ST.talkT=Math.max(ST.talkT,d+.4); }
function stTalkTick(dt){ if(!ST.talk.length){ if(ST.talkC.then&&ST.talkT<=0){ const f=ST.talkC.then; ST.talkC={}; f(); } else ST.talkT-=dt; return; } if(CUT.on||P.lock>0||(ST.talkC.car&&P.mode!=='car')) return;
  ST.talkT-=dt; if(ST.talkT>0) return; const q=ST.talk.shift(), d=q.d||stDur(q.t); say(q.who,q.t,d); ST.talkT=d+.3; }
function stWho(w){ if(w==='Dev') return {x:P.x,z:P.z,y:Math.max(-99,pY()),p:dev,dev:1}; const n=ST.cast.find(c=>c.key===w&&c.on); return n?{x:n.x,z:n.z,y:n.y||0,p:n,n,k:CAST[n.key].big||1}:null; }
// one line of a conversation, filmed: wide to open, then over the shoulder and close-ups, switching sides with whoever talks
function stShot(q,i,names){ const [who,text,x0]=q, x=x0||{}, d=x.d||stDur(text), sd=(i%2?1:-1)*(x.flip?-1:1), kind=x.shot||(i===0?'wide':i%3===2?'close':'over');
  const G=()=>{ const S=stWho(who)||stWho('Dev'); let O=x.to?stWho(x.to):null; if(!O) for(const n of names){ if(n===who) continue; const w=stWho(n); if(w){ O=w; break; } }
    let dx,dz,D; if(O&&O.p!==S.p){ dx=O.x-S.x; dz=O.z-S.z; D=hyp(dx,dz)||1; dx/=D; dz/=D; } else { const h=S.dev?P.h:S.n?S.n.h:0; dx=Math.sin(h); dz=Math.cos(h); D=1.6; O={x:S.x+dx*D,z:S.z+dz*D,y:S.y}; } return {S,O,dx,dz,D,px:dz,pz:-dx}; };
  const cam=e=>()=>{ const g=G(), S=g.S, O=g.O, hh=(S.k||1);
    if(kind==='wide'){ const mx=(S.x+O.x)/2, mz=(S.z+O.z)/2, r=(3.5+g.D*.55)*(1-.1*e); return [mx+g.px*sd*r-g.dx*.6,S.y+1.75-.1*e,mz+g.pz*sd*r-g.dz*.6]; }
    if(kind==='close'){ const r=1.75-.18*e; return [S.x+g.dx*r+g.px*sd*.62,S.y+1.72*hh,S.z+g.dz*r+g.pz*sd*.62]; }
    const r=g.D+1.1-.12*e, w=.72+.24*(O.k||1); return [S.x+g.dx*r+g.px*sd*w,S.y+1.88,S.z+g.dz*r+g.pz*sd*w]; };
  const look=()=>{ const g=G(), S=g.S, hh=(S.k||1); if(kind==='wide') return [(S.x+g.O.x)/2,S.y+1.3,(S.z+g.O.z)/2]; return [S.x,S.y+1.66*hh,S.z]; };
  return {d,from:cam(0),to:cam(1),look,fov:x.fov||(kind==='wide'?48:kind==='close'?36:38),who,text,
    start(){ if(x.start) x.start(); }, at(k,dt){ const S=stWho(who); if(S&&S.p&&!x.still){ const t=k*d, a=Math.sin(t*3.1)*.22, e=Math.min(1,Math.min(t,d-t)*3); S.p.AR.rotation.x=(-.75-a)*e; S.p.AL.rotation.x=(-.25+a*.6)*e; S.p.H.rotation.x=Math.sin(t*5)*.06; } if(x.at) x.at(k,dt); },
    end(){ const S=stWho(who); if(S&&S.p){ S.p.AR.rotation.x=S.p.AL.rotation.x=0; S.p.H.rotation.x=0; } if(x.end) x.end(); }}; }
function stScene(names,lines,done){ animLimbs(dev,0,0); P.moving=false; let i=0; cutscene(lines.map(q=>Array.isArray(q)?stShot(q,i++,names):q),()=>{ camA=P.car?P.car.h:P.h; if(done) done(); }); }
// the same thing inside a car: slot says where somebody sits ('d' the driver). Through the windshield, or in through the side window
const stCarLook=(v,k)=>{ const s=v.s.drv, y=s.hips+.66*s.k; return k==='d'?carPt(v,s.x,y,s.z):k===0?carPt(v,-s.x,y,s.z):carPt(v,k===2?s.x:-s.x,y,s.z-.92); };
const stCarCam=(v,slot,i,e)=>()=>{ const k=slot(), s=v.s.drv, y=s.hips+.84*s.k, sd=k==='d'||k===2?1:-1; if(k>0) return carPt(v,sd*(v.s.w/2+1.5-e*.15),y,s.z+.5-e*.1); if(i%2) return carPt(v,sd*(v.s.w/2+1.4-e*.12),y,s.z+1.65-e*.1); return carPt(v,sd*s.x*.45,y+.1,v.s.L/2+1.1-e*.2); };
const DFACE=new THREE.Group(); for(const q of [[-.075,.05,EYEG],[.075,.05,EYEG],[0,-.065,MOUG]]){ const m=new THREE.Mesh(q[2],FACEM); m.position.set(q[0]*.86,q[1]*.86,.17); DFACE.add(m); }
function stFace(v){ let h=null; v.mesh.traverse(m=>{ if(m.geometry===DG.head&&!Object.values(ST.bodies).some(b=>b.H===m)) h=m; }); if(h) h.add(DFACE); } // the driver's dummy gets a face for close-ups
function stCarScene(v,lines,done){ const slot=w=>{ if(w==='Dev'&&P.car===v) return 'd'; const n=ST.cast.find(c=>c.key===w&&c.seat&&c.seat.v===v); return n?n.seat.slot:'d'; };
  cutscene(lines.map((q,i)=>{ if(!Array.isArray(q)) return q; const [who,text,x0]=q, x=x0||{}, d=x.d||stDur(text);
    return {d,from:x.from||stCarCam(v,()=>slot(who),i,0),to:x.to||stCarCam(v,()=>slot(who),i,1),look:x.look||(()=>stCarLook(v,slot(who))),fov:x.fov||(slot(who)>0?36:i%2?36:30),who,text,noClip:true,start(){ stFace(v); if(x.start) x.start(); },at:x.at,end:x.end}; }),()=>{ camA=P.car?P.car.h:P.h; if(done) done(); }); }
// put people on their marks: {Dev:[x,z,h], Goose:[x,z,h]}. Leave h out and they face the first other person
function stStage(m){ if(P.car) exitCar(true); P.fly=null; const ks=Object.keys(m); let mx=0, mz=0; for(const k of ks){ mx+=m[k][0]/ks.length; mz+=m[k][1]/ks.length; }
  stClear(mx,mz,10); for(const v of vehicles){ if(v.s.custom||ST.cars.includes(v)||hyp(v.pos.x-mx,v.pos.z-mz)>9) continue; const fx=Math.sin(v.h), fz=Math.cos(v.h), s=(v.pos.x-mx)*fx+(v.pos.z-mz)*fz<0?-1:1; v.pos.x+=fx*s*14; v.pos.z+=fz*s*14; v.vx=v.vz=0; try{ resolveCar(v); }catch(e){} } /* parked cars (yours too) roll out of the shot */
  for(const k of ks){ const [x,z,h]=m[k]; if(k==='Dev'){ P.x=x; P.z=z; P.yo=null; P.wet=false; P.bodyX=0; LAK.dive=LAK.climb=null; resolve(P,.4); if(h!=null) P.h=h; dev.g.visible=true; P.aiming=false; } else { const n=stN(k)&&!stN(k).seat?stN(k):stCast(k,x,z,h||0); n.x=x; n.z=z; if(h!=null) n.h=h; n.mode='idle'; n.down=false; resolve(n,.4); n.g.position.set(n.x,n.y,n.z); } }
  for(const k of ks) if(m[k][2]==null){ const o=m[ks.find(q=>q!==k)]; if(o){ const h=Math.atan2(o[0]-m[k][0],o[1]-m[k][1]); if(k==='Dev') P.h=h; else { const n=stN(k); n.h=h; n.g.rotation.y=h; } } } camA=P.h; }
// a choice you have to make: the game waits. opts: [{label, sub, fn}]
function stChoose(title,sub,opts){ let p=null; const go=()=>openMenu({title,sub,must:true,verb:'choose',build:()=>opts.map(o=>({label:o.label,sub:o.sub,right:o.right||'',fn:()=>{ p=o; return false; }})),onClose(){ if(p&&p.fn) p.fn(); }}); if(CUT.on) smLater(.1,go); else go(); }
function stRing(id,lines,then){ try{ if(hasPhone()&&HSPhone.ring) HSPhone.ring(id,lines.map(q=>D_(q[0],q[1]))); }catch(e){} if(then) smLater(.2,then); }

// ================= the camera Wren lends you =================
// It works like a rifle scope: aim to look through it, zoom, and the trigger takes the picture.
WEAPONS.cam={name:'Camera',auto:false,rate:.8,veh:0,dmg:0,range:400,spread:0,pellets:1,give:0,snd:[0,0,0],scope:true}; P.ammo.cam=99;
const fireGun=fire; fire=function(){ if(ST.m&&ST.S&&ST.S.noGuns&&!melee(P.weapon)&&P.fireT<=0&&!P.car){ const r=fireGun(); stFail(ST.S.noGuns); return r; } if(P.weapon==='cam'){ if(P.fireT>0||!P.scoped) return; P.fireT=.8; stSnap(); return; } return fireGun(); };
function stCamGive(){ if(P.weapon!=='cam'){ ST.wpn=P.weapon; P.ammo.cam=99; P.zoom=16; setWeapon('cam'); } }
function stCamBack(){ if(P.weapon==='cam') setWeapon(ST.wpn&&P.owned[ST.wpn]?ST.wpn:'fists'); }
const CFL=document.createElement('div'); CFL.id='stflash'; document.body.appendChild(CFL);
function stSnap(){ if(HSA()) try{ HSAudio.ui('shutter'); }catch(e){} bang(.2,.06,4000); CFL.style.transition='none'; CFL.style.opacity='.85'; requestAnimationFrame(()=>{ CFL.style.transition='opacity .35s'; CFL.style.opacity='0'; });
  const S=ST.S, L=S&&S.subj?S.subj(ST.x):null; if(!L) return; let got=null, miss='';
  for(const s of L){ if(s.got) continue; const dx=s.x-camera.position.x, dy=(s.y||1.5)-camera.position.y, dz=s.z-camera.position.z, d=hyp(dx,dy,dz); camera.getWorldDirection(V3); const c=(V3.x*dx+V3.y*dy+V3.z*dz)/d, a=Math.acos(clamp(c,-1,1))*57.3;
    if(a>camera.fov*.33) continue; if(segHit(camera.position.x,camera.position.z,s.x,s.z,camera.position.y,s.y||1.5)<.97){ miss='Something is in the way'; continue; }
    if((s.size||1.9)/d*57.3<camera.fov*.13){ miss='Too far away: zoom in'; continue; } got=s; break; }
  if(got){ got.got=true; toast('Got it: '+got.nm,'green'); chime(); if(got.on) got.on(); } else toast(miss||'Nothing useful in that one',''); }

// a step that is just a scene: fn(X,next,retry), call next() when it's over
const stThen=(fn,o)=>{ const s=Object.assign({o:'',on(X,r){ ST.bar=null; fn(X,()=>{ if(ST.S===s) stGo(ST.i+1); },r); },tick:()=>false},o||{}); return s; };
// some fights are between you and them: nobody calls the cops while a step is "calm"
const crimeAll=crime; crime=function(){ if(ST.m&&!ONL.on&&ST.S&&ST.S.calm) return; return crimeAll.apply(null,arguments); };

// ================= running a mission =================
function stKit(){ return {owned:Object.assign({},P.owned),ammo:Object.assign({},P.ammo),weapon:P.weapon==='cam'?(ST.wpn||'fists'):P.weapon,armor:P.armor}; }
function stKitBack(){ const k=ST.kit; if(!k) return; P.owned=Object.assign({},k.owned); P.ammo=Object.assign({},k.ammo); P.armor=k.armor; setWeapon(P.owned[k.weapon]?k.weapon:'fists'); }
function stArm(w,n){ P.owned[w]=true; P.ammo[w]=Math.max(P.ammo[w]||0,n); if(melee(P.weapon)) setWeapon(w); hudT=0; } // the mission hands you a gun
function stPlace(p){ smFree(); clearStars(); P.x=p.x; P.z=p.z; P.h=p.h||0; camA=P.h; camPull=1; if(p.zone) P.zone=p.zone; else resolve(P,.55); }
function stClean(soft){ const m=ST.m; // soft: the mission is over but let people finish walking off
  if(ST.S&&ST.S.off) try{ ST.S.off(ST.x); }catch(e){ console.error(e); } ST.S=null;
  if(m&&m.clean) try{ m.clean(ST.x); }catch(e){ console.error(e); }
  for(let i=ST.undo.length-1;i>=0;i--) try{ ST.undo[i](); }catch(e){ console.error(e); } ST.undo.length=0;
  for(const n of [...ST.cast]){ if(n.cone) n.cone.visible=false; n.range=0; if(n.seat){ if(soft&&n.seat.slot!=='bed'&&P.car===n.seat.v) stUnseat(n,true); else stUnseat(n); } if(soft&&n.on){ if(n.mode!=='still'&&!n.down) n.mode='idle'; if(n.gun) n.gun.visible=false; ST.rel.push({n,t:0}); } else smHide(n); } ST.cast.length=0; ST.bw.length=0;
  for(const g of ST.gs) if(g){ g.guard=false; if(g.active&&(!soft||!g.dead)) retireOfficer(g); } ST.gs.length=0;
  if(ST.crew||!soft) for(const o of officers) if(o.thug&&o.active&&!o.dead) retireOfficer(o); ST.crew=false;
  for(const v of ST.cars){ if(soft&&!v.removed&&!v.isPlayer&&!v.dev&&!v.s.custom&&hyp(v.pos.x-P.x,v.pos.z-P.z)<90&&!v.kin){ v.busy=false; v.st=0; v.fast=0; v.drop=null; v.path=null; if(v.role==='crew') v.role='abandoned'; if(v.driver&&!v.wrecked){ v.role='traffic'; snapRoad(v); } } else stDrop(v); } ST.cars.length=0;
  mkFree(ST.mk); ST.mk=null; ST.bar=null; ST.talk.length=0; ST.talkC={}; stCamBack(); ST.T=0; for(const k in ST.x) delete ST.x[k]; }
function stStart(m,o){ o=o||{}; if(SM.act>=0) smAbort(); stClean(); ST.rel.forEach(r=>smHide(r.n)); ST.rel.length=0; ST.m=m; ST.i=-1; ST.steps=m.steps(ST.x); ST.cp=0; ST.cpP={x:m.at.x,z:m.at.z,h:m.at.h||0}; ST.snap={}; ST.kit=stKit(); ST.failing=false; ST.ko=null; ST.armed=null; WPT.p=null; if(P.car) exitCar(true); for(const k in ST.mks){ mkFree(ST.mks[k]); delete ST.mks[k]; }
  ST.first=!STORY.ids[m.id];
  if(o.retry){ stPlace(ST.cpP); stGo(0,true); banner(m.name,'From the top.','gold'); return; }
  smSting('mission_start'); const go=()=>{ if(ST.m===m&&ST.i<0) stGo(0); };
  if(ST.first&&m.card&&!STORY.f['c'+m.card]){ STORY.f['c'+m.card]=1; stCard('Chapter '+m.card,STCH[m.card]); }
  if(m.intro) m.intro(go); else go(); }
function stGo(i,retry){ const m=ST.m; if(!m) return; const S0=ST.S; if(S0&&S0.off&&!retry) try{ S0.off(ST.x); }catch(e){ console.error(e); } if(ST.m!==m) return;
  mkFree(ST.mk); ST.mk=null; ST.i=i; ST.t=0; ST.S=null; if(i>=ST.steps.length){ stWin(); return; }
  const S=ST.steps[i]; ST.S=S; ST.T=S.T||0;
  if(S.cp&&!retry){ ST.cp=i; const c=typeof S.cp==='function'?S.cp(ST.x):typeof S.cp==='object'?S.cp:null, pp=playerPos(); ST.cpP=c||{x:pp.x,z:pp.z,h:P.car?P.car.h:P.h,zone:P.zone==='tunnel'?'tunnel':null}; ST.kit=stKit(); ST.snap={}; for(const k in ST.x){ const v=ST.x[k]; if(v===null||typeof v!=='object'&&typeof v!=='function') ST.snap[k]=v; } if(i>0) toast('Checkpoint','green'); }
  if(S.on) try{ S.on(ST.x,!!retry); }catch(e){ console.error(e); } if(ST.S!==S) return;
  if(retry&&S.ride&&!P.car){ let v=typeof S.ride==='function'?S.ride(ST.x):null; if(!v){ const c=ST.cpP; v=stCar(typeof S.ride==='string'?S.ride:'sedan',pick(CARC),{x:c.x,z:c.z,h:c.h||0}); } if(v&&!v.isPlayer) enterNow(v,true); camA=P.car?P.car.h:P.h; }
  if(S.b) banner(S.b[0],S.b[1]||'',S.b[2]||'gold'); if(S.say) stTalk(S.say,S.sayO);
  const tg=stTg(); if(tg&&P.mode==='car') GPS.t=0; hudT=0; }
const stTg=()=>{ const S=ST.S; return S&&S.tg?(typeof S.tg==='function'?S.tg(ST.x):S.tg):null; };
function stTick(dt){ const S=ST.S, X=ST.x; if(!S||ST.failing||ST.ko) return; if(CUT.on) return; ST.t+=dt;
  if(ST.gs.length) gTick(ST.gs); stPathTick(); stDropTick(dt);
  if(S.T){ ST.T-=dt; if(ST.T<=0){ stFail(S.late||'Too slow.'); return; } }
  ST.away=null; if(S.veh){ const v=S.veh(X); // this step needs one particular car: lose it and you fail, get out and you're sent back to it
    if(v&&!stOK(v)){ stFail(S.vehWhy||'The car is finished.'); return; } if(v&&P.car!==v){ ST.away=v; if(!ST.mk) ST.mk=mk('#4da3ff'); mkAt(ST.mk,v.pos.x,v.pos.z,2,8); if(S.always) S.always(X,dt); return; } }
  if(S.always) S.always(X,dt); if(ST.S!==S||ST.failing) return;
  let done=false; if(S.tick) done=S.tick(X,dt); else { const tg=stTg(); done=!!tg&&inMk(tg.x,tg.z,S.r||4,S.stop!==false)&&(!S.foot||P.mode==='foot')&&(!S.car||P.mode==='car')&&(!S.clear||!WA.stars); }
  if(ST.S!==S||ST.failing) return; // the step failed, or moved itself on
  const tg=stTg(); if(tg&&S.mk!==false&&!(S.clear&&WA.stars)){ if(!ST.mk) ST.mk=mk(S.mc||'#ffc23d'); mkAt(ST.mk,tg.x,tg.z,S.r||4,S.r>12?14:9,tg.y||0); } else if(ST.mk){ mkFree(ST.mk); ST.mk=null; }
  if(done===true) stGo(ST.i+1); }
function stFail(why){ if(!ST.m||ST.failing||ST.ko) return; const m=ST.m; ST.failing=true; ST.talk.length=0; smSting('mission_fail'); banner('Mission failed',why+' Back to the last checkpoint.','red'); ST.fails=(ST.fails||0)+1;
  smLater(2.2,()=>{ if(ST.m===m&&ST.failing&&!ST.ko) fadeThen(()=>{ if(ST.m===m) stRetry(); },1.2); }); }
function stRetry(){ const keep=Object.assign({},ST.snap), c=ST.cpP, cp=ST.cp; stClean(); ST.failing=false; ST.ko=null; Object.assign(ST.x,keep); stPlace(c); stKitBack(); P.hp=100; ST.i=cp; stGo(cp,true); }
function stCutOff(){ if(CUT.on){ CUT.end=null; try{ endCut(true); }catch(e){ console.error(e); } } } // quitting or restarting in the middle of a scene ends the scene too
function stRestart(){ const m=ST.m; if(!m) return; stCutOff(); stClean(); ST.kit&&stKitBack(); P.hp=100; stStart(m,{retry:true}); }
function stQuit(quiet){ const m=ST.m; if(!m) return; stCutOff(); stClean(); ST.m=null; ST.steps=null; ST.failing=false; ST.ko=null; ST.armed=null; if(P.zone==='tunnel') stPlace({x:m.at.x,z:m.at.z,h:m.at.h||0}); if(!quiet) toast(m.name+': you walked away. Start it again from its letter on the map, or from Jobs on your phone.',''); }
function stWin(){ const m=ST.m, first=!STORY.ids[m.id], X=Object.assign({},ST.x); let pay=typeof m.reward==='function'?m.reward(X):m.reward||0; if(!first&&!m.side) pay=Math.round(pay/2/50)*50; const line=typeof m.end==='function'?m.end(X):m.end;
  STORY.ids[m.id]=(STORY.ids[m.id]||0)+1; stClean(true); ST.m=null; ST.steps=null; ST.offT=-4; if(pay) P.cash+=pay; chime(); smSting('mission_pass');
  celebrate({kick:m.prep?'Prep done':stHeist(m)?'Heist complete':m.side?'Job done':'Mission passed',title:m.name,pay,line:line||''}); storySave(); hudT=0; if(m.won) try{ m.won(first,X); }catch(e){ console.error(e); } }
// the chapter card, and the credits: big type over whatever the camera is doing
const CARD=document.createElement('div'); CARD.id='stcard'; CARD.innerHTML='<b></b><span></span>'; document.body.appendChild(CARD);
function stCard(a,b,secs){ CARD.firstChild.textContent=a; CARD.lastChild.textContent=b; CARD.classList.add('on'); clearTimeout(CARD.to); CARD.to=setTimeout(()=>CARD.classList.remove('on'),(secs||4.2)*1000); }
// the meter under the objective: ST.bar={l:label, v:0..1, t:text on the right, c:colour, bad:below this it goes red}
const BARE=document.createElement('div'); BARE.id='stbar'; BARE.hidden=true; BARE.innerHTML='<div><span></span><b></b></div><div class="bar"><i></i></div>'; $('objT').parentNode.appendChild(BARE);
function stBarHud(){ const b=ST.bar; if(BARE.hidden!==!b) BARE.hidden=!b; if(!b) return; const v=clamp(b.v,0,1), low=v<(b.bad==null?.3:b.bad), q=BARE.firstChild; q.firstChild.textContent=b.l; q.lastChild.textContent=b.t||''; const i=BARE.lastChild.firstChild; i.style.width=v*100+'%'; i.style.background=low!==!!b.inv?'#e63946':(b.c||'#ffc23d'); }

// ================= what's on offer =================
// every mission whose turn has come gets a letter on the map; the person behind it calls or texts you about it first
const stOpen=()=>stOn()&&!storyBusy()?MI.filter(m=>!m.side&&!STORY.ids[m.id]&&STORY.f['o_'+m.id]&&stAvail(m)):[];
function stShown(){ if(!stOn()||storyBusy()) return []; const L=stOpen(); if(ST.armed&&MIX[ST.armed]&&!L.includes(MIX[ST.armed])) L.push(MIX[ST.armed]); return L; }
function stOffers(dt){ if(!stOn()||storyBusy()||SM.armed>=0||!smAlive()||WA.stars) { return; } ST.offT+=dt; if(ST.offT<9) return; ST.offT=0;
  const m=MI.find(m=>!m.side&&!STORY.ids[m.id]&&!STORY.f['o_'+m.id]&&stAvail(m)); if(!m) return; STORY.f['o_'+m.id]=1; if(m.offer) try{ m.offer(); }catch(e){ console.error(e); } toast(`New job: ${m.name}. It's marked on your map.`,'gold'); ST.offT=-14; storySave(); }
function stMarks(dt){ const L=stShown(), pp=playerPos(); for(const k in ST.mks) if(!L.some(m=>m.id===k)){ mkFree(ST.mks[k]); delete ST.mks[k]; }
  for(const m of L){ if(!ST.mks[m.id]) ST.mks[m.id]=mk((STWHO[m.who]||STWHO.unk)[1]==='#3a3d46'?'#ffc23d':(STWHO[m.who]||STWHO.unk)[1]); mkAt(ST.mks[m.id],m.at.x,m.at.z,1.25,8); ST.mks[m.id].g.visible=hyp(m.at.x-pp.x,m.at.z-pp.z)<260;
    if(smAlive()&&P.mode==='foot'&&!P.zone&&!P.wet&&!P.fly&&FADE.t<0&&hyp(P.x-m.at.x,P.z-m.at.z)<1.5){ if(WA.stars){ if(time-ST.wt>3){ ST.wt=time; toast('Lose the heat first.','red'); } } else { if(m.ready){ const why=m.ready(); if(why){ if(time-ST.wt>4){ ST.wt=time; toast(why,'red'); } continue; } } stStart(m); return; } } } }
// people left over from the last mission go home once you're not looking
function stRelTick(dt){ for(let i=ST.rel.length-1;i>=0;i--){ const r=ST.rel[i], n=r.n; r.t+=dt; stNpcTick(n,dt); if(hyp(n.x-P.x,n.z-P.z)>55||r.t>90){ smHide(n); ST.rel.splice(i,1); } } }

// ================= plugging into the game =================
const SMOD16=MODS.find(m=>m.skipIntro&&m.story&&m.jobs); // missions 2 to 4 live in 16-story.js; this module sits in front of it
const STCALL={}; // who you get when you ring them: STCALL[id]=()=>[[who,text],...] or null
MODS.unshift({
  jobs(){ const L=SMOD16&&SMOD16.jobs(); if(!L) return null; const at=L.findIndex(j=>j.id==='story_reset'), add=[]; let hid=0;
    const heists=[];
    for(const m of MI){ const done=!!STORY.ids[m.id], av=stAvail(m)&&(!m.side||!m.hide||!m.hide()); if(!done&&!av&&!m.side){ if(stHeist(m)) heists.push(m); else hid++; continue; } if(m.side&&!av) continue; add.push({id:m.id,name:m.name,desc:m.desc,reward:typeof m.reward==='number'?m.reward:m.pay||null,state:ST.m===m?'active':done&&!m.side?'done':'available'}); }
    if(hid&&STORY.done>=3) add.push({id:'st_more',name:`${hid} more to come`,desc:'Keep going. People will call.',state:'locked',reward:null});
    // the big heists show from the start, locked, with what opens them: so you know they're there and what to play next
    for(const m of heists){ const n=stAway(m), next=(m.need||[]).filter(k=>!stDone(k)).map(k=>MIX[k]?MIX[k].name:k==='seventh'?'Seventh Inning':k);
      add.push({id:'st_lock_'+m.id,name:m.name,desc:`${m.desc} Unlocks after ${next.length?next.join(' and '):'the story so far'}${n>2?` (${n-1} story missions to go)`:''}.`,reward:m.pay||null,state:'locked'}); }
    if(ST.m) add.unshift({id:'story_quit',name:'Walk away from '+ST.m.name,desc:'Quit the job you are on. You can start it again from here.',state:'available',reward:null});
    L.splice(at<0?L.length:at,0,...add); return L; },
  phoneAction(name,arg){ if(name!=='start_job'||ONL.on) return false; const m=MIX[arg];
    if(arg==='story_quit'&&ST.m){ stQuit(); return true; } if(arg==='st_more') return true;
    if(String(arg).startsWith('st_lock_')){ const m=MIX[String(arg).slice(8)]; if(m){ const n=Math.max(1,stAway(m)-1); toast(`${m.name} opens up later in the story: ${n} mission${n>1?'s':''} to go.`,''); } return true; }
    if(ST.m&&(m||SJ.some(j=>j.id===arg)||arg==='backseat'||arg==='story_reset'&&false)){ toast(ST.m.name+' is already under way.',''); return true; }
    if(!m) { if(SJ.some(j=>j.id===arg)) ST.armed=null; return false; } if(SM.act>=0||M.phase!==4){ toast('Finish what you\'re doing first.',''); return true; }
    if(!stAvail(m)){ toast('Not yet.',''); return true; } if(m.go){ m.go(); return true; }
    ST.armed=m.id; SM.armed=-1; setWaypoint(m.at.x,m.at.z,true); toast(`${m.name}: walk into the marker to start. Waypoint set.`,'gold'); return true; },
  call(id){ if(!stOn()) return null; const f=STCALL[id], L=f&&f(); return L?{lines:L.map(q=>D_(q[0],q[1]))}:null; },
  textReply(id){ if(!stOn()||STORY.done<3) return null; const T={goose:['Sorry, big thumbs.','Yes sir.','Beauty.','Come by the bar.'],mari:['Busy. Grease.','Don\'t scratch it.','Text me pictures of the engine.'],rook:['I do not text.','Who taught you to spell?','Knight to f3.'],hop:['Your rating has been updated.']}[id]; return T?pick(T):null; },
  mission(){ if(!ST.m||ST.failing||ST.ko) return null; return {name:ST.m.name,restart:stRestart,quit:()=>stQuit()}; },
  use(){ if(!ST.m||CUT.on||ONL.on) return false; const S=ST.S; return !!(S&&S.use&&S.use(ST.x)); },
  hint(){ if(ONL.on) return null; if(ST.m){ const S=ST.S; return S&&S.hint?S.hint(ST.x):null; } const pp=playerPos(); if(P.car) for(const m of stShown()) if(hyp(pp.x-m.at.x,pp.z-m.at.z)<9) return `Get out to start <b>${m.name}</b>`; return null; },
  punch(fx,fz){ if(ONL.on||!ST.m) return false; // sneak up on a lookout: out cold
    for(const n of stWatchers()){ const dx=n.x-P.x, dz=n.z-P.z, d=hyp(dx,dz); if(d<2.4&&(dx*fx+dz*fz)/(d||1)>.1&&Math.abs(angDiff(n.h,Math.atan2(-dx,-dz)))>1.2){ n.down=true; n.ft=0; n.cone.visible=false; punchS(); toast('Out cold','green'); if(n.onDown) n.onDown(n); return true; } }
    if(!ST.bw.length) return false; const stk=P.weapon==='stick', reach=stk?2.8:2.4; let t=null,bd=reach; for(const b of ST.bw){ if(b.hp<=0||!b.on||b.st!=='up') continue; const dx=b.x-P.x, dz=b.z-P.z, d=hyp(dx,dz); if(d<bd&&(dx*fx+dz*fz)/(d||1)>.1){ bd=d; t=b; } }
    if(!t) return false; if(stk) stickS(); else punchS(); rumble(.4,.7,110); stHitB(t,stk?46:24,fx,fz,stk?6.5:4); return true; },
  ray(R,best){ if(!ST.m) return null; let out=null; for(const n of ST.cast){ if(!n.on||n.down||n.seat||!(n.hitF||n.hp>0&&ST.bw.includes(n))||n.st==='out') continue;
      const fx=n.x-R.ox, fz=n.z-R.oz, b=fx*R.hx+fz*R.hz; if(b<0) continue; const disc=b*b-(fx*fx+fz*fz-.3), cp=Math.max(R.cp,1e-3); if(disc<0) continue; const t=Math.max(0,b-Math.sqrt(disc))/cp, y=R.oy+R.dy*t; if(y<n.y||y>n.y+2||t>=best||(out&&t>out.t)) continue; out={t,kind:'target',hit:{person:true,onHit(r,q){ flash(r.x,r.y,r.z,.22,'#7a0f0f',.08); if(n.hitF) n.hitF(n,WEAPONS[P.weapon].dmg||20); else { if(ST.S&&ST.S.noGuns) stFail(ST.S.noGuns); else stHitB(n,WEAPONS[P.weapon].dmg||30,q.hx,q.hz,3); } }}}; }
    for(const f of ST.xray||[]){ const r=f(R,best); if(r&&(!out||r.t<out.t)) out=r; } return out; },
  vehicle(v,dt){ if(!v.kin) return false; v.kin(v,dt); return true; },
  blast(x,y,z,R){ if(!ST.m) return; for(const b of ST.bw) if(b.hp>0&&hyp(b.x-x,b.z-z)<R) stHitB(b,200,0,0,6); if(ST.S&&ST.S.blast) ST.S.blast(ST.x,x,y,z,R); },
  street(){ return ST.m&&ST.S&&ST.S.street?ST.S.street:null; },
  story(){ if(M.phase!==4||ONL.on) return false;
    if(ST.ko||ST.failing){ setObj('Back to the last checkpoint'); return true; }
    if(ST.m){ const S=ST.S; if(!S) return true; let t=typeof S.o==='function'?S.o(ST.x):S.o; if(ST.away&&!CUT.on){ setObj('Get back in '+(S.vehNm||'the car')+(S.T?' · '+mmss2(ST.T):''),ST.away.pos); return true; } if(S.clear&&WA.stars) t='Lose the cops first'; if(S.T) t+=' · '+mmss2(ST.T); setObj(t,S.clear&&WA.stars?null:stTg()); return true; }
    if(SM.act>=0||SM.ko||SM.armed>=0||STORY.done<3) return false;
    const L=stShown(); if(!L.length){ if(!stAllDone()){ setObj('Free roam. Keep your phone on: somebody will call soon.'); return true; } setObj(`Story complete. Free roam: rob stores, drive for Hopper, explore. Replay anything from Jobs on your phone (${KEYL[inputMode].phone})`); return true; }
    const pp=playerPos(); L.sort((a,b)=>hyp(a.at.x-pp.x,a.at.z-pp.z)-hyp(b.at.x-pp.x,b.at.z-pp.z)); const A=ST.armed?MIX[ST.armed]:null, m=A||L[0];
    setObj(L.length>1&&!A?`Jobs waiting: ${L.map(q=>q.name).slice(0,3).join(', ')}. Go to a letter on the map (${KEYL[inputMode].map}).`:`${m.name}: go to the ${(STWHO[m.who]||STWHO.unk)[0]} on your map and walk into the marker`,m.at); return true; },
  update(dt){ if(ONL.on){ if(ST.m) stQuit(true); for(const k in ST.mks){ mkFree(ST.mks[k]); delete ST.mks[k]; } return; } mkTick(dt);
    if(ST.m&&M.phase!==4) stQuit(true);
    if(ST.ko){ const K=ST.ko; if(!K.placed){ K.placed=true; stPlace(ST.cpP); } else if(P.lock<=0){ ST.ko=null; stRetry(); banner('Mission failed',(K.why||(K.kind==='cuffed'?'Busted.':'Knocked out.'))+' Back to the last checkpoint.','red'); } return; }
    if(ST.m&&P.lock<=0) ST.cash=P.cash;
    stTalkTick(dt); for(const n of [...ST.cast]) if(!ST.bw.includes(n)) stNpcTick(n,dt); stBwTick(dt); stRelTick(dt); if(ST.m) stTick(dt); else stOffers(dt); stMarks(dt); },
  reset(){ if(!ST.m||ST.ko) return; const k=P.koKind; stClean(); ST.failing=false; ST.ko={kind:k,placed:false,why:ST.koWhy}; ST.koWhy=null; P.cash=ST.cash; },
  hud(){ stBarHud(); },
  minimap(c,k){ if(ONL.on) return; const rot=-(camA-Math.PI); for(const m of stShown()){ const W=STWHO[m.who]||STWHO.unk; mapIcon(c,m.at.x,m.at.z,W[1],W[0],7,rot,k); } if(!ST.m) return;
    const dot=(x,z,col,r)=>{ c.beginPath(); c.arc(x,z,(r||3.6)/k,0,TAU); c.fillStyle=col; c.fill(); c.lineWidth=1.3/k; c.strokeStyle='#fff'; c.stroke(); };
    for(const n of ST.cast) if(n.on&&!n.down){ if(ST.bw.includes(n)){ if(n.hp>0) dot(n.x,n.z,'#ff3b3b'); } else if(n.mode==='ally'||n.mode==='brawl') dot(n.x,n.z,'#4da3ff'); }
    if(ST.S&&ST.S.mm) ST.S.mm(c,k,dot,ST.x); },
  bigmap(c,k){ if(ONL.on) return; for(const m of stShown()){ const W=STWHO[m.who]||STWHO.unk; mapIcon(c,m.at.x,m.at.z,W[1],W[0],k>1.6?11:9,0,k); } if(ST.m&&ST.S){ const T=stTg(); if(T&&T.x<900) mapIcon(c,T.x,T.z,'#ffc23d','!',k>1.6?10:8,0,k); if(ST.S.bm) ST.S.bm(c,k,ST.x); } }
});
// the welcome line when you load a save (16-story.js asks for it)
function stWelcome(){ const c=storyCount(); if(stAllDone()) return 'The story is done. Replay any job from Jobs on your phone.'; const L=stOpen(); return `${c.n} of ${c.of} missions done. ${L.length?'Waiting for you: '+L.map(m=>m.name).slice(0,3).join(', ')+'.':'Somebody will call soon.'}`; }
// people you meet turn up in your phone once you've met them
const stMeet=id=>{ STORY.f['k_'+id]=1; }, stKnow=id=>()=>!STORY.f['k_'+id];
CONTACTS.push({id:'hop',name:'Hopper',sub:'Drive. Earn. Smile.',color:'#14b8a6',initials:'H',text:true,call:true,story:1,hid:stKnow('hop')},
  {id:'goose',name:'Goose',sub:'The Drunken Goose · very polite',color:'#1f6fd4',initials:'G',text:true,call:true,story:1,hid:stKnow('goose')},
  {id:'mari',name:'Mari Vega',sub:'Colour & Chrome · engines',color:'#e2492f',initials:'MV',text:true,call:true,story:1,hid:stKnow('mari')},
  {id:'rook',name:'Rook',sub:'Suds City · chess · plans',color:'#7c4dff',initials:'R',text:true,call:true,story:1,hid:stKnow('rook')});
function stPerks(){ const c=STORY.f.mariCar; if(c&&typeof devCar!=='undefined'){ devCar.mods={eng:2,arm:2}; devCar.tune=1.2; devCar.armK=.6; } } // what the story has given you for good (Mari's work on your car)
