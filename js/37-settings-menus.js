// Heat Six · The Settings screen (Graphics, Screen, Sound, Controls, Game) and the info card on the pause screen.
// Open it with Settings on the title or pause screen. The game stays on show next to the list, so every change can be seen as it's made.
// Graphics options themselves are listed in 00-gfx-settings.js; what they do happens in gfxApply (31-gfx-post.js).

// ================= changing a graphics option =================
const GLOOK=new Set(['bright','contrast','sat','tone','fov','fps','smart','showfps','shake']); // these only touch the finished picture
const GNEED=new Set(['tex','model','city','veg','lamps','sky','water','refl','wet']);          // these need the new lighting to show
const GCOST={scale:3,aa:2,light:3,tex:1,model:2,city:2,veg:2,shadow:3,lamps:2,sky:1,water:1,refl:3,wet:1,draw:3,part:2,marks:1,bloom:1,ao:2,blur:1,lens:1,anim:1};
function gfxSet(k,v){ if(!GFXO[k]||!gfxOk(k,v)) return ''; let m=''; GFX[k]=v;
  if(GNEED.has(k)&&v&&!GFX.light){ GFX.light=1; m='Lighting went up to Simple, because this needs it.'; }
  if(GFXKEYS.includes(k)){ GFX.preset=gfxPresetOf(); GFX.auto=false; } else if(k==='fps') GFX.auto=false;
  if(GLOOK.has(k)&&GFX.light&&k!=='smart') { gfxRefresh(); stillDirty(); $('fps').hidden=!GFX.showfps; } else gfxLater();
  gfxSave(); if(k==='draw') saveSett(); return m; }
function gfxPick(n){ gfxSetPreset(n); GFX.auto=false; gfxLater(); gfxSave(); saveSett(); }
function gfxAuto(){ const n=gfxGuess(renderer.getContext()); gfxSetPreset(n); GFX.auto=true; FPS.drops=0; FPS.auto=0; GWA.k=0; GWA.w=2; gfxLater(); gfxSave(); saveSett(); return n; }

// ================= what's on each tab =================
// kinds: {g} a heading · {pre} the quality presets · {o} a graphics option · {c} choices · {s} a slider · {a} a button
const SET={from:'start',tab:0,sel:0,rows:[],arm:-1,navT:0,holdT:0,holdD:0,at:[1,0,0,0,0],drag:null};
const stOO=[[false,'Off'],[true,'On']];
const sv2=(k,v)=>{ SETT[k]=v; saveSett(); };
const grp=n=>Object.keys(GFXO).filter(k=>GFXO[k][0]===n).map(o=>({o}));
const SETTABS=[
  {n:'Graphics',rows:()=>[{g:'Quality'},{pre:1},{t:'Pick for me',a:()=>'This computer looks like '+GFXP[gfxAuto()].lb+'.',d:'Looks at this computer and picks the quality that should run smoothly on it.'},
    {g:'Picture'},...grp('Picture'),{g:'World'},...grp('World'),{g:'Effects'},...grp('Effects'),
    {g:'Start over'},{t:'Reset picture settings',a(){ for(const k of ['bright','contrast','sat','tone','fov','shake']) GFX[k]=GFXDEF[k]; gfxLater(); gfxSave(); return 'Brightness, colour, field of view and camera shake are back to normal.'; },d:'Puts brightness, contrast, colour, field of view and camera shake back to normal.'}]},
  {n:'Screen',rows:()=>[{g:'Window'},
    {t:'Fullscreen',c:stOO,get:()=>fsOn(),set(v){ return v===fsOn()?'':fsToggle(); },d:'Fills the whole screen. Holding Esc leaves it; a quick tap only closes menus.'},
    {t:'Adjust screen edges',a(){ openCal(); return ''; },v:()=>(+SETT.sx||+SETT.sy)?(+SETT.sx||0)+'% · '+(+SETT.sy||0)+'%':'Full',d:'For TVs that cut off the sides. Moves the map, money and menus in from the edges.'},
    {t:'Reset screen edges',a(){ SETT.sx=0; SETT.sy=0; applyEdges(); saveSett(); return 'The game uses the whole screen again.'; },d:'Uses the whole screen again.'},
    {g:'Speed and sharpness'},...grp('Screen')]},
  {n:'Sound',rows:()=>[{g:'Volume'},
    {t:'Sound',c:stOO,get:()=>!muted,set(v){ muted=!v; },d:'Everything on or off. N does the same while you play.'},
    ...[['vol','Master volume',80,'Everything at once.'],['sfx','Effects',90,'Engines, guns, crashes, footsteps.'],['radio','Car radio',70,'Music and hosts in the car.'],['amb','City sounds',75,'Traffic, wind, rain, birds, crowds.'],['ui','Menus and phone',75,'Clicks, beeps and notifications.']]
      .map(([k,t,def,d])=>({t,s:{min:0,max:100,step:5,unit:'%'},get:()=>SETT[k]==null?def:+SETT[k],set(v){ sv2(k,v); applyVolume(); },d})),
    {g:'Talking'},{t:'Character voices',c:stOO,get:()=>SETT.voices!==false,set(v){ sv2('voices',v); if(!v&&window.HSAudio&&HSAudio.say) try{ HSAudio.say('',{}); }catch(e){} },d:'People say their lines out loud (a computer voice).'}]},
  {n:'Controls',rows:()=>[{g:'Buttons'},{t:'Change keys and buttons',a(){ openBinds('set'); return ''; },v:()=>'Open',d:'See every control and pick your own keys, mouse buttons and controller buttons.'},
    {g:'Aiming'},{t:'Mouse sensitivity',s:{min:25,max:300,step:25,unit:'%'},get:()=>Math.round((+SETT.msens||1)*100),set(v){ sv2('msens',v/100); },d:'How fast the aim moves with the mouse.'},
    {t:'Controller sensitivity',s:{min:50,max:200,step:10,unit:'%'},get:()=>Math.round((+SETT.psens||1)*100),set(v){ sv2('psens',v/100); },d:'How fast the right stick turns the camera and the aim on foot.'},
    {t:'Flip up and down',c:stOO,get:()=>!!SETT.inv,set(v){ sv2('inv',v); },d:'Pull back to aim up, like a plane.'},
    {t:'Vibration',c:stOO,get:()=>SETT.rumble!==false,set(v){ sv2('rumble',v); if(v) rumble(.6,.6,220); },d:'The controller shakes with crashes, shots and blasts.'}]},
  {n:'Game',rows:()=>[{g:'On screen'},
    {t:'On-screen info',c:[['all','All'],['less','Less'],['off','Hidden']],get:()=>SETT.hud||'all',set(v){ sv2('hud',v); applyHud(); },d:'Less keeps the map, the goal and your health. Hidden is for screenshots.'},
    {t:'Move the on-screen info',a(){ hlOpen(); return ''; },v:()=>hlSum(),d:'Move the map, the money, the goal or the speedometer anywhere on the screen, make them bigger or smaller, or hide them.'},
    {t:'Subtitles',c:stOO,get:()=>SETT.subs!==false,set(v){ sv2('subs',v); applyHud(); },d:'What people say, written at the bottom of the screen.'},
    {t:'Camera',c:[[false,'Close'],[true,'Far']],get:()=>farCam,set(v){ farCam=v; },d:'How far back the camera sits. The Far camera button (C, or View on a controller) switches it while you play.'},
    {g:'Time'},{t:'Length of a day',c:[[300,'5 min'],[600,'10 min'],[1200,'20 min'],[1800,'30 min'],[2880,'48 min']],get:()=>CLOCK.len,set(v){ CLOCK.len=v; },d:'How long a whole day and night takes.'},
    {g:'Start over'},{t:'Reset every setting',arm:'Press again to put every setting back to normal.',a:setResetAll,d:'Graphics, screen, sound, controls and game settings go back to normal. Your saves are safe.'}]}];
function applyHud(){ const h=$('hud'); h.classList.toggle('hless',SETT.hud==='less'); h.classList.toggle('hoff',SETT.hud==='off'); document.body.classList.toggle('nosubs',SETT.subs===false); }
applyHud();
function setResetAll(){ const keep=SETT.netName; for(const k of Object.keys(SETT)) delete SETT[k]; Object.assign(SETT,{vol:80,radio:70,render:'normal',sfx:90,amb:75,ui:75}); if(keep) SETT.netName=keep; const d=bindDef(); BIND.kb=d.kb; BIND.ms=d.ms; BIND.pad=d.pad; bindSave(); muted=false; farCam=false; CLOCK.len=600;
  Object.assign(GFX,GFXDEF); gfxAuto(); applyEdges(); applyVolume(); applyHud(); saveSett(); return 'Every setting is back to normal.'; }

// ================= the screen itself =================
$('setm').innerHTML=`<div class="setw"><h1 class="title" id="setT">Settings</h1>
  <div class="stabs" id="setB">${SETTABS.map((t,i)=>`<button data-t="${i}" tabindex="-1">${t.n}</button>`).join('')}</div>
  <div class="setl" id="setL"></div>
  <div class="setd"><p id="setD"></p><p id="setK"></p></div></div>
  <div class="setv"><b id="stF"></b><span id="setV"></span></div>`;
let setSay=''; // a message that stands in for the description until you move on
function setMsg(t,bad){ setSay=t||''; const el=$('setD'); el.classList.toggle('svbad',!!bad); if(t) el.textContent=t; else setDesc(); }
function openSet(from,tab){ if(state!==from) return; SET.from=from; SET.arm=-1; if(tab!=null) SET.tab=tab; state='set'; $(from).hidden=true; $('setm').hidden=false; if(from==='start') SETC.t=0;
  SET.rows=SETTABS[SET.tab].rows(); SET.sel=SET.at[SET.tab]; setSay=''; setRender(); $('setL').scrollTop=0; setHL(true); }
function setClose(){ if(state!=='set') return; SET.at[SET.tab]=SET.sel; $('setm').hidden=true; state=SET.from; scrShow(SET.from); if(SET.from==='pause') pauseInfo(); }
function setTab(t){ t=(t+SETTABS.length)%SETTABS.length; if(t===SET.tab) return; SET.at[SET.tab]=SET.sel; SET.tab=t; SET.arm=-1; SET.rows=SETTABS[t].rows(); SET.sel=SET.at[t]; setSay=''; setRender(); $('setL').scrollTop=0; setHL(true); blip(600,.04,'sine',.05); }
const setOk=r=>!!r&&!r.g;
// what a row shows: its name, its choices or slider, and the value now
function setView(r){ if(r.o){ const O=GFXO[r.o], v=GFX[r.o], C=O[2]; return Array.isArray(C)?{t:O[1],L:C,v,d:O[3]}:{t:O[1],s:C,v,d:O[3]}; }
  if(r.c) return {t:r.t,L:r.c,v:r.get(),d:r.d}; if(r.s) return {t:r.t,s:r.s,v:r.get(),d:r.d}; return {t:r.t,a:1,v:r.v?r.v():'',d:r.d}; }
function setRender(){ const L=$('setL'), top=L.scrollTop; SET.rows=SETTABS[SET.tab].rows(); [...$('setB').children].forEach((b,i)=>b.classList.toggle('on',i===SET.tab)); L.textContent='';
  if(!setOk(SET.rows[SET.sel])) SET.sel=SET.rows.findIndex(setOk);
  SET.rows.forEach((r,i)=>{ if(r.g){ const h=document.createElement('h3'); h.textContent=r.g; L.appendChild(h); return; }
    const d=document.createElement('div'); d.className='sr'; d.dataset.i=i;
    if(r.pre){ d.classList.add('spre'); for(const n of GFXPN){ const b=document.createElement('button'); b.tabIndex=-1; b.dataset.p=n; b.className=GFX.preset===n?'on':''; b.textContent=GFXP[n].lb; d.appendChild(b); } if(GFX.preset==='custom'){ const b=document.createElement('button'); b.className='on'; b.disabled=true; b.textContent='My mix'; d.appendChild(b); } }
    else { const V=setView(r), n=document.createElement('span'); n.className='sn'; n.textContent=V.t; d.appendChild(n); if(r.o&&GNEED.has(r.o)&&!GFX.light) d.classList.add('dim');
      const c=document.createElement('span'); c.className='sc';
      if(V.a){ if(V.v){ const b=document.createElement('b'); b.textContent=V.v; c.appendChild(b); } d.classList.add('sact'); }
      else { const l=document.createElement('button'), rt=document.createElement('button'); l.className='sar'; l.dataset.d=-1; l.textContent='◀'; rt.className='sar'; rt.dataset.d=1; rt.textContent='▶'; l.tabIndex=rt.tabIndex=-1; const m=document.createElement('span'); m.className='sm', b=document.createElement('b');
        if(V.L){ const k=Math.max(0,V.L.findIndex(q=>q[0]===V.v)); b.textContent=V.L[k][1]; m.appendChild(b); const p=document.createElement('i'); p.className='spip'; V.L.forEach((q,j)=>{ const u=document.createElement('u'); if(j<=k&&(V.L.length>2||k)) u.className='on'; p.appendChild(u); }); m.appendChild(p); l.disabled=k===0; rt.disabled=k===V.L.length-1; }
        else { const S=V.s; b.textContent=V.v+(S.unit||''); m.appendChild(b); const p=document.createElement('i'); p.className='sbar'; const u=document.createElement('u'); u.style.width=(V.v-S.min)/(S.max-S.min)*100+'%'; p.appendChild(u); m.appendChild(p); l.disabled=V.v<=S.min; rt.disabled=V.v>=S.max; }
        c.append(l,m,rt); }
      d.appendChild(c); }
    L.appendChild(d); });
  L.scrollTop=top; setHL(); }
function setHL(scroll){ for(const d of $('setL').children) d.classList.toggle('sel',+d.dataset.i===SET.sel); if(scroll){ const b=$('setL').querySelector('.sel'); if(b){ const p=b.previousElementSibling; (p&&p.tagName==='H3'?p:b).scrollIntoView({block:'nearest'}); b.scrollIntoView({block:'nearest'}); } }
  if(!setSay) setDesc(); $('setK').innerHTML=inputMode==='pad'?'<kbd class="pad">D-pad</kbd> pick and change · <kbd class="pad">LB</kbd> <kbd class="pad">RB</kbd> tabs · <kbd class="pad pad-B">B</kbd> back':'<kbd>↑</kbd> <kbd>↓</kbd> pick · <kbd>←</kbd> <kbd>→</kbd> change · <kbd>Tab</kbd> next tab · <kbd>Esc</kbd> back'; }
function setDesc(){ const r=SET.rows[SET.sel], el=$('setD'); el.classList.remove('svbad'); if(!r) return; let t;
  if(r.pre){ const p=GFXP[GFX.preset]; t=p?p.lb+'. '+p.d:'Your own mix of options. Pick a preset to start from one again.'; }
  else { t=setView(r).d||''; if(r.o&&GNEED.has(r.o)&&!GFX.light) t+=' Needs Lighting: Simple or better.'; }
  el.textContent=t; const c=r.o&&GCOST[r.o]; if(c){ const s=document.createElement('small'); s.textContent=['','Hardly slows the game','Slows the game a bit','Slows the game the most'][c]; el.append(' ',s); } }
function setNav(d){ const n=SET.rows.length; let i=SET.sel; do i=(i+d+n)%n; while(!setOk(SET.rows[i])); SET.sel=i; SET.arm=-1; setSay=''; setHL(true); if(i===SET.rows.findIndex(setOk)) $('setL').scrollTop=0; blip(700,.03,'sine',.05); }
function setPut(r,v){ let m=''; if(r.o) m=gfxSet(r.o,v); else m=r.set(v)||''; setRender(); setMsg(m,/^Your browser|^This browser/.test(m)); }
function setChange(d,wrap){ const r=SET.rows[SET.sel]; if(!setOk(r)) return; SET.arm=-1;
  if(r.pre){ const k=GFXPN.indexOf(GFX.preset), n=k<0?(d>0?GFXPN.length-1:0):clamp(k+d,0,GFXPN.length-1); if(GFXPN[n]!==GFX.preset){ gfxPick(GFXPN[n]); setSay=''; setRender(); blip(760,.04,'sine',.06); } return; }
  const V=setView(r); if(V.a) return;
  if(V.L){ const k=V.L.findIndex(q=>q[0]===V.v); let n=k+d; if(wrap) n=(n+V.L.length)%V.L.length; if(n<0||n>=V.L.length) return; setPut(r,V.L[n][0]); }
  else { const S=V.s, v=clamp(V.v+d*S.step,S.min,S.max); if(v===V.v) return; setPut(r,v); } blip(760,.03,'sine',.05); }
function setPick(){ const r=SET.rows[SET.sel]; if(!setOk(r)) return; if(r.pre){ const k=GFXPN.indexOf(GFX.preset); gfxPick(GFXPN[(k+1)%GFXPN.length]); setSay=''; setRender(); return; }
  if(!r.a){ setChange(1,true); return; } if(r.arm&&SET.arm!==SET.sel){ SET.arm=SET.sel; setMsg(r.arm,true); return; } SET.arm=-1; const m=r.a(); if(state!=='set') return; setRender(); setMsg(m||''); blip(880,.05,'sine',.06); }
function setKey(e){ const c=e.code; if(DSP.cal){ calKey(c); return; }
  if(c==='ArrowUp'||c==='KeyW') setNav(-1); else if(c==='ArrowDown'||c==='KeyS') setNav(1); else if(c==='ArrowLeft'||c==='KeyA') setChange(-1); else if(c==='ArrowRight'||c==='KeyD') setChange(1);
  else if(e.repeat) return; else if(c==='Tab') setTab(SET.tab+(e.shiftKey?-1:1)); else if(c==='KeyQ') setTab(SET.tab-1); else if(c==='KeyE') setTab(SET.tab+1);
  else if(c==='Enter'||c==='NumpadEnter'||c==='Space') setPick(); else if(c==='Escape'||c==='Backspace'||c==='KeyP') setClose(); }
function setPad(edge,lx,ly){ if(DSP.cal){ calPad(edge,lx,ly); return; }
  if(edge(12)) setNav(-1); if(edge(13)) setNav(1); if(edge(14)) setChange(-1); if(edge(15)) setChange(1); if(edge(4)) setTab(SET.tab-1); if(edge(5)) setTab(SET.tab+1);
  if(edge(0)) setPick(); else if(edge(1)||edge(9)) setClose();
  SET.navT-=1/60; const ax=Math.abs(lx)>.6&&Math.abs(lx)>Math.abs(ly)?Math.sign(lx):0, ay=!ax&&Math.abs(ly)>.55?Math.sign(ly):0; if(ax||ay){ if(SET.navT<=0){ if(ay) setNav(ay); else setChange(ax); SET.navT=ax?.16:.2; } } else SET.navT=0; }
$('setB').addEventListener('click',e=>{ const b=e.target.closest('button'); if(b) setTab(+b.dataset.t); });
$('setL').addEventListener('click',e=>{ const d=e.target.closest('.sr'); if(!d||SET.drag) return; const i=+d.dataset.i; if(i!==SET.sel){ SET.arm=-1; setSay=''; } SET.sel=i;
  const p=e.target.closest('[data-p]'), a=e.target.closest('.sar'), pip=e.target.closest('.spip'); if(p){ gfxPick(p.dataset.p); setSay=''; setRender(); return; } if(a){ setChange(+a.dataset.d); return; }
  if(pip){ const r=SET.rows[i], V=setView(r), q=pip.getBoundingClientRect(), k=clamp(Math.floor((e.clientX-q.left)/q.width*V.L.length),0,V.L.length-1); if(V.L[k][0]!==V.v) setPut(r,V.L[k][0]); else setHL(); return; }
  if(e.target.closest('.sbar')) return; if(SET.rows[i].pre){ setHL(); return; } setPick(); });
$('setL').addEventListener('mousemove',e=>{ if(SET.drag) return; const d=e.target.closest('.sr'); if(d&&+d.dataset.i!==SET.sel){ SET.sel=+d.dataset.i; SET.arm=-1; setSay=''; setHL(); } });
// sliders: press anywhere on the bar and drag
function setDrag(e){ const q=SET.drag, S=q.V.s, k=clamp((e.clientX-q.r.left)/q.r.width,0,1), v=clamp(Math.round((S.min+k*(S.max-S.min))/S.step)*S.step,S.min,S.max); if(v!==q.v){ q.v=v; setPut(q.row,v); } }
$('setL').addEventListener('pointerdown',e=>{ const b=e.target.closest('.sbar'); if(!b) return; e.preventDefault(); const d=b.closest('.sr'), row=SET.rows[+d.dataset.i]; SET.sel=+d.dataset.i; SET.drag={row,V:setView(row),r:b.getBoundingClientRect(),v:null}; setDrag(e); });
addEventListener('pointermove',e=>{ if(SET.drag) setDrag(e); }); addEventListener('pointerup',()=>{ if(SET.drag) setTimeout(()=>{ SET.drag=null; },30); });
$('setbtn').addEventListener('click',()=>openSet('pause')); $('setbtn1').addEventListener('click',()=>openSet('start'));

// ================= the game behind the settings =================
// From the pause screen the world stands still (menuStill), but it's drawn with the new options right away (gfxStill).
// From the title screen the camera goes down to the street, so there's something to look at.
function menuStill(){ return !$('hud').hidden&&(state==='set'||state==='binds'||state==='saves'||state==='acct'); }
function gfxStill(){ if(GFX.light||GFX.model||GFX.anim||GFX.part){ CDS.t=0; gfxPre(); gfxPost(0); } if(!CUT.on&&!P.scoped&&Math.abs(camera.fov-GFX.fov)>.05&&P.mode!=='x'&&!P.aiming){ camera.fov=GFX.fov; camera.updateProjectionMatrix(); } }
const SETC={t:0};
function setCam(dt){ $('fade').style.opacity=0; const t=SETC.t+=dt, x=START.x-5.5+Math.sin(t*.12)*2.2, z=START.z+7.5+Math.sin(t*.09+1)*.8; camera.position.set(x,2.1+Math.sin(t*.1)*.3,z); camera.lookAt(START.x+6,1.9,START.z+.5); if(Math.abs(camera.fov-GFX.fov)>.05){ camera.fov=GFX.fov; camera.updateProjectionMatrix(); }
  sun.position.set(START.x+SUNDIR.x*260,SUNDIR.y*260,START.z+SUNDIR.z*260); sun.target.position.set(START.x,0,START.z); }

// the title screen: slow camera moves around the city, one after another (Classic keeps its old circle over downtown)
const TSH=[{a:[158,11,264],b:[112,14,272],l:[-60,58,120],m:[-70,60,120],f:52},{a:[258,1.7,159.5],b:[271,2.3,160],l:[290,3.4,148],m:[300,3,149],f:50},{a:[40,62,338],b:[-34,74,350],l:[-50,42,130],m:[-70,40,130],f:55},{a:[-262,2.4,-74],b:[-246,3.2,-75],l:[-200,7,-82],m:[-196,6.4,-82],f:54}], TSC={t:0,i:0};
function titleCam(dt){ const D=17, s=TSH[TSC.i]; TSC.t+=dt; const k=Math.min(1,TSC.t/D), q=(u,v)=>u.map((x,i)=>x+(v[i]-x)*k), c=q(s.a,s.b), l=q(s.l,s.m); camera.position.set(c[0],c[1],c[2]); camera.lookAt(l[0],l[1],l[2]); if(Math.abs(camera.fov-s.f)>.05){ camera.fov=s.f; camera.updateProjectionMatrix(); }
  if(state!=='play') $('fade').style.opacity=clamp(Math.max(1-TSC.t/.9,(TSC.t-D+.7)/.7),0,1); if(TSC.t>D){ TSC.t=0; TSC.i=(TSC.i+1)%TSH.length; }
  const d=c[1]>40?90:30, x=c[0]+(l[0]-c[0])*d/hyp(l[0]-c[0],l[2]-c[2]), z=c[2]+(l[2]-c[2])*d/hyp(l[0]-c[0],l[2]-c[2]); sun.position.set(x+SUNDIR.x*260,SUNDIR.y*260,z+SUNDIR.z*260); sun.target.position.set(x,0,z); }

// ================= the info card on the pause screen =================
function pauseInfo(){ const on=ONL.on, m=on?null:misNow(), job=$('objT').textContent, L=[]; $('piK').textContent=m?'On a job':on?'Online':'Right now'; $('piT').textContent=m?m.name:on?(NET.code&&netOn()?'Game '+NET.code:'Your online character'):'Free roam';
  $('piO').textContent=m&&job?job:m?'':on?'Heists, businesses and car exports are on the Online menu.':STORY.bs?'Follow a marker on the map to start the next job, or open the phone for side work.':'';
  if(!on){ let pr=''; try{ pr=svProg(svSnap()); }catch(e){} L.push(['Story',pr]); }
  L.push(['Cash',money(P.cash)],['Where',P.zone?'Indoors':(()=>{ const p=playerPos(); return svWhere(p.x,p.z); })()],['Time',clockStr(CLOCK.h)],['Wanted',WA.stars?'★'.repeat(WA.stars):'No']); if(!on) L.push(['Played',svPlay(SV.play)]);
  const dl=$('piL'); dl.textContent=''; for(const [a,b] of L){ if(!b) continue; const t=document.createElement('dt'), d=document.createElement('dd'); t.textContent=a; d.textContent=b; dl.append(t,d); } }
