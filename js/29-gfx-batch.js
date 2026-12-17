// Heat Six · Drawing many things at once. Every separate thing on screen costs the computer a command, and a street full of cars is hundreds of
// them: wheels, doors, lamps, drivers. Things with the same shape and the same kind of material are gathered here, right before a frame is drawn,
// and sent to the graphics card in one go (instancing). The picture is the same; the objects in the game don't know about it.

const BAT={on:true,F:0,ids:new Map(),cls:[],sh:false,q:[],dm:[],base:THREE.Object3D.prototype.onBeforeRender,groups:[]};
// materials that differ only in colour share a number. 0: not for this
function batSig(m){ const u=m.userData, s=m._bs; if(s&&s.v===m.version&&s.o===m.opacity&&s.m===m.map&&s.sd===m.side&&s.su===u.surf&&s.t===m.transparent&&(!m.emissive||s.r===m.emissive.r&&s.g===m.emissive.g&&s.b===m.emissive.b)) return s.id;
  const e=m.emissive, ok=(m.isMeshLambertMaterial||m.isMeshPhongMaterial||m.isMeshBasicMaterial)&&!m.transparent&&!m.skinning&&!m.morphTargets&&!m.wireframe&&!m.alphaMap&&!m.emissiveMap&&!m.specularMap&&!m.envMap&&!m.lightMap&&!m.aoMap&&!m.bumpMap&&!m.normalMap&&!m.displacementMap&&!Object.prototype.hasOwnProperty.call(m,'onBeforeCompile')&&m.blending===THREE.NormalBlending&&m.depthTest&&m.depthWrite&&m.colorWrite;
  const n=s?s.n+1:0; let id=0; if(ok&&n<12){ const k=[m.type,u.surf,u.glow,u.decal,m.map?m.map.uuid:'',m.alphaTest,m.side,m.opacity,e?e.getHexString()+m.emissiveIntensity:'',m.shininess,m.specular?m.specular.getHexString():'',m.reflectivity,m.polygonOffset?m.polygonOffsetFactor+'/'+m.polygonOffsetUnits:'',m.vertexColors,m.flatShading,m.fog,m.shadowSide,m.toneMapped].join('|');
    id=BAT.ids.get(k); if(!id){ id=BAT.ids.size+1; BAT.ids.set(k,id); const c=m.clone(); if(c.color) c.color.setRGB(1,1,1); BAT.cls[id]=c; } }
  m._bs={v:m.version,o:m.opacity,m:m.map,sd:m.side,su:u.surf,t:m.transparent,r:e?e.r:0,g:e?e.g:0,b:e?e.b:0,id,n}; return id; } // (a lamp that keeps changing its glow is drawn on its own)
const batFlip=e=>e[0]*(e[5]*e[10]-e[6]*e[9])-e[4]*(e[1]*e[10]-e[2]*e[9])+e[8]*(e[1]*e[6]-e[2]*e[5])<0; // mirrored
// one shape + one kind of material: the list for this frame, and the mesh that draws all of it
function batPool(geo,id,rs,mat){ let L=geo._bp; if(!L){ L=geo._bp=[]; geo.addEventListener('dispose',batDrop); } for(const p of L) if(p.id===id&&p.rs===rs) return p; const p={id,rs,mat,geo,mesh:null,reg:false,cap:0,f:0,o:[],m:[],n:0,sd:0,A:null,C:null,bA:null,bC:null}; L.push(p); return p; }
function batDrop(e){ const g=e.target; g.removeEventListener('dispose',batDrop); for(const p of g._bp||[]) if(p.mesh){ BAT.G.remove(p.mesh); p.mesh.dispose(); } g._bp=null; }
// the three.js side only knows buffers of objects it has seen in the scene, so a new mesh sits in BAT.G for one frame (drawing nothing). After that its numbers are sent straight to the card.
function batNew(p,n,tint){ const gl=GP.gl, buf=s=>{ const b=gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER,b); gl.bufferData(gl.ARRAY_BUFFER,s,gl.DYNAMIC_DRAW); return b; }; if(p.mesh){ BAT.G.remove(p.mesh); p.mesh.dispose(); }
  p.cap=Math.max(8,n+(n>>1)); p.A=new Float32Array(p.cap*16); p.C=tint?new Float32Array(p.cap*3):null; const m=p.mesh=new THREE.InstancedMesh(p.geo,p.mat,1); p.bA=buf(p.cap*64); m.instanceMatrix=new THREE.GLBufferAttribute(p.bA,gl.FLOAT,16,4,p.cap); if(tint){ p.bC=buf(p.cap*12); m.instanceColor=new THREE.GLBufferAttribute(p.bC,gl.FLOAT,3,4,p.cap); }
  m.count=0; m.frustumCulled=false; m.matrixAutoUpdate=false; m.receiveShadow=p.rs; m._noHD=true; m._bat=p; p.reg=false; THREE.Object3D.prototype.add.call(BAT.G,m); }
function batMesh(p,n,tint){ if(p.cap<n){ batNew(p,n,tint); return null; } if(!p.reg) return null; const M=p.mesh, A=p.A, gl=GP.gl; M.count=n;
  let ch=false; for(let k=0,q=0;k<n;k++){ const e=p.o[k].matrixWorld.elements; for(let i=0;i<16;i++,q++){ const v=Math.fround(e[i]); if(A[q]!==v){ A[q]=v; ch=true; } } } if(ch){ gl.bindBuffer(gl.ARRAY_BUFFER,p.bA); gl.bufferSubData(gl.ARRAY_BUFFER,0,A,0,n*16); }
  if(tint){ const C=p.C; let cc=false; for(let k=0,q=0;k<n;k++,q+=3){ const c=p.m[k].color, r=Math.fround(c.r), g=Math.fround(c.g), b=Math.fround(c.b); if(C[q]!==r||C[q+1]!==g||C[q+2]!==b){ C[q]=r; C[q+1]=g; C[q+2]=b; cc=true; } } if(cc){ gl.bindBuffer(gl.ARRAY_BUFFER,p.bC); gl.bufferSubData(gl.ARRAY_BUFFER,0,C,0,n*3); } }
  return M; }
BAT.G=new THREE.Group(); BAT.G.matrixAutoUpdate=false; scene.add(BAT.G);
// the list of solid things for this frame, already cut down to what the camera sees: gather the ones that can go together
function batList(A){ const F=++BAT.F; if(BAT.G.children.length){ let w=0; for(const it of A){ const p=it.object._bat; if(p){ if(p.mesh===it.object) p.reg=true; } else A[w++]=it; } A.length=w; BAT.G.children=BAT.G.children.filter(m=>!m._bat.reg); }
  const n=A.length; for(let i=0;i<n;i++){ const g=A[i].geometry; if(g._bf===F) g._bn++; else { g._bf=F; g._bn=1; } }
  const P=BAT.used=[]; for(let i=0;i<n;i++){ const it=A[i], g=it.geometry, o=it.object; it.bp=null; if(g._bn<3||it.group||it.renderOrder||it.groupOrder||!o.isMesh||o.isInstancedMesh||o.isSkinnedMesh||o.onBeforeRender!==BAT.base) continue;
    const id=batSig(it.material); if(!id||batFlip(o.matrixWorld.elements)) continue; const p=batPool(g,id,o.receiveShadow,BAT.cls[id]); if(p.f!==F){ p.f=F; p.n=0; p.M=null; P.push(p); } p.o[p.n]=o; p.m[p.n++]=it.material; it.bp=p; }
  if(!P.length) return; for(const p of P) if(p.n>2) p.M=batMesh(p,p.n,true);
  let w=0; for(let i=0;i<n;i++){ const it=A[i], p=it.bp; if(p&&p.M){ if(p.M===1) continue; it.object=p.M; it.material=p.mat; p.M=1; } A[w++]=it; } A.length=w; }
// windows come in pieces, one per side of the car: draw the ones that follow each other together
function batGlass(A){ let w=0, G=0, p=null; for(let i=0;i<A.length;i++){ const it=A[i]; if(p&&it.group&&p.group&&p.object===it.object&&p.material===it.material&&p.group.start+p.group.count===it.group.start){ let g=p.group; if(!g._b){ g=BAT.groups[G]||(BAT.groups[G]={_b:1,start:0,count:0,materialIndex:0}); G++; g.start=p.group.start; g.count=p.group.count; p.group=g; } g.count+=it.group.count; continue; } A[w++]=p=it; } A.length=w; }
// shadows: hold the pieces back until the light is done, then draw the same shapes together
function batShadow(cam){ const Q=BAT.q, F=++BAT.F; if(!Q.length) return; const P=[]; BAT.sh=false; for(const q of Q){ const p=batPool(q.g,-1-q.s,false,BAT.dm[q.s]||(BAT.dm[q.s]=new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking,side:q.s}))); if(p.f!==F){ p.f=F; p.n=0; P.push(p); } p.o[p.n]=q.o; p.m[p.n++]=q.m; p.sd=q.s; }
  for(const p of P){ const M=p.n>2?batMesh(p,p.n,false):null; if(M){ M.modelViewMatrix.copy(cam.matrixWorldInverse); renderer.renderBufferDirect(cam,null,p.geo,p.mat,M,null); } else for(let k=0;k<p.n;k++){ p.m[k].side=p.sd; renderer.renderBufferDirect(cam,null,p.geo,p.m[k],p.o[k],null); } } Q.length=0; BAT.sh=true; }
// the shader for a whole bunch isn't built yet: draw them one by one this time
function batLoose(cam,sc,M){ const p=M._bat; for(let k=0;k<p.n;k++){ const o=p.o[k], m=p.m[k]; if(p.id<0) m.side=p.sd; o.modelViewMatrix.multiplyMatrices(cam.matrixWorldInverse,o.matrixWorld); o.normalMatrix.getNormalMatrix(o.modelViewMatrix); renderer.renderBufferDirect(cam,sc,p.geo,m,o,null); } }

{ const draw=renderer.renderBufferDirect, sm=renderer.shadowMap, sr=sm.render, rt=renderer.setRenderTarget; let scam=null, dep=0;
  renderer.renderBufferDirect=function(cam,sc,geo,mat,o,grp){ if(BAT.sh&&!grp&&o.isMesh&&!o.isSkinnedMesh&&!o.isInstancedMesh&&!batFlip(o.matrixWorld.elements)){ scam=cam; BAT.q.push({g:geo,o,m:mat,s:mat.side}); return; }
    const ck=geo._ck; if(ck&&CUL.ready&&!o.isInstancedMesh){ const n=ckPick(ck,cam,o,mat); if(n===0) return; MD.n=n; } // only the pieces that show (29-gfx-cull.js)
    try{ draw(cam,sc,geo,mat,o,grp); MD.n=-1; } catch(e){ MD.n=-1; if(e!==GP.WAIT) throw e; mat.needsUpdate=true; if(o._bat) batLoose(cam,sc,o); } };
  renderer.setRenderTarget=function(){ if(BAT.sh&&BAT.q.length) batShadow(scam); return rt.apply(this,arguments); };
  sm.render=function(L,sc,cam){ if(BAT.on&&sc===scene&&!dep){ const R=renderer.renderLists.get(sc,0); culList(R.opaque); batList(R.opaque); batGlass(R.transparent); BAT.sh=L.length>0&&sm.enabled&&(sm.autoUpdate||sm.needsUpdate); } dep++; try{ sr.call(sm,L,sc,cam); if(BAT.sh&&BAT.q.length) batShadow(scam); } finally { dep--; BAT.sh=false; BAT.q.length=0; } }; }

// ================= things that stand still =================
// three.js works out where every object is each frame, even the ones that never move (nearly all of them). Remember the last place and skip those.
{ const O=THREE.Object3D.prototype, ad=O.add; O.add=function(){ for(let k=0;k<arguments.length;k++) if(arguments[k]) arguments[k].matrixWorldNeedsUpdate=true; return ad.apply(this,arguments); };
  O.updateMatrixWorld=function(force){ if(!this.visible){ if(force) this._st=true; return; } if(this._st){ this._st=false; force=true; } if(this.matrixAutoUpdate){ const p=this.position, q=this.quaternion, s=this.scale, c=this._tc;
      if(c===undefined){ this._tc=[p.x,p.y,p.z,q._x,q._y,q._z,q._w,s.x,s.y,s.z]; this.updateMatrix(); }
      else if(c[0]!==p.x||c[2]!==p.z||c[1]!==p.y||c[3]!==q._x||c[4]!==q._y||c[5]!==q._z||c[6]!==q._w||c[7]!==s.x||c[8]!==s.y||c[9]!==s.z){ c[0]=p.x; c[1]=p.y; c[2]=p.z; c[3]=q._x; c[4]=q._y; c[5]=q._z; c[6]=q._w; c[7]=s.x; c[8]=s.y; c[9]=s.z; this.updateMatrix(); } } else if(this._tc) this._tc=undefined;
    if(this.matrixWorldNeedsUpdate||force){ if(this.parent===null) this.matrixWorld.copy(this.matrix); else this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix); this.matrixWorldNeedsUpdate=false; force=true; }
    const L=this.children; for(let i=0,l=L.length;i<l;i++) L[i].updateMatrixWorld(force); }; }
