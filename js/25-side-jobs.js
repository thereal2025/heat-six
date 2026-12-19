// Heat Six · Side jobs you can play again and again: Hopper shifts (Hopper), Thursday League (Goose),
// The Hot List (Mari) and Loose Change (Rook). Also who picks up when you call, and what happens at Becky's.
// They are all on your phone under Jobs. A side job pays in full every time.

// start a side job from wherever you are standing (or driving)
function sideGo(m){ if(WA.stars){ toast('Lose the heat first.','red'); return; } if(ONL.on||storyBusy()||!smAlive()||P.zone||P.fly||P.wet||(P.car&&P.car.s.custom)){ toast('Get back to the street first.',''); return; }
  const c=P.car; m.at={x:P.x,z:P.z,h:P.h}; if(c){ m.at.x=c.pos.x; m.at.z=c.pos.z; m.at.h=c.h; } stStart(m); if(c&&stOK(c)&&!P.car&&ST.m===m) enterNow(c,true); }
// the curb: cNS on a north-south street at x0 (side 1 = east side, heading north), cEW on an east-west street at z0 (side 1 = south side, heading east)
const cNS=(x0,z,sd)=>({x:x0+sd*4.8,z,px:x0+sd*10.4,pz:z}), cEW=(z0,x,sd)=>({x,z:z0+sd*4.8,px:x,pz:z0+sd*10.4});

// ================= Hopper shift =================
Object.assign(CAST,{
  Priya:{s:'#3aa6a0',p:'#3aa6a0',k:'#8d5524',hair:['#15110e','long'],v:{voice:'female',pitch:1.08,rate:.94}},
  Marco:{s:'#16181d',p:'#16181d',k:'#e0ac69',hair:['#15110e','short'],tie:'#f4f4f4',v:{voice:'male',pitch:1.12,rate:1.2}},
  Brenda:{s:'#d2477f',p:'#2b2b33',k:'#ffdbac',hair:['#c9a96a','bob'],shades:true,v:{voice:'female',pitch:1,rate:1.08}},
  Gus:{s:'#5a4a36',p:'#31415f',k:'#f1c27d',cap:'#7a1f24',beard:'#8a8580',v:{voice:'male',pitch:.8,rate:1.04}},
  Zara:{s:'#14b8a6',p:'#101114',k:'#c68642',hair:['#e23f8a','long'],glasses:true,v:{voice:'female',pitch:1.25,rate:1.2}},
  Walt:{s:'#7a7466',p:'#3a3d46',k:'#f1c27d',hair:['#efeae2','short'],glasses:true,v:{voice:'male',pitch:.74,rate:.88}},
  Colette:{s:'#1f4e8c',p:'#f2f2f2',k:'#ffdbac',hair:['#5a3a22','bun'],scarf:'#c8102e',v:{voice:'female',pitch:1.14,rate:1.06}},
  Digger:{s:'#ff7a1a',p:'#31415f',k:'#c68642',cap:'#ffd43b',vest:true,v:{voice:'male',pitch:.72,rate:.98}},
  Rose:{s:'#c8102e',p:'#2b2b33',k:'#8d5524',hair:['#d9d4cc','bun'],glasses:true,v:{voice:'female',pitch:.92,rate:.9}},
  Kev:{s:'#2b2b2b',p:'#31415f',k:'#ffdbac',hair:['#5a3a22','long'],beard:'#5a3a22',v:{voice:'male',pitch:1.05,rate:1.18}}
});
for(const k of ['Priya','Marco','Brenda','Gus','Zara','Walt','Colette','Digger','Rose','Kev']) VOICES[k]=CAST[k].v;

// kind: soft (hates bumps and speeding) · rush (T seconds) · wild (wants speed) · hot (the police want your rider) · tail (follow that car)
const FARES=[
  {id:'priya',key:'Priya',nm:'Priya',where:'outside the hospital on University',a:cNS(-160,-128,1),b:cNS(-480,-206,-1),to:'Drive Priya home to Dufferin. She\'s asleep. Gently.',note:'Priya. Note for driver: "Nineteen hour shift. Please do not talk."',kind:'soft',
    say:[['Priya','Hi. Nineteen hours. If I fall asleep, I\'m not dead. I\'d know.'],['Dev','Got it. No talking.'],['Priya','You\'re already better than the last... zzz.'],['Dev','...'],['Dev','Nobody brake. Nobody in this city brake.']],rev:['Woke up at home. Best sleep of my year.','I dreamed I was in a dryer.']},
  {id:'walt',key:'Walt',nm:'Walt',where:'on Broadview',a:cNS(480,-190,-1),b:cEW(-80,40,-1),to:'Take Walt to the house he grew up in, on Dundas',note:'Walt. Going to: "the old house".',kind:'soft',
    say:[['Walt','I was born on Dundas. 1941. Red door. I want to see it once more.'],['Dev','You been back since?'],['Walt','Not since my brother sold it. Eleven thousand dollars. We thought he\'d robbed the buyer.'],['Dev','Walt... I think it might be a condo now.'],['Walt','Everything is a condo now, son. I just want to stand where the door was.'],['Dev','Take as long as you want. I\'ll stop the meter.']],rev:['He waited with me. Nobody waits any more.','Got there. My hat didn\'t.']},
  {id:'digger',key:'Digger',nm:'Digger',where:'at the end of his shift on King',a:cEW(80,200,1),b:cNS(-400,-40,1),to:'Drive Digger home to Ossington',note:'Digger. Note for driver: "I\'m a bit muddy."',
    say:[['Digger','Sorry about the seat. It\'s clay. It\'s from the 1200s or something.'],['Dev','You work on the subway?'],['Digger','Eleven years. I\'ve dug the same hole four times. They fill it in so we can open it again.'],['Dev','Who does?'],['Digger','Nobody knows! The cheques clear. My son thinks I\'m a pirate.'],['Dev','Is it a good hole?'],['Digger','It\'s a BEAUTIFUL hole.']],rev:['Didn\'t mention the mud once. A gentleman.','Hit a pothole. I dig holes. I took it personally.']},
  {id:'colette',key:'Colette',nm:'Colette',where:'at the train station on Front',a:cEW(160,-30,-1),b:cEW(-320,-40,1),to:'Take Colette to Yorkville',note:'Colette. Visiting from Montréal.',
    say:[['Colette','Bonjour! So this is Toronto. It is very... finished early.'],['Dev','It\'s nine o\'clock.'],['Colette','Yes. Where is everyone?'],['Dev','In traffic, mostly.'],['Colette','In Montréal we have potholes with more nightlife.'],['Dev','Give it a chance. We have a raccoon who takes the streetcar.'],['Colette','...Okay. That is actually very good.']],rev:['The raccoon is real. Cinq étoiles.','Drives like home. This is not a compliment.']},
  {id:'mom',key:'Mom',nm:'Becky O.',where:'outside Becky\'s Variety',a:cNS(-320,-118,1),b:cNS(-80,-130,-1),to:'Take your mother to Wren\'s studio on Bay. She has soup.',note:'Becky O. Note for driver: "Sit up straight."',kind:'soft',need:'becky',
    say:[['Mom','So this is the car.'],['Dev','Mom, you could have just called me.'],['Mom','I wanted to leave a review.'],['Mom','Why is there a hole in this door?'],['Dev','It came like that.'],['Mom','It is the shape of a bullet, Dev.'],['Dev','It came like that!'],['Mom','Your sister doesn\'t eat. You don\'t sit up. I made soup. Slow DOWN, there\'s soup.']],rev:['Very handsome. Needs a haircut.','He spilled my soup. He knows what he did.']},
  {id:'marco',key:'Marco',nm:'Marco',where:'on Bloor, running',a:cEW(-320,-200,1),b:cNS(80,-126,1),to:'Get the groom to the church',note:'Marco. Note for driver: "PLEASE HURRY I AM THE GROOM"',kind:'rush',T:52,late:'The organist has started "Here Comes the Bride" for the fourth time. She\'s gone.',
    say:[['Marco','Church and Dundas! I\'m getting married! Twelve minutes ago!'],['Dev','What happened?'],['Marco','I was waiting for the subway!'],['Dev','Which line?'],['Marco','The RELIEF LINE! There was a SIGN! It said OPENING SOON!'],['Dev','Oh, man.'],['Marco','I waited an HOUR!']],rev:['I\'M MARRIED. FIVE STARS. COME TO THE BUFFET.','I\'m married. My suit has airbag on it.']},
  {id:'zara',key:'Zara',nm:'Zara',where:'live on camera on Spadina',a:cNS(-240,20,1),b:cNS(480,-120,1),to:'Give Zara\'s livestream a show: drive FAST',note:'Zara. Note for driver: "ur gonna be famous"',kind:'wild',
    say:[['Zara','What is UP chat, I\'m in a Hopper with the BAG GUY! Say hi, Bag Guy!'],['Dev','Hi, chat.'],['Zara','Chat says you drive like a grandpa. Chat wants SPEED.'],['Dev','I have a rating to think about.'],['Zara','I AM the rating! Four thousand people! GO GO GO!'],['Zara','They\'re sending little skateboards! I don\'t know what it means but it\'s MONEY!']],rev:['CLIPPED IT. HE IS HIM.','mid. chat fell asleep.']},
  {id:'gus',key:'Gus',nm:'Gus',where:'behind a doughnut shop on Wellesley',a:cEW(-240,100,-1),b:cNS(-320,-366,-1),to:'Get Gus home. Lose the police first.',note:'Gus. Note for driver: "engine running pls"',kind:'hot',stars:2,
    say:[['Gus','Go. Go go go. Normal go. Not fast go. Okay, fast go!'],['Dev','What did you do?'],['Gus','I took a box of fifty. Assorted.'],['Dev','You robbed a doughnut shop?'],['Gus','They said they were out of honey dip! I could SEE the honey dip!'],['Dev','They sent two cars for doughnuts?'],['Gus','It\'s Toronto! They sent EVERYBODY for doughnuts!']],rev:['Discreet. Took a sour cream glazed and asked no questions.','We made it. The doughnuts didn\'t.']},
  {id:'brenda',key:'Brenda',nm:'Brenda',where:'in big sunglasses on Queen',a:cEW(0,-214,1),b:null,to:'Follow that car',note:'Brenda. Going to: "wherever HE goes".',kind:'tail',
    say:[['Brenda','See the red car? That\'s my husband. He says he\'s at "bowling". Follow him.'],['Dev','How far back do you want me?'],['Brenda','Close enough to see. Not so close he sees ME.'],['Dev','You know you\'re wearing sunglasses at... okay.'],['Brenda','Nineteen years, and he has never once owned a ball. Who bowls without a BALL, Dev?'],['Dev','They rent them.'],['Brenda','Don\'t you take his side.']],rev:['He was learning to DANCE. For our anniversary. I cried in a Hopper.','He saw us. He thinks I bowl now.']},
  {id:'rose',key:'Rose',nm:'Miss Rose',where:'outside Patty King on Eglinton West',a:cEW(-640,-372,-1),b:cEW(240,760,-1),to:'Drive Miss Rose to her sister\'s in the Beaches. Gently: there are patties on board.',note:'Miss Rose. Note for driver: "Carrying patties. Drive accordingly."',kind:'soft',
    say:[['Rose','Good afternoon, young man. Mind the box, those patties are for my sister.'],['Dev','Where are we headed?'],['Rose','The Beaches. She moved there in 1979 and she has not stopped talking about the lake since.'],['Dev','It\'s a nice lake.'],['Rose','It\'s the same lake! We have it on Eglinton too. You just have to drive to it.'],['Rose','Gentle on the corners. If those patties slide, there will be words.']],rev:['The patties arrived warm. My sister cried. Five stars.','All the patties ended up on one side of the box. Like a landslide.']},
  {id:'kev',key:'Kev',nm:'Kev',where:'outside a vintage shop in Leslieville',a:cEW(0,770,1),b:cEW(-480,-694,1),to:'Get Kev to the Junction before the record shop closes',note:'Kev. Note for driver: "life or death (record store)"',kind:'rush',T:190,late:'The record shop closed. Kev is sitting on the curb holding a tote bag and nothing else.',
    say:[['Kev','The Junction. As fast as legally possible, and then a bit faster.'],['Dev','What\'s the rush?'],['Kev','There\'s a record shop up there with the only copy of my band\'s album. They close in two minutes.'],['Dev','You don\'t have a copy of your own album?'],['Kev','We pressed ONE! It was expensive! My drummer sold it for gas money!'],['Dev','How much do they want for it?'],['Kev','Four dollars. FOUR DOLLARS, Dev. It\'s a double album.']],rev:['Got the record. It\'s terrible. Five stars.','Made it. Left my stomach somewhere on the Gardiner.']}
];
const fareDist=F=>F.b?hyp(F.a.x-F.b.x,F.a.z-F.b.z):520;
const farePay=(F,r)=>Math.round((260+fareDist(F)*1.15)*(F.kind==='hot'||F.kind==='tail'?1.7:F.kind==='rush'||F.kind==='wild'?1.45:1)*(r/5)*(r>4.6?1.3:1)/10)*10;
function fareDone(X,F){ if(ST.failing||ST.ko||!ST.m) return; const p=farePay(F,X.r); X.pay=(X.pay||0)+p; X.sum=(X.sum||0)+X.r; X.n=(X.n||0)+1; toast(`Fare: ${money(p)}${X.r>4.6?' with a tip':''}`,'gold'); }
function fareSteps(F,k,n){ const key=F.key, s={cp:true,b:[`Ride ${k} of ${n}`,F.note]}; const L=[hopPick({key,nm:F.nm,where:F.where,x:F.a.x,z:F.a.z,px:F.a.px,pz:F.a.pz,s})]; let D;
  if(F.kind==='tail'){ D={o:F.to,mk:false,tg:X=>X.fc&&X.fc.pos,veh:()=>devCar,vehNm:'your car',
      on(X){ X.fc=stCar('sports','#c8102e',{x:-186,z:4,h:Math.PI/2},{clear:9}); stPath(X.fc,[[0,4],[4,-160],[160,-156],[164,-320],[300,-316]],13.5); X.far=0; X.near=0; stTalk(F.say,{car:true,wait:1}); },
      tick(X,dt){ const v=X.fc; if(!v||v.removed||v.wrecked||v.exploded||v.deadDriver){ stFail('You were supposed to FOLLOW him.'); return false; } if(hopRide(X,dt,F.nm)) return false;
        const q=devCar.pos, d=hyp(q.x-v.pos.x,q.z-v.pos.z); X.far=d>95?X.far+dt:0; if(X.far>5){ stFail('You lost him. He\'s probably bowling.'); return false; } if(d<13){ X.r-=dt*.16; X.near+=dt; if(X.near>3.5){ X.near=-6; stSay('Brenda',pick(['Back off! He\'s looking in the mirror!','Too close! Do you want to get in his trunk?'])); } }
        ST.bar={l:d<13?'Too close!':d>70?'Losing him!':`Following · ${X.r.toFixed(1)} ★`,v:clamp(1-(d-10)/85,0,1),t:Math.round(d)+' m',c:'#14b8a6',bad:.25}; return !v.path.length&&hyp(v.goal.x-v.pos.x,v.goal.z-v.pos.z)<20&&d<70; },
      off(X){ ST.bar=null; const v=X.fc; if(v&&!v.removed&&!ST.failing&&!ST.ko&&ST.m){ v.ai='none'; v.vx*=.2; v.vz*=.2; } if(ST.failing||ST.ko||!ST.m) return; ST.talk.length=0; const n=ST.cast.find(q=>q.key===key); if(n&&n.seat){ stUnseat(n,true); stWalk(n,n.x+12,n.z-8,3.4,q=>smHide(q)); } toast(`Brenda: ${X.r>4.6?'5.0':X.r.toFixed(1)} ★  "${X.r>4?F.rev[0]:F.rev[1]}"`,'green'); chime(); stSay('Brenda','That\'s a... dance studio. Gerald, you IDIOT. You beautiful idiot.',3.6); fareDone(X,F); if(v&&!v.removed) smLater(9,()=>stDrop(v)); }}; }
  else { const o={key,nm:F.nm,o:F.to,x:F.b.x,z:F.b.z,tx:F.b.px,tz:F.b.pz,soft:F.kind==='soft',T:F.T,late:F.late,say:F.say,rev:F.rev}; D=hopDrop(o); const off0=D.off;
    if(F.kind==='wild'){ const on0=D.on; D.on=X=>{ on0(X); X.r=4; X.slow=0; }; D.tick=(X,dt)=>{ const sp=hyp(devCar.vx,devCar.vz); X.r+=dt*(sp>22?.11:sp<11?-.085:-.01); X.slow=sp<11?X.slow+dt:0; if(X.slow>5){ X.slow=-8; stSay('Zara',pick(['Chat is typing "Z". Just Z. Over and over.','Somebody asked if the video froze, Dev!','We just lost three hundred people!'])); } if(hopRide(X,dt,'Chat')) return false; return inMk(o.x,o.z,6,true); }; }
    if(F.kind==='hot'){ const on0=D.on; D.clear=true; D.on=X=>{ on0(X); addStars(F.stars,'Getaway driver',1,F.stars); }; D.tick=(X,dt)=>{ if(hopRide(X,dt,F.nm)) return false; return !WA.stars&&inMk(o.x,o.z,6,true); }; }
    D.off=X=>{ off0(X); fareDone(X,F); }; }
  L.push(D); return L; }
mission_({id:'shift',name:'Hopper Shift',who:'hop',side:true,need:['stars'],reward:X=>Math.round((X.pay||0)/10)*10,at:{x:270,z:149.6,h:0},pay:3500,
  desc:'Go online and drive four riders. Good rides pay more. Some of them are normal.',tell:()=>smTxt('hop','Hi DEV! You can now go online any time: open Jobs and tap Hopper Shift. Remember: every rider is a person! Most of them.'),
  go(){ sideGo(this); },
  steps(X){ const ok=FARES.filter(F=>!F.need||STORY.ids[F.need]), mix=L=>{ for(let k=L.length-1;k>0;k--){ const q=Math.random()*(k+1)|0, t=L[k]; L[k]=L[q]; L[q]=t; } return L; }, last=STORY.f.lastF||'', fresh=L=>[...L.filter(F=>!last.includes(F.id)),...L.filter(F=>last.includes(F.id))];
    const calm=fresh(mix(ok.filter(F=>!F.kind||F.kind==='soft'))), wild=fresh(mix(ok.filter(F=>F.kind&&F.kind!=='soft'))), L=[calm[0],wild[0],calm[1],wild[1]]; STORY.f.lastF=L.map(F=>F.id).join(',');
    return [{o:'Get in your car',tg:()=>devCar.pos,mk:false,cp:true,on(){ if(P.car===devCar){ repair(devCar); return; } const v=devCar, px=P.x, pz=P.z; if(!stOK(v)||hyp(v.pos.x-px,v.pos.z-pz)>35){ stDevCar(v.pos.x,v.pos.z,v.h); if(placeOnRoad(v,px,pz,7,70,true)){ v.driver=false; v.ai='none'; v.vx=v.vz=0; v.mesh.rotation.set(0,v.h,0); } toast('Your car is nearby','gold'); } else repair(v); },tick:()=>P.car===devCar},...L.flatMap((F,k)=>fareSteps(F,k+1,4))]; },
  end:X=>`Four rides. Average rating: ${((X.sum||0)/(X.n||1)).toFixed(1)} ★`,
  won(){ STORY.f.rides=(STORY.f.rides||0)+4; const n=STORY.f.rides; if(n===4) smLater(5,()=>smTxt('hop','Great shift, DEV! You have earned a badge: "Mostly On Time".')); else if(n===12) smLater(5,()=>smTxt('hop','12 rides! You have earned a badge: "Not Currently On Fire".')); else if(n===24) smLater(5,()=>{ smTxt('hop','24 rides! You are now a HOPPER LEGEND. Your reward is this message, and $5,000. We were told to add the $5,000.'); P.cash+=5000; }); }});

// ================= Goose's Thursday League =================
// Double or done: every round the purse grows, and you can walk away with it. Get knocked out and you lose half.
const LGP=[1000,2500,5000,9000,15000];
mission_({id:'league',name:'Thursday League',who:'goose',side:true,need:['brawl'],at:{x:-368,z:-26,h:Math.PI},reward:X=>X.pot||0,pay:15000,
  desc:'Ball hockey rules at Trinity Bellwoods: no ball, no rules. Five rounds. Take the purse or play one more.',tell:()=>smTxt('goose','Hi Dev its Goose. Thursday League is on again. There\'s a purse. Bring your stick. (It\'s in Jobs on your phone.)'),
  intro(done){ if(!ST.first){ done(); return; } stStage({Dev:[-369.4,-27],Goose:[-366.8,-26.6]}); stScene(['Goose','Dev'],[
      ['Goose','So the fellas liked it so much last time, they made it a league.'],
      ['Dev','They liked getting beat up?'],
      ['Goose','It\'s the most anyone\'s talked to each other in years. Everybody chips in for the purse. Win a round, you can take it home.',{shot:'close'}],
      ['Dev','And if I don\'t take it home?'],
      ['Goose','Then there\'s another round, and it\'s bigger. So\'s the other team.']
    ],done); },
  steps:X=>[
    {o:()=>`Round ${(ST.x.rd||0)+1}: ${stBwLeft()} standing`,cp:()=>({x:-368,z:-36,h:Math.PI}),calm:true,noGuns:'You pulled a gun in a ball hockey league. They have a group chat about you now.',
      on(X,r){ X.rd=X.rd||0; X.ask=0; X.nx=1.4; if(r){ if(X.pot){ X.pot=Math.round(X.pot/2/50)*50; toast(`Goose got you up. The purse is down to ${money(X.pot)}`,'red'); } }
        for(const b of [...ST.bw]) smHide(b); ST.bw.length=0; stCast('Goose',-365,-38,Math.PI,{mode:'brawl'}); P.owned.stick=true; setWeapon('stick'); P.hp=Math.min(100,P.hp+50); const k=X.rd; brawlWave([4,6,7,5,8][k],[105,112,122,125,135][k],0);
        if(k>2) stBrawler('Tiny',TBW.x,TBW.z-8,k>3?520:400,{dmg:13,out:'Tiny is down'}); for(const b of ST.bw){ b.stun=.6; b.cd=rnd(.5,1.5); } banner('Round '+(k+1),['Drop the gloves.','They brought cousins.','They brought the other team.','Tiny\'s here. He brought oranges.','Everybody. Both benches. The Zamboni driver.'][k],'gold');
        stSay('Goose',['Evening, boys! Same as last week!','Nice and clean, fellas! Or don\'t!','That\'s a lot of cousins, Dev!','Hi Tiny! How\'s the hip? Your mom\'s, I mean!','I\'ve never been so happy in my life!'][k]); },
      tick(X,dt){ if(stBwLeft()) return false; X.nx-=dt; if(X.nx>0||X.ask) return false; X.ask=1; const k=X.rd, p=LGP[k]; X.pot=p; if(k===4){ STORY.f.champ=1; return true; }
        stChoose('Round '+(k+1)+' is yours','The purse is '+money(p)+'. Get knocked out from here and you lose half of it.',[{label:'Take the money',sub:'Shake hands. Go home. Ice something.',right:money(p),fn(){ stGo(1); }},{label:'One more round',sub:['Six of them this time.','Seven of them.','Five, and Tiny.','All of them.'][k],right:money(LGP[k+1]),fn(){ X.rd++; stGo(0); }}]); return false; },
      always(){ const T=ST.bw.find(b=>b.key==='Tiny'); ST.bar=T&&T.hp>0?{l:'Tiny',v:T.hp/T.hp0,c:'#c8102e',bad:0}:null; },off(){ ST.bar=null; }}
  ],
  end:X=>X.rd>=4?'League champion. The trophy is a toaster.':'Good scrap, boys.',won(first,X){ if(X.rd>=4&&!STORY.f.toast){ STORY.f.toast=1; smLater(6,()=>smTxt('goose','Champ! The trophy is a toaster. Its a good toaster. Tiny says his mom is proud of you.')); } }});

// ================= Mari's Hot List =================
// One car at a time, to order. How you get it changes: it has an alarm, it has guards, or it has somebody driving it.
const HLC=[
  {t:'sports',c:'#e3b23c',nm:'a yellow sports car',p:6500,say:'yellow. fast. the owner calls it "the banana". save it from him'},
  {t:'muscle',c:'#1f1f24',nm:'a black muscle car',p:5500,say:'black muscle car, the engine is basically a war crime. i need it'},
  {t:'suv',c:'#f2f2f2',nm:'a white SUV',p:4000,say:'white SUV. boring. but the buyer has 4 kids and a lot of cash'},
  {t:'super',c:'#b8432e',nm:'an orange supercar',p:12000,say:'ok dont panic. its a SUPERCAR. orange. if you scratch it i will know in my bones'},
  {t:'van',c:'#3e6b4a',nm:'a green van',p:3500,say:'green van. dont ask. its for a wedding. really. its for a wedding'},
  {t:'offroad',c:'#5b4b8a',nm:'a purple off-roader',p:5000,say:'purple off-roader, never seen dirt in its life. rescue it'},
  {t:'sports',c:'#7a1f24',nm:'a dark red sports car',p:6500,say:'dark red sports car. belongs to a condo guy. need i say more'}];
const HLS=[cNS(-80,-190,-1),cNS(-240,-260,1),cEW(-320,40,-1),cNS(-480,-120,1),cEW(0,-440,1),cNS(480,-200,1),cEW(-160,-360,-1),cNS(160,-280,-1),cEW(-240,-120,1),
  cEW(-480,-700,-1),cNS(-640,-200,1),cEW(-640,40,1),cEW(-320,700,1),cEW(160,760,1),cNS(560,-120,-1)]; // the last six: the Junction, Roncesvalles, Yonge and Eglinton, the Danforth, the Beaches, Little India
mission_({id:'hot',name:'The Hot List',who:'mari',side:true,need:['wagon'],at:{x:361,z:149.7,h:Math.PI/2},reward:X=>Math.round((X.p||0)*(.4+.6*clamp(X.cond==null?1:X.cond,0,1))/50)*50,pay:12000,
  desc:'Mari has buyers. Steal the car she wants and bring it back without a scratch. A new car every time.',tell:()=>smTxt('mari','hey so i have a LIST. cars people want. you steal, i sell, we split. its in Jobs when you feel like it'),
  go(){ sideGo(this); },
  steps(X){ const li=STORY.f.hl||0; let a=li%HLC.length, C=HLC[a], S=null; const pp=playerPos(), far=HLS.filter(s=>hyp(s.x-pp.x,s.z-pp.z)>140); S=pick(far); STORY.f.hl=li+1; const kind=['alarm','guard','drive'][li%3], h=Math.abs(S.px-S.x)>1?(S.px>S.x?Math.PI:0):(S.pz>S.z?Math.PI/2:-Math.PI/2); X.p=C.p; X.kn=kind; smTxt('mari',C.say);
    const set=()=>{ const v=X.v=stCar(C.t,C.c,{x:S.x,z:S.z,h},{clear:7}); if(kind==='guard') for(const [dx,dz] of [[4,4],[-4,4],[4,-5],[-4,-5]]) stG(S.x+(S.px-S.x)*.8+dx*.6,S.z+(S.pz-S.z)*.8+dz*.6,0,{r:24,hp:70}); X.go=0; };
    return [
    {o:()=>P.car&&P.car===X.v?'':kind==='guard'&&gLeft(ST.gs)?`Steal ${C.nm}. Guards: ${gLeft(ST.gs)}`:kind==='drive'&&X.go?`Stop ${C.nm} and take it`:`Find ${C.nm}`,tg:()=>X.v&&X.v.pos,r:3,mk:false,cp:true,calm:kind==='guard',ride:'hatch',b:['The Hot List',{alarm:'It has an alarm. A loud one.',guard:'The owner hired security.',drive:'Somebody is driving it. Politely disagree.'}[kind]],
      on(){ set(); if(melee(P.weapon)&&kind!=='alarm') stArm('pistol',48); },
      tick(x,dt){ const v=X.v; if(!stOK(v)){ stFail('That car is finished. So is the sale.'); return false; } if(P.car===v){ if(kind!=='guard') addStars(2,kind==='alarm'?'Car alarm':'Carjacking',1,2); else x.L=stHunt(2); return true; }
        if(kind==='drive'&&!X.go&&hyp(v.pos.x-playerPos().x,v.pos.z-playerPos().z)<90){ X.go=1; v.busy=false; v.driver=true; v.deadDriver=false; v.role='traffic'; dressFor(v); snapRoad(v); v.busy=true; } return false; },mm(c,k,dot){ gDots(c,k,ST.gs); if(X.v) dot(X.v.pos.x,X.v.pos.z,'#ffc23d'); }},
    {o:'Bring the car to Mari. No scratches.',tg:{x:361,z:156},r:6,veh:()=>X.v,vehNm:'the car',vehWhy:'It\'s a cube now.',clear:true,cp:true,ride:()=>{ X.v=stCar(C.t,C.c,ST.cpP); return X.v; },
      on(x,r){ X.h0=X.v?X.v.hp:100; if(X.h0<X.v.s.hp*.5) X.h0=X.v.s.hp*.5; stTalk([['Mari',pick(['Is it okay? Is it scared? Talk to it.','You have it? Don\'t tell me how fast. Okay, tell me how fast.','Radio stays where it is. The radio is part of the car\'s PERSONALITY.'])]],{wait:1.6}); if(r&&kind!=='guard') addStars(2,'Stolen car',1,2); },
      tick(x){ const v=X.v; if(x.L&&x.L.length) stHuntLeft(x.L); x.cond=clamp((v.hp-X.h0*.3)/(X.h0*.7),0,1); ST.bar={l:'Condition',v:x.cond,t:Math.round(x.cond*100)+'%',c:'#e2492f'}; return inMk(361,156,6,true)&&!WA.stars; },off(){ ST.bar=null; ST.crew=false; }}]; },
  end:X=>X.cond>.95?'Not a scratch. Mari hugged it.':X.cond>.6?'A few dents. Mari made a noise.':'Mari is looking at it and not talking.',
  won(f,X){ const v=X.v; if(v&&P.car===v) exitCar(true); if(v&&!v.removed) fadeThen(()=>{ if(!v.removed&&P.car!==v){ v.busy=false; removeVehicle(v); } },.7); const n=STORY.f.hl||0; if(n===7) smLater(5,()=>smTxt('mari','thats the whole list. i printed a new list. its the same list. people want what they want')); }});

// ================= Rook's Loose Change =================
// An armoured truck on its rounds. Stop it, crack it, and decide how long to stand there.
const LCR=[{from:{x:-76,z:-250,h:Math.PI},path:[[-76,-160],[-160,-156],[-164,0],[-320,-4]]},{from:{x:150,z:-316,h:Math.PI/2},path:[[240,-316],[236,-160],[236,0],[400,4],[476,80]]},{from:{x:564,z:-392,h:0},path:[[564,-4],[796,4]]},{from:{x:-716,z:-470,h:0},path:[[-716,-4],[-484,4]]},{from:{x:-396,z:-120,h:Math.PI},path:[[-396,-80],[-320,-76],[-240,-76],[-80,-76],[80,-76],[84,-240]]}];
const LCN=8, lcRear=v=>{ const fx=Math.sin(v.h), fz=Math.cos(v.h), b=v.s.L/2+.7; return {x:v.pos.x-fx*b,z:v.pos.z-fz*b,fx,fz}; };
mission_({id:'loose',name:'Loose Change',who:'rook',side:true,need:['rocket'],at:{x:-353.5,z:10.3,h:0},reward:X=>(X.bags||0)*1800,pay:14400,
  desc:'A small heist for a quiet day: stop an armoured truck and empty it. The longer you stay, the more you get, and the more police you meet.',tell:()=>smTxt('rook','There is an armoured truck. It is slow, rich and alone. I find this offensive. See Jobs on your phone.'),
  go(){ sideGo(this); },
  steps(X){ const R=pick(LCR), end=R.path[R.path.length-1], live=()=>X.v&&!X.v.removed, gone=()=>{ if(live()&&!X.v.exploded) return false; stFail('The truck is gone, and the cash with it.'); return true; };
    return [
    {o:()=>X.go?'Stop the truck: shoot the tires, ram it or block it':'Find the armoured truck',tg:()=>live()?X.v.pos:R.from,mk:false,cp:true,ride:'suv',b:['Loose Change','Rook has the route. It\'s written on a chess scoresheet.'],
      on(x,r){ X.v=stCar('armored','#e8e4d8',R.from,{clear:9}); X.go=0; X.still=0; x.bags=0; if(melee(P.weapon)) stArm('smg',200); if(!r) stTalk([['Rook','Two guards and a driver. They are paid by the hour, so they are not brave. But they are bored, which is worse.']],{wait:1.4}); },
      tick(x,dt){ const v=X.v; if(gone()) return false; const pp=playerPos(), d=hyp(v.pos.x-pp.x,v.pos.z-pp.z); if(!X.go&&d<120){ X.go=1; stPath(v,R.path,15); toast('It\'s moving. Stop it!','gold'); } if(!X.go) return false;
        if(!v.path.length&&hyp(v.pos.x-end[0],v.pos.z-end[1])<20){ stFail('The truck got to the bank. They\'re counting it now.'); return false; } X.still=hyp(v.vx,v.vz)<1&&d<35?X.still+dt:Math.max(0,X.still-dt*.5); ST.bar={l:'Truck',v:clamp((v.hp/v.s.hp-.5)/.5,0,1),c:'#c9a227',t:v.flats?v.flats+' flat'+(v.flats>1?'s':''):''}; return v.flats>=2||v.hp<=v.s.hp*.55||X.still>3; },
      off(){ ST.bar=null; }},
    {o:()=>`Take out the guards: ${gLeft(ST.gs)} left`,tg:()=>gLeft(ST.gs)<=2&&gNear(ST.gs)||(live()?X.v.pos:null),mk:false,on(){ const v=X.v; if(!live()) return; v.ai='none'; v.path=null; v.goal=null; v.driver=false; v.vx*=.3; v.vz*=.3; const lx=Math.cos(v.h), lz=-Math.sin(v.h), fx=Math.sin(v.h), fz=Math.cos(v.h); for(const [s,f] of [[-1,.3],[1,.3],[.2,-1]]) stG(v.pos.x+lx*s*(v.s.w/2+1.2)+fx*f*(v.s.L/2+1.5),v.pos.z+lz*s*(v.s.w/2+1.2)+fz*f*(v.s.L/2+1.5),v.h,{chase:true}); addStars(2,'Armoured truck robbery',1,2); },
      tick:()=>!gone()&&!gLeft(ST.gs),mm(c,k){ gDots(c,k,ST.gs); }},
    {o:()=>X.fuse>0?'Get back!':'Put Rook\'s charge on the back doors',r:1.2,foot:true,tg:()=>live()?lcRear(X.v):null,on(){ X.fuse=0; },
      use(){ if(X.fuse>0||!live()||P.mode!=='foot') return false; const q=lcRear(X.v); if(hyp(q.x-P.x,q.z-P.z)>2.4) return false; X.fuse=4; toast('Four seconds. Get back!','gold'); blip(880,.1,'square',.06); return true; },
      hint(){ if(X.fuse>0||!live()||P.mode!=='foot') return null; const q=lcRear(X.v); return hyp(q.x-P.x,q.z-P.z)<2.4?btnK('use')+' set the charge':null; },
      tick(x,dt){ if(gone()) return false; if(X.fuse>0){ const w=Math.ceil(X.fuse); X.fuse-=dt; if(Math.ceil(X.fuse)<w&&X.fuse>0) blip(980,.06,'square',.05); if(X.fuse<=0){ const q=lcRear(X.v); blast(q.x-q.fx*.6,1,q.z-q.fz*.6,4); return true; } } return false; }},
    {o:()=>`Grab the bags: ${X.bags||0} of ${LCN}. ${X.bags?'Walk away when you\'ve had enough':'Stand at the back doors'}`,mk:false,foot:false,tg:()=>live()?lcRear(X.v):null,on(x){ X.hold=0; x.bags=0; stSay('Rook','Eight bags. The police take about two bags to arrive. After that, it is a question of character.'); },
      tick(x,dt){ if(!live()) return x.bags>0; const q=lcRear(X.v), d=hyp(playerPos().x-q.x,playerPos().z-q.z); if(P.mode==='foot'&&d<2.6&&x.bags<LCN&&P.lock<=0){ X.hold+=dt; if(X.hold>2.4){ X.hold=0; x.bags++; stSfx('pickup'); toast(`Bag ${x.bags}: ${money(x.bags*1800)}`,'gold'); const w=x.bags===2?2:x.bags===4?3:x.bags===6?4:0; if(w) addStars(1,'Armoured truck robbery',1,w); } } else X.hold=Math.max(0,X.hold-dt);
        ST.bar=x.bags<LCN?{l:d<2.6?'Grabbing a bag':'Bags',v:d<2.6?X.hold/2.4:x.bags/LCN,t:money(x.bags*1800),c:'#42d66b',bad:0}:null; return x.bags>0&&(x.bags>=LCN||d>16); },off(){ ST.bar=null; }},
    {o:'Lose the cops',cp:true,ride:'sedan',on(x,r){ if(r) addStars(3,'Armoured truck robbery',1,3); },tick:()=>!WA.stars},
    {o:'Take the money to Rook\'s laundromat',tg:{x:-353.5,z:5},r:5,clear:true,tick:()=>!WA.stars&&inMk(-353.5,5,6,true)}]; },
  end:X=>X.bags>=LCN?'Every last bag. Rook is almost smiling.':`${X.bags} bag${X.bags>1?'s':''}, washed and folded.`,won(first){ if(first) smLater(6,()=>smTxt('rook','Adequate. The truck will be replaced on Monday. I will be bored by Tuesday.')); }});

// ================= who picks up =================
// the newest thing that's true is what they talk about
const talkOf=L=>{ for(const [c,t] of L) if(c) return t; return null; }, sI=k=>!!STORY.ids[k];
STCALL.goose=()=>talkOf([
  [STORY.f.end===1,[['Goose','Hi Dev. I\'m on the train. Our train.'],['Dev','Where are you going?'],['Goose','Nowhere. I just like it. I\'ve been round four times.']]],
  [STORY.f.end===2,[['Goose','Hi Dev. Mari says you drive for... for her, now.'],['Dev','It\'s complicated, Goose.'],['Goose','Okay. You\'re still invited Thursday. I just wanted you to know that.']]],
  [sI('relief'),[['Goose','I bought my mom a house, Dev. She said it\'s too big. I said so am I.']]],
  [sI('air'),[['Goose','Is it true you flew a plane under a bridge?'],['Dev','Only a little bit.'],['Goose','Holy doodle.']]],
  [sI('rocket'),[['Goose','I keep dreaming about the streetcar. It\'s a nice dream. There\'s snacks.'],['Dev','You did great, big guy.']]],
  [true,[['Goose','Hi Dev, it\'s Goose.'],['Dev','I know. I called you.'],['Goose','Right. Good. What can I break for you?'],['Dev','Nothing right now.'],['Goose','Okay. I\'ll be at the bar. Say hi to your mom.']]]]);
STCALL.mari=()=>talkOf([
  [STORY.f.end===1,[['Mari','You\'re talking to the official mechanic of a subway station.'],['Dev','That\'s not a job.'],['Mari','I have a hat, Dev. It\'s a job.']]],
  [sI('boom'),[['Mari','I\'m never touching those barrels again.'],['Dev','They\'re in a lake now.'],['Mari','GOOD. Let the fish blow up.']]],
  [sI('rocket'),[['Mari','I can still hear that streetcar\'s brakes. Beautiful. Like a whale falling down stairs.']]],
  [true,[['Mari','Mari\'s. If it\'s a warranty thing, we\'re closed forever.'],['Dev','It\'s Dev.'],['Mari','How\'s my engine?'],['Dev','It\'s my engine.'],['Mari','Sure it is, buddy.']]]]);
STCALL.rook=()=>talkOf([
  [STORY.f.end===1,[['Rook','Checkmate, Mr. Okafor.'],['Dev','We won, Rook. It\'s over.'],['Rook','Nothing is over. I have moved your pawn. Think about it.']]],
  [sI('relief'),[['Rook','I have bought a park bench with my name on it. I sit on the other one.']]],
  [sI('gambit'),[['Rook','Yes.'],['Dev','How\'d you know it was me?'],['Rook','Nobody else lets it ring. Patience. Good. Goodbye.']]],
  [true,[['Rook','You have the wrong number.'],['Dev','Rook, it\'s me.'],['Rook','I know. You still have the wrong number.']]]]);
STCALL.wren=()=>talkOf([
  [STORY.f.end===1,[['Wren','CP6, this is Wren Okafor. The award-winning Wren Okafor.'],['Dev','You won?'],['Wren','I\'m telling everyone I won. It hasn\'t happened yet.']]],
  [STORY.f.end===2,[['Wren','I can\'t talk to you, Dev.'],['Dev','I know.'],['Wren','Mom still sets your plate. I just thought you should know that.']]],
  [sI('soon'),[['Wren','Dev. I listened to Dad\'s tape again.'],['Dev','Me too.'],['Wren','He\'d hate all of this. He\'d want to see the tunnel, though.']]],
  [sI('serve'),[['Wren','Bellamy\'s badge is on my desk. I\'m using it as a paperweight.']]],
  [sI('record'),[['Wren','Every source I\'ve got has stopped picking up. That means it\'s big.'],['Dev','Or it means they blocked you.'],['Wren','Both. Both can be true.']]],
  [STORY.done>=3,[['Wren','Make it quick, I\'m on in ten.'],['Dev','You eat today?'],['Wren','You sound like Mom.']]]]);
STCALL.mom=()=>talkOf([
  [STORY.f.end===1,[['Mom','I rode it, Dev. All the way to the end and back.'],['Dev','How was it?'],['Mom','It\'s very clean. Your father would have found something wrong with it. ...It was perfect.']]],
  [STORY.f.end===2,[['Mom','You sound tired.'],['Dev','I\'m fine, Mom.'],['Mom','Come home, Dev.'],['Dev','...I\'ve got a pickup.']]],
  [sI('relief'),[['Mom','There is a QUEEN on this dryer sheet, Devon.'],['Dev','That\'s... a promotion.'],['Mom','Mhm.']]],
  [sI('becky'),[['Mom','The big one came by again. He fixed the freezer. I gave him patties.'],['Dev','Mom, he was sent to rob you.'],['Mom','And he fixed the freezer. People are more than one thing, Dev.']]]]);
STCALL.rico=()=>talkOf([
  [sI('relief')&&STORY.f.rico===1,[['Rico','They asked me to give the streetcar back.'],['Dev','You still have it?'],['Rico','Cuz. Where would I PARK it.']]],
  [sI('blood')&&STORY.f.rico===1,[['Rico','I\'m clean, cuz. I\'m driving for a juice company.'],['Dev','What kind of juice?'],['Rico','...I didn\'t ask. I should ask.']]],
  [sI('blood')&&STORY.f.rico===2,[['Rico','You\'ve reached Rico. If this is Dev... I know. I know, man. Leave a message.']]]]);
STCALL.hop=()=>[['Hopper','Hi DEV! Thanks for calling Hopper Support. Your call is important to us.'],['Dev','Is this a person?'],['Hopper','Great question! Your call has been rated: two stars.']];

// ================= Becky's Variety: family eats free, and nobody robs Mom =================
const isBk=S=>!!S&&S.nm==='Becky\'s Variety';
const shopMenu0=shopMenu; shopMenu=function(S){ if(!isBk(S)||ONL.on||!STORY.f.fam) return shopMenu0(S);
  openMenu({title:S.nm,sub:'Your money\'s no good here. Eat something.',cam:shopCam(S),build:()=>SMENU[S.k].map(id=>{ const f=FOOD[id]; return {label:f.name,sub:f.d||effText(f),right:'Free',fn:()=>{ buyFood(f); if(time-(ST.mt||-99)>20){ ST.mt=time; say('Mom',pick(['That\'s all you\'re having? Take two.','You\'re too thin. Both of you are too thin.','Take one for your sister. She won\'t ask.','Is that what you\'re wearing?','Call your cousin. No. Don\'t call your cousin.'])); } }}; })}); };
const startRob0=startRob; startRob=function(S){ if(!isBk(S)||ONL.on||M.phase<4) return startRob0(S); S.cd=40; if(time-(ST.rt||-99)<30) return; ST.rt=time; say('Mom','Devon Samuel Okafor. Put. That. DOWN.',3.4); STORY.f.robm=(STORY.f.robm||0)+1; const n=STORY.f.robm; smLater(7,()=>smTxt('mom',n===1?'Did you just point a gun at me in my own store?':n===2?'TWICE, Devon.':'I have told your aunts.')); if(n===1) smLater(14,()=>smTxt('wren','Mom just called me. What did you DO')); };

// ================= telling you a new side job is open =================
MODS.unshift({ update(dt){ if(ONL.on||!stOn()||storyBusy()||WA.stars) return; ST.sdT=(ST.sdT||0)+dt; if(ST.sdT<14) return; ST.sdT=0; const m=MI.find(m=>m.side&&m.tell&&!STORY.f['s_'+m.id]&&stAvail(m)); if(!m) return; STORY.f['s_'+m.id]=1; try{ m.tell(); }catch(e){ console.error(e); } toast('Side job unlocked: '+m.name+'. Find it in Jobs on your phone.','gold'); ST.sdT=-20; storySave(); } });
