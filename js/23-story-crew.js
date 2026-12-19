// Heat Six · Story chapter 3, "The Crew": Queen's Gambit, The Wagon, Out of Service, the Red Rocket heist, The Split, Blood, Dead Air, Serve and Protect.

// ================= 11. Queen's Gambit =================
// Rook's board: files a to h are Bathurst to Sherbourne, ranks 1 to 8 are Lake Shore to Bloor. She calls a square, you drive to it.
const QGX=f=>-320+'abcdefgh'.indexOf(f)*80, QGZ=r=>240-(r-1)*80, QGF=['Bathurst','Spadina','University','Bay','Yonge','Church','Jarvis','Sherbourne'], QGR=['Lake Shore','Front','King','Queen','Dundas','College','Wellesley','Bloor'];
const QGM=[['e4',30,'King\'s pawn. Everybody starts there. So do I.'],['c4',27,'The Queen\'s Gambit. I\'m offering you something, Dev. You should be asking why.'],['h5',42,'Queen to h5. Rude. I like it.'],['f7',34,'And f7. The weakest square on any board.']];
const qgAt=s=>({x:QGX(s[0]),z:QGZ(+s[1])});
mission_({id:'gambit',name:"Queen's Gambit",who:'rook',card:3,need:['rate','record'],at:{x:-353.5,z:10.3,h:0},reward:3000,
  desc:'Somebody emailed you a chess move and the address of a laundromat.',
  offer(){ smMail({from:'R. Kowalczyk',subject:'e4',body:'Suds City Laundromat, Queen Street West.\n\nBring quarters.\n\nR.K.'}); stSay('Dev','Somebody just emailed me a chess move. And a laundromat.',3.6); },
  intro(done){ stStage({Dev:[-355.2,10.2],Rook:[-352.2,10.4]}); stScene(['Rook','Dev'],[
      ['Rook','You\'re late. Do you play?'],
      ['Dev','Checkers.'],
      ['Rook','God help us.',{shot:'close'}],
      ['Dev','You\'re the one who emailed me a chess move?'],
      ['Rook','I emailed forty people a chess move. You\'re the one who came. Ruth Kowalczyk. They call me Rook.'],
      ['Rook','In 1986 I took two million dollars out from under Union Station. The bank still thinks it was a clerical error.',{shot:'close'}],
      ['Dev','Why me?'],
      ['Rook','Because the Commissioner is frightened of you, and she\'s never been frightened of anyone. I want her money. You want her to stop.'],
      ['Rook','First I need to know whether you can think while you drive. The city is a board. Eight streets across, eight streets up.'],
      ['Rook','Bathurst is the a-file. Lake Shore is the first rank. I call a square, you go to it. You have a map, don\'t you?',{shot:'wide'}]
    ],()=>{ stMeet('rook'); done(); }); },
  steps:X=>[
    {o:"Get in Rook's car",tg:X=>X.car&&X.car.pos,mk:false,cp:()=>({x:-353,z:9.6,h:0}),on(X){ X.car=stCar('sedan','#6b2c2c',{x:-345,z:4.6,h:Math.PI/2},{hp:190}); X.car.tune=1.2; },tick:X=>P.car===X.car},
    {o:X=>{ const q=QGM[X.n||0]; return q?`Drive to ${q[0]}. Open your map to see the board${ST.t>11||X.seen?`: ${QGF['abcdefgh'.indexOf(q[0][0])]} and ${QGR[+q[0][1]-1]}`:''}`:''; },cp:()=>({x:-345,z:4.6,h:Math.PI/2}),veh:X=>X.car,vehNm:"Rook's car",ride:X=>X.car,mk:false,
      tg:X=>ST.t>11&&QGM[X.n||0]?qgAt(QGM[X.n||0][0]):null,
      on(X,r){ if(r||!X.car||X.car.removed){ X.car=stCar('sedan','#6b2c2c',{x:-345,z:4.6,h:Math.PI/2},{hp:190}); X.car.tune=1.2; } X.n=0; ST.T=QGM[0][1]; banner('e4','The files are streets, the ranks are cross streets. Your map shows the board.','gold'); stTalk([['Rook','Pawn to e4. The clock is running. It always was.']],{wait:.4}); },
      tick(X){ const q=QGM[X.n], t=qgAt(q[0]), p=X.car.pos; ST.bar={l:'You are on',v:ST.T/q[1],t:qgSq(p.x,p.z)+'  →  '+q[0],c:'#7c4dff',bad:.2};
        if(hyp(p.x-t.x,p.z-t.z)<15){ chime(); X.n++; stSay('Rook',q[2]); if(X.n>=QGM.length) return true; ST.T=QGM[X.n][1]; ST.t=0; banner(QGM[X.n][0],'','gold'); } if(ST.T<=.05){ stFail('Out of time. Rook tipped over your king.'); } return false; },
      off(){ ST.bar=null; ST.T=0; },late:'Out of time. Rook tipped over your king.',bm(c,k,X){ qgBoard(c,k,X); }},
    {o:()=>gLeft(ST.gs)?`Take the schedule off the Commissioner's people: ${gLeft(ST.gs)} left`:'Get the schedule from the trunk of the black SUV',cp:()=>({x:84,z:-206,h:Math.PI}),tg:X=>gLeft(ST.gs)?{x:104,z:-232}:X.sv&&carToWorld(X.sv,0,-X.sv.s.L/2-1),r:2.6,foot:true,calm:true,b:['f7','Her people are parked on this corner. The streetcar schedule is in the trunk.','red'],
      on(X){ if(melee(P.weapon)) stArm('pistol',60); X.sv=stCar('suv','#141518',{x:106,z:-233.6,h:Math.PI/2},{hp:600}); for(const [x,z,h] of [[99,-230,3],[104,-229.6,2.8],[110,-230.2,3.3],[113,-234,1.6],[96,-233,4.6]]) stG(x,z,h,{r:26,hp:80}); stTalk([['Rook','They keep the schedule with the car. They\'re not chess players. They\'re barely checkers players.']],{wait:1}); },
      tick(X){ if(gLeft(ST.gs)) return false; const q=carToWorld(X.sv,0,-X.sv.s.L/2-1); return P.mode==='foot'&&hyp(P.x-q.x,P.z-q.z)<2.4; },mm(c,k){ gDots(c,k,ST.gs); }},
    {o:'Bring the schedule back to Rook',tg:{x:-353.5,z:6},r:6,clear:true,on(X){ toast('Got the streetcar schedule','green'); stDropOff({x:196,z:-236,h:-Math.PI/2},120,-243.6,3,{chase:true,hp:80}); stTalk([['Dev','It\'s a TTC timetable. Car 4118. Every single run says NOT IN SERVICE.'],['Rook','Nobody looks at a streetcar that isn\'t in service. They only sigh at it.'],['Dev','She moves the money by STREETCAR?'],['Rook','Come back. I want you to meet some people. You already know them.']],{wait:1}); },mm(c,k){ gDots(c,k,ST.gs); }},
    stThen((X,next)=>{ stStage({Dev:[-355.4,9.6],Rook:[-352.4,11],Goose:[-350.2,9.4],Mari:[-353.8,8.3]}); stLook(stN('Goose'),stN('Rook')); stLook(stN('Mari'),stN('Rook')); P.h=Math.atan2(3,1.4); stScene(['Rook','Dev','Goose','Mari'],[
        ['Goose','Hi Dev. Ruth does my taxes.',{to:'Dev',shot:'wide'}],
        ['Rook','Car 4118. Every night it carries the day\'s collections along King Street, end to end. Small bills, big bags.',{to:'Goose'}],
        ['Mari','So how do you stop a streetcar?',{to:'Rook'}],
        ['Rook','You don\'t. The driver has orders never to stop. In this city, a streetcar that never stops is the one thing people would notice.',{to:'Mari'}],
        ['Rook','So you drive beside it. The big one rides along, gets in the side door, and throws.',{to:'Dev',shot:'close'}],
        ['Goose','I\'ve got good hands. Ask anybody in Moose Jaw.',{to:'Rook'}],
        ['Rook','I need two things. A truck with an open bed, and the key that opens a TTC door from the outside.',{to:'Mari'}],
        ['Dev','And what am I in this?',{to:'Rook'}],
        ['Rook','You\'re the pawn, dear. The only piece on the board that gets promoted.',{to:'Dev',shot:'close'}]
      ],next); })
  ],
  end:'You have a crew. Now get the truck and the key.',
  won(first){ if(!first) return; smLater(6,()=>smTxt('rook','The truck is Marisol\'s errand. The key is mine. Do both. Do not text me pictures.')); }});
const qgSq=(x,z)=>{ const f=clamp(Math.round((x+320)/80),0,7), r=clamp(Math.round((240-z)/80)+1,1,8); return 'abcdefgh'[f]+r; };
function qgBoard(c,k,X){ c.save(); for(let f=0;f<8;f++) for(let r=1;r<=8;r++){ const x=-320+f*80, z=QGZ(r); if((f+r)%2){ c.fillStyle='rgba(124,77,255,.22)'; c.fillRect(x-40,z-40,80,80); } }
  c.lineWidth=2/k; c.strokeStyle='rgba(124,77,255,.8)'; c.strokeRect(-360,-360,640,640); c.fillStyle='#fff'; c.font=`800 ${15/k}px Archivo, sans-serif`; c.textAlign='center'; c.textBaseline='middle'; for(let i=0;i<8;i++){ c.fillText('abcdefgh'[i],-320+i*80,292); c.fillText('abcdefgh'[i],-320+i*80,-372); c.fillText(i+1,-374,QGZ(i+1)); c.fillText(i+1,294,QGZ(i+1)); } c.restore(); }

// ================= 12. The Wagon (setup) =================
// Gage Salvage: a scrapyard out on Eglinton Avenue West, past Kipling (js/56-outer-city.js builds it). gx,gz: the gate
const WZWAG={x:-1075,z:-697,gx:-1075,gz:-656};
mission_({id:'wagon',name:'The Wagon',who:'mari',prep:1,need:['gambit'],at:{x:361,z:149.7,h:Math.PI/2},reward:1500,
  desc:'Setup for the streetcar job: take a pickup from Gage\'s scrapyard out in Etobicoke and drive it all the way back. No dents.',
  offer(){ smTxt('mari','found our truck. 79 pickup, out in etobicoke, perfect bed height for robbing a streetcar. come by the shop'); },
  intro(done){ stStage({Dev:[362,151],Mari:[364.4,150.6]}); stScene(['Mari','Dev'],[
      ['Mari','There\'s a \'79 pickup in a scrapyard out on Eglinton West, past the 427. One owner, no rust, bed\'s exactly streetcar high.'],
      ['Dev','Who\'s the owner?'],
      ['Mari','Preston Gage. It\'s his yard. His security guys use it as a picnic table.',{shot:'close'}],
      ['Dev','Etobicoke. That\'s basically Winnipeg.'],
      ['Mari','I have to cut the sides off it tonight, so bring it to me straight. I can\'t weld a banana.']
    ],()=>{ smHide(stN('Mari')); done(); }); },
  steps:X=>[
    {o:'Go to Gage Salvage, out on Eglinton Avenue West',tg:{x:WZWAG.gx,z:WZWAG.gz},r:14,mk:false,cp:true,on(){ stDevCar(369,154.8,Math.PI/2); wagSet(); },tick:()=>hyp(playerPos().x-WZWAG.x,playerPos().z-WZWAG.z)<62},
    {o:()=>P.car===ST.x.tk?'Get it out of there':`Steal the pickup${gLeft(ST.gs)?`. Guards: ${gLeft(ST.gs)}`:''}`,tg:X=>X.tk&&X.tk.pos,r:3,mk:false,cp:true,calm:true,on(X,r){ if(r||!X.tk||X.tk.removed) wagSet(); if(melee(P.weapon)) stArm('pistol',60); stSay('Mari','Lunch crew of six. Don\'t shoot the truck. I will know.'); },
      tick(X){ if(!stOK(X.tk)){ stFail('You wrecked the truck.'); return false; } return P.car===X.tk; },mm(c,k,dot,X){ gDots(c,k,ST.gs); if(X.tk) dot(X.tk.pos.x,X.tk.pos.z,'#ffc23d'); }},
    {o:'Bring the pickup to Mari. No dents.',tg:{x:361,z:156},r:6,veh:X=>X.tk,vehNm:'the pickup',vehWhy:'That\'s not a truck any more, it\'s a sculpture.',clear:true,calm:true,
      on(X){ X.h0=X.tk.hp; X.L=[]; X.hunt=0; for(const g of ST.gs) g.guard=false; stTalk([['Mari','How\'s she drive?'],['Dev','Like a boat full of wrenches.'],['Mari','That\'s the ORIGINAL SUSPENSION, Dev. Respect.'],['Dev','They\'re shooting at the original suspension!'],['Mari','Take the 427 down to the Gardiner. Nobody chases anybody on the Gardiner. It\'s too sad.'],['Mari','You know I fixed Rook\'s car in high school? She paid me in chess lessons. I still can\'t play. Great tipper though.']],{wait:2,car:true}); },
      tick(X){ const pp=playerPos(); if(!X.hunt&&pp.x>CITYB.x0&&pp.x<CITYB.x1&&pp.z>CITYB.z0&&pp.z<CITYB.z1){ X.hunt=1; X.L=stHunt(2); if(X.L.length) stSay('Mari','Two of Gage\'s cars just picked you up at the city line. Keep her off the curbs!'); } /* his guys catch up once you're back on city streets */
        if(X.L.length) stHuntLeft(X.L); const k=(X.tk.hp-X.h0*.35)/(X.h0*.65); ST.bar={l:'Condition',v:k,t:Math.round(clamp(k,0,1)*100)+'%',c:'#e2492f'}; if(k<=0){ stFail('Mari can\'t weld that.'); return false; } return inMk(361,156,6,true)&&!WA.stars; },off(){ ST.bar=null; ST.crew=false; }}
  ],
  end:'Mari has the truck.',won(first){ if(first) smLater(6,()=>smTxt('mari','beautiful. cutting the sides off now. she screamed a little. (the truck)')); }});
function wagSet(){ const X=ST.x, Y=WZWAG; X.tk=stCar('pickup','#8a5a2b',{x:Y.x+13,z:Y.z-3,h:0},{hp:280}); for(const [x,z,h] of [[Y.x+9,Y.z-7,2],[Y.x+17,Y.z-7,-2],[Y.x+13,Y.z+7,0],[Y.x-8,Y.z+15,3],[Y.x+30,Y.z+12,3],[Y.x+4,Y.z-22,3]]) stG(x,z,h,{r:30,hp:80}); }

// ================= 13. Out of Service (setup) =================
const YARD={x:-440,z:200}, YKEY={x:-467,z:200};
const yardSet=()=>{ stWatcher('Hat0',[[-470,174],[-412,174],[-412,180],[-470,180]],{range:15}); stWatcher('Hat1',[[-408,176],[-408,226]],{range:15,sp:1.8}); stWatcher('Hat2',[[-412,227],[-470,227]],{range:16}); stWatcher('Hat3',[[-473,220],[-473,178]],{range:13,sp:1.4}); stWatcher('Goon1',[[-466,206]],{range:11,h:.3}); for(const n of ST.cast) if(n.range) n.hitF=()=>{ ST.x.spot=1; }; };
mission_({id:'transit',name:'Out of Service',who:'rook',prep:1,need:['gambit'],at:{x:-353.5,z:10.3,h:0},reward:1500,
  desc:'Setup for the streetcar job: borrow a door key from the Exhibition yard without anybody seeing you.',
  intro(done){ stStage({Dev:[-355.2,10.2],Rook:[-352.2,10.4]}); stScene(['Rook','Dev'],[
      ['Rook','The Exhibition yard. There\'s a key on a hook in the dispatcher\'s box. It opens every streetcar door in Toronto.'],
      ['Dev','So I walk in and ask?'],
      ['Rook','You walk in and you are not seen. A bishop, not a rook. Their flashlights are the lit squares. Stay on the dark ones.',{shot:'close'}],
      ['Rook','And if you come up behind one, be kind. They\'re union.']
    ],done); },
  steps:X=>[
    {o:'Go to the Exhibition yard',tg:{x:-404,z:236},r:5,cp:true,foot:true,on(X){ stCar('hatch','#4a6fa5',{x:-346,z:4.6,h:Math.PI/2}); yardSet(); X.spot=0; },always(X,dt){ if(hyp(playerPos().x-YARD.x,playerPos().z-YARD.z)<70) stWatch(X,dt); }},
    {o:'Sneak in and take the door key',tg:YKEY,r:1.8,y:0,foot:true,cp:()=>({x:-404,z:237,h:Math.PI}),b:['Out of sight','The lit cones are where they can see. Wait for a gap, or come up behind them and swing. Don\'t run close to them.'],
      on(X,r){ X.spot=0; if(r||!stWatchers().length) yardSet(); CLOCK.h=22.5; },tick(X,dt){ if(stWatch(X,dt)){ stFail('They saw you.'); return false; } stSpotBar(X); return false; },
      hint:()=>hyp(P.x-YKEY.x,P.z-YKEY.z)<2.4&&P.mode==='foot'?`${btnK('use')} take the key`:null,use(){ if(hyp(P.x-YKEY.x,P.z-YKEY.z)<2.4&&P.mode==='foot'){ stSfx('pickup'); toast('Got the door key','green'); stGo(ST.i+1); return true; } return false; },mm:yardMM},
    {o:'Get away from the yard',cp:()=>({x:YKEY.x,z:YKEY.z,h:Math.PI}),on(X,r){ X.spot=0; if(r||!stWatchers().length) yardSet(); },tick(X,dt){ if(stWatch(X,dt)){ stFail('They saw you.'); return false; } stSpotBar(X); return hyp(playerPos().x-YARD.x,playerPos().z-YARD.z)>64; },off(){ ST.bar=null; },mm:yardMM}
  ],
  end:'One key, every streetcar.',won(first){ if(first) smLater(6,()=>smTxt('rook','Good. Quiet feet. I told them you would be caught. I have never been so pleased to lose five dollars.')); }});
function yardMM(c,k){ for(const n of stWatchers()){ c.save(); c.translate(n.x,n.z); c.rotate(-n.h); c.beginPath(); c.moveTo(0,0); c.arc(0,0,n.range,Math.PI/2-.62,Math.PI/2+.62); c.closePath(); c.fillStyle=n.sees?'rgba(255,60,60,.5)':'rgba(255,212,59,.35)'; c.fill(); c.restore(); } for(const n of stWatchers()){ c.beginPath(); c.arc(n.x,n.z,3/k,0,TAU); c.fillStyle='#ff3b3b'; c.fill(); } }

// ================= 14. HEIST: Red Rocket =================
// One streetcar is switched to a schedule of its own: v.nis={v} keeps it rolling without stops, {hide:1} takes the others off the line for a while
const ttcStepAll=ttcStep; ttcStep=function(v,dt){ const N=v.nis; if(!N) return ttcStepAll(v,dt); if(N.hide){ v.g.visible=false; v.x=v.z=9e4; v.box.minx=v.box.maxx=v.box.minz=v.box.maxz=9e4; return; } v.turn=-1; v.dw=0; v.s+=v.d*N.v*dt; v.v=N.v; ttcPose(v); };
const NISM=ttcBasic({map:canvasTex(256,48,x=>{ x.fillStyle='#0d0d0d'; x.fillRect(0,0,256,48); x.fillStyle='#ffb020'; x.font='800 28px Archivo, sans-serif'; x.textAlign='center'; x.fillText('NOT IN SERVICE',128,35,244); })});
function nisStart(s,v){ const r=TTC.routes.find(q=>q.id==='504'), t=r.veh[0]; if(TTC.ride&&TTC.ride.v&&TTC.ride.v.r===r) smFree(); for(const o of r.veh) o.nis={hide:1}; t.nis={v}; t.g.visible=true; t.d=1; t.s=s; t.turn=-1; const sg=t.g.children.find(m=>m.material===r.signMat); if(sg) sg.material=NISM; ttcPose(t);
  ST.undo.push(()=>{ if(sg) sg.material=r.signMat; for(const o of r.veh){ o.nis=null; o.g.visible=true; } r.veh.forEach((o,i)=>{ o.d=i%2?1:-1; o.s=r.a+(r.b-r.a)*(i+.5)/r.veh.length; o.turn=-1; o.dw=0; o.v=0; o.next=r.stops[o.d].findIndex(q=>o.d*(q.cs-o.s)>.5); if(o.next<0) o.next=r.stops[o.d].length; ttcPose(o); }); }); return t; }
const RRN=10, rrPay=X=>Math.round((X.bags||0)*(X.loud?3800:2400));
function rrTruck(X,x,z,h){ const v=X.tk=stCar('pickup','#8a5a2b',{x,z,h},{hp:460,arm:.7}); v.tune=1.15; X.pile=0; for(let i=0;i<(X.bags||0);i++) rrBag(X); return v; }
function rrBag(X){ const i=X.pile++, b=lootMesh('bag'), v=X.tk; b.scale.setScalar(.85); b.position.set((i%3-1)*.55,CLR+v.s.bh*.72+Math.floor(i/6)*.34,-v.s.L/2+.75+(Math.floor(i/3)%2)*.72); v.mesh.add(b); }
mission_({id:'rocket',name:'Red Rocket',who:'rook',need:['wagon','transit'],at:{x:-353.5,z:10.3,h:0},reward:rrPay,pay:38000,
  desc:'HEIST. Rob a streetcar without stopping it. Plan it loud or plan it quiet.',
  offer(){ stRing('rook',[['Rook','We have a truck. We have a key. Come to the laundromat.'],['Dev','What do I wear to rob a streetcar?'],['Rook','A seatbelt.']]); },
  intro(done){ stStage({Dev:[-355.4,9.6],Rook:[-352.4,11],Goose:[-350.2,9.4],Mari:[-353.8,8.3]}); stLook(stN('Goose'),stN('Rook')); stLook(stN('Mari'),stN('Rook')); P.h=Math.atan2(3,1.4); stScene(['Rook','Dev','Goose','Mari'],[
      ['Rook','Car 4118 leaves Dufferin, eastbound on King. You have the length of the line. After that, it\'s inside the yard and it\'s gone.',{to:'Dev',shot:'wide'}],
      ['Goose','So I hop on, I throw the bags, I hop off.',{to:'Rook'}],
      ['Rook','You say "hop" like a man who has never seen his own knees.',{to:'Goose',shot:'close'}],
      ['Rook','Now. There are two ways to play this. In daylight, it\'s full of money and full of guards. At two in the morning, it\'s quieter. In every sense.',{to:'Dev'}],
      ['Rook','It\'s your move, Dev.',{to:'Dev',shot:'close'}]
    ],()=>stChoose('Plan the job','Red Rocket · King Street, end to end',[
      {label:'Loud: broad daylight',sub:'Full bags, armed guards, police. $3,800 a bag.',right:'up to $38,000',fn(){ ST.x.loud=1; CLOCK.h=12.5; stSay('Goose','Daylight. Okay. I\'ll bring a snack.'); done(); }},
      {label:'Quiet: two in the morning',sub:'Don\'t bump anything and nobody ever knows. $2,400 a bag.',right:'up to $24,000',fn(){ ST.x.loud=0; CLOCK.h=2; stSay('Rook','Quiet. Good. The best robbery is the one they blame on arithmetic.'); done(); }}])); },
  steps:X=>[
    {o:'Drive to King and Dufferin with Goose',tg:{x:-480,z:84},r:9,cp:()=>({x:-352,z:8,h:0}),veh:X=>X.tk,vehNm:"Mari's truck",vehWhy:'No truck, no job.',
      on(X){ rrTruck(X,-345,4.6,-Math.PI/2); stCast('Goose',-347,7.6,0,{mode:'ally'}); stCast('Mari',-353.8,8.3,1); stCast('Rook',-352.4,11,0); stSeat(X.tk,'Goose',0); CLOCK.h=X.loud?12.5:2; stTalk([['Goose','Dev? If I fall off, tell people I was pushed.'],['Dev','You\'re not going to fall off.'],['Goose','I fell off the Zamboni once. At the All-Star game. During the anthem.'],['Dev','...How fast does a Zamboni go?'],['Goose','Nine miles an hour. It was a long way down.']],{wait:2,car:true}); }},
    stThen((X,next)=>{ const v=X.tk; v.vx=v.vz=0; v.pos.x=-466; v.pos.z=78.5; v.h=Math.PI/2; v.mesh.rotation.set(0,v.h,0); const t=X.tram=nisStart(-478,0); X.tr=1; stClear(-466,80,14);
      cutscene([
        {d:3.4,from:[-452,4.5,94],to:[-455,3.2,91],look:()=>[t.x+4,2,t.z],fov:48,noClip:true,who:'Rook',text:'There she is. Car 4118. Not in service, and never has been.',start(){ ttcSnd('tram_bell',t.x,t.z); }},
        {d:3,from:[-471,1.9,75],to:[-470.4,1.9,75.4],look:()=>[v.pos.x-1.6,2.1,v.pos.z],fov:46,noClip:true,who:'Goose',text:'Get me beside the door, Dev. Close, but not scratchy.',start(){ stSeat(v,'Goose','bed'); }}
      ],()=>{ if(P.car!==v) enterNow(v,true); camA=v.h; next(); }); }),
    {o:X=>X.on?`Stay beside the streetcar: ${X.bags} of ${RRN} bags`:'Pull up beside the streetcar so Goose can jump on',cp:()=>({x:-466,z:79,h:Math.PI/2}),veh:X=>X.tk,vehNm:'the truck',vehWhy:'The truck is finished.',ride:X=>X.tk,calm:false,tg:X=>X.tram&&{x:X.tram.x,z:79.4},mk:false,
      on(X,r){ X.bags=0; X.hold=0; X.on=0; X.spook=0; X.left=0; X.wave=0; X.alarm=0; if(r){ rrTruck(X,-466,79,Math.PI/2); stCast('Goose',-466,79,0); X.tram=nisStart(-462,9.6); CLOCK.h=X.loud?12.5:2; } else { X.tram.nis.v=9.6; } stSeat(X.tk,'Goose','bed'); ST.people.Goose.turn=Math.PI/2; X.hp1=X.tk.hp; X.fly=[]; ST.undo.push(()=>{ for(const f of X.fly||[]) scene.remove(f.m); });
        banner('Red Rocket','Match its speed and stay beside it. Goose does the rest.','gold'); },
      tick(X,dt){ const t=X.tram, v=X.tk, f=v.pos.x-t.x, lat=Math.abs(v.pos.z-t.z), G=ST.people.Goose, ok=Math.abs(f)<8&&lat>2.2&&lat<6.6&&Math.abs(v.vx-t.nis.v)<4.5; stYield({pos:t.g.position,h:t.h,vx:t.nis.v,vz:0,hz:1e9},dt,60); stYield(v,dt,60);
        const dh=X.hp1-v.hp; X.hp1=v.hp; if(!X.loud&&!X.alarm){ if(dh>.6) X.spook+=Math.min(.3,.06+dh*.02); X.spook=Math.max(0,X.spook-dt*.012); if(X.spook>=1) rrAlarm(X); }
        if(!X.on){ X.hold+=ok?dt:0; ST.bar={l:'Goose is ready to jump',v:X.hold/1.2,c:'#1f6fd4',bad:0}; if(X.hold>1.2){ X.on=1; X.hold=0; stUnseat(G); G.mode='still'; stSfx('select'); stTalk([['Goose','I\'m ON! I\'m on the streetcar! Hi, everybody! Sorry!'],['Dev','Who are you talking to?!'],['Goose',X.loud?'The guards! They seem upset!':'Nobody! It\'s just very empty in here!']],{wait:.1}); } }
        else { G.on=true; G.g.visible=true; const side=v.pos.z<t.z?-1:1, gx=t.x+clamp(f,-6,6); G.x+=(gx-G.x)*Math.min(1,dt*6); if(Math.abs(G.x-gx)>6) G.x=gx; G.z=t.z+side*1.5; G.y=.75; G.h=side<0?Math.PI:0; G.g.position.set(G.x,G.y,G.z); G.g.rotation.set(0,G.h,0); G.AR.rotation.x=-1.2-Math.sin(clamp(X.hold/rrEach(X),0,1)*Math.PI)*1.4; G.AL.rotation.x=G.AR.rotation.x;
          X.hold=ok?X.hold+dt:Math.max(0,X.hold-dt*.5); ST.bar=!X.loud&&!X.alarm&&X.spook>.02?{l:'Driver suspicious',v:X.spook,t:ok?'':'Too '+(Math.abs(f)>=8?(f>0?'far ahead':'far back'):lat>=6.6?'wide':lat<=2.2?'close':(v.vx>t.nis.v?'fast':'slow')),c:'#42d66b',bad:.6,inv:true}:{l:ok?'Throwing':'Too '+(Math.abs(f)>=8?(f>0?'far ahead':'far back'):lat>=6.6?'wide':lat<=2.2?'close':(v.vx>t.nis.v?'fast':'slow')),v:X.hold/rrEach(X),c:'#ffc23d',bad:0};
          if(X.hold>rrEach(X)){ X.hold=0; const m=lootMesh('bag'); m.position.set(G.x,2.4,G.z); scene.add(m); X.fly.push({m,t:0,x:G.x,z:G.z}); } }
        for(let i=X.fly.length-1;i>=0;i--){ const q=X.fly[i]; q.t+=dt/.55; const c=carToWorld(v,0,-v.s.L/2+1); q.m.position.set(q.x+t.nis.v*q.t*.55+(c.x-q.x-t.nis.v*q.t*.55)*q.t,2.4+Math.sin(q.t*Math.PI)*1.1-q.t*1.1,q.z+(c.z-q.z)*q.t); q.m.rotation.x+=dt*6; if(q.t>=1){ scene.remove(q.m); X.fly.splice(i,1); rrBag(X); X.bags++; stSfx('cash'); if(X.bags===4) stSay('Goose','These are HEAVY. Who pays a bookie in toonies?'); if(X.bags===8) stSay('Rook','Two more. Don\'t get greedy. I mean it. I got greedy in \'87.'); } }
        if(X.loud||X.alarm){ if(X.bags>=1&&X.wave<1){ X.wave=1; X.L=stHunt(2); addStars(X.loud?2:3,'Streetcar robbery',1,2); stSay('Goose','Black trucks, Dev! Behind us! They look like they mean it!'); } if(X.bags>=6&&X.wave<2&&X.L&&!X.L.length){ X.wave=2; X.L=stHunt(2); stSay('Dev','How many SUVs does this woman OWN?'); } if(X.L&&X.L.length) stHuntLeft(X.L); }
        if(X.bags>=RRN) return true; if(t.s>548){ if(X.bags>=4) return true; stFail('The streetcar made it to the yard.'); } return false; },
      off(X){ ST.bar=null; for(const f of X.fly||[]) scene.remove(f.m); if(X.fly) X.fly.length=0; if(X.tram&&X.tram.nis&&!ST.failing&&!ST.ko){ X.tram.nis.v=14; const G=ST.people.Goose; G.mode='ally'; G.y=0; G.AL.rotation.x=G.AR.rotation.x=0; stSeat(X.tk,G,0); } },
      mm(c,k,dot,X){ const t=X.tram; if(t) dot(t.x,t.z,'#ffc23d',5); }},
    {o:X=>WA.stars||X.loud||X.alarm?'Lose them and take the money to Mari\'s garage':'Drive the money to Mari\'s garage. Nice and normal.',tg:{x:361,z:156},r:6,cp:()=>({x:clamp(playerPos().x,-480,540),z:84,h:Math.PI/2}),veh:X=>X.tk,vehNm:'the truck',vehWhy:'You lost the truck, and everything in it.',ride:X=>X.tk,
      on(X,r){ if(r){ rrTruck(X,ST.cpP.x,ST.cpP.z,ST.cpP.h); stSeat(X.tk,stCast('Goose',0,0,0,{mode:'ally'}),0); } if(X.loud||X.alarm) addStars(3,'Streetcar robbery',1,3); toast(`${X.bags} bags: your cut is ${money(rrPay(X))}`,'gold'); stTalk(X.loud||X.alarm?[['Goose','I jumped, Dev! Both knees! Both of them!'],['Dev','You were beautiful!'],['Goose','I waved at a lady. She waved back. Then she called the police.'],['Rook','Lose them before you go anywhere near Marisol\'s. A won game is the easiest kind to lose.']]:[['Goose','Nobody even looked up.'],['Dev','Nobody looks at a streetcar that isn\'t in service.'],['Goose','That\'s kind of sad, when you think about it.'],['Rook','Stop thinking about it. Drive.']],{wait:1.5}); },
      tick(X){ if(X.L&&X.L.length) stHuntLeft(X.L); if(inMk(361,156,6,true)){ if(WA.stars){ if(time-(X.nt||0)>3){ X.nt=time; toast('Not with the cops on you.','red'); } return false; } return true; } return false; }},
    stThen((X,next)=>{ ST.crew=false; const b=X.bags; stStage({Dev:[362.4,151],Goose:[366,152.4],Mari:[358.6,150],Rook:[364.2,149.4],Rico:[370.5,152]}); for(const k of ['Goose','Mari']) stLook(stN(k),stN('Rook')); stLook(stN('Rico'),{x:P.x,z:P.z}); stScene(['Rook','Dev','Goose','Mari','Rico'],[
        ['Mari',b>=RRN?'All ten! You got all TEN!':`${b} bags! You robbed a STREETCAR!`,{to:'Goose',shot:'wide'}],
        ['Goose','I threw up a little. But in the streetcar. Not on it.',{to:'Mari'}],
        ['Rook','Your cut is in the blue bag. The rest gets counted tonight, split tomorrow. Nobody spends anything. Nobody tells anyone.',{to:'Dev'}],
        ['Rico','CUZ! I heard! I brought patties!',{to:'Dev',shot:'wide'}],
        ['Rook','Who is this?',{to:'Rico',shot:'close'}],
        ['Dev','That\'s Rico. He\'s family.',{to:'Rook'}],
        ['Rook','Hm. In chess we\'d call that an isolated pawn.',{to:'Dev',shot:'close'}],
        ['Rico','I don\'t know what that means, but thank you! Who wants a patty? Is that all MONEY?',{to:'Dev'}]
      ],next); })
  ],
  end:'You robbed a streetcar.',
  won(first,X){ newsPush('TTC: streetcar 4118 "did not exist"','Riders on King report a streetcar being robbed. The TTC says it has no record of the vehicle, the route, or the robbery.','Transit'); if(!first) return; smLater(9,()=>smTxt('unk','That was my streetcar, Mr. Okafor.')); smLater(17,()=>smTxt('rico','so proud of u cuz. fr. im gonna stay and help mari count')); }});
const rrEach=X=>X.loud||X.alarm?3.6:4.8;
function rrAlarm(X){ X.alarm=1; X.spook=1; banner('They know','So much for quiet.','red'); stSay('Goose','The driver pulled a string, Dev! I don\'t think it was the stop request!'); }

// ================= 15. The Split =================
mission_({id:'split',name:'The Split',who:'mari',need:['rocket'],at:{x:361,z:149.7,h:Math.PI/2},reward:2000,
  desc:'Counting day at Mari\'s garage. Everybody gets their share.',
  offer(){ smTxt('mari','all counted. come get paid. rico was up all night helping, he\'s actually kind of useful??'); },
  intro(done){ stStage({Dev:[362,151],Mari:[358.8,150],Rook:[364.4,149.6],Goose:[366.2,152]}); for(const k of ['Goose','Mari']) stLook(stN(k),{x:P.x,z:P.z}); stScene(['Mari','Dev','Rook','Goose'],[
      ['Dev','Morning! Who\'s rich?',{to:'Mari',shot:'wide'}],
      ['Mari','Dev. It\'s gone.',{to:'Dev',shot:'close'}],
      ['Dev','What\'s gone?',{to:'Mari'}],
      ['Mari','The money. All of it. And my good duffel bags. Rico said he\'d lock up.',{to:'Dev'}],
      ['Goose','Maybe he took it somewhere safe.',{to:'Rook'}],
      ['Rook','Goose. Dear. No.',{to:'Goose',shot:'close'}],
      {d:4.6,from:[364.2,1.7,153.4],to:[363.9,1.68,153],look:()=>[P.x,1.5,P.z],fov:36,who:'Text, Rico',text:'"im sorry cuz. she cleared the 80. i just had to tell her where u guys are. go home ok? go home NOW"',start(){ stSfx('message'); dev.AR.rotation.x=-1.3; },end(){ dev.AR.rotation.x=0; smTxt('rico','im sorry cuz. she cleared the 80. i just had to tell her where u guys are. go home ok? go home NOW'); }},
      ['Rook','He told her where we are. Everybody down. DOWN!',{to:'Dev',shot:'close'}],
      ['Goose','DEV!',{to:'Dev',shot:'close',d:1.6,still:true,start(){ const g=stN('Goose'); stWalk(g,363.6,152.4,7); gunS('rifle',340,158,.6,.2,2600); gunS('rifle',340,158,.6,.24,2500); },at(k){ const g=stN('Goose'); if(k>.6&&!g.down){ g.down=true; g.ft=0; flash(g.x,1.4,g.z,.5,'#7a0f0f',.2); } }}],
      ['Goose','...Ow. Sorry. Sorry, everybody.',{to:'Dev',shot:'close',still:true}]
    ],()=>{ smHide(stN('Rook')); done(); }); },
  steps:X=>[
    {o:X=>`Hold them off. ${X.w?`Wave ${X.w} of 3`:''}`,cp:()=>({x:362.4,z:151,h:Math.PI/2}),calm:true,b:['They found the garage','Goose is hit. Keep them off him.','red'],
      on(X){ X.w=0; X.nx=.6; X.g=1; splGoose(); stCast('Mari',358.6,150.4,1.5,{mode:'ally'}); if(melee(P.weapon)) stArm('smg',180); stSay('Mari','I only know how to fix things! ...And THIS!'); },
      tick(X,dt){ X.g-=dt*.0036; const near=ST.gs.filter(q=>q&&offUp(q)&&hyp(q.x-363.6,q.z-152.4)<9).length; X.g-=near*dt*.03; ST.bar={l:'Goose',v:X.g,t:Math.round(X.g*100)+'%',c:'#1f6fd4'}; if(X.g<=0){ stFail('You lost Goose.'); return false; }
        if(gLeft(ST.gs)+stDropsLeft()===0){ X.nx-=dt; if(X.nx<=0){ if(X.w>=3) return true; X.w++; X.nx=2.4; const L=X.w===1?[[300,156,346,156,3]]:X.w===2?[[300,156,344,156,3],[436,164,384,163,2]]:[[300,156,342,156,4],[436,164,382,163,3]]; for(const [x,z,gx,gz,n] of L) stDropOff({x,z,h:x<360?Math.PI/2:-Math.PI/2},gx,gz,n,{chase:true,hp:85}); if(X.w===2) stSay('Goose','Is it still going? It sounds like it\'s still going.'); } } return false; },
      off(){ ST.bar=null; },mm(c,k){ gDots(c,k,ST.gs); }},
    {o:X=>P.car===devCar?'Get Goose to the hospital':'Get in your car. Mari has Goose.',tg:X=>P.car===devCar?{x:-84.5,z:-120}:devCar.pos,r:6.5,mk:false,cp:()=>({x:366,z:152.6,h:Math.PI/2}),calm:true,
      on(X){ stDevCar(369,155.8,-Math.PI/2); X.g=.95; X.hp0=devCar.hp; X.L=null; const g=ST.people.Goose||stCast('Goose',0,0); g.down=false; stSeat(devCar,g,1); stCast('Mari',365,152,0); X.go=0; },
      tick(X,dt){ if(!stOK(devCar)){ stFail('The car is finished. So is Goose.'); return false; } const dh=X.hp0-devCar.hp; X.hp0=devCar.hp; X.g-=dt/105+Math.max(0,dh)*.0016; ST.bar={l:'Goose',v:X.g,t:Math.round(clamp(X.g,0,1)*100)+'%',c:'#1f6fd4',bad:.35}; if(X.g<=0){ stFail('You lost Goose.'); return false; } if(!ST.mk) ST.mk=mk('#ffc23d'); if(P.car===devCar) mkAt(ST.mk,-84.5,-120,6.5,9); else mkAt(ST.mk,devCar.pos.x,devCar.pos.z,2,8);
        if(P.car===devCar) stYield(devCar,dt,60);
        if(P.car===devCar&&!X.go){ X.go=1; X.L=stHunt(1); stTalk([['Goose','I\'m bleeding on your seat, Dev. I\'m real sorry.'],['Dev','It\'s a car, Goose! Keep talking!'],['Goose','Mari just redid the upholstery...'],['Dev','KEEP TALKING!'],['Goose','Okay. In \'04 I scored on my own net. Game seven. I never told your mother.'],['Dev','Why would you tell my mother?!'],['Goose','She asked if I had any secrets. I panicked. I said I liked cilantro.'],['Goose','Dev? If I go to sleep, would you feed the geese? Out back of the bar. There\'s two. They\'re awful.'],['Dev','You\'re feeding your own damn geese!']],{wait:1.2,car:true}); }
        if(X.L&&X.L.length) stHuntLeft(X.L); return P.car===devCar&&inMk(-84.5,-120,6.5,true); },off(){ ST.bar=null; ST.crew=false; }},
    stThen((X,next)=>{ clearStars(); fadeThen(()=>{ stStage({Dev:[-91,-118],Nurse:[-89.4,-120.4]}); stScene(['Nurse','Dev','Mom'],[
        ['Nurse','Are you family?',{to:'Dev',shot:'wide'}],
        ['Dev','...Yeah. Yeah, I\'m family. Is he okay?',{to:'Nurse'}],
        ['Nurse','He apologized to the bullet. He\'ll be fine. He\'s asking if anyone fed his geese.',{to:'Dev',shot:'close'}],
        ['Mom','Where is he? Where is Gordie? I brought soup.',{to:'Dev',shot:'wide',start(){ const m=stCast('Mom',-87,-114.6,3.6); stWalk(m,-89.2,-116.6,2.6); smHide(stN('Nurse')); }}],
        ['Dev','Mom, it was Rico. He sold us out.',{to:'Mom'}],
        ['Mom','I changed that boy\'s diapers.',{to:'Dev',shot:'close'}],
        ['Mom','You find him, Dev. And then you bring him home. Both. In that order.',{to:'Dev',shot:'close'}]
      ],next); },1.2); })
  ],
  end:'Goose will live. Rico has the money.',
  won(first){ if(!first) return; smLater(8,()=>smTxt('goose','Hi Dev. They let me keep the bullet. Its on the windowsill. Your moms soup is incredible.')); }});
function splGoose(){ const g=stCast('Goose',363.6,152.6,Math.PI,{mode:'still'}); g.down=true; g.ft=1; return g; }

// ================= 16. Blood =================
const BLG=[[190,46,432],[70,38,392],[-40,30,366],[-130,20,361]], BLP={x:548,z:236};
mission_({id:'blood',name:'Blood',who:'rico',need:['split'],at:{x:BLP.x,z:BLP.z,h:Math.PI/2},reward:12000,
  desc:'Rico is leaving for Buffalo with everybody\'s money. Wren has a helicopter.',
  offer(){ stRing('wren',[['Wren','Your cousin just paid cash for a seat on a Cessna to Buffalo. Island airport.'],['Dev','How do you know that?'],['Wren','He tipped the dispatcher four hundred dollars and told her his full name. I have the station\'s helicopter at the Port Lands. Can you fly?'],['Dev','I\'ve flown.'],['Wren','That isn\'t what I asked.']]); },
  intro(done){ const h=ST.x.he=lkVehicle('heli','#f4f7fb','parked',562,240,-Math.PI/2); h.busy=true; ST.cars.push(h); stStage({Dev:[549.4,236.4],Wren:[552,237]}); stScene(['Wren','Dev'],[
      ['Wren','That\'s the CP6 traffic chopper. It has a logo on it. Please notice that it has a logo on it.'],
      ['Dev','I\'ll bring it back.'],
      ['Wren','He took off ten minutes ago. Then the pilot jumped out.'],
      ['Dev','Jumped OUT?'],
      ['Wren','On the runway. Rico was waving a gun around, being sorry. So now your cousin is alone in a plane, going in circles over the harbour.',{shot:'close'}],
      ['Dev','Rico can\'t parallel park.'],
      ['Wren','Then you\'d better go and talk him down.',{shot:'wide'}]
    ],done); },
  steps:X=>[
    {o:'Get in the CP6 helicopter',tg:X=>X.he&&X.he.pos,mk:false,cp:()=>({x:BLP.x,z:BLP.z,h:Math.PI/2}),on(X,r){ blHeli(X,562,240); blPlane(X); },tick:X=>P.car===X.he},
    {o:X=>X.sig>.02?'Stay close to the plane and keep him talking':'Catch up with Rico\'s plane',cp:()=>({x:562,z:240,h:-Math.PI/2}),veh:X=>X.he,vehNm:'the helicopter',vehWhy:'You lost the helicopter. It had a logo on it.',ride:X=>X.he,tg:X=>X.pl&&X.pl.pos,mk:false,calm:true,
      on(X,r){ if(r){ blHeli(X,562,240); blPlane(X); } X.sig=0; X.ln=0; X.go=0; stSay('Wren','He\'s over the harbour, low, going round and round. Get within fifty metres and your phones will connect.'); },
      tick(X,dt){ const a=X.he.pos, b=X.pl.pos, d=hyp(a.x-b.x,a.y-b.y,a.z-b.z); X.sig=clamp(X.sig+(d<62?dt/20:-dt/60),0,1); ST.bar={l:d<62?'Signal':'Signal: get closer',v:X.sig,t:Math.round(X.sig*100)+'%',c:'#1fbf5f',bad:0};
        const S=[[.04,[['Rico','Cuz? CUZ! Oh thank God. How do you land this thing?!']]],[.24,[['Dev','You sold me out, Rico.'],['Rico','She said she\'d clear the eighty! I just had to say where you guys were! She said nobody\'d get hurt!']]],[.48,[['Dev','Goose took a bullet. For me.'],['Rico','...Is he okay?'],['Dev','He\'s feeding geese.'],['Rico','I don\'t know what that means, cuz!']]],[.76,[['Rico','I\'m a bad person, Dev.'],['Dev','You\'re an idiot. It\'s different. Follow me. I\'m going to fly you down.']]]];
        if(X.ln<S.length&&X.sig>=S[X.ln][0]){ stTalk(S[X.ln][1],{wait:.1}); X.ln++; } return X.sig>=1&&!ST.talk.length; },off(){ ST.bar=null; }},
    {o:X=>`Lead Rico down to the island runway: ring ${Math.min((X.k||0)+1,BLG.length)} of ${BLG.length}`,cp:()=>{ const p=playerPos(); return {x:562,z:240,h:-Math.PI/2}; },veh:X=>X.he,vehNm:'the helicopter',vehWhy:'You lost the helicopter. It had a logo on it.',ride:X=>X.he,mk:false,calm:true,
      tg:X=>{ const g=BLG[X.k||0]; return g?{x:g[0],z:g[2]}:null; },b:['Follow me','Fly through the rings. Rico copies whatever you do.'],
      on(X,r){ if(r){ blHeli(X,562,240); blPlane(X); } X.k=0; X.rg=BLG.map((g,i)=>stRing3(g[0],g[1],g[2],Math.atan2(BLG[Math.min(i+1,3)][0]-BLG[Math.max(0,i-1)][0],BLG[Math.min(i+1,3)][2]-BLG[Math.max(0,i-1)][2]))); X.pl.to={x:250,y:54,z:446}; blRings(X); },
      tick(X){ const g=BLG[X.k], a=X.he.pos; if(g&&hyp(a.x-g[0],a.z-g[2])<17&&Math.abs(a.y-g[1])<17){ chime(); X.k++; blRings(X); const p=BLG[X.k-1]; X.pl.to={x:p[0],y:p[1]+4,z:p[2]}; stSay(...[['Rico','Okay! Okay! I went down a bit! On purpose!'],['Dev','Nose level. Ease off the gas. The GAS, Rico, the right hand.'],['Rico','I can see the runway! It\'s so SMALL! Why do they make them so small?!'],['Dev','Wheels straight. Let it come to you. Breathe.']][X.k-1]); if(X.k>=BLG.length){ X.pl.land=1; return true; } } return false; }},
    {o:X=>X.pl&&X.pl.st2?'Land by the plane and go talk to him':'Watch him down',tg:X=>X.pl&&X.pl.pos,r:7,mk:false,cp:false,
      on(X){ X.w=0; },tick(X,dt){ const p=X.pl; if(!p.st2) return false; if(!X.w){ X.w=1; stCast('Rico',p.pos.x+3,p.pos.z+4.5,.4); stSay('Rico','I\'M ALIVE! I landed a PLANE! Cuz, did you SEE that?!'); } if(!ST.mk) ST.mk=mk('#ffc23d'); const n=stN('Rico'); mkAt(ST.mk,n.x,n.z,3,9); return P.mode==='foot'&&hyp(P.x-n.x,P.z-n.z)<4; }},
    stThen((X,next)=>{ const n=stN('Rico')||P, x=n.x, z=n.z; stStage({Dev:[x+2.4,z+1.4],Rico:[x,z]}); stScene(['Rico','Dev'],[
        ['Rico','Goose. Is he really okay?',{shot:'wide'}],
        ['Dev','Goose is fine. You don\'t get to ask about Goose.'],
        ['Rico','It\'s all there. The money. Except twelve hundred. There was a game on.',{shot:'close'}],
        ['Dev','Who is she, Rico? You\'ve met her.'],
        ['Rico','She made me TEA, cuz. White hair, nice coat. She knew my birthday. She asked about you. She said you drive very smoothly.',{shot:'close'}],
        ['Dev','...Connie.',{shot:'close',d:2.6}],
        ['Rico','Connie Vale. You KNOW her?'],
        ['Dev','She was my three o\'clock. I gave her a ride home. "Keep driving, dear."',{shot:'close'}]
      ],()=>stChoose('What about Rico?','He\'s your cousin. He sold you for eighty thousand dollars.',[
        {label:'"Get in the helicopter. Mom made soup."',sub:'Forgive him. He owes you, and he knows it.',fn(){ STORY.f.rico=1; X.rc=1; next(); }},
        {label:'"Keep going, Rico. Don\'t call me."',sub:'Cut him off.',fn(){ STORY.f.rico=2; X.rc=2; next(); }}])); }),
    stThen((X,next)=>{ const n=stN('Rico'), g=X.rc===1; stScene(['Rico','Dev'],g?[
        ['Rico','You mean it?',{shot:'close'}],
        ['Dev','You\'re washing Goose\'s jersey. By hand. And you\'re telling my mother yourself.'],
        ['Rico','...Can I go back in the plane?',{shot:'close'}]]:[
        ['Rico','Okay. Yeah. That\'s fair.',{shot:'close'}],
        ['Rico','Buffalo\'s supposed to be nice. Nobody looks for anybody in Buffalo.'],
        ['Dev','I know, Rico. I remember.',{shot:'close'}]],()=>fadeThen(()=>{ if(P.car) exitCar(true); smHide(n); stPlace({x:-33.6,z:251,h:Math.PI}); next(); },1.4)); })
  ],
  end:'The Commissioner has a name: Connie Vale.',
  won(first){ if(!first) return; const g=STORY.f.rico===1; smLater(8,()=>smTxt('mom',g?'Rico is here. He is doing the dishes. I have not decided yet.':'Rico\'s mother called me crying. I told her you did what you could.')); smLater(16,()=>smTxt('wren','You brought it back with the skids bent. Connie Vale. CONNIE VALE. Dev, I interviewed her. I had her cookies.')); newsPush('Passenger lands own plane at Billy Bishop','"He seemed as surprised as anyone," said ground crew.','City'); }});
function blHeli(X,x,z){ if(X.he&&!X.he.removed&&stOK(X.he)&&hyp(X.he.pos.x-x,X.he.pos.z-z)<3) return X.he; const h=X.he=lkVehicle('heli','#f4f7fb','parked',x,z,-Math.PI/2); h.busy=true; ST.cars.push(h); return h; }
function blPlane(X){ const v=X.pl=lkVehicle('plane','#f2c200','parked',180,470,0); ST.cars.push(v); v.busy=true; v.driver=true; v.pos.y=64; v.sp2=26; v.to=null; v.an=0; dressDriver(v,CAST.Rico.s,CAST.Rico.k,null); poseDriver(v,false);
  v.kin=(p,dt)=>{ p.rpm=1; p.air=!p.st2; if(!p.st2) lkSpin(p,dt); let tx,ty,tz; if(p.land){ const west=Math.abs(angDiff(p.h,-Math.PI/2))<1; if(p.land===1&&p.pos.x>-75&&p.pos.x<110&&Math.abs(p.pos.z-361)<70&&west) p.land=2; if(p.land===2&&p.pos.x<-370&&p.pos.y>2){ p.land=1; stSay('Rico','I MISSED IT! I missed the WHOLE AIRPORT! Going around!'); } tz=361; tx=p.land===1?(west||p.pos.x>150?60:190):p.pos.x-42; ty=p.land===1?30:clamp((p.pos.x+222)*.14,0,30); } /* lines up on the runway, and goes around if he misses it */ else if(p.to){ tx=p.to.x; ty=p.to.y; tz=p.to.z; } else { p.an+=dt*.15; tx=100+Math.sin(p.an)*180; tz=440+Math.cos(p.an)*90; ty=62+Math.sin(p.an*3)*7; }
    const a=angDiff(p.h,Math.atan2(tx-p.pos.x,tz-p.pos.z)), yr=clamp(a*1.2,-.62,.62); p.roll+=(-yr*.8-p.roll)*Math.min(1,dt*2); if(p.land&&p.pos.y<1.2&&p.pos.x<-190){ p.sp2=Math.max(0,p.sp2-dt*5.5); p.roll*=1-dt*4; if(p.sp2<=.2&&!p.st2){ p.st2=1; p.rpm=0; p.driver=false; poseDriver(p,false); } }
    if(!p.st2) p.h+=yr*dt; const vy=clamp(ty-p.pos.y,-6.5,6); p.pos.x+=Math.sin(p.h)*p.sp2*dt; p.pos.z+=Math.cos(p.h)*p.sp2*dt; p.pos.y=Math.max(lkFloor(p.pos.x,p.pos.z,p.pos.y+.3),p.pos.y+vy*Math.min(1,dt*1.6)*(p.st2?0:1)); p.vx=Math.sin(p.h)*p.sp2; p.vz=Math.cos(p.h)*p.sp2; p.spd=p.sp2; p.pitch+=(clamp(vy*.03,-.14,.14)-p.pitch)*Math.min(1,dt*2); p.mesh.rotation.set(-p.pitch,p.h,p.roll); }; return v; }
function blRings(X){ X.rg.forEach((m,i)=>{ m.visible=i>=X.k; m.material.opacity=i===X.k?.9:.3; m.material.color.set(i===X.k?'#ffc23d':'#8fd0ff'); }); }

// ================= 17. Dead Air =================
const DAW={x:572,z:246};
mission_({id:'air',name:'Dead Air',who:'mom',need:['blood'],at:{x:-250.4,z:-112,h:-Math.PI/2},reward:5000,
  desc:'The six o\'clock news cut to black in the middle of Wren\'s sentence.',
  offer(){ newsPush('CP6 broadcast interrupted','Anchor Wren Okafor\'s live report on "a name you all know" cut to a test pattern at 6:02 pm. The station blames a squirrel.','Breaking'); stRing('mom',[['Mom','Dev. The girl on the news. The screen went black and I heard her scream.'],['Dev','You watch Wren?'],['Mom','Every night. Come to the store. Bring the mechanic.']]); },
  intro(done){ stStage({Dev:[-249,-114.6],Mom:[-250.8,-112.2],Mari:[-248.8,-110]}); stScene(['Mom','Dev','Mari'],[
      ['Mom','She was about to say the name. On the television. Then black.',{to:'Dev',shot:'wide'}],
      ['Mari','Her station van\'s got a tracker. I fixed its brakes once. It\'s in the Port Lands, and it\'s not moving.',{to:'Dev'}],
      ['Dev','Then that\'s where she is. Mom, stay here, lock the door.',{to:'Mom'}],
      ['Mom','Dev. Bring that girl here. To me.',{to:'Dev',shot:'close'}],
      ['Dev','You don\'t even know her.',{to:'Mom'}],
      ['Mom','Bring her here.',{to:'Dev',shot:'close',still:true}]
    ],()=>{ smHide(stN('Mom')); done(); }); },
  steps:X=>[
    {o:'Drive to the Port Lands with Mari',tg:{x:540,z:240},r:14,mk:false,cp:()=>({x:-248.8,z:-115,h:0}),on(){ stDevCar(-236.3,-112,0); stCast('Mari',-246.6,-110,0,{mode:'ally'}); daSet(); stTalk([['Mari','Your mom okay? She went the colour of primer.'],['Dev','She does that whenever I say the name Okafor.'],['Mari','It\'s YOUR name.'],['Dev','I know.'],['Mari','...You\'ve really never asked?'],['Dev','I asked once. I was eight. She made me a sandwich and didn\'t talk until Thursday.']],{wait:2,car:true}); },tick:()=>hyp(playerPos().x-562,playerPos().z-214)<60},
    {o:()=>gLeft(ST.gs)?`Fight your way to Wren: ${gLeft(ST.gs)} left`:'Untie Wren',tg:DAW,r:2.4,mk:false,cp:true,calm:true,b:['Dead air','Wren is by the water, behind the containers. Mari has your back.','red'],
      on(X,r){ if(r||!ST.gs.length) daSet(); stCast('Mari',P.x-2,P.z+2,0,{mode:'ally'}); if(melee(P.weapon)) stArm('smg',180); stSay('Mari','Twelve of them. I counted. I\'m good at counting now, I\'ve been robbed.'); },
      always(X){ const L=gLeft(ST.gs); if(L<=5&&!X.rf){ X.rf=1; stDropOff({x:500,z:236,h:Math.PI/2},545,236,3,{chase:true,hp:85}); } },
      hint:()=>!gLeft(ST.gs)&&hyp(P.x-DAW.x,P.z-DAW.z)<2.6?`${btnK('use')} untie Wren`:null,use(){ if(gLeft(ST.gs)||P.mode!=='foot'||hyp(P.x-DAW.x,P.z-DAW.z)>2.6) return false; stGo(ST.i+1); return true; },tick(){ if(!gLeft(ST.gs)&&!ST.mk) ST.mk=mk('#ffc23d'); if(ST.mk) mkAt(ST.mk,DAW.x,DAW.z,2.2,9); return false; },mm(c,k,dot){ gDots(c,k,ST.gs); dot(DAW.x,DAW.z,'#ffc23d',4.5); }},
    stThen((X,next)=>{ stStage({Dev:[DAW.x-2.2,DAW.z-.6],Wren:[DAW.x,DAW.z]}); const n=stN('Wren'); stCast('Mari',DAW.x-3.4,DAW.z+2,1,{mode:'still'}); stScene(['Wren','Dev','Mari'],[
        ['Wren','Took you long enough. I said her name, Dev. I got as far as "Conn".',{to:'Dev',shot:'wide'}],
        ['Dev','Are you hurt?',{to:'Wren'}],
        ['Wren','Only professionally. They never asked me what I know. They asked me what my FATHER knew.',{to:'Dev',shot:'close'}],
        ['Bellamy','This is the police! Put down the reporter and step away from the water!',{shot:'wide',start(){ const b=stCast('Bellamy',DAW.x-26,DAW.z-14,1); stLook(b,n); },to:'Wren'}],
        ['Wren','Bellamy. He called it in himself. As a kidnapping. With you as the kidnapper.',{to:'Dev'}],
        ['Dev','Of course he did. Can you run?',{to:'Wren'}],
        ['Wren','I\'m a reporter. Running is most of it.',{to:'Dev',shot:'close'}]
      ],()=>{ smHide(stN('Bellamy')); next(); }); }),
    {o:()=>WA.stars?'Lose the police':'Bring Wren to Becky\'s Variety',tg:{x:-246.4,z:-112},r:6,cp:()=>({x:DAW.x-3,z:DAW.z-3,h:Math.PI}),clear:true,b:['Wanted for kidnapping','Get Wren out of here.','red'],
      on(X){ ST.gs.length=0; const v=stDevCar(DAW.x-12,DAW.z-9,-Math.PI/2); stCast('Wren',DAW.x-1,DAW.z-1,0,{mode:'ally'}); stCast('Mari',DAW.x-4,DAW.z,0,{mode:'ally'}); stSeat(v,stN('Wren'),0); stSeat(v,stN('Mari'),1); enterNow(v,true); addStars(4,'Kidnapping',1,4);
        stTalk([['Wren','Connie Vale. The charity lady. She cuts ribbons. She cut the ribbon on my JOURNALISM SCHOOL.'],['Dev','She asked me if I liked my job.'],['Mari','She sent my shop a fruit basket.'],['Wren','Where are we going?'],['Dev','My mom wants to meet you.'],['Wren','Your MOM? Now?'],['Dev','She wasn\'t asking.'],['Wren','What\'s her name?'],['Dev','Becky.'],['Wren','...My dad had a Becky. In his address book. Just "Becky", and a Kensington number. I called it once when I was fifteen. I hung up.']],{wait:3,car:true}); }},
    stThen((X,next)=>{ fadeThen(()=>{ stStage({Dev:[-248.8,-115],Mom:[-250.8,-112],Wren:[-248.4,-110.8]}); stLook(stN('Mom'),stN('Wren')); stLook(stN('Wren'),stN('Mom')); P.h=.4; stScene(['Mom','Wren','Dev'],[
        ['Mom','Come into the light. ...Oh. You have his ears.',{to:'Wren',shot:'close'}],
        ['Wren','I\'m sorry?',{to:'Mom',shot:'close'}],
        ['Mom','Samuel\'s ears. Dev has them too. Show her, Dev.',{to:'Wren'}],
        ['Dev','Mom. What are you saying?',{to:'Mom',shot:'close'}],
        ['Mom','He had two families. He was a good engineer and a terrible calendar.',{to:'Dev'}],
        ['Mom','I told you he left, because leaving is easier to hate. He didn\'t leave. He died in that tunnel, Dev. You were three.',{to:'Dev',shot:'close'}],
        ['Wren','You\'re my brother.',{to:'Dev',shot:'close',d:2.8}],
        ['Dev','I\'m your brother. ...You made me leave my phone in the car.',{to:'Wren',shot:'close'}],
        ['Mom','He mailed me this the week before. I never played it. I was too angry. Then I was too afraid.',{to:'Wren'}],
        {d:6,from:[-246.6,1.9,-114.4],to:[-247,1.75,-113.8],look:[-250.2,1.4,-112],fov:36,who:'Samuel, on tape',text:'"Becky. They keep saying the Relief Line is late. It isn\'t late. I\'ve been down there. It isn\'t late. It\'s full."',start(){ stSfx('hangup'); }},
        ['Wren','Full of what?',{to:'Mom',shot:'close'}],
        ['Dev','Forty years of everybody\'s money.',{to:'Wren',shot:'close'}]
      ],next); },1.2); })
  ],
  end:'Wren Okafor is your sister. And the Relief Line is full.',
  won(first){ if(!first) return; smLater(8,()=>smTxt('wren','I always wanted a brother. I pictured someone taller.')); smLater(18,()=>smTxt('mom','She is staying for dinner. She eats. You could learn from her.')); }});
function daSet(){ for(const [x,z,h] of [[548,224,-1],[552,200,-1.4],[566,218,-1.5],[574,206,3],[572,232,3],[564,240,-1.2],[580,240,-1.5],[592,236,-1.5],[578,220,-2],[560,188,-.8],[586,248,-1.6],[540,214,-1]]) stG(x,z,h,{r:32,hp:85}); const n=stCast('Wren',DAW.x,DAW.z,Math.PI,{mode:'still'}); n.AL.rotation.x=n.AR.rotation.x=.5; }

// ================= 18. Serve and Protect =================
const SPL={x:-200,z:-44};
// Keep Bellamy talking: [what he says, [[your line, effect, his reaction], ...]]
const SPQ=[
  ['You\'ve got nerve, Okafor. Every cruiser in the city has your picture. Give me one reason.',[['"I want to work for her. Like you do."',1,'Like I do. Ha. Nobody works for her like I do.'],['"I\'ve got a wire on and I want you to say hi."',-2,'...Funny. You\'re a funny guy.'],['"You\'re a disgrace to that uniform."',-1,'This uniform has a cottage in Muskoka.']]],
  ['She doesn\'t hire. She collects. What makes you think she wants you?',[['"She tipped me five hundred dollars."',1,'Five hundred? I got a pen. Nineteen years, I got a PEN.'],['"Because I robbed her streetcar."',-1,'That was YOU? I did eleven hours of paperwork on that.'],['"What did she pay you to lose a tunnel report?"',-1,'Who told you about a report?']]],
  ['I\'ve carried that woman for nineteen years. Plates, addresses, accidents. You know what I get? A fruit basket.',[['"Accidents. That must have been the hard part."',2,'Only the first one. The engineer. He had it all on paper. I just had to... turn off a light.'],['"At least it\'s fruit."',0,'It\'s mostly pears. Nobody likes pears.'],['"So you\'re a murderer."',-2,'That\'s a big word for a fella in a ball cap.']]],
  ['You know what I think? I think she\'s old, and somebody should be ready. Somebody with a badge.',[['"Where does she keep it all? If you were ready, I mean."',2,'Under King and Sherbourne. The station that never opens. Best vault in Canada, and the taxpayers DUG it.'],['"You? You\'d lose it in a week."',-1,'I\'ve lost nothing in nineteen years. Except the engineer.'],['"Say that again, a little louder."',-2,'...Why would I say it louder?']]]];
mission_({id:'serve',name:'Serve and Protect',who:'wren',need:['air'],at:{x:-112,z:-9.8,h:0},reward:8000,
  desc:'Get Staff Sergeant Bellamy to say it out loud, on tape.',
  offer(){ smTxt('wren','I can\'t put a dead man\'s cassette on the air. I need a living man saying it. Bellamy likes to talk. City Hall, brother.'); },
  intro(done){ stStage({Dev:[-113.6,-10.6],Wren:[-110.8,-10],Goose:[-112.4,-12.6]}); stLook(stN('Goose'),{x:P.x,z:P.z}); stScene(['Wren','Dev','Goose'],[
      ['Wren','This is a microphone. It goes under the jacket. Don\'t hug anybody.'],
      ['Dev','What do I say to him?'],
      ['Wren','As little as you can. Men like Bellamy have been waiting years for somebody to be impressed. Agree with him. Let him be the smart one.',{shot:'close'}],
      ['Goose','And if he finds it, I\'m right around the corner, Dev. Doctor says I can\'t lift anything heavy. So I brought the light one.',{to:'Dev'}],
      ['Dev','Goose, is that a ROCKET LAUNCHER?',{to:'Goose',shot:'close'}],
      ['Goose','I only ever point it.',{to:'Dev',shot:'close'}]
    ],()=>{ smHide(stN('Wren')); smHide(stN('Goose')); done(); }); },
  steps:X=>[
    {o:'Meet Bellamy in the lot in Chinatown',tg:{x:SPL.x+2.6,z:SPL.z},r:2.6,foot:true,cp:true,on(X){ stDevCar(-100,-4.6,-Math.PI/2); spvSet(X); }},
    stThen((X,next)=>{ X.tr=3; X.sec=0; stStage({Dev:[SPL.x+2.6,SPL.z],Bellamy:[SPL.x,SPL.z]}); const b=stN('Bellamy'); const ask=i=>{ if(i>=SPQ.length||X.tr<=0){ spvEnd(X,next); return; } const q=SPQ[i]; stScene(['Bellamy','Dev'],[['Bellamy',q[0],{shot:i?'close':'wide'}]],()=>stChoose('Keep him talking',`Bellamy: "${q[0]}"`,q[1].map(([l,e,r])=>({label:l,fn(){ X.tr=Math.min(6,X.tr+e); if(e>=2) X.sec++; toast(e>0?'He likes that':e<0?'He didn\'t like that':'...',e>0?'green':e<0?'red':''); stScene(['Dev','Bellamy'],[['Dev',l.replace(/"/g,''),{shot:'over',d:2.4}],['Bellamy',r,{shot:'close'}]],()=>ask(i+1)); }})))); }; ask(0); },{cp:()=>({x:SPL.x+2.6,z:SPL.z,h:-Math.PI/2})}),
    {o:'Stop Bellamy\'s armoured car',cp:()=>({x:SPL.x+3,z:SPL.z+6,h:0}),calm:true,tg:X=>P.mode==='car'&&X.ar?X.ar.pos:devCar.pos,mk:false,b:['He found the wire','Goose has a truck and something in the back for you. Don\'t let Bellamy reach the Commissioner.','red'],
      on(X,r){ const v=X.ar=stCar('armored','#1d2c4f',{x:-236.4,z:-64,h:Math.PI},{hp:430}); X.h1=v.hp; X.far=0; X.go=0; const t=X.tk=stCar('pickup','#1f3f8f',{x:-236.2,z:-26,h:Math.PI},{hp:420,arm:.7}); t.tune=1.3; stSeat(t,stCast('Goose',0,0,0,{mode:'ally'}),0); enterNow(t,true); P.owned.smg=true; P.ammo.smg=Math.max(P.ammo.smg||0,240); P.owned.rpg=true; P.ammo.rpg=Math.max(P.ammo.rpg||0,4); setWeapon('smg');
        X.pts=[[-236,-156],[-316,-160],[-316,-236],[-76,-240],[-76,-316],[84,-320],[84,-84],[-156,-84],[-164,76],[76,84],[84,156],[-316,156],[-316,-236],[-76,-240]]; stTalk([['Goose','Rocket launcher\'s in the back if you want to hop out and use it. No pressure.'],['Dev','You said you only point it!'],['Goose','I do. You\'re the one with the trigger issues.']],{wait:2.5}); },
      tick(X,dt){ const v=X.ar; if(!v||v.removed){ stFail('Bellamy got away.'); return false; } const pp=playerPos(), d=hyp(v.pos.x-pp.x,v.pos.z-pp.z); if(!X.go){ X.go=1; stPath(v,X.pts,18); dressDriver(v,CAST.Bellamy.s,CAST.Bellamy.k,CAST.Bellamy.cap); X.cop=0; } v.fast=d>75?13:d<18?20:17; X.far=d>230?X.far+dt:0; if(X.far>7){ stFail('Bellamy got away.'); return false; }
        if(ST.t>9&&!X.cop){ X.cop=1; addStars(2,'Officer needs assistance',1,2); stSay('Bellamy','All units! Crazy man in a ball cap! He has a GOOSE!'); } if(ST.t>30&&X.cop===1){ X.cop=2; X.L=stHunt(1); } if(X.L&&X.L.length) stHuntLeft(X.L);
        const k=(v.hp-X.h1*.12)/(X.h1*.88); ST.bar={l:'Bellamy\'s truck',v:k,c:'#5b8cff',bad:0}; return k<=0||!!v.wrecked||!!v.deadDriver||!!v.sink; },
      off(X){ ST.bar=null; const v=X.ar; if(v&&!v.removed){ v.ai='none'; v.path=null; v.driver=false; v.vx*=.2; v.vz*=.2; } ST.crew=false; }},
    stThen((X,next)=>{ clearStars(); for(const o of officers) if(o.active&&!o.dead) retireOfficer(o); fadeThen(()=>{ clearStars(); const x=SPL.x, z=SPL.z; stStage({Dev:[x+2.6,z+1.2],Bellamy:[x,z],Wren:[x+1.2,z+3.4]}); stN('Bellamy').mode='hands'; stN('Bellamy').AL.rotation.x=stN('Bellamy').AR.rotation.x=-2.8; stLook(stN('Wren'),stN('Bellamy')); stScene(['Wren','Bellamy','Dev'],[
        ['Wren','Staff Sergeant Walter Bellamy. You\'re live on CP6. The engineer had a name. Do you remember it?',{to:'Bellamy',shot:'wide'}],
        ['Bellamy','...I want a lawyer.',{to:'Wren',still:true,shot:'close'}],
        ['Wren','Samuel Okafor. He was my father.',{to:'Bellamy',shot:'close'}],
        ['Dev','Ours.',{to:'Bellamy',shot:'close',d:2.4}],
        ['Bellamy','She won\'t run, you know. She doesn\'t have to. She\'ll just close the tunnel and pour the concrete. Friday.',{to:'Dev',still:true}],
        ['Dev','Then we\'d better rob it on Thursday.',{to:'Wren',shot:'close'}]
      ],next); },1.4); })
  ],
  end:'Bellamy is finished. The concrete goes in on Friday.',
  won(first){ if(!first) return; newsPush('Staff Sgt. Bellamy arrested live on CP6','"Accidents" tape has been played 9 million times. Police chief: "We are as shocked as you are, and we would like our cottage back."','Breaking'); smLater(8,()=>smTxt('rook','Thursday. I have waited forty years for a Thursday like this one. Come to the laundromat.')); }});
function spvSet(X){ stCast('Bellamy',SPL.x,SPL.z,Math.PI/2); X.bc=stCar('sedan','#20242c',{x:SPL.x-5,z:SPL.z-3,h:.3}); }
function spvEnd(X,next){ if(X.tr<=0){ stScene(['Bellamy','Dev'],[['Bellamy','You ask strange questions for a fella who wants a job. Hold still. What\'s under the jacket?',{shot:'close'}]],()=>stFail('He shut up before you got anything.')); return; }
  stScene(['Bellamy','Dev'],[['Bellamy','You\'re a good listener. You know who else was? The en... what\'s that clicking?',{shot:'close'}],['Dev','That\'s my heart. I have a condition.'],['Bellamy','That\'s a MICROPHONE.',{shot:'close',d:2.2}]],()=>{ X.conf=X.sec; smHide(stN('Bellamy')); if(X.bc) stDrop(X.bc); next(); }); }
