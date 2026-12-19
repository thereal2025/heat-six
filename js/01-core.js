// Heat Six · Constants, street names, the renderer and scene, colliders, and the batched geometry everything is built from.
const $ = id => document.getElementById(id);
const SPK={w:1,s:1,p:1}; // fitness: walking, sprinting and punching speed-ups (44-fitness sets them)
// ================= constants & helpers =================
const CELL = 80, SIDE = 30.4, IMIN = -10, IMAX = 10, JMIN = -9, JMAX = 3;
// the city's streets fill CITYB; the highways go round it, and Pearson sits out past the north-west corner. You can go anywhere in the B*MIN..B*MAX box.
const CITYB = {x0:-880, x1:880, z0:-800, z1:256};
const BXMIN = -2040, BXMAX = 1010, BZMIN = -1840, BZMAX = 254;
// streets, west to east (x = i*80) and north to south (z = j*80)
const NSN = ['Keele St','Parkside Dr','Roncesvalles Ave','Lansdowne Ave','Dufferin St','Ossington Ave','Bathurst St','Spadina Ave','University Ave','Bay St','Yonge St','Church St','Jarvis St','Sherbourne St','Parliament St','Bayview Ave','Broadview Ave','Pape Ave','Jones Ave','Greenwood Ave','Coxwell Ave'];
const EWN = ['Lawrence Ave','Eglinton Ave','Davisville Ave','St Clair Ave','Dupont St','Bloor St','Harbord St','College St','Dundas St','Queen St','King St','Front St','Lake Shore Blvd'];
function nsName(i){ return NSN[i-IMIN]||''; }
function ewName(j,x){ // some streets change name along the way, like the real ones
  if(j===-4&&x>400) return 'Danforth Ave'; if(j===-3&&x>-140) return 'Wellesley St'; if(j===-2&&x>0) return 'Carlton St';
  const n=EWN[j-JMIN]||''; return (j===-9||j===-8||j===-6||j===-4||j===-1||j===0||j===1||j===2||j===-2)&&x!==undefined?n+(x<0?' W':' E'):n; }
const DIRS = [[1,0],[-1,0],[0,1],[0,-1]];
const rnd = (a,b) => a + Math.random()*(b-a);
const pick = a => a[Math.random()*a.length|0];
const clamp = (v,a,b) => v<a?a:v>b?b:v;
const TAU = Math.PI*2;
const angDiff = (a,b) => { let d=(b-a)%TAU; if(d>Math.PI)d-=TAU; if(d<-Math.PI)d+=TAU; return d; };
const validNode = (i,j) => i>=IMIN&&i<=IMAX&&j>=JMIN&&j<=JMAX;
const hyp = (a,b,c) => c===undefined ? Math.sqrt(a*a+b*b) : Math.sqrt(a*a+b*b+c*c); // like Math.hypot for 2 or 3 numbers, without its cost
// one-way streets: arrows are painted on the road, traffic obeys them, and so does the GPS (cops don't care)
const ONE_NS = {1:1};    // Church St: southbound only (+z is south)
const ONE_EW = {[-1]:-1}; // Dundas St: westbound only
function legalDir(i,j,d){ // may a car drive along this street (column i or row j) in direction d? (d: [dx,dz] or an index into DIRS)
  if(typeof d==='number') d=DIRS[d];
  if(d[0]===0){ const o=ONE_NS[i]; return o===undefined||d[1]===o; }
  const o=ONE_EW[j]; return o===undefined||d[0]===o;
}

const GLASS = ['#7fa6b8','#5d7f95','#a7b8c2','#3e5566','#c7a76b','#8aa39b','#9fb3c9','#2f3f4f'];
const CONC  = ['#d9cfc1','#c4b8a8','#b0a493','#e3ddd2','#9aa1a6','#cbb59a','#a9b4ae'];
const BRICK = ['#9c4a35','#b5654a','#7d3b2c','#a8553f','#c27b5c','#8e5a44'];
const KENSC = ['#e85d75','#f2b134','#3fb5a3','#6c7ae0','#f07f3c','#9bd36a','#d65db1','#4fc3f7'];
const CARC  = ['#c9ccd1','#2b2f36','#f2f2f2','#7a1f24','#1f4e8c','#3e6b4a','#e3b23c','#8c8f94','#b8432e','#5b4b8a','#101114'];
const SHIRTS= ['#e85d75','#3fb5a3','#f2b134','#6c7ae0','#ececec','#222','#b8432e','#4f8a4b','#8a5bd6','#f07f3c'];
const PANTS = ['#2b3440','#3b3b3b','#4a5a7a','#6b5a45','#1d1d1d','#7d7466'];
const SKINS = ['#8d5524','#c68642','#e0ac69','#f1c27d','#ffdbac','#5c3a21','#3d2616'];
const RADIO = [
  'Traffic on the Gardiner: yes.',
  'Weather: humid, with a chance of raccoons.',
  'Hockey update: there is always next year. And the one after.',
  'Friendly reminder: the streetcar always wins.',
  'Rent is up again. So is your blood pressure.',
  'Caller says the DVP is a parking lot. Thanks, caller. We know.',
  'Raccoon spotted opening a green bin with a crowbar. Respect.',
  'Condo #4,012 of the year breaks ground at Yonge and Wherever.',
  'Police are looking for a guy driving "like he stole it." Narrows it down.',
  'Up next: forty minutes of songs about being sad in a city you love.'
];

// ================= renderer & scene =================
if(GFX.auto&&!localStorage.getItem('heatsix-graphics')){ // first visit: look at the graphics card before the screen is set up
  const gl=document.createElement('canvas').getContext('webgl'); if(gl){ gfxSetPreset(gfxGuess(gl)); gfxSave(); const e=gl.getExtension('WEBGL_lose_context'); if(e) e.loseContext(); } }
// with screen effects on, edges are smoothed in their own picture: doing it again on the screen would be wasted work
const renderer = new THREE.WebGLRenderer({antialias:(GFX.aa>0||GFX.light===0)&&!(GFX.bloom||GFX.ao||GFX.blur||GFX.lens||(GFX.light&&GFX.refl>1)), powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(window.devicePixelRatio||1, 1.6));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
$('game').appendChild(renderer.domElement);
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(60, innerWidth/innerHeight, 0.3, 2800);
addEventListener('resize', () => { if(typeof gfxResize==='function') gfxResize(); renderer.setSize(innerWidth, innerHeight); camera.aspect = innerWidth/innerHeight; camera.updateProjectionMatrix(); });

function canvasTex(w,h,draw,repeat){
  const c=document.createElement('canvas'); c.width=w; c.height=h; draw(c.getContext('2d'),w,h);
  const t=new THREE.CanvasTexture(c); if(repeat){t.wrapS=t.wrapT=THREE.RepeatWrapping;}
  t.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy()); return t;
}
scene.fog = new THREE.Fog(0xf0b48c, 260, 1300);
scene.add(new THREE.HemisphereLight(0xffe0c0, 0x4a5560, 0.78));
const sun = new THREE.DirectionalLight(0xffd2a0, 0.95);
sun.castShadow = true; sun.shadow.mapSize.set(2048,2048);
Object.assign(sun.shadow.camera,{left:-150,right:150,top:150,bottom:-150,near:10,far:600});
sun.shadow.bias = -0.0008;
scene.add(sun); scene.add(sun.target);

const LM = {};
const lam = (c,extra) => { const k=c+(extra||''); return LM[k]||(LM[k]=new THREE.MeshLambertMaterial({color:c})); };
const MAXANI = Math.min(8,renderer.capabilities.getMaxAnisotropy());
// window textures: a 16 x 16 grid of windows, plus a matching "lit windows" map that glows at night
function winTex(kind){
  const S=512, N=16, cs=S/N, d=document.createElement('canvas'), e=document.createElement('canvas'); d.width=d.height=e.width=e.height=S;
  const x=d.getContext('2d'), y=e.getContext('2d'); y.fillStyle='#000'; y.fillRect(0,0,S,S);
  if(kind==='glass'){ x.fillStyle='#e6ebef'; x.fillRect(0,0,S,S); const cw=cs/2; // 32 narrow office windows across, 16 floors up
    for(let r=0;r<N;r++){ const floorLit=Math.random()<.35; for(let q=0;q<N*2;q++){ x.fillStyle=pick(['#33414f','#3b4d5e','#435668','#2d3a47','#4a5f72','#3a4a58']); x.fillRect(q*cw+1,r*cs+3,cw-2,cs-6);
      if(Math.random()<(floorLit?.55:.06)){ y.fillStyle=pick(['#fff1cf','#e8f0ff','#cfe2ff','#ffffff','#ffe2a6','#9fb0c4']); y.fillRect(q*cw+1,r*cs+3,cw-2,cs-6); } } } }
  else { x.fillStyle='#f1ece4'; x.fillRect(0,0,S,S);
    for(let r=0;r<N;r++) for(let q=0;q<N;q++){ x.fillStyle=pick(['#2c333b','#343c45','#2a2f36']); x.fillRect(q*cs+9,r*cs+8,14,17); x.fillStyle='rgba(0,0,0,.16)'; x.fillRect(q*cs+7,r*cs+25,18,2);
      if(Math.random()<.24){ y.fillStyle=pick(['#ffd98f','#ffcf7a','#ffe3b0','#bcd4ff','#ffc06b','#a07a4a']); y.fillRect(q*cs+9,r*cs+8,14,17); } } }
  const mk=c=>{ const t=new THREE.CanvasTexture(c); t.wrapS=t.wrapT=THREE.RepeatWrapping; t.anisotropy=MAXANI; return t; };
  return [mk(d),mk(e)];
}
const [texGlass,texGlassE]=winTex('glass'), [texRes,texResE]=winTex('res');
// One material per look; buildings carry their own colour as vertex colours, so the whole city merges into a few big meshes
const MAT={
  glass:new THREE.MeshLambertMaterial({map:texGlass,emissiveMap:texGlassE,emissive:0x000000,vertexColors:true}),
  res:new THREE.MeshLambertMaterial({map:texRes,emissiveMap:texResE,emissive:0x000000,vertexColors:true}),
  roof:new THREE.MeshLambertMaterial({vertexColors:true}),
  plain:new THREE.MeshLambertMaterial({vertexColors:true}),
  neon:new THREE.MeshBasicMaterial({vertexColors:true})            // signs and string lights: brighter at night
}; MAT.neonF=MAT.neon; MAT.awnF=MAT.plain;
const TW={glass:[51.2,57.6],res:[48,48]}; // world size of one texture repeat (16 windows each way)

// ================= colliders =================
// Boxes on a 2D grid (x/z), each with a height h. see:true = thin stuff (trees, posts) that bullets and eyes can pass
const COL = new Map();
function addCollider(minx,maxx,minz,maxz,h,see){
  const b={minx,maxx,minz,maxz,h:h||60,see:!!see};
  for(let i=Math.floor(minx/CELL);i<=Math.floor(maxx/CELL);i++)for(let j=Math.floor(minz/CELL);j<=Math.floor(maxz/CELL);j++){
    const k=(i+100)*1000+j+100; if(!COL.has(k))COL.set(k,[]); COL.get(k).push(b);
  }
  return b;
}
const trams = [];
// awnings: thin roofs over the sidewalk. Nothing bumps into them, but the camera has to stay underneath (see awnDrop)
const AWN = [];
const PUSHN = [0,0]; // pushOut's answer, reused: read it straight away, never keep it
function pushOut(p,r,b){
  const px=p.x, pz=p.z, cx=px<b.minx?b.minx:px>b.maxx?b.maxx:px, cz=pz<b.minz?b.minz:pz>b.maxz?b.maxz:pz, dx=px-cx, dz=pz-cz, d2=dx*dx+dz*dz;
  if(d2>=r*r) return null;
  if(d2>1e-8){const d=Math.sqrt(d2),k=(r-d)/d;p.x+=dx*k;p.z+=dz*k;PUSHN[0]=dx/d;PUSHN[1]=dz/d;return PUSHN;}
  const l=p.x-b.minx, rr=b.maxx-p.x, t=p.z-b.minz, bt=b.maxz-p.z, m=Math.min(l,rr,t,bt);
  if(m===l){p.x=b.minx-r;PUSHN[0]=-1;PUSHN[1]=0;} else if(m===rr){p.x=b.maxx+r;PUSHN[0]=1;PUSHN[1]=0;} else if(m===t){p.z=b.minz-r;PUSHN[0]=0;PUSHN[1]=-1;} else {p.z=b.maxz+r;PUSHN[0]=0;PUSHN[1]=1;} return PUSHN;
}
function resolve(p,r,y){ // y: how high off the ground this thing is (default 0); boxes lower than that don't stop it
  let nx=0,nz=0,hit=false; const yy=y||0;
  const i0=Math.floor((p.x-r)/CELL),i1=Math.floor((p.x+r)/CELL),j0=Math.floor((p.z-r)/CELL),j1=Math.floor((p.z+r)/CELL);
  for(let i=i0;i<=i1;i++)for(let j=j0;j<=j1;j++){const arr=COL.get((i+100)*1000+j+100);if(arr)for(let k=0;k<arr.length;k++){ const b=arr[k]; if(b.h<=yy+.3) continue; const n=pushOut(p,r,b);if(n){nx+=n[0];nz+=n[1];hit=true;}}}
  if(yy<3) for(let k=0;k<trams.length;k++){const n=pushOut(p,r,trams[k].box);if(n){nx+=n[0];nz+=n[1];hit=true;}}
  if(p.x>1200){ if(!hit) return null; const l=hyp(nx,nz)||1; return [nx/l,nz/l]; } // the story's indoor sets are built far east of the city: their own walls hold you in
  if(p.x<BXMIN){p.x=BXMIN;nx+=1;hit=true;} if(p.x>BXMAX){p.x=BXMAX;nx-=1;hit=true;}
  if(p.z<BZMIN){p.z=BZMIN;nz+=1;hit=true;}
  if(p.z>BZMAX&&!p.wet&&!isLand(p.x,p.z)){p.z=BZMAX;nz-=1;hit=true;} // the lake: only swimmers and boats past the quay
  if(!hit) return null; const l=hyp(nx,nz)||1; return [nx/l,nz/l];
}

// ================= ground: painted canvases =================
// Six tiles under the city, one for the islands and piers, and a small copy of everything for the minimap.
// Draw calls go to all of them at once, in world units (metres).
const GT=[];
function groundTile(x0,z0,w,h,cw,ch,alpha){ const c=document.createElement('canvas'); c.width=cw; c.height=ch; const ctx=c.getContext('2d'); ctx.setTransform(cw/w,0,0,ch/h,-x0*cw/w,-z0*ch/h); const t={x0,z0,w,h,c,ctx,alpha}; GT.push(t); return t; }
for(const x0 of [-560,-160,240]) for(const z0 of [-560,-152]) groundTile(x0,z0,400,408,2048,2048);
{ const GPM=3.2; // pixels a metre in the new parts (the old downtown has 5; these are a lot of ground, and graphics memory is tight on small laptops)
  for(const [x0,w] of [[-880,320],[640,240]]) for(const [z0,h] of [[-800,240],[-560,408],[-152,408]]) groundTile(x0,z0,w,h,Math.round(w*GPM),Math.round(h*GPM));
  for(const x0 of [-560,-160,240]) groundTile(x0,-800,400,240,Math.round(400*GPM),Math.round(240*GPM)); }
const ISLE=groundTile(-560,256,1024,256,4096,1024,true);
const SHOREW=groundTile(-880,256,320,96,1024,308,true), SHOREE=groundTile(464,256,416,96,1332,308,true); // beaches west and east of the old waterfront
const MAPB={x0:-880,z0:-800,w:1760,h:1440}, MAPK=3072/1760, mapc=document.createElement('canvas'); mapc.width=3072; mapc.height=Math.round(1440*MAPK); // a small copy of the ground (HD grass reads it)
const WB={x0:-2100,z0:-1900,w:3150,h:2500}; // the whole world, for the maps
const mapx=mapc.getContext('2d'); mapx.setTransform(MAPK,0,0,MAPK,-MAPB.x0*MAPK,-MAPB.z0*MAPK);
mapx.fillStyle='#2f6f96'; mapx.fillRect(-880,256,1760,400); // the lake (the tiles leave it see-through)
const CTXS=[...GT.map(t=>t.ctx),mapx];
const g=new Proxy({},{ get(_,k){ const v=CTXS[0][k]; return typeof v==='function'?(...a)=>{ for(const c of CTXS) c[k](...a); }:v; }, set(_,k,v){ for(const c of CTXS) c[k]=v; return true; } });
// the drawing helpers only touch the tiles a shape lands on (there are a lot of tiles now)
const GTB=[...GT.map(t=>[t.ctx,t.x0,t.z0,t.x0+t.w,t.z0+t.h]),[mapx,MAPB.x0,MAPB.z0,MAPB.x0+MAPB.w,MAPB.z0+MAPB.h]];
const gOn=(a,b,c,d,f)=>{ for(const T of GTB) if(c>=T[1]&&a<=T[3]&&d>=T[2]&&b<=T[4]) f(T[0]); };
const R = (x,z,w,h,c) => { const x1=x+w, z1=z+h; gOn(Math.min(x,x1),Math.min(z,z1),Math.max(x,x1),Math.max(z,z1),q=>{ q.fillStyle=c; q.fillRect(x,z,w,h); }); };
const gline = (x1,z1,x2,z2,c,w) => { const m=w/2+1; gOn(Math.min(x1,x2)-m,Math.min(z1,z2)-m,Math.max(x1,x2)+m,Math.max(z1,z2)+m,q=>{ q.strokeStyle=c; q.lineWidth=w; q.beginPath(); q.moveTo(x1,z1); q.lineTo(x2,z2); q.stroke(); }); };
const gpoly = (pts,c) => { let a=1e9,b=1e9,e=-1e9,d=-1e9; for(const p of pts){ if(p[0]<a)a=p[0]; if(p[0]>e)e=p[0]; if(p[1]<b)b=p[1]; if(p[1]>d)d=p[1]; }
  gOn(a,b,e,d,q=>{ q.fillStyle=c; q.beginPath(); q.moveTo(pts[0][0],pts[0][1]); for(let k=1;k<pts.length;k++) q.lineTo(pts[k][0],pts[k][1]); q.closePath(); q.fill(); }); };
const gcirc = (x,z,r,c) => { gOn(x-r,z-r,x+r,z+r,q=>{ q.fillStyle=c; q.beginPath(); q.arc(x,z,r,0,TAU); q.fill(); }); };
R(-880,-800,1760,1056,'#bdb7ad');

// ================= batched geometry =================
// Walls, roofs and props are merged per 160 m chunk and per material: the whole city is a couple of hundred draw calls.
const BATCH=new Map();
function batchFor(x,z,mat){ const cs=x<-520||x>600||z<-520?320:160, k=Math.floor(x/cs)+','+Math.floor(z/cs)+'|'+mat+cs; /* the newer parts of town, out past the old streets, in bigger pieces (fewer draws when they're far off) */ let b=BATCH.get(k); if(!b){ b={mat,p:[],n:[],u:[],c:[]}; if(mat==='glass'||mat==='res'){ b.f=[]; b.s=[]; } BATCH.set(k,b); } return b; }
const TC=new THREE.Color(), TC2=new THREE.Color();
function quad(b,ax,ay,az,bx,by,bz,cx,cy,cz,dx,dy,dz,nx,ny,nz,u0,v0,u1,v1,col){
  b.p.push(ax,ay,az,bx,by,bz,cx,cy,cz, ax,ay,az,cx,cy,cz,dx,dy,dz);
  for(let k=0;k<6;k++){ b.n.push(nx,ny,nz); b.c.push(col.r,col.g,col.b); }
  b.u.push(u0,v0,u1,v0,u1,v1, u0,v0,u1,v1,u0,v1);
}
// for the new look: which window of the wall a point is in (a whole number of windows and floors per wall), the wall's own number, window size, and whether it stands on the ground
function facade(b,w,h,y0,sd){ const gl=b.mat==='glass', n=Math.max(1,Math.round(w/(gl?1.6:3))), m=Math.max(1,Math.round(h/(gl?3.6:3.1)));
  b.f.push(0,0,n,m, n,0,n,m, n,m,n,m, 0,0,n,m, n,m,n,m, 0,m,n,m); for(let k=0;k<6;k++) b.s.push(sd,w/n,h/m,y0<1?1:0); }
const OLDF=[], SIGNL=[], AWNL=[]; // plain signs, awnings and window linings that the new look swaps for better ones
const WALLS=[], GABLES=[]; // every walled box and pitched roof in the city, for the extra detail in 34-gfx-city.js
function tri(b,ax,ay,az,bx,by,bz,cx,cy,cz,col){ // flat-shaded triangle, normal from the winding
  const ux=bx-ax,uy=by-ay,uz=bz-az,vx=cx-ax,vy=cy-ay,vz=cz-az; let nx=uy*vz-uz*vy, ny=uz*vx-ux*vz, nz=ux*vy-uy*vx; const l=Math.hypot(nx,ny,nz)||1; nx/=l; ny/=l; nz/=l;
  b.p.push(ax,ay,az,bx,by,bz,cx,cy,cz); for(let k=0;k<3;k++){ b.n.push(nx,ny,nz); b.c.push(col.r,col.g,col.b); b.u.push(0,0); }
}
// a box: four walls (+ a top). mat: glass/res use the window textures; plain/neon/roof are flat colours
function wallsBox(x,z,w,d,y0,h,mat,col,topMat,topCol){
  const b=batchFor(x,z,mat), hw=w/2, hd=d/2, y1=y0+h, t=TW[mat]||[1,1], uo=(Math.random()*16|0)/16, vo=(Math.random()*16|0)/16, sv=h/t[1];
  for(const [nx,nz] of [[1,0],[-1,0],[0,1],[0,-1]]){
    const tx=nz, tz=-nx, ht=nx?hd:hw, fx=x+nx*hw, fz=z+nz*hd, ax=fx-tx*ht, az=fz-tz*ht, bx=fx+tx*ht, bz=fz+tz*ht;
    quad(b, ax,y0,az, bx,y0,bz, bx,y1,bz, ax,y1,az, nx,0,nz, uo,vo, uo+2*ht/t[0], vo+sv, col);
    if(b.f) facade(b,2*ht,h,y0,Math.abs(Math.sin(x*12.9898+z*78.233)*43758.5453)%1);
  }
  if(b.f) WALLS.push({x,z,w,d,y0,h,mat,c:col.getHex()});
  if(topMat){ const r=batchFor(x,z,topMat); quad(r, x-hw,y1,z+hd, x+hw,y1,z+hd, x+hw,y1,z-hd, x-hw,y1,z-hd, 0,1,0, 0,0,1,1, topCol||col); }
}
const RESERVE=[]; // footprints kept clear of generated buildings (shops, station entrances...)
const reserved=(x,z,w,d)=>RESERVE.some(r=>x+w/2>r[0]&&x-w/2<r[1]&&z+d/2>r[2]&&z-d/2<r[3]);
// ---- shops and garages: their lots are kept clear before the city is generated ----
// i,j: the block · f: which street the door faces (n/s/e/w) · o: metres along that street from the block's middle · k: kind
const SHOPS=[
  {i:3,j:1,f:'s',o:-6.5,k:'coffee',nm:'Double-Double Donuts',t:'Coffee · donuts · since forever'},
  {i:3,j:1,f:'s',o:19.5,k:'conv',nm:"Mike's Milk",t:'Open 24 hours'},
  {i:4,j:1,f:'s',o:13,k:'garage',nm:'Corktown Colour & Chrome',t:'Paint · performance · no questions'},
  {i:2,j:0,f:'s',o:-6.5,k:'bar',nm:'Hogtown Tap',t:'Cold pints · loud hockey'},
  {i:4,j:0,f:'n',o:6.5,k:'gun',nm:'True North Arms',t:'Licensed dealer · range out back'},
  {i:-3,j:-2,f:'s',o:6.5,k:'dumpling',nm:'Golden Dumpling',t:'Hand-folded since 1988'},
  {i:-4,j:-2,f:'e',o:8,k:'conv',nm:"Becky's Variety",t:'Milk · lotto · phone cards'},
  {i:-4,j:-1,f:'n',o:-6.5,k:'shawarma',nm:'Shawarma Sultan',t:'Garlic sauce is not optional'},
  {i:-3,j:1,f:'n',o:0,k:'club',nm:'Club 6ix',t:'Thursday to Sunday · 9PM till late'},
  {i:-3,j:1,f:'n',o:17.33,k:'bar',nm:'The Drunken Goose',t:'Pub grub · patio · no geese'},
  {i:-6,j:1,f:'n',o:0,k:'club',nm:'Neon Moose',t:'Liberty Village · late'},
  {i:-5,j:1,f:'s',o:0,k:'garage',nm:'Six Speed Customs',t:'Respray · tune · armour'},
  {i:-5,j:-2,f:'n',o:6.5,k:'trattoria',nm:"Nonna's Trattoria",t:'Little Italy · sit down, eat'},
  {i:-4,j:0,f:'n',o:-6.5,k:'gun',nm:'True North Arms',t:'Queen West location'},
  {i:6,j:-4,f:'n',o:6.5,k:'souvlaki',nm:'Danforth Souvlaki House',t:'Opa!'},
  {i:2,j:1,f:'s',o:-19.5,k:'peameal',nm:'Peameal Palace',t:'The real Toronto sandwich'},
  {i:0,j:-2,f:'w',o:8,k:'burger',nm:'Burger Baron',t:'Flame grilled · drive-thru not included'},
  {i:1,j:-3,f:'n',o:6.5,k:'pizza',nm:'Pizza Pizzazz',t:'Call 967-1111... ish'},
  {i:0,j:-4,f:'s',o:6.5,k:'conv',nm:'Daily 6ix Mart',t:'Snacks · cold drinks · ATM'},
  {i:6,j:0,f:'n',o:-6.5,k:'conv',nm:"Mike's Milk",t:'Riverdale'},
  // online: businesses, heist targets, safehouses and their garages
  {i:-5,j:0,f:'n',o:6.5,k:'laundry',nm:'Suds City Laundromat',t:'Wash · dry · fold · coin op'},
  {i:3,j:-1,f:'s',o:10,W:16,D:15,wide:true,k:'carwash',nm:'Shine Time Car Wash',t:'Hand wash · wax · no scratches, probably'},
  {i:2,j:0,f:'n',o:8,k:'print',nm:'Six Print & Copy',t:'Posters · flyers · copies while you wait'},
  {i:-1,j:0,f:'w',o:-8,W:18,D:16,k:'bank',nm:'Bank of Upper Canada',t:'Bay Street branch · since 1822'},
  {i:-1,j:-5,f:'s',o:6,k:'jewel',nm:'Maple Leaf Diamonds',t:'Yorkville · by appointment'},
  {i:-4,j:1,f:'s',o:0,k:'boxoff',nm:'SkyLid Box Office',t:'Tickets · will call · staff only after the first pitch'},
  {i:-6,j:-2,f:'e',o:-8,k:'home',hi:0,nm:'212 Ossington Ave',t:'Basement apartment · ring twice'},
  {i:-6,j:-2,f:'e',o:10,W:16,D:15,wide:true,k:'hgar',hi:0,nm:'Residents Only',t:'Private garage · no parking'},
  {i:-5,j:1,f:'n',o:-13,W:16,D:14,H:5.6,k:'home',hi:1,nm:'35 Liberty St',t:'Lofts · unit 4'},
  {i:-5,j:1,f:'n',o:8,W:16,D:15,wide:true,k:'hgar',hi:1,nm:'Residents Only',t:'Private garage · no parking'},
  {i:0,j:2,f:'n',o:-13.5,W:20,D:17,H:5.6,k:'home',hi:2,nm:'9 Queens Quay',t:'Townhouse'},
  {i:0,j:2,f:'n',o:8,W:16,D:15,wide:true,k:'hgar',hi:2,nm:'Residents Only',t:'Private garage · no parking'},
  {i:-1,j:-2,f:'s',o:6.5,k:'pharm',nm:'Grange Pharmacy',t:'First aid · vitamins · open late'},
  {i:1,j:-1,f:'s',o:13,k:'liquor',nm:'Six Spirits',t:'Beer · wine · spirits'},
  {i:-4,j:-2,f:'n',o:-6.5,k:'bakery',nm:'Augusta Bakery',t:'Butter tarts since 1962'},
  {i:0,j:1,f:'n',o:-2,W:16,D:14,k:'hotel',nm:'The Harbour Grand',t:'Hotel · rooms by the night'},
  // style and fitness: clothes, shoes, ink, hair, and gyms around the city
  {i:-6,j:0,f:'n',o:6.5,k:'cloth',nm:'Queen West Threads',t:'New · vintage · fitting rooms in the back'},
  {i:0,j:-5,f:'s',o:6.5,k:'cloth',nm:'Maison Bloor',t:'Yorkville · designer · by appointment, or not'},
  {i:-2,j:0,f:'n',o:-6.5,k:'shoes',nm:'Sole Society',t:'Sneakers · boots · dress shoes'},
  {i:-4,j:-1,f:'s',o:6.5,k:'tattoo',nm:'Kensington Ink',t:'Tattoos · piercings · walk-ins welcome'},
  {i:1,j:-1,f:'s',o:-6.5,k:'barber',nm:'Fade Factory',t:'Cuts · fades · colour · hot shaves'},
  {i:-2,j:1,f:'n',o:8,W:18,D:16,k:'gym',nm:'Iron Six Gym',t:'King West · open 24 hours'},
  {i:1,j:-2,f:'n',o:8,W:18,D:16,k:'gym',nm:'Iron Six Gym',t:'Downtown · open 24 hours'},
  {i:-5,j:-4,f:'s',o:6.5,W:18,D:16,k:'gym',nm:'Iron Six Gym',t:'Koreatown · open 24 hours'},
  {i:6,j:-6,f:'s',o:6.5,W:18,D:16,k:'gym',nm:'Iron Six Gym',t:'East End · open 24 hours'}
];
// ---- the bigger city's own shops (js/56-outer-city.js dresses them and lists them in WZPLACES): main streets out past the old downtown,
// then plazas out in the suburbs, given by where the door is. low: a plaza unit, so no flats upstairs
{ const wzAt=(x,z,f,k,nm,t,o)=>{ const n={n:[0,-1],s:[0,1],e:[1,0],w:[-1,0]}[f]; return Object.assign({i:(x-n[0]*27.5)/CELL-.5,j:(z-n[1]*27.5)/CELL-.5,f,o:0,k,nm,t,low:1,wz:1},o||{}); };
  SHOPS.push(
  {i:-9,j:-6,f:'n',o:-8,k:'liquor',nm:'Stockyards Spirits',t:'The Junction was dry for 96 years · we\'re catching up',wz:1},
  {i:-10,j:-5,f:'s',o:6,k:'coffee',nm:'Double-Double Donuts',t:'Bloor West Village · open 24 hours',wz:1},
  {i:-8,j:0,f:'n',o:8,k:'conv',nm:'Parkdale Variety',t:'Milk · lotto · phone cards · no washroom',wz:1},
  {i:-5,j:-9,f:'s',o:-6,k:'bakery',nm:'Patty King Bakery',t:'Little Jamaica · patties hot all day',wz:1},
  {i:8,j:-5,f:'s',o:-6,k:'barber',nm:'Danforth Barber Co.',t:'Hot towel shaves · opinions free',wz:1},
  {i:9,j:0,f:'n',o:6,k:'cloth',nm:'Queen East Vintage',t:'Leslieville · worn in, not worn out',wz:1},
  {i:9,j:2,f:'s',o:-6,k:'burger',nm:'Burger Baron',t:'The Beaches · fries on the boardwalk',wz:1},
  {i:9,j:-7,f:'s',o:6,k:'garage',nm:'East York Collision',t:'Body work · paint · we\'ve seen worse',wz:1},
  wzAt(-1166,-40,'s','conv','Kipling Gas & Go','Etobicoke · gas · snacks · washer fluid',{D:10}),
  wzAt(-1117.8,-46,'s','pharm','Queensway Pharmacy','Etobicoke · prescriptions · first aid',{D:12}),
  wzAt(-1105.4,-46,'s','pizza','Pizza Pizzazz','Etobicoke · two slices and a pop',{D:12}),
  wzAt(66,-1160,'s','gun','Sheppard Sporting Goods','North York · licensed dealer · fishing too',{D:12}),
  wzAt(78.4,-1160,'s','shoes','Sole Society Outlet','North York · last season, half price',{D:12}),
  wzAt(990,-597,'w','conv','Vic Park Gas & Go','Scarborough · gas · snacks · lotto',{D:10}),
  wzAt(989,-560,'w','garage','Scarborough Customs','Scarborough · repairs · paint · mods')); }
// arcades (js/57-arcade.js, games in js/58-arcade-games.js): all of them here, in one list. Each one stands where a parking lot or an
// empty corner was, so every other building in the city still comes out exactly the same. ai: which arcade (its colours and cabinets)
const ARC_AT=[
  {i:0,j:-2,f:'w',o:-13.5,W:18,D:16,k:'arcade',cl:[5.2,14.05],sv:[5.2,11.75],ai:0,nm:'Pixel Palace',t:'Yonge Street · arcade · open late'},
  {i:-6,j:-1,f:'s',o:-13.5,W:18,D:16,k:'arcade',cl:[5.2,14.05],sv:[5.2,11.75],ai:1,nm:'Level 6ix',t:'Queen West · arcade bar · two bucks a game'},
  {i:0,j:-9,f:'s',o:-13.5,W:18,D:16,k:'arcade',cl:[5.2,14.05],sv:[5.2,11.75],ai:2,nm:'Toonie Town',t:'Yonge & Eglinton · arcade · family fun'},
  {i:8,j:-6,f:'n',o:13.5,W:18,D:16,k:'arcade',cl:[5.2,14.05],sv:[5.2,11.75],ai:3,nm:'Galaxy Games',t:'East York · arcade · since 1983'}
]; SHOPS.push(...ARC_AT);
const FACE={n:[0,-1],s:[0,1],e:[1,0],w:[-1,0]};
for(const S of SHOPS){
  const gar=S.k==='garage'||!!S.wide, W=S.W||(gar?16:12), D=S.D||(gar?15:11), cx=(S.i+.5)*CELL, cz=(S.j+.5)*CELL, n=FACE[S.f], a=[-n[1],n[0]];
  const fx=cx+n[0]*27.5+(n[0]?0:S.o), fz=cz+n[1]*27.5+(n[0]?S.o:0); // middle of the shop front, on the sidewalk edge
  const mx=fx-n[0]*D/2, mz=fz-n[1]*D/2, hx=(n[0]?D:W)/2+.4, hz=(n[0]?W:D)/2+.4;
  Object.assign(S,{W,D,H:S.H||(gar?6.2:4.8),cx,cz,n,a,fx,fz,x:mx,z:mz,h:Math.atan2(n[0],n[1])});
  RESERVE.push([mx-hx,mx+hx,mz-hz,mz+hz]);
}

const ROOFC=['#6d6a66','#5e5b58','#77736d','#4f5052','#83807a'];
function building(x,z,w,d,h,mat,color,opt){ // opt: {roof:false (pitched roof instead), see, noCol, y0}
  if(reserved(x,z,w,d)) return null;
  TC.set(color); TC2.set(pick(ROOFC));
  wallsBox(x,z,w,d,0,h,mat,TC,'roof',TC2);
  if(h>40&&Math.random()<.5){ TC2.set('#5b5c5f'); wallsBox(x+rnd(-w/5,w/5),z+rnd(-d/5,d/5),w*.32,d*.32,h,rnd(2,5),'plain',TC2,'roof',TC2); } // rooftop plant room
  addCollider(x-w/2,x+w/2,z-d/2,z+d/2,h);
  return true;
}
function addRound(x,z,r,h,see,ri,out){ // a disc (or a ring from ri out to r) as thin strips both ways: no corners sticking out past the curve
  const hs=Math.min(.6,Math.max(.3,r/5)), n=Math.ceil(2*r/hs-1e-6), st=2*r/n;
  for(let k=0;k<n;k++){ const s0=-r+k*st, s1=s0+st, far=Math.max(Math.abs(s0),Math.abs(s1)), near=Math.min(Math.abs(s0),Math.abs(s1))*(s0<0&&s1>0?0:1), ho=Math.sqrt(Math.max(0,r*r-far*far)), hi=ri&&ri>near?Math.sqrt(ri*ri-near*near):0;
    if(ho<=hi+.02) continue;
    for(const ax of [0,1]){ const add=(a0,a1)=>{ const b=ax?addCollider(x+s0,x+s1,z+a0,z+a1,h,see):addCollider(x+a0,x+a1,z+s0,z+s1,h,see); if(out) out.push(b); };
      if(hi>0){ add(hi,ho); add(-ho,-hi); } else add(-ho,ho); } } }
function pbox(x,y0,z,w,h,d,color,mat,col){ // a plain prop box; col: add a collider of this height
  TC.set(color); wallsBox(x,z,w,d,y0,h,mat||'plain',TC,mat==='neon'||mat==='neonF'||mat==='awnF'?mat:'plain',TC); if(col) addCollider(x-w/2,x+w/2,z-d/2,z+d/2,col); }
function gable(x,z,w,d,y0,rh,color){ // pitched roof along the longer side
  GABLES.push([x,z,y0]); const b=batchFor(x,z,'roof'); TC.set(color); const hw=w/2, hd=d/2, y1=y0+rh;
  if(w>=d){ tri(b,x-hw,y0,z+hd,x+hw,y0,z+hd,x+hw,y1,z,TC); tri(b,x-hw,y0,z+hd,x+hw,y1,z,x-hw,y1,z,TC); tri(b,x+hw,y0,z-hd,x-hw,y0,z-hd,x-hw,y1,z,TC); tri(b,x+hw,y0,z-hd,x-hw,y1,z,x+hw,y1,z,TC);
    tri(b,x+hw,y0,z+hd,x+hw,y0,z-hd,x+hw,y1,z,TC); tri(b,x-hw,y0,z-hd,x-hw,y0,z+hd,x-hw,y1,z,TC); }
  else { tri(b,x+hw,y0,z+hd,x+hw,y0,z-hd,x,y1,z-hd,TC); tri(b,x+hw,y0,z+hd,x,y1,z-hd,x,y1,z+hd,TC); tri(b,x-hw,y0,z-hd,x-hw,y0,z+hd,x,y1,z+hd,TC); tri(b,x-hw,y0,z-hd,x,y1,z+hd,x,y1,z-hd,TC);
    tri(b,x-hw,y0,z+hd,x+hw,y0,z+hd,x,y1,z+hd,TC); tri(b,x+hw,y0,z-hd,x-hw,y0,z-hd,x,y1,z-hd,TC); }
}
function flushBatches(){
  for(const b of BATCH.values()){ if(!b.p.length) continue;
    const geo=new THREE.BufferGeometry(); geo.setAttribute('position',new THREE.Float32BufferAttribute(b.p,3)); geo.setAttribute('normal',new THREE.Float32BufferAttribute(b.n,3));
    geo.setAttribute('uv',new THREE.Float32BufferAttribute(b.u,2)); geo.setAttribute('color',new THREE.Float32BufferAttribute(b.c,3)); geo.computeBoundingSphere();
    if(b.f&&b.f.length===b.p.length/3*4){ geo.setAttribute('hsF',new THREE.Float32BufferAttribute(b.f,4)); geo.setAttribute('hsS',new THREE.Float32BufferAttribute(b.s,4)); }
    const m=new THREE.Mesh(geo,MAT[b.mat]); m.castShadow=!/^(neon|sglass|signs)/.test(b.mat); m.receiveShadow=b.mat!=='neon'&&b.mat!=='neonF'; scene.add(m); if(/F$/.test(b.mat)) OLDF.push(m); }
  BATCH.clear();
}

