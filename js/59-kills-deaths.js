// Heat Six · Kills and deaths.
// ================= kills and deaths =================
// Counted as you play, for the leaderboards and the owner's dashboard.
// Online, a player kill or death is the host's call (netKD). Kills are st.k on the online character, as before; deaths are st.pd (the older
// st.d counted every death during a multiplayer game, whoever did it, so the leaderboards don't use it). Everything else is
// counted here and kept on the online character too: NPCs you take down (st.nk), deaths that weren't another player (st.nd), arrests (st.ba).
// Story mode keeps its own kills, deaths and arrests on this computer.
// What you took down: p people, c cops, g gangs and mission enemies, x another player.
// What took you down: x another player, c cops, g gangs and enemies, b an explosion, v a vehicle that hit you, r a crash, f a fall, i fire,
// w water, o anything else; a is an arrest (busted isn't a death). A weapon is a WEAPONS key, or car (ran them over) or boom (an explosion).
// A visit's counts go out as a 'kd' record every 3 minutes (when they changed) and as the page closes (cmKdNote in 50-community.js writes
// it). A player kill also goes out on its own as 'pvp', from the side that went down, so the dashboard can tell who took out whom.
const KD={tag:'',lh:null,boomT:-1e9,v:{},sent:{},pvp:0};
const KDK='heatsix-skd';
KD.st=(()=>{ const n=v=>Math.max(0,Math.round(+v||0)); try{ const o=JSON.parse(localStorage.getItem(KDK)||'null'); if(o&&typeof o==='object') return {k:n(o.k),d:n(o.d),a:n(o.a)}; }catch(e){} return {k:0,d:0,a:0}; })();
function kdSave(){ try{ localStorage.setItem(KDK,JSON.stringify(KD.st)); }catch(e){} }
const kdMode=()=>ONL.on&&ONL.op?'o':'s';
const kdVisit=m=>KD.v[m]||(KD.v[m]={K:{},D:{},W:{}});
const kdSt=()=>ONL.op.st||(ONL.op.st={k:0,d:0});
// the weapon in hand, unless an explosion is going off right now
const kdW=()=>KD.tag==='b'||performance.now()-KD.boomT<400?'boom':String(P.weapon||'fists');
function kdKill(kind,w){ if(state==='start') return; const m=kdMode(), V=kdVisit(m); V.K[kind]=(V.K[kind]||0)+1; if(w) V.W[w]=(V.W[w]||0)+1;
  if(m==='o'){ if(kind!=='x'){ const s=kdSt(); s.nk=(+s.nk||0)+1; } } else { KD.st.k++; kdSave(); } }
function kdDeath(c){ if(state==='start') return; const m=kdMode(), V=kdVisit(m); V.D[c]=(V.D[c]||0)+1;
  if(m==='o'){ const s=kdSt(); if(c==='x') s.pd=(+s.pd||0)+1; else if(c==='a') s.ba=(+s.ba||0)+1; else s.nd=(+s.nd||0)+1; } else { if(c==='a') KD.st.a++; else KD.st.d++; kdSave(); } }
// this player's totals, for the leaderboards: online from the character (the one being played, or the one saved on this computer), story from here
function kdTotals(){ const O=ONL.on&&ONL.op?ONL.op:opRead(OPKEY), s=O&&O.st||{}, n=v=>Math.max(0,Math.round(+v||0));
  return {pk:n(s.k),pd:n(s.pd),nk:n(s.nk),nd:n(s.nd),ba:n(s.ba),sk:KD.st.k,sd:KD.st.d,sa:KD.st.a}; }

// ---- what's hurting you: the code doing it says so. The outermost one wins, so an explosion that wrecks your car is the explosion ----
function kdTag(name,tag){ const f=window[name]; if(typeof f!=='function') return;
  window[name]=function(){ if(KD.tag) return f.apply(this,arguments); KD.tag=typeof tag==='function'?tag.apply(this,arguments):tag; try{ return f.apply(this,arguments); }finally{ KD.tag=''; } }; }
// your own explosions: the people they throw are yours (cops come through copKilled). A blast can set off a car, so each person counts once
function kdBoom(name,mine){ const f=window[name]; if(typeof f!=='function') return;
  window[name]=function(){ if(!mine.apply(this,arguments)) return f.apply(this,arguments); KD.boomT=performance.now(); const was=peds.map(p=>p.state);
    try{ return f.apply(this,arguments); }finally{ const now=performance.now();
      peds.forEach((p,i)=>{ if((was[i]==='walk'||was[i]==='flee')&&p.state==='fly'&&!(now-(p._kdT||-1e9)<500)){ p._kdT=now; kdKill('p','boom'); } }); } }; }
kdBoom('explode',v=>!!v&&!v.exploded&&(v.isPlayer||time-(v.meT??-99)<20));
kdBoom('blast',(x,y,z,R,other)=>!other);
for(const [n,t] of [['officerShoot','c'],['hitPlayerCar','c'],['wanted','c'],['entBlocked','c'],['entDrag','c'],['copPullOut','c'],['airTick','c'],['copContact',o=>o&&o.thug?'g':'c'],
  ['crewShoot','g'],['smBoatGun','g'],['smLookTick','g'],['stBwTick','g'],['explode','b'],['blast','b'],['vxAirBlast','b'],['netBoom','b'],
  ['footVsCars','v'],['pxAITick','v'],['netBump','v'],['damage','r'],['throwDev','r'],['lkAirWreck','r'],['jcLand','f'],['chuLand','f'],['chuControl','f'],
  ['fireTick','i'],['lkSwim','w'],['fallTick','o'],['netGotHit','x']]) kdTag(n,t);
// when nothing said: a guess from where you are
function kdGuess(){ const h=NET.hit; return h&&performance.now()-h.t<1500?'x':P.wet?'w':P.car?'r':WA.stars>0?'c':'o'; }
{ const h0=hurt; hurt=function(n){ if(n>0&&!(P.lock>0||god()||CUT.on)) KD.lh={t:performance.now(),c:KD.tag||kdGuess()}; return h0.apply(this,arguments); }; }
// going down: cuffed is an arrest; another player is the host's call (it comes back through netKD); anything else is what hurt you last
function kdDown(kind){ if(kind==='cuffed'){ kdDeath('a'); return; } const now=performance.now(), h=NET.hit;
  try{ if(netOn()&&h&&now-h.t<12000&&HN().roster.has(h.id)) return; }catch(e){}
  const L=KD.lh, c=L&&now-L.t<10000?L.c:kdGuess(); kdDeath(c==='x'?'o':c); }
{ const k0=knockout; knockout=function(kind){ const was=P.lock>0, r=k0.apply(this,arguments); if(!was&&P.lock>0) kdDown(kind); return r; }; }

// ---- what you took down ----
{ const c0=copKilled; copKilled=function(label){ kdKill('c',/^Ran down/.test(String(label||''))?'car':kdW()); return c0.apply(this,arguments); }; }
{ const cr0=crime; crime=function(n,label){ if(label==='Assault'||label==='Murder') kdKill('p',kdW()); else if(label==='Hit & run') kdKill('p','car'); return cr0.apply(this,arguments); }; }
{ const sb0=stHitB; stHitB=function(b){ const up=!!b&&b.hp>0, r=sb0.apply(this,arguments); if(up&&b.hp<=0) kdKill('g',kdW()); return r; }; }
// player kills: the host's word, as it reaches everyone
{ const nk0=netKD; netKD=function(m){ const r=nk0.apply(this,arguments);
    try{ const me=HN().me; if(m&&m.k&&m.k!==m.v){ if(m.k===me) kdKill('x',m.w&&m.w!=='cuffed'?String(m.w):''); if(m.v===me){ kdDeath('x'); kdPvp(m); } } }catch(e){} return r; }; }
function kdPvp(m){ if(KD.pvp>=30) return; KD.pvp++; let nm=''; try{ nm=netName(m.k); }catch(e){}
  cmEv('pvp',{note:(kdMode()+'|by|k:'+String(nm||'?').replace(/[|:]/g,' ').slice(0,20)+'|w:'+String(m.w||'')).slice(0,80)}); cmFlush(); }
// gang members (in the street and in missions) and the police helicopter fall where everyone can see: a look 4 times a second
setInterval(()=>{ if(state==='start') return; const pp=playerPos();
  for(const o of officers){ if(!o.thug) continue; if(!o.dead){ o._kd=0; continue; } if(o._kd) continue; o._kd=1;
    if(hyp(o.x-pp.x,o.z-pp.z)<90) kdKill('g',performance.now()-KD.boomT<1000?'boom':P.car&&hyp(P.car.vx,P.car.vz)>4?'car':kdW()); }
  const U=AIRU.u; if(U&&U.dead&&!U._kd){ U._kd=1; kdKill('c',kdW()); } },250);

// ---- the visit's counts, out to the dashboard ----
function kdNoteOf(m){ const V=KD.v[m]; if(!V) return ''; const t=kdTotals(); return cmKdNote(m,V.K,V.D,V.W,m==='o'?[t.pk,t.pd,t.nk,t.nd,t.ba]:[t.sk,t.sd,t.sa]); }
function kdSend(beacon){ let any=false; for(const m of ['o','s']){ const n=kdNoteOf(m); if(!n||n===KD.sent[m]) continue; KD.sent[m]=n; any=true; const e=cmEv('kd',{note:n}); if(beacon) cmBeacon('events',e.id,e.d); }
  if(any&&!beacon) cmFlush(); }
setInterval(()=>kdSend(false),180000);
document.addEventListener('visibilitychange',()=>{ if(document.hidden) kdSend(false); });
addEventListener('pagehide',()=>kdSend(true));
