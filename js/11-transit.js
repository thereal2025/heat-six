// Heat Six · The TTC: streetcars, buses, subway, ferry and the airport tunnel.
// ================= the TTC: streetcars, buses, stops, two subway lines, the island ferry and the airport tunnel =================
// Streetcars and buses run fixed routes on the street grid (right-hand lanes, a far-side stop every block, a U-turn at each end).
// They're kinematic, like the old streetcars: each keeps an axis-aligned box in trams[] so cars, people, bullets and the camera bump into it.
// The subway is a timetable (a pure function of `time`), so the platform board, the phone and the trains always agree.
// Underground there's one station interior (relabelled for wherever you are) and one subway car, both far from the city.
const TTC_FARE=3.35, TTCC={red:'#d7262e',l1:'#ffc425',l2:'#00923f',l4:'#a8518a'};
let ttcSeed=6; const ttcRnd=()=>{ ttcSeed=(ttcSeed*16807)%2147483647; return (ttcSeed-1)/2147483646; };
const TTC={routes:[],stops:[],byNo:new Map(),veh:[],ride:null,fareUntil:-99,stations:[],lines:[],plat:null,kiosks:[],ferry:null};
// vertex-coloured merged geometry: [[geometry, colour], ...] -> one mesh, one draw call
function ttcGeo(parts){
  const ps=[],ns=[],cs=[],c=new THREE.Color();
  for(const [g0,col] of parts){ const g=g0.index?g0.toNonIndexed():g0, p=g.attributes.position.array, n=g.attributes.normal.array; c.set(col);
    for(let k=0;k<p.length;k++){ ps.push(p[k]); ns.push(n[k]); } for(let k=0;k<p.length/3;k++) cs.push(c.r,c.g,c.b); }
  const m=new THREE.BufferGeometry(); m.setAttribute('position',new THREE.Float32BufferAttribute(ps,3)); m.setAttribute('normal',new THREE.Float32BufferAttribute(ns,3));
  m.setAttribute('color',new THREE.Float32BufferAttribute(cs,3)); m.computeBoundingSphere(); return m;
}
const tbx=(w,h,d,x,y,z)=>new THREE.BoxGeometry(w,h,d).translate(x,y,z);
const ttcMat=(o)=>Object.assign(new THREE.MeshLambertMaterial({vertexColors:true}),o||{});
const ttcBasic=(o)=>new THREE.MeshBasicMaterial(Object.assign({fog:false},o));
// a rectangle (centre x,z, half sizes) against everything in the collider map, plus our own props
function ttcClear(x,z,hx,hz,extra){
  const i0=Math.floor((x-hx)/CELL),i1=Math.floor((x+hx)/CELL),j0=Math.floor((z-hz)/CELL),j1=Math.floor((z+hz)/CELL);
  for(let i=i0;i<=i1;i++) for(let j=j0;j<=j1;j++){ const arr=COL.get((i+100)*1000+j+100); if(arr) for(const b of arr) if(x+hx>b.minx&&x-hx<b.maxx&&z+hz>b.minz&&z-hz<b.maxz) return false; }
  if(extra) for(const q of extra) if(Math.abs(q.x-x)<hx+(q.r||1)&&Math.abs(q.z-z)<hz+(q.r||1)) return false;
  return true;
}

// ---------------- surface routes ----------------
// axis 'x': an east-west street at z=line, running from x=a to x=b; axis 'z': a north-south street at x=line.
const TTC_ROUTES=[
  {id:'504',name:'King',kind:'tram',axis:'x',line:80,a:-480,b:560,n:3},
  {id:'501',name:'Queen',kind:'tram',axis:'x',line:0,a:-480,b:560,n:3},
  {id:'506',name:'College',kind:'tram',axis:'x',line:-160,a:-480,b:560,n:2},
  {id:'510',name:'Spadina',kind:'tram',axis:'z',line:-240,a:-320,b:240,n:2},
  {id:'6',name:'Bay',kind:'bus',axis:'z',line:-80,a:-400,b:240,n:2},
  {id:'94',name:'Wellesley',kind:'bus',axis:'x',line:-240,a:-160,b:320,n:2},
  {id:'75',name:'Sherbourne',kind:'bus',axis:'z',line:240,a:-320,b:240,n:2},
  {id:'65',name:'Parliament',kind:'bus',axis:'z',line:320,a:-320,b:240,n:2},
  {id:'63',name:'Ossington',kind:'bus',axis:'z',line:-400,a:-480,b:160,n:2},
  {id:'29',name:'Dufferin',kind:'bus',axis:'z',line:-480,a:-480,b:240,n:2},
  {id:'72',name:'Pape',kind:'bus',axis:'z',line:560,a:-320,b:240,n:2},
  {id:'121',name:'Front-Esplanade',kind:'bus',axis:'x',line:160,a:-400,b:480,n:2}
];
const ttcLane=(r,s,d)=>r.axis==='x'?{x:s,z:r.line+4*d}:{x:r.line-4*d,z:s};   // right-hand lane
const ttcFwd=(r,d)=>r.axis==='x'?[d,0]:[0,d];
const ttcDirName=(r,d)=>r.axis==='x'?(d>0?'Eastbound':'Westbound'):(d>0?'Southbound':'Northbound');
for(const def of TTC_ROUTES){
  const r=Object.assign({},def,{veh:[],stops:{1:[],'-1':[]}}); r.len=r.b-r.a; r.tram=r.kind==='tram';
  r.L=r.tram?20:12; r.w=r.tram?2.6:2.55; r.cruise=r.tram?9.5:11; r.label=r.id+' '+r.name;
  for(const d of [1,-1]){ // a far-side stop 25 m past every intersection along the way
    for(let n=r.a;n<=r.b;n+=CELL){ const s=n+d*25; if(s<=r.a||s>=r.b) continue;
      const off=r.axis==='x'?r.line+9.5*d:r.line-9.5*d, x=r.axis==='x'?s:off, z=r.axis==='x'?off:s;
      const main=r.axis==='x'?ewName(Math.round(r.line/CELL),n):nsName(Math.round(r.line/CELL)), cross=r.axis==='x'?nsName(Math.round(n/CELL)):ewName(Math.round(n/CELL),r.line);
      let no; do{ no=1000+Math.floor(ttcRnd()*8999); }while(TTC.byNo.has(no));
      const st={no,r,d,s,cs:s-d*(r.L/2-2),x,z,name:main+' at '+cross,node:n};
      r.stops[d].push(st); TTC.stops.push(st); TTC.byNo.set(no,st); }
    r.stops[d].sort((p,q)=>d*(p.s-q.s)); r.stops[d].forEach((st,k)=>st.k=k);
  }
  TTC.routes.push(r);
}

// ---- sounds: HSAudio when it's ready (positional), the game's own blips when it isn't ----
function ttcSnd(kind,x,z){ if(HSA()){ try{ HSAudio.transit(kind,x==null?null:{x,z}); }catch(e){} return; }
  if(kind==='tram_bell'){ ding(); setTimeout(ding,180); } else if(kind==='stop_request'||kind==='turnstile') ding(); else if(kind==='doors'||kind==='bus_kneel') door(); else if(kind==='door_chime'||kind==='announce') chime(); }
// ---- the vehicles: one merged body (vertex colours), a window band that glows at night, a route sign up front ----
const TTCV={};
{ const W=(L,w,h,y,z)=>tbx(w+.06,h,L,0,y,z||0);
  TTCV.tram={body:ttcGeo([[tbx(2.6,2.7,20,0,1.95,0),'#d7262e'],[tbx(2.64,.3,20.04,0,1.5,0),'#f4f1ea'],[tbx(2.4,.3,19,0,3.45,0),'#8d8d8d'],
      [tbx(2.2,.55,3.2,0,.42,-6.5),'#222'],[tbx(2.2,.55,3.2,0,.42,6.5),'#222'],[tbx(2.5,.3,19.6,0,.62,0),'#2a2a2a'],
      [tbx(.16,1.2,.16,0,4.2,3),'#333'],[tbx(1.5,.08,.12,0,4.82,3),'#333'],[tbx(.5,.18,.05,-.8,1.2,10.02),'#fff6d5'],[tbx(.5,.18,.05,.8,1.2,10.02),'#fff6d5'],
      [tbx(.5,.18,.05,-.8,1.2,-10.02),'#b01010'],[tbx(.5,.18,.05,.8,1.2,-10.02),'#b01010']]),
    win:mergeGeos([W(19.2,1.0,2.6,2.55),tbx(2.3,1.25,.06,0,2.45,10.01),tbx(2.3,1.0,.06,0,2.55,-10.01),
      tbx(.06,2,1.2,1.31,1.6,-4),tbx(.06,2,1.2,1.31,1.6,4)]), L:20, w:2.6, signY:3.18 };
  const wheel=r=>new THREE.CylinderGeometry(.5,.5,.32,12).rotateZ(Math.PI/2).translate(r[0],.5,r[1]);
  TTCV.bus={body:ttcGeo([[tbx(2.55,2.45,12,0,1.68,0),'#f1f1f1'],[tbx(2.58,.55,12.02,0,1.0,0),'#d7262e'],[tbx(2.5,.32,11.8,0,.55,0),'#2b2b2b'],
      [tbx(2.2,.4,4.5,0,3.1,-2.5),'#cfcfcf'],[wheel([-1.18,-3.9]),'#141414'],[wheel([1.18,-3.9]),'#141414'],[wheel([-1.18,4]),'#141414'],[wheel([1.18,4]),'#141414'],
      [tbx(.5,.18,.05,-.8,1.05,6.02),'#fff6d5'],[tbx(.5,.18,.05,.8,1.05,6.02),'#fff6d5'],[tbx(.5,.2,.05,-.8,1.05,-6.02),'#b01010'],[tbx(.5,.2,.05,.8,1.05,-6.02),'#b01010']]),
    win:mergeGeos([W(10.6,1.05,2.55,2.25,-.4),tbx(2.3,1.35,.06,0,2.05,6.01),tbx(.06,1.9,1.1,1.29,1.45,5.1)]), L:12, w:2.55, signY:2.78 };
}
const TTCMAT={body:ttcMat(), win:ttcBasic({color:'#1d232b'}), day:new THREE.Color('#1d232b'), night:new THREE.Color('#ffe2a6')};
TTCMAT.win.fog=true;
const ttcSignTex=r=>canvasTex(256,48,(x)=>{ x.fillStyle='#0d0d0d'; x.fillRect(0,0,256,48); x.fillStyle='#ffb020'; x.font='800 30px Archivo, sans-serif'; x.textAlign='center'; x.fillText((r.id+' '+r.name).toUpperCase(),128,35,244); });
for(const r of TTC.routes){ r.signMat=ttcBasic({map:ttcSignTex(r)}); r.signMat.fog=true; }
const TTC_SIGNG=new THREE.PlaneGeometry(1.9,.36);
function ttcPose(v){ // no allocations: this runs for every bus and streetcar every frame
  const r=v.r, ew=r.axis==='x', fx=ew?v.d:0, fz=ew?0:v.d;
  if(v.turn>=0){ // U-turn round the end of the line: a half circle from one lane to the other (l = the left-hand side)
    const lx=fz, lz=-fx, e=v.d>0?r.b:r.a, ex=ew?e:r.line-4*v.d, ez=ew?r.line+4*v.d:e, cx=ex+lx*4, cz=ez+lz*4, sn=Math.sin(v.turn), cs=Math.cos(v.turn);
    v.x=cx+fx*4*sn-lx*4*cs; v.z=cz+fz*4*sn-lz*4*cs; v.h=Math.atan2(fx*cs+lx*sn,fz*cs+lz*sn);
  } else { if(ew){ v.x=v.s; v.z=r.line+4*v.d; } else { v.x=r.line-4*v.d; v.z=v.s; } v.h=Math.atan2(fx,fz); }
  v.fx=Math.sin(v.h); v.fz=Math.cos(v.h);
  v.g.position.set(v.x,0,v.z); v.g.rotation.y=v.h;
  const c=Math.abs(Math.cos(v.h)), sn=Math.abs(Math.sin(v.h)), hx=v.L/2*sn+v.w/2*c, hz=v.L/2*c+v.w/2*sn, b=v.box;
  b.minx=v.x-hx; b.maxx=v.x+hx; b.minz=v.z-hz; b.maxz=v.z+hz;
}
TTC.routes.forEach((r,ri)=>{ r.dest={1:'','-1':''}; for(const d of [1,-1]){ const e=Math.round((d>0?r.b:r.a)/CELL); r.dest[d]=r.axis==='x'?nsName(e):ewName(e,r.line); } });
for(const r of TTC.routes){ const G=TTCV[r.kind], ph=TTC.routes.indexOf(r)*.137;
  for(let k=0;k<r.n;k++){
    const g=new THREE.Group(), body=new THREE.Mesh(G.body,TTCMAT.body), win=new THREE.Mesh(G.win,TTCMAT.win), sign=new THREE.Mesh(TTC_SIGNG,r.signMat);
    body.castShadow=true; sign.position.set(0,G.signY,G.L/2+.045); g.add(body,win,sign); const hl=addHeadlights(g,G.L,G.w); scene.add(g);
    const p=(((k+.5)/r.n+ph)%1)*2*r.len, d=p<r.len?1:-1, s=d>0?r.a+p:r.b-(p-r.len);
    const v={r,g,hl,L:G.L,w:G.w,s,d,v:0,dw:0,next:0,turn:-1,blk:0,ign:0,hold:0,x:0,z:0,h:0,box:{minx:0,maxx:0,minz:0,maxz:0},tt:true};
    v.next=r.stops[d].findIndex(st=>d*(st.cs-s)>.5); if(v.next<0) v.next=r.stops[d].length;
    ttcPose(v); r.veh.push(v); TTC.veh.push(v); trams.push(v); }
}
function ttcAhead(v,x,z,rad){ const rx=x-v.x, rz=z-v.z, a=rx*v.fx+rz*v.fz-v.L/2, b=Math.abs(rx*v.fz-rz*v.fx); return a>-1&&a<8.5&&b<1.9+rad; }
function ttcBlocked(v){ // something in the lane just ahead of the front bumper?
  for(let i=0;i<vehicles.length;i++){ const o=vehicles[i]; if(o.pos.y>3||o.exploded) continue; if(ttcAhead(v,o.pos.x,o.pos.z,.9)) return true; }
  if(P.mode==='foot'&&!P.zone&&!P.wet&&ttcAhead(v,P.x,P.z,.3)) return true;
  for(const o of TTC.veh) if(o!==v&&ttcAhead(v,o.x,o.z,1.2)) return true;
  return false;
}
function ttcStep(v,dt){
  const r=v.r;
  if(v.turn>=0){ v.turn+=dt*.72; if(v.turn>=Math.PI){ v.turn=-1; v.d=-v.d; v.s=v.d>0?r.a:r.b; v.next=0; v.v=3; } ttcPose(v); return; }
  if(v.dw>0){ v.dw-=dt;
    if(v.dw<=0&&!TTC.ride&&P.mode==='foot'&&!P.zone&&v.hold<5&&hyp(P.x-v.x,P.z-v.z)<9){ v.hold+=.5; v.dw=.5; } // someone running for it: hold the doors
    if(v.dw<=0&&TTC.ride&&TTC.ride.v===v){ const st=r.stops[v.d][v.next]; say('TTC','Next stop: '+(st?st.name:'end of the line')+'.',2.6); }
    if(v.dw<=0&&r.tram&&hyp(v.x-P.x,v.z-P.z)<60) ttcSnd('tram_bell',v.x,v.z);
    ttcPose(v); return; }
  const list=r.stops[v.d], st=list[v.next], end=v.d>0?r.b:r.a;
  const dist=st?v.d*(st.cs-v.s):v.d*(end-v.s);
  let want=Math.min(r.cruise,Math.max(1.2,Math.sqrt(2*2.1*Math.max(0,dist))));
  if(v.ign>0) v.ign-=dt;
  else if(ttcBlocked(v)){ want=0; v.blk+=dt; if(v.blk>5){ v.ign=2.2; v.blk=0; }
    if(r.tram&&Math.random()<dt*.5&&hyp(v.x-P.x,v.z-P.z)<60) ttcSnd('tram_bell',v.x,v.z); }
  else v.blk=Math.max(0,v.blk-dt);
  v.v+=clamp(want-v.v,-4.5*dt,1.8*dt); if(v.v<0) v.v=0;
  v.s+=v.d*v.v*dt;
  const left=st?v.d*(st.cs-v.s):v.d*(end-v.s);
  if(left<=.05){
    if(st){ v.s=st.cs; v.v=0; v.dw=4; v.hold=0; v.next++; v.at=st; if(hyp(v.x-P.x,v.z-P.z)<45) ttcSnd(r.tram?'doors':'bus_kneel',v.x,v.z);
      if(TTC.ride&&TTC.ride.v===v){ if(TTC.ride.req) ttcGetOff(); else say('TTC',st.name+'.',2); } }
    else { v.s=end; v.v=0; v.turn=0; if(TTC.ride&&TTC.ride.v===v) say('TTC','End of the line. This '+(r.tram?'car':'bus')+' is turning back.',3); }
  }
  ttcPose(v);
}
// seconds until vehicle v pulls into stop st (same route): distance at cruising speed plus the stops and U-turns on the way
function ttcEta(v,st){
  const r=v.r, D=st.d, idx=st.k, startD=D>0?r.a:r.b, fromStart=D*(st.cs-startD), U=Math.PI/.72, PER=6.5;
  let dist, stops, extra=0;
  if(v.turn>=0){ extra=(Math.PI-v.turn)/.72; const nd=-v.d;
    if(nd===D){ dist=fromStart; stops=idx; } else { dist=r.len+fromStart; stops=r.stops[nd].length+idx; extra+=U; } }
  else { const ahead=v.d*(st.cs-v.s), toEnd=v.d*((v.d>0?r.b:r.a)-v.s), rem=r.stops[v.d].length-v.next;
    if(v.d===D&&ahead>=-.3){ if(ahead<.3) return Math.max(0,v.dw)>0?0:0; dist=ahead; stops=Math.max(0,idx-v.next); }
    else if(v.d!==D){ dist=toEnd+fromStart; stops=rem+idx; extra=U; }
    else { dist=toEnd+r.len+fromStart; stops=rem+r.stops[-v.d].length+idx; extra=2*U; } }
  return dist/(r.cruise*.8)+stops*PER+extra+Math.max(0,v.dw);
}
function ttcStopEtas(st){ return st.r.veh.map(v=>ttcEta(v,st)).sort((a,b)=>a-b); }

// ---- stop poles (one instanced mesh) and glass shelters at about a third of them ----
{ const poleG=ttcGeo([[new THREE.CylinderGeometry(.05,.05,2.9,6).translate(0,1.45,0),'#e9e9e9'],[tbx(.12,.45,.12,0,2.25,0),'#d7262e'],
      [tbx(.5,.62,.06,.29,2.55,0),'#d7262e']]);
  const frameG=ttcGeo([[tbx(1.6,.08,3.5,0,2.45,0),'#2f3238'],[tbx(.08,2.45,.08,-.72,1.22,-1.68),'#2f3238'],[tbx(.08,2.45,.08,-.72,1.22,1.68),'#2f3238'],
      [tbx(.08,2.45,.08,.72,1.22,-1.68),'#2f3238'],[tbx(.08,2.45,.08,.72,1.22,1.68),'#2f3238'],[tbx(.42,.08,2.4,-.45,.48,0),'#5a5f66'],[tbx(.1,.48,.1,-.45,.24,-1),'#5a5f66'],[tbx(.1,.48,.1,-.45,.24,1),'#5a5f66'],
      [tbx(.06,.5,1.2,-.7,1.75,0),'#d7262e']]);
  const glassG=mergeGeos([tbx(.03,1.9,3.3,-.72,1.25,0),tbx(1.36,1.9,.03,0,1.25,-1.69),tbx(1.36,1.9,.03,0,1.25,1.69)]);
  const shel=[], atDoor=(x,z)=>SHOPS.some(S=>{ const [u,v]=toL(S,x,z); return v<1&&v>-6&&Math.abs(u)<(S.wide?4:1.15)+2.6; }); // never in front of a door or a garage
  for(const st of TTC.stops){ const r=st.r, tw=r.axis==='x'?[0,-st.d]:[st.d,0]; st.rot=r.axis==='x'?st.d*Math.PI/2:(st.d>0?0:Math.PI);
    addCollider(st.x-.12,st.x+.12,st.z-.12,st.z+.12,3,true);
    if(st.k%3===1){ const ax=r.axis==='x'?[1,0]:[0,1], hx=r.axis==='x'?1.8:.85, hz=r.axis==='x'?.85:1.8;
      for(const along of [-3.2,4.6,-7.6]){ const sx=st.x-tw[0]*1.8+ax[0]*st.d*along, sz=st.z-tw[1]*1.8+ax[1]*st.d*along; // just behind the pole, or past it if a post is in the way
        if(!ttcClear(sx,sz,hx,hz)||atDoor(sx,sz)) continue; shel.push({x:sx,z:sz,rot:st.rot}); st.shelter=true;
        const bx=sx-tw[0]*.72, bz=sz-tw[1]*.72; addCollider(bx-(r.axis==='x'?1.7:.05),bx+(r.axis==='x'?1.7:.05),bz-(r.axis==='x'?.05:1.7),bz+(r.axis==='x'?.05:1.7),2.5,true);
        { const c=Math.cos(st.rot), s2=Math.sin(st.rot); for(const sd of [-1,1]){ let a0=1e9,a1=-1e9,b0=1e9,b1=-1e9; for(const lx of [-.72,.76]) for(const lz of [sd*1.62,sd*1.74]){ const wx=sx+lx*c+lz*s2, wz=sz-lx*s2+lz*c; a0=Math.min(a0,wx); a1=Math.max(a1,wx); b0=Math.min(b0,wz); b1=Math.max(b1,wz); } addCollider(a0,a1,b0,b1,2.5,true); } }
        break; } } }
  const m4=new THREE.Matrix4(), q=new THREE.Quaternion(), e=new THREE.Euler(), one=new THREE.Vector3(1,1,1), p=new THREE.Vector3();
  const inst=(geo,mat,list)=>{ const im=new THREE.InstancedMesh(geo,mat,Math.max(1,list.length)); list.forEach((o,k)=>{ q.setFromEuler(e.set(0,o.rot,0)); m4.compose(p.set(o.x,0,o.z),q,one); im.setMatrixAt(k,m4); }); im.count=list.length; im.frustumCulled=false; scene.add(im); return im; };
  inst(poleG,ttcMat(),TTC.stops); inst(frameG,ttcMat(),shel);
  inst(glassG,new THREE.MeshPhongMaterial({color:'#9fc3d6',transparent:true,opacity:.28,shininess:90,depthWrite:false}),shel);
}

// ---------------- the subway: stations, entrances, a timetable ----------------
const TTC_STN={'St Clair West':[-240,-480],'Dupont':[-240,-400],'Spadina':[-240,-320],'St George':[-160,-320],'Museum':[-160,-240],"Queen's Park":[-160,-160],
  'St Patrick':[-160,-80],'Osgoode':[-160,0],'St Andrew':[-160,80],'Union':[-80,168],'King':[0,80],'Queen':[0,0],'Dundas':[0,-80],'College':[0,-160],
  'Wellesley':[0,-240],'Bloor-Yonge':[0,-320],'Rosedale':[0,-370],'Summerhill':[0,-430],'St Clair':[0,-480],
  'Dufferin':[-480,-320],'Ossington':[-400,-320],'Bathurst':[-320,-320],'Bay':[-80,-320],'Sherbourne':[240,-320],'Castle Frank':[360,-320],'Broadview':[480,-320],'Chester':[520,-320],'Pape':[560,-320]};
// The lines out to the suburbs: Line 1 up Yonge to Finch and up the west side to Downsview Park, Line 2 out to Kipling and Victoria Park, and Line 4 along Sheppard.
// Every new station and its street entrance, in one place: [name, station x, z, entrance x, z, the way its open end faces (n/s/e/w), the corner it's at].
// The entrances are stair heads on the sidewalk (out past the city, 10.8 m from the middle of the road); nothing else may be built on them.
const HX_SUBWAY=[
  ['Davisville',0,-560, 9,-576,'n','Yonge St & Davisville Ave'],['Eglinton',0,-640, 9,-656,'n','Yonge St & Eglinton Ave'],['Lawrence',0,-720, 9,-736,'n','Yonge St & Lawrence Ave'],
  ['York Mills',0,-1000, -10.8,-1015,'s','Yonge St & York Mills Rd'],['Sheppard-Yonge',0,-1120, 10.8,-1141,'s','Yonge St & Sheppard Ave'],
  ['North York Centre',0,-1280, -10.8,-1280,'s','Yonge St & Park Home Ave'],['Finch',0,-1440, 10.8,-1461,'s','Yonge St & Finch Ave'],
  ['Eglinton West',-240,-640, -231,-656,'n','Spadina Ave & Eglinton Ave'],['Lawrence West',-240,-720, -231,-704,'s','Spadina Ave & Lawrence Ave'],
  ['Yorkdale',-480,-960, -469.2,-972,'s','Dufferin St & Yorkdale Rd'],['Sheppard West',-480,-1120, -490.8,-1104,'s','Dufferin St & Sheppard Ave'],['Downsview Park',-640,-1120, -649,-1130.8,'e','Sheppard Ave & Downsview Park'],
  ['Lansdowne',-560,-320, -576,-311,'w','Lansdowne Ave & Bloor St'],['Dundas West',-640,-320, -656,-311,'w','Roncesvalles Ave & Bloor St'],['High Park',-720,-320, -736,-311,'w','Parkside Dr & Bloor St'],
  ['Keele',-800,-320, -784,-311,'e','Keele St & Bloor St'],['Islington',-1080,-320, -1080,-330.8,'e','Bloor St W & Islington Ave'],['Kipling',-1200,-320, -1225,-330.8,'e','Bloor St W & Kipling Ave'],
  ['Donlands',640,-320, 656,-311,'e','Jones Ave & Danforth Ave'],['Greenwood',720,-320, 736,-311,'e','Greenwood Ave & Danforth Ave'],['Coxwell',800,-320, 816,-311,'e','Coxwell Ave & Danforth Ave'],
  ['Main Street',880,-320, 896,-330.8,'w','Danforth Ave & Main St'],['Victoria Park',960,-320, 985,-330.8,'w','Danforth Ave & Victoria Park Ave'],
  ['Bayview',400,-1120, 425,-1130.8,'w','Sheppard Ave & Bayview Ave'],['Bessarion',520,-1120, 520,-1109.2,'e','Sheppard Ave & Bessarion Rd'],['Leslie',640,-1120, 665,-1109.2,'w','Sheppard Ave & Leslie St'],
  ['Don Mills',800,-1120, 800,-1130.8,'w','Sheppard Ave & Don Mills Rd']];
for(const e of HX_SUBWAY) TTC_STN[e[0]]=[e[1],e[2]];
const TTC_LDEF=[
  {id:1,name:'Line 1 Yonge-University',short:'Line 1',color:TTCC.l1,names:['Downsview Park','Sheppard West','Yorkdale','Lawrence West','Eglinton West','St Clair West','Dupont','Spadina','St George','Museum',"Queen's Park",'St Patrick','Osgoode','St Andrew','Union','King','Queen','Dundas','College','Wellesley','Bloor-Yonge','Rosedale','Summerhill','St Clair','Davisville','Eglinton','Lawrence','York Mills','Sheppard-Yonge','North York Centre','Finch']},
  {id:2,name:'Line 2 Bloor-Danforth',short:'Line 2',color:TTCC.l2,names:['Kipling','Islington','Keele','High Park','Dundas West','Lansdowne','Dufferin','Ossington','Bathurst','Spadina','St George','Bay','Bloor-Yonge','Sherbourne','Castle Frank','Broadview','Chester','Pape','Donlands','Greenwood','Coxwell','Main Street','Victoria Park']},
  {id:4,name:'Line 4 Sheppard',short:'Line 4',color:TTCC.l4,names:['Sheppard-Yonge','Bayview','Bessarion','Leslie','Don Mills']}];
const TTC_TILE=['#e9d98f','#a9c9d8','#d8b4a0','#b9d3a6','#e3c7d6','#cfc4e8','#f0c98a','#9fd0c7','#e6a99a','#c8d0d8','#d9e2a1','#b7c4e6'];
{ const byName={};
  for(const nm in TTC_STN){ const [x,z]=TTC_STN[nm]; const s={name:nm,x,z,lines:[],idx:{},tile:TTC_TILE[TTC.stations.length%TTC_TILE.length]}; byName[nm]=s; TTC.stations.push(s); }
  for(const L of TTC_LDEF){ L.st=L.names.map((nm,i)=>{ const s=byName[nm]; s.lines.push(L); s.idx[L.id]=i; return s; }); L.up='To '+L.names[L.names.length-1]; L.down='To '+L.names[0]; TTC.lines.push(L); }
  TTC.stByName=byName;
}
const SUBT={H:90,SEG:22,DW:8,C:30,OFF:[0,47]}; // headway, between stations, dwell; a trip leaves each terminus every 90 s
// each stop is the dwell and the run to the next station: SEG for the city's short hops, longer where the stations are far apart (out in the suburbs).
// L.cu[0][k]: seconds from the first station to the k-th going up the line; L.cu[1][k]: the same coming back down from the far end
const subHop=(a,b)=>SUBT.DW+SUBT.SEG+Math.max(0,hyp(b.x-a.x,b.z-a.z)-80)*.06;
for(const L of TTC.lines){ const S=L.st, n=S.length; L.cu=[[0],[0]]; for(let k=1;k<n;k++){ L.cu[0].push(L.cu[0][k-1]+subHop(S[k-1],S[k])); L.cu[1].push(L.cu[1][k-1]+subHop(S[n-k],S[n-1-k])); } }
const subBase=(L,i,dir)=>{ const n=L.st.length, id=dir>0?i:n-1-i; return SUBT.OFF[dir>0?0:1]+L.cu[dir>0?0:1][id]; };
function subNext(L,i,dir,t){ const b=subBase(L,i,dir); return b+Math.ceil((t-b)/SUBT.H)*SUBT.H; }   // next arrival at or after t
const subEnds=(L,i,dir)=>dir>0?i===L.st.length-1:i===0;                                              // trains terminate here
// ---- street entrances: a glass stair-head with a lit SUBWAY pylon, tucked on a sidewalk near each station ----
{ const signTex=canvasTex(128,128,(x)=>{ x.fillStyle='#f4f1ea'; x.fillRect(0,0,128,128); x.fillStyle=TTCC.red; x.beginPath(); x.arc(64,54,40,0,TAU); x.fill();
      x.fillStyle='#fff'; x.font='800 22px Archivo, sans-serif'; x.textAlign='center'; x.fillText('TTC',64,62); x.fillStyle='#15161a'; x.font='800 17px Archivo, sans-serif'; x.fillText('SUBWAY',64,116); });
  const frameG=ttcGeo([[tbx(1.9,.1,4.4,0,2.6,0),'#2f3238'],[tbx(.1,2.6,.1,-.9,1.3,-2.15),'#2f3238'],[tbx(.1,2.6,.1,.9,1.3,-2.15),'#2f3238'],[tbx(.1,2.6,.1,-.9,1.3,2.15),'#2f3238'],[tbx(.1,2.6,.1,.9,1.3,2.15),'#2f3238'],
      
      [tbx(.14,3.6,.14,0,1.8,-2.55),'#2f3238'],[tbx(.08,.08,4.2,-.86,1.1,0),'#9aa0a6'],[tbx(.08,.08,4.2,.86,1.1,0),'#9aa0a6']]);
  const glassG=mergeGeos([tbx(.03,1.05,4.2,-.88,.55,0),tbx(.03,1.05,4.2,.88,.55,0),tbx(1.7,1.05,.03,0,.55,-2.15),tbx(1.9,.04,4.4,0,2.66,0)]);
  const signG=new THREE.BoxGeometry(.95,.95,.22).translate(0,3.95,-2.55);
  const list=[], taken=[], HXF={n:[0,-1],s:[0,1],e:[1,0],w:[-1,0]};
  for(const s of TTC.stations){
    const ni=Math.round(s.x/CELL), nj=Math.round(s.z/CELL), nx=ni*CELL, nz=nj*CELL; let best=null, bd=1e9;
    const hxe=HX_SUBWAY.find(e=>e[0]===s.name); // the new stations stand where the list says (the search below is the fallback, in the city, if something's in the way)
    if(hxe){ const fr=HXF[hxe[5]], ax=fr[0]?1:0, out=hxe[3]<CITYB.x0||hxe[3]>CITYB.x1||hxe[4]<CITYB.z0;
      if(out||ttcClear(hxe[3],hxe[4],ax?2.4:1.1,ax?1.1:2.4,taken.concat(TTC.stops.map(q=>({x:q.x,z:q.z,r:1.4}))))){ best={x:hxe[3],z:hxe[4],ax,rot:ax?fr[0]*Math.PI/2:(fr[1]>0?0:Math.PI),front:fr}; bd=0; } }
    if(!best)
    for(const a of [16,20,26,32,38,46,54,62]) for(const sx of [-1,1]) for(const sz of [-1,1]) for(const ax of [0,1]){
      const x=ax?nx+sx*a:nx+sx*9.0, z=ax?nz+sz*9.0:nz+sz*a; if(z>238||x<BXMIN+4||x>BXMAX-4) continue;
      const hx=ax?2.4:1.1, hz=ax?1.1:2.4; if(!ttcClear(x,z,hx,hz,taken.concat(TTC.stops.map(q=>({x:q.x,z:q.z,r:1.4}))))) continue;
      const d=hyp(x-s.x,z-s.z); if(d<bd){ bd=d; best={x,z,ax,rot:ax?sx*Math.PI/2:(sz>0?0:Math.PI),front:ax?[sx,0]:[0,sz]}; } }  // open end faces away from the corner
    if(!best) best={x:nx+10.6,z:nz+16,ax:0,rot:0,front:[0,1]};
    s.ent=best; taken.push({x:best.x,z:best.z,r:3}); list.push(best);
    twKioskWalls(best);
    // where you stand to go down (and come up): just past the open end
    s.door={x:best.x+best.front[0]*3.3,z:best.z+best.front[1]*3.3,h:Math.atan2(best.front[0],best.front[1])};
    s.street=hxe?hxe[6]:nsName(ni)+' & '+ewName(nj,nx);
  }
  const m4=new THREE.Matrix4(), q=new THREE.Quaternion(), e=new THREE.Euler(), one=new THREE.Vector3(1,1,1), p=new THREE.Vector3();
  const inst=(geo,mat)=>{ const im=new THREE.InstancedMesh(geo,mat,list.length); list.forEach((o,k)=>{ q.setFromEuler(e.set(0,o.rot,0)); m4.compose(p.set(o.x,0,o.z),q,one); im.setMatrixAt(k,m4); }); im.frustumCulled=false; scene.add(im); return im; };
  inst(frameG,ttcMat()); inst(glassG,new THREE.MeshPhongMaterial({color:'#a9cfe0',transparent:true,opacity:.3,shininess:90,depthWrite:false})); inst(signG,new THREE.MeshBasicMaterial({map:signTex}));
}
// out past the city the ground is plain geometry, not a painted tile: these are the stairwells there, to leave out of the grass and the sidewalks (14-subway-walk.js, 48-highways.js)
const HXHOLE=[]; for(const s of TTC.stations){ const b=s.ent; if(b.x>=CITYB.x0&&b.x<=CITYB.x1&&b.z>=CITYB.z0) continue; const c=Math.cos(b.rot), sn=Math.sin(b.rot); let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;
  for(const xl of [-.86,.86]) for(const zl of [-2.16,1.9]){ const x=b.x+xl*c+zl*sn, z=b.z-xl*sn+zl*c; x0=Math.min(x0,x); x1=Math.max(x1,x); z0=Math.min(z0,z); z1=Math.max(z1,z); }
  HXHOLE.push([x0,z0,x1,z1]); }
function hxCut(x0,z0,x1,z1){ // a rectangle of ground less the stairwells in it, as rectangles: [[x0,z0,x1,z1], ...]
  const H=HXHOLE.filter(h=>h[2]>x0&&h[0]<x1&&h[3]>z0&&h[1]<z1); if(!H.length) return [[x0,z0,x1,z1]];
  const zs=[z0,z1]; for(const h of H) zs.push(Math.max(z0,h[1]),Math.min(z1,h[3])); zs.sort((a,b)=>a-b); const out=[];
  for(let k=0;k+1<zs.length;k++){ const a=zs[k], b=zs[k+1]; if(b-a<1e-3) continue; const m=(a+b)/2; let x=x0;
    for(const h of H.filter(h=>h[1]<m&&h[3]>m).sort((p,q)=>p[0]-q[0])){ if(h[0]>x) out.push([x,a,Math.min(h[0],x1),b]); x=Math.max(x,h[2]); }
    if(x<x1) out.push([x,a,x1,b]); }
  return out; }

// ---------------- underground: one station hall, relabelled for wherever you are ----------------
// Far south of the map and 60 m down, so nothing from the city can wander in. Track 'N' (z 2591.9) runs toward the end of the
// line (index up, trains move +x); track 'S' (z 2608.1) runs back toward the start (trains move -x). Platform floor: y -60.
const HALL={yP:-60,yB:-61.2,yC:-53,zN:2591.9,zS:2608.1,cz:2600};
const ttcCan=(w,h)=>{ const c=document.createElement('canvas'); c.width=w; c.height=h; return c; };
const HC={wall:ttcCan(1024,256),tube:ttcCan(1024,256),dirN:ttcCan(512,96),dirS:ttcCan(512,96),board:ttcCan(512,160),exitE:ttcCan(512,96),name:ttcCan(512,128),xfer:ttcCan(512,96)};
const HT={}; for(const k in HC){ HT[k]=new THREE.CanvasTexture(HC[k]); HT[k].anisotropy=4; }
HT.wall.wrapS=THREE.RepeatWrapping; HT.wall.repeat.set(4.5,1); HT.tube.wrapS=THREE.RepeatWrapping; HT.tube.repeat.set(16,1);
function ttcWall(c,name,tile){ // classic subway wall: coloured tiles with the station name set into them
  const x=c.getContext('2d'), w=c.width, h=c.height; x.fillStyle=tile; x.fillRect(0,0,w,h);
  x.fillStyle='rgba(0,0,0,.05)'; for(let i=0;i<w;i+=32) for(let j=0;j<h;j+=32) if(((i+j)>>5)&1) x.fillRect(i,j,32,32);
  x.strokeStyle='rgba(0,0,0,.14)'; x.lineWidth=2; x.beginPath(); for(let i=0;i<=w;i+=32){ x.moveTo(i,0); x.lineTo(i,h); } for(let j=0;j<=h;j+=32){ x.moveTo(0,j); x.lineTo(w,j); } x.stroke();
  x.fillStyle='rgba(255,255,255,.55)'; x.fillRect(0,84,w,92); x.fillStyle='#1b1b1d'; x.font='800 60px Archivo, sans-serif'; x.textAlign='center';
  const t=name.toUpperCase(); x.fillText(t,w/4,150,w/2-40); x.fillText(t,3*w/4,150,w/2-40);
}
function ttcSign(c,text,bg,fg,size){ const x=c.getContext('2d'); x.fillStyle=bg; x.fillRect(0,0,c.width,c.height); x.fillStyle=fg; x.font=`800 ${size||40}px Archivo, sans-serif`; x.textAlign='center'; x.textBaseline='middle'; x.fillText(text,c.width/2,c.height/2+2,c.width-24); }
const HALLG=new THREE.Group(); HALLG.visible=false; scene.add(HALLG);
{ const plane=(w,h,mat,x,y,z,ry,rx)=>{ const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),mat); m.position.set(x,y,z); m.rotation.set(rx||0,ry||0,0); HALLG.add(m); return m; };
  const tileTex=canvasTex(128,128,(x)=>{ x.fillStyle='#cfc9bd'; x.fillRect(0,0,128,128); x.fillStyle='#bdb6a9'; x.fillRect(0,0,128,3); x.fillRect(0,0,3,128); x.fillRect(0,62,128,3); x.fillRect(62,0,3,128); });
  tileTex.wrapS=tileTex.wrapT=THREE.RepeatWrapping; tileTex.repeat.set(35,3.25);
  const B=c=>ttcBasic({color:c}), wallM=ttcBasic({map:HT.wall});
  plane(140,13,ttcBasic({map:tileTex}),0,HALL.yP,HALL.cz,0,-Math.PI/2);
  plane(140,1.2,B('#8a857b'),0,-60.6,2593.5,Math.PI); plane(140,1.2,B('#8a857b'),0,-60.6,2606.5,0);
  plane(140,.55,B('#f2c230'),0,-59.99,2593.85,0,-Math.PI/2); plane(140,.55,B('#f2c230'),0,-59.99,2606.15,0,-Math.PI/2);
  plane(140,9.5,B('#2b2927'),0,HALL.yB,2588.75,0,-Math.PI/2); plane(140,9.5,B('#2b2927'),0,HALL.yB,2611.25,0,-Math.PI/2);
  plane(140,8.2,wallM,0,-57.1,2584,0); plane(140,8.2,wallM,0,-57.1,2616,Math.PI);
  plane(138.75,32,B('#3b3e43'),-.625,HALL.yC,HALL.cz,0,Math.PI/2); plane(1.25,14.7,B('#3b3e43'),69.375,HALL.yC,2591.35,0,Math.PI/2); plane(1.25,14.7,B('#3b3e43'),69.375,HALL.yC,2608.65,0,Math.PI/2);
  for(const sx of [-1,1]){ const ry=-sx*Math.PI/2, x=sx*70, cm=B('#8f8a80');
    plane(9.5,3.4,cm,x,-54.7,2588.75,ry); plane(9.5,3.4,cm,x,-54.7,2611.25,ry);
    for(const z of [2588.75,2611.25]){ const t=new THREE.Mesh(new THREE.BoxGeometry(180,4.8,9.5),new THREE.MeshBasicMaterial({color:'#0d0e0f',side:THREE.BackSide,fog:false})); t.position.set(sx*160,-58.8,z); HALLG.add(t); } }
  const props=[];
  for(let x=-54;x<=54;x+=12) props.push([tbx(.9,7,.9,x,-56.5,2600),'#c4bcae']);
  for(const x of [-36,-12,12,36]){ props.push([tbx(3,.12,.55,x,-59.55,2600),'#7a5230'],[tbx(.12,.4,.45,x-1.3,-59.8,2600),'#3a3d44'],[tbx(.12,.4,.45,x+1.3,-59.8,2600),'#3a3d44']); }
  props.push([tbx(.3,8.4,13.3,-60.15,-57.1,2600),'#8f8a80'],[tbx(.3,8.4,5.45,60.15,-57.1,2596.075),'#8f8a80'],[tbx(.3,8.4,5.45,60.15,-57.1,2603.925),'#8f8a80'],[tbx(.3,4,2.5,60.15,-55,2600),'#8f8a80']);
  const pm=new THREE.Mesh(ttcGeo(props),ttcMat()); HALLG.add(pm);
  const lights=new THREE.Mesh(mergeGeos([tbx(128,.06,.35,0,-53.05,2596.5),tbx(128,.06,.35,0,-53.05,2603.5),tbx(128,.06,.3,0,-53.05,2589.5),tbx(128,.06,.3,0,-53.05,2610.5)]),B('#fff8e6')); HALLG.add(lights);
  // signs: direction plates on the columns, the arrival board, the station name, the exits, the transfer point
  const dN=new THREE.MeshBasicMaterial({map:HT.dirN,fog:false}), dS=new THREE.MeshBasicMaterial({map:HT.dirS,fog:false});
  for(const x of [-42,-18,18,42]){ plane(1.9,.36,dN,x,-57.4,2599.53,Math.PI); plane(1.9,.36,dS,x,-57.4,2600.47,0); }
  const bm=new THREE.MeshBasicMaterial({map:HT.board,fog:false}), nm=new THREE.MeshBasicMaterial({map:HT.name,fog:false}), em=new THREE.MeshBasicMaterial({map:HT.exitE,fog:false});
  for(const sx of [-1,1]){ plane(3.4,1.06,bm,sx*.04,-54.8,2600,sx*Math.PI/2); plane(3.2,.8,nm,-30+sx*.04,-55,2600,sx*Math.PI/2); plane(3.2,.8,nm,30+sx*.04,-55,2600,sx*Math.PI/2);
    if(sx>0) plane(3.6,.68,em,59.96,-55.6,2600,-Math.PI/2); }
  for(const x of [-54,-30,-6,6,30,54]) HALLG.add(Object.assign(new THREE.Mesh(tbx(.04,1.4,.04,x,-53.7,2600),B('#222')),{}));
  HALL.xfer=new THREE.Group(); HALLG.add(HALL.xfer);
  const ring=new THREE.Mesh(new THREE.RingGeometry(.9,1.25,28),B('#f2c230')); ring.rotation.x=-Math.PI/2; ring.position.set(0,-59.97,2600); HALL.xfer.add(ring);
  const xm=new THREE.MeshBasicMaterial({map:HT.xfer,fog:false}); for(const sx of [-1,1]){ const m=new THREE.Mesh(new THREE.PlaneGeometry(3.4,.64),xm); m.position.set(sx*.04,-55.75,2600); m.rotation.y=sx*Math.PI/2; HALL.xfer.add(m); }
  for(let x=-60;x<=60;x+=20) addCollider(x-10,x+10,2582.8,2584,-46);
  for(let x=-60;x<=60;x+=20) addCollider(x-10,x+10,2616,2617.2,-46);
  addCollider(-71.2,-70,2584,2616,-46);
  const pl=new THREE.PointLight(0xfff0dc,1.5,170,1); pl.position.set(0,-55.4,2620); scene.add(pl);
}
// ---- a six-car train (instanced cars); one for each track ----
const TTCT={};
{ const car=col=>ttcGeo([[tbx(15.4,3,3,0,2.45,0),'#c3c7cc'],[tbx(14.8,.7,2.7,0,.6,0),'#2b2c2e'],[tbx(15.42,.32,3.02,0,1.45,0),col],[tbx(15,.3,2.5,0,4.05,0),'#8e9399'],
      [tbx(.05,1.25,2.3,7.72,3,0),'#1a1c1f'],[tbx(.05,1.25,2.3,-7.72,3,0),'#1a1c1f'],
      ...[-5,0,5].flatMap(x=>[[tbx(1.5,2.15,.02,x,2.05,1.512),'#dfe7ef'],[tbx(1.5,2.15,.02,x,2.05,-1.512),'#dfe7ef']])]);
  TTCT.body={1:car(TTCC.l1),2:car(TTCC.l2),4:car(TTCC.l4)};
  TTCT.win=mergeGeos([tbx(13.9,.85,3.04,0,2.95,0)]);
  TTCT.doorP=ttcGeo([-5,0,5].map(x=>[tbx(1.46,2.1,.05,x,2.05,1.56),'#6b7077'])); TTCT.doorN=ttcGeo([-5,0,5].map(x=>[tbx(1.46,2.1,.05,x,2.05,-1.56),'#6b7077']));
  TTCT.mat=ttcMat({fog:false}); TTCT.winMat=ttcBasic({color:'#dfeaf5'});
  const m4=new THREE.Matrix4();
  const mk=(z,openSide)=>{ const g=new THREE.Group(), im=(geo,mat)=>{ const m=new THREE.InstancedMesh(geo,mat,6); for(let k=0;k<6;k++){ m4.makeTranslation((k-2.5)*15.65,0,0); m.setMatrixAt(k,m4); } m.frustumCulled=false; g.add(m); return m; };
    const t={g,body:im(TTCT.body[1],TTCT.mat),win:im(TTCT.win,TTCT.winMat),dp:im(TTCT.doorP,TTCT.mat),dn:im(TTCT.doorN,TTCT.mat),open:openSide,x:0};
    g.position.set(0,HALL.yB,z); HALLG.add(g); return t; };
  TTCT.N=mk(HALL.zN,'dp'); TTCT.S=mk(HALL.zS,'dn');
}
function ttcRelabel(L,i){ // dress the hall for station i of line L
  const s=L.st[i]; TTC.plat={L,i,s};
  ttcWall(HC.wall,s.name,s.tile); HT.wall.needsUpdate=true;
  const n=L.st.length, upEnds=i===n-1, dnEnds=i===0;
  ttcSign(HC.dirN,upEnds?'Trains terminate here':'◀  '+L.up,'#f4f1ea','#15161a',36); ttcSign(HC.dirS,dnEnds?'Trains terminate here':'◀  '+L.down,'#f4f1ea','#15161a',36);
  { const x=HC.name.getContext('2d'); x.fillStyle='#15161a'; x.fillRect(0,0,512,128); x.fillStyle=L.color; x.beginPath(); x.arc(64,64,34,0,TAU); x.fill();
    x.fillStyle=L.id===1?'#15161a':'#fff'; x.font='800 40px Archivo, sans-serif'; x.textAlign='center'; x.fillText(L.id,64,79);
    x.fillStyle='#fff'; x.font='800 52px Archivo, sans-serif'; x.textAlign='left'; x.fillText(s.name.toUpperCase(),118,84,380); }
  ttcSign(HC.exitE,'EXIT  ▲  '+s.street,'#15161a','#ffc23d',34);
  const other=s.lines.find(o=>o!==L); HALL.xfer.visible=!!other; if(other) ttcSign(HC.xfer,'TRANSFER  ·  '+other.name,other.color,other.id===1?'#15161a':'#fff',30);
  for(const k of ['dirN','dirS','name','exitE','xfer']) HT[k].needsUpdate=true;
  for(const T of [TTCT.N,TTCT.S]) T.body.geometry=TTCT.body[L.id];
  TTC.boardT=-1; ttcBoard();
}
const ttcFmt=s=>s<30?'Due':Math.max(1,Math.round(s/60))+' min';
function ttcBoard(){ // the arrival board: next two trains each way
  if(!TTC.plat) return; const {L,i}=TTC.plat, x=HC.board.getContext('2d'); x.fillStyle='#0b0b0c'; x.fillRect(0,0,512,160);
  x.font='800 30px Archivo, sans-serif'; x.textBaseline='middle';
  [[1,L.up],[-1,L.down]].forEach(([d,lab],k)=>{ const y=44+k*72; x.textAlign='left'; x.fillStyle='#ffb020'; x.fillText(lab,18,y,300);
    x.textAlign='right'; if(subEnds(L,i,d)){ x.fillStyle='#8a8a8a'; x.fillText('—',494,y); return; }
    const a=subNext(L,i,d,time-SUBT.DW); x.fillStyle='#ffb020'; x.fillText(ttcFmt(a-time)+'  ·  '+ttcFmt(a+SUBT.H-time),494,y,190); });
  HT.board.needsUpdate=true;
}
function ttcPlatTrain(d,o){ // where the train on this track is, and whether its doors are open (written into o)
  const L=TTC.plat.L, i=TTC.plat.i, b=subBase(L,i,d), k=Math.round((time-b-SUBT.DW/2)/SUBT.H), arr=b+k*SUBT.H, t=time;
  o.arr=arr; o.k=k; o.open=0; o.x=null;
  if(t<arr-7||t>arr+SUBT.DW+7) return o;
  if(t<arr){ const q=(arr-t)/7; o.x=-d*170*q*q; } else if(t<=arr+SUBT.DW){ o.x=0; o.open=clamp(Math.min(t-arr-.5,arr+SUBT.DW-.5-t)/.6,0,1); } else { const q=(t-arr-SUBT.DW)/7; o.x=d*190*q*q; }
  return o;
}
TTCT.N.state={x:null,open:0,arr:0,k:0}; TTCT.S.state={x:null,open:0,arr:0,k:0};
function ttcHallUpdate(){
  for(let n=0;n<2;n++){ const d=n?-1:1, T=n?TTCT.S:TTCT.N, s=ttcPlatTrain(d,T.state);
    T.g.visible=s.x!==null&&Math.abs(s.x)<260; if(!T.g.visible){ T.was=false; continue; } T.g.position.x=s.x; T[T.open].position.x=s.open*1.45;
    if(s.open>0&&!T.was){ T.was=true; ttcSnd('doors',s.x,T.g.position.z); } if(s.open<=0) T.was=false;
    const dt0=time-s.arr; if(T.k!==s.k){ T.k=s.k; T.ev=0; }
    if(T.ev===0&&dt0>-6.5&&dt0<0){ T.ev=1; ttcSnd('train_arrive',s.x,T.g.position.z); }
    if(T.ev<=1&&dt0>SUBT.DW-1.7&&dt0<SUBT.DW){ T.ev=2; ttcSnd('door_chime',0,T.g.position.z); }
    if(T.ev<=2&&dt0>SUBT.DW&&dt0<SUBT.DW+3){ T.ev=3; ttcSnd('train_depart',s.x,T.g.position.z); } }
  if(time-(TTC.boardT||0)>.5||time<TTC.boardT){ TTC.boardT=time; ttcBoard(); }
}

// ---------------- riding the subway: one car interior and a tunnel that slides past the windows ----------------
const RIDEZ=2640;
const RIDEG=new THREE.Group(); RIDEG.visible=false; scene.add(RIDEG);
const tunnelTex=canvasTex(512,128,(x)=>{ x.fillStyle='#1a1b1d'; x.fillRect(0,0,512,128); x.fillStyle='#232427'; for(let k=0;k<8;k++) x.fillRect(0,20+k*12,512,3);
  x.fillStyle='#0e0e0f'; x.fillRect(0,100,512,28); x.fillStyle='#ffe2a6'; x.fillRect(250,36,14,8); x.fillStyle='rgba(255,226,166,.25)'; x.fillRect(236,28,42,24); },true);
tunnelTex.repeat.set(40,1);
const RIDEM={wall:ttcBasic({map:tunnelTex})};
{ const side=(z,flip)=>{ const g=new THREE.PlaneGeometry(400,6); if(flip){ g.rotateY(Math.PI); const uv=g.attributes.uv; for(let k=0;k<uv.count;k++) uv.setX(k,1-uv.getX(k)); }
    const m=new THREE.Mesh(g,RIDEM.wall); m.position.set(0,-58.4,z); RIDEG.add(m); };
  side(RIDEZ-4.5,false);
  for(const y of [-61.4]){ const m=new THREE.Mesh(new THREE.PlaneGeometry(400,9),ttcBasic({color:'#121314'})); m.position.set(0,y,RIDEZ); m.rotation.x=y<-58?-Math.PI/2:Math.PI/2; RIDEG.add(m); }
  const Z=RIDEZ, P2=[];
  P2.push([tbx(16,.1,2.9,0,-60.25,Z),'#5b5e63'],[tbx(16,.1,2.9,0,-57.5,Z),'#e9ecef'],[tbx(16,1,.06,0,-59.7,Z-1.45),'#d5d9de'],[tbx(16,1,.06,0,-59.7,Z+1.45),'#d5d9de'],
    [tbx(16,.65,.06,0,-57.85,Z-1.45),'#d5d9de'],[tbx(16,.65,.06,0,-57.85,Z+1.45),'#d5d9de'],[tbx(14,.45,.5,0,-59.97,Z-1.15),'#2e4a6b'],[tbx(14,.45,.5,0,-59.97,Z+1.15),'#2e4a6b'],
    [tbx(14,.5,.1,0,-59.45,Z-1.38),'#2e4a6b'],[tbx(14,.5,.1,0,-59.45,Z+1.38),'#2e4a6b'],[tbx(.06,2.75,2.9,8,-58.85,Z),'#c9cdd2'],[tbx(.06,2.75,2.9,-8,-58.85,Z),'#c9cdd2'],
    [tbx(.07,1.2,.8,7.98,-58.6,Z),'#1d232b'],[tbx(.07,1.2,.8,-7.98,-58.6,Z),'#1d232b'],[tbx(15,.12,.03,0,-57.45,Z-1.41),'#ffc425'],[tbx(15,.12,.03,0,-57.45,Z+1.41),'#ffc425']);
  for(let x=-7;x<=7;x+=2) for(const sz of [-1,1]) P2.push([tbx(.25,.9,.07,x,-58.75,Z+sz*1.45),'#b8bdc3']);
  for(let x=-4.5;x<=4.5;x+=3) for(const sz of [-1,1]) P2.push([new THREE.CylinderGeometry(.03,.03,2.7,6).translate(x,-58.9,Z+sz*.55),'#f2c230']);
  for(const sz of [-1,1]) P2.push([new THREE.CylinderGeometry(.025,.025,15,6).rotateZ(Math.PI/2).translate(0,-57.75,Z+sz*.55),'#d8dadd']);
  RIDEG.old=[]; { const a=RIDEG.add; RIDEG.add=function(m){ RIDEG.old.push(m); return a.call(this,m); }; RIDEG.plain=()=>{ delete RIDEG.add; }; } // the plain train car (put away when the detailed one is on)
  RIDEG.add(new THREE.Mesh(ttcGeo(P2),ttcBasic({vertexColors:true})));
  RIDEG.add(new THREE.Mesh(mergeGeos([tbx(14,.04,.3,0,-57.56,Z-.6),tbx(14,.04,.3,0,-57.56,Z+.6)]),ttcBasic({color:'#ffffff'})));
  RIDEG.add(new THREE.Mesh(mergeGeos([tbx(16,.9,.02,0,-58.75,Z-1.47),tbx(16,.9,.02,0,-58.75,Z+1.47)]),new THREE.MeshBasicMaterial({color:'#9fb7c9',transparent:true,opacity:.16,depthWrite:false,fog:false})));
  RIDEG.plain();
  const sit=(x,sz,shirt,pants,skin)=>{ const p=makePerson(shirt,pants,skin); p.g.position.set(x,-60.55,Z+sz*1.08); p.g.rotation.y=sz<0?0:Math.PI; p.L.rotation.x=p.R.rotation.x=-Math.PI/2; RIDEG.add(p.g); };
  sit(-3,-1,'#3fb5a3','#2b3440','#c68642'); sit(3,-1,'#222','#4a5a7a','#f1c27d'); sit(-2.6,1,'#e85d75','#1d1d1d','#8d5524'); sit(6.2,1,'#f2b134','#3b3b3b','#5c3a21'); sit(6,-1,'#6c7ae0','#6b5a45','#ffdbac');
  const st=makePerson('#ececec','#2b3440','#e0ac69'); st.g.position.set(3,-60.2,Z+.2); st.g.rotation.y=-Math.PI/2; st.AR.rotation.x=-2.6; RIDEG.add(st.g);
}

// ---------------- the island ferry: mainland docks <-> Centre Island, double-ended (it never turns round) ----------------
const FERP=[[-80,287],[-52,287],[-48,321],[-20,321]], FERC={cyc:84,dock:20,sail:22};
TTC.ferry={box:{minx:0,maxx:0,minz:0,maxz:0},x:-80,z:287,phi:0}; trams.push(TTC.ferry);
function ferState(){ const c=((time%FERC.cyc)+FERC.cyc)%FERC.cyc;
  if(c<20) return {u:0,dock:0,left:20-c}; if(c<42) return {u:(c-20)/22,dock:-1,eta:42-c}; if(c<62) return {u:1,dock:1,left:62-c}; return {u:1-(c-62)/22,dock:-1,eta:84-c}; }
function ferUpdate(){
  const f=TTC.ferry, s=ferState(), u=s.u*s.u*(3-2*s.u), a=1-u, [p0,p1,p2,p3]=FERP;
  f.x=a*a*a*p0[0]+3*a*a*u*p1[0]+3*a*u*u*p2[0]+u*u*u*p3[0]; f.z=a*a*a*p0[1]+3*a*a*u*p1[1]+3*a*u*u*p2[1]+u*u*u*p3[1];
  { const sm=t=>{ t=clamp(t,0,1); return t*t*(3-2*t); }; f.z+=-5.8*(1-sm(s.u/.18))+4.6*sm((s.u-.82)/.18); } // pull in flush at each dock
  const tx=3*a*a*(p1[0]-p0[0])+6*a*u*(p2[0]-p1[0])+3*u*u*(p3[0]-p2[0]), tz=3*a*a*(p1[1]-p0[1])+6*a*u*(p2[1]-p1[1])+3*u*u*(p3[1]-p2[1]);
  f.phi=Math.atan2(-tz,tx); f.s=s; FERRY.position.x=f.x; FERRY.position.z=f.z; FERRY.rotation.y=f.phi;
  const c=Math.abs(Math.cos(f.phi)), sn=Math.abs(Math.sin(f.phi)), hx=17*c+5*sn, hz=17*sn+5*c, b=f.box; b.minx=f.x-hx; b.maxx=f.x+hx; b.minz=f.z-hz; b.maxz=f.z+hz;
}
const ferDeck=()=>{ const f=TTC.ferry, c=Math.cos(f.phi), s=Math.sin(f.phi); return {x:f.x+15*c,z:f.z-15*s,h:Math.atan2(c,-s)}; };

// ---------------- updateTrams: every streetcar and bus, plus the ferry (runs on the title screen too) ----------------
function updateTrams(dt){
  for(const v of TTC.veh) ttcStep(v,dt);
  ferUpdate();
  TTCMAT.win.color.copy(TTCMAT.day).lerp(TTCMAT.night,clamp(NIGHT*1.1,0,1)*.9);
  const hl=NIGHT>.3; for(const v of TTC.veh) if(v.hl.visible!==hl) v.hl.visible=hl;
}

// ---------------- fares: $3.35, and a transfer that's good for two game hours ----------------
const ttcHour=()=>CLOCK.day*24+CLOCK.h;
const ttcFareTxt=()=>ttcHour()<TTC.fareUntil?'transfer':'$3.35';
function ttcPay(what){
  const h=ttcHour();
  if(h<TTC.fareUntil){ toast('Transfer accepted'+(what?' · '+what:''),'green'); return true; }
  if(P.cash<TTC_FARE){ blip(220,.12,'square',.08); toast("The fare's $3.35. You're short.",'red'); return false; }
  P.cash=Math.round((P.cash-TTC_FARE)*100)/100; TTC.fareUntil=h+2; blip(988,.07,'sine',.12);
  toast('Fare $3.35'+(what?' · '+what:'')+' · transfers free for 2 hours','gold'); return true;
}
for(const L of TTC.lines){ L.upName=L.names[L.names.length-1]; L.downName=L.names[0]; }
const ttcXferTxt=(s,L)=>{ const o=s.lines.find(x=>x!==L); return o?' Change here for '+o.name+'.':''; };
const ttcMin=s=>Math.floor(s/60);                 // real minutes; 0 reads "Due"
const ttcMinTxt=m=>m<=0?'Due':m+' min';
function ttcStopAt(x,z,r){ let best=null, bd=r||3.5; for(const st of TTC.stops){ const d=hyp(st.x-x,st.z-z); if(d<bd){ bd=d; best=st; } } return best; }

// ---------------- riding a bus or a streetcar ----------------
function ttcNearVeh(){ // a bus or streetcar standing still, with you beside it (or waiting at the stop pole, a few steps back from the curb)
  let best=null, bd=5.4;
  for(const v of TTC.veh){ if(v.turn>=0||v.v>.5) continue; const b=v.box, dx=Math.max(b.minx-P.x,0,P.x-b.maxx), dz=Math.max(b.minz-P.z,0,P.z-b.maxz), d=Math.sqrt(dx*dx+dz*dz); if(d<bd){ bd=d; best=v; } }
  return best;
}
const ttcNextStop=v=>v.r.stops[v.d][v.next]||null;
function ttcSyncVeh(){ const v=TTC.ride.v; P.x=v.x; P.z=v.z; P.h=v.h; }
function ttcBoardVeh(v){
  if(!ttcPay(v.r.label)) return;
  TTC.ride={kind:'veh',v,req:false}; P.mode='ride'; P.hideDev=true; dev.g.visible=false; P.aiming=false; P.aimHit=null; P.moving=false;
  if(v.dw>0) v.dw=Math.max(v.dw,1.5); door();
  const st=ttcNextStop(v); say('TTC','This is the '+v.r.label+', '+ttcDirName(v.r,v.d).toLowerCase()+'. Next stop: '+(st?st.name:'end of the line')+'.',3.4);
  ttcSyncVeh();
}
function ttcGetOff(){ // out the front doors, onto the curb on the right-hand side
  const R=TTC.ride; if(!R||R.kind!=='veh') return; const v=R.v, rx=-v.fz, rz=v.fx, a=v.L/2-3.9, o=v.w/2+3.6;
  TTC.ride=null; P.mode='foot'; P.hideDev=false; dev.g.visible=true;
  P.x=v.x+v.fx*a+rx*o; P.z=v.z+v.fz*a+rz*o; P.h=Math.atan2(rx,rz); resolve(P,.55);
  if(v.dw>0) v.dw=Math.max(v.dw,1.2); door();
  const st=ttcStopAt(P.x,P.z,7); toast(st?'Stop '+st.no+' · '+st.name:streetName(P.x,P.z),'');
}

// ---------------- the ferry: board at either dock, ride on the bow, step off when it docks ----------------
function ttcPier(){ // which ferry dock you're standing on: 0 mainland, 1 Centre Island, -1 neither
  if(P.z>262&&P.z<279&&Math.abs(P.x+80)<20) return 0; if(P.z>323&&P.z<343&&Math.abs(P.x+20)<16) return 1; return -1; }
function ttcSyncFerry(){ const f=TTC.ferry, c=Math.cos(f.phi), s=Math.sin(f.phi); P.x=f.x+15*c; P.z=f.z-15*s; P.h=Math.atan2(c,-s); P.yo=2.2+Math.sin(time*.7)*.12; }
function ttcBoardFerry(){ const s=TTC.ferry.s; if(!ttcPay('Island ferry')) return;
  TTC.ride={kind:'ferry',req:false,dock:s.dock}; P.mode='ride'; P.aiming=false; P.aimHit=null; P.moving=false; animLimbs(dev,0,0); door();
  say('Ferry',s.dock===0?'Welcome aboard. Next stop: Centre Island.':'Welcome aboard. Next stop: the mainland docks.',3); ttcSyncFerry(); }
function ttcFerryOff(){ const isl=TTC.ferry.s.dock===1; TTC.ride=null; P.mode='foot'; P.yo=null;
  if(isl){ P.x=-20; P.z=336.5; P.h=0; } else { P.x=clamp(TTC.ferry.x+15,-104,-56); P.z=271.5; P.h=Math.PI; }
  resolve(P,.55); door(); toast(streetName(P.x,P.z),''); }
function ttcFerryUpdate(){ const R=TTC.ride, s=TTC.ferry.s; ttcSyncFerry();
  if(s.dock!==R.dock){ R.dock=s.dock;
    if(s.dock>=0){ say('Ferry',s.dock===1?'Centre Island. Watch your step.':'Mainland ferry docks. Watch your step.',2.6); door(); if(R.req) ttcFerryOff(); } } }
const ttcFerryNext=()=>{ const c=((time%FERC.cyc)+FERC.cyc)%FERC.cyc; return {main:(20-c+FERC.cyc)%FERC.cyc, isl:(62-c+FERC.cyc)%FERC.cyc}; }; // seconds to each departure

// ---------------- the island pedestrian tunnel ----------------
function ttcNearTunnel(){ if(!TUNNEL.a||!TUNNEL.b) return null; if(hyp(P.x-TUNNEL.a.x,P.z-TUNNEL.a.z)<4.5) return 'a'; if(hyp(P.x-TUNNEL.b.x,P.z-TUNNEL.b.z)<4.5) return 'b'; return null; }
function ttcTunnel(w){ if(w==='a'){ P.x=TUNNEL.b.x; P.z=TUNNEL.b.z+1; P.h=0; } else { P.x=TUNNEL.a.x; P.z=TUNNEL.a.z-1.5; P.h=Math.PI; }
  camA=P.h; resolve(P,.55); door(); toast(streetName(P.x,P.z),''); }

// ---------------- the subway: down the stairs, onto a train, off again, back up ----------------
TTC.city={x:0,z:0}; // where you'd be up on the street (for the map) while you're underground
const ttcUnder=()=>P.zone==='subway'||(!!TTC.ride&&TTC.ride.kind==='sub');
function ttcNearEntrance(){ let best=null, bd=3.3; for(const s of TTC.stations){ const d=hyp(P.x-s.door.x,P.z-s.door.z); if(d<bd){ bd=d; best=s; } } return best; }
HALL.boxes=[];
function hallClip(x,z,a,d){ // keep the platform camera on this side of the columns
  const dx=-Math.sin(a), dz=-Math.cos(a); let t=d;
  for(const b of HALL.boxes){ const x0=b.minx-.3, x1=b.maxx+.3, z0=b.minz-.3, z1=b.maxz+.3; let tn=0, tf=t;
    if(Math.abs(dx)<1e-6){ if(x<x0||x>x1) continue; } else { let a1=(x0-x)/dx, a2=(x1-x)/dx; if(a1>a2){ const q=a1; a1=a2; a2=q; } tn=Math.max(tn,a1); tf=Math.min(tf,a2); }
    if(Math.abs(dz)<1e-6){ if(z<z0||z>z1) continue; } else { let a1=(z0-z)/dz, a2=(z1-z)/dz; if(a1>a2){ const q=a1; a1=a2; a2=q; } tn=Math.max(tn,a1); tf=Math.min(tf,a2); }
    if(tn<=tf&&tn>.2) t=Math.min(t,tn); }
  return Math.max(1.1,t-.25); }
for(let x=-54;x<=54;x+=12) HALL.boxes.push({minx:x-.45,maxx:x+.45,minz:2599.55,maxz:2600.45});
for(const x of [-36,-12,12,36]) HALL.boxes.push({minx:x-1.5,maxx:x+1.5,minz:2599.72,maxz:2600.28});
HALL.boxes.push({minx:-62,maxx:-60,minz:2590,maxz:2610},{minx:60,maxx:62,minz:2590,maxz:2598.8},{minx:60,maxx:62,minz:2601.2,maxz:2610});
function ttcDown(s,L){ L=L||s.lines[0];
  ttcRelabel(L,s.idx[L.id]); P.zone='subway'; P.yo=HALL.yP; P.x=-52; P.z=HALL.cz+2.2; P.h=Math.PI/2; /* beside the row of columns, so the camera has a clear view */ camA=P.h; P.aimHit=null; TTC.leaving=false;
  HALLG.visible=true; RIDEG.visible=false; TTC.city.x=s.x; TTC.city.z=s.z; ttcHallUpdate(); door();
  toast(s.name+' Station · '+s.lines.map(l=>l.short).join(' & '),''); }
function ttcLeftUnder(){ const s=(SUBW&&SUBW.s)||(TTC.plat&&TTC.plat.s)||TTC.lastSt; twLeft(); HALLG.visible=false; RIDEG.visible=false; TTC.plat=null; TTC.leaving=false; if(P.zone==='subway'){ P.zone=null; P.yo=null; }
  if(P.z>2400&&!P.car&&s&&s.door) ttcRescue(s); } // the stations are built far out under the lake: never leave anyone up there
function ttcRescue(s){ LAK.dive=LAK.climb=null; P.wet=false; P.yo=null; P.bodyX=0; P.fly=null; P.x=s.door.x; P.z=s.door.z; P.h=s.door.h; camA=P.h; resolve(P,.55); toast(s.street||s.name,''); }
function ttcUp(){ if(!TTC.plat) return; const s=TTC.plat.s; ttcLeftUnder();
  P.x=s.door.x; P.z=s.door.z; P.h=s.door.h; camA=P.h; resolve(P,.55); door(); toast(s.street,''); }
function ttcPlatSide(){ // the train with open doors on your side of the platform: 1 (north track), -1 (south track) or 0
  const d=P.z<HALL.cz?1:-1, s=(d>0?TTCT.N:TTCT.S).state;
  if(s.x===null||s.open<.5||Math.abs(P.z-HALL.cz)<3.4||Math.abs(P.x-s.x)>46.5) return 0; return d; }
function ttcXfer(){ const p=TTC.plat; return p&&p.s.lines.length>1&&hyp(P.x,P.z-HALL.cz)<2.4?p.s.lines.find(o=>o!==p.L):null; }
function ttcPlatUse(){
  if(FADE.t>=0||TTC.leaving||!TTC.plat) return;
  const L=TTC.plat.L, i=TTC.plat.i;
  const X=ttcXfer(); if(X){ fadeThen(()=>{ ttcRelabel(X,TTC.plat.s.idx[X.id]); P.x=2.6; P.z=HALL.cz+2.2; P.h=Math.PI/2; camA=P.h; ttcHallUpdate(); toast('Transfer: '+X.name,''); }); return; }
  const d=ttcPlatSide();
  if(d){ if(subEnds(L,i,d)){ toast('Not in service. This train ends here.',''); return; } ttcBoardTrain(d,(d>0?TTCT.N:TTCT.S).state.arr); return; }
  const nd=P.z<HALL.cz?1:-1; if(!subEnds(L,i,nd)) toast('Next train '+(nd>0?L.up:L.down).toLowerCase()+': '+ttcFmt(subNext(L,i,nd,time-SUBT.DW)-time),'');
}
function ttcTrip(R){ // the train you're on, from the timetable: which station, at it or between, how far along
  const n=R.L.st.length, cu=R.L.cu[R.dir>0?0:1], tau=time-R.t0; let id=0; while(id<n-1&&tau>=cu[id+1]) id++; const u=tau-cu[id], seg=id<n-1?cu[id+1]-cu[id]-SUBT.DW:SUBT.SEG;
  R.id=id; R.u=u; R.seg=seg; R.at=u<SUBT.DW||id>=n-1; R.q=R.at?0:Math.min(1,(u-SUBT.DW)/seg);
  R.i=R.dir>0?id:n-1-id; R.ni=R.dir>0?Math.min(n-1,id+1):Math.max(0,n-2-id); }
function ttcBoardTrain(d,arr){
  const L=TTC.plat.L, i=TTC.plat.i, n=L.st.length, id=d>0?i:n-1-i;
  TTC.leaving=true;
  fadeThen(()=>{ const R={kind:'sub',L,dir:d,t0:arr-L.cu[d>0?0:1][id],req:false,key:-1,ev:0,leaving:false,id:0,u:0,at:true,q:0,i:0,ni:0,spd:0,tube:-1};
    TTC.ride=R; TTC.leaving=false; ttcTrip(R); P.mode='ride'; P.hideDev=true; dev.g.visible=false; P.aiming=false; P.aimHit=null; P.moving=false;
    P.x=0; P.z=RIDEZ; P.yo=-60.2; HALLG.visible=false; RIDEG.visible=true; ttcSubUpdate(0);
    say('TTC','This is a '+L.short+' train to '+(d>0?L.upName:L.downName)+'.',2.6); },.7);
}
function ttcSubUpdate(dt){
  const R=TTC.ride, L=R.L, n=L.st.length; ttcTrip(R);
  const key=R.id*2+(R.at?0:1);
  if(key!==R.key){ const first=R.key<0; R.key=key;
    if(R.at){ if(!first){ const s=L.st[R.i]; ttcSnd('doors'); say('TTC',s.name+' station.'+(R.id>=n-1?' This train ends here. Please leave the train.':ttcXferTxt(s,L)),3); } }
    else { const s=L.st[R.ni]; ttcSnd('train_depart'); ttcSnd('announce'); say('TTC','The next station is '+s.name+'.'+ttcXferTxt(s,L),3); } R.ev=0; }
  if(R.at&&R.ev===0&&R.u>SUBT.DW-1.7&&R.id<n-1){ R.ev=1; ttcSnd('door_chime'); }
  if(!R.at&&R.ev===0&&R.q>.6){ R.ev=1; ttcSnd('train_arrive'); }
  if(R.at&&R.u>.9&&(R.req||R.id>=n-1)&&!R.leaving&&FADE.t<0){ R.leaving=true; fadeThen(ttcSubOff,.8); }
  // motion: ease out of one station and into the next; walls slide past the windows
  const spd=R.at?0:Math.sin(Math.PI*R.q)*24; R.spd=spd;
  tunnelTex.offset.x+=spd*dt/10; twRideStation(R,dt,spd);
  const a=L.st[R.i], b=L.st[R.ni], e=R.at?0:R.q*R.q*(3-2*R.q); TTC.city.x=a.x+(b.x-a.x)*e; TTC.city.z=a.z+(b.z-a.z)*e;
}
function ttcSubOff(){ // off the train, onto the platform beside it
  const R=TTC.ride; if(!R||R.kind!=='sub') return; ttcTrip(R); const L=R.L, d=R.dir, s=L.st[R.i];
  TTC.ride=null; RIDEG.visible=false; ttcRelabel(L,R.i); HALLG.visible=true; TTC.leaving=false;
  P.mode='foot'; P.hideDev=false; dev.g.visible=true; P.zone='subway'; P.yo=HALL.yP;
  P.x=d>0?-3:3; P.z=d>0?2594.7:2605.3; P.h=d>0?0:Math.PI; camA=P.h;
  TTC.city.x=s.x; TTC.city.z=s.z; ttcHallUpdate(); toast(s.name+' Station','');
}
function ttcAbandon(){ // something else (a knockout, a cutscene) took the player off whatever they were riding
  const R=TTC.ride; TTC.ride=null; RIDEG.visible=false; P.hideDev=false;
  if(R&&R.kind==='ferry'&&!P.zone) P.yo=null;
  if(R&&R.kind==='sub'&&P.zone==='subway'&&!TTC.plat) ttcLeftUnder();
}

// ---------------- engine voices for the buses and streetcars near the camera ----------------
const TTCSND={eng:new Map(),t:0,pick:[null,null,null],dd:[0,0,0]};
function ttcSoundTick(dt){
  if(!HSA()||ttcUnder()){ if(TTCSND.eng.size){ for(const h of TTCSND.eng.values()) h.stop(); TTCSND.eng.clear(); } return; }
  const lx=camera.position.x, lz=camera.position.z, pk=TTCSND.pick, dd=TTCSND.dd;
  if((TTCSND.t-=dt)<=0){ TTCSND.t=.3; pk[0]=pk[1]=pk[2]=null; dd[0]=dd[1]=dd[2]=70;
    for(const v of TTC.veh){ if(v.v<.8&&!(TTC.ride&&TTC.ride.v===v)) continue; let d=hyp(v.x-lx,v.z-lz); if(d>=dd[2]) continue; let o=v;
      for(let k=0;k<3;k++) if(d<dd[k]){ const td=dd[k], tv=pk[k]; dd[k]=d; pk[k]=o; d=td; o=tv; } }
    for(const [v,h] of TTCSND.eng) if(pk.indexOf(v)<0){ h.stop(); TTCSND.eng.delete(v); }
    for(const v of pk) if(v&&!TTCSND.eng.has(v)){ try{ TTCSND.eng.set(v,HSAudio.engine('bus')); }catch(e){} } }
  for(const [v,h] of TTCSND.eng){ const o=v.snd||(v.snd={speed:0,throttle:0,load:.3,pos:{x:0,z:0}}); o.speed=v.v; o.throttle=v.v>.5?.35:.08; o.pos.x=v.x; o.pos.z=v.z; h.set(o); }
}

// ---------------- the map: subway lines, stations, stops and the vehicles near you ----------------
function ttcDrawLines(c,w,r){
  c.lineJoin='round'; c.lineCap='round';
  for(let n=TTC.lines.length-1;n>=0;n--){ const L=TTC.lines[n], s=L.st; c.beginPath(); c.moveTo(s[0].x,s[0].z); for(let k=1;k<s.length;k++) c.lineTo(s[k].x,s[k].z);
    c.lineWidth=w*1.8; c.strokeStyle='rgba(12,13,16,.8)'; c.stroke(); c.lineWidth=w; c.strokeStyle=L.color; c.stroke(); }
  for(const s of TTC.stations){ c.beginPath(); c.arc(s.x,s.z,r,0,TAU); c.fillStyle='#fff'; c.fill(); c.lineWidth=r*.5; c.strokeStyle='#15161a'; c.stroke(); }
}
function ttcMapLabel(c,x,z,t,px,k){ c.save(); c.translate(x,z); c.scale(1/k,1/k); c.font=`800 ${px}px Archivo,sans-serif`; c.textAlign='left'; c.textBaseline='middle';
  c.lineWidth=3.5; c.strokeStyle='rgba(6,12,22,.9)'; c.strokeText(t,8,0); c.fillStyle='#fff'; c.fillText(t,8,0); c.restore(); }

// ---------------- the hooks ----------------
const TTCCAM={pos:[0,0,0],look:[0,0,0],fov:62}, TTCCAMF={tx:0,ty:0,tz:0,head:0,dist:6,ht:2};
mod({
  use(){
    const R=TTC.ride;
    if(R){
      if(R.kind==='veh'){ const v=R.v; if(v.turn<0&&v.v<.3) ttcGetOff(); else if(!R.req){ R.req=true; ttcSnd('stop_request',v.x,v.z); const st=ttcNextStop(v); toast('Stop requested'+(st?': '+st.name:''),''); } return true; }
      if(R.kind==='ferry'){ if(TTC.ferry.s.dock>=0) ttcFerryOff(); else if(!R.req){ R.req=true; toast("You'll get off when the ferry docks",''); } return true; }
      ttcTrip(R); if(R.at&&R.u>.8&&R.u<SUBT.DW-.8){ if(!R.leaving&&FADE.t<0){ R.leaving=true; fadeThen(ttcSubOff,.8); } }
      else if(!R.req&&!R.at){ R.req=true; ttcSnd('stop_request'); toast('Getting off at '+R.L.st[R.ni].name,''); }
      return true; }
    if(P.zone==='subway'){ if(!twUse()) ttcPlatUse(); return true; }
    if(P.mode!=='foot'||P.zone||P.car||FADE.t>=0) return false;
    const v=ttcNearVeh(); if(v){ ttcBoardVeh(v); return true; }
    const pier=ttcPier(), fs=TTC.ferry.s; if(pier>=0&&fs&&fs.dock===pier&&fs.left>2){ ttcBoardFerry(); return true; }
    const tn=ttcNearTunnel(); if(tn){ fadeThen(()=>ttcTunnel(tn)); return true; }
    return false;
  },
  control(dt){ const R=TTC.ride; if(!R) return false;
    if(R.kind==='veh') ttcSyncVeh(); else if(R.kind==='ferry') ttcSyncFerry();
    P.moving=false; P.in.thr=0; P.in.st=0; animLimbs(dev,0,0); return true; },
  constrain(){ return twConstrain(); },
  camera(dt){
    const R=TTC.ride;
    if(R&&R.kind==='sub'){ RAIN.m.visible=false; const sp=R.spd, sw=Math.sin(time*6.1)*.006*sp, bob=Math.sin(time*9.3)*.0025*sp;
      TTCCAM.pos[0]=-7.2; TTCCAM.pos[1]=-58.4+bob; TTCCAM.pos[2]=RIDEZ-.95+sw; TTCCAM.look[0]=5; TTCCAM.look[1]=-58.75+bob; TTCCAM.look[2]=RIDEZ+.35+sw*2; return TTCCAM; }
    const C=TTCCAMF;
    if(R&&R.kind==='veh'){ const v=R.v; C.tx=v.x; C.ty=3.4; C.tz=v.z; C.head=v.h; C.dist=v.L/2+8; C.ht=3.2; return C; } // ty>3.2: the camera's wall check starts above the vehicle's own box
    if(R&&R.kind==='ferry'){ C.tx=P.x; C.ty=pY()+1.6; C.tz=P.z; C.head=P.h; C.dist=10; C.ht=4; return C; }
    if(P.zone==='subway'&&SUBW){ RAIN.m.visible=false; return twCamera(dt); }
    return null; },
  hint(){
    const R=TTC.ride, U=btnK('use');
    if(R){
      if(R.kind==='veh'){ const v=R.v, r=v.r, st=ttcNextStop(v);
        if(v.turn<0&&v.v<.3) return `<b>${r.label}</b> · ${v.dw>0&&v.at?v.at.name+' · ':''}${U} get off here`;
        return `<b>${r.label}</b> ${ttcDirName(r,v.d)} · Next: ${st?st.name:'end of the line'} · `+(R.req?'Stopping there':U+' get off at next stop'); }
      if(R.kind==='ferry'){ const s=TTC.ferry.s;
        return s.dock>=0?`<b>Island ferry</b> · ${s.dock?'Centre Island':'Mainland docks'} · ${U} get off`:`<b>Island ferry</b> · docking in ${Math.ceil(s.eta)} s · `+(R.req?'Getting off there':U+' get off when it docks'); }
      const L=R.L, dot=`<span style="color:${L.color}">●</span>`;
      if(R.at) return `${dot} <b>${L.short}</b> · ${L.st[R.i].name} · `+(R.id>=L.st.length-1?'End of the line':R.u>.8&&R.u<SUBT.DW-.8?U+' get off here':'Doors closing');
      return `${dot} <b>${L.short}</b> to ${R.dir>0?L.upName:L.downName} · Next: <b>${L.st[R.ni].name}</b> · `+(R.req?'Getting off there':U+' get off at next station'); }
    if(P.zone==='subway'&&TTC.plat){ const L=TTC.plat.L, i=TTC.plat.i, s=TTC.plat.s;
      { const th=twHint(U); if(th!==undefined) return th; }
      const X=ttcXfer(); if(X) return U+' transfer to the '+X.name+' platform';
      const d=ttcPlatSide(); if(d) return subEnds(L,i,d)?'Not in service: this train ends here':U+' board · '+L.short+' to '+(d>0?L.upName:L.downName);
      const nd=P.z<HALL.cz?1:-1; if(subEnds(L,i,nd)) return `<b>${s.name}</b> · trains on this side end here`;
      return `<b>${s.name}</b> · ${L.short} to ${nd>0?L.upName:L.downName}: ${ttcFmt(subNext(L,i,nd,time-SUBT.DW)-time)}`; }
    if(P.mode!=='foot'||P.zone||P.car||P.fly) return null;
    const v=ttcNearVeh(); if(v) return `${U} board the <b>${v.r.label}</b> ${ttcDirName(v.r,v.d).toLowerCase()} · ${ttcFareTxt()}`;
    const pier=ttcPier(); if(pier>=0){ const s=TTC.ferry.s, nx=ttcFerryNext();
      if(s&&s.dock===pier&&s.left>2) return `${U} board the <b>Island ferry</b> · ${ttcFareTxt()} · leaves in ${Math.ceil(s.left)} s`;
      return `<b>Island ferry</b> · next departure in ${Math.ceil(pier?nx.isl:nx.main)} s`; }
    const s=ttcNearEntrance(); if(s) return `<b>${s.name}</b> Station · ${s.lines.map(l=>l.short).join(' & ')} · walk down the stairs · Pesto fare ${ttcFareTxt()}`;
    const tn=ttcNearTunnel(); if(tn) return U+(tn==='a'?' take the tunnel to the Island Airport':' take the tunnel back to the city');
    const st=ttcStopAt(P.x,P.z,3.2);
    if(st){ if(ONL.on&&SHOPS.some(S=>(S.k==='home'||S.biz)&&hyp((S.sale?S.sale[0]:S.fx)-P.x,(S.sale?S.sale[1]:S.fz)-P.z)<3.4)) return null; // so does a front door
      for(const o of vehicles){ if(!o.wrecked&&hyp(o.pos.x-P.x,o.pos.z-P.z)<5) return null; } // the car hint wins
      const e=ttcStopEtas(st)[0], m=e==null?null:ttcMin(e);
      return `Stop <b>${st.no}</b> · ${st.name} · `+(m==null?'no service':m<=0?`${st.r.id} due now`:`next ${st.r.id} in ${m} min`); }
    return null; },
  update(dt){
    const R=TTC.ride;
    ttcSoundTick(dt);
    if(R&&P.mode!=='ride') ttcAbandon();
    else if(!R&&P.mode==='ride'){ P.mode='foot'; P.hideDev=false; dev.g.visible=true; } // never left riding nothing
    else if(R){ if(R.kind==='veh') ttcSyncVeh(); else if(R.kind==='ferry') ttcFerryUpdate(); else ttcSubUpdate(dt); }
    if(P.zone==='subway'&&!TTC.ride&&TTC.plat){ if(HALLG.visible) ttcHallUpdate(); TTC.city.x=TTC.plat.s.x; TTC.city.z=TTC.plat.s.z; }
    twUpdate(dt);
    if(P.zone==='subway'||TTC.ride) TTC.underT=time; // backstop: just came up from underground but ended up out over the lake
    else if(P.mode==='foot'&&P.z>2400&&time-(TTC.underT==null?-99:TTC.underT)<8&&TTC.lastSt&&TTC.lastSt.door) ttcRescue(TTC.lastSt);
  },
  street(){ const R=TTC.ride;
    if(R&&R.kind==='veh') return R.v.r.label+' · '+ttcDirName(R.v.r,R.v.d);
    if(R&&R.kind==='ferry') return 'Island ferry';
    if(R&&R.kind==='sub') return R.L.short+' · '+(R.at?R.L.st[R.i].name+' Station':'to '+R.L.st[R.ni].name);
    if(P.zone==='subway'&&TTC.plat) return TTC.plat.s.name+' Station · '+TTC.plat.L.short;
    return null; },
  minimap(c,S){
    if(ttcUnder()){ // underground: a dim map of the city above you, with the lines bright
      c.save(); c.setTransform(1,0,0,1,0,0); c.fillStyle='#121317'; c.fillRect(0,0,200,200); c.restore();
      const cx=TTC.city.x, cz=TTC.city.z, sp=150; c.save(); c.translate(P.x-cx,P.z-cz);
      if(cx-sp>=MAPB.x0&&cx+sp<=MAPB.x0+MAPB.w&&cz-sp>=MAPB.z0&&cz+sp<=MAPB.z0+MAPB.h){ c.globalAlpha=.3; c.drawImage(mapc,(cx-sp-MAPB.x0)*MAPK,(cz-sp-MAPB.z0)*MAPK,sp*2*MAPK,sp*2*MAPK,cx-sp,cz-sp,sp*2,sp*2); c.globalAlpha=1; }
      else mapAtlasDraw(c,cx-sp,cz-sp,cx+sp,cz+sp); // (near the edge and out past the city: the big map's own picture, already about as dim)
      ttcDrawLines(c,4.5/S,3.4/S); c.restore(); return; }
    ttcDrawLines(c,3/S,2.6/S);
    const px=P.x, pz=P.z; c.fillStyle='#d7262e';
    for(const st of TTC.stops){ if(Math.abs(st.x-px)>125||Math.abs(st.z-pz)>125) continue; c.fillRect(st.x-1.3/S,st.z-1.3/S,2.6/S,2.6/S); }
    for(const v of TTC.veh){ if(Math.abs(v.x-px)>130||Math.abs(v.z-pz)>130) continue; c.beginPath(); c.arc(v.x,v.z,(v.r.tram?3.2:2.8)/S,0,TAU);
      c.fillStyle=v.r.tram?'#d7262e':'#f4f1ea'; c.fill(); c.lineWidth=1.2/S; c.strokeStyle=v.r.tram?'#fff':'#d7262e'; c.stroke(); }
    const f=TTC.ferry; if(Math.abs(f.x-px)<150&&Math.abs(f.z-pz)<150){ c.beginPath(); c.arc(f.x,f.z,4.5/S,0,TAU); c.fillStyle='#f4f1ea'; c.fill(); c.lineWidth=1.5/S; c.strokeStyle='#1f4e8c'; c.stroke(); }
  },
  bigmap(c,k){
    ttcDrawLines(c,5/k,4.5/k);
    if(k>1.2) for(const s of TTC.stations) ttcMapLabel(c,s.x,s.z,s.name,k>2?12:10.5,k);
    if(k>2.2){ c.fillStyle='#d7262e'; for(const st of TTC.stops) c.fillRect(st.x-2/k,st.z-2/k,4/k,4/k); }
    const f=TTC.ferry; c.beginPath(); c.arc(f.x,f.z,5/k,0,TAU); c.fillStyle='#f4f1ea'; c.fill(); c.lineWidth=1.5/k; c.strokeStyle='#1f4e8c'; c.stroke();
    if(ttcUnder()){ c.beginPath(); c.arc(TTC.city.x,TTC.city.z,9/k,0,TAU); c.lineWidth=3/k; c.strokeStyle='#ffc23d'; c.stroke(); ttcMapLabel(c,TTC.city.x,TTC.city.z,'You (underground)',11,k); }
  },
  hud(){ if(P.cash%1) $('cash').textContent='$'+P.cash.toLocaleString('en-CA',{minimumFractionDigits:2,maximumFractionDigits:2}); }, // fares leave cents: show both digits
  reset(){ twReset(); for(const h of TTCSND.eng.values()) h.stop(); TTCSND.eng.clear(); TTC.ride=null; TTC.plat=null; TTC.leaving=false; HALLG.visible=false; RIDEG.visible=false; P.hideDev=false; }
});

// ---------------- the public API (the phone, the map, other modules) ----------------
function ttcHere(){ if(ttcUnder()) return TTC.city; const pp=playerPos(); return {x:pp.x,z:pp.z}; }
function ttcFindStation(q){ // a station named anywhere in the text; the longest match wins (St Clair West over St Clair)
  const norm=t=>String(t||'').toLowerCase().replace(/['’]/g,'').replace(/[^a-z0-9]+/g,' ').trim();
  const t=' '+norm(q)+' '; let best=null, bl=0;
  for(const s of TTC.stations){ const nm=norm(s.name); if(t.includes(' '+nm+' ')&&nm.length>bl){ best=s; bl=nm.length; } }
  return best; }
function ttcStationTrains(s){ // the next two trains each way, every line through here
  const out=[]; for(const L of s.lines){ const i=s.idx[L.id]; for(const d of [1,-1]){ if(subEnds(L,i,d)) continue; const a=Math.max(0,subNext(L,i,d,time-SUBT.DW)-time);
    out.push({L,d,dest:d>0?L.upName:L.downName,secs:a},{L,d,dest:d>0?L.upName:L.downName,secs:a+SUBT.H}); } } return out; }
const TRANSIT={
  fare:TTC_FARE,
  // arrivals(4-digit stop number | station name) -> {no, name, kind, routes:[{route, name, dir, mins, secs}]} | null
  arrivals(q){
    const t=String(q==null?'':q).trim(), m=/^\D*(\d{4})\D*$/.exec(t);
    if(m){ const st=TTC.byNo.get(+m[1]); if(!st) return null;
      return {no:st.no,name:st.name,kind:st.r.tram?'streetcar':'bus',routes:ttcStopEtas(st).slice(0,3).map(s=>({route:st.r.id,name:st.r.label,dir:ttcDirName(st.r,st.d),dest:st.r.dest[st.d],mins:ttcMin(s),secs:Math.round(s)}))}; }
    const s=ttcFindStation(t); if(!s) return null;
    return {no:null,name:s.name+' Station',kind:'subway',routes:ttcStationTrains(s).map(o=>({route:o.L.short,line:o.L.id,name:o.L.name,dir:'to '+o.dest,mins:ttcMin(o.secs),secs:Math.round(o.secs)}))}; },
  // the n closest stops and stations: [{kind:'stop'|'station', no, name, x, z, dist, route, dir}]
  nearby(x,z,n){ n=n||6; const all=[];
    for(const st of TTC.stops){ const d=hyp(st.x-x,st.z-z); if(d<420) all.push({kind:'stop',no:st.no,name:st.name,x:st.x,z:st.z,dist:d,route:st.r.label,dir:ttcDirName(st.r,st.d),mode:st.r.tram?'streetcar':'bus',st}); }
    for(const s of TTC.stations){ const d=Math.min(hyp(s.ent.x-x,s.ent.z-z),hyp(s.x-x,s.z-z)); if(d<600) all.push({kind:'station',no:null,name:s.name+' Station',x:s.ent.x,z:s.ent.z,dist:d,route:s.lines.map(l=>l.short).join(' & '),mode:'subway',s}); }
    all.sort((a,b)=>a.dist-b.dist); const out=all.slice(0,n), stn=all.find(o=>o.kind==='station'&&o.dist<400);
    if(stn&&!out.includes(stn)) out[out.length-1]=stn; return out.map(o=>{ const r=Object.assign({},o); delete r.st; delete r.s; return r; }); },
  // every line and route, for maps: [{id, name, kind:'subway'|'streetcar'|'bus', color, pts:[[x,z]...], stations?}]
  lines(){ const out=TTC.lines.map(L=>({id:String(L.id),name:L.name,kind:'subway',color:L.color,pts:L.st.map(s=>[s.x,s.z]),stations:L.st.map(s=>({name:s.name,x:s.x,z:s.z,entrance:[s.ent.x,s.ent.z]}))}));
    for(const r of TTC.routes) out.push({id:r.id,name:r.label,kind:r.tram?'streetcar':'bus',color:TTCC.red,pts:r.axis==='x'?[[r.a,r.line],[r.b,r.line]]:[[r.line,r.a],[r.line,r.b]]});
    return out; },
  // the reply from the "TTC time indicator" contact
  textReply(text){
    const t=String(text==null?'':text).trim(), num=/\d+/.exec(t);
    if(num){ const a=num[0].length===4?TRANSIT.arrivals(num[0]):null;
      if(!a) return `TTC: Sorry, we couldn't find stop ${num[0]}. Stop numbers have 4 digits and they're on the red sign at every bus and streetcar stop.`;
      if(!a.routes.length) return `TTC ${a.no} ${a.name}: no service right now`;
      const g=a.routes[0]; return `TTC ${a.no} ${a.name}: ${g.name} ${g.dir.toLowerCase()} to ${g.dest} ${a.routes.map(r=>ttcMinTxt(r.mins)).join(', ')}`; }
    const s=ttcFindStation(t);
    if(s){ const parts=[], tr=ttcStationTrains(s); for(let k=0;k<tr.length;k+=2) parts.push(`${tr[k].L.short} to ${tr[k].dest}: ${ttcMinTxt(ttcMin(tr[k].secs))}, then ${ttcMinTxt(ttcMin(tr[k+1].secs))}`);
      return `TTC ${s.name} Station: `+(parts.length?parts.join(' · '):'no trains right now'); }
    if(/ferry|island/i.test(t)){ const nx=ttcFerryNext(); const w=x=>x<8?'now':x<60?'in '+Math.round(x)+' s':'in '+ttcMin(x)+' min'; return `TTC Island ferry: leaves the mainland docks ${w(nx.main)}, leaves Centre Island ${w(nx.isl)}`; }
    return "TTC: text the 4-digit stop number from the red sign at any bus or streetcar stop (subway stations don't have stop numbers: text the station's name instead), and we'll text back the next arrivals."; },
  stopAt(x,z){ const st=ttcStopAt(x,z,3.5); return st?{no:st.no,name:st.name,route:st.r.label,dir:ttcDirName(st.r,st.d),x:st.x,z:st.z}:null; },
  underground:ttcUnder,
  riding(){ const R=TTC.ride; if(!R) return null; return R.kind==='veh'?{kind:R.v.r.tram?'streetcar':'bus',label:R.v.r.label}:R.kind==='ferry'?{kind:'ferry',label:'Island ferry'}:{kind:'subway',label:R.L.name}; }
};
// the phone looks for these by name (typeof checks): the "TTC time indicator" contact, its quick replies, the Transit app
function TTC_TEXT(t){ return TRANSIT.textReply(t); }
function TTC_QUICK(){ const h=ttcHere(); return TRANSIT.nearby(h.x,h.z,12).filter(o=>o.kind==='stop').slice(0,3).map(o=>String(o.no)); }
function TTC_NEARBY(){ const h=ttcHere();
  return TRANSIT.nearby(h.x,h.z,8).map(o=>{
    if(o.kind==='stop'){ const st=TTC.byNo.get(o.no); return {stop:String(o.no),name:o.name,dist:o.dist,mode:o.mode,arrivals:ttcStopEtas(st).slice(0,3).map(s=>({route:st.r.id,name:st.r.name,dest:ttcDirName(st.r,st.d)+' to '+st.r.dest[st.d],min:ttcMin(s)}))}; }
    const s=TTC.stByName[o.name.replace(/ Station$/,'')]; return {stop:'',name:o.name,dist:o.dist,mode:'subway',arrivals:ttcStationTrains(s).map(t=>({route:String(t.L.id),name:t.L.short,dest:'to '+t.dest,min:ttcMin(t.secs)}))}; }); }
function TTC_LINES(){ return TTC.lines.map(L=>({line:String(L.id),name:L.name,color:L.color,status:'Regular service',
  stations:L.st.map((s,i)=>({name:s.name,next:[1,-1].filter(d=>!subEnds(L,i,d)).map(d=>({dest:d>0?L.upName:L.downName,min:ttcMin(subNext(L,i,d,time-SUBT.DW)-time)}))}))})); }
// stations (and the island crossings) in the big map's Go to list
for(const st of TTC.stations){ const nm=st.name+' Station'; if(!PLACES.some(p=>p.nm===nm)) PLACES.push({nm,x:(st.door||st.ent).x,z:(st.door||st.ent).z,cat:'Transit',sub:st.lines.map(l=>l.short).join(' & ')+' station'}); }
PLACES.push({nm:'Centre Island ferry dock',x:-20,z:336,cat:'Transit',sub:'Island ferry'});
if(TUNNEL.a) PLACES.push({nm:'Island Airport tunnel',x:TUNNEL.a.x,z:TUNNEL.a.z-2,cat:'Transit',sub:'Pedestrian tunnel'});

// the kiosk is a stair head now: walls on three sides, open at the front (called while the kiosks are placed)
function twKioskWalls(b){ const c=Math.cos(b.rot), s=Math.sin(b.rot);
  const box=(x0,x1,z0,z1,h)=>{ let a=1e9,bb=-1e9,cz=1e9,dz=-1e9; for(const x of [x0,x1]) for(const z of [z0,z1]){ const wx=b.x+x*c+z*s, wz=b.z-x*s+z*c; a=Math.min(a,wx); bb=Math.max(bb,wx); cz=Math.min(cz,wz); dz=Math.max(dz,wz); } return addCollider(a,bb,cz,dz,h||2.7,!!h); };
  box(-1,-.86,-2.3,2.25); box(.86,1,-2.3,2.25); box(-1,1,-2.62,-2.08); b.hole=box(-.86,.86,-2.16,1.3,1); }
