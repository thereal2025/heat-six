// Heat Six · People and vehicles: models, traffic, AI, driving physics, stunt jumps, streetcars and pedestrians.
// ================= people =================
const PG = { leg:new THREE.BoxGeometry(.26,.82,.26).translate(0,-.41,0), torso:new THREE.BoxGeometry(.62,.78,.36), head:new THREE.SphereGeometry(.22,10,8), arm:new THREE.BoxGeometry(.18,.74,.18).translate(0,-.37,0) };
// the body is a little tree: g > legs (with knees and feet) and an upper body > head and arms (with elbows). The plain look only turns the
// hips and shoulders; 32-gfx-models.js hangs a smooth skin on the same joints. look: who they are (clothes, hair), for that skin
const PEOPLE=[];
function makePerson(shirt,pants,skin,look){
  const g=new THREE.Group(), pm=lam(pants), sm=lam(shirt), km=lam(skin);
  const L=new THREE.Mesh(PG.leg,pm), Rr=new THREE.Mesh(PG.leg,pm); L.position.set(-.16,.82,0); Rr.position.set(.16,.82,0);
  const T=new THREE.Mesh(PG.torso,sm); T.position.y=1.21; T.castShadow=true;
  const H=new THREE.Mesh(PG.head,km); H.position.y=1.82; H.castShadow=true;
  const AL=new THREE.Mesh(PG.arm,sm), AR=new THREE.Mesh(PG.arm,sm); AL.position.set(-.41,1.56,0); AR.position.set(.41,1.56,0);
  const G=(par,y)=>{ const o=new THREE.Group(); o.position.y=y; par.add(o); return o; }, B={PV:G(g,.97),U:G(g,0)};
  for(const [m,k] of [[L,'L'],[Rr,'R']]){ B['K'+k]=G(m,-.43); B['F'+k]=G(B['K'+k],-.41); }
  for(const [m,k] of [[AL,'L'],[AR,'R']]){ B['E'+k]=G(m,-.35); B['H'+k]=G(B['E'+k],.35); m.add=function(...a){ B['H'+k].add(...a); return this; }; } // what a hand holds follows the forearm
  B.U.add(T,H,AL,AR); g.add(L,Rr);
  g.add=function(...a){ for(const o of a){ if(o.isMesh&&o.position.y>1.72){ o.position.y-=1.82; H.add(o); } else if(o.isGroup||o.position.y>.9) B.U.add(o); else THREE.Object3D.prototype.add.call(g,o); } return g; }; // hats and glasses go with the head, bags and belts with the chest
  const p={g,L,R:Rr,AL,AR,H,T,B,dye:[shirt,pants,skin||"#c68642"],look:look||null}; PEOPLE.push(p); return p;
}
function animLimbs(p,ph,amp){ const s=Math.sin(ph)*amp; p.L.rotation.x=s; p.R.rotation.x=-s; p.AL.rotation.x=-s*.8; p.AR.rotation.x=s*.8; }

const peds=[];
function pedWalkPos(p){
  const L=SIDE*2, per=L*4; p.t=((p.t%per)+per)%per;
  const seg=Math.floor(p.t/L), u=p.t-seg*L-SIDE; let mx,mz;
  if(seg===0){p.x=p.bx+u;p.z=p.bz-SIDE;mx=1;mz=0;} else if(seg===1){p.x=p.bx+SIDE;p.z=p.bz+u;mx=0;mz=1;}
  else if(seg===2){p.x=p.bx-u;p.z=p.bz+SIDE;mx=-1;mz=0;} else {p.x=p.bx-SIDE;p.z=p.bz-u;mx=0;mz=-1;}
  p.h=Math.atan2(mx*p.dir,mz*p.dir);
}
// ---- sidewalk manners: walkers keep to their line but step round posts, stoops, pillars, parked cars and you,
// keep right for people coming the other way, fall in behind slower walkers, and turn back when the way is shut ----
const PSO=new Map(), PS_WIN=-2.4, PS_WOUT=1.1, PS_R=.36, PS_LOOK=2.4, PSQ={u:0,w:0}, PSB=[], PSC=[];
function psFrame(seg,bx,bz,x,z,o){ // world -> (u along the walk, w out toward the curb) on side seg of the loop round (bx,bz)
  if(seg===0){ o.u=x-bx; o.w=(bz-SIDE)-z; } else if(seg===1){ o.u=z-bz; o.w=x-(bx+SIDE); } else if(seg===2){ o.u=bx-x; o.w=z-(bz+SIDE); } else { o.u=bz-z; o.w=(bx-SIDE)-x; } return o; }
function psObs(bx,bz,seg){ const k=bx+','+bz+','+seg; let L=PSO.get(k); if(L) return L; L=[]; const o={}, seen=new Set();
  for(let i=Math.floor((bx-SIDE-6)/CELL);i<=Math.floor((bx+SIDE+6)/CELL);i++) for(let j=Math.floor((bz-SIDE-6)/CELL);j<=Math.floor((bz+SIDE+6)/CELL);j++){ const arr=COL.get((i+100)*1000+j+100); if(arr) for(const b of arr){
    if(seen.has(b)) continue; seen.add(b); let u0=1e9,u1=-1e9,w0=1e9,w1=-1e9;
    for(let c=0;c<4;c++){ psFrame(seg,bx,bz,c&1?b.maxx:b.minx,c&2?b.maxz:b.minz,o); if(o.u<u0)u0=o.u; if(o.u>u1)u1=o.u; if(o.w<w0)w0=o.w; if(o.w>w1)w1=o.w; }
    if(u1<-SIDE-3||u0>SIDE+3||w1<PS_WIN-PS_R-.3||w0>PS_WOUT+PS_R+.3) continue; L.push({u0,u1,w0,w1,b}); } }
  PSO.set(k,L); return L; }
function psAdd(u,dir,u0,u1,w0,w1){ // a thing near the line: if it's ahead (or alongside), the strip of sidewalk it shuts
  const a=u0-PS_R, b=u1+PS_R, du=dir>0?a-u:u-b; if(du>PS_LOOK||(dir>0?u-b:a-u)>.05) return; PSB.push(w0-PS_R,w1+PS_R); }
function pedStroll(p,dt){
  const L2=SIDE*2, per=L2*4, t=((p.t%per)+per)%per, seg=Math.floor(t/L2), u=t-seg*L2-SIDE, dir=p.dir, off=p.off||0;
  PSB.length=0; let pref=0, follow=1e9, byYou=false;
  let OL=p._psL; if(!OL||p._psx!==p.bx||p._psz!==p.bz||p._pss!==seg){ OL=p._psL=psObs(p.bx,p.bz,seg); p._psx=p.bx; p._psz=p.bz; p._pss=seg; } // each walker keeps its side's list, so the lookup key isn't built every frame
  for(let i=0;i<OL.length;i++){ const o=OL[i]; if(o.b.h>.3) psAdd(u,dir,o.u0,o.u1,o.w0,o.w1); }
  const nStatic=PSB.length;
  if(P.mode==='foot'&&!P.zone&&!P.hideDev&&Math.abs(P.x-p.x)<5&&Math.abs(P.z-p.z)<5){ psFrame(seg,p.bx,p.bz,P.x,P.z,PSQ); const n0=PSB.length; psAdd(u,dir,PSQ.u-.4,PSQ.u+.4,PSQ.w-.42,PSQ.w+.42); if(PSB.length>n0) byYou=true; }
  for(let qi=0;qi<peds.length;qi++){ const q=peds[qi]; if(q===p||q.state!=='walk'||q.bx!==p.bx||q.bz!==p.bz||Math.abs(q.x-p.x)>5||Math.abs(q.z-p.z)>5) continue;
    psFrame(seg,p.bx,p.bz,q.x,q.z,PSQ); const du=(PSQ.u-u)*dir; if(du<=0||du>4.5||Math.abs(PSQ.w-off)>1.2) continue;
    if(q.dir!==dir) pref=-.5*dir; else if(du<1.3) follow=Math.min(follow,q.sp*(du<.8?.5:1)); }
  for(let vi=0;vi<vehicles.length;vi++){ const v=vehicles[vi]; if(Math.abs(v.pos.x-p.x)>8||Math.abs(v.pos.z-p.z)>8||v.pos.y>1.5||hyp(v.vx,v.vz)>4) continue;
    const fx=Math.sin(v.h), fz=Math.cos(v.h), hl=v.s.L/2, hw=v.s.w/2; let u0=1e9,u1=-1e9,w0=1e9,w1=-1e9;
    for(let c=0;c<4;c++){ const a=c&1?hl:-hl, b=c&2?hw:-hw; psFrame(seg,p.bx,p.bz,v.pos.x+fx*a+fz*b,v.pos.z+fz*a-fx*b,PSQ); if(PSQ.u<u0)u0=PSQ.u; if(PSQ.u>u1)u1=PSQ.u; if(PSQ.w<w0)w0=PSQ.w; if(PSQ.w>w1)w1=PSQ.w; }
    psAdd(u,dir,u0,u1,w0,w1); }
  // the free spot nearest to where you are (with a pull toward keeping right), inside the sidewalk
  PSC.length=0; PSC.push(pref); for(let k=0;k<PSB.length;k+=2) PSC.push(PSB[k]-.02,PSB[k+1]+.02);
  let best=null, bc=1e9;
  for(let ci=0;ci<PSC.length;ci++){ const c=PSC[ci]; if(c<PS_WIN||c>PS_WOUT) continue; let ok=true; for(let k=0;k<PSB.length;k+=2) if(c>PSB[k]&&c<PSB[k+1]){ ok=false; break; } if(!ok) continue;
    const cost=Math.abs(c-off)+.35*Math.abs(c-pref); if(cost<bc){ bc=cost; best=c; } }
  let sp=Math.min(p.sp,follow);
  if(best===null){ sp=0; p.wait=(p.wait||0)+dt; // no way past
    let wall=false; for(let k=0;k<nStatic;k+=2) if(PSB[k]<=PS_WIN+.05&&PSB[k+1]>=PS_WOUT-.05) wall=true;
    if(wall||p.wait>(byYou?2.5:1.2)){ p.dir=-dir; p.wait=0; } best=off; }
  else p.wait=0;
  const lat=clamp(best-off,-1.4*dt,1.4*dt); p.off=off+lat;
  p.t+=p.dir*sp*dt; pedWalkPos(p);
  const s2=Math.floor((((p.t%per)+per)%per)/L2), nx=s2===1?1:s2===3?-1:0, nz=s2===0?-1:s2===2?1:0;
  p.x+=nx*p.off; p.z+=nz*p.off;
  if(sp>.05||Math.abs(lat)>1e-4){ const mx=s2===0?1:s2===2?-1:0, mz=s2===1?1:s2===3?-1:0; p.h=Math.atan2(mx*p.dir*sp+nx*lat/dt,mz*p.dir*sp+nz*lat/dt); }
  p.ph+=Math.max(sp,Math.abs(lat)/dt*.6)*dt*5; animLimbs(p,p.ph,sp>.05||Math.abs(lat)>1e-4?.5:0);
}
function pedBump(){ // you and the people on the sidewalk don't pass through each other
  for(const p of peds){ if(p.state!=='walk'&&p.state!=='flee') continue; const dx=P.x-p.x, dz=P.z-p.z; if(Math.abs(dx)>.8||Math.abs(dz)>.8) continue;
    const d=hyp(dx,dz); if(d<.78&&d>1e-4){ const k=(.78-d)/d; P.x+=dx*k; P.z+=dz*k; } } }
function placePed(p,cx,cz,minD,maxD){
  for(let tries=0;tries<40;tries++){
    const b=pick(blocks), d=hyp(b.cx-cx,b.cz-cz); if(d>maxD) continue;
    p.bx=b.cx; p.bz=b.cz; p.t=Math.random()*SIDE*8; p.dir=Math.random()<.5?1:-1; pedWalkPos(p);
    if(hyp(p.x-cx,p.z-cz)<minD) continue;
    p.sp=rnd(1.1,1.8); p.state='walk'; p.y=0; p.off=0; p.wait=0; p.g.rotation.set(0,p.h,0); return;
  }
}
for(let k=0;k<48;k++){
  const pr=makePerson(pick(SHIRTS),pick(PANTS),pick(SKINS)); scene.add(pr.g);
  const p=Object.assign(pr,{state:'walk',bx:0,bz:0,t:0,dir:1,sp:1.4,ph:Math.random()*6,x:0,z:0,y:0,vx:0,vy:0,vz:0,timer:0,h:0});
  peds.push(p); placePed(p,280,140,0,200);
}
function scare(x,z,r){ for(const p of peds){ if(p.state!=='walk')continue; const dx=p.x-x,dz=p.z-z,d=hyp(dx,dz); if(d<r){ const s=rnd(5,7)/(d||1); p.vx=dx*s; p.vz=dz*s; p.state='flee'; p.timer=rnd(5,8);} } }

// ================= vehicles =================
const SPEC = {
  sedan:{L:4.6,w:2,bh:.72,ch:.6,cl:2.4,cz:-.25,max:40,acc:15,hp:100,mass:1,nm:'Maple Sedan'},
  hatch:{L:4.0,w:1.9,bh:.74,ch:.66,cl:2.0,cz:-.45,max:36,acc:14,hp:90,mass:.9,nm:'Bluejay Hatch'},
  sports:{L:4.5,w:2.05,bh:.52,ch:.48,cl:1.8,cz:-.35,max:52,acc:24,hp:80,mass:.9,nm:'Lakeshore GT'},
  suv:{L:4.9,w:2.2,bh:.95,ch:.82,cl:2.9,cz:-.45,max:38,acc:15,hp:140,mass:1.4,nm:'Muskoka Cottager'},
  van:{L:5.4,w:2.2,bh:.95,ch:1.0,cl:1.5,cz:1.7,max:31,acc:11,hp:150,mass:1.6,cargo:true,nm:'Spadina Cargo'},
  bike:{L:2.1,w:.8,bh:.5,ch:0,cl:0,cz:0,max:47,acc:21,hp:55,mass:.45,bike:true,nm:'Ossington 500'},
  ambulance:{L:6.2,w:2.35,bh:1.05,ch:1.3,cl:1.7,cz:1.95,max:35,acc:13,hp:170,mass:1.8,cargo:true,nm:'Lifeline Medic'},
  firetruck:{L:8.8,w:2.55,bh:1.25,ch:1.05,cl:2.1,cz:3.0,max:30,acc:10,hp:260,mass:3,cargo:true,nm:'Hogtown Ladder 6'},
  // newer rides. lampY: headlight height above the clearance · ws: wheel size · lift: gap under a lifted body · bed: pickup bed wall height · tireHP: hits per tire
  super:{L:4.5,w:2.15,bh:.46,ch:.42,cl:1.75,cz:-.25,max:62,acc:30,hp:85,mass:.95,snd:'super',lampY:.12,nm:'Borealis V12'},
  muscle:{L:5.0,w:2.0,bh:.66,ch:.52,cl:1.85,cz:-.55,max:50,acc:22,hp:120,mass:1.15,snd:'muscle',nm:'Don Valley Brawler'},
  pickup:{L:5.4,w:2.15,bh:.9,ch:.78,cl:1.8,cz:.7,max:38,acc:15,hp:150,mass:1.5,bed:.42,snd:'truck',nm:'Loonie 1500'},
  offroad:{L:4.7,w:2.2,bh:1.0,ch:.85,cl:2.3,cz:-.35,max:40,acc:17,hp:170,mass:1.6,lift:.3,ws:1.3,snd:'truck',nm:'Algonquin Portage'},
  armored:{L:6.0,w:2.4,bh:1.05,ch:1.15,cl:1.6,cz:1.75,max:30,acc:10,hp:700,mass:3,cargo:true,armored:true,tireHP:6,snd:'truck',nm:'Vaultline Armoured'}, // heists only: never in traffic
  sportbike:{L:2.1,w:.8,bh:.5,ch:0,cl:0,cz:0,max:58,acc:27,hp:50,mass:.42,bike:true,sport:true,tuck:.62,nm:'Gardiner 600R',make:c=>bikeMesh(c,'sportbike')} // make: so online play draws the sport model too
};
const CLR=.32, VG={}, WINF=[0,1,4,5]; // cab box faces that are windows: 0 left side, 1 right side, 4 windshield, 5 rear
for(const k in SPEC){ const s=SPEC[k], cw=s.w*.86, wz=s.L*.32; s.br=Math.hypot(s.L/2,s.w/2); // br: radius that just contains the box
  if(s.bike){ // a motorcycle: no cab and no glass; the rider sits up top, out in the open
    s.drv={k:1,hips:.92,x:0,z:-.18}; s.drvBox={mn:[-.32,.92,-.55],mx:[.32,1.95,.32]};
    s.parts=[{k:'body',mn:[-.2,.15,-1.05],mx:[.2,1.05,1.05]},{k:'rider',mn:s.drvBox.mn,mx:s.drvBox.mx},
      {k:'tire',i:0,mn:[-.09,0,-1.05],mx:[.09,.66,-.39]},{k:'tire',i:1,mn:[-.09,0,.39],mx:[.09,.66,1.05]}];
    continue; }
  VG[k]={body:new THREE.BoxGeometry(s.w,s.bh,s.L), cab:new THREE.BoxGeometry(cw,s.ch,s.cl), roof:new THREE.BoxGeometry(s.w*.88,.1,s.cl*.92),
    cargo:s.cargo?new THREE.BoxGeometry(s.w,s.ch,s.cz-s.cl/2+s.L/2):null};
  // the driver sits on the left (car-space +x), sized to fit under the roof
  const dk=clamp((s.bh*.6+s.ch*.5)/.77,.7,1), hips=CLR+s.bh+s.ch*.5-.77*dk, dx=cw*.24, dz=s.cz-s.cl*.08;
  s.drv={k:dk,hips,x:dx,z:dz};
  s.drvBox={mn:[dx-.38*dk,hips,dz-.34],mx:[dx+.38*dk,hips+.98*dk,dz+.34]};
  // hit boxes in car space, for bullets
  s.parts=[{k:'body',mn:[-s.w/2,CLR,-s.L/2],mx:[s.w/2,CLR+s.bh,s.L/2]},{k:'cab',mn:[-cw/2,CLR+s.bh,s.cz-s.cl/2],mx:[cw/2,CLR+s.bh+s.ch,s.cz+s.cl/2]}];
  if(s.cargo) s.parts.push({k:'body',mn:[-s.w/2,CLR+s.bh,-s.L/2],mx:[s.w/2,CLR+s.bh+s.ch,s.cz-s.cl/2]});
  let ti=0; for(const sx of [-1,1]) for(const sz of [-1,1]){ const x=sx*(s.w/2-.06), k=s.ws||1; s.parts.push({k:'tire',i:ti++,mn:[x-.17*k,0,sz*wz-.4*k],mx:[x+.17*k,.8*k,sz*wz+.4*k]}); }
  if(s.bed){ const y0=CLR+s.bh, y1=y0+s.bed, z1=s.cz-s.cl/2; // the pickup bed: two side walls and the tailgate (no roof, so rounds can drop in)
    s.parts.push({k:'body',mn:[-s.w/2,y0,-s.L/2],mx:[-s.w/2+.08,y1,z1]},{k:'body',mn:[s.w/2-.08,y0,-s.L/2],mx:[s.w/2,y1,z1]},{k:'body',mn:[-s.w/2,y0,-s.L/2],mx:[s.w/2,y1,-s.L/2+.08]}); }
}
const TIRE=lam('#161616'), WHEEL=new THREE.CylinderGeometry(.4,.4,.32,12).rotateZ(Math.PI/2);
const GLASSW=new THREE.MeshPhongMaterial({color:'#3f5a6b',transparent:true,opacity:.42,shininess:110,specular:0xcfe4ef,side:THREE.DoubleSide,depthWrite:false});
const NOMAT=new THREE.MeshBasicMaterial({visible:false});
function mergeGeos(list){ const ps=[],ns=[]; for(const g0 of list){ const g=g0.index?g0.toNonIndexed():g0; ps.push(...g.attributes.position.array); ns.push(...g.attributes.normal.array); }
  const m=new THREE.BufferGeometry(); m.setAttribute('position',new THREE.Float32BufferAttribute(ps,3)); m.setAttribute('normal',new THREE.Float32BufferAttribute(ns,3)); return m; }
const DG={torso:new THREE.BoxGeometry(.5,.6,.32).translate(0,.3,0), head:new THREE.SphereGeometry(.19,10,8), cap:new THREE.BoxGeometry(.42,.1,.44),
  arms:mergeGeos([new THREE.BoxGeometry(.13,.13,.5).translate(-.2,.5,.24),new THREE.BoxGeometry(.13,.13,.5).translate(.2,.5,.24)])};
const HEAD=new THREE.MeshBasicMaterial({color:'#fff4cc'}), TAIL=new THREE.MeshBasicMaterial({color:'#c01818'}), LAMP=new THREE.BoxGeometry(.42,.18,.06);
// a side profile (z,y points) pushed out across the car's width: for shapes a box can't do (the supercar's wedge)
function sideGeo(pts,w){ const g=new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(p=>new THREE.Vector2(p[0],p[1]))),{depth:w,bevelEnabled:false}); g.rotateY(-Math.PI/2); g.translate(w/2,0,0); return g; }
// extra parts for the newer rides, built only from the type and colour (online play draws other players' cars the same way)
const VXG={}, vxBox=(g,w,h,d,mat,x,y,z)=>{ const k=w+'|'+h+'|'+d, m=new THREE.Mesh(VXG[k]||(VXG[k]=new THREE.BoxGeometry(w,h,d)),mat); m.position.set(x,y,z); m.castShadow=true; g.add(m); return m; };
const VX={
  super(g,s,body,b,color,gg){ const dk=lam('#18191c'), top=CLR+s.bh, hb=s.bh/2;
    b.geometry=gg.wedge||(gg.wedge=sideGeo([[-s.L/2,-hb],[s.L/2-.15,-hb],[s.L/2,.06-hb],[s.L/2,.15-hb],[s.cz+s.cl/2,hb],[-s.L/2+.35,hb],[-s.L/2,hb+.06]],s.w)); // wedge nose, low tail
    vxBox(g,s.w*.86,.05,.34,body,0,top+.3,-s.L/2+.28); // rear spoiler: the wing...
    for(const sx of [-1,1]){ vxBox(g,.07,.3,.14,dk,sx*s.w*.3,top+.14,-s.L/2+.3); vxBox(g,.04,.17,.38,dk,sx*s.w*.43,top+.3,-s.L/2+.28); // ...on two struts, with end plates
      vxBox(g,.04,.18,.7,dk,sx*(s.w/2+.005),CLR+.26,-.95); } // side intakes behind the doors
    vxBox(g,s.w*.9,.04,.3,dk,0,CLR+.02,s.L/2-.1); vxBox(g,s.w*.8,.12,.1,dk,0,CLR+.08,-s.L/2-.03); }, // front splitter, rear diffuser
  muscle(g,s,body,b,color){ const dk=lam('#18191c'), chrome=lam('#c9ccd1'), top=CLR+s.bh, hz0=s.cz+s.cl/2, hl=s.L/2-hz0, tz1=s.cz-s.cl/2, tl=tz1+s.L/2;
    const c=new THREE.Color(color), st=lam(c.r*.3+c.g*.59+c.b*.11>.55?'#16171a':'#f2f2f2'); // racing stripes that show up on any paint
    vxBox(g,.62,.13,.9,body,0,top+.065,hz0+hl*.5); vxBox(g,.5,.08,.03,dk,0,top+.07,hz0+hl*.5+.46); // the hood scoop and its mouth
    for(const sx of [-.42,.42]){ vxBox(g,.16,.012,hl,st,sx,top+.006,hz0+hl/2); vxBox(g,.16,.012,s.cl*.92,st,sx,top+s.ch+.056,s.cz); vxBox(g,.16,.012,tl,st,sx,top+.006,-s.L/2+tl/2); }
    for(const sz of [-1,1]) vxBox(g,s.w+.04,.12,.1,chrome,0,CLR+.12,sz*(s.L/2+.03)); }, // chrome bumpers
  pickup(g,s,body,b,color){ const dk=lam('#1d1e21'), chrome=lam('#c9ccd1'), top=CLR+s.bh, z1=s.cz-s.cl/2, bl=z1+s.L/2, bz=-s.L/2+bl/2;
    for(const sx of [-1,1]) vxBox(g,.08,s.bed,bl,body,sx*(s.w/2-.04),top+s.bed/2,bz); // the open bed: side walls...
    vxBox(g,s.w,s.bed,.08,body,0,top+s.bed/2,-s.L/2+.04); vxBox(g,s.w-.16,.02,bl-.1,dk,0,top+.011,bz+.02); // ...the tailgate, and a bed liner
    vxBox(g,s.w*.42,s.bh*.4,.03,dk,0,CLR+s.bh*.6,s.L/2+.015); // grille
    for(const sz of [-1,1]) vxBox(g,s.w+.04,.14,.12,chrome,0,CLR+.1,sz*(s.L/2+.04)); },
  offroad(g,s,body,b,color){ const dk=lam('#1d1e21'), top=CLR+s.bh, rt=top+s.ch+.05, wz=s.L*.32, wr=.4*(s.ws||1);
    b.scale.y=(s.bh-s.lift)/s.bh; b.position.y=CLR+s.lift+(s.bh-s.lift)/2; // lifted: the body rides high, the frame shows underneath
    vxBox(g,s.w*.62,s.lift+.06,s.L*.8,dk,0,CLR+s.lift/2,0);
    for(const sx of [-1,1]) for(const sz of [-1,1]) vxBox(g,.22,.08,1.25,dk,sx*(s.w/2+.08),2*wr+.04,sz*wz); // fender flares over the big tires
    for(const sx of [-1,1]){ vxBox(g,.05,.05,s.cl*.85,dk,sx*s.w*.36,rt+.1,s.cz); vxBox(g,.07,.5,.07,dk,sx*s.w*.25,CLR+s.lift+.15,s.L/2+.16); } // roof rails, bull bar posts
    for(const k of [-.35,0,.35]) vxBox(g,s.w*.74,.04,.05,dk,0,rt+.1,s.cz+k*s.cl); // roof rack bars
    vxBox(g,s.w*.6,.1,.12,dk,0,rt+.2,s.cz+s.cl*.42); for(const k of [-1.5,-.5,.5,1.5]) vxBox(g,.16,.07,.02,HEAD,k*s.w*.13,rt+.2,s.cz+s.cl*.42+.07); // light bar
    vxBox(g,s.w*.7,.08,.08,dk,0,CLR+s.lift+.25,s.L/2+.18); // bull bar
    const sp=new THREE.Mesh(WHEEL,TIRE); sp.rotation.y=Math.PI/2; sp.scale.setScalar(1.1); sp.position.set(0,CLR+s.bh*.62,-s.L/2-.18); g.add(sp); }, // spare on the back
  armored(g,s,body,b,color){ const dk=lam('#1d1e21'), gold=lam('#c9a227'), top=CLR+s.bh, z1=s.cz-s.cl/2, cl=z1+s.L/2, cz=-s.L/2+cl/2;
    vxBox(g,s.w+.03,.22,cl,gold,0,top+s.ch*.72,cz); // a band round the cargo box
    for(const sx of [-1,1]) for(const k of [-.25,.25]) vxBox(g,.03,.12,.12,dk,sx*(s.w/2+.01),top+s.ch*.42,cz+k*cl); // gun ports
    vxBox(g,.04,s.bh+s.ch-.25,.02,dk,0,CLR+(s.bh+s.ch)/2,-s.L/2-.011); vxBox(g,s.w*.86,.04,.02,dk,0,CLR+s.bh+.05,-s.L/2-.011); // rear doors
    vxBox(g,s.w*.5,s.bh*.45,.03,dk,0,CLR+s.bh*.55,s.L/2+.015); // grille
    for(const sz of [-1,1]) vxBox(g,s.w+.06,.22,.18,dk,0,CLR+.15,sz*(s.L/2+.08)); // heavy bumpers
    vxBox(g,.3,.1,.22,VXM.beacon,0,top+s.ch+.14,s.cz); } // amber beacon
}, VXM={beacon:new THREE.MeshBasicMaterial({color:'#ffae2b'})};
function carMesh(type,color,role){
  const s=SPEC[type], gg=VG[type], g=new THREE.Group(), body=new THREE.MeshLambertMaterial({color});
  const b=new THREE.Mesh(gg.body,body); b.position.y=CLR+s.bh/2; b.castShadow=true; g.add(b);
  const cabM=[GLASSW,GLASSW,NOMAT,NOMAT,GLASSW,s.cargo?NOMAT:GLASSW]; // one material per box face, so each window can break on its own
  const cab=new THREE.Mesh(gg.cab,cabM); cab.position.set(0,CLR+s.bh+s.ch/2,s.cz); g.add(cab);
  const r=new THREE.Mesh(gg.roof,body); r.position.set(0,CLR+s.bh+s.ch,s.cz); g.add(r); let cargo=null;
  if(gg.cargo){ const cg=cargo=new THREE.Mesh(gg.cargo,body); cg.position.set(0,CLR+s.bh+s.ch/2,(s.cz-s.cl/2-s.L/2)/2); cg.castShadow=true; g.add(cg); }
  // the driver, visible through the glass
  const d=s.drv, dg=new THREE.Group(), up=new THREE.Group(); dg.position.set(d.x,d.hips,d.z); dg.scale.setScalar(d.k); dg.visible=false; dg.add(up); g.add(dg);
  const T=new THREE.Mesh(DG.torso,lam('#888888')), A=new THREE.Mesh(DG.arms,lam('#888888')), H=new THREE.Mesh(DG.head,lam('#c68642')), C=new THREE.Mesh(DG.cap,lam('#16213b'));
  H.position.y=.79; C.position.y=.95; C.visible=false; up.add(T,A,H,C);
  const wheels=[];
  for(const sx of [-1,1]) for(const sz of [-1,1]){ const w=new THREE.Mesh(WHEEL,TIRE); w.position.set(sx*(s.w/2-.06),.4*(s.ws||1),sz*s.L*.32); if(s.ws) w.scale.setScalar(s.ws); g.add(w); wheels.push(w); }
  for(const sx of [-1,1]){ const h=new THREE.Mesh(LAMP,HEAD); h.position.set(sx*s.w*.32,CLR+(s.lampY!=null?s.lampY:s.bh*.62),s.L/2+.02); g.add(h); const t=new THREE.Mesh(LAMP,TAIL); t.position.set(sx*s.w*.32,CLR+s.bh*.62,-s.L/2-.02); g.add(t); }
  const n0=g.children.length; if(VX[type]) VX[type](g,s,body,b,color,gg); // the newer rides' own shapes and details
  const vx=g.children.slice(n0), lamps=g.children.filter(m=>m.geometry===LAMP);
  let bar=null;
  if(role==='cop'||role==='ems'||role==='fire'){ // stripe and light bar (cops: red/blue · paramedics: red/white · fire: red/white)
    const st=new THREE.Mesh(new THREE.BoxGeometry(s.w+.04,.22,s.L*.8),lam(role==='cop'?'#1f3f8f':role==='ems'?'#c8102e':'#f2f2f2')); st.position.y=CLR+s.bh*.5; g.add(st);
    const on=role==='cop'?['#ff3030','#3a6bff']:['#ff3030','#ffffff'], off=role==='cop'?['#661111','#112266']:['#661111','#666666'];
    const rm=new THREE.MeshBasicMaterial({color:off[0]}), bm=new THREE.MeshBasicMaterial({color:off[1]});
    const top=CLR+s.bh+s.ch+.16, LB=new THREE.BoxGeometry(.6,.2,.35);
    const l=new THREE.Mesh(LB,rm); l.position.set(-.34,top,s.cz); const r=new THREE.Mesh(LB,bm); r.position.set(.34,top,s.cz); g.add(l,r);
    if(role==='ems'){ const l2=new THREE.Mesh(LB,bm); l2.position.set(-.7,top,-s.L/2+.4); const r2=new THREE.Mesh(LB,rm); r2.position.set(.7,top,-s.L/2+.4); g.add(l2,r2);
      const cr=new THREE.Mesh(new THREE.BoxGeometry(.04,.7,.7),lam('#c8102e')); for(const sx of [-1,1]){ const c=cr.clone(); c.position.set(sx*(s.w/2+.01),CLR+s.bh+s.ch*.55,-.9); g.add(c); } }
    if(role==='fire'){ const cl=(s.cz-s.cl/2+s.L/2), ld=new THREE.Mesh(new THREE.BoxGeometry(.55,.22,cl*.95),lam('#c9ccd1')); ld.position.set(0,CLR+s.bh+s.ch+.18,(s.cz-s.cl/2-s.L/2)/2); g.add(ld);
      for(const sx of [-1,1]){ const rl=new THREE.Mesh(new THREE.BoxGeometry(.06,.5,cl*.9),lam('#d8d8d8')); rl.position.set(sx*(s.w/2-.05),CLR+s.bh+s.ch+.05,(s.cz-s.cl/2-s.L/2)/2); g.add(rl); } }
    bar={rm,bm,on,off,st};
  }
  const hl=addHeadlights(g,s.L,s.w);
  return {g,body,bar,color,cabM,wheels,hl,drv:{g:dg,up,T,A,H,C},type,role,hd:{b,cab,r,cargo,vx,lamps}};
}
// ---- motorcycles ----
const BKG={wheel:new THREE.CylinderGeometry(.33,.33,.13,14).rotateZ(Math.PI/2), frame:new THREE.BoxGeometry(.24,.3,1.2), eng:new THREE.BoxGeometry(.34,.32,.46),
  tank:new THREE.BoxGeometry(.38,.24,.52), seat:new THREE.BoxGeometry(.32,.1,.64), fend:new THREE.BoxGeometry(.2,.06,.55), fork:new THREE.BoxGeometry(.07,.8,.07),
  bar:new THREE.BoxGeometry(.7,.05,.05), lamp:new THREE.BoxGeometry(.18,.13,.05), thigh:new THREE.BoxGeometry(.16,.16,.56).translate(0,0,.28),
  shin:new THREE.BoxGeometry(.14,.5,.14).translate(0,-.25,0), helmet:new THREE.SphereGeometry(.26,12,9),
  fair:new THREE.BoxGeometry(.46,.46,.5), screen:new THREE.BoxGeometry(.32,.2,.03), belly:new THREE.BoxGeometry(.36,.24,.9), tail:new THREE.BoxGeometry(.28,.16,.55), clip:new THREE.BoxGeometry(.52,.05,.05), pipe:new THREE.BoxGeometry(.1,.1,.42)};
function bikeMesh(color,type){
  const s=SPEC[type]||SPEC.bike, sp=!!s.sport, g=new THREE.Group(), inner=new THREE.Group(), body=new THREE.MeshLambertMaterial({color}), dark=lam('#1b1c1f'), metal=lam('#9aa0a6');
  g.add(inner); // the lean (and lying on its side after a crash) is on this inner group
  const add=(geo,mat,x,y,z,rx,par)=>{ const m=new THREE.Mesh(geo,mat); m.position.set(x,y,z); if(rx) m.rotation.x=rx; m.castShadow=true; (par||inner).add(m); return m; };
  add(BKG.frame,dark,0,.62,0); add(BKG.eng,metal,0,.5,.05); add(BKG.tank,body,0,.92,.3); add(BKG.seat,dark,0,.9,-.32);
  if(sp){ // sport bike: full fairing and a little screen, belly pan, a high tail, low clip-on bars
    add(BKG.fair,body,0,.9,.78,-.35); const ws=add(BKG.screen,GLASSW,0,1.2,.86,-.75); ws.castShadow=false; add(BKG.belly,body,0,.42,.12); add(BKG.tail,body,0,1.0,-.68,.15);
    add(BKG.fend,body,0,.74,.76); add(BKG.fork,metal,0,.66,.8,-.35); add(BKG.clip,dark,0,.98,.6); add(BKG.pipe,metal,.18,.66,-.84,-.3);
    add(BKG.lamp,HEAD,0,.9,1.06); add(BKG.lamp,TAIL,0,1.0,-.97); }
  else { add(BKG.fend,body,0,.74,-.74); add(BKG.fend,body,0,.74,.76); add(BKG.fork,metal,0,.66,.8,-.35); add(BKG.bar,dark,0,1.08,.62);
  add(BKG.lamp,HEAD,0,.92,1.02); add(BKG.lamp,TAIL,0,.8,-1.02); }
  const wheels=[]; for(const sz of [-1,1]){ const w=new THREE.Mesh(BKG.wheel,TIRE); w.position.set(0,.33,sz*.72); inner.add(w); wheels.push(w); } // [0] rear, [1] front
  // the rider: leans over the tank, feet on the pegs, helmet on
  const d=s.drv, dg=new THREE.Group(), up=new THREE.Group(); dg.position.set(d.x,d.hips,d.z); dg.visible=false; dg.add(up); inner.add(dg);
  const T=new THREE.Mesh(DG.torso,lam('#888888')), A=new THREE.Mesh(DG.arms,lam('#888888')), H=new THREE.Mesh(DG.head,lam('#c68642')), C=new THREE.Mesh(BKG.helmet,lam('#16213b'));
  H.position.y=.79; C.position.y=.82; up.rotation.x=s.tuck||.35; up.add(T,A,H,C);
  const pm=lam('#2b3440'); for(const sx of [-1,1]){ add(BKG.thigh,pm,sx*.14,.04,0,.25,dg); add(BKG.shin,pm,sx*.16,-.08,.5,.25,dg); }
  const hl=addHeadlights(g,s.L,s.w,true);
  return {g,inner,body,bar:null,color,cabM:null,wheels,hl,drv:{g:dg,up,T,A,H,C}};
}
const vehicles=[];
function newVehicle(type,color,role,x,z,h){
  const s=SPEC[type], m=s.bike?bikeMesh(color,type):carMesh(type,color,role); scene.add(m.g);
  const v={type,s,m,mesh:m.g,pos:m.g.position,h:h||0,vx:0,vz:0,hp:s.hp,wrecked:false,role,ai:'none',driver:false,isPlayer:false,
    r:s.L*.42,mass:s.mass,ti:0,tj:0,dx:1,dz:0,wait:0,ignore:0,stuck:0,rev:0,wp:null,smokeT:0,hitCD:0,cruise:rnd(10,14),removed:false,
    win:s.bike?[0,0,0,0,0,0]:[1,1,0,0,1,s.cargo?0:1],tire:Array(4).fill(s.tireHP||2),flats:0,pull:0,deadDriver:false,slump:0,crew:[],deployed:false,deployCD:0,seed:Math.random()*9,
    vy:0,air:false,airT:0,air0:null,pitch:0,yawRate:0,lean:s.bike?-.16:0,fallen:false};
  m.g.rotation.order='YXZ'; // heading first, then nose up/down, then lean
  v.pos.set(x||0,0,z||0); v.mesh.rotation.y=v.h; if(m.inner) m.inner.rotation.z=v.lean; vehicles.push(v); return v;
}
function removeVehicle(v){ scene.remove(v.mesh); v.m.body.dispose(); const i=vehicles.indexOf(v); if(i>=0)vehicles.splice(i,1); v.removed=true; }
function dressDriver(v,shirt,skin,cap){ const d=v.m.drv; d.T.material=d.A.material=lam(shirt); d.H.material=lam(skin);
  if(v.s.bike){ d.C.visible=true; d.C.material=lam(cap||pick(['#c01818','#1f4e8c','#f2f2f2','#141414','#e3b23c'])); } // riders always wear a helmet
  else { d.C.visible=!!cap; if(cap) d.C.material=lam(cap); } }
function dressFor(v){ if(v.role==='cop') dressDriver(v,'#1d2c4f',pick(SKINS),'#16213b'); else if(v.role==='crew') dressDriver(v,'#151515',pick(SKINS),null); else dressDriver(v,pick(SHIRTS),pick(SKINS),null); poseDriver(v,false); }
function poseDriver(v,dead){ const d=v.m.drv, b=v.s.bike?(v.s.tuck||.35):0; if(dead) d.up.rotation.set(.85+b,0,rnd(-.3,.3)); else d.up.rotation.set(b,0,0); }
function repair(v){ v.hp=v.s.hp; v.wrecked=false; v.exploded=false; v.m.body.color.set(v.m.color);
  if(v.m.cabM) for(const f of WINF){ const has=!(f===5&&v.s.cargo); v.win[f]=has?1:0; v.m.cabM[f]=has?(v.tint?GLASST:GLASSW):NOMAT; }
  const wk=v.s.ws||1; v.tire=Array(4).fill(v.s.tireHP||2); v.flats=0; v.pull=0; for(const w of v.m.wheels){ w.scale.set(wk,wk,wk); w.position.y=v.s.bike?.33:.4*wk; }
  v.deadDriver=false; poseDriver(v,false); v.deployed=false; v.crew=[]; v.fallen=false; v.air=false; v.vy=0; v.pitch=0; v.pos.y=0; }
// sure: if 50 random picks all miss, go through every block in range (in random order) instead of giving up
function placeOnRoad(v,cx,cz,minD,maxD,sure){
  const at=(i,j,d,off)=>{
    if(!validNode(i+d[0],j+d[1])||!legalDir(i,j,d)) return false;
    const x=i*CELL+d[0]*off-d[1]*4, z=j*CELL+d[1]*off+d[0]*4, dist=hyp(x-cx,z-cz);
    if(dist<minD||dist>maxD) return false;
    if(trams.some(t=>x>t.box.minx-5&&x<t.box.maxx+5&&z>t.box.minz-5&&z<t.box.maxz+5)) return false;
    if(vehicles.some(o=>o!==v&&Math.abs(o.pos.x-x)<7&&Math.abs(o.pos.z-z)<7)) return false;
    v.pos.set(x,0,z); v.air=false; v.vy=0; v.pitch=0; v.fallen=false; v.h=Math.atan2(d[0],d[1]); v.vx=d[0]*8; v.vz=d[1]*8; v.ti=i+d[0]; v.tj=j+d[1]; v.dx=d[0]; v.dz=d[1];
    v.ai='road'; v.driver=true; v.wp=null; v.mesh.rotation.set(0,v.h,0); dressFor(v); return true;
  };
  for(let tries=0;tries<50;tries++) if(at(IMIN+(Math.random()*(IMAX-IMIN+1)|0),JMIN+(Math.random()*(JMAX-JMIN+1)|0),pick(DIRS),rnd(12,68))) return true;
  if(!sure) return false;
  const all=[]; for(let i=IMIN;i<=IMAX;i++) for(let j=JMIN;j<=JMAX;j++) for(const d of DIRS) for(let off=12;off<=68;off+=7) all.push([i,j,d,off]);
  for(let k=all.length-1;k>0;k--){ const q=Math.random()*(k+1)|0, t=all[k]; all[k]=all[q]; all[q]=t; }
  return all.some(a=>at(...a));
}
function snapRoad(v){
  const fx=Math.sin(v.h), fz=Math.cos(v.h), d=Math.abs(fx)>Math.abs(fz)?[Math.sign(fx),0]:[0,Math.sign(fz)];
  let ti=clamp(Math.round(v.pos.x/CELL),IMIN,IMAX), tj=clamp(Math.round(v.pos.z/CELL),JMIN,JMAX);
  if((ti*CELL-v.pos.x)*d[0]+(tj*CELL-v.pos.z)*d[1]<0 && validNode(ti+d[0],tj+d[1])){ti+=d[0];tj+=d[1];}
  v.dx=d[0]; v.dz=d[1]; v.ti=ti; v.tj=tj; v.ai='road'; v.wp=null;
}

// ================= streetcars =================
// (the old shuttle streetcars are gone: the TTC module owns trams[] and defines updateTrams())

// ================= player =================
const START={x:276,z:148.6,h:Math.PI/2}, CAR0={x:284,z:150.5};
const POLICE={x:-40,z:-90,h:Math.PI}, HOSP={x:-90,z:-120,h:Math.PI/2};
const KENS={x:-240,z:-120};
const dev=makePerson('#d9a227','#2b3440','#6b4423',{dev:true,male:true,wear:'hoodie',hair:['#17110e','short'],cap:'#1e1e1e',shoes:'#f1efe9',beard:'#1b130f',stubble:true}); scene.add(dev.g); dev.g.rotation.order='YXZ';
{ const fm=new THREE.MeshBasicMaterial({color:'#15110e'}), eg=new THREE.BoxGeometry(.055,.05,.04); for(const sx of [-.075,.075]){ const e=new THREE.Mesh(eg,fm); e.position.set(sx,1.87,.195); dev.g.add(e); } const mo=new THREE.Mesh(new THREE.BoxGeometry(.1,.022,.04),fm); mo.position.set(0,1.755,.2); dev.g.add(mo); } // a face, so selfies know which way is front
{ const cap=new THREE.Mesh(new THREE.BoxGeometry(.48,.14,.5),lam('#1e1e1e')); cap.position.set(0,2.0,.06); dev.g.add(cap); const brim=new THREE.Mesh(new THREE.BoxGeometry(.46,.05,.25),lam('#1e1e1e')); brim.position.set(0,1.95,.36); dev.g.add(brim); }
const P={x:START.x,z:START.z,h:START.h,mode:'foot',car:null,hp:100,cash:500,lock:0,koKind:'',respawned:true,punchT:0,hurtT:9,hurtCD:0,ph:0,in:{thr:0,st:0,hb:false}};
Object.assign(P,{st:100,tired:false,stT:9,armor:0,zone:null,yo:null,wet:false,buffs:{},scoped:false,zoom:16});
const pY=()=>P.yo!=null?P.yo:rampH(P.x,P.z); // the floor under Dev's feet (a module can lift him: the tower deck, the water, the subway)
const devCar=newVehicle('sedan','#8f969e','parked',CAR0.x,CAR0.z,-Math.PI/2); devCar.dev=true;
for(const [x,c] of [[266,'#d7262e'],[262.5,'#141414']]) newVehicle('bike',c,'parked',x,150.9,-Math.PI/2); // two bikes by the curb, just down from your car
function playerPos(){ if(P.car) return {x:P.car.pos.x,z:P.car.pos.z,vx:P.car.vx,vz:P.car.vz}; return {x:P.x,z:P.z,vx:0,vz:0}; }

// ---- the duffel: in your back seat, then on your back (strap across the chest) or in whatever you're driving ----
// where: 'car' (still in your car, not picked up), 'held' (you have it), 'anim' (going into the locker), 'locker'
const BAG={where:'car',m:new THREE.Group()};
{ const olive=lam('#4a5a3a'), tan=lam('#c9b27a');
  const body=new THREE.Mesh(new THREE.CylinderGeometry(.21,.21,.74,12).rotateZ(Math.PI/2),olive); body.castShadow=true;
  const endG=new THREE.CylinderGeometry(.215,.215,.05,12).rotateZ(Math.PI/2), e1=new THREE.Mesh(endG,tan), e2=new THREE.Mesh(endG,tan); e1.position.x=-.25; e2.position.x=.25;
  const handle=new THREE.Mesh(new THREE.TorusGeometry(.12,.025,6,14,Math.PI),tan); handle.position.y=.19;
  BAG.m.add(body,e1,e2,handle); }
const strap=new THREE.Mesh(new THREE.BoxGeometry(.07,.95,.03),lam('#c9b27a')); strap.position.set(0,1.27,.195); strap.rotation.z=.78; strap.visible=false; dev.g.add(strap);
function bagSync(){
  const m=BAG.m, w=BAG.where; if(w==='anim') return;
  const car=w==='car'?devCar:(w==='held'&&P.car)?P.car:null, par=w==='locker'?scene:car?car.mesh:dev.B.U;
  if(m.parent!==par){ par.add(m);
    if(!car){ m.position.set(0,1.32,-.37); m.rotation.set(0,0,.12); }        // on Dev's back
    else if(car.s.bike){ m.position.set(0,1.08,-.72); m.rotation.set(0,0,0); } // strapped behind the seat
    else { const s=car.s; m.position.set(-s.w*.2,CLR+s.bh+.2,s.cargo?s.cz-s.cl/2-1:s.cz-s.cl*.28); m.rotation.set(0,.3,0); } } // back seat
  m.visible=w!=='locker'; strap.visible=w==='held'&&!P.car;
}

// spawn traffic, cops, parked cars
// the traffic mix, in percent: mostly everyday cars, a few rare fast ones; about 3 motorcycles in 10 are sport bikes. Never the armoured truck.
const TT=[['sedan',24],['hatch',16],['suv',16],['sports',8],['van',8],['bike',9],['super',2],['muscle',5],['pickup',7],['offroad',5]];
function trafficType(){ let r=Math.random()*100; for(const [t,w] of TT){ r-=w; if(r<0) return t==='bike'&&Math.random()<.3?'sportbike':t; } return 'sedan'; }
for(let k=0;k<26;k++){ const v=newVehicle(trafficType(),pick(CARC),'traffic'); placeOnRoad(v,START.x,START.z,25,330) || placeOnRoad(v,0,0,0,9999); }
for(let k=0;k<2;k++){ const v=newVehicle('sedan','#f4f4f4','cop'); placeOnRoad(v,0,0,60,330); } // two patrols around you
for(const s of parking.sort(()=>Math.random()-.5).slice(0,12)){ newVehicle(trafficType(),pick(CARC),'parked',s.x+rnd(-5,5),s.z+rnd(-3,3),Math.random()<.5?0:Math.PI); }

// ================= vehicle AI & physics =================
function blocked(v,fx,fz){
  for(const o of vehicles){ if(o===v)continue; const rx=o.pos.x-v.pos.x, rz=o.pos.z-v.pos.z; if(Math.abs(rx)>13||Math.abs(rz)>13)continue;
    const f=rx*fx+rz*fz; if(f<=0||f>10)continue; if(Math.abs(rx*fz-rz*fx)<2.6) return true; }
  if(P.mode==='foot'){ const rx=P.x-v.pos.x, rz=P.z-v.pos.z, f=rx*fx+rz*fz; if(f>0&&f<8&&Math.abs(rx*fz-rz*fx)<2) return true; }
  for(const t of trams) for(const k of [4,8]){ const px=v.pos.x+fx*k, pz=v.pos.z+fz*k; if(px>t.box.minx-1&&px<t.box.maxx+1&&pz>t.box.minz-1&&pz<t.box.maxz+1) return true; }
  return false;
}
// you on foot in a car's lane, a few metres past its bumper (further the faster it's going): it stops and waits for you
function footAhead(v,fx,fz,vf){ if(P.mode!=='foot'||P.zone||P.wet||Math.abs(pY()-(v.pos.y||0))>=3) return false;
  const rx=P.x-v.pos.x, rz=P.z-v.pos.z, f=rx*fx+rz*fz; return f>0&&f<v.s.L/2+6+Math.abs(vf)*.4&&Math.abs(rx*fz-rz*fx)<v.s.w/2+1.1; }
function aiRoad(v,dt){
  const p=v.pos; let tx=v.ti*CELL-v.dz*4, tz=v.tj*CELL+v.dx*4;
  if(hyp(tx-p.x,tz-p.z)<7){
    const opts=DIRS.filter(d=>!(d[0]===-v.dx&&d[1]===-v.dz)&&validNode(v.ti+d[0],v.tj+d[1])&&legalDir(v.ti,v.tj,d));
    let d; if(!opts.length) d=[-v.dx,-v.dz]; else { const st=opts.find(o=>o[0]===v.dx&&o[1]===v.dz); d=(st&&Math.random()<.55)?st:pick(opts); }
    v.dx=d[0]; v.dz=d[1]; v.ti+=d[0]; v.tj+=d[1]; tx=v.ti*CELL-v.dz*4; tz=v.tj*CELL+v.dx*4;
  }
  const diff=angDiff(v.h,Math.atan2(tx-p.x,tz-p.z)), fx=Math.sin(v.h), fz=Math.cos(v.h), vf=v.vx*fx+v.vz*fz;
  let target=(v.role==='cop'?13:v.cruise)*(Math.abs(diff)>.3?.5:1);
  if(footAhead(v,fx,fz,vf)){ target=0; v.honk=(v.honk||0)+dt; if(v.honk>3){ v.honk=-rnd(1,4); if(HSA()) try{ HSAudio.horn(v.s.bike?'bike':'car',{x:v.pos.x,z:v.pos.z}); }catch(e){} } } // it never gives up and pushes through you, even while it's ignoring a jam; it honks if you stay put
  else if(v.ignore>0) v.ignore-=dt;
  else if(blocked(v,fx,fz)){ target=0; v.wait+=dt; if(v.wait>4.5){v.ignore=1.6;v.wait=0;} }
  else v.wait=Math.max(0,v.wait-dt);
  const thr = target===0 ? (vf>.3?-1:0) : vf<target-.5 ? .7 : vf>target+1.5 ? -.5 : 0;
  return [thr, clamp(diff*2.5,-1,1)];
}
function nextWp(x,z,tp){
  const ni=Math.round(x/CELL), nj=Math.round(z/CELL), onH=Math.abs(z-nj*CELL)<9, onV=Math.abs(x-ni*CELL)<9, cand=[];
  if(onH&&onV){ for(const d of DIRS) cand.push([ni+d[0],nj+d[1]]); }
  else if(onH){ const i0=Math.floor(x/CELL); cand.push([i0,nj],[i0+1,nj]); }
  else if(onV){ const j0=Math.floor(z/CELL); cand.push([ni,j0],[ni,j0+1]); }
  else cand.push([clamp(ni,IMIN,IMAX),clamp(nj,JMIN,JMAX)]);
  let best=null,bd=1e9; for(const c of cand){ if(!validNode(c[0],c[1]))continue; const d=Math.abs(c[0]*CELL-tp.x)+Math.abs(c[1]*CELL-tp.z); if(d<bd){bd=d;best=c;} }
  if(!best) best=[clamp(ni,IMIN,IMAX),clamp(nj,JMIN,JMAX)];
  return {x:best[0]*CELL,z:best[1]*CELL};
}
function aiChase(v,dt){
  const p=v.pos; let tp=playerPos();
  if(v.role==='cop'&&!v.sees&&WA.alert<=0){ // lost sight: go check where you were last seen, then give up and patrol
    const ls=WA.lastSeen; if(!ls||hyp(ls.x-p.x,ls.z-p.z)<14){ snapRoad(v); return [0,0]; }
    tp={x:ls.x,z:ls.z,vx:0,vz:0};
  }
  const d=hyp(tp.x-p.x,tp.z-p.z), ps=hyp(tp.vx,tp.vz); let tx,tz;
  // 1-2 stars: cops tail you and box you in when you stop. Only at 3+ stars do they ram.
  const gentle=v.role==='cop'&&WA.stars<3&&P.mode==='car';
  const boxIn=v.role==='cop'&&P.mode==='car'&&P.car&&!P.car.s.custom&&ps<2.5&&d<40&&(v.sees||WA.alert>0);
  if(boxIn){ const c=P.car, cf=Math.sin(c.h), cz=Math.cos(c.h), gap=c.s.L/2+v.s.L/2+.9, wg=c.s.w/2+v.s.w/2+1;
    const cfw=(p.x-tp.x)*cf+(p.z-tp.z)*cz, lat=(p.x-tp.x)*cz-(p.z-tp.z)*cf, sgn=lat<0?-1:1;
    const taken=(f,l)=>{ const qx=tp.x+cf*f*gap+cz*l, qz=tp.z+cz*f*gap-cf*l; // a cruiser is there, or a closer one is already heading there
      return vehicles.some(o=>o!==v&&isCop(o)&&(hyp(o.pos.x-qx,o.pos.z-qz)<4.5||(o.boxing>0&&o.slot&&hyp(o.slot.x-qx,o.slot.z-qz)<2&&hyp(o.pos.x-tp.x,o.pos.z-tp.z)<d))); };
    let front=cfw>0?1:-1, sl=0; // nearest end first; if another cruiser has it, the other end; then alongside
    if(taken(front,0)){ if(!taken(-front,0)) front=-front; else { sl=sgn*wg; front=0; } }
    const sx=tp.x+cf*front*gap+cz*sl, sz=tp.z+cz*front*gap-cf*sl; v.slot=v.slot||{}; v.slot.x=sx; v.slot.z=sz;
    if(front&&cfw*front<gap-1.5){ const ax=cfw*front<-1?0:gap+2; tx=tp.x+cf*front*ax+cz*sgn*3.8; tz=tp.z+cz*front*ax-cf*sgn*3.8; } // wrong end: swing out a lane and pass first
    else { tx=sx; tz=sz; }
    v.wp=null; }
  else if(d<55){
    if(gentle){ tx=tp.x-(ps>2?tp.vx/ps*9:0); tz=tp.z-(ps>2?tp.vz/ps*9:0); }
    else { tx=tp.x+tp.vx*.5; tz=tp.z+tp.vz*.5; }
    v.wp=null;
  }
  else { if(!v.wp||hyp(v.wp.x-p.x,v.wp.z-p.z)<9) v.wp=nextWp(p.x,p.z,tp); tx=v.wp.x; tz=v.wp.z; }
  const fx=Math.sin(v.h), fz=Math.cos(v.h), vf=v.vx*fx+v.vz*fz, diff=angDiff(v.h,Math.atan2(tx-p.x,tz-p.z));
  let want=v.role==='crew'?31:Math.min(39,29+WA.stars*1.6); if(Math.abs(diff)>.7) want*=.45;
  if((v.role==='cop'||v.role==='crew')&&P.mode==='foot'&&d<45) want=Math.min(want,Math.max(0,(d-8)*1.1)); // ease off early so they pull up instead of running you over
  if(gentle&&d<32){
    want=Math.min(want,Math.max(0,ps*1.05+(d-(ps>2?10:6.5))*.9)); // keep a gap; creep up to ~6 m when you stop
    const ax=tp.x-p.x, az=tp.z-p.z, ahead=ax*fx+az*fz, side=Math.abs(ax*fz-az*fx);
    if(ahead>0&&ahead<(ps>2?9:5.8)&&side<3.2&&vf>ps*.9) want=0; // about to bump you: brake (pull right up when you're stopped)
  }
  if(boxIn){ const sd=hyp(v.slot.x-p.x,v.slot.z-p.z); want=Math.min(39,Math.max(0,(sd-1.3)*.9),Math.max(5,(d-2)*.9))*(Math.abs(diff)>.7?.6:1); v.boxing=sd>3?(v.boxing||0)+dt:0; } else v.boxing=0; // pull in and stop on the spot (officers stay in till then)
  const st=clamp(diff*3,-1,1);
  if(v.rev>0){ v.rev-=dt; return [-1,-st]; }
  if(Math.abs(vf)<2&&want>5){ v.stuck+=dt; if(v.stuck>1.3){v.stuck=0;v.rev=1.1;} } else v.stuck=0;
  return [want===0?(vf>.3?-1:0):vf<want?1:vf>want+3?-1:-.3, st];
}
const CARTOUGH=.68; // how much of a hit your own car or boat takes (traffic and targets take all of it)
function damage(v,amt,imp){
  if(v.isPlayer&&imp>0){ shakeAmt=Math.min(1.2,imp/22); if(imp>15&&!v.s.bike) hurt((imp-15)*.8); thud(Math.min(1,imp/30)); rumble(imp/25,.6,180); }
  if(v.s.bike&&(v.isPlayer?imp>9:v.driver&&imp>12)) bikeCrash(v,imp); // a hard hit sends the rider flying
  if(v.isPlayer&&god()) return; // dev god mode: your ride can't be wrecked
  v.hp-=amt*(v.armK||1)*(v.isPlayer&&!v.s.air?CARTOUGH:1);
  if(imp>16&&Math.random()<.45&&!v.s.armored){ const f=pick(WINF); breakWindow(v,f,0,0); } // hard crashes can pop a window (not armoured glass)
  if(v.hp<=0&&!v.wrecked){ v.wrecked=true; v.m.body.color.set('#2a2826');
    if(v.isPlayer) toast(`Engine's dead and it's catching fire. Bail out (${KEYL[inputMode].use})`,'red');
    else if(v.driver){ ejectDriver(v); v.driver=false; } }
  if(v.hp<=-45&&!v.exploded) explode(v);
}
function drive(v,thr,st,hb,dt){
  const s=v.s, ox=v.pos.x, oz=v.pos.z; if(v.wrecked||v.fallen){thr=0;} if(v.fallen){ st=0; hb=true; }
  if(v.air){ // in the air: no grip and no steering until the wheels touch down
    carMove(v,dt); carVertical(v,dt); return; }
  // flat tires: slower, weaker, less grip, and the car pulls toward the flat side
  const fl=v.flats, tu=v.tune||1, mx=s.max*tu*(1-.2*fl), ac=s.acc*tu*(1-.13*fl);
  let fx=Math.sin(v.h), fz=Math.cos(v.h), vf=v.vx*fx+v.vz*fz;
  const sp=Math.abs(vf);
  if(fl&&sp>2) st=clamp(st+v.pull*.12+Math.sin(time*11+v.seed)*.07*fl,-1.2,1.2);
  const turn=st*2.1*Math.min(1,sp/7)*(1-.45*Math.min(1,sp/s.max))*(hb?1.5:1);
  v.yawRate=turn*(vf<0?-1:1); v.h+=v.yawRate*dt;
  fx=Math.sin(v.h); fz=Math.cos(v.h); vf=v.vx*fx+v.vz*fz;
  let lx=v.vx-fx*vf, lz=v.vz-fz*vf;
  if(thr>0) vf+=(vf<0?ac*2.2:ac)*thr*dt;
  else if(thr<0){ if(vf>.5) vf-=28*(-thr)*dt; else vf-=ac*.6*(-thr)*dt; }
  else vf-=vf*Math.min(1,.9*dt);
  if(hb) vf-=vf*Math.min(1,1.4*dt);
  vf=clamp(vf,-12,s.max*tu); if(vf>mx) vf-=(vf-mx)*Math.min(1,2*dt);
  const k=Math.exp(-(hb?1.2:9*(1-.12*fl))*dt); lx*=k; lz*=k;
  if(fl>=2&&sp>9&&Math.random()<dt*12){ const i=v.tire.findIndex(t=>t<=0), w=v.m.wheels[i]; if(w){ w.getWorldPosition(V3); flash(V3.x,.15,V3.z,.14,'#ffb347',.05); } } // rims on asphalt
  v.vx=fx*vf+lx; v.vz=fz*vf+lz;
  carMove(v,dt);
  carVertical(v,dt,ox,oz);
}
function carMove(v,dt){ // move and slide off walls, in steps of half a metre at most
  const ns=Math.min(8,Math.max(1,Math.ceil(hyp(v.vx,v.vz)*dt/.5)));
  for(let k=0;k<ns;k++){ v.pos.x+=v.vx*dt/ns; v.pos.z+=v.vz*dt/ns; const n=resolveCar(v);
    if(n){ const vn=v.vx*n[0]+v.vz*n[1]; if(vn<0){ v.vx-=1.35*vn*n[0]; v.vz-=1.35*vn*n[1]; if(-vn>7) damage(v,(-vn-7)*2.4,-vn); } } } }
// ---- going up: ramps launch you, gravity brings you back, and the landing can hurt ----
const GRAV=18;
function carVertical(v,dt,ox,oz){
  const fx=Math.sin(v.h), fz=Math.cos(v.h), hl=v.s.L*.38, y=v.pos.y;
  let x=v.pos.x, z=v.pos.z, hf=rampH(x+fx*hl,z+fz*hl,y), hr=rampH(x-fx*hl,z-fz*hl,y), gy=(hf+hr)/2;
  if(!v.air&&gy>y+.6&&ox!==undefined){ // drove into the side of a ramp: that's a wall, not a jump
    const sp=hyp(v.vx,v.vz); v.pos.x=x=ox; v.pos.z=z=oz; v.vx*=-.25; v.vz*=-.25; if(sp>7) damage(v,(sp-7)*1.5,sp);
    hf=rampH(x+fx*hl,z+fz*hl,y); hr=rampH(x-fx*hl,z-fz*hl,y); gy=(hf+hr)/2; }
  if(v.air){
    v.airT+=dt; v.vy-=GRAV*dt; const ny=y+v.vy*dt; v.pitch=Math.max(-.45,v.pitch-.3*dt); // the nose slowly drops
    // touch down moving with the road (its slope times your speed): landing with no up-down speed on a downhill left the road again the next frame, so cars hopped all the way down exit ramps
    if(ny<=gy){ const rv=clamp((hf-hr)/(2*hl),-.4,.4)*(v.vx*fx+v.vz*fz), imp=rv-v.vy; v.air=false; v.vy=rv; v.pos.y=gy; landed(v,imp); } else { v.pos.y=ny; if(v.air0&&ny>v.air0.pk) v.air0.pk=ny; }
  } else if(gy>0||y>0){
    const yb=y+v.vy*dt-GRAV*dt*dt/2; // where it would be if nothing held it up
    if(gy>=yb){ v.vy=(gy-y)/dt; v.pos.y=gy; }
    else { v.air=true; v.airT=0; v.air0={x,z,pk:yb}; v.vy-=GRAV*dt; v.pos.y=yb; } // the road fell away faster than gravity: airborne
  } else v.vy=0;
  if(!v.air) v.pitch+=(Math.atan2(hf-hr,2*hl)-v.pitch)*Math.min(1,dt*14);
  v.mesh.rotation.set(-v.pitch,v.h,0);
  if(v.s.bike){ // lean into turns, rest on the kickstand when parked, lie on its side after a crash
    const sp=hyp(v.vx,v.vz), want=v.fallen?1.45:(v.driver||v.isPlayer)?clamp(-Math.atan(sp*v.yawRate/9.8)*.55,-.7,.7):-.16;
    v.lean+=(want-v.lean)*Math.min(1,dt*(v.fallen?5:8)); v.m.inner.rotation.z=v.lean; v.m.inner.position.y=v.fallen?.2*clamp(v.lean/1.45,0,1):0; }
}
function landed(v,imp){
  if(v.isPlayer){ const d=v.air0?hyp(v.pos.x-v.air0.x,v.pos.z-v.air0.z):0;
    if(v.airT>.45&&d>8) stuntJump(d,v.air0?Math.max(0,v.air0.pk):0,v.airT);
    if(imp>3){ shakeAmt=Math.max(shakeAmt,Math.min(1.2,imp/18)); thud(Math.min(1,imp/20)); rumble(Math.min(1,imp/14),.6,150); } }
  if(imp>8.5) damage(v,(imp-8.5)*2.2,0);
  if(v.s.bike&&imp>15&&(v.isPlayer||v.driver)) bikeCrash(v,imp); // only a really bad landing throws you
}
// stunt jumps pay nothing: they're for fun. Distance, height and hang time, with your personal bests kept between visits
const STUNT=(()=>{ try{ return Object.assign({d:0,h:0,t:0},JSON.parse(localStorage.getItem('heatsix-stunts')||'{}')); }catch(e){ return {d:0,h:0,t:0}; } })();
function stuntJump(d,h,t){
  const rec=[]; if(d>STUNT.d+.4){ STUNT.d=d; rec.push('distance'); } if(h>STUNT.h+.1){ STUNT.h=h; rec.push('height'); } if(t>STUNT.t+.05){ STUNT.t=t; rec.push('hang time'); }
  const line=`${Math.round(d)} m long · ${h.toFixed(1)} m high · ${t.toFixed(1)} s in the air`;
  if(rec.length){ try{ localStorage.setItem('heatsix-stunts',JSON.stringify(STUNT)); }catch(e){} chime(); banner('Stunt jump',line+' · new best '+rec.join(' + ')+'!','gold'); }
  else toast(`Stunt jump: ${line} · best ${Math.round(STUNT.d)} m / ${STUNT.h.toFixed(1)} m`,'gold');
}
function farPed(){ let far=peds[0],fd=-1; const pp=playerPos(); for(const p of peds){ const d=hyp(p.x-pp.x,p.z-pp.z); if(d>fd){fd=d;far=p;} } return far; }
function bikeCrash(v,imp){
  if(v.fallen) return; v.fallen=true;
  if(v.isPlayer) throwDev(v,imp);
  else if(v.driver){ v.driver=false; v.ai='none'; const p=farPed(); // the rider goes over the bars
    p.x=v.pos.x; p.z=v.pos.z; p.y=.8; p.state='fly'; p.vx=v.vx*.6; p.vz=v.vz*.6; p.vy=3+Math.min(6,imp*.18); p.g.rotation.set(0,0,0); scare(v.pos.x,v.pos.z,15); }
}
function updateVehicles(dt){
  for(const v of vehicles){
    if(v.hitCD>0) v.hitCD-=dt; if(v.deployCD>0) v.deployCD-=dt;
    const dv=v.driver||v.isPlayer||v.deadDriver; if(v.m.drv.g.visible!==dv) v.m.drv.g.visible=dv;
    const hv=NIGHT>.3&&(v.driver||v.isPlayer)&&!v.wrecked&&!v.fallen; if(v.m.hl&&v.m.hl.visible!==hv) v.m.hl.visible=hv;
    if(v.s.custom||v.sink){ modAny('vehicle',v,dt); continue; } // boats and aircraft fly and float on their own rules
    let thr=0,st=0,hb=false;
    if(v.isPlayer){ thr=P.in.thr; st=P.in.st; hb=P.in.hb; }
    else if(v.driver&&!v.wrecked){ [thr,st]= v.ai==='chase'?aiChase(v,dt):v.ai==='road'?aiRoad(v,dt):v.ai==='hw'&&window.aiHw?aiHw(v,dt):v.ai==='goto'&&v.goal?aiGoto(v,dt):[0,0]; }
    else if(Math.abs(v.vx)+Math.abs(v.vz)<.02&&!v.air&&!(v.s.bike&&Math.abs(v.lean-(v.fallen?1.45:-.16))>.01)) continue;
    else if(v.deadDriver) st=v.slump; // body slumped on the wheel: the car drifts off line
    drive(v,thr,st,hb,dt);
    if(v.m.bar){ const B=v.m.bar, on=((v.driver&&v.ai==='chase')||v.deployed||v.siren)&&!v.wrecked, f=(time*6|0)%2; B.rm.color.set(on&&f?B.on[0]:B.off[0]); B.bm.color.set(on&&!f?B.on[1]:B.off[1]); }
    if(v.wrecked&&!v.out){ v.smokeT-=dt; if(v.smokeT<=0){ v.smokeT=.18; const pp=playerPos(); if(hyp(v.pos.x-pp.x,v.pos.z-pp.z)<120) puff(v.pos.x+Math.sin(v.h)*v.s.L*.35,1.4,v.pos.z+Math.cos(v.h)*v.s.L*.35); } }
  }
}
// ---- hit boxes: a car is a box the size of its body, not a big circle around it ----
// a person (a circle of radius r) against a car's box: push-out direction and depth, or null if they don't touch
function touchCar(v,x,z,r){
  const rx=x-v.pos.x, rz=z-v.pos.z; if(rx>6||rx<-6||rz>6||rz<-6) return null;
  const c=Math.cos(v.h), sn=Math.sin(v.h), lx=rx*c-rz*sn, lz=rx*sn+rz*c, hw=v.fallen?.62:v.s.w/2, hl=v.s.L/2;
  if(Math.abs(lx)>=hw+r||Math.abs(lz)>=hl+r) return null;
  const ex=lx-clamp(lx,-hw,hw), ez=lz-clamp(lz,-hl,hl), d2=ex*ex+ez*ez; let nx,nz,depth;
  if(d2>1e-8){ if(d2>=r*r) return null; const d=Math.sqrt(d2); nx=ex/d; nz=ez/d; depth=r-d; }
  else { const px=hw-Math.abs(lx), pz=hl-Math.abs(lz); if(px<pz){ nx=lx<0?-1:1; nz=0; depth=px+r; } else { nx=0; nz=lz<0?-1:1; depth=pz+r; } }
  return {nx:nx*c+nz*sn, nz:-nx*sn+nz*c, depth};
}
// two cars: separating-axis test on their two boxes; the normal points from A to B
const BHA=new Float64Array(8), BHR={nx:0,nz:0,ov:0}; // boxHit's axes and answer, reused: read the answer straight away
function boxHit(A,B){
  const ca=Math.cos(A.h), sa=Math.sin(A.h), cb=Math.cos(B.h), sb=Math.sin(B.h), dx=B.pos.x-A.pos.x, dz=B.pos.z-A.pos.z;
  const ax=BHA; ax[0]=sa; ax[1]=ca; ax[2]=ca; ax[3]=-sa; ax[4]=sb; ax[5]=cb; ax[6]=cb; ax[7]=-sb; // A forward, A side, B forward, B side
  const aL=A.s.L/2, aW=A.s.w/2, bL=B.s.L/2, bW=B.s.w/2; let best=1e9, nx=0, nz=0;
  for(let k=0;k<8;k+=2){ const ux=ax[k], uz=ax[k+1];
    const ra=aL*Math.abs(sa*ux+ca*uz)+aW*Math.abs(ca*ux-sa*uz), rb=bL*Math.abs(sb*ux+cb*uz)+bW*Math.abs(cb*ux-sb*uz);
    const dd=dx*ux+dz*uz, ov=ra+rb-Math.abs(dd); if(ov<=0) return null;
    if(ov<best){ best=ov; const sg=dd<0?-1:1; nx=ux*sg; nz=uz*sg; } }
  BHR.nx=nx; BHR.nz=nz; BHR.ov=best; return BHR;
}
// walls: three circles down the car's length, so its sides can sit right up against a wall
const CC={x:0,z:0};
function resolveCar(v){
  const fx=Math.sin(v.h), fz=Math.cos(v.h), r=v.s.w/2, off=v.s.L/2-r; let nx=0,nz=0,hit=false; CC.wet=!!(v.isPlayer||v.sink);
  for(let q=0;q<3;q++){ const k=q===0?1:q===1?-1:0; CC.x=v.pos.x+fx*off*k; CC.z=v.pos.z+fz*off*k; const ox=CC.x, oz=CC.z, n=resolve(CC,r,v.pos.y||0);
    if(n){ v.pos.x+=CC.x-ox; v.pos.z+=CC.z-oz; nx+=n[0]; nz+=n[1]; hit=true; } }
  if(!hit) return null; const l=hyp(nx,nz)||1; return [nx/l,nz/l];
}
function collideVehicles(){
  const n=vehicles.length;
  for(let a=0;a<n;a++){ const A=vehicles[a]; for(let b=a+1;b<n;b++){ const B=vehicles[b];
    const dx=B.pos.x-A.pos.x, dz=B.pos.z-A.pos.z, Rr=A.s.br+B.s.br; if(Math.abs(dx)>Rr||Math.abs(dz)>Rr||dx*dx+dz*dz>=Rr*Rr) continue;
    if(Math.abs(A.pos.y-B.pos.y)>1.2) continue; // one is flying over the other
    const hit=boxHit(A,B); if(!hit) continue; // close isn't touching: only real contact counts
    const nx=hit.nx, nz=hit.nz, ov=hit.ov, ma=A.mass, mb=B.mass, ts=ma+mb;
    A.pos.x-=nx*ov*mb/ts; A.pos.z-=nz*ov*mb/ts; B.pos.x+=nx*ov*ma/ts; B.pos.z+=nz*ov*ma/ts;
    const rel=(B.vx-A.vx)*nx+(B.vz-A.vz)*nz;
    if(rel<0){ const j=-1.3*rel/(1/ma+1/mb); A.vx-=nx*j/ma; A.vz-=nz*j/ma; B.vx+=nx*j/mb; B.vz+=nz*j/mb;
      const imp=-rel; if(imp>6){ const dm=(imp-6)*2; damage(A,dm*(A.isPlayer&&B.bullpen?.4:1),imp); damage(B,dm*(B.isPlayer&&A.bullpen?.4:1),imp); } // ramming the Bullpen boat: your hull takes less of it
      const pl=A.isPlayer?A:B.isPlayer?B:null;
      if(pl&&imp>4){ const o=pl===A?B:A, push=pl===A?(A.vx*nx+A.vz*nz):-(B.vx*nx+B.vz*nz);
        if(push>4) o.meT=time; // you did that (see explode: only wrecks you caused are your crime)
        if(netShoved()){} // another player knocked you into it: not your fault
        else if(o.role==='cop'&&o.driver&&push>4&&pl.hitCD<=0){ pl.hitCD=8; addStars(1,'Rammed a cop'); }
        else if(o.driver&&o.role==='traffic'&&imp>12&&push>6&&pl.hitCD<=0){ pl.hitCD=3; crime(1,'Reckless driving',.12,o.pos.x,o.pos.z); } }
    } } }
}

// ================= pedestrians update =================
function updatePeds(dt){
  for(let pi=0;pi<peds.length;pi++){ const p=peds[pi];
    if(p.state==='walk') pedStroll(p,dt);
    else if(p.state==='flee'){ p.x+=p.vx*dt; p.z+=p.vz*dt; resolve(p,.4); p.h=Math.atan2(p.vx,p.vz); p.ph+=dt*14; animLimbs(p,p.ph,.9); p.timer-=dt;
      if(p.timer<=0){ const pp=playerPos(); if(hyp(p.x-pp.x,p.z-pp.z)>45) placePed(p,pp.x,pp.z,70,170); else p.timer=2; } }
    else if(p.state==='fly'){ p.vy-=22*dt; p.x+=p.vx*dt; p.z+=p.vz*dt; p.y+=p.vy*dt; p.g.rotation.x-=dt*7; resolve(p,.4);
      if(p.y<=0){ p.y=.15; p.state='down'; p.timer=9; onPedDown(p); } }
    else if(p.state==='down'){ p.timer-=dt; if(p.timer<=0){ const pp=playerPos(); if(hyp(p.x-pp.x,p.z-pp.z)>40) placePed(p,pp.x,pp.z,70,170); else p.timer=3; } }
    p.g.position.set(p.x,p.y,p.z);
    if(p.state==='walk'||p.state==='flee') p.g.rotation.set(0,p.h,0);
    else if(p.state==='down') p.g.rotation.set(-Math.PI/2,p.h,0);
  }
  for(const v of vehicles){ const sp=hyp(v.vx,v.vz); if(sp<4||v.pos.y>1.4) continue;
    for(const p of peds){ if(p.state==='fly'||p.state==='down') continue; const dx=p.x-v.pos.x, dz=p.z-v.pos.z; if(Math.abs(dx)>4||Math.abs(dz)>4) continue;
      if(touchCar(v,p.x,p.z,.32)){ p.state='fly'; p.vx=v.vx*.7+dx; p.vz=v.vz*.7+dz; p.vy=4+sp*.18; p.y=.1;
        if(v.isPlayer){ if(!netShoved()) crime(1,'Hit & run',.3,p.x,p.z); if(Math.random()<.35) addCash(p.x,p.z,rnd(10,60)|0,false); shakeAmt=.4; thud(.5); } else scare(p.x,p.z,15); } }
    if((v.role==='cop'||v.role==='crew')&&!v.isPlayer) continue; // drivers steer around their own people
    for(const o of officers){ if(!o.active||o.state==='fly'||o.state==='down') continue; const dx=o.x-v.pos.x, dz=o.z-v.pos.z; if(Math.abs(dx)>4||Math.abs(dz)>4) continue;
      if(touchCar(v,o.x,o.z,.32)){ o.hp-=sp*6; o.dead=o.hp<=0; o.state='fly'; o.vx=v.vx*.7+dx; o.vz=v.vz*.7+dz; o.vy=4+sp*.18; o.y=.1;
        if(v.isPlayer){ shakeAmt=.4; thud(.5);
          if(o.thug){ if(o.dead) toast('Crew member down','green'); }
          else if(netShoved()){}
          else if(o.dead) copKilled('Ran down a cop'); else if(P.copShotCD<=0){ P.copShotCD=5; addStars(1,'Hit a cop'); } } } } }
}

// ---- on foot, cars are solid: they push you aside, or hit you ----
function footVsCars(dt){
  if(P.mode!=='foot'||P.lock>0||P.fly||lkHigh()||EXIT.dev) return; if(P.hurtCD>0) P.hurtCD-=dt;
  for(const v of vehicles){ if(v.pos.y>1.6) continue; const h=touchCar(v,P.x,P.z,.4); if(!h) continue;
    const nx=h.nx, nz=h.nz; P.x+=nx*h.depth; P.z+=nz*h.depth;
    const into=v.vx*nx+v.vz*nz; if(hyp(v.vx,v.vz)>6&&into>3&&P.hurtCD<=0){ hurt(into*2.4); P.x+=nx*2; P.z+=nz*2; P.hurtCD=.6; thud(.6); } }
}
