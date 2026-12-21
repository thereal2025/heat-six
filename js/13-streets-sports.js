// Heat Six · Render distance, car doors, roadblocks, the SkyLid Centre and sports results.
// ================= render distance (phone Settings) and filling in what the sniper scope looks at =================
// Traffic and people only exist in a ring around you; this setting widens that ring (and the haze). Through a scope,
// people and cars you can't see are quietly moved to the spot you're looking at, so there's always someone down there.
const RDIST={near:{r:180,fog:.75,lb:'Near'},normal:{r:240,fog:1,lb:'Normal'},far:{r:380,fog:1.35,lb:'Far'},max:{r:560,fog:1.8,lb:'Max'}};
const rdist=()=>RDIST[SETT.render]||RDIST.normal;
const POPF={x:0,z:0,on:false,t:0,tick:0}, POPFR=new THREE.Frustum(), POPM=new THREE.Matrix4(), POPS=new THREE.Sphere(new THREE.Vector3(),2.2);
function popSeen(x,y,z){ POPS.center.set(x,y,z); return POPFR.intersectsSphere(POPS); }
function popFocusTick(dt){
  const scoped=state==='play'&&P.scoped&&P.mode==='foot';
  if(!scoped){ if(POPF.on){ POPF.t-=dt; if(POPF.t<=0) POPF.on=false; } return; }
  POPF.tick-=dt; if(POPF.tick>0) return; POPF.tick=.45;
  const R=aimRay(); let t=R.dy<-.01?R.oy/-R.dy:520; t=Math.min(t,rdist().r*2.2); const fx=R.ox+R.dx*t, fz=R.oz+R.dz*t;
  if(hyp(fx-P.x,fz-P.z)<70) return; // close enough: the normal ring already covers it
  POPF.x=fx; POPF.z=fz; POPF.on=true; POPF.t=12;
  camera.updateMatrixWorld(); POPM.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse); POPFR.setFromProjectionMatrix(POPM);
  let moved=0; const have=peds.reduce((n,p)=>n+(hyp(p.x-fx,p.z-fz)<110?1:0),0); if(have>=16) moved=4; // a crowd, not the whole city
  for(const p of peds){ if(moved>=4) break; if(p.state!=='walk') continue;
    if(hyp(p.x-fx,p.z-fz)<75||hyp(p.x-P.x,p.z-P.z)<30||popSeen(p.x,1,p.z)) continue;
    placePed(p,fx,fz,0,75); if(hyp(p.x-fx,p.z-fz)<110) moved++; }
  if(isLand(fx,fz)){ let mv=vehicles.reduce((n,v)=>n+(v.role==='traffic'&&hyp(v.pos.x-fx,v.pos.z-fz)<110?1:0),0)>=8?2:0;
    for(const v of vehicles){ if(mv>=2) break; if(v.role!=='traffic'||!v.driver||v.isPlayer||v.s.custom||v.wrecked) continue;
      if(hyp(v.pos.x-fx,v.pos.z-fz)<90||hyp(v.pos.x-P.x,v.pos.z-P.z)<40||popSeen(v.pos.x,1,v.pos.z)) continue;
      if(placeOnRoad(v,fx,fz,10,90)) mv++; } }
}
// is this spot still wanted? near you (within the render ring) or near where the scope was looking
function popKeep(x,z,pp,r){ return hyp(x-pp.x,z-pp.z)<=r||(POPF.on&&hyp(x-POPF.x,z-POPF.z)<130); }
mod({ update(dt){ popFocusTick(dt); } });

// ================= getting out of a vehicle: the door swings open and they climb out =================
// Cops, the crew, carjacked drivers and Dev all use this. Only near the camera and only when the car has (nearly) stopped;
// anywhere else people pop out like before. Each car builds its two door panels the first time one opens.
const EXIT={list:[],dev:null,doors:new Set()};
const DOORG={}, DOORHOLE=new THREE.MeshBasicMaterial({color:'#0b0c0f'}), EXIT_SIT=-1.45;
function doorSnd(kind,v){ if(HSA()) try{ HSAudio.door(kind,{x:v.pos.x,z:v.pos.z}); }catch(e){} }
function doorRig(v,side){ // side 1 = the driver's side (car-space +x), -1 = the passenger side
  if(!v||v.s.bike||v.s.custom||!v.m.cabM||v.removed) return null;
  const key=side>0?'doorL':'doorR'; if(v.m[key]) return v.m[key];
  const s=v.s; let G=DOORG[v.type];
  if(!G){ const len=clamp(s.cl*.6,.9,1.3), lo=s.bh*.84, hi=s.ch*.8;
    G=DOORG[v.type]={len,panel:new THREE.BoxGeometry(.08,lo,len).translate(0,lo/2,-len/2),glass:new THREE.BoxGeometry(.03,hi,len*.86).translate(0,lo+hi/2,-len*.5),
      hole:new THREE.BoxGeometry(.016,lo*.96,len*.96).translate(0,lo*.48,-len/2)}; }
  const fz=s.drv.z+G.len*.6, y0=CLR+s.bh*.08, piv=new THREE.Group(); piv.position.set(side*(s.w/2+.045),y0,fz); // hinged at its front edge
  const glass=new THREE.Mesh(G.glass,GLASSW); piv.add(new THREE.Mesh(G.panel,v.m.body),glass);
  if(v.m.bar&&v.m.bar.st){ const sg=G.st||(G.st=new THREE.BoxGeometry(.1,.22,G.len).translate(0,0,-G.len/2)), sm=new THREE.Mesh(sg,v.m.bar.st.material); sm.position.y=CLR+s.bh*.5-y0; piv.add(sm); } // cop / EMS / fire: the stripe is on the door too
  const hole=new THREE.Mesh(G.hole,DOORHOLE); hole.position.set(side*(s.w/2+.033),y0,fz); // the dark doorway behind it (outside the stripe, which sticks out 2 cm)
  piv.visible=hole.visible=false; v.mesh.add(piv,hole);
  return v.m[key]={v,side,piv,glass,hole,a:0,want:0,keep:false,closeAt:0,face:side>0?0:1};
}
function doorOpen(r,keep,closeAt){ r.want=1; r.keep=r.keep||keep; r.closeAt=Math.max(r.closeAt,closeAt); EXIT.doors.add(r); }
function doorTick(dt){
  const pp=playerPos();
  for(const r of EXIT.doors){ const v=r.v;
    if(v.removed){ EXIT.doors.delete(r); continue; }
    if(r.keep){ if(v.driver||v.isPlayer){ r.keep=false; r.want=0; } } // cops leave their doors open until they drive off again
    else if(time>r.closeAt) r.want=0;
    if(r.want===0&&hyp(v.pos.x-camera.position.x,v.pos.z-camera.position.z)>160) r.a=0;
    else r.a=clamp(r.a+(r.want?6:-4.2)*dt,0,1);
    const e=r.a*r.a*(3-2*r.a), open=r.a>.001, f=r.face;
    r.piv.rotation.y=-r.side*1.15*e; // swings out from the hinge
    if(r.piv.visible!==open){ r.piv.visible=r.hole.visible=open;
      v.m.cabM[f]=open?NOMAT:(v.win[f]?(v.tint?GLASST:GLASSW):NOMAT); // the side glass goes with the door
      if(!open&&hyp(v.pos.x-pp.x,v.pos.z-pp.z)<45) doorSnd('car_close',v); }
    if(open){ r.glass.visible=!!v.win[f]; const gm=v.tint?GLASST:GLASSW; if(r.glass.material!==gm) r.glass.material=gm; }
    else if(r.want===0){ r.keep=false; EXIT.doors.delete(r); }
  }
}
// who: 'off' (a cop or one of the crew), 'ped' (a driver you pulled out), 'dev'. Returns false when it's too far away to bother.
function exitAnim(v,side,who,o,opt){
  opt=opt||{};
  if(!v||v.removed||v.s.custom) return false;
  const cam=camera.position; if(hyp(v.pos.x-cam.x,v.pos.z-cam.z)>90||hyp(v.vx,v.vz)>5) return false; // far away, or still rolling: just pop out
  const dur=opt.dur||.8, r=doorRig(v,side);
  if(r) doorOpen(r,!!opt.keep,time+dur+.3);
  if(who!=='dev') o.state='exit';
  const e={v,side,who,o,t:0,dur,bike:!!v.s.bike,lastY:null};
  if(who==='dev'){ if(EXIT.dev) endExit(EXIT.dev,true); EXIT.dev=e; }
  EXIT.list.push(e); exitPose(e); return true;
}
const EXQ={x:0,y:0,z:0,h:0,leg:0,arm:0};
function exitPose(e){ // seated in the car -> swing the legs out through the door -> stand up beside it
  const v=e.v, s=v.s, c=Math.cos(v.h), sn=Math.sin(v.h), t=e.t, side=e.side, bk=e.bike;
  const sx=bk?0:side*Math.abs(s.drv.x), sz=s.drv.z, ex=side*(bk?1.05:s.w/2+.72), ez=bk?-.1:s.drv.z-.12;
  const tw=clamp((t-(bk?0:.1))/(e.dur*.36),0,1), t1=bk?.05:.24, u=clamp((t-t1)/(e.dur-t1),0,1), ue=u*u*(3-2*u), te=tw*tw*(3-2*tw);
  const lx=sx+(ex-sx)*ue, lz=sz+(ez-sz)*ue, seatY=v.pos.y+s.drv.hips-.82-(bk?0:.18);
  EXQ.x=v.pos.x+lx*c+lz*sn; EXQ.z=v.pos.z-lx*sn+lz*c; EXQ.y=seatY+(v.pos.y-seatY)*ue;
  EXQ.h=v.h+side*Math.PI/2*te*(bk?.6:1); EXQ.leg=(bk?-.5:EXIT_SIT)*(1-ue); EXQ.arm=-.35*(1-ue);
  return EXQ;
}
function exitTick(dt){
  for(let i=EXIT.list.length-1;i>=0;i--){ const e=EXIT.list[i], o=e.o, v=e.v;
    const ok=!v.removed&&(e.who==='dev'?(EXIT.dev===e&&P.mode==='foot'&&P.lock<=0&&!P.fly&&!CUT.on&&(e.lastY===null||P.yo===e.lastY))
      :(o.active!==false&&o.state==='exit'));
    if(!ok){ endExit(e,true); continue; }
    e.t+=dt; const q=exitPose(e);
    if(e.who==='dev'){ P.x=q.x; P.z=q.z; P.h=q.h; P.yo=e.lastY=q.y; P.moving=false; dev.L.rotation.x=dev.R.rotation.x=q.leg; dev.AL.rotation.x=dev.AR.rotation.x=q.arm; }
    else { o.x=q.x; o.z=q.z; o.y=q.y; o.h=q.h; o.g.position.set(q.x,q.y,q.z); o.g.rotation.set(0,q.h,0); o.L.rotation.x=o.R.rotation.x=q.leg; o.AL.rotation.x=o.AR.rotation.x=q.arm;
      if(e.side>0&&e.t<e.dur*.55&&v.isPlayer&&!e.bike) v.m.drv.g.visible=false; } // Dev slides into the seat once they're out of it
    if(e.t>=e.dur) endExit(e,false);
  }
}
function endExit(e,abort){
  const i=EXIT.list.indexOf(e); if(i>=0) EXIT.list.splice(i,1);
  const o=e.o, v=e.v;
  if(e.who==='dev'){ if(EXIT.dev===e) EXIT.dev=null; if(e.lastY!==null&&P.yo===e.lastY) P.yo=null;
    if(!abort){ resolve(P,.55); animLimbs(dev,0,0); } return; }
  if(o.state!=='exit') return;
  o.y=0; o.L.rotation.x=o.R.rotation.x=0; o.AL.rotation.x=o.AR.rotation.x=0;
  if(e.who==='off') o.state='chase';
  else { const lx=Math.cos(v.h)*e.side, lz=-Math.sin(v.h)*e.side; o.state='flee'; o.timer=8; o.vx=lx*5.5+rnd(-1.5,1.5); o.vz=lz*5.5+rnd(-1.5,1.5); o.g.rotation.set(0,0,0); }
}

// ================= roadblocks (4 stars and up) =================
// Two cruisers parked across the road well ahead of where you're driving, officers out behind them.
function roadblock(){
  const c=P.car; if(!c||c.s.custom) return false; const sp=hyp(c.vx,c.vz); if(sp<9) return false;
  const fx=c.vx/sp, fz=c.vz/sp, cam=camera.position;
  for(const ahead of [170,145,195]){
    const S=nearRoad(c.pos.x+fx*ahead,c.pos.z+fz*ahead); // mid-block only: the cruisers (and their swing) stay ~20 m from the junction centre
    if(S.a[0]===S.b[0]){ const z0=S.a[1]*CELL; S.z=clamp(S.z,z0+24,z0+CELL-24); } else { const x0=S.a[0]*CELL; S.x=clamp(S.x,x0+24,x0+CELL-24); }
    const dx=S.x-c.pos.x, dz=S.z-c.pos.z, d=hyp(dx,dz)||1;
    if(d<110||d>230||(dx*fx+dz*fz)/d<.55||hyp(S.x-cam.x,S.z-cam.z)<100) continue;
    if(vehicles.some(o=>Math.abs(o.pos.x-S.x)<10&&Math.abs(o.pos.z-S.z)<10)) continue;
    const ux=S.b[0]-S.a[0], uz=S.b[1]-S.a[1], base=Math.atan2(ux,uz), nx=uz, nz=-ux; // along the road, and across it
    for(const sd of [-1,1]){ const tac=WA.stars>=5&&sd>0;
      const v=newVehicle(tac?'suv':'sedan',tac?'#141518':'#f4f4f4','cop',S.x+nx*sd*4.4+ux*sd*1.5,S.z+nz*sd*4.4+uz*sd*1.5,base+Math.PI/2+sd*.38);
      v.driver=true; dressFor(v); v.ai='none'; v.roadblock=true; deploy(v); }
    toast('Roadblock ahead','red'); return true;
  }
  return false;
}
function roadblockTick(dt){
  if(WA.stars>=4&&P.mode==='car'&&P.lock<=0&&!CUT.on&&WA.seen){ WA.rbT-=dt; if(WA.rbT<=0) WA.rbT=roadblock()?[0,0,0,0,40,30,22][WA.stars]:3; }
  else if(WA.stars<4) WA.rbT=12;
}
mod({
  control(dt){ if(EXIT.dev){ P.in.thr=0; P.in.st=0; P.in.hb=false; P.aiming=false; P.aimHit=null; return true; } return null; }, // climbing out: hands off for a moment
  use(){ return !!EXIT.dev; },
  update(dt){ exitTick(dt); doorTick(dt); roadblockTick(dt); },
  reset(){ for(const e of EXIT.list.slice()) endExit(e,true); }
});

// ---- flying and swimming, round 2: the chest pivot in the water, and the flight instruments ----
const LK_PIV=1.21, LK_PSWIM=WATER_Y+.07-LK_PIV, LK_PTREAD=WATER_Y-.3-LK_PIV; // the player's chest height in the water: high and flat swimming, lower treading
(()=>{ const st=document.createElement('style'); st.textContent=`
#fhud{position:absolute;left:18px;top:30%;padding:10px 16px 12px;min-width:190px;border-left:4px solid #5b8def;pointer-events:none}
#fhud[hidden]{display:none}
#fhud .lbl{font:800 11px/1 Archivo,sans-serif;letter-spacing:.14em;opacity:.72;text-transform:uppercase}
#fhud .alt{font:58px/1 Anton,Impact,sans-serif;color:var(--paper);margin-top:2px;white-space:nowrap}#fhud .alt small{font:700 15px Archivo,sans-serif;opacity:.75;margin-left:4px}
#fhud .row{display:flex;gap:16px;margin-top:9px}#fhud .row div{min-width:44px}#fhud .row b{display:block;font:22px/1.05 Anton,Impact,sans-serif;color:var(--paper);white-space:nowrap}
#fhud .thr{height:7px;border-radius:4px;background:rgba(255,255,255,.16);margin-top:5px;overflow:hidden}#fhud .thr i{display:block;height:100%;width:0;background:var(--gold);transition:width .1s linear}
#fhud .warn{margin-top:9px;font:900 16px/1 Archivo,sans-serif;letter-spacing:.08em;color:#ff5b4f;animation:fhblink .7s steps(2,start) infinite}#fhud .warn:empty{display:none}
#fhud .ok{color:var(--cash);animation:none}
@keyframes fhblink{to{visibility:hidden}}`; document.head.appendChild(st);
  const d=document.createElement('div'); d.id='fhud'; d.className='panel'; d.hidden=true;
  d.innerHTML='<div class="lbl">Altitude</div><div class="alt"><span id="fhAlt">0</span><small>m</small></div><div class="row"><div><span class="lbl">Speed</span><b id="fhSpd">0</b></div><div><span class="lbl">Climb</span><b id="fhVs">0</b></div><div><span class="lbl">Heading</span><b id="fhHdg">N</b></div></div><div class="lbl" id="fhThrL" style="margin-top:9px">Throttle</div><div class="thr"><i id="fhThr"></i></div><div class="warn" id="fhW"></div>';
  ($('hud')||document.body).appendChild(d); })();
const LK_CARD=['N','NE','E','SE','S','SW','W','NW'];
function lkFlightHud(){
  const el=$('fhud'), v=P.car, on=state==='play'&&P.mode==='car'&&!!v&&!!v.s.air&&!v.exploded&&v.sinkT<0&&!CUT.on;
  if(el.hidden!==!on) el.hidden=!on; if(!on) return;
  const agl=Math.max(0,v.pos.y-lkFloor(v.pos.x,v.pos.z,v.pos.y+.3)), heli=v.s.air==='heli', spd=heli?hyp(v.vx,v.vz):Math.abs(v.spd);
  const brg=((Math.atan2(Math.sin(v.h),-Math.cos(v.h))*180/Math.PI)+360)%360;
  $('fhAlt').textContent=Math.round(agl); $('fhSpd').textContent=Math.round(spd*3.6)+' km/h';
  const vs=v.vy||0; $('fhVs').textContent=(Math.abs(vs)<.3?'0':(vs>0?'▲ ':'▼ ')+Math.abs(vs).toFixed(Math.abs(vs)<10?1:0))+' m/s';
  $('fhHdg').textContent=LK_CARD[Math.round(brg/45)%8]+' '+String(Math.round(brg)%360).padStart(3,'0')+'°';
  let thr, tl;
  if(heli){ thr=v.rpm<.85?v.rpm:(LAK.ctl.up+1)/2; tl=v.rpm<.85?'Rotor spin-up':'Lift'; } else { thr=v.thrS||0; tl='Throttle'; }
  $('fhThr').style.width=Math.round(clamp(thr,0,1)*100)+'%'; $('fhThrL').textContent=tl;
  let w='', ok=false;
  if(v.air){
    const ahead=lkWall(v.pos.x+Math.sin(v.h)*spd*2.2,v.pos.z+Math.cos(v.h)*spd*2.2,v.pos.y+(vs<0?vs*2:0),2);
    if((agl<35&&vs<(heli?-11:-6))||(spd>8&&ahead)) w='PULL UP'; // the heli's own descent (max 8.5 m/s) is not an emergency
    else if(!heli&&spd<v.s.stall*1.1&&!(agl<8&&vs>-3)) w='STALL · NOSE DOWN, MORE THROTTLE'; // quiet in a gentle landing flare
    else if(heli&&agl<10&&vs<-7) w='TOO FAST · EASE OFF';
  } else if(!heli&&spd>v.s.vto*.78&&v.pitch<.07){ w=spd>=v.s.vto?'ROTATE · PULL BACK':'TAKE-OFF SPEED '+Math.round(v.s.vto*3.6)+' km/h'; ok=true; }
  const W=$('fhW'); if(W.textContent!==w) W.textContent=w; W.classList.toggle('ok',ok);
}
mod({
  pose(){ if(!P.wet||P.fly||!P.bodyX) return; const b=P.bodyX, f=LK_PIV*Math.sin(b); // in the water Dev pivots on his chest, not his feet
    dev.g.position.x-=Math.sin(P.h)*f; dev.g.position.z-=Math.cos(P.h)*f; dev.g.position.y+=LK_PIV*(1-Math.cos(b)); },
  hud(){ lkFlightHud(); },
  update(){ if((!P.wet||LAK.climb||LAK.dive)&&(dev.AL.rotation.z||dev.AR.rotation.z)) dev.AL.rotation.z=dev.AR.rotation.z=0; // arms back down after treading water
    if(P.mode!=='car'&&!$('fhud').hidden) $('fhud').hidden=true; },
  reset(){ LAK.sv=0; LAK.crawl=0; LAK.yawV=0; $('fhud').hidden=true; }
});
// ================= sports: the SkyLid Centre and its moving roof, home-run horns, and the games behind the LongShot app =================
// Every team is a parody. A schedule is made per in-game day from a seed, so it's the same every time you look.
// A game's result and every score in it are decided when the day is made; the phone just watches the clock.
const SP_LIM={min:10,max:5000,open:6};
const SP_TEAMS={
  jays:{nm:'Jaybirds',lg:'Baseball',sp:'base',venue:'SkyLid Centre',col:'#1d5bbf',dur:3},
  loafs:{nm:'Maple Loafs',lg:'Hockey',sp:'hockey',venue:'Harbour Arena',col:'#1b3b8f',dur:2.5},
  clawz:{nm:'Clawz',lg:'Basketball',sp:'hoops',venue:'Harbour Arena',col:'#ce1141',dur:2.4},
  argos:{nm:'Argo-Nots',lg:'Football',sp:'football',venue:'Lakeshore Field',col:'#3f8fd6',dur:3},
  tfc:{nm:'Footy Club',lg:'Soccer',sp:'soccer',venue:'Lakeshore Field',col:'#b81137',dur:2},
  scep:{nm:'Sceptics',lg:"Women's hockey",sp:'hockey',venue:'Harbour Arena',col:'#5b2c83',dur:2.3},
  temp:{nm:'Tempest',lg:"Women's hoops",sp:'hoops',venue:'Harbour Arena',col:'#0f7b6c',dur:2.2}};
const SP_OPP={
  jays:['Boston Beantowners','New York Moneybags','Baltimore Crabcakes','Tampa Bay Sunburns','Seattle Drizzle','Detroit Motors','Houston Launchers','Montreal Expats'],
  loafs:['Montreal Habitants','Ottawa Bureaucrats','Boston Bruisers','Detroit Wingnuts','Buffalo Snowdrifts','Edmonton Oilslicks','Calgary Flare-Ups','Vancouver Puddles'],
  clawz:['Boston Leprechauns','New York Pigeons','Philadelphia Cheesesteaks','Miami Humidity','Milwaukee Brats','Chicago Deep Dish','Los Angeles Traffic','Brooklyn Bodegas'],
  argos:['Hamilton Smokestacks','Montreal Larks','Ottawa Rough Drafts','Winnipeg Mosquitoes','Saskatchewan Wheat Kings','BC Raincoats','Calgary Cowpokes','Edmonton Moose'],
  tfc:['Montreal Bleus','Vancouver Seafoam','New York Bodega FC','Columbus Crewcuts','Atlanta Peaches','Seattle Foghorns','Los Angeles Galaxy Brains','Nashville Twang'],
  scep:['Montreal Victory Lap','Boston Flotilla','Minnesota Frostbite','Ottawa Static','New York Wailers','Vancouver Fogbank'],
  temp:['Las Vegas Jackpots','New York Torches','Seattle Squall','Chicago Breeze','Minnesota Bobcats','Phoenix Heatwave','Indiana Cornfields']};
const SP_AB={Boston:'BOS','New York':'NY',Baltimore:'BAL','Tampa Bay':'TB',Seattle:'SEA',Detroit:'DET',Houston:'HOU',Montreal:'MTL',Ottawa:'OTT',Buffalo:'BUF',Edmonton:'EDM',
  Calgary:'CGY',Vancouver:'VAN',Philadelphia:'PHI',Miami:'MIA',Milwaukee:'MIL',Chicago:'CHI','Los Angeles':'LA',Brooklyn:'BKN',Hamilton:'HAM',Winnipeg:'WPG',
  Saskatchewan:'SSK',BC:'BC',Columbus:'CLB',Atlanta:'ATL',Nashville:'NSH',Minnesota:'MIN','Las Vegas':'LV',Phoenix:'PHX',Indiana:'IND'};
const SPT={days:new Map(),bets:[],hist:[],seq:1,net:0,t0:null,chk:0,force:null,roof:0,want:0,roofNews:'',board:'',lit:-1,crowd:-1};
const spNow=()=>CLOCK.day*24+CLOCK.h;
const spOrd=n=>n+((n%100>10&&n%100<14)?'th':(['th','st','nd','rd'][n%10]||'th'));
function spRng(seed){ let a=seed>>>0; return ()=>{ a=(a+0x6D2B79F5)|0; let t=Math.imul(a^(a>>>15),1|a); t=(t+Math.imul(t^(t>>>7),61|t))^t; return ((t^(t>>>14))>>>0)/4294967296; }; }
function spOppOf(k,R){ const L=SP_OPP[k], full=L[Math.floor(R()*L.length)];
  let city=''; for(const c in SP_AB) if(full.startsWith(c+' ')&&c.length>city.length) city=c;
  return {city,nick:full.slice(city.length+1),ab:SP_AB[city]||city.slice(0,3).toUpperCase(),full}; }
function spDec(p){ const d=Math.max(1.05,1/(p*1.06)), us=d>=2?Math.round((d-1)*20)*5:-Math.round(20/(d-1))*5; return us>0?1+us/100:1+100/-us; } // ~6% house margin, snapped to the line the app shows
function spUS(dec){ return dec>=2?'+'+Math.round((dec-1)*20)*5:'-'+Math.round(20/(dec-1))*5; } // the North American way of writing them
// every score in the game, decided up front: events are [when (0..1), points, home run?]
function spEvents(sp,res,R){
  const n=k=>{ const o=[]; for(let i=0;i<k;i++) o.push([.03+R()*.94,1,sp==='base'&&R()<.32]); return o; };
  const sum=L=>L.reduce((s,e)=>s+e[1],0);
  let a,b;
  if(sp==='hoops'){ const lo=Math.round(86+R()*24), hi=lo+1+Math.floor(R()*15); return {flow:true,fa:res==='tor'?hi:lo,fb:res==='tor'?lo:hi,seed:R()*10}; }
  if(sp==='football'){ const side=()=>{ const o=[], k=2+Math.floor(R()*5); for(let i=0;i<k;i++){ const r=R(); o.push([.03+R()*.94,r<.45?7:r<.9?3:1,false]); } return o; };
    a=side(); b=side(); const W=res==='tor'?a:b, L=res==='tor'?b:a; while(sum(W)<=sum(L)) W.push([.95+R()*.04,3,false]); }
  else if(sp==='soccer'){ if(res==='draw'){ const k=Math.floor(R()*3); a=n(k); b=n(k); } else { const w=1+Math.floor(R()*3), l=Math.floor(R()*w); a=n(res==='tor'?w:l); b=n(res==='tor'?l:w); } }
  else { const w=sp==='base'?2+Math.floor(R()*7):2+Math.floor(R()*4), l=Math.floor(R()*w); a=n(res==='tor'?w:l); b=n(res==='tor'?l:w); }
  a.sort((x,y)=>x[0]-y[0]); b.sort((x,y)=>x[0]-y[0]);
  return {a,b,fa:sum(a),fb:sum(b)};
}
function spMake(d,k,h){
  const T=SP_TEAMS[k], R=spRng(d*977+k.charCodeAt(0)*131+k.charCodeAt(1)*17+k.length*7919), opp=spOppOf(k,R), home=R()<.56;
  const p=.36+R()*.28+(home?.04:-.04), pd=T.sp==='soccer'?.24:0;               // Toronto's real chance (soccer: of a result that isn't a draw)
  const pw=p*(1-pd), pl=(1-p)*(1-pd), fair=pw/(pw+pl);                           // soccer is "draw no bet": a draw hands your stake back
  const r=R(), res=r<pw?'tor':r<pw+pd?'draw':'opp';
  return {id:d+'-'+k,k,d,T,opp,home,st:d*24+h,en:d*24+h+T.dur,dT:spDec(fair),dO:spDec(1-fair),res,E:spEvents(T.sp,res,R),settled:false,lastF:null,pre:false};
}
function spDay(d){ // the day's games: the Jaybirds most days, hockey and hoops on alternate nights, the rest now and then
  let L=SPT.days.get(d); if(L) return L; L=[];
  if(((d%7)+7)%7!==3) L.push(spMake(d,'jays',d%3===0?13.12:19.12));
  L.push(d%2?spMake(d,'clawz',19.5):spMake(d,'loafs',19));
  const m3=((d%3)+3)%3, m4=((d%4)+4)%4;
  if(m3===0) L.push(spMake(d,'scep',13.5)); else if(m3===1) L.push(spMake(d,'temp',16));
  if(m4===2) L.push(spMake(d,'argos',15)); else if(m4===0) L.push(spMake(d,'tfc',14.5));
  L.sort((x,y)=>x.st-y.st); SPT.days.set(d,L);
  for(const k of [...SPT.days.keys()]) if(k<d-3) SPT.days.delete(k);
  return L;
}
function spAround(){ const d=CLOCK.day; return [...spDay(d-1),...spDay(d),...spDay(d+1),...spDay(d+2)]; }
const spFind=id=>{ const d=parseInt(id,10); return isFinite(d)?spDay(d).find(g=>g.id===id)||null:null; };
const spF=(g,now)=>clamp((now-g.st)/(g.en-g.st),0,1);
function spScore(g,f){ const E=g.E; if(f>=1) return [E.fa,E.fb]; if(f<=0) return [0,0];
  if(E.flow){ const w=clamp(f+.025*Math.sin(f*19+E.seed),0,1); return [Math.min(E.fa,Math.floor(E.fa*w)),Math.min(E.fb,Math.floor(E.fb*w))]; }
  let a=0,b=0; for(const e of E.a) if(e[0]<=f) a+=e[1]; for(const e of E.b) if(e[0]<=f) b+=e[1]; return [a,b]; }
function spClock(g,f){ const sp=g.T.sp;
  if(sp==='base'){ const h=Math.min(17,Math.floor(f*18)); return (h%2?'Bot ':'Top ')+spOrd(Math.floor(h/2)+1); }
  if(sp==='hockey') return spOrd(Math.min(3,Math.floor(f*3)+1))+' period';
  if(sp==='soccer') return Math.min(90,Math.floor(f*90)+1)+"'";
  return 'Q'+Math.min(4,Math.floor(f*4)+1); }
function spWhen(g){ const dd=Math.floor(g.st/24)-CLOCK.day; return (dd===0?'Today':dd===1?'Tomorrow':dd===-1?'Yesterday':'Day '+(Math.floor(g.st/24)+1))+' '+clockStr(g.st%24); }
function spView(g,now){
  const st=now<g.st?'upcoming':now<g.en?'live':'final', f=spF(g,now), sc=spScore(g,f), my=SPT.bets.filter(b=>b.gid===g.id).reduce((s,b)=>s+b.stake,0);
  return {id:g.id,league:g.T.lg,sport:g.T.sp,color:g.T.col,status:st,when:spWhen(g),venue:g.home?g.T.venue:'at '+g.opp.city,home:g.home,dnb:g.T.sp==='soccer',
    clock:st==='live'?spClock(g,f):st==='final'?'Final':spWhen(g),result:st==='final'?g.res:null,mine:my,
    tor:{name:'Toronto '+g.T.nm,short:g.T.nm,ab:'TOR',odds:spUS(g.dT),dec:g.dT,score:st==='upcoming'?null:sc[0]},
    opp:{name:g.opp.full,short:g.opp.nick,ab:g.opp.ab,odds:spUS(g.dO),dec:g.dO,score:st==='upcoming'?null:sc[1]}};
}
function spBetView(b){ const g=spFind(b.gid), now=spNow(), v=g?spView(g,now):null;
  return {id:b.id,game:b.gid,side:b.side,pick:b.pick,vs:b.vs,league:b.lg,stake:b.stake,odds:spUS(b.odds),dec:b.odds,toWin:Math.round(b.stake*(b.odds-1)),
    status:b.st,payout:b.pay,score:b.score||(v&&v.status!=='upcoming'?`${v.tor.ab} ${v.tor.score} - ${v.opp.score} ${v.opp.ab}`:''),
    clock:v?v.clock:'',when:g?spWhen(g):b.when}; }
function spApi(){ const now=spNow(), rank=g=>now<g.st?1:now<g.en?0:2;
  const L=spAround().filter(g=>g.en>now-14&&g.st<now+36); L.sort((a,b)=>rank(a)-rank(b)||(rank(a)===2?b.en-a.en:a.st-b.st));
  const games=L.map(g=>spView(g,now));
  return {cash:P.cash,games,bets:SPT.bets.map(spBetView),history:SPT.hist.slice(0,30).map(spBetView),limits:{...SP_LIM},net:SPT.net}; }
function spBet(gid,side,stake){
  const g=spFind(String(gid)); if(!g) return {ok:false,msg:'That game is no longer on the board.'};
  if(side!=='tor'&&side!=='opp') return {ok:false,msg:'Pick a side first.'};
  if(spNow()>=g.st) return {ok:false,msg:'Betting closed: that game has started.'};
  stake=Math.round(+stake||0);
  if(stake<SP_LIM.min) return {ok:false,msg:`The minimum bet is ${money(SP_LIM.min)}.`};
  if(stake>SP_LIM.max) return {ok:false,msg:`The maximum bet is ${money(SP_LIM.max)}.`};
  if(SPT.bets.length>=SP_LIM.open) return {ok:false,msg:`You can have ${SP_LIM.open} open bets at a time. Wait for one to finish.`};
  if(P.cash<stake) return {ok:false,msg:"You don't have that much cash on you."};
  const odds=side==='tor'?g.dT:g.dO, pick=side==='tor'?'Toronto '+g.T.nm:g.opp.full, vs=side==='tor'?g.opp.full:'Toronto '+g.T.nm;
  P.cash-=stake; SPT.bets.push({id:'b'+(SPT.seq++),gid:g.id,side,stake,odds,st:'open',pay:0,pick,vs,lg:g.T.lg,when:spWhen(g)});
  return {ok:true,msg:`${money(stake)} on the ${side==='tor'?g.T.nm:g.opp.nick} at ${spUS(odds)}. To win ${money(Math.round(stake*(odds-1)))}.`};
}
const SP_LINES={
  win:{base:['A late homer did the damage','The bullpen held on, barely','Three hits, one bunt and zero explanations'],hockey:['The goalie stood on his head','A power-play goal in the third sealed it','Fans threw exactly one hat'],
    hoops:['A 14-0 run in the fourth put it away','Somebody hit a logo three','The bench was dancing by halftime'],football:['A 60-yard touchdown sealed it','The defence forced three fumbles','The kicker is now a local legend'],
    soccer:['A curler into the top corner decided it','The keeper made four big saves','A header off a corner did it']},
  loss:{base:['The bats went quiet','A bases-loaded walk in the ninth, of all things','Fans left early to beat the Gardiner'],hockey:['Fans remain "cautiously optimistic"','Two goals in 40 seconds sank them','The power play went 0 for 6'],
    hoops:['Cold from three all night','The comeback fell short','Fans booed the refs, then the snack prices'],football:['Three interceptions told the story','The defence ran out of gas','A missed field goal in the rain'],
    soccer:['A late counter-attack did them in','They hit the post twice','An own goal, which nobody wants to talk about']}};
function spNews(g,a,b){ const T=g.T, o=g.opp, hi=Math.max(a,b), lo=Math.min(a,b), where=g.home?'at the '+T.venue:'in '+o.city;
  if(g.res==='draw') newsPush(`${T.nm} draw ${a}-${b} with ${o.city}`,`Nobody wins ${where}. Draw-no-bet tickets get their money back.`,'Sports');
  else if(g.res==='tor') newsPush(`${T.nm} beat the ${o.nick} ${hi}-${lo}`,`${pick(SP_LINES.win[T.sp])} ${where}.`,'Sports');
  else newsPush(`${T.nm} fall ${hi}-${lo} to ${o.city}`,`${pick(SP_LINES.loss[T.sp])} ${where}.`,'Sports'); }
function spSettle(g,quiet){ g.settled=true; const [a,b]=spScore(g,1), line=`TOR ${a} - ${b} ${g.opp.ab}`;
  for(const bt of SPT.bets){ if(bt.gid!==g.id) continue;
    bt.st=g.res==='draw'?'push':g.res===bt.side?'won':'lost'; bt.pay=bt.st==='push'?bt.stake:bt.st==='won'?Math.round(bt.stake*bt.odds):0; bt.score=line;
    P.cash+=bt.pay; SPT.net+=bt.pay-bt.stake; SPT.hist.unshift(bt);
    const who=bt.side==='tor'?g.T.nm:g.opp.nick, txt=bt.st==='won'?`Won ${money(bt.pay)} on the ${who} (${line})`:bt.st==='push'?`Draw: your ${money(bt.stake)} is back (${line})`:`Lost ${money(bt.stake)} on the ${who} (${line})`;
    toast('LongShot: '+txt,bt.st==='won'?'green':bt.st==='lost'?'red':'gold'); if(bt.st==='won') chime();
    if(window.HSPhone) try{ HSPhone.notify({app:'bets',title:bt.st==='won'?'Winner!':bt.st==='push'?'Bet refunded':'Bet lost',text:txt}); }catch(e){} }
  SPT.bets=SPT.bets.filter(b=>b.st==='open'); if(SPT.hist.length>40) SPT.hist.length=40;
  if(!quiet) spNews(g,a,b); }

// ---- the SkyLid Centre: a concrete drum, three decks of seats, a ball field, a scoreboard and a four-panel roof that fans open ----
const SKY=(()=>{
  if(STADIUM.cx==null) return null;
  const cx=STADIUM.cx, cz=STADIUM.cz, R0=28, WH=12, G=new THREE.Group(); G.position.set(cx,0,cz); scene.add(G);
  const wall=new THREE.Mesh(new THREE.CylinderGeometry(R0,R0,WH,64,1,true),new THREE.MeshLambertMaterial({color:'#d9d6cf',side:THREE.DoubleSide}));
  wall.position.y=WH/2; wall.castShadow=wall.receiveShadow=true; G.add(wall);
  const band=new THREE.Mesh(new THREE.CylinderGeometry(R0+.05,R0+.05,1.4,64,1,true),lam('#3a434e')); band.position.y=4.2; G.add(band);           // the concourse glass
  const lip=new THREE.Mesh(new THREE.RingGeometry(R0-1.3,R0+.35,64),new THREE.MeshLambertMaterial({color:'#bdb9b0',side:THREE.DoubleSide})); lip.rotation.x=-Math.PI/2; lip.position.y=WH; G.add(lip); // the roof track
  for(const a of [Math.PI,Math.PI/2,-Math.PI/2,0,Math.PI*.75,-Math.PI*.75]){ const gate=new THREE.Mesh(new THREE.CylinderGeometry(R0+.06,R0+.06,3,6,1,true,a-.09,.18),lam('#22272e')); gate.position.y=1.5; G.add(gate); }
  // the name on the wall, logo first: facing Front St and facing the Tower
  const drawSign=(x,w,h)=>{ x.fillStyle='#0c2552'; x.fillRect(0,0,w,h); x.fillStyle='#e8262e'; x.fillRect(0,h-9,w,9); x.fillRect(0,0,w,4);
    const lx=86, ly=62; x.fillStyle='#fff'; x.beginPath(); x.arc(lx,ly,50,0,TAU); x.fill();
    x.fillStyle='#0c2552'; x.beginPath(); x.arc(lx,ly+20,33,Math.PI,0); x.fill(); x.fillRect(lx-33,ly+20,66,9);    // the dome
    x.strokeStyle='#e8262e'; x.lineWidth=8; x.lineCap='round'; x.beginPath(); x.arc(lx+14,ly+8,36,Math.PI*1.12,Math.PI*1.62); x.stroke(); // its lid, sliding open
    x.fillStyle='#ffd23f'; x.beginPath(); x.arc(lx-6,ly-12,6,0,TAU); x.fill();                                         // a ball in the sky
    x.fillStyle='#fff'; x.font='84px Anton, Impact, sans-serif'; x.textBaseline='middle'; x.textAlign='left'; x.fillText('SKYLID CENTRE',164,66,830); };
  const signT=canvasTex(1024,128,drawSign), signM=new THREE.MeshBasicMaterial({map:signT});
  for(const a of [Math.PI,Math.PI/2]){ const s=new THREE.Mesh(new THREE.CylinderGeometry(R0+.14,R0+.14,3.3,28,1,true,a-.52,1.04),signM); s.position.y=WH-2.6; G.add(s); }
  if(document.fonts&&document.fonts.ready) document.fonts.ready.then(()=>{ const c=signT.image; drawSign(c.getContext('2d'),c.width,c.height); signT.needsUpdate=true; }).catch(()=>{});
  // inside (only drawn while the roof is open)
  const IG=new THREE.Group(); IG.visible=false; G.add(IG);
  const fieldT=canvasTex(512,512,(x)=>{ x.fillStyle='#3d8a37'; x.fillRect(0,0,512,512);
    for(let i=0;i<16;i+=2){ x.fillStyle='rgba(255,255,255,.07)'; x.fillRect(0,i*32,512,32); }                 // mowing stripes
    x.strokeStyle='#a8774a'; x.lineWidth=16; x.beginPath(); x.arc(256,256,244,0,TAU); x.stroke();              // the warning track
    const hx=256, hy=412, s=94; x.fillStyle='#b9814f'; x.beginPath(); x.arc(hx,hy-s,150,Math.PI*1.08,Math.PI*1.92); x.lineTo(hx,hy+20); x.closePath(); x.fill();
    x.fillStyle='#3d8a37'; x.beginPath(); x.moveTo(hx,hy-24); x.lineTo(hx+s-22,hy-s); x.lineTo(hx,hy-2*s+22); x.lineTo(hx-s+22,hy-s); x.closePath(); x.fill(); // infield grass
    x.fillStyle='#b9814f'; x.beginPath(); x.arc(hx,hy,24,0,TAU); x.fill(); x.beginPath(); x.arc(hx,hy-s,14,0,TAU); x.fill();  // home and the mound
    x.strokeStyle='#f4f1ea'; x.lineWidth=3; x.beginPath(); x.moveTo(hx-250,hy-250); x.lineTo(hx,hy); x.lineTo(hx+250,hy-250); x.stroke(); // foul lines
    x.fillStyle='#f4f1ea'; for(const [bx,by] of [[hx+s,hy-s],[hx,hy-2*s],[hx-s,hy-s]]) x.fillRect(bx-5,by-5,10,10);
    x.beginPath(); x.moveTo(hx-6,hy-4); x.lineTo(hx+6,hy-4); x.lineTo(hx+6,hy+3); x.lineTo(hx,hy+8); x.lineTo(hx-6,hy+3); x.fill(); x.fillRect(hx-5,hy-s-1,10,3); });
  const fieldM=new THREE.MeshLambertMaterial({map:fieldT}), field=new THREE.Mesh(new THREE.CircleGeometry(20.6,48),fieldM);
  field.rotation.x=-Math.PI/2; field.position.y=.07; field.receiveShadow=true; IG.add(field);
  const pad=new THREE.Mesh(new THREE.CylinderGeometry(20.55,20.55,1.5,64,1,true),new THREE.MeshLambertMaterial({color:'#123a6b',side:THREE.DoubleSide})); pad.position.y=.75; IG.add(pad);
  const seatT=canvasTex(64,64,(x)=>{ x.fillStyle='#1b4f9c'; x.fillRect(0,0,64,64); x.fillStyle='#123a73'; for(let r=0;r<64;r+=8) x.fillRect(0,r,64,2); x.fillStyle='#2a63b8'; for(let r=2;r<64;r+=8) for(let c=0;c<64;c+=4) x.fillRect(c,r,3,4); },true);
  const crowdT=canvasTex(128,128,(x)=>{ x.fillStyle='#123a73'; x.fillRect(0,0,128,128); const C=['#f4f1ea','#1d5bbf','#1d5bbf','#e8262e','#ffd23f','#15161a','#2f7d3a','#d9a27a','#8a5a3b'];
    for(let r=0;r<128;r+=8) for(let c=0;c<128;c+=4){ if(Math.random()<.85){ x.fillStyle=C[Math.floor(Math.random()*C.length)]; x.fillRect(c,r+1,3,5); x.fillStyle='#d9a27a'; x.fillRect(c+.5,r,2,1.6); } } },true);
  seatT.repeat.set(40,3); crowdT.repeat.set(20,2);
  const standM=new THREE.MeshLambertMaterial({map:seatT,side:THREE.DoubleSide});
  const prof=[[20.6,1.5],[21.3,1.6],[24,5.4],[24,6.1],[24.6,6.2],[27.5,11.3],[27.5,12.02]].map(p=>new THREE.Vector2(p[0],p[1]));
  const stands=new THREE.Mesh(new THREE.LatheGeometry(prof,64),standM); stands.receiveShadow=true; IG.add(stands);
  // the scoreboard over centre field
  const boardC=document.createElement('canvas'); boardC.width=512; boardC.height=160; const boardT=new THREE.CanvasTexture(boardC);
  const frame=new THREE.Mesh(new THREE.BoxGeometry(13,4.8,.5),lam('#1b1d22')); frame.position.set(0,10.6,-24.6); IG.add(frame);
  const board=new THREE.Mesh(new THREE.PlaneGeometry(12.4,4.2),new THREE.MeshBasicMaterial({map:boardT})); board.position.set(0,10.6,-24.33); IG.add(board);
  // light banks round the rim
  const litM=new THREE.MeshBasicMaterial({color:'#fffbe6'}), offM=lam('#5d636b'), banks=[];
  for(let k=0;k<8;k++){ const a=k/8*TAU+.2, b=new THREE.Mesh(new THREE.BoxGeometry(3.4,1.1,.3),offM); b.position.set(Math.sin(a)*26.4,13.1,Math.cos(a)*26.4); b.rotation.order='YXZ'; b.rotation.y=a; b.rotation.x=-.5; IG.add(b); banks.push(b); }
  // the roof: four quarter-shells; closed they make the dome, open they stack up over the north end
  const roofT=canvasTex(256,128,(x,w,h)=>{ x.fillStyle='#e9e8e3'; x.fillRect(0,0,w,h); x.strokeStyle='rgba(90,95,105,.32)'; x.lineWidth=2;
    for(let i=0;i<=8;i++){ x.beginPath(); x.moveTo(i*w/8,0); x.lineTo(i*w/8,h); x.stroke(); } for(let j=1;j<4;j++){ x.beginPath(); x.moveTo(0,j*h/4); x.lineTo(w,j*h/4); x.stroke(); }
    x.fillStyle='#c4c2bb'; x.fillRect(0,h-7,w,7); });
  const roofM=new THREE.MeshLambertMaterial({map:roofT,side:THREE.DoubleSide}), wedges=[];
  for(let k=0;k<4;k++){ const piv=new THREE.Group(); piv.position.y=WH; G.add(piv); const s=1+k*.014;
    const m=new THREE.Mesh(new THREE.SphereGeometry(R0+.25,18,8,-Math.PI/4-.035,Math.PI/2+.07,0,Math.PI/2),roofM); m.scale.set(s,.36*s,s); m.castShadow=true; m.receiveShadow=true; piv.add(m); wedges.push(piv); }
  return {cx,cz,R0,WH,G,IG,wedges,standM,seatT,crowdT,fieldM,banks,litM,offM,boardC,boardT};
})();
function spRoofPose(o){ if(!SKY) return; const e=o*o*(3-2*o); SKY.wedges.forEach((w,k)=>{ w.rotation.y=-Math.PI/2+k*(Math.PI/2)*(1-e); }); SKY.IG.visible=o>.01; }
spRoofPose(0);
function spBoardDraw(top,a,b,sub){ if(!SKY) return; const key=top+a+b+sub; if(key===SPT.board) return; SPT.board=key;
  const x=SKY.boardC.getContext('2d'); x.fillStyle='#07090d'; x.fillRect(0,0,512,160); x.fillStyle='#e8262e'; x.fillRect(0,0,512,30);
  x.fillStyle='#fff'; x.font='22px Anton, Impact, sans-serif'; x.textAlign='center'; x.textBaseline='middle'; x.fillText(top,256,16,490);
  x.font='40px Anton, Impact, sans-serif'; x.fillStyle='#ffd23f'; x.textAlign='left'; x.fillText(a,22,64,470); x.fillText(b,22,108,470);
  x.fillStyle='#9fd3ff'; x.font='18px Archivo, Arial, sans-serif'; x.textAlign='center'; x.fillText(sub,256,145,490); SKY.boardT.needsUpdate=true; }

// ---- the horns: one on a mast outside the SkyLid Centre, one on the Harbour Arena roof ----
function spHornMast(x,y,z,h,pole){ const g=new THREE.Group(); g.position.set(x,y,z); g.rotation.y=h; scene.add(g);
  const p=new THREE.Mesh(new THREE.CylinderGeometry(.16,.22,pole,8),lam('#2b2f36')); p.position.y=pole/2; p.castShadow=true; g.add(p);
  const box=new THREE.Mesh(new THREE.BoxGeometry(1.3,1.1,1.3),lam('#d9d9d9')); box.position.y=pole+.5; g.add(box);
  const horn=new THREE.Mesh(new THREE.CylinderGeometry(1.15,.3,2.8,16,1,true),new THREE.MeshLambertMaterial({color:'#c8102e',side:THREE.DoubleSide})); horn.rotation.x=Math.PI/2; horn.position.set(0,pole+.6,1.9); g.add(horn);
  const lampOff=new THREE.MeshBasicMaterial({color:'#5a1414'}), lampOn=new THREE.MeshBasicMaterial({color:'#ff3b3b'});
  const lamp=new THREE.Mesh(new THREE.SphereGeometry(.38,10,8),lampOff); lamp.position.y=pole+1.35; g.add(lamp);
  if(!y) addCollider(x-.3,x+.3,z-.3,z+.3,pole+1.6,true); // a mast on the ground is something you walk into
  return {g,lamp,lampOn,lampOff,x,z,t:0}; }
const SP_HORNS=[]; if(SKY) SP_HORNS.push(spHornMast(SKY.cx-17,0,SKY.cz-25.5,Math.PI,10)); SP_HORNS.push(spHornMast(-24,22,182.5,Math.PI,2.6));
function spHorn(H,why){ if(!H) return; H.t=4.6; const pp=camera.position, d=hyp(H.x-pp.x,H.z-pp.z);
  for(let k=0;k<2;k++) setTimeout(()=>{ if(state==='pause'||state==='start') return;
    if(HSA()){ try{ HSAudio.horn('boat',{x:H.x,z:H.z}); }catch(e){} } else { const v=clamp(1-d/1000,0,1)*.28; if(v>.01){ blip(98,1.6,'sawtooth',v,96); blip(147,1.6,'square',v*.45,144); } } },k*2200);
  if(d<450&&why) toast(why,'gold'); }
// ---- crowd sound (its own little noise source on the game's sound context) ----
const SPA={buf:null,src:null,g:null};
function spNoise(){ if(SPA.buf||!AC) return SPA.buf; const n=AC.sampleRate*2, b=AC.createBuffer(1,n,AC.sampleRate), d=b.getChannelData(0); let l=0;
  for(let i=0;i<n;i++){ l=l*.9+(Math.random()*2-1)*.1; d[i]=l*2.6+(Math.random()*2-1)*.12; } SPA.buf=b; return b; }
function spCrowd(level){ if(!AC) return; try{
  if(!SPA.src){ const s=AC.createBufferSource(); s.buffer=spNoise(); s.loop=true; const bp=AC.createBiquadFilter(); bp.type='bandpass'; bp.frequency.value=620; bp.Q.value=.55; const g=AC.createGain(); g.gain.value=0; s.connect(bp); bp.connect(g); g.connect(master); s.start(); SPA.src=s; SPA.g=g; }
  SPA.g.gain.setTargetAtTime(muted?0:level,AC.currentTime,.5); }catch(e){} }
function spRoar(vol){ if(!AC||muted||vol<.01) return; try{ const s=AC.createBufferSource(); s.buffer=spNoise(); s.loop=true; const bp=AC.createBiquadFilter(); bp.type='bandpass'; bp.frequency.value=850; bp.Q.value=.45;
  const g=AC.createGain(), t=AC.currentTime; g.gain.setValueAtTime(0,t); g.gain.linearRampToValueAtTime(vol,t+.4); g.gain.setTargetAtTime(vol*.65,t+.5,.7); g.gain.setTargetAtTime(0,t+2.8,.8);
  s.connect(bp); bp.connect(g); g.connect(master); s.start(t); s.stop(t+7); }catch(e){} }

function spTick(dt){
  const now=spNow(); if(SPT.t0===null) SPT.t0=now;
  SPT.chk-=dt; if(SPT.chk<=0){ SPT.chk=.25;
    for(const g of spAround()){
      if(!g.settled&&now>=g.en){ spSettle(g,g.en<SPT.t0); if(g.k==='loafs'&&g.home&&g.res==='tor'&&now-g.en<.5) spHorn(SP_HORNS[1],'The Maple Loafs win! The horn is going at the Harbour Arena.'); continue; }
      if(now<g.st||now>=g.en) continue;
      const f=spF(g,now); if(g.lastF===null){ g.lastF=f; continue; }
      if(g.k==='jays'){ let hr=false; for(const e of g.E.a) if(e[2]&&e[0]>g.lastF&&e[0]<=f) hr=true;
        if(hr){ const sc=spScore(g,f); if(g.home){ spHorn(SP_HORNS[0],`Home run, Jaybirds! ${sc[0]}-${sc[1]} at the SkyLid Centre`); if(SKY) spRoar(clamp(1-hyp(SKY.cx-camera.position.x,SKY.cz-camera.position.z)/420,0,1)*.5*(SETT.vol/100)); }
          else spHorn(SP_HORNS[1],`Jaybirds homer in ${g.opp.city}! The watch party horn is going off.`); } }
      g.lastF=f; }
    for(const b of SPT.bets){ const g=spFind(b.gid); if(g&&!g.settled&&now>=g.en) spSettle(g,true); } // a bet on a game the clock skipped right past
  }
  for(const H of SP_HORNS){ if(H.t>0){ H.t-=dt; H.lamp.material=H.t>0&&(time*6)%1<.6?H.lampOn:H.lampOff; } }
  if(!SKY) return;
  // the roof: open for a Jaybirds home game when the weather's decent
  const jg=spAround().find(g=>g.k==='jays'&&g.home&&now>g.st-1.5&&now<g.en+.5)||null;
  const want=SPT.force!==null?SPT.force:(jg&&(WX.cur==='clear'||WX.cur==='cloudy')?1:0);
  if(want&&jg&&SPT.roofNews!==jg.id&&SPT.force===null){ SPT.roofNews=jg.id; if(now<jg.st) newsPush('Roof open at the SkyLid Centre',`The sky's out for the Jaybirds vs the ${jg.opp.nick}. First pitch ${clockStr(jg.st%24)}.`,'Sports'); }
  if(SPT.roof!==want){ SPT.roof=want>SPT.roof?Math.min(want,SPT.roof+dt/14):Math.max(want,SPT.roof-dt/14); spRoofPose(SPT.roof); if(STADIUM.lid) STADIUM.lid.h=SPT.roof>.35?0:21; }
  const game=jg&&now>jg.st-1&&now<jg.en+.3;
  const crowd=game?1:0; if(crowd!==SPT.crowd){ SPT.crowd=crowd; SKY.standM.map=crowd?SKY.crowdT:SKY.seatT; SKY.standM.needsUpdate=true; }
  const lit=(game&&(NIGHT>.25||WX.cur!=='clear'))?1:0;
  if(lit!==SPT.lit){ SPT.lit=lit; for(const b of SKY.banks) b.material=lit?SKY.litM:SKY.offM; SKY.fieldM.emissive.set(lit?'#1e3a1c':'#000000'); }
  if(SKY.IG.visible){ if(jg){ const f=spF(jg,now), sc=spScore(jg,f), st=now<jg.st?'First pitch '+clockStr(jg.st%24):now<jg.en?spClock(jg,f):'Final';
      spBoardDraw('SKYLID CENTRE','JAYBIRDS   '+sc[0],jg.opp.nick.toUpperCase()+'   '+sc[1],st); }
    else spBoardDraw('SKYLID CENTRE','WELCOME TO','THE SKYLID CENTRE','Go Jaybirds'); }
  // crowd noise you can hear from outside on game days (louder with the roof open)
  if(AC){ const d=hyp(SKY.cx-camera.position.x,SKY.cz-camera.position.z), lv=game&&state==='play'?clamp(1-(d-20)/220,0,1)*(.12+.18*SPT.roof)*(SETT.vol/100):0;
    if(lv>0||SPA.src) spCrowd(lv); }
}
mod({
  update(dt){ spTick(dt); },
  bigmap(c,k){ const px=k>1.6?9:7; if(SKY) mapIcon(c,SKY.cx,SKY.cz,'#1d5bbf','⚾',px,0,k); mapIcon(c,-40,200,'#1b3b8f','🏒',px,0,k); }
});
PLACES.push({nm:'SkyLid Centre',x:STADIUM.cx!=null?STADIUM.cx:-280,z:(STADIUM.cz!=null?STADIUM.cz:200)-30,cat:'Landmarks',sub:'Jaybirds baseball · the roof opens on nice game days'},
  {nm:'Harbour Arena',x:-40,z:178,cat:'Landmarks',sub:'Maple Loafs, Clawz, Sceptics, Tempest'});
DEVI.push(
  {t:'SkyLid roof',v:()=>SPT.force===null?'Auto':SPT.force?'Open':'Closed',f(){ SPT.force=SPT.force===null?1:SPT.force===1?0:null; return 'SkyLid Centre roof: '+(SPT.force===null?'automatic (open for Jaybirds home games in good weather)':SPT.force?'opening':'closing'); }},
  {t:'Sound the home-run horn',f(){ spHorn(SP_HORNS[0],''); return 'BWAAAMP. The SkyLid Centre horn.'; }},
  {t:'Skip to the next Jaybirds home game',f(){ const now=spNow(); let g=null; for(let d=CLOCK.day;d<CLOCK.day+14&&!g;d++) g=spDay(d).find(x=>x.k==='jays'&&x.home&&x.st>now)||null;
    if(!g) return 'No home game in the next two weeks.'; const t=g.st-.6; CLOCK.day=Math.floor(t/24); CLOCK.h=t-CLOCK.day*24; return `Jaybirds vs ${g.opp.full}, first pitch ${clockStr(g.st%24)}.`; }});

// ================= busier streets: more traffic, scaled to the render distance (a wider ring needs more cars to look as busy) =================
// Cars are added at the edge of the ring and taken away only far behind the camera, so nothing pops in or out in front of you.
const TRAFN={near:30,normal:36,far:46,max:56}, TRAFX={t:3};
function trafWant(){ const n=TRAFN[SETT.render]||36; return GFX.preset==='classic'||GFX.preset==='low'?Math.round(n*.9):n; }
function trafBehind(v){ const dx=v.pos.x-camera.position.x, dz=v.pos.z-camera.position.z, d=Math.hypot(dx,dz)||1; camera.getWorldDirection(TRAFV); return (dx*TRAFV.x+dz*TRAFV.z)/d<-.2; }
const TRAFV=new THREE.Vector3();
mod({ update(dt){ TRAFX.t-=dt; if(TRAFX.t>0||state!=='play') return; TRAFX.t=1;
  const pp=playerPos(), R=rdist().r, want=trafWant(), T=vehicles.filter(v=>v.role==='traffic'&&!v.isPlayer&&v!==P.car&&!v.dev&&!v.busy&&!v.mods&&!v.s.custom);
  if(T.length<want){ const v=newVehicle(trafficType(),pick(CARC),'traffic'); if(!placeOnRoad(v,pp.x,pp.z,R*.62,R*.96)) removeVehicle(v); return; }
  if(T.length>want+2){ let far=null, fd=R*.6; for(const v of T){ if(v.ai==='hw') continue; const d=hyp(v.pos.x-pp.x,v.pos.z-pp.z); if(d>fd&&trafBehind(v)){ fd=d; far=v; } } if(far) removeVehicle(far); return; }
  // keep about half the cars within half the ring: a far car behind the camera is moved closer, to a spot behind you if one is free
  let mid=0, far=null; for(const v of T){ const d=hyp(v.pos.x-pp.x,v.pos.z-pp.z); if(d<R*.5) mid++; else if(!far&&d>R*.7&&v.ai!=='hw'&&v.driver&&!v.wrecked&&trafBehind(v)) far=v; }
  if(far&&mid<T.length*.5) for(let k=0;k<3;k++){ if(!placeOnRoad(far,pp.x,pp.z,70,R*.5)) break; if(trafBehind(far)) break; } } });
