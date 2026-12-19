// Heat Six · Pearson comes alive. Travellers with their bags come in from the curb, check in, queue for security and walk down to their gates;
// arrivals come out by baggage claim and head for the taxis. Staff work the desks, the café, the shops, security and the gates. Every gate has
// real flights on the game clock (boarding, final call, departed), shown on the boards. The runways are lit like real ones (edges, centrelines,
// thresholds, approach lights with the running strobe, PAPI, taxiways, stop bars), the parking garage is a real one you can drive up, and
// every car parked at the airport can be taken. All of it sleeps while you are far away, and the people only come out when you are close.

// ================= airlines and liveries: the four that were here, and three more =================
const PXLA={MA:['MAPLE AIR','#c8102e','#ffffff'],NS:['NORTHERN STAR','#173f8a','#ffffff'],'6J':['6IX JET','#1d1f24','#f2b134'],LS:['LAKESHORE','#12a3a8','#ffffff'],
  AU:['AURORA ATLANTIC','#3b2466','#8ff0c8'],LO:['LOONIE AIR','#f2c230','#1d3a24'],PS:['PRAIRIE SKY','#d9701c','#ffffff']};
Object.assign(PXLV,{aurora:{b:'#f2f3f6',t:'#3b2466',u:'#3b2466',c:'#5fd6a8',e:'#3b2466'},loonie:{b:'#f7f4ea',t:'#f2c230',u:'#2f6b3e',c:'#2f6b3e',e:'#f2c230'},prairie:{b:'#f6f2ec',t:'#d9701c',u:'#f6f2ec',c:'#e8a72a',e:'#d9701c'}});
{ const nl={D24:'aurora',D25:'prairie',D26:'loonie'}; for(const s of PXST) if(nl[s.g]) s.lv=nl[s.g]; } // three of the gates go to the new airlines
const PXLAL={maple:'MA',north:'NS',sixjet:'6J',lake:'LS',aurora:'AU',loonie:'LO',prairie:'PS'};
const PXLDST=['VANCOUVER','CALGARY','MONTRÉAL','HALIFAX','NEW YORK LGA','CHICAGO ORD','LONDON LHR','PARIS CDG','TOKYO HND','MIAMI','LOS ANGELES','WINNIPEG','EDMONTON','OTTAWA',"ST. JOHN'S",'BOSTON','DENVER','FRANKFURT',
  'MEXICO CITY','CANCÚN','REYKJAVÍK','DUBLIN','ROME FCO','LISBON','ORLANDO','LAS VEGAS','KELOWNA','WHITEHORSE','SASKATOON','QUÉBEC CITY','VICTORIA','THUNDER BAY','SEOUL ICN','DUBAI','HAVANA','BARBADOS','REGINA','MONCTON','SAN JOSÉ','LIMA'];
// ================= the flights, worked out from the game clock (the same for everyone, every time) =================
const PXLH=(a,b)=>{ let h=(a*374761393+b*668265263)|0; h=Math.imul(h^(h>>>13),1274126177); return ((h^(h>>>16))>>>0)/4294967296; }; // a fixed dice roll for (a,b)
const pxlNow=()=>CLOCK.day*1440+CLOCK.h*60; // minutes since the game began
const pxlHM=m=>{ m=((Math.round(m)%1440)+1440)%1440; return String(m/60|0).padStart(2,'0')+':'+String(m%60).padStart(2,'0'); };
const PXLWH=new THREE.Color(1,1,1); /* plain white, for instances that keep their own colours */
const PXL={on:false,built:false,fl:{t:-1,dep:[],arr:[]},ann:30,annK:{},bt:0,gk:'',dk:'',ak:''};
function pxlGates(){ return PXST.map((s,i)=>({s,i,g:s.g,al:PXLAL[s.lv]||'MA'})); }
// departures: each gate sends one out every 2 to 3 hours. d: minutes from now to the (maybe delayed) time
function pxlDep(g,k){ const per=150+(g.i*17)%40, T=g.i*41+k*per, r=PXLH(g.i*31+7,k), al=g.al, num=al==='MA'?100+(r*900|0):al==='NS'?20+(r*480|0):10+(r*390|0);
  const del=r<.16?10+(PXLH(k,g.i)*45|0):0, can=r>.975; return {fl:al+' '+num,al,to:PXLDST[(PXLH(g.i,k*3+1)*PXLDST.length)|0],T,E:T+del,del,can,g:g.g,gi:g.i,k}; }
function pxlDepStat(f,n){ const d=f.E-n; if(f.can) return ['CANCELLED','#ff6b5e',d];
  if(d>75) return f.del?['DELAYED '+pxlHM(f.E),'#ffb347',d]:['ON TIME','#e8e8e8',d]; if(d>45) return ['GATE OPEN','#7fd0ff',d]; if(d>20) return ['BOARDING','#7fe08a',d];
  if(d>10) return ['FINAL CALL','#ffd27a',d]; if(d>0) return ['GATE CLOSED','#ff9a8a',d]; return ['DEPARTED','#9aa3b2',d]; }
// arrivals: one every 14 minutes, half to each carousel
function pxlArr(k){ const r=PXLH(k,91), al=['MA','NS','6J','LS','AU','LO','PS'][(r*7)|0], T=k*14, del=r>.82?8+(PXLH(k,5)*40|0):r<.12?-6:0; return {fl:al+' '+(10+(PXLH(k,17)*890|0)),al,from:PXLDST[(PXLH(k,29)*PXLDST.length)|0],T,E:T+del,del,belt:k%2,k}; }
function pxlArrStat(f,n){ const d=f.E-n; if(d>20) return f.del>0?['DELAYED '+pxlHM(f.E),'#ffb347',d]:f.del<0?['EARLY '+pxlHM(f.E),'#7fd0ff',d]:['ON TIME','#e8e8e8',d];
  if(d>6) return ['APPROACHING','#7fd0ff',d]; if(d>0) return ['LANDING','#7fe08a',d]; if(d>-8) return ['LANDED','#7fe08a',d]; if(d>-16) return ['AT GATE','#7fe08a',d]; return ['BAGGAGE '+(f.belt+1),'#ffd27a',d]; }
function pxlFlights(){ const n=pxlNow(), F=PXL.fl; if(Math.abs(n-F.t)<1) return F; F.t=n; const G=pxlGates(), dep=[];
  for(const g of G){ const per=150+(g.i*17)%40, k0=Math.floor((n-g.i*41)/per)-1; for(let k=k0;k<k0+4;k++){ const f=pxlDep(g,k); if(f.E-n>-15&&f.T-n<600) dep.push(f); } }
  dep.sort((a,b)=>a.T-b.T); const arr=[], k0=Math.floor(n/14)-4; for(let k=k0;k<k0+16;k++){ const f=pxlArr(k); if(f.E-n>-46&&f.T-n<480) arr.push(f); } arr.sort((a,b)=>a.T-b.T);
  F.dep=dep; F.arr=arr; return F; }
// what's happening at a gate right now: the next flight out of it
function pxlGateNow(gi){ const n=pxlNow(), g=pxlGates()[gi], per=150+(gi*17)%40; let k=Math.floor((n-gi*41)/per); for(let j=0;j<3;j++,k++){ const f=pxlDep(g,k); if(f.E-n>-6) return f; } return pxlDep(g,k); }

// ================= the boards: departures, arrivals and a screen at every gate, redrawn when something changes =================
const PXLB={};
function pxlCan(w,h){ const c=document.createElement('canvas'); c.width=w; c.height=h; const t=new THREE.CanvasTexture(c); t.anisotropy=MAXANI; const m=new THREE.MeshBasicMaterial({map:t}); m.userData.glow=1.1; return {c,x:c.getContext('2d'),t,m}; }
function pxlBoards(){ const F=pxlFlights(), n=pxlNow(), hm=pxlHM(n);
  const dr=F.dep.slice(0,10).map(f=>{ const s=pxlDepStat(f,n); return [f.fl,f.to,pxlHM(f.T),f.g,s[0],s[1]]; }), dk=hm.slice(0,4)+dr.map(r=>r.join()).join('|');
  if(dk!==PXL.dk){ PXL.dk=dk; for(const B of [PXLB.dep,PXLB.dep2]){ if(!B) continue; pxBoard(B.x,512,348,'DEPARTURES · DÉPARTS',dr,false); B.x.fillStyle='#14305e'; B.x.fillRect(440,0,72,46); pxTx(B.x,hm,500,24,'bold 22px "Courier New", monospace','#ffd27a','right'); B.t.needsUpdate=true; } }
  const ar=F.arr.filter(f=>f.E-n>-46).slice(0,10).map(f=>{ const s=pxlArrStat(f,n); return [f.fl,f.from,pxlHM(f.T),s[0],s[1]]; }), ak=hm.slice(0,4)+ar.map(r=>r.join()).join('|');
  if(ak!==PXL.ak&&PXLB.arr){ PXL.ak=ak; const B=PXLB.arr; pxBoard(B.x,512,348,'ARRIVALS · ARRIVÉES',ar,true); B.x.fillStyle='#14305e'; B.x.fillRect(440,0,72,46); pxTx(B.x,hm,500,24,'bold 22px "Courier New", monospace','#ffd27a','right'); B.t.needsUpdate=true; }
  // the gate screens: airline, flight, where to, when, and what's going on
  const G=pxlGates(), gs=G.map(g=>{ const f=pxlGateNow(g.i), s=pxlDepStat(f,n); return [f,s]; }), gk=gs.map(([f,s])=>f.fl+s[0]).join('|');
  if(gk!==PXL.gk&&PXLB.gate){ PXL.gk=gk; const B=PXLB.gate, x=B.x; gs.forEach(([f,s],i)=>{ const a=(i%4)*256, b=(i/4|0)*128, A=PXLA[f.al]; x.save(); x.translate(a,b);
      x.fillStyle='#0b1220'; x.fillRect(0,0,256,128); x.fillStyle=A[1]; x.fillRect(0,0,256,30); pxTx(x,A[0],10,16,'bold 17px Archivo, sans-serif',A[2],'left',150); pxTx(x,G[i].g,246,16,'bold 20px Archivo, sans-serif',A[2],'right');
      pxTx(x,f.fl,10,47,'bold 15px "Courier New", monospace','#ffd27a','left'); pxTx(x,pxlHM(f.T),246,47,'bold 15px "Courier New", monospace','#e8e8e8','right');
      pxTx(x,f.to,128,74,'bold 24px Archivo, sans-serif','#ffffff','center',240); x.fillStyle='rgba(255,255,255,.07)'; x.fillRect(0,92,256,36); pxTx(x,s[0],128,110,'bold 19px Archivo, sans-serif',s[1],'center',240); x.restore(); });
    B.t.needsUpdate=true; } }
function pxlBoardMesh(B,x,y,z,w,h,a,two){ pxlScr(B,0,1,0,1,x,y,z,w,h,a,two,.03); }

// ================= the runway lights =================
// Every light is one glowing point drawn by the graphics card: it faces you, keeps a few pixels wide however far off it is, shows the colour a pilot
// would see from where you stand (green coming in, red from the runway side; PAPI white above the glide path, red below) and does its own flashing.
// kinds: 0 the same all round · 1 one colour each way · 2 PAPI (a: the angle it changes at) · 3 the running strobe (a: its place in the line)
//        4 a red light that blinks (a: when) · 5 the rotating beacon · 6 guard lights that wig-wag (a: which one) · 7 a pair of white strobes
const PXLL={P:[],A:[],B:[],D:[],Q:[],F:[],G:[],pool:[]};
const PXLC={W:[1,.9,.72],Y:[1,.7,.16],G:[.16,1,.42],R:[1,.14,.08],B:[.22,.38,1],O:[0,0,0],S:[.95,.97,1],F:[1,.94,.84]};
function pxlL(x,y,z,A,B,dx,dz,k,a,q,s){ const L=PXLL; L.P.push(x,y,z); L.A.push(A[0],A[1],A[2]); L.B.push((B||A)[0],(B||A)[1],(B||A)[2]); L.D.push(dx||0,dz||0,k||0); L.Q.push(a||0,q||1,s||.85); }
function pxlFix(x,z,col,tall){ PXLL.F.push([x,z,col,tall||.3]); } // a light on a little stalk you can see by day
const PXLLM=new THREE.MeshBasicMaterial({color:'#ffffff'}), PXLAM=new THREE.MeshBasicMaterial({color:'#ff2a1c'}); PXLLM.userData.glow=PXLAM.userData.glow=2.4; /* the lenses, the security arch alarm */
const PXLGM=new THREE.ShaderMaterial({uniforms:{uT:{value:0},uN:{value:0},uK:{value:2.4},uF:{value:new THREE.Vector3(300,1300,0)}},transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
  vertexShader:`attribute vec3 iP,iA,iB,iD,iQ; uniform float uT,uN,uK; uniform vec3 uF; varying vec3 vC; varying vec2 vU;
  void main(){ vec3 to=cameraPosition-iP; float d=max(length(to),.01), h=max(length(to.xz),.01); vec2 hv=to.xz/h; int k=int(iD.z+.5); float f=dot(hv,iD.xy), I=iQ.y; vec3 c=iA; float t=uT;
    if(k==1){ c=mix(iB,iA,smoothstep(-.2,.2,f)); I*=.4+.6*abs(f); }
    else if(k==2){ float e=degrees(atan(to.y,h)); c=mix(vec3(1.,.1,.06),vec3(1.,.96,.88),smoothstep(iQ.x-.07,iQ.x+.07,e)); I*=1.5*smoothstep(-.05,.3,f); }
    else if(k==3){ float p=fract(t*2.)-iQ.x*.5; I*=5.*exp(-p*p/.0004)*smoothstep(-.1,.3,f); c=vec3(1.); }
    else if(k==4){ I*=.15+.85*step(.45,fract(t*.67+iQ.x)); }
    else if(k==5){ float a=atan(to.z,to.x)-t*1.26, w=pow(max(0.,cos(a)),40.), g=pow(max(0.,-cos(a)),40.); c=iA*w+iB*g+iA*.06; I*=3.5; }
    else if(k==6){ I*=.08+.92*step(.5,fract(t*.83+iQ.x)); I*=.6+.4*smoothstep(-.2,.3,f); }
    else if(k==7){ float p=fract(t*.9+iQ.x); I*=6.*(step(p,.035)+step(.14,p)*step(p,.175)); }
    if(k!=3&&k!=7) I*=mix(.05,1.,uN); else I*=uN;
    float s=max(iQ.z,d*.0045)*(k==5?2.:1.); vec3 R=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]), U=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]);
    vec3 p=iP+to/d*min(s*.9,d*.5)+(R*position.x+U*position.y)*s; I*=1.-.88*smoothstep(uF.x,uF.y*1.35,d);
    vC=c*I*uK; vU=position.xy; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`,
  fragmentShader:`varying vec3 vC; varying vec2 vU; void main(){ float r=dot(vU,vU); if(r>1.) discard; gl_FragColor=vec4(vC*(exp(-r*6.)+.55*exp(-r*45.)),1.); }`});
function pxlRunwayLights(){ const C=PXLC, L=pxlL, LEN=200;
  for(const R of PXR){ const x0=R.x0, x1=R.x1, z=R.z, n=Math.round((x1-x0)/50);
    // edge lights, both sides: white, and yellow over the last 200 m as you head toward that end
    for(let i=0;i<=n;i++){ const x=lerp(x0,x1,i/n); for(const s of [-1,1]){ L(x,.34,z+s*24.5,x>x1-LEN?C.Y:C.W,x<x0+LEN?C.Y:C.W,-1,0,1,0,1.1,.95); pxlFix(x,z+s*24.5,'#fff1cc'); PXLL.pool.push([x,z+s*24.5,'#fff1cc']); } }
    // threshold and runway-end bars: green from outside, red from the runway, with wing bars
    for(const e of [0,1]){ const x=e?x1+1.2:x0-1.2, dx=e?1:-1; for(let o=-21;o<=21.1;o+=3){ L(x,.3,z+o,C.G,C.R,dx,0,1,0,1.25,.9); pxlFix(x,z+o,'#cfffdc',.22); if(Math.abs(o)%6<1) PXLL.pool.push([x,z+o,'#7dffa0']); } for(const s of [-1,1]) for(let k=0;k<4;k++){ L(x,.32,z+s*(27+k*2.4),C.G,C.O,dx,0,1,0,1.2,.9); pxlFix(x,z+s*(27+k*2.4),'#cfffdc',.22); } }
    // centreline, set in the pavement: white, then red and white, then red near the end you're rolling toward
    for(let x=x0+15;x<x1-7;x+=15){ const de=x1-x, dw=x-x0, k=Math.round((x-x0)/15), cA=de<150?C.R:de<450?(k%2?C.R:C.W):C.W, cB=dw<150?C.R:dw<450?(k%2?C.R:C.W):C.W; L(x,.06,z,cA,cB,-1,0,1,0,.95,.7); }
    // PAPI on the left of each landing end: four boxes, 2.5° to 3.5° (on the glide path: two white, two red)
    for(const e of [0,1]){ const dx=e?1:-1, x=e?x1-205:x0+205, sz=e?1:-1; [2.5,2.83,3.17,3.5].forEach((a,i)=>{ const zz=z+sz*(24+15+(3-i)*9); L(x,1.0,zz,C.W,C.W,dx,0,2,a,1.25,1.15); PXLL.G.push(['papi',x,zz,dx]); }); } }
  // 09L, the instrument runway: touchdown zone lights and the full approach lights with the running strobe out over the fields
  { const R=PXR[0], z=R.z; for(let x=R.x0+30;x<=R.x0+300;x+=20) for(const s of [-1,1]) for(let k=0;k<3;k++) L(x,.06,z+s*(4.6+k*1.5),C.W,C.O,-1,0,1,0,.9,.6);
    for(let i=1;i<=5;i++){ const x=R.x0-i*9, h=.5+i*.22; for(let k=-2;k<=2;k++) L(x,h+.25,z+k*1.1,C.W,C.O,-1,0,1,0,1.35,1.0); PXLL.G.push(['bar',x,z,h,2.4]);
      if(i===1) for(const s of [-1,1]) for(let k=0;k<3;k++) L(x,h+.25,z+s*(9+k*1.4),C.R,C.O,-1,0,1,0,1.2,.9);
      if(i===3){ for(const s of [-1,1]) for(let k=0;k<6;k++) L(x,h+.25,z+s*(4+k*1.6),C.W,C.O,-1,0,1,0,1.25,.9); PXLL.G.push(['bar',x,z,h,13]); }
      L(x,h+.55,z,C.S,C.O,-1,0,3,(5-i)/5,1,1.2); } }
  // 09R: a shorter approach with strobes; the east ends get a pair of white strobes either side of the threshold
  { const R=PXR[1], z=R.z; for(let i=1;i<=7;i++){ const x=R.x0-i*14, h=.5+i*.2; for(let k=-2;k<=2;k++) L(x,h+.25,z+k*1.1,C.W,C.O,-1,0,1,0,1.3,.95); PXLL.G.push(['bar',x,z,h,2.4]); L(x,h+.55,z,C.S,C.O,-1,0,3,(7-i)/7,1,1.2); }
    const x1=PXR[1].x1; for(let i=1;i<=6;i++){ const x=x1+i*14, h=.5+i*.2; for(let k=-2;k<=2;k++) L(x,h+.25,z+k*1.1,C.W,C.O,1,0,1,0,1.3,.95); PXLL.G.push(['bar',x,z,h,2.4]); } }
  for(const [x,z,dx] of [[PXR[0].x1+3,PXR[0].z,1],[PXR[1].x1+3,PXR[1].z,1],[PXR[1].x0-3,PXR[1].z,-1]]) for(const s of [-1,1]){ L(x,1.1,z+s*30,C.S,C.O,dx,0,7,s>0?0:.02,1,1.3); PXLL.G.push(['reil',x,z+s*30]); }
  // taxiways: blue edges, green down the middle, red stop bars and yellow guard lights where they meet a runway
  const onRw=(x,z,m)=>PXR.some(R=>x>R.x0-3&&x<R.x1+3&&Math.abs(z-R.z)<29+m);
  for(const t of PXTW){ for(let x=t[0];x<=t[2];x+=30) for(const s of [-1,1]){ const zz=t[1]+s*14; if(PXCN.some(c=>Math.abs(c[0]-x)<16)&&!onRw(x,zz,0)) continue; L(x,.3,zz,C.B,C.B,0,0,0,0,.8,.75); pxlFix(x,zz,'#c8d6ff',.25); PXLL.pool.push([x,zz,'#4d6bff']); }
    for(let x=t[0]+7.5;x<=t[2];x+=15) L(x,.06,t[1],C.G,C.G,0,0,0,0,.75,.6); }
  for(const [x,za,zb] of PXCN){ const lo=Math.min(za,zb), hi=Math.max(za,zb);
    for(let z=lo;z<=hi;z+=7.5){ if(onRw(x,z,0)) continue; L(x,.06,z,C.G,C.G,0,0,0,0,.75,.6); }
    for(let z=lo+20;z<=hi-20;z+=20){ if(onRw(x,z,2)||PXTW.some(t=>Math.abs(z-t[1])<15)) continue; for(const s of [-1,1]){ L(x+s*14,.3,z,C.B,C.B,0,0,0,0,.8,.75); pxlFix(x+s*14,z,'#c8d6ff',.25); } }
    for(const R of PXR){ if(x<R.x0||x>R.x1) continue; for(const s of [-1,1]){ const z=R.z+s*45; if(z<lo||z>hi) continue; for(let o=-9;o<=9.1;o+=3) L(x+o,.06,z+s*.8,C.R,C.O,0,s,1,0,1.1,.7);
      for(const w of [-1,1]){ for(const q of [0,1]) L(x+w*15.5+q*.7-.35,.85,z,C.Y,C.Y,0,s,6,q*.5,1.3,.85); PXLL.G.push(['guard',x+w*15.5,z,s]); } } } }
  // red lights on everything tall, the airport beacon on the tower (white and green, turning), the windsocks lit from below
  const T=PXTWR; L(T.x,71.4,T.z,C.R,C.R,0,0,4,0,1.2,1.4); for(let i=0;i<4;i++){ const a=i/4*TAU; L(T.x+Math.sin(a)*3.25,46.5,T.z+Math.cos(a)*3.25,C.R,C.R,0,0,0,0,.9,1.0); }
  L(T.x+2,67.5,T.z+1,C.S,[.2,1,.45],0,0,5,0,1,1.4);
  for(const [x,z] of PX.masts) L(x,24.75,z,C.R,C.R,0,0,4,(x*.013)%1,1,1.0);
  for(const H of [...PXHG,PXMH]) for(const [x,z] of [[H.x0,H.z0],[H.x0,H.z1],[H.x1,H.z0],[H.x1,H.z1]]) L(x,H===PXMH?16.8:24.4,z,C.R,C.R,0,0,4,.3,1,1.0);
  for(const [x,z] of [[PXCG.x0,PXCG.z0],[PXCG.x1,PXCG.z1]]) L(x,12.7,z,C.R,C.R,0,0,0,0,.9,.9); for(const [x,z] of PXFUEL) L(x,12.2,z,C.R,C.R,0,0,0,0,.8,.8);
  for(const [x,z] of [[PXT.x0-6,PXT.z0+4],[PXT.x1+6,PXT.z0+4],[PXT.x0-6,PXT.z1-4],[PXT.x1+6,PXT.z1-4]]) L(x,pxRoofY(PXT.z0+4)+.2,z,C.R,C.R,0,0,0,0,.9,.9);
  for(const [x,z] of [[-1860,-1690],[-1240,-1620]]){ L(x,7.25,z,C.R,C.R,0,0,4,.5,1,.9); L(x+1.9,6.4,z,C.F,C.F,0,0,0,0,.55,2.4); for(const s of [-1,1]){ L(x+1.3,.4,z+s*1.4,C.F,C.F,0,0,0,0,.6,.7); PXLL.G.push(['flood',x+1.3,z+s*1.4]); } }
  for(let i=0;i<14;i+=4) L(-1072,2.4,-1748+i*2,C.R,C.R,0,0,0,0,.8,.8); }
// build it all: one draw for every glow, the little fixtures, the approach-light poles and the PAPI boxes
function pxlLightsBuild(){ pxlRunwayLights(); const L=PXLL, n=L.P.length/3, g=new THREE.InstancedBufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3)); g.setIndex([0,1,2,0,2,3]);
  for(const [k,a] of [['iP',L.P],['iA',L.A],['iB',L.B],['iD',L.D],['iQ',L.Q]]) g.setAttribute(k,new THREE.InstancedBufferAttribute(new Float32Array(a),3));
  g.instanceCount=n; const m=new THREE.Mesh(g,PXLGM); m.frustumCulled=false; m.renderOrder=6; m._noHD=true; m.matrixAutoUpdate=false; PXL.glow=m; scene.add(m);
  // the fixtures: a short yellow stalk with a coloured lens on top
  const st=shp(); rod(st,[0,0,0],[0,.24,0],.028,'#e8b830',pkG,6); turn(st,0,0,0,[[0,.09],[.03,.09],[.04,.03]],'#9aa0a6',pkM,8); const sg=sbGeo(st);
  const lg=new THREE.SphereGeometry(.075,8,5,0,TAU,0,Math.PI/2).translate(0,.25,0), F=L.F, M4=new THREE.Matrix4(), C=new THREE.Color();
  const sm=new THREE.InstancedMesh(sg,MULTI,F.length), lm=new THREE.InstancedMesh(lg,PXL.lens=PXLLM,F.length);
  F.forEach(([x,z,c,t],i)=>{ M4.makeScale(1,t/.3,1); M4.setPosition(x,0,z); sm.setMatrixAt(i,M4); sm.setColorAt(i,PXLWH); lm.setMatrixAt(i,M4); lm.setColorAt(i,C.set(c)); });
  for(const q of [sm,lm]){ q._noHD=true; q.geometry.boundingSphere=new THREE.Sphere(new THREE.Vector3(-1540,0,-1600),760); q.matrixAutoUpdate=false; PX.near.add(q); } sm.castShadow=false;
  // the approach-light poles and bars, the PAPI boxes, guard-light housings, strobes
  const e=shp(); for(const q of L.G){ const [k,x,z]=q;
    if(k==='bar'){ const h=q[3], w=q[4]; rod(e,[x,0,z],[x,h,z],.07,'#c9ced3',pkM,6); bq(e,x,h+.12,z,.12,.12,w*2+.6,'#c9ced3',pkM); for(let o=-w;o<=w+.01;o+=w>3?1.6:1.1) bq(e,x-.06,h+.25,z+o,.16,.18,.2,'#3a3d42',pkM); }
    else if(k==='papi'){ for(const s of [-1,1]) rod(e,[x,0,z+s*.35],[x,.75,z+s*.35],.04,'#e8b830',pkG,5); bq(e,x,.95,z,.9,.5,1.0,'#e9e6df',pkG); bq(e,x+q[3]*.46,.95,z,.04,.34,.8,'#1b1d20',pkS); }
    else if(k==='guard'){ rod(e,[x,0,z],[x,.6,z],.05,'#e8b830',pkG,5); bq(e,x,.85,z,1.5,.38,.32,'#f2c230',pkG); for(const o of [-.35,.35]) bq(e,x+o,.85,z+q[3]*.17,.3,.28,.03,'#1b1d20',pkS); }
    else if(k==='reil'){ rod(e,[x,0,z],[x,.85,z],.05,'#c9ced3',pkM,5); bq(e,x,1.1,z,.4,.4,.4,'#2a2c30',pkM); }
    else if(k==='flood'){ bq(e,x,.2,z,.4,.4,.4,'#3a3d42',pkM); } }
  PX.ext4=pxMesh(e,MULTI,PX.near);
  // a soft pool of light on the ground under the lights that stand up (night only, like the old ones)
  const pg=new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2), pm=new THREE.InstancedMesh(pg,PXM.pool,L.pool.length);
  L.pool.forEach(([x,z,c],i)=>{ M4.makeScale(4.5,1,4.5); M4.setPosition(x,.075,z); pm.setMatrixAt(i,M4); pm.setColorAt(i,C.set(c)); }); pm._noHD=true; pm.renderOrder=1; pm.geometry.boundingSphere=new THREE.Sphere(new THREE.Vector3(-1540,0,-1600),760); pm.matrixAutoUpdate=false; PX.near.add(pm); }

// ================= our own signs (one small picture with all of them) =================
const PXLS={c:document.createElement('canvas'),q:{},L:[],x:0,y:0,h:0,tex:null};
function pxlArt(k,w,h,f){ if(PXLS.x+w>1024){ PXLS.x=0; PXLS.y+=PXLS.h+4; PXLS.h=0; } PXLS.q[k]=[PXLS.x,PXLS.y,w,h]; PXLS.L.push([k,f]); PXLS.x+=w+4; PXLS.h=Math.max(PXLS.h,h); }
const PXLVC=['#2f6fb5','#3f9a4a','#e0b22a','#e07b28','#c8382f']; // each garage floor has its colour
for(let k=0;k<5;k++) pxlArt('lv'+k,256,128,(x,w,h)=>{ x.fillStyle='#16171a'; x.fillRect(0,0,w,h); x.fillStyle=PXLVC[k]; x.fillRect(0,0,112,h); pxTx(x,'P'+(k+1),56,h/2+4,'bold 70px Archivo, sans-serif','#ffffff');
  pxTx(x,k===4?'ROOF':'LEVEL '+(k+1),184,36,'bold 24px Archivo, sans-serif','#ffffff'); pxTx(x,k<4?'↑ UP':'',184,74,'bold 26px Archivo, sans-serif','#f2c230'); pxTx(x,k>0?'↓ EXIT':'',184,104,'bold 22px Archivo, sans-serif','#9fd3f5'); });
pxlArt('rent',512,96,(x,w,h)=>{ x.fillStyle='#16171a'; x.fillRect(0,0,w,h); x.fillStyle='#f2c230'; x.fillRect(0,0,96,h); pxTx(x,'🚗',48,h/2+2,'44px sans-serif','#16171a'); pxTx(x,'RENTAL CAR RETURN',300,h/2-12,'bold 38px Archivo, sans-serif','#ffffff','center',390); pxTx(x,'Retour des voitures de location',300,h/2+24,'bold 18px Archivo, sans-serif','#f2c230'); });
pxlArt('staff',512,96,(x,w,h)=>{ x.fillStyle='#1f4e8c'; x.fillRect(0,0,w,h); pxTx(x,'EMPLOYEE PARKING',w/2,h/2-12,'bold 40px Archivo, sans-serif','#ffffff','center',w-30); pxTx(x,'Pearson staff only · permit required',w/2,h/2+25,'bold 18px Archivo, sans-serif','#cfe0f5'); });
pxlArt('arr',512,96,(x,w,h)=>{ x.fillStyle='#16171a'; x.fillRect(0,0,w,h); pxTx(x,'ARRIVALS · ARRIVÉES',w/2,h/2-10,'bold 40px Archivo, sans-serif','#f2c230','center',w-30); pxTx(x,'Baggage claim · Ground transport →',w/2,h/2+26,'bold 18px Archivo, sans-serif','#ffffff'); });
pxlArt('crew',512,96,(x,w,h)=>{ x.fillStyle='#16171a'; x.fillRect(0,0,w,h); pxTx(x,'CREW & PRIORITY',w/2,h/2-10,'bold 38px Archivo, sans-serif','#7fd0ff','center',w-30); pxTx(x,'Équipage · Prioritaire',w/2,h/2+26,'bold 18px Archivo, sans-serif','#ffffff'); });
pxlArt('taxi',512,96,(x,w,h)=>{ x.fillStyle='#f2c230'; x.fillRect(0,0,w,h); pxTx(x,'TAXI · LIMO',w/2,h/2-10,'bold 44px Archivo, sans-serif','#16171a','center',w-30); pxTx(x,'Downtown Cab Co. · Rideshare pick-up →',w/2,h/2+26,'bold 18px Archivo, sans-serif','#16171a'); });
pxlArt('gse',512,96,(x,w,h)=>{ x.fillStyle='#f07f22'; x.fillRect(0,0,w,h); pxTx(x,'GROUND EQUIPMENT',w/2,h/2-10,'bold 38px Archivo, sans-serif','#16171a','center',w-30); pxTx(x,'Airside vehicles only · 25 km/h',w/2,h/2+26,'bold 18px Archivo, sans-serif','#16171a'); });
pxlArt('chk',512,96,(x,w,h)=>{ x.fillStyle='#16171a'; x.fillRect(0,0,w,h); pxTx(x,'CHECK-IN · ENREGISTREMENT',w/2,h/2-10,'bold 34px Archivo, sans-serif','#f2c230','center',w-30); pxTx(x,'Bag drop · All airlines',w/2,h/2+26,'bold 18px Archivo, sans-serif','#ffffff'); });
pxlArt('secq',512,96,(x,w,h)=>{ x.fillStyle='#1f4e8c'; x.fillRect(0,0,w,h); pxTx(x,'SECURITY · SÛRETÉ',w/2,h/2-10,'bold 40px Archivo, sans-serif','#ffffff','center',w-30); pxTx(x,'Line starts here · Boarding pass ready',w/2,h/2+26,'bold 18px Archivo, sans-serif','#cfe0f5'); });
function pxlArtAll(){ const S=PXLS; if(!S.tex){ S.c.width=1024; S.c.height=Math.ceil((S.y+S.h+4)/4)*4; S.H=S.c.height; S.tex=new THREE.CanvasTexture(S.c); S.tex.anisotropy=MAXANI; } const x=S.c.getContext('2d');
  for(const [k,f] of S.L){ const [a,b,w,h]=S.q[k]; x.save(); x.translate(a,b); x.beginPath(); x.rect(0,0,w,h); x.clip(); f(x,w,h); x.restore(); } S.tex.needsUpdate=true; }
pxlArtAll(); if(document.fonts&&document.fonts.ready) document.fonts.ready.then(pxlArtAll);
const PXLSM=new THREE.MeshBasicMaterial({map:PXLS.tex}); PXLSM.userData.glow=1.1;
function pxlSign(k,x,y,z,w,h,a,two){ const R=PXLS.q[k]; if(!R) return; const u0=R[0]/1024, u1=(R[0]+R[2])/1024, v0=1-(R[1]+R[3])/PXLS.H, v1=1-R[1]/PXLS.H;
  for(const s of two?[1,-1]:[1]){ const aa=s>0?a:a+Math.PI, nx=Math.sin(aa), nz=Math.cos(aa), rx=nz, rz=-nx, o=.03*s;
    const Q=(i,j)=>[x+rx*i*w/2+Math.sin(a)*o,y+j*h/2,z+rz*i*w/2+Math.cos(a)*o]; pxQ('pxls',Q(-1,-1),Q(1,-1),Q(1,1),Q(-1,1),[[u0,v0],[u1,v0],[u1,v1],[u0,v1]],null,[nx,0,nz]); } }

// ================= the parking garage =================
// Five floors: the ground, three decks and the roof. Two ramps side by side in the north-east corner wind past each other: up the west one,
// round the end, up the east one, and so on to the roof. Every floor, ramp and low wall is solid at its own height, so cars and people can use it all.
const PXLG={x0:PXGAR.x0,x1:PXGAR.x1,z0:PXGAR.z0,z1:PXGAR.z1,Y:[.06,3.625,7.025,10.425,13.825],A:[-1393.3,-1387.15],B:[-1386.85,-1380.3],T:[-1393.6,-1380.3,-1090,-1062],deck:[],ramp:[],wall:[],on:true,
  rows:[[-1135.7,-1130.7,1],[-1123.2,-1118.2,0],[-1118.2,-1113.2,1],[-1105.7,-1100.7,0],[-1100.7,-1095.7,1],[-1088.2,-1083.2,0],[-1083.2,-1078.2,1],[-1070.7,-1065.7,0],[-1065.7,-1060.7,1],[-1051,-1046,0]],
  sx0:-1492.4,sw:2.75,sn:33,mid:[-1118.2,-1100.7,-1083.2,-1065.7],aisle:[-1127,-1109.5,-1092,-1074.5,-1056],gw:[-1096,-1088],gs:[-1401,-1393.6]}; // rows: [z0, z1, 1 if the nose points south]
const pxlCut=(R,H)=>{ const [a,b,c,d]=R, [e,f,g,h]=H; if(f<=a||e>=b||h<=c||g>=d) return [R]; const o=[]; if(e>a) o.push([a,e,c,d]); if(f<b) o.push([f,b,c,d]); const l=Math.max(a,e), r=Math.min(b,f); if(g>c) o.push([l,r,c,g]); if(h<d) o.push([l,r,h,d]); return o; };
{ const G=PXLG, F=[G.x0,G.x1,G.z0,G.z1], T=G.T, Y=G.Y, [a0,a1]=G.A, [b0,b1]=G.B, [rz0,rz1]=G.rz=[T[2],T[3]];
  G.deck=[[F],pxlCut(F,T),pxlCut(F,T),pxlCut(F,T),pxlCut(F,[b0,T[1],rz0,rz1])];
  // the ramps: [x0,x1], the height at the south end, the height at the north end
  G.ramp=[[G.A,Y[0],Y[1]],[G.B,Y[2],Y[1]],[G.A,Y[2],Y[3]],[G.B,Y[4],Y[3]]].map(([X,ya,yb])=>({x0:X[0],x1:X[1],z0:rz0,z1:rz1,ya,yb}));
  const W=(x0,x1,z0,z1,y0,y1,t)=>G.wall.push({minx:x0,maxx:x1,minz:z0,maxz:z1,y0,y1,t});
  for(let k=1;k<5;k++){ const y0=Y[k]-.5, y1=Y[k]+1.1; W(G.x0,G.x0+.3,G.z0,G.z1,y0,y1); W(G.x1-.3,G.x1,G.z0,G.z1,y0,y1); W(G.x0,G.x1,G.z0,G.z0+.3,y0,y1); W(G.x0,G.x1,G.z1-.3,G.z1,y0,y1); } // the low walls round every deck
  for(const k of [1,3]) W(T[0],T[1],rz0-.3,rz0,Y[k]-.5,Y[k]+1.1,1); W(T[0],T[1],rz1,rz1+.3,Y[2]-.5,Y[2]+1.1,1); W(b0,T[1],rz1,rz1+.3,Y[4]-.5,Y[4]+1.1,1); W(a1,b0,rz0,rz1,Y[4]-.5,Y[4]+1.1,1); // where a floor stops at a ramp
  // the old garage was one solid block: take it out, then put in what really stands there
  for(const arr of COL.values()) for(let i=arr.length-1;i>=0;i--){ const b=arr[i]; if(b.minx===G.x0&&b.maxx===G.x1&&b.minz===G.z0&&b.maxz===G.z1&&b.h===14.2) arr.splice(i,1); }
  G.cols=[]; for(let x=G.x0+.4;x<=G.x1;x+=9) for(const z of [G.z0+.4,G.z1-.4]) if(!(z<G.z0+1&&x>G.gs[0]-.5&&x<G.gs[1]+.5)) G.cols.push([x,z,.6]);
  for(let z=G.z0+9;z<G.z1-4;z+=9) for(const x of [G.x0+.4,G.x1-.4]) if(!(x<G.x0+1&&z>G.gw[0]-.5&&z<G.gw[1]+.5)) G.cols.push([x,z,.6]);
  for(const z of G.mid) for(let j=0;j<=G.sn;j+=3) G.cols.push([G.sx0+j*G.sw,z,.5]);
  for(const [x,z,s] of G.cols) addCollider(x-s/2,x+s/2,z-s/2,z+s/2,13.6);
  addCollider(T[0],T[0]+.3,rz0,rz1,13.6); addCollider(a1,b0,rz0,rz1,13.6); // the ramps' walls
  addCollider(a0,a1,rz1,rz1+.3,3.3); addCollider(b0,b1,rz1,rz1+.3,3.3); addCollider(b0,b1,rz0-.3,rz0,3.3); // the ground floor can't drive in under the ramps
  addCollider(G.x0,G.x0+.25,G.z0,G.gw[0],1); addCollider(G.x0,G.x0+.25,G.gw[1],G.z1,1); addCollider(G.x0,G.gs[0],G.z0,G.z0+.25,1); addCollider(G.gs[1],G.x1,G.z0,G.z0+.25,1); addCollider(G.x1-.25,G.x1,G.z0,G.z1,1); addCollider(G.x0,G.x1,G.z1-.25,G.z1,1); // ground floor: low walls, two ways in
  // the camera stays under the floor above you
  for(let k=1;k<5;k++) for(const r of G.deck[k]) AWN.push({minx:r[0],maxx:r[1],minz:r[2],maxz:r[3],y0:3.4*k-.2,y1:Y[k]});
  for(const R of G.ramp) for(let i=0;i<4;i++){ const za=lerp(R.z0,R.z1,i/4), zb=lerp(R.z0,R.z1,(i+1)/4), ya=R.ya+(R.yb-R.ya)*i/4, yb=R.ya+(R.yb-R.ya)*(i+1)/4; AWN.push({minx:R.x0,maxx:R.x1,minz:za,maxz:zb,y0:Math.min(ya,yb)-.3,y1:Math.max(ya,yb)}); } }
// the highest floor or ramp at (x,z) that isn't above lim
function pxlGH(x,z,lim){ const G=PXLG; let best=-1e9; for(let k=0;k<5;k++){ const y=G.Y[k]; if(y>lim||y<=best) continue; for(const r of G.deck[k]) if(x>=r[0]&&x<=r[1]&&z>=r[2]&&z<=r[3]){ best=y; break; } }
  for(const R of G.ramp){ if(x<R.x0||x>R.x1||z<R.z0-.01||z>R.z1+.01) continue; const y=R.ya+(R.yb-R.ya)*clamp((z-R.z0)/(R.z1-R.z0),0,1); if(y<=lim&&y>best) best=y; } return best; }
{ const rH=rampH; rampH=function(x,z,y){ const g=rH(x,z,y), G=PXLG; if(!G.on||x<G.x0||x>G.x1||z<G.z0||z>G.z1) return g; let lim;
    if(y===undefined){ if(P.mode==='foot'&&x===P.x&&z===P.z) lim=(Math.abs(x-HWY.lx)+Math.abs(z-HWY.lz)>20?0:HWY.py)+1.05; else lim=(HWY.ly||0)+1.4; } else lim=y+.9;
    const h=pxlGH(x,z,lim); return h>g?h:g; }; }
{ const rs=resolve; resolve=function(p,r,y){ const n=rs(p,r,y), G=PXLG; if(p.x<G.x0-2||p.x>G.x1+2||p.z<G.z0-2||p.z>G.z1+2) return n; const yy=y===undefined?(p===P?HWY.py:0):y;
    let nx=n?n[0]:0, nz=n?n[1]:0, hit=!!n; for(const w of G.wall){ if(yy+.3>=w.y1||yy+1.5<=w.y0) continue; const q=pushOut(p,r,w); if(q){ nx+=q[0]; nz+=q[1]; hit=true; } }
    if(!hit) return null; const l=hyp(nx,nz)||1; return [nx/l,nz/l]; }; }
const pxlQ=(b,x0,x1,z0,z1,y,col,k,dn)=>{ const c=rgb(col), s=dn?-1:1, a=sbV(b,x0,y,z0,c,k,0,s,0); sbV(b,x1,y,z0,c,k,0,s,0); sbV(b,x1,y,z1,c,k,0,s,0); sbV(b,x0,y,z1,c,k,0,s,0); if(dn) b.i.push(a,a+1,a+2,a,a+2,a+3); else b.i.push(a,a+2,a+1,a,a+3,a+2); };
const pxlQs=(b,x0,x1,za,zb,ya,yb,col,k)=>{ const c=rgb(col), a=sbV(b,x0,ya,za,c,k); sbV(b,x1,ya,za,c,k); sbV(b,x1,yb,zb,c,k); sbV(b,x0,yb,zb,c,k); if(zb>za) b.i.push(a,a+2,a+1,a,a+3,a+2); else b.i.push(a,a+1,a+2,a,a+2,a+3); };
const pxlSlope=(b,x0,x1,za,zb,ya,yb,th,col,k)=>{ const q=BXL; BXL=.5; boxR(b,(x0+x1)/2,0,(za+zb)/2,x1-x0,th,zb-za,.001,col,k,(px,py,pz)=>[px,py+ya+(yb-ya)*(pz-za)/(zb-za)-th/2,pz]); BXL=q; };
// the garage itself (built with the rest of the airport, in place of the old solid block)
function pxlGarage(e,CON){ const G=PXLG, Y=G.Y, cx=(G.x0+G.x1)/2, cz=(G.z0+G.z1)/2, W=G.x1-G.x0, D=G.z1-G.z0, T=G.T, [rz0,rz1]=G.rz, FL='#66625b', LN='#e9e4d6', YL='#e8b830', LT='#fff6e2';
  pxlQ(e,G.x0,G.x1,G.z0,G.z1,Y[0],FL,pkI);
  for(let k=1;k<5;k++){ const y=3.4*k; for(const r of G.deck[k]){ bq(e,(r[0]+r[1])/2,y,(r[2]+r[3])/2,r[1]-r[0],.4,r[3]-r[2],CON,pkB); pxlQ(e,r[0],r[1],r[2],r[3],Y[k],FL,pkI); pxlQ(e,r[0]+.05,r[1]-.05,r[2]+.05,r[3]-.05,y-.205,'#a29d93',pkI,true); }
    bq(e,cx,y+.75,G.z0+.15,W,1.1,.3,CON,pkB); bq(e,cx,y+.75,G.z1-.15,W,1.1,.3,CON,pkB); bq(e,G.x0+.15,y+.75,cz,.3,1.1,D,CON,pkB); bq(e,G.x1-.15,y+.75,cz,.3,1.1,D,CON,pkB); }
  // the ground floor's low walls, open where you drive in
  const lw=(x0,x1,z0,z1)=>bq(e,(x0+x1)/2,.5,(z0+z1)/2,x1-x0,1,z1-z0,CON,pkB); lw(G.x0,G.x0+.25,G.z0,G.gw[0]); lw(G.x0,G.x0+.25,G.gw[1],G.z1); lw(G.x0,G.gs[0],G.z0,G.z0+.25); lw(G.gs[1],G.x1,G.z0,G.z0+.25); lw(G.x1-.25,G.x1,G.z0,G.z1); lw(G.x0,G.x1,G.z1-.25,G.z1);
  // columns, each floor's colour painted round them
  for(const [x,z,s] of G.cols){ bq(e,x,6.8,z,s,13.6,s,'#cfcac1',pkB); for(let k=0;k<4;k++) bq(e,x,Y[k]+1.2,z,s+.03,.5,s+.03,PXLVC[k],pkG); }
  // the ramps: two walls, four sloping lanes, a stripe down each edge, a low wall wherever a floor stops at one
  bq(e,T[0]+.15,6.8,(rz0+rz1)/2,.3,13.6,rz1-rz0,CON,pkB); bq(e,(G.A[1]+G.B[0])/2,6.8,(rz0+rz1)/2,G.B[0]-G.A[1],13.6,rz1-rz0,CON,pkB);
  for(const R of G.ramp){ pxlSlope(e,R.x0,R.x1,rz0,rz1,R.ya,R.yb,.3,CON,pkB); pxlQs(e,R.x0,R.x1,rz0,rz1,R.ya+.012,R.yb+.012,'#5f5b55',pkI);
    for(const x of [R.x0+.15,R.x1-.35]) pxlQs(e,x,x+.2,rz0,rz1,R.ya+.02,R.yb+.02,YL,pkI);
    for(let i=0;i<7;i++){ const za=lerp(rz0,rz1,(i+.2)/7), zb=lerp(rz0,rz1,(i+.6)/7), m=(R.x0+R.x1)/2, f=z=>R.ya+(R.yb-R.ya)*(z-rz0)/(rz1-rz0)+.024; pxlQs(e,m-.07,m+.07,za,zb,f(za),f(zb),LN,pkI); } }
  for(const w of G.wall) if(w.t){ bq(e,(w.minx+w.maxx)/2,w.y0+.5+.55,(w.minz+w.maxz)/2,w.maxx-w.minx,1.1,w.maxz-w.minz,CON,pkB); bq(e,(w.minx+w.maxx)/2,w.y0+1.66,(w.minz+w.maxz)/2,w.maxx-w.minx+.02,.08,w.maxz-w.minz+.02,YL,pkG); }
  for(const [x0,x1,z0,z1] of [[G.A[0],G.A[1],rz1,rz1+.3],[G.B[0],G.B[1],rz1,rz1+.3],[G.B[0],G.B[1],rz0-.3,rz0]]){ bq(e,(x0+x1)/2,1.65,(z0+z1)/2,x1-x0,3.3,z1-z0,CON,pkB); for(let i=0;i<6;i++) bq(e,x0+(x1-x0)*(i+.5)/6,.6,z0<rz0?z0-.01:z1+.01,(x1-x0)/12,1.2,.02,i%2?'#16171a':YL,pkG); }
  // the floors: bays in rows, a stripe down every aisle, yellow hatching where the ramps come in
  for(let k=0;k<5;k++){ const y=Y[k]+.004; for(const [z0,z1] of G.rows) for(let j=0;j<=G.sn;j++){ const x=G.sx0+j*G.sw; pxlQ(e,x-.06,x+.06,z0+.15,z1-.15,y,LN,pkI); }
    for(const z of G.aisle) for(let x=G.x0+4;x<G.x1-24;x+=6) pxlQ(e,x,x+3,z-.06,z+.06,y,YL,pkI);
  }
  // lights under every deck, over the aisles; poles on the roof
  for(let k=0;k<4;k++){ const yc=3.4*(k+1)-.2-.06; for(const z of G.aisle) for(let x=G.x0+6;x<G.x1-6;x+=7){ if(x>T[0]-1&&z>rz0-1&&z<rz1+1) continue; bq(e,x,yc,z,1.4,.06,.22,LT,pkI); }
    for(const x of [-1496.2,-1397.6]) for(let z=G.z0+6;z<G.z1-4;z+=7) bq(e,x,yc,z,.22,.06,1.4,LT,pkI); }
  for(const x of [-1478.65,-1445.65,-1412.65]) for(const z of [G.mid[0],G.mid[3]]){ rod(e,[x,Y[4],z],[x,Y[4]+6.5,z],.09,'#9aa0a6',pkM,6); bq(e,x,Y[4]+6.6,z,1.6,.18,.4,'#5d6166',pkM); bq(e,x,Y[4]+6.49,z,1.4,.04,.3,LT,pkI); }
  // the gates at the two ways in, a ticket machine at each
  for(const [x,z] of [[G.x0+1.4,G.gw[0]-.5],[G.x0+1.8,G.gw[1]+.5],[G.gs[0]-.5,G.z0+1.4],[G.gs[1]+.5,G.z0+1.8]]){ bq(e,x,.6,z,.4,1.2,.4,'#e8b830',pkG); bq(e,x,1.25,z,.44,.1,.44,'#2a2d33',pkM); }
  for(const [x,z,a] of [[G.x0+2.4,G.gw[0]-.9,0],[G.gs[1]+1.1,G.z0+2.4,Math.PI/2]]){ pxBoxA(e,x,.75,z,.5,1.5,.4,a,'#2a2d33',pkM); pxBoxA(e,x,1.2,z,.4,.25,.05,a,'#7fd0ff',pkI,0,.21); }
  // the signs: the level at each ramp, rentals on the ground floor
  for(let k=0;k<5;k++) pxlSign('lv'+k,T[0]-.02,Y[k]+(k===4?1.6:1.9),(rz0+rz1)/2,3.2,1.6,-Math.PI/2); for(const z of [-1.4,1.4]) rod(e,[T[0]+.05,Y[4],(rz0+rz1)/2+z],[T[0]+.05,Y[4]+.85,(rz0+rz1)/2+z],.05,'#9aa0a6',pkM,5);
  pxlSign('rent',-1440,2.4,G.z0+.4,6,1.13,0,true); pxlSign('rent',G.x0+.3,2.4,-1120,6,1.13,Math.PI/2,true);
  pxSign('park',G.x0-.2,4.8,cz,16,3,-Math.PI/2); pxSign('park',cx,4.8,G.z0-.2,16,3,Math.PI); pxFlush('pxls',PXLSM,PX.g,{nr:true}); }
// the gate arms at the two ways in lift for a car (one shape, four copies)
function pxlArms(){ const b=shp(); bq(b,2.15,0,0,4.3,.1,.08,'#f4f4f2',pkG); for(let i=0;i<6;i++) bq(b,.5+i*.7,0,0,.3,.104,.084,'#c8102e',pkG); bq(b,0,0,0,.2,.2,.2,'#2a2d33',pkM);
  const G=PXLG, m=new THREE.InstancedMesh(sbGeo(b),MULTI,4); for(let i=0;i<4;i++) m.setColorAt(i,PXLWH); m._noHD=true; m.castShadow=true; m.geometry.boundingSphere=new THREE.Sphere(new THREE.Vector3(G.x0,1,G.z0),70);
  PXL.arms={m,a:[[G.x0+1.4,G.gw[0]-.5,-Math.PI/2],[G.x0+1.8,G.gw[1]+.5,Math.PI/2],[G.gs[0]-.5,G.z0+1.4,0],[G.gs[1]+.5,G.z0+1.8,Math.PI]].map(([x,z,h])=>({x,z,h,o:0,w:-1}))}; PX.near.add(m); pxlArmsTick(0,true); }
const PXLE=new THREE.Euler(0,0,0,'YXZ'), PXLM4=new THREE.Matrix4(), PXLQ4=new THREE.Quaternion(), PXLV3=new THREE.Vector3(), PXLS3=new THREE.Vector3(1,1,1);
function pxlArmsTick(dt,force){ const A=PXL.arms; if(!A) return; let ch=force; const pp=playerPos(), car=P.mode==='car'&&P.car&&!P.car.s.custom;
  for(const q of A.a){ let want=0; if(car&&hyp(pp.x-q.x,pp.z-q.z)<11) want=1; for(const v of vehicles) if(v.driver&&!v.isPlayer&&Math.abs(v.pos.x-q.x)<10&&Math.abs(v.pos.z-q.z)<10){ want=1; break; } const o=q.o+clamp(want-q.o,-dt*1.2,dt*1.2);
    if(o!==q.o||force){ q.o=o; ch=true; PXLE.set(0,q.h,o*1.35); PXLQ4.setFromEuler(PXLE); PXLM4.compose(PXLV3.set(q.x,1.15,q.z),PXLQ4,PXLS3); A.m.setMatrixAt(A.a.indexOf(q),PXLM4); } }
  if(ch) A.m.instanceMatrix.needsUpdate=true; }

// ================= parked cars =================
// Hundreds of them (the lot, the garage, the staff lot, the curb, the ground crew's), drawn as a few shared shapes cut from the very pieces
// the real cars are made of. The ones near you on your floor are real cars, hidden behind their drawn copy: walk up and take one, bump it,
// shoot it, and from then on it's the real car you see.
const PXLP={s:[],kit:{},kq:[],hd:false,mo:null,im:null,t:0,ct:0,cam:new THREE.Vector3(1e9,0,0),dirty:true,types:['sedan','hatch','suv','pickup','van'],w:[34,22,24,10,10],pm:new THREE.MeshLambertMaterial({color:'#ffffff'})};
PXLP.pm.userData.surf='paint';
function pxlType(R){ let r=R()*100; for(let i=0;i<5;i++){ r-=PXLP.w[i]; if(r<0) return PXLP.types[i]; } return 'sedan'; }
// one geometry from many pieces, each with its own place (and only some of its triangles, for the windows)
function pxlMerge(P){ const A={}; for(const [g] of P) for(const n in g.attributes){ if(n==='skinIndex'||n==='skinWeight'||A[n]) continue; const a=g.attributes[n]; A[n]={s:a.itemSize,T:a.array.constructor,nm:a.normalized}; }
  let nv=0, ni=0; for(const [g,,R] of P){ nv+=g.attributes.position.count; ni+=R?R.reduce((s,r)=>s+r[1],0):(g.index?g.index.count:g.attributes.position.count); }
  const out={}; for(const k in A) out[k]=new A[k].T(nv*A[k].s); const I=new Uint32Array(ni), V=new THREE.Vector3(), NM=new THREE.Matrix3(); let v0=0, i0=0;
  for(const [g,M,R] of P){ const n=g.attributes.position.count; NM.getNormalMatrix(M);
    for(const k in A){ const a=g.attributes[k], o=out[k], s=A[k].s; if(!a){ o.fill(k==='color'?(A[k].nm?255:1):0,v0*s,(v0+n)*s); continue; }
      if(k==='position'||k==='normal'){ for(let j=0;j<n;j++){ V.fromBufferAttribute(a,j); if(k==='position') V.applyMatrix4(M); else V.applyMatrix3(NM).normalize(); o[(v0+j)*3]=V.x; o[(v0+j)*3+1]=V.y; o[(v0+j)*3+2]=V.z; } }
      else o.set(a.array.subarray(0,n*s),v0*s); }
    const ix=g.index?g.index.array:null; for(const [st,c] of R||[[0,ix?ix.length:n]]) for(let j=st;j<st+c;j++) I[i0++]=v0+(ix?ix[j]:j); v0+=n; }
  const G=new THREE.BufferGeometry(); for(const k in A) G.setAttribute(k,new THREE.BufferAttribute(out[k],A[k].s,A[k].nm)); G.setIndex(new THREE.BufferAttribute(I,1)); return G; }
// a car's shape as three pieces: the paint, the glass, everything else (tyres, trim, lights)
function pxlKit(t,full){ const m=carMesh(t,'#ffffff','parked'); if(MODELS.on&&!m.hdOn) rideMode(m,true); if(MODELS.on&&full) rideLod(m,false,0); m.g.updateMatrixWorld(true); const B={p:[],g:[],m:[]};
  m.g.traverse(o=>{ if(!o.isMesh||!(o.layers.mask&1)) return; for(let q=o;q&&q!==m.g;q=q.parent) if(!q.visible) return; const M=o.matrixWorld, mt=o.material;
    if(Array.isArray(mt)){ const R=[]; for(const gp of o.geometry.groups) if(mt[gp.materialIndex]===GLASSW) R.push([gp.start,gp.count]); if(R.length) B.g.push([o.geometry,M,R]); }
    else if(mt===m.body) B.p.push([o.geometry,M,null]); else if(mt===MULTI) B.m.push([o.geometry,M,null]); else if(mt===GLASSW) B.g.push([o.geometry,M,null]); });
  m.body.dispose(); return {p:B.p.length?pxlMerge(B.p):null,g:B.g.length?pxlMerge(B.g):null,m:B.m.length?pxlMerge(B.m):null}; }
// the far-off car: the same plain box car the airport had before
function pxlBoxCar(){ const b=shp(); bx(b,0,.62,0,1.8,.7,4.4,'#ffffff',pkG,.12); bx(b,0,1.18,-.25,1.56,.5,2.3,'#ffffff',pkG,.12); bq(b,0,1.2,-.25,1.6,.38,2.1,'#1c2128',pkS); for(const s of [-1,1]) for(const z of [1.35,-1.35]) loft(b,[{x:s*.82,y:.34,z,a:.34,b:.34},{x:s*.96,y:.34,z,a:.34,b:.34}],10,{ax:'x',col:'#18191b',kind:pkB}); return sbGeo(b); }
// every bay at the airport (called by the airport as it builds, in place of its old cars)
function pxlCars(){ const S=PXLP.s, R=seedR(91), add=(x,y,z,h,t,c,o)=>{ const s=Object.assign({x,y,z,h,t:t||pxlType(R),c:c||CARC[R()*CARC.length|0],st:'i',v:null,tier:-1,lv:-1,real:0},o||{}); s.i=S.length; S.push(s); return s; };
  for(let z=PXLOT.z0+16;z<PXLOT.z1-8;z+=32) for(let x=PXLOT.x0+7.4;x<=PXLOT.x1-7;x+=2.8) for(const s of [-1,1]) if(R()<.62) add(x,0,z+s*2.85,(s>0?0:Math.PI)+(R()<.2?Math.PI:0));
  const G=PXLG, occ=[.74,.6,.5,.42,.34], RC=['#f2f2f2','#c9ccd1','#2b2f36','#101114','#8c8f94','#f2f2f2'];
  for(let k=0;k<5;k++) for(const [z0,z1,n] of G.rows) for(let j=0;j<G.sn;j++){ const x=G.sx0+(j+.5)*G.sw, rent=k===0&&z1<-1110&&x>-1468; if(R()>(rent?.85:occ[k])) continue; add(x,G.Y[k],(z0+z1)/2,(n?Math.PI:0)+(R()<.25?Math.PI:0),null,rent?RC[R()*RC.length|0]:null,{lv:k}); }
  for(const zc of [-1230,-1204]) for(let x=-1832;x<=-1754;x+=2.8) for(const s of [-1,1]) if(R()<.58) add(x,0,zc+s*2.85,s>0?0:Math.PI); // the staff lot
  for(const x of [-1472,-1465.5,-1459,-1452.5,-1446]) add(x,0,-1171.3,-Math.PI/2,'sedan','#f2c230'); // the taxi rank
  for(const [x,t,c] of [[-1598,'suv',null],[-1589.5,'sedan',null],[-1531,'hatch',null],[-1522.5,'suv','#101114'],[-1418,'van','#f4f4f2']]) add(x,0,-1171.3,-Math.PI/2,t,c);
  [['pickup','#f2c230'],['hatch','#f2c230'],['van','#f4f4f2'],['van','#f07f22'],['suv','#f4f4f2'],['pickup','#f4f4f2'],['van','#2a4a7a'],['hatch','#f4f4f2'],['pickup','#f07f22']].forEach(([t,c],i)=>add(-1708+i*3.2,0,-1257.2,Math.PI,t,c)); // ground crew's cars and vans
  add(-1870,0,-1196,0,'firetruck','#d22b2b',{real:1}); add(-1861.5,0,-1197.5,0,'ambulance','#f4f4f2',{real:1});
  const C=new THREE.Color(); for(const s of S){ PXLE.set(0,s.h,0); PXLQ4.setFromEuler(PXLE); PXLM4.compose(PXLV3.set(s.x,s.y,s.z),PXLQ4,PXLS3); s.m=PXLM4.toArray(new Float32Array(16)); C.set(s.c); s.col=[C.r,C.g,C.b]; }
  PXLP.box=pxlBoxCar(); PXLP.ready=true; pxlCarsBuild();
  // the staff lot: paving, bays and a sign; the ground crew's corner
  pxRect('as',-1840,-1246,-1728,-1188,.028,10,10); pxFlush('as',PXM.as,PX.g); for(const zc of [-1230,-1204]){ for(let x=-1833.4;x<=-1752;x+=2.8) pxDecal('w',x,zc,.15,11.4,0,.04); pxDecal('w',-1793,zc,.15,82,Math.PI/2,.04); }
  for(let i=0;i<=9;i++) pxDecal('y',-1709.6+i*3.2,-1257.2,.15,5.4,0,.03); pxFlush('mk',PXM.mk,PX.g);
  pxlSign('staff',-1792,2.6,-1187,6,1.13,0,true); pxlSign('gse',-1694,2.2,-1250.3,5,.94,Math.PI); pxlSign('taxi',-1459,2.8,-1175,5,.94,Math.PI,true);
  const e2=shp(); rod(e2,[-1792-3.6,0,-1187],[-1792-3.6,3.2,-1187],.06,'#9aa0a6',pkM,6); rod(e2,[-1792+3.6,0,-1187],[-1792+3.6,3.2,-1187],.06,'#9aa0a6',pkM,6); for(const x of [-1461.5,-1456.5]) rod(e2,[x,0,-1175],[x,3.3,-1175],.05,'#9aa0a6',pkM,6); pxMesh(e2,MULTI,PX.g); pxFlush('pxls',PXLSM,PX.g,{nr:true}); }
// the drawn cars: for each kind of car, near (every detail) and middle (lighter) copies of its paint, glass and the rest; far off, the box car
function pxlCarsBuild(){ const P=PXLP, old=P.im; if(old) for(const m of old.all){ m.parent&&m.parent.remove(m); m.dispose&&m.dispose(); }
  const S=P.s, n={}, all=[], bs=new THREE.Sphere(new THREE.Vector3(-1600,6,-1120),300); for(const s of S) n[s.t]=(n[s.t]||0)+1;
  const mk=(g,mat,cnt,col,cs)=>{ const m=new THREE.InstancedMesh(g,mat,Math.max(1,cnt)); if(col||mat===MULTI) for(let i=0;i<m.count;i++) m.setColorAt(i,PXLWH); m.count=0; m._noHD=true; m.castShadow=!!cs; m.receiveShadow=true; m.frustumCulled=true; g.boundingSphere=bs.clone(); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); PX.near.add(m); all.push(m); return m; };
  const im={all,box:mk(P.box,MULTI,S.length,true,true),boxf:mk(P.box,MULTI,S.length,true,false),t:{}}; /* far box cars cast no shadow */
  if(P.hd) for(const t of P.types){ const K=P.kit[t]; if(!K) continue; im.t[t]=[0,1].map(f=>({p:K[f].p&&mk(K[f].p,P.pm,n[t]||1,true,f===0),m:K[f].m&&mk(K[f].m,MULTI,n[t]||1)})); im.t[t].g=K[0].g&&mk(K[0].g,GLASSW,n[t]||1); if(im.t[t].g) im.t[t].g.renderOrder=1; }
  P.im=im; P.dirty=true; for(const s of S) s.tier=-1; }
// which copy each car uses, from where the camera is; rebuilt only when something changed
function pxlCarsDraw(){ const P=PXLP, I=P.im; if(!I) return; const c=camera.position, G=PXLG, inG=c.x>G.x0&&c.x<G.x1&&c.z>G.z0&&c.z<G.z1&&c.y<G.Y[4]+2; let cl=0; if(inG){ for(let k=0;k<5;k++) if(Math.abs(c.y-G.Y[k]-1.8)<Math.abs(c.y-G.Y[cl]-1.8)) cl=k; }
  let ch=P.dirty; P.dirty=false; const lv=Math.min(3,GFX.light|0), nr=[17,10,14,17][lv], md=[58,34,46,58][lv]; /* full detail close by, lighter further, box cars far: nearer on weaker settings */
  for(const s of P.s){ let t=-1; if(!s.real&&(s.st==='i'||s.st==='r')){ t=2; const d=Math.hypot(s.x-c.x,(s.y-c.y)*1.4,s.z-c.z); if(P.hd&&I.t[s.t]){ const far=inG&&s.lv>=0&&s.lv!==cl||!inG&&s.lv>0&&s.lv<4&&d>40; if(!far) t=d<(s.tier===0?nr+3:nr)?0:d<(s.tier<=1?md+6:md)?1:2; } if(t===2&&d>(s.tier===3?104:110)) t=3; } if(t!==s.tier){ s.tier=t; ch=true; } }
  if(!ch) return; const cnt=new Map();
  const put=(m,s,col)=>{ if(!m) return; const k=cnt.get(m)||0; m.instanceMatrix.array.set(s.m,k*16); if(col) m.instanceColor.setXYZ(k,s.col[0],s.col[1],s.col[2]); cnt.set(m,k+1); };
  for(const s of P.s){ if(s.tier<0) continue; if(s.tier>=2) put(s.tier===2?I.box:I.boxf,s,true); else { const T=I.t[s.t], q=T[s.tier]; put(q.p,s,true); put(q.m,s); put(T.g,s); } }
  for(const m of I.all){ m.count=cnt.get(m)||0; m.visible=m.count>0; m.instanceMatrix.needsUpdate=true; if(m.instanceColor) m.instanceColor.needsUpdate=true; } }
// the real cars near you: made as you come close (two at a time), shown once something happens to them, put back when you leave
function pxlCarsTick(dt){ const Q=PXLP; if(!Q.ready) return; Q.ct-=dt; if(Q.ct>0) return; Q.ct=.15;
  const pp=playerPos(), inCar=P.mode==='car'&&!!P.car, py=inCar?(P.car.pos.y||0):(HWY.py||0), R=inCar?36:24; let made=0, live=0;
  for(const s of Q.s){ const v=s.v;
    if(v){ if(v.removed){ s.v=null; s.st=s.st==='r'?'g':'g'; s.gt=time; Q.dirty=true; continue; }
      const moved=Math.abs(v.pos.x-s.x)+Math.abs(v.pos.z-s.z)>.06||Math.abs(angDiff(v.h,s.h))>.02||Math.abs((v.pos.y||0)-s.y)>.25, hurt=v.hp<v.s.hp-.01||v.wrecked||v.isPlayer||v.driver||v.win.some((w,i)=>w!==s.w0[i])||v.tire.some((w,i)=>w!==s.t0[i]);
      if(s.st==='r'&&(moved||hurt)){ s.st='v'; v.mesh.visible=true; Q.dirty=true; }
      const d=hyp(pp.x-s.x,pp.z-s.z);
      if(s.st==='r'){ if(!s.real){ live++; if(d>R+14||Math.abs(s.y-py)>2.6){ removeVehicle(v); s.v=null; s.st='i'; Q.dirty=true; } } }
      else if(s.st==='v'){ if(Math.abs(v.pos.x-s.x)+Math.abs(v.pos.z-s.z)>4||v.isPlayer){ if(!v.isPlayer&&v.role==='parked') v.role='abandoned'; s.v=null; s.st='g'; s.gt=time; Q.dirty=true; } else if(d>240&&!v.wrecked&&!v.exploded){ removeVehicle(v); s.v=null; s.st='i'; Q.dirty=true; } }
      continue; }
    if(s.st==='g'){ if(time-s.gt>120&&hyp(pp.x-s.x,pp.z-s.z)>420){ s.st='i'; Q.dirty=true; } continue; }
    if(s.real){ if(hyp(pp.x-s.x,pp.z-s.z)<140&&made<1){ pxlReal(s,true); made++; } continue; }
    if(made<2&&live<20&&Math.abs(s.y-py)<1.6&&Math.abs(pp.x-s.x)<R&&Math.abs(pp.z-s.z)<R&&hyp(pp.x-s.x,pp.z-s.z)<R){ pxlReal(s,false); made++; live++; } }
  for(const s of Q.s) if(s.real&&s.v&&s.st==='r'&&hyp(pp.x-s.x,pp.z-s.z)>180){ removeVehicle(s.v); s.v=null; s.st='i'; } }
function pxlReal(s,show){ const v=newVehicle(s.t,s.c,'parked',s.x,s.z,s.h); v.pos.y=s.y; v.mesh.rotation.y=s.h; v.mesh.visible=!!show; v.pxl=s; s.v=v; s.st='r'; s.w0=v.win.slice(); s.t0=v.tire.slice(); if(!show) PXLP.dirty=true; }
// the kits are built a piece a frame (after the airport, and again whenever the detail level changes)
function pxlKitsTick(){ const P=PXLP, on=!!MODELS.on; if(P.mo!==on){ P.mo=on; if(P.im) for(const m of P.im.all){ m.parent&&m.parent.remove(m); } for(const t in P.kit) for(const K of P.kit[t]) if(K) for(const g of [K.p,K.g,K.m]) if(g) g.dispose(); P.im=null; P.kit={}; P.kq=on?P.types.flatMap(t=>[[t,0],[t,1]]):[]; if(P.hd||!on){ P.hd=false; if(P.ready) pxlCarsBuild(); } }
  if(!P.kq.length) return; const [t,f]=P.kq.shift(); (P.kit[t]||(P.kit[t]=[]))[f]=pxlKit(t,f===0); if(!P.kq.length){ P.hd=true; if(P.ready) pxlCarsBuild(); } }

// ================= plugging into the airport as it builds =================
{ const st=n=>PXSTG.findIndex(f=>f.name===n), iL=st('lights'), iP=st('pier'), pier0=PXSTG[iP];
  if(iL>=0) PXSTG[iL]=function lights(){ pxlLightsBuild(); pxlArms(); };
  if(iP>=0) PXSTG[iP]=function pier(){ pier0(); pxlInside(); }; }
// the airport's few fixed people (and their bags) stand where the living crowd below now works, sits and queues
pxPeople=function(){};
// and no fixed bags on the carousels: the bags here ride round them and get picked up
function pxlBelt(){}
// the shaders for the new things are built with all the others (no stutter the first time you see them)
function pxlWarm(){ if(PXL.warm) return; const W=PXL.warm=new THREE.Group(), g=new THREE.BoxGeometry(.1,.1,.1); g.setAttribute('color',new THREE.BufferAttribute(new Uint8Array(72),3,true)); W.visible=false; W._noHD=true;
  for(const [mat,col] of [[PXLP.pm,1],[MULTI,1],[GLASSW,0],[PXLLM,1],[PXLAM,0],[PXM.pool,1]]){ const m=new THREE.InstancedMesh(g,mat,1); if(col) m.setColorAt(0,new THREE.Color(1,1,1)); m._noHD=true; m.castShadow=mat===MULTI||mat===PXLP.pm; m.receiveShadow=true; W.add(m); }
  for(const mat of [PXLGM,PXLSM,PXLWM]){ const m=new THREE.Mesh(g,mat); m._noHD=true; W.add(m); } scene.add(W); }
{ const w0=gfxWarm; gfxWarm=function(){ w0(); try{ pxlWarm(); }catch(e){} }; }

// ================= inside: live boards, gate screens, the security line, the arrivals and crew doors =================
// a screen that shows one piece (u0..u1 across, v0..v1 up) of a canvas, seen from both sides
const PXLSQ=new Map();
function pxlScr(B,u0,u1,v0,v1,x,y,z,w,h,a,two,off){ let L=PXLSQ.get(B.m); if(!L) PXLSQ.set(B.m,L=[]); const o=off||.045; for(const s of two?[0,1]:[0]){ const r=a+s*Math.PI, c=Math.cos(r), sn=Math.sin(r); L.push([x+sn*o,y,z+c*o,c,sn,w,h,u0,u1,v0,v1]); } }
// all the screens that show the same picture become one mesh (one draw instead of one each)
function pxlScrFlush(){ for(const [mat,L] of PXLSQ){ const n=L.length, P=new Float32Array(n*12), N=new Float32Array(n*12), U=new Float32Array(n*8), I=[];
    L.forEach(([x,y,z,c,s,w,h,u0,u1,v0,v1],q)=>{ [[-1,1,u0,v1],[1,1,u1,v1],[-1,-1,u0,v0],[1,-1,u1,v0]].forEach(([lx,ly,uu,vv],k)=>{ const X=lx*w/2, o=(q*4+k)*3, t=(q*4+k)*2; P[o]=x+X*c; P[o+1]=y+ly*h/2; P[o+2]=z-X*s; N[o]=s; N[o+2]=c; U[t]=uu; U[t+1]=vv; }); const b=q*4; I.push(b,b+2,b+1,b+2,b+3,b+1); });
    const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.BufferAttribute(P,3)); g.setAttribute('normal',new THREE.BufferAttribute(N,3)); g.setAttribute('uv',new THREE.BufferAttribute(U,2)); g.setIndex(I); g.computeBoundingSphere(); const m=new THREE.Mesh(g,mat); m.matrixAutoUpdate=false; PX.inn.add(m); } PXLSQ.clear(); }
const PXLSN={snake:[[-1223.9,-1509.6,-1496.4],[-1225.3,-1508.4,-1496.4],[-1226.7,-1509.6,-1497.6],[-1228.1,-1508.4,-1496.4]],cap:[[-1509.6,-1223.9,-1226.7],[-1496.4,-1225.3,-1228.1]]};
function pxlInside(){ const b=shp(), Q=PXQ, PM='#c9ced3', DK='#16181b';
  PXLB.dep=pxlCan(512,348); PXLB.arr=pxlCan(512,348); PXLB.gate=pxlCan(1024,256); PXLB.bag=pxlCan(512,128);
  // the two big boards in the hall, now live: on the front over the old picture, and on the back too
  for(const [B,x] of [[PXLB.dep,-1560],[PXLB.arr,-1440]]){ pxlBoardMesh(B,x,7.4,-1220.985,6.4,4.35,0,false); pxlBoardMesh(B,x,7.4,-1221.315,6.4,4.35,Math.PI,false); }
  // past security, at the top of the pier: one more departures board, hung from the ceiling
  bq(b,-1500,4.3,-1252.62,4.5,3.15,.2,DK,pkM); for(const s of [-1,1]) rod(b,[-1500+s*1.8,5.85,-1252.62],[-1500+s*1.8,Q.h-.05,-1252.62],.03,'#9aa0a6',pkC,4); pxlBoardMesh(PXLB.dep,-1500,4.3,-1252.49,4.2,2.86,0,false,PX.inn);
  // a screen under every gate's sign: the airline, the flight, where to and what's happening
  PXST.forEach((s,i)=>{ if(s.h===0&&s.g!=='D26') return; const u0=(i%4)*.25, v1=1-(i/4|0)*.5;
    if(s.g==='D26'){ bq(b,-1500,3.3,-1410,1.75,.92,.06,DK,pkM); rod(b,[-1500,3.76,-1410],[-1500,3.82,-1410],.02,'#9aa0a6',pkC,4); pxlScr(PXLB.gate,u0,u0+.25,v1-.5,v1,-1500,3.3,-1410,1.6,.8,0,true); return; }
    const side=s.h>0?-1:1, wx=side<0?Q.x0:Q.x1, x=wx-side*4, z=s.A.z; bq(b,x,3.35,z,.06,.92,1.75,DK,pkM); rod(b,[x,3.81,z],[x,4.02,z],.02,'#9aa0a6',pkC,4); pxlScr(PXLB.gate,u0,u0+.25,v1-.5,v1,x,3.35,z,1.6,.8,side<0?Math.PI/2:-Math.PI/2,true); });
  // baggage claim: a screen over each carousel, and the hood the bags come up through
  [-1440,-1395].forEach((cx,k)=>{ const ry=pxRoofY(-1205)-.95; bq(b,cx,3.4,-1205,1.95,1.02,.07,DK,pkM); for(const s of [-1,1]) rod(b,[cx+s*.7,3.9,-1205],[cx+s*.7,ry,-1205],.02,'#9aa0a6',pkC,4); pxlScr(PXLB.bag,k*.5,k*.5+.5,0,1,cx,3.4,-1205,1.8,.9,0,true);
    bx(b,cx,.9,-1207.7,1.7,.8,1.3,'#1d1f23',pkB,.06); for(let i=0;i<8;i++) bq(b,cx-.74+i*.212,.72,-1207.04,.2,.4,.02,'#2a2c30',pkB); });
  // the security line: posts and blue belts that wind back and forth
  const post=(x,z)=>turn(b,x,0,z,[[0,.17],[.03,.17],[.05,.035],[.93,.035],[.96,.05],[1.0,.045]],PM,pkC,10);
  const line=(x0,z0,x1,z1)=>{ const L=hyp(x1-x0,z1-z0), n=Math.max(1,Math.ceil(L/2.3)); for(let i=0;i<=n;i++) post(lerp(x0,x1,i/n),lerp(z0,z1,i/n)); const dx=x1-x0, dz=z1-z0; boxR(b,(x0+x1)/2,.9,(z0+z1)/2,Math.abs(dx)>.01?L:.012,.05,Math.abs(dz)>.01?L:.012,.001,'#2f5fb8',pkF); };
  for(const [z,x0,x1] of PXLSN.snake) line(x0,z,x1,z); for(const [x,z0,z1] of PXLSN.cap) line(x,z0,x,z1);
  bx(b,-1510.6,.55,-1229.4,.62,1.1,.95,'#2a2d33',pkM,.03); bq(b,-1510.6,1.12,-1229.4,.7,.04,1.05,PM,RK.steel); bq(b,-1510.45,1.3,-1229.4,.04,.3,.42,DK,pkG); rod(b,[-1495.1,0,-1223.3],[-1495.1,1.4,-1223.3],.03,PM,pkC,6); pxlSign('secq',-1495.1,1.6,-1223.3,1.6,.3,Math.PI/2,true);
  // the officers' screens next to each x-ray, and the bag-check table
  for(const x of PXSL){ bq(b,x-2.55,.74,-1241.6,.52,.04,.95,PM,pkM); for(const dz of [-.4,.4]) bq(b,x-2.55,.37,-1241.6+dz,.04,.74,.04,'#5d6166',pkM); bq(b,x-2.44,1.02,-1241.6,.05,.34,.5,DK,pkG); bq(b,x-2.47,1.02,-1241.6,.012,.28,.42,'#7fb6ff',pkI); }
  bq(b,-1482.2,.45,-1244.8,1.0,.9,1.4,'#d8d6d0',pkG); bq(b,-1482.2,.91,-1244.8,1.04,.03,1.44,PM,RK.steel);
  // the arrivals door (and the corridor behind it, out on the apron) and the crew door
  bq(b,-1455,2.15,-1254.1,14,4.3,8,'#c3c7cc',pkM); bq(b,-1455,4.35,-1254.1,14.4,.2,8.4,'#9aa0a6',pkM); for(const s of [-1,1]) bq(b,-1455+s*.66,1.25,-1249.86,1.3,2.5,.06,'#8a9298',pkS); bq(b,-1455,2.62,-1249.86,2.9,.24,.1,'#5d6166',pkM);
  for(const s of [-1,1]) bq(b,-1455+s*1.42,1.3,-1249.86,.16,2.6,.12,'#5d6166',pkM); pxlSign('arr',-1455,3.25,-1249.78,3.8,.71,0); addCollider(-1462,-1448,-1258.2,-1250.05,4.4);
  bq(b,-1475,1.25,-1244.5,.1,2.5,1.5,'#5d6166',pkM); bq(b,-1475,2.6,-1244.5,.14,.2,1.7,'#3a3d42',pkM); pxlSign('crew',-1475,3.05,-1244.5,2.8,.53,Math.PI/2,true);
  pxMesh(b,MULTI,PX.inn,false,true); pxFlush('pxls',PXLSM,PX.inn,{nr:true});
  // the arch lights that go red when something beeps
  const ag=new THREE.BoxGeometry(.9,.05,.02), im=new THREE.InstancedMesh(ag,PXLAM,6); im._noHD=true; im.frustumCulled=false; PXLW.alarm=im;
  pxlAlarm(); PX.inn.add(im); pxlScrFlush(); pxlBoards(); }
function pxlAlarm(){ const im=PXLW.alarm; if(!im) return; PXSL.forEach((x,i)=>{ const on=PXLW.lanes[i]&&PXLW.lanes[i].al>0; for(const s of [0,1]){ PXLM4.makeScale(on?1:1e-4,1,1); PXLM4.setPosition(x,2.12,s?-1240.27:-1239.72); im.setMatrixAt(i*2+s,PXLM4); } }); im.instanceMatrix.needsUpdate=true; }

// ================= the people =================
// One pool of people, made the first time you come near. Each plays a part: in from the curb, check in, the security line, a gate, board the
// plane; or off a plane, the carousel, out to the taxis. Staff keep to their posts. Nobody appears or vanishes where you can see it.
const PXLW={on:false,a:[],q:-1,t:0,vis:false,fr:new THREE.Frustum(),fm:new THREE.Matrix4(),L:null,G:[],desks:[],lanes:[],belts:[],lay:[],parked:[],dO:[0,0,0],
  ann:{q:[],cd:18,k:{}},fill:0,next:0,snake:null,isl:[],cafe:null,pod:null,chk:null,wand:[],crew:{t:20,on:0},D:null,NX:null,ride:new Set(),alarm:null,lc:new THREE.Color()};
const PXLN=[], PXLNK={};
const pxlNode=(k,x,z)=>{ PXLNK[k]=PXLN.length; PXLN.push({k,x,z,e:[]}); };
function pxlEdge(...ks){ for(let i=1;i<ks.length;i++){ const a=PXLNK[ks[i-1]], b=PXLNK[ks[i]], A=PXLN[a], B=PXLN[b], d=hyp(A.x-B.x,A.z-B.z); A.e.push([b,d]); B.e.push([a,d]); } }
function pxlOne(a,b,k){ const i=PXLNK[a], j=PXLNK[b], A=PXLN[i], B=PXLN[j]; A.e.push([j,hyp(A.x-B.x,A.z-B.z)*k]); PXLW.ride.add(i*1000+j); } // one way only (a moving walkway)
// the walkable map: the curb, the hall, the pier. Every line between two points is clear of desks, columns and seats.
function pxlGraph(){ const N=pxlNode, E=pxlEdge, row=(p,xs,z)=>{ xs.forEach((x,i)=>N(p+i,x,z)); E(...xs.map((x,i)=>p+i)); return x=>p+xs.reduce((b,v,i)=>Math.abs(v-x)<Math.abs(xs[b]-x)?i:b,0); };
  const oK=row('o',[-1650,-1620,-1580,-1540,-1500,-1460,-1420,-1380,-1350],-1177);
  const cK=row('c',[-1636.3,-1629.7,-1620,-1610.8,-1604.2,-1594,-1580,-1575.8,-1569.2,-1560,-1535,-1520,-1500,-1493.4,-1480,-1460,-1440,-1420,-1395,-1380,-1366],-1192.5);
  const mK=row('m',[-1560,-1535,-1515,-1500,-1485,-1460,-1440,-1420,-1395,-1380,-1368.6],-1214);
  N('mA',-1620,-1214); N('mB',-1594,-1214); E(cK(-1620),'mA'); E(cK(-1594),'mB'); for(const x of [-1560,-1535,-1500,-1460,-1420,-1380]) E(cK(x),mK(x));
  PXDOOR.forEach((x,i)=>{ N('d'+i,x,-1186); E(oK(x),'d'+i,cK(x)); });
  PXCI.forEach((x,i)=>{ N('fW'+i,x-3.3,-1200); N('fE'+i,x+3.3,-1200); E(cK(x-3.3),'fW'+i,'fE'+i,cK(x+3.3)); }); E('fE2',mK(-1560));
  const C=PX.cafe; N('cf',C.x-3.5,C.z+11.5); N('ce',C.x+9.5,C.z+9); N('cw',C.x-9.5,C.z); N('cw2',C.x-10,C.z-9); N('cs',C.x-2.5,C.z-10);
  E(mK(-1460),'cf','ce',mK(-1440)); E('cf',mK(-1440)); E(mK(-1460),'cw','cw2','cs'); N('ad',-1455,-1247.3); E('ad','cw2');
  N('df',-1414,-1234.2); N('dw',-1418.8,-1236.5); N('ds',-1418.8,-1246.3); E(mK(-1420),'df','dw','ds'); N('nw',-1390,-1234.5); N('ns',-1390,-1245.5); E('df','nw',mK(-1380)); E('nw','ns');
  N('se',-1494.6,-1223); E(mK(-1500),'se',mK(-1485));
  // airside: the top of the pier, both corridors, the walkways, the gate at the end
  N('a0',-1512.8,-1251); N('a1',-1500,-1251); N('a2',-1487.2,-1251); E('a0','a1','a2'); N('cd',-1476.4,-1244.5); E('cd','a2');
  N('pw0',-1512.8,-1262); N('pe0',-1487.2,-1262); E('a0','pw0'); E('a2','pe0');
  N('ww',-1503.8,-1266); N('wwS',-1503.8,-1401.4); N('weS',-1496.2,-1401.4); N('we',-1496.2,-1266); E('a1','ww'); E('a1','we'); pxlOne('ww','wwS',.35); pxlOne('weS','we',.35);
  N('ds26',-1500,-1408.6); E('wwS','ds26','weS');
  const W=[], Ea=[]; for(const g of PXLW.G) if(g.side) (g.side<0?W:Ea).push(g); W.sort((a,b)=>b.gz-a.gz); Ea.sort((a,b)=>b.gz-a.gz);
  for(const [L,x,k] of [[W,-1512.8,'w'],[Ea,-1487.2,'e']]){ const ch=['p'+k+'0']; for(const g of L){ N('g'+g.s.g,x,g.gz); ch.push('g'+g.s.g); g.nd='g'+g.s.g; }
    const sx=k==='w'?-1:1; N('p'+k+'S',-1500+sx*12.6,-1398.6); N('p'+k+'S2',-1500+sx*10,-1400.5); N('p'+k+'S3',-1500+sx*10,-1408.6); ch.push('p'+k+'S','p'+k+'S2','p'+k+'S3','ds26'); E(...ch); }
  for(const g of PXLW.G) if(!g.side) g.nd='ds26';
  // shortest ways between every two points, worked out once
  const n=PXLN.length, D=new Float32Array(n*n).fill(1e9), NX=new Int16Array(n*n).fill(-1);
  for(let i=0;i<n;i++){ D[i*n+i]=0; NX[i*n+i]=i; for(const [j,d] of PXLN[i].e) if(d<D[i*n+j]){ D[i*n+j]=d; NX[i*n+j]=j; } }
  for(let k=0;k<n;k++) for(let i=0;i<n;i++){ const ik=D[i*n+k]; if(ik>=1e9) continue; for(let j=0;j<n;j++){ const v=ik+D[k*n+j]; if(v<D[i*n+j]){ D[i*n+j]=v; NX[i*n+j]=NX[i*n+k]; } } }
  PXLW.D=D; PXLW.NX=NX; PXLW.oK=oK; PXLW.cK=cK; PXLW.mK=mK; }
function pxlNear(x,z,zone){ let b=-1,bd=1e9; PXLN.forEach((n,i)=>{ if(zone&&pxlZone(n.x,n.z)!==zone) return; const d=hyp(n.x-x,n.z-z); if(d<bd){ bd=d; b=i; } }); return b; }
const pxlZone=(x,z)=>z>-1180.5?'out':(z<-1240.2&&x>PXQ.x0&&x<PXQ.x1)||z<-1250?'air':'hall';
// a walk: from where A is (by its last point on the map) to point k, then any extra steps, then done(A)
function pxlTo(A,k,extra,done,sp){ const W=PXLW, n=PXLN.length, j=typeof k==='number'?k:PXLNK[k]; let i=A.nd>=0?A.nd:pxlNear(A.x,A.z,pxlZone(A.x,A.z)); const P=[];
  if(i>=0&&j>=0&&W.NX[i*n+j]>=0){ let c=i; P.push([PXLN[c].x,PXLN[c].z,0,0]); let g=0; while(c!==j&&g++<80){ const nx=W.NX[c*n+j]; P.push([PXLN[nx].x,PXLN[nx].z,0,W.ride.has(c*1000+nx)?1:0]); c=nx; } A.nd=j; }
  for(const e of extra||[]) P.push([e[0],e[1],e[2]||0,0]); pxlGo(A,P,done,sp); }
function pxlGo(A,P,done,sp){ A.path=P; A.pi=0; A.st='go'; A.nx=done||null; A.sp=sp||A.ws; A.sy=A.y; A.sl=-1; }
function pxlWait(A,t,done,face){ A.st='wait'; A.w=t; A.nx=done; if(face!==undefined) A.fh=face; }

// queues: points every .75 m from the front back to where you join
function pxlQue(pts,face,max){ const P=[[pts[0][0],pts[0][1]]]; let need=.75; for(let i=1;i<pts.length;i++){ let [x0,z0]=pts[i-1]; const [x1,z1]=pts[i]; let L=hyp(x1-x0,z1-z0); while(L>=need){ x0+=(x1-x0)*need/L; z0+=(z1-z0)*need/L; L-=need; P.push([x0,z0]); need=.75; } need-=L; }
  return {P,who:[],face,max:max||99}; }
function pxlSlot(Q,k){ const P=Q.P, n=P.length; if(k<n) return P[k]; const a=P[n-1], b=P[n-2]||[a[0],a[1]+1]; return [a[0]+(a[0]-b[0])*(k-n+1),a[1]+(a[1]-b[1])*(k-n+1)]; }
function pxlJoin(A,Q,done){ Q.who.push(A); A.q=Q; A.qi=Q.who.length-1; let bk=A.qi, bd=1e9; for(let k=A.qi;k<=Math.max(Q.P.length-1,A.qi);k++){ const [x,z]=pxlSlot(Q,k), d=hyp(x-A.x,z-A.z); if(d<bd){ bd=d; bk=k; } } A.qk=bk; A.st='q'; A.qd=done; A.qr=0; }
function pxlPop(Q){ const A=Q.who.shift(); for(const o of Q.who) o.qi--; A.q=null; return A; }
const pxlHead=Q=>{ const A=Q.who[0]; return A&&A.qk===0&&A.qr?A:null; };
function pxlQEntry(Q){ const k=Math.min(Q.P.length-1,Q.who.length+(Q===PXLW.snake?99:0)); return pxlSlot(Q,k); }

// ---------- the parts people play ----------
const pxlR=Math.random, pxlPick=a=>a[Math.random()*a.length|0];
function pxlFree(A){ pxlLeaveAll(A); A.st='off'; A.lug=''; A.duf=0; A.hide=0; A.dn=0; A.p.state=''; A.p.g.visible=false; A.p.g.rotation.x=0; A.pose=''; A.cof=0; if(A.p.an&&A.p.an.prop) A.p.an.prop.visible=false; }
function pxlLeaveAll(A){ if(A.q){ const Q=A.q, i=Q.who.indexOf(A); if(i>=0){ Q.who.splice(i,1); for(let k=i;k<Q.who.length;k++) Q.who[k].qi--; } A.q=null; }
  if(A.seat){ A.seat.who=null; A.seat=null; } if(A.desk){ A.desk.who=null; A.desk=null; } A.sit=0;
  for(const L of PXLW.lanes){ if(L.ld===A) L.ld=null; if(L.arch===A) L.arch=null; } if(PXLW.pod===A) PXLW.pod=null; if(PXLW.chk===A) PXLW.chk=null; if(PXLW.cafe&&PXLW.cafe.srv===A) PXLW.cafe.srv=null;
  for(const L of PXLW.lanes) L.tr=L.tr.filter(t=>t.own!==A); for(const B of PXLW.belts) for(const g of B.bags) if(g.own===A) g.own=null; }
// someone new: what they wear, what they carry
function pxlDress(A){ A.lc=pxlPick(['#1d1f24','#2a4a7a','#7a2a2a','#3e5c3a','#c9ced3','#e8b830','#5a3a22','#8a8f96','#c8102e','#3fb5a3','#e9e6df','#6c7ae0']); A.lcC=new THREE.Color(A.lc); A.hand=pxlR()<.75?1:-1; }
function pxlLuggage(A,dep){ const r=pxlR(); A.lug=dep?(r<.5?'suit':r<.62?'cart':r<.85?'cabin':''):(r<.7?'':'cabin'); A.duf=pxlR()<.25?1:0; A.cb=A.lug==='cart'?2:0; A.cbc=[pxlPick(['#1d1f24','#2a4a7a','#7a2a2a','#c9ced3']),pxlPick(['#3e5c3a','#5a3a22','#1d1f24','#e8b830'])].map(c=>new THREE.Color(c)); }

// the curb -> in through the doors
function pxlSpawnCurb(A){ for(let t=0;t<8;t++){ const x=-1630+pxlR()*260; if(pxlSeen(x,-1176.8)) continue; A.x=x; A.z=-1176.8; A.y=0; A.h=Math.PI; A.nd=PXLNK[PXLW.oK(x)]; pxlLuggage(A,true);
    const d=PXDOOR.reduce((b,v)=>Math.abs(v-x)<Math.abs(b-x)?v:b), i=PXDOOR.indexOf(d); pxlTo(A,'d'+i,[],pxlIn); return true; } return false; }
function pxlIn(A){ if(A.lug==='suit'||A.lug==='cart') return pxlToCk(A); const r=pxlR(); if(r<.2) return pxlToCafe(A); if(r<.32) return pxlToShop(A); pxlToSec(A); }
// check-in: the line at an island, a desk, the bag on the scale and off down the belt
function pxlToCk(A){ const W=PXLW; let I=null; for(const isl of W.isl) if(isl.open&&(!I||isl.Q.who.length<I.Q.who.length)) I=isl; if(!I||I.Q.who.length>=I.Q.max) return pxlToSec(A);
  const e=pxlQEntry(I.Q); pxlTo(A,W.cK(I.x+3.3),[[I.x+3.3,-1194.3],e],A=>pxlJoin(A,I.Q,pxlDesk)); A.isl=I; }
function pxlDesk(A,d){ const I=A.isl, s=d.s; A.desk=d; d.who=A; pxlGo(A,[[I.x+2.6,-1197.6,0],[I.x+s*3.3,-1199.8,0],[I.x+s*3.3,d.z+.3,0],[d.x,d.z,0]],A=>{ A.fh=-s*Math.PI/2; A.st='ck'; A.w=7+pxlR()*4; A.ck=0; }); A.nd=PXLNK[(s>0?'fE':'fW')+I.i]; }
// security: the long line, the podium, a lane, the tray, the arch, your things back
function pxlToSec(A){ const W=PXLW; pxlTo(A,'se',[[-1495.6,-1224.6]],A=>pxlJoin(A,W.snake,pxlPod)); }
function pxlPod(A){ PXLW.pod=A; pxlGo(A,[[-1509.1,-1228.7,0],[-1509.85,-1229.4,0]],A=>pxlWait(A,1.4+pxlR(),A=>{ PXLW.pod=null; let L=null, bs=1e9; for(const l of PXLW.lanes){ if(!l.open) continue; const sc=l.Q.who.length+(l.ld?1:0)+l.tr.filter(t=>t.st===0).length*.5+pxlR()*.6; if(sc<bs){ bs=sc; L=l; } } const e=pxlQEntry(L.Q);
    pxlGo(A,[[-1510.2,-1230.6,0],[e[0],-1230.6,0],e.concat(0)],A=>pxlJoin(A,L.Q,pxlLoad)); A.ln=L; },-Math.PI/2)); }
function pxlLoad(A){ const L=A.ln; L.ld=A; A.pose='load'; pxlWait(A,2+pxlR()*1.5,A=>{ L.tr.push({z:-1236,own:A,st:0,c:A.lug&&A.lug!=='cart'?A.lcC:null}); A.hide=1; A.pose=''; L.ld=null; pxlGo(A,[[L.x-.3,-1237.6,0]],pxlArch); },-Math.PI/2); }
function pxlArch(A){ const L=A.ln; if(L.arch){ A.st='hold'; A.hf=pxlArch; A.fh=Math.PI; return; } L.arch=A; pxlGo(A,[[L.x,-1238.4,0],[L.x,-1242.2,0]],A=>{ L.arch=null; if(pxlR()<.09){ L.al=3; A.pose='arms'; pxlGo(A,[[L.x+.45,-1243.1,0]],A=>pxlWait(A,3,A=>{ A.pose=''; pxlPick2(A); },Math.PI/2)); L.wand=3.2; } else { L.ok=.8; pxlPick2(A); } },1.0); }
function pxlPick2(A){ const L=A.ln; pxlGo(A,[[L.x-.6,-1246.9,0]],A=>{ A.st='pick'; A.fh=-Math.PI/2; }); }
function pxlAir(A){ const L=A.ln; A.ln=null; A.nd=PXLNK[['a0','a1','a2'][L?L.i:1]]; if(pxlR()<.07&&!PXLW.chk&&PXLW.a.some(B=>B.job&&B.job.job==='bagchk')){ PXLW.chk=A; const x=L?L.x-.6:-1490; A.hide=1; pxlGo(A,[[x,-1249.3,0],[-1483.5,-1249.3,0],[-1483.5,-1244.8,0]],A=>{ PXLW.lay.push({x:-1482.2,y:.93,z:-1244.8,h:Math.PI/2,c:A.lcC,t:-1e9,ix:-1482.2,own:A}); pxlWait(A,5,A=>{ PXLW.chk=null; PXLW.lay=PXLW.lay.filter(b=>b.own!==A); A.hide=0; A.nd=PXLNK.a2; pxlToGate(A); },Math.PI/2); }); return; } pxlToGate(A); }
// the gates: sit and wait, line up when it's boarding, up the stairs and onto the plane
function pxlGateW(g){ const s=g.st; let w=s==='BOARDING'||s==='GATE OPEN'?3:s==='FINAL CALL'?1:s==='CANCELLED'?.2:2; const free=g.seats.filter(q=>!q.who).length; return w*(free/g.seats.length+.05); }
function pxlToGate(A){ const G=PXLW.G.filter(g=>g.seats.length); let sum=0; for(const g of G) sum+=pxlGateW(g); let r=pxlR()*sum, g=G[0]; for(const q of G){ r-=pxlGateW(q); if(r<=0){ g=q; break; } } A.gate=g; pxlTo(A,g.nd,[],pxlAtGate); }
function pxlAtGate(A){ const g=A.gate; if(g.board) return pxlToBoard(A); const S=g.seats.filter(q=>!q.who); if(!S.length) return pxlToBoard(A); const s=pxlPick(S); pxlToSeat(A,s,A=>{ A.st='sit'; A.w=2+pxlR()*8; }); }
function pxlToSeat(A,s,done){ s.who=A; A.seat=s; pxlGo(A,s.ap.map(p=>[p[0],p[1],0]).concat([[s.x,s.z,0]]),A=>{ A.sit=1; A.fh=s.h; A.h=s.h; done(A); }); }
function pxlStand(A,done){ const s=A.seat; A.sit=0; if(s){ s.who=null; A.seat=null; pxlGo(A,s.ap.slice().reverse().map(p=>[p[0],p[1],0]),done); } else done(A); }
function pxlToBoard(A){ const g=A.gate, e=pxlQEntry(g.Q); pxlGo(A,[[e[0],e[1],0]],A=>pxlJoin(A,g.Q,pxlBoard)); }
function pxlBoard(A){ const g=A.gate; g.scan=A; pxlWait(A,1.1+pxlR()*.6,A=>pxlGo(A,g.up.map(p=>p.slice()),pxlFree),g.qf); }
// café, shops, food: a few minutes off your feet
function pxlToCafe(A){ const C=PXLW.cafe; if(C.Q.who.length>=C.Q.max) return pxlToSec(A); const e=pxlQEntry(C.Q); pxlTo(A,'cf',[e],A=>pxlJoin(A,C.Q,A=>{ C.srv=A; pxlWait(A,4+pxlR()*3,A=>{ C.srv=null; A.cof=1; pxlAfterCafe(A); },Math.PI); })); }
function pxlAfterCafe(A){ const free=PXLW.cafe.seats.filter(s=>!s.who); if(free.length&&pxlR()<.6){ const s=pxlPick(free); pxlTo(A,s.nd,[],A=>pxlToSeat(A,s,A=>{ A.st='rest'; A.w=12+pxlR()*20; A.then=A=>pxlStand(A,A=>{ A.cof=0; A.nd=PXLNK[s.nd]; pxlToSec(A); }); })); } else pxlToSec(A); }
function pxlToShop(A){ const r=pxlR(); if(r<.55){ const x=pxlPick([-1416,-1410,-1404,-1398]); pxlTo(A,'ds',[[x,-1246.3]],A=>pxlWait(A,5+pxlR()*6,A=>{ if(pxlR()<.5) pxlTo(A,'df',[[-1399,-1235],[-1396.5,-1236.4]],A=>pxlWait(A,3,A=>{ A.nd=PXLNK.df; pxlToSec(A); },Math.PI)); else pxlToSec(A); },Math.PI)); }
  else if(r<.8){ const x=-1385+(pxlR()*3|0)*1.25; pxlTo(A,'ns',[[x,-1246.6]],A=>pxlWait(A,4+pxlR()*5,pxlToSec,Math.PI)); }
  else { const z=pxlPick([-1232,-1227,-1222,-1217]); pxlTo(A,PXLW.mK(-1368.6),[[-1368.6,z],[-1367.3,z]],A=>pxlWait(A,5+pxlR()*3,A=>{ const free=PXLW.food.filter(s=>!s.who); if(free.length) pxlToSeat(A,pxlPick(free),A=>{ A.st='rest'; A.w=14+pxlR()*16; A.then=A=>pxlStand(A,pxlToSec); }); else pxlToSec(A); },Math.PI/2)); } }
// arrivals: out through their door, wait at the carousel for the bag, out to the curb
function pxlSpawnArr(A){ if(pxlSeen(-1455,-1246)&&hyp(camera.position.x+1455,camera.position.z+1247)<5) return false; A.x=-1455; A.z=-1247.6; A.y=0; A.h=0; A.nd=PXLNK.ad; pxlLuggage(A,false); A.lug=pxlR()<.4?'cabin':''; pxlCarousel(A); return true; }
function pxlCarousel(A){ const W=PXLW; let B=W.belts[W.bk=(W.bk+1)%2]; let S=B.spots.filter(s=>!s.who); if(!S.length){ B=W.belts[W.bk^1]; S=B.spots.filter(s=>!s.who); } if(!S.length) return pxlOut(A);
  const s=pxlPick(S); s.who=A; A.seat=s; A.belt=B; pxlTo(A,s.nd,[[s.x,s.z]],A=>{ A.st='bag'; A.fh=s.h; B.bags.push({t:Math.PI,own:A,c:A.lcC,lp:0}); B.run=40; }); }
function pxlOut(A){ const x=A.x<-1460?-1500:-1420, i=PXDOOR.indexOf(x); A.seat=null; pxlTo(A,'d'+i,[],A=>{ const tx=PXLW.taxis(); if(tx&&pxlR()<.6) pxlTo(A,PXLW.oK(tx.x),[[tx.x+1.6,-1174.0]],pxlFree); else { const e=pxlR()<.5?'o0':'o8'; pxlTo(A,e,[[e==='o0'?-1665:-1335,-1177.2]],A=>{ A.st='gone'; A.fh=Math.PI; }); } }); }
// crews: out of the crew door, down to a gate, straight up the stairs
function pxlCrew(W){ const C=W.a.filter(A=>A.role==='crew'); if(C.some(A=>A.st!=='off')||pxlSeen(-1476.4,-1244.5)&&hyp(camera.position.x+1476,camera.position.z+1244.5)<6) return;
  const G=W.G.filter(g=>g.seats.length&&g.st!=='DEPARTED'&&g.st!=='GATE CLOSED'), g=G.length?pxlPick(G):W.G[0]; if(!g) return;
  C.forEach((A,i)=>{ A.x=-1476.6-(i%2)*.5; A.z=-1244.5+(i-1)*.8; A.y=0; A.h=-Math.PI/2; A.nd=PXLNK.cd; A.lug='cabin'; A.lc='#1d1f24'; A.lcC=new THREE.Color('#1d1f24'); A.duf=0; A.gate=g; A.p.g.visible=false;
    pxlWait(A,i*1.15+.01,A=>pxlTo(A,g.nd,g.cw.map(p=>p.slice()),A=>pxlGo(A,g.up.map(p=>p.slice()),pxlFree))); }); }
// cleaners push their carts from one spot to the next
function pxlClean(A){ const L=A.zone==='air'?['pw0','pe0','a1','gD22','gD23','gD24','gD25','ds26','pwS','peS']:['c2','c7','c11','c15','c19','m1','m5','m9','fE1','fW2','df','cf'];
  const k=pxlPick(L.filter(k=>PXLNK[k]!==undefined)); pxlTo(A,k,[],A=>pxlWait(A,4+pxlR()*8,pxlClean),1.0); }

// ---------- who's where ----------
function pxlSeen(x,z,y){ const c=camera.position, d=hyp(x-c.x,z-c.z); if(d<16) return true; if(d>95) return false; PXLV3.set(x,(y||0)+1,z); PXLW.sph.center.copy(PXLV3); return PXLW.fr.intersectsSphere(PXLW.sph); }
function pxlLvl(){ return GFX.light>=3?2:GFX.light>=2?1:0; }
// the staff and their places for this graphics level
function pxlStaffPlan(q){ const L=[], add=(job,x,z,h,top,pants,look,o)=>L.push(Object.assign({job,x,z,h,top,pants,look},o||{})), W=PXLW, nv='#1b2838';
  W.isl.forEach((I,i)=>{ const A=PXLA[['MA','NS','6J'][i]], ks=q>=2?[[1,14],[1,13],[-1,14]]:q>=1?[[1,14],[-1,14]]:[[1,14]];
    for(const [s,k] of ks){ const z=-1236.8+2.4*k, d={s,z,x:I.x+s*2.85,who:null}; I.desks.push(d); add('desk',I.x+s*1.05,z,s>0?Math.PI/2:-Math.PI/2,A[1],'#1d1f24',{wear:'suit',fem:pxlR()<.6,scarfT:A[2]==='#ffffff'?'#e9e6df':A[2]},{desk:d}); } I.open=true; });
  add('pod',-1511.4,-1229.4,Math.PI/2,nv,nv,{wear:'jacket'});
  W.lanes.forEach((L,i)=>{ L.open=q>=2||(q>=1?i<2:i===1); if(!L.open) return; add('arch',L.x+1.05,-1241.4,-Math.PI/2,nv,nv,{wear:'jacket',fem:pxlR()<.4},{lane:L}); add('xray',L.x-3.1,-1241.6,Math.PI/2,nv,nv,{wear:'jacket',glasses:pxlR()<.5},{lane:L}); if(i===1||q>=2) add('load',L.x-2.3,-1234.6,Math.PI/2,nv,nv,{wear:'jacket'},{lane:L}); });
  if(q>=1) add('bagchk',-1481.3,-1244.8,-Math.PI/2,nv,nv,{wear:'jacket',fem:true});
  const C=PX.cafe; add('bar',C.x,C.z+1.9,0,'#e9e6df','#1d1f24',{wear:'tee',apron:'#3b2416',fem:true},{spots:[[C.x-.5,C.z+1.9,0],[C.x+.5,C.z+1.9,0]]});
  if(q>=1) add('bar',C.x-1.2,C.z-.85,0,'#3b2416','#1d1f24',{wear:'tee',apron:'#3b2416'},{spots:[[C.x-1.2,C.z-.85,0],[C.x+1.2,C.z-.85,0]],via:[C.x,C.z-1.65]});
  add('cook',-1362.6,-1228,-Math.PI/2,'#e9e6df','#1d1f24',{wear:'tee',apron:'#e9e6df'},{spots:[[-1362.6,-1233,Math.PI/2],[-1362.6,-1228,-Math.PI/2],[-1362.6,-1223,Math.PI/2]]});
  if(q>=1) add('cook',-1362.6,-1218,-Math.PI/2,'#c8102e','#1d1f24',{wear:'tee',apron:'#e9e6df'},{spots:[[-1362.6,-1218,Math.PI/2],[-1362.6,-1215,-Math.PI/2]]});
  add('cash',-1396.5,-1238.65,0,'#7a1820','#1d1f24',{wear:'shirt',fem:pxlR()<.5}); add('info',-1545,-1207.05,0,'#1f4e8c','#1d1f24',{wear:'suit',fem:true,scarfT:'#c8102e'});
  W.G.forEach(g=>{ if(!g.seats.length) return; if(q<1&&!['D22','D23','D26'].includes(g.s.g)) return; const A=PXLA[PXLAL[g.s.lv]||'MA']; add('gate',g.ag[0],g.ag[1],g.ag[2],A[1],'#1d1f24',{wear:'suit',fem:pxlR()<.6,scarfT:A[2]==='#ffffff'?'#e9e6df':A[2]},{gate:g}); });
  PXRS.forEach(S=>add('mar',S.x,S.z+30.5,Math.PI,'#2a2c30','#2a2c30',{wear:'jacket',vest:true},{stand:S}));
  return L; }
function pxlMakeP(top,pants,look){ const p=makePerson(top,pants,pxlPick(SKINS),look||null); p.staff=!!look; scene.add(p.g); p.g.visible=false; return p; }
// make the pool and fill it (only once, a few at a time, the first time you come near)
function pxlInit(){ const W=PXLW, Q=PXQ; if(W.ready) return; W.ready=1; W.sph=new THREE.Sphere(new THREE.Vector3(),1.6); W.bk=0;
  // the gates that people use: their seats, line and stairs
  PXST.forEach((s,i)=>{ const g={s,i,st:'',board:false,seats:[],side:0,gz:0}; W.G.push(g); if(s.h===0&&s.g!=='D26') return; const y=s.y;
    if(s.g==='D26'){ const sx=s.A.x; g.gz=-1408; g.Q=pxlQue([[sx,-1416.0],[sx,-1409.4]],Math.PI); g.qf=Math.PI; g.ag=[sx+1.45,-1416.3,-Math.PI/2]; g.up=[[sx,-1416.8,0],[sx,-1419.1,y],[sx,-1419.65,y]]; g.cw=[[sx+.7,-1409],[sx+.7,-1416]];
      for(let r=0;r<3;r++) for(const bx of [-1514,-1506,-1494,-1486]) for(let k=0;k<6;k++){ const rz=-1405+r*2.2, x=bx+1.5-k*.6, ax=bx<-1500?-1510:-1490; g.seats.push({x,z:rz+.08,h:Math.PI,ap:[[ax,-1408.6],[ax,rz-.75],[x,rz-.75]],who:null}); } return; }
    const side=s.h>0?-1:1, wx=side<0?Q.x0:Q.x1, gz=s.A.z; g.side=side; g.gz=gz; g.qf=side<0?-Math.PI/2:Math.PI/2; g.ag=[wx-side*2.55,gz+1.35,-side*Math.PI/2];
    g.Q=pxlQue([[wx-side*3.9,gz],[wx-side*11.4,gz]],g.qf); g.up=[[wx-side*3.2,gz,0],[wx-side*.95,gz,y],[wx-side*.35,gz,y]]; g.cw=[[wx-side*11,gz+.55],[wx-side*3.6,gz+.55]];
    for(let r=0;r<3;r++){ const rx=wx-side*(5.2+r*2.2), fx=rx-side*.75; for(const dz of [-7,-3,3,7]) for(let k=0;k<6;k++){ const z=gz+dz-1.5+k*.6; g.seats.push({x:rx-side*.08,z,h:side<0?-Math.PI/2:Math.PI/2,ap:[[wx-side*12.2,gz],[fx,gz],[fx,z]],who:null}); } } });
  pxlGraph();
  for(const g of W.G) for(const s of g.seats) s.nd=g.nd;
  W.isl=PXCI.map((x,i)=>({i,x,desks:[],open:false,Q:pxlQue([[x+2.4,-1197.3],[x-2.5,-1197.3],[x-2.5,-1195.9],[x+2.6,-1195.9]],0,7)}));
  W.snake=pxlQue([[-1508.6,-1227.4],[-1497.1,-1227.4],[-1497.1,-1226.0],[-1508.9,-1226.0],[-1508.9,-1224.6],[-1495.6,-1224.6]],-Math.PI/2,40);
  W.lanes=PXSL.map((x,i)=>{ const dx=x<-1510?1:-1; return {i,x,open:false,ld:null,arch:null,al:0,ok:0,wand:0,tr:[],Q:pxlQue([[x-.6,-1236],[x-.6,-1232.2],[x-.6+dx*.4,-1231.3],[x-.6+dx*1.2,-1230.6],[x-.6+dx*3.4,-1230.6]],-Math.PI/2,6)}; });
  const C=PX.cafe; W.cafe={srv:null,Q:pxlQue([[C.x,C.z+3.4],[C.x-.75,C.z+3.85],[C.x-2.3,C.z+5.3]],Math.PI,6),seats:[
    {x:C.x,z:C.z+7.3,h:Math.PI,ap:[[C.x,C.z+8.5]],nd:'cf'},{x:C.x+6.5,z:C.z+3.8,h:Math.PI,ap:[[C.x+7.7,C.z+3.8]],nd:'ce'},{x:C.x+6.5,z:C.z+2.2,h:0,ap:[[C.x+7.7,C.z+2.2]],nd:'ce'},
    {x:C.x-6.5,z:C.z+3.8,h:Math.PI,ap:[[C.x-7.7,C.z+3.8]],nd:'cw'},{x:C.x-6.5,z:C.z+2.2,h:0,ap:[[C.x-7.7,C.z+2.2]],nd:'cw'},{x:C.x-6.5,z:C.z-2.7,h:Math.PI,ap:[[C.x-7.7,C.z-2.7]],nd:'cw'},{x:C.x-6.5,z:C.z-4.3,h:0,ap:[[C.x-7.7,C.z-4.3]],nd:'cw'},{x:C.x,z:C.z-7.3,h:0,ap:[[C.x,C.z-8.5]],nd:'cs'}]};
  W.cafe.seats.forEach(s=>s.who=null);
  W.food=[-1236,-1228,-1220,-1212].map(z=>({x:-1371.2,z,h:-Math.PI/2,ap:[[-1369.9,z]],who:null,nd:W.mK(-1368.6)}));
  // the carousels: the belt the bags ride round, and the places people wait
  W.belts=[-1440,-1395].map((cx,k)=>{ const spots=[]; for(let j=0;j<12;j++){ if(j===6) continue; const t=j*Math.PI/6, sx=Math.sin(t), sz=Math.cos(t), x=cx+8.1*Math.sign(sx)*Math.pow(Math.abs(sx),.4), z=-1205+4.5*Math.sign(sz)*Math.pow(Math.abs(sz),.4);
      spots.push({t,x,z,h:Math.atan2(cx-x,-1205-z),who:null,nd:z>-1205?W.cK(cx):W.mK(cx)}); } return {k,cx,bags:[],spots,run:0}; });
  W.taxis=()=>{ const T=PXLP.s.filter(s=>Math.abs(s.z+1171.3)<.2&&s.x>-1475&&s.x<-1440&&s.st!=='g'); return T.length?pxlPick(T):null; };
  // the people
  const q=W.q=pxlLvl(), np=[16,26,40][q], na=[5,7,8][q], nc=[1,1,2][q], ncr=q>=1?3:0, plan=pxlStaffPlan(q); W.make=[];
  for(let i=0;i<np;i++) W.make.push({role:'pax'}); for(let i=0;i<na;i++) W.make.push({role:'arr'}); for(let i=0;i<nc;i++) W.make.push({role:'clean',zone:i%2?'air':'hall'});
  const CR=[['#1d2433','#1d2433',{wear:'suit',tie:'#1d2433',cap:'#1d2433'}],['#1d2433','#1d2433',{wear:'suit',tie:'#1d2433',fem:true}],['#c8102e','#1d1f24',{wear:'suit',fem:true,scarfT:'#e9e6df'}]];
  for(let i=0;i<ncr;i++) W.make.push({role:'crew',dress:CR[i]}); for(const s of plan) W.make.push({role:'staff',s});
  pxlLugInit(); }
function pxlMakeOne(o){ const W=PXLW; let p, A={role:o.role,st:'off',x:0,z:0,y:0,h:0,fh:0,path:null,pi:0,sp:1.3,ws:1.18+pxlR()*.3,nx:null,w:0,nd:-1,lug:'',duf:0,cb:0,hide:0,sit:0,ox:0,oz:0,mv:0,ph:0,ub:0,pose:'',q:null,qi:0,qk:0,qr:0,seat:null,desk:null,dn:0,cof:0,zone:o.zone||''};
  if(o.role==='staff'){ const s=o.s; p=pxlMakeP(s.top,s.pants,s.look); A.job=s; A.x=s.x; A.z=s.z; A.h=A.fh=s.h; A.st='post'; A.ws=.9; A.w=3+pxlR()*6; A.si=0; if(s.desk) s.desk.ag=A; }
  else if(o.role==='crew'){ const [t,pa,lk]=o.dress; p=pxlMakeP(t,pa,lk); A.ws=1.45; }
  else if(o.role==='clean'){ p=pxlMakeP('#3a5a6a','#2a2c30',{wear:'tee',vest:true,fem:pxlR()<.5}); A.lug='clean'; A.ws=.95; }
  else p=pxlMakeP(pxlPick(SHIRTS),pxlPick(PANTS),null);
  p.pxl=A; A.p=p; pxlDress(A); if(A.job&&A.job.job==='mar') pxlWands(A); W.a.push(A); return A; }
// put someone somewhere to start: a seat at a gate, the security line, check-in, the café, the curb or the arrivals door
function pxlSpawn(A,first){ const W=PXLW, ok=(x,z)=>first||!pxlSeen(x,z); A.p.state=''; A.p.g.rotation.x=0; A.y=0; A.ox=A.oz=0; A.hide=0; A.cof=0; A.pose=''; A.nd=-1; A.sit=0;
  if(A.role==='arr') return pxlSpawnArr(A);
  if(A.role==='clean'){ const L=(A.zone==='air'?['a1','pwS','peS','pw0','pe0']:['c2','c12','c19','m1','m9','df']).filter(k=>PXLNK[k]!==undefined&&ok(PXLN[PXLNK[k]].x,PXLN[PXLNK[k]].z)); if(!L.length) return false; const k=pxlPick(L), n=PXLN[PXLNK[k]]; A.x=n.x; A.z=n.z; A.nd=PXLNK[k]; A.lug='clean'; pxlClean(A); return true; }
  const r=pxlR(), W2=first?[.4,.14,.1,.08,.28]:[.38,.12,.08,.05,.37];
  const tryS=[ ()=>{ const G=W.G.filter(g=>g.seats.length); const g=pxlPick(G), S=g.seats.filter(s=>!s.who); if(!S.length) return false; const s=pxlPick(S); if(!ok(s.x,s.z)) return false; pxlLuggage(A,false); if(pxlR()<.5) A.lug='cabin'; A.gate=g; s.who=A; A.seat=s; A.x=s.x; A.z=s.z; A.h=A.fh=s.h; A.sit=1; A.st='sit'; A.w=3+pxlR()*12; A.nd=PXLNK[g.nd]; return true; },
    ()=>{ if(W.snake.who.length>=12) return false; const k=W.snake.who.length, [x,z]=pxlSlot(W.snake,k); if(!ok(x,z)) return false; pxlLuggage(A,false); if(pxlR()<.6) A.lug=pxlR()<.6?'cabin':''; A.x=x; A.z=z; W.snake.who.push(A); A.q=W.snake; A.qi=A.qk=k; A.st='q'; A.qd=pxlPod; A.nd=PXLNK.se; return true; },
    ()=>{ const I=pxlPick(W.isl.filter(I=>I.open)); if(!I||I.Q.who.length>=4) return false; const k=I.Q.who.length, [x,z]=pxlSlot(I.Q,k); if(!ok(x,z)) return false; pxlLuggage(A,true); if(A.lug!=='cart') A.lug='suit'; A.cb=A.lug==='cart'?2:0; A.x=x; A.z=z; A.isl=I; I.Q.who.push(A); A.q=I.Q; A.qi=A.qk=k; A.st='q'; A.qd=pxlDesk; return true; },
    ()=>{ const S=W.cafe.seats.filter(s=>!s.who); if(!S.length) return false; const s=pxlPick(S); if(!ok(s.x,s.z)) return false; pxlLuggage(A,false); s.who=A; A.seat=s; A.x=s.x; A.z=s.z; A.h=A.fh=s.h; A.sit=1; A.cof=1; A.st='rest'; A.w=6+pxlR()*20; A.nd=PXLNK[s.nd]; A.then=A=>pxlStand(A,A=>{ A.cof=0; pxlToSec(A); }); return true; },
    ()=>pxlSpawnCurb(A) ];
  let k=0, x=r; for(;k<4;k++){ if(x<W2[k]) break; x-=W2[k]; } for(let t=0;t<5;t++){ if(tryS[(k+t)%5]()){ A.st=A.st==='off'?'go':A.st; return true; } } return false; }

// ---------- every frame ----------
function pxlTick(dt){ const W=PXLW, cam=camera.position, inT=PX.inT; W.t+=dt;
  W.fm.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse); W.fr.setFromProjectionMatrix(W.fm);
  // make the people a few at a time, then put them in their places
  if(W.make&&W.make.length){ for(let i=0;i<4&&W.make.length;i++){ const A=pxlMakeOne(W.make.shift()); if(A.role==='pax'||A.role==='arr'||A.role==='clean') pxlSpawn(A,!W.on0); } if(!W.make.length){ W.make=null; W.on0=1; } }
  // the gates follow the boards
  W.gt=(W.gt||0)-dt; if(W.gt<=0){ W.gt=.5; const n=pxlNow(); for(const g of W.G){ const f=pxlGateNow(g.i), s=pxlDepStat(f,n); g.st=s[0]; g.board=s[0]==='BOARDING'||s[0]==='FINAL CALL'; g.fl=f; } }
  // the player: a sidestep around you, and panic if you're dangerous
  const pp=playerPos(), foot=P.mode==='foot', wanted=typeof WA!=='undefined'&&WA.stars>=2&&inT; if(wanted&&(W.wt=(W.wt||0)-dt)<=0){ W.wt=3; pxlScare(pp.x,pp.z,40); }
  if(W.refill){ W.refill=0; W.make=null; W.on0=1; for(const A of W.a) if((A.role==='pax'||A.role==='arr'||A.role==='clean')&&A.st==='off') pxlSpawn(A,true); }
  W.next-=dt; if(W.on0&&(W.crew.t-=dt)<=0){ W.crew.t=30+pxlR()*40; pxlCrew(W); }
  for(const A of W.a){ if(A.st==='off'){ if(!W.on0) continue; if((A.role==='pax'||A.role==='arr'||A.role==='clean')&&W.next<=0){ W.next=.35; pxlSpawn(A,false); }
      else if(A.role==='staff'&&(A.w-=dt)<=0){ A.w=2; const s=A.job; if(!pxlSeen(s.x,s.z)){ A.x=s.x; A.z=s.z; A.y=0; A.h=A.fh=s.h; A.st='post'; A.pose=''; A.p.state=''; } } continue; }
    pxlStep(A,dt,pp,foot); }
  pxlServe(dt); pxlBelts(dt); pxlTrays(dt);
  // doors open for people walking through them
  PXDOOR.forEach((x,i)=>{ let want=0; for(const A of W.a) if(A.st!=='off'&&Math.abs(A.x-x)<2.2&&Math.abs(A.z+1180)<3.6){ want=1; break; } W.dO[i]+=(want-W.dO[i])*Math.min(1,dt*5);
    for(const D of PX.doors) if(D.x===x&&W.dO[i]>D.o){ D.o=W.dO[i]; D.m.position.x=D.x+D.s*(1.25+D.o*2.3); } });
  for(const L of W.lanes){ L.al=Math.max(0,L.al-dt); L.ok=Math.max(0,L.ok-dt); L.wand=Math.max(0,L.wand-dt); } if(W.alarm){ const k=W.lanes.map(L=>L.al>0?1:0).join(''); if(k!==W.alK){ W.alK=k; pxlAlarm(); } }
  // what you can see of them
  W.vis=PX.iv; for(const A of W.a) pxlShow(A,dt,cam); pxlLugDraw(); }
function pxlStep(A,dt,pp,foot){ const p=A.p; A.mv=0;
  if(A.st==='down'){ A.dn-=dt; if(A.dn<=0){ if(A.dead){ if(!pxlSeen(A.x,A.z)){ pxlFree(A); A.w=20; } } else { A.p.state=''; A.p.g.rotation.x=0; A.st='cower'; A.w=3; A.pose='head'; } } return; }
  if(A.st==='cower'){ A.w-=dt; if(A.w<=0){ A.pose=''; if(A.role==='staff'){ A.st='post'; A.w=2; } else pxlCalm(A); } return; }
  if(A.st==='gone'){ if(!pxlSeen(A.x,A.z)) pxlFree(A); return; }
  if(A.st==='go'||A.st==='flee'){ const P=A.path, t=P[A.pi]; if(!t){ A.st='idle'; const f=A.nx; A.nx=null; if(f) f(A); return; }
    if(A.sl<0){ A.sl=Math.max(.01,hyp(t[0]-A.x,t[1]-A.z)); A.sy=A.y; }
    let sp=A.st==='flee'?4.3:A.sp; if(t[3]) sp+=1.3; if(foot&&A.st!=='flee'){ const dx=pp.x-A.x, dz=pp.z-A.z, d=hyp(dx,dz); if(d<1.6&&Math.abs((HWY.py||0)-A.y)<1.5){ const fx=Math.sin(A.h), fz=Math.cos(A.h), rx=fz, rz=-fx, sd=dx*rx+dz*rz>0?-1:1; if(dx*fx+dz*fz>0) sp*=clamp((d-.6)/.9,.15,1); A.ox+=(sd*rx*.85-A.ox)*Math.min(1,dt*3); A.oz+=(sd*rz*.85-A.oz)*Math.min(1,dt*3); } }
    const dx=t[0]-A.x, dz=t[1]-A.z, d=hyp(dx,dz), s=sp*dt; if(d<=s+.001){ A.x=t[0]; A.z=t[1]; A.y=t[2]||0; A.pi++; A.sl=-1; } else { A.x+=dx/d*s; A.z+=dz/d*s; A.y=lerp(t[2]||0,A.sy,clamp(d/A.sl,0,1)); A.fh=Math.atan2(dx,dz); }
    A.mv=sp; }
  else if(A.st==='q'){ const Q=A.q, k=A.qk>A.qi?A.qk-1:A.qk, [x,z]=pxlSlot(Q,k), dx=x-A.x, dz=z-A.z, d=hyp(dx,dz), s=1.05*dt;
    if(d<=s+.001){ A.x=x; A.z=z; if(A.qk>A.qi) A.qk--; A.qr=A.qk===0; if(A.qk===0) A.fh=Q.face; else { const [nx,nz]=pxlSlot(Q,A.qk-1); A.fh=Math.atan2(nx-A.x,nz-A.z); } } else { A.x+=dx/d*s; A.z+=dz/d*s; A.fh=Math.atan2(dx,dz); A.mv=1.05; A.qr=0; } }
  else if(A.st==='wait'){ A.w-=dt; if(A.w<=0){ A.st='idle'; const f=A.nx; A.nx=null; if(f) f(A); } }
  else if(A.st==='hold'){ A.w=(A.w||0)-dt; if(A.w<=0){ A.w=.25; A.hf(A); } }
  else if(A.st==='sit'){ A.w-=dt; const g=A.gate; if(g&&g.board&&g.fl&&A.wf===undefined) A.wf=pxlR()<.3?g.fl.k:-1; if(g&&!g.board) A.wf=undefined; if(g&&g.board&&A.w<=0&&A.wf!==g.fl.k){ A.st='idle'; A.wf=undefined; pxlStand(A,pxlToBoard); } else if(A.w<=0) A.w=1+pxlR()*3; }
  else if(A.st==='rest'){ A.w-=dt; if(A.w<=0){ A.st='idle'; A.then(A); } }
  else if(A.st==='ck'){ const d=A.desk, I=A.isl; A.w-=dt; A.ck+=dt; if(A.ck>1.2&&A.lug&&A.lug!=='cabin'&&!A.sb){ A.sb=1; if(A.lug==='cart'){ PXLW.parked.push({x:A.x+d.s*.9,z:A.z+1.15,h:A.h+Math.PI*.5,t:30,cb:0}); A.cb=0; } A.lug=''; PXLW.lay.push({x:I.x+d.s*2.5,y:.27,z:d.z+.9,h:0,c:A.lcC,t:0,ix:I.x}); }
    if(A.w<=0){ A.sb=0; A.desk=null; d.who=null; const r=pxlR(); if(r<.2) pxlToCafe(A); else if(r<.3) pxlToShop(A); else pxlToSec(A); } }
  else if(A.st==='pick'){ const L=A.ln, T=L&&L.tr.find(t=>t.own===A); if(!T||T.st===3){ if(T) L.tr.splice(L.tr.indexOf(T),1); A.hide=0; pxlAir(A); } }
  else if(A.st==='bag'){ const B=A.belt, g=B.bags.find(b=>b.own===A); if(!g){ B.bags.push({t:Math.PI,own:A,c:A.lcC,lp:0}); return; } const s=A.seat; if(Math.abs(angDiff(g.t,s.t))<.09){ B.bags.splice(B.bags.indexOf(g),1); A.lug=A.lug==='cabin'?'suit':pxlR()<.25?'cabin':'suit'; A.duf=A.duf||(pxlR()<.3?1:0); s.who=null; A.seat=null; pxlOut(A); } }
  else if(A.st==='post') pxlPost(A,dt);
  else if(A.st==='idle'){ A.w=(A.w||0)+dt; if(A.w>8){ A.w=0; pxlCalm(A); } }
  // turn towards where you're going (or where you face), and let the sidestep fade
  A.h+=angDiff(A.h,A.fh)*Math.min(1,dt*(A.st==='flee'?12:7)); if(A.ox||A.oz){ A.ox*=Math.max(0,1-dt*1.2); A.oz*=Math.max(0,1-dt*1.2); if(Math.abs(A.ox)<.01) A.ox=0; if(Math.abs(A.oz)<.01) A.oz=0; } }
// back to normal after a scare: landside people leave, airside people go and sit somewhere
function pxlCalm(A){ if(A.role==='staff'){ A.st='post'; return; } if(A.role==='clean') return pxlClean(A); if(A.role==='crew') return pxlFree(A);
  const z=pxlZone(A.x,A.z); A.nd=pxlNear(A.x,A.z,z); A.p.state=''; if(z==='air') return pxlToGate(A); if(z==='out'){ A.st='gone'; return; } pxlOut(A); }
// staff at work
function pxlPost(A,dt){ const s=A.job, W=PXLW; A.pose=''; A.w-=dt;
  if(s.desk) A.pose=s.desk.who&&s.desk.who.st==='ck'?'desk':'';
  else if(s.job==='gate') A.pose=s.gate.scan&&s.gate.scan.st==='wait'&&s.gate.scan.gate===s.gate?'scan':'';
  else if(s.job==='pod') A.pose=W.pod&&W.pod.st==='wait'?'scan':'';
  else if(s.job==='arch') { A.pose=s.lane.wand>0?'wand':''; A.fh=s.lane.wand>0?-Math.PI/2-.6:s.h; }
  else if(s.job==='xray'||s.job==='bagchk') A.pose=s.job==='xray'?(s.lane.tr.some(t=>t.st===1)?'desk':''):(W.chk&&W.chk.st==='wait'?'desk':'');
  else if(s.job==='load') A.pose=s.lane.ld?'load':'';
  else if(s.job==='cash') A.pose=W.a.some(B=>B.st==='wait'&&Math.abs(B.x+1396.5)<.3&&Math.abs(B.z+1236.4)<.3)?'desk':'';
  else if(s.job==='bar'&&s.spots&&s.via===undefined) A.pose=W.cafe.srv?'desk':'';
  else if(s.job==='mar'){ let near=0; for(const P2 of PX.ai) if(P2.g&&P2.g.visible&&hyp(P2.x-s.stand.x,P2.z-s.stand.z)<85&&hyp(P2.x-s.stand.x,P2.z-s.stand.z)>4) near=1; A.pose=near||NIGHT>.5?'mar':''; A.mw=near; }
  if(s.spots&&A.w<=0){ A.w=4+pxlR()*7; s.si=((s.si|0)+1)%s.spots.length; const t=s.spots[s.si], P=[]; if(s.via) P.push([s.via[0],s.via[1],0]); P.push([t[0],t[1],0]); pxlGo(A,P,A=>{ A.st='post'; A.fh=t[2]; },.8); return; }
  if(!s.spots&&A.fh===undefined) A.fh=s.h; }
// the lines move on when the front is ready
function pxlServe(dt){ const W=PXLW;
  for(const I of W.isl){ const h=pxlHead(I.Q); if(!h) continue; const d=I.desks.find(d=>!d.who); if(d){ pxlPop(I.Q); h.qd(h,d); } }
  { const h=pxlHead(W.snake); if(h&&!W.pod&&W.lanes.some(L=>L.open&&L.Q.who.length<5)){ pxlPop(W.snake); h.qd(h); } }
  for(const L of W.lanes){ const h=pxlHead(L.Q); if(h&&!L.ld&&L.tr.filter(t=>t.st===0).length<2){ pxlPop(L.Q); h.qd(h); } }
  for(const g of W.G){ if(!g.Q) continue; const h=pxlHead(g.Q); if(h&&(g.board||g.st==='GATE CLOSED')){ pxlPop(g.Q); h.qd(h); } }
  { const C=W.cafe, h=pxlHead(C.Q); if(h&&!C.srv){ pxlPop(C.Q); h.qd(h); } } }
// bags round the carousels: up through the hood, round and round until someone takes theirs
function pxlBelts(dt){ for(const B of PXLW.belts){ B.run=Math.max(0,B.run-dt); const on=B.run>0||B.bags.length;
    if(B.run>0&&B.bags.length<7&&pxlR()<dt*.25&&!B.bags.some(b=>Math.abs(angDiff(b.t,Math.PI))<.5)) B.bags.push({t:Math.PI,own:null,c:new THREE.Color(pxlPick(['#1d1f24','#7a2a2a','#2a4a7a','#c9ced3','#e8b830','#3e5c3a'])),lp:0});
    if(!on) continue; for(let i=B.bags.length-1;i>=0;i--){ const g=B.bags[i]; let blocked=false; for(const o of B.bags) if(o!==g){ const a=angDiff(g.t,o.t); if(a>0&&a<.42){ blocked=true; break; } } if(blocked) continue;
      g.t=(g.t+dt*.105)%TAU; g.lp+=dt*.105; if(!g.own&&g.lp>TAU*1.6&&Math.abs(angDiff(g.t,Math.PI))<.06) B.bags.splice(i,1); } } }
const pxlBeltPos=(B,t,o)=>{ const s=Math.sin(t), c=Math.cos(t); o[0]=B.cx+6.25*Math.sign(s)*Math.pow(Math.abs(s),.4); o[1]=-1205+2.72*Math.sign(c)*Math.pow(Math.abs(c),.4); return o; };
// trays through the x-ray, bags down the check-in belts, carts left by the desks
function pxlTrays(dt){ const W=PXLW; for(const L of W.lanes){ const T=L.tr; for(let i=0;i<T.length;i++){ const t=T[i]; if(t.st===3) continue; const ahead=T.some(o=>o!==t&&o.z<t.z&&t.z-o.z<.68);
      if(!ahead){ t.z=Math.max(-1246.9,t.z-dt*.85); } t.st=t.z>-1238.7?0:t.z>-1243.3?1:t.z>-1246.85?2:3; } }
  for(let i=W.lay.length-1;i>=0;i--){ const b=W.lay[i]; b.t+=dt; if(b.t>3.8){ if(b.t<4.4){ const k=(b.t-3.8)/.6; b.x=lerp(b.x,b.ix,k); b.y=lerp(b.y,.62,k); } else { b.x=b.ix; b.y=.62; b.z-=dt*.5; b.h=Math.PI/2; if(b.z<-1237.6) W.lay.splice(i,1); } } }
  for(let i=W.parked.length-1;i>=0;i--){ const c=W.parked[i]; c.t-=dt; if(c.t<0&&!pxlSeen(c.x,c.z)) W.parked.splice(i,1); } }
// panic: everyone near runs from (x,z)
function pxlScare(x,z,r){ const W=PXLW; if(!W.on0) return; for(const A of W.a){ if(A.st==='off'||A.st==='down'||A.st==='flee'||A.role==='mar') continue; if(hyp(A.x-x,A.z-z)>r) continue;
    pxlLeaveAll(A); A.pose='';
    if(A.role==='staff'){ A.st='cower'; A.w=6+pxlR()*5; A.pose='head'; continue; }
    const zn=pxlZone(A.x,A.z), here=pxlNear(A.x,A.z,zn); let best=-1, bd=-1; PXLN.forEach((n,i)=>{ if(pxlZone(n.x,n.z)!==zn||W.D[here*PXLN.length+i]>=1e9) return; const d=hyp(n.x-x,n.z-z)-W.D[here*PXLN.length+i]*.15; if(d>bd){ bd=d; best=i; } });
    A.nd=here; A.p.state='flee'; if(best<0){ A.st='cower'; A.w=5; A.pose='head'; continue; } pxlTo(A,best,[],A=>{ A.p.state=''; A.st='cower'; A.w=4+pxlR()*4; A.pose='head'; }); A.st='flee'; A.cof=0; } }
function pxlHit(A,dmg,hx,hz,dead){ if(A.st==='off'||A.st==='down') return; pxlLeaveAll(A); A.st='down'; A.dead=dead; A.dn=dead?4:3+pxlR()*2; A.pose=''; A.p.state='down'; A.x+=hx*.5; A.z+=hz*.5; A.y=Math.max(0,A.y); A.cof=0; if(A.lug==='cart'){ PXLW.parked.push({x:A.x,z:A.z,h:A.h,t:20,cb:A.cb}); A.lug=''; }
  if(!GFX.anim||!MODELS.on) A.p.g.rotation.x=-Math.PI/2; crime(1,'Assault',dead?.8:.45,A.x,A.z,!!dead); pxlScare(A.x,A.z,30); }

// ---------- how they look ----------
const PXLSV=new THREE.Vector3(1,1,1), PXLA2=[0,0], PXLAV=new THREE.Vector3(), PXLEV=new THREE.Vector3(), PXLBP=[0,0], PXLBQ=[0,0];
const PXLWM=new THREE.MeshBasicMaterial({color:'#ff7a1a'}); PXLWM.userData.glow=2.4; // the marshallers' light wands
function pxlShow(A,dt,cam){ const p=A.p, g=p.g, v=PXLW.vis&&A.st!=='off'&&Math.abs(A.x-cam.x)<78&&Math.abs(A.z-cam.z)<78; if(g.visible!==v) g.visible=v; if(!v) return;
  A.ub+=((A.mv<.1&&!A.sit?1:0)-A.ub)*Math.min(1,dt*5); g.position.set(A.x+A.ox,A.y+(A.sit?-.4:0),A.z+A.oz); g.rotation.y=A.h; const B=p.B;
  if(A.st==='down'){ if(!ANIM.on){ g.rotation.x=-Math.PI/2; g.position.y=A.y+.25; } return; } if(g.rotation.x) g.rotation.x=0;
  if(A.sit){ p.L.rotation.x=p.R.rotation.x=-1.5; B.KL.rotation.x=B.KR.rotation.x=1.5; p.AL.rotation.x=p.AR.rotation.x=-.45; return; } B.KL.rotation.x=B.KR.rotation.x=0;
  if(A.mv>.05){ A.ph+=A.mv*dt*4.6; animLimbs(p,A.ph,clamp(A.mv*.42,.2,.75)); } else animLimbs(p,0,0);
  if(!ANIM.on) pxlPoseOld(A,p); }
const pxlPoseOf=A=>{ if(A.pose) return A.pose; if(A.hide||A.sit) return ''; const k=A.lug; return k==='cart'||k==='clean'?'push':k==='suit'||k==='cabin'?(A.ub>.5?'hold':'pull'):''; };
// the old blocky people: just swing the arms into place
function pxlPoseOld(A,p){ const k=pxlPoseOf(A), t=time, H=A.hand>0?p.AR:p.AL;
  if(k==='pull') H.rotation.x=.32; else if(k==='hold') H.rotation.x=-.12; else if(k==='push'||k==='load'||k==='desk') p.AL.rotation.x=p.AR.rotation.x=-1.0; else if(k==='scan') p.AR.rotation.x=-1.25;
  else if(k==='head'||k==='arms') p.AL.rotation.x=p.AR.rotation.x=-2.7; else if(k==='wand') p.AR.rotation.x=-1.1+.35*Math.sin(t*6); else if(k==='mar'){ const w=A.mw?Math.sin(t*3.4)*.5:0; p.AL.rotation.x=A.mw?-2.7+w:-.5; p.AR.rotation.x=A.mw?-2.7-w:-.5; } }
// the new people: hands where they hold things (after the game's own animation)
function pxlPoseHD(A,p){ const k=pxlPoseOf(A), t=time+A.ph*.01, v=PXLAV, e=PXLEV, s=A.hand;
  if(k==='pull') armTo(p,s,v.set(s*.24,.9,-.2),1,e.set(s*.5,-1,.5)); else if(k==='hold') armTo(p,s,v.set(s*.38,.99,.07),.9);
  else if(k==='push'){ armTo(p,1,v.set(.21,1.04,.37),1); armTo(p,-1,v.set(-.21,1.04,.37),1); }
  else if(k==='load'){ const b=.05*Math.sin(t*5); armTo(p,1,v.set(.17,1.02+b,.44),1); armTo(p,-1,v.set(-.17,1.02-b,.44),1); }
  else if(k==='desk'){ const b=.025*Math.sin(t*9); armTo(p,1,v.set(.15,1.1+b,.36),1); armTo(p,-1,v.set(-.15,1.1-b,.36),1); }
  else if(k==='scan') armTo(p,1,v.set(.12,1.26+.03*Math.sin(t*4),.42),1);
  else if(k==='head'){ armTo(p,1,v.set(.13,1.86,.03),1); armTo(p,-1,v.set(-.13,1.86,.03),1); }
  else if(k==='arms'){ armTo(p,1,v.set(.6,1.47,.06),1); armTo(p,-1,v.set(-.6,1.47,.06),1); }
  else if(k==='wand') armTo(p,1,v.set(.2,1.05+.28*Math.sin(t*3.2),.4),1);
  else if(k==='mar'){ if(A.mw){ const w=Math.sin(t*3.4); armTo(p,1,v.set(.36,1.72+.16*w,.16+.14*w),1,e.set(1,-.3,-.4)); armTo(p,-1,v.set(-.36,1.72+.16*w,.16+.14*w),1,e.set(-1,-.3,-.4)); }
    else { armTo(p,1,v.set(.25,1.0,.24),.9); armTo(p,-1,v.set(-.25,1.0,.24),.9); } }
  if(A.duf&&!A.sit&&!A.hide&&k!=='push'&&k!=='head') armTo(p,-s,v.set(-s*.19,1.33,.07),.7); }
{ const a0=animPerson; animPerson=function(p,dt,lite){ a0(p,dt,lite); const A=p.pxl; if(A&&!lite&&A.st!=='down') pxlPoseHD(A,p); }; }
// shadows from the people only close by (they're many, and the light is from above anyway)
{ const g0=gfxPeople; gfxPeople=function(){ g0(); if(!PXLW.vis) return; const c=camera.position; for(const A of PXLW.a){ const p=A.p; if(p.skin&&p.g.visible) p.skin.castShadow=Math.abs(p.g.position.x-c.x)+Math.abs(p.g.position.z-c.z)<26; } }; }
function pxlWands(A){ const g=new THREE.CylinderGeometry(.022,.026,.46,8).translate(0,-.3,0); for(const H of [A.p.B.HL,A.p.B.HR]){ const m=new THREE.Mesh(g,PXLWM); m._noHD=true; m.userData.keep=1; H.add(m); } }
// the things they carry, all drawn together: suitcases, cabin bags, duffels, trolleys, cleaning carts, x-ray trays, bags lying down
function pxlLugInit(){ const W=PXLW, mk=(f,n,sh)=>{ const b=shp(); f(b); const m=new THREE.InstancedMesh(sbGeo(b),MULTI,n); for(let i=0;i<n;i++) m.setColorAt(i,PXLWH); m.count=0; m._noHD=true; m.frustumCulled=false; m.castShadow=!!sh; m.receiveShadow=true; m.visible=false; scene.add(m); return m; };
  const wheels=(b,x,y,z,r)=>{ for(const s of [-1,1]) rod(b,[s*x-.02,y,z],[s*x+.02,y,z],r,'#1d1f24',pkB,8); };
  const roller=(b,w,h,d)=>{ boxR(b,0,.07+h/2,-d/2-.005,w,h,d,.04,'#ffffff',pkG); for(const x of [-w*.28,0,w*.28]) bq(b,x,.07+h/2,-d-.006,.02,h*.9,.012,'#d8d8d8',pkG); bq(b,0,.075+h,-d/2,.15,.03,.05,'#1d1f24',pkB);
    for(const s of [-1,1]) rod(b,[s*.12,.06+h,.008],[s*.12,.95,.008],.011,'#9aa0a6',pkC,5); bq(b,0,.955,.008,.3,.035,.04,'#1d1f24',pkB); wheels(b,w/2-.04,.035,-.015,.035); };
  W.L={suit:mk(b=>roller(b,.44,.62,.26),70,1),cabin:mk(b=>roller(b,.36,.48,.22),50,1),
    duff:mk(b=>{ boxR(b,0,0,0,.5,.27,.27,.11,'#ffffff',pkF); for(const s of [-1,1]) bq(b,s*.24,0,0,.03,.2,.2,'#1d1f24',pkF); for(const s of [-1,1]) rod(b,[s*.16,.12,0],[s*.02,.58,0],.012,'#1d1f24',pkF,4); },40),
    cart:mk(b=>{ bq(b,0,.2,.05,.58,.04,.95,'#9aa0a6',pkM); bq(b,0,.13,.55,.58,.2,.04,'#9aa0a6',pkM); wheels(b,.25,.06,.45,.06); wheels(b,.25,.06,-.35,.06); for(const s of [-1,1]) rod(b,[s*.27,.2,-.42],[s*.27,1.0,-.5],.018,'#9aa0a6',pkC,5);
      rod(b,[-.3,.98,-.5],[.3,.98,-.5],.024,'#c8102e',pkG,6); bq(b,0,.62,-.45,.5,.5,.02,'#9aa0a6',pkM); },16,1),
    clean:mk(b=>{ bx(b,0,.47,.12,.55,.74,.8,'#f2c230',pkG,.04); bq(b,0,.86,.12,.5,.05,.75,'#2a2c30',pkM); boxR(b,0,1.06,.3,.36,.4,.34,.08,'#1d1f24',pkF); turn(b,.13,.89,-.12,[[0,.12],[.26,.14]],'#3a6fb0',pkG,10); rod(b,[-.15,.88,-.12],[-.1,1.6,-.05],.015,'#c9ced3',pkM,4);
      wheels(b,.22,.05,.45,.05); wheels(b,.22,.05,-.2,.05); for(const s of [-1,1]) rod(b,[s*.25,.5,-.28],[s*.25,.95,-.42],.015,'#2a2c30',pkM,4); rod(b,[-.27,.95,-.42],[.27,.95,-.42],.02,'#2a2c30',pkB,6); },4,1),
    tray:mk(b=>{ boxR(b,0,.045,0,.44,.09,.58,.02,'#6a6e74',pkG); bq(b,0,.092,0,.38,.004,.52,'#2a2c30',pkB); boxR(b,.04,.125,-.05,.26,.07,.3,.02,'#2a3a5a',pkF); },24),
    lay:mk(b=>{ boxR(b,0,.15,0,.7,.28,.46,.05,'#ffffff',pkF); bq(b,0,.3,0,.2,.03,.05,'#1d1f24',pkB); bq(b,.355,.15,0,.02,.1,.18,'#1d1f24',pkB); rod(b,[-.33,.03,-.2],[-.33,.03,-.16],.03,'#1d1f24',pkB,6); rod(b,[-.33,.03,.16],[-.33,.03,.2],.03,'#1d1f24',pkB,6); },70)}; }
function pxlLugDraw(){ const W=PXLW, L=W.L; if(!L) return; const on=W.vis; for(const k in L) L[k].count=0; if(!on){ for(const k in L) L[k].visible=false; return; }
  const put=(k,x,y,z,h,tl,s,c)=>{ const m=L[k], i=m.count; if(i>=m.instanceMatrix.count) return; PXLE.set(tl||0,h,0,'YXZ'); PXLQ4.setFromEuler(PXLE); PXLV3.set(x,y,z); PXLSV.setScalar(s||1); PXLM4.compose(PXLV3,PXLQ4,PXLSV); m.setMatrixAt(i,PXLM4); m.setColorAt(i,c||PXLWH); m.count=i+1; };
  for(const A of W.a){ if(!A.p.g.visible||A.st==='down') continue; const h=A.h, c=Math.cos(h), s=Math.sin(h), X=A.x+A.ox, Z=A.z+A.oz, Y=A.y, at=(lx,lz)=>{ PXLA2[0]=X+c*lx+s*lz; PXLA2[1]=Z-s*lx+c*lz; return PXLA2; }, k=A.hide?'':A.lug;
    if(k==='suit'||k==='cabin'){ if(A.sit){ const q=at(A.hand*.2,.85); put(k,q[0],Y,q[1],h+Math.PI/2,0,1,A.lcC); } else { const u=A.ub, q=at(A.hand*lerp(.24,.4,u),lerp(-.72,.06,u)); put(k,q[0],Y,q[1],h,lerp(.565,0,u),1,A.lcC); } }
    else if(k==='cart'||k==='clean'){ const q=at(0,.95); put(k,q[0],Y,q[1],h,0,1,null); if(k==='cart') for(let j=0;j<A.cb;j++){ const r=at(0,1.0); put('lay',r[0],Y+.22+j*.29,r[1],h+Math.PI/2,0,.92,A.cbc[j]); } }
    if(A.duf&&!A.hide&&!A.sit){ const q=at(-A.hand*.32,-.06); put('duff',q[0],Y+.9,q[1],h,0,1,A.lcC); } }
  for(const C of W.parked){ put('cart',C.x,0,C.z,C.h,0,1,null); for(let j=0;j<(C.cb||0);j++) put('lay',C.x,.22+j*.29,C.z,C.h+Math.PI/2,0,.92,PXLWH); }
  for(const Ln of W.lanes) for(const t of Ln.tr) if(t.st!==1) put('tray',Ln.x-1.5,.82,t.z,0,0,1,null);
  for(const b of W.lay) put('lay',b.x,b.y,b.z,b.h,0,1,b.c);
  for(const B of W.belts) for(const g of B.bags){ pxlBeltPos(B,g.t,PXLBP); pxlBeltPos(B,g.t+.02,PXLBQ); put('lay',PXLBP[0],.51,PXLBP[1],Math.atan2(-(PXLBQ[1]-PXLBP[1]),PXLBQ[0]-PXLBP[0]),0,.95,g.c); }
  for(const k in L){ const m=L[k]; m.visible=m.count>0; m.instanceMatrix.needsUpdate=true; if(m.instanceColor) m.instanceColor.needsUpdate=true; } }

// ---------- the announcements ----------
const PXLCODE=new Set(['LGA','ORD','LHR','CDG','HND','FCO','ICN']);
const pxlNice=s=>s.split(' ').map(w=>PXLCODE.has(w)?w:w.charAt(0)+w.slice(1).toLowerCase()).join(' ');
function pxlAnnText(e){ const f=e.f, a=pxlNice(PXLA[f.al][0]), fl=f.fl, pl=pxlNice(e.dep?f.to:f.from), h=CLOCK.h, dp=h<12?'morning':h<18?'afternoon':'evening';
  if(!e.dep) return `Baggage from ${a} flight ${fl} from ${pl} is now arriving on carousel ${f.belt+1}.`;
  if(e.s==='BOARDING') return pxlPick([`${a} flight ${fl} to ${pl} is now boarding at gate ${f.g}.`,`Good ${dp}. ${a} flight ${fl} to ${pl} is now boarding at gate ${f.g}. Please have your boarding pass ready.`]);
  if(e.s==='FINAL CALL') return `This is the final boarding call for ${a} flight ${fl} to ${pl}. Please proceed to gate ${f.g} immediately.`;
  if(e.s==='CANCELLED') return `We regret to announce that ${a} flight ${fl} to ${pl} has been cancelled. Please see an agent at the service desk.`;
  return `${a} flight ${fl} to ${pl} has been delayed. The new departure time is ${pxlHM(f.E)}. We apologise for the inconvenience.`; }
function pxlAnn(dt){ const A=PXLW.ann, n=pxlNow(), F=pxlFlights(), K={};
  for(const f of F.dep){ const s=pxlDepStat(f,n)[0], k=f.fl+'@'+f.T, o=A.k[k]; K[k]=s; if(o!==undefined&&o!==s&&(s==='BOARDING'||s==='FINAL CALL'||s==='CANCELLED'||s.startsWith('DELAYED')&&!o.startsWith('DELAYED'))) A.q.push({f,s,dep:1}); }
  for(const f of F.arr){ const s=pxlArrStat(f,n)[0], k='a'+f.fl+'@'+f.T, o=A.k[k]; K[k]=s; if(o!==undefined&&o!==s&&s.startsWith('BAGGAGE')) A.q.push({f,s,dep:0}); }
  A.k=K; if(A.q.length>3) A.q.splice(0,A.q.length-3); A.cd-=dt;
  if(A.cd>0||!PX.inT||CUT.on||sayT>0||typeof ST!=='undefined'&&ST.m||state!=='play') return;
  const e=A.q.pop(); let t; if(e){ t=pxlAnnText(e); A.q.length=0; } else { if(pxlR()<.6){ A.cd=12; return; } t=pxlPick(['Please do not leave your bags unattended. Unattended bags may be removed and destroyed.','Smoking and vaping are not permitted anywhere inside the terminal.','Please have your boarding pass and photo ID ready for security screening.',P.z<-1262?'The moving walkway is ending. Please watch your step.':'Liquids over one hundred millilitres must be checked. Thank you for flying through Pearson.']); }
  A.cd=24+pxlR()*18; if(window.HSAudio&&HSAudio.ready){ try{ HSAudio.transit('announce',{x:P.x,z:P.z}); }catch(err){} }
  setTimeout(()=>{ if(!PX.inT||CUT.on||state!=='play') return; say('Pearson',t,Math.max(4,t.length*.06)); if(SETT.voices!==false&&window.HSAudio&&HSAudio.say) try{ HSAudio.say(t,{voice:'female',channel:'world',rate:.95}); }catch(err){} },1300); }
// the screens over the carousels
function pxlBagScr(){ const B=PXLB.bag; if(!B) return; const n=pxlNow(), F=pxlFlights(), rows=[0,1].map(k=>{ const f=F.arr.filter(f=>f.belt===k&&pxlArrStat(f,n)[0].startsWith('BAGGAGE')).pop(); return f?[f.fl,pxlNice(f.from).toUpperCase(),PXLA[f.al]]:null; }), key=JSON.stringify(rows.map(r=>r&&r[0]));
  if(key===PXL.bk) return; PXL.bk=key; const x=B.x; rows.forEach((r,k)=>{ x.save(); x.translate(k*256,0); x.fillStyle='#0b1220'; x.fillRect(0,0,256,128); x.fillStyle='#14305e'; x.fillRect(0,0,256,34); pxTx(x,'BAGGAGE · BAGAGES',10,18,'bold 15px Archivo, sans-serif','#ffd27a','left'); pxTx(x,String(k+1),244,18,'bold 26px Archivo, sans-serif','#ffffff','right');
    if(r){ x.fillStyle=r[2][1]; x.fillRect(0,34,8,94); pxTx(x,r[0],20,58,'bold 20px "Courier New", monospace','#ffd27a','left'); pxTx(x,r[1],20,94,'bold 24px Archivo, sans-serif','#ffffff','left',226); } else pxTx(x,'—',128,80,'bold 30px Archivo, sans-serif','#5d6b82','center'); x.restore(); }); B.t.needsUpdate=true; }

// ================= the module =================
{ const s0=scare; scare=function(x,z,r){ s0(x,z,r); if(PXLW.on0&&PX.iv) pxlScare(x,z,r*1.2); }; }
function pxlHide(){ const W=PXLW; W.vis=false; for(const A of W.a) if(A.p.g.visible) A.p.g.visible=false; if(W.L) for(const k in W.L) W.L[k].visible=false; }
mod({
  update(dt){ if(!PX.ready) return; PX.ann=1e9; pxlKitsTick();
    const nl=clamp((NIGHT-.3)*3,0,1), U=PXLGM.uniforms; if(PXL.glow){ PXL.glow.visible=!!PX.vis; U.uT.value=time; U.uN.value=nl; const f=scene.fog; if(f) U.uF.value.set(f.near,f.far,0); U.uK.value=GFX.light?2.4:1.5; }
    { const k=.42+.58*nl; if(PXL.lk!==k){ PXL.lk=k; PXLLM.color.setScalar(k); PXLWM.color.setRGB(k,.48*k,.1*k); } }
    if(PX.nv){ pxlArmsTick(dt); pxlCarsTick(dt); pxlCarsDraw(); }
    if(PX.iv){ PXL.bt-=dt; if(PXL.bt<=0){ PXL.bt=1; pxlBoards(); pxlBagScr(); pxlAnn(1); } if(!PXLW.ready) pxlInit(); pxlTick(dt); } else if(PXLW.vis) pxlHide(); },
  ray(R,best){ const W=PXLW; if(!W.vis) return null; let out=null; for(const A of W.a){ if(!A.p.g.visible||A.st==='down') continue; const th=rayCircle(R.ox,R.oz,R.hx,R.hz,A.x+A.ox,A.z+A.oz,.42); if(th===null) continue;
      const t=th/Math.max(R.cp,1e-3), y=R.oy+R.dy*t, y0=A.y+(A.sit?-.4:0); if(y<y0||y>y0+1.85||t>=best||(out&&t>=out.t)) continue;
      out={t,kind:'target',hit:{person:true,onHit(r,q){ flash(r.x,r.y,r.z,.22,'#7a0f0f',.08); pxlHit(A,(WEAPONS[P.weapon]||{}).dmg||20,q.hx||0,q.hz||0,true); }}}; } return out; },
  punch(fx,fz){ const W=PXLW; if(!W.vis||P.mode!=='foot') return false; let T=null, bd=1.9; for(const A of W.a){ if(!A.p.g.visible||A.st==='down'||Math.abs(A.y-(HWY.py||0))>1.2) continue; const dx=A.x-P.x, dz=A.z-P.z, d=hyp(dx,dz); if(d<bd&&(dx*fx+dz*fz)/(d||1)>.2){ bd=d; T=A; } }
    if(!T) return false; if(typeof punchS==='function') punchS(); pxlHit(T,10,fx,fz,false); return true; },
  shot(x,y,z){ if(PXLW.on0&&PX.iv) pxlScare(x,z,45); },
  boom(x,y,z,R){ if(PXLW.on0&&PX.iv){ for(const A of PXLW.a) if(A.st!=='off'&&hyp(A.x-x,A.z-z)<(R||6)) pxlHit(A,100,Math.sign(A.x-x),Math.sign(A.z-z),true); pxlScare(x,z,70); } },
  blast(x,y,z,R){ if(PXLW.on0&&PX.iv){ for(const A of PXLW.a) if(A.st!=='off'&&hyp(A.x-x,A.z-z)<(R||6)) pxlHit(A,100,Math.sign(A.x-x),Math.sign(A.z-z),true); pxlScare(x,z,70); } },
  reset(){ const W=PXLW; if(!W.ready) return; for(const A of W.a){ if(A.role==='staff'){ pxlLeaveAll(A); A.st='post'; A.x=A.job.x; A.z=A.job.z; A.h=A.fh=A.job.h; A.pose=''; A.p.state=''; A.p.g.rotation.x=0; A.y=0; } else pxlFree(A); }
    W.lay.length=0; W.parked.length=0; for(const L of W.lanes) L.tr.length=0; for(const B of W.belts) B.bags.length=0; W.on0=0; W.make=[]; W.refill=1; }
});
// dev menu: quick trips to see it all
DEVI.push(
  {t:'Teleport: Pearson check-in hall',close:true,f(){ return lkDevTp(-1500,-1196,Math.PI,'Check-in, the security line, the café and baggage claim.'); }},
  {t:'Teleport: Pearson security (airside)',close:true,f(){ return lkDevTp(-1500,-1247,0,'Just past security. The gates are down the pier.'); }},
  {t:'Teleport: Pearson gate D24',close:true,f(){ return lkDevTp(-1512,-1360,-Math.PI/2,'At the gates: people waiting and boarding.'); }},
  {t:'Teleport: Pearson parking garage',close:true,f(){ return lkDevTp(-1505,-1092,Math.PI/2,'At the garage entrance. Drive up the ramps to the roof; every car here can be taken.'); }},
  {t:'Teleport: Pearson staff lot and ground crew',close:true,f(){ return lkDevTp(-1700,-1245,Math.PI,'The staff lot and the airside service vehicles. Take any of them.'); }},
  {t:'Teleport: Pearson runway end (lights)',close:true,f(){ return lkDevTp(-1975,-1700,Math.PI/2,'Off the end of 09L. Come back at night for the lights.'); }}
);
