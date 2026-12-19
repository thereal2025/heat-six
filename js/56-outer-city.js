// Heat Six · The bigger city, lived in. The neighbourhoods past the old downtown and the suburbs past the highways get shops of their own
// (the shops themselves are in SHOPS, js/01-core.js: this file dresses the plazas and gas stations they stand in), parked cars and shoppers,
// Gage Salvage on Eglinton West (where The Wagon now takes you) and the Vaultline depot next door (a new heist in Online, with two preps out in
// North York and Scarborough), and two new side jobs for the story: Repo Run for Mari's cousin Teddy, and Hopper Parcel's Long Haul right across the map.
// WZPLACES lists every shop, plaza and job spot this adds, with where it is.

// ================= where everything is =================
const WZSH=SHOPS.filter(S=>S.wz), wzShop=nm=>WZSH.find(S=>S.nm===nm)||null;
const WZAREA={'Stockyards Spirits':'the Junction','Double-Double Donuts':'Bloor West Village','Parkdale Variety':'Parkdale','Patty King Bakery':'Little Jamaica','Danforth Barber Co.':'the Danforth',
  'Queen East Vintage':'Leslieville','Burger Baron':'the Beaches','East York Collision':'East York','Kipling Gas & Go':'Etobicoke','Queensway Pharmacy':'Etobicoke','Pizza Pizzazz':'Etobicoke',
  'Sheppard Sporting Goods':'North York','Sole Society Outlet':'North York','Vic Park Gas & Go':'Scarborough','Scarborough Customs':'Scarborough'};
const wzArea=S=>WZAREA[S.nm]||streetName(S.fx+S.n[0]*6,S.fz+S.n[1]*6);
// the plazas out in the suburbs: c is the ground cleared for them, stalls get parked cars when you come near, walk is where shoppers stroll
const WZPZ=[
  {id:'etob',nm:'Queensway Plaza',sub:'Etobicoke · Kipling and The Queensway',x:-1110,z:-30,c:[-1188,-1042,-72,-12.4],stalls:[],walk:[[-1146,-44.2],[-1077,-44.2]]},
  {id:'ny',nm:'Sheppard Centre',sub:'North York · Yonge and Sheppard',x:72,z:-1146,c:[30,124,-1186,-1131],stalls:[],walk:[[37,-1158.2],[107,-1158.2]]},
  {id:'scar',nm:'Vic Park Plaza',sub:'Scarborough · Victoria Park and Eglinton',x:988,z:-588,c:[972.4,1009,-627.6,-544],stalls:[],walk:[[988,-604],[988,-572]]}];
// the Vaultline depot (Online heist): the yard, its gate on Eglinton West, the loading door, the cash cage and its lock
const WZDEP={x0:-1186,x1:-1128,z0:-726,z1:-658,cx:-1157,cz:-692,gate:{x:-1157,z:-656},dock:{x:-1165,z:-686},lock:{x:-1174.7,z:-710.6},
  wh:[-1182,-1146,-724,-698],door:[-1171,-1159],cage:[-1181,-1168,-723,-712],cdoor:[-1176,-1173.4],
  cash:[[-1178.4,-720.8],[-1174.6,-720.8],[-1170.8,-720.8],[-1170.8,-715.6]],bags:[[-1178.4,-718.9],[-1174.6,-718.9],[-1171.2,-718.7],[-1173.5,-715.6]]}; // pallets of cash, and the bag beside each
const WZHST={x:-1250,z:-635.2,h:Math.PI/2}, WZHDROP={x:395.2,z:-680}, WZIMP={x:752,z:-484.8}; // the heist's switch spot and drop, and Teddy's impound lot
const WZYD={x0:-1115,x1:-1035,z0:-728,z1:-662}; // Gage Salvage's fence (WZWAG, js/23-story-crew.js, is its middle and gate)
const WZPLACES=[
  ...WZSH.map(S=>({type:'shop',kind:S.k,nm:S.nm,x:Math.round(S.fx*10)/10,z:Math.round(S.fz*10)/10,where:wzArea(S)})),
  ...WZPZ.map(p=>({type:'plaza',nm:p.nm,x:p.x,z:p.z,box:p.c,where:p.sub})),
  {type:'job',nm:'Gage Salvage (The Wagon, rewritten)',x:WZWAG.x,z:WZWAG.z,box:[WZYD.x0,WZYD.x1,WZYD.z0,WZYD.z1]},
  {type:'job',nm:'Vaultline depot (Online heist finale)',x:WZDEP.cx,z:WZDEP.cz,box:[WZDEP.x0,WZDEP.x1,WZDEP.z0,WZDEP.z1]},
  {type:'job',nm:'Heist switch spot, Eglinton Ave W',x:WZHST.x,z:WZHST.z},{type:'job',nm:'Heist drop, Rook\'s lockup in Leaside',x:WZHDROP.x,z:WZHDROP.z},
  {type:'job',nm:'Heist prep: the pass (Sheppard Centre lot)',x:96,z:-1146},{type:'job',nm:'Heist prep: the truck (Vic Park Gas & Go)',x:981,z:-617},
  {type:'job',nm:'Teddy\'s impound lot (Repo Run)',x:WZIMP.x,z:WZIMP.z},{type:'job',nm:'Repo Run driveways: subdivision streets in Etobicoke, North York, Don Mills, Scarborough'},
  {type:'job',nm:'Hot List curbs added: Junction, Roncesvalles, Yonge-Eglinton, Danforth, Beaches, Little India'},{type:'job',nm:'Loose Change routes added: Pape to Coxwell, Parkside to Dufferin'},
  {type:'job',nm:'Hopper fares added: Little Jamaica to the Beaches, Leslieville to the Junction'}];

// ================= clearing the ground in the suburbs =================
// The suburbs (js/48-highways.js) were laid out without knowing about the plazas, so whatever stands where a plaza goes comes out:
// anything of theirs standing there (lamp posts, a house: instanced, so shrunk to nothing), the wall it had, its outline on the big map, and the trees
function wzClear(x0,x1,z0,z1){ const Z=new THREE.Matrix4().makeScale(0,0,0), spots=[], inR=(x,z)=>x>=x0&&x<=x1&&z>=z0&&z<=z1;
  for(const im of HWY.sub){ if(!im.isInstancedMesh) continue; const q=CUL.ic&&CUL.ic.find(e=>e.m===im), A=q?q.M:im.instanceMatrix.array;
    for(let k=0;k<im.count;k++){ const o=k*16; if(!inR(A[o+12],A[o+14])||!(A[o]||A[o+2])) continue; spots.push([A[o+12],A[o+14]]); instPut(im,k,Z); } }
  for(const [x,z] of spots){ for(let i=Math.floor(x/CELL)-1;i<=Math.floor(x/CELL)+1;i++) for(let j=Math.floor(z/CELL)-1;j<=Math.floor(z/CELL)+1;j++){ const C=COL.get((i+100)*1000+j+100); if(C) for(const b of C) if(Math.abs((b.minx+b.maxx)/2-x)<.35&&Math.abs((b.minz+b.maxz)/2-z)<.35) b.h=0; }
    for(let k=BMBOX.length-1;k>=0;k--) if(Math.abs(BMBOX[k][0]-x)<.35&&Math.abs(BMBOX[k][1]-z)<.35) BMBOX.splice(k,1); }
  for(let k=TREES.length-1;k>=0;k--){ const t=TREES[k]; if(t.x<x0-1.5||t.x>x1+1.5||t.z<z0-1.5||t.z>z1+1.5) continue; if(t.mt){ instPut(t.mt,t.k,Z); instPut(t.mc,t.k,Z); } if(t.col) t.col.h=0; t.gone=1; TREES.splice(k,1); }
  return spots.length; }
for(const p of WZPZ) wzClear(...p.c);
wzClear(WZYD.x0-4,WZYD.x1+4,WZYD.z0-4,WZYD.z1+10); wzClear(WZDEP.x0-3,WZDEP.x1+3,WZDEP.z0-4,WZDEP.z1+6); wzClear(-1164,-1150,-652.4,-648); // (and the lamp post right in front of the depot gate)

// ================= building pieces =================
const WZF={n:[0,-1],s:[0,1],e:[1,0],w:[-1,0]}, WZOPP={n:'s',s:'n',e:'w',w:'e'};
const wzFr=(fx,fz,f)=>{ const n=WZF[f]; return {fx,fz,n,a:[-n[1],n[0]],f}; }; // a front to build from, like a shop's (u along it, v into the building)
const wzFlat=(a0,b0,a1,b1,y,c)=>{ const x0=Math.min(a0,a1), x1=Math.max(a0,a1), z0=Math.min(b0,b1), z1=Math.max(b0,b1); TC.set(c); quad(batchFor((x0+x1)/2,(z0+z1)/2,'plain'),x0,y,z1,x1,y,z1,x1,y,z0,x0,y,z0,0,1,0,0,0,1,1,TC); }; // paving, paint (facing up)
const wzBox=(x,y0,z,w,h,d,c,m,col)=>pbox(x,y0,z,w,h,d,c,m,col);
// the signs: one canvas of 2 x 10 panels for every plaza, yard and depot sign, lit at night like the shops' own
const WZSG={can:document.createElement('canvas'),b:{p:[],n:[],u:[],c:[]},rows:10};
WZSG.can.width=1024; WZSG.can.height=WZSG.rows*128; WZSG.tex=new THREE.CanvasTexture(WZSG.can); WZSG.tex.anisotropy=MAXANI;
WZSG.m=new THREE.MeshLambertMaterial({map:WZSG.tex,emissiveMap:WZSG.tex,emissive:0x000000});
const WZSIGNS=[ // [title, small line, panel, ink, accent]
  ['QUEENSWAY PLAZA','PHARMACY · PIZZA · NAILS · CHEQUES','#1d2a44','#ffffff','#e0a33a'],['GAS & GO','GAS · SNACKS · ICE · PROPANE','#d7262e','#ffffff','#ffd43b'],
  ['REGULAR 1.59   DIESEL 1.71','PRICES SUBJECT TO VIBES','#15161a','#ffb020','#ffb020'],['SHEPPARD CENTRE','SPORTING GOODS · SHOES · PHO · DENTAL','#2a2f3a','#ffffff','#4cd3a5'],
  ['VIC PARK PLAZA','GAS & GO · SCARBOROUGH CUSTOMS','#3a1f2a','#ffffff','#ffc23d'],['GAGE SALVAGE','WE BUY SCRAP · CASH PAID · NO TRESPASSING','#141414','#ffc23d','#ffc23d'],
  ['VAULTLINE','SECURE LOGISTICS · AUTHORIZED VEHICLES ONLY','#0d2b52','#ffffff','#7fd6ff'],['QUEENSWAY NAILS & SPA','GEL · ACRYLIC · WALK-INS','#f7d9e3','#7a1f45','#c2185b'],
  ['CHEQUE MATE CASH','PAYDAY LOANS · WE NEVER ASK WHY','#ffd400','#141414','#141414'],['BUBBLE TEA LAB','TAPIOCA · SLUSH · 20% SUGAR OR 200%','#e9f6f1','#1f6f5a','#3fb5a3'],
  ['KIPLING KARATE','KIDS · ADULTS · FIRST CLASS FREE','#c8102e','#ffffff','#141414'],['WILLOWDALE DENTAL','NEW PATIENTS WELCOME · WE TAKE INSURANCE','#ffffff','#1f4e8c','#4fc3f7'],
  ['KARAOKE PALACE','PRIVATE ROOMS · OPEN TIL 4','#1d0f2e','#ff2d75','#33e1ff'],['PHO SHEPPARD','BIG BOWLS · SMALL PRICES','#f2b134','#3a1f0f','#c8102e'],
  ['TAX PREP 6IX','REFUNDS FAST · QUESTIONS SLOW','#2f6b3a','#ffffff','#ffd43b'],['FOR LEASE','RETAIL UNIT · 1,200 SQ FT · 416-555-0199','#f4f1ea','#c8102e','#c8102e'],
  ['TEDDY\'S TOWING','IMPOUND LOT · OPEN 24 HOURS · CASH ONLY','#1b1d22','#ffc23d','#ffc23d']];
const WZSN={}; WZSIGNS.forEach((s,i)=>{ WZSN[s[0]]=i; });
function wzSignDraw(){ const x=WZSG.can.getContext('2d'); x.clearRect(0,0,1024,WZSG.can.height);
  WZSIGNS.forEach(([t,l,bg,ink,ac],k)=>{ const ox=(k%2)*512, oy=(k>>1)*128; x.fillStyle=bg; x.fillRect(ox,oy,512,128); x.fillStyle=ac; x.fillRect(ox+10,oy+10,492,4); x.fillRect(ox+10,oy+114,492,4);
    x.fillStyle=ink; x.textAlign='center'; x.textBaseline='middle'; x.font='60px Anton, Impact, sans-serif'; x.fillText(t,ox+256,oy+54,476);
    x.font='800 18px Archivo, sans-serif'; x.globalAlpha=.88; x.fillText(l,ox+256,oy+96,470); x.globalAlpha=1; });
  WZSG.tex.needsUpdate=true; }
wzSignDraw(); if(document.fonts&&document.fonts.ready) document.fonts.ready.then(wzSignDraw);
function wzSignQ(F,nm,u0,u1,y0,y1,v){ const k=WZSN[nm]||0, P0=toW(F,u0,v), P1=toW(F,u1,v), n=F.n, cu=k%2*.5, rv=1-(k>>1)/WZSG.rows, U0=cu+.008, U1=cu+.492, V1=rv-.02/WZSG.rows, V0=rv-.98/WZSG.rows;
  quad(WZSG.b,P1[0],y0,P1[1],P0[0],y0,P0[1],P0[0],y1,P0[1],P1[0],y1,P1[1],n[0],0,n[1],U0,V0,U1,V1,TC.set('#ffffff')); } // reads left to right from out front
// a plaza unit that isn't one of the game's shops: shell, a lit window display, a sign and an awning, and you can't go in
function wzUnit(x,z,f,W,D,nm,col,trim,awn){ const F=wzFr(x,z,f), hw=W/2, H=4.8, T=.3, R=seedR(Math.round(x*7+z*13));
  lbox(F,-hw,hw,D-T,D,0,H,'plain',col); lbox(F,-hw,-hw+T,0,D,0,H,'plain',col); lbox(F,hw-T,hw,0,D,0,H,'plain',col); lbox(F,-hw,hw,0,D,H,H+.3,'roof','#5e5b58');
  lbox(F,-hw,hw,0,T,0,.9,'plain',trim); lbox(F,-hw,hw,0,T,3.2,H,'plain',col); lbox(F,-hw+.15,hw-.15,.1,.2,.9,3.2,'sglass','#ffffff');
  lbox(F,-hw+T,hw-T,1.5,1.7,.9,3.2,'plain','#2e2b28'); lbox(F,-hw+T,hw-T,.3,1.5,.85,.9,'plain','#d9d4c8'); // the back of the window, and its shelf
  for(let u=-hw+.9;u<hw-.9;u+=1.1+R()*.8){ const w=.4+R()*.4, h=.3+R()*1.2; lbox(F,u,u+w,.5,1.1,.9,.9+h,'plain',PRODC[R()*PRODC.length|0]); }
  lbox(F,-1.15,-1.0,-.05,T+.05,0,2.6,'plain','#222'); lbox(F,1.0,1.15,-.05,T+.05,0,2.6,'plain','#222'); lbox(F,-1.0,1.0,.12,.18,0,2.6,'plain','#3a3d44'); // a door, shut
  lbox(F,-hw-.1,hw+.1,-.15,0,H-.05,H+.35,'plain',trim); wzSignQ(F,nm,-hw+.5,hw-.5,3.32,H-.1,-.03);
  const A=toW(F,-hw,0), B=toW(F,hw,D); addCollider(Math.min(A[0],B[0]),Math.max(A[0],B[0]),Math.min(A[1],B[1]),Math.max(A[1],B[1]),H);
  const c=toW(F,0,0); if(awn) awning(c[0],c[1],W-.8,f,awn,2.75); BMBOX.push([(A[0]+B[0])/2,(A[1]+B[1])/2,Math.abs(A[0]-B[0]),Math.abs(A[1]-B[1]),H]); }
// a plaza's sign by the road: two posts, a cabinet lit both sides, a planter round its feet
function wzPylon(x,z,f,nm,h,nm2){ const F=wzFr(x,z,f), B=wzFr(x,z,WZOPP[f]), H=h||7;
  for(const s of [-1,1]) lbox(F,s*2.6-.2,s*2.6+.2,-.2,.2,0,H-1.7,'plain','#3a3d44',true);
  lbox(F,-3.3,3.3,-.35,.35,H-1.8,H,'plain','#1d2330'); lbox(F,-3.4,3.4,-.4,.4,H,H+.14,'plain','#c9ced3');
  for(const G of [F,B]){ wzSignQ(G,nm,-3.18,3.18,H-1.7,H-.08,-.36); if(nm2) wzSignQ(G,nm2,-2.4,2.4,H-3.3,H-2.1,-.12); }
  if(nm2) lbox(F,-2.5,2.5,-.1,.1,H-3.4,H-2.0,'plain','#15161a');
  lbox(F,-3.5,3.5,-.7,.7,0,.45,'plain','#b9b3a8',.45); lbox(F,-3.3,3.3,-.5,.5,.45,.5,'plain','#4f6b3a'); }
// a light pole in a parking lot: the pole, a two-headed arm, lamps that glow
function wzPole(x,z){ wzBox(x,0,z,.28,8.6,.28,'#3a3d44','plain',8.6); wzBox(x,.0,z,.7,.5,.7,'#9c978e','plain',.5); wzBox(x,8.5,z,3.4,.16,.2,'#3a3d44');
  for(const s of [-1,1]){ wzBox(x+s*1.6,8.3,z,.7,.22,.42,'#2b2f36'); wzBox(x+s*1.6,8.27,z,.56,.04,.3,'#fff3d6','neon'); } }
// parking: stalls in a row, white lines between them; each stall goes on the plaza's list for parked cars
function wzStalls(Q,x0,z0,n,dx,dz,lx,lz,h){ for(let k=0;k<=n;k++){ const x=x0+dx*k, z=z0+dz*k; if(dx) wzFlat(x-.06,Math.min(z,z+lz),x+.06,Math.max(z,z+lz),.05,'#e8e6e0'); else wzFlat(Math.min(x,x+lx),z-.06,Math.max(x,x+lx),z+.06,.05,'#e8e6e0'); }
  for(let k=0;k<n;k++) Q.stalls.push({x:x0+dx*(k+.5)+lx/2,z:z0+dz*(k+.5)+lz/2,h}); }
// a sign on a post by the sidewalk (Teddy's impound)
function wzPost(x,z,f,nm){ const F=wzFr(x,z,f); lbox(F,-.12,.12,-.12,.12,0,3.4,'plain','#3a3d44',true); lbox(F,-1.7,1.7,-.06,.06,2.1,3.3,'plain','#1b1d22'); wzSignQ(F,nm,-1.62,1.62,2.16,3.24,-.07); wzSignQ(wzFr(x,z,WZOPP[f]),nm,-1.62,1.62,2.16,3.24,-.07); }
// a gas station canopy over pump islands (the islands run along z if alongZ): lit underneath, red and white fascia
function wzCanopy(x0,x1,z0,z1,isl,alongZ){ const cx=(x0+x1)/2, cz=(z0+z1)/2, w=x1-x0, d=z1-z0, y=5.2;
  wzBox(cx,y,cz,w,.5,d,'#f2f2f2'); for(const [px,pz,pw,pd] of [[cx,z0,w+.3,.3],[cx,z1,w+.3,.3],[x0,cz,.3,d],[x1,cz,.3,d]]){ wzBox(px,y+.5,pz,pw,.7,pd,'#d7262e'); wzBox(px,y+1.2,pz,pw,.16,pd,'#f2f2f2'); }
  for(let x=x0+2.5;x<x1-1;x+=4) for(let z=z0+2.5;z<z1-1;z+=4) wzBox(x,y-.05,z,1.4,.05,1.4,'#fff6e0','neon');
  const Fn=wzFr(cx,z1+.16,'s'), Fs=wzFr(cx,z0-.16,'n'); wzSignQ(Fn,'GAS & GO',-3.2,3.2,y+.52,y+1.18,-.05); wzSignQ(Fs,'GAS & GO',-3.2,3.2,y+.52,y+1.18,-.05);
  for(const [ix,iz] of isl){ const L=8.4, iw=alongZ?1.5:L, id=alongZ?L:1.5; wzBox(ix,0,iz,iw,.22,id,'#bdb7ab','plain',.22);
    wzBox(ix,0,iz,.6,y,.6,'#e9e6df','plain',y); wzBox(ix,y-1.4,iz,.7,.3,.7,'#d7262e');
    for(const s of [-1,1]){ const px=alongZ?ix:ix+s*2.6, pz=alongZ?iz+s*2.6:iz; wzBox(px,.22,pz,alongZ?.7:1.1,1.75,alongZ?1.1:.7,'#f4f1ea','plain',1.97); wzBox(px,1.6,pz,alongZ?.74:1.14,.4,alongZ?1.14:.74,'#d7262e');
      for(const t of [-1,1]){ const sx=alongZ?px+t*.38:px, sz=alongZ?pz:pz+t*.38; wzBox(sx,1.12,sz,alongZ?.04:.5,.34,alongZ?.5:.04,'#7fd6ff','neon'); wzBox(alongZ?px+t*.4:px+.42,.5,alongZ?pz+.42:pz+t*.4,.06,.9,.06,'#15161a'); } }
    for(const s of [-1,1]) wzBox(alongZ?ix:ix+s*(L/2+.3),0,alongZ?iz+s*(L/2+.3):iz,.26,1.0,.26,'#e3b23c','plain',1); }
  BMBOX.push([cx,cz,w,d,6]); }

// ================= Queensway Plaza, Etobicoke: Kipling Gas & Go, and a strip of shops =================
{ const Q=WZPZ[0];
  wzFlat(-1187.6,-50,-1150,-12.4,.038,'#a39e95'); wzFlat(-1150,-42.6,-1062,-12.4,.036,'#4b4c50'); wzFlat(-1148.2,-46,-1074.8,-42.6,.044,'#c3bdb3'); wzFlat(-1172,-40,-1160,-37.6,.044,'#c3bdb3');
  wzFlat(-1148,-70,-1075,-58.2,.036,'#55565a'); // the lane round the back
  wzCanopy(-1184,-1150,-32,-16,[[-1174,-24],[-1160,-24]],true);
  { const S=wzShop('Kipling Gas & Go'); if(S){ lbox(S,-S.W/2-.1,S.W/2+.1,-.2,S.D,S.H+.3,S.H+1.1,'plain','#d7262e'); lbox(S,-S.W/2-.1,S.W/2+.1,-.22,-.18,S.H+.5,S.H+.62,'plain','#f2f2f2');
    wzBox(-1173.2,0,-38.8,1.2,1.15,.8,'#f4f6f7','plain',1.15); wzBox(-1173.2,.85,-38.38,1.0,.22,.04,'#2a7fd4'); wzBox(-1158.6,0,-38.9,1.3,1.7,.9,'#9aa1a6','plain',1.7); } } // ice and propane by the door
  wzUnit(-1142.05,-46,'s',11.9,12,'QUEENSWAY NAILS & SPA','#d9cfc1','#7a1f45','#c2185b'); wzUnit(-1130.05,-46,'s',11.9,12,'CHEQUE MATE CASH','#d9cfc1','#2b2b2b','#ffd400');
  wzUnit(-1093.05,-46,'s',11.9,12,'BUBBLE TEA LAB','#d9cfc1','#1f6f5a','#3fb5a3'); wzUnit(-1080.95,-46,'s',11.9,12,'FOR LEASE','#d9cfc1','#6b6f75',null);
  wzBox(-1111.5,5.1,-52.1,73.4,.25,12.4,'#6d6a66'); wzBox(-1111.5,5.1,-46.15,73.4,1.0,.3,'#8c3b2f'); wzBox(-1111.5,6.1,-46.15,73.6,.12,.36,'#d9cfc1'); // one roofline over the whole strip
  BMBOX.push([-1117.6,-52,12,12,5],[-1105.4,-52,12,12,5],[-1166,-45,12,10,5]);
  for(const [x,z] of [[-1140,-61],[-1090,-61]]){ wzBox(x,0,z,2.2,1.4,1.4,'#2f6b3a','plain',1.4); wzBox(x,1.4,z,2.3,.1,1.5,'#24502c'); }
  // one row nose-in at the shops, a driving lane, a double row with the light poles down the middle, a lane out to The Queensway
  wzStalls(Q,-1147,-42.6,26,2.9,0,0,5.2,Math.PI); wzStalls(Q,-1147,-25.2,26,2.9,0,0,-5.2,0); wzStalls(Q,-1147,-25.2,26,2.9,0,0,5.2,Math.PI);
  for(const x of [-1126.7,-1094.8,-1071.6]) wzPole(x,-25.2);
  wzPylon(-1112,-15.4,'s','QUEENSWAY PLAZA',7.4); wzPylon(-1186,-14.6,'s','GAS & GO',6.4,'REGULAR 1.59   DIESEL 1.71');
  BMROADS.push({pts:[[-1187.6,-31],[-1062,-31]],w:37,col:'#3d434e'}); }

// ================= Sheppard Centre, North York =================
{ const Q=WZPZ[1];
  wzFlat(33,-1156.6,112,-1132.4,.036,'#4b4c50'); wzFlat(34.8,-1160,109.4,-1156.6,.044,'#c3bdb3'); wzFlat(35,-1184,109,-1172.2,.036,'#55565a');
  wzUnit(41.1,-1160,'s',11.9,12,'WILLOWDALE DENTAL','#e6e1d6','#1f4e8c','#4fc3f7'); wzUnit(53.4,-1160,'s',11.9,12,'KARAOKE PALACE','#e6e1d6','#1d0f2e','#ff2d75');
  wzUnit(90.85,-1160,'s',11.9,12,'PHO SHEPPARD','#e6e1d6','#3a1f0f','#f2b134'); wzUnit(103.05,-1160,'s',11.9,12,'TAX PREP 6IX','#e6e1d6','#2f6b3a','#2f6b3a');
  wzBox(72.1,5.1,-1166.1,74.4,.25,12.4,'#6d6a66'); wzBox(72.1,5.1,-1160.15,74.4,1.0,.3,'#2a2f3a'); wzBox(72.1,6.1,-1160.15,74.6,.12,.36,'#e6e1d6');
  BMBOX.push([66,-1166,12,12,5],[78.4,-1166,12,12,5]);
  wzStalls(Q,35,-1156.6,26,2.9,0,0,5.2,Math.PI); wzStalls(Q,35,-1144.4,26,2.9,0,0,5.2,0);
  for(const x of [52.4,92.6]) wzPole(x,-1138.3);
  wzPylon(118,-1134.4,'s','SHEPPARD CENTRE',7.4);
  BMROADS.push({pts:[[33,-1144.5],[112,-1144.5]],w:24,col:'#3d434e'}); }

// ================= Vic Park Plaza, Scarborough: a gas station and a body shop =================
{ const Q=WZPZ[2];
  wzFlat(972.4,-627.6,1008,-586,.038,'#a39e95'); wzFlat(972.4,-586,988.6,-546,.036,'#4b4c50'); wzFlat(988.6,-604,990,-588,.044,'#c3bdb3');
  wzCanopy(974,989,-626,-606,[[977.6,-616],[985.4,-616]],true);
  { const S=wzShop('Vic Park Gas & Go'); if(S){ lbox(S,-S.W/2-.1,S.W/2+.1,-.2,S.D,S.H+.3,S.H+1.1,'plain','#d7262e'); lbox(S,-S.W/2-.1,S.W/2+.1,-.22,-.18,S.H+.5,S.H+.62,'plain','#f2f2f2');
    wzBox(989.2,0,-603.6,.8,1.15,1.2,'#f4f6f7','plain',1.15); wzBox(989.2,0,-589.6,.9,1.7,1.3,'#9aa1a6','plain',1.7); } }
  wzStalls(Q,973.4,-584,12,0,2.9,5.2,0,Math.PI/2);
  wzPole(972.9,-566.6); wzPylon(971,-592,'w','VIC PARK PLAZA',7.2); wzPylon(971,-621,'w','GAS & GO',6.4,'REGULAR 1.59   DIESEL 1.71');
  BMBOX.push([995,-597,10,12,5]); BMROADS.push({pts:[[972.4,-586],[1008,-586]],w:44,col:'#3d434e'}); }

// ================= Gage Salvage: a scrapyard on Eglinton West (The Wagon) =================
// chain-link fences: one see-through material for all of them, posts and a top rail, and walls you can't walk through
const WZFN={b:{p:[],n:[],u:[],c:[]},m:new THREE.MeshLambertMaterial({map:canvasTex(64,64,(x)=>{ x.clearRect(0,0,64,64); x.strokeStyle='#b9bec4'; x.lineWidth=3; for(let k=-64;k<=64;k+=16){ x.beginPath(); x.moveTo(k,0); x.lineTo(k+64,64); x.stroke(); x.beginPath(); x.moveTo(k+64,0); x.lineTo(k,64); x.stroke(); } },true),alphaTest:.5,side:THREE.DoubleSide})};
function wzFence(x0,z0,x1,z1,h){ const L=hyp(x1-x0,z1-z0), nx=(z1-z0)/L, nz=-(x1-x0)/L; TC.set('#ffffff'); quad(WZFN.b,x0,0,z0,x1,0,z1,x1,h,z1,x0,h,z0,nx,0,nz,0,0,L/1.6,h/1.6,TC);
  for(let s=0;s<=L+.01;s+=3){ const t=Math.min(1,s/L); wzBox(x0+(x1-x0)*t,0,z0+(z1-z0)*t,.1,h+.1,.1,'#8c9096'); }
  wzBox((x0+x1)/2,h,(z0+z1)/2,Math.abs(x1-x0)+.08,.07,Math.abs(z1-z0)+.08,'#8c9096');
  addCollider(Math.min(x0,x1)-.08,Math.max(x0,x1)+.08,Math.min(z0,z1)-.08,Math.max(z0,z1)+.08,h,true); }
{ const Y=WZYD, gx=WZWAG.gx, R=seedR(77);
  wzFlat(Y.x0,Y.z0,Y.x1,Y.z1,.036,'#7a7268'); wzFlat(gx-6,Y.z1,gx+6,-652.4,.036,'#55565a');
  wzFence(Y.x0,Y.z0,Y.x1,Y.z0,2.6); wzFence(Y.x0,Y.z0,Y.x0,Y.z1,2.6); wzFence(Y.x1,Y.z0,Y.x1,Y.z1,2.6); wzFence(Y.x0,Y.z1,gx-6,Y.z1,2.6); wzFence(gx+6,Y.z1,Y.x1,Y.z1,2.6);
  for(const s of [-1,1]) wzBox(gx+s*6.4,0,Y.z1,.5,6,.5,'#2b2b2b','plain',6); wzBox(gx,5.2,Y.z1,13.4,1.6,.4,'#141414');
  wzSignQ(wzFr(gx,Y.z1+.21,'s'),'GAGE SALVAGE',-6,6,5.28,6.72,0); wzSignQ(wzFr(gx,Y.z1-.21,'n'),'GAGE SALVAGE',-6,6,5.28,6.72,0);
  // the site office, a trailer up on blocks, with steps
  wzBox(-1105,.5,-669,14,3,5.6,'#e6e1d6','plain',3.5); wzBox(-1105,3.5,-669,14.3,.2,5.9,'#6d6a66'); for(let k=0;k<4;k++) wzBox(-1111+k*4,0,-669,.6,.5,5,'#6b6f75');
  wzBox(-1101,1.6,-666.15,1.8,1.1,.06,'#bcdbe8','sglass'); wzBox(-1108,1.6,-666.15,1.8,1.1,.06,'#bcdbe8','sglass'); wzBox(-1104.6,.5,-666.1,1.0,2.1,.08,'#5a3d28');
  for(let k=0;k<3;k++) wzBox(-1104.6,k*.17,-665.5+k*.0-.3*k,1.2,.17,.9,'#8c9096','plain',.5);
  // shipping containers along the west fence, two stacked
  for(const [z,y,c] of [[-684,0,'#b8432e'],[-699,0,'#1f4e8c'],[-699,2.6,'#3e6b4a'],[-714,0,'#e3b23c']]) { wzBox(-1110.5,y,z,2.44,2.6,12.2,c,'plain',y?0:y+2.6); for(let q=-5.5;q<=5.5;q+=1) wzBox(-1109.26,y+.15,z+q,.04,2.3,.12,c); }
  // scrap: crushed cars stacked at the back, in every colour they used to be
  for(const [x0,x1] of [[-1106,-1086],[-1058,-1040]]) for(let x=x0;x<x1;x+=4.6){ const n=2+(R()*3|0); for(let k=0;k<n;k++){ const c=pick(['#7a1f24','#2b2f36','#c9ccd1','#1f4e8c','#3e6b4a','#8a6a4a','#e3b23c','#5a4a3f']); TC.set(c); wzBox(x+R()*.6,k*1.05,-722+R()*.8,4.2,1.0,2.1,c,'plain',k?0:3.2); } }
  // a tire pile, oil drums, and the crane with its magnet
  for(let k=0;k<7;k++) wzBox(-1092+(k%3)*1.0,Math.floor(k/3)*.32,-682+(k%2)*.4,.9,.32,.9,'#1b1c1f','plain',k<3?1:0);
  for(let k=0;k<5;k++) wzBox(-1046+k*.75,0,-674,.6,.9,.6,pick(['#2f6b3a','#1f4e8c','#7a1f24']),'plain',.9);
  wzBox(-1044,0,-704,1.6,1.2,1.6,'#3a3d44','plain',1.2); wzBox(-1044,1.2,-704,1.0,13,1.0,'#e3b23c','plain',14); wzBox(-1053,13.6,-704,20,.9,.9,'#e3b23c'); wzBox(-1061,9.5,-704,.06,4.1,.06,'#15161a'); wzBox(-1061,8.9,-704,1.6,.6,1.6,'#2b2b2b');
  for(const [x,z] of [[-1113,-726],[-1037,-726],[-1113,-664]]){ wzBox(x,0,z,.25,9,.25,'#3a3d44','plain',9); wzBox(x,8.8,z,1.4,.5,.5,'#2b2f36'); wzBox(x,8.78,z+(z>-700?-.26:.26),1.2,.36,.04,'#fff3d6','neon'); }
  BMBOX.push([-1105,-669,14,5.6,4],[-1110.5,-699,2.4,42,5],[-1096,-722,20,3,3],[-1049,-722,18,3,3]); BMROADS.push({pts:[[Y.x0,(Y.z0+Y.z1)/2],[Y.x1,(Y.z0+Y.z1)/2]],w:Y.z1-Y.z0,col:'#4a4640'}); }

// ================= the Vaultline depot (Online heist) =================
// a fenced yard with a gate and a barrier arm, a warehouse with a roll-up door, the cash cage at the back, the counting office
{ const D=WZDEP, [wx0,wx1,wz0,wz1]=D.wh, H=9, gx=D.gate.x;
  wzFlat(D.x0,D.z0,D.x1,D.z1,.036,'#55565a'); wzFlat(gx-6,D.z1,gx+6,-652.4,.036,'#4b4c50'); wzFlat(wx0,wz0,wx1,wz1,.042,'#8f969e');
  wzFence(D.x0,D.z0,D.x1,D.z0,3.2); wzFence(D.x0,D.z0,D.x0,D.z1,3.2); wzFence(D.x1,D.z0,D.x1,D.z1,3.2); wzFence(D.x0,D.z1,gx-6,D.z1,3.2); wzFence(gx+6,D.z1,D.x1,D.z1,3.2);
  for(let k=0;k<D.x1-D.x0;k+=2.2) wzBox(D.x0+k,3.2,D.z1,.05,.5,.05,'#8c9096');
  // the warehouse: walls with the loading door in the front, a roof, a sign
  const wall=(x0,x1,z0,z1,y0,y1,c)=>{ wzBox((x0+x1)/2,y0,(z0+z1)/2,x1-x0,y1-y0,z1-z0,c||'#c9ccd1'); if(y0<.5) addCollider(x0,x1,z0,z1,y1); };
  wall(wx0,wx1,wz0,wz0+.4,0,H); wall(wx0,wx0+.4,wz0,wz1,0,H); wall(wx1-.4,wx1,wz0,wz1,0,H); wall(wx0,D.door[0],wz1-.4,wz1,0,H); wall(D.door[1],wx1,wz1-.4,wz1,0,H); wall(D.door[0],D.door[1],wz1-.4,wz1,5.6,H);
  wzBox((wx0+wx1)/2,H,(wz0+wz1)/2,wx1-wx0+.4,.35,wz1-wz0+.4,'#6d6a66'); wzBox((wx0+wx1)/2,H-.45,wz1+.05,wx1-wx0,.3,.2,'#0d2b52');
  { TC.set('#8f969e'); quad(batchFor((wx0+wx1)/2,(wz0+wz1)/2,'plain'),wx0,H-.01,wz0,wx1,H-.01,wz0,wx1,H-.01,wz1,wx0,H-.01,wz1,0,-1,0,0,0,1,1,TC); } // the ceiling, seen from inside
  for(let z=wz0+3.5;z<wz1-1;z+=5.5) wzBox((wx0+wx1)/2,H-.35,z,wx1-wx0-6,.08,.45,'#fff6e0','neon');
  wzBox((D.door[0]+D.door[1])/2,5.0,wz1-.2,D.door[1]-D.door[0]+.4,.6,.5,'#3a3d44'); for(const x of D.door) wzBox(x,0,wz1+.05,.3,5.6,.3,'#e3b23c');
  wzSignQ(wzFr(-1152.5,wz1+.06,'s'),'VAULTLINE',-6.2,6.2,5.5,8.2,0);
  // racks of boxes along the side walls, a forklift, yellow lines at the door
  const R=seedR(311); for(const [x0,x1,z0,z1] of [[-1181.6,-1180,-709,-699.5],[-1148,-1146.4,-710,-699.5]]){ const cx=(x0+x1)/2;
    for(const z of [z0+.1,z1-.1,(z0+z1)/2]) for(const x of [x0+.1,x1-.1]) wzBox(x,0,z,.12,4.6,.12,'#2a5fa8');
    for(const y of [.15,1.6,3.05]){ wzBox(cx,y,(z0+z1)/2,x1-x0,.08,z1-z0,'#e3b23c'); for(let z=z0+.7;z<z1-.6;z+=1.3+R()*.4) if(R()<.8){ const h=.5+R()*.6; wzBox(cx,y+.08,z,x1-x0-.3,h,.9+R()*.3,pick(['#b08a5a','#a47e4f','#c19a68','#3e7a4a'])); } }
    addCollider(x0,x1,z0,z1,4.6); }
  wzBox(-1163,.3,-705,1.3,1.4,2.4,'#e3b23c','plain',2.2); wzBox(-1163,1.7,-705.6,1.2,1.2,.9,'#3a3d44'); wzBox(-1163,0,-703.5,1.0,2.9,.12,'#2b2b2b'); for(const s of [-.32,.32]) wzBox(-1163+s,.1,-702.7,.12,.06,1.3,'#8c9096');
  for(const s of [-1,1]) for(const z of [-705.9,-704.1]) wzBox(-1163+s*.72,0,z,.2,.56,.56,'#15161a');
  wzFlat(D.door[0],wz1-2.2,D.door[1],wz1-1.95,.046,'#e3b23c'); wzFlat(D.door[0],wz1-.4,D.door[0]+.25,wz1-2.2,.046,'#e3b23c'); wzFlat(D.door[1]-.25,wz1-.4,D.door[1],wz1-2.2,.046,'#e3b23c');
  // inside: the cage (chain-link, a locked gate), pallets of cash in plastic, the counting office with its windows
  const C=D.cage; wzFence(C[0],C[2],C[0],C[3],3); wzFence(C[1],C[2],C[1],C[3],3); wzFence(C[0],C[3],D.cdoor[0],C[3],3); wzFence(D.cdoor[1],C[3],C[1],C[3],3);
  D.gm=new THREE.Mesh(new THREE.BoxGeometry(D.cdoor[1]-D.cdoor[0],2.9,.08),new THREE.MeshLambertMaterial({map:WZFN.m.map,alphaTest:.5,side:THREE.DoubleSide,color:'#d9dde1'}));
  D.gm.position.set((D.cdoor[0]+D.cdoor[1])/2,1.48,C[3]); scene.add(D.gm); D.gcol=addCollider(D.cdoor[0],D.cdoor[1],C[3]-.1,C[3]+.1,3);
  for(const [x,z] of D.cash){ wzBox(x,0,z,2.6,.16,2.2,'#8a6a4a'); wzBox(x,.16,z,2.4,1.1,2.0,'#3e7a4a','plain',1.3); wzBox(x,.16,z,2.46,1.14,2.06,'#bcdbe8','sglass'); }
  wzBox(-1153,0,-717,10,.1,10,'#3a3d44'); wall(-1158,-1148,-712.2,-711.8,0,1.1,'#5a5f66'); wzBox(-1153,1.1,-712,10,1.6,.06,'#bcdbe8','sglass'); wall(-1158.2,-1157.8,-722,-712,0,3); wzBox(-1153,3,-717,10.2,.2,10.2,'#6d6a66');
  for(const x of [-1155,-1151]) wzBox(x,0,-716,2.2,.85,1.0,'#6b4a2f','plain',.9);
  // the gate: a guard booth, a barrier arm that goes up for the right truck
  wzBox(gx+8.2,0,D.z1-2.2,2.6,2.7,2.6,'#e6e1d6','plain',2.7); wzBox(gx+8.2,2.7,D.z1-2.2,3,.2,3,'#0d2b52'); wzBox(gx+6.88,1.1,D.z1-2.2,.04,1.1,1.9,'#bcdbe8','sglass');
  wzBox(gx+6.4,0,D.z1+.2,.6,1.1,.6,'#e3b23c','plain',1.1);
  D.arm=new THREE.Group(); const at=canvasTex(64,8,(x)=>{ x.fillStyle='#f2f2f2'; x.fillRect(0,0,64,8); x.fillStyle='#d7262e'; x.fillRect(0,0,32,8); },true); at.repeat.set(5.3,1);
  const arm=new THREE.Mesh(new THREE.BoxGeometry(11.6,.16,.16),new THREE.MeshLambertMaterial({map:at})); arm.position.x=-5.8; arm.castShadow=true; D.arm.add(arm); // one striped pole, red and white
  D.arm.position.set(gx+6.1,1.0,D.z1+.2); scene.add(D.arm); D.acol=addCollider(gx-6,gx+6,D.z1,D.z1+.4,1.3); D.up=0; D.want=0;
  BMBOX.push([(wx0+wx1)/2,(wz0+wz1)/2,wx1-wx0,wz1-wz0,H],[gx+8.2,D.z1-2.2,2.6,2.6,3]); BMROADS.push({pts:[[D.x0,(D.z0+D.z1)/2],[D.x1,(D.z0+D.z1)/2]],w:D.z1-D.z0,col:'#3d434e'}); }
function wzGate(up){ WZDEP.want=up?1:0; }
function wzCage(open){ const D=WZDEP; D.open=!!open; D.gm.position.x=(D.cdoor[0]+D.cdoor[1])/2+(open?2.4:0); D.gcol.h=open?0:3; }

wzPost(745,-490.6,'s','TEDDY\'S TOWING'); // Teddy's tow lot (Repo Run) shares East York Collision's curb

// ================= into meshes =================
flushBatches();
for(const [B,m,sh] of [[WZSG.b,WZSG.m,false],[WZFN.b,WZFN.m,false]]){ const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(B.p,3)); g.setAttribute('normal',new THREE.Float32BufferAttribute(B.n,3));
  g.setAttribute('uv',new THREE.Float32BufferAttribute(B.u,2)); g.computeBoundingSphere(); const o=new THREE.Mesh(g,m); o.castShadow=sh; o.receiveShadow=true; scene.add(o); B.p=B.n=B.u=B.c=null; }
PLACES.push(...WZPZ.map(p=>({nm:p.nm,x:p.x,z:p.z,cat:'Landmarks',sub:p.sub})),{nm:'Gage Salvage',x:WZWAG.gx,z:WZWAG.gz,cat:'Landmarks',sub:'Scrapyard · Eglinton Ave W'},{nm:'Vaultline depot',x:WZDEP.gate.x,z:WZDEP.gate.z,cat:'Landmarks',sub:'Armoured trucks · Eglinton Ave W'});

// ================= life: parked cars at the plazas, people shopping =================
// Cars fill a plaza's stalls when you come near (the same stalls each visit), and go again once you're far off and haven't touched them.
// Shoppers are people from the city's crowd: the farthest ones walk the plaza fronts while you're there, then go back to the sidewalks.
const WZL={t:0,cars:[]};
function wzCarsIn(Q){ const R=seedR(Q.id.length*97+Q.stalls.length); let n=0; const L=Q.stalls.map(s=>[R(),s]).sort((a,b)=>a[0]-b[0]).map(q=>q[1]); // the same stalls each visit, spread over the whole lot
  for(const s of L){ if(R()>.42||n>=9) continue; if(vehicles.some(v=>!v.removed&&hyp(v.pos.x-s.x,v.pos.z-s.z)<3)) continue;
    const v=newVehicle(trafficType()==='bike'?'sedan':trafficType(),CARC[R()*CARC.length|0],'parked',s.x,s.z,s.h); if(v){ v.wzp=Q.id; WZL.cars.push(v); n++; } } Q.on=true; }
function wzCarsOut(Q){ for(let i=WZL.cars.length-1;i>=0;i--){ const v=WZL.cars[i]; if(v.wzp!==Q.id) continue; WZL.cars.splice(i,1);
    if(v.removed||v.isPlayer||v.role!=='parked'||v.busy||v.heist) continue; removeVehicle(v); } Q.on=false; }
{ const PP0=placePed; placePed=function(p,...a){ p.wzw=null; return PP0(p,...a); };
  const PS0=pedStroll; pedStroll=function(p,dt){ const W=p.wzw; if(!W) return PS0(p,dt); // a shopper: along the shop fronts, a stop at a window now and then
    if(W.wait>0){ W.wait-=dt; animLimbs(p,p.ph,0); return; } const [a,b]=W.pts, tx=a[0]+(b[0]-a[0])*W.to, tz=a[1]+(b[1]-a[1])*W.to, dx=tx-p.x, dz=tz-p.z, d=hyp(dx,dz);
    if(d<.3){ W.to=Math.random(); W.wait=Math.random()<.55?rnd(1.5,5):0; return; } const st=Math.min(d,p.sp*dt); p.x+=dx/d*st; p.z+=dz/d*st; p.h=Math.atan2(dx,dz); p.ph+=p.sp*dt*5; animLimbs(p,p.ph,.5); }; }
function wzShoppers(Q,want){ const pp=playerPos(); let have=peds.filter(p=>p.wzw&&p.wzw.id===Q.id&&p.state==='walk').length;
  for(const p of peds){ if(have>=want) break; if(p.wzw||p.state!=='walk'||hyp(p.x-pp.x,p.z-pp.z)<80) continue; const [a,b]=Q.walk, t=Math.random();
    p.wzw={id:Q.id,pts:Q.walk,to:Math.random(),wait:0}; p.x=a[0]+(b[0]-a[0])*t; p.z=a[1]+(b[1]-a[1])*t; p.off=0; p.sp=rnd(1.1,1.5); p.g.position.set(p.x,0,p.z); have++; } }
mod({
  update(dt){ WZL.t-=dt; const D=WZDEP;
    if(D.arm&&D.up!==D.want){ D.up=clamp(D.up+Math.sign(D.want-D.up)*dt*.8,0,1); D.arm.rotation.z=-D.up*1.45; D.acol.h=D.up>.6?0:1.3; }
    WZSG.m.emissive.copy(MAT.signs.emissive);
    if(WZL.t>0) return; WZL.t=.6; const pp=playerPos();
    for(const Q of WZPZ){ const d=hyp(Q.x-pp.x,Q.z-pp.z); if(!Q.on&&d<240) wzCarsIn(Q); else if(Q.on&&d>400) wzCarsOut(Q); if(d<150&&state==='play') wzShoppers(Q,Q.id==='scar'?2:4); } },
  minimap(ctx,k){ const pp=playerPos(), D=WZDEP; if(hyp(D.cx-pp.x,D.cz-pp.z)<260){ ctx.fillStyle='rgba(13,43,82,.55)'; const [a,b,c,e]=D.wh; ctx.fillRect(a,c,b-a,e-c); } },
  reset(){ for(const Q of WZPZ) if(Q.on) wzCarsOut(Q); }
});

// ================= Repo Run (a side job for Mari's cousin Teddy) =================
// A car whose owner stopped paying, parked in a driveway out in the suburbs. Take it, get past the owner, and drop it at Teddy's impound lot
// behind East York Collision. A different car, and a different owner, each time.
Object.assign(CAST,{
  Gord:{s:'#9a7a5a',p:'#3a3d46',k:'#ffdbac',hair:['#7a7064','short'],tash:'#5a4a3f',v:{voice:'male',pitch:.84,rate:1.02}},
  Linda:{s:'#e8eef4',p:'#2b2b33',k:'#f1c27d',hair:['#c9a96a','bob'],shades:true,v:{voice:'female',pitch:1.08,rate:1.12}},
  Vince:{s:'#141518',p:'#3a3d46',k:'#c68642',hair:['#15110e','short'],chain:'#c9a227',v:{voice:'male',pitch:.9,rate:1.14}},
  Sunil:{s:'#2a7fd4',p:'#c9b59a',k:'#8d5524',hair:['#15110e','short'],glasses:true,v:{voice:'male',pitch:1.02,rate:1.08}}});
for(const k of ['Gord','Linda','Vince','Sunil']) VOICES[k]=CAST[k].v;
const WZRP=[ // where (a box of subdivision streets), the car, its owner and what they shout
  {area:'Etobicoke',box:[-1840,-1210,-320,-90],t:'pickup',c:'#7a1f24',nm:'a red pickup',who:'Gord',p:4500,txt:'teddy says: red pickup, etobicoke. guy owes 11 payments and calls it "the beast". i\'m in Jobs',
    lines:['That\'s my truck! I have a GUY for this!','I\'m calling my lawyer! He\'s my brother-in-law! He does wills!']},
  {area:'North York',box:[-470,-330,-1440,-1130],t:'suv',c:'#141518',nm:'a black SUV',who:'Linda',p:5000,txt:'next one: black suv, north york. she leased it for "the school run". her kids are 30',
    lines:['Excuse me! That vehicle is ON A LEASE!','I will be leaving a review! A LONG one!']},
  {area:'Scarborough',box:[882,1008,-310,-12],t:'muscle',c:'#e3b23c',nm:'a yellow muscle car',who:'Vince',p:6000,txt:'teddy has a yellow muscle car in scarborough. owner lifts. like, a lot. good luck',
    lines:['Bro. BRO. Not the car, bro!','I just waxed that! That\'s a forty-dollar wax!']},
  {area:'Don Mills',box:[650,950,-1760,-1130],t:'sports',c:'#f2f2f2',nm:'a white sports car',who:'Sunil',p:5500,txt:'white sports car up in don mills. owner is an accountant. he will try to negotiate',
    lines:['Wait! I can restructure the payments!','Let\'s talk about this like adults! Adults with spreadsheets!']}];
const wzFree=(x,z,r)=>{ for(let i=Math.floor((x-r)/CELL);i<=Math.floor((x+r)/CELL);i++) for(let j=Math.floor((z-r)/CELL);j<=Math.floor((z+r)/CELL);j++){ const A=COL.get((i+100)*1000+j+100); if(A) for(const b of A) if(b.h>.3&&b.minx<x+r&&b.maxx>x-r&&b.minz<z+r&&b.maxz>z-r) return false; } return true; };
function wzRepoSpot(J){ const [x0,x1,z0,z1]=J.box, R=BMROADS.filter(r=>!r.hw&&r.w===8&&r.pts.length===2&&r.pts[0][1]===r.pts[1][1]&&r.pts[0][1]>z0&&r.pts[0][1]<z1&&Math.max(r.pts[0][0],r.pts[1][0])>x0&&Math.min(r.pts[0][0],r.pts[1][0])<x1&&Math.abs(r.pts[1][0]-r.pts[0][0])>40);
  for(let n=0;n<12&&R.length;n++){ const r=pick(R), a=Math.max(x0,Math.min(r.pts[0][0],r.pts[1][0])+14), b=Math.min(x1,Math.max(r.pts[0][0],r.pts[1][0])-14); if(b<=a) continue; const x=rnd(a,b), sd=Math.random()<.5?-1:1, z=r.pts[0][1]+sd*2.2;
    if(!wzFree(x,z,3)) continue; const hz=[7.5,6,5].map(d=>r.pts[0][1]+sd*d).find(q=>wzFree(x+3,q,.6)); // the owner comes out to the edge of the street
    return {x,z,h:sd<0?-Math.PI/2:Math.PI/2,hx:x+3,hz:hz==null?z-sd*3.4:hz}; }
  const a=HWY.ar.find(q=>!q.ns&&q.c>z0&&q.c<z1)||HWY.ar.find(q=>q.ns&&q.c>x0&&q.c<x1); // no side streets here: the curb of a main road
  return a&&!a.ns?{x:(x0+x1)/2,z:a.c+5.2,h:Math.PI/2,hx:(x0+x1)/2+3,hz:a.c+11}:a?{x:a.c+5.2,z:(z0+z1)/2,h:0,hx:a.c+11,hz:(z0+z1)/2+3}:{x:(x0+x1)/2,z:(z0+z1)/2,h:0,hx:(x0+x1)/2+6,hz:(z0+z1)/2}; }
mission_({id:'wzrepo',name:'Repo Run',who:'mari',side:true,need:['wagon'],at:{x:361,z:149.7,h:Math.PI/2},pay:6000,
  reward:X=>Math.round((X.p||0)*(.5+.5*clamp(X.cond==null?1:X.cond,0,1))/50)*50,
  desc:'Mari\'s cousin Teddy repossesses cars and has a bad back. Find the car out in the suburbs, get past the owner, and drop it at his impound lot in East York.',
  tell:()=>smTxt('mari','my cousin teddy does repos. he threw his back out repossessing a hot tub. he pays cash. its in Jobs'),
  go(){ sideGo(this); },
  steps(X){ const n=STORY.f.wzrp||0, J=WZRP[n%WZRP.length], S=wzRepoSpot(J); STORY.f.wzrp=n+1; X.p=J.p; smTxt('mari',J.txt);
    const set=()=>{ X.v=stCar(J.t,J.c,{x:S.x,z:S.z,h:S.h},{clear:6}); X.own=0; };
    return [
    {o:()=>X.own&&X.ow&&X.ow.hp>0?`Take ${J.nm}. The owner is not happy`:`Find ${J.nm} in ${J.area}`,tg:()=>X.v&&X.v.pos,r:3,mk:false,cp:true,ride:'hatch',b:['Repo Run',`${J.area} · ${J.nm}`],
      on(x,r){ set(); },
      tick(x){ const v=X.v; if(!stOK(v)){ stFail('That car is scrap now. Teddy can\'t sell scrap. Well, he can, but not for much.'); return false; } const pp=playerPos(), d=hyp(v.pos.x-pp.x,v.pos.z-pp.z);
        if(!X.own&&d<38){ X.own=1; X.ow=stBrawler(J.who,S.hx,S.hz,90,{dmg:6}); stSay(J.who,J.lines[0]); }
        if(P.car===v){ if(X.own&&X.ow&&X.ow.hp>0) stSay(J.who,J.lines[1]); if(Math.random()<.5) addStars(1,'Stolen car',1,1); return true; } return false; },
      mm(c,k,dot){ if(X.v) dot(X.v.pos.x,X.v.pos.z,'#ffc23d'); }},
    {o:'Take it to Teddy\'s tow lot at East York Collision, St Clair Ave E',tg:WZIMP,r:6,veh:()=>X.v,vehNm:'the car',vehWhy:'It\'s a write-off. Teddy says it was worth more before you got there.',clear:true,cp:true,ride:()=>{ X.v=stCar(J.t,J.c,ST.cpP); return X.v; },
      on(x){ stTalk([['Mari',pick(['Teddy says don\'t take the 401. Teddy says that about everything.','You got it? Teddy owes me fifty. Tell him that. He won\'t pay, but tell him.','Drive it like you didn\'t steal it. Legally, you didn\'t. Mostly.'])]],{wait:1.8}); },
      tick(x){ const v=X.v; if(X.hv!==v){ X.hv=v; X.h0=Math.max(v.hp,v.s.hp*.5); } /* how it was when you got it: dents from here on come off the pay */
        x.cond=clamp((v.hp-X.h0*.3)/(X.h0*.7),0,1); ST.bar={l:'Condition',v:x.cond,t:Math.round(x.cond*100)+'%',c:'#e2492f'}; return inMk(WZIMP.x,WZIMP.z,6,true)&&!WA.stars; },off(){ ST.bar=null; }}]; },
  end:X=>X.cond>.9?'Teddy says it\'s the cleanest repo he\'s ever seen.':X.cond>.5?'Teddy counted the dents and the cash. Mostly the cash.':'Teddy is taking photos of it for his insurance. And his scrapbook.',
  won(f,X){ const v=X.v; if(v&&P.car===v) exitCar(true); if(v&&!v.removed) fadeThen(()=>{ if(!v.removed&&P.car!==v){ v.busy=false; removeVehicle(v); } },.7);
    if(f) smLater(6,()=>smTxt('mari','teddy says you\'re a natural. he said it in a sad voice. i think he wanted it to be hard')); }});

// ================= Hopper Parcel: the Long Haul (a side job for Hopper) =================
// Three deliveries in your own car, shop to shop across the whole map, each against the clock. What you carry doesn't like bumps.
const WZPC=[{nm:'a cooler of fresh lake trout',f:1},{nm:'a four-tier wedding cake',f:1.8},{nm:'forty pounds of beef patties',f:1},{nm:'a signed hockey stick',f:.8},
  {nm:'a very unhappy cat',f:1.4},{nm:'a box of fireworks',f:1.6},{nm:'a framed photo of somebody\'s nan',f:1.2},{nm:'a karaoke machine',f:1},{nm:'six dozen bagels',f:.8}];
const wzCurb=S=>({x:S.fx+S.n[0]*(S.low?11.5:7.6),z:S.fz+S.n[1]*(S.low?11.5:7.6)}); // out front: the curb lane, or the plaza's driving lane
mission_({id:'wzhaul',name:'Long Haul',who:'hop',side:true,need:['brawl'],at:{x:270,z:149.6,h:0},pay:6000,reward:X=>Math.round((X.pay||0)/10)*10,
  desc:'Hopper Parcel: three deliveries shop to shop, right across the map and out to the suburbs, against the clock. Fragile things pay more. Bumps cost you.',
  tell:()=>smTxt('hop','NEW! Hopper Parcel is here. Deliver packages to the suburbs! Our drivers report it is "basically a road trip". Find it in Jobs.'),
  go(){ sideGo(this); },
  steps(X){ const pp=playerPos(), L=WZSH.slice(), stops=[]; L.sort((a,b)=>hyp(a.fx-pp.x,a.fz-pp.z)-hyp(b.fx-pp.x,b.fz-pp.z)); stops.push(L[Math.random()*3|0]);
    for(let k=0;k<3;k++){ const a=stops[stops.length-1], C=WZSH.filter(S=>S!==a&&!stops.includes(S)&&hyp(S.fx-a.fx,S.fz-a.fz)>520); stops.push(C.length?pick(C):pick(WZSH.filter(S=>S!==a))); }
    const B=WZPC.slice().sort(()=>Math.random()-.5), out=[]; X.pay=0; X.n=0;
    // your own car first (fetched if it's far off or wrecked, like a Hopper shift), then pick up, drop off, three times
    out.push({o:'Get in your car',tg:()=>devCar.pos,mk:false,cp:true,b:['Hopper Parcel','Long Haul · three drops · the clock starts when it\'s in the car'],
      on(){ if(P.car===devCar){ repair(devCar); return; } const v=devCar, px=P.x, pz=P.z; if(!stOK(v)||hyp(v.pos.x-px,v.pos.z-pz)>35){ stDevCar(v.pos.x,v.pos.z,v.h); if(placeOnRoad(v,px,pz,7,70,true)){ v.driver=false; v.ai='none'; v.vx=v.vz=0; v.mesh.rotation.set(0,v.h,0); } toast('Your car is nearby','gold'); } else repair(v); },
      tick:()=>P.car===devCar});
    for(let k=0;k<3;k++){ const A=stops[k], Bs=stops[k+1], pa=wzCurb(A), pb=wzCurb(Bs), dist=hyp(pa.x-pb.x,pa.z-pb.z), it=B[k], T=Math.round(50+dist/15);
      out.push({o:`Pick up ${it.nm} at ${A.nm}, ${wzArea(A)}`,tg:pa,r:5.5,veh:()=>devCar,vehNm:'your car',vehWhy:'Hopper Parcel needs a car with four wheels and a dignity.',cp:true,ride:()=>devCar,
        on(x,r){ if(r&&!stOK(devCar)){ const c=ST.cpP; stDevCar(c.x,c.z,c.h||0); } },
        tick:()=>inMk(pa.x,pa.z,5.5,true),off(){ if(ST.failing||!ST.m) return; chime(); toast('Loaded: '+it.nm,'gold'); }});
      out.push({o:`Deliver ${it.nm} to ${Bs.nm}, ${wzArea(Bs)}`,tg:pb,r:5.5,T,late:pick(['Too late. The customer gave you one star and a long paragraph.','Late. Hopper has docked you and also sent you a sad emoji.','The customer left. With the receipt.']),veh:()=>devCar,vehNm:'your car',vehWhy:'The parcel is in your car, and your car is a crater.',
        on(x){ x.h0=devCar.hp; x.hit=0; },
        tick(x,dt){ const v=devCar, dh=Math.max(0,(x.h0==null?v.hp:x.h0)-v.hp); x.h0=v.hp; if(dh>.5){ x.hit=(x.hit||0)+dh*it.f; if(dh>4) toast(pick(['Something in the back went "crunch"','The parcel made a noise','Careful! Fragile!']),''); }
          const c=clamp(1-(x.hit||0)/60,0,1); ST.bar={l:it.f>1.3?'Fragile':'Parcel',v:c,t:Math.round(c*100)+'%',c:'#14b8a6',bad:.25};
          if(inMk(pb.x,pb.z,5.5,true)){ const p=Math.round((260+dist*1.05)*(.6+.4*it.f)*(.35+.65*c)*(ST.T>T*.4?1.2:1)/10)*10; X.pay+=p; X.n++; toast(`Delivered · ${money(p)}${ST.T>T*.4?' with a tip for speed':''}`,'green'); chime(); return true; } return false; },
        off(){ ST.bar=null; }}); }
    return out; },
  end:X=>X.n>=3?'All three delivered. Hopper rates you "Parcel Pal". It means nothing.':'Delivered.',
  won(f){ STORY.f.wzhl=(STORY.f.wzhl||0)+1; if(f) smLater(6,()=>smTxt('hop','CONGRATULATIONS on your first Long Haul! Hopper Parcel drivers cover more ground than any other app. Mostly by accident. Keep going!')); }});

// ================= Online: the Vaultline depot heist =================
// Preps: take a supervisor's pass off his crew at the Sheppard Centre, and steal one of Vaultline's own trucks from a gas station in Scarborough.
// Finale: drive their truck through their gate, cut the cage open, load the cash, and haul it back across town to Rook's lockup in Leaside.
HEISTS.splice(Math.max(0,HEISTS.findIndex(h=>h.r>14)),0,{id:'depot',nm:'The Vaultline Depot',r:14,pay:70000,rp:4500,cd:3000,
  desc:'Vaultline counts the whole west end\'s cash in a warehouse on Eglinton West. Drive one of their own trucks through the gate, cut the cage open, and get it all back across town.',
  preps:[{id:'pass',nm:'The pass',d:'A Vaultline supervisor eats lunch with his crew at the Sheppard Centre in North York. Take his pass off him.'},
    {id:'truck',nm:'Their truck',d:'A Vaultline truck stops for gas at Vic Park in Scarborough. Steal it and park it on Eglinton West, near the depot.'}]});
{ const ok=hjOK; hjOK=function(H){ if(H.id==='depot') return true; return ok(H); }; }
const WZVL='#e8e4d8'; // Vaultline's paint
HPREP.depot=[J=>{ const sp={x:96,z:-1146}, X=J.x; hjLoot(J,'card',sp.x,sp.z,0);
  const spawn=J=>{ X.sp=1; X.tk=hjCar(J,'armored',WZVL,{x:104,z:-1140,h:Math.PI/2}); for(let k=0;k<4;k++){ const a=k/4*TAU+.5, g=gSpawn(sp.x+Math.sin(a)*5,sp.z+Math.cos(a)*5,a,{r:28,hp:k?100:170}); if(g){ J.gs.push(g); if(!k) X.boss=g; } } };
  return [
  {o:J=>X.sp?`Take the pass off the Vaultline supervisor · ${gLeft(J.gs)} ${gLeft(J.gs)===1?'guard':'guards'}`:'Find the Vaultline crew at the Sheppard Centre, North York',mk:false,tg:()=>X.boss&&offUp(X.boss)?{x:X.boss.x,z:X.boss.z}:sp,
   tick(J){ const pp=playerPos(); if(!X.sp&&hyp(sp.x-pp.x,sp.z-pp.z)<170) spawn(J); if(!X.sp) return false; gTick(J.gs);
     const b=X.boss; if(!b||!offUp(b)){ hjShow(J.loot[0],b?b.x:sp.x+2,b?b.z:sp.z); return true; } return false; }},
  {o:'Pick up the pass',mk:false,tg:J=>J.loot[0].taken?null:J.loot[0],
   tick(J){ if(!J.loot[0].g) hjShow(J.loot[0],sp.x+2,sp.z); if(J.st<.2) return false; hjWalk(J); gTick(J.gs); return J.loot[0].taken; }},
  {o:'Lose the cops',lead:true,tick:()=>!WA.stars}]; },
 J=>{ const sp={x:981.4,z:-616,h:Math.PI}, st=WZHST, X=J.x, live=()=>hjLive(X.v);
  return [
  {o:'Steal the Vaultline truck at Vic Park Gas & Go, Scarborough',mk:false,tg:()=>live()?X.v.pos:sp,
   tick(J){ const pp=playerPos(); if(!X.v&&hyp(sp.x-pp.x,sp.z-pp.z)<230) X.v=hjCar(J,'armored',WZVL,sp);
     if(X.v&&!live()){ hjLose(J,'The truck is wrecked. Rook needed it to look like theirs.'); return false; }
     if(X.v&&P.car===X.v){ if(!X.al){ X.al=1; hStars(J,2,'Armoured truck theft',2,sp.x,sp.z); const S=wzShop('Vic Park Gas & Go'); if(S) for(let k=0;k<2;k++){ const g=gSpawn(S.fx-2.2,S.fz+(k?1.4:-1.4),-Math.PI/2,{chase:true}); if(g) J.gs.push(g); } } return true; } return false; }},
  {o:'Lose the cops',lead:true,tick:()=>!WA.stars},
  {o:'Park the truck on Eglinton Avenue West, near the depot',tg:()=>st,r:5,
   tick(J){ if(X.v&&!live()){ hjLose(J,'The truck is wrecked.'); return false; } return P.car===X.v&&!WA.stars&&inMk(st.x,st.z,6,true); },
   off(){ if(P.car===X.v) exitCar(true); }}]; }];
HFIN.depot=J=>{ const X=J.x, D=WZDEP, st=WZHST, drop=WZHDROP, live=()=>hjLive(X.v), atLock=r=>hyp(D.lock.x-P.x,D.lock.z-P.z)<r;
  D.bags.forEach(([x,z])=>hjLoot(J,'bag',x,z,J.H.pay/D.bags.length));
  J.undo.push(()=>{ wzGate(false); wzCage(false); });
  return [
  {o:()=>WA.stars?'Lose the cops, then get in the Vaultline truck':'Get in the Vaultline truck on Eglinton West',mk:false,tg:()=>live()&&P.car!==X.v?X.v.pos:null,on(J){ X.v=hjCar(J,'armored',WZVL,st); wzGate(false); wzCage(false); },
   tick:()=>P.car===X.v&&!WA.stars},
  // two of their guards are inside, on their break: walk past them like you work there
  {o:'Drive through the depot gate and back up to the loading door. Act natural.',tg:()=>D.dock,r:6,
   on(J){ for(const [x,z,h] of [[-1152,-707,-2.4],[-1160,-719.5,.4]]){ const g=gSpawn(x,z,h,{r:5}); if(g) J.gs.push(g); } },
   tick(J){ if(X.v&&!live()&&J.lead){ hjLose(J,'The truck is gone. So is the plan.'); return false; } gTick(J.gs); const pp=playerPos(), mine=P.car===X.v||!J.lead;
     if(mine&&hyp(pp.x-D.gate.x,pp.z-D.gate.z)<28){ if(!D.want) toast('The guard waves. The arm goes up.','gold'); wzGate(true); }
     return mine&&inMk(D.dock.x,D.dock.z,6,true); }},
  {o:()=>X.cut>0?`Cutting the lock: ${Math.floor(X.cut*100)}%${atLock(2.6)?'':' · get back to the cage!'}`:'Inside: cut the lock on the cash cage',r:1.1,tg:()=>D.lock,
   on(J){ wzGate(true); X.cut=0; X.wave=0; },
   use(J){ if(X.cut>0||!atLock(1.8)||P.mode!=='foot') return false; X.cut=.001; toast('Cutting. Stay close: the alarm is wired to the cage.','gold'); return true; },
   hint(){ return X.cut>0||!atLock(1.8)||P.mode!=='foot'?null:btnK('use')+' cut the lock'; },
   tick(J,dt){ gTick(J.gs); if(!(X.cut>0)) return false; if(atLock(2.6)) X.cut+=dt/9; if(Math.random()<dt*9) flash(D.lock.x,1.2,D.lock.z,.4,'#ffd27a',.04);
     if(X.cut>.15&&!X.al){ X.al=1; alarmSfx(true,D.cx,D.cz); J.undo.push(()=>alarmSfx(false)); hStars(J,2,'Depot robbery',2,D.cx,D.cz); toast('Alarm! Depot security is coming!','red');
       for(const g of J.gs) if(g&&offUp(g)){ g.state='chase'; g.leash=150; } }
     const w=Math.floor(X.cut*3); if(w>X.wave&&X.cut<1){ X.wave=w; for(const [x,z] of [[-1153,-708],[-1150,-704]]){ const g=gSpawn(x,z,Math.PI,{chase:true}); if(g) J.gs.push(g); } }
     return X.cut>=1; },
   off(){ wzCage(true); }},
  {o:J=>`Load the cash: ${J.bags} of ${J.loot.length}`,mk:false,tg:J=>hjNext(J),on(J){ for(const L of J.loot) hjShow(L,L.x,L.z); },tick(J){ gTick(J.gs); hjWalk(J); return J.bags>=J.loot.length; }},
  {o:()=>live()&&P.car!==X.v?'Back in the truck. Get out of the yard':'Get out of the yard',mk:false,tg:()=>live()&&P.car!==X.v?X.v.pos:D.gate,
   on(J){ hStars(J,1,'Depot robbery',3,D.cx,D.cz); },tick(J){ gTick(J.gs); const pp=playerPos(); return hyp(pp.x-D.cx,pp.z-D.cz)>80; }},
  {o:'Lose the cops',lead:true,tick:()=>!WA.stars},
  {o:'Take the cash to Rook\'s lockup in Leaside',tg:()=>drop,r:6,tick:()=>!WA.stars&&inMk(drop.x,drop.z,7,true)}]; };
