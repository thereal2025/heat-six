// Heat Six · Moving the on-screen info: pick up the map, the money, the goal or the speedometer and move it, resize it or hide it.
// Settings → Game → "Move the on-screen info". Saved in SETT.hudL as {piece:{x,y,s,h}}: x and y in % of the screen, s the size, h hidden.
// Works with a controller (LB/RB pick, D-pad or stick move, LT/RT size), the keyboard (Tab, arrows, - and +) or the mouse (drag, wheel).
const HLP=[
  {k:'tr',n:'Money, wanted stars and weapon',q:'#hud>.tr',o:'100% 0'},
  {k:'obj',n:'Goal',q:'#hud>.obj',o:'50% 0'},
  {k:'mm',n:'Map, health and stamina',q:'#hud>.mm',o:'0 100%'},
  {k:'br',n:'Speed and car damage',q:'#hud>.br',o:'100% 100%'}];
const HL={on:false,sel:0,old:'{}',drag:null,keep:null};
const HLT=!!(window.CSS&&CSS.supports&&CSS.supports('translate','1px')&&CSS.supports('scale','1'));
function hlGet(k){ const L=SETT.hudL&&typeof SETT.hudL==='object'?SETT.hudL:null, o=L&&L[k];
  return {x:clamp(+(o&&o.x)||0,-95,95),y:clamp(+(o&&o.y)||0,-95,95),s:clamp(+(o&&o.s)||1,.5,1.8),h:!!(o&&o.h)}; }
function hlPut(k,v){ if(!SETT.hudL||typeof SETT.hudL!=='object') SETT.hudL={}; const r=n=>Math.round(n*100)/100;
  if(!r(v.x)&&!r(v.y)&&r(v.s)===1&&!v.h) delete SETT.hudL[k]; else SETT.hudL[k]={x:r(v.x),y:r(v.y),s:r(v.s),h:!!v.h}; hlApply(); }
function hlApply(){ for(const p of HLP){ const e=document.querySelector(p.q); if(!e) continue; const v=hlGet(p.k), mv=v.x||v.y, sz=v.s!==1;
    if(HLT){ e.style.translate=mv?v.x+'vw '+v.y+'vh':''; e.style.scale=sz?String(v.s):''; }
    else e.style.transform=mv||sz?(p.k==='obj'?'translateX(-50%) ':'')+`translate(${v.x}vw,${v.y}vh) scale(${v.s})`:'';
    e.style.transformOrigin=sz?p.o:'';
    e.classList.toggle('hloff',v.h&&!HL.on); e.classList.toggle('hlghost',v.h&&HL.on); e.classList.toggle('hlsel',HL.on&&HLP[HL.sel]===p); } }
function hlSum(){ const L=SETT.hudL&&typeof SETT.hudL==='object'?Object.keys(SETT.hudL).length:0; return L?L+' changed':'Normal'; }
// ---- the editor ----
function hlUI(){ let m=$('hlm'); if(m) return m; m=document.createElement('div'); m.id='hlm'; m.hidden=true;
  m.innerHTML='<div class="hlp"><b class="hlh">Move the on-screen info</b><div id="hlL"></div><p id="hlK"></p><div class="hlb">'+
    [['sm','Smaller'],['bg','Bigger'],['hd','Hide / show'],['rs','Reset this'],['ra','Reset all'],['ok','Done'],['no','Cancel']].map(([a,t])=>`<button tabindex="-1" data-a="${a}">${t}</button>`).join('')+'</div></div>';
  document.body.appendChild(m);
  m.addEventListener('click',e=>{ const r=e.target.closest('[data-p]'); if(r){ hlPick(+r.dataset.p); return; } const a=e.target.closest('button')?.dataset.a; if(!a) return;
    if(a==='sm') hlSize(-.1); else if(a==='bg') hlSize(.1); else if(a==='hd') hlHide(); else if(a==='rs') hlReset(); else if(a==='ra') hlReset(true); else hlDone(a==='ok'); });
  return m; }
function hlRender(){ if(!HL.on) return; const pad=inputMode==='pad';
  $('hlL').innerHTML=HLP.map((p,i)=>{ const v=hlGet(p.k), st=v.h?'Hidden':(v.x||v.y||v.s!==1)?Math.round(v.s*100)+'%'+(v.x||v.y?' · moved':''):'Normal';
    return `<div class="hlr${i===HL.sel?' on':''}" data-p="${i}"><span>${p.n}</span><i>${st}</i></div>`; }).join('');
  $('hlK').textContent=pad?'LB / RB pick · D-pad or left stick move · LT / RT size · X hide or show · Y reset · A done · B cancel'
    :'Tab picks · arrow keys move · - and + size · H hides or shows · R resets · Enter done · Esc cancel. Or drag a piece with the mouse; the wheel sizes it.';
  hlApply(); }
function hlOpen(){ if(HL.on) return; hlUI(); HL.on=true; HL.sel=0; HL.drag=null; HL.old=JSON.stringify(SETT.hudL&&typeof SETT.hudL==='object'?SETT.hudL:{});
  const h=$('hud'); HL.keep={less:h.classList.contains('hless'),off:h.classList.contains('hoff'),spd:$('spdw').hidden,car:$('carw').hidden};
  h.classList.remove('hless','hoff'); h.classList.add('hedit'); $('spdw').hidden=false; $('carw').hidden=false;
  $('setm').hidden=true; $('hlm').hidden=false; uiSnd('select'); hlRender(); }
function hlDone(keep){ if(!HL.on) return; if(keep) saveSett(); else { try{ SETT.hudL=JSON.parse(HL.old); }catch(e){ SETT.hudL={}; } }
  HL.on=false; HL.drag=null; const h=$('hud'), K=HL.keep||{}; h.classList.remove('hedit'); h.classList.toggle('hless',!!K.less); h.classList.toggle('hoff',!!K.off);
  $('spdw').hidden=!!K.spd; $('carw').hidden=!!K.car; $('hlm').hidden=true; hlApply();
  if(state==='set'){ $('setm').hidden=false; setRender(); setMsg(keep?'On-screen info saved.':''); } uiSnd(keep?'select':'back'); }
function hlPick(i){ HL.sel=(i+HLP.length)%HLP.length; blip(600,.04,'sine',.05); hlRender(); }
// move the picked piece, but never so far that it leaves the screen
function hlMove(dx,dy){ const p=HLP[HL.sel], e=document.querySelector(p.q), v=hlGet(p.k); if(!e) return;
  const r=e.getBoundingClientRect(), W=innerWidth, H=innerHeight, m=12;
  if(dx<0&&r.left+dx*W/100<-m) dx=Math.min(0,(-m-r.left)*100/W); if(dx>0&&r.right+dx*W/100>W+m) dx=Math.max(0,(W+m-r.right)*100/W);
  if(dy<0&&r.top+dy*H/100<-m) dy=Math.min(0,(-m-r.top)*100/H); if(dy>0&&r.bottom+dy*H/100>H+m) dy=Math.max(0,(H+m-r.bottom)*100/H);
  if(!dx&&!dy) return; v.x+=dx; v.y+=dy; hlPut(p.k,v); hlRenderSoon(); }
function hlSize(d){ const p=HLP[HL.sel], v=hlGet(p.k); v.s=clamp(Math.round((v.s+d)*100)/100,.5,1.8); hlPut(p.k,v); hlRenderSoon(); }
function hlHide(){ const p=HLP[HL.sel], v=hlGet(p.k); v.h=!v.h; hlPut(p.k,v); uiSnd('select'); hlRender(); }
function hlReset(all){ if(all) SETT.hudL={}; else { const p=HLP[HL.sel]; if(SETT.hudL) delete SETT.hudL[p.k]; } uiSnd('back'); hlRender(); }
let hlRT=0; function hlRenderSoon(){ if(hlRT) return; hlRT=setTimeout(()=>{ hlRT=0; hlRender(); },60); }
function hlKey(e){ const c=e.code;
  if(c==='ArrowLeft'||c==='KeyA') hlMove(-1,0); else if(c==='ArrowRight'||c==='KeyD') hlMove(1,0); else if(c==='ArrowUp'||c==='KeyW') hlMove(0,-1); else if(c==='ArrowDown'||c==='KeyS') hlMove(0,1);
  else if(c==='Minus'||c==='NumpadSubtract'||c==='BracketLeft') hlSize(-.05); else if(c==='Equal'||c==='NumpadAdd'||c==='BracketRight') hlSize(.05);
  else if(e.repeat) return; else if(c==='Tab') hlPick(HL.sel+(e.shiftKey?-1:1)); else if(c==='KeyQ') hlPick(HL.sel-1); else if(c==='KeyE') hlPick(HL.sel+1);
  else if(c==='KeyH'||c==='KeyX') hlHide(); else if(c==='KeyR') hlReset(); else if(c==='Enter'||c==='NumpadEnter'||c==='Space') hlDone(true); else if(c==='Escape'||c==='Backspace') hlDone(false); }
function hlPad(edge,lx,ly){
  if(edge(4)) hlPick(HL.sel-1); else if(edge(5)) hlPick(HL.sel+1);
  if(edge(14)) hlMove(-1,0); if(edge(15)) hlMove(1,0); if(edge(12)) hlMove(0,-1); if(edge(13)) hlMove(0,1);
  if(Math.abs(lx)>.2||Math.abs(ly)>.2) hlMove(Math.abs(lx)>.2?lx*.6:0,Math.abs(ly)>.2?ly*.6:0);
  const t=(PAD.rt||0)-(PAD.lt||0); if(Math.abs(t)>.15) hlSize(Math.sign(t)*.01);
  if(edge(2)) hlHide(); else if(edge(3)) hlReset(); else if(edge(0)||edge(9)) hlDone(true); else if(edge(1)) hlDone(false); }
// the mouse: drag a piece to move it, the wheel to size it
addEventListener('pointerdown',e=>{ if(!HL.on) return; const i=HLP.findIndex(p=>{ const el=document.querySelector(p.q); return el&&el.contains(e.target); }); if(i<0) return;
  e.preventDefault(); if(i!==HL.sel) hlPick(i); HL.drag={x:e.clientX,y:e.clientY}; },true);
addEventListener('pointermove',e=>{ const d=HL.drag; if(!HL.on||!d) return; const dx=(e.clientX-d.x)*100/innerWidth, dy=(e.clientY-d.y)*100/innerHeight; d.x=e.clientX; d.y=e.clientY; hlMove(dx,dy); });
addEventListener('pointerup',()=>{ HL.drag=null; });
addEventListener('wheel',e=>{ if(!HL.on) return; const i=HLP.findIndex(p=>{ const el=document.querySelector(p.q); return el&&el.contains(e.target); }); if(i<0) return;
  e.preventDefault(); if(i!==HL.sel) hlPick(i); hlSize(e.deltaY<0?.05:-.05); },{passive:false});
// the Settings screen hands its keys and buttons over while the editor is open; the On-screen info setting brings the layout back too
{ const k0=setKey, p0=setPad, a0=applyHud;
  setKey=function(e){ if(HL.on){ hlKey(e); return; } return k0(e); };
  setPad=function(edge,lx,ly){ if(HL.on){ hlPad(edge,lx,ly); return; } return p0(edge,lx,ly); };
  applyHud=function(){ a0(); hlApply(); }; }
{ const c0=setClose; setClose=function(){ if(HL.on) hlDone(false); return c0(); }; }
hlApply();
