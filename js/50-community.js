// Heat Six · Community: usernames, play-time records with an AFK check, the ideas & bugs board, leaderboards and the owner's dashboard.
// Everything shared lives in Appwrite (the same project as the online saves in cloud.js), in the database 'hs':
//   names  · one row per username (the row id is the name in lower case), so two players can't have the same one. Anyone can add and read.
//   events · play-time records: start, beat (every 3 minutes), end, signin, name, link, gift; and the money and rank watch: enter (a mode
//            starts), money (a big change and its cause), drop (a character came back with less); and kills and deaths (59-kills-deaths.js):
//            kd (a visit's counts), pvp (another player took them out). Anyone can add; only the owners can read.
//   ideas  · the public ideas & bugs board. Anyone can add and read; only the owner's account can tick things off or delete them.
//   ideaby · who wrote each idea (the same row id as the idea). Anyone can add; only the owner's account can read.
//   scores · leaderboards: Online (rank, money, play time, player kills, player deaths, NPCs), Story (% done, money, play
//            time, kills, deaths), total play time, and arcade games through window.HSCOM. Anyone can add and read; only the owner can delete.
//   gifts  · what the owner gives a player from the dashboard (money, ranks, guns, heists, businesses). Only the owners' accounts can add;
//            each player's game reads the ones with its player id and uses them once.
// tools/appwrite-setup.mjs creates the tables (see tools/APPWRITE-SETUP.md). Until they exist everything here still works on this computer:
// names, new ideas, scores and play-time records wait in localStorage and go out once the tables are there. Nothing personal is sent:
// no emails, no addresses, only the username, play time, rank, money, story progress and the kind of device.
// The owner is whoever is signed in with an account the tables let read who wrote each idea (only the owners' accounts can). That account
// gets the dashboard and dev mode (the Dev menu in story mode, Dev mode online) by itself, with nothing to type. Nobody else sees either.
// Testing on localhost: ?cmmock is a pretend backend kept in localStorage (?cmmock=owner signs in as the owner, ?cmmock=nodb has no
// tables yet, ?cmmock=down has no internet). ?cmlive sends play-time records from localhost to the real tables.

// ================= the shared tables =================
const CMDB='hs';
const CM={net:'wait',view:'',from:'',after:null,opt:{},own:false,tab:0,sel:0,navT:0,arm:'',flushing:false,pass:false,
  host:/(^|\.)github\.io$/.test(location.hostname), local:/^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname)||/\.(localhost|test)$/.test(location.hostname),
  ideas:null,ideasT:0,ideasErr:'',by:null,lb:{},dash:null,dashErr:'',dashBusy:false,dashN:0,dtab:0,dsel:0,dsort:'last',ddir:-1,dp:null,dsb:0,oi:null,os:null,comp:null,boards:[]};
CM.reach=CM.host||CM.local;
CM.anOk=CM.host||/[?&]cmlive\b/.test(location.search);

// ---- test-only pretend backend: ?cmmock on localhost. Same calls as Appwrite's TablesDB, the same permissions, kept in localStorage ----
const CMMOCK=(()=>{ if(!CM.local) return null; let q=null; try{ q=new URLSearchParams(location.search).get('cmmock'); }catch(e){} if(q===null) return null;
  // (people, links, rooms and msgs, for friends and chat, have row security: signed-in players only, and only a row's writer can change it)
  const K='heatsix-cmmock', T=['names','events','ideas','ideaby','scores','gifts','people','links','rooms','msgs'], RS={people:1,links:1,rooms:1,msgs:1}, OWN={events:{read:1,upd:1,del:1},ideaby:{read:1,upd:1,del:1},ideas:{upd:1,del:1},scores:{upd:1,del:1},names:{upd:1,del:1},gifts:{add:1,upd:1,del:1}};
  let S=null; try{ S=JSON.parse(localStorage.getItem(K)||'null'); }catch(e){} if(!S||!S.t) S={t:{},seq:0}; for(const n of T) S.t[n]=S.t[n]||{};
  const save=()=>{ try{ localStorage.setItem(K,JSON.stringify(S)); }catch(e){} };
  const M={mode:q||'guest',who:q==='owner'?'owner':/^user:[a-z0-9]{1,20}$/.test(q||'')?q.slice(5):null};
  const err=(code,type,msg)=>{ const e=new Error(msg||type); e.code=code; e.type=type; return e; };
  const gate=(tb,op)=>{ if(M.mode==='down') throw new TypeError('Failed to fetch'); if(M.mode==='nodb') throw err(404,'database_not_found','Database with the requested ID could not be found.');
    if(!S.t[tb]) throw err(404,'table_not_found'); if(OWN[tb]&&OWN[tb][op]&&M.who!=='owner') throw err(401,'user_unauthorized','The current user is not authorized to perform the requested action.');
    if(RS[tb]&&!M.who) throw err(401,'user_unauthorized','The current user is not authorized to perform the requested action.'); };
  // row security: what a row's own permissions allow (the owner's console can do anything)
  const rowOk=(tb,r,op)=>!RS[tb]||M.who==='owner'||(r.$permissions||[]).includes(op+'("user:'+M.who+'")');
  const perms=(tb,P)=>{ if(!RS[tb]) return []; if(!Array.isArray(P)) return ['read','update','delete'].map(o=>o+'("user:'+M.who+'")');
    for(const p of P){ const m=/^\w+\("(.+)"\)$/.exec(p), role=m&&m[1]; if(!(role==='any'||role==='users'||role==='user:'+M.who)) throw err(401,'user_unauthorized','Permissions must be one of: (any, users, user:'+M.who+')'); } return P.slice(); };
  const later=(f)=>new Promise((res,rej)=>setTimeout(()=>{ try{ res(f()); }catch(e){ rej(e); } },60+Math.random()*120));
  const iso=()=>new Date().toISOString();
  function put(tb,id,d){ if(id==='unique()') id='r'+Date.now().toString(36)+Math.random().toString(36).slice(2,8);
    if(!/^[A-Za-z0-9][A-Za-z0-9._-]{0,35}$/.test(String(id))) throw err(400,'row_invalid_id','Invalid rowId');
    if(S.t[tb][id]) throw err(409,'row_already_exists','Row with the requested ID already exists.'); const at=iso();
    const r=Object.assign({},d,{$id:id,$sequence:++S.seq,$createdAt:at,$updatedAt:at,$tableId:tb,$databaseId:CMDB}); S.t[tb][id]=r; return Object.assign({},r); }
  M.db={
    createRow:({tableId,rowId,data,permissions})=>later(()=>{ gate(tableId,'add'); const pm=perms(tableId,permissions), r=put(tableId,rowId,data||{}); S.t[tableId][r.$id].$permissions=pm; r.$permissions=pm.slice(); save(); return r; }),
    getRow:({tableId,rowId})=>later(()=>{ gate(tableId,'read'); const r=S.t[tableId][rowId]; if(!r) throw err(404,'row_not_found','Row with the requested ID could not be found.'); return Object.assign({},r); }),
    updateRow:({tableId,rowId,data})=>later(()=>{ gate(tableId,'upd'); const r=S.t[tableId][rowId]; if(!r) throw err(404,'row_not_found'); if(!rowOk(tableId,r,'update')) throw err(401,'user_unauthorized'); Object.assign(r,data||{},{$updatedAt:iso()}); save(); return Object.assign({},r); }),
    deleteRow:({tableId,rowId})=>later(()=>{ gate(tableId,'del'); const r=S.t[tableId][rowId]; if(!r) throw err(404,'row_not_found'); if(!rowOk(tableId,r,'delete')) throw err(401,'user_unauthorized'); delete S.t[tableId][rowId]; save(); return {}; }),
    listRows:({tableId,queries})=>later(()=>{ gate(tableId,'read'); let L=Object.values(S.t[tableId]), lim=25, after=null, ord=null;
      for(const s of queries||[]){ const q=JSON.parse(s), a=q.attribute, V=q.values||[], v=V[0];
        if(q.method==='equal') L=L.filter(r=>V.includes(r[a])); else if(q.method==='notEqual') L=L.filter(r=>!V.includes(r[a]));
        else if(q.method==='contains') L=L.filter(r=>V.some(x=>Array.isArray(r[a])?r[a].includes(x):String(r[a]==null?'':r[a]).includes(x)));
        else if(q.method==='greaterThan') L=L.filter(r=>r[a]>v); else if(q.method==='greaterThanEqual') L=L.filter(r=>r[a]>=v);
        else if(q.method==='lessThan') L=L.filter(r=>r[a]<v); else if(q.method==='lessThanEqual') L=L.filter(r=>r[a]<=v);
        else if(q.method==='orderDesc') ord=[a,-1]; else if(q.method==='orderAsc') ord=[a,1]; else if(q.method==='limit') lim=v; else if(q.method==='cursorAfter') after=v; }
      L.sort((x,y)=>(ord?((x[ord[0]]>y[ord[0]]?1:x[ord[0]]<y[ord[0]]?-1:0)*ord[1]):0)||x.$sequence-y.$sequence);
      if(after){ const i=L.findIndex(r=>r.$id===after); if(i<0) throw err(400,'general_cursor_not_found'); L=L.slice(i+1); }
      return {total:L.length,rows:L.slice(0,lim).map(r=>Object.assign({},r))}; })
  };
  // (another tab with the same pretend backend: its rows show up here too, and listen(f) hears about them like the real one's live updates)
  const LS=[], tell=(tb,id,op,r)=>{ if(RS[tb]&&!M.who||OWN[tb]&&OWN[tb].read&&M.who!=='owner') return; for(const f of LS) try{ f({events:['tablesdb.'+CMDB+'.tables.'+tb+'.rows.'+id+'.'+op],payload:Object.assign({},r)}); }catch(e){ console.error(e); } };
  M.listen=f=>{ LS.push(f); };
  addEventListener('storage',e=>{ if(e.key!==K||!e.newValue) return; let N=null; try{ N=JSON.parse(e.newValue); }catch(x){} if(!N||!N.t) return; const O=S; S=N; S.p=S.p||{}; for(const n of T){ S.t[n]=S.t[n]||{}; const a=O.t[n]||{}, b=S.t[n];
    for(const id in b) if(!a[id]) tell(n,id,'create',b[id]); else if(a[id].$updatedAt!==b[id].$updatedAt) tell(n,id,'update',b[id]); for(const id in a) if(!b[id]) tell(n,id,'delete',a[id]); } });
  M.put=(tb,id,d)=>{ try{ gate(tb,'add'); put(tb,id,d); save(); }catch(e){} };
  M.dump=()=>S; M.reset=()=>{ S={t:{},seq:0,p:{}}; for(const n of T) S.t[n]={}; save(); };
  // signed-in players: switch who's signed in (null: nobody), and each one's account settings
  M.as=id=>{ M.who=id||null; }; S.p=S.p||{};
  M.prefGet=k=>Promise.resolve(M.who&&S.p[M.who]?S.p[M.who][k]:undefined);
  M.prefSet=(k,v)=>{ if(!M.who) return Promise.reject(new Error('signed out')); (S.p[M.who]=S.p[M.who]||{})[k]=v; save(); return Promise.resolve(true); };
  // fill the pretend tables with a month of made-up players, for looking at the dashboard
  M.seed=(n)=>{ n=n||36; const now=Date.now(), DAY=864e5, add=(tb,id,d)=>{ try{ put(tb,id,d); }catch(e){} }, R=(a,b)=>a+Math.random()*(b-a), pick=L=>L[Math.random()*L.length|0];
    const devs=['desktop · Windows · Chrome','desktop · ChromeOS · Chrome','desktop · Mac · Safari','desktop · Windows · Edge','mobile · Android · Chrome','desktop · Windows · Firefox'];
    const of=4+stMain().length, whys=['Car dealer','Ammu-Nation','Real estate','Clothes shop','Arrested: 10% of cash and guns','Mission: Back Seat','Job: Vault heist'];
    const NM=[...Array(n)].map(()=>cmSurprise());
    for(let i=0;i<n;i++){ const pid='pseed'+i.toString(36)+Math.random().toString(36).slice(2,6), name=NM[i], dev=pick(devs), inp=Math.random()<.45?'pad':'kb', ns=1+(Math.random()*9|0), signed=Math.random()<.3;
      let rp=0, cash=500+(Math.random()*4000|0), ocash=Math.random()<.6?3000:-1, prog=0; const firstDay=now-R(0,30)*DAY, kdc={o:[0,0,0,0,0],s:[0,0,0]};
      add('names',cmKey(name),{name,pid,t:firstDay});
      const T0=[...Array(ns)].map(()=>Math.min(now-6e4,firstDay+R(0,(now-firstDay)))).sort((a,b)=>a-b); let free=0; // visits in date order, never overlapping
      for(let s=0;s<ns;s++){ const t0=Math.max(T0[s],free), sid='sseed'+i.toString(36)+'x'+s, len=R(3,95)*60, afkAt=Math.random()<.25?R(.3,.9)*len:len; let tl=t0;
        let k=0, act=0, afk=0, earn=0, spend=0; const mode=ocash>=0&&Math.random()<.55?'online':'story';
        const ev=(kind,t,extra)=>add('events',sid+'-'+(k++).toString(36),Object.assign({pid,name,sid,kind,act:Math.round(act),afk:Math.round(afk),t:Math.round(t),rank:ocash>=0?rankOf(rp):0,rp:Math.round(rp),cash,ocash,prog:prog?Math.floor(100*prog/of)+'% done · '+prog+' of '+of+' missions':'Back Seat · 0% done',mode,input:inp,dev,signed,note:'',v:pick(['2026-12-19b','2026-12-19c','2026-12-19d'])},extra||{}));
        ev('start',t0); ev('enter',t0+1e3,{note:mode==='online'?'o|enter':'s|cont'}); if(s===0&&signed) ev('signin',t0+5e3);
        if(s>0&&Math.random()<.14){ if(mode==='online'){ const rp0=Math.round(rp), c0=ocash; if(Math.random()<.5) rp=rp*.6; ocash=Math.round(ocash*.3); if(Math.random()<.6) ev('drop',t0+2e3,{note:'o|'+pick(['adopt','enter'])+'|rp:'+rp0+'>'+Math.round(rp)+'|c:'+c0+'>'+ocash}); }
          else { const c0=cash, n0=prog; cash=Math.round(cash*.4); prog=Math.max(0,prog-1); ev('drop',t0+2e3,{note:'s|'+pick(['unsaved','older','new'])+'|c:'+c0+'>'+cash+'|n:'+n0+'>'+prog}); } }
        for(let el=180;el<len+300;el+=180){ if(el<=afkAt) act=Math.min(el,afkAt); else afk=el-afkAt; const t=t0+el*1e3;
          if(mode==='online'){ rp+=R(40,260); const d=R(-200,900)|0; ocash+=d; if(d>0) earn+=d; else spend-=d; if(Math.random()<.12){ const b=(Math.random()<.7?-1:1)*Math.round(R(10000,60000)); if(ocash+b>0){ ev('money',t-5e3,{note:'o|'+(b>0?'+':'')+b+'|'+ocash+'|'+pick(whys)}); ocash+=b; if(b>0) earn+=b; else spend-=b; } } }
          else { const d=R(-50,300)|0; cash+=d; if(d>0) earn+=d; else spend-=d; }
          ev('beat',t,{note:'m:'+earn+':'+spend}); tl=t; }
        if(Math.random()<.8){ const m=mode==='online'?'o':'s', r=a=>Math.random()*a|0, K={p:r(14),c:r(5),g:r(4)}, Dd={c:r(3),r:r(2),f:r(2),b:r(2),a:r(2)}, W={}, ws=['pistol','smg','shotgun','rifle','fists','car','boom','stick'];
          if(m==='o'){ K.x=r(6); Dd.x=r(5); } let left=K.p+K.c+K.g+(K.x||0); while(left>0){ const w=pick(ws), q=1+r(Math.min(left,4)); W[w]=(W[w]||0)+q; left-=q; }
          const nk=K.p+K.c+K.g, nd=Dd.c+Dd.r+Dd.f+Dd.b, c=kdc[m]; if(m==='o'){ c[0]+=K.x; c[1]+=Dd.x; c[2]+=nk; c[3]+=nd; c[4]+=Dd.a; } else { c[0]+=nk; c[1]+=nd; c[2]+=Dd.a; }
          ev('kd',tl+10e3,{note:cmKdNote(m,K,Dd,W,c)}); for(let j=0;j<(Dd.x||0);j++) ev('pvp',t0+R(60,len)*1e3,{note:'o|by|k:'+(pick(NM.filter(x=>x!==name))||'Someone')+'|w:'+pick(ws)}); }
        prog=Math.min(of,prog+(Math.random()<.4?1:0)); if(t0+len*1e3<now-5*6e4||Math.random()<.85) ev('end',tl+20e3,{note:'m:'+earn+':'+spend}); free=tl+60*6e4; }
      if(ocash>=0){ add('scores','sseed'+i+'r',{board:'onl-rank',name,pid,score:Math.round(rp),t:now-R(0,9)*DAY,meta:String(rankOf(rp))}); add('scores','sseed'+i+'c',{board:'onl-cash',name,pid,score:Math.max(0,ocash),t:now-R(0,9)*DAY,meta:String(rankOf(rp))}); }
      add('scores','sseed'+i+'k',{board:'sty-kill',name,pid,score:kdc.s[0],t:now-R(0,9)*DAY,meta:String(kdc.s[1])});
      if(ocash>=0){ add('scores','sseed'+i+'p',{board:'onl-kill',name,pid,score:kdc.o[0],t:now-R(0,9)*DAY,meta:String(kdc.o[1])}); add('scores','sseed'+i+'n',{board:'onl-npc',name,pid,score:kdc.o[2],t:now-R(0,9)*DAY,meta:String(kdc.o[3])}); }
      if(Math.random()<.35){ const id='iseed'+i, bug=Math.random()<.6; add('ideas',id,{kind:bug?'bug':'idea',text:bug?pick(['The car falls through the highway exit by the airport.','Camera zooms way out sometimes in third person.','Parachute only works once.','Lean back button does nothing on keyboard.']):pick(['Let me turn the radio off.','More missions in the north part of the map.','A garage that holds more cars.','Arcade games please!']),t:now-R(0,20)*DAY,done:false,doneT:0});
        add('ideaby',id,{ideaId:id,name,pid,t:now-R(0,20)*DAY}); } }
    save(); return n; };
  return M; })();

// the query strings Appwrite expects (the same JSON its SDK's Query helpers make)
const cmQs=(method,attribute,values)=>{ const o={method}; if(attribute!==undefined) o.attribute=attribute; if(values!==undefined) o.values=Array.isArray(values)?values:[values]; return JSON.stringify(o); };
const CMQ={eq:(a,v)=>cmQs('equal',a,v),gt:(a,v)=>cmQs('greaterThan',a,v),desc:a=>cmQs('orderDesc',a),asc:a=>cmQs('orderAsc',a),lim:n=>cmQs('limit',undefined,n),after:id=>cmQs('cursorAfter',undefined,id)};
// what kind of computer: phone or desktop, the system and the browser (nothing that could identify anyone)
const CMDEV=(()=>{ const u=navigator.userAgent||'', ios=/iPhone|iPad|iPod/.test(u)||(/Macintosh/.test(u)&&navigator.maxTouchPoints>1), mob=ios||/Mobi|Android/i.test(u);
  const os=/CrOS/.test(u)?'ChromeOS':/Android/.test(u)?'Android':ios?'iOS':/Windows/.test(u)?'Windows':/Macintosh|Mac OS X/.test(u)?'Mac':/Linux/.test(u)?'Linux':'Other';
  const br=/Edg\//.test(u)?'Edge':/OPR\/|Opera/.test(u)?'Opera':/SamsungBrowser/.test(u)?'Samsung':/Firefox\/|FxiOS/.test(u)?'Firefox':/Chrome\/|CriOS/.test(u)?'Chrome':/Safari\//.test(u)?'Safari':'Other';
  return (mob?'mobile':'desktop')+' · '+os+' · '+br; })();
const CMV=(()=>{ try{ const s=document.querySelector('script[src*="50-community"]'); return (s&&new URL(s.src).searchParams.get('v'))||''; }catch(e){ return ''; } })();

// ================= usernames =================
// 3 to 16 letters, numbers, spaces or _, starting with a letter or number. Two names that only differ in capitals, spaces or _ count as the same.
const CMBADS=['fuck','fuk','shit','cunt','bitch','whore','slut','nigg','niga','faggot','retard','rapist','nazi','hitler','porn','dildo','pussy','twat','wank','jizz','pedo','molest','asshole','kike','tranny','penis','vagina','boob','horny','semen','incest','anal'];
const CMBADW=['fag','fags','rape','raped','cum','cock','cocks','dick','dicks','spic','chink','ass','arse','tit','tits','sex','sexy','fck','fk','fu','kkk','hoe','hoes','nude','nudes','kys','coon','dyke','gook','wop','jap','homo'];
const CMRES=['admin','administrator','owner','mod','moderator','heatsix','heat_six','dev','developer','official','staff','system','you','someone','player','anonymous','null','undefined','guest'];
const cmLeet=s=>s.toLowerCase().replace(/[0@4]/g,c=>({0:'o','@':'a',4:'a'})[c]).replace(/[1!|]/g,'i').replace(/3/g,'e').replace(/[5$]/g,'s').replace(/7/g,'t').replace(/8/g,'b');
const cmSquash=s=>s.replace(/(.)\1+/g,'$1');
function cmRude(s){ const raw=String(s||''), L=cmLeet(raw), flat=L.replace(/[^a-z]/g,''), sq=cmSquash(flat);
  if(CMBADS.some(w=>flat.includes(w)||sq.includes(cmSquash(w)))) return true;
  const words=cmLeet(raw.replace(/([a-z])([A-Z])/g,'$1 $2')).split(/[^a-z]+/).filter(Boolean);
  return words.some(w=>CMBADW.includes(w)||CMBADW.includes(cmSquash(w))); }
// rude words in board posts are starred out rather than refused (a bug report can be a little cross)
function cmClean(t){ let s=String(t||''); for(const w of CMBADS) s=s.replace(new RegExp(w,'gi'),m=>m[0]+'*'.repeat(m.length-1));
  return s.replace(/[A-Za-z]+/g,m=>CMBADW.includes(m.toLowerCase())?m[0]+'*'.repeat(m.length-1):m); }
const cmTidy=n=>String(n||'').replace(/\s+/g,' ').trim();
const cmKey=n=>cmTidy(n).toLowerCase().replace(/ /g,'_');
function cmNameErr(n){ n=cmTidy(n); if(n.length<3) return 'At least 3 letters or numbers.'; if(n.length>16) return 'At most 16 characters.';
  if(!/^[A-Za-z0-9][A-Za-z0-9_ ]*$/.test(n)) return 'Letters, numbers, spaces and _ only, starting with a letter or number.';
  if(CMRES.includes(cmKey(n))) return "That one's reserved. Try another."; if(cmRude(n)) return 'Keep it clean, please. Try another.'; return ''; }
// "Surprise me": made-up Toronto-ish handles
const CMSA=['Midnight','Turbo','Frosty','Rusty','Lucky','Sly','Neon','Rapid','Shady','Golden','Electric','Polar','Velvet','Rogue','Slick','Quiet','Northern','Lakeside','Downtown','Uptown','Snowy','Late Night','Big','Lil'];
const CMSB=['Raccoon','Streetcar','Toque','Goose','Pigeon','Snowplow','Ravine','Bluffs','Gardiner','Spadina','Dundas','Kensington','Lakeshore','Poutine','Peameal','ButterTart','Squirrel','Subway','Ferry','Slush','Moose','Loonie','Toonie','Detour','Pothole','Hydro','Condo','Tunnel','Islander','Bike Lane'];
function cmSurprise(){ for(let i=0;i<40;i++){ const a=CMSA[Math.random()*CMSA.length|0].replace(/ /g,''), b=CMSB[Math.random()*CMSB.length|0].replace(/ /g,''), r=Math.random();
    const n=r<.55?a+b:r<.8?b+'_'+(10+Math.random()*90|0):r<.9?'The'+b:b+'Six'; if(n.length<=16&&!cmNameErr(n)) return n; } return 'Raccoon_'+(100+Math.random()*900|0); }
// this player: a random id (no account needed) and their username, kept in this browser
CM.pid=(()=>{ let p=''; try{ p=localStorage.getItem('heatsix-pid')||''; }catch(e){} if(!/^[a-z0-9]{8,24}$/.test(p)){ p='p'+Date.now().toString(36)+Math.random().toString(36).slice(2,8); try{ localStorage.setItem('heatsix-pid',p); }catch(e){} } return p; })();
CM.me=(()=>{ try{ const o=JSON.parse(localStorage.getItem('heatsix-name')||'null'); if(o&&typeof o.n==='string'&&!cmNameErr(o.n)) return o; }catch(e){} return null; })();
// every player id this player had before (the id changes when signing in takes on the account's own), so a name claimed under any of them stays theirs
const CMPK='heatsix-pids', cmPidOk=p=>/^[a-z0-9]{8,24}$/.test(p||'');
function cmPids(){ let a=[]; try{ a=JSON.parse(localStorage.getItem(CMPK)||'[]'); }catch(e){} return Array.isArray(a)?a.filter(p=>cmPidOk(p)&&p!==CM.pid):[]; }
function cmPidAdd(L){ const a=cmPids(); let ch=false; for(const p of L||[]) if(cmPidOk(p)&&p!==CM.pid&&!a.includes(p)){ a.push(p); ch=true; } if(ch) try{ localStorage.setItem(CMPK,JSON.stringify(a.slice(-12))); }catch(e){} return ch; }
const cmMyPid=p=>!!p&&(p===CM.pid||cmPids().includes(p));
function cmPidSet(p){ if(!cmPidOk(p)||p===CM.pid) return ''; const old=CM.pid; CM.pid=p; try{ localStorage.setItem('heatsix-pid',p); }catch(e){} cmPidAdd([old]); return old; }
const cmName=()=>CM.me?CM.me.n:'';
const cmNeedName=()=>!CM.me||!!CM.me.clash;
function cmMeSave(){ try{ if(CM.me) localStorage.setItem('heatsix-name',JSON.stringify(CM.me)); else localStorage.removeItem('heatsix-name'); }catch(e){} }

// ---- talking to the tables: one place that knows what each kind of failure means ----
// net: 'wait' (not asked yet) · 'ok' · 'soon' (the tables aren't set up yet) · 'off' (no internet) · 'here' (this copy of the game can't reach them)
const cmUser=()=>{ if(CMMOCK) return CMMOCK.who?{id:CMMOCK.who,email:''}:null; const C=window.HSCloud; return C&&C.user?C.user():null; };
async function cmD(){ if(CMMOCK) return CMMOCK.db; if(!CM.reach) return null; const C=window.HSCloud; if(!C||!C.db) return null; if(!await C.ready) return null; return C.db(); }
function cmKind(e){ if(!e) return 'net'; if(e.cm) return e.cm; const c=+e.code||0, t=String(e.type||''); if(!c) return 'net';
  if(c===404) return /row_not_found|document_not_found/.test(t)?'missing':'soon'; if(c===409) return 'dup'; if(c===401||c===403) return 'deny'; if(c===429) return 'busy'; if(c>=500) return 'net'; return 'bad'; }
// While the tables are known to be missing, don't ask again for 10 minutes (each "not there" answer is a red line in the browser's console);
// refreshing a screen by hand always asks
CM.soonT=0; if(!CMMOCK) try{ CM.soonT=+localStorage.getItem('heatsix-cmsoon')||0; if(Date.now()-CM.soonT<600000) CM.net='soon'; }catch(e){}
const cmSkip=()=>CM.net==='soon'&&Date.now()-CM.soonT<600000&&!(Date.now()<CM.forceT);
function cmSoon(on){ CM.soonT=on?Date.now():0; if(!CMMOCK) try{ if(on) localStorage.setItem('heatsix-cmsoon',String(CM.soonT)); else localStorage.removeItem('heatsix-cmsoon'); }catch(e){} }
CM.forceT=0; const cmForce=()=>{ CM.forceT=Date.now()+8000; };
async function cmRun(f){ if(cmSkip()){ const e=new Error('not set up yet'); e.cm='soon'; throw e; } const D=await cmD(); if(!D){ const e=new Error('unavailable'); e.cm=CM.reach?'net':'here'; CM.net=e.cm==='here'?'here':CM.net==='soon'?'soon':'off'; throw e; }
  try{ const r=await f(D); if(CM.soonT) cmSoon(false); CM.net='ok'; return r; }
  catch(e){ const k=cmKind(e); e.cm=k; if(k==='soon'){ CM.net='soon'; cmSoon(true); } else if(k==='net') CM.net='off'; else if(k!=='busy'){ if(CM.soonT) cmSoon(false); CM.net='ok'; } throw e; } }
// every row of a table that matches, a page at a time (onPage: how many so far)
async function cmList(tb,qs,max,onPage){ max=max||1000; const out=[]; let after=null;
  while(out.length<max){ const n=Math.min(500,max-out.length), Q=qs.concat([CMQ.lim(n)]); if(after) Q.push(CMQ.after(after));
    const r=await cmRun(D=>D.listRows({databaseId:CMDB,tableId:tb,queries:Q})), L=(r&&r.rows)||[]; out.push(...L); if(onPage) onPage(out.length); if(L.length<n) break; after=L[L.length-1].$id; }
  return out; }
const cmId=p=>p+Date.now().toString(36)+Math.random().toString(36).slice(2,8);
// things waiting to be sent: the last 300 play-time records and the last 100 of everything else (ideas, scores). Rows have their id chosen here,
// so sending one twice does nothing (the second try finds it already there)
const CMQK='heatsix-cmq';
function cmQRead(){ try{ const a=JSON.parse(localStorage.getItem(CMQK)||'[]'); return Array.isArray(a)?a:[]; }catch(e){ return []; } }
function cmQWrite(a){ try{ localStorage.setItem(CMQK,JSON.stringify(a)); }catch(e){} }
function cmQAdd(tb,id,d){ const a=cmQRead(); a.push({tb,id,d}); let ev=0, ot=0;
  for(let i=a.length-1;i>=0;i--){ if(a[i].tb==='events'){ if(++ev>300) a.splice(i,1); } else if(++ot>100) a.splice(i,1); } cmQWrite(a); }
function cmQDrop(id){ cmQWrite(cmQRead().filter(x=>x.id!==id)); }
function cmQTry(id){ const a=cmQRead(), it=a.find(x=>x.id===id); if(!it) return 9; it.n=(it.n|0)+1; cmQWrite(a); return it.n; }
async function cmFlush(){ if(CM.flushing||!CM.reach||cmSkip()) return; CM.flushing=true; let sent=0, posted=false;
  try{ for(let pass=0;pass<2;pass++){ if(pass===1&&posted){ posted=false; cmPosted(); } for(const it of cmQRead()){ // what players wrote first, play-time records after
      if((it.tb==='events')!==(pass===1)) continue; if(it.tb==='events'&&!CM.anOk&&!CMMOCK) continue; if(sent>=40) return;
      let k='ok'; try{ await cmRun(D=>D.createRow({databaseId:CMDB,tableId:it.tb,rowId:it.id,data:it.d})); }catch(e){ k=e.cm||'net'; }
      if(k==='net'||k==='soon'||k==='busy'||k==='here') return;
      if((k==='deny'||k==='bad')&&cmQTry(it.id)<3) continue; // (a table set up differently than expected: give it a couple more tries, then let it go)
      cmQDrop(it.id); sent++; if(it.tb==='ideas') posted=true; } } }
  finally{ CM.flushing=false; if(posted) cmPosted(); } }
// a new idea went out: show the board as it is now
function cmPosted(){ CM.ideasT=0; if(state==='cm'&&CM.view==='ideas'&&!CM.comp){ cmIdeasLoad(); if(/^Sending/.test($('cmD').textContent)) cmMsg('On the board. Thanks!'); } }
// on the way out of the page: a request the browser finishes even after the tab is closed
function cmBeacon(tb,id,d){ if(CMMOCK){ CMMOCK.put(tb,id,d); return; } if(!CM.reach||CM.net==='soon'||CM.net==='here') return; if(tb==='events'&&!CM.anOk) return;
  const C=window.HSCloud; if(!C||!C.endpoint) return;
  try{ fetch(C.endpoint+'/tablesdb/'+CMDB+'/tables/'+tb+'/rows',{method:'POST',keepalive:true,credentials:'omit',headers:{'content-type':'application/json','X-Appwrite-Project':C.project},body:JSON.stringify({rowId:id,data:d})}).catch(()=>{}); }catch(e){} }
// is anything there? (asked once at the start, then every couple of minutes until the tables answer)
let cmReadyRes=null; CM.readyP=new Promise(r=>{ cmReadyRes=r; }); setTimeout(()=>cmReadyRes&&cmReadyRes(false),6000);
// (only when there's something to send or a name to claim)
const cmNeedNet=()=>CM.me&&!CM.me.claimed&&!CM.me.clash||cmQRead().some(x=>x.tb!=='events'||CM.anOk||CMMOCK);
async function cmProbe(){ if(!CM.reach){ CM.net='here'; cmReadyRes(false); return; } if(!cmNeedNet()||cmSkip()){ cmReadyRes(false); return; }
  try{ await cmRun(D=>D.listRows({databaseId:CMDB,tableId:'scores',queries:[CMQ.lim(1)]})); }catch(e){}
  cmReadyRes(CM.net==='ok'); if(CM.net==='ok'){ cmClaimLater(); cmFlush(); cmGiftsCheck(); } cmTitleWho(); }
const cmNetLine=()=>CM.net==='soon'?'The online board opens soon.':CM.net==='off'?"Can't reach the internet right now.":CM.net==='here'?'This copy of the game is offline. The online parts are on the Heat Six website: thereal2025.github.io/heat-six':'';

// ---- names: claimed in the names table, so each one belongs to one player ----
// 'ok' (it's yours), 'taken' (someone else's), 'later' (couldn't check: kept on this computer and claimed when the tables answer)
async function cmClaim(n){ const id=cmKey(n);
  try{ await cmRun(D=>D.createRow({databaseId:CMDB,tableId:'names',rowId:id,data:{name:cmTidy(n),pid:CM.pid,t:Date.now()}})); return 'ok'; }
  catch(e){ if(e.cm==='dup'){ try{ const r=await cmRun(D=>D.getRow({databaseId:CMDB,tableId:'names',rowId:id})); return r&&cmMyPid(r.pid)?'ok':'taken'; }catch(e2){ return 'later'; } } return 'later'; } }
async function cmClaimLater(){ const me=CM.me; if(!me||CM.claiming||me.claimed&&!me.clash||me.clash&&CM.clashChk===me.n+CM.pid) return; CM.claiming=true; if(me.clash) CM.clashChk=me.n+CM.pid;
  try{ const r=await cmClaim(me.n); if(CM.me!==me) return; if(r==='ok'){ const was=me.clash; me.claimed=true; me.clash=false; cmMeSave(); if(was){ cmTitleWho(); cmAcctPush(); cmNameBoards(''); } } else if(r==='taken'&&!me.clash){ me.clash=true; cmMeSave(); cmTitleWho(); } }
  finally{ CM.claiming=false; } }
function cmSetName(n,claimed){ n=cmTidy(n); const old=cmName(); CM.me={n,k:cmKey(n),t:Date.now(),claimed:!!claimed}; cmMeSave(); cmTitleWho();
  if(old!==n){ cmEv('name',{note:old.slice(0,64)}); cmAcctPush(); cmNameBoards(old); } else { cmAcctPush(); cmAllScores(true); } }
// A new name, or rows of this player's under another id (a 'Player N' from old saves, the id a computer had before signing in): every board
// this player is on gets a fresh row with the name for each of those ids, at the score already there (scores only count the best, and the
// name shown is the newest), so no board keeps showing an old name or a 'Player N', and each player is on a board once.
// Other ids this browser remembers are only included if their rows show this player's old or new name, so on a shared computer someone
// else's rows are never renamed; 'also' is ids that are this account's for sure (its 'Player N').
async function cmNameBoards(old,also){ if(cmNeedName()) return 0; const nm=cmName(), keep=new Set([cmKey(nm),old?cmKey(old):'']), ids=[...new Set([CM.pid,...cmPids(),...(also||[])])].filter(cmPidOk).slice(0,20); let rows=[];
  if(CM.reach&&!cmSkip()) try{ rows=await cmList('scores',[CMQ.eq('pid',ids)],3000); }catch(e){ rows=[]; }
  if(cmName()!==nm) return 0;
  const last=new Map(); for(const x of rows){ const w=last.get(x.pid); if(!w||(+x.t||0)>(+w.t||0)) last.set(x.pid,x); }
  const ok=new Set(ids.filter(p=>p===CM.pid||(also||[]).includes(p)||last.has(p)&&keep.has(cmKey(last.get(p).name||''))));
  const best=new Map(); for(const x of rows){ if(!ok.has(x.pid)||!/^[a-z0-9-]{1,24}$/.test(x.board||'')) continue; const k=x.pid+'|'+x.board, w=best.get(k); if(!w||(+x.score||0)>(+w.score||0)) best.set(k,x); }
  let V={}; try{ V=cmBoardVals(cmMine()); }catch(e){}
  for(const b of CMLB0){ const v=V[b.id]; if(!v) continue; const k=CM.pid+'|'+b.id, sc=Math.max(0,Math.round(+v[0]||0)), w=best.get(k), m=v[1];
    if(!w||sc>(+w.score||0)) best.set(k,{pid:CM.pid,board:b.id,score:sc,meta:typeof m==='object'&&m?JSON.stringify(m):String(m==null?'':m)}); }
  const o=cmLbLocal(), now=Date.now(); let n=0;
  for(const x of best.values()){ if(n>=90) break; const sc=Math.max(0,Math.round(+x.score||0)); n++;
    cmQAdd('scores',cmId('s'),{board:x.board,name:nm,pid:x.pid,score:sc,t:now,meta:String(x.meta||'').slice(0,64)});
    if(x.pid===CM.pid){ const sk=x.board+'|'+CM.pid; if(o.sent[sk]==null||sc>+o.sent[sk]) o.sent[sk]=sc; } if(CM.lb[x.board]) CM.lb[x.board].t=0; }
  cmLbSave(o); CM.lbT=Date.now(); cmFlush(); return n; }
// signed in: the username and player id live in the account too (prefs 'hsn'), so they follow the player to other computers
// (the account's settings; the pretend backend keeps its own)
function cmPrefGet(k){ if(CMMOCK) return CMMOCK.prefGet(k); const C=window.HSCloud; return C&&C.prefGet?C.prefGet(k):Promise.reject(new Error('offline')); }
function cmPrefSet(k,v){ if(CMMOCK) return CMMOCK.prefSet(k,v); const C=window.HSCloud; return C&&C.prefSet?C.prefSet(k,v):Promise.reject(new Error('offline')); }
function cmAcctPush(){ if(!cmUser()||!CM.me||CM.me.clash) return; cmPrefSet('hsn',JSON.stringify({n:CM.me.n,p:CM.pid,t:CM.me.t,o:cmPids().slice(-8)})).catch(()=>{}); }
async function cmAcctLink(){ if(!cmUser()) return ''; let a=null; try{ a=JSON.parse((await cmPrefGet('hsn'))||'null'); }catch(e){ return ''; }
  if(!(a&&typeof a.n==='string'&&!cmNameErr(a.n)&&/^[a-z0-9]{8,24}$/.test(a.p||''))){
    // no username in the account yet. If it was put on the leaderboards from its old saves ('hsb'), take that player id on, so those rows are this player's
    let b=null; try{ b=JSON.parse((await cmPrefGet('hsb'))||'null'); }catch(e){}
    if(!(b&&/^[a-z0-9]{8,24}$/.test(b.p||''))){ cmAcctPush(); return ''; }
    if(typeof b.n==='string'&&!cmNameErr(b.n)) CM.sugg=b.n;
    // (a name this computer already has stays: it was claimed under the id this computer had, which is remembered as this player's too)
    const old=cmPidSet(b.p);
    // (and its 'Player N' rows take on the name, see cmNameBoards)
    if(CM.me&&CM.me.clash){ CM.clashChk=''; cmClaimLater(); } else if(CM.me){ cmAcctPush(); cmNameBoards(''); }
    return old; }
  const more=cmPidAdd(Array.isArray(a.o)?a.o:[]), old=cmPidSet(a.p);
  if(!CM.me||CM.me.n!==a.n||CM.me.clash){ const had=cmName(); CM.me={n:a.n,k:cmKey(a.n),t:+a.t||Date.now(),claimed:true}; cmMeSave(); cmTitleWho(); if(had!==a.n) toast('Playing as '+a.n+' (from your account)','gold'); }
  // an account that already had a name when it was given a 'Player N' from its old saves: those rows are this player's, under their name
  let b=null; try{ b=JSON.parse((await cmPrefGet('hsb'))||'null'); }catch(e){} const bp=b&&cmPidOk(b.p)?b.p:'';
  if(bp&&bp!==CM.pid&&!(Array.isArray(a.o)&&a.o.includes(bp))&&!cmNeedName()){ cmPidAdd([bp]); cmAcctPush(); cmEv('link',{note:'from:'+bp}); cmNameBoards('',[bp]); return old; }
  if(old||more) cmAcctPush(); return old; }

// ================= play time, with an AFK check =================
// Time counts as active while the page is on screen and the player has touched a key, the mouse, a controller or the screen in the last
// 2 minutes. After that it's AFK time (counted apart). A hidden tab counts as neither. A record goes out when the visit starts, every
// 3 minutes, and when the page closes; each carries the visit's running totals and where the player is (rank, money, story, mode).
const CMA={sid:'s'+Date.now().toString(36)+Math.random().toString(36).slice(2,6),seq:0,act:0,afk:0,last:performance.now(),tick:performance.now(),beatAt:Date.now(),sentA:0,sentF:0,touch:false,pf:0,ended:false};
const cmPoke=()=>{ CMA.last=performance.now(); };
// away from the keyboard: nothing touched for 2 minutes (the story and online play-time counters use this too, so idle time isn't play time)
function cmAfk(){ return performance.now()-CMA.last>=120000; }
addEventListener('keydown',cmPoke,true); addEventListener('mousedown',cmPoke,true); addEventListener('mousemove',cmPoke,{capture:true,passive:true}); addEventListener('wheel',cmPoke,{capture:true,passive:true});
addEventListener('touchstart',()=>{ CMA.touch=true; cmPoke(); },{capture:true,passive:true}); addEventListener('pointerdown',e=>{ if(e.pointerType==='mouse') CMA.touch=false; },{capture:true,passive:true});
// controller: a look at the buttons and sticks every 8th frame is plenty for a 2-minute timeout
{ const rp0=readPad; readPad=function(){ rp0(); if(PAD.on&&!(++CMA.pf&7)&&(PAD.lx||PAD.ly||PAD.rx||PAD.ry||PAD.prev.indexOf(true)>=0)){ CMA.last=performance.now(); CMA.touch=false; } }; }
function cmStats(){ const inG=netInGame(), on=ONL.on, O=on?ONL.op:opRead(OPKEY), rp=O?Math.max(0,+O.rp||0):0; let cash=-1, prog='';
  try{ if(inG&&!on){ cash=Math.round(P.cash); prog=svProg({story:{bs:STORY.bs,done:STORY.done,ids:STORY.ids}}); }
    else { const k=svNewest(), S=k==null?null:SV.list[k]; if(S){ cash=Math.round(+S.cash||0); prog=svProg(S); } } }catch(e){}
  return {pid:CM.pid,name:cmName(),rank:O?rankOf(rp):0,rp:Math.round(rp),cash,ocash:O?Math.round(on?P.cash:+O.cash||0):-1,prog:String(prog).slice(0,48),
    mode:on?'online':inG?'story':'menu',input:CMA.touch?'touch':inputMode,dev:CMDEV,signed:!!cmUser(),note:'',v:CMV.slice(0,24)}; }
function cmEv(kind,extra){ const d=Object.assign(cmStats(),{sid:CMA.sid,kind,act:Math.round(CMA.act),afk:Math.round(CMA.afk),t:Date.now()},extra||{}), id=CMA.sid+'-'+(CMA.seq++).toString(36);
  if(kind==='beat'||kind==='end'){ CMA.sentA=d.act; CMA.sentF=d.afk; CMA.beatAt=Date.now(); } cmQAdd('events',id,d); return {id,d}; }
function cmBeat(){ if(Math.round(CMA.act)===CMA.sentA&&Math.round(CMA.afk)===CMA.sentF){ CMA.beatAt=Date.now(); return; } cmEv('beat',{note:cmMNote()}); cmFlush(); }
CMA.n=0;
setInterval(()=>{ const now=performance.now(), dt=Math.min(15,(now-CMA.tick)/1000); CMA.tick=now; if(document.hidden) return;
  if(now-CMA.last<120000) CMA.act+=dt; else CMA.afk+=dt;
  if(Date.now()-CMA.beatAt>=180000) cmBeat();
  if(!(++CMA.n%60)){ if(CM.net==='ok') cmFlush(); else if(CM.net!=='here'&&!(CMA.n%120)) cmProbe(); }
  if(!(CMA.n%15)) cmAllScores(false); if(!(CMA.n%120)) cmGiftsCheck(); cmGiftTick(); cmMCtx(); },1000);
document.addEventListener('visibilitychange',()=>{ if(document.hidden){ cmBeat(); cmAllScores(true); } else CMA.tick=performance.now(); });
addEventListener('pagehide',()=>{ if(CMA.ended) return; CMA.ended=true; cmAllScores(true); try{ cmMTick(); cmMBigFlush(); }catch(e){} const e=cmEv('end',{note:cmMNote()}); cmBeacon('events',e.id,e.d);
  for(const it of cmQRead()) if(it.tb!=='events'&&it.id!==e.id) cmBeacon(it.tb,it.id,it.d); });
addEventListener('pageshow',e=>{ if(e.persisted) CMA.ended=false; });
cmEv('start');

// ================= money and rank watch =================
// So the owner can tell spending from losing. While someone plays, every change to their money adds to the visit's money in and money
// out (sent with the play-time records), and a big one goes out on its own with what caused it: a shop, an arrest, a hospital bill, a job.
// This computer also remembers the last rank and money it saw. When a character comes back with less (closed without saving, an older
// save, the account's copy, a new story), a 'drop' record says so, with the reason. Notes are short: mode|what|key:value|...
const CMM={k:'',c:0,rp:-1,earn:0,spend:0,n:0,big:null,force:'',act:null,mis:null,saveT:0,applied:null};
const CMMK='heatsix-mlast';
CMM.last=(()=>{ try{ const o=JSON.parse(localStorage.getItem(CMMK)||'null'); if(o&&typeof o==='object') return o; }catch(e){} return {}; })();
const cmMNote=()=>'m:'+Math.round(CMM.earn)+':'+Math.round(CMM.spend);
const cmMKey=()=>ONL.on&&ONL.op?'o':netInGame()&&state!=='start'?'s':'';
function cmStoryN(){ try{ return svPct({story:{bs:STORY.bs,done:STORY.done,ids:STORY.ids}}).n; }catch(e){ return 0; } }
// what's going on right now, for a money change: a menu's title, a job, an arrest...
function cmWhy(){ if(CMM.force) return CMM.force; const now=performance.now(); let w='';
  if(state==='menu'&&MENU.o&&MENU.o.title) w=String(MENU.o.title);
  else if(window.HSPhone&&HSPhone.isOpen&&(()=>{ try{ return HSPhone.isOpen(); }catch(e){ return false; } })()) w='Phone';
  else if(ONL.on&&ONL.act) w='Job: '+String(ONL.act.nm||ONL.act.kind||'online job');
  else if(ONL.on&&CMM.act&&now-CMM.act.t<6000) w='Job: '+CMM.act.nm;
  else if(!ONL.on){ let m=null; try{ m=misNow(); }catch(e){} if(m) w='Mission: '+String(m.name||'a job'); else if(CMM.mis&&now-CMM.mis.t<6000) w='Mission: '+CMM.mis.nm; }
  if(!w) w=P.zone?'Indoors':P.car?'Driving':state==='play'?'Out in the city':String(state);
  return w.replace(/\|/g,'/').slice(0,40); }
function cmMCtx(){ if(ONL.on||!netInGame()) return; let m=null; try{ m=misNow(); }catch(e){} if(m) CMM.mis={nm:String(m.name||'a job'),t:performance.now()}; }
// a big change, or several small ones for the same thing within 3 seconds, goes out as one 'money' record (40 a visit at most)
function cmMBig(k,d,before){ const why=cmWhy(), b=CMM.big, now=Date.now();
  if(b&&b.k===k&&b.why===why&&(b.d>0)===(d>0)&&now-b.t1<3000){ b.d+=d; b.t1=now; return; }
  cmMBigFlush(); CMM.big={k,d,before,why,t1:now}; }
function cmMBigFlush(){ const b=CMM.big; if(!b) return; CMM.big=null; const a=Math.abs(b.d);
  if(!(a>=10000||a>=1000&&a>=.25*Math.max(1,b.before))||CMM.n>=40) return; CMM.n++;
  cmEv('money',{note:(b.k+'|'+(b.d>0?'+':'')+Math.round(b.d)+'|'+Math.round(b.before)+'|'+b.why).slice(0,80)}); }
function cmMRemember(k){ CMM.saveT=Date.now(); const L=CMM.last, c=Math.round(+P.cash||0);
  if(k==='o'){ const O=ONL.op; L.o={cid:String(O.cid||''),rp:Math.round(+O.rp||0),c,t:Date.now()}; }
  else { const j=svNewest(); L.s={c,n:cmStoryN(),t:Date.now(),st:j==null?0:+SV.list[j].t||0}; }
  try{ localStorage.setItem(CMMK,JSON.stringify(L)); }catch(e){} }
function cmDrop(k,cause,f){ const p=[k,cause]; for(const key in f) if(f[key]!=null&&f[key]!=='') p.push(key+':'+f[key]); cmEv('drop',{note:p.join('|').slice(0,80)}); cmFlush(); }
// starting to play in a mode: what came back, against what this computer last saw
function cmMEnter(k){ const c=Math.round(+P.cash||0), L=k==='o'?CMM.last.o:CMM.last.s;
  if(k==='o'){ const O=ONL.op, rp=Math.round(+O.rp||0), cid=String(O.cid||''); cmEv('enter',{note:'o|enter'});
    if(L&&(rp<L.rp||c<L.c-Math.max(500,L.c*.05))) cmDrop('o','enter',{rp:L.rp+'>'+rp,c:L.c+'>'+c,cid:L.cid&&cid!==L.cid?'new':''}); }
  else { const n=cmStoryN(), A=CMM.applied, j=svNewest(), nt=j==null?0:+SV.list[j].t||0;
    const cause=/^new/.test(SV.boot||'')?'new':!A?(SV.list.some(Boolean)?'cont':'fresh'):A.k!==j&&A.t<nt?'older':'cont';
    cmEv('enter',{note:'s|'+cause+(A&&A.k>=0?'|sl:'+A.k:'')});
    if(L&&(n<L.n||c<L.c-Math.max(500,L.c*.05))) cmDrop('s',cause==='cont'?(A&&A.t&&A.t<L.t?'unsaved':'cont'):cause,{c:L.c+'>'+c,n:L.n+'>'+n,sl:A&&A.k>=0?A.k:''}); }
  CMM.saveT=Date.now(); }
function cmMTick(){ const k=cmMKey(); if(!k){ CMM.k=''; return; } const c=Math.round(+P.cash||0);
  if(k!==CMM.k){ CMM.k=k; CMM.c=c; CMM.rp=k==='o'?Math.round(+ONL.op.rp||0):-1; cmMBigFlush(); cmMEnter(k); return; }
  const d=c-CMM.c; if(d){ CMM.c=c; if(d>0) CMM.earn+=d; else CMM.spend-=d; cmMBig(k,d,c-d); }
  if(k==='o'){ const rp=Math.round(+ONL.op.rp||0); if(CMM.rp>=0&&rp<CMM.rp) cmDrop('o','play',{rp:CMM.rp+'>'+rp,w:cmWhy().slice(0,30)}); CMM.rp=rp; }
  if(CMM.big&&Date.now()-CMM.big.t1>=3000) cmMBigFlush();
  if(Date.now()-CMM.saveT>=5000) cmMRemember(k); }
setInterval(cmMTick,250);
// the moments money changes for a reason the screen doesn't show: a save loading, the account's copy arriving, an arrest or a hospital bill
{ const as0=applySave; applySave=function(S){ CMM.applied={k:SV.list.indexOf(S),t:+(S&&S.t)||0}; CMM.k=''; return as0.apply(this,arguments); }; }
{ const ad0=opAdopt; opAdopt=function(o){ const live=ONL.on&&CMM.k==='o'&&!!ONL.op, rp0=live?Math.round(+ONL.op.rp||0):0, c0=live?Math.round(+P.cash||0):0, cid0=live?String(ONL.op.cid||''):'';
    const r=ad0.apply(this,arguments);
    if(live&&ONL.op){ const rp=Math.round(+ONL.op.rp||0), c=Math.round(+P.cash||0); cmEv('enter',{note:'o|adopt'});
      if(rp<rp0||c<c0-Math.max(500,c0*.05)) cmDrop('o','adopt',{rp:rp0+'>'+rp,c:c0+'>'+c,cid:cid0!==String(ONL.op.cid||'')?'new':''});
      CMM.c=c; CMM.rp=rp; cmMRemember('o'); }
    return r; }; }
{ const rs0=respawn; respawn=function(){ cmMTick(); CMM.force=P.koKind==='cuffed'?'Arrested: 10% of cash and guns':'Hospital bill'; try{ return rs0.apply(this,arguments); } finally{ cmMTick(); CMM.force=''; } }; }
{ const ae0=actEnd; actEnd=function(){ const A=ONL.act; if(A) CMM.act={nm:String(A.nm||A.kind||'online job'),t:performance.now()}; return ae0.apply(this,arguments); }; }

// ================= screens: opening, closing, keys and buttons =================
// state 'cm' with CM.view: 'name' (pick a username), 'ideas' (the board), 'lb' (leaderboards), 'dash' (the owner's dashboard)
const CMFROM={start:'start',pause:'pause',set:'setm',net:'netm'};
document.body.insertAdjacentHTML('beforeend',`<div class="screen" id="cmNm" hidden><div class="card cmnc">
  <h1 class="title" id="cmNmT">Pick a username</h1><p class="who" id="cmNmH"></p>
  <input class="acin" id="cmNmIn" maxlength="16" spellcheck="false" autocomplete="off" autocapitalize="off" placeholder="Your username">
  <p class="cmmsg" id="cmNmMsg"></p><div class="cmosk" id="cmNmK" hidden></div><p class="cmkeys" id="cmNmKh"></p>
  <div class="cmbtns" id="cmNmB"><button class="play" id="cmNmGo">Let's go</button><button class="play alt" id="cmNmSur">Surprise me</button><button class="play alt" id="cmNmBack">Back</button></div>
  <p class="fine cmpriv">Your username, play time and rank are shared with the game's maker to make the game better. No emails and nothing else personal. If they ever look at your game to help with a bug, a notice on your screen says so.</p></div></div>
<div class="screen" id="cmm" hidden><div class="setw cmw"><div class="cmhd"><h1 class="title" id="cmT"></h1><span class="cmst" id="cmSt"></span></div>
  <div class="stabs" id="cmB"></div><p class="cmsub" id="cmSub"></p><div class="setl cml" id="cmL"></div>
  <div class="setd"><p id="cmD"></p><p class="cmkeys" id="cmK"></p></div></div></div><div class="cmtip" id="cmTip" hidden></div>`);
function cmOpen(view,from,opt){ if(state==='cm') cmHide(); else { CM.from=from||state; CM.ret=state; }
  CM.view=view; CM.opt=opt||{}; CM.arm=''; const fs=CMFROM[CM.from]; if(fs&&$(fs)) $(fs).hidden=true;
  state='cm'; document.body.classList.add('cmon'); if(CM.from==='pause'||!$('hud').hidden) msRelease();
  if(view==='name'){ $('cmNm').hidden=false; cmNameShow(); } else { $('cmm').hidden=false; $('cmm').classList.toggle('wide',view==='dash'); cmShow(); } }
function cmHide(){ $('cmNm').hidden=true; $('cmm').hidden=true; $('cmTip').hidden=true; const a=document.activeElement; if(a&&a.blur&&(a.id==='cmNmIn'||a.id==='cmTa')) a.blur(); }
function cmClose(){ if(state!=='cm') return; cmHide(); CM.comp=null; CM.dp=null; const f=CM.from, after=CM.opt.after, oc=CM.opt.onClose; state=CM.ret||f; document.body.classList.remove('cmon'); CM.view='';
  if(f==='set') scrShow('set'); else if(f==='net'){ $('netm').hidden=false; netRender(); } else if(CMFROM[f]){ $(CMFROM[f]).hidden=false; scrHL(f); if(f==='pause') pauseInfo(); }
  cmTitleWho(); if(oc) try{ oc(); }catch(e){} if(after) setTimeout(after,0); }
// the world stands still behind these screens during play, like it does behind Settings
{ const ms0=menuStill; menuStill=function(){ return ms0()||(state==='cm'&&!$('hud').hidden); }; }
const cmSel=()=>blip(700,.03,'sine',.05), cmOk=()=>blip(880,.05,'sine',.06), cmBad=()=>blip(220,.12,'square',.08);
// key hints for whatever is in your hands: [[pad button, key, what it does], ...]
function cmHint(L){ const pad=inputMode==='pad', pc=b=>/^[ABXY]$/.test(b)?'pad pad-'+b:'pad';
  return L.filter(x=>pad?x[0]:x[1]).map(x=>(pad?`<kbd class="${pc(x[0])}">${x[0]}</kbd>`:x[1].split('/').map(k=>`<kbd>${k}</kbd>`).join(' '))+' '+x[2]).join(' · '); }
const cmEsc=t=>nesc(t==null?'':t);
function cmWhen(t,time){ if(!t) return '—'; try{ const d=new Date(t); return d.toLocaleDateString('en-CA',{month:'short',day:'numeric'})+(time?' · '+d.toLocaleTimeString('en-CA',{hour:'numeric',minute:'2-digit'}):''); }catch(e){ return ''; } }
function cmDur(s){ s=Math.max(0,s|0); if(s<60) return s+' s'; const h=Math.floor(s/3600), m=Math.floor(s/60)%60; return h?h+' h '+m+' min':m+' min'; }
const cmN=n=>(+n||0).toLocaleString('en-CA');
addEventListener('keydown',e=>{ if(state!=='cm') return; e.stopImmediatePropagation(); const was=inputMode; setInput('kb');
  if(CM.view==='name') cmNameKey(e,was); else cmListKey(e,was); },true);
function cmPad(edge,lx,ly,ry){ if(CM.view==='name'){ cmNamePad(edge,lx,ly); return; }
  if(CM.im!==inputMode){ CM.im=inputMode; if(!CM.comp) cmRender(); } cmListPad(edge,lx,ly,ry); }

// ---- the on-screen keyboard for controllers (the username screen and the ideas board use it) ----
const CMK={el:null,inp:null,rows:[],r:1,c:0,caps:false,sym:false,navT:0,ex:[],text:false,on:null};
const CMKR={name:[['1','2','3','4','5','6','7','8','9','0'],['q','w','e','r','t','y','u','i','o','p'],['a','s','d','f','g','h','j','k','l','_'],['z','x','c','v','b','n','m']],
  text:[['1','2','3','4','5','6','7','8','9','0'],['q','w','e','r','t','y','u','i','o','p'],['a','s','d','f','g','h','j','k','l',"'"],['z','x','c','v','b','n','m',',','.','?']],
  sym:[['1','2','3','4','5','6','7','8','9','0'],['!','?','.',',',"'",'"','-','(',')',':'],['/','&','#','@','%','+','=','*',';','~']]};
function cmKbd(el,inp,o){ CMK.el=el; CMK.inp=inp; CMK.text=!!o.text; CMK.ex=o.ex||[]; CMK.on=o.on; CMK.sym=false; if(o.reset!==false){ CMK.r=1; CMK.c=0; CMK.caps=!inp.value; } cmKbdDraw(); }
function cmKbdDraw(){ const L=CMK.text?(CMK.sym?CMKR.sym:CMKR.text):CMKR.name, bot=[{k:'caps',t:'Caps',w:1,on:CMK.caps}];
  if(CMK.text) bot.push({k:'sym',t:CMK.sym?'abc':'#+=',w:1}); bot.push({k:'sp',t:'Space',w:3},{k:'bs',t:'⌫',w:1},...CMK.ex);
  CMK.rows=[...L.map(r=>r.map(ch=>({ch}))),bot]; CMK.r=clamp(CMK.r,0,CMK.rows.length-1); CMK.c=clamp(CMK.c,0,CMK.rows[CMK.r].length-1);
  CMK.el.innerHTML=CMK.rows.map((row,r)=>'<div class="kr">'+row.map((k,c)=>`<button tabindex="-1" data-r="${r}" data-c="${c}" class="${k.w?'w'+k.w:''}${k.go?' go':''}${k.on?' on':''}${r===CMK.r&&c===CMK.c?' sel':''}">${cmEsc(k.ch?(CMK.caps?k.ch.toUpperCase():k.ch):k.t)}</button>`).join('')+'</div>').join(''); }
function cmKbdHL(){ for(const b of CMK.el.querySelectorAll('button')) b.classList.toggle('sel',+b.dataset.r===CMK.r&&+b.dataset.c===CMK.c); }
function cmKbdMove(dx,dy){ const R=CMK.rows; if(dx){ const n=R[CMK.r].length; CMK.c=(CMK.c+dx+n)%n; }
  if(dy){ const cur=CMK.el.querySelector(`button[data-r="${CMK.r}"][data-c="${CMK.c}"]`), x=cur?cur.getBoundingClientRect().left+cur.offsetWidth/2:0, r2=(CMK.r+dy+R.length)%R.length; let bc=0, bd=1e9;
    for(const b of CMK.el.querySelectorAll(`button[data-r="${r2}"]`)){ const q=b.getBoundingClientRect(), d=Math.abs(q.left+q.width/2-x); if(d<bd){ bd=d; bc=+b.dataset.c; } } CMK.r=r2; CMK.c=bc; }
  cmKbdHL(); cmSel(); }
function cmKbdType(s){ const inp=CMK.inp, max=+inp.maxLength>0?+inp.maxLength:300; if(inp.value.length+s.length>max){ cmBad(); return; } inp.value+=s; inp.dispatchEvent(new Event('input')); blip(760,.025,'sine',.05);
  if(CMK.caps&&!CMK.text&&inp.value.length===1){ CMK.caps=false; cmKbdDraw(); } }
function cmKbdPress(k){ if(!k) return; if(k.ch){ cmKbdType(CMK.caps?k.ch.toUpperCase():k.ch); return; }
  if(k.k==='caps'){ CMK.caps=!CMK.caps; cmKbdDraw(); cmSel(); } else if(k.k==='sym'){ CMK.sym=!CMK.sym; cmKbdDraw(); cmSel(); } else if(k.k==='sp') cmKbdType(' ');
  else if(k.k==='bs') cmKbdBack(); else if(CMK.on) CMK.on(k.k); }
function cmKbdBack(){ const inp=CMK.inp; if(!inp.value){ cmBad(); return; } inp.value=inp.value.slice(0,-1); inp.dispatchEvent(new Event('input')); blip(520,.04,'sine',.05); }
// d-pad / stick move · A types · B deletes (on an empty box: back) · X space · LB caps · RB symbols · Y or Menu: done · View: back
function cmKbdPad(edge,lx,ly,back){ if(edge(12)) cmKbdMove(0,-1); else if(edge(13)) cmKbdMove(0,1); else if(edge(14)) cmKbdMove(-1,0); else if(edge(15)) cmKbdMove(1,0);
  CMK.navT-=1/60; const ax=Math.abs(lx)>.55&&Math.abs(lx)>Math.abs(ly)?Math.sign(lx):0, ay=!ax&&Math.abs(ly)>.55?Math.sign(ly):0;
  if(ax||ay){ if(CMK.navT<=0){ cmKbdMove(ax,ay); CMK.navT=.16; } } else CMK.navT=0;
  if(edge(0)) cmKbdPress(CMK.rows[CMK.r][CMK.c]); else if(edge(1)){ if(CMK.inp.value) cmKbdBack(); else back(); } else if(edge(8)) back(); else if(edge(2)) cmKbdType(' ');
  else if(edge(4)){ CMK.caps=!CMK.caps; cmKbdDraw(); cmSel(); } else if(edge(5)&&CMK.text){ CMK.sym=!CMK.sym; cmKbdDraw(); cmSel(); } else if(edge(3)||edge(9)){ if(CMK.on) CMK.on('go'); } }
const cmKbdHint=(more,done,back)=>cmHint([['D-pad','','move'],['A','','type'],['B','','delete'],['X','','space'],['LB','','caps'],...(more||[]),['Y','',done||'done'],['View','',back||'back']]);
for(const id of ['cmNmK']) $(id).addEventListener('click',e=>{ const b=e.target.closest('button'); if(!b||!CMK.rows.length) return; CMK.r=+b.dataset.r; CMK.c=+b.dataset.c; cmKbdHL(); cmKbdPress(CMK.rows[CMK.r][CMK.c]); });

// ================= the username screen =================
// Shown the first time a player presses Play, New game, Load game or Play online without a username, then it carries on to what they pressed.
// Also opened from "Change" on the title screen and from Settings → Game.
function cmNameOpen(from,then,gate){ cmOpen('name',from,{after:null,then,gate}); }
function cmNameShow(){ const me=CM.me, o=CM.opt, inp=$('cmNmIn'); CM.nmBusy=false;
  $('cmNmT').textContent=me&&!me.clash?'Your username':'Pick a username';
  $('cmNmH').textContent=me&&me.clash?`Someone else already has ${me.n}. Pick another one to keep playing.`:me?`You're ${me.n}. Change it here, or keep it.`
    :CM.sugg?`You're on the leaderboards as ${CM.sugg} for now. Keep that name, or pick your own. 3 to 16 letters, numbers, spaces or _.`
    :'Pick a name before you play. Other players see it online, on the leaderboards and on the ideas board. 3 to 16 letters, numbers, spaces or _.';
  inp.value=me&&!me.clash?me.n:!me&&CM.sugg?CM.sugg:''; $('cmNmBack').textContent=o.gate?'Not now':'Back'; cmNameMsg(''); cmNameLay(true); }
function cmNameLay(reset){ const pad=inputMode==='pad', inp=$('cmNmIn'); $('cmNmK').hidden=!pad; $('cmNmB').hidden=pad;
  if(pad){ cmKbd($('cmNmK'),inp,{text:false,reset,ex:[{k:'sur',t:'Surprise me',w:2},{k:'go',t:"Let's go",w:2,go:true}],on:k=>{ if(k==='sur') cmNameSurprise(); else if(k==='go') cmNameGo(); }});
    if(document.activeElement===inp) inp.blur(); $('cmNmKh').innerHTML=cmKbdHint([['RB','','surprise me']],"let's go",CM.opt.gate?'not now':'back'); }
  else { $('cmNmKh').innerHTML=cmHint([[0,'Enter',"let's go"],[0,'Tab','surprise me'],[0,'Esc',CM.opt.gate?'not now':'back']]); setTimeout(()=>{ if(state==='cm'&&CM.view==='name'&&inputMode!=='pad') inp.focus(); },30); } }
function cmNameMsg(t,bad){ const m=$('cmNmMsg'); m.textContent=t||''; m.classList.toggle('svbad',!!bad); }
function cmNameSurprise(){ const v=cmSurprise(); $('cmNmIn').value=v; cmNameMsg('How about '+v+'?'); cmOk(); if(inputMode==='pad') CMK.caps=false; }
async function cmNameGo(){ if(CM.nmBusy) return; const v=cmTidy($('cmNmIn').value), err=cmNameErr(v); if(err){ cmNameMsg(err,true); cmBad(); return; }
  const me=CM.me; if(me&&!me.clash&&me.n===v){ cmNameDone(); return; }
  CM.nmBusy=true; cmNameMsg('Checking that name…'); let r='later';
  try{ r=await Promise.race([cmClaim(v),new Promise(res=>setTimeout(()=>res('later'),6000))]); } finally{ CM.nmBusy=false; }
  if(state!=='cm'||CM.view!=='name') return;
  if(r==='taken'){ cmNameMsg(v+' is taken. Try another, or Surprise me.',true); cmBad(); return; }
  cmSetName(v,r==='ok'); cmFlush(); chime(); cmNameDone(); }
function cmNameDone(){ const then=CM.opt.then; cmClose(); if(then) setTimeout(then,0); }
function cmNameKey(e,was){ const inp=$('cmNmIn'), c=e.code;
  if(was==='pad'){ cmNameLay(false); if(document.activeElement!==inp) inp.focus(); }
  if(c==='Escape'){ e.preventDefault(); cmClose(); } else if(c==='Enter'||c==='NumpadEnter'){ e.preventDefault(); if(!e.repeat) cmNameGo(); }
  else if(c==='Tab'){ e.preventDefault(); cmNameSurprise(); } else if(document.activeElement!==inp&&e.key&&e.key.length===1) inp.focus(); }
function cmNamePad(edge,lx,ly){ if($('cmNmK').hidden||CMK.el!==$('cmNmK')){ if(inputMode==='pad') cmNameLay(true); return; } cmKbdPad(edge,lx,ly,()=>cmClose()); if(edge(5)) cmNameSurprise(); }
$('cmNmIn').addEventListener('input',()=>{ const inp=$('cmNmIn'), v=inp.value.replace(/[^A-Za-z0-9_ ]/g,''); if(v!==inp.value) inp.value=v; const t=cmTidy(v); cmNameMsg(t.length>=3?cmNameErr(t):'',true); });
$('cmNmGo').addEventListener('click',cmNameGo); $('cmNmSur').addEventListener('click',cmNameSurprise); $('cmNmBack').addEventListener('click',()=>cmClose());

// ================= the list screens: ideas board, leaderboards, dashboard =================
function cmShow(){ CM.tab=CM.view==='dash'?CM.dtab:CM.view==='lb'?(CM.lbTab||0):(CM.itab||0); CM.sel=0; $('cmL').scrollTop=0; cmMsg('');
  CM.im=inputMode; if(CM.view==='ideas'){ cmIdeasLoad(); } else if(CM.view==='lb'){ cmLbLoad(); } else if(CM.view==='dash'){ cmDashLoad(false); cmDashTabLoad(); } cmRender(); }
function cmMsg(t,bad){ const d=$('cmD'); d.textContent=t||''; d.classList.toggle('svbad',!!bad); }
// (with groups, each section's label and tabs stay together, so a narrow window only wraps between sections)
function cmTabs(names,groups){ let h='', g0=null; names.forEach((n,i)=>{ const g=groups&&groups[i]||''; if(groups&&g!==g0){ h+=(g0===null?'':'</span>')+'<span class="cmgrp">'+(g?`<span class="cmtg">${cmEsc(g)}</span>`:''); g0=g; }
    h+=`<button data-t="${i}" tabindex="-1" class="${i===CM.tab?'on':''}">${cmEsc(n)}</button>`; }); if(groups&&g0!==null) h+='</span>'; $('cmB').innerHTML=h; $('cmB').classList.toggle('cmmany',!!groups); }
function cmRender(){ if(state!=='cm'||CM.view==='name') return; if(CM.view==='ideas') cmIdeasRender(); else if(CM.view==='lb') cmLbRender(); else if(CM.view==='dash') cmDashRender(); }
function cmRows(){ return [...$('cmL').querySelectorAll('[data-i]')]; }
function cmHL(scroll){ const R=cmRows(); CM.sel=R.length?clamp(CM.sel,0,R.length-1):0; R.forEach((r,i)=>r.classList.toggle('sel',i===CM.sel)); const b=R[CM.sel]; if(scroll&&b&&b.scrollIntoView) b.scrollIntoView({block:'nearest'}); }
function cmNav(d){ const n=cmRows().length; if(!n){ $('cmL').scrollTop+=d*60; return; } CM.sel=(CM.sel+d+n)%n; CM.arm=''; cmHL(true); cmSel(); }
function cmTab(t){ const n=$('cmB').querySelectorAll('button').length; if(!n) return; t=(t+n)%n; if(t===CM.tab) return; CM.tab=t; CM.sel=0; CM.arm=''; CM.dp=null; CM.dpFrom=null; $('cmL').scrollTop=0; cmMsg('');
  if(CM.view==='dash') CM.dtab=t; else if(CM.view==='lb') CM.lbTab=t; else CM.itab=t; cmSel(); if(CM.view==='lb') cmLbLoad(); if(CM.view==='dash') cmDashTabLoad(); cmRender(); }
function cmBack(){ if(CM.comp){ CM.comp=null; cmRender(); return; } if(CM.view==='dash'&&CM.dp){ CM.dp=null; CM.arm=''; if(CM.dpFrom!=null){ CM.dtab=CM.tab=CM.dpFrom; CM.dpFrom=null; } cmRender(); $('cmL').scrollTop=CM.dsb||0; cmHL(true); return; } cmClose(); }
function cmListKey(e,was){ const c=e.code; if(CM.comp){ cmCompKey(e,was); return; }
  if(c==='Escape'||c==='Backspace'){ e.preventDefault(); cmBack(); return; }
  if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space','Tab','PageUp','PageDown'].includes(c)) e.preventDefault();
  if(was==='pad') cmRender();
  if(c==='ArrowUp'||c==='KeyW') cmNav(-1); else if(c==='ArrowDown'||c==='KeyS') cmNav(1);
  else if(c==='PageDown') $('cmL').scrollTop+=$('cmL').clientHeight*.8; else if(c==='PageUp') $('cmL').scrollTop-=$('cmL').clientHeight*.8;
  else if(e.repeat) return; else if(c==='Tab') cmTab(CM.tab+(e.shiftKey?-1:1)); else if(c==='KeyQ') cmTab(CM.tab-1); else if(c==='KeyE') cmTab(CM.tab+1);
  else if(c==='Enter'||c==='NumpadEnter') cmAct('a'); else if(c==='Delete'||c==='KeyX') cmAct('x'); else if(c==='Space') cmAct('sp'); else if(c==='KeyR') cmAct('y');
  else if(c==='ArrowLeft'||c==='KeyA') cmAct('l'); else if(c==='ArrowRight'||c==='KeyD') cmAct('r'); else if(c==='KeyN') cmAct('n'); }
function cmListPad(edge,lx,ly,ry){ if(CM.comp){ cmCompPad(edge,lx,ly); return; }
  if(edge(12)) cmNav(-1); else if(edge(13)) cmNav(1); if(edge(4)) cmTab(CM.tab-1); if(edge(5)) cmTab(CM.tab+1);
  if(edge(14)) cmAct('l'); if(edge(15)) cmAct('r'); if(edge(0)) cmAct('a'); else if(edge(2)) cmAct('x2'); else if(edge(3)) cmAct('y'); else if(edge(8)) cmAct('n'); else if(edge(1)||edge(9)) cmBack();
  CM.navT-=1/60; if(Math.abs(ly)>.55){ if(CM.navT<=0){ cmNav(ly>0?1:-1); CM.navT=.2; } } else CM.navT=0;
  if(Math.abs(ry)>.15) $('cmL').scrollTop+=ry*18; }
// a: A / Enter · x: Delete or X key · x2: X button · sp: Space · y: Y / R · l, r: left and right · n: View / N
function cmAct(k){ if(CM.view==='ideas') cmIdeasAct(k); else if(CM.view==='lb') cmLbAct(k); else if(CM.view==='dash') cmDashAct(k); }
$('cmB').addEventListener('click',e=>{ const b=e.target.closest('button'); if(b) cmTab(+b.dataset.t); });
$('cmL').addEventListener('mousemove',e=>{ const r=e.target.closest('[data-i]'); if(!r) return; const i=cmRows().indexOf(r); if(i>=0&&i!==CM.sel){ CM.sel=i; CM.arm=''; cmHL(false); } });
$('cmL').addEventListener('click',e=>{ const a=e.target.closest('[data-a]'), r=e.target.closest('[data-i]'), h=e.target.closest('[data-sort]');
  if(h){ cmDashSort(h.dataset.sort); return; } if(r){ const i=cmRows().indexOf(r); if(i>=0&&i!==CM.sel){ CM.sel=i; CM.arm=''; cmHL(false); } }
  if(a){ cmAct(a.dataset.a); return; } if(r&&!CM.comp) cmAct('click'); });
// the status corner: is the online side there?
function cmStatus(n){ const s=$('cmSt'); s.innerHTML=CM.net==='ok'?(n||''):CM.net==='wait'?'Connecting…':CM.net==='soon'?'<b>Opens soon</b>':CM.net==='here'?'Website only':'<b>Offline</b>'; }

// ================= the ideas & bugs board =================
// A checklist anyone can add to: a bug or an idea, up to 300 characters, one post every 30 seconds from each computer. Nobody but the
// owner can tick things off or delete them, and only the owner sees who wrote what (the authors are in a table only they can read).
const CMIT=['Everything','Bugs','Ideas','Done'];
const cmOwner=()=>CM.own&&!!cmUser();
async function cmIdeasLoad(force){ if(!force&&CM.ideas&&Date.now()-CM.ideasT<30000) return; CM.ideasT=Date.now();
  try{ CM.ideas=await cmList('ideas',[CMQ.desc('t')],900); CM.ideasErr=''; }catch(e){ CM.ideasErr=e.cm||'net'; }
  if(cmOwner()&&CM.net==='ok'){ try{ const L=await cmList('ideaby',[],3000); CM.by=new Map(L.map(r=>[r.ideaId||r.$id,r])); }catch(e){ CM.by=null; } }
  if(state==='cm'&&(CM.view==='ideas'||CM.view==='dash')&&!CM.comp) cmRender(); }
// the board's entries: what's online, plus anything written here that hasn't gone out yet
function cmIdeaList(){ const out=[], seen=new Set();
  for(const r of CM.ideas||[]){ seen.add(r.$id); const by=CM.by&&CM.by.get(r.$id); out.push({id:r.$id,kind:r.kind==='bug'?'bug':'idea',text:String(r.text||''),t:+r.t||Date.parse(r.$createdAt)||0,
    done:!!r.done&&r.$updatedAt!==r.$createdAt,doneT:+r.doneT||0,by:by?by.name||'(no name)':'',byPid:by?by.pid:''}); } // (only a change made after posting can tick it off)
  for(const it of cmQRead()) if(it.tb==='ideas'&&!seen.has(it.id)) out.push({id:it.id,kind:it.d.kind,text:it.d.text,t:it.d.t,done:false,doneT:0,wait:true,by:cmOwner()?cmName():''});
  return out; }
function cmIdeasShown(){ const L=cmIdeaList(), f=CM.view==='dash'?0:CM.tab, k=f===1?'bug':f===2?'idea':'';
  return L.filter(x=>f===3?x.done:k?x.kind===k:true).sort((a,b)=>(a.done-b.done)||(a.done?(b.doneT||b.t)-(a.doneT||a.t):b.t-a.t)); }
const CMCHK='<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8.5l3.2 3L13 4.6" fill="none" stroke="#15161a" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
function cmIdeaRows(L,own,add){ let h=add?`<div class="cmr cmadd" data-i="0" data-a="new"><b>+</b><div class="cmtx"><span>Write one</span><small>A bug you found, or an idea for the game</small></div></div>`:'';
  L.forEach((x,i)=>{ const arm=CM.arm==='del:'+x.id;
    h+=`<div class="cmr${x.done?' done':''}${x.wait?' wait':''}" data-i="${i+(add?1:0)}"><i class="cmbox${x.done?' on':''}">${x.done?CMCHK:''}</i><em class="cmtag ${x.kind}">${x.kind==='bug'?'Bug':'Idea'}</em>
      <div class="cmtx"><span>${cmEsc(x.text)}</span><small>${x.wait?'Waiting to send · ':''}${cmWhen(x.t)}${x.done?' · done '+cmWhen(x.doneT):''}${own&&x.by?' · by <b>'+cmEsc(x.by)+'</b>':''}</small></div>
      ${own&&!x.wait?`<span class="cmacts"><button tabindex="-1" data-a="a">${x.done?'Untick':'Tick'}</button><button tabindex="-1" data-a="x" class="${arm?'arm':''}">${arm?'Sure?':'Delete'}</button></span>`:''}</div>`; });
  if(!L.length) h+=`<p class="cmnone">${CM.ideasErr&&!CM.ideas?'':'Nothing here yet.'}</p>`; return h; }
function cmIdeasRender(){ if(CM.comp){ cmCompRender(); return; } const own=cmOwner(), L=cmIdeasShown(); CM.iL=L;
  $('cmT').textContent='Ideas & bugs'; cmTabs(CMIT); const n=(CM.ideas||[]).length, open=(CM.ideas||[]).filter(r=>!(r.done&&r.$updatedAt!==r.$createdAt)).length; cmStatus(n?`<b>${open}</b> open · <b>${n-open}</b> done`:'');
  $('cmSub').textContent=(CM.net==='ok'||CM.net==='wait'?'Found a bug, or got an idea? Put it on the board. Everyone can read it; ticked ones are done.'
    :cmNetLine()+' Anything you write is kept on this computer and sent when it can be.')+(own?' You\'re the owner: you can tick off and delete, and you see who wrote each one.':'');
  $('cmL').innerHTML=cmIdeaRows(L,own,true); cmHL(false);
  $('cmK').innerHTML=cmHint([['D-pad','↑/↓','pick'],['A','Enter',own?'write · tick':'write one'],['View','N','new'],own?['X','Delete','delete']:[0,0],['LB','Tab','filter'],['Y','R','refresh'],['B','Esc','back']].filter(x=>x[2])); }
function cmIdeasAct(k){ const i=CM.sel; if(k==='sp') k='a'; if(i===0&&(k==='a'||k==='click')||k==='n'||k==='new'){ cmCompOpen(); return; } if(k==='y'){ cmForce(); cmIdeasLoad(true); cmMsg('Refreshing…'); setTimeout(()=>cmMsg(''),900); return; }
  const x=CM.iL&&CM.iL[i-1]; if(!x||k==='l'||k==='r'||k==='click') return;
  if(!cmOwner()){ if(k==='a'||k==='x'||k==='x2') cmMsg(x.wait?'Waiting to go on the board.':CM.own?'Sign in with the owner\'s account to tick off and delete.':'Only the game\'s maker can tick things off or delete them.'); return; }
  if(k==='a') cmIdeaTick(x); else if(k==='x'||k==='x2') cmIdeaDel(x); }
async function cmIdeaTick(x){ if(x.wait) return; const done=!x.done; cmMsg(done?'Ticking it off…':'Unticking…');
  try{ await cmRun(D=>D.updateRow({databaseId:CMDB,tableId:'ideas',rowId:x.id,data:{done,doneT:done?Date.now():0}})); const r=(CM.ideas||[]).find(q=>q.$id===x.id); if(r){ r.done=done; r.doneT=done?Date.now():0; r.$updatedAt=new Date().toISOString(); }
    cmMsg(done?'Ticked off.':'Back on the list.'); cmOk(); }
  catch(e){ cmMsg(e.cm==='deny'?"Only the owner's account can do that. Sign in with it first.":cmNetLine()||"Couldn't change it. Try again.",true); cmBad(); }
  cmRender(); const j=(CM.iL||[]).findIndex(q=>q.id===x.id); if(j>=0){ CM.sel=j+(CM.view==='ideas'?1:0); cmHL(true); } } // (it moves down the list when ticked: keep it picked)
async function cmIdeaDel(x){ if(x.wait) return; if(CM.arm!=='del:'+x.id){ CM.arm='del:'+x.id; cmMsg('Delete this one for good? Press delete again.'); cmRender(); return; } CM.arm='';
  try{ await cmRun(D=>D.deleteRow({databaseId:CMDB,tableId:'ideas',rowId:x.id})); CM.ideas=(CM.ideas||[]).filter(r=>r.$id!==x.id); cmRun(D=>D.deleteRow({databaseId:CMDB,tableId:'ideaby',rowId:x.id})).catch(()=>{}); cmMsg('Deleted.'); cmOk(); }
  catch(e){ cmMsg(e.cm==='deny'?"Only the owner's account can do that. Sign in with it first.":cmNetLine()||"Couldn't delete it. Try again.",true); cmBad(); }
  cmRender(); }
// writing one
function cmLastPost(){ try{ return +localStorage.getItem('heatsix-cmpost')||0; }catch(e){ return 0; } }
function cmCompOpen(){ if(cmNeedName()){ const f=CM.from, o=CM.opt; cmClose(); cmNameOpen(f,()=>{ if(state===f) cmOpen('ideas',f,o); setTimeout(()=>{ if(state==='cm'&&CM.view==='ideas') cmCompOpen(); },0); }); return; }
  const wait=30000-(Date.now()-cmLastPost()); if(wait>0){ cmMsg('One post every 30 seconds. Try again in '+Math.ceil(wait/1000)+' s.',true); cmBad(); return; }
  CM.comp={kind:CM.tab===2?'idea':'bug'}; cmMsg(''); cmRender(); cmSel(); }
function cmCompRender(){ const c=CM.comp, pad=inputMode==='pad';
  $('cmSub').textContent='Writing as '+cmName()+'. Everyone can read the board, but your name is only shown to the game\'s maker.';
  if(!$('cmTa')){ $('cmL').innerHTML=`<div class="cmcomp"><div class="cmkind"><button tabindex="-1" data-k="bug">Bug</button><button tabindex="-1" data-k="idea">Idea</button></div>
      <textarea class="acin cmta" id="cmTa" maxlength="300" rows="4" spellcheck="true"></textarea><div class="cmcnt" id="cmCnt"></div><div class="cmosk" id="cmTk" hidden></div>
      <div class="cmbtns" id="cmTb"><button class="play" data-a="send">Send</button><button class="play alt" data-a="cancel">Cancel</button></div></div>`;
    $('cmTa').addEventListener('input',cmCompCount); $('cmL').querySelector('.cmkind').addEventListener('click',e=>{ const b=e.target.closest('button'); if(b){ CM.comp.kind=b.dataset.k; cmCompRender(); } });
    $('cmTb').addEventListener('click',e=>{ const b=e.target.closest('button'); if(b) b.dataset.a==='send'?cmCompSend():cmBack(); });
    $('cmTk').addEventListener('click',e=>{ const b=e.target.closest('button'); if(!b) return; CMK.r=+b.dataset.r; CMK.c=+b.dataset.c; cmKbdHL(); cmKbdPress(CMK.rows[CMK.r][CMK.c]); }); }
  for(const b of $('cmL').querySelectorAll('.cmkind button')) b.classList.toggle('on',b.dataset.k===c.kind);
  const ta=$('cmTa'); ta.placeholder=c.kind==='bug'?'What went wrong, and where? (Like: "My car fell through the highway exit by the airport.")':'What would make the game better?';
  $('cmTk').hidden=!pad; $('cmTb').hidden=pad; cmCompCount();
  if(pad){ cmKbd($('cmTk'),ta,{text:true,reset:!CMK.el||CMK.inp!==ta,ex:[{k:'kind',t:c.kind==='bug'?'Bug':'Idea',w:1},{k:'go',t:'Send',w:2,go:true}],on:k=>{ if(k==='kind'){ c.kind=c.kind==='bug'?'idea':'bug'; cmCompRender(); } else if(k==='go') cmCompSend(); }}); if(document.activeElement===ta) ta.blur();
    $('cmK').innerHTML=cmKbdHint([['RB','','symbols']],'send','cancel'); }
  else { $('cmK').innerHTML=cmHint([[0,'Enter','send'],[0,'Tab','bug or idea'],[0,'Esc','cancel']]); setTimeout(()=>{ if(CM.comp&&inputMode!=='pad'&&document.activeElement!==ta) ta.focus(); },30); } }
function cmCompCount(){ const ta=$('cmTa'); if(!ta) return; const v=ta.value.replace(/[\r\n]+/g,' '); if(v!==ta.value) ta.value=v; $('cmCnt').textContent=v.length+' / 300'; }
function cmCompKey(e,was){ const c=e.code, ta=$('cmTa'); if(was==='pad'){ cmCompRender(); if(ta) ta.focus(); }
  if(c==='Escape'){ e.preventDefault(); cmBack(); } else if(c==='Enter'||c==='NumpadEnter'){ e.preventDefault(); if(!e.repeat) cmCompSend(); }
  else if(c==='Tab'){ e.preventDefault(); CM.comp.kind=CM.comp.kind==='bug'?'idea':'bug'; cmCompRender(); } else if(ta&&document.activeElement!==ta&&e.key&&e.key.length===1) ta.focus(); }
function cmCompPad(edge,lx,ly){ if(!$('cmTa')||$('cmTk').hidden||CMK.el!==$('cmTk')){ if(inputMode==='pad') cmCompRender(); return; } cmKbdPad(edge,lx,ly,()=>cmBack()); }
function cmCompSend(){ const ta=$('cmTa'); if(!ta||!CM.comp) return; const text=cmClean(cmTidy(ta.value));
  if(text.length<5){ cmMsg('Write a little more first (at least 5 letters).',true); cmBad(); return; }
  const last=cmLastPost(); if(Date.now()-last<30000){ cmMsg('One post every 30 seconds. Try again in '+Math.ceil((30000-(Date.now()-last))/1000)+' s.',true); cmBad(); return; }
  const id=cmId('i'), t=Date.now(), kind=CM.comp.kind; try{ localStorage.setItem('heatsix-cmpost',String(t)); }catch(e){}
  cmQAdd('ideas',id,{kind,text,t,done:false,doneT:0}); cmQAdd('ideaby',id,{ideaId:id,name:cmName(),pid:CM.pid,t});
  CM.comp=null; if(CM.tab===3||CM.tab===1&&kind!=='bug'||CM.tab===2&&kind!=='idea'){ CM.tab=0; CM.itab=0; } CM.sel=1; chime(); cmRender(); cmHL(true);
  cmMsg(CM.net==='ok'||CM.net==='wait'?'Sending… Thanks!':'Saved on this computer. It goes on the board as soon as it can.'); cmFlush().then(()=>{ if(state==='cm'&&CM.view==='ideas'&&/^Sending/.test($('cmD').textContent)) cmMsg(cmQRead().some(x=>x.tb==='ideas')?'Saved on this computer. It goes on the board as soon as it can.':'On the board. Thanks!'); }); }

// ================= leaderboards =================
// Two sections, Online and Story (rank, money, play time, kills, deaths), plus total play time; arcade boards join through window.HSCOM. Everyone with a username is on every board,
// even before they've played: a first score (0 if that's what it is) goes out as soon as they pick a name.
// Scores are only ever added, never changed: a player sends a new one when they beat their own best, and the list keeps each player's best.
// The name shown is the newest one that player sent. Accounts that signed in before the leaderboards came out were put on them once, by hand,
// from their saves (rank, money, story, player kills; never play time), as Player 1 to Player 13, with a player id kept in the account as
// 'hsb': signing in takes that id on (cmAcctLink), and the name screen offers that name.
const CMLB0=[
  {id:'onl-rank',g:'Online',nm:'Rank',sub:'Online players by rank.',col:['Rank','RP']},
  {id:'onl-cash',g:'Online',nm:'Money',sub:'Online players by money: the most each one has had at once.',col:['Money','Rank']},
  {id:'onl-time',g:'Online',nm:'Play time',sub:'Online players by time played. Time away from the keyboard doesn\'t count.',col:['Played','Rank']},
  {id:'onl-kill',g:'Online',nm:'Player kills',sub:'Online: how many times each player has taken out another player.',col:['Kills','Deaths']},
  {id:'onl-death',g:'Online',nm:'Player deaths',sub:'Online: how many times another player has taken each one out.',col:['Deaths','Kills']},
  {id:'onl-npc',g:'Online',nm:'NPCs',sub:'Online: people, cops and gang members each player has taken out, and their deaths that weren\'t another player (cops, crashes, falls, explosions, the lake).',col:['Kills','Deaths']},
  {id:'sty-prog',g:'Story',nm:'% done',sub:'Story mode: how much of the story each player has done.',col:['Done','Missions']},
  {id:'sty-cash',g:'Story',nm:'Money',sub:'Story mode: the most money each player has had at once.',col:['Money','Story done']},
  {id:'sty-time',g:'Story',nm:'Play time',sub:'Story mode: time played. Time away from the keyboard doesn\'t count.',col:['Played','Story done']},
  {id:'sty-kill',g:'Story',nm:'Kills',sub:'Story mode: people, cops and gang members taken out.',col:['Kills','Deaths']},
  {id:'sty-death',g:'Story',nm:'Deaths',sub:'Story mode: how many times each player went down. Getting arrested doesn\'t count.',col:['Deaths','Kills']},
  {id:'all-time',g:'Total',nm:'Play time',sub:'Total time played, story and online together.',col:['Played','Online rank']}];
function cmLbList(){ const L=CMLB0.slice(); for(const b of CM.boards) if(!L.some(x=>x.id===b.id)) L.push(Object.assign({g:'Arcade'},b)); return L; }
const CMLBK='heatsix-cmlb';
function cmLbLocal(){ try{ const o=JSON.parse(localStorage.getItem(CMLBK)||'null'); if(o&&o.top&&o.sent) return o; }catch(e){} return {top:{},sent:{}}; }
function cmLbSave(o){ try{ localStorage.setItem(CMLBK,JSON.stringify(o)); }catch(e){} }
function cmSubmit(board,score,meta){ board=String(board||''); score=Math.round(+score); if(!/^[a-z0-9-]{1,24}$/.test(board)||!isFinite(score)||score<0) return Promise.resolve({ok:false});
  const o=cmLbLocal(), T=o.top[board]||(o.top[board]=[]), nm=cmName()||'Player', m=typeof meta==='object'&&meta?JSON.stringify(meta):String(meta==null?'':meta);
  T.push({name:nm,score,t:Date.now(),pid:CM.pid,meta:m.slice(0,64)}); T.sort((a,b)=>b.score-a.score||a.t-b.t); T.length=Math.min(T.length,20);
  const k=board+'|'+CM.pid, best=o.sent[k]==null?-1:+o.sent[k];
  if(score>best){ o.sent[k]=score; cmQAdd('scores',cmId('s'),{board,name:nm,pid:CM.pid,score,t:Date.now(),meta:m.slice(0,64)}); if(CM.lb[board]) CM.lb[board].t=0; }
  cmLbSave(o); cmFlush(); return Promise.resolve({ok:true,online:CM.net==='ok',best:Math.max(best,score)}); }
// the best score of each player, highest first (yours is marked). Falls back to this computer's scores when the tables can't be reached
async function cmTop(board,n){ n=clamp(n|0||10,1,100); const best=new Map(), nw=new Map(); let after=null;
  for(let pg=0;pg<8&&best.size<n;pg++){ const Q=[CMQ.eq('board',board),CMQ.desc('score'),CMQ.lim(250)]; if(after) Q.push(CMQ.after(after));
    const r=await cmRun(D=>D.listRows({databaseId:CMDB,tableId:'scores',queries:Q})), L=(r&&r.rows)||[];
    for(const x of L){ const k=x.pid||x.$id, w=nw.get(k); if(!best.has(k)) best.set(k,x); if(!w||(+x.t||0)>(+w.t||0)) nw.set(k,x); } if(L.length<250) break; after=L[L.length-1].$id; }
  const mp=new Set([CM.pid,...cmPids()]);
  let out=[...best.values()].map(x=>({name:String((nw.get(x.pid||x.$id)||x).name||'Player'),score:+x.score||0,t:+x.t||0,meta:x.meta||'',pid:x.pid||'',id:x.$id,me:mp.has(x.pid)}));
  const mine=(cmLbLocal().top[board]||[]).filter(x=>x.pid===CM.pid)[0], had=out.find(x=>x.me); // your own best, even if it hasn't gone out yet
  if(mine&&(!had||mine.score>had.score)){ out=out.filter(x=>!x.me); out.push({name:mine.name,score:mine.score,t:mine.t,meta:mine.meta||'',pid:CM.pid,me:true,wait:true}); }
  // a name belongs to one player, so two player ids under the same name are one player (after a sign-in changed their id): keep their best
  const seen=new Set(); out=out.sort((a,b)=>b.score-a.score||a.t-b.t).filter(x=>{ const k=cmKey(x.name); if(k==='player') return true; if(seen.has(k)) return false; seen.add(k); return true; });
  return out.slice(0,n); }
function cmTopLocal(board,n){ return (cmLbLocal().top[board]||[]).slice(0,n).map(x=>({name:x.name,score:x.score,t:x.t,meta:x.meta||'',pid:x.pid,me:x.pid===CM.pid,local:true})); }
async function cmTopSafe(board,n){ try{ return await cmTop(board,n); }catch(e){ return cmTopLocal(board,n|0||10); } }
// this player's numbers: the game being played, or else the saves and the online character on this computer
function cmMine(){ const on=!!(ONL.on&&ONL.op), O=on?ONL.op:opRead(OPKEY), live=!ONL.on&&netInGame(); let sp=null, sc=0, st=0;
  for(const S of SV.list) if(S){ const q=svPct(S); if(!sp||q.n>sp.n) sp=q; st=Math.max(st,+S.play||0); }
  const k=svNewest(); if(k!=null) sc=+SV.list[k].cash||0;
  if(live){ const q=svPct(svSnap()); if(!sp||q.n>sp.n) sp=q; sc=+P.cash||0; st=Math.max(st,+SV.play||0); }
  if(!sp) sp=svPct(null);
  const rp=O?Math.max(0,Math.round(+O.rp||0)):0, ot=O?Math.round(O.pa!=null?+O.pa:+O.play||0):0;
  const kd=typeof kdTotals==='function'?kdTotals():{pk:0,pd:0,nk:0,nd:0,sk:0,sd:0};
  return {rp,rank:O?rankOf(rp):0,ocash:O?Math.max(0,Math.round(on?+P.cash||0:+O.cash||0)):0,ot,sp,sc:Math.max(0,Math.round(sc)),st:Math.round(st),tot:Math.round(st)+ot,pk:kd.pk,pd:kd.pd,nk:kd.nk,nd:kd.nd,sk:kd.sk,sd:kd.sd}; }
function cmBoardVals(m){ const rk=m.rank?String(m.rank):'', pc=m.sp.p+'%';
  return {'onl-rank':[m.rp,rk],'onl-cash':[m.ocash,rk],'onl-time':[m.ot,rk],'sty-prog':[m.sp.n,m.sp.n+'/'+m.sp.of],'sty-cash':[m.sc,pc],'sty-time':[m.st,pc],'all-time':[m.tot,rk],
    'onl-kill':[m.pk,String(m.pd)],'onl-death':[m.pd,String(m.pk)],'onl-npc':[m.nk,String(m.nd)],'sty-kill':[m.sk,String(m.sd)],'sty-death':[m.sd,String(m.sk)]}; }
// send whatever beat this player's last score on each board: every 2 minutes at most, and on the way out. Play time only goes out after
// 15 more minutes of it (or a minute, on the way out), so the boards don't fill up with tiny steps. Nothing goes out before there's a username.
CM.lbT=0;
function cmAllScores(now){ if(cmNeedName()) return; if(!now&&Date.now()-CM.lbT<120000) return; CM.lbT=Date.now(); let V; try{ V=cmBoardVals(cmMine()); }catch(e){ return; }
  const o=cmLbLocal();
  for(const b of CMLB0){ const v=V[b.id]; if(!v) continue; const s=Math.max(0,Math.round(+v[0]||0)), had=o.sent[b.id+'|'+CM.pid], step=b.id.endsWith('-time')?(now?60:900):1;
    if(had==null||s>=(+had)+step) cmSubmit(b.id,s,v[1]); } }
// what each board's two columns say
function cmLbFmt(B,x){ const id=B.id, of=4+stMain().length, rk=x.meta?String(x.meta):'–';
  if(id==='onl-rank') return [String(rankOf(x.score)),cmN(x.score)];
  if(id==='onl-cash') return [money(x.score),rk];
  if(id==='onl-time'||id==='all-time') return [cmDur(x.score),rk];
  if(id==='sty-prog'){ const n=clamp(x.score|0,0,of); return [Math.floor(100*n/of)+'%',n+' of '+of]; }
  if(id==='sty-cash') return [money(x.score),x.meta||'0%'];
  if(id==='sty-time') return [cmDur(x.score),x.meta||'0%'];
  if(id==='onl-kill'||id==='onl-death'||id==='onl-npc'||id==='sty-kill'||id==='sty-death') return [cmN(x.score),x.meta===''||x.meta==null?'–':cmN(+x.meta)];
  return [cmN(x.score),cmWhen(x.t)]; }
async function cmLbLoad(force){ const B=cmLbList()[CM.tab]; if(!B) return; const c=CM.lb[B.id]; if(!force&&c&&Date.now()-c.t<60000) return;
  CM.lb[B.id]={t:Date.now(),rows:c?c.rows:null,busy:true,local:false};
  let rows, local=false; try{ rows=await cmTop(B.id,50); }catch(e){ rows=cmTopLocal(B.id,50); local=true; }
  CM.lb[B.id]={t:Date.now(),rows,busy:false,local}; if(state==='cm'&&CM.view==='lb') cmRender(); }
function cmLbRender(){ const BL=cmLbList(), B=BL[CM.tab]||BL[0], c=CM.lb[B.id]||{}, rows=c.rows||[]; $('cmT').textContent='Leaderboards'; cmTabs(BL.map(b=>b.nm),BL.map(b=>b.g)); cmStatus(c.local?'':'');
  $('cmSub').textContent=(c.local||CM.net!=='ok'&&CM.net!=='wait'?(CM.net==='soon'?'The online leaderboard opens soon. These are the scores from this computer.':cmNetLine()+' These are the scores from this computer.'):B.sub||'')+(cmName()?' You\'re '+cmName()+'.':'');
  const col=B.col||['Score','When'];
  let h=`<table class="cmtab cmlbt"><tr><th class="n">#</th><th>Player</th><th class="n">${col[0]}</th><th class="n">${col[1]}</th></tr>`;
  rows.forEach((x,i)=>{ const v=cmLbFmt(B,x);
    h+=`<tr data-i="${i}" class="${x.me?'me':''}"><td class="n cmpos p${i+1}">${i+1}</td><td>${cmEsc(x.name)}${x.me?' <em>you</em>':''}${x.wait?' <em>sending</em>':''}</td><td class="n">${cmEsc(v[0])}</td><td class="n">${cmEsc(v[1])}</td></tr>`; });
  h+='</table>'; if(!rows.length) h+=`<p class="cmnone">${c.busy?'Loading…':'Nobody on this board yet.'}</p>`;
  if(rows.length>=50&&!rows.some(x=>x.me)&&!cmNeedName()&&CMLB0.some(b=>b.id===B.id)){ let v=null; try{ const V=cmBoardVals(cmMine())[B.id]; v=cmLbFmt(B,{score:V[0],meta:V[1]}); }catch(e){}
    if(v) h+=`<p class="cmnone">You: ${cmEsc(v[0])}. Not in the top 50 yet.</p>`; }
  $('cmL').innerHTML=h; cmHL(false); $('cmK').innerHTML=cmHint([['D-pad','↑/↓','scroll'],['LB','Tab','board'],['Y','R','refresh'],['B','Esc','back']]); }
function cmLbAct(k){ if(k==='y'){ cmForce(); cmLbLoad(true); cmMsg('Refreshing…'); setTimeout(()=>cmMsg(''),900); cmRender(); } else if(k==='l') cmTab(CM.tab-1); else if(k==='r') cmTab(CM.tab+1); }
function cmOpenBoard(id,title,o){ id=String(id||''); if(!/^[a-z0-9-]{1,24}$/.test(id)) return false; if(!CM.boards.some(b=>b.id===id)&&!CMLB0.some(b=>b.id===id)) CM.boards.push({id,nm:String(title||id).slice(0,24),sub:'The best score of each player.',col:['Score','When']});
  CM.lbTab=cmLbList().findIndex(b=>b.id===id); if(state==='cm'){ cmClose(); } cmOpen('lb',state,o||{}); return true; }

// ================= gifts from the owner =================
// The owner picks a player on the dashboard and gives them something. It's a row in the gifts table with that player's id; their game
// picks it up (every couple of minutes) and uses it the next time they're playing online, once, with a message that it's from the game's maker.
// Two kinds are for giving back what someone lost: 'rp' puts their RP back up to a number, and 'scash' is money in story mode (then autosaved).
const CMGO=[['cash',10000],['cash',100000],['cash',1000000],['rank',1],['rank',5],['guns',1],['heist',1],['biz',1]];
const CMGKIND=['cash','rank','guns','heist','biz','rp','scash'];
function cmGiftWhat(k,n,give){ n=Math.max(1,+n||0); const w=k==='cash'?money(n):k==='scash'?money(n)+' in story mode':k==='rp'?'RP back up to '+cmN(n)+' (rank '+rankOf(n)+')':k==='rank'?(n>1?n+' ranks':'a rank'):k==='guns'?'every gun, with plenty of ammo':k==='heist'?'every heist ready to run again':k==='biz'?'full businesses':'something';
  return give?'Give '+w:w; }
const CMGK='heatsix-gifts'; CM.gq=[]; CM.gT=0;
function cmGiftDone(){ try{ const a=JSON.parse(localStorage.getItem(CMGK)||'[]'); return Array.isArray(a)?a:[]; }catch(e){ return []; } }
async function cmGiftsCheck(){ if(!CM.reach||cmSkip()||cmNeedName()) return; const D=await cmD().catch(()=>null); if(!D) return; let r=null;
  try{ r=await D.listRows({databaseId:CMDB,tableId:'gifts',queries:[CMQ.eq('pid',CM.pid),CMQ.lim(100)]}); }catch(e){ return; }
  const O=ONL.op||opRead(OPKEY), done=new Set(cmGiftDone().concat(O&&Array.isArray(O.gifts)?O.gifts:[])), q=new Set(CM.gq.map(g=>g.$id));
  for(const g of (r&&r.rows)||[]) if(!done.has(g.$id)&&!q.has(g.$id)&&CMGKIND.includes(g.kind)) CM.gq.push(g); }
// online gifts wait for online play; story money waits for a calm moment in the story, so it can be autosaved straight away
const cmStoryCalm=()=>!ONL.on&&netInGame()&&STORY.bs&&M.phase===4&&!storyBusy()&&!CUT.on&&P.lock<=0;
function cmGiftTick(){ if(!CM.gq.length||state!=='play'||performance.now()-CM.gT<4000) return; const on=!!(ONL.on&&ONL.op);
  const i=CM.gq.findIndex(g=>g.kind==='scash'?cmStoryCalm():on); if(i<0) return; CM.gT=performance.now();
  const g=CM.gq.splice(i,1)[0], O=ONL.op, k=g.kind, n=k==='cash'||k==='scash'?clamp(Math.round(+g.n||0),1,1e9):k==='rp'?clamp(Math.round(+g.n||0),0,RPN(100)):clamp(+g.n||1,1,10);
  cmMTick(); CMM.force='Gift from the game\'s maker';
  if(k==='scash'){ P.cash+=n; cmMTick(); CMM.force=''; try{ localStorage.setItem(CMGK,JSON.stringify(cmGiftDone().concat(g.$id).slice(-300))); }catch(e){}
    try{ SV.list[0]=svSnap(); svWrite(); }catch(e){} toast('A gift from the game\'s maker: '+money(n)+'. Autosaved.','gold'); cmEv('gift',{note:String(g.$id).slice(0,64)}); cmFlush(); return; }
  if(k==='cash') P.cash+=n;
  else if(k==='rp'){ O.rp=Math.max(O.rp,n); onlRankHud(); }
  else if(k==='rank'){ O.rp=Math.max(O.rp,RPN(Math.min(100,rankOf(O.rp)+n))); onlRankHud(); }
  else if(k==='guns'){ for(const w of WORDER){ if(w==='fists') continue; P.owned[w]=true; if(!melee(w)) P.ammo[w]=Math.max(P.ammo[w]||0,WEAPONS[w].give*4); } }
  else if(k==='heist'){ for(const H of HEISTS) hSt(H).cd=0; }
  else if(k==='biz'){ for(const B of BIZ){ const st=O.biz[B.id]; if(!st) continue; if(B.club) st.pop=100; else st.sup=100; } }
  cmMTick(); CMM.force='';
  O.gifts=(Array.isArray(O.gifts)?O.gifts:[]).concat(g.$id).slice(-300); try{ localStorage.setItem(CMGK,JSON.stringify(cmGiftDone().concat(g.$id).slice(-300))); }catch(e){}
  opSave(true); toast('A gift from the game\'s maker: '+cmGiftWhat(k,n),'gold'); cmEv('gift',{note:String(g.$id).slice(0,64)}); cmFlush(); }
// the dashboard's side: send one (press twice), and what's been sent to whom
function cmGiftSend(i){ const D=CM.dash, p=D&&D.P.get(CM.dp), o=CMGO[i]; if(p&&o) cmGiveList(p,[{kind:o[0],n:o[1]}],'g:'+i,cmGiftWhat(o[0],o[1],true)); }
// one or more gifts in one go (giving back a loss can be money and RP together). The first press asks, the second sends
async function cmGiveList(p,list,key,label){ if(!p||!list||!list.length) return;
  if(CM.arm!==key){ CM.arm=key; cmMsg(label+' to '+(p.name||'this player')+'? Press again to send it.'); cmRender(); return; } CM.arm=''; cmMsg('Sending…');
  try{ for(const g of list){ const id=cmId('g'), row={pid:p.pid,kind:g.kind,n:Math.max(0,Math.round(+g.n||0)),t:Date.now(),name:String(p.name||'').slice(0,32)};
      await cmRun(X=>X.createRow({databaseId:CMDB,tableId:'gifts',rowId:id,data:row})); (CM.gifts||(CM.gifts=[])).unshift(Object.assign({$id:id},row)); }
    cmMsg('Sent. '+(p.name||'They')+' get'+(p.name?'s':'')+' it the next time they play '+(list.every(g=>g.kind==='scash')?'story mode.':'online.')); cmOk(); }
  catch(e){ cmMsg(e.cm==='deny'?"Only the owner's account can give things.":"Couldn't send it. Try again.",true); cmBad(); } cmRender(); }
// has this give-back gone out already, and has it arrived?
function cmGiven(p,list){ const G=(CM.gifts||[]).filter(g=>g.pid===p.pid); const hit=list.map(x=>G.find(g=>g.kind===x.kind&&+g.n===Math.round(x.n))); if(!list.length||hit.some(h=>!h)) return '';
  return hit.every(h=>p.got.has(h.$id))?'Given back · received':'Given back · waiting for them to play'; }

// ================= the owner's dashboard =================
// Who's playing, how much and when, their rank, money and progress, sign-ins, and moderation for the ideas board and the leaderboards.
// It reads every play-time record a page at a time and adds them up here; the result is kept for the visit (Y / R refreshes).
const CMDT=['Overview','Players','Sign-ins','Ideas','Scores','Losses','Advanced','Combat','Records'], CMDTG=['','','','','','Deep dive','Deep dive','Deep dive','Deep dive'];
async function cmDashLoad(force){ if(CM.dashBusy||(!force&&CM.dash)) return; CM.dashErr=''; CM.dashBusy=true; CM.dashN=0; cmRender();
  try{ if(!cmUser()&&ONL.signP&&!CMMOCK) await ONL.signP.catch(()=>null); if(!cmUser()){ CM.dashErr='signin'; return; }
    const ev=await cmList('events',[],60000,n=>{ CM.dashN=n; if(state==='cm'&&CM.view==='dash') cmStatus('Loading… '+cmN(n)+' records'); }); CM.dash=cmAgg(ev); CM.dash.at=Date.now(); CM.dash.n=ev.length;
    try{ CM.gifts=(await cmList('gifts',[CMQ.desc('t')],2000)).filter(g=>CMGKIND.includes(g.kind)); }catch(e){ CM.gifts=[]; } }
  catch(e){ CM.dashErr=e.cm||'net'; }
  finally{ CM.dashBusy=false; if(state==='cm'&&CM.view==='dash') cmRender(); } cmDashTabLoad(); }
function cmDashTabLoad(){ if(!cmUser()) return; if(CM.dtab===3) cmIdeasLoad(); if(CM.dtab===4&&!CM.os) cmScoresLoad(); }
async function cmScoresLoad(){ try{ CM.os=await cmList('scores',[CMQ.desc('score')],5000); }catch(e){ CM.os=[]; CM.osErr=e.cm; } if(state==='cm'&&CM.view==='dash') cmRender(); }
const cmDay=t=>{ const d=new Date(t); d.setHours(0,0,0,0); return d.getTime(); };
const cmH12=h=>{ h=(h+24)%24; return (h%12||12)+(h<12?' am':' pm'); };
function cmUsual(hr){ let b=-1, bs=0; for(let h=0;h<24;h++){ const s=hr[h]+hr[(h+1)%24]+hr[(h+2)%24]; if(s>bs){ bs=s; b=h; } } return b<0?'—':cmH12(b)+'–'+cmH12(b+3); }
// all the records, added up: players, visits (sessions), days and hours
function cmAgg(ev){ const alias=new Map(); for(const e of ev){ const n=String(e.note||''); if(n.startsWith('from:')&&n.length>5&&n.slice(5)!==e.pid) alias.set(n.slice(5),e.pid); }
  const root=p=>{ let q=p, k=0; while(alias.has(q)&&k++<6) q=alias.get(q); return q; };
  ev.sort((a,b)=>(+a.t||0)-(+b.t||0)||(a.$sequence||0)-(b.$sequence||0));
  const P=new Map(), S=new Map(), days=new Map(), hours=new Array(24).fill(0), signins=[], md={online:0,story:0,menu:0}, mdd=new Map(), dow=new Array(7).fill(0), vers=new Map(), kinds=new Map();
  for(const e of ev){ const t=+e.t||0; if(!t) continue; const pid=root(String(e.pid||'?'));
    let p=P.get(pid); if(!p){ p={pid,name:'',first:t,last:t,act:0,afk:0,sess:0,signed:false,signins:0,dev:'',input:'',inp:{},rank:0,rp:0,cash:-1,ocash:-1,prog:'',hrs:new Array(24).fill(0),ss:[],got:new Set(),hist:[{t,x:'First seen'}],recs:[],money:[],drops:[],days:new Set(),kdT:{},pvp:[]}; P.set(pid,p); }
    if(t>p.last) p.last=t; if(t<p.first) p.first=t;
    const nm=String(e.name||''); if(nm&&nm!==p.name){ if(p.name&&e.kind!=='name') p.hist.push({t,x:'Now called '+nm}); p.name=nm; }
    if(e.signed) p.signed=true;
    if(e.kind==='signin'){ p.signins++; signins.push({t,pid,dev:e.dev||''}); p.hist.push({t,x:'Signed in with an account'}); }
    if(e.kind==='name') p.hist.push({t,x:'Picked the username '+nm+(e.note?' (was '+e.note+')':'')});
    if(e.kind==='gift'){ p.got.add(String(e.note||'')); p.hist.push({t,x:'Got a gift'}); }
    const sid=String(e.sid||'?'); let s=S.get(sid); if(!s){ s={sid,pid,t0:t,t1:t,act:0,afk:0,mode:new Set(),dev:e.dev||'',input:e.input||'',end:false,earn:0,spend:0,o0:null,o1:null,s0:null,s1:null,kd:{},kdt:0}; S.set(sid,s); p.ss.push(s); }
    const a=Math.max(0,+e.act||0), f=Math.max(0,+e.afk||0), da=Math.max(0,a-s.act);
    if(a>s.act) s.act=a; if(f>s.afk) s.afk=f; if(t>s.t1) s.t1=t; if(e.kind==='end') s.end=true; if(e.mode&&e.mode!=='menu') s.mode.add(e.mode);
    const dk=cmDay(t); let D=days.get(dk); if(!D){ D={pl:new Set(),act:0}; days.set(dk,D); } D.pl.add(pid); D.act+=da;
    const h=new Date(t).getHours(); hours[h]+=da; p.hrs[h]+=da;
    if(e.input) p.inp[e.input]=(p.inp[e.input]||0)+da+1; if(e.dev) p.dev=e.dev;
    const rp=+e.rp||0, rk=+e.rank||0; if(rp>p.rp) p.rp=rp; if(rk>p.rank) p.rank=rk;
    if(+e.cash>=0&&e.cash!=null) p.cash=+e.cash; if(+e.ocash>=0&&e.ocash!=null) p.ocash=+e.ocash; if(e.prog) p.prog=String(e.prog);
    // the detail: every record kept per player, money in and out per visit, big money changes, losses the game reported
    const nt=String(e.note||''), mo=e.mode==='online'||e.mode==='story'?e.mode:'menu', R={t,sid,k:String(e.kind||''),m:e.mode||'',rp:+e.rp||0,rk:+e.rank||0,oc:e.ocash==null?-1:+e.ocash,sc:e.cash==null?-1:+e.cash,pn:cmProgN(e.prog),dev:String(e.dev||''),v:String(e.v||''),nt};
    p.recs.push(R); p.days.add(dk); md[mo]+=da; let mdk=mdd.get(dk); if(!mdk){ mdk={online:0,story:0,menu:0}; mdd.set(dk,mdk); } mdk[mo]+=da; dow[new Date(t).getDay()]+=da;
    kinds.set(R.k,(kinds.get(R.k)||0)+1); if(R.v){ let V=vers.get(R.v); if(!V){ V={pl:new Set(),n:0,t:0}; vers.set(R.v,V); } V.pl.add(pid); V.n++; if(t>V.t) V.t=t; }
    if(mo==='online'&&R.oc>=0){ const x={rp:R.rp,rk:R.rk,oc:R.oc}; if(!s.o0) s.o0=x; s.o1=x; } if(mo==='story'&&R.sc>=0){ const x={sc:R.sc,pn:R.pn}; if(!s.s0) s.s0=x; s.s1=x; }
    if((R.k==='beat'||R.k==='end')&&nt.startsWith('m:')){ const q=nt.split(':'); s.earn=Math.max(s.earn,+q[1]||0); s.spend=Math.max(s.spend,+q[2]||0); }
    if(R.k==='money'){ const q=nt.split('|'); p.money.push({t,m:q[0],d:+q[1]||0,b:+q[2]||0,why:q.slice(3).join('|')}); }
    if(R.k==='drop') p.drops.push(Object.assign({t,sid},cmKV(nt)));
    if(R.k==='kd'){ const q=cmKdParse(nt); if(q){ s.kd[q.m]=q; s.kdt=t; p.kdT[q.m]=q.T; } }
    if(R.k==='pvp'){ const q=cmKV(nt); p.pvp.push({t,m:q.m,by:String(q.k||''),w:String(q.w||'')}); }
    if(R.k==='enter'){ const q=cmKV(nt); if(q.m==='s'&&q.cause==='new') p.hist.push({t,x:'Started a new story'}); else if(q.m==='s'&&q.cause==='older') p.hist.push({t,x:'Loaded an older story save'+(q.sl?' (slot '+q.sl+')':'')}); else if(q.m==='o'&&q.cause==='adopt') p.hist.push({t,x:'Their account\'s copy of the online character was loaded'}); } }
  for(const p of P.values()){ p.earn=0; p.spend=0; for(const s of p.ss){ p.act+=s.act; p.afk+=s.afk; p.earn+=s.earn; p.spend+=s.spend; } p.sess=p.ss.length; p.kd=cmKdSum(p.ss); p.kt=cmKdTot(p); p.kills=p.kt.pk+p.kt.nk+p.kt.sk; p.deaths=p.kt.pd+p.kt.nd+p.kt.sd; p.flags=cmFlags(p); p.prob=p.flags.filter(f=>CMSEV[f.sev]>=2).length;
    for(const d of p.drops){ const f=p.flags.find(x=>x.t===d.t); if(f) p.hist.push({t:d.t,x:f.title+': '+f.what}); } p.input=Object.keys(p.inp).sort((a,b)=>p.inp[b]-p.inp[a])[0]||''; p.usual=cmUsual(p.hrs); p.hist.sort((a,b)=>b.t-a.t); p.ss.sort((a,b)=>b.t0-a.t0); }
  const now=Date.now(), live=new Set(); for(const s of S.values()) if(!s.end&&now-s.t1<5*60e3) live.add(s.pid);
  return {P,S,days,hours,signins:signins.sort((a,b)=>b.t-a.t),live,md,mdd,dow,vers,kinds}; }
// ---- losses: what the game reported itself (from this update on), and what the records show (for everyone) ----
const CMSEV={red:3,orange:2,yellow:1,gray:0};
function cmKV(note){ const a=String(note||'').split('|'), o={m:a[0]||'',cause:a[1]||''}; for(const x of a.slice(2)){ const i=x.indexOf(':'); if(i>0) o[x.slice(0,i)]=x.slice(i+1); } return o; }
const cmPair=v=>{ const q=String(v==null?'':v).split('>'); return q.length===2&&q[0]!==''&&q[1]!==''&&isFinite(q[0])&&isFinite(q[1])?[+q[0],+q[1]]:null; };
function cmProgN(s){ s=String(s||''); const m=s.match(/(\d+) of (\d+)/); return m?+m[1]:/complete/i.test(s)?999:/back seat/i.test(s)?0:-1; }
function cmFlags(p){ const F=[], of=4+stMain().length, near=(m,t)=>p.drops.some(d=>d.m===m&&Math.abs(d.t-t)<15*60e3);
  for(const d of p.drops){ const rp=cmPair(d.rp), c=cmPair(d.c), n=cmPair(d.n), lr=rp&&rp[1]<rp[0], lc=c&&c[1]<c[0], ln=n&&n[1]<n[0];
    const what=[lr?'rank '+rankOf(rp[0])+' → '+rankOf(rp[1])+' (lost '+cmN(rp[0]-rp[1])+' RP)':'',lc?money(c[0])+' → '+money(c[1])+' (lost '+money(c[0]-c[1])+')':'',ln?Math.min(n[0],of)+' → '+Math.min(n[1],of)+' story missions':''].filter(Boolean).join(', ');
    if(!what) continue;
    if(d.m==='o'){ const dev=/dev/i.test(d.w||''), why=d.cause==='adopt'?'The copy of their character in their account replaced the one on this computer, and it had less.':d.cause==='enter'?'When they went online, their character had less than the last time this computer saw it.':'It went down while they were playing'+(d.w?' ('+d.w+')':'')+'.';
      F.push({t:d.t,sid:d.sid,sev:dev?'gray':'red',src:'game',title:dev?'Changed in dev mode':'Online character lost progress',what,why:why+(d.cid==='new'?' It was a different character: a new one was made, or another one came from their account.':''),give:dev?[]:[lc?{kind:'cash',n:c[0]-c[1]}:null,lr?{kind:'rp',n:rp[0]}:null].filter(Boolean)}); }
    else { const k=d.cause, sev=k==='new'?'gray':k==='older'?'yellow':'orange';
      F.push({t:d.t,sid:d.sid,sev,src:'game',what,title:k==='new'?'Started a new story':k==='older'?'Loaded an older save':k==='unsaved'?'Lost what they did after their last save':'Story came back with less',
        why:k==='new'?'They chose New game, so the story started over.':k==='older'?'They loaded '+(d.sl?'save slot '+d.sl:'a save')+', which is older than their newest one.':k==='unsaved'?'They kept playing after their last save, then closed the game without saving again. When they came back, the story picked up from that save.':'When the story started, it had less than the last time this computer saw it.',
        give:sev==='gray'||sev==='yellow'||!lc?[]:[{kind:'scash',n:c[0]-c[1]}]}); } }
  const on=p.recs.filter(r=>r.m==='online'&&r.oc>=0), st=p.recs.filter(r=>r.m==='story'&&r.sc>=0);
  for(let i=1;i<on.length;i++){ const a=on[i-1], b=on[i], vis=a.sid!==b.sid, dv=a.dev!==b.dev?' The two records are from different devices.':'';
    if(b.rp<a.rp&&!near('o',b.t)) F.push({t:b.t,sid:b.sid,sev:'red',src:'rec',title:'Online RP went down',what:'rank '+rankOf(a.rp)+' → '+rankOf(b.rp)+' (lost '+cmN(a.rp-b.rp)+' RP)',why:(vis?'Between two visits ('+cmWhen(a.t,1)+' and '+cmWhen(b.t,1)+').':'During a visit.')+' RP never goes down in normal play.'+dv,give:[{kind:'rp',n:a.rp}]});
    else if(vis&&b.oc<a.oc-Math.max(1000,a.oc*.1)&&!near('o',b.t)) F.push({t:b.t,sid:b.sid,sev:'orange',src:'rec',title:'Online money was lower when they came back',what:money(a.oc)+' → '+money(b.oc)+' (lost '+money(a.oc-b.oc)+')',why:'At the end of one visit they had '+money(a.oc)+'. The next time they played online they had '+money(b.oc)+'.'+(b.k==='enter'?'':' Some of it may have been spent in the first minutes of that visit.')+dv,give:[{kind:'cash',n:a.oc-b.oc}]}); }
  for(let i=1;i<st.length;i++){ const a=st[i-1], b=st[i], vis=a.sid!==b.sid;
    if(a.pn>=0&&b.pn>=0&&b.pn<a.pn&&!near('s',b.t)) F.push({t:b.t,sid:b.sid,sev:'orange',src:'rec',title:'Story progress went down',what:Math.min(a.pn,of)+' → '+Math.min(b.pn,of)+' story missions',why:(vis?'Between two visits.':'During a visit.')+' They may have loaded an older save, or started a new story.',give:[]});
    else if(vis&&b.sc<a.sc-Math.max(1000,a.sc*.1)&&!near('s',b.t)) F.push({t:b.t,sid:b.sid,sev:'yellow',src:'rec',title:'Story money was lower when they came back',what:money(a.sc)+' → '+money(b.sc),why:'It could be a different save slot, or play that wasn\'t saved.',give:[]}); }
  return F.sort((a,b)=>b.t-a.t); }
// a record's note in plain words (the Records tab)
function cmNoteText(r){ const n=r.nt; if(!n) return ''; if(/^m:/.test(n)){ const q=n.split(':'); return 'money in '+money(+q[1]||0)+', out '+money(+q[2]||0); }
  if(r.k==='money'){ const q=n.split('|'), d=+q[1]||0; return (d>=0?'+':'−')+money(Math.abs(d))+' · '+q.slice(3).join('|'); }
  if(r.k==='kd'){ const q=cmKdParse(n); if(!q) return n; const L=(o,lab)=>Object.keys(o).filter(k=>o[k]&&lab[k]).map(k=>o[k]+' '+lab[k].toLowerCase()).join(', ');
    return [q.m==='o'?'online':'story','kills: '+(L(q.K,CMKK)||'none'),'deaths: '+(L(q.D,CMKC)||'none'),q.D.a?'arrested '+q.D.a:''].filter(Boolean).join(' · '); }
  if(r.k==='pvp'){ const q=cmKV(n); return (q.m==='o'?'online':'story')+' · taken out by '+(q.k||'?')+(q.w?' ('+cmWName(q.w).toLowerCase()+')':''); }
  if(r.k==='drop'||r.k==='enter'){ const q=cmKV(n), o=[q.m==='o'?'online':'story',q.cause]; for(const k of ['rp','c','n','sl','w','cid']) if(q[k]) o.push(k==='rp'?'RP '+q.rp:k==='c'?'money '+q.c:k==='n'?'missions '+q.n:k==='sl'?'slot '+q.sl:k==='cid'?'other character':q.w); return o.join(' · '); }
  return n; }
const cmInput=k=>k==='pad'?'Controller':k==='kb'?'Keyboard':k==='touch'?'Touch':'—';
// ---- kills and deaths: what a 'kd' record says (59-kills-deaths.js sends them), added up ----
// A note: mode|kd|T:totals|K:kills|D:deaths|W:weapons. Kills and deaths are a letter and a count each (p3c1), weapons name and count (pistol3,car2).
// Totals online: player kills, player deaths, NPC kills, other deaths, arrests; story: kills, deaths, arrests.
const CMKK={p:'People',c:'Cops',g:'Gangs and enemies',x:'Other players'};
const CMKC={x:'Other players',c:'Cops',g:'Gangs and enemies',b:'Explosions',v:'Hit by a vehicle',r:'Crashes',f:'Falls',i:'Fire',w:'Water',o:'Something else'};
const cmWName=w=>w==='car'?'Ran over (car)':w==='boom'?'Explosion':WEAPONS[w]?WEAPONS[w].name:String(w);
const cmKdEnc=o=>Object.keys(o).filter(k=>o[k]>0).sort().map(k=>k+Math.round(o[k])).join('');
function cmKdNote(m,K,D,W,T){ let s=m+'|kd|T:'+T.map(v=>Math.max(0,Math.round(+v||0))).join('.')+'|K:'+cmKdEnc(K)+'|D:'+cmKdEnc(D)+'|W:', first=true;
  for(const [w,n] of Object.entries(W).filter(e=>e[1]>0).sort((a,b)=>b[1]-a[1])){ const x=(first?'':',')+w+Math.round(n); if(s.length+x.length>80) break; s+=x; first=false; } return s.slice(0,80); }
function cmKdParse(note){ const q=cmKV(note); if(q.cause!=='kd'||(q.m!=='o'&&q.m!=='s')) return null; const dec=v=>{ const o={}; String(v||'').replace(/([a-z])(\d+)/g,(_,k,n)=>{ o[k]=+n; return ''; }); return o; }, W={};
  for(const x of String(q.W||'').split(',')){ const r=x.match(/^([a-z]+)(\d+)$/); if(r) W[r[1]]=+r[2]; }
  return {m:q.m,K:dec(q.K),D:dec(q.D),W,T:String(q.T||'').split('.').filter(x=>x!=='').map(Number)}; }
const cmKdBlank=()=>({K:{},D:{},W:{}});
function cmKdAdd(a,q){ for(const f of ['K','D','W']) for(const k in q[f]) a[f][k]=(a[f][k]||0)+q[f][k]; return a; }
function cmKdSum(ss){ const o={o:cmKdBlank(),s:cmKdBlank()}; for(const s of ss) for(const m in s.kd) cmKdAdd(o[m],s.kd[m]); return o; }
const cmSum=o=>{ let n=0; for(const k in o) n+=+o[k]||0; return n; };
// a visit's kills and deaths (arrests aren't deaths)
function cmKdKD(s){ let k=0, d=0; for(const m in s.kd){ const q=s.kd[m]; k+=cmSum(q.K); d+=cmSum(q.D)-(q.D.a||0); } return [k,d]; }
// a player's totals: the newest count their game sent (it goes back further, online), or else what their visits add up to
function cmKdTot(p){ const o=p.kdT.o, s=p.kdT.s, K=p.kd, n=v=>Math.max(0,+v||0), oD=K.o.D, sD=K.s.D;
  return {pk:o?n(o[0]):n(K.o.K.x),pd:o?n(o[1]):n(oD.x),nk:o?n(o[2]):cmSum(K.o.K)-n(K.o.K.x),nd:o?n(o[3]):cmSum(oD)-n(oD.x)-n(oD.a),ba:o?n(o[4]):n(oD.a),
    sk:s?n(s[0]):cmSum(K.s.K),sd:s?n(s[1]):cmSum(sD)-n(sD.a),sa:s?n(s[2]):n(sD.a)}; }
const cmKdr=(k,d)=>d?(k/d).toFixed(2):k?String(k):'—';
// a heading, a line under it, and a table (the Combat tab)
const cmTable=(title,sub,head,rows)=>rows.length?`<div class="cmblk"><h3>${title}</h3>${sub?`<p class="cmgsub">${sub}</p>`:''}<div class="cmwide"><table class="cmtab"><tr>${head.map(x=>`<th${x[1]?' class="n"':''}>${x[0]}</th>`).join('')}</tr>${rows.map(r=>'<tr>'+r.map((v,i)=>`<td${head[i][1]?' class="n"':''}>${v}</td>`).join('')+'</tr>').join('')}</table></div></div>`:'';
// a small bar for a table cell
const cmHb=(v,mx)=>`<span class="cmhb" style="width:${mx>0&&v>0?Math.max(3,Math.round(48*v/mx)):0}px"></span>`;
// one player's page: kills and deaths
function cmKdPlayer(p){ const t=p.kt, K=p.kd, D=CM.dash, bars=[], st=(l,v)=>`<div class="cmtile sm"><b>${v}</b><span>${l}</span></div>`;
  let h='<h3>Kills and deaths</h3>';
  if(!(t.pk+t.pd+t.nk+t.nd+t.sk+t.sd+t.ba+t.sa)&&!p.pvp.length) return {h:h+'<p class="cmnone">Nothing yet. (Games from before this update don\'t send these.)</p>',bars};
  h+='<div class="cmtiles">'+st('Online: player kills',cmN(t.pk))+st('Online: player deaths',cmN(t.pd))+st('Online K/D',cmKdr(t.pk,t.pd))+st('Online: NPC kills',cmN(t.nk))+st('Online: other deaths',cmN(t.nd))
    +st('Story kills',cmN(t.sk))+st('Story deaths',cmN(t.sd))+st('Arrested',cmN(t.ba+t.sa))+'</div>';
  const row=(lab,a,b)=>`<tr><td>${lab}</td><td class="n">${a?cmN(a):'—'}</td><td class="n">${b?cmN(b):'—'}</td></tr>`, hd='<tr><th></th><th class="n">Online</th><th class="n">Story</th></tr>';
  const W=Object.entries(cmKdAdd(cmKdAdd(cmKdBlank(),K.o),K.s).W).sort((a,b)=>b[1]-a[1]);
  h+='<p class="cmgsub">The numbers above go back as far as their game counted. The tables add up their visits from this update on.</p><div class="cmcols">'
    +'<div class="cmblk"><h3>What they took down</h3><table class="cmtab">'+hd+Object.keys(CMKK).map(k=>row(CMKK[k],K.o.K[k],K.s.K[k])).join('')+'</table></div>'
    +'<div class="cmblk"><h3>What took them down</h3><table class="cmtab">'+hd+Object.keys(CMKC).map(k=>row(CMKC[k],K.o.D[k],K.s.D[k])).join('')+row('Arrested (not a death)',K.o.D.a,K.s.D.a)+'</table></div>'
    +(W.length?'<div class="cmblk"><h3>Weapons</h3><table class="cmtab"><tr><th>Weapon</th><th class="n">Kills</th></tr>'+W.map(w=>`<tr><td>${cmEsc(cmWName(w[0]))}</td><td class="n">${cmN(w[1])}</td></tr>`).join('')+'</table></div>':'')+'</div>';
  // other players: who took them out (their own records), and who they took out (the other side's records)
  const by=new Map(), got=new Map(), all=[];
  for(const x of p.pvp){ by.set(x.by||'?',(by.get(x.by||'?')||0)+1); all.push({t:x.t,a:x.by||'?',b:p.name,w:x.w,me:0}); }
  if(p.name) for(const q of D.P.values()) if(q!==p) for(const x of q.pvp) if(x.by===p.name){ const nm=q.name||'(no name yet)'; got.set(nm,(got.get(nm)||0)+1); all.push({t:x.t,a:p.name,b:nm,w:x.w,me:1}); }
  const top=(title,M)=>M.size?`<div class="cmblk"><h3>${title}</h3><table class="cmtab"><tr><th>Player</th><th class="n">Times</th></tr>${[...M.entries()].sort((a,b)=>b[1]-a[1]).slice(0,10).map(e=>`<tr><td>${cmEsc(e[0])}</td><td class="n">${e[1]}</td></tr>`).join('')}</table></div>`:'';
  if(all.length){ all.sort((a,b)=>b.t-a.t); h+='<div class="cmcols">'+top('They took out',got)+top('Took them out',by)+'</div>';
    h+='<h3>Player kills</h3><table class="cmtab"><tr><th>When</th><th>What happened</th><th>Weapon</th></tr>'+all.slice(0,40).map(x=>`<tr><td>${cmWhen(x.t,1)}</td><td>${x.me?'Took out <b>'+cmEsc(x.b)+'</b>':'Taken out by <b>'+cmEsc(x.a)+'</b>'}</td><td>${x.w?cmEsc(cmWName(x.w)):'—'}</td></tr>`).join('')+'</table>'; }
  // the last 20 visits with any, oldest first
  const VS=p.ss.filter(s=>Object.keys(s.kd).length).slice(0,20).reverse();
  if(VS.length>1){ const L=VS.map(s=>({s,v:cmKdKD(s)}));
    h+='<div class="cmcharts"><div class="cmchart"><h4>Kills per visit</h4><p>Their last '+VS.length+' visits with any</p><canvas id="cmpk0"></canvas></div><div class="cmchart"><h4>Deaths per visit</h4><p>Arrests left out</p><canvas id="cmpk1"></canvas></div></div>';
    bars.push(['cmpk0',L.map(x=>({l:'',v:x.v[0],tip:cmWhen(x.s.t0,1)+': '+x.v[0]+' kill'+(x.v[0]===1?'':'s')}))],['cmpk1',L.map(x=>({l:'',v:x.v[1],tip:cmWhen(x.s.t0,1)+': '+x.v[1]+' death'+(x.v[1]===1?'':'s')}))]); }
  return {h,bars}; }
const CMDS=[['name','Player'],['prob','Losses'],['act','Active'],['afk','AFK'],['sess','Visits'],['kills','Kills'],['deaths','Deaths'],['first','First seen'],['last','Last seen'],['usual','Usual hours',1],['prog','Story',1],['rank','Rank'],['cash','Story $'],['ocash','Online $'],['signed','Signed in'],['dev','Device',1],['input','Input',1]];
function cmDashSort(k){ if(!CMDS.some(c=>c[0]===k&&!c[2])) return; if(CM.dsort===k) CM.ddir=-CM.ddir; else { CM.dsort=k; CM.ddir=k==='name'?1:-1; } cmSel(); cmRender(); }
function cmPlayers(){ const D=CM.dash; if(!D) return []; const k=CM.dsort, d=CM.ddir, v=p=>k==='rank'?p.rp*1000+p.rank:k==='signed'?+p.signed:k==='name'?(p.name||'~').toLowerCase():p[k];
  return [...D.P.values()].sort((a,b)=>{ const x=v(a), y=v(b); return (x>y?1:x<y?-1:0)*d||b.last-a.last; }); }
function cmDashRender(){ $('cmT').textContent='Dashboard'; cmTabs(CMDT,CMDTG); const D=CM.dash, L=$('cmL'), top=L.scrollTop;
  cmStatus(CM.dashBusy?'Loading… '+cmN(CM.dashN)+' records':D?'Owner only · updated '+new Date(D.at).toLocaleTimeString('en-CA',{hour:'numeric',minute:'2-digit'})+' · '+cmN(D.n)+' records':'Owner only');
  $('cmSub').textContent='';
  const err=CM.dashErr==='signin'?'Sign in with the owner\'s account to see the numbers (Sign in, on the title screen). Everyone else\'s data stays private to that account.'
    :CM.dashErr==='deny'?'This account can\'t read the numbers. Sign in with the owner\'s account.':CM.dashErr==='soon'?'The tables aren\'t set up yet. tools/APPWRITE-SETUP.md explains the one-time setup.'
    :CM.dashErr==='here'?'The dashboard works on the Heat Six website.':CM.dashErr?'Couldn\'t reach the server. Check the internet, then press refresh.':'';
  const keys=[['B','Esc','back'],['LB','Tab','tabs'],['Y','R','refresh']];
  if(CM.dtab===3){ cmDashIdeas(); return; } if(CM.dtab===4){ cmDashScores(); return; }
  if(err&&!D){ L.innerHTML=`<p class="cmnone cmerr">${cmEsc(err)}</p>`; $('cmK').innerHTML=cmHint(keys); return; }
  if(!D){ L.innerHTML=`<p class="cmnone">${CM.dashBusy?'Reading the records…':''}</p>`; $('cmK').innerHTML=cmHint(keys); return; }
  if(CM.dtab===0) cmDashOverview(); else if(CM.dtab===1){ if(CM.dp) cmDashPlayer(); else cmDashPlayers(); } else if(CM.dtab===5) cmDashLosses(); else if(CM.dtab===6) cmDashAdv(); else if(CM.dtab===7) cmDashKd(); else if(CM.dtab===8) cmDashRecs(); else cmDashSignins();
  if(err) $('cmSub').textContent=err; if(CM.dtab!==0) L.scrollTop=top; }
function cmDashOverview(){ const D=CM.dash, now=Date.now(), today=cmDay(now), P=[...D.P.values()], wk=new Set(); let act=0, sl=0, sn=0;
  for(let i=0;i<7;i++){ const d=D.days.get(cmDay(today-i*864e5+36e5)); if(d) for(const p of d.pl) wk.add(p); }
  for(const p of P) act+=p.act; for(const s of D.S.values()) if(s.act>=20){ sl+=s.act; sn++; }
  const td=D.days.get(today), signedP=P.filter(p=>p.signed).length;
  const tile=(v,l,s)=>`<div class="cmtile"><b>${v}</b><span>${l}</span>${s?`<small>${s}</small>`:''}</div>`;
  let h='<div class="cmtiles">'+tile(cmN(P.length),'Players','everyone who has opened the game')+tile(cmN(td?td.pl.size:0),'Today','since midnight')+tile(cmN(wk.size),'This week','the last 7 days')
    +tile((act/3600).toFixed(act<36000?1:0)+' h','Played','active time, AFK left out')+tile(sn?cmDur(sl/sn):'—','Average visit','active time per visit')
    +tile(cmN(D.live.size),'Online now','played in the last 5 minutes')+tile(cmN(D.signins.length),'Sign-ins',cmN(signedP)+' player'+(signedP===1?'':'s')+' with an account')
    +tile(cmN(P.filter(p=>p.prob).length),'Possible losses','players who may have lost rank or money (Losses tab)')+'</div>';
  h+='<div class="cmcharts">'+[['cmc0','Players per day','The last 30 days'],['cmc1','Hours played per day','Active time only, the last 30 days'],['cmc2','When people play','Hours played by time of day, your time'],['cmc3','Online ranks','Players by their online rank']]
    .map(c=>`<div class="cmchart"><h4>${c[1]}</h4><p id="${c[0]}s">${c[2]}</p><canvas id="${c[0]}"></canvas></div>`).join('')+'</div>';
  $('cmL').innerHTML=h; $('cmK').innerHTML=cmHint([['D-pad','↑/↓','scroll'],['LB','Tab','tabs'],['Y','R','refresh'],['B','Esc','back']]);
  const d30=[], d30h=[]; for(let i=29;i>=0;i--){ const k=cmDay(today-i*864e5+36e5), d=D.days.get(k), l=new Date(k).toLocaleDateString('en-CA',{month:'short',day:'numeric'});
    d30.push({l,v:d?d.pl.size:0,tip:l+': '+(d?d.pl.size:0)+' player'+(d&&d.pl.size===1?'':'s')}); d30h.push({l,v:d?d.act/3600:0,tip:l+': '+cmDur(d?d.act:0)}); }
  const hr=D.hours.map((v,h)=>({l:h%6?'':cmH12(h),v:v/3600,tip:cmH12(h)+'–'+cmH12(h+1)+': '+cmDur(v)}));
  const BK=[[1,1,'1'],[2,4,'2–4'],[5,9,'5–9'],[10,19,'10–19'],[20,29,'20–29'],[30,49,'30–49'],[50,1e9,'50+']], rk=BK.map(b=>{ const n=P.filter(p=>p.rank>=b[0]&&p.rank<=b[1]).length; return {l:b[2],v:n,tip:'Rank '+b[2]+': '+n+' player'+(n===1?'':'s')}; });
  const never=P.filter(p=>!p.rank).length;
  { cmBars($('cmc0'),d30,{lab:6,fmt:v=>cmN(Math.round(v))}); cmBars($('cmc1'),d30h,{lab:6,fmt:v=>(v<10?v.toFixed(1):Math.round(v))+' h'});
    cmBars($('cmc2'),hr,{fmt:v=>(v<10?v.toFixed(1):Math.round(v))+' h'}); cmBars($('cmc3'),rk,{fmt:v=>cmN(Math.round(v))});
    const pk=d30.reduce((a,b)=>b.v>a.v?b:a,d30[0]), bh=hr.reduce((a,b,i)=>b.v>hr[a].v?i:a,0);
    $('cmc0s').textContent='The last 30 days'+(pk.v?' · busiest: '+pk.l+' ('+pk.v+')':''); $('cmc2s').textContent='Hours played by time of day, your time'+(hr[bh].v?' · busiest: '+cmH12(bh)+'–'+cmH12(bh+1):'');
    $('cmc3s').textContent='Players by their online rank'+(never?' · '+never+' never played online':''); } }
// bars on a canvas, in the game's gold, on a quiet grid; hover a bar for its number
function cmBars(cv,data,o){ const r=cv.getBoundingClientRect(), dpr=Math.min(2,devicePixelRatio||1), W=Math.max(40,r.width), H=Math.max(40,r.height); cv.width=W*dpr|0; cv.height=H*dpr|0;
  const c=cv.getContext('2d'); c.setTransform(dpr,0,0,dpr,0,0); c.clearRect(0,0,W,H);
  let mx=0; for(const d of data) if(d.v>mx) mx=d.v; const m=cmNice(mx), L=40, B=20, T=8, w=W-L-4, h=H-T-B, n=data.length, slot=w/n, bw=Math.max(1,Math.min(slot-2,26));
  c.font='700 10.5px Archivo,sans-serif'; c.textBaseline='middle'; c.textAlign='right';
  for(let i=0;i<=2;i++){ const y=Math.round(T+h-h*i/2)+.5; c.strokeStyle=i?'rgba(246,239,226,.08)':'rgba(246,239,226,.22)'; c.lineWidth=1; c.beginPath(); c.moveTo(L,y); c.lineTo(W-4,y); c.stroke(); c.fillStyle='rgba(246,239,226,.55)'; c.fillText(o.fmt(m*i/2),L-6,y); }
  c.textAlign='center'; c.textBaseline='top';
  data.forEach((d,i)=>{ const x=L+i*slot+(slot-bw)/2, bh=d.v>0?Math.max(2,d.v/m*h):0, y=T+h-bh; c.fillStyle='#ffc23d';
    if(bh>0){ const rr=Math.min(4,bw/2,bh); c.beginPath(); c.moveTo(x,T+h); c.lineTo(x,y+rr); c.quadraticCurveTo(x,y,x+rr,y); c.lineTo(x+bw-rr,y); c.quadraticCurveTo(x+bw,y,x+bw,y+rr); c.lineTo(x+bw,T+h); c.closePath(); c.fill(); }
    const show=o.lab?(n-1-i)%o.lab===0:!!d.l; if(show&&d.l){ const tw=c.measureText(d.l).width/2; c.fillStyle='rgba(246,239,226,.55)'; c.fillText(d.l,clamp(L+i*slot+slot/2,L+tw,W-4-tw),T+h+5); } });
  cv._cm={L,slot,data}; }
function cmNice(v){ if(!(v>0)) return 1; const e=Math.pow(10,Math.floor(Math.log10(v))); for(const s of [1,2,2.5,5,10]) if(s*e>=v) return s*e; return 10*e; }
addEventListener('mousemove',e=>{ const cv=e.target, tip=$('cmTip'); if(!cv||!cv._cm||state!=='cm'){ if(!tip.hidden) tip.hidden=true; return; } const q=cv._cm, r=cv.getBoundingClientRect(), d=q.pick?q.pick(e.clientX-r.left):q.data[Math.floor((e.clientX-r.left-q.L)/q.slot)];
  if(!d){ tip.hidden=true; return; } tip.textContent=d.tip; tip.hidden=false; tip.style.left=Math.min(innerWidth-tip.offsetWidth-8,e.clientX+14)+'px'; tip.style.top=(e.clientY-34)+'px'; },{passive:true});
function cmDashPlayers(){ const L=cmPlayers(), D=CM.dash; CM.pl=L;
  const sorted=c=>`<th data-sort="${c[0]}" class="${CM.dsort===c[0]?'on':''}${c[2]?' ns':''}">${c[1]}${CM.dsort===c[0]?(CM.ddir>0?' ▲':' ▼'):''}</th>`;
  let h='<table class="cmtab cmpl"><tr>'+CMDS.map(sorted).join('')+'</tr>';
  L.forEach((p,i)=>{ h+=`<tr data-i="${i}"><td><b>${cmEsc(p.name||'(no name yet)')}</b>${D.live.has(p.pid)?' <i class="cmlive" title="Online now"></i>':''}</td><td class="n">${p.prob?`<b class="cmdn">${p.prob}</b>`:'—'}</td><td class="n">${cmDur(p.act)}</td><td class="n">${cmDur(p.afk)}</td><td class="n">${p.sess}</td><td class="n">${p.kills?cmN(p.kills):'—'}</td><td class="n">${p.deaths?cmN(p.deaths):'—'}</td>
    <td>${cmWhen(p.first)}</td><td>${cmWhen(p.last,1)}</td><td>${p.usual}</td><td>${cmEsc(p.prog||'—')}</td><td class="n">${p.rank?p.rank+' · '+cmN(p.rp)+' RP':'—'}</td>
    <td class="n">${p.cash>=0?money(p.cash):'—'}</td><td class="n">${p.ocash>=0?money(p.ocash):'—'}</td><td>${p.signed?'Yes':'No'}</td><td>${cmEsc(p.dev||'—')}</td><td>${cmInput(p.input)}</td></tr>`; });
  h+='</table>'; if(!L.length) h+='<p class="cmnone">No players yet.</p>'; $('cmL').innerHTML=h; cmHL(false);
  $('cmSub').textContent=cmN(L.length)+' players. Sorted by '+CMDS.find(c=>c[0]===CM.dsort)[1].toLowerCase()+'. Pick one to see their visits.';
  $('cmK').innerHTML=cmHint([['D-pad','↑/↓','pick'],['A','Enter','open'],['D-pad','←/→','sort by'],['X','Space','flip order'],['Y','R','refresh'],['LB','Tab','tabs'],['B','Esc','back']]); }
function cmDashPlayer(){ const p=CM.dash.P.get(CM.dp); if(!p){ CM.dp=null; cmDashPlayers(); return; } const D=CM.dash, A=[], of=4+stMain().length; CM.pacts=A;
  const st=(l,v)=>`<div class="cmtile sm"><b>${v}</b><span>${l}</span></div>`, ft=(a,b,f)=>a==null?'—':a===b||b==null?f(a):f(a)+' → '+f(b);
  const btn=(key,label,arm)=>`<span class="cmacts"><button tabindex="-1" data-a="a" class="${CM.arm===key?'arm':''}">${cmEsc(CM.arm===key?arm:label)}</button></span>`;
  let h=`<div class="cmph"><h2>${cmEsc(p.name||'(no name yet)')}</h2><span>${D.live.has(p.pid)?'<i class="cmlive"></i> online now · ':''}player id ${cmEsc(p.pid)}</span><button tabindex="-1" class="cmbk" data-a="back">‹ ${CM.dpFrom===5?'Losses':'All players'}</button></div>`;
  h+='<div class="cmtiles">'+st('Active',cmDur(p.act))+st('AFK',cmDur(p.afk))+st('Visits',p.sess)+st('Online rank',p.rank?p.rank+' · '+cmN(p.rp)+' RP':'—')+st('Story money',p.cash>=0?money(p.cash):'—')+st('Online money',p.ocash>=0?money(p.ocash):'—')
    +st('Story',cmEsc(p.prog||'—'))+st('Money in',money(p.earn))+st('Money out',money(p.spend))+st('Possible losses',p.prob?`<span class="cmdn">${p.prob}</span>`:'None')
    +st('First seen',cmWhen(p.first,1))+st('Last seen',cmWhen(p.last,1))+st('Usually plays',p.usual)+st('Device',cmEsc(p.dev||'—'))+st('Plays with',cmInput(p.input)+(p.signed?' · has an account':''))+'</div>';
  h+=msaDash(p,A,btn); // chat, stop their game, see their game (67-message-alerts.js)
  // losses first: what happened, why, and a way to give it back
  const F=p.flags||[];
  if(F.length){ h+='<h3>Rank and money losses</h3><p class="cmgsub">Red: lost for real, as far as the records can tell. Orange: probably lost. Yellow and grey: something they did on purpose, like loading an older save. Money spent in the game isn\'t here: it\'s in the money log below.</p><table class="cmtab cmloss">';
    F.forEach((f,j)=>{ const can=f.give.length&&!cmGiven(p,f.give), key='fl:'+j, lab='Give '+f.give.map(g=>cmGiftWhat(g.kind,g.n)).join(' and ');
      const cells=`<td>${cmWhen(f.t,1)}</td><td><b>${cmEsc(f.title)}</b> · ${cmEsc(f.what)}<small>${cmEsc(f.why)}</small></td><td>${f.src==='game'?'The game':'Records'}</td><td class="n">${can?btn(key,'Give it back','Send it?'):cmEsc(cmGiven(p,f.give)||(f.give.length?'':'—'))}</td>`;
      if(can){ const i=A.length; A.push(()=>cmGiveList(p,f.give,key,lab)); h+=`<tr data-i="${i}" class="sev-${f.sev}" title="${cmEsc(lab)}">${cells}</tr>`; } else h+=`<tr class="sev-${f.sev}">${cells}</tr>`; });
    h+='</table>'; }
  else h+='<h3>Rank and money losses</h3><p class="cmgsub">None. Their rank and money never went down in a way that wasn\'t spending.</p>';
  // charts over time: one point per record, visits split by faint lines, drops that aren't spending in red
  const on=p.recs.filter(r=>r.m==='online'&&r.oc>=0), sr=p.recs.filter(r=>r.m==='story'&&r.sc>=0), CH=[];
  const pts=(L,v,fmt,bad)=>L.map((r,i)=>({t:r.t,sid:r.sid,v:v(r),bad:i>0&&bad(L[i-1],r),tip:cmWhen(r.t,1)+': '+fmt(v(r))}));
  if(on.length>1){ CH.push({id:'cmp0',t:'Online RP',s:'Every record while they played online. Red dots: RP went down.',p:pts(on,r=>r.rp,v=>cmN(v)+' RP (rank '+rankOf(v)+')',(a,b)=>b.rp<a.rp),fmt:v=>cmN(Math.round(v))});
    CH.push({id:'cmp1',t:'Online money',s:'Red dots: lower at the start of a visit than at the end of the last one.',p:pts(on,r=>r.oc,v=>money(v),(a,b)=>a.sid!==b.sid&&b.oc<a.oc-Math.max(1000,a.oc*.1)),fmt:v=>cmShort(v)}); }
  if(sr.length>1){ CH.push({id:'cmp2',t:'Story money',s:'Red dots: lower at the start of a visit than at the end of the last one.',p:pts(sr,r=>r.sc,v=>money(v),(a,b)=>a.sid!==b.sid&&b.sc<a.sc-Math.max(1000,a.sc*.1)),fmt:v=>cmShort(v)});
    const sp=sr.filter(r=>r.pn>=0); if(sp.length>1) CH.push({id:'cmp3',t:'Story done',s:'Red dots: progress went down.',p:pts(sp,r=>Math.min(100,Math.floor(100*Math.min(r.pn,of)/of)),v=>v+'% of the story',(a,b)=>b.pn<a.pn),fmt:v=>Math.round(v)+'%',max:100}); }
  if(CH.length) h+='<h3>Over time</h3><div class="cmcharts">'+CH.map(c=>`<div class="cmchart"><h4>${c.t}</h4><p>${c.s}</p><canvas id="${c.id}"></canvas></div>`).join('')+'</div>';
  // the money log: every big change and what caused it
  const ML=p.money.slice().sort((a,b)=>b.t-a.t).slice(0,200);
  h+='<h3>Money log</h3><p class="cmgsub">Big changes only ($10,000 or more, or a quarter of what they had), with what was going on. Smaller ones are in the money in and out of each visit.</p>';
  if(ML.length) h+='<table class="cmtab cmml"><tr><th>When</th><th>Mode</th><th class="n">Change</th><th class="n">Before → after</th><th>What</th></tr>'+ML.map(x=>`<tr><td>${cmWhen(x.t,1)}</td><td>${x.m==='o'?'Online':'Story'}</td><td class="n ${x.d<0?'cmdn':'cmup'}">${x.d<0?'−':'+'}${money(Math.abs(x.d))}</td><td class="n">${money(x.b)} → ${money(x.b+x.d)}</td><td>${cmEsc(x.why)}</td></tr>`).join('')+'</table>';
  else h+='<p class="cmnone">Nothing yet. (Games from before this update don\'t send these.)</p>';
  // rank-ups
  const RU=[]; for(let i=1;i<on.length;i++) if(on[i].rk>on[i-1].rk) RU.push({t:on[i].t,a:on[i-1].rk,b:on[i].rk});
  if(RU.length) h+='<h3>Rank-ups</h3><table class="cmtab"><tr><th>When</th><th>Rank</th></tr>'+RU.reverse().slice(0,100).map(x=>`<tr><td>${cmWhen(x.t,1)}</td><td>${x.b-x.a>1?'Rank '+x.a+' → '+x.b:'Rank '+x.b}</td></tr>`).join('')+'</table>';
  // kills and deaths
  const KDP=cmKdPlayer(p); h+=KDP.h;
  // gifts
  h+='<h3>Give them something</h3><p class="cmgsub">It arrives the next time they play online, with a message that it\'s from the game\'s maker.</p><table class="cmtab cmgift">'
    +CMGO.map((o,i)=>{ const j=A.length, key='g:'+i; A.push(()=>cmGiftSend(i)); return `<tr data-i="${j}"><td>${cmEsc(cmGiftWhat(o[0],o[1],true))}</td><td class="n">${btn(key,'Give','Send it?')}</td></tr>`; }).join('')+'</table>';
  const G=(CM.gifts||[]).filter(g=>g.pid===p.pid);
  if(G.length) h+='<h3>Gifts sent</h3><table class="cmtab"><tr><th>Sent</th><th>What</th><th>Status</th></tr>'+G.map(g=>`<tr><td>${cmWhen(+g.t,1)}</td><td>${cmEsc(cmGiftWhat(g.kind,g.n))}</td><td>${p.got.has(g.$id)?'Received':'Waiting for them to play '+(g.kind==='scash'?'story mode':'online')}</td></tr>`).join('')+'</table>';
  // visits, with how rank and money moved in each
  const fl=new Map(); for(const f of F) if(CMSEV[f.sev]>=2&&!fl.has(f.sid)) fl.set(f.sid,f.sev);
  h+='<h3>Visits</h3><div class="cmwide"><table class="cmtab"><tr><th>Started</th><th class="n">Length</th><th class="n">Active</th><th class="n">AFK</th><th>Played</th><th class="n">Online rank</th><th class="n">Online money</th><th class="n">Story money</th><th class="n">Money in</th><th class="n">Money out</th><th class="n">Kills · deaths</th><th>Device</th></tr>'
    +p.ss.map(s=>`<tr class="${fl.has(s.sid)?'sev-'+fl.get(s.sid):''}"><td>${cmWhen(s.t0,1)}</td><td class="n">${cmDur((s.t1-s.t0)/1000)}</td><td class="n">${cmDur(s.act)}</td><td class="n">${cmDur(s.afk)}</td><td>${[...s.mode].join(', ')||'menus'}${!s.end&&Date.now()-s.t1<3e5?' · still on':''}</td>
      <td class="n">${s.o0?ft(s.o0.rk,s.o1.rk,String):'—'}</td><td class="n">${s.o0?ft(s.o0.oc,s.o1.oc,money):'—'}</td><td class="n">${s.s0?ft(s.s0.sc,s.s1.sc,money):'—'}</td><td class="n">${s.earn?money(s.earn):'—'}</td><td class="n">${s.spend?money(s.spend):'—'}</td><td class="n">${Object.keys(s.kd).length?cmKdKD(s).join(' · '):'—'}</td><td>${cmEsc(s.dev)} · ${cmInput(s.input)}</td></tr>`).join('')+'</table></div>';
  h+='<h3>History</h3><table class="cmtab">'+p.hist.map(x=>`<tr><td>${cmWhen(x.t,1)}</td><td>${cmEsc(x.x)}</td></tr>`).join('')+'</table>';
  $('cmL').innerHTML=h; cmHL(false); $('cmSub').textContent=''; $('cmK').innerHTML=cmHint([['D-pad','↑/↓','pick'],['A','Enter','give'],['R stick','PgDn','scroll'],['B','Esc',CM.dpFrom===5?'losses':'all players'],['Y','R','refresh']]);
  for(const c of CH) cmLine($(c.id),c.p,{fmt:c.fmt,max:c.max}); for(const b of KDP.bars) cmBars($(b[0]),b[1],{fmt:v=>cmN(Math.round(v))}); }
// a short money label for chart axes: $1.2M, $45K
function cmShort(v){ v=Math.round(+v||0); const a=Math.abs(v); return a>=1e9?'$'+(v/1e9).toFixed(a>=1e10?0:1)+'B':a>=1e6?'$'+(v/1e6).toFixed(a>=1e7?0:1)+'M':a>=1e4?'$'+Math.round(v/1e3)+'K':'$'+cmN(v); }
// a line over time on a canvas: one step per record, faint lines between visits, red dots where something dropped
function cmLine(cv,pts,o){ if(!cv||!pts.length) return; const r=cv.getBoundingClientRect(), dpr=Math.min(2,devicePixelRatio||1), W=Math.max(40,r.width), H=Math.max(40,r.height); cv.width=W*dpr|0; cv.height=H*dpr|0;
  const c=cv.getContext('2d'); c.setTransform(dpr,0,0,dpr,0,0); c.clearRect(0,0,W,H);
  let mx=0; for(const d of pts) if(d.v>mx) mx=d.v; const m=o.max||cmNice(mx), L=54, B=20, T=8, w=W-L-10, h=H-T-B, n=pts.length, X=i=>L+(n<2?w/2:i*w/(n-1)), Y=v=>T+h-(m?Math.max(0,v)/m*h:0);
  c.font='700 10.5px Archivo,sans-serif'; c.textBaseline='middle'; c.textAlign='right';
  for(let i=0;i<=2;i++){ const y=Math.round(T+h-h*i/2)+.5; c.strokeStyle=i?'rgba(246,239,226,.08)':'rgba(246,239,226,.22)'; c.lineWidth=1; c.beginPath(); c.moveTo(L,y); c.lineTo(W-6,y); c.stroke(); c.fillStyle='rgba(246,239,226,.55)'; c.fillText(o.fmt(m*i/2),L-6,y); }
  c.strokeStyle='rgba(246,239,226,.09)'; for(let i=1;i<n;i++) if(pts[i].sid!==pts[i-1].sid){ const x=Math.round((X(i-1)+X(i))/2)+.5; c.beginPath(); c.moveTo(x,T); c.lineTo(x,T+h); c.stroke(); }
  c.strokeStyle='#ffc23d'; c.lineWidth=2; c.lineJoin='round'; c.beginPath(); pts.forEach((d,i)=>{ const x=X(i), y=Y(d.v); if(!i) c.moveTo(x,y); else { c.lineTo(x,Y(pts[i-1].v)); c.lineTo(x,y); } }); c.stroke();
  if(n===1){ c.fillStyle='#ffc23d'; c.beginPath(); c.arc(X(0),Y(pts[0].v),3,0,7); c.fill(); }
  c.fillStyle='#ff5a5a'; for(let i=1;i<n;i++) if(pts[i].bad){ c.beginPath(); c.arc(X(i),Y(pts[i].v),4.5,0,7); c.fill(); }
  c.fillStyle='rgba(246,239,226,.55)'; c.textBaseline='top'; c.textAlign='left'; c.fillText(cmWhen(pts[0].t),L,T+h+5); if(n>1){ c.textAlign='right'; c.fillText(cmWhen(pts[n-1].t),W-6,T+h+5); }
  cv._cm={pick:x=>pts[clamp(Math.round(n<2?0:(x-L)/(w/(n-1))),0,n-1)]}; }
// ---- the Losses tab: everyone's, newest first ----
function cmDashLosses(){ const D=CM.dash, all=!!CM.lossAll, L=[]; for(const p of D.P.values()) for(const f of p.flags||[]) if(all||CMSEV[f.sev]>=2) L.push(Object.assign({p},f)); L.sort((a,b)=>b.t-a.t); CM.lossL=L;
  $('cmSub').innerHTML=`Showing: <b class="cmbsel">◀ ${all?'everything, including saves people loaded on purpose':'possible losses (red and orange)'} ▶</b> · pick one to open that player's page.`;
  let h='<table class="cmtab cmloss"><tr><th>When</th><th>Player</th><th>What happened</th><th>Seen by</th></tr>';
  L.forEach((f,i)=>{ h+=`<tr data-i="${i}" class="sev-${f.sev}"><td>${cmWhen(f.t,1)}</td><td><b>${cmEsc(f.p.name||'(no name yet)')}</b></td><td><b>${cmEsc(f.title)}</b> · ${cmEsc(f.what)}<small>${cmEsc(f.why)}</small></td><td>${f.src==='game'?'The game':'Records'}${f.give.length&&cmGiven(f.p,f.give)?'<small>'+cmGiven(f.p,f.give)+'</small>':''}</td></tr>`; });
  h+='</table>'; if(!L.length) h+='<p class="cmnone">'+(all?'Nothing yet.':'No possible losses: nobody has lost rank or money in a way the records can see.')+'</p>';
  $('cmL').innerHTML=h; cmHL(false); $('cmK').innerHTML=cmHint([['D-pad','↑/↓','pick'],['A','Enter','open player'],['D-pad','←/→','show'],['Y','R','refresh'],['LB','Tab','tabs'],['B','Esc','back']]); }
// ---- the Advanced tab: everything added up, many ways ----
function cmAdvCalc(D){ if(D.adv) return D.adv; const P=[...D.P.values()], S=[...D.S.values()], now=Date.now(), today=cmDay(now), DAY=864e5, of=4+stMain().length, A={};
  A.newWk=P.filter(p=>now-p.first<7*DAY).length; A.ret=P.filter(p=>p.days.size>1).length;
  const r1=P.filter(p=>cmDay(p.first)<today), r7=P.filter(p=>now-p.first>=7*DAY);
  A.d1=r1.length?Math.round(100*r1.filter(p=>[...p.days].some(d=>d>cmDay(p.first))).length/r1.length):null;
  A.d7=r7.length?Math.round(100*r7.filter(p=>[...p.days].some(d=>d>=cmDay(p.first)+7*DAY-36e5)).length/r7.length):null;
  const vs=S.filter(s=>s.act>=20).map(s=>s.act).sort((a,b)=>a-b); A.med=vs.length?vs[vs.length>>1]:0; A.long=vs.length?vs[vs.length-1]:0;
  A.act=P.reduce((a,p)=>a+p.act,0); A.afk=P.reduce((a,p)=>a+p.afk,0); A.earn=P.reduce((a,p)=>a+p.earn,0); A.spend=P.reduce((a,p)=>a+p.spend,0);
  A.pad=P.filter(p=>p.input==='pad').length; A.sign=P.filter(p=>p.signed).length; A.loss=P.reduce((a,p)=>a+p.prob,0);
  const d30=f=>{ const o=[]; for(let i=29;i>=0;i--){ const k=cmDay(today-i*DAY+36e5), l=new Date(k).toLocaleDateString('en-CA',{month:'short',day:'numeric'}); o.push(f(k,l)); } return o; };
  A.cNew=d30((k,l)=>{ const v=P.filter(p=>cmDay(p.first)===k).length; return {l,v,tip:l+': '+v+' new'}; });
  A.cRet=d30((k,l)=>{ const v=P.filter(p=>p.days.has(k)&&cmDay(p.first)<k).length; return {l,v,tip:l+': '+v+' came back'}; });
  A.cOn=d30((k,l)=>{ const d=D.mdd.get(k), v=d?d.online/3600:0; return {l,v,tip:l+': '+cmDur(v*3600)+' online'}; });
  A.cSt=d30((k,l)=>{ const d=D.mdd.get(k), v=d?d.story/3600:0; return {l,v,tip:l+': '+cmDur(v*3600)+' in story mode'}; });
  const VB=[[0,60,'<1m'],[60,300,'1–5m'],[300,900,'5–15m'],[900,1800,'15–30m'],[1800,3600,'30–60m'],[3600,7200,'1–2h'],[7200,1e9,'2h+']];
  A.cLen=VB.map(b=>{ const v=S.filter(s=>s.act>=b[0]&&s.act<b[1]).length; return {l:b[2],v,tip:b[2]+': '+v+' visit'+(v===1?'':'s')}; });
  const DN=['Sun','Mon','Tue','Wed','Thu','Fri','Sat']; A.cDow=[1,2,3,4,5,6,0].map(i=>({l:DN[i],v:D.dow[i]/3600,tip:DN[i]+': '+cmDur(D.dow[i])}));
  const pct=p=>{ const n=cmProgN(p.prog); return n<0?-1:Math.floor(100*Math.min(n,of)/of); }, PB=[[0,0,'0%'],[1,9,'1–9%'],[10,24,'10–24%'],[25,49,'25–49%'],[50,74,'50–74%'],[75,99,'75–99%'],[100,100,'100%']];
  A.cPct=PB.map(b=>{ const v=P.filter(p=>{ const q=pct(p); return q>=b[0]&&q<=b[1]; }).length; return {l:b[2],v,tip:'Story '+b[2]+': '+v+' player'+(v===1?'':'s')}; });
  const MB=[[0,9999,'<$10K'],[1e4,49999,'$10–50K'],[5e4,99999,'$50–100K'],[1e5,499999,'$100–500K'],[5e5,999999,'$0.5–1M'],[1e6,4999999,'$1–5M'],[5e6,1e15,'$5M+']];
  A.cCash=MB.map(b=>{ const v=P.filter(p=>p.ocash>=b[0]&&p.ocash<=b[1]).length; return {l:b[2],v,tip:'Online '+b[2]+': '+v+' player'+(v===1?'':'s')}; });
  const grp=(L,key)=>{ const m=new Map(); for(const x of L){ const k=key(x); if(!k) continue; let g=m.get(k); if(!g){ g={k,pl:new Set(),act:0,n:0}; m.set(k,g); } g.pl.add(x.pid); g.act+=x.act||0; g.n++; } return [...m.values()]; };
  A.devs=grp(S,s=>s.dev).sort((a,b)=>b.act-a.act); A.inps=grp(S,s=>cmInput(s.input)).sort((a,b)=>b.act-a.act);
  A.vers=[...D.vers.entries()].map(([k,V])=>({k,pl:V.pl.size,n:V.n,t:V.t})).sort((a,b)=>b.t-a.t);
  A.topAct=P.slice().sort((a,b)=>b.act-a.act).slice(0,10); A.topVis=P.slice().sort((a,b)=>b.sess-a.sess).slice(0,10); A.topEarn=P.filter(p=>p.earn>0).sort((a,b)=>b.earn-a.earn).slice(0,10);
  const why=new Map(), big=[]; for(const p of P) for(const x of p.money){ let g=why.get(x.why); if(!g){ g={k:x.why,in:0,out:0,n:0}; why.set(x.why,g); } if(x.d>0) g.in+=x.d; else g.out-=x.d; g.n++; big.push(Object.assign({p},x)); }
  A.spendOn=[...why.values()].filter(g=>g.out>0).sort((a,b)=>b.out-a.out).slice(0,15); A.earnFrom=[...why.values()].filter(g=>g.in>0).sort((a,b)=>b.in-a.in).slice(0,15);
  A.big=big.sort((a,b)=>Math.abs(b.d)-Math.abs(a.d)).slice(0,15);
  A.kinds=[...D.kinds.entries()].sort((a,b)=>b[1]-a[1]);
  const G=CM.gifts||[]; A.gifts=G.length; A.giftsGot=G.filter(g=>{ for(const p of P) if(p.got.has(g.$id)) return true; return false; }).length;
  return D.adv=A; }
function cmDashAdv(){ const D=CM.dash, A=cmAdvCalc(D), P=D.P.size||1, pc=(a,b)=>b?Math.round(100*a/b)+'%':'—';
  const tile=(v,l,s)=>`<div class="cmtile"><b>${v}</b><span>${l}</span>${s?`<small>${s}</small>`:''}</div>`, tm=A.act+A.afk, md=D.md, mt=md.online+md.story;
  let h='<div class="cmtiles">'+tile(cmN(A.newWk),'New this week','first opened the game in the last 7 days')+tile(pc(A.ret,P),'Came back','played on more than one day')
    +tile(A.d1==null?'—':A.d1+'%','Came back after day 1','of players first seen before today')+tile(A.d7==null?'—':A.d7+'%','Still playing a week later','played 7+ days after their first')
    +tile((D.S.size/P).toFixed(1),'Visits per player','on average')+tile(cmDur(A.med),'Typical visit','the middle one, active time')+tile(cmDur(A.long),'Longest visit','active time')
    +tile(pc(A.afk,tm),'Time AFK','of all time with the game open')+tile(pc(md.online,mt),'Online','of time spent playing (story is the rest)')
    +tile(pc(A.pad,P),'Controller','players who mostly use one')+tile(pc(A.sign,P),'Accounts','players signed in')
    +tile(cmShort(A.earn),'Money earned','all players, from this update on')+tile(cmShort(A.spend),'Money spent','all players, from this update on')
    +tile(cmN(A.loss),'Possible losses','red and orange, see Losses')+tile(cmN(A.gifts),'Gifts sent',cmN(A.giftsGot)+' received')+'</div>';
  const CH=[['cma0','New players per day','The last 30 days',A.cNew,6,v=>cmN(Math.round(v))],['cma1','Players coming back','Players each day who had played before',A.cRet,6,v=>cmN(Math.round(v))],
    ['cma2','Online hours per day','Active time online',A.cOn,6,v=>(v<10?v.toFixed(1):Math.round(v))+' h'],['cma3','Story hours per day','Active time in story mode',A.cSt,6,v=>(v<10?v.toFixed(1):Math.round(v))+' h'],
    ['cma4','How long visits last','Visits by active time',A.cLen,0,v=>cmN(Math.round(v))],['cma5','Day of the week','Hours played on each day',A.cDow,0,v=>(v<10?v.toFixed(1):Math.round(v))+' h'],
    ['cma6','How far into the story','Players by how much of the story they\'ve done',A.cPct,0,v=>cmN(Math.round(v))],['cma7','Online money','Players by the money their online character has',A.cCash,0,v=>cmN(Math.round(v))]];
  h+='<div class="cmcharts">'+CH.map(c=>`<div class="cmchart"><h4>${c[1]}</h4><p>${c[2]}</p><canvas id="${c[0]}"></canvas></div>`).join('')+'</div>';
  const tb=(title,sub,head,rows)=>rows.length?`<div class="cmblk"><h3>${title}</h3>${sub?`<p class="cmgsub">${sub}</p>`:''}<div class="cmwide"><table class="cmtab"><tr>${head.map(x=>`<th${x[1]?' class="n"':''}>${x[0]}</th>`).join('')}</tr>${rows.map(r=>'<tr>'+r.map((v,i)=>`<td${head[i][1]?' class="n"':''}>${v}</td>`).join('')+'</tr>').join('')}</table></div></div>`:'';
  const nm=p=>'<b>'+cmEsc(p.name||'(no name yet)')+'</b>';
  h+='<div class="cmcols">'+tb('Most time played','',[['Player'],['Active',1],['Visits',1]],A.topAct.map(p=>[nm(p),cmDur(p.act),p.sess]))
    +tb('Most visits','',[['Player'],['Visits',1],['Days',1]],A.topVis.map(p=>[nm(p),p.sess,p.days.size]))
    +tb('Most money earned','From this update on.',[['Player'],['Earned',1],['Spent',1]],A.topEarn.map(p=>[nm(p),money(p.earn),money(p.spend)]))+'</div>';
  h+='<div class="cmcols">'+tb('Where the big money goes','Changes of $10,000 or more (or a quarter of what someone had), by what was going on.',[['What'],['Spent',1],['Times',1]],A.spendOn.map(g=>[cmEsc(g.k),money(g.out),g.n]))
    +tb('Where the big money comes from','',[['What'],['Earned',1],['Times',1]],A.earnFrom.map(g=>[cmEsc(g.k),money(g.in),g.n]))+'</div>';
  h+=tb('Biggest single money changes','',[['When'],['Player'],['Mode'],['Change',1],['What']],A.big.map(x=>[cmWhen(x.t,1),nm(x.p),x.m==='o'?'Online':'Story',`<span class="${x.d<0?'cmdn':'cmup'}">${x.d<0?'−':'+'}${money(Math.abs(x.d))}</span>`,cmEsc(x.why)]));
  h+='<div class="cmcols">'+tb('Devices','',[['Device'],['Players',1],['Active',1]],A.devs.slice(0,12).map(g=>[cmEsc(g.k),g.pl.size,cmDur(g.act)]))
    +tb('Controls','',[['Plays with'],['Players',1],['Active',1]],A.inps.map(g=>[cmEsc(g.k),g.pl.size,cmDur(g.act)]))+'</div>';
  h+='<div class="cmcols">'+tb('Game versions','Which copy of the game each player had open. An old one means their browser kept an old copy.',[['Version'],['Players',1],['Records',1],['Last seen']],A.vers.slice(0,12).map(v=>[cmEsc(v.k),v.pl,cmN(v.n),cmWhen(v.t,1)]))
    +tb('Records by kind','',[['Kind'],['Records',1]],A.kinds.map(k=>[cmEsc(k[0]),cmN(k[1])]))+'</div>';
  $('cmL').innerHTML=h; $('cmSub').textContent='Everything added up. Money numbers start with this update; play time goes back to the start.';
  $('cmK').innerHTML=cmHint([['D-pad','↑/↓','scroll'],['LB','Tab','tabs'],['Y','R','refresh'],['B','Esc','back']]);
  for(const c of CH) cmBars($(c[0]),c[3],{lab:c[4]||0,fmt:c[5]}); }
// ---- the Combat tab: kills, deaths and arrests, everyone's ----
function cmKdCalc(D){ if(D.kdc) return D.kdc; const P=[...D.P.values()], today=cmDay(Date.now()), DAY=864e5, A={o:cmKdBlank(),s:cmKdBlank(),pv:[],tot:{pk:0,pd:0,nk:0,nd:0,ba:0,sk:0,sd:0,sa:0}};
  for(const p of P){ cmKdAdd(A.o,p.kd.o); cmKdAdd(A.s,p.kd.s); for(const k in A.tot) A.tot[k]+=p.kt[k]||0; for(const x of p.pvp) A.pv.push({t:x.t,v:p,by:x.by||'?',w:x.w,m:x.m}); }
  A.all=cmKdAdd(cmKdAdd(cmKdBlank(),A.o),A.s); A.pv.sort((a,b)=>b.t-a.t);
  const day=new Map(), pvd=new Map(); for(const s of D.S.values()){ if(!s.kdt) continue; const k=cmDay(s.kdt), v=cmKdKD(s); let g=day.get(k); if(!g){ g={k:0,d:0}; day.set(k,g); } g.k+=v[0]; g.d+=v[1]; }
  for(const x of A.pv){ const k=cmDay(x.t); pvd.set(k,(pvd.get(k)||0)+1); }
  const d30=f=>{ const o=[]; for(let i=29;i>=0;i--){ const k=cmDay(today-i*DAY+36e5), l=new Date(k).toLocaleDateString('en-CA',{month:'short',day:'numeric'}); o.push(f(k,l)); } return o; }, pl=(v,w)=>cmN(v)+' '+w+(v===1?'':'s');
  A.cK=d30((k,l)=>{ const g=day.get(k), v=g?g.k:0; return {l,v,tip:l+': '+pl(v,'kill')}; });
  A.cD=d30((k,l)=>{ const g=day.get(k), v=g?g.d:0; return {l,v,tip:l+': '+pl(v,'death')}; });
  A.cX=d30((k,l)=>{ const v=pvd.get(k)||0; return {l,v,tip:l+': '+pl(v,'player kill')}; });
  return D.kdc=A; }
function cmDashKd(){ const D=CM.dash, A=cmKdCalc(D), T=A.tot, P=[...D.P.values()], nm=p=>'<b>'+cmEsc(p.name||'(no name yet)')+'</b>';
  const tile=(v,l,s)=>`<div class="cmtile"><b>${v}</b><span>${l}</span>${s?`<small>${s}</small>`:''}</div>`, kills=T.pk+T.nk+T.sk, deaths=T.pd+T.nd+T.sd;
  const dc=Object.keys(CMKC).sort((a,b)=>(A.all.D[b]||0)-(A.all.D[a]||0))[0], W=Object.entries(A.all.W).sort((a,b)=>b[1]-a[1]), tw=W[0];
  let h='<div class="cmtiles">'+tile(cmN(kills),'Kills','everyone, online and story')+tile(cmN(T.nk+T.sk),'NPC kills','people, cops and gangs')+tile(cmN(T.pk),'Player kills','online: one player taking out another')
    +tile(cmN(deaths),'Deaths','arrests left out')+tile(cmN(T.nd+T.sd),'Other deaths','not another player: cops, crashes, falls...')+tile(cmN(T.ba+T.sa),'Arrests','online and story')
    +tile(cmKdr(kills,deaths),'Kills per death','everyone together')+tile(A.all.D[dc]?cmEsc(CMKC[dc]):'—','Deadliest','what takes players down the most')+tile(tw?cmEsc(cmWName(tw[0])):'—','Top weapon',tw?cmN(tw[1])+' kills':'')+'</div>';
  const CH=[['cmk0','Kills per day','Everyone, the last 30 days',A.cK],['cmk1','Deaths per day','Arrests left out',A.cD],['cmk2','Player kills per day','Online: one player taking out another',A.cX]];
  h+='<div class="cmcharts">'+CH.map(c=>`<div class="cmchart"><h4>${c[1]}</h4><p>${c[2]}</p><canvas id="${c[0]}"></canvas></div>`).join('')+'</div>';
  const two=(title,lab,ko,ks)=>{ const ks0=Object.keys(lab), mx=Math.max(1,...ks0.map(k=>(ko[k]||0)+(ks[k]||0)));
    return cmTable(title,'',[[''],['Online',1],['Story',1],['']],ks0.map(k=>[lab[k],ko[k]?cmN(ko[k]):'—',ks[k]?cmN(ks[k]):'—',cmHb((ko[k]||0)+(ks[k]||0),mx)])); };
  h+='<div class="cmcols">'+two('What gets taken down',CMKK,A.o.K,A.s.K)+two('What takes players down',CMKC,A.o.D,A.s.D)
    +cmTable('Weapons','',[['Weapon'],['Kills',1],['']],W.slice(0,14).map(w=>[cmEsc(cmWName(w[0])),cmN(w[1]),cmHb(w[1],tw?tw[1]:1)]))+'</div>';
  const byK=P.filter(p=>p.kills>0).sort((a,b)=>b.kills-a.kills).slice(0,10), byD=P.filter(p=>p.deaths>0).sort((a,b)=>b.deaths-a.deaths).slice(0,10), r=p=>p.kt.pk/Math.max(1,p.kt.pd);
  const byR=P.filter(p=>p.kt.pk+p.kt.pd>=5).sort((a,b)=>r(b)-r(a)||b.kt.pk-a.kt.pk).slice(0,10), byA=P.filter(p=>p.kt.ba+p.kt.sa>0).sort((a,b)=>(b.kt.ba+b.kt.sa)-(a.kt.ba+a.kt.sa)).slice(0,10);
  h+='<div class="cmcols">'+cmTable('Most kills','',[['Player'],['NPCs online',1],['Players',1],['Story',1],['Total',1]],byK.map(p=>[nm(p),cmN(p.kt.nk),cmN(p.kt.pk),cmN(p.kt.sk),cmN(p.kills)]))
    +cmTable('Most deaths','Arrests left out.',[['Player'],['By players',1],['Other online',1],['Story',1],['Total',1]],byD.map(p=>[nm(p),cmN(p.kt.pd),cmN(p.kt.nd),cmN(p.kt.sd),cmN(p.deaths)]))+'</div>'
    +'<div class="cmcols">'+cmTable('Best online K/D','Player kills for each player death. Players with at least 5 of the two together.',[['Player'],['Kills',1],['Deaths',1],['K/D',1]],byR.map(p=>[nm(p),cmN(p.kt.pk),cmN(p.kt.pd),cmKdr(p.kt.pk,p.kt.pd)]));
  const riv=new Map(); for(const x of A.pv){ const k=x.by+'\u0001'+(x.v.name||'(no name yet)'); riv.set(k,(riv.get(k)||0)+1); }
  const RV=[...riv.entries()].sort((a,b)=>b[1]-a[1]).slice(0,15);
  h+=cmTable('Rivalries','Who took out whom the most.',[['Player'],['Took out'],['Times',1]],RV.map(e=>{ const q=e[0].split('\u0001'); return ['<b>'+cmEsc(q[0])+'</b>',cmEsc(q[1]),e[1]]; }))
    +cmTable('Most arrested','',[['Player'],['Online',1],['Story',1]],byA.map(p=>[nm(p),cmN(p.kt.ba),cmN(p.kt.sa)]))+'</div>';
  h+=cmTable('Latest player kills','',[['When'],['Player'],['Took out'],['Weapon'],['Mode']],A.pv.slice(0,30).map(x=>[cmWhen(x.t,1),'<b>'+cmEsc(x.by)+'</b>',cmEsc(x.v.name||'(no name yet)'),x.w?cmEsc(cmWName(x.w)):'—',x.m==='o'?'Online':'Story']));
  if(!kills&&!deaths&&!A.pv.length) h+='<p class="cmnone">No kills or deaths yet. Games from before this update don\'t send them, so these fill in as people play the new version.</p>';
  $('cmL').innerHTML=h; $('cmSub').textContent='Kills, deaths and arrests. Each player\'s totals go as far back as their game counted; the rest starts with this update.';
  $('cmK').innerHTML=cmHint([['D-pad','↑/↓','scroll'],['LB','Tab','tabs'],['Y','R','refresh'],['B','Esc','back']]);
  for(const c of CH) cmBars($(c[0]),c[3],{lab:6,fmt:v=>cmN(Math.round(v))}); }
// ---- the Records tab: every record, raw, newest first ----
const CMRK=['all','start','enter','beat','end','money','drop','kd','pvp','gift','name','signin','link'];
function cmDashRecs(){ const D=CM.dash; CM.rki=clamp(CM.rki|0,0,CMRK.length-1); const k=CMRK[CM.rki], L=[]; for(const p of D.P.values()) for(const r of p.recs) if(k==='all'||r.k===k) L.push([p,r]); L.sort((a,b)=>b[1].t-a[1].t);
  const of=4+stMain().length, sh=L.slice(0,400);
  $('cmSub').innerHTML=`Kind: <b class="cmbsel">◀ ${k==='all'?'every kind':k} ▶</b> · ${cmN(L.length)} records, newest first${L.length>400?' (the newest 400 shown)':''}.`;
  let h='<div class="cmwide"><table class="cmtab cmrec"><tr><th>When</th><th>Player</th><th>Kind</th><th>Mode</th><th class="n">Rank · RP</th><th class="n">Online $</th><th class="n">Story $</th><th class="n">Story</th><th>Detail</th><th>Device</th><th>Version</th></tr>';
  for(const [p,r] of sh) h+=`<tr><td>${cmWhen(r.t,1)}</td><td>${cmEsc(p.name||'(no name)')}</td><td>${cmEsc(r.k)}</td><td>${cmEsc(r.m)}</td><td class="n">${r.rk?r.rk+' · '+cmN(r.rp):'—'}</td><td class="n">${r.oc>=0?money(r.oc):'—'}</td><td class="n">${r.sc>=0?money(r.sc):'—'}</td><td class="n">${r.pn>=0?Math.floor(100*Math.min(r.pn,of)/of)+'%':'—'}</td><td>${cmEsc(cmNoteText(r))}</td><td>${cmEsc(r.dev)}</td><td>${cmEsc(r.v)}</td></tr>`;
  h+='</table></div>'; if(!sh.length) h+='<p class="cmnone">No records of this kind.</p>';
  $('cmL').innerHTML=h; $('cmK').innerHTML=cmHint([['D-pad','↑/↓','scroll'],['D-pad','←/→','kind'],['Y','R','refresh'],['LB','Tab','tabs'],['B','Esc','back']]); }
function cmDashSignins(){ const D=CM.dash; let h='<table class="cmtab"><tr><th>When</th><th>Player</th><th>Device</th></tr>';
  D.signins.forEach((s,i)=>{ const p=D.P.get(s.pid); h+=`<tr data-i="${i}"><td>${cmWhen(s.t,1)}</td><td><b>${cmEsc(p&&p.name||'(no name yet)')}</b></td><td>${cmEsc(s.dev)}</td></tr>`; });
  h+='</table>'; if(!D.signins.length) h+='<p class="cmnone">Nobody has signed in yet.</p>'; $('cmL').innerHTML=h; cmHL(false);
  $('cmSub').textContent='Every time someone signed in with an account. Only the sign-in is recorded, never the email.'; $('cmK').innerHTML=cmHint([['D-pad','↑/↓','pick'],['Y','R','refresh'],['LB','Tab','tabs'],['B','Esc','back']]); }
function cmDashIdeas(){ const L=cmIdeasShown(); CM.iL=L; const by=!!CM.by;
  $('cmSub').textContent=(CM.ideasErr==='deny'||!cmUser()?'Sign in with the owner\'s account to tick off and delete. ':'')+(by?'Open ones first, newest at the top, with who wrote each one.':CM.ideas?'(Authors show once you\'re signed in with the owner\'s account.)':'');
  $('cmL').innerHTML=cmIdeaRows(L,true,false); cmHL(false); $('cmK').innerHTML=cmHint([['D-pad','↑/↓','pick'],['A','Enter','tick / untick'],['X','Delete','delete'],['Y','R','refresh'],['LB','Tab','tabs'],['B','Esc','back']]); }
function cmDashScores(){ const S=CM.os, bs=[...new Set((S||[]).map(r=>r.board))].sort(); CM.osb=bs; CM.osi=clamp(CM.osi|0,0,Math.max(0,bs.length-1)); const b=bs[CM.osi], L=(S||[]).filter(r=>r.board===b); CM.osL=L;
  $('cmSub').innerHTML=S?(bs.length?`Board: <b class="cmbsel">◀ ${cmEsc(b)} ▶</b> · every score sent to it, highest first. Delete the ones that look made up.`:'No scores yet.'):'Loading…';
  let h='<table class="cmtab"><tr><th class="n">#</th><th>Player</th><th class="n">Score</th><th>Extra</th><th>When</th><th>Player id</th><th></th></tr>';
  L.forEach((r,i)=>{ const arm=CM.arm==='sc:'+r.$id; h+=`<tr data-i="${i}"><td class="n">${i+1}</td><td><b>${cmEsc(r.name)}</b></td><td class="n">${cmN(r.score)}</td><td>${cmEsc(r.meta||'')}</td><td>${cmWhen(+r.t,1)}</td><td class="cmpid">${cmEsc(r.pid)}</td><td><span class="cmacts"><button tabindex="-1" data-a="x" class="${arm?'arm':''}">${arm?'Sure?':'Delete'}</button></span></td></tr>`; });
  $('cmL').innerHTML=h+'</table>'; cmHL(false); $('cmK').innerHTML=cmHint([['D-pad','↑/↓','pick'],['D-pad','←/→','board'],['X','Delete','delete'],['Y','R','refresh'],['LB','Tab','tabs'],['B','Esc','back']]); }
async function cmScoreDel(r){ if(CM.arm!=='sc:'+r.$id){ CM.arm='sc:'+r.$id; cmMsg('Delete this score? Press delete again.'); cmRender(); return; } CM.arm='';
  try{ await cmRun(D=>D.deleteRow({databaseId:CMDB,tableId:'scores',rowId:r.$id})); CM.os=CM.os.filter(x=>x.$id!==r.$id); for(const k in CM.lb) CM.lb[k].t=0; cmMsg('Deleted.'); cmOk(); }
  catch(e){ cmMsg(e.cm==='deny'?"Only the owner's account can do that.":"Couldn't delete it. Try again.",true); cmBad(); } cmRender(); }
function cmDashAct(k){ const t=CM.dtab;
  if(k==='y'){ cmForce(); CM.dash=null; CM.os=null; CM.ideasT=0; cmDashLoad(true); return; }
  if(t===1&&!CM.dp){ if(k==='a'||k==='click'){ const p=CM.pl&&CM.pl[CM.sel]; if(p){ CM.dsb=$('cmL').scrollTop; CM.dp=p.pid; cmOk(); cmRender(); $('cmL').scrollTop=0; } }
    else if(k==='l'||k==='r'){ const S=CMDS.filter(c=>!c[2]), i=S.findIndex(c=>c[0]===CM.dsort), n=S[(i+(k==='r'?1:-1)+S.length)%S.length]; CM.dsort=n[0]; CM.ddir=n[0]==='name'?1:-1; cmSel(); cmRender(); }
    else if(k==='x'||k==='x2'||k==='sp'){ CM.ddir=-CM.ddir; cmSel(); cmRender(); } return; }
  if(t===1&&CM.dp){ if(k==='back') cmBack(); else if(k==='a'||k==='click'){ const f=CM.pacts&&CM.pacts[CM.sel]; if(f) f(); } return; }
  if(t===5){ if(k==='l'||k==='r'){ CM.lossAll=!CM.lossAll; CM.sel=0; cmSel(); cmRender(); return; }
    if(k==='a'||k==='click'){ const f=CM.lossL&&CM.lossL[CM.sel]; if(f){ CM.dsb=$('cmL').scrollTop; CM.dpFrom=5; CM.dtab=CM.tab=1; CM.dp=f.p.pid; CM.sel=0; CM.arm=''; cmOk(); cmRender(); $('cmL').scrollTop=0; } } return; }
  if(t===8){ if(k==='l'||k==='r'){ CM.rki=((CM.rki|0)+(k==='r'?1:-1)+CMRK.length)%CMRK.length; cmSel(); cmRender(); $('cmL').scrollTop=0; } return; }
  if(t===3){ const x=CM.iL&&CM.iL[CM.sel]; if(!x) return; if(k==='a'||k==='sp') cmIdeaTick(x); else if(k==='x'||k==='x2') cmIdeaDel(x); return; }
  if(t===4){ if(k==='l'||k==='r'){ const n=(CM.osb||[]).length; if(n){ CM.osi=(CM.osi+(k==='r'?1:-1)+n)%n; CM.sel=0; CM.arm=''; cmSel(); cmRender(); } return; }
    const r=CM.osL&&CM.osL[CM.sel]; if(r&&(k==='x'||k==='x2')) cmScoreDel(r); } }
addEventListener('resize',()=>{ if(state==='cm'&&CM.view==='dash'&&(CM.dtab===0||CM.dtab===6||CM.dtab===7||CM.dtab===1&&CM.dp)) cmRender(); });

// ================= buttons on the title and pause screens, and the hooks into the rest of the game =================
{ const ml=$('start').querySelector('.mlist'), pl=$('pause').querySelector('.mlist');
  ml.insertAdjacentHTML('beforeend','<div class="mrow cmrow"><button class="play" id="cmIdeasB">Ideas &amp; bugs</button><button class="play" id="cmLbB">Leaderboards</button><button class="play" id="cmDashB" hidden>Dashboard</button></div><div class="cmwho"><span id="cmWhoT"></span><button class="play cmlink" id="cmChg">Change</button></div>');
  pl.insertAdjacentHTML('beforeend','<div class="mgrp" id="cmPg"><h3>Community</h3><div class="mrow cmrow"><button class="play" id="cmIdeasP">Ideas &amp; bugs</button><button class="play" id="cmLbP">Leaderboards</button><button class="play" id="cmDashP" hidden>Dashboard</button></div></div>');
  $('cmIdeasB').addEventListener('click',()=>{ if(state==='start') cmOpen('ideas','start'); }); $('cmIdeasP').addEventListener('click',()=>{ if(state==='pause') cmOpen('ideas','pause'); });
  $('cmLbB').addEventListener('click',()=>{ if(state==='start'){ CM.lbTab=0; cmOpen('lb','start'); } }); $('cmLbP').addEventListener('click',()=>{ if(state==='pause'){ CM.lbTab=0; cmOpen('lb','pause'); } });
  $('cmDashB').addEventListener('click',()=>{ if(state==='start') cmOpen('dash','start'); }); $('cmDashP').addEventListener('click',()=>{ if(state==='pause') cmOpen('dash','pause'); });
  $('cmChg').addEventListener('click',()=>{ if(state==='start') cmNameOpen('start'); });
  Object.assign(MTIP,{cmIdeasB:'Found a bug, or got an idea? Write it on the board, and see what has been fixed.',cmIdeasP:'Found a bug, or got an idea? Write it on the board, and see what has been fixed.',
    cmLbB:'Online and story leaderboards: rank, money, kills, deaths, how much of the story is done, and time played.',cmLbP:'Online and story leaderboards: rank, money, kills, deaths, how much of the story is done, and time played.',cmDashB:'Owner only: players, play time, losses, kills and deaths, detailed analytics, and the ideas board.',cmDashP:'Owner only: players, play time, losses, kills and deaths, detailed analytics, and the ideas board.',
    cmChg:()=>cmName()?'Change your username.':'Pick the name other players see.'}); }
function cmTitleWho(){ const t=$('cmWhoT'); if(!t) return; const me=CM.me; t.innerHTML=me?'Playing as <b>'+cmEsc(me.n)+'</b>'+(me.clash?' <em class="cmbadn">taken, pick another</em>':''):'No username yet';
  $('cmChg').textContent=me&&!me.clash?'Change':'Pick one'; $('cmDashB').hidden=$('cmDashP').hidden=!CM.own; $('devbtn').hidden=!CM.own||ONL.on; document.body.classList.toggle('hsown',CM.own); }
// the first press of anything that starts play asks for a username first, then carries on with that press
$('start').addEventListener('click',e=>{ const b=e.target.closest('button'); if(!b||CM.pass||b.disabled||state!=='start'||!cmNeedName()||!['play','newgame','loadgame','netbtn1'].includes(b.id)) return;
  e.preventDefault(); e.stopImmediatePropagation(); cmNameOpen('start',()=>{ if(state!=='start') return; CM.pass=true; try{ b.click(); }finally{ CM.pass=false; } },true); },true);
// (an invite link opens the Online screen by itself: that asks too)
{ const on0=openNet; openNet=function(from){ if(from==='start'&&state==='start'&&!CM.pass&&cmNeedName()){ cmNameOpen('start',()=>{ if(state!=='start') return; CM.pass=true; try{ openNet('start'); }finally{ CM.pass=false; } },true); return; } return on0.apply(this,arguments); }; }
// online play uses the username as the player's name (the old name box stays for anyone who hasn't picked one)
{ const nm0=netMyName; netMyName=function(){ return cmName()&&!cmNeedName()?cmName():nm0(); }; }
{ const nn0=netNameNow; netNameNow=function(){ return cmName()&&!cmNeedName()?cmName():nn0(); }; }
{ const nr0=netRender; netRender=function(){ nr0(); if(cmName()&&!cmNeedName()) $('ntNameW').hidden=true; }; }
// the Online screen gets a Leaderboards button
{ const nb0=netBtns; netBtns=function(){ const L=nb0(); if(NET.busy||NET.view!=='main') return L; const it=['Leaderboards',()=>{ CM.lbTab=0; cmOpen('lb','net'); }];
    let w=-1; L.forEach((x,i)=>{ if(x[2]==='With friends') w=i; }); if(w>=0){ it.push('With friends'); L.splice(w+1,0,it); } else if(L.length>1) L.splice(L.length-1,0,it); else L.push(it); return L; }; }
// Settings → Game: the username
{ const G=SETTABS.find(t=>t.n==='Game'); if(G){ const r0=G.rows; G.rows=()=>{ const R=r0(), i=R.findIndex(r=>r.g==='Start over'), row=[{g:'You'},{t:'Username',a(){ cmNameOpen('set'); return ''; },v:()=>cmName()||'Not picked yet',d:'The name other players, the leaderboards and the ideas board see. Your username, play time and rank are shared with the game\'s maker. If they ever look at your game to help with a bug, a notice on your screen says so.'}];
    if(i<0) R.push(...row); else R.splice(i,0,...row); return R; }; } }
// ---- the owner: signed in with one of the owners' accounts, checked with the tables themselves (only those accounts can read who wrote each idea) ----
async function cmOwnerCheck(){ if(!cmUser()){ cmOwnerSet(false); return; } const D=await cmD().catch(()=>null); if(!D) return;
  try{ await D.listRows({databaseId:CMDB,tableId:'ideaby',queries:[CMQ.lim(1)]}); cmOwnerSet(true); }catch(e){ if(cmKind(e)==='deny') cmOwnerSet(false); } }
function cmOwnerSet(on){ on=!!on; if(CM.own===on) return; CM.own=on;
  if(on){ ONL.devOk=true; if(devWas&&!DEV.on) DEV.on=true; devWas=false; } else { CM.dash=null; if(state==='cm'&&CM.view==='dash') cmClose(); if(state==='dev') closeDev(); devLock(); } cmTitleWho(); }
// dev mode belongs to the owners' accounts (the Dev menu in story mode, Dev mode online): on by itself, nothing to type, never there for anyone else
{ const dl0=devLock; devLock=function(){ if(CM.own) return; return dl0.apply(this,arguments); }; }
if(window.HSCloud&&HSCloud.signOut){ const so0=HSCloud.signOut; HSCloud.signOut=async function(){ const r=await so0.apply(this,arguments); cmOwnerSet(false); return r; }; }
{ const sp0=setPause; setPause=function(on){ sp0(on); if(on) cmTitleWho(); }; }
{ const lo0=onlExit; onlExit=function(){ cmAllScores(true); cmFlush(); return lo0.apply(this,arguments); }; }
// signing in: a sign-in record (never the email), and the username follows the account
if(window.HSCloud&&HSCloud.verify){ const v0=HSCloud.verify; HSCloud.verify=async function(code){ const u=await v0.call(this,code); let old=''; try{ old=await cmAcctLink(); }catch(e){} cmEv('signin',{note:old?'from:'+old:''}); cmFlush(); cmOwnerCheck(); return u; }; }
if(ONL.signP) ONL.signP.then(async u=>{ if(!u) return; try{ const old=await cmAcctLink(); if(old) cmEv('link',{note:'from:'+old}); }catch(e){} cmOwnerCheck(); setTimeout(budStart,100); }).catch(()=>{});
// for the arcade games (and anything else that wants a leaderboard)
window.HSCOM={ready:CM.readyP,name:()=>cmName(),online:()=>CM.net==='ok',lbSubmit:cmSubmit,lbTop:cmTopSafe,openBoard:cmOpenBoard};
cmTitleWho();
setTimeout(()=>{ cmAllScores(true); cmProbe(); if(CMMOCK) cmOwnerCheck(); },CMMOCK?300:1500);
