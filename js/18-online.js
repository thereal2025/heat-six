// Heat Six · Playing with friends: other players, races, deathmatches.
// ================= online: play with friends (net.js / window.HSNet carries the messages) =================
// Everyone runs their own city (traffic, people, cops and story missions are each player's own) and sends where they are
// ten times a second; everyone else draws them. Damage is decided by the shooter and taken by the victim: you see a hit
// land, you tell them, their game takes it. The host keeps score (kills, deaths, bounties) and runs the online jobs.
const NETPAL=['#e63946','#3a86ff','#2ec4b6','#8338ec','#ff7f11','#06d6a0','#ff4fa3','#eeeeee'], NETPN=['red','blue','teal','purple','orange','green','pink','white'];
const NETKILL=500, NETBOUNTY=1000, NETDM=100, NETDMWIN=3000, RACEPAY=[2000,1000,500];
const NRACE=[ // checkpoints on street corners (x = i*80, z = j*80); the first is the start line, the last is the finish
  {nm:'Lake Shore Sprint',pts:[[-320,240],[-80,240],[160,240],[320,240],[320,80],[0,80],[0,0],[-160,0]]},
  {nm:'Downtown Loop',pts:[[80,-320],[80,-160],[80,0],[80,160],[0,160],[0,80],[-160,80],[-160,-80],[-160,-320],[80,-320]]},
  {nm:'Don Valley Dash',pts:[[560,-320],[400,-320],[400,-80],[400,160],[240,160],[240,0],[80,0]]}];
const NDM=[{nm:'Chinatown Crossfire',x:-160,z:-80,r:75},{nm:'Financial District',x:0,z:80,r:75},{nm:'Old Town Brawl',x:240,z:80,r:75}];
const NET={from:'start',busy:false,view:'main',rp:new Map(),hit:null,down:false,pvp:false,refund:0,dmSpawn:false,passive:false,passT:-1e9,
  lx:0,lz:0,lt:0,sendI:0,hostI:0,stats:new Map(),job:null,jh:null,wpt:false,my:{cp:1,fin:false},code:'',cdT:[]};
const HN=()=>window.HSNet||null;
function netOn(){ const N=HN(); return !!(N&&N.on); }
const netInGame=()=>!$('hud').hidden; // past the title screen
const wOK=w=>typeof w==='string'&&Object.prototype.hasOwnProperty.call(WEAPONS,w);
const r2=v=>Math.round((+v||0)*100)/100;
const nesc=t=>String(t).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
function netPl(id){ const N=HN(); return N&&N.roster.get(id)||null; }
function netName(id,obj){ const N=HN(); if(N&&id===N.me) return obj?'you':'You'; const p=netPl(id); return p?p.name:'Someone'; }
function netCol(id){ const p=netPl(id); return NETPAL[(p?p.col:0)%8]; }
const netTag=(id,obj)=>`<span style="--c:${netCol(id)}">${nesc(netName(id,obj))}</span>`;
function netMyName(){ if(SETT.netName) return SETT.netName; const C=HSC(), u=C&&C.user();
  let n=u&&u.email?u.email.split('@')[0].replace(/[^A-Za-z0-9_-]/g,''):''; if(!n) n='Player'+(100+Math.random()*900|0);
  return (n.charAt(0).toUpperCase()+n.slice(1)).slice(0,14); }
const netStat=id=>{ let s=NET.stats.get(id); if(!s){ s={k:0,d:0,stk:0,bty:0}; NET.stats.set(id,s); } return s; };
const netBty=id=>{ const s=NET.stats.get(id); return s?s.bty:0; };
// jobs: am I in one, and are two players on the same side right now (racers can't hurt each other)
function netInJob(){ const j=NET.job; return !!(j&&j.mine&&(j.ph==='count'||j.ph==='run')); }
function netAlly(id){ const j=NET.job; return !!(j&&j.kind==='race'&&(j.ph==='count'||j.ph==='run')&&j.mine&&j.parts.includes(id)); }
function netSafe(id){ const rp=NET.rp.get(id); return NET.passive||!!(rp&&rp.s&&rp.s.pa)||netAlly(id); } // no damage either way

// ---- other players: a person in their colour, the car they're driving, a name tag ----
const NETCAP=new THREE.BoxGeometry(.48,.14,.5), NV3=new THREE.Vector3();
function rpGet(id){ let rp=NET.rp.get(id); if(rp) return rp; const pl=netPl(id); if(!pl) return null;
  const col=NETPAL[pl.col%8], skin=SKINS[(id*3)%SKINS.length], pr=makePerson(col,'#22262d',skin,{cap:col,wear:'hoodie',shoes:'#f1efe9'}); pr.g.rotation.order='YXZ'; pr.g.visible=false; scene.add(pr.g);
  const cap=new THREE.Mesh(NETCAP,lam(col)); cap.position.set(0,2.0,.04); pr.g.add(cap);
  const guns={}; for(const k of WORDER.slice(1)){ const g=makeGun(k); g.position.set(0,-.72,.02); g.visible=false; pr.AR.add(g); guns[k]=g; }
  const tag=document.createElement('div'); tag.className='ntag'; tag.style.setProperty('--c',col); tag.innerHTML='<b></b><small></small><i><u></u></i>'; tag.hidden=true; $('ntags').appendChild(tag);
  rp={id,col,skin,pr,guns,tag,tagK:'',s:null,t:0,x:0,y:0,z:0,h:0,ph:0,punchT:0,car:null,carKey:'',seen:false,gunK:''};
  NET.rp.set(id,rp); return rp; }
function rpDrop(id){ const rp=NET.rp.get(id); if(!rp) return; scene.remove(rp.pr.g); if(rp.car) scene.remove(rp.car.mesh); rp.tag.remove(); NET.rp.delete(id); }
function rpCar(rp,s){ // build the ride they're in (it's only a picture: it lives outside the traffic list)
  if(rp.car){ scene.remove(rp.car.mesh); rp.car=null; }
  rp.carKey=s.m==='c'?s.vt+'|'+(s.vr||''):''; if(!rp.carKey) return;
  const S=SPEC[s.vt]; if(!S) return; const col=s.vc||'#888888'; let m;
  try{ m=S.make?S.make(col):S.bike?bikeMesh(col):carMesh(s.vt,col,s.vr||''); }catch(e){ return; }
  m.g.rotation.order='YXZ'; scene.add(m.g);
  const v={type:s.vt,s:S,m,mesh:m.g,pos:m.g.position,h:s.h,pitch:0,lean:0,win:m.cabM?[1,1,0,0,1,S.cargo?0:1]:[0,0,0,0,0,0],driver:true,deadDriver:false,fallen:false,vx:0,vz:0,vc:col,wn:-1};
  dressDriver(v,rp.col,rp.skin,null); poseDriver(v,false); m.drv.g.visible=true; v.pos.set(s.x,s.y||0,s.z); m.g.rotation.y=s.h; rp.car=v; }
function rpState(id,s){ if(!isFinite(s.x)||!isFinite(s.z)) return; const rp=rpGet(id); if(!rp) return;
  if(!rp.seen||hyp(s.x-rp.x,s.z-rp.z)>40){ rp.x=s.x; rp.z=s.z; rp.y=+s.y||0; rp.h=+s.h||0; } // first sight, or they jumped across town
  rp.seen=true; rp.s=s; rp.t=performance.now();
  if((s.m==='c'?s.vt+'|'+(s.vr||''):'')!==rp.carKey) rpCar(rp,s);
  const v=rp.car; if(v){ if(s.vc&&s.vc!==v.vc){ v.vc=s.vc; v.m.body.color.set(s.vc); }
    if(v.m.cabM&&s.wn!=null&&s.wn!==v.wn){ v.wn=s.wn; for(const f of WINF){ if(f===5&&v.s.cargo) continue; const has=!!(s.wn&(1<<f)); if(has&&v.lb&&performance.now()-(v.lb[f]||0)<1500) continue; if(has!==!!v.win[f]){ v.win[f]=has?1:0; v.m.cabM[f]=has?GLASSW:NOMAT; } } } }
  if(s.w!==rp.gunK){ rp.gunK=s.w; for(const k in rp.guns) rp.guns[k].visible=k===s.w; } }
const rpLive=rp=>rp.seen&&rp.s&&performance.now()-rp.t<4000;
function rpTick(dt){ const now=performance.now();
  for(const rp of NET.rp.values()){ const s=rp.s; if(!s) continue;
    const age=Math.min(.3,(now-rp.t)/1000), k=Math.min(1,dt*12), live=now-rp.t<4000; // aim a little ahead of the last report, then glide there
    rp.x+=(s.x+(s.vx||0)*age-rp.x)*k; rp.z+=(s.z+(s.vz||0)*age-rp.z)*k; rp.y+=((+s.y||0)-rp.y)*k; rp.h+=angDiff(rp.h,+s.h||0)*k;
    const v=rp.car, inCar=s.m==='c'&&!!v, hide=!live||s.cu||s.m==='r'||s.hd, pr=rp.pr;
    if(v){ v.mesh.visible=live&&!s.cu; v.pos.set(rp.x,rp.y,rp.z); v.h=rp.h; v.vx=s.vx||0; v.vz=s.vz||0; v.lean=+s.ln||0; v.mesh.rotation.set(+s.rx||0,rp.h,+s.rz||0);
      if(v.m.inner) v.m.inner.rotation.z=v.lean; if(v.m.hl) v.m.hl.visible=NIGHT>.35&&live;
      if(v.m.rotor){ v.m.rotor.rotation.y+=dt*30; if(v.m.tail) v.m.tail.rotation.x+=dt*40; } if(v.m.prop) v.m.prop.rotation.z+=dt*35;
      v.m.drv.up.rotation.y=s.ab?clamp(+s.ay||0,-1.4,1.4):0; }
    pr.g.visible=!hide&&!inCar; if(!pr.g.visible) continue;
    pr.g.position.set(rp.x,rp.y,rp.z);
    if(s.ko){ pr.g.rotation.set(-Math.PI/2,rp.h,0); pr.g.position.y=rp.y+.15; animLimbs(pr,0,0); continue; }
    pr.g.rotation.set(+s.fl||0,rp.h,0); const sp=hyp(s.vx||0,s.vz||0); rp.ph+=sp*dt*1.9; animLimbs(pr,rp.ph,sp>.4?Math.min(1,sp/7):0);
    if(rp.punchT>0){ rp.punchT-=dt; pr.AR.rotation.x=-1.6*Math.sin(Math.PI*Math.max(0,rp.punchT)/.35); }
    else if(s.a&&s.w!=='fists'){ pr.AR.rotation.x=-Math.PI/2-(+s.p||0); pr.AL.rotation.x=-1.1; } } }
// name tags: drawn after each frame, so they sit exactly on the picture
function netTags(){ requestAnimationFrame(netTags);
  const box=$('ntags'), show=netOn()&&state==='play'&&!CUT.on&&!P.scoped; if(box.hidden===show) box.hidden=!show; if(!show) return;
  const pp=playerPos(), W=innerWidth, H=innerHeight;
  for(const rp of NET.rp.values()){ const s=rp.s, t=rp.tag;
    if(!rpLive(rp)||s.cu){ if(!t.hidden) t.hidden=true; continue; }
    const d=hyp(rp.x-pp.x,rp.z-pp.z), top=rp.y+(s.m==='c'&&rp.car?(rp.car.s.custom?4:2.7):(s.ko?.9:2.5));
    NV3.set(rp.x,top,rp.z).project(camera); if(d>180||NV3.z>1){ if(!t.hidden) t.hidden=true; continue; }
    t.hidden=false; t.style.transform=`translate(${((NV3.x+1)/2*W).toFixed(1)}px,${((1-NV3.y)/2*H).toFixed(1)}px) translate(-50%,-100%) scale(${clamp(1.2-d/170,.62,1.1).toFixed(2)})`;
    const b=netBty(rp.id), sub=s.ps?'Paused':s.ko?'Down':s.pa?'Passive':b?money(b)+' bounty':s.st?'★'.repeat(Math.min(6,s.st)):s.rk?'Rank '+(s.rk|0):'', key=netName(rp.id)+'|'+sub+'|'+(s.hp|0);
    if(key!==rp.tagK){ rp.tagK=key; t.querySelector('b').textContent=netName(rp.id); t.querySelector('small').textContent=sub; t.querySelector('u').style.width=clamp(s.hp|0,0,100)+'%';
      t.classList.toggle('pas',!!s.pa||!!s.ps); t.classList.toggle('bty',!!b&&!s.pa); } } }
requestAnimationFrame(netTags);

// ---- what we send: where we are, 10 times a second ----
function netSend(){ const N=HN(); if(!netOn()||!netInGame()) return;
  const c=P.car, now=performance.now(), s={t:'s',hp:Math.round(Math.max(0,P.hp)),ca:Math.round(P.cash),st:WA.stars,w:P.weapon,
    pa:NET.passive?1:0,ps:state!=='play'?1:0,ko:P.lock>0&&!P.respawned?1:0,cu:CUT.on?1:0,hd:(P.hideDev||(ONL.on&&ONL.inside))?1:0}; if(ONL.on) s.rk=onlRank();
  if(c&&P.mode==='car'){ s.m='c'; s.x=r2(c.pos.x); s.z=r2(c.pos.z); s.y=r2(c.pos.y); s.h=r2(c.h); s.vx=r2(c.vx); s.vz=r2(c.vz); s.vt=c.type;
    s.vr=c.role==='cop'||c.role==='ems'||c.role==='fire'?c.role:''; s.vc='#'+c.m.body.color.getHexString(); s.rx=r2(c.mesh.rotation.x); s.rz=r2(c.mesh.rotation.z);
    if(c.m.inner) s.ln=r2(c.m.inner.rotation.z); s.wn=c.win.reduce((a,b,i)=>a|(b?1<<i:0),0); if(P.dbAim||P.aimT>0){ s.ab=1; s.ay=r2(P.dbYaw); } }
  else { s.m=P.mode==='ride'?'r':'f'; s.x=r2(P.x); s.z=r2(P.z); s.y=r2(P.fly?P.fly.y-.15:pY()); s.h=r2(P.h);
    const el=Math.max(.05,(now-NET.lt)/1000); s.vx=r2(clamp((P.x-NET.lx)/el,-12,12)); s.vz=r2(clamp((P.z-NET.lz)/el,-12,12)); if(P.fly) s.fl=r2(P.fly.rx);
    if(P.aiming||P.aimT>0){ s.a=1; s.p=r2(P.pitch); } }
  NET.lx=P.x; NET.lz=P.z; NET.lt=now; N.send(s); }

// ---- fighting ----
function netHit(id,o){ o.t='hit'; HN().to(id,o); }
function netShotPerson(r,R){ const w=WEAPONS[P.weapon]; flash(r.x,r.y,r.z,.24,'#7a0f0f',.1); netHit(this.rp.id,{k:'b',d:w.dmg||25,w:P.weapon}); }
function netShotCar(r,R){ const w=WEAPONS[P.weapon], info=this.info, v=this.rp.car, id=this.rp.id;
  if(info.part==='glass'){ if(v&&v.win[info.face]){ v.win[info.face]=0; v.m.cabM[info.face]=NOMAT; (v.lb=v.lb||{})[info.face]=performance.now(); spawnShards(r.x,r.y,r.z,R.hx,R.hz,10); } netHit(id,{k:'g',fc:info.face,w:P.weapon}); }
  else if(info.part==='driver'){ flash(r.x,r.y,r.z,.24,'#7a0f0f',.1); netHit(id,{k:'b',d:w.dmg||25,w:P.weapon}); }
  else if(info.part==='tire'){ flash(r.x,r.y,r.z,.14,'#ffcf6a',.05); netHit(id,{k:'t',i:info.i,w:P.weapon}); }
  else if(info.part==='body'){ flash(r.x,r.y,r.z,.18,'#ffcf6a',.06); netHit(id,{k:'v',d:w.veh||6,w:P.weapon}); } }
// you were hit on their screen, but on yours there's a wall between you (they're a split second behind): walls win
function netWalled(id){ const rp=NET.rp.get(id); if(!rp||!rp.s||P.zone) return false; const pp=playerPos(), y=P.car&&P.mode==='car'?P.car.pos.y:pY(); return segHit(rp.x,rp.z,pp.x,pp.z,(rp.y||0)+1.4,y+1.2)<=1; }
const netShoved=()=>performance.now()-(NET.shoveT||-1e9)<1500; // another player's car just knocked you: what you hit next isn't your fault
function netGotHit(m){ const from=m.f; if(netSafe(from)||P.lock>0||CUT.on||!netInGame()||netWalled(from)) return;
  NET.hit={id:from,w:wOK(m.w)?m.w:'',t:performance.now()};
  const d=clamp(+m.d||0,0,300);
  if(m.k==='b') hurt(d);
  else if(m.k==='p'){ hurt(d); punchS(); if(P.mode==='foot'&&!P.fly){ P.x+=clamp(+m.fx||0,-1,1)*.9; P.z+=clamp(+m.fz||0,-1,1)*.9; resolve(P,.55); } }
  else if(P.car&&P.mode==='car'){ const v=P.car;
    if(m.k==='g'&&v.win[m.fc|0]){ breakWindow(v,m.fc|0,0,0); damage(v,1,0); } else if(m.k==='t'){ tireHit(v,clamp(m.i|0,0,3)); damage(v,1,0); } else if(m.k==='v') damage(v,d,0); } }
function netShotFx(m){ const o=m.o; if(!Array.isArray(o)||!wOK(m.w)) return; const pp=playerPos(); if(hyp(o[0]-pp.x,o[2]-pp.z)>220) return;
  flash(o[0],o[1],o[2],.28,'#fff2a0',.05); const w=WEAPONS[m.w]; if(w.snd) gunS(m.w,o[0],o[2],...w.snd);
  const e=m.e; if(Array.isArray(e)) for(let k=0;k+2<e.length&&k<30;k+=3) tracer(o[0],o[1],o[2],e[k],e[k+1],e[k+2]); }
function netBoom(m){ const x=+m.x, y=+m.y||1, z=+m.z, R=clamp(+m.R||9,1,16); if(!isFinite(x)||!isFinite(z)) return; const pp=playerPos(), dP=hyp(pp.x-x,pp.z-z); if(dP>400) return;
  fireball(x,z); flash(x,y,z,3.2,'#ffd27a',.16); shakeAmt=Math.max(shakeAmt,clamp(2-dP/25,0,1.6)); rumble(clamp(1-dP/45,0,1),1,400);
  if(HSA()) try{ HSAudio.explosion({x,z},1); }catch(e){} else { bang(1,1.3,500); thud(1); }
  for(const q of peds){ if(q.state!=='walk'&&q.state!=='flee') continue; const dx=q.x-x, dz=q.z-z, d=hyp(dx,dz); if(d<R){ q.state='fly'; q.vx=dx/(d||1)*9; q.vz=dz/(d||1)*9; q.vy=7; q.y=.1; } }
  if(netSafe(m.f)||P.lock>0||CUT.on||!netInGame()) return;
  if(!P.zone&&!blastHits(x,y,z,pp.x,pp.z,(P.car&&P.mode==='car'?P.car.pos.y:pY())+1.1)) return; // you were behind a wall
  NET.hit={id:m.f,w:'boom',t:performance.now()};
  if(P.car&&P.mode==='car'){ const v=P.car, d=hyp(v.pos.x-x,v.pos.z-z); if(d<R){ v.vx+=(v.pos.x-x)/(d||1)*(R-d)*1.4; v.vz+=(v.pos.z-z)/(d||1)*(R-d)*1.4; damage(v,(R-d)*10,0); } }
  else if(P.mode==='foot'&&dP<R*.8&&!P.zone){ hurt((R*.8-dP)*10); if(!P.fly&&P.lock<=0){ const k=1/(dP||1); P.fly={vx:(P.x-x)*k*8,vz:(P.z-z)*k*8,vy:5,y:.4+pY(),rx:0,down:0}; } } }
// bumping into each other: you're pushed out of their way; their car can run you over, shove your car, and plough through your traffic
function netBump(){ const pp=playerPos(), now=performance.now();
  for(const rp of NET.rp.values()){ const s=rp.s; if(!rpLive(rp)||s.cu||s.m==='r'||s.hd) continue;
    const v=s.m==='c'?rp.car:null, sp=v?hyp(v.vx,v.vz):0;
    if(v&&sp>2&&!v.s.air&&Math.abs(v.pos.x-pp.x)<230&&Math.abs(v.pos.z-pp.z)<230){ // their car on your streets
      for(const q of peds){ if(q.state==='fly'||q.state==='down') continue; const dx=q.x-v.pos.x, dz=q.z-v.pos.z; if(Math.abs(dx)>4||Math.abs(dz)>4) continue;
        if(touchCar(v,q.x,q.z,.32)){ q.state='fly'; q.vx=v.vx*.7+dx; q.vz=v.vz*.7+dz; q.vy=4+sp*.18; q.y=.1; } }
      for(const o of vehicles){ if(o.isPlayer||o.exploded||o.s.air) continue; const dx=o.pos.x-v.pos.x, dz=o.pos.z-v.pos.z, Rr=v.s.br+o.s.br; if(Math.abs(dx)>Rr||Math.abs(dz)>Rr||Math.abs(o.pos.y-v.pos.y)>1.2) continue;
        const h=boxHit(v,o); if(!h) continue; o.pos.x+=h.nx*h.ov; o.pos.z+=h.nz*h.ov; const rel=(o.vx-v.vx)*h.nx+(o.vz-v.vz)*h.nz;
        if(rel<0){ const j=-1.3*rel*v.s.mass/(v.s.mass+o.mass); o.vx+=h.nx*j; o.vz+=h.nz*j; if(-rel>6) damage(o,(-rel-6)*2,0); } } }
    if(Math.abs(rp.x-pp.x)>14||Math.abs(rp.z-pp.z)>14) continue;
    const safe=netSafe(rp.id);
    if(P.mode==='foot'&&!P.fly&&P.lock<=0&&!P.zone&&!lkHigh()){
      if(v){ if(v.pos.y-pY()>1.6) continue; const h=touchCar(v,P.x,P.z,.4); if(!h) continue; P.x+=h.nx*h.depth; P.z+=h.nz*h.depth;
        const into=v.vx*h.nx+v.vz*h.nz; if(!safe&&sp>6&&into>3&&(P.hurtCD||0)<=0){ NET.hit={id:rp.id,w:'car',t:now}; hurt(into*2.4); P.x+=h.nx*2; P.z+=h.nz*2; P.hurtCD=.6; thud(.6); } }
      else if(!s.ko&&s.m==='f'&&Math.abs(rp.y-pY())<1.5){ const dx=P.x-rp.x, dz=P.z-rp.z, d=hyp(dx,dz); if(d<.8&&d>1e-4){ const k=(.8-d)/d; P.x+=dx*k; P.z+=dz*k; } } }
    else if(P.car&&P.mode==='car'&&v){ const A=P.car; if(Math.abs(A.pos.y-v.pos.y)>1.2) continue; const h=boxHit(A,v); if(!h) continue;
      const ma=A.mass, mb=v.s.mass, ts=ma+mb; A.pos.x-=h.nx*h.ov*mb/ts; A.pos.z-=h.nz*h.ov*mb/ts; // they move themselves on their screen
      const rel=(v.vx-A.vx)*h.nx+(v.vz-A.vz)*h.nz;
      if(rel<0){ const j=-1.3*rel/(1/ma+1/mb); A.vx-=h.nx*j/ma; A.vz-=h.nz*j/ma; const imp=-rel; if(imp>3&&v.vx*-h.nx+v.vz*-h.nz>2) NET.shoveT=now;
        if(imp>6&&!safe){ NET.hit={id:rp.id,w:'car',t:now}; damage(A,(imp-6)*2,imp); } else if(imp>3){ thud(Math.min(1,imp/20)); } } } } }
// you went down: tell the host who did it (the last player who hurt you in the last 12 seconds)
function netDied(){ const N=HN(), h=NET.hit, now=performance.now(), cuffed=P.koKind==='cuffed';
  const k=!cuffed&&h&&now-h.t<12000&&N.roster.has(h.id)?h.id:0, j=NET.job, dm=!!(j&&j.kind==='dm'&&j.ph==='run'&&j.mine);
  NET.hit=null; NET.pvp=!!k||dm; NET.refund=NET.pvp&&!cuffed?Math.min(400,P.cash):0; NET.dmSpawn=dm;
  N.toHost({t:'kill',k,w:k?h.w:cuffed?'cuffed':''});
  if(k) setTimeout(()=>{ if(P.lock>0) banner('Wasted',netName(k)+' got you. No hospital bill: it was a fair fight.','red'); },30);
  else if(dm) setTimeout(()=>{ if(P.lock>0) banner('Down',"You'll be back in the arena in a second.",'red'); },30); }
// the host: score the kill, pay the killer (plus any bounty), and tell everyone
function hostKill(m){ const N=HN(), v=m.f, k=m.k&&m.k!==v&&N.roster.has(m.k)?m.k:0, J=NET.jh, sv=netStat(v);
  const dm=!!(J&&J.kind==='dm'&&J.ph==='run'&&J.parts.includes(v)&&(!k||J.parts.includes(k)));
  let pay=0, bty=0, nb=0; sv.d++; sv.stk=0;
  if(k){ const sk=netStat(k); sk.k++;
    if(dm){ J.kills[k]=(J.kills[k]||0)+1; pay=NETDM; }
    else { const now=performance.now(), vt=sk.vt||(sk.vt={}), again=!!vt[v]&&now-vt[v]<180000; vt[v]=now; // the same player again inside 3 minutes: no pay
      sk.stk++; bty=sv.bty||0; pay=(again?0:NETKILL)+bty; if(sk.stk>=3&&!sk.bty&&!again){ sk.bty=NETBOUNTY; nb=k; } } }
  const lost=!k&&sv.bty?sv.bty:0; if(!dm) sv.bty=0;
  netAll({t:'kd',v,k,w:m.w,pay,bty,lost,nb,st:netStatsOut()}); if(J&&dm) hostJobPush(); }
function netStatsOut(){ const o={}; for(const [id,s] of NET.stats) if(HN().roster.has(id)) o[id]=[s.k,s.d,s.bty]; return o; }
function netStatsIn(o){ if(!o||typeof o!=='object') return; for(const id in o){ const a=o[id], s=netStat(+id); s.k=a[0]|0; s.d=a[1]|0; s.bty=a[2]|0; } netPanels(); }
function netAll(m){ const N=HN(); N.send(m); m.f=N.me; netMsg(m); } // host: to everyone, itself included
function netKD(m){ const N=HN(), me=N.me, v=m.v, k=m.k; netStatsIn(m.st);
  const how=m.w==='car'?'ran over':m.w==='boom'?'blew up':m.w==='fists'?'knocked out':'killed', wn=wOK(m.w)&&m.w!=='fists'?` <em>· ${nesc(WEAPONS[m.w].name)}</em>`:'';
  if(k) netFeed(`${netTag(k)} ${how} ${netTag(v,true)}${wn}`); else netFeed(m.w==='cuffed'?`${netTag(v)} got busted`:`${netTag(v)} died`);
  if(v===me&&ONL.on) ONL.op.st.d++; if(k===me&&ONL.on){ ONL.op.st.k++; if(!m.pay) toast('No pay for the same player twice in 3 minutes','');}
  if(k===me&&m.pay){ if(ONL.on) onlPay(m.pay,'Player kill',75); else { P.cash+=m.pay; chime(); } toast(`+${money(m.pay)} · you took out ${netName(v)}`+(m.bty?` (bounty ${money(m.bty)})`:''),'green'); }
  if(m.bty&&k!==me) netFeed(`${netTag(k)} claimed the ${money(m.bty)} bounty on ${netTag(v,true)}`);
  if(m.lost) netFeed(`The bounty on ${netTag(v,true)} is gone`);
  if(m.nb){ if(m.nb===me) banner('Bounty on you',`Three in a row. Whoever takes you out now gets an extra ${money(NETBOUNTY)}.`,'red'); else netFeed(`${netTag(m.nb)} is on a streak: <b>${money(NETBOUNTY)}</b> bounty`); } }
function netFeed(html){ const box=$('kfeed'), d=document.createElement('div'); d.innerHTML=html; box.appendChild(d); while(box.children.length>5) box.firstChild.remove(); setTimeout(()=>d.remove(),7000); }

// ---- online jobs: races and deathmatches (the host runs the clock; everyone else mirrors it) ----
function netPos(id){ const N=HN(); if(id===N.me){ if(!netInGame()) return null; const pp=playerPos(); return {x:pp.x,z:pp.z}; } const rp=NET.rp.get(id); return rp&&rpLive(rp)?{x:rp.x,z:rp.z}:null; }
function hostJobReq(m){ const N=HN(), J=NET.jh, f=m.f;
  if(m.cmd){ if(!J) return; if(f!==J.by&&f!==N.HOST){ N.to(f,{t:'note',x:'Only '+netName(J.by)+' or the host can do that.'}); return; }
    if(m.cmd==='cancel'){ NET.jh=null; netAll({t:'jb',j:{ph:'off',id:J.id,why:netName(f)+' called off the job.'}}); }
    else if(m.cmd==='now'&&J.ph==='lobby'){ J.tEnd=performance.now(); hostJobTick(); } return; }
  if(J){ if(f===N.me) netMsg({t:'note',x:'A job is already on. Wait for it to finish.'}); else N.to(f,{t:'note',x:'A job is already on. Wait for it to finish.'}); return; }
  const L=m.kind==='race'?NRACE:m.kind==='dm'?NDM:null; if(!L||!L[m.idx|0]) return;
  NET.jh={id:(Date.now()%1e8)|0,kind:m.kind,idx:m.idx|0,by:f,ph:'lobby',tEnd:performance.now()+120000,parts:[],cps:{},fin:[],kills:{},times:{},pushT:0}; hostJobPush(); }
function hostJobPush(to){ const J=NET.jh; if(!J) return; J.pushT=performance.now();
  const j={id:J.id,kind:J.kind,idx:J.idx,by:J.by,ph:J.ph,left:r2(Math.max(0,(J.tEnd-performance.now())/1000)),parts:J.parts,cps:J.cps,fin:J.fin,kills:J.kills,rank:hostRank(J)};
  if(to) HN().to(to,{t:'jb',j}); else netAll({t:'jb',j}); }
function hostRank(J){ if(J.kind==='dm') return J.parts.slice().sort((a,b)=>(J.kills[b]||0)-(J.kills[a]||0));
  const R=NRACE[J.idx].pts, dist=id=>{ const p=netPos(id), n=R[Math.min(J.cps[id]||1,R.length-1)]; return p?hyp(p.x-n[0],p.z-n[1]):1e9; };
  return J.parts.slice().sort((a,b)=>{ const fa=J.fin.indexOf(a), fb=J.fin.indexOf(b); if(fa>=0||fb>=0) return (fa<0?99:fa)-(fb<0?99:fb);
    return ((J.cps[b]||1)-(J.cps[a]||1))||dist(a)-dist(b); }); }
function hostJobTick(){ const J=NET.jh, N=HN(); if(!J||!netOn()||!N.host) return; const now=performance.now();
  J.parts=J.parts.filter(id=>N.roster.has(id));
  if(J.ph==='lobby'){ if(now<J.tEnd){ if(now-J.pushT>5000) hostJobPush(); return; }
    const parts=[]; for(const id of N.roster.keys()){ const p=netPos(id); if(!p) continue;
      if(J.kind==='race'){ const s=NRACE[J.idx].pts[0]; if(hyp(p.x-s[0],p.z-s[1])<35) parts.push(id); } else { const A=NDM[J.idx]; if(hyp(p.x-A.x,p.z-A.z)<A.r) parts.push(id); } }
    if(!parts.length){ NET.jh=null; netAll({t:'jb',j:{ph:'off',id:J.id,why:'Nobody made it to the '+(J.kind==='race'?'start line':'arena')+', so the job was called off.'}}); return; }
    J.parts=parts; for(const id of parts){ J.cps[id]=1; J.kills[id]=0; } J.ph='count'; J.tEnd=now+3500; hostJobPush(); return; }
  if(J.ph==='count'){ if(now>=J.tEnd){ J.ph='run'; J.t0=now; J.tEnd=now+(J.kind==='race'?360000:180000); hostJobPush(); } return; }
  if(now>=J.tEnd||!J.parts.length||(J.kind==='race'&&J.fin.length>=J.parts.length)){ hostJobEnd(); return; }
  if(now-J.pushT>1000) hostJobPush(); }
function hostCP(m){ const J=NET.jh; if(!J||J.kind!=='race'||J.ph!=='run'||!J.parts.includes(m.f)) return; J.cps[m.f]=Math.max(J.cps[m.f]||1,(m.n|0)); }
function hostFin(m){ const J=NET.jh; if(!J||J.kind!=='race'||J.ph!=='run'||!J.parts.includes(m.f)||J.fin.includes(m.f)) return;
  J.fin.push(m.f); J.times[m.f]=performance.now()-J.t0; if(J.fin.length===1) J.tEnd=Math.min(J.tEnd,performance.now()+60000);
  netAll({t:'jf',id:m.f,pl:J.fin.length,tm:Math.round(J.times[m.f])}); hostJobPush(); }
function hostJobEnd(){ const J=NET.jh; if(!J) return; NET.jh=null; const rows=[];
  if(J.kind==='race'){ J.fin.forEach((id,i)=>rows.push({id,pl:i+1,tm:Math.round(J.times[id]),pay:Math.round((RACEPAY[i]||0)*(J.parts.length>=3?1:J.parts.length===2?.6:.2)/50)*50})); for(const id of J.parts) if(!J.fin.includes(id)) rows.push({id,pl:0,pay:0}); }
  else { const best=Math.max(0,...J.parts.map(id=>J.kills[id]||0)), nb=Math.max(1,J.parts.filter(id=>(J.kills[id]||0)===best).length); for(const id of hostRank(J)){ const k=J.kills[id]||0; rows.push({id,k,pay:best>0&&k===best?Math.round(NETDMWIN*(J.parts.length>=3?1:J.parts.length===2?.6:.2)/nb/50)*50:0}); } }
  netAll({t:'jr',kind:J.kind,idx:J.idx,rows}); netAll({t:'jb',j:{ph:'off',id:J.id}}); }
const jobName=j=>(j.kind==='race'?NRACE:NDM)[j.idx].nm;
const mmss=s=>{ s=Math.max(0,Math.ceil(s)); return (s/60|0)+':'+String(s%60).padStart(2,'0'); };
function netSetWpt(x,z){ WPT.p={x,z}; GPS.t=0; NET.wpt=true; }
function netClearWpt(){ if(NET.wpt){ WPT.p=null; GPS.t=0; NET.wpt=false; } }
function netJob(j){ const N=HN(), old=NET.job, now=performance.now();
  if(!j||j.ph==='off'){ if(old&&(!j||!j.id||j.id===old.id)){ netJobClear(); if(j&&j.why) toast(j.why,''); } return; }
  if(!(j.kind==='race'?NRACE:NDM)[j.idx]) return;
  j.end=now+(+j.left||0)*1000; j.mine=Array.isArray(j.parts)&&j.parts.includes(N.me); NET.job=j;
  const fresh=!old||old.id!==j.id, nm=jobName(j), race=j.kind==='race';
  if(fresh&&j.ph==='lobby'){ const st=race?NRACE[j.idx].pts[0]:[NDM[j.idx].x,NDM[j.idx].z];
    banner(race?'Race':'Deathmatch',`${netName(j.by)} started ${nm}. Get to the ${race?'start line':'arena'} within ${Math.round(+j.left||60)} seconds to join: follow the purple line.`,'gold');
    netFeed(`${netTag(j.by)} started <b>${nesc(nm)}</b>`); netSetWpt(st[0],st[1]); }
  if(j.ph==='count'&&(fresh||old.ph!=='count')){ NET.cdT.forEach(clearTimeout); NET.cdT=[];
    if(j.mine){ NET.my={cp:1,fin:false};
      if(race){ const R=NRACE[j.idx].pts, c=R[1]; netSetWpt(c[0],c[1]); netRaceCar(R); } else { netClearWpt(); if(NET.passive){ NET.passive=false; toast('Passive mode is off for the deathmatch',''); }
        for(const k of ['pistol','smg']){ P.owned[k]=true; P.ammo[k]=(P.ammo[k]||0)+WEAPONS[k].give; } if(P.weapon==='fists'&&P.mode==='foot') setWeapon('smg'); }
      const lead=Math.max(0,(+j.left||3.5)-3)*1000; ['3','2','1'].forEach((n,i)=>NET.cdT.push(setTimeout(()=>{ banner(n,race?nm:nm+': most kills wins','gold'); blip(660,.12,'square',.12); },lead+i*1000)));
      NET.cdT.push(setTimeout(()=>{ banner('Go!',race?'Follow the purple line through every checkpoint.':'No cops in a deathmatch. Every kill pays '+money(NETDM)+'.','gold'); blip(990,.3,'square',.14); },lead+3000)); }
    else { netClearWpt(); netFeed(`<b>${nesc(nm)}</b> started`); } }
  netPanels(); }
function netJobClear(){ NET.job=null; NET.dmSpawn=false; NET.cdT.forEach(clearTimeout); NET.cdT=[]; netClearWpt(); netMarks(); $('jobhud').hidden=true; netPanels(); }
function netJobResult(m){ const N=HN(), me=N.me, race=m.kind==='race', rows=Array.isArray(m.rows)?m.rows:[], mine=rows.find(r=>r.id===me), L=race?NRACE:NDM; if(!L[m.idx]) return;
  const nm=L[m.idx].nm, ord=n=>n+(n%10===1&&n%100!==11?'st':n%10===2&&n%100!==12?'nd':n%10===3&&n%100!==13?'rd':'th');
  if(mine){ const pay=+mine.pay||0; if(pay>0){ if(ONL.on) onlPay(pay,''); else { P.cash+=pay; chime(); } }
    if(ONL.on) onlRP(race?(mine.pl===1?500:mine.pl?250:50):(pay?500:100+30*(mine.k|0)),race?'Race':'Deathmatch');
    if(race) banner(mine.pl?ord(mine.pl)+' place':'Did not finish',(mine.pl?`${nm} in ${mmss(mine.tm/1000)}. `:'')+(pay?`+${money(pay)}`:'Better luck next time.'),mine.pl===1?'gold':'');
    else banner(pay?'You win!':'Deathmatch over',`${mine.k|0} kill${mine.k===1?'':'s'}`+(pay?` · +${money(pay)}`:'')+'. Back to free roam.',pay?'gold':''); }
  const top=rows.filter(r=>race?r.pl===1:r.pay>0); if(top.length) netFeed(`${top.map(r=>netTag(r.id)).join(' & ')} won <b>${nesc(nm)}</b>`);
  netJobClear(); }
// the coloured light columns (start line, next checkpoint) and the ring around a deathmatch arena
const NMK={col:null,ring:null,ringR:0};
function netMarks(){ const j=NET.job, now=performance.now();
  if(!NMK.col){ NMK.col=new THREE.Mesh(new THREE.CylinderGeometry(4,4,60,20,1,true),new THREE.MeshBasicMaterial({color:'#c86bff',transparent:true,opacity:.3,depthWrite:false,side:THREE.DoubleSide})); NMK.col.renderOrder=2; scene.add(NMK.col);
    NMK.ring=new THREE.Mesh(new THREE.RingGeometry(.97,1,96).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:'#e63946',transparent:true,opacity:.55,depthWrite:false,side:THREE.DoubleSide})); scene.add(NMK.ring); }
  let cp=null, ring=null;
  if(j){ const race=j.kind==='race';
    if(race){ const R=NRACE[j.idx].pts; if(j.ph==='lobby'||(j.ph==='count'&&j.mine)) cp=R[0]; else if(j.ph==='run'&&j.mine&&!NET.my.fin) cp=R[Math.min(NET.my.cp,R.length-1)]; }
    else { const A=NDM[j.idx]; ring=A; if(j.ph==='lobby') cp=[A.x,A.z]; } }
  NMK.col.visible=!!cp; if(cp){ NMK.col.position.set(cp[0],30,cp[1]); NMK.col.material.opacity=.22+.12*Math.sin(now/180); NMK.col.material.color.set(j.ph==='lobby'?'#ffc23d':'#c86bff'); }
  NMK.ring.visible=!!ring; if(ring){ NMK.ring.position.set(ring.x,.12,ring.z); NMK.ring.scale.setScalar(ring.r); } }
function netJobTick(){ const j=NET.job; netMarks(); if(!j) return;
  if(netInJob()&&(WA.stars>0)) clearStars(); // no cops in a job
  if(j.kind==='race'&&j.ph==='run'&&j.mine&&!NET.my.fin&&P.lock<=0){ const R=NRACE[j.idx].pts, c=R[NET.my.cp], pp=playerPos();
    if(c&&hyp(pp.x-c[0],pp.z-c[1])<15){ NET.my.cp++; HN().toHost({t:'cp',n:NET.my.cp}); chime();
      if(NET.my.cp>=R.length){ NET.my.fin=true; HN().toHost({t:'fin'}); netClearWpt(); banner('Finished!','Waiting for the others…','gold'); }
      else { const n=R[NET.my.cp]; netSetWpt(n[0],n[1]); toast(`Checkpoint ${NET.my.cp-1} of ${R.length-1}`,'gold'); } } }
  if(NET.dmSpawn&&P.respawned){ NET.dmSpawn=false; const A=NDM[j.idx]; if(j.kind==='dm'&&j.ph==='run'){ const a=Math.random()*4|0, d=rnd(10,A.r-12), o=rnd(-5,5);
    const x=A.x+(a===0?d:a===1?-d:o), z=A.z+(a===2?d:a===3?-d:o); P.x=x; P.z=z; P.h=Math.random()*TAU; resolve(P,.55); camA=P.h; } } }
function netRaceCar(R){ // racing on foot? Here's a ride.
  if(P.mode!=='foot'||P.zone||P.wet||P.fly||P.lock>0||lkHigh()) return; const h=Math.atan2(R[1][0]-R[0][0],R[1][1]-R[0][1]);
  const v=newVehicle('sports',pick(['#e63946','#3a86ff','#f2b134','#141414','#eeeeee']),'parked',P.x,P.z,h); resolveCar(v); enterNow(v,true); toast('Race car: on the house','gold'); }
function netControl(){ const j=NET.job; if(!(j&&j.mine&&j.ph==='count')) return false; P.in.thr=0; P.in.st=0; P.in.hb=true; P.moving=false; if(P.car){ P.car.vx*=.8; P.car.vz*=.8; } return true; } // hold still for 3-2-1
function netJobHud(){ const el=$('jobhud'), j=NET.job; if(!j){ if(!el.hidden) el.hidden=true; return; }
  const left=(j.end-performance.now())/1000, race=j.kind==='race', nm=jobName(j), pp=playerPos(); let h='', sub='', bad=false;
  if(j.ph==='lobby') { h=`${race?'Race':'Deathmatch'}: ${nesc(nm)} · starts in ${mmss(left)}`; sub=`Get to the ${race?'start line':'arena'} (purple line) to join`; }
  else if(!j.mine){ h=`${nesc(nm)} is on · ${mmss(left)} left`; sub='You can join the next one'; }
  else if(j.ph==='count') h=`${nesc(nm)}: get ready`;
  else if(race){ const R=NRACE[j.idx].pts, pos=(j.rank||[]).indexOf(HN().me)+1;
    h=NET.my.fin?'Finished · waiting for the others':`Checkpoint ${Math.min(NET.my.cp,R.length-1)} of ${R.length-1}`; sub=(pos?`Position ${pos} of ${j.parts.length} · `:'')+mmss(left)+' left'; }
  else { const A=NDM[j.idx], mine=(j.kills||{})[HN().me]|0, lead=(j.rank||[])[0];
    h=`Deathmatch · ${mmss(left)} left · your kills: ${mine}`; if(lead!=null&&(j.kills||{})[lead]) sub=`Leader: ${nesc(netName(lead))} (${j.kills[lead]})`;
    if(hyp(pp.x-A.x,pp.z-A.z)>A.r){ bad=true; sub='Get back inside the red ring'; } }
  el.innerHTML=`<b>${h}</b>`+(sub?`<small>${sub}</small>`:''); el.classList.toggle('bad',bad); if(el.hidden) el.hidden=false; }

// ---- the messages ----
function netMsg(m){ const N=HN(); if(!N||!m||typeof m!=='object') return; const f=m.f;
  switch(m.t){
    case 's': if(f!==N.me) rpState(f,m); break;
    case 'sh': if(f!==N.me) netShotFx(m); break;
    case 'pu': { const rp=NET.rp.get(f); if(rp) rp.punchT=.35; break; }
    case 'hit': netGotHit(m); break;
    case 'bm': if(f!==N.me) netBoom(m); break;
    case 'kill': if(N.host) hostKill(m); break;
    case 'kd': netKD(m); break;
    case 'sb': netStatsIn(m.st); break;
    case 'jq': if(N.host) hostJobReq(m); break;
    case 'cp': if(N.host) hostCP(m); break;
    case 'fin': if(N.host) hostFin(m); break;
    case 'jb': netJob(m.j); break;
    case 'jf': netFeed(`${netTag(m.id)} finished ${['','1st','2nd','3rd'][m.pl]||m.pl+'th'}`); break;
    case 'jr': netJobResult(m); break;
    case 'note': if(typeof m.x==='string') { toast(m.x,''); if(state==='net') ntMsg(m.x); } break; } }
function netEvent(ev){ const N=HN();
  if(ev.type==='msg') netMsg(ev.m);
  else if(ev.type==='join'){ netFeed(`${netTag(ev.p.id)} joined`); if(N.host){ netStat(ev.p.id); netAll({t:'sb',st:netStatsOut()}); if(NET.jh) hostJobPush(ev.p.id); } netPanels(); }
  else if(ev.type==='leave'){ if(ev.p) netFeed(`<span style="--c:${NETPAL[ev.p.col%8]}">${nesc(ev.p.name)}</span> left`); rpDrop(ev.id); NET.stats.delete(ev.id); netPanels(); }
  else if(ev.type==='end') netStopped(ev.why); }
function netStarted(){ const N=HN(); for(const id of [...NET.rp.keys()]) rpDrop(id); NET.stats.clear(); NET.job=null; NET.jh=null; NET.passive=false; NET.hit=null; NET.down=false;
  for(const id of N.roster.keys()) netStat(id);
  clearInterval(NET.sendI); NET.sendI=setInterval(netSend,100); clearInterval(NET.hostI); if(N.host) NET.hostI=setInterval(hostJobTick,250);
  $('netbtn1').textContent='Online ('+N.code+')'; $('netbtn').textContent='Online ('+N.code+')'; onlEnter(); }
function netStopped(why){ clearInterval(NET.sendI); clearInterval(NET.hostI); for(const id of [...NET.rp.keys()]) rpDrop(id); NET.stats.clear(); NET.jh=null; netJobClear(); NET.passive=false;
  $('kfeed').innerHTML=''; $('netbtn1').textContent='Play online'; $('netbtn').textContent='Online';
  if(why){ if(state==='play') banner('Offline',why,'red'); else toast(why,'red'); if(state==='net') ntMsg(why,true); } NET.view='main'; netPanels(); }
if(HN()) HSNet.listen(netEvent);

// ---- module hooks ----
mod({
  update(dt){ if(!netOn()) return; rpTick(dt); netBump();
    if(P.lock>0&&!P.respawned&&!NET.down){ NET.down=true; netDied(); } else if(P.respawned&&NET.down&&P.lock<=0) NET.down=false;
    netJobTick(); },
  control(){ return netOn()&&netControl(); },
  reset(){ if(NET.pvp){ if(NET.refund) P.cash+=NET.refund; NET.pvp=false; NET.refund=0; } },
  hud(){ if(netOn()) netJobHud(); },
  ray(R,best){ if(!netOn()||NET.passive) return null; let out=null, lim=best; const now=performance.now();
    for(const rp of NET.rp.values()){ const s=rp.s; if(!rpLive(rp)||s.pa||s.ko||s.cu||s.m==='r'||s.hd||netAlly(rp.id)) continue;
      if(s.m==='c'&&rp.car){ const v=rp.car; if(rayCircle(R.ox,R.oz,R.hx,R.hz,v.pos.x,v.pos.z,(v.s.br||3)+.9)===null) continue;
        const r=vehicleRay(v,R,lim); if(r&&r.t<lim&&r.part!=='through'){ lim=r.t; out={t:r.t,kind:'target',hit:{rp,info:r,onHit:netShotCar,person:r.part==='driver'}}; } continue; }
      const th=rayCircle(R.ox,R.oz,R.hx,R.hz,rp.x,rp.z,.5); if(th===null) continue; const t=th/R.cp, y=R.oy+R.dy*t;
      if(y<rp.y-.05||y>rp.y+1.95||t>=lim) continue; lim=t; out={t,kind:'target',hit:{rp,onHit:netShotPerson,person:true}}; }
    return out; },
  punch(fx,fz){ if(!netOn()) return false; HN().send({t:'pu'}); if(NET.passive) return false;
    for(const rp of NET.rp.values()){ const s=rp.s; if(!rpLive(rp)||s.m!=='f'||s.ko||s.cu||s.hd||netSafe(rp.id)) continue; const dx=rp.x-P.x, dz=rp.z-P.z, d=hyp(dx,dz);
      const stk=P.weapon==='stick'; if(d<(stk?(WEAPONS.stick.reach||2.6):2.3)&&(dx*fx+dz*fz)/(d||1)>.3&&Math.abs(rp.y-pY())<1.2){ netHit(rp.id,{k:'p',d:stk?45:25,w:stk?'stick':'fists',fx,fz}); if(stk) stickS(); else punchS(); rumble(stk?.5:.3,.7,stk?130:90); return true; } }
    return false; },
  shot(mx,my,mz,ends,w){ if(!netOn()) return; HN().send({t:'sh',o:[r2(mx),r2(my),r2(mz)],e:ends?ends.map(r2):null,w}); },
  boom(x,y,z,R){ if(!netOn()) return; const pp=playerPos(); if(hyp(x-pp.x,z-pp.z)<300) HN().send({t:'bm',x:r2(x),y:r2(y),z:r2(z),R}); },
  minimap(ctx,S){ if(!netOn()) return; const pp=playerPos(), maxR=92/S, fl=(time*4|0)%2, j=NET.job;
    if(j&&(j.ph!=='off')){ if(j.kind==='dm'){ const A=NDM[j.idx]; ctx.beginPath(); ctx.arc(A.x,A.z,A.r,0,TAU); ctx.lineWidth=3/S; ctx.strokeStyle='rgba(230,57,70,.85)'; ctx.stroke(); } }
    for(const rp of NET.rp.values()){ const s=rp.s; if(!rpLive(rp)||s.cu) continue; let dx=rp.x-pp.x, dz=rp.z-pp.z; const d=hyp(dx,dz); if(d>maxR){ dx*=maxR/d; dz*=maxR/d; }
      ctx.globalAlpha=s.pa||s.ps?.55:1; ctx.beginPath(); ctx.arc(pp.x+dx,pp.z+dz,(s.m==='c'?5.2:4.4)/S,0,TAU); ctx.fillStyle=netBty(rp.id)&&fl?'#ff3b3b':rp.col; ctx.fill();
      ctx.lineWidth=1.8/S; ctx.strokeStyle=netBty(rp.id)?'#ff3b3b':'#15161a'; ctx.stroke(); ctx.globalAlpha=1; } },
  bigmap(c,k){ if(!netOn()) return; const j=NET.job;
    if(j){ if(j.kind==='dm'){ const A=NDM[j.idx]; c.beginPath(); c.arc(A.x,A.z,A.r,0,TAU); c.lineWidth=3/k; c.strokeStyle='rgba(230,57,70,.9)'; c.stroke(); }
      else { const R=NRACE[j.idx].pts; c.beginPath(); c.moveTo(R[0][0],R[0][1]); for(const p of R) c.lineTo(p[0],p[1]); c.lineWidth=4/k; c.strokeStyle='rgba(200,107,255,.8)'; c.stroke(); mapIcon(c,R[0][0],R[0][1],'#ffc23d','▶',k>1.6?10:8,0,k); } }
    for(const rp of NET.rp.values()){ const s=rp.s; if(!rpLive(rp)) continue; c.save(); c.translate(rp.x,rp.z); c.scale(1/k,1/k);
      c.beginPath(); c.arc(0,0,7,0,TAU); c.fillStyle=rp.col; c.fill(); c.lineWidth=2; c.strokeStyle='#15161a'; c.stroke();
      c.font='800 12px Archivo,sans-serif'; c.textAlign='center'; c.lineWidth=3.5; c.strokeStyle='rgba(6,12,22,.9)'; c.strokeText(netName(rp.id),0,-13); c.fillStyle='#fff'; c.fillText(netName(rp.id),0,-13); c.restore(); } }
});

// ---- the Online screen (title screen and pause screen): host, join, invite, passive mode, meet up, jobs ----
function ntMsg(t,bad){ const m=$('ntMsg'); m.textContent=t||''; m.classList.toggle('svbad',!!bad); }
function netLink(){ const N=HN(); return location.origin+location.pathname+'?join='+N.code; }
function netSBHtml(){ const N=HN(); if(!netOn()) return ''; const ids=[...N.roster.keys()].sort((a,b)=>(netStat(b).k-netStat(a).k)||a-b);
  return '<table class="nsb"><tr><th>Player</th><th class="n">Kills</th><th class="n">Deaths</th><th class="n">Rank</th><th class="n">Cash</th></tr>'+ids.map(id=>{ const s=netStat(id), rp=NET.rp.get(id), cash=id===N.me?P.cash:rp&&rp.s?rp.s.ca:null, rk=id===N.me?(ONL.on?onlRank():0):rp&&rp.s?rp.s.rk|0:0;
    return `<tr data-id="${id}"${id===N.me?' class="me"':''}><td><i style="background:${netCol(id)}"></i>${nesc(netName(id))}${id===N.HOST?'<em>host</em>':''}${s.bty?`<em class="bty">${money(s.bty)} bounty</em>`:''}</td><td class="n">${s.k}</td><td class="n">${s.d}</td><td class="n">${rk||'–'}</td><td class="n">${cash==null?'–':money(cash|0)}</td></tr>`; }).join('')+'</table>'; }
function netPauseSB(){ onlButtons(); const el=$('netsb'); if(!el) return; el.hidden=!netOn(); if(netOn()) el.innerHTML=netSBHtml(); }
function netPanels(){ if(state==='net') netRender(); else if(state==='pause') netPauseSB(); }
function netBtns(){ const N=HN(), on=netOn(), j=NET.job, L=[];
  if(NET.view==='dev') return [['Unlock',devTry],['Back',()=>{ NET.view='main'; $('ntDev').value=''; ntMsg(''); netRender(); }]];
  if(NET.busy) return [['Cancel',()=>{ NET.busy=false; NET.cancelled=true; if(netOn()) N.leave(); ntMsg('Cancelled.'); netRender(); }]];
  if(!on){ const c=($('ntCode').value||'').trim().toUpperCase();
    if(c) L.push(['Join game '+c,netJoin]); L.push(['Host a game',netHost]); if(!c) L.push(['Join with a code',()=>{ $('ntCode').focus(); ntMsg('Type the 4-letter code your friend sent you, then press Enter.'); }]);
    if(!onlSignedIn()&&HSC()) L.push(['Save it to my account',netSignIn]);
    if(ONL.on) L.push([NET.from==='start'?'Play':'Back to the game',netPlay],devBtn(),['Back to story mode',onlExit]); else L.push(['Back',netClose]); return L; }
  if(NET.view==='meet'){ for(const id of N.roster.keys()) if(id!==N.me) L.push(['Waypoint to '+netName(id),()=>netMeet(id)]); if(L.length===0) ntMsg('Nobody else is here yet. Send them the invite link.'); L.push(['Back',()=>{ NET.view='main'; netRender(); }]); return L; }
  if(NET.view==='jobs'){
    if(j&&j.ph==='lobby'){ L.push([j.kind==='race'?'Waypoint to the start line':'Waypoint to the arena',netGoJob]); if(j.by===N.me||N.host){ L.push(['Start now',()=>N.toHost({t:'jq',cmd:'now'})]); L.push(['Call it off',()=>N.toHost({t:'jq',cmd:'cancel'})]); } }
    else if(j){ if(j.by===N.me||N.host) L.push(['Call it off',()=>N.toHost({t:'jq',cmd:'cancel'})]); }
    else { NRACE.forEach((r,i)=>L.push([r.nm,()=>netStartJob('race',i),'Races'])); NDM.forEach((a,i)=>L.push([a.nm,()=>netStartJob('dm',i),'Deathmatches'])); }
    L.push(['Back',()=>{ NET.view='main'; netRender(); }]); return L; }
  L.push([NET.from==='start'?'Play':'Back to the game',netPlay]);
  const add=(g,t,f)=>L.push([t,f,g]);
  if(ONL.on&&ONL.act){ const A=ONL.act; add('Right now','Call off: '+A.nm,()=>{ actAbort('Called off.'); netRender(); }); }
  const I=heistInv(); if(I) add('Right now',`Join ${netName(I.from)}'s crew: ${I.nm}`,()=>netGame(heistJoin));
  add('Make money','Heists',()=>netGame(heistMenu));
  add('Make money','Car exports',()=>netGame(()=>openMenu({title:'Car exports',sub:'Dockside Exports at the Port Lands. They spot a car, you steal that one and bring it in. Clean ones pay more.',build:exMenu})));
  add('Make money','My property',()=>netGame(onlPropMenu));
  add('With friends',j?(j.ph==='lobby'?'Job starting: '+jobName(j):'Job on: '+jobName(j)):'Races and deathmatches',()=>{ NET.view='jobs'; SCR.netm=0; netRender(); });
  add('With friends','Find a player',()=>{ NET.view='meet'; SCR.netm=0; netRender(); });
  add('With friends','Copy invite link',netCopy);
  add('With friends','Passive mode: '+(NET.passive?'On':'Off'),netPassive);
  if(!onlSignedIn()&&HSC()) add('Options','Save it to my account',netSignIn);
  if(ONL.on){ const d=devBtn(); add('Options',d[0],d[1]); }
  add('Options','Leave online game',()=>{ N.leave(); ntMsg('You left the online game. Your online character is still here: host or join again, or go back to story mode.'); });
  add('Options','Back to story mode',onlExit);
  return L; }
// the first button is the big one; the rest go in rows of two or three, under a small heading when they have one
function netRows(box,L){ let g=null, Q=[]; const btn=(it,main)=>{ const b=document.createElement('button'); b.className=main?'play main':'play'; b.textContent=it[0]; b.addEventListener('click',it[1]); return b; };
  const flush=()=>{ if(!Q.length) return; const w=document.createElement('div'); w.className='mgrp'; if(g){ const h=document.createElement('h3'); h.textContent=g; w.appendChild(h); }
    const n=Q.length<=3&&Q.every(q=>q[0].length<15)?3:2; for(let i=0;i<Q.length;i+=n){ const r=document.createElement('div'); r.className='mrow'; for(const it of Q.slice(i,i+n)) r.appendChild(btn(it)); w.appendChild(r); } box.appendChild(w); Q=[]; };
  L.forEach((it,i)=>{ if(!i&&NET.view!=='meet'&&!(NET.view==='jobs'&&!NET.job)){ box.appendChild(btn(it,true)); return; } if((it[2]||null)!==g){ flush(); g=it[2]||null; } Q.push(it); }); flush(); }
// sign in from the Online screen, and come straight back to it
function netSignIn(){ const from=NET.from; netClose(); ACT.back='net'; if(state===from) openAcct(from); }
function netGame(fn){ netPlay(); setTimeout(()=>{ if(state==='play') fn(); },80); } // close the Online screen, then open a menu in the game
function netRender(){ const N=HN(), on=netOn(), box=$('ntB'), L=netBtns(); box.innerHTML='';
  netRows(box,L);
  $('ntNameW').hidden=on||NET.busy||NET.view==='dev'; $('ntCodeW').hidden=on||NET.busy||NET.view==='dev'; $('ntDevW').hidden=NET.view!=='dev';
  const H=$('ntH');
  if(!N) H.textContent='Online play needs the Heat Six website: thereal2025.github.io/heat-six';
  else if(NET.busy) H.textContent='Connecting…';
  else if(!on) H.innerHTML=ONL.on?'You\'re playing as your online character. Host a game or join one to play with friends.':'<b>Heat Six Online</b> uses its own character, apart from your story: you start with '+money(3000)+' at rank 1. Heists, businesses, car exports, races and fights with friends. Your story save stays exactly as it is. One of you hosts, the others join with the code.';
  else { const me=netPl(N.me); H.innerHTML=(NET.view==='jobs'?'<b>Online jobs.</b> Anyone can start one. Everybody gets two minutes to get to the start (follow the waypoint), then it begins. Races pay $2,000 / $1,000 / $500; deathmatches pay '+money(NETDM)+' a kill and '+money(NETDMWIN)+' to the winner. With fewer than three players, the prizes are smaller.':NET.view==='meet'?'Set a waypoint to another player. No teleporting: you drive there.':
    `<div class="ncode">${nesc(N.code)}</div>${N.host?'You are hosting. ':''}${N.roster.size} player${N.roster.size===1?'':'s'} · you're <b style="color:${netCol(N.me)}">${NETPN[(me?me.col:0)%8]}</b> to the others.<br>Friends join with this link: <span class="nlink">${nesc(netLink())}</span>`); }
  $('ntP').innerHTML=on&&NET.view==='main'?netSBHtml():''; $('ntPw').hidden=!$('ntP').innerHTML;
  scrHL('netm'); }
function openNet(from){ if(state!==from) return; onlPrep(); NET.from=from; NET.view='main'; state='net'; $(from).hidden=true; $('netm').hidden=false; SCR.netm=0;
  $('ntName').value=netMyName(); if(NET.code&&!$('ntCode').value) $('ntCode').value=NET.code; ntMsg(''); netRender();
  if(HN()) HSNet.preload(); else ntMsg("Online play isn't available here. It works on the Heat Six website: thereal2025.github.io/heat-six",true); }
function netClose(){ if(state!=='net') return; const a=document.activeElement; if(a&&a.blur) a.blur(); $('netm').hidden=true; state=NET.from; $(NET.from).hidden=false; scrHL(NET.from); if(state==='pause') netPauseSB(); }
function netBack(){ if(NET.view!=='main'){ NET.view='main'; SCR.netm=0; netRender(); } else netClose(); }
function netPlay(){ const from=NET.from; netClose(); if(from==='start') titleContinue(); else if(state==='pause') setPause(false); }
function netNameNow(){ const n=($('ntName').value||'').replace(/[<>&"'`]/g,'').trim().slice(0,16)||netMyName(); SETT.netName=n; saveSett(); return n; }
async function netHost(){ const N=HN(); if(NET.busy) return; if(!N){ ntMsg('Online play works on the Heat Six website: thereal2025.github.io/heat-six',true); return; }
  NET.busy=true; NET.cancelled=false; ntMsg('Starting your game…'); netRender();
  try{ await onlReady(); const code=await N.hostGame(netNameNow()); if(NET.cancelled){ N.leave(); return; } NET.busy=false; netStarted(); SCR.netm=1; ntMsg('Your game is up. Send your friends the link (Copy invite link), or just tell them the code: '+code+'.'); }
  catch(e){ if(!NET.cancelled) ntMsg(N.why(e),true); }
  finally{ NET.busy=false; if(state==='net') netRender(); } }
async function netJoin(){ const N=HN(); if(NET.busy) return; if(!N){ ntMsg('Online play works on the Heat Six website: thereal2025.github.io/heat-six',true); return; }
  const code=($('ntCode').value||'').toUpperCase().replace(/[^A-Z0-9]/g,''); if(code.length<4){ ntMsg('The code is 4 letters and numbers, like K7QX.',true); $('ntCode').focus(); return; }
  NET.busy=true; NET.cancelled=false; ntMsg('Joining '+code+'…'); netRender();
  try{ await onlReady(); await N.join(code,netNameNow()); if(NET.cancelled){ N.leave(); return; } NET.busy=false; netStarted();
    const host=netPl(N.HOST); toast('Online: you joined '+(host?host.name:'the host')+"'s game",'green');
    if(state==='net'){ netPlay(); } }
  catch(e){ if(!NET.cancelled) ntMsg(N.why(e),true); }
  finally{ NET.busy=false; if(state==='net') netRender(); } }
function netCopy(){ const link=netLink(), ok=()=>ntMsg('Invite link copied. Paste it to your friends.'), no=()=>ntMsg('Copy this link and send it to your friends: '+link);
  try{ if(navigator.clipboard&&navigator.clipboard.writeText) navigator.clipboard.writeText(link).then(ok,no); else no(); }catch(e){ no(); } }
function netPassive(){ if(NET.passive){ NET.passive=false; ntMsg('Passive mode off. Other players can hurt you, and you can hurt them.'); netRender(); return; }
  const j=NET.job; if(j&&j.mine&&j.kind==='dm'&&(j.ph==='count'||j.ph==='run')){ ntMsg('Not in the middle of a deathmatch.',true); return; }
  if(NET.hit&&performance.now()-NET.hit.t<10000){ ntMsg("Not while you're under fire. Try again in a few seconds.",true); return; }
  NET.passive=true; ntMsg("Passive mode on. Nobody can hurt you, and you can't hurt anyone."); netRender(); }
function netTpBlock(){ if(P.lock>0||CUT.on) return "You can't do that right now."; if(WA.stars>0) return 'Lose the cops first.';
  if(storyBusy()||(M.phase>=1&&M.phase<=3)) return 'Finish or quit your story job first.'; if(P.zone||P.wet||P.mode==='ride'||lkHigh()||P.fly) return 'Get back down to the street first.';
  if(P.car&&P.car.s.custom) return 'Leave the boat or aircraft first.'; return ''; }
function netTp(x,z,h){ const bad=netTpBlock(); if(bad) return bad;
  if(P.car){ const v=P.car; v.pos.set(x,0,z); v.vx=0; v.vz=0; v.vy=0; v.air=false; v.h=h; v.mesh.rotation.set(0,h,0); resolveCar(v); P.x=v.pos.x; P.z=v.pos.z; }
  else { P.x=x; P.z=z; P.h=h; resolve(P,.55); }
  camA=h; GPS.t=0; return ''; }
function netDo(fn){ // from the title screen: start playing, then go · from the pause screen: go, then carry on
  if(NET.from==='start'){ netPlay(); const bad=fn(); if(bad) toast(bad,'red'); return; } const bad=fn(); if(bad){ ntMsg(bad,true); return; } netPlay(); }
function netMeet(id){ const rp=NET.rp.get(id); if(!rp||!rpLive(rp)){ ntMsg(netName(id)+" isn't in the city yet.",true); return; }
  setWaypoint(rp.x,rp.z,true); netPlay(); toast('Waypoint: '+netName(id)+'. Follow the purple line.','gold'); }
function netGoJob(){ const j=NET.job; if(!j||j.ph!=='lobby'){ netRender(); return; }
  { let x,z; if(j.kind==='race'){ const R0=NRACE[j.idx].pts; x=R0[0][0]; z=R0[0][1]; } else { const A=NDM[j.idx]; x=A.x; z=A.z; }
    setWaypoint(x,z,true); netPlay(); toast('Waypoint set. Get there before it starts.','gold'); return; }
  netDo(()=>{ let x,z,h=0;
    if(j.kind==='race'){ const R=NRACE[j.idx].pts; x=R[0][0]; z=R[0][1]; h=Math.atan2(R[1][0]-x,R[1][1]-z); const b=rnd(4,10), s=rnd(-4,4); x+=-Math.sin(h)*b+Math.cos(h)*s; z+=-Math.cos(h)*b-Math.sin(h)*s; }
    else { const A=NDM[j.idx], a=Math.random()*4|0, d=rnd(10,A.r-15); x=A.x+(a===0?d:a===1?-d:0); z=A.z+(a===2?d:a===3?-d:0); h=Math.random()*TAU; }
    return netTp(x,z,h); }); }
function netStartJob(kind,idx){ HN().toHost({t:'jq',kind,idx}); NET.view='main'; SCR.netm=0; setTimeout(()=>{ if(state==='net') netRender(); },150); ntMsg('Job started. Everyone has two minutes to get there. The waypoint is on your map.'); }
function netKey(e){ const a=document.activeElement, typing=a&&(a.id==='ntName'||a.id==='ntCode'||a.id==='ntDev');
  if(e.code==='Escape'){ e.preventDefault(); if(typing) a.blur(); netBack(); return; }
  if(typing){ if(e.code==='Enter'||e.code==='NumpadEnter'){ e.preventDefault(); a.blur(); if(a.id==='ntDev') devTry(); else if(a.id==='ntCode'&&a.value.trim()) netJoin(); else netRender(); }
    else if(e.code==='ArrowDown'||e.code==='ArrowUp'||e.code==='Tab'){ e.preventDefault(); a.blur(); netRender(); } return; }
  if(e.repeat) return;
  if(/^Arrow/.test(e.code)){ e.preventDefault(); scrMove('netm',e.code==='ArrowLeft'?-1:e.code==='ArrowRight'?1:0,e.code==='ArrowUp'?-1:e.code==='ArrowDown'?1:0); }
  else if(e.code==='Enter'||e.code==='NumpadEnter'||e.code==='Space'){ e.preventDefault(); scrPick('netm'); }
  else if(e.code==='Backspace'){ e.preventDefault(); netBack(); } }
function netPad(edge,ly){ scrStick('netm',ly); if(edge(12)) scrMove('netm',0,-1); else if(edge(13)) scrMove('netm',0,1); else if(edge(14)) scrMove('netm',-1,0); else if(edge(15)) scrMove('netm',1,0); else if(edge(0)) scrPick('netm'); else if(edge(1)||edge(9)) netBack(); }
$('ntCode').addEventListener('input',()=>{ const v=$('ntCode').value.toUpperCase().replace(/[^A-Z0-9]/g,''); if(v!==$('ntCode').value) $('ntCode').value=v; if(!netOn()&&!NET.busy) netRender(); });
$('netm').addEventListener('mouseover',e=>{ const b=e.target.closest('button.play'); if(!b) return; const i=scrBtns('netm').indexOf(b); if(i>=0&&i!==SCR.netm){ SCR.netm=i; scrHL('netm'); } });
$('netbtn1').addEventListener('click',()=>openNet('start'));
$('netbtn').addEventListener('click',()=>openNet('pause'));
setInterval(()=>{ if(state==='net'&&netOn()&&NET.view==='main') $('ntP').innerHTML=netSBHtml(); else if(state==='pause'&&netOn()) netPauseSB(); },1000);
// an invite link (?join=CODE) opens the Online screen with the code filled in, ready to join
{ let q=''; try{ q=new URLSearchParams(location.search).get('join')||''; }catch(e){} q=q.toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,6);
  if(q){ NET.code=q; let n=0; const w=setInterval(()=>{ if(++n>150){ clearInterval(w); return; } if(state==='start'&&!$('play').disabled){ clearInterval(w); openNet('start'); } },200); } }

$('resume').addEventListener('click',()=>setPause(false));
$('play').addEventListener('click',titleContinue);
$('newgame').addEventListener('click',()=>{ SV.cont=null; startGame(); });
$('loadgame').addEventListener('click',()=>openSaves('load','start'));
$('savebtn').addEventListener('click',()=>openSaves('save','pause'));
$('loadbtn').addEventListener('click',()=>openSaves('load','pause'));
function startGame(){ if(state!=='start') return; state='play'; skyT=0; $('fade').style.opacity=0; $('start').hidden=true; $('hud').hidden=false; initAudio(); camA=P.h; renderer.domElement.focus?.();
  if(SV.loaded){ if(!modAny('skipIntro')) banner('Back Seat','Picking up where you saved. The duffel is in your car on Front St.','gold'); }
  else if(!modAny('skipIntro')) introCut(); }

function playerControl(dt){
  const up=keys.KeyW||keys.ArrowUp, dn=keys.KeyS||keys.ArrowDown, lf=keys.KeyA||keys.ArrowLeft, rt=keys.KeyD||keys.ArrowRight;
  if(P.fireT>0) P.fireT-=dt; if(P.shotCD>0) P.shotCD-=dt; if(P.copShotCD>0) P.copShotCD-=dt;
  if(P.lock>0){ P.in.thr=0; P.in.st=0; P.in.hb=true; P.dbAim=false; return; }
  if(wheel.open){ P.in.thr=0; P.in.st=0; P.in.hb=false; P.aiming=false; P.dbAim=false; return; } // sticks are busy picking a weapon
  if(modAny('control',dt)) return;
  const pad=PAD.on;
  if(P.mode==='car'){
    let pthr=0; if(pad){ pthr=PAD.rt-PAD.lt; if(!PAD.rt&&!PAD.lt) pthr=-PAD.ly; } // triggers, or push the stick up to drive
    P.in.thr=clamp((up?1:0)-(dn?1:0)+pthr,-1,1);
    P.in.st=clamp((lf?1:0)-(rt?1:0)-(pad?PAD.lx:0),-1,1);
    P.in.hb=!!keys.Space||(pad&&PAD.a);
    if(drunk()) P.in.st=clamp(P.in.st+Math.sin(time*1.7)*.32,-1,1);
    driveBy(dt,pad);
    return;
  }
  if(P.fly){ flyDev(dt); return; }
  if(STASH.t>=0){ P.moving=false; animLimbs(dev,0,0); const k=Math.sin(Math.min(1,STASH.t/1.1)*Math.PI); dev.AR.rotation.x=dev.AL.rotation.x=-1.4*k; return; } // hands busy with the bag
  const armed=P.weapon!=='fists';
  const aiming=P.aiming=armed&&((pad&&PAD.lt>.35)||!!keys.KeyK);
  const sprint=!aiming&&!P.tired&&(keys.ShiftLeft||keys.ShiftRight||(pad&&PAD.a));
  let sp=0;
  if(pad&&(PAD.lx||PAD.ly)){ // controller: walk the way the stick points, relative to the camera
    const fx=Math.sin(camA), fz=Math.cos(camA), mx=-fx*PAD.ly-fz*PAD.lx, mz=-fz*PAD.ly+fx*PAD.lx, mag=hyp(mx,mz);
    if(!aiming) P.h+=angDiff(P.h,Math.atan2(mx,mz))*Math.min(1,dt*12);
    sp=(aiming?3.2:sprint?9*SPK.s:5*SPK.w)*Math.min(1,mag); P.x+=mx/(mag||1)*sp*dt; P.z+=mz/(mag||1)*sp*dt;
  } else if(aiming&&MS.aim){ // aiming with the mouse: the mouse moves the crosshair, so WASD steps (and strafes) instead
    const f=(up?1:0)-(dn?1:0), s=(lf?1:0)-(rt?1:0), m=hyp(f,s); if(m){ sp=3.2; const sh=Math.sin(P.h), ch=Math.cos(P.h); P.x+=(sh*f+ch*s)/m*sp*dt; P.z+=(ch*f-sh*s)/m*sp*dt; }
  } else {
    const slow=P.aimHit&&P.aimHit.hit?.5:1;
    const zk=P.scoped?clamp(P.zoom/45,.18,1):1; // through a scope, keys steer finer the further you zoom
    P.h+=((lf?1:0)-(rt?1:0))*(aiming?1.1*slow*zk:2.9)*dt; // aiming with keys: A/D move the crosshair sideways...
    if(aiming){ P.pitch=clamp(P.pitch+((up?1:0)-(dn?1:0))*.55*slow*zk*dt,P.scoped?-1.45:-.5,AIMUP); sp=0; } // ...and W/S move it up and down (a scope can look much further down: rooftops from the Tower)
    else sp=(sprint?9*SPK.s:5*SPK.w)*((up?1:0)-(dn?.6:0));
    P.x+=Math.sin(P.h)*sp*dt; P.z+=Math.cos(P.h)*sp*dt;
  }
  P.moving=Math.abs(sp)>4; P.spd=Math.abs(sp); stamina(dt,sprint&&Math.abs(sp)>5.5);
  if(drunk()){ P.h+=Math.sin(time*1.3)*.5*dt; }
  if(aiming){ P.aimT=.3; if(inputMode==='pad') P.h=camA; } // controller: Dev points where the camera points
  else P.pitch+=(-.02-P.pitch)*Math.min(1,dt*6);
  if(armed&&(aiming||P.aimT>0)){ P.aimHit=shootRay(aimRay(),WEAPONS[P.weapon].range); if(aiming&&P.aimHit.kind==='cop') P.threatT=Math.max(P.threatT,3); } else P.aimHit=null;
  const trig=(pad&&PAD.rt>.5)||!!keys.KeyF;
  if(trig&&(!P.trigPrev||WEAPONS[P.weapon].auto)) fire();
  P.trigPrev=trig;
  if(!modAny('constrain')){ if(!P.zone&&!P.wet) pedBump(); resolve(P,.55); }
  P.ph+=Math.abs(sp)*dt*1.9; animLimbs(dev,P.ph,Math.abs(sp)>0?Math.min(1,Math.abs(sp)/7):0);
  if(P.punchT>0){ P.punchT-=dt; dev.AR.rotation.x=-1.6*Math.sin(Math.PI*P.punchT/.35); }
  if(P.aimT>0){ P.aimT-=dt; if(armed){ dev.AR.rotation.x=-Math.PI/2; dev.AL.rotation.x=-1.1; } }
}
