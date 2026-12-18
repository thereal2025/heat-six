// Heat Six · Fitness. Four Iron Six gyms with real workouts, a body that shows the work, and a Fitness app on the phone.
// Three numbers from 0 to 100: cardio (running, swimming, the treadmill, the spin bike), strength (bench, squat, curls, pull-ups,
// the heavy bag) and diet (what you eat and drink). Fit means quicker on foot, a long sprint before you're winded and a harder
// punch. Strength fills out the arms, chest and shoulders; a junk diet with no cardio puts on a belly.

// ================= the numbers =================
const FITCAP=12, GYMFEE=150; // the most one day of training adds to cardio or to strength · a membership (all four gyms, for good)
const FITDAY0=()=>({km:0,kin:0,kout:0,sets:0,reps:0,min:0,gc:0,gs:0});
function fitClean(f){ f=f&&typeof f==='object'?f:{}; const n=(v,d)=>v!==null&&v!==''&&isFinite(+v)?+v:d;
  const o={c:clamp(n(f.c,15),0,100),s:clamp(n(f.s,10),0,100),d:clamp(n(f.d,50),0,100),mem:f.mem?1:0,ic:clamp(n(f.ic,0)|0,0,99),is:clamp(n(f.is,0)|0,0,99),day:FITDAY0(),hist:[],tot:{km:0,sets:0,reps:0}};
  if(f.day&&typeof f.day==='object') for(const k in o.day) o.day[k]=Math.max(0,n(f.day[k],0));
  if(Array.isArray(f.hist)) o.hist=f.hist.filter(x=>x&&typeof x==='object').slice(-6).map(x=>({km:Math.max(0,n(x.km,0)),kin:Math.max(0,n(x.kin,0)),kout:Math.max(0,n(x.kout,0)),sets:Math.max(0,n(x.sets,0)|0)}));
  if(f.tot&&typeof f.tot==='object') for(const k in o.tot) o.tot[k]=Math.max(0,n(f.tot[k],0));
  return o; }
P.fit=fitClean(null);
const FITX={px:null,pz:null,cd:0,E:1,wind:false,wt:-999,lastD:null,lastH:0,lv:-1,capT:-999,arc:-1,arcOn:null,arcW:null,look:'',el:null};
const fitScore=()=>{ const F=P.fit; return Math.round(F.c*.4+F.s*.4+F.d*.2); };
const FITLV=[[0,'Couch mode'],[25,'Getting there'],[45,'In shape'],[65,'Athlete'],[85,'Machine']];
const fitLevel=sc=>{ let i=0; for(let k=0;k<FITLV.length;k++) if(sc>=FITLV[k][0]) i=k; return i; };

// the body: strength fills out the chest, shoulders and arms; a bad diet with no cardio shows at the belt (43-style reads FITL)
const FITL={musc:0,fat:0};
function fitLook(){ const F=P.fit, m=Math.round(clamp((F.s-15)/75,0,1)*8)/8, f=Math.round(clamp(clamp((44-F.d)/44,0,1)*clamp(1.15-F.c/80,0,1)*1.4,0,1)*8)/8, k=m+'|'+f;
  if(k===FITX.look) return; FITX.look=k; FITL.musc=m; FITL.fat=f;
  dev.T.scale.set(1+.10*m+.06*f,1,1+.06*m+.22*f); for(const a of [dev.AL,dev.AR]) a.scale.set(1+.28*m,1,1+.28*m); // the old blocky body gets it too
  if(typeof styleApply==='function') styleApply(); }
function fitLvl(){ const L=fitLevel(fitScore()); if(FITX.lv<0||L<FITX.lv){ FITX.lv=L; return; } if(L>FITX.lv){ FITX.lv=L;
  celebrate({kick:'Fitness',title:FITLV[L][1],line:'Quicker on foot, a longer sprint, a harder punch. The Fitness app on your phone has the numbers.'}); } }
function fitGain(k,amt){ const F=P.fit, D=F.day, dk=k==='c'?'gc':'gs'; let a=amt*(1-F[k]/118); if(k==='s'&&buff('pump')) a*=1.5; a=Math.min(a,FITCAP-D[dk]);
  if(a<=0){ if(time-FITX.capT>120){ FITX.capT=time; toast(k==='c'?'That\'s all the cardio your body takes today. It builds while you rest.':'That\'s all the strength your body takes today. Muscle grows while you rest.',''); } return 0; }
  F[k]=Math.min(100,F[k]+a); D[dk]+=a; fitLook(); fitLvl(); return a; }
// a new day (midnight, or six hours in bed): yesterday goes in the history; two days without training and it starts to slip
function fitDay(){ const d=CLOCK.day, h=CLOCK.h; if(FITX.lastD===null){ FITX.lastD=d; FITX.lastH=h; return; }
  if(d!==FITX.lastD||h<FITX.lastH-12){ const F=P.fit, D=F.day; F.hist.push({km:+D.km.toFixed(2),kin:Math.round(D.kin),kout:Math.round(D.kout),sets:D.sets|0}); if(F.hist.length>6) F.hist.shift();
    F.is=D.gs<.4?F.is+1:0; F.ic=D.gc<.4?F.ic+1:0; if(F.is>=2) F.s=Math.max(0,F.s-.6); if(F.ic>=2) F.c=Math.max(0,F.c-.8); F.d+=(50-F.d)*.08; F.day=FITDAY0(); fitLook(); fitLvl(); }
  FITX.lastD=d; FITX.lastH=h; }

// ================= what you eat =================
Object.assign(FOOD,{ pshake:{name:'Protein shake',d:'Chocolate. Strength counts 1.5× for 4 minutes',p:8,hp:15,st:20,buff:{kind:'pump',k:1.5,dur:240}},
  pbar:{name:'Protein bar',d:'A peanut-butter brick. Good for you',p:4,hp:18},
  prew:{name:'Pre-workout',d:'Twice the sprint before you\'re winded, 4 minutes',p:6,st:60,buff:{kind:'endur',k:1,dur:240}},
  gwater:{name:'Bottle of water',p:2,hp:5,st:20} });
Object.assign(FOODK,{ pshake:{m:'iced',g:'bubble',dr:1,c:['#6b4a33','#eef3f5','#4cd3a5']}, pbar:{m:'bag',g:'chips',c:['#4cd3a5','#1b1c1f']}, prew:{m:'can',g:'can',dr:1,c:['#4cd3a5','#1b1c1f']}, gwater:{m:'bottle',g:'bottle',dr:1,c:['#bfe3f5','#4cd3a5','#f4f4f4']} });
const DIET={coffee:[0,120],donut:[-2,260],holes:[-4,520],bagel:[1,420],icedcap:[-1,250],chips:[-2,300],energy:[-2,210],water:[3,0],sandwich:[1,380],burger:[-3,720],poutine:[-5,900],fries:[-2,420],shake:[-2,560],
  shawarma:[1,650],falafel:[3,520],garlic:[-1,380],slice:[-2,320],pie:[-6,2200],wings:[-3,800],dumplings:[0,480],congee:[2,300],bubble:[-2,380],souvlaki:[3,640],spanak:[2,420],greek:[6,280],pasta:[-1,780],
  margherita:[-2,820],espresso:[0,10],tiramisu:[-2,450],peameal:[-1,520],buttertart:[-2,380],maple:[-1,260],pint:[-2,210],caesar:[-1,180],nachos:[-4,900],vodka:[-2,120],bottle:[-4,600],clubwater:[3,0],
  pshake:[4,240],pbar:[2,220],prew:[0,15],gwater:[3,0]}; // [how good it is for you, calories]
function fitFood(id,part){ const q=DIET[id]; if(!q) return; const F=P.fit, D=F.day, s=q[0]*part; D.kin+=q[1]*part;
  F.d=clamp(F.d+(s>0?s*(1-F.d/115):s*(.45+F.d/110)),0,100); if(D.kin>2900&&q[1]>0) F.d=Math.max(0,F.d-1.5*part); fitLook(); fitLvl(); }
{ const FID=new Map(Object.keys(FOOD).map(k=>[FOOD[k],k])), E0=eat; // every bite counts: a whole meal at the counter, or one bite of what's in your hand
  eat=function(f){ E0(f); try{ const whole=!!f&&FID.has(f), src=whole?f:P.eat&&P.eat.f, id=src&&FID.get(src); if(id) fitFood(id,whole?1:1/((P.eat&&P.eat.n)||1)); }catch(e){} }; }

// ================= on foot: distance, calories, the sprint you've got in you =================
function fitMove(dt){ const F=P.fit, D=F.day; if(FITX.px===null){ FITX.px=P.x; FITX.pz=P.z; }
  const m=hyp(P.x-FITX.px,P.z-FITX.pz); FITX.px=P.x; FITX.pz=P.z;
  const foot=P.mode==='foot'&&!WK.on, run=foot&&!P.wet&&P.spd>5*SPK.w+.4, swim=foot&&P.wet&&m>.02;
  if(foot&&m>0&&m<1.2){ D.km+=m/1000; F.tot.km+=m/1000; D.kout+=m*(P.wet?.1:run?.085:.055); if(run||swim){ D.min+=dt/60; FITX.cd+=m; if(FITX.cd>=60){ FITX.cd=0; fitGain('c',.12); } } }
  const drain=F.c>=95?0:1/(40+1.6*F.c)*(buff('endur')?.5:1); // 40 seconds of flat-out sprinting when you're out of shape; at 95 cardio, all day
  if(run) FITX.E=Math.max(0,FITX.E-drain*dt); else FITX.E=Math.min(1,FITX.E+dt*(P.moving?.07:.13));
  if(FITX.E<=0&&!FITX.wind){ FITX.wind=true; if(time-FITX.wt>300){ FITX.wt=time; toast('Winded. Ease off a second. Cardio (the gym, or just a lot of running) stretches your sprint.',''); } }
  if(FITX.wind&&FITX.E>.3) FITX.wind=false;
  SPK.w=1+.07*F.c/100; SPK.s=(1+.10*F.c/100+.02*F.s/100)*(FITX.wind?.86:1); SPK.p=1+.45*F.s/100; }
function fitArc(){ let e=FITX.el; if(!e){ const s=document.querySelector('.mmr'); if(!s) return; const d='M73.46 202.91A101 101 0 0 0 142.54 202.91';
    s.insertAdjacentHTML('beforeend',`<path id="stt" class="tk" d="${d}"/><path id="sta" pathLength="100" stroke-dasharray="100 100" d="${d}"/>`); e=FITX.el=$('sta'); FITX.tk=$('stt'); }
  const v=Math.round(FITX.E*100), on=v<100||FITX.wind; if(v!==FITX.arc){ FITX.arc=v; e.setAttribute('stroke-dasharray',v+' 100'); }
  if(on!==FITX.arcOn){ FITX.arcOn=on; e.classList.toggle('on',on); FITX.tk.classList.toggle('on',on); } if(FITX.wind!==FITX.arcW){ FITX.arcW=FITX.wind; e.classList.toggle('wind',FITX.wind); FITX.tk.classList.toggle('wind',FITX.wind); } }

// ================= the gyms =================
const GYMS=SHOPS.filter(S=>S.k==='gym'); for(const S of GYMS) S.t=areaName(S.fx,S.fz)+' · open 24 hours'; // named for where they stand, like the minimap says
const GYMA=GYMS.concat(SHOPS.filter(S=>S.k==='home'&&S.eq)); // and the home gyms in the bigger homes (online: only yours opens)
const WKK={ // t: c = hold to keep the pace · s = press on the beat (strength) · b = the bag (both) · j = jumping jacks (cardio)
  tread:{nm:'Treadmill',verb:'run on the treadmill',t:'c',near:[0,0,1.3],cam:[1.05,2.15,2.7,1.15]},
  bike:{nm:'Spin bike',verb:'ride the spin bike',t:'c',near:[0,0,1.1],cam:[1.8,1.55,1.7,1.0]},
  bench:{nm:'Bench press',verb:'bench press',t:'s',reps:10,amt:.30,kc:1.2,rt:1.15,sp:.85,near:[0,-.1,1.2],cam:[2.3,1.85,.55,.8,-.45]},
  squat:{nm:'Squat rack',verb:'squat',t:'s',reps:10,amt:.34,kc:1.4,rt:1.35,sp:.8,near:[0,0,1.25],cam:[2.0,1.55,2.2,1.0]},
  curl:{nm:'Dumbbell curls',verb:'do curls',t:'s',reps:12,amt:.24,kc:.6,rt:.95,sp:.95,near:[0,0,1.0],cam:[1.3,1.6,1.9,1.15]},
  pull:{nm:'Pull-ups',verb:'do pull-ups',t:'s',reps:8,amt:.42,kc:1.1,rt:1.25,sp:.9,hard:1,near:[0,.1,1.0],cam:[1.9,1.7,2.4,1.6]},
  bag:{nm:'Heavy bag',verb:'hit the bag',t:'b',reps:16,amt:.12,kc:.8,rt:.42,sp:1.5,near:[-.25,0,1.1],cam:[2.1,1.55,.7,1.3,.3]},
  mat:{nm:'Jumping jacks',verb:'do jumping jacks',t:'j',reps:20,amt:.10,kc:.5,rt:.62,sp:1.25,near:[0,-.1,1.0],cam:[1.6,1.5,2.5,1.0]} };
// where you are for each machine: the spot, the way you face, how high (and where you step off afterwards)
function wkSpot(S,e){ const u=e.u, v=e.v, hN=Math.atan2(S.n[0],S.n[1]), hU=Math.atan2(S.a[0],S.a[1]), W=(a,b)=>toW(S,a,b);
  const sp=({tread:[u,v+.15,.24,hN,u,v+1.35],bike:[u,v+.27,.11,hN,u+.8,v],bench:[u,v-.25,0,hN,u+.85,v-.2],squat:[u,v-.08,0,hN,u,v-1.2],
    curl:[u,v,0,hN+Math.PI,u,v-.8],pull:[u,v+.15,0,hN,u,v-.8],bag:[u+.05,v,0,hU+Math.PI,u+.75,v],mat:[u,v-.1,0,hN,u+.75,v]})[e.k];
  const a=W(sp[0],sp[1]), o=W(sp[4],sp[5]), r={x:a[0],z:a[1],y:sp[2],h:sp[3],ox:o[0],oz:o[1]};
  if(e.k==='bike'){ const q=W(u,v-.48); r.hx=q[0]; r.hz=q[1]; } if(e.k==='pull'){ const q=W(u,v+.15); r.bx=q[0]; r.bz=q[1]; }
  return r; }
function gymNear(){ if(P.mode!=='foot'||P.wet) return null; for(const S of GYMA){ if(Math.abs(P.x-S.fx)+Math.abs(P.z-S.fz)>34) continue; const q=toL(S,P.x,P.z), u=q[0], v=q[1]; if(v<.3||v>S.D||Math.abs(u)>S.W/2) continue;
    let best=null, bd=9; S.eq.forEach((e,i)=>{ if(S.npc&&S.npc.some(n=>n.i===i)) return; const c=WKK[e.k].near, d=hyp(u-(e.u+c[0]),v-(e.v+c[1])); if(d<c[2]&&d<bd){ bd=d; best={S,e,i}; } }); return best; } return null; }
function gymClosest(){ let b=null; for(const S of GYMS){ const d=hyp(P.x-S.fx,P.z-S.fz); if(!b||d<b.d) b={S,d}; } return b; }
// the front desk: a membership, something to drink, a word from the coach
function gymDesk(S){ openMenu({title:S.nm,sub:S.t+(P.fit.mem?' · member':''),cam:shopCam(S),build:()=>{ const F=P.fit, L=[];
  L.push({label:'Iron Six membership',sub:F.mem?'All four gyms, any hour. Grab a machine and press '+KEYL[inputMode].use+'.':'All four gyms, 24/7, for good. Racks, machines, the bag.',right:F.mem?'Member':money(GYMFEE),
    fn:()=>{ if(F.mem){ $('menuS').textContent='You\'re already in. Go lift something.'; return; } if(pay(GYMFEE)){ F.mem=1; $('menuS').textContent='Welcome to Iron Six. Walk up to any machine.'; chime(); } }});
  L.push({head:true,label:'Fuel'}); for(const id of ['pshake','pbar','prew','gwater']){ const f=FOOD[id]; L.push({label:f.name,sub:f.d||effText(f),right:money(f.p),fn:()=>{ if(pay(f.p)) buyFood(f); }}); }
  L.push({head:true,label:'Coach'}); L.push({label:'How am I doing?',sub:'A straight answer',right:'',fn:()=>{ $('menuS').textContent=fitTip(true); }});
  return L; }}); }
KINDS.gym.menu=gymDesk;
function fitTip(coach){ const F=P.fit, D=F.day, lo=Math.min(F.c,F.s,F.d);
  if(!F.mem&&coach) return 'First thing: a membership. Then the bench, the rack, the treadmill. Every day.';
  if(D.gs>=FITCAP-.1&&D.gc>=FITCAP-.1) return 'You\'re done for today. Eat something green and sleep.';
  if(lo===F.d&&F.d<45) return 'You can\'t out-train a poutine habit. Salads, souvlaki, water. Shakes at the desk.';
  if(lo===F.c) return 'Your sprint dies early. Treadmill, spin bike, or just run everywhere.';
  if(lo===F.s) return 'Bench, squat, pull-ups. Hit the green on every rep and the sets count double.';
  return fitScore()>=85?'Honestly? Nothing to fix. Just don\'t stop.':'Balanced. Keep stacking days.'; }

// ================= the equipment's moving parts: barbells on the racks, dumbbells for curls =================
const WV=new THREE.Vector3(), WV2=new THREE.Vector3(), WV3=new THREE.Vector3(), WE=new THREE.Euler(0,0,0,'YXZ');
const GPC={ db:()=>piece('g_db',b=>{ rod(b,[-.12,0,0],[.12,0,0],.016,'#9a9ea4',kC,8); for(const s of [-1,1]) loft(b,[{x:s*.085,y:0,a:.062,b:.062},{x:s*.15,y:0,a:.062,b:.062}],6,{ax:'x',col:'#1b1c1f',kind:kB}); }) };
const gymMesh=g=>{ const m=new THREE.Mesh(MIXM([[g,0,0,0,0,1]],'o'),ROOMM); m.castShadow=true; m.userData.keep=true; return m; };
function gymInit(S){ if(S.gi) return; S.gi=1; const ya=Math.atan2(-S.a[1],S.a[0]); S.bars={};
  S.eq.forEach((e,i)=>{ if(e.k!=='bench'&&e.k!=='squat') return; const m=gymMesh(RP.barbell()), w=toW(S,e.u,e.k==='bench'?e.v+.42:e.v), y=e.k==='bench'?1.10:1.44;
    m.userData.home=[w[0],y-.22,w[1],ya]; m.position.set(w[0],y-.22,w[1]); m.rotation.y=ya; m.visible=false; scene.add(m); S.bars[i]=m; });
  // regulars: a runner, someone on the bike, a curler (they leave those machines to them)
  S.npc=[]; const R=seedR(Math.round(S.fx*3+S.fz*5)); const who=S.k==='home'?[]:[[2,'tread'],[4,'bike'],[9,'curl']];
  for(const [i,k] of who){ const e=S.eq[i]; if(!e||e.k!==k) continue; const sk=SKINS[R()*SKINS.length|0], top=['#c8102e','#1f4e8c','#2f9e6b','#f1efe9','#1b1b1f','#d9a227'][R()*6|0];
    const p=makePerson(top,'#1c1d21',sk,{wear:R()<.5?'tank':'tee',legs:'shorts',shoes:'#f1efe9'}); p.g.visible=false; scene.add(p.g); p.staff=true;
    const n={p,i,k,e,sp:wkSpot(S,e),ph:R()*6,side:1,t:R()*3}; p.gymN=n; if(k==='curl') n.db=[gymDb(p,-1),gymDb(p,1)]; S.npc.push(n); } }
function gymDb(p,s){ const m=gymMesh(GPC.db()); (s<0?p.AL:p.AR).add(m); m.position.set(0,-.85,0); m.userData.hd=false; return m; }
const dbAt=(m,hd)=>{ if(m.userData.hd!==hd){ m.userData.hd=hd; m.position.set(0,hd?-.70:-.85,hd?.035:0); } };
function barPlace(m,p){ const hd=p.hdOn; p.g._tc=undefined; p.g.updateMatrixWorld(true); const off=hd?WV3.set(0,-.70,.035):WV3.set(0,-.85,0);
  p.B.HL.localToWorld(WV.copy(off)); p.B.HR.localToWorld(WV2.copy(off)); m.position.set((WV.x+WV2.x)/2,(WV.y+WV2.y)/2-.22,(WV.z+WV2.z)/2); m.rotation.y=Math.atan2(-(WV2.z-WV.z),WV2.x-WV.x); }
function barHome(m){ const h=m.userData.home; m.position.set(h[0],h[1],h[2]); m.rotation.y=h[3]; }

// ================= working out =================
const WK={on:false,S:null,e:null,i:-1,k:'',K:null,sp:null,t:0,rep:0,set:0,miss:0,busy:0,bt:0,good:true,m:0,dir:1,rest:0,zone:[.4,.6],pace:0,inZ:0,red:0,ph:0,spd:0,side:1,gain:{c:0,s:0},kc:0,cam:null,el:null,q:null,msg:'',msgT:0,sk:false,pa:false,ui:'',db:null};
function wkStart(S,e,i){ const K=WKK[e.k], sp=wkSpot(S,e); if(typeof handAway==='function') handAway();
  Object.assign(WK,{on:true,S,e,i,k:e.k,K,sp,t:0,rep:0,set:0,miss:0,busy:0,bt:0,good:true,m:0,dir:1,rest:0,pace:0,inZ:0,red:0,ph:0,spd:0,side:1,gain:{c:0,s:0},kc:0,cam:null,msg:'',msgT:0,sk:!!(keys.KeyS||keys.Backspace||keys.ArrowDown),pa:!!(PAD.on&&PAD.a),ui:''});
  WK.zone=wkZone(); P.x=sp.x; P.z=sp.z; P.h=sp.h; camA=P.h; P.moving=false; P.aiming=false; P.spd=0; for(const k in handGuns) handGuns[k].visible=false;
  if(e.k==='curl'){ if(!WK.db) WK.db=[gymDb(dev,-1),gymDb(dev,1)]; for(const m of WK.db) m.visible=true; }
  wkUI(); uiSnd('select'); }
function wkStop(quiet){ if(!WK.on) return; const sp=WK.sp, g=WK.gain; WK.on=false; P.x=sp.ox; P.z=sp.oz; P.h=sp.h; camA=P.h; P.spd=0;
  dev.g.rotation.set(0,P.h,0); dev.g.position.set(P.x,pY(),P.z); animLimbs(dev,0,0); for(const q of [dev.AL,dev.AR,dev.L,dev.R]) q.rotation.z=0;
  if(WK.db) for(const m of WK.db) m.visible=false; const bar=WK.S.bars&&WK.S.bars[WK.i]; if(bar) barHome(bar); dev.g._tc=undefined;
  setWeapon(P.weapon); camPull=1; if(WK.el) WK.el.hidden=true; hudT=0;
  if(!quiet&&(g.c>.05||g.s>.05)) toast(`${WK.K.nm} · ${[g.s>.05?'strength +'+g.s.toFixed(1):'',g.c>.05?'cardio +'+g.c.toFixed(1):''].filter(Boolean).join(' · ')} · ${Math.round(WK.kc)} kcal`,'green'); }
function wkZone(){ const K=WK.K; if(K.t==='c'){ const c=P.fit.c/100; return [.55-.06*c,.80+.06*c]; }
  const w=clamp((K.hard?.2:K.t==='s'?.25:.3)-WK.rep*(K.t==='s'?.008:.004)+P.fit.s*.0006+(buff('pump')?.03:0),.1,.34), c=.5+Math.sin(WK.set*1.7+WK.rep*2.3)*.13; return [c-w/2,c+w/2]; }
const wkMsg=(t)=>{ WK.msg=t; WK.msgT=1.8; };
function wkG(k,a){ const g=fitGain(k,a); WK.gain[k]+=g; return g; }
function wkPress(){ if(!WK.on||WK.K.t==='c'||WK.rest>0||WK.busy>0||WK.t<.3) return; const K=WK.K, z=WK.zone, ok=WK.m>=z[0]&&WK.m<=z[1], D=P.fit.day;
  WK.good=ok; WK.busy=K.rt*(ok?1:1.5); WK.bt=0; WK.side=-WK.side;
  if(ok){ WK.rep++; D.reps++; P.fit.tot.reps++; WK.kc+=K.kc; D.kout+=K.kc; D.min+=K.rt/60;
    if(K.t==='b'){ wkG('s',K.amt*.7); wkG('c',K.amt*.6); } else wkG(K.t==='j'?'c':'s',K.amt);
    if(K.t==='b'){ try{ punchS(); }catch(e){} rumble(.3,.6,70); const bm=gymBag(WK.S); if(bm) bm.userData.sw=(bm.userData.sw||0)+.16; } else blip(K.t==='j'?520:300,.05,'triangle',.04);
    if(WK.rep>=K.reps) wkSet(false); else WK.zone=wkZone(); }
  else { WK.miss++; wkMsg(WK.m<z[0]?'Too early':'Too late'); blip(150,.12,'square',.05); if(WK.miss>=3) wkSet(true); } }
function wkSet(fail){ const K=WK.K, D=P.fit.day; WK.rest=2.6;
  if(fail){ wkMsg('Lost the rhythm. Shake it off'); }
  else { WK.set++; D.sets++; P.fit.tot.sets++; const g=K.t==='b'?wkG('s',K.amt*2)+wkG('c',K.amt*2):wkG(K.t==='j'?'c':'s',K.amt*2.5); wkMsg(`Set ${WK.set} done${g>.05?' · +'+g.toFixed(1):''}`); chime(); }
  WK.rep=0; WK.miss=0; }
// how far into the lift you are right now (0: resting position, 1: the far end), wobbling when you miss
function wkAmt(){ const K=WK.K; if(!(WK.busy>0)) return 0; const T=K.rt*(WK.good?1:1.5), r=clamp(WK.bt/T,0,1), s=Math.sin(Math.PI*r); return WK.good?s:s*.55+Math.sin(r*38)*.05*s; }
function wkTick(dt){ const K=WK.K, D=P.fit.day; WK.t+=dt; if(WK.msgT>0) WK.msgT-=dt;
  const stop=!!(keys.KeyS||keys.Backspace||keys.ArrowDown); if(stop&&!WK.sk&&WK.t>.4){ wkStop(); return; } WK.sk=stop;
  const pa=!!(PAD.on&&PAD.a); if(pa&&!WK.pa) wkPress(); WK.pa=pa;
  if(K.t==='c'){ const hold=keys.ShiftLeft||keys.ShiftRight||keys.KeyE||keys.KeyW||keys.ArrowUp||(PAD.on&&(PAD.a||PAD.rt>.35)); WK.pace=clamp(WK.pace+(hold?.42:-.3)*dt,0,1);
    const z=WK.zone, inz=WK.pace>=z[0]&&WK.pace<=z[1]; D.min+=dt/60; const kc=dt*(1.2+7*WK.pace)/6; WK.kc+=kc; D.kout+=kc; D.km+=(K===WKK.tread?WK.spd*dt/1000:0);
    if(inz){ WK.inZ+=dt; if(WK.inZ>=5){ WK.inZ-=5; wkG('c',.3); } }
    if(WK.pace>.93){ WK.red+=dt; if(WK.red>1.4){ WK.red=0; WK.pace=.22; wkMsg('Whoa. Too fast. Find your pace'); blip(150,.15,'square',.05); } } else WK.red=Math.max(0,WK.red-dt);
    WK.spd=1.2+8.3*WK.pace; WK.ph+=dt*(K===WKK.tread?WK.spd*1.25:2+9*WK.pace); }
  else { if(WK.rest>0){ WK.rest-=dt; if(WK.rest<=0){ WK.zone=wkZone(); WK.m=0; WK.dir=1; } }
    else if(!(WK.busy>0)){ const v=K.sp*(1+WK.rep*.035); WK.m+=WK.dir*v*dt; if(WK.m>1){ WK.m=2-WK.m; WK.dir=-1; } if(WK.m<0){ WK.m=-WK.m; WK.dir=1; } }
    if(WK.busy>0){ WK.busy-=dt; WK.bt+=dt; } WK.ph+=dt; }
  wkUIt(); }
function wkUI(){ let e=WK.el; if(!e){ e=WK.el=document.createElement('div'); e.id='wkbar'; e.innerHTML='<div class="wh"><b></b><span></span></div><div class="wt"><u></u><i></i></div><div class="wm"></div><div class="wf"></div>'; $('hud').appendChild(e);
    WK.q={b:e.querySelector('.wh b'),s:e.querySelector('.wh span'),u:e.querySelector('.wt u'),i:e.querySelector('.wt i'),m:e.querySelector('.wm'),f:e.querySelector('.wf')}; }
  const K=WK.K, pad=inputMode==='pad', stop=pad?'<kbd class="pad pad-B">B</kbd>':'<kbd>S</kbd>';
  e.hidden=false; e.className=K.t==='c'?'cardio':''; WK.q.b.textContent=K.nm; WK.ui=''; WK.q.f.innerHTML=(K.t==='c'?'Hold '+(pad?'<kbd class="pad pad-A">A</kbd>':btnK('use'))+' to push the pace':(pad?'<kbd class="pad pad-A">A</kbd>':btnK('use'))+' when the marker is in the green')+' · '+stop+' stop'; }
function wkUIt(){ const K=WK.K, q=WK.q; if(!q) return; const z=WK.zone, cardio=K.t==='c';
  const s=cardio?`${Math.round(WK.kc)} kcal · ${WK.pace<z[0]?'pick it up':WK.pace>z[1]?'too fast':'right there'}`:WK.rest>0?(WK.set?'Rest':'Get ready'):`Set ${WK.set+1} · ${WK.rep} / ${K.reps}`;
  const m=WK.msgT>0?WK.msg:'', v=cardio?WK.pace:WK.m, key=s+'|'+m+'|'+z[0].toFixed(3)+z[1].toFixed(3)+'|'+(WK.rest>0)+'|'+(WK.busy>0);
  if(key!==WK.ui){ WK.ui=key; q.s.textContent=s; q.m.textContent=m; q.m.classList.toggle('on',!!m); q.u.style.left=(z[0]*100).toFixed(1)+'%'; q.u.style.width=((z[1]-z[0])*100).toFixed(1)+'%'; WK.el.classList.toggle('rest',WK.rest>0); WK.el.classList.toggle('busy',WK.busy>0); }
  q.i.style.left=(v*100).toFixed(1)+'%'; q.i.classList.toggle('in',v>=z[0]&&v<=z[1]); }

// ================= the poses =================
// legs: put the ankle at (forward, down) from the hip; the knee finds its own way, the foot stays flat (or tips by ft)
function legIK(p,s,f,d,abd,ft){ const L1=.43,L2=.41, D=clamp(Math.hypot(f,d),.12,L1+L2-.002), k=Math.PI-Math.acos(clamp((L1*L1+L2*L2-D*D)/(2*L1*L2),-1,1)), h=Math.atan2(f,d)+Math.acos(clamp((L1*L1+D*D-L2*L2)/(2*L1*D),-1,1)); leg(p,s,h,0,abd||0,k,h-k+(ft||0)); }
const HNT={bench:[new THREE.Vector3(-.9,-.1,-.6),new THREE.Vector3(.9,-.1,-.6)],squat:[new THREE.Vector3(-.3,-1,-.4),new THREE.Vector3(.3,-1,-.4)],curl:[new THREE.Vector3(-.12,-1,-.7),new THREE.Vector3(.12,-1,-.7)],
  pull:[new THREE.Vector3(-.9,-.4,-.2),new THREE.Vector3(.9,-.4,-.2)],bag:[new THREE.Vector3(-.4,-1,-.2),new THREE.Vector3(.4,-1,-.2)],mat:[new THREE.Vector3(-.2,-.3,-1),new THREE.Vector3(.2,-.3,-1)],bike:[new THREE.Vector3(-.4,-1,-.3),new THREE.Vector3(.4,-1,-.3)]};
const hnt=(k,s)=>HNT[k][s>0?1:0];
// the old blocky body (and the starting point the smooth body works from)
function gymPoseC(p,k,sp,a,ph,o){ const g=p.g, hd=p.hdOn; g.position.set(sp.x,sp.y,sp.z); g.rotation.set(0,sp.h,0); for(const q of [p.L,p.R,p.AL,p.AR]) q.rotation.set(0,0,0);
  if(k==='tread'){ animLimbs(p,ph,.25+.75*o.pace); if(!hd) g.position.y+=.04*Math.abs(Math.sin(ph)); }
  else if(k==='bike'){ p.L.rotation.x=-1.45+.32*Math.sin(ph); p.R.rotation.x=-1.45-.32*Math.sin(ph); p.AL.rotation.x=p.AR.rotation.x=-1.25; if(!hd) g.position.y=.16; }
  else if(k==='bench'){ if(!hd){ g.rotation.x=-Math.PI/2; g.position.set(sp.x+Math.sin(sp.h)*.82,.62,sp.z+Math.cos(sp.h)*.82); } p.L.rotation.set(.9,0,-.28); p.R.rotation.set(.9,0,.28); p.AL.rotation.set(-Math.PI/2,0,-.9*a); p.AR.rotation.set(-Math.PI/2,0,.9*a); }
  else if(k==='squat'){ const th=1.1*a; p.L.rotation.x=p.R.rotation.x=-th; if(!hd) g.position.y=-.82*(1-Math.cos(th)); p.AL.rotation.set(-.25,0,-1.45); p.AR.rotation.set(-.25,0,1.45); }
  else if(k==='curl'){ (o.side<0?p.AL:p.AR).rotation.x=-1.7*a; }
  else if(k==='pull'){ p.AL.rotation.set(-Math.PI,0,-.35); p.AR.rotation.set(-Math.PI,0,.35); if(!hd) g.position.y=-.03+.36*a; p.L.rotation.x=p.R.rotation.x=.25; }
  else if(k==='bag'){ p.AL.rotation.set(-1.25-(o.side<0?.35*a:0),0,-.15); p.AR.rotation.set(-1.25-(o.side>0?.35*a:0),0,.15); p.L.rotation.x=-.2; p.R.rotation.x=.15; }
  else if(k==='mat'){ p.AL.rotation.z=-(.12+2.7*a); p.AR.rotation.z=.12+2.7*a; p.L.rotation.z=-.26*a; p.R.rotation.z=.26*a; if(!hd) g.position.y=.07*Math.abs(Math.sin(Math.PI*2*o.r)); } }
// the smooth body: proper joints, knees and elbows, the bar where the hands are
function gymPoseHD(p,k,sp,a,ph,o){ const h=sp.h, fx=Math.sin(h), fz=Math.cos(h), B=p.B;
  if(k==='tread') return; // it really is running (the treadmill tells it so), nothing to fix
  if(k==='curl'){ for(const s of [-1,1]){ const c=s===o.side?a:0, an=.18+2.2*c; armTo(p,s,WV.set(s*.235,1.19-.30*Math.cos(an),-.03+.30*Math.sin(an)),1,hnt(k,s)); } return; }
  animRest(p);
  if(k==='bench'){ WE.set(-Math.PI/2,h,0,'YXZ'); p.g.quaternion.setFromEuler(WE); p.g.position.set(sp.x+fx*1.17,.58,sp.z+fz*1.17);
    for(const s of [-1,1]) legIK(p,s,-.50,.40,.30,o.ft||0); chest(p,-.04,0,0); const e=1-a, by=1.30+.12*e, bz=.15+.43*e;
    for(const s of [-1,1]) armTo(p,s,WV.set(s*.42,by,bz),1,hnt(k,s)); p.H.rotation.set(-.08,0,0); }
  else if(k==='squat'){ const d=a*.95, th=1.35*d, ts=.72*d, hip=.085+.43*Math.cos(th)+.41*Math.cos(ts), off=.43*Math.sin(th)-.41*Math.sin(ts);
    p.g.rotation.set(0,h,0); p.g.position.set(sp.x-fx*off,hip-.925,sp.z-fz*off); for(const s of [-1,1]) legIK(p,s,off,hip-.085,.16,0);
    chest(p,.62*d,0,0); p.H.rotation.set(-.5*d,0,0); for(const s of [-1,1]) armTo(p,s,WV.set(s*.47,1.50,-.07),1,hnt(k,s)); }
  else if(k==='pull'){ p.g.rotation.set(0,h,0); p.g.position.set(sp.x-fx*.13,.20+.42*a,sp.z-fz*.13); for(const s of [-1,1]) legIK(p,s,-.10-.08*a,.80-.12*a,.03,.25);
    chest(p,-.06,0,0); p.H.rotation.set(-.2*a,0,0); p.g.updateMatrixWorld(true); const cx=Math.cos(h), cz=-Math.sin(h);
    for(const s of [-1,1]){ WV.set(sp.bx+s*.42*cx,2.33,sp.bz+s*.42*cz); B.U.worldToLocal(WV); armTo(p,s,WV,1,hnt(k,s)); } }
  else if(k==='bag'){ p.g.rotation.set(0,h,0); p.g.position.set(sp.x,-.03,sp.z); legIK(p,-1,.15,.79,.07,0); legIK(p,1,-.17,.79,.10,0); chest(p,.10,.28,0); p.H.rotation.set(0,-.22,0);
    for(const s of [-1,1]){ const j=s===o.side?a:0; armTo(p,s,WV.set(s*(.15-.09*j),1.52-.05*j,.24+.40*j),1,hnt(k,s)); } }
  else if(k==='mat'){ p.g.rotation.set(0,h,0); p.g.position.set(sp.x,.07*Math.abs(Math.sin(Math.PI*2*o.r)),sp.z); for(const s of [-1,1]) legIK(p,s,0,.84,.02+.30*a,0);
    const f=a*Math.PI*.9; for(const s of [-1,1]) armTo(p,s,WV.set(s*(.232+.64*Math.sin(f)),1.515-.64*Math.cos(f),.05),1,hnt(k,s)); }
  else if(k==='bike'){ p.g.rotation.set(0,h,0); p.g.position.set(sp.x,sp.y,sp.z); chest(p,.55,0,0); p.H.rotation.set(-.45,0,0); const hy=sp.y+.93;
    for(const s of [-1,1]){ const q=ph+(s>0?Math.PI:0); legIK(p,s,.33+.16*Math.sin(q),hy-.37-.16*Math.cos(q)-.08,.08,.15); }
    p.g.updateMatrixWorld(true); const cx=Math.cos(h), cz=-Math.sin(h); for(const s of [-1,1]){ WV.set(sp.hx+s*.22*cx,1.09,sp.hz+s*.22*cz); B.U.worldToLocal(WV); armTo(p,s,WV,1,hnt(k,s)); } } }
// the smooth bodies get their pose after the game's own (Dev on a machine, and the regulars)
{ const APg=animPerson; animPerson=function(p,dt,lite){ const me=p===dev&&WK.on, n=p.gymN;
    if(p.an&&dt>0&&((me&&WK.k==='tread')||(n&&n.k==='tread'))){ const a=p.an, v=me?WK.spd:6.2; p.g.getWorldPosition(WV); a.x=WV.x-Math.sin(p.g.rotation.y)*v*dt; a.z=WV.z-Math.cos(p.g.rotation.y)*v*dt; } // a treadmill: it thinks it's running
    APg(p,dt,lite); if(lite||!p.an||!p.an.b) return;
    if(me||n) p.g._tc=undefined; // the engine skips objects whose place it thinks it knows; this one just lay down
    if(me){ gymPoseHD(p,WK.k,WK.sp,wkAmt(),WK.ph,WK); const bar=WK.S.bars&&WK.S.bars[WK.i]; if(bar) barPlace(bar,p); }
    else if(n) gymPoseHD(p,n.k,n.sp,n.a||0,n.ph,n); }; }

// ================= the camera on the machine =================
function wkCam(dt){ const K=WK.K, sp=WK.sp, S=WK.S, c=K.cam, h=sp.h, fx=Math.sin(h), fz=Math.cos(h), rx=Math.cos(h), rz=-Math.sin(h), lf=c[4]||0;
  const lx=sp.x+fx*lf, lz=sp.z+fz*lf, ly=c[3]+(K===WKK.tread?.24:0); let px=lx+rx*c[0]+fx*c[2], pz=lz+rz*c[0]+fz*c[2];
  const q=toL(S,px,pz), u=clamp(q[0],-S.W/2+.45,S.W/2-.45), v=clamp(q[1],.55,S.D-.45), w=toW(S,u,v); px=w[0]; pz=w[1]; const py=c[1];
  if(!WK.cam){ WK.cam={p:camera.position.clone(),l:new THREE.Vector3(lx,ly,lz)}; } const k=1-Math.exp(-dt*3.2);
  WK.cam.p.lerp(WV.set(px,py,pz),k); WK.cam.l.lerp(WV2.set(lx,ly,lz),k); return {pos:[WK.cam.p.x,WK.cam.p.y,WK.cam.p.z],look:[WK.cam.l.x,WK.cam.l.y,WK.cam.l.z],fov:55}; }

// ================= the room =================
const GPCR={ // the machines, built once each
  tread:()=>piece('g_tread',b=>{ bx(b,0,.10,0,.84,.16,2.0,'#1b1c1f',kB,.03); bx(b,0,.205,-.06,.56,.03,1.72,'#26282c',kF,.008); for(const s of [-1,1]){ bx(b,s*.36,.205,-.06,.10,.035,1.72,'#3a3d43',kG,.008);
      rod(b,[s*.34,.18,.80],[s*.30,1.22,.90],.024,'#c9ced3',kC,8); rod(b,[s*.31,1.02,.86],[s*.31,1.02,.30],.017,'#c9ced3',kC,8); bx(b,s*.31,1.02,.33,.04,.05,.08,'#1b1c1f',kB,.01); }
    bx(b,0,.17,.93,.84,.22,.22,'#22252b',kG,.04); bx(b,0,1.28,.92,.78,.30,.16,'#22252b',kG,.03); bx(b,0,1.30,.84,.46,.18,.012,'#12352c',RK.lamp,.004); for(let i=0;i<5;i++) bx(b,-.16+i*.08,1.27,.833,.05,.05+.08*((i*7)%3)/2,.004,'#4cd3a5',RK.lamp,.002); }),
  bike:()=>piece('g_bike',b=>{ const c='#2a2c30'; bx(b,0,.035,.32,.56,.07,.10,'#1b1c1f',kB,.02); bx(b,0,.035,-.52,.50,.07,.10,'#1b1c1f',kB,.02); rod(b,[0,.07,-.52],[0,.07,.32],.03,c,kG,8);
    rod(b,[0,.07,-.40],[0,.86,-.27],.034,c,kG,8); rod(b,[0,.07,.25],[0,1.0,.44],.034,c,kG,8); rod(b,[0,.36,-.08],[0,.40,.30],.03,c,kG,8);
    loft(b,[{x:-.035,y:.42,z:.30,a:.23,b:.23},{x:.035,y:.42,z:.30,a:.23,b:.23}],26,{ax:'x',col:'#c8102e',kind:kG}); loft(b,[{x:-.045,y:.42,z:.30,a:.05,b:.05},{x:.045,y:.42,z:.30,a:.05,b:.05}],12,{ax:'x',col:'#c9ced3',kind:kC});
    bx(b,0,.92,-.28,.15,.05,.27,'#111214',kL,.025); rod(b,[0,1.0,.44],[0,1.07,.47],.03,c,kG,8); rod(b,[-.22,1.08,.47],[.22,1.08,.47],.016,'#1b1c1f',kB,8); for(const s of [-1,1]) rod(b,[s*.22,1.08,.47],[s*.12,1.12,.62],.016,'#1b1c1f',kB,8);
    bx(b,0,1.12,.52,.14,.08,.03,'#1b1c1f',kG,.01); bx(b,0,1.125,.536,.10,.05,.004,'#4cd3a5',RK.lamp,.002); for(const s of [-1,1]){ rod(b,[s*.06,.37,.05],[s*.06,.37+.17*s,.05],.012,'#9a9ea4',kC,6); bx(b,s*.11,.37+.17*s,.05,.09,.02,.11,'#1b1c1f',kB,.006); } }),
  bench:()=>piece('g_bench',b=>{ bx(b,0,.43,.07,.30,.08,1.26,'#17181b',kL,.03); bx(b,0,.36,.07,.20,.05,1.1,'#2a2c30',kG,.01); for(const z of [-.42,.62]){ bx(b,0,.17,z,.12,.34,.08,'#2a2c30',kG,.01); bx(b,0,.02,z,.5,.04,.12,'#1b1c1f',kB,.01); }
    for(const s of [-1,1]){ rod(b,[s*.55,0,-.42],[s*.55,1.22,-.42],.035,'#2a2c30',kG,8); bx(b,s*.55,.02,-.42,.12,.04,.5,'#1b1c1f',kB,.01); bx(b,s*.53,1.065,-.38,.07,.05,.10,'#c9ced3',kC,.008); } rod(b,[-.55,.30,-.42],[.55,.30,-.42],.025,'#2a2c30',kG,8); }),
  squat:()=>piece('g_squat',b=>{ bx(b,0,.015,0,1.9,.03,1.7,'#5a4632',kW,.006); bx(b,0,.032,0,1.2,.006,1.6,'#1b1c1f',kF,.002);
    for(const a of [-1,1]) for(const c of [-1,1]){ bx(b,a*.62,1.15,c*.55,.075,2.3,.075,'#2a2c30',kG,.008); for(let y=.4;y<2.1;y+=.1) bx(b,a*.62,y,c*.55+c*.0385,.012,.012,.002,'#9a9ea4',kC,.001); }
    for(const c of [-1,1]) bx(b,0,2.28,c*.55,1.32,.07,.07,'#2a2c30',kG,.008); for(const a of [-1,1]) bx(b,a*.62,2.28,0,.07,.07,1.1,'#2a2c30',kG,.008);
    for(const a of [-1,1]){ bx(b,a*.62,1.415,-.05,.09,.05,.12,'#c9ced3',kC,.008); bx(b,a*.62,.62,0,.06,.05,1.2,'#c9ced3',kC,.008); for(let i=0;i<3;i++) loft(b,[{x:a*(.72+i*.05),y:.6+i*.0,z:.55,a:.22-.03*i,b:.22-.03*i},{x:a*(.755+i*.05),y:.6,z:.55,a:.22-.03*i,b:.22-.03*i}],22,{ax:'x',col:'#1b1c1f',kind:kB}); rod(b,[a*.66,.6,.55],[a*.9,.6,.55],.025,'#c9ced3',kC,8); } }),
  dbrack:()=>piece('g_dbr',b=>{ for(const s of [-1,1]){ bx(b,s*1.15,.42,0,.06,.84,.5,'#2a2c30',kG,.01); bx(b,s*1.15,.02,0,.1,.04,.6,'#1b1c1f',kB,.01); } bx(b,0,.48,.08,2.3,.04,.22,'#2a2c30',kG,.006); bx(b,0,.80,-.10,2.3,.04,.22,'#2a2c30',kG,.006);
    for(let i=0;i<7;i++){ const x=-.96+i*.32, r=.042+i*.007; for(const [y,z] of [[.50+r,.08],[.82+r,-.10]]){ rod(b,[x-.10,y,z],[x+.10,y,z],.014,'#9a9ea4',kC,6); for(const s of [-1,1]) loft(b,[{x:x+s*.07,y,z,a:r,b:r},{x:x+s*.13,y,z,a:r,b:r}],6,{ax:'x',col:'#1b1c1f',kind:kB}); } } }),
  pull:()=>piece('g_pull',b=>{ for(const s of [-1,1]){ bx(b,s*.6,1.2,0,.08,2.4,.08,'#2a2c30',kG,.01); bx(b,s*.6,.02,0,.12,.04,.9,'#1b1c1f',kB,.01); rod(b,[s*.6,1.26,0],[s*.6,1.26,.30],.025,'#2a2c30',kG,8); bx(b,s*.6,1.26,.32,.06,.06,.08,'#111214',kL,.02); }
    rod(b,[-.68,2.33,0],[.68,2.33,0],.016,'#c9ced3',kC,8); bx(b,0,2.38,0,1.28,.06,.08,'#2a2c30',kG,.01); }),
  bag:H=>piece('g_bag'+H,b=>{ const L=H-1.65; rod(b,[0,0,0],[0,-L+.25,0],.008,'#8a8f96',kC,4); for(const s of [-1,1]) rod(b,[0,-L+.25,0],[s*.12,-L,0],.006,'#8a8f96',kC,4);
    loft(b,[{y:-L,a:.14,b:.14},{y:-L-.03,a:.17,b:.17},{y:-L-1.07,a:.17,b:.17},{y:-L-1.1,a:.14,b:.14}],18,{col:'#7a1820',kind:kL}); for(const y of [-L-.18,-L-.92]) loft(b,[{y,a:.172,b:.172},{y:y-.05,a:.172,b:.172}],18,{col:'#1b1c1f',kind:kL}); }),
  mat:()=>piece('g_mat',b=>{ bx(b,0,.012,0,.8,.024,1.8,'#2f6b5a',kF,.008); for(const [x,z,r,c] of [[.62,-.6,.10,'#1b1c1f'],[.62,-.3,.12,'#1b1c1f']]){ ball(b,x,r,z,r,r*.95,r,c,kB,12,6); loop(b,x,r*2.05,z,r*.55,.016,c,kB,'z',12); }
    ball(b,-.6,.15,.55,.15,.15,.15,'#3a3d43',kL,14,7); loft(b,[{x:-.7,y:.08,z:-.55,a:.075,b:.075},{x:-.25,y:.08,z:-.55,a:.075,b:.075}],12,{ax:'x',col:'#1f4e8c',kind:kF}); }),
  plates:()=>piece('g_plt',b=>{ bx(b,0,.03,0,.5,.06,.5,'#1b1c1f',kB,.01); rod(b,[0,0,0],[0,1.1,0],.03,'#2a2c30',kG,8); for(const [y,s] of [[.35,1],[.6,-1],[.85,1]]){ rod(b,[0,y,0],[s*.22,y,0],.022,'#9a9ea4',kC,6); for(let i=0;i<3;i++) loft(b,[{x:s*(.06+i*.045),y,a:.22-.04*i,b:.22-.04*i},{x:s*(.095+i*.045),y,a:.22-.04*i,b:.22-.04*i}],22,{ax:'x',col:'#1b1c1f',kind:kB}); } }),
  kbrack:()=>piece('g_kbr',b=>{ bx(b,0,.40,0,2.0,.04,.4,'#2a2c30',kG,.006); for(const s of [-1,1]) bx(b,s*.95,.2,0,.05,.4,.4,'#2a2c30',kG,.006);
    for(let i=0;i<6;i++){ const x=-.8+i*.32, r=.075+i*.008; ball(b,x,.42+r,0,r,r*.95,r,'#1b1c1f',kB,12,6); loop(b,x,.42+r*2.05,0,r*.55,.014,'#1b1c1f',kB,'z',12); } }),
  cooler:()=>piece('g_cool',b=>{ bx(b,0,.5,0,.34,1.0,.34,'#d9dde2',kG,.03); turn(b,0,1.0,0,[[0,.13],[.32,.14],[.38,.1],[.40,.02]],'#9fd3f5',kG,14); bx(b,0,.78,.175,.12,.08,.03,'#3a3d43',kB,.01); }) };
function gymRoom(R,S,K){ const e=R.hw-.3, D=R.D, H=R.H; shell(R,{f:[RK.conc,'#2b2d31'],w:[RK.paint,'#2b2e34'],low:[RK.panel,'#1c1d21',1.0],c:[RK.paint,'#18191c'],rail:'#4cd3a5',railK:RK.lamp,skirt:'#4cd3a5'});
  lights(R,RP.panel(1.2,.6),grid([-5,0,5],[3,7.5,12]),{k:22,at:[[-5,3],[0,3],[5,3],[-5,8],[5,8],[0,12.5],[-5,12.5],[5,12.5]]},[1,.97,.92]);
  counter(R,-e,-5.4,2.2,2.8,1.05,'#17181b',kB,'#2b2e34',{tk:kG,led:'#4cd3a5'}); R.put(RP.till(),-7.6,2.5,1.05,'f',.9).pic('n_gym',-e+.035,2.55,2.5,1.8,.45,'r',1);
  for(const it of S.eq){ const u=it.u, v=it.v;
    if(it.k==='tread') R.put(GPCR.tread(),u,v,0,'f'); else if(it.k==='bike') R.put(GPCR.bike(),u,v,0,'f'); else if(it.k==='bench') R.put(GPCR.bench(),u,v,0,'f'); else if(it.k==='squat') R.put(GPCR.squat(),u,v,0,'f');
    else if(it.k==='curl') R.put(GPCR.dbrack(),u,v+.88,0,'f'); else if(it.k==='pull') R.put(GPCR.pull(),u,v+.15,0,'f'); else if(it.k==='mat') R.put(GPCR.mat(),u,v,0,'f');
    else if(it.k==='bag') R.tick.push([GPCR.bag(H),u-.7,v,H-.01,0]); }
  // mirrors on the back wall and down the right; the neon sign above; posters; the rest of the floor
  R.box(-5.2,5.2,D-.34,D-.31,.3,2.35,'#4f5f68',kG,.004); for(const [u0,u1,y0,y1] of [[-5.25,5.25,2.35,2.41],[-5.25,5.25,.24,.3],[-5.25,-5.19,.24,2.41],[5.19,5.25,.24,2.41]]) R.box(u0,u1,D-.36,D-.3,y0,y1,'#1b1c1f',kM,.006);
  R.box(e-.04,e-.01,5.6,11.2,.3,2.35,'#4f5f68',kG,.004); for(const [v0,v1,y0,y1] of [[5.55,11.25,2.35,2.41],[5.55,11.25,.24,.3]]) R.box(e-.06,e,v0,v1,y0,y1,'#1b1c1f',kM,.006);
  R.pic('n_gym',0,2.95,D-.335,2.6,.65,'f',1).frame('gpost0',-e+.035,1.9,5.2,.9,1.24,'r','#1b1c1f').frame('gpost1',-e+.035,1.9,8.6,.9,1.24,'r','#1b1c1f').frame('gpost1',e-.035,1.9,13.4,.9,1.24,'l','#1b1c1f').pic('clock',-3.2,2.95,D-.335,.40,.40,'f');
  R.put(GPCR.plates(),e-.5,10.7,0,'l').put(GPCR.kbrack(),5.4,D-.55,0,'f').put(GPCR.cooler(),-e+.3,10.0,0,'r').put(RP.ficus(),-e+.5,3.6,.03,'f').put(RP.ficus(),e-.5,3.8,.03,'f');
  for(let i=0;i<3;i++) R.put(RP.locker(),-e+.3,12.6+i*.52,0,'r'); R.put(RP.speaker(.78),-e+.3,1.2,2.9,'r',.55).put(RP.speaker(.78),e-.3,D-1.2,2.9,'l',.55); }
ROOMF.gym=gymRoom;
const gymBag=S=>{ if(S.bagM!==undefined&&S.bagM&&S.bagM.parent) return S.bagM; const R=S.room; if(!R||!R.tick) return null; const e=S.eq.find(q=>q.k==='bag'); if(!e) return null;
  const t=R.tick.find(([m])=>Math.abs(m.position.z-e.v)<.02&&Math.abs(m.position.y-(R.H-.01))<.02); return S.bagM=t?t[0]:null; };

// ================= every frame =================
mod({ // first in line on a machine: E presses on the beat, the camera's ours, no other tips
  update(dt){ if(state!=='play') return; fitDay(); fitMove(dt); fitArc(); if(FITX.lv<0) fitLvl();
    if(WK.on&&(P.mode!=='foot'||P.hp<=0||CUT.on||P.wet)) wkStop(true);
    for(const S of GYMA){ const d=Math.abs(P.x-S.fx)+Math.abs(P.z-S.fz), near=d<48; if(near) gymInit(S); if(!S.gi) continue;
      if(S.gnear!==near){ S.gnear=near; for(const i in S.bars) S.bars[i].visible=near; for(const n of S.npc) n.p.g.visible=near; }
      if(!near) continue; for(const n of S.npc){ n.t+=dt; if(n.k==='tread'){ n.ph+=dt*7.8; n.pace=.75; } else if(n.k==='bike') n.ph+=dt*6.5; else { const T=1.6, r=(n.t%T)/T; n.a=r<.62?Math.sin(Math.PI*r/.62):0; if(r<.02&&!n.sw){ n.sw=1; n.side=-n.side; } if(r>.5) n.sw=0; }
        gymPoseC(n.p,n.k,n.sp,n.a||0,n.ph,n); n.p.g._tc=undefined; for(const m of n.db||[]) dbAt(m,!!n.p.hdOn); }
      const bm=S.room&&dev.hdOn?gymBag(S):null; if(bm){ const u=bm.userData; u.sw=(u.sw||0)*Math.exp(-dt*1.6); u.t=(u.t||0)+dt*3.1; bm.rotation.x=u.sw*Math.sin(u.t); bm.rotation.z=u.sw*.35*Math.cos(u.t*1.3); } } },
  pose(){ if(!WK.on) return; const o={pace:WK.pace,side:WK.side,r:WK.busy>0?clamp(WK.bt/(WK.K.rt*(WK.good?1:1.5)),0,1):0}; WK.r=o.r; gymPoseC(dev,WK.k,WK.sp,wkAmt(),WK.ph,o); dev.g._tc=undefined;
    if(WK.db) for(const m of WK.db) dbAt(m,!!dev.hdOn); if(!dev.hdOn){ const bar=WK.S.bars&&WK.S.bars[WK.i]; if(bar) barPlace(bar,dev); } },
  reset(){ if(WK.on) wkStop(true); FITX.E=1; FITX.wind=false; },
  phoneAction(name){ if(name!=='fit_gym') return false; const g=gymClosest(); if(g){ setWaypoint(g.S.fx,g.S.fz); } return true; } });
{ const pri={ use(){ if(WK.on){ wkPress(); return true; } const n=gymNear(); if(!n) return null; if(!P.fit.mem&&n.S.k!=='home'){ toast(`Members only. The front desk sells a membership (${money(GYMFEE)}, all four gyms).`,''); return true; } wkStart(n.S,n.e,n.i); return true; },
    control(dt){ if(!WK.on) return null; wkTick(dt); P.moving=false; return true; },
    camera(dt){ return WK.on&&state==='play'?wkCam(dt):null; },
    hint(){ if(WK.on) return '-'; const n=gymNear(); if(!n) return null; return btnK('use')+' '+WKK[n.e.k].verb+(P.fit.mem||n.S.k==='home'?'':' · members only'); } };
  MODS.unshift(pri); }
// pad B (and X) stops; Space on the keyboard is a beat like E
{ const AP=actPunch; actPunch=function(){ if(WK.on){ if(inputMode==='pad') wkStop(); else wkPress(); return; } return AP.apply(this,arguments); }; }

// ================= saves, online, the dev menu =================
{ const SN=svSnap; svSnap=function(){ const s=SN(); s.fit=fitClean(P.fit); return s; };
  const AS=applySave; applySave=function(S){ AS(S); P.fit=fitClean(S&&S.fit); FITX.lv=-1; FITX.lastD=null; FITX.E=1; fitLook(); };
  const OP=opPull; opPull=function(){ OP(); if(ONL.op) ONL.op.fit=fitClean(P.fit); };
  const OA=opApply; opApply=function(){ OA(); P.fit=fitClean(ONL.op&&ONL.op.fit); FITX.lv=-1; FITX.lastD=null; FITX.E=1; fitLook(); }; }
DEVI.push({t:'Fitness: max out cardio, strength and diet',f(){ Object.assign(P.fit,{c:100,s:100,d:100,mem:1}); fitLook(); fitLvl(); return 'Peak shape. Fast, strong, and a gym membership.'; }},
  {t:'Fitness: back to out of shape',f(){ const m=P.fit.mem; P.fit=fitClean({mem:m,c:5,s:5,d:20}); FITX.lv=-1; fitLook(); return 'Couch mode. The gyms are on the map.'; }});

// ================= the Fitness app =================
function fitBody(){ const m=FITL.musc, f=FITL.fat; return f>=.5?'Soft around the middle':m>=.75?'Built':m>=.4?'Athletic':m>0?'Toned':f>0?'A little soft':'Average'; }
PHONE_API.fitness=()=>{ const F=P.fit, D=F.day, sc=fitScore(), lv=fitLevel(sc), g=gymClosest(), base=Math.round(1900*(CLOCK.h/24));
  return {c:Math.round(F.c),s:Math.round(F.s),d:Math.round(F.d),score:sc,lvl:FITLV[lv][1],next:FITLV[lv+1]?FITLV[lv+1][0]:null,body:fitBody(),mem:!!F.mem,
    today:{km:D.km,kin:Math.round(D.kin),kout:Math.round(D.kout)+base,sets:D.sets,reps:D.reps,min:Math.round(D.min),gc:D.gc,gs:D.gs,cap:FITCAP},
    week:F.hist.concat([{km:D.km,kin:D.kin,kout:D.kout+base,sets:D.sets}]).map(x=>({km:+x.km||0,kin:Math.round(x.kin||0),kout:Math.round(x.kout||0),sets:x.sets|0})),
    perks:{run:Math.round((SPK.w-1)*100),sprint:Math.round((1+.10*F.c/100+.02*F.s/100-1)*100),wind:F.c>=95?0:Math.round(40+1.6*F.c),punch:Math.round((SPK.p-1)*100)},
    gym:g?{nm:g.S.t.split(' · ')[0],m:Math.round(g.d)}:null,tip:fitTip(false)}; };
