// Heat Six · one-time setup of the shared tables in Appwrite (the usernames, play-time records, the ideas & bugs board and the leaderboards).
// Safe to run again: anything already there is kept, and permissions are brought up to date.
// Needs Node 18 or newer. Run it from the game's folder:
//   APPWRITE_KEY=... HS_OWNER_ID=... node tools/appwrite-setup.mjs
// (Windows PowerShell:  $env:APPWRITE_KEY="..."; $env:HS_OWNER_ID="..."; node tools/appwrite-setup.mjs)
// Settings, all from environment variables (nothing secret is written in this file):
//   APPWRITE_KEY       an API key from the Appwrite console (Overview → Integrations → API keys) with the databases.*, tables.*, columns.* and indexes.* scopes
//   HS_OWNER_ID        the owners' user ids, separated by commas (Auth → Users → an account → the long id at the top). Only these accounts can
//                      read the play-time records and who wrote each idea, tick ideas off, and delete ideas and scores.
//   APPWRITE_ENDPOINT  optional, default https://tor.cloud.appwrite.io/v1
//   APPWRITE_PROJECT   optional, default 6b18720000356c88dec6 (the Heat Six project)
const END=(process.env.APPWRITE_ENDPOINT||'https://tor.cloud.appwrite.io/v1').replace(/\/+$/,'');
const PROJECT=process.env.APPWRITE_PROJECT||'6b18720000356c88dec6';
const KEY=process.env.APPWRITE_KEY||'';
const OWNERS=(process.env.HS_OWNER_ID||'').split(',').map(s=>s.trim()).filter(Boolean);
const DB='hs';
if(!KEY||!OWNERS.length){ console.log('Missing settings. Set APPWRITE_KEY (an API key) and HS_OWNER_ID (your user id), then run this again. See tools/APPWRITE-SETUP.md.'); process.exit(1); }
for(const id of OWNERS) if(!/^[A-Za-z0-9._-]{1,36}$/.test(id)){ console.log('HS_OWNER_ID: "'+id+'" does not look like an Appwrite user id.'); process.exit(1); }

const ANY_ADD='create("any")', ANY_READ='read("any")', O=a=>OWNERS.map(id=>`${a}("user:${id}")`);
const USERS_ADD='create("users")', USERS_READ='read("users")';
// who can do what with each table. The first six have rowSecurity off, so these are the only rules. The four for friends and chat
// (js/60-friends.js) have rowSecurity on (rs): signed-in players can read and add rows, and each row lets only its writer change or delete it.
const TABLES=[
  {id:'names',name:'Usernames',perm:[ANY_ADD,ANY_READ,...O('update'),...O('delete')],
    cols:[['name','str',32,true],['pid','str',36,true],['t','int',true]],
    idx:[['by_pid','key',['pid']]]},
  {id:'events',name:'Play time',perm:[ANY_ADD,...O('read'),...O('delete')],
    cols:[['pid','str',36,true],['name','str',32],['sid','str',36,true],['kind','str',12,true],['act','int'],['afk','int'],['t','int',true],
      ['rank','int'],['rp','int'],['cash','int'],['ocash','int'],['prog','str',64],['mode','str',12],['input','str',12],['dev','str',64],['signed','bool'],['note','str',80],['v','str',32]],
    idx:[['by_t','key',['t']],['by_pid_t','key',['pid','t']],['by_kind_t','key',['kind','t']]]},
  {id:'ideas',name:'Ideas and bugs',perm:[ANY_ADD,ANY_READ,...O('update'),...O('delete')],
    cols:[['kind','str',8,true],['text','str',320,true],['t','int',true],['done','bool'],['doneT','int']],
    idx:[['by_t','key',['t'],['DESC']]]},
  {id:'ideaby',name:'Who wrote each idea',perm:[ANY_ADD,...O('read'),...O('delete')],
    cols:[['ideaId','str',36,true],['name','str',32],['pid','str',36,true],['t','int',true]],
    idx:[['by_t','key',['t']]]},
  {id:'scores',name:'Leaderboards',perm:[ANY_ADD,ANY_READ,...O('delete')],
    cols:[['board','str',24,true],['name','str',32],['pid','str',36,true],['score','int',true],['t','int',true],['meta','str',64]],
    idx:[['by_board_score','key',['board','score'],['ASC','DESC']],['by_board_pid','key',['board','pid']]]},
  {id:'gifts',name:'Gifts from the owner',perm:[ANY_READ,...O('create'),...O('delete')],
    cols:[['pid','str',36,true],['kind','str',12,true],['n','int'],['t','int',true],['name','str',32]],
    idx:[['by_pid','key',['pid']],['by_t','key',['t'],['DESC']]]},
  {id:'people',name:'Friends: players',rs:true,perm:[USERS_ADD,USERS_READ,...O('delete')],
    cols:[['name','str',32,true],['k','str',32,true],['pid','str',36],['pub','str',200,true],['seen','int'],['t','int',true]],
    idx:[['by_k','key',['k']]]},
  {id:'links',name:'Friends: requests and friendships',rs:true,perm:[USERS_ADD,USERS_READ,...O('delete')],
    cols:[['a','str',36,true],['b','str',48,true],['kind','str',8,true],['t','int',true]],
    idx:[['by_a','key',['a']],['by_b','key',['b']]]},
  {id:'rooms',name:'Friends: group chats',rs:true,perm:[USERS_ADD,USERS_READ,...O('delete')],
    cols:[['by','str',36,true],['mem','str',1000,true],['keys','text',65000,true],['nm','str',400],['t','int',true]],
    idx:[]},
  {id:'msgs',name:'Friends: messages (locked)',rs:true,perm:[USERS_ADD,USERS_READ,...O('delete')],
    cols:[['room','str',48,true],['by','str',36,true],['v','int'],['c','str',2000,true],['t','int',true]],
    idx:[['by_room','key',['room']]]}
];

async function call(method,path,body){
  const r=await fetch(END+path,{method,headers:{'content-type':'application/json','X-Appwrite-Project':PROJECT,'X-Appwrite-Key':KEY},body:body?JSON.stringify(body):undefined});
  const text=await r.text(); let j=null; try{ j=text?JSON.parse(text):null; }catch(e){}
  if(!r.ok){ const e=new Error((j&&j.message)||text||('HTTP '+r.status)); e.code=r.status; e.type=j&&j.type; throw e; } return j; }
const has=async(path)=>{ try{ return await call('GET',path); }catch(e){ if(e.code===404) return null; throw e; } };
const sleep=ms=>new Promise(r=>setTimeout(r,ms));

async function column(T,c){ const [key,type,a,b]=c, base=`/tablesdb/${DB}/tables/${T}/columns`;
  if(await has(`${base}/${key}`)) return false;
  if(type==='int') await call('POST',`${base}/integer`,{key,required:!!a});
  else if(type==='bool') await call('POST',`${base}/boolean`,{key,required:!!a});
  else if(type==='text'){ try{ await call('POST',`${base}/mediumtext`,{key,required:!!b}); }catch(e){ if(e.code!==404) throw e; await call('POST',`${base}/string`,{key,size:a,required:!!b}); } }
  else { const body={key,size:a,required:!!b}; try{ await call('POST',`${base}/varchar`,body); }catch(e){ if(e.code!==404) throw e; await call('POST',`${base}/string`,body); } } // (older servers call it "string")
  return true; }
// new columns take a moment to be ready; indexes need them ready
async function settle(T){ for(let i=0;i<60;i++){ const r=await call('GET',`/tablesdb/${DB}/tables/${T}/columns`), L=(r&&(r.columns||r.attributes))||[];
    const bad=L.filter(c=>c.status==='failed'); if(bad.length) throw new Error(`column ${bad.map(c=>c.key).join(', ')} in ${T} failed: ${bad.map(c=>c.error).join(' ')}`);
    if(L.every(c=>c.status==='available')) return; await sleep(1000); }
  throw new Error('columns in '+T+' are taking too long. Run the script again in a minute.'); }

async function main(){
  console.log(`Setting up Heat Six's shared tables in project ${PROJECT} (${END})`);
  if(!await has(`/tablesdb/${DB}`)){ await call('POST','/tablesdb',{databaseId:DB,name:'Heat Six',enabled:true}); console.log('+ database hs'); } else console.log('= database hs');
  for(const T of TABLES){
    const ex=await has(`/tablesdb/${DB}/tables/${T.id}`);
    if(!ex){ await call('POST',`/tablesdb/${DB}/tables`,{tableId:T.id,name:T.name,permissions:T.perm,rowSecurity:!!T.rs,enabled:true}); console.log('+ table',T.id); }
    else { await call('PUT',`/tablesdb/${DB}/tables/${T.id}`,{name:T.name,permissions:T.perm,rowSecurity:!!T.rs,enabled:true}); console.log('= table',T.id,'(permissions updated)'); }
    let added=0; for(const c of T.cols) if(await column(T.id,c)) added++;
    if(added) console.log(`  + ${added} column${added>1?'s':''}`);
    await settle(T.id);
    for(const [key,type,cols,orders] of T.idx){ if(await has(`/tablesdb/${DB}/tables/${T.id}/indexes/${key}`)) continue;
      await call('POST',`/tablesdb/${DB}/tables/${T.id}/indexes`,{key,type,columns:cols,orders:orders||cols.map(()=>'ASC')}); console.log('  + index',key); }
  }
  console.log('Done. The game picks the tables up by itself (give it a few minutes; players who saw "opens soon" check again every 10 minutes).');
}
main().catch(e=>{ console.log('Setup stopped: '+e.message+(e.code?` (HTTP ${e.code}${e.type?', '+e.type:''})`:'')); if(e.code===401) console.log('Check that the API key is right and has the databases, tables, columns and indexes scopes.'); process.exit(1); });
