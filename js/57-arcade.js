// Heat Six · Arcades. Four of them around the city (where they stand: ARC_AT in js/01-core.js), each with rows of coin-op cabinets you
// can really play (the games: js/58-arcade-games.js), a prize counter with an attendant, claw machines, sit-down racers and air hockey.
// Walk up to a cabinet and press Use: a toonie goes in the slot and the game fills the screen. The city waits while you play (state 'arcade').
// High scores: a top ten per game on this device (localStorage heatsix-arcade), and online through window.HSCOM when the game has it.

const ARCS=SHOPS.filter(S=>S.k==='arcade'), ARCPRICE=2, ARCAU0={t(){},n(){},m(){}};
const ARCT=[ // each arcade's look: neon colours, carpet colours, which game its rows start with, the words in its windows
  {n:['#ff3fa4','#3ff0ff'],c:['#120d26','#ff3fa4','#3ff0ff','#ffe14d'],o:0,w:['GAMES','HI-SCORE']},
  {n:['#3ff0ff','#c56bff'],c:['#0b1424','#3ff0ff','#c56bff','#ff7a3d'],o:1,w:['GAMES','ARCADE BAR']},
  {n:['#ffe14d','#ff5f5f'],c:['#1a0f22','#ffe14d','#ff5f5f','#3fe08f'],o:2,w:['GAMES','FAMILY FUN']},
  {n:['#9b6bff','#3fe08f'],c:['#0d0d1c','#9b6bff','#3fe08f','#ff3fa4'],o:3,w:['GAMES','SINCE 1983']}];
const arcTh=S=>ARCT[(S.ai||0)%ARCT.length];
const arcMix=(a,b,k)=>'#'+new THREE.Color(a).lerp(new THREE.Color(b),k).getHexString();
const arcRgba=(c,a)=>{ const q=new THREE.Color(c); return `rgba(${q.r*255|0},${q.g*255|0},${q.b*255|0},${a})`; };

// ================= pictures: marquees and neon (one sheet), the screens (small sheets that change) =================
const ARCX={at:arcCan(1024,1024),R:{},scr:{},carp:[],big:arcCan(ARCW,ARCH),I:Object.assign({},ARCI0,{uh:0,dh:0,lh:0,rh:0}),t:0,n:0,amb:1,W:null};
ARCX.tex=new THREE.CanvasTexture(ARCX.at); ARCX.tex.anisotropy=MAXANI;
ARCX.mq=new THREE.MeshBasicMaterial({map:ARCX.tex}); ARCX.mq.userData.glow=1.1;
{ const r=(id,x,y,w,h)=>{ ARCX.R[id]=[x,y,w,h]; };
  ARCK.forEach((k,i)=>r('mq'+k,i*256,0,256,80));
  for(let i=0;i<4;i++){ r('bl'+i,i*96,80,96,384); r('nm'+i,384,80+i*112,512,112); r('wa'+i,(i%2)*512,528+(i>>1)*96,256,96); r('wb'+i,(i%2)*512+256,528+(i>>1)*96,256,96); }
  r('claw',0,720,256,56); r('race',256,720,256,56); r('ctr',512,720,512,80); r('chg',0,800,128,48); r('hock',128,800,128,48); }
// neon tubes: the glow, the coloured tube, a pale hot core
function arcTube(x,t,cx,cy,px,col,mw){ x.save(); x.font=px+'px Anton, Impact, sans-serif'; x.textAlign='center'; x.textBaseline='middle'; x.lineJoin='round';
  x.shadowColor=col; x.shadowBlur=px*.5; x.strokeStyle=col; x.lineWidth=Math.max(2,px*.12); x.strokeText(t,cx,cy,mw); x.shadowBlur=px*.22; x.strokeText(t,cx,cy,mw);
  x.shadowBlur=0; x.strokeStyle=arcMix(col,'#ffffff',.7); x.lineWidth=Math.max(1,px*.045); x.strokeText(t,cx,cy,mw); x.restore(); }
function arcBoardBg(x,w,h,col){ x.fillStyle='#09080f'; x.fillRect(0,0,w,h); x.save(); x.shadowColor=col; x.shadowBlur=8; x.strokeStyle=col; x.lineWidth=3; x.strokeRect(5,5,w-10,h-10); x.restore(); }
// a cabinet's marquee: the game's name over a sunburst, a sprite from the game either side
function arcMqDraw(x,G,w,h){ const g=x.createLinearGradient(0,0,0,h); g.addColorStop(0,G.side); g.addColorStop(1,'#06060a'); x.fillStyle=g; x.fillRect(0,0,w,h);
  x.save(); x.globalAlpha=.2; for(let i=0;i<14;i++){ x.fillStyle=G.col[i%3]; const a0=Math.PI+i*Math.PI/14, a1=a0+Math.PI/28; x.beginPath(); x.moveTo(w/2,h*1.4); x.lineTo(w/2+Math.cos(a0)*w,h*1.4+Math.sin(a0)*w); x.lineTo(w/2+Math.cos(a1)*w,h*1.4+Math.sin(a1)*w); x.fill(); } x.restore();
  x.fillStyle=G.trim; x.fillRect(0,0,w,Math.max(2,h*.04)); x.fillRect(0,h-Math.max(2,h*.04),w,Math.max(2,h*.04));
  const I=G.ico(), s=Math.max(1,Math.floor(h/26)); x.imageSmoothingEnabled=false;
  if(I[0]) x.drawImage(I[0],Math.round(h*.18),Math.round(h/2-I[0].height*s/2),I[0].width*s,I[0].height*s);
  const r=I[1]||I[0]; if(r) x.drawImage(r,Math.round(w-h*.18-r.width*s),Math.round(h/2-r.height*s/2),r.width*s,r.height*s);
  x.save(); x.font=Math.round(h*.46)+'px Anton, Impact, sans-serif'; x.textAlign='center'; x.textBaseline='middle'; const mw=w-h*1.5;
  x.lineJoin='round'; x.lineWidth=Math.max(3,h*.09); x.strokeStyle='#07070b'; x.strokeText(G.nm,w/2+h*.03,h*.5+h*.04,mw); x.fillStyle=G.col[1]; x.fillText(G.nm,w/2+h*.03,h*.5+h*.04,mw);
  x.strokeText(G.nm,w/2,h*.5,mw); x.fillStyle=G.col[0]; x.fillText(G.nm,w/2,h*.5,mw); x.restore(); }
function arcArt(){ const x=ARCX.at.getContext('2d'), R=ARCX.R, at=(id,f)=>{ const q=R[id]; x.save(); x.translate(q[0],q[1]); x.beginPath(); x.rect(0,0,q[2],q[3]); x.clip(); f(x,q[2],q[3]); x.restore(); };
  for(const k of ARCK) at('mq'+k,(x,w,h)=>arcMqDraw(x,ARCG[k],w,h));
  ARCT.forEach((T,i)=>{ const S=ARCS.find(q=>(q.ai||0)%ARCT.length===i);
    at('bl'+i,(x,w,h)=>{ arcBoardBg(x,w,h,T.n[1]); [...'ARCADE'].forEach((c,j)=>arcTube(x,c,w/2,36+j*62,54,T.n[0])); });
    at('nm'+i,(x,w,h)=>{ arcBoardBg(x,w,h,T.n[1]); arcTube(x,(S?S.nm:'ARCADE').toUpperCase(),w/2,h/2-2,70,T.n[0],w-40); });
    at('wa'+i,(x,w,h)=>{ x.fillStyle='#050408'; x.fillRect(0,0,w,h); arcTube(x,T.w[0],w/2,h/2,58,T.n[0],w-24); });
    at('wb'+i,(x,w,h)=>{ x.fillStyle='#050408'; x.fillRect(0,0,w,h); arcTube(x,T.w[1],w/2,h/2,44,T.n[1],w-24); }); });
  at('claw',(x,w,h)=>{ x.fillStyle='#2a0a2e'; x.fillRect(0,0,w,h); for(let i=0;i<w;i+=16){ x.fillStyle=i/16%2?'#ffe14d':'#ff3fa4'; x.beginPath(); x.arc(i+8,5,3,0,TAU); x.arc(i+8,h-5,3,0,TAU); x.fill(); }
    x.font='34px Anton, Impact, sans-serif'; x.textAlign='center'; x.textBaseline='middle'; x.lineWidth=5; x.strokeStyle='#5a0f3c'; x.strokeText('PLUSH GRAB',w/2,h/2+1); x.fillStyle='#ffffff'; x.fillText('PLUSH GRAB',w/2,h/2+1); });
  at('race',(x,w,h)=>{ for(let i=0;i<w/8;i++) for(let j=0;j<h/8;j++){ x.fillStyle=(i+j)%2?'#101014':'#2a2a33'; x.fillRect(i*8,j*8,8,8); }
    x.save(); x.translate(w/2,h/2); x.transform(1,0,-.22,1,0,0); x.font='34px Anton, Impact, sans-serif'; x.textAlign='center'; x.textBaseline='middle'; x.lineWidth=6; x.strokeStyle='#000'; x.strokeText('LAKESHORE RUSH',0,1,w-20); x.fillStyle='#ffb02e'; x.fillText('LAKESHORE RUSH',0,1,w-20); x.restore(); });
  at('ctr',(x,w,h)=>{ arcBoardBg(x,w,h,'#ffe14d'); arcTube(x,'PRIZES · SNACKS · HIGH SCORES',w/2,h/2,40,'#ff3fa4',w-40); });
  at('chg',(x,w,h)=>{ x.fillStyle='#ffe14d'; x.fillRect(0,0,w,h); x.fillStyle='#15161a'; x.font='26px Anton, Impact, sans-serif'; x.textAlign='center'; x.textBaseline='middle'; x.fillText('CHANGE',w/2,h/2-6); x.font='800 11px Archivo, sans-serif'; x.fillText('TOONIES · $2',w/2,h-9); });
  at('hock',(x,w,h)=>{ x.fillStyle='#0a0303'; x.fillRect(0,0,w,h); x.font='34px Anton, Impact, sans-serif'; x.textAlign='center'; x.textBaseline='middle'; x.shadowColor='#ff3b30'; x.shadowBlur=10; x.fillStyle='#ff4a3d'; x.fillText('3 : 5',w/2,h/2+2); });
  ARCX.tex.needsUpdate=true; }
arcArt(); if(document.fonts&&document.fonts.ready) document.fonts.ready.then(arcArt);
const arcUV=id=>{ const q=ARCX.R[id]; return [(q[0]+.5)/1024,1-(q[1]+q[3]-.5)/1024,(q[0]+q[2]-.5)/1024,1-(q[1]+.5)/1024]; };
// the screens: each game runs its attract mode on a small sheet of its own, drawn a few times a second while you're near
function arcScr(w,h,smooth){ const c=arcCan(w,h), x=c.getContext('2d'); x.imageSmoothingEnabled=!!smooth; const t=new THREE.CanvasTexture(c); t.minFilter=THREE.LinearFilter; t.generateMipmaps=false;
  const m=new THREE.MeshBasicMaterial({map:t}); m.userData.glow=1.1; return {c,x,t,m}; }
for(const k of ARCK) ARCX.scr[k]={d:arcScr(112,144,true),ti:arcScr(112,144,true),g:null,tt:0};
ARCX.race=arcScr(192,108); ARCX.fame=arcScr(256,160);
// the carpet: the kind that glows under black light
function arcCarpet(T){ const c=arcCan(256,256), x=c.getContext('2d'), R=seedR(T.c.join().length*7+3); x.fillStyle=T.c[0]; x.fillRect(0,0,256,256);
  for(let i=0;i<46;i++){ const px=R()*256, py=R()*256, col=T.c[1+(i%3)], k=R(); x.strokeStyle=col; x.fillStyle=col; x.lineWidth=3; x.globalAlpha=.85;
    for(const ox of [-256,0,256]) for(const oy of [-256,0,256]){ const X=px+ox, Y=py+oy; if(X<-30||X>286||Y<-30||Y>286) continue;
      if(k<.3){ x.beginPath(); x.moveTo(X,Y); for(let j=1;j<5;j++) x.lineTo(X+j*7,Y+(j%2?-7:7)); x.stroke(); }
      else if(k<.55){ x.beginPath(); x.arc(X,Y,5+R()*0,0,TAU); x.stroke(); }
      else if(k<.8){ x.beginPath(); x.moveTo(X,Y-7); x.lineTo(X+7,Y+6); x.lineTo(X-7,Y+6); x.closePath(); x.stroke(); }
      else { x.fillRect(X-2,Y-2,4,4); } } }
  x.globalAlpha=1; const t=new THREE.CanvasTexture(c); t.wrapS=t.wrapT=THREE.RepeatWrapping; t.anisotropy=MAXANI;
  const m=new THREE.MeshLambertMaterial({map:t}); m.userData.surf='room'; return m; }
ARCX.carp=ARCT.map(arcCarpet);
// a set of flat pictures in the room: [x,y,z, facing, w,h, uv, tilt] -> one shape for one material
function arcQuads(Q){ if(!Q.length) return null; const n=Q.length, P=new Float32Array(n*12), N=new Float32Array(n*12), U=new Float32Array(n*8), I=[];
  Q.forEach((q,i)=>{ const [x,y,z,a,w,h,uv,tl]=q, nx=Math.sin(a), nz=Math.cos(a), rx=Math.cos(a), rz=-Math.sin(a), ct=Math.cos(tl||0), st=Math.sin(tl||0);
    [[-1,-1],[1,-1],[1,1],[-1,1]].forEach(([s,t],j)=>{ const yy=t*h/2, d=-yy*st, k=i*12+j*3; P[k]=x+rx*s*w/2+nx*d; P[k+1]=y+yy*ct; P[k+2]=z+rz*s*w/2+nz*d; N[k]=nx; N[k+1]=0; N[k+2]=nz; U[i*8+j*2]=s<0?uv[0]:uv[2]; U[i*8+j*2+1]=t<0?uv[1]:uv[3]; });
    I.push(i*4,i*4+1,i*4+2,i*4,i*4+2,i*4+3); });
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.BufferAttribute(P,3)); g.setAttribute('normal',new THREE.BufferAttribute(N,3)); g.setAttribute('uv',new THREE.BufferAttribute(U,2)); g.setIndex(I); return g; }
const ARCUV1=[0,0,1,1];

// ================= the furniture, built once each =================
const ARCPLC=['#e8202e','#ffe14d','#3fd0ff','#3fe08f','#ff7ab6','#c56bff','#ff8a3d','#f4f1ea','#8a5a34','#7a7e88'];
const ARCPC={
  cab:(b,g,k)=>{ const G=ARCG[k], sd=G.side, tr=G.trim, bk='#111116'; // an upright: front faces +z, back against the wall
    for(const s of [-1,1]){ const x=s*.355, o=s*.017;
      bq(b,x,.47,-.05,.03,.94,.70,sd,kG); bq(b,x,1.33,-.14,.03,.78,.52,sd,kG); bq(b,x,1.84,-.09,.03,.24,.62,sd,kG);
      bq(b,x+o,.47,.30,.006,.94,.024,tr,kG); bq(b,x+o,1.33,.12,.006,.78,.024,tr,kG); bq(b,x+o,1.84,.22,.006,.24,.024,tr,kG);
      bq(b,x+o,.60,-.05,.004,.07,.62,G.col[0],kG); bq(b,x+o,.70,-.05,.004,.035,.62,G.col[1],kG); bq(b,x+o,1.30,-.14,.004,.05,.46,G.col[2],kG); }
    bq(b,0,.05,-.02,.68,.10,.62,bk,kB); bq(b,0,.52,-.06,.68,.84,.68,bk,kG);
    bq(b,0,.50,.285,.30,.30,.012,'#1d1d24',kM); for(const x of [-.06,.06]){ bq(b,x,.57,.293,.045,.065,.006,'#ff3b30',RK.lamp); bq(b,x,.57,.297,.008,.04,.004,'#140202',kB); } bq(b,0,.43,.293,.08,.045,.006,'#c9ced3',kC);
    const sl=(x,y,z,w,h,d,c,kk)=>boxR(b,x,y,z,w,h,d,.002,c,kk,(px,py,pz)=>[px,py-(pz-z)*.25,pz]), ya=z=>1.02-(z-.16)*.25; // the control panel slopes down toward you
    sl(0,.98,.16,.70,.07,.48,bk,kG); sl(0,1.017,.17,.62,.006,.40,sd,kG);
    cy(b,-.17,ya(.22),ya(.22)+.012,.22,.034,'#18181d',kB,12); rod(b,[-.17,ya(.22),.22],[-.17,ya(.22)+.10,.22],.008,'#d8dbe0',kC,6); ball(b,-.17,ya(.22)+.115,.22,.026,.026,.026,'#e8202e',kG,10,6);
    [[.02,G.col[0]],[.10,G.col[1]],[.18,'#ff3b30']].forEach(([x,c])=>cy(b,x,ya(.24)-.004,ya(.24)+.016,.24,.021,c,RK.lamp,12)); cy(b,.10,ya(.33)-.004,ya(.33)+.01,.33,.012,'#f4f4f4',RK.lamp,10);
    bq(b,0,1.33,-.15,.68,.78,.50,bk,kG); bq(b,0,1.065,.11,.68,.045,.03,bk,kG); bq(b,0,1.668,.10,.68,.06,.05,bk,kG);
    bq(b,0,1.84,-.09,.68,.24,.62,bk,kG); for(let i=0;i<4;i++) bq(b,0,1.716,.07+i*.035,.46,.004,.012,'#050506',kB); bq(b,0,1.966,-.09,.72,.012,.64,bk,kG); },
  claw:(b,g,c)=>{ const bd='#1a1a24', R=seedR(c.length*11+5); // the claw machine: a glass box of plush and a claw that is famously weak
    bq(b,0,.45,0,1.0,.90,1.0,bd,kG); bq(b,0,.30,.503,.94,.04,.006,c,RK.lamp); bq(b,.26,.40,.505,.28,.30,.012,'#08080a',kB); bq(b,.26,.57,.508,.30,.03,.01,'#c9ced3',kC);
    bq(b,-.20,.93,.43,.56,.05,.16,'#15151b',kG); rod(b,[-.32,.955,.45],[-.32,1.05,.45],.008,'#d8dbe0',kC,6); ball(b,-.32,1.065,.45,.024,.024,.024,c,kG,10,6); cy(b,-.12,.95,.975,.45,.03,'#ff3b30',RK.lamp,12);
    bq(b,-.20,.75,.505,.14,.07,.01,'#111',kB); bq(b,-.20,.75,.508,.02,.05,.006,'#ff3b30',RK.lamp);
    for(const x of [-.48,.48]) for(const z of [-.48,.48]) bq(b,x,1.46,z,.04,1.12,.04,'#c9ced3',kC);
    bq(g,0,1.46,.48,.92,1.10,.008,'#fff',9); bq(g,0,1.46,-.48,.92,1.10,.008,'#fff',9); bq(g,.48,1.46,0,.008,1.10,.92,'#fff',9); bq(g,-.48,1.46,0,.008,1.10,.92,'#fff',9);
    bq(b,0,2.10,0,1.02,.20,1.02,bd,kG); bq(b,0,2.0,0,.92,.02,.92,'#f4f4f4',RK.lamp); bq(b,0,.91,0,.92,.02,.92,'#2a1f3a',kF); bq(b,.27,.922,.27,.30,.004,.30,'#050507',kB);
    for(let i=0;i<18;i++){ const x=-.38+R()*.48, z=-.38+R()*.76, r=.055+R()*.035, col=ARCPLC[R()*ARCPLC.length|0]; ball(b,x,.93+r*.8+(i>9?.07:0),z,r,r*.9,r,col,kF,8,5); if(R()<.5) for(const s of [-1,1]) ball(b,x+s*r*.6,.93+r*1.65+(i>9?.07:0),z,r*.3,r*.3,r*.25,col,kF,6,4); }
    bq(b,0,1.93,-.1,.9,.025,.05,'#c9ced3',kC); bq(b,-.05,1.90,-.1,.1,.05,.1,'#3a3d43',kM); rod(b,[-.05,1.88,-.1],[-.05,1.56,-.1],.004,'#c9ced3',kC,5); cy(b,-.05,1.50,1.56,-.1,.035,'#c9ced3',kC,10);
    for(let i=0;i<3;i++){ const t=i/3*TAU; rod(b,[-.05+Math.sin(t)*.03,1.50,-.1+Math.cos(t)*.03],[-.05+Math.sin(t)*.075,1.40,-.1+Math.cos(t)*.075],.005,'#c9ced3',kC,5); } },
  race:(b,g,c)=>{ const bd='#15151b'; // a sit-down racer: the cabinet at -z, the seat at +z
    bq(b,0,.55,-.60,.95,1.10,.80,bd,kG); bq(b,0,1.45,-.75,.95,.70,.50,bd,kG); bq(b,0,1.89,-.70,.97,.18,.60,bd,kG);
    for(const s of [-1,1]){ bq(b,s*.478,.9,-.6,.006,.04,.78,c,RK.lamp); bq(b,s*.478,1.45,-.75,.006,.04,.48,c,RK.lamp); }
    bq(b,0,1.35,-.497,.86,.56,.01,'#050507',kB); bq(b,0,1.05,-.12,.90,.10,.30,bd,kG);
    rod(b,[0,1.0,-.14],[0,1.10,.0],.025,'#222',kB,8); loop(b,0,1.12,.02,.16,.018,'#1d1d22',kL,'z',18); rod(b,[-.16,1.12,.02],[.16,1.12,.02],.012,'#1d1d22',kL,6);
    for(const x of [-.1,.1]) bq(b,x,.12,-.05,.09,.03,.16,'#9aa0a6',kM); bq(b,0,.02,.25,.95,.04,1.0,'#222',kM);
    bq(b,0,.22,.62,.56,.40,.56,bd,kG); bq(b,0,.47,.60,.52,.10,.50,'#2b2b33',kL); boxR(b,0,.86,.90,.52,.72,.12,.02,'#2b2b33',kL,(px,py,pz)=>[px,py,pz+(py-.86)*.22]); },
  hock:(b)=>{ const bd='#1d2a66'; // air hockey (it needs two players, so it waits)
    for(const x of [-.45,.45]) for(const z of [-.9,.9]) bq(b,x,.25,z,.08,.5,.08,'#222',kM);
    bq(b,0,.58,0,1.1,.26,2.1,bd,kG); bq(b,0,.715,0,1.0,.01,2.0,'#eef4ff',kG);
    for(const s of [-1,1]){ bq(b,s*.53,.76,0,.05,.10,2.1,'#d6202a',kG); bq(b,-.36,.76,s*1.03,.38,.10,.05,'#d6202a',kG); bq(b,.36,.76,s*1.03,.38,.10,.05,'#d6202a',kG);
      cy(b,0,.72,.76,s*.75,.05,'#e8202e',kG,14); cy(b,0,.76,.83,s*.75,.018,'#e8202e',kG,10); ball(b,0,.84,s*.75,.03,.025,.03,'#e8202e',kG,8,5); }
    bq(b,0,.7215,0,1.0,.002,.02,'#d6202a',kG); loop(b,0,.722,0,.18,.006,'#2f6fd8',kG,'y',20); cy(b,.12,.72,.735,.25,.035,'#111',kB,14);
    rod(b,[0,.7,-1.08],[0,1.5,-1.08],.02,'#222',kM,8); bq(b,0,1.62,-1.08,.5,.24,.06,'#111',kB); },
  chg:(b)=>{ bq(b,0,.80,0,.62,1.60,.46,'#2a2d33',kM); bq(b,0,1.45,.232,.56,.2,.006,'#111',kB); bq(b,.12,1.12,.233,.16,.03,.01,'#0b0b0d',kB); bq(b,.12,1.12,.235,.20,.07,.004,'#3fe08f',RK.lamp);
    bq(b,0,.42,.25,.32,.08,.10,'#9aa0a6',kC); bq(b,-.14,1.0,.234,.08,.08,.006,'#ffe14d',RK.lamp); bq(b,0,.06,0,.66,.12,.5,'#15151a',kB); } };
const arcPiece=(k,a)=>piece('arc_'+k+'_'+(a||''),(b,g)=>ARCPC[k](b,g,a));

// ================= where things go in each arcade (u across the room, v from the door to the back) =================
const arcFw=(S,a)=>{ const s=Math.sin(a), c=Math.cos(a); return [S.a[0]*s-S.n[0]*c, S.a[1]*s-S.n[1]*c]; }; // the way a thing facing a (room angle) looks, in the city
function arcSpot(S,o,u,v,a,d){ const f=arcFw(S,a), w=toW(S,u,v); Object.assign(o,{S,u,v,a,wx:w[0],wz:w[1],fx:f[0],fz:f[1],sx:w[0]+f[0]*d,sz:w[1]+f[1]*d,h:Math.atan2(-f[0],-f[1])}); return o; }
function arcCol(S,u0,u1,v0,v1,h){ const A=toW(S,u0,v0), B=toW(S,u1,v1); return addCollider(Math.min(A[0],B[0]),Math.max(A[0],B[0]),Math.min(A[1],B[1]),Math.max(A[1],B[1]),h); }
for(const S of ARCS){ const T=arcTh(S), L=[]; let n=0; const cab=(u,v,a)=>L.push(arcSpot(S,{g:ARCK[(T.o+n++)%ARCK.length],i:L.length},u,v,a,.82));
  for(let i=0;i<8;i++) cab(-8.25,3.4+i*.76,Math.PI/2);
  for(let i=0;i<5;i++){ cab(-5.0,4.0+i*.76,-Math.PI/2); cab(-4.2,4.0+i*.76,Math.PI/2); }
  for(let i=0;i<4;i++){ cab(-5.0,10.2+i*.76,-Math.PI/2); cab(-4.2,10.2+i*.76,Math.PI/2); }
  for(let i=0;i<7;i++) cab(-8.0+i*.76,15.25,Math.PI);
  const X=[]; // the other things you can walk up to: what they say
  for(const v of [2.0,3.15]) X.push(arcSpot(S,{k:'claw',hint:'Plush Grab · the claw looks a little weak tonight'},8.1,v,-Math.PI/2,.95));
  for(const v of [5.3,6.5]) X.push(arcSpot(S,{k:'race',hint:'Lakeshore Rush · out of order. The tape says "back soon".'},7.7,v,-Math.PI/2,1.45));
  X.push(arcSpot(S,{k:'hock',hint:'Air hockey · it takes two'},3.4,6.2,0,1.45));
  X.push(arcSpot(S,{k:'chg',hint:'The change machine. It only takes bills, and it is out of toonies.'},-8.4,1.75,Math.PI/2,.65));
  S.arc={L,X,G:null,F:null,npc:[],pn:false,near:false};
  arcCol(S,-8.70,-7.85,3.0,9.1,1.96); arcCol(S,-5.40,-3.80,3.6,7.42,1.96); arcCol(S,-5.40,-3.80,9.8,12.86,1.96); arcCol(S,-8.40,-3.05,14.85,15.7,1.96);
  arcCol(S,7.6,8.7,1.48,3.67,2.2); arcCol(S,6.55,8.7,4.8,7.0,1.95); arcCol(S,2.85,3.95,5.1,7.3,.86); arcCol(S,-8.7,-8.1,1.44,2.06,1.6);
  arcCol(S,2.4,8.7,12.28,13.04,1.06); arcCol(S,2.4,3.14,13.04,15.7,1.06); }

// ================= building the inside (the first time you come near) =================
function arcBuild(S){ const A=S.arc, T=arcTh(S); if(A.G) return; const G=new THREE.Group(), P=[], own=shp(), gl=shp(), q=[SEGK,BXL,RODL], SQ={}, MQ=[];
  const sq=(k,o)=>(SQ[k]||(SQ[k]=[])).push(o), loc=(o,lx,y,lz)=>[o.u+lx*Math.cos(o.a)+lz*Math.sin(o.a),y,o.v-lx*Math.sin(o.a)+lz*Math.cos(o.a)];
  const ob=(u0,u1,v0,v1,y0,y1,c,k)=>bq(own,(u0+u1)/2,(y0+y1)/2,(v0+v1)/2,u1-u0,y1-y0,v1-v0,c,k===undefined?kG:k);
  SEGK=1; BXL=.012; RODL=.0065;
  try{
    for(const c of A.L){ P.push([arcPiece('cab',c.g),c.u,0,c.v,c.a,1]); const s=loc(c,0,1.365,.106), m=loc(c,0,1.84,.226);
      sq(c.i%2?'ti'+c.g:'d'+c.g,[s[0],s[1],s[2],c.a,.44,.565,ARCUV1,0]); MQ.push([m[0],m[1],m[2],c.a,.64,.20,arcUV('mq'+c.g),0]); }
    for(const o of A.X){ if(o.k==='claw'){ P.push([arcPiece('claw',T.n[0]),o.u,0,o.v,o.a,1]); const m=loc(o,0,2.10,.518); MQ.push([m[0],m[1],m[2],o.a,.9,.2,arcUV('claw'),0]); }
      else if(o.k==='race'){ P.push([arcPiece('race',T.n[1]),o.u,0,o.v,o.a,1]); const s=loc(o,0,1.35,-.491), m=loc(o,0,1.89,-.394);
        sq('race',[s[0],s[1],s[2],o.a,.80,.45,ARCUV1,0]); MQ.push([m[0],m[1],m[2],o.a,.9,.19,arcUV('race'),0]); }
      else if(o.k==='hock'){ P.push([arcPiece('hock'),o.u,0,o.v,o.a,1]); MQ.push([o.u,1.62,o.v-1.048,0,.46,.17,arcUV('hock'),0]); }
      else if(o.k==='chg'){ P.push([arcPiece('chg'),o.u,0,o.v,o.a,1]); const m=loc(o,0,1.45,.237); MQ.push([m[0],m[1],m[2],o.a,.5,.18,arcUV('chg'),0]); } }
    // the prize counter, its shelves of plush, and the big raccoon on top
    ob(2.42,8.68,12.30,13.0,0,.1,'#0b0a10',kB); ob(2.44,8.68,12.32,13.0,.1,1.0,'#241a3c'); ob(2.36,8.70,12.24,13.06,1.0,1.06,'#141218');
    ob(2.42,8.68,12.27,12.29,.86,.92,T.n[0],RK.lamp); ob(2.42,3.12,13.0,15.66,0,1.0,'#241a3c'); ob(2.36,3.16,13.0,15.66,1.0,1.06,'#141218');
    P.push([RP.till(),4.4,1.06,12.62,0,1]);
    const R=seedR(S.ai*13+7); ob(3.22,3.28,15.2,15.66,0,2.3,'#2a1f3a',kW); ob(8.6,8.66,15.2,15.66,0,2.3,'#2a1f3a',kW);
    for(const y of [.9,1.55,2.2]){ ob(3.22,8.66,15.2,15.66,y,y+.04,'#3a2a55',kW); for(let u=3.45;u<8.45;u+=.3+R()*.12){ const r=.09+R()*.05, col=ARCPLC[R()*ARCPLC.length|0];
      ball(own,u,y+.04+r*.85,15.42,r,r*.92,r*.85,col,kF,8,5); ball(own,u,y+.04+r*2.1,15.42,r*.62,r*.6,r*.58,col,kF,8,5); for(const s of [-1,1]) ball(own,u+s*r*.42,y+.04+r*2.62,15.42,r*.2,r*.2,r*.14,col,kF,6,4); } }
    { const u=7.5, y=2.24, gr='#8d9096', dk='#2a2a30'; ball(own,u,y+.34,15.36,.36,.34,.3,gr,kF,12,7); ball(own,u,y+.86,15.3,.25,.23,.22,gr,kF,12,7); ball(own,u,y+.88,15.1,.2,.07,.07,dk,kF,10,5);
      for(const s of [-1,1]){ ball(own,u+s*.16,y+1.06,15.3,.07,.08,.05,dk,kF,8,5); ball(own,u+s*.08,y+.9,15.07,.035,.035,.02,'#f4f4f4',kF,6,4); }
      ball(own,u,y+.78,15.08,.035,.03,.03,'#111',kF,6,4); for(let i=0;i<5;i++) ball(own,u+.36+i*.11,y+.16+i*.05,15.36,.1,.1,.1,i%2?dk:gr,kF,8,5); }
    ob(-8.2,-3.2,15.62,15.66,2.64,3.66,'#09080f',kB); ob(3.55,6.45,15.62,15.66,2.72,3.28,'#09080f',kB); ob(8.62,8.68,8.98,11.02,1.52,2.78,'#111116',kB);
  } finally { [SEGK,BXL,RODL]=q; }
  P.push([{o:cI(own),g:gl.p.length?cI(gl):null},0,0,0,0,1]);
  MQ.push([-5.7,3.15,15.61,Math.PI,3.9,.86,arcUV('nm'+(S.ai%4)),0],[5.0,3.0,15.61,Math.PI,2.8,.44,arcUV('ctr'),0]);
  sq('fame',[8.61,2.15,10.0,-Math.PI/2,1.96,1.22,ARCUV1,0]);
  const mk=(geo,mat,ro)=>{ if(!geo) return null; const m=new THREE.Mesh(geo,mat); m._noHD=true; m.castShadow=false; m.receiveShadow=true; m.matrixAutoUpdate=false; m.userData.room=1; if(ro) m.renderOrder=ro; G.add(m); return m; };
  mk(MIXM(P,'o'),ROOMM); mk(MIXM(P,'g'),RGLASS,2); mk(arcQuads(MQ),ARCX.mq);
  for(const k in SQ){ const s=k==='race'?ARCX.race:k==='fame'?ARCX.fame:ARCX.scr[k.replace(/^(ti|d)/,'')][k[0]==='t'?'ti':'d']; mk(arcQuads(SQ[k]),s.m); }
  { const W=17.34, D=15.36, g=new THREE.PlaneGeometry(W,D,1,1).rotateX(-Math.PI/2), uv=g.attributes.uv; for(let i=0;i<uv.count;i++) uv.setXY(i,uv.getX(i)*W/2.6,uv.getY(i)*D/2.6);
    g.translate(0,.04,.32+D/2); g.setAttribute('hK',new THREE.BufferAttribute(new Uint8Array(uv.count).fill(17),1)); mk(g,ARCX.carp[S.ai%ARCX.carp.length]); }
  G.position.set(S.fx,0,S.fz); G.rotation.y=Math.atan2(-S.n[0],-S.n[1]); G.visible=false; scene.add(G); A.G=G;
  // regulars: three at the cabinets, one trying the claw
  const RN=seedR(S.ai*31+11), at=[A.L[2+S.ai%3],A.L[13],A.L[20+(S.ai%2)*2],A.L[29-S.ai%2]];
  for(const c of at.concat([A.X[0]])){ const p=makePerson(ARCPLC[RN()*7|0],pick(PANTS),SKINS[RN()*SKINS.length|0],{wear:RN()<.5?'hoodie':'tee'}); p.staff=true; p.g.position.set(c.sx,0,c.sz); p.g.rotation.y=c.h; p.g.visible=false; scene.add(p.g); personCol(p,[c.sx,c.sz]); p.col.h=0;
    c.busy=true; A.npc.push({p,ph:RN()*6,k:RN()}); }
  arcFame(); }
// the outside: a blade sign up the front and neon in both windows (built for all four right away: a few flat pictures each)
for(const S of ARCS){ const i=S.ai%4, own=shp(), hw=S.W/2, F=new THREE.Group(), q=BXL; BXL=.5;
  bq(own,7.6,7.05,-.55,.14,3.8,.96,'#0b0a12',kB); bq(own,7.6,5.0,-.12,.06,.3,.2,'#3a3d43',kM); bq(own,7.6,9.1,-.12,.06,.3,.2,'#3a3d43',kM); BXL=q;
  const m=new THREE.Mesh(MIXM([[{o:cI(own),g:null},0,0,0,0,1]],'o'),ROOMM); m._noHD=true; m.matrixAutoUpdate=false; F.add(m);
  const Q=[[7.675,7.05,-.55,Math.PI/2,.9,3.6,arcUV('bl'+i),0],[7.525,7.05,-.55,-Math.PI/2,.9,3.6,arcUV('bl'+i),0],[4.9,2.05,.25,Math.PI,2.3,.86,arcUV('wa'+i),0],[-4.9,2.05,.25,Math.PI,2.3,.86,arcUV('wb'+i),0]];
  const n=new THREE.Mesh(arcQuads(Q),ARCX.mq); n._noHD=true; n.matrixAutoUpdate=false; F.add(n);
  F.position.set(S.fx,0,S.fz); F.rotation.y=Math.atan2(-S.n[0],-S.n[1]); scene.add(F); S.arc.F=F; }

// ================= the hall of fame board, and the screens while you're near =================
function arcFame(){ const s=ARCX.fame, x=s.x; arcR(x,0,0,256,160,'#07060c'); arcR(x,2,2,252,2,'#ff3fa4'); arcR(x,2,156,252,2,'#ff3fa4'); arcR(x,2,2,2,156,'#ff3fa4'); arcR(x,252,2,2,156,'#ff3fa4');
  arcTxt(x,'HALL OF FAME',128,10,'#ffe14d',2,'c');
  ARCK.forEach((k,i)=>{ const G=ARCG[k], e=arcBoard(G.board)[0], y=40+i*29; arcTxt(x,G.nm,14,y,G.col[0]); if(e){ arcTxt(x,e.n,22,y+11,'#ffffff'); arcTxt(x,String(e.s),242,y+11,G.col[1]==='#ffffff'?G.col[2]:G.col[1],1,'r'); } });
  s.t.needsUpdate=true; }
function arcRaceDraw(x,t){ const w=192,h=108, sky=x.createLinearGradient(0,0,0,58); sky.addColorStop(0,'#1b0f3a'); sky.addColorStop(1,'#ff6a3d'); x.fillStyle=sky; x.fillRect(0,0,w,58);
  x.fillStyle='#120a22'; for(let i=0;i<17;i++){ const bw=8+((i*37)%9), bh=8+((i*53)%22); x.fillRect(i*12-2,58-bh,bw,bh); } x.fillRect(126,12,3,46); x.fillRect(123,28,9,5);
  x.fillStyle='#0b1a33'; x.fillRect(0,58,w,50); const cx=96+Math.sin(t*.6)*22;
  for(let y=58;y<h;y++){ const k=(y-58)/(h-58), half=5+k*90, mid=96+(cx-96)*(1-k), s=((3/(k+.06))+t*16)%2<1;
    x.fillStyle=s?'#2a2a33':'#34343e'; x.fillRect(mid-half,y,half*2,1); x.fillStyle=s?'#ffffff':'#d6202a'; x.fillRect(mid-half-1-k*4,y,1+k*4,1); x.fillRect(mid+half,y,1+k*4,1); if(s&&k>.08){ x.fillStyle='#ffe14d'; x.fillRect(mid-1,y,2,1); } }
  const bx=84+Math.sin(t*.6)*-6; x.fillStyle='#7a0d14'; x.fillRect(bx+4,84,24,7); x.fillStyle='#d6202a'; x.fillRect(bx,90,32,11); x.fillStyle='#111'; x.fillRect(bx-2,99,8,6); x.fillRect(bx+26,99,8,6); x.fillStyle='#ffb02e'; x.fillRect(bx+2,93,5,3); x.fillRect(bx+25,93,5,3);
  if((t*1.5|0)%2) arcTxt(x,'INSERT COIN',96,4,'#ffffff',1,'c'); else arcTxt(x,'LAKESHORE RUSH',96,4,'#ffb02e',1,'c'); }
function arcScreens(dt){ const X=ARCX; X.t+=dt; if(X.t<1/32) return; const el=Math.min(X.t,.25); X.t=0; X.n++;
  const B=X.big.getContext('2d'), k=ARCK[X.n%ARCK.length], s=X.scr[k];
  if(!s.g){ s.g=ARCG[k].make(ARCAU0); s.g.start(true); for(let i=0;i<(X.n*37)%400;i++) s.g.step(X.I); }
  s.el=(s.el||0)+el*ARCK.length; let n=Math.min(30,Math.round(s.el*60)); s.el=0; while(n-->0){ s.g.step(X.I); if(s.g.over){ s.g.start(true); break; } }
  s.g.draw(B); s.d.x.drawImage(X.big,0,0,112,144); s.d.t.needsUpdate=true;
  if(X.n%8===0){ const q=X.scr[ARCK[(X.n>>3)%ARCK.length]], G=ARCG[ARCK[(X.n>>3)%ARCK.length]]; q.tt+=.25*ARCK.length; const ph=q.tt%11;
    if(ph<6.5) G.title(B,Math.round(ph*60)); else arcScoresDraw(B,G,arcBoard(G.board),-1,X.n,'THIS MACHINE');
    q.ti.x.drawImage(X.big,0,0,112,144); q.ti.t.needsUpdate=true; }
  if(X.n%4===2){ arcRaceDraw(X.race.x,X.n/32); X.race.t.needsUpdate=true; } }
function arcScoresDraw(x,G,L,hi,t,src){ arcR(x,0,0,ARCW,ARCH,'#000'); arcTxt(x,'HALL OF FAME',112,22,G.col[0],2,'c'); arcTxt(x,G.nm,112,46,G.col[2],1,'c'); if(src) arcTxt(x,src,112,58,'#8a8aa0',1,'c');
  arcTxt(x,'RANK',28,80,'#ffffff'); arcTxt(x,'SCORE',124,80,'#ffffff',1,'r'); arcTxt(x,'NAME',140,80,'#ffffff');
  const C=['#ff4040','#ffb840','#ffe14d','#3fe08f','#3fd0ff','#7f8cff','#c56bff','#ff6fd0','#ffffff','#9aa0b4'], RK1=['1ST','2ND','3RD','4TH','5TH','6TH','7TH','8TH','9TH','10TH'];
  if(L==='load'){ arcTxt(x,'LOADING...',112,150,'#8a8aa0',1,'c'); return; } if(L==='err'){ arcTxt(x,'NO CONNECTION',112,150,'#ff4040',1,'c'); return; }
  for(let i=0;i<10;i++){ const e=L[i], y=96+i*15, me=i===hi||e&&e.me, c=me?((t>>3)&1?'#ffffff':G.col[0]):C[i];
    arcTxt(x,RK1[i],28,y,c); if(e){ arcTxt(x,String(e.s),124,y,c,1,'r'); arcTxt(x,String(e.n).slice(0,9),140,y,c); } else arcTxt(x,'-----',124,y,'#3a3a48',1,'r'); } }

// ================= high scores: this device, and online when the game has a scoreboard service =================
const ARCLS='heatsix-arcade', ARCHN=['GORD','KAYLA','PERMIT','DAVE','RAJ','MEI','TOMMY','LISA','BOBBY','ZED'];
const ARCHS={'arc-maze':[12000,9600,8200,7100,6000,5000,4000,3000,2000,1000],'arc-siege':[6400,5200,4400,3600,3000,2400,1800,1300,900,500],
  'arc-dash':[9000,7600,6200,5200,4300,3500,2700,2000,1400,800],'arc-crush':[8000,6600,5400,4400,3600,2800,2100,1500,1000,500]};
const ARCB=(()=>{ let o=null; try{ o=JSON.parse(localStorage.getItem(ARCLS)||'null'); }catch(e){} if(!o||typeof o!=='object') o={};
  o.v=1; if(!o.b||typeof o.b!=='object') o.b={}; if(!o.pb||typeof o.pb!=='object') o.pb={}; if(!o.won||typeof o.won!=='object') o.won={}; if(typeof o.nm!=='string') o.nm=''; return o; })();
function arcSaveB(){ try{ localStorage.setItem(ARCLS,JSON.stringify(ARCB)); }catch(e){} }
function arcBoard(id){ const L=ARCB.b[id]; if(Array.isArray(L)) return L; return (ARCHS[id]||[]).map((s,i)=>({n:ARCHN[(i*3+id.length)%ARCHN.length],s,t:0,h:1})); }
const ARCNC=' ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789.-!';
const arcClean=s=>{ let t=String(s||'').toUpperCase().split('').filter(c=>ARCNC.includes(c)).join('').replace(/\s+/g,' ').trim(); if(t.length>8) t=t.replace(/ /g,''); return t.slice(0,8); };
function arcHC(){ const H=window.HSCOM; return H&&typeof H.lbTop==='function'&&typeof H.lbSubmit==='function'?H:null; }
function arcOnline(){ const H=arcHC(); if(!H) return false; try{ return typeof H.online!=='function'||!!H.online(); }catch(e){ return false; } }
function arcDefName(){ let n=''; const H=window.HSCOM; try{ if(H&&typeof H.name==='function') n=arcClean(H.name()); }catch(e){} if(!n) n=arcClean(ARCB.nm);
  if(!n) try{ n=arcClean(typeof netMyName==='function'?netMyName():''); }catch(e){} return n||'DEV'; }
const arcTO=(p,ms)=>Promise.race([p,new Promise((_,no)=>setTimeout(()=>no(new Error('timeout')),ms))]);
function arcLbFetch(id,force){ if(!arcOnline()) return; const H=arcHC(), o=ARCM.ol[id]||(ARCM.ol[id]={st:'',L:[],t:0}); if(o.st==='load'||!force&&o.st==='ok'&&Date.now()-o.t<30000) return; o.st='load';
  arcTO(Promise.resolve(H.ready).then(()=>H.lbTop(id,10)),7000).then(L=>{ o.st='ok'; o.t=Date.now(); o.L=(Array.isArray(L)?L:[]).slice(0,10).map(e=>({n:String(e&&e.name||'?').slice(0,16),s:Math.max(0,+(e&&e.score)||0),t:e&&e.t,me:!!(e&&e.me)})); arcSide(); },
    ()=>{ o.st='err'; o.t=Date.now(); arcSide(); }); }
function arcLbSend(id,score,meta){ if(!arcOnline()||!(score>0)) return; const H=arcHC();
  arcTO(Promise.resolve(H.ready).then(()=>H.lbSubmit(id,score,meta)),9000).then(()=>arcLbFetch(id,true),()=>{}); }

// ================= sound: a little synth for the games (it follows the volume settings) =================
const ARCA={g:null,nb:null};
const arcVol=()=>muted?0:((SETT.vol==null?80:SETT.vol)/100)*((SETT.sfx==null?90:SETT.sfx)/100);
function arcAC(){ if(!AC) initAudio(); if(!AC) return null; if(AC.state==='suspended') try{ AC.resume(); }catch(e){} if(!ARCA.g){ ARCA.g=AC.createGain(); ARCA.g.connect(AC.destination); } ARCA.g.gain.value=arcVol()*.55; return AC; }
const arcAu={
  t(f,d,type,v,to,dl){ const A=arcAC(); if(!A||!arcVol()) return; try{ const t=A.currentTime+(dl||0), o=A.createOscillator(), g=A.createGain(); o.type=type||'square'; o.frequency.setValueAtTime(Math.max(20,f),t);
    if(to) o.frequency.exponentialRampToValueAtTime(Math.max(20,to),t+d); g.gain.setValueAtTime(v||.06,t); g.gain.exponentialRampToValueAtTime(.0005,t+d); o.connect(g).connect(ARCA.g); o.start(t); o.stop(t+d+.03); }catch(e){} },
  n(d,v,cut,dl,hp){ const A=arcAC(); if(!A||!arcVol()) return; try{ if(!ARCA.nb){ const b=ARCA.nb=A.createBuffer(1,A.sampleRate|0,A.sampleRate), q=b.getChannelData(0); for(let i=0;i<q.length;i++) q[i]=Math.random()*2-1; }
    const t=A.currentTime+(dl||0), s=A.createBufferSource(), f=A.createBiquadFilter(), g=A.createGain(); s.buffer=ARCA.nb; f.type=hp?'highpass':'lowpass'; f.frequency.value=cut||3000;
    g.gain.setValueAtTime(v||.08,t); g.gain.exponentialRampToValueAtTime(.0005,t+d); s.connect(f).connect(g).connect(ARCA.g); s.start(t,Math.random()*.5); s.stop(t+d+.03); }catch(e){} },
  m(seq,sp,type,v){ let t=0; for(const w of String(seq).split(' ')){ const [nt,l]=w.split(':'), L=(+l||1)*sp; if(nt!=='-'){ const f=ARCNOTE(nt); if(f) this.t(f,L*.9,type,v,0,t); } t+=L; } } };
function arcAmbient(dt){ ARCX.amb-=dt; if(ARCX.amb>0) return; ARCX.amb=.3+Math.random()*1.1; const k=(SETT.amb==null?75:SETT.amb)/100*.5, r=Math.random(), f=n=>200*Math.pow(2,Math.floor(Math.random()*n)/6);
  if(r<.34) arcAu.t(f(18),.04+Math.random()*.06,Math.random()<.5?'square':'triangle',.014*k);
  else if(r<.5) arcAu.m(['C5:1 E5:1 G5:1 C6:2','G5:1 E5:1 C5:2','A4:1 C5:1 E5:1 A5:2','E5:1 D5:1 C5:1 G4:2','C6:1 B5:1 A5:1 G5:1 F5:1 E5:2'][Math.random()*5|0],.05,'square',.011*k);
  else if(r<.62) arcAu.n(.25,.016*k,1100); else if(r<.76) arcAu.t(1700,.12,'sawtooth',.008*k,300);
  else if(r<.88){ arcAu.t(2600,.05,'triangle',.016*k); arcAu.t(3300,.08,'sine',.012*k,0,.04); } else arcAu.t(110,.18,'triangle',.02*k,80); }

// ================= the machine you're playing =================
const ARCM={on:false,fly:null,S:null,c:null,G:null,g:null,demo:null,mode:'',pg:0,pt:0,acc:0,cred:0,hold:0,sel:0,run:false,nm:[],cur:0,nT:0,hl:-1,hlB:'',tab:'dev',ol:{},rp:0,out:[],hp0:100,t:0,fr:0,ret:'',msgT:0};
const ARCKEY={}, ARCKD={}, ARCIN={v:{},p:{},e:{},n:0};
function arcPoll(){ const k=ARCKEY, d=ARCKD, gp=getPad(), B=i=>!!(gp&&gp.buttons[i]&&gp.buttons[i].pressed), ax=gp&&Math.abs(gp.axes[0]||0)>.35?gp.axes[0]:0, ay=gp&&Math.abs(gp.axes[1]||0)>.35?gp.axes[1]:0;
  if(gp&&(gp.buttons.some(b=>b&&b.pressed)||ax||ay)){ setInput('pad'); if(typeof cmPoke==='function') cmPoke(); } // cmPoke: playing a machine on a controller isn't AFK (js/50-community.js)
  const K=c=>!!(k[c]||d[c]), nm=ARCM.mode==='name', v=ARCIN.v, p=ARCIN.p;
  for(const q in v) p[q]=v[q];
  v.u=K('ArrowUp')||!nm&&K('KeyW')||B(12)||ay<-.5; v.d=K('ArrowDown')||!nm&&K('KeyS')||B(13)||ay>.5; v.l=K('ArrowLeft')||!nm&&K('KeyA')||B(14)||ax<-.5; v.r=K('ArrowRight')||!nm&&K('KeyD')||B(15)||ax>.5;
  v.a=!nm&&(K('Space')||K('Enter')||K('NumpadEnter')||K('KeyZ')||K('KeyJ'))||B(0); v.b=B(1); v.s=B(9); v.x=B(2)||B(3)||B(4)||B(5); v.pb=B(1);
  ARCIN.ax=gp?(Math.abs(gp.axes[0]||0)>.15?gp.axes[0]:0):0;
  for(const q in v) ARCIN.e[q]=v[q]&&!p[q];
  for(const c in d) delete d[c]; }
// one tick of controls for the game: held, just pressed (first tick of the frame only), how long held, the stick
function arcTickIn(first){ const I=ARCX.gI||(ARCX.gI=Object.assign({},ARCI0,{uh:0,dh:0,lh:0,rh:0})), v=ARCIN.v, e=ARCIN.e;
  I.u=!!v.u; I.d=!!v.d; I.l=!!v.l; I.r=!!v.r; I.a=!!v.a; I.up=first&&!!e.u; I.dp=first&&!!e.d; I.lp=first&&!!e.l; I.rp=first&&!!e.r; I.ap=first&&!!e.a; I.ax=ARCIN.ax||0;
  I.uh=v.u?I.uh+1:0; I.dh=v.d?I.dh+1:0; I.lh=v.l?I.lh+1:0; I.rh=v.r?I.rh+1:0; return I; }
// in a game, the keyboard is the machine's: nothing else in the city hears it
addEventListener('keydown',e=>{ if(state!=='arcade') return; if(/^F\d+$/.test(e.code)||e.ctrlKey||e.metaKey||e.altKey){ e.stopImmediatePropagation(); return; } e.preventDefault(); e.stopImmediatePropagation(); setInput('kb'); ARCKEY[e.code]=true; if(!e.repeat) ARCKD[e.code]=true; arcKey(e); },true);
addEventListener('keyup',e=>{ if(state!=='arcade') return; e.stopImmediatePropagation(); ARCKEY[e.code]=false; },true);
addEventListener('blur',()=>{ for(const c in ARCKEY) ARCKEY[c]=false; if(state==='arcade'&&ARCM.mode==='play') arcPause(true); });
addEventListener('gamepaddisconnected',()=>{ if(state==='arcade'&&ARCM.mode==='play') arcPause(true); });
function arcKey(e){ const M=ARCM, c=e.code;
  if(M.mode==='name'){ if(e.repeat&&c!=='Backspace') return;
    if(c==='Enter'||c==='NumpadEnter'||c==='Escape'){ arcNameDone(); return; }
    if(M.fresh&&(c==='Backspace'||e.key&&e.key.length===1)){ M.fresh=false; M.nm=M.nm.map(()=>' '); M.cur=0; if(c==='Backspace') return; }
    if(c==='Backspace'){ if(M.nm[M.cur]!==' '&&M.cur===M.nm.length-1) M.nm[M.cur]=' '; else { M.cur=Math.max(0,M.cur-1); M.nm[M.cur]=' '; } arcAu.t(300,.04,'square',.04); return; }
    const ch=e.key&&e.key.length===1?e.key.toUpperCase():''; if(ch&&ARCNC.includes(ch)){ M.nm[M.cur]=ch; M.cur=Math.min(7,M.cur+1); arcAu.t(880,.04,'square',.04); } return; }
  if(e.repeat) return;
  if(c==='KeyN'){ muted=!muted; arcMsg(muted?'Sound off':'Sound on'); return; }
  if(c==='Tab'){ arcTab(); return; }
  if(c==='Escape'||c==='KeyP'){ if(M.mode==='play') arcPause(true); else if(M.mode==='pause'&&M.ret==='play') arcPause(false); else if(M.mode==='pause') arcLeave(); else if(c==='Escape'&&M.mode!=='coin') arcLeave(); } }

// ---- walking up, the camera moving in, and the screen taking over ----
function arcNear(){ const S=shopIn&&shopIn.k==='arcade'?shopIn:null; if(!S||!S.arc||P.mode!=='foot'||P.fly||P.zone) return null; let best=null, bd=.78;
  for(const L of [S.arc.L,S.arc.X]) for(const o of L){ const d=hyp(P.x-o.sx,P.z-o.sz); if(d<bd&&Math.abs(angDiff(P.h,o.h))<1.4){ bd=d; best=o; } } return best; }
function arcStart(c){ if(ARCM.fly||ARCM.on) return; if(P.cash<ARCPRICE){ toast(`A game is $${ARCPRICE}. You don't have it.`,'red'); return; }
  const v=new THREE.Vector3(); camera.getWorldDirection(v); const sy=1.365, sx=c.wx+c.fx*.106, sz=c.wz+c.fz*.106, rx=c.fz, rz=-c.fx;
  ARCM.fly={c,t:0,p0:camera.position.clone(),l0:camera.position.clone().addScaledVector(v,4),p1:new THREE.Vector3(c.wx+c.fx*1.5+rx*.32,1.9,c.wz+c.fz*1.5+rz*.32),l1:new THREE.Vector3(sx,sy,sz),x0:P.x,z0:P.z,h0:P.h,shown:false};
  ARCM.hp0=P.hp; P.aiming=false; P.dbAim=false; P.moving=false; arcAu.t(660,.06,'square',.04); }
function arcFly(dt){ const F=ARCM.fly, c=F.c; F.t+=dt; const k=Math.min(1,F.t/.55), e=k*k*(3-2*k);
  P.x=F.x0+(c.sx-F.x0)*e; P.z=F.z0+(c.sz-F.z0)*e; P.h=F.h0+angDiff(F.h0,c.h)*e; P.moving=false; P.spd=0;
  if(P.hp<ARCM.hp0-.5||P.lock>0||WA.stars>0){ ARCM.fly=null; arcHideNow(); return; }
  if(!F.shown&&F.t>=.3){ F.shown=true; arcShow(c); }
  if(k>=1){ ARCM.fly=null; resolve(P,.3); arcEnter(c); } }
function arcCam(){ const F=ARCM.fly; if(!F) return null; const k=Math.min(1,F.t/.55), e=k*k*(3-2*k), p=F.p0.clone().lerp(F.p1,e), l=F.l0.clone().lerp(F.l1,e); return {pos:[p.x,p.y,p.z],look:[l.x,l.y,l.z],fov:58-8*e}; }

// ---- the screen (built on first use) ----
const ARCU={};
function arcDom(){ if(ARCU.v) return; const d=document.createElement('div'); d.id='arcv'; d.hidden=true;
  d.innerHTML='<div class="abg"></div><div class="abox"><div class="acab"><div class="amq"><canvas id="arcMq" width="472" height="80"></canvas></div>'+
    '<div class="abz"><canvas id="arcBz" width="200" height="248"></canvas><canvas id="arcGl" width="14" height="18"></canvas><div class="acrt"><canvas id="arcC" width="224" height="288"></canvas><i class="ascan"></i><i class="aglass"></i><div class="apm" id="arcPM" hidden></div></div></div>'+
    '<div class="acp"><div class="astk"><i id="arcStk"></i></div><div class="abtn"><b id="arcBa">A</b><b id="arcBb">B</b></div><div class="acoin"><div class="aslot" id="arcSlot" title="Insert a toonie"><i></i></div><div class="aled" id="arcLed">CREDIT 0</div><small>$2 · TOONIES ONLY</small></div></div></div>'+
    '<div class="aside panel"><div class="ak" id="arcAk"></div><h2 id="arcT"></h2><p class="ad" id="arcD"></p><div class="aw"><span>One game</span><b>$2</b><span>You have</span><b id="arcCash"></b></div>'+
    '<div class="ath"><span>High scores</span><div class="atabs" id="arcTabs"></div></div><ol class="alb" id="arcLb"></ol><div class="amsg" id="arcMsg"></div><div class="akeys" id="arcK"></div></div></div>'+
    '<div class="ahelp panel" id="arcH"></div><div class="aquit panel" id="arcQ"><svg viewBox="0 0 36 36"><circle cx="18" cy="18" r="15"/></svg><span>Leaving the machine</span></div><div class="acn" id="arcCoin"></div><button class="ax" id="arcX" type="button" aria-label="Leave">&#x2715;</button>';
  document.body.appendChild(d); ARCU.v=d; for(const id of ['Mq','Bz','Gl','C','PM','Stk','Ba','Bb','Slot','Led','Ak','T','D','Cash','Tabs','Lb','Msg','K','H','Q','Coin','X']) ARCU[id]=d.querySelector('#arc'+id);
  ARCU.cx=ARCU.C.getContext('2d'); ARCU.cx.imageSmoothingEnabled=false; ARCU.gx=ARCU.Gl.getContext('2d'); ARCU.gx.imageSmoothingEnabled=true; ARCU.qc=ARCU.Q.querySelector('circle');
  ARCU.Slot.addEventListener('click',()=>{ if(state==='arcade') arcCoin(); }); ARCU.X.addEventListener('click',()=>{ if(state==='arcade') arcLeave(); });
  ARCU.Tabs.addEventListener('click',e=>{ const b=e.target.closest('b'); if(b&&b.dataset.t!==ARCM.tab) arcTab(); });
  ARCU.PM.addEventListener('click',e=>{ const b=e.target.closest('b'); if(b){ ARCM.sel=+b.dataset.i; arcPick(); } }); }
function arcShow(c){ arcDom(); const S=c.S, G=ARCG[c.g], v=ARCU.v, T=arcTh(S);
  v.style.setProperty('--c0',G.col[0]); v.style.setProperty('--c1',G.col[1]); v.style.setProperty('--c2',G.col[2]); v.style.setProperty('--side',G.side); v.style.setProperty('--trim',G.trim); v.style.setProperty('--glow',arcRgba(G.col[0],.28)); v.style.setProperty('--neon',T.n[0]);
  arcMqDraw(ARCU.Mq.getContext('2d'),G,472,80); arcBzDraw(ARCU.Bz.getContext('2d'),G);
  ARCU.Ak.textContent=S.nm+' · '+(S.t||'').split(' · ')[0]; ARCU.T.textContent=G.short; ARCU.D.textContent=G.help; ARCU.Msg.textContent=''; ARCU.PM.hidden=true; ARCU.Led.textContent='CREDIT 0';
  ARCM.G=G; ARCM.tab=arcOnline()?'on':'dev'; ARCM.hl=-1; G.title(ARCU.cx,0); v.hidden=false; v.classList.remove('on'); void v.offsetWidth; v.classList.add('on'); arcSide(); }
function arcHideNow(){ if(!ARCU.v) return; ARCU.v.classList.remove('on'); ARCU.v.hidden=true; }
// the frame around the screen: the game's colours and a few of its characters
function arcBzDraw(x,G){ x.imageSmoothingEnabled=false; arcR(x,0,0,200,248,'#07070b'); const W=200,H=248;
  for(let i=0;i<3;i++){ x.fillStyle=G.col[i]; for(const [a,b,sx,sy] of [[0,0,1,1],[W,H,-1,-1]]){ x.beginPath(); x.moveTo(a,b+sy*(34+i*9)); x.lineTo(a+sx*(34+i*9),b); x.lineTo(a+sx*(39+i*9),b); x.lineTo(a,b+sy*(39+i*9)); x.fill(); } }
  arcR(x,13,13,174,222,G.trim); arcR(x,14,14,172,220,'#000');
  const I=G.ico(); I.forEach((s,i)=>{ const px=Math.round(24+i*(152/Math.max(1,I.length-1))-s.width/2); x.drawImage(s,px,Math.round(241.5-s.height/2)); });
  arcTxt(x,'1 OR 2 PLAYERS · $2',100,3,G.trim,1,'c',6); }
// the side panel: price, your money, the scores, the controls
function arcK(a){ const pad=inputMode==='pad', L=pad?{a:'A',b:'B',s:'Menu',x:'X'}:{a:'Space',b:'Esc',s:'Esc',x:'Tab'}; const l=L[a]; return `<kbd class="${pad?'pad pad-'+l:''}">${l}</kbd>`; }
function arcSide(){ if(!ARCU.v||!ARCM.G) return; const G=ARCM.G, M=ARCM, on=!!arcHC();
  ARCU.Cash.textContent=money(P.cash);
  ARCU.Tabs.innerHTML=on?`<b data-t="on" class="${M.tab==='on'?'on':''}">Online</b><b data-t="dev" class="${M.tab==='dev'?'on':''}">This device</b>`:'';
  const L=arcList(), me=M.hlB===G.board&&M.tab==='dev'?M.hl:-1;
  ARCU.Lb.innerHTML=L==='load'?'<li><i></i><span>Loading…</span><span></span></li>':L==='err'?'<li><i></i><span>Couldn\'t reach the scoreboard</span><span></span></li>':
    L.slice(0,10).map((e,i)=>`<li class="${i===me||e.me?'me':''}"><i>${i+1}</i><span></span><b>${(+e.s).toLocaleString('en-CA')}</b></li>`).join('')||'<li><i></i><span>No scores yet. Be the first.</span><span></span></li>';
  if(Array.isArray(L)) [...ARCU.Lb.children].forEach((li,i)=>{ if(L[i]) li.children[1].textContent=L[i].n; });
  const pad=inputMode==='pad', pb=ARCB.pb[G.board];
  ARCU.K.innerHTML=(pad?[['D-pad / stick','Move'],['<kbd class="pad pad-A">A</kbd>','Fire · start'],['<kbd class="pad">Menu</kbd>','Pause'],['Hold <kbd class="pad pad-B">B</kbd>','Leave']]:
    [['<kbd>←</kbd><kbd>→</kbd><kbd>↑</kbd><kbd>↓</kbd> or WASD','Move'],['<kbd>Space</kbd> or <kbd>Enter</kbd>','Fire · start'],['<kbd>Esc</kbd>','Pause'],['Hold <kbd>Esc</kbd>','Leave']]).map(r=>`<div><span>${r[0]}</span><em>${r[1]}</em></div>`).join('')+
    (pb?`<div><span>Your best</span><em class="apb">${pb.toLocaleString('en-CA')}</em></div>`:'');
  ARCU.Ba.textContent=pad?'A':'␣'; ARCU.Bb.textContent=pad?'B':'X'; arcHelp(); }
function arcList(){ const M=ARCM, id=M.G.board; if(M.tab==='on'&&arcHC()){ const o=M.ol[id]; if(!o||o.st==='load'||o.st==='') return 'load'; if(o.st==='err') return 'err'; return o.L; } return arcBoard(id); }
function arcHelp(){ if(!ARCU.H) return; const M=ARCM, m=M.mode; let h='';
  if(m==='attract'||m==='done') h=`${arcK('a')} Insert coin · $2 &nbsp; ${inputMode==='pad'?arcK('b'):arcK('b')} Leave`+(arcHC()?` &nbsp; ${arcK('x')} Online / this device`:'');
  else if(m==='coin') h='Coin in…';
  else if(m==='play') h=`${arcK('s')} Pause &nbsp; Hold ${arcK('b')} to leave`;
  else if(m==='pause') h=`${arcK('a')} Choose &nbsp; ${arcK('b')} Back`;
  else if(m==='name') h=inputMode==='pad'?'↑ ↓ letter · ← → move · <kbd class="pad pad-A">A</kbd> next · <kbd class="pad">Menu</kbd> done':'Type your name · <kbd>←</kbd><kbd>→</kbd> move · <kbd>Enter</kbd> done';
  if(h!==ARCU.H._h){ ARCU.H._h=h; ARCU.H.innerHTML=h; } }
function arcMsg(t){ if(ARCU.Msg){ ARCU.Msg.textContent=t; ARCM.msgT=4; } }
function arcTab(){ if(!arcHC()) return; ARCM.tab=ARCM.tab==='on'?'dev':'on'; if(ARCM.tab==='on') arcLbFetch(ARCM.G.board); arcAu.t(700,.04,'square',.04); arcSide(); if(ARCM.mode==='attract'){ ARCM.pg=1; ARCM.pt=0; } }

// ---- the attract loop, the coin, the game ----
function arcEnter(c){ const M=ARCM; if(state!=='play'){ arcHideNow(); return; }
  Object.assign(M,{on:true,c,S:c.S,G:ARCG[c.g],mode:'attract',pg:0,pt:0,t:0,fr:0,acc:0,hold:0,hl:-1,hlB:'',rp:0,rec:0,g:null,ret:'',sel:0,q:null});
  M.out.length=0; state='arcade'; msRelease(); for(const k in keys) keys[k]=false; for(const k in ARCKEY) ARCKEY[k]=false; for(const k in ARCKD) delete ARCKD[k];
  arcPoll(); arcPoll(); /* buttons already held don't count as presses */
  try{ if(typeof closePhone==='function') closePhone(); }catch(e){}
  arcMute(true); if(arcOnline()) arcLbFetch(M.G.board); arcSide(); }
// the city goes quiet while you play (your machine's sounds use their own channel)
function arcMute(on){ try{ if(AC&&master) master.gain.setTargetAtTime(on?0:(muted?0:.22*(SETT.vol==null?1:SETT.vol/100)),AC.currentTime,.05); }catch(e){} if(window.HSAudio) try{ on?HSAudio.suspend():HSAudio.resume(); }catch(e){} }
const ARCINST={}, ARCDEMO={};
const arcInst=(k,au)=>(au?ARCINST:ARCDEMO)[k]||((au?ARCINST:ARCDEMO)[k]=ARCG[k].make(au||ARCAU0));
const ARCRK=['1ST','2ND','3RD','4TH','5TH','6TH','7TH','8TH','9TH','10TH'];
// the whole machine, once a frame while state is 'arcade'
function arcStep(dt){ const M=ARCM, G=M.G; if(!M.on||!G){ arcLeave(); return; } arcPoll(); const v=ARCIN.v, e=ARCIN.e, x=ARCU.cx; M.t+=dt; M.fr++;
  if(M.msgT>0&&(M.msgT-=dt)<=0) ARCU.Msg.textContent='';
  if(P.lock>0||P.hp<=0){ arcLeave(); return; }
  const hb=(v.pb||ARCKEY.Escape)&&(M.mode==='play'||M.mode==='pause'||M.mode==='coin'); M.hold=hb?M.hold+dt:0; arcRing(M.hold); if(M.hold>=1){ arcLeave(); return; }
  if(M.mode==='attract'){
    if(e.a||e.s){ arcCoin(); } else if(e.b){ arcLeave(); return; } else if(e.x) arcTab();
    else if(e.l||e.r){ M.pg=M.pg===1?0:1; M.pt=0; arcAu.t(520,.03,'square',.03); }
    if(M.mode==='attract'){ M.pt+=dt; arcAttract(x,dt); } }
  else if(M.mode==='coin'){ M.pt+=dt; if(!M.clk&&M.pt>=.62){ M.clk=true; arcClink(); } arcTitleCoin(x); if(M.pt>=1.15) arcBegin(); }
  else if(M.mode==='play'){ const g=M.g; if(e.s){ arcPause(true); } else { M.acc+=dt; let n=0; while(M.acc>=1/60&&n<4){ M.acc-=1/60; g.step(arcTickIn(n===0)); n++; if(g.over) break; } if(n>=4) M.acc=0; }
    if(M.mode==='play'){ g.draw(x); if(g.over) arcOver(); } }
  else if(M.mode==='pause'){ if(e.u||e.d){ M.sel=(M.sel+(e.d?1:2))%3; arcAu.t(600,.03,'square',.04); arcPM(); } if(e.a) arcPick(); else if(e.b||e.s) arcPause(false); }
  else if(M.mode==='name'){ arcNamePad(e,v,dt); if(M.mode==='name') arcNameDraw(x); }
  else if(M.mode==='done'){ M.pt+=dt; arcDoneDraw(x); if(M.pt>.6&&(e.a||e.s)){ M.mode='attract'; M.pg=1; M.pt=0; arcCoin(); } else if(M.pt>4.5){ M.mode='attract'; M.pg=1; M.pt=0; } else if(e.b){ arcLeave(); return; } }
  if(M.mode==='attract'&&M.pg!==2) arcAmbient(dt*.6);
  if(M.fr%5===0) ARCU.gx.drawImage(ARCU.C,0,0,14,18);
  const sk=`translate(${(v.r?1:0)-(v.l?1:0)}em,${(v.d?1:0)-(v.u?1:0)}em)`; if(sk!==ARCU.sk){ ARCU.sk=sk; ARCU.Stk.style.transform=sk; }
  if(!!v.a!==ARCU.ba){ ARCU.ba=!!v.a; ARCU.Ba.classList.toggle('dn',ARCU.ba); } if(!!(v.b||v.pb)!==ARCU.bb){ ARCU.bb=!!(v.b||v.pb); ARCU.Bb.classList.toggle('dn',ARCU.bb); }
  if(M.fr%15===0){ ARCU.Cash.textContent=money(P.cash); arcHelp(); } }
function arcRing(h){ if(!ARCU.Q) return; const on=h>.22; if(on!==ARCU.qo){ ARCU.qo=on; ARCU.Q.classList.toggle('on',on); } if(on) ARCU.qc.style.strokeDashoffset=String(94.25*(1-Math.min(1,h))); }
// attract mode: the title, the high scores, then the machine playing itself
function arcAttract(x,dt){ const M=ARCM, G=M.G, k=ARCK.find(q=>ARCG[q]===G);
  if(M.pg===0){ if(M.pt>7){ M.pg=1; M.pt=0; } }
  else if(M.pg===1){ if(M.pt>(M.hl>=0&&M.hlB===G.board?10:6.5)){ M.pg=2; M.pt=0; M.acc=0; arcInst(k).start(true); M.hl=-1; } }
  else if(M.pg===2){ const d=arcInst(k); M.acc+=dt; let n=0; while(M.acc>=1/60&&n<4){ M.acc-=1/60; d.step(ARCX.I); n++; } if(n>=4) M.acc=0; if(d.over||M.pt>24){ M.pg=0; M.pt=0; } }
  const tk=Math.round(M.pt*60);
  if(M.pg===0) G.title(x,tk); else if(M.pg===1) arcScoresDraw(x,G,arcList(),M.hlB===G.board&&M.tab==='dev'?M.hl:-1,M.fr,M.tab==='on'&&arcHC()?'ONLINE':'THIS MACHINE');
  else { arcInst(k).draw(x); arcR(x,64,128,96,22,'rgba(0,0,0,.75)'); arcTxt(x,(M.fr>>5)&1?'INSERT COIN':'DEMO PLAY',112,135,(M.fr>>5)&1?G.col[0]:'#ffffff',1,'c'); return; }
  if((M.fr>>5)&1) arcTxt(x,'INSERT COIN',112,266,'#ffffff',1,'c'); arcTxt(x,'CREDIT 0',112,278,'#8a8aa0',1,'c'); }
function arcTitleCoin(x){ const M=ARCM, G=M.G; G.title(x,600); arcR(x,0,252,224,36,'#000'); arcTxt(x,'PUSH START',112,260,(M.fr>>3)&1?G.col[0]:'#ffffff',1,'c'); arcTxt(x,'CREDIT 1',112,276,M.pt>.62&&(M.fr>>3)&1?'#ffffff':G.col[1],1,'c'); }
// the coin: from your pocket to the slot, a clink, CREDIT 1
function arcCoin(){ const M=ARCM; if(M.mode!=='attract') return;
  if(P.cash<ARCPRICE){ arcMsg(`A game is $${ARCPRICE}. You have ${money(P.cash)}.`); arcAu.t(150,.22,'square',.07); arcAu.t(110,.3,'square',.06,0,.12); return; }
  P.cash-=ARCPRICE; if(ONL.on) opSoon(); hudT=0; M.mode='coin'; M.pt=0; ARCU.Cash.textContent=money(P.cash); arcCoinFly(); arcSide(); }
function arcCoinFly(){ const c=ARCU.Coin, s=ARCU.Slot.getBoundingClientRect(), tx=s.left+s.width/2-17, ty=s.top+s.height/2-17, sx=Math.min(innerWidth-60,tx+Math.max(160,innerWidth*.16)), sy=innerHeight+30;
  arcAu.n(.08,.05,6000,0,true);
  if(c.animate) c.animate([{transform:`translate(${sx}px,${sy}px) rotate(0deg) scale(1.2)`,opacity:1},{transform:`translate(${(sx+tx)/2}px,${ty-120}px) rotate(320deg) scale(1.1)`,opacity:1,offset:.45},
    {transform:`translate(${tx}px,${ty-26}px) rotate(540deg) scale(1)`,opacity:1,offset:.78},{transform:`translate(${tx}px,${ty}px) rotate(540deg) scale(.15,1)`,opacity:1,offset:.93},{transform:`translate(${tx}px,${ty+6}px) rotate(540deg) scale(.08,.9)`,opacity:0}],
    {duration:720,easing:'cubic-bezier(.3,.1,.4,1)',fill:'forwards'});
  ARCM.clk=false; }
function arcClink(){ arcAu.t(2637,.09,'triangle',.07); arcAu.t(3520,.16,'sine',.05,0,.05); arcAu.n(.05,.04,2500,0,true); arcAu.t(392,.06,'square',.03,0,.25); arcAu.t(523,.12,'square',.04,0,.31);
    ARCU.Slot.classList.remove('hit'); void ARCU.Slot.offsetWidth; ARCU.Slot.classList.add('hit'); ARCU.Led.textContent='CREDIT 1'; ARCU.Led.classList.add('on'); }
function arcBegin(){ const M=ARCM, G=M.G, k=ARCK.find(q=>ARCG[q]===G), g=M.g=arcInst(k,arcAu); g.start(false);
  const L=arcBoard(G.board), o=M.ol[G.board]; g.hi=Math.max(L[0]?L[0].s:0,ARCB.pb[G.board]||0,o&&o.st==='ok'&&o.L[0]?o.L[0].s:0);
  M.mode='play'; M.acc=0; M.plays=(M.plays||0)+1; ARCU.Led.textContent='CREDIT 0'; ARCU.Led.classList.remove('on'); arcSide(); }
// pause: Resume · End game · Leave the machine
function arcPause(on){ const M=ARCM; if(on){ if(M.mode!=='play') return; M.mode='pause'; M.ret='play'; M.sel=0; arcAu.t(330,.08,'square',.05); arcAu.t(247,.1,'square',.05,0,.08); M.g.draw(ARCU.cx); arcR(ARCU.cx,0,0,ARCW,ARCH,'rgba(0,0,0,.45)'); arcPM(); }
  else { if(M.mode!=='pause') return; M.mode='play'; M.ret=''; M.acc=0; ARCU.PM.hidden=true; arcAu.t(392,.08,'square',.05); } arcHelp(); }
function arcPM(){ const M=ARCM, L=['Resume','End game','Leave the machine'], S=['','Your score still counts','This game won\'t count']; ARCU.PM.hidden=false;
  ARCU.PM.innerHTML='<h3>PAUSED</h3>'+L.map((t,i)=>`<b data-i="${i}" class="${i===M.sel?'on':''}">${t}<small>${S[i]}</small></b>`).join(''); }
function arcPick(){ const M=ARCM; if(M.mode!=='pause') return; arcAu.t(780,.05,'square',.05); const s=M.sel; ARCU.PM.hidden=true;
  if(s===0) arcPause(false); else if(s===1){ M.mode='play'; arcOver(); } else arcLeave(); }
// game over: personal best, a place in the top ten (enter your name), the online board, rewards
function arcOver(){ const M=ARCM, G=M.G, g=M.g, s=Math.max(0,Math.floor(g.score||0)), id=G.board, pb0=ARCB.pb[id]||0, pb=s>pb0; ARCU.PM.hidden=true;
  if(pb) ARCB.pb[id]=s; ARCB.plays=(ARCB.plays||0)+1; arcSaveB();
  if(ONL.on&&s>0){ const K={'arc-maze':300,'arc-siege':150,'arc-dash':250,'arc-crush':200}[id]||200; M.rp+=clamp(Math.round(s/K),2,40)+(pb&&pb0>0?20:0); }
  const L=arcBoard(id), qual=s>0&&(L.length<10||s>L[L.length-1].s), rank=L.filter(q=>q.s>=s).length;
  M.q={s,pb,pb0,qual,rank,lvl:g.lvl||1};
  if(qual){ M.mode='name'; const n=arcDefName(); M.nm=(n+'        ').slice(0,8).split(''); M.cur=Math.min(7,n.length); M.nT=45; M.rep=0; M.fresh=true; arcAu.m('G5:1 C6:1 E6:1 G6:2 E6:1 G6:3',.07,'square',.07); }
  else arcAfter(arcDefName()); arcSide(); }
function arcNamePad(e,v,dt){ const M=ARCM; M.nT-=dt; if(M.nT<=0){ arcNameDone(); return; }
  const ch=d=>{ const i=ARCNC.indexOf(M.nm[M.cur]); M.nm[M.cur]=ARCNC[(i+d+ARCNC.length)%ARCNC.length]; arcAu.t(660,.03,'square',.04); };
  if(v.u||v.d){ M.rep=(M.rep||0)+dt; if(e.u||e.d) ch(e.u?1:-1); else if(M.rep>.38){ M.rep-=.09; ch(v.u?1:-1); } } else M.rep=0;
  if(e.u||e.d||e.l||e.r||e.a||e.b) M.fresh=false;
  if(e.l&&M.cur>0){ M.cur--; arcAu.t(520,.03,'square',.04); } if(e.r&&M.cur<7){ M.cur++; arcAu.t(520,.03,'square',.04); }
  if(e.a){ if(M.cur>=7||M.nm[M.cur]===' '&&M.cur>0) arcNameDone(); else { M.cur++; arcAu.t(880,.04,'square',.04); } }
  else if(e.b){ if(M.cur>0&&M.nm[M.cur]===' ') M.cur--; M.nm[M.cur]=' '; arcAu.t(300,.04,'square',.04); }
  else if(e.s) arcNameDone(); }
function arcNameDone(){ const M=ARCM; if(M.mode!=='name') return; const q=M.q, id=M.G.board, nm=arcClean(M.nm.join(''))||arcDefName(); ARCB.nm=nm;
  const ent={n:nm,s:q.s,t:Date.now()}, L=arcBoard(id).slice(); L.push(ent); L.sort((a,b)=>b.s-a.s||(a.h?-1:0)); ARCB.b[id]=L.slice(0,10); M.hl=ARCB.b[id].indexOf(ent); M.hlB=id; arcSaveB(); arcFame();
  arcAu.m('C5:1 E5:1 G5:1 C6:3',.07,'square',.07); arcAfter(nm); }
function arcAfter(nm){ const M=ARCM, G=M.G, q=M.q, id=G.board;
  if(q.s>0) arcLbSend(id,q.s,{name:nm,lvl:q.lvl,game:G.short});
  if(q.pb&&q.s>0) M.out.push([`${G.short}: new personal best, ${q.s.toLocaleString('en-CA')}`,'gold']);
  if(M.hl===0&&M.hlB===id&&!ARCB.won[id]){ ARCB.won[id]=1; arcSaveB(); if(ONL.on) M.rec+=100; else { P.cash+=100; hudT=0; } M.out.push([`House record on ${G.short}! The arcade pays $100.`,'gold']); arcMsg('House record! The arcade pays you $100.'); }
  else if(q.pb&&q.pb0>0) arcMsg('New personal best!');
  M.mode='done'; M.pt=0; if(M.hl>=0) M.tab='dev'; arcSide(); }
function arcNameDraw(x){ const M=ARCM, G=M.G, q=M.q, t=M.fr; arcR(x,0,0,ARCW,ARCH,'#000');
  arcTxt(x,'GREAT SCORE!',112,20,G.col[0],2,'c'); arcTxt(x,'YOUR SCORE',112,52,'#ffffff',1,'c'); arcTxt(x,String(q.s),112,64,G.col[1]==='#ffffff'?G.col[2]:G.col[1],2,'c');
  arcTxt(x,'RANK '+(ARCRK[q.rank]||'')+' ON THIS MACHINE',112,90,'#ffffff',1,'c'); arcTxt(x,'ENTER YOUR NAME',112,118,G.col[2],1,'c');
  for(let i=0;i<8;i++){ const px=48+i*16, c=M.nm[i]||' ', on=i===M.cur; if(c!==' ') arcTxt(x,c,px+3,140,on&&(t>>3)&1?'#ffffff':G.col[0],2); arcR(x,px+1,158,12,2,on?((t>>3)&1?'#ffffff':G.col[0]):'#3a3a48'); }
  const pad=inputMode==='pad'; if(pad){ arcTxt(x,'↑',48+M.cur*16+5,128,'#8a8aa0'); arcTxt(x,'↓',48+M.cur*16+5,164,'#8a8aa0'); }
  if(pad){ arcTxt(x,'↑↓ LETTER   ←→ MOVE',112,194,'#ffffff',1,'c'); arcTxt(x,'A NEXT   B ERASE',112,208,'#ffffff',1,'c'); arcTxt(x,'MENU = DONE',112,222,G.col[0],1,'c'); }
  else { arcTxt(x,'TYPE YOUR NAME',112,194,'#ffffff',1,'c'); arcTxt(x,'←→ MOVE   BACKSPACE ERASE',112,208,'#ffffff',1,'c'); arcTxt(x,'ENTER = DONE',112,222,G.col[0],1,'c'); }
  arcTxt(x,'TIME '+String(Math.max(0,Math.ceil(M.nT))).padStart(2,'0'),112,250,M.nT<10&&(t>>3)&1?'#ff4040':'#8a8aa0',1,'c'); }
function arcDoneDraw(x){ const M=ARCM, G=M.G, q=M.q, t=M.fr, best=ARCB.pb[G.board]||0; arcR(x,0,0,ARCW,ARCH,'#000');
  arcTxt(x,'GAME OVER',112,60,G.col[0],2,'c'); arcTxt(x,'SCORE',112,104,'#ffffff',1,'c'); arcTxt(x,String(q.s),112,118,'#ffffff',2,'c');
  arcTxt(x,'YOUR BEST '+best,112,150,q.pb&&q.s>0?((t>>3)&1?G.col[0]:'#ffffff'):'#8a8aa0',1,'c');
  if(q.pb&&q.s>0) arcTxt(x,'NEW PERSONAL BEST!',112,166,G.col[2],1,'c'); if(M.hl===0&&M.hlB===G.board) arcTxt(x,'HOUSE RECORD! +$100',112,182,'#ffe14d',1,'c');
  if(ONL.on&&M.rp>0) arcTxt(x,'+'+M.rp+' RP WHEN YOU LEAVE',112,198,'#3fd0ff',1,'c'); if((t>>5)&1) arcTxt(x,'INSERT COIN',112,250,'#ffffff',1,'c'); }

// ---- leaving the machine: back to the city, then what you won ----
function arcLeave(){ const M=ARCM; ARCM.fly=null; if(!M.on){ arcHideNow(); return; } M.on=false; M.mode=''; M.g=null;
  if(state==='arcade') state='play'; arcMute(false); for(const k in keys) keys[k]=false; for(const k in ARCKEY) ARCKEY[k]=false; for(const k in ARCKD) delete ARCKD[k]; msRelease();
  const gp=getPad(); if(gp){ PAD.prev=gp.buttons.map(b=>b.pressed); PAD.prevV=PADN.map((_,i)=>{ const j=PADMAP[i]; return j>=0&&gp.buttons[j]?gp.buttons[j].pressed:false; }); }
  if(ARCU.v){ ARCU.v.classList.remove('on'); ARCU.PM.hidden=true; arcRing(0); if(ARCU.Coin.getAnimations) ARCU.Coin.getAnimations().forEach(a=>a.cancel()); ARCU.Led.classList.remove('on'); ARCU.Led.textContent='CREDIT 0'; setTimeout(()=>{ if(!ARCM.on&&!ARCM.fly) ARCU.v.hidden=true; },260); }
  camA=P.h; P.moving=false; hudT=0; STL.on=false;
  const out=M.out.slice(); M.out.length=0; out.forEach((o,i)=>setTimeout(()=>toast(o[0],o[1]),400+i*1300));
  if(ONL.on){ const rp=M.rp, rec=M.rec; M.rp=M.rec=0; if(rec) setTimeout(()=>onlPay(rec,'Arcade record'),300); if(rp>0) setTimeout(()=>onlRP(rp,'Arcade'),rec?1500:300); } }

// ---- the claw: $2, it goes down, it comes up (usually empty) ----
function arcClaw(o){ if(ARCM.clawT>0) return; if(P.cash<ARCPRICE){ toast(`Plush Grab is $${ARCPRICE}. You don't have it.`,'red'); return; }
  P.cash-=ARCPRICE; if(ONL.on) opSoon(); hudT=0; ARCM.clawT=2.4; ARCM.claw=o; arcAu.t(220,.9,'sawtooth',.03,330); arcAu.t(330,.8,'sawtooth',.03,180,1.0); }
function arcClawTick(dt){ if(!(ARCM.clawT>0)) return; ARCM.clawT-=dt; if(ARCM.clawT>0) return;
  if(Math.random()<.14){ toast(`Plush Grab: you won a ${pick(['raccoon','beaver','moose','Canada goose','polar bear','loon'])} plush!`,'gold'); arcAu.m('C5:1 E5:1 G5:1 C6:2',.08,'square',.06); ARCB.plush=(ARCB.plush||0)+1; arcSaveB(); }
  else { toast(pick(['The claw had it... and let go at the top.','So close. It slipped out on the way up.','The claw barely closed. Classic.','Nothing. The claw looked bored.'])); arcAu.t(330,.18,'square',.05,160); } }

// ---- the world side: building nearby arcades, the screens, the regulars, the hints ----
function arcUpdate(dt){ const cx=camera.position.x, cz=camera.position.z, up=camera.position.y<26&&camera.position.y>-5; let made=false, near=null, nd=1e9;
  for(const S of ARCS){ const A=S.arc, d=hyp(S.x-cx,S.z-cz); if(d<nd){ nd=d; near=S; }
    if(!A.G){ if(d<90&&!made){ made=true; arcBuild(S); } else continue; }
    const vis=d<62&&up; if(A.G.visible!==vis) A.G.visible=vis;
    const nv=d<60; for(const n of A.npc){ const p=n.p; if(p.g.visible!==nv){ p.g.visible=nv; p.col.h=nv?1.9:0; }
      if(nv&&d<30){ n.ph+=dt; const t=n.ph; p.AL.rotation.x=-1.08+Math.sin(t*7.3+n.k*9)*.07; p.AR.rotation.x=-1.0+Math.abs(Math.sin(t*(4+n.k*5)))*-.12; if(p.H) p.H.rotation.y=Math.sin(t*.4+n.k*6)*.12; } } }
  if(near&&nd<26&&up&&state==='play') arcScreens(dt);
  ARCX.mq.color.setScalar(.84+.16*NIGHT);
  if(shopIn&&shopIn.k==='arcade') arcAmbient(dt); arcClawTick(dt); }
function arcHint(o){ if(o.k){ if(o.k==='claw') return ARCM.clawT>0?'The claw is going down…':btnK('use')+' Plush Grab · $'+ARCPRICE; return o.hint; }
  if(o.busy) return 'Someone is on this machine. Try another one.';
  if(WA.stars>0) return 'Not with the cops after you';
  return btnK('use')+' play '+ARCG[o.g].short+' · $'+ARCPRICE; }
function arcUse(o){ if(o.k){ if(o.k==='claw') arcClaw(o); else toast(o.hint); return true; }
  if(o.busy){ say('',pick(['"Get your own machine."','"I\'m on a run here, bud."','"Two more lives. Then it\'s yours."'])); return true; }
  if(WA.stars>0){ toast('Lose the cops first. The games will wait.','red'); return true; }
  arcStart(o); return true; }
MODS.unshift({
  update(dt){ arcUpdate(dt); },
  control(dt){ if(!ARCM.fly) return false; arcFly(dt); return true; },
  camera(){ return arcCam(); },
  use(){ if(ARCM.fly||P.mode!=='foot'||P.fly||P.zone||CUT.on) return false; const o=arcNear(); return o?arcUse(o):false; },
  hint(){ if(ARCM.fly) return '-'; const o=arcNear(); return o?arcHint(o):null; },
  reset(){ if(ARCM.on||ARCM.fly) arcLeave(); ARCM.clawT=0; }
});
// pausing (or anything else) while the camera moves in just calls it off
{ const st0=step; step=function(dt,nr){ if(ARCM.fly&&state!=='play'&&state!=='arcade'){ ARCM.fly=null; arcHideNow(); } if(state==='arcade'){ if(!gfxWait(dt)){ arcStep(dt); if(stillDraw(dt,false)) gfxRender(); } return; } st0(dt,nr); }; }

// ================= rooms mode: the arcade's own shell (dark walls, a neon rail, coloured light) =================
ROOMF.arcade=function(R,S,K){ const T=arcTh(S), D=R.D, H=R.H, c0=new THREE.Color(T.n[0]), c1=new THREE.Color(T.n[1]);
  shell(R,{f:[RK.carpet,'#16122a'],w:[RK.paint,'#1b1830'],low:[RK.panel,'#120f22',1.1],c:[RK.paint,'#0e0c18'],rail:T.n[0],railK:RK.lamp,skirt:'#0b0a12'});
  for(const u of [-6.6,-2.2]) R.box(u-.04,u+.04,1.4,D-1.0,H-.07,H-.03,u<-4?T.n[0]:T.n[1],RK.lamp,0);
  R.box(2.6,8.4,11.4,11.48,H-.07,H-.03,'#ffe14d',RK.lamp,0); R.box(5.4,5.48,1.4,10.6,H-.07,H-.03,T.n[1],RK.lamp,0);
  for(const [u,v,k,c] of [[-6.6,4.5,10,c0],[-6.6,11.5,10,c0],[-2.2,6,9,c1],[-2.2,13,9,c1],[5.5,3,8,c1],[5.5,8.5,8,c0]]) R.lamp(u,v,H-.3,k,[c.r,c.g,c.b],9);
  R.lamp(5.4,12.0,H-.3,14,[1,.86,.62],10); R.lamp(3.4,6.2,H-.3,7,[.9,.95,1],8);
  doorIn(R,'#15131f'); };

// ================= the map, Places, the dev menu, the prize counter =================
GLY.joy={fill:false,p:new Path2D('M4.5 16.5h15a1.5 1.5 0 0 1 1.5 1.5v2a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 20v-2a1.5 1.5 0 0 1 1.5-1.5z M10 16.5V9.5 M10 6.5m-3 0a3 3 0 1 0 6 0a3 3 0 1 0-6 0 M16 14m-1.4 0a1.4 1.4 0 1 0 2.8 0a1.4 1.4 0 1 0-2.8 0'),d:'M4.5 16.5h15a1.5 1.5 0 0 1 1.5 1.5v2a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 20v-2a1.5 1.5 0 0 1 1.5-1.5z M10 16.5V9.5 M10 6.5m-3 0a3 3 0 1 0 6 0a3 3 0 1 0-6 0 M16 14m-1.4 0a1.4 1.4 0 1 0 2.8 0a1.4 1.4 0 1 0-2.8 0'};
BK.arcade='joy'; MIK['#e83e9c|A']='joy'; SHOPCAT.arcade='Fun'; SHOPBC.arcade='fun';
for(const p of PLACES) if(p.shop&&p.shop.k==='arcade') p.cat='Fun';
DEVI.push({t:'Teleport: the nearest arcade',close:true,f(){ let b=null, bd=1e9; for(const S of ARCS){ const d=hyp(S.fx-P.x,S.fz-P.z); if(d<bd){ bd=d; b=S; } } if(!b) return null;
  const w=toW(b,0,-2.5); return lkDevTp(w[0],w[1],Math.atan2(-b.n[0],-b.n[1]),`Outside ${b.nm}. Walk in and step up to a machine.`); }});
KINDS.arcade.menu=S=>openMenu({title:S.nm,sub:'Prize counter · snacks and the high scores',cam:shopCam(S),build:()=>{ const L=[{head:true,label:'Snacks'}];
  for(const id of ['chips','donut','slice','nachos','bubble','water']){ const f=FOOD[id]; if(f) L.push({label:f.name,sub:f.d||effText(f),right:money(f.p),fn:()=>{ if(pay(f.p)){ buyFood(f); if(ONL.on) opSoon(); } }}); }
  L.push({head:true,label:'Hall of fame'});
  for(const k of ARCK){ const G=ARCG[k], e=arcBoard(G.board)[0], pb=ARCB.pb[G.board]; L.push({label:G.short,sub:e?`Top score: ${e.n} · ${e.s.toLocaleString('en-CA')}`:'No scores yet',right:pb?'You: '+pb.toLocaleString('en-CA'):'',info:true}); }
  L.push({head:true,label:'Prizes'},{label:'Giant raccoon plush',sub:'50,000 tickets',right:'—',dis:true,why:"The machines here don't give out tickets. They haven't since 1983."});
  return L; }});

// the shaders for the arcade's materials get built with the rest when the graphics settings change (they match ones the game already has)
{ const w0=gfxWarm; gfxWarm=function(){ w0(); arcWarm(); }; }
function arcWarm(){ if(ARCX.W||!GFX.light) return; const W=ARCX.W=new THREE.Group(), g=new THREE.PlaneGeometry(1,1); W.visible=false; W._noHD=true;
  for(const m of [ARCX.mq,ARCX.carp[0],ARCX.scr[ARCK[0]].d.m]){ const o=new THREE.Mesh(g,m); o._noHD=true; o.receiveShadow=true; W.add(o); } scene.add(W); }
arcWarm();
