// Heat Six online saves (window.HSCloud).
// Players sign in with their email: Appwrite emails them a 6-digit code (Email OTP), and the code opens a session.
// Their save slots are then kept in their own Appwrite account preferences, so they follow them to any computer.
// Each player can only read and write their own account. The shared tables (usernames, the ideas board, leaderboards and
// play-time records, database 'hs') are used by 50-community.js through db() below. The project ID and endpoint below are
// public identifiers (like an address), not secrets. Appwrite only accepts requests from the hostnames added as Web
// platforms in the project (thereal2025.github.io), plus localhost for testing.
(function(){
  'use strict';
  const ENDPOINT='https://tor.cloud.appwrite.io/v1', PROJECT='6b18720000356c88dec6';
  const SDK='https://cdn.jsdelivr.net/npm/appwrite@30.0.0/dist/iife/sdk.js';
  const KEY='hs1', OKEY='hs1o', SLOTS=11; // prefs key the saves live under, and how many slots (0 = autosave, 1-10)
  let A=null, acc=null, me=null, tokenId=null, sentTo='', client=null, tdb=null;

  const ready=new Promise(res=>{
    const s=document.createElement('script'); s.src=SDK; s.async=true;
    s.onload=()=>{ try{ A=window.Appwrite; client=new A.Client().setEndpoint(ENDPOINT).setProject(PROJECT); acc=new A.Account(client); res(true); }catch(e){ res(false); } };
    s.onerror=()=>res(false); document.head.appendChild(s);
  });

  // a plain-English reason for anything that goes wrong
  function why(e){
    const code=e&&e.code, type=(e&&e.type)||'', msg=(e&&e.message)||'';
    if(e&&e.offline) return "Online saves aren't available here. They work on the Heat Six website: thereal2025.github.io/heat-six";
    if(/origin|platform/i.test(type+' '+msg)) return 'Online saves only work on the Heat Six website: thereal2025.github.io/heat-six';
    if(code===429) return 'Too many tries. Wait a few minutes, then try again.';
    if(/email/i.test(msg)&&code===400) return "That doesn't look like an email address.";
    if(type==='user_invalid_token'||(code===401&&tokenId)) return "That code didn't work. Check it, or send yourself a new one.";
    if(type==='user_blocked') return 'This account has been blocked.';
    if(!code) return "Couldn't reach the online saves. Check your internet connection.";
    return 'Something went wrong ('+(msg||code)+').';
  }
  const offline=()=>{ const e=new Error('offline'); e.offline=true; return e; };
  // remembers that this browser is signed in, so signed-out players don't trigger a "who am I?" request on every load
  function hint(v){ try{ if(v===undefined) return localStorage.getItem('heatsix-cloud')==='1'; if(v) localStorage.setItem('heatsix-cloud','1'); else localStorage.removeItem('heatsix-cloud'); }catch(e){} return false; }

  // One thing at a time: the story saves and the online character share the account's preferences, and each write sends all of them,
  // so two writes at once could put back an old copy of the other. Everything that touches the account waits its turn here.
  let turn=Promise.resolve();
  const inTurn=f=>{ const p=turn.then(f,f); turn=p.catch(()=>{}); return p; };
  // newest save wins, slot by slot, so two computers never wipe out each other's progress
  function merge(a,b){ const out=[]; for(let i=0;i<SLOTS;i++){ const x=a&&a[i]||null, y=b&&b[i]||null; out[i]=!x?y:!y?x:((+y.t||0)>=(+x.t||0)?y:x); } return out; }
  async function readCloud(){ const p=await acc.getPrefs(); let list=null; try{ list=p&&p[KEY]?JSON.parse(p[KEY]):null; }catch(e){} return {prefs:p||{},list:Array.isArray(list)?list:[]}; }

  window.HSCloud={
    ready, why, endpoint:ENDPOINT, project:PROJECT,
    user(){ return me?{email:me.email,id:me.$id}:null; },
    // the shared tables (Appwrite TablesDB on the same connection, so a signed-in player's requests carry their session), and the SDK's helpers (Query, ID)
    db(){ return client&&A&&A.TablesDB?(tdb||(tdb=new A.TablesDB(client))):null; },
    sdk(){ return A; },
    // one small value in the account's preferences (the username), read and written in the same queue as the saves
    async prefGet(k){ if(!await ready||!me) throw offline(); return inTurn(async()=>{ const p=await acc.getPrefs(); return p?p[k]:undefined; }); },
    async prefSet(k,v){ if(!await ready||!me) throw offline();
      return inTurn(async()=>{ const p=await acc.getPrefs(); if(p&&p[k]===v) return true; const q=Object.assign({},p||{}); q[k]=v; await acc.updatePrefs({prefs:q}); return true; }); },
    sentTo(){ return sentTo; },
    async check(){ if(!hint()) return null; if(!await ready) return null; // only ask Appwrite if this browser signed in before
      try{ me=await acc.get(); }catch(e){ me=null; if(e&&e.code===401) hint(false); } return this.user(); },
    async sendCode(email){ if(!await ready) throw offline(); email=String(email||'').trim();
      const t=await acc.createEmailToken({userId:A.ID.unique(),email}); tokenId=t.$id; sentTo=email; return true; },
    async verify(code){ if(!await ready) throw offline(); if(!tokenId){ const e=new Error('no code sent'); e.code=401; throw e; }
      await acc.createSession({tokenId,secret:String(code||'').replace(/\D/g,'')}); tokenId=null; me=await acc.get(); hint(true); return this.user(); },
    async signOut(){ if(await ready) try{ await acc.deleteSession({sessionId:'current'}); }catch(e){} me=null; tokenId=null; hint(false); },
    // merge this computer's saves with the account's, store the result online, and hand it back
    async sync(local){ if(!await ready) throw offline(); if(!me) throw offline();
      return inTurn(async()=>{ const {prefs,list}=await readCloud(), merged=merge(list,local);
        if(JSON.stringify(merged)!==JSON.stringify(list)){ const p=Object.assign({},prefs); p[KEY]=JSON.stringify(merged); await acc.updatePrefs({prefs:p}); }
        return merged; }); },
    // The online character (kept apart from the story saves). better(a,b) picks the copy to keep: the one that has got further, never just
    // the newest, so a blank character made on a new computer can't replace the real one. The copy it replaces is kept as a spare.
    async syncOnline(local,better){ if(!await ready) throw offline(); if(!me) throw offline();
      return inTurn(async()=>{ const p=await acc.getPrefs(); let cur=null; try{ cur=p&&p[OKEY]?JSON.parse(p[OKEY]):null; }catch(e){}
        const best=!cur?local:!local?cur:better(local,cur);
        if(best&&best!==cur){ const q=Object.assign({},p||{}); q[OKEY]=JSON.stringify(best); if(cur&&cur.cid!==best.cid&&(+cur.rp||0)>0) q[OKEY+'b']=JSON.stringify(cur); await acc.updatePrefs({prefs:q}); }
        return best; }); }
  };
})();
