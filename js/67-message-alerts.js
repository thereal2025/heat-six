// Heat Six · Message alerts, and what the game's makers can do from a chat: stop someone's game to ask something, and see their game.
//   Alerts   · a message that arrives while you play is a big card at the top of the screen (U, or View on a controller, answers it).
//              Friends, groups and the game's makers get the big card; anyone else gets the small notice, so strangers can't fill a screen.
//              Opening the game (or coming back to its tab) with new messages shows a full screen: read them, or continue.
//   Instant  · Appwrite tells the game about new rows the moment they're added (msaLive). When that connection can't be made, the game
//              looks every 30 seconds instead (and every 90 in 60-friends.js, as before).
//   Stop     · an owner's account adds a 'stop' row to the gifts table (only owners can add there). The player's game stands still and shows
//              the chat with that owner. It carries on from the same spot when the row is taken away, when the owner leaves the chat, or,
//              if the owner goes quiet for 2 minutes, whenever the player likes. Nobody can be stuck.
//   See      · an owner's account adds a 'watch' row with the address of its own PeerJS connection. The player's game connects to it and
//              sends a small picture of the game's own canvas (never the rest of the computer, never chats or typing), about 9 a second.
//              While that happens there's always a notice on the player's screen, with a way to stop it that lasts 10 minutes.
//   'maker' rows (one per owner) say which accounts are the makers, so their messages count as the makers' for everyone.
// The player's side answers with 'hold' records in the events table (on: it's on their screen, left: they went back to playing).

const MSA={live:false,key:'',lvT:0,sub:null,mock:false,told:new Set(),away:[],back:0,want:0,first:false,ready:false,pulling:false,again:false,cq:[],room:'',rk:'KeyU',cardT:0,ctlT:0,mkT:0,mkOk:false,rdT:0,rdV:'',rdOk:false,done:null,pend:null,holding:false,
  makers:new Set(),hold:null,share:null,noW:0,stop:null,see:null,arm:0,force:false,ret:'',sel:0,fl:null,title:document.title,ownDone:false,barK:'',hidT:0};
const MSAQUIET=120000, MSAOLD=900000, MSADK='heatsix-msadone', MSAFK='heatsix-msafull';
// the key that answers a message: U, or the next free one if this player uses U for something
function msaKeyPick(){ const used=new Set(KBA.map(a=>BIND.kb&&BIND.kb[a[0]]||a[2])); return ['KeyU','KeyI','KeyG','KeyB'].find(k=>!used.has(k))||'KeyU'; }
function msaDone(){ if(!MSA.done){ try{ MSA.done=JSON.parse(localStorage.getItem(MSADK)||'[]'); }catch(e){} if(!Array.isArray(MSA.done)) MSA.done=[]; } return MSA.done; }
function msaDoneAdd(id){ const D=msaDone(); if(!id||D.includes(id)) return; D.push(id); if(D.length>60) D.splice(0,D.length-60); try{ localStorage.setItem(MSADK,JSON.stringify(D)); }catch(e){} }
const msaAge=r=>Date.now()-(Date.parse(r.$createdAt)||+r.t||0);
const msaPlaying=()=>!$('hud').hidden;

document.body.insertAdjacentHTML('beforeend',`<div id="msaC" hidden><div class="msav" id="msaCA"></div><div class="msat"><small id="msaCK"></small><b id="msaCN"></b><p id="msaCT"></p></div><div class="msar" id="msaCR"></div></div>
<div id="msaF" hidden><div class="msaf"><div class="msai"><svg viewBox="0 0 96 72" aria-hidden="true"><path d="M8 3h80a6 6 0 0 1 6 6v54a6 6 0 0 1-6 6H8a6 6 0 0 1-6-6V9a6 6 0 0 1 6-6z" fill="#f6efe2"/><path d="M5 8l43 33L91 8" fill="none" stroke="#15161a" stroke-width="5" stroke-linejoin="round"/></svg><i id="msaFN"></i></div>
  <h1 id="msaFT"></h1><div id="msaFL"></div><div class="msab"><button tabindex="-1" data-a="read"></button><button tabindex="-1" data-a="go">Continue</button></div><p class="cmkeys" id="msaFK"></p></div></div>
<div id="msaP" hidden><i></i><span id="msaPT"></span><button tabindex="-1" id="msaPB">Stop</button></div>
<div id="msaW" hidden><div class="msawh"><b id="msaWN"></b><span id="msaWS"></span><button tabindex="-1" id="msaWB">Stop watching</button></div><div class="msawv"><video id="msaWV" muted autoplay playsinline></video><p id="msaWM"></p></div><p id="msaWI"></p></div>`);
$('cmSub').insertAdjacentHTML('afterend','<div id="msaB" hidden></div>');

// ================= the big card =================
function msaCard(o){ $('msaCK').textContent=o.k||'New message'; $('msaCN').textContent=o.n||''; $('msaCT').textContent=o.x||''; $('msaCA').textContent=(o.n||'?').slice(0,1).toUpperCase();
  MSA.room=o.room||''; MSA.rk=msaKeyPick(); msaCardHint();
  const c=$('msaC'); c.hidden=false; c.classList.remove('in'); void c.offsetWidth; c.classList.add('in'); MSA.cardT=performance.now()+Math.min(15000,7500+(o.x||'').length*45);
  blip(660,.1,'sine',.14); setTimeout(()=>blip(990,.16,'sine',.14),110); rumble(.35,.6,200); }
function msaCardHint(){ const r=$('msaCR'), can=!!MSA.room&&!CUT.on&&['play','pause','start'].includes(state), h=can?cmHint([['View',keyName(MSA.rk),'to answer']]):''; if(r.innerHTML!==h) r.innerHTML=h; r.hidden=!h; }
function msaCardOff(){ if($('msaC').hidden) return; $('msaC').hidden=true; MSA.cq=[]; MSA.room=''; }
const msaCardOn=()=>!$('msaC').hidden;
$('msaC').addEventListener('click',()=>msaAnswer());
// who gets the big card
const msaBig=m=>{ const c=budChat(m.room); return !!c&&(!c.dm||budRel(m.by)==='friend'||MSA.makers.has(m.by)); };
function msaText(m){ const x=BUD.dec.get(m.$id); return x==null?'Open Friends to read it.':x.length>170?x.slice(0,170)+'…':x; }
// new messages (from the instant connection, or found by looking): each one is announced once
// (until msaFirst has looked, everything counts as "while you were away" and gets the full screen instead)
function msaNews(L){ if(!MSA.ready) return; L=L.filter(m=>!MSA.told.has(m.$id)&&(+m.t||0)>budRdT(m.room)); if(!L.length) return; for(const m of L) MSA.told.add(m.$id); budBadge();
  if(document.hidden||performance.now()<MSA.back){ MSA.away.push(...L); if(document.hidden) msaTitle(MSA.away.length); else { MSA.want=MSA.want||2; msaTick(); } return; }
  if(budOpenNow()){ blip(990,.05,'sine',.05); if(BUD.conv||BUD.gopt||BUD.pick||BUD.nm) cmMsg('New message from '+budName(L[L.length-1].by)+'.'); else if(!BUD.search) cmRender(); return; }
  const B=L.filter(msaBig), S=L.length-B.length;
  if(B.length){ if(!msaCardOn()) MSA.cq=[]; MSA.cq.push(...B); const m=B[B.length-1], c=budChat(m.room), n=MSA.cq.length;
    msaCard({k:MSA.makers.has(m.by)&&c.dm?'Message from the game\'s maker':n>1?n+' new messages':c.dm?'New message':'New message in '+c.name,n:budName(m.by),x:msaText(m),room:m.room}); }
  else if(S) toast((S===1?'New message from '+budName(L[0].by):S+' new messages')+'. Open Friends to read '+(S===1?'it':'them')+'.','gold'); }
function msaTitle(n){ document.title=n?'('+n+') New message'+(n>1?'s':'')+' · '+MSA.title:MSA.title; }
// opens a chat from wherever you are; from the game itself, closing it goes straight back to playing
function msaChat(id){ msaCardOff(); if(state==='cm'){ if(CM.view==='fr'){ BUD.gopt=BUD.pick=BUD.nm=null; if(id) budConvOpen(id); return true; } cmClose(); }
  if(state==='start'||state==='pause') budOpen(state); else if(state==='play'&&!CUT.on&&P.lock<=0){ for(const k in keys) keys[k]=false; closePhone(); cmOpen('fr','msa',{quick:!!id}); holdAudio(true); } else return false;
  if(id) budConvOpen(id); return true; }
function msaAnswer(){ if(!msaCardOn()||!MSA.room||MSA.hold||CUT.on||!['play','pause','start','cm'].includes(state)) return false; return msaChat(MSA.room); }

// ================= the full screen when you open the game or come back to it =================
const msaUn=c=>{ const t0=budRdT(c.id); return (BUD.msgs.get(c.id)||[]).filter(m=>m.by!==BUD.me&&(+m.t||0)>t0&&budRel(m.by)!=='blocked'); };
function msaFSeen(t){ let o={}; try{ o=JSON.parse(localStorage.getItem(MSAFK)||'{}')||{}; }catch(e){} if(t===undefined) return +o[BUD.me]||0; o[BUD.me]=Math.max(+o[BUD.me]||0,t); try{ localStorage.setItem(MSAFK,JSON.stringify(o)); }catch(e){} }
// (each message brings the full screen up once: after Continue, the number on the Friends button is the reminder)
function msaFNew(){ const t=msaFSeen(); return budChats().some(c=>c.un>0&&msaUn(c).some(m=>(+m.t||0)>t)); }
function msaFull(){ const L=budChats().filter(c=>c.un>0), n=L.reduce((a,c)=>a+c.un,0); if(!n) return false; msaCardOff(); MSA.away=[]; MSA.ret=state; MSA.sel=0; MSA.fl=L; state='ntf'; msRelease(); for(const k in keys) keys[k]=false;
  let last=0; for(const c of L) for(const m of msaUn(c)) last=Math.max(last,+m.t||0); msaFSeen(last); MSA.rdT=MSA.rdT||Date.now();
  $('msaFN').textContent=n>99?'99+':n; $('msaFT').textContent=n===1?'You have a new message':'You have '+n+' new messages';
  $('msaFL').innerHTML=L.slice(0,4).map(c=>{ const U=msaUn(c), m=U[U.length-1], mk=c.dm&&MSA.makers.has(c.uid);
    return `<div class="msafr" data-c="${cmEsc(c.id)}"><div class="msav">${cmEsc(c.name.slice(0,1).toUpperCase())}</div><div class="msat"><b>${cmEsc(c.name)}${mk?' <em>Made the game</em>':''}</b><p>${m?(c.dm?'':cmEsc(budName(m.by))+': ')+cmEsc(msaText(m)):''}</p></div>${c.un>1?`<i>${c.un>99?'99+':c.un}</i>`:''}</div>`; }).join('')
    +(L.length>4?`<p class="msamo">and ${L.length-4} more chat${L.length>5?'s':''}</p>`:'');
  document.querySelector('#msaF [data-a="read"]').textContent=n===1?'Read it':'Read them'; $('msaF').hidden=false; msaFHL(); chime(); rumble(.35,.6,220);
  if(MSA.ret==='play') setTimeout(()=>{ if(state==='ntf'&&MSA.ret==='play') holdAudio(true); },900); return true; }
function msaFHL(){ document.querySelectorAll('#msaF .msab button').forEach((b,i)=>b.classList.toggle('on',i===MSA.sel)); $('msaFK').innerHTML=cmHint([['A','Enter','choose'],['D-pad','←/→','pick'],['B','Esc','continue']]); }
function msaFMove(){ MSA.sel=1-MSA.sel; msaFHL(); cmSel(); }
function msaFOff(){ if(state!=='ntf') return; $('msaF').hidden=true; state=MSA.ret; if(state==='play') holdAudio(false); if(state==='start'||state==='pause') scrHL(state); }
function msaFGo(read,id){ if(state!=='ntf') return; const L=MSA.fl||[]; msaFOff(); if(!read){ uiSnd('back'); return; } uiSnd('select'); BUD.tab=0; msaChat(id||(L.length===1?L[0].id:'')); }
$('msaF').addEventListener('click',e=>{ const b=e.target.closest('[data-a]'), r=e.target.closest('[data-c]'); if(b) msaFGo(b.dataset.a==='read'); else if(r) msaFGo(true,r.dataset.c); });
{ const ms0=menuStill; menuStill=function(){ return ms0()||(state==='ntf'&&msaPlaying()); }; }

// ================= keys and buttons =================
addEventListener('keydown',e=>{
  if(state==='ntf'){ e.preventDefault(); e.stopImmediatePropagation(); setInput('kb'); if(e.repeat) return; const c=e.code;
    if(c==='Enter'||c==='NumpadEnter'||c==='Space') msaFGo(MSA.sel===0); else if(c==='Escape'||c==='Backspace') msaFGo(false); else if(/^Arrow|^Key[ADWS]$/.test(c)||c==='Tab') msaFMove(); else msaFHL(); return; }
  if(e.code===MSA.rk&&!e.repeat&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&!typing(e)&&msaCardOn()&&state!=='cm'&&msaAnswer()){ e.preventDefault(); e.stopImmediatePropagation(); setInput('kb'); } },true);
{ const rp0=readPad; readPad=function(){ const card=msaCardOn()&&!!MSA.room&&!CUT.on&&(state==='play'||state==='pause'||state==='start');
    if(state!=='ntf'&&!card) return rp0(); const gp=getPad(); if(!gp) return rp0();
    const now=gp.buttons.map(b=>!!(b&&b.pressed)), pv=PAD.prev||[], edge=i=>now[i]&&!pv[i], keep=()=>{ PAD.prev=now; PAD.prevV=PADN.map((_,i)=>{ const j=PADMAP[i]; return j>=0&&!!now[j]; }); };
    if(state!=='ntf'){ if(edge(8)){ setInput('pad'); if(msaAnswer()){ keep(); return; } } return rp0(); }
    PAD.on=true; PAD.lx=PAD.ly=PAD.rx=PAD.ry=PAD.lt=PAD.rt=0; PAD.a=PAD.rb=PAD.lb=false; if(now.some(Boolean)&&inputMode!=='pad'){ setInput('pad'); msaFHL(); }
    const a=edge(0)||edge(9), b=edge(1), mv=edge(12)||edge(13)||edge(14)||edge(15); keep(); if(a) msaFGo(MSA.sel===0); else if(b) msaFGo(false); else if(mv) msaFMove(); }; }

// ================= instant: told about new rows as they're added =================
function msaIds(){ const S=new Set(); for(const A of BUD.msgs.values()) for(const m of A) S.add(m.$id); return S; }
async function msaPull(by){ if(!BUD.ok) return; if(MSA.pulling){ MSA.again=true; return; } MSA.pulling=true;
  try{ do{ MSA.again=false; const had=msaIds(); if(by&&!BUD.people.has(by)) await budLoad(); await budRecent(BUD.since);
      const L=[]; for(const A of BUD.msgs.values()) for(const m of A) if(!had.has(m.$id)&&m.by!==BUD.me&&budRel(m.by)!=='blocked') L.push(m);
      L.sort((a,b)=>(+a.t||0)-(+b.t||0)); const open=budOpenNow()&&!document.hidden?BUD.conv:'', here=L.filter(m=>!!open&&m.room===open);
      if(here.length){ for(const m of here) MSA.told.add(m.$id); blip(990,.05,'sine',.05); budMsgsDraw(); } msaNews(L.filter(m=>!here.includes(m))); budBadge(); by=''; }while(MSA.again); }
  catch(e){} finally{ MSA.pulling=false; } }
function msaEvent(e){ let tb='', id='', op=''; for(const n of (e&&e.events)||[]){ const m=/^tablesdb\.\w+\.tables\.(\w+)\.rows\.([\w.-]+)\.(create|update|delete)$/.exec(n); if(m){ tb=m[1]; id=m[2]; op=m[3]; break; } }
  const r=(e&&e.payload)||{}; if(!tb) return;
  if(tb==='msgs'){ if(op==='create'&&BUD.ok&&r.by!==BUD.me&&typeof r.room==='string'&&(r.room.includes(BUD.me)||BUD.rooms.has(r.room))) msaPull(r.by); }
  else if(tb==='links'){ if(op!=='delete'&&BUD.ok&&r.a!==BUD.me&&budInb().includes(r.b)) budBg(); }
  else if(tb==='gifts'){ if(op==='delete'){ if(MSA.hold&&MSA.hold.id===id) msaHoldEnd(); if(MSA.pend&&MSA.pend.$id===id) MSA.pend=null; return; } if(op!=='create') return;
    if(r.kind==='maker'){ msaMaker(r); return; } if(!cmMyPid(r.pid)) return; if(r.kind==='stop'||r.kind==='watch') msaCtl(Object.assign({$id:id},r)); else if(CMGKIND.includes(r.kind)) cmGiftsCheck(); }
  else if(tb==='events'){ if(op==='create'&&r.kind==='hold') msaAck(r); } }
async function msaLive(){ const u=budUid(), key=(u||'guest')+(CM.own?'+':''); if(MSA.key===key||!window.WebSocket||Date.now()<MSA.lvT) return;
  if(CMMOCK){ MSA.key=key; MSA.live=true; if(!MSA.mock){ MSA.mock=true; CMMOCK.listen(msaEvent); } return; }
  if(!CM.host) return; MSA.key=key; const D=await cmD().catch(()=>null), C=window.HSCloud, A=D&&C&&C.sdk(); if(!A||!A.Realtime){ if(MSA.key===key) MSA.key=''; return; } if(MSA.key!==key) return;
  const old=MSA.sub; MSA.sub=null; MSA.live=false; if(old&&old.s) try{ const q=old.s.close(); if(q&&q.catch) q.catch(()=>{}); }catch(e){}
  const ch=['gifts',...(u?['msgs','links']:[]),...(CM.own?['events']:[])].flatMap(t=>['tablesdb.','databases.'].map(p=>p+CMDB+'.tables.'+t+'.rows')), W={s:null};
  let R=null; try{ R=new A.Realtime(new A.Client().setEndpoint(C.endpoint).setProject(C.project)); MSA.sub=W; const me=()=>MSA.sub===W;
    R.onOpen(()=>{ if(me()){ MSA.live=true; MSA.ctlT=0; if(BUD.ok) msaPull(); } }); R.onClose(()=>{ if(me()) MSA.live=false; }); R.onError(()=>{});
    W.s=await R.subscribe(ch,x=>{ if(me()) msaEvent(x); }); if(!me()&&W.s) W.s.close(); }
  catch(e){ if(MSA.sub===W){ MSA.sub=null; MSA.live=false; MSA.key=''; MSA.lvT=Date.now()+300000; } try{ const q=R&&R.disconnect&&R.disconnect(); if(q&&q.catch) q.catch(()=>{}); }catch(x){} } } // (blocked here: look every 30 seconds, and try again in 5 minutes)

// ---- the owners' rows for this player, and who the owners are ----
function msaMaker(r){ const u=String(r&&r.name||''); if(/^[A-Za-z0-9._-]{1,36}$/.test(u)) MSA.makers.add(u); }
async function msaMakers(){ MSA.mkT=Date.now(); const D=await cmD().catch(()=>null); if(!D||cmSkip()) return; try{ const r=await D.listRows({databaseId:CMDB,tableId:'gifts',queries:[CMQ.eq('pid','maker'),CMQ.lim(20)]}); for(const x of (r&&r.rows)||[]) if(x.kind==='maker') msaMaker(x); MSA.mkOk=true; }catch(e){} }
async function msaCtlCheck(){ MSA.ctlT=Date.now(); if(!CM.reach||cmSkip()||cmNeedName()) return; const D=await cmD().catch(()=>null); if(!D) return; let r=null; const h=MSA.hold;
  try{ r=await D.listRows({databaseId:CMDB,tableId:'gifts',queries:[CMQ.eq('pid',[...new Set([CM.pid,...cmPids()])].filter(cmPidOk).slice(0,90)),CMQ.eq('kind',['stop','watch']),CMQ.lim(20)]}); }catch(e){ return; }
  const L=(r&&r.rows)||[]; if(h&&MSA.hold===h&&!L.some(x=>x.$id===h.id)) msaHoldEnd(); for(const x of L) msaCtl(x); }
function msaCtl(r){ if(msaDone().includes(r.$id)) return; const a=msaAge(r);
  if(r.kind==='stop'&&a<MSAOLD){ if(!MSA.hold&&!MSA.holding) msaHoldOn(r); } else if(r.kind==='watch'&&a<MSAQUIET) msaShareOn(r); }

// ================= stopped by the game's maker (the player's side) =================
async function msaHoldOn(r){ const uid=String(r.name||''); if(!BUD.ok){ MSA.pend=r; return; } MSA.pend=null; MSA.holding=true;
  try{ if(!BUD.people.has(uid)) await budLoad(); }catch(e){} finally{ MSA.holding=false; }
  if(MSA.hold) return; if(uid===BUD.me||!BUD.people.has(uid)||budRel(uid)==='blocked'){ msaDoneAdd(r.$id); return; }
  MSA.makers.add(uid); MSA.hold={id:r.$id,uid,room:budDm(uid),t:Date.now(),n:0,free:false}; MSA.hold.n=msaFrom(); msaCardOff(); if(state==='ntf') msaFOff();
  if(AC) holdAudio(false); chime(); rumble(.6,.8,350); if(document.hidden) msaTitle(1); msaHoldShow(); cmEv('hold',{note:'on:'+r.$id}); cmFlush(); }
const msaFrom=()=>MSA.hold?(BUD.msgs.get(MSA.hold.room)||[]).filter(m=>m.by===MSA.hold.uid).length:0;
const msaHoldUp=()=>state==='cm'&&CM.view==='fr'&&!!MSA.hold&&BUD.conv===MSA.hold.room&&$('cmm').classList.contains('msah');
function msaCmShut(){ for(let i=0;i<3&&state==='cm';i++) cmClose(); }
// the chat opens on top of whatever was on the screen (the game, a shop, a scene, the map...), which waits underneath untouched
function msaHoldShow(){ const H=MSA.hold; if(!H||msaHoldUp()) return; msaCmShut(); if(state==='ntf') msaFOff();
  for(const k in keys) keys[k]=false; const a=document.activeElement; if(a&&a.blur) a.blur(); cmOpen('fr',CMFROM[state]?state:'msa'); $('cmm').classList.add('msah');
  setTimeout(()=>{ if(MSA.hold===H&&state==='cm'&&msaPlaying()) holdAudio(true); },1100); budConvOpen(H.room); }
function msaHoldEnd(mine){ const H=MSA.hold; if(!H) return; MSA.hold=null; msaDoneAdd(H.id); msaCmShut(); $('cmm').classList.remove('msah');
  holdAudio(state==='pause'||state==='map'); if(!document.hidden) msaTitle(0);
  if(mine){ cmEv('hold',{note:'left:'+H.id}); cmFlush(); } else { chime(); msaCard({k:'All done',n:budName(H.uid),x:'Thanks! Your game carries on from where you were.'}); } }
function msaHoldTick(){ const H=MSA.hold; if(!H) return; if(!BUD.ok){ msaHoldEnd(true); return; } const n=msaFrom(); if(n!==H.n){ H.n=n; H.t=Date.now(); }
  if(!msaHoldUp()){ msaHoldShow(); return; } const free=Date.now()-H.t>=MSAQUIET; if(free!==H.free){ H.free=free; budConvRender(); } msaBar(); }

// ================= the owner's side: the bar above a chat =================
const msaOwnChat=()=>{ if(!CM.own||MSA.hold||!budOpenNow()||!BUD.conv||BUD.gopt||BUD.pick||BUD.nm) return null; const c=budChat(BUD.conv); return c&&c.dm&&!c.wait&&(BUD.people.get(c.uid)||{}).pid?c:null; };
function msaBar(){ const b=$('msaB'); let h=''; const H=MSA.hold, c=msaOwnChat();
  if(H&&msaHoldUp()){ const s=Math.max(0,Math.ceil((MSAQUIET-(Date.now()-H.t))/1000)), n=cmEsc(budName(H.uid));
    h=H.free?`<button tabindex="-1" data-m="go" class="on">Keep playing</button><span>${n} has gone quiet, so you can go back to your game.</span>`:`<span>You can play again when ${n} lets you go. If they go quiet, that's in <b>${Math.floor(s/60)}:${String(s%60).padStart(2,'0')}</b>.</span>`; }
  else if(c){ const S=MSA.stop&&MSA.stop.uid===c.uid?MSA.stop:null, W=MSA.see, n=cmEsc(c.name), pad=inputMode==='pad', k=(p,q)=>pad?`<kbd class="pad${p==='X'?' pad-X':''}">${p}</kbd>`:`<kbd>${q}</kbd>`, arm=Date.now()-MSA.arm<4000;
    h=`<button tabindex="-1" data-m="stop" class="${S?'on':arm?'arm':''}">${S?'Let them play':arm?'Press again to stop it':'Stop their game'} ${k('X','Tab')}</button><button tabindex="-1" data-m="see" class="${W?'on':''}">${W?'Stop watching':'See their game'} ${k('LB','F2')}</button>`
      +(S?`<span>${S.st==='on'?`${n}'s game is stopped, with this chat on their screen. It carries on when you press Let them play or leave this chat.`:Date.now()-S.t>45000?`No answer from ${n}'s game. They may not be playing right now.`:`Stopping ${n}'s game…`}</span>`:''); }
  if(h!==MSA.barK){ MSA.barK=h; b.innerHTML=h; } b.hidden=!h; }
$('msaB').addEventListener('click',e=>{ const b=e.target.closest('[data-m]'); if(!b) return; const m=b.dataset.m; if(m==='go') cmBack(); else if(m==='stop') msaStopPress(); else msaSeePress(); });
const msaRow=(id,d)=>cmRun(D=>D.createRow({databaseId:CMDB,tableId:'gifts',rowId:id,data:d})), msaRowDel=id=>cmRun(D=>D.deleteRow({databaseId:CMDB,tableId:'gifts',rowId:id})).catch(()=>{});
async function msaStopPress(){ const c=msaOwnChat(); if(!c) return; if(MSA.stop){ msaStopEnd(true); return; }
  if(Date.now()-MSA.arm>=4000){ MSA.arm=Date.now(); cmSel(); msaBar(); return; } MSA.arm=0; const S=MSA.stop={id:cmId('k'),uid:c.uid,pid:BUD.people.get(c.uid).pid,name:c.name,t:Date.now(),st:'wait',pt:Date.now()}; cmOk(); msaBar();
  try{ await msaRow(S.id,{pid:S.pid,kind:'stop',n:0,t:S.t,name:BUD.me}); if(MSA.stop!==S) msaRowDel(S.id); }catch(e){ if(MSA.stop===S) MSA.stop=null; cmMsg(e.cm==='deny'?'Only the owners\' accounts can do that.':'That didn\'t go through. Try again.',true); cmBad(); msaBar(); } }
function msaStopEnd(say){ const S=MSA.stop; if(!S) return; MSA.stop=null; msaRowDel(S.id); if(say){ cmOk(); cmMsg(S.st==='on'?S.name+' can play again.':'Never mind, then.'); } msaBar(); }
function msaAck(r){ const S=MSA.stop, n=String(r&&r.note||''); if(!S) return; if(n==='on:'+S.id){ if(S.st!=='on'){ S.st='on'; cmOk(); } } else if(n==='left:'+S.id){ MSA.stop=null; msaRowDel(S.id); cmMsg(S.name+' went back to playing.'); } msaBar(); }
async function msaAckLook(){ const S=MSA.stop; if(!S) return; S.pt=Date.now(); try{ const r=await cmRun(D=>D.listRows({databaseId:CMDB,tableId:'events',queries:[CMQ.eq('pid',S.pid),CMQ.eq('kind','hold'),CMQ.desc('t'),CMQ.lim(5)]})); for(const x of ((r&&r.rows)||[]).reverse()) msaAck(x); }catch(e){} }
// an owner's game: says once that this account is a maker, and clears away old stop and watch rows
async function msaOwner(){ const me=budUid(); if(!CM.own||!me) return; try{ await msaMakers(); if(!MSA.makers.has(me)) await msaRow('maker-'+me,{pid:'maker',kind:'maker',n:0,t:Date.now(),name:me}).catch(()=>{}); MSA.makers.add(me);
    const L=await cmList('gifts',[CMQ.eq('kind',['stop','watch'])],100); for(const x of L) if(msaAge(x)>MSAOLD||x.kind==='stop'&&x.name===me&&!(MSA.stop&&MSA.stop.id===x.$id)) msaRowDel(x.$id); }catch(e){} }
function msaOwnSync(){ if(CM.own&&!MSA.ownDone&&budUid()){ MSA.ownDone=true; setTimeout(msaOwner,1000); } else if(!CM.own&&MSA.ownDone){ MSA.ownDone=false; msaStopEnd(); msaSeeEnd(); } }

// ---- on the dashboard's page about a player ----
function msaDash(p,A,btn){ if(cmMyPid(p.pid)) return ''; const u=[...BUD.people.values()].find(x=>x.pid===p.pid&&x.uid!==BUD.me), n=cmEsc(p.name||'them'), row=(f,t,key,l)=>{ const j=A.length; A.push(f); return `<tr data-i="${j}"><td>${t}</td><td class="n">${btn(key,l,l)}</td></tr>`; };
  return '<h3>Right now</h3><table class="cmtab cmgift">'+(u?row(()=>{ if(!BUD.ok) return; cmOpen('fr',CM.from); budConvOpen(budDm(u.uid)); },`Chat with ${n}. You can stop their game from the chat if it's urgent.`,'ms:c','Chat'):`<tr><td>${n} ${BUD.ok?'hasn\'t set up chat yet (that takes an account), so their game can\'t be stopped for one.':'can be messaged once Friends has loaded.'}</td><td></td></tr>`)
    +row(()=>msaSeeStart(p.pid,p.name||'This player'),`See ${n}'s game. They get a notice that you're watching.`,'ms:s','See it')+'</table>'; }

// ================= seeing someone's game =================
// ---- the player's side: a small copy of the game's picture, sent straight to the owner ----
async function msaShareOn(r){ msaDoneAdd(r.$id); const to=String(r.name||''); if(!/^hsw[a-z0-9]{8,29}$/.test(to)||!window.HSNet||!HSNet.peerNew||!window.RTCPeerConnection) return; if(MSA.share) msaShareEnd();
  const W=MSA.share={to,peer:null,conn:null,call:null,go:false,last:performance.now(),shot:0,cv:null,g:null,name:''}; let p=null; try{ p=await HSNet.peerNew(); }catch(e){} if(MSA.share!==W||!p){ if(p) try{ p.destroy(); }catch(e){} if(MSA.share===W) MSA.share=null; return; }
  W.peer=p; W.last=performance.now(); p.on('error',()=>{ if(MSA.share===W&&!W.go) msaShareEnd(); }); const c=W.conn=p.connect(to,{reliable:true,serialization:'json',metadata:{hsw:1,pid:r.pid}});
  c.on('data',m=>{ if(MSA.share!==W||!m) return; W.last=performance.now(); if(m.t==='hi'&&!W.go) msaShareGo(W,String(m.n||'')); else if(m.t==='bye') msaShareEnd(); }); c.on('close',()=>{ if(MSA.share===W) msaShareEnd(); }); }
function msaShareGo(W,n){ if(Date.now()<MSA.noW){ try{ W.conn.send({t:'no'}); }catch(e){} setTimeout(()=>{ if(MSA.share===W) msaShareEnd(); },800); return; }
  W.go=true; W.name=cmNameErr(n)?'The game\'s maker':cmTidy(n); $('msaPT').textContent=W.name+' is watching your game'; $('msaP').hidden=false; msaPauseB(); // (the notice is up before the first picture goes out)
  if(!MSA.hold) msaCard({k:'Heads up',n:W.name+' is watching your game',x:'They make Heat Six, and they see your game\'s picture. They can\'t see anything else on your computer, or your chats. You can stop it from the pause menu.'});
  const lo=GFX.preset==='classic'||GFX.preset==='low'; W.gap=lo?135:105; W.big=lo?480:640; W.cv=document.createElement('canvas'); W.g=W.cv.getContext('2d',{alpha:false}); msaFit(W); W.g.fillStyle='#15161a'; W.g.fillRect(0,0,W.cv.width,W.cv.height);
  try{ W.st=W.cv.captureStream(10); const tr=W.st.getVideoTracks()[0]; if(tr&&'contentHint' in tr) tr.contentHint='detail'; W.call=W.peer.call(W.to,W.st,{metadata:{hsw:1}}); }catch(e){ msaShareEnd(); return; } stillDirty(); }
// the small picture keeps the window's shape
function msaFit(W){ const el=renderer.domElement, ar=clamp(el.width/Math.max(1,el.height),.4,3), k=Math.min(W.big/ar,W.big*.75), h=Math.round(k/2)*2, w=Math.round(k*ar/2)*2; if(Math.abs(W.cv.width-w)>4||Math.abs(W.cv.height-h)>4){ W.cv.width=w; W.cv.height=h; } }
function msaShot(src){ const W=MSA.share; if(!W||!W.g) return; const now=performance.now(); if(now-W.shot<W.gap) return; W.shot=now; try{ msaFit(W); W.g.drawImage(src||renderer.domElement,0,0,W.cv.width,W.cv.height); }catch(e){} }
{ const g0=gfxRender; gfxRender=function(){ const r=g0.apply(this,arguments); if(MSA.share) msaShot(); return r; }; }
function msaWhere(){ if(document.hidden) return 'In another tab'; if(MSA.hold) return 'Stopped, chatting with you'; if(state==='start') return 'On the title screen'; if(state==='pause') return 'Paused'; if(state==='map') return 'Looking at the map';
  if(state==='menu') return 'In a shop or menu'; if(state==='arcade') return 'Playing an arcade game'; if(state!=='play') return 'In a menu'; if(CUT.on) return 'Watching a scene'; if(P.lock>0) return 'Down'; return P.car?'In a vehicle':'On foot'; }
function msaShareTick(){ const W=MSA.share; if(!W) return; const now=performance.now(); if(now-W.last>25000){ msaShareEnd(); return; } if(!W.go||!W.g) return; $('msaP').classList.toggle('ig',state==='play');
  if(state==='map'){ const c=document.querySelector('#bigmap canvas'); if(c) msaShot(c); }
  else if(state==='arcade'&&ARCU.C){ if(now-W.shot>=W.gap){ W.shot=now; const h=W.cv.height, w=h*ARCU.C.width/ARCU.C.height; W.g.fillStyle='#000'; W.g.fillRect(0,0,W.cv.width,h); try{ W.g.drawImage(ARCU.C,(W.cv.width-w)/2,0,w,h); }catch(e){} } }
  else if(now-W.shot>900){ W.shot=now; W.g.drawImage(W.cv,0,0); stillDirty(); } // (standing still, like on the pause screen: keep a picture going)
  if(now-(W.it||0)>900&&W.conn&&W.conn.open){ W.it=now; const on=msaPlaying(); try{ W.conn.send({t:'i',s:msaWhere(),m:!on?'':ONL.on?'online':'story',c:Math.round(P.cash),h:Math.round(P.hp),a:Math.round(P.armor||0),w:(WEAPONS[P.weapon]||{}).name||'',o:on?String($('objT').textContent||'').slice(0,90):'',r:ONL.on&&ONL.op?rankOf(ONL.op.rp):0}); }catch(e){} } }
function msaShareEnd(mine){ const W=MSA.share; if(!W) return; MSA.share=null; const was=W.go; $('msaP').hidden=true; msaPauseB(); if(mine) MSA.noW=Date.now()+600000; try{ if(W.conn&&W.conn.open) W.conn.send({t:'bye',w:mine?'no':''}); }catch(e){}
  if(W.st) W.st.getTracks().forEach(t=>t.stop()); setTimeout(()=>{ try{ W.call&&W.call.close(); }catch(e){} try{ W.peer&&W.peer.destroy(); }catch(e){} },400); W.g=null; if(was) toast(mine?'Stopped. '+W.name+' can\'t see your game anymore.':W.name+' stopped watching your game.','gold'); }
$('msaPB').addEventListener('click',()=>msaShareEnd(true));
// a button on the pause screen, for controllers and keyboards
$('resume').insertAdjacentHTML('afterend','<button class="play" id="msaPzB" hidden>Stop sharing my game</button>'); $('msaPzB').addEventListener('click',()=>{ if(state==='pause') msaShareEnd(true); });
MTIP.msaPzB=()=>MSA.share?MSA.share.name+' is watching your game. This stops it, and it can\'t start again for 10 minutes.':'';
function msaPauseB(){ const b=$('msaPzB'), h=!(MSA.share&&MSA.share.go); if(b.hidden===h) return; b.hidden=h; if(state==='pause') scrHL('pause'); }

// ---- the owner's side: ask for it, then show it next to the chat (or big, from the dashboard) ----
async function msaSeeStart(pid,name){ if(!CM.own||!pid) return; if(MSA.see){ const same=MSA.see.pid===pid; msaSeeEnd(); if(same) return; }
  const id='hsw'+[...crypto.getRandomValues(new Uint8Array(20))].map(x=>(x%36).toString(36)).join(''), W=MSA.see={pid,name,id,row:cmId('k'),t:Date.now(),st:'ask',peer:null,conn:null,call:null,last:0,hb:0}; $('msaWI').innerHTML=''; msaSeeDraw('Asking '+name+'\'s game…'); cmSel();
  if(!window.HSNet||!HSNet.peerNew||!window.RTCPeerConnection){ W.st='end'; msaSeeDraw('This browser can\'t show it. Try Chrome or Edge.',true); return; }
  let p=null; try{ p=await HSNet.peerNew(id); }catch(e){ if(MSA.see===W){ W.st='end'; msaSeeDraw(HSNet.why(e),true); } return; } if(MSA.see!==W){ try{ p.destroy(); }catch(e){} return; } W.peer=p; W.t=Date.now(); p.on('error',()=>{});
  p.on('connection',c=>{ const m=c.metadata||{}; if(MSA.see!==W||!m.hsw||m.pid!==pid||W.conn){ try{ c.close(); }catch(e){} return; } W.conn=c; W.st='conn'; W.ct=Date.now(); msaSeeDraw(name+'\'s game answered. Connecting…');
    c.on('open',()=>{ try{ c.send({t:'hi',n:cmName()}); }catch(e){} }); c.on('data',d=>msaSeeGot(W,d)); c.on('close',()=>{ if(MSA.see===W&&W.st!=='end') msaSeeStop(W,name+'\'s game closed.'); }); });
  p.on('call',c=>{ if(MSA.see!==W||!W.conn||c.peer!==W.conn.peer){ try{ c.close(); }catch(e){} return; } W.call=c; c.on('stream',s=>{ if(MSA.see!==W||W.st==='end') return; const v=$('msaWV'); if(v.srcObject!==s){ v.srcObject=s; const q=v.play(); if(q&&q.catch) q.catch(()=>{}); } W.st='live'; W.last=Date.now(); msaSeeDraw(''); }); c.answer(); });
  try{ await msaRow(W.row,{pid,kind:'watch',n:0,t:Date.now(),name:id}); }catch(e){ if(MSA.see===W) msaSeeStop(W,e.cm==='deny'?'Only the owners\' accounts can do that.':'That didn\'t go through. Try again.'); } }
function msaSeeGot(W,d){ if(MSA.see!==W||!d||W.st==='end') return; W.last=Date.now(); if(d.t==='no'){ msaSeeStop(W,W.name+' turned this off a few minutes ago. Ask them in the chat first.'); return; } if(d.t==='bye'){ msaSeeStop(W,d.w==='no'?W.name+' stopped sharing their game.':W.name+'\'s game closed.'); return; }
  if(d.t==='i'){ const s=x=>cmEsc(String(x==null?'':x).slice(0,90)), L=[s(d.s)]; if(d.m){ L.push(d.m==='online'?'Online'+(+d.r?', rank '+(+d.r|0):''):'Story'); L.push(money(Math.round(+d.c||0))); L.push('Health '+(+d.h|0)+(+d.a?', armour '+(+d.a|0):'')); if(d.w) L.push(s(d.w)); } $('msaWI').innerHTML='<b>'+L.join('</b> · <b>')+'</b>'+(d.o?'<br>'+s(d.o):''); } }
function msaSeeDraw(t,bad){ const W=MSA.see; if(!W) return; $('msaWN').textContent=W.name+'\'s game'; $('msaWS').textContent=W.st==='live'?'Live':''; $('msaWM').textContent=t; $('msaWM').hidden=!t; $('msaWM').classList.toggle('bad',!!bad); $('msaWB').textContent=W.st==='end'?'Close':'Stop watching'; msaSeePlace(); msaBar(); }
function msaSeePlace(){ const w=$('msaW'), on=!!MSA.see&&state==='cm'; w.hidden=!on; if(on) w.classList.toggle('big',CM.view!=='fr'); }
function msaSeeStop(W,t){ if(MSA.see!==W) return; W.st='end'; msaSeeClose(W); $('msaWV').srcObject=null; msaSeeDraw(t,true); }
function msaSeeClose(W){ msaRowDel(W.row); try{ W.conn&&W.conn.open&&W.conn.send({t:'bye'}); }catch(e){} setTimeout(()=>{ try{ W.peer&&W.peer.destroy(); }catch(e){} },400); }
function msaSeeEnd(){ const W=MSA.see; if(!W) return; MSA.see=null; if(W.st!=='end') msaSeeClose(W); $('msaWV').srcObject=null; $('msaWI').innerHTML=''; $('msaW').hidden=true; msaBar(); }
function msaSeePress(){ if(MSA.see){ msaSeeEnd(); cmSel(); return; } const c=msaOwnChat(); if(c) msaSeeStart(BUD.people.get(c.uid).pid,c.name); }
$('msaWB').addEventListener('click',()=>msaSeeEnd());
function msaSeeTick(){ const W=MSA.see; if(!W) return; if(state!=='cm'){ msaSeeEnd(); return; } msaSeePlace(); const now=Date.now(); if(W.conn&&W.conn.open&&now-W.hb>5000){ W.hb=now; try{ W.conn.send({t:'hb'}); }catch(e){} }
  if(W.st==='ask'&&now-W.t>45000) msaSeeStop(W,'No answer. '+W.name+' may not be playing right now, or their game needs a refresh to get the newest version.');
  else if(W.st==='conn'&&now-W.ct>25000) msaSeeStop(W,W.name+'\'s game answered, but the picture can\'t get through. School and work Wi-Fi often blocks this.');
  else if(W.st==='live'&&now-W.last>20000) msaSeeStop(W,'Lost the connection to '+W.name+'\'s game.'); }

// ================= into the Friends screen (60-friends.js) =================
{ const r0=budConvRender; budConvRender=function(){ const r=r0.apply(this,arguments), H=MSA.hold; if(H&&BUD.conv===H.room){ const pad=inputMode==='pad', n=budName(H.uid); $('cmT').textContent='Hold on a second!'; $('cmSt').innerHTML='';
      $('cmSub').innerHTML='<b>'+cmEsc(n)+'</b>, who makes Heat Six, stopped your game to ask you something. Nothing is lost: it carries on from this exact spot.';
      if(!(pad&&BUD.comp)) $('cmK').innerHTML=pad?cmHint([['A','','write'],['D-pad','','scroll'],...(H.free?[['B','','keep playing']]:[])]):cmHint([[0,'Enter','send'],[0,'PgUp/PgDn','scroll'],...(H.free?[[0,'Esc','keep playing']]:[])]); }
    msaBar(); return r; }; }
{ const r0=budRender; budRender=function(){ const r=r0.apply(this,arguments); msaBar(); return r; }; }
{ const b0=cmBack; cmBack=function(){ const H=MSA.hold;
    if(H){ if(BUD.comp&&inputMode==='pad'){ budBack(); return; } if(H.free) msaHoldEnd(true); else { cmBad(); cmMsg(budName(H.uid)+' will let you go in a moment. Write your answer here.'); } return; }
    if(MSA.see&&CM.view!=='fr'){ msaSeeEnd(); return; }
    if(CM.view==='fr'&&CM.opt.quick&&BUD.conv&&!BUD.gopt&&!BUD.pick&&!BUD.nm&&!(BUD.comp&&inputMode==='pad')){ cmClose(); return; } return b0.apply(this,arguments); }; }
{ const c0=cmClose; cmClose=function(){ const was=state==='cm', q=was&&CM.from==='msa', r=c0.apply(this,arguments); if(was&&state!=='cm'){ $('cmm').classList.remove('msah'); $('msaB').hidden=true; MSA.barK=''; $('msaW').hidden=true; if(q&&!MSA.hold&&state==='play') holdAudio(false); } return r; }; }
{ const s0=cmShow; cmShow=function(){ $('msaB').hidden=true; MSA.barK=''; return s0.apply(this,arguments); }; }
{ const a0=budAct; budAct=function(k){ if((k==='x'||k==='x2')&&budTyping()&&msaOwnChat()){ msaStopPress(); return; } return a0.apply(this,arguments); }; }
{ const k0=budKey; budKey=function(e){ if(e.code==='F2'&&msaOwnChat()){ e.preventDefault(); if(!e.repeat) msaSeePress(); return; } return k0.apply(this,arguments); }; }
{ const p0=budPad; budPad=function(edge){ if(!budKbdOn()&&msaOwnChat()&&edge(4)){ msaSeePress(); return; } return p0.apply(this,arguments); }; }

// ================= keeping an eye on it all =================
// What's been read follows the account from computer to computer: the account's preferences keep how far each chat was read (a short code for the
// chat, and the time in seconds), and up to when the full screen has been shown.
const msaHash=t=>{ let h=5381; for(let i=0;i<t.length;i++) h=(h*33^t.charCodeAt(i))>>>0; return h.toString(36); };
function msaReadPack(){ const o={_:Math.ceil(msaFSeen()/1000)}; for(const c of budChats().filter(c=>!c.wait).slice(0,40)){ const t=budRdT(c.id); if(t) o[msaHash(c.id)]=Math.ceil(t/1000); } return JSON.stringify(o); }
function msaReadPush(){ if(!MSA.rdT||!BUD.ok||!MSA.rdOk) return; MSA.rdT=0; const v=msaReadPack(); if(v===MSA.rdV) return; MSA.rdV=v; budPrefSet('hsr',v).catch(()=>{ MSA.rdV=''; }); }
{ const m0=budMarkRead; budMarkRead=function(){ const t=budRdT(BUD.conv), r=m0.apply(this,arguments); if(budRdT(BUD.conv)!==t) MSA.rdT=MSA.rdT||Date.now(); return r; }; }
// Friends is ready for the first time this visit: anything new since last time?
async function msaFirst(){ MSA.first=true; MSA.rdOk=false; const me=BUD.me, R=budRead(); let o=null, got=false; try{ const v=await budPrefGet('hsr'); got=true; MSA.rdV=v||''; o=JSON.parse(v||'null'); }catch(e){} if(!BUD.ok||BUD.me!==me) return; let ch=false;
  for(const [id,A] of BUD.msgs){ let t=o?(+o[msaHash(id)]||0)*1000:0; for(const m of A) if(m.by===me) t=Math.max(t,+m.t||0); if(t>budRdT(id)){ R[me+'>'+id]=t; ch=true; } } // (a chat you've answered in was read up to there)
  if(ch){ try{ localStorage.setItem(BUDRK,JSON.stringify(R)); }catch(e){} budBadge(); } if(o&&+o._) msaFSeen(+o._*1000); MSA.rdOk=got; MSA.rdT=Date.now();
  for(const id of msaIds()) MSA.told.add(id); MSA.ready=true; if(msaFNew()) MSA.want=1; }
function msaTick(){ const now=Date.now(), pn=performance.now(); if(msaCardOn()){ if(pn>MSA.cardT||state==='ntf'||budOpenNow()&&MSA.room&&MSA.room===BUD.conv) msaCardOff(); else msaCardHint(); }
  msaOwnSync(); if(!BUD.ok) MSA.first=MSA.ready=false; else if(!MSA.first&&BUD.st==='ok') msaFirst();
  if(MSA.want&&BUD.ok&&!document.hidden&&!MSA.hold&&!MSA.pend&&(MSA.mkOk||now-MSA.mkT>4000)){ if(!budUnreadAll()||budOpenNow()||!msaFNew()){ MSA.want=0; MSA.away=[]; }
    else if(state==='start'||state==='pause'||state==='play'&&!CUT.on&&P.lock<=0&&(MSA.want===1||!ONL.on)){ MSA.want=0; msaFull(); }
    else if(state==='play'&&!CUT.on&&MSA.want===2){ MSA.want=0; const n=budUnreadAll(), m=MSA.away[MSA.away.length-1]||(budChats().find(c=>c.un>0)||{}).lm; MSA.away=[]; if(m) msaCard({k:n>1?n+' new messages':'New message',n:budName(m.by),x:msaText(m),room:m.room}); } }
  if(MSA.rdT&&now-MSA.rdT>6000) msaReadPush();
  if(MSA.pend){ if(msaAge(MSA.pend)>MSAOLD) MSA.pend=null; else if(BUD.ok&&!MSA.holding) msaHoldOn(MSA.pend); }
  msaHoldTick(); msaShareTick(); msaSeeTick(); if(MSA.arm&&now-MSA.arm>=4000){ MSA.arm=0; msaBar(); }
  if(MSA.stop){ const S=MSA.stop, c=msaOwnChat(); if(!c||c.uid!==S.uid) msaStopEnd(); else { if(S.st==='wait'&&now-S.pt>5000&&now-S.t<120000) msaAckLook(); msaBar(); } }
  if(!CM.reach||document.hidden) return; msaLive();
  if(BUD.ok&&!MSA.live&&now-BUD.bgT>30000&&!budOpenNow()&&!cmAfk()) budBg();
  if(!cmNeedName()&&now-MSA.ctlT>(MSA.hold?8000:MSA.live?90000:20000)) msaCtlCheck();
  if(budUid()&&now-MSA.mkT>(MSA.mkOk?1800000:60000)) msaMakers(); }
setInterval(msaTick,500); setInterval(()=>{ if(MSA.share&&(state==='arcade'||state==='map')) msaShareTick(); },130);
document.addEventListener('visibilitychange',()=>{ if(document.hidden){ MSA.hidT=Date.now(); msaReadPush(); return; } msaTitle(0); MSA.back=performance.now()+4000; if(MSA.away.length) MSA.want=MSA.want||2; if(BUD.ok&&Date.now()-MSA.hidT>15000) msaPull(); MSA.ctlT=0; });
addEventListener('pagehide',()=>{ for(const W of [MSA.share,MSA.see]) if(W&&W.conn) try{ W.conn.send({t:'bye'}); }catch(e){} });
