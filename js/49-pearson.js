// Heat Six · Toronto Pearson International. Out past Etobicoke in the north-west corner of the map, where the real one is.
// Two runways with their lights and markings, taxiways, the apron, Terminal 1 with a whole inside (check-in, security, a café and
// shops, baggage claim, a pier of gates with seats, moving walkways and jet bridges), the control tower, hangars, cargo, the fire hall,
// the fuel farm and the parking garage. Airliners land, park, turn around and take off on their own; another one waits on a remote
// stand for you to fly, two little helicopters sit at the heliport, and the Air Force keeps three fighter jets here that fire homing
// missiles (F, or B / X on a controller). It is built the first time you head out this way, a piece per frame so nothing stalls, and
// none of it is drawn while you are far off, so the rest of the city runs exactly as before.

// ================= where everything is =================
const PX={st:0,ready:false,go:false,g:new THREE.Group(),near:new THREE.Group(),inn:new THREE.Group(),vis:-1,nv:-1,iv:-1,inT:false,veh:[],ai:[],mis:[],lock:null,cand:null,candT:0,cd:0,fp:false,ann:70,npc:[],walk:[],doors:[],cafe:{x:-1450,z:-1228},hit:0};
PX.g.visible=PX.near.visible=PX.inn.visible=false; scene.add(PX.g,PX.near,PX.inn);
const PXR=[{z:-1735,x0:-1985,x1:-1095,a:'09L',b:'27R'},{z:-1585,x0:-1930,x1:-1150,a:'09R',b:'27L'}]; // the runways (46 m to fly on), west end first
const PXTW=[[-1985,-1660,-1100,-1660],[-1930,-1520,-1170,-1520]]; // taxiways A and B
const PXCN=[[-1960,-1735,-1660],[-1700,-1735,-1660],[-1450,-1735,-1660],[-1180,-1735,-1660],[-1120,-1735,-1660],[-1900,-1660,-1520],[-1540,-1660,-1520],[-1200,-1660,-1520]]; // the links between them: x, from z, to z
const PXAP={x0:-1840,x1:-1240,z0:-1506.5,z1:-1250}, PXML={x0:-1240,x1:-1062,z0:-1500,z1:-1300}; // the apron, the Air Force ramp
const PXT={x0:-1640,x1:-1360,z0:-1250,z1:-1180,rz0:-1258,rz1:-1172,rh:13,rt:20}, PXQ={x0:-1525,x1:-1475,z0:-1420,z1:-1250,h:7.6}; // the hall (under a vault) and the pier
const pxRoofY=z=>PXT.rh+(PXT.rt-PXT.rh)*Math.sin(Math.PI*clamp((z-PXT.rz0)/(PXT.rz1-PXT.rz0),0,1));
const PXWH=pxRoofY(PXT.z0)-.9; // how tall the hall's glass walls are
const PXST=[{x:-1600,z:-1284,h:0,w:1,g:'D20',lv:'maple'},{x:-1400,z:-1284,h:0,w:1,g:'D28',lv:'north'},
  {x:-1547,z:-1320,h:Math.PI/2,g:'D22',lv:'lake'},{x:-1547,z:-1372,h:Math.PI/2,g:'D24',lv:'maple'},
  {x:-1453,z:-1320,h:-Math.PI/2,g:'D23',lv:'sixjet'},{x:-1453,z:-1372,h:-Math.PI/2,g:'D25',lv:'north'},{x:-1500,z:-1442,h:0,g:'D26',lv:'maple'}];
const PXTWR={x:-1300,z:-1205}, PXHG=[{x0:-1905,x1:-1840,z0:-1480,z1:-1420,n:'hg1'},{x0:-1905,x1:-1840,z0:-1400,z1:-1340,n:'hg2'}];
const PXCG={x0:-1905,x1:-1846,z0:-1322,z1:-1268}, PXMH={x0:-1118,x1:-1066,z0:-1485,z1:-1385}, PXGAR={x0:-1500,x1:-1380,z0:-1136,z1:-1046}, PXLOT={x0:-1700,x1:-1545,z0:-1140,z1:-1000};
const PXFIRE={x0:-1905,x1:-1865,z0:-1236,z1:-1206}, PXFUEL=[[-1985,-1222],[-1958,-1222],[-1985,-1190],[-1958,-1190]];
const PXPAD=[[-1275,-1330],[-1275,-1290]], PXFL={x:-1300,z:-1470,h:Math.PI}, PXFJ=[[-1215,-1440],[-1180,-1440],[-1145,-1440]]; // all of them face the taxiway
const PXRS=[{x:-1780,z:-1462},{x:-1700,z:-1462}]; // the stands the airliners come and go from
const PXRD=[{x0:-1528,x1:-1512,z0:-1158,z1:-930,ns:1},{x0:-1728,x1:-1300,z0:-1174,z1:-1158},{x0:-1512,x1:-1192,z0:-970,z1:-954},{x0:-1208,x1:-1192,z0:-954,z1:-930,ns:1},
  {x0:-1248,x1:-1232,z0:-1250,z1:-970,ns:1},{x0:-1728,x1:-1712,z0:-1250,z1:-1174,ns:1}];
const PXFN=[[-2035,-1250,-1728,-1250],[-1712,-1250,PXT.x0,-1250],[PXT.x1,-1250,-1248,-1250],[-1232,-1250,-1055,-1250],[-1055,-1250,-1055,-1835],[-1055,-1835,-2035,-1835],[-2035,-1835,-2035,-1250]];
const PXDOOR=[-1580,-1500,-1420]; // the street doors
const PXCI=[-1633,-1607.5,-1572.5], PXSL=[-1517,-1503,-1489], PXSG=[[PXQ.x0,-1519.15],[-1516.35,-1505.15],[-1502.35,-1491.15],[-1488.35,PXQ.x1]]; // check-in islands, security lanes and the glass between them
const pxIn=(x,z)=>(x>PXT.x0&&x<PXT.x1&&z>PXT.z0&&z<PXT.z1)||(x>PXQ.x0&&x<PXQ.x1&&z>PXQ.z0&&z<=PXQ.z1);

// ================= walls you bump into =================
{ const W=(x0,x1,z0,z1,h,see)=>addCollider(Math.min(x0,x1),Math.max(x0,x1),Math.min(z0,z1),Math.max(z0,z1),h,see), t=.3, T=PXT, Q=PXQ;
  let a=T.x0; for(const d of PXDOOR){ W(a,d-2.6,T.z1-t,T.z1+t,PXWH); a=d+2.6; } W(a,T.x1,T.z1-t,T.z1+t,PXWH); // the street side: glass, with three doors
  W(T.x0,Q.x0,T.z0-t,T.z0+t,PXWH); W(Q.x1,T.x1,T.z0-t,T.z0+t,PXWH); W(T.x0-t,T.x0+t,T.z0,T.z1,PXWH); W(T.x1-t,T.x1+t,T.z0,T.z1,PXWH);
  W(Q.x0-t,Q.x0+t,Q.z0,Q.z1,Q.h); W(Q.x1-t,Q.x1+t,Q.z0,Q.z1,Q.h); W(Q.x0,Q.x1,Q.z0-t,Q.z0+t,Q.h);
  for(const x of [-1625,-1590,-1555,-1445,-1410,-1375]) for(const z of [-1232,-1198]) W(x-.5,x+.5,z-.5,z+.5,PXWH); // the tree columns
  for(const x of PXCI) W(x-2.25,x+2.25,-1238,-1202,1.25); // check-in islands
  for(const x of PXSL) W(x-2.2,x-.85,-1243.5,-1238.5,1.4); // x-ray machines
  for(const [a,c] of PXSG) W(a,c,-1240.2,-1239.8,2.3); W(PXQ.x0-.2,PXQ.x0+.2,-1250,-1240,2.3); W(PXQ.x1-.2,PXQ.x1+.2,-1250,-1240,2.3); // security glass, a gap at each arch, closed at the sides
  for(const x of [-1440,-1395]) W(x-7,x+7,-1208.5,-1201.5,.9); // the carousels
  W(-1453.5,-1446.5,-1231.5,-1224.5,1.1); W(-1366.1,-1360.5,-1236,-1214,1.1); // café, food counter
  for(const [x0,x1] of [[-1504.6,-1503],[-1497,-1495.4]]) for(const xx of [x0-.1,x1+.1]) W(xx-.06,xx+.06,-1400,-1268,1.05); // moving walkway rails
  W(PXTWR.x-12,PXTWR.x+12,PXTWR.z-8,PXTWR.z+8,9); W(PXTWR.x-4,PXTWR.x+4,PXTWR.z-4,PXTWR.z+4,70);
  for(const H of PXHG){ W(H.x0,H.x0+.6,H.z0,H.z1,24); W(H.x0,H.x1,H.z0,H.z0+.6,16); W(H.x0,H.x1,H.z1-.6,H.z1,16); W(H.x1-.6,H.x1,H.z0,H.z0+31,16); }
  W(PXCG.x0,PXCG.x1,PXCG.z0,PXCG.z1,12); W(PXFIRE.x0,PXFIRE.x1,PXFIRE.z0,PXFIRE.z1,9); for(const [x,z] of PXFUEL) W(x-9.5,x+9.5,z-9.5,z+9.5,12);
  W(PXGAR.x0,PXGAR.x1,PXGAR.z0,PXGAR.z1,14.2); { const M=PXMH; W(M.x1-.6,M.x1,M.z0,M.z1,16); W(M.x0,M.x1,M.z0,M.z0+.6,16); W(M.x0,M.x1,M.z1-.6,M.z1,16); W(M.x0,M.x0+.6,M.z0,M.z0+50,16); }
  PX.fnc=PXFN.map(([x0,z0,x1,z1])=>W(x0-(x0===x1?.1:0),x1+(x0===x1?.1:0),z0-(z0===z1?.1:0),z1+(z0===z1?.1:0),2.5,true)); } // the fence's walls, kept: a blast can knock a piece out (62-pearson-fence.js)

// ================= on the map (the shapes go into the map's own drawing; labels, icons and places) =================
for(const R of PXR) BMROADS.push({pts:[[R.x0,R.z],[R.x1,R.z]],w:46,col:'#454b56'});
for(const t of PXTW) BMROADS.push({pts:[[t[0],t[1]],[t[2],t[3]]],w:23,col:'#4b515c'});
for(const [x,a,b] of PXCN) BMROADS.push({pts:[[x,a],[x,b]],w:23,col:'#4b515c'});
for(const [x0,z0,x1,z1] of [[PXAP.x0,PXAP.z0,PXAP.x1,PXAP.z1],[PXML.x0,PXML.z0,PXML.x1,PXML.z1]]) BMROADS.push({pts:[[x0,(z0+z1)/2],[x1,(z0+z1)/2]],w:z1-z0,col:'#58606c'});
for(const r of PXRD) BMROADS.push({pts:r.ns?[[(r.x0+r.x1)/2,r.z0],[(r.x0+r.x1)/2,r.z1]]:[[r.x0,(r.z0+r.z1)/2],[r.x1,(r.z0+r.z1)/2]],w:16,col:'#2b313c'});
BMBOX.push([(PXT.x0+PXT.x1)/2,(PXT.z0+PXT.z1)/2,PXT.x1-PXT.x0,PXT.z1-PXT.z0,18],[(PXQ.x0+PXQ.x1)/2,(PXQ.z0+PXQ.z1)/2,PXQ.x1-PXQ.x0,PXQ.z1-PXQ.z0,8],[PXTWR.x,PXTWR.z,24,16,60],
  ...PXHG.map(H=>[(H.x0+H.x1)/2,(H.z0+H.z1)/2,H.x1-H.x0,H.z1-H.z0,22]),[(PXCG.x0+PXCG.x1)/2,(PXCG.z0+PXCG.z1)/2,PXCG.x1-PXCG.x0,PXCG.z1-PXCG.z0,12],
  [(PXGAR.x0+PXGAR.x1)/2,(PXGAR.z0+PXGAR.z1)/2,PXGAR.x1-PXGAR.x0,PXGAR.z1-PXGAR.z0,14],[(PXMH.x0+PXMH.x1)/2,(PXMH.z0+PXMH.z1)/2,PXMH.x1-PXMH.x0,PXMH.z1-PXMH.z0,16],
  [(PXFIRE.x0+PXFIRE.x1)/2,(PXFIRE.z0+PXFIRE.z1)/2,40,30,9],...PXFUEL.map(([x,z])=>[x,z,18,18,12]));
DISTRICTS.push(['PEARSON AIRPORT',-1500,-1610]);
// outside the old grid every spot used to be just "Toronto": name it for the airport or the nearest suburb on the map instead
{ const SUB=[['North York',40,-1300],['Downsview',-640,-1290],['Willowdale',-160,-1600],['Don Mills',560,-1290],['Etobicoke',-1440,-470],['Mimico',-1380,140],['Scarborough',965,-1050]];
  const outer=(x,z)=>{ if(x>-2080&&x<-1040&&z>-1880&&z<-930) return 'Pearson Airport'; let b='Toronto', bd=1e18; for(const q of SUB){ const d=(x-q[1])**2+(z-q[2])**2; if(d<bd){ bd=d; b=q[0]; } } return b; };
  const an=areaName, sn=streetName; areaName=(x,z)=>{ const s=an(x,z); return s==='Toronto'?outer(x,z):s; }; streetName=(x,z)=>{ const s=sn(x,z); return s==='Toronto'?outer(x,z):s; }; }
MCAT['#4a7fe6|✈']=['fun','International airport']; MIK['#4a7fe6|✈']=MIK['#5b8def|✈']||'plane'; MCAT['#4f6b3a|✈']=['fun','Air Force fighters']; MIK['#4f6b3a|✈']='plane'; MCAT['#5b8def|H']=['fun','Heliport']; MIK['#5b8def|H']='H';
PLACES.push({nm:'Pearson Airport · Terminal 1',x:-1500,z:-1172,cat:'Fun',sub:'Check-in, shops, a café, gates D20 to D28'},
  {nm:'Pearson · remote stand',x:PXFL.x,z:PXFL.z,cat:'Fun',sub:'An airliner you can fly'},{nm:'Pearson heliport',x:-1275,z:-1310,cat:'Fun',sub:'Two small helicopters'},
  {nm:'Air Force ramp',x:-1180,z:-1440,cat:'Fun',sub:'Three fighter jets with homing missiles'});

// ================= pictures: runway paint, the signs, a few surfaces =================
const PXX={};
{ const N=(x,w,h,n,a,b,al)=>{ for(let k=0;k<n;k++){ const v=a+Math.random()*(b-a)|0; x.fillStyle=`rgba(${v},${v},${v+2},${al})`; x.fillRect(Math.random()*w,Math.random()*h,2,2); } };
  PXX.rw=canvasTex(512,256,(x)=>{ const pu=o=>(o+29)/58*512; x.fillStyle='#56585b'; x.fillRect(0,0,512,256); x.fillStyle='#3d3f43'; x.fillRect(pu(-23),0,pu(23)-pu(-23),256); N(x,512,256,3400,40,82,.3);
    const g=x.createLinearGradient(pu(-23),0,pu(23),0); for(const [t,a] of [[0,0],[.3,.17],[.45,.05],[.55,.05],[.7,.17],[1,0]]) g.addColorStop(t,`rgba(12,12,14,${a})`); x.fillStyle=g; x.fillRect(pu(-23),0,pu(23)-pu(-23),256); // rubber where the wheels run
    x.fillStyle='#e8e8e3'; for(const s of [-1,1]) x.fillRect(pu(s*21.6)-5,0,10,256); x.fillRect(pu(0)-5,256*12/60,10,256*36/60); });
  PXX.tw=canvasTex(256,128,(x)=>{ const pu=o=>(o+13.5)/27*256; x.fillStyle='#58595c'; x.fillRect(0,0,256,128); x.fillStyle='#46484c'; x.fillRect(pu(-11.5),0,pu(11.5)-pu(-11.5),128); N(x,256,128,900,45,82,.3);
    x.fillStyle='#e0b43a'; x.fillRect(pu(0)-2,0,4,128); for(const s of [-1,1]) for(const o of [10.9,11.3]) x.fillRect(pu(s*o)-1.5,0,3,128); });
  PXX.ap=canvasTex(256,256,(x)=>{ x.fillStyle='#aaa79f'; x.fillRect(0,0,256,256); for(let k=0;k<2600;k++){ const v=150+Math.random()*42|0; x.fillStyle=`rgba(${v},${v-2},${v-6},.25)`; x.fillRect(Math.random()*256,Math.random()*256,2,2); }
    for(let i=0;i<4;i++) for(let j=0;j<4;j++){ const s=Math.random()*5-2.5; x.fillStyle=s>0?`rgba(255,255,250,${s/100})`:`rgba(0,0,0,${-s/100})`; x.fillRect(i*64,j*64,64,64); } // each slab a shade apart
    x.fillStyle='rgba(70,68,64,.38)'; for(let i=0;i<=4;i++){ x.fillRect(i*64-1,0,2,256); x.fillRect(0,i*64-1,256,2); }
    for(let k=0;k<5;k++){ const cx=Math.random()*256, cy=Math.random()*256, r=6+Math.random()*18, g=x.createRadialGradient(cx,cy,1,cx,cy,r); g.addColorStop(0,'rgba(40,38,34,.22)'); g.addColorStop(1,'rgba(40,38,34,0)'); x.fillStyle=g; x.fillRect(cx-r,cy-r,r*2,r*2); } },true);
  PXX.gr=canvasTex(64,256,(x)=>{ x.fillStyle='#6f894b'; x.fillRect(0,0,64,128); x.fillStyle='#7b9556'; x.fillRect(0,128,64,128); for(let k=0;k<1100;k++){ const g=95+Math.random()*60|0; x.fillStyle=`rgba(${g-35},${g},${g-55},.22)`; x.fillRect(Math.random()*64,Math.random()*256,1,2); } },true);
  PXX.as=canvasTex(128,128,(x)=>{ x.fillStyle='#3f4145'; x.fillRect(0,0,128,128); N(x,128,128,700,40,78,.3); },true);
  PXX.tj=canvasTex(64,64,(x)=>{ x.fillStyle='#46484c'; x.fillRect(0,0,64,64); N(x,64,64,200,45,82,.3); },true);
  PXX.fn=(()=>{ const c=document.createElement('canvas'); c.width=c.height=64; const x=c.getContext('2d'); x.strokeStyle='#fff'; x.lineWidth=1.3; for(let i=-64;i<128;i+=8){ x.beginPath(); x.moveTo(i,0); x.lineTo(i+64,64); x.stroke(); x.beginPath(); x.moveTo(i+64,0); x.lineTo(i,64); x.stroke(); }
    const d=x.getImageData(0,0,64,64).data, a=new Uint8Array(64*64*4); for(let i=0;i<4096;i++){ a[i*4]=184; a[i*4+1]=190; a[i*4+2]=196; a[i*4+3]=d[i*4+3]; } // the wire colour everywhere, so the far-off mipmaps fade out instead of going dark
    const t=new THREE.DataTexture(a,64,64,THREE.RGBAFormat); t.wrapS=t.wrapT=THREE.RepeatWrapping; t.magFilter=THREE.LinearFilter; t.minFilter=THREE.LinearMipmapLinearFilter; t.generateMipmaps=true; t.anisotropy=MAXANI; t.needsUpdate=true; return t; })();
  for(const k of ['rw','tw']){ PXX[k].wrapS=THREE.ClampToEdgeWrapping; PXX[k].wrapT=THREE.RepeatWrapping; } }
// the paint on the ground: one picture (each piece's spot in it, in pixels of 1024)
const PXMK={w:[2,2,4,4],y:[10,2,4,4],r:[18,2,4,4],thr:[0,16,512,336],'09L':[512,16,128,256],'27R':[640,16,128,256],'09R':[768,16,128,256],'27L':[896,16,128,256],hold:[0,360,256,40],pad:[256,360,256,256]};
PXST.forEach((s,i)=>PXMK['s'+s.g]=[(i%7)*128,640,128,64]); PXMK.sFL=[0,712,128,64]; PXMK.sR1=[128,712,128,64]; PXMK.sR2=[256,712,128,64];
PXX.mk=canvasTex(1024,1024,(x)=>{ x.clearRect(0,0,1024,1024); x.fillStyle='#f4f4ef'; x.fillRect(0,0,8,8); x.fillStyle='#e8b830'; x.fillRect(8,0,8,8); x.fillStyle='#d8312a'; x.fillRect(16,0,8,8);
  { const [a,b,w,h]=PXMK.thr; x.fillStyle='#f4f4ef'; for(const s of [-1,1]) for(let k=0;k<6;k++){ const o=s*(3.6+k*3.2), px=a+(o+23)/46*w; x.fillRect(px-10,b,20,h); } }
  for(const k of ['09L','27R','09R','27L']){ const [a,b,w,h]=PXMK[k]; x.fillStyle='#f4f4ef'; x.textAlign='center'; x.textBaseline='middle'; x.font='bold 112px Anton, Impact, sans-serif'; x.fillText(k.slice(0,2),a+w/2,b+h*.3,w-8); x.font='bold 96px Anton, Impact, sans-serif'; x.fillText(k[2],a+w/2,b+h*.78,w-8); }
  { const [a,b,w,h]=PXMK.hold; x.fillStyle='#e8b830'; x.fillRect(a,b+h-12,w,5); x.fillRect(a,b+h-23,w,5); for(let i=0;i<w;i+=26){ x.fillRect(a+i,b+6,14,5); x.fillRect(a+i,b+16,14,5); } }
  { const [a,b,w,h]=PXMK.pad, cx=a+w/2, cy=b+h/2; x.fillStyle='rgba(70,72,76,.9)'; x.beginPath(); x.arc(cx,cy,124,0,TAU); x.fill(); x.strokeStyle='#e8b830'; x.lineWidth=9; x.beginPath(); x.arc(cx,cy,112,0,TAU); x.stroke();
    x.fillStyle='#f4f4ef'; x.fillRect(cx-46,cy-62,22,124); x.fillRect(cx+24,cy-62,22,124); x.fillRect(cx-24,cy-11,48,22); }
  const box=(k,t)=>{ const [a,b,w,h]=PXMK[k]; x.fillStyle='#16171a'; x.fillRect(a+6,b+6,w-12,h-12); x.fillStyle='#e8b830'; x.font='bold 40px Anton, Impact, sans-serif'; x.textAlign='center'; x.textBaseline='middle'; x.fillText(t,a+w/2,b+h/2+1,w-20); };
  for(const s of PXST) box('s'+s.g,s.g); box('sFL','R5'); box('sR1','R1'); box('sR2','R2'); });
// the signs: departures boards, gate numbers, the airline counters, the shops (one picture, packed in shelves)
const PXS={c:document.createElement('canvas'),q:{},x:0,y:0,h:0,L:[],H:1024}; PXS.c.width=2048;
function pxArt(k,w,h,f){ if(PXS.x+w>2048){ PXS.x=0; PXS.y+=PXS.h+4; PXS.h=0; } PXS.q[k]=[PXS.x,PXS.y,w,h]; PXS.L.push([k,f]); PXS.x+=w+4; PXS.h=Math.max(PXS.h,h); }
const pxTx=(x,t,X,Y,f,c,al,mw)=>{ x.font=f; x.fillStyle=c; x.textAlign=al||'center'; x.textBaseline='middle'; x.fillText(t,X,Y,mw); };
const PXFLT=[['MA 214','VANCOUVER','14:05','D24','BOARDING','#7fe08a'],['NS 88','NEW YORK LGA','14:20','D23','ON TIME','#e8e8e8'],['6J 301','CALGARY','14:35','D22','ON TIME','#e8e8e8'],['LS 52','HALIFAX','14:50','D25','DELAYED','#ffb347'],
  ['MA 860','LONDON LHR','15:10','D28','ON TIME','#e8e8e8'],['NS 412','CHICAGO ORD','15:25','D26','GATE OPEN','#7fd0ff'],['6J 17','MONTRÉAL','15:40','D20','ON TIME','#e8e8e8'],['MA 7','TOKYO HND','16:00','D28','ON TIME','#e8e8e8'],['LS 230','WINNIPEG','16:15','D22','ON TIME','#e8e8e8'],['MA 1290','MIAMI','16:45','D24','CANCELLED','#ff6b5e']];
const PXARR=[['NS 21','BOSTON','13:40','LANDED','#7fe08a'],['MA 115','VANCOUVER','13:55','LANDED','#7fe08a'],['6J 44','OTTAWA','14:10','ON TIME','#e8e8e8'],['MA 849','PARIS CDG','14:25','ON TIME','#e8e8e8'],['LS 61','ST. JOHN\'S','14:40','DELAYED','#ffb347'],
  ['NS 300','LOS ANGELES','14:55','ON TIME','#e8e8e8'],['MA 431','EDMONTON','15:15','ON TIME','#e8e8e8'],['6J 90','REGINA','15:30','ON TIME','#e8e8e8'],['MA 96','FRANKFURT','15:50','ON TIME','#e8e8e8'],['NS 7','DENVER','16:05','EARLY','#7fd0ff']];
function pxBoard(x,w,h,title,rows,arr){ x.fillStyle='#0b1220'; x.fillRect(0,0,w,h); x.fillStyle='#14305e'; x.fillRect(0,0,w,46); pxTx(x,title,16,24,'bold 26px Archivo, sans-serif','#ffd27a','left'); pxTx(x,'✈',w-24,24,'26px sans-serif','#ffd27a');
  const C=arr?[14,96,262,348]:[14,96,262,318,384]; pxTx(x,'FLIGHT',C[0],60,'bold 12px Archivo, sans-serif','#8fa6c8','left'); pxTx(x,arr?'FROM':'DESTINATION',C[1],60,'bold 12px Archivo, sans-serif','#8fa6c8','left'); pxTx(x,'TIME',C[2],60,'bold 12px Archivo, sans-serif','#8fa6c8','left');
  if(!arr) pxTx(x,'GATE',C[3],60,'bold 12px Archivo, sans-serif','#8fa6c8','left'); pxTx(x,'STATUS',C[arr?3:4],60,'bold 12px Archivo, sans-serif','#8fa6c8','left');
  rows.forEach((r,i)=>{ const y=88+i*25.5; if(i%2){ x.fillStyle='rgba(255,255,255,.04)'; x.fillRect(0,y-12,w,25); } const f='bold 17px "Courier New", monospace'; pxTx(x,r[0],C[0],y,f,'#e8e8e8','left'); pxTx(x,r[1],C[1],y,f,'#ffffff','left',160); pxTx(x,r[2],C[2],y,f,'#e8e8e8','left');
    if(!arr){ pxTx(x,r[3],C[3],y,f,'#ffd27a','left'); pxTx(x,r[4],C[4],y,f,r[5],'left',120); } else pxTx(x,r[3],C[3],y,f,r[4],'left',150); }); }
pxArt('dep',512,348,(x,w,h)=>pxBoard(x,w,h,'DEPARTURES · DÉPARTS',PXFLT,false)); pxArt('arr',512,348,(x,w,h)=>pxBoard(x,w,h,'ARRIVALS · ARRIVÉES',PXARR,true));
pxArt('T1',1024,128,(x,w,h)=>{ x.fillStyle='#2a2d33'; x.fillRect(0,0,w,h); pxTx(x,'TERMINAL 1',w/2,h/2+4,'bold 92px Archivo, sans-serif','#ffffff','center',w-40); });
pxArt('YYZ',1024,128,(x,w,h)=>{ x.fillStyle='#2a2d33'; x.fillRect(0,0,w,h); pxTx(x,'TORONTO PEARSON',w/2-60,h/2+4,'bold 78px Archivo, sans-serif','#ffffff','center',w-220); x.fillStyle='#c8102e'; x.fillRect(w-170,22,150,84); pxTx(x,'YYZ',w-95,h/2+4,'bold 58px Archivo, sans-serif','#ffffff'); });
const PXAL={MA:['MAPLE AIR','#c8102e','#ffffff'],NS:['NORTHERN STAR','#173f8a','#ffffff'],'6J':['6IX JET','#1d1f24','#f2b134'],LS:['LAKESHORE','#12a3a8','#ffffff']};
for(const k in PXAL) pxArt('a'+k,512,96,(x,w,h)=>{ const [n,bg,fg]=PXAL[k]; x.fillStyle=bg; x.fillRect(0,0,w,h); x.fillStyle=fg; x.fillRect(16,h-14,w-32,3); pxTx(x,n,w/2,h/2-2,'bold 56px Archivo, sans-serif',fg,'center',w-40); });
for(const s of PXST) pxArt('g'+s.g,256,96,(x,w,h)=>{ x.fillStyle='#16171a'; x.fillRect(0,0,w,h); x.fillStyle='#f2c230'; x.fillRect(0,0,96,h); pxTx(x,s.g,48,h/2+2,'bold 50px Archivo, sans-serif','#16171a'); pxTx(x,'GATE',176,h/2-14,'bold 22px Archivo, sans-serif','#f2c230'); pxTx(x,s.g==='D26'?'↑':s.h>0?'←':s.h<0?'→':'↑',176,h/2+20,'bold 34px sans-serif','#ffffff'); });
const pxBand=(k,t,bg,fg,sub)=>pxArt(k,512,96,(x,w,h)=>{ x.fillStyle=bg; x.fillRect(0,0,w,h); pxTx(x,t,w/2,sub?h/2-12:h/2+2,'bold 46px Archivo, sans-serif',fg,'center',w-30); if(sub) pxTx(x,sub,w/2,h/2+26,'bold 20px Archivo, sans-serif',fg,'center',w-30); });
pxBand('sec','SECURITY · SÛRETÉ','#16171a','#f2c230','All gates D20 – D28 →'); pxBand('bag','BAGGAGE CLAIM','#16171a','#f2c230','Bagages · carousels 1 & 2'); pxBand('cafe','MAPLE BREW','#3b2416','#f3e3c8','coffee · donuts · bagels');
pxBand('duty','NORTHERN DUTY FREE','#0d2238','#e6c068','wine · spirits · maple'); pxBand('news','6IX NEWS & GIFTS','#c8102e','#ffffff'); pxBand('food','POUTINE & CO.','#1d1a17','#f2b134','fries · curds · gravy');
pxBand('info','i  INFORMATION','#173f8a','#ffffff'); pxBand('wash','WASHROOMS · TOILETTES','#16171a','#f2c230'); pxBand('hg1','HANGAR 1','#e9e6df','#2a2d33','MAPLE AIR TECHNICAL'); pxBand('hg2','HANGAR 2','#e9e6df','#2a2d33');
pxBand('cargo','PEARSON CARGO','#e9e6df','#173f8a'); pxBand('fire','FIRE · RESCUE','#b3202a','#ffffff','Station 1'); pxBand('park','P  TERMINAL 1 PARKING','#1f4e8c','#ffffff'); pxBand('af','AIR FORCE · 6 WING','#2e3a2a','#e9e6df','Authorized personnel only');
pxBand('dpt','✈  DEPARTURES · DÉPARTS','#2a2d33','#ffffff'); pxArt('wel',1024,96,(x,w,h)=>{ x.fillStyle='#c8102e'; x.fillRect(0,0,w,h); pxTx(x,'WELCOME TO TORONTO · BIENVENUE À TORONTO',w/2,h/2+2,'bold 52px Archivo, sans-serif','#ffffff','center',w-40); });
function pxArtAll(){ if(!PXS.tex){ PXS.H=Math.ceil((PXS.y+PXS.h+4)/4)*4; PXS.c.height=PXS.H; PXS.tex=new THREE.CanvasTexture(PXS.c); PXS.tex.anisotropy=MAXANI; } const x=PXS.c.getContext('2d'); for(const [k,f] of PXS.L){ const [a,b,w,h]=PXS.q[k]; x.save(); x.translate(a,b); x.beginPath(); x.rect(0,0,w,h); x.clip(); f(x,w,h); x.restore(); } PXS.tex.needsUpdate=true; }
pxArtAll(); if(document.fonts&&document.fonts.ready) document.fonts.ready.then(pxArtAll);
const PXM={rw:new THREE.MeshLambertMaterial({map:PXX.rw,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4}),tw:new THREE.MeshLambertMaterial({map:PXX.tw,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3}),
  ap:new THREE.MeshLambertMaterial({map:PXX.ap,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}),gr:new THREE.MeshLambertMaterial({map:PXX.gr,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1}),
  as:new THREE.MeshLambertMaterial({map:PXX.as,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}),tj:new THREE.MeshLambertMaterial({map:PXX.tj,polygonOffset:true,polygonOffsetFactor:-5,polygonOffsetUnits:-5}),st:HWM.street,
  mk:new THREE.MeshLambertMaterial({map:PXX.mk,alphaTest:.45,polygonOffset:true,polygonOffsetFactor:-6,polygonOffsetUnits:-6}),fn:new THREE.MeshLambertMaterial({map:PXX.fn,alphaTest:.35,side:THREE.DoubleSide}),
  sg:new THREE.MeshBasicMaterial({map:PXS.tex}),gl:new THREE.MeshPhongMaterial({color:'#5d7886',transparent:true,opacity:.46,shininess:120,specular:0xcfe4ef,side:THREE.DoubleSide,depthWrite:false}),lt:new THREE.MeshBasicMaterial({color:'#ffffff'})};
PXM.pool=HWY.pool.clone(); PXM.pool.polygonOffset=true; PXM.pool.polygonOffsetFactor=-10; PXM.pool.polygonOffsetUnits=-10; // light on the ground: its own, drawn over the painted apron
for(const k of ['rw','tw','gr','as','mk','tj']) PXM[k].userData.surf='ground'; /* not the apron: out here the ground shader takes light concrete for road paint */ PXM.sg.userData.glow=1.1; PXM.lt.userData.glow=2.4;

// ================= the builders =================
const PXB=new Map(), PXC=new THREE.Color();
function pxQ(k,A,B,C,D,uv,col,N){ N=N||[0,1,0]; let b=PXB.get(k); if(!b){ b={p:[],n:[],u:[],c:[],i:[]}; PXB.set(k,b); }
  const ux=B[0]-A[0],uy=B[1]-A[1],uz=B[2]-A[2],vx=C[0]-A[0],vy=C[1]-A[1],vz=C[2]-A[2]; if((uy*vz-uz*vy)*N[0]+(uz*vx-ux*vz)*N[1]+(ux*vy-uy*vx)*N[2]<0){ const t=B; B=D; D=t; if(uv) uv=[uv[0],uv[3],uv[2],uv[1]]; }
  const P=[A,B,C,D], v0=b.p.length/3; PXC.set(col||'#ffffff');
  for(let k2=0;k2<4;k2++){ b.p.push(P[k2][0],P[k2][1],P[k2][2]); b.n.push(N[0],N[1],N[2]); b.c.push(PXC.r,PXC.g,PXC.b); b.u.push(uv?uv[k2][0]:0,uv?uv[k2][1]:0); } b.i.push(v0,v0+1,v0+2,v0,v0+2,v0+3); }
const pxRect=(k,x0,z0,x1,z1,y,su,sv,col)=>pxQ(k,[x0,y,z0],[x1,y,z0],[x1,y,z1],[x0,y,z1],[[x0/su,z0/sv],[x1/su,z0/sv],[x1/su,z1/sv],[x0/su,z1/sv]],col);
const pxStripX=(k,x0,x1,z,w,y,L,col)=>pxQ(k,[x0,y,z+w/2],[x0,y,z-w/2],[x1,y,z-w/2],[x1,y,z+w/2],[[0,x0/L],[1,x0/L],[1,x1/L],[0,x1/L]],col);
const pxStripZ=(k,x,z0,z1,w,y,L,col)=>pxQ(k,[x-w/2,y,z0],[x+w/2,y,z0],[x+w/2,y,z1],[x-w/2,y,z1],[[0,z0/L],[1,z0/L],[1,z1/L],[0,z1/L]],col);
const pxJoins=()=>{ const L=[]; for(const [x,za,zb] of PXCN) for(const t of PXTW){ if(x<t[0]||x>t[2]) continue; for(const [z1,z2] of [[za,zb],[zb,za]]) if(Math.abs(z1-t[1])<1) L.push({x,z:z1,sg:Math.sign(z2-z1)}); } return L; }; // where a link meets a taxiway
function pxDecal(reg,x,z,w,l,h,y){ const R=PXMK[reg], fx=Math.sin(h), fz=Math.cos(h), rx=-fz, rz=fx, u0=R[0]/1024, u1=(R[0]+R[2])/1024, v0=1-(R[1]+R[3])/1024, v1=1-R[1]/1024; y=y||.04;
  const P=(a,b)=>[x+rx*a+fx*b,y,z+rz*a+fz*b]; pxQ('mk',P(-w/2,-l/2),P(w/2,-l/2),P(w/2,l/2),P(-w/2,l/2),[[u0,v0],[u1,v0],[u1,v1],[u0,v1]]); }
function pxSign(k,x,y,z,w,h,a,two){ const R=PXS.q[k]; if(!R) return; const u0=R[0]/2048, u1=(R[0]+R[2])/2048, v0=1-(R[1]+R[3])/PXS.H, v1=1-R[1]/PXS.H;
  for(const s of two?[1,-1]:[1]){ const aa=s>0?a:a+Math.PI, nx=Math.sin(aa), nz=Math.cos(aa), rx=nz, rz=-nx, o=.03*s;
    const P=(i,j)=>[x+rx*i*w/2+Math.sin(a)*o,y+j*h/2,z+rz*i*w/2+Math.cos(a)*o]; pxQ('sg',P(-1,-1),P(1,-1),P(1,1),P(-1,1),[[u0,v0],[u1,v0],[u1,v1],[u0,v1]],null,[nx,0,nz]); } }
function pxFlush(k,mat,par,o){ const b=PXB.get(k); PXB.delete(k); if(!b||!b.p.length) return null; const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(b.p,3)); g.setAttribute('normal',new THREE.Float32BufferAttribute(b.n,3)); g.setAttribute('uv',new THREE.Float32BufferAttribute(b.u,2)); g.setAttribute('color',new THREE.Float32BufferAttribute(b.c,3)); g.setIndex(b.i); g.computeBoundingSphere();
  const m=new THREE.Mesh(g,mat); m.receiveShadow=!(o&&o.nr); m.castShadow=!!(o&&o.cs); m.matrixAutoUpdate=false; m.updateMatrix(); (par||PX.g).add(m); return m; }
function pxMesh(b,mat,par,cs,rs){ if(!b.p.length) return null; const m=new THREE.Mesh(sbGeo(b),mat); m.castShadow=cs!==false; m.receiveShadow=rs!==false; m.matrixAutoUpdate=false; m.updateMatrix(); m.geometry.computeBoundingSphere(); (par||PX.g).add(m); return m; }
// a box turned to face a: built along z at the origin, then turned and moved (for jet bridges, trucks on the apron)
function pxBoxA(b,x,y,z,w,h,d,a,col,kind,ox,oz){ const c=Math.cos(a), s=Math.sin(a); ox=ox||0; oz=oz||0; const q=BXL; BXL=.5; boxR(b,ox,0,oz,w,h,d,.001,col,kind,(px,py,pz)=>[x+px*c+pz*s,y+py,z-px*s+pz*c]); BXL=q; }
const {black:pkB,gloss:pkG,chrome:pkC,metal:pkM,glass:pkS,light:pkI,cloth:pkF,leather:pkL,wood:pkW}=MK;

// ================= airliners: a narrow-body (38 m) and a wide-body (62 m), in four liveries =================
const PXLV={maple:{b:'#f4f4f2',t:'#c8102e',u:'#dcdde0',c:'#c8102e',e:'#c8102e'},north:{b:'#f2f4f7',t:'#173f8a',u:'#173f8a',c:'#2f8fd8',e:'#e1e4e8'},
  sixjet:{b:'#24272d',t:'#f2b134',u:'#24272d',c:'#f2b134',e:'#2c2f35'},lake:{b:'#f4f6f6',t:'#12a3a8',u:'#f4f6f6',c:'#12a3a8',e:'#12a3a8'}};
const PXGEO={};
const PXFR=[[19,.03,-.36],[18.75,.25,-.3],[18.3,.5,-.2],[17.6,.72,-.11],[16.6,.89,-.04],[15.3,.98,0],[14,1,0],[-8,1,0],[-10.5,.95,.12],[-13.5,.78,.5],[-16.2,.52,.98],[-18.2,.28,1.38],[-19,.14,1.52]];
function pxLiner(wide,lv){ const key=(wide?'W':'N')+lv; if(PXGEO[key]) return PXGEO[key];
  const L=PXLV[lv]||PXLV.maple, b=shp(), S=wide?1.46:1, Z=wide?62/38:1, WX=wide?1.74:1, WC=wide?1.62:1, r=1.98*S, yc=wide?5.2:3.6;
  const fr=z=>{ z/=Z; for(let k=0;k<PXFR.length-1;k++){ const A=PXFR[k], B=PXFR[k+1]; if(z<=A[0]&&z>=B[0]){ const t=(A[0]-z)/(A[0]-B[0]); return [lerp(A[1],B[1],t)*r,lerp(A[2],B[2],t)*S]; } } return [.05,0]; };
  const skin=(z0,z1,t0,t1,col,kd,s,n)=>{ const R=[]; n=n||6; for(let i=0;i<=n;i++){ const z=lerp(z0,z1,i/n)*Z, q=fr(z); R.push({x:0,y:yc+q[1],z,a:q[0]*s,b:q[0]*1.02*s,n:2}); } loft(b,R,Math.max(3,Math.round((t1-t0)*9)),{ax:'z',col,kind:kd,a0:t0*Math.PI,a1:t1*Math.PI,cap0:false,cap1:false}); };
  loft(b,PXFR.map(q=>({x:0,y:yc+q[2]*S,z:q[0]*Z,a:Math.max(.02,q[1]*r),b:Math.max(.02,q[1]*r*1.02),n:2})),24,{ax:'z',col:L.b,kind:pkG});
  if(L.u!==L.b) skin(15.3,-10.5,.64,1.36,L.u,pkG,1.006,10);
  for(const [t0,t1] of [[.40,.43],[1.57,1.60]]) skin(15.6,-14,t0,t1,L.c,pkG,1.01,10); // the cheatline under the windows
  skin(18.32,17.9,-.44,.44,'#16191e',pkS,1.012,2); for(const [t0,t1] of [[.29,.44],[1.56,1.71]]) skin(17.9,16.35,t0,t1,'#16191e',pkS,1.012,3); // the cockpit windows
  { const wy=yc+.3*r, wx=r*.955+.004; for(let z=13.1;z>-12.6;z-=.53){ if(z<11.9&&z>11.0||(z<-.6&&z>-1.5)) continue; for(const s of [-1,1]) bq(b,s*wx,wy,z*Z,.04,.30*S,.22*S,'#1b2129',pkS); } // the window row
    for(const [z,s] of [[14.6,1],[14.6,-1],[-14.4,1],[-14.4,-1],[-1.05,1],[-1.05,-1]]){ const big=Math.abs(z)>10; bq(b,s*(r*.985),yc-.05*S+(big?0:.2*S),z*Z,.03,(big?1.85:1.1)*S,(big?.86:.55)*S,shade(L.b,.82),pkG); } } // doors and the over-wing exits
  // wings: root, kink, tip (sweep, dihedral, a lens of an airfoil), winglets, flap fairings
  let ENG=null; const WR=[[1.7,6.6,1.2,.40],[6.2,4.3,-1.25,.27],[17,1.45,-6.5,.07]];
  for(const s of [-1,1]){ loft(b,WR.map(([x,c,z,t])=>({x:s*x*WX,y:yc-.55*r+(x-1.7)*WX*.096,z:z*Z,a:c*WC/2,b:t*WC,n:2})),12,{ax:'x',col:'#d8dadd',kind:pkG});
    const tx=s*17*WX, ty=yc-.55*r+15.3*WX*.096, tz=-6.5*Z; loft(b,[{x:tx,y:ty,z:tz,a:.07,b:.75*WC},{x:tx+s*.25,y:ty+1.9*S,z:tz-1.1*WC,a:.04,b:.32*WC}],8,{ax:'y',col:L.t,kind:pkG});
    for(const xx of [4.6,9.2,13.2]){ const f=(xx-1.7)/15.3, zt=lerp(1.2,-6.5,f)*Z-lerp(6.6,1.45,f)*WC/2; ball(b,s*xx*WX,yc-.55*r+(xx-1.7)*WX*.096-.2*S,zt+.4,.16*S,.22*S,1.25*WC,'#d8dadd',pkG,8,4); }
    // the engine under the wing
    const ex=s*5.7*WX, er=(wide?1.58:.98), el=(wide?6:4), zl=lerp(1.2*Z+6.6*WC/2,-1.25*Z+4.3*WC/2,.889), ez=zl+el*.5-el*.18, wyE=yc-.55*r+4*WX*.096-.28*WC, ey=wyE-.18-er; ENG={x:Math.abs(ex),y:ey,z:ez,r:er,l:el};
    loft(b,[{x:ex,y:ey,z:ez+el*.40,a:er*.84,b:er*.84,col:'#1d1f23',kind:pkB},{x:ex,y:ey,z:ez+el*.5,a:er*.95,b:er*.95,col:'#c9ccd1',kind:pkC},{x:ex,y:ey,z:ez+el*.44,a:er,b:er,col:L.e,kind:pkG},{x:ex,y:ey,z:ez+el*.1,a:er*1.02,b:er*1.02},{x:ex,y:ey,z:ez-el*.32,a:er*.9,b:er*.9},{x:ex,y:ey,z:ez-el*.5,a:er*.62,b:er*.62,col:'#8c9096',kind:pkM}],18,{ax:'z',col:L.e,kind:pkG});
    loft(b,[{x:ex,y:ey,z:ez+el*.41,a:er*.24,b:er*.24},{x:ex,y:ey,z:ez+el*.41+er*.42,a:.02,b:.02}],10,{ax:'z',col:'#c9ccd1',kind:pkC});
    loft(b,[{x:ex,y:ey,z:ez-el*.5,a:er*.42,b:er*.42},{x:ex,y:ey,z:ez-el*.5-er*.7,a:.04,b:.04}],10,{ax:'z',col:'#6c7076',kind:pkM});
    bq(b,ex,ey+er+.1,ez-el*.08,.32*S,.5,el*.78,L.b,pkG); }
  // the tail: fin (with the airline's mark), stabilisers, the APU exhaust
  loft(b,[{x:0,y:yc+.5*r,z:-14.6*Z,a:.24*S,b:3.2*Z},{x:0,y:yc+r+5.7*S,z:-18.4*Z,a:.09*S,b:1.25*Z}],10,{ax:'y',col:L.t,kind:pkG});
  { const fy=yc+r+2.6*S, fz=-16.6*Z; loft(b,[{x:-.2*S,y:fy,z:fz,a:1.05*S,b:1.05*S},{x:.2*S,y:fy,z:fz,a:1.05*S,b:1.05*S}],20,{ax:'x',col:'#f4f4f2',kind:pkG}); loft(b,[{x:-.21*S,y:fy,z:fz,a:.62*S,b:.62*S},{x:.21*S,y:fy,z:fz,a:.62*S,b:.62*S}],16,{ax:'x',col:L.t,kind:pkG}); }
  for(const s of [-1,1]) loft(b,[{x:s*.4*S,y:yc+.45*r,z:-15.8*Z,a:1.9*Z,b:.2*S},{x:s*6.2*WX,y:yc+.45*r+.6,z:-18.5*Z,a:.65*Z,b:.06*S}],10,{ax:'x',col:L.b,kind:pkG});
  loft(b,[{x:0,y:yc+1.52*S,z:-19*Z,a:.16*S,b:.16*S,col:'#2a2c30',kind:pkM},{x:0,y:yc+1.52*S,z:-19.2*Z,a:.11*S,b:.11*S}],8,{ax:'z',col:'#2a2c30',kind:pkM});
  // landing gear: the nose leg and the mains (two wheels a side, four on the big one)
  { const nw=wide?.6:.4, nz=14.1*Z; rod(b,[0,yc-r+.3,nz],[0,nw,nz],.1*S,'#b9bec4',pkC,8); for(const s of [-1,1]) loft(b,[{x:s*.14,y:nw,z:nz,a:nw,b:nw},{x:s*(.14+.3*S),y:nw,z:nz,a:nw,b:nw}],12,{ax:'x',col:'#18191b',kind:pkB});
    const mw=wide?.66:.58, mx=(wide?4.7:3.8), mz=-1.3*Z, my=yc-.55*r+(mx/WX-1.7)*WX*.096-.25;
    for(const s of [-1,1]){ rod(b,[s*mx,my,mz],[s*mx,mw,mz],.15*S,'#b9bec4',pkC,8); for(const dz of wide?[-.8,.8]:[0]) for(const o of [-.45,.45]) loft(b,[{x:s*mx+o-.17,y:mw,z:mz+dz,a:mw,b:mw},{x:s*mx+o+.17,y:mw,z:mz+dz,a:mw,b:mw}],12,{ax:'x',col:'#18191b',kind:pkB}); if(wide) bq(b,s*mx,mw,mz,.2,.16,2.2,'#9aa0a6',pkM); } }
  const g=sbGeo(b); g.computeBoundingSphere(); g.userData={yc,r,eng:ENG,L:38*Z,span:17*WX,wide:!!wide,door:{x:r+.2,y:yc-.95*S,z:(19-5.2)*Z-(wide?1.6:0)}}; return PXGEO[key]=g; }

// ---- the fighter: twin tails, twin engines, a bubble canopy, four missiles under the wings ----
function pxFighterGeo(){ if(PXGEO.F) return PXGEO.F; const b=shp(), yc=1.95, C='#8d969e', D='#6f7880';
  loft(b,[[8.6,.04,.04,-.05,2],[7.8,.3,.3,-.05,2],[6.6,.55,.52,0,2],[5.2,.72,.7,.05,2.2],[3.0,.82,.78,.05,2.6],[1.0,1.45,.72,-.05,3],[-2,1.55,.7,0,3],[-5.5,1.35,.66,.05,3],[-7.6,1.1,.55,.05,3],[-8.0,1.02,.5,.05,3]].map(([z,a,bb,dy,n])=>({x:0,y:yc+dy,z,a,b:bb,n})),20,{ax:'z',col:C,kind:pkG});
  loft(b,[{x:0,y:yc-.05,z:8.62,a:.05,b:.05},{x:0,y:yc-.05,z:7.4,a:.34,b:.34}],12,{ax:'z',col:'#7a8289',kind:pkG});
  ball(b,0,yc+.66,4.0,.47,.5,1.65,'#3a3420',pkS,14,7); bq(b,0,yc+.66,2.4,.08,.42,.12,D,pkG);
  for(const s of [-1,1]){ loft(b,[{x:s*1.2,y:yc-.12,z:-2.1,a:2.7,b:.16},{x:s*6.2,y:yc-.06,z:-4.6,a:.75,b:.05}],10,{ax:'x',col:C,kind:pkG}); // wings
    loft(b,[{x:s*.9,y:yc+.05,z:3.6,a:.9,b:.05},{x:s*1.5,y:yc,z:1.0,a:2.2,b:.08}],8,{ax:'x',col:C,kind:pkG}); // the leading-edge extensions
    loft(b,[{x:s*1.0,y:yc+.35,z:-5.9,b:1.65,a:.11},{x:s*1.75,y:yc+3.0,z:-7.2,b:.65,a:.04}],10,{ax:'y',col:D,kind:pkG}); // the tails, leaning out
    loft(b,[{x:s*1.1,y:yc-.18,z:-7.1,a:1.3,b:.09},{x:s*3.7,y:yc-.2,z:-7.9,a:.5,b:.04}],8,{ax:'x',col:C,kind:pkG}); // the stabilators
    bq(b,s*1.28,yc-.32,.55,.52,.62,1.3,'#202226',pkB); // the intakes
    loft(b,[{x:s*.56,y:yc+.02,z:-7.55,a:.46,b:.46},{x:s*.56,y:yc+.02,z:-8.75,a:.4,b:.4}],14,{ax:'z',col:'#3a3d42',kind:pkM}); // the nozzles
    for(const xx of [3.0,4.6]) bq(b,s*xx,yc-.28,-3.3,.08,.2,1.6,D,pkM); // pylons
    ball(b,s*6.25,yc-.05,-4.6,.07,.07,.07,s>0?'#ff2a2a':'#2aff5a',pkI,6,4); }
  rod(b,[0,yc-.6,4.6],[0,.3,4.6],.07,'#b9bec4',pkC,8); loft(b,[{x:-.12,y:.3,z:4.6,a:.3,b:.3},{x:.12,y:.3,z:4.6,a:.3,b:.3}],12,{ax:'x',col:'#18191b',kind:pkB});
  for(const s of [-1,1]){ rod(b,[s*1.4,yc-.5,-2.4],[s*1.5,.4,-2.4],.08,'#b9bec4',pkC,8); loft(b,[{x:s*1.5-.14,y:.4,z:-2.4,a:.4,b:.4},{x:s*1.5+.14,y:.4,z:-2.4,a:.4,b:.4}],12,{ax:'x',col:'#18191b',kind:pkB}); }
  const g=sbGeo(b); g.computeBoundingSphere(); return PXGEO.F=g; }
function pxMissileGeo(){ if(PXGEO.M) return PXGEO.M; const b=shp(); loft(b,[{x:0,y:0,z:1.45,a:.01,b:.01},{x:0,y:0,z:1.15,a:.09,b:.09,col:'#e9e9e4'},{x:0,y:0,z:-1.4,a:.09,b:.09}],10,{ax:'z',col:'#2a2c30',kind:pkG});
  for(const [z,l] of [[-1.25,.22],[.9,.12]]) for(const r of [0,1]) bq(b,0,0,z,r?.03:l*2+.18,r?l*2+.18:.03,.28,'#cfd2d4',pkG); const g=sbGeo(b); g.computeBoundingSphere(); return PXGEO.M=g; }
// ---- a little two-seat helicopter ----
function pxHeliGeo(col){ const k='H'+col; if(PXGEO[k]) return PXGEO[k]; const b=shp(), c=col;
  // a light two-seater: a teardrop cabin with a glass bubble, the gearbox cowl on top, the engine open behind the seats, a slim bare metal tail boom
  ball(b,0,1.3,.95,.9,.88,1.2,c,pkG,14,8); ball(b,0,1.5,1.42,.86,.76,.95,'#22303a',pkS,12,6);
  loft(b,[{x:0,y:1.3,z:.25,a:.8,b:.8},{x:0,y:1.5,z:-.3,a:.5,b:.56},{x:0,y:1.62,z:-.62,a:.26,b:.32}],12,{ax:'z',col:c,kind:pkG});
  boxR(b,0,2.17,.5,.46,.44,1.1,.16,c,pkG); rod(b,[0,2.38,.9],[0,2.62,.9],.07,'#2a2c30',pkM,8);
  bq(b,0,1.28,-.78,.5,.44,.62,'#3b3f45',pkM); rod(b,[.12,1.5,-.8],[.3,1.62,-1.2],.07,'#2a2c30',pkM,8);
  loft(b,[{x:0,y:1.72,z:-.5,a:.12,b:.14},{x:0,y:1.84,z:-4.6,a:.055,b:.065}],10,{ax:'z',col:'#c3c8cd',kind:pkM});
  loft(b,[{x:0,y:1.55,z:-4.45,a:.05,b:.42},{x:0,y:2.55,z:-4.9,a:.03,b:.25}],8,{ax:'y',col:c,kind:pkG}); bq(b,0,1.86,-4.3,1.3,.05,.35,c,pkG); ball(b,.05,2.1,-4.75,.1,.1,.13,'#3b3f45',pkM,8,5);
  for(const s of [-1,1]){ rod(b,[s*.75,.1,2.1],[s*.75,.1,-.9],.05,'#b9bec4',pkC,6); for(const z of [1.4,-.2]) rod(b,[s*.72,.12,z],[s*.5,.75,z],.04,'#b9bec4',pkC,6); }
  ball(b,0,2.62,-4.85,.06,.06,.06,'#ff2a2a',pkI,6,4); const g=sbGeo(b); g.computeBoundingSphere(); return PXGEO[k]=g; }

// ---- the specs: fly them like the island's plane and jet (lkPlane / lkHeli), with their own numbers ----
const PXBLUR=new THREE.CircleGeometry(4.2,24).rotateX(-Math.PI/2), PXTBLUR=new THREE.CircleGeometry(.62,12).rotateY(Math.PI/2), PXBLADE=new THREE.BoxGeometry(8.4,.04,.22), PXTBL=new THREE.BoxGeometry(.04,1.2,.1);
lkSpec('liner',{nm:'Maple Air narrow-body',L:38,w:4,bh:1.6,max:96,A:5.5,vto:55,stall:42,turn:.5,pitchR:.42,hp:900,mass:30,air:'plane',jet:true,R:6,snd:'jet',span:16.8,wy:3.2,ny:3.4,camD:44,camH:10,camY:4,drv:{k:.92,hips:3.62,x:.5,z:16.0},
  make(lv){ const g=new THREE.Group(), body=MULTI.clone(), m=new THREE.Mesh(pxLiner(false,PXLV[lv]?lv:'maple'),body); m.castShadow=m.receiveShadow=true; g.add(m);
    return {g,body,bar:null,color:'#ffffff',cabM:null,wheels:lkWheels(g),hl:null,drv:lkSeat(g,SPEC.liner.drv),nav:lkNav(g,[[LK_RED,17.1,4.08,-6.4],[LK_GRN,-17.1,4.08,-6.4],[LK_WHT,0,5.0,-19.1],[LK_RED,0,5.62,0]])}; }});
SPEC.liner.parts=[{k:'body',mn:[-2,1.6,-19],mx:[2,5.6,19]},{k:'body',mn:[-17,2.2,-7],mx:[17,3.4,4]},{k:'body',mn:[-.3,5,-19],mx:[.3,11.4,-12]}];
lkSpec('fighter',{nm:'Lynx F-6',L:17.4,w:2.8,bh:1.2,max:172,A:30,vto:50,stall:36,turn:1.9,pitchR:1.6,hp:320,mass:5,air:'plane',jet:true,R:5,snd:'jet',span:6.2,wy:1.9,ny:1.9,camD:20,camH:4.6,mis:4,drv:{k:.9,hips:2.0,x:0,z:4.0},
  make(){ const g=new THREE.Group(), body=MULTI.clone(), m=new THREE.Mesh(pxFighterGeo(),body); m.castShadow=m.receiveShadow=true; g.add(m);
    const mis=[]; for(const [x,z] of [[-4.6,-3.3],[4.6,-3.3],[-3.0,-3.3],[3.0,-3.3]]){ const q=new THREE.Mesh(pxMissileGeo(),MULTI); q.position.set(x,1.95-.5,z); q.castShadow=true; g.add(q); mis.push(q); }
    const glow=[]; for(const s of [-1,1]){ const q=new THREE.Mesh(new THREE.ConeGeometry(.36,2.4,12).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:'#ff9a3d',transparent:true,opacity:.85,depthWrite:false})); q.position.set(s*.56,1.97,-9.9); q.visible=false; q._noHD=true; g.add(q); glow.push(q); }
    return {g,body,bar:null,color:'#ffffff',cabM:null,wheels:lkWheels(g),hl:null,drv:lkSeat(g,SPEC.fighter.drv),nav:lkNav(g,[[LK_RED,6.3,1.9,-4.6],[LK_GRN,-6.3,1.9,-4.6],[LK_WHT,0,2.0,-8.8]]),glow,mis}; }});
SPEC.fighter.parts=[{k:'body',mn:[-1.5,1.2,-8.7],mx:[1.5,2.8,8.6]},{k:'body',mn:[-6.2,1.7,-5.4],mx:[6.2,2.0,0]},{k:'body',mn:[-1.8,2.2,-8],mx:[1.8,5,-5.5]}];
lkSpec('heli2',{nm:'Wren R2',L:8.4,w:2.0,bh:.9,max:40,hp:140,mass:1.2,air:'heli',R:4.6,snd:'heli',drv:{k:.9,hips:.78,x:.32,z:1.45},
  make(col){ const g=new THREE.Group(), body=MULTI.clone(), m=new THREE.Mesh(pxHeliGeo(col||'#c8102e'),body); m.castShadow=m.receiveShadow=true; g.add(m); const dark=lam('#2a2c30');
    const rotor=new THREE.Group(); rotor.position.set(0,2.66,.9); g.add(rotor); const b1=new THREE.Mesh(PXBLADE,dark); b1.castShadow=true; rotor.add(b1);
    const disc=new THREE.Mesh(PXBLUR,LK_BLUR); disc.position.set(0,2.7,.9); g.add(disc);
    const tail=new THREE.Group(); tail.position.set(.14,2.1,-4.75); g.add(tail); tail.add(new THREE.Mesh(PXTBL,dark)); const tdisc=new THREE.Mesh(PXTBLUR,LK_BLUR); tdisc.position.set(.16,2.1,-4.75); g.add(tdisc);
    return {g,body,bar:null,color:'#ffffff',cabM:null,wheels:lkWheels(g),hl:null,drv:lkSeat(g,SPEC.heli2.drv),nav:lkNav(g,[[LK_RED,1.0,1.3,1.2],[LK_GRN,-1.0,1.3,1.2],[LK_WHT,0,2.62,-4.85],[LK_RED,0,2.3,-.2]]),rotor,tail,disc,tdisc}; }});
SPEC.heli2.parts=[{k:'body',mn:[-1,.3,-.4],mx:[1,2.3,2.5]},{k:'body',mn:[-.3,1.3,-4.9],mx:[.3,2.5,-.4]}];
{ const h0=lkAirHits; lkAirHits=function(v,nx,nz,ny){ const s=v.s; if(!s.span) return h0(v,nx,nz,ny); const c=Math.cos(v.h), sn=Math.sin(v.h); // wide wings: check the real tips
    if(lkWall(nx,nz,ny+.4,s.w*.45)) return 'body'; const wy=ny+s.wy; for(const sx of [-1,1]) if(lkWall(nx+sx*s.span*c,nz-sx*s.span*sn,wy,.3)) return 'wing'; if(lkWall(nx+sn*s.L*.45,nz+c*s.L*.45,ny+s.ny,.5)) return 'nose'; return null; }; }

function pxPlaneCol(x,z,h,G){ const fx=Math.sin(h), fz=Math.cos(h), lx=Math.cos(h), lz=-Math.sin(h), r=G.r, L2=G.L/2, E=G.eng; // you can't drive through a parked airliner
  const box=(x0,x1,z0,z1,hh)=>{ const c=[[x0,z0],[x1,z0],[x1,z1],[x0,z1]].map(([a,b])=>[x+lx*a+fx*b,z+lz*a+fz*b]); addCollider(Math.min(...c.map(q=>q[0])),Math.max(...c.map(q=>q[0])),Math.min(...c.map(q=>q[1])),Math.max(...c.map(q=>q[1])),hh); };
  box(-r,r,-L2+2,L2-.5,G.yc+r); for(const sd of [-1,1]) box(sd*E.x-E.r,sd*E.x+E.r,E.z-E.l/2,E.z+E.l/2,E.y+E.r); }

// a little truck: chassis, cab with glass, wheels; facing a. low: a tug or a belt loader. Returns where things are on it.
function pxVan(e,x,z,a,o){ const L=o.L, W=o.W||2.3, fx=Math.sin(a), fz=Math.cos(a), rx=Math.cos(a), rz=-Math.sin(a), at=(f,r)=>[x+fx*f+rx*r,z+fz*f+rz*r], cl=o.cabL||2.1, wr=o.low?.32:.48, ch=o.low?1.0:1.5, cy0=o.low?.55:.9;
  pxBoxA(e,x,wr+.25,z,W*.9,.3,L-.3,a,'#2a2c30',pkM);
  pxBoxA(e,x,cy0+ch/2,z,W,ch,cl,a,o.cab||'#e9e6df',pkG,0,L/2-cl/2); pxBoxA(e,x,cy0+ch*.72,z,W-.14,ch*.42,.05,a,'#1c2128',pkS,0,L/2+.005);
  for(const s of [-1,1]) pxBoxA(e,x,cy0+ch*.72,z,.05,ch*.38,cl*.55,a,'#1c2128',pkS,s*(W/2+.005),L/2-cl*.42);
  for(const f of o.axles||[L/2-Math.min(1.1,L*.3),-L/2+Math.min(1.2,L*.3)]) for(const s of [-1,1]){ const [cx,cz]=at(f,s*(W/2-.18)); rod(e,[cx-rx*.17,wr,cz-rz*.17],[cx+rx*.17,wr,cz+rz*.17],wr,'#18191b',pkB,12); }
  return {at,fx,fz,rx,rz}; }
function pxCart(e,x,z,a,col){ const fx=Math.sin(a), fz=Math.cos(a), rx=Math.cos(a), rz=-Math.sin(a); // a baggage cart: a roof on posts, the bags inside
  pxBoxA(e,x,.5,z,1.5,.12,2.6,a,'#5d6166',pkM); pxBoxA(e,x,1.05,z,1.3,.95,2.3,a,col,pkF); pxBoxA(e,x,1.75,z,1.56,.08,2.7,a,'#5d6166',pkM);
  for(const f of [-1.25,1.25]) for(const s of [-1,1]){ const cx=x+fx*f+rx*s*.72, cz=z+fz*f+rz*s*.72; rod(e,[cx,.55,cz],[cx,1.72,cz],.035,'#9aa0a6',pkM,4); }
  for(const f of [-.9,.9]) for(const s of [-1,1]){ const cx=x+fx*f+rx*s*.6, cz=z+fz*f+rz*s*.6; rod(e,[cx-rx*.06,.2,cz-rz*.06],[cx+rx*.06,.2,cz+rz*.06],.2,'#18191b',pkB,8); }
  rod(e,[x+fx*1.3,.4,z+fz*1.3],[x+fx*2.0,.35,z+fz*2.0],.03,'#2a2c30',pkM,4); }

// ================= building it, a piece per frame =================
const PXSTG=[
  function ground(){ // grass, runways, taxiways, aprons, roads, the car park
    pxRect('gr',-2040,-1840,-1052,PXQ.z0,.012,16,24); pxRect('gr',-2040,PXQ.z0,PXQ.x0,-1251,.012,16,24); pxRect('gr',PXQ.x1,PXQ.z0,-1052,-1251,.012,16,24); // (not under the pier: from far off it would show through its floor)
    for(const R of PXR) pxStripX('rw',R.x0,R.x1,R.z,58,.03,60);
    for(const [x0,z0,x1] of PXTW) pxStripX('tw',x0,x1,z0,27,.025,20);
    for(const [x,za,zb] of PXCN){ const lo=Math.min(za,zb), hi=Math.max(za,zb), cov=[]; for(const R of PXR) if(x>=R.x0&&x<=R.x1) cov.push([R.z-29,R.z+29]); for(const t of PXTW) if(x>=t[0]&&x<=t[2]) cov.push([t[1]-13.5,t[1]+13.5]);
      cov.sort((a,b)=>a[0]-b[0]); let z=lo; for(const [c0,c1] of cov){ if(c1<=z) continue; if(c0>z) pxStripZ('tw',x,z,Math.min(c0,hi),27,.025,20); z=Math.max(z,c1); if(z>=hi) break; } if(z<hi) pxStripZ('tw',x,z,hi,27,.025,20); }
    for(const J of pxJoins()) pxRect('tj',J.x-11.5,J.z+J.sg*.6,J.x+11.5,J.z+J.sg*13.6,.027,10,10);
    const A=PXAP, Q=PXQ; pxRect('ap',A.x0,A.z0,Q.x0,A.z1,.02,20,20); pxRect('ap',Q.x0,A.z0,Q.x1,Q.z0,.02,20,20); pxRect('ap',Q.x1,A.z0,A.x1,A.z1,.02,20,20);
    pxRect('ap',PXML.x0,PXML.z0,PXML.x1,PXML.z1,.02,20,20,'#e6e1d6'); pxRect('ap',-1910,-1490,-1840,-1262,.02,20,20,'#cdc9c0');
    pxRect('ap',PXFIRE.x0-6,PXFIRE.z0-4,PXFIRE.x1+6,PXFIRE.z1+14,.02,20,20,'#cdc9c0'); pxRect('ap',-1660,-1180,-1340,-1174.2,.032,20,20,'#e2ddd2'); pxRect('ap',PXTWR.x-16,PXTWR.z-12,PXTWR.x+14,PXTWR.z+12,.02,20,20,'#d8d3c8');
    for(const r of PXRD){ if(r.ns) pxStripZ('st',(r.x0+r.x1)/2,r.z0,r.z1,16,.03,12); else pxStripX('st',r.x0,r.x1,(r.z0+r.z1)/2,16,.03,12); }
    pxRect('as',PXLOT.x0,PXLOT.z0,PXLOT.x1,PXLOT.z1,.028,10,10); pxRect('as',PXGAR.x0-8,PXGAR.z0-6,PXGAR.x1+6,PXGAR.z1+6,.026,10,10);
    pxFlush('gr',PXM.gr); pxFlush('rw',PXM.rw); pxFlush('tw',PXM.tw); pxFlush('tj',PXM.tj); pxFlush('ap',PXM.ap); pxFlush('st',PXM.st); pxFlush('as',PXM.as); },
  function paint(){ // everything painted on the ground
    for(const R of PXR) for(const e of [0,1]){ const h=e?-Math.PI/2:Math.PI/2, fx=e?-1:1, at=d=>(e?R.x1:R.x0)+fx*d;
      pxDecal('thr',at(21),R.z,46,30,h); pxDecal(e?R.b:R.a,at(56),R.z,18,36,h);
      for(const s of [-1,1]){ pxDecal('w',at(205),R.z+s*14,10,45,h); for(const [d,n] of [[110,3],[290,2],[370,1]]) for(let k=0;k<n;k++) pxDecal('w',at(d),R.z+s*(6+k*2.8),1.8,22,h); } }
    for(const J of pxJoins()) pxDecal('y',J.x,J.z+J.sg*7.1,.35,13,0);
    for(const [x,za,zb] of PXCN) for(const R of PXR) for(const [z1,z2] of [[za,zb],[zb,za]]) if(Math.abs(z1-R.z)<1&&x>=R.x0&&x<=R.x1){ const sg=Math.sign(z2-z1); pxDecal('y',x,R.z+sg*15,.35,30,0); } // lead-on lines
    for(const [x,za,zb] of PXCN) for(const R of PXR){ if(x<R.x0||x>R.x1) continue; for(const s of [-1,1]){ const z=R.z+s*45; if(z<Math.min(za,zb)||z>Math.max(za,zb)) continue; pxDecal('hold',x,z,23,3.6,s>0?Math.PI:0); } }
    const lead=(x,z,h,L,len,lab)=>{ const fx=Math.sin(h), fz=Math.cos(h), nx=x+fx*L/2, nz=z+fz*L/2; pxDecal('y',nx-fx*len/2,nz-fz*len/2,.35,len,h); pxDecal('y',nx-fx*(L*.13),nz-fz*(L*.13),5,.45,h); if(lab) pxDecal(lab,nx-fx*(len-4),nz-fz*(len-4),6,3,h); };
    for(const s of PXST) lead(s.x,s.z,s.h,s.w?62:38,s.w?95:70,'s'+s.g);
    lead(PXRS[0].x,PXRS[0].z,0,38,62,'sR1'); lead(PXRS[1].x,PXRS[1].z,0,38,62,'sR2'); lead(PXFL.x,PXFL.z,PXFL.h,38,60,'sFL'); for(const [x,z] of PXFJ) lead(x,z,Math.PI,17,40);
    for(const [x,z] of PXPAD) pxDecal('pad',x,z,22,22,0);
    for(const zz of [-1262,-1270]) for(const [a,b] of [[PXAP.x0,PXQ.x0],[PXQ.x1,PXAP.x1]]) pxDecal('w',(a+b)/2,zz,.25,b-a,Math.PI/2);
    for(const s of PXST){ const fx=Math.sin(s.h), fz=Math.cos(s.h), L=s.w?62:38; for(const sd of [-1,1]){ const rx=-fz*sd, rz=fx*sd, half=(s.w?30:18)+3; pxDecal('r',s.x+rx*half,s.z+rz*half,.3,L+6,s.h); } } // the red lines around each stand
    // the car park: stalls in double rows
    for(let z=PXLOT.z0+16;z<PXLOT.z1-8;z+=32){ for(let x=PXLOT.x0+6;x<=PXLOT.x1-6;x+=2.8) pxDecal('w',x,z,.15,11.4,0,.04); pxDecal('w',(PXLOT.x0+PXLOT.x1)/2,z,.15,PXLOT.x1-PXLOT.x0-12,Math.PI/2,.04); }
    pxFlush('mk',PXM.mk); },
  function terminal(){ // the hall's glass box under its vault, the pier, mullions, the street signs
    const e=shp(), gl=shp(), T=PXT, Q=PXQ, MC='#c9ced3';
    const vglass=(x0,z0,x1,z1,y0,y1)=>{ const q=BXL; BXL=.5; boxR(gl,(x0+x1)/2,(y0+y1)/2,(z0+z1)/2,Math.max(.05,Math.abs(x1-x0)),y1-y0,Math.max(.05,Math.abs(z1-z0)),.001,'#fff',9); BXL=q; };
    const mull=(x0,z0,x1,z1,y0,y1,step,hs)=>{ const L=Math.hypot(x1-x0,z1-z0), n=Math.max(1,Math.round(L/step)), ax=Math.abs(x1-x0)>Math.abs(z1-z0);
      for(let i=0;i<=n;i++){ const x=lerp(x0,x1,i/n), z=lerp(z0,z1,i/n); bq(e,x,(y0+y1)/2,z,ax?.14:.26,y1-y0,ax?.26:.14,MC,pkM); }
      for(const y of hs) bq(e,(x0+x1)/2,y,(z0+z1)/2,ax?L:.22,.16,ax?.22:L,MC,pkM); };
    const H=PXWH, hs=[.08,3.3,7.2,11,H-.1];
    // the street side, with its doors (glass over them)
    let a=T.x0; for(const d of PXDOOR){ vglass(a,T.z1,d-2.6,T.z1,0,H); mull(a,T.z1,d-2.6,T.z1,0,H,3,hs); vglass(d-2.6,T.z1,d+2.6,T.z1,3.4,H); bq(e,d,3.35,T.z1,5.4,.22,.3,'#9aa0a6',pkM); for(const s of [-1,1]) bq(e,d+s*2.65,1.7,T.z1,.2,3.4,.3,'#9aa0a6',pkM); a=d+2.6; }
    vglass(a,T.z1,T.x1,T.z1,0,H); mull(a,T.z1,T.x1,T.z1,0,H,3,hs);
    // the apron side (open to the pier), the ends under the arch
    vglass(T.x0,T.z0,Q.x0,T.z0,0,H); mull(T.x0,T.z0,Q.x0,T.z0,0,H,3,hs); vglass(Q.x1,T.z0,T.x1,T.z0,0,H); mull(Q.x1,T.z0,T.x1,T.z0,0,H,3,hs); vglass(Q.x0,T.z0,Q.x1,T.z0,Q.h+1,H); mull(Q.x0,T.z0,Q.x1,T.z0,Q.h+1,H,3,[Q.h+1.05,H-.1]);
    for(const x of [T.x0,T.x1]){ sheet(gl,14,1,(u,v)=>{ const z=lerp(T.z0,T.z1,u); return [x,v*(pxRoofY(z)-.9),z]; },'#ffffff',9,true);
      for(let z=T.z0;z<=T.z1+.1;z+=5) bq(e,x,(pxRoofY(z)-.9)/2,z,.26,pxRoofY(z)-.9,.14,MC,pkM); for(const y of [3.3,7.2,11]) bq(e,x,y,(T.z0+T.z1)/2,.22,.16,T.z1-T.z0,MC,pkM); }
    // the vault: silver on top, the edges
    sheet(e,22,2,(u,v)=>{ const z=lerp(T.rz0,T.rz1,u); return [lerp(T.x0-6,T.x1+6,v),pxRoofY(z),z]; },'#c5cacf',pkM);
    for(const z of [T.rz0,T.rz1]) bq(e,(T.x0+T.x1)/2,pxRoofY(z)-.45,z,T.x1-T.x0+12,.9,.3,'#b2b8be',pkM);
    for(const x of [T.x0-6,T.x1+6]) sheet(e,22,1,(u,v)=>{ const z=lerp(T.rz0,T.rz1,u); return [x,pxRoofY(z)-.9+v*.9,z]; },'#b2b8be',pkM,true);
    for(let i=0;i<10;i++){ const x=lerp(T.x0+8,T.x1-8,i/9); rod(e,[x,pxRoofY(T.rz1)-.5,T.rz1],[x,2.5,T.z1+.6],.12,'#b9bec4',pkC,6); } // the street-side struts
    // the pier: glass both sides and the end, a flat roof
    for(const x of [Q.x0,Q.x1]){ vglass(x,Q.z0,x,Q.z1,0,Q.h); mull(x,Q.z0,x,Q.z1,0,Q.h,3,[.08,3.3,Q.h-.1]); } vglass(Q.x0,Q.z0,Q.x1,Q.z0,0,Q.h); mull(Q.x0,Q.z0,Q.x1,Q.z0,0,Q.h,3,[.08,3.3,Q.h-.1]);
    bq(e,(Q.x0+Q.x1)/2,Q.h+.45,(Q.z0+Q.z1)/2-.75,Q.x1-Q.x0+3,.9,Q.z1-Q.z0+1.5,'#c5cacf',pkM);
    // the street signs over the doors
    pxSign('T1',-1500,6.2,T.z1+.2,26,3.25,0); pxSign('YYZ',-1610,9.6,T.z1+.2,24,3,0); pxSign('YYZ',-1390,9.6,T.z1+.2,24,3,0); for(const d of PXDOOR) pxSign('dpt',d,4.2,T.z1+.2,6,1.13,0);
    PX.ext=pxMesh(e,MULTI,PX.g); PX.glass=pxMesh(gl,PXM.gl,PX.g,false,false); if(PX.glass) PX.glass.renderOrder=2;
    for(const d of PXDOOR) for(const s of [-1,1]){ const b=shp(), q=BXL; BXL=.5; boxR(b,0,1.65,0,2.5,3.3,.05,.001,'#fff',9); BXL=q; const m=pxMesh(b,PXM.gl,PX.near,false,false); m.matrixAutoUpdate=true; m.position.set(d+s*1.25,0,T.z1); m.renderOrder=2; PX.doors.push({m,x:d,s,o:0}); } },
  function towerEtc(){ // the control tower, hangars, cargo, fire hall, fuel farm, the garage, the Air Force hangar, the fence
    const e=shp(), CON='#d9d5cd', CLAD='#c3c7cc';
    { const x=PXTWR.x, z=PXTWR.z; bx(e,x,4.5,z,24,9,16,'#d6d2ca',pkB,.05); for(const s of [-1,1]) bq(e,x,5.6,z+s*8.02,22,1.4,.05,'#22303a',pkS); bq(e,x,9.1,z,24.6,.3,16.6,'#a9aeb4',pkM);
      turn(e,x,0,z,[[0,3.6],[46,3.0],[50,3.1],[52,4.8],[54.4,6.6],[55.2,7.1]],CON,pkB,22); turn(e,x,55.2,z,[[0,7.15],[.8,7.15]],'#3a3d42',pkM,8);
      loft(e,[{x,y:56,z,a:7.1,b:7.1},{x,y:60.4,z,a:7.95,b:7.95}],8,{ax:'y',col:'#2a4650',kind:pkS,cap0:false,cap1:false});
      for(let i=0;i<8;i++){ const t=i/8*TAU+Math.PI/8, c=Math.cos(t), s=Math.sin(t); rod(e,[x+s*7.1,56,z+c*7.1],[x+s*7.95,60.4,z+c*7.95],.08,'#c9ced3',pkM,4); }
      turn(e,x,60.4,z,[[0,8.2],[.7,8.3],[1.4,6.6],[2.2,2.2],[2.25,.01]],'#e9e6df',pkM,16); rod(e,[x,62,z],[x,71,z],.12,'#c9ced3',pkM,6); rod(e,[x+2,62,z+1],[x+2,67,z+1],.08,'#c9ced3',pkM,6);
      ball(e,x,71.1,z,.25,.25,.25,'#ff2a2a',pkI,6,4); for(let i=0;i<4;i++){ const t=i/4*TAU; ball(e,x+Math.sin(t)*3.1,46.5,z+Math.cos(t)*3.1,.18,.18,.18,'#ff2a2a',pkI,6,4); } }
    for(const H of PXHG){ const w=H.z1-H.z0, d=H.x1-H.x0, cz=(H.z0+H.z1)/2, cx=(H.x0+H.x1)/2;
      bq(e,H.x0+.3,7.5,cz,.6,15,w,CLAD,pkM); for(const z of [H.z0+.3,H.z1-.3]) bq(e,cx,7.5,z,d,15,.6,CLAD,pkM);
      sheet(e,16,2,(u,v)=>[lerp(H.x0-1,H.x1+1,v),15+9*Math.sin(Math.PI*u),lerp(H.z0-1,H.z1+1,u)],'#aab1b8',pkM);
      sheet(e,16,2,(u,v)=>[lerp(H.x1+1,H.x0-1,v),14.6+9*Math.sin(Math.PI*u),lerp(H.z0-1,H.z1+1,u)],'#3f4348',pkM);
      for(const x of [H.x0,H.x1]) sheet(e,16,1,(u,v)=>{ const z=lerp(H.z0,H.z1,u); return [x,15+v*9*Math.sin(Math.PI*u),z]; },CLAD,pkM,true);
      bq(e,H.x1-.4,7.5,H.z0+8,.5,15,15.5,'#b6bcc2',pkM); bq(e,H.x1-1,7.5,H.z0+23,.5,15,15.5,'#adb3b9',pkM); // two doors pulled shut, the rest open
      bq(e,cx,.025,cz,d-1,.05,w-1,'#7d7b76',pkB); for(let i=0;i<4;i++) bq(e,lerp(H.x0+8,H.x1-8,i/3),14.2+9*.8,cz,.4,.12,w-8,'#fff6e2',pkI);
      pxSign(H.n,H.x1+.1,19.5,cz,20,3.75,Math.PI/2); }
    { const C=PXCG, cx=(C.x0+C.x1)/2, cz=(C.z0+C.z1)/2; bx(e,cx,6,cz,C.x1-C.x0,12,C.z1-C.z0,'#c9ccd0',pkM,.05); bq(e,cx,12.2,cz,C.x1-C.x0+1,.4,C.z1-C.z0+1,'#9aa0a6',pkM);
      for(let i=0;i<7;i++) bq(e,C.x1+.03,2.4,lerp(C.z0+5,C.z1-5,i/6),.06,3.8,4.4,'#30343a',pkB); pxSign('cargo',C.x1+.1,8.8,cz,18,3.4,Math.PI/2);
      for(let i=0;i<14;i++) for(const xx of [-1838,-1835.4]){ const z=C.z0+3+i*3.3; bq(e,xx,.85,z,1.55,1.6,1.55,i%3?'#b9bec4':'#9da3a9',pkM); } }
    { const F=PXFIRE, cx=(F.x0+F.x1)/2, cz=(F.z0+F.z1)/2; bx(e,cx,4.5,cz,F.x1-F.x0,9,F.z1-F.z0,'#e4ded2',pkB,.05); for(let i=0;i<3;i++) bq(e,F.x0+7+i*13,2.7,F.z1+.03,9,5.4,.08,'#b3202a',pkG); pxSign('fire',cx,7.6,F.z1+.1,14,2.6,0);
      for(const xx of [cx-8,cx+6]){ bx(e,xx,1.6,F.z1+9,3,2.6,9,'#d22b2b',pkG,.08); bq(e,xx,2.4,F.z1+12.9,2.6,1,.08,'#22303a',pkS); bq(e,xx,3.0,F.z1+12,2,.2,.4,'#2a6bff',pkI); for(const z of [F.z1+6,F.z1+11.5]) for(const s of [-1,1]) loft(e,[{x:xx+s*1.35,y:.55,z,a:.55,b:.55},{x:xx+s*1.6,y:.55,z,a:.55,b:.55}],10,{ax:'x',col:'#18191b',kind:pkB}); } }
    for(const [x,z] of PXFUEL){ turn(e,x,0,z,[[0,9.4],[11,9.4],[11.5,8.2],[12,.01]],'#efefea',pkM,24); bq(e,x+9.3,5.5,z,.3,11,.3,'#9aa0a6',pkM); }
    if(typeof pxlGarage==='function') pxlGarage(e,CON); /* the drivable garage lives in 55-pearson-life.js */
    else { const G=PXGAR, cx=(G.x0+G.x1)/2, cz=(G.z0+G.z1)/2, W=G.x1-G.x0, D=G.z1-G.z0;
      for(const y of [3.4,6.8,10.2,13.6]){ bq(e,cx,y,cz,W,.4,D,CON,pkB); bq(e,cx,y+.75,G.z0+.15,W,1.1,.3,CON,pkB); bq(e,cx,y+.75,G.z1-.15,W,1.1,.3,CON,pkB); bq(e,G.x0+.15,y+.75,cz,.3,1.1,D,CON,pkB); bq(e,G.x1-.15,y+.75,cz,.3,1.1,D,CON,pkB); }
      for(let x=G.x0+.4;x<=G.x1;x+=9) for(const z of [G.z0+.4,G.z1-.4]) bq(e,x,7,z,.6,14,.6,'#cfcac1',pkB); for(let z=G.z0+9;z<G.z1-4;z+=9) for(const x of [G.x0+.4,G.x1-.4]) bq(e,x,7,z,.6,14,.6,'#cfcac1',pkB);
      for(const y of [0,3.4,6.8,10.2]) bq(e,cx,y+3.0,cz,W-1.2,.06,D-1.2,'#fff6e2',pkI);
      for(const y of [0,3.4,6.8,10.2]){ const fy=y?y+.21:.12; bq(e,cx,fy,cz,W-.9,.03,D-.9,'#66625b',pkI); for(let x=G.x0+1.6;x<G.x1-2;x+=2.8) for(const z of [G.z0+3.2,G.z1-3.2]) bq(e,x,fy+.02,z,.1,.01,4.8,'#8f8a80',pkI); } // the floors, lit by the lamps above them (the sun never gets in)
      pxSign('park',G.x0-.2,4.8,cz,16,3,-Math.PI/2); pxSign('park',cx,4.8,G.z0-.2,16,3,Math.PI); }
    { const M=PXMH, cx=(M.x0+M.x1)/2, cz=(M.z0+M.z1)/2; bq(e,M.x1-.3,8,cz,.6,16,M.z1-M.z0,'#7d8578',pkM); for(const z of [M.z0+.3,M.z1-.3]) bq(e,cx,8,z,M.x1-M.x0,16,.6,'#7d8578',pkM);
      bq(e,cx,16.2,cz,M.x1-M.x0+1,.5,M.z1-M.z0+1,'#5d6559',pkM); bq(e,M.x0+.4,8,M.z0+25,.5,16,50,'#6f7869',pkM); bq(e,cx,.025,cz,M.x1-M.x0-1,.05,M.z1-M.z0-1,'#7d7b76',pkB); pxSign('af',M.x0-.2,13,M.z0+25,20,3.75,-Math.PI/2);
      for(let i=0;i<3;i++) bq(e,cx,15.6,lerp(M.z0+10,M.z1-10,i/2),M.x1-M.x0-6,.1,1,'#fff6e2',pkI); }
    // the fence: chain link panels, posts every 3 m, a rail on top (62-pearson-fence.js builds it a bay at a time, so explosions can knock bays down)
    if(typeof pxfBuild==='function') pxfBuild();
    else for(const [x0,z0,x1,z1] of PXFN){ const L=Math.hypot(x1-x0,z1-z0), n=Math.ceil(L/48), ax=Math.abs(x1-x0)>.5;
      for(let i=0;i<n;i++){ const a=i/n, b2=(i+1)/n, A=[lerp(x0,x1,a),0,lerp(z0,z1,a)], B=[lerp(x0,x1,b2),0,lerp(z0,z1,b2)]; pxQ('fn',A,B,[B[0],2.4,B[2]],[A[0],2.4,A[2]],[[a*L/2,0],[b2*L/2,0],[b2*L/2,1],[a*L/2,1]],null,ax?[0,0,1]:[1,0,0]); }
      const np=Math.ceil(L/3); for(let i=0;i<=np;i++) bq(e,lerp(x0,x1,i/np),1.25,lerp(z0,z1,i/np),.07,2.5,.07,'#9aa0a6',pkM); bq(e,(x0+x1)/2,2.45,(z0+z1)/2,ax?L:.06,.06,ax?.06:L,'#9aa0a6',pkM); }
    // the windsocks, the localizer, the masts that light the apron
    for(const [x,z] of [[-1860,-1690],[-1240,-1620]]){ rod(e,[x,0,z],[x,7,z],.07,'#c9ced3',pkM,6); const R=[]; for(let i=0;i<=5;i++) R.push({x:x+.15+i*.7,y:6.9-i*.12,z,a:.55-i*.06,b:.55-i*.06,col:i%2?'#f4f4f2':'#f07f22',cut:1}); loft(e,R,10,{ax:'x',col:'#f07f22',kind:pkF,cap0:false,cap1:false}); }
    for(let i=0;i<14;i++) bq(e,-1072,1.1,-1748+i*2,.15,2.2,.15,'#d8312a',pkM); bq(e,-1066,1.3,-1735,3,2.6,2,'#e9e6df',pkB);
    PX.masts=[[-1825,-1300],[-1825,-1495],[-1640,-1495],[-1360,-1495],[-1255,-1380],[-1700,-1330],[-1150,-1320],[-1662,-1108],[-1585,-1108],[-1662,-1044],[-1585,-1044]];
    for(const [x,z] of PX.masts) addCollider(x-.4,x+.4,z-.4,z+.4,24);
    for(const [x,z] of PX.masts){ rod(e,[x,0,z],[x,24,z],.32,'#b9bec4',pkM,8); bq(e,x,24.3,z,3.4,.6,1.2,'#5d6166',pkM); for(let i=0;i<4;i++) bq(e,x-1.2+i*.8,23.9,z,.6,.08,.9,'#fff3d6',pkI); }
    PX.ext2=pxMesh(e,MULTI,PX.g); pxFlush('fn',PXM.fn,PX.near); pxFlush('sg',PXM.sg,PX.g,{nr:true}); },
  function bridges(){ // jet bridges, the trucks and carts at each stand, the light pools
    const e=shp(), CL='#c3c7cc', DK='#2b2f35';
    const bridge=(Wp,A,D,y)=>{ cy(e,A.x,0,y-.2,A.z,.42,'#8f959b',pkM,10); turn(e,A.x,y-.3,A.z,[[0,2.15],[3.3,2.15],[3.55,1.7]],CL,pkM,16);
      { const wx=A.x-Wp.x, wz=A.z-Wp.z, wl=Math.hypot(wx,wz), wa=Math.atan2(wx,wz), k=(wl-2)/2/wl; pxBoxA(e,Wp.x+wx*k,y+1.4,Wp.z+wz*k,2.8,2.9,wl-2,wa,CL,pkM); bq(e,Wp.x+wx*k,y-.05,Wp.z+wz*k,Math.abs(wx)>1?wl-2:2.8,.1,Math.abs(wx)>1?2.8:wl-2,'#8f959b',pkM); } // the fixed link from the building
      const dx=D.x-A.x, dz=D.z-A.z, L=Math.hypot(dx,dz), a=Math.atan2(dx,dz), mx=A.x+dx*.5, mz=A.z+dz*.5, Lt=Math.max(2,L-4.4);
      pxBoxA(e,mx,y+1.4,mz,2.6,2.8,Lt,a,CL,pkM,0,-.2); for(const s of [-1,1]) pxBoxA(e,mx,y+1.75,mz,.04,.75,Lt-.6,a,DK,pkS,s*1.32,-.2);
      const cx=A.x+dx*(L-1.4)/L, cz=A.z+dz*(L-1.4)/L; pxBoxA(e,cx,y+1.5,cz,3.3,3.2,2.2,a,'#b6bcc2',pkM); pxBoxA(e,D.x-dx/L*.3,y+1.4,D.z-dz/L*.3,2.6,2.6,.5,a,'#1b1d20',pkB);
      const lx=A.x+dx*.72, lz=A.z+dz*.72; for(const s of [-1,1]){ const ox=Math.cos(a)*s*.9, oz=-Math.sin(a)*s*.9; rod(e,[lx+ox,y,lz+oz],[lx+ox,.6,lz+oz],.12,'#8f959b',pkM,6); } pxBoxA(e,lx,.4,lz,2.6,.5,1.6,a,'#3a3d42',pkM);
      addCollider(A.x-.6,A.x+.6,A.z-.6,A.z+.6,y); addCollider(lx-1,lx+1,lz-1,lz+1,.9); };
    for(const s of PXST){ const G=pxLiner(!!s.w,s.lv).userData, fx=Math.sin(s.h), fz=Math.cos(s.h), lx=Math.cos(s.h), lz=-Math.sin(s.h);
      const D={x:s.x+lx*G.door.x+fx*G.door.z,z:s.z+lz*G.door.x+fz*G.door.z}, y=G.door.y+.05; let A;
      let Wp; if(s.h===0) A={x:D.x+7.5,z:(s.g==='D26'?PXQ.z0:PXT.z0)-4.5}, Wp={x:A.x,z:A.z+4.5}; else if(s.h>0) A={x:PXQ.x0-4.5,z:D.z-7.5}, Wp={x:PXQ.x0,z:A.z}; else A={x:PXQ.x1+4.5,z:D.z+7.5}, Wp={x:PXQ.x1,z:A.z};
      bridge(Wp,A,D,y); s.door=D; s.A=A; s.y=y;
      pxPlaneCol(s.x,s.z,s.h,G);
      // the service side (the plane's right): a tug pulling bag carts, a belt loader at the front hold, a fuel truck under the wing, the catering truck at the back door, cones
      const rx=-lx, rz=-lz, P=(o,f)=>[s.x+rx*o+fx*f,s.z+rz*o+fz*f], Z=G.L/38, r=G.r, toP=s.h+Math.PI/2, dy=G.door.y;
      { const [x,z]=P(r+9,8.5*Z); pxVan(e,x,z,s.h,{L:3,W:1.6,cab:'#f2b134',cabL:1.3,low:1}); for(let i=1;i<=3;i++){ const [cx,cz]=P(r+9,8.5*Z-i*3.5); pxCart(e,cx,cz,s.h,pick(['#2a4a7a','#7a2a2a','#2a2c30','#3e5c3a','#c9ced3'])); } }
      { const L=7, [x,z]=P(r+.4+L/2,8.6*Z), v=pxVan(e,x,z,toP,{L,W:2,cab:'#e9e6df',cabL:1.4,low:1}), hy=Math.max(1.6,dy-.75);
        const [bx0,bz0]=v.at(-L/2+.3,0), [bx1,bz1]=v.at(L/2+.2,0); boxR(e,0,0,0,.9,.14,1,.001,'#2a2c30',pkB,(px,py,pz)=>{ const t=(pz+.5), x2=lerp(bx0,bx1,t)+v.rx*px, z2=lerp(bz0,bz1,t)+v.rz*px; return [x2,lerp(1.05,hy,t)+py,z2]; });
        for(const sd of [-1,1]){ const [ax,az]=v.at(-L/2+.3,sd*.5), [cx,cz]=v.at(L/2+.2,sd*.5); rod(e,[ax,1.15,az],[cx,hy+.12,cz],.04,'#e9e6df',pkM,5); } }
      { const L=8.6, [x,z]=P(r+8.5,-.5*Z), v=pxVan(e,x,z,s.h,{L,cab:'#e9e6df',axles:[L/2-1.1,-L/2+1.4,-L/2+2.6]}); const [ax,az]=v.at(-L/2+.4,0), [cx,cz]=v.at(L/2-2.4,0);
        rod(e,[ax,1.95,az],[cx,1.95,cz],1.05,'#eceae4',pkG,18); rod(e,[cx,1.95,cz],[cx+v.fx*.3,1.95,cz+v.fz*.3],.7,'#c9ced3',pkM,14);
        const [hx,hz]=v.at(-L/2-.2,0); rod(e,[hx,.9,hz],[hx-v.rx*1.4,.4,hz-v.rz*1.4],.06,'#1d1f23',pkB,5); }
      { const L=7.4, [x,z]=P(r+.35+L/2,-14.4*Z), v=pxVan(e,x,z,toP,{L,cab:'#e9e6df',cabL:1.9}), by=Math.max(2.2,dy-.05);
        pxBoxA(e,x,by+1.35,z,2.4,2.7,L-.9,toP,'#f4f4f2',pkG,0,.25); pxBoxA(e,x,by+.05,z,2.3,.1,1.1,toP,'#9aa0a6',pkM,0,L/2+.05); for(const sd of [-1,1]) pxBoxA(e,x,by+.6,z,.05,1.0,1.0,toP,'#9aa0a6',pkM,sd*1.12,L/2+.05);
        for(const sd of [-1,1]){ const [ax,az]=v.at(-L/2+1,sd*1.0), [cx,cz]=v.at(L/2-1.6,sd*1.0); rod(e,[ax,.9,az],[cx,by,cz],.06,'#5d6166',pkM,5); rod(e,[cx,.9,cz],[ax,by,az],.06,'#5d6166',pkM,5); }
        pxBoxA(e,x,by+2.0,z,2.42,.35,L-1.0,toP,'#c8102e',pkG,0,.25); }
      for(const [o,f] of [[G.eng.x,G.eng.z+3],[-G.eng.x,G.eng.z+3],[0,G.L/2+1.5],[0,-G.L/2-1.5],[r+1.2,-14.4*Z+3]]){ const [x,z]=P(o,f); turn(e,x,0,z,[[0,.2],[.05,.2],[.07,.13],[.75,.03],[.76,.01]],'#f07f22',pkG,10); } }
    PX.ext3=pxMesh(e,MULTI,PX.near);
    for(const [x,z] of PX.masts) pxQ('pl',[x-38,.06,z-38],[x+38,.06,z-38],[x+38,.06,z+38],[x-38,.06,z+38],[[0,0],[1,0],[1,1],[0,1]],'#ffe7c0');
    const pl=pxFlush('pl',PXM.pool,PX.near,{nr:true}); if(pl) pl.renderOrder=1;
    for(let x=-1704;x<=-1296;x+=12) pxQ('pc',[x-13,.06,-1181],[x+13,.06,-1181],[x+13,.06,-1155],[x-13,.06,-1155],[[0,0],[1,0],[1,1],[0,1]]); // the curb, lit from under the roof: close together, so one soft band
    PXM.pool2=PXM.pool.clone(); const pc=pxFlush('pc',PXM.pool2,PX.near,{nr:true}); if(pc) pc.renderOrder=1; PX.lk=-1; },
  function lights(){ // runway and taxiway lights: one small mesh for all of them, with a glow under each at night
    const L=[], add=(x,z,c,y)=>L.push([x,y||.22,z,c]), W='#fff1cc', B='#3b6bff', G='#33ff77', R='#ff3a2a', A='#ffb02e';
    for(const R2 of PXR){ const n=Math.round((R2.x1-R2.x0)/60); for(let i=0;i<=n;i++){ const x=lerp(R2.x0,R2.x1,i/n); for(const s of [-1,1]) add(x,R2.z+s*24,i<3||i>n-3?A:W); }
      for(let x=R2.x0+15;x<R2.x1;x+=30) add(x,R2.z,W,.07); for(let o=-21;o<=21.1;o+=3){ add(R2.x0-1.5,R2.z+o,G); add(R2.x1+1.5,R2.z+o,G); }
      for(const e of [0,1]){ const x=e?R2.x1-200:R2.x0+200; for(let k=0;k<4;k++) add(x+(e?1:-1)*0,R2.z+(e?1:-1)*(32+k*3),k<2?W:R); } }
    for(const t of PXTW){ for(let x=t[0];x<=t[2];x+=30) for(const s of [-1,1]) add(x,t[1]+s*14,B); }
    for(const [x,a,b] of PXCN){ for(let z=Math.min(a,b);z<=Math.max(a,b);z+=20) for(const s of [-1,1]) if(!PXR.some(R2=>Math.abs(z-R2.z)<30)&&!PXTW.some(t=>Math.abs(z-t[1])<15)) add(x+s*14,z,B); }
    for(let i=0;i<5;i++) for(let k=-2;k<=2;k++){ add(-1990-i*9,-1735+k*2.4,W,.5); add(-1090+i*6,-1735+k*2.4,W,.5); }
    const geo=new THREE.BoxGeometry(.22,.26,.22), im=new THREE.InstancedMesh(geo,PXM.lt,L.length), M=new THREE.Matrix4(), C=new THREE.Color();
    const gg=new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2), gm=new THREE.InstancedMesh(gg,PXM.pool,L.length), M2=new THREE.Matrix4();
    L.forEach(([x,y,z,c],i)=>{ M.makeTranslation(x,y,z); im.setMatrixAt(i,M); C.set(c); im.setColorAt(i,C); M2.makeScale(5,1,5); M2.setPosition(x,.07,z); gm.setMatrixAt(i,M2); gm.setColorAt(i,C); });
    for(const m of [im,gm]){ m._noHD=true; m.geometry.boundingSphere=new THREE.Sphere(new THREE.Vector3(-1540,0,-1540),720); m.matrixAutoUpdate=false; m.updateMatrix(); PX.near.add(m); } gm.renderOrder=1; },
  function inside(){ pxInside(); },
  function pier(){ pxPier(); },
  function planes(){ // the airliners at the gates, one in for work in Hangar 1
    for(const s of PXST){ const m=new THREE.Mesh(pxLiner(!!s.w,s.lv),MULTI); m.position.set(s.x,0,s.z); m.rotation.y=s.h; m.castShadow=m.receiveShadow=true; m.matrixAutoUpdate=false; m.updateMatrix(); PX.g.add(m); }
    const m=new THREE.Mesh(pxLiner(false,'north'),MULTI); m.position.set(-1870,0,-1450); m.rotation.y=-Math.PI/2; m.castShadow=m.receiveShadow=true; m.matrixAutoUpdate=false; m.updateMatrix(); PX.g.add(m); pxPlaneCol(-1870,-1450,-Math.PI/2,m.geometry.userData);
    if(typeof pxlCars==='function'){ pxlCars(); return; } /* parked cars you can take: 55-pearson-life.js */
    // cars in the car park and the garage: one mesh for all of them
    const b=shp(); bx(b,0,.62,0,1.8,.7,4.4,'#ffffff',pkG,.12); bx(b,0,1.18,-.25,1.56,.5,2.3,'#ffffff',pkG,.12); bq(b,0,1.2,-.25,1.6,.38,2.1,'#1c2128',pkS); for(const s of [-1,1]) for(const z of [1.35,-1.35]) loft(b,[{x:s*.82,y:.34,z,a:.34,b:.34},{x:s*.96,y:.34,z,a:.34,b:.34}],10,{ax:'x',col:'#18191b',kind:pkB});
    const P=[], R=seedR(91), CC=['#c8102e','#1f4e8c','#f4f4f2','#202226','#8a8f96','#c9ced3','#2f6b45','#e8b830','#5a3a22','#1d1f24'];
    for(let z=PXLOT.z0+16;z<PXLOT.z1-8;z+=32) for(let x=PXLOT.x0+7.4;x<=PXLOT.x1-7;x+=2.8) for(const s of [-1,1]) if(R()<.62) P.push([x,0,z+s*2.85,s>0?0:Math.PI]);
    for(const y of [.135,3.625,7.025,10.425,13.8]) for(let x=PXGAR.x0+3;x<PXGAR.x1-3;x+=2.8) for(const z of [PXGAR.z0+3.2,PXGAR.z1-3.2]) if(R()<.55) P.push([x,y,z,z<-1090?0:Math.PI]);
    const im=new THREE.InstancedMesh(sbGeo(b),MULTI,P.length), M=new THREE.Matrix4(), Q=new THREE.Quaternion(), C=new THREE.Color(), V=new THREE.Vector3(), S=new THREE.Vector3(1,1,1), Y=new THREE.Vector3(0,1,0);
    P.forEach(([x,y,z,a],i)=>{ Q.setFromAxisAngle(Y,a); M.compose(V.set(x,y,z),Q,S); im.setMatrixAt(i,M); C.set(CC[R()*CC.length|0]); im.setColorAt(i,C); });
    { let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9; for(const [x,,z] of P){ x0=Math.min(x0,x); x1=Math.max(x1,x); z0=Math.min(z0,z); z1=Math.max(z1,z); } im.geometry.boundingSphere=new THREE.Sphere(new THREE.Vector3((x0+x1)/2,7,(z0+z1)/2),Math.hypot(x1-x0,z1-z0)/2+9); } im.castShadow=true; im.receiveShadow=true; im.matrixAutoUpdate=false; im.updateMatrix(); PX.near.add(im); },
  function fleet(){ // what you can take: the airliner on the remote stand, three fighters, two helicopters
    const mk=(type,col,x,z,h)=>{ const v=lkVehicle(type,col,'parked',x,z,h); v.px=1; PX.veh.push(v); return v; };
    mk('liner','maple',PXFL.x,PXFL.z,PXFL.h); for(const [x,z] of PXFJ) mk('fighter','#8d969e',x,z,Math.PI);
    mk('heli2','#c8102e',PXPAD[0][0],PXPAD[0][1],-Math.PI/2); mk('heli2','#1f4e8c',PXPAD[1][0],PXPAD[1][1],-Math.PI/2);
    pxAIInit(); pxPeople(); }
];

// ---- inside the hall: floors, the vault's ceiling, check-in, security, the café, shops, baggage claim ----
function pxPiece(k,f){ return piece('px_'+k,f); }
function pxInside(){ const P=[], b=shp(), gl=shp(), T=PXT, put=(g,x,z,a,y,s)=>P.push([g,x,y||0,z,a||0,s||1]);
  bq(b,(T.x0+T.x1)/2,.006,(T.z0+T.z1)/2,T.x1-T.x0,.012,T.z1-T.z0,'#b9b4a9',RK.tile); bq(b,(T.x0+T.x1)/2,.014,-1215,T.x1-T.x0-2,.01,2.2,'#4f545b',RK.marble);
  for(const x of [-1580,-1500,-1420]) bq(b,x,.014,-1186,6,.01,9,'#3a3d42',RK.carpet); // mats inside the doors
  // the ceiling: the vault's white underside, with strips of light
  sheet(b,22,2,(u,v)=>{ const z=lerp(T.rz0,T.rz1,u); return [lerp(T.x1+6,T.x0-6,v),pxRoofY(z)-.9,z]; },'#f2f0ea',RK.ceil);
  for(const z of [-1242,-1229,-1215,-1201,-1188,-1176]){ const y=pxRoofY(z)-.98; bq(b,(T.x0+T.x1)/2,y,z,T.x1-T.x0-4,.06,.5,'#fff6e2',RK.lamp); }
  // the tree columns
  for(const x of [-1625,-1590,-1555,-1445,-1410,-1375]) for(const z of [-1232,-1198]){ const top=pxRoofY(z)-.9; turn(b,x,0,z,[[0,.5],[.1,.46],[9,.36],[9.6,.5]],'#eceae4',pkG,14);
    for(let i=0;i<4;i++){ const t=i/4*TAU+.785; rod(b,[x,9.3,z],[x+Math.sin(t)*3.2,top,z+Math.cos(t)*3.2],.16,'#eceae4',pkG,8); } put(RP.ficus(),x+1.4,z+1.2,0,0,1.6); }
  // check-in: three islands, a belt down the middle, desks both sides, the airline sign on top, queues in front
  const AL=['MA','NS','6J'];
  PXCI.forEach((x,i)=>{ const z0=-1238, z1=-1202;
    bq(b,x,.5,(z0+z1)/2,.9,.06,z1-z0,'#22252a',pkB); bq(b,x,.25,(z0+z1)/2,1.1,.5,z1-z0,'#5d6166',pkM);
    for(const s of [-1,1]) for(let z=z0+1.2;z<z1-1;z+=2.4){ bx(b,x+s*1.85,.55,z,.7,1.1,1.9,'#e9e6df',pkG,.02); bq(b,x+s*1.85,1.12,z,.76,.04,1.96,'#3a3d43',pkM); bq(b,x+s*2.5,.12,z+.9,.5,.24,.7,'#9aa0a6',pkM); bq(b,x+s*1.6,1.32,z,.05,.32,.48,'#16181b',pkG); }
    for(const z of [z0+1,z1-1]) bq(b,x,2.4,z,.18,4.8,.18,'#c9ced3',pkM); bq(b,x,4.25,(z0+z1)/2,.5,1.1,z1-z0-.5,'#2a2d33',pkM);
    pxSign('a'+AL[i],x+.26,4.25,(z0+z1)/2,z1-z0-2,1.1*.98,Math.PI/2); pxSign('a'+AL[i],x-.26,4.25,(z0+z1)/2,z1-z0-2,1.1*.98,-Math.PI/2);
    for(let r=0;r<3;r++){ for(let k=0;k<5;k++) put(RP.post(),x-2+k,-1198+r*1.4); put(RP.rope(4),x,-1198+r*1.4); } });
  put(pxPiece('info',o=>{ turn(o,0,0,0,[[0,1.6],[1.05,1.6],[1.1,1.7]],'#e9e6df',pkG,24); turn(o,0,1.1,0,[[0,1.72],[.05,1.72]],'#2a2d33',pkM,24); }),-1545,-1205); pxSign('info',-1545,5.2,-1205,5,.94,0,true);
  // security: three lanes, an arch and an x-ray machine each, glass between
  for(const x of PXSL){ bx(b,x-1.5,.7,-1241,1.3,1.4,4.6,'#d8d6d0',pkG,.05); bq(b,x-1.5,.75,-1238.65,.8,.6,.04,'#16181b',pkB); bq(b,x-1.5,.75,-1243.35,.8,.6,.04,'#16181b',pkB);
    bq(b,x-1.5,.75,-1235.1,.8,.08,7.2,'#5d6166',pkM); bq(b,x-1.5,.355,-1235.1,.7,.71,7.0,'#3a3d42',pkM); bq(b,x-1.5,.75,-1246.05,.8,.08,5.5,'#5d6166',pkM); bq(b,x-1.5,.355,-1246.05,.7,.71,5.3,'#3a3d42',pkM); for(let k=0;k<4;k++) bq(b,x-1.5,.82+k*.08,-1233,.6,.07,.45,'#7d8086',pkG);
    for(const s of [-1,1]) bq(b,x+s*.62,1.1,-1240,.18,2.2,.5,'#c9ced3',pkM); bq(b,x,2.25,-1240,1.4,.18,.5,'#c9ced3',pkM); bq(b,x,2.12,-1239.74,1.0,.06,.02,'#7fe08a',pkI); }
  for(const [a,c] of [...PXSG,[PXQ.x0,PXQ.x0,-1250,-1240],[PXQ.x1,PXQ.x1,-1250,-1240]]){ if(a===c){ const q=BXL; BXL=.5; boxR(gl,a,1.15,-1245,.04,2.3,10,.001,'#fff',9); BXL=q; continue; } const q=BXL; BXL=.5; boxR(gl,(a+c)/2,1.15,-1240,c-a,2.3,.04,.001,'#fff',9); BXL=q; bq(b,(a+c)/2,2.32,-1240,c-a,.05,.08,'#c9ced3',pkM); }
  pxSign('sec',-1500,4.4,-1236,7,1.31,0,true);
  // the café: a round counter, espresso machines, tables
  { const C=PX.cafe; put(pxPiece('cafe',o=>{ const ring=(R,c,k)=>loft(o,R.map(q=>({x:0,y:q[0],z:0,a:q[1],b:q[1],cut:1})),28,{col:c,kind:k,cap0:false,cap1:false}); ring([[0,2.9],[1.05,2.9],[1.1,3.05],[1.1,2.3],[0,2.3]],'#3b2416',pkW); ring([[1.1,3.1],[1.15,3.1],[1.15,2.26],[1.1,2.26]],'#e9e6df',pkG); for(const s of [-1,1]) bq(o,s*1.2,.575,0,.95,1.15,.6,'#3b2416',pkW); turn(o,0,0,0,[[0,1.2],[3.2,1.0],[3.3,3.2],[3.5,3.2],[3.55,.01]],'#3b2416',pkW,24); }),C.x,C.z);
    put(RP.espresso(),C.x-1.2,C.z,Math.PI,1.15); put(RP.espresso(),C.x+1.2,C.z,Math.PI,1.15); put(RP.till(),C.x,C.z+2.5,0,1.15);
    for(let i=0;i<4;i++) pxSign('cafe',C.x+Math.sin(i*Math.PI/2)*3.25,2.9,C.z+Math.cos(i*Math.PI/2)*3.25,4.2,.79,i*Math.PI/2);
    for(const [dx,dz] of [[6.5,3],[-6.5,3],[-6.5,-3.5],[0,6.5],[0,-6.5]]){ put(RP.tableR('#e9e6df'),C.x+dx,C.z+dz); for(const a of [0,Math.PI]) put(RP.metalchair('#c8102e'),C.x+dx+Math.sin(a)*.8,C.z+dz+Math.cos(a)*.8,a+Math.PI); } }
  // the food counter on the east wall
  bq(b,-1365.5,.55,-1225,1,1.1,22,'#1d1a17',pkW); bq(b,-1365.5,1.12,-1225,1.1,.05,22.2,'#c9ced3',RK.steel); bq(b,-1362,.014,-1225,3,.01,22,'#5d6166',RK.tile); bq(b,-1360.6,2.6,-1225,.2,2.8,20,'#2a2d33',pkM); pxSign('food',-1360.9,3.2,-1225,10,1.88,-Math.PI/2);
  for(let i=0;i<4;i++) put(RP.grill(),-1361.3,-1233+i*5,-Math.PI/2);
  for(const z of [-1236,-1228,-1220,-1212]){ put(RP.tableR('#e9e6df'),-1372,z); for(const a of [Math.PI/2,-Math.PI/2]) put(RP.metalchair('#1f4e8c'),-1372+Math.sin(a)*.8,z,a+Math.PI); }
  // duty free and the newsstand, along the apron side
  bq(b,-1406,.014,-1242,28,.01,12,'#2a2d33',RK.carpet); const shelf=pxPiece('dfshelf',o=>{ bq(o,0,.95,-.22,2.2,1.9,.05,'#e4e0d6',pkM); for(const s of [-1,1]) bq(o,s*1.1,.95,0,.05,1.9,.48,'#e4e0d6',pkM); for(let r=0;r<4;r++) bq(o,0,.25+r*.42,0,2.15,.03,.44,'#c9ced3',pkM); });
  for(let i=0;i<4;i++){ put(shelf,-1416+i*6,-1247.4); for(let r=0;r<4;r++){ const n=(i*4+r)%6; put(RP.spirits(2.0,n+3),-1416+i*6,-1247.4,0,.266+r*.42); } }
  for(const z of [-1242,-1238]) for(const x of [-1414,-1404]){ bq(b,x,.6,z,1.72,1.2,.56,'#ece9e2',pkG); bq(b,x,.05,z,1.6,.1,.46,'#2a2c30',pkM); bq(b,x,1.19,z,1.7,.02,.54,'#c9a227',pkC); for(let i=0;i<5;i++){ const c=['#e8b4c8','#c9a227','#9fd3f5','#7a1820','#e9e6df'][(i+(x>-1410?2:0)+(z>-1240?1:0))%5]; bq(b,x-.6+i*.3,1.3,z,.09,.16,.09,c,pkS); bq(b,x-.6+i*.3,1.4,z,.04,.04,.04,'#c9a227',pkC); } put(RP.case(),x,z,0,1.2); }
  put(RP.gond(3.2,7),-1409,-1244.4,0); bq(b,-1396.5,.55,-1237.6,3,1.1,.7,'#2b2e34',pkM); bq(b,-1396.5,1.12,-1237.6,3.1,.04,.8,'#ece9e2',pkG); put(RP.till(),-1397.3,-1237.6,0,1.14); pxSign('duty',-1406,4.4,-1236.5,9,1.69,0,true);
  for(let i=0;i<3;i++) put(RP.mags(),-1385+i*1.25,-1247.6,0); put(RP.gond(4,6),-1381,-1241,Math.PI/2); pxSign('news',-1382,4.4,-1238.5,7,1.31,0,true);
  // baggage claim: two carousels
  for(const x of [-1440,-1395]){ loft(b,[{x,y:0,z:-1205,a:7,b:3.4,n:5},{x,y:.45,z:-1205,a:7,b:3.4,n:5}],28,{ax:'y',col:'#3a3d42',kind:pkM}); loft(b,[{x,y:.45,z:-1205,a:6.9,b:3.3,n:5},{x,y:.5,z:-1205,a:6.9,b:3.3,n:5}],28,{ax:'y',col:'#1d1f23',kind:pkB});
    loft(b,[{x,y:.5,z:-1205,a:5.6,b:2.1,n:5},{x,y:.95,z:-1205,a:5.6,b:2.1,n:5}],28,{ax:'y',col:'#c9ced3',kind:RK.steel});
    if(typeof pxlBelt!=='function'){ const R=seedR(x|0); for(let i=0;i<9;i++){ const t=R()*TAU, xx=x+Math.sin(t)*6.3, zz=-1205+Math.cos(t)*2.75; bx(b,xx,.72,zz,.75,.42,.5,pick(['#1d1f24','#7a2a2a','#2a4a7a','#c9ced3','#e8b830','#3e5c3a']),pkF,.05); } } }
  pxSign('bag',-1418,4.6,-1214,8,1.5,0,true);
  // the boards, the banner, benches, bins, washrooms
  pxSign('dep',-1560,7.4,-1221,6.4,4.35,0); pxSign('arr',-1440,7.4,-1221,6.4,4.35,0); for(const x of [-1560,-1440]){ bq(b,x,7.4,-1221.2,6.6,4.55,.25,'#16181b',pkM); for(const s of [-1,1]) rod(b,[x+s*2.8,9.7,-1221.2],[x+s*2.8,pxRoofY(-1221)-.9,-1221.2],.03,'#9aa0a6',pkC,4); }
  pxSign('wel',-1500,10.5,-1246.2,26,2.44,0);
  for(const [x,z,a] of [[-1530,-1190,0],[-1470,-1190,0],[-1636,-1215,Math.PI/2],[-1520,-1222,Math.PI],[-1480,-1222,Math.PI]]) put(RP.benchL(3,'#2b3e5c'),x,z,a);
  for(const [x,z] of [[-1585,-1186],[-1505,-1186],[-1425,-1186],[-1530,-1230],[-1470,-1230]]) put(RP.bin('#3a3d43'),x,z);
  pxSign('wash',-1639.6,3.2,-1235,6,1.13,Math.PI/2);
  P.push([{o:cI(b)},0,0,0,0,1]); const g=MIXM(P,'o'), m=new THREE.Mesh(g,ROOMM); m.receiveShadow=true; m.castShadow=false; m.matrixAutoUpdate=false; m.updateMatrix(); g.computeBoundingSphere(); PX.inn.add(m);
  const gp=P.filter(q=>q[0].g); if(gl.p.length) gp.push([{g:cI(gl)},0,0,0,0,1]); if(gp.length){ const gm=new THREE.Mesh(MIXM(gp,'g'),RGLASS); gm.renderOrder=2; gm.matrixAutoUpdate=false; gm.updateMatrix(); gm.geometry.computeBoundingSphere(); PX.inn.add(gm); }
  pxFlush('sg',PXM.sg,PX.inn,{nr:true}); }
// ---- the pier: gates down both sides (seats, a desk, stairs up to the jet bridge), the moving walkways down the middle ----
function pxPier(){ const P=[], b=shp(), gl=shp(), Q=PXQ, put=(g,x,z,a,y,s)=>P.push([g,x,y||0,z,a||0,s||1]);
  bq(b,(Q.x0+Q.x1)/2,.03,(Q.z0+Q.z1)/2,Q.x1-Q.x0,.02,Q.z1-Q.z0,'#b5b0a6',RK.tile); for(const x of [-1517,-1483]) bq(b,x,.044,(Q.z0+Q.z1)/2-6,12,.01,Q.z1-Q.z0-14,'#4a5466',RK.carpet);
  bq(b,(Q.x0+Q.x1)/2,Q.h-.05,(Q.z0+Q.z1)/2,Q.x1-Q.x0,.1,Q.z1-Q.z0,'#f2f0ea',RK.ceil); for(const x of [-1515,-1500,-1485]) bq(b,x,Q.h-.13,(Q.z0+Q.z1)/2,.45,.05,Q.z1-Q.z0-2,'#fff6e2',RK.lamp);
  // the walkways: a dark belt, glass sides, a rail you can lean on
  for(const [x0,x1] of [[-1504.6,-1503],[-1497,-1495.4]]){ bq(b,(x0+x1)/2,.035,-1334,x1-x0,.07,132,'#9aa0a6',pkM); bq(b,(x0+x1)/2,.075,-1334,x1-x0-.2,.02,131,'#22252a',pkB); for(let z=-1399;z<-1269;z+=.9) bq(b,(x0+x1)/2,.087,z,x1-x0-.24,.006,.05,'#3a3d42',pkM);
    for(const x of [x0-.1,x1+.1]){ const q=BXL; BXL=.5; boxR(gl,x,.62,-1334,.03,.78,132,.001,'#fff',9); BXL=q; bq(b,x,1.03,-1334,.09,.06,132,'#1d1f23',pkB); bq(b,x,.08,-1334,.16,.16,132,'#c9ced3',pkM); } }
  const seats=pxPiece('seats6',o=>{ bq(o,0,.36,0,3.6,.08,.12,'#9aa0a6',pkM); for(const x of [-1.5,1.5]){ bq(o,x,.18,0,.08,.36,.5,'#9aa0a6',pkM); bq(o,x,.02,0,.1,.04,.6,'#9aa0a6',pkM); }
    for(let i=0;i<6;i++){ const x=-1.5+i*.6; bx(o,x,.46,.02,.54,.08,.5,'#2b3e5c',pkL,.03); boxR(o,x,.74,-.24,.54,.52,.06,.025,'#2b3e5c',pkL,(px,py,pz)=>[px,py,pz-(py-.48)*.18]); if(i<5) bq(o,x+.3,.62,.02,.05,.05,.42,'#9aa0a6',pkM); } });
  for(const s of PXST){ if(s.z<PXQ.z0-5&&s.g!=='D26'||(s.h===0&&s.g!=='D26')) continue; const D=s.door, A=s.A, y=s.y;
    if(s.g==='D26'){ for(let r=0;r<3;r++) for(const x of [-1514,-1506,-1494,-1486]) put(seats,x,-1405+r*2.2,Math.PI); pxSign('g'+s.g,-1500,4.4,-1410,3.2,1.2,0,true);
      const sx=A.x; for(let i=0;i<7;i++) bq(b,sx,(i+1)*y/14,Q.z0+.9+(6-i)*.34,1.6,(i+1)*y/7,.34,'#c9ced3',RK.steel); bq(b,sx,y/2,Q.z0+.395,1.6,y,.67,'#c9ced3',RK.steel); bq(b,sx,y+1.1,Q.z0+.06,1.7,2.2,.05,'#1b1d20',pkB); continue; }
    const side=s.h>0?-1:1, wx=side<0?Q.x0:Q.x1, gz=A.z;
    for(let r=0;r<3;r++) for(const dz of [-7,-3,3,7]) put(seats,wx-side*(5.2+r*2.2),gz+dz,side<0?-Math.PI/2:Math.PI/2);
    put(pxPiece('podium',o=>{ bx(o,0,.55,0,1.8,1.1,.7,'#2a2d33',pkM,.03); bq(o,0,1.12,0,1.9,.04,.8,'#c9ced3',RK.steel); bq(o,0,1.35,-.1,.5,.35,.04,'#16181b',pkG); }),wx-side*3,gz-side*10*0+6,side<0?-Math.PI/2:Math.PI/2);
    pxSign('g'+s.g,wx-side*4,4.6,gz,3.2,1.2,side<0?Math.PI/2:-Math.PI/2,true);
    for(let i=0;i<7;i++) bq(b,wx-side*(.95+(6-i)*.34),(i+1)*y/14,gz,.34,(i+1)*y/7,1.6,'#c9ced3',RK.steel); bq(b,wx-side*.42,y/2,gz,.72,y,1.6,'#c9ced3',RK.steel); bq(b,wx-side*.06,y+1.1,gz,.05,2.2,1.7,'#1b1d20',pkB); // stairs up to the bridge door
    for(const dz of [-.85,.85]){ rod(b,[wx-side*3.3,1.0,gz+dz],[wx-side*.9,y+1.0,gz+dz],.025,'#9aa0a6',pkC,5); for(const [k,t] of [[3.3,1.0],[.9,y+1.0]]) rod(b,[wx-side*k,0,gz+dz],[wx-side*k,t,gz+dz],.025,'#9aa0a6',pkC,5); } }
  for(const z of [-1300,-1346,-1396]) for(const x of [-1510,-1490]) put(RP.ficus(),x,z,0,0,1.3);
  for(const z of [-1290,-1360]) put(RP.bin('#3a3d43'),-1508,z);
  P.push([{o:cI(b)},0,0,0,0,1]); const g=MIXM(P,'o'), m=new THREE.Mesh(g,ROOMM); m.receiveShadow=true; m.castShadow=false; m.matrixAutoUpdate=false; m.updateMatrix(); g.computeBoundingSphere(); PX.inn.add(m);
  if(gl.p.length){ const gm=new THREE.Mesh(MIXM([[{g:cI(gl)},0,0,0,0,1]],'g'),RGLASS); gm.renderOrder=2; gm.matrixAutoUpdate=false; gm.updateMatrix(); gm.geometry.computeBoundingSphere(); PX.inn.add(gm); }
  pxFlush('sg',PXM.sg,PX.inn,{nr:true}); }

// ================= people in the terminal =================
function pxPeople(){ const R=seedR(77), SK=()=>SKINS[R()*SKINS.length|0];
  const add=(x,z,a,top,pants,look,pose)=>{ const p=makePerson(top,pants,SK(),look||{}); p.staff=true; p.g.position.set(x,0,z); p.g.rotation.y=a; PX.inn.add(p.g);
    if(pose==='sit'){ p.L.rotation.x=p.R.rotation.x=-1.5; p.B.KL.rotation.x=p.B.KR.rotation.x=1.5; p.AL.rotation.x=p.AR.rotation.x=-.45; p.g.position.y=-.4; }
    const n={p,pose,x,z,a}; PX.npc.push(n); return n; };
  add(-1632,-1219,Math.PI/2,'#c8102e','#1d1f24',{wear:'suit'}); add(-1606.5,-1226,Math.PI/2,'#173f8a','#1d1f24',{wear:'suit',fem:true}); add(-1573.5,-1214,-Math.PI/2,'#1d1f24','#1d1f24',{wear:'suit'});
  add(-1631.6,-1196.6,Math.PI,'#3e5c3a','#2a3a5a',{wear:'jacket'}); add(-1606.8,-1197.2,Math.PI,'#e9e6df','#3a3d43',{wear:'coat',fem:true}); add(-1573,-1196,Math.PI,'#7a2a2a','#2a2c30',{wear:'tee'}); add(-1630.3,-1219,-Math.PI/2,'#2a4a7a','#c9b48a',{wear:'tee',fem:true}); add(-1575.2,-1214,Math.PI/2,'#c9ced3','#1d1f24',{wear:'coat'});
  add(-1510,-1241,Math.PI/2,'#1b2838','#1b2838',{wear:'jacket'}); add(-1496,-1241,-Math.PI/2,'#1b2838','#1b2838',{wear:'jacket',fem:true});
  add(PX.cafe.x,PX.cafe.z-1.6,Math.PI,'#3b2416','#1d1f24',{wear:'tee',fem:true});
  const seat=(gi,r,dz,k,top,pants,look)=>{ const s=PXST[gi], side=s.h>0?-1:1, wx=side<0?PXQ.x0:PXQ.x1; add(wx-side*(5.2+r*2.2)-side*.08,s.A.z+dz-1.5+k*.6,side<0?-Math.PI/2:Math.PI/2,top,pants,look,'sit'); };
  seat(2,1,3,2,'#c9a227','#2a3a5a',{wear:'tee'}); seat(2,0,-7,4,'#7a2a2a','#1d1f24',{wear:'hoodie'}); seat(3,1,-3,1,'#2a4a7a','#1d1f24',{wear:'jacket',fem:true}); seat(4,0,3,3,'#e9e6df','#5a3a22',{wear:'coat'}); seat(5,2,7,0,'#3e5c3a','#c9b48a',{wear:'tee',fem:true});
  for(const [x,z0] of [[-1511,-1300],[-1489,-1380]]){ const n=add(x,z0,0,pick(['#7a2a2a','#2f6b45','#e9e6df']),'#2a2c30',{wear:'jacket'}); n.walk={x,z:z0,d:z0<-1340?1:-1,ph:R()*6}; }
  // their bags: one mesh
  const b=shp(); for(const [x,z] of [[-1630.8,-1196.4],[-1606.1,-1197.5],[-1572.2,-1195.7],[-1629.6,-1218.2],[-1575.9,-1213.2]]){ bx(b,x,.36,z,.45,.62,.28,pick(['#1d1f24','#7a2a2a','#2a4a7a']),pkF,.05); rod(b,[x,.66,z],[x,1.05,z],.012,'#9aa0a6',pkC,4); }
  pxMesh(b,MULTI,PX.inn); }
function pxPeopleTick(dt){ for(const n of PX.npc){ const w=n.walk; if(!w) continue; w.z+=w.d*1.25*dt; if(w.z<-1405){ w.z=-1405; w.d=1; } if(w.z>-1268){ w.z=-1268; w.d=-1; }
    w.ph+=dt*6.2; n.p.g.position.set(w.x,0,w.z); n.p.g.rotation.y=w.d>0?0:Math.PI; animLimbs(n.p,w.ph,.55); } }

// ================= the airliners that come and go =================
// a path: corners {x,z,y,v (the speed at this corner), a (speed up), d (slow down), r (backwards), hold, sharp}. Ground corners get rounded.
function pxPath(C,R){ const out=[]; const add=(x,z,y,c,vm)=>{ const q={x,z,y,vm,acc:c.a||1,dec:c.d||1.5,rev:!!c.r,hold:null}; out.push(q); return q; };
  let sx=C[0].x, sz=C[0].z; add(sx,sz,C[0].y||0,C[0],C[0].v0||0);
  for(let i=1;i<C.length;i++){ const A=C[i-1], B=C[i], N=C[i+1]; let ex=B.x, ez=B.z, arc=null;
    if(N&&!A.y&&!B.y&&!N.y&&!B.sharp&&!B.hold){ const l1=Math.hypot(B.x-A.x,B.z-A.z), l2=Math.hypot(N.x-B.x,N.z-B.z), ux=(B.x-A.x)/l1, uz=(B.z-A.z)/l1, wx=(N.x-B.x)/l2, wz=(N.z-B.z)/l2, th=Math.acos(clamp(ux*wx+uz*wz,-1,1));
      if(th>.05&&th<3){ const t=Math.min(R*Math.tan(th/2),l1*.45,l2*.45); ex=B.x-ux*t; ez=B.z-uz*t; arc={x:B.x+wx*t,z:B.z+wz*t}; } }
    // along the way the limit is the higher of the two corners' (the planner slows you in time for the lower); at the corner, its own
    const L=Math.hypot(ex-sx,ez-sz), air=(A.y||0)>0||(B.y||0)>0, n=Math.max(1,Math.ceil(L/(air?15:4))), L0=Math.hypot(B.x-A.x,B.z-A.z)||1, top=Math.max(A.v,B.v), tv=Math.min(B.v,B.tv||8);
    for(let k=1;k<=n;k++){ const f=k/n, x=lerp(sx,ex,f), z=lerp(sz,ez,f), d=Math.hypot(x-A.x,z-A.z); add(x,z,lerp(A.y||0,B.y||0,clamp(d/L0,0,1)),B,k<n?top:arc?tv:B.v); }
    if(B.hold) out[out.length-1].hold=B.hold;
    if(arc){ const m=Math.max(4,Math.ceil(Math.hypot(arc.x-ex,arc.z-ez)/3)); for(let k=1;k<=m;k++){ const t=k/m, u=1-t; add(u*u*ex+2*u*t*B.x+t*t*arc.x,u*u*ez+2*u*t*B.z+t*t*arc.z,0,N,tv); } sx=arc.x; sz=arc.z; }
    else { sx=ex; sz=ez; } }
  if(C[C.length-1].v===0) out[out.length-1].vm=0; for(const q of out) if(q.hold) q.vm=0;
  // distance along, then the speed you can be doing at each point: speeding up from the one before, slowing down for the ones ahead
  let s=0; out[0].s=0; for(let i=1;i<out.length;i++){ s+=Math.hypot(out[i].x-out[i-1].x,out[i].z-out[i-1].z,out[i].y-out[i-1].y); out[i].s=s; }
  out[0].v=out[0].vm; for(let i=1;i<out.length;i++){ const q=out[i], p=out[i-1]; q.v=Math.min(q.vm,Math.sqrt(p.v*p.v+2*q.acc*(q.s-p.s))); }
  for(let i=out.length-2;i>=0;i--){ const q=out[i], n2=out[i+1]; q.v=Math.min(q.v,Math.sqrt(n2.v*n2.v+2*n2.dec*(n2.s-q.s))); }
  return {P:out,L:s}; }
function pxPathAt(path,s,o){ const P=path.P; let lo=o.i||0; if(lo>=P.length-1||P[lo].s>s) lo=0; while(lo<P.length-2&&P[lo+1].s<s) lo++; o.i=lo; const a=P[lo], b=P[lo+1]||a, t=b.s>a.s?clamp((s-a.s)/(b.s-a.s),0,1):0;
  o.x=lerp(a.x,b.x,t); o.z=lerp(a.z,b.z,t); o.y=lerp(a.y,b.y,t); o.v=lerp(a.v,b.v,t); o.rev=b.rev; o.dx=b.x-a.x; o.dz=b.z-a.z; o.dy=b.y-a.y; o.ds=Math.max(.01,b.s-a.s); return o; }
function pxAIPaths(k){ const S=PXRS[k], sx=S.x;
  const arr=pxPath([{x:-3700,z:-1735,y:100,v:72,v0:72},{x:-2030,z:-1735,y:5,v:68},{x:-1900,z:-1735,y:0,v:66},{x:-1260,z:-1735,v:12,d:3.4},{x:-1180,z:-1735,v:7},{x:-1180,z:-1660,v:7},{x:-1540,z:-1660,v:8},
    {x:-1540,z:-1628,v:0,hold:'cross'},{x:-1540,z:-1520,v:7},{x:sx,z:-1520,v:7},{x:sx,z:S.z,v:0}],28);
  const dep=pxPath([{x:sx,z:S.z,v:2,r:1},{x:sx,z:-1520,v:2,r:1,tv:2},{x:sx+30,z:-1520,v:0,r:1,hold:'push'},{x:-1900,z:-1520,v:8},{x:-1900,z:-1585,v:5},{x:-1866,z:-1585,v:0,hold:'line'},
    {x:-1365,z:-1585,y:0,v:72,a:4.8},{x:-1150,z:-1585,y:26,v:76,a:2},{x:-300,z:-1585,y:140,v:86,a:1.5},{x:1900,z:-1585,y:380,v:96,a:1.5}],28);
  return {arr,dep}; }
function pxAIInit(){ for(let k=0;k<2;k++){ const lv=k?'north':'lake', g=new THREE.Group(), m=new THREE.Mesh(pxLiner(false,lv),MULTI); m.castShadow=true; m.receiveShadow=true; g.add(m); g.rotation.order='YXZ'; g.visible=false;
    const lit=(col,x,y,z,s)=>{ const q=new THREE.Mesh(LK_NAVG,new THREE.MeshBasicMaterial({color:col})); q.position.set(x,y,z); q.scale.setScalar(s||1); g.add(q); return q; };
    const bcn=[lit('#ff2a2a',0,3.6+2.05,0,1.3),lit('#ff2a2a',0,3.6-2.05,-2,1.3)], stb=[lit('#ffffff',17.1,4.1,-6.5,1.4),lit('#ffffff',-17.1,4.1,-6.5,1.4)], land=[lit('#fff8e0',2.4,2.4,4.2,2),lit('#fff8e0',-2.4,2.4,4.2,2)];
    for(const q of [...bcn,...stb,...land]) q.material.userData.glow=3; scene.add(g);
    const A={k,g,lv,ph:'wait',t:k?150:20,s:0,o:{},spd:0,h:0,pitch:0,roll:0,x:0,y:0,z:0,eng:null,bcn,stb,land,paths:pxAIPaths(k),path:null,cross:false,on:false};
    PX.ai.push(A); }
  // one starts out parked at its stand (just landed), the other is a few minutes out
  const A0=PX.ai[0]; pxAIStart(A0,'park'); A0.t=40; }
function pxAIStart(A,ph){ A.ph=ph; A.s=0; A.o={}; A.spd=0; A.hold=0;
  if(ph==='arr'){ A.path=A.paths.arr; A.spd=72; }
  else if(ph==='dep'){ A.path=A.paths.dep; }
  else if(ph==='park'){ A.path=A.paths.arr; A.s=A.path.L; }
  if(A.path){ pxPathAt(A.path,A.s,A.o); A.x=A.o.x; A.z=A.o.z; A.y=A.o.y; A.h=Math.atan2(A.o.dx,A.o.dz)+(A.o.rev?Math.PI:0); A.pitch=0; }
  A.g.visible=ph!=='wait'; }
function pxAITick(dt,fog){ const pp=playerPos(), cam=camera.position;
  for(const A of PX.ai){
    if(A.ph==='wait'){ A.t-=dt; if(A.t<=0){ pxAIStart(A,'arr'); } continue; }
    const dC=hyp(cam.x-A.x,cam.z-A.z,cam.y-A.y); A.g.visible=dC<fog+150;
    if(A.ph==='park'){ A.t-=dt; if(A.eng){ try{ A.eng.stop(); }catch(e){} A.eng=null; }
      if(A.t<=0){ const busy=PX.ai.some(B=>B!==A&&(B.ph==='arr'||B.ph==='dep')&&B.y<1&&Math.abs(B.z+1520)<30&&Math.abs(B.x-A.x)<160); if(!busy) pxAIStart(A,'dep'); else A.t=5; } continue; }
    const PT=A.path, o=A.o; pxPathAt(PT,A.s,o); let v=Math.max(o.v,.6), stop=false; // (never quite stopped unless something says so: it creeps up to the next hold or the stand)
    // holds: waiting your turn at the runway crossing and the line-up, and after the push back
    const nh=PT.P[Math.min(PT.P.length-1,o.i+1)];
    if(nh&&nh.hold&&A.s>=nh.s-.3){ A.s=nh.s; A.hold+=dt; let wait=0;
      if(nh.hold==='cross') wait=PX.ai.some(B=>B!==A&&B.ph==='dep'&&B.roll2)?1:0;
      if(nh.hold==='line') wait=A.hold<7||PX.ai.some(B=>B!==A&&B.cross)?1:0;
      if(nh.hold==='push') wait=A.hold<4?1:0;
      if(wait){ stop=true; A.spd=0; } else { A.hold=0; A.s+=.5; if(nh.hold==='line') A.roll2=true; if(nh.hold==='cross') A.cross=true; } }
    // keep clear of the other airliner and of you (on the ground, going forwards)
    if(A.y<1&&!o.rev&&!stop){ const fx=Math.sin(A.h), fz=Math.cos(A.h);
      for(const B of PX.ai){ if(B===A||B.ph==='wait'||B.y>1) continue; const dx=B.x-A.x, dz=B.z-A.z, f=dx*fx+dz*fz, l=Math.abs(dx*fz-dz*fx); if(f>0&&f<75&&l<26) stop=true; }
      if(!A.roll2||A.spd<20){ const tx=pp.x-A.x, tz=pp.z-A.z, f=tx*fx+tz*fz, l=Math.abs(tx*fz-tz*fx); if(f>0&&f<36&&l<9&&(P.mode==='car'||P.mode==='foot')&&pY()<3) stop=true; } }
    if(stop) v=0;
    if(A.cross&&A.z>-1552) A.cross=false;
    const acc=v>A.spd?(A.roll2?4.8:A.y>1?2:1.2):(A.y<1&&A.spd>20?3.6:2.2); A.spd=v>A.spd?Math.min(v,A.spd+acc*dt):Math.max(v,A.spd-acc*dt*1.6);
    A.s+=A.spd*dt;
    pxPathAt(PT,A.s,o);
    const want=Math.atan2(o.dx,o.dz)+(o.rev?Math.PI:0), dh=angDiff(A.h,want); A.h+=dh*Math.min(1,dt*3); const yr=dh*3;
    const air=o.y>.3, tp=(air?Math.atan2(o.dy,o.ds)+.07:0); A.pitch+=(tp-A.pitch)*Math.min(1,dt*(air?1.2:.9)); A.roll+=((air?clamp(-yr*.9,-.45,.45):0)-A.roll)*Math.min(1,dt*1.5);
    A.x=o.x; A.z=o.z; A.y=o.y; A.g.position.set(A.x,A.y,A.z); A.g.rotation.set(-A.pitch,A.h,A.roll);
    if(A.roll2&&A.y>60) A.roll2=false;
    // lights: the beacons blink, strobes flash on the runway and in the air, landing lights at night
    const T=time; for(const q of A.bcn) q.visible=(T*1.1+A.k*.3)%1<.18; const on=air||A.spd>15; for(const q of A.stb) q.visible=on&&((T*.85)%1<.06||((T*.85)%1>.14&&(T*.85)%1<.2)); for(const q of A.land) q.visible=(air||A.spd>15)&&NIGHT>.3&&A.y<400;
    // you, under its wheels
    if(A.y<2&&A.spd>.5){ const fx=Math.sin(A.h), fz=Math.cos(A.h), tx=pp.x-A.x, tz=pp.z-A.z, f=tx*fx+tz*fz, l=tx*fz-tz*fx;
      if(Math.abs(f)<19&&Math.abs(l)<2.6&&time>PX.hit){ PX.hit=time+1.5; const k=Math.sign(l)||1, px=fz*k, pz=-fx*k;
        if(P.mode==='car'&&P.car&&!P.car.s.air){ const c=P.car; c.vx+=px*9+fx*A.spd; c.vz+=pz*9+fz*A.spd; damage(c,25+A.spd*3,8); thud(1); shakeAmt=Math.max(shakeAmt,.8); }
        else if(P.mode==='foot'&&!P.fly&&P.lock<=0){ hurt(15+A.spd*2); P.fly={vx:px*7+fx*A.spd*.5,vz:pz*7+fz*A.spd*.5,vy:4,y:.4,rx:0,down:0}; } } }
    if(A.y>5&&P.mode==='car'&&P.car&&P.car.s.air&&!P.car.exploded){ const c=P.car; if(hyp(c.pos.x-A.x,c.pos.z-A.z,(c.pos.y+2)-(A.y+3.5))<15) lkCrash(c,'Mid-air collision'); }
    // the sound of it
    if(dC<1400&&window.HSAudio&&HSAudio.ready){ if(!A.eng) try{ A.eng=HSAudio.engine('jet'); }catch(e){}
      if(A.eng) A.eng.set({speed:A.spd,throttle:A.roll2?1:air?.75:A.spd>20?.6:.28,rpm:A.roll2?1:air?.8:A.spd>20?.65:.35,pos:{x:A.x,y:A.y,z:A.z}}); }
    else if(A.eng){ try{ A.eng.stop(); }catch(e){} A.eng=null; }
    // done: parked at its stand, or gone off over the city
    if(A.s>=PT.L-.05){ if(A.ph==='arr'){ A.ph='park'; A.t=70+Math.random()*60; A.spd=0; for(const q of [...A.stb,...A.land]) q.visible=false; } else { A.ph='wait'; A.t=60+Math.random()*90; A.g.visible=false; A.roll2=false; if(A.eng){ try{ A.eng.stop(); }catch(e){} A.eng=null; } } } } }

// ================= the fighter's missiles =================
// Lock on to whatever sits nearest where the nose points (police aircraft chasing you come first: VXAIR, js/53-vehicle-fixes.js) and
// fire. Each missile drops off its rail, lights its motor and homes in on a smoke trail you can follow, and goes off in a real
// explosion: a proximity fuse gets aircraft, anything else it hits head on. A miss blows itself up after a few seconds. The police
// jets (js/53) fire the same missiles at you (M.cop).
const PXV=new THREE.Vector3(), PXLK={best:null,bs:0}, PXMP=[];
function pxCand(o,v,fx,fy,fz){ if(o===v||o.exploded||o.removed||o.sunk||!o.mesh.visible) return; const air=!!o.s.air, dx=o.pos.x-v.pos.x, dy=(o.pos.y||0)+(o.s.wy||1)-v.pos.y-v.s.wy, dz=o.pos.z-v.pos.z, d=Math.hypot(dx,dy,dz);
  if(d<(air?15:25)||d>(o.cop?1700:1300)) return; const c=(dx*fx+dy*fy+dz*fz)/d; if(c<.93) return; const sc=((1-c)*900+d*(air?.25:1))*(o.cop?.55:1); if(sc<PXLK.bs){ PXLK.bs=sc; PXLK.best=o; } }
function pxFighter(dt,v){ const m=v.m; v.misN=v.misN===undefined?4:v.misN; v.rel=(v.rel||0)-dt;
  if(v.misN<=0&&v.rel<=0){ v.misN=4; for(const q of m.mis) q.visible=true; toast('Missiles reloaded','gold'); }
  // lock on: whatever is closest to where the nose points (police aircraft count for more)
  const fx=Math.sin(v.h)*Math.cos(v.pitch), fy=Math.sin(v.pitch), fz=Math.cos(v.h)*Math.cos(v.pitch); PXLK.best=null; PXLK.bs=1e9;
  for(const o of vehicles) pxCand(o,v,fx,fy,fz); for(const o of VXAIR) pxCand(o,v,fx,fy,fz); const best=PXLK.best;
  if(best!==PX.cand){ PX.cand=best; PX.candT=0; } else PX.candT+=dt; const had=PX.lock; PX.lock=best&&PX.candT>.6?best:null; if(PX.lock&&PX.lock!==had) uiSnd('blip');
  const el=pxLockEl(); if(best){ const by=(best.pos.y||0)+(best.s.wy||1); PXV.set(best.pos.x,by,best.pos.z).project(camera);
    if(PXV.z<1){ el.hidden=false; el.style.left=((PXV.x*.5+.5)*innerWidth)+'px'; el.style.top=((-PXV.y*.5+.5)*innerHeight)+'px'; el.className=PX.lock?'on':'';
      const t=(best.cop?best.nm+' · ':'')+Math.round(Math.hypot(best.pos.x-v.pos.x,by-v.pos.y-v.s.wy,best.pos.z-v.pos.z))+' m'; if(el.firstChild.textContent!==t) el.firstChild.textContent=t; } else el.hidden=true; } else el.hidden=true;
  const ms=$('pxMs'); if(ms){ const t='Missiles '+'◆'.repeat(Math.max(0,v.misN))+'◇'.repeat(4-Math.max(0,v.misN))+(v.misN<=0?' · reloading':'')+' · '+(inputMode==='pad'?(PADN[BIND.pad.punch]||'B')+' / '+(PADN[BIND.pad.jump]||'X'):KEYL.kb.shoot)+' to fire'; if(ms.textContent!==t) ms.textContent=t; ms.hidden=false; }
  // fire: Shoot on the keyboard (F or a left click), either Punch button on a controller (B or X), whatever you set them to in Controls
  const pr=!!(keys.KeyF||(PAD.on&&(vxPadDown(1)||vxPadDown(2))));
  PX.cd-=dt; if(pr&&!PX.fp&&v.misN>0&&PX.cd<=0&&!v.exploded){ PX.cd=.35; const i=m.mis.findIndex(q=>q.visible); if(i>=0){ const q=m.mis[i]; q.visible=false; v.misN--; if(v.misN<=0) v.rel=4;
      q.getWorldPosition(PXV); pxMisFire(PXV.x,PXV.y,PXV.z,fx,fy,fz,Math.max(40,(v.spd||0)+25),PX.lock,v,false); rumble(.5,.4,160); if(P.shotCD<=0){ P.shotCD=4; crime(1,'Missile launch',.5,v.pos.x,v.pos.z,true); } } }
  PX.fp=pr; }
const pxLockEl=()=>{ let e=$('pxLock'); if(!e){ e=document.createElement('div'); e.id='pxLock'; e.hidden=true; e.innerHTML='<b></b>'; ($('hud')||document.body).appendChild(e); } return e; };
// launch one: the body and its motor flame come from a small pool (js/53 builds the flame)
function pxMisFire(x,y,z,dx,dy,dz,sp,tg,src,cop){ let g=PXMP.pop(); if(!g){ g=new THREE.Group(); const b=new THREE.Mesh(pxMissileGeo(),MULTI); b.castShadow=true; g.add(b); vxMisFlame(g); }
  g.position.set(x,y,z); g.lookAt(x+dx,y+dy,z+dz); g.children[1].visible=false; scene.add(g);
  const M={g,fl:g.children[1],x,y,z,dx,dy,dz,sp,t:0,tg,src,cop:!!cop,puff:0,lit:false,life:cop?8:8.5}; PX.mis.push(M);
  gunS('rpg',x,z,...(WEAPONS.rpg.snd||[])); return M; }
function pxMisEnd(k){ const M=PX.mis[k]; PX.mis.splice(k,1); scene.remove(M.g); if(PXMP.length<12) PXMP.push(M.g); }
// turn toward (ax,ay,az) by at most w radians
function pxTurn(M,ax,ay,az,w){ const l=Math.hypot(ax,ay,az)||1, ux=ax/l, uy=ay/l, uz=az/l, c=clamp(M.dx*ux+M.dy*uy+M.dz*uz,-1,1), a=Math.acos(c);
  if(a<=w){ M.dx=ux; M.dy=uy; M.dz=uz; return; } const k=w/a; M.dx+=(ux-M.dx)*k; M.dy+=(uy-M.dy)*k; M.dz+=(uz-M.dz)*k; const n=Math.hypot(M.dx,M.dy,M.dz)||1; M.dx/=n; M.dy/=n; M.dz/=n; }
function pxMisTick(dt){ for(let k=PX.mis.length-1;k>=0;k--){ const M=PX.mis[k]; M.t+=dt;
    if(M.t<.16){ const s=M.sp*dt; M.x+=M.dx*s; M.y+=M.dy*s-dt*30*M.t; M.z+=M.dz*s; M.g.position.set(M.x,M.y,M.z); continue; } // off the rail: it drops clear of the wing before the motor lights
    if(!M.lit){ M.lit=true; M.fl.visible=true; vxMisLit(M); }
    M.sp=Math.min(M.cop?235:300,M.sp+(M.cop?150:190)*dt);
    const tg=M.tg&&!M.tg.exploded&&!M.tg.removed&&!(M.tg.sinkT>=0)?M.tg:null; let cx=0, cy=0, cz=0;
    if(tg){ cx=tg.pos.x; cy=(tg.pos.y||0)+(tg.s.wy||1); cz=tg.pos.z; const ex=cx-M.x, ey=cy-M.y, ez=cz-M.z, ld=Math.min(2,Math.hypot(ex,ey,ez)/M.sp)*.9; // aim where it's going to be
      pxTurn(M,ex+(tg.vx||0)*ld,ey+(tg.vy||0)*ld,ez+(tg.vz||0)*ld,(M.cop?1.65:3.4)*dt); }
    const step=M.sp*dt, nx=M.x+M.dx*step, ny=M.y+M.dy*step, nz=M.z+M.dz*step;
    if(tg){ const ox=cx-M.x, oy=cy-M.y, oz=cz-M.z, u=clamp(ox*M.dx+oy*M.dy+oz*M.dz,0,step), qx=ox-M.dx*u, qy=oy-M.dy*u, qz=oz-M.dz*u, r=tg.s.air?(M.cop?9:7):4.5; // the proximity fuse
      if(qx*qx+qy*qy+qz*qz<r*r){ pxMisEnd(k); pxMisHit(M,tg,M.x+M.dx*u,M.y+M.dy*u,M.z+M.dz*u); continue; } }
    let hit=null;
    if(M.cop){ const w=segHit(M.x,M.z,nx,nz,M.y,ny); if(w<=1) hit={x:M.x+(nx-M.x)*w,y:M.y+(ny-M.y)*w,z:M.z+(nz-M.z)*w}; }
    else { const R=makeRay(Math.atan2(M.dx,M.dz),Math.asin(clamp(M.dy,-1,1)),M.x,M.z,M.y), h=shootRay(R,step); if(h.kind) hit=h; }
    if(!hit){ const gy=groundAt(nx,nz); if(ny<=gy+.05) hit={x:nx,y:gy+.05,z:nz}; }
    vxMisTrail(M,step);
    if(hit){ pxMisEnd(k); const o=hit.kind==='veh'?hit.hit:null; if(o) pxMisHit(M,o,hit.x,hit.y,hit.z); else pxMisBoom(M,hit.x-M.dx*.5,hit.y-M.dy*.5,hit.z-M.dz*.5,false); continue; }
    if(M.t>M.life){ pxMisEnd(k); pxMisBoom(M,M.x,M.y,M.z,true); continue; } // missed: it blows itself up
    M.x=nx; M.y=ny; M.z=nz; M.g.position.set(nx,ny,nz); M.g.lookAt(nx+M.dx,ny+M.dy,nz+M.dz); vxMisGlow(M); } }
// it got what it was chasing: a police aircraft takes the hit itself (tg.hit), you get hurt, anything else is wrecked
function pxMisHit(M,tg,x,y,z){ const air=!!tg.s.air||y>groundAt(x,z)+6;
  if(tg.hit){ vxAirBoom(x,y,z,.85); tg.hit(400); return; }
  if(M.cop){ vxAirBoom(x,y,z,.85); if(!god()) damage(tg,150,14); return; }
  tg.meT=time; if(tg.s.armored){ if(air) vxAirBoom(x,y,z,.85); else { fireball(x,z); if(HSA()) try{ HSAudio.explosion({x,z},1.2); }catch(e){} } damage(tg,300,0); }
  else { if(air) vxAirBoom(x,y,z,.6); explode(tg); } }
// a wall, the ground, or nothing at all: the blast does the rest (up in the air it's an airburst, see vxAirBlast)
function pxMisBoom(M,x,y,z,self){ if(y>groundAt(x,z)+8) return vxAirBlast(x,y,z,self?7:11,M.cop,self?.55:1); blast(x,Math.max(y,groundAt(x,z)+.4),z,self?6:12,M.cop); }
(()=>{ const st=document.createElement('style'); st.textContent=`#pxLock{position:absolute;width:46px;height:46px;margin:-23px 0 0 -23px;pointer-events:none;border:2px solid rgba(255,255,255,.7);border-radius:4px;transition:border-color .15s,transform .15s;transform:scale(1.15)}
#pxLock::after{content:"";position:absolute;left:50%;top:50%;width:4px;height:4px;margin:-2px;background:rgba(255,255,255,.8);border-radius:50%}
#pxLock b{position:absolute;left:50%;top:100%;margin-top:5px;transform:translateX(-50%);white-space:nowrap;font:800 10px/1 Archivo,sans-serif;letter-spacing:.1em;text-transform:uppercase;color:rgba(255,255,255,.85);text-shadow:0 1px 3px rgba(0,0,0,.8)}
#pxLock.on{border-color:#ff4b3e;transform:scale(1);box-shadow:0 0 12px rgba(255,75,62,.55)}#pxLock.on b{color:#ff6b5e}#pxLock[hidden]{display:none}
#pxMs{margin-top:9px;font:800 11px/1.2 Archivo,sans-serif;letter-spacing:.1em;text-transform:uppercase;color:var(--paper,#fff);opacity:.9}#pxMs[hidden]{display:none}`; document.head.appendChild(st);
  const f=$('fhud'); if(f){ const d=document.createElement('div'); d.id='pxMs'; d.hidden=true; f.appendChild(d); } })();

// ================= the module =================
const PXSTEP=PXSTG.length;
mod({
  update(dt){
    const cam=camera.position, dx=Math.max(-2040-cam.x,0,cam.x+1040), dz=Math.max(-1840-cam.z,0,cam.z+930), dC=Math.hypot(dx,dz);
    if(!PX.ready){ const ff=scene.fog?scene.fog.far:1300; if(!PX.go&&dC<ff+450&&state==='play') PX.go=true; if(PX.go){ const t0=performance.now(); while(PX.st<PXSTEP){ PXSTG[PX.st++](); if(performance.now()-t0>8) break; } if(PX.st>=PXSTEP){ PX.ready=true; for(const s of PXST) s.door=s.door; } } if(!PX.ready) return; }
    const fog=scene.fog?scene.fog.far:1300, vis=dC<fog+20, nv=dC<650, tx=Math.max(PXT.x0-cam.x,0,cam.x-PXT.x1), tz=Math.max(PXQ.z0-cam.z,0,cam.z-PXT.z1), iv=Math.hypot(tx,tz)<230;
    if(vis!==PX.vis){ PX.vis=vis; PX.g.visible=vis; } if(nv!==PX.nv){ PX.nv=nv; PX.near.visible=nv; } if(iv!==PX.iv){ PX.iv=iv; PX.inn.visible=iv; for(const n of PX.npc) n.p.g.visible=iv; }
    for(const v of PX.veh){ const on=v.isPlayer||vis&&hyp(v.pos.x-cam.x,v.pos.z-cam.z)<fog+200; if(v.mesh.visible!==on&&!v.sunk) v.mesh.visible=on; }
    pxAITick(dt,fog);
    if(PX.mis.length) pxMisTick(dt);
    const fj=P.mode==='car'&&P.car&&P.car.s.mis&&!P.car.exploded; if(fj) pxFighter(dt,P.car); else { if(PX.lock||PX.cand){ PX.lock=PX.cand=null; } const e=$('pxLock'); if(e&&!e.hidden) e.hidden=true; const ms=$('pxMs'); if(ms&&!ms.hidden) ms.hidden=true; }
    { const ac=GFX.light?1:.66; if(PX.apc!==ac){ PX.apc=ac; PXM.ap.color.setScalar(ac); } } // Classic lighting is flat and bright: a grey apron there, like the old island airport's, instead of a white sheet
    { const nl=clamp((NIGHT-.3)*3,0,1), k=.45+.55*nl; if(PX.lk!==k){ PX.lk=k; PXM.lt.color.setScalar(k); PXM.pool.opacity=nl*(GFX.light?.42:.62); PXM.pool.visible=nl>0; if(PXM.pool2){ PXM.pool2.opacity=PXM.pool.opacity*.38; PXM.pool2.visible=nl>0; } PXM.gl.emissive.setRGB(.17*nl,.13*nl,.08*nl); } } // night: the runway lights brighten, the pools come on, the glass glows with the lights inside
    if(!iv&&!nv) return;
    // the doors slide open for you, the walkways carry you, the gates announce things
    const pp=playerPos(); for(const D of PX.doors){ const want=hyp(pp.x-D.x,pp.z-PXT.z1)<6.5?1:0; D.o+=(want-D.o)*Math.min(1,dt*5); D.m.position.x=D.x+D.s*(1.25+D.o*2.3); }
    PX.inT=P.mode==='foot'&&pxIn(P.x,P.z);
    if(PX.inT&&!P.fly&&P.lock<=0){ if(P.z>-1400&&P.z<-1268){ if(P.x>-1504.6&&P.x<-1503) P.z-=1.3*dt; else if(P.x>-1497&&P.x<-1495.4) P.z+=1.3*dt; } }
    if(iv) pxPeopleTick(dt);
    if(PX.inT){ PX.ann-=dt; if(PX.ann<=0){ PX.ann=80+Math.random()*70; const f=pick(PXFLT.filter(r=>r[4]!=='CANCELLED')); if(window.HSAudio&&HSAudio.ready){ try{ HSAudio.transit('announce',{x:P.x,z:P.z}); }catch(e){} }
        setTimeout(()=>{ if(PX.inT&&SETT.voices!==false&&window.HSAudio&&HSAudio.say) try{ HSAudio.say(pick([`This is a boarding call for flight ${f[0].replace(' ','')} to ${f[1].toLowerCase()}, now boarding at gate ${f[3]}.`,`Passengers on flight ${f[0].replace(' ','')} to ${f[1].toLowerCase()}, please proceed to gate ${f[3]}.`,'Please do not leave your bags unattended. Unattended bags may be removed.','The moving walkway is ending. Please watch your step.']),{voice:'female',channel:'world',rate:.95}); }catch(e){} },1400); } }
  },
  use(){ if(!PX.ready||P.mode!=='foot'||P.fly) return false; const C=PX.cafe, near=hyp(P.x-C.x,P.z-(C.z+3.4))<2.4||hyp(P.x-(-1366),0)<3&&P.z>-1236&&P.z<-1214; if(!near) return false;
    const food=P.x<-1400?['coffee','donut','bagel','icedcap','water']:['poutine','fries','burger','water'];
    openMenu({title:P.x<-1400?'Maple Brew':'Poutine & Co.',sub:'Pearson, Terminal 1 · airport prices',build:()=>food.filter(id=>FOOD[id]).map(id=>{ const f=FOOD[id], pr=Math.round(f.p*1.5); return {label:f.name,sub:f.d||effText(f),right:money(pr),fn:()=>{ if(pay(pr)) buyFood(f); }}; })}); return true; },
  hint(){ if(!PX.ready||P.mode!=='foot'||P.fly||!PX.inT) return null; const C=PX.cafe; if(hyp(P.x-C.x,P.z-(C.z+3.4))<2.4) return btnK('use')+' Order at Maple Brew'; if(P.x>-1369&&P.z>-1236&&P.z<-1214) return btnK('use')+' Order at Poutine & Co.'; return null; },
  minimap(ctx,k){ if(!PX.ready) return; const pp=playerPos(), rot=-(camA-Math.PI);
    for(const A of PX.ai){ if(!A.g.visible||Math.abs(A.x-pp.x)>170||Math.abs(A.z-pp.z)>170) continue; ctx.save(); ctx.translate(A.x,A.z); ctx.rotate(-A.h); ctx.scale(1/k,1/k); ctx.beginPath(); ctx.moveTo(0,8); ctx.lineTo(5,-5); ctx.lineTo(0,-2); ctx.lineTo(-5,-5); ctx.closePath(); ctx.fillStyle='#f2f2f2'; ctx.fill(); ctx.restore(); }
    if(Math.abs(-1500-pp.x)<170&&Math.abs(-1172-pp.z)<170) mapIcon(ctx,-1500,-1172,'#4a7fe6','✈',7,rot,k);
    if(Math.abs(-1180-pp.x)<170&&Math.abs(-1440-pp.z)<170) mapIcon(ctx,-1180,-1440,'#4f6b3a','✈',7,rot,k);
    if(Math.abs(-1275-pp.x)<170&&Math.abs(-1310-pp.z)<170) mapIcon(ctx,-1275,-1310,'#5b8def','H',7,rot,k); },
  bigmap(c,k){ const px=k>1.6?9:7; mapIcon(c,-1500,-1172,'#4a7fe6','✈',px,0,k); mapIcon(c,-1180,-1440,'#4f6b3a','✈',px,0,k); mapIcon(c,-1275,-1310,'#5b8def','H',px,0,k);
    for(const A of PX.ai){ if(A.ph==='wait') continue; c.beginPath(); c.arc(A.x,A.z,3.5/k,0,TAU); c.fillStyle='#f2f2f2'; c.fill(); } },
  reset(){ for(const M of PX.mis) scene.remove(M.g); PX.mis.length=0; }
});
// dev menu: quick trips
DEVI.push(
  {t:'Teleport: Pearson Airport terminal',close:true,f(){ return lkDevTp(-1500,-1166,Math.PI,'At Pearson, outside Terminal 1. Walk in through the doors.'); }},
  {t:'Teleport: Pearson remote stand (airliner)',close:true,f(){ return lkDevTp(PXFL.x-7,PXFL.z-12,0,'Next to the airliner. Get in and taxi out to a runway.'); }},
  {t:'Teleport: Pearson fighter jets',close:true,f(){ return lkDevTp(-1197,-1418,Math.PI,'On the Air Force ramp. Take a fighter: F (or B / X) fires missiles.'); }}
);
