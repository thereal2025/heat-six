// Heat Six · Controls and rebinding, save slots, display settings, online saves.
// ================= input =================
const keys={};
let state='start', farCam=false, muted=false, inputMode='kb';
// ================= controls: your own keys, mouse buttons and controller buttons (Controls on the title and pause screens) =================
// The game is written around its default keys and buttons; your choices are translated into those. Press the key you picked for
// "Use" and the game sees E. Menus, the phone and typing always use the normal keys. Mouse: left button shoots, right button aims
// (move the mouse to aim, WASD steps while aiming), the wheel picks weapons or zooms a scope, hold the middle button to look around.
const KBA=[['fwd','Forward · gas · swim','KeyW',-1],['back','Back · brake / reverse','KeyS',-1],['left','Left · steer left','KeyA',-1],['right','Right · steer right','KeyD',-1],
  ['sprint','Sprint · helicopter down · plane dive','ShiftLeft',-1],['punch','Punch · handbrake · helicopter up · plane climb','Space',-1],['jump','Jump · vault · climb (on foot) · helicopter up · plane climb','KeyX',-1],
  ['use','Use · get in and out · doors, counters · aircraft yaw right','KeyE',-1],['shoot','Shoot · fighter jet missiles','KeyF',0],['aim','Aim (hold) · lean back on the LedgeWalk','KeyK',2],
  ['next','Next weapon · aircraft yaw left','KeyQ',-1],['wheel','Weapon wheel (hold)','Tab',-1],['dbl','Aiming out of a car: swing left','KeyJ',-1],['dbr','Aiming out of a car: swing right','KeyL',-1],
  ['horn','Horn / siren','KeyH',-1],['radio','Next radio station · hold: radio off (in a car)','KeyR',-1],['cam','Far camera on / off','KeyC',-1],['phone','Phone','KeyT',-1],['map','Map','KeyM',-1],['online','Online menu','KeyO',-1],['mute','Sound on / off','KeyN',-1]];
const PDA=[['sprint','Sprint · handbrake',0],['punch','Punch · fighter jet missiles',1],['jump','Jump · vault · climb (on foot) · helicopter up · plane climb · fighter jet missiles',2],['use','Use · get in and out · doors, counters',3],
  ['wheel','Weapon wheel (hold) · aim out of a car · plane rudder',4],['next','Next weapon · shoot out of a car · plane rudder',5],['aim','Aim · brake / reverse · helicopter down · lean back',6],['shoot','Shoot · gas · helicopter up · throttle',7],
  ['cam','Far camera on / off',8],['cam2','Far camera (second button)',11,-1],['horn','Horn / siren',10],['phone','Phone · scope zoom in',12],['map','Map · scope zoom out',13],['prev','Previous weapon / radio station · hold: radio off',14],['nextd','Next weapon / radio station · hold: radio off',15]];
const PADN=['A','B','X','Y','LB','RB','LT','RT','View','Menu','L3','R3','D-pad up','D-pad down','D-pad left','D-pad right','Guide'];
const MSN=['Left mouse','Middle mouse','Right mouse','Mouse 4','Mouse 5'];
function keyName(c){ if(!c) return '—'; if(/^Key/.test(c)) return c.slice(3); if(/^Digit/.test(c)) return c.slice(5); if(/^Numpad/.test(c)) return 'Num '+c.slice(6);
  return ({ShiftLeft:'Shift',ShiftRight:'Right Shift',ControlLeft:'Ctrl',ControlRight:'Right Ctrl',AltLeft:'Alt',AltRight:'Right Alt',Space:'Space',Tab:'Tab',Enter:'Enter',Backspace:'Backspace',CapsLock:'Caps Lock',
    ArrowUp:'↑',ArrowDown:'↓',ArrowLeft:'←',ArrowRight:'→',Backquote:'\x60',Minus:'-',Equal:'=',BracketLeft:'[',BracketRight:']',Semicolon:';',Quote:"'",Comma:',',Period:'.',Slash:'/',Backslash:'\\'})[c]||c; }
const bindDef=()=>({kb:Object.fromEntries(KBA.map(a=>[a[0],a[2]])),ms:Object.fromEntries(KBA.map(a=>[a[0],a[3]])),pad:Object.fromEntries(PDA.map(a=>[a[0],a[3]===undefined?a[2]:a[3]]))}); // (a fourth number: the button it starts on, when that isn't its own: -1 starts unbound)
const BIND=(()=>{ const d=bindDef(); d.v=2; try{ const o=JSON.parse(localStorage.getItem('heatsix-binds')||'null'); if(o) for(const t of ['kb','ms','pad']) if(o[t]) for(const k in d[t]) if(o[t][k]!==undefined&&!(t==='pad'&&k==='cam2'&&!(o.v>=2))) d[t][k]=o[t][k]; }catch(e){} return d; })(); // v2: the right stick's click no longer switches the Far camera (pressed by accident while looking around, it zoomed the camera far out)
let KBMAP={}, MSMAP={}, PADMAP=[];
const KEYL={kb:{},pad:{}};
function bindBuild(){ // physical key / button -> the default one the game reads (null: a default key that now does nothing)
  KBMAP={}; for(const a of KBA) KBMAP[a[2]]=null; for(const a of KBA){ const k=BIND.kb[a[0]]; if(k) KBMAP[k]=a[2]; } for(const k in KBMAP) if(KBMAP[k]===k) delete KBMAP[k];
  MSMAP={}; for(const a of KBA){ const b=BIND.ms[a[0]]; if(b!=null&&b>=0) MSMAP[b]=a[2]; }
  PADMAP=PADN.map((_,i)=>i); for(const a of PDA) PADMAP[a[2]]=-1; for(const a of PDA){ const p=BIND.pad[a[0]]; if(p!=null&&p>=0) PADMAP[a[2]]=p; }
  const kn=id=>keyName(BIND.kb[id]), pn=id=>PADN[BIND.pad[id]]||'—', mn=id=>{ const m=MSN[BIND.ms[id]]; return m?m[0].toLowerCase()+m.slice(1):''; }, mk=id=>[mn(id),kn(id)].filter(Boolean).join(' or ');
  const st=['fwd','left','back','right'].map(kn), steer=st.every(k=>k.length===1)?st.join(''):st.join('/');
  Object.assign(KEYL.kb,{aim:mk('aim'),aimMouse:mn('aim'),aimKey:kn('aim'),shoot:mk('shoot'),wheel:mk('wheel'),steer,swing:kn('dbl')+'/'+kn('dbr')}); Object.assign(KEYL.pad,{aim:pn('aim'),shoot:pn('shoot'),wheel:pn('wheel'),next:pn('next')});
  Object.assign(KEYL.kb,{use:kn('use'),punch:kn('punch'),phone:kn('phone'),map:kn('map'),jump:kn('jump')}); Object.assign(KEYL.pad,{use:pn('use'),punch:pn('punch'),phone:pn('phone'),map:pn('map'),jump:pn('jump')}); }
// tips that name the controls you've actually picked, for whatever you're holding
function tipAim(){ const K=KEYL[inputMode], at='(up for windows, down for tires)', shoots=K.shoot[0].toUpperCase()+K.shoot.slice(1);
  const how=inputMode==='pad'?`Hold ${K.aim} to aim, right stick moves the crosshair ${at}.`
    :K.aimMouse?`Hold ${K.aimMouse} and move the mouse to aim ${at}, or hold ${K.aimKey} and use ${K.steer}.`:`Hold ${K.aimKey} to aim, ${K.steer} moves the crosshair ${at}.`;
  return how+` ${shoots} shoots. Hold ${K.wheel} for the weapon wheel.`; }
function tipDriveBy(){ const K=KEYL[inputMode]; return inputMode==='pad'?`Drive-by: hold ${K.wheel} to aim, right stick moves it, ${K.next} shoots`:`Drive-by: hold ${K.aim} to aim (${K.swing} swing it), ${K.shoot} shoots`; }
function tipScope(){ const K=KEYL[inputMode]; return `Hold ${K.aim} to scope, ${K.shoot} to fire.`; }
function bindSave(){ try{ localStorage.setItem('heatsix-binds',JSON.stringify(BIND)); }catch(e){} bindBuild(); }
bindBuild();
const remapOn=()=>state==='play'&&!CUT.on&&!(hasPhone()&&HSPhone.isOpen());
const KBDOWN={}, typing=e=>{ const t=e.target; return !!(t&&(t.tagName==='INPUT'||t.tagName==='TEXTAREA'||t.isContentEditable)); };
function kbSend(type,code,src){ const ev=new KeyboardEvent(type,{code,key:code,bubbles:true,cancelable:true,repeat:!!src.repeat,shiftKey:!!src.shiftKey,ctrlKey:!!src.ctrlKey,altKey:!!src.altKey}); ev.__hs=1; document.dispatchEvent(ev); }
addEventListener('keydown',e=>{ if(e.__hs) return; let to;
  if(e.repeat&&(e.code in KBDOWN)) to=KBDOWN[e.code];
  else { if(!remapOn()||typing(e)||!(e.code in KBMAP)){ delete KBDOWN[e.code]; return; } to=KBMAP[e.code]; KBDOWN[e.code]=to; }
  e.stopImmediatePropagation(); e.preventDefault(); if(to) kbSend('keydown',to,e); },true);
addEventListener('keyup',e=>{ if(e.__hs||!(e.code in KBDOWN)) return; const to=KBDOWN[e.code]; delete KBDOWN[e.code]; e.stopImmediatePropagation(); if(to) kbSend('keyup',to,e); },true);
// ---- the mouse ----
const MS={down:{},aim:0,wt:0}, CV=renderer.domElement;
CV.addEventListener('contextmenu',e=>e.preventDefault());
CV.addEventListener('mousedown',e=>{ setInput('kb'); if(!remapOn()) return; const to=MSMAP[e.button]; if(!to) return; e.preventDefault(); MS.down[e.button]=to; kbSend('keydown',to,e);
  if(to==='KeyK'){ MS.aim++; try{ const r=CV.requestPointerLock&&CV.requestPointerLock(); if(r&&r.catch) r.catch(()=>{}); }catch(err){} } }); // aiming: the mouse moves the crosshair
addEventListener('mouseup',e=>{ const to=MS.down[e.button]; if(!to) return; delete MS.down[e.button]; kbSend('keyup',to,e); if(to==='KeyK'){ MS.aim=Math.max(0,MS.aim-1); if(!MS.aim&&document.pointerLockElement===CV) document.exitPointerLock(); } });
function msRelease(){ for(const b in MS.down) kbSend('keyup',MS.down[b],{}); MS.down={}; MS.aim=0; for(const k in KBDOWN) delete KBDOWN[k]; if(document.pointerLockElement===CV) document.exitPointerLock(); }
addEventListener('mousemove',e=>{ if(state!=='play'||!MS.aim) return; const k=.0022*(+SETT.msens||1), my=e.movementY*(SETT.inv?-1:1);
  if(P.dbAim&&P.car){ P.dbYaw=angDiff(0,P.dbYaw-e.movementX*k); P.dbPitch=clamp(P.dbPitch-my*k,-.35,.25); }
  else if(P.aiming){ const zk=P.scoped?clamp(P.zoom/45,.18,1):1; P.h-=e.movementX*k*zk; P.pitch=clamp(P.pitch-my*k*zk,P.scoped?-1.45:-.5,AIMUP); } });
// ---- the Controls screen ----
const BND={from:'start',tab:0,sel:0,cap:null,navT:0,ign:0,rows:[]};
function bdMsg(t){ $('bdMsg').textContent=t||''; }
function scrShow(id){ if(id==='set'){ $('setm').hidden=false; setRender(); } else { $(id).hidden=false; scrHL(id); } } // back to the screen you came from
function openBinds(from){ if(state!==from) return; BND.from=from; BND.sel=0; BND.cap=null; BND.tab=inputMode==='pad'?1:0; state='binds'; $(from==='set'?'setm':from).hidden=true; $('bindm').hidden=false; bdMsg(''); bdRender(); }
function bdClose(){ if(state!=='binds') return; BND.cap=null; $('bindm').hidden=true; state=BND.from; scrShow(BND.from); }
function bdRows(){ const R=[];
  if(BND.tab===0){ for(const a of KBA){ const m=BIND.ms[a[0]]; R.push({t:a[1],v:keyName(BIND.kb[a[0]])+(m!=null&&m>=0?' · '+MSN[m]:''),id:a[0]}); }
    R.push({t:'Mouse sensitivity',v:'◀ '+(+SETT.msens||1).toFixed(2)+' ▶',sens:true});
    R.push({t:'Reset keyboard and mouse',v:'',f(){ const d=bindDef(); BIND.kb=d.kb; BIND.ms=d.ms; SETT.msens=1; saveSett(); bindSave(); return 'Keyboard and mouse are back to the defaults.'; }}); }
  else { for(const a of PDA) R.push({t:a[1],v:PADN[BIND.pad[a[0]]]||'—',id:a[0]});
    R.push({t:'Reset controller',v:'',f(){ BIND.pad=bindDef().pad; bindSave(); return 'The controller is back to the defaults.'; }}); }
  return R; }
function bdRender(){ const L=$('bdL'), top=L.scrollTop; L.innerHTML=''; BND.rows=bdRows(); BND.sel=clamp(BND.sel,0,BND.rows.length-1);
  $('bdT0').classList.toggle('on',BND.tab===0); $('bdT1').classList.toggle('on',BND.tab===1);
  $('bdH').textContent=inputMode==='pad'?'D-pad to pick, A to change, LB / RB to switch between keyboard and controller, B to go back. The sticks always walk, steer and aim; Menu always pauses.'
    :'Arrow keys to pick, Enter to change, Tab to switch between keyboard and controller, Esc to go back. Or click. Esc always pauses.';
  BND.rows.forEach((it,i)=>{ const b=document.createElement('button'); b.className='dv'+(i===BND.sel?' sel':''); b.tabIndex=-1; b.dataset.i=i;
    const sp=document.createElement('span'); sp.textContent=it.t; const rt=document.createElement('b'); rt.textContent=BND.cap&&BND.cap.i===i?'Press…':it.v; b.append(sp,rt); L.appendChild(b); });
  L.scrollTop=top; }
function bdNav(d){ const n=BND.rows.length; BND.sel=(BND.sel+d+n)%n; [...$('bdL').children].forEach((b,i)=>b.classList.toggle('sel',i===BND.sel)); const b=$('bdL').children[BND.sel]; if(b&&b.scrollIntoView) b.scrollIntoView({block:'nearest'}); blip(700,.03,'sine',.05); }
function bdTab(t){ if(BND.cap||t===BND.tab) return; BND.tab=t; BND.sel=0; bdMsg(''); $('bdL').scrollTop=0; bdRender(); blip(600,.04,'sine',.05); }
function bdPick(){ const it=BND.rows[BND.sel]; if(!it) return;
  if(it.id){ BND.cap={i:BND.sel,id:it.id,tab:BND.tab,t:performance.now()}; bdMsg(BND.tab===0?'Press a key, or click a mouse button, for "'+it.t+'". Esc cancels · Backspace takes the mouse button off it.':'Press a button for "'+it.t+'". Menu cancels.'); bdRender(); return; }
  if(it.sens){ bdSens(1); return; }
  if(it.f){ bdMsg(it.f()); bdRender(); } }
function bdSens(d){ SETT.msens=clamp(Math.round(((+SETT.msens||1)+d*.25)*100)/100,.25,3); saveSett(); bdRender(); blip(700,.03,'sine',.05); }
function bdCancel(){ BND.cap=null; bdMsg(''); bdRender(); }
function bdSet(kind,val){ const c=BND.cap; if(!c) return; BND.cap=null; const id=c.id, T=kind==='pad'?BIND.pad:kind==='ms'?BIND.ms:BIND.kb, old=T[id], A=kind==='pad'?PDA:KBA;
  const nm=v=>kind==='kb'?keyName(v):kind==='ms'?(v>=0?MSN[v]:'nothing'):(PADN[v]||'nothing');
  let moved=null; if(!(kind==='ms'&&val<0)) for(const k in T) if(k!==id&&T[k]===val){ T[k]=old; moved=k; } // whoever had it gets your old one
  T[id]=val; bindSave(); const mv=moved&&A.find(a=>a[0]===moved);
  bdMsg(mv?'Done. "'+mv[1]+'" moved to '+nm(old)+'.':'Done.'); bdRender(); blip(880,.05,'sine',.06); }
function bdKey(e){ const c=e.code;
  if(BND.cap){ if(c==='Escape') bdCancel(); else if(BND.cap.tab===0&&!e.repeat){ if(c==='Backspace') bdSet('ms',-1); else bdSet('kb',c); } return; }
  if(e.repeat&&!/^Arrow/.test(c)) return;
  if(c==='ArrowUp'||c==='KeyW') bdNav(-1); else if(c==='ArrowDown'||c==='KeyS') bdNav(1);
  else if(c==='ArrowLeft'||c==='ArrowRight'){ if(BND.rows[BND.sel]&&BND.rows[BND.sel].sens) bdSens(c==='ArrowLeft'?-1:1); else bdTab(BND.tab?0:1); }
  else if(c==='Tab') bdTab(BND.tab?0:1);
  else if(c==='Enter'||c==='NumpadEnter'||c==='Space') bdPick(); else if(c==='Escape'||c==='Backspace') bdClose(); }
function bdPad(edge,ly){
  if(BND.cap){ if(BND.cap.tab===1){ for(let i=0;i<16;i++) if(edge(i)){ if(i===9) bdCancel(); else bdSet('pad',i); return; } } else if(edge(1)||edge(9)) bdCancel(); return; }
  if(edge(12)) bdNav(-1); if(edge(13)) bdNav(1); if(edge(4)) bdTab(0); if(edge(5)) bdTab(1);
  if(edge(14)||edge(15)){ if(BND.rows[BND.sel]&&BND.rows[BND.sel].sens) bdSens(edge(14)?-1:1); else bdTab(BND.tab?0:1); }
  if(edge(0)) bdPick(); else if(edge(1)||edge(9)) bdClose();
  BND.navT-=1/60; if(Math.abs(ly)>.55){ if(BND.navT<=0){ bdNav(ly>0?1:-1); BND.navT=.2; } } else BND.navT=0; }
addEventListener('mousedown',e=>{ if(state!=='binds'||!BND.cap||BND.cap.tab!==0||performance.now()-BND.cap.t<300) return; e.preventDefault(); e.stopPropagation(); BND.ign=performance.now(); bdSet('ms',e.button); },true);
addEventListener('contextmenu',e=>{ if(state==='binds') e.preventDefault(); });
$('bdL').addEventListener('click',e=>{ if(performance.now()-BND.ign<500||BND.cap) return; const b=e.target.closest('.dv'); if(!b) return; BND.sel=+b.dataset.i; bdPick(); });
$('bdL').addEventListener('mousemove',e=>{ if(BND.cap) return; const b=e.target.closest('.dv'); if(b&&+b.dataset.i!==BND.sel){ BND.sel=+b.dataset.i; [...$('bdL').children].forEach((x,i)=>x.classList.toggle('sel',i===BND.sel)); } });
$('bdT0').addEventListener('click',()=>bdTab(0)); $('bdT1').addEventListener('click',()=>bdTab(1));
function actUse(){ if(state!=='play'||P.lock>0||P.fly||STASH.t>=0||CUT.on) return; if(modAny('use')) return;
  if(P.mode==='foot'){ if(nearLocker()){ if(WA.stars>0) toast('Not with cops on you. Lose the heat first.','red'); else lockerCut(); } else tryEnter(); } else if(P.car) exitCar(false); }
function actPunch(){ if(state==='play'&&P.lock<=0&&P.mode==='foot') punch(); }
function actCam(){ if(state==='play') farCam=!farCam; }
function actHorn(){ if(state!=='play'||P.mode!=='car'||!P.car) return;
  if(P.car.m.bar){ const v=P.car; v.siren=!v.siren; toast(v.siren?'Lights and siren on':'Siren off',''); if(v.siren) scare(v.pos.x,v.pos.z,25); return; } // stolen cop car, ambulance or fire truck: the horn button runs the siren
  horn(); const pp=playerPos(); scare(pp.x,pp.z,12); }
function scopeZoom(f){ P.zoom=clamp(P.zoom*f,5,40); uiSnd('move'); }
addEventListener('wheel',e=>{ if(state!=='play') return; if(P.scoped) scopeZoom(e.deltaY>0?1.2:1/1.2);
  else if(P.mode==='foot'&&!wheel.open&&e.target===CV&&performance.now()-MS.wt>140){ MS.wt=performance.now(); actCycle(e.deltaY>0?1:-1); } },{passive:true}); // the mouse wheel: next / previous weapon
function actCycle(d){ if(state==='play'&&P.lock<=0) cycleWeapon(d); }
function actPause(){ if(state==='play') setPause(true); else if(state==='pause') setPause(false); else if(state==='start'&&!$('play').disabled) scrPick('start'); }
function setInput(m){ if(inputMode===m) return; inputMode=m; hudT=0; document.body.classList.toggle('padmode',m==='pad'); }
addEventListener('keydown',e=>{
  if(state==='acct'){ // the sign-in screen: let the email and code boxes have the keyboard
    if(e.code==='Escape'){ e.preventDefault(); acClose(); }
    else if((e.code==='Enter'||e.code==='NumpadEnter')&&!e.repeat){ const a=document.activeElement; if(!(a&&a.tagName==='BUTTON')){ e.preventDefault(); acGo(); } }
    return; }
  if(state==='net'){ netKey(e); return; } // the online screen: its name and code boxes get the keyboard
  if(state==='binds'){ e.preventDefault(); bdKey(e); return; } // the Controls screen
  if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Tab'].includes(e.code)) e.preventDefault();
  if(state==='play'&&!CUT.on&&phoneKey(e)){ setInput('kb'); return; } // T: phone (and while it's open it gets the keys)
  const dg=WKEYS.indexOf(e.code); // 1-9, 0, - and = pick the 12 weapons (through a scope, - and = zoom instead)
  if(dg>=0&&!(P.scoped&&dg>=10)&&state==='play'&&P.lock<=0){ const k=WORDER[dg]; if(wheel.open){ wheel.sel=dg; renderWheel(); } else if(P.owned[k]) setWeapon(k); else toast(WEAPONS[k].name+': not found yet',''); }
  keys[e.code]=true; setInput('kb');
  if(state==='menu'){ e.preventDefault(); menuInput(e); return; }
  if(state==='map'){ e.preventDefault(); mapKey(e); return; }
  if(state==='saves'){ e.preventDefault(); svKey(e); return; }
  if(state==='set'){ e.preventDefault(); setKey(e); return; }
  if(state==='dev'){ // dev menu has the keyboard
    if(DEVI[devSel].amt&&!e.ctrlKey&&!e.metaKey&&damtKey(e)){ e.preventDefault(); renderDev(); return; } // typing an amount of money
    const c=e.code;
    if(c==='ArrowUp'||c==='KeyW'){ e.preventDefault(); devNav(-1); }
    else if(c==='ArrowDown'||c==='KeyS'){ e.preventDefault(); devNav(1); }
    else if(c==='Enter'||c==='Space'){ e.preventDefault(); if(!e.repeat) devAct(); }
    else if(c==='Escape'||c==='Backquote'||c==='KeyP'){ e.preventDefault(); if(!e.repeat) closeDev(); }
    return; }
  if(e.repeat) return;
  if(CUT.on&&state==='play'){ if(['Enter','NumpadEnter','Space','Escape','KeyE'].includes(e.code)) skipCut(); return; }
  if(e.code==='Backquote'){ if(state==='play'||state==='pause') openDev(); return; }
  if((state==='start'||state==='pause')&&/^Arrow/.test(e.code)){ scrMove(state,e.code==='ArrowLeft'?-1:e.code==='ArrowRight'?1:0,e.code==='ArrowUp'?-1:e.code==='ArrowDown'?1:0); return; }
  if(state==='pause'&&(e.code==='Enter'||e.code==='NumpadEnter')){ scrPick('pause'); return; }
  if(state==='start'&&e.code==='Enter'){ actPause(); return; }
  if(e.code==='KeyP'||e.code==='Escape'){ if(state!=='start') actPause(); return; }
  if(P.scoped&&(e.code==='Equal'||e.code==='NumpadAdd'||e.code==='Minus'||e.code==='NumpadSubtract')){ scopeZoom(e.code==='Equal'||e.code==='NumpadAdd'?1/1.5:1.5); return; }
  if(e.code==='KeyM'){ openMap(); return; }
  if(e.code==='KeyO'&&state==='play'&&!CUT.on){ setPause(true); openNet('pause'); return; } // O: the online menu
  if(e.code==='KeyN'){ muted=!muted; toast(muted?'Sound off':'Sound on',''); }
  if(e.code==='KeyE') actUse();
  if(e.code==='KeyQ'&&!(P.car&&P.car.s.air)) actCycle(1); // in an aircraft Q is the left rudder
  if(e.code==='Space') actPunch();
  if(e.code==='KeyX') jcPress(); // X: jump, vault, climb (js/54-jump-climb.js)
  if(e.code==='KeyC') actCam();
  if(e.code==='KeyH') actHorn();
  if(e.code==='KeyR'&&P.mode==='car') radioStep(e.shiftKey?-1:1); // in a car: next radio station (Shift+R: back)
});
// ---- Xbox / standard-layout controller (a Switch Pro Controller is translated to this, below) ----
// buttons: 0 A, 1 B, 2 X, 3 Y, 4 LB, 5 RB, 6 LT, 7 RT, 8 View, 9 Menu, 10 L3, 11 R3, 12-15 d-pad
const PAD={on:false,lx:0,ly:0,rx:0,ry:0,lt:0,rt:0,a:false,rb:false,prev:[]};
const dzf=v=>Math.abs(v)<.18?0:(v-Math.sign(v)*.18)/.82;
// ---- Nintendo Switch Pro Controller (and Joy-Con pairs) ----
// The game reads buttons by their Xbox letters. A Switch pad has its letters in other places, so its A, B, X and Y are moved to
// match their letters (A is still A: jump in, sprint, confirm), and on-screen names change to L, R, ZL, ZR, − and + while one is in use.
let PADK='xb';
const NOB0={pressed:false,value:0}, NSWL={LB:'L',RB:'R',LT:'ZL',RT:'ZR',View:'−',Menu:'+'}, NSWRE=/\b(LB|RB|LT|RT|View|Menu)\b/g, NSWT=/\b(LB|RB|LT|RT|View|Menu)\b/, NSWO=new WeakMap();
const isNsw=gp=>/057e|nintendo|pro controller|joy-?con/i.test(gp.id||'');
function nswPad(gp){ const b=gp.buttons, n=i=>b[i]||NOB0, B=[n(1),n(0),n(3),n(2)];
  for(let i=4;i<12;i++) B.push(n(i));
  if(gp.mapping==='standard') for(let i=12;i<17;i++) B.push(n(i));
  else { const h=gp.axes.length>9?gp.axes[9]:2, on=h>=-1.05&&h<=1.05, d=on?Math.round((h+1)*3.5):-1, hb=v=>v?{pressed:true,value:1}:NOB0; // no standard layout: the d-pad is a hat on axis 9
    B.push(hb(on&&(d===7||d<=1)),hb(on&&d>=3&&d<=5),hb(on&&d>=5&&d<=7),hb(on&&d>=1&&d<=3),n(12)); }
  return {id:gp.id,index:gp.index,connected:true,mapping:'standard',timestamp:gp.timestamp,buttons:B,axes:gp.axes,vibrationActuator:gp.vibrationActuator}; }
function nswText(n){ const p=n.parentNode; if(!p||p.nodeName==='SCRIPT'||p.nodeName==='STYLE'||p.nodeName==='TEXTAREA') return; const v=n.nodeValue;
  if(PADK==='nsw'){ if(!NSWT.test(v)) return; const t=v.replace(NSWRE,m=>NSWL[m]); NSWO.set(n,{o:v,t}); n.nodeValue=t; }
  else { const r=NSWO.get(n); if(r){ NSWO.delete(n); if(r.t===v) n.nodeValue=r.o; } } }
function nswWalk(root){ const w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT); let n; while((n=w.nextNode())) nswText(n); }
new MutationObserver(ms=>{ if(PADK!=='nsw') return; for(const m of ms){ if(m.type==='characterData') nswText(m.target); else for(const a of m.addedNodes){ if(a.nodeType===3) nswText(a); else if(a.nodeType===1) nswWalk(a); } } })
  .observe(document.body,{subtree:true,childList:true,characterData:true});
function getPad(){ let ps=[]; try{ ps=navigator.getGamepads?navigator.getGamepads():[]; }catch(e){} // some embedded pages block controllers: carry on without one
  let gp=null; for(const p of ps||[]) if(p&&p.connected&&(!gp||(p.mapping==='standard'&&gp.mapping!=='standard'))) gp=p; // two pads (say, Steam's copy of one): the one with the standard layout
  if(!gp) return null; const k=isNsw(gp)?'nsw':'xb';
  if(k!==PADK){ PADK=k; document.body.classList.toggle('nsw',k==='nsw'); nswWalk(document.body); }
  return k==='nsw'?nswPad(gp):gp; }
function padStatus(){ const el=$('padst'), gp=getPad(); el.textContent=gp?(PADK==='nsw'?'Switch controller connected. Press A to play.':'Controller connected. Press A to play.'):'Got an Xbox or Switch Pro controller? Plug it in and press any button.'; el.classList.toggle('ok',!!gp); }
addEventListener('gamepadconnected',()=>{ padStatus(); setInput('pad'); if(state==='play') toast('Controller connected','green'); });
addEventListener('gamepaddisconnected',()=>{ padStatus(); PAD.on=false; PAD.prev=[]; if(state==='play'){ toast('Controller disconnected','red'); setPause(true); } });
function readPad(){
  const gp=getPad(); if(!gp){ PAD.on=false; return; }
  const Rb=i=>gp.buttons[i]||NOB0, Bm=i=>{ const j=PADMAP[i]; return j>=0&&gp.buttons[j]||NOB0; }, rm=remapOn(), B=rm?Bm:Rb, AX=i=>gp.axes[i]||0, trig=i=>B(i).value>.05?B(i).value:(B(i).pressed?1:0); // rm: your own buttons (Controls), while playing
  PAD.on=true; PAD.lx=dzf(AX(0)); PAD.ly=dzf(AX(1)); PAD.rx=dzf(AX(2)); PAD.ry=dzf(AX(3));
  PAD.lt=trig(6); PAD.rt=trig(7); PAD.a=B(0).pressed; PAD.rb=B(5).pressed; PAD.lb=B(4).pressed;
  const nowR=gp.buttons.map(x=>x.pressed), nowV=PADN.map((_,i)=>Bm(i).pressed), now=rm?nowV:nowR, prev=rm?(PAD.prevV||[]):PAD.prev, edge=i=>now[i]&&!prev[i];
  if(nowR.some(Boolean)||PAD.lx||PAD.ly||PAD.rx||PAD.ry) setInput('pad');
  if(state==='play'&&!wheel.open){ if(SETT.inv&&(P.aiming||P.dbAim)) PAD.ry=-PAD.ry; if(P.mode==='foot'&&SETT.psens){ PAD.rx*=SETT.psens; PAD.ry*=SETT.psens; } } // Settings → Controls
  { const sc=$(({start:'start',pause:'pause',saves:'savem',acct:'acctm',net:'netm',binds:'bindm'})[state]||'_'); if(sc&&PAD.ry) sc.scrollTop+=PAD.ry*18; } // right stick scrolls a full-screen card
  if(state==='start'||state==='pause'){ scrStick(state,PAD.ly); // d-pad / stick picks a button, A presses it
    if(edge(12)) scrMove(state,0,-1); else if(edge(13)) scrMove(state,0,1); else if(edge(14)) scrMove(state,-1,0); else if(edge(15)) scrMove(state,1,0); else if(edge(0)) scrPick(state);
    else if(edge(9)) actPause(); else if(state==='pause'&&edge(1)) setPause(false);
    else if(state==='pause'&&edge(2)) openDev(); else if(state==='pause'&&edge(3)) openMap(); else if(state==='pause'&&edge(8)) newGamePress(); } // pause screen: B back to the game · X dev menu · Y map · View twice: new game
  else if(state==='saves') svPad(edge,PAD.ly);
  else if(state==='set') setPad(edge,PAD.lx,PAD.ly);
  else if(state==='acct') acPad(edge);
  else if(state==='net') netPad(edge,PAD.ly);
  else if(state==='binds') bdPad(edge,PAD.ly);
  else if(state==='cm'){ if(typeof cmPad==='function') cmPad(edge,PAD.lx,PAD.ly,PAD.ry); } // usernames, ideas board, leaderboards, dashboard (50-community.js)
  else if(state==='menu') menuPad(edge,PAD.ly);
  else if(state==='map') mapPad(edge);
  else if(state==='dev'){
    if(edge(12)) devNav(-1); if(edge(13)) devNav(1); if(edge(0)) devAct(); else if(edge(1)||edge(9)) closeDev();
    if(DEVI[devSel].amt&&(edge(14)||edge(15))){ damtStep(edge(15)?1:-1); renderDev(); }
    if(Math.abs(PAD.ly)>.6){ if(!PAD.nav){ PAD.nav=true; devNav(PAD.ly>0?1:-1); } } else PAD.nav=false;
  }
  else if(CUT.on){ if(edge(0)||edge(3)||edge(9)) skipCut(); }
  else if(phonePad(edge)){} // phone open: d-pad and face buttons belong to it
  else {
    if(edge(3)) actUse();                  // Y: get in / out
    if(edge(1)) actPunch();                // B: punch
    if(edge(2)) jcPress();                 // X: jump, vault, climb (js/54-jump-climb.js)
    const radioPad=P.mode==='car'&&!P.dbAim; // in a car, the d-pad tunes the radio (hold LB to aim, then it picks weapons)
    if(edge(14)){ if(radioPad) radioStep(-1); else actCycle(-1); }   // d-pad left: previous weapon / station
    if(edge(15)){ if(radioPad) radioStep(1); else actCycle(1); }     // d-pad right: next weapon / station
    if(edge(5)&&P.mode==='foot') actCycle(1);                         // RB on foot: next weapon (in a car RB shoots)
    if(edge(8)||edge(11)) actCam();        // View (or a second button set for it in Controls): far camera
    if(edge(10)) actHorn();                // left-stick click: horn
    if(edge(12)){ if(P.scoped) scopeZoom(1/1.5); else openPhone(); }  // d-pad up: phone (sniper scope: zoom in)
    if(edge(13)){ if(P.scoped) scopeZoom(1.5); else openMap(); }      // d-pad down: the map (sniper scope: zoom out)
    if(edge(9)) actPause();                // Menu: pause
  }
  PAD.prev=nowR; PAD.prevV=nowV;
}
// ---- weapon wheel: hold LB (controller) or Tab (keyboard); point with a stick or the mouse; release to equip ----
const wheel={open:false,sel:0}, mouse={x:0,y:0,has:false};
addEventListener('mousemove',e=>{ mouse.x=e.clientX; mouse.y=e.clientY; mouse.has=true; });
const WICON={
  fists:'<path d="M16 20h20a6 6 0 0 1 0 12H18a4 4 0 0 1-4-4v-5a3 3 0 0 1 2-3z M18 20v-4a3 3 0 0 1 6 0v4 M24 20v-5a3 3 0 0 1 6 0v5 M30 20v-4a3 3 0 0 1 6 0v4" fill="none" stroke="#f6efe2" stroke-width="2.4" stroke-linejoin="round"/>',
  pistol:'<path d="M8 8h36v8H22l-2 14h-9l2-14H8z" fill="#f6efe2"/>',
  smg:'<path d="M4 8h44v7H34v6h-6l-2 9h-7l2-9h-6v-6H4z M30 15h4v13h-4z" fill="#f6efe2"/>',
  shotgun:'<path d="M2 9h40v5H22l-2 3H8l-6 9v-9z M24 14h14v4H24z" fill="#f6efe2"/>',
  rifle:'<path d="M2 11h46v5H31l-2 3h-5l1-3h-6l-3 10H9l3-10H2z M30 16h5v11h-5z M44 8h2v3h-2z" fill="#f6efe2"/>',
  sniper:'<path d="M1 14h50v3H34v3h-6l-2 8h-7l2-8H11l-5 6H2l3-9z M20 7h16v5H20z" fill="#f6efe2"/>',
  launcher:'<path d="M3 10h38v10H29l-2 9h-7l2-9H3z M14 6h13v18H14z" fill="#f6efe2"/>',
  stick:'<path d="M5 4l4-3 30 26h9a2.5 2.5 0 0 1 0 5H35z" fill="#f6efe2"/><path d="M37 27h6v5h-6z M5 4l4-3 3 2.6-4 3z" fill="#9aa0a6"/>',
  revolver:'<path d="M4 9h34v6H4z M17 6h9v12h-9z M12 15h10l-4 15H9z" fill="#f6efe2"/>',
  lmg:'<path d="M2 11h42v6H32v3h-8v-3H16l-2 3H6l1-3H2z M44 13h7v2h-7z M24 20h8v8h-8z M38 17h2l3 11h-2z" fill="#f6efe2"/>',
  dmr:'<path d="M1 14h48v3H34v3h-6l-1 7h-6l1-7H12l-5 6H3l3-9z M19 8h15v4H19z M29 20h5v6h-5z" fill="#f6efe2"/>',
  rpg:'<path d="M2 13h34v6H2z M36 10l13 6-13 6z M14 19h5v9h-5z M24 19h4v6h-4z M10 9h6v4h-6z" fill="#f6efe2"/>'
};
const wheelEl=$('wheel'), wslots=WORDER.map((k,i)=>{ const d=document.createElement('div'); d.className='wslot'; d.style.setProperty('--a',(i*360/WORDER.length)+'deg');
  d.innerHTML=`<svg viewBox="0 0 52 34" aria-hidden="true">${WICON[k]}</svg><b></b><span></span>`; wheelEl.appendChild(d); return d; });
function renderWheel(){
  WORDER.forEach((k,i)=>{ const s=wslots[i], own=!!P.owned[k]; s.classList.toggle('sel',i===wheel.sel); s.classList.toggle('no',!own);
    s.querySelector('b').textContent=WEAPONS[k].name; s.querySelector('span').textContent=melee(k)?(own||k==='fists'?'':'—'):own?P.ammo[k]:'—'; });
  const k=WORDER[wheel.sel], own=!!P.owned[k];
  $('wcn').textContent=WEAPONS[k].name;
  $('wca').textContent=k==='fists'?'Always on you':!own?'Not found yet':melee(k)?'Melee · no ammo':P.ammo[k]+' '+(WEAPONS[k].unit||'rounds');
  $('wch').textContent=inputMode==='pad'?'Point a stick · release LB':'Point the mouse or press 1–9, 0, - or = · release Tab';
  $('wbag').textContent=BAG.where==='held'?'Also carrying: the duffel bag':'';
}
function updateWheel(){
  const want=state==='play'&&P.lock<=0&&((PAD.on&&PAD.lb&&P.mode==='foot')||!!keys.Tab); // in a car, LB aims out the window instead
  if(want&&!wheel.open){ wheel.open=true; wheel.sel=WORDER.indexOf(P.weapon); renderWheel(); wheelEl.hidden=false; blip(420,.06,'sine',.08); return; }
  if(!want&&wheel.open){ wheel.open=false; wheelEl.hidden=true; const k=WORDER[wheel.sel]; if(P.owned[k]&&k!==P.weapon){ setWeapon(k); blip(560,.06,'square',.08); } return; }
  if(!wheel.open) return;
  let x=0,y=0;
  if(PAD.on){ const l=hyp(PAD.lx,PAD.ly), r=hyp(PAD.rx,PAD.ry); if(r>.5&&r>=l){ x=PAD.rx; y=PAD.ry; } else if(l>.5){ x=PAD.lx; y=PAD.ly; } }
  if(!x&&!y&&inputMode==='kb'&&mouse.has){ const dx=mouse.x-innerWidth/2, dy=mouse.y-innerHeight/2; if(hyp(dx,dy)>40){ x=dx; y=dy; } }
  if(x||y){ const n=WORDER.length, i=((Math.round(Math.atan2(x,-y)/(TAU/n))%n)+n)%n; if(i!==wheel.sel){ wheel.sel=i; renderWheel(); blip(760,.03,'sine',.05); } }
}
function rumble(s,w,ms){ if(inputMode!=='pad'||SETT.rumble===false) return; try{ const gp=getPad(), va=gp&&gp.vibrationActuator; if(va&&va.playEffect){ const r=va.playEffect('dual-rumble',{duration:ms,strongMagnitude:Math.min(1,s),weakMagnitude:Math.min(1,w)}); if(r&&r.catch) r.catch(()=>{}); } }catch(e){} }
addEventListener('keyup',e=>{ keys[e.code]=false; });
addEventListener('blur',()=>{ for(const k in keys) keys[k]=false; msRelease(); if(state==='play') setPause(true); });
let dragging=false, lookOff=0;
renderer.domElement.addEventListener('pointerdown',e=>{ if(e.pointerType==='mouse'&&e.button!==1) return; dragging=true; renderer.domElement.setPointerCapture(e.pointerId); }); // hold the middle button and drag to look around (left shoots, right aims)
renderer.domElement.addEventListener('pointerup',()=>{ dragging=false; });
renderer.domElement.addEventListener('pointermove',e=>{ if(!dragging) return; if(P.dbAim) P.dbYaw=angDiff(0,P.dbYaw-e.movementX*.006); else lookOff=clamp(lookOff-e.movementX*.006,-Math.PI,Math.PI); });
// one switch for pausing all sound (pause screen, map, dev menu); soundTick un-holds it if play resumes by any other path
let audioHeld=false;
function holdAudio(on){ audioHeld=!!on; if(AC){ on?AC.suspend():AC.resume(); } if(window.HSAudio) try{ on?HSAudio.suspend():HSAudio.resume(); }catch(e){} }
function setPause(on){ if(on) msRelease(); state=on?'pause':'play'; $('pause').hidden=!on; holdAudio(on); if(on){ closePhone(); $('pause').scrollTop=0; misButtons(); SCR.pause=0; scrHL('pause'); netPauseSB(); pauseInfo(); } newDisarm(); }
// ---- Restart mission / Quit mission: on the pause screen while you're on a job (and only then) ----
// Each mission module answers the 'mission' hook with {name, restart(), quit()}; either one can be missing.
function misNow(){ const m=modAny('mission'); if(m) return m; if(ONL.on||M.phase>3||(M.phase===0&&!STORY.bs)) return null;
  return {name:'Back Seat',restart(){ const r=STORY.bs; smFree(); clearStars(); resetMission(); P.hp=100; camA=P.h; if(!r) SV.loaded=false; banner('Back Seat','From the top. The duffel is in your car on Front St.','gold'); },quit:STORY.bs?()=>bsQuit():null}; }
function misButtons(){ const m=misNow(), r=$('rstbtn'), q=$('quitbtn'); r.hidden=!(m&&m.restart); q.hidden=!(m&&m.quit); $('pgMis').hidden=r.hidden&&q.hidden;
  if(m){ r.textContent='Restart mission'; q.textContent=(m.quitName||'Quit mission'); r.title=q.title=m.name; } }
$('rstbtn').addEventListener('click',()=>{ const m=misNow(); setPause(false); if(m&&m.restart&&P.lock<=0&&(!CUT.on||ST.m)) fadeThen(()=>{ const n=misNow(); if(n&&n.restart) n.restart(); },1); });
$('quitbtn').addEventListener('click',()=>{ const m=misNow(); setPause(false); if(m&&m.quit&&P.lock<=0&&(!CUT.on||ST.m)) m.quit(); });
// ---- New game: wipe the story save and start again from the title screen and the opening scene ----
// The pause-screen button asks once to be sure (press View or click twice). Money and guns are never saved, so a reload resets them;
// settings, dev-menu switches and stunt jumps found are kept.
const P0={cash:P.cash,hp:P.hp,weapon:P.weapon,owned:JSON.parse(JSON.stringify(P.owned||{})),ammo:JSON.parse(JSON.stringify(P.ammo||{})),armor:P.armor||0};
let newArm=-1e9, newTO=0;
function newDisarm(){ newArm=-1e9; clearTimeout(newTO); const b=$('newbtn'); if(b) b.textContent='New game'; }
function newGamePress(){
  if(netOn()||ONL.on){ toast('Leave online play first (Online on the pause screen).','red'); return; }
  if(performance.now()-newArm<4000){ newGame(); return; }
  newArm=performance.now(); $('newbtn').textContent=inputMode==='pad'?'Sure? Press again':'Sure? Click again';
  clearTimeout(newTO); newTO=setTimeout(newDisarm,4000); }
function newGame(){
  if(netOn()||ONL.on){ toast('Leave online play first (Online on the pause screen).','red'); return; }
  try{ sessionStorage.setItem('heatsix-boot','new'); }catch(e){} STORY.bs=0; STORY.done=0; STORY.ids={}; STORY.f={}; // the title screen comes back with New game picked
  try{ location.reload(); }catch(e){}
  setTimeout(()=>{ // still here: this page wasn't allowed to reload itself, so start over in place
    svResetWorld(); SV.loaded=false; SV.play=0;
    P.cash=P0.cash; if(typeof HUDQ!=="undefined") HUDQ.cash=null; P.hp=P0.hp; P.armor=P0.armor; P.owned=JSON.parse(JSON.stringify(P0.owned)); P.ammo=JSON.parse(JSON.stringify(P0.ammo)); setWeapon(P0.weapon);
    closePhone(); if(state==='pause') setPause(false); camA=P.h; introCut(); },2500);
}
$('newbtn').addEventListener('click',newGamePress);

// ================= save slots =================
// Ten slots plus an autosave (slot 0, written after every mission you pass), kept in this browser under 'heatsix-saves'.
// A save holds story progress, money, health, armour, guns and ammo, where you stood and the time of day.
// Loading on the title screen applies the save to the fresh city. Loading mid-game reloads the page first (a clean city),
// and the title screen then offers Continue for that slot.
const SVKEY='heatsix-saves', SVN=11;
const SV={list:Array(SVN).fill(null),play:0,loaded:false,cont:null,boot:null,autoPending:false,mode:'',from:'start',sel:0,rows:[],arm:-1,navT:0};
try{ const a=JSON.parse(localStorage.getItem(SVKEY)||'[]'); if(Array.isArray(a)) for(let i=0;i<SVN;i++) SV.list[i]=a[i]&&a[i].v?a[i]:null; }catch(e){}
const ACT={from:'start',step:'email',busy:false,pushT:0}; // online saves (sign-in screen state), see "online saves" below
try{ SV.boot=sessionStorage.getItem('heatsix-boot'); sessionStorage.removeItem('heatsix-boot'); }catch(e){}
function svWriteLocal(){ try{ localStorage.setItem(SVKEY,JSON.stringify(SV.list)); return true; }catch(e){ return false; } }
function svWrite(){ const ok=svWriteLocal(); cloudPushSoon(); return ok; } // this browser first, then the player's account if they're signed in
function svWhere(x,z){ try{ return streetName(x,z)||'Toronto'; }catch(e){ return 'Toronto'; } }
// older builds kept only story progress, under 'heatsix-story': turn that into an autosave once
try{ const o=JSON.parse(localStorage.getItem('heatsix-story')||'null');
  if(o&&o.bs&&!SV.list.some(Boolean)){ const done=clamp(o.done|0,0,3), J=SJ[done<3?done:0];
    SV.list[0]={v:1,t:Date.now(),play:0,story:{bs:1,done},cash:P0.cash,hp:100,armor:0,owned:{fists:true},ammo:JSON.parse(JSON.stringify(P0.ammo)),weapon:'fists',pos:{x:J.start.x,z:J.start.z,h:J.start.h},clock:{h:CLOCK.h},where:svWhere(J.start.x,J.start.z)}; svWriteLocal(); }
  localStorage.removeItem('heatsix-story'); }catch(e){}
function svSpot(){ // where a save puts you: right here if you're on foot at street level, else somewhere sensible
  if(P.mode==='foot'&&!P.zone&&!P.wet&&!P.fly&&!(P.yo<-1)&&!(P.yo>3)) return {x:P.x,z:P.z,h:P.h};
  if(P.mode==='car'&&P.car&&!P.car.s.custom&&!(P.yo<-1)) return {x:P.car.pos.x,z:P.car.pos.z,h:P.car.h};
  const J=SJ[STORY.bs&&STORY.done<3?STORY.done:0]; return STORY.bs?{x:J.start.x,z:J.start.z,h:J.start.h}:{x:START.x,z:START.z,h:START.h}; }
function svSnap(){ const pos=svSpot(); let cash=P.cash; for(const b of SPT.bets) if(b.st==='open') cash+=b.stake; // open bets are refunded into the save
  return {v:1,t:Date.now(),play:Math.round(SV.play),story:{bs:STORY.bs,done:STORY.done,ids:Object.assign({},STORY.ids),f:Object.assign({},STORY.f)},cash:Math.round(cash*100)/100,hp:Math.max(1,Math.round(P.hp)),armor:Math.round(P.armor||0),
    owned:Object.assign({},P.owned),ammo:Object.assign({},P.ammo),weapon:P.weapon,pos:{x:+pos.x.toFixed(2),z:+pos.z.toFixed(2),h:+(+pos.h||0).toFixed(3)},clock:{h:CLOCK.h},where:svWhere(pos.x,pos.z)}; }
function applySave(S){
  STORY.bs=S.story&&S.story.bs?1:0; STORY.done=STORY.bs?clamp(S.story.done|0,0,3):0;
  STORY.ids=STORY.bs&&S.story.ids&&typeof S.story.ids==='object'?Object.assign({},S.story.ids):{}; STORY.f=STORY.bs&&S.story.f&&typeof S.story.f==='object'?Object.assign({},S.story.f):{}; // (saves from before the long story simply carry on into it)
  stPerks();
  if(STORY.bs){ M.phase=4; BAG.where='locker'; }
  P.cash=Math.max(0,+S.cash||0); if(typeof HUDQ!=="undefined") HUDQ.cash=null; /* a loaded save: no "+$" for the difference */ P.hp=clamp(+S.hp||100,1,100); P.armor=clamp(+S.armor||0,0,100);
  P.owned=Object.assign({fists:true},S.owned||{}); P.ammo=Object.assign(JSON.parse(JSON.stringify(P0.ammo)),S.ammo||{});
  setWeapon(P.owned[S.weapon]?S.weapon:'fists');
  if(S.clock&&isFinite(S.clock.h)) CLOCK.h=S.clock.h;
  if(S.pos&&isFinite(S.pos.x)&&isFinite(S.pos.z)){ P.x=S.pos.x; P.z=S.pos.z; P.h=+S.pos.h||0; resolve(P,.55); }
  camA=P.h; SV.play=+S.play||0; SV.loaded=true; SM.offered=-1; SM.armed=-1; }
function svResetWorld(){ stQuit(true); smAbort(); SM.armed=-1; SM.offered=-1; WPT.p=null; clearStars(); resetMission(); closePhone(); }
const svName=k=>k?'Slot '+k:'Autosave';
// how much of the story is done: n of the of missions (Back Seat, the three that follow it, and the main story), and p, the percentage
function svPct(S){ const s=S&&S.story||{}, I=s.ids||{}, all=stMain(), of=4+all.length, n=s.bs?Math.min(of,1+(s.done|0)+all.filter(m=>I[m.id]).length):0; return {n,of,p:Math.floor(100*n/of)}; }
function svProg(S){ const q=svPct(S); return !q.n?'Back Seat · 0% done':q.n>=q.of?'Story complete · 100%':`${q.p}% done · ${q.n} of ${q.of} missions`; }
function svDate(t){ try{ return new Date(t).toLocaleString('en-CA',{month:'short',day:'numeric',hour:'numeric',minute:'2-digit'}); }catch(e){ return ''; } }
function svPlay(s){ s=s|0; const h=Math.floor(s/3600), m=Math.floor(s/60)%60; return h?h+' h '+m+' min':m+' min'; }
function svNewest(){ let b=-1; SV.list.forEach((S,i)=>{ if(S&&(b<0||S.t>SV.list[b].t)) b=i; }); return b<0?null:b; }
function saveBlock(){ // why you can't save right now ('' when you can)
  if(CUT.on) return "You can't save during a cutscene.";
  if(WA.stars>0) return "You can't save while you're wanted. Lose the cops first.";
  if(storyBusy()) return 'Finish '+storyBusyName()+' first, or quit it from the pause screen.';
  if(M.phase>0&&M.phase<4) return 'Finish Back Seat first.';
  if(P.lock>0) return "You can't save right now.";
  if(P.mode==='ride') return 'Get off first, then save.';
  if(P.mode==='car') return 'Get out of the vehicle first, then save.';
  if(P.fly) return 'Land first, then save.';
  if(P.zone) return 'Come back down to the street first.';
  if(P.wet) return 'Get out of the water first.';
  if(P.yo<-1) return 'Go back up to the street first.';
  return ''; }

// ---- the title screen and the pause screen: d-pad / arrow keys move between buttons, A / Enter presses one ----
const SCR={start:0,pause:0,navT:0};
// one line under the menu that says what the picked button does
const MTIP={ play:()=>$('play').textContent==='Hit the streets'?'Start the story.':'Carry on where you left off.', newgame:'Start the story over. Your old saves stay in their slots.', loadgame:'Pick one of your saved games.',
  netbtn1:'Your own online character. Heists, businesses, car exports, races and fights with friends.', setbtn1:()=>gfxLine()+' Screen, sound, controls and the rest are in here too.', acctbtn:'Sign in with your email to keep your saves online and play on any computer.',
  resume:'Take a breath. The cops will wait. (They won’t.)', rstbtn:'Try this job again from the start.', quitbtn:'Drop this job and go back to the city.', mapbtn:'The whole city, your waypoint and everything worth driving to.', netbtn:'Play with friends, with your own online character.',
  savebtn:'Ten slots. The autosave does its own thing after every mission.', loadbtn:'Go back to an earlier save.', newbtn:'Start the story over from the first scene.', setbtn:()=>gfxLine()+' Screen, sound, controls and the rest are in here too.', devbtn:'Cheats: cars, guns, money, weather, teleports.' };
const gfxLine=()=>GFXP[GFX.preset]?`Graphics: ${GFXP[GFX.preset].lb}${GFX.auto?', picked for this computer':''}.`:'Graphics: your own mix.';
function menuTip(id){ const el=$(id==='start'?'stTip':id==='pause'?'pzTip':'_'); if(!el) return; const b=scrBtns(id)[SCR[id]], t=b&&MTIP[b.id]; el.textContent=(typeof t==='function'?t():t)||' '; }
function scrBtns(id){ return [...$(id).querySelectorAll('button.play')].filter(b=>!b.hidden&&!b.disabled); }
function scrHL(id){ const B=scrBtns(id); if(!B.length) return; SCR[id]=clamp(SCR[id],0,B.length-1); B.forEach((b,i)=>b.classList.toggle('sel',i===SCR[id]));
  const b=B[SCR[id]]; if(b&&b.scrollIntoView&&!$(id).hidden) b.scrollIntoView({block:'nearest'}); menuTip(id); } // short windows: keep the picked button on screen
function scrNav(id,d){ const B=scrBtns(id); if(!B.length) return; SCR[id]=(SCR[id]+d+B.length)%B.length; scrHL(id); blip(700,.03,'sine',.05); }
// up / down / left / right on the title and pause screens, where buttons sit side by side: the nearest one that way
function scrMove(id,dx,dy){ const B=scrBtns(id), c=B[SCR[id]]; if(!c) return scrNav(id,dx+dy>0?1:-1); const R=B.map(b=>{ const r=b.getBoundingClientRect(); return {x:r.left+r.width/2,y:r.top+r.height/2,l:r.left,r:r.right}; }), a=R[SCR[id]]; let bi=-1, bd=1e9;
  R.forEach((r,i)=>{ if(i===SCR[id]) return; const ox=r.x-a.x, oy=r.y-a.y; if(dx){ if(Math.abs(oy)>8||ox*dx<=0) return; const d=Math.abs(ox); if(d<bd){ bd=d; bi=i; } } else { if(oy*dy<=8) return; const d=Math.abs(oy)*10+Math.max(0,r.l-a.x,a.x-r.r)+Math.abs(r.l-a.l)*.01; if(d<bd){ bd=d; bi=i; } } });
  if(bi<0){ if(dx) return; bi=dy>0?0:B.length-1; } SCR[id]=bi; scrHL(id); blip(700,.03,'sine',.05); }
function scrPick(id){ const B=scrBtns(id), b=B[SCR[id]]||B[0]; if(b) b.click(); }
function scrStick(id,ly){ SCR.navT-=1/60; if(Math.abs(ly)>.55){ if(SCR.navT<=0){ scrNav(id,ly>0?1:-1); SCR.navT=.22; } } else SCR.navT=0; }
for(const id of ['start','pause']) $(id).addEventListener('mouseover',e=>{ const b=e.target.closest('button.play'); if(!b) return; const i=scrBtns(id).indexOf(b); if(i>=0&&i!==SCR[id]){ SCR[id]=i; scrHL(id); } });
function titleReady(){ const has=SV.list.some(Boolean);
  let k=null; if(SV.boot&&/^load:\d+$/.test(SV.boot)&&SV.list[+SV.boot.slice(5)]) k=+SV.boot.slice(5);
  if(k==null) k=svNewest(); SV.cont=k;
  $('play').textContent=has?'Continue':'Hit the streets'; $('newgame').hidden=!has; $('loadgame').hidden=!has;
  $('stSaves').hidden=$('newgame').hidden; $('intro').hidden=has||ONL.on;
  const ci=$('contInfo'); ci.hidden=!has; if(has){ const S=SV.list[k]; ci.textContent=svName(k)+' · '+svProg(S)+' · '+(S.where||'Toronto')+' · '+money(+S.cash||0); }
  if(ONL.on){ $('play').textContent='Play online'; $('newgame').hidden=$('loadgame').hidden=$('stSaves').hidden=ci.hidden=true; } // (the story's buttons would mix up the two characters)
  SCR.start=has&&SV.boot==='new'?1:0; scrHL('start'); }
function titleContinue(){ if(state!=='start'||$('play').disabled) return; if(!ONL.on&&SV.cont!=null&&SV.list[SV.cont]) applySave(SV.list[SV.cont]); startGame(); }

// ---- the save / load list ----
function svMsg(t,bad){ const m=$('svMsg'); m.textContent=t||''; m.classList.toggle('svbad',!!bad); }
function openSaves(mode,from){ if(state!==from) return; SV.mode=mode; SV.from=from; SV.arm=-1;
  SV.rows=[]; for(let k=mode==='load'?0:1;k<SVN;k++) if(k||SV.list[0]) SV.rows.push(k);
  if(mode==='load') SV.sel=Math.max(0,SV.rows.indexOf(svNewest())); else SV.sel=Math.max(0,SV.rows.findIndex(k=>!SV.list[k]));
  state='saves'; $(from).hidden=true; $('savem').hidden=false; $('svT').textContent=mode==='save'?'Save game':'Load game';
  $('svH').textContent=(inputMode==='pad'?'D-pad to pick, A to choose, B to go back.':'Arrow keys to pick, Enter to choose, Esc to go back. Or just click.')+(mode==='save'?' The autosave updates by itself after every mission you pass.':'');
  const bad=mode==='save'?saveBlock():''; svMsg(bad,!!bad); svRender(); svHL(); }
function svRender(){ const L=$('svL'); L.innerHTML='';
  SV.rows.forEach((k,i)=>{ const S=SV.list[k], b=document.createElement('button');
    b.className='dv'+(i===SV.sel?' sel':'')+(SV.mode==='load'&&!S?' off':''); b.tabIndex=-1; b.dataset.i=i;
    const sp=document.createElement('span'); sp.textContent=svName(k);
    const sm=document.createElement('small'); sm.textContent=S?svProg(S)+' · '+(S.where||'Toronto')+' · '+svDate(S.t)+' · played '+svPlay(S.play):'Empty'; sp.appendChild(sm);
    const rt=document.createElement('b'); rt.textContent=S?money(+S.cash||0):''; b.append(sp,rt); L.appendChild(b); }); }
function svHL(){ [...$('svL').children].forEach((b,i)=>b.classList.toggle('sel',i===SV.sel)); const b=$('svL').children[SV.sel]; if(b&&b.scrollIntoView) b.scrollIntoView({block:'nearest'}); }
function svNav(d){ const n=SV.rows.length; if(!n) return; SV.sel=(SV.sel+d+n)%n; SV.arm=-1; svHL(); const bad=SV.mode==='save'?saveBlock():''; svMsg(bad,!!bad); blip(700,.03,'sine',.05); }
function svPick(){ const k=SV.rows[SV.sel]; if(k==null) return; const S=SV.list[k], again=inputMode==='pad'?'Press A again':'Press Enter or click again';
  if(SV.mode==='save'){ const bad=saveBlock(); if(bad){ svMsg(bad,true); blip(220,.12,'square',.08); return; }
    if(S&&SV.arm!==k){ SV.arm=k; svMsg(svName(k)+' already has a save. '+again+' to save over it.'); return; }
    SV.list[k]=svSnap(); SV.arm=-1; const ok=svWrite(); svRender();
    if(ok){ svMsg('Saved to '+svName(k)+'.'); chime(); } else svMsg("Couldn't save: this browser is blocking storage.",true); return; }
  if(!S){ svMsg('That slot is empty.',true); blip(220,.12,'square',.08); return; }
  if(ONL.on){ svMsg('Go back to story mode first (Online, then Back to story mode). Your online character has its own save.',true); return; }
  if(SV.from==='start'){ applySave(S); svClose(); startGame(); return; }
  if(netOn()){ svMsg('Leave the online game first (Online on the pause screen). Loading restarts the page.',true); return; }
  if(SV.arm!==k){ SV.arm=k; svMsg('Load '+svName(k)+'? Anything since you last saved will be lost. '+again+'.'); return; }
  svLoadNow(k); }
function svClose(){ if(state!=='saves') return; $('savem').hidden=true; state=SV.from; $(SV.from).hidden=false; scrHL(SV.from); }
function svLoadNow(k){ svMsg('Loading…');
  try{ sessionStorage.setItem('heatsix-boot','load:'+k); }catch(e){}
  try{ location.reload(); }catch(e){}
  setTimeout(()=>{ // this page couldn't reload itself: load in place
    svResetWorld(); applySave(SV.list[k]); svClose(); if(state==='pause') setPause(false);
    if(!modAny('skipIntro')) banner('Back Seat','Picking up where you saved. The duffel is in your car on Front St.','gold'); },2500); }
function svKey(e){ const c=e.code; if(c==='ArrowUp'||c==='KeyW') svNav(-1); else if(c==='ArrowDown'||c==='KeyS') svNav(1);
  else if(c==='Enter'||c==='NumpadEnter'||c==='Space'||c==='KeyE') svPick(); else if(c==='Escape'||c==='Backspace'||c==='KeyP') svClose(); }
function svPad(edge,ly){ if(edge(12)) svNav(-1); if(edge(13)) svNav(1); if(edge(0)) svPick(); else if(edge(1)||edge(9)) svClose();
  SV.navT-=1/60; if(Math.abs(ly)>.55){ if(SV.navT<=0){ svNav(ly>0?1:-1); SV.navT=.2; } } else SV.navT=0; }
$('svL').addEventListener('click',e=>{ const b=e.target.closest('.dv'); if(!b) return; SV.sel=+b.dataset.i; svHL(); svPick(); });
$('svL').addEventListener('mousemove',e=>{ const b=e.target.closest('.dv'); if(b&&+b.dataset.i!==SV.sel){ SV.sel=+b.dataset.i; svHL(); } });
mod({ update(dt){ if(!(typeof cmAfk==='function'&&cmAfk())) SV.play+=dt; // play time, and the autosave after a mission pass (once the cutscene is over and nobody's chasing you)
  if(SV.autoPending) SV.autoT=(SV.autoT||0)+dt; else SV.autoT=0;
  // (it used to wait for no stars and no job, so going straight from one mission into the next while wanted could leave the autosave missions behind)
  if(SV.autoPending&&!ONL.on&&!CUT.on&&P.lock<=0&&((WA.stars===0&&!storyBusy())||SV.autoT>6)){ SV.autoPending=false; SV.autoT=0; SV.list[0]=svSnap(); if(svWrite()) toast('Autosaved','green'); } } });
// closing the tab or switching away with an autosave still to do: do it now
function svAutoNow(){ if(!SV.autoPending||ONL.on) return; SV.autoPending=false; SV.autoT=0; try{ SV.list[0]=svSnap(); svWrite(); }catch(e){} }
addEventListener('pagehide',svAutoNow); document.addEventListener('visibilitychange',()=>{ if(document.hidden) svAutoNow(); });

// ================= display: fullscreen and screen edges =================
// Screen edges pull the HUD, menus, map and phone in from the sides (like a console's "adjust screen area"), for TVs and
// windows that cut the edges off. They're saved with the other settings. Both are in Settings → Screen (37-settings-menus.js).
const DSP={navT:0,cal:false,old:[0,0]};
function applyEdges(){ const r=document.documentElement.style; r.setProperty('--sx',(+SETT.sx||0)+'vw'); r.setProperty('--sy',(+SETT.sy||0)+'vh'); }
applyEdges();
const edgesLabel=()=>(+SETT.sx||+SETT.sy)?`in ${+SETT.sx||0}% from the sides · ${+SETT.sy||0}% from top and bottom`:'Full screen (no gap)';
const FSNO="Your browser blocked fullscreen here. Click Fullscreen with the mouse or pick it with Enter (browsers don't allow it from a controller button), or press F11.";
function fsOn(){ return !!(document.fullscreenElement||document.webkitFullscreenElement); }
function fsToggle(){ try{
    if(fsOn()){ (document.exitFullscreen||document.webkitExitFullscreen).call(document); return ''; }
    const el=document.documentElement, f=el.requestFullscreen||el.webkitRequestFullscreen; if(!f) return 'This browser has no fullscreen button. Press F11 instead.';
    const pr=f.call(el); if(pr&&pr.then) pr.then(()=>{ if(state==='set') setMsg(escLockable()?'Fullscreen on. To leave it, hold Esc for 2 seconds. A quick tap only closes menus.':'Fullscreen on. Esc leaves it in this browser (Chrome and Edge let you hold Esc instead).'); },()=>setMsg(FSNO,true));
    setTimeout(()=>{ if(!fsOn()&&state==='set') setMsg(FSNO,true); },1500); // some embedded browsers just ignore the request
    return ''; }catch(e){ return FSNO; } }
// In fullscreen, Chrome and Edge can "lock" the Esc key: a tap goes to the game (closing menus, pausing), and leaving
// fullscreen takes holding Esc down (the browser shows its own "Press and hold Esc" notice). Other browsers ignore this.
const escLockable=()=>!!(navigator.keyboard&&navigator.keyboard.lock);
function escLock(on){ if(!escLockable()) return; try{ if(on){ const p=navigator.keyboard.lock(['Escape']); if(p&&p.catch) p.catch(()=>{}); } else navigator.keyboard.unlock(); }catch(e){} }
document.addEventListener('fullscreenchange',()=>{ escLock(fsOn()); if(state==='set') setRender(); });
// the screen-edge check: gold corners mark where the game's edges are; move them until all four are on screen
function openCal(){ DSP.cal=true; DSP.old=[+SETT.sx||0,+SETT.sy||0]; $('safem').hidden=false; calText(); }
function calText(){ const pad=inputMode==='pad';
  $('sfT').innerHTML='<b style="font:24px/1.2 Anton,Impact,sans-serif;letter-spacing:.02em">Screen edges</b><br>Move the gold corners until all four are fully on your screen, just inside the edges.<br>'+
    (pad?'D-pad ◀ narrower · ▶ wider · ▼ shorter · ▲ taller<br>A done · B cancel · Y reset':'Arrow keys ◀ narrower · ▶ wider · ▼ shorter · ▲ taller<br>Enter done · Esc cancel · R reset')+
    '<br><span style="opacity:.7">Now: '+edgesLabel()+'</span><br><button data-a="l">◀</button><button data-a="r">▶</button><button data-a="d">▼</button><button data-a="u">▲</button><button data-a="ok">Done</button><button data-a="no">Cancel</button>'; }
function calAdj(dx,dy){ SETT.sx=clamp(Math.round(((+SETT.sx||0)+dx)*2)/2,0,15); SETT.sy=clamp(Math.round(((+SETT.sy||0)+dy)*2)/2,0,15); applyEdges(); calText(); blip(700,.03,'sine',.05); }
function calDone(keep){ if(keep) saveSett(); else { SETT.sx=DSP.old[0]; SETT.sy=DSP.old[1]; applyEdges(); } DSP.cal=false; $('safem').hidden=true; setRender(); setMsg(keep?'Screen edges saved.':''); }
function calReset(){ SETT.sx=0; SETT.sy=0; applyEdges(); calText(); }
$('sfT').addEventListener('click',e=>{ const a=e.target.closest('button')?.dataset.a; if(!a) return;
  if(a==='l') calAdj(.5,0); else if(a==='r') calAdj(-.5,0); else if(a==='d') calAdj(0,.5); else if(a==='u') calAdj(0,-.5); else calDone(a==='ok'); });
function calKey(c){ if(c==='ArrowLeft') calAdj(.5,0); else if(c==='ArrowRight') calAdj(-.5,0); else if(c==='ArrowDown') calAdj(0,.5); else if(c==='ArrowUp') calAdj(0,-.5);
    else if(c==='Enter'||c==='NumpadEnter'||c==='Space') calDone(true); else if(c==='Escape'||c==='Backspace') calDone(false); else if(c==='KeyR') calReset(); }
function calPad(edge,lx,ly){ if(edge(14)) calAdj(.5,0); if(edge(15)) calAdj(-.5,0); if(edge(13)) calAdj(0,.5); if(edge(12)) calAdj(0,-.5);
    DSP.navT-=1/60; const ax=Math.abs(lx)>.55?Math.sign(lx):0, ay=Math.abs(ly)>.55?Math.sign(ly):0; // hold the stick to keep moving
    if(ax||ay){ if(DSP.navT<=0){ calAdj(-ax*.5,ay*.5); DSP.navT=.12; } } else DSP.navT=0;
    if(edge(0)) calDone(true); else if(edge(1)) calDone(false); else if(edge(3)) calReset(); }

// ================= online saves: sign in with an email code; cloud.js (window.HSCloud) talks to Appwrite =================
// Signed in, every save also goes to the player's account, and signing in on another computer brings the slots along
// (newest save wins, slot by slot). Signed out, saves stay in this browser as before.
const HSC=()=>window.HSCloud||null;
function acMsg(t,bad){ const m=$('acMsg'); m.textContent=t||''; m.classList.toggle('svbad',!!bad); }
function acRender(){ const C=HSC(), u=C&&C.user(); const s=ACT.step=u?'in':ACT.step==='in'?'email':ACT.step;
  $('acEmail').hidden=s!=='email'; $('acCode').hidden=s!=='code';
  $('acH').textContent=s==='in'?'Signed in as '+u.email+'. Your save slots are kept online: sign in on any computer to pick up where you left off.'
    :s==='code'?'We emailed a 6-digit code to '+C.sentTo()+'. Type it here. It can take a minute, so check your spam folder too.'
    :"Type your email and we'll send you a 6-digit code. No password needed. Once you're in, your save slots follow you to any computer.";
  $('acGo').textContent=s==='in'?'Sync saves now':s==='code'?'Sign in':'Email me a code';
  $('acAlt').hidden=s==='email'; $('acAlt').textContent=s==='in'?'Sign out':'Use a different email';
  $('acGo').disabled=ACT.busy; scrHL('acctm'); }
function acTitle(){ const C=HSC(), u=C&&C.user(); $('acctbtn').textContent=u?'Online saves':'Sign in';
  MTIP.acctbtn=u?'Signed in as '+u.email+'. Your saves are online.':'Sign in with your email to keep your saves online and play on any computer.'; menuTip('start'); }
function openAcct(from){ if(state!==from) return; ACT.from=from; state='acct'; $(from).hidden=true; $('acctm').hidden=false; SCR.acctm=0; acMsg(''); acRender();
  if(!HSC()) acMsg("Online saves aren't available here. They work on the Heat Six website: thereal2025.github.io/heat-six",true);
  const f=ACT.step==='code'?$('acCode'):$('acEmail'); if(!f.hidden) setTimeout(()=>f.focus(),50); }
function acClose(){ if(state!=='acct') return; const a=document.activeElement; if(a&&a.blur) a.blur(); $('acctm').hidden=true; state=ACT.from; $(ACT.from).hidden=false; acTitle(); scrHL(ACT.from);
  if(ACT.back==='net'){ ACT.back=''; openNet(ACT.from); } }
// right after signing in: bring the online character over as well (or send this browser's, if that one is further along)
async function acOnline(){ try{ if(!ONL.on) ONL.op=opLocal(); if(await onlCloud()&&!ONL.on) opStore(OPKEY,ONL.op); }catch(e){} }
async function cloudSync(quiet){ const C=HSC(); if(!C||!C.user()) return false;
  const m=await C.sync(SV.list.slice()); for(let i=0;i<SVN;i++) SV.list[i]=m[i]&&m[i].v?m[i]:null; svWriteLocal();
  if(state==='start'||(state==='acct'&&ACT.from==='start')) titleReady();
  if(!quiet&&state==='acct'){ const n=SV.list.filter(Boolean).length; acMsg('Your saves are synced: '+n+' saved game'+(n===1?'':'s')+' online.'); }
  return true; }
function cloudPushSoon(){ const C=HSC(); if(!C||!C.user()) return; clearTimeout(ACT.pushT);
  ACT.pushT=setTimeout(()=>{ C.sync(SV.list.slice()).then(m=>{ for(let i=0;i<SVN;i++) SV.list[i]=m[i]&&m[i].v?m[i]:null; svWriteLocal(); },
    ()=>{ if(state==='play'||state==='pause'||state==='saves') toast("Saved on this computer, but couldn't reach your online saves",'red'); }); },600); }
async function acGo(){ const C=HSC(); if(ACT.busy||!C) return; const s=ACT.step; ACT.busy=true; acRender();
  try{
    if(s==='email'){ const em=$('acEmail').value.trim(); if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em)){ acMsg("That doesn't look like an email address.",true); return; }
      acMsg('Sending your code…'); await C.sendCode(em); ACT.step='code'; $('acCode').value=''; acMsg(''); acRender(); setTimeout(()=>$('acCode').focus(),50); }
    else if(s==='code'){ const c=$('acCode').value.replace(/\D/g,''); if(c.length!==6){ acMsg('The code is 6 digits.',true); return; }
      acMsg('Checking…'); await C.verify(c); ACT.step='in'; acRender(); acMsg('Signed in. Syncing your saves…'); await acOnline(); await cloudSync(); }
    else { acMsg('Syncing…'); await acOnline(); await cloudSync(); }
  }catch(e){ acMsg(C.why(e),true); }
  finally{ ACT.busy=false; acRender(); } }
$('acGo').addEventListener('click',acGo);
$('acBack').addEventListener('click',acClose);
$('acAlt').addEventListener('click',async()=>{ const C=HSC(); if(ACT.busy||!C) return;
  if(ACT.step==='in'){ ACT.busy=true; acRender(); await C.signOut(); ACT.busy=false; ACT.step='email'; acRender(); acTitle(); acMsg('Signed out. Your saves are still on this computer too.'); }
  else { ACT.step='email'; acMsg(''); acRender(); setTimeout(()=>$('acEmail').focus(),50); } });
$('acctbtn').addEventListener('click',()=>openAcct('start'));

$('acctm').addEventListener('mouseover',e=>{ const b=e.target.closest('button.play'); if(!b) return; const i=scrBtns('acctm').indexOf(b); if(i>=0&&i!==SCR.acctm){ SCR.acctm=i; scrHL('acctm'); } });
function acPad(edge){ if(edge(12)||edge(14)) scrNav('acctm',-1); else if(edge(13)||edge(15)) scrNav('acctm',1); else if(edge(0)) scrPick('acctm'); else if(edge(1)) acClose(); }
// (still signed in from last time? 19-online-life.js checks, then brings the story saves and the online character up to date)
