// Heat Six · Not drawing what you can't see. A city block is one big shape with tens of thousands of triangles, and most of them are off the screen,
// on the far side of a building, or behind another building. Here the big shapes are cut into small pieces (the same triangles, in another order),
// and every frame only the pieces that can show up are sent to the graphics card. The picture is exactly the same, dot for dot.
// culFrame(cam): once a frame, before drawing · ckMakeG(geo): cut one shape into pieces · CUL.on=false: draw everything, to compare.

const CUL={on:true,ready:false,P:new Float64Array(24),ex:0,ey:0,ez:0,dx:0,dy:1,dz:0,sun:false,r:0,tx:0,tz:0,nO:0,O:[],walls:null,q:[],job:null,ic:null,icKey:-1,shCam:null,st:{}};
const MD={n:-1,s:new Int32Array(8192),c:new Int32Array(8192),o:new Int32Array(8192),ext:null}; // the pieces to draw, when n isn't -1

// ================= once a frame =================
const CULM=new THREE.Matrix4(), CULF=new THREE.Frustum(), CULV=new THREE.Vector3(), CULV2=new THREE.Vector3();
function culPlanes(cam,P){ CULM.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse); CULF.setFromProjectionMatrix(CULM); for(let k=0;k<6;k++){ const p=CULF.planes[k]; P[k*4]=p.normal.x; P[k*4+1]=p.normal.y; P[k*4+2]=p.normal.z; P[k*4+3]=p.constant; } }
function culFrame(cam){ CUL.ready=false; SRT.F++; if(!CUL.on) return icAll(); ckTick(); culPlanes(cam,CUL.P); const e=cam.matrixWorld.elements; CUL.ex=e[12]; CUL.ey=e[13]; CUL.ez=e[14];
  CULV.copy(sun.position).sub(sun.target.position); const l=CULV.length(); CUL.sun=sun.castShadow&&sun.visible&&l>1; if(CUL.sun){ CUL.dx=CULV.x/l; CUL.dy=CULV.y/l; CUL.dz=CULV.z/l; CUL.r=sun.shadow.camera.right*1.45; CUL.tx=sun.target.position.x; CUL.tz=sun.target.position.z; }
  culWalls(); CUL.ready=true; icTick(); }

// ================= buildings that hide things =================
// From where you stand, a solid box hides everything behind its near sides and between its outline. Each plane: a ball of radius r at p is hidden by it when n·p+c >= r
function culWalls(){ CUL.nO=0; if(CUL.ey<.1||CUL.ex>1200||CUL.ez>900) return; if(!CUL.walls){ if(!WALLS.length) return; CUL.walls=WALLS.filter(w=>w.y0<=.02&&w.h>4&&Math.max(w.w,w.d)>5); }
  const x=CUL.ex, y=CUL.ey, z=CUL.ez, P=CUL.P, best=CUL.best||(CUL.best=[]); best.length=0; let low=0;
  const CW=CUL.walls; for(let wi=0;wi<CW.length;wi++){ const w=CW[wi], dx=Math.abs(x-w.x)-w.w/2, dz=Math.abs(z-w.z)-w.d/2, d=Math.max(dx,dz); if(d>190||(d<1&&y<w.h+1)) continue; const D=Math.max(d,y-w.h,1), s=(w.w+w.d)*Math.min(w.h,50)/(D*D); if(best.length>=14&&s<=low) continue;
    const r=Math.sqrt(w.w*w.w+w.d*w.d+w.h*w.h)/2, cy=w.h/2; let out=false; for(let k=0;k<20;k+=4) if(P[k]*w.x+P[k+1]*cy+P[k+2]*w.z+P[k+3]<-r){ out=true; break; } if(out) continue;
    w._s=s; let i=best.length; if(i<14) best.push(w); else i=13; while(i>0&&best[i-1]._s<s){ best[i]=best[i-1]; i--; } best[i]=w; low=best[best.length-1]._s; }
  for(const w of best){ const o=CUL.O[CUL.nO]||(CUL.O[CUL.nO]={n:0,p:new Float64Array(44)}); CUL.nO++; const p=o.p; let n=0; const x0=w.x-w.w/2, x1=w.x+w.w/2, z0=w.z-w.d/2, z1=w.z+w.d/2, y1=w.y0+w.h; const put=(a,b,c,d)=>{ p[n++]=a; p[n++]=b; p[n++]=c; p[n++]=d-.03; };
    const fx0=x<x0, fx1=x>x1, fz0=z<z0, fz1=z>z1, ft=y>y1; if(fx0) put(1,0,0,-x0); if(fx1) put(-1,0,0,x1); if(fz0) put(0,0,1,-z0); if(fz1) put(0,0,-1,z1); if(ft) put(0,-1,0,y1); // the sides that face you
    const thru=(a,b,c)=>{ const l=Math.hypot(a,b,c); if(l<1e-9) return; a/=l; b/=l; c/=l; let d=-(a*x+b*y+c*z); if(a*w.x+b*(y1-w.h*.5)+c*w.z+d<0){ a=-a; b=-b; c=-c; d=-d; } put(a,b,c,d); }; // a plane through your eye and an edge, with the box on the inside
    for(const [cx,f1] of [[x0,fx0],[x1,fx1]]) for(const [cz,f2] of [[z0,fz0],[z1,fz1]]) if(f1!==f2) thru(cz-z,0,-(cx-x)); // upright edges of the outline
    if(fx0!==ft) thru(y1-y,-(x0-x),0); if(fx1!==ft) thru(y1-y,-(x1-x),0); if(fz0!==ft) thru(0,-(z0-z),y1-y); if(fz1!==ft) thru(0,-(z1-z),y1-y); // top edges
    o.n=n; } }
function culHid(x,y,z,r){ for(let k=0;k<CUL.nO;k++){ const o=CUL.O[k], p=o.p, n=o.n; let i=0; for(;i<n;i+=4) if(p[i]*x+p[i+1]*y+p[i+2]*z+p[i+3]<r) break; if(i>=n) return true; } return false; }
function culHidB(x,y,z,a,b,c){ for(let k=0;k<CUL.nO;k++){ const o=CUL.O[k], p=o.p, n=o.n; let i=0; for(;i<n;i+=4){ const u=p[i], v=p[i+1], w=p[i+2]; if(u*x+v*y+w*z+p[i+3]<(u<0?-u:u)*a+(v<0?-v:v)*b+(w<0?-w:w)*c) break; } if(i>=n) return true; } return false; }
// the list of things three.js is about to draw: take out the ones behind a building, and line up big shapes to be cut
function culList(A){ if(!CUL.ready) return; let w=0; const occ=CUL.nO>0; for(let i=0;i<A.length;i++){ const it=A[i], o=it.object, g=it.geometry, b=g.boundingSphere;
    if(g._ck===undefined) ckWant(g,o,it.group);
    if(occ&&b!==null&&o.frustumCulled&&o.isMesh&&!o.isInstancedMesh){ const e=o.matrixWorld.elements, c=b.center, x=c.x, y=c.y, z=c.z; let s=Math.max(e[0]*e[0]+e[1]*e[1]+e[2]*e[2],e[4]*e[4]+e[5]*e[5]+e[6]*e[6],e[8]*e[8]+e[9]*e[9]+e[10]*e[10]), r=b.radius; if(s>1.0001||s<.9999) r*=Math.sqrt(s); if(o.isSkinnedMesh) r=r*1.3+.4;
      if(r<60&&culHid(e[0]*x+e[4]*y+e[8]*z+e[12],e[1]*x+e[5]*y+e[9]*z+e[13],e[2]*x+e[6]*y+e[10]*z+e[14],r+.02)) continue; }
    A[w++]=it; } A.length=w; }

// ================= shadows: only what can throw one into the picture =================
// something matters when it, or the path of its shadow away from the sun, crosses what the camera sees
function culSweep(x,y,z,r){ const P=CUL.P, t=Math.min((y+r+25)/Math.max(CUL.dy,.04),1400), x2=x-CUL.dx*t, y2=y-CUL.dy*t, z2=z-CUL.dz*t; for(let k=0;k<20;k+=4){ const a=P[k], b=P[k+1], c=P[k+2], d=P[k+3]; if(a*x+b*y+c*z+d<-r&&a*x2+b*y2+c*z2+d<-r) return false; } return true; }
const CULS=new THREE.Sphere();
{ const sh=sun.shadow, gf=sh.getFrustum.bind(sh); let F=null; const mine={intersectsObject(o){ if(!F.intersectsObject(o)) return false; if(!CUL.ready) return true; const g=o.geometry; CULS.copy(g.boundingSphere).applyMatrix4(o.matrixWorld); const r=CULS.radius+(o.isSkinnedMesh?.6:.25), c=CULS.center; return culSweep(c.x,c.y,c.z,r); }}; sh.getFrustum=()=>{ F=gf(); return mine; }; }

// ================= cutting a big shape into pieces =================
// Triangles are sorted by the way they face (six sides, and slanted ones apart) and by where they are. One piece: middle, half size, facing, how much the facing varies
const CKN=10;
function* ckMakeG(geo){ const ix=geo.index, pa=geo.attributes.position, P=pa.array, I=ix.array, nt=I.length/3|0; geo._ck=null; if(nt<64) return;
  if(!geo.boundingBox) geo.computeBoundingBox(); const B=geo.boundingBox, sx=B.max.x-B.min.x, sy=B.max.y-B.min.y, sz=B.max.z-B.min.z, want=Math.max(1,nt/6/220), area=Math.max(sx*sz,1), cs=Math.max(Math.sqrt(area/want),1.5), nx=clamp(Math.ceil(sx/cs),1,12), nz=clamp(Math.ceil(sz/cs),1,12), ny=sy>30?Math.min(4,Math.ceil(sy/20)):sy>cs*2&&nx*nz<12?2:1, nb=nx*ny*nz, N=nb*12;
  yield; const key=new Uint16Array(nt), cnt=new Uint32Array(N+1), bb=new Float32Array(N*6), ax=new Float32Array(N*3), nr=new Float32Array(nt*3); for(let k=0;k<N;k++){ bb[k*6]=bb[k*6+1]=bb[k*6+2]=1e9; bb[k*6+3]=bb[k*6+4]=bb[k*6+5]=-1e9; }
  for(let t=0;t<nt;t++){ if((t&2047)===2047) yield; const a=I[t*3]*3, b=I[t*3+1]*3, c=I[t*3+2]*3, x0=P[a], y0=P[a+1], z0=P[a+2], ux=P[b]-x0, uy=P[b+1]-y0, uz=P[b+2]-z0, vx=P[c]-x0, vy=P[c+1]-y0, vz=P[c+2]-z0; let x=uy*vz-uz*vy, y=uz*vx-ux*vz, z=ux*vy-uy*vx; const l=Math.sqrt(x*x+y*y+z*z); let k=0;
    if(l>1e-12){ x/=l; y/=l; z/=l; nr[t*3]=x; nr[t*3+1]=y; nr[t*3+2]=z; const p=Math.abs(x), q=Math.abs(y), r=Math.abs(z); k=p>=q&&p>=r?(x>0?0:1):q>=r?(y>0?2:3):(z>0?4:5); if(Math.max(p,q,r)<.99995) k+=6; }
    const mx=x0+(ux+vx)/3, my=y0+(uy+vy)/3, mz=z0+(uz+vz)/3; k+=12*(Math.min(nx-1,(mx-B.min.x)/sx*nx|0)+nx*(Math.min(ny-1,(my-B.min.y)/(sy||1)*ny|0)+ny*Math.min(nz-1,(mz-B.min.z)/sz*nz|0)));
    if(!(k>=0&&k<N)) k=11; key[t]=k; cnt[k+1]++; const m=k*6; for(const v of [a,b,c]){ const X=P[v], Y=P[v+1], Z=P[v+2]; if(X<bb[m]) bb[m]=X; if(Y<bb[m+1]) bb[m+1]=Y; if(Z<bb[m+2]) bb[m+2]=Z; if(X>bb[m+3]) bb[m+3]=X; if(Y>bb[m+4]) bb[m+4]=Y; if(Z>bb[m+5]) bb[m+5]=Z; } if(l>1e-12){ ax[k*3]+=x; ax[k*3+1]+=y; ax[k*3+2]+=z; } }
  yield; for(let k=0;k<N;k++) cnt[k+1]+=cnt[k]; const at=cnt.slice(), J=new I.constructor(I.length), co=new Float32Array(N).fill(1); for(let k=0;k<N;k++){ const l=Math.hypot(ax[k*3],ax[k*3+1],ax[k*3+2])||1; ax[k*3]/=l; ax[k*3+1]/=l; ax[k*3+2]/=l; }
  for(let t=0;t<nt;t++){ if((t&8191)===8191) yield; const k=key[t], j=at[k]++; J[j*3]=I[t*3]; J[j*3+1]=I[t*3+1]; J[j*3+2]=I[t*3+2]; const x=nr[t*3], y=nr[t*3+1], z=nr[t*3+2]; if(x||y||z){ const d=x*ax[k*3]+y*ax[k*3+1]+z*ax[k*3+2]; if(d<co[k]) co[k]=d; } }
  let n=0; for(let k=0;k<N;k++) if(cnt[k+1]>cnt[k]) n++; const D=new Float32Array(n*CKN), S=new Int32Array(n), C=new Int32Array(n); n=0;
  for(let k=0;k<N;k++){ if(cnt[k+1]<=cnt[k]) continue; const m=k*6, o=n*CKN, al=k%12<6; D[o]=(bb[m]+bb[m+3])/2; D[o+1]=(bb[m+1]+bb[m+4])/2; D[o+2]=(bb[m+2]+bb[m+5])/2; D[o+3]=(bb[m+3]-bb[m])/2+1e-3; D[o+4]=(bb[m+4]-bb[m+1])/2+1e-3; D[o+5]=(bb[m+5]-bb[m+2])/2+1e-3; D[o+6]=ax[k*3]; D[o+7]=ax[k*3+1]; D[o+8]=ax[k*3+2]; const c=Math.max(0,co[k]); D[o+9]=al&&c>.9999?.015:c<.2?2:Math.sqrt(1-c*c)+.01; S[n]=cnt[k]*3; C[n]=(cnt[k+1]-cnt[k])*3; n++; }
  const ck={n,D,W:D,S,C,v:pa.version,key:null,mv:0,J}; ck.use=()=>{ ix.array=J; if(ix.version>0||geo._seen) ix.needsUpdate=true; geo._ck=ck; ck.use=null; }; return ck; }
// big shapes that weren't cut when they were made (shops, stages, rooftop things) get their turn here, a little every frame
function ckWant(g,o,grp){ g._seen=true; if(!g.index||grp||o.isSkinnedMesh||o.isInstancedMesh||!o.isMesh||g.index.count<4500||g.groups.length||g.morphAttributes.position||g.attributes.position.version>0||g.attributes.position.isInterleavedBufferAttribute){ g._ck=null; return; } g._ck=null; CUL.q.push(g); }
function ckTick(){ if(!CUL.job){ const g=CUL.q.shift(); if(!g) return; CUL.job=ckMakeG(g); } const t0=performance.now(); do{ const r=CUL.job.next(); if(r.done){ if(r.value) r.value.use(); CUL.job=null; return; } } while(performance.now()-t0<1); }
// where the pieces are in the world, for shapes that aren't at 0,0,0
function ckWorld(ck,o){ const e=o.matrixWorld.elements, K=ck.key; if(K){ let same=true; for(let k=0;k<16;k++) if(K[k]!==e[k]){ same=false; break; } if(same) return ck.W!==null; if(++ck.mv>40) return false; } // something that keeps moving is drawn whole
  const k2=ck.key=K||new Float64Array(16); for(let k=0;k<16;k++) k2[k]=e[k]; ck.W=null; if(o.matrixWorld.determinant()<=0) return false; if(e[0]===1&&e[5]===1&&e[10]===1&&!e[1]&&!e[2]&&!e[4]&&!e[6]&&!e[8]&&!e[9]&&!e[12]&&!e[13]&&!e[14]){ ck.W=ck.D; return true; }
  const s0=Math.hypot(e[0],e[1],e[2]), s1=Math.hypot(e[4],e[5],e[6]), s2=Math.hypot(e[8],e[9],e[10]), even=Math.abs(s0-s1)<1e-4*s0&&Math.abs(s0-s2)<1e-4*s0, D=ck.D, W=new Float32Array(D.length); for(let i=0;i<D.length;i+=CKN){ const x=D[i], y=D[i+1], z=D[i+2], a=D[i+3], b=D[i+4], c=D[i+5], u=D[i+6], v=D[i+7], w=D[i+8];
    for(let r=0;r<3;r++){ W[i+r]=e[r]*x+e[4+r]*y+e[8+r]*z+e[12+r]; W[i+3+r]=Math.abs(e[r])*a+Math.abs(e[4+r])*b+Math.abs(e[8+r])*c+1e-3; W[i+6+r]=(e[r]*u+e[4+r]*v+e[8+r]*w)/s0; } W[i+9]=even?D[i+9]+.002:2; } ck.W=W; return true; }
// pick the pieces to draw from this camera. 0: none of it shows. -1: draw the whole thing
function ckPick(ck,cam,o,mat){ if(!ck.W&&ck.key&&ck.mv>40||!ckWorld(ck,o)) return -1; const D=ck.W, n=ck.n, S=ck.S, C=ck.C, main=cam===camera, side=mat.side; let m=0, end=-1;
  if(main){ const P=CUL.P, ex=CUL.ex, ey=CUL.ey, ez=CUL.ez, occ=CUL.nO>0; next: for(let i=0,j=0;i<n;i++,j+=CKN){ const x=D[j], y=D[j+1], z=D[j+2], a=D[j+3], b=D[j+4], c=D[j+5];
      for(let k=0;k<20;k+=4){ const u=P[k], v=P[k+1], w=P[k+2]; if(u*x+v*y+w*z+P[k+3]+(u<0?-u:u)*a+(v<0?-v:v)*b+(w<0?-w:w)*c<0) continue next; }
      if(side!==2){ const g=side===1?-1:1, u=D[j+6]*g, v=D[j+7]*g, w=D[j+8]*g, q=D[j+9], dx=x-ex, dy=y-ey, dz=z-ez, t=u*dx+v*dy+w*dz; if(q<.02){ if(t-(u<0?-u:u)*a-(v<0?-v:v)*b-(w<0?-w:w)*c>.016*(Math.abs(dx)+Math.abs(dy)+Math.abs(dz)+a+b+c)) continue; } else if(q<1&&t>q*Math.sqrt(dx*dx+dy*dy+dz*dz)+Math.sqrt(a*a+b*b+c*c)*1.02) continue; }
      if(occ&&culHidB(x,y,z,a,b,c)) continue;
      if(S[i]===end) MD.c[m-1]+=C[i]; else { if(m>=8190) return -1; MD.s[m]=S[i]; MD.c[m++]=C[i]; } end=S[i]+C[i]; } return m; }
  // seen from the sun
  const P=CUL.shP||(CUL.shP=new Float64Array(24)); if(CUL.shCam!==cam||CUL.shF!==renderer.info.render.frame){ culPlanes(cam,P); CUL.shCam=cam; CUL.shF=renderer.info.render.frame; const e=cam.matrixWorld.elements; CUL.sx=e[8]; CUL.sy=e[9]; CUL.sz=e[10]; } const near=cam===sun.shadow.camera, sx=CUL.sx, sy=CUL.sy, sz=CUL.sz;
  next2: for(let i=0,j=0;i<n;i++,j+=CKN){ const x=D[j], y=D[j+1], z=D[j+2], a=D[j+3], b=D[j+4], c=D[j+5]; for(let k=0;k<24;k+=4){ const u=P[k], v=P[k+1], w=P[k+2]; if(u*x+v*y+w*z+P[k+3]+(u<0?-u:u)*a+(v<0?-v:v)*b+(w<0?-w:w)*c<0) continue next2; }
    if(side!==2&&D[j+9]<1){ const t=(D[j+6]*sx+D[j+7]*sy+D[j+8]*sz)*(side===1?1:-1); if(t>D[j+9]+.01) continue; } if(near&&!culSweep(x,y,z,Math.sqrt(a*a+b*b+c*c)+.25)) continue;
    if(S[i]===end) MD.c[m-1]+=C[i]; else { if(m>=8190) return -1; MD.s[m]=S[i]; MD.c[m++]=C[i]; } end=S[i]+C[i]; } return m; }
{ const gl=GP.gl, de=gl.drawElements; MD.ext=gl.getExtension('WEBGL_multi_draw'); gl.drawElements=function(m,c,t,o){ if(MD.n<0) return de.call(gl,m,c,t,o); const n=MD.n, b=t===gl.UNSIGNED_INT?4:2; if(MD.ext&&n>1){ for(let k=0;k<n;k++) MD.o[k]=MD.s[k]*b; MD.ext.multiDrawElementsWEBGL(m,MD.c,0,t,MD.o,0,n); } else for(let k=0;k<n;k++) de.call(gl,m,MD.c[k],t,MD.s[k]*b); }; }

// ================= lamp posts, bus stops, the skyline: one shape many times over, all across the city =================
function icList(){ const L=CUL.ic=[]; for(const m of scene.children) if(m.isInstancedMesh&&!m._noHD&&!m._bat&&(!m.frustumCulled||m._icg)&&m.count>=20&&m.instanceMatrix.array) L.push({m,n:m.count,g:null,M:m.instanceMatrix.array.slice(),C:m.instanceColor?m.instanceColor.array.slice():null,X:new Float32Array(m.count*4),c:new Int32Array(m.count),k:m.count,t:new Int32Array(m.count)}); for(const q of L) for(let i=0;i<q.n;i++) q.c[i]=i; }
function icPut(q,n){ const c=q.c, t=q.t; let same=q.k===n; for(let i=0;same&&i<n;i++) if(c[i]!==t[i]) same=false; if(same) return; if(q.lm===undefined) q.lm=q.m.layers.mask; q.m.layers.mask=n?q.lm:0; // none of them showing: not even an empty draw
  const m=q.m, A=m.instanceMatrix.array, M=q.M, C=q.C, B=C&&m.instanceColor.array; let lo=n; for(let i=0;i<n;i++){ const a=t[i]; if(c[i]===a&&i<q.k) continue; if(lo===n) lo=i; c[i]=a; for(let k=0;k<16;k++) A[i*16+k]=M[a*16+k]; if(C){ B[i*3]=C[a*3]; B[i*3+1]=C[a*3+1]; B[i*3+2]=C[a*3+2]; } } q.k=n; m.count=n;
  if(lo<n){ const u=m.instanceMatrix; u.updateRange.offset=lo*16; u.updateRange.count=(n-lo)*16; u.needsUpdate=true; if(C){ const v=m.instanceColor; v.updateRange.offset=lo*3; v.updateRange.count=(n-lo)*3; v.needsUpdate=true; } } }
function icAll(){ if(CUL.ic) for(const q of CUL.ic){ for(let i=0;i<q.n;i++) q.t[i]=i; icPut(q,q.n); } }
function icTick(){ if(!CUL.ic){ if(renderer.info.render.frame<3) return; icList(); } const P=CUL.P, all=sun2.visible&&sun2.shadow.needsUpdate, lr=CUL.r+40;
  for(const q of CUL.ic){ const m=q.m; if(!m.visible) continue; const t=q.t, X=q.X; let n=0; if(q.g!==m.geometry){ const g=q.g=m.geometry; let s; if(m._icg){ s=q.s||(q.s=new THREE.Sphere()); new THREE.Box3().setFromBufferAttribute(g.attributes.position).getBoundingSphere(s); } else { if(!g.boundingSphere) g.computeBoundingSphere(); s=g.boundingSphere; } const M=q.M; for(let i=0;i<q.n;i++){ const e=i*16, x=s.center.x, y=s.center.y, z=s.center.z; X[i*4]=M[e]*x+M[e+4]*y+M[e+8]*z+M[e+12]; X[i*4+1]=M[e+1]*x+M[e+5]*y+M[e+9]*z+M[e+13]; X[i*4+2]=M[e+2]*x+M[e+6]*y+M[e+10]*z+M[e+14]; X[i*4+3]=s.radius*Math.sqrt(Math.max(M[e]*M[e]+M[e+1]*M[e+1]+M[e+2]*M[e+2],M[e+4]*M[e+4]+M[e+5]*M[e+5]+M[e+6]*M[e+6],M[e+8]*M[e+8]+M[e+9]*M[e+9]+M[e+10]*M[e+10]))+.05; } }
    const cast=m.castShadow&&CUL.sun; if(m._icg){ const G=m.geometry.boundingSphere, x=G.center.x, y=G.center.y, z=G.center.z, r=G.radius; let out=false; for(let k=0;k<20;k+=4) if(P[k]*x+P[k+1]*y+P[k+2]*z+P[k+3]<-r){ out=true; break; } if(out&&!(cast&&(all||Math.abs(x-CUL.tx)<lr+r&&Math.abs(z-CUL.tz)<lr+r&&culSweep(x,y,z,r)))){ icPut(q,0); continue; } } // a group of them (one part of the map) that is all out of sight
    if(cast&&all) for(let i=0;i<q.n;i++) t[n++]=i; else one: for(let i=0;i<q.n;i++){ const x=X[i*4], y=X[i*4+1], z=X[i*4+2], r=X[i*4+3]; let out=false; for(let k=0;k<20;k+=4) if(P[k]*x+P[k+1]*y+P[k+2]*z+P[k+3]<-r){ out=true; break; } if(out&&!(cast&&Math.abs(x-CUL.tx)<lr&&Math.abs(z-CUL.tz)<lr&&culSweep(x,y,z,r+.25))) continue one; t[n++]=i; }
    icPut(q,n); } }

// ================= drawing order: big flat things last =================
// Each dot keeps the nearest surface whatever the order, but a surface drawn behind one that is already there costs nothing. So the buildings,
// cars and props go first (grouped by shader, as before), then the far skyline, the ground, the water and the sky, which mostly sit behind them.
const SRT={on:true,F:0,R:{ground:6,water:7,far:5}};
function srtKey(it){ const m=it.material; if(it._kf===SRT.F&&it._km===m) return it._k; it._kf=SRT.F; it._km=m;
  return it._k=m===SKYM?90:!m.depthWrite?95:(SRT.R[m.userData.surf]||0)*10; }
function srtOpaque(a,b){ return a.groupOrder-b.groupOrder||a.renderOrder-b.renderOrder||srtKey(a)-srtKey(b)||a.program.id-b.program.id||a.material.id-b.material.id||a.z-b.z||a.id-b.id; }
function srtSet(on){ on=on&&!SRT.off; SRT.on=on; renderer.setOpaqueSort(on?srtOpaque:null); SKYD.renderOrder=on?0:-10; }
