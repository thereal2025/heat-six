// Heat Six · Story chapter 2, "The Phone": Five Stars, Becky's Variety, Line Brawl, Sixty in a Forty, Cousin Rate, Off the Record.
const stSfx=n=>{ if(HSA()) try{ HSAudio.ui(n); }catch(e){} };

// ================= rideshare: shared by Five Stars and the Hopper shifts in 25-side-jobs.js =================
// X.r is the rating this rider will leave. Dents cost stars; soft riders also mind speeding and hard braking.
function hopRide(X,dt,nm,soft){ const v=devCar, sp=hyp(v.vx,v.vz), dh=X.hp0==null?0:X.hp0-v.hp; X.hp0=v.hp;
  if(dh>.5){ X.r-=Math.min(1.1,dh*.035); if(time-(X.jt||0)>4){ X.jt=time; stSay(X.who||nm,pick(['Ow.','Is this your first day?','My coffee!','That was a whole person\'s bumper.','I\'m typing the review right now.']),2.4); } }
  if(soft){ const a=Math.abs(sp-(X.sp0==null?sp:X.sp0))/Math.max(dt,.001); X.sp0=sp; if(sp>27) X.r-=dt*.13; if(a>27&&sp>4) X.r-=dt*.5; }
  X.r=clamp(X.r,0,5); ST.bar={l:nm+'\'s rating',v:X.r/5,t:X.r.toFixed(1)+' ★',c:'#14b8a6',bad:.66}; if(X.r<3){ stFail(nm+' gave you two stars.'); return true; } return false; }
// a pickup: stop at the curb, they walk over and get in the back
function hopPick(o){ return Object.assign({o:`Pick up ${o.nm}${o.where?' '+o.where:''}`,tg:{x:o.x,z:o.z},r:5.5,veh:()=>devCar,vehNm:'your car',vehWhy:'Hard to drive rideshare without a car.',
  ride:()=>stDevCar(ST.cpP.x,ST.cpP.z,ST.cpP.h),
  on(X,retry){ X.who=o.key; X.b=0; const h=Math.atan2(o.x-o.px,o.z-o.pz); stCast(o.key,o.px,o.pz,h); if(o.key2) stCast(o.key2,o.px+1.1,o.pz+.5,h); if(o.on) o.on(X,retry); },
  tick(X,dt){ const v=devCar; if(!X.b){ if(inMk(o.x,o.z,5.5,true)){ X.b=.01; const q=carToWorld(v,-1.7,-.9); stWalk(stN(o.key),q.x,q.z,3.4); if(o.key2){ const w=carToWorld(v,1.7,-.9); stWalk(stN(o.key2),w.x,w.z,3.6); } } return false; }
    X.b+=dt; v.vx=v.vz=0; if(X.b>1.5){ stSeat(v,stN(o.key),1); if(o.key2) stSeat(v,stN(o.key2),2); doorSnd('car_close',v); X.r=5; X.hp0=v.hp; X.sp0=0; return true; } return false; }},o.s||{}); }
// a drop-off: the rating is on the line the whole way there
function hopDrop(o){ return Object.assign({o:o.o,tg:{x:o.x,z:o.z},r:6,veh:()=>devCar,vehNm:'your car',T:o.T||0,late:o.late,
  on(X){ if(o.say) stTalk(o.say,{car:true,wait:1.2}); },
  tick(X,dt){ if(hopRide(X,dt,o.nm,o.soft)) return false; return inMk(o.x,o.z,6,true); },
  off(X){ ST.bar=null; for(const k of [o.key,o.key2]) if(k){ const n=ST.cast.find(q=>q.key===k); if(n&&n.seat){ stUnseat(n,true); stWalk(n,o.tx==null?n.x+6:o.tx,o.tz==null?n.z+6:o.tz,1.9,q=>smHide(q)); } }
    if(!ST.failing&&!ST.ko&&ST.m&&o.rev&&X.r>=3){ ST.talk.length=0; const good=X.r>4.2; toast(`${o.nm}: ${X.r>4.6?'5.0':X.r.toFixed(1)} ★  "${good?o.rev[0]:o.rev[1]}"`,good?'green':''); chime(); } }},o.s||{}); }

// ================= 5. Five Stars =================
mission_({id:'stars',name:'Five Stars',who:'hop',card:2,need:['seventh'],at:{x:270,z:149.6,h:0},reward:2500,
  desc:'Hopper is about to delete your account. Three good rides will save it.',
  offer(){ stMeet('hop'); smTxt('hop','Hi DEV! Your rating is 3.1 ★. Accounts under 4.0 are removed at midnight. Recent feedback: "gunfire" (4), "smells like lake" (2). Complete 3 great rides today!');
    stSay('Dev','Vale\'s in jail, I saved baseball, and I\'m about to get fired by an app.',4.4); },
  intro(done){ stStage({Dev:[270,150.6,.5]}); stDevCar(284,150.5,-Math.PI/2);
    cutscene([
      {d:4.6,from:[252,9,176],to:[258,4.4,166],look:()=>[P.x,1.4,P.z],fov:44,who:'Dev',text:'I got a man arrested on live television last week. You know what the app sent me?',at(){ dev.AR.rotation.x=-1.2; }},
      {d:3.6,from:[271.7,1.7,153],to:[271.4,1.68,152.6],look:()=>[P.x,1.6,P.z],fov:38,who:'Dev',text:'"Reminder: smile more."',at(){ dev.AR.rotation.x=-1.3; dev.H.rotation.x=.3; }},
      {d:4.8,from:[267.6,1.5,152.4],to:[267.9,1.55,152.1],look:()=>[P.x+.2,1.5,P.z],fov:40,who:'Dev',text:'Three rides. Nobody gets shot, nobody gets wet, nobody leaves a duffel bag. How hard can it be.',end(){ dev.AR.rotation.x=0; dev.H.rotation.x=0; }}
    ],()=>{ camA=P.h; done(); }); },
  steps:X=>[
    {o:'Get in your car',tg:()=>devCar.pos,mk:false,cp:true,on(){ stDevCar(284,150.5,-Math.PI/2); },tick:()=>P.car===devCar},
    hopPick({key:'Kyle',nm:'Kyle',where:'on King Street',x:112,z:85,px:112,pz:90.6,s:{cp:true,b:['Ride 1 of 3','Kyle. Going to: Relief Line Residences.']}}),
    hopDrop({key:'Kyle',nm:'Kyle',o:'Drive Kyle to the condo office on Bay Street',x:-75.5,z:-296,tx:-68.5,tz:-300,
      say:[['Kyle','Dev, right? Kyle. I sell the dream. Do you rent or own?'],['Dev','I rent a basement. The ceiling is also a furnace.'],['Kyle','You need to get in on Relief Line Residences. Steps from the new subway station.'],['Dev','What subway station?'],['Kyle','Relief Line! Opening soon!'],['Dev','They\'ve said that since I was in school.'],['Kyle','And that\'s why prices only go up. The station just has to stay... almost ready.'],['Dev','That\'s the weirdest sales pitch I ever heard.'],['Kyle','Preston Gage wrote it himself. The man\'s a visionary.']],
      rev:['Didn\'t buy a condo. Great driver though.','Hit something. Still didn\'t buy a condo.']}),
    hopPick({key:'Fan',key2:'Fan2',nm:'two Jaybirds fans',where:'on University',x:-165,z:-236,px:-171,pz:-236,s:{cp:true,b:['Ride 2 of 3','Going to: the SkyLid Centre. First pitch is soon.']}}),
    hopDrop({key:'Fan',key2:'Fan2',nm:'The fans',o:'Get them to the SkyLid Centre before first pitch',x:-280,z:155,tx:-282,tz:148,T:75,late:'First pitch. They can hear the crowd from the car.',
      say:[['Fan','SkyLid Centre! Step on it! Legally!'],['Fan2','Wait. WAIT. You\'re the guy from the news! The bag guy!'],['Dev','I\'m just a driver.'],['Fan','That\'s what the bag guy said!'],['Fan2','My dad lost eleven thousand on LongShot. Somebody still calls him about it.'],['Dev','Still? Vale\'s in jail.'],['Fan2','It\'s not him that calls. It\'s a lady. She\'s really nice about it. That\'s the scary part.']],
      rev:['THE BAG GUY. Five stars. GO JAYBIRDS.','Missed the anthem. Still the bag guy.']}),
    hopPick({key:'Connie',nm:'Connie',where:'outside the theatre on King',x:-146,z:75,px:-146,pz:69.3,s:{cp:true,b:['Ride 3 of 3','Connie. Note for driver: "Gently, please."']}}),
    hopDrop({key:'Connie',nm:'Connie',o:'Drive Connie home to Rosedale. Smoothly.',x:244.5,z:-356,soft:true,
      say:[['Connie','Good evening, Dev. There\'s no hurry. I\'ve never understood hurry.'],['Dev','You and my rating both.'],['Connie','Is it good work, this?'],['Dev','You meet people. Most of them are on the phone.'],['Connie','My husband was like that. Always on the phone. Never once knew who was calling.'],['Dev','Was?'],['Connie','He\'s away. He signed something without reading it. Men do.'],['Dev','Sorry to hear that.'],['Connie','Don\'t be. You were on the news. You took a bag somewhere you were told to. You could have opened it.'],['Dev','I did open it.'],['Connie','Yes. Well. Keep driving, dear. That\'s the only trick there is.']],
      rev:['Keep driving.','Keep driving. More gently.'],s:{off(){ ST.bar=null; ST.talk.length=0; const n=ST.cast.find(q=>q.key==='Connie'); if(n){ if(n.seat) stUnseat(n); smHide(n); } }}}),
    stThen((X,next)=>{ const v=devCar; v.vx=v.vz=0; v.pos.x=244.5; v.pos.z=-356; v.h=Math.PI; v.mesh.rotation.set(0,v.h,0); if(P.car!==v) enterNow(v,true); stClear(244.5,-356,9); const c=stCast('Connie',250.2,-356.5,-Math.PI/2,{mode:'still'});
      cutscene([
        {d:4.4,from:[247.5,1.7,-361.5],to:[247.8,1.66,-361],look:()=>[250.2,1.45,-356.5],fov:38,noClip:true,who:'Connie',text:'Five hundred. Don\'t argue, I\'m old. Buy your mother something.'},
        {d:3,from:stCarCam(v,()=>'d',1,0),to:stCarCam(v,()=>'d',1,1),look:()=>stCarLook(v,'d'),fov:34,noClip:true,who:'Dev',text:'I didn\'t say I had a mother.',start(){ stFace(v); stWalk(c,262,-366,1.5,n=>smHide(n)); }},
        {d:3,from:stCarCam(v,()=>'d',0,0),to:stCarCam(v,()=>'d',0,1),look:()=>stCarLook(v,'d'),fov:30,noClip:true,who:'Dev',text:'Ma\'am! You left your... phone.',start(){ stSfx('message'); }},
        {d:4.6,from:stCarCam(v,()=>'d',0,.6),to:stCarCam(v,()=>'d',0,2.6),look:()=>stCarLook(v,'d'),fov:26,noClip:true,who:'Text, on her phone',text:'"The Commissioner says finish the driver."'},
        {d:2.8,from:()=>carPt(v,3.4,1.2,-6),to:()=>carPt(v,3,1.3,-5),look:()=>carPt(v,0,1.2,6),fov:46,who:'Dev',text:'...I\'m the driver.'}
      ],()=>{ camA=v.h; smHide(c); P.cash+=500; toast('+$500 tip','green'); next(); }); }),
    {o:X=>stHuntTxt(X.L||[]),cp:true,ride:()=>stDevCar(244.5,-356,Math.PI),b:['Finish the driver','Two black SUVs. Shoot them, wreck them or lose them.','red'],calm:true,
      on(X){ if(melee(P.weapon)) stArm('pistol',48); X.L=stHunt(2); stTalk([['Dev','Nice old lady. Great tip. Wants me dead. That\'s a four.']],{wait:2}); },
      tick(X){ return stHuntLeft(X.L)===0&&ST.t>2; }}
  ],
  end:'Your account is safe. You aren\'t.',
  won(first){ if(!first) return; smLater(5,()=>smTxt('hop','Congratulations DEV! You are back at 4.2 ★. New perk unlocked: shifts. Open Jobs and start one any time.'));
    smLater(13,()=>stRing('unk',[['Unknown','Five stars, Mr. Okafor. That was the compliment.'],['Dev','Who is this?'],['Unknown','The last man who had your job asked questions too. Drive carefully.']],()=>smTxt('unk','You have a lovely mother. Kensington, isn\'t it?'))); }});

// ================= 6. Becky's Variety =================
const BKY={x:-252.5,z:-112};
const bkyGoons=(n,side)=>stDropOff({x:side>0?-236:-244,z:side>0?-28:-196,h:side>0?Math.PI:0},side>0?-236.4:-243.6,side>0?-100:-124,n,{chase:true,hp:80});
function stRunner(v){ const s=carToWorld(v,v.s.w/2+1,0), n=stCast('Goon1',s.x,s.z,v.h+Math.PI/2), a=v.h+Math.PI/2+rnd(-.5,.5); stWalk(n,s.x+Math.sin(a)*60,s.z+Math.cos(a)*60,6.4,q=>smHide(q)); } // somebody legs it
mission_({id:'becky',name:"Becky's Variety",who:'mom',need:['stars'],at:{x:-250.4,z:-112,h:-Math.PI/2},reward:3000,
  desc:"Somebody very large and very polite is standing in your mother's store.",
  offer(){ stRing('mom',[['Mom','Dev, there is a man in my store.'],['Dev','It\'s a store, Mom.'],['Mom','He is here to break the window. He keeps apologizing. Come now, and bring milk, I\'m out.']],()=>smTxt('mom','He held the door for Mrs. Chen. I don\'t know what to do with this man.')); },
  intro(done){ stStage({Dev:[-249,-116.4],Mom:[-250.7,-112.4],Goose:[-249,-110.2]}); stLook(stN('Mom'),stN('Goose')); stLook(stN('Goose'),stN('Mom')); P.h=.1;
    stScene(['Goose','Mom','Dev'],[
      ['Goose','Ma\'am, I\'m real sorry about this. It\'s four thousand, or I have to break the window.',{to:'Mom'}],
      ['Mom','I washed that window this morning.',{to:'Goose'}],
      ['Goose','I can see that. It\'s a beautiful window. That\'s what makes it so hard.',{to:'Mom'}],
      ['Dev','Mom? Who\'s this?',{to:'Goose',start(){ P.x=-249; P.z=-114.6; }}],
      ['Mom','This is Gordie. He collects for the gambling people. He had two patties and a ginger beer.',{to:'Dev'}],
      ['Goose','Folks call me Goose. You\'d be the son. She says you don\'t eat.',{to:'Dev'}],
      ['Dev','LongShot\'s finished. The boss is in jail. Who are you still collecting for?',{to:'Goose'}],
      ['Goose','That\'s the thing. The cheques stopped. The calls didn\'t. A lady phones me. Calls herself the Commissioner.',{to:'Dev'}],
      ['Mom','I borrowed four thousand, for the roof. I paid it back three times. I have every receipt since 1994.',{to:'Goose'}],
      ['Goose','...You paid it back?',{to:'Mom',shot:'close'}],
      ['Goose','Then no, ma\'am. I\'m not breaking that window.',{to:'Mom',shot:'close'}],
      ['Goose','Only thing is, if I\'m late, they send a second crew. And I had that second patty.',{to:'Dev',shot:'wide'}]
    ],()=>{ smHide(stN('Mom')); done(); }); },
  steps:X=>[
    {o:X=>`Protect the store${X.w?`. Wave ${X.w} of 3`:''}`,cp:()=>({x:-249.4,z:-114,h:Math.PI/2}),calm:true,b:['Second crew','Keep them away from Becky\'s. Goose is with you.','red'],
      on(X){ X.win=1; X.w=0; X.nx=1.5; stCast('Goose',-249,-109.5,Math.PI/2,{mode:'ally'}); if(melee(P.weapon)&&!P.owned.pistol&&!P.owned.smg){ stArm('pistol',72); stSay('Goose','Take mine. I only ever point it. It\'s all in the pointing.'); } else stSay('Goose','Behind the cars, Dev. And sorry in advance for the language.'); },
      tick(X,dt){ const near=ST.gs.filter(g=>g&&offUp(g)&&hyp(g.x-BKY.x,g.z-BKY.z)<26).length; X.win-=near*dt*.0085; ST.bar={l:'Becky\'s Variety',v:X.win,t:Math.round(X.win*100)+'%',c:'#ff4f8b'};
        if(X.win<=0){ stFail('They wrecked your mother\'s store.'); return false; }
        if(gLeft(ST.gs)+stDropsLeft()===0){ X.nx-=dt; if(X.nx<=0){ if(X.w>=3) return true; X.w++; X.nx=3;
          if(X.w===1) bkyGoons(3,-1); if(X.w===2){ bkyGoons(3,-1); bkyGoons(2,1); stSay('Mom','DEV! There\'s MORE of them! Duck!'); } if(X.w===3){ bkyGoons(4,1); bkyGoons(3,-1); stSay('Goose','These are the ones who don\'t apologize.'); } } } return false; },
      off(){ ST.bar=null; },mm(c,k){ gDots(c,k,ST.gs); }},
    stThen((X,next)=>{ stStage({Dev:[-248.6,-114.2],Goose:[-248.8,-109.8],Mom:[-250.9,-112.2]}); const v=X.run=stCar('muscle','#5a0f14',{x:-243.4,z:-96,h:Math.PI},{hp:150}); v.driver=true; dressDriver(v,'#151515',SKINS[3],'#c8102e'); poseDriver(v,false);
      stScene(['Mom','Dev','Goose'],[
        ['Mom','They took my cash box! The red one! Through the back, like raccoons!',{to:'Dev'}],
        ['Dev','How much was in it?',{to:'Mom'}],
        ['Mom','Sixty dollars. And your baby pictures. GO!',{to:'Dev',shot:'close'}],
        {d:2.8,from:[-247.5,1.3,-101],to:[-247,1.4,-104],look:()=>[v.pos.x,1,v.pos.z],fov:46,who:'Goose',text:'Take the truck, Dev. Seat\'s already all the way back.',at(k,dt){ v.pos.z-=9*dt; }}
      ],()=>{ smHide(stN('Mom')); next(); }); }),
    {o:()=>P.mode==='car'?'Stop the car with the cash box. Ram it or shoot it.':'Take Goose\'s truck and get the cash box back',cp:()=>({x:-246.8,z:-104,h:Math.PI}),calm:true,tg:X=>P.mode==='car'&&X.run?X.run.pos:X.truck?X.truck.pos:null,mk:false,
      on(X,retry){ X.truck=stCar('pickup','#1f3f8f',{x:-236.3,z:-104,h:Math.PI},{hp:260}); if(!X.run||X.run.removed) X.run=stCar('muscle','#5a0f14',{x:-236,z:-150,h:Math.PI},{hp:150}); const g=stCast('Goose',-239.2,-103,0,{mode:'ally'}); if(retry) enterNow(X.truck,true); else stSeat(X.truck,g,0);
        const v=X.run; stClear(-236,-152,6); v.pos.x=-236; v.pos.z=-152; v.h=Math.PI; v.mesh.rotation.set(0,v.h,0); X.hp=v.hp; X.far=0; X.go=0;
        X.pts=[[-236,-236],[-80,-240],[-76,-396],[80,-400],[84,-84],[-160,-84],[-164,76],[-316,80],[-316,-236],[-80,-240],[-76,-396],[80,-400],[84,-84]]; },
      tick(X,dt){ const v=X.run; if(!v||v.removed){ stFail('You lost the cash box.'); return false; } const pp=playerPos(), d=hyp(v.pos.x-pp.x,v.pos.z-pp.z);
        if(!X.go){ X.go=1; stPath(v,X.pts,21); dressDriver(v,'#151515',SKINS[3],'#c8102e'); stTalk([['Goose','Seatbelt, Dev.'],['Goose','I don\'t shoot from cars. Somebody could get hurt.'],['Dev','You shot FIVE people back there!'],['Goose','From the sidewalk.']],{wait:3,car:true}); }
        v.fast=d>70?15:d<16?24:20; X.far=d>210?X.far+dt:0; if(X.far>6){ stFail('He got away with the cash box.'); return false; }
        ST.bar={l:'Getaway car',v:clamp((v.hp-X.hp*.3)/(X.hp*.7),0,1),c:'#c8102e',bad:0}; return v.hp<=X.hp*.3||!!v.wrecked||!!v.deadDriver||!!v.sink; },
      off(X){ ST.bar=null; const v=X.run; if(v&&!v.removed){ v.ai='none'; v.path=null; v.driver=false; v.vx*=.3; v.vz*=.3; if(ST.m&&!ST.failing&&!ST.ko){ X.bx=v.pos.x; X.bz=v.pos.z; if(!v.deadDriver&&!v.exploded) stRunner(v); } } }},
    {o:'Grab the cash box',tg:X=>X.run&&!X.run.removed&&!X.run.sink?X.run.pos:{x:X.bx||-236,z:X.bz||-150},r:6,calm:true,on(){ stSay('Goose','He left it on the seat. Manners, see? They\'re in there somewhere.'); }},
    {o:'Take the cash box back to Becky\'s',tg:{x:-246.4,z:-112},r:6,clear:true,on(){ toast('Got the cash box','green'); stTalk([['Dev','You open it?'],['Goose','It\'s your mother\'s box, Dev. I\'m not an animal.'],['Dev','You ever think about a different job?'],['Goose','I own a bar on King Street. The Drunken Goose. It loses money beautifully.']],{wait:2.5}); }},
    stThen((X,next)=>{ stStage({Dev:[-249,-114.4],Mom:[-250.7,-112.2],Goose:[-249,-109.8]}); stScene(['Mom','Dev','Goose'],[
        ['Mom','Sixty dollars. All there. And look, your baby pictures. You were so fat.',{to:'Dev'}],
        ['Goose','Look at those cheeks. That\'s a goalie.',{to:'Mom'}],
        ['Dev','Who\'s this with me? The man in the hard hat.',{to:'Mom'}],
        ['Mom','Nobody. An engineer. He fixed the roof.',{to:'Dev',shot:'close'}],
        ['Dev','Funny. The reporter who took down Vale, her name\'s Okafor too. Wren Okafor.',{to:'Mom'}],
        ['Mom','...',{to:'Dev',shot:'close',d:2.4,still:true}],
        ['Mom','It\'s a common name. Eat your patty, Dev.',{to:'Dev',shot:'close'}],
        ['Goose','So I believe I\'m unemployed. If you ever need a polite fella, come by the bar.',{to:'Dev'}]
      ],next); })
  ],
  end:'Mom says come Sunday. Food at Becky\'s is free for family.',
  won(first){ if(!first) return; stMeet('goose'); STORY.f.fam=1; smLater(6,()=>smTxt('mom','The big one fixed my shelf before he left. I like him. Why is he not married?')); smLater(16,()=>smTxt('goose','Hi Dev its Goose. I got your number off your mom. Sorry if thats forward.')); }});

// ================= 7. Line Brawl =================
const TBW={x:-368,z:-56};
function brawlWave(n,hp,k){ for(let i=0;i<n;i++){ const a=i/n*TAU; stBrawler('Goon'+(i+k),TBW.x+Math.sin(a)*(14+i%2*3),TBW.z-6+Math.cos(a)*12,hp); } }
mission_({id:'brawl',name:'Line Brawl',who:'goose',need:['becky'],at:{x:-182.7,z:90.4,h:Math.PI},reward:2000,
  desc:'Goose knows who runs collections for the Commissioner. They play ball hockey on Thursdays.',
  offer(){ smTxt('goose','Hi Dev. Are you free for a fight? Sorry for the short notice. I\'m at the bar.'); },
  intro(done){ stStage({Dev:[-184.4,89.8],Goose:[-181.6,90.6]}); stScene(['Goose','Dev'],[
      ['Goose','There\'s a fella named Tiny. Runs the Commissioner\'s collections out of Trinity Bellwoods.'],
      ['Dev','So he\'s tiny?'],
      ['Goose','He\'s not, no.',{shot:'close'}],
      ['Goose','We played together in Moose Jaw. He\'ll talk to me. But we\'ve got to fight him first. It\'s a respect thing.'],
      ['Dev','Fight him with what?'],
      ['Goose','Sticks and hands. You pull a gun in a line brawl, it\'s just violence. Nobody learns anything.',{shot:'close'}],
      ['Dev','How many of them?'],
      ['Goose','Full bench, I\'d think. You can have this one. It\'s got a nice curve.',{shot:'wide',end(){ P.owned.stick=true; setWeapon('stick'); }}]
    ],done); },
  steps:X=>[
    {o:'Drive Goose to Trinity Bellwoods',tg:{x:-368,z:-4.4},r:6.5,cp:()=>({x:-183,z:89.6,h:0}),car:true,on(X,r){ stCast('Goose',-181.4,90.4,0,{mode:'ally'}); X.car=stCar('pickup','#1f3f8f',{x:-176,z:84.6,h:Math.PI/2}); P.owned.stick=true; if(r) setWeapon('stick');
        stTalk([['Goose','Three hundred and twelve penalty minutes, my best year. Nineteen goals.'],['Dev','Nineteen\'s good.'],['Goose','Fourteen were accidents.'],['Dev','How\'d you end up breaking windows?'],['Goose','Knee went. Then the bar. Then a nice lady on the phone offered to help with the bar.'],['Dev','The Commissioner.'],['Goose','She remembered my birthday. You\'d be surprised how far that goes with a fella.']],{car:true,wait:2}); }},
    {o:'Walk into the park with Goose',tg:{x:-368,z:-40},r:4,foot:true,on(){ stSay('Goose','There they are. Full bench. Stay by me, and put the gun away if you\'ve got one out.'); brawlWave(4,115,0); for(const b of ST.bw) b.stun=9999; }},
    {o:()=>`Win the fight: ${stBwLeft()} standing`,cp:()=>({x:-368,z:-38,h:Math.PI}),calm:true,noGuns:'You pulled a gun in a line brawl. Goose can\'t look at you.',b:['Drop the gloves','Swing with your attack button. Sticks hit harder than fists. Keep moving.'],
      on(X,r){ if(r||!ST.bw.length){ for(const b of ST.bw) smHide(b); ST.bw.length=0; brawlWave(4,115,0); } for(const b of ST.bw){ b.stun=0; b.cd=rnd(.5,1.5); } stCast('Goose',-365,-40,Math.PI,{mode:'brawl'}); P.owned.stick=true; setWeapon('stick'); X.w=1; X.nx=1.6; X.boss=X.half=0; stSay('Goose','Evening, boys! Sorry about this!'); },
      tick(X,dt){ if(stBwLeft()) return false; X.nx-=dt; if(X.nx>0) return false; X.nx=1.8; X.w++; if(X.w===2){ brawlWave(5,125,3); stSay('Goose','Line change!'); return false; }
        if(X.w===3){ brawlWave(3,125,0); stBrawler('Tiny',TBW.x,TBW.z-10,420,{dmg:13,out:'Tiny is down'}); X.boss=1; banner('Tiny','He is not.','red'); stSay('Tiny','Goose! You still owe me a tooth!'); P.hp=Math.min(100,P.hp+35); return false; } return true; },
      always(X){ if(X.boss){ const T=ST.bw.find(b=>b.key==='Tiny'); ST.bar=T&&T.hp>0?{l:'Tiny',v:T.hp/T.hp0,c:'#c8102e',bad:0}:null; if(T&&T.hp<T.hp0*.5&&!X.half){ X.half=1; stSay('Tiny','You swing like a linesman!'); } } },
      off(){ ST.bar=null; }},
    stThen((X,next)=>{ const x=-368, z=-60; for(const b of [...ST.bw]) if(b.key==='Tiny'||hyp(b.x-x,b.z-z)<7) smHide(b); ST.bw.length=0; stStage({Dev:[x+1.6,z+2.4],Goose:[x-1.4,z+2.2],Tiny:[x,z]}); const T=stN('Tiny'); T.mode='still';
      stScene(['Tiny','Goose','Dev'],[
        ['Tiny','Okay. Uncle. Uncle! Good scrap, boys.',{to:'Goose'}],
        ['Goose','Good scrap, Tiny. How\'s your mom?',{to:'Tiny'}],
        ['Tiny','New hip. She\'s dancing.',{to:'Goose'}],
        ['Dev','Who\'s the Commissioner?',{to:'Tiny'}],
        ['Tiny','Nobody\'s seen her. She phones. But I know how she finds people. She bought a cop.',{to:'Dev'}],
        ['Tiny','Staff Sergeant Bellamy. He runs your plate, she gets your address. Simple.',{to:'Dev',shot:'close'}],
        ['Tiny','He\'s got a list. Top two names got the same last name. Okafor and Okafor. I figured it was a typo.',{to:'Dev'}],
        ['Goose','That\'s sirens. Somebody in a condo called in the noise.',{to:'Dev',shot:'wide'}]
      ],()=>{ stWalk(T,x-30,z-30,5.5,n=>smHide(n)); next(); }); }),
    {o:'Lose the cops',cp:true,on(X){ stCast('Goose',P.x-2,P.z+1,0,{mode:'ally'}); if(!X.car||X.car.removed) X.car=stCar('pickup','#1f3f8f',{x:-360,z:-4.6,h:-Math.PI/2}); addStars(2,'Public brawl',1,2); stTalk([['Dev','Two Okafors on one list. Me and the reporter.'],['Goose','Any relation?'],['Dev','My mom says it\'s a common name.'],['Goose','Is it?'],['Dev','...No.']],{wait:6}); },
      tick(){ return ST.t>3&&WA.stars===0; }}
  ],
  end:'Two names on the same list: Okafor and Okafor.',
  won(first){ if(!first) return; smLater(7,()=>smTxt('goose','Good scrap today. Ice the knuckles 20 on 20 off. Tiny says you have soft hands, he means that nice.')); newsPush('Trinity Bellwoods ball hockey ends in "historic" brawl','Police say nobody wanted to press charges and several people wanted a rematch.','City'); }});

// ================= 8. Sixty in a Forty =================
const SXG=[{x:200,z:156},{x:-60,z:156},{x:-236,z:130},{x:-236,z:20},{x:-120,z:4},{x:40,z:4},{x:76,z:60},{x:76,z:190}], SXV=16.7;
mission_({id:'sixty',name:'Sixty in a Forty',who:'mari',need:['becky'],at:{x:361,z:149.7,h:Math.PI/2},reward:1500,
  desc:'Your car is making a noise. The mechanic says it\'s ticking.',
  offer(){ stMeet('mari'); stRing('mari',[['Mari','You Dev? Grey sedan, smells like lake? Your cousin Rico dropped it here for an oil change.'],['Dev','I didn\'t ask him to do that.'],['Mari','Yeah, well. Come see me. Walk. Don\'t let anybody start it.']],()=>smTxt('mari','Colour & Chrome, Front and Parliament. Bring nobody you like.')); },
  intro(done){ stStage({Dev:[362,151],Mari:[364.4,150.8],Rico:[358.8,150]}); stDevCar(369,154.8,-Math.PI/2); stLook(stN('Rico'),stN('Mari')); stScene(['Mari','Dev','Rico'],[
      ['Dev','So what\'s wrong with it?',{to:'Mari',shot:'wide'}],
      ['Mari','It\'s ticking.',{to:'Dev'}],
      ['Rico','Cars tick, cuz.',{to:'Mari'}],
      ['Mari','Not from under the seat. It\'s a bomb. Clean welds. Honestly, beautiful work.',{to:'Dev',shot:'close'}],
      ['Dev','TAKE IT OFF!',{to:'Mari',shot:'close'}],
      ['Mari','Can\'t. It\'s wired to the wheels. Go over sixty and it arms. Drop under sixty after that, and it goes.',{to:'Dev'}],
      ['Dev','So I never go over sixty.',{to:'Mari'}],
      ['Mari','There\'s also a clock on it. So you kind of have to.',{to:'Dev'}],
      ['Rico','This is literally a movie. But with worse transit.',{to:'Dev'}],
      ['Mari','Water kills the trigger. Straight down Church Street, off the quay, into the lake.',{to:'Dev',shot:'close'}],
      ['Dev','That\'s my car!',{to:'Mari'}],
      ['Mari','That\'s a bomb with cup holders. Rico and me will clear the quay. Take the long way. Don\'t brake.',{to:'Dev'}]
    ],()=>{ smHide(stN('Mari')); smHide(stN('Rico')); done(); }); },
  steps:X=>[
    {o:'Get in your car. Gently.',tg:()=>devCar.pos,mk:false,cp:()=>({x:363,z:151,h:Math.PI/2}),on(){ stDevCar(369,154.8,-Math.PI/2); },tick:()=>P.car===devCar},
    {o:'Get over 60 km/h and stay there',cp:()=>({x:363,z:155.6,h:-Math.PI/2}),ride:()=>stDevCar(363,155.6,-Math.PI/2),veh:()=>devCar,vehNm:'the car before it goes',T:60,late:'The clock ran out.',calm:true,
      on(){ devCar.armK=.4; ST.undo.push(()=>{ devCar.armK=STORY.f.mariCar?.6:1; }); stTalk([['Mari','Okay, I\'m on your speaker. Head west on Front. Pretend you\'re late.']],{wait:.6}); },
      tick(){ const v=hyp(devCar.vx,devCar.vz); ST.bar={l:'Not armed yet',v:v/SXV,t:Math.round(v*3.6)+' km/h',bad:0}; return v>SXV+.6; },always(X,dt){ stYield(devCar,dt,70); },off(){ ST.bar=null; }},
    {o:X=>X.g<SXG.length?'Follow the route. Stay above 60.':'Straight off the end of the quay!',tg:X=>X.g<SXG.length?SXG[X.g]:{x:78,z:256},mk:false,calm:true,b:['Armed','Under 60, the trigger starts to close. Back over 60, it opens again.','red'],
      on(X){ X.g=0; X.q=1; stTalk([['Mari','It\'s armed. Sixty or better, all the way. Right at Spadina, right on Queen, right on Church.'],['Dev','That\'s a lot of rights!'],['Mari','I rigged your hazards and your horn. People will pull over. Probably.'],['Rico','I\'m on the quay, cuz! There\'s a guy here with a kayak and he will NOT move!'],['Mari','Move him, Rico!'],['Dev','How does anybody even GET to sixty in this city?!'],['Rico','Kayak guy is moving! He wants your name! For the complaint!'],['Mari','Church Street, straight south. Don\'t lift. When you hit water, get out.']],{wait:.5}); },
      tick(X,dt){ const v=devCar, s=hyp(v.vx,v.vz); if(v.sink||v.pos.z>257) return true; if(!stOK(v)){ stFail('The car died. So did everything near it.'); return false; }
        if(P.car!==v) X.q-=dt*.6; else if(s<SXV) X.q-=dt/4*(1+(SXV-s)/SXV*.4); else X.q=Math.min(1,X.q+dt/3.5);
        stYield(v,dt,80);
        ST.bar={l:s<SXV?'TOO SLOW':'Trigger',v:X.q,t:Math.round(s*3.6)+' km/h',c:'#42d66b',bad:.45}; if(s<SXV&&time-(X.bt||0)>.32){ X.bt=time; stSfx('blip'); }
        if(X.q<=0){ ST.koWhy='You dropped under 60.'; explode(v); if(P.lock<=0&&!ST.ko) stFail('You dropped under 60.'); return false; }
        const G=SXG[X.g]; if(G&&hyp(v.pos.x-G.x,v.pos.z-G.z)<14){ X.g++; stSfx('select'); GPS.t=0; } return false; },
      off(){ ST.bar=null; },bm(c,k,X){ for(let i=X.g||0;i<SXG.length;i++){ c.beginPath(); c.arc(SXG[i].x,SXG[i].z,4/k,0,TAU); c.fillStyle='#ffc23d'; c.fill(); } },
      mm(c,k,dot,X){ const G=SXG[X.g]; if(G) dot(G.x,G.z,'#ffc23d',5); }},
    {o:'Get clear of the car',on(X){ ST.koWhy=null; X.b=0; X.bm=0; X.bx=clamp(devCar.pos.x,-600,600); X.bz=Math.max(devCar.pos.z,262); },tick(X,dt){ X.b+=dt; if(P.car===devCar&&X.b>1.6) exitCar(true); if(X.b>2.8&&!X.bm){ X.bm=1; for(let i=0;i<5;i++) flash(X.bx+rnd(-3,3),1+i*1.6,X.bz+rnd(-3,3),2.6-i*.3,i%2?'#dff4ff':'#8fc7e8',.5+i*.08); shakeAmt=Math.max(shakeAmt,1.6); bang(.9,.8,260); rumble(1,1,500); } return X.b>4.2; }},
    stThen((X,next)=>{ fadeThen(()=>{ stStage({Dev:[76,251.6],Mari:[78.4,252.6],Rico:[74,253.4]}); stScene(['Dev','Mari','Rico'],[
        ['Mari','You alive?',{to:'Dev',shot:'wide'}],
        ['Dev','That was my car.',{to:'Mari'}],
        ['Rico','On the bright side? Free car wash.',{to:'Dev'}],
        ['Mari','Give me a crane and a week. I\'ll build it back better. I owe you, it was ticking in MY shop.',{to:'Dev'}],
        ['Dev','Who knew it was there?',{to:'Mari'}],
        ['Mari','You. Me. And whoever dropped it off.',{to:'Rico',shot:'close'}],
        ['Rico','Why\'s everybody looking at me? I got it an OIL CHANGE.',{to:'Mari',shot:'close'}],
        ['Dev','...Thanks, Rico.',{to:'Rico',shot:'close'}]
      ],next); },1.4); })
  ],
  end:'Mari is rebuilding your car: faster, tougher, no bombs.',
  won(first){ if(!first) return; STORY.f.mariCar=1; stPerks(); devCar.m.color='#2f7d4f'; devCar.m.body.color.set('#2f7d4f'); stDevCar(CAR0.x,CAR0.z,-Math.PI/2);
    smLater(9,()=>smTxt('mari','She\'s done. New engine, plates in the doors, new green paint. Parked where I first saw you. Scratch her and I\'ll know.')); smLater(22,()=>smTxt('rico','cuz i feel bad about the car. let me make it up to u. got a thing. easy money')); }});

// ================= 9. Cousin Rate =================
const RDM={x:-193.5,z:-92.5};
mission_({id:'rate',name:'Cousin Rate',who:'rico',need:['sixty'],at:{x:193.5,z:69.7,h:Math.PI},reward:4000,
  desc:'Rico needs a driver for ten minutes. He is paying you the cousin rate.',
  offer(){ stRing('rico',[['Rico','Cuz! Ten minutes of driving. I walk in, I walk out. Four thousand.'],['Dev','What\'s in there?'],['Rico','Four thousand. And some other thousands. Hogtown Tap, King Street. I\'m outside. I look amazing.']]); },
  intro(done){ stStage({Dev:[191.6,69.6],Rico:[194.2,70]}); stScene(['Rico','Dev'],[
      ['Rico','You came! Cousin rate. Family discount. Except you\'re the one getting paid, so it\'s backwards.'],
      ['Dev','Rico, what is this?'],
      ['Rico','I owe a guy.'],
      ['Dev','How much?'],
      ['Rico','It\'s got a comma in it.',{shot:'close'}],
      ['Dev','Eight thousand?'],
      ['Rico','...More after the eight.',{shot:'close'}],
      ['Dev','EIGHTY? To LongShot?'],
      ['Rico','I had a system! Anyway, the Golden Dumpling counts their cash in the back on Thursdays. Their own money! It\'s basically a refund.'],
      ['Dev','Ten minutes.'],
      ['Rico','Twelve, tops. Keep the engine on.',{shot:'wide'}]
    ],done); },
  steps:X=>[
    {o:'Drive Rico to the Golden Dumpling on Dundas',tg:{x:-192,z:-84.4},r:5,cp:()=>({x:192,z:70,h:0}),veh:X=>X.car,vehNm:"Rico's car",vehWhy:"You wrecked Rico's car.",ride:X=>X.car,
      on(X){ X.car=stCar('sports','#f2c200',{x:200,z:74.8,h:-Math.PI/2},{hp:240}); stSeat(X.car,'Rico',0);
        stTalk([['Rico','Remember when we drove to Wonderland and you threw up in Auntie\'s purse?'],['Dev','I was nine.'],['Rico','She still brings it up at funerals.'],['Dev','You ever think about stopping, Rico? The bets?'],['Rico','Every day. Then there\'s a game on.'],['Rico','You ever just... want to leave? Like Buffalo. Nobody looks for anybody in Buffalo.'],['Dev','What\'s in Buffalo?'],['Rico','Nothing, cuz. That\'s the beauty of it.']],{car:true,wait:2}); }},
    {o:X=>X.ph===1?'Wait for Rico. His phone is buzzing.':'Wait for Rico. Keep the engine running.',tg:{x:-192,z:-84.4},r:7,mk:false,veh:X=>X.car,vehNm:"Rico's car",
      on(X){ X.ph=0; X.out=0; const n=ST.people.Rico; stUnseat(n,true); n.ghost=true; stWalk(n,RDM.x,RDM.z+.6,3.2,q=>{ smHide(q); }); stSay('Rico','Four minutes. If I\'m not out in five... wait longer.'); },
      hint(X){ return X.ph===1?`${btnK('use')} look at Rico's phone`:null; },
      use(X){ if(X.ph!==1) return false; X.ph=2; X.saw=1; stTalk([['Text, on Rico\'s phone','"R, she wants the driver\'s schedule for the week. Same price as last time."'],['Dev','...Last time?']],{wait:.1}); return true; },
      tick(X,dt){ const p=X.car.pos; if(hyp(p.x+192,p.z+84)>34){ stFail('You left Rico in there.'); return false; } if(ST.t>4.5&&!X.ph){ X.ph=1; stSfx('message'); } if(ST.t>12&&X.ph===1) X.ph=3;
        if(ST.t>14&&!X.out){ X.out=1; gunS('pistol',RDM.x,RDM.z,.4,.1,3000); gunS('pistol',RDM.x+1,RDM.z,.4,.14,2800); alarmSfx(true,RDM.x,RDM.z); smLater(16,()=>alarmSfx(false)); const n=stCast('Rico',RDM.x,RDM.z+.8,0,{ghost:true}), q=carToWorld(X.car,-1.6,.1); stWalk(n,q.x,q.z,6.6,()=>{ X.out=2; }); stSay('Rico','DRIVE! It was NOT a refund! DRIVE!'); }
        if(X.out===2||ST.t>19){ const n=ST.people.Rico; n.ghost=false; stSeat(X.car,n,0); doorSnd('car_close',X.car); return true; } return false; }},
    {o:()=>WA.stars&&WA.seen?'Break away from the cops':'Get to Six Speed Customs and swap the plates',tg:{x:-360,z:153},r:5.5,cp:true,veh:X=>X.car,vehNm:"Rico's car",vehWhy:"Rico's car is finished.",ride:X=>X.car,b:['Go go go','Get out of sight, then get to Six Speed Customs for new plates.','red'],
      on(X){ if(!X.car||X.car.removed){ X.car=stCar('sports','#f2c200',{x:ST.cpP.x,z:ST.cpP.z,h:ST.cpP.h},{hp:240}); stSeat(X.car,'Rico',0); } addStars(3,'Armed robbery',1,3); X.L=stHunt(1); stTalk([['Rico','They keep DOGS back there, Dev! Little ones! So many!'],['Dev','Did you shoot anybody?'],['Rico','I shot a fish tank. I feel terrible.'],['Rico','My guy at Six Speed does plates. New plates, new car, we were never there.']],{wait:2.5}); },
      tick(X){ if(X.L.length) stHuntLeft(X.L); if(!inMk(-360,153,5.5,true)) return false; if(WA.stars&&WA.seen){ if(time-(X.nt||0)>3){ X.nt=time; toast('They can still see you. Lose them first.','red'); } return false; } return true; }},
    stThen((X,next)=>{ clearStars(); ST.crew=false; for(const o of officers) if(o.active&&!o.dead) retireOfficer(o); const v=X.car; v.vx=v.vz=0; if(P.car!==v) enterNow(v,true); if(!ST.cast.some(n=>n.key==='Rico'&&n.seat)) stSeat(v,'Rico',0);
      stCarScene(v,[
        ['Rico','Twenty, thirty, forty. That\'s it? That\'s IT? There was supposed to be eighty!'],
        ['Dev','Your phone went off while you were in there.'],
        ['Rico','...Oh yeah? Who was it?'],
        ['Dev',X.saw?'You tell me. "Same price as last time."':'You tell me. I was busy keeping the engine on.'],
        ['Rico','That\'s Rita. From the gym.'],
        ['Dev','You don\'t go to a gym.'],
        ['Rico','And that\'s why it didn\'t work out.'],
        ['Rico','Here. Four grand. Cousin rate. We\'re good, right? Dev? ...We\'re good?']
      ],next); })
  ],
  end:'Forty thousand short. And who is Rita?',
  won(first){ if(!first) return; smLater(12,()=>smTxt('rico','love u cuz. whatever happens ok')); }});

// ================= 10. Off the Record =================
const VLY={x:430,z:-120}, REC_PATH=[[76,4],[236,4],[244,-76],[244,-232],[396,-236],[396,-176]];
function recSet(X){ X.pa=stCar('sedan','#20242c',{x:423,z:-127,h:.6}); X.pb=stCar('suv','#141518',{x:433,z:-130,h:-.5}); stCast('Bellamy',428,-121.5,1.4,{mode:'still'}); stCast('Gage',431,-118.2,2.6,{mode:'still'}); stCast('Connie',432.4,-121.8,Math.atan2(432.4-436,-121.8+67),{mode:'still'}); }
mission_({id:'record',name:'Off the Record',who:'wren',need:['brawl'],at:{x:-112,z:-9.8,h:0},reward:3500,
  desc:'Wren wants pictures of a cop who drives to work with his radio off.',
  offer(){ smTxt('wren','City Hall. The square, by the sign. Leave your phone in the car. No, that\'s not a joke.'); },
  intro(done){ stStage({Dev:[-113.6,-10.6],Wren:[-110.8,-10]}); stScene(['Wren','Dev'],[
      ['Wren','Vale is talking. He says he never ran LongShot. He says he just signed things.'],
      ['Dev','He was the CEO.'],
      ['Wren','He was the signature. Somebody else did the running. They call her the Commissioner.',{shot:'close'}],
      ['Dev','She has a cop. Bellamy. Staff sergeant.'],
      ['Wren','...I\'ve had that name for two years and never said it out loud. Where did you get it?'],
      ['Dev','A hockey player named Tiny.'],
      ['Wren','Every Thursday Bellamy drives somewhere with his radio off. Follow him. I want faces.'],
      ['Dev','Why are you the one chasing this? Really.'],
      ['Wren','My father was a safety engineer on the Relief Line. He said it would never open. Then he had an accident in it.',{shot:'close'}],
      ['Dev','I\'m sorry. Mine left when I was three. My mom won\'t say his name.'],
      ['Wren','Samuel. That was mine. Take the grey hatchback. It\'s boring on purpose.',{shot:'wide'}]
    ],()=>{ stWalk(stN('Wren'),-96,-22,1.6,n=>smHide(n)); done(); }); },
  steps:X=>[
    {o:"Get in Wren's car",tg:X=>X.car&&X.car.pos,mk:false,cp:()=>({x:-112,z:-9,h:0}),on(X){ X.car=stCar('hatch','#7a828c',{x:-100,z:4.8,h:Math.PI/2}); },tick:X=>P.car===X.car},
    {o:X=>X.st||'Follow Bellamy. Not too close.',cp:()=>({x:-60,z:4,h:Math.PI/2}),veh:X=>X.car,vehNm:"Wren's car",vehWhy:'Hard to follow anyone now.',ride:X=>X.car,tg:X=>X.bel&&X.bel.pos,mk:false,calm:true,
      on(X,r){ if(r||!X.car||X.car.removed) X.car=stCar('hatch','#7a828c',{x:-60,z:4,h:Math.PI/2}); const v=X.bel=stCar('sedan','#20242c',{x:24,z:4,h:Math.PI/2},{hp:900,clear:12}); X.sus=0; X.lost=0; X.go=0; X.on=0; v.driver=true; dressDriver(v,CAST.Bellamy.s,CAST.Bellamy.k,CAST.Bellamy.cap); poseDriver(v,false);
        stTalk([['Wren','Dark sedan, ahead of you on Queen. That\'s him. Stay two or three cars back.'],['Dev','I drive people for a living. Nobody ever looks at the driver.'],['Wren','Good. Be nobody.'],['Dev','What do you think he\'s got to hide?'],['Wren','A cottage in Muskoka, a boat, and a salary that buys neither.']],{wait:1.2}); },
      tick(X,dt){ const v=X.bel; if(!v||v.removed){ stFail('You lost him.'); return false; } const pp=playerPos(), d=hyp(v.pos.x-pp.x,v.pos.z-pp.z); X.go+=dt; if(!X.on&&(X.go>3.5||d<45)){ X.on=1; stPath(v,REC_PATH,12.5); dressDriver(v,CAST.Bellamy.s,CAST.Bellamy.k,CAST.Bellamy.cap); }
        if(v.hp<840){ stFail('He knows you\'re there.'); return false; }
        X.sus=clamp(X.sus+(d<13?.24:d<20?.1:-.06)*dt,0,1); X.lost=d>125?X.lost+dt:Math.max(0,X.lost-dt); X.st=d<20?'Too close. Back off.':d>95?'You\'re losing him. Catch up.':'Follow Bellamy. Not too close.';
        ST.bar={l:'Suspicion',v:X.sus,t:Math.round(d)+' m',c:'#42d66b',bad:.65,inv:true}; if(X.sus>=1){ stFail('He made you.'); return false; } if(X.lost>7){ stFail('You lost him.'); return false; }
        return (X.on&&v.path&&!v.path.length&&hyp(v.pos.x-396,v.pos.z+176)<26)||ST.t>170; },
      off(X){ ST.bar=null; if(X.bel) X.bel.path=null; }},
    stThen((X,next)=>{ fadeThen(()=>{ if(P.car) exitCar(true); for(const v of ST.cars.splice(0)) stDrop(v); recSet(X); stStage({Dev:[436,-67,-3.03]});
        cutscene([
          {d:4.4,from:[440,12,-92],to:[437,7,-102],look:[430,1.2,-120],fov:46,who:'Wren',text:'The Don Valley. Of course. Nobody comes to the Don Valley on purpose.'},
          {d:4,from:[437.9,1.9,-64],to:[437.5,1.85,-64.6],look:()=>[P.x,1.5,P.z],fov:42,who:'Dev',text:'Three of them. I\'m on the hill. How does this camera work?'},
          {d:3.6,from:[436.4,2.1,-70],to:[436.2,2,-70.6],look:[430,1.4,-120],fov:24,who:'Wren',text:'Look through it. Zoom in. Press the button. You have a phone, Dev.'}
        ],()=>{ camA=P.h; next(); }); },1.4); }),
    {o:X=>`Photograph all three: ${(X.subs||[]).filter(s=>s.got).length} of 3`,cp:()=>({x:436,z:-67,h:-3.03}),calm:true,b:['Faces','Aim to look through the camera, zoom in, then press your attack button to take the picture.'],
      on(X){ if(!stN('Bellamy')) recSet(X); stCamGive(); X.dn=0; X.subs=[
          {nm:'Staff Sgt. Bellamy',k:'Bellamy',on(){ stSay('Wren','That\'s him. Hi, Bellamy.'); }},{nm:'Preston Gage',k:'Gage',on(){ stSay('Wren','That\'s Preston Gage. He sells condos. Why is a condo guy standing in a valley with a cop?'); }},{nm:'the woman',k:'Connie',on(){ stTalk([['Wren','Who\'s she? I can\'t see her face.'],['Dev','White hair. Nice coat. She looks like somebody\'s aunt.']],{wait:.2}); }}].map(s=>{ const n=stN(s.k); return Object.assign(s,{x:n.x,z:n.z,y:1.45,got:false}); }); },
      subj:X=>X.subs,tick(X,dt){ if(hyp(P.x-VLY.x,P.z-VLY.z)<27){ stFail('They saw you coming.'); return false; } if(P.weapon!=='cam'&&P.mode==='foot') stCamGive(); if(X.subs&&X.subs.every(s=>s.got)){ X.dn+=dt; return X.dn>3.4; } return false; },
      off(){ stCamBack(); },mm(c,k,dot,X){ for(const s of X.subs||[]) if(!s.got) dot(s.x,s.z,'#ffc23d'); }},
    stThen((X,next)=>{ P.aiming=false; P.scoped=false; if(!stN('Bellamy')) recSet(X); const b=stN('Bellamy'), g=stN('Gage'), c=stN('Connie'); cutscene([
        {d:3.4,from:[427.1,1.8,-118.6],to:[427.3,1.75,-119],look:()=>[b.x,1.6,b.z],fov:40,who:'Bellamy',text:'Hold on. Something on the hill just winked at me.',start(){ b.h=Math.atan2(436-b.x,-67-b.z); b.g.rotation.y=b.h; }},
        {d:3.2,from:[426,1.8,-114.6],to:[426.4,1.75,-115],look:()=>[c.x,1.5,c.z],fov:38,who:'Unknown',text:'Then go and see to it, Walter. That\'s what I pay for.'},
        {d:2.6,from:[437.6,1.8,-64],to:[437.6,1.8,-64.4],look:()=>[P.x,1.5,P.z],fov:40,who:'Dev',text:'Wren? They winked back.'}
      ],()=>{ camA=P.h; for(const n of [b,g,c]) smHide(n); next(); }); }),
    {o:X=>stHuntTxt(X.L||[]),cp:()=>({x:433,z:-65,h:0}),calm:true,b:['They saw the lens','Get to the car and lose them.','red'],ride:X=>X.car,
      on(X){ if(melee(P.weapon)) stArm('pistol',60); X.car=stCar('hatch','#7a828c',{x:429.5,z:-66,h:0},{hp:320}); X.car.tune=1.25; X.L=stHunt(2); stTalk([['Wren','Dev, get OUT of there. Those photos are worth more than the car.'],['Dev','What about me?'],['Wren','You\'re carrying the photos!']],{wait:1.5}); },
      tick(X){ return stHuntLeft(X.L)===0&&ST.t>2; }},
    {o:'Send the photos to Wren',on(){ stRing('wren',[['Wren','I\'ve got them. A cop, a developer, and a woman with no face.'],['Dev','One protects, one builds. What does she do?'],['Wren','She collects. I think she collects all of it.'],['Wren','Dev... be careful who you tell. Even family.']]); },tick(){ return ST.t>3; }}
  ],
  end:'A cop, a condo king and a woman with no face.',
  won(first){ if(!first) return; smLater(10,()=>smMail({from:'CP6 News · Accounts',subject:'Invoice: 3 photographs',body:'Hi Dev,\n\nPlease find payment attached for three (3) photographs, "valley, people standing around".\n\nWe have filed your expense claim for "one hatchback, slightly shot".\n\nAccounts'})); newsPush('Gage: Relief Line towers "96% sold"','Developer Preston Gage says buyers are "excited to live above a subway station that is opening soon".','Business'); }});
