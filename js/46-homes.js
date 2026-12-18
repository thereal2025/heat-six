// Heat Six · homes, part 2: in the new look the loft and the townhouse get rooms of their own (the basement keeps its one).
// The loft: brick, steel beams, factory windows, a kitchen island, a sectional, a record shelf and a corner gym.
// The townhouse: marble, a fireplace under a 100-inch screen, a trophy aquarium, a backlit bar, a chef's kitchen, a pool table,
// a full home gym and a king bed. The fire flickers and the fish you've caught swim in the tank.
// (Where things stand, and the colliders, come from js/19-online-life.js: HOMEL and the Classic boxes.)
const HOMEF0=ROOMF.home;

// ================= new pieces. Local space: the front looks along +z, the floor is y 0 =================
const HP={
  fire:(b,g,w,c)=>{ const d=.55, h=1.25, ow=w*.56, oh=.72, oy=.22, sw=(w-ow)/2; // a stone fireplace: surround, the opening, logs, hearth, mantel
    for(const s of [-1,1]) bx(b,s*(ow/2+sw/2),h/2,0,sw,h,d,c,RK.marble,.01); bx(b,0,(oy+oh+h)/2,0,ow,h-oy-oh,d,c,RK.marble,.01); bx(b,0,oy/2,0,ow,oy,d,c,RK.marble,.01);
    bx(b,0,oy+oh/2,-d/2+.04,ow,oh,.04,'#141110',kB,.004); for(const s of [-1,1]) bx(b,s*(ow/2-.02),oy+oh/2,-.02,.04,oh,d-.08,'#1c1816',kB,.004); bx(b,0,oy+oh-.02,-.02,ow,.04,d-.08,'#141110',kB,.004);
    bx(b,0,oy+.012,-.02,ow-.04,.024,d-.1,'#2a2420',kB,.004); for(const s of [-1,1]) rod(b,[s*.3,oy+.024,.05],[s*.3,oy+.10,-.12],.012,'#1b1c1f',kM,6); // the grate
    for(const [x,a] of [[-.16,.22],[.15,-.18],[0,.02]]) rod(b,[x-.27*Math.cos(a),oy+.10,-.06-.27*Math.sin(a)],[x+.27*Math.cos(a),oy+.10,-.06+.27*Math.sin(a)],.055,'#4a2e1c',kW,8);
    bq(b,0,oy+.05,-.06,ow*.7,.02,.24,'#ff6a1a',RK.lamp); bx(b,0,.025,d/2+.2,w+.24,.05,.44,shade(c,.86),RK.marble,.008); bx(b,0,h+.035,.03,w+.18,.07,d+.14,'#3b2a1e',kW,.012); },
  tank:(b,g,L)=>{ const d=.62, y0=.82, y1=1.84, R=seedR(41); // a long aquarium on a black cabinet: you see through it from both sides
    bx(b,0,.43,0,L,.74,d,'#17181b',kG,.012); bx(b,0,.04,0,L-.06,.08,d-.06,'#0d0e10',kB,.004); for(const z of [-1,1]) for(let i=1;i<3;i++) bq(b,-L/2+i*L/3,.44,z*(d/2+.002),.008,.62,.004,'#0d0e10',kB);
    for(const sx of [-1,1]) for(const sz of [-1,1]) bx(b,sx*(L/2-.015),(y0+y1)/2,sz*(d/2-.015),.03,y1-y0,.03,'#101114',kM,.004);
    for(const y of [y0+.015,y1-.015]) for(const sz of [-1,1]) bx(b,0,y,sz*(d/2-.015),L,.03,.03,'#101114',kM,.004); for(const sx of [-1,1]) bx(b,sx*(L/2-.015),y0+.015,0,.03,.03,d,'#101114',kM,.004);
    bx(b,0,y1+.07,0,L+.02,.14,d+.02,'#17181b',kG,.012); bq(b,0,y1-.002,0,L-.12,.006,d-.14,'#dff4ff',RK.lamp);
    bx(b,0,y0+.05,0,L-.06,.07,d-.06,'#d9c9a0',RK.conc,.004); // sand, stones, weed
    for(let i=0;i<7;i++){ const x=(R()-.5)*(L-.4), z=(R()-.5)*(d-.25), r=.05+R()*.07; ball(b,x,y0+.08,z,r*1.3,r*.8,r,['#6b6f75','#8a8478','#4f5358'][i%3],kM,9,5); }
    for(let i=0;i<7;i++){ const x=-L/2+.2+i*(L-.4)/6+(R()-.5)*.15, z=(R()-.5)*(d-.25); leafy(b,x,y0+.08,z,6,.15+R()*.2,['#2f7f4a','#3f9f5a','#5a8f2a'][i%3],R,2.2); }
    for(const sz of [-1,1]) bq(g,0,(y0+y1)/2,sz*(d/2-.012),L-.05,y1-y0-.05,.006,'#fff',9); for(const sx of [-1,1]) bq(g,sx*(L/2-.012),(y0+y1)/2,0,.006,y1-y0-.05,d-.05,'#fff',9); },
  pool:(b,g)=>{ const W=1.45, L=2.6, h=.80, wd='#3b2414', fl='#1f6b3a', R=seedR(7); // a pool table, racked
    bx(b,0,h-.11,0,W,.16,L,wd,kW,.03); for(const sx of [-1,1]) for(const sz of [-1,1]) turn(b,sx*(W/2-.13),0,sz*(L/2-.16),[[0,.08],[.05,.075],[.22,.055],[.42,.07],[.6,.075],[.63,.09]],wd,kW,10);
    bx(b,0,h-.025,0,W-.18,.04,L-.18,fl,kF,.004); for(const sx of [-1,1]) bx(b,sx*(W/2-.05),h+.02,0,.10,.07,L,wd,kW,.014); for(const sz of [-1,1]) bx(b,0,h+.02,sz*(L/2-.05),W,.07,.10,wd,kW,.014);
    for(const sx of [-1,1]) for(const zs of [[-L/2+.2,-.11],[.11,L/2-.2]]) bx(b,sx*(W/2-.112),h+.012,(zs[0]+zs[1])/2,.025,.035,zs[1]-zs[0],shade(fl,.85),kF,.006);
    for(const sz of [-1,1]) bx(b,0,h+.012,sz*(L/2-.112),W-.4,.035,.025,shade(fl,.85),kF,.006);
    for(const [x,z] of [[-1,-1],[1,-1],[-1,0],[1,0],[-1,1],[1,1]]) cy(b,x*(W/2-.1),h-.02,h+.058,z*(L/2-.1),.052,'#0b0b0c',kB,10);
    for(let i=0;i<6;i++) for(const sz of [-1,1]) bq(b,-W/2+.2+i*.21,h+.057,sz*(L/2-.05),.02,.004,.02,'#e9e3d6',kG);
    const C=['#f2c21b','#1f4fb8','#c8202a','#5a2a8a','#f07f1a','#1f7a3a','#7a1f1f','#111111','#f2c21b','#1f4fb8','#c8202a','#5a2a8a','#f07f1a','#1f7a3a','#7a1f1f'], r=.029; let n=0;
    for(let row=0;row<5;row++) for(let k=0;k<=row;k++){ ball(b,(k-row/2)*r*2.05,h+.003+r,.55+row*r*1.78,r,r,r,C[n++],kG,10,7); }
    ball(b,.05,h+.003+r,-.62,r,r,r,'#f4f1ea',kG,10,7); tube(b,[[-.35,h+.035,-.95],[.25,h+.035,.25]],.007,'#c9a27a',kW,6); },
  ward:(b,g,w,c,hc)=>{ const d=.6, h=2.4, n=Math.max(2,Math.round(w/.6)); bx(b,0,h/2,0,w,h,d,c,kG,.012); bx(b,0,.04,0,w-.04,.08,d-.04,'#17181a',kB,.004); // a wardrobe: doors and bar handles
    for(let i=0;i<n;i++){ const x=-w/2+(i+.5)*w/n, hx=x+(i%2?-1:1)*(w/n/2-.07); bx(b,x,h/2+.03,d/2+.004,w/n-.018,h-.14,.012,shade(c,1.05),kG,.006); rod(b,[hx,.95,d/2+.035],[hx,1.4,d/2+.035],.011,hc,kC,8); for(const y of [.95,1.4]) rod(b,[hx,y,d/2+.01],[hx,y,d/2+.035],.007,hc,kC,5); } },
  night:(b,g,c)=>{ bx(b,0,.28,0,.56,.5,.42,c,kW,.012); for(const y of [.16,.38]){ bx(b,0,y,.212,.5,.19,.012,shade(c,1.1),kW,.006); rod(b,[-.06,y,.226],[.06,y,.226],.008,'#c9a227',kC,6); } for(const x of [-1,1]) for(const z of [-1,1]) cy(b,x*.24,0,.04,z*.17,.015,'#22262d',kM,6); },
  deck:(b,g)=>{ bx(b,0,.05,0,.46,.1,.36,'#2a1d14',kW,.01); turn(b,-.04,.1,0,[[0,.15],[.012,.15],[.016,.147]],'#17181a',kB,22); turn(b,-.04,.116,0,[[0,.05],[.003,.05]],'#c8102e',kG,14); // a turntable
    rod(b,[.17,.10,-.12],[.17,.14,-.12],.014,'#c9ced3',kC,8); rod(b,[.17,.14,-.12],[.03,.135,.07],.005,'#c9ced3',kC,6); for(const x of [.12,.18]) cy(b,x,.1,.115,.13,.012,'#c9ced3',kC,8); },
  chand:(b,g,r,n,hh)=>{ cy(b,0,0,hh,0,.008,'#c9a227',kM,6); for(const [y,q] of [[0,1],[-.2,.62]]) loop(b,0,y,0,r*q,.012,'#c9a227',kM,'y',26); // a brass chandelier, crystals hanging
    for(let i=0;i<4;i++){ const a=i/4*TAU; rod(b,[0,.25,0],[Math.sin(a)*r,0,Math.cos(a)*r],.007,'#c9a227',kM,5); }
    for(let i=0;i<n;i++){ const a=i/n*TAU, x=Math.sin(a)*r, z=Math.cos(a)*r; rod(b,[x,0,z],[x,.07,z],.006,'#c9a227',kM,5); turn(b,x,.07,z,[[0,.02],[.015,.02]],'#e9e3d6',kG,8); ball(b,x,.12,z,.03,.05,.03,'#fff0cf',RK.lamp,8,6); }
    for(let i=0;i<n*2;i++){ const a=(i+.5)/(n*2)*TAU; for(const [q,y] of [[.92,-.08],[.6,-.3]]) ball(b,Math.sin(a)*r*q,y,Math.cos(a)*r*q,.012,.03,.012,'#eef7ff',kG,6,4); } },
  dlight:(b,g)=>{ cy(b,0,-.012,0,0,.085,'#e9e6df',kG,12); cy(b,0,-.016,-.012,0,.06,'#fff6e2',RK.lamp,12); } // a downlight in the ceiling
};
for(const k in HP){ const f=HP[k]; HP[k]=(...a)=>piece('hp_'+k+JSON.stringify(a),(b,g)=>f(b,g,...a)); }

// gym machines, the same ones the gyms have (they face the door)
function homeGym(R,S){ const H=R.H; for(const it of S.eq||[]){ const u=it.u, v=it.v;
  if(it.k==='tread') R.put(GPCR.tread(),u,v,0,'f'); else if(it.k==='bench') R.put(GPCR.bench(),u,v,0,'f'); else if(it.k==='squat') R.put(GPCR.squat(),u,v,0,'f');
  else if(it.k==='bag') R.tick.push([GPCR.bag(H),u-.7,v,H-.01,0]); } }

// ================= the loft =================
function loftRoom(R,S){ const hw=R.hw, D=R.D, H=R.H, e=hw-.3, bw=D-.33, wood='#6b4a2f';
  shell(R,{f:[RK.board,'#8a6540'],w:[RK.brick,'#a65a42'],c:[RK.corr,'#4a4e54'],skirt:'#22262d'});
  for(const v of [3.5,7,10.5]) R.put(RP.ibeam(2*e-.06,'#22262d'),0,v,H-.20,'f');
  { const y0=2.95, y1=5.05, n=12, a=-e+.25, w=(2*e-.5)/n; R.box(a,-a,bw-.03,bw,y0,y1,'#aec3cf',kG,0); // the factory windows: steel grid, frosted glass
    for(let i=0;i<=n;i++) R.box(a+i*w-.035,a+i*w+.035,bw-.08,bw-.01,y0-.03,y1+.03,'#1b1c1f',kM,.004); for(const y of [y0,y0+(y1-y0)/3,y0+2*(y1-y0)/3,y1]) R.box(a,-a,bw-.08,bw-.01,y-.03,y+.03,'#1b1c1f',kM,.004); }
  // living: TV on the left wall, the sectional, the rug, a floor lamp
  R.box(-7.2,-1.8,2.2,6.6,.03,.048,'#8e3b2c',RK.carpet,.006).box(-7.05,-1.95,2.35,2.42,.048,.051,'#c9a27a',RK.carpet,0).box(-7.05,-1.95,6.38,6.45,.048,.051,'#c9a27a',RK.carpet,0);
  R.put(RP.stand(2.2,'#2a1d14'),-hw+.55,4.2,.03,'r').put(RP.tv(2.0),-hw+.55,4.2,1.24,'r').pic('tv0',-hw+.578,1.24,4.2,1.88,1.04,'r',1);
  R.put(RP.sofa(3.0,'#3b4a5a','#c9a227'),-3.0,4.2,.03,'l').put(RP.sofa(2.4,'#3b4a5a','#e0a24a'),-4.9,6.35,.03,'f').put(RP.coffeeT('#5a3a22'),-5.2,4.2,.03,'r');
  R.put(RP.floorlamp(),-7.2,6.85,.03,'f').lamp(-7.0,6.7,1.65,4,[1,.78,.48],6,-2).put(RP.ficus(),-7.2,1.2,.03,'f',1.15).put(RP.ficus(),e-.55,1.2,.03,'f',1.1);
  // kitchen along the back wall, the island, stools, pendants
  R.put(RP.kitchen(3.8,'#33475c','#6b6f75'),-5.7,D-.68,.03,'f').put(RP.upper(3.8,'#33475c'),-5.7,D-.50,1.65,'f').put(RP.hfridge(),-3.3,D-.74,.03,'f');
  counter(R,-6.6,-3.8,10.2,11.1,.95,'#33475c',kG,'#e9e3d6'); for(const u of [-6,-5.2,-4.4]) R.put(RP.stool('#22262d'),u,9.6,.03,'b').put(RP.pend('#1b1c1f',H-2.45),u,10.65,2.45,'f');
  R.lamp(-5.2,10.65,2.3,12,[1,.8,.55],7,-.3);
  // desk and laptop, the record shelf and the turntable
  R.put(RP.desk(2.2,wood),hw-.66,3.2,.03,'l').put(RP.laptop(),hw-.58,3.1,.795,'l').pic('pc',hw-.415,.925,3.1,.33,.205,'l',1,-.27).put(RP.lamp(),hw-.5,3.95,.795,'l',.85).put(RP.office('#22262d'),hw-1.35,3.2,.03,'r').lamp(hw-.8,3.95,1.35,5,[1,.78,.48],5,-2);
  R.put(RP.shelfB(1.6,1.6,'#2a1d14'),hw-.5,5.8,.03,'l'); for(let i=0;i<4;i++){ const y=.06+i*.385; R.box(hw-.66,hw-.36,5.06,6.54,y,y+.30,'#1a1410',kF).pic('books',hw-.665,y+.15,5.8,1.44,.28,'l'); }
  R.put(HP.deck(),hw-.5,5.8,1.62,'l'); for(const v of [5.15,6.45]) R.box(hw-.62,hw-.38,v-.14,v+.14,1.62,1.98,'#1b1c1f',kB,.01);
  // the gym corner
  R.box(2.6,e-.03,5.3,9.1,.03,.045,'#2a2d33',kB,.004); homeGym(R,S); R.put(GPCR.kbrack(),2.9,8.6,0,'f');
  // the bed, night tables, the wardrobe, the gun locker
  R.box(3.4,6.6,D-3.6,D-1.0,.03,.048,'#c9b59a',RK.carpet,.006);
  R.put(RP.bed(2.3,2.6,'#2f4a66',wood),5.0,D-1.75,.03,'f',1).put(HP.night(wood),3.3,D-.56,.03,'f').put(HP.night(wood),6.7,D-.56,.03,'f').put(RP.lamp(),3.3,D-.56,.53,'f',.8).put(RP.lamp(),6.7,D-.56,.53,'f',.8);
  R.lamp(3.3,D-.75,1.1,2.4,[1,.78,.48],4,-2).lamp(6.7,D-.75,1.1,2.4,[1,.78,.48],4,-2);
  R.put(HP.ward(2.2,'#3b2a1e','#c9a227'),1.2,D-.63,.03,'f').put(RP.locker(),hw-.64,10.2,.03,'l');
  // pictures on the brick, bulbs over the living room, the light
  R.frame('art1',-e+.035,2.35,8.4,1.3,.98,'r','#1b1c1f').frame('post6',e-.035,2.3,3.2,1.0,1.3,'l','#1b1c1f').frame('art2',e-.035,2.4,12.3,1.2,.9,'l','#1b1c1f').pic('clock',-e+.04,2.6,10.4,.01,.01,'r');
  for(let i=0;i<5;i++) R.put(RP.bulb(H-2.6-(i%2)*.3),-6.4+i*.9,4.2+(i%2)*.35,2.6+(i%2)*.3,'f',1.4);
  R.lamp(-4.6,4.4,H-2.2,20,[1,.84,.62],12,-.3).lamp(4.2,7.0,H-1.6,16,[1,.9,.75],10,-.3).lamp(1.5,D-3,H-1.6,12,[1,.84,.62],9); }

// ================= the townhouse =================
function townRoom(R,S){ const hw=R.hw, D=R.D, H=R.H, e=hw-.3, bw=D-.33, lw=-hw+.33, rw=hw-.33, wood='#3b2a1e', gold='#c9a227';
  shell(R,{f:[RK.marble,'#e9e5de'],w:[RK.paint,'#ece8e0'],low:[RK.panel,'#f4f1ea',1.05],c:[RK.paint,'#f7f5f0'],rail:'#ffffff',crown:'#ffffff',skirt:'#f4f1ea'});
  for(const u of [-6.6,-3.3,0,3.3,6.6]) R.box(u-.09,u+.09,.32,bw,H-.20,H-.03,'#ffffff',RK.paint,.004); for(const v of [3.4,6.8,10.2,13.6]) R.box(-e,e,v-.09,v+.09,H-.20,H-.03,'#ffffff',RK.paint,.004); // a coffered ceiling
  for(const u of [-8.25,-4.95,-1.65,1.65,4.95,8.25]) for(const v of [1.7,5.1,8.5,11.9,15.3]) if(!(Math.abs(u-1.65)<1&&Math.abs(v-8.5)<2)) R.put(HP.dlight(),u,v,H-.03,'f');
  // the lounge: fireplace, the big screen above it, the sectional, rug, chandelier
  R.box(-9.3,-4.2,2.4,7.0,.03,.048,'#c9b59a',RK.carpet,.006).box(-9.15,-4.35,2.55,2.62,.048,.051,'#a8916f',RK.carpet,0).box(-9.15,-4.35,6.78,6.85,.048,.051,'#a8916f',RK.carpet,0);
  R.put(HP.fire(2.6,'#d9d2c6'),lw+.275,4.6,.03,'r'); R.box(lw,lw+.24,3.3,5.9,1.33,H-.2,'#e4ded3',RK.paint,.006);
  R.box(lw+.24,lw+.30,3.5,5.7,1.93,3.17,'#0c0d0f',kG,.01).pic('tv0',lw+.305,2.55,4.6,2.07,1.15,'r',1);
  R.put(RP.sofa(3.4,'#d8d2c8','#c27b2c'),-5.2,4.6,.03,'l').put(RP.sofa(2.4,'#d8d2c8','#8a6a4a'),-7.0,7.1,.03,'f').put(RP.coffeeT(wood),-7.4,4.6,.03,'r');
  R.put(RP.floorlamp(),-9.15,7.4,.03,'f').lamp(-9.0,7.3,1.65,4,[1,.78,.48],6,-2).put(RP.ficus(),-9.15,1.25,.03,'f',1.25).put(HP.chand(.62,10,H-2.7),-6.6,4.8,2.7,'f');
  R.lamp(-6.6,4.8,H-1.5,20,[1,.84,.62],12,-.3); R.lamp(lw+.7,4.6,.6,9,[1,.55,.22],5,-2); R.fireL=R.lamps.length-1;
  // the aquarium between the lounge and the hall
  R.put(HP.tank(2.8),-2.6,4.6,.03,'r'); R.fish={u:-2.6,v:4.6,L:2.8,d:.62,y0:.82,y1:1.84};
  // the bar on the left wall: backlit shelves of bottles, a marble counter, stools
  R.box(lw,lw+.34,8.8,12.0,0,.92,wood,kW,.01).box(lw,lw+.36,8.78,12.02,.92,.96,'#e9e3d6',RK.marble,.008).box(lw,lw+.02,8.9,11.9,1.0,2.55,'#b8742a',RK.lamp,0);
  for(const y of [1.25,1.7,2.15]){ R.box(lw,lw+.26,8.9,11.9,y-.025,y,'#e9e3d6',kG,.004).put(RP.spirits(2.9,Math.round(y*10)),lw+.14,10.4,y,'r'); }
  R.box(lw,lw+.3,8.8,8.9,.96,2.65,wood,kW,.006).box(lw,lw+.3,11.9,12.0,.96,2.65,wood,kW,.006).box(lw,lw+.32,8.8,12.0,2.6,2.68,wood,kW,.008);
  R.box(-8.38,-7.82,8.85,11.95,0,.10,'#17181a',kB).box(-8.4,-7.8,8.8,12.0,.10,1.06,wood,kW,.01).box(-8.5,-7.7,8.7,12.1,1.06,1.11,'#e9e3d6',RK.marble,.012).box(-7.72,-7.70,8.8,12.0,1.0,1.03,'#ffcf8a',RK.lamp,.002);
  for(let v=8.95;v<11.9;v+=.25) R.box(-7.80,-7.77,v,v+.12,.14,1.0,shade(wood,1.25),kW,.004);
  R.put(RP.glasses(),-8.1,9.3,1.11,'r',.8).put(RP.spirits(.5,77),-8.1,11.4,1.11,'r'); for(const v of [9.4,10.4,11.4]) R.put(RP.stool(gold),-7.3,v,.03,'l').put(RP.pend(gold,H-2.55),-8.1,v,2.55,'f');
  R.lamp(-8.1,10.4,2.4,10,[1,.8,.55],7,-.3);
  // the kitchen: a long run, two fridges, the island and its stools
  R.put(RP.kitchen(5.2,'#f4f1ea','#e9e3d6'),-7.0,D-.68,.03,'f').put(RP.upper(5.2,'#f4f1ea'),-7.0,D-.50,1.65,'f').put(RP.hfridge(),-3.75,D-.74,.03,'f').put(RP.hfridge(),-2.95,D-.74,.03,'f');
  counter(R,-7.6,-4.4,13.3,14.3,.95,'#f4f1ea',kG,'#e9e3d6'); for(const u of [-7,-6,-5]) R.put(RP.stool(gold),u,12.75,.03,'b').put(RP.globe(H-2.5),u,13.8,2.5,'f');
  R.lamp(-6,13.8,2.35,14,[1,.86,.66],8,-.3).frame('art3',-e+.035,2.3,14.2,2.4,1.5,'r',gold);
  // the pool table under its own chandelier
  R.put(HP.pool(),1.2,10.2,.03,'f').put(HP.chand(.45,8,1.1),1.2,10.2,H-1.13,'f').lamp(1.2,10.2,H-1.4,16,[1,.86,.62],8,-.3);
  // the office corner
  R.put(RP.desk(2.2,wood),hw-.66,9.4,.03,'l').put(RP.laptop(),hw-.58,9.3,.795,'l').pic('pc',hw-.415,.925,9.3,.33,.205,'l',1,-.27).put(RP.lamp(),hw-.5,10.15,.795,'l',.85).put(RP.office('#d9d2c6'),hw-1.35,9.4,.03,'r');
  R.lamp(hw-.8,10.15,1.35,5,[1,.78,.48],5,-2).frame('art2',e-.035,2.4,9.4,1.6,1.2,'l',gold).put(RP.ficus(),e-.5,7.95,.03,'f',1.2);
  // the home gym at the front right: rubber floor, a mirror, the machines
  R.box(2.2,rw,.6,7.6,.03,.045,'#2a2d33',kB,.004).box(rw-.03,rw,3,7,.45,2.45,'#4f5f68',kG,.004); for(const [v0,v1,y0,y1] of [[2.95,7.05,2.42,2.48],[2.95,7.05,.42,.48],[2.95,3.01,.42,2.48],[6.99,7.05,.42,2.48]]) R.box(rw-.05,rw,v0,v1,y0,y1,'#1b1c1f',kM,.006);
  homeGym(R,S); R.put(GPCR.plates(),6.6,1.1,0,'f').put(GPCR.kbrack(),5.4,7.25,0,'f').lamp(6.2,4.2,H-1.6,16,[1,.95,.85],10,-.3);
  // the bedroom: headboard wall, king bed, night tables, wardrobe, gun locker
  R.box(4.2,9.0,D-3.9,D-1.0,.03,.048,'#d9d2c6',RK.carpet,.006).box(5.0,8.2,bw-.08,bw,.6,2.15,'#c9b59a',kF,.03); for(let u=5.4;u<8.2;u+=.4) R.box(u-.012,u+.012,bw-.09,bw-.08,.62,2.13,'#a8916f',kF,0);
  R.put(RP.bed(2.6,2.7,'#8a9aa8',wood),6.6,D-1.85,.03,'f',1).put(HP.night(wood),4.65,D-.56,.03,'f').put(HP.night(wood),8.55,D-.56,.03,'f').put(RP.lamp(),4.65,D-.56,.53,'f',.8).put(RP.lamp(),8.55,D-.56,.53,'f',.8);
  R.lamp(4.65,D-.75,1.1,2.4,[1,.78,.48],4,-2).lamp(8.55,D-.75,1.1,2.4,[1,.78,.48],4,-2).frame('art0',6.6,3.1,bw-.005,2.4,1.2,'f',gold);
  R.put(HP.ward(2.4,'#ece8e0',gold),rw-.3,13.6,.03,'l').put(RP.locker(),3.2,D-.64,.03,'f').lamp(6.6,D-3,H-1.4,12,[1,.84,.62],9);
  R.frame('art4',-e+.035,2.4,1.9,1.0,1.3,'r',gold).pic('clock',-e+.04,2.6,12.2,.01,.01,'r').put(RP.plant('#f4f1ea'),-3.8,7.9,.03,'f',1.2); }

ROOMF.home=function(R,S,K){ if(S.hi===1) return loftRoom(R,S); if(S.hi===2) return townRoom(R,S); return HOMEF0(R,S,K); };

// ================= what moves: the fire, the fish =================
const HOMEX=[];
const FIREM=[new THREE.MeshBasicMaterial({color:'#ff6a14',transparent:true,opacity:.85,blending:THREE.AdditiveBlending,depthWrite:false}),new THREE.MeshBasicMaterial({color:'#ffc04a',transparent:true,opacity:.8,blending:THREE.AdditiveBlending,depthWrite:false})];
const WATERM=new THREE.MeshBasicMaterial({color:'#2a86c4',transparent:true,opacity:.24,depthWrite:false});
for(const m of FIREM.concat(WATERM)) m.userData.glow=1;
{ const RM=roomMake; roomMake=function(S){ const R=RM(S); if(S.k==='home'&&R&&R.G&&(R.fish||R.fireL!==undefined)) homeExtras(R,S); return R; }; }
function homeExtras(R,S){ const X={R,S,fl:[],fish:[],sig:''}, sg=R.sg;
  if(R.fireL!==undefined){ const g=new THREE.ConeGeometry(1,1,7,1,true); g.translate(0,.5,0); // flames in the firebox (it faces +u)
    for(let i=0;i<7;i++){ const m=new THREE.Mesh(g,FIREM[i%2]); m._noHD=true; m.userData.room=1; const v=4.6+(i-3)*.17, w=i%2?.07:.1, h=i%2?.26:.42; m.position.set(sg*(-R.hw+.33+.25),.26,v); m.userData.f=[w,h,Math.random()*9]; m.renderOrder=3; R.G.add(m); X.fl.push(m); } }
  if(R.fish){ const F=R.fish, w=new THREE.Mesh(new THREE.BoxGeometry(F.d-.06,F.y1-F.y0-.12,F.L-.06),WATERM); w._noHD=true; w.userData.room=1; w.position.set(sg*F.u,(F.y0+F.y1)/2-.03,F.v); w.renderOrder=1; R.G.add(w); }
  HOMEX.push(X); }
// the fish: the kinds you've caught (or some perch and sunfish to start with), small ones
function homeFishFill(X){ const I=P.inv&&P.inv.flog||{}, got=FISHK.filter(s=>I[s]&&I[s][0]>0), sig=got.join(); if(X.fish.length&&sig===X.sig) return; X.sig=sig;
  for(const f of X.fish) if(f.m.parent) f.m.parent.remove(f.m); X.fish=[]; const R=X.R, F=R.fish, kinds=got.length?got.slice(0,10):['perch','sunfish','rockbass','perch','sunfish'];
  kinds.forEach((s,i)=>{ const m=fishMesh(s,FISH[s].kg[0]*1.3), L=fishLen(s,FISH[s].kg[0]*1.3), k=clamp(L*1.6,.26,.44)/L; m.scale.multiplyScalar(k); m.castShadow=false; m._noHD=true; m.userData.room=1; R.G.add(m);
    X.fish.push({m,ph:i*1.37+Math.random(),sp:.22+Math.random()*.18,y:.18+((i*.37)%1)*.62,len:clamp(L*1.6,.26,.44)}); }); }
mod({ update(dt){ if(!ROOMS.on||!HOMEX.length) return; const cx=camera.position.x, cz=camera.position.z;
  for(const X of HOMEX){ const R=X.R, S=X.S; if(!R.G||!R.G.visible||hyp(S.x-cx,S.z-cz)>30) continue;
    for(const m of X.fl){ const f=m.userData.f, t=time*7+f[2], n=.72+.18*Math.sin(t)+.1*Math.sin(t*2.3+1)+.06*Math.sin(t*5.1); m.scale.set(f[0]*(.85+.15*Math.sin(t*1.7)),f[1]*n,f[0]); m.rotation.y=t*.3; }
    if(R.fireL!==undefined&&R.lamps[R.fireL]){ const t=time*9; R.lamps[R.fireL][3]=9*(.78+.14*Math.sin(t)+.08*Math.sin(t*2.7+.5)); }
    if(R.fish){ homeFishFill(X); const F=R.fish, sg=R.sg, A=F.L/2-.25, B=F.d/2-.12, h=F.y1-F.y0-.3;
      for(const f of X.fish){ const t=time*f.sp+f.ph, z=F.v+Math.sin(t)*A, x=sg*F.u+Math.sin(t*2.1+f.ph)*B*.8, y=F.y0+.16+h*(f.y+.08*Math.sin(t*1.3)), dz=Math.cos(t)*A, dx=Math.cos(t*2.1+f.ph)*2.1*B*.8*sg;
        f.m.position.set(x,y,z); f.m.rotation.set(0,Math.atan2(dx,dz)+.12*Math.sin(time*9+f.ph),0); } } } } });
