// Heat Six · Building shaders without freezing. A shader is a small program for the graphics card, and the game has about eighty of them.
// Building one takes up to half a second the first time a browser sees it, so they're all ordered at once, built side by side in the
// background, and the game only waits (with a "getting ready" note) instead of locking up. Browsers that can't do that build them one by one as before.
// gpBuild() orders everything the screen needs now · GP.busy: still building · gpTick() checks on them once a frame.

const GP={gl:renderer.getContext(),ext:null,pend:new Set(),bakes:[],busy:false,want:false,quiet:false,must:false,all:0,t0:0,first:true,after:[],WAIT:{wait:1},q:new THREE.Scene()};
GP.ext=GP.gl.getExtension('KHR_parallel_shader_compile'); GP.q.autoUpdate=false;
const GPNONE={seq:[],map:{},setValue(){},setOptional(){}}; // stands in for a shader's list of values until it is built
renderer.debug.checkShaderErrors=false; // (asking for errors would wait for the shader: gpDone looks once it's finished)
if(GP.ext) renderer.info.programs.push=function(p){ const own=p.getUniforms; GP.pend.add(p);
  p.getUniforms=()=>{ if(!GP.pend.has(p)) return own(); if(GP.quiet) return GPNONE; if(!GP.must&&!gpReady(p)) throw GP.WAIT; gpDone(p); return own(); };
  p._own=own; return Array.prototype.push.call(this,p); };
function gpReady(p){ if(!p.program) return true; return GP.gl.getProgramParameter(p.program,GP.ext.COMPLETION_STATUS_KHR); }
function gpDone(p){ if(!GP.pend.delete(p)) return; p.getUniforms=p._own; const gl=GP.gl; if(p.program&&!gl.getProgramParameter(p.program,gl.LINK_STATUS)&&!gl.isContextLost()) console.error('Shader did not build:',p.name,gl.getProgramInfoLog(p.program),gl.getShaderInfoLog(p.fragmentShader),gl.getShaderInfoLog(p.vertexShader)); }

const gpMats=f=>{ const seen=new Set(), one=m=>{ if(m&&!seen.has(m)){ seen.add(m); f(m); } }; scene.traverse(o=>{ if(o.material) Array.isArray(o.material)?o.material.forEach(one):one(o.material); }); for(const o of GP.q.children) one(o.material); };
function gpQuads(L){ for(const o of [...GP.q.children]) GP.q.remove(o); for(const m of L){ const o=new THREE.Mesh(FSQ.m.geometry,m); o.frustumCulled=false; THREE.Object3D.prototype.add.call(GP.q,o); } }
function gpBuild(quads){ // order every shader the scene and the screen effects use with the settings as they are
  if(!GP.ext){ if(GP.first){ GP.first=false; try{ renderer.compile(scene,camera); }catch(e){} } gpEnd(); return; }
  gpQuads([...quads,...GP.bakes.map(b=>b.m)]); GP.quiet=true; try{ renderer.compile(GP.q,FSQ.c); renderer.compile(scene,camera); } finally { GP.quiet=false; }
  GP.all=GP.pend.size; GP.t0=performance.now(); GP.busy=true; if(!GP.all) gpEnd(); else gpTick(); }
function gpTick(){ if(!GP.busy) return; for(const p of [...GP.pend]) if(gpReady(p)) gpDone(p); if(!GP.pend.size||performance.now()-GP.t0>40000||GP.gl.isContextLost()) gpEnd(); }
function gpForce(){ if(!GP.busy) return; for(const p of [...GP.pend]) gpDone(p); gpEnd(); } // wait for them right here
function gpEnd(){ for(const p of [...GP.pend]) gpDone(p); const pr=renderer.properties;
  if(GP.ext) gpMats(m=>{ const d=pr.get(m); if(d.currentProgram&&d.uniformsList&&!d.uniformsList.length){ d.currentProgram=undefined; m.needsUpdate=true; } });
  for(const b of GP.bakes.splice(0)){ gfxQuad(b.m,b.rt); b.m.dispose(); } gpQuads([]); GP.busy=false; GP.first=false; gfxResize(); stillDirty(); gpNote(); for(const f of GP.after.splice(0)) f(); }
const gpPart=()=>GP.all?Math.round((1-GP.pend.size/GP.all)*100):100;
function gpNote(){ const el=$('gpn'), on=GP.busy&&!GP.first&&performance.now()-GP.t0>250; if(el.hidden===on) el.hidden=!on; if(on) el.textContent='Getting the graphics ready… '+gpPart()+'%'; if(GP.first&&GP.busy) $('play').textContent='Getting ready… '+gpPart()+'%'; }

// ================= standing still =================
// Menus over a frozen game keep the picture that's already on the screen. It's only drawn again when something about it changed.
const STL={on:false,n:0,t:0};
function stillDirty(){ STL.n=2; }
function stillDraw(dt,slow){ if(!STL.on){ STL.on=true; STL.n=2; STL.t=0; } if(slow&&(STL.t+=dt)>.12){ STL.t=0; STL.n=Math.max(STL.n,1); } if(STL.n>0){ STL.n--; return true; } return false; }
for(const e of ['resize','focus']) addEventListener(e,stillDirty); document.addEventListener('visibilitychange',stillDirty); document.addEventListener('fullscreenchange',stillDirty);
