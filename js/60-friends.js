// Heat Six · Friends and private chat: add friends, chat one to one, and make group chats (title screen and pause menu → Friends).
// Only for players signed in to an account, because the account is what proves who is who. It all lives in four Appwrite tables in the
// database 'hs' (tools/appwrite-setup.mjs makes them). Each has row security: any signed-in player can read the rows, and only the player
// who wrote a row can change or delete it.
//   people · one row per signed-in player with a username (the row id is their account id): username, player id, public key, last seen.
//            It's made by itself in the background the first time they play signed in (budStart), so others can reach them.
//   links  · friend requests and friendships: a row from a to b. 'friend' = a wants to be friends with b, 'no' = a declined or removed
//            them, 'block' = a blocked b, 'left' = a left the group chat b. A 'friend' row each way makes two players friends.
//            b can also be 'p:<player id>': a request to someone who hasn't set up chat yet. Once they have, the sender's game turns it
//            into an ordinary request to their account (budAlias).
// Find players lists everyone with a username (from the names table), set up or not. Anyone can message anyone they haven't blocked
// (and who hasn't blocked them). Messages to someone who hasn't set up chat can't be locked for them yet, so they wait on the sender's
// computer ('heatsix-budwait') and are locked and sent the first time the sender's game sees that person has set up (budWaitGo).
//   rooms  · group chats: who made it, who's in it, its name and its key for each member (both locked, see below).
//   msgs   · messages: which chat, who sent it, when, and the text, locked.
// Private: every message is locked (AES-GCM) with a key only the people in that chat have. Each player has a key pair (ECDH P-256): the
// private half stays in their own account's settings ('hsc', which other players can't read), the public half is in 'people'. Two friends
// work out the same chat key from their own private half and the other's public half. A group's key is made by whoever made the group and
// handed to each member locked with the key that pair shares; it changes whenever someone joins or leaves, so newcomers can't read what came
// before and people who left can't read what comes after. Someone reading the tables directly sees who talks to whom and when, never what
// they say or a group's name. Who wrote a row comes from the row's own permissions (Appwrite only lets a player give rights to themselves).
// While Friends is open the lists refresh every 15 seconds and an open chat every 4; while playing, new messages and requests are checked
// every 90 seconds (not while AFK or in a hidden tab) and show up as a toast and a number on the Friends buttons.
// Testing on localhost: ?cmmock=user:alice signs in as "alice" in the pretend backend (CMMOCK.as('bob') switches to bob).

// ================= state =================
const BUD={tab:0,me:'',ok:false,st:'',err:'',people:new Map(),names:new Map(),out:new Map(),inn:new Map(),left:new Map(),rooms:new Map(),msgs:new Map(),dec:new Map(),
  conv:null,comp:false,gopt:null,pick:null,nm:null,search:false,q:'',ai:0,aiRow:-1,rows:[],loadT:0,convT:0,bgT:0,bgN:0,seenT:0,sendT:0,startT:0,
  since:'',asked:new Set(),read:null,loading:null,ensuring:null,convBusy:false,sending:false,stick:false};
const BUDK={priv:null,pub:'',pair:new Map(),room:new Map()};
const BUDMAX=20, BUDRK='heatsix-budread';
const budUid=()=>{ const u=cmUser(); return u&&u.id?String(u.id):''; };
const budSub=()=>!!(window.crypto&&crypto.subtle&&window.TextEncoder);
const budMine=uid=>['read','update','delete'].map(o=>o+'("user:'+uid+'")');
const budBy=(r,uid)=>!!uid&&!!r&&Array.isArray(r.$permissions)&&r.$permissions.includes('delete("user:'+uid+'")');
// a player who hasn't set up chat yet goes by their player id, as 'p:<pid>'
const budIsP=u=>typeof u==='string'&&u.slice(0,2)==='p:';
const budName=uid=>uid===BUD.me?cmName()||'You':budIsP(uid)?((BUD.names.get(uid.slice(2))||{}).name||budWaitName(uid.slice(2))||'Someone'):(BUD.people.get(uid)||{}).name||'Someone';
const budDm=uid=>'d'+[BUD.me,uid].sort().join('');
// where a request to me can be addressed: my account, or any player id I've had (asked before I set up chat)
const budInb=()=>[BUD.me,...[...new Set([CM.pid,...cmPids()])].filter(cmPidOk).map(p=>'p:'+p)].slice(0,90);
// the account behind a player id, once they've set up chat (by the id itself, or by their username)
function budWho(P){ for(const p of BUD.people.values()) if(p.pid===P&&p.uid!==BUD.me) return p.uid; const n=BUD.names.get(P);
  if(n) for(const p of BUD.people.values()) if(p.k&&p.k===n.k&&p.uid!==BUD.me) return p.uid; return ''; }
// messages waiting for someone who hasn't set up chat (this computer, per account)
const BUDWK='heatsix-budwait';
function budWaitAll(){ try{ const o=JSON.parse(localStorage.getItem(BUDWK)||'{}'); return o&&typeof o==='object'?o:{}; }catch(e){ return {}; } }
function budWait(){ const m=budWaitAll()[BUD.me]; return m&&typeof m==='object'?m:{}; }
function budWaitSave(m){ const o=budWaitAll(); for(const k of Object.keys(m)) if(!Array.isArray(m[k])||!m[k].length) delete m[k];
  if(Object.keys(m).length) o[BUD.me]=m; else delete o[BUD.me]; try{ localStorage.setItem(BUDWK,JSON.stringify(o)); }catch(e){} }
function budWaitName(P){ const L=budWait()[P]; return L&&L[0]&&typeof L[0].n==='string'?L[0].n:''; }
const budOpenNow=()=>state==='cm'&&CM.view==='fr';

// the account's settings (the pretend backend keeps its own)
function budPrefGet(k){ if(CMMOCK) return CMMOCK.prefGet(k); const C=window.HSCloud; return C&&C.prefGet?C.prefGet(k):Promise.reject(new Error('offline')); }
function budPrefSet(k,v){ if(CMMOCK) return CMMOCK.prefSet(k,v); const C=window.HSCloud; return C&&C.prefSet?C.prefSet(k,v):Promise.reject(new Error('offline')); }

// the tables (a missing table only says "opens soon" here: it doesn't switch off the rest of the community screens)
async function budRun(f){ const D=await cmD().catch(()=>null); if(!D){ const e=new Error('offline'); e.cm=CM.reach?'net':'here'; throw e; }
  try{ return await f(D); }catch(e){ if(!e.cm) e.cm=cmKind(e); throw e; } }
async function budList(tb,qs,max){ max=max||1000; const out=[]; let after=null;
  for(let pg=0;pg<10&&out.length<max;pg++){ const Q=qs.concat([CMQ.lim(200)]); if(after) Q.push(CMQ.after(after));
    const r=await budRun(D=>D.listRows({databaseId:CMDB,tableId:tb,queries:Q})), L=(r&&r.rows)||[]; out.push(...L); if(L.length<200) break; after=L[L.length-1].$id; }
  return out; }
function budWhy(e){ const k=e&&e.cm; return k==='soon'?'Friends and chat open soon.':k==='deny'?'Your sign-in ran out. Sign in again on the title screen.':k==='net'?"Can't reach the internet right now."
  :k==='here'?'Friends and chat work on the Heat Six website: thereal2025.github.io/heat-six':k==='key'?"Couldn't unlock this chat. Try again in a moment.":k==='busy'?'Too many tries. Wait a minute.':'Something went wrong. Try again.'; }
function budFail(e){ BUD.err=budWhy(e); BUD.st=e&&e.cm==='soon'?'soon':'err'; }

// ================= locks: keys and messages =================
const budTE=window.TextEncoder?new TextEncoder():null, budTD=window.TextDecoder?new TextDecoder():null;
function budB64(u){ const a=new Uint8Array(u); let s=''; for(let i=0;i<a.length;i+=8192) s+=String.fromCharCode.apply(null,a.subarray(i,i+8192)); return btoa(s); }
const budU8=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
async function budEnc(key,text,aad){ const iv=crypto.getRandomValues(new Uint8Array(12)), ct=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:budTE.encode(aad)},key,budTE.encode(text));
  const o=new Uint8Array(12+ct.byteLength); o.set(iv); o.set(new Uint8Array(ct),12); return budB64(o); }
async function budDec(key,b64,aad){ try{ const a=budU8(String(b64||'')); if(a.length<29) return null;
  return budTD.decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:a.subarray(0,12),additionalData:budTE.encode(aad)},key,a.subarray(12))); }catch(e){ return null; } }
const BUDALG={name:'ECDH',namedCurve:'P-256'};
// this player's key pair. Made once; a failed read of the account's settings never makes a new one (that would lock old chats)
async function budKeys(){ if(BUDK.priv) return; const raw=await budPrefGet('hsc'); let o=null; try{ o=JSON.parse(raw||'null'); }catch(e){}
  const S=crypto.subtle;
  if(o&&o.d&&o.d.d&&o.d.x&&o.d.y){ try{ BUDK.priv=await S.importKey('jwk',{kty:'EC',crv:'P-256',x:o.d.x,y:o.d.y,d:o.d.d},BUDALG,false,['deriveKey']); BUDK.pub=o.d.x+'.'+o.d.y; return; }catch(e){} }
  const kp=await S.generateKey(BUDALG,true,['deriveKey']), j=await S.exportKey('jwk',kp.privateKey), d={kty:'EC',crv:'P-256',x:j.x,y:j.y,d:j.d};
  await budPrefSet('hsc',JSON.stringify({d,t:Date.now()}));
  BUDK.priv=await S.importKey('jwk',d,BUDALG,false,['deriveKey']); BUDK.pub=j.x+'.'+j.y; BUDK.pair.clear(); BUDK.room.clear(); }
// the key two players share (the same from both ends)
function budPair(uid){ const pub=uid===BUD.me?BUDK.pub:(BUD.people.get(uid)||{}).pub; if(!pub||!BUDK.priv) return Promise.resolve(null);
  const ck=uid+'|'+pub; let pr=BUDK.pair.get(ck); if(pr) return pr; const [x,y]=pub.split('.');
  pr=crypto.subtle.importKey('jwk',{kty:'EC',crv:'P-256',x,y,ext:true},BUDALG,false,[]).then(k=>crypto.subtle.deriveKey({name:'ECDH',public:k},BUDK.priv,{name:'AES-GCM',length:256},false,['encrypt','decrypt'])).catch(()=>null);
  BUDK.pair.set(ck,pr); return pr; }
// a group's key, version v (handed to this player by whoever made the group)
async function budRoomKey(R,v){ const ck=R.id+':'+v, had=BUDK.room.get(ck); if(had) return had;
  const w=R.keys[v]&&R.keys[v][BUD.me]; if(!w) return null; const pk=await budPair(R.by); if(!pk) return null;
  const raw=await budDec(pk,w,'rk|'+R.id+'|'+v+'|'+BUD.me); if(!raw) return null;
  try{ const k=await crypto.subtle.importKey('raw',budU8(raw),{name:'AES-GCM'},false,['encrypt','decrypt']); BUDK.room.set(ck,k); return k; }catch(e){ return null; } }
// a new group key, locked for each member
async function budWrap(id,v,mem){ const raw=crypto.getRandomValues(new Uint8Array(32)), m={};
  for(const u of mem){ const pk=await budPair(u); if(!pk){ const e=new Error('no key'); e.cm='key'; throw e; } m[u]=await budEnc(pk,budB64(raw),'rk|'+id+'|'+v+'|'+u); }
  const key=await crypto.subtle.importKey('raw',raw,{name:'AES-GCM'},false,['encrypt','decrypt']); BUDK.room.set(id+':'+v,key); return {m,key}; }
async function budLinkId(a,b){ const h=new Uint8Array(await crypto.subtle.digest('SHA-256',budTE.encode(a+'>'+b))); return 'l'+[...h.slice(0,15)].map(x=>x.toString(16).padStart(2,'0')).join(''); }

// ================= friends =================
// 'friend' · 'sent' (waiting for them) · 'asked' (they want to be friends) · 'blocked' (by you) · ''
function budRel(uid){ const o=BUD.out.get(uid), i=BUD.inn.get(uid);
  if(o&&o.kind==='block') return 'blocked'; if(o&&o.kind==='friend') return i&&i.kind==='friend'?'friend':'sent';
  if(i&&i.kind==='friend'&&(!o||(+i.t||0)>(+o.t||0))) return 'asked'; return ''; }
const budBlockedMe=uid=>{ const i=BUD.inn.get(uid); return !!i&&i.kind==='block'; };
const budFriends=()=>[...BUD.people.keys()].filter(u=>u!==BUD.me&&budRel(u)==='friend').sort((a,b)=>budName(a).localeCompare(budName(b)));
const budAsked=()=>[...BUD.inn.keys()].filter(u=>BUD.people.has(u)&&budRel(u)==='asked');
// write my row about b (a player, or a group I'm leaving)
async function budLinkSet(b,kind){ const me=BUD.me, id=await budLinkId(me,b), now=Date.now();
  try{ await budRun(D=>D.updateRow({databaseId:CMDB,tableId:'links',rowId:id,data:{kind,t:now}})); }
  catch(e){ if(e.cm!=='missing') throw e; await budRun(D=>D.createRow({databaseId:CMDB,tableId:'links',rowId:id,data:{a:me,b,kind,t:now},permissions:budMine(me)})); }
  if(kind==='left') BUD.left.set(b,now); else BUD.out.set(b,{$id:id,a:me,b,kind,t:now}); }
async function budDo(f,ok){ if(BUD.busy) return; BUD.busy=true; cmMsg('One moment…'); try{ await f(); cmMsg(ok||''); cmOk(); }catch(e){ cmMsg(budWhy(e),true); cmBad(); } finally{ BUD.busy=false; } budBadge(); cmRender(); }

// ================= chats =================
function budChat(id){ if(!id) return null;
  if(id.slice(0,2)==='w:'){ const P=id.slice(2), U=budWho(P); if(U&&(BUD.people.get(U)||{}).pub) return budChat(budDm(U));
    return BUD.names.has(P)||budWait()[P]?{id,dm:true,wait:true,pid:P,uid:'p:'+P,name:budName('p:'+P)}:null; }
  if(id[0]==='d'){ for(const u of BUD.people.keys()) if(u!==BUD.me&&budDm(u)===id) return {id,dm:true,uid:u,name:budName(u)}; return null; }
  const R=BUD.rooms.get(id); return R?{id,dm:false,R,name:R.name||'Group chat'}:null; }
function budChats(){ const me=BUD.me, U=new Set(budFriends());
  for(const u of BUD.people.keys()) if(u!==me&&!U.has(u)&&budRel(u)!=='blocked'&&(BUD.msgs.get(budDm(u))||[]).length) U.add(u);
  const L=[...U].map(u=>({id:budDm(u),dm:true,uid:u,name:budName(u)}));
  for(const P of Object.keys(budWait())){ const c=budChat('w:'+P); if(c&&c.wait) L.push(c); }
  for(const R of BUD.rooms.values()) if(!((BUD.left.get(R.id)||0)>=R.t)) L.push({id:R.id,dm:false,R,name:R.name||'Group chat'});
  for(const c of L){ if(c.wait){ const W=budWait()[c.pid]||[], w=W[W.length-1]; c.lm=w?{$id:'w',by:me,t:+w.t||0,wait:true,x:String(w.x||'')}:null; c.lt=c.lm?c.lm.t:0; c.un=0; continue; }
    const A=BUD.msgs.get(c.id)||[]; c.lm=A[A.length-1]||null; c.lt=c.lm?+c.lm.t||0:0; c.un=budUnread(c.id); }
  return L.sort((a,b)=>b.lt-a.lt||a.name.localeCompare(b.name)); }
function budCanSend(c){ if(!c) return false; if(c.dm){ if(budRel(c.uid)==='blocked'||budBlockedMe(c.uid)) return false; return !!c.wait||!!(BUD.people.get(c.uid)||{}).pub; } const R=c.R; return R.mem.includes(BUD.me)&&!!(R.keys[R.v]&&R.keys[R.v][BUD.me]); }
// a message counts if its writer really wrote it and belongs in that chat
function budMsgOk(r){ if(!r||typeof r.c!=='string'||!budBy(r,r.by)) return false; const c=budChat(r.room); if(!c) return false;
  if(c.dm) return r.by===BUD.me||r.by===c.uid; const R=c.R; return R.mem.includes(r.by)||(r.v|0)<R.v&&(+r.t||0)<=R.t; }
function budPut(rows){ const fresh=[];
  for(const r of rows){ if(!budMsgOk(r)) continue; let A=BUD.msgs.get(r.room); if(!A) BUD.msgs.set(r.room,A=[]); if(A.some(x=>x.$id===r.$id)) continue; A.push(r); fresh.push(r);
    if(r.$createdAt&&r.$createdAt>BUD.since) BUD.since=r.$createdAt; }
  for(const A of BUD.msgs.values()){ A.sort((a,b)=>(+a.t||0)-(+b.t||0)); if(A.length>80) A.splice(0,A.length-80); } return fresh; }
async function budText(m){ if(BUD.dec.has(m.$id)) return BUD.dec.get(m.$id); const c=budChat(m.room); if(!c) return null;
  const k=c.dm?await budPair(c.uid):await budRoomKey(c.R,m.v|0), t=k?await budDec(k,m.c,m.room+'|'+m.by+'|'+(m.v|0)):null; if(t!=null) BUD.dec.set(m.$id,t); return t; }
const budUnlock=rows=>Promise.all(rows.map(m=>budText(m).catch(()=>null)));
// what's been read, per chat (this computer)
function budRead(){ if(!BUD.read){ try{ BUD.read=JSON.parse(localStorage.getItem(BUDRK)||'{}')||{}; }catch(e){ BUD.read={}; } } return BUD.read; }
function budUnread(id){ const t0=+budRead()[id]||0; return (BUD.msgs.get(id)||[]).filter(m=>m.by!==BUD.me&&(+m.t||0)>t0&&budRel(m.by)!=='blocked').length; }
function budMarkRead(){ const A=BUD.msgs.get(BUD.conv)||[], m=A[A.length-1]; if(!m) return; const R=budRead(); if((+R[BUD.conv]||0)>=(+m.t||0)) return; R[BUD.conv]=+m.t||0;
  try{ localStorage.setItem(BUDRK,JSON.stringify(R)); }catch(e){} budBadge(); }
function budUnreadAll(){ let n=0; for(const c of budChats()) n+=c.un; return n; }

// ================= groups =================
function budRoomParse(r){ if(!r||!r.by||!budBy(r,r.by)) return null; let keys=[]; try{ keys=JSON.parse(r.keys||'[]'); }catch(e){} if(!Array.isArray(keys)) keys=[];
  return {id:r.$id,by:r.by,mem:String(r.mem||'').split(',').filter(Boolean),keys,v:keys.length-1,nmc:String(r.nm||''),name:'',t:+r.t||0}; }
async function budRoomName(R){ const i=R.nmc.indexOf(':'), v=+R.nmc.slice(0,i)|0, k=i>0?await budRoomKey(R,v):null; R.name=k?(await budDec(k,R.nmc.slice(i+1),'nm|'+R.id+'|'+v))||'':''; }
async function budGroupMake(name,uids){ const me=BUD.me, id=cmId('g'), mem=[me,...uids].slice(0,BUDMAX), {m,key}=await budWrap(id,0,mem), now=Date.now();
  const nm='0:'+await budEnc(key,name,'nm|'+id+'|0');
  const r=await budRun(D=>D.createRow({databaseId:CMDB,tableId:'rooms',rowId:id,data:{by:me,mem:','+mem.join(',')+',',keys:JSON.stringify([m]),nm,t:now},permissions:budMine(me)}));
  const R=budRoomParse(r)||{id,by:me,mem,keys:[m],v:0,nmc:nm,t:now}; R.name=name; BUD.rooms.set(id,R); return R; }
// who's in a group changes: a new key for the new set of people (only whoever made the group can do this)
async function budGroupSet(R,mem,name){ mem=[...new Set(mem)].slice(0,BUDMAX); const v=R.keys.length, {m,key}=await budWrap(R.id,v,mem), nmv=name!=null?name:R.name, now=Date.now();
  const keys=R.keys.concat([m]); while(JSON.stringify(keys).length>60000){ const i=keys.findIndex(x=>x&&Object.keys(x).length); if(i<0||i>=keys.length-1) break; keys[i]={}; }
  const nm=v+':'+await budEnc(key,nmv,'nm|'+R.id+'|'+v);
  await budRun(D=>D.updateRow({databaseId:CMDB,tableId:'rooms',rowId:R.id,data:{mem:','+mem.join(',')+',',keys:JSON.stringify(keys),nm,t:now}}));
  Object.assign(R,{mem,keys,v,nmc:nm,t:now,name:nmv}); }
async function budGroupRename(R,name){ const k=await budRoomKey(R,R.v); if(!k){ const e=new Error('key'); e.cm='key'; throw e; } const nm=R.v+':'+await budEnc(k,name,'nm|'+R.id+'|'+R.v);
  await budRun(D=>D.updateRow({databaseId:CMDB,tableId:'rooms',rowId:R.id,data:{nm}})); R.nmc=nm; R.name=name; }

// ================= loading =================
// set up (the first time Friends opens): the key pair, then this player's row in 'people'
async function budSelf(){ const me=BUD.me, n=cmName(), d={name:n,k:cmKey(n),pid:CM.pid,pub:BUDK.pub,seen:Date.now(),t:Date.now()}; let r=null;
  try{ r=await budRun(D=>D.getRow({databaseId:CMDB,tableId:'people',rowId:me})); }catch(e){ if(e.cm!=='missing') throw e; }
  if(!r) await budRun(D=>D.createRow({databaseId:CMDB,tableId:'people',rowId:me,data:d,permissions:budMine(me)}));
  else if(r.name!==d.name||r.pub!==d.pub||r.pid!==d.pid) await budRun(D=>D.updateRow({databaseId:CMDB,tableId:'people',rowId:me,data:{name:d.name,k:d.k,pid:d.pid,pub:d.pub,seen:d.seen}}));
  BUD.seenT=Date.now(); }
function budEnsure(){ if(BUD.ensuring) return BUD.ensuring; BUD.st='load'; BUD.err='';
  return BUD.ensuring=(async()=>{ try{ BUD.me=budUid(); await budKeys(); await budSelf(); BUD.ok=true; await budLoad(); }catch(e){ budFail(e); } finally{ BUD.ensuring=null; } if(budOpenNow()) cmRender(); })(); }
function budLoad(){ if(BUD.loading) return BUD.loading; BUD.loadT=Date.now();
  return BUD.loading=(async()=>{ try{ const me=BUD.me;
      const inb=budInb(), inS=new Set(inb);
      const [pp,lo,li,nn]=await Promise.all([budList('people',[]),budList('links',[CMQ.eq('a',me)]),budList('links',[CMQ.eq('b',inb)]),budList('names',[],3000).catch(()=>[])]);
      const N=new Map(); for(const r of nn){ const p=String(r.pid||''), nm=cmTidy(r.name||''); if(!cmPidOk(p)||nm.length<2) continue; const w=N.get(p); if(!w||(+r.t||0)>w.t) N.set(p,{name:nm,k:cmKey(nm),t:+r.t||0}); }
      if(nn.length||!BUD.names.size) BUD.names=N;
      const P=new Map(); for(const r of pp){ if(!budBy(r,r.$id)) continue; P.set(r.$id,{uid:r.$id,name:cmTidy(r.name)||'Player',k:String(r.k||''),pid:String(r.pid||''),pub:/^[\w-]{20,60}\.[\w-]{20,60}$/.test(r.pub||'')?r.pub:'',seen:+r.seen||0}); }
      BUD.people=P; const O=new Map(), I=new Map(), Lf=new Map(), newer=(M,k,x)=>{ const w=M.get(k); if(!w||(+x.t||0)>=(+w.t||0)) M.set(k,x); };
      for(const x of lo) if(x.a===me&&budBy(x,me)){ if(x.kind==='left'){ if((+x.t||0)>(Lf.get(x.b)||0)) Lf.set(x.b,+x.t||0); } else newer(O,x.b,x); }
      for(const x of li) if(inS.has(x.b)&&x.a!==me&&budBy(x,x.a)&&x.kind!=='left') newer(I,x.a,x);
      // (anything this player changed while the lists were loading is newer than what came back)
      for(const [k,x] of BUD.out) newer(O,k,x); for(const [k,t] of BUD.left) if(t>(Lf.get(k)||0)) Lf.set(k,t);
      BUD.out=O; BUD.inn=I; BUD.left=Lf; await budAlias().catch(()=>{}); await budRooms(); await budRecent(); BUD.st='ok'; BUD.err=''; }
    catch(e){ budFail(e); } finally{ BUD.loading=null; } budBadge(); if(budOpenNow()) cmRender(); })(); }
// someone this player asked (or messaged) before they set up chat has set it up now: the request goes to their account, the messages go out
async function budAlias(){ for(const [b,x] of [...BUD.out]) if(budIsP(b)){ const U=budWho(b.slice(2)); if(!U) continue; const o=BUD.out.get(U);
    if(x.kind==='friend'&&(!o||(+o.t||0)<(+x.t||0))) await budLinkSet(U,'friend');
    await budRun(D=>D.deleteRow({databaseId:CMDB,tableId:'links',rowId:x.$id})).catch(()=>{}); BUD.out.delete(b); }
  await budWaitGo(); }
async function budWaitGo(){ const m=budWait(); let n=0;
  for(const P of Object.keys(m)){ const U=budWho(P); if(!U||!(BUD.people.get(U)||{}).pub||budRel(U)==='blocked'||budBlockedMe(U)) continue; const k=await budPair(U); if(!k) continue; const id=budDm(U);
    while(m[P]&&m[P].length){ const it=m[P][0], x=String(it.x||''), c=await budEnc(k,x,id+'|'+BUD.me+'|0');
      const r=await budRun(D=>D.createRow({databaseId:CMDB,tableId:'msgs',rowId:'unique()',data:{room:id,by:BUD.me,v:0,c,t:+it.t||Date.now()},permissions:budMine(BUD.me)}));
      BUD.dec.set(r.$id,x); budPut([Object.assign({$permissions:budMine(BUD.me)},r)]); m[P].shift(); budWaitSave(m); n++; }
    if(BUD.conv==='w:'+P) BUD.conv=id; }
  return n; }
// the group chats this player is in (and, for groups they made, anyone who has left is taken out)
async function budRooms(){ const me=BUD.me; let rows;
  try{ rows=await budList('rooms',[cmQs('contains','mem',[','+me+','])]); }catch(e){ if(e.cm!=='bad') throw e; rows=(await budList('rooms',[])).filter(r=>String(r.mem||'').includes(','+me+',')); }
  const M=new Map(); for(const r of rows){ const R=budRoomParse(r); if(R&&R.mem.includes(me)){ const old=BUD.rooms.get(R.id); if(old&&old.nmc===R.nmc&&old.name) R.name=old.name; M.set(R.id,R); } }
  BUD.rooms=M; await Promise.all([...M.values()].filter(R=>!R.name).map(R=>budRoomName(R).catch(()=>{})));
  const mine=[...M.values()].filter(R=>R.by===me); if(!mine.length) return;
  const lr=await budList('links',[CMQ.eq('b',mine.slice(0,100).map(R=>R.id))]);
  for(const x of lr){ if(x.kind!=='left'||x.a===me||!budBy(x,x.a)) continue; const R=M.get(x.b); if(R&&R.mem.includes(x.a)&&(+x.t||0)>=R.t) await budGroupSet(R,R.mem.filter(u=>u!==x.a)).catch(()=>{}); } }
// the latest messages in all of this player's chats (for the list, the unread numbers and the toasts)
// (one to one chats are found by the account id in their name, so messages from anyone turn up; groups by their ids)
async function budRecent(since){ const me=BUD.me, gs=[...BUD.rooms.keys()].slice(0,100), tail=since?[cmQs('greaterThan','$createdAt',since)]:[], max=since?100:200, rows=[];
  rows.push(...await budList('msgs',[cmQs('contains','room',[me]),CMQ.desc('$createdAt'),...tail],max).catch(e=>{ if(e.cm!=='bad') throw e;
    const ids=[...BUD.people.keys()].filter(u=>u!==me).map(budDm).slice(0,100); return ids.length?budList('msgs',[CMQ.eq('room',ids),CMQ.desc('$createdAt'),...tail],max):[]; }));
  if(gs.length) rows.push(...await budList('msgs',[CMQ.eq('room',gs),CMQ.desc('$createdAt'),...tail],max));
  const fresh=budPut(rows); await budUnlock(fresh); return fresh; }
async function budConvPoll(){ const id=BUD.conv; if(!id||BUD.convBusy) return;
  if(id.slice(0,2)==='w:'){ BUD.convT=Date.now(); if(Date.now()-BUD.loadT>20000&&!BUD.loading){ await budLoad(); if(budOpenNow()&&BUD.conv) cmRender(); } return; }
  BUD.convBusy=true; BUD.convT=Date.now();
  try{ const r=await budRun(D=>D.listRows({databaseId:CMDB,tableId:'msgs',queries:[CMQ.eq('room',id),CMQ.desc('$createdAt'),CMQ.lim(60)]}));
    const fresh=budPut((r&&r.rows)||[]); await budUnlock(fresh); if(BUD.conv===id){ if(fresh.length&&fresh.some(m=>m.by!==BUD.me)&&BUD.convN) blip(990,.05,'sine',.05); BUD.convN=true; budMsgsDraw(); } }
  catch(e){ if(BUD.conv===id) cmMsg(budWhy(e),true); } finally{ BUD.convBusy=false; } }
// while playing: new requests and messages
async function budBg(){ BUD.bgT=Date.now(); BUD.bgN++; const was=new Set(budAsked()), had=new Set(); for(const A of BUD.msgs.values()) for(const m of A) had.add(m.$id);
  try{ if(BUD.bgN%4===0){ await budLoad(); } else {
      const inb=budInb(), inS=new Set(inb), li=await budList('links',[CMQ.eq('b',inb)]), I=new Map(); for(const x of li) if(inS.has(x.b)&&x.a!==BUD.me&&budBy(x,x.a)&&x.kind!=='left'){ const w=I.get(x.a); if(!w||(+x.t||0)>=(+w.t||0)) I.set(x.a,x); }
      if(li.some(x=>!BUD.people.has(x.a))) await budLoad(); else { BUD.inn=I; } }
    await budRecent(BUD.since); const fresh=[]; for(const A of BUD.msgs.values()) for(const m of A) if(!had.has(m.$id)&&m.by!==BUD.me&&budRel(m.by)!=='blocked'&&m.room!==BUD.conv) fresh.push(m);
    const nw=budAsked().filter(u=>!was.has(u));
    if(!budOpenNow()){ if(fresh.length===1){ const c=budChat(fresh[0].room); toast('New message from '+budName(fresh[0].by)+(c&&!c.dm?' in '+c.name:'')+'. Open Friends to read it.','gold'); }
      else if(fresh.length>1) toast(fresh.length+' new messages. Open Friends to read them.','gold');
      if(nw.length) toast(budName(nw[0])+(nw.length>1?' and '+(nw.length-1)+' more':'')+' want'+(nw.length>1?'':'s')+' to be friends. Open Friends to answer.','gold'); }
    budBadge(); }catch(e){} }
function budSeen(){ BUD.seenT=Date.now(); budRun(D=>D.updateRow({databaseId:CMDB,tableId:'people',rowId:BUD.me,data:{seen:Date.now()}})).catch(()=>{}); }
// signed in with a username: Friends sets itself up in the background (so others can find and message this player), then keeps an
// eye out for messages and requests for the rest of the visit
function budStart(){ const me=budUid(); if(!me||!CM.reach||!budSub()||BUD.ok||BUD.ensuring||cmNeedName()||Date.now()-BUD.startT<60000) return; BUD.startT=Date.now();
  if(me!==BUD.me) budReset(); BUD.me=me;
  budEnsure().then(()=>{ if(!BUD.ok||budOpenNow()||budUid()!==me) return; const u=budUnreadAll(), a=budAsked();
    if(u) toast((u===1?'A new message':u+' new messages')+' for you. Open Friends to read '+(u===1?'it':'them')+'.','gold');
    if(a.length) toast(budName(a[0])+(a.length>1?' and '+(a.length-1)+' more':'')+' want'+(a.length>1?'':'s')+' to be friends. Open Friends to answer.','gold'); }); }
function budReset(){ Object.assign(BUD,{me:budUid(),ok:false,st:'',err:'',people:new Map(),names:new Map(),out:new Map(),inn:new Map(),left:new Map(),rooms:new Map(),msgs:new Map(),dec:new Map(),
  conv:null,comp:false,gopt:null,pick:null,nm:null,search:false,since:'',startT:0}); BUDK.priv=null; BUDK.pub=''; BUDK.pair.clear(); BUDK.room.clear(); budBadge(); }
setInterval(()=>{ const u=budUid(); if(u!==BUD.me&&(BUD.ok||BUD.me)){ budReset(); if(budOpenNow()) cmRender(); } if(!BUD.ok||document.hidden) return;
  const now=Date.now(), open=budOpenNow();
  if(open&&BUD.conv&&!BUD.gopt&&!BUD.pick&&!BUD.nm){ if(now-BUD.convT>4000) budConvPoll(); }
  else if(open){ if(now-BUD.loadT>15000&&!BUD.busy&&!BUD.search&&!BUD.nm) budLoad(); }
  else if(now-BUD.bgT>90000&&!cmAfk()) budBg();
  if(now-BUD.seenT>300000&&!cmAfk()) budSeen(); },2000);

// ================= the screen (CM.view 'fr', inside the community screens of 50-community.js) =================
function budOpen(from){ cmOpen('fr',from); }
const budTabs=()=>{ const n=budAsked().length, u=budUnreadAll(); return ['Chats'+(u?' ('+u+')':''),'Friends','Requests'+(n?' ('+n+')':''),'Find players']; };
function budAgo(t){ const s=(Date.now()-t)/1000; if(s<360) return 'online now'; if(s<3600) return 'seen '+Math.round(s/60)+' min ago'; if(s<86400) return 'seen '+Math.round(s/3600)+' h ago'; return 'seen '+cmWhen(t); }
const budTime=t=>{ try{ return new Date(t).toLocaleTimeString('en-CA',{hour:'numeric',minute:'2-digit'}); }catch(e){ return ''; } };
const budDot=t=>Date.now()-t<360000?'<i class="buddot"></i>':'';
// what the screen can show before the lists: website only, not signed in, no username, no locks in this browser, setting up, errors
function budGate(){ const R=[];
  if(!CM.reach) R.push({h:'Friends and chat work on the Heat Six website',s:'thereal2025.github.io/heat-six'});
  else if(!budUid()) R.push({h:'Sign in to add friends and chat',s:'Your account is what keeps your friends and chats yours, on any computer.'+(CM.from==='start'?'':' Sign in on the title screen.'),acts:CM.from==='start'?[{t:'Sign in',f:()=>{ cmClose(); setTimeout(()=>{ if(state==='start') openAcct('start'); },0); }}]:[]});
  else if(cmNeedName()) R.push({h:'Pick a username first',s:'Friends find you by your username.',acts:[{t:'Pick one',f:()=>{ const f=CM.from; cmClose(); cmNameOpen(f,()=>{ if(state===f) budOpen(f); }); }}]});
  else if(!budSub()) R.push({h:"This browser can't lock messages",s:'Chats here are always locked, so they need a newer browser. Try Chrome.'});
  else if(!BUD.ok&&BUD.st!=='err'&&BUD.st!=='soon') R.push({h:'Setting up Friends…',s:'Making the key that locks your chats. Only takes a moment.'});
  else if(BUD.st==='soon') R.push({h:'Friends and chat open soon',s:'Check back in a little while.'});
  else if(BUD.st==='err'&&!BUD.ok) R.push({h:BUD.err||'Something went wrong',acts:[{t:'Try again',f:()=>{ budEnsure(); cmRender(); }}]});
  return R.length?R:null; }
function budRender(){ const L=$('cmL'), conv=!!BUD.conv&&!BUD.gopt&&!BUD.pick&&!BUD.nm; L.classList.toggle('budconv',conv);
  $('cmSt').innerHTML=budUid()&&cmName()?'Chatting as <b>'+cmEsc(cmName())+'</b>':'';
  const G=budGate(); if(G){ BUD.conv=BUD.gopt=BUD.pick=BUD.nm=null; L.classList.remove('budconv'); $('cmT').textContent='Friends'; CM.tab=BUD.tab; cmTabs(budTabs());
    $('cmSub').textContent='Add friends, and chat with them one to one or in groups. Chats are private: they\'re locked so only the people in them can read them.'; budRowsDraw(G); return; }
  if(BUD.nm) budNameRender(); else if(BUD.pick) budPickRender(); else if(BUD.gopt) budGoptRender(); else if(BUD.conv) budConvRender(); else budListRender(); }
function budRowsHtml(R){ return R.map((r,i)=>`<div class="cmr budr${r.cls?' '+r.cls:''}" data-i="${i}">${r.ic||''}<div class="cmtx"><span>${r.h}</span>${r.s?`<small>${r.s}</small>`:''}</div>${r.n?`<b class="budn">${r.n>99?'99+':r.n}</b>`:''}${r.acts&&r.acts.length?`<div class="cmacts">${r.acts.map((a,j)=>`<button tabindex="-1" data-a="act:${j}" class="${CM.arm==='bud:'+i+':'+j?'arm':''}">${cmEsc(a.t)}</button>`).join('')}</div>`:''}</div>`).join(''); }
function budRowsDraw(R,head){ BUD.rows=R; const L=$('cmL'); L.innerHTML=(head||'')+'<div id="budR">'+(R.length?budRowsHtml(R):'')+'</div>'; budHint(); cmHL(false); }
function budAiSync(){ if(BUD.aiRow!==CM.sel){ BUD.ai=0; BUD.aiRow=CM.sel; } const r=BUD.rows[CM.sel]; if(r&&r.acts&&BUD.ai>=r.acts.length) BUD.ai=0;
  cmRows().forEach((el,i)=>el.querySelectorAll('.cmacts button').forEach((b,j)=>b.classList.toggle('ai',i===CM.sel&&j===BUD.ai))); }
function budHint(){ const r=BUD.rows[CM.sel], many=r&&r.acts&&r.acts.length>1, find=BUD.tab===3&&!BUD.gopt&&!BUD.pick&&!BUD.nm&&!BUD.conv;
  if(BUD.search&&inputMode==='pad'){ $('cmK').innerHTML=cmKbdHint(null,'done','done'); return; }
  $('cmK').innerHTML=cmHint([['A','Enter','choose'],...(many?[['D-pad','←/→','other choices']]:[]),...(!BUD.conv&&!BUD.gopt&&!BUD.pick?[['LB/RB','Tab','tabs']]:[]),...(find?[['Y','','search']]:[[ 'Y','R','refresh']]),['B','Esc','back']]); }

// ---- the lists ----
function budListRender(rowsOnly){ const tab=BUD.tab; CM.tab=tab; $('cmT').textContent='Friends'; cmTabs(budTabs()); const me=BUD.me, R=[];
  const loading=BUD.st!=='ok'&&BUD.loading;
  if(tab===0){ $('cmSub').textContent='Private chats with your friends and your groups. Only the people in a chat can read it.';
    R.push({cls:'cmadd',ic:'<b></b>',h:'New group chat',s:'Pick friends to chat with, all together. Up to '+BUDMAX+' people.',acts:[{t:'New group',f:()=>budPickOpen('new')}]});
    for(const c of budChats()){ const m=c.lm, tx=m?(m.wait?m.x:BUD.dec.get(m.$id)):null, rel=c.dm&&!c.wait?budRel(c.uid):'', u=c.uid, acts=[{t:'Open',f:()=>budConvOpen(c.id)}];
      if(c.dm&&!c.wait&&rel!=='friend'){ if(rel==='asked') acts.push({t:'Accept',f:()=>budDo(()=>budLinkSet(u,'friend'),'You and '+c.name+' are friends now.')}); else if(rel!=='sent') acts.push({t:'Add friend',f:()=>budDo(()=>budLinkSet(u,'friend'),'Sent. You\'re friends once '+c.name+' says yes.')});
        acts.push({t:'Block',arm:'Block '+c.name+'? They can\'t message you or ask to be friends. Press again to block.',f:()=>budDo(()=>budLinkSet(u,'block'),c.name+' is blocked.')}); }
      R.push({h:cmEsc(c.name)+(c.dm?c.wait?' <em class="cmtag budx">Waiting</em>':rel!=='friend'?' <em class="cmtag budx">Not a friend</em>':'':' <em class="cmtag budg">Group</em>'),s:m?(m.by===me?'You: ':c.dm?'':cmEsc(budName(m.by))+': ')+(tx==null?'<i>locked</i>':cmEsc(tx.length>70?tx.slice(0,70)+'…':tx))+' · '+cmEsc(cmWhen(m.t,true)):(c.dm?'No messages yet. Say hi!':cmN(c.R.mem.length)+' people · no messages yet'),
        n:c.un,cls:c.un?'budun':'',acts}); }
    if(R.length===1) R.push({h:'No chats yet',s:'Find players to add friends or send someone a message.',acts:[{t:'Find players',f:()=>cmTab(3)}]}); }
  else if(tab===1){ $('cmSub').textContent='Your friends. Chat with them, or remove them (they aren\'t told).'; const F=budFriends();
    for(const u of F){ const p=BUD.people.get(u); R.push({ic:budDot(p.seen),h:cmEsc(p.name),s:budAgo(p.seen),acts:[{t:'Chat',f:()=>budConvOpen(budDm(u))},{t:'Remove',arm:'Remove '+p.name+' from your friends? Press again to remove.',x:1,f:()=>budDo(()=>budLinkSet(u,'no'),p.name+' is no longer your friend.')},{t:'Block',arm:'Block '+p.name+'? They can\'t message you or ask to be friends. Press again to block.',f:()=>budDo(()=>budLinkSet(u,'block'),p.name+' is blocked.')}]}); }
    if(!F.length) R.push({h:loading?'Loading…':'No friends yet',s:'Find players to add some.',acts:[{t:'Find players',f:()=>cmTab(3)}]});
    for(const u of [...BUD.people.keys()].filter(u=>u!==me&&budRel(u)==='blocked')){ const n=budName(u); R.push({cls:'budblk',h:cmEsc(n)+' <em class="cmtag budx">Blocked</em>',s:'They can\'t message you or ask to be friends.',acts:[{t:'Unblock',f:()=>budDo(()=>budLinkSet(u,'no'),n+' is unblocked.')}]}); } }
  else if(tab===2){ $('cmSub').textContent='Players who want to be your friend, and the requests you\'ve sent.'; const A=budAsked(), S=[...BUD.people.keys(),...[...BUD.out.keys()].filter(budIsP)].filter(u=>u!==me&&budRel(u)==='sent');
    for(const u of A){ const n=budName(u); R.push({h:'<b>'+cmEsc(n)+'</b> wants to be friends',s:'Sent '+cmWhen(+BUD.inn.get(u).t||0,true),acts:[{t:'Accept',f:()=>budDo(()=>budLinkSet(u,'friend'),'You and '+n+' are friends now.')},{t:'Decline',x:1,f:()=>budDo(()=>budLinkSet(u,'no'),'Declined. '+n+' isn\'t told.')},{t:'Block',arm:'Block '+n+'? Press again to block.',f:()=>budDo(()=>budLinkSet(u,'block'),n+' is blocked.')}]}); }
    for(const u of S){ const n=budName(u); R.push({h:'Waiting for <b>'+cmEsc(n)+'</b>',s:'You asked '+cmWhen(+BUD.out.get(u).t||0,true)+(budIsP(u)?' · they see it the next time they play':''),acts:[{t:'Cancel',x:1,f:()=>budDo(()=>budLinkSet(u,'no'),'Request cancelled.')}]}); }
    if(!R.length) R.push({h:loading?'Loading…':'No requests right now',s:'Find players to send one.',acts:[{t:'Find players',f:()=>cmTab(3)}]}); }
  else { $('cmSub').textContent='Everyone with a username. Add them as a friend, or send them a message.'; const q=cmKey(BUD.q), ok=(k,nm)=>!q||k.includes(q)||cmKey(nm).includes(q);
    const ppl=[...BUD.people.values()], mine=new Set([CM.pid,...cmPids()]), myK=cmKey(cmName()), pk=new Set(ppl.map(p=>p.k)), pp=new Set(ppl.map(p=>p.pid));
    const P=ppl.filter(p=>p.uid!==me&&budRel(p.uid)!=='blocked'&&ok(p.k,p.name))
      .concat([...BUD.names].filter(([pid,x])=>!mine.has(pid)&&!pp.has(pid)&&!pk.has(x.k)&&x.k!==myK&&ok(x.k,x.name)).map(([pid,x])=>({uid:'p:'+pid,pid,name:x.name,k:x.k,seen:0,wait:true})))
      .sort((a,b)=>a.name.localeCompare(b.name)).slice(0,150);
    for(const p of P){ const r=budRel(p.uid), u=p.uid, n=p.name, msg={t:'Message',f:()=>budConvOpen(p.wait?'w:'+p.pid:budDm(u))};
      const acts=r==='friend'?[{t:'Chat',f:()=>budConvOpen(budDm(u))}]:r==='sent'?[msg,{t:'Cancel request',x:1,f:()=>budDo(()=>budLinkSet(u,'no'),'Request cancelled.')}]
        :r==='asked'?[{t:'Accept',f:()=>budDo(()=>budLinkSet(u,'friend'),'You and '+n+' are friends now.')},msg]
        :[{t:'Add friend',f:()=>budDo(()=>budLinkSet(u,'friend'),p.wait?'Sent. '+n+' sees it the next time they play.':'Sent. You\'re friends once '+n+' says yes.')},msg];
      R.push({ic:p.wait?'':budDot(p.seen),h:cmEsc(n),s:(r==='friend'?'Your friend · ':r==='sent'?'Request sent · ':r==='asked'?'Wants to be your friend · ':'')+(p.wait?'hasn\'t opened Friends yet':budAgo(p.seen)),acts}); }
    if(!P.length) R.push({h:loading?'Loading…':BUD.q?'Nobody called "'+cmEsc(BUD.q)+'"':'Nobody here yet',s:BUD.q?'Check the spelling of their username.':'Players show up here once they pick a username.'}); }
  const pad=inputMode==='pad', head=tab===3?`<div class="budq"><input class="acin" id="budQ" maxlength="16" spellcheck="false" autocomplete="off" placeholder="${pad?'Press Y to search':'Type to search'}" value="${cmEsc(BUD.q)}" readonly tabindex="-1"></div>${BUD.search&&pad?'<div class="cmosk" id="budK"></div>':''}`:'';
  if(BUD.st==='err'&&BUD.err) cmMsg(BUD.err,true);
  if(rowsOnly&&$('budR')){ BUD.rows=R; $('budR').innerHTML=R.length?budRowsHtml(R):''; CM.sel=0; cmHL(false); return; }
  budRowsDraw(R,head);
  if(tab===3&&BUD.search&&pad){ const inp=$('budQ'); inp.readOnly=false; cmKbd($('budK'),inp,{text:false,reset:CMK.inp!==inp,ex:[{k:'go',t:'Done',w:2,go:true}],on:k=>{ if(k==='go') budSearchEnd(); }}); $('budK').addEventListener('click',budOskClick);
    inp.addEventListener('input',()=>{ BUD.q=inp.value.slice(0,16); budFindRows(); }); } }
const budFindRows=()=>budListRender(true);
function budSearchEnd(){ BUD.search=false; CM.sel=0; cmRender(); cmSel(); }

// ---- one chat ----
function budConvOpen(id){ BUD.conv=id; BUD.comp=false; BUD.stick=true; BUD.convN=false; BUD.convT=0; CM.arm=''; cmMsg(''); cmRender(); budConvPoll(); cmSel(); }
function budConvRender(){ const c=budChat(BUD.conv); if(!c){ BUD.conv=null; budListRender(); return; } if(c.id!==BUD.conv) BUD.conv=c.id;
  const pad=inputMode==='pad', L=$('cmL'), can=budCanSend(c);
  $('cmT').textContent=c.name; $('cmB').innerHTML=''; $('cmB').classList.remove('cmmany');
  $('cmSub').textContent=c.wait?c.name+' hasn\'t opened Friends yet, so your messages wait on this computer. Your game locks them and sends them as soon as it sees '+c.name+' has played again.'
    :c.dm?(can?'Private: only you and '+c.name+' can read this chat.'+(budRel(c.uid)==='friend'?'':' '+c.name+' isn\'t your friend yet.'):budRel(c.uid)==='blocked'?'You blocked '+c.name+'. Unblock them in the Friends tab to chat again.':budBlockedMe(c.uid)?'You can\'t message '+c.name+'.':c.name+' hasn\'t set up chat on this version yet.')
    :'Private group: '+c.R.mem.map(budName).join(', ')+'.'+(can?'':' You\'re not in this group anymore.');
  if(!$('budM')){ L.innerHTML=`<div class="budm" id="budM"></div><div class="budc" id="budC"><div class="budrow"><input class="acin budin" id="budIn" maxlength="300" spellcheck="true" autocomplete="off" placeholder="Write a message"><button class="play" id="budSend" data-a="send">Send</button></div><div class="cmosk" id="budK" hidden></div></div>`;
    $('budK').addEventListener('click',budOskClick); }
  const inp=$('budIn'); $('budC').hidden=!can; const kb=pad&&BUD.comp&&can; $('budK').hidden=!kb; $('budSend').hidden=pad;
  if(kb){ cmKbd($('budK'),inp,{text:true,reset:CMK.inp!==inp,ex:[{k:'go',t:'Send',w:2,go:true}],on:k=>{ if(k==='go') budSend(); }}); if(document.activeElement===inp) inp.blur(); $('cmK').innerHTML=cmKbdHint([['RB','','symbols']],'send','stop writing'); }
  else if(pad){ if(document.activeElement===inp) inp.blur(); $('cmK').innerHTML=cmHint([...(can?[['A','','write']]:[]),['D-pad','','scroll'],...(c.dm?[]:[['X','','group']]),['Y','','refresh'],['B','','back']]); }
  else { $('cmK').innerHTML=cmHint([...(can?[[0,'Enter','send']]:[]),[0,'PgUp/PgDn','scroll'],...(c.dm?[]:[[0,'Tab','group']]),[0,'Esc','back']]);
    setTimeout(()=>{ if(budOpenNow()&&BUD.conv&&!BUD.gopt&&inputMode!=='pad'&&can&&document.activeElement!==inp) inp.focus(); },30); }
  budMsgsDraw(); }
function budMsgsDraw(){ const box=$('budM'); if(!box||!BUD.conv) return; const c=budChat(BUD.conv); if(!c) return;
  const A=c.wait?(budWait()[c.pid]||[]).map((w,i)=>({$id:'w'+i,by:BUD.me,t:+w.t||0,wait:true,x:String(w.x||'')})):(BUD.msgs.get(c.id)||[]).filter(m=>budRel(m.by)!=='blocked'), end=BUD.stick||box.scrollHeight-box.scrollTop-box.clientHeight<60; let h='', day='';
  if(!A.length) h=`<p class="cmnone">${BUD.convBusy&&!BUD.convN?'Loading…':c.dm?'No messages yet. Say hi!':'No messages yet.'}</p>`;
  for(const m of A){ const tx=m.wait?m.x:BUD.dec.get(m.$id), mine=m.by===BUD.me, d=cmWhen(m.t); if(d!==day){ day=d; h+=`<div class="budday">${cmEsc(d)}</div>`; }
    h+=`<div class="budb${mine?' me':''}">${!mine&&!c.dm?`<small>${cmEsc(budName(m.by))}</small>`:''}<span>${tx==null?'<em>Locked: this message can\'t be opened here.</em>':cmEsc(tx)}</span><time>${m.wait?'Waiting':cmEsc(budTime(m.t))}</time></div>`; }
  box.innerHTML=h; if(end){ box.scrollTop=box.scrollHeight; BUD.stick=false; } budMarkRead(); }
function budScroll(d){ const b=$('budM'); if(b) b.scrollTop+=d; }
async function budSend(){ const inp=$('budIn'); if(!inp||BUD.sending) return; const c=budChat(BUD.conv); if(!budCanSend(c)){ cmBad(); return; }
  const text=cmClean(cmTidy(inp.value)).slice(0,300); if(!text){ cmBad(); return; }
  if(Date.now()-BUD.sendT<1200){ cmMsg('Slow down a little.',true); cmBad(); return; }
  if(c.wait){ const W=budWait(), L=W[c.pid]||(W[c.pid]=[]); if(L.length>=40){ cmMsg('Lots of messages are waiting for '+c.name+' already. Wait until they\'re back.',true); cmBad(); return; }
    L.push({t:Date.now(),x:text,n:c.name}); budWaitSave(W); BUD.sendT=Date.now(); inp.value=''; cmMsg('Saved. It goes to '+c.name+' once they\'re back.'); BUD.stick=true; budMsgsDraw(); blip(820,.04,'sine',.05); return; }
  BUD.sending=true; BUD.sendT=Date.now(); cmMsg('Sending…');
  try{ let k=null, v=0; if(c.dm) k=await budPair(c.uid); else { v=c.R.v; k=await budRoomKey(c.R,v); } if(!k){ const e=new Error('key'); e.cm='key'; throw e; }
    const t=Date.now(), cph=await budEnc(k,text,c.id+'|'+BUD.me+'|'+v);
    const r=await budRun(D=>D.createRow({databaseId:CMDB,tableId:'msgs',rowId:'unique()',data:{room:c.id,by:BUD.me,v,c:cph,t},permissions:budMine(BUD.me)}));
    BUD.dec.set(r.$id,text); budPut([Object.assign({$permissions:budMine(BUD.me)},r)]); if(BUD.conv===c.id&&$('budIn')===inp){ inp.value=''; }
    cmMsg(''); BUD.stick=true; budMsgsDraw(); blip(820,.04,'sine',.05); }
  catch(e){ cmMsg(budWhy(e),true); cmBad(); } finally{ BUD.sending=false; } }

// ---- a group's people and settings ----
function budGoptRender(){ const R=BUD.rooms.get(BUD.gopt); if(!R){ BUD.gopt=null; cmRender(); return; } const me=BUD.me, boss=R.by===me, rows=[];
  $('cmT').textContent=R.name||'Group chat'; $('cmB').innerHTML=''; $('cmSub').textContent='Made by '+budName(R.by)+' · '+R.mem.length+' people. '+(boss?'You made this group, so you choose who\'s in it.':'Only '+budName(R.by)+' can add or remove people.');
  if(boss){ rows.push({h:'Rename the group',acts:[{t:'Rename',f:()=>budNameOpen('rename',R.id)}]});
    rows.push({cls:'cmadd',ic:'<b></b>',h:'Add friends',s:'They can read what\'s sent after they join.',acts:[{t:'Add',f:()=>budPickOpen('add',R.id)}]}); }
  for(const u of R.mem){ const p=BUD.people.get(u), n=budName(u);
    rows.push({ic:p?budDot(p.seen):'',h:cmEsc(n)+(u===R.by?' <em class="cmtag budg">Made it</em>':'')+(u===me?' (you)':''),s:p&&u!==me?budAgo(p.seen):'',
      acts:boss&&u!==me?[{t:'Remove',x:1,arm:'Take '+n+' out of the group? Press again.',f:()=>budDo(()=>budGroupSet(R,R.mem.filter(x=>x!==u)),n+' is out of the group.')}]:[]}); }
  rows.push(boss?{h:'Delete the group',s:'For everyone in it.',acts:[{t:'Delete',arm:'Delete '+(R.name||'this group')+' for everyone? Press again.',f:()=>budDo(async()=>{ await budRun(D=>D.deleteRow({databaseId:CMDB,tableId:'rooms',rowId:R.id})); BUD.rooms.delete(R.id); BUD.gopt=null; BUD.conv=null; },'Group deleted.')}]}
    :{h:'Leave the group',s:'You stop getting its messages.',acts:[{t:'Leave',arm:'Leave '+(R.name||'this group')+'? Press again.',f:()=>budDo(async()=>{ await budLinkSet(R.id,'left'); BUD.gopt=null; BUD.conv=null; },'You left the group.')}]});
  budRowsDraw(rows); }
// ---- picking friends for a group ----
function budPickOpen(mode,room){ BUD.pick={mode,room:room||null,sel:new Set()}; CM.sel=0; CM.arm=''; cmMsg(''); cmRender(); cmSel(); }
function budPickRender(){ const P=BUD.pick, R=P.room?BUD.rooms.get(P.room):null, F=budFriends().filter(u=>!R||!R.mem.includes(u)&&BUD.people.get(u).pub), rows=[];
  $('cmT').textContent=P.mode==='new'?'New group chat':'Add friends'; $('cmB').innerHTML=''; const room=BUDMAX-(R?R.mem.length:1);
  $('cmSub').textContent=F.length?'Pick who\'s in it ('+P.sel.size+' picked, up to '+room+').':'';
  for(const u of F){ const on=P.sel.has(u); rows.push({ic:`<span class="budbox${on?' on':''}">${on?'<svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="#fff" stroke-width="3"/></svg>':''}</span>`,h:cmEsc(budName(u)),
    acts:[{t:on?'Picked':'Pick',f:()=>{ if(!on&&P.sel.size>=room){ cmMsg('That\'s as many as a group holds.',true); cmBad(); return; } on?P.sel.delete(u):P.sel.add(u); cmSel(); const s=CM.sel; cmRender(); CM.sel=s; cmHL(false); }}]}); }
  if(!F.length) rows.push({h:R?'All your friends are in it already':'No friends to pick yet',s:'Add friends in Find players first.'});
  else rows.push({cls:'cmadd',ic:'<b></b>',h:P.mode==='new'?'Next: name the group':'Add '+(P.sel.size||'')+' to the group',acts:[{t:P.mode==='new'?'Next':'Add',f:()=>{ if(!P.sel.size){ cmMsg('Pick at least one friend first.',true); cmBad(); return; }
    if(P.mode==='new') budNameOpen('new',null,[...P.sel]); else budDo(async()=>{ await budGroupSet(R,R.mem.concat([...P.sel])); BUD.pick=null; },'Added to the group.'); }}]});
  budRowsDraw(rows); }
// ---- naming a group ----
function budNameOpen(mode,room,uids){ BUD.nm={mode,room:room||null,uids:uids||[]}; CM.arm=''; cmMsg(''); cmRender(); cmSel(); }
function budNameRender(){ const N=BUD.nm, R=N.room?BUD.rooms.get(N.room):null, pad=inputMode==='pad', L=$('cmL');
  $('cmT').textContent=N.mode==='new'?'Name the group':'Rename the group'; $('cmB').innerHTML=''; $('cmSub').textContent='Only the people in the group can see its name.';
  if(!$('budNm')){ L.innerHTML=`<div class="budc"><div class="budrow"><input class="acin budin" id="budNm" maxlength="24" spellcheck="false" autocomplete="off" placeholder="Like: Heist crew"><button class="play" data-a="send" id="budNmGo"></button></div><div class="cmosk" id="budK" hidden></div></div>`;
    $('budNm').value=R?R.name:''; $('budK').addEventListener('click',budOskClick); }
  const inp=$('budNm'), go=N.mode==='new'?'Make the group':'Save'; $('budNmGo').textContent=go; $('budNmGo').hidden=pad; $('budK').hidden=!pad;
  if(pad){ cmKbd($('budK'),inp,{text:true,reset:CMK.inp!==inp,ex:[{k:'go',t:N.mode==='new'?'Make it':'Save',w:2,go:true}],on:k=>{ if(k==='go') budNameGo(); }}); if(document.activeElement===inp) inp.blur(); $('cmK').innerHTML=cmKbdHint([['RB','','symbols']],go.toLowerCase(),'back'); }
  else { $('cmK').innerHTML=cmHint([[0,'Enter',go.toLowerCase()],[0,'Esc','back']]); setTimeout(()=>{ if(budOpenNow()&&BUD.nm&&inputMode!=='pad'&&document.activeElement!==inp) inp.focus(); },30); } }
function budNameGo(){ const N=BUD.nm, inp=$('budNm'); if(!N||!inp) return; const name=cmClean(cmTidy(inp.value)).slice(0,24);
  if(name.length<2){ cmMsg('Give it a name (at least 2 letters).',true); cmBad(); return; }
  if(N.mode==='new') budDo(async()=>{ const R=await budGroupMake(name,N.uids); BUD.nm=null; BUD.pick=null; BUD.tab=0; BUD.conv=R.id; BUD.stick=true; },'Group made. Say hi!');
  else { const R=BUD.rooms.get(N.room); if(R) budDo(async()=>{ await budGroupRename(R,name); BUD.nm=null; },'Renamed.'); } }

// ---- keys, buttons and the controller ----
function budOskClick(e){ const b=e.target.closest('button'); if(!b||!CMK.rows.length) return; CMK.r=+b.dataset.r; CMK.c=+b.dataset.c; cmKbdHL(); cmKbdPress(CMK.rows[CMK.r][CMK.c]); }
const budTyping=()=>!!(BUD.nm||BUD.conv&&!BUD.gopt&&!BUD.pick);
const budKbdOn=()=>inputMode==='pad'&&(!!BUD.nm||BUD.search&&BUD.tab===3&&!BUD.conv&&!BUD.gopt&&!BUD.pick||BUD.conv&&BUD.comp&&!BUD.gopt&&!BUD.pick&&budCanSend(budChat(BUD.conv)));
function budBack(){ CM.arm=''; cmMsg('');
  if(BUD.nm){ const N=BUD.nm; BUD.nm=null; if(N.mode==='rename') BUD.gopt=N.room; cmRender(); return true; }
  if(BUD.pick){ const P=BUD.pick; BUD.pick=null; if(P.mode==='add') BUD.gopt=P.room; cmRender(); return true; }
  if(BUD.gopt){ BUD.gopt=null; if(!BUD.rooms.has(BUD.conv)) BUD.conv=null; cmRender(); return true; }
  if(BUD.conv&&BUD.comp&&inputMode==='pad'){ BUD.comp=false; cmRender(); return true; }
  if(BUD.conv){ const a=document.activeElement; if(a&&a.blur) a.blur(); BUD.conv=null; CM.sel=0; cmRender(); cmHL(true); return true; }
  if(BUD.search){ budSearchEnd(); return true; }
  return false; }
function budAct(k){ if(k==='send'){ if(BUD.nm) budNameGo(); else budSend(); return; }
  if(budTyping()&&!BUD.nm){ if(k==='x2'||k==='x'){ const c=budChat(BUD.conv); if(c&&!c.dm){ BUD.gopt=c.id; CM.sel=0; cmRender(); cmSel(); } } else if(k==='y'){ BUD.convT=0; budConvPoll(); cmMsg('Refreshing…'); setTimeout(()=>cmMsg(''),800); } else if(k==='a'||k==='click') budWrite(); return; }
  if(k==='y'){ if(BUD.tab===3&&!BUD.gopt&&!BUD.pick&&inputMode==='pad'){ BUD.search=true; cmRender(); cmSel(); return; } if(BUD.ok){ budLoad(); cmMsg('Refreshing…'); setTimeout(()=>cmMsg(''),900); } return; }
  budAiSync(); const r=BUD.rows[CM.sel]; if(!r||!r.acts||!r.acts.length) return;
  if(k==='l'||k==='r'){ if(r.acts.length<2) return; BUD.ai=(BUD.ai+(k==='r'?1:-1)+r.acts.length)%r.acts.length; CM.arm=''; budAiSync(); cmSel(); return; }
  let j=BUD.ai; if(/^act:\d+$/.test(k)) j=+k.slice(4); else if(k==='x'||k==='x2'){ j=r.acts.findIndex(a=>a.x); if(j<0) return; } else if(!(k==='a'||k==='click'||k==='sp')) return;
  const a=r.acts[j]; if(!a) return; const key='bud:'+CM.sel+':'+j;
  if(a.arm&&CM.arm!==key){ CM.arm=key; cmMsg(a.arm,true); cmSel(); const s=CM.sel, ai=j; cmRender(); CM.sel=s; BUD.ai=ai; BUD.aiRow=s; cmHL(false); return; }
  CM.arm=''; a.f(); }
function budWrite(){ const c=budChat(BUD.conv); if(!budCanSend(c)){ cmBad(); return; } if(inputMode==='pad'){ BUD.comp=true; cmRender(); cmSel(); } else { const i=$('budIn'); if(i) i.focus(); } }
function budKey(e,was){ const c=e.code;
  if(budTyping()){ const inp=BUD.nm?$('budNm'):$('budIn'); if(was==='pad') cmRender();
    if(c==='Escape'){ e.preventDefault(); cmBack(); return; }
    if(c==='Enter'||c==='NumpadEnter'){ e.preventDefault(); if(!e.repeat) budAct('send'); return; }
    if(!BUD.nm&&(c==='PageUp'||c==='PageDown')){ e.preventDefault(); budScroll((c==='PageUp'?-1:1)*($('budM')?$('budM').clientHeight*.8:300)); return; }
    if(!BUD.nm&&(c==='ArrowUp'||c==='ArrowDown')&&(!inp||!inp.value)){ e.preventDefault(); budScroll(c==='ArrowUp'?-60:60); return; }
    if(!BUD.nm&&c==='Tab'){ e.preventDefault(); budAct('x'); return; }
    if(inp&&!inp.disabled&&document.activeElement!==inp&&e.key&&e.key.length===1&&!e.ctrlKey&&!e.metaKey) inp.focus(); return; }
  if(BUD.tab===3&&!BUD.gopt&&!BUD.pick&&BUD.ok){ // Find players: typing searches
    if(e.key&&e.key.length===1&&/[A-Za-z0-9_ ]/.test(e.key)&&!e.ctrlKey&&!e.metaKey&&!e.altKey){ e.preventDefault(); if(BUD.q.length<16){ BUD.q+=e.key; CM.sel=0; cmRender(); } return; }
    if(c==='Backspace'&&BUD.q){ e.preventDefault(); BUD.q=BUD.q.slice(0,-1); CM.sel=0; cmRender(); return; } }
  BUD.lk0(e,was); }
function budPad(edge,lx,ly,ry){ if(budKbdOn()){ const el=$('budK'); if(!el||el.hidden||CMK.el!==el){ cmRender(); return; } cmKbdPad(edge,lx,ly,()=>{ if(BUD.search) budSearchEnd(); else cmBack(); }); return; }
  if(BUD.conv&&!BUD.gopt&&!BUD.pick&&!BUD.nm){ if(edge(12)) budScroll(-90); else if(edge(13)) budScroll(90); if(Math.abs(ly)>.3) budScroll(ly*14); if(Math.abs(ry)>.15) budScroll(ry*18);
    if(edge(0)) budAct('a'); else if(edge(2)) budAct('x2'); else if(edge(3)) budAct('y'); else if(edge(1)||edge(9)) cmBack(); return; }
  BUD.lp0(edge,lx,ly,ry); }

// ---- into the community screens (50-community.js): each of these hands over when the screen is Friends ----
{ const s0=cmShow; cmShow=function(){ if(CM.view!=='fr'){ $('cmL').classList.remove('budconv'); return s0.apply(this,arguments); }
    CM.tab=BUD.tab; CM.sel=0; $('cmL').scrollTop=0; cmMsg(''); CM.im=inputMode; $('cmL').innerHTML='';
    if(budUid()&&!cmNeedName()&&CM.reach&&budSub()){ if(budUid()!==BUD.me) budReset(); if(!BUD.ok) budEnsure(); else budLoad(); } cmRender(); }; }
{ const r0=cmRender; cmRender=function(){ if(state==='cm'&&CM.view==='fr'){ budRender(); return; } return r0.apply(this,arguments); }; }
{ const t0=cmTab; cmTab=function(t){ if(CM.view!=='fr') return t0.apply(this,arguments); if(BUD.conv||BUD.gopt||BUD.pick||BUD.nm) return; const n=4; t=(t+n)%n; if(t===BUD.tab) return;
    BUD.tab=CM.tab=t; CM.sel=0; CM.arm=''; BUD.search=false; $('cmL').scrollTop=0; cmMsg(''); cmSel(); cmRender(); }; }
{ const b0=cmBack; cmBack=function(){ if(CM.view==='fr'&&budBack()) return; return b0.apply(this,arguments); }; }
{ const a0=cmAct; cmAct=function(k){ if(CM.view==='fr'){ budAct(k); return; } return a0.apply(this,arguments); }; }
{ const h0=cmHL; cmHL=function(){ const r=h0.apply(this,arguments); if(CM.view==='fr'){ budAiSync(); budHint(); } return r; }; }
BUD.lk0=cmListKey; cmListKey=function(e,was){ if(CM.view==='fr'){ budKey(e,was); return; } return BUD.lk0(e,was); };
BUD.lp0=cmListPad; cmListPad=function(edge,lx,ly,ry){ if(CM.view==='fr'){ budPad(edge,lx,ly,ry); return; } return BUD.lp0(edge,lx,ly,ry); };
{ const c0=cmClose; cmClose=function(){ if(CM.view==='fr'){ BUD.conv=BUD.gopt=BUD.pick=BUD.nm=null; BUD.comp=BUD.search=false; $('cmL').classList.remove('budconv'); const a=document.activeElement; if(a&&a.blur&&/^bud/.test(a.id||'')) a.blur(); } return c0.apply(this,arguments); }; }
// a new username: the people row follows
{ const p0=cmAcctPush; cmAcctPush=function(){ const r=p0.apply(this,arguments); if(!cmNeedName()){ if(BUD.ok) budSelf().catch(()=>{}); else if(!BUD.ensuring){ BUD.startT=0; setTimeout(budStart,1500); } } return r; }; }

// ---- the Friends buttons: title screen and pause menu, with a number for new messages and requests ----
{ const tb=$('cmLbB'), pb=$('cmLbP');
  if(tb) tb.insertAdjacentHTML('afterend','<button class="play" id="budB">Friends</button>'); if(pb) pb.insertAdjacentHTML('afterend','<button class="play" id="budP">Friends</button>');
  const go=(id,s)=>{ const b=$(id); if(b) b.addEventListener('click',()=>{ if(state===s) budOpen(s); }); }; go('budB','start'); go('budP','pause');
  const tip='Add friends, and chat with them one to one or in group chats. Chats are private.'; Object.assign(MTIP,{budB:tip,budP:tip}); }
function budBadge(){ const n=BUD.ok?budUnreadAll()+budAsked().length:0;
  for(const id of ['budB','budP']){ const b=$(id); if(b) b.innerHTML='Friends'+(n?` <span class="budn">${n>9?'9+':n}</span>`:''); } }

// ---- getting going: signed in already, or signing in now ----
if(ONL.signP) ONL.signP.then(u=>{ if(u) setTimeout(budStart,4000); }).catch(()=>{});
if(window.HSCloud&&HSCloud.verify){ const v0=HSCloud.verify; HSCloud.verify=async function(){ const u=await v0.apply(this,arguments); setTimeout(budStart,3000); return u; }; }
if(CMMOCK&&CMMOCK.who) setTimeout(budStart,1500);
