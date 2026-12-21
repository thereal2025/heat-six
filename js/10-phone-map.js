// Heat Six · What the phone does in the game, cabs, 911, the full map and waypoints, and the sound hookup.
// ================= the phone, cabs, 911, the full map and custom waypoints =================
// ---- custom waypoint: the GPS follows it ahead of the story objective ----
const WPT={p:null};
const navTarget=()=>WPT.p||objTarget;
function setWaypoint(x,z,quiet){ WPT.p={x:clamp(x,WB.x0+30,WB.x0+WB.w-30),z:clamp(z,WB.z0+30,250)}; GPS.t=0; if(!quiet) toast('Waypoint set. Follow the purple line.',''); uiSnd('select'); }
function clearWaypoint(quiet){ if(!WPT.p) return; WPT.p=null; GPS.t=0; if(!quiet) toast('Waypoint cleared',''); }
function uiSnd(k){ if(window.HSAudio&&HSAudio.ready&&!muted){ try{ HSAudio.ui(k); return; }catch(e){} }
  if(k==='select'||k==='ok') blip(990,.06,'sine',.12); else if(k==='back') blip(520,.06,'sine',.1); else if(k==='move') blip(760,.03,'sine',.06); else if(k==='error') blip(200,.12,'square',.08); }

// ---- places: the list on the big map ("Go to") and the names under the cursor ----
const PLACES=[];
const LANDMARKS=[
  ['CN Tower',-200,200,'Landmarks'],['Union Station',-120,200,'Transit'],['Ferry terminal',LOCK.x,LOCK.z-6,'Transit'],['Kensington Market',KENS.x,KENS.z,'Landmarks'],
  ['City Hall',-120,-40,'Landmarks'],['Dundas Square',40,-40,'Landmarks'],['St. Lawrence Market',120,200,'Landmarks'],['Distillery District',360,200,'Landmarks'],
  ['Liberty Village',-400,120,'Landmarks'],['Exhibition grounds',-440,200,'Landmarks'],['Chinatown',-200,-80,'Landmarks'],['Little Italy',-440,-120,'Landmarks'],
  ['Koreatown',-360,-280,'Landmarks'],['Greektown',560,-280,'Landmarks'],['Cabbagetown',360,-120,'Landmarks'],['Financial District',0,80,'Landmarks']];
for(const L of LANDMARKS) PLACES.push({nm:L[0],x:L[1],z:L[2],cat:L[3]});
const SHOPCAT={conv:'Shops',gun:'Guns',garage:'Garages',bar:'Nightlife',club:'Nightlife',laundry:'Shops',carwash:'Shops',print:'Shops',bank:'Shops',jewel:'Shops',boxoff:'Fun',cloth:'Style',shoes:'Style',tattoo:'Style',barber:'Style',gym:'Gyms',pharm:'Shops',liquor:'Shops',bakery:'Food',hotel:'Fun'};
for(const S of SHOPS) if(S.k!=='home'&&S.k!=='hgar') PLACES.push({nm:S.nm,x:S.fx,z:S.fz,cat:SHOPCAT[S.k]||'Food',shop:S,sub:KINDS[S.k].label});
const DISTRICTS=[['LIBERTY VILLAGE',-400,108],['ENTERTAINMENT DISTRICT',-200,96],['FINANCIAL DISTRICT',0,96],['OLD TOWN',280,100],['QUEEN WEST',-400,30],
  ['KENSINGTON',-280,-92],['CHINATOWN',-200,-60],['LITTLE ITALY',-440,-140],['HOSPITAL ROW',-120,-140],['CABBAGETOWN',360,-140],['KOREATOWN',-360,-300],
  ['GREEKTOWN',560,-300],['HARBOURFRONT',-120,224],['DISTILLERY',360,224],['PORT LANDS',520,224],['LAKE ONTARIO',40,430]];

// ---- phone helpers ----
const PHN={cam:null,pitch:0,so:0,im:'',started:false,lastPhase:-1,maxStars:0};
const hasPhone=()=>!!(window.HSPhone&&HSPhone.isOpen);
function canPhone(){ return state==='play'&&!CUT.on&&P.lock<=0&&!P.fly&&STASH.t<0&&!P.wet&&!wheel.open; }
function openPhone(){ if(!hasPhone()||!canPhone()) return; P.aiming=false; P.dbAim=false; HSPhone.open(); }
function closePhone(){ if(hasPhone()&&HSPhone.isOpen()) HSPhone.close(); }
const MOVEKEYS=['KeyW','KeyA','KeyS','KeyD','ShiftLeft','ShiftRight','KeyP','Backquote'];
function phoneKey(e){ // keyboard while playing: T opens the phone; while it's open, it gets the keys (WASD still walks)
  if(!hasPhone()) return false; const c=e.code;
  if(!HSPhone.isOpen()){ if(c==='KeyT'&&!e.repeat&&canPhone()){ e.preventDefault(); openPhone(); return true; } return false; }
  let a=null, v;
  if(c==='ArrowUp') a='up'; else if(c==='ArrowDown') a='down'; else if(c==='ArrowLeft') a='left'; else if(c==='ArrowRight') a='right';
  else if(c==='Enter'||c==='NumpadEnter') a='enter'; else if(c==='Backspace') a='backspace'; else if(c==='Escape') a='back';
  else if(/^(Digit|Numpad)[0-9]$/.test(c)){ a='digit'; v=c.slice(-1); }
  if(a){ e.preventDefault(); HSPhone.input(a,v); return true; }
  if(e.key&&e.key.length===1&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&HSPhone.input('char',e.key)){ e.preventDefault(); return true; }
  if(c==='KeyX'||c==='KeyY'){ HSPhone.input(c==='KeyX'?'x':'y'); return true; }
  if((c==='KeyT'||c===BIND.kb.phone)&&!e.repeat){ closePhone(); return true; } // T, or the key you picked for the phone in Controls
  return !MOVEKEYS.includes(c); // everything else is swallowed so you don't punch someone while texting
}
function phonePad(edge){ // controller: d-pad and face buttons drive the phone; the left stick still walks or steers
  if(!hasPhone()||!HSPhone.isOpen()) return false;
  const I=a=>HSPhone.input(a);
  if(edge(12)) I('up'); if(edge(13)) I('down'); if(edge(14)) I('left'); if(edge(15)) I('right');
  if(edge(0)) I('ok'); if(edge(1)) I('back'); if(edge(2)) I('x'); if(edge(3)) I('y');
  if(edge(9)){ closePhone(); actPause(); }
  { const b=BIND.pad.phone; if(b>=0&&![0,1,2,3,9,12,13,14,15].includes(b)&&edge(b)) closePhone(); } // the button you picked for the phone in Controls closes it too
  PAD.a=false; PAD.lb=false; PAD.rb=false; if(P.mode==='foot'){ PAD.lt=0; PAD.rt=0; }
  return true;
}

// ---- cabs: book one on the phone (or call Downtown Cab), it drives to you, hop in, pick a spot, pay at the end ----
const TAXI={st:'none',v:null,t:0,re:0,honk:false};
const CABLINES=['Where to, boss? Never mind, I see it.','Buckle up. I know a shortcut. Probably.','You see the Leafs last night? Don\'t answer.','Traffic on the Gardiner again. We go around.','Twenty years I drive this city. Twenty years.'];
function taxiGoal(){ const pp=playerPos(), S=nearRoad(pp.x,pp.z), dx=pp.x-S.x, dz=pp.z-S.z, d=hyp(dx,dz)||1, o=Math.min(4,d); return {x:S.x+dx/d*o,z:S.z+dz/d*o}; }
function taxiBook(){
  if(TAXI.st!=='none') return; const pp=playerPos();
  const v=newVehicle('sedan','#f2c230','taxi');
  if(!placeOnRoad(v,pp.x,pp.z,70,170)&&!placeOnRoad(v,pp.x,pp.z,35,320)){ removeVehicle(v); if(hasPhone()) HSPhone.notify({app:'taxi',title:'Downtown Cab Co.',text:'No cabs free nearby. Try again in a minute.'}); return; }
  dressDriver(v,'#22252b',pick(SKINS),'#15161a');
  const sg=new THREE.Mesh(new THREE.BoxGeometry(.8,.26,.34),new THREE.MeshBasicMaterial({color:'#ffe36a'})); sg.position.set(0,CLR+v.s.bh+v.s.ch+.14,v.s.cz); v.mesh.add(sg);
  v.busy=true; v.cab=true; v.ai='goto'; v.goal=taxiGoal(); v.wp=null;
  Object.assign(TAXI,{st:'coming',v,t:0,re:0,honk:false});
  if(hasPhone()) HSPhone.notify({app:'taxi',title:'Downtown Cab Co.',text:'A cab is on the way. Look for the yellow car.'});
}
function taxiRelease(v){ if(!v||v.removed) return; v.busy=false; v.role='traffic'; v.goal=null; if(v.driver&&!v.isPlayer){ snapRoad(v); v.ai='road'; } }
function taxiCancel(msg){ const v=TAXI.v; Object.assign(TAXI,{st:'none',v:null}); taxiRelease(v); if(msg&&hasPhone()) HSPhone.notify({app:'taxi',title:'Downtown Cab Co.',text:msg}); }
function taxiTick(dt){
  const v=TAXI.v; if(TAXI.st==='none'||TAXI.st==='riding'||!v) return;
  if(v.removed||v.wrecked||!v.driver||v.isPlayer){ const stolen=v.isPlayer; Object.assign(TAXI,{st:'none',v:null}); if(!v.removed) v.busy=false;
    if(hasPhone()) HSPhone.notify({app:'taxi',title:'Downtown Cab Co.',text:stolen?'You stole the cab?! You\'re banned. (Not really.)':'Your cab had a bad day. Book another one.'}); return; }
  TAXI.t+=dt; TAXI.re-=dt; const pp=playerPos(), d=hyp(v.pos.x-pp.x,v.pos.z-pp.z);
  if(TAXI.st==='coming'){
    if(TAXI.re<=0){ TAXI.re=2; v.goal=taxiGoal(); v.ai='goto'; }
    if(TAXI.t>70&&d>90){ TAXI.t=40; placeOnRoad(v,pp.x,pp.z,45,85); v.ai='goto'; v.goal=taxiGoal(); v.busy=true; v.role='taxi'; } // stuck somewhere: dispatch sends another (the same one, shh)
    if((d<20||(d<45&&v.goal&&hyp(v.goal.x-v.pos.x,v.goal.z-v.pos.z)<14))&&hyp(v.vx,v.vz)<1.5){ TAXI.st='waiting'; TAXI.t=0; v.ai='none'; v.wp=null;
      if(window.HSAudio&&HSAudio.ready) HSAudio.horn('car',{x:v.pos.x,z:v.pos.z}); else horn();
      toast(`Your cab is here. ${inputMode==='pad'?'Y':'E'} to get in.`,'gold'); }
  } else if(TAXI.st==='waiting'){
    if(d>60) { TAXI.st='coming'; TAXI.re=0; }
    if(TAXI.t>120) taxiCancel('Your driver got tired of waiting. Book again any time.');
  }
}
function taxiRide(){
  const v=TAXI.v; if(!v) return;
  if(WA.stars>0){ say('Cabbie','Not with the cops on you, pal. Lose them first.',2.8); return; }
  if(!WPT.p){ openMap({taxi:true}); return; }
  const dest={x:WPT.p.x,z:WPT.p.z}, d=hyp(dest.x-v.pos.x,dest.z-v.pos.z);
  if(d<40){ say('Cabbie','That\'s right here. You can walk that.',2.6); return; }
  const fare=Math.max(8,Math.round(6+d*.06)); TAXI.st='riding'; TAXI.fare=fare;
  closePhone(); P.hideDev=true; dev.g.visible=false; door();
  const R=nearRoad(dest.x,dest.z); v.goal={x:R.x,z:R.z}; v.ai='goto'; v.wp=null;
  cutscene([
    {d:2.8, from:()=>carPt(v,5,1.7,4), to:()=>carPt(v,4,2.2,7), look:()=>carPt(v,0,1,1), who:'Cabbie', text:pick(CABLINES)},
    {d:3.4, from:()=>carPt(v,-4,10,-16), to:()=>carPt(v,-2,14,-22), look:()=>carPt(v,0,1,8), fov:55,
      at(k){ $('fade').style.opacity=Math.max(0,(k-.55)/.45); }}
  ],()=>{ $('fade').style.opacity=1; taxiArrive(dest); FADE.len=1.2; FADE.t=.6; FADE.fn=null; });
}
function taxiArrive(dest){
  const v=TAXI.v, R=nearRoad(dest.x,dest.z), vert=R.a[0]===R.b[0];
  let dx=vert?0:1, dz=vert?1:0; if(!legalDir(R.a[0],R.a[1],[dx,dz])){ dx=-dx; dz=-dz; }
  const cx=R.x-dz*4, cz=R.z+dx*4;
  if(v&&!v.removed){ v.pos.set(cx,0,cz); v.h=Math.atan2(dx,dz); v.vx=v.vz=0; v.mesh.rotation.set(0,v.h,0); v.air=false; v.vy=0; v.pitch=0; }
  P.x=R.x-dz*10.2; P.z=R.z+dx*10.2; P.h=Math.atan2(-dz,dx)+Math.PI; resolve(P,.55); P.hideDev=false; dev.g.visible=true; camA=P.h;
  const fare=TAXI.fare||10, paid=Math.min(P.cash,fare); P.cash-=paid;
  toast(paid<fare?`Fare $${fare}. You had $${paid}. The driver says a word in three languages.`:`Fare: $${fare}. Thanks for riding Downtown Cab.`,'gold');
  clearWaypoint(true); Object.assign(TAXI,{st:'none',v:null}); taxiRelease(v);
}

// ---- 911: paramedics come to you and patch you up ----
function call911(){ const pp=playerPos(), S=nearRoad(pp.x,pp.z); EMS.calls.push({kind:'med',x:S.x,z:S.z,t:0,player:true}); }
function emsPlayerTick(){
  for(const c of EMS.calls){ if(!c.player||c.healed||!c.unit) continue; const u=c.unit;
    if(hyp(u.pos.x-c.x,u.pos.z-c.z)<16&&u.arr>2.5){ c.healed=true; const pp=playerPos();
      if(hyp(pp.x-c.x,pp.z-c.z)<35){ const bill=Math.min(P.cash,150); P.hp=100; P.cash-=bill; say('Paramedic','There you go. Try to get hit by fewer things.',3); toast(`Patched up. Ambulance bill: $${bill}.`,'green'); }
      else say('Paramedic','Nobody here. Prank call. Classic.',2.6); } }
}

// ---- news, mail, texts: the city talks about what you've been doing ----
const NEWS=[
  {id:'n1',title:'Raccoons unionize, demand green-bin access',body:'A spokesraccoon told reporters the new "locking" bins are "an insult to the trade." Talks continue.',time:'6:02 AM',tag:'Local'},
  {id:'n2',title:'Gardiner repairs to finish "any decade now"',body:'City officials say the elevated expressway will be fully open "sooner than you think," a phrase they have used since 1997.',time:'7:15 AM',tag:'Traffic'},
  {id:'n3',title:'Condo approved on top of other condo',body:'Developers call the 88-storey stacked tower "a bold new vision for not having a backyard."',time:'9:40 AM',tag:'City'},
  {id:'n4',title:'Hockey fans "cautiously optimistic," again',body:'Experts warn that optimism has a 100% failure rate in this market but fans say this year is different.',time:'11:20 AM',tag:'Sports'},
  {id:'n5',title:'Ferry line now reaches Union Station',body:'Island-bound residents report waiting 3 hours. "Worth it," said one, sunburned, before the ferry left without him.',time:'1:05 PM',tag:'Local'},
  {id:'n6',title:'TTC: subway "mostly" running',body:'Riders are reminded to text the stop number on any pole to the TTC time indicator for live arrival times.',time:'3:30 PM',tag:'Transit'}];
let newsSeq=7;
function newsPush(title,body,tag){ NEWS.unshift({id:'n'+(newsSeq++),title,body,time:clockStr(CLOCK.h),tag:tag||'Breaking'}); if(NEWS.length>30) NEWS.pop();
  if(hasPhone()) HSPhone.notify({app:'news',title:'CP6 News',text:title});
  if(window.HSAudio&&HSAudio.radio&&HSAudio.radio.pushNews) try{ HSAudio.radio.pushNews(title); }catch(e){} }
const MAILS=[
  {id:'m1',from:'FleeceBank',subject:'Your online banking is almost ready',body:'Hi Dev,\n\nThanks for opening an account. Online banking will be switched on once we verify a few things.\n\nWe appreciate your patience.\n\nFleeceBank · "We\'ve got you covered"',time:'8:00 AM'},
  {id:'m2',from:'TTC',subject:'Tip: text your stop number',body:'Every bus and streetcar stop has a number on its sign. Text that number to TTC time indicator and we\'ll reply with the next arrivals.\n\nSubway platforms show the next trains on the board.',time:'9:12 AM'},
  {id:'m3',from:'Downtown Cab Co.',subject:'Your first ride is on us*',body:'Book a cab from the Taxi app or just call us. Set a waypoint on your map and the driver takes you there.\n\n*It is not on us.',time:'10:44 AM'},
  {id:'m4',from:'Landlord',subject:'Rent',body:'Dev,\n\nRent is due on the first. Like always. The elevator will be fixed "soon."\n\n- Management',time:'Yesterday'}];
const CONTACTS=[
  {id:'ttc',name:'TTC time indicator',sub:'Text a stop number for arrivals',color:'#d7262e',initials:'TTC',text:true,call:false},
  {id:'cab',name:'Downtown Cab Co.',sub:'Taxi · 24 hours',color:'#ffd000',initials:'DC',text:false,call:true},
  {id:'unk',name:'Unknown number',sub:'No caller ID',color:'#3a3d46',initials:'?',text:true,call:true},
  {id:'mom',name:'Mom',sub:'Mississauga',color:'#ff4f8b',text:true,call:true},
  {id:'rico',name:'Rico',sub:'Cousin · knows a guy',color:'#1fbf5f',text:true,call:true},
  {id:'mech',name:'Colour & Chrome',sub:'Paint · performance · no questions',color:'#2b7cff',initials:'CC',text:false,call:true},
  {id:'pizza',name:'Pizza Pizzazz',sub:'Call 967-11... ish',color:'#d32f2f',initials:'PP',text:false,call:true},
  {id:'911',name:'911',sub:'Emergency',color:'#d7262e',initials:'911',text:false,call:true}];
function nearestPlace(f){ const pp=playerPos(); let best=null,bd=1e9; for(const p of PLACES){ if(!f(p)) continue; const d=hyp(p.x-pp.x,p.z-pp.z); if(d<bd){ bd=d; best=p; } } return best; }
function wpPlace(p,msg){ if(!p) return; setWaypoint(p.x,p.z,true); toast(msg||('Waypoint: '+p.nm),'gold'); }
const D_=(who,text,dur)=>({who,text,dur:dur||Math.max(2.2,text.length*.06)});
function phoneCall(id){
  const ph=M.phase;
  switch(id){
    case 'cab': return TAXI.st!=='none'?{lines:[D_('Dispatch','Downtown Cab. You already got a car coming, boss. Be patient.')]}:
      {lines:[D_('Dispatch','Downtown Cab, where you at?'),D_('Dev','Wherever my phone says I am.'),D_('Dispatch','Okay, okay. Car\'s coming. Yellow one.')],action:'taxi'};
    case 'unk': return ph<4?{lines:[D_('Unknown','Why are you calling? Drive.'),D_('Dev','Who is this?'),D_('Unknown','Kensington. Bring the bag. Don\'t call again.')]}:
      {lines:[D_('Unknown','The bag is where it should be. Good.'),D_('Dev','So we\'re done?'),D_('Unknown','For now. Keep your phone on.')]};
    case 'mom': return pick([{lines:[D_('Mom','Dev! You never call. Did you eat?'),D_('Dev','Yes, Mom.'),D_('Mom','Liar. Come for dinner Sunday.')]},
      {lines:[D_('Mom','Are you driving? Don\'t talk and drive.'),D_('Dev','I\'m not driving.'),D_('Mom','I hear sirens, Dev.')]},
      {lines:[D_('Mom','Your cousin Rico called asking for you.'),D_('Dev','What did he want?'),D_('Mom','Trouble. Don\'t answer him.')]}]);
    case 'rico': return {lines:[D_('Rico','Cuz! You need a piece? True North Arms. Tell them I sent you. Actually, don\'t.'),D_('Dev','Where\'s the closest one?'),D_('Rico','Sending it to your map now.')],action:'wp_gun'};
    case 'mech': return {lines:[D_('Mechanic','Colour & Chrome. New paint, bigger engine, armour, tint. Cops look twice at a new colour.'),D_('Dev','Where are you?'),D_('Mechanic','I\'ll put the nearest shop on your map. Drive right in.')],action:'wp_garage'};
    case 'pizza': return {lines:[D_('Pizza Pizzazz','Pizza Pizzazz, we don\'t deliver to wherever you are.'),D_('Dev','I\'ll come to you.'),D_('Pizza Pizzazz','Smart. It\'s on your map.')],action:'wp_pizza'};
    case '911': return WA.stars>0?{lines:[D_('911','911, what\'s your emergency?'),D_('Dev','There\'s cops chasing me.'),D_('911','...Sir, we know.')]}:
      {lines:[D_('911','911, what\'s your emergency?'),D_('Dev','I need a paramedic.'),D_('911','An ambulance is on its way. Stay where you are.')],action:'ems911'};
  }
  return null;
}
function ttcText(t){ // replaced by the transit system's real arrivals when it's loaded
  if(typeof TTC_TEXT==='function') return TTC_TEXT(t);
  t=String(t||'').trim(); return /^\d{3,6}$/.test(t)?`TTC: stop ${t} not found. Check the number on the stop sign.`:'TTC: text the stop number from the sign at any bus or streetcar stop.'; }
const REPLY={
  mom:['Did you eat?','Call me when you can.','Wear a jacket, it\'s cold.','Okay.','Love you. Don\'t do anything stupid.','What does that mean? Call me.'],
  rico:['Ha. Classic.','Can\'t talk, cuz.','You still owe me forty bucks.','Bet.','Meet me at the Drunken Goose later.'],
  unk0:['Kensington. Now.','Don\'t text this number.','Clock\'s ticking.','Drive.'], unk1:['Locker 66. Done.','We\'ll be in touch.','Delete this thread.']};
const PHONE_API={
  clock(){ const h=((CLOCK.h%24)+24)%24; return {h:Math.floor(h),m:Math.floor((h%1)*60)}; },
  cash(){ return P.cash; },
  sound(n){ if(window.HSAudio&&HSAudio.ready&&!muted){ try{ HSAudio.ui(n); }catch(e){} } else if(n==='message'||n==='notify'||n==='ringtone_once') blip(1320,.08,'sine',.12); else if(n==='move') blip(760,.025,'sine',.05); else if(n==='select'||n==='sent') blip(990,.05,'sine',.1); else if(n==='back'||n==='hangup') blip(520,.05,'sine',.08); else if(n==='error') blip(220,.1,'square',.06); else if(n==='shutter') bang(.25,.08,5000); else if(n==='cash') chime(); },
  say(text,who){ say(who||'',text); return {cancel(){ sayClear(); }}; },
  contacts(){ return CONTACTS.filter(c=>!c.hid||!c.hid()); }, // (people you haven't met yet stay off the list)
  call(id){ return modAny('call',id)||phoneCall(id); },
  action(name,arg){ if(modAny('phoneAction',name,arg)) return;
    if(name==='taxi') taxiBook(); else if(name==='cancel_taxi') taxiCancel(); else if(name==='ems911') call911();
    else if(name==='camera_on'){ PHN.cam=arg==='selfie'?'selfie':'back'; PHN.pitch=0; PHN.so=0; $('hud').classList.add('cine'); }
    else if(name==='camera_off'){ PHN.cam=null; P.hideDev=false; if(P.mode==='foot') dev.g.visible=true; $('hud').classList.remove('cine'); }
    else if(name==='start_job'){ if(arg==='backseat'){ if(M.phase===4){ resetMission(); banner('Back Seat','Run it back. The duffel is in your car on Front St.'); } else toast('Back Seat is already under way. Follow the gold line.',''); }
      else if(arg==='rob'){ wpPlace(nearestPlace(p=>p.shop&&p.shop.robbable&&p.shop.cd<=0),'Waypoint: nearest store you can rob. Aim at the clerk.'); }
      else if(arg==='custom'){ wpPlace(nearestPlace(p=>p.cat==='Garages')); } }
    else if(name==='wp_gun') wpPlace(nearestPlace(p=>p.cat==='Guns'));
    else if(name==='wp_garage') wpPlace(nearestPlace(p=>p.cat==='Garages'));
    else if(name==='wp_pizza') wpPlace(PLACES.find(p=>p.nm==='Pizza Pizzazz'));
  },
  textReply(id,text){ const mr=modAny('textReply',id,text); if(mr) return mr; if(id==='ttc') return ttcText(text); if(id==='unk') return pick(M.phase<4?REPLY.unk0:REPLY.unk1); return REPLY[id]?pick(REPLY[id]):null; },
  quickTexts(id){ const mq=modAny('quickTexts',id); if(mq) return mq; if(id==='ttc') return typeof TTC_QUICK==='function'?TTC_QUICK():['4521'];
    return {mom:['Love you','I ate, I promise','Busy, call you later'],rico:['Got any work?','Where you at?','Not tonight'],unk:['Who is this?','On my way','I want out']}[id]||[]; },
  transitNearby(){ return typeof TTC_NEARBY==='function'?TTC_NEARBY():[]; },
  subwayLines(){ return typeof TTC_LINES==='function'?TTC_LINES():[]; },
  weather(){ const now=CLOCK.day*24+CLOCK.h, tAt=h=>WX.temp+3.5*Math.sin(((h%24)-9)/24*TAU)-(WX.P[hourWeather(h).cond]||{rain:0}).rain*1.5;
    const DESC={clear:'Clear skies. Good night to be out.',cloudy:'Grey and flat. Classic.',rain:'Rain. Roads are slick, drive like it.',fog:'Fog off the lake. Watch the corners.',storm:'Thunderstorms. Maybe stay inside. (You won\'t.)'};
    const hourly=[]; for(let k=1;k<=6;k++){ const h=Math.floor(now)+k; hourly.push({h:h%24,cond:hourWeather(h).cond,temp:Math.round(tAt(h))}); }
    const t=Math.round(tAt(now)); return {cond:WX.cur,temp:t,feels:Math.round(t-WX.wind/6),wind:Math.round(WX.wind),desc:DESC[WX.cur]||'',hourly,hiLo:[t+4,t-3]}; },
  news(){ return NEWS; },
  emails(){ return MAILS; },
  jobs(){ return [
    {id:'backseat',name:'Back Seat',desc:'A passenger left a duffel of cash in your back seat. Somebody wants it in Kensington.',state:M.phase===4?'done':'active',reward:25000},
    {id:'rob',name:'Quick cash: rob a store',desc:'Corner stores, coffee shops and bars keep cash in the till. Aim at the clerk and keep aiming. Marks the nearest one.',state:'available',reward:null},
    {id:'custom',name:'Lose the heat: new paint',desc:'Cops look for the car they saw. A respray makes you much harder to spot. Marks the nearest garage.',state:'available',reward:null}].concat(modAny('jobs')||[]); },
  taxiStatus(){ const v=TAXI.v, pp=playerPos(), d=v?hyp(v.pos.x-pp.x,v.pos.z-pp.z):0;
    return {state:TAXI.st,text:TAXI.st==='coming'?'Yellow sedan, roof light on':TAXI.st==='waiting'?'Get in: walk up and press '+(inputMode==='pad'?'Y':'E'):TAXI.st==='riding'?'Sit back.':'',eta:TAXI.st==='coming'?Math.max(5,d/9):null}; },
  takePhoto(){ try{ gfxRender(); return renderer.domElement.toDataURL('image/jpeg',.85); }catch(e){ return null; } },
  settings(){ return [
    {id:'daylen',label:'Length of a day',type:'choice',value:CLOCK.len,options:[{value:300,label:'5 min'},{value:600,label:'10 min'},{value:1200,label:'20 min'},{value:1800,label:'30 min'},{value:2880,label:'48 min'}]},
    {id:'freeze',label:'Freeze the clock',type:'toggle',value:!!CLOCK.frozen},
    {id:'vol',label:'Volume',type:'slider',value:SETT.vol,min:0,max:100,step:10},
    {id:'radio',label:'Radio volume',type:'slider',value:SETT.radio,min:0,max:100,step:10},
    {id:'mute',label:'Mute everything',type:'toggle',value:muted},
    {id:'render',label:'Render distance (Far and Max: more to see through a scope, slower on old computers)',type:'choice',value:SETT.render,options:Object.keys(RDIST).map(k=>({value:k,label:RDIST[k].lb}))},
    {id:'voices',label:'Character voices (computer voice; subtitles stay on)',type:'toggle',value:SETT.voices!==false}]; },
  setSetting(id,v){ if(id==='daylen') CLOCK.len=+v||600; else if(id==='freeze') CLOCK.frozen=!!v; else if(id==='mute') muted=!!v;
    else if(id==='vol'||id==='radio'){ SETT[id]=+v; applyVolume(); saveSett(); }
    else if(id==='voices'){ SETT.voices=!!v; saveSett(); if(!v&&window.HSAudio&&HSAudio.say) try{ HSAudio.say('',{}); }catch(e){} }
    else if(id==='render'&&RDIST[v]){ if(typeof gfxSet==='function') gfxSet('draw',v); else SETT.render=v; saveSett(); toast('Render distance: '+RDIST[v].lb,''); } },
  sports(){ return spApi(); },                              // LongShot betting app: games, odds, your bets
  placeBet(id,side,stake){ return spBet(id,side,stake); },
  bank(){ return {locked:true,msg:(stAllDone()?'Still verifying a few things. Any day now.':'Online banking unlocks later in the story.')+' Until then, your money lives in your pocket.'}; }
};
const SETT=Object.assign({vol:80,radio:70,render:'normal'},(()=>{ try{ return JSON.parse(localStorage.getItem('heatsix-settings')||'{}'); }catch(e){ return {}; } })());
function saveSett(){ try{ localStorage.setItem('heatsix-settings',JSON.stringify(SETT)); }catch(e){} }
function applyVolume(){ if(window.HSAudio){ try{ HSAudio.setVolume('master',SETT.vol/100); HSAudio.setVolume('radio',SETT.radio/100); for(const [k,b] of [['sfx','sfx'],['amb','ambience'],['ui','ui']]) if(SETT[k]!=null) HSAudio.setVolume(b,SETT[k]/100); }catch(e){} } }
if(window.HSPhone) try{ HSPhone.init(PHONE_API); }catch(e){ console.warn('phone failed to start',e); }

// ================= the full map: a clean city atlas. Pan, zoom, a legend you can filter, a waypoint anywhere =================
// The city is drawn from the world itself (blocks, roads, buildings, the lake), so it stays sharp at any zoom and grows with the map.
// Left: the legend. Pick a category and its places light up and line up by distance; pick a place and the map flies there.
const BM={lk:'',over:false,open:false,prev:'play',x:0,z:0,k:1,taxi:false,drag:null,moved:0,mx:-1,my:-1,mt:-9,focus:'map',cat:0,sel:0,fly:null,bl:[],st:[],nav:0,hov:null,cnt:''};
const BMCAT=[
  {id:'all',nm:'Everything',col:'#dfe6f2',g:'grid'},{id:'story',nm:'Story',col:'#ffc23d',g:'star'},{id:'jobs',nm:'Jobs',col:'#ffb020',g:'flag'},
  {id:'food',nm:'Food & coffee',col:'#f2a03a',g:'burger'},{id:'night',nm:'Bars & clubs',col:'#c56bff',g:'note'},{id:'shops',nm:'Shops',col:'#3fae5a',g:'cart'},
  {id:'style',nm:'Clothes & looks',col:'#ff7ab6',g:'shirt'},{id:'gym',nm:'Gyms',col:'#4cd3a5',g:'dumbbell'},
  {id:'guns',nm:'Gun stores',col:'#e0453a',g:'gun'},{id:'cars',nm:'Cars',col:'#3b82f6',g:'wrench'},{id:'props',nm:'Property',col:'#2ec4b6',g:'house'},
  {id:'fun',nm:'Things to do',col:'#5b8def',g:'ticket'},{id:'transit',nm:'Transit',col:'#e2493b',g:'train'},{id:'land',nm:'Landmarks',col:'#8fb4ff',g:'landmark'}];
const BMQUIET={transit:1,land:1}; // shown on the map only when you pick them (or zoom right in), so the streets stay readable
const SHOPBC={conv:'shops',coffee:'food',burger:'food',shawarma:'food',pizza:'food',peameal:'food',dumpling:'food',souvlaki:'food',trattoria:'food',bar:'night',club:'night',gun:'guns',garage:'cars',
  laundry:'props',carwash:'props',print:'props',bank:'shops',jewel:'shops',boxoff:'land',home:'props',hgar:'props',cloth:'style',shoes:'style',tattoo:'style',barber:'style',gym:'gym',pharm:'shops',liquor:'shops',bakery:'food',hotel:'fun'};
const MCAT={'#e0a800|T':['fun','The Tower'],'#5b8def|✈':['fun','Island airport'],'#1d5bbf|⚾':['land','SkyLid Centre'],'#1b3b8f|🏒':['land','The arena'],
  '#2ec4b6|⌂':['props','Your home'],'#7c818c|$':['props','For sale'],'#18a999|L':['props','Your laundromat'],'#18a999|W':['props','Your car wash'],'#18a999|P':['props','Your print shop'],'#18a999|♪':['props','Your nightclub'],
  '#ffc23d|X':['jobs','Export dock'],'#ffc23d|$':['jobs','Car to export'],'#7c4dff|!':['jobs','Heist target'],'#ffc23d|▶':['jobs','Race start'],'#ffc23d|!':['story','Objective'],'#ffc23d|W':['story','Wren'],'#ffc23d|?':['story','Side job']};
const BMROADS=[], BMBOX=[]; // extra roads for the map: {pts:[[x,z],...], w, hw:true (an expressway, in gold) or a street, nm} · extra buildings out past the city: [x,z,w,d,h]
const bmCat=id=>BMCAT.find(c=>c.id===id)||BMCAT[0];
(function bmDom(){
  const st=document.createElement('style'); st.textContent=`
#bigmap[hidden],#bigmap [hidden]{display:none!important}
#bigmap{position:fixed;inset:0;z-index:40;background:#0b0e14;font-family:Archivo,system-ui,sans-serif;color:#e9edf5;user-select:none}
#bigmap canvas{position:absolute;inset:0;width:100%;height:100%;cursor:grab}
#bigmap.drag canvas{cursor:grabbing}
#bigmap .bmp{position:absolute;background:linear-gradient(180deg,rgba(20,23,31,.9),rgba(11,13,19,.88));border-radius:14px;box-shadow:inset 0 0 0 1px rgba(255,255,255,.08),0 14px 40px rgba(0,0,0,.4);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px)}
#bmP{left:18px;top:18px;bottom:18px;width:258px;display:flex;flex-direction:column;overflow:hidden}
#bmP .bmh{padding:16px 16px 12px}#bmP .bmh b{display:block;font:800 19px/1 Archivo,sans-serif;font-stretch:80%;letter-spacing:.14em}
#bmP .bmh span{display:block;margin-top:6px;font:500 12px/1.3 Archivo,sans-serif;color:rgba(233,237,245,.62);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#bmP .bmk{padding:0 16px 8px;font:800 10px/1 Archivo,sans-serif;letter-spacing:.16em;color:rgba(233,237,245,.45);text-transform:uppercase}
#bmCats,#bmLr{flex:1;min-height:0;overflow:auto;padding:0 8px 10px;scrollbar-width:thin;scrollbar-color:rgba(255,255,255,.2) transparent}
.bmr{display:flex;align-items:center;gap:10px;padding:6px 8px;border-radius:9px;cursor:pointer;font:600 13.5px/1.2 Archivo,sans-serif;transition:background .1s}
.bmr:hover{background:rgba(255,255,255,.06)}
.bmr.on{background:rgba(255,255,255,.12);box-shadow:inset 0 0 0 1px rgba(255,255,255,.14)}
.bmr.cur{color:#fff}.bmr.cur .bmn::after{content:"";display:inline-block;width:5px;height:5px;margin-left:7px;border-radius:50%;background:var(--c);vertical-align:2px}
.bmr .bmn{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.bmr .bmn small{display:block;margin-top:2px;font:500 11.5px/1.2 Archivo,sans-serif;color:rgba(233,237,245,.55);overflow:hidden;text-overflow:ellipsis}
.bmr i{font-style:normal;font:600 12px/1 Archivo,sans-serif;color:rgba(233,237,245,.55);font-variant-numeric:tabular-nums}
.bmi{flex:none;width:26px;height:26px;border-radius:50%;background:var(--c);display:flex;align-items:center;justify-content:center;box-shadow:0 0 0 2px rgba(8,10,16,.7)}
.bmi svg{width:16px;height:16px}.bmi svg.gs{fill:none;stroke:#fff;stroke-width:2.3;stroke-linecap:round;stroke-linejoin:round}.bmi svg.gf{fill:#fff}.bmi b{font:800 12px/1 Archivo,sans-serif;color:#fff}
.bmr.dim{opacity:.4}
#bmLh{display:flex;align-items:center;gap:10px;padding:0 12px 8px;cursor:pointer;font:700 14px/1.2 Archivo,sans-serif}#bmLh em{font-style:normal;font-size:18px;color:rgba(233,237,245,.6);width:18px;text-align:center}
#bmI{left:calc(50% + 138px);top:18px;transform:translateX(-50%);padding:9px 16px;font:700 14px/1.3 Archivo,sans-serif;text-align:center;min-width:220px;max-width:46vw}
#bmI small{display:block;font:500 12px/1.35 Archivo,sans-serif;color:rgba(233,237,245,.62);margin-top:2px}
#bmH{left:calc(50% + 138px);bottom:16px;transform:translateX(-50%);padding:7px 14px;font:600 12.5px/1 Archivo,sans-serif;white-space:nowrap;color:rgba(233,237,245,.8)}
#bmH kbd{display:inline-block;min-width:20px;height:20px;padding:0 6px;margin:0 4px 0 10px;border-radius:5px;background:rgba(255,255,255,.88);color:#111;font:800 11px/20px Archivo,sans-serif;text-align:center;vertical-align:-1px}
#bmH kbd:first-child{margin-left:0}#bmH kbd.pa{background:#2f9a4a;color:#fff;border-radius:50%}#bmH kbd.pb{background:#c63a33;color:#fff;border-radius:50%}#bmH kbd.px{background:#2f68d0;color:#fff;border-radius:50%}#bmH kbd.py{background:#d0a020;color:#111;border-radius:50%}
#bmS{position:absolute;right:22px;bottom:22px;display:flex;flex-direction:column;align-items:flex-end;gap:4px;font:700 11px/1 Archivo,sans-serif;color:rgba(233,237,245,.75);text-shadow:0 1px 2px #000}
#bmS i{display:block;height:5px;border:2px solid rgba(233,237,245,.75);border-top:0}
#bmN{position:absolute;right:22px;top:22px;width:38px;height:38px;border-radius:50%;background:rgba(14,17,24,.8);box-shadow:inset 0 0 0 1px rgba(255,255,255,.12);display:flex;align-items:center;justify-content:center;font:800 12px/1 Archivo,sans-serif}
#bmN::before{content:"";position:absolute;top:4px;left:50%;margin-left:-4px;border:4px solid transparent;border-bottom:6px solid #e2493b;border-top:0}
#bmX{left:50%;top:50%;width:30px;height:30px;margin:-15px 0 0 -15px;position:absolute;pointer-events:none;border:2px solid rgba(255,255,255,.9);border-radius:50%;box-shadow:0 0 0 2px rgba(0,0,0,.45);transition:opacity .2s}#bmX::after{content:"";position:absolute;left:50%;top:50%;width:4px;height:4px;margin:-2px;border-radius:50%;background:#fff}
#bmX.off{opacity:0}
@media (max-width:820px){#bmP{width:210px}#bmI,#bmH{left:calc(50% + 114px)}}`;
  document.head.appendChild(st);
  const d=document.createElement('div'); d.id='bigmap'; d.hidden=true;
  d.innerHTML='<canvas id="bmc"></canvas><div id="bmX"></div><div class="bmp" id="bmI"></div><div id="bmN">N</div><div id="bmS"><span></span><i></i></div>'+
    '<div class="bmp" id="bmP"><div class="bmh"><b>TORONTO</b><span id="bmLoc"></span></div><div class="bmk" id="bmK">Legend</div><div id="bmCats"></div>'+
    '<div id="bmList" hidden style="display:flex;flex-direction:column;flex:1;min-height:0"><div id="bmLh"></div><div id="bmLr"></div></div></div><div class="bmp" id="bmH"></div>';
  document.body.appendChild(d);
})();
const bmc=$('bmc'), bmx=bmc.getContext('2d');
// ---- what's on the map: shops and places (fixed), plus what the other parts of the game draw (missions, jobs, your home...) ----
function bmStatic(){ const L=[];
  for(const S of SHOPS){ const I=ICONS[S.k]; L.push({x:S.fx,z:S.fz,cat:SHOPBC[S.k]||'shops',g:BK[S.k]||I[1],col:I[0],nm:S.nm,sub:KINDS[S.k].label,ghost:S.k==='home'||S.k==='hgar'||!!(S.hide&&S.hide())}); } // ghosts: hidden here, but they lend their names to the icons drawn for them (homes, businesses for sale)
  for(const p of PLACES){ if(p.shop) continue; const cat=p.cat==='Transit'?'transit':p.cat==='Landmarks'?'land':'fun', C=bmCat(cat);
    L.push({x:p.x,z:p.z,cat,g:cat==='transit'?(/ferry/i.test(p.nm+(p.sub||''))?'boat':'train'):cat==='land'?'landmark':'ticket',col:C.col,nm:p.nm,sub:p.sub||(cat==='land'?'Landmark':C.nm)}); }
  return L; }
function bmMerge(col){ // the icons the game drew this frame, sorted into categories and named after what's there
  const S=BM.st, out=[]; for(const s of S) s.cov=false;
  const story=!ONL.on&&typeof stShown==='function'?stShown():[];
  for(const o of col){ const key=o.col+'|'+o.txt, M=MCAT[key]; let cat=M?M[0]:null, nm=M?M[1]:'', sub='';
    if(!cat){ const W=Object.entries(STWHO).find(([,w])=>w[1]===o.col&&w[0]===o.txt); if(W){ cat='story'; const m=story.find(m=>hyp(m.at.x-o.x,m.at.z-o.z)<6); nm=m?m.name:'Story mission'; sub=m?'Story mission':''; } }
    if(!cat){ cat='jobs'; nm=nm||'Something to do'; }
    let near=null, nd=9; for(const s of S){ if(s.ghost&&cat!=='props') continue; const d=hyp(s.x-o.x,s.z-o.z)*(cat===s.cat&&(cat==='fun'||cat==='land')?.25:1); if(d<nd){ nd=d; near=s; } } // (a stadium's icon and its entrance can be 30 m apart)
    if(near){ near.cov=true; if(!sub) sub=nm; nm=near.nm; }
    if(cat==='story'&&o.txt==='!'&&objText) sub=objText;
    out.push({x:o.x,z:o.z,cat,g:MIK[key]||o.txt,col:o.col,nm,sub:sub||bmCat(cat).nm}); }
  for(const s of S) if(!s.cov&&!s.ghost) out.push(s);
  return out; }
function bmCats(){ const n={}; for(const b of BM.bl) n[b.cat]=(n[b.cat]||0)+1; return BMCAT.filter(c=>c.id==='all'||n[c.id]).map(c=>({c,n:c.id==='all'?BM.bl.length:n[c.id]})); }
function bmRows(){ const C=bmCats()[BM.cat], pp=playerPos(); if(!C) return []; return BM.bl.filter(b=>C.c.id==='all'||b.cat===C.c.id).map(b=>({b,d:hyp(b.x-pp.x,b.z-pp.z)})).sort((a,b)=>a.d-b.d); }
function bmRender(){ // the legend panel
  const cats=bmCats(); BM.cat=clamp(BM.cat,0,cats.length-1); const list=BM.focus==='list';
  $('bmCats').hidden=list; $('bmList').hidden=!list; $('bmK').textContent=list?'':'Legend';
  if(!list){ const key=cats.map(x=>x.c.id+x.n).join()+BM.cat+BM.focus; if(key===BM.cnt) return; BM.cnt=key;
    $('bmCats').innerHTML=cats.map((x,i)=>`<div class="bmr${i===BM.cat&&BM.focus==='cats'?' on':''}${i===BM.cat?' cur':''}" data-i="${i}" style="--c:${x.c.col}"><span class="bmi" style="--c:${x.c.col}">${glyphSvg(x.c.g)}</span><span class="bmn">${x.c.nm}</span><i>${x.n}</i></div>`).join(''); return; }
  BM.cnt=''; const C=cats[BM.cat].c, R=bmRows(); BM.sel=clamp(BM.sel,0,Math.max(0,R.length-1)); const lk=C.id+'|'+BM.sel+'|'+R.map(r=>r.b.nm).join(); if(lk===BM.lk) return; BM.lk=lk;
  $('bmLh').innerHTML=`<em>‹</em><span class="bmi" style="--c:${C.col}">${glyphSvg(C.g)}</span>${C.nm}`;
  $('bmLr').innerHTML=R.map((r,i)=>`<div class="bmr${i===BM.sel?' on':''}" data-i="${i}"><span class="bmi" style="--c:${r.b.col}">${glyphSvg(r.b.g)}</span><span class="bmn">${nesc0(r.b.nm)}<small>${nesc0(r.b.sub||'')}</small></span><i>${fmtD(r.d)}</i></div>`).join('')||'<div class="bmr dim">Nothing here right now</div>';
  const on=$('bmLr').querySelector('.on'); if(on) on.scrollIntoView({block:'nearest'}); }
const nesc0=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]);
$('bmCats').addEventListener('click',e=>{ const r=e.target.closest('.bmr'); if(!r) return; BM.cat=+r.dataset.i; BM.focus='list'; BM.lk=''; BM.sel=0; bmRender(); bmFlySel(); bmHelp(); uiSnd('select'); });
$('bmLr').addEventListener('click',e=>{ const r=e.target.closest('.bmr'); if(!r||r.dataset.i==null) return; BM.sel=+r.dataset.i; bmRender(); const R=bmRows()[BM.sel]; if(R){ BM.fly={x:R.b.x,z:R.b.z}; bmSetWp(R.b.x,R.b.z,true); } });
$('bmLh').addEventListener('click',()=>bmBack());
function bmFlySel(){ const R=bmRows()[BM.sel]; if(R){ BM.fly={x:R.b.x,z:R.b.z}; if(BM.k<1.5) BM.fk=1.5; } }
function bmMove(d){ if(BM.focus==='cats'){ const n=bmCats().length; BM.cat=(BM.cat+d+n)%n; BM.sel=0; } else { const n=bmRows().length; if(!n) return; BM.sel=(BM.sel+d+n)%n; bmFlySel(); } bmRender(); uiSnd('move'); }
function bmPick(){ if(BM.focus==='cats'){ BM.focus='list'; BM.lk=''; BM.sel=0; bmRender(); bmFlySel(); bmHelp(); uiSnd('select'); return; } const R=bmRows()[BM.sel]; if(R) bmSetWp(R.b.x,R.b.z,true); }
function bmBack(all){ if(BM.focus==='list'&&!all){ BM.focus='cats'; } else BM.focus='map'; BM.fly=null; bmRender(); bmHelp(); uiSnd('back'); }
function bmCycle(d){ const n=bmCats().length; BM.cat=(BM.cat+d+n)%n; BM.sel=0; if(BM.focus==='list') bmFlySel(); bmRender(); bmHelp(); uiSnd('move'); }
function bmHelp(){ const pad=inputMode==='pad', K=(p,k,c)=>pad?`<kbd class="${c||''}">${p}</kbd>`:`<kbd>${k}</kbd>`, f=BM.focus;
  $('bmH').innerHTML=f==='cats'?`${K('▲▼','↑ ↓')}category ${K('A','Enter','pa')}show the list ${K('B','Esc','pb')}back to the map`:
    f==='list'?`${K('▲▼','↑ ↓')}choose ${K('LB RB','Q E')}category ${K('A','Enter','pa')}set waypoint ${K('B','Esc','pb')}back`:
    `${K('L stick','WASD')}move ${K('LT RT','- / +')}zoom ${K('A','Click','pa')}${BM.taxi?'go here':'waypoint'} ${K('LB RB','Q E')}filter ${K('Y','G','py')}legend ${K('B','Esc','pb')}close`; }
function openMap(o){
  if(BM.open||(state!=='play'&&state!=='pause')||CUT.on) return; closePhone();
  BM.prev=state; if(state==='pause') $('pause').hidden=true; state='map'; BM.open=true; BM.taxi=!!(o&&o.taxi);
  const pp=mapPos(); BM.x=pp.x; BM.z=pp.z; BM.k=Math.max(1.1,Math.min(innerWidth,innerHeight)/560); BM.focus='map'; BM.fly=null; BM.fk=0; BM.cnt=''; BM.lk=''; BM.mt=-9; BM.over=false;
  BM.st=bmStatic(); BM.bl=BM.st.slice(); $('bigmap').hidden=false; drawBigMap(); bmRender(); bmHelp(); uiSnd('select'); holdAudio(true);
  if(BM.taxi) toast('Pick a destination for your cab','gold');
}
function closeMap(){ if(!BM.open) return; BM.open=false; $('bigmap').hidden=true; state=BM.prev; if(state==='pause') $('pause').hidden=false;
  else holdAudio(false); BM.drag=null; uiSnd('back');
  if(BM.taxi&&WPT.p&&TAXI.st==='waiting'&&state==='play'){ BM.taxi=false; taxiRide(); } BM.taxi=false; }
function bmSetWp(x,z,keep){ if(!keep&&WPT.p&&hyp(WPT.p.x-x,WPT.p.z-z)<14/BM.k*2){ clearWaypoint(); return; } setWaypoint(x,z,true); toast('Waypoint set. Follow the purple line.','');
  if(BM.taxi) closeMap(); }
const BMMIN=()=>Math.min(innerWidth,innerHeight)/1150, BMMAX=7;
function bmZoom(f,sx,sy){ const k0=BM.k, k1=clamp(k0*f,BMMIN(),BMMAX); if(sx!=null){ const W=innerWidth/2, H=innerHeight/2; BM.x+=(sx-W)/k0-(sx-W)/k1; BM.z+=(sy-H)/k0-(sy-H)/k1; } BM.k=k1; BM.fk=0; }
function mapKey(e){ const c=e.code; if(e.repeat&&!/^Arrow|^Key[WASDQE]$|Minus|Equal|Numpad(Add|Subtract)/.test(c)) return;
  if(c===BIND.kb.map&&!/^(Enter|NumpadEnter|Space|Arrow\w+|Key[WASD]|Backspace|Delete)$/.test(c)){ closeMap(); return; } // the key you picked for the map in Controls closes it too
  if(c==='Equal'||c==='NumpadAdd'){ bmZoom(1.25); return; } if(c==='Minus'||c==='NumpadSubtract'){ bmZoom(.8); return; }
  if(c==='KeyQ'||c==='KeyE'){ bmCycle(c==='KeyQ'?-1:1); return; }
  if(BM.focus!=='map'){
    if(c==='ArrowUp'||c==='KeyW'||c==='ArrowDown'||c==='KeyS'){ bmMove(c==='ArrowUp'||c==='KeyW'?-1:1); return; }
    if(c==='Enter'||c==='Space'||c==='NumpadEnter'||(BM.focus==='cats'&&(c==='ArrowRight'||c==='KeyD'))){ bmPick(); return; }
    if(c==='Escape'||c==='Backspace'||c==='ArrowLeft'||c==='KeyA'){ bmBack(); return; } if(c==='KeyG'||c==='Tab'){ bmBack(true); return; }
    if(c==='KeyM') closeMap(); return; }
  if(c==='Escape'||c==='KeyM'||c==='KeyP') closeMap();
  else if(c==='Enter'||c==='Space'||c==='NumpadEnter'){ const h=BM.hov; bmSetWp(h?h.x:BM.x,h?h.z:BM.z); }
  else if(c==='Delete'||c==='Backspace'||c==='KeyX'){ if(WPT.p) clearWaypoint(); }
  else if(c==='KeyG'||c==='Tab'){ BM.focus='cats'; BM.cnt=''; bmRender(); bmHelp(); uiSnd('select'); }
  else if(c==='KeyC'){ const pp=playerPos(); BM.fly={x:pp.x,z:pp.z}; }
}
function mapPad(edge){
  { const b=BIND.pad.map; if(b>=0&&b!==0&&b!==2&&b!==3&&edge(b)){ closeMap(); return; } } // the button you picked for the map in Controls closes it too (A, X and Y belong to the map)
  if(edge(4)||edge(5)){ bmCycle(edge(4)?-1:1); return; }
  if(BM.focus!=='map'){
    if(edge(12)) bmMove(-1); if(edge(13)) bmMove(1);
    if(Math.abs(PAD.ly)>.6){ if(BM.nav<=0){ bmMove(PAD.ly>0?1:-1); BM.nav=.22; } } else BM.nav=0;
    if(edge(0)||(BM.focus==='cats'&&edge(15))) bmPick(); else if(edge(1)||(edge(14))) bmBack(); else if(edge(3)) bmBack(true); return; }
  if(edge(0)){ const h=BM.hov; bmSetWp(h?h.x:BM.x,h?h.z:BM.z); } if(edge(2)&&WPT.p) clearWaypoint();
  if(edge(3)){ BM.focus='cats'; BM.cnt=''; bmRender(); bmHelp(); uiSnd('select'); }
  if(edge(1)||edge(9)||edge(13)||edge(8)) closeMap(); if(edge(10)||edge(11)){ const pp=playerPos(); BM.fly={x:pp.x,z:pp.z}; }
}
bmc.addEventListener('wheel',e=>{ e.preventDefault(); bmZoom(e.deltaY<0?1.15:1/1.15,e.clientX,e.clientY); },{passive:false});
bmc.addEventListener('mousedown',e=>{ BM.drag={x:e.clientX,y:e.clientY,bx:BM.x,bz:BM.z}; BM.moved=0; BM.fly=null; });
addEventListener('mousemove',e=>{ if(!BM.open) return; BM.mx=e.clientX; BM.my=e.clientY; BM.mt=performance.now()/1000; BM.over=e.target===bmc; if(!BM.drag) return; const dx=e.clientX-BM.drag.x, dy=e.clientY-BM.drag.y; BM.moved=Math.max(BM.moved,hyp(dx,dy)); BM.x=BM.drag.bx-dx/BM.k; BM.z=BM.drag.bz-dy/BM.k; $('bigmap').classList.toggle('drag',BM.moved>4); });
addEventListener('mouseup',e=>{ if(!BM.drag||!BM.open){ BM.drag=null; return; } const was=BM.drag; BM.drag=null; $('bigmap').classList.remove('drag');
  if(BM.moved<5&&e.target===bmc){ const h=BM.hov; if(h) bmSetWp(h.x,h.z); else bmSetWp(was.bx+(e.clientX-innerWidth/2)/BM.k,was.bz+(e.clientY-innerHeight/2)/BM.k); } });
function mapPos(){ // underground, show the station you're under
  const R=typeof TRANSIT!=='undefined'?TRANSIT.riding():null;
  if((P.zone==='subway'||(R&&R.kind==='subway'))&&typeof TTC!=='undefined'&&TTC.city) return {x:TTC.city.x,z:TTC.city.z};
  return playerPos(); }
function streetAt(x,z){ const S=nearRoad(x,z); if(S.off>16) return ''; const vert=S.a[0]===S.b[0]; return vert?nsName(S.a[0]):ewName(S.a[1],x); }
function crossAt(x,z){ const i=Math.round(x/CELL), j=Math.round(z/CELL); if(Math.abs(x-i*CELL)<14&&Math.abs(z-j*CELL)<14&&validNode(i,j)) return nsName(i)+' & '+ewName(j,x); return ''; }
function bigMapTick(dt){
  const sp=520/BM.k*dt; let mx=0, mz=0;
  if(BM.focus==='map'){ if(keys.KeyA||keys.ArrowLeft) mx--; if(keys.KeyD||keys.ArrowRight) mx++; if(keys.KeyW||keys.ArrowUp) mz--; if(keys.KeyS||keys.ArrowDown) mz++;
    if(PAD.on){ mx+=PAD.lx; mz+=PAD.ly; } if(mx||mz){ BM.fly=null; BM.mt=-9; } }
  if(PAD.on){ const z=PAD.rt-PAD.lt; if(Math.abs(z)>.05) bmZoom(Math.exp(z*1.8*dt)); if(Math.abs(PAD.ry)>.2) bmZoom(Math.exp(-PAD.ry*1.6*dt)); }
  if(BM.nav>0) BM.nav-=dt;
  if(BM.fly){ const f=Math.min(1,dt*7); BM.x+=(BM.fly.x-BM.x)*f; BM.z+=(BM.fly.z-BM.z)*f; if(BM.fk) BM.k+=(BM.fk-BM.k)*f; if(hyp(BM.fly.x-BM.x,BM.fly.z-BM.z)<.5&&(!BM.fk||Math.abs(BM.fk-BM.k)<.01)){ BM.fly=null; BM.fk=0; } }
  BM.x=clamp(BM.x+mx*sp,WB.x0+40,WB.x0+WB.w-40); BM.z=clamp(BM.z+mz*sp,WB.z0+40,520);
  drawBigMap();
}
// ---- drawing ----
const BMGREEN={park:1,qpark:1,valley:1,brickworks:1}, BMLEAFY={rosedale:1,annex:1,riverdale:1,cabbage:1};
const BMART={ns:{'-3':1,'-2':1,0:1},ew:{'-4':1,0:1,1:1}}; // Spadina, University, Yonge · Bloor, Queen, King
// the city itself, drawn from the world: lake, land, blocks, roads, buildings (the big map every frame; the minimap from a copy made once)
function bmAtlas(c,k,vis){
  // the lake, then the land
  const lg=c.createLinearGradient(0,250,0,700); lg.addColorStop(0,'#123049'); lg.addColorStop(1,'#0b1d30'); c.fillStyle=lg; c.fillRect(-3000,250,6000,3000);
  c.fillStyle='#161b1a'; c.fillRect(WB.x0,WB.z0,WB.w,256-WB.z0); // the land out past the city: fields and suburbs
  c.fillStyle='#181c24'; c.fillRect(CITYB.x0,CITYB.z0,CITYB.x1-CITYB.x0,256-CITYB.z0);
  c.beginPath(); for(const L of LAND){ c.moveTo(L.pts[0][0],L.pts[0][1]); for(let q=1;q<L.pts.length;q++) c.lineTo(L.pts[q][0],L.pts[q][1]); c.closePath(); }
  c.fillStyle='#1d2b26'; c.fill(); c.lineWidth=5/k; c.strokeStyle='rgba(110,170,220,.16)'; c.stroke();
  c.beginPath(); c.moveTo(WB.x0,252); c.lineTo(WB.x0+WB.w,252); c.lineWidth=6/k; c.strokeStyle='rgba(110,170,220,.18)'; c.stroke();
  // blocks: pavement, then green for parks and the valley
  c.fillStyle='#232832'; for(const key in blockInfo){ const [i,j]=key.split(',').map(Number), cx=(i+.5)*CELL, cz=(j+.5)*CELL; if(vis(cx,cz,40)) c.fillRect(cx-32,cz-32,64,64); }
  for(const [col,set] of [['#203a2b',BMGREEN],['#1f2a27',BMLEAFY]]){ c.fillStyle=col; c.beginPath(); for(const key in blockInfo){ if(!set[blockInfo[key]]) continue; const [i,j]=key.split(',').map(Number), cx=(i+.5)*CELL, cz=(j+.5)*CELL; if(vis(cx,cz,40)) c.rect(cx-28,cz-28,56,56); } c.fill(); }
  // roads: streets, the big streets a little brighter, the expressways in gold
  c.lineCap='butt'; const road=(ax,az,bx,bz,w,col)=>{ c.beginPath(); c.moveTo(ax,az); c.lineTo(bx,bz); c.lineWidth=w; c.strokeStyle=col; c.stroke(); };
  for(let i=IMIN;i<=IMAX;i++) road(i*CELL,CITYB.z0,i*CELL,248,16,'#3a4150'); for(let j=JMIN;j<=JMAX;j++) road(CITYB.x0,j*CELL,CITYB.x1,j*CELL,16,'#3a4150');
  for(const i in BMART.ns) road(i*CELL,CITYB.z0,i*CELL,248,16,'#4a5366'); for(const j in BMART.ew) road(CITYB.x0,j*CELL,CITYB.x1,j*CELL,16,'#4a5366');
  road(CITYB.x0,240,CITYB.x1,240,16,'#4a5366'); // Lake Shore
  for(const R of BMROADS) if(!R.hw&&vis(R.pts[0][0],R.pts[0][1],2600)){ c.beginPath(); c.moveTo(R.pts[0][0],R.pts[0][1]); for(const p of R.pts) c.lineTo(p[0],p[1]); c.lineWidth=R.w||14; c.strokeStyle=R.col||'#3a4150'; c.stroke(); } // the main roads out past the city
  const hw=(pts,w)=>{ c.beginPath(); c.moveTo(pts[0][0],pts[0][1]); for(const p of pts) c.lineTo(p[0],p[1]); c.lineJoin='round'; c.lineWidth=w+Math.max(3,3/k); c.strokeStyle='#5a4316'; c.stroke(); c.lineWidth=w; c.strokeStyle='#c99a3a'; c.stroke(); };
  for(const R of BMROADS) if(R.hw) hw(R.pts,R.w||12); // the Gardiner, the DVP, the 401, the 427 and their ramps
  // buildings, lit a little by height, with a soft shadow
  const BS=[[],[],[]]; for(const w of WALLS){ if(w.y0>1||w.h<2.5||!vis(w.x,w.z,30)) continue; BS[w.h<14?0:w.h<40?1:2].push(w); }
  c.fillStyle='rgba(0,0,0,.35)'; c.beginPath(); const so=Math.max(.8,1.6/k); for(const L of BS) for(const w of L) c.rect(w.x-w.w/2+so,w.z-w.d/2+so,w.w,w.d); c.fill();
  ['#2f3542','#384050','#46506a'].forEach((col,q)=>{ c.fillStyle=col; c.beginPath(); for(const w of BS[q]) c.rect(w.x-w.w/2,w.z-w.d/2,w.w,w.d); c.fill(); });
  { const B2=[[],[],[]]; for(const b of BMBOX) if(vis(b[0],b[1],40)) B2[b[4]<14?0:b[4]<40?1:2].push(b); c.fillStyle='rgba(0,0,0,.35)'; c.beginPath(); for(const L of B2) for(const b of L) c.rect(b[0]-b[2]/2+so,b[1]-b[3]/2+so,b[2],b[3]); c.fill();
    ['#2c3240','#384050','#46506a'].forEach((col,q)=>{ c.fillStyle=col; c.beginPath(); for(const b of B2[q]) c.rect(b[0]-b[2]/2,b[1]-b[3]/2,b[2],b[3]); c.fill(); }); }
}
let MAPD=null; const MAPDK=.85, MAPT=512; // the minimap's copy of the atlas: the whole world, one pixel a pixel at the minimap's scale,
// in tiles of 512 (one big picture of the whole world is slow to draw from, every frame), each with a 2-pixel rim from its neighbours so no seams show
function mapAtlas(){ if(MAPD) return MAPD; const W=Math.round(WB.w*MAPDK), H=Math.round((300-WB.z0)*MAPDK), big=document.createElement('canvas'); big.width=W; big.height=H; const c=big.getContext('2d');
  c.fillStyle='#0d1016'; c.fillRect(0,0,W,H); c.setTransform(MAPDK,0,0,MAPDK,-WB.x0*MAPDK,-WB.z0*MAPDK); bmAtlas(c,.85,(x,z)=>x>WB.x0-60&&x<WB.x0+WB.w+60&&z>WB.z0-60&&z<360);
  MAPD={W,H,n:Math.ceil(W/MAPT),m:Math.ceil(H/MAPT),t:[]}; for(let j=0;j<MAPD.m;j++) for(let i=0;i<MAPD.n;i++){ const t=document.createElement('canvas'); t.width=Math.min(MAPT,W-i*MAPT)+4; t.height=Math.min(MAPT,H-j*MAPT)+4; const x=t.getContext('2d'); x.fillStyle='#0d1016'; x.fillRect(0,0,t.width,t.height); x.drawImage(big,2-i*MAPT,2-j*MAPT); MAPD.t.push(t); }
  return MAPD; }
// draw the part of it over the world rectangle x0..x1, z0..z1 (ctx set up in world units)
function mapAtlasDraw(ctx,x0,z0,x1,z1){ const A=mapAtlas(), p0=(x0-WB.x0)*MAPDK, q0=(z0-WB.z0)*MAPDK, p1=(x1-WB.x0)*MAPDK, q1=(z1-WB.z0)*MAPDK;
  for(let j=Math.max(0,Math.floor(q0/MAPT));j<=Math.min(A.m-1,Math.floor(q1/MAPT));j++) for(let i=Math.max(0,Math.floor(p0/MAPT));i<=Math.min(A.n-1,Math.floor(p1/MAPT));i++){ const t=A.t[j*A.n+i], ox=i*MAPT-2, oz=j*MAPT-2;
    const a=Math.max(p0,ox+1), b=Math.min(p1,ox+t.width-1), c=Math.max(q0,oz+1), d=Math.min(q1,oz+t.height-1); if(b<=a||d<=c) continue; ctx.drawImage(t,a-ox,c-oz,b-a,d-c,WB.x0+a/MAPDK,WB.z0+c/MAPDK,(b-a)/MAPDK,(d-c)/MAPDK); } }
function drawBigMap(){
  const dpr=Math.min(1.5,devicePixelRatio||1), W=innerWidth, H=innerHeight;
  if(bmc.width!==Math.round(W*dpr)||bmc.height!==Math.round(H*dpr)){ bmc.width=Math.round(W*dpr); bmc.height=Math.round(H*dpr); }
  const c=bmx, k=BM.k, fl=(time*4|0)%2, pp=mapPos(), CF=bmCats()[BM.cat], cf=CF?CF.c.id:'all';
  const x0=BM.x-W/2/k, x1=BM.x+W/2/k, z0=BM.z-H/2/k, z1=BM.z+H/2/k, vis=(x,z,m)=>x>x0-m&&x<x1+m&&z>z0-m&&z<z1+m;
  c.setTransform(dpr,0,0,dpr,0,0); c.fillStyle='#0d1016'; c.fillRect(0,0,W,H);
  c.save(); c.translate(W/2,H/2); c.scale(k,k); c.translate(-BM.x,-BM.z);
  bmAtlas(c,k,vis);
  // names: districts, then streets along the streets
  const lab=(x,z,t,px,col,a,rot,weight,sp)=>{ c.save(); c.translate(x,z); if(rot) c.rotate(rot); c.scale(1/k,1/k); c.globalAlpha=a==null?1:a; c.font=`${weight||700} ${px}px Archivo,sans-serif`; if('letterSpacing' in c) c.letterSpacing=(sp||0)+'px'; c.textAlign='center'; c.textBaseline='middle';
    c.lineWidth=3.5; c.lineJoin='round'; c.strokeStyle='rgba(9,11,16,.9)'; c.strokeText(t,0,0); c.fillStyle=col||'#e9edf5'; c.fillText(t,0,0); c.restore(); };
  if(k>1.05){ const fs=k>2?11.5:10.5; // street names
    for(let i=IMIN;i<=IMAX;i++){ const n=nsName(i).toUpperCase(); for(let z=JMIN*CELL+40;z<JMAX*CELL;z+=CELL*(k>2?1:2)) if(vis(i*CELL,z,60)) lab(i*CELL,z,n,fs,'rgba(233,237,245,.78)',1,-Math.PI/2,700,.6); }
    for(let j=JMIN;j<=JMAX;j++) for(let x=IMIN*CELL+40;x<IMAX*CELL;x+=CELL*(k>2?1:2)) if(vis(x,j*CELL,60)) lab(x,j*CELL,ewName(j,x).toUpperCase(),fs,'rgba(233,237,245,.78)',1,0,700,.6); }
  if(k>.55) for(const D of DISTRICTS) if(vis(D[1],D[2],120)) lab(D[1],D[2],D[0],k>1.4?13:11.5,'rgba(160,184,230,.7)',1,0,800,2.6);
  // what the rest of the game draws (transit lines, race routes, players), with its icons collected for the legend
  MICOL=[]; try{ modAll('bigmap',c,k); }catch(e){ console.error(e); } const col=MICOL; MICOL=null; BM.bl=bmMerge(col);
  // the route, the cops, the pins
  const rt=GPS.route; if(rt&&rt.pts.length>1){ c.beginPath(); c.moveTo(pp.x,pp.z); for(let q=1;q<rt.pts.length;q++) c.lineTo(rt.pts[q][0],rt.pts[q][1]);
    c.lineJoin='round'; c.lineCap='round'; c.lineWidth=9/k; c.strokeStyle='rgba(8,10,16,.75)'; c.stroke(); c.lineWidth=4.5/k; c.strokeStyle=WPT.p?'#c86bff':'#ffc23d'; c.stroke(); }
  if(WA.stars>0){ for(const v of vehicles) if(isCop(v)&&!v.wrecked){ c.beginPath(); c.arc(v.pos.x,v.pos.z,4.5/k,0,TAU); c.fillStyle=fl?'#ff3b3b':'#3b6bff'; c.fill(); } }
  // the icons: the picked category bright, the rest faded; places' names when there's room
  const mxw=BM.x+(BM.mx-W/2)/k, mzw=BM.z+(BM.my-H/2)/k, mouse=BM.over&&performance.now()/1000-BM.mt<2.5&&inputMode!=='pad', hx=mouse?mxw:BM.x, hz=mouse?mzw:BM.z; let hov=null, hd=15/k;
  const sel=BM.focus==='list'?(bmRows()[BM.sel]||{}).b:null, px=k>1.6?10:8.5;
  const draw=(b,a,r,ring)=>{ c.save(); c.translate(b.x,b.z); c.scale(1/k,1/k); c.globalAlpha=a; c.beginPath(); c.arc(0,0,r+1.6,0,TAU); c.fillStyle='rgba(8,10,16,.85)'; c.fill();
    c.beginPath(); c.arc(0,0,r,0,TAU); c.fillStyle=b.col; c.fill(); glyph(c,b.g,r*1.32); if(ring){ c.beginPath(); c.arc(0,0,r+5,0,TAU); c.lineWidth=2.5; c.strokeStyle='#fff'; c.stroke(); } c.restore(); };
  const on=b=>cf==='all'?!BMQUIET[b.cat]||k>2.2:b.cat===cf;
  for(const b of BM.bl){ if(!vis(b.x,b.z,20)) continue; if(!on(b)){ if(cf!=='all') draw(b,.22,px*.7); continue; } }
  for(const b of BM.bl){ if(!vis(b.x,b.z,20)||!on(b)) continue; const d=hyp(b.x-hx,b.z-hz); if(d<hd){ hd=d; hov=b; } draw(b,1,cf==='all'?px:px+1,b===sel); if(cf!=='all'&&k>1.15||k>2.6) lab(b.x,b.z+(px+12)/k,b.nm,11,'#f3efe6',.95,0,700); }
  if(sel&&!on(sel)) draw(sel,1,px+1,true);
  BM.hov=hov; if(hov&&hov!==sel){ c.save(); c.translate(hov.x,hov.z); c.scale(1/k,1/k); c.beginPath(); c.arc(0,0,px+5,0,TAU); c.lineWidth=2; c.strokeStyle='rgba(255,255,255,.8)'; c.stroke(); c.restore(); }
  const pin=(x,z,col)=>{ c.save(); c.translate(x,z); c.scale(1/k,1/k); c.beginPath(); c.ellipse(0,0,6,2.5,0,0,TAU); c.fillStyle='rgba(0,0,0,.45)'; c.fill();
    c.beginPath(); c.moveTo(0,0); c.bezierCurveTo(-9,-12,-11,-17,-11,-22); c.arc(0,-22,11,Math.PI,0); c.bezierCurveTo(11,-17,9,-12,0,0); c.closePath(); c.fillStyle=col; c.fill(); c.lineWidth=2; c.strokeStyle='#0b1220'; c.stroke();
    c.beginPath(); c.arc(0,-22,4,0,TAU); c.fillStyle='#0b1220'; c.fill(); c.restore(); };
  if(objTarget) pin(objTarget.x,objTarget.z,'#ffc23d');
  if(WPT.p) pin(WPT.p.x,WPT.p.z,'#c86bff');
  if(TAXI.v&&!TAXI.v.removed){ c.beginPath(); c.arc(TAXI.v.pos.x,TAXI.v.pos.z,5/k,0,TAU); c.fillStyle='#ffe36a'; c.fill(); c.lineWidth=1.5/k; c.strokeStyle='#111'; c.stroke(); }
  { const ph=P.mode==='car'&&P.car?P.car.h:P.h, pu=1+.18*Math.sin(time*3); c.save(); c.translate(pp.x,pp.z); c.scale(1/k,1/k);
    c.beginPath(); c.arc(0,0,16*pu,0,TAU); c.fillStyle='rgba(120,170,255,.16)'; c.fill(); c.rotate(Math.atan2(Math.cos(ph),Math.sin(ph)));
    c.beginPath(); c.moveTo(11,0); c.lineTo(-8,8); c.lineTo(-3.5,0); c.lineTo(-8,-8); c.closePath(); c.fillStyle='#fff'; c.fill(); c.lineWidth=2; c.strokeStyle='#0b1220'; c.stroke(); c.restore(); }
  c.restore();
  // the card: what's under the cursor
  $('bmX').classList.toggle('off',mouse||!!sel); if(sel&&!(mouse&&hov)) hov=sel; const cx=hov?hov.x:hx, cz=hov?hov.z:hz;
  const st=crossAt(cx,cz)||streetAt(cx,cz)||(cz>256?'Lake Ontario':''), dd=hyp(cx-pp.x,cz-pp.z);
  const info=(hov?`<b>${nesc0(hov.nm)}</b><small>${nesc0(hov.sub||'')}${st?' · '+st:''} · ${fmtD(dd)} away</small>`:`<b>${st||'Toronto'}</b><small>${fmtD(dd)} away${WPT.p?' · purple pin: your waypoint':''}</small>`)+(BM.taxi?'<small style="color:#ffe36a">Choose where the cab takes you</small>':'');
  if($('bmI').innerHTML!==info) $('bmI').innerHTML=info;
  const loc=(crossAt(pp.x,pp.z)||streetAt(pp.x,pp.z)||'Toronto')+(typeof areaName==='function'?' · '+areaName(pp.x,pp.z):''); if($('bmLoc').textContent!==loc) $('bmLoc').textContent=loc;
  { const want=110/k, n=[10,20,50,100,200,500,1000].find(v=>v>=want*.6)||1000, S=$('bmS'); S.firstChild.textContent=n>=1000?n/1000+' km':n+' m'; S.lastChild.style.width=(n*k).toFixed(0)+'px'; }
  bmRender();
}

// ---- the phone camera: rear (first person) or selfie ----
function phoneCamera(dt){
  if(!PHN.cam) return null;
  if(PAD.on&&inputMode==='pad'){ if(PHN.cam==='back'){ camA-=PAD.rx*Math.abs(PAD.rx)*1.8*dt; PHN.pitch=clamp(PHN.pitch-PAD.ry*Math.abs(PAD.ry)*1.2*dt,-.7,.6); } else { PHN.so=clamp(PHN.so-PAD.rx*1.4*dt,-1.1,1.1); PHN.pitch=clamp(PHN.pitch-PAD.ry*.8*dt,-.4,.5); } }
  else if(PHN.cam==='back'&&P.mode==='foot') camA+=angDiff(camA,P.h)*Math.min(1,dt*5);
  if(P.mode==='car'&&P.car){ const v=P.car, b=v.s.bike;
    if(PHN.cam==='back'){ const e=carPt(v,b?0:-.38,b?1.75:1.28,b?.2:.15), f=carPt(v,b?0:-.38,b?1.6:1.2+PHN.pitch*6,12); return {pos:e,look:f,fov:62}; }
    return {pos:carPt(v,b?0:-.2,b?1.7:1.38,b?1.5:.95),look:carPt(v,b?0:-.38,b?1.5:1.15,-.4),fov:72}; }
  const ey=pY()+1.62;
  if(PHN.cam==='back'){ if(!P.hideDev){ P.hideDev=true; dev.g.visible=false; } const fx=Math.sin(camA), fz=Math.cos(camA);
    return {pos:[P.x+fx*.25,ey,P.z+fz*.25],look:[P.x+fx*10,ey+Math.tan(PHN.pitch)*10,P.z+fz*10],fov:60}; }
  if(P.hideDev){ P.hideDev=false; dev.g.visible=true; }
  const a=P.h+PHN.so, fx=Math.sin(a), fz=Math.cos(a);
  return {pos:[P.x+fx*1.75,ey+.22+PHN.pitch,P.z+fz*1.75],look:[P.x,ey-.18,P.z],fov:60};
}

mod({
  update(dt){
    if(hasPhone()){ HSPhone.update(dt); if(inputMode!==PHN.im){ PHN.im=inputMode; HSPhone.setInputMode(inputMode); } if(HSPhone.isOpen()&&!canPhone()) closePhone(); }
    taxiTick(dt); emsPlayerTick();
    if(WPT.p){ const pp=playerPos(); if(hyp(WPT.p.x-pp.x,WPT.p.z-pp.z)<(P.mode==='car'?16:7)){ clearWaypoint(true); toast('You have arrived','gold'); ding(); } }
    // the story texts you, the city reports on you
    if(M.phase!==PHN.lastPhase){ const was=PHN.lastPhase; PHN.lastPhase=M.phase;
      if(M.phase===1&&was===0&&hasPhone()) setTimeout(()=>HSPhone.receive('unk','You have the bag. Bring it to Kensington Market. Now. Don\'t open it.'),2500);
      if(M.phase===2) newsPush('Shots fired near Kensington Market','Witnesses describe a black SUV and "a guy in a hatchback who drove like it was a getaway." Police are asking the public to stay away.','Breaking');
      if(M.phase===4&&was===3){ if(hasPhone()){ setTimeout(()=>HSPhone.receive('unk','Locker 66. Good. Keep your phone on.'),3000); setTimeout(()=>HSPhone.email({from:'no-reply@anon-mail',subject:'Payment',body:'$25,000. You did not see what was in the bag. You do not know us.\n\nWe will be in touch.'}),6000); } } }
    if(WA.stars>=3&&PHN.maxStars<3) newsPush('Police chase tears through downtown','Multiple cruisers are pursuing a suspect through the core. Drivers are asked to pull over and let them pass.','Breaking');
    if(WA.stars===0&&PHN.maxStars>=3) newsPush('Suspect escapes police, again','Police say the suspect "got away this time" and urged anyone with a dashcam to come forward.','Crime');
    PHN.maxStars=WA.stars===0?0:Math.max(PHN.maxStars,WA.stars);
    if(robCur&&!PHN.rob) PHN.rob=robCur.S; else if(!robCur&&PHN.rob){ const S=PHN.rob; PHN.rob=null; setTimeout(()=>newsPush(`Armed robbery at ${S.nm}`,`A suspect pointed a gun at staff and fled with cash from the till. ${pick(['Nobody was hurt.','The clerk described the suspect as "rude."','Police are reviewing the security footage.','The store reopened an hour later. This is Toronto.'])}`,'Crime'),20000); }
    if(!PHN.started&&state==='play'&&!CUT.on&&hasPhone()){ PHN.started=true;
      setTimeout(()=>HSPhone.receive('ttc','TTC time indicator: text the stop number from any bus or streetcar stop sign and we\'ll reply with the next arrivals.'),1500);
      setTimeout(()=>{ if(state==='play') HSPhone.receive('mom','Dev, did you eat today? Call your mother.'); },60000);
      setTimeout(()=>{ if(state==='play'&&hasPhone()) toast(inputMode==='pad'?'Phone: d-pad up · Map: d-pad down':'Phone: T · Map: M','gold'); },9000); }
  },
  use(){ if(TAXI.st==='waiting'&&TAXI.v&&P.mode==='foot'&&hyp(TAXI.v.pos.x-P.x,TAXI.v.pos.z-P.z)<7){ taxiRide(); return true; } return false; },
  hint(){ if(TAXI.st==='waiting'&&TAXI.v&&P.mode==='foot'&&hyp(TAXI.v.pos.x-P.x,TAXI.v.pos.z-P.z)<7) return btnK('use')+(WPT.p?' ride the cab to your waypoint':' get in the cab (then pick a spot on the map)'); return ''; },
  camera(dt){ return phoneCamera(dt); },
  minimap(ctx,k){ if(TAXI.v&&!TAXI.v.removed){ ctx.beginPath(); ctx.arc(TAXI.v.pos.x,TAXI.v.pos.z,4.2/k,0,TAU); ctx.fillStyle='#ffe36a'; ctx.fill(); ctx.lineWidth=1.4/k; ctx.strokeStyle='#111'; ctx.stroke(); }
    if(WPT.p){ const pp=playerPos(); let dx=WPT.p.x-pp.x, dz=WPT.p.z-pp.z; const d=hyp(dx,dz), mr=92/k; if(d>mr){ dx*=mr/d; dz*=mr/d; }
      ctx.save(); ctx.translate(pp.x+dx,pp.z+dz); ctx.scale(1/k,1/k); ctx.beginPath(); ctx.moveTo(0,-7); ctx.lineTo(6,0); ctx.lineTo(0,7); ctx.lineTo(-6,0); ctx.closePath(); ctx.fillStyle='#c86bff'; ctx.fill(); ctx.lineWidth=1.6; ctx.strokeStyle='#15161a'; ctx.stroke(); ctx.restore(); } },
  reset(){ closePhone(); if(PHN.cam){ PHN.cam=null; $('hud').classList.remove('cine'); } if(TAXI.st==='riding'){ P.hideDev=false; } if(TAXI.v) taxiCancel(); }
});
MODS.unshift(MODS.pop()); // the phone camera and the cab go first
$('mapbtn').addEventListener('click',()=>openMap());

// ================= sound: audio.js synthesizes everything; this drives it from the game =================
function HSA(){ return !!(window.HSAudio&&HSAudio.ready&&!muted); }
function gunS(kind,x,z,vol,dur,freq){ if(HSA()){ try{ HSAudio.gun(kind,{x,z}); }catch(e){} } else bang(vol,dur,freq); }
const punchS=()=>{ if(HSA()) HSAudio.impact('punch',null,.8); else thud(.35); };
const SND={eng:new Map(),sir:new Map(),club:new Map(),skid:null,pe:null,pv:null,t:0,stars:0,lock:0,phase:-1,step:0,lx:null,lz:0,inCar:false,np:'',flash:0};
const SNDV=new THREE.Vector3();
function engKind(v){ const s=v.s; if(s.snd) return s.snd; if(s.bike) return 'bike'; if(v.type==='sports') return 'sports'; if(s.cargo||v.type==='van') return 'truck'; return 'car'; }
function sirKind(v){ return v.role==='ems'?'ambulance':v.role==='fire'?'fire':'police'; }
function radioStep(d){
  if(!window.HSAudio||!HSAudio.radio){ return; } if(!HSA()){ toast(muted?'Sound is off (N turns it back on)':'Radio needs sound: click or press a key first',''); return; }
  const R=HSAudio.radio, n=R.stations.length; let i=R.isOn&&!R.isOn()?-1:R.index; i=i<0?(d>0?0:n-1):i+d; if(i>=n||i<0) i=-1;
  R.set(i); if(i>=0) R.on(true); SND.flash=3.5; uiSnd('move'); radioHud(true);
}
function radioHud(force){
  const el=$('radio'); if(!window.HSAudio||!HSAudio.ready){ return false; }
  const R=HSAudio.radio, on=(R.isOn?R.isOn():true)&&R.index>=0, np=on?R.nowPlaying():null; // (switched off, the station list says 'Radio Off' with no song: say it plainly)
  const txt=np?`${np.station}${String(np.station).includes(np.freq)?'':' '+np.freq} · ${np.title} — ${np.artist}`:'Radio off · '+(inputMode==='pad'?'d-pad ◀ ▶':keyName(BIND.kb.radio))+' to tune';
  if(txt!==SND.np||force){ SND.np=txt; el.textContent=txt; el.style.borderRightColor=np&&np.color?np.color:'#6b6f78'; }
  return true;
}
function soundTick(dt){
  const A=window.HSAudio; if(!A) return;
  if(audioHeld&&state==='play') holdAudio(false); // back in the game: never stay silent
  A.setMuted(muted);
  if(!A.ready) return;
  camera.getWorldDirection(SNDV); A.setListener(camera.position.x,camera.position.z,Math.atan2(SNDV.x,SNDV.z));
  const pp=playerPos(), c=P.car;
  // your engine and the radio
  if(c&&!c.wrecked&&P.mode==='car'){ if(SND.pv!==c){ if(SND.pe) SND.pe.stop(); SND.pe=A.engine(engKind(c)); SND.pv=c; }
    SND.pe.set({speed:hyp(c.vx,c.vz),throttle:CUT.on?.1:P.in.thr,load:Math.abs(P.in.thr),pos:{x:c.pos.x,z:c.pos.z}}); }
  else if(SND.pe){ SND.pe.stop(); SND.pe=null; SND.pv=null; }
  const inCar=P.mode==='car'&&!!c; if(inCar!==SND.inCar){ SND.inCar=inCar; A.radio.on(inCar); if(inCar){ SND.flash=4; radioHud(true); } }
  // skids
  if(!SND.skid) SND.skid=A.skid();
  let sk=0; if(c&&!c.s.bike&&!c.air){ const sp=hyp(c.vx,c.vz), lat=Math.abs(c.vx*Math.cos(c.h)-c.vz*Math.sin(c.h)); sk=clamp((lat-2.6)/7,0,1); if(P.in.hb&&sp>7) sk=Math.max(sk,.55); }
  SND.skid.set({amount:sk,pos:c?{x:c.pos.x,z:c.pos.z}:null});
  // traffic engines and sirens near you (re-picked a few times a second)
  SND.t-=dt; if(SND.t<=0){ SND.t=.3;
    const near=vehicles.filter(v=>v!==c&&v.driver&&!v.wrecked&&!v.removed&&hyp(v.vx,v.vz)>1&&hyp(v.pos.x-pp.x,v.pos.z-pp.z)<55).sort((a,b)=>hyp(a.pos.x-pp.x,a.pos.z-pp.z)-hyp(b.pos.x-pp.x,b.pos.z-pp.z)).slice(0,5);
    for(const [v,h] of SND.eng) if(!near.includes(v)){ h.stop(); SND.eng.delete(v); }
    for(const v of near) if(!SND.eng.has(v)) SND.eng.set(v,A.engine(engKind(v)));
    const sirs=vehicles.filter(v=>!v.removed&&!v.wrecked&&((isCop(v)&&v.ai==='chase'&&v.driver)||v.siren)&&hyp(v.pos.x-pp.x,v.pos.z-pp.z)<260).sort((a,b)=>hyp(a.pos.x-pp.x,a.pos.z-pp.z)-hyp(b.pos.x-pp.x,b.pos.z-pp.z)).slice(0,4);
    for(const [v,h] of SND.sir) if(!sirs.includes(v)){ h.stop(); SND.sir.delete(v); }
    for(const v of sirs) if(!SND.sir.has(v)) SND.sir.set(v,A.siren(sirKind(v)));
    // nightclubs thump through the walls when they're open
    for(const S of SHOPS){ if(S.k!=='club') continue; const d=hyp(S.x-pp.x,S.z-pp.z), want=clubOpen()&&d<95;
      if(want&&!SND.club.has(S)) SND.club.set(S,A.club({x:S.x,z:S.z})); else if(!want&&SND.club.has(S)){ SND.club.get(S).stop(); SND.club.delete(S); } }
  }
  for(const [v,h] of SND.eng) h.set({speed:hyp(v.vx,v.vz),throttle:.35,pos:{x:v.pos.x,z:v.pos.z}});
  for(const [v,h] of SND.sir) h.set({on:true,pos:{x:v.pos.x,z:v.pos.z}});
  for(const [S,h] of SND.club) h.set({pos:{x:S.x,z:S.z},level:shopIn===S?1:.5});
  const under=P.zone==='subway'||P.zone==='tunnel'; A.setInterior(shopIn&&shopIn.k!=='club'?.7:under?.6:0);
  // the city around you
  let crowd=clamp(1-hyp(pp.x-40,pp.z+40)/70,0,1)*.7; for(const S of SHOPS) if((S.k==='bar'||(S.k==='club'&&clubOpen()))) crowd=Math.max(crowd,clamp(1-hyp(S.x-pp.x,S.z-pp.z)/40,0,1)*(S.k==='club'?.9:.5));
  const cy=camera.position.y;
  A.ambience({city:under?.12:clamp(.85-cy/400,.15,.85),night:NIGHT,rain:under?0:WX.rain||0,wind:clamp(WX.wind/45+cy/300,0,1),water:under?0:clamp((pp.z-205)/70,0,1),crowd:under?.35:crowd,birds:(1-NIGHT)*(1-(WX.rain||0))*.45,height:clamp(cy/350,0,1)});
  // footsteps
  if(P.mode==='foot'&&!P.fly&&!CUT.on){ if(SND.lx===null){ SND.lx=P.x; SND.lz=P.z; }
    SND.step+=hyp(P.x-SND.lx,P.z-SND.lz); const stride=P.moving&&hyp(P.x-SND.lx,P.z-SND.lz)>dt*5.5?1.7:1.25;
    if(SND.step>stride){ SND.step=0; A.footstep(P.wet?'water':shopIn?'wood':'concrete',{x:P.x,z:P.z}); } }
  SND.lx=P.x; SND.lz=P.z;
  // music cues
  if(WA.stars>SND.stars&&P.lock<=0) A.stinger('wanted_up'); else if(SND.stars>0&&WA.stars===0&&P.lock<=0) A.stinger('wanted_lost'); SND.stars=WA.stars;
  if(P.lock>0&&SND.lock<=0) A.stinger(P.koKind==='cuffed'?'busted':'wasted'); SND.lock=P.lock;
  if(M.phase!==SND.phase){ if(M.phase===1&&SND.phase===0) A.stinger('mission_start'); if(M.phase===4&&SND.phase===3) A.stinger('mission_pass'); SND.phase=M.phase; }
  A.update(dt);
}
addEventListener('pointerdown',()=>{ if(window.HSAudio&&state!=='start') try{ HSAudio.init(); applyVolume(); }catch(e){} });
addEventListener('keydown',()=>{ if(window.HSAudio&&state!=='start'&&!HSAudio.ready) try{ HSAudio.init(); applyVolume(); }catch(e){} });
if(window.HSAudio&&HSAudio.radio) HSAudio.radio.onChange=()=>{ SND.flash=Math.max(SND.flash,3); };
mod({
  update(dt){ soundTick(dt); },
  reset(){ if(window.HSAudio&&HSAudio.ready){ HSAudio.alarm(false); } }
});

