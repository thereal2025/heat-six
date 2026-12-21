// Heat Six · HUD designs and crosshairs. Players pick how their health, armour, stamina and car damage are shown, and the
// shape, colour and size of the crosshair. Settings → Game → "HUD design and crosshair" (also Controls → Crosshair) opens a
// chooser that shows the whole HUD live while you flip through the choices. Saved in SETT.hudS, SETT.xhs, SETT.xhc, SETT.xhz.
// Rings is the standard look and stays exactly as it was; the others add #hsb, a block of rows that each design lays out its own way.
const HSD=[['rings','Rings','Health and armour as rings round the map. The standard look.'],
  ['bars','Bars','Big labelled bars with numbers under your money and stars, like the first HUD.'],
  ['bold','Bold','Thick rings round the map, with your health and armour in big numbers.'],
  ['panel','Panel','A clear box beside the map with health, armour, stamina and car damage, each with a number.']];
const XHS=[['ring','Ring'],['dot','Dot'],['cross','Cross'],['crossdot','Cross and dot'],['corners','Corners']];
const XHC=[['#ffffff','White'],['#ffd23d','Yellow'],['#45ff8a','Green'],['#4de3ff','Cyan'],['#ff6ad5','Pink']];
const XHZ=[[.75,'Small'],[1,'Medium'],[1.3,'Large']];
const HSX={on:false,sel:0,old:null,keep:null,el:null,r:null,sx:0,sy:0};
const hsOf=(L,v)=>Math.max(0,L.findIndex(q=>q[0]===v));
const hsCyc=(L,v,d)=>L[(hsOf(L,v)+d+L.length)%L.length][0];
function hsCur(){ return {d:HSD[hsOf(HSD,SETT.hudS)][0],s:XHS[hsOf(XHS,SETT.xhs)][0],c:XHC[hsOf(XHC,SETT.xhc)][0],z:XHZ[hsOf(XHZ,+SETT.xhz||1)][0]}; }
function hsSum(){ const C=hsCur(); return HSD[hsOf(HSD,C.d)][1]+' · '+XHS[hsOf(XHS,C.s)][1]; }
const HSICON={hp:'M12 21s-7.5-4.6-9.6-9.3C.9 8.3 3 4.5 6.7 4.5c2.1 0 3.6 1.2 4.3 2.6.7-1.4 2.2-2.6 4.3-2.6 3.7 0 5.8 3.8 4.3 7.2C19.5 16.4 12 21 12 21z',
  ar:'M12 2.5l8 3v6.2c0 4.9-3.4 8.6-8 9.8-4.6-1.2-8-4.9-8-9.8V5.5z', st:'M13.5 2L4.5 13.5h6L9.5 22l9-11.5h-6z',
  car:'M5 11l1.6-4.3A2 2 0 0 1 8.5 5.4h7a2 2 0 0 1 1.9 1.3L19 11h.5a1.5 1.5 0 0 1 1.5 1.5V17h-2v1.5a1 1 0 0 1-2 0V17H7v1.5a1 1 0 0 1-2 0V17H3v-4.5A1.5 1.5 0 0 1 4.5 11zm2.2 0h9.6l-1.1-3.1a.8.8 0 0 0-.8-.5H9.1a.8.8 0 0 0-.8.5zM6.5 15a1.2 1.2 0 1 0 0-2.4 1.2 1.2 0 0 0 0 2.4zm11 0a1.2 1.2 0 1 0 0-2.4 1.2 1.2 0 0 0 0 2.4z'};
function hsBuild(){ if(HSX.el) return HSX.el; const b=document.createElement('div'); b.id='hsb';
  b.innerHTML=[['hp','Health'],['ar','Armour'],['st','Stamina'],['car','Car']].map(([k,n])=>`<div class="hsr" data-k="${k}" hidden><span class="hsi"><svg viewBox="0 0 24 24" aria-hidden="true"><path fill-rule="evenodd" d="${HSICON[k]}"/></svg></span><span class="hsl">${n}</span><span class="hsbar"><i></i></span><b>0</b></div>`).join('');
  HSX.el=b; HSX.r={}; for(const r of b.children) HSX.r[r.dataset.k]={row:r,i:r.querySelector('i'),n:r.querySelector('b'),v:-1,show:null,low:null}; return b; }
// what the rows show: the real numbers, or a sample while you're choosing (so every row is there to look at)
function hsVals(){ if(HSX.on) return {hp:62,ar:45,st:70,wind:false,car:74};
  const c=P.car, F=typeof FITX!=='undefined'?FITX:null; return {hp:Math.round(clamp(P.hp,0,100)),ar:Math.round(clamp(P.armor||0,0,100)),st:F?Math.round(clamp(F.E,0,1)*100):100,wind:!!(F&&F.wind),
    car:c&&c.s&&c.s.hp&&!c.s.custom?Math.round(clamp(c.hp/c.s.hp,0,1)*100):-1}; }
function hsTick(){ const d=hsCur().d; if(d==='rings'||!HSX.el) return; const V=hsVals();
  const set=(k,v,show,low,pc)=>{ const r=HSX.r[k]; if(r.show!==show){ r.show=show; r.row.hidden=!show; } if(!show) return;
    if(r.v!==v){ r.v=v; r.i.style.width=v+'%'; r.n.textContent=v+(pc?'%':''); } if(r.low!==!!low){ r.low=!!low; r.row.classList.toggle('low',!!low); } };
  set('hp',V.hp,true,V.hp<30); set('ar',V.ar,V.ar>0,false); set('st',V.st,d!=='bold'&&(V.st<100||V.wind),V.wind); set('car',Math.max(0,V.car),d!=='bold'&&V.car>=0,V.car>=0&&V.car<30,true); }
function hsApply(){ const C=hsCur(), h=$('hud'); if(!h) return; for(const [k] of HSD) h.classList.toggle('hs-'+k,k===C.d);
  const b=hsBuild();
  if(C.d==='bars'){ const s=$('stars'); if(s&&b.previousElementSibling!==s) s.after(b); }
  else if(C.d==='panel'){ const m=document.querySelector('#hud>.mm'); if(m&&b.parentNode!==m) m.appendChild(b); }
  else if(C.d==='bold'){ const w=document.querySelector('#hud .mmw'); if(w&&b.parentNode!==w) w.appendChild(b); }
  for(const k in HSX.r){ HSX.r[k].v=-1; HSX.r[k].show=null; HSX.r[k].low=null; } hsTick();
  if(typeof HLP!=='undefined'){ HLP[0].n=C.d==='bars'?'Money, stars, health and weapon':'Money, wanted stars and weapon';
    HLP[2].n=C.d==='bars'?'Map':C.d==='panel'?'Map, health, stamina and car':'Map, health and stamina'; HLP[3].n=C.d==='bars'||C.d==='panel'?'Speed':'Speed and car damage'; }
  xhApply(); }
function xhApply(){ const C=hsCur(); for(const e of [$('ret'),$('retp')]){ if(!e) continue; e.dataset.x=C.s;
  if(C.c!=='#ffffff'){ e.dataset.c='1'; e.style.setProperty('--xc',C.c); } else { delete e.dataset.c; e.style.removeProperty('--xc'); }
  if(C.z!==1) e.style.setProperty('--xs',C.z); else e.style.removeProperty('--xs'); } }
mod({ hud(){ hsTick(); } });
// ---- the chooser ----
function hsUI(){ let m=$('hsm'); if(m) return m; m=document.createElement('div'); m.id='hsm'; m.hidden=true;
  m.innerHTML='<div class="hsp"><b class="hsh">HUD design and crosshair</b><div id="hsL"></div><p id="hsD"></p><p id="hsK"></p><div class="hsb2"><button tabindex="-1" data-a="ok">Done</button><button tabindex="-1" data-a="no">Cancel</button></div></div>';
  document.body.appendChild(m); const x=document.createElement('div'); x.id='retp'; x.hidden=true; document.body.appendChild(x);
  m.addEventListener('click',e=>{ const a=e.target.closest('button'); const r=e.target.closest('[data-r]'); if(r) hsPick(+r.dataset.r,true);
    if(a&&a.dataset.d) hsChange(+a.dataset.d); else if(a&&a.dataset.a) hsDone(a.dataset.a==='ok'); });
  return m; }
function hsRender(){ if(!HSX.on) return; const C=hsCur(), pad=inputMode==='pad', rows=[['HUD design',HSD,C.d],['Crosshair',XHS,C.s],['Crosshair colour',XHC,C.c],['Crosshair size',XHZ,C.z]];
  $('hsL').innerHTML=rows.map((r,i)=>`<div class="hsq${i===HSX.sel?' on':''}" data-r="${i}"><span>${r[0]}</span><span class="hsv"><button tabindex="-1" data-d="-1">◀</button><b>${r[1][hsOf(r[1],r[2])][1]}</b><button tabindex="-1" data-d="1">▶</button></span></div>`).join('');
  $('hsD').textContent=HSX.sel===0?HSD[hsOf(HSD,C.d)][2]:'The crosshair shows where your shot will land. It turns red on a person and orange on a car.';
  $('hsK').textContent=pad?'D-pad up / down picks · left / right (or LB / RB) changes · A done · B cancel':'Up / down picks · left / right changes · Enter done · Esc cancel. Or click.';
  hsApply(); }
function hsOpen(row){ if(HSX.on||(typeof HL!=='undefined'&&HL.on)) return; hsUI(); HSX.on=true; HSX.sel=row||0; HSX.sx=HSX.sy=0;
  HSX.old={hudS:SETT.hudS,xhs:SETT.xhs,xhc:SETT.xhc,xhz:SETT.xhz};
  const h=$('hud'); HSX.keep={less:h.classList.contains('hless'),off:h.classList.contains('hoff'),spd:$('spdw').hidden,car:$('carw').hidden,carb:$('carb').style.width,hpa:$('hpa').getAttribute('stroke-dasharray'),ara:$('ara').getAttribute('stroke-dasharray')};
  h.classList.remove('hless','hoff'); h.classList.add('hpeek'); $('spdw').hidden=false; $('carw').hidden=false; $('carb').style.width='74%';
  $('hpa').setAttribute('stroke-dasharray','62 100'); $('ara').setAttribute('stroke-dasharray','45 100');
  $('setm').hidden=true; $('hsm').hidden=false; $('retp').hidden=false; uiSnd('select'); hsRender(); }
function hsDone(keep){ if(!HSX.on) return; if(keep) saveSett(); else for(const k in HSX.old){ if(HSX.old[k]===undefined) delete SETT[k]; else SETT[k]=HSX.old[k]; }
  HSX.on=false; const h=$('hud'), K=HSX.keep||{}; h.classList.remove('hpeek'); h.classList.toggle('hless',!!K.less); h.classList.toggle('hoff',!!K.off);
  $('spdw').hidden=!!K.spd; $('carw').hidden=!!K.car; $('carb').style.width=K.carb||'100%'; if(K.hpa) $('hpa').setAttribute('stroke-dasharray',K.hpa); if(K.ara) $('ara').setAttribute('stroke-dasharray',K.ara);
  $('hsm').hidden=true; $('retp').hidden=true; hsApply();
  if(state==='set'){ $('setm').hidden=false; setRender(); setMsg(keep?'HUD design and crosshair saved.':''); } uiSnd(keep?'select':'back'); }
function hsPick(i,click){ const n=4; i=(i+n)%n; if(i===HSX.sel&&!click) return; HSX.sel=i; blip(600,.04,'sine',.05); hsRender(); }
function hsChange(d){ const i=HSX.sel;
  if(i===0) SETT.hudS=hsCyc(HSD,SETT.hudS,d); else if(i===1) SETT.xhs=hsCyc(XHS,SETT.xhs,d); else if(i===2) SETT.xhc=hsCyc(XHC,SETT.xhc,d); else SETT.xhz=hsCyc(XHZ,+SETT.xhz||1,d);
  blip(700,.03,'sine',.05); hsRender(); }
function hsxKey(e){ const c=e.code;
  if(c==='ArrowUp'||c==='KeyW') hsPick(HSX.sel-1); else if(c==='ArrowDown'||c==='KeyS') hsPick(HSX.sel+1); else if(c==='ArrowLeft'||c==='KeyA') hsChange(-1); else if(c==='ArrowRight'||c==='KeyD') hsChange(1);
  else if(e.repeat) return; else if(c==='Tab') hsPick(HSX.sel+(e.shiftKey?-1:1)); else if(c==='Enter'||c==='NumpadEnter'||c==='Space') hsDone(true); else if(c==='Escape'||c==='Backspace') hsDone(false); }
function hsPad(edge,lx,ly){ // the left stick works like the D-pad: one step each time you push it
  const sy=ly<-.6?-1:ly>.6?1:0, sx=lx<-.6?-1:lx>.6?1:0; if(sy&&sy!==HSX.sy) hsPick(HSX.sel+sy); if(sx&&sx!==HSX.sx) hsChange(sx); HSX.sx=sx; HSX.sy=sy;
  if(edge(12)) hsPick(HSX.sel-1); else if(edge(13)) hsPick(HSX.sel+1); else if(edge(14)||edge(4)) hsChange(-1); else if(edge(15)||edge(5)) hsChange(1);
  else if(edge(0)||edge(9)) hsDone(true); else if(edge(1)) hsDone(false); }
// the Settings screen hands its keys and buttons over while the chooser is open, and gets two new rows that open it
{ const k0=setKey, p0=setPad, a0=applyHud, c0=setClose;
  setKey=function(e){ if(HSX.on){ hsxKey(e); return; } return k0(e); };
  setPad=function(edge,lx,ly){ if(HSX.on){ hsPad(edge,lx,ly); return; } return p0(edge,lx,ly); };
  applyHud=function(){ a0(); hsApply(); };
  setClose=function(){ if(HSX.on) hsDone(false); return c0(); }; }
{ const G=SETTABS.find(t=>t.n==='Game'), C=SETTABS.find(t=>t.n==='Controls');
  if(G){ const r0=G.rows; G.rows=()=>{ const R=r0(), i=R.findIndex(r=>r.t==='Move the on-screen info');
    R.splice(i<0?1:i+1,0,{t:'HUD design and crosshair',a(){ hsOpen(0); return ''; },v:()=>hsSum(),d:'Pick how your health, armour, stamina and car damage are shown (Rings, Bars, Bold or Panel), and the crosshair. You see each one live.'}); return R; }; }
  if(C){ const r0=C.rows; C.rows=()=>{ const R=r0(), i=R.findIndex(r=>r.t==='Flip up and down');
    R.splice(i<0?R.length:i+1,0,{t:'Crosshair',a(){ hsOpen(1); return ''; },v:()=>XHS[hsOf(XHS,hsCur().s)][1],d:'Pick the shape, colour and size of the crosshair.'}); return R; }; } }
hsApply();
