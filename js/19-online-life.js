// Heat Six · The online character: ranks, property, businesses, car exports.
// ================= Heat Six Online: your own online character, ranks, property, businesses, car exports and heists =================
// Online is its own mode. Your online character has their own money, rank, guns, cars and property, kept apart from the
// story under 'heatsix-online' in this browser (and in your account when you're signed in). The story's missions, markers
// and contacts are switched off while you're online; leaving online play goes back to the title screen, story untouched.
const OPKEY='heatsix-online', OPBAK='heatsix-online-spare', OPSID=Math.random().toString(36).slice(2,10); // OPSID: this tab
const ONL={on:false,op:null,saveT:0,cloudT:0,cloudBusy:false,act:null,inside:null,lastRob:null,robDone:null,starsWas:0,ko:null,popT:0,
  cargo:null,cargoNet:new Map(),inv:null,bagM:null,bags:0,tipT:0,kills:new Map()};
// Every character has an id (cid). Two copies of a character can meet: this browser's, the account's, another tab's, another computer's.
// opBetter picks the one to keep. RP only ever goes up, so more RP means further along; with the same RP, the one saved last.
const opNewId=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,8);
function opWorth(o){ if(!o) return 0; let n=+o.cash||0; n+=(Array.isArray(o.cars)?o.cars.length:0)*9000+Object.keys(o.biz||{}).length*40000+((+o.home)>=0?20000:0)+Object.keys(o.owned||{}).length*800; return n; }
function opBetter(a,b){ if(!a) return b; if(!b) return a;
  if(a.cid&&a.cid===b.cid&&(a.ep|0)!==(b.ep|0)) return (a.ep|0)>(b.ep|0)?a:b; // (a dev took a rank away on purpose)
  const ra=+a.rp||0, rb=+b.rp||0; if(ra!==rb) return ra>rb?a:b;
  if(a.cid!==b.cid||!a.cid){ const wa=opWorth(a), wb=opWorth(b); if(wa!==wb) return wa>wb?a:b; }
  return (+a.t||0)>=(+b.t||0)?a:b; }
function opNew(){ return {v:1,cid:opNewId(),ep:0,t:0,cash:3000,rp:0,owned:{fists:true,pistol:true},ammo:{pistol:60},armor:0,weapon:'pistol',home:-1,cars:[],biz:{},heist:{},
  ex:{o:null,n:0},st:{k:0,d:0,heists:0,exports:0,sales:0,earned:0},play:0}; }
function opFix(o){ const n=opNew(); if(!o||typeof o!=='object'||!o.v) return n; for(const k in n) if(o[k]===undefined||o[k]===null&&k!=='ex') o[k]=n[k];
  if(!Array.isArray(o.cars)) o.cars=[]; if(typeof o.biz!=='object') o.biz={}; if(typeof o.heist!=='object') o.heist={}; if(!o.ex||typeof o.ex!=='object') o.ex={o:null,n:0};
  o.cash=Math.max(0,Math.round(+o.cash||0)); o.rp=Math.max(0,Math.round(+o.rp||0)); o.home=Number.isInteger(o.home)?o.home:-1; return o; }
const opRead=k=>{ try{ const o=JSON.parse(localStorage.getItem(k)||'null'); return o&&typeof o==='object'&&o.v?o:null; }catch(e){ return null; } };
function opLocal(){ return opFix(opBetter(opRead(OPKEY),opRead(OPBAK))); } // (the spare is last session's copy, in case the main one is ever damaged or blank)
function opStore(k,o){ try{ localStorage.setItem(k,JSON.stringify(o)); return true; }catch(e){ return false; } }
function opPull(){ const O=ONL.op; if(!O) return; O.cash=Math.max(0,Math.round(P.cash)); O.owned=Object.assign({},P.owned); O.ammo=Object.assign({},P.ammo); O.armor=Math.round(P.armor||0); O.weapon=P.weapon; }
function opSave(cloud){ if(!ONL.on||!ONL.op) return; opPull(); const O=ONL.op, cur=opRead(OPKEY); ONL.saveT=0;
  // the same character open in another tab, and further along there: leave that copy alone
  if(cur&&cur.sid&&cur.sid!==OPSID&&(+cur.t||0)>(+O.t||0)&&opBetter(cur,Object.assign({},O,{t:0}))===cur){
    if(!ONL.otherTab){ ONL.otherTab=true; toast('Your online character is also open in another tab. That one is being saved, this one is not.','red'); } return; }
  O.t=Date.now(); O.sid=OPSID; if(!opStore(OPKEY,O)&&!ONL.noStore){ ONL.noStore=true; toast("This browser won't let the game save. Your online progress will be lost when you close it.",'red'); }
  ONL.dirty=true; if(cloud) onlCloud(); }
// the account's copy: send ours, and if the account turns out to have a character that's further along, switch to that one
function onlCloud(){ const C=HSC(); if(!C||!C.user||!C.user()||!C.syncOnline||!ONL.op) return Promise.resolve(false); if(ONL.cloudBusy) return ONL.cloudP||Promise.resolve(false);
  ONL.cloudBusy=true; ONL.cloudT=0; ONL.dirty=false; const mine=JSON.parse(JSON.stringify(ONL.op));
  return ONL.cloudP=C.syncOnline(mine,opBetter).then(o=>{ ONL.cloudOk=true; if(o&&o!==mine&&opBetter(ONL.op,o)===o) opAdopt(opFix(o)); return true; },()=>{ ONL.dirty=true; return false; }).finally(()=>{ ONL.cloudBusy=false; }); }
// switch to another copy of the character. The one it replaces is kept as the spare
function opAdopt(o){ const old=ONL.op, live=ONL.on; if(old&&old.cid!==o.cid&&(old.rp||0)>0) opStore(OPBAK,old);
  if(live&&ONL.act) actAbort('Your saved character was loaded.');
  ONL.op=o; opStore(OPKEY,o); if(!live) return;
  for(const v of HM.gcars) if(v&&!v.removed&&!v.isPlayer) removeVehicle(v); HM.gcars=[]; for(const c of o.cars) c.out=false;
  opApply(); homeLocks(); bizLocks(); onlRankHud(); hudT=0;
  banner('Your character is here',`Found your online character in your account: ${money(o.cash)}, rank ${onlRank()}.`,'gold'); }
// before going online: this browser's copy, then the account's (the one that's further along wins). Resolves when that's settled
function onlPrep(){ if(ONL.on) return Promise.resolve(true); ONL.op=opLocal(); ONL.cloudOk=false; const C=HSC(); if(!C||!C.check) return Promise.resolve(false);
  return ONL.prepP=(ONL.signP||(ONL.signP=C.check())).then(()=>onlCloud()).catch(()=>false); }
// wait for the account's copy, but never longer than a few seconds (if it turns up later, opAdopt switches to it)
const onlReady=()=>Promise.race([ONL.prepP||Promise.resolve(false),new Promise(r=>setTimeout(()=>r(false),7000))]);
if(HSC()) (ONL.signP=HSCloud.check()).then(u=>{ acTitle(); if(u){ cloudSync(true).catch(()=>{}); acOnline(); } }).catch(()=>{});
const onlSignedIn=()=>{ const C=HSC(); return !!(C&&C.user&&C.user()); };
addEventListener('pagehide',()=>{ if(ONL.on) opSave(true); });
document.addEventListener('visibilitychange',()=>{ if(document.hidden&&ONL.on) opSave(true); }); // phones and school laptops often never send "page closed"

// ---- ranks: RP for nearly everything you do; new guns, cars, property, businesses and heists unlock as you go up ----
const RPN=r=>400*(r-1)+75*(r-1)*(r-2); // total RP to reach rank r (rank 2: 400 · rank 10: 9,000 · rank 20: 33,250 · rank 50: 196,000)
function rankOf(rp){ let r=1; while(r<100&&rp>=RPN(r+1)) r++; return r; }
const onlRank=()=>ONL.op?rankOf(ONL.op.rp):1;
const WRANK={fists:1,pistol:1,stick:1,smg:3,shotgun:5,revolver:7,rifle:10,dmr:12,sniper:15,lmg:18,launcher:20,rpg:25}, ARMR=4, EXR=2;
function onlUnlocks(){ const L=[];
  for(const k in WRANK) if(WEAPONS[k]&&k!=='fists') L.push({r:WRANK[k],nm:WEAPONS[k].name});
  L.push({r:ARMR,nm:'Body armour'},{r:EXR,nm:'Car exports'});
  for(const c of OCARS) if(SPEC[c.k]) L.push({r:c.r,nm:carName(c.k)});
  HOMES.forEach(h=>L.push({r:h.r,nm:h.nm})); BIZ.forEach(b=>L.push({r:b.r,nm:b.nm})); HEISTS.forEach(h=>L.push({r:h.r,nm:'Heist: '+h.nm}));
  return L; }
const opSoon=()=>{ if(!(ONL.saveT>0)) ONL.saveT=5; }; // save in a few seconds (one save for a burst of changes)
function onlRP(n,why){ if(!ONL.on||!(n>0)) return; const O=ONL.op, r0=rankOf(O.rp); n=Math.round(n); O.rp+=n; opSoon();
  rpPop('+'+n.toLocaleString('en-CA')+' RP'+(why?' · '+why:'')); const r1=rankOf(O.rp); if(r1>r0) setTimeout(()=>onlRankUp(r0,r1),1200); hudT=0; }
function onlRankUp(r0,r1){ const nw=onlUnlocks().filter(u=>u.r>r0&&u.r<=r1).map(u=>u.nm);
  celebrate({kind:'rank',n:r1,from:r0,line:nw.length?'Unlocked: '+nw.join(' · '):'Keep going. More unlocks ahead.'}); if(HSA()) try{ HSAudio.stinger('mission_pass'); }catch(e){} else chime();
  if(netOn()) HN().send({t:'rk',r:r1}); opSave(true); }
function rpPop(t){ const e=$('rankp'); if(!e) return; e.textContent=t; e.classList.remove('on'); void e.offsetWidth; e.classList.add('on'); ONL.popT=3; }
// money you earn online: counted for the stats, saved soon after
function onlPay(n,why,rp){ n=Math.round(n||0); if(n>0){ P.cash+=n; ONL.op.st.earned+=n; chime(); } if(rp) onlRP(rp,why); opSoon(); hudT=0; }
function onlRankHud(){ const w=$('rankw'); if(!w) return; w.hidden=!ONL.on; if(!ONL.on) return; const O=ONL.op, r=rankOf(O.rp), a=RPN(r), b=RPN(r+1);
  $('rankn').textContent=r; $('rankb').style.width=(r>=100?100:clamp((O.rp-a)/(b-a)*100,0,100))+'%'; }

// ---- going online and coming back ----
function onlEnter(){ if(ONL.on) return; const inGame=netInGame();
  if(inGame){ if(STORY.bs&&M.phase===4&&!storyBusy()&&!CUT.on&&P.lock<=0){ try{ SV.list[0]=svSnap(); svWrite(); toast('Story autosaved','green'); }catch(e){} }
    svResetWorld(); }
  ONL.op=ONL.op||opLocal(); const O=ONL.op; ONL.on=true; for(const c of O.cars) c.out=false; // cars left out last time were towed home
  M.phase=4; BAG.where='locker'; SMK.g.visible=false; WPT.p=null; DEV.on=false; DEV.god=false; DEV.ghost=false; DEV.ammo=false; DEV.boxes=false;
  if((O.rp||0)>0) opStore(OPBAK,O); // the spare: how things stood before this session
  opApply(); P.hp=100; try{ if(navigator.storage&&navigator.storage.persist) navigator.storage.persist(); }catch(e){} // ask the browser not to throw the saves away when it runs low on space
  for(let i=CONTACTS.length-1;i>=0;i--) if(CONTACTS[i].id==='unk'||CONTACTS[i].id==='wren'||CONTACTS[i].story) CONTACTS.splice(i,1);
  if(!CONTACTS.some(c=>c.id==='rook')) CONTACTS.splice(1,0,{id:'rook',name:'Rook',sub:'Heists · plans · no names',color:'#7c4dff',initials:'R',text:true,call:true},
    {id:'mari',name:'Marisol',sub:'Runs your businesses',color:'#18a999',initials:'M',text:true,call:true});
  if(P.car) exitCar(true); P.mode='foot';
  onlSpawn(); onlButtons(); onlRankHud(); opSave(); hudT=0; homeLocks(); bizLocks();
  if(inGame){ camA=P.h; setTimeout(()=>banner('Heat Six Online',`Your online character: ${money(P.cash)}, rank ${onlRank()}. No story here. Heists, businesses and car exports are on the Online menu.`,'gold'),400); }
}
function opApply(){ const O=ONL.op; P.cash=O.cash; if(typeof HUDQ!=="undefined") HUDQ.cash=null; P.owned=Object.assign({fists:true},O.owned); P.ammo={}; for(const k in P0.ammo) P.ammo[k]=0; for(const k in O.ammo) P.ammo[k]=Math.max(0,O.ammo[k]|0);
  P.armor=clamp(+O.armor||0,0,100); setWeapon(P.owned[O.weapon]?O.weapon:'fists'); }
function onlSpawn(){ const H=homeS(), s=H?(()=>{ const w=toW(H,0,-2.4); return {x:w[0],z:w[1],h:H.h}; })():{x:START.x,z:START.z,h:START.h};
  P.x=s.x; P.z=s.z; P.h=s.h; resolve(P,.55); camA=P.h; }
function onlButtons(){ for(const id of ['savebtn','loadbtn','newbtn','devbtn']){ const b=$(id); if(b&&ONL.on) b.hidden=true; } if(ONL.on&&!$('newgame').hidden) titleReady(); }
function onlExit(){ if(!ONL.on) return; actAbort('You left'); opSave(true); if(netOn()) HN().leave();
  setTimeout(()=>{ location.href=location.origin+location.pathname; },700); }
// the story stays out of online play: its module says nothing and does nothing while you're online
{ const SMOD=MODS.find(m=>m.skipIntro&&m.story&&m.jobs);
  if(SMOD) for(const k of Object.keys(SMOD)){ const f=SMOD[k]; if(typeof f==='function') SMOD[k]=function(){ return ONL.on?null:f.apply(this,arguments); }; } }
{ const J=PHONE_API.jobs; PHONE_API.jobs=function(){ return ONL.on?onlPhoneJobs():J.apply(this,arguments); }; }
// online prices at the gun store: the same guns, but each one waits for its rank
{ const G=gunMenu; gunMenu=function(S){ if(!ONL.on) return G(S); onlGunMenu(S); }; }
function onlGunMenu(S){
  openMenu({title:S.nm,sub:'New guns unlock as your rank goes up. You are rank '+onlRank()+'.',cam:shopCam(S),build:()=>{ const rk=onlRank(), L=[{head:true,label:'Weapons'}];
    for(const row of GUNSHOP){ const k=row[0], price=row[1], ap=row[2], w=WEAPONS[k]; if(!w) continue; const need=WRANK[k]||1;
      if(rk<need){ L.push({label:w.name,sub:'Unlocks at rank '+need,right:'Rank '+need,dis:true,why:'Reach rank '+need+' to buy the '+w.name+'.'}); continue; }
      if(!P.owned[k]) L.push({label:w.name,sub:w.give?`Comes with ${w.give} ${k==='launcher'?'grenades':k==='rpg'?'rockets':'rounds'}`:'Melee',right:money(price),fn:()=>{ if(!pay(price)) return; P.owned[k]=true; if(w.give) P.ammo[k]=(P.ammo[k]||0)+w.give; setWeapon(k); opSave(); $('menuS').textContent='Bought: '+w.name+'. Hold '+KEYL[inputMode].wheel+' for the weapon wheel.'; }});
      else if(w.give&&ap) L.push({label:w.name+' ammo',sub:`+${w.give} · you have ${P.ammo[k]||0}`,right:money(ap),fn:()=>{ if(pay(ap)){ P.ammo[k]=(P.ammo[k]||0)+w.give; $('menuS').textContent=`+${w.give} ${w.name} ammo`; } }}); }
    L.push({head:true,label:'Protection'});
    if(rk<ARMR) L.push({label:'Body armour',sub:'Unlocks at rank '+ARMR,right:'Rank '+ARMR,dis:true,why:'Reach rank '+ARMR+' to buy armour.'});
    else L.push({label:'Body armour',sub:P.armor>=100?'Your vest is full':`Soaks up most hits · you have ${Math.round(P.armor)}%`,right:money(1000),dis:P.armor>=100,why:'Your vest is already full.',fn:()=>{ if(pay(1000)){ P.armor=100; $('menuS').textContent='Vest on. Armour: 100%'; } }});
    return L; }});
}

// ---- what you're doing right now: one activity at a time (a heist, a sale, a supply run...) ----
// An activity: {kind, nm, obj, tgt, tick(dt), clean(), use(), hint(), mm(ctx,k), bm(c,k)}
function actStart(A){ if(ONL.act){ toast(ONL.act.nm+' is still on. Finish it or call it off first.','red'); return false; }
  if(!ONL.on){ return false; } ONL.act=A; hudT=0; return true; }
function actEnd(){ const A=ONL.act; if(!A) return; ONL.act=null; try{ if(A.clean) A.clean(); }catch(e){ console.error(e); } hudT=0; }
function actAbort(why){ const A=ONL.act; if(!A) return; try{ if(A.abort) A.abort(why); }catch(e){ console.error(e); } if(ONL.act===A) actEnd(); }
function onlObjective(){ const A=ONL.act; if(A&&A.obj){ setObj(A.obj,A.tgt||null); return; }
  const e=exObjective(); if(e){ setObj(e.t,e.tgt||null); return; }
  setObj(`Online · rank ${onlRank()} · heists, businesses and car exports are on the Online menu (${inputMode==='pad'?'Menu, then Online':'O'})`,null); }
const mmss2=s=>{ s=Math.max(0,Math.ceil(s)); return Math.floor(s/60)+':'+String(s%60).padStart(2,'0'); };

// ---- markers: a coloured ring on the ground and a soft column you can see from down the street ----
const MKG={ring:new THREE.RingGeometry(1,1.3,32).rotateX(-Math.PI/2),col:new THREE.CylinderGeometry(1,1,1,20,1,true)}, MKS=[];
function mk(col){ let k=MKS.find(q=>!q.used); if(!k){ const g=new THREE.Group(), m1=new THREE.MeshBasicMaterial({transparent:true,opacity:.85,depthWrite:false}),
    m2=new THREE.MeshBasicMaterial({transparent:true,opacity:.16,depthWrite:false,side:THREE.DoubleSide}), ring=new THREE.Mesh(MKG.ring,m1), c=new THREE.Mesh(MKG.col,m2);
    ring.position.y=.07; g.add(ring,c); g.visible=false; scene.add(g); k={g,ring,c,used:false,r:2}; MKS.push(k); }
  k.used=true; k.ring.material.color.set(col||'#ffc23d'); k.c.material.color.set(col||'#ffc23d'); return k; }
function mkAt(k,x,z,r,h,y){ if(!k) return; h=h||8; k.r=r; k.g.visible=true; k.g.position.set(x,y||0,z); k.ring.scale.set(r,1,r); k.c.scale.set(r*.92,h,r*.92); k.c.position.y=h/2; }
function mkFree(k){ if(k){ k.used=false; k.g.visible=false; } }
function mkTick(dt){ for(const k of MKS) if(k.used&&k.g.visible){ k.ring.rotation.y+=dt*.8; k.c.material.opacity=.11+.06*Math.sin(time*3); } }
// inside a marker? (on foot, or in a car that has stopped when stop is set)
function inMk(x,z,r,stop){ const pp=playerPos(); if(hyp(pp.x-x,pp.z-z)>r) return false; if(stop&&P.car&&hyp(P.car.vx,P.car.vz)>2.5) return false; return true; }

// ---- guards: armed crews that stand their post until they see you, hear shots, or get hit, then come for you ----
function gSpawn(x,z,h,o){ o=o||{}; const g=spawnOfficer(x,z,h||0,null,'thug'); if(!g) return null;
  g.guard=true; g.post={x,z,h:h||0}; g.leash=o.chase?150:75; g.gk=null; g.state=o.chase?'chase':'guard'; g.hp=o.hp||100; g.alertR=o.r||24; return g; }
const gAway=(g,pp)=>!!g.post&&hyp(pp.x-g.post.x,pp.z-g.post.z)>(g.leash||75); // you've left their patch: they go back to their post
function gTick(list){ const pp=playerPos(); let alarm=false;
  for(const g of list){ if(!g||!offUp(g)||gAway(g,pp)) continue; if(g.state!=='guard'&&g.state!=='home'){ alarm=true; continue; }
    const d=hyp(g.x-pp.x,g.z-pp.z); if(d<6||g.hp<100||(d<g.alertR&&los(g.x,g.z,pp.x,pp.z))||(P.fireT>0&&d<50)) alarm=true; }
  if(alarm) for(const g of list) if(g&&offUp(g)&&(g.state==='guard'||g.state==='home')&&!gAway(g,pp)) g.state='chase';
  return alarm; }
// the ones still standing: each counted once, and only while they're still on this job (the same body can be handed out again later)
const gLeft=list=>{ let n=0; for(let i=0;i<list.length;i++){ const g=list[i]; if(g&&g.guard&&g.active&&!g.dead&&list.indexOf(g)===i) n++; } return n; };
// the nearest one still standing: what the objective points at when only a couple are left
function gNear(list){ const pp=playerPos(); let b=null, bd=1e9; for(const g of list) if(g&&g.guard&&offUp(g)){ const d=hyp(g.x-pp.x,g.z-pp.z); if(d<bd){ bd=d; b=g; } } return b?{x:b.x,z:b.z}:null; }
function gClear(list){ for(const g of list) if(g){ g.guard=false; if(g.active) retireOfficer(g); } list.length=0; }
function gDots(ctx,k,list){ for(const g of list) if(g&&g.guard&&offUp(g)){ ctx.beginPath(); ctx.arc(g.x,g.z,3.6/k,0,TAU); ctx.fillStyle='#ff3b3b'; ctx.fill(); ctx.lineWidth=1.2/k; ctx.strokeStyle='#2a0606'; ctx.stroke(); } }

// ---- loot: duffels, cash carts, jewels. Walk over them to grab; the bags ride on your back ----
const LOOTM={bag:lam('#2f3a2a'),cash:new THREE.MeshLambertMaterial({color:'#5fd35a',emissive:'#1c5a1a'}),cart:lam('#8a9096'),gold:new THREE.MeshLambertMaterial({color:'#ffc23d',emissive:'#7a4a00'})};
function lootMesh(kind){ const g=new THREE.Group(), add=(w,h,d,x,y,z,m)=>{ const b=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m); b.position.set(x,y,z); b.castShadow=true; g.add(b); };
  if(kind==='cart'){ add(1,.8,.6,0,.5,0,LOOTM.cart); add(.9,.25,.5,0,1.02,0,LOOTM.cash); }
  else if(kind==='gold'){ for(let k=0;k<3;k++) add(.5,.18,.25,(k-1)*.28,.1+(k===1?.18:0),0,LOOTM.gold); }
  else if(kind==='case'){ add(.6,.22,.45,0,.12,0,lam('#3a2a1a')); add(.3,.06,.06,0,.27,0,LOOTM.gold); }
  else { add(.75,.38,.4,0,.2,0,LOOTM.bag); add(.3,.06,.42,0,.4,0,lam('#c9b27a')); }
  scene.add(g); return g; }
// the bag on your back while you carry loot
function bagShow(n){ ONL.bags=n; if(!ONL.bagM){ const g=new THREE.Group(), b=new THREE.Mesh(new THREE.BoxGeometry(.42,.5,.3),LOOTM.bag), s=new THREE.Mesh(new THREE.BoxGeometry(.48,.06,.36),lam('#c9b27a'));
    b.position.set(0,1.32,-.3); s.position.set(0,1.5,-.3); g.add(b,s); dev.g.add(g); ONL.bagM=g; } ONL.bagM.visible=n>0; }

// ---- deliveries other players can hit: your product van, an export car ----
function cargoOn(v,label,pay){ ONL.cargo={v,label,pay}; if(netOn()) HN().send({t:'cg',on:1,l:String(label).slice(0,40),p:pay|0}); }
function cargoOff(destroyed){ const C=ONL.cargo; if(!C) return; ONL.cargo=null; if(!netOn()) return; const N=HN(); N.send({t:'cg',on:0});
  const h=NET.hit; if(destroyed&&h&&performance.now()-h.t<20000&&h.id!==N.me&&N.roster.has(h.id)){ N.to(h.id,{t:'cgx',p:C.pay|0,l:C.label}); N.send({t:'cgf',k:h.id,l:C.label}); } }

// ================= dev mode in online play: unlocked with the owner's code (only its SHA-256 fingerprint is in this file) =================
// For fixing things: your own character (money, rank, guns, heists, businesses), and gifts to other players in your game. Gifts only
// ever add (money, a rank, heist waits reset, full businesses), so nobody can use them to wipe someone else's progress.
const DEVH='ada4de27b22c4f6ca0c8578f40dbc61af8df6df04fefaa1e433a1b851be25ed8', DEVTRY={n:0,t:0};
async function devTry(){ const el=$('ntDev'), v=(el.value||'').trim(); el.value='';
  if(!v){ ntMsg('Type the dev code first.'); return; }
  if(DEVTRY.n>=5&&performance.now()-DEVTRY.t<60000){ ntMsg('Too many wrong codes. Wait a minute.',true); return; }
  let h=''; try{ const b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode('heatsix-dev:'+v)); h=[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join(''); }
  catch(e){ ntMsg("This browser can't check the code here.",true); return; }
  if(h!==DEVH){ DEVTRY.n++; DEVTRY.t=performance.now(); ntMsg('Wrong code.',true); blip(220,.12,'square',.08); return; }
  DEVTRY.n=0; ONL.devOk=true; DEV.on=false; DEV.god=false; DEV.ghost=false; DEV.ammo=false; DEV.boxes=false;
  NET.view='main'; SCR.netm=0; netRender(); ntMsg('Dev mode unlocked for this visit. Leave the game (or online) and you\'ll need the code again. Pick Dev mode on this menu, or press \x60 in the game.'); }
const devBtn=()=>[ONL.devOk?'Dev mode':'Dev code',()=>{ if(ONL.devOk) netGame(onlDevMenu); else { NET.view='dev'; SCR.netm=0; netRender(); ntMsg('Type the dev code, then press Enter.'); setTimeout(()=>$('ntDev').focus(),60); } }];
// the code is good for one visit: leave the game you're in (or online play) and dev mode locks again, with its switches off
function devLock(){ if(!ONL.devOk) return; ONL.devOk=false; DEV.on=false; DEV.god=false; DEV.ghost=false; DEV.ammo=false; DEV.boxes=false; if(MENU.o&&MENU.o.title==='Dev mode') closeMenu(true); toast('Dev mode is locked again. Type the dev code to use it.',''); }
{ const ns=netStopped; netStopped=function(why){ ns(why); devLock(); }; }
function devGo(x,z){ if(P.zone||P.wet||P.fly||TRANSIT.riding()){ toast('Get back up to the street first.','red'); return; }
  if(P.car){ const v=P.car; v.pos.set(x,0,z); v.vx=0; v.vz=0; v.vy=0; v.air=false; resolveCar(v); P.x=v.pos.x; P.z=v.pos.z; camA=v.h; } else { P.x=x; P.z=z; resolve(P,.55); camA=P.h; } }
function devGift(id,k,n,what){ const N=HN(); if(!N||!netOn()||!N.roster.has(id)){ $('menuS').textContent='They left the game.'; return; } N.to(id,{t:'dv',k,n}); $('menuS').textContent='Sent to '+netName(id)+': '+what+'.'; }
function devGot(m){ if(!ONL.on||!ONL.op) return; const O=ONL.op, k=m.k, who=netName(m.f)+' (dev)';
  if(k==='cash'){ const n=clamp(m.n|0,0,1000000); if(!n) return; P.cash+=n; toast(who+' gave you '+money(n),'green'); }
  else if(k==='rank'){ const r=rankOf(O.rp); if(r>=200) return; O.rp=Math.max(O.rp,RPN(r+1)); onlRankHud(); toast(who+' gave you rank '+(r+1),'green'); }
  else if(k==='heist'){ for(const H of HEISTS) hSt(H).cd=0; toast(who+': every heist is ready to run again','green'); }
  else if(k==='biz'){ for(const B of BIZ){ const st=O.biz[B.id]; if(!st) continue; if(B.club) st.pop=100; else st.sup=100; } toast(who+' filled up your businesses','green'); }
  else return; opSave(true); }
function onlDevMenu(){ if(!ONL.on||!ONL.devOk) return;
  openMenu({title:'Dev mode',sub:'Online. Changes save to this online character, and to its account if you\'re signed in.',build:()=>{ const O=ONL.op, r=rankOf(O.rp), L=[{head:true,label:'Your character'}], S=t=>{ $('menuS').textContent=t; };
    const cash=n=>()=>{ P.cash=Math.max(0,P.cash+n); opSave(true); S((n>0?'Added ':'Took away ')+money(Math.abs(n))+'. You have '+money(P.cash)+'.'); };
    const tog=(k,on)=>{ DEV[k]=on; DEV.on=DEV.god||DEV.ghost||DEV.ammo; };
    L.push({label:'Amount',sub:'Type any amount, or press left and right',right:damtTxt(),amt:true,fn(){ damtStep(1); }},{label:'Add that much money',right:'+'+money(DAMT.v),fn(){ cash(DAMT.v)(); DAMT.fresh=true; }},
      {label:'Take that much away',sub:'For when a glitch paid too much',right:'−'+money(DAMT.v),fn(){ const n=Math.min(P.cash,DAMT.v); cash(-n)(); DAMT.fresh=true; }});
    L.push({label:'Rank up',right:'Rank '+r,fn(){ O.rp=RPN(r+1); onlRankHud(); opSave(true); }},{label:'Rank down',dis:r<=1,why:'Already rank 1.',fn(){ O.rp=RPN(r-1); O.ep=(O.ep|0)+1; onlRankHud(); opSave(true); }});
    L.push({label:'Every gun, plenty of ammo',fn(){ for(const k of WORDER){ if(k==='fists') continue; P.owned[k]=true; if(!melee(k)) P.ammo[k]=Math.max(P.ammo[k]||0,WEAPONS[k].give*4); } opSave(true); S('Every gun, with plenty of ammo.'); }});
    L.push({label:'Full health and armour',fn(){ P.hp=100; P.armor=100; opSave(); S('Topped up.'); }},{label:'Clear wanted level',fn(){ clearStars(); S('No stars.'); }});
    L.push({label:'God mode',right:DEV.on&&DEV.god?'On':'Off',fn(){ tog('god',!(DEV.on&&DEV.god)); }},{label:'Cops ignore you',right:DEV.on&&DEV.ghost?'On':'Off',fn(){ tog('ghost',!(DEV.on&&DEV.ghost)); if(DEV.ghost) clearStars(); }},
      {label:'Infinite ammo',right:DEV.on&&DEV.ammo?'On':'Off',fn(){ tog('ammo',!(DEV.on&&DEV.ammo)); }});
    L.push({label:'Go to your waypoint',dis:!WPT.p,why:'Set a waypoint on the map first.',fn(){ devGo(WPT.p.x,WPT.p.z); return false; }});
    L.push({head:true,label:'Heists and businesses'});
    L.push({label:'Reset heist waits',sub:'Every heist can run again now',fn(){ for(const H of HEISTS) hSt(H).cd=0; opSave(true); S('Every heist is ready to run again.'); }});
    L.push({label:'Finish all heist preps',fn(){ for(const H of HEISTS){ const s=hSt(H); for(const p of H.preps) s.p[p.id]=1; } opSave(true); S('Every heist is ready for its finale.'); }});
    L.push({label:'Fill your businesses',sub:'Full supplies (a packed club)',fn(){ for(const B of BIZ){ const st=O.biz[B.id]; if(!st) continue; if(B.club) st.pop=100; else st.sup=100; } opSave(true); S('Done.'); }});
    L.push({label:'Fill your business stock',sub:'Ready to sell right now',fn(){ for(const B of BIZ){ const st=O.biz[B.id]; if(st&&!B.club) st.stock=100; } opSave(true); S('Done.'); }});
    const N=HN(); if(N&&netOn()){ const ids=[...N.roster.keys()].filter(id=>id!==N.me);
      L.push({head:true,label:ids.length?'Players in this game':'Players in this game: nobody else yet'});
      for(const id of ids){ const nm=netName(id);
        const g=Math.min(DAMT.v,1000000); L.push({label:nm+': give '+money(g),sub:g<DAMT.v?'Gifts top out at $1,000,000':'The amount at the top',dis:!g,why:'Set an amount at the top first.',fn(){ devGift(id,'cash',g,money(g)); }},
          {label:nm+': rank up',fn(){ devGift(id,'rank',1,'a rank'); }},{label:nm+': reset heist waits',fn(){ devGift(id,'heist',1,'heist waits reset'); }},{label:nm+': fill businesses',fn(){ devGift(id,'biz',1,'full businesses'); }}); } }
    else L.push({head:true,label:'Host or join a game to help other players'});
    return L; }}); }

// ---- other players' messages for the online-life systems ----
function onlMsg(m){ const N=HN(); if(!N||!m||typeof m!=='object') return; const f=m.f;
  switch(m.t){
    case 'cg': if(m.on){ const was=ONL.cargoNet.has(f); ONL.cargoNet.set(f,{l:String(m.l||'goods').slice(0,40),p:clamp(m.p|0,0,5000)});
        if(!was&&ONL.on) netFeed(`${netTag(f)} is moving ${nesc(String(m.l||'goods'))}. Wreck their ride for <b>${money(clamp(m.p|0,0,5000))}</b>`); }
      else ONL.cargoNet.delete(f); break;
    case 'cgx': if(ONL.on){ const p=clamp(m.p|0,0,5000); onlPay(p,'Stopped a delivery',350); toast(`+${money(p)} · you wrecked ${netName(f)}'s delivery`,'green'); } break;
    case 'cgf': netFeed(`${netTag(m.k)} wrecked ${netTag(f,true)}'s delivery`); break;
    case 'rk': netFeed(`${netTag(f)} reached <b>rank ${m.r|0}</b>`); break;
    case 'dv': devGot(m); break;
    default: heistMsg(m); }
}
if(HN()) HSNet.listen(ev=>{ try{ if(ev.type==='msg') onlMsg(ev.m); else if(ev.type==='leave'){ ONL.cargoNet.delete(ev.id); heistLeave(ev.id); } else if(ev.type==='end'){ ONL.cargoNet.clear(); heistLeave(-1); } }catch(e){ console.error(e); } });

// ---- the phone's Jobs app while you're online: the heists, the businesses, the docks ----
function onlPhoneJobs(){ const rk=onlRank(), L=[];
  for(const H of HEISTS){ const st=heistState(H); L.push({id:'h_'+H.id,name:'Heist: '+H.nm,desc:H.desc+(rk<H.r?` (unlocks at rank ${H.r})`:st.next?' Next: '+st.next:''),state:rk<H.r?'locked':ONL.act&&ONL.act.hid===H.id?'active':'available',reward:H.pay}); }
  L.push({id:'exports',name:'Car exports',desc:rk<EXR?`Unlocks at rank ${EXR}.`:'Dockside Exports wants cars. Marks the docks.',state:rk<EXR?'locked':'available',reward:null});
  if(ONL.act) L.push({id:'quit',name:'Call off: '+ONL.act.nm,desc:'Stop what you are doing now.',state:'available',reward:null});
  return L; }

// ---- the module: saving, the clock on your businesses, robberies and escapes for RP, the bag, markers ----
mod({
  skipIntro(){ if(!ONL.on) return false; M.phase=4; BAG.where='locker'; camA=P.h;
    setTimeout(()=>banner('Heat Six Online',`${money(P.cash)} · rank ${onlRank()}. No story here: heists, businesses and car exports are on the Online menu.`,'gold'),600); return true; },
  update(dt){ if(!ONL.on) return; const O=ONL.op; O.play+=dt;
    if(ONL.saveT>0){ ONL.saveT-=dt; if(ONL.saveT<=0) opSave(); }
    ONL.autoT=(ONL.autoT||0)+dt; if(ONL.autoT>30){ ONL.autoT=0; opSave(); } // cash from robberies and fights, a few times a minute
    ONL.cloudT+=dt; if(ONL.cloudT>60&&ONL.dirty) onlCloud();
    // not signed in: this character only lives in this browser. Say so once they've got something to lose
    if(!ONL.signTip&&O.play>240&&!ONL.act&&WA.stars===0&&P.lock<=0&&onlRank()>=2&&!onlSignedIn()){ ONL.signTip=true; toast('You\'re not signed in, so this character only exists in this browser. Pick "Save it to my account" on the Online menu to keep it.','gold'); }
    if(ONL.popT>0){ ONL.popT-=dt; if(ONL.popT<=0){ const e=$('rankp'); if(e) e.classList.remove('on'); } }
    // the cops take 10% when you're cuffed online, but not your guns
    if(P.lock>0&&!P.respawned&&!ONL.ko) ONL.ko={owned:Object.assign({},P.owned),ammo:Object.assign({},P.ammo),w:P.weapon};
    // a robbery that paid out, and a chase you got away from, are worth RP
    if(robCur) ONL.lastRob={k:robCur.k,amt:robCur.amt}; else if(ONL.lastRob){ const R=ONL.lastRob; ONL.lastRob=null; if(R.k>.05&&P.lock<=0){ onlRP(Math.round(60+R.k*90),'Robbery'); heistRobbed(R); } }
    if(WA.stars>0) ONL.starsWas=Math.max(ONL.starsWas,WA.stars); else if(ONL.starsWas){ if(P.lock<=0) onlRP(ONL.starsWas*60,'Lost the cops'); ONL.starsWas=0; }
    mkTick(dt);
    const A=ONL.act; if(A&&A.tick){ try{ A.tick(dt); }catch(e){ console.error(e); actEnd(); } }
    if(ONL.cargo){ const C=ONL.cargo, v=C.v; if(!v||v.removed||v.wrecked||v.exploded){ cargoOff(true); } }
  },
  reset(){ if(!ONL.on) return; const K=ONL.ko; ONL.ko=null;
    if(K&&P.koKind==='cuffed'){ P.owned=K.owned; P.ammo=K.ammo; setWeapon(P.owned[K.w]?K.w:'fists'); toast('Online, the cops keep 10% of your cash. Your guns are still yours.',''); }
    ONL.starsWas=0; if(ONL.act&&ONL.act.died) ONL.act.died(); opSave(); },
  hud(){ onlRankHud(); },
  use(){ if(!ONL.on) return false; const A=ONL.act; return !!(A&&A.use&&A.use()); },
  hint(){ if(!ONL.on) return null; const A=ONL.act; return A&&A.hint?A.hint():null; },
  phoneAction(name,arg){ if(!ONL.on||name!=='start_job') return false;
    if(arg==='quit'){ actAbort('Called off'); return true; }
    if(arg==='exports'){ const D=EXDOCK; setWaypoint(D.x,D.z,true); toast('Waypoint: Dockside Exports at the Port Lands.','gold'); return true; }
    if(String(arg).startsWith('h_')){ const H=HEISTS.find(h=>'h_'+h.id===arg); if(H) heistBegin(H); return true; }
    return true; },
  call(id){ if(!ONL.on) return null;
    if(id==='rook') return {lines:ONL.act&&ONL.act.hid?[D_('Rook','Why are you calling me? You\'re working.'),D_('Rook','Stick to the plan.')]:[D_('Rook','You want work? Open the Online menu. Heists.'),D_('You','Anything good?'),D_('Rook','Everything I plan is good. You just have to not mess it up.')]};
    if(id==='mari') return {lines:[D_('Marisol','Your businesses, boss. Stock, supplies, the safe: check the office in each place, or the laptop at home.'),D_('You','Anything I should know?'),D_('Marisol',bizSummary())]};
    return null; },
  textReply(id){ if(!ONL.on) return null; if(id==='rook') return pick(['Not on this phone.','Online menu. Heists. Go.','Plans are free. Mistakes are expensive.']);
    if(id==='mari') return bizSummary(); return null; },
  quickTexts(id){ return ONL.on&&id==='rook'?['Got work?','On my way','I need a crew']:ONL.on&&id==='mari'?['How are the businesses?','Any trouble?']:null; },
  minimap(ctx,k){ if(!ONL.on) return; const pp=playerPos(), rot=-(camA-Math.PI), A=ONL.act;
    if(A&&A.mm) try{ A.mm(ctx,k); }catch(e){}
    exMinimap(ctx,k,rot); bizMinimap(ctx,k,rot); homeMinimap(ctx,k,rot);
    if(netOn()&&ONL.cargoNet.size){ const fl=(time*4|0)%2; for(const [id] of ONL.cargoNet){ const rp=NET.rp.get(id); if(!rp||!rpLive(rp)) continue;
      ctx.beginPath(); ctx.arc(rp.x,rp.z,(fl?9:7)/k,0,TAU); ctx.lineWidth=2.4/k; ctx.strokeStyle='#ff3b3b'; ctx.stroke(); } } },
  bigmap(c,k){ if(!ONL.on) return; const A=ONL.act; if(A&&A.bm) try{ A.bm(c,k); }catch(e){} exBigmap(c,k); bizBigmap(c,k); homeBigmap(c,k); }
});

// ---- safehouses: your own place in the city. The door only opens for you (other players and the cops stay out), and the
// garage next door keeps your cars. Inside: a laptop (businesses, heists, buying cars), a bed (heal, save) and a gun locker ----
const HOMES=[
  {nm:'Ossington Basement',price:6000,r:1,slots:2,d:'A bachelor basement on Ossington. Low ceiling, low rent, a garage for two.',has:['Bed, laptop and a gun locker','Mini fridge: water and chips on the house','2-car garage']},
  {nm:'Liberty Village Loft',price:60000,r:6,slots:4,d:'A converted factory loft in Liberty Village: brick, steel beams, five-metre ceilings and a garage for four.',has:['Twice the floor space, 5.6 m ceilings','Kitchen island and a stocked fridge','Home gym: bench press and a heavy bag','Wardrobe: keep 3 outfits ready','Sectional and a big screen','4-car garage']},
  {nm:'Harbourfront Townhouse',price:240000,r:15,slots:6,d:'Glass, oak and marble a block from the lake. The best address you can buy.',has:['The biggest place in town: 340 m²','Fireplace and a 100-inch screen','Private bar: champagne and cocktails','Full home gym: treadmill, bench, squat rack, bag','Trophy aquarium: every fish you catch swims here','Pool table, chef\'s kitchen, king bed','Walk-in wardrobe: keep 6 outfits ready','6-car garage']}];
// where everything is in each home (u across from the door, v into the room): what you can use, and the home gym's machines
const HOMEL=[
  {pc:[4.65,4],bed:[1.4,9],lock:[-4.3,8.9],fridge:[-4.6,5.6],food:['water','chips'],eq:[]},
  {pc:[6.65,3.2],bed:[3.4,11.6],lock:[6.6,10.2],fridge:[-3.3,12.4],ward:[1.2,12.7],food:['water','energy','sandwich','greek','pint','chips'],outfits:3,
    eq:[{k:'bench',u:3.8,v:6.4,f:'b'},{k:'bag',u:6.9,v:8.0,f:'r'}]},
  {pc:[8.65,9.4],bed:[4.4,14.6],lock:[3.2,15.6],fridge:[-3.2,15.5],ward:[8.7,13.6],bar:[-7.0,10.4],food:['water','energy','greek','souvlaki','sandwich','shake'],drinks:['champ','caesar','vodka','pint','espresso'],outfits:6,
    eq:[{k:'tread',u:8.6,v:2.4,f:'f'},{k:'bench',u:5.4,v:5.6,f:'b'},{k:'squat',u:8.4,v:6.3,f:'f'},{k:'bag',u:3.6,v:2.6,f:'r'}]}];
// cars you can buy online (delivered to your garage)
const OCARS=[{k:'hatch',r:1,p:5000},{k:'sedan',r:1,p:9000},{k:'bike',r:2,p:7000},{k:'van',r:3,p:12000},{k:'suv',r:5,p:22000},{k:'pickup',r:6,p:19000},
  {k:'muscle',r:8,p:38000},{k:'offroad',r:11,p:48000},{k:'sports',r:12,p:65000},{k:'sportbike',r:14,p:42000},{k:'super',r:22,p:260000},{k:'armored',r:30,p:400000}];
const carName=k=>SPEC[k]&&SPEC[k].nm||({sedan:'Sedan',hatch:'Hatchback',sports:'Sports car',suv:'SUV',van:'Van',bike:'Motorcycle'})[k]||k;
const homeS=i=>{ if(i===undefined) i=ONL.op&&ONL.on?ONL.op.home:-1; return i>=0?SHOPS.find(S=>S.k==='home'&&S.hi===i)||null:null; };
const homeG=i=>{ if(i===undefined) i=ONL.op&&ONL.on?ONL.op.home:-1; return i>=0?SHOPS.find(S=>S.k==='hgar'&&S.hi===i)||null:null; };
const HM={gcars:[],near:null,spot:null};

// doors: a panel in the doorway (and a roller door on the garage) with a collider that only opens for the owner
for(const S of SHOPS){ if(S.k!=='home'&&S.k!=='hgar') continue; const g=S.k==='hgar', dw=g?4:1.15, dh=g?4.6:2.6;
  const A=toW(S,-dw,-.05), B=toW(S,dw,.35); S.lock=addCollider(Math.min(A[0],B[0]),Math.max(A[0],B[0]),Math.min(A[1],B[1]),Math.max(A[1],B[1]),S.H);
  const door=new THREE.Mesh(new THREE.BoxGeometry(dw*2,dh,.12),lam(g?'#6b7078':S.hi===2?'#3b2a1e':S.hi===1?'#7a2e22':'#4b5a3a')), c=toW(S,0,.15);
  door.position.set(c[0],dh/2,c[1]); door.rotation.y=S.h; door.castShadow=true; scene.add(door); S.door=door; S.doorH=dh; S.open=0;
  if(g){ for(let k=1;k<6;k++){ const r=new THREE.Mesh(new THREE.BoxGeometry(dw*2+.02,.05,.14),lam('#555a62')); r.position.y=-dh/2+k*dh/6; door.add(r); } }
  else { const kn=new THREE.Mesh(new THREE.BoxGeometry(.08,.08,.18),lam('#c9a227')); kn.position.set(dw*.7,-.1,0); door.add(kn); }
  S.hide=()=>true; }
// inside each home: furniture by tier (it's all part of the city's batched geometry; the new look draws its own on top, these keep the colliders)
for(const S of SHOPS){ if(S.k!=='home') continue; const t=S.hi, B=(u0,u1,v0,v1,y0,y1,col,coll,mat)=>lbox(S,u0,u1,v0,v1,y0,y1,mat||'innerF',col,coll);
  const hw=S.W/2, D=S.D, H=S.H, wood=t===2?'#8a6a4a':t===1?'#6b4a2f':'#7d6b55', fab=t===2?'#d8d2c8':t===1?'#3b4a5a':'#6b5a4a';
  const gymC=(e)=>{ const u=e.u, v=e.v, box=(a,b,c,d,y0,y1,col)=>B(a,b,c,d,y0,y1,col);
    if(e.k==='tread'){ box(u-.4,u+.4,v-1.0,v+.9,0,.22,'#1b1b1f'); box(u-.32,u+.32,v-.8,v+.85,.22,.24,'#3a3d43'); for(const s of [-1,1]) box(u+s*.38-.03,u+s*.38+.03,v-1.0,v-.92,.22,1.25,'#9a9ea4'); box(u-.4,u+.4,v-1.08,v-.9,1.15,1.38,'#2a2d33'); }
    else if(e.k==='bench'){ box(u-.16,u+.16,v-.7,v+.55,.36,.46,'#1b1b1f'); box(u-.1,u+.1,v-.6,v+.5,0,.36,'#3a3d43'); for(const s of [-1,1]) box(u+s*.55-.04,u+s*.55+.04,v+.38,v+.46,0,1.2,'#9a9ea4'); }
    else if(e.k==='squat'){ for(const a of [-1,1]) for(const b of [-1,1]) box(u+a*.62-.04,u+a*.62+.04,v+b*.55-.04,v+b*.55+.04,0,2.3,'#2a2d33'); box(u-.7,u+.7,v-.6,v+.6,2.26,2.32,'#2a2d33'); box(u-.9,u+.9,v-.8,v+.8,.0,.03,'#3a3d43'); }
    else if(e.k==='bag'){ box(u-.85,u-.55,v-.2,v+.2,.55,1.65,'#8a1f1f'); box(u-.72,u-.68,v-.02,v+.02,1.65,H-.05,'#555'); } };
  if(t===0){
    B(-3,1.5,3,7.5,.03,.05,'#5a5f4a');                                                                              // rug
    B(-hw+.5,-hw+3.4,2.2,3.1,0,.45,fab,.8); B(-hw+.5,-hw+3.4,1.9,2.25,0,.95,fab);                                 // couch
    B(-hw+.9,-hw+3,7.2,7.6,0,.7,'#222',.7); B(-hw+.7,-hw+3.2,7.3,7.4,.75,1.75,'#1a1a1a');                         // TV on a stand
    B(hw-.75,hw-.35,3,5.2,0,.76,wood,.8); B(hw-.7,hw-.4,3.7,4.3,.76,.79,'#c9ccd1'); B(hw-.66,hw-.44,3.75,4.25,.79,1.05,'#2b2f36'); // desk + laptop
    B(1.8,hw-.4,D-3.6,D-.4,0,.5,wood,.55); B(1.9,hw-.5,D-3.5,D-.5,.5,.72,'#f2f2f2'); B(2,3,D-1.4,D-.6,.72,.85,'#e8e8e8');  // bed
    B(-hw+.35,-hw+1,D-3,D-1.2,0,2.2,'#3d4a2c',true); B(-hw+.98,-hw+1.02,D-2.6,D-1.6,1,1.3,'#c9a227');               // gun locker
    B(-hw+.35,-hw+.95,5.25,5.95,0,1.25,'#e8e8e8',true); }                                                              // mini fridge
  else if(t===1){ // the loft: living room left, kitchen behind it, desk and a home gym right, the bed at the back
    B(-7.2,-1.8,2.2,6.6,.03,.05,'#8e3b2c');                                                                         // rug
    B(-7.7,-7.25,3.1,5.3,0,.55,'#222',.55); B(-7.6,-7.52,3.2,5.2,1.0,2.15,'#111418');                                // TV on the left wall
    B(-3.41,-2.59,2.7,5.7,0,.45,fab,.8); B(-2.8,-2.59,2.7,5.7,.45,.95,fab); B(-6.1,-3.7,5.94,6.76,0,.45,fab,.8); B(-6.1,-3.7,6.56,6.76,.45,.95,fab); // sectional
    B(-5.75,-4.65,3.25,5.15,0,.42,'#5a3a22',.45);                                                                    // coffee table
    B(-7.6,-3.8,D-.92,D-.3,0,.9,'#33475c',true); B(-7.62,-3.78,D-.94,D-.3,.9,.94,'#6b6f75'); B(-7.6,-3.8,D-.65,D-.3,1.65,2.4,'#33475c'); // kitchen
    B(-3.7,-2.9,D-1.05,D-.3,0,1.85,'#c9ccd1',true);                                                                  // fridge
    B(-6.6,-3.8,10.2,11.1,0,.9,'#33475c',true); B(-6.65,-3.75,10.15,11.15,.9,.95,'#6b6f75'); for(const u of [-6,-5.2,-4.4]) B(u-.18,u+.18,9.52,9.88,0,.75,'#c9ccd1'); // island + stools
    B(hw-.75,hw-.35,2.1,4.3,0,.76,wood,.8); B(hw-.7,hw-.4,2.9,3.5,.76,.79,'#c9ccd1'); B(hw-.66,hw-.44,2.95,3.45,.79,1.05,'#2b2f36'); // desk + laptop
    B(hw-.5,hw-.3,5.0,6.6,0,1.6,wood,true);                                                                          // records
    B(3.85,6.15,D-3.05,D-.45,0,.5,wood,.55); B(3.95,6.05,D-2.95,D-.55,.5,.72,'#f2f2f2'); B(4.2,5.8,D-.95,D-.6,.72,.85,'#e8e8e8'); B(3.85,6.15,D-.45,D-.3,0,1.2,wood); // bed
    for(const u of [3.3,6.7]) B(u-.3,u+.3,D-.75,D-.3,0,.55,wood);                                                     // night tables
    B(.1,2.3,D-.92,D-.32,0,2.3,'#3b2a1e',true);                                                                       // wardrobe
    B(hw-.95,hw-.33,9.3,11.1,0,2.2,'#3d4a2c',true); B(hw-.98,hw-.95,9.9,10.5,1,1.3,'#c9a227');                       // gun locker
    B(-hw+.4,hw-.4,D-.33,D-.3,3.0,5.0,'#9fb4c2'); for(const v of [3.5,7,10.5]) B(-hw+.3,hw-.3,v-.12,v+.12,H-.35,H-.05,'#22262d'); } // factory windows, beams
  else { // the townhouse: fireplace lounge left, aquarium, the bar, kitchen at the back; gym at the front right, pool table, the bedroom at the back right
    B(-9.3,-4.2,2.4,7.0,.03,.05,'#c9b59a');                                                                          // rug
    B(-9.7,-9.15,3.3,5.9,0,1.25,'#d9d2c6',true); B(-9.16,-9.12,3.9,5.3,.25,.95,'#1a1210'); B(-9.6,-9.3,4.1,5.1,.25,.6,'#ff8a2a',false,'neonF'); B(-9.7,-9.45,3.3,5.9,1.25,H,'#cfc8bb'); // fireplace
    B(-9.45,-9.38,3.5,5.7,1.9,3.15,'#111418');                                                                      // the screen above it
    B(-5.61,-4.79,2.9,6.3,0,.45,fab,.8); B(-4.99,-4.79,2.9,6.3,.45,.95,fab); B(-8.2,-5.8,6.69,7.51,0,.45,fab,.8); B(-8.2,-5.8,7.31,7.51,.45,.95,fab); // sectional
    B(-7.95,-6.85,3.65,5.55,0,.42,'#3b2a1e',.45);                                                                    // coffee table
    B(-2.95,-2.25,3.2,6.0,0,.8,'#22262d',1.95); B(-2.9,-2.3,3.25,5.95,.82,1.82,'#3fa9d6',false,'neonF'); B(-2.95,-2.25,3.2,6.0,1.82,1.95,'#22262d'); // aquarium
    B(-9.7,-9.4,8.8,12.0,0,2.4,'#2a1d14',true); B(-9.42,-9.4,9.0,11.8,1.0,2.2,'#e0a24a',false,'neonF'); B(-8.4,-7.8,8.8,12.0,0,1.08,'#3b2a1e',true); B(-8.45,-7.75,8.75,12.05,1.08,1.13,'#e9e3d6'); // bar
    for(const v of [9.4,10.4,11.4]) B(-7.48,-7.12,v-.18,v+.18,0,.75,'#c9a227');                                        // bar stools
    B(-9.6,-4.4,D-.92,D-.3,0,.9,'#f4f1ea',true); B(-9.62,-4.38,D-.94,D-.3,.9,.94,'#e9e3d6'); B(-9.6,-4.4,D-.65,D-.3,1.65,2.5,'#f4f1ea'); // kitchen
    B(-4.2,-2.4,D-1.05,D-.3,0,2.0,'#c9ccd1',true);                                                                   // two fridges
    B(-7.6,-4.4,13.3,14.3,0,.92,'#f4f1ea',true); B(-7.65,-4.35,13.25,14.35,.92,.97,'#e9e3d6'); for(const u of [-7,-6,-5]) B(u-.18,u+.18,12.62,12.98,0,.75,'#c9ccd1'); // island + stools
    B(.5,1.9,8.9,11.5,0,.78,'#3b2a1e',.85); B(.62,1.78,9.02,11.38,.78,.82,'#1f6b3a'); B(1.05,1.35,10.05,10.35,H-1.3,H-.95,'#f4e6b0',false,'neonF'); // pool table, the lamp over it
    B(5.3,7.9,D-3.2,D-.5,0,.5,wood,.55); B(5.4,7.8,D-3.1,D-.6,.5,.74,'#f2f2f2'); B(5.6,7.6,D-1.1,D-.7,.74,.88,'#e8e8e8'); B(5.1,8.1,D-.45,D-.3,0,1.6,'#c9b59a'); // king bed
    for(const u of [4.65,8.55]) B(u-.3,u+.3,D-.75,D-.3,0,.55,wood);                                                   // night tables
    B(hw-.95,hw-.33,12.4,14.8,0,2.4,'#e9e3d6',true);                                                                  // wardrobe
    B(2.3,4.1,D-.92,D-.3,0,2.2,'#3d4a2c',true); B(3.1,3.3,D-.95,D-.92,1,1.3,'#c9a227');                              // gun locker
    B(hw-.75,hw-.35,8.3,10.5,0,.76,wood,.8); B(hw-.7,hw-.4,9.1,9.7,.76,.79,'#c9ccd1'); B(hw-.66,hw-.44,9.15,9.65,.79,1.05,'#2b2f36'); // desk + laptop
    B(2.2,hw-.4,.6,7.6,.03,.045,'#2a2d33'); B(hw-.34,hw-.31,3,7,.5,2.4,'#4f5f68'); }                                  // gym floor, mirror
  for(const e of HOMEL[t].eq) gymC(e); if(HOMEL[t].eq.length) S.eq=HOMEL[t].eq;
  S.spots={}; for(const k of ['pc','bed','lock','fridge','ward','bar']) if(HOMEL[t][k]) S.spots[k]=toW(S,HOMEL[t][k][0],HOMEL[t][k][1]); }

// ---- owned cars: they wait in the garage bays; drive one out and it's yours until it's wrecked ----
function bayPos(S,i){ const col=i%3, row=(i/3)|0; return toW(S,(col-1)*5,row?10.8:4.6); }
function carRec(v){ const m=v.mods||{}; return {k:v.type,c:v.m.color||('#'+v.m.body.color.getHexString()),e:m.eng|0,a:m.arm|0,bt:v.bt?1:0,ti:v.tint?1:0,n:v.neon||''}; }
function carDress(v,c){ v.m.color=c.c; v.m.body.color.set(c.c); v.mods={eng:c.e|0,arm:c.a|0}; if(c.e) v.tune=1+.1*c.e; if(c.a) v.armK=1-.2*c.a; v.bt=!!c.bt;
  if(c.ti&&!v.s.bike) setTint(v,true); if(c.n) setNeon(v,c.n); }
function homeCars(dt){ const S=homeG(), O=ONL.op; if(!S){ for(const v of HM.gcars) if(v&&!v.removed&&!v.isPlayer) removeVehicle(v); HM.gcars=[]; return; }
  const pp=playerPos(), d=hyp(S.x-pp.x,S.z-pp.z), slots=HOMES[O.home].slots;
  O.cars.forEach((c,i)=>{ const v=HM.gcars[i];
    if(v&&(v.removed||v.wrecked)){ HM.gcars[i]=null; if(c.out||v.wrecked){ c.out=false; c.ins=(c.ins||0)+1; P.cash=Math.max(0,P.cash-250); toast(`Your ${carName(c.k)} was ${v.wrecked?'wrecked':'towed'}. Insurance put it back in your garage ($250).`,''); if(v.wrecked&&!v.removed&&!v.isPlayer) setTimeout(()=>{ if(!v.removed&&!v.isPlayer) removeVehicle(v); },30000); opSoon(); } return; }
    if(i>=slots) return;
    if(!v&&!c.out&&d<90&&SPEC[c.k]){ const p=bayPos(S,i), nv=newVehicle(c.k,c.c,'parked',p[0],p[1],S.h); carDress(nv,c); nv.oc=i; nv.mine=true; HM.gcars[i]=nv; }
    else if(v&&!v.isPlayer){ const home=inShop(S,v.pos.x,v.pos.z); // parked anywhere inside counts
      if(home&&c.out){ c.out=false; Object.assign(c,carRec(v)); opSoon(); }
      if(home&&d>160){ removeVehicle(v); HM.gcars[i]=null; }
      else if(!home&&!c.out&&inShop(S,v.pos.x,v.pos.z,0)===false){ c.out=true; opSoon(); } }
    else if(v&&v.isPlayer&&!c.out&&!inShop(S,v.pos.x,v.pos.z)){ c.out=true; opSoon(); } }); }
// the car you're in, kept up to date with its paint and parts (so the garage remembers what Six Speed did to it)
function homeCarSync(){ const v=P.car, O=ONL.op; if(!v||v.oc===undefined||!O.cars[v.oc]) return; const c=O.cars[v.oc], r=carRec(v); if(r.k===c.k) Object.assign(c,r,{out:c.out}); }

// ---- buying a home ----
function homeBuyMenu(i){ const H=HOMES[i], O=ONL.op, cur=O.home>=0?HOMES[O.home]:null, trade=cur?Math.round(cur.price/2):0, cost=H.price-trade;
  openMenu({title:H.nm,sub:H.d,build:()=>{ const rk=onlRank(), L=[{head:true,label:'For sale'}];
    if(O.home===i) L.push({label:'You live here',sub:'Walk up to the door and it opens for you.',right:'✓',dis:true,why:'This one is already yours.'});
    else if(rk<H.r) L.push({label:'Buy '+H.nm,sub:'Unlocks at rank '+H.r,right:'Rank '+H.r,dis:true,why:'Reach rank '+H.r+' first.'});
    else if(O.cars.length>H.slots) L.push({label:'Buy '+H.nm,sub:`Its garage holds ${H.slots}. You have ${O.cars.length} cars.`,right:money(cost),dis:true,why:'Too many cars for that garage.'});
    else L.push({label:'Buy '+H.nm,sub:`${H.slots}-car garage · respawn here · a door only you can open`+(cur?` · trade in ${cur.nm} for ${money(trade)}`:''),right:money(cost),fn:()=>{
      if(!pay(cost)) return; for(const v of HM.gcars) if(v&&!v.removed&&!v.isPlayer) removeVehicle(v); HM.gcars=[]; for(const c of O.cars) c.out=false;
      O.home=i; homeLocks(); onlRP(500,'New home'); opSave(true); banner('Welcome home',H.nm+'. The door opens for you, and only you. Your cars wait in the garage next door.','gold'); return false; }});
    L.push({head:true,label:'Inside'}); for(const h of H.has) L.push({label:h,sub:'',right:'',info:true});
    return L; }}); }

// door panels and colliders: open for the owner when they walk (or drive) up, shut for everyone else
function homeLocks(){ for(const S of SHOPS) if(S.lock) S.mine=ONL.on&&ONL.op&&ONL.op.home===S.hi; }
function homeDoorTick(dt){ const pp=playerPos();
  for(const S of SHOPS){ if(!S.lock) continue; const d=hyp(S.fx-pp.x,S.fz-pp.z), inside=inShop(S,pp.x,pp.z,.6);
    const want=S.mine&&(inside||(d<(S.k==='hgar'?10:4)&&WA.stars===0)); S.open=clamp(S.open+(want?dt*2.2:-dt*1.6),0,1);
    S.lock.h=S.open>.7?0:S.H; const g=S.k==='hgar';
    if(g) S.door.position.y=S.doorH/2+S.open*(S.doorH-.3); else { S.door.position.y=S.doorH/2; S.door.visible=S.open<.95; S.door.scale.x=1-S.open*.92; } } }
function homeIn(){ for(const S of SHOPS) if(S.lock&&S.mine&&inShop(S,P.x,P.z)) return S; return null; }

// ---- the laptop: your businesses, heists, the car website, your numbers ----
function laptopMenu(){ openMenu({title:'Laptop',sub:'Everything you own, from the couch.',build:()=>{ const O=ONL.op, L=[];
  L.push({head:true,label:'Businesses'});
  let any=false; for(const B of BIZ){ const st=O.biz[B.id]; if(!st) continue; any=true; L.push({label:B.nm,sub:bizLine(B),right:'Manage',fn:()=>{ setTimeout(()=>bizMenu(B,true),0); return false; }}); }
  if(!any) L.push({label:'No businesses yet',sub:'Suds City Laundromat on Queen West is for sale. Marked on your map.',right:'',fn:()=>{ const S=bizS(BIZ[0]); if(S) setWaypoint(S.fx,S.fz,true); toast('Waypoint: Suds City Laundromat','gold'); return false; }});
  L.push({head:true,label:'Heists'});
  L.push({label:'Heist planning',sub:'Rook\'s jobs. Bring friends: everyone in the crew gets paid.',right:'›',fn:()=>{ setTimeout(()=>heistMenu(),0); return false; }});
  L.push({head:true,label:'Auto Trader 6ix'});
  L.push({label:'Buy a car',sub:`Delivered to your garage · ${O.cars.length}/${HOMES[O.home].slots} spaces used`,right:'›',fn:()=>{ setTimeout(()=>carShopMenu(),0); return false; }});
  L.push({head:true,label:'Your numbers'});
  const s=O.st; L.push({label:`Rank ${onlRank()} · ${O.rp.toLocaleString('en-CA')} RP`,sub:`Earned online: ${money(s.earned)} · heists: ${s.heists} · exports: ${s.exports} · sales: ${s.sales}`,right:'',dis:true});
  return L; }}); }
function carShopMenu(){ openMenu({title:'Auto Trader 6ix',sub:'Cash only. Delivered to your garage, no questions.',build:()=>{ const O=ONL.op, rk=onlRank(), slots=HOMES[O.home].slots, L=[{head:true,label:'For sale'}];
  for(const c of OCARS){ if(!SPEC[c.k]) continue; const S=SPEC[c.k];
    if(rk<c.r){ L.push({label:carName(c.k),sub:'Unlocks at rank '+c.r,right:'Rank '+c.r,dis:true,why:'Reach rank '+c.r+' first.'}); continue; }
    L.push({label:carName(c.k),sub:`Top speed ${Math.round(S.max*3.6)} km/h${S.bike?' · motorcycle':''}${S.armored?' · armoured':''}`,right:money(c.p),dis:O.cars.length>=slots,why:'Your garage is full. Scrap one from the list below first.',
      fn:()=>{ if(O.cars.length>=slots) return; if(!pay(c.p)) return; O.cars.push({k:c.k,c:pick(['#c8102e','#141414','#f2f2f2','#1f3a6b','#4a4f57','#f2c230']),e:0,a:0,bt:0,ti:0,n:''}); onlRP(150,'New car'); opSave(true); $('menuS').textContent=carName(c.k)+' bought. It\'s waiting in your garage.'; }}); }
  if(O.cars.length){ L.push({head:true,label:'Your garage'}); O.cars.forEach((c,i)=>L.push({label:carName(c.k),sub:c.out?'Out on the street':'In the garage',right:'Scrap',fn:()=>{
    if(c.out){ $('menuS').textContent='Bring it home first.'; return; } const v=HM.gcars[i]; if(v&&!v.removed&&!v.isPlayer) removeVehicle(v); HM.gcars.splice(i,1); O.cars.splice(i,1);
    for(const w of HM.gcars) if(w&&w.oc>i) w.oc--; opSave(true); $('menuS').textContent='Scrapped. That space is free.'; }})); }
  return L; }}); }
function bedUse(){ fadeThen(()=>{ P.hp=100; P.st=stMax(); CLOCK.h=(CLOCK.h+6)%24; opSave(true); },1.2); toast('Slept it off. Health full, six hours later. Saved.','green'); }
// the closest thing in your home that you can use (within reach)
function homeSpot(S){ let best=null, bd=1.7; for(const k in S.spots){ const p=S.spots[k], d=hyp(p[0]-P.x,p[1]-P.z); if(d<bd){ bd=d; best=k; } } return best; }
// the fridge and the bar: free, as much as you can carry (it goes in your hand when the menu closes)
function homeFridge(S,kind){ const T=HOMEL[S.hi], ids=kind==='bar'?T.drinks:T.food;
  openMenu({title:kind==='bar'?'The bar':S.hi?'The fridge':'Mini fridge',verb:'take',sub:kind==='bar'?'Top shelf, and all of it is yours.':S.hi?'Help yourself. It restocks itself, somehow.':'Not much, but it\'s cold.',build:()=>{ const L=[];
    for(const id of ids){ const f=FOOD[id]; if(!f) continue; const n=P.inv.food[id]|0; L.push({label:f.name,sub:f.d+(n?` · carrying ${n}`:''),right:n>=FOODMAX?'Full':'Free',dis:n>=FOODMAX,why:`You're carrying ${FOODMAX}. That's plenty.`,
      fn:()=>{ P.inv.food[id]=(P.inv.food[id]|0)+1; HAND.bought=id; $('menuS').textContent=`${f.name} · in your hand when you close this. More in Items (hold ${KEYL[inputMode].wheel}).`; uiSnd('buy'); }}); }
    return L; }}); }
// the wardrobe: outfits you keep ready. Save what you're wearing, put one back on (the mirror shows it first)
const OUTK=['wear','top','legs','pants','shoes','shoeT','hat','hatC','eyes','chain','scarf','pack','tie'];
const outfitOf=s=>{ const o={}; for(const k of OUTK) o[k]=s[k]; return o; };
function outfitTxt(o){ const it=CLOTH.top.items[o.wear], cn=it&&it.c?it.c.find(q=>STC[q]===o.top):null, sh=SHOES[o.shoeT];
  return [(cn?STCN[cn]+' ':'')+(it?it.nm.toLowerCase():'top'),o.legs==='shorts'?'shorts':'pants',sh?sh.nm.toLowerCase():'',o.hat?'a '+o.hat:''].filter(Boolean).join(' · '); }
function homeWardrobe(S){ const T=HOMEL[S.hi], n=T.outfits||3, FS=()=>Array.isArray(P.style.fits)?P.style.fits:(P.style.fits=[]), go=p=>()=>{ page=p; MENU.sel=-1; setTimeout(()=>{ if(MENU.o) menuNav(1); },0); }; const wp=S.spots.ward, side=S.hi===2;
  const h=side?Math.atan2(-S.a[0],-S.a[1]):Math.atan2(S.n[0],S.n[1]); let page='wear';
  SHOPUI.S=S; SHOPUI.k='ward'; SHOPUI.fit={x:wp[0],z:wp[1],h,sit:false}; SHOPUI.cam=null; SHOPUI.shown=null; SHOPUI.base=null; SHOPUI.view='body'; SHOPUI.save={x:P.x,z:P.z,h:P.h}; SHOPUI.want=styleWith(); if(typeof handAway==='function') handAway();
  openMenu({title:'Wardrobe',sub:`${n} outfits, ready to go.`,cam:styleCam,verb:'choose',build:()=>{ const L=[], F=FS(), st=P.style;
      if(page==='wear'){ for(let i=0;i<n;i++){ const o=F[i]; if(o) L.push({label:'Outfit '+(i+1),sub:outfitTxt(o),right:JSON.stringify(outfitOf(st))===JSON.stringify(o)?'Wearing':'Wear',pv:o,fn:()=>{ Object.assign(P.style,o); P.style=styleClean(P.style); SHOPUI.want=styleWith(); $('menuS').textContent='Wearing outfit '+(i+1); blip(880,.05,'sine',.05); }});
          else L.push({label:'Outfit '+(i+1),sub:'Empty · save what you have on',right:'Save',fn:()=>{ FS()[i]=outfitOf(P.style); $('menuS').textContent='Saved as outfit '+(i+1); uiSnd('buy'); }}); }
        if(F.some(Boolean)) L.push({label:'Save over an outfit ›',sub:'Keep what you have on in a slot',right:'',fn:go('save')}); }
      else { L.push({label:'‹ Back',sub:'',right:'',fn:go('wear')}); for(let i=0;i<n;i++){ const o=F[i]; L.push({label:'Save in slot '+(i+1),sub:o?'Replaces: '+outfitTxt(o):'Empty',right:'Save',fn:()=>{ FS()[i]=outfitOf(P.style); go('wear')(); $('menuS').textContent='Saved as outfit '+(i+1); uiSnd('buy'); }}); } }
      return L; },
    onSel:it=>{ SHOPUI.want=styleWith(it&&it.pv||{}); },
    onClose:()=>{ const s=SHOPUI.save; if(s){ P.x=s.x; P.z=s.z; P.h=s.h; camA=P.h; } setWeapon(P.weapon); SHOPUI.fit=null; SHOPUI.want=null; styleApply(); dev.g.position.set(P.x,pY(),P.z); camPull=1; if(ONL.on) opSave(true); } }); }

function lockerMenu(){ openMenu({title:'Gun locker',sub:'One box of ammo for every gun you own.',build:()=>{ const L=[{head:true,label:'Restock'}]; let tot=0;
  for(const row of GUNSHOP){ const k=row[0], ap=row[2], w=WEAPONS[k]; if(!w||!P.owned[k]||!w.give||!ap) continue; tot+=ap; L.push({label:w.name,sub:`+${w.give} · you have ${P.ammo[k]||0}`,right:money(ap),fn:()=>{ if(pay(ap)) P.ammo[k]=(P.ammo[k]||0)+w.give; }}); }
  if(!tot) L.push({label:'Nothing to restock',sub:'Buy guns at True North Arms.',dis:true});
  return L; }}); }

mod({
  update(dt){ homeDoorTick(dt); if(!ONL.on) { ONL.inside=null; return; }
    ONL.inside=P.mode==='foot'?homeIn():null; homeCars(dt);
    if(P.car&&P.car.oc!==undefined) homeCarSync(); },
  use(){ if(!ONL.on||P.zone) return false; const O=ONL.op, pp=playerPos();
    if(P.mode==='car'){ const G=homeG(), v=P.car; if(G&&!v.s.custom&&inShop(G,v.pos.x,v.pos.z)&&hyp(v.vx,v.vz)<1.5&&v.oc===undefined){ const why=keepWhy(v); if(why){ toast(why,'red'); return true; } garageStore(v); return true; } return false; }
    for(const S of SHOPS){ if(S.k!=='home'||S.mine) continue; if(hyp(S.fx-pp.x,S.fz-pp.z)<3.2){ homeBuyMenu(S.hi); return true; } }
    const S=ONL.inside, k=S&&S.k==='home'?homeSpot(S):null; if(k){ ({pc:laptopMenu,bed:bedUse,lock:lockerMenu,fridge:()=>homeFridge(S,'fridge'),bar:()=>homeFridge(S,'bar'),ward:()=>homeWardrobe(S)})[k](); return true; }
    return false; },
  hint(){ if(!ONL.on||P.zone) return null; const pp=playerPos();
    if(P.mode==='car'){ const G=homeG(), v=P.car; if(G&&v&&!v.s.custom&&inShop(G,v.pos.x,v.pos.z)){ if(v.oc!==undefined) return 'Home. Park it anywhere in here.'; { const why=keepWhy(v); if(why) return why; }
        return hyp(v.vx,v.vz)<1.5?btnK('use')+' keep this car in your garage':'Stop to keep this car'; } return null; }
    for(const S of SHOPS){ if(!S.lock) continue; const d=hyp(S.fx-pp.x,S.fz-pp.z); if(d>3.4) continue;
      if(S.k==='home'){ const H=HOMES[S.hi]; if(!S.mine) return btnK('use')+` ${H.nm} · for sale · ${money(H.price)}${onlRank()<H.r?' (rank '+H.r+')':''}`; if(WA.stars) return 'Lose the cops first. The door stays shut while they watch.'; }
      else if(!S.mine) return 'Private garage. Residents only.'; }
    const S=ONL.inside, k=S&&S.k==='home'?homeSpot(S):null; if(k) return btnK('use')+' '+{pc:'laptop · businesses, heists, the internet',bed:'sleep (heal, save)',lock:'gun locker',fridge:S.hi?'the fridge':'mini fridge',bar:'the bar',ward:'wardrobe · outfits'}[k];
    return null; }
});
// stolen cars you can keep: not emergency or job vehicles, nothing above your rank, and nothing flashy (buy those)
function keepWhy(v){ if(v.role==='cop'||v.role==='ems'||v.role==='fire'||v.heist||v.biz||v.s.armored||v.exOrder!==undefined) return "You can't keep that one.";
  const c=OCARS.find(c=>c.k===v.type); if(c&&c.r>onlRank()) return `You need rank ${c.r} to keep a ${carName(v.type)}.`;
  if(c&&c.p>=60000) return `Too flashy to keep a stolen one. Buy a ${carName(v.type)} from the dealer.`; return null; }
function garageStore(v){ const O=ONL.op, H=HOMES[O.home], L=O.cars.length;
  if(L<H.slots){ O.cars.push(Object.assign(carRec(v),{out:false})); v.oc=O.cars.length-1; v.mine=true; HM.gcars[v.oc]=v; if(!v.mods) v.mods={eng:0,arm:0}; onlRP(100,'Kept a car'); opSave(true); toast(`${carName(v.type)} is yours now. It'll wait in bay ${v.oc+1}.`,'green'); return; }
  openMenu({title:'Garage full',sub:`${H.slots} of ${H.slots} spaces used. Swap one out?`,build:()=>O.cars.map((c,i)=>({label:'Replace your '+carName(c.k),sub:c.out?'(it\'s out on the street)':'',right:'',dis:!!c.out,why:'Bring it home first.',fn:()=>{
    const old=HM.gcars[i]; if(old&&!old.removed&&!old.isPlayer) removeVehicle(old); O.cars[i]=Object.assign(carRec(v),{out:false}); v.oc=i; v.mine=true; HM.gcars[i]=v; if(!v.mods) v.mods={eng:0,arm:0}; opSave(true); toast(`${carName(v.type)} is in your garage.`,'green'); return false; }}))}); }
function homeMinimap(ctx,k,rot){ const pp=playerPos(), O=ONL.op;
  for(const S of SHOPS){ if(S.k!=='home') continue; if(Math.abs(S.fx-pp.x)>160||Math.abs(S.fz-pp.z)>160) continue; mapIcon(ctx,S.fx,S.fz,S.mine?'#2ec4b6':'#7c818c',S.mine?'⌂':'$',S.mine?8:6,rot,k); }
  O.cars.forEach((c,i)=>{ const v=HM.gcars[i]; if(c.out&&v&&!v.removed&&!v.isPlayer){ ctx.beginPath(); ctx.arc(v.pos.x,v.pos.z,4/k,0,TAU); ctx.fillStyle='#2ec4b6'; ctx.fill(); ctx.lineWidth=1.4/k; ctx.strokeStyle='#fff'; ctx.stroke(); } }); }
function homeBigmap(c,k){ for(const S of SHOPS){ if(S.k!=='home') continue; mapIcon(c,S.fx,S.fz,S.mine?'#2ec4b6':'#7c818c',S.mine?'⌂':'$',k>1.6?10:8,0,k); } }

// ---- businesses: start with a run-down laundromat, work up to a nightclub. Out front, a legit shop fills the safe; in the
// back, supplies turn into product while you play. Sell the product by driving it to buyers (other players can wreck the van).
// Manage each one from its back office (or the laptop at home): buy or steal supplies, upgrade, hire, collect the safe ----
const BIZ=[
  {id:'laundry',k:'laundry',nm:'Suds City Laundromat',r:1,price:8000,prod:'washed cash',unit:40,till:20,sup:1000,mins:24,veh:'van',sellT:300,col:'#e9e4da',
    d:'Wash, dry and fold out front. In the back room, dirty money comes out clean.'},
  {id:'carwash',k:'carwash',nm:'Shine Time Car Wash',r:5,price:45000,prod:'hot car parts',unit:110,till:45,sup:2700,mins:28,veh:'pickup',col:'#2a7fd4',
    d:'Hand wash and wax out front. Out back, stolen cars come apart for parts.'},
  {id:'print',k:'print',nm:'Six Print & Copy',r:10,price:110000,prod:'fake playoff tickets',unit:200,till:60,sup:5000,mins:32,veh:'van',col:'#2b2b2b',
    d:'Copies and posters out front. In the back, playoff tickets for a team that never makes the playoffs.'},
  {id:'club',k:'club',nm:'Neon Moose',r:16,price:300000,club:true,col:'#c56bff',
    d:'A real nightclub in Liberty Village. Keep it popular and the safe fills up. You never pay the cover again.'}];
const BUP={eq:{nm:'Equipment',d:'+35% production'},staff:{nm:'Staff',d:'+15% production, +20% front income'},sec:{nm:'Security',d:'Fewer raids, and smaller ones'},look:{nm:'Renovation',d:'+40% front income'},
  snd:{nm:'Sound system',d:'+20% income'},vip:{nm:'VIP lounge',d:'+20% income'},csec:{nm:'Door security',d:'Popularity drops slower'}};
const bizS=B=>B.club?SHOPS.find(S=>S.k==='club'&&S.nm===B.nm):SHOPS.find(S=>S.k===B.k)||null;
const bizUpCost=(B,lv)=>Math.round(B.price*[.12,.25,.45][lv]/100)*100;
const bizVal=(B,st)=>Math.round(st.stock*B.unit);
const bizRate=(B,st)=>100/(B.mins*60)*(1+.35*st.eq+.15*st.staff); // % stock a second
const bizTillMin=(B,st)=>B.club?st.pop*3.5*(1+.2*st.snd+.2*st.vip):B.till*(1+.4*st.look+.2*st.staff); // $ a minute into the safe
const bizTillCap=(B,st)=>B.club?30000:Math.round(bizTillMin(B,st)*45);
function bizLine(B){ const st=ONL.op.biz[B.id]; if(!st) return 'Not yours'; return B.club?`Popularity ${Math.round(st.pop)}% · safe ${money(Math.floor(st.till))}`:`Stock ${Math.floor(st.stock)}% (${money(bizVal(B,st))}) · supplies ${Math.floor(st.sup)}% · safe ${money(Math.floor(st.till))}`; }
function bizSummary(){ const O=ONL.op, own=BIZ.filter(B=>O.biz[B.id]); if(!own.length) return 'You don\'t own anything yet. Suds City on Queen West is for sale.';
  return own.map(B=>{ const st=O.biz[B.id]; return B.club?`${B.nm}: ${Math.round(st.pop)}% popular, ${money(Math.floor(st.till))} in the safe.`:`${B.nm}: ${Math.floor(st.stock)}% stock, ${Math.floor(st.sup)}% supplies, ${money(Math.floor(st.till))} in the safe.`; }).join(' '); }
const BZ={raidT:0,tip:{}};

// the back rooms: washers, a car wash tunnel, the presses. Each place also gets its back office (the spot you manage it from)
for(const B of BIZ){ const S=bizS(B); if(!S) continue; S.biz=B; if(!B.club) S.hide=()=>true;
  const hw=S.W/2, D=S.D, X=(u0,u1,v0,v1,y0,y1,col,coll,mat)=>lbox(S,u0,u1,v0,v1,y0,y1,mat?mat+'F':'innerF',col,coll);
  if(B.k==='laundry'){ for(let k=0;k<6;k++){ const v=2+k*1.25; X(-hw+.35,-hw+1.2,v,v+1.05,0,1,'#e8e8e8',true); X(-hw+1.19,-hw+1.22,v+.2,v+.85,.3,.85,'#2b3440'); }
    for(let k=0;k<4;k++){ const u=-1.2+k*1.3; X(u,u+1.15,D-1.2,D-.35,0,1.9,'#d8d8d8',true); X(u+.2,u+.95,D-1.22,D-1.19,.5,1.6,'#3a3f47'); }
    X(.5,2.6,4,5.6,0,.85,'#8a8178',.9); X(.45,2.65,3.95,5.65,.85,.9,'#cfc8bb'); X(hw-.8,hw-.35,1.6,3.2,0,1.1,'#7a1f24',true); S.off=toW(S,hw-1.4,D-1.6); }
  else if(B.k==='carwash'){ for(const s of [-1,1]){ for(const v of [5,8.5]){ X(s*3.4-.45,s*3.4+.45,v-.45,v+.45,0,2.6,'#2a7fd4',true); } X(s*4.2-.2,s*4.2+.2,3,11,2.9,3.2,'#c9ccd1'); }
    X(-4.4,4.4,3,3.4,3,3.3,'#c9ccd1'); X(-4.4,4.4,10.6,11,3,3.3,'#c9ccd1'); X(hw-2.6,hw-.4,11.5,D-.4,0,2.5,'#f2f2f2',true); X(hw-2.62,hw-.38,12.3,13.6,1,2,'#9fc4d6',false,'sglass'); S.off=toW(S,hw-1.5,10.6); }
  else if(B.k==='print'){ for(let k=0;k<3;k++){ const u=-hw+.6+k*2.6; X(u,u+1.8,D-2.6,D-.5,0,1.5,'#5a5f66',true); X(u+.2,u+1.6,D-2.7,D-2.6,1,1.3,'#c8102e'); }
    for(let k=0;k<5;k++) X(hw-1.4,hw-.5,2+k*.9,2.7+k*.9,0,.4+(k%3)*.25,'#f4efe2',.8); X(-2,1.5,3.5,4.4,0,1,'#2b2b2b',true); S.off=toW(S,hw-1.2,D-1.5); }
  else if(B.club){ S.off=toW(S,S.W/2-1.4,2.2); } }

function bizSt(B){ return ONL.op.biz[B.id]||null; }
function bizNew(B){ return B.club?{pop:60,till:0,snd:0,vip:0,csec:0}:{sup:50,stock:0,till:0,eq:0,staff:0,sec:0,look:0}; }
// the clock: production and the front-of-shop income run whenever you're playing online
function bizTick(dt){ const O=ONL.op;
  for(const B of BIZ){ const st=O.biz[B.id]; if(!st) continue;
    if(B.club){ st.pop=Math.max(0,st.pop-dt/(75+25*st.csec)); }
    else if(st.sup>0&&st.stock<100){ const d=Math.min(bizRate(B,st)*dt,st.sup,100-st.stock); st.stock+=d; st.sup-=d; if(st.stock>=100&&!BZ.tip[B.id]){ BZ.tip[B.id]=1; smsg('mari',`${B.nm} is full. Sell the ${B.prod} or it just sits there.`); } }
    if(st.stock<100) BZ.tip[B.id]=0;
    st.till=Math.min(bizTillCap(B,st),st.till+bizTillMin(B,st)*dt/60); }
  // raids: a rival crew hits a business with stock in it (less often with better security)
  BZ.raidT+=dt; if(BZ.raidT>60){ BZ.raidT=0; if(!ONL.act&&P.lock<=0&&WA.stars===0&&state==='play'){
    const L=BIZ.filter(B=>{ const st=O.biz[B.id]; return st&&!B.club&&st.stock>=30; }); if(L.length){ const B=pick(L), st=O.biz[B.id]; if(Math.random()<.055-.016*st.sec) raidStart(B); } } } }
const smsg=(id,t)=>{ if(hasPhone()) try{ HSPhone.receive(id,t); }catch(e){} else toast(t,''); };

// ---- buying, the office menu ----
function bizBuyMenu(B){ openMenu({title:B.nm,sub:B.d,build:()=>{ const rk=onlRank(), L=[{head:true,label:'For sale'}];
  if(rk<B.r) L.push({label:'Buy '+B.nm,sub:'Unlocks at rank '+B.r,right:'Rank '+B.r,dis:true,why:'Reach rank '+B.r+' first.'});
  else L.push({label:'Buy '+B.nm,sub:B.club?'Popularity, a safe that fills up, free entry for life':`Makes ${B.prod} in the back · a safe out front`,right:money(B.price),fn:()=>{
    if(!pay(B.price)) return; ONL.op.biz[B.id]=bizNew(B); onlRP(800,'New business'); opSave(true); banner(B.nm+' is yours',B.club?'Promote it to keep the crowd coming. Manage it from the office by the bar.':'It came with some supplies. Walk to the back office to manage it.','gold'); return false; }});
  return L; }}); }
function bizMenu(B,remote){ const S=bizS(B);
  openMenu({title:B.nm,sub:remote?'From the laptop. Collect the safe in person.':B.d,build:()=>{ const st=bizSt(B), L=[]; if(!st) return [{label:'Not yours',dis:true}];
    const busy=!!ONL.act, ups=B.club?['snd','vip','csec']:['eq','staff','sec','look'];
    L.push({head:true,label:'Right now'});
    if(B.club){ L.push({label:`Popularity: ${Math.round(st.pop)}%`,sub:`The safe fills with ${money(Math.round(bizTillMin(B,st)))} a minute at this crowd`,right:'',dis:true});
      L.push({label:'Promote: hand out flyers',sub:'Drive to four spots around town. +30% popularity',right:'›',dis:busy||st.pop>=98,why:busy?'Finish what you\'re doing first.':'It\'s already packed.',fn:()=>{ promoStart(B,'flyers'); return false; }});
      L.push({label:'Promote: kick out troublemakers',sub:'A crew is scaring off the line. +25% popularity',right:'›',dis:busy||st.pop>=98,why:busy?'Finish what you\'re doing first.':'It\'s already packed.',fn:()=>{ promoStart(B,'trouble'); return false; }}); }
    else { const val=bizVal(B,st), need=100-st.sup, cost=Math.round(B.sup*need/100/10)*10;
      L.push({label:`Stock: ${Math.floor(st.stock)}%`,sub:`${B.prod} worth ${money(val)}${netOn()&&HN().roster.size>1?' (+20% with other players around)':''}`,right:'Sell',dis:busy||st.stock<5,why:busy?'Finish what you\'re doing first.':'Nothing to sell yet.',fn:()=>{ sellStart(B); return false; }});
      L.push({label:`Supplies: ${Math.floor(st.sup)}%`,sub:need<1?'Full':`Buy the rest delivered`,right:need<1?'✓':money(cost),dis:need<1,why:'Supplies are full.',fn:()=>{ if(pay(cost)){ st.sup=100; opSoon(); $('menuS').textContent='Supplies delivered. Production is running.'; } }});
      L.push({label:'Steal supplies',sub:'Free. +50% supplies, if you can take them from the crew guarding them',right:'›',dis:busy||st.sup>=95,why:busy?'Finish what you\'re doing first.':'Supplies are nearly full.',fn:()=>{ supplyStart(B); return false; }}); }
    const here=!remote&&S&&inShop(S,P.x,P.z,1);
    L.push({label:`Safe: ${money(Math.floor(st.till))}`,sub:here?(B.club?'Takings from the door and the bar':'Takings from the front of the shop'):'Come to the office in person to collect it',right:here&&st.till>=1?'Collect':'',dis:!here||st.till<1,why:here?'The safe is empty.':'Collect it in person.',fn:()=>{ const n=Math.floor(st.till); st.till-=n; onlPay(n,'',Math.min(400,Math.round(n/50))); $('menuS').textContent='+'+money(n); }});
    L.push({head:true,label:'Upgrades'});
    for(const u of ups){ const lv=st[u]|0, U=BUP[u], c=lv<3?bizUpCost(B,lv):0;
      L.push({label:`${U.nm} ${'●'.repeat(lv)}${'○'.repeat(3-lv)}`,sub:U.d,right:lv>=3?'Max':money(c),dis:lv>=3,why:'Fully upgraded.',fn:()=>{ if(pay(c)){ st[u]=lv+1; onlRP(150,'Upgrade'); opSave(true); $('menuS').textContent=U.nm+' upgraded.'; } }}); }
    return L; }}); }

// ---- selling: load the van, drive the product to one to three buyers before time runs out ----
const SDROP=[]; for(let i=-6;i<7;i++) for(let j=-5;j<3;j++){ if((i+j)%2) continue; SDROP.push({x:i*80+40,z:j*80}); } // the middle of a street, between two corners
function sellStart(B){ const st=bizSt(B), S=bizS(B); if(!st||!S||st.stock<5) return;
  const ride=B.veh==='pickup'?'pickup':'van';
  const n=st.stock<=40?1:st.stock<=75?2:3, val=bizVal(B,st), share=st.stock, boost=netOn()&&HN().roster.size>1?1.2:1;
  const far=SDROP.filter(p=>{ const d=hyp(p.x-S.fx,p.z-S.fz); return d>250&&d<650; }), drops=[]; while(drops.length<n&&far.length){ drops.push(far.splice(Math.random()*far.length|0,1)[0]); }
  { let x=S.fx, z=S.fz; for(let i=0;i<drops.length;i++){ let b=i; for(let j=i+1;j<drops.length;j++) if(hyp(drops[j].x-x,drops[j].z-z)<hyp(drops[b].x-x,drops[b].z-z)) b=j; const q=drops[i]; drops[i]=drops[b]; drops[b]=q; x=drops[i].x; z=drops[i].z; } } // the nearest buyer first, then the next nearest
  const cw=nearRoad(S.fx+S.n[0]*6,S.fz+S.n[1]*6), v=newVehicle(B.veh,B.col,'parked',cw.x,cw.z,Math.atan2(S.a[0],S.a[1])); v.mods={eng:0,arm:0}; v.biz=true;
  st.stock=0;
  const sT=B.sellT||600, A={kind:'sell',nm:'Selling '+B.prod,t:sT,got:0,val:val*boost,drops,di:0,v,in:false,
    tick(dt){ this.t-=dt; const v=this.v;
      if(!v||v.removed||v.wrecked||v.exploded){ return this.fail(`The ${ride} is wrecked. The rest of the ${B.prod} is gone.`); }
      if(this.t<=0) return this.fail('Too slow. The buyers walked.');
      if(!this.in&&P.car===v){ this.in=true; cargoOn(v,B.prod,Math.round(this.val*.25/100)*100||1000); }
      const D=this.drops[this.di];
      if(P.car!==v){ mkFree(this.m); this.m=null; this.obj=`Get in the ${ride} with the ${B.prod} · ${mmss2(this.t)}`; this.tgt=v.pos; return; }
      if(!this.m) this.m=mk('#2ec4b6'); mkAt(this.m,D.x,D.z,5,10);
      this.obj=`Deliver the ${B.prod}: buyer ${this.di+1} of ${this.drops.length} · ${mmss2(this.t)}`; this.tgt=D;
      if(inMk(D.x,D.z,6,true)){ const part=this.di>=this.drops.length-1?Math.round(this.val-this.got):Math.round(this.val/this.drops.length); this.got+=part; onlPay(part); toast(`+${money(part)} · buyer ${this.di+1} paid`,'green');
        if(Math.random()<.25) addStars(2,'A neighbour called it in'); this.di++;
        if(this.di>=this.drops.length) return this.win(); } },
    win(){ ONL.op.st.sales++; onlRP(250+Math.round(this.got/40),'Sale'); banner('Sold',`${money(this.got)} for the ${B.prod}.`,'gold'); cargoOff(false); this.v.biz=false; actEnd(); },
    fail(why){ banner('Sale failed',why+(this.got?` You kept ${money(this.got)}.`:''),'red'); cargoOff(this.v&&(this.v.wrecked||this.v.exploded)); actEnd(); },
    abort(){ this.fail('You called it off.'); },
    clean(){ mkFree(this.m); },
    mm(ctx,k){ const D=this.drops[this.di]; if(D){ ctx.beginPath(); ctx.arc(D.x,D.z,6/k,0,TAU); ctx.fillStyle='#2ec4b6'; ctx.fill(); } if(this.v&&P.car!==this.v){ ctx.beginPath(); ctx.arc(this.v.pos.x,this.v.pos.z,5/k,0,TAU); ctx.fillStyle='#2ec4b6'; ctx.fill(); } } };
  if(!actStart(A)){ st.stock=share; removeVehicle(v); return; }
  closeMenu(); setWaypoint(v.pos.x,v.pos.z,true); banner('Sell: '+B.prod,`The ${ride} is out front at ${B.nm}. ${drops.length} buyer${drops.length>1?'s':''}, ${sT/60} minutes. Other players can wreck it.`,'gold'); opSave(); }

// ---- stealing supplies: a crew is sitting on a truckload. Take the van, bring it home ----
const SUPSPOT=[{x:-470,z:-120},{x:300,z:-245},{x:470,z:120},{x:-200,z:-395},{x:150,z:-470},{x:-500,z:180},{x:560,z:-150}];
function supplyStart(B){ const S=bizS(B); if(!S) return; const spots=SUPSPOT.filter(p=>hyp(p.x-S.fx,p.z-S.fz)>200), p=pick(spots.length?spots:SUPSPOT), R=nearRoad(p.x,p.z);
  const A={kind:'supply',nm:'Supply run',t:900,v:null,gs:[],B,
    tick(dt){ this.t-=dt; if(this.t<=0) return this.fail('The crew moved the truck.');
      const pp=playerPos(), d=hyp(R.x-pp.x,R.z-pp.z);
      if(!this.v&&d<170){ this.v=newVehicle('van','#7d6b55','parked',R.x,R.z,Math.random()*TAU); this.v.mods={eng:0,arm:0};
        for(let k=0;k<3;k++){ const a=k/3*TAU; const g=gSpawn(R.x+Math.sin(a)*6,R.z+Math.cos(a)*6,a,{r:26}); if(g) this.gs.push(g); } }
      gTick(this.gs); const v=this.v;
      if(v&&(v.wrecked||v.exploded||v.removed)) return this.fail('The supplies went up with the van.');
      if(!v||P.car!==v){ this.obj=v?`Take the supply van${gLeft(this.gs)?` · ${gLeft(this.gs)} ${gLeft(this.gs)===1?'guard':'guards'}`:''} · ${mmss2(this.t)}`:`Find the supply van · ${mmss2(this.t)}`; this.tgt=v?v.pos:R; mkFree(this.m); this.m=null; return; }
      if(!this.m) this.m=mk('#2ec4b6'); const W=toW(S,0,-6); mkAt(this.m,W[0],W[1],5,10);
      this.obj=`Drive the supplies to ${B.nm}${WA.stars?' (lose the cops first)':''}`; this.tgt={x:W[0],z:W[1]};
      if(!WA.stars&&inMk(W[0],W[1],7,true)){ const st=bizSt(B); st.sup=Math.min(100,st.sup+50); onlPay(0,'',400); banner('Supplies in',`+50% supplies at ${B.nm}. Production is running.`,'gold'); v.mods=null; v.role='abandoned'; actEnd(); } },
    fail(why){ banner('Supply run failed',why,'red'); actEnd(); }, abort(){ this.fail('You called it off.'); },
    clean(){ mkFree(this.m); gClear(this.gs); },
    mm(ctx,k){ gDots(ctx,k,this.gs); if(!this.v||P.car!==this.v){ ctx.beginPath(); ctx.arc(R.x,R.z,7/k,0,TAU); ctx.lineWidth=2/k; ctx.strokeStyle='#2ec4b6'; ctx.stroke(); } } };
  if(!actStart(A)) return; closeMenu(); setWaypoint(R.x,R.z,true); banner('Supply run','A crew is sitting on a van full of supplies. Marked on your map. Take it.','gold'); }

// ---- raids: a rival crew hits your place. Get there and fight them off, or lose stock ----
function raidStart(B){ const S=bizS(B); if(!S) return; const st=bizSt(B), n=4+(st.sec<2?1:0)-(st.sec>=3?1:0);
  smsg('mari',`Boss! A crew is hitting ${B.nm}. Get over there!`);
  const A={kind:'raid',nm:'Defend '+B.nm,t:180,gs:[],sp:false,B,
    tick(dt){ this.t-=dt; const d=hyp(S.fx-playerPos().x,S.fz-playerPos().z);
      if(!this.sp&&d<110){ this.sp=true; for(let k=0;k<n;k++){ const w=toW(S,(k-n/2)*1.6,-4-(k%2)*2); const g=gSpawn(w[0],w[1],S.h+Math.PI,{chase:true}); if(g) this.gs.push(g); } }
      if(this.sp&&!gLeft(this.gs)){ onlPay(800,'Raid stopped',500); banner('Raid stopped',`${B.nm} is safe. The crew dropped some cash: +${money(800)}.`,'gold'); return actEnd(); }
      if(this.t<=0){ const lost=Math.round(st.stock*.3); st.stock-=lost; st.sup=Math.max(0,st.sup*.8); banner('Raid',`They cleaned out ${lost}% of the ${B.prod} at ${B.nm}. Better security helps.`,'red'); opSave(); return actEnd(); }
      this.obj=this.sp?`Fight off the crew at ${B.nm}: ${gLeft(this.gs)} left · ${mmss2(this.t)}`:`Get to ${B.nm} before the crew cleans it out · ${mmss2(this.t)}`; this.tgt=(this.sp&&gLeft(this.gs)<=2&&gNear(this.gs))||{x:S.fx,z:S.fz}; },
    abort(){ const lost=Math.round(st.stock*.3); st.stock-=lost; banner('Raid','You stayed away. They took '+lost+'% of the stock.','red'); },
    clean(){ gClear(this.gs); }, mm(ctx,k){ gDots(ctx,k,this.gs); } };
  if(!actStart(A)) return; setWaypoint(S.fx,S.fz,true); banner('Raid!',`A crew is hitting ${B.nm}. You have 3 minutes to get there.`,'red'); }

// ---- nightclub promotions ----
function promoStart(B,kind){ const S=bizS(B), st=bizSt(B); if(!S||!st) return;
  if(kind==='flyers'){ const pts=SDROP.filter(p=>hyp(p.x-S.fx,p.z-S.fz)<420).sort(()=>Math.random()-.5).slice(0,4);
    const A={kind:'promo',nm:'Flyers',t:300,pts,i:0,
      tick(dt){ this.t-=dt; if(this.t<=0) return this.fail('Too slow. The night\'s over.'); const p=this.pts[this.i]; if(!this.m) this.m=mk('#c56bff'); mkAt(this.m,p.x,p.z,5,10);
        this.obj=`Hand out flyers: spot ${this.i+1} of ${this.pts.length} · ${mmss2(this.t)}`; this.tgt=p;
        if(inMk(p.x,p.z,6,true)){ chime(); this.i++; if(this.i>=this.pts.length){ st.pop=Math.min(100,st.pop+30); onlPay(0,'',350); banner('Promoted',`${B.nm} is the place tonight: popularity ${Math.round(st.pop)}%.`,'gold'); actEnd(); } } },
      fail(why){ banner('Promotion failed',why,'red'); actEnd(); }, abort(){ this.fail('You called it off.'); }, clean(){ mkFree(this.m); },
      mm(ctx,k){ const p=this.pts[this.i]; if(p){ ctx.beginPath(); ctx.arc(p.x,p.z,6/k,0,TAU); ctx.fillStyle='#c56bff'; ctx.fill(); } } };
    if(actStart(A)){ closeMenu(); banner('Flyers','Four spots around town. Drive through each one. 5 minutes.','gold'); } return; }
  const A={kind:'promo',nm:'Troublemakers',gs:[],sp:false,t:240,
    tick(dt){ this.t-=dt; if(this.t<=0) return this.fail('They scared the whole line off.'); const d=hyp(S.fx-playerPos().x,S.fz-playerPos().z);
      if(!this.sp&&d<110){ this.sp=true; for(let k=0;k<4;k++){ const w=toW(S,-6+k*1.8,-5); const g=gSpawn(w[0],w[1],S.h,{chase:false,r:30}); if(g) this.gs.push(g); } }
      if(this.sp) gTick(this.gs);
      if(this.sp&&!gLeft(this.gs)){ st.pop=Math.min(100,st.pop+25); onlPay(0,'',350); banner('Door\'s clear',`The line is back: popularity ${Math.round(st.pop)}%.`,'gold'); return actEnd(); }
      this.obj=this.sp?`Deal with the troublemakers at ${B.nm}: ${gLeft(this.gs)} left`:`Get to ${B.nm} · ${mmss2(this.t)}`; this.tgt=(this.sp&&gLeft(this.gs)<=2&&gNear(this.gs))||{x:S.fx,z:S.fz}; },
    fail(why){ banner('Promotion failed',why,'red'); actEnd(); }, abort(){ this.fail('You called it off.'); }, clean(){ gClear(this.gs); }, mm(ctx,k){ gDots(ctx,k,this.gs); } };
  if(actStart(A)){ closeMenu(); setWaypoint(S.fx,S.fz,true); banner('Troublemakers','A crew is hassling the line outside '+B.nm+'. Go make them leave.','gold'); } }

// where you buy it: the shop door, or (the club, where the bouncer has the door) a For Sale board out front
const bizBuyAt=(B,S)=>B.club?(S.sale||(S.sale=toW(S,-S.W/2+1,-2.5))):[S.fx,S.fz];
// the nightclub's For Sale board out front (the bouncer has the door): shown online until you own the place
{ const C=BIZ.find(B=>B.club), S=C&&bizS(C); if(S){ const p=bizBuyAt(C,S), g=new THREE.Group();
  const post=new THREE.Mesh(new THREE.BoxGeometry(.12,1.5,.12),lam('#2b2b2b')); post.position.y=.75; g.add(post);
  const bd=new THREE.Mesh(new THREE.BoxGeometry(1.4,.9,.06),new THREE.MeshBasicMaterial({map:canvasTex(256,164,x=>{ x.fillStyle='#c8102e'; x.fillRect(0,0,256,164); x.strokeStyle='#fff'; x.lineWidth=6; x.strokeRect(8,8,240,148);
    x.fillStyle='#fff'; x.textAlign='center'; x.font='bold 46px Archivo, Arial, sans-serif'; x.fillText('FOR SALE',128,70); x.font='bold 26px Archivo, Arial, sans-serif'; x.fillText(C.nm,128,108); x.fillText(money(C.price),128,140); })}));
  bd.position.y=1.85; g.add(bd); g.position.set(p[0],0,p[1]); g.rotation.y=S.h; g.visible=false; scene.add(g); S.saleG=g; } }
function bizLocks(){ const O=ONL.op; for(const B of BIZ){ const S=bizS(B); if(S) S.mine=!!(ONL.on&&O&&O.biz[B.id]); } }
mod({
  update(dt){ if(!ONL.on) return; bizTick(dt); bizLocks();
    const C=BIZ.find(B=>B.club), S=C&&bizS(C); if(S&&S.mine&&hyp(S.fx-playerPos().x,S.fz-playerPos().z)<60) S.paid=true; if(S&&S.saleG) S.saleG.visible=!S.mine; },
  use(){ if(!ONL.on||P.mode!=='foot'||P.zone) return false;
    for(const B of BIZ){ const S=bizS(B); if(!S) continue; const bp=bizBuyAt(B,S);
      if(!S.mine&&hyp(bp[0]-P.x,bp[1]-P.z)<(B.club?2.6:3.2)){ bizBuyMenu(B); return true; }
      if(S.mine&&S.off&&hyp(S.off[0]-P.x,S.off[1]-P.z)<1.8){ bizMenu(B,false); return true; } }
    return false; },
  hint(){ if(!ONL.on||P.mode!=='foot'||P.zone) return null;
    for(const B of BIZ){ const S=bizS(B); if(!S) continue;
      const bp=bizBuyAt(B,S); if(!S.mine&&hyp(bp[0]-P.x,bp[1]-P.z)<(B.club?2.6:3.2)) return btnK('use')+` ${B.nm} · for sale · ${money(B.price)}${onlRank()<B.r?' (rank '+B.r+')':''}`;
      if(S.mine&&S.off&&hyp(S.off[0]-P.x,S.off[1]-P.z)<1.8) return btnK('use')+' back office · '+B.nm; }
    return null; }
});
function bizMinimap(ctx,k,rot){ const pp=playerPos(); for(const B of BIZ){ const S=bizS(B); if(!S||Math.abs(S.fx-pp.x)>160||Math.abs(S.fz-pp.z)>160) continue;
  if(B.club&&!S.mine) continue; mapIcon(ctx,S.fx,S.fz,S.mine?'#18a999':'#7c818c',S.mine?({laundry:'L',carwash:'W',print:'P',club:'♪'})[B.id]:'$',S.mine?8:6,rot,k); } }
function bizBigmap(c,k){ for(const B of BIZ){ const S=bizS(B); if(!S) continue; const bp=S.mine?[S.fx,S.fz]:bizBuyAt(B,S); mapIcon(c,bp[0],bp[1],S.mine?'#18a999':'#7c818c',S.mine?({laundry:'L',carwash:'W',print:'P',club:'♪'})[B.id]:'$',k>1.6?10:8,0,k); } }

// ---- car exports: Dockside Exports at the Port Lands wants three cars at a time (standard, mid-range, top range).
// They spot a car (parked 220-900 m from the docks): steal that one and get it to the docks in one piece.
// Clean cars pay more. Top-range deliveries show up on other players' maps ----
const EXDOCK={x:545,z:186,r:9};
const EXTIER=[{n:'Standard',ks:['hatch','sedan','van','bike'],pay:{hatch:2000,sedan:2400,van:2800,bike:2200},r:EXR,rp:250},
  {n:'Mid-range',ks:['suv','pickup','offroad','muscle'],pay:{suv:4400,pickup:4000,offroad:5200,muscle:6000},r:5,rp:450},
  {n:'Top range',ks:['sports','sportbike','super'],pay:{sports:9000,sportbike:7500,super:16000},r:9,rp:800}];
const EX={cars:[],gs:[[],[],[]],tipT:0};
// the yard: a crane over the drop, stacks of containers round the edge, a sign
{ const X=EXDOCK.x, Z=EXDOCK.z;
  for(const s of [-1,1]) pbox(X+s*8,0,Z,1,14,1,'#e3b23c',null,14); pbox(X,13,Z,17,1.4,1.6,'#e3b23c'); pbox(X+2,10.4,Z,2.2,2.4,2.2,'#2b2f36');
  const C=['#c8102e','#0f6e8c','#e3b23c','#2f6b3a','#8c8f94','#d1621f'];
  for(let k=0;k<4;k++){ pbox(X-13,k%2?2.6:0,Z-8+k*2.7,6,2.6,2.5,C[k%6],null,2.6+(k%2?2.6:0)); pbox(X+13,0,Z-8+k*2.7,6,2.6,2.5,C[(k+3)%6],null,2.6); }
  pbox(X,0,Z-10.5,9,3.2,.25,'#15161a'); pbox(X,3.2,Z-10.6,8.6,.9,.1,'#ffc23d','neon'); }
const exOK=()=>ONL.on&&onlRank()>=EXR;
function exOrders(){ const O=ONL.op, E=O.ex; if(!Array.isArray(E.o)||E.o.length!==3) E.o=[null,null,null];
  E.o.forEach((o,i)=>{ if(!o||(o.done&&O.play>=o.at)){ const T=EXTIER[i], k=pick(T.ks.filter(k=>SPEC[k])||T.ks); E.o[i]={k,pay:T.pay[k]||2000,done:false,at:0,sp:exSpot(i)}; exDrop(i); }
    else if(!o.done&&!EX.cars[i]&&parking.length&&(!parking.some(p=>hyp(p.x-o.sp.x,p.z-o.sp.z)<1)||exUsed(i,o.sp,true))) o.sp=exSpot(i); }); // an old save: that lot isn't there, or two orders share it
  return E.o; }
const exUsed=(i,p,before)=>ONL.op.ex.o.some((o,j)=>j!==i&&(!before||j<i)&&o&&!o.done&&o.sp&&hyp(o.sp.x-p.x,o.sp.z-p.z)<1); // another order's car is on that lot
function exSpot(i){ const ok=parking.filter(p=>{ const d=hyp(p.x-EXDOCK.x,p.z-EXDOCK.z); return d>220&&d<900&&!exUsed(i,p); }); const p=ok.length?pick(ok):{x:rnd(-450,300),z:rnd(-450,150)}; const R=nearRoad(p.x,p.z); return {x:+(ok.length?p.x:R.x).toFixed(1),z:+(ok.length?p.z:R.z).toFixed(1)}; }
function exDrop(i){ const v=EX.cars[i]; if(v&&!v.removed&&!v.isPlayer&&!v.exTaken) removeVehicle(v); EX.cars[i]=null; gClear(EX.gs[i]); }
// the car they spotted for you: parked where the order says, with company for the expensive ones
function exTick(dt){ if(!exOK()) return; const O=ONL.op, L=exOrders(), pp=playerPos();
  L.forEach((o,i)=>{ if(o.done||onlRank()<EXTIER[i].r) return; const d=hyp(o.sp.x-pp.x,o.sp.z-pp.z), v=EX.cars[i];
    if(!v&&d<180&&d>40&&SPEC[o.k]){ const ox=[0,6,-6].find(q=>!vehicles.some(w=>hyp(w.pos.x-o.sp.x-q,w.pos.z-o.sp.z)<5.5))||0; // beside whatever is parked there already
      const nv=newVehicle(o.k,pick(CARC),'parked',o.sp.x+ox,o.sp.z,Math.random()*TAU); nv.exOrder=i; nv.mods=null; EX.cars[i]=nv;
      if(i===2) for(let k=0;k<2;k++){ const a=k*Math.PI+.6; const g=gSpawn(o.sp.x+Math.sin(a)*5,o.sp.z+Math.cos(a)*5,a,{r:22}); if(g) EX.gs[i].push(g); } }
    if(v&&(v.removed||v.wrecked)){ EX.cars[i]=null; gClear(EX.gs[i]); }
    else if(v&&v.exTaken&&!v.isPlayer&&v.role==='traffic'){ v.exOrder=undefined; EX.cars[i]=null; if(ONL.cargo&&ONL.cargo.v===v) cargoOff(false); return; } // you left it somewhere and it got driven off: they'll spot another one
    if(v&&v.isPlayer&&!v.exTaken){ v.exTaken=true; if(i===1) addStars(1,'Car alarm'); if(i===2){ cargoOn(v,'a stolen '+carName(o.k),1500); } }
    else if(v&&!v.isPlayer&&!v.exTaken&&d>420){ removeVehicle(v); EX.cars[i]=null; gClear(EX.gs[i]); }
    if(EX.gs[i].length) gTick(EX.gs[i]); });
  // in a car the docks want: the drop opens. Stop in it with no cops on you
  const c=P.car, oi=c?exMatch(c):-1;
  if(oi>=0){ if(!EX.m) EX.m=mk('#ffc23d'); mkAt(EX.m,EXDOCK.x,EXDOCK.z,EXDOCK.r,16);
    if(!WA.stars&&inMk(EXDOCK.x,EXDOCK.z,EXDOCK.r,true)) exDeliver(c,oi); }
  else if(EX.m){ mkFree(EX.m); EX.m=null; } }
function exMatch(v){ if(!exOK()||!v||v.oc!==undefined||v.s.custom||v.role==='cop'||v.role==='ems'||v.role==='fire'||v.biz||v.heist) return -1; const L=ONL.op.ex.o; if(!Array.isArray(L)) return -1;
  for(let i=0;i<3;i++){ const o=L[i]; if(o&&!o.done&&v.exOrder===i&&EX.cars[i]===v&&onlRank()>=EXTIER[i].r) return i; } return -1; }
function exCond(v){ const hp=clamp(v.hp/v.s.hp,0,1), glass=v.s.bike?1:[0,1,4].reduce((a,f)=>a+(v.win[f]?1:0),0)/3, tires=1-clamp(v.flats||0,0,4)/4;
  return clamp(hp*.6+glass*.2+tires*.2,.35,1); }
function exDeliver(v,i){ const O=ONL.op, o=O.ex.o[i], T=EXTIER[i], k=exCond(v), pay=Math.round(o.pay*k/50)*50;
  if(ONL.cargo&&ONL.cargo.v===v) cargoOff(false);
  exitCar(true); v.vx=v.vz=0; v.exTaken=true; setTimeout(()=>{ if(!v.removed&&!v.isPlayer) removeVehicle(v); },1500);
  o.done=true; o.at=O.play+480; EX.cars[i]=null; gClear(EX.gs[i]); O.st.exports++; mkFree(EX.m); EX.m=null;
  onlPay(pay,'Export',T.rp); banner('Exported',`${carName(v.type)}: ${money(pay)}${k<.97?` (${Math.round(k*100)}% condition)`:' (mint condition)'}. A new ${T.n.toLowerCase()} order comes in 8 minutes.`,'gold'); opSave(true); }
function exObjective(){ if(!ONL.on) return null; const c=P.car, i=c?exMatch(c):-1; if(i<0) return null; const o=ONL.op.ex.o[i];
  return {t:WA.stars?`Lose the cops, then take the ${carName(o.k)} to Dockside Exports`:`Export order: take the ${carName(o.k)} to Dockside Exports at the Port Lands · ${money(o.pay)}`,tgt:EXDOCK}; }
function exMenu(){ const O=ONL.op, rk=onlRank(); if(rk<EXR) return [{label:'Car exports unlock at rank '+EXR,dis:true}];
  const L=exOrders(); return L.map((o,i)=>{ const T=EXTIER[i];
    if(rk<T.r) return {label:T.n+': unlocks at rank '+T.r,dis:true};
    if(o.done) return {label:T.n+': delivered',sub:'New order in '+mmss2(o.at-O.play),dis:true};
    return {label:`${T.n}: ${carName(o.k)} · ${money(o.pay)}`,sub:i===2?'Spotted with two guards. Others will see you driving it.':i===1?'Spotted with an alarm on it (1 star).':'Spotted on a quiet street.',fn:()=>{ setWaypoint(o.sp.x,o.sp.z,true); toast('Waypoint: the '+carName(o.k)+' they spotted. Only that one will do.','gold'); }}; }); }
function exMinimap(ctx,k,rot){ if(!exOK()) return; const O=ONL.op, L=O.ex.o; if(!Array.isArray(L)) return; const pp=playerPos();
  if(Math.abs(EXDOCK.x-pp.x)<170&&Math.abs(EXDOCK.z-pp.z)<170) mapIcon(ctx,EXDOCK.x,EXDOCK.z,'#ffc23d','X',7,rot,k);
  L.forEach((o,i)=>{ if(!o||o.done||onlRank()<EXTIER[i].r) return; const v=EX.cars[i]; const x=v&&!v.removed?v.pos.x:o.sp.x, z=v&&!v.removed?v.pos.z:o.sp.z;
    if(v&&v.isPlayer) return; ctx.beginPath(); ctx.arc(x,z,4.5/k,0,TAU); ctx.fillStyle='#ffc23d'; ctx.fill(); ctx.lineWidth=1.4/k; ctx.strokeStyle='#15161a'; ctx.stroke(); }); }
function exBigmap(c,k){ if(!exOK()) return; mapIcon(c,EXDOCK.x,EXDOCK.z,'#ffc23d','X',k>1.6?10:8,0,k); const L=ONL.op.ex.o; if(!Array.isArray(L)) return;
  L.forEach((o,i)=>{ if(!o||o.done||onlRank()<EXTIER[i].r) return; mapIcon(c,o.sp.x,o.sp.z,'#ffc23d','$',k>1.6?8:6,0,k); }); }
mod({ // the pause screen's "Call off" button while you're on a job online
  mission(){ return ONL.on&&ONL.act?{name:ONL.act.nm,quitName:'Call off: '+ONL.act.nm,quit(){ actAbort('Called off.'); }}:null; } });
mod({ update(dt){ if(ONL.on) exTick(dt); } });

// the Online screen's "My property": your home, your businesses (manage one from here; its safe you collect in person)
function onlPropMenu(){ openMenu({title:'My property',sub:'Your safehouse and businesses. Manage a business from here, but collect its safe in person.',build:()=>{ const O=ONL.op, L=[{head:true,label:'Safehouse'}], H=homeS();
  if(H) L.push({label:HOMES[O.home].nm,sub:'Waypoint to your front door',right:'Go',fn:()=>{ setWaypoint(H.fx,H.fz,true); toast('Waypoint: home.','gold'); return false; }});
  else HOMES.forEach((h,i)=>{ const S=homeS(i); if(S) L.push({label:h.nm+' · '+money(h.price),sub:onlRank()<h.r?'Unlocks at rank '+h.r:h.d,right:'Go',fn:()=>{ setWaypoint(S.fx,S.fz,true); toast('Waypoint: '+h.nm+'. Walk up to the door to buy it.','gold'); return false; }}); });
  L.push({head:true,label:'Businesses'});
  for(const B of BIZ){ const S=bizS(B); if(!S) continue; const st=O.biz[B.id];
    if(st) L.push({label:B.nm,sub:bizLine(B),right:'Manage',fn:()=>{ setTimeout(()=>bizMenu(B,true),0); return false; }});
    else L.push({label:B.nm+' · '+money(B.price),sub:onlRank()<B.r?'Unlocks at rank '+B.r:'For sale',right:'Go',fn:()=>{ const bp=bizBuyAt(B,S); setWaypoint(bp[0],bp[1],true); toast('Waypoint: '+B.nm+'.','gold'); return false; }}); }
  return L; }}); }
