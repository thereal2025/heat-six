// Heat Six · Gun mods: the gun store fits scopes, suppressors, extended mags, grips and colours to the guns you own. Story and online.
// Kept in P.gmods as {gun:{scope:1,sup:1,mag:1,grip:1,tint:'gold'}}: in story saves (svSnap/applySave) and in the online character (ONL.op.gmods).
// A gun you lose (cuffed in story mode) loses its mods with it, so a gun bought back later starts plain.
// What they do: scope: zooms in when you aim, and shots reach 30% further · suppressor: a quiet shot and a small flash, so far fewer people and cops notice ·
// extended mag: 50% more rounds in every box of ammo you buy or pick up (the game has no reloads, so that is where a bigger mag shows) ·
// grip: steadier hands, shots spread much less · colours: paint the gun.
const GMDM={ // name, the line in the shop, the line once it's fitted, price: b + f x the gun's price (rounded to $50)
  scope:{nm:'Scope',ok:'Aim to look through it.',b:500,f:.12},
  sup:{nm:'Suppressor',ok:'Nice and quiet.',b:400,f:.12},
  mag:{nm:'Extended mag',ok:'Every box of ammo goes further now.',b:300,f:.1},
  grip:{nm:'Grip',ok:'Rock steady.',b:250,f:.08}};
const GMDS={pistol:['sup','mag'],revolver:['mag','grip'],smg:['scope','sup','mag','grip'],shotgun:['sup','mag','grip'],rifle:['scope','sup','mag','grip'],
  lmg:['scope','mag','grip'],dmr:['sup','mag','grip'],sniper:['sup','mag'],launcher:[],rpg:[]}; // which parts fit which gun (every one of them takes a colour)
const GTINT={gold:['Gold','#d4a632',1500],plat:['Platinum','#c9ccd1',1000],army:['Army green','#56633d',250],lake:['Lake blue','#2f6db3',250],
  red:['Red','#b3262e',250],pink:['Pink','#e46aa8',250],orange:['Hunter orange','#e0701f',250]}; // [name, colour, price]
const GMD={fs:false,page:'home',gun:null,S:null,geo:{},base:{}};
P.gmods={};
const gmdHas=(k,m)=>!!(P.owned[k]&&P.gmods&&P.gmods[k]&&P.gmods[k][m]);
const gmdName=(k,m)=>k==='revolver'&&m==='mag'?'Speed loaders':GMDM[m].nm;
const gmdPrice=(k,m)=>{ const r=GUNSHOP.find(q=>q[0]===k); return Math.round((GMDM[m].b+(r?r[1]:1000)*GMDM[m].f)/50)*50; };
function gmdClean(o,own){ const r={}; if(!o||typeof o!=='object') return r; // only real parts for real guns, and (given own) only guns you still have
  for(const k in GMDS){ const q=o[k]; if(!q||typeof q!=='object'||(own&&!own[k])) continue; const z={};
    for(const m of GMDS[k]) if(q[m]) z[m]=1; if(typeof q.tint==='string'&&GTINT[q.tint]) z.tint=q.tint; if(Object.keys(z).length) r[k]=z; }
  return r; }
const gmdOwned=()=>WORDER.filter(k=>GMDS[k]&&P.owned[k]);
function gmdSum(k){ const q=P.owned[k]&&P.gmods[k]||{}, L=(GMDS[k]||[]).filter(m=>q[m]).map(m=>gmdName(k,m)); if(q.tint) L.push(GTINT[q.tint][0]); return L.join(' · '); }
function gmdOffer(k){ const L=(GMDS[k]||[]).map(m=>gmdName(k,m).toLowerCase()); L.push('colours'); return 'Takes: '+L.join(', '); }

// ---- the effects: the gun's own numbers change while the part is on (a getter, so the shop, pickups and the crosshair all agree) ----
for(const k in GMDS){ const W=WEAPONS[k]; if(!W) continue; const B=GMD.base[k]={};
  const prop=(p,f)=>{ B[p]=W[p]; Object.defineProperty(W,p,{get(){ return f(B[p]); },set(v){ B[p]=v; },enumerable:true,configurable:true}); };
  prop('give',b=>gmdHas(k,'mag')?Math.round(b*1.5):b);
  prop('spread',b=>gmdHas(k,'grip')?b*(k==='shotgun'?.7:.55):b);
  prop('range',b=>gmdHas(k,'scope')?b*1.3:b); }
function gmdDesc(k,m){ const B=GMD.base[k];
  if(m==='scope') return `Zooms in when you aim, and shots reach further: ${Math.round(B.range)} m to ${Math.round(B.range*1.3)} m`;
  if(m==='sup') return 'A quiet shot and a small flash: far fewer people and cops notice';
  if(m==='mag') return `Every box of ammo holds ${Math.round(B.give*1.5)} ${WEAPONS[k].unit||'rounds'} instead of ${B.give}`;
  return k==='shotgun'?'Steadier: the pellets stay in a tighter group':'Steadier hands: your shots spread about half as much'; }
// suppressed: while the trigger is pulled, the shot is quiet, the flash small, and it counts as a quiet crime
{ const F=fire; fire=function(){ GMD.fs=!melee(P.weapon)&&gmdHas(P.weapon,'sup'); try{ return F.apply(this,arguments); } finally{ GMD.fs=false; } }; }
{ const G=gunS; gunS=function(kind,x,z,vol,dur,freq){ if(!GMD.fs||kind!==P.weapon) return G.apply(this,arguments);
    if(HSA()){ try{ HSAudio.gun(kind,{x,z},.2); }catch(e){} } else bang((vol||.4)*.22,(dur||.1)*.5,(freq||2000)*1.6); }; }
{ const FL=flash; flash=function(x,y,z,s,col,life){ if(GMD.fs&&col==='#fff2a0') s*=.3; return FL.call(this,x,y,z,s,col,life); }; }
{ const C=crime; crime=function(n,label,chance,x,z,loud){ // nobody hears it from down the block: only cops who see you, and fewer witnesses call it in
    if(GMD.fs&&(label==='Shots fired'||label==='Drive-by shooting')) return C.call(this,n,label,(chance||0)*.35,x,z,false);
    return C.apply(this,arguments); }; }
// scope: aiming zooms in further than usual (not on the marksman and sniper rifles, which have their own scope view)
{ const UC=updateCamera; updateCamera=function(dt){
    const pad=PAD.on&&inputMode==='pad'&&state==='play'&&P.mode==='foot'&&P.aiming&&!P.scoped&&gmdHas(P.weapon,'scope'), a0=camA, p0=P.pitch;
    UC.apply(this,arguments);
    if(pad&&!P.scoped){ camA=a0+(camA-a0)*.65; P.pitch=p0+(P.pitch-p0)*.65; } // the stick aims a little finer through it
    if(state!=='play'||CUT.on||P.scoped||P.mode!=='foot'||aimBlend<.01||!gmdHas(P.weapon,'scope')) return;
    if(Math.abs(camera.fov-(GFX.fov-GFX.fov*.2*aimBlend))>.06) return; // something else has the camera this frame
    camera.fov=GFX.fov-GFX.fov*.48*aimBlend; camera.updateProjectionMatrix(); }; }

// ---- what you see: a suppressor on the muzzle, a scope on top, a grip under the barrel, the paint ----
// Spots in the gun's own space (the barrel runs down -y, the top is +z). c: the Classic blocks, h: the detailed models.
// m: [muzzle y, barrel z, suppressor radius] · s: [scope y, scope z] · g: [grip y, grip z]
const GMDP={
  pistol:{c:{m:[-.29,.02,.042]},h:{m:[-.232,.036,.0155]}},
  revolver:{c:{m:[-.39,.03,.035]},h:{m:[-.300,.040,.017]}},
  smg:{c:{m:[-.46,.02,.045],s:[-.19,.135],g:[-.38,-.09]},h:{m:[-.410,.016,.017],s:[-.09,.077],g:[-.285,-.040]}},
  shotgun:{c:{m:[-.83,.03,.045],g:[-.6,-.06]},h:{m:[-.820,.032,.019],g:[-.56,-.033]}},
  rifle:{c:{m:[-.9,.03,.045],s:[-.25,.13],g:[-.5,-.06]},h:{m:[-.800,.026,.019],s:[-.07,.091],g:[-.43,-.021]}},
  lmg:{c:{m:[-1.05,.05,.035],s:[-.02,.16],g:[-.5,-.09]},h:{m:[-.920,.028,.021],s:[-.06,.111],g:[-.39,-.054]}},
  dmr:{c:{m:[-1.075,.03,.038],g:[-.55,-.04]},h:{m:[-1.020,.026,.019],g:[-.47,-.021]}},
  sniper:{c:{m:[-1.21,.03,.038]},h:{m:[-1.140,.034,.021]}},
  launcher:{c:{},h:{}},rpg:{c:{},h:{}}};
const GMSZ={c:{sl:.24,sr:.035,sc:.24,mt:.03,gr:[.045,.05,.09]},h:{sl:.15,sr:.017,sc:.17,mt:.016,gr:[.022,.028,.055]}}; // suppressor length, scope radius and length, mount, grip size
const GMDG={cyl:new THREE.CylinderGeometry(1,1,1,10),box:new THREE.BoxGeometry(1,1,1),mat:lam('#121316')};
function gmdParts(g,k){ let A=g.userData.gmd; if(A) return A; const a=new THREE.Group(); a._noHD=true;
  const mk=geo=>{ const m=new THREE.Mesh(geo,GMDG.mat); m._noHD=true; m.visible=false; a.add(m); return m; };
  A=g.userData.gmd={k,a,sup:mk(GMDG.cyl),sc:mk(GMDG.cyl),mt:mk(GMDG.box),gr:mk(GMDG.box)}; g.add(a); return A; }
function gmdHDGeo(k,t){ const key=k+'|'+t; if(GMD.geo[key]) return GMD.geo[key]; // the detailed model with its metal painted
  GUNB=GUNB||{}; const src=GUNB[k]||(GUNB[k]=gunBuild(k)), g=new THREE.BufferGeometry(); for(const n in src.attributes) g.setAttribute(n,src.attributes[n]); g.setIndex(src.index);
  const C=src.attributes.color.array, K=src.attributes.hK.array, out=new Uint8Array(C.length), T=new THREE.Color(GTINT[t][1]), paint={[MK.black]:1,[MK.metal]:1,[MK.chrome]:1,[MK.gloss]:1};
  for(let v=0;v<K.length;v++){ const i=v*3; if(!paint[K[v]]||C[i]+C[i+1]+C[i+2]<45){ out[i]=C[i]; out[i+1]=C[i+1]; out[i+2]=C[i+2]; continue; }
    const l=(.3*C[i]+.59*C[i+1]+.11*C[i+2])/255, f=clamp(.55+l*1.8,.5,1.3); out[i]=Math.min(255,T.r*f*255); out[i+1]=Math.min(255,T.g*f*255); out[i+2]=Math.min(255,T.b*f*255); }
  g.setAttribute('color',new THREE.BufferAttribute(out,3,true)); return GMD.geo[key]=g; }
function gmdGun(g,k){ if(!g) return; const q=P.owned[k]&&P.gmods[k]||{}, t=q.tint||null; let A=g.userData.gmd;
  if(!A&&!Object.keys(q).length) return; A=gmdParts(g,k);
  // the paint: Classic swaps the material of everything but the wood; the detailed model gets a painted copy of its shape
  const wood=lam('#6b4a2f'); for(const c of g.children){ if(!c.isMesh||c===g.hd) continue; if(!c.userData.gm0) c.userData.gm0=c.material; c.material=t&&c.userData.gm0!==wood?lam(GTINT[t][1]):c.userData.gm0; }
  if(g.hd){ GUNB=GUNB||{}; g.hd.geometry=t?gmdHDGeo(k,t):(GUNB[k]||(GUNB[k]=gunBuild(k))); }
  const hd=!!(g.hd&&g.hd.visible), D=(GMDP[k]||{})[hd?'h':'c']||{}, Z=GMSZ[hd?'h':'c']; A.a.visible=true;
  const put=(m,on,x,y,z,sx,sy,sz)=>{ m.visible=!!on; if(on){ m.position.set(x,y,z); m.scale.set(sx,sy,sz); } };
  const M=D.m, S=D.s, G=D.g;
  put(A.sup,q.sup&&M,0,M&&M[0]-Z.sl/2+.012,M&&M[1],M&&M[2],Z.sl,M&&M[2]);
  put(A.sc,q.scope&&S,0,S&&S[0],S&&S[1],Z.sr,Z.sc,Z.sr);
  put(A.mt,q.scope&&S,0,S&&S[0],S&&S[1]-Z.sr-Z.mt/2+.004,Z.mt*.8,Z.sc*.45,Z.mt);
  put(A.gr,q.grip&&G,0,G&&G[0],G&&G[1],Z.gr[0],Z.gr[1],Z.gr[2]); }
function gmdLook(){ for(const k in GMDS){ gmdGun(handGuns[k],k); gmdGun(carGuns[k],k); } }
// switching between Classic and the detailed models shows every child of a gun one way or the other: put the parts right again
{ const GM=gunMode; gunMode=function(g,on){ const r=GM.apply(this,arguments); if(g&&g.userData.gmd) gmdGun(g,g.userData.gmd.k); return r; }; }
// a gun you no longer have loses its parts (cuffed in story mode; online the cops let you keep your guns, so they stay)
function gmdPurge(){ let ch=false; for(const k in P.gmods) if(!P.owned[k]){ delete P.gmods[k]; ch=true; } if(ch) gmdLook(); }
mod({update(){ gmdPurge(); },reset(){ gmdPurge(); }});

// ---- keeping them: story saves, the online character, and a story mission's checkpoint (a retry gives back what you had there) ----
{ const SN=svSnap; svSnap=function(){ const s=SN.apply(this,arguments); s.gmods=gmdClean(P.gmods,P.owned); return s; };
  const AS=applySave; applySave=function(S){ const r=AS.apply(this,arguments); P.gmods=gmdClean(S&&S.gmods,P.owned); gmdLook(); return r; };
  const OP=opPull; opPull=function(){ OP.apply(this,arguments); if(ONL.op) ONL.op.gmods=gmdClean(P.gmods,P.owned); };
  const OA=opApply; opApply=function(){ OA.apply(this,arguments); P.gmods=gmdClean(ONL.op&&ONL.op.gmods,P.owned); gmdLook(); };
  const SK=stKit; stKit=function(){ const k=SK.apply(this,arguments); if(k) k.gmods=gmdClean(P.gmods); return k; };
  const SB=stKitBack; stKitBack=function(){ const r=SB.apply(this,arguments), k=ST.kit; if(k&&k.gmods){ P.gmods=gmdClean(k.gmods,P.owned); gmdLook(); } return r; }; }

// ---- the gun store: a Mods counter, right under the guns ----
function gmdSaved(){ if(ONL.on) opSave(); }
function gmdBuy(k,m,p){ if(!P.owned[k]||gmdHas(k,m)||!pay(p)) return; (P.gmods[k]||(P.gmods[k]={}))[m]=1; gmdLook(); gmdSaved();
  $('menuS').textContent=gmdName(k,m)+' fitted to your '+WEAPONS[k].name+'. '+GMDM[m].ok; }
function gmdTint(k,t,p){ if(!P.owned[k]) return; if(p&&!pay(p)) return; const q=P.gmods[k]||(P.gmods[k]={});
  if(t) q.tint=t; else delete q.tint; if(!Object.keys(q).length) delete P.gmods[k]; gmdLook(); gmdSaved(); if(!p) uiSnd('buy');
  $('menuS').textContent=t?'Your '+WEAPONS[k].name+' is '+GTINT[t][0].toLowerCase()+' now.':'Your '+WEAPONS[k].name+' is back to factory black.'; }
const gmdGo=(p,k,back)=>()=>{ GMD.page=p; GMD.gun=p==='gun'?k:null; MENU.sel=-1;
  setTimeout(()=>{ if(!MENU.o||MENU.o.build!==gmdRows) return; const I=MENU.items, w=back?I.findIndex(it=>it.gk===back):-1; if(w>0){ MENU.sel=w-1; menuNav(1); return; }
    menuNav(1); if(I[MENU.sel]&&/^‹/.test(I[MENU.sel].label)) menuNav(1); },0); };
function gmdOpen(S){ GMD.S=S; GMD.page='home'; GMD.gun=null;
  openMenu({title:S.nm,sub:'Gun mods · fitted while you wait',cam:shopCam(S),build:gmdRows});
  if(MENU.items[MENU.sel]&&/^‹/.test(MENU.items[MENU.sel].label)) menuNav(1); }
function gmdRows(){ const L=[], S=GMD.S, k=GMD.gun;
  if(GMD.page==='gun'&&k&&P.owned[k]){ const w=WEAPONS[k], q=P.gmods[k]||{};
    L.push({label:'‹ Back',sub:'All your guns',right:'',fn:gmdGo('home',null,k)});
    if(GMDS[k].length){ L.push({head:true,label:w.name+' · parts'});
      for(const m of GMDS[k]){ const on=!!q[m], p=gmdPrice(k,m); L.push({label:gmdName(k,m),sub:gmdDesc(k,m),right:on?'Fitted':money(p),dis:on,why:'Already on your '+w.name+'.',fn:()=>gmdBuy(k,m,p)}); } }
    L.push({head:true,label:w.name+' · colour'});
    L.push({label:'Factory black',sw:'#1d1e21',sub:'The way it came',right:q.tint?'Free':'On it',dis:!q.tint,why:'It is already factory black.',fn:()=>gmdTint(k,null,0)});
    for(const t in GTINT){ const [nm,hex,p]=GTINT[t], on=q.tint===t; L.push({label:nm,sw:hex,sub:'Paints the whole gun',right:on?'On it':money(p),dis:on,why:'Your '+w.name+' is already '+nm.toLowerCase()+'.',fn:()=>gmdTint(k,t,p)}); }
    return L; }
  GMD.page='home'; GMD.gun=null;
  L.push({label:'‹ Back to the counter',sub:'Guns, ammo and gear',right:'',fn:()=>{ gunMenu(S); }});
  const own=gmdOwned(); L.push({head:true,label:'Your guns'});
  if(!own.length) L.push({label:'Nothing to fit out yet',sub:'Buy a gun at the counter first',right:'',dis:true,why:'Buy a gun at the counter first.'});
  for(const g of own){ const s=gmdSum(g); L.push({gk:g,label:WEAPONS[g].name,sub:s?'Fitted: '+s:'Nothing fitted yet · '+gmdOffer(g),right:'›',fn:gmdGo('gun',g)}); }
  return L; }
GSEC.push((L,S)=>{ const n=gmdOwned().length, i=L.findIndex(r=>r.head&&r.label==='Protection');
  const rows=[{head:true,label:'Mods'},{label:'Gun mods',sub:'Scopes, suppressors, extended mags, grips and colours for your guns',right:'›',dis:!n,why:'Buy a gun first, then come back and fit it out.',fn:()=>gmdOpen(S)}];
  L.splice(i<0?L.length:i,0,...rows); });

// ---- the weapon wheel says what's fitted to the gun you're pointing at ----
{ const c=wheelEl.querySelector('.wcenter'), a=$('wca'); if(c&&!$('wmod')){ const e=document.createElement('small'); e.id='wmod'; if(a&&a.parentNode===c) c.insertBefore(e,a.nextSibling); else c.appendChild(e); }
  const RW=renderWheel; renderWheel=function(){ const r=RW.apply(this,arguments), e=$('wmod'); if(e){ const k=WORDER[wheel.sel]; e.textContent=WHL.tab===0&&k&&GMDS[k]&&P.owned[k]?gmdSum(k):''; } return r; }; }
gmdLook();
