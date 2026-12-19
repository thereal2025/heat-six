// Heat Six · Firesox, the web browser on the home laptop (6ixOS). Tabs, back and forward, an address bar, bookmarks, and a whole
// parody internet: news, blogs, the stock market, car and aircraft dealers, the bank, email, the Rakoon social site and more.
// This file is the browser itself: the window, the pages, links, focus and the controls. The sites live in the other fz-*.js files.
// Mouse: click links and tabs, scroll with the wheel. Keyboard: Tab / arrows move between links, Enter opens, Backspace or Alt+Left
// goes back, Ctrl+T / Ctrl+W open and close tabs, Ctrl+L types an address, Esc closes the window. Controller: d-pad or stick moves,
// A opens, B goes back, LB / RB switch tabs, Y goes home, X opens a new tab, the right stick (or LT / RT) scrolls.
// Nothing here runs while the laptop is shut: the timers start when Firesox opens and stop when it closes.

// ================= what you keep: one bundle per mode (the story save, or the online character) =================
const FZD0=()=>({v:1,pf:{},tr:[],sh:[],mx:0,cars:[],air:[],bk:[],mail:{r:{},d:{},got:{},rc:[],cap:[],sp:[]},soc:{fr:[],rq:[],no:[],ou:[],po:[],lk:{},nt:0,seen:0,pl:[]}});
const fzBad=(v,d)=>v===undefined||v===null||typeof v!==typeof d||Array.isArray(v)!==Array.isArray(d);
function fzFix(o){ const n=FZD0(); if(!o||typeof o!=='object'||Array.isArray(o)) return n;
  for(const k in n) if(fzBad(o[k],n[k])) o[k]=n[k];
  for(const g of ['mail','soc']) for(const k in n[g]) if(fzBad(o[g][k],n[g][k])) o[g][k]=n[g][k];
  const ok=x=>x&&typeof x==='object';
  o.cars=o.cars.filter(c=>ok(c)&&typeof c.k==='string'); o.air=o.air.filter(a=>ok(a)&&typeof a.k==='string'&&typeof a.at==='string');
  for(const s in o.pf) if(!Array.isArray(o.pf[s])||!(o.pf[s][0]>0)) delete o.pf[s];
  o.tr=o.tr.filter(Array.isArray); o.sh=o.sh.filter(Array.isArray); o.mail.rc=o.mail.rc.filter(Array.isArray); o.mail.cap=o.mail.cap.filter(Array.isArray); o.soc.po=o.soc.po.filter(Array.isArray); o.soc.ou=o.soc.ou.filter(Array.isArray);
  for(const k of ['fr','rq','no','pl']) o.soc[k]=o.soc[k].filter(x=>typeof x==='string');
  o.bk=o.bk.filter(x=>typeof x==='string'); o.mx=+o.mx||0; o.soc.nt=+o.soc.nt||0; o.soc.seen=+o.soc.seen||0; return o; }
let FZD=FZD0(); // the story's bundle (a fresh game starts empty; loading a save fills it)
const fzD=()=>{ if(ONL.on&&ONL.op){ if(!ONL.op.fz||!ONL.op.fz.v) ONL.op.fz=FZD0(); else if(!ONL.op.fz._ok){ fzFix(ONL.op.fz); Object.defineProperty(ONL.op.fz,'_ok',{value:1,enumerable:false,writable:true}); } return ONL.op.fz; } return FZD; };
// story saves: the bundle rides along in each slot (small: no pictures, no long text). Old saves without it load as a fresh bundle
{ const s0=svSnap; svSnap=function(){ const S=s0(); try{ S.fz=JSON.parse(JSON.stringify(FZD)); }catch(e){} return S; }; }
{ const a0=applySave; applySave=function(S){ a0(S); FZD=fzFix(S&&S.fz?JSON.parse(JSON.stringify(S.fz)):null); FZ.gen++; }; }
{ const n0=newGame; newGame=function(){ FZD=FZD0(); FZ.gen++; return n0.apply(this,arguments); }; }
// saving soon after you spend or earn: the autosave in story mode, the online character's save online
function fzSave(){ if(ONL.on){ if(typeof opSave==='function') opSave(true); } else storySave(); }
// money: the cash in your pocket either way (online, what you earn is counted through onlPay)
const fzCash=()=>P.cash;
function fzSpend(n){ n=Math.ceil(n-1e-6); if(!(n>0)) return true; if(P.cash<n){ uiSnd('error'); return false; } P.cash=Math.round((P.cash-n)*100)/100; if(typeof HUDQ!=='undefined') HUDQ.cash=null; hudT=0; if(ONL.on&&typeof opSoon==='function') opSoon(); return true; }
function fzEarn(n,profit){ n=Math.floor(n+1e-6); if(!(n>0)) return; if(ONL.on&&typeof onlPay==='function'&&ONL.op){ const p=Math.max(0,Math.min(n,Math.floor(profit||0))); P.cash=Math.round((P.cash+n-p)*100)/100; if(p>0) onlPay(p); else opSoon(); } else P.cash=Math.round((P.cash+n)*100)/100; hudT=0; }
// the market's clock: seconds of play in this mode, plus the time spent browsing (the world stands still while the laptop is open)
const fzMT=()=>(ONL.on&&ONL.op?(+ONL.op.play||0):(+SV.play||0))+fzD().mx;
// how long ago, in game time (a game day lasts CLOCK.len seconds)
function fzAgo(t){ const m=Math.max(0,(fzMT()-t)*1440/(CLOCK.len||600)); return m<1?'Just now':m<60?Math.floor(m)+' min ago':m<1440?Math.floor(m/60)+' h ago':m<2880?'Yesterday':Math.floor(m/1440)+' days ago'; }

// ================= little helpers =================
const FZESC={'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'};
const fzE=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>FZESC[c]);
const fzM=n=>(n<0?'-':'')+'$'+Math.abs(n).toLocaleString('en-CA',{minimumFractionDigits:2,maximumFractionDigits:2});
const fzM0=n=>(n<0?'-':'')+'$'+Math.round(Math.abs(n)).toLocaleString('en-CA');
const fzP=(s,a)=>a.split('\n\n').map(p=>`<p>${p}</p>`).join(''); // paragraphs from a block of text (already escaped)
function fzHash(s){ let h=2166136261; s=String(s); for(let i=0;i<s.length;i++){ h^=s.charCodeAt(i); h=Math.imul(h,16777619); } return h>>>0; }
function fzRnd(seed){ let a=fzHash(seed)||1; return ()=>{ a=(Math.imul(a^(a>>>15),2246822507)+0x6D2B79F5)>>>0; a^=a>>>13; return (a>>>0)/4294967296; }; }
const fzPick=(r,L)=>L[Math.floor(r()*L.length)%L.length];

// ================= the browser =================
const FZ={on:false,el:null,tabs:[],ti:0,nav:[],sel:-1,sites:{},css:[],page:null,timer:0,anims:[],raf:0,last:0,navT:0,scT:0,rr:0,msg:'',msgT:0,hov:-1,gen:0};
// which game is loaded: changes when a save loads, a new game starts or you go online/offline (so what was already there isn't announced as new)
// the day of the week, the same way the laptop's clock counts it (o: days from today)
const fzWd=o=>((CLOCK.day||0)+4+(o||0))%7;
const fzGen=()=>FZ.gen+(ONL.on?'o':'s');
const fzCss=s=>FZ.css.push(s);
// a site: fzSite('bayst.6ix',{nm, col, ico:svg, desc, page(path,q,u) -> {t:title, h:html, cls, after(root), tick(root,dt)}, idx() -> [{u,t,d}]})
function fzSite(host,o){ o.host=host; FZ.sites[host]=o; }
// the links and buttons on the page being drawn: each one registers what it does and gets a number
let FZN=null;
function fzOn(o){ if(!FZN) return ''; FZN.push(o); return ` data-fz="${FZN.length-1}"`; }
const fzA=(url,html,cls,tip)=>`<a class="${cls||''}"${fzOn({go:url,tip:tip||url})}>${html}</a>`;
const fzB=(fn,html,cls,dis,tip)=>`<button class="${cls||''}${dis?' dis':''}"${fzOn({fn,dis,tip})}>${html}</button>`;
const fzI=(ph,fn,cls,val,id)=>`<input class="fzin ${cls||''}" placeholder="${fzE(ph)}" value="${fzE(val||'')}" spellcheck="false" autocomplete="off"${id?` data-id="${id}"`:''}${fzOn({inp:fn})}>`;
// the address of a page: host/path?query
function fzParse(u){ u=String(u||'').trim().replace(/^[a-z]+:[/][/]/i,'').replace(/^www\./i,''); const qi=u.indexOf('?'), q={}; let p=qi>=0?u.slice(0,qi):u;
  if(qi>=0) for(const kv of u.slice(qi+1).split('&')){ const [k,v]=kv.split('='); if(k) try{ q[decodeURIComponent(k)]=decodeURIComponent((v||'').replace(/\+/g,' ')); }catch(e){ q[k]=v||''; } }
  const i=p.indexOf('/'), host=(i>=0?p.slice(0,i):p).toLowerCase(), path=i>=0?p.slice(i+1).replace(/\/+$/,''):''; return {host,path,q,url:host+(path?'/'+path:'')+(qi>=0?u.slice(qi):'')}; }
const fzQ=o=>Object.keys(o).map(k=>encodeURIComponent(k)+'='+encodeURIComponent(o[k])).join('&');
const fzTab=()=>FZ.tabs[FZ.ti];
const fzNewTab=u=>({h:[{u:u||'start.firesox',sc:0}],i:0,t:'New tab'});

function fzStyle(){ if(FZ.st) return; const st=FZ.st=document.createElement('style'); st.id='fz-style'; st.textContent=FZ.css.join('\n'); document.head.appendChild(st); }
{ const o0=osOpen; osOpen=function(){ fzStyle(); return o0.apply(this,arguments); }; } // (the desktop's icons wrap into a second column once there are more of them)
function fzBuild(){ if(FZ.el) return FZ.el; fzStyle();
  const e=document.createElement('div'); e.id='fzw'; e.hidden=true;
  e.innerHTML=`<div class="fztop"><span class="fzlogo">${FZLOGO}</span><div class="fztabs" id="fzTabs"></div><b class="fznew" id="fzNew" title="New tab (T)">${FZSVG.plus}</b><div class="osbtn"><i></i><i></i><i class="x" id="fzX" title="Close Firesox (Esc)"></i></div></div>
    <div class="fzbar"><b class="fzb" id="fzBk" title="Back (Backspace)">${FZSVG.back}</b><b class="fzb" id="fzFw" title="Forward (Alt+Right)">${FZSVG.fwd}</b><b class="fzb" id="fzRl" title="Reload (R)">${FZSVG.rel}</b><b class="fzb" id="fzHm" title="Home (H)">${FZSVG.home}</b>
      <label class="fzurl"><span class="fzlock">${FZSVG.lock}</span><input id="fzU" class="fzin fzu" spellcheck="false" autocomplete="off"></label><b class="fzb" id="fzStar" title="Bookmark this page (B)">${FZSVG.star}</b></div>
    <div class="fzbm" id="fzBm"></div><div class="fzpg" id="fzPg"><div class="fzsite" id="fzS"></div></div><div class="fzst"><span id="fzLink"></span><span id="fzHelp"></span></div>`;
  (document.querySelector('#os .osscr')||document.body).appendChild(e); FZ.el=e;
  $('fzX').addEventListener('click',()=>{ if(FZ.on) closeMenu(); });
  $('fzNew').addEventListener('click',()=>fzTabNew());
  $('fzBk').addEventListener('click',()=>fzBack()); $('fzFw').addEventListener('click',()=>fzFwd()); $('fzRl').addEventListener('click',()=>{ fzRender(true); fzMsg('Reloaded'); }); $('fzHm').addEventListener('click',()=>fzGo('start.firesox'));
  $('fzStar').addEventListener('click',()=>fzStar());
  $('fzTabs').addEventListener('click',ev=>{ const t=ev.target.closest('.fztab'); if(!t) return; const i=+t.dataset.i; if(ev.target.closest('.fztx')) fzTabClose(i); else fzTabSel(i); });
  $('fzBm').addEventListener('click',ev=>{ const a=ev.target.closest('[data-u]'); if(a) fzGo(a.dataset.u); });
  const pg=$('fzPg');
  pg.addEventListener('click',ev=>{ const a=ev.target.closest('[data-fz]'); if(!a||!pg.contains(a)) return; ev.preventDefault(); const i=+a.dataset.fz; FZ.sel=i; fzPaint(false); fzAct(i,true); });
  pg.addEventListener('mouseover',ev=>{ const a=ev.target.closest('[data-fz]'); const i=a?+a.dataset.fz:-1; if(i!==FZ.hov){ FZ.hov=i; fzLinkTip(); } });
  pg.addEventListener('mouseleave',()=>{ FZ.hov=-1; fzLinkTip(); });
  pg.addEventListener('focusin',ev=>{ const a=ev.target.closest('[data-fz]'); if(a){ FZ.sel=+a.dataset.fz; fzPaint(false); } });
  const U=$('fzU'); U.addEventListener('focus',()=>{ U.select(); });
  return e; }

// ================= opening and closing (Firesox is a window of 6ixOS: a menu the OS knows about, with its own page) =================
function fzOpen(url){ if(!OS.on) return; const e=fzBuild();
  if(!FZ.tabs.length){ FZ.tabs=[fzNewTab('start.firesox')]; FZ.ti=0; }
  if(url){ const h=fzParse(url).host, i=FZ.tabs.findIndex(T=>fzParse(T.h[T.i].u).host===h);
    if(i>=0){ FZ.ti=i; if(fzParse(url).path) fzPush(url); } else if(FZ.tabs.length<6&&fzParse(fzTab().h[fzTab().i].u).host!=='start.firesox'){ FZ.tabs.push(fzNewTab(url)); FZ.ti=FZ.tabs.length-1; } else fzPush(url); }
  openMenu({os:'fz',title:'Firesox',verb:'open',build:()=>[],onClose:fzClose});
  $('menu').hidden=true; $('osWin').hidden=true; e.hidden=false; e.classList.remove('pop'); void e.offsetWidth; e.classList.add('pop');
  FZ.on=true; FZ.last=performance.now(); clearInterval(FZ.timer); FZ.timer=setInterval(fzTick,250); fzRender(false); fzHelp(); }
function fzClose(){ FZ.on=false; clearInterval(FZ.timer); FZ.anims=[]; cancelAnimationFrame(FZ.raf); FZ.raf=0; const a=document.activeElement; if(a&&a.blur&&FZ.el&&FZ.el.contains(a)) a.blur(); if(FZ.el) FZ.el.hidden=true; if(FZ.page&&FZ.page.close) try{ FZ.page.close(); }catch(e){} }
const fzOpenNow=()=>FZ.on&&MENU.o&&MENU.o.os==='fz';
{ const om=openMenu; openMenu=function(o){ if(FZ.on&&o&&o.os!=='fz') fzClose(); return om.apply(this,arguments); }; }
// leave the laptop and do something out in the city (a waypoint, a job): Firesox and 6ixOS both close first
function fzLeave(fn){ if(fzOpenNow()) closeMenu(true); setTimeout(()=>{ if(OS.on) osShut(); if(fn) fn(); },20); }

// ================= pages =================
function fzSiteOf(host){ return FZ.sites[host]||null; }
function fzRender(keep){ const T=fzTab(), H=T.h[T.i], R=fzParse(H.u), pg=$('fzPg'), S=$('fzS'); if(!pg) return;
  const sc=keep?pg.scrollTop:H.sc||0, oldSel=keep?FZ.sel:-1, oldKey=keep&&FZ.nav[FZ.sel]?FZ.nav[FZ.sel].go||'':'';
  if(FZ.page&&FZ.page.close) try{ FZ.page.close(); }catch(e){}
  const site=fzSiteOf(R.host); let P=null; FZN=[]; FZ.anims=[];
  try{ P=site?site.page(R.path,R.q,R):fzNotFound(R); }catch(e){ console.error('Firesox',R.url,e); P=fzOops(R); }
  if(!P) P=fzNotFound(R);
  FZ.nav=FZN; FZN=null; FZ.page=P; T.t=P.t||(site&&site.nm)||R.host; T.host=R.host;
  S.className='fzsite '+(P.cls||site&&site.cls||''); S.innerHTML=P.h||'';
  pg.scrollTop=sc; FZ.sel=-1; FZ.hov=-1;
  if(keep&&oldSel>=0&&oldSel<FZ.nav.length) FZ.sel=oldSel; else if(keep&&oldKey){ const j=FZ.nav.findIndex(o=>o.go===oldKey); if(j>=0) FZ.sel=j; }
  if(P.after) try{ P.after(S); }catch(e){ console.error('Firesox after',e); }
  fzChrome(); fzPaint(false); fzLinkTip(); fzAnimGo(); }
function fzChrome(){ const T=fzTab(), H=T.h[T.i], R=fzParse(H.u), U=$('fzU'), site=fzSiteOf(R.host);
  if(document.activeElement!==U) U.value=R.host==='start.firesox'?'':'https://'+R.url; U.placeholder='Search with Hoser or type an address';
  $('fzBk').classList.toggle('off',T.i<=0); $('fzFw').classList.toggle('off',T.i>=T.h.length-1);
  $('fzStar').classList.toggle('on',fzD().bk.includes(R.host));
  const L=$('fzTabs'); L.innerHTML=FZ.tabs.map((t,i)=>{ const h=fzParse(t.h[t.i].u).host, s=fzSiteOf(h); return `<div class="fztab${i===FZ.ti?' on':''}" data-i="${i}" title="${fzE(t.t)}">${fzFav(s,h)}<span>${fzE(t.t)}</span>${FZ.tabs.length>1?`<i class="fztx" title="Close tab (X)">${FZSVG.x}</i>`:''}</div>`; }).join('');
  const bm=['hoser.6ix','cp6news.ca','dailybun.6ix','bayst.6ix','coldmail.6ix','rakoon.6ix','autotrader6ix.ca','skyhook.aero','toquepress.6ix'].concat(fzD().bk.filter(h=>!['hoser.6ix','cp6news.ca','dailybun.6ix','bayst.6ix','coldmail.6ix','rakoon.6ix','autotrader6ix.ca','skyhook.aero','toquepress.6ix'].includes(h)));
  $('fzBm').innerHTML=bm.filter(h=>FZ.sites[h]).map(h=>{ const s=FZ.sites[h]; return `<a data-u="${h}" title="${fzE(s.desc||s.nm)}">${fzFav(s,h)}${fzE(s.short||s.nm)}</a>`; }).join('');
  if(site&&site.nm) $('fzLink').textContent=''; }
function fzFav(s,h){ if(!s) return `<i class="fzfi" style="background:#555">${FZSVG.globe}</i>`; return `<i class="fzfi" style="background:${s.col||'#555'}">${s.fav||fzE((s.nm||h)[0])}</i>`; }
// moving between pages
function fzPush(u){ const T=fzTab(), H=T.h[T.i]; H.sc=$('fzPg')?$('fzPg').scrollTop:0; T.h.length=T.i+1; T.h.push({u:fzParse(u).url||'start.firesox',sc:0}); T.i++; if(T.h.length>40){ T.h.shift(); T.i--; } }
function fzGo(u){ if(!u) return; fzPush(u); uiSnd('select'); fzRender(false); }
function fzRedirect(u){ const T=fzTab(); T.h[T.i]={u:fzParse(u).url,sc:0}; fzRender(false); }
function fzBack(){ const T=fzTab(); if(T.i<=0) return false; T.h[T.i].sc=$('fzPg').scrollTop; T.i--; uiSnd('back'); fzRender(false); return true; }
function fzFwd(){ const T=fzTab(); if(T.i>=T.h.length-1) return false; T.h[T.i].sc=$('fzPg').scrollTop; T.i++; uiSnd('select'); fzRender(false); return true; }
function fzTabSel(i){ if(i<0||i>=FZ.tabs.length||i===FZ.ti) return; fzTab().h[fzTab().i].sc=$('fzPg').scrollTop; FZ.ti=i; uiSnd('move'); fzRender(false); }
function fzTabNew(u){ fzTab().h[fzTab().i].sc=$('fzPg').scrollTop; if(FZ.tabs.length>=6) FZ.tabs.splice(FZ.ti===0?1:0,1); FZ.tabs.push(fzNewTab(u)); FZ.ti=FZ.tabs.length-1; uiSnd('select'); fzRender(false); }
function fzTabClose(i){ if(FZ.tabs.length<2) return; FZ.tabs.splice(i,1); if(FZ.ti>=FZ.tabs.length||FZ.ti>i) FZ.ti=Math.max(0,FZ.ti-1); uiSnd('back'); fzRender(false); }
function fzStar(){ const h=fzParse(fzTab().h[fzTab().i].u).host, B=fzD().bk; if(!FZ.sites[h]||h==='start.firesox') return; const i=B.indexOf(h); if(i>=0){ B.splice(i,1); fzMsg('Bookmark removed'); } else { if(B.length>=6) B.shift(); B.push(h); fzMsg('Bookmarked: '+FZ.sites[h].nm); } uiSnd('select'); fzChrome(); }
// what the address bar does with what you typed: a site you know, a page on one, or a search
function fzTyped(t){ t=String(t||'').trim(); if(!t) return; const R=fzParse(t);
  if(FZ.sites[R.host]) return fzGo(R.url); const s=Object.values(FZ.sites).find(s=>!s.hide&&(s.nm.toLowerCase()===t.toLowerCase()||(s.short||'').toLowerCase()===t.toLowerCase()));
  if(s) return fzGo(s.host); const w=t.toLowerCase().replace(/\s+/g,''), h=/^[a-z0-9-]{3,}$/.test(w)&&Object.keys(FZ.sites).find(k=>!FZ.sites[k].hide&&k.split('.')[0]===w);
  if(h) return fzGo(h); if(/^[a-z0-9-]+\.[a-z0-9.]+(\/.*)?$/i.test(t)) return fzGo(R.url); fzGo('hoser.6ix/search?'+fzQ({q:t})); }

// ================= links: activate, focus, move =================
function fzAct(i,mouse){ const o=FZ.nav[i]; if(!o) return;
  if(o.inp){ const el=$('fzS').querySelector(`[data-fz="${i}"]`); if(!el) return; if(inputMode==='pad'&&!mouse){ if(o.padFn) o.padFn(); else fzMsg(o.padMsg||'Typing needs a keyboard. Pick a suggestion instead.'); return; } el.focus(); return; }
  if(o.dis){ uiSnd('error'); if(o.why) fzMsg(o.why); return; }
  if(o.go){ fzGo(o.go); return; }
  if(o.fn){ let r; try{ r=o.fn(); }catch(e){ console.error('Firesox',e); r=false; } if(r!=='quiet') uiSnd(r===false?'error':'select'); if(r!=='keep'&&r!=='quiet'&&FZ.on&&!o.gone) fzRender(true); } }
function fzEls(){ return [...$('fzS').querySelectorAll('[data-fz]')].filter(el=>el.offsetParent!==null||el.getClientRects().length); }
function fzPaint(scroll){ const S=$('fzS'); if(!S) return; for(const el of S.querySelectorAll('.fzf')) el.classList.remove('fzf');
  const el=FZ.sel>=0?S.querySelector(`[data-fz="${FZ.sel}"]`):null; if(el){ el.classList.add('fzf'); if(scroll) fzSee(el); } fzLinkTip(); }
function fzSee(el){ const pg=$('fzPg'), r=el.getBoundingClientRect(), p=pg.getBoundingClientRect(), pad=40;
  if(r.top<p.top+pad) pg.scrollTop-=p.top+pad-r.top; else if(r.bottom>p.bottom-pad) pg.scrollTop+=Math.min(r.bottom-p.bottom+pad,r.top-p.top-pad); }
// arrows and the stick: the nearest link that way (or, with nothing that way, scroll)
function fzMove(dx,dy){ const L=fzEls(), pg=$('fzPg'), pr=pg.getBoundingClientRect(); if(!L.length){ pg.scrollTop+=dy*140; return; }
  const cur=FZ.sel>=0?$('fzS').querySelector(`[data-fz="${FZ.sel}"]`):null;
  if(!cur||!cur.getClientRects().length){ const vis=L.filter(el=>{ const r=el.getBoundingClientRect(); return r.bottom>pr.top+10&&r.top<pr.bottom-10; }); const el=dy<0&&vis.length?vis[vis.length-1]:vis[0]||L[0]; FZ.sel=+el.dataset.fz; uiSnd('move'); fzPaint(true); return; }
  const a=cur.getBoundingClientRect(), ax=a.left+a.width/2, ay=a.top+a.height/2; let best=null, bs=1e9;
  for(const el of L){ if(el===cur) continue; const r=el.getBoundingClientRect(), bx=r.left+r.width/2, by=r.top+r.height/2;
    let along, side;
    if(dy){ along=dy>0?r.top-a.bottom+2:a.top-r.bottom+2; if(along<-a.height*.45) continue; const ov=Math.min(a.right,r.right)-Math.max(a.left,r.left); side=ov>0?Math.abs(bx-ax)*.2:Math.abs(bx-ax); along=Math.max(0,along); }
    else { along=dx>0?r.left-a.right+2:a.left-r.right+2; if(along<-a.width*.3) continue; const ov=Math.min(a.bottom,r.bottom)-Math.max(a.top,r.top); side=ov>4?Math.abs(by-ay)*.2:Math.abs(by-ay)+8; along=Math.max(0,along); }
    const s=along+side*(dy?1.6:3); if(s<bs){ bs=s; best=el; } }
  if(dy&&best){ const r=best.getBoundingClientRect(); if(dy>0&&r.top>pr.bottom+260&&a.bottom<pr.bottom-20){ pg.scrollTop+=200; return; } if(dy<0&&r.bottom<pr.top-260&&a.top>pr.top+20){ pg.scrollTop-=200; return; } }
  if(!best){ if(dy) pg.scrollTop+=dy*160; return; }
  FZ.sel=+best.dataset.fz; uiSnd('move'); fzPaint(true); }
function fzTabMove(d){ const L=fzEls(); if(!L.length) return; let k=L.findIndex(el=>+el.dataset.fz===FZ.sel); k=k<0?(d>0?0:L.length-1):(k+d+L.length)%L.length; FZ.sel=+L[k].dataset.fz; uiSnd('move'); fzPaint(true); }
function fzLinkTip(){ const el=$('fzLink'); if(!el) return; const i=FZ.hov>=0?FZ.hov:FZ.sel, o=FZ.nav[i];
  if(FZ.msgT>0){ el.textContent=FZ.msg; el.className='msg'; return; } el.className=''; el.textContent=o?(o.go?'https://'+fzParse(o.go).url:o.tip||''):''; }
function fzMsg(t){ FZ.msg=t; FZ.msgT=2.6; fzLinkTip(); }
function fzHelp(){ const el=$('fzHelp'); if(!el) return; const pad=inputMode==='pad', k=(p,kb)=>pad?`<kbd class="pad pad-${p}">${p}</kbd>`:`<kbd>${kb}</kbd>`;
  el.innerHTML=pad?`<kbd class="pad">✥</kbd> move · ${k('A')} open · ${k('B')} back · <kbd class="pad">LB</kbd><kbd class="pad">RB</kbd> tabs · ${k('Y')} home · ${k('X')} new tab · <kbd class="pad">R</kbd> scroll · <kbd class="pad">☰</kbd> close`
    :`<kbd>Tab</kbd><kbd>↑↓←→</kbd> move · <kbd>Enter</kbd> open · <kbd>Backspace</kbd> back · <kbd>Q</kbd><kbd>E</kbd> tabs · <kbd>T</kbd> new tab · <kbd>/</kbd> address · <kbd>Esc</kbd> close`; FZ.hm=inputMode; }

// ================= keyboard and controller =================
// typing in a box on a page (or the address bar): the keys go to the box, not the game
addEventListener('keydown',e=>{ if(!FZ.on) return; const a=document.activeElement; if(!a||!a.classList||!a.classList.contains('fzin')||!FZ.el.contains(a)) return;
  const c=e.code;
  if(c==='Escape'){ e.preventDefault(); a.blur(); if(a.id==='fzU') fzChrome(); }
  else if(c==='Enter'||c==='NumpadEnter'){ e.preventDefault(); if(e.repeat){ e.stopImmediatePropagation(); return; } const v=a.value; if(a.id==='fzU'){ a.blur(); fzTyped(v); } else { const o=FZ.nav[+a.dataset.fz]; a.blur(); if(o&&o.inp){ let r; try{ r=o.inp(v,a); }catch(er){ console.error(er); } if(r!=='keep'&&FZ.on) fzRender(true); } } }
  else if(c==='Tab'){ e.preventDefault(); a.blur(); fzTabMove(e.shiftKey?-1:1); }
  e.stopImmediatePropagation(); },true);
addEventListener('keyup',e=>{ if(!FZ.on) return; const a=document.activeElement; if(a&&a.classList&&a.classList.contains('fzin')) e.stopImmediatePropagation(); },true);
// (Chrome keeps Ctrl+T, Ctrl+W and F5 for itself, and Ctrl+W would close the game: so Firesox uses plain keys instead)
function fzKey(e){ const c=e.code; if(FZ.hm!=='kb') fzHelp(); if(e.ctrlKey||e.metaKey) return;
  if(e.altKey){ if(c==='ArrowLeft') fzBack(); else if(c==='ArrowRight') fzFwd(); else if(c==='Home') fzGo('start.firesox'); return; }
  if(FZ.page&&FZ.page.key&&FZ.page.key(c,e)) return;
  if(c==='Tab'){ fzTabMove(e.shiftKey?-1:1); return; }
  if(c==='ArrowUp'||c==='KeyW') fzMove(0,-1); else if(c==='ArrowDown'||c==='KeyS') fzMove(0,1); else if(c==='ArrowLeft'||c==='KeyA') fzMove(-1,0); else if(c==='ArrowRight'||c==='KeyD') fzMove(1,0);
  else if(c==='PageDown'){ $('fzPg').scrollTop+=$('fzPg').clientHeight*.85; }
  else if(c==='PageUp'){ $('fzPg').scrollTop-=$('fzPg').clientHeight*.85; }
  else if(c==='Home'){ $('fzPg').scrollTop=0; } else if(c==='End'){ $('fzPg').scrollTop=1e6; }
  else if(c==='Enter'||c==='NumpadEnter'||c==='Space'){ if(e.repeat) return; if(FZ.sel>=0) fzAct(FZ.sel); else if(c==='Space') $('fzPg').scrollTop+=$('fzPg').clientHeight*.85; else fzMove(0,1); }
  else if(c==='Backspace'){ if(!fzBack()) uiSnd('error'); }
  else if(c==='KeyQ') fzTabSel((FZ.ti-1+FZ.tabs.length)%FZ.tabs.length); else if(c==='KeyE') fzTabSel((FZ.ti+1)%FZ.tabs.length);
  else if(c==='KeyT') fzTabNew(); else if(c==='KeyX'){ if(FZ.tabs.length>1) fzTabClose(FZ.ti); else uiSnd('error'); }
  else if(c==='KeyH') fzGo('start.firesox'); else if(c==='KeyR'){ fzRender(true); fzMsg('Reloaded'); } else if(c==='KeyB') fzStar();
  else if(c==='Slash'||c==='KeyL'){ const U=$('fzU'); U.focus(); }
  else if(c==='Escape'||c==='KeyP') closeMenu(); }
// stop F5 from reloading the whole game while you browse
addEventListener('keydown',e=>{ if(FZ.on&&(e.code==='F5'||((e.ctrlKey||e.metaKey)&&e.code==='KeyR'))){ e.preventDefault(); fzRender(true); fzMsg('Reloaded'); } },true);
function fzPad(edge,ly){ if(FZ.hm!=='pad'&&inputMode==='pad') fzHelp();
  if(FZ.page&&FZ.page.pad&&FZ.page.pad(edge)) return;
  if(edge(12)) fzMove(0,-1); if(edge(13)) fzMove(0,1); if(edge(14)) fzMove(-1,0); if(edge(15)) fzMove(1,0);
  if(edge(0)){ if(FZ.sel>=0) fzAct(FZ.sel); else fzMove(0,1); }
  else if(edge(1)){ if(!fzBack()) closeMenu(); }
  else if(edge(9)) closeMenu();
  if(edge(4)) fzTabSel((FZ.ti-1+FZ.tabs.length)%FZ.tabs.length); if(edge(5)) fzTabSel((FZ.ti+1)%FZ.tabs.length);
  if(edge(3)) fzGo('start.firesox'); if(edge(2)) fzTabNew();
  // the left stick moves between links (with a repeat), the right stick and the triggers scroll
  const lx=PAD.lx||0; FZ.navT-=1/60;
  if(Math.abs(ly)>.55||Math.abs(lx)>.6){ if(FZ.navT<=0){ if(Math.abs(ly)>=Math.abs(lx)) fzMove(0,ly>0?1:-1); else fzMove(lx>0?1:-1,0); FZ.navT=.2; } } else FZ.navT=0;
  const pg=$('fzPg'), sc=(PAD.ry||0)*16+((PAD.rt||0)-(PAD.lt||0))*22; if(Math.abs(sc)>.5) pg.scrollTop+=sc; }
{ const mi=menuInput; menuInput=function(e){ if(fzOpenNow()) return fzKey(e); return mi(e); }; }
{ const mp=menuPad; menuPad=function(edge,ly){ if(fzOpenNow()) return fzPad(edge,ly); return mp(edge,ly); }; }

// ================= the clock while the browser is open: live prices, the status line, canvases =================
function fzTick(){ if(!FZ.on||!fzOpenNow()){ if(FZ.on&&!OS.on) fzClose(); return; } const now=performance.now(), dt=Math.min(1,(now-FZ.last)/1000); FZ.last=now;
  fzD().mx+=dt; if(FZ.msgT>0){ FZ.msgT-=dt; if(FZ.msgT<=0) fzLinkTip(); }
  if(FZ.hm!==inputMode) fzHelp();
  FZ.rr-=dt; if(FZ.page&&FZ.page.tick) try{ FZ.page.tick($('fzS'),dt); }catch(e){ console.error('Firesox tick',e); FZ.page.tick=null; }
  if(FZ.page&&FZ.page.every&&FZ.rr<=0){ FZ.rr=FZ.page.every; if(document.activeElement&&document.activeElement.classList.contains('fzin')) return; fzRender(true); } }
// a canvas on the page that animates while you can see it: fzAnim(canvas, (ctx,w,h,t,dt)=>{...})
function fzAnim(cv,fn,o){ FZ.anims.push(Object.assign({cv,fn,t:0,on:true},o||{})); }
function fzAnimGo(){ cancelAnimationFrame(FZ.raf); FZ.raf=0; if(!FZ.anims.length) return; let last=performance.now();
  const loop=now=>{ if(!FZ.on||!FZ.anims.length){ FZ.raf=0; return; } const dt=Math.min(.1,(now-last)/1000); last=now; const pr=$('fzPg').getBoundingClientRect();
    for(const A of FZ.anims){ const cv=A.cv; if(!cv.isConnected) continue; const r=cv.getBoundingClientRect(); if(r.bottom<pr.top||r.top>pr.bottom) continue; if(A.on) A.t+=dt; else if(A.drawn) continue;
      try{ A.fn(cv.getContext('2d'),cv.width,cv.height,A.t,dt,A); A.drawn=true; }catch(e){ console.error('Firesox canvas',e); A.on=false; A.drawn=true; } }
    FZ.raf=requestAnimationFrame(loop); };
  FZ.raf=requestAnimationFrame(loop); }

// ================= built-in pages: the start page, Hoser search, errors, about =================
function fzNotFound(R){ return {t:'Server not found',cls:'fzerr',h:`<div class="fzerrb">${FZLOGO}<h1>Hmm. We can't find that site.</h1><p>We can't connect to the server at <b>${fzE(R.host)}</b>.</p><ul><li>Check the address for typing errors, like <i>ww.example.6ix</i> instead of <i>www.example.6ix</i>.</li><li>If it's a Toronto condo pre-sale site, it may not exist yet. It may never exist.</li><li>Try searching for it with Hoser.</li></ul>
  <div class="fzerrbt">${fzB(()=>{ fzGo('hoser.6ix/search?'+fzQ({q:R.host.split('.')[0]})); return 'quiet'; },'Search Hoser for “'+fzE(R.host.split('.')[0])+'”','fzbtn')} ${fzA('start.firesox','Go to the start page','fzbtn ghost')}</div></div>`}; }
function fzOops(R){ return {t:'Page crashed',cls:'fzerr',h:`<div class="fzerrb">${FZLOGO}<h1>Well, this is embarrassing.</h1><p>Firesox tripped over its own socks loading <b>${fzE(R.url)}</b>.</p><div class="fzerrbt">${fzB(()=>{},'Try again','fzbtn')} ${fzA('start.firesox','Start page','fzbtn ghost')}</div></div>`}; }
// the search index: every site's own pages, found by words in the title and description
function fzSearch(q){ const W=String(q||'').toLowerCase().split(/[^a-z0-9$#.']+/).filter(w=>w.length>1&&!['the','and','for','of','in','a','to'].includes(w)); if(!W.length) return [];
  const out=[]; for(const h in FZ.sites){ const s=FZ.sites[h]; if(s.hide) continue; let L=[{u:h,t:s.nm,d:s.desc||''}]; if(s.idx) try{ L=L.concat(s.idx()||[]); }catch(e){}
    for(const it of L){ const T=(it.t||'').toLowerCase(), D=(it.d||'').toLowerCase()+' '+(it.k||'').toLowerCase(); let sc=0; for(const w of W){ if(T.includes(w)) sc+=3; if(D.includes(w)) sc+=1; } if(sc) out.push(Object.assign({sc:sc+(it.u===h?1.5:0),s},it)); } }
  return out.sort((a,b)=>b.sc-a.sc).slice(0,24); }
const FZTREND=['butter tarts','raccoon','condo prices','Relief Line','Burger Baron stock','Jaybirds','Gardiner closed','sports car','helicopter for sale','weather','LongShot','Maple Air'];
fzSite('hoser.6ix',{nm:'Hoser',short:'Hoser',col:'linear-gradient(135deg,#d7262e,#8a1a20)',fav:'<b style="font:900 11px Archivo;color:#fff">H</b>',desc:'Search the 6ix. Take off, eh.',
  page(path,q){ const Q=q.q||'', R=path==='search'&&Q?fzSearch(Q):null, logo='<span class="hsr-logo"><b>H</b>oser</span>';
    if(!R){ return {t:'Hoser',cls:'hsr',h:`<div class="hsr-home">${logo}<div class="hsr-box">${fzI('Search the 6ix',v=>{ if(v.trim()) fzGo('hoser.6ix/search?'+fzQ({q:v.trim()})); return 'keep'; },'hsr-in')}</div><p class="hsr-lead">Trending in Toronto</p><div class="hsr-chips">${FZTREND.map(t=>fzA('hoser.6ix/search?'+fzQ({q:t}),fzE(t),'hsr-chip')).join('')}</div><p class="hsr-foot">Hoser · searching the 6ix since the internet came to Scarborough</p></div>`}; }
    const n=R.length, secs=(.08+(fzHash(Q)%60)/1000).toFixed(2);
    return {t:Q+' · Hoser',cls:'hsr',h:`<div class="hsr-top">${fzA('hoser.6ix',logo,'hsr-sm')}<div class="hsr-box sm">${fzI('Search the 6ix',v=>{ if(v.trim()) fzGo('hoser.6ix/search?'+fzQ({q:v.trim()})); return 'keep'; },'hsr-in',Q)}</div></div>
      <div class="hsr-res"><p class="hsr-n">About ${n?n*fzHash(Q)%900+n*1000:0} results (${secs} seconds)</p>${n?R.map(r=>`<div class="hsr-r"><cite>${fzFav(r.s,r.s.host)}<span>${fzE(r.s.nm)}</span> · https://${fzE(fzParse(r.u).url)}</cite>${fzA(r.u,fzE(r.t),'hsr-t')}<p>${fzE((r.d||'').slice(0,190))}</p></div>`).join('')
        :`<div class="hsr-none"><h3>Your search, “${fzE(Q)}”, didn't match anything.</h3><p>Try fewer words, or something more Toronto. People are searching for:</p><div class="hsr-chips">${FZTREND.slice(0,8).map(t=>fzA('hoser.6ix/search?'+fzQ({q:t}),fzE(t),'hsr-chip')).join('')}</div></div>`}</div>`}; }});
fzSite('about.firesox',{nm:'About Firesox',hide:true,col:'#ff7a1a',fav:'<b style="font:900 10px Archivo;color:#fff">F</b>',page(){ return {t:'About Firesox',cls:'fzabout',h:`<div class="fzab">${FZLOGO}<h1>Firesox</h1><p class="v">Version 6.0 · “Toasty Toes” edition</p><p>Firesox is made by a small team of volunteers and one fox who refuses to wear shoes. It blocks pop-ups, most trackers, and every ad for Relief Line Residences except the ones that got through.</p><p>Keys: Tab or the arrows move between links · Enter opens · Backspace goes back · Q and E switch tabs · T new tab · X closes a tab · / types an address · H home · R reload · B bookmark · Esc closes Firesox.</p><p>Controller: ✥ move · A open · B back · LB/RB switch tabs · Y home · X new tab · right stick scroll.</p>${fzA('start.firesox','Back to the start page','fzbtn')}</div>`}; }});
// the start page: search, your sites, today's headlines, the market, the weather
fzSite('start.firesox',{nm:'Firesox Start',hide:true,col:'#ff7a1a',fav:'<b style="font:900 10px Archivo;color:#fff">F</b>',
  page(){ const tiles=['cp6news.ca','dailybun.6ix','bayst.6ix','coldmail.6ix','rakoon.6ix','autotrader6ix.ca','skyhook.aero','fleecebank.ca','condos6ix.ca','hustle6ix.ca','forklift.6ix','weathereh.ca','6ixradio.fm','toquepress.6ix','loonieheart.6ix','longshot.bet'].filter(h=>FZ.sites[h]);
    const hr=CLOCK.h, greet=hr<5?'Up late':hr<12?'Good morning':hr<17?'Good afternoon':'Good evening', who=ONL.on?'':', Dev';
    const news=typeof fzNewsTop==='function'?fzNewsTop(4):[], mk=typeof fzMovers==='function'?fzMovers(4):[], unread=typeof fzMailUnread==='function'?fzMailUnread():0;
    const w=PHONE_API.weather();
    return {t:'New tab',cls:'fzst0',h:`<div class="st-hero"><div class="st-brand">${FZLOGO}<b>Firesox</b></div><p class="st-hi">${greet}${who}. It's ${clockStr(CLOCK.h)} in the 6ix.</p>
      <div class="hsr-box st">${fzI('Search with Hoser or type an address',v=>{ fzTyped(v); return 'keep'; },'hsr-in')}</div></div>
      <div class="st-tiles">${tiles.map(h=>{ const s=FZ.sites[h]; return fzA(h,`<span class="st-ic" style="background:${s.col}">${s.fav||''}</span><span>${fzE(s.short||s.nm)}</span>${h==='coldmail.6ix'&&unread?`<i class="st-badge">${unread}</i>`:''}`,'st-tile',s.desc); }).join('')}</div>
      <div class="st-cols"><div class="st-card"><h3>Top stories ${fzA('cp6news.ca','CP6 News ›','st-more')}</h3>${news.map(n=>fzA(n.u,`<span class="st-tag" style="background:${n.c||'#d7262e'}">${fzE(n.tag)}</span><b>${fzE(n.t)}</b>`,'st-news')).join('')||'<p class="st-dim">The news is warming up.</p>'}</div>
        <div class="st-side"><div class="st-card st-wx">${fzA('weathereh.ca',`<b>${w.temp}°</b><span>${fzE(({clear:'Clear',cloudy:'Cloudy',rain:'Rain',storm:'Storm',fog:'Fog',snow:'Snow'})[w.cond]||w.cond)} · feels ${w.feels}°<br>Toronto · wind ${w.wind} km/h</span>`,'st-wxa')}</div>
          <div class="st-card"><h3>Markets ${fzA('bayst.6ix','Bay St. ›','st-more')}</h3>${mk.map(m=>fzA('bayst.6ix/q/'+m.s,`<b>${m.s}</b><span>${fzM(m.p)}</span><em class="${m.c>=0?'up':'dn'}">${m.c>=0?'▲':'▼'} ${Math.abs(m.c).toFixed(2)}%</em>`,'st-mk')).join('')}</div></div></div>
      <p class="st-foot">${fzA('about.firesox','About Firesox')} · Firesox respects your privacy, mostly.</p>`}; }});

// ================= pictures for the browser itself =================
const FZSVG={back:'<svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg>',fwd:'<svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg>',
  rel:'<svg viewBox="0 0 24 24"><path d="M19.5 12a7.5 7.5 0 1 1-2.2-5.3M19.5 4.5v4h-4"/></svg>',home:'<svg viewBox="0 0 24 24"><path d="M4 11.5L12 5l8 6.5M6.5 10v9h11v-9"/></svg>',
  lock:'<svg viewBox="0 0 24 24"><rect x="6" y="10.5" width="12" height="9" rx="2"/><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5"/></svg>',star:'<svg viewBox="0 0 24 24"><path d="M12 4.2l2.4 4.9 5.4.8-3.9 3.8.9 5.4-4.8-2.5-4.8 2.5.9-5.4-3.9-3.8 5.4-.8z"/></svg>',
  plus:'<svg viewBox="0 0 24 24"><path d="M12 6v12M6 12h12"/></svg>',x:'<svg viewBox="0 0 24 24"><path d="M7 7l10 10M17 7L7 17"/></svg>',
  globe:'<svg viewBox="0 0 24 24" style="stroke:#fff;fill:none;stroke-width:2"><circle cx="12" cy="12" r="8"/><path d="M4 12h16M12 4c3 3 3 13 0 16M12 4c-3 3-3 13 0 16"/></svg>'};
// the logo: a fox, curled up in a striped wool sock
const FZLOGO=`<svg class="fzlogosvg" viewBox="0 0 64 64" aria-hidden="true"><defs><linearGradient id="fzg1" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffb02e"/><stop offset="1" stop-color="#ff4d1a"/></linearGradient><linearGradient id="fzg2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff6e8"/><stop offset="1" stop-color="#f0dcc0"/></linearGradient></defs>
  <circle cx="32" cy="32" r="29" fill="#1d1f3a"/><path d="M14 40c-3-10 3-22 14-25" fill="none" stroke="url(#fzg1)" stroke-width="7" stroke-linecap="round"/>
  <path d="M22 14h18v18l9 8a6.5 6.5 0 0 1-8.6 9.8l-13.6-11.1A10 10 0 0 1 22 31z" fill="url(#fzg2)"/><path d="M22 20h18M22 26h18" stroke="#d7262e" stroke-width="3.2"/><path d="M41.5 48.5l3.4-6.5" stroke="#d7262e" stroke-width="3.2"/>
  <path d="M23.5 14l3-7.5 4.2 6M33.3 12.5l4.2-6 2.8 7.5" fill="url(#fzg1)"/><path d="M23 14.5c2-3 14-3 17 0z" fill="url(#fzg1)"/><circle cx="28" cy="11.6" r="1.4" fill="#1d1f3a"/><circle cx="35.4" cy="11.6" r="1.4" fill="#1d1f3a"/><path d="M30.6 14.2l1.1 1 1.1-1z" fill="#1d1f3a"/></svg>`;

// ================= the look =================
fzCss(`
#fzw{position:absolute;left:14px;right:14px;top:12px;bottom:56px;z-index:4;display:flex;flex-direction:column;border-radius:12px;overflow:hidden;background:#22232d;box-shadow:inset 0 0 0 1px rgba(255,255,255,.12),0 24px 70px rgba(0,0,0,.55);font-family:Archivo,sans-serif;color:#f4f1ec}
#fzw[hidden]{display:none}
#fzw.pop{animation:fzpop .22s cubic-bezier(.2,.8,.2,1)}
@keyframes fzpop{from{opacity:0;transform:translateY(10px) scale(.985)}}
.fztop{flex:none;display:flex;align-items:flex-end;gap:3px;height:40px;padding:0 4px 0 10px;background:#14151c}
.fzlogo{flex:none;width:26px;height:26px;margin:0 8px 7px 0}.fzlogo svg{width:100%;height:100%}
.fztabs{display:flex;gap:2px;min-width:0;flex:0 1 auto;overflow:hidden}
.fztab{display:flex;align-items:center;gap:8px;min-width:0;width:196px;flex:0 1 196px;height:32px;padding:0 6px 0 10px;border-radius:9px 9px 0 0;font:600 12.5px/1 Archivo,sans-serif;color:rgba(255,255,255,.6);cursor:pointer;transition:background .12s}
.fztab.on{background:#22232d;color:#fff}.fztab:not(.on):hover{background:rgba(255,255,255,.06)}
.fztab span{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.fzfi{flex:none;display:inline-flex;align-items:center;justify-content:center;width:16px;height:16px;border-radius:4px;overflow:hidden;font-style:normal}
.fzfi svg{width:12px;height:12px}
.fztx{flex:none;width:20px;height:20px;border-radius:5px;display:flex;align-items:center;justify-content:center}.fztx:hover{background:rgba(255,255,255,.14)}
.fztx svg,.fznew svg,.fzb svg{width:14px;height:14px;fill:none;stroke:currentColor;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round}
.fznew{flex:none;width:28px;height:28px;margin:0 0 3px 2px;border-radius:7px;display:flex;align-items:center;justify-content:center;color:rgba(255,255,255,.75);cursor:pointer}.fznew:hover{background:rgba(255,255,255,.1)}
.fztop .osbtn{margin-left:auto;align-self:center}
.fzbar{flex:none;display:flex;align-items:center;gap:4px;height:44px;padding:0 10px;background:#22232d}
.fzb{flex:none;width:32px;height:32px;border-radius:8px;display:flex;align-items:center;justify-content:center;color:#e4e4ea;cursor:pointer}.fzb svg{width:18px;height:18px}
.fzb:hover{background:rgba(255,255,255,.1)}.fzb.off{opacity:.28;pointer-events:none}.fzb.on svg{fill:#ffc23d;stroke:#ffc23d}
.fzurl{flex:1;min-width:0;display:flex;align-items:center;gap:8px;height:32px;margin:0 4px;padding:0 14px;border-radius:16px;background:#14151c;box-shadow:inset 0 0 0 1px rgba(255,255,255,.08);cursor:text}
.fzurl:focus-within{box-shadow:inset 0 0 0 2px #ff7a1a}
.fzlock svg{width:14px;height:14px;fill:none;stroke:#7fe0a0;stroke-width:2;display:block}
.fzu{flex:1;min-width:0;background:none;border:0;outline:0;color:#f4f1ec;font:500 13.5px/1 Archivo,sans-serif}
.fzu::placeholder{color:rgba(255,255,255,.4)}
.fzbm{flex:none;display:flex;gap:2px;height:30px;padding:0 10px;align-items:center;background:#22232d;border-bottom:1px solid #0d0e12;overflow:hidden}
.fzbm a{flex:none;display:flex;align-items:center;gap:6px;padding:4px 8px;border-radius:6px;font:600 12px/1 Archivo,sans-serif;color:rgba(255,255,255,.8);cursor:pointer;white-space:nowrap}.fzbm a:hover{background:rgba(255,255,255,.1)}
.fzpg{flex:1;min-height:0;overflow-y:auto;overflow-x:hidden;background:#fff;color:#16171c;position:relative;overscroll-behavior:contain}
.fzpg::-webkit-scrollbar{width:11px}.fzpg::-webkit-scrollbar-thumb{background:rgba(0,0,0,.28);border-radius:6px;border:3px solid transparent;background-clip:padding-box}
.fzst{flex:none;height:26px;display:flex;align-items:center;justify-content:space-between;gap:16px;padding:0 12px;background:#14151c;font:600 11.5px/1 Archivo,sans-serif;color:rgba(255,255,255,.62);white-space:nowrap}
#fzLink{min-width:0;overflow:hidden;text-overflow:ellipsis}#fzLink.msg{color:#ffc23d}
.fzst kbd{display:inline-block;min-width:18px;height:18px;margin-right:2px;padding:0 5px;border-radius:5px;background:rgba(255,255,255,.88);color:#111;font:800 10.5px/18px Archivo,sans-serif;text-align:center}
.fzst kbd.pad{background:#3a3d44;color:#fff;border-radius:999px;box-shadow:none}
.fzsite{min-height:100%;font:15px/1.5 Archivo,system-ui,sans-serif;color:#16171c;text-align:left;-webkit-user-select:text;user-select:text}
:where(.fzsite) a,:where(.fzsite) button{cursor:pointer;color:inherit;text-decoration:none}
:where(.fzsite) button{font:inherit;border:0;background:none;padding:0;text-align:inherit}
.fzsite p{margin:0 0 .8em}.fzsite h1,.fzsite h2,.fzsite h3,.fzsite h4{margin:0}
.fzsite .fzf{outline:3px solid #ff7a1a!important;outline-offset:2px;border-radius:6px;box-shadow:0 0 0 6px rgba(255,122,26,.18)}
.fzsite .dis{opacity:.45;cursor:not-allowed}
.fzsite input.fzin{font:inherit;outline:0}
.fzbtn{display:inline-flex;align-items:center;gap:8px;padding:10px 18px;border-radius:10px;background:#ff7a1a;color:#fff!important;font:700 14px/1 Archivo,sans-serif}
.fzbtn.ghost{background:none;box-shadow:inset 0 0 0 2px #ff7a1a;color:#e85d0c!important}
.fzerr,.fzabout{background:#f3f1ee}
.fzerrb,.fzab{max-width:620px;margin:0 auto;padding:70px 30px}.fzerrb svg,.fzab svg{width:80px;height:80px}
.fzerrb h1,.fzab h1{margin:18px 0 10px;font:800 30px/1.15 Archivo,sans-serif}.fzerrb ul{margin:0 0 24px;padding-left:20px;color:#4a4b52}.fzerrb li{margin:4px 0}.fzab .v{color:#888;font-weight:600}
.fzerrbt{display:flex;gap:12px;flex-wrap:wrap}
/* Hoser */
.hsr{background:#fff}
.hsr-logo{font:900 46px/1 Archivo,sans-serif;font-stretch:115%;letter-spacing:-.03em;color:#2a2b33}.hsr-logo b{color:#d7262e}
.hsr-home{display:flex;flex-direction:column;align-items:center;padding:90px 30px 40px}.hsr-home .hsr-logo{font-size:84px;margin-bottom:28px}
.hsr-box{width:min(600px,100%);display:flex;align-items:center;height:50px;padding:0 22px;border-radius:25px;background:#fff;box-shadow:0 1px 6px rgba(32,33,36,.28)}
.hsr-box.sm{height:42px;width:min(560px,100%)}.hsr-in{flex:1;min-width:0;border:0;background:none;font:500 16px Archivo,sans-serif;color:#222}
.hsr-lead{margin:30px 0 10px!important;font:700 12px Archivo;letter-spacing:.12em;text-transform:uppercase;color:#888}
.hsr-chips{display:flex;flex-wrap:wrap;gap:8px;justify-content:center;max-width:640px}
.hsr-chip{padding:8px 14px;border-radius:18px;background:#f1f3f4;font:600 13.5px Archivo;color:#333}.hsr-chip:hover{background:#e4e7ea}
.hsr-foot{margin-top:50px!important;color:#999;font-size:13px}
.hsr-top{display:flex;align-items:center;gap:26px;padding:18px 28px;border-bottom:1px solid #ebebeb}.hsr-top .hsr-logo{font-size:30px}
.hsr-res{max-width:680px;padding:10px 28px 40px 150px}.hsr-n{color:#70757a;font-size:13.5px}
.hsr-r{margin:0 0 24px}.hsr-r cite{display:flex;align-items:center;gap:8px;font:500 12.5px Archivo;color:#4d5156;font-style:normal}.hsr-r cite .fzfi{width:22px;height:22px;border-radius:50%}
.hsr-t{display:inline-block;margin:4px 0 3px;font:500 20px/1.3 Archivo;color:#1a0dab}.hsr-t:hover{text-decoration:underline}.hsr-r p{margin:0;color:#4d5156;font-size:14px}
.hsr-none h3{font:600 17px Archivo;margin:10px 0}.hsr-none .hsr-chips{justify-content:flex-start;margin-top:12px}
/* the start page */
.fzst0{background:radial-gradient(ellipse 70% 50% at 70% 0%,rgba(255,122,26,.18),transparent 70%),linear-gradient(180deg,#1d1f3a,#2a1f40 60%,#3a2440);color:#f4f1ec;padding:0 0 30px}
.st-hero{display:flex;flex-direction:column;align-items:center;padding:46px 30px 26px}.st-brand{display:flex;align-items:center;gap:14px}.st-brand svg{width:64px;height:64px}.st-brand b{font:800 44px/1 Archivo;font-stretch:90%;letter-spacing:-.02em}
.st-hi{margin:12px 0 22px!important;color:rgba(255,255,255,.75);font-weight:600}
.hsr-box.st{background:rgba(255,255,255,.96)}
.st-tiles{display:grid;grid-template-columns:repeat(8,1fr);gap:8px;max-width:900px;margin:0 auto;padding:0 30px}
.st-tile{position:relative;display:flex;flex-direction:column;align-items:center;gap:8px;padding:12px 4px 10px;border-radius:12px;font:600 12px/1.2 Archivo;color:#f4f1ec;text-align:center}.st-tile:hover{background:rgba(255,255,255,.08)}
.st-ic{width:46px;height:46px;border-radius:12px;display:flex;align-items:center;justify-content:center;box-shadow:0 4px 12px rgba(0,0,0,.3)}.st-ic svg{width:28px;height:28px}.st-ic b{font-size:18px!important}
.st-badge{position:absolute;top:6px;right:22%;min-width:18px;height:18px;padding:0 5px;border-radius:9px;background:#d7262e;font:800 11px/18px Archivo;font-style:normal;color:#fff}
.st-cols{display:grid;grid-template-columns:1.5fr 1fr;gap:16px;max-width:900px;margin:26px auto 0;padding:0 30px}.st-side{display:flex;flex-direction:column;gap:16px}
.st-card{padding:16px 18px;border-radius:14px;background:rgba(255,255,255,.07);box-shadow:inset 0 0 0 1px rgba(255,255,255,.08)}
.st-card h3{display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;font:800 11px/1 Archivo;letter-spacing:.14em;text-transform:uppercase;color:rgba(255,255,255,.6)}
.st-more{font:700 12px Archivo;letter-spacing:0;text-transform:none;color:#ffb27a}
.st-news{display:block;padding:9px 0;border-top:1px solid rgba(255,255,255,.08)}.st-news b{display:block;margin-top:5px;font:650 15px/1.3 Archivo}
.st-tag{display:inline-block;padding:2px 7px;border-radius:4px;font:800 10px/1.4 Archivo;letter-spacing:.06em;text-transform:uppercase;color:#fff}
.st-wxa{display:flex;align-items:center;gap:16px}.st-wxa b{font:300 48px/1 Archivo;font-stretch:80%}.st-wxa span{font:600 13px/1.4 Archivo;color:rgba(255,255,255,.75)}
.st-mk{display:grid;grid-template-columns:60px 1fr auto;gap:8px;align-items:center;padding:7px 0;border-top:1px solid rgba(255,255,255,.08);font:600 13.5px Archivo}
.st-mk em{font-style:normal;font-weight:700}.st-mk .up,.st-mk em.up{color:#6fe39a}.st-mk em.dn{color:#ff7b7b}
.st-dim{color:rgba(255,255,255,.5)}.st-foot{text-align:center;margin-top:26px!important;color:rgba(255,255,255,.45);font-size:12.5px}.st-foot a{color:rgba(255,255,255,.75)}
.fzst0 .fzf{outline-color:#ffb27a!important}
@media (max-width:1100px){.st-tiles{grid-template-columns:repeat(6,1fr)}.hsr-res{padding-left:28px}}
#os .osicons{flex-wrap:wrap;max-height:calc(100% - 120px);align-content:flex-start}
`);
