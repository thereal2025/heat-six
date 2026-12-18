// Heat Six · Fire, and the things cars knock down.
// A wrecked car catches fire at the engine. The fire grows, and about a minute later the car blows, unless a fire truck gets there first.
// A wreck burns for a while after it blows, and so does the ground where a grenade or a rocket went off. Get in the flames and you burn;
// stand too close and the heat hurts. Hit a lamp post or a tree hard enough and it goes over, turning on its base; everything is put back
// once you're far away.

// ================= fire =================
const FIRE={list:[],snd:null,burn:0,acc:0,heat:0,tk:0,warn:-99,spr:[],mat:null,lt:0};
// a burning car keeps its fire on itself: v.fire={t, boom (when it blows), k (0..1: how big), ex (seconds since it blew, -1 before), done}
const fireCan=v=>!v.removed&&!v.s.custom&&!v.s.boat&&!v.sink&&!v.sunk&&!(v.sinkT>=0)&&!v.out;
// the fire department comes for a burning car (one truck per car: the explosion doesn't call a second one)
function fireCall(v){ if(state!=='play') return; const pp=playerPos(); if(hyp(v.pos.x-pp.x,v.pos.z-pp.z)>220) return; if(EMS.calls.some(c=>c.v===v&&!c.done)) return; EMS.calls.push({kind:'fire',x:v.pos.x,z:v.pos.z,v,t:0}); }
{ const oe=onExplode; onExplode=function(v){ if(EMS.calls.some(c=>c.v===v&&!c.done)) return; oe(v); }; }
{ const rp=repair; repair=function(v){ rp(v); v.fire=null; v.fireW=0; }; }
// the ground burns for a few seconds where something went bang
function fireGround(x,z,r,life){ if(P.zone||!isLand(x,z)||FIRE.list.length>=10) return; FIRE.list.push({x,z,r,life,t:0,k:0}); }
{ const b0=blast; blast=function(x,y,z,R,other){ b0(x,y,z,R,other); if(y-groundAt(x,z)<2.6) fireGround(x,z,1.5,rnd(7,11)); }; }

// every flame there is, as a shape: a ball (the engine), a stick (a whole burning car) or a patch on the ground
function fireEach(fn){
  for(const v of vehicles){ const F=v.fire; if(!F||F.done||F.k<=0) continue; const fx=Math.sin(v.h), fz=Math.cos(v.h), y=(v.pos.y||0)+.9;
    if(!v.exploded){ const q=v.s.L*.3; fn(v.pos.x+fx*q,y,v.pos.z+fz*q,.7+.8*F.k,F.k*.75,v,0); }
    else fn(v.pos.x,y,v.pos.z,v.s.w*.5+.3*F.k,F.k,v,v.s.L*.42); }
  for(const f of FIRE.list) if(f.k>0) fn(f.x,.4,f.z,f.r*(.6+.4*f.k),f.k*.8,null,0); }
// how far a point is from the edge of one of those shapes (less than 0: inside the flames)
function fireGap(px,pz,x,z,r,v,half){ if(!half) return hyp(px-x,pz-z)-r; const fx=Math.sin(v.h), fz=Math.cos(v.h), a=clamp((px-x)*fx+(pz-z)*fz,-half,half); return hyp(px-x-fx*a,pz-z-fz*a)-r; }

function fireTick(dt){
  // cars: smoke, then flames at the engine, bigger and bigger, then the bang, then the wreck burns down
  for(const v of vehicles){ let F=v.fire;
    if(!F){ if(!v.wrecked||!fireCan(v)) continue;
      if(v.exploded){ v.fire={t:0,boom:0,k:1,ex:0}; continue; }
      v.fireW=(v.fireW||0)+dt; if(v.fireW<2.2) continue;
      F=v.fire={t:0,boom:rnd(54,66),k:.25,ex:-1}; fireCall(v); scare(v.pos.x,v.pos.z,16);
      const pp=playerPos(); if(hyp(v.pos.x-pp.x,v.pos.z-pp.z)<60) flash(v.pos.x+Math.sin(v.h)*v.s.L*.3,1.2,v.pos.z+Math.cos(v.h)*v.s.L*.3,1.4,'#ffb347',.12);
      if(P.car===v) toast(`It's on fire! Get out (${KEYL[inputMode].use}) before it blows`,'red'); continue; }
    if(F.done) continue;
    if(v.removed||v.sink||v.sunk||v.sinkT>=0){ F.done=1; continue; }
    if(v.out){ if(v.exploded) F.done=1; else { v.fire=null; const pp=playerPos(); if(hyp(v.pos.x-pp.x,v.pos.z-pp.z)<60) toast('The fire department put it out',''); } continue; }
    F.t+=dt;
    if(!v.exploded){ F.k=Math.min(1,.25+F.t/36); if(F.t>=F.boom) explode(v); }
    else { if(F.ex<0) F.ex=0; F.ex+=dt; F.k=F.ex<16?1:clamp(1-(F.ex-16)/22,0,1); if(F.k<=0) F.done=1; } }
  for(let i=FIRE.list.length-1;i>=0;i--){ const f=FIRE.list[i]; f.t+=dt; f.k=Math.min(f.t/.25,clamp((f.life-f.t)/2.5,0,1)); if(f.t>=f.life) FIRE.list.splice(i,1); }

  // you: in the flames you catch (and keep burning a few seconds after), near them the heat gets you. Water puts you out
  const pp=playerPos(), foot=P.mode==='foot'&&!P.car, me=P.car; let gap=1e9, loud=0, lx=0, lz=0;
  fireEach((x,y,z,r,k,v,half)=>{ const g=fireGap(pp.x,pp.z,x,z,r,v,half); if(g<gap) gap=g; const d=hyp(x-pp.x,z-pp.z), a=k*clamp(1-d/90,0,1)*(v&&v.exploded?1:.75); if(a>loud){ loud=a; lx=x; lz=z; } });
  const live=state==='play'&&P.lock<=0&&!CUT.on&&!P.zone;
  if(P.wet) FIRE.burn=0;
  if(live&&foot&&!P.wet){ if(gap<.2){ if(FIRE.burn<=0) toast('You\'re on fire! Get clear of it, or find water','red'); FIRE.burn=3; } else if(gap<2.4) FIRE.heat+=dt*(2.4-gap)*1.7; }
  if(FIRE.burn>0){ FIRE.burn-=dt; if(live) FIRE.acc+=dt*11; }
  if(live&&me&&me.fire&&!me.fire.done&&me.fire.k>.6){ FIRE.acc+=dt*5*me.fire.k; if(time-FIRE.warn>6){ FIRE.warn=time; toast('It\'s getting hot in here. Get out!','red'); } }
  if(live&&FIRE.heat>0){ FIRE.acc+=FIRE.heat; if(FIRE.burn<=0&&time-FIRE.warn>7){ FIRE.warn=time; toast('Too close to the fire',''); } } FIRE.heat=0;
  FIRE.tk-=dt; if(FIRE.tk<=0){ FIRE.tk=.35; if(FIRE.acc>=1&&live){ hurt(FIRE.acc); } if(FIRE.acc>=1||!live) FIRE.acc=0; }
  if(FIRE.burn>0&&foot){ const a=clamp(FIRE.burn/1.2,.4,1); if(a>loud){ loud=a; lx=pp.x; lz=pp.z; } }

  // the sound: one loop, for the loudest fire you can hear
  if(HSA()){ if(!FIRE.snd&&loud>.01) FIRE.snd=HSAudio.fire(); if(FIRE.snd) FIRE.snd.set({amount:loud,pos:{x:lx,z:lz}}); }
  else if(FIRE.snd){ FIRE.snd.set({amount:0}); }
  fireDraw(dt,pp,foot); }

// ---- what fire looks like: with Particles on, the particle flames (the cars' are in 35-gfx-effects.js); on Classic, a few glowing sprites ----
function fireSprites(){ if(FIRE.mat) return FIRE.mat; const t=canvasTex(64,128,x=>{ x.clearRect(0,0,64,128); const g=x.createLinearGradient(0,128,0,0); g.addColorStop(0,'rgba(255,250,210,1)'); g.addColorStop(.3,'rgba(255,196,70,.95)'); g.addColorStop(.62,'rgba(255,96,20,.75)'); g.addColorStop(1,'rgba(160,20,0,0)');
    x.fillStyle=g; x.beginPath(); x.moveTo(32,2); x.bezierCurveTo(46,40,62,70,58,96); x.bezierCurveTo(54,122,10,122,6,96); x.bezierCurveTo(2,70,18,40,32,2); x.fill(); });
  return FIRE.mat=new THREE.SpriteMaterial({map:t,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,fog:true}); }
function fireDraw(dt,pp,foot){ const hd=typeof fx==='function'&&FXQ>0, cx=camera.position.x, cz=camera.position.z; let n=0;
  const spr=(x,y,z,w,h)=>{ let s=FIRE.spr[n]; if(!s){ if(n>=40) return; s=FIRE.spr[n]=new THREE.Sprite(fireSprites()); s.renderOrder=7; scene.add(s); } n++; s.visible=true; s.position.set(x,y+h*.42,z); s.scale.set(w,h,1); };
  const tongues=(x,y,z,r,k,i0,m)=>{ for(let i=0;i<m;i++){ const ph=time*(13+i*3)+i0+i*1.7, a=i/m*TAU+i0, q=r*.45*(i%2?1:.4), w=(.6+.7*k)*(.85+.2*Math.sin(ph))*Math.min(1.6,r), h=w*(1.7+.35*Math.sin(ph*1.3)); spr(x+Math.cos(a)*q,y-.55,z+Math.sin(a)*q,w,h); } };
  fireEach((x,y,z,r,k,v,half)=>{ if(hyp(x-cx,z-cz)>150) return;
    if(v){ if(hd) return; // the car fires have their own particles
      if(half){ const fx=Math.sin(v.h), fz=Math.cos(v.h); for(const a of [-.7,0,.7]) tongues(x+fx*half*a,y,z+fz*half*a,v.s.w*.5,k,a*3+v.pos.x,2); } else tongues(x,y,z,r*.8,k,v.pos.x,3); return; }
    if(hd){ let c=some(dt*26*k); while(c-->0){ const a=Math.random()*TAU, q=Math.sqrt(Math.random())*r*.8; fx('fire',x+Math.cos(a)*q,.15+Math.random()*.3,z+Math.sin(a)*q,r11()*.3,1.2+Math.random(),r11()*.3,{s:.8+Math.random()*.6*k}); } c=some(dt*4*k); while(c-->0) fx('black',x+r11()*.6,1.4,z+r11()*.6,r11()*.4,1.5,r11()*.4,{s:.55});
      if(GFX.lamps){ const f=.75+.25*Math.sin(time*17+x)*Math.sin(time*9.3+z); lampNow(x,1.4,z,52*k*f,21*k*f,5*k*f,16,1.4); } }
    else tongues(x,.55,z,r,k,x+z,4); });
  if(FIRE.burn>0&&foot){ const k=clamp(FIRE.burn/1.2,.45,1); if(hd){ let c=some(dt*56*k); while(c-->0){ const a=Math.random()*TAU, q=.22+Math.random()*.14; fx('fire',pp.x+Math.cos(a)*q,.2+Math.random()*1.5,pp.z+Math.sin(a)*q,P.vx*.4+Math.cos(a)*.3,1+Math.random(),P.vz*.4+Math.sin(a)*.3,{s:.45+Math.random()*.35}); } if(Math.random()<dt*10) fx('black',pp.x,1.9,pp.z,P.vx*.3,1.4,P.vz*.3,{s:.4}); if(GFX.lamps) lampNow(pp.x,1.3,pp.z,40*k,16*k,4*k,12,1.3); }
    else { const cx2=camera.position.x-pp.x, cz2=camera.position.z-pp.z, cl=hyp(cx2,cz2)||1, ox=cx2/cl*.34, oz=cz2/cl*.34, sx=-oz, sz=ox; for(let i=0;i<4;i++){ const ph=time*15+i*2.1, w=.5+.1*Math.sin(ph)+(i===1?.15:0), s=(i%2?1:-1)*(.35+.25*Math.sin(ph*.7)); spr(pp.x+ox+sx*s,.1+i*.33,pp.z+oz+sz*s,w,w*(1.8+.3*Math.sin(ph*1.3))); } } }
  for(let i=n;i<FIRE.spr.length;i++) FIRE.spr[i].visible=false; }

// ================= lamp posts and trees =================
const FALL=[], FALLM=new THREE.Matrix4(), FALL0=new THREE.Matrix4().makeScale(0,0,0), FALLQ=new THREE.Quaternion(), FALLV=new THREE.Vector3();
for(const l of LAMPS) if(l.col) l.col.brk={lamp:l};
for(const t of TREES) if(t.col) t.col.brk={tree:t};
// one copy of an instanced mesh: in or out. The occlusion culler (29-gfx-cull.js) keeps its own copy of every matrix and writes them back each frame,
// so that copy gets changed too
function instPut(m,k,M){ const q=CUL.ic&&CUL.ic.find(e=>e.m===m); if(q){ M.toArray(q.M,k*16); q.g=null; q.k=0; return; } m.setMatrixAt(k,M); m.instanceMatrix.needsUpdate=true; }
function instGet(m,k,M){ const q=CUL.ic&&CUL.ic.find(e=>e.m===m); if(q) return M.fromArray(q.M,k*16); m.getMatrixAt(k,M); return M; }
// one piece that falls: shares the shapes and the paint of the ones standing, so it looks just like them
function fallPiece(par,geo,mat,M,col){ const m=new THREE.InstancedMesh(geo,mat,1); m.setMatrixAt(0,M); if(col) m.instanceColor=new THREE.InstancedBufferAttribute(new Float32Array(col),3); m.castShadow=true; m.receiveShadow=true; m.frustumCulled=false; m._noHD=true; par.add(m); return m; }
// leaves knocked off a tree: the colours of its crown
function fallLeaves(x,y,z,n,vx,vz){ if(!FXQ) return; const C=[[.16,.26,.07],[.22,.32,.09],[.12,.20,.05],[.30,.30,.08]]; for(let k=0,m=some(n);k<m;k++) fx('leaf',x+r11()*1.8,y+r11()*1.2,z+r11()*1.8,vx+r11()*2.5,1+Math.random()*2.5,vz+r11()*2.5,{c:C[k%4],s:.8+Math.random()*.5}); }

// a car going fast enough takes a post or a tree down with it, instead of stopping dead (checked just before the car is pushed back out of things)
function fallHit(v){ if(v.s.custom||v.s.bike||v.air||(v.pos.y||0)>1.2||v.removed) return; const sp=hyp(v.vx,v.vz); if(sp<6) return;
  const fx=Math.sin(v.h), fz=Math.cos(v.h), r=v.s.w/2, off=v.s.L/2-r, ux=v.vx/sp, uz=v.vz/sp, heavy=Math.sqrt(Math.max(1,v.mass||1));
  for(const s of [1,0,-1]){ const cx=v.pos.x+fx*off*s, cz=v.pos.z+fz*off*s;
    for(let i=Math.floor((cx-r)/CELL);i<=Math.floor((cx+r)/CELL);i++) for(let j=Math.floor((cz-r)/CELL);j<=Math.floor((cz+r)/CELL);j++){ const arr=COL.get((i+100)*1000+j+100); if(!arr) continue;
      for(const b of arr){ if(!b.brk||b.h<=.3) continue; const bx=clamp(cx,b.minx,b.maxx), bz=clamp(cz,b.minz,b.maxz); if(hyp(cx-bx,cz-bz)>=r+.08) continue;
        const ox=(b.minx+b.maxx)/2-v.pos.x, oz=(b.minz+b.maxz)/2-v.pos.z; if(ox*ux+oz*uz<=0) continue; // backing away from it
        if(sp*heavy<(b.brk.tree?11:6.5)) continue; fallStart(b.brk,v,sp,ux,uz); } } } }
{ const rc=resolveCar; resolveCar=function(v){ fallHit(v); return rc(v); }; }

function fallStart(B,v,sp,ux,uz){ const l=B.lamp, t=B.tree, b=l?l.col:t.col, x=l?l[0]:t.x, z=l?l[1]:t.z; b.h=0;
  // it goes the way the car was going, leaning a little to the side it was hit on
  const side=clamp(((x-v.pos.x)*uz-(z-v.pos.z)*ux)*.25,-.35,.35); let dx=ux+uz*side, dz=uz-ux*side; const dl=hyp(dx,dz)||1; dx/=dl; dz/=dl;
  const g=new THREE.Group(); g.position.set(x,0,z); const F={B,g,x,z,bx:x,bz:z,dx,dz,ax:new THREE.Vector3(dz,0,-dx),th:.05,t:0,rest:false,hid:[],hits:0,vx:v.vx*.3,vz:v.vz*.3};
  const hide=(m,k)=>{ if(!m) return; F.hid.push([m,k,instGet(m,k,new THREE.Matrix4())]); instPut(m,k,FALL0); };
  if(l){ l.down=1; const M=new THREE.Matrix4().makeRotationY(l[2]); hide(l.mp||LAMPM.pole,l.k); hide(l.mh||LAMPM.head,l.k); hide(l.mq||LAMPM.pool,l.k);
    fallPiece(g,LAMPM.pg||LAMPM.pole.geometry,LAMPM.pole.material,M); fallPiece(g,LAMPM.hg||LAMPM.head.geometry,LAMPM.head.material,M);
    Object.assign(F,{g0:2.1,w:clamp(sp*.11,.55,2.6),thR:Math.PI/2-.03,len:7});
    v.vx*=.8; v.vz*=.8; damage(v,7,Math.min(sp*.45,11)); if(FXQ) sparkHit(x,.7,z,1.4); else flash(x,.8,z,.8,'#ffe08a',.06);
    if(HSA()) HSAudio.impact('metal',{x,z},.9); }
  else { const hdT=VGX.on&&t.m; if(TREEM.length&&t.k!=null){ hide(t.mt||TREEM[0],t.k); hide(t.mc||TREEM[1],t.k); } if(t.m){ t.gone=true; VGX.key=''; }
    if(hdT){ const K=treeKinds()[t.v], M=new THREE.Matrix4().fromArray(t.m); M.elements[12]=M.elements[14]=0; const tr=VGX.near.find(m=>m.ud===t.v&&m.geometry===K.tr), cr=VGX.near.find(m=>m.ud===t.v&&m.geometry===K.c1);
      if(tr) fallPiece(g,K.tr,tr.material,M); if(cr) fallPiece(g,K.c1,cr.material,M,t.tint);
      const cd=CDS.veg>1&&VGX.cards.find(m=>m.ud===t.v); if(cd) fallPiece(g,K.cards,cd.material,M,t.tint).castShadow=false; }
    else if(TREEM.length&&t.k!=null){ for(const m of [t.mt||TREEM[0],t.mc||TREEM[1]]){ const M=instGet(m,t.k,new THREE.Matrix4()).clone(); const e=F.hid.find(h=>h[0]===m); if(e) M.copy(e[2]); M.elements[12]=M.elements[14]=0; const c=m.instanceColor?[m.instanceColor.getX(t.k),m.instanceColor.getY(t.k),m.instanceColor.getZ(t.k)]:null; fallPiece(g,m.geometry,m.material,M,c); } }
    Object.assign(F,{g0:9.8/(3.6*(t.s||1)),w:clamp(sp*.05,.3,1.15),thR:hdT?1.2:1.02,len:4.4*(t.s||1)});
    v.vx*=.5; v.vz*=.5; damage(v,Math.max(6,(sp-9)*2.4),sp*.8); fallLeaves(x,3.4*(t.s||1),z,26,v.vx*.4,v.vz*.4); if(!FXQ) for(let k=0;k<3;k++) puff(x+rnd(-1,1),3+k,z+rnd(-1,1));
    if(HSA()) HSAudio.impact('crash',{x,z},.8); }
  scene.add(g); FALL.push(F); if(v.isPlayer){ shakeAmt=Math.max(shakeAmt,l?.35:.7); rumble(l?.4:.8,.6,200); }
  if(FALL.length>30){ let far=null, fd=-1; const pp=playerPos(); for(const q of FALL) if(q.rest){ const d=hyp(q.x-pp.x,q.z-pp.z); if(d>fd){ fd=d; far=q; } } if(far) fallBack(far); } }
function fallBack(F){ const i=FALL.indexOf(F); if(i>=0) FALL.splice(i,1); scene.remove(F.g); for(const [m,k,M] of F.hid) instPut(m,k,M); const l=F.B.lamp, t=F.B.tree;
  if(l){ l.down=0; l.col.h=7; } else { t.gone=false; VGX.key=''; t.col.h=6; } }
function fallTick(dt){ const pp=playerPos();
  for(let i=FALL.length-1;i>=0;i--){ const F=FALL[i]; F.t+=dt;
    if(!F.rest){ F.w+=F.g0*Math.sin(F.th)*dt; F.th+=F.w*dt; const q=Math.exp(-4.5*dt); F.vx*=q; F.vz*=q; F.bx+=F.vx*dt; F.bz+=F.vz*dt;
      if(F.th>=F.thR){ F.th=F.thR; const hard=F.w>1.1; if(hard&&F.hits<3){ F.w*=-.26; F.hits++; } else { F.w=0; F.rest=true; }
        if(F.hits===1&&hard){ const tx=F.bx+F.dx*F.len, tz=F.bz+F.dz*F.len, d=hyp(tx-pp.x,tz-pp.z); if(FXQ) fxDust(tx,.1,tz,F.B.tree?14:6); else puff(tx,.4,tz);
          if(F.B.tree) fallLeaves(tx-F.dx*1.5,1.2,tz-F.dz*1.5,30,F.dx*2,F.dz*2); if(HSA()) HSAudio.impact(F.B.tree?'crash':'metal',{x:tx,z:tz},F.B.tree?.9:.6); if(d<25) shakeAmt=Math.max(shakeAmt,F.B.tree?.45:.2);
          const a=clamp((pp.x-F.bx)*F.dx+(pp.z-F.bz)*F.dz,0,F.len); if(P.mode==='foot'&&hyp(F.bx+F.dx*a-pp.x,F.bz+F.dz*a-pp.z)<(F.B.tree&&a>F.len*.5?1.8:.8)) hurt(F.B.tree?30:15); } } // (don't stand under it)
      F.g.position.set(F.bx,0,F.bz); F.g.quaternion.setFromAxisAngle(F.ax,F.th); }
    const d=hyp(F.x-pp.x,F.z-pp.z); if(F.rest&&(d>170&&F.t>25||d>320)) fallBack(F); }
  // the street-lamp light the shaders work out from the street grid: the two downed posts nearest the camera stay dark
  const U=GU.hDL.value, cx=camera.position.x, cz=camera.position.z; let a=null,b=null,da=1e9,db=1e9;
  for(const F of FALL){ const l=F.B.lamp; if(!l) continue; const d=Math.abs(l[0]-cx)+Math.abs(l[1]-cz); if(d<da){ b=a; db=da; a=l; da=d; } else if(d<db){ b=l; db=d; } }
  const hx=l=>l?l[0]-Math.sin(l[2])*.9:1e5, hz=l=>l?l[1]-Math.cos(l[2])*.9:1e5; U.set(hx(a),hz(a),hx(b),hz(b)); }

mod({
  update(dt){ fireTick(dt); fallTick(dt); }
});
