// Heat Six · The city itself: blocks, buildings, roads, the lake and islands, stunt ramps, the docks, plus time of day and weather.
// ================= world generation =================
// The city is built from a fixed seed, so it's the same Toronto every time you play, and the same one for everyone online
// (saved spots and export orders point at real places). Change CITY for a different city. Normal chance comes back further down.
const CITY=437, CITYRND=Math.random;
{ let a=CITY; Math.random=()=>{ a=(a+0x6D2B79F5)|0; let t=Math.imul(a^(a>>>15),1|a); t=(t+Math.imul(t^(t>>>7),61|t))^t; return ((t^(t>>>14))>>>0)/4294967296; }; }
const DIST={};
const SETD=(k,...cells)=>{ for(const [i,j] of cells) DIST[i+','+j]=k; };
SETD('exhibit',[-6,2]); SETD('fort',[-5,2]); SETD('stadium',[-4,2]); SETD('cntower',[-3,2]); SETD('union',[-2,2]); SETD('arena',[-1,2]); SETD('market',[1,2]); SETD('distill',[4,2]); SETD('port',[6,2],[7,2]);
SETD('liberty',[-6,1],[-5,1]); SETD('clubs',[-3,1]);
SETD('qwest',[-6,0],[-5,0],[-4,0]);
SETD('park',[-5,-1],[6,-1],[2,-2],[-1,-4]); SETD('kens',[-4,-1],[-4,-2]); SETD('china',[-3,-1],[-3,-2]); SETD('cityhall',[-2,-1]); SETD('mall',[-1,-1]); SETD('square',[0,-1]);
SETD('italy',[-6,-2],[-5,-2],[-6,-3],[-5,-3]); SETD('hospital',[-2,-2]); SETD('cabbage',[4,-2],[4,-3],[4,-4]);
SETD('uoft',[-3,-3]); SETD('qpark',[-2,-3]); SETD('village',[1,-3]);
SETD('korea',[-5,-4]); SETD('stjames',[3,-4],[3,-3]); SETD('danforth',[6,-4],[7,-4],[6,-5],[7,-5]);
SETD('rom',[-2,-5]); SETD('yorkville',[-1,-5],[0,-5]); SETD('rosedale',[1,-5],[2,-5],[3,-5],[4,-5],[1,-6],[2,-6],[3,-6],[4,-6],[1,-7],[2,-7],[3,-7],[4,-7]); SETD('casa',[-3,-6]); SETD('brickworks',[5,-5]);
for(let j=-7;j<=2;j++) if(!DIST['5,'+j]) DIST['5,'+j]='valley';
const NAMES = {kens:'Kensington Market',tower:'Financial District',brick:'Corktown',cntower:'CN Tower',stadium:'SkyLid Centre',qpark:"Queen's Park",cityhall:'City Hall',park:'The Park',mid:'Downtown',annex:'The Annex',
  exhibit:'Exhibition Place',fort:'Fort York',union:'Union Station',arena:'Harbour Arena',market:'St. Lawrence Market',distill:'Distillery District',port:'Port Lands',liberty:'Liberty Village',clubs:'King West',
  qwest:'Queen West',china:'Chinatown',mall:'The Eatin\' Centre',square:'Yonge-Dundas Square',italy:'Little Italy',hospital:'Hospital Row',cabbage:'Cabbagetown',uoft:'U of T',village:'Church-Wellesley Village',
  korea:'Koreatown',stjames:'St. James Town',danforth:'The Danforth',rom:'Royal Museum',yorkville:'Yorkville',rosedale:'Rosedale',casa:'Casa Loma',brickworks:'Evergreen Brick Works',valley:'Don Valley',outer:'Toronto',riverdale:'Riverdale'};
const ISLANDN={ontario:'Ontario Place',airport:'Island Airport',centre:'Centre Island',wards:"Ward's Island",ferry:'Ferry Docks',harbourfront:'Harbourfront',sugar:'Sugar Beach',marina:'Marina',cherry:'Cherry Beach',sunnyside:'Sunnyside Beach',woodbine:'Woodbine Beach'};
const PARKN={'-5,-1':'Trinity Bellwoods','6,-1':'Riverdale Park','2,-2':'Allan Gardens','-1,-4':'Ramsden Park'};
function district(i,j){
  const s=DIST[i+','+j]; if(s) return s;
  if(i<=-7||i>=7||j<=-7) return 'outer';
  if(j<=-5||(i<=-4&&j<=-4)) return 'annex';
  if(i>=-3&&i<=1&&j>=-1&&j<=2) return 'tower';
  if(i>=2&&i<=4&&j>=-2) return 'brick';
  if(i>=6) return 'riverdale';
  return 'mid';
}
const blocks = [], parking = [], blockInfo = {};
let billboards = 0;
function solid(geo,color,x,y,z,shadow){ const m=new THREE.Mesh(geo,lam(color)); m.position.set(x,y,z); if(shadow!==false){m.castShadow=true;m.receiveShadow=true;} scene.add(m); return m; }
const TRUNK=new THREE.CylinderGeometry(.22,.32,2.4,6), CROWN=new THREE.IcosahedronGeometry(1.9,0);
const TREES=[], TREEM=[]; // TREEM: the plain trees' meshes (put away when the leafy ones are on)
function tree(x,z,s,c){ s=s||rnd(.8,1.3); TREES.push({x,z,s,c:c||pick(['#4f7f3a','#5f8f3f','#3f6f35','#6f9a44']),col:addCollider(x-.4,x+.4,z-.4,z+.4,6,true)}); }
function flushTrees(){ // the city's trees in one pair of meshes (as always); the woods out past the city in a pair for each side of town, drawn only when in view
  const G=new Map(), tm=lam('#6b4a2f'), cm=new THREE.MeshLambertMaterial({color:0xffffff}), m4=new THREE.Matrix4(), col=new THREE.Color();
  for(const t of TREES){ const g=t.out?(t.z<-906?1:t.x<-900?2:3):0; if(!G.has(g)) G.set(g,[]); G.get(g).push(t); }
  for(const g of [0,1,2,3]){ const L=G.get(g); if(!L) continue; const n=L.length; let tg=TRUNK, cg=CROWN;
    if(g){ let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9; for(const t of L){ x0=Math.min(x0,t.x); x1=Math.max(x1,t.x); z0=Math.min(z0,t.z); z1=Math.max(z1,t.z); } const bs=new THREE.Sphere(new THREE.Vector3((x0+x1)/2,4,(z0+z1)/2),Math.hypot(x1-x0,z1-z0)/2+8); tg=TRUNK.clone(); tg.boundingSphere=bs; cg=CROWN.clone(); cg.boundingSphere=bs.clone(); }
    const tr=new THREE.InstancedMesh(tg,tm,n), cr=new THREE.InstancedMesh(cg,cm,n);
    L.forEach((t,k)=>{ t.k=k; t.mt=tr; t.mc=cr; m4.makeScale(t.s,t.s,t.s); m4.setPosition(t.x,1.2*t.s,t.z); tr.setMatrixAt(k,m4); m4.makeScale(t.s,t.s*rnd(.85,1.15),t.s); m4.setPosition(t.x,3.6*t.s,t.z); cr.setMatrixAt(k,m4); cr.setColorAt(k,col.set(t.c)); });
    cr.instanceColor.needsUpdate=true; for(const m of [tr,cr]){ m.castShadow=true; m.receiveShadow=true; m.frustumCulled=!!g; m._icg=!!g; scene.add(m); TREEM.push(m); } }
}
function parkingLot(x,z){
  if(reserved(x,z,22,22)) return;
  R(x-11,z-11,22,22,'#55575c');
  for(let k=-2;k<=2;k++) gline(x+k*4.2,z-11,x+k*4.2,z-6,'#d8d8d8',.2);
  parking.push({x,z});
}
const ADS = [
  ['MAPLE GRIND','Coffee strong enough to merge onto the 401','#3b2416','#f4d9a6'],
  ['LOONIE LOANS','Fast cash. Questions never.','#ffd400','#111111'],
  ['CONDOTOPIA','300 sq ft of pure sky. From $1.9M','#1d2b53','#ffffff'],
  ['RACCOON-B-GONE','They have thumbs now. We have a plan.','#2f3b2f','#e9f1d0'],
  ['THE 6IX 96.6','Traffic, weather and heartbreak (hockey)','#c8102e','#ffffff'],
  ['SNOWBIRD AIR','Leave in February. Like everyone else.','#0f6e8c','#fff6df'],
  ['DRILL 6IX 101.9','The city, turned up','#111111','#ff3d6e'],
  ['THE DAILY BUN','News that rises','#c8102e','#f6efe2']
];
const adTex = ADS.map(a => canvasTex(512,256,(x)=>{
  x.fillStyle=a[2];x.fillRect(0,0,512,256);x.fillStyle=a[3];x.textAlign='center';
  x.font='92px Anton, Impact, sans-serif';x.fillText(a[0],256,130,480);
  x.font='800 26px Archivo, sans-serif';x.fillText(a[1],256,190,470);
  x.fillRect(40,214,432,5);
}));
const ADMATS=adTex.map(t=>new THREE.MeshLambertMaterial({map:t,emissiveMap:t,emissive:0x000000}));
function billboard(x,y,z,face){
  const mi=billboards%adTex.length; billboards++;
  const mats=[lam('#333'),lam('#333'),lam('#333'),lam('#333'),ADMATS[mi],ADMATS[mi]];
  const b=new THREE.Mesh(new THREE.BoxGeometry(16,8,.4),mats); b.position.set(x,y+7,z); b.rotation.y=face; b.castShadow=true; scene.add(b);
  const POST=new THREE.BoxGeometry(.4,3,.4);
  solid(POST,'#444',x-5*Math.cos(face),y+1.5,z+5*Math.sin(face)); solid(POST,'#444',x+5*Math.cos(face),y+1.5,z-5*Math.sin(face));
}
// a sign on a facade, facing out from the building (s: which way it faces, 'n','s','e','w'); neon: glows at night
function facadeSign(x,z,y,w,face,color){ const o={n:[0,-1],s:[0,1],e:[1,0],w:[-1,0]}[face]; const along=o[0]?[0,1]:[1,0];
  SIGNL.push([x,z,w,o,color,y]); pbox(x+o[0]*.12,y,z+o[1]*.12,along[0]?w:.18,.9,along[1]?w:.18,color,'neonF'); }
function awning(x,z,w,face,color,y){ const o={n:[0,-1],s:[0,1],e:[1,0],w:[-1,0]}[face]; y=y||2.7;
  const ax=x+o[0]*.8, az=z+o[1]*.8, aw=o[0]?1.6:w, ad=o[1]?1.6:w;
  AWNL.push([x,z,w,o,color,y]); pbox(ax,y,az,aw,.25,ad,color,'awnF'); AWN.push({minx:ax-aw/2,maxx:ax+aw/2,minz:az-ad/2,maxz:az+ad/2,y0:y,y1:y+.25}); }
const NEONC=['#ff2d75','#33e1ff','#ffe14d','#7dff6a','#ff7a1a','#c56bff','#ff4d4d'];
// rows of narrow buildings round the edge of a block: houses, shop strips, lofts
function lowrise(cx,cz,o){
  const n=o.n||4, set=o.set||22, deep=o.deep||10;
  const one=(x,z,w,d,face)=>{ const h=rnd(o.h0,o.h1), col=pick(o.pal);
    if(!building(x,z,w,d,h,o.mat||'res',col)) return;
    if(o.house) gable(x,z,w+.5,d+.5,h,rnd(2,3.5),pick(o.roofs||['#5a3e36','#4a4a4f','#6b4b3a','#3f4a52']));
    const fo={n:[0,-1],s:[0,1],e:[1,0],w:[-1,0]}[face], fx=x+fo[0]*(fo[0]?w/2:d/2), fz=z+fo[1]*(fo[1]?d/2:w/2);
    if(o.awn&&Math.random()<.75) awning(fx,fz,Math.min(w,d)*.8,face,pick(o.awn));
    if(o.signs&&Math.random()<o.signs) facadeSign(fx,fz,rnd(3.4,4.6),Math.min(w,d)*.6,face,pick(o.signC||NEONC));
    if(o.house&&Math.random()<.7) pbox(fx+fo[0]*1.1,0,fz+fo[1]*1.1,fo[0]?2:Math.min(w,d)*.6,.5,fo[1]?2:Math.min(w,d)*.6,'#8a8178',null,.5); // porch / stoop
  };
  for(const s of [-1,1]){
    for(let k=0;k<n;k++){ const w=52/n-.6; one(cx-26+52/n*(k+.5),cz+s*set,w,deep,s<0?'n':'s'); }
    for(let k=0;k<2;k++) one(cx+s*set,cz-8+k*16,deep,15.4,s<0?'w':'e');
  }
  const nt=o.trees===undefined?1:o.trees; for(let k=0;k<nt;k++) tree(cx+rnd(-9,9),cz+rnd(-9,9));
}
const HOUSEC=['#9c4a35','#b5654a','#7d3b2c','#c9b59a','#a8553f','#e3ddd2','#8e5a44','#d8c3a5','#b28c6e'];
function genBlock(cx,cz,t,i,j){
  if(t==='tower'){
    const core=(i===-2||i===-1)&&(j===0||j===1);
    if(Math.random()<.3){
      building(cx,cz,54,54,8,'res',pick(CONC));
      building(cx,cz,rnd(28,40),rnd(28,40),core?rnd(130,170):rnd(75,125),'glass',pick(GLASS));
    } else for(const qx of [-1,1]) for(const qz of [-1,1]){
      const x=cx+qx*13.5, z=cz+qz*13.5;
      if(Math.random()<.12){parkingLot(x,z);continue;}
      building(x,z,rnd(14,23),rnd(14,23),core?rnd(85,160):rnd(40,110),'glass',pick(GLASS));
    }
  } else if(t==='mid'||t==='outer'||t==='yorkville'){
    for(const qx of [-1,1]) for(const qz of [-1,1]){
      const x=cx+qx*13.5, z=cz+qz*13.5;
      if(Math.random()<(t==='outer'?.35:.22)){ if(t!=='outer') parkingLot(x,z); continue; }
      const w=rnd(16,24), tall=t==='yorkville'&&Math.random()<.4, h=tall?rnd(40,75):t==='outer'?rnd(8,20):rnd(12,36);
      building(x,z,w,rnd(16,24),h,tall?'glass':'res',tall?pick(GLASS):pick(CONC));
      if(billboards<14&&h<26&&t==='mid'&&Math.random()<.3) billboard(x,h,z,Math.random()<.5?0:Math.PI);
    }
    if(t==='yorkville') for(let k=0;k<4;k++) tree(cx+rnd(-25,25),cz+rnd(-25,25),rnd(.8,1));
  } else if(t==='brick'||t==='kens'){
    lowrise(cx,cz,{pal:t==='kens'?KENSC:BRICK,h0:t==='kens'?6:7,h1:t==='kens'?11:14,awn:t==='kens'?KENSC:null,signs:t==='kens'?.5:.15});
    if(t==='kens'){tree(cx-9,cz+9);R(cx-15,cz-15,30,30,'#8f877a');}
  } else if(t==='riverdale'){ lowrise(cx,cz,{pal:HOUSEC,h0:7,h1:11,house:true,trees:3});
  } else if(t==='annex'){ lowrise(cx,cz,{pal:HOUSEC,h0:8,h1:12,house:true,n:5,trees:4,set:21});
  } else if(t==='cabbage'){ lowrise(cx,cz,{pal:['#9c4a35','#7d3b2c','#b5654a','#a8553f','#8e5a44'],h0:7,h1:10,house:true,n:5,trees:3});
    if(i===4&&j===-2){ R(cx-14,cz-14,28,28,'#7fa35a'); pbox(cx,0,cz,10,4,7,'#a0522d',null,4); gable(cx,cz,10.5,7.5,4,3,'#5a3e36'); } // the farm barn
  } else if(t==='rosedale'){
    for(const qx of [-1,1]) for(const qz of [-1,1]){ const x=cx+qx*14, z=cz+qz*14, w=rnd(13,17), d=rnd(11,14), h=rnd(8,11);
      if(building(x,z,w,d,h,'res',pick(['#e3ddd2','#c9b59a','#d8c3a5','#b5654a','#f2efe9']))) gable(x,z,w+.6,d+.6,h,rnd(3,4.5),pick(['#3f4a52','#4a4a4f','#5a3e36'])); }
    for(let k=0;k<9;k++){ const x=cx+rnd(-26,26), z=cz+rnd(-26,26); if(Math.abs(Math.abs(x-cx)-14)<9&&Math.abs(Math.abs(z-cz)-14)<8) continue; tree(x,z,rnd(1,1.5)); }
    R(cx-27.5,cz-27.5,55,55,'#7d9a5a');
  } else if(t==='qwest'){ lowrise(cx,cz,{pal:['#2f4858','#c44536','#e9c46a','#264653','#f4a261','#6d597a','#ececec','#1d3557'],h0:7,h1:12,awn:['#1d1d1d','#c44536','#2a9d8f','#e9c46a'],signs:.55,trees:1});
  } else if(t==='china'){ lowrise(cx,cz,{pal:['#c9b59a','#b0a493','#e3ddd2','#a8553f','#d9cfc1'],h0:8,h1:14,awn:['#c8102e','#d4a017','#1b7f3a'],signs:.95,signC:['#ff2d2d','#ffd43b','#ff8a00','#33e1ff','#7dff6a'],trees:0});
  } else if(t==='korea'){ lowrise(cx,cz,{pal:['#d9cfc1','#c4b8a8','#a9b4ae','#e3ddd2'],h0:7,h1:12,awn:['#0f4c81','#c8102e','#f2f2f2'],signs:.9,trees:1});
  } else if(t==='italy'){ lowrise(cx,cz,{pal:['#d8c3a5','#b5654a','#e3ddd2','#c9b59a','#9c4a35'],h0:7,h1:12,awn:['#1b7f3a','#f2f2f2','#c8102e'],signs:.5,trees:2});
  } else if(t==='danforth'){ lowrise(cx,cz,{pal:['#f2efe9','#d9cfc1','#c9b59a','#e3ddd2','#b5654a'],h0:7,h1:11,awn:['#0d5eaf','#f2f2f2','#0d5eaf'],signs:.6,signC:['#33a1ff','#ffffff','#ffe14d'],trees:1});
  } else if(t==='village'){ lowrise(cx,cz,{pal:['#9c4a35','#d9cfc1','#c27b5c','#e3ddd2','#6c7ae0'],h0:7,h1:13,awn:['#e40303','#ff8c00','#ffed00','#008026','#004dff','#750787'],signs:.8,trees:1});
  } else if(t==='liberty'){
    lowrise(cx,cz,{pal:['#8e4a35','#9c5a3c','#7d3b2c','#a8553f'],h0:14,h1:22,n:3,deep:14,set:20,trees:2});
    building(cx,cz,16,16,rnd(45,70),'glass',pick(GLASS));
  } else if(t==='clubs'){
    lowrise(cx,cz,{pal:['#2a2a2e','#3b2f2f','#7d3b2c','#1f2833','#4b3b47'],h0:9,h1:16,n:3,deep:12,awn:['#111111','#2b2b2b'],signs:.9,signC:['#ff2d75','#c56bff','#33e1ff','#ffe14d'],trees:0});
    building(cx,cz,18,18,rnd(60,90),'glass',pick(GLASS));
  } else if(t==='stjames'){
    for(const qx of [-1,1]) for(const qz of [-1,1]) building(cx+qx*13.5,cz+qz*13.5,rnd(12,16),rnd(20,24),rnd(55,85),'res',pick(['#c4b8a8','#b0a493','#9aa1a6','#e3ddd2']));
    tree(cx,cz,1.2);
  } else if(t==='park'){
    gline(cx-27,cz-27,cx+27,cz+27,'#d8cfb8',2.6); gline(cx-27,cz+27,cx+27,cz-27,'#d8cfb8',2.6);
    for(let k=0;k<14;k++){const x=cx+rnd(-24,24),z=cz+rnd(-24,24); if(Math.abs(Math.abs(x-cx)-Math.abs(z-cz))<3)continue; tree(x,z);}
    if(i===2&&j===-2){ const dome=new THREE.Mesh(new THREE.SphereGeometry(7,20,10,0,TAU,0,Math.PI/2),new THREE.MeshLambertMaterial({color:'#bfe3e6',transparent:true,opacity:.75})); dome.position.set(cx,0,cz); scene.add(dome); addRound(cx,cz,7,7); }
  } else if(t==='valley'){
    R(cx-40,cz-40,80,80,'#5d8a45');
    const rx=cx+12+Math.sin(cz*.02)*9; // the Don: a winding river down the valley floor
    g.strokeStyle='#3f7fa6'; g.lineWidth=9; g.beginPath(); g.moveTo(cx+12+Math.sin((cz-40)*.02)*9,cz-40); for(let z=cz-40;z<=cz+40;z+=5) g.lineTo(cx+12+Math.sin(z*.02)*9,z); g.stroke();
    for(let k=0;k<22;k++){ const x=cx+rnd(-30,34), z=cz+rnd(-30,30); if(Math.abs(x-(cx+12+Math.sin(z*.02)*9))<7) continue; tree(x,z,rnd(1,1.6),pick(['#3f6f35','#4f7f3a','#2f5f2f','#5f8f3f'])); }
    for(const z of [cz-40,cz+40]) if(Math.abs(z%80)<1) for(const s of [-1,1]){ // bridge rails where a street crosses the river (open where the DVP's ramps come down: Bloor's south side, St Clair's north side)
      const cut=(z===-320&&s>0)||(z===-480&&s<0)?[446.2,455.8]:null, a=rx-7, b=rx+7;
      if(!cut||cut[1]<=a||cut[0]>=b){ pbox(rx,0,z+s*8.6,14,1.1,.4,'#8a867e',null,1.1); continue; }
      const RM=Math.random, k2=[RM(),RM()]; let i2=0; Math.random=()=>k2[(i2++)&1]; /* two pieces, but the same two draws from the city's seed as one rail, so nothing after this changes */
      for(const [u,v] of [[a,cut[0]],[cut[1],b]]) if(v-u>.4) pbox((u+v)/2,0,z+s*8.6,v-u,1.1,.4,'#8a867e',null,1.1);
      Math.random=RM; }
  } else if(t==='brickworks'){
    R(cx-40,cz-40,80,80,'#5d8a45');
    for(const [x,z,w,d] of [[cx-12,cz-10,24,12],[cx+10,cz+8,18,14],[cx-14,cz+14,14,10]]) if(building(x,z,w,d,8,'plain','#8e4a35')) gable(x,z,w+.5,d+.5,8,3,'#4a4a4f');
    solid(new THREE.CylinderGeometry(1.4,2,34,10),'#7d3b2c',cx+18,17,cz-16); addRound(cx+18,cz-16,2,34);
    for(let k=0;k<10;k++) tree(cx+rnd(-28,30),cz+rnd(-28,28),rnd(1,1.5));
  } else if(t==='qpark'){
    gline(cx,cz-27,cx,cz+27,'#d8cfb8',3);
    building(cx,cz-15,44,16,14,'res','#c99a86');
    building(cx,cz-15,8,8,28,'res','#b98a76');
    for(let k=0;k<10;k++){const x=cx+rnd(-24,24),z=cz+rnd(0,24); if(Math.abs(x-cx)<3)continue; tree(x,z);}
  } else if(t==='cityhall'){
    R(cx-27.5,cz-27.5,55,55,'#cfc8bb');
    building(cx-14,cz-15,22,7,46,'glass','#e4e8ea');
    building(cx+14,cz-17,18,7,36,'glass','#e4e8ea');
    solid(new THREE.CylinderGeometry(8,8.5,4,24),'#efefef',cx,2,cz-4); solid(new THREE.SphereGeometry(7,20,8,0,TAU,0,Math.PI/2),'#f4f4f4',cx,4,cz-4);
    addRound(cx,cz-4,8.5,10);
    const pool=new THREE.Mesh(new THREE.PlaneGeometry(26,9),new THREE.MeshPhongMaterial({color:'#4a9cc7',shininess:90})); pool.rotation.x=-Math.PI/2; pool.position.set(cx,.06,cz+15); scene.add(pool);
    const a=solid(new THREE.TorusGeometry(10,.5,6,20,Math.PI),'#f0f0f0',cx,0,cz+15); a.scale.set(1.3,.9,1); for(const s of [-1,1]) addCollider(cx+s*13-.7,cx+s*13+.7,cz+15-.55,cz+15+.55,9,true); // the arch's feet
    CITYSIGN.push([cx,cz+21]);
  } else if(t==='cntower'){
    R(cx-27.5,cz-27.5,55,55,'#b5afa5');
    const C='#cfcac1', tp=m=>(TOWER.parts.push(m),m); TOWER.parts=[]; // (the new looks swap these for a detailed tower: 45-cn-tower)
    tp(solid(new THREE.CylinderGeometry(3,10,42,3),C,cx,21,cz));
    tp(solid(new THREE.CylinderGeometry(1.8,3.2,200,8),C,cx,140,cz));
    TOWER.pod=tp(solid(new THREE.CylinderGeometry(10,7.5,11,24),C,cx,176,cz));
    TOWER.ring=tp(solid(new THREE.CylinderGeometry(10.4,10.4,3.2,24),'#2c3440',cx,177,cz));
    tp(solid(new THREE.CylinderGeometry(3.6,3.6,4,12),C,cx,236,cz));
    tp(solid(new THREE.CylinderGeometry(.5,1.6,52,6),'#e6e2da',cx,264,cz));
    addCollider(cx-9,cx+9,cz-9,cz+9,290); TOWER.x=cx; TOWER.z=cz;
  } else if(t==='stadium'){
    R(cx-27.5,cz-27.5,55,55,'#b5afa5');
    STADIUM.cx=cx; STADIUM.cz=cz; // the SkyLid Centre itself (walls, seats, field, the moving roof) is built by the sports module
    const LID=[]; addRound(cx,cz,28,21,false,24); addRound(cx,cz,24.2,21,false,0,LID); // the drum and its roof, round like the real thing
    STADIUM.lid={get h(){ return LID[0].h; }, set h(v){ for(const b of LID) b.h=v; }}; // the roof: solid when shut, gone when it's open (the sports module sets its height)
  } else if(t==='exhibit'){
    R(cx-27.5,cz-27.5,55,55,'#a9a399');
    // a soccer stadium: four stands round a pitch
    R(cx-14,cz-10,28,20,'#4f8f3a'); g.strokeStyle='#f2f2f2'; g.lineWidth=.3; g.strokeRect(cx-13,cz-9,26,18); gline(cx,cz-9,cx,cz+9,'#f2f2f2',.3);
    for(const [x,z,w,d] of [[cx,cz-14,34,6],[cx,cz+14,34,6],[cx-19,cz,6,22],[cx+19,cz,6,22]]){ TC.set('#c8102e'); wallsBox(x,z,w,d,0,9,'plain',TC,'plain',TC); addCollider(x-w/2,x+w/2,z-d/2,z+d/2,9); }
    // the gates, facing Front St
    for(let k=-2;k<=2;k++) pbox(cx+k*4,0,cz-25,1,9,1,'#e8e2d6',null,9); pbox(cx,9,cz-25,18,1.6,1.4,'#e8e2d6');
  } else if(t==='fort'){
    R(cx-27.5,cz-27.5,55,55,'#7fa35a');
    for(const [x,z,w,d] of [[cx-11.25,cz-16,17.5,1.2],[cx+11.25,cz-16,17.5,1.2],[cx,cz+16,40,1.2],[cx-20,cz,1.2,33],[cx+20,cz,1.2,33]]) pbox(x,0,z,w,2.4,d,'#9a8f7d',null,2.4);
    for(const [x,z] of [[cx-8,cz-6],[cx+8,cz+5]]){ building(x,z,12,7,5,'plain','#c9b59a'); gable(x,z,12.5,7.5,5,2.4,'#5a3e36'); }
    for(let k=0;k<3;k++){ solid(new THREE.CylinderGeometry(.35,.4,2.4,8).rotateZ(Math.PI/2),'#2b2b2b',cx-6+k*6,.6,cz+13.5); addCollider(cx-6+k*6-1.25,cx-6+k*6+1.25,cz+13.05,cz+13.95,1,true); }
  } else if(t==='union'){
    R(cx-27.5,cz-27.5,55,55,'#cfc8bb');
    building(cx,cz-14,52,22,17,'plain','#d8cfbd');
    for(let k=-6;k<=6;k++) pbox(cx+k*3.6,0,cz-25.4,1.1,13,1.1,'#e9e2d3',null,13);              // the colonnade along Front St
    pbox(cx,13,cz-25.4,48,1.2,1.4,'#e9e2d3');
    UNIONSIGN.push([cx,15.4,cz-26.2]);
    TC.set('#6b7c86'); wallsBox(cx,cz+12,54,20,0,7,'plain',TC,'plain',TC); addCollider(cx-27,cx+27,cz+2,cz+22,7); // the train shed
  } else if(t==='arena'){
    R(cx-27.5,cz-27.5,55,55,'#cfc8bb');
    building(cx,cz,46,40,22,'glass','#9fb3c9');
    ARENASIGN.push([cx,18,cz-20.2]);
  } else if(t==='market'){
    R(cx-27.5,cz-27.5,55,55,'#b5afa5');
    building(cx,cz,42,30,11,'res','#b5654a');
    const v=solid(new THREE.CylinderGeometry(15,15,40,16,1,false,0,Math.PI),'#6b6f75',cx,11,cz); v.rotation.z=Math.PI/2; v.rotation.y=Math.PI/2; v.scale.set(1,1,.35);
    MARKETSIGN.push([cx,8,cz-15.2]);
  } else if(t==='distill'){
    R(cx-27.5,cz-27.5,55,55,'#8a7a6a');
    for(let x=-27;x<=27;x+=4) gline(cx+x,cz-27.5,cx+x,cz+27.5,'#7c6d5f',.15);
    for(const [x,z,w,d] of [[cx-16,cz-16,20,18],[cx+16,cz-16,20,18],[cx-16,cz+16,20,18],[cx+16,cz+16,20,18]]){ const h=rnd(10,15); if(building(x,z,w,d,h,'res','#8e3b2a')) gable(x,z,w+.4,d+.4,h,2.6,'#3f3f44'); }
    solid(new THREE.CylinderGeometry(1.1,1.6,28,10),'#7d3b2c',cx+3,14,cz+3); addRound(cx+3,cz+3,1.6,28);
    STRINGL.push([cx-27,cz,cx+27,cz,6.5],[cx,cz-27,cx,cz+27,6.5]);
  } else if(t==='port'){
    R(cx-40,cz-27.5,80,55,'#9a958c');
    building(cx-10,cz-12,34,22,12,'plain','#9aa1a6'); building(cx+18,cz+12,20,18,9,'plain','#7f8b8f');
    for(let k=0;k<12;k++){ const x=cx-24+(k%4)*6.4, z=cz+8+(k>>2)*2.8; pbox(x,0,z,6,2.6,2.5,pick(['#c8102e','#0f6e8c','#e3b23c','#2f6b3a','#8c8f94']),null,2.6); }
    for(const x of [cx+8,cx+13]){ solid(new THREE.CylinderGeometry(2.4,2.4,22,14),'#d9d4ca',x,11,cz-20); addRound(x,cz-20,2.45,22); }
  } else if(t==='mall'){
    R(cx-27.5,cz-27.5,55,55,'#cfc8bb');
    building(cx-14,cz,24,52,18,'glass','#c7d3db'); building(cx+14,cz,24,52,18,'glass','#c7d3db');
    const arc=new THREE.Mesh(new THREE.CylinderGeometry(4.2,4.2,52,12,1,true,0,Math.PI),new THREE.MeshLambertMaterial({color:'#bfe3e6',transparent:true,opacity:.55,side:THREE.DoubleSide})); arc.rotation.x=Math.PI/2; arc.rotation.z=Math.PI/2; arc.position.set(cx,18,cz); scene.add(arc);
    pbox(cx,0,cz,4,18,52,'#d9d4ca',null,18);
    MALLSIGN.push([cx-14,14,cz-26.2]);
  } else if(t==='square'){
    R(cx-27.5,cz-27.5,55,55,'#cfc8bb');
    R(cx-27.5,cz-27.5,30,30,'#d8d2c6'); for(let k=0;k<5;k++) for(let q=0;q<4;q++) gcirc(cx-22+k*5,cz-22+q*5,.5,'#9db8c9'); // the fountain jets
    building(cx+14,cz-14,24,24,30,'glass','#8aa39b'); building(cx-14,cz+14,24,24,26,'res','#c4b8a8'); building(cx+14,cz+14,24,24,44,'glass','#5d7f95');
    SCREENS.push({x:cx+1.9,y:16,z:cz-14,w:20,h:11,ry:-Math.PI/2},{x:cx-14,y:18,z:cz+1.9,w:20,h:11,ry:Math.PI},{x:cx+14,y:30,z:cz+1.9,w:18,h:12,ry:Math.PI});
  } else if(t==='hospital'){
    R(cx-27.5,cz-27.5,55,55,'#cfc8bb');
    building(cx+4,cz,40,46,30,'glass','#e9eef2');
    pbox(cx+4,30,cz,14,.15,14,'#3a3d44'); R(cx-27.5,cz-6,10,12,'#8f8b83');
    HOSPSIGN.push([cx-16.2,22,cz]);
  } else if(t==='uoft'){
    R(cx-27.5,cz-27.5,55,55,'#cfc8bb'); gcirc(cx,cz,15,'#6c9a4a');
    for(const [x,z,w,d] of [[cx,cz-22,40,10],[cx-22,cz+2,10,36],[cx+22,cz+2,10,36]]){ if(building(x,z,w,d,13,'res','#c9b59a')) gable(x,z,w+.4,d+.4,13,4,'#4f5a52'); }
    building(cx,cz-22,6,6,30,'plain','#bfae90'); const sp=solid(new THREE.ConeGeometry(4.4,8,4),'#4f5a52',cx,34,cz-22); sp.rotation.y=Math.PI/4;
    for(let k=0;k<6;k++) tree(cx+rnd(-11,11),cz+rnd(-11,11));
  } else if(t==='rom'){
    R(cx-27.5,cz-27.5,55,55,'#cfc8bb');
    building(cx,cz+10,48,26,16,'res','#c9b59a');
    const crys=new THREE.MeshLambertMaterial({color:'#c7cfd6'}); // the crystal: shards of glass and aluminum leaning out over Bloor
    for(const [x,y,z,w,h,d,rx,rz] of [[cx-8,10,cz-14,14,20,12,.25,-.2],[cx+6,12,cz-16,12,24,10,-.3,.25],[cx,18,cz-10,10,14,12,.4,.1]]){ const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),crys); m.position.set(x,y,z); m.rotation.set(rx,rnd(-.4,.4),rz); m.castShadow=m.receiveShadow=true; scene.add(m); }
    addCollider(cx-16,cx+14,cz-24,cz-4,24);
  } else if(t==='casa'){
    R(cx-27.5,cz-27.5,55,55,'#7d9a5a');
    building(cx,cz,36,18,15,'res','#bfae90'); gable(cx,cz,36.5,18.5,15,6,'#4f5a52');
    for(const [x,z] of [[cx-19,cz-9],[cx+19,cz-9],[cx+19,cz+9]]){ solid(new THREE.CylinderGeometry(3.4,3.6,24,12),'#b5a487',x,12,z); solid(new THREE.ConeGeometry(4,7,12),'#3f4a52',x,27.5,z); addRound(x,z,3.6,24); }
    for(let k=0;k<8;k++) tree(cx+rnd(-26,26),cz+rnd(14,26),rnd(1,1.4));
  }
}
const CITYSIGN=[], UNIONSIGN=[], ARENASIGN=[], MARKETSIGN=[], MALLSIGN=[], HOSPSIGN=[], SCREENS=[], STRINGL=[], TOWER={}, TUNNEL={}, SKYLINE={}, STADIUM={};
for(let i=-7;i<=7;i++) for(let j=-7;j<=2;j++){
  const cx=(i+.5)*CELL, cz=(j+.5)*CELL, t=district(i,j);
  R(cx-32,cz-32,64,64,'#c3bdb3');
  R(cx-27.5,cz-27.5,55,55,(t==='park'||t==='qpark')?'#6c9a4a':t==='annex'||t==='riverdale'||t==='cabbage'?'#93a07a':'#a29b8f');
  const outer=t==='outer';
  blockInfo[i+','+j]=t;
  if(!outer&&t!=='valley'&&t!=='brickworks') blocks.push({cx,cz,t,i,j});
  genBlock(cx,cz,t,i,j);
}
// ---- the bigger city: west to Keele, east to Coxwell, north past Lawrence ----
// Built after downtown with its own seed, so every old block stays exactly where it was. CI0..CI1, CJ0..CJ1: all the city's blocks.
const CI0=-11, CI1=10, CJ0=-10, CJ1=2, NBRND=Math.random, NBK={}; // NBK: the neighbourhood of each new block
Object.assign(NAMES,{sunny:'Sunnyside',parkdale:'Parkdale',roncy:'Roncesvalles',highpark:'High Park',junction:'The Junction',bloorwest:'Bloor West Village',brockton:'Little Portugal',
  beach:'The Beaches',leslie:'Leslieville',india:'Little India',eastyork:'East York',thorncliffe:'Thorncliffe Park',jamaica:'Little Jamaica',oakwood:'Oakwood Village',wychwood:'Wychwood',
  foresthill:'Forest Hill',deerpark:'Deer Park',eglinton:'Yonge-Eglinton',lawrence:'Lawrence Park',cemetery:'Mount Pleasant Cemetery',leaside:'Leaside'});
function nbOf(i,j){ // the neighbourhood of a block out past the old downtown
  if(i===5) return 'valley';
  if(i<=-7){ if(j===2) return i<=-8?'sunny':'parkdale'; if(i<=-10&&j>=-4&&j<=1) return 'highpark'; if(j<=-6) return 'junction'; if(j===-5&&i<=-9) return 'bloorwest'; if(j>=-1) return 'parkdale'; return i<=-8?'roncy':'brockton'; }
  if(i>=7&&j>=-7){ if(j===2) return 'beach'; if(j>=0) return 'leslie'; if(j>=-2) return 'india'; if(j===-3) return 'riverdale'; if(j>=-5) return 'danforth'; return 'eastyork'; }
  if(j===-7) return i<=-4?'wychwood':i<=-2?'foresthill':i<=0?'deerpark':'eastyork';
  if(i>=7) return 'eastyork'; if(i===6) return 'thorncliffe'; if(i===4) return 'leaside'; if(i>=2) return j===-8?'cemetery':'lawrence';
  if(i>=-1) return j===-10?'lawrence':'eglinton'; if(i>=-3) return 'foresthill'; return j===-10?'oakwood':'jamaica';
}
const NBGEN={foresthill:'rosedale',lawrence:'rosedale',deerpark:'yorkville',oakwood:'annex',wychwood:'annex',riverdale:'riverdale',danforth:'danforth',valley:'valley'};
const NBHOME={foresthill:1,lawrence:1,oakwood:1,wychwood:1,riverdale:1,eastyork:1,leaside:1,brockton:1,beach:1};
function genNB(cx,cz,t,i,j){
  const ga=NBGEN[t]; if(ga) return genBlock(cx,cz,ga,i,j);
  const shops=(pal,awn,signs,signC,o)=>lowrise(cx,cz,Object.assign({pal,h0:7,h1:12,awn,signs,signC,trees:1},o));
  if(t==='parkdale'){ if(j>=1&&Math.random()<.55){ building(cx,cz-12,46,18,rnd(30,52),'res',pick(['#c4b8a8','#b0a493','#d9cfc1','#9aa1a6'])); for(let k=0;k<5;k++) tree(cx+rnd(-24,24),cz+rnd(6,24)); }
    else shops(['#9c4a35','#c9b59a','#7d3b2c','#e3ddd2','#3f6f8f','#b5654a'],['#1d1d1d','#7d3b2c','#2a9d8f'],.45); }
  else if(t==='roncy') shops(['#d8c3a5','#b5654a','#e3ddd2','#9c4a35','#f2efe9'],['#c8102e','#f2f2f2','#1b4f8c'],.55);
  else if(t==='bloorwest') shops(['#c9b59a','#e3ddd2','#9c4a35','#d9cfc1'],['#1b4f8c','#f2b134','#2f6b3a'],.6);
  else if(t==='brockton') lowrise(cx,cz,{pal:['#3f78b5','#e3b23c','#f2efe9','#7fb3d5','#c8102e','#e3ddd2'],h0:6,h1:9,house:true,trees:2,roofs:['#7d3b2c','#4a4a4f']});
  else if(t==='junction'){ shops(['#7d3b2c','#8e4a35','#9c5a3c','#5a4a3f','#c9b59a'],['#1d1d1d','#2b2b2b','#7d3b2c'],.35,null,{h0:8,h1:15});
    if(Math.random()<.4) building(cx,cz,22,20,rnd(10,14),'plain',pick(['#8e4a35','#7f8b8f','#9aa1a6'])); }
  else if(t==='leslie') shops(['#9c4a35','#d9cfc1','#3f6f8f','#e3ddd2','#c27b5c','#2f4858'],['#1d1d1d','#c44536','#e9c46a'],.4,null,{trees:2});
  else if(t==='india') shops(['#e3b23c','#c8102e','#d9cfc1','#e85d75','#1b7f3a','#ff8a00'],['#c8102e','#ff8a00','#1b7f3a','#7b2cbf'],.95,['#ff8a00','#ff2d75','#7dff6a','#ffe14d']);
  else if(t==='jamaica') shops(['#e3b23c','#1b7f3a','#d9cfc1','#2b2b2b','#c8102e','#e3ddd2'],['#1b7f3a','#e3b23c','#111111'],.7,['#7dff6a','#ffe14d','#ff2d2d']);
  else if(t==='beach'){ lowrise(cx,cz,{pal:['#f2efe9','#c9d6df','#e3ddd2','#9bb7c9','#d8c3a5'],h0:7,h1:10,house:true,trees:4,roofs:['#3f4a52','#4a4a4f','#5a3e36']}); }
  else if(t==='eastyork'||t==='leaside'){ if(t==='eastyork'&&Math.random()<.3){ building(cx-10,cz,18,44,rnd(32,58),'res',pick(['#c4b8a8','#d9cfc1','#b0a493'])); for(let k=0;k<5;k++) tree(cx+rnd(8,24),cz+rnd(-24,24)); }
    else lowrise(cx,cz,{pal:t==='leaside'?['#9c4a35','#b5654a','#7d3b2c','#c9b59a']:HOUSEC,h0:6,h1:9,house:true,trees:3,n:t==='leaside'?4:5}); }
  else if(t==='thorncliffe'){ for(const [x,z,w,d] of [[cx-12,cz-10,16,40],[cx+13,cz+12,36,15]]) building(x,z,w,d,rnd(50,85),'res',pick(['#c4b8a8','#d9cfc1','#b0a493','#9aa1a6'])); for(let k=0;k<6;k++) tree(cx+rnd(-25,25),cz+rnd(14,25)); }
  else if(t==='eglinton'){ for(const qx of [-1,1]) for(const qz of [-1,1]){ const x=cx+qx*13.5, z=cz+qz*13.5; if(Math.random()<.12){ parkingLot(x,z); continue; }
      const tall=Math.random()<.7, gl=Math.random()<.6; building(x,z,rnd(15,22),rnd(15,22),tall?rnd(55,130):rnd(14,26),gl?'glass':'res',gl?pick(GLASS):pick(CONC)); } }
  else if(t==='highpark'||t==='sunny'||t==='cemetery'){
    R(cx-27.5,cz-27.5,55,55,t==='cemetery'?'#7d9a5a':'#6c9a4a');
    if(t==='cemetery'){ gline(cx-27,cz,cx+27,cz,'#cfc8bb',3); gline(cx,cz-27,cx,cz+27,'#cfc8bb',3);
      for(let a=-24;a<=24;a+=4) for(let b=-24;b<=24;b+=5){ if(Math.abs(a)<3||Math.abs(b)<3||Math.random()<.3) continue; pbox(cx+a+rnd(-.3,.3),0,cz+b,.9,rnd(.8,1.3),.25,pick(['#9a968e','#b5b0a6','#6f6c66','#c9c4ba']),null,1); }
      for(let k=0;k<8;k++) tree(cx+rnd(-25,25),cz+rnd(-25,25),rnd(1.1,1.6),pick(['#3f6f35','#2f5f2f','#4f7f3a']));
      if(i===2){ building(cx+16,cz-16,12,8,6,'res','#b5a487'); gable(cx+16,cz-16,12.5,8.5,6,3,'#4f5a52'); } }
    else { const pond=t==='highpark'&&i===-11&&(j===-1||j===0);
      if(pond){ gpoly([[cx-22,cz-28],[cx+4,cz-30],[cx+10,cz-6],[cx+6,cz+20],[cx-10,cz+30],[cx-24,cz+12]].map(p=>[p[0],p[1]+(j===0?-20:20)]),'#3f7fa6'); }
      gline(cx-27,cz+rnd(-10,10),cx+27,cz+rnd(-10,10),'#d8cfb8',2.4); if(Math.random()<.6) gline(cx+rnd(-10,10),cz-27,cx+rnd(-10,10),cz+27,'#d8cfb8',2.4);
      const n=t==='highpark'?16:8; for(let k=0;k<n;k++){ const x=cx+rnd(-25,25), z=cz+rnd(-25,25); if(pond&&x<cx+8) continue; tree(x,z,rnd(1,1.6),pick(['#3f6f35','#4f7f3a','#2f5f2f','#5f8f3f','#6f9a44'])); }
      if(t==='highpark'&&i===-10&&j===-2){ building(cx+6,cz+8,14,9,5,'res','#c9b59a'); gable(cx+6,cz+8,14.5,9.5,5,3,'#5a3e36'); } // Colborne Lodge-ish
      if(t==='sunny'&&i===-9){ building(cx,cz+10,34,12,8,'res','#efe6d2'); pbox(cx,8,cz+10,36,.6,14,'#d9cfc1'); for(let k=-3;k<=3;k++) pbox(cx+k*5,0,cz+16.6,.9,8,.9,'#efe6d2',null,8); } } // the Sunnyside bathing pavilion
  }
  else lowrise(cx,cz,{pal:HOUSEC,h0:7,h1:11,house:true,trees:3});
}
{ let a=CITY*7919+11; Math.random=()=>{ a=(a+0x6D2B79F5)|0; let t=Math.imul(a^(a>>>15),1|a); t=(t+Math.imul(t^(t>>>7),61|t))^t; return ((t^(t>>>14))>>>0)/4294967296; }; }
for(let i=CI0;i<=CI1;i++) for(let j=CJ0;j<=CJ1;j++){
  const old=i>=-7&&i<=7&&j>=-7; if(old&&district(i,j)!=='outer') continue;
  const cx=(i+.5)*CELL, cz=(j+.5)*CELL, t=nbOf(i,j); NBK[i+','+j]=t; if(t==='valley') DIST[i+','+j]='valley';
  if(t!=='valley') blocks.push({cx,cz,t,i,j}); blockInfo[i+','+j]=t; if(old) continue; // the old edge blocks keep their buildings, and get a name
  const green=t==='highpark'||t==='sunny'||t==='cemetery';
  R(cx-32,cz-32,64,64,'#c3bdb3'); R(cx-27.5,cz-27.5,55,55,green?'#6c9a4a':NBHOME[t]||NBGEN[t]==='rosedale'||NBGEN[t]==='annex'?'#93a07a':'#a29b8f');
  genNB(cx,cz,t,i,j);
}
Math.random=NBRND;
// roads
const ASP='#3b3d42', RZ0=CITYB.z0, RZ1=248;
for(let i=IMIN;i<=IMAX;i++){ R(i*CELL-8,RZ0,16,RZ1-RZ0,ASP); }
for(let j=JMIN;j<=JMAX;j++){ R(CITYB.x0,j*CELL-8,CITYB.x1-CITYB.x0,16,ASP); }
function paintArrow(x,z,dx,dz){ // a lane arrow on the asphalt, pointing along (dx,dz)
  const px=-dz, pz=dx, q=(a,b)=>[x+dx*a+px*b,z+dz*a+pz*b];
  gpoly([q(-2.2,-.22),q(.5,-.22),q(.5,-.85),q(2.3,0),q(.5,.85),q(.5,.22),q(-2.2,.22)],'#e6e6e6');
}
for(let i=IMIN;i<=IMAX;i++){
  const o=ONE_NS[i];
  if(o===undefined){ gline(i*CELL-.25,RZ0,i*CELL-.25,240,'#e8c33a',.24); gline(i*CELL+.25,RZ0,i*CELL+.25,240,'#e8c33a',.24); continue; }
  g.setLineDash([3,3]); gline(i*CELL,RZ0,i*CELL,240,'#e6e6e6',.2); g.setLineDash([]);
  for(let j=JMIN;j<JMAX;j++) for(const f of [.3,.7]) for(const s of [-4,4]) paintArrow(i*CELL+s,(j+f)*CELL,0,o);
}
for(let j=JMIN;j<=JMAX;j++){
  const o=ONE_EW[j];
  if(o===undefined){ gline(CITYB.x0,j*CELL-.25,CITYB.x1,j*CELL-.25,'#e8c33a',.24); gline(CITYB.x0,j*CELL+.25,CITYB.x1,j*CELL+.25,'#e8c33a',.24); continue; }
  g.setLineDash([3,3]); gline(CITYB.x0,j*CELL,CITYB.x1,j*CELL,'#e6e6e6',.2); g.setLineDash([]);
  for(let i=IMIN;i<IMAX;i++) for(const f of [.3,.7]) for(const s of [-4,4]) paintArrow((i+f)*CELL,j*CELL+s,o,0);
}
for(let i=IMIN;i<=IMAX;i++) for(let j=JMIN;j<=JMAX;j++){
  const x=i*CELL, z=j*CELL; R(x-8,z-8,16,16,ASP);
  const rainbow=i===1&&j===-3, RB=['#e40303','#ff8c00','#ffed00','#008026','#004dff','#750787'];
  for(let s=-7,k=0;s<=6;s+=1.6,k++){ const c=rainbow?RB[k%6]:'#e6e6e6';
    R(x+s,z-11.5,.8,3,c); if(j<JMAX) R(x+s,z+8.5,.8,3,c);
    R(x-11.5,z+s,3,.8,c); R(x+8.5,z+s,3,.8,c);
  }
}
// streetcar rails: King, Queen and College run east-west, Spadina north-south
const TRAMLINES={ew:[80,0,-160],ns:[-240]};
for(const lz of TRAMLINES.ew) for(const o of [-4.7,-3.3,3.3,4.7]) gline(-480,lz+o,560,lz+o,'#25262a',.22);
for(const lx of TRAMLINES.ns) for(const o of [-4.7,-3.3,3.3,4.7]) gline(lx+o,-320,lx+o,240,'#25262a',.22);
// where two tram streets cross, the tracks also curve round every corner (like King and Spadina)
for(const X of TRAMLINES.ns) for(const Z of TRAMLINES.ew) for(const sx of [-1,1]) for(const sz of [-1,1]){
  const r=6.6, x0=X+sx*4, z0=Z+sz*4, cx=x0+sx*r, cz=z0+sz*r, a0=Math.atan2(-sz,0), a1=sx>0?Math.PI:0; let d=a1-a0; if(d>Math.PI) d-=2*Math.PI; if(d<-Math.PI) d+=2*Math.PI;
  for(const q of [-.7,.7]){ const R0=r+q; g.strokeStyle='#25262a'; g.lineWidth=.22; g.beginPath(); for(let k=0;k<=14;k++){ const a=a0+d*k/14, x=cx+Math.cos(a)*R0, z=cz+Math.sin(a)*R0; k?g.lineTo(x,z):g.moveTo(x,z); } g.stroke(); } }
// the quay: a concrete edge along the whole waterfront
R(CITYB.x0,248,CITYB.x1-CITYB.x0,8,'#c9c2b6');

// ================= the lake: islands, piers and the island airport =================
// Land polygons south of the quay (z > 256). Water is everything else; its surface sits a metre below the quay.
const WATER_Y=-1;
const LAND=[
  {n:'ontario',pts:[[-560,256],[-492,256],[-492,276],[-470,294],[-490,326],[-540,332],[-560,316]]},
  {n:'airport',pts:[[-462,302],[-196,300],[-180,318],[-182,372],[-160,368],[-156,378],[-184,384],[-198,418],[-462,420]]},
  {n:'centre',pts:[[-160,346],[-60,330],[60,334],[160,326],[238,338],[262,362],[270,360],[272,370],[250,386],[210,420],[60,446],[-80,442],[-150,414],[-166,380],[-156,378],[-160,368]]},
  {n:'wards',pts:[[266,358],[300,336],[380,332],[420,350],[414,390],[330,402],[270,378]]},
  {n:'ferry',pts:[[-112,256],[-48,256],[-48,276],[-112,276]]},
  {n:'harbourfront',pts:[[-24,256],[22,256],[22,292],[-24,292]]},
  {n:'sugar',pts:[[96,256],[146,256],[146,272],[96,272]]},
  {n:'marina',pts:[[52,256],[56,256],[56,286],[52,286]]},
  {n:'cherry',pts:[[480,256],[640,256],[640,300],[480,288]]},
  {n:'sunnyside',pts:[[-880,256],[-566,256],[-566,264],[-600,280],[-700,290],[-800,293],[-880,297]]},
  {n:'woodbine',pts:[[648,256],[880,256],[880,302],[800,306],[720,298],[662,284],[648,270]]}
];
function inPoly(x,z,pts){ let ins=false; for(let a=0,b=pts.length-1;a<pts.length;b=a++){ const A=pts[a], B=pts[b], xa=A[0], za=A[1], xb=B[0], zb=B[1]; if((za>z)!==(zb>z)&&x<(xb-xa)*(z-za)/(zb-za)+xa) ins=!ins; } return ins; }
function isLand(x,z){ if(z<256) return true; for(let i=0;i<LAND.length;i++) if(inPoly(x,z,LAND[i].pts)) return true; return false; }
{
  const sand='#d8c79a', grass='#6c9a4a';
  for(const L of LAND){ gpoly(L.pts,L.n==='ferry'||L.n==='harbourfront'||L.n==='marina'?'#c9c2b6':sand); }
  // grass on the big islands (inset a little so a sandy beach rings them)
  const inset=(pts,k)=>{ let cx=0,cz=0; for(const p of pts){cx+=p[0];cz+=p[1];} cx/=pts.length; cz/=pts.length; return pts.map(p=>[p[0]+(cx-p[0])*k,p[1]+(cz-p[1])*k]); };
  for(const n of ['ontario','centre','wards']) gpoly(inset(LAND.find(L=>L.n===n).pts,.07),grass);
  gpoly(inset(LAND.find(L=>L.n==='airport').pts,.04),'#7b9a5c');
  // the runway and taxiway
  R(-446,354,232,14,'#3b3d42'); for(let x=-436;x<-220;x+=12) R(x,360.6,6,.8,'#f2f2f2'); for(let k=0;k<6;k++){ R(-444,355.5+k*2,7,.9,'#f2f2f2'); R(-223,355.5+k*2,7,.9,'#f2f2f2'); }
  R(-440,330,226,8,'#4a4c51'); for(const x of [-430,-330,-232]) R(x,330,8,26,'#4a4c51');
  R(-262,306,60,24,'#4a4c51'); // apron by the hangar
  // Centre Island paths and the amusement park plaza
  gline(-150,392,240,372,'#d8cfb8',3); gline(0,334,0,440,'#d8cfb8',3); gcirc(-10,378,18,'#cfc8bb');
  // Sugar Beach: pink umbrellas on the sand
  for(let k=0;k<12;k++) gcirc(100+(k%6)*8,260+(k>>1&1?8:3)+((k/6)|0)*0,1.4,'#ff6fae');
}
const islandTex=new THREE.CanvasTexture(ISLE.c); islandTex.anisotropy=MAXANI;
{ const m=new THREE.Mesh(new THREE.PlaneGeometry(ISLE.w,ISLE.h),new THREE.MeshLambertMaterial({map:islandTex,alphaTest:.5}));
  m.rotation.x=-Math.PI/2; m.position.set(ISLE.x0+ISLE.w/2,0,ISLE.z0+ISLE.h/2); m.receiveShadow=true; scene.add(m);
  // banks: each piece of land is a slab dropping into the water
  const bank=lam('#b9a77c');
  for(const L of LAND){ const sh=new THREE.Shape(L.pts.map(p=>new THREE.Vector2(p[0],-p[1]))); const geo=new THREE.ExtrudeGeometry(sh,{depth:2.2,bevelEnabled:false});
    const m2=new THREE.Mesh(geo,bank); m2.rotation.x=-Math.PI/2; m2.position.y=-2.25; m2.receiveShadow=true; scene.add(m2); }
}
// island buildings: the airport, the amusement park, cottages, a lighthouse, Ontario Place's dome
const AIRPORT={hangar:{x:-232,z:318},tower:{x:-282,z:312},terminal:{x:-205,z:340}};
{
  const A=AIRPORT;
  // the hangar: three walls and a curved roof, open to the apron (south)
  for(const [x,z,w,d] of [[A.hangar.x,A.hangar.z-11,30,1],[A.hangar.x-15,A.hangar.z,1,22],[A.hangar.x+15,A.hangar.z,1,22]]) pbox(x,0,z,w,9,d,'#c4c9cc',null,9);
  const hr=new THREE.Mesh(new THREE.CylinderGeometry(15.5,15.5,22,20,1,true,0,Math.PI),new THREE.MeshLambertMaterial({color:'#9aa3a8',side:THREE.DoubleSide}));
  hr.rotation.x=Math.PI/2; hr.rotation.y=Math.PI/2; hr.scale.set(1,1,.32); hr.position.set(A.hangar.x,9,A.hangar.z); hr.castShadow=true; scene.add(hr);
  AIRPORT.signAt=[A.hangar.x,10.5,A.hangar.z+11.2];
  // the control tower and the terminal
  solid(new THREE.CylinderGeometry(1.6,2,18,10),'#d9d4ca',A.tower.x,9,A.tower.z); addCollider(A.tower.x-2,A.tower.x+2,A.tower.z-2,A.tower.z+2,18);
  solid(new THREE.CylinderGeometry(3.6,3,3,10),'#3e5566',A.tower.x,19.5,A.tower.z); solid(new THREE.CylinderGeometry(3.8,3.8,.6,10),'#d9d4ca',A.tower.x,21.3,A.tower.z);
  building(A.terminal.x,A.terminal.z,22,16,9,'glass','#9fb3c9');
  // windsock
  solid(new THREE.CylinderGeometry(.08,.08,6,6),'#ddd',-440,3,346); addCollider(-440.15,-439.85,345.85,346.15,6,true); { const s=solid(new THREE.ConeGeometry(.5,2.4,8,1,true),'#ff7a1a',-440,5.6,347.2); s.rotation.x=Math.PI/2; }
  // Centreville: a Ferris wheel and a carousel
  const fw=new THREE.Group(); fw.position.set(-22,14,378);
  const rim=new THREE.Mesh(new THREE.TorusGeometry(11,.35,6,40),lam('#d7262e')); fw.add(rim);
  for(let k=0;k<12;k++){ const a=k/12*TAU; const sp=new THREE.Mesh(new THREE.BoxGeometry(.2,11,.2),lam('#f2f2f2')); sp.position.set(Math.cos(a)*5.5,Math.sin(a)*5.5,0); sp.rotation.z=a-Math.PI/2; fw.add(sp);
    const cab=new THREE.Mesh(new THREE.BoxGeometry(1.6,1.4,1.6),lam(KENSC[k%KENSC.length])); cab.position.set(Math.cos(a)*11,Math.sin(a)*11-1,0); cab.userData.cab=true; fw.add(cab); }
  scene.add(fw); AIRPORT.wheel=fw;
  for(const s of [-1,1]) pbox(-22+s*4,0,378,.4,14,.4,'#f2f2f2',null,14); addCollider(-22.8,-21.2,377.2,378.8,2.7,true); // the posts, and the cabin hanging at head height
  const car=solid(new THREE.CylinderGeometry(6,6,.6,24),'#f2b134',2,.3,382); solid(new THREE.ConeGeometry(7,3,24),'#d7262e',2,5.6,382); for(let k=0;k<8;k++){ const a=k/8*TAU; pbox(2+Math.cos(a)*5,0,382+Math.sin(a)*5,.25,4.2,.25,'#f2f2f2'); }
  addCollider(-4,8,376,388,5);
  // Ward's Island cottages, Gibraltar Point lighthouse
  for(let k=0;k<10;k++){ const x=290+(k%5)*22+rnd(-3,3), z=350+((k/5)|0)*24+rnd(-3,3); if(building(x,z,8,7,5,'plain',pick(['#f2efe9','#9bd36a','#4fc3f7','#f2b134','#e85d75']))) gable(x,z,8.5,7.5,5,2.2,'#4a4a4f'); tree(x+6,z+4); }
  solid(new THREE.CylinderGeometry(1.8,2.6,16,8),'#e8e2d6',-140,8,424); solid(new THREE.CylinderGeometry(1.6,1.6,1.6,8),'#3e5566',-140,16.8,424); addCollider(-142.6,-137.4,421.4,426.6,17);
  for(let k=0;k<70;k++){ const x=rnd(-150,250), z=rnd(340,440); if(!inPoly(x,z,LAND[2].pts)||Math.hypot(x+15,z-380)<26||Math.abs(x)<3) continue; tree(x,z,rnd(.9,1.5)); }
  for(let k=0;k<18;k++){ const x=rnd(-540,-480), z=rnd(262,326); if(inPoly(x,z,LAND[0].pts)&&Math.hypot(x+516,z-300)>14) tree(x,z); }
  // Ontario Place's dome on stilts
  const dome=solid(new THREE.SphereGeometry(8,20,14),'#e8e8e8',-516,12,300); for(const [dx,dz] of [[-4,-4],[4,-4],[-4,4],[4,4]]) pbox(-516+dx,0,300+dz,.8,8,.8,'#d9d4ca',null,8);
  // the ferry terminal and Harbourfront
  building(-80,268,26,10,6,'glass','#9fb3c9'); building(0,280,20,14,8,'res','#d9cfc1');
  // Sugar Beach umbrellas
  for(let k=0;k<12;k++){ const x=100+(k%6)*8, z=k<6?263:268; pbox(x,0,z,.12,2.4,.12,'#f2f2f2',null,2.4); const u=solid(new THREE.ConeGeometry(1.6,.7,10),'#ff6fae',x,2.6,z); u.castShadow=false; }
  // the mainland end of the island airport's walking tunnel, at the foot of Bathurst
  building(-322,252,8,5,4,'glass','#5d7f95'); TUNNEL.a={x:-322,z:249}; building(-322,306,8,5,4,'glass','#5d7f95'); TUNNEL.b={x:-322,z:310.5};
}


// ================= stunt ramps (just for fun) =================
// Three humps down the middle of the road. Hit one fast and you fly. a: run-up, b: drop-off, H: height, W: width; (dx,dz): the way you jump
const RAMPS=[{x:40,z:160,dx:-1,dz:0},{x:-160,z:-200,dx:0,dz:-1},{x:100,z:240,dx:1,dz:0}].map(r=>Object.assign(r,{a:8,b:3.5,H:1.8,W:3.4}));
function rampH(x,z){ let h=0;
  for(const r of RAMPS){ const rx=x-r.x, rz=z-r.z, u=rx*r.dx+rz*r.dz, w=rx*r.dz-rz*r.dx;
    if(u<-r.a||u>r.b||w<-r.W/2||w>r.W/2) continue; const y=u<=0?r.H*(1+u/r.a):r.H*(1-u/r.b); if(y>h) h=y; }
  return h; }
{
  const stripes=canvasTex(64,64,(x)=>{ x.fillStyle='#f2b134'; x.fillRect(0,0,64,64); x.fillStyle='#17181b';
    for(let k=-64;k<128;k+=32){ x.beginPath(); x.moveTo(k,0); x.lineTo(k+16,0); x.lineTo(k-48,64); x.lineTo(k-64,64); x.closePath(); x.fill(); } },true);
  stripes.repeat.set(.6,.6);
  const ends=new THREE.MeshLambertMaterial({map:stripes}), deck=lam('#8d9096');
  for(const r of RAMPS){
    const sh=new THREE.Shape(); sh.moveTo(-r.a,0); sh.lineTo(0,r.H); sh.lineTo(r.b,0); sh.lineTo(-r.a,0);
    const geo=new THREE.ExtrudeGeometry(sh,{depth:r.W,bevelEnabled:false}); geo.translate(0,0,-r.W/2);
    const m=new THREE.Mesh(geo,[ends,deck]); m.position.set(r.x,0,r.z); m.rotation.y=Math.atan2(-r.dz,r.dx); m.castShadow=m.receiveShadow=true; scene.add(m);
    // on the ground (and so on the minimap): a yellow pad with an arrow the way you jump
    const q=(u,w)=>[r.x+u*r.dx+w*r.dz, r.z+u*r.dz-w*r.dx];
    gpoly([q(-r.a-1,-r.W/2-.4),q(r.b+.6,-r.W/2-.4),q(r.b+.6,r.W/2+.4),q(-r.a-1,r.W/2+.4)],'#f2b134');
    gpoly([q(-r.a+1,-.9),q(-1,-.9),q(-1,-1.5),q(2.2,0),q(-1,1.5),q(-1,.9),q(-r.a+1,.9)],'#17181b');
  }
}

// ================= ferry docks: the locker kiosk where the bag ends up =================
const LKX=-80, LKZ=255.6;                        // kiosk centre (x) and its back wall (z); lockers face north, toward Lake Shore
const LOCK={x:LKX+8.6-9.5*1.075, z:253.5};       // locker 66: row 2, column 10 from the left, and where you stand to use it
R(LKX-11,248.4,22,7.6,'#cfc8bb');               // concrete pad
solid(new THREE.BoxGeometry(18,3.6,.5),'#d9d4ca',LKX,1.8,LKZ-.25); addCollider(LKX-9,LKX+9,LKZ-.5,LKZ);
for(const sx of [-1,1]){ solid(new THREE.BoxGeometry(.4,3.6,5.2),'#d9d4ca',LKX+sx*8.8,1.8,LKZ-2.6); addCollider(LKX+sx*8.8-.2,LKX+sx*8.8+.2,LKZ-5.2,LKZ); }
solid(new THREE.BoxGeometry(19,.3,6.4),'#3a3d44',LKX,3.75,LKZ-2.9);
solid(new THREE.BoxGeometry(11,1,.25),'#d7262e',LKX,5.6,LKZ-5.9); // the sign sits up on posts, above the camera's eye line
for(const sx of [-1,1]) solid(new THREE.BoxGeometry(.18,1.3,.18),'#3a3d44',LKX+sx*4.5,4.5,LKZ-5.9);
{
  const signTex=canvasTex(1024,96,(x)=>{ x.fillStyle='#d7262e'; x.fillRect(0,0,1024,96); x.fillStyle='#f6efe2'; x.textAlign='center'; x.font='64px Anton, Impact, sans-serif'; x.fillText('FERRY LOCKERS  ·  OPEN 24 HRS',512,72,980); });
  const sign=new THREE.Mesh(new THREE.PlaneGeometry(10,.94),new THREE.MeshBasicMaterial({map:signTex})); sign.rotation.y=Math.PI; sign.position.set(LKX,5.6,LKZ-6.04); scene.add(sign);
  // 48 lockers, numbered 41 to 88; 66 is the one with your name on it
  const tex=canvasTex(1024,144,(x,w,h)=>{
    x.fillStyle='#4d5961'; x.fillRect(0,0,w,h); x.textAlign='center'; x.font='800 11px Archivo, sans-serif';
    for(let r=0;r<3;r++) for(let c=0;c<16;c++){ const px=c*64, py=r*48, n=41+r*16+c;
      if(n===66){ x.fillStyle='#101112'; x.fillRect(px+3,py+3,58,42); continue; }
      x.fillStyle=(r+c)%2?'#9aa9b3':'#8e9ea9'; x.fillRect(px+3,py+3,58,42);
      x.fillStyle='rgba(0,0,0,.32)'; for(let k=0;k<3;k++) x.fillRect(px+10,py+11+k*6,24,2);
      x.fillStyle='#f4f1ea'; x.fillRect(px+39,py+8,19,13); x.fillStyle='#15161a'; x.fillText(n,px+48.5,py+18);
      x.fillStyle='#2b3035'; x.beginPath(); x.arc(px+49,py+34,3,0,TAU); x.fill(); } });
  const face=new THREE.Mesh(new THREE.PlaneGeometry(17.2,2.42),new THREE.MeshLambertMaterial({map:tex})); face.rotation.y=Math.PI; face.position.set(LKX,1.35,LKZ-.51); scene.add(face);
}
const lockDoorMat=new THREE.MeshLambertMaterial({map:canvasTex(128,96,(x)=>{ x.fillStyle='#f2b134'; x.fillRect(0,0,128,96); x.fillStyle='rgba(0,0,0,.28)'; for(let k=0;k<3;k++) x.fillRect(20,22+k*11,46,4);
  x.fillStyle='#15161a'; x.fillRect(78,12,40,28); x.fillStyle='#ffc23d'; x.font='800 22px Archivo, sans-serif'; x.textAlign='center'; x.fillText('66',98,34);
  x.fillStyle='#15161a'; x.beginPath(); x.arc(98,68,6,0,TAU); x.fill(); }),emissive:'#3a2600'});
const lockDoor=new THREE.Group(); lockDoor.position.set(LOCK.x+.53,1.35,LKZ-.53); scene.add(lockDoor); // hinged on its left edge, as you face it
{ const edge=lam('#b98a26'), d=new THREE.Mesh(new THREE.BoxGeometry(1.02,.76,.04),[edge,edge,edge,edge,edge,lockDoorMat]); d.position.set(-.51,0,-.02); lockDoor.add(d); }
const lockRing=new THREE.Mesh(new THREE.TorusGeometry(1.1,.08,6,28),new THREE.MeshBasicMaterial({color:'#ffc23d'})); lockRing.rotation.x=Math.PI/2; lockRing.position.set(LOCK.x,.08,LOCK.z); lockRing.visible=false; scene.add(lockRing);
// a pier and the island ferry, just for looks
const FERRY=new THREE.Group();
{ const add=(geo,c,x,y,z)=>{ const m=new THREE.Mesh(geo,lam(c)); m.position.set(x,y,z); m.castShadow=true; FERRY.add(m); return m; };
  add(new THREE.BoxGeometry(34,2.6,10),'#f4f1ea',0,.9,0); add(new THREE.BoxGeometry(34.1,.5,10.1),'#1f4e8c',0,.35,0); add(new THREE.BoxGeometry(33.6,1.6,9.6),'#1f4e8c',0,-.9,0);
  add(new THREE.BoxGeometry(26,2.2,8),'#f4f1ea',0,3.3,0); add(new THREE.BoxGeometry(26.1,.9,8.1),'#3e5566',0,3.5,0);
  add(new THREE.BoxGeometry(6,1.8,5),'#f4f1ea',5,5.3,0); add(new THREE.BoxGeometry(6.1,.6,5.1),'#3e5566',5,5.5,0);
  add(new THREE.CylinderGeometry(.7,.8,3,10),'#d7262e',-5,6,0);
  const nameTex=canvasTex(512,64,(x)=>{ x.fillStyle='#f4f1ea'; x.fillRect(0,0,512,64); x.fillStyle='#1f4e8c'; x.textAlign='center'; x.font='46px Anton, Impact, sans-serif'; x.fillText('ISLAND FERRY  ·  NO. 6',256,50,500); });
  const nm=new THREE.Mesh(new THREE.PlaneGeometry(14,1.75),new THREE.MeshBasicMaterial({map:nameTex})); nm.rotation.y=Math.PI; nm.position.set(0,1.35,-5.03); FERRY.add(nm);
  FERRY.position.set(-80,WATER_Y,287); scene.add(FERRY); }


// ---- ground meshes, water, the Gardiner, the skyline beyond the map ----
for(const t of GT){ if(t===ISLE) continue; t.tex=new THREE.CanvasTexture(t.c); t.tex.anisotropy=MAXANI;
  const m=new THREE.Mesh(new THREE.PlaneGeometry(t.w,t.h),new THREE.MeshLambertMaterial(t.alpha?{map:t.tex,alphaTest:.5}:{map:t.tex})); m.rotation.x=-Math.PI/2; m.position.set(t.x0+t.w/2,0,t.z0+t.h/2); m.receiveShadow=true; scene.add(m); }
ISLE.tex=islandTex;
const farGround = new THREE.Mesh(new THREE.PlaneGeometry(5000,2600), lam('#a7a196'));
farGround.rotation.x=-Math.PI/2; farGround.position.set(0,-.05,256-1300); scene.add(farGround);
const waterMat=new THREE.MeshPhongMaterial({color:'#3a7ca5',shininess:80,specular:0x8899bb});
const water = new THREE.Mesh(new THREE.PlaneGeometry(5000,2600), waterMat);
water.rotation.x=-Math.PI/2; water.position.set(0,WATER_Y,256+1300); scene.add(water);
solid(new THREE.BoxGeometry(5000,2.6,1.2),'#a9a49a',0,-1.3,256.6,false); // the quay wall
// (the Gardiner, the DVP, the 401 and the 427 are built in 48-highways.js)
// (the suburbs out past the city are built in 48-highways.js, round the highways)


Math.random=CITYRND; // the city is built: chance is chance again

// ================= time of day, weather, night lights =================
// A full day lasts DAYLEN real seconds (10 minutes by default; the phone's settings can change it).
// NIGHT goes 0 (day) .. 1 (night): it drives lit windows, street lights, neon, headlights and the nightlife.
const CLOCK={h:18.1, day:0, len:600, frozen:false};
let NIGHT=0, SUNK=1;
const SKYK=[ // hour, sky top, sky mid, horizon, fog, hemi sky, hemi int, sun colour, sun int, night
  [0,  '#04060d','#0b1124','#18203a','#0e1424','#3a4a7a',.42,'#9fb4ff',.24,1],
  [4.8,'#070a17','#121733','#2a2440','#1c1a2c','#3c4470',.42,'#9fb4ff',.22,1],
  [6.2,'#28386e','#7a6a9a','#f49a6c','#d99a7a','#ffd8b8',.55,'#ffb37a',.6,.45],
  [7.6,'#4f86c6','#8fb6dc','#cfe0ea','#c9dbe8','#ffffff',.8,'#fff1dc',1,0],
  [12, '#3f7fd0','#7fb0e0','#c4dcef','#c6dcef','#ffffff',.85,'#ffffff',1.05,0],
  [16.6,'#4a6fb5','#9a9fc0','#f0c79a','#e9caa6','#ffecd6',.82,'#ffe1b0',1,0],
  [18.4,'#2d3f7a','#93709c','#f0a77e','#f0b48c','#ffe0c0',.78,'#ffd2a0',.95,.12],
  [19.6,'#1a2350','#5a3f72','#e0705a','#8a5a6a','#e8b8b0',.5,'#ff8a5a',.45,.6],
  [20.6,'#0b1230','#1d2250','#3a3a6a','#262a48','#5a6290',.38,'#a8b8ff',.24,.95],
  [24, '#04060d','#0b1124','#18203a','#0e1424','#3a4a7a',.42,'#9fb4ff',.24,1]
];
const skyCan=document.createElement('canvas'); skyCan.width=4; skyCan.height=256;
const skyTex=new THREE.CanvasTexture(skyCan); scene.background=skyTex;
const HEMI=scene.children.find(o=>o.isHemisphereLight);
const SKYC={top:new THREE.Color(),mid:new THREE.Color(),hor:new THREE.Color(),fog:new THREE.Color(),hemi:new THREE.Color(),sun:new THREE.Color()}, CA=new THREE.Color(), CB=new THREE.Color();
const SUNDIR=new THREE.Vector3(-.6,.7,.45).normalize();
// stars and the moon
const stars=(()=>{ const n=1400, p=new Float32Array(n*3); for(let k=0;k<n;k++){ const a=Math.random()*TAU, e=Math.asin(Math.random()*.95+.05), r=2300; p[k*3]=Math.cos(a)*Math.cos(e)*r; p[k*3+1]=Math.sin(e)*r; p[k*3+2]=Math.sin(a)*Math.cos(e)*r; }
  const geo=new THREE.BufferGeometry(); geo.setAttribute('position',new THREE.BufferAttribute(p,3));
  const m=new THREE.Points(geo,new THREE.PointsMaterial({color:'#ffffff',size:1.6,sizeAttenuation:false,transparent:true,opacity:0,fog:false,depthWrite:false})); m.frustumCulled=false; m.renderOrder=-2; scene.add(m); return m; })();
const moon=new THREE.Mesh(new THREE.SphereGeometry(38,20,14),new THREE.MeshBasicMaterial({color:'#f4f1e6',fog:false,transparent:true,opacity:0})); moon.renderOrder=-1; scene.add(moon);
const sunDisc=new THREE.Mesh(new THREE.SphereGeometry(55,20,14),new THREE.MeshBasicMaterial({color:'#fff3d0',fog:false,transparent:true,opacity:0})); sunDisc.renderOrder=-1; scene.add(sunDisc);
// weather: clear, cloudy, rain, fog, storm; changes every couple of in-game hours
const WX={cur:'clear',next:'clear',k:1,until:20,rain:0,cloud:0,fog:0,flash:0,temp:-2,wind:14,
  P:{clear:{cloud:0,rain:0,fog:0},cloudy:{cloud:.75,rain:0,fog:.15},rain:{cloud:.9,rain:1,fog:.35},fog:{cloud:.5,rain:0,fog:1},storm:{cloud:1,rain:1,fog:.45}}};
function pickWeather(){ const r=Math.random(); return r<.42?'clear':r<.66?'cloudy':r<.84?'rain':r<.93?'fog':'storm'; }
const FORECAST=[]; // the next few hours, so the weather app can tell the truth
function hourWeather(hh){ // deterministic-ish forecast per in-game hour from a seed
  const key=Math.floor(hh); let f=FORECAST.find(q=>q.h===key); if(f) return f;
  f={h:key,cond:key<=Math.floor(CLOCK.day*24+CLOCK.h)+1?WX.cur:pickWeather()}; FORECAST.push(f); if(FORECAST.length>48) FORECAST.shift(); return f; }
// rain streaks around the camera
const RAIN=(()=>{ const n=1800, p=new Float32Array(n*6); for(let k=0;k<n;k++){ const x=rnd(-40,40), y=rnd(-5,30), z=rnd(-40,40); p.set([x,y,z,x+.05,y-.9,z],k*6); }
  const geo=new THREE.BufferGeometry(); geo.setAttribute('position',new THREE.BufferAttribute(p,3));
  const m=new THREE.LineSegments(geo,new THREE.LineBasicMaterial({color:'#a9bfd6',transparent:true,opacity:0,depthWrite:false})); m.frustumCulled=false; m.visible=false; scene.add(m); return {m,p,n}; })();
// ---- street lights: a pole, a lamp, and a pool of light on the ground (all instanced) ----
const LAMPS=[], LAMPM={}; // LAMPM: the pole, head and light-pool meshes (a post a car knocks down is taken out of them, see 27-fire-falls.js)
for(let j=JMIN;j<=JMAX;j++) for(let x=CITYB.x0+20;x<=CITYB.x1-20;x+=40){ if(Math.abs(((x%80)+80)%80)<12||Math.abs(((x%80)+80)%80)>68) continue; for(const s of [-1,1]) if(!(j===JMAX&&(s>0||x<372))) LAMPS.push([x,j*80+s*10.6,s<0?Math.PI:0]); }
for(let i=IMIN;i<=IMAX;i++) for(let z=CITYB.z0+20;z<=230;z+=40){ if(Math.abs(((z%80)+80)%80)<12||Math.abs(((z%80)+80)%80)>68) continue; for(const s of [-1,1]) LAMPS.push([i*80+s*10.6,z,s<0?-Math.PI/2:Math.PI/2]); }
const lampHeadMat=new THREE.MeshBasicMaterial({color:'#cfd3d6'});
const poolTex=canvasTex(128,128,(x)=>{ const g2=x.createRadialGradient(64,64,0,64,64,64); g2.addColorStop(0,'rgba(255,214,150,1)'); g2.addColorStop(.45,'rgba(255,190,110,.45)'); g2.addColorStop(1,'rgba(255,170,90,0)'); x.fillStyle=g2; x.fillRect(0,0,128,128); });
const poolMat=new THREE.MeshBasicMaterial({map:poolTex,transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false});
{ // in four groups (downtown, west, east, north), each only drawn when it's in view
  const pg=new THREE.CylinderGeometry(.11,.15,7,6).translate(0,3.5,0), hg=new THREE.BoxGeometry(.5,.2,1.4).translate(0,7,-.9), qg=new THREE.PlaneGeometry(15,15).rotateX(-Math.PI/2).translate(0,.07,-3.2), poleMat=lam('#3a3d44'),
    m4=new THREE.Matrix4(), q4=new THREE.Quaternion(), e3=new THREE.Euler(), one=new THREE.Vector3(1,1,1), v3=new THREE.Vector3(), grp=[[],[],[],[]];
  for(const l of LAMPS) grp[l[0]<-560?1:l[0]>640?2:l[1]<-560?3:0].push(l);
  LAMPM.all=[]; LAMPM.pg=pg; LAMPM.hg=hg; grp.forEach((L,gi)=>{ if(!L.length) return; let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9; for(const l of L){ x0=Math.min(x0,l[0]); x1=Math.max(x1,l[0]); z0=Math.min(z0,l[1]); z1=Math.max(z1,l[1]); }
    const bs=new THREE.Sphere(new THREE.Vector3((x0+x1)/2,3.5,(z0+z1)/2),Math.hypot(x1-x0,z1-z0)/2+12), mk=(geo,mat)=>{ const g2=geo.clone(); g2.boundingSphere=bs.clone(); return new THREE.InstancedMesh(g2,mat,L.length); },
      pole=mk(pg,poleMat), head=mk(hg,lampHeadMat), pool=mk(qg,poolMat);
    L.forEach((l,k)=>{ const [x,z,ry]=l; q4.setFromEuler(e3.set(0,ry,0)); m4.compose(v3.set(x,0,z),q4,one); pole.setMatrixAt(k,m4); head.setMatrixAt(k,m4); pool.setMatrixAt(k,m4); l.k=k; l.mp=pole; l.mh=head; l.mq=pool; l.col=addCollider(x-.2,x+.2,z-.2,z+.2,7,true); });
    if(!gi){ LAMPM.pole=pole; LAMPM.head=head; LAMPM.pool=pool; }
    pole.castShadow=true; for(const m of [pole,head,pool]){ m._icg=1; scene.add(m); LAMPM.all.push(m); } pool.renderOrder=1; });
}
// headlight pools on the road in front of cars at night
const hlTex=canvasTex(64,128,(x)=>{ const g2=x.createLinearGradient(0,128,0,0); g2.addColorStop(0,'rgba(255,240,200,.9)'); g2.addColorStop(1,'rgba(255,240,200,0)'); x.fillStyle=g2; x.beginPath(); x.moveTo(22,128); x.lineTo(42,128); x.lineTo(64,0); x.lineTo(0,0); x.closePath(); x.fill(); });
const HLMAT=new THREE.MeshBasicMaterial({map:hlTex,transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false});
const HLGEO=new THREE.PlaneGeometry(4.2,9).rotateX(-Math.PI/2);
function addHeadlights(g,len,w,bike){ const m=new THREE.Mesh(HLGEO,HLMAT); m.position.set(0,.06,len/2+4.3); if(bike) m.scale.set(.7,1,.8); m.visible=false; m.renderOrder=1; g.add(m); return m; }
const towerMat=lam('#cfcac1');
function lerpKey(h){ let a=SKYK[0],b=SKYK[1]; for(let k=0;k<SKYK.length-1;k++) if(h>=SKYK[k][0]&&h<=SKYK[k+1][0]){ a=SKYK[k]; b=SKYK[k+1]; break; }
  const t=(h-a[0])/((b[0]-a[0])||1), s=t*t*(3-2*t); return [a,b,s]; }
let skyT=0;
function updateSky(dt){
  if(!CLOCK.frozen){ CLOCK.h+=dt*24/CLOCK.len; if(CLOCK.h>=24){ CLOCK.h-=24; CLOCK.day++; } }
  const h=GFX.light&&state!=='play'&&$('hud').hidden?(state==='set'?15.6:19):CLOCK.h, [a,b,s]=lerpKey(h); // (the title screen is always early evening; its settings show a bright afternoon)
  // weather drifts toward the forecast
  const absH=CLOCK.day*24+h; if(absH>=WX.until){ WX.cur=hourWeather(absH+1).cond; WX.until=absH+rnd(1.5,3.5); }
  const P=WX.P[WX.cur], wk=Math.min(1,dt*.08);
  WX.cloud+=(P.cloud-WX.cloud)*wk; WX.rain+=(P.rain-WX.rain)*wk; WX.fog+=(P.fog-WX.fog)*wk;
  WX.temp=-4+5*Math.sin((h-9)/24*TAU)-WX.rain*2; WX.wind=12+WX.rain*16+(WX.cur==='storm'?14:0);
  NIGHT=a[9]+(b[9]-a[9])*s;
  const grey=WX.cloud*.55;
  const mix=(i,o)=>{ o.set(a[i]).lerp(CA.set(b[i]),s); if(grey){ const l=(o.r+o.g+o.b)/3; o.lerp(CB.setRGB(l,l,l),grey); } return o; };
  mix(1,SKYC.top); mix(2,SKYC.mid); mix(3,SKYC.hor); mix(4,SKYC.fog); mix(5,SKYC.hemi); mix(7,SKYC.sun);
  if(WX.flash>0){ WX.flash-=dt; const f=Math.max(0,WX.flash)*3; for(const c of [SKYC.top,SKYC.mid,SKYC.hor,SKYC.fog,SKYC.hemi]) c.lerp(CB.setRGB(.85,.88,1),Math.min(.8,f)); }
  if(WX.cur==='storm'&&Math.random()<dt*.12){ WX.flash=.25; setTimeout(()=>sfx('thunder'),rnd(300,1800)); }
  skyT-=dt; if(skyT<=0){ skyT=.25; const x=skyCan.getContext('2d'), gr=x.createLinearGradient(0,0,0,256);
    gr.addColorStop(0,'#'+SKYC.top.getHexString()); gr.addColorStop(.45,'#'+SKYC.mid.getHexString()); gr.addColorStop(.74,'#'+SKYC.hor.getHexString()); gr.addColorStop(1,'#'+SKYC.fog.getHexString());
    x.fillStyle=gr; x.fillRect(0,0,4,256); skyTex.needsUpdate=true; }
  scene.fog.color.copy(SKYC.fog); const fogF=1-WX.fog*.78; const rdf=rdist().fog*(P.scoped?1.5:1); scene.fog.near=(260-NIGHT*60)*fogF*rdf; scene.fog.far=(1300-NIGHT*200)*fogF*(1-WX.rain*.25)*rdf;
  HEMI.color.copy(SKYC.hemi); HEMI.intensity=(a[6]+(b[6]-a[6])*s)*(1-WX.cloud*.15)+(WX.flash>0?1.2:0);
  SUNK=(a[8]+(b[8]-a[8])*s)*(1-WX.cloud*.55); sun.color.copy(SKYC.sun); sun.intensity=SUNK;
  // where the sun (by day) or the moon (by night) sits: rises in the east, crosses the south, sets in the west
  const day=h>=6.2&&h<19.8, p=day?(h-6.2)/13.6:((h>=19.8?h-19.8:h+4.2)/10.4), az=Math.PI*p, alt=Math.max(.17,Math.sin(Math.PI*p)*(day?1.0:.8));
  SUNDIR.set(Math.cos(az)*Math.cos(alt),Math.sin(alt),Math.sin(az)*Math.cos(alt)).normalize();
  const sky=(m,show)=>{ m.position.set(camera.position.x+SUNDIR.x*2000,camera.position.y+SUNDIR.y*2000,camera.position.z+SUNDIR.z*2000); m.material.opacity=show; m.visible=show>.01; };
  sky(moon,day?0:Math.max(0,NIGHT-.3)*(1-WX.cloud*.8)); sky(sunDisc,day?Math.max(0,1-NIGHT*2)*(1-WX.cloud)*.9:0);
  stars.material.opacity=Math.max(0,NIGHT-.35)*(1-WX.cloud*.9); stars.visible=stars.material.opacity>.01; stars.position.copy(camera.position);
  // night lights
  const nl=clamp((NIGHT-.25)/.6,0,1);
  CA.setRGB(1,.88,.68).multiplyScalar(nl*.85); MAT.glass.emissive.copy(CA); MAT.res.emissive.copy(CA); if(SKYLINE.mat) SKYLINE.mat.emissive.copy(CA).multiplyScalar(.8);
  for(const m of ADMATS) m.emissive.setScalar(nl*.75);
  MAT.neon.color.setScalar(.7+nl*.8);
  lampHeadMat.color.setRGB(.81+nl*.19,.83+nl*.03,.84-nl*.25); poolMat.opacity=nl*.62; HLMAT.opacity=nl*.55;
  // the CN Tower lights up in colour after dark
  if(nl>0){ const c=(time*.08)%1; CA.setHSL(c,.85,.5); towerMat.emissive.copy(CA).multiplyScalar(nl*.32); } else towerMat.emissive.setScalar(0);
  waterMat.color.set('#3a7ca5').lerp(CB.set('#0c1a2c'),NIGHT*.85).lerp(CB.set('#5d7480'),WX.cloud*.3); waterMat.specular.setScalar(.25+.35*(1-NIGHT));
  // rain
  const rn=WX.rain; RAIN.m.visible=rn>.02; RAIN.m.material.opacity=.45*rn;
  if(RAIN.m.visible){ const p=RAIN.p, cx=camera.position.x, cy=camera.position.y, cz=camera.position.z, fall=26*dt;
    for(let k=0;k<RAIN.n;k++){ const o=k*6; let y=p[o+1]-fall; if(y<-5){ y+=35; p[o]=rnd(-40,40); p[o+2]=rnd(-40,40); } p[o+1]=y; p[o+3]=p[o]+.05; p[o+4]=y-.9; p[o+5]=p[o+2]; }
    RAIN.m.geometry.attributes.position.needsUpdate=true; RAIN.m.position.set(cx,cy-8,cz); }
}
const clockStr=(h)=>{ const hh=Math.floor(h), mm=Math.floor((h-hh)*60); return ((hh+11)%12+1)+':'+String(mm).padStart(2,'0')+(hh<12?' AM':' PM'); };

