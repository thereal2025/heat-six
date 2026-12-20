// Heat Six · The laptop at home: a small desktop computer, "6ixOS". Wallpaper, app icons, windows, a taskbar with a clock.
// Online, the apps include the same menus the game already had (businesses, heists, cars), shown inside windows, so everything they do still works.
// In the story it sits on the desk in Dev's basement on Ossington (js/fz-home.js). Firesox, the web browser, is its own big window (js/fz-browser.js).
// Keys and pad: up/down picks an app, Enter/A opens it, Esc/B goes back a window, and from the desktop shuts the laptop.
const OS={on:false,stack:[],closed:null,app:null,deskSel:0,el:null,tm:0,mp:null,mn:null};
const OSI={ // app icons: white line drawings on a coloured tile
  biz:['#12a58c','#0b7a68','<rect x="3.5" y="7.5" width="17" height="12" rx="2"/><path d="M8.5 7.5V5.6a1.6 1.6 0 0 1 1.6-1.6h3.8a1.6 1.6 0 0 1 1.6 1.6v1.9M3.5 12.5h17M11 12.5v1.6h2v-1.6"/>'],
  heist:['#d33a44','#931f29','<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/><path d="M12 4v3M12 17v3M4 12h3M17 12h3M6.4 6.4l2.1 2.1M15.5 15.5l2.1 2.1"/>'],
  cars:['#f08a24','#b95a0c','<path d="M4 15.5l1.7-5.2A2 2 0 0 1 7.6 9h8.8a2 2 0 0 1 1.9 1.3l1.7 5.2v3H4z M4 15.5h16"/><circle cx="8" cy="18.5" r="1.4"/><circle cx="16" cy="18.5" r="1.4"/>'],
  bank:['#2f9e5e','#1b6b3d','<path d="M3.5 9.5L12 4.5l8.5 5M5.5 10v7.5M9.8 10v7.5M14.2 10v7.5M18.5 10v7.5M3.5 20h17"/>'],
  mail:['#3a78ff','#1f4fc4','<rect x="3.5" y="5.5" width="17" height="13" rx="2"/><path d="M4 7l8 5.6L20 7"/>'],
  pc:['#7a5cff','#4a2fc0','<rect x="3.5" y="4.5" width="17" height="11" rx="1.5"/><path d="M2.5 19.5h19M9 15.5l-1 4M15 15.5l1 4"/>'],
  fz:['#ff9a2e','#e0480f','<path d="M8 4.5h7.5v8.2l3.4 3a2.4 2.4 0 0 1-3.2 3.6l-5.6-4.6A4.6 4.6 0 0 1 8 11.3z"/><path d="M8 8.2h7.5M8 10.9h7.5M8.6 4.5l1.1-2.6 1.4 2.6M12.4 4.5l1.4-2.6 1.1 2.6"/><circle cx="10.4" cy="6.4" r=".55" fill="#fff" stroke="none"/><circle cx="13.1" cy="6.4" r=".55" fill="#fff" stroke="none"/>'],
  soc:['#3d3f4a','#16171c','<path d="M6.4 8.6L5.2 4.3l4.1 2.4M17.6 8.6l1.2-4.3-4.1 2.4"/><path d="M4.4 12.6c0-4.1 3.4-6.3 7.6-6.3s7.6 2.2 7.6 6.3-3.4 7.1-7.6 7.1-7.6-3-7.6-7.1z"/><path d="M5.6 11.6c1.7-1.9 4-1.7 5.2.1h2.4c1.2-1.8 3.5-2 5.2-.1-.8 2.4-3.4 3.1-5 1.7l-1.4.6-1.4-.6c-1.6 1.4-4.2.7-5-1.7z" fill="#fff" stroke="none"/><path d="M11 15.6l1 1 1-1"/>'],
  stock:['#2a3fa0','#141f5c','<path d="M3.5 20.5h17M5 16l4.4-4.6 3.4 3.2 6.2-7.1M14.6 7.5H19v4.4"/>']};
const osIco=(k,s)=>{ const I=OSI[k]||OSI.pc; return `<span class="osic" style="--a:${I[0]};--b:${I[1]}${s?';--s:'+s+'px':''}"><svg viewBox="0 0 24 24">${I[2]}</svg></span>`; };
const OSAPPS=[
  {id:'fz',nm:'Firesox',sub:'The internet: news, shopping, stocks and more',open:()=>fzOpen()},
  {id:'mail',nm:'Coldmail',sub:'Your email',open:()=>fzOpen('coldmail.6ix')},
  {id:'stock',nm:'Bay St. Direct',sub:'Stocks and your portfolio',open:()=>fzOpen('bayst.6ix')},
  {id:'soc',nm:'Rakoon',sub:'Clips, friends and your posts',open:()=>fzOpen('rakoon.6ix')},
  {id:'biz',nm:'Businesses',sub:'Your fronts and what\'s in the safes',open:()=>osBiz(),on:()=>ONL.on},
  {id:'heist',nm:'Heist Planner',sub:'Rook\'s jobs, preps and finales',open:()=>heistMenu(),on:()=>ONL.on},
  {id:'cars',nm:'Auto Trader 6ix',sub:'Cars delivered to your garage',open:()=>fzOpen('autotrader6ix.ca')},
  {id:'bank',get nm(){ return ONL.on?'Maple Bank':'FleeceBank'; },sub:'Your money and your numbers',open:()=>ONL.on?osBank():fzOpen('fleecebank.ca')}];
const osApps=()=>OSAPPS.filter(A=>!A.on||A.on()); // what's on the desktop in this mode

function osBuild(){ if(OS.el) return OS.el; const e=document.createElement('div'); e.id='os'; e.hidden=true;
  e.innerHTML=`<div class="osscr"><div class="oswall">${osSky()}</div>
    <div class="osicons" id="osIcons"></div>
    <div class="oswid"><div class="osclk"><b id="osTime"></b><span id="osDate"></span></div><div class="oscard" id="osToday"></div></div>
    <div class="oswin" id="osWin" hidden><div class="ostb"><span id="osWI"></span><span id="osWT"></span><div class="osbtn"><i></i><i></i><i class="x" id="osX" title="Close"></i></div></div><div class="osbody" id="osBody"></div></div>
    <div class="oshelp" id="osHelp"></div>
    <div class="osbar"><div class="osst" id="osSt" title="Shut down"><svg viewBox="0 0 24 24"><path d="M12 3v8M7.1 6.4a7 7 0 1 0 9.8 0"/></svg></div><div class="osdock" id="osDock"></div>
      <div class="ostray"><span id="osCash"></span><svg viewBox="0 0 24 24"><path d="M2.5 9a14 14 0 0 1 19 0M5.5 12.2a9.5 9.5 0 0 1 13 0M8.6 15.3a5 5 0 0 1 6.8 0"/><circle cx="12" cy="18.6" r="1.1" fill="currentColor" stroke="none"/></svg><svg viewBox="0 0 28 24"><rect x="2.5" y="7" width="20" height="10" rx="2.4"/><path d="M25 10.5v3"/><rect x="5" y="9.5" width="12" height="5" rx="1" fill="currentColor" stroke="none"/></svg><span id="osClock"></span></div></div>
    <div class="osboot"><b>6ix<i>OS</i></b></div></div>`;
  document.body.appendChild(e); OS.el=e;
  $('osX').addEventListener('click',()=>{ if(OS.on) closeMenu(); }); $('osSt').addEventListener('click',()=>{ if(OS.on) osShut(); });
  return e; }
function osOpen(){ if(CUT.on) return; const e=osBuild(); const m=$('menu'); OS.mp=m.parentNode; OS.mn=m.nextSibling;
  OS.on=true; OS.stack=[]; OS.closed=null; OS.app=null; e.hidden=false; e.classList.remove('boot'); void e.offsetWidth; e.classList.add('boot'); clearTimeout(OS.bt); OS.bt=setTimeout(()=>e.classList.remove('boot'),1400); document.body.classList.add('oson');
  $('osBody').appendChild(m); osDock(); osTick(); clearInterval(OS.tm); OS.tm=setInterval(osTick,1000); osDesk(); }
function osShut(){ if(!OS.on) return; OS.on=false; clearInterval(OS.tm); OS.stack=[]; OS.closed=null; const m=$('menu');
  if(OS.mp) OS.mp.insertBefore(m,OS.mn&&OS.mn.parentNode===OS.mp?OS.mn:null);
  OS.el.hidden=true; $('osWin').hidden=true; document.body.classList.remove('oson');
  const f=MENU.o&&MENU.o.onClose; MENU.o=null; m.hidden=true; state='play'; hudT=0; camPull=1; if(f) f(); }
function osDesk(){ OS.app=null; $('osWin').hidden=true; OS.el.classList.remove('haswin'); osDock();
  openMenu({os:'desk',title:'6ixOS',build:()=>osApps().map(A=>({label:A.nm,sub:A.sub,app:A,fn:()=>{ osLaunch(A); }}))});
  if(OS.deskSel>0&&OS.deskSel<MENU.items.length){ MENU.sel=OS.deskSel; hlMenu(); } }
function osLaunch(A){ OS.deskSel=osApps().indexOf(A); OS.stack=[]; OS.closed=null; MENU.o=null; OS.app=A; A.open(); if(!MENU.o||MENU.o.os==='desk') osDesk(); else osDock(); }
function osBack(){ const p=OS.stack.pop(); if(p){ OS.noPush=true; openMenu(p); OS.noPush=false; } else osDesk(); }
// wrap the game's menus: while the laptop is on, a menu opens as a window, and closing it goes back a step instead of out to the street
{ const om=openMenu; openMenu=function(o){ if(!OS.on) return om(o);
    if(!o.os){ if(OS.closed){ OS.stack.push(OS.closed); OS.closed=null; } else if(!OS.noPush&&MENU.o&&!MENU.o.os&&MENU.o!==o) OS.stack.push(MENU.o); }
    om(o); const m=$('menu'); if(o.os==='desk'){ m.hidden=true; $('osWin').hidden=true; return; }
    m.hidden=false; const w=$('osWin'); const was=w.hidden; w.hidden=false; OS.el.classList.add('haswin'); if(was){ w.classList.remove('pop'); void w.offsetWidth; w.classList.add('pop'); }
    $('osWT').textContent=o.title; $('osWI').innerHTML=osIco(OS.app?OS.app.id:'pc',18); }; }
{ const cm=closeMenu; closeMenu=function(done){ if(!OS.on||!MENU.o) return cm(done); const o=MENU.o; if(o.must&&done!==true) return;
    if(o.os==='desk'){ osShut(); return; }
    const f=o.onClose; MENU.o=null; if(f) f();
    if(done===true){ OS.closed=o; setTimeout(()=>{ if(OS.closed!==o) return; OS.closed=null; if(OS.on&&!MENU.o) osShut(); },0); } // an item that sends you out into the city (start a job, set a waypoint): the laptop shuts
    else osBack(); }; }
{ const rm=renderMenu; renderMenu=function(){ const o=MENU.o; if(OS.on&&o&&o.os==='desk'){ MENU.items=o.build(); osIcons(); osHelp(); return; } if(OS.on&&o&&o.os==='fz'){ MENU.items=[]; return; } rm(); if(OS.on){ osHelp(); const h=$('menuH'); h.innerHTML=h.innerHTML.replace(/ leave$/,' back'); } }; }
{ const hl=hlMenu; hlMenu=function(){ if(OS.on&&MENU.o&&MENU.o.os==='desk'){ [...$('osIcons').children].forEach((d,i)=>d.classList.toggle('sel',i===MENU.sel)); return; } if(OS.on&&MENU.o&&MENU.o.os==='fz') return; hl(); }; }
function osIcons(){ const L=$('osIcons'); L.textContent='';
  MENU.items.forEach((it,i)=>{ const d=document.createElement('div'); d.className='osi'+(i===MENU.sel?' sel':''); d.style.animationDelay=(.5+i*.05)+'s'; d.innerHTML=osIco(it.app.id)+'<span></span>'; d.lastChild.textContent=it.label;
    d.addEventListener('mouseenter',()=>{ MENU.sel=i; hlMenu(); }); d.addEventListener('click',()=>{ MENU.sel=i; menuPick(); }); L.appendChild(d); }); }
function osDock(){ const D=$('osDock'); if(!D) return; D.textContent='';
  for(const A of osApps()){ const b=document.createElement('div'); b.className='osd'+(OS.app===A?' on':''); b.title=A.nm; b.innerHTML=osIco(A.id,30); b.addEventListener('click',()=>{ if(OS.on) osLaunch(A); }); D.appendChild(b); } }
function osHelp(){ const pad=inputMode==='pad', k=(p,kb)=>pad?`<kbd class="pad pad-${p}">${p}</kbd>`:`<kbd>${kb}</kbd>`, desk=MENU.o&&MENU.o.os==='desk';
  $('osHelp').innerHTML=desk?`${pad?'<kbd class="pad">↕</kbd>':'<kbd>↑</kbd><kbd>↓</kbd>'} choose · ${k('A','Enter')} open · ${k('B','Esc')} shut down`:''; }
function osTick(){ if(!OS.on) return; const t=clockStr(CLOCK.h), D=['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'][(CLOCK.day+4)%7];
  const tc=Math.round(WX.temp+3.5*Math.sin(((CLOCK.h%24)-9)/24*TAU)), W={clear:'Clear',cloudy:'Cloudy',rain:'Rain',storm:'Storm',fog:'Fog',snow:'Snow'}[WX.cur]||'';
  $('osTime').textContent=t.replace(/ [AP]M$/,''); $('osDate').textContent=`${D} · ${t.slice(-2)} · Toronto ${tc}°${W?' '+W.toLowerCase():''}`; $('osClock').textContent=t; $('osCash').textContent=money(Math.floor(P.cash));
  if(!ONL.on){ osTodayStory(); return; }
  const O=ONL.op; if(!O) return; const r=onlRank(), a=RPN(r), b=RPN(r+1), k=r>=100?1:clamp((O.rp-a)/(b-a),0,1), C=$('osToday'); C.textContent='';
  const row=(ic,h,s,cl)=>{ const d=document.createElement('div'); d.className='osrow'+(cl?' '+cl:''); d.innerHTML=osIco(ic,28)+'<div><b></b><small></small></div>'; d.querySelector('b').textContent=h; d.querySelector('small').textContent=s; C.appendChild(d); return d; };
  const hd=document.createElement('div'); hd.className='osch'; hd.textContent='Today'; C.appendChild(hd);
  const rk=row('pc','Rank '+r,r>=100?'Top rank':`${(b-O.rp).toLocaleString('en-CA')} RP to rank ${r+1}`,'rk'); const bar=document.createElement('i'); bar.className='osbar2'; bar.innerHTML='<i></i>'; bar.firstChild.style.width=(k*100).toFixed(1)+'%'; rk.lastChild.appendChild(bar);
  const own=BIZ.filter(B=>O.biz[B.id]); if(!own.length) row('biz','No businesses yet','Suds City on Queen West is for sale');
  for(const B of own.slice(0,3)){ const st=O.biz[B.id], till=Math.floor(st.till||0); row('biz',B.nm,till>0?money(till)+' in the safe':B.club?`${Math.round(st.pop)}% popular`:`Stock ${Math.floor(st.stock)}% · supplies ${Math.floor(st.sup)}%`); }
  const rd=HEISTS.filter(H=>r>=H.r&&!(heistState(H).cd>0)); row('heist',rd.length?rd.length+' heist'+(rd.length>1?'s':'')+' ready':'No heists ready',rd.length?rd.map(H=>H.nm).join(' · '):'Rook needs time, or a higher rank');
  if(HOMES[O.home]) row('cars','Garage',`${O.cars.length} of ${HOMES[O.home].slots} spaces used`); osTodayWeb(row); }
// the story's card: how far along you are, then your money, mail and friends
function osTodayStory(){ const C=$('osToday'); C.textContent=''; const row=(ic,h,s)=>{ const d=document.createElement('div'); d.className='osrow'; d.innerHTML=osIco(ic,28)+'<div><b></b><small></small></div>'; d.querySelector('b').textContent=h; d.querySelector('small').textContent=s; C.appendChild(d); return d; };
  const hd=document.createElement('div'); hd.className='osch'; hd.textContent='Today'; C.appendChild(hd);
  if(!STORY.bs) row('pc','Back Seat','Deliver the duffel first. Then we talk.'); else { const c=storyCount(), L=stOpen(); row('pc',`${c.n} of ${c.of} missions done`,stAllDone()?'The story is done. Replay jobs from your phone.':L.length?'Up next: '+L.map(m=>m.name).slice(0,2).join(' · '):'Somebody will call soon.'); }
  osTodayWeb(row); }
// the same for both: the portfolio, unread email, Rakoon
function osTodayWeb(row){ try{ const v=fzPfValue(), m=fzMailUnread(), s=socPending(); if(v.n) row('stock','Portfolio '+money(Math.round(v.v)),`${v.d>=0?'Up':'Down'} ${money(Math.abs(Math.round(v.d)))} on what you paid`); row('mail',m?m+' unread email'+(m>1?'s':''):'Inbox read','Coldmail');
    if(s) row('soc',s+' new on Rakoon','Friend requests and comments'); }catch(e){} }
// ---- the apps that weren't menus before ----
function osBiz(){ openMenu({title:'Businesses',sub:'Everything you own, from the couch.',verb:'open',build:()=>{ const O=ONL.op, L=[{head:true,label:'Yours'}]; let any=false;
  for(const B of BIZ){ const st=O.biz[B.id]; if(!st) continue; any=true; L.push({label:B.nm,sub:bizLine(B),right:'Manage',fn:()=>{ setTimeout(()=>bizMenu(B,true),0); return false; }}); }
  if(!any) L.push({label:'No businesses yet',sub:'Suds City Laundromat on Queen West is for sale. Marked on your map.',right:'',fn:()=>{ const S=bizS(BIZ[0]); if(S) setWaypoint(S.fx,S.fz,true); toast('Waypoint: Suds City Laundromat','gold'); return false; }});
  const rk=onlRank(), more=BIZ.filter(B=>!O.biz[B.id]); if(more.length){ L.push({head:true,label:'For sale around town'}); for(const B of more) L.push({label:B.nm,sub:rk<B.r?'Unlocks at rank '+B.r:'Go see it in person to buy it. Marked on your map.',right:rk<B.r?'Rank '+B.r:'Map',dis:rk<B.r,why:'Reach rank '+B.r+' first.',fn:()=>{ const S=bizS(B); if(S) setWaypoint(S.fx,S.fz,true); toast('Waypoint: '+B.nm,'gold'); return false; }}); }
  return L; }}); }
function osBank(){ openMenu({title:'Maple Bank',sub:'Personal banking · account ending 0416',verb:'look',build:()=>{ const O=ONL.op, s=O.st, r=onlRank(), inf=(l,v,sb)=>({label:l,sub:sb,right:v,info:true,dis:true});
  return [{head:true,label:'Accounts'},inf('Cash on hand',money(P.cash),'What you carry. Spent at shops, lost a little when you go down.'),
    {head:true,label:'Your numbers'},inf('Rank '+r,O.rp.toLocaleString('en-CA')+' RP',r>=100?'Top rank':`${(RPN(r+1)-O.rp).toLocaleString('en-CA')} RP to rank ${r+1}`),
    inf('Earned online',money(s.earned)),inf('Heists done',String(s.heists)),inf('Cars exported',String(s.exports)),inf('Business sales',String(s.sales)),
    inf('Player kills',String(s.k|0)),inf('Player deaths',String(s.pd|0)),inf('NPC kills',String(s.nk|0),'People, cops and gang members'),inf('Other deaths',String(s.nd|0),'Cops, gangs, crashes, falls, explosions')]; }}); }
// (the online emails that lived here are in Coldmail now: js/fz-mail.js)
mod({ hud(){ if(OS.on&&state!=='menu') osShut(); } }); // anything that takes you out of the menus (a cutscene, getting shot) shuts the laptop too
laptopMenu=function(){ osOpen(); }; // the E at the laptop opens the desktop
// the wallpaper: Toronto at dusk. Two rows of towers (the far one hazy), a few lit windows, and the CN Tower
function osSky(){ let a=7; const R=()=>{ a=(a*16807)%2147483647; return a/2147483647; }, W=1600, H=320;
  const row=(y0,hmin,hmax,wmin,wmax,cls,lit)=>{ let x=-20, d='', win=''; while(x<W+20){ const w=wmin+R()*(wmax-wmin), h=hmin+R()*(hmax-hmin)*(R()<.18?1.6:1), t=H-h;
      if(x>700&&x<860&&cls==='n'){ x+=w; continue; } // room round the tower
      d+=`M${x.toFixed(0)} ${H}V${t.toFixed(0)}`; if(R()<.25){ d+=`h${(w*.3).toFixed(0)}v-${(8+R()*14).toFixed(0)}h${(w*.4).toFixed(0)}v${(8+R()*14).toFixed(0)}`; d+=`H${(x+w).toFixed(0)}`; } else d+=`H${(x+w).toFixed(0)}`; d+=`V${H}z`;
      if(lit) for(let yy=t+8; yy<H-10; yy+=9) for(let xx=x+5; xx<x+w-5; xx+=7) if(R()<.07) win+=`<rect x="${xx.toFixed(0)}" y="${yy.toFixed(0)}" width="3" height="4"/>`;
      x+=w+(R()<.3?R()*14:0); } return `<path class="${cls}" d="${d}"/>`+(win?`<g class="win">${win}</g>`:''); };
  const cx=780, cn=`<path class="n" d="M${cx-9} ${H}L${cx-4} 128h8L${cx+9} ${H}z M${cx-22} 126c0-8 10-13 22-13s22 5 22 13v4c0 6-10 10-22 10s-22-4-22-10z M${cx-4} 113L${cx-2.5} 66h5L${cx+4} 113z M${cx-7} 66c0-4 3-6 7-6s7 2 7 6-3 6-7 6-7-2-7-6z M${cx-1.2} 60V8h2.4v52z"/><rect class="beacon" x="${cx-1.5}" y="6" width="3" height="3"/><rect class="podl" x="${cx-19}" y="125" width="38" height="2"/>`;
  return `<svg class="ossky" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMax slice" aria-hidden="true">${row(0,40,120,40,90,'f',false)}${cn}${row(0,20,90,30,80,'n',true)}</svg>`; }
