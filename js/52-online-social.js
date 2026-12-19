// Heat Six · Online social: text chat, voice chat, and the rewards for ranking up.
// ================= talking to the other players, and reasons to rank up =================
// Text chat: Y (or Enter) opens a line to type in. On a controller, hold View for quick phrases and an on-screen keyboard.
// Messages travel through HSNet like everything else (the host passes them on). Rude words are starred out on your own screen.
// Voice chat: off until you turn it on (Online menu → Chat and voice, or Settings → Sound), and only then does the game ask for
// the microphone. Everyone with voice on calls everyone else directly (PeerJS media calls, one per pair: the player with the
// lower number makes the call), and each voice comes from where that player is in the city: louder close by, panned left or right.
// Rank rewards: titles and name-tag styles the others see, perks that work in the shops and on payouts, cash and cars at
// milestones, and a daily bonus that grows with your rank. Saved in ONL.op.oc; older characters get what they've already earned.

const OCMAX=140, OCHIST=50, OCNEAR=12, OCFAR=85, OCGOTK='heatsix-online-rewards';
const OCQP=['Nice!','Follow me','Need a ride?','GG','On my way','Help!','Race?','Thanks!','Wait for me','Over here!','Heist?','Sorry!'];
const OCX={open:false,sendT:[],recv:new Map(),prof:new Map(),muteC:new Set(),muteV:new Set(),tip:false,hold:null,inPad:false,camPend:false,cam0:null,
  box:null,log:null,inw:null,inp:null,cnt:null,vl:null,qc:null,osk:null,help:null,vlK:'',fadeI:0,sv:null,rwO:null,lad:null,unl0:null,dT:0,dChk:0,rkT:0,kChat:'KeyY',kTalk:'KeyV'};
const ocSet=(k,d)=>SETT[k]==null?d:SETT[k];
const ocNm=id=>{ const p=netPl(id); return p?p.name:'Someone'; };
const ocKey=id=>{ const p=netPl(id); return p?String(p.name).toLowerCase():'#'+id; };
const ocKN=id=>keyName(BIND.kb[id]);
const ocKbd=id=>'<kbd>'+nesc(ocKN(id))+'</kbd>';
function ocDay(off){ const t=new Date(Date.now()+(off||0)*864e5); return t.getFullYear()+'-'+(t.getMonth()+1)+'-'+t.getDate(); }
function ocClean(t){ return String(t==null?'':t).replace(/[\u0000-\u001f\u007f\u2028\u2029]/g,' ').replace(/\s+/g,' ').trim().slice(0,OCMAX); }

// ---- the rude-word filter: the list is stored scrambled (ROT13) so the file doesn't read like a wall of swearing ----
const OCRUDE=(()=>{ const r13=s=>s.replace(/[a-z]/g,c=>String.fromCharCode((c.charCodeAt(0)-84)%26+97));
  const LK={a:'a@4',b:'b8',e:'e3',g:'g9',i:'i1!|',l:'l1|',o:'o0',s:'s5$',t:'t7',z:'z2'}, esc=s=>s.replace(/[\\\]\-^]/g,'\\$&');
  const part=w=>[...w].map(c=>'['+esc(LK[c]||c)+']+').join('[._*\\-]{0,2}');
  const some='shpx nffubyr ohyyfuvg qhzonff wnpxnff snttbg zbgureshpx'.split(' ').map(r13);
  const whole='fuvg ovgpu phag qvpx pbpx chffl nff onfgneq fyhg juber snt ergneq gjng jnaxre cevpx cvff qbhpur encr xlf avttre avttn'.split(' ').map(r13);
  try{ return {p:new RegExp('(?:'+some.map(part).join('|')+')[a-z]*','gi'),
    w:new RegExp('(^|[^a-z0-9@$])((?:'+whole.map(part).join('|')+')(?:s|es|ed|er|ers|ing|in|head|heads|face|hole|holes|ty|bag)?)(?![a-z0-9])','gi')}; }catch(e){ return null; } })();
function ocRude(t){ if(!OCRUDE||!ocSet('ocFilter',true)) return t; const star=w=>w[0]+'*'.repeat(Math.max(1,w.length-1));
  return t.replace(OCRUDE.p,m=>star(m)).replace(OCRUDE.w,(m,a,w)=>a+star(w)); }

// ================= rank rewards =================
// [id, rank, name] titles · [id, rank, name, what it looks like] name-tag styles · [rank, name] chat badges
const OCTT=[['t0',1,'New in the Six'],['t1',3,'Corner Regular'],['t2',6,'Side Hustler'],['t3',10,'Block Captain'],['t4',14,'Night Shift'],['t5',18,'Made in the Six'],
  ['t6',25,'Bay Street Shark'],['t7',30,'Don Valley Legend'],['t8',40,'Lakeshore Royalty'],['t9',50,'The Big Smoke'],['t10',60,'Untouchable'],['t11',70,'Six Kingpin'],['t12',90,'Hall of Famer'],['t13',100,'Heat Six Legend']];
const OCTS=[['plain',1,'Plain','Your colour, nothing else.'],['steel',7,'Steel','A brushed-steel frame around your name.'],['neon',15,'Neon','A glowing tube that hums at night.'],
  ['gold',20,'Gold','Gold leaf, all the way round.'],['flame',30,'Flame','Fire licking along the bottom of your name.'],['crown',45,'Crown','Gold, with a crown on top.'],
  ['aurora',65,'Aurora','Northern lights that never sit still.'],['legend',100,'Legend','Every colour at once, and the crown.']];
const OCBADGE=[[1,'Bronze'],[10,'Silver'],[25,'Gold'],[50,'Platinum'],[75,'Diamond']];
// perks: [rank, amount] (the daily bonus: [rank, cash, RP])
const OCPERK={disc:[[8,3],[22,6],[38,10],[60,15]],heist:[[12,5],[35,10],[55,15]],sale:[[17,5],[45,10]],arm:[[9,25],[27,50]],crew:[[4,5],[32,10]],
  daily:[[1,1000,250],[10,2500,500],[20,5000,800],[35,8000,1200],[50,12000,1800],[75,18000,2500],[100,25000,3500]]};
const ocPerkF=(k,v)=>k==='disc'?v+'% off':k==='arm'?v+'% armour':k==='crew'?'+'+v+'% RP':'+'+v+'%';
const OCPERKN={disc:['Shop discount','% off','Off everything you buy online: guns, ammo, cars, homes, businesses, upgrades, food and clothes.'],
  heist:['Heist bonus','% extra','Added on top of every heist take and every crew cut you get.'],sale:['Sales bonus','% extra','Added on top of every business sale and car export.'],
  arm:['Spawn armour','% vest','You come back from the hospital (or the cells) already wearing a vest.'],crew:['Crew bonus','% more RP','More RP for everything while other players are in your game.']};
// one-off gifts: cash, or a car (delivered to your garage)
const OCGIFT=[{id:'c5',r:5,cash:2500},{id:'c10',r:10,cash:7500},{id:'c20',r:20,cash:15000},{id:'c30',r:30,cash:30000},{id:'c50',r:50,cash:75000},{id:'c75',r:75,cash:150000},{id:'c100',r:100,cash:300000},
  {id:'v13',r:13,nm:'Gold Brawler',car:{k:'muscle',c:'#c9a227',e:1,a:0,bt:0,ti:0,n:''},d:'A Don Valley Brawler in rank gold, with a stage 1 tune'},
  {id:'v24',r:24,nm:'Midnight GT',car:{k:'sports',c:'#141414',e:2,a:0,bt:0,ti:1,n:'#c56bff'},d:'A matte black Lakeshore GT: stage 2, tinted, purple underglow'},
  {id:'v40',r:40,nm:'Pearl Borealis',car:{k:'super',c:'#ece6d8',e:2,a:1,bt:1,ti:0,n:''},d:'A pearl Borealis V12: stage 2, armour plating, bulletproof tires'},
  {id:'v60',r:60,nm:'Night Vault',car:{k:'armored',c:'#1b1d22',e:1,a:3,bt:1,ti:1,n:''},d:'A midnight Vaultline Armoured: full plating, stage 1, tinted'},
  {id:'v80',r:80,nm:'Legend V12',car:{k:'super',c:'#c9a227',e:3,a:3,bt:1,ti:1,n:'#ffc23d'},d:'A gold Borealis V12 with everything: stage 3, full plating, bulletproof tires, tint, gold underglow'}];
const ocTier=(L,r)=>{ let v=null; for(const e of L) if(r>=e[0]) v=e; return v; };
const ocPerkV=k=>{ if(!ONL.on) return 0; const e=ocTier(OCPERK[k],onlRank()); return e?e[1]:0; };
const ocBadge=r=>{ let i=0; OCBADGE.forEach((b,j)=>{ if(r>=b[0]) i=j; }); return [i,OCBADGE[i][1]]; };
// this character's rewards (ONL.op.oc). A character from before rank rewards gets one now: whatever its rank already earned is waiting to be claimed
function ocS(){ const O=ONL.op; if(!O) return null; let S=O.oc;
  if(!S||typeof S!=='object'){ S=O.oc={v:1,hr:rankOf(+O.rp||0),got:{},tt:'',ts:'',day:'',streak:0,fj:'',fresh:1};
    try{ const k=JSON.parse(localStorage.getItem(OCGOTK)||'{}'), g=k&&O.cid?k[O.cid]:null; if(g&&typeof g==='object') for(const id in g) S.got[id]=1; }catch(e){} } // (claimed on this computer before)
  if(!S.got||typeof S.got!=='object') S.got={}; return S; }
function ocGotKeep(){ const O=ONL.op, S=ocS(); if(!O||!O.cid||!S) return; try{ const k=JSON.parse(localStorage.getItem(OCGOTK)||'{}')||{}; k[O.cid]=S.got; localStorage.setItem(OCGOTK,JSON.stringify(k)); }catch(e){} }
function ocPick(L,id){ const r=onlRank(); let best=L[0]; for(const t of L) if(t[1]<=r) best=t; if(id){ const c=L.find(t=>t[0]===id&&t[1]<=r); if(c) return c; } return best; }
const ocTitle=()=>{ const S=ocS(); return ocPick(OCTT,S&&S.tt); };
const ocStyle=()=>{ const S=ocS(); return ocPick(OCTS,S&&S.ts); };
// every reward on one ladder (the rank unlocks that were already in the game, too), sorted by rank
function ocLadder(){ if(OCX.lad) return OCX.lad; const L=[], pct=(k,e)=>OCPERKN[k][0]+': '+ocPerkF(k,e[1]);
  for(const t of OCTT) if(t[1]>1) L.push({r:t[1],k:'title',nm:'Title: '+t[2],sn:t[2]+' title',d:'Shown under your name to the other players. Pick it in Your look.'});
  for(const t of OCTS) if(t[1]>1) L.push({r:t[1],k:'tag',nm:'Name tag: '+t[2],sn:t[2]+' name tag',d:t[3]+' The other players see it over your head.'});
  for(const b of OCBADGE) if(b[0]>1) L.push({r:b[0],k:'badge',nm:b[1]+' chat badge',sn:b[1]+' chat badge',d:'Your rank, in '+b[1].toLowerCase()+', next to your name in the chat.'});
  for(const k in OCPERKN) for(const e of OCPERK[k]) L.push({r:e[0],k:'perk',nm:pct(k,e),sn:pct(k,e),d:OCPERKN[k][2]});
  for(const e of OCPERK.daily) if(e[0]>1) L.push({r:e[0],k:'perk',nm:'Daily bonus: '+money(e[1])+' + '+e[2].toLocaleString('en-CA')+' RP',sn:'Bigger daily bonus',d:'Paid once a day, the first time you play online. Every day in a row adds 10%, up to +60%.'});
  for(const g of OCGIFT) L.push(g.cash?{r:g.r,k:'cash',nm:money(g.cash)+' rank bonus',sn:money(g.cash)+' bonus',d:'Paid once, the moment you reach rank '+g.r+'.'}:{r:g.r,k:'car',nm:g.nm+' (free car)',sn:g.nm,d:g.d+'. It goes straight to your garage.'});
  try{ for(const u of (OCX.unl0?OCX.unl0():[])) if(u.r>1) L.push({r:u.r,k:'unlock',nm:u.nm,sn:u.nm,d:ocUnlWhat(u.nm)}); }catch(e){}
  const ord={unlock:0,cash:1,car:2,perk:3,title:4,tag:5,badge:6}; L.sort((a,b)=>a.r-b.r||ord[a.k]-ord[b.k]); return OCX.lad=L; }
// what each of the game's own rank unlocks is, in a line
function ocUnlWhat(nm){ const is=(L,f)=>L.some(x=>f(x)===nm);
  if(nm==='Body armour') return 'Body armour at the gun counter: it soaks up hits before your health does.';
  if(nm==='Car exports') return 'Steal the cars buyers ask for and ship them for cash (Online menu → Car exports).';
  if(is(Object.keys(WRANK),k=>WEAPONS[k]&&WEAPONS[k].name)) return 'A new gun for sale at the gun counter.';
  if(is(OCARS,c=>SPEC[c.k]?carName(c.k):'')) return 'For sale on Auto Trader 6ix (your laptop), delivered to your garage.';
  if(is(HOMES,h=>h.nm)) return 'A safehouse to buy, with a garage for your cars.';
  if(is(BIZ,b=>b.nm)) return 'A business to buy: it makes product while you play, then you sell it.';
  if(/^Heist: /.test(nm)) return 'A new heist from Rook (Online menu → Heists).';
  return 'Yours from this rank on.'; }
function ocDailyAmt(streak){ const e=ocTier(OCPERK.daily,onlRank()), k=1+.1*(Math.min(7,Math.max(1,streak))-1); return [Math.round(e[1]*k/50)*50,Math.round(e[2]*k/10)*10]; }
const ocFirstRP=()=>Math.min(4000,400+40*onlRank());
// the daily bonus: once a day, a little while after you start playing online
function ocDaily(){ const S=ocS(), d=ocDay(); if(!S||S.day===d) return; S.streak=S.day===ocDay(-1)?(S.streak|0)+1:1; S.day=d;
  const [c,rp]=ocDailyAmt(S.streak), nx=ocDailyAmt(S.streak+1)[0];
  onlPay(c,'Daily bonus',rp); opSave(true);
  celebrate({kick:'Daily bonus',title:S.streak>1?S.streak+' days in a row':'Welcome back',pay:c,rp,line:S.streak>=7?'A week straight: the bonus is at its biggest. Keep the streak going.':`Come back tomorrow: ${money(nx)}. Every day in a row is worth 10% more.`}); }
// the first job you finish each day is worth extra RP
const OCNOCREW=new Set(['Daily bonus','First job today','Rank bonus']);
const OCFIRST=new Set(['Heist','Heist cut','Prep done','Race','Deathmatch','Sale','Export','Robbery','Stopped a delivery','Raid stopped']);
function ocFirstJob(){ const S=ocS(), d=ocDay(); if(!S||S.fj===d) return; S.fj=d; const n=ocFirstRP();
  setTimeout(()=>{ if(!ONL.on) return; onlRP(n,'First job today'); toast('First job of the day: +'+n.toLocaleString('en-CA')+' RP','gold'); },1600); }
// cash and car gifts: why one can't be claimed right now ('' if it can), and claiming it
function ocClaimWhy(g){ const O=ONL.op; if(!g.car) return ''; if(!(O.home>=0)) return 'Buy a home first: the car goes to your garage.';
  if(O.cars.length>=HOMES[O.home].slots) return 'Your garage is full. Scrap a car on the laptop first.'; if(!SPEC[g.car.k]) return "That car isn't available."; return ''; }
function ocClaim(g){ const S=ocS(), O=ONL.op; if(!S||S.got[g.id]||onlRank()<g.r||ocClaimWhy(g)) return false;
  S.got[g.id]=1; ocGotKeep();
  if(g.cash) onlPay(g.cash,'Rank bonus'); else O.cars.push(Object.assign({},g.car,{out:false}));
  opSave(true); return true; }
const ocReady=()=>{ const S=ocS(), r=onlRank(); return S?OCGIFT.filter(g=>g.r<=r&&!S.got[g.id]):[]; };
// a new rank: pay out what it brings (a car waits if the garage can't take it), and tell the other players how you look now
function ocGrant(){ const S=ocS(), r=onlRank(); if(!S||r<=(S.hr|0)) return; const r0=S.hr|0; S.hr=r; let cash=0; const cars=[], wait=[];
  for(const g of OCGIFT){ if(g.r<=r0||g.r>r||S.got[g.id]) continue; if(ocClaim(g)){ if(g.cash) cash+=g.cash; else cars.push(g.nm); } else wait.push(g); }
  ocProfPush(); opSave(true);
  if(cash||cars.length) celebrate({kick:'Rank reward',title:'Rank '+r,pay:cash,line:(cars.length?cars.join(' and ')+' delivered to your garage. ':'')+'Everything you\'ve earned is on the Online menu, under Rank rewards.'});
  if(wait.length) setTimeout(()=>toast(wait.map(g=>g.nm||money(g.cash)).join(' and ')+(wait.length>1?' are':' is')+' waiting for you. '+ocClaimWhy(wait[0]),'gold'),7000); }
function ocWelcome(){ const S=ocS(); if(!S||!S.fresh) return; delete S.fresh; const n=ocReady().length; opSoon();
  if(n) banner('Rank rewards',`Your rank has already earned ${n} reward${n===1?'':'s'}. Claim ${n===1?'it':'them'} on the Online menu, under Rank rewards.`,'gold'); }

// ---- the Rank rewards menu ----
function ocPreview(){ const N=HN(), col=netOn()?netCol(N.me):NETPAL[0], T=ocTitle(), ST=ocStyle();
  return `<div class="ocprev"><div class="ntag ocs-${ST[0]}" style="--c:${col}"><b>${nesc(netOn()?ocNm(N.me):netMyName())}</b><span class="oct">${nesc(T[2])}</span><small>Rank ${onlRank()}</small><i><u></u></i></div><span>What the others see</span></div>`; }
function ocRwHead(){ if(!MENU.o||MENU.o!==OCX.rwO) return; let h=$('ocrwh'); if(!h){ h=document.createElement('div'); h.id='ocrwh'; $('menuS').after(h); } $('menu').classList.add('ocrw');
  const O=ONL.op, r=onlRank(), a=RPN(r), b=RPN(r+1), max=r>=100, k=max?1:clamp((O.rp-a)/(b-a),0,1), L=ocLadder(), n=L.filter(e=>e.r<=r).length;
  h.innerHTML=`<div class="ocrwb"><i>${r}</i><div><u style="width:${(k*100).toFixed(1)}%"></u></div><i class="nx">${max?'★':r+1}</i></div>`+
    `<p>${max?'Top rank. Every reward is yours.':`${Math.max(0,O.rp-a).toLocaleString('en-CA')} of ${(b-a).toLocaleString('en-CA')} RP to rank ${r+1}`} · ${n} of ${L.length} rewards unlocked</p>`+ocPreview(); }
function ocRwMenu(){ if(!ONL.on||!ONL.op) return; ocS();
  const o={title:'Rank rewards',sub:'Everything ranking up gets you online. Pick one to read about it.',verb:'pick',build:ocRwBuild,onClose:ocRwGone};
  openMenu(o); OCX.rwO=o; ocRwHead(); }
function ocRwGone(){ const h=$('ocrwh'); if(h) h.remove(); $('menu').classList.remove('ocrw'); OCX.rwO=null; }
function ocRwBuild(){ const O=ONL.op, S=ocS(), r=onlRank(), L=[], say=t=>()=>{ $('menuS').textContent=t; };
  const ready=ocReady();
  if(ready.length){ L.push({head:true,label:'Ready to claim'});
    for(const g of ready){ const why=ocClaimWhy(g);
      L.push({label:g.cash?money(g.cash)+' · rank '+g.r+' bonus':g.nm+' · rank '+g.r+' car',sub:g.cash?'Paid straight to you':g.d+'. It goes to your garage.',right:why?'Later':'Claim',dis:!!why,why,
        fn:()=>{ if(ocClaim(g)){ $('menuS').textContent=g.cash?`+${money(g.cash)}. Spend it well.`:`The ${g.nm} is in your garage now.`; uiSnd('buy'); } }}); } }
  L.push({head:true,label:'Today'});
  const day=ocDay(), got=S.day===day, stk=got?S.streak|0:(S.day===ocDay(-1)?(S.streak|0)+1:1);
  L.push({label:'Daily bonus',sub:got?`Collected · ${stk} day${stk===1?'':'s'} in a row · tomorrow: ${money(ocDailyAmt(stk+1)[0])}`:`Play online for a few seconds to collect it · day ${stk} in a row`,right:got?'✓':money(ocDailyAmt(stk)[0]),
    fn:say('Once a day, the first time you play online. It grows with your rank, and every day in a row adds 10% more, up to +60% for a week straight.')});
  L.push({label:'First job of the day',sub:S.fj===day?'Done for today':'Finish a heist, prep, race, deathmatch, sale, export or robbery',right:S.fj===day?'✓':'+'+ocFirstRP().toLocaleString('en-CA')+' RP',
    fn:say('Extra RP for the first job you finish each day. It grows with your rank.')});
  L.push({head:true,label:'Your look'});
  const T=ocTitle(), ST=ocStyle(), tl=OCTT.filter(t=>t[1]<=r), sl=OCTS.filter(t=>t[1]<=r), bd=ocBadge(r);
  L.push({label:'Title',sub:`Under your name for the other players · ${tl.length} of ${OCTT.length} unlocked`,right:T[2]+(tl.length>1?' ›':''),
    fn:()=>{ const i=tl.indexOf(T), nx=tl[(i+1)%tl.length]; S.tt=nx[0]; opSoon(); ocProfPush(); $('menuS').textContent=tl.length>1?'Title: '+nx[2]+'. Pick again for the next one.':'More titles unlock as you rank up.'; uiSnd('select'); }});
  L.push({label:'Name tag',sub:`${ST[3]} · ${sl.length} of ${OCTS.length} unlocked`,right:ST[2]+(sl.length>1?' ›':''),
    fn:()=>{ const i=sl.indexOf(ST), nx=sl[(i+1)%sl.length]; S.ts=nx[0]; opSoon(); ocProfPush(); $('menuS').textContent=sl.length>1?'Name tag: '+nx[2]+'. Pick again for the next one.':'More name tags unlock as you rank up.'; uiSnd('select'); }});
  L.push({label:'Chat badge',sub:'Your rank, next to your name in the chat',right:bd[1],fn:say('Bronze, then silver at rank 10, gold at 25, platinum at 50 and diamond at 75.')});
  L.push({head:true,label:'Your perks'});
  for(const k in OCPERKN){ const e=ocTier(OCPERK[k],r), f=OCPERK[k][0][0], nx=OCPERK[k].find(q=>q[0]>r), N=OCPERKN[k];
    L.push({label:N[0],sub:N[2],right:e?ocPerkF(k,e[1]):'Rank '+f,dis:!e,why:'Unlocks at rank '+f+'. '+N[2],fn:say(N[2]+(nx?` At rank ${nx[0]}: ${ocPerkF(k,nx[1])}.`:' That\'s the most it gets.'))}); }
  { const e=ocTier(OCPERK.daily,r), nx=OCPERK.daily.find(q=>q[0]>r); L.push({label:'Daily bonus size',sub:'Before the streak adds its 10% a day',right:money(e[1]),fn:say(nx?`At rank ${nx[0]}: ${money(nx[1])} and ${nx[2].toLocaleString('en-CA')} RP a day.`:'The biggest daily bonus there is.')}); }
  const lad=ocLadder(), next=lad.filter(e=>e.r>r).slice(0,4);
  if(next.length){ L.push({head:true,label:'Next up'}); for(const e of next) L.push({label:e.nm,sub:`Rank ${e.r} · ${Math.max(0,RPN(e.r)-O.rp).toLocaleString('en-CA')} RP to go`,right:'Rank '+e.r,dis:true,why:e.d}); }
  for(const [a,b] of [[1,9],[10,19],[20,29],[30,49],[50,74],[75,100]]){ const band=lad.filter(e=>e.r>=a&&e.r<=b); if(!band.length) continue;
    L.push({head:true,label:`Ranks ${a} to ${b}`+(r>=a&&r<=b?' · you are here':'')});
    for(const e of band){ const ok=r>=e.r; L.push({label:e.nm,sub:e.d,right:ok?'✓':'Rank '+e.r,dis:!ok,why:`Rank ${e.r}: ${e.d}`,fn:say(e.d)}); } }
  ocRwHead(); return L; }

// ---- perks at work: the shop discount, the heist and sales bonus, the crew bonus, the first job of the day ----
{ const PY=pay; pay=function(n){ if(!ONL.on||!(n>0)) return PY(n); const d=ocPerkV('disc'); if(!d) return PY(n);
  const m=Math.max(1,Math.round(n*(100-d)/100)), ok=PY(m); if(ok&&n>m) ocSaved(n-m,d); return ok; }; }
function ocSaved(n,d){ const S=OCX.sv||(OCX.sv={n:0}); S.n+=n; clearTimeout(S.t);
  S.t=setTimeout(()=>{ const x=S.n; S.n=0; const t=`Rank discount: you saved ${money(x)} (${d}% off)`;
    if(state==='menu'&&MENU.o){ const s=$('menuS'); s.textContent=(s.textContent?s.textContent.replace(/\s*\(Rank discount.*$/,'')+' ':'')+'('+t+'.)'; } else toast(t,'green'); },30); }
{ const OP=onlPay; onlPay=function(n,why,rp){ const sell=!why&&!!(ONL.act&&ONL.act.kind==='sell'); OP(n,why,rp); if(!ONL.on||!(n>0)) return;
  let p=0, what=''; if(why==='Heist'||why==='Heist cut'){ p=ocPerkV('heist'); what='heist'; } else if(why==='Export'||sell){ p=ocPerkV('sale'); what=sell?'sales':'export'; }
  const x=p?Math.round(n*p/100/10)*10:0; if(x<=0) return; P.cash+=x; ONL.op.st.earned+=x; opSoon(); hudT=0;
  setTimeout(()=>toast(`+${money(x)} · rank ${what} bonus (+${p}%)`,'green'),why==='Heist'||why==='Heist cut'?2200:600); }; }
{ const OR=onlRP; onlRP=function(n,why){ if(!ONL.on||!(n>0)) return OR(n,why); const N=HN(), w0=why, c=netOn()&&N.roster.size>1&&!OCNOCREW.has(why)?ocPerkV('crew'):0;
  if(c){ n=Math.round(n*(100+c)/100); why=(why?why+' ':'')+'+'+c+'% crew'; } OR(n,why); if(OCFIRST.has(w0)) ocFirstJob(); }; }
{ const RU=onlRankUp; onlRankUp=function(r0,r1){ RU(r0,r1); try{ ocGrant(); }catch(e){ console.error(e); } }; }
{ const UL=onlUnlocks; OCX.unl0=UL; onlUnlocks=function(){ const L=UL(); try{ for(const e of ocLadder()) if(e.k!=='unlock') L.push({r:e.r,nm:e.sn||e.nm}); }catch(e){} return L; }; }

// ================= text chat =================
function ocUI(){ if(OCX.box) return; const d=document.createElement('div'); d.id='ocbox'; d.hidden=true;
  d.innerHTML='<div id="ocvl"></div><div id="ocqc" class="panel" hidden></div><div id="ocosk" class="panel" hidden></div><div id="oclog"></div>'+
    '<label id="ocinw" class="panel" hidden><b>Say</b><input id="ocin" maxlength="'+OCMAX+'" autocomplete="off" spellcheck="false" enterkeyhint="send" aria-label="Chat message"><small id="occt"></small></label><div id="ochelp" hidden></div>';
  $('hud').appendChild(d); Object.assign(OCX,{box:d,log:$('oclog'),inw:$('ocinw'),inp:$('ocin'),cnt:$('occt'),vl:$('ocvl'),qc:$('ocqc'),osk:$('ocosk'),help:$('ochelp')});
  const I=OCX.inp;
  I.addEventListener('keydown',e=>{ e.stopPropagation(); if(e.isComposing) return; const c=e.code;
    if(c==='Enter'||c==='NumpadEnter'){ e.preventDefault(); if(e.repeat) return; const t=I.value; if(ocClean(t)&&!ocSend(t)&&netOn()) return; ocClose(); }
    else if(c==='Escape'){ e.preventDefault(); ocClose(); }
    else if(c==='Tab'){ e.preventDefault(); }
    else if(c==='PageUp'||c==='ArrowUp'){ e.preventDefault(); OCX.log.scrollTop-=c==='PageUp'?140:44; }
    else if(c==='PageDown'||c==='ArrowDown'){ e.preventDefault(); OCX.log.scrollTop+=c==='PageDown'?140:44; } });
  I.addEventListener('input',ocCnt);
  I.addEventListener('blur',()=>setTimeout(()=>{ if(OCX.open&&document.activeElement!==I) ocClose(); },0));
  // the box's height pushes the kill feed up above it
  if(window.ResizeObserver){ let h0=-1; new ResizeObserver(()=>{ const h=d.hidden?0:Math.round(d.getBoundingClientRect().height); if(h!==h0){ h0=h; document.documentElement.style.setProperty('--ocbh',(h?h+8:0)+'px'); } }).observe(d); } }
function ocBox(){ ocUI(); const on=netOn(); if(OCX.box.hidden===on) OCX.box.hidden=!on; OCX.box.classList.toggle('nochat',!ocSet('ocChat',true)); if(!on) document.documentElement.style.setProperty('--ocbh','0px'); }
function ocCnt(){ const n=OCX.inp.value.length; OCX.cnt.textContent=n>100?n+'/'+OCMAX:''; }
function ocScrollEnd(){ OCX.log.scrollTop=OCX.log.scrollHeight; }
function ocHelp(){ const H=OCX.help; if(OCX.open){ H.hidden=false; H.innerHTML='<kbd>Enter</kbd> send · <kbd>Esc</kbd> cancel · <kbd>↑</kbd><kbd>↓</kbd> older messages'; } else H.hidden=true; }
function ocLine(html,cls){ ocUI(); const d=document.createElement('div'); d.className='ocl'+(cls?' '+cls:''); d.innerHTML=html; d._t=performance.now(); OCX.log.appendChild(d);
  while(OCX.log.children.length>OCHIST) OCX.log.firstChild.remove(); ocScrollEnd();
  if(!OCX.fadeI) OCX.fadeI=setInterval(ocFade,1000); }
// lines fade out after a while (they come back while the chat is open)
function ocFade(){ const now=performance.now(); let fresh=0; for(const d of OCX.log.children){ if(d.classList.contains('old')) continue; const a=now-d._t; if(a>12500) d.classList.add('old'); else { fresh++; if(a>11500) d.classList.add('fade'); } }
  if(!fresh){ clearInterval(OCX.fadeI); OCX.fadeI=0; } }
function ocSys(html){ ocLine(html,'sys'); }
const ocWho=id=>{ const N=HN(), me=N&&id===N.me, pf=OCX.prof.get(id), rp=NET.rp.get(id), rk=me?onlRank():rp&&rp.s&&rp.s.rk?rp.s.rk|0:pf&&pf.rk?pf.rk:1;
  return `<span class="ocrk b${ocBadge(rk)[0]}">${rk}</span><b style="--c:${netCol(id)}">${nesc(ocNm(id))}</b>`; };
function ocShow(id,t){ ocLine(ocWho(id)+'<span class="ocm">'+nesc(ocRude(t))+'</span>'); }
function ocSend(text){ const N=HN(); text=ocClean(text); if(!text) return false; if(!netOn()){ toast("You're not in an online game.",'red'); return false; }
  const now=performance.now(); OCX.sendT=OCX.sendT.filter(t=>now-t<10000);
  if((OCX.sendT.length&&now-OCX.sendT[OCX.sendT.length-1]<900)||OCX.sendT.length>=5){ ocSys('Easy. Wait a few seconds before the next one.'); uiSnd('error'); return false; }
  OCX.sendT.push(now); N.send({t:'occh',x:text}); ocShow(N.me,text); uiSnd('select'); return true; }
function ocGot(f,x){ const N=HN(); if(!N.roster.has(f)||f===N.me||typeof x!=='string') return; const now=performance.now(); let r=OCX.recv.get(f); if(!r){ r=[]; OCX.recv.set(f,r); }
  while(r.length&&now-r[0]>10000) r.shift(); if(r.length>=8) return; r.push(now); // (nobody gets to flood the chat)
  const t=ocClean(x); if(!t||OCX.muteC.has(ocKey(f))) return; ocShow(f,t); uiSnd('notify'); }
function ocCanChat(){ return netOn()&&state==='play'&&!CUT.on&&!(hasPhone()&&HSPhone.isOpen())&&!wheel.open; }
function ocOpen(pre){ if(!ocCanChat()||OCX.open) return; ocBox(); ocQcClose(); for(const k in keys) keys[k]=false; msRelease(); OCV.kb=false;
  OCX.open=true; OCX.box.classList.add('open'); OCX.inw.hidden=false; OCX.inp.value=pre||''; ocCnt(); ocHelp(); ocScrollEnd(); OCX.inp.focus(); setTimeout(()=>{ if(OCX.open) OCX.inp.focus(); },0); }
function ocClose(){ if(!OCX.open) return; OCX.open=false; OCX.box.classList.remove('open'); OCX.inw.hidden=true; ocHelp(); if(document.activeElement===OCX.inp) OCX.inp.blur(); try{ renderer.domElement.focus(); }catch(e){} ocScrollEnd(); }
// Y (or Enter) opens the chat while you play online; V is push-to-talk. Whether the chat may open is decided before the game sees the key
// (Enter that skips a scene or picks something on the phone shouldn't open the chat as well)
addEventListener('keydown',e=>{ OCX.kOK=!typing(e)&&ocCanChat(); },true);
addEventListener('keydown',e=>{ if(typing(e)) return; const c=e.code;
  if(c===OCX.kTalk){ if(state==='play'&&!e.repeat) OCV.kb=true; return; }
  if(e.repeat||e.defaultPrevented||OCX.open||!OCX.kOK||!ocCanChat()) return;
  if(c===OCX.kChat||((c==='Enter'||c==='NumpadEnter')&&!e.__hs&&!e.altKey&&!(c in KBMAP))){ e.preventDefault(); ocOpen(); } });
addEventListener('keyup',e=>{ if(e.code===OCX.kTalk) OCV.kb=false; });
addEventListener('blur',()=>{ OCV.kb=false; OCV.pad=false; });

// ================= controller: quick chat (hold View) and an on-screen keyboard =================
const OCQ={open:false,sel:0,osk:false,txt:'',kr:1,kc:0,caps:true,prev:[]};
const OCKB=[['1','2','3','4','5','6','7','8','9','0'],['q','w','e','r','t','y','u','i','o','p'],['a','s','d','f','g','h','j','k','l',"'"],['⇧','z','x','c','v','b','n','m',',','.'],['?','!','␣','␣','␣','␣','⌫','⌫','↵','↵']];
const ocPadK=(b,l)=>`<kbd class="pad pad-${b}">${l||b}</kbd>`;
function ocQcOpen(){ if(!ocCanChat()) return; ocClose(); ocBox(); OCQ.open=true; OCQ.osk=false; OCQ.sel=0; const gp=getPad(); OCQ.prev=gp?gp.buttons.map(b=>b.pressed):[];
  OCX.box.classList.add('peek'); ocQcDraw(); ocScrollEnd(); uiSnd('select'); }
function ocOskOpen(){ OCQ.osk=true; OCQ.kr=1; OCQ.kc=0; OCQ.caps=!OCQ.txt||/[.!?] $/.test(OCQ.txt); uiSnd('select'); ocQcDraw(); }
function ocQcClose(){ if(!OCQ.open) return; OCQ.open=false; OCQ.osk=false; OCX.qc.hidden=true; OCX.osk.hidden=true; OCX.box.classList.remove('peek'); ocScrollEnd(); }
function ocQcDraw(){ const Q=OCX.qc, K=OCX.osk;
  if(!OCQ.osk){ K.hidden=true; Q.hidden=false;
    Q.innerHTML='<h4>Quick chat</h4><div class="ocqg">'+OCQP.map((p,i)=>`<button tabindex="-1" class="${i===OCQ.sel?'sel':''}">${nesc(p)}</button>`).join('')+
      `<button tabindex="-1" class="wide${OCQ.sel===OCQP.length?' sel':''}">Type a message…</button></div>`+
      `<p class="ocqh">${ocPadK('A','A')} send · ${ocPadK('X','X')} keyboard · ${ocPadK('B','B')} close · ${ocPadK('LB','LB')}${ocPadK('RB','RB')} older messages</p>`; return; }
  Q.hidden=true; K.hidden=false; const cap=OCQ.caps;
  K.innerHTML=`<div class="ocot">${nesc(OCQ.txt)}<i></i><small>${OCQ.txt.length}/${OCMAX}</small></div><div class="ocok">`+OCKB.map((row,ri)=>{ let h='';
    for(let ci=0;ci<row.length;){ const k=row[ci]; let n=1; while(ci+n<row.length&&row[ci+n]===k&&ocWide(k)) n++; const sel=OCQ.kr===ri&&OCQ.kc>=ci&&OCQ.kc<ci+n;
      const lab=k==='␣'?'Space':k==='⌫'?'Delete':k==='↵'?'Send':k==='⇧'?(cap?'ABC':'abc'):cap&&/[a-z]/.test(k)?k.toUpperCase():k;
      h+=`<button tabindex="-1" style="grid-column:span ${n}" class="${sel?'sel':''}${k==='↵'?' go':''}${k==='⇧'&&cap?' on':''}">${nesc(lab)}</button>`; ci+=n; } return h; }).join('')+'</div>'+
    `<p class="ocqh">${ocPadK('A','A')} type · ${ocPadK('X','X')} delete · ${ocPadK('Y','Y')} space · ${ocPadK('LB','LB')} capitals · ${ocPadK('B','B')} back</p>`; }
const ocWide=k=>k==='␣'||k==='⌫'||k==='↵';
function ocOskKey(k){ const L=OCQ.txt.length;
  if(k==='⇧'){ OCQ.caps=!OCQ.caps; uiSnd('move'); ocQcDraw(); return; }
  if(k==='↵'){ if(ocClean(OCQ.txt)&&ocSend(OCQ.txt)){ OCQ.txt=''; OCQ.caps=true; ocQcClose(); } return; }
  if(k==='⌫') OCQ.txt=OCQ.txt.slice(0,-1); else if(k==='␣'){ if(OCQ.txt&&L<OCMAX) OCQ.txt+=' '; }
  else if(L<OCMAX){ const lt=/[a-z]/.test(k); OCQ.txt+=OCQ.caps&&lt?k.toUpperCase():k; if(lt) OCQ.caps=false; }
  if(!OCQ.txt||/[.!?] $/.test(OCQ.txt)) OCQ.caps=true; uiSnd('move'); ocQcDraw(); }
function ocOskMove(dr,dc){ const r=clamp(OCQ.kr+dr,0,OCKB.length-1), row=OCKB[r]; let c=OCQ.kc;
  if(dc){ const k=row[c]; do c=(c+dc+row.length)%row.length; while(ocWide(k)&&row[c]===k&&c!==OCQ.kc); }
  OCQ.kr=r; OCQ.kc=c; uiSnd('move'); ocQcDraw(); }
// the controller while quick chat is open: the d-pad and face buttons are ours (raw buttons: menus ignore your own button layout too)
function ocQcPad(){ const gp=getPad(); if(!gp) return; const now=gp.buttons.map(b=>b.pressed), was=OCQ.prev, e=i=>now[i]&&!was[i]; OCQ.prev=now;
  PAD.a=false; PAD.lb=false; PAD.rb=false; if(P.mode==='foot'){ PAD.lt=0; PAD.rt=0; }
  if(e(9)){ ocQcClose(); actPause(); return; }
  if(OCQ.osk){ if(e(12)) ocOskMove(-1,0); else if(e(13)) ocOskMove(1,0); else if(e(14)) ocOskMove(0,-1); else if(e(15)) ocOskMove(0,1);
    if(e(0)) ocOskKey(OCKB[OCQ.kr][OCQ.kc]); else if(e(2)) ocOskKey('⌫'); else if(e(3)) ocOskKey('␣'); else if(e(4)) ocOskKey('⇧'); else if(e(1)){ OCQ.osk=false; uiSnd('back'); ocQcDraw(); } return; }
  if(e(4)) OCX.log.scrollTop-=60; if(e(5)) OCX.log.scrollTop+=60;
  const n=OCQP.length; let s=OCQ.sel;
  if(e(12)) s=s===n?n-2:s-2; else if(e(13)) s=s>=n-2?n:s+2; else if(e(14)) s=s===n?s:s-(s%2?1:0); else if(e(15)) s=s===n?s:s+(s%2?0:1);
  s=clamp(s<0?s+2:s,0,n); if(s!==OCQ.sel){ OCQ.sel=s; uiSnd('move'); ocQcDraw(); }
  if(e(0)){ if(OCQ.sel===n) ocOskOpen(); else if(ocSend(OCQP[OCQ.sel])) ocQcClose(); }
  else if(e(2)) ocOskOpen();
  else if(e(1)||e(8)){ ocQcClose(); uiSnd('back'); } }
{ const PP=phonePad; phonePad=function(edge){ if(OCQ.open){ ocQcPad(); return true; } return PP(edge); }; }
// View (the far-camera button): a tap still swaps the camera, a hold opens quick chat. R3: hold to talk (if R3 is set as far camera's second button in Controls, a tap still swaps the camera)
{ const RD=readPad; readPad=function(){ OCX.inPad=true; OCX.camPend=false; try{ RD(); } finally{ OCX.inPad=false; } ocPadAfter(); }; }
{ const AC0=actCam; OCX.cam0=AC0; actCam=function(){ if(OCX.inPad&&state==='play'&&netOn()&&!CUT.on){ OCX.camPend=true; return; } AC0(); }; }
const ocPadTalk=()=>OCV.on&&!!OCV.mic&&ocSet('ocPtt',true);
function ocPadAfter(){ const V=PAD.prevV||[], now=performance.now();
  if(OCX.camPend&&!OCX.hold){ const b=V[8]?8:V[11]?11:0; if(b===8||(b===11&&ocPadTalk())){ OCX.hold={b,t0:now,fired:false}; if(b===11) OCV.pad=true; } else OCX.cam0(); }
  if(PADMAP.indexOf(11)<0&&!(OCX.hold&&OCX.hold.b===11)) OCV.pad=PAD.on&&!!(PAD.prev&&PAD.prev[11])&&remapOn()&&netOn()&&ocPadTalk(); // R3 starts free (the far camera's second button is unbound by default, js/53): then holding it is push to talk by itself
  const H=OCX.hold; if(!H) return; const down=!!V[H.b]&&PAD.on, held=now-H.t0;
  if(H.b===8){ if(down&&!H.fired&&held>=380){ H.fired=true; if(state==='play'&&!OCQ.open) ocQcOpen(); } }
  else OCV.pad=down&&ocPadTalk();
  if(!down){ OCX.hold=null; if(!H.fired&&held<(H.b===8?380:300)&&state==='play') OCX.cam0(); if(H.b===11) OCV.pad=false; } }

// ================= voice chat =================
const OCV={on:false,busy:false,ac:null,mic:null,src:null,micG:null,gate:null,dest:null,an:null,buf:null,vm:null,calls:new Map(),peers:new Map(),tries:new Map(),
  kb:false,pad:false,talk:false,spkMe:false,micOff:false,err:'',ti:0,uiK:'',lastUI:0};
function ocMicWhy(e){ const n=e&&e.name||'';
  if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia||n==='TypeError') return 'This page can\'t use a microphone (it needs the Heat Six website, on https).';
  if(n==='NotAllowedError'||n==='SecurityError'||n==='PermissionDeniedError') return 'The browser blocked the microphone. To talk, allow it (the icon at the left of the address bar), then turn voice chat off and on.';
  if(n==='NotFoundError'||n==='OverconstrainedError'||n==='DevicesNotFoundError') return 'No microphone found. Plug one in, then turn voice chat off and on.';
  if(n==='NotReadableError'||n==='AbortError'||n==='TrackStartError') return 'Your microphone is busy in another app. Close that app, then turn voice chat off and on.';
  return 'The microphone didn\'t start ('+(n||'unknown')+'). Turn voice chat off and on to try again.'; }
function ocVGraph(){ if(OCV.ac) return true; const A=window.AudioContext||window.webkitAudioContext; if(!A) return false;
  try{ const ac=OCV.ac=new A(); OCV.vm=ac.createGain(); OCV.vm.connect(ac.destination); OCV.dest=ac.createMediaStreamDestination(); OCV.gate=ac.createGain(); OCV.gate.gain.value=0; OCV.gate.connect(OCV.dest);
    OCV.micG=ac.createGain(); OCV.micG.connect(OCV.gate); OCV.an=ac.createAnalyser(); OCV.an.fftSize=512; OCV.micG.connect(OCV.an); OCV.buf=new Float32Array(512); return true; }catch(e){ OCV.ac=null; return false; } }
const ocMicGet=()=>navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true},video:false});
// turn voice on for this game: the microphone, then a call to everyone else who has voice on
async function ocVoiceOn(){ if(OCV.on||OCV.busy||!netOn()) return; OCV.err='';
  if(!window.RTCPeerConnection||!ocVGraph()){ OCV.err="This browser can't do voice chat. Try Chrome or Edge."; ocVoiceUI(true); ocNetRe(); return; }
  OCV.busy=true; ocVoiceUI(true); try{ OCV.ac.resume().catch(()=>{}); }catch(e){}
  let s=null; try{ s=await ocMicGet(); }catch(e){ OCV.err=ocMicWhy(e)+' You can still hear the others.'; }
  OCV.busy=false;
  if(!netOn()||!SETT.ocVoice){ if(s) s.getTracks().forEach(t=>t.stop()); ocVoiceUI(true); ocNetRe(); return; } // (left the game, or turned it off, while the browser asked)
  if(s){ OCV.mic=s; OCV.src=OCV.ac.createMediaStreamSource(s); OCV.src.connect(OCV.micG); const tr=s.getAudioTracks()[0];
    if(tr) tr.addEventListener('ended',()=>{ if(OCV.mic!==s) return; OCV.err='Your microphone was unplugged or switched off. You can still hear the others.'; ocMicDrop(); ocVoiceUI(true); toast('Voice chat: your microphone stopped','red'); }); }
  OCV.on=true; OCV.ti=setInterval(ocVoiceTick,100); ocVAnnounce(true);
  const N=HN(); for(const [id,pr] of OCV.peers) if(pr.on&&N.me<id&&N.roster.has(id)) ocCallTo(id);
  ocNetRe(); toast(OCV.mic?(ocSet('ocPtt',true)?`Voice chat on. Hold ${inputMode==='pad'?'R3':ocKN('talk')} to talk.`:'Voice chat on. Open mic: the others hear you.'):'Voice chat on, listening only.',OCV.mic?'green':'gold'); ocVoiceUI(true); }
function ocMicDrop(){ if(OCV.src) try{ OCV.src.disconnect(); }catch(e){} OCV.src=null; if(OCV.mic) OCV.mic.getTracks().forEach(t=>{ try{ t.stop(); }catch(e){} }); OCV.mic=null; }
function ocVoiceOff(quiet){ const was=OCV.on; OCV.on=false; clearInterval(OCV.ti); OCV.ti=0; if(was&&!quiet&&netOn()) ocVAnnounce(false);
  for(const r of [...OCV.calls.values()]) ocGone(r,true); OCV.calls.clear(); OCV.tries.clear(); ocMicDrop(); OCV.talk=false; OCV.spkMe=false; OCV.kb=false; OCV.pad=false;
  if(OCV.gate) OCV.gate.gain.value=0; if(OCV.ac&&OCV.ac.state==='running') OCV.ac.suspend().catch(()=>{}); ocVoiceUI(true); ocNetRe(); }
function ocNetRe(){ if(state==='net'&&NET.view==='ocsoc') netRender(); }
// voice from Settings or the Online menu: on in a game starts it; on outside a game just checks the microphone, so the question comes now
function ocVoiceSet(v,say){ sv2('ocVoice',!!v); if(!v){ ocVoiceOff(); return 'Voice chat is off.'; }
  if(netOn()){ ocVoiceOn(); return 'Voice chat is starting…'; }
  if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia) return ocMicWhy(null)+' You\'ll still hear the others.';
  ocMicGet().then(s=>{ s.getTracks().forEach(t=>t.stop()); if(say) say('Voice chat is on, and your microphone works. The others hear you in online games.'); },e=>{ if(say) say(ocMicWhy(e)+' Voice chat stays on, so you\'ll still hear the others.',true); });
  return 'Asking the browser for your microphone…'; }
function ocVoiceToggle(){ const v=!(OCV.on||OCV.busy); ocVoiceSet(v); if(state==='net') netRender(); }
const ocVMsg=q=>{ const N=HN(), m={t:'ocvc',on:OCV.on?1:0,pid:N&&N.peer&&N.peer.id||''}; if(q) m.q=1; return m; };
function ocVAnnounce(q){ const N=HN(); if(netOn()) N.send(ocVMsg(q)); }
function ocCallTo(id){ const N=HN(), pr=OCV.peers.get(id); if(!OCV.on||!N||!N.peer||!pr||!pr.pid||!pr.on||OCV.calls.has(id)) return;
  let c=null; try{ c=N.peer.call(pr.pid,OCV.dest.stream,{metadata:{oc:1,id:N.me}}); }catch(e){} if(c) ocWire(id,c); }
function ocWire(id,c){ const r={id,call:c,stream:null,el:null,src:null,an:null,g:null,pan:null,spk:0,t:performance.now()}; OCV.calls.set(id,r);
  c.on('stream',s=>ocHear(r,s)); c.on('close',()=>ocGone(r)); c.on('error',()=>ocGone(r));
  c.on('iceStateChanged',st=>{ if(st==='failed'||st==='closed') ocGone(r); }); ocVoiceUI(true); }
// their voice: (Chrome only plays a call's sound into the game's mixer while the call is also on a page element, so a muted one holds it)
function ocHear(r,s){ if(OCV.calls.get(r.id)!==r||r.stream===s) return; ocUnhear(r); r.stream=s; const ac=OCV.ac;
  try{ const el=new Audio(); el.muted=true; el.srcObject=s; const p=el.play(); if(p&&p.catch) p.catch(()=>{}); r.el=el;
    r.src=ac.createMediaStreamSource(s); r.an=ac.createAnalyser(); r.an.fftSize=512; r.g=ac.createGain(); r.g.gain.value=0; r.pan=ac.createStereoPanner?ac.createStereoPanner():null;
    r.src.connect(r.an); r.src.connect(r.g); if(r.pan){ r.g.connect(r.pan); r.pan.connect(OCV.vm); } else r.g.connect(OCV.vm); }catch(e){ console.warn('voice',e); }
  OCV.tries.delete(r.id); ocVoiceUI(true); }
function ocUnhear(r){ for(const k of ['src','an','g','pan']) if(r[k]){ try{ r[k].disconnect(); }catch(e){} r[k]=null; } if(r.el){ try{ r.el.pause(); r.el.srcObject=null; }catch(e){} r.el=null; } r.stream=null; }
function ocGone(r,bye){ if(OCV.calls.get(r.id)!==r) return; OCV.calls.delete(r.id); ocUnhear(r); try{ r.call.close(); }catch(e){}
  if(!bye&&OCV.on&&netOn()){ const t=OCV.tries.get(r.id)||{n:0,at:0}; t.n++; t.at=performance.now()+Math.min(30000,1500*Math.pow(2,t.n)); OCV.tries.set(r.id,t);
    if(t.n===4) ocSys(`Voice: couldn't reach <b style="--c:${netCol(r.id)}">${nesc(ocNm(r.id))}</b>. Still trying now and then.`); }
  ocVoiceUI(true); }
// someone calls us: answer if it's a player in this game and voice is on
function ocCallIn(c){ const N=HN(), md=c&&c.metadata; if(!md||!md.oc) return; const id=md.id|0;
  if(!OCV.on||!netOn()||!N.roster.has(id)||id===N.me){ try{ c.close(); }catch(e){} return; }
  const pr=OCV.peers.get(id); if(pr&&pr.pid&&pr.pid!==c.peer){ try{ c.close(); }catch(e){} return; }
  if(pr) pr.on=true; else OCV.peers.set(id,{on:true,pid:c.peer});
  const old=OCV.calls.get(id); if(old) ocGone(old,true);
  try{ c.answer(OCV.dest.stream); }catch(e){ return; } ocWire(id,c); }
function ocVGot(f,m){ const N=HN(); if(!N.roster.has(f)||f===N.me) return; const pr=OCV.peers.get(f)||{}; pr.on=!!m.on; if(typeof m.pid==='string'&&m.pid) pr.pid=m.pid.slice(0,80); OCV.peers.set(f,pr);
  if(!pr.on){ const r=OCV.calls.get(f); if(r) ocGone(r,true); OCV.tries.delete(f); } else if(OCV.on&&N.me<f) ocCallTo(f);
  if(m.q) N.to(f,ocVMsg(false)); ocVoiceUI(true); }
function ocRms(an,b){ if(!an) return 0; an.getFloatTimeDomainData(b); let s=0; for(let i=0;i<b.length;i+=2) s+=b[i]*b[i]; return Math.sqrt(s/(b.length/2)); }
// ten times a second: what we send, how loud and where each voice is, who's talking, and keeping every pair connected
function ocVoiceTick(){ if(!OCV.on) return; if(!netOn()){ ocVoiceOff(true); return; } const N=HN(), ac=OCV.ac, t=ac.currentTime, now=performance.now();
  if(ac.state==='suspended') ac.resume().catch(()=>{});
  const talk=!!OCV.mic&&!OCV.micOff&&(ocSet('ocPtt',true)?(OCV.kb||OCV.pad)&&state!=='start':true)&&!OCX.open;
  if(talk!==OCV.talk){ OCV.talk=talk; OCV.gate.gain.setTargetAtTime(talk?1:0,t,talk?.012:.05); if(talk&&ocSet('ocPtt',true)) blip(880,.03,'sine',.025); }
  OCV.micG.gain.setTargetAtTime(clamp(+ocSet('ocMic',100),0,200)/100,t,.05); OCV.vm.gain.setTargetAtTime(muted?0:clamp(+ocSet('ocVol',100),0,100)/100,t,.05);
  OCV.spkMe=talk&&ocRms(OCV.an,OCV.buf)>.012;
  const pp=playerPos(), prox=ocSet('ocProx',true), ca=Math.cos(camA), sa=Math.sin(camA);
  for(const r of OCV.calls.values()){ if(!r.g) continue; let v=1, pan=0;
    if(OCX.muteV.has(ocKey(r.id))) v=0;
    else if(prox){ const rp=NET.rp.get(r.id); if(rp&&rp.seen){ const dx=rp.x-pp.x, dz=rp.z-pp.z, d=hyp(dx,dz); v=d<=OCNEAR?1:Math.max(0,1-(d-OCNEAR)/(OCFAR-OCNEAR)); v*=v; if(d>.5) pan=clamp((dz*sa-dx*ca)/d,-1,1)*.8; } else v=.5; }
    r.g.gain.setTargetAtTime(v,t,.12); if(r.pan) r.pan.pan.setTargetAtTime(pan,t,.15); r.vol=v;
    if(ocRms(r.an,OCV.buf)>.012) r.spk=now; }
  // the lower number calls: if a call dropped, try again now and then
  for(const [id,pr] of OCV.peers){ if(!pr.on||!N.roster.has(id)||OCV.calls.has(id)||N.me>id) continue; const tr=OCV.tries.get(id); if(tr&&now<tr.at) continue;
    if(!tr) OCV.tries.set(id,{n:0,at:now+4000}); else { tr.at=now+Math.min(30000,1500*Math.pow(2,tr.n+1)); ocCallTo(id); } }
  ocVoiceUI(); }
const ocSpk=id=>{ const r=OCV.calls.get(id); return !!(r&&r.g&&performance.now()-r.spk<380&&!OCX.muteV.has(ocKey(id))); };
const OCMIC='<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 1.5a2.3 2.3 0 0 0-2.3 2.3v4a2.3 2.3 0 0 0 4.6 0v-4A2.3 2.3 0 0 0 8 1.5z"/><path d="M4 7.6a4 4 0 0 0 8 0M8 11.6v2.6M5.6 14.4h4.8" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>';
// who's talking right now, over the chat; and the Online screen's player list while it's open
function ocVoiceUI(force){ ocUI(); const now=performance.now(); if(!force&&now-OCV.lastUI<150) return; OCV.lastUI=now; const N=HN(), L=[];
  if(OCV.on&&OCV.talk) L.push([N.me,OCV.spkMe?2:1]); if(netOn()) for(const id of OCV.calls.keys()) if(ocSpk(id)) L.push([id,2]);
  const k=L.map(x=>x.join(':')).join(',')+'|'+(OCV.on&&!OCV.mic?'L':''); if(k!==OCV.uiK){ OCV.uiK=k;
    OCX.vl.innerHTML=L.map(([id,s])=>`<div class="ocv${s===2?' on':''}${id===N.me?' me':''}" style="--c:${netCol(id)}">${OCMIC}<b>${id===N.me?'You':nesc(ocNm(id))}</b></div>`).join(''); }
  if(state==='net'&&NET.view==='ocsoc'&&now-(OCV.netT||0)>400){ OCV.netT=now; ocSocAside(); } }

// ================= profiles: rank, title and name-tag style, sent to the others =================
const ocPMsg=q=>{ const m={t:'ocpf',tt:ocTitle()[0],ts:ocStyle()[0],rk:onlRank()}; if(q) m.q=1; return m; };
function ocProfPush(){ if(netOn()&&ONL.on) HN().send(ocPMsg(false)); }
function ocPGot(f,m){ const N=HN(); if(!N.roster.has(f)||f===N.me) return; const tt=OCTT.find(t=>t[0]===m.tt), ts=OCTS.find(t=>t[0]===m.ts);
  OCX.prof.set(f,{tt:tt?tt[0]:'t0',ts:ts?ts[0]:'plain',rk:clamp(m.rk|0,1,200)}); const rp=NET.rp.get(f); if(rp) rp.ocK='';
  if(m.q&&ONL.on) N.to(f,ocPMsg(false)); }
// name tags: the title under the name, the style, and a speaker while they talk (drawn right after the game's own tags)
{ const NT=netTags; netTags=function(){ NT(); if(!netOn()) return;
  for(const rp of NET.rp.values()){ const t=rp.tag; if(t.hidden) continue; const pf=OCX.prof.get(rp.id), spk=ocSpk(rp.id), k=(pf?pf.ts+'|'+pf.tt:'')+(spk?'|s':'');
    if(k===rp.ocK) continue; rp.ocK=k; let s=t.ocT; if(!s){ s=document.createElement('span'); s.className='oct'; const b=t.querySelector('b'); if(b) b.after(s); else t.appendChild(s); t.ocT=s; }
    const tt=pf&&OCTT.find(q=>q[0]===pf.tt); s.textContent=tt&&tt[0]!=='t0'?tt[2]:''; if(t.ocS) t.classList.remove('ocs-'+t.ocS); t.ocS=pf?pf.ts:''; if(t.ocS) t.classList.add('ocs-'+t.ocS); t.classList.toggle('ocspk',spk); } }; }
{ const SB=netSBHtml; netSBHtml=function(){ const h=SB(); if(!h) return h; return h.replace(/(<tr data-id="(\d+)"[^>]*><td>(?:<i [^>]*><\/i>)?)/g,(m,a,id)=>{ id=+id; const N=HN(), me=id===N.me, inV=me?OCV.on:!!OCV.calls.get(id), spk=me?OCV.spkMe:ocSpk(id);
  return a+(inV?`<span class="ocsbv${spk?' on':''}" title="${spk?'Talking':'In voice chat'}">${OCMIC}</span>`:''); }); }; }

// ================= the Online screen: Chat and voice, Rank rewards =================
{ const NB=netBtns; netBtns=function(){ if(NET.view==='ocsoc') return netOn()?ocSocBtns():(NET.view='main',NB()); const L=NB(); try{ ocNetAdd(L); }catch(e){ console.error(e); } return L; }; }
function ocNetAdd(L){ if(NET.view!=='main'||NET.busy||!ONL.on) return; const n=ocReady().length, rw=['Rank rewards'+(n?' · '+n+' to claim':''),()=>netGame(ocRwMenu)];
  if(!netOn()){ const i=L.findIndex(it=>/^Back to story/.test(it[0])); L.splice(i<0?L.length:i,0,rw); return; }
  rw.push('Your rank'); const w=L.findIndex(it=>it[2]==='With friends'); L.splice(w<0?L.length-1:w,0,rw);
  const f=L.findIndex(it=>it[0]==='Find a player'); L.splice(f<0?L.length:f+1,0,['Chat and voice',()=>{ NET.view='ocsoc'; SCR.netm=0; netRender(); },'With friends']); }
function ocCyc(k,L,d){ const v=+ocSet(k,d), i=L.indexOf(v); sv2(k,L[(i+1)%L.length]); netRender(); }
function ocSocBtns(){ const N=HN(), L=[], g='Voice', c='Text chat';
  L.push(['Voice chat: '+(OCV.busy?'starting…':OCV.on?'On':'Off'),ocVoiceToggle]);
  L.push(['Talk: '+(ocSet('ocPtt',true)?'push to talk':'open mic'),()=>{ sv2('ocPtt',!ocSet('ocPtt',true)); netRender(); },g]);
  L.push(['My mic: '+(OCV.micOff?'muted':'live'),()=>{ OCV.micOff=!OCV.micOff; netRender(); },g]);
  L.push(['Mic volume: '+ocSet('ocMic',100)+'%',()=>ocCyc('ocMic',[50,75,100,125,150,200],100),g]);
  L.push(['Voice volume: '+ocSet('ocVol',100)+'%',()=>ocCyc('ocVol',[25,50,75,100],100),g]);
  L.push(['Voices: '+(ocSet('ocProx',true)?'nearby louder':'everyone full'),()=>{ sv2('ocProx',!ocSet('ocProx',true)); netRender(); },g]);
  L.push([inputMode==='pad'?'Quick chat':'Send a message',()=>{ netPlay(); setTimeout(()=>{ if(state==='play'){ if(inputMode==='pad') ocQcOpen(); else ocOpen(); } },140); },c]);
  L.push(['Chat box: '+(ocSet('ocChat',true)?'shown':'hidden'),()=>{ sv2('ocChat',!ocSet('ocChat',true)); ocBox(); netRender(); },c]);
  L.push(['Rude-word filter: '+(ocSet('ocFilter',true)?'on':'off'),()=>{ sv2('ocFilter',!ocSet('ocFilter',true)); netRender(); },c]);
  for(const id of N.roster.keys()){ if(id===N.me) continue; const nm=netName(id), k=ocKey(id);
    L.push([(OCX.muteV.has(k)?'Unmute ':'Mute ')+nm+'\'s voice',()=>{ if(OCX.muteV.has(k)) OCX.muteV.delete(k); else OCX.muteV.add(k); netRender(); },'Players']);
    L.push([(OCX.muteC.has(k)?'Show ':'Hide ')+nm+'\'s chat',()=>{ if(OCX.muteC.has(k)) OCX.muteC.delete(k); else OCX.muteC.add(k); netRender(); },'Players']); }
  L.push(['Back',()=>{ NET.view='main'; SCR.netm=0; netRender(); }]); return L; }
function ocSocAside(){ const N=HN(), P2=$('ntP'); if(!P2||!netOn()) return; const rows=[...N.roster.keys()].map(id=>{ const me=id===N.me, r=OCV.calls.get(id), pr=OCV.peers.get(id), k=ocKey(id);
    const v=me?(OCV.on?(OCV.mic?(OCV.micOff?'Mic muted':OCV.spkMe?'Talking':'In voice'):'Listening'):'Off'):OCX.muteV.has(k)?'Muted':ocSpk(id)?'Talking':r&&r.g?'In voice':pr&&pr.on?(OCV.on?'Connecting…':'In voice'):'Off';
    return `<tr${me?' class="me"':''}><td><i style="background:${netCol(id)}"></i>${nesc(netName(id))}</td><td class="n${v==='Talking'?' ocsay':''}">${v}</td><td class="n">${me?'–':OCX.muteC.has(k)?'Hidden':'Shown'}</td></tr>`; }).join('');
  P2.innerHTML=`<table class="nsb"><tr><th>Player</th><th class="n">Voice</th><th class="n">Chat</th></tr>${rows}</table>`; $('ntPw').hidden=false; }
{ const NR=netRender; netRender=function(){ NR(); if(NET.view!=='ocsoc'||!netOn()) return;
  const pad=inputMode==='pad', ptt=pad?ocPadK('R3','R3'):ocKbd('talk');
  const n=[...OCV.calls.values()].filter(r=>r.g).length;
  $('ntH').innerHTML=`<b>Chat and voice.</b> ${pad?`Hold ${ocPadK('View','View')} for quick chat and a keyboard.`:`Press ${ocKbd('chat')} or <kbd>Enter</kbd> to type.`} Push to talk: hold ${ptt}. Nearby players sound louder, and come from their side.<br>`+
    (OCV.err?`<span class="svbad">${nesc(OCV.err)}</span>`:OCV.busy?'Voice chat is starting…':OCV.on?`<b>Voice is on</b> · talking with ${n} player${n===1?'':'s'}${OCV.mic?'':' · listening only (no microphone)'}`:'Voice chat is off. Turning it on asks for your microphone.');
  ocSocAside(); }; }

// ---- Settings → Sound: voice and chat ----
{ const T=SETTABS.find(t=>t.n==='Sound'); if(T){ const R=T.rows; T.rows=()=>{ const L=R(), say=(m,bad)=>{ if(state==='set') setMsg(m,bad); };
  L.push({g:'Online voice and chat'},
    {t:'Voice chat',c:stOO,get:()=>!!SETT.ocVoice,set(v){ return ocVoiceSet(v,say); },d:'Talk to the other players in online games. Turning it on asks for your microphone.'},
    {t:'Talk with',c:[[true,'Push to talk'],[false,'Open mic']],get:()=>ocSet('ocPtt',true),set(v){ sv2('ocPtt',v); },d:()=>''},
    {t:'Microphone volume',s:{min:0,max:200,step:10,unit:'%'},get:()=>+ocSet('ocMic',100),set(v){ sv2('ocMic',v); },d:'How loud you are to the other players.'},
    {t:'Voice volume',s:{min:0,max:100,step:5,unit:'%'},get:()=>+ocSet('ocVol',100),set(v){ sv2('ocVol',v); },d:'How loud the other players are.'},
    {t:'Voices',c:[[true,'Nearby louder'],[false,'Everyone full']],get:()=>ocSet('ocProx',true),set(v){ sv2('ocProx',v); },d:'Nearby louder: far-away players fade out, and you hear each one on their side. Everyone full: the whole game at full volume.'},
    {t:'Chat box',c:[[true,'Show'],[false,'Hide']],get:()=>ocSet('ocChat',true),set(v){ sv2('ocChat',v); ocBox(); },d:'The text chat over the map in online games. Typing still works when it\'s hidden.'},
    {t:'Rude-word filter',c:stOO,get:()=>ocSet('ocFilter',true),set(v){ sv2('ocFilter',v); },d:'Stars out swear words in other players\' messages.'});
  const tw=L.find(r=>r.t==='Talk with'); if(tw) tw.d=`Push to talk: hold ${ocKN('talk')} (controller: hold R3, the right stick). Open mic: the others hear you whenever you speak.`;
  return L; }; } }

// ---- the controls: chat and push-to-talk join the keyboard list; the far-camera buttons say what holding them does ----
{ const used=new Set(); for(const a of KBA){ used.add(a[2]); used.add(BIND.kb[a[0]]); }
  const free=L=>L.find(k=>!used.has(k))||L[L.length-1];
  if(!KBA.some(a=>a[0]==='chat')){ OCX.kChat=free(['KeyY','KeyU','KeyI','Slash']); KBA.push(['chat','Chat (online games)',OCX.kChat,-1]); used.add(OCX.kChat); }
  if(!KBA.some(a=>a[0]==='talk')){ OCX.kTalk=free(['KeyV','KeyB','KeyZ','CapsLock']); KBA.push(['talk','Push to talk (online voice, hold)',OCX.kTalk,-1]); }
  let o=null; try{ o=JSON.parse(localStorage.getItem('heatsix-binds')||'null'); }catch(e){}
  for(const [id,k] of [['chat',OCX.kChat],['talk',OCX.kTalk]]){ const has=(t)=>!!(o&&o[t]&&typeof o[t]==='object'&&o[t][id]!==undefined); BIND.kb[id]=has('kb')?o.kb[id]:k; BIND.ms[id]=has('ms')?o.ms[id]:-1; }
  for(const a of PDA){ if(a[0]==='cam'&&!/quick chat/.test(a[1])) a[1]+=' · hold: quick chat (online)'; }
  bindBuild(); }

// ================= the session: start, messages, players coming and going =================
function ocStarted(){ const N=HN(); ocUI(); OCX.log.textContent=''; OCX.prof.clear(); OCX.recv.clear(); OCV.peers.clear(); for(const r of [...OCV.calls.values()]) ocGone(r,true); OCV.tries.clear();
  ocClose(); ocQcClose(); ocBox(); ocS(); OCX.lad=null;
  const host=netPl(N.HOST); ocSys(N.host?`You're hosting game <b>${nesc(N.code)}</b>.`:`You're in <b style="--c:${netCol(N.HOST)}">${nesc(host?host.name:'the host')}</b>'s game.`);
  ocSys(inputMode==='pad'?`Hold ${ocPadK('View','View')} for quick chat. Voice chat: Online menu → Chat and voice.`:`Press <kbd>${nesc(ocKN('chat'))}</kbd> to chat. Voice chat: Online menu → Chat and voice (push to talk: <kbd>${nesc(ocKN('talk'))}</kbd>).`);
  N.send(ocPMsg(true)); N.send(ocVMsg(true));
  if(SETT.ocVoice) ocVoiceOn(); }
function ocEnded(){ ocVoiceOff(true); OCV.peers.clear(); OCX.prof.clear(); ocClose(); ocQcClose(); ocBox(); OCX.hold=null; }
{ const NS=netStarted; netStarted=function(){ NS(); try{ ocStarted(); }catch(e){ console.error(e); } }; }
if(HN()) HSNet.listen(ev=>{ try{ const N=HN();
  if(ev.type==='msg'){ const m=ev.m, f=m.f; if(m.t==='occh') ocGot(f,m.x); else if(m.t==='ocpf') ocPGot(f,m); else if(m.t==='ocvc') ocVGot(f,m); }
  else if(ev.type==='call') ocCallIn(ev.call);
  else if(ev.type==='join'){ const p=ev.p; if(p&&p.id!==N.me) ocSys(`<b style="--c:${NETPAL[p.col%8]}">${nesc(p.name)}</b> joined the game`); }
  else if(ev.type==='leave'){ const r=OCV.calls.get(ev.id); if(r) ocGone(r,true); OCV.peers.delete(ev.id); OCV.tries.delete(ev.id); OCX.prof.delete(ev.id); OCX.recv.delete(ev.id);
    if(ev.p) ocSys(`<b style="--c:${NETPAL[ev.p.col%8]}">${nesc(ev.p.name)}</b> left the game`); ocVoiceUI(true); }
  else if(ev.type==='end') ocEnded(); }catch(e){ console.error(e); } });

// ---- every frame: the daily bonus, rank rewards that came without a rank-up banner, closing the chat when the game moves on ----
mod({
  update(dt){ if(!ONL.on) return; OCX.uT=(OCX.uT||0)+dt; if(OCX.uT<.5) return; dt=OCX.uT; OCX.uT=0; const S=ocS(); if(!S) return;
    if(S.fresh){ OCX.welT=(OCX.welT||0)+dt; if(OCX.welT>7&&!CEL.on&&!CUT.on&&bannerT<=0&&state==='play') ocWelcome(); }
    if(onlRank()>(S.hr|0)){ OCX.rkT+=dt; if(OCX.rkT>3){ OCX.rkT=0; ocGrant(); } } else OCX.rkT=0;
    if(!CUT.on&&P.lock<=0&&!ONL.act&&!S.fresh){ OCX.dT+=dt; if(OCX.dT>8){ OCX.dChk-=dt; if(OCX.dChk<=0&&!CEL.on&&bannerT<=0){ OCX.dChk=15; if(S.day!==ocDay()) ocDaily(); } } } },
  reset(){ if(!ONL.on) return; const a=ocPerkV('arm'); if(a) P.armor=Math.max(P.armor||0,a); },
  hud(){ if(OCX.open&&!ocCanChat()) ocClose(); if(OCQ.open&&!ocCanChat()) ocQcClose(); if(OCX.rwO&&MENU.o!==OCX.rwO) ocRwGone(); }
});
setInterval(()=>{ if(OCX.box) ocBox(); if(OCX.open&&!ocCanChat()) ocClose(); if(OCQ.open&&!ocCanChat()) ocQcClose(); },500);
ocUI();
