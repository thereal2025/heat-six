// Heat Six online: the connection between players (window.HSNet).
// Players' browsers talk straight to each other over WebRTC, using PeerJS. One player hosts, everyone else connects to
// the host, and the host passes each message on, so everyone hears everyone. The free PeerJS server only introduces
// the players to each other: no game data goes through it. The game itself (index.html) decides what the messages mean.
(function(){
  'use strict';
  const LIB='https://cdn.jsdelivr.net/npm/peerjs@1.5.5/dist/peerjs.min.js';
  const PRE='heatsix-', PROTO=1, MAX=8, ABC='ABCDEFGHJKMNPQRSTUVWXYZ23456789', HOST=1;
  let lib=null, hbT=0;
  function load(){
    if(lib) return lib;
    lib=new Promise((res,rej)=>{ if(window.Peer) return res(window.Peer);
      const s=document.createElement('script'); s.src=LIB; s.async=true;
      s.onload=()=>window.Peer?res(window.Peer):rej({type:'nolib'});
      s.onerror=()=>{ lib=null; rej({type:'nolib'}); };
      document.head.appendChild(s); });
    return lib;
  }
  const N={ on:false, host:false, me:0, code:'', peer:null, hc:null, conns:new Map(), roster:new Map(), last:new Map(), handlers:[], nextId:2 };
  const emit=ev=>{ for(const f of N.handlers) try{ f(ev); }catch(e){ console.error(e); } };
  const newCode=()=>{ let s=''; for(let i=0;i<4;i++) s+=ABC[Math.random()*ABC.length|0]; return s; };
  const clean=n=>String(n||'').replace(/[<>&"'`\u0000-\u001f]/g,'').trim().slice(0,16)||'Player';
  function freeCol(){ const used=new Set([...N.roster.values()].map(p=>p.col)); for(let i=0;i<MAX;i++) if(!used.has(i)) return i; return 0; }
  function why(e){ const t=e&&e.type;
    if(t==='nolib') return "Couldn't load the online system. Check your internet, then try again. (Online play works on the Heat Six website.)";
    if(t==='peer-unavailable') return 'No game with that code right now. Check the code, or ask your friend to host again.';
    if(t==='deny') return e.why==='full'?'That game is full (8 players).':'That game is running a different version. Both of you: refresh the page, then try again.';
    if(t==='timeout') return "Couldn't connect. Some networks (school or work Wi-Fi) block online play: try another network, or a phone hotspot.";
    if(t==='closed') return 'The host closed the connection.';
    if(t==='browser-incompatible') return "This browser can't do online play. Try Chrome or Edge.";
    if(t==='network'||t==='server-error'||t==='socket-error'||t==='socket-closed') return "Couldn't reach the online server. Check your internet, then try again.";
    return 'Something went wrong'+(t?' ('+t+')':'')+'. Try again.'; }
  // a Peer that's connected to the PeerJS server (id: ours to pick when hosting, random when joining)
  function open(Peer,id){ return new Promise((res,rej)=>{
    let p; try{ p=id?new Peer(id,{debug:0}):new Peer({debug:0}); }catch(e){ rej({type:'browser-incompatible'}); return; }
    let done=false; const to=setTimeout(()=>fin(null,{type:'timeout'}),15000);
    function fin(ok,err){ if(done) return; done=true; clearTimeout(to); if(ok) res(p); else { try{ p.destroy(); }catch(e){} rej(err); } }
    p.on('open',()=>fin(true)); p.on('error',e=>fin(null,e)); }); }
  function keepUp(p){ p.on('disconnected',()=>{ if(N.peer===p&&!p.destroyed) setTimeout(()=>{ try{ if(!p.destroyed) p.reconnect(); }catch(e){} },1500); }); } // only new joins need the server
  function heartbeat(){ clearInterval(hbT); hbT=setInterval(()=>{ if(!N.on) return; const now=Date.now();
    if(N.host){ bcast({t:'hb'}); for(const [id] of N.conns) if(now-(N.last.get(id)||now)>30000) drop(id); }
    else { raw({t:'hb'}); if(now-(N.last.get(HOST)||now)>30000) end('Lost the connection to the host.'); } },3000); }

  // ---- hosting ----
  async function host(name){
    if(N.on) leave(true);
    const Peer=await load(); let p=null, code='';
    for(let k=0;k<5&&!p;k++){ code=newCode(); try{ p=await open(Peer,PRE+code); }catch(e){ if(!e||e.type!=='unavailable-id') throw e; } }
    if(!p) throw {type:'server-error'};
    Object.assign(N,{on:true,host:true,me:HOST,code,peer:p,hc:null,nextId:2}); N.conns.clear(); N.roster.clear(); N.last.clear();
    N.roster.set(HOST,{id:HOST,name:clean(name),col:0});
    p.on('connection',accept); p.on('call',c=>emit({type:'call',call:c})); p.on('error',e=>{ if(e&&e.type==='peer-unavailable') return; console.warn('HSNet',e&&e.type); }); keepUp(p); heartbeat();
    return code;
  }
  function accept(c){
    c.on('open',()=>{ const md=c.metadata||{};
      if(md.v!==PROTO||N.roster.size>=MAX){ try{ c.send({t:'deny',why:md.v!==PROTO?'version':'full'}); }catch(e){} setTimeout(()=>{ try{ c.close(); }catch(e){} },600); return; }
      const id=N.nextId++, pl={id,name:clean(md.name),col:freeCol()}; c._id=id; N.conns.set(id,c); N.last.set(id,Date.now()); N.roster.set(id,pl);
      try{ c.send({t:'welcome',you:id,code:N.code,roster:[...N.roster.values()]}); }catch(e){}
      bcast({t:'join',p:pl},id); emit({type:'join',p:pl}); });
    c.on('data',m=>{ const id=c._id; if(!id||!m||typeof m!=='object') return; N.last.set(id,Date.now()); if(m.t==='hb') return; m.f=id; route(m,id); });
    c.on('close',()=>drop(c._id)); c.on('error',()=>drop(c._id));
  }
  function route(m,from){ // the host passes a player's message on
    if(m.t==='bye'){ drop(from); return; }
    if(m.h){ emit({type:'msg',m}); return; }                      // for the host only
    if(m.to!=null){ if(m.to===HOST) emit({type:'msg',m}); else { const c=N.conns.get(m.to); if(c&&c.open) try{ c.send(m); }catch(e){} } return; }
    emit({type:'msg',m}); bcast(m,from);                            // for everyone
  }
  function bcast(m,except){ for(const [id,c] of N.conns) if(id!==except&&c.open) try{ c.send(m); }catch(e){} }
  function drop(id){ if(!id||!N.conns.has(id)) return; const c=N.conns.get(id); N.conns.delete(id); N.last.delete(id); try{ c.close(); }catch(e){}
    const pl=N.roster.get(id); N.roster.delete(id); bcast({t:'leave',id}); emit({type:'leave',id,p:pl}); }

  // ---- joining ----
  async function join(code,name){
    if(N.on) leave(true);
    code=String(code||'').toUpperCase().replace(/[^A-Z0-9]/g,'');
    const Peer=await load(), p=await open(Peer,null);
    p.on('call',c=>{ if(N.peer===p) emit({type:'call',call:c}); else try{ c.close(); }catch(e){} }); // voice chat (52-online-social.js) answers these
    return new Promise((res,rej)=>{
      let done=false; const to=setTimeout(()=>fail({type:'timeout'}),20000);
      function fail(e){ if(done) return; done=true; clearTimeout(to); try{ p.destroy(); }catch(_){} rej(e); }
      p.on('error',e=>{ if(!done) fail(e); });
      const c=p.connect(PRE+code,{reliable:true,serialization:'json',metadata:{name:clean(name),v:PROTO}});
      c.on('data',m=>{ if(!m||typeof m!=='object') return;
        if(!done){ if(m.t==='deny') fail({type:'deny',why:m.why});
          else if(m.t==='welcome'){ done=true; clearTimeout(to);
            Object.assign(N,{on:true,host:false,me:m.you,code,peer:p,hc:c}); N.conns.clear(); N.roster.clear(); N.last.clear(); N.last.set(HOST,Date.now());
            for(const pl of m.roster||[]) N.roster.set(pl.id,pl); keepUp(p); heartbeat(); res(code); }
          return; }
        N.last.set(HOST,Date.now());
        if(m.t==='hb') return;
        if(m.t==='join'){ N.roster.set(m.p.id,m.p); emit({type:'join',p:m.p}); return; }
        if(m.t==='leave'){ const pl=N.roster.get(m.id); N.roster.delete(m.id); emit({type:'leave',id:m.id,p:pl}); return; }
        if(m.t==='end'){ end('The host ended the online game.'); return; }
        emit({type:'msg',m}); });
      c.on('close',()=>{ if(!done) fail({type:'closed'}); else if(N.hc===c) end('The host left, so the online game is over.'); });
      c.on('error',()=>{ if(!done) fail({type:'closed'}); });
    });
  }

  // ---- sending (every message carries f, the sender's id) ----
  function raw(m){ m.f=N.me; if(N.hc&&N.hc.open) try{ N.hc.send(m); }catch(e){} }
  function send(m){ if(!N.on) return; if(N.host){ m.f=HOST; bcast(m); } else raw(m); }                          // everyone else
  function to(id,m){ if(!N.on) return; if(id===N.me) return; if(N.host){ m.f=HOST; const c=N.conns.get(id); if(c&&c.open) try{ c.send(m); }catch(e){} } else { m.to=id; raw(m); } }
  function toHost(m){ if(!N.on) return; if(N.host){ m.f=HOST; emit({type:'msg',m}); } else { m.h=1; raw(m); } } // the host's own requests come straight back to it

  function end(why){ if(!N.on) return; const p=N.peer; reset(); try{ p&&p.destroy(); }catch(e){} emit({type:'end',why}); }
  function reset(){ clearInterval(hbT); Object.assign(N,{on:false,host:false,me:0,code:'',peer:null,hc:null}); N.conns.clear(); N.roster.clear(); N.last.clear(); }
  function leave(quiet){ if(!N.on) return; if(N.host) bcast({t:'end'}); else raw({t:'bye'}); const p=N.peer; reset();
    setTimeout(()=>{ try{ p&&p.destroy(); }catch(e){} },300); if(!quiet) emit({type:'end',why:''}); }
  addEventListener('pagehide',()=>{ if(N.on) leave(true); });

  // on: connected · host: we're the host · me: our player id (the host is 1) · roster: id -> {id, name, col}
  // listen(f) gets {type:'msg', m} · {type:'join', p} · {type:'leave', id, p} · {type:'end', why} · {type:'call', call} (a PeerJS media call)
  // peer: our PeerJS Peer while connected (voice chat calls the other players with it; its id is how they're reached)
  window.HSNet={ get on(){ return N.on; }, get host(){ return N.host; }, get me(){ return N.me; }, get code(){ return N.code; }, get peer(){ return N.on?N.peer:null; },
    roster:N.roster, hostGame:host, join, leave:()=>leave(false), send, to, toHost, why, HOST, MAX,
    // a connection of its own, apart from online games (id: ours to pick, or none for a random one)
    async peerNew(id){ const p=await open(await load(),id||null); p.on('disconnected',()=>{ if(!p.destroyed) setTimeout(()=>{ try{ if(!p.destroyed&&p.disconnected) p.reconnect(); }catch(e){} },1500); }); return p; },
    preload(){ load().catch(()=>{}); }, listen(f){ N.handlers.push(f); } };
})();
