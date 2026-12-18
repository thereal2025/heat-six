// Heat Six · Rook's heists.
// ================= heists: Rook's jobs. The small ones you just do; the big ones need preps first (steal what the plan needs),
// then the finale. Other players can join your crew from their Online menu: the leader runs the plan, everyone gets paid.
// After a finale Rook needs time before she runs that one again ================
const HEISTS=[
  {id:'sweep',nm:'Corner Store Sweep',r:1,pay:2500,rp:600,cd:600,desc:'Rob three stores in eight minutes, then lose the cops. Rook pays a bonus on top of the tills.',preps:[]},
  {id:'truck',nm:'Armoured Truck',r:4,pay:12000,rp:1200,cd:1200,desc:'A Vaultline truck is heading for the bank. Stop it, blow the back doors, get the cash to the drop.',preps:[]},
  {id:'jewel',nm:'Maple Leaf Diamonds',r:8,pay:27000,rp:2000,cd:1800,desc:'Smash the cases before the cops show up, then get the stones to the fence in Kensington Market.',
    preps:[{id:'bike',nm:'Getaway bike',d:'Steal a fast bike and stash it near the store.'}]},
  {id:'bank',nm:'The Bay Street Job',r:12,pay:64000,rp:3500,cd:2700,desc:'The vault at the Bank of Upper Canada. Drill the door, take the cash carts, switch cars.',
    preps:[{id:'drill',nm:'The drill',d:'A crew has a vault drill in a van. Take it to the lockup.'},{id:'car',nm:'The switch car',d:'Steal a black muscle car in Yorkville and leave it near the bank.'}]},
  {id:'game',nm:'Game Night',r:16,pay:75000,rp:5000,cd:3600,desc:'The cash office behind the SkyLid box office, on game night. Crack the safe, then out by boat to Ward\'s Island.',
    preps:[{id:'card',nm:'Keycard',d:'A security boss carries the cash office keycard. Take it off him.'}]}];
const HCUT=.75; // a crew member's cut, of the leader's take
const HJ={inv:null,want:null};
const HSHOP=k=>SHOPS.find(S=>S.k===k)||null;
const hSt=H=>{ const O=ONL.op; let s=O.heist[H.id]; if(!s||typeof s!=='object') s=O.heist[H.id]={p:{},cd:0}; if(!s.p||typeof s.p!=='object') s.p={}; return s; };
function heistState(H){ if(!ONL.op) return {next:'',ready:false}; const s=hSt(H), left=(+s.cd||0)-ONL.op.play;
  if(left>0) return {next:'Rook needs '+mmss2(left),cd:left,ready:false};
  const p=H.preps.find(p=>!s.p[p.id]); return p?{next:'Prep: '+p.nm,ready:false,prep:p}:{next:H.preps.length?'Finale':'Ready',ready:true}; }
const hjName=(H,k,pi)=>k==='p'&&H.preps[pi]?H.nm+': '+H.preps[pi].nm:H.nm;
function hjOK(H){ if(H.id==='jewel') return !!HSHOP('jewel'); if(H.id==='bank') return !!HSHOP('bank'); if(H.id==='game') return !!HX.office; return true; }
const hjCur=()=>{ const A=ONL.act; return A&&A.kind==='heist'?A.J:null; };

// ---- spots: a kerbside space on a side street, d0 to d1 metres from (x,z). The same for everyone with the same seed ----
function hCurb(R,x,z,d0,d1){
  for(let k=0;k<60;k++){ const a=R()*TAU, d=d0+R()*(d1-d0), vert=R()<.5, side=R()<.5?-1:1, flip=R()<.5;
    let px=clamp(x+Math.sin(a)*d,(IMIN+1)*CELL,(IMAX-1)*CELL), pz=clamp(z+Math.cos(a)*d,(JMIN+1)*CELL,(JMAX-1)*CELL);
    if(vert){ px=Math.round(px/CELL)*CELL; pz=Math.floor(pz/CELL)*CELL+CELL/2; } else { pz=Math.round(pz/CELL)*CELL; px=Math.floor(px/CELL)*CELL+CELL/2; }
    const sx=px+(vert?side*8.6:0), sz=pz+(vert?0:side*8.6), dd=hyp(sx-x,sz-z);
    if(dd<d0*.75||dd>d1*1.3||!isLand(sx,sz)) continue;
    return {x:sx,z:sz,h:(vert?0:Math.PI/2)+(flip?Math.PI:0)}; }
  const q=nearRoad(x+d0,z); return {x:q.x,z:q.z,h:0}; }
const hFix=(n,x,z,d0,d1)=>hCurb(spRng(n),x,z,d0,d1);
function hjStash(id){ const J=HSHOP('jewel'), B=HSHOP('bank');
  if(id==='jewel'&&J) return hFix(4041,J.fx,J.fz,30,70);
  if(id==='bank'&&B) return hFix(4042,B.fx,B.fz,120,230);
  if(id==='lockup'&&B) return hFix(4043,B.fx,B.fz,320,480);
  return {x:START.x,z:START.z,h:0}; }
const hjFence=()=>({x:-280,z:-80});
// the getaway boat: open water at the quay south of the stadium, clear of the boats tied up there
function hjQuay(){ const cx=STADIUM.cx!=null?STADIUM.cx:-280;
  for(let d=0;d<160;d+=6) for(const s of [1,-1]) for(const z of [298,302,306]){ const x=cx+s*d;
    if(isLand(x,z)||isLand(x,z-5)&&isLand(x,z+5)) continue; if(LK_CUST.some(v=>!v.removed&&hyp(v.pos.x-x,v.pos.z-z)<9)) continue; return {x,z,h:Math.PI/2}; }
  return {x:-262,z:300,h:Math.PI/2}; }

// ---- the places: Maple Leaf Diamonds' cases, the bank's teller line and vault, the stadium's cash office ----
const HX={cases:[],vault:null,vcol:null,tellers:[],drill:null,drillM:null,carts:[],office:null};
{ const S=HSHOP('jewel'); if(S){ const hw=S.W/2, D=S.D, X=(u0,u1,v0,v1,y0,y1,col,coll,mat)=>lbox(S,u0,u1,v0,v1,y0,y1,mat?mat+'F':'innerF',col,coll);
    const glassM=new THREE.MeshLambertMaterial({color:'#cfeaf5',transparent:true,opacity:.32,depthWrite:false}), gemM=[LOOTM.gold,new THREE.MeshLambertMaterial({color:'#7fd6ff',emissive:'#1a5a7a'}),new THREE.MeshLambertMaterial({color:'#ff6b8a',emissive:'#6a1a2a'})];
    X(-2.6,2.6,D-2.8,D-2.1,0,1.05,'#2b2622',true); X(-2.6,2.6,D-2.85,D-2.05,1.05,1.1,'#c9a227'); X(-hw+.4,hw-.4,D-.5,D-.36,1.2,2.6,'#1a1a1a'); X(-hw+.8,hw-.8,D-.52,D-.5,1.6,2.2,'#c9a227',false,'neon');
    for(const [u,v] of [[-hw+1.3,2.6],[-hw+1.3,4.9],[-hw+1.3,7.2],[hw-1.3,2.6],[hw-1.3,4.9],[hw-1.3,7.2]]){
      X(u-.5,u+.5,v-.45,v+.45,0,.86,'#2b2622',true); X(u-.48,u+.48,v-.43,v+.43,.86,.88,'#f4efe2');
      const w=toW(S,u,v), gl=new THREE.Mesh(new THREE.BoxGeometry(.98,.4,.88),glassM); gl.position.set(w[0],1.09,w[1]); gl.rotation.y=Math.atan2(S.n[0],S.n[1]); scene.add(gl);
      const gem=new THREE.Group(); for(let k=0;k<3;k++){ const b=new THREE.Mesh(new THREE.BoxGeometry(.15,.09,.15),gemM[k]); b.position.set((k-1)*.27,0,0); gem.add(b); }
      gem.position.set(w[0],.94,w[1]); gem.rotation.y=gl.rotation.y; scene.add(gem); HX.cases.push({x:w[0],z:w[1],gl,gem}); } } }
{ const S=HSHOP('bank'); if(S){ const hw=S.W/2, D=S.D, H=S.H, X=(u0,u1,v0,v1,y0,y1,col,coll,mat)=>lbox(S,u0,u1,v0,v1,y0,y1,mat?mat+'F':'innerF',col,coll);
    // the teller line (glass on top), a gap to walk through, a bench and a rug in the lobby
    X(-hw+.3,2.6,6,6.8,0,1.15,'#5a3d28',true); X(-hw+.3,2.6,6.36,6.44,1.15,2.3,'#cfeaf5',false,'sglass'); X(4.6,hw-.3,6,6.8,0,1.15,'#5a3d28',true);
    X(-hw+.3,2.6,5.95,6.85,1.15,1.2,'#d8d2c8'); X(4.6,hw-.3,5.95,6.85,1.15,1.2,'#d8d2c8');
    X(-3.4,3.4,1.6,4.6,.03,.05,'#6d1f2a'); X(-hw+.5,-hw+1.1,1.6,4.6,0,.48,'#4a3a2c',true); X(-1,1,D-5.6,D-5.5,2.9,3.3,'#c9a227',false,'neon');
    // the vault wall, the doorway, deposit boxes inside
    X(-hw+.3,-1.55,10.8,11.3,0,H,'#cfc8b8',true); X(1.55,hw-.3,10.8,11.3,0,H,'#cfc8b8',true); X(-1.55,1.55,10.8,11.3,2.75,H,'#cfc8b8');
    X(-hw+.3,-hw+.75,11.6,D-.3,0,2.6,'#b49a5a'); X(hw-.75,hw-.3,11.6,D-.3,0,2.6,'#b49a5a'); X(-3,3,D-.75,D-.3,0,2.6,'#b49a5a');
    for(let k=0;k<5;k++) X(-hw+.74,-hw+.76,11.9+k*.8,12.4+k*.8,.4,2.3,'#8a7440');
    { const A=toW(S,-1.55,10.8), B=toW(S,1.55,11.3); HX.vcol=addCollider(Math.min(A[0],B[0]),Math.max(A[0],B[0]),Math.min(A[1],B[1]),Math.max(A[1],B[1]),H); }
    const g=new THREE.Group(), w=toW(S,0,10.6); g.position.set(w[0],1.36,w[1]); g.lookAt(w[0]+S.n[0],1.36,w[1]+S.n[1]);
    const disc=new THREE.Mesh(new THREE.CylinderGeometry(1.34,1.34,.36,28),lam('#8a9096')); disc.rotation.x=Math.PI/2; g.add(disc);
    const hub=new THREE.Mesh(new THREE.CylinderGeometry(.34,.34,.5,12),lam('#c9a227')); hub.rotation.x=Math.PI/2; g.add(hub);
    for(let k=0;k<3;k++){ const sp=new THREE.Mesh(new THREE.BoxGeometry(.08,1.5,.08),lam('#c9a227')); sp.position.z=.28; sp.rotation.z=k*Math.PI/3; g.add(sp); }
    scene.add(g); const a=[S.a[0],S.a[1]]; HX.vault={g,x0:w[0],z0:w[1],ax:a[0],az:a[1],o:0,want:0,H};
    const dp=toW(S,0,10.2); HX.drill=[dp[0],dp[1]];
    const dm=new THREE.Group(), body=new THREE.Mesh(new THREE.BoxGeometry(.5,.5,.8),lam('#e3b23c')), bit=new THREE.Mesh(new THREE.CylinderGeometry(.06,.06,.5,8),lam('#c9ccd1'));
    bit.rotation.x=Math.PI/2; bit.position.z=.6; dm.add(body,bit); const dw=toW(S,0,10.05); dm.position.set(dw[0],1.36,dw[1]); dm.lookAt(w[0],1.36,w[1]); dm.visible=false; scene.add(dm); HX.drillM=dm;
    HX.carts=[[-3.4,13],[-1.2,14.4],[1.2,14.4],[3.4,13]].map(([u,v])=>toW(S,u,v));
    for(const [u,v] of [[-6.2,7.7],[-1.6,7.7]]){ const pr=makePerson(pick(['#2b3a55','#5b4b8a','#3e6b4a']),'#1d1d1d',pick(SKINS)), q=toW(S,u,v); pr.staff=true;
      pr.g.position.set(q[0],0,q[1]); pr.g.rotation.y=Math.atan2(S.n[0],S.n[1]); scene.add(pr.g); HX.tellers.push(pr); } } }
// the SkyLid box office across Front St from the stadium: a ticket counter, and the cash office out back with the night's take in the safe
{ const S=HSHOP('boxoff'); if(S){ const hw=S.W/2, D=S.D, X=(u0,u1,v0,v1,y0,y1,col,coll,mat)=>lbox(S,u0,u1,v0,v1,y0,y1,mat?mat+'F':'innerF',col,coll);
    X(-hw+.3,2.4,4.2,4.9,0,1.1,'#1f4e8c',true); X(-hw+.3,2.4,4.15,4.95,1.1,1.16,'#e9e4da'); X(4.4,hw-.3,4.2,4.9,0,1.1,'#1f4e8c',true); X(4.4,hw-.3,4.15,4.95,1.1,1.16,'#e9e4da');
    X(-hw+.3,2.4,4.5,4.6,1.16,2.3,'#cfeaf5',false,'sglass');
    X(-.7,.7,D-1.3,D-.35,0,1.5,'#2b2f36',true); X(-hw+.4,-hw+1,6,8.5,0,1.3,'#6b6f75',true); X(hw-1,hw-.4,6,8.5,0,1.3,'#6b6f75',true);
    X(-hw+.32,-hw+.34,1,3,1.2,2.6,'#c8102e',false,'neon'); X(hw-.34,hw-.32,1,3,1.2,2.6,'#1f4e8c',false,'neon'); X(-2,2,D-.34,D-.32,2.2,2.8,'#ffc23d',false,'neon');
    const door=new THREE.Group(), dp=new THREE.Mesh(new THREE.BoxGeometry(1.2,1.3,.12),lam('#3a3f47')), dial=new THREE.Mesh(new THREE.CylinderGeometry(.16,.16,.08,14),lam('#c9a227'));
    dp.position.x=-.6; dial.rotation.x=Math.PI/2; dial.position.set(-.85,0,.08); door.add(dp,dial); const dw=toW(S,-.6,D-1.37); door.position.set(dw[0],.8,dw[1]); door.rotation.y=S.h; scene.add(door);
    const P2=(u,v,h)=>{ const w=toW(S,u,v); return [w[0],w[1],h]; }, fr=toW(S,0,D-2.4), sf=toW(S,0,D-.8);
    S.via=[3.4,4.55]; // the gap in the ticket counter (footVia)
    HX.office={S,door:{x:S.fx,z:S.fz},safe:{x:sf[0],z:sf[1]},front:{x:fr[0],z:fr[1]},sd:door,h0:S.h,
      posts:[P2(-3.5,-3,S.h),P2(3.5,-3,S.h),P2(-3,2.2,S.h),P2(3,2.2,S.h),P2(-3.5,7,S.h),P2(3.5,7.2,S.h)]}; } }
function hVault(open){ if(HX.vault) HX.vault.want=open?1:0; }
function hTellers(up){ for(const pr of HX.tellers){ if(pr.AR) pr.AR.rotation.x=up?-Math.PI:0; if(pr.AL) pr.AL.rotation.x=up?-Math.PI:0; } }
function hSafe(open){ const O=HX.office; if(O) O.sd.rotation.y=O.h0+(open?-1.7:0); }

// ---- the job: steps run in order. The leader decides when a step is done; the crew's games follow along and report in ----
const HFIN={}, HPREP={};
function hjNew(H,kind,pi,lead,seed,leader){ seed=seed>>>0;
  const J={H,kind,pi,lead,leader,seed,R:spRng(seed),s:-1,st:0,t:0,T:0,crew:new Map(),take:0,bags:0,n:0,pen:1,loot:[],gs:[],vs:[],undo:[],x:{},sent:-1,syncT:0,m:null,A:null};
  J.steps=(kind==='p'?HPREP[H.id][pi]:HFIN[H.id])(J); return J; }
function hjCar(J,type,col,p){ const v=newVehicle(SPEC[type]?type:'sedan',col||pick(CARC),'parked',p.x,p.z,p.h||0); v.mods={eng:0,arm:0}; v.heist=true; try{ resolveCar(v); }catch(e){} J.vs.push(v); return v; }
function hjBoat(J,col,p){ const v=lkVehicle('boat',col,'parked',p.x,p.z,p.h||0); v.heist=true; J.vs.push(v); return v; }
function hjDrop(v){ if(!v||v.removed) return; if(v.isPlayer){ v.heist=false; v.mods=null; return; } removeVehicle(v); const i=LK_CUST.indexOf(v); if(i>=0) LK_CUST.splice(i,1); }
function hStars(J,n,label,min,x,z){ const pp=playerPos(); if(P.lock>0) return; if(J.lead||x==null||hyp(pp.x-x,pp.z-z)<250) addStars(n,label,1,min); }
// loot: bags, cash carts, the stones in a case, a keycard. Everyone in the crew sees the same pieces disappear
function hjLoot(J,kind,x,z,val,o){ const L=Object.assign({kind,x,z,val,taken:false,walk:true,g:null},o||{}); L.i=J.loot.length; J.loot.push(L); return L; }
function hjShow(L,x,z){ L.x=x; L.z=z; if(L.kind==='case') return;
  if(!L.g){ if(L.kind==='card'){ const g=new THREE.Group(), c=new THREE.Mesh(new THREE.BoxGeometry(.34,.04,.22),new THREE.MeshLambertMaterial({color:'#33e1ff',emissive:'#0a5a6a'})); c.position.y=.35; g.add(c); scene.add(g); L.g=g; } else L.g=lootMesh(L.kind); }
  L.g.position.set(x,0,z); L.g.visible=!L.taken; }
function hjTake(J,i,mine){ const L=J.loot[i]; if(!L||L.taken) return false; L.taken=true; if(L.g) L.g.visible=false; if(L.on) try{ L.on(); }catch(e){}
  if(J.lead){ J.bags++; J.take+=L.val; hjSync(J); }
  if(mine){ chime(); rumble(.25,.5,80); toast(L.kind==='case'?'+ a handful of stones':L.kind==='card'?'Got the keycard':'+'+money(L.val)+' in the bag','green'); }
  return true; }
function hjGrab(J,i){ if(hjTake(J,i,true)&&!J.lead) hjTo(J,{t:'hx',l:i}); }
function hjLT(J,bits){ if(bits==null) return J.loot.reduce((a,L,i)=>a|(L.taken?1<<i:0),0);
  J.loot.forEach((L,i)=>{ if(bits&(1<<i)&&!L.taken){ L.taken=true; if(L.g) L.g.visible=false; if(L.on) try{ L.on(); }catch(e){} } }); }
function hjWalk(J){ if(P.mode!=='foot'||P.lock>0) return; for(const L of J.loot) if(!L.taken&&L.walk&&L.g&&L.g.visible&&hyp(L.x-P.x,L.z-P.z)<1.5) hjGrab(J,L.i); }
const hjNext=J=>J.loot.find(L=>!L.taken&&L.g&&L.g.visible)||null;

function hjAct(J){ const H=J.H;
  return {kind:'heist',hid:H.id,nm:hjName(H,J.kind,J.pi),J,obj:'',tgt:null,
    tick(dt){ hjTick(J,dt); },
    use(){ const S=J.steps[J.s]; return !!(S&&S.use&&S.use(J)); },
    hint(){ const S=J.steps[J.s]; return S&&S.hint?S.hint(J):null; },
    died(){ if(J.kind!=='f') return; if(J.lead){ J.pen=Math.max(.5,J.pen-.1); toast('You went down. Rook takes 10% off the take for the trouble.','red'); } else hjTo(J,{t:'hx',d:1}); },
    abort(why){ hjFail(J,why||'Called off.',true); },
    clean(){ hjClean(J); },
    mm(ctx,k){ hjMM(J,ctx,k); },
    bm(c,k){ const T=this.tgt; if(T) mapIcon(c,T.x,T.z,'#7c4dff','!',k>1.6?10:8,0,k); } }; }
function hjTo(J,m){ const N=HN(); if(N&&netOn()&&J.leader!=null) N.to(J.leader,m); }
function hjSync(J){ const N=HN(); J.syncT=2; if(!J.lead||!N||!netOn()||!J.crew.size) return;
  const m={t:'hs',hid:J.H.id,k:J.kind,pi:J.pi,sd:J.seed,s:J.s,b:J.bags,tk:Math.round(J.take),T:Math.ceil(J.T||0),lt:hjLT(J),n:J.n|0};
  for(const id of J.crew.keys()) N.to(id,m); }
function hjGo(J,s){ const S0=J.steps[J.s]; if(S0&&S0.off) try{ S0.off(J); }catch(e){ console.error(e); }
  J.s=s; J.st=0; J.sent=-1; if(J.m){ mkFree(J.m); J.m=null; }
  if(s>=J.steps.length){ if(J.lead) hjWin(J); return; }
  const S1=J.steps[s]; if(S1.on) try{ S1.on(J); }catch(e){ console.error(e); }
  const tg=S1.tg&&S1.tg(J), pp=playerPos(); if(tg&&hyp(tg.x-pp.x,tg.z-pp.z)>70) setWaypoint(tg.x,tg.z,true);
  hjSync(J); }
function hjTick(J,dt){ J.t+=dt; J.st+=dt; const S=J.steps[J.s]; if(!S) return;
  if(J.T>0){ J.T-=dt; if(J.T<=0){ J.T=0; if(S.late&&J.lead){ hjFail(J,S.late); return; } } }
  let done=false; try{ done=!!(S.tick&&S.tick(J,dt)); }catch(e){ console.error(e); }
  if(ONL.act!==J.A||J.steps[J.s]!==S) return;
  const A=J.A; A.obj=(typeof S.o==='function'?S.o(J):S.o)+(J.T>0?' · '+mmss2(J.T):''); A.tgt=S.tg?S.tg(J):null;
  const tg=A.tgt; if(tg&&S.mk!==false){ if(!J.m) J.m=mk('#7c4dff'); mkAt(J.m,tg.x,tg.z,S.r||4,10); } else if(J.m){ mkFree(J.m); J.m=null; }
  if(done&&(J.lead||!S.lead)){ if(J.lead) hjGo(J,J.s+1); else if(J.sent!==J.s){ J.sent=J.s; hjTo(J,{t:'hx',s:J.s}); } }
  if(ONL.act!==J.A) return; // that was the last step: the job is over and cleaned up
  if(J.lead&&J.crew.size){ J.syncT-=dt; if(J.syncT<=0) hjSync(J); }
  bagShow(J.bags>0&&J.kind==='f'?1:0); }
function hjWin(J){ const H=J.H, O=ONL.op, s=hSt(H), N=HN(), crew=[...J.crew.keys()];
  if(J.kind==='p'){ const p=H.preps[J.pi]; s.p[p.id]=1; onlRP(500,'Prep done'); const st=heistState(H);
    banner('Prep done: '+p.nm,st.ready?`Everything's ready. Start the ${H.nm} finale from the Online menu or the laptop.`:`Next: ${st.next.replace('Prep: ','')}.`,'gold');
    if(N&&netOn()) for(const id of crew) N.to(id,{t:'he',hid:H.id,k:'p',p:0,rp:400});
    opSave(true); actEnd(); return; }
  const pay=Math.round(J.take*J.pen/50)*50, cut=Math.round(pay*HCUT/50)*50; s.cd=O.play+H.cd; s.p={}; O.st.heists++;
  onlPay(pay,'Heist',H.rp);
  celebrate({kick:'Heist complete',title:H.nm,pay,rp:H.rp,line:`${J.pen<1?`Rook kept ${Math.round((1-J.pen)*100)}% for the mess. `:''}${crew.length?`Crew cut: ${money(cut)} each (less if they missed the end). `:''}Rook needs ${Math.round(H.cd/60)} minutes before this one runs again.`});
  if(N&&netOn()) for(const id of crew) N.to(id,{t:'he',hid:H.id,k:'f',p:cut,rp:Math.round(H.rp*.8)});
  if(HSA()) try{ HSAudio.stinger('mission_pass'); }catch(e){}
  opSave(true); actEnd(); }
function hjFail(J,why,quit){ const N=HN();
  if(J.lead){ if(N&&netOn()) for(const id of J.crew.keys()) N.to(id,{t:'hf',why:String(why).slice(0,90)}); banner(quit?'Heist called off':'Heist failed',why,'red'); }
  else { if(quit) hjTo(J,{t:'hq'}); banner(quit?'You left the crew':'Heist failed',why,'red'); }
  if(ONL.act===J.A) actEnd(); }
const hjLose=(J,why)=>{ if(J.lead) hjFail(J,why); };
function hjClean(J){ const S=J.steps[J.s]; if(S&&S.off) try{ S.off(J); }catch(e){} J.s=999;
  mkFree(J.m); J.m=null; gClear(J.gs); for(const L of J.loot) if(L.g){ scene.remove(L.g); L.g=null; }
  for(const v of J.vs) hjDrop(v); J.vs.length=0; for(const f of J.undo) try{ f(); }catch(e){} J.undo.length=0; bagShow(0); }
function hjMM(J,ctx,k){ const S=J.steps[J.s]; if(!S) return; gDots(ctx,k,J.gs);
  for(const L of J.loot) if(L.g&&L.g.visible&&!L.taken){ ctx.beginPath(); ctx.arc(L.x,L.z,3/k,0,TAU); ctx.fillStyle='#ffc23d'; ctx.fill(); }
  const T=J.A&&J.A.tgt; if(T){ ctx.beginPath(); ctx.arc(T.x,T.z,6/k,0,TAU); ctx.lineWidth=2.4/k; ctx.strokeStyle='#7c4dff'; ctx.stroke(); }
  if(S.mm) S.mm(ctx,k,J); }
function hStoreDots(ctx,k){ const pp=playerPos(), rot=-(camA-Math.PI);
  for(const S of SHOPS){ if(!S.robbable||S.cd>0||Math.abs(S.fx-pp.x)>220||Math.abs(S.fz-pp.z)>220) continue; mapIcon(ctx,S.fx,S.fz,'#ff5a5a','$',7,rot,k); } }

// ---- Corner Store Sweep ----
HFIN.sweep=J=>[
  {o:J=>`Rob three stores: ${J.n|0} of 3 (aim a gun at the clerk until the till is empty)`,on(J){ J.T=480; },late:'Out of time. Rook calls it off.',tick:J=>(J.n|0)>=3,mm:hStoreDots},
  {o:'Lose the cops',lead:true,on(J){ J.T=0; J.take=J.H.pay; },tick:()=>!WA.stars&&P.lock<=0}];
function heistRobbed(R){ const J=hjCur(); if(!J||J.H.id!=='sweep'||J.kind!=='f'||J.s!==0||!(R.k>=.5)) return;
  if(J.lead){ J.n=(J.n|0)+1; hjSync(J); toast(`Store ${J.n} of 3`,'gold'); } else { hjTo(J,{t:'hx',r:1}); toast('Store done. Rook is counting.','gold'); } }

// ---- Armoured Truck ----
HFIN.truck=J=>{ const R=J.R, B=HSHOP('bank'), gq=B?toW(B,0,-9):[60,-40], goal=nearRoad(gq[0],gq[1]), dep=hCurb(R,goal.x,goal.z,520,800), drop=hCurb(R,goal.x,goal.z,450,750), X=J.x;
  for(let i=0;i<3;i++) hjLoot(J,'bag',0,0,J.H.pay/3); // loot adds up to the heist's pay
  const live=()=>X.v&&!X.v.removed, rear=v=>{ const fx=Math.sin(v.h), fz=Math.cos(v.h), b=v.s.L/2+.7; return {x:v.pos.x-fx*b,z:v.pos.z-fz*b,fx,fz}; };
  return [
  {o:()=>X.go?'Stop the armoured truck before it gets to the bank: shoot out the tires, ram it or block it':'Find the Vaultline armoured truck',mk:false,
   tg:()=>live()?X.v.pos:dep,
   on(J){ X.v=hjCar(J,'armored','#e8e4d8',dep); X.go=false; X.stopT=0; },
   tick(J,dt){ const v=X.v; if(!live()||v.wrecked||v.exploded){ hjLose(J,'The truck went up with the cash inside.'); return false; }
     const pp=playerPos(), d=hyp(v.pos.x-pp.x,v.pos.z-pp.z);
     if(!X.go&&d<150){ X.go=true; v.driver=true; dressFor(v); v.ai='goto'; v.goal={x:goal.x,z:goal.z}; v.busy=true; v.wp=null; toast('The truck is moving. Stop it!','gold'); }
     if(!X.go) return false;
     if(hyp(v.pos.x-goal.x,v.pos.z-goal.z)<22){ hjLose(J,'The truck made it to the bank.'); return false; }
     if(J.st>4&&hyp(v.vx,v.vz)<1&&d<40) X.stopT+=dt; else X.stopT=Math.max(0,X.stopT-dt*.5);
     return v.flats>=2||v.hp<=v.s.hp*.55||X.stopT>3; },
   off(J){ const v=X.v; if(!live()) return; v.ai='none'; v.driver=false; v.vx*=.3; v.vz*=.3; const lx=Math.cos(v.h), lz=-Math.sin(v.h), fx=Math.sin(v.h), fz=Math.cos(v.h);
     for(const [s,f] of [[-1,0],[1,0],[0,-1]]){ const g=gSpawn(v.pos.x+lx*s*(v.s.w/2+1.2)+fx*f*(v.s.L/2+1.5),v.pos.z+lz*s*(v.s.w/2+1.2)+fz*f*(v.s.L/2+1.5),v.h,{chase:true}); if(g) J.gs.push(g); }
     toast('The guards are getting out!','red'); hStars(J,2,'Armoured truck robbery',2,v.pos.x,v.pos.z); }},
  {o:J=>`Take out the guards: ${gLeft(J.gs)} left`,mk:false,tg:J=>gLeft(J.gs)<=2&&gNear(J.gs)||(live()?X.v.pos:null),tick:J=>{ gTick(J.gs); return !gLeft(J.gs); }},
  {o:()=>X.fuse>0?'Charge set. Get back!':'Plant a charge on the back doors',r:1.2,
   tg:()=>live()?rear(X.v):null,
   on(){ X.fuse=0; },
   use(J){ if(X.fuse>0||!live()||P.mode!=='foot') return false; const q=rear(X.v); if(hyp(q.x-P.x,q.z-P.z)>2.4) return false; X.fuse=5; toast('Charge set. Five seconds. Get back!','gold'); blip(880,.1,'square',.06); return true; },
   hint(){ if(X.fuse>0||!live()||P.mode!=='foot') return null; const q=rear(X.v); return hyp(q.x-P.x,q.z-P.z)<2.4?btnK('use')+' plant the charge':null; },
   tick(J,dt){ if(!live()){ hjLose(J,'The truck is gone.'); return false; }
     if(X.fuse>0){ const was=Math.ceil(X.fuse); X.fuse-=dt; if(Math.ceil(X.fuse)<was&&X.fuse>0) blip(980,.06,'square',.05); if(X.fuse<=0){ const q=rear(X.v); blast(q.x-q.fx*.6,1,q.z-q.fz*.6,4); return true; } } return false; }},
  {o:J=>`Grab the cash: ${J.bags} of 3`,mk:false,tg:J=>hjNext(J),
   on(J){ const v=X.v; if(!live()) return; const q=rear(v), lx=Math.cos(v.h), lz=-Math.sin(v.h);
     J.loot.forEach((L,i)=>hjShow(L,q.x-q.fx*(1.3+(i%2)*.8)+lx*(i-1)*.9,q.z-q.fz*(1.3+(i%2)*.8)+lz*(i-1)*.9)); hStars(J,1,'Armoured truck robbery',3,q.x,q.z); },
   tick(J){ hjWalk(J); return J.bags>=3; }},
  {o:'Lose the cops',lead:true,tick:()=>!WA.stars},
  {o:'Take the cash to the drop',tg:()=>drop,r:5,tick:()=>!WA.stars&&inMk(drop.x,drop.z,6,true)}]; };

// ---- Maple Leaf Diamonds ----
HPREP.jewel=[J=>{ const S=HSHOP('jewel'), sp=hCurb(J.R,S.fx,S.fz,380,650), st=hjStash('jewel'), X=J.x, bt=SPEC.sportbike?'sportbike':'bike';
  const live=()=>X.v&&!X.v.removed&&!X.v.wrecked&&!X.v.exploded;
  return [
  {o:'Steal the getaway bike',mk:false,tg:()=>live()?X.v.pos:sp,
   on(J){ X.v=hjCar(J,bt,'#141518',sp); },
   tick(J){ if(!live()){ hjLose(J,'The bike is wrecked.'); return false; } if(P.car===X.v){ if(!X.al){ X.al=1; addStars(1,'Stolen bike'); } return true; } return false; }},
  {o:'Lose the cops',lead:true,tick:()=>!WA.stars},
  {o:'Stash the bike near Maple Leaf Diamonds',tg:()=>st,r:4,
   tick(J){ if(!live()){ hjLose(J,'The bike is wrecked.'); return false; } return P.car===X.v&&!WA.stars&&inMk(st.x,st.z,5,true); },
   off(){ if(P.car===X.v) exitCar(true); }}]; }];
HFIN.jewel=J=>{ const S=HSHOP('jewel'), st=hjStash('jewel'), fence=hjFence(), X=J.x, bt=SPEC.sportbike?'sportbike':'bike', door={x:S.fx,z:S.fz};
  HX.cases.forEach(c=>hjLoot(J,'case',c.x,c.z,J.H.pay/HX.cases.length,{walk:false,on(){ c.gl.visible=false; c.gem.visible=false; flash(c.x,1.1,c.z,1.2,'#dff3ff',.08); blip(2400,.08,'triangle',.06,900); for(let k=0;k<2;k++) puff(c.x+rnd(-.3,.3),1.1,c.z+rnd(-.3,.3)); }}));
  J.undo.push(()=>{ for(const c of HX.cases){ c.gl.visible=true; c.gem.visible=true; } });
  const live=()=>X.v&&!X.v.removed&&!X.v.wrecked&&!X.v.exploded, nearCase=J=>J.loot.find(L=>!L.taken&&L.kind==='case'&&hyp(L.x-P.x,L.z-P.z)<1.5);
  return [
  {o:'Go to Maple Leaf Diamonds',tg:()=>door,r:2.5,on(J){ X.v=hjCar(J,bt,'#141518',st); for(const c of HX.cases){ c.gl.visible=true; c.gem.visible=true; } },tick:()=>inShop(S,P.x,P.z)},
  {o:J=>`Smash the cases: ${J.loot.filter(L=>L.taken).length} of ${J.loot.length} · ${X.c>0?'cops in '+mmss2(X.c):'the cops are here'}`,mk:false,lead:true,
   on(J){ X.c=70; X.smash=1; scare(S.fx,S.fz,25); alarmSfx(true,S.fx,S.fz); setTimeout(()=>alarmSfx(false),40000); toast('The alarm\'s going. The cops are 70 seconds out.','red'); },
   use(J){ const L=nearCase(J); if(!L) return false; hjGrab(J,L.i); return true; },
   hint(J){ return nearCase(J)?btnK('use')+' smash the case (or shoot it)':null; },
   tick(J,dt){ X.c-=dt; if(X.c<=0&&!X.late){ X.late=1; hStars(J,1,'Jewel store robbery',3,S.fx,S.fz); }
     if(J.loot.every(L=>L.taken)) return true; if(!inShop(S,P.x,P.z,1.5)&&J.bags>0) return true;
     if(X.c<-45&&!J.bags) hjLose(J,'Nothing taken, and the cops are all over the place.'); return false; },
   off(){ X.smash=0; }},
  {o:()=>WA.stars?'Get on the getaway bike and lose the cops':'Lose the cops',lead:true,mk:false,tg:()=>live()&&P.car!==X.v?X.v.pos:null,
   on(J){ if(!X.late){ X.late=1; hStars(J,1,'Jewel store robbery',3,S.fx,S.fz); } },tick:()=>!WA.stars},
  {o:'Take the stones to the fence in Kensington Market',tg:()=>fence,r:4,tick:()=>!WA.stars&&inMk(fence.x,fence.z,5,true)}]; };

// ---- The Bay Street Job ----
HPREP.bank=[J=>{ const B=HSHOP('bank'), sp=hCurb(J.R,B.fx,B.fz,350,700), lk=hjStash('lockup'), X=J.x;
  const live=()=>X.v&&!X.v.removed&&!X.v.wrecked&&!X.v.exploded;
  return [
  {o:J=>X.v?`Take the van with the drill${gLeft(J.gs)?` · ${gLeft(J.gs)} ${gLeft(J.gs)===1?'guard':'guards'}`:''}`:'Find the van with the vault drill',mk:false,tg:()=>live()?X.v.pos:sp,
   tick(J){ const pp=playerPos(); if(!X.v&&hyp(sp.x-pp.x,sp.z-pp.z)<170){ X.v=hjCar(J,'van','#3a3f47',sp); for(let k=0;k<3;k++){ const a=k/3*TAU+.4; const g=gSpawn(sp.x+Math.sin(a)*6,sp.z+Math.cos(a)*6,a,{r:26}); if(g) J.gs.push(g); } }
     gTick(J.gs); if(X.v&&!live()){ hjLose(J,'The drill went up with the van.'); return false; } return !!X.v&&P.car===X.v; }},
  {o:'Lose the cops',lead:true,tick:()=>!WA.stars},
  {o:'Bring the drill to the lockup',tg:()=>lk,r:5,
   tick(J){ if(X.v&&!live()){ hjLose(J,'The drill went up with the van.'); return false; } return P.car===X.v&&!WA.stars&&inMk(lk.x,lk.z,6,true); },
   off(){ if(P.car===X.v) exitCar(true); }}]; },
 J=>{ const sp=hCurb(J.R,0,-360,15,70), st=hjStash('bank'), X=J.x, ct=SPEC.muscle?'muscle':'sports';
  const live=()=>X.v&&!X.v.removed&&!X.v.wrecked&&!X.v.exploded;
  return [
  {o:'Steal the black muscle car in Yorkville',mk:false,tg:()=>live()?X.v.pos:sp,on(J){ X.v=hjCar(J,ct,'#101114',sp); },
   tick(J){ if(!live()){ hjLose(J,'The car is wrecked. Rook wanted it clean.'); return false; } if(P.car===X.v){ if(!X.al){ X.al=1; addStars(2,'Car alarm'); } return true; } return false; }},
  {o:'Lose the cops',lead:true,tick:()=>!WA.stars},
  {o:'Leave the switch car in the spot near the bank',tg:()=>st,r:4,
   tick(J){ if(!live()){ hjLose(J,'The car is wrecked.'); return false; } return P.car===X.v&&!WA.stars&&inMk(st.x,st.z,5,true); },
   off(){ if(P.car===X.v) exitCar(true); }}]; }];
HFIN.bank=J=>{ const B=HSHOP('bank'), st=hjStash('bank'), drop=hCurb(J.R,B.fx,B.fz,450,800), X=J.x, door={x:B.fx,z:B.fz}, D=HX.drill;
  HX.carts.forEach(c=>hjLoot(J,'cart',c[0],c[1],J.H.pay/HX.carts.length));
  J.undo.push(()=>{ hVault(false); hTellers(false); if(HX.drillM) HX.drillM.visible=false; });
  const live=()=>X.v&&!X.v.removed&&!X.v.wrecked&&!X.v.exploded, atDrill=r=>hyp(D[0]-P.x,D[1]-P.z)<r;
  return [
  {o:'Go to the Bank of Upper Canada on Bay Street',tg:()=>door,r:2.5,on(J){ X.v=hjCar(J,SPEC.muscle?'muscle':'sports','#101114',st); hVault(false); hTellers(false); },tick:()=>inShop(B,P.x,P.z)},
  {o:'Hold up the bank: aim your gun at the tellers',mk:false,
   tick(J,dt){ if(inShop(B,P.x,P.z)&&P.weapon!=='fists'&&(P.aiming||P.fireT>0)) X.aim=(X.aim||0)+dt; return X.aim>1.5; },
   off(J){ hTellers(true); scare(B.fx,B.fz,30); hStars(J,3,'Bank robbery',3,B.fx,B.fz); alarmSfx(true,B.fx,B.fz); setTimeout(()=>alarmSfx(false),60000); }},
  {o:()=>X.dr>0?`Drilling the vault: ${Math.floor(X.dr*100)}%${atDrill(2.8)?'':' · get back to the drill!'}`:'Set up the drill on the vault door',r:1.1,
   tg:()=>({x:D[0],z:D[1]}),
   on(){ X.dr=0; X.wave=0; },
   use(){ if(X.dr>0||!atDrill(1.8)||P.mode!=='foot') return false; X.dr=.001; if(HX.drillM) HX.drillM.visible=true; toast('Drill on. Stay close and keep them off you.','gold'); return true; },
   hint(){ return X.dr>0||!atDrill(1.8)?null:btnK('use')+' set up the drill'; },
   tick(J,dt){ if(!(X.dr>0)) return false; if(atDrill(2.8)) X.dr+=dt/32;
     const w=Math.floor(X.dr*3); if(w>X.wave&&X.dr<1){ X.wave=w; for(const s of [-1,1]){ const p=toW(B,s*1.8,.9); const g=gSpawn(p[0],p[1],Math.atan2(-B.n[0],-B.n[1]),{chase:true}); if(g) J.gs.push(g); } toast('Bank security is coming in!','red'); }
     return X.dr>=1; },
   off(){ if(HX.drillM) HX.drillM.visible=false; hVault(true); }},
  {o:J=>`Grab the cash carts: ${J.bags} of 4`,mk:false,tg:J=>hjNext(J),on(J){ for(const L of J.loot) hjShow(L,L.x,L.z); },tick(J){ hjWalk(J); return J.bags>=4; }},
  {o:'Get to the switch car',mk:false,tg:()=>live()?X.v.pos:st,
   on(J){ hStars(J,1,'Bank robbery',4,B.fx,B.fz); },
   tick(J){ if(!live()) return !WA.stars; if(P.car===X.v){ if(WA.stars>1){ WA.heat=Math.min(WA.heat,HEAT_T[1]); WA.stars=WA.sStars=1; toast('Switched cars. They\'re looking for the wrong one.','gold'); } return true; } return false; }},
  {o:'Lose the cops',lead:true,tick:()=>!WA.stars},
  {o:'Take the cash to the drop',tg:()=>drop,r:5,tick:()=>!WA.stars&&inMk(drop.x,drop.z,6,true)}]; };

// ---- Game Night ----
HPREP.game=[J=>{ const sp=hCurb(J.R,STADIUM.cx,STADIUM.cz,300,600), X=J.x; hjLoot(J,'card',sp.x,sp.z,0);
  const spawn=J=>{ X.sp=1; hjCar(J,'suv','#141518',sp); for(let k=0;k<4;k++){ const a=k/4*TAU+.3; const g=gSpawn(sp.x+Math.sin(a)*5.5,sp.z+Math.cos(a)*5.5,a,{r:28,hp:k?100:180}); if(g){ J.gs.push(g); if(!k) X.boss=g; } } };
  return [
  {o:J=>X.sp?`Take the keycard off the security boss · ${gLeft(J.gs)} ${gLeft(J.gs)===1?'guard':'guards'}`:'Find the security boss',mk:false,tg:()=>X.boss&&offUp(X.boss)?{x:X.boss.x,z:X.boss.z}:sp,
   tick(J){ const pp=playerPos(); if(!X.sp&&hyp(sp.x-pp.x,sp.z-pp.z)<170) spawn(J); if(!X.sp) return false; gTick(J.gs);
     const b=X.boss; if(!b||!offUp(b)){ hjShow(J.loot[0],b?b.x:sp.x+2,b?b.z:sp.z); return true; } return false; }},
  {o:'Pick up the keycard',mk:false,tg:J=>J.loot[0].taken?null:J.loot[0],
   tick(J){ if(!J.loot[0].g) hjShow(J.loot[0],sp.x+2,sp.z); if(J.st<.2) return false; hjWalk(J); gTick(J.gs); return J.loot[0].taken; }},
  {o:'Lose the cops',lead:true,tick:()=>!WA.stars}]; }];
HFIN.game=J=>{ const G=HX.office, X=J.x, drop={x:330,z:326};
  for(let i=0;i<3;i++) hjLoot(J,'bag',G.front.x+(i-1)*.85,G.front.z-.2,J.H.pay/3);
  J.undo.push(()=>hSafe(false));
  const live=()=>X.v&&!X.v.removed&&!X.v.wrecked&&!(X.v.sinkT>=0), atSafe=r=>hyp(G.front.x-P.x,G.front.z-P.z)<r;
  const spawn=J=>{ X.sp=1; for(const p of G.posts){ const g=gSpawn(p[0],p[1],p[2],{r:26}); if(g) J.gs.push(g); } };
  return [
  {o:'Go to the SkyLid box office on Front St',tg:()=>G.door,r:2.5,on(J){ X.q=hjQuay(); X.v=hjBoat(J,'#141518',X.q); hSafe(false); },
   tick(J){ const pp=playerPos(), d=hyp(G.door.x-pp.x,G.door.z-pp.z); if(!X.sp&&d<150) spawn(J); if(X.sp) gTick(J.gs); return inShop(G.S,P.x,P.z,1)||(J.st>1&&!gLeft(J.gs)&&d<12); }},
  {o:J=>`Take out the security: ${gLeft(J.gs)} left`,mk:false,tg:J=>gLeft(J.gs)<=2&&gNear(J.gs)||G.door,tick(J){ if(!X.sp) spawn(J); gTick(J.gs); return !gLeft(J.gs); }},
  {o:()=>X.cr>0?`Cracking the safe: ${Math.floor(X.cr*100)}%${atSafe(2.8)?'':' · get back to the safe!'}`:'Swipe the keycard and crack the safe',r:1.1,tg:()=>G.front,
   on(){ X.cr=0; X.wave=0; },
   use(J){ if(X.cr>0||!atSafe(1.8)||P.mode!=='foot') return false; X.cr=.001; toast('The card works. Now the dial. Stay close.','gold'); hStars(J,2,'Stadium robbery',2,G.door.x,G.door.z); return true; },
   hint(){ return X.cr>0||!atSafe(1.8)?null:btnK('use')+' crack the safe'; },
   tick(J,dt){ if(!(X.cr>0)) return false; if(atSafe(2.8)) X.cr+=dt/26;
     const w=Math.floor(X.cr*3); if(w>X.wave&&X.cr<1){ X.wave=w; for(let k=0;k<2;k++){ const p=G.posts[(w*2+k)%G.posts.length]; const g=gSpawn(p[0],p[1],p[2],{chase:true}); if(g) J.gs.push(g); } toast('More security!','red'); }
     return X.cr>=1; },
   off(){ hSafe(true); }},
  {o:J=>`Grab the cash: ${J.bags} of 3`,mk:false,tg:J=>hjNext(J),on(J){ for(const L of J.loot) hjShow(L,L.x,L.z); },tick(J){ hjWalk(J); return J.bags>=3; }},
  {o:'Get to the boat at the quay',mk:false,tg:()=>live()?X.v.pos:X.q,on(J){ hStars(J,1,'Stadium robbery',3,G.door.x,G.door.z); },tick:()=>!!(P.car&&P.car.s.boat)},
  {o:()=>WA.stars?'Lose the cops on the water, then get to Ward\'s Island':'Take the boat to Ward\'s Island',tg:()=>drop,r:9,tick:()=>!!(P.car&&P.car.s.boat)&&!WA.stars&&inMk(drop.x,drop.z,11,true)}]; };

// ---- starting, joining, the menu ----
function hjBegin(J){ const A=hjAct(J); J.A=A; if(!actStart(A)) return false; return true; }
function heistBegin(H,pi,fin){ if(!ONL.on) return; const rk=onlRank();
  if(rk<H.r){ toast(`${H.nm} unlocks at rank ${H.r}.`,'red'); return; }
  if(ONL.act){ toast(ONL.act.nm+' is still on. Finish it or call it off first.','red'); return; }
  const st=heistState(H); if(st.cd>0){ toast(`Rook: "Give it ${mmss2(st.cd)}. Too hot right now."`,'red'); return; }
  let kind='f'; if(pi==null&&!fin&&st.prep) pi=H.preps.indexOf(st.prep); if(pi!=null&&pi>=0) kind='p'; else pi=0;
  if(kind==='p'&&hSt(H).p[H.preps[pi].id]){ toast('That prep is already done.',''); return; }
  if(kind==='f'&&!st.ready){ toast('Finish the preps first.','red'); return; }
  if(!hjOK(H)){ toast('That job isn\'t available right now.','red'); return; }
  const J=hjNew(H,kind,pi,true,(Math.random()*2147483647)|0,null); if(!hjBegin(J)) return;
  if(state==='menu') closeMenu();
  banner(hjName(H,kind,pi),kind==='p'?H.preps[pi].d:H.desc,'gold'); hjGo(J,0);
  if(netOn()&&HN().roster.size>1){ HN().send({t:'hz',hid:H.id,k:kind,pi}); setTimeout(()=>toast('Other players can join your crew from their Online menu.','gold'),1500); } }
function heistInv(){ const I=HJ.inv, N=HN(); if(!I||!ONL.on||!N||!netOn()||!N.roster.has(I.from)||performance.now()-I.at>180000) return null;
  const H=HEISTS.find(h=>h.id===I.hid); return H?{from:I.from,nm:hjName(H,I.k,I.pi),H}:null; }
function heistJoin(){ const I=heistInv(); if(!I) return; if(ONL.act){ toast('Finish what you\'re doing first.','red'); return; }
  HJ.want=I.from; HN().to(I.from,{t:'hj',hid:I.H.id}); toast('Asking '+netName(I.from)+' to join the crew...',''); if(state==='menu') closeMenu(); }
function heistMenu(){ if(!ONL.on) return;
  openMenu({title:'Heists',verb:'choose',sub:'Rook\'s jobs. Preps first, then the finale. Other players can join your crew, and everyone gets paid.',build:()=>{ const rk=onlRank(), L=[], busy=!!ONL.act, I=heistInv();
    if(I) L.push({head:true,label:'Invite'},{label:`Join ${netName(I.from)}'s crew`,sub:I.nm+' · your cut is '+Math.round(HCUT*100)+'% of their take',right:'Join',dis:busy,why:'Finish what you\'re doing first.',fn:()=>{ heistJoin(); return false; }});
    for(const H of HEISTS){ const s=hSt(H), st=heistState(H);
      L.push({head:true,label:`${H.nm} · up to ${money(H.pay)}`});
      if(rk<H.r){ L.push({label:H.desc,sub:'Unlocks at rank '+H.r,right:'Rank '+H.r,dis:true,why:'Reach rank '+H.r+' first.'}); continue; }
      if(st.cd>0){ L.push({label:H.desc,sub:'Rook needs time before she runs this one again',right:mmss2(st.cd),dis:true,why:'Too hot right now. Try another job.'}); continue; }
      H.preps.forEach((p,i)=>{ const done=!!s.p[p.id]; L.push({label:'Prep: '+p.nm,sub:p.d,right:done?'✓ Done':'Start',dis:done||busy,why:done?'Done. On to the next one.':'Finish what you\'re doing first.',fn:()=>{ heistBegin(H,i); return false; }}); });
      const ready=H.preps.every(p=>s.p[p.id]);
      L.push({label:H.preps.length?'Finale: '+H.nm:'Start: '+H.nm,sub:ready?H.desc:'Do the preps first',right:ready?'Start':'Locked',dis:!ready||busy,why:busy?'Finish what you\'re doing first.':'Do the preps first.',fn:()=>{ heistBegin(H,null,true); return false; }}); }
    if(ONL.act&&ONL.act.kind==='heist') L.unshift({head:true,label:'Right now'},{label:'Call off: '+ONL.act.nm,sub:'You lose this attempt',right:'›',fn:()=>{ actAbort('Called off.'); return false; }});
    return L; }}); }

// ---- the crew's messages ----
function heistMsg(m){ if(!ONL.on) return; const N=HN(), f=m.f, J=hjCur();
  switch(m.t){
    case 'hz': { const H=HEISTS.find(h=>h.id===m.hid); if(!H) return; const k=m.k==='p'?'p':'f', pi=clamp(m.pi|0,0,4); HJ.inv={from:f,hid:H.id,k,pi,at:performance.now()};
      netFeed(`${netTag(f)} is starting <b>${nesc(hjName(H,k,pi))}</b>. Join from the Online menu`); break; }
    case 'hj': { if(!J||!J.lead){ N.to(f,{t:'hf',why:'That job is over.'}); return; } if(J.crew.size>=3&&!J.crew.has(f)){ N.to(f,{t:'hf',why:'The crew is full.'}); return; }
      J.crew.set(f,1); netFeed(`${netTag(f)} joined your crew`); hjSync(J); break; }
    case 'hs': { const H=HEISTS.find(h=>h.id===m.hid); if(!H) return; const s=clamp(m.s|0,0,40);
      if(J&&!J.lead&&J.leader===f){ if(s>J.s) hjGo(J,s); J.bags=m.b|0; J.take=m.tk|0; J.T=m.T|0; J.n=m.n|0; hjLT(J,m.lt|0); return; }
      if(!ONL.act&&HJ.want===f){ HJ.want=null; const k=m.k==='p'?'p':'f', pi=clamp(m.pi|0,0,4); if(k==='p'&&!H.preps[pi]) return;
        const nJ=hjNew(H,k,pi,false,m.sd|0,f); if(!hjBegin(nJ)) return; nJ.bags=m.b|0; nJ.take=m.tk|0; nJ.T=m.T|0; nJ.n=m.n|0; hjGo(nJ,s); hjLT(nJ,m.lt|0);
        banner('Crew: '+hjName(H,k,pi),`You're in ${netName(f)}'s crew. Follow the objective. Your cut: ${Math.round(HCUT*100)}% of their take.`,'gold'); } break; }
    case 'hx': { if(!J||!J.lead||!J.crew.has(f)) return; if(m.s!=null&&(m.s|0)===J.s){ const S=J.steps[J.s]; if(S&&!S.lead) hjGo(J,J.s+1); }
      if(m.l!=null) hjTake(J,m.l|0,false); if(m.d) J.pen=Math.max(.5,J.pen-.1); if(m.r&&J.H.id==='sweep'&&J.s===0){ J.n=(J.n|0)+1; hjSync(J); } break; }
    case 'hq': { if(J&&J.lead&&J.crew.delete(f)) netFeed(`${netTag(f)} left your crew`); break; }
    case 'hf': { if(J&&!J.lead&&J.leader===f){ banner('Heist failed',String(m.why||'').slice(0,90),'red'); actEnd(); } else if(HJ.want===f){ HJ.want=null; toast(String(m.why||'Couldn\'t join.').slice(0,90),'red'); } break; }
    case 'he': { if(!J||J.lead||J.leader!==f) return; const H=J.H, rp=clamp(m.rp|0,0,6000);
      if(m.k==='p'){ onlRP(rp,'Prep done'); banner('Prep done','Nice work. '+netName(f)+' is one step closer.','gold'); actEnd(); return; }
      let p=clamp(m.p|0,0,200000); const lp=NET.rp.get(f), pp=playerPos(), far=lp&&rpLive(lp)&&hyp(lp.x-pp.x,lp.z-pp.z)>300; if(far) p=Math.round(p/3/50)*50;
      hSt(H).cd=Math.max(+hSt(H).cd||0,ONL.op.play+H.cd); ONL.op.st.heists++; onlPay(p,'Heist cut',rp);
      celebrate({kick:'Heist complete',title:H.nm,pay:p,rp,line:far?'Your cut. You weren\'t there at the end, so Rook paid you less.':'Your cut.'}); if(HSA()) try{ HSAudio.stinger('mission_pass'); }catch(e){} opSave(true); actEnd(); break; }
    default: break; } }
function heistLeave(id){ if(HJ.inv&&(id===-1||HJ.inv.from===id)) HJ.inv=null; if(HJ.want===id||id===-1) HJ.want=null; const J=hjCur(); if(!J) return;
  if(J.lead){ if(id===-1) J.crew.clear(); else if(J.crew.delete(id)) netFeed(`${netTag(id)} left your crew`); }
  else if(id===-1||J.leader===id){ banner('Heist over','The crew leader left the game.','red'); actEnd(); } }

// ---- shooting or punching the jewellery cases, the vault door, the keycard ----
mod({
  update(dt){ const V=HX.vault; if(V&&V.o!==V.want){ V.o=clamp(V.o+Math.sign(V.want-V.o)*dt*.45,0,1); V.g.position.set(V.x0+V.ax*2.75*V.o,1.36,V.z0+V.az*2.75*V.o); if(HX.vcol) HX.vcol.h=V.o>.8?0:V.H; }
    const dm=HX.drillM; if(dm&&dm.visible&&Math.random()<dt*7) flash(dm.position.x,1.36,dm.position.z,.45,'#ffd27a',.04);
    const J=hjCur(); if(J) for(const L of J.loot) if(L.kind==='card'&&L.g) L.g.rotation.y+=dt*2; },
  ray(R,best){ const J=hjCur(); if(!J||!J.x.smash) return null; let out=null;
    for(const L of J.loot){ if(L.kind!=='case'||L.taken) continue; const ox=L.x-R.ox, oy=1.05-R.oy, oz=L.z-R.oz, b=ox*R.dx+oy*R.dy+oz*R.dz; if(b<0||b>best+.6) continue;
      const c2=ox*ox+oy*oy+oz*oz-b*b; if(c2>.3) continue; const t=b-Math.sqrt(.3-c2); if(t<best&&(!out||t<out.t)) out={t,kind:'target',hit:{onHit:()=>hjGrab(J,L.i)}}; }
    return out; },
  punch(fx,fz){ const J=hjCur(); if(!J||!J.x.smash) return false;
    for(const L of J.loot){ if(L.kind!=='case'||L.taken) continue; const dx=L.x-P.x, dz=L.z-P.z, d=hyp(dx,dz); if(d<1.8&&(dx*fx+dz*fz)/(d||1)>.2){ hjGrab(J,L.i); return true; } }
    return false; }
});

