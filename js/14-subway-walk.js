// Heat Six · The subway on foot: stairs, fare gates, platforms.
// ================= the subway on foot: street stairs, Pesto fare gates, platform stairs, and cops who follow you down =================
// From the street kiosk to the platform is one layout in its own coordinates: u (the way down), w (across), y.
// It's built twice: under every entrance kiosk (stairs, a passage and a bend, really under the sidewalk: frame A), and out at
// the station hall (frame B), where it carries on through the concourse and the fare gates and down the stairs to the platform.
// You change frames halfway along the bend, where both copies look exactly alike, so the swap never shows.
const TWK={X0:98.5,Z0:2607.8,Y0:-49.6};
let SUBW=null;                                            // you, below the street: {s, fr: 0 street frame | 1 hall frame, u, w}
const TWS={holes:false,cd:3.3,ht:.5,pull:1,ab:0,pl:null};
const TWF=[{},{},{}];
function twFrame(s,fr,o){ o=o||{}; if(fr){ o.tx=TWK.X0-2.2; o.tz=TWK.Z0; o.rho=Math.PI/2; o.oy=TWK.Y0; } else { o.tx=s.ent.x; o.tz=s.ent.z; o.rho=s.ent.rot; o.oy=0; }
  o.c=Math.cos(o.rho); o.s=Math.sin(o.rho); return o; }
function twW(F,u,w,o){ const zl=2.2-u; o.x=F.tx+w*F.c+zl*F.s; o.z=F.tz-w*F.s+zl*F.c; return o; }        // layout -> world
function twV(F,x,z,o){ const dx=x-F.tx, dz=z-F.tz; o.w=dx*F.c-dz*F.s; o.u=2.2-(dx*F.s+dz*F.c); return o; } // world -> layout
const twS1=u=>clamp(.186-.647*u,-4.4,0), twS2=u=>clamp(-4.7-.48*(u-26.3125),-10.4,-4.4);              // the two flights, as ramps
// where you can stand (your centre): u0,u1,w0,w1, floor kind, region (in order along the way down)
const TWR=[[-.3,7.6,-.52,.52,1,1],[7,10.2,-.9,.9,0,2],[8.4,10.2,-.9,8.7,0,3],[8.4,14.3,6.9,8.7,0,4],[14.3,19.1,3.7,11.9,0,5],
  [20.9,25.7,3.7,11.9,0,7],[25.6,39,6.9,8.7,2,8],[38.7,158.1,1.85,13.75,3,9]];
const TWLANE=[{c:6.3,entry:1,open:0,t:0,fl:0,ok:true},{c:7.8,entry:1,open:0,t:0,fl:0,ok:true},{c:9.3,entry:0,open:0,t:0,fl:0,ok:true}];
const TWE=[[0,0],[7.6,0],[9.3,0],[9.3,7.8],[14.6,7.8],[19,7.8],[21,7.8],[25.8,7.8],[39,7.8]];         // the way on from each region
const twFl=(k,u)=>k===1?twS1(u):k===2?twS2(u):k===3?-10.4:-4.4;
const twIn=(r,u,w)=>u>=r[0]&&u<=r[1]&&w>=r[2]&&w<=r[3];
function twWalk(u,w,cop){ // floor height, or null where you can't stand (cops vault the gates; you need one open)
  for(const r of TWR) if(twIn(r,u,w)) return twFl(r[4],u);
  if(u>=18.9&&u<=21.1){ if(cop) return w>=3.7&&w<=11.9?-4.4:null; for(const L of TWLANE) if(L.open>.85&&Math.abs(w-L.c)<=.2) return -4.4; }
  if(cop&&(u<-.05||(u<4.7&&Math.abs(w)>1.15))) return 0;    // the street around the kiosk
  return null; }
function twRegion(u,w,hi){ let b=-1; const t=r=>{ if(b<0||(hi?r>b:r<b)) b=r; };
  for(const r of TWR) if(twIn(r,u,w)) t(r[5]); if(u>=18.9&&u<=21.1&&w>=3.7&&w<=11.9) t(6); return b<0?0:b; }
// the camera's room to move: u0,u1,w0,w1, kind, frame (-1 both)
const TWA=[[-9,-.05,-4,4,0,0],[-.3,7.6,-.7,.7,1,-1],[7.3,10.38,-1.08,1.08,2,-1],[8.2,10.38,-1.08,8.88,2,-1],[8.2,13.88,6.72,8.88,2,0],[8.2,14.3,6.72,8.88,2,1],
  [14.1,25.9,3.52,12.08,3,1],[25.7,38.8,6.72,8.88,4,1],[38.5,158.3,-8,23.7,5,1]];
function twAirAt(u,w,fr){ for(const r of TWA){ if((r[5]>=0&&r[5]!==fr)||u<r[0]||u>r[1]||w<r[2]||w>r[3]) continue; const k=r[4];
    return k===0?[0,9]:k===1?[twS1(u),u<4.3?2.45:-.15]:k===2?[-4.4,-1.7]:k===3?[-4.4,-1.5]:k===4?[twS2(u),twS2(u)+2.9]:[-10.4,-3.5]; } return null; }

// ---- geometry: boxes in layout coordinates (the kiosk's own frame: x=w, z=2.2-u), faces shaded by direction ----
function twGeo(parts){
  const ps=[],cs=[],c=new THREE.Color();
  for(const [u0,u1,w0,w1,y0,y1,col] of parts){ const g=new THREE.BoxGeometry(w1-w0,y1-y0,u1-u0).translate((w0+w1)/2,(y0+y1)/2,2.2-(u0+u1)/2).toNonIndexed(), p=g.attributes.position.array, n=g.attributes.normal.array; c.set(col);
    for(let k=0;k<p.length;k+=3){ ps.push(p[k],p[k+1],p[k+2]); const sh=n[k+1]>.5?1:n[k+1]<-.5?.62:Math.abs(n[k])>.5?.84:.74; cs.push(c.r*sh,c.g*sh,c.b*sh); } }
  const m=new THREE.BufferGeometry(); m.setAttribute('position',new THREE.Float32BufferAttribute(ps,3)); m.setAttribute('color',new THREE.Float32BufferAttribute(cs,3)); m.computeBoundingSphere(); return m; }
const TWB=new THREE.Group(); TWB.position.set(TWK.X0-2.2,TWK.Y0,TWK.Z0); TWB.rotation.y=Math.PI/2; HALLG.add(TWB);
{ const WALL='#ddd6c8', BAND='#2f6f8c', FLOOR='#8f8a80', FL2='#b3ada0', CEIL='#4a4d52', LIGHT='#fff6dc', NOSE='#d8b23a', DARK='#2f3238';
  const SH=[], CAP=[], CB=[];
  const wall=(A,u0,u1,w0,w1,yb,yt)=>{ A.push([u0,u1,w0,w1,yb,Math.min(yt,yb+1.45),BAND]); if(yt>yb+1.45) A.push([u0,u1,w0,w1,yb+1.45,yt,WALL]); };
  // street stairs: 16 steps under the kiosk, the ceiling where they pass under the sidewalk
  SH.push([.3,4.36,.82,1.02,-4.6,.012,WALL],[4.36,7.3,.82,1.02,-4.6,-.02,WALL],[.3,4.36,-1.02,-.82,-4.6,.012,WALL],[4.36,7.3,-1.02,-.82,-4.6,-.02,WALL],[.25,.5,-.86,.86,-.3,-.002,FLOOR]);
  for(let k=0;k<16;k++){ const a=.5+.425*k, t=-.275*(k+1); SH.push([a,a+.425,-.82,.82,t-.7,t,k%2?'#8f8a80':'#9a958b'],[a,a+.06,-.82,.82,t-.01,t+.004,NOSE]); }
  SH.push([4.3,7.3,-1.02,1.02,-.3,-.02,CEIL],[4.5,7.2,-.15,.15,-.34,-.3,LIGHT],[7.3,7.5,-1.4,1.4,-1.6,-.02,WALL]);
  // the passage, the bend, the cross passage, the way on
  SH.push([6.9,10.7,-1.4,1.4,-4.7,-4.4,FLOOR],[7.3,10.7,-1.4,1.4,-1.6,-1.4,CEIL],[7.6,10.3,-.15,.15,-1.64,-1.6,LIGHT]);
  wall(SH,7.3,10.7,-1.4,-1.2,-4.6,-1.4); wall(SH,7.3,8.1,1.2,1.4,-4.6,-1.4); wall(SH,7.1,7.3,.82,1.4,-4.6,-1.4); wall(SH,7.1,7.3,-1.4,-.82,-4.6,-1.4); wall(SH,10.5,10.7,-1.4,6.6,-4.6,-1.4);
  SH.push([7.9,10.7,1.2,9.2,-4.7,-4.4,FLOOR],[7.9,10.7,1.2,9.2,-1.6,-1.4,CEIL],[9.15,9.45,1.3,8.8,-1.64,-1.6,LIGHT]);
  wall(SH,7.9,8.1,1.2,9.2,-4.6,-1.4); wall(SH,8.1,14.2,9,9.2,-4.6,-1.4);
  SH.push([10.5,14.1,6.4,9.2,-4.7,-4.4,FLOOR],[10.5,14.1,6.4,9.2,-1.6,-1.4,CEIL],[10.6,14,7.65,7.95,-1.64,-1.6,LIGHT]); wall(SH,10.5,14.1,6.4,6.6,-4.6,-1.4);
  wall(CAP,14,14.2,6.4,9.2,-4.6,-1.4);
  // the concourse (hall frame only)
  CB.push([13.9,26.1,3.2,12.4,-4.7,-4.4,FL2],[13.9,26.1,3.2,12.4,-1.4,-1.2,CEIL],[14.5,25.5,5.4,5.7,-1.44,-1.4,LIGHT],[14.5,25.5,9.9,10.2,-1.44,-1.4,LIGHT],[13.8,14,6.6,9,-1.6,-1.2,WALL],
    [18.55,18.85,3.4,12.2,-4.4,-4.395,NOSE]);
  wall(CB,13.8,14,3.2,6.6,-4.6,-1.2); wall(CB,13.8,14,9,12.4,-4.6,-1.2); wall(CB,13.9,26.1,3.2,3.4,-4.6,-1.2); wall(CB,13.9,26.1,12.2,12.4,-4.6,-1.2);
  wall(CB,26,26.2,3.2,6.6,-4.6,-1.2); wall(CB,26,26.2,9,12.4,-4.6,-1.2);
  // the fare line: railings, gate cabinets, a lane each way in and one out
  CB.push([19.45,20.55,3.4,5.4,-4.4,-3.45,'#7d8590'],[19.45,20.55,10.2,12.2,-4.4,-3.45,'#7d8590']);
  for(const [a,b] of [[5.4,5.8],[6.8,7.3],[8.3,8.8],[9.8,10.2]]) CB.push([19.4,20.6,a,b,-4.4,-3.4,DARK],[19.4,20.6,a,b,-3.4,-3.37,'#b9bec4']);
  // the platform stairs: 19 steps down to the hall's east end
  for(let k=0;k<20;k++){ const a=26+.625*k, t=-4.4-.3*(k+1);
    if(k<19) CB.push([a,a+.625,6.6,9,t-.7,t,k%2?'#8f8a80':'#9a958b'],[a,a+.06,6.6,9,t-.01,t+.004,NOSE]);
    CB.push([a,a+.625,6.4,6.6,t-.7,t+3.5,WALL],[a,a+.625,9,9.2,t-.7,t+3.5,WALL],[a-.01,a+.635,6.4,9.2,t+3,t+3.5,CEIL],[a,a+.625,7.65,7.95,t+2.96,t+3,LIGHT]); }
  const mat=new THREE.MeshBasicMaterial({vertexColors:true});
  TWB.add(new THREE.Mesh(twGeo(SH),mat),new THREE.Mesh(twGeo(CB),mat));
  // frame A: the same stairs and passages under every entrance kiosk, sealed past the bend
  const ga=twGeo(SH.concat(CAP)), st=TTC.stations, im=new THREE.InstancedMesh(ga,mat,st.length), m4=new THREE.Matrix4(), q=new THREE.Quaternion(), e=new THREE.Euler(), one=new THREE.Vector3(1,1,1), p=new THREE.Vector3();
  st.forEach((s,k)=>{ q.setFromEuler(e.set(0,s.ent.rot,0)); m4.compose(p.set(s.ent.x,0,s.ent.z),q,one); im.setMatrixAt(k,m4); }); im.frustumCulled=false; scene.add(im);
  // gates: glass paddles that slide into the cabinets, and a Pesto reader on each way in
  const padM=new THREE.MeshBasicMaterial({color:'#bcd3e4',transparent:true,opacity:.72}), padG=new THREE.BoxGeometry(.5,.5,.05);
  const pesto=canvasTex(128,96,(x)=>{ x.fillStyle='#2f7d32'; x.fillRect(0,0,128,96); x.fillStyle='#fff'; x.font='800 30px Archivo, sans-serif'; x.textAlign='center'; x.fillText('PESTO',64,46); x.font='700 15px Archivo, sans-serif'; x.fillText('tap your card',64,74); });
  for(const L of TWLANE){ L.pad=[0,1].map(()=>{ const m=new THREE.Mesh(padG,padM); m.position.set(L.c,-3.7,2.2-20); TWB.add(m); return m; });
    if(L.entry){ L.rd=new THREE.Mesh(new THREE.BoxGeometry(.32,.24,.1),new THREE.MeshBasicMaterial({map:pesto})); L.rd.position.set(L.c+.75,-3.25,2.2-19.47); L.rd.rotation.x=-.35; TWB.add(L.rd); } }
  // signs
  const sign=(tex,w,h,x,y,u,ry)=>{ const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:tex})); m.position.set(x,y,2.2-u); m.rotation.y=ry||0; TWB.add(m); return m; };
  const tapT=canvasTex(512,64,(x)=>{ x.fillStyle='#15161a'; x.fillRect(0,0,512,64); x.fillStyle='#7ed957'; x.font='800 34px Archivo, sans-serif'; x.textAlign='center'; x.fillText('PESTO  ·  TAP TO ENTER  ▸  TRAINS',256,45,496); });
  const trnT=canvasTex(512,96,(x)=>{ x.fillStyle='#15161a'; x.fillRect(0,0,512,96); x.fillStyle='#ffc23d'; x.font='800 44px Archivo, sans-serif'; x.textAlign='center'; x.fillText('▼  TO TRAINS',256,64,490); });
  const noT=canvasTex(64,64,(x)=>{ x.fillStyle='#c62828'; x.beginPath(); x.arc(32,32,30,0,TAU); x.fill(); x.fillStyle='#fff'; x.fillRect(12,27,40,10); });
  const goT=canvasTex(64,64,(x)=>{ x.fillStyle='#1b5e20'; x.fillRect(0,0,64,64); x.fillStyle='#fff'; x.beginPath(); x.moveTo(32,8); x.lineTo(54,34); x.lineTo(40,34); x.lineTo(40,56); x.lineTo(24,56); x.lineTo(24,34); x.lineTo(10,34); x.closePath(); x.fill(); });
  sign(tapT,3.8,.48,7.8,-1.9,19.3); sign(HT.exitE,3.6,.68,7.8,-1.95,20.7,Math.PI); sign(trnT,2.4,.45,7.8,-1.85,25.6);
  sign(HT.name,3.2,.8,3.42,-2.6,17,Math.PI/2); sign(HT.name,3.2,.8,12.18,-2.6,23,-Math.PI/2);
  sign(noT,.34,.34,9.3,-3.05,19.38); for(const c of [6.3,7.8]) sign(noT,.34,.34,c,-3.05,20.62,Math.PI); sign(goT,.34,.34,9.3,-3.05,20.62,Math.PI);
}

// ---- the stop numbers, printed on every bus and streetcar stop sign (both faces) ----
{ const n=TTC.stops.length; if(n){
  const CW=80, CH=100, per=25, rows=Math.ceil(n/per), c=ttcCan(CW*per,CH*rows), x=c.getContext('2d');
  TTC.stops.forEach((st,k)=>{ const cx=(k%per)*CW, cy=Math.floor(k/per)*CH; x.textAlign='center'; x.textBaseline='middle';
    x.fillStyle=TTCC.red; x.fillRect(cx,cy,CW,CH); x.fillStyle='#fff'; x.font='800 14px Archivo, sans-serif'; x.fillText('TEXT',cx+CW/2,cy+12);
    x.fillStyle='#f4f1ea'; x.fillRect(cx+5,cy+22,CW-10,36); x.fillStyle='#15161a'; x.font='800 29px Archivo, sans-serif'; x.fillText(String(st.no),cx+CW/2,cy+41,CW-14);
    x.fillStyle='#fff'; x.font='800 14px Archivo, sans-serif'; x.fillText('TO TTC',cx+CW/2,cy+70); x.font='700 11px Archivo, sans-serif'; x.fillText((st.r.tram?'Streetcar ':'Bus ')+st.r.id,cx+CW/2,cy+89,CW-8); });
  const tex=new THREE.CanvasTexture(c); tex.anisotropy=4; const pos=[],uv=[],nor=[],idx=[];
  TTC.stops.forEach((st,k)=>{ const u0=(k%per)*CW/c.width, u1=u0+CW/c.width, v1=1-Math.floor(k/per)*CH/c.height, v0=v1-CH/c.height, cr=Math.cos(st.rot), sr=Math.sin(st.rot);
    for(const side of [1,-1]){ const b=pos.length/3, zl=.046*side, xs=side>0?[.06,.52]:[.52,.06];
      const put=(xl,yl,uu,vv)=>{ pos.push(st.x+xl*cr+zl*sr,yl,st.z-xl*sr+zl*cr); uv.push(uu,vv); nor.push(side*sr,0,side*cr); };
      put(xs[0],2.26,u0,v0); put(xs[1],2.26,u1,v0); put(xs[1],2.84,u1,v1); put(xs[0],2.84,u0,v1); idx.push(b,b+1,b+2,b,b+2,b+3); } });
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2)); g.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3)); g.setIndex(idx); g.computeBoundingSphere();
  const m=new THREE.Mesh(g,new THREE.MeshLambertMaterial({map:tex})); m.frustumCulled=false; scene.add(m); } }

// ---- the ground: the city's far ground becomes a frame around the map, so the stair holes show stairs, not more ground ----
{ const gs=[]; for(const [X0,X1,Z0,Z1] of [[-2500,CITYB.x0,-2344,256],[CITYB.x1,2500,-2344,256],[CITYB.x0,CITYB.x1,-2344,CITYB.z0]]) for(const [x0,z0,x1,z1] of hxCut(X0,Z0,X1,Z1)){ // (with the suburban stations' stairwells left open)
    const g=new THREE.PlaneGeometry(x1-x0,z1-z0); g.translate((x0+x1)/2,-((z0+z1)/2+1044),0); gs.push(g); }
  farGround.geometry=mergeGeos(gs); }
function twHoles(){ TWS.holes=true; // cut each kiosk's stairwell out of the painted ground (once everything else has been painted)
  for(const s of TTC.stations){ const b=s.ent, c=Math.cos(b.rot), sn=Math.sin(b.rot); let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;
    for(const xl of [-.86,.86]) for(const zl of [2.2-4.36,2.2-.3]){ const x=b.x+xl*c+zl*sn, z=b.z-xl*sn+zl*c; x0=Math.min(x0,x); x1=Math.max(x1,x); z0=Math.min(z0,z); z1=Math.max(z1,z); }
    for(const t of GT) if(t.tex&&t!==ISLE&&x1>t.x0&&x0<t.x0+t.w&&z1>t.z0&&z0<t.z0+t.h){ t.ctx.setTransform(t.c.width/t.w,0,0,t.c.height/t.h,-t.x0*t.c.width/t.w,-t.z0*t.c.height/t.h); t.ctx.clearRect(x0,z0,x1-x0,z1-z0); t.tex.needsUpdate=true; } }
  scene.traverse(m=>{ if(m.isMesh&&m.material&&m.material.map&&GT.some(t=>t!==ISLE&&t.tex===m.material.map)){ m.material.alphaTest=.5; m.material.needsUpdate=true; } });
  TWS.pl=scene.children.find(o=>o.isPointLight&&Math.abs(o.position.z-2620)<1&&o.position.y<-50)||null;
}

// ---- walking: you, the gates, the camera ----
function twLeft(){ SUBW=null; }
function twEnter(s,fr,u,w){ SUBW={s,fr,u,w}; TTC.lastSt=s; TWS.pull=1; TWS.ab=0; if(fr){ TWS.cd=5.4; TWS.ht=1.7; } else { TWS.cd=6.5; TWS.ht=2.6; } }
function twConstrain(){
  if(TTC.ride) return P.zone==='subway';
  if(!SUBW){
    if(P.zone==='subway'){ // put down here some other way (off a train, the old stairs, the dev menu): you're on that station's platform
      if(!TTC.plat||Math.abs(P.z-HALL.cz)>60){ ttcLeftUnder(); return false; }
      const v=twV(twFrame(TTC.plat.s,1,TWF[1]),P.x,P.z,{}); twEnter(TTC.plat.s,1,v.u,v.w);
    } else {
      if(P.zone||P.mode!=='foot'||P.car||P.fly||P.wet||P.lock>0) return false;
      let s=null; for(const q of TTC.stations) if(Math.abs(P.x-q.ent.x)<3.6&&Math.abs(P.z-q.ent.z)<3.6){ s=q; break; }
      if(!s) return false; const v=twV(twFrame(s,0,TWF[0]),P.x,P.z,{}); if(v.u<-.05||v.u>1.4||Math.abs(v.w)>.75) return false;
      twEnter(s,0,Math.max(v.u,-.04),clamp(v.w,-.5,.5)); P.zone='subway'; const L=s.lines[0]; ttcRelabel(L,s.idx[L.id]); TTC.leaving=false;
      toast(s.name+' Station · '+s.lines.map(l=>l.short).join(' & '),''); } }
  else if(P.zone==='subway'&&TTC.plat&&SUBW.s!==TTC.plat.s){ const v=twV(twFrame(TTC.plat.s,1,TWF[1]),P.x,P.z,{}); twEnter(TTC.plat.s,1,v.u,v.w); } // off a train at another station
  const F=twFrame(SUBW.s,SUBW.fr,TWF[SUBW.fr]), v=twV(F,P.x,P.z,{}); let u=v.u, w=v.w; const u0=SUBW.u, w0=SUBW.w;
  if(hyp(u-u0,w-w0)>8){ if(SUBW.fr===1&&Math.abs(P.z-HALL.cz)<70&&Math.abs(P.x)<170){ u=u0; w=w0; } else { ttcLeftUnder(); return false; } } // something moved you out of the station (the dev menu, a mission): let it; a jump that stays down here is a glitch: stay put
  if(twWalk(u,w)===null){ if(twWalk(u,w0)!==null) w=w0; else if(twWalk(u0,w)!==null) u=u0; else { u=u0; w=w0; } }
  if(SUBW.fr===1&&u>38.4){ const q=twW(F,u,w,{}); for(const b of HALL.boxes) pushOut(q,.45,b); const v2=twV(F,q.x,q.z,{}); if(twWalk(v2.u,v2.w)!==null){ u=v2.u; w=v2.w; } }
  if(SUBW.fr===0&&u<-.05){ const s=SUBW.s; ttcLeftUnder(); P.yo=null; camPull=clamp(TWS.cd*TWS.pull/6.5,.15,1); toast(s.street,''); return false; } // back out on the street
  let fr=SUBW.fr; if(fr===0&&w>5.2&&u>8) fr=1; else if(fr===1&&w<4.8&&u<10.6) fr=0;
  if(fr!==SUBW.fr){ const d=twFrame(SUBW.s,fr,TWF[fr]).rho-F.rho; P.h+=d; camA+=d; SUBW.fr=fr; HALLG.visible=fr===1; twRemap(); }
  SUBW.u=u; SUBW.w=w; const F2=TWF[SUBW.fr], q=twW(F2,u,w,{}), fy=twWalk(u,w); P.x=q.x; P.z=q.z; P.yo=(fy===null?-4.4:fy)+F2.oy;
  return true; }
function twRemap(){ // the cops behind you change frames with you (before anything measures how far away they are)
  const F=twFrame(SUBW.s,SUBW.fr,TWF[SUBW.fr]), p={}; for(const o of officers){ const t=o.tw; if(!t||!o.active) continue; twW(F,t.u,t.w,p); const fy=twWalk(t.u,t.w,true);
    o.x=p.x; o.z=p.z; o.y=(fy===null?0:fy)+F.oy; o.g.position.set(o.x,o.y,o.z); } }
function twTapLane(){ if(!SUBW||SUBW.fr!==1||SUBW.u<17.5||SUBW.u>19.35) return null; let best=null, bd=.72; for(const L of TWLANE){ const d=Math.abs(SUBW.w-L.c); if(L.entry&&d<bd){ bd=d; best=L; } } return best; }
function twUse(){ // true when the button was ours
  if(!SUBW) return false; if(SUBW.fr===1&&SUBW.u>38.6) return false; // on the platform: boarding and transfers, as before
  const L=twTapLane(); if(L&&L.open<.5&&L.t<=0){ L.fl=.8;
    if(ttcPay(SUBW.s.name+' Station')){ L.ok=true; L.t=3.2; blip(1568,.06,'sine',.12); setTimeout(()=>blip(2093,.09,'sine',.1),80); } else L.ok=false; }
  return true; }
function twHint(U){ if(!SUBW) return undefined; const s=SUBW.s;
  if(SUBW.fr===1&&SUBW.u>38.6) return undefined; // the platform's own hints
  if(SUBW.fr===1&&SUBW.u>17.3&&SUBW.u<19.4){ const L=twTapLane();
    if(L) return L.open>.5?'Gate open · walk through':`${U} tap your <b>Pesto</b> card · ${ttcFareTxt()}`;
    if(Math.abs(SUBW.w-9.3)<.8) return 'Exit only · the Pesto gates are on your left'; }
  if(SUBW.fr===1&&SUBW.u>20.6&&SUBW.u<22.4&&SUBW.w<8.6) return 'Entry only · the exit gate is on your left';
  return `<b>${s.name}</b> Station · ${s.lines.map(l=>l.short).join(' & ')}`; }
function twGates(dt){ const inB=SUBW&&SUBW.fr===1;
  for(const L of TWLANE){ L.t=Math.max(0,L.t-dt); L.fl=Math.max(0,L.fl-dt); let want=L.t>0;
    if(inB&&SUBW.u>18.6&&SUBW.u<21.4&&Math.abs(SUBW.w-L.c)<.55&&L.open>.3) want=true;              // never shuts on you
    if(inB&&!L.entry&&SUBW.u>20.5&&SUBW.u<22.6&&Math.abs(SUBW.w-L.c)<.9) want=true;                // the exit gate opens as you walk up
    const was=L.open; L.open=clamp(L.open+(want?4:-3)*dt,0,1);
    if(was<=0&&L.open>0&&inB) ttcSnd('turnstile',P.x,P.z);
    const k=L.open*L.open*(3-2*L.open); L.pad[0].position.x=L.c-.25-k*.46; L.pad[1].position.x=L.c+.25+k*.46;
    if(L.rd) L.rd.material.color.set(L.fl>0?(L.ok?'#8dff9e':'#ff6b6b'):'#ffffff'); } }
function twCamera(dt){
  const F=twFrame(SUBW.s,SUBW.fr,TWF[SUBW.fr]), u=SUBW.u, w=SUBW.w, fy=twWalk(u,w), fl=fy===null?P.yo-F.oy:fy;
  if(PAD.on&&inputMode==='pad'){ if(P.aiming){ const slow=P.aimHit&&P.aimHit.hit?.45:1; camA-=PAD.rx*Math.abs(PAD.rx)*1.9*slow*dt; P.pitch=clamp(P.pitch-PAD.ry*Math.abs(PAD.ry)*1.1*slow*dt,-.5,AIMUP); } else camA-=PAD.rx*2.8*dt; }
  else { if(PAD.on&&PAD.rx) lookOff=-PAD.rx*2.4; else if(!dragging) lookOff*=Math.exp(-1.6*dt); camA+=angDiff(camA,P.h+lookOff)*Math.min(1,dt*(P.aiming?12:5)); }
  const hall=SUBW.fr===1&&u>38.6, conc=SUBW.fr===1&&u>14.2&&u<26;
  const wd=hall?(farCam?8:5.4):conc?4.2:3.3, wh=hall?(farCam?2.6:1.7):conc?.85:.5;
  TWS.cd+=(wd-TWS.cd)*Math.min(1,dt*2.5); TWS.ht+=(wh-TWS.ht)*Math.min(1,dt*2.5);
  const ab=TWS.ab+=((P.aiming?1:0)-TWS.ab)*Math.min(1,dt*10), dist=TWS.cd+(2.1-TWS.cd)*ab, ht=TWS.ht+(.3-TWS.ht)*ab, side=.7*ab;
  const T=twW(F,u,w,{}), ty=fl+F.oy+1.55, fx=Math.sin(camA), fz=Math.cos(camA), cx=T.x-fx*dist-fz*side, cz=T.z-fz*dist+fx*side, cy=ty+ht, q={};
  const yAt=(f,ac)=>Math.max(ty+(cy-ty)*f,Math.min(ac[0]+F.oy+1.5,ac[1]+F.oy-.15));
  let best=0;
  for(let k=1;k<=28;k++){ const f=k/28, x=T.x+(cx-T.x)*f, z=T.z+(cz-T.z)*f; twV(F,x,z,q); const ac=twAirAt(q.u,q.w,SUBW.fr); if(!ac) break;
    const y=yAt(f,ac); if(y<=ac[0]+F.oy+.12||y>=ac[1]+F.oy-.1) break;
    if(hall){ let hit=false; for(const b of HALL.boxes) if(x>b.minx-.25&&x<b.maxx+.25&&z>b.minz-.25&&z<b.maxz+.25){ hit=true; break; } if(hit) break; }
    best=f; }
  const want=Math.max(.06,best-.03); TWS.pull=want<TWS.pull?want:Math.min(want,TWS.pull+dt*1.6);
  const f=TWS.pull, x=T.x+(cx-T.x)*f, z=T.z+(cz-T.z)*f; twV(F,x,z,q); const ac=twAirAt(q.u,q.w,SUBW.fr), y=ac?yAt(f,ac):ty+(cy-ty)*f;
  const look=4+21*ab, lx=T.x+fx*look-fz*side, lz=T.z+fz*look+fx*side; twV(F,T.x+fx*2.2,T.z+fz*2.2,q); const fa=twWalk(q.u,q.w);
  const ly=(1-ab)*Math.min(ty+.25,(fa===null?fl:fa)+F.oy+1.75)+ab*(ty+.2+Math.tan(P.pitch)*look);
  TWS.cam=TWS.cam||{pos:[0,0,0],look:[0,0,0],fov:60}; const C=TWS.cam; C.pos[0]=x; C.pos[1]=y; C.pos[2]=z; C.look[0]=lx; C.look[1]=ly; C.look[2]=lz; C.fov=62-14*ab; return C; }

// ---- cops on foot follow you in: they take the same stairs and passages (and vault the gates) ----
function twOfficers(dt){
  let coreGrab=false; for(const o of officers) if(offUp(o)&&!o.thug&&o.state!=='return'&&hyp(o.x-P.x,o.z-P.z)<2.3) coreGrab=true; // what the wanted check just saw
  if(TTC.ride){ for(const o of officers) if(o.tw){ o.tw=null; o.wet=false; retireOfficer(o); } return; } // the doors closed on them
  if(SUBW&&SUBW.fr===0&&WA.stars>0&&WA.evade<8){ const d0=SUBW.s.door, F0=twFrame(SUBW.s,0,TWF[2]);
    for(const o of officers) if(!o.tw&&offUp(o)&&!o.thug&&o.state==='chase'&&hyp(o.x-d0.x,o.z-d0.z)<45){ const v=twV(F0,o.x,o.z,{}); o.tw={s:SUBW.s,u:v.u,w:v.w,t:0}; o.wet=true; } }
  const pr=SUBW?twRegion(SUBW.u,SUBW.w,true):0; let grab=false, keep=false; const q={};
  for(const o of officers){ const t=o.tw; if(!t) continue;
    if(!o.active||(SUBW&&SUBW.s!==t.s)){ o.tw=null; o.wet=false; if(o.active) retireOfficer(o); continue; }
    const F=SUBW?twFrame(SUBW.s,SUBW.fr,TWF[SUBW.fr]):twFrame(t.s,0,TWF[2]);
    let pu,pw,trg; if(SUBW){ pu=SUBW.u; pw=SUBW.w; trg=pr; } else { twV(F,P.x,P.z,q); pu=q.u; pw=q.w; trg=0; }
    const lo=twRegion(t.u,t.w,false), hi=twRegion(t.u,t.w,true), dP=hyp(pu-t.u,pw-t.w);
    if(!SUBW&&hi===0){ o.tw=null; o.wet=false; o.y=0; continue; }               // back up on the street with you: an ordinary cop again
    t.t+=dt; if(WA.stars<=0&&(dP>6||t.t>4)){ o.tw=null; o.wet=false; retireOfficer(o); continue; }
    let spd=0, gu=pu, gw=pw;
    if(offUp(o)&&o.state==='chase'){
      if(trg>hi){ const e=hi===0&&t.u>-.8&&Math.abs(t.w)>.6?[-1.3,t.w]:TWE[hi]; gu=e[0]; gw=e[1]; }
      else if(trg<lo){ const e=lo===1?[-1.4,0]:TWE[lo-1]; gu=e[0]; gw=e[1]; }
      const close=trg>=lo&&trg<=hi&&dP<1.15; spd=close?0:(WA.stars>=3&&dP<12?2.6:5);
      if(o.flinch>0) spd*=.3;
      if(spd>0){ const du=gu-t.u, dw=gw-t.w, dd=hyp(du,dw)||1, st=Math.min(spd*dt,dd); let nu=t.u+du/dd*st, nw=t.w+dw/dd*st;
        if(twWalk(nu,nw,true)===null){ if(twWalk(nu,t.w,true)!==null) nw=t.w; else if(twWalk(t.u,nw,true)!==null) nu=t.u; else { nu=t.u; nw=t.w; } }
        const a=twW(F,t.u,t.w,{}), b=twW(F,nu,nw,{});
        if(twRegion(nu,nw,true)===0&&(!SUBW||SUBW.fr===0)){ resolve(b,.4); const v=twV(F,b.x,b.z,{}); nu=v.u; nw=v.w; } // on the street: around the buildings
        if(hyp(b.x-a.x,b.z-a.z)>.001) o.h=Math.atan2(b.x-a.x,b.z-a.z); t.u=nu; t.w=nw; }
      if(dP<2&&trg>=lo-1&&trg<=hi+1) grab=true;
      if(dP<35) keep=true; }
    const fy=twWalk(t.u,t.w,true), hop=t.u>18.9&&t.u<21.1?.75*Math.sin(Math.PI*(t.u-18.9)/2.2):0, p=twW(F,t.u,t.w,{});
    o.x=p.x; o.z=p.z; o.y=(fy===null?0:fy)+F.oy+hop+(o.state==='down'?.15:0); o.g.position.set(o.x,o.y,o.z);
    if(o.state==='chase'){ o.g.rotation.y=o.h; if(o.AR.rotation.x>-1.5){ o.ph+=spd*dt*1.9; animLimbs(o,o.ph,spd>0?Math.min(1,spd/6):0); } } }
  if(SUBW&&keep&&WA.stars>0){ WA.evade=0; WA.seen=true; WA.lastSeen={x:P.x,z:P.z}; }      // they saw where you went
  if(SUBW&&grab&&!coreGrab&&WA.stars>0&&P.lock<=0&&!god()&&!TRANSIT.riding()){ WA.cuff+=dt/2.6; if(WA.cuff>=1){ WA.cuff=0; knockout('cuffed'); } }
}
function twUpdate(dt){
  if(!TWS.holes) twHoles();
  if(P.zone==='subway'&&!TTC.ride&&TTC.plat&&(!SUBW||SUBW.s!==TTC.plat.s)){ const v=twV(twFrame(TTC.plat.s,1,TWF[1]),P.x,P.z,{}); twEnter(TTC.plat.s,1,v.u,v.w); } // off a train
  if(SUBW&&P.zone!=='subway') SUBW=null;
  if(SUBW&&!TTC.ride){ HALLG.visible=SUBW.fr===1; if(SUBW.fr===0){ TTC.city.x=P.x; TTC.city.z=P.z; } }
  if(TWS.pl) TWS.pl.intensity=SUBW&&SUBW.fr===1&&SUBW.u<38.6?1.5*clamp((SUBW.u-12)/22,0,1):1.5; // the platform's light reaches up the stairs
  twGates(dt); twOfficers(dt);
}
function twReset(){ SUBW=null; for(const o of officers) if(o.tw){ o.tw=null; o.wet=false; if(o.active) retireOfficer(o); } for(const L of TWLANE){ L.open=0; L.t=0; L.fl=0; } }
{ // underground, cars on the street above can't run you over or see you; cops who followed you down shoot from down there
  const fvc=footVsCars; footVsCars=function(dt){ if(SUBW&&SUBW.fr===0&&P.yo!=null&&P.yo<-1) return; return fvc(dt); };
  const cs=copSees; copSees=function(v,pp){ if(SUBW&&P.yo!=null&&P.yo-(SUBW.fr?TWK.Y0:0)<-1.4) return false; return cs(v,pp); };
  const os=officerShoot; officerShoot=function(o,d){ if(!o.tw) return os(o,d); const f0=flash, t0=tracer, oy=o.y, py=pY();
    flash=function(x,y,z,s,c,l){ return f0(x,y+(y>1.38?oy:py),z,s,c,l); }; tracer=function(ax,ay,az,bx,by,bz,c){ return t0(ax,ay+oy,az,bx,by+py,bz,c); };
    try{ return os(o,d); } finally{ flash=f0; tracer=t0; } }; }

// ---- riding: each station's lit platform slides into view as the train slows into it, and away as it leaves ----
const RS={g:new THREE.Group(),wallC:ttcCan(1024,256),nameC:ttcCan(512,128),si:-1,L:null,odo:0};
RS.wallT=new THREE.CanvasTexture(RS.wallC); RS.wallT.wrapS=THREE.RepeatWrapping; RS.wallT.repeat.set(4.5,1); RS.wallT.anisotropy=4; RS.nameT=new THREE.CanvasTexture(RS.nameC);
{ const Z=RIDEZ, g=RS.g, B=c=>ttcBasic({color:c}); RIDEG.add(g);
  const plane=(w,h,mat,x,y,z,ry,rx)=>{ const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),mat); m.position.set(x,y,z); m.rotation.set(rx||0,ry||0,0); g.add(m); return m; };
  const wm=ttcBasic({map:RS.wallT}); plane(140,8.2,wm,0,-57.1,Z-4.49,0); plane(140,8.2,wm,0,-57.1,Z+24.1,Math.PI);
  plane(140,28.6,B('#3b3e43'),0,-53,Z+9.8,0,Math.PI/2);
  const P2=[[tbx(140,1.4,13,0,-60.7,Z+8.1),'#cfc9bd'],[tbx(140,1.36,.02,0,-60.7,Z+1.59),'#8a857b'],[tbx(140,.03,.55,0,-59.99,Z+1.9),'#f2c230'],[tbx(140,.03,.55,0,-59.99,Z+14.3),'#f2c230'],
    [tbx(140,.2,9.5,0,-61.35,Z+19.35),'#2b2927'],[tbx(128,.06,.35,0,-53.05,Z+4.6),'#fff8e6'],[tbx(128,.06,.35,0,-53.05,Z+11.6),'#fff8e6'],[tbx(128,.06,.3,0,-53.05,Z+18.6),'#fff8e6']];
  for(let x=-54;x<=54;x+=12) P2.push([tbx(.9,7,.9,x,-56.5,Z+8.1),'#c4bcae']);
  for(const x of [-36,-12,12,36]) P2.push([tbx(3,.12,.55,x,-59.55,Z+8.1),'#7a5230'],[tbx(.12,.4,.45,x-1.3,-59.8,Z+8.1),'#3a3d44'],[tbx(.12,.4,.45,x+1.3,-59.8,Z+8.1),'#3a3d44']);
  for(const sx of [-1,1]) P2.push([tbx(.3,8.4,10.1,sx*70,-57.2,Z+9.55),'#8f8a80'],[tbx(.3,3.4,9.5,sx*70,-54.7,Z+19.35),'#8f8a80'],[tbx(.3,2.4,9.1,sx*70,-54.2,Z),'#8f8a80']);
  g.add(new THREE.Mesh(ttcGeo(P2),ttcBasic({vertexColors:true})));
  for(const sx of [-1,1]){ const t=new THREE.Mesh(new THREE.BoxGeometry(180,5,9.5),new THREE.MeshBasicMaterial({color:'#0d0e0f',side:THREE.BackSide,fog:false})); t.position.set(sx*160,-58.9,Z+19.35); g.add(t); }
  const nm=ttcBasic({map:RS.nameT}); for(const x of [-30,30]) plane(3.2,.8,nm,x,-55,Z+7.62,Math.PI);
  const look=[['#3fb5a3','#2b3440','#c68642'],['#222','#4a5a7a','#f1c27d'],['#e85d75','#1d1d1d','#8d5524'],['#f2b134','#3b3b3b','#5c3a21'],['#6c7ae0','#6b5a45','#ffdbac'],['#ececec','#2b3440','#e0ac69'],['#7a3b2e','#20232a','#a86b45'],['#2e7d32','#3e3e3e','#f1c27d'],['#455a64','#1f1f1f','#8d5524']];
  look.forEach((c,k)=>{ const p=makePerson(c[0],c[1],c[2]); p.g.position.set(-48+k*12+Math.random()*5,-60,Z+2.7+Math.random()*3.4); p.g.rotation.y=Math.PI+(Math.random()-.5)*1.4; g.add(p.g); });
  const tun=()=>{ const ge=new THREE.PlaneGeometry(1,6); ge.rotateY(Math.PI); const uv=ge.attributes.uv; for(let k=0;k<uv.count;k++) uv.setX(k,1-uv.getX(k)); const t=tunnelTex.clone(); t.needsUpdate=true;
    const m=new THREE.Mesh(ge,ttcBasic({map:t})); m.position.set(0,-58.4,Z+4.5); RIDEG.add(m); return m; };
  const roof=()=>{ const m=new THREE.Mesh(new THREE.PlaneGeometry(1,9),ttcBasic({color:'#121314'})); m.rotation.x=Math.PI/2; m.position.set(0,-55.4,Z); RIDEG.add(m); return m; };
  RS.wA=tun(); RS.wB=tun(); RS.cA=roof(); RS.cB=roof();
}
function twPiece(m,x0,x1,tex){ if(x1-x0<.05){ m.visible=false; return; } m.visible=true; m.scale.x=x1-x0; m.position.x=(x0+x1)/2;
  if(tex){ const t=m.material.map; t.repeat.x=(x1-x0)/10; t.offset.x=(((x0+RS.odo)/10)%1+1)%1; } }
function twRideStation(R,dt,spd){
  RS.odo=(RS.odo+spd*dt)%1e5; const D=24*(R.seg||SUBT.SEG)/Math.PI; let xs, si; /* half the run between the two stations (the longer hops out in the suburbs run further) */
  if(R.at){ xs=0; si=R.i; } else if(R.q<.5){ xs=-D*(1-Math.cos(Math.PI*R.q)); si=R.i; } else { xs=D*(1+Math.cos(Math.PI*R.q)); si=R.ni; }
  if(RS.si!==si||RS.L!==R.L){ RS.si=si; RS.L=R.L; const L=R.L, s=L.st[si]; ttcWall(RS.wallC,s.name,s.tile); RS.wallT.needsUpdate=true;
    const x=RS.nameC.getContext('2d'); x.fillStyle='#15161a'; x.fillRect(0,0,512,128); x.fillStyle=L.color; x.beginPath(); x.arc(64,64,34,0,TAU); x.fill();
    x.fillStyle=L.id===1?'#15161a':'#fff'; x.font='800 40px Archivo, sans-serif'; x.textAlign='center'; x.fillText(L.id,64,79);
    x.fillStyle='#fff'; x.font='800 52px Archivo, sans-serif'; x.textAlign='left'; x.fillText(s.name.toUpperCase(),118,84,380); RS.nameT.needsUpdate=true; }
  const near=Math.abs(xs)<300; RS.g.visible=near; RS.g.position.x=xs; const a=near?xs-70:200, b=near?xs+70:200;
  twPiece(RS.wA,-200,Math.min(200,a),true); twPiece(RS.wB,Math.max(-200,b),200,true); twPiece(RS.cA,-200,Math.min(200,a)); twPiece(RS.cB,Math.max(-200,b),200);
}

{ // transit collision fixes (Dev only): stairwells, the turning ferry
  const r0=resolve, FB={minx:0,maxx:0,minz:0,maxz:0};
  resolve=function(p,r,y){ if(p!==P) return r0(p,r,y);
    const st=TTC.stations; for(const s of st) if(s.ent&&s.ent.hole) s.ent.hole.h=0;
    const f=TTC.ferry, fb=f.box, rot=Math.abs(Math.sin(2*(f.phi||0)))>.03; if(rot){ Object.assign(FB,fb); fb.minx=fb.maxx=fb.minz=fb.maxz=-1e5; }
    let n=r0(p,r,y);
    for(const s of st) if(s.ent&&s.ent.hole) s.ent.hole.h=1;
    if(rot){ Object.assign(fb,FB);
      if((y||0)<3){ const c=Math.cos(f.phi), sn=Math.sin(f.phi), dx=p.x-f.x, dz=p.z-f.z, lx=dx*c-dz*sn, lz=dx*sn+dz*c, hx=17+r, hz=5+r;
        if(Math.abs(lx)<hx&&Math.abs(lz)<hz){ let nl; if(hx-Math.abs(lx)<hz-Math.abs(lz)){ const d=(hx-Math.abs(lx))*Math.sign(lx); p.x+=d*c; p.z-=d*sn; nl=[Math.sign(lx)*c,-Math.sign(lx)*sn]; }
          else { const d=(hz-Math.abs(lz))*Math.sign(lz); p.x+=d*sn; p.z+=d*c; nl=[Math.sign(lz)*sn,Math.sign(lz)*c]; }
          if(n){ const ax=n[0]+nl[0], az=n[1]+nl[1], l=hyp(ax,az)||1; n=[ax/l,az/l]; } else n=nl; } } }
    return n; };
}
