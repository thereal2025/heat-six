// Heat Six · Story chapter 4, "The Line": the station under King and Sherbourne, Opening Soon, Slow Pour, Boom, the Relief Line heist, Last Fare, and the credits.

// ================= the station that never opens =================
// On the street: a plywood entrance with a sign that has been wrong since 2017. It's there from the start of the game.
const RLK={x:224,z:88.4};
const rlSign=(end)=>canvasTex(512,256,c=>{ c.fillStyle=end?'#12633a':'#f3ead6'; c.fillRect(0,0,512,256); c.fillStyle=end?'#fff':'#15161a'; c.textAlign='center'; c.font='800 44px Archivo, sans-serif'; c.fillText(end?'OKAFOR STATION':'RELIEF LINE',256,58,480); c.font='700 24px Archivo, sans-serif'; c.fillText(end?'Relief Line':'King–Sherbourne Station',256,92,480);
  c.font='800 62px Anton, Impact, sans-serif'; c.fillStyle=end?'#ffd43b':'#c8102e'; c.fillText(end?'NOW OPEN':'OPENING SOON',256,164,480); c.font='800 34px Archivo, sans-serif'; if(end){ c.fillStyle='#fff'; c.fillText('Mind the gap',256,220,480); return; }
  ['2017','2021','2025','2031'].forEach((y,i)=>{ const x=82+i*116; c.fillStyle='#15161a'; c.fillText(y,x,222); if(i<3){ c.strokeStyle='#c8102e'; c.lineWidth=7; c.beginPath(); c.moveTo(x-44,224); c.lineTo(x+44,198); c.stroke(); } }); });
const RLKM=(()=>{ const g=new THREE.Group(), add=(w,h,d,x,y,z,c)=>{ const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),lam(c)); m.position.set(x,y,z); m.castShadow=true; g.add(m); return m; };
  add(6,3,.16,224,1.5,93.1,'#b08a55'); add(.16,3,2.2,221.1,1.5,92,'#b08a55'); add(.16,3,2.2,226.9,1.5,92,'#b08a55'); add(6.3,.18,2.6,224,3.08,92,'#8a6a3f'); add(2,2.9,.12,222.1,1.45,91,'#c9a26b'); add(2,2.9,.12,225.9,1.45,91,'#c9a26b'); add(1.9,2.5,.06,224,1.25,91.2,'#15161a');
  for(let i=0;i<6;i++) add(.5,.34,.06,221.5+i,.5,90.9,i%2?'#f4f4f4':'#ff7a1a'); const s=new THREE.Mesh(new THREE.PlaneGeometry(5.2,2.6),new THREE.MeshLambertMaterial({map:rlSign(0)})); s.position.set(224,4.5,90.8); s.rotation.y=Math.PI; g.add(s); add(5.4,2.8,.1,224,4.5,90.9,'#3a3d42'); scene.add(g); addCollider(221,227,91,93.2,3.2); return {g,s}; })();
function rlSignSync(){ const e=STORY.f.end===1?1:0; if(RLKM.e===e) return; RLKM.e=e; RLKM.s.material.map=rlSign(e); RLKM.s.material.needsUpdate=true; }

// Underground: a sealed set far off the edge of the map. Rooms are rectangles on a 2 m grid (local coordinates); walls, colliders and the little map all come from this one list.
const RLR={lobby:[0,34,-12,12],d1:[34,38,-4,4],plat:[38,110,-14,14],b1:[10,22,-28,-16],b1d:[14,18,-16,-12],office:[10,24,16,28],od:[14,18,12,16],b2:[84,98,-30,-18],b2d:[90,94,-18,-14],vc:[110,126,-4,4],vd:[126,130,-2,2],vault:[130,160,-14,14],t1:[98,108,14,56],t2:[108,230,46,56]};
const RL={X:1500,Z:1500,g:null,vd:null,vdc:null,wat:null,foam:null,lamp:[]}, rlx=x=>RL.X+x, rlz=z=>RL.Z+z, rlAt=(x,z,h)=>({x:rlx(x),z:rlz(z),h:h||0,zone:'tunnel'}), rlS=(k,x,z,h,o)=>stCast(k,rlx(x),rlz(z),h||0,o);
const RLCR=[[50,-9,3,2],[62,-3,2,4],[74,-11,4,2],[86,-2,2,3.4],[98,-9,3,2],[56,3,3,1.6],[92,4.4,3,1.6],[26,-5,1.4,3],[8,6,3,1.6],[116,-3,2,1.6],[122,3,2,1.6]], RLPL=[[136,-11],[145,-11],[154,-8],[154,8],[145,11],[136,11]], RLT2=[[122,48.6,2,5.2],[140,53.4,2,5.2],[158,48.6,2,5.2],[176,53.4,2,5.2],[194,48.6,2,5.2],[210,53.4,2,5.2]];
const RLN=[[4,0],[18,0],[31,0],[36,0],[42,0],[58,-.6],[74,-.6],[90,-5.6],[103,0],[118,0],[128,0],[140,0],[146,0],[150,-6],[150,6],[156,-3],[156,3],[16,-10],[16,-14],[16,-20],[16,10],[16,14],[16,20],[92,-12],[92,-16],[92,-22],[103,12],[103,20],[103,36],[103,51],[131,53.6],[149,48.4],[167,53.6],[185,48.4],[202,53.6],[222,51]];
const rlTex=(lines,bg,fg)=>canvasTex(512,128,c=>{ c.fillStyle=bg; c.fillRect(0,0,512,128); c.fillStyle=fg; c.textAlign='center'; c.font='800 64px Archivo, sans-serif'; c.fillText(lines,256,86,490); });
function rlBuild(){ if(RL.g) return; const g=RL.g=new THREE.Group(); g.position.set(RL.X,0,RL.Z); g.visible=false; scene.add(g);
  const B=[], box=(x0,x1,y0,y1,z0,z1,c)=>B.push([x0,x1,y0,y1,z0,z1,c]), col=(x0,x1,z0,z1,h,see)=>addCollider(rlx(x0),rlx(x1),rlz(z0),rlz(z1),h,see), R=Object.values(RLR), H=7.4;
  const open=(x,z)=>R.some(r=>x>r[0]&&x<r[1]&&z>r[2]&&z<r[3]), X0=-4, X1=236, Z0=-36, Z1=62, nx=(X1-X0)/2, nz=(Z1-Z0)/2, W=[];
  for(let j=0;j<nz;j++) for(let i=0;i<nx;i++){ const x=X0+i*2+1, z=Z0+j*2+1; let w=0; if(!open(x,z)) for(const dx of [-2,0,2]) for(const dz of [-2,0,2]) if(open(x+dx,z+dz)) w=1; W.push(w); }
  for(let j=0;j<nz;j++) for(let i=0;i<nx;i++){ if(W[j*nx+i]!==1) continue; let a=1, b=1; while(i+a<nx&&W[j*nx+i+a]===1) a++; if(a===1) while(j+b<nz&&W[(j+b)*nx+i]===1) b++; for(let q=0;q<b;q++) for(let p=0;p<a;p++) W[(j+q)*nx+i+p]=2;
    const x0=X0+i*2, x1=x0+a*2, z0=Z0+j*2, z1=z0+b*2, tn=z0>=12&&x0>=94; col(x0,x1,z0,z1,H+2); box(x0,x1,0,1.5,z0,z1,tn?'#4c4a46':'#7d8f95'); box(x0,x1,1.5,1.72,z0,z1,tn?'#6a655c':'#e0a526'); box(x0,x1,1.72,H,z0,z1,tn?'#57534d':'#b9b3a5'); }
  const FL={lobby:'#8b867b',plat:'#86827a',office:'#7a6f5f',b1:'#6b6a66',b2:'#6b6a66',vault:'#93907f',t1:'#4d4a45',t2:'#4d4a45'};
  for(const k in RLR){ const r=RLR[k], big=r[1]-r[0]>8&&r[3]-r[2]>8; box(r[0],r[1],-.4,0,r[2],r[3],FL[k]||'#807b71'); box(r[0],r[1],k==='vault'?6.2:H-.4,H,r[2],r[3],'#4a4743'); if(big&&k!=='t2'&&k!=='t1') for(let z=r[2]+5;z<r[3]-2;z+=9) box(r[0]+2,r[1]-2,(k==='vault'?6.2:H-.4)-.1,(k==='vault'?6.2:H-.4),z-.18,z+.18,'#fff3d2'); }
  for(let x=114;x<230;x+=13) box(x,x+2.4,6.8,6.96,50.6,51.4,'#ffb347'); for(let z=20;z<54;z+=11) box(102.6,103.4,6.8,6.96,z,z+2.4,'#ffb347');
  // the platform: yellow edge, rails, a train under a tarp, pillars, the name on the wall
  box(38,110,0,.02,5.9,6.5,'#ffd43b'); box(38,110,0,.015,6.5,14,'#3c3a37'); for(const z of [8.7,11.3]) box(38,110,0,.14,z-.07,z+.07,'#9a9a9a'); for(let x=39;x<110;x+=2.2) box(x,x+.6,0,.06,7.9,12.1,'#5b4a38');
  for(const x0 of [44,64]){ box(x0,x0+18.6,.5,3.5,8.4,11.6,'#c9ccd0'); box(x0-.02,x0+18.62,1.9,2.9,8.36,11.64,'#23303b'); box(x0-.03,x0+18.63,1.1,1.4,8.34,11.66,'#c8102e'); box(x0+.3,x0+18.3,3.5,3.62,8.6,11.4,'#8f9498'); box(x0+1,x0+17.6,.1,.5,8.9,11.1,'#2a2a2a'); col(x0,x0+18.6,8.4,11.6,3.6); }
  for(let x=46;x<108;x+=10) for(const z of [-6.6,4.4]){ box(x-.45,x+.45,0,H,z-.45,z+.45,'#c9c2b0'); box(x-.47,x+.47,0,1.2,z-.47,z+.47,'#e0a526'); col(x-.45,x+.45,z-.45,z+.45,H); }
  for(const [x,z,w,d] of RLCR){ box(x-w/2,x+w/2,0,1.25,z-d/2,z+d/2,'#a8814c'); box(x-w/2-.03,x+w/2+.03,.5,.62,z-d/2-.03,z+d/2+.03,'#6e5230'); box(x-w/2-.03,x+w/2+.03,1.1,1.25,z-d/2-.03,z+d/2+.03,'#8c6a3d'); col(x-w/2,x+w/2,z-d/2,z+d/2,1.25); }
  for(const [x,z,w,d] of RLT2){ box(x-w/2,x+w/2,0,2.1,z-d/2,z+d/2,'#7a6a55'); box(x-w/2-.04,x+w/2+.04,1.5,1.7,z-d/2-.04,z+d/2+.04,'#ff7a1a'); col(x-w/2,x+w/2,z-d/2,z+d/2,2.1); }
  // turnstiles, the elevator, the ladder out, breaker panels, lockers, the vault
  for(let z=-10;z<=10;z+=2.6){ if(Math.abs(z)<1.6) continue; box(23.3,24.7,0,1.05,z-.22,z+.22,'#9aa3a8'); box(23.3,24.7,1.05,1.12,z-.24,z+.24,'#e0a526'); col(23.3,24.7,z-.22,z+.22,1.1); }
  box(0,.2,0,3,-1.7,1.7,'#c9ccd0'); box(.18,.24,.1,2.8,-.03,.03,'#33373b'); box(0,.3,3,3.5,-2,2,'#12633a'); for(const z of [-.35,.35]) box(229.4,229.5,0,7,51+z-.04,51+z+.04,'#c9ccd0'); for(let y=.4;y<7;y+=.45) box(229.4,229.5,y,y+.06,50.65,51.35,'#c9ccd0'); box(228.6,230,7,7.04,50.2,51.8,'#dff3ff');
  box(14.6,17.4,.6,2.7,-27.98,-27.6,'#3f4a4f'); for(let i=0;i<6;i++) box(14.9+i*.42,15.15+i*.42,1.3,1.9,-27.6,-27.52,i%2?'#c8102e':'#d9d2c4'); box(89.6,92.4,.6,2.7,-29.98,-29.6,'#3f4a4f'); for(let i=0;i<6;i++) box(89.9+i*.42,90.15+i*.42,1.3,1.9,-29.6,-29.52,i%2?'#c8102e':'#d9d2c4');
  for(let i=0;i<5;i++){ box(12+i*1,12.94+i*1,0,2.1,27.2,27.96,i===3?'#8a6a3f':'#5d6f7a'); box(12.7+i,12.78+i,1,1.2,27.14,27.2,'#d9d2c4'); } box(18.6,22.4,.72,.8,20,21.6,'#8c6a3d'); box(18.8,19,0,.72,20.2,21.4,'#6e5230'); box(22,22.2,0,.72,20.2,21.4,'#6e5230'); col(18.6,22.4,20,21.6,.9); box(19.4,20.4,.8,.84,20.3,21,'#e9f0f4');
  for(const [x,z] of RLPL){ box(x-1.5,x+1.5,0,.16,z-1.1,z+1.1,'#8c6a3d'); for(let i=0;i<5;i++) for(let j=0;j<3;j++) for(let k=0;k<3;k++) box(x-1.4+i*.57,x-.88+i*.57,.16+k*.36,.5+k*.36,z-1+j*.68,z-.38+j*.68,(i+j+k)%3?'#5f8f55':'#79a96b'); col(x-1.5,x+1.5,z-1.1,z+1.1,1.2); }
  for(const [x0,x1,z0,z1,h] of [[148.6,152.2,-3.4,3.4,3.2],[131,134,-13.2,-8.6,2.6],[131,134,8.6,13.2,2.6],[138.6,142.4,-13,-10.6,3],[138.6,142.4,10.6,13,3],[157,159.8,-12.6,-10.2,3],[157,159.8,10.2,12.6,3]]){ box(x0-.1,x1+.1,0,.16,z0-.1,z1+.1,'#8c6a3d'); for(let y=.16;y<h;y+=.42) for(let x=x0;x<x1-.1;x+=.62) for(let z=z0;z<z1-.1;z+=.82) if(x<x0+.1||x>x1-.75||z<z0+.1||z>z1-.95||y>h-.5) box(x,x+.58,y,y+.39,z,z+.78,(x*7+y*13+z*3|0)%3?'#5f8f55':(x+z|0)%4?'#86b877':'#c9a53a'); col(x0,x1,z0,z1,h); }
  for(const z of [-13.4,12.6]) for(let x=132;x<158;x+=3.4) for(const y of [2.2,3.6,5]){ box(x,x+3,y-.06,y,z,z+.8,'#6b6f73'); for(let i=0;i<4;i++) box(x+.1+i*.72,x+.7+i*.72,y,y+.42,z+.1,z+.7,(i+x|0)%2?'#5f8f55':'#79a96b'); } box(158.6,159.9,0,1.7,-1.1,1.1,'#5b6468'); for(let i=0;i<4;i++) box(158.55,158.6,.15+i*.4,.48+i*.4,-1,1,'#78838a'); col(158.6,160,-1.1,1.1,1.7);
  for(const [x,z] of [[72,-12.4],[76,-12.4]]){ box(x-1.2,x+1.2,0,.16,z-.9,z+.9,'#8c6a3d'); for(let i=0;i<4;i++) for(let k=0;k<3;k++) box(x-1.1+i*.56,x-.6+i*.56,.16+k*.36,.5+k*.36,z-.8,z+.8,(i+k)%2?'#5f8f55':'#79a96b'); col(x-1.2,x+1.2,z-.9,z+.9,1.2); }
  const ps=[],cs=[],K=new THREE.Color(); for(const [x0,x1,y0,y1,z0,z1,c] of B){ const b=new THREE.BoxGeometry(x1-x0,y1-y0,z1-z0).translate((x0+x1)/2,(y0+y1)/2,(z0+z1)/2).toNonIndexed(), p=b.attributes.position.array, n=b.attributes.normal.array; K.set(c); const lit=y0>6&&y1-y0<.2; for(let k=0;k<p.length;k+=3){ ps.push(p[k],p[k+1],p[k+2]); const s=lit?1:(n[k+1]>.5?.78:n[k+1]<-.5?1.1:Math.abs(n[k])>.5?.76:.66)*(p[k+1]>4?.72:p[k+1]>1.6?.98:1); cs.push(K.r*s,K.g*s,K.b*s); } }
  const geo=new THREE.BufferGeometry(); geo.setAttribute('position',new THREE.Float32BufferAttribute(ps,3)); geo.setAttribute('color',new THREE.Float32BufferAttribute(cs,3)); geo.computeBoundingSphere(); g.add(new THREE.Mesh(geo,new THREE.MeshBasicMaterial({vertexColors:true})));
  const pl=(tex,w,h,x,y,z,ry)=>{ const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:tex})); m.position.set(x,y,z); m.rotation.y=ry; m.material.color.setScalar(.85); g.add(m); return m; };
  const nm=rlTex('KING–SHERBOURNE','#12633a','#ffffff'), so=rlTex('OPENING SOON','#c8102e','#ffffff'), sg=rlSign(0); for(const x of [50,74,98]) pl(nm,7,1.75,x,3.4,-13.97,0); for(const x of [56,84]) pl(sg,3.6,1.8,x,3,13.97,Math.PI); pl(so,6,1.5,12,4,-11.97,0); pl(sg,4.4,2.2,28,3.6,11.97,Math.PI); pl(nm,5,1.25,.26,4.2,0,Math.PI/2); pl(rlTex('VAULT C · NO PASSENGERS','#15161a','#ffd43b'),5.4,1.35,125.97,5,0,-Math.PI/2); pl(rlTex('WAY OUT  →','#ffd43b','#15161a'),4,1,107.97,4,40,-Math.PI/2);
  // the vault door: round, heavy, and it swings
  const D=RL.vd=new THREE.Group(), ad=(geo,c,x,y,z,ry,rz)=>{ const m=new THREE.Mesh(geo,new THREE.MeshLambertMaterial({color:c,emissive:c,emissiveIntensity:.25})); m.position.set(x,y,z); if(rz) m.rotation.z=rz; D.add(m); return m; }; D.position.set(126.3,0,-2); ad(new THREE.BoxGeometry(.7,7,4),'#70777c',0,3.5,2); ad(new THREE.CylinderGeometry(1.75,1.75,.5,28),'#a9b1b6',-.45,2.2,2,0,Math.PI/2); ad(new THREE.TorusGeometry(.62,.08,8,24),'#e0a526',-.82,2.2,2).rotation.y=Math.PI/2; for(let i=0;i<4;i++){ const m=ad(new THREE.BoxGeometry(.08,1.3,.08),'#e0a526',-.82,2.2,2); m.rotation.x=i*Math.PI/4; } g.add(D); RL.vdc=col(126,126.8,-2,2,9);
  for(const [x,z] of [[16,-27.5],[91,-29.5]]){ const m=new THREE.Mesh(new THREE.SphereGeometry(.16,10,8),new THREE.MeshBasicMaterial({color:'#ff3b3b'})); m.position.set(x,3,z); g.add(m); RL.lamp.push(m); }
  RL.wat=new THREE.Mesh(new THREE.PlaneGeometry(240,98),new THREE.MeshBasicMaterial({color:'#3f7f95',transparent:true,opacity:.62,depthWrite:false})); RL.wat.rotation.x=-Math.PI/2; RL.wat.position.set(116,.1,13); RL.wat.visible=false; g.add(RL.wat);
  RL.foam=new THREE.Group(); for(let i=0;i<16;i++){ const m=new THREE.Mesh(new THREE.SphereGeometry(1.5,8,6),new THREE.MeshBasicMaterial({color:i%3?'#8fc3d4':'#e6f6fb',transparent:true,opacity:.85})); m.position.set((i%8-3.5)*1.45,.6+(i>7?1.5:0),i>7?-1.2:0); m.ph=i; RL.foam.add(m); } RL.foam.visible=false; g.add(RL.foam); }
function rlReset(){ if(!RL.g) return; RL.vd.rotation.y=0; RL.vdc.h=9; RL.wat.visible=RL.foam.visible=false; for(const l of RL.lamp) l.material.color.set('#ff3b3b'); }
function rlEnter(x,z,h){ rlBuild(); if(P.car) exitCar(true); P.zone='tunnel'; P.yo=null; P.x=rlx(x); P.z=rlz(z); P.h=h; camA=h; camPull=1; RL.g.visible=true; }
function rlLeave(x,z,h){ P.zone=null; P.yo=null; P.x=x; P.z=z; P.h=h; camA=h; camPull=1; if(RL.g) RL.g.visible=false; }
const rlIn=()=>P.zone==='tunnel', rlP=()=>[P.x-RL.X,P.z-RL.Z];
// finding the way between rooms: straight at it when there's a clear line, otherwise by the nearest corner that leads there
const RLG={t:-9,d:[]};
function rlNav(o,t){ if(segHit(o.x,o.z,t.x,t.z,1,1)>1) return t; if(time-RLG.t>.35||RLG.t>time){ RLG.t=time; if(!RLG.adj) RLG.adj=RLN.map((a,i)=>RLN.map((b,j)=>i!==j&&segHit(rlx(a[0]),rlz(a[1]),rlx(b[0]),rlz(b[1]),2,2)>1?hyp(a[0]-b[0],a[1]-b[1]):0));
    const D=RLN.map(n=>segHit(rlx(n[0]),rlz(n[1]),P.x,P.z,2,2)>1?hyp(rlx(n[0])-P.x,rlz(n[1])-P.z):1e9), done=[]; for(let q=0;q<RLN.length;q++){ let b=-1; for(let i=0;i<RLN.length;i++) if(!done[i]&&(b<0||D[i]<D[b])) b=i; done[b]=1; for(let i=0;i<RLN.length;i++) if(RLG.adj[b][i]) D[i]=Math.min(D[i],D[b]+RLG.adj[b][i]); } RLG.d=D; }
  let b=null, bd=1e8; RLN.forEach((n,i)=>{ const x=rlx(n[0]), z=rlz(n[1]), d=hyp(o.x-x,o.z-z); if(d+RLG.d[i]<bd&&d>1&&segHit(o.x,o.z,x,z,2,2)>1){ bd=d+RLG.d[i]; b={x,z,wp:1}; } }); return b||t; }
const footGoalUp=footGoal; footGoal=function(o,t,clear){ return rlIn()&&!clear?rlNav(o,t):footGoalUp(o,t,clear); };
stNav=(n,t)=>rlIn()?rlNav(n,t):t;
MODS.unshift({
  street(){ return rlIn()?'Relief Line (closed)':null; },
  pose(){ rlSignSync(); if(RL.g) RL.g.visible=rlIn(); if(!rlIn()) return; HEMI.color.set('#ffe9c8'); HEMI.intensity=.92; sun.intensity=.14; scene.fog.color.set('#1a1712'); scene.fog.near=26; scene.fog.far=190; if(RL.foam&&RL.foam.visible) for(const m of RL.foam.children) m.scale.setScalar(1+Math.sin(time*9+m.ph*1.7)*.22); },
  reset(){ rlReset(); },
  minimap(c,k){ if(!rlIn()) return; c.fillStyle='#15161a'; c.fillRect(P.x-200,P.z-200,400,400); c.fillStyle='#6d6a62'; for(const q in RLR){ const r=RLR[q]; c.fillRect(rlx(r[0]),rlz(r[2]),r[1]-r[0],r[3]-r[2]); } c.fillStyle='#3a3833'; c.fillRect(rlx(38),rlz(6.5),72,7.5); c.fillStyle='#a8814c'; for(const [x,z,w,d] of RLCR.concat(RLT2)) c.fillRect(rlx(x-w/2),rlz(z-d/2),w,d); c.fillStyle='#8f9498'; c.fillRect(rlx(44),rlz(8.4),38.6,3.2); if(RL.vdc&&RL.vdc.h>1){ c.fillStyle='#ffc23d'; c.fillRect(rlx(126),rlz(-2),1.4,4); } }
});
const mapPosUp=mapPos; mapPos=function(){ return rlIn()?{x:RLK.x,z:RLK.z}:mapPosUp(); };
// down in the elevator, and back up
function rlDown(lines,then){ fadeThen(()=>{ rlEnter(5,0,Math.PI/2); stScene(['Dev'],[{d:3.8,from:[rlx(13),2.4,rlz(4.4)],to:[rlx(11.4),2.1,rlz(3.6)],look:()=>[P.x,1.5,P.z],fov:50,who:'TTC',text:'Welcome to King–Sherbourne station. This station is opening soon.',start(){ stSfx('select'); }},...lines],then); },1.2); }
function rlUp(then){ fadeThen(()=>{ rlLeave(RLK.x-5,RLK.z+.4,Math.PI/2); then(); },1.3); }
// Dev in a hard hat
const DHAT=(()=>{ const g=new THREE.Group(), a=(x,y,z,w,h,d)=>{ const m=new THREE.Mesh(SELB,lam('#ffd43b')); m.position.set(x,y,z); m.scale.set(w,h,d); g.add(m); }; a(0,.21,.01,.54,.22,.56); a(0,.12,.14,.6,.06,.82); g.visible=false; dev.H.add(g); return g; })();
const rlGuards=(X,r)=>{ stWatcher('Goon0',[[28,-9],[9,-9]].map(q=>[rlx(q[0]),rlz(q[1])]),{range:r}); stWatcher('Hat1',[[20,9],[30,9],[30,3],[27,3]].map(q=>[rlx(q[0]),rlz(q[1])]),{range:r}); stWatcher('Goon1',[[46,-10],[68,-10]].map(q=>[rlx(q[0]),rlz(q[1])]),{range:r+2}); stWatcher('Hat2',[[102,1],[64,1]].map(q=>[rlx(q[0]),rlz(q[1])]),{range:r+2}); stWatcher('Goon3',[[rlx(122),rlz(-1)]],{range:r+2,h:-Math.PI/2}); stWatcher('Goon4',[[86,-11],[106,-11]].map(q=>[rlx(q[0]),rlz(q[1])]),{range:r}); for(const n of stWatchers()) n.hitF=()=>{ X.spot=1; }; };
const rlLoudGun=()=>P.fireT>0&&!melee(P.weapon)&&P.weapon!=='cam';

// ================= 19. Opening Soon =================
const RLSUB=()=>[{nm:'the breaker room',x:rlx(16),y:1.7,z:rlz(-27.4),size:2.6},{nm:'the money on the platform',x:rlx(74),y:1.6,z:rlz(-12.2),size:3.4},{nm:'the vault door',x:rlx(125.6),y:2.2,z:rlz(0),size:3.8}];
mission_({id:'soon',name:'Opening Soon',who:'rook',card:4,need:['serve'],at:{x:-353.5,z:10.3,h:0},reward:6000,
  desc:'Put on a hard hat and have a look at the subway station that has been opening soon since 2017.',
  offer(){ stRing('rook',[['Rook','I need your eyes and your telephone. King and Sherbourne.'],['Dev','The subway station? It\'s not open.'],['Rook','No, dear. It isn\'t, is it?']]); },
  intro(done){ stStage({Dev:[-355.4,9.6],Rook:[-352.4,11],Goose:[-350.2,9.4],Mari:[-353.8,8.3],Wren:[-356.8,11.2]}); for(const k of ['Goose','Mari','Wren']) stLook(stN(k),stN('Rook')); P.h=Math.atan2(3,1.4); stScene(['Rook','Dev','Goose','Mari','Wren'],[
      ['Wren','I pulled the contracts. The city has poured money into that hole every year since 1997, and nobody has ever seen a train.',{to:'Rook',shot:'wide'}],
      ['Mari','So it\'s a subway station with no subway.',{to:'Wren'}],
      ['Rook','It\'s a bank with excellent parking. Forty years of Connie\'s money, under the one building in Toronto nobody expects to open.',{to:'Dev',shot:'close'}],
      ['Goose','I used to wait for that station. I had a schedule and everything.',{to:'Rook'}],
      ['Dev','You call her Connie.',{to:'Rook',shot:'close'}],
      ['Rook','In 1986 I needed a getaway driver. She drove a cab. She was the smoothest driver I ever saw. ...She left with the money, and I left with the police.',{to:'Dev',shot:'close'}],
      ['Rook','Go and look. Hard hat, clipboard. Photograph the breaker room, the money, and the door. Nobody in history has stopped a man with a clipboard.',{to:'Dev'}]
    ],done); },
  steps:X=>[
    {o:'Go to the station entrance at King and Sherbourne',tg:RLK,r:2.6,foot:true,cp:()=>({x:-350,z:7.6,h:0}),on(){ stDevCar(-345,4.6,Math.PI/2); }},
    stThen((X,next)=>{ DHAT.visible=true; ST.undo.push(()=>{ DHAT.visible=false; }); X.hat=1; rlDown([['Dev','Opening soon. Okay. Act like you know what a girder is.',{shot:'close'}]],next); }),
    {o:X=>{ const n=X.subs?X.subs.filter(s=>!s.got):[]; return 'Take photos: '+n.map(s=>s.nm).join(', '); },cp:()=>rlAt(6,0,Math.PI/2),b:['Clipboard','The hat helps: they have to get close. Stay out of the lit cones. Aim to look through the camera.'],calm:true,
      on(X,r){ rlBuild(); rlReset(); DHAT.visible=true; ST.undo.push(()=>{ DHAT.visible=false; }); X.spot=0; X.dn=0; X.subs=RLSUB(); rlGuards(X,8.5); stCamGive(); },subj:X=>X.subs,
      tick(X,dt){ if(rlLoudGun()) X.spot=1; if(stWatch(X,dt)){ stFail('The hat fooled nobody.'); return false; } stSpotBar(X); if(X.subs.every(s=>s.got)){ X.dn+=dt; return X.dn>1.2; } return false; },off(){ ST.bar=null; stCamBack(); },mm(c,k,dot,X){ rlCones(c,k); for(const s of X.subs||[]) if(!s.got) dot(s.x,s.z,'#ffc23d',4); }},
    {o:'Have a look in the site office',tg:()=>({x:rlx(16),z:rlz(22)}),r:2.4,cp:()=>rlAt(clamp(P.x-RL.X,3,100),clamp(P.z-RL.Z,-5,4),0),calm:true,on(X,r){ X.spot=0; DHAT.visible=true; if(r){ ST.undo.push(()=>{ DHAT.visible=false; }); rlGuards(X,8.5); } else stSay('Rook','Lovely pictures. There\'s an office on the plans, by the gates. See what they keep in it.'); },tick(X,dt){ if(rlLoudGun()) X.spot=1; if(stWatch(X,dt)){ stFail('The hat fooled nobody.'); return false; } stSpotBar(X); return hyp(P.x-rlx(16),P.z-rlz(22))<3; },off(){ ST.bar=null; },mm:(c,k)=>rlCones(c,k)},
    stThen((X,next)=>{ for(const n of [...ST.cast]) stGone(n); stStage({Dev:[rlx(15.5),rlz(25.4),0]}); stScene(['Dev','Wren'],[
        ['Dev','There\'s an old locker in here. Nobody ever cleaned it out.',{shot:'wide'}],
        ['Wren','What\'s in it?',{to:'Dev',shot:'close'}],
        ['Dev','A hard hat. "S. Okafor." And a lunch box. There are two pictures taped inside the lid.',{shot:'close'}],
        ['Wren','Pictures of what?',{shot:'close'}],
        ['Dev','Me. And you. Side by side.',{shot:'close',d:3.4}],
        ['Wren','...Take them with you.',{shot:'close'}],
        ['Connie','And this is the office? How charming.',{shot:'wide',to:'Dev',start(){ const c=rlS('Connie',15.4,17.6,0), g=rlS('Goon5',18,17,0), k=rlS('Gage',13.4,17.2,0); P.h=Math.PI; stLook(c,P); stLook(g,P); stLook(k,P); }}],
        ['Connie','You there, dear. With the hat. Will it be ready?',{to:'Dev',shot:'close'}],
        ['Dev','...Yes, ma\'am. Very, uh. Very level.',{to:'Connie',shot:'close'}],
        ['Connie','Good. I do hate a crooked floor.',{to:'Dev',shot:'close'}],
        ['Connie','Samuel stood just there, you know. Same hat. He told me no. Nobody else ever has.',{to:'Dev',shot:'close'}],
        ['Connie','We\'ve moved the pour up, Mr. Okafor. Thursday at midnight. Preston, see him out.',{to:'Dev'}],
        ['Gage','You heard my aunt! See him OUT!',{to:'Dev',shot:'close'}]
      ],()=>{ for(const k of ['Connie','Gage','Goon5']) smHide(stN(k)); next(); }); }),
    {o:()=>gLeft(ST.gs)>2?`Fight your way to the elevator: ${gLeft(ST.gs)} in the way`:'Get to the elevator',tg:()=>({x:rlx(2.4),z:rlz(0)}),r:2.6,cp:()=>rlAt(16,22,Math.PI),calm:true,b:['She knew','Get back to the elevator.','red'],on(X){ DHAT.visible=true; ST.undo.push(()=>{ DHAT.visible=false; }); if(melee(P.weapon)) stArm('smg',180); P.hp=100; for(const [x,z,h] of [[16,6,0],[9,3,.5],[22,-2,0],[28,4,-1],[6,-7,.6],[31,-3,-1]]) stG(rlx(x),rlz(z),h,{chase:true,hp:80}); stSay('Dev','Nobody stops a man with a clipboard, Ruth? NOBODY?'); },mm(c,k){ gDots(c,k,ST.gs); }},
    stThen((X,next)=>{ ST.gs.forEach(g=>{ if(g){ g.guard=false; retireOfficer(g); } }); ST.gs.length=0; rlUp(()=>{ DHAT.visible=false; next(); }); })
  ],
  end:'Thursday. Midnight. Bring a truck.',clean(){ DHAT.visible=false; rlReset(); },
  won(first){ if(!first) return; smLater(8,()=>smTxt('rook','We need cement and we need explosives. Marisol has one errand and Gordon has the other. God help us all.')); smLater(20,()=>smTxt('wren','I put the lunch box on my desk. I keep opening it.')); }});
function rlCones(c,k){ yardMM(c,k); }

// ================= 20. Slow Pour (setup) =================
function rlMixer(p,o){ const v=stCar('armored','#e9e4da',p,o), d=new THREE.Group(); const b=new THREE.Mesh(new THREE.CylinderGeometry(.95,1.45,3.5,14),lam('#f4f4f4')), s=new THREE.Mesh(new THREE.CylinderGeometry(1.3,1.5,.5,14),lam('#ff7a1a')), n=new THREE.Mesh(new THREE.CylinderGeometry(.5,.95,.7,12),lam('#9aa3a8')); s.position.y=-.8; n.position.y=2.05; d.add(b,s,n); d.position.set(0,2.5,-1); d.rotation.x=-1.25; v.mesh.add(d); v.drum=b; v.drumG=d; return v; }
const SPR=[[[-316,-236],[[-316,-156],[-156,-156],[-84,-160],[-84,-84],[76,-84],[76,76],[160,84],[228,84]]],[[84,-400],[[76,-316],[76,-240],[236,-236],[236,-84],[236,4],[236,70]]]];
mission_({id:'hats',name:'Slow Pour',who:'mari',prep:1,need:['soon'],at:{x:361,z:149.7,h:Math.PI/2},reward:4000,
  desc:'Setup for the big one: keep the cement trucks away from the station, and take one for yourselves.',
  intro(done){ stStage({Dev:[362,151],Mari:[364.4,150.6]}); stScene(['Mari','Dev'],[
      ['Mari','They\'re sending cement. Two trucks, on the road right now. If they get there, the station\'s a sidewalk by lunchtime.'],
      ['Dev','So we stop two cement trucks.'],
      ['Mari','And then we take the third one. It\'s the only vehicle in the city that can park at that door and nobody asks why.',{shot:'close'}],
      ['Dev','How do you stop a cement truck?'],
      ['Mari','Same as anything, Dev. Enthusiasm.',{shot:'close'}]
    ],()=>{ smHide(stN('Mari')); done(); }); },
  steps:X=>[
    {o:X=>`Stop the cement trucks before they reach King and Sherbourne: ${X.tr?X.tr.filter(v=>!spDead(v)).length:2} left`,cp:()=>({x:362,z:151,h:Math.PI/2}),mk:false,calm:true,ride:()=>devCar,
      tg:X=>{ const L=(X.tr||[]).filter(v=>!spDead(v)), p=playerPos(); L.sort((a,b)=>spTo(a)-spTo(b)); return L[0]&&L[0].pos; },b:['Slow Pour','Shoot them, ram them, whatever works. Get the closest one first.','red'],
      on(X){ stDevCar(369,154.8,Math.PI/2); if(melee(P.weapon)||!P.owned.smg) stArm('smg',240); X.tr=SPR.map(([a,pts],i)=>{ const v=rlMixer({x:a[0],z:a[1],h:i?Math.PI:0},{hp:230}); v.path0=pts; stPath(v,pts,i?10.5:11.5); dressDriver(v,CAST['Hat'+i].s,CAST['Hat'+i].k,CAST['Hat'+i].cap); return v; }); X.said=0; stSay('Mari','One coming down from Dupont, one from Spadina. I\'ve got them on the traffic cameras. Don\'t ask.'); },
      tick(X,dt){ let l=0, near=1e9; for(const v of X.tr){ if(spDead(v)){ if(!v.dn){ v.dn=1; v.ai='none'; v.path=null; toast('Cement truck stopped','green'); stSay(X.said++?'Mari':'Dev',X.said>1?'That\'s both! The city thanks you. The city has no idea.':'One down! There is SO much cement on this road!'); } continue; } l++; v.drum.rotation.y+=dt*2; const d=spTo(v); near=Math.min(near,d); if(d<14){ stFail('The cement truck got through.'); return false; } } ST.bar={l:'Closest truck',v:near/620,t:Math.round(near)+' m to go',c:'#ff7a1a',bad:.25}; return !l; },off(){ ST.bar=null; },mm(c,k,dot,X){ for(const v of X.tr||[]) if(!spDead(v)) dot(v.pos.x,v.pos.z,'#ff7a1a',5); },bm(c,k,X){ for(const v of X.tr||[]) if(!spDead(v)) mapIcon(c,v.pos.x,v.pos.z,'#ff7a1a','T',k>1.6?10:8,0,k); }},
    {o:'Steal the third truck. The driver is getting doughnuts.',tg:X=>X.mx&&X.mx.pos,r:3,mk:false,cp:true,on(X){ X.mx=rlMixer({x:286,z:155.4,h:Math.PI/2},{hp:520}); const h=stCast('Hat2',271.6,151.6,2); stSay('Mari','Third one\'s parked outside the coffee shop on Front. Keys are in it. They\'re always in it. It\'s a cement truck.'); },tick(X,dt){ if(!stOK(X.mx)){ stFail('You broke the truck you needed.'); return false; } X.mx.drum.rotation.y+=dt*2; return P.car===X.mx; }},
    {o:()=>WA.stars?'Lose the police':'Bring the truck to Mari\'s garage',tg:{x:361,z:156},r:7,cp:()=>({x:283,z:152,h:Math.PI/2}),veh:X=>X.mx,vehNm:'the cement truck',vehWhy:'The truck is finished.',clear:true,on(X,r){ if(r||!X.mx||X.mx.removed) X.mx=rlMixer({x:286,z:155.4,h:Math.PI/2},{hp:520}); X.mx.tune=1.15; const h=stN('Hat2')||stCast('Hat2',271.6,151.6,2); stWalk(h,284,152.6,5.2,()=>{ stSay('Driver','HEY! That\'s my TRUCK! I had a DOUBLE-DOUBLE in there!'); }); addStars(2,'Stole a cement truck',1,2); stTalk([['Dev','It handles like a fridge!'],['Mari','It\'s ten tonnes of wet rock. Brake early. Brake YESTERDAY.'],['Dev','There\'s a coffee in here.'],['Mari','Is it good?'],['Dev','...It\'s really good.']],{wait:3,car:true}); },always(X,dt){ if(X.mx&&X.mx.drum) X.mx.drum.rotation.y+=dt*2; }}
  ],
  end:'You own a cement truck.',won(first){ if(first) smLater(6,()=>smTxt('mari','ok hosed it out. theres a bench in the drum now. it seats four. its the worst thing ive ever built')); }});
const spDead=v=>!stOK(v)||v.hp<=12||v.deadDriver, spTo=v=>{ const L=[[v.pos.x,v.pos.z],...(v.goal?[[v.goal.x,v.goal.z]]:[]),...(v.path||[])]; let s=0; for(let i=1;i<L.length;i++) s+=hyp(L[i][0]-L[i-1][0],L[i][1]-L[i-1][1]); return s; };

// ================= 21. Boom (setup) =================
const BMQ={x:436,z:-350}, BML={x:404,z:249};
mission_({id:'boom',name:'Boom',who:'goose',prep:1,need:['soon'],at:{x:-182.7,z:90.4,h:0},reward:4000,
  desc:'Setup for the big one: Goose knows where somebody keeps their dynamite.',
  intro(done){ stStage({Dev:[-184.2,90.2],Goose:[-181.2,90.4]}); stScene(['Goose','Dev'],[
      ['Goose','So there\'s this quarry up at the Brick Works. They\'ve got blasting charges. For blasting.'],
      ['Dev','Have you ever handled explosives, Goose?'],
      ['Goose','I was on the power play for six years.'],
      ['Dev','That\'s not...'],
      ['Goose','You just have to be gentle with them, Dev. Like a Zamboni.',{shot:'close'}]
    ],done); },
  steps:X=>[
    {o:'Drive to the Brick Works with Goose',tg:BMQ,r:20,mk:false,cp:()=>({x:-184,z:87,h:0}),on(){ stDevCar(-186,84.6,Math.PI/2); stCast('Goose',-181.6,88.6,0,{mode:'ally'}); stTalk([['Goose','Doctor says I can be shot again in six to eight weeks.'],['Dev','That\'s not what they said.'],['Goose','They said no contact sports.'],['Dev','How are the geese?'],['Goose','Wayne bit a mailman. Gordie\'s good.'],['Dev','You named a goose after yourself?'],['Goose','...After my dad.']],{wait:2,car:true}); },tick:()=>hyp(playerPos().x-BMQ.x,playerPos().z-BMQ.z)<46},
    {o:X=>gLeft(ST.gs)&&!(X.n>0)?`Get the charges: ${X.n||0} of 3. Guards: ${gLeft(ST.gs)}`:`Get the charges: ${X.n||0} of 3`,cp:true,calm:true,mk:false,b:['Boom','Three cases, somewhere around the yard. They\'re on your map.'],
      on(X,r){ if(melee(P.weapon)) stArm('smg',180); X.n=0; if(r) stCast('Goose',P.x-2,P.z+1,0,{mode:'ally'}); X.cs=[]; for(const [x,z] of BMC){ const m=lootMesh('case'); m.position.set(x,0,z); m.scale.setScalar(1.5); X.cs.push({m,x,z}); } ST.undo.push(()=>{ for(const c of X.cs||[]) scene.remove(c.m); }); for(const [x,z,h] of BMG) stG(x,z,h,{r:26,hp:85}); },
      tick(X){ for(const c of X.cs) if(!c.got&&P.mode==='foot'&&hyp(P.x-c.x,P.z-c.z)<1.9){ c.got=1; c.m.visible=false; X.n++; stSfx('pickup'); toast(`Charges: ${X.n} of 3`,'green'); if(X.n===2) stSay('Goose','Dev, this one\'s got a little clock on it. That\'s neat.'); } return X.n>=3; },mm(c,k,dot,X){ gDots(c,k,ST.gs); for(const q of X.cs||[]) if(!q.got) dot(q.x,q.z,'#ffc23d',4.5); }},
    {o:'Throw it in the lake! Take the Don Valley Parkway down to the water',tg:BML,r:8,stop:false,T:64,late:'Goose was holding it.',cp:true,ride:()=>devCar,calm:true,b:['One of them is ticking','Goose pressed the button. Get to the lake before it goes.','red'],
      on(X,r){ if(hyp(devCar.pos.x-P.x,devCar.pos.z-P.z)>60||!stOK(devCar)){ const p=ST.cpP; stDevCar(p.x>408?p.x-3:411,clamp(p.z,-388,-330),0); } stTalk([['Goose','Dev? I pressed the little clock.'],['Dev','You WHAT?'],['Goose','It\'s counting the wrong way.'],['Dev','GET IN THE CAR! GET IN THE CAR!']],{wait:.1}); X.sd=0; X.w=ST.T; },
      tick(X,dt){ if(!stN('Goose')) stCast('Goose',P.x-1.5,P.z,0,{mode:'ally'}); ST.bar={l:'Ticking',v:ST.T/64,t:Math.ceil(ST.T)+' s',c:'#ff3b3b',bad:.3}; X.bp=(X.bp||0)-dt; if(X.bp<=0){ X.bp=clamp(ST.T/60,.12,1); try{ HSAudio.ui('tick'); }catch(e){} }
        if(P.car) stYield(P.car,dt,46); const q=X.sd; if(q===0&&ST.T<53){ X.sd=1; stTalk([['Dev','Can\'t you just press it again?!'],['Goose','I did! It went faster!']],{wait:0}); } if(q===1&&ST.T<35){ X.sd=2; stTalk([['Goose','Is it bad that it\'s warm?'],['Dev','IT\'S VERY BAD THAT IT\'S WARM!']],{wait:0}); } if(q===2&&ST.T<18){ X.sd=3; stSay('Goose','I love you, Dev. Not in a weird way.'); }
        if(ST.T<.3){ blast(P.x+3,1,P.z+3,9,true); } return P.mode==='car'&&hyp(P.car.pos.x-BML.x,P.car.pos.z-BML.z)<10; },off(){ ST.bar=null; }},
    stThen((X,next)=>{ const v=P.car; if(v){ v.vx=v.vz=0; } stStage({Dev:[BML.x-3,BML.z+1.6,0],Goose:[BML.x,BML.z+2.4,0]}); const g=stN('Goose'), m=lootMesh('case'); m.scale.setScalar(1.5); m.position.set(g.x+.5,0,g.z+.9); let t=0, done=0; ST.undo.push(()=>scene.remove(m)); stScene(['Goose','Dev'],[
        ['Goose','Stand back, Dev. He shoots...',{shot:'wide',still:true,at(k){ g.AR.rotation.x=-k*2.4; g.AL.rotation.x=-k*2; }}],
        {d:2.6,from:[BML.x+7,2.2,BML.z-5],to:[BML.x+6.4,2.4,BML.z-4],look:()=>[BML.x,2,BML.z+16],fov:58,noClip:true,who:'Goose',text:'...he SCORES!',start(){ punchS(); g.AR.rotation.x=1.1; g.AL.rotation.x=.9; },at(k,dt){ t+=dt; m.position.set(g.x+.5,Math.sin(Math.min(1,t/1.5)*Math.PI)*6,g.z+.9+t*24); m.rotation.x+=dt*9; if(t>1.5&&!done){ done=1; m.visible=false; for(let i=0;i<3;i++) blast(g.x+rnd(-3,3),WATER_Y+1+i*2,g.z+38+rnd(-3,3),6,true); } }},
        ['Dev','...',{to:'Goose',shot:'close',d:1.8}],
        ['Goose','Six years on the power play, Dev.',{to:'Dev',shot:'close'}]
      ],()=>{ animLimbs(g,0,0); g.mode='ally'; if(v&&stOK(v)) enterNow(v,true); next(); }); }),
    {o:'Take the other two to Mari\'s garage. GENTLY.',tg:{x:361,z:156},r:7,cp:()=>({x:BML.x-4,z:BML.z,h:-Math.PI/2}),ride:()=>devCar,car:true,on(X,r){ if(r) stDevCar(BML.x,BML.z-3,-Math.PI/2); if(!stN('Goose')) stCast('Goose',P.x-2,P.z,0,{mode:'ally'}); stTalk([['Goose','These two don\'t have clocks. I checked.'],['Dev','How did you check?'],['Goose','I shook them.']],{wait:1}); }}
  ],
  end:'Two charges left. Two is plenty.',won(first){ if(!first) return; newsPush('Explosion in harbour "probably a goose"','Witnesses report a large man in a hockey jersey celebrating on the quay.','City'); smLater(8,()=>smTxt('goose','Wayne is mad at me. He thinks the boom was about him.')); }});
const BMC=[[438,-357],[466,-366],[420,-346]], BMG=[[433,-360,0],[446,-353,1.5],[462,-362,-1.2],[469,-371,-1.5],[424,-351,-.6],[415,-339,-.5],[450,-337,-.2]]; // the yard at the Brick Works: cases, guards

// ================= 22. HEIST: The Relief Line =================
const RLPAY=X=>Math.round((X.n||0)*(X.loud?36000:44000)), RLW=[[156,0],[103,0],[103,51],[228,51]], RLWL=53+51+125;
function rlAlong(x,z){ let b=0, bd=1e9, s=0; for(let i=1;i<RLW.length;i++){ const [ax,az]=RLW[i-1], [bx,bz]=RLW[i], L=hyp(bx-ax,bz-az), k=clamp(((x-ax)*(bx-ax)+(z-az)*(bz-az))/(L*L),0,1), d=hyp(x-ax-(bx-ax)*k,z-az-(bz-az)*k); if(d<bd){ bd=d; b=s+k*L; } s+=L; } return b; }
function rlPt(s){ for(let i=1;i<RLW.length;i++){ const [ax,az]=RLW[i-1], [bx,bz]=RLW[i], L=hyp(bx-ax,bz-az); if(s<=L||i===RLW.length-1){ const k=clamp(s/L,0,1); return {x:ax+(bx-ax)*k,z:az+(bz-az)*k,h:Math.atan2(bx-ax,bz-az)}; } s-=L; } }
const rlCrew=(x,z)=>{ [['Goose',-1.6,1.4],['Mari',-1.6,-1.4],['Rook',-3,0]].forEach(([k,a,b])=>{ const n=rlS(k,x+a,z+b,Math.PI/2,{mode:'ally'}); if(k==='Rook') n.noGun=1; }); };
function rlLoud(X){ X.loud=1; X.went=1; ST.bar=null; banner('They\'ve seen you','So much for quiet.','red'); for(const n of stWatchers()){ const x=n.x, z=n.z, h=n.h; stGone(n); stG(x,z,h,{chase:true,hp:85}); } stArm('smg',200); stSay('Goose','Okay! Loud it is! I\'m better at loud!'); }
const rlBrk=[[16,-26.4],[91,-28.4]];
mission_({id:'relief',name:'The Relief Line',who:'rook',need:['hats','boom'],at:{x:361,z:149.7,h:Math.PI/2},reward:RLPAY,pay:264000,
  desc:'HEIST. Thursday night. Rob the subway station that never opened, before it\'s full of cement.',
  offer(){ stRing('rook',[['Rook','It\'s Thursday.'],['Dev','I know.'],['Rook','I\'ve worn the same shoes since 1986, waiting for this. Marisol\'s garage. Don\'t be late.']]); },
  intro(done){ const ri=STORY.f.rico===1, S={Dev:[362.4,151],Rook:[364.6,149.6],Mari:[358.8,150],Goose:[366.4,152],Wren:[360,153.4]}; if(ri) S.Rico=[368.4,150.2]; stStage(S); for(const k in S) if(k!=='Dev'&&k!=='Rook') stLook(stN(k),stN('Rook')); CLOCK.h=22.2; stScene(['Rook','Dev','Goose','Mari','Wren'],[
      ['Rook','One elevator. Two breaker rooms. One door. Behind it, forty years of other people\'s money.',{to:'Dev',shot:'wide'}],
      ['Wren','And one filing cabinet. Every payoff she ever made, she kept a receipt. That\'s what I want. You can have the rest.',{to:'Rook'}],
      ['Mari','We go in with the cement. Nobody looks in the drum.',{to:'Dev'}],
      ['Goose','I\'ve been practising being cement.',{to:'Mari',shot:'close'}],
      ...(ri?[['Rico','And what do I do?',{to:'Rook',shot:'close'}],['Rook','You stay by the telephone, and you don\'t tell anyone anything. Can you do that?',{to:'Rico'}],['Rico','...I can do ONE of those!',{to:'Rook',shot:'close'}]]:[]),
      ['Rook','So. We can walk in like ghosts: cut the lights, and I open the door with my own two hands. Or Gordon\'s charges and a drill, and God help the neighbours.',{to:'Dev'}],
      ['Rook','Your move, pawn.',{to:'Dev',shot:'close'}]
    ],()=>stChoose('Plan the job','The Relief Line · King and Sherbourne',[
      {label:'Quiet: Rook cracks the door',sub:'Sneak past the guards and cut both breakers. Nothing burns, so there\'s more to carry.',right:'up to $264,000',fn(){ ST.x.loud=0; stSay('Rook','Good. I\'ve been saving these hands for forty years.'); done(); }},
      {label:'Loud: charges and a drill',sub:'Guns the whole way. Hold the door while the drill runs.',right:'up to $216,000',fn(){ ST.x.loud=1; stSay('Goose','I brought the heavy one, the light one, AND a snack.'); done(); }}])); },
  steps:X=>[
    {o:'Drive the cement truck to the station',tg:{x:RLK.x,z:84},r:6,cp:()=>({x:363,z:152,h:Math.PI/2}),veh:X=>X.mx,vehNm:'the cement truck',vehWhy:'The truck is finished.',ride:X=>X.mx,clear:true,on(X){ for(const k of ['Goose','Mari']) smHide(stN(k)); X.mx=rlMixer({x:369,z:154.8,h:-Math.PI/2},{hp:700}); X.mx.tune=1.15; CLOCK.h=23; stSeat(X.mx,stCast('Rook',0,0,0,{mode:'ally'}),0); stTalk([['Rook','You drive like she did.'],['Dev','Like Connie?'],['Rook','Smooth. Like the road owed you something. I\'ve been trying to decide whether to tell you that.'],['Goose','Is it dark in there for anybody else?'],['Mari','Goose, you\'re in a DRUM. Stop leaning on the button.'],['Rook','In \'86 I had a plan for everything except the driver. Don\'t make me wrong twice, dear.']],{wait:2,car:true}); },always(X,dt){ if(X.mx&&X.mx.drum&&!X.mx.removed) X.mx.drum.rotation.y+=dt*.7; }},
    stThen((X,next)=>{ DHAT.visible=!X.loud; ST.undo.push(()=>{ DHAT.visible=false; }); for(const n of [...ST.cast]) if(n.seat) stUnseat(n); rlDown([],()=>{ rlCrew(5,0); stScene(['Rook','Goose','Mari','Dev'],[
        ['Mari','There\'s a bench in that drum and I\'m never sitting on it again.',{to:'Rook',shot:'wide'}],
        ['Goose','Opening soon, huh? ...Neat.',{to:'Mari'}],
        ['Rook',X.loud?'Both breakers first, or the door locks itself. And then make all the noise you like.':'Both breakers. One past the gates on the left, one at the far end of the platform. We\'ll wait here. If they see you, it\'s a different kind of evening.',{to:'Dev',shot:'close'}]],next); }); }),
    {o:X=>`${X.loud?(gLeft(ST.gs)?'Fight through and cut':'Cut'):'Sneak in and cut'} the breakers: ${(X.b0?1:0)+(X.b1?1:0)} of 2`,cp:()=>rlAt(6,0,Math.PI/2),calm:true,mk:false,
      tg:X=>{ const [x,z]=rlP(), L=rlBrk.filter((q,i)=>!X['b'+i]); L.sort((a,b)=>hyp(a[0]-x,a[1]-z)-hyp(b[0]-x,b[1]-z)); return L[0]?{x:rlx(L[0][0]),z:rlz(L[0][1])}:null; },
      on(X,r){ rlBuild(); rlReset(); X.b0=X.b1=0; X.spot=0; if(r||!stN('Rook')) rlCrew(5,0); if(r&&X.went){ X.loud=0; X.went=0; } if(X.loud){ stArm('smg',240); for(const [x,z,h] of [[14,-6,-1.5],[20,6,-1.5],[28,-4,-1.5],[30,8,-1.5],[50,-5,-1.5],[60,-11,-1.5],[70,-2,-1.5],[88,-6,-1.5],[96,-12,-1.5],[104,2,-1.5],[91,-22,0]]) stG(rlx(x),rlz(z),h,{r:22,hp:90}); banner('The Relief Line','Clear the station and pull both breakers.','gold'); } else { for(const k of ['Goose','Mari','Rook']) stN(k).mode='idle'; rlGuards(X,12); banner('The Relief Line','Stay out of the cones. Come up behind them and swing to put them to sleep.','gold'); } },
      tick(X,dt){ if(!X.loud){ if(rlLoudGun()) X.spot=1; if(stWatch(X,dt)){ rlLoud(X); for(const k of ['Goose','Mari']){ const n=stN(k); if(n) n.mode='ally'; } } else stSpotBar(X); } return !!(X.b0&&X.b1); },
      hint(X){ const [x,z]=rlP(), i=rlBrk.findIndex((q,j)=>!X['b'+j]&&hyp(q[0]-x,q[1]-z)<2.6); return i>=0?`${btnK('use')} pull the breaker`:null; },
      use(X){ const [x,z]=rlP(), i=rlBrk.findIndex((q,j)=>!X['b'+j]&&hyp(q[0]-x,q[1]-z)<2.6); if(i<0) return false; X['b'+i]=1; RL.lamp[i].material.color.set('#2bd66b'); stSfx('select'); thud(1); toast(`Breaker ${X.b0&&X.b1?2:1} of 2`,'green'); if(!(X.b0&&X.b1)) stSay('Rook',i?'That\'s one. The other is back by the gates.':'That\'s one. The other is at the far end of the platform.'); return true; },
      off(){ ST.bar=null; },mm(c,k,dot,X){ if(X.loud) gDots(c,k,ST.gs); else rlCones(c,k); rlBrk.forEach((q,i)=>{ if(!X['b'+i]) dot(rlx(q[0]),rlz(q[1]),'#ffc23d',4.5); }); }},
    {o:'Go to the vault door',tg:()=>({x:rlx(122),z:rlz(0)}),r:3,cp:()=>{ const [x,z]=rlP(); return rlAt(clamp(x,40,106),-.6,Math.PI/2); },calm:true,on(X,r){ if(r||!stN('Rook')) rlCrew((P.x-RL.X)-1,-.6); DHAT.visible=false; X.ml=2; for(const n of [...ST.cast]) if(n.range) stGone(n); for(const k of ['Goose','Mari','Rook']){ const n=stN(k); n.mode='ally'; if(hyp(n.x-P.x,n.z-P.z)>50){ n.x=P.x-3; n.z=P.z+(k==='Rook'?1:-1); resolve(n,.4); } } rlWide(X); stSay('Rook','Breakers are off. Bring an old woman to a door.'); },mm(c,k){ gDots(c,k,ST.gs); }},
    stThen((X,next)=>{ stStage({Dev:[rlx(121),rlz(1.6),Math.PI/2],Rook:[rlx(123.6),rlz(.2),Math.PI/2],Goose:[rlx(118.6),rlz(-1.8),Math.PI/2],Mari:[rlx(118),rlz(1.8),Math.PI/2]}); stScene(['Rook','Dev','Goose'],[
        ['Rook','Oh, hello, gorgeous.',{to:'Dev',shot:'wide'}],
        ['Goose','Is she talking to me?',{to:'Rook'}],
        ['Rook',X.loud?'Put the drill there. It takes a minute. They\'ll come, so find something to stand behind.':'A Diebold. 1979. Four pins. I\'ll feel for them, and you turn when I say. The moment the dial goes gold. Not before.',{to:'Dev',shot:'close'}]],next); }),
    {o:X=>X.loud?(X.jam?'The drill jammed! Go and fix it':'Keep them off the drill'):`Open the vault: pin ${Math.min((X.pin||0)+1,4)} of 4`,cp:()=>rlAt(121,0,Math.PI/2),calm:true,mk:false,tg:X=>X.loud&&!X.jam?null:{x:rlx(124.6),z:rlz(0)},
      on(X,r){ if(r||!stN('Rook')) rlCrew(119,0); RL.vdc.h=9; RL.vd.rotation.y=0; X.pin=0; X.ms=0; X.nv=0; X.dr=0; X.jam=0; X.js=0; X.w=0; X.nx=2; stN('Rook').mode='still'; const k=stN('Rook'); k.x=rlx(124.4); k.z=rlz(-1.2); k.h=Math.PI/2; if(X.loud){ stArm('smg',240); const m=X.dm=new THREE.Mesh(new THREE.BoxGeometry(1.4,.6,.6),lam('#ff7a1a')); m.position.set(rlx(125),1.9,rlz(.4)); scene.add(m); ST.undo.push(()=>scene.remove(m)); } },
      tick(X,dt){ if(X.loud){ if(!X.jam){ X.dr+=dt/64; X.dm.position.y=1.9+Math.sin(time*60)*.02; if(Math.random()<dt*9) flash(rlx(125.7),1.9,rlz(.4),.16,'#ffd27a',.05); if(X.js<2&&X.dr>[.34,.7][X.js]){ X.js++; X.jam=1; stSfx('hangup'); stSay('Mari','It\'s jammed! Somebody HIT it!'); } } ST.bar={l:X.jam?'JAMMED':'Drill',v:X.dr,t:Math.round(X.dr*100)+'%',c:X.jam?'#ff3b3b':'#ff7a1a',bad:0};
          if(gLeft(ST.gs)<3){ X.nx-=dt; if(X.nx<=0&&X.dr<.94){ X.w++; X.nx=5; const L=X.w%2?[[42,-2],[42,2],[40,0],[44,-5],[46,0]]:[[103,50],[101,44],[105,46],[103,40],[104,34]]; for(const q of L.slice(0,X.w>2?5:4)) stG(rlx(q[0]),rlz(q[1]),0,{chase:true,hp:80}); } } if(X.dr>=1) return true; return false; }
        const n=X.pin, per=[2.6,2.2,1.8,1.5][Math.min(n,3)]; X.nv=(X.nv+dt/per)%2; const v=X.nv>1?2-X.nv:X.nv, lo=[.4,.62,.2,.5][Math.min(n,3)], gold=v>lo&&v<lo+.2; X.gold=gold; ST.bar={l:`Pin ${Math.min(n+1,4)} of 4`,v,t:gold?'NOW':'',c:gold?'#ffc23d':'#6b7680',bad:0}; return X.pin>=4; },
      hint(X){ const [x,z]=rlP(), n=hyp(x-124.6,z)<2.8; if(X.loud) return X.jam&&n?`${btnK('use')} hit the drill`:null; return n?`${btnK('use')} turn the dial when the bar goes gold`:null; },
      use(X){ const [x,z]=rlP(); if(hyp(x-124.6,z)>2.8) return false; if(X.loud){ if(!X.jam) return false; X.jam=0; punchS(); toast('Drilling','green'); return true; } if(X.gold){ X.pin++; X.nv=0; stSfx('select'); chime(); if(X.pin<4) stSay('Rook',['There\'s one. Gently.','Two. She\'s talking to me now.','Three. Forty years, Dev. Hold still.'][X.pin-1]); } else { X.ms++; X.nv=0; stSfx('hangup'); stSay('Rook',['Not yet. Wait for gold.','Patience! It isn\'t a vending machine.','My mother had better timing, and she was late to everything.'][X.ms%3]); } return true; },
      off(){ ST.bar=null; },mm(c,k){ gDots(c,k,ST.gs); }},
    stThen((X,next)=>{ if(!stN('Rook')) rlCrew(119,0); ST.gs.forEach(g=>{ if(g){ g.guard=false; retireOfficer(g); } }); ST.gs.length=0; if(X.dm) X.dm.visible=false; RL.vdc.h=0; stStage({Dev:[rlx(120.6),rlz(1.2),Math.PI/2],Rook:[rlx(122),rlz(-1),Math.PI/2],Goose:[rlx(118),rlz(-2),Math.PI/2],Mari:[rlx(117.6),rlz(1.6),Math.PI/2]}); stScene(['Rook','Dev','Goose','Mari','Connie'],[
        {d:3.6,from:[rlx(112.4),2.6,rlz(1.2)],to:[rlx(113.4),2.4,rlz(1)],look:[rlx(127),2.2,rlz(0)],fov:50,who:'Rook',text:X.loud?'Stand clear!':'...There. Good evening, gorgeous.',start(){ if(X.loud){ for(let i=0;i<4;i++) flash(rlx(126),1+i,rlz(rnd(-1.6,1.6)),1.6,'#ffd27a',.2); thud(1); shakeAmt=1.4; } else thud(1); },at(k){ RL.vd.rotation.y=-1.9*Math.min(1,k*1.15); }},
        {d:4,from:[rlx(127),2.6,rlz(0)],to:[rlx(133),2.4,rlz(0)],look:[rlx(152),1.6,rlz(1)],fov:62,who:'Goose',text:'Oh my God. It IS full.',start(){ RL.vd.rotation.y=-1.9; }},
        ['Mari','How many zeros is that? That\'s just zeros.',{to:'Rook',shot:'close'}],
        ['Connie','Good evening, Ruth. You\'ve let yourself go.',{shot:'wide',to:'Rook',start(){ stSfx('message'); }}],
        ['Rook','Connie. You stole my car in 1986.',{shot:'close'}],
        ['Connie','I stole your life, dear. The car was awful. Do you know what\'s above you, all of you? Lake Ontario. It has wanted that room for forty years.',{shot:'close'}],
        ['Dev','What does that mean?',{to:'Rook',shot:'close'}],
        {d:2.6,from:[rlx(112),2.4,rlz(2)],to:[rlx(112.6),2.2,rlz(1.8)],look:[rlx(121),1.4,rlz(0)],fov:54,who:'Rook',text:'It means grab what you can carry.',start(){ shakeAmt=1.2; thud(1); RL.wat.visible=true; RL.wat.position.y=.06; }}
      ],next); }),
    {o:X=>`Grab the money: ${X.n||0} of 6${(X.n||0)>=2?X.fl?'. Get out through the vault door when you\'re ready':'. Wren needs the filing cabinet':''}`,T:52,cp:()=>rlAt(128,0,Math.PI/2),calm:true,mk:false,b:['The lake is coming in','Stand by a pallet to fill a bag. Get the files. Leave before the water does it for you.','red'],
      tg:X=>{ if(!X.pl) return null; const [x,z]=rlP(), L=X.pl.filter(q=>!q.got); L.sort((a,b)=>hyp(a.x-x,a.z-z)-hyp(b.x-x,b.z-z)); return L[0]?{x:rlx(L[0].x),z:rlz(L[0].z)}:{x:rlx(128),z:rlz(0)}; },
      on(X,r){ RL.vdc.h=0; RL.vd.rotation.y=-1.9; RL.wat.visible=true; X.n=0; X.fl=0; X.ho=0; X.out=0; if(r||!stN('Rook')) rlCrew(131,0); for(const [k,x,z] of [['Goose',142,-7],['Mari',142,7],['Rook',133,0]]){ const n=stN(k); n.mode='idle'; n.x=rlx(x); n.z=rlz(z); } X.pl=RLPL.map(q=>({x:q[0],z:q[1]})); X.pl.push({x:158,z:0,file:1}); stSay('Wren','Dev! The cabinet! At the back!'); },late:null,
      tick(X,dt){ const [x,z]=rlP(); RL.wat.position.y=.06+(52-ST.T)/52*.5; if(Math.random()<dt*.35){ shakeAmt=Math.max(shakeAmt,.5); thud(.6); } if(ST.T<.4) return true;
        const q=X.pl.find(p=>!p.got&&hyp(p.x-x,p.z-z)<(p.file?2.4:2.9)); X.ho=q&&q===X.cur?X.ho+dt:0; X.cur=q||null; if(q){ ST.bar={l:q.file?'Samuel\'s files':'Filling the bag',v:X.ho/(q.file?1.6:2.6),c:q.file?'#4da3ff':'#5fd35a',bad:0}; if(X.ho>=(q.file?1.6:2.6)){ q.got=1; X.ho=0; stSfx('cash'); if(q.file){ X.fl=1; toast('Got the files','green'); stSay('Dev','Every name. Every year. There\'s a folder that just says SAMUEL.'); } else { X.n++; bagShow(X.n); toast(`Bag ${X.n}: ${money(RLPAY(X))}`,'gold'); } } } else ST.bar={l:'Water',v:(52-ST.T)/52,t:Math.ceil(ST.T)+' s',c:'#4da3ff',bad:0};
        if(X.pl.every(p=>p.got)) return true; return X.n>=2&&X.fl&&x<129.6; },off(){ ST.bar=null; },mm(c,k,dot,X){ for(const q of X.pl||[]) if(!q.got) dot(rlx(q.x),rlz(q.z),q.file?'#4da3ff':'#5fd35a',4); }},
    {o:'RUN! Follow the tunnel to the ladder',tg:X=>{ const [x,z]=rlP(), s=rlAlong(x,z)+16, q=rlPt(Math.min(s,RLWL-1)); return {x:rlx(s>RLWL-20?228:q.x),z:rlz(s>RLWL-20?51:q.z)}; },mk:false,calm:true,cp:()=>rlAt(Math.min(P.x-RL.X,134),0,-Math.PI/2),ride:null,b:['RUN','The lake is right behind you.','red'],
      on(X,r){ RL.vdc.h=0; RL.vd.rotation.y=-1.9; if(!X.n) X.n=2; bagShow(X.n); for(const k of ['Goose','Mari','Rook']){ const n=stN(k); if(n) stGone(n); } X.s=-9; X.eq=0; RL.wat.visible=RL.foam.visible=true; camA=P.h=-Math.PI/2; ST.undo.push(()=>{ bagShow(0); rlReset(); }); if(!X.fl) X.fl=1; stTalk([['Goose','We\'re at the ladder! Dev, where ARE you?!'],['Dev','RIGHT IN FRONT OF A LAKE!']],{wait:1}); },
      tick(X,dt){ const [x,z]=rlP(), me=rlAlong(x,z); X.s+=dt*(X.s<me-15?9.5:6.5); const q=rlPt(Math.max(0,X.s)), gap=me-X.s; RL.foam.position.set(q.x,0,q.z); RL.foam.rotation.y=q.h; RL.wat.position.y=.55+Math.min(.5,ST.t*.012); X.eq-=dt; if(X.eq<=0){ X.eq=rnd(1.6,3); shakeAmt=Math.max(shakeAmt,.7); thud(.8); const a=rlPt(me+rnd(6,16)); puff(rlx(a.x),5,rlz(a.z)); puff(rlx(a.x)+1,3,rlz(a.z)+1); } if(Math.random()<dt*14) puff(rlx(q.x)+rnd(-3,3),1.4,rlz(q.z)+rnd(-3,3));
        ST.bar={l:'The lake',v:gap/28,t:Math.max(0,Math.round(gap))+' m behind',c:'#4da3ff',bad:.3}; if(gap<1.2){ stFail('The lake got you.'); return false; } return x>226; },off(){ ST.bar=null; }},
    stThen((X,next)=>{ fadeThen(()=>{ rlReset(); rlLeave(330.4,206,Math.PI); const v=X.su=stCar('suv','#2f3a2a',{x:325.2,z:197,h:Math.PI},{hp:420,arm:.6}); v.tune=1.25; stStage({Dev:[330.4,205.4],Goose:[331,202.8],Mari:[331.8,208.2],Rook:[329.4,208]}); for(const k of ['Goose','Mari','Rook']) stLook(stN(k),P); stScene(['Goose','Mari','Rook','Dev'],[
        ['Goose','You\'re wet.',{to:'Dev',shot:'wide'}],
        ['Dev','I\'m aware, Goose.',{to:'Goose',shot:'close'}],
        ['Rook','Forty years in the ground, and it\'s still warm. Listen.',{to:'Dev',shot:'close'}],
        ['Mari','That\'s sirens. That\'s ALL the sirens. Get in, get in, get IN!',{to:'Dev',shot:'wide'}]
      ],next); },1.2); }),
    {o:X=>WA.stars?X.rk&&!X.rd?'Follow Rico\'s directions: King and Jarvis':'Lose the police':'Get the money to Suds City Laundromat',cp:()=>({x:330,z:200,h:Math.PI}),tg:X=>X.rk&&!X.rd?{x:160,z:80}:WA.stars?null:{x:-353.5,z:6},r:7,mk:false,veh:X=>X.su,vehNm:'the getaway car',vehWhy:'You lost the car, and everything in it.',ride:X=>X.su,
      on(X,r){ if(r||!X.su||X.su.removed){ X.su=stCar('suv','#2f3a2a',{x:325.2,z:197,h:Math.PI},{hp:420,arm:.6}); X.su.tune=1.25; } bagShow(0); for(const [k,s] of [['Rook',0],['Mari',1],['Goose',2]]) stSeat(X.su,ST.people[k]&&ST.cast.includes(ST.people[k])?ST.people[k]:stCast(k,0,0,0,{mode:'ally'}),s); if(!P.car) enterNow(X.su,true); X.rk=X.rd=0; addStars(X.loud?4:3,'Bank robbery',1,4); X.L=stHunt(1); if(melee(P.weapon)) stArm('smg',200); CLOCK.h=23.9; stTalk([['Mari',`${X.n} bags! That\'s ${money(RLPAY(X))}! For US!`],['Goose','I\'m going to buy the geese a pond.'],['Rook','We are not away yet. I have been exactly this happy before, and I spent the next nine years in Kingston.']],{wait:1.5,car:true}); },
      tick(X,dt){ if(X.L&&X.L.length) stHuntLeft(X.L); if(STORY.f.rico===1&&!X.rk&&ST.t>16&&WA.stars){ X.rk=1; stRing('rico',[['Rico','CUZ! It\'s me! I stayed by the phone! Come down King to Jarvis, right now! Trust me!'],['Dev','Rico, what did you DO?'],['Rico','I did a THING!']]); stSay('Rico','Come down King to Jarvis! I did a THING!'); }
        const p=playerPos(); if(X.rk&&!X.rd){ if(!ST.mk) ST.mk=mk('#ffc23d'); mkAt(ST.mk,160,80,9,12); if(P.car&&hyp(p.x-160,p.z-80)<12){ X.rd=1; rlRico(X); return false; } } else if(!WA.stars){ if(!ST.mk) ST.mk=mk('#ffc23d'); mkAt(ST.mk,-353.5,6,7,9); } else if(ST.mk){ mkFree(ST.mk); ST.mk=null; }
        return !WA.stars&&inMk(-353.5,6,7,true); },off(){ ST.crew=false; }},
    stThen((X,next)=>{ clearStars(); const ri=STORY.f.rico===1, S={Dev:[-355.4,9.6],Rook:[-352.4,11],Goose:[-350.2,9.4],Mari:[-353.8,8.3],Wren:[-357,11.4],Mom:[-349,11.6]}; if(ri) S.Rico=[-347.6,10]; stStage(S); for(const k in S) if(k!=='Dev'&&k!=='Rook') stLook(stN(k),stN('Rook')); P.h=Math.atan2(3,1.4); stScene(['Rook','Dev','Goose','Mari','Wren','Mom'],[
        ['Rook','Forty years in this business, and I have never once actually laundered money. Goose, put it on delicate.',{to:'Goose',shot:'wide'}],
        ['Mom','Dev. Is this what I think it is?',{to:'Dev'}],
        ['Dev','It\'s laundry, Mom.',{to:'Mom',shot:'close'}],
        ['Mom','Then why is the Queen in it?',{to:'Dev',shot:'close'}],
        ['Wren','It\'s all here. Every payoff, every name, every year. And the night Dad died, in her handwriting. "S.O. Handled."',{to:'Dev',shot:'close'}],
        ['Dev','So go on the air. Say the name.',{to:'Wren'}],
        ['Wren','Tomorrow at six. The whole city.',{to:'Dev',shot:'close'}],
        ...(ri?[['Rico','Can I hold one of the bags? Just hold it?',{to:'Rook',shot:'close'}],['Goose','No.',{to:'Rico'}]]:[]),
        {d:5,from:[-353.4,1.75,8.2],to:[-353.8,1.72,8.5],look:()=>[P.x,1.55,P.z],fov:34,who:'Hopper',text:'New ride request. Rider: Connie V. Rating: 4.9 stars. Pickup: Becky\'s Variety.',start(){ stSfx('message'); dev.AR.rotation.x=-1.3; },end(){ dev.AR.rotation.x=0; }}
      ],next); })
  ],
  end:X=>`You robbed the Relief Line${X&&X.loud?'':', and nobody heard a thing'}.`,clean(){ DHAT.visible=false; bagShow(0); rlReset(); },
  won(first){ newsPush('Relief Line delayed again','Officials blame "some water". The station at King and Sherbourne is now expected to open eventually.','Transit'); if(!first) return; smLater(7,()=>smTxt('hop','New ride request: Connie V. (4.9). Pickup: Becky\'s Variety, Kensington. Your rider is waiting.')); smLater(18,()=>smTxt('rook','I paid the electric bill today. In person. With a hundred. It was the best morning of my life.')); }});
function rlWide(X){ if(X.loud) return; }
function rlRico(X){ const v=P.car; v.vx*=.3; v.vz*=.3; const t=nisStart(150,0); t.nis.park={x:171,z:80,h:.15}; const r=ST.people.Rico; cutscene([
    {d:2.6,from:[152,5,66],to:[154,4,68],look:()=>[171,2,80],fov:56,noClip:true,who:'Rico',text:'Sorry! SORRY! This streetcar is NOT IN SERVICE!',start(){ ttcSnd('tram_bell',171,80); }},
    {d:2.8,from:[163,1.7,88],to:[164,1.8,87],look:()=>[171,2,80],fov:44,noClip:true,who:'Goose',text:'He stole a STREETCAR?'},
    {d:2.8,from:[180,3,94],to:[181,3.2,95],look:()=>[171,2,80],fov:52,noClip:true,who:'Rook',text:'An isolated pawn. ...On the seventh rank. Well, well.'}
  ],()=>{ clearStars(); for(const o of [...vehicles]) if(o.role==='cop'&&!o.isPlayer&&hyp(o.pos.x-160,o.pos.z-80)<90) removeVehicle(o); for(const L of [X.L||[]]){ for(const q of L) removeVehicle(q); L.length=0; } for(const o of officers) if(o.active&&!o.dead) retireOfficer(o); clearStars(); v.pos.x=152; v.pos.z=76; v.h=-Math.PI/2; v.vx=-8; v.vz=0; v.mesh.rotation.set(0,v.h,0); camA=v.h; toast('Rico blocked the road','green'); stSay('Dev','RICO! I take back SOME of it!'); }); }
// a streetcar parked across the road
const ttcStepNis=ttcStep; ttcStep=function(v,dt){ const N=v.nis; if(!N||!N.park) return ttcStepNis(v,dt); const p=N.park, c=Math.abs(Math.sin(p.h)), s=Math.abs(Math.cos(p.h)); v.g.visible=true; v.x=p.x; v.z=p.z; v.g.position.x=p.x; v.g.position.z=p.z; v.g.rotation.y=p.h; const hx=c*v.L/2+s*v.w/2, hz=s*v.L/2+c*v.w/2; v.box.minx=p.x-hx; v.box.maxx=p.x+hx; v.box.minz=p.z-hz; v.box.maxz=p.z+hz; };

// ================= 23. Last Fare =================
const LFP={x:556,z:238}, LFC={x:-112,z:-9.8};
mission_({id:'fare',name:'Last Fare',who:'unk',need:['relief'],at:{x:-250.4,z:-112,h:-Math.PI/2},reward:X=>X.end===2?250000:50000,pay:'It depends on you',
  desc:'One more ride. The rider has a 4.9 rating and a gun.',
  offer(){ stRing('mom',[['Mom','Dev, there\'s a lady here. White hair. She says you\'re her driver.'],['Dev','Mom. Go in the back of the store. Right now.'],['Mom','She brought pears.']]); },
  intro(done){ stDevCar(-236.3,-112,0); CLOCK.h=13; stStage({Dev:[-249,-114.6],Mom:[-250.8,-112.2]}); stScene(['Mom','Dev'],[
      ['Dev','Where is she? Are you okay?',{shot:'wide'}],
      ['Mom','She\'s in your car. I told her it was locked. She said it wasn\'t.'],
      ['Dev','What did she say to you?'],
      ['Mom','She said I raised a very smooth driver.',{shot:'close'}],
      ['Mom','Is that her, Dev? Is that the woman who...',{shot:'close'}],
      ['Dev','Lock the door, Mom. I\'ll be home for dinner.',{shot:'close'}],
      ['Mom','It\'s pepper pot. Don\'t you be late.',{shot:'close'}]
    ],()=>{ smHide(stN('Mom')); done(); }); },
  steps:X=>[
    {o:'Get in your car',tg:()=>devCar.pos,mk:false,cp:()=>({x:-247,z:-114,h:Math.PI/2}),on(){ stDevCar(-236.3,-112,0); stSeat(devCar,stCast('Connie',0,0,0),1); },tick:()=>P.car===devCar},
    stThen((X,next)=>{ if(P.car!==devCar) enterNow(devCar,true); if(!stN('Connie')||!stN('Connie').seat) stSeat(devCar,stCast('Connie',0,0,0),1); stCarScene(devCar,[
        ['Connie','Four point nine. I do try to be a good passenger.'],
        ['Dev','Is that a gun?'],
        ['Connie','It\'s a small one. Don\'t fuss. The Port Lands, please. There\'s a helicopter.'],
        ['Dev','And if I say no?'],
        ['Connie','Your father said no. Keep driving, dear.']
      ],next); }),
    {o:'Drive Connie to the Port Lands',tg:LFP,r:9,stop:false,cp:()=>({x:-236.3,z:-112,h:0}),veh:()=>devCar,vehNm:'your car',vehWhy:'The ride is over.',ride:()=>devCar,calm:true,noGuns:'She shot first.',
      on(X,r){ if(r){ stDevCar(-236.3,-112,0); stSeat(devCar,stCast('Connie',0,0,0),1); } X.q=0; stTalk([['Connie','You know, I started in a cab. Nineteen seventy-nine. Nights.'],['Connie','People tell a driver everything. You\'re furniture. I learned the whole city from the front seat.'],['Dev','So did I.'],['Connie','I know. That\'s why I left the bag in your car.'],['Dev','...That was on PURPOSE?'],['Connie','I needed to see what you\'d do with it. Most of them bring it back. You robbed my streetcar. I was so proud.'],['Dev','You had my dad killed.'],['Connie','I had a very good engineer who wanted to tell the truth. I offered him a great deal of money. He laughed at me. Samuel had a lovely laugh.'],['Connie','I\'m seventy-four, Dev. I have a nephew who sells condominiums. Who do you think I\'m going to leave it to?'],['Connie','Two hundred and fifty thousand for this ride. And after that... the phone. The one that rings at three in the morning. It would be yours.']],{wait:1.5,car:true,then(){ X.q=1; }}); },
      tick(X){ if(X.q===1&&!CUT.on&&P.car===devCar){ X.q=2; devCar.vx*=.5; devCar.vz*=.5; stChoose('Connie\'s offer','"Keep driving, dear." Or don\'t.',[
            {label:'"Hopper records every ride, ma\'am."',sub:'Turn the car around. Take her to City Hall, live on the air.',fn(){ X.end=1; stGo(ST.i+1); }},
            {label:'"...Sit back. Fifteen minutes."',sub:'Take the money. Take the phone. Take her to the helicopter.',right:'$250,000',fn(){ X.end=2; stGo(ST.i+1); }}]); } return false; }},
    stThen((X,next)=>{ if(P.car!==devCar) enterNow(devCar,true); if(!stN('Connie')) stSeat(devCar,stCast('Connie',0,0,0),1); stCarScene(devCar,X.end===1?[
        ['Dev','You know what I like about this app? It records every ride. For safety.'],
        ['Connie','...Turn it off.'],
        ['Dev','I can\'t. I\'ve tried. It\'s in the terms and conditions.'],
        ['Wren','And we\'re live on CP6. That was Constance Vale, in her own words. Two million of you are listening. Keep driving, Dev.'],
        ['Connie','Oh, you clever boy. Preston? Come and get me. Bring everyone.']]:[
        ['Dev','Two hundred and fifty.'],
        ['Connie','In the bag at your feet. It\'s always been at your feet, dear.'],
        ['Wren','Dev? Dev, your phone is still on. I can hear you. Dev, what are you DOING?'],
        ['Connie','Hang up, please. It\'s rude to have two conversations.']],()=>{ if(X.end===2) stSfx('hangup'); next(); }); }),
    {o:X=>X.end===2?'Get Connie to the helicopter':'Get Connie to City Hall',tg:X=>X.end===2?LFP:{x:LFC.x,z:-4},r:8,stop:false,cp:()=>({x:P.car?P.car.pos.x:P.x,z:P.car?P.car.pos.z:P.z,h:P.car?P.car.h:0}),veh:()=>devCar,vehNm:'your car',vehWhy:'The ride is over.',ride:()=>devCar,calm:true,
      on(X,r){ if(r){ const c=ST.cpP; stDevCar(c.x,c.z,c.h); stSeat(devCar,stCast('Connie',0,0,0),1); } if(X.end===1){ X.L=stHunt(2); stTalk([['Connie','My nephew is an idiot, but he has a great many cars.'],['Dev','Child lock\'s on, by the way.'],['Connie','I\'m aware, dear. I tried it at the first light.'],['Wren','Every camera in the city is at City Hall. Just get here, Dev.'],['Connie','You could have had all of it.'],['Dev','I\'ve got a rating to think about.']],{wait:2,car:true}); } else { addStars(4,'Aiding a fugitive',1,4); stTalk([['Wren','This is Wren Okafor, CP6. The driver is... The driver is my brother.'],['Connie','Family. They always take it personally.'],['Dev','How do you sleep?'],['Connie','Like a baby. I had the phone put in the other room.'],['Dev','They\'re everywhere.'],['Connie','They\'re a hundred feet behind you, and they\'ll always be a hundred feet behind you. That\'s the job. Smoothly, dear.']],{wait:2,car:true}); } },
      tick(X){ if(X.L&&X.L.length) stHuntLeft(X.L); const t=X.end===2?LFP:{x:LFC.x,z:-4}; return P.car===devCar&&hyp(devCar.pos.x-t.x,devCar.pos.z-t.z)<(X.end===2?12:9); },off(){ ST.crew=false; }},
    stThen((X,next)=>{ clearStars(); for(const o of officers) if(o.active&&!o.dead) retireOfficer(o); if(X.end===2){ lfTake(X,next); return; } fadeThen(()=>{ if(P.car) exitCar(true); stDevCar(-104,-4.4,-Math.PI/2); stStage({Dev:[-113.6,-9.4],Connie:[-111,-9],Wren:[-114.4,-12.2]}); stLook(stN('Wren'),stN('Connie')); X.gs=stCar('suv','#141518',{x:-120,z:-4.6,h:Math.PI/2},{hp:1500}); stScene(['Wren','Connie','Dev'],[
        ['Wren','Constance Vale. You\'re live. Where is the money that was meant for the Relief Line?',{to:'Connie',shot:'wide'}],
        ['Connie','Young lady, I AM the Relief Line.',{to:'Wren',shot:'close'}],
        ['Wren','Samuel Okafor.',{to:'Connie',shot:'close',d:2.4}],
        ['Connie','...He laughed at me.',{to:'Wren',shot:'close',d:3.2}],
        ['Gage','AUNTIE! GET IN!',{to:'Connie',shot:'wide',start(){ const g=stCast('Gage',-117.4,-7.4,.8); stLook(g,stN('Connie')); try{ HSAudio.horn('car',{x:-120,z:-4.6}); }catch(e){} const c=stN('Connie'); stWalk(c,-118,-6.6,4.6,()=>smHide(c)); }}],
        ['Dev','Oh, come ON!',{shot:'close',d:1.8}],
        ['Goose','Dev! I brought the light one!',{to:'Dev',shot:'wide',start(){ stLook(stCast('Goose',-108.6,-10.4,0),P); }}]
      ],next); },1); }),
    {o:'Don\'t lose the Commissioner',cp:()=>({x:-104,z:-8,h:0}),calm:true,ride:()=>devCar,mk:false,tg:X=>X.gs&&X.gs.pos,b:['Last Fare','Gage is driving her to the Port Lands. Stay on them.','red'],
      on(X,r){ if(r||!X.gs||X.gs.removed) X.gs=stCar('suv','#141518',{x:-120,z:4.4,h:Math.PI/2},{hp:1500}); const v=X.gs; v.pos.set(-92,0,4.4); v.h=Math.PI/2; v.mesh.rotation.set(0,v.h,0); for(const k of ['Gage','Wren','Connie']){ const n=stN(k); if(n) stGone(n); } stDevCar(-112,4.4,Math.PI/2); devCar.hp=Math.max(devCar.hp,devCar.s.hp); devCar.armK=.45; stSeat(devCar,stN('Goose')||stCast('Goose',0,0,0,{mode:'ally'}),0); ST.people.Goose.mode='ally'; enterNow(devCar,true); camA=devCar.h; stArm('smg',300); stPath(v,[[-76,4],[76,4],[236,4],[316,10],[316,156],[316,236],[400,244],[490,244],[552,244]],19); dressDriver(v,CAST.Gage.s,CAST.Gage.k,null); v.hp0=v.hp; X.far=0; X.L=null; X.h=0; stTalk([['Gage','Auntie, they\'re BEHIND us!'],['Connie','Then go FASTER, Preston. Honestly.'],['Goose','Is that the condo guy? I put a deposit on one of those!'],['Dev','You bought a CONDO, Goose?'],['Goose','It\'s opening soon!']],{wait:2}); },
      tick(X,dt){ const v=X.gs; if(!v||v.removed) return true; const p=playerPos(), d=hyp(v.pos.x-p.x,v.pos.z-p.z); v.fast=d>90?14:d>45?18:22; stYield(v,dt,34); if(P.car) stYield(P.car,dt,30); X.far=d>240?X.far+dt:0; if(X.far>7){ stFail('You lost her.'); return false; } if(!X.h&&ST.t>12){ X.h=1; X.L=stHunt(2); } if(X.L&&X.L.length) stHuntLeft(X.L); ST.bar={l:'Gage\'s car',v:v.hp/v.hp0,c:'#c8102e',bad:0}; if(!stOK(v)||v.hp<80||v.deadDriver){ X.early=1; return true; } return v.pos.x>528; },off(X){ ST.bar=null; ST.crew=false; }},
    {o:'Shoot down the helicopter',cp:()=>({x:532,z:238,h:Math.PI/2}),calm:true,mk:false,tg:X=>X.hl&&X.hl.pos,b:['She\'s getting away','Goose\'s launcher is in your hands. It\'s loaded.','red'],
      on(X,r){ if(X.early){ stGo(8); return; } if(X.gs&&!X.gs.removed) stDrop(X.gs); if(P.car) exitCar(true); const G=ST.people.Goose; if(!r){ P.x=536; P.z=238; P.h=camA=Math.PI/2; stDevCar(526,243,Math.PI/2); } stCast('Goose',P.x-3,P.z+2,0,{mode:'ally'}); stArm('rpg',6); P.owned.rpg=true; P.ammo.rpg=Math.max(P.ammo.rpg,6); setWeapon('rpg'); lfHeli(X); for(const [x,z] of [[548,224],[566,222],[560,240],[574,232]]) stG(x,z,-1.5,{chase:true,hp:80}); stSay('Goose','Lead it a little, Dev! Like a slapshot!'); },
      tick(X,dt){ const v=X.hl; for(let k=rockets.length-1;k>=0;k--){ const p=rockets[k].g.position, d=hyp(p.x-v.pos.x,p.y-v.pos.y-1,p.z-v.pos.z); if(d<5.5){ scene.remove(rockets[k].g); rockets.splice(k,1); v.hp-=215; flash(v.pos.x,v.pos.y+1,v.pos.z,3,'#ffd27a',.2); for(let i=0;i<8;i++) puff(v.pos.x+rnd(-2,2),v.pos.y+rnd(0,3),v.pos.z+rnd(-2,2)); try{ HSAudio.explosion({x:v.pos.x,z:v.pos.z},1); }catch(e){} shakeAmt=.8; toast(v.hp>25?'Direct hit! One more':'Down she goes','gold'); } } ST.bar={l:'Helicopter',v:clamp(v.hp/v.hp0,0,1),c:'#c8102e',bad:0}; if(P.ammo.rpg<1&&!(X.rs>0)) X.rs=5; if(X.rs>0){ X.rs-=dt; if(X.rs<=0){ P.ammo.rpg=3; hudT=0; stSay('Goose','I found more in my pants!'); } } if(v.exploded||v.wrecked||v.hp<=25||v.removed) return true; return false; },off(){ ST.bar=null; },mm(c,k,dot,X){ gDots(c,k,ST.gs); if(X.hl) dot(X.hl.pos.x,X.hl.pos.z,'#c8102e',5); }},
    stThen((X,next)=>lfDown(X,next)),
    stThen((X,next)=>{ STORY.f.end=X.end; rlSignSync(); fadeThen(()=>{ stCard('One year later',X.end===1?'King and Sherbourne':'Kensington Market'); if(X.end===1) lfOpen(next); else lfNight(next); },1.6); }),
    stThen((X,next)=>{ stCredits(()=>{ for(const n of [...ST.cast]) stGone(n); if(X.end===2) stPlace({x:-247,z:-116,h:0}); else stPlace({x:214,z:89,h:Math.PI/2}); next(); }); })
  ],
  end:X=>X&&X.end===2?'The phone is yours now.':'Samuel Okafor has a station.',
  won(first,X){ if(X.end===1){ newsPush('Vale sentenced. Relief Line opens.','It only took twenty-nine years. The first train was six minutes late.','Breaking'); smLater(9,()=>smTxt('mom','I rode your father\'s train today. It was late. He would have been so embarrassed.')); smLater(20,()=>smTxt('wren','Dinner Sunday. Bring Goose. Mom says he is too thin.')); smLater(34,()=>smTxt('hop','Your rating is now 4.98.')); }
    else { newsPush('Commissioner vanishes','Constance Vale was last seen boarding a helicopter. Police are looking for her driver. Again.','Breaking'); smLater(9,()=>smTxt('wren','Don\'t call me.')); smLater(20,()=>smTxt('mom','Your dinner is in the fridge. I have gone to your sister\'s.')); smLater(36,()=>smTxt('unk','The north side is three days late, sir. What would you like us to do?')); } }});
// the helicopter she leaves in: it circles the dock, and somebody in it has a gun
function lfHeli(X){ const v=X.hl=lkVehicle('heli','#2a2d3a','parked',574,232,0); ST.cars.push(v); v.busy=true; v.driver=true; v.hp=v.hp0=420; v.pos.y=1; v.an=1.2; v.ft=2.5; v.rpm=1; dressDriver(v,'#151515',SKINS[2],null); poseDriver(v,false);
  v.kin=(p,dt)=>{ p.rpm=1; p.air=true; lkSpin(p,dt); p.an+=dt*.34; const T=ST.t, cx=566, cz=236, r=clamp(6+T*3,6,34), ty=clamp(2+T*2.6,2,21+Math.sin(T*.5)*4), tx=cx+Math.sin(p.an)*r, tz=cz+Math.cos(p.an)*r*.8, ox=p.pos.x, oz=p.pos.z; p.pos.x+=(tx-p.pos.x)*Math.min(1,dt*1.5); p.pos.z+=(tz-p.pos.z)*Math.min(1,dt*1.5); p.pos.y+=(ty-p.pos.y)*Math.min(1,dt*1.4); p.vx=(p.pos.x-ox)/Math.max(dt,.001); p.vz=(p.pos.z-oz)/Math.max(dt,.001); p.h+=angDiff(p.h,Math.atan2(p.vx,p.vz))*Math.min(1,dt*2); p.roll+=(.22-p.roll)*Math.min(1,dt*2); if(p.hp<p.hp0*.5&&Math.random()<dt*8) puff(p.pos.x,p.pos.y+1.5,p.pos.z); p.mesh.position.copy(p.pos); p.mesh.rotation.set(.08,p.h,p.roll);
    p.ft-=dt; if(p.ft<=0&&P.mode==='foot'&&P.lock<=0){ p.ft=rnd(.35,.6); p.bu=(p.bu||0)+1; if(p.bu%7===0) p.ft=2.4; const hit=Math.random()<(P.moving?.16:.3), y=p.pos.y+1; flash(p.pos.x,y,p.pos.z,.3,'#fff2a0',.05); gunS('smg',p.pos.x,p.pos.z,.3,.1,3600); if(foeShot(p.pos.x,y,p.pos.z,p.pos.x,y,p.pos.z,P.x+(hit?0:rnd(-3,3)),1.2,P.z+(hit?0:rnd(-3,3)))&&hit) hurt(5); } };
  ST.xray=[(R,best)=>{ if(!v||v.removed||v.exploded) return null; const dx=v.pos.x-R.ox, dy=v.pos.y+1.2-R.oy, dz=v.pos.z-R.oz, ux=R.hx*R.cp, uy=R.dy, uz=R.hz*R.cp, b=dx*ux+dy*uy+dz*uz; if(b<0) return null; const d2=dx*dx+dy*dy+dz*dz-b*b; if(d2>4.4||b>best) return null; return {t:b-1.5,kind:'target',hit:{onHit(r){ flash(r.x,r.y,r.z,.25,'#ffd27a',.06); v.hp-=(WEAPONS[P.weapon].dmg||10)*.35; }}}; }]; ST.undo.push(()=>{ ST.xray=[]; }); return v; }
function lfDown(X,next){ for(const g of ST.gs) if(g){ g.guard=false; retireOfficer(g); } ST.gs.length=0; clearStars(); if(X.gs&&!X.gs.removed) stDrop(X.gs); if(P.car) exitCar(true); const v=X.hl; if(v){ v.kin=null; let t=0; const y0=Math.max(6,v.pos.y), x0=v.pos.x, z0=v.pos.z; if(v.removed||v.exploded){ lfEnd(next); return; } cutscene([{d:3.4,from:[P.x,1.7,P.z],to:[P.x,2,P.z],look:()=>[v.pos.x,v.pos.y+1,v.pos.z],fov:50,noClip:true,who:'Goose',text:'He shoots... he SCORES!',at(k,dt){ t+=dt; v.pos.set(x0+t*3,Math.max(-1.5,y0-t*t*2.2),z0+Math.min(40,t*(270-z0)/2.6)); v.mesh.position.copy(v.pos); v.mesh.rotation.set(.3,t*5,.4); if(Math.random()<dt*20) puff(v.pos.x,v.pos.y+1,v.pos.z); if(v.pos.y<=-1.4&&!v.spl){ v.spl=1; for(let i=0;i<14;i++) puff(v.pos.x+rnd(-3,3),WATER_Y+rnd(0,3),v.pos.z+rnd(-3,3)); thud(1); v.mesh.visible=false; } }}],()=>{ stDrop(v); lfEnd(next); }); } else lfEnd(next); }
function lfEnd(next){ fadeThen(()=>{ CLOCK.h=6.7; stStage({Dev:[554,239.4],Connie:[557,240.4],Goose:[551.4,241.6],Wren:[552.6,236.6]}); for(const k of ['Goose','Wren']) stLook(stN(k),stN('Connie')); stScene(['Connie','Dev','Goose','Wren'],[
    ['Connie','I have never been so wet in my life.',{to:'Dev',shot:'wide'}],
    ['Goose','Sorry, ma\'am.',{to:'Connie'}],
    ['Connie','Well, go on, dear. Nobody would blame you. I wouldn\'t.',{to:'Dev',shot:'close'}],
    ['Dev','No.',{to:'Connie',shot:'close',d:2.4}],
    ['Connie','...You have his laugh, you know. You just haven\'t used it yet.',{to:'Dev',shot:'close'}],
    ['Wren','The real police are four minutes out. They took the streetcar.',{to:'Dev'}],
    ['Connie','You\'d have been wonderful at it. You\'re a wonderful driver.',{to:'Dev',shot:'close'}],
    ['Dev','I know. Four point nine seven.',{to:'Connie',shot:'close'}],
    ['Dev','One star, by the way.',{to:'Connie',shot:'close'}]
  ],next); },1.3); }
// the other way: she gets on the helicopter, and you get the phone
function lfTake(X,next){ fadeThen(()=>{ if(P.car) exitCar(true); stDevCar(548,240,Math.PI/2); const h=lkVehicle('heli','#2a2d3a','parked',568,236,-Math.PI/2); h.busy=true; ST.cars.push(h); stStage({Dev:[556.4,238],Connie:[559,238.4]}); stScene(['Connie','Dev'],[
    ['Connie','Very smooth. I knew you would be.',{shot:'wide'}],
    ['Dev','What happens now?'],
    ['Connie','Now I go somewhere warm, and somebody has to answer this.',{shot:'close',start(){ stSfx('message'); }}],
    ['Dev','I don\'t even know what to say to them.',{shot:'close'}],
    ['Connie','As little as you can, dear. They\'ll fill in the rest themselves.',{shot:'close'}],
    ['Connie','Oh, and Dev? Don\'t ever ride in the front.',{shot:'close'}],
    {d:5,from:[550,2,243],to:[549,2.6,244],look:()=>[h.pos.x,h.pos.y+1,h.pos.z],fov:54,noClip:true,who:'Wren',text:'"You\'ve reached Wren Okafor. If this is Dev, hang up."',start(){ smHide(stN('Connie')); stLook(dev,h.pos); P.h=Math.PI/2; },at(k,dt){ h.rpm=1; lkSpin(h,dt); h.pos.y+=dt*(1+k*8); h.pos.x+=dt*k*14; h.mesh.position.copy(h.pos); h.mesh.rotation.set(.1,-Math.PI/2+k*2,.1); }}
  ],()=>stGo(9)); },1.2); }
function lfOpen(next){ CLOCK.h=10; if(P.car) exitCar(true); const ri=STORY.f.rico===1, S={Dev:[222,86.6],Mom:[220.2,87.4],Wren:[223.8,87],Goose:[226.2,87.2],Mari:[218.4,86.8],Rook:[228,86.6]}; if(ri) S.Rico=[216.8,87.6]; stStage(S); for(const k in S) if(k==='Dev') P.h=0; else { const n=stN(k); n.h=0; n.g.rotation.y=0; } const at=(a,b,c,d,f,o)=>Object.assign({from:a,to:b,look:c,d,fov:f||50,noClip:true},o||{}); stScene(['Mom','Dev','Wren','Goose','Mari','Rook'],[
    at([214,3,72],[220,2.6,75],[224,3.4,90],5,50,{who:'Wren',text:'And after twenty-nine years and eleven ribbon cuttings, it\'s open. Okafor Station.'}),
    ['Mom','He would have complained about the tiles.',{to:'Wren',shot:'close'}],
    ['Dev','He\'d have been right about the tiles.',{to:'Mom',shot:'close'}],
    ['Goose','Is the train coming?',{to:'Dev',shot:'close'}],
    ['Rook','Patience, Gordon.',{to:'Goose'}],
    ...(ri?[['Rico','I brought patties! I PAID for them!',{to:'Dev',shot:'close'}]]:[]),
    at([224,1.7,80],[224,1.8,81.4],[223,1.8,90],4.4,52,{who:'TTC',text:'Attention passengers. The Relief Line is delayed.',start(){ ttcSnd('tram_bell',224,90); }}),
    ['Mom','...',{to:'Dev',shot:'close',d:1.6}],
    ['Dev','Ha. Hahaha!',{shot:'close',d:3.4}]
  ],next); }
function lfNight(next){ CLOCK.h=2.5; if(P.car) exitCar(true); const v=stCar('suv','#0c0d10',{x:-236.2,z:-116,h:0}), c=stCar('hatch','#4a6fa5',{x:-244.2,z:-100,h:Math.PI}); stStage({Dev:[-246.6,-116,1.6]}); const k=stCast('Rider',-247.2,-99,1.4); DCOAT.visible=true; ST.undo.push(()=>{ DCOAT.visible=false; }); stScene(['Dev','Rider'],[
    {d:4.6,from:[-252,2.2,-108],to:[-251,2,-107],look:[-242,1.4,-113],fov:50,noClip:true,who:'Kyle',text:'The new kid found the bag, Commissioner. He\'s just sitting there. In his car.'},
    ['Dev','Is he any good?',{shot:'close'}],
    {d:3.4,from:[-250.4,1.8,-102],to:[-250,1.75,-101.6],look:[-247.2,1.5,-99],fov:40,noClip:true,who:'Kyle',text:'He used his turn signal.'},
    ['Dev','...Four point nine, I bet.',{shot:'close'}],
    {d:5.4,from:[-244.4,1.7,-97.6],to:[-244.8,1.68,-98],look:()=>[k.x,1.55,k.z],fov:34,noClip:true,who:'Text, Unknown',text:'"You picked up the wrong bag. Bring it to Kensington. Now."',start(){ stSfx('message'); k.AR.rotation.x=-1.3; }},
    ['Dev','Keep driving, dear.',{shot:'close',d:3.4}]
  ],next); }
const DCOAT=(()=>{ const g=new THREE.Group(), a=(c,x,y,z,w,h,d)=>{ const m=new THREE.Mesh(SELB,lam(c)); m.position.set(x,y,z); m.scale.set(w,h,d); g.add(m); }; a('#e9e0cd',0,1.1,0,.7,.98,.44); a('#7c1f3a',0,1.58,.04,.46,.13,.4); g.visible=false; dev.g.add(g); return g; })();

// ================= the credits =================
const CRED=document.createElement('div'); CRED.id='stcred'; CRED.hidden=true; CRED.appendChild(document.createElement('div')); document.body.appendChild(CRED);
function stCredits(done){ const L=[['h1','Heat Six'],['h3','Behind the wheel'],['p','Dev Okafor'],['h3','In the kitchen'],['p','Becky Okafor'],['h3','On the air'],['p','Wren Okafor'],['h3','On the door'],['p','Gordie "Goose" MacIsaac'],['h3','Under the hood'],['p','Marisol "Mari" Vega'],['h3','Thinking nine moves ahead'],['p','Ruth "Rook" Kowalczyk'],['h3','Somewhere he shouldn\'t be'],['p','Rico'],['h3','In the back seat'],['p','Constance Vale'],['h3','Also starring'],['p','Preston Gage, condominiums'],['p','Staff Sgt. Walter Bellamy (suspended)'],['p','Wayne and Gordie, geese'],['h3','Not in service'],['p','Car 4118'],['h3','Harmed in the making of this game'],['p','Two cement trucks'],['p','One helicopter (it had a logo on it)'],['p','Most of Queen Street'],['h3','In memory of'],['p','Samuel Okafor, P.Eng.'],['h3',' '],['p','The Relief Line is opening soon.'],['h1','Thanks for riding'],['p','Please rate your driver.']];
  const d=CRED.firstChild; d.textContent=''; for(const [t,x] of L){ const e=document.createElement(t); e.textContent=x; d.appendChild(e); } CRED.hidden=false; d.style.transition='none'; d.style.transform='translateY(0)'; const D=34, c0=CLOCK.h; let t0=0; smSting('mission_pass'); CLOCK.h=19.2;
  const fly=(a,b,l,dd,o)=>Object.assign({d:dd,from:a,to:b,look:l,fov:52,noClip:true},o||{}); cutscene([fly([-300,60,330],[-60,70,360],[-60,60,60],D/3,{start(){ requestAnimationFrame(()=>requestAnimationFrame(()=>{ const h=d.offsetHeight+innerHeight+40; d.style.transition=`transform ${D}s linear`; d.style.transform=`translateY(-${h}px)`; })); }}),fly([-200,26,0],[150,30,0],[260,16,0],D/3),fly([420,40,-260],[460,90,60],[60,40,40],D/3)],()=>{ CRED.hidden=true; d.style.transition='none'; if(done) done(); }); }
