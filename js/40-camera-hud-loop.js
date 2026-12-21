// Heat Six · Sound levels, the camera, the HUD and the main loop. Loaded last: this is what starts the game.
// ================= audio =================
let AC=null, eng=null, sir=null, master=null;
function initAudio(){ if(window.HSAudio) try{ HSAudio.init(); applyVolume(); }catch(e){}
  if(AC) return; try{
  AC=new (window.AudioContext||window.webkitAudioContext)(); master=AC.createGain(); master.gain.value=.22; master.connect(AC.destination);
  const o=AC.createOscillator(); o.type='sawtooth'; const f=AC.createBiquadFilter(); f.type='lowpass'; f.frequency.value=420; const g=AC.createGain(); g.gain.value=0; o.connect(f).connect(g).connect(master); o.start(); eng={o,g};
  const s=AC.createOscillator(); s.type='triangle'; const sg=AC.createGain(); sg.gain.value=0; s.connect(sg).connect(master); s.start(); sir={o:s,g:sg};
} catch(e){ AC=null; } }
function blip(freq,dur,type,vol,slide){ if(!AC||muted) return; try{ const o=AC.createOscillator(), gg=AC.createGain(), t=AC.currentTime; o.type=type||'square'; o.frequency.setValueAtTime(freq,t); if(slide) o.frequency.exponentialRampToValueAtTime(slide,t+dur); gg.gain.setValueAtTime(vol||.2,t); gg.gain.exponentialRampToValueAtTime(.001,t+dur); o.connect(gg).connect(master); o.start(t); o.stop(t+dur+.02);}catch(e){} }
let noiseBuf=null;
function bang(vol,dur,freq){ if(!AC||muted) return; try{
  if(!noiseBuf){ noiseBuf=AC.createBuffer(1,AC.sampleRate*1.5|0,AC.sampleRate); const d=noiseBuf.getChannelData(0); for(let i=0;i<d.length;i++) d[i]=Math.random()*2-1; }
  const s=AC.createBufferSource(), f=AC.createBiquadFilter(), gg=AC.createGain(), t=AC.currentTime; s.buffer=noiseBuf; f.type='lowpass'; f.frequency.value=freq||2500;
  gg.gain.setValueAtTime(Math.max(.001,vol),t); gg.gain.exponentialRampToValueAtTime(.001,t+dur); s.connect(f).connect(gg).connect(master); s.start(t); s.stop(t+dur+.02); }catch(e){} }
function sfx(k){ if(k==='thunder') bang(.5,2.4,260); }
const horn=()=>{ if(HSA()){ const c=P.car; HSAudio.horn(c&&c.s.bike?'bike':c&&c.s.cargo?'truck':'car',c?{x:c.pos.x,z:c.pos.z}:null); return; } blip(380,.35,'square',.18);blip(470,.35,'square',.12);};
const chime=()=>{ if(HSA()){ HSAudio.ui('cash'); return; } blip(880,.12,'sine',.2);setTimeout(()=>blip(1320,.18,'sine',.2),90);};
const thud=v=>{ if(HSA()){ HSAudio.impact((v||.5)>.55?'crash':'thud',P.car?{x:P.car.pos.x,z:P.car.pos.z}:null,Math.min(1,(v||.5)*1.2)); return; } blip(120,.25,'sawtooth',.25*(v||.5),40); };
const door=()=>{ if(HSA()){ HSAudio.door('car_open',P.car?{x:P.car.pos.x,z:P.car.pos.z}:null); return; } blip(200,.08,'square',.12,120); };
const ding=()=>{ if(HSA()){ HSAudio.ui('select'); return; } blip(1500,.25,'sine',.08); };
function updateAudio(){ if(!AC) return; const t=AC.currentTime; master.gain.setTargetAtTime(muted?0:.22*(SETT.vol==null?1:SETT.vol/100),t,.05);
  if(HSA()){ eng.g.gain.setTargetAtTime(0,t,.05); sir.g.gain.setTargetAtTime(0,t,.05); return; } // the new engine has it
  const c=P.car, sp=c?hyp(c.vx,c.vz):0; eng.g.gain.setTargetAtTime(c&&!c.wrecked&&state==='play'?.10+Math.min(.08,Math.abs(P.in.thr)*.08):0,t,.08); eng.o.frequency.setTargetAtTime(42+sp*4.2,t,.06);
  let d=1e9; const pp=playerPos(); if(WA.stars>0) for(const v of vehicles) if(isCop(v)&&v.ai==='chase') d=Math.min(d,hyp(v.pos.x-pp.x,v.pos.z-pp.z));
  sir.g.gain.setTargetAtTime(state==='play'&&d<170?.07*(1-d/170):0,t,.1); sir.o.frequency.setTargetAtTime(760+260*Math.sin(time*5),t,.03); }

// ================= camera =================
let camA=START.h, shakeAmt=0, aimBlend=0, dbBlend=0, camPull=1, camDrop=-1; // camDrop: how far the camera is ducking under an awning (-1: snap straight to it)
const CAMQ={x:0,z:0};
// how far a camera at (cx,cy,cz) has to come down so that no awning sits between it and Dev's head at (ax,ay,az)
function awnDrop(ax,ay,az,cx,cy,cz){
  let drop=0; if(cy<=ay) return 0; const dx=cx-ax, dz=cz-az, dy=cy-ay, M=.35;
  for(const b of AWN){ if(ay>=b.y0) continue;
    let t0=0, t1=1;
    if(Math.abs(dx)<1e-6){ if(ax<b.minx-M||ax>b.maxx+M) continue; } else { const p=(b.minx-M-ax)/dx, q=(b.maxx+M-ax)/dx; t0=Math.max(t0,Math.min(p,q)); t1=Math.min(t1,Math.max(p,q)); }
    if(Math.abs(dz)<1e-6){ if(az<b.minz-M||az>b.maxz+M) continue; } else { const p=(b.minz-M-az)/dz, q=(b.maxz+M-az)/dz; t0=Math.max(t0,Math.min(p,q)); t1=Math.min(t1,Math.max(p,q)); }
    if(t0>=t1||ay+dy*t1<b.y0-.3||ay+dy*t0>b.y1+.1) continue; // the view misses it, or passes under or over it
    drop=Math.max(drop,cy-(ay+Math.max(0,b.y0-.3-ay)/t1)); }
  return drop;
}
let vxFarK=0, vxCamD=-1, vxCamH=0; // how far the Far camera has eased out (0..1), and the distance and height the camera glides toward
function updateCamera(dt){
  if(CUT.on){ cutCamera(); return; }
  { const sc=state==='play'&&P.mode==='foot'&&P.aiming&&WEAPONS[P.weapon].scope&&P.lock<=0; // sniper scope: look straight down the barrel
    if(sc!==P.scoped){ P.scoped=sc; dev.g.visible=!sc&&P.mode!=='car'&&!P.hideDev; $('scope').hidden=!sc; }
    if(sc){ const R=aimRay(); let k=0; if(lkHigh()) while(k<60&&hyp(R.ox+R.dx*k-LK_TX,R.oz+R.dz*k-LK_TZ)<14.6) k+=.5; // up the Tower: the scope looks past the glass and the deck's edge
      const cx=R.ox+R.dx*k, cy=R.oy+.06+R.dy*k, cz=R.oz+R.dz*k; camera.position.set(cx,cy,cz); camera.lookAt(cx+R.dx*10,cy+R.dy*10,cz+R.dz*10);
      if(Math.abs(camera.fov-P.zoom)>.05){ camera.fov=P.zoom; camera.updateProjectionMatrix(); }
      if(PAD.on&&inputMode==='pad'){ const k=P.zoom/60; camA-=PAD.rx*Math.abs(PAD.rx)*1.6*k*dt; P.pitch=clamp(P.pitch-PAD.ry*Math.abs(PAD.ry)*1*k*dt,-1.45,AIMUP); }
      sun.position.set(R.ox+SUNDIR.x*260,SUNDIR.y*260,R.oz+SUNDIR.z*260); sun.target.position.set(R.ox,0,R.oz); return; } }
  const mcam=state==='play'?modAny('camera',dt):null;
  if(mcam&&mcam.pos){ camera.position.set(mcam.pos[0],mcam.pos[1],mcam.pos[2]); camera.lookAt(mcam.look[0],mcam.look[1],mcam.look[2]);
    const f=mcam.fov||60; if(Math.abs(camera.fov-f)>.05){ camera.fov=f; camera.updateProjectionMatrix(); }
    sun.position.set(mcam.look[0]+SUNDIR.x*260,SUNDIR.y*260,mcam.look[2]+SUNDIR.z*260); sun.target.position.set(mcam.look[0],0,mcam.look[2]); return; }
  if(state==='set'&&SET.from==='start'){ setCam(dt); return; }
  if(GFX.light&&(state==='start'||$('hud').hidden)){ titleCam(dt); return; }
  if(state==='start'||$('hud').hidden){ const a=time*.05; camera.position.set(-60+Math.sin(a)*250,105,70+Math.cos(a)*250); camera.lookAt(-90,40,60);
    sun.position.set(-100+SUNDIR.x*300,SUNDIR.y*300,60+SUNDIR.z*300); sun.target.position.set(-100,0,60); return; }
  let tx,tz,ty,head,dist,ht;
  if(mcam){ tx=mcam.tx; ty=mcam.ty; tz=mcam.tz; head=mcam.head; dist=mcam.dist; ht=mcam.ht; }
  else if(P.mode==='car'&&P.car){ const v=P.car, sp=hyp(v.vx,v.vz), bk=v.s.bike; tx=v.pos.x; tz=v.pos.z; ty=1.3+v.pos.y; head=P.dbAim?v.h+P.dbYaw:v.h; dist=(bk?7.5:10.5)+Math.min(7,sp*.14); ht=(bk?3.2:4.2)+sp*.03; }
  else { tx=P.x; tz=P.z; ty=1.6+(P.fly?Math.max(0,P.fly.y-.15):pY()); head=P.h; dist=6.5; ht=2.6; }
  { const f=vxFarK+=((farCam?1:0)-vxFarK)*Math.min(1,dt*4); if(f>.001){ dist+=Math.min(dist*.9,12)*f; ht+=Math.min(ht*1.6,9)*f; } } // Far camera: eases out and back, at most 12 m further (a jet's own view is far enough already)
  if(vxCamD<0){ vxCamD=dist; vxCamH=ht; } else { const k=Math.min(1,dt*(dist<vxCamD?3.5:2.5)); vxCamD+=(dist-vxCamD)*k; vxCamH+=(ht-vxCamH)*k; } dist=vxCamD; ht=vxCamH; // never jumps: in and out of a jet, a car, a parachute, it glides
  // aiming: blend into a tight over-the-shoulder view (on foot), or pull in behind the window you're shooting from (drive-by)
  const ab=aimBlend+=((P.mode==='foot'&&P.aiming?1:0)-aimBlend)*Math.min(1,dt*10);
  const db=dbBlend+=((P.mode==='car'&&P.dbAim?1:0)-dbBlend)*Math.min(1,dt*8);
  dist+=(3.6-dist)*ab; ht+=(.85-ht)*ab; dist+=(6.4-dist)*db*.85; ht+=(2-ht)*db*.85;
  if(PAD.on&&inputMode==='pad'&&P.mode==='foot'){ // on foot with a controller, the right stick owns the camera
    if(P.aiming){ const slow=P.aimHit&&P.aimHit.hit?.45:1; camA-=PAD.rx*Math.abs(PAD.rx)*1.9*slow*dt; // fine control while aiming; slows a bit over a target
      P.pitch=clamp(P.pitch-PAD.ry*Math.abs(PAD.ry)*1.1*slow*dt,-.5,AIMUP); } // stick up/down: aim high (windows) or low (tires)
    else camA-=PAD.rx*2.8*dt;
  }
  else {
    if(P.dbAim) lookOff=0; else if(PAD.on&&PAD.rx) lookOff=-PAD.rx*2.4; else if(!dragging) lookOff*=Math.exp(-1.6*dt);
    camA+=angDiff(camA,head+lookOff)*Math.min(1,dt*(P.dbAim?10:P.mode==='car'?3.2:P.aiming?12:5));
  }
  if(drunk()) camA+=Math.sin(time*.9)*.25*dt;
  const sh=shakeAmt*GFX.shake*.01; shakeAmt*=Math.exp(-6*dt);
  const fx=Math.sin(camA), fz=Math.cos(camA), side=1.05*ab, look=4+21*ab+14*db;
  camera.position.set(tx-fx*dist-fz*side+(Math.random()-.5)*sh, ty+ht+(Math.random()-.5)*sh, tz-fz*dist+fx*side+(Math.random()-.5)*sh);
  if(window.hwCam) hwCam(ty); // stay under a highway deck when you are under it
  { // keep the camera on this side of walls and buildings: pull in fast, ease back out
    const cx=camera.position.x, cy=camera.position.y, cz=camera.position.z, hy=ty+.4, w=segHit(tx,tz,cx,cz,hy,cy), L=hyp(cx-tx,cz-tz)||1;
    const want=w<=1?Math.max(.06,w-.45/L):1; camPull=want<camPull?want:Math.min(want,camPull+dt*1.6);
    if(camPull<1){ camera.position.set(tx+(cx-tx)*camPull, hy+(cy-hy)*camPull, tz+(cz-tz)*camPull); }
    if(ty>-5){ const c=camera.position, q=CAMQ; q.x=c.x; q.z=c.z; // room for the near plane
      for(let it=0;it<2;it++){ const i0=Math.floor((q.x-.5)/CELL),i1=Math.floor((q.x+.5)/CELL),j0=Math.floor((q.z-.5)/CELL),j1=Math.floor((q.z+.5)/CELL);
        for(let i=i0;i<=i1;i++) for(let j=j0;j<=j1;j++){ const arr=COL.get((i+100)*1000+j+100); if(arr) for(const b of arr) if(!b.see&&b.h>c.y-.25) pushOut(q,.5,b); } }
      c.x=q.x; c.z=q.z; }
    const c=camera.position, dr=awnDrop(tx,hy,tz,c.x,c.y,c.z); camDrop=camDrop<0?dr:camDrop+(dr-camDrop)*Math.min(1,dt*(dr>camDrop?14:4)); c.y-=camDrop; } // duck under awnings
  camera.lookAt(tx+fx*look-fz*side, (ty+1)*(1-ab)+ab*(1.75+pY()+Math.tan(P.pitch)*look)+db*Math.tan(P.dbPitch||0)*look, tz+fz*look+fx*side); // the aim view tilts with your aim
  const fov=GFX.fov-GFX.fov*.2*ab; if(Math.abs(camera.fov-fov)>.05){ camera.fov=fov; camera.updateProjectionMatrix(); }
  sun.position.set(tx+SUNDIR.x*260,SUNDIR.y*260,tz+SUNDIR.z*260); sun.target.position.set(tx,0,tz);
}

// ================= HUD =================
const toastsEl=$('toasts');
const STARSVG='<svg viewBox="0 0 24 24"><path d="M12 2.8l2.75 5.9 6.45.72-4.8 4.38 1.34 6.36L12 16.95l-5.74 3.21 1.34-6.36-4.8-4.38 6.45-.72z"/></svg>';
function toast(t,cls){ const d=document.createElement('div'); d.className='toast panel '+(cls||''); t=String(t);
  const m=/^(★+)\s*(.*)$/.exec(t); // a crime the cops saw: its stars in a red badge, then what you did
  if(m){ d.classList.add('crime'); const b=document.createElement('span'); b.className='tst'; b.innerHTML=STARSVG.repeat(Math.min(6,m[1].length)); d.appendChild(b); d.appendChild(document.createTextNode(m[2])); }
  else d.textContent=t;
  toastsEl.appendChild(d); while(toastsEl.children.length>4) toastsEl.firstChild.remove(); setTimeout(()=>d.classList.add('out'),2500); setTimeout(()=>d.remove(),2900); }
let bannerT=0;
function banner(h,p,cls){ if(CEL.on){ CEL.bq=[h,p,cls]; return; } // a celebration is on: this one waits its turn
  const b=$('banner'); b.querySelector('h2').textContent=h; b.querySelector('p').textContent=p||''; b.className=''; void b.offsetWidth; b.className='show '+(cls||''); bannerT=4.2; }
// ---- the good moments: a job paid out, a new rank. A short card that counts the money up, then gets out of the way ----
const CEL={on:false,q:[],bq:null,el:null,t0:0};
function celebrate(o){ CEL.q.push(o); if(!CEL.on) celNext(); }
function celNext(){ const o=CEL.q.shift(); if(!o){ CEL.on=false; if(CEL.bq){ const b=CEL.bq; CEL.bq=null; banner(b[0],b[1],b[2]); } return; }
  CEL.on=true; bannerT=0; $('banner').className='';
  let e=CEL.el; if(!e){ e=CEL.el=document.createElement('div'); e.id='celeb'; $('banner').after(e); }
  const tx=(tag,cls,t)=>{ const x=document.createElement(tag); if(cls) x.className=cls; if(t!=null) x.textContent=t; return x; };
  e.textContent=''; e.className='';
  if(o.kind==='rank'){ // a badge whose ring draws itself, the number rolls over, sparks fly
    const b=tx('div','cbadge'); b.innerHTML='<svg viewBox="0 0 100 100"><circle class="tk" cx="50" cy="50" r="44"/><circle class="rg" cx="50" cy="50" r="44" pathLength="100"/></svg>';
    const n=tx('b','cn',String(o.from==null?o.n:o.from)); b.appendChild(n);
    for(let i=0;i<14;i++){ const s=tx('i','csp'), a=i/14*Math.PI*2+Math.random()*.3, r=70+Math.random()*50; s.style.setProperty('--dx',(Math.cos(a)*r).toFixed(0)+'px'); s.style.setProperty('--dy',(Math.sin(a)*r).toFixed(0)+'px'); s.style.animationDelay=(.55+Math.random()*.15).toFixed(2)+'s'; b.appendChild(s); }
    e.appendChild(b); e.appendChild(tx('div','ck','Rank up')); if(o.line) e.appendChild(tx('p','cl',o.line));
    if(o.from!=null&&o.from!==o.n) setTimeout(()=>{ n.textContent=o.n; n.classList.add('pop'); },650);
  } else {
    e.appendChild(tx('div','ck',o.kick||'Mission passed')); e.appendChild(tx('h3','ct',o.title||''));
    if(o.pay>0){ const m=tx('div','cm','$0'); e.appendChild(m); const t0=performance.now(), dur=Math.min(1800,700+Math.log10(o.pay+1)*220);
      const step=()=>{ if(!m.isConnected) return; const k=Math.min(1,(performance.now()-t0-450)/dur), f=k<0?0:1-Math.pow(1-k,3); m.textContent=money(Math.round(o.pay*f)); if(k<1) requestAnimationFrame(step); };
      requestAnimationFrame(step); }
    if(o.rp>0) e.appendChild(tx('div','crp','+'+Math.round(o.rp).toLocaleString('en-CA')+' RP'));
    if(o.line) e.appendChild(tx('p','cl',o.line));
    if(o.cls) e.classList.add(o.cls); }
  void e.offsetWidth; e.classList.add('show',o.kind==='rank'?'rank':'job'); const hold=o.hold||(o.line&&o.line.length>90?6.4:5.2);
  clearTimeout(CEL.tm); CEL.tm=setTimeout(()=>{ e.classList.add('out'); CEL.tm=setTimeout(()=>{ e.className=''; celNext(); },550); },hold*1000); }
// the neighbourhood you're in, for under the street name
function areaName(x,z){ if(z>256){ for(const L of LAND) if(inPoly(x,z,L.pts)) return ISLANDN[L.n]; return 'Lake Ontario'; } if(z>246) return 'Waterfront';
  const k=Math.floor(x/CELL)+','+Math.floor(z/CELL); return PARKN[k]||NAMES[blockInfo[k]]||'Toronto'; }
const HUDQ={cash:null,cashT:0,w:null,st:'',hp:-1,ar:-1,spd:-1};
const btnK=a=>{ const l=KEYL[inputMode][a]; return `<kbd class="${inputMode==='pad'?'pad pad-'+l.split(' ')[0]:''}">${l}</kbd>`; };
const mc=$('mm').getContext('2d'), V3=new THREE.Vector3();
let hudT=0, radioT=0, radioI=0;
function streetName(x,z){
  const ni=Math.round(x/CELL), nj=Math.round(z/CELL);
  const onV=Math.abs(x-ni*CELL)<9&&ni>=IMIN&&ni<=IMAX&&z<248, onH=Math.abs(z-nj*CELL)<9&&nj>=JMIN&&nj<=JMAX;
  const ew=()=>ewName(nj,x), ns=()=>nsName(ni);
  if(onV&&onH) return ew()+' & '+ns(); if(onH) return ew(); if(onV) return ns();
  if(z>256){ for(const L of LAND) if(inPoly(x,z,L.pts)) return ISLANDN[L.n]; return 'Lake Ontario'; }
  if(z>246) return 'Waterfront';
  const k=Math.floor(x/CELL)+','+Math.floor(z/CELL); return PARKN[k]||NAMES[blockInfo[k]]||'Toronto';
}
function drawMinimap(){
  const pp=playerPos(), S=.85, W2=100, th=camA-Math.PI;
  mc.save(); mc.clearRect(0,0,200,200); mc.beginPath(); mc.arc(W2,W2,99,0,TAU); mc.clip();
  mc.fillStyle='#0d1016'; mc.fillRect(0,0,200,200);
  mc.translate(W2,W2); mc.rotate(th); mc.scale(S,S); mc.translate(-pp.x,-pp.z);
  const flash=(time*6|0)%2;
  const span=170; mapAtlasDraw(mc,pp.x-span,pp.z-span,pp.x+span,pp.z+span); // the same dark atlas as the big map
  const dot=(x,z,r,c,stroke)=>{ mc.beginPath(); mc.arc(x,z,r/S,0,TAU); mc.fillStyle=c; mc.fill(); if(stroke){mc.lineWidth=1.5/S;mc.strokeStyle=stroke;mc.stroke();} };
  if(WA.stars>0&&!WA.seen&&WA.alert<=0&&WA.lastSeen){ const ls=WA.lastSeen, rr=35+WA.stars*8; mc.beginPath(); mc.arc(ls.x,ls.z,rr,0,TAU); mc.fillStyle=flash?'rgba(255,60,60,.22)':'rgba(70,110,255,.22)'; mc.fill(); mc.lineWidth=2/S; mc.strokeStyle='rgba(255,255,255,.5)'; mc.stroke(); }
  MMV.on=1; MMV.x=pp.x; MMV.z=pp.z; modAll('minimap',mc,S); MMV.on=0; // subway lines, property and job icons
  const rt=GPS.route; // the GPS line: dark edge, gold core, over everything on the map
  if(rt&&rt.pts.length>1){ mc.beginPath(); mc.moveTo(pp.x,pp.z); for(let k=1;k<rt.pts.length;k++) mc.lineTo(rt.pts[k][0],rt.pts[k][1]);
    mc.lineJoin='round'; mc.lineCap='round'; mc.lineWidth=8/S; mc.strokeStyle='rgba(21,22,26,.85)'; mc.stroke(); mc.lineWidth=4.5/S; mc.strokeStyle=WPT.p?'#c86bff':'#ffc23d'; mc.stroke(); }
  for(const c of pickups) dot(c.x,c.z,2.4,'#7be35a');
  for(const gp of gunPickups) if(gp.cd<=0) dot(gp.x,gp.z,3.6,'#ff9f1c','#15161a');
  for(const o of officers) if(offUp(o)) { if(o.thug) dot(o.x,o.z,2.6,'#111','#ff4040'); else dot(o.x,o.z,2.6,flash?'#ff3b3b':'#3b6bff','#fff'); }
  for(const v of vehicles){ if(v.isPlayer) continue; if(isCop(v)) dot(v.pos.x,v.pos.z,4,v.ai==='chase'?(flash?'#ff3b3b':'#3b6bff'):'#7fa8ff','#fff'); else if(v.role==='crew'&&(v.driver||v.deployed)) dot(v.pos.x,v.pos.z,4,'#111','#ff4040'); }
  if(objTarget){ let dx=objTarget.x-pp.x, dz=objTarget.z-pp.z; const d=hyp(dx,dz), maxR=92/S; if(d>maxR){dx*=maxR/d;dz*=maxR/d;} dot(pp.x+dx,pp.z+dz,6,'#ffc23d','#15161a'); }
  const ph=P.mode==='car'?P.car.h:P.h; mc.translate(pp.x,pp.z); mc.rotate(Math.atan2(Math.cos(ph),Math.sin(ph)));
  mc.beginPath(); mc.moveTo(7/S,0); mc.lineTo(-5/S,5/S); mc.lineTo(-2.5/S,0); mc.lineTo(-5/S,-5/S); mc.closePath(); mc.fillStyle='#fff'; mc.fill(); mc.lineWidth=1.5/S; mc.strokeStyle='#15161a'; mc.stroke();
  mc.restore();
  mc.fillStyle='rgba(246,239,226,.9)'; mc.font='800 13px Archivo,sans-serif'; mc.textAlign='center';
  const nx=Math.sin(-th), nz=-Math.cos(-th); mc.fillText('N',W2+nx*86,W2+nz*86+5);
}
function hud(dt){
  drawMinimap();
  const pp=playerPos(), arrow=$('arrow');
  if(objTarget){ arrow.hidden=false; const dx=objTarget.x-pp.x, dz=objTarget.z-pp.z, th=camA-Math.PI, c=Math.cos(th), s=Math.sin(th);
    const x2=dx*c-dz*s, y2=dx*s+dz*c; arrow.style.transform=`rotate(${Math.atan2(x2,-y2)}rad)`; } else arrow.hidden=true;
  // crosshair sits exactly where the bullet would land; red means you'd hit a person or a car
  const ret=$('ret'), ah=P.aimHit, showRet=(P.mode==='foot'||P.dbAim||P.aimT>0)&&P.lock<=0&&!wheel.open&&ah&&!melee(P.weapon)&&!P.scoped&&!CUT.on;
  if(showRet){ V3.set(ah.x,ah.y,ah.z).project(camera);
    // red: a person (or a driver behind broken glass) · amber: glass, tire, bodywork
    if(V3.z<1){ ret.hidden=false; ret.style.transform=`translate(${(V3.x+1)/2*innerWidth}px,${(1-V3.y)/2*innerHeight}px)`; const person=ah.kind==='ped'||ah.kind==='cop'||(ah.kind==='veh'&&ah.info.part==='driver')||(ah.kind==='target'&&!!ah.hit&&!!ah.hit.person);
      ret.classList.toggle('lock',person); ret.classList.toggle('part',(ah.kind==='veh'||(ah.kind==='target'&&!!ah.hit&&!!ah.hit.info))&&!person); } else ret.hidden=true;
  } else ret.hidden=true;
  if(bannerT>0){ bannerT-=dt; if(bannerT<=0) $('banner').classList.remove('show'); }
  hudT-=dt; if(hudT>0) return; hudT=.1;
  gpsHud(); $('devtag').hidden=!DEV.on;
  $('cash').textContent=money(P.cash);
  { const ce=$('cash'), cd=$('cashd'); // money in or out: the amount slides in under it for a moment
    if(HUDQ.cash!==null&&P.cash!==HUDQ.cash&&!CUT.on){ const d=P.cash-HUDQ.cash, up=d>0; cd.textContent=(up?'+':'−')+money(Math.abs(Math.round(d*100)/100)); cd.className=''; void cd.offsetWidth; cd.className='on'+(up?'':' down');
      ce.className=up?'up':'down'; HUDQ.cashT=.6; }
    HUDQ.cash=P.cash; if(HUDQ.cashT>0){ HUDQ.cashT-=.1; if(HUDQ.cashT<=0) ce.className=''; } }
  const st=$('stars'); [...st.children].forEach((s,i)=>s.classList.toggle('on',i<WA.stars)); st.classList.toggle('flash',WA.stars>0&&!WA.seen); st.classList.toggle('any',WA.stars>0);
  { const hp=Math.round(clamp(P.hp,0,100)), ar=Math.round(clamp(P.armor||0,0,100)); // health and armour round the map
    if(hp!==HUDQ.hp){ HUDQ.hp=hp; const e=$('hpa'); e.setAttribute('stroke-dasharray',hp+' 100'); e.classList.toggle('low',hp<30); }
    if(ar!==HUDQ.ar){ HUDQ.ar=ar; $('ara').setAttribute('stroke-dasharray',ar+' 100'); } }
  modAll('hud');
  if(HUDQ.w!==P.weapon){ HUDQ.w=P.weapon; $('wico').innerHTML=WICON[P.weapon]||''; }
  $('wn').textContent=WEAPONS[P.weapon].name; $('wa').textContent=melee(P.weapon)?'':infAmmo()?'∞':P.ammo[P.weapon];
  $('bagp').hidden=BAG.where!=='held';
  const c=P.car; $('carw').hidden=!c; $('spdw').hidden=!c; $('radio').hidden=!c;
  if(HUDQ.car!==!!c){ HUDQ.car=!!c; document.body.classList.toggle("incar",!!c); } // (the phone's notes sit above the speedometer)
  if(c){ const hpc=Math.max(0,c.hp/c.s.hp); $('carb').style.width=hpc*100+'%'; $('carw').classList.toggle('low',hpc<.3); const kmh=Math.round(hyp(c.vx,c.vz)*3.6); $('spd').firstChild.textContent=kmh;
    if(kmh!==HUDQ.spd){ HUDQ.spd=kmh; $('spa').setAttribute('stroke-dasharray',Math.min(100,kmh/2.4).toFixed(1)+' 100'); $('spdw').classList.toggle('fast',kmh>160); }
    if(!radioHud()){ radioT-=.1; if(radioT<=0){ radioT=9; radioI=(radioI+1)%RADIO.length; $('radio').textContent='THE 6IX 96.6 · '+RADIO[radioI]; } } }
  $('objT').textContent=objText; $('objD').textContent=objTarget&&P.zone!=='subway'?Math.round(hyp(objTarget.x-pp.x,objTarget.z-pp.z))+' m':'';
  { const sn=modAny('street')||streetName(pp.x,pp.z), ar=P.zone?'':areaName(pp.x,pp.z), k=sn+'|'+ar; if(k!==HUDQ.st){ HUDQ.st=k; const e=$('street'); e.textContent=sn; if(ar&&ar!==sn){ const s=document.createElement('small'); s.textContent=ar; e.appendChild(s); } } }
  let hint='';
  const mh=P.lock<=0&&!CUT.on?modAny('hint'):null;
  if(mh) hint=mh;
  else if(P.lock<=0&&P.mode==='foot'&&!P.fly&&STASH.t<0&&!EXIT.dev&&!ENT.on){
    if(nearLocker()) hint=WA.stars?'Lose the cops before you open the locker':btnK('use')+' put the bag in locker 66';
    else { let best=null,bd=5; for(const v of vehicles){ if(v.wrecked) continue; const d=hyp(v.pos.x-P.x,v.pos.z-P.z); if(d<bd){bd=d;best=v;} }
      if(best){ const bk=best.s.bike;
        if(best.role==='crew'&&best.driver) hint='Locked. The crew is inside.';
        else hint=btnK('use')+(best.driver?(best.role==='cop'?' steal the cop car (big trouble)':bk?' knock the rider off':' carjack'):(best.dev?' get in your car':bk?' get on the bike':' get in')); } } }
  else if(c&&c.wrecked) hint=btnK('use')+' bail out';
  const h=$('hint'); h.hidden=!hint||hint==='-'; if(hint&&hint!=='-') h.innerHTML=hint; // '-': a module wants no tip at all
  $('cuff').hidden=WA.cuff<=0; $('cuffb').style.width=(WA.cuff*100)+'%';
}

// ================= main loop =================
let time=0, last=performance.now(), rT=0;
function respawnTick(dt){
  rT-=dt; if(rT>0) return; rT=.8; const pp=playerPos();
  for(const v of [...vehicles]){ if(v.isPlayer||v.dev||v.role==='crew'||v.mods||v.busy||v.s.custom) continue; const d=hyp(v.pos.x-pp.x,v.pos.z-pp.z);
    if(v.role==='cop'){ if(v.ai==='chase'&&v.driver){ if(d>320) removeVehicle(v); continue; }
      if(d>240){ if(vehicles.filter(o=>o.role==='cop'&&!o.isPlayer).length>2) removeVehicle(v); else { repair(v); placeOnRoad(v,pp.x,pp.z,140,230); } } continue; }
    if(d>240&&(v.role==='ems'||v.role==='fire')&&vehicles.reduce((n,q)=>n+(q.role===v.role?1:0),0)>1){ removeVehicle(v); continue; } // extra units go home
    if(!popKeep(v.pos.x,v.pos.z,pp,rdist().r)){ if(v.role==='parked'&&!v.wrecked) continue; if(v.s.armored){ removeVehicle(v); continue; } repair(v); v.out=false; if(v.role!=='ems'&&v.role!=='fire') v.role='traffic'; else v.siren=false; placeOnRoad(v,pp.x,pp.z,rdist().r*.58,rdist().r*.96); } } // (the armoured truck never turns into traffic)
  for(const p of peds) if(!popKeep(p.x,p.z,pp,rdist().r*.8)) placePed(p,pp.x,pp.z,45,rdist().r*.62);
}
let hudFor='';
function frame(now){
  requestAnimationFrame(frame);
  if(hudFor!==state){ hudFor=state; document.body.classList.toggle('inmenu',['pause','set','binds','saves','acct','net','dev'].includes(state)); } // the in-game display steps aside for menus
  if(GFX.fps&&now-last<1000/GFX.fps-1.5) return; // frame rate limit
  gfxTick((now-last)/1000); step(Math.min(.05,(now-last)/1000)); last=now;
}
function step(dt,noRender){
  readPad(); updateWheel(); if(gfxWait(dt)) return;
  if(wheel.open) dt*=.2; // slow motion while choosing a weapon
  if(state==='menu'){ const c=MENU.o&&MENU.o.cam; if(c) c.call(MENU.o,dt); if(c||stillDraw(dt,true)) gfxRender(); return; }
  if(state==='map'){ STL.on=false; bigMapTick(dt); return; }
  if(state==='pause'||state==='dev'||menuStill()){ if(stillDraw(dt,state==='dev')){ if(state==='set') gfxStill(); gfxRender(); } return; }
  STL.on=false; gfxPre(); time+=dt;
  if(state==='play'){ if(CUT.on) updateCut(dt); else playerControl(dt); }
  updateVehicles(dt); collideVehicles(); updateTrams(dt); updatePeds(dt);
  if(state==='play'){
    if(!CUT.on){ updateOfficers(dt); if(P.threatT>0) P.threatT-=dt; footVsCars(dt); wanted(dt); mission(); crewAI(dt); }
    updatePickups(dt); updateGunPickups(dt); updateStash(dt); gpsUpdate(dt); updateNades(dt); modAll('update',dt);
    if(P.mode!=='foot') stamina(dt,false);
    if(sayT>0){ sayT-=dt; if(sayT<=0) sayClear(); }
    if(P.lock>0){ P.lock-=dt; if(P.lock<1.2&&!P.respawned) respawn(); const L=P.lock; $('fade').style.opacity=L>2.2?0:L>1.2?Math.min(1,(2.2-L)*1.4):Math.max(0,L/1.2); if(P.lock<=0) $('fade').style.opacity=0; }
    P.hurtT+=dt; if(P.hurtT>6&&P.hp<100&&P.lock<=0) P.hp=Math.min(100,P.hp+4*dt);
  } else { for(const c of pickups){ c.m.rotation.y+=dt*2.5; } }
  updateFade(dt); updateSky(state==='play'?dt:0); respawnTick(dt); updateSmoke(dt); updateFx(dt); updateShards(dt);
  if(P.car){ P.x=P.car.pos.x; P.z=P.car.pos.z; }
  dev.g.position.set(P.x,P.fly?P.fly.y:pY(),P.z); dev.g.rotation.set(P.fly?P.fly.rx:(P.bodyX||0),P.h,0);
  modAll('pose'); bagSync(); dbPose(); debugBoxes(); // modules can adjust Dev's pose last (the swimmer's chest pivot)
  FERRY.position.y=Math.sin(time*.7)*.12; FERRY.rotation.z=Math.sin(time*.5)*.012;
  lockRing.visible=M.phase===3&&BAG.where==='held'; if(lockRing.visible){ const s=1+Math.sin(time*4)*.08; lockRing.scale.set(s,s,1); }
  { const glow=M.phase===3?.5+.5*Math.sin(time*4):0; lockDoorMat.emissive.setRGB(.23+.3*glow,.15+.2*glow,0); }
  updateCamera(dt);
  if(state==='play') hud(dt);
  for(const g of gunPickups) if(g.cd<=0) g.outer.visible=g.ring.visible=!CUT.on; // no floating guns in the middle of a scene
  updateAudio(); gfxPost(dt);
  if(!noRender) gfxRender();
}
flushBatches(); flushTrees(); for(const t of GT) if(t.tex) t.tex.needsUpdate=true;
gfxTag(); if(GFX.auto&&!localStorage.getItem('heatsix-graphics')){ gfxSetPreset(gfxGuess(renderer.getContext())); gfxSave(); }
gfxApply(true);
const gpOpen=()=>{ $('play').disabled=false; $('play').textContent='Hit the streets'; titleReady(); padStatus(); }; if(GP.busy) GP.after.push(gpOpen); else gpOpen();
requestAnimationFrame(frame);
