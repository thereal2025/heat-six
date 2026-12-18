// Heat Six · more doors that open on the street: Grange Pharmacy by Hospital Row, Six Spirits (beer, wine, spirits) in the Financial
// District, Augusta Bakery in Kensington Market and The Harbour Grand, a hotel with a lobby you can walk around and rooms by the night.
// (Where they stand: js/01-core.js. Their goods, kinds and Classic insides: js/09-shops.js. This file: the new look and the front desk.)

// ---- what the new goods look like in your hand, and what they do for your diet ----
Object.assign(FOODK,{beer:{m:'can',g:'can',dr:1,c:['#c8a02a','#e8e8e8']},wine:{m:'champ',g:'bottle',dr:1,n:3,c:['#2a0d12','#efe6d2','#5a1020']},icewine:{m:'champ',g:'bottle',dr:1,n:2,c:['#c98a1a','#1d1a17','#e6c068']},
  vitamins:{m:'bottle',g:'bottle',c:['#f4f1ea','#e86a1a','#f4f4f4'],n:1},protein:{m:'pastry',g:'sandwich',c:['#5a3a22'],n:2},
  croissant:{m:'pastry',g:'sandwich',c:['#d99a4a'],n:2},cinnamon:{m:'donut',g:'donut',c:['#c98a4a','#f4efe2'],n:3}});
if(!SMENU.pharm.includes('pills')) SMENU.pharm.splice(1,0,'pills');
Object.assign(DIET,{beer:[-2,210],wine:[-2,600],icewine:[-2,450],champ:[-2,500],vitamins:[5,0],protein:[3,210],croissant:[-1,330],cinnamon:[-3,560]});

// ---- signs in the rooms (the picture sheet is full, so these get a little one of their own) ----
const PSIGN={c:document.createElement('canvas'),rows:{pharm:0,liquor:1,bakery:2,hotel:3}}; PSIGN.c.width=1024; PSIGN.c.height=512;
PSIGN.tex=new THREE.CanvasTexture(PSIGN.c); PSIGN.tex.anisotropy=MAXANI;
PSIGN.mat=new THREE.MeshBasicMaterial({map:PSIGN.tex}); PSIGN.mat.userData.glow=1.1;
function psignDraw(){ const x=PSIGN.c.getContext('2d'), R=[['#1f9a6b','#ffffff','PHARMACY','✚  first aid · vitamins · health'],['#1d1a17','#e6c068','WINE · BEER · SPIRITS','Ontario wines · craft beer · ID required'],
    ['#8a3a1f','#f3e9d8','FRESH EVERY MORNING','butter tarts · cinnamon buns · croissants'],['#141b26','#e6c068','THE HARBOUR GRAND','reception · since 1928']];
  R.forEach(([bg,fg,t,s],i)=>{ const y=i*128; x.fillStyle=bg; x.fillRect(0,y,1024,128); x.fillStyle=fg; x.fillRect(14,y+12,996,3); x.fillRect(14,y+113,996,3);
    x.textAlign='center'; x.textBaseline='middle'; x.font='64px Anton, Impact, sans-serif'; x.fillText(t,512,y+56,960); x.font='800 20px Archivo, sans-serif'; x.globalAlpha=.85; x.fillText(s,512,y+97,940); x.globalAlpha=1; });
  PSIGN.tex.needsUpdate=true; }
psignDraw(); if(document.fonts&&document.fonts.ready) document.fonts.ready.then(psignDraw);
function placeSign(R,k,u,y,v,w,h,face){ (R.psigns||(R.psigns=[])).push([PSIGN.rows[k],u,y,v,w,h,face]); }
{ const RM=roomMake; roomMake=function(S){ const R=RM(S); if(R&&R.G&&R.psigns){ for(const [row,u,y,v,w,h,face] of R.psigns){ const g=new THREE.PlaneGeometry(w,h), uv=g.attributes.uv;
      for(let i=0;i<uv.count;i++) uv.setY(i,1-(row+(1-uv.getY(i)))/4); const m=new THREE.Mesh(g,PSIGN.mat); m._noHD=true; m.userData.room=1; const a=R.ang(face); m.position.set(R.sg*u+Math.sin(a)*.03,y,v+Math.cos(a)*.03); m.rotation.y=a; R.G.add(m); } } return R; }; }

// ---- pieces ----
const PP={
  loaf:(b)=>{ ball(b,0,.065,0,.15,.075,.08,'#c98a3c',kL,10,6); for(let i=0;i<3;i++) bq(b,-.07+i*.07,.135,0,.014,.004,.11,'#e8c48a',kL); },
  bagu:(b)=>{ turn(b,0,0,0,[[0,.17],[.02,.19],[.20,.21],[.22,.215]],'#8a5a34',kW,12); for(let i=0;i<7;i++){ const a=i/7*TAU; rod(b,[Math.sin(a)*.08,.12,Math.cos(a)*.08],[Math.sin(a)*.12,.68,Math.cos(a)*.12],.03,'#d9a256',kL,6); } },
  col:(b,h)=>{ turn(b,0,0,0,[[0,.36],[.18,.36],[.24,.31],[h-.3,.29],[h-.24,.35],[h,.37]],'#e9e3d6',RK.marble,20); },
  cart:(b)=>{ const g='#c9a227'; bx(b,0,.12,0,1.0,.04,.55,'#7a1f2e',kF,.01); for(const x of [-.46,.46]) for(const z of [-.24,.24]) cy(b,x,0,.1,z,.05,'#17181a',kB,8);
    for(const x of [-.48,.48]) tube(b,[[x,.14,0],[x,1.7,0]],.02,g,kC,8); tube(b,[[-.48,1.7,0],[-.3,1.86,0],[.3,1.86,0],[.48,1.7,0]],.02,g,kC,8); rod(b,[-.48,1.6,0],[.48,1.6,0],.014,g,kC,6);
    bx(b,-.15,.42,0,.6,.56,.4,'#2b3440',kL,.04); bx(b,.2,.34,.02,.48,.4,.34,'#7a3a12',kL,.04); bx(b,-.05,.86,0,.5,.32,.3,'#1f4e8c',kL,.04); },
  bell:(b)=>{ turn(b,0,0,0,[[0,.06],[.01,.06],[.02,.05],[.06,.045],[.075,.02],[.085,.008]],'#c9a227',kC,14); },
  wine:(b,L,n)=>{ const R=seedR(n); for(let r=0;r<3;r++) for(let x=-L/2+.07;x<L/2-.05;x+=.1){ const c=['#3a0f18','#1d3b22','#2a1a10','#e8dcb0'][R()*4|0]; rod(b,[x,.1+r*.17,-.12],[x,.1+r*.17,.12],.034,c,kG,8); turn(b,x,.1+r*.17-.035,.13,[[0,.012],[.06,.012]],'#c9a227',kM,6); } }
};
for(const k in PP){ const f=PP[k]; PP[k]=(...a)=>piece('pp_'+k+JSON.stringify(a),b=>f(b,...a)); }

// ================= the rooms =================
ROOMF.pharm=function(R,S,K){ const e=R.hw-.3, D=R.D;
  shell(R,{f:[RK.tile,'#e6e9ea'],w:[RK.paint,'#f4f6f7'],low:[RK.paint,'#1f9a6b',.35],c:[RK.ceil,'#f4f6f7'],skirt:'#1f9a6b'}); lights(R,RP.panel(1.2,.6),grid([-3.2,0,3.2],[2.6,5.6,8.6]),{k:24,at:[[-2.6,3.2],[2.8,3.2],[-2.6,7.6],[2.8,7.6]]},[.95,.98,1]);
  counter(R,-5.7,-.8,D-3.6,D-2.9,1.05,'#e9edef',kG,'#1f9a6b',{tk:kG,led:'#7dffcf'}); R.put(RP.till(),-2.35,D-3.25,1.05,'b').pic('till',-2.35,1.40,D-3.213,.32,.22,'b',1).put(RP.cups(),-4.6,D-3.15,1.05,'f',.7);
  R.put(RP.wallrack(4.6,1.6,81,'box'),-3.35,D-.50,1.0,'f'); R.box(-5.6,-.95,D-.72,D-.34,0,1.0,'#e9edef',kG); for(let i=0;i<5;i++) R.box(-5.55+i*.93,-4.70+i*.93,D-.735,D-.72,.10,.94,'#dfe5e8',kG,.006); placeSign(R,"pharm",-3.35,3.0,D-.34,3.6,.45,"f");
  R.put(RP.gond(4.1,91),1.65,4.3,.03,'r').put(RP.gond(4.1,92),4.05,4.3,.03,'r').put(RP.fridge(3,.9,93),3.1,D-.68,.03,'f').pic('s_cold',3.1,2.32,D-1.02,2.4,.24,'f',1);
  R.box(-e+.02,-e+.05,2.0,6.8,.5,2.3,'#1f9a6b',kG,.004).put(RP.wallrack(4.4,1.5,94,'box'),-e+.32,4.4,.55,'r').put(RP.bin('#1f9a6b'),-1.75,.75,.03,'f').put(RP.dome(),0,6.8,R.H-.08,'f');
  R.box(-1.1,1.1,.5,1.7,.03,.045,'#2a2c30',RK.carpet,.004).pic('clock',.35,3.55,D-.335,.42,.42,'f'); doorIn(R,'#c9ced3','s_open'); };
ROOMF.liquor=function(R,S,K){ const e=R.hw-.3, D=R.D;
  shell(R,{f:[RK.board,'#5a4334'],w:[RK.brick,'#7a4a38'],low:[RK.panel,'#2a2420',1.0],c:[RK.ceil,'#3a302a'],rail:'#b5892f',skirt:'#1b1714'}); lights(R,RP.panel(1.2,.6),grid([-3.2,0,3.2],[2.6,5.6,8.6]),{k:20,at:[[-2.6,3.2],[2.8,3.2],[-2.6,7.6],[2.8,7.6]]},[1,.88,.7]);
  counter(R,-5.7,-.8,D-3.6,D-2.9,1.05,'#3b2a1e',kW,'#2a2420',{tk:kG,led:'#ffcf8a',pan:'#4a3424'}); R.put(RP.till(),-2.35,D-3.25,1.05,'b').pic('till',-2.35,1.40,D-3.213,.32,.22,'b',1);
  R.box(-5.6,-.95,D-.37,D-.33,0,2.6,"#2a2018",kW,.006).box(-5.64,-5.56,D-.66,D-.33,0,2.6,"#3b2a1e",kW,.004).box(-.99,-.91,D-.66,D-.33,0,2.6,"#3b2a1e",kW,.004).box(-5.6,-.95,D-.37,D-.35,.42,2.3,"#ffcf8a",RK.lamp,0); for(const y of [.5,1.0,1.5,2.0]){ R.box(-5.6,-.95,D-.66,D-.37,y-.03,y,"#3b2a1e",kW,.004).put(RP.spirits(4.5,Math.round(y*13)),-3.3,D-.5,y,"f"); } placeSign(R,"liquor",-3.3,3.0,D-.34,3.6,.45,"f");
  R.box(e-.04,e,1.2,D-1.4,0,2.4,"#2a2018",kW,.006).box(e-.42,e,1.16,1.24,0,2.4,"#3b2a1e",kW,.004).box(e-.42,e,D-1.44,D-1.36,0,2.4,"#3b2a1e",kW,.004).box(e-.42,e,1.2,D-1.4,2.36,2.42,"#3b2a1e",kW,.004); for(const y of [.1,.62,1.14,1.66]){ R.box(e-.42,e-.04,1.2,D-1.4,y-.03,y,"#3b2a1e",kW,.004).put(PP.wine(D-2.8,Math.round(y*29)),e-.22,(1.2+D-1.4)/2,y,"l"); }
  for(const u of [1.65,4.05]){ R.box(u-.36,u+.36,2.2,6.4,0,.12,'#1b1714',kB).box(u-.03,u+.03,2.2,6.4,.12,1.6,'#3b2a1e',kW); for(const y of [.35,.8,1.25]){ R.box(u-.36,u+.36,2.2,6.4,y-.03,y,'#3b2a1e',kW,.004); for(const s of [-1,1]) R.put(RP.spirits(4.0,Math.round(u*7+y*11+s)),u+s*.18,4.3,y,s<0?'l':'r'); } }
  R.put(RP.fridge(3,.9,95),3.1,D-.68,.03,'f').pic('s_cold',3.1,2.32,D-1.02,2.4,.24,'f',1).put(RP.dome(),0,6.8,R.H-.08,'f').box(-1.1,1.1,.5,1.7,.03,.045,'#2a2c30',RK.carpet,.004); doorIn(R,'#2a2420','s_open'); };
ROOMF.bakery=function(R,S,K){ const e=R.hw-.3, D=R.D, H=R.H;
  shell(R,{f:[RK.tile,'#d9c4a8'],w:[RK.paint,'#f3e9d8'],low:[RK.tile,'#ffffff',1.2],c:[RK.paint,'#f7efe2'],rail:'#b5542f',railK:kG}); lights(R,RP.panel(1.2,.6),grid([-3.2,0,3.2],[2.6,6.2]),{k:20,at:[[-2.6,3],[2.8,3],[0,7]]},[1,.9,.75]);
  counter(R,-5.7,3.4,D-3.8,D-3.1,1.05,'#8a5a34',kW,'#e9e4d8',{slat:'#a8703f',led:'#ffd9a0'}); for(const u of [-4.55,-2.8]) R.put(RP.case(),u,D-3.42,1.05,'f').put(RP.donuts(),u,D-3.42,1.06,'f');
  R.put(RP.till(),-1.0,D-3.45,1.05,'b').pic('till',-1.0,1.40,D-3.413,.32,.22,'b',1).put(RP.espresso(),1.9,D-3.42,1.05,'b').put(RP.cups(),.7,D-3.35,1.05,'f').put(RP.tip(),-.2,D-3.45,1.05,'f');
  R.box(-5.6,5.6,D-.37,D-.33,0,2.5,"#6b4a2f",kW,.006); for(const u of [-5.62,-1.9,1.9,5.62]) R.box(u-.04,u+.04,D-.66,D-.33,0,2.5,"#5a3a22",kW,.004); for(let r=0;r<4;r++){ const y=.42+r*.52; R.box(-5.6,5.6,D-.66,D-.37,y-.03,y,"#5a3a22",kW,.004); for(let u=-5.25;u<5.3;u+=.42) if(Math.abs(Math.abs(u)-1.9)>.2) R.put(PP.loaf(),u,D-.5,y,"f",.9+((u*7+r)&1)*.1); }
  placeSign(R,"bakery",0,3.0,D-.34,3.6,.45,"f"); R.put(PP.bagu(),e-.4,D-4.4,.03,'f').put(PP.bagu(),e-.4,D-5.0,.03,'f');
  for(const [u,v] of [[-3.2,2.4],[1.6,2.4]]){ R.put(RP.tableR('#f4f1ea',kG),u,v,.03,'f'); for(const s of [-1,1]) R.put(RP.chair('#6b4a2f'),u+s*.9,v,.03,s<0?'r':'l'); }
  for(const u of [-3.5,0,3.5]) R.put(RP.pend('#b5542f',.9),u,5.0,H-.9,'f'); R.put(RP.ficus(),-e+.5,1.0,.03,'f').pic('post2',-e+.04,2.3,5.0,.75,1.0,'r').pic('clock',e-.04,2.6,5.0,.42,.42,'l'); doorIn(R,'#8a5a34','s_open'); };
ROOMF.hotel=function(R,S,K){ const hw=R.hw, D=R.D, H=R.H, e=hw-.3, bw=D-.33, gold='#c9a227';
  shell(R,{f:[RK.marble,'#ece7de'],w:[RK.panel,'#2a3446'],low:[RK.marble,'#d9d2c6',1.2],c:[RK.paint,'#f4efe6'],crown:gold,skirt:'#1e2a3a'});
  R.box(-2.2,2.2,1.2,D-4.6,.03,.042,'#7a1f2e',RK.carpet,.004); for(const s of [-1,1]) R.box(s*2.2-.06,s*2.2+.06,1.2,D-4.6,.042,.046,gold,kM,0);
  counter(R,-3,3,D-3.6,D-2.9,1.1,'#3b2a1e',kW,'#e9e3d6',{pan:'#4a3424',led:'#ffcf8a'}); R.put(RP.till(),-1.2,D-3.25,1.1,'b').put(RP.laptop(),1.2,D-3.2,1.1,'b').put(PP.bell(),0,D-3.5,1.1,'f').put(RP.lamp(),2.5,D-3.2,1.1,'f',.8);
  R.box(-3.2,3.2,bw-.05,bw,.9,3.6,'#1b1c1f',kW,.006).box(-3.3,3.3,bw-.07,bw,3.6,3.7,gold,kM,.006); placeSign(R,'hotel',0,2.75,bw-.06,4.2,.53,'f');
  for(const s of [-1,1]){ const u=s*(hw-2.4); R.box(u-1,u+1,bw-.06,bw,0,2.6,'#a9aeb4',RK.steel,.006).box(u-.01,u+.01,bw-.07,bw-.06,0,2.6,'#22262d',kB,0).box(u-1.12,u+1.12,bw-.08,bw,2.6,2.82,gold,kM,.006).box(u-.25,u+.25,bw-.09,bw-.08,2.95,3.1,'#ffcf8a',RK.lamp,0).box(u+s*1.3-.06,u+s*1.3+.06,bw-.09,bw-.08,1.1,1.3,gold,kC,.004);
    R.put(RP.sofa(2.4,'#7a1f2e',gold),s*5.2,3.8,.03,'b').put(RP.coffeeT('#3b2a1e'),s*5.2,5.4,.03,'f').put(RP.floorlamp(),s*(e-.5),3.2,.03,'f').put(RP.ficus(),s*(e-.5),1.0,.03,'f',1.3).put(RP.ficus(),s*(e-.5),D-4.2,.03,'f',1.3).lamp(s*(e-.5),3.2,1.7,4,[1,.78,.48],6,-2);
    for(const v of [2.2,D-5.2]) R.put(PP.col(H),s*3.6,v,0,'f'); }
  R.put(PP.cart(),2.6,1.7,.03,'f',1).put(HP.chand(1.05,16,1.0),0,(D-3)/2,H-1.03,'f').frame('art3',-e+.035,2.8,7.4,2.4,1.5,'r',gold).frame('art0',e-.035,2.8,7.4,2.4,1.5,'l',gold);
  R.lamp(0,(D-3)/2,H-1.4,24,[1,.86,.66],14,-.3).lamp(-5.2,4.6,H-1.5,12,[1,.86,.66],8,-.3).lamp(5.2,4.6,H-1.5,12,[1,.86,.66],8,-.3).lamp(0,D-3.2,2.6,10,[1,.8,.55],6,-.3); doorIn(R,gold); };

// ================= the front desk: a room for the night =================
KINDS.hotel.menu=S=>openMenu({title:S.nm,sub:'Front desk · check in any hour',cam:shopCam(S),verb:'book',build:()=>{ const L=[{head:true,label:'Rooms'}], hot=WA.stars>0;
  L.push({label:'Harbour view room',sub:'Sleep till morning · full health'+(ONL.on?'':' · saves your game'),right:money(120),dis:hot,why:'Not with the cops on your tail.',fn:()=>{ if(!pay(120)) return; hotelSleep(S,false); return false; }});
  L.push({label:'Penthouse suite',sub:'Sleep in · full health and stamina · breakfast to go',right:money(450),dis:hot,why:'Not with the cops on your tail.',fn:()=>{ if(!pay(450)) return; hotelSleep(S,true); return false; }});
  L.push({head:true,label:'Concierge'}); L.push({label:'Ask about the city',sub:'He knows everyone',right:'Free',fn:()=>{ $('menuS').textContent=pick(['"The gyms are open all night. So are the bad decisions."','"Kensington has the best butter tarts. Augusta, ask for the warm ones."','"Six Spirits closes late. The pharmacy by the hospital closes later."','"Penthouse guests get breakfast. Just saying."','"The CN Tower lift runs all night. The view is better than the restaurant."']); }});
  return L; }});
function hotelSleep(S,suite){ fadeThen(()=>{ P.hp=100; P.st=stMax(); const to=suite?10:8; if(CLOCK.h>=to-.01) CLOCK.day++; CLOCK.h=to; if(ONL.on) opSave(true); else storySave();
    if(suite){ for(const id of ['croissant','espresso']) P.inv.food[id]=Math.min(FOODMAX,(P.inv.food[id]|0)+1); HAND.bought="croissant"; }
    toast(suite?'Slept in like a king. Breakfast is in your hand.':'Slept like a rock. Full health, a new morning.'+(ONL.on?'':' Saved.'),"green"); },1.4); }
