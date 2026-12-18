// Heat Six · Looking the part. Two clothes stores, a shoe store, a barber and a tattoo parlour: stand in front of the mirror, try things on,
// pay, and Dev keeps the look (it's saved in Story and in Online). Tattoos and piercings are drawn onto the smooth body; Classic shows the colours.

// ================= what Dev can wear =================
const STC={white:'#f1efe9',black:'#1c1c1f',red:'#c8102e',navy:'#1f2f4f',grey:'#8d949e',forest:'#2f5e3e',mustard:'#d9a227',pink:'#f2a7c3',charcoal:'#3a3d43',oat:'#d8cdb8',olive:'#556b2f',
  lilac:'#b9a3d9',sky:'#a9c7e8',wine:'#6d1f2e',sage:'#9cb39a',green:'#1f7a4a',tan:'#b08d5b',camel:'#b48a5a',cream:'#e9e0cd',royal:'#1f4e8c',orange:'#e8692a',purple:'#5b4b8a',volt:'#c6ff3d',
  denim:'#2b3440',light:'#4a5a7a',khaki:'#b59f7a',brown:'#3a2c22',wheat:'#b5884a',oxblood:'#4a1c1c',silver:'#c9ccd1',gold:'#d4af37',cement:'#c9c4ba',capblk:'#1e1e1e',stone:'#a39d92',
  ivory:'#f4f1ea',sand:'#d6c29a',ink:'#141416',snow:'#ececec'};
const STCN={white:'White',black:'Black',red:'Red',navy:'Navy',grey:'Heather grey',forest:'Forest green',mustard:'Mustard',pink:'Pink',charcoal:'Charcoal',oat:'Oatmeal',olive:'Olive',lilac:'Lilac',
  sky:'Sky blue',wine:'Burgundy',sage:'Sage',green:'Green',tan:'Tan',camel:'Camel',cream:'Cream',royal:'Royal blue',orange:'Orange',purple:'Purple',volt:'Volt',denim:'Dark wash',light:'Light wash',
  khaki:'Khaki',brown:'Brown',wheat:'Wheat',oxblood:'Oxblood',silver:'Silver',gold:'Gold',cement:'Cement grey',capblk:'Black',stone:'Stone',ivory:'White',sand:'Sand',ink:'Black',snow:'White'};
// p: [price at Queen West Threads, price at Maison Bloor] (0: they don't sell it)
const CLOTH={
  top:{nm:'Tops',view:'body',items:{
    tee:{nm:'T-shirt',p:[35,120],c:['white','black','red','navy','grey','forest','mustard','pink','sky','orange']},
    tank:{nm:'Tank top',p:[25,0],c:['white','black','grey','red','navy','olive']},
    hoodie:{nm:'Hoodie',p:[85,260],c:['mustard','black','grey','oat','red','navy','olive','lilac','forest','cream']},
    track:{nm:'Track jacket',p:[110,0],c:['black','red','navy','green','white','royal']},
    jacket:{nm:'Bomber jacket',p:[160,480],c:['black','olive','navy','tan','wine','charcoal']},
    shirt:{nm:'Button-up shirt',p:[70,190],c:['ivory','sky','black','wine','sage','navy']},
    coat:{nm:'Wool overcoat',p:[0,650],c:['camel','charcoal','black','navy','cream']},
    suit:{nm:'Tailored suit',p:[0,1400],c:['charcoal','navy','black','cream','wine','stone']}}},
  legs:{nm:'Bottoms',view:'legs',items:{
    jeans:{nm:'Jeans',p:[60,220],c:['denim','light','black','grey'],set:{legs:'long'}},
    chinos:{nm:'Chinos',p:[55,240],c:['khaki','olive','navy','charcoal','sand','ivory'],set:{legs:'long'}},
    shorts:{nm:'Shorts',p:[40,0],c:['khaki','denim','black','navy','olive','grey'],set:{legs:'shorts'}}}},
  hat:{nm:'Hats',view:'head',items:{
    cap:{nm:'Ball cap',p:[30,0],c:['capblk','red','navy','white','royal','forest']},
    toque:{nm:'Toque',p:[25,95],c:['red','navy','forest','mustard','purple','snow','black']},
    none:{nm:'No hat',p:[0,0],free:1}}},
  eyes:{nm:'Glasses',view:'face',items:{glasses:{nm:'Glasses',p:[90,320]},shades:{nm:'Sunglasses',p:[60,380]},none:{nm:'Nothing on your eyes',p:[0,0],free:1}}},
  extra:{nm:'Extras',view:'body',items:{
    chain:{nm:'Chain',p:[180,450],c:['silver','gold'],cp:{gold:[0,1200]}},
    scarf:{nm:'Scarf',p:[30,140],c:['red','navy','camel','charcoal','forest','mustard']},
    pack:{nm:'Backpack',p:[70,0],c:['black','navy','wine','olive','grey']},
    tie:{nm:'Tie',p:[0,120],c:['wine','navy','black','red','forest','gold'],need:['shirt','suit']}}}};
const SHOES={sneak:{nm:'Sneakers',p:120,c:['white','black','cement','red','navy','volt']},high:{nm:'High-tops',p:160,c:['white','black','red','navy','royal']},
  boot:{nm:'Work boots',p:210,c:['wheat','brown','black']},dress:{nm:'Dress shoes',p:260,c:['ink','oxblood','brown']}};
const CUTS={short:['Classic short',30],fade:['Skin fade',35],buzz:['Buzz cut',20],quiff:['Quiff',45],side:['Side part',40],afro:['Afro',50],long:['Grown out',60],bun:['Man bun',45],pony:['Ponytail',45],bald:['Shaved head',20]};
const HAIRCOL=[['#17110e','Black'],['#3d2616','Dark brown'],['#5a3a22','Brown'],['#8a5a2b','Light brown'],['#7a2e1a','Auburn'],['#b88a4a','Dirty blond'],['#e2d3a8','Platinum'],['#b9bcc0','Silver'],['#c0392b','Red'],['#2f6fd6','Blue'],['#e86aa6','Pink'],['#3fae5a','Green']];
const BEARDS={none:['Clean shave',15],stubble:['Stubble',15],full:['Full beard',30],tash:['Moustache',20]};
const BEARDCOL=[['#1b130f','Black'],['#4a2f1d','Brown'],['#8a3f1c','Ginger'],['#8d8a86','Grey']];
// tattoos: where they go, what they are (drawn by INKF below)
const INKS={la:{nm:'Left arm',view:'armL',d:{band:['Tribal band',180],wire:['Barbed wire',200],rose:['Rose',260],maple:['Maple leaf',220],crown:['Crown',240],star:['Nautical star',160],sleeve:['Full sleeve',1200]}},
  ra:{nm:'Right arm',view:'armR',d:{band:['Tribal band',180],wire:['Barbed wire',200],rose:['Rose',260],maple:['Maple leaf',220],crown:['Crown',240],star:['Nautical star',160],sleeve:['Full sleeve',1200]}},
  neck:{nm:'Neck',view:'neck',d:{star:['Star',250],rose:['Rose',300],swallow:['Swallow',280]}},
  hand:{nm:'Hands',view:'hands',d:{stars:['Stars',150],six:['Sixes',180],crown:['Crowns',200]}},
  face:{nm:'Face',view:'face',d:{tear:['Teardrop',120],cross:['Little cross',120],star:['Star',140]}}};
const PIERCE={ear:{nm:'Ears',d:{'stud-s':['Silver studs',60],'stud-g':['Gold studs',120],'hoop-s':['Silver hoops',80],'hoop-g':['Gold hoops',160]}},nose:{nm:'Nose',d:{stud:['Nose stud',70],ring:['Nose ring',90]}},
  brow:{nm:'Eyebrow',d:{bar:['Eyebrow bar',80]}},lip:{nm:'Lip',d:{ring:['Lip ring',90]}}};
const STYLE0={wear:'hoodie',top:'#d9a227',legs:'long',pants:'#2b3440',shoes:'#f1efe9',shoeT:'sneak',hat:'cap',hatC:'#1e1e1e',eyes:null,chain:null,scarf:null,pack:null,tie:null,
  hair:'short',hairC:'#17110e',beard:'stubble',beardC:'#1b130f',ink:{},pierce:{},own:['top:hoodie:mustard','legs:jeans:denim','hat:cap:capblk','shoe:sneak:white']};
const SVAL={wear:Object.keys(CLOTH.top.items),legs:['long','shorts'],shoeT:Object.keys(SHOES),hat:[null,'cap','toque'],eyes:[null,'glasses','shades'],hair:Object.keys(CUTS),beard:[null,'stubble','full','tash']};
const isHex=c=>typeof c==='string'&&/^#[0-9a-f]{6}$/i.test(c);
function styleClean(o){ const s=JSON.parse(JSON.stringify(STYLE0)); if(!o||typeof o!=='object') return s;
  for(const k in SVAL) if(SVAL[k].includes(o[k])) s[k]=o[k];
  for(const k of ['top','pants','shoes','hatC','hairC','beardC']) if(isHex(o[k])) s[k]=o[k];
  for(const k of ['chain','scarf','pack','tie']) s[k]=isHex(o[k])?o[k]:null;
  if(o.ink&&typeof o.ink==='object') for(const k in INKS) if(INKS[k].d[o.ink[k]]) s.ink[k]=o.ink[k];
  if(o.pierce&&typeof o.pierce==='object') for(const k in PIERCE) if(PIERCE[k].d[o.pierce[k]]) s.pierce[k]=o.pierce[k];
  if(Array.isArray(o.own)) s.own=[...new Set(s.own.concat(o.own.filter(x=>typeof x==='string'&&x.length<40)))].slice(0,400);
  if(Array.isArray(o.fits)) s.fits=o.fits.slice(0,6).map(f=>{ if(!f||typeof f!=='object') return null; const c=styleClean(Object.assign({},STYLE0,f,{own:[],fits:null})), r={}; for(const k of OUTK) r[k]=c[k]; return r; }); // the wardrobe at home
  return s; }
P.style=styleClean(null);
function styleLook(s){ const tie=(s.wear==='shirt'||s.wear==='suit')&&s.tie?s.tie:undefined;
  return {dev:true,male:true,wear:s.wear,legs:s.legs,hair:[s.hairC,s.hair],cap:s.hat==='cap'?s.hatC:undefined,toque:s.hat==='toque'?s.hatC:undefined,shoes:s.shoes,shoeT:s.shoeT,
    beard:s.beard==='stubble'||s.beard==='full'?s.beardC:undefined,stubble:s.beard==='stubble',tash:s.beard==='tash'?s.beardC:undefined,glasses:s.eyes==='glasses'||undefined,shades:s.eyes==='shades'||undefined,
    chain:s.chain||undefined,scarfT:s.scarf||undefined,pack:s.pack||undefined,tie,ink:s.ink,pierce:s.pierce}; }
// Classic's block cap and its brim (the only hat the old Dev had)
const STYL={capM:dev.H.children.filter(o=>o.isMesh&&o.material===lam('#1e1e1e')),key:''};
function styleApply(s,force){ s=s||P.style; const L=styleLook(s), F=typeof FITL!=='undefined'?FITL:null; if(F){ L.musc=F.musc||undefined; L.fatB=F.fat||0; }
  const key=JSON.stringify(L)+s.top+s.pants; if(key===STYL.key&&!force) return; STYL.key=key;
  dev.look=L; dev.dye[0]=s.top; dev.dye[1]=s.pants; dev.lk=null; dev.stK='?'; if(dev.skin) personDress(dev);
  const t=lam(s.top), pm=lam(s.pants); dev.T.material=t; dev.AL.material=t; dev.AR.material=t; dev.L.material=pm; dev.R.material=pm;
  STYL.capM.forEach((m,i)=>{ m.visible=!!s.hat&&(i===0||s.hat==='cap'); if(s.hat) m.material=lam(s.hatC); }); }
{ const SN=svSnap; svSnap=function(){ const s=SN(); s.style=styleClean(P.style); return s; };
  const AS=applySave; applySave=function(S){ AS(S); P.style=styleClean(S&&S.style); styleApply(); };
  const OP=opPull; opPull=function(){ OP(); if(ONL.op) ONL.op.style=styleClean(P.style); };
  const OA=opApply; opApply=function(){ OA(); P.style=styleClean(ONL.op&&ONL.op.style); styleApply(); }; }

// ================= ink and metal on the smooth body =================
// (the same face as js/32: where the nose, brows and lips stand out from the plain head)
function faceBump(a,y,fem){ a=angD(a,0); const A=Math.abs(a), male=fem?0:1; let d=.034*gz(a,.17)*(y>-.04?sst(y,.055,-.034):sst(y,-.062,-.040))*(fem?.82:1); d-=.0125*gz(A-.36,.19)*gz(y-.020,.024); d+=.0055*male*gz(y-.050,.013)*gz(a,.75);
  d+=.005*gz(A-.75,.3)*gz(y+.020,.03); d+=.0065*gz(a,.26)*(gz(y+.083,.009)+gz(y+.100,.010)); d+=.008*gz(a,.28)*gz(y+.148,.02); d-=.004*gz(a,.2)*gz(y+.118,.01); d+=.006*male*gz(A-1.15,.35)*gz(y+.11,.03); return d; }
const faceAt=(a,y,fem,h)=>{ const q=headP(a,y,fem), d=faceBump(a,y,fem)+(h||0); return [q[0]+Math.sin(a)*d,q[1]+1.82,q[2]+Math.cos(a)*d]; };
// the bare arm, ring by ring: [height, radius, how far out from the shoulder]
const ARMP=[[1.546,.010,-.078],[1.538,.034,-.050],[1.514,.053,-.022],[1.475,.061,-.004],[1.42,.060,.004],[1.36,.056,.006],[1.31,.049,.007],[1.25,.046,.008],[1.19,.042,.008],[1.12,.043,.008],[1.03,.036,.008],[.95,.027,.008],[.925,.025,.008]];
function armAt(y){ let k=0; while(k<ARMP.length-2&&ARMP[k+1][0]>y) k++; const A=ARMP[k],B=ARMP[k+1],t=clamp((A[0]-y)/(A[0]-B[0]),0,1); return [lerp(A[1],B[1],t),lerp(A[2],B[2],t)]; }
const HANDP=[[.945,.020,.024,0,0],[.915,.019,.027,0,0],[.885,.018,.038,.002,0],[.855,.018,.042,.004,0],[.825,.017,.040,.005,-.002],[.795,.0155,.037,.006,-.007],[.765,.0135,.032,.006,-.014]];
function inkHandAt(y){ let k=0; while(k<HANDP.length-2&&HANDP[k+1][0]>y) k++; const A=HANDP[k],B=HANDP[k+1],t=clamp((A[0]-y)/(A[0]-B[0]),0,1); return A.map((v,i)=>lerp(v,B[i],t)); }
// a flat picture in some 2D space M(w,y,h)->[x,y,z]: filled shapes and strokes
function inkFan(b,M,cw,cy,R,col,h,n){ n=n||14; sheet(b,n,1,(u,v)=>{ const t=u*TAU, r=R(t)*v; return M(cw+Math.cos(t)*r,cy+Math.sin(t)*r,h); },col,MK.skin,true); }
function inkPoly(b,M,cw,cy,pts,col,h){ const n=pts.length; sheet(b,n,1,(u,v)=>{ const p=pts[Math.round(u*n)%n]; return M(cw+p[0]*v,cy+p[1]*v,h); },col,MK.skin,true); }
function inkLine(b,M,pts,wd,col,h,n){ n=n||Math.max(4,pts.length*3); const at=u=>{ const f=u*(pts.length-1), i=Math.min(pts.length-2,Math.floor(f)), t=f-i; return [lerp(pts[i][0],pts[i+1][0],t),lerp(pts[i][1],pts[i+1][1],t)]; };
  sheet(b,n,1,(u,v)=>{ const p=at(u), q=at(Math.min(1,u+.01)), o=at(Math.max(0,u-.01)), dx=q[0]-o[0], dy=q[1]-o[1], l=Math.hypot(dx,dy)||1, w=(typeof wd==='function'?wd(u):wd)*(v-.5); return M(p[0]-dy/l*w,p[1]+dx/l*w,h); },col,MK.skin,true); }
const inkStar=(b,M,cw,cy,r,col,h,k)=>inkFan(b,M,cw,cy,t=>{ const q=((t+Math.PI/2)/(TAU/5))%1; return lerp(r,r*(k||.42),Math.abs(q*2-1)<1?1-Math.abs(q*2-1):0); },col,h,30);
// the designs. M maps (w across, y up, h out) onto the skin; s is the size; c the inks
const INKF={
  rose(b,M,w,y,s,c){ inkFan(b,M,w-s*.55,y-s*.55,t=>s*.42*(1-.55*Math.abs(Math.cos(t+.8))),c.g,0,10); inkFan(b,M,w+s*.6,y-s*.45,t=>s*.40*(1-.55*Math.abs(Math.cos(t-.8))),c.g,0,10);
    inkFan(b,M,w,y,t=>s*(.78+.12*Math.cos(t*5)),c.k,.0002,22); inkFan(b,M,w,y,t=>s*(.66+.10*Math.cos(t*5)),c.r,.0004,22); inkFan(b,M,w+s*.05,y+s*.05,t=>s*(.36+.08*Math.cos(t*3+1)),c.d,.0006,16); inkFan(b,M,w+s*.08,y+s*.1,()=>s*.14,c.k,.0008,8); },
  maple(b,M,w,y,s,c){ const R=[[0,1],[.13,.7],[.32,.8],[.25,.42],[.58,.58],[.5,.36],[.74,.3],[.42,.06],[.46,-.1],[.06,-.06],[.04,-.42],[-.04,-.42],[-.06,-.06],[-.46,-.1],[-.42,.06],[-.74,.3],[-.5,.36],[-.58,.58],[-.25,.42],[-.32,.8],[-.13,.7]];
    inkPoly(b,M,w,y,R.map(p=>[p[0]*s*1.06,(p[1]-.2)*s*1.06]),c.k,0); inkPoly(b,M,w,y,R.map(p=>[p[0]*s*.92,(p[1]-.2)*s*.92]),c.r,.0003); inkLine(b,M,[[w,y-.6*s],[w,y+.55*s]],s*.05,c.k,.0006,6); },
  crown(b,M,w,y,s,c){ const R=[[-1,-.4],[1,-.4],[1.1,.55],[.55,.12],[0,.7],[-.55,.12],[-1.1,.55]]; inkPoly(b,M,w,y,R.map(p=>[p[0]*s*.62,p[1]*s*.9]),c.k,0); inkPoly(b,M,w,y-s*.08,R.map(p=>[p[0]*s*.5,p[1]*s*.66]),c.y,.0003);
    for(const [a,q] of [[-1.1,.55],[0,.7],[1.1,.55]]) inkFan(b,M,w+a*s*.62,y+q*s*.9+s*.1,()=>s*.11,c.k,.0002,8); inkLine(b,M,[[w-s*.62,y-s*.42],[w+s*.62,y-s*.42]],s*.12,c.k,.0005,6); },
  star(b,M,w,y,s,c){ inkStar(b,M,w,y,s,c.k,0); inkFan(b,M,w,y,t=>{ const q=((t+Math.PI/2)/(TAU/5))%1; return (q<.5?1:0)*lerp(s*.78,s*.3,Math.abs(q*2-1)<1?1-Math.abs(q*2-1):0); },c.r,.0003,30); },
  swallow(b,M,w,y,s,c){ inkFan(b,M,w,y,t=>s*(.36+.16*Math.cos(t*2)),c.k,0,14); inkPoly(b,M,w,y,[[-.1,.15],[-1.1,.62],[-.95,.32],[-.25,-.05]].map(p=>[p[0]*s,p[1]*s]),c.k,0); inkPoly(b,M,w,y,[[.1,.15],[1.1,.62],[.95,.32],[.25,-.05]].map(p=>[p[0]*s,p[1]*s]),c.k,0);
    inkPoly(b,M,w,y,[[0,-.2],[-.42,-.95],[-.12,-.55],[.12,-.55],[.42,-.95]].map(p=>[p[0]*s,p[1]*s]),c.k,0); inkFan(b,M,w,y-s*.05,t=>s*(.22+.08*Math.cos(t*2)),c.u,.0003,12); },
  six(b,M,w,y,s,c){ const P=[]; for(let i=0;i<=20;i++){ const t=-Math.PI/2+i/20*TAU*1.02; P.push([w+Math.cos(t)*s*.42,y-s*.32+Math.sin(t)*s*.42]); } inkLine(b,M,P,s*.18,c.k,0,30);
    inkLine(b,M,[[w-s*.42,y-s*.3],[w-s*.36,y+s*.25],[w-s*.08,y+s*.62],[w+s*.32,y+s*.7]],s*.18,c.k,0,12); },
  cross(b,M,w,y,s,c){ inkLine(b,M,[[w,y-s*.6],[w,y+s*.6]],s*.2,c.k,0,4); inkLine(b,M,[[w-s*.38,y+s*.2],[w+s*.38,y+s*.2]],s*.2,c.k,0,4); },
  tear(b,M,w,y,s,c){ inkFan(b,M,w,y,t=>{ const q=Math.sin(t); return s*(q>0?lerp(.45,.12,Math.pow(q,1.6))*(1+q*.9):.45); },c.k,0,16); } };
// the bands round an arm: f(t) is how high the band runs as it goes round
function inkBand(b,A,y0,wd,col,h,f){ sheet(b,36,1,(u,v)=>A(u*TAU,y0+(f?f(u*TAU):0)+(v-.5)*wd,h),col,MK.skin,true); }
const ARMS={
  band(b,A,c){ inkBand(b,A,1.268,.016,c.k,0); for(let i=0;i<9;i++){ const t0=i/9*TAU; for(const up of [1,-1]){ const M=(w,y,h)=>A(t0+w,y,h); inkPoly(b,M,0,1.268,[[-.22,0],[.22,0],[.05*up,.028*up],[-.06*up,.044*up]].map(p=>[p[0]*.62,p[1]]),c.k,.0001); } } },
  wire(b,A,c){ for(const k of [1,-1]) inkBand(b,A,1.10,.0035,c.k,0,t=>.0055*k*Math.sin(t*5)); for(let i=0;i<10;i++){ const t=i/10*TAU+.3, M=(w,y,h)=>A(t+w*9,y,h); inkLine(b,M,[[-.011,1.088],[.011,1.112]],.0026,c.k,.0002,3); inkLine(b,M,[[.011,1.088],[-.011,1.112]],.0026,c.k,.0002,3); } },
  rose:(b,A,c,M)=>INKF.rose(b,M,0,1.075,.032,c), maple:(b,A,c,M)=>INKF.maple(b,M,0,1.075,.034,c), crown:(b,A,c,M)=>INKF.crown(b,M,0,1.07,.036,c), star:(b,A,c,M)=>INKF.star(b,M,0,1.205,.024,c),
  sleeve(b,A,c,M,top){ const R=seedR(77); for(let y=top-.03;y>.985;y-=.042) for(let i=0;i<6;i++){ const t0=i/6*TAU+y*9+R()*.5, L=.05+R()*.03, hk=R()<.5?1:-1, P=[]; for(let k=0;k<=8;k++){ const q=k/8; P.push([t0+q*1.1*hk+Math.sin(q*3)*.25,y-q*L+.012*Math.sin(q*Math.PI)]); }
      sheet(b,10,1,(u,v)=>{ const f=u*8, j=Math.min(7,Math.floor(f)), t=f-j, p=[lerp(P[j][0],P[j+1][0],t),lerp(P[j][1],P[j+1][1],t)], w=(.003+.011*Math.sin(Math.PI*Math.pow(u,.7)))*(v-.5); return A(p[0],p[1]+w,0); },c.k,MK.skin,true); }
    inkBand(b,A,.99,.008,c.k,0,t=>.006*Math.sin(t*7)); } };
// what to draw on Dev: called by personGeo with the body's own numbers
PGX.push((b,L,W,o)=>{ if(!L.dev) return; const ink=L.ink||{}, pc=L.pierce||{}, sk=o.sk, fem=o.fem, k1=o.k1, c={k:mixc(sk,'#101820',.84),r:mixc(sk,'#b0182a',.74),d:mixc(sk,'#5a0c18',.8),g:mixc(sk,'#1f6b3a',.72),y:mixc(sk,'#c9a227',.6),u:mixc(sk,'#1f4e8c',.7)};
  const top=o.sleeve===2?1.535:o.sleeve?1.30:0; // how far up the arm is bare
  for(const s of [-1,1]){ const id=ink[s<0?'la':'ra']; if(!id||!top) continue; b.w=W.arm(s); const x0=s*SHX*(fem?.90:1)*(.5+.5*k1), g=(fem?.86:1)*(.4+.6*k1), mu=L.musc||0;
    const A=(t,y,h)=>{ y=Math.min(y,top); const [r,dx]=armAt(y), a=r*g*(1+mu*(.10+.16*gz(y-1.37,.09)))*1.03+.0013+(h||0), z=y<1.2?(1.2-y)*.10:0; return [x0+s*dx+s*Math.sin(t)*a,y,z+Math.cos(t)*a*1.06]; };
    const M=(w,y,h)=>{ const [r]=armAt(y); return A(.95+w/(r*g*1.04),y,h); }; // a picture on the front of the forearm, turned a little outward
    if(id==='band'&&top<1.29) continue; ARMS[id](b,A,c,M,top); }
  if(ink.neck&&!L.scarfT&&!L.scarf){ b.w=W.neck; const N=[[1.55,-.012,.060],[1.60,-.010,.058],[1.65,-.006,.057],[1.70,-.006,.056]], at=y=>{ let k=0; while(k<2&&N[k+1][0]<y) k++; const A=N[k],B=N[k+1],t=clamp((y-A[0])/(B[0]-A[0]),0,1); return [lerp(A[1],B[1],t),lerp(A[2],B[2],t)]; };
    const M=(w,y,h)=>{ const [z,r]=at(y), a=1.25+w/r, R=r*1.03+.0013+(h||0); return [Math.sin(a)*R,y,z+Math.cos(a)*R*(y>1.65?1.06:1)]; }; INKF[ink.neck](b,M,0,1.632,.022,c); }
  if(ink.hand){ for(const s of [-1,1]){ b.w=W.fore(s); const hx=s*SHX*(fem?.90:1)*(.5+.5*k1)+s*.008;
    const M=(w,y,h)=>{ const q=inkHandAt(y), d=q[2], cz=.030+q[3], e=Math.min(.95,Math.abs(w)/d), x=q[1]*Math.pow(Math.max(0,1-Math.pow(e,2.6)),1/2.6); return [hx+s*q[4]+s*(x+.0014+(h||0)),y,cz+w]; };
    const id=ink.hand==='stars'?'star':ink.hand; INKF[id](b,(w,y,h)=>M(w*s,y,h),.004,.862,id==='six'?.016:.013,c); } }
  if(ink.face){ b.w=W.head; const M=(w,y,h)=>faceAt(-.42+w/.1,y,fem,.0022+(h||0)); INKF[ink.face](b,M,0,ink.face==='tear'?-.012:.0,ink.face==='tear'?.0075:.008,c); }
  // metal: studs and rings
  const mt=(k)=>/-g$/.test(k||'')?'#d4af37':'#c9ccd1', ring=(cx,cy,cz,r,ax,col)=>{ for(let k=0;k<10;k++){ const a0=k/10*TAU, a1=(k+1)/10*TAU, P=a=>ax==='x'?[cx,cy-Math.cos(a)*r,cz+Math.sin(a)*r]:[cx+Math.sin(a)*r,cy-Math.cos(a)*r,cz]; rod(b,P(a0),P(a1),.0011,col,MK.chrome,4); } };
  b.w=W.head;
  if(pc.ear){ const col=mt(pc.ear), hoop=/^hoop/.test(pc.ear); for(const s of [-1,1]){ const e=faceAt(s*1.62,0,fem), x=e[0]+s*.012; if(hoop) ring(x,1.797-.006,-.006,.0065,'x',col); else ball(b,x,1.800,-.006,.0028,.0028,.0028,col,MK.chrome,6,4); } }
  if(pc.nose){ const q=faceAt(.155,-.047,fem,.001); if(pc.nose==='ring') ring(q[0],q[1]-.004,q[2]+.002,.005,'x',mt()); else ball(b,q[0],q[1],q[2],.0022,.0022,.0022,mt(),MK.chrome,6,4); }
  if(pc.brow){ for(const y of [.040,.064]){ const q=faceAt(-.46,y,fem,.003); ball(b,q[0],q[1],q[2],.0024,.0024,.0024,mt(),MK.chrome,6,4); } }
  if(pc.lip){ const q=faceAt(.13,-.103,fem,.0028); ring(q[0],q[1]-.003,q[2],.0048,'x',mt()); } });

// ================= the shops: stand at the mirror, try on, pay =================
const SHOPUI={S:null,k:'',page:'home',arg:null,want:null,wantT:0,save:null,view:'body',cam:null,tier:0};
const swatch=c=>isHex(c)?c:STC[c];
const owns=key=>P.style.own.includes(key);
function styleWith(p){ return Object.assign(JSON.parse(JSON.stringify(P.style)),p||{}); }
function styleBuy(price,set,key,what){ if(key&&owns(key)) price=0; if(price>0&&!pay(price)) return; Object.assign(P.style,set); if(key&&!owns(key)) P.style.own.push(key); P.style=styleClean(P.style);
  SHOPUI.want=styleWith(SHOPUI.base?SHOPUI.base():{}); $('menuS').textContent=(price?'Bought: ':'Wearing: ')+what; if(!price) blip(880,.05,'sine',.05); if(typeof HSAudio!=='undefined'&&HSAudio.ui&&price) try{ HSAudio.ui('select'); }catch(e){} }
// where Dev stands (and which way he looks) in each kind of shop; where the camera is for each part of him
function fitSpot(S){ const sh=S.k==='barber', f=sh?[S.W/2-1.5,3.0]:S.fit||[.2,4.3], p=toW(S,f[0],f[1]), d=sh?S.a:S.n; return {x:p[0],z:p[1],h:Math.atan2(d[0],d[1]),sit:sh}; }
const VIEWS={body:[3.3,1.3,1.02,.22],legs:[2.4,.9,.62,.3],feet:[1.7,.55,.2,.5],head:[1.25,1.86,1.78,.35],face:[.95,1.84,1.82,.2],armL:[2.0,1.4,1.12,-1.0],armR:[2.0,1.4,1.12,1.0],neck:[1.0,1.72,1.64,1.0],hands:[1.0,1.12,.92,.85],sit:[1.05,1.86,1.8,0]};
function styleCam(dt){ const F=SHOPUI.fit; if(!F) return; let V=VIEWS[SHOPUI.view]||VIEWS.body; if(F.sit&&(SHOPUI.view==='head'||SHOPUI.view==='face')) V=VIEWS.sit;
  const a=F.h+V[3], drop=F.sit?.42:0, tx=F.x+Math.sin(a)*V[0], tz=F.z+Math.cos(a)*V[0], ty=V[1]-drop, ly=V[2]-drop, fx=F.x-tx, fz=F.z-tz, l=Math.hypot(fx,fz)||1, k=V[0]*.26; // Dev a little right of middle: the menu is on the left
  const lx=F.x-(-fz/l)*k, lz=F.z-(fx/l)*k, C=SHOPUI.cam||(SHOPUI.cam={x:tx,y:ty,z:tz,lx,ly,lz}), q=Math.min(1,dt*6); C.x+=(tx-C.x)*q; C.y+=(ty-C.y)*q; C.z+=(tz-C.z)*q; C.lx+=(lx-C.lx)*q; C.ly+=(ly-C.ly)*q; C.lz+=(lz-C.lz)*q;
  camera.position.set(C.x,C.y,C.z); camera.lookAt(C.lx,C.ly,C.lz); if(Math.abs(camera.fov-48)>.05){ camera.fov=48; camera.updateProjectionMatrix(); }
  // Dev stands (or sits) there: the game itself is paused while a menu is open
  for(const k in handGuns) handGuns[k].visible=false; $('hint').hidden=true;
  P.x=F.x; P.z=F.z; P.h=F.h; dev.g.position.set(F.x,pY()-drop,F.z); dev.g.rotation.set(0,F.h,0); animLimbs(dev,0,0); if(F.sit){ dev.L.rotation.x=dev.R.rotation.x=-1.5; dev.AL.rotation.x=dev.AR.rotation.x=-.5; }
  if(SHOPUI.want){ const w=JSON.stringify(SHOPUI.want); if(w!==SHOPUI.shown){ SHOPUI.wantT+=dt; if(SHOPUI.wantT>.07||!SHOPUI.shown){ styleApply(SHOPUI.want); SHOPUI.shown=w; SHOPUI.wantT=0; } } else SHOPUI.wantT=0; } }
// highlighting a row tries it on
{ const HL=hlMenu; hlMenu=function(){ HL(); const o=MENU.o; if(o&&o.onSel) o.onSel(MENU.items[MENU.sel]); };
  const RM=renderMenu; renderMenu=function(){ RM(); const L=$('menuL'); if(!L||!MENU.items) return; MENU.items.forEach((it,i)=>{ if(!it.sw) return; const d=L.children[i]; if(!d||!d.firstChild) return; const s=document.createElement('i'); s.className='msw'; s.style.background=it.sw; d.firstChild.prepend(s); }); }; }
function styleOpen(S){ const F=fitSpot(S); SHOPUI.S=S; SHOPUI.k=S.k; SHOPUI.page='home'; SHOPUI.arg=null; SHOPUI.fit=F; SHOPUI.cam=null; SHOPUI.shown=null; SHOPUI.base=null; SHOPUI.tier=/Maison/.test(S.nm)?1:0;
  SHOPUI.save={x:P.x,z:P.z,h:P.h}; SHOPUI.want=styleWith(); SHOPUI.view=S.k==='shoes'?'feet':S.k==='barber'?'head':S.k==='tattoo'?'body':'body'; handAway&&handAway();
  const sub={cloth:SHOPUI.tier?'Designer floor · try anything on':'Try anything on · the mirror never lies',shoes:'Try a pair on',barber:'Sit down · what are we doing today?',tattoo:'Tattoos and piercings · look before you ink'}[S.k];
  openMenu({title:S.nm,sub,build:styleRows,cam:styleCam,verb:'buy',help:inputMode==='pad'?'':'<kbd>↑</kbd><kbd>↓</kbd> try on · ',onSel:it=>{ SHOPUI.want=styleWith(Object.assign(SHOPUI.base?SHOPUI.base():{},it&&it.pv||{})); },
    onClose:()=>{ const s=SHOPUI.save; if(s){ P.x=s.x; P.z=s.z; P.h=s.h; camA=P.h; } setWeapon(P.weapon); SHOPUI.fit=null; SHOPUI.want=null; styleApply(); dev.g.position.set(P.x,pY(),P.z); camPull=1; } }); }
const goPage=(p,arg,view)=>()=>{ SHOPUI.page=p; SHOPUI.arg=arg; if(view) SHOPUI.view=view; MENU.sel=-1; setTimeout(()=>{ if(!MENU.o) return; const I=MENU.items, w=I.findIndex(it=>it.right==='Wearing'); if(w>0){ MENU.sel=w-1; menuNav(1); } else { menuNav(1); if(I[0]&&I[0].label==='‹ Back'&&I.length>1) menuNav(1); } },0); };
const backRow=(p,view)=>({label:'‹ Back',sub:'',right:'',fn:goPage(p||'home',null,view)});
function priceTxt(n,key,wearing){ return wearing?'Wearing':key&&owns(key)?'Yours':n?money(n):'Free'; }
function styleRows(){ const k=SHOPUI.k, s=P.style, pg=SHOPUI.page, a=SHOPUI.arg, L=[], T=SHOPUI.tier; SHOPUI.base=null;
  if(k==='cloth'){
    if(pg==='home'){ SHOPUI.view='body'; for(const c in CLOTH){ const C=CLOTH[c], n=Object.values(C.items).filter(it=>it.p[T]>0||it.free).length; if(!n) continue; L.push({label:C.nm,sub:clothNow(c),right:'›',fn:goPage('cat',c,C.view)}); } return L; }
    if(pg==='cat'){ const C=CLOTH[a]; L.push(backRow('home','body')); for(const id in C.items){ const it=C.items[id]; if(!(it.p[T]>0||it.free)) continue; if(it.need&&!it.need.includes(s.wear)){ L.push({label:it.nm,sub:'Goes with a shirt or a suit',right:'',dis:true,why:'Put on a button-up shirt or a suit first.'}); continue; }
        if(it.free){ const on=a==='hat'?!s.hat:!s.eyes; L.push({label:it.nm,sub:'',right:on?'Wearing':'Free',pv:a==='hat'?{hat:null}:{eyes:null},fn:()=>styleBuy(0,a==='hat'?{hat:null}:{eyes:null},null,it.nm)}); continue; }
        if(!it.c){ const on=s.eyes===id, key='eyes:'+id; L.push({label:it.nm,sub:'',right:priceTxt(it.p[T],key,on),pv:{eyes:id},fn:()=>styleBuy(it.p[T],{eyes:id},key,it.nm)}); continue; }
        L.push({label:it.nm,sub:it.c.length+' colours',right:'from '+money(Math.min(...it.c.map(c=>(it.cp&&it.cp[c]?it.cp[c][T]:it.p[T])||1e9))),fn:goPage('item',[a,id])}); }
      if(a==='extra') for(const x of ['chain','scarf','pack','tie']) if(s[x]) L.push({label:'Take off the '+CLOTH.extra.items[x].nm.toLowerCase(),sub:'',right:'',pv:{[x]:null},fn:()=>styleBuy(0,{[x]:null},null,'nothing there')});
      return L; }
    if(pg==='item'){ const [c,id]=a, it=CLOTH[c].items[id]; L.push(backRow('cat',null)); SHOPUI.arg=a; L[0].fn=goPage('cat',c,CLOTH[c].view);
      for(const cn of it.c){ const p=(it.cp&&it.cp[cn]?it.cp[cn][T]:it.p[T]); if(!p) continue; const hex=STC[cn], key=c+':'+id+':'+cn, set=c==='top'?{wear:id,top:hex}:c==='legs'?Object.assign({pants:hex},it.set):c==='hat'?{hat:id,hatC:hex}:{[id]:hex};
        const on=c==='top'?s.wear===id&&s.top===hex:c==='legs'?s.legs===it.set.legs&&s.pants===hex:c==='hat'?s.hat===id&&s.hatC===hex:s[id]===hex;
        L.push({label:STCN[cn],sw:hex,sub:it.nm,right:priceTxt(p,key,on),pv:set,fn:()=>styleBuy(p,set,key,STCN[cn]+' '+it.nm.toLowerCase())}); } return L; } }
  if(k==='shoes'){ SHOPUI.view='feet';
    if(pg==='home'){ for(const id in SHOES){ const it=SHOES[id]; L.push({label:it.nm,sub:it.c.length+' colours',right:money(it.p),fn:goPage('item',id)}); } return L; }
    const it=SHOES[a]; L.push(backRow()); for(const cn of it.c){ const hex=STC[cn], key='shoe:'+a+':'+cn, set={shoeT:a,shoes:hex}, on=s.shoeT===a&&s.shoes===hex; L.push({label:STCN[cn],sw:hex,sub:it.nm,right:priceTxt(it.p,key,on),pv:set,fn:()=>styleBuy(it.p,set,key,STCN[cn]+' '+it.nm.toLowerCase())}); } return L; }
  if(k==='barber'){ SHOPUI.base=()=>({hat:null}); SHOPUI.view='head';
    if(pg==='home'){ L.push({label:'Haircut',sub:CUTS[s.hair][0],right:'›',fn:goPage('cut')},{label:'Hair colour',sub:(HAIRCOL.find(h=>h[0]===s.hairC)||['','Your own'])[1],right:'›',fn:goPage('col')},{label:'Beard',sub:BEARDS[s.beard||'none'][0],right:'›',fn:goPage('beard')},{label:'Beard colour',sub:(BEARDCOL.find(h=>h[0]===s.beardC)||['','Your own'])[1],right:'›',fn:goPage('bcol')}); return L; }
    L.push(backRow());
    if(pg==='cut') for(const id in CUTS){ const [nm,p]=CUTS[id], on=s.hair===id; L.push({label:nm,sub:'',right:on?'Wearing':money(p),pv:{hair:id},fn:()=>{ if(!on) styleBuy(p,{hair:id},null,nm); }}); }
    if(pg==='col') for(const [hex,nm] of HAIRCOL){ const on=s.hairC===hex; L.push({label:nm,sw:hex,sub:'Hair colour',right:on?'Wearing':money(55),pv:{hairC:hex},fn:()=>{ if(!on) styleBuy(55,{hairC:hex},null,nm.toLowerCase()+' hair'); }}); }
    if(pg==='beard') for(const id in BEARDS){ const [nm,p]=BEARDS[id], v=id==='none'?null:id, on=(s.beard||null)===v; L.push({label:nm,sub:'',right:on?'Wearing':money(p),pv:{beard:v},fn:()=>{ if(!on) styleBuy(p,{beard:v},null,nm.toLowerCase()); }}); }
    if(pg==='bcol') for(const [hex,nm] of BEARDCOL.concat([[s.hairC,'Same as your hair']])){ const on=s.beardC===hex; L.push({label:nm,sw:hex,sub:'Beard colour',right:on?'Wearing':money(25),pv:{beardC:hex,beard:s.beard||'full'},fn:()=>{ if(!on) styleBuy(25,{beardC:hex},null,nm.toLowerCase()+' beard'); }}); }
    return L; }
  if(k==='tattoo'){
    if(pg==='home'){ SHOPUI.view='body'; for(const p in INKS){ const I=INKS[p], cur=s.ink[p]; L.push({label:I.nm,sub:cur?I.d[cur][0]:'Nothing yet',right:'›',fn:goPage('ink',p,I.view)}); } L.push({label:'Piercings',sub:Object.keys(s.pierce).length?Object.keys(s.pierce).map(k=>PIERCE[k].d[s.pierce[k]][0]).join(', '):'None',right:'›',fn:goPage('pierce',null,'face')}); return L; }
    L.push(backRow('home','body'));
    if(pg==='ink'){ const I=INKS[a], arm=a==='la'||a==='ra'; SHOPUI.base=()=>arm?{wear:'tank',hat:null}:a==='neck'?{scarf:null,hat:null}:{hat:null}; SHOPUI.view=I.view;
      for(const id in I.d){ const [nm,p]=I.d[id], on=s.ink[a]===id; L.push({label:nm,sub:arm?(id==='band'||id==='sleeve'?'Shows best with a tank top':'Shows with a tee or a tank top'):I.nm,right:on?'Yours':money(p),pv:{ink:Object.assign({},s.ink,{[a]:id})},fn:()=>{ if(!on) styleBuy(p,{ink:Object.assign({},s.ink,{[a]:id})},null,nm.toLowerCase()+' tattoo'); }}); }
      if(s.ink[a]) L.push({label:'Laser it off',sub:'Gone for good · it stings',right:money(300),pv:{ink:Object.assign({},s.ink,{[a]:undefined})},fn:()=>{ const n=Object.assign({},s.ink); delete n[a]; styleBuy(300,{ink:n},null,'a clean '+I.nm.toLowerCase()); }}); return L; }
    if(pg==='pierce'){ SHOPUI.base=()=>({hat:null,eyes:null}); SHOPUI.view='face'; for(const p in PIERCE){ const Q=PIERCE[p]; L.push({head:true,label:Q.nm}); for(const id in Q.d){ const [nm,pr]=Q.d[id], on=s.pierce[p]===id; L.push({label:nm,sub:'',right:on?'Wearing':money(pr),pv:{pierce:Object.assign({},s.pierce,{[p]:id})},fn:()=>{ if(!on) styleBuy(pr,{pierce:Object.assign({},s.pierce,{[p]:id})},null,nm.toLowerCase()); }}); }
        if(s.pierce[p]) L.push({label:'Take it out',sub:Q.nm,right:'Free',pv:{pierce:Object.assign({},s.pierce,{[p]:undefined})},fn:()=>{ const n=Object.assign({},s.pierce); delete n[p]; styleBuy(0,{pierce:n},null,'nothing in your '+Q.nm.toLowerCase()); }}); } return L; } }
  return L; }
function clothNow(c){ const s=P.style, nm=(cat,id,hex)=>{ const it=CLOTH[cat].items[id]; if(!it) return ''; const cn=it.c?it.c.find(q=>STC[q]===hex):null; return (cn?STCN[cn]+' ':'')+it.nm.toLowerCase(); };
  if(c==='top') return 'Wearing: '+nm('top',s.wear,s.top); if(c==='legs') return 'Wearing: '+(s.legs==='shorts'?nm('legs','shorts',s.pants):/2b3440|4a5a7a/.test(s.pants)?nm('legs','jeans',s.pants):nm('legs','chinos',s.pants));
  if(c==='hat') return s.hat?'Wearing: '+nm('hat',s.hat,s.hatC):'No hat'; if(c==='eyes') return s.eyes?'Wearing: '+CLOTH.eyes.items[s.eyes].nm.toLowerCase():'Nothing';
  const x=['chain','scarf','pack','tie'].filter(k=>s[k]).map(k=>CLOTH.extra.items[k].nm.toLowerCase()); return x.length?'Wearing: '+x.join(', '):'Chains, scarves, bags, ties'; }
for(const k of ['cloth','shoes','barber','tattoo']) KINDS[k].menu=styleOpen;

// ================= posters and signs for the new shops (painted into the same picture as the other shops' menus) =================
function flashDraw(x,k,cx,cy){ const ln=(c,w)=>{ x.strokeStyle=c||'#1a1410'; x.lineWidth=w||3; x.stroke(); }, fl=c=>{ x.fillStyle=c; x.fill(); }; x.lineJoin='round'; x.lineCap='round';
  if(k==='rose'){ for(const [s,a] of [[-1,.7],[1,-.7]]){ x.beginPath(); x.ellipse(cx+s*20,cy+16,13,6,a,0,TAU); fl('#2f8a4a'); ln(); } x.beginPath(); x.arc(cx,cy,19,0,TAU); fl('#c8202e'); ln(); x.beginPath(); x.arc(cx+2,cy-1,11,.4,5.6); ln('#7a0f18',3); x.beginPath(); x.arc(cx-2,cy+2,5,0,5); ln('#7a0f18',2.5); }
  else if(k==='swallow'){ x.beginPath(); x.moveTo(cx-30,cy-12); x.quadraticCurveTo(cx-6,cy-8,cx,cy+2); x.quadraticCurveTo(cx+6,cy-8,cx+30,cy-12); x.quadraticCurveTo(cx+14,cy+6,cx+4,cy+12); x.lineTo(cx+12,cy+28); x.lineTo(cx,cy+18); x.lineTo(cx-12,cy+28); x.lineTo(cx-4,cy+12); x.quadraticCurveTo(cx-14,cy+6,cx-30,cy-12); fl('#1f4e8c'); ln(); x.beginPath(); x.arc(cx,cy+6,6,0,TAU); fl('#c8202e'); ln(null,2); }
  else if(k==='anchor'){ x.beginPath(); x.moveTo(cx,cy-18); x.lineTo(cx,cy+24); ln(null,5); x.beginPath(); x.moveTo(cx-14,cy-6); x.lineTo(cx+14,cy-6); ln(null,5); x.beginPath(); x.arc(cx,cy+4,22,.35,Math.PI-.35); ln(null,5); x.beginPath(); x.arc(cx,cy-24,6,0,TAU); ln(null,4); }
  else if(k==='star'||k==='maple'){ x.beginPath(); const P=k==='star'?[...Array(10)].map((_,i)=>{ const a=-Math.PI/2+i*Math.PI/5, r=i%2?10:26; return [cx+Math.cos(a)*r,cy+Math.sin(a)*r]; }):[[0,-26],[5,-12],[13,-16],[10,-2],[22,-8],[19,0],[27,4],[13,13],[15,20],[2,17],[2,28],[-2,28],[-2,17],[-15,20],[-13,13],[-27,4],[-19,0],[-22,-8],[-10,-2],[-13,-16],[-5,-12]].map(p=>[cx+p[0],cy+p[1]]); P.forEach((p,i)=>i?x.lineTo(p[0],p[1]):x.moveTo(p[0],p[1])); x.closePath(); fl(k==='star'?'#1a1410':'#c8202e'); ln();
    if(k==='star') for(let i=0;i<5;i++){ const a=-Math.PI/2+i*TAU/5; x.beginPath(); x.moveTo(cx,cy); x.lineTo(cx+Math.cos(a)*26,cy+Math.sin(a)*26); x.lineTo(cx+Math.cos(a+Math.PI/5)*10,cy+Math.sin(a+Math.PI/5)*10); x.closePath(); fl('#c8202e'); } }
  else if(k==='heart'){ x.beginPath(); x.moveTo(cx,cy+22); x.bezierCurveTo(cx-34,cy,cx-18,cy-28,cx,cy-10); x.bezierCurveTo(cx+18,cy-28,cx+34,cy,cx,cy+22); fl('#c8202e'); ln(); x.fillStyle='#f4ead2'; x.fillRect(cx-30,cy-4,60,13); x.strokeRect(cx-30,cy-4,60,13); x.fillStyle='#1a1410'; x.font='900 11px Archivo, sans-serif'; x.textAlign='center'; x.textBaseline='middle'; x.fillText('MOM',cx,cy+3); }
  else if(k==='dagger'){ x.beginPath(); x.moveTo(cx,cy-30); x.lineTo(cx+6,cy+6); x.lineTo(cx-6,cy+6); x.closePath(); fl('#b9bec4'); ln(); x.beginPath(); x.moveTo(cx-14,cy+8); x.lineTo(cx+14,cy+8); ln(null,6); x.beginPath(); x.moveTo(cx,cy+10); x.lineTo(cx,cy+26); ln('#6b4326',7); x.beginPath(); x.arc(cx,cy+28,4,0,TAU); fl('#c9a227'); }
  else if(k==='skull'){ x.beginPath(); x.arc(cx,cy-4,20,Math.PI*.85,Math.PI*.15); x.lineTo(cx+10,cy+22); x.lineTo(cx-10,cy+22); x.closePath(); fl('#efe6cf'); ln(); for(const s of [-1,1]){ x.beginPath(); x.arc(cx+s*8,cy,6,0,TAU); fl('#1a1410'); } x.beginPath(); x.moveTo(cx,cy+6); x.lineTo(cx+3,cy+11); x.lineTo(cx-3,cy+11); fl('#1a1410'); } }
function neonArt(id,t,c,w,h){ art(id,w,h,(x,W,H)=>{ x.fillStyle='#070709'; x.fillRect(0,0,W,H); x.font=AN(Math.round(H*.62)); x.textAlign='center'; x.textBaseline='middle'; x.lineJoin='round'; for(const [lw,a] of [[12,.12],[7,.24],[3,1]]){ x.globalAlpha=a; x.lineWidth=lw; x.strokeStyle=c; x.strokeText(t,W/2,H/2+2,W-30); } x.globalAlpha=1; x.fillStyle='#fff'; x.globalAlpha=.85; x.fillText(t,W/2,H/2+2,W-30); x.globalAlpha=1; }); }
{ const from=ATL.L.length;
  for(let v=0;v<2;v++) art('flash'+v,192,176,(x,w,h)=>{ x.fillStyle='#efe6cf'; x.fillRect(0,0,w,h); x.fillStyle='rgba(120,90,40,.10)'; for(let i=0;i<30;i++) x.fillRect((i*67)%w,(i*41)%h,30,12); const D=v?['heart','dagger','skull','maple']:['rose','swallow','anchor','star'];
    [[48,46],[144,46],[48,130],[144,130]].forEach(([cx,cy],i)=>flashDraw(x,D[i],cx,cy)); x.strokeStyle='rgba(60,40,20,.3)'; x.lineWidth=1; x.strokeRect(4,4,w-8,h-8); });
  art('fpost0',128,176,(x,w,h)=>{ x.fillStyle=grd(x,h,'#efe9df','#d9cdb9'); x.fillRect(0,0,w,h); x.fillStyle='#1d1d22'; x.beginPath(); x.arc(64,52,13,0,TAU); x.fill(); x.beginPath(); x.moveTo(46,70); x.lineTo(82,70); x.lineTo(96,150); x.lineTo(32,150); x.closePath(); x.fill(); x.fillStyle='#b48a5a'; x.beginPath(); x.moveTo(50,74); x.lineTo(78,74); x.lineTo(90,146); x.lineTo(38,146); x.closePath(); x.fill(); x.fillStyle='#1d1d22'; x.fillRect(62,74,4,72);
    atx(x,'NEW SEASON',w/2,18,AN(22),'#1d1d22','center',112); atx(x,'COATS · KNITS · DENIM',w/2,h-12,AR(9),'#1d1d22','center',116); });
  art('fpost1',128,176,(x,w,h)=>{ x.fillStyle=grd(x,h,'#ff6a4a','#d8402a'); x.fillRect(0,0,w,h); x.fillStyle='#fff'; x.beginPath(); x.moveTo(18,112); x.lineTo(22,84); x.quadraticCurveTo(44,72,62,86); x.quadraticCurveTo(84,96,108,100); x.quadraticCurveTo(116,104,112,114); x.closePath(); x.fill(); x.fillStyle='#22262d'; x.fillRect(16,112,98,8); x.fillStyle='#ff5a3c'; x.beginPath(); x.moveTo(40,98); x.quadraticCurveTo(62,90,90,104); x.lineTo(88,108); x.quadraticCurveTo(62,96,42,104); x.fill();
    atx(x,'RUN',w/2,30,AN(30),'#fff'); atx(x,'THE 6IX',w/2,58,AN(22),'#fff'); atx(x,'SOLE SOCIETY',w/2,h-16,AR(10),'#fff'); });
  art('gpost0',128,176,(x,w,h)=>{ x.fillStyle=grd(x,h,'#1a1c20','#0c0d0f'); x.fillRect(0,0,w,h); x.fillStyle='#4cd3a5'; x.fillRect(30,84,68,8); for(const s of [-1,1]){ x.fillRect(64+s*34-(s<0?14:0),70,14,36); x.fillRect(64+s*46-(s<0?8:0),76,8,24); } atx(x,'NO DAYS',w/2,30,AN(26),'#fff'); atx(x,'OFF',w/2,56,AN(26),'#4cd3a5'); atx(x,'IRON SIX GYM',w/2,h-18,AR(10),'#9aa0a8'); });
  art('gpost1',128,176,(x,w,h)=>{ x.fillStyle=grd(x,h,'#5ee0b4','#2fae84'); x.fillRect(0,0,w,h); x.fillStyle='#111214'; x.beginPath(); x.arc(64,104,30,0,TAU); x.fill(); x.lineWidth=9; x.strokeStyle='#111214'; x.beginPath(); x.arc(64,70,16,Math.PI,0); x.stroke(); x.fillStyle='#4cd3a5'; x.font=AN(22); x.textAlign='center'; x.textBaseline='middle'; x.fillText('6',64,106);
    atx(x,'LIFT',w/2,24,AN(26),'#111214'); atx(x,'HEAVY',w/2,148,AN(22),'#111214'); });
  art('cuts',192,176,(x,w,h)=>{ x.fillStyle='#1f2a44'; x.fillRect(0,0,w,h); x.strokeStyle='#c9a227'; x.lineWidth=3; x.strokeRect(6,6,w-12,h-12); atx(x,'FADE FACTORY',w/2,26,AN(22),'#f4f1ea'); x.fillStyle='#c8102e'; x.fillRect(30,40,w-60,3);
    [['Classic cut','$30'],['Skin fade','$35'],['Buzz','$20'],['Beard','$30'],['Hot shave','$15'],['Colour','$55']].forEach(([a,b],i)=>{ atx(x,a,22,60+i*18,AR(12),'#f4f1ea','left'); atx(x,b,w-22,60+i*18,AR(12),'#c9a227','right'); }); });
  neonArt('n_ink','TATTOO','#ff3b5c',256,64); neonArt('n_gym','IRON SIX','#4cd3a5',256,64);
  const x=ATL.c.getContext('2d'); for(const [a,b,w,h,f] of ATL.L.slice(from)){ x.save(); x.beginPath(); x.rect(a,b,w,h); x.clip(); x.translate(a,b); f(x,w,h); x.restore(); } ATX.needsUpdate=true; }

// ================= the furniture =================
const PRC2=['#1c1c1f','#f1efe9','#c8102e','#1f2f4f','#8d949e','#2f5e3e','#d9a227','#b48a5a','#556b2f','#6d1f2e','#a9c7e8','#d8cdb8','#3a3d43','#e8692a'];
function shoeAt(b,x,y,z,c,t){ const dark=t==='dress'||t==='boot', h=t==='boot'?.13:t==='high'?.11:.07; bq(b,x,y+.012,z,.085,.024,.27,dark?'#1c1a18':'#ece9e2',kG);
  boxR(b,x,y+.024+h/2,z-.02,.08,h,.23,.022,c,dark?kL:kF,(px,py,pz)=>{ const q=Math.max(0,(pz-(z-.02))/.115); return [px*1,py-(py-(y+.024))*q*(h>.08?.62:.5),pz]; }); }
const STP={
  rack:(L,sd)=>piece('s_rack'+L+'_'+sd,b=>{ const R=seedR(sd); for(const s of [-1,1]){ cy(b,s*L/2,0,1.47,0,.014,'#c9ced3',kC,8); bx(b,s*L/2,.015,0,.06,.03,.52,'#c9ced3',kC,.01); } rod(b,[-L/2,1.45,0],[L/2,1.45,0],.012,'#c9ced3',kC,8);
    const n=Math.floor(L/.085); for(let i=0;i<n;i++){ const x=-L/2+.12+i*(L-.24)/(n-1), c=PRC2[R()*PRC2.length|0], h=.55+R()*.28, w=.40+R()*.07; rod(b,[x,1.45,0],[x,1.385,0],.003,'#9a9ea4',kM,4);
      boxR(b,x,1.385-h/2,0,.032,h,w,.012,c,kF,(px,py,pz)=>[px,py,pz*(py>1.31?1-(py-1.31)*3.4:1)]); } }),
  cubby:(L,H)=>piece('s_cub'+L+H,b=>{ const R=seedR(11), cols=Math.round(L/.62), rows=4, cw=L/cols, rh=H/rows; bq(b,0,H/2,-.14,L,H,.02,'#cdbfa8',kW); for(let i=0;i<=cols;i++) bq(b,-L/2+i*cw,H/2,0,.025,H,.3,'#e3d6bf',kW); for(let r=0;r<=rows;r++) bq(b,0,r*rh,0,L,.025,.3,'#e3d6bf',kW);
    for(let i=0;i<cols;i++) for(let r=0;r<rows;r++){ if(R()<.1) continue; const x=-L/2+cw*(i+.5), c=PRC2[R()*PRC2.length|0], n=2+(R()*4|0); for(let k=0;k<n;k++) bx(b,x+(R()-.5)*.02,r*rh+.036+k*.046,.0,cw*.74,.044,.25,k%2?shadeHex(c,.92):c,kF,.01); } }),
  table:()=>piece('s_table',b=>{ const R=seedR(3); bx(b,0,.80,0,1.8,.05,1.6,'#c9a87c',kW,.01); for(const a of [-1,1]) for(const c of [-1,1]) bx(b,a*.82,.39,c*.72,.06,.78,.06,'#1b1b1f',kM,.008);
    for(let i=0;i<3;i++) for(let j=0;j<2;j++){ const x=-.55+i*.55, z=-.38+j*.76, c=PRC2[R()*PRC2.length|0], n=3+(R()*3|0); for(let k=0;k<n;k++) bx(b,x,.845+k*.046,z,.42,.044,.32,k%2?shadeHex(c,.92):c,kF,.012); } }),
  mann:(c1,c2)=>piece('s_man'+c1+c2,b=>{ turn(b,0,0,0,[[0,.2],[.025,.2],[.035,.05]],'#c9ced3',kC,20); cy(b,0,.03,.64,0,.015,'#c9ced3',kC,8);
    loft(b,[{y:.62,a:.13,b:.09},{y:.72,a:.152,b:.10},{y:.84,a:.160,b:.108}],18,{col:c2,kind:kF});
    loft(b,[{y:.84,a:.163,b:.112},{y:.96,a:.152,b:.102},{y:1.08,a:.142,b:.096},{y:1.22,a:.162,b:.106},{y:1.36,a:.186,b:.114},{y:1.46,a:.192,b:.112},{y:1.52,a:.168,b:.097},{y:1.555,a:.10,b:.076},{y:1.57,a:.055,b:.052}],18,{col:c1,kind:kF});
    for(const s of [-1,1]) loft(b,[{x:s*.19,y:1.47,a:.052,b:.056},{x:s*.215,y:1.30,a:.046,b:.05},{x:s*.225,y:1.16,a:.04,b:.044},{x:s*.225,y:1.14,a:.01,b:.01}],10,{col:c1,kind:kF});
    loft(b,[{y:1.56,a:.045,b:.045},{y:1.67,a:.042,b:.044},{y:1.68,a:.02,b:.02}],12,{col:'#e9e2d6',kind:kG}); }),
  bags:()=>piece('s_bags',b=>{ for(let i=0;i<4;i++){ const c=i%2?'#f1ede6':'#1b1b1f'; bx(b,-.2+i*.03,.17+i*.005,i*.015,.32,.34,.12,c,kF,.006); rod(b,[-.28+i*.03,.34+i*.005,i*.015],[-.12+i*.03,.34+i*.005,i*.015],.004,c,kF,4); } }),
  shoewall:(L,H)=>piece('s_sw'+L,b=>{ const R=seedR(5); bq(b,0,H/2,-.19,L,H,.03,'#22252b',kG); for(let r=0;r<4;r++){ const y=.42+r*.5; bq(b,0,y,0,L,.018,.38,'#d8e2e8',kG); bq(b,0,y-.014,-.17,L,.01,.012,'#ffe9c4',RK.lamp);
    for(let x=-L/2+.18;x<L/2-.1;x+=.37) shoeAt(b,x,y+.009,.0,PRC2[R()*PRC2.length|0],['sneak','high','sneak','boot','dress','sneak'][R()*6|0]); } bq(b,0,H+.03,-.02,L,.06,.42,'#ff5a3c',kG); }),
  boxwall:(L,H)=>piece('s_bw'+L,b=>{ const R=seedR(9); for(let y=.0;y<H-.15;y+=.16) for(let x=-L/2+.2;x<L/2-.15;x+=.36){ const c=['#ff5a3c','#22262d','#f1efe9','#1f4e8c'][R()*4|0]; bq(b,x,y+.075,0,.34,.15,.24,c,kG); bq(b,x,y+.11,.121,.12,.03,.004,c==='#f1efe9'?'#22262d':'#f1efe9',kG); } }),
  otto:(L)=>piece('s_ot'+L,b=>{ bx(b,0,.36,0,L,.18,.5,'#2b2f36',kL,.05); bx(b,0,.13,0,L-.1,.26,.42,'#17181a',kB,.02); }),
  podium:()=>piece('s_pod',b=>{ turn(b,0,0,0,[[0,.32],[.9,.32],[.92,.34],[.95,.34]],'#f1efe9',kG,24); shoeAt(b,-.06,.95,0,'#ff5a3c','high'); shoeAt(b,.08,.95,.04,'#f1efe9','sneak'); }),
  bchair:()=>piece('s_bch',b=>{ turn(b,0,0,0,[[0,.30],[.03,.30],[.05,.22],[.06,.06]],'#c9ced3',kC,24); cy(b,0,.06,.40,0,.055,'#c9ced3',kC,14); bx(b,0,.44,.02,.6,.05,.56,'#c9ced3',kC,.015); bx(b,0,.50,.02,.56,.12,.52,'#7a1420',kL,.045);
    bx(b,0,.86,-.27,.54,.66,.12,'#7a1420',kL,.05); bx(b,0,1.27,-.29,.30,.16,.10,'#7a1420',kL,.04); rod(b,[0,1.19,-.30],[0,1.12,-.30],.012,'#c9ced3',kC,6);
    for(const s of [-1,1]){ bx(b,s*.31,.70,.04,.08,.05,.46,'#1b1b1f',kL,.02); for(const z of [.22,-.16]) rod(b,[s*.31,.53,z],[s*.31,.68,z],.012,'#c9ced3',kC,6); } rod(b,[0,.42,.26],[0,.22,.48],.014,'#c9ced3',kC,8); bx(b,0,.20,.52,.36,.03,.14,'#c9ced3',kC,.01); }),
  station:()=>piece('s_sta',b=>{ bx(b,0,.40,0,1.2,.80,.52,'#1f2a44',kW,.01); bx(b,0,.82,.0,1.24,.04,.56,'#e9e6df',RK.marble,.01); for(const x of [-.3,.3]) bq(b,x,.55,.262,.5,.3,.008,'#2a3a5c',kW);
    bx(b,0,1.52,-.24,1.0,1.12,.03,'#4f5f68',kG,.004); for(const [x,y,w,h] of [[0,2.1,1.08,.05],[0,.94,1.08,.05],[-.53,1.52,.05,1.2],[.53,1.52,.05,1.2]]) bx(b,x,y,-.23,w,h,.05,'#c9a227',kM,.01);
    bottle(b,-.42,.84,-.1,.22,.035,'#1f4e8c',kG,'#f4f1ea'); bottle(b,-.33,.84,-.12,.18,.03,'#c8102e',kG,'#f4f1ea'); bottle(b,.4,.84,-.1,.24,.032,'#f4f1ea',kG,'#1f2a44'); turn(b,.26,.84,.0,[[0,.06],[.03,.06],[.10,.05],[.12,.0]],'#cfe8f0',kG,14);
    bx(b,-.08,.865,.08,.05,.05,.16,'#1b1b1f',kB,.012); bx(b,.06,.856,.1,.12,.02,.04,'#c9ced3',kC,.006); }),
  pole:()=>piece('s_pole',b=>{ turn(b,0,0,0,[[0,.10],[.05,.10],[.08,.055],[.1,.05]],'#c9ced3',kC,16); loft(b,[{y:.1,a:.048,b:.048},{y:1.12,a:.048,b:.048}],20,{col:'#f4f1ea',kind:kG});
    for(const [c,o] of [['#c8102e',0],['#1f4e8c',Math.PI]]) sheet(b,48,1,(u,v)=>{ const y=.12+u*.98, a=o+u*TAU*2.5+(v-.5)*1.0; return [Math.sin(a)*.0492,y,Math.cos(a)*.0492]; },c,kG); turn(b,0,1.12,0,[[0,.05],[.02,.062],[.07,.05],[.11,.0]],'#c9ced3',kC,16); }),
  wbench:(L)=>piece('s_wb'+L,b=>{ for(const s of [-1,1]) for(const z of [-.18,.18]) cy(b,s*(L/2-.1),0,.40,z,.016,'#c9ced3',kC,8); bx(b,0,.43,0,L,.08,.48,'#7a1420',kL,.035); bx(b,0,.75,-.22,L,.42,.07,'#7a1420',kL,.03); }),
  sink:()=>piece('s_sink',b=>{ bx(b,0,.42,0,1.0,.84,.5,'#1f2a44',kW,.01); turn(b,0,.82,.02,[[0,.12],[.04,.20],[.10,.23],[.12,.24]],'#f4f1ea',kG,18); rod(b,[0,.92,-.2],[0,1.12,-.2],.014,'#c9ced3',kC,8); rod(b,[0,1.12,-.2],[0,1.08,-.06],.012,'#c9ced3',kC,8); }),
  inkbed:()=>piece('s_ib',b=>{ turn(b,0,0,0,[[0,.28],[.02,.28],[.04,.06]],'#1b1b1f',kB,18); cy(b,0,.04,.52,0,.045,'#c9ced3',kC,12); bx(b,0,.54,0,.7,.05,.5,'#1b1b1f',kM,.01);
    bx(b,-.3,.64,0,1.5,.13,.66,'#141416',kL,.05); const a=.5, c=Math.cos(a), s=Math.sin(a); boxR(b,.85,.64,0,.8,.13,.66,.05,'#141416',kL,(x,y,z)=>{ const dx=x-.45, dy=y-.64; return [.45+dx*c-dy*s,.64+dx*s+dy*c,z]; });
    for(const sd of [-1,1]) bx(b,.05,.70,sd*.42,.5,.05,.12,'#141416',kL,.02); }),
  tray:()=>piece('s_tray',b=>{ turn(b,0,0,0,[[0,.2],[.02,.2],[.03,.03]],'#1b1b1f',kB,14); cy(b,0,.03,.95,0,.014,'#c9ced3',kC,8); bx(b,0,.96,0,.42,.02,.32,'#c9ced3',kC,.006);
    ['#1a1a1c','#c8202e','#1f6b3a','#1f4e8c','#c9a227','#7a3fa0'].forEach((c,i)=>turn(b,-.15+i*.06,.97,-.08,[[0,.012],[.018,.013],[.02,.0]],c,kG,8)); bx(b,.08,.99,.06,.15,.035,.04,'#22262d',kM,.008); rod(b,[.15,.99,.06],[.21,.98,.06],.004,'#c9ced3',kC,5); }),
  inkshelf:(L)=>piece('s_ish'+L,b=>{ const R=seedR(21); for(const y of [0,.36]){ bq(b,0,y,0,L,.025,.22,'#2a2628',kW); for(let x=-L/2+.08;x<L/2-.05;x+=.085) bottle(b,x,y+.012,0,.12+R()*.04,.025,['#c8202e','#1a1a1c','#1f6b3a','#1f4e8c','#c9a227','#7a3fa0','#e8692a','#f1efe9'][R()*8|0],kG,'#f4f1ea',6); } }),
  jcase:()=>piece('s_jc',(b,g)=>{ bx(b,0,.02,0,1.1,.04,.45,'#1b1b1f',kB,.008); bq(b,0,.045,0,1.04,.01,.4,'#3a1a24',kF); for(let i=0;i<12;i++) ball(b,-.45+(i%6)*.18,.055,-.1+(i/6|0)*.2,.009,.009,.009,i%3?'#c9ccd1':'#d4af37',kC,6,4);
    boxR(g,0,.12,0,1.1,.16,.45,.003,'#fff',9); })};
const STROOMS={
  cloth(R,S,K){ const e=R.hw-.3, D=R.D, lux=/Maison/.test(S.nm); shell(R,{f:[RK.board,lux?'#cdb79a':'#b89d7d'],w:[RK.paint,lux?'#ece7de':'#f1ede6'],low:lux?[RK.panel,'#ddd3c3',1.05]:null,c:[RK.ceil,'#f6f3ec'],rail:lux?'#c9a227':null,railK:kM,skirt:'#1b1b1f'});
    lights(R,RP.panel(1.2,.6),grid([-3,0,3],[2.6,5.6,8.6]),{k:22,at:[[-3,3],[3,3],[-3,7.4],[3,7.4]]},[1,.95,.88]);
    counter(R,-5.7,-1,D-3.6,D-2.9,1.0,lux?'#2a2420':'#1b1b1f',kG,lux?'#e9e2d6':'#e9e6df',{tk:lux?RK.marble:kG,led:lux?'#ffd9a0':undefined}); R.put(RP.till(),-3.6,D-3.25,1.0,'b').pic('till',-3.6,1.35,D-3.213,.32,.22,'b',1).put(STP.bags(),-1.8,D-3.3,1.0,'f');
    R.put(STP.cubby(11.2,2.5),0,D-.46,0,'f'); for(const v of [3.2,5.8]) R.put(STP.rack(3.2,v*7|0),3.8,v,0,'f'); R.put(STP.table(),-3.5,3.8,0,'f');
    R.box(-e+.01,-e+.04,1.2,2.8,.25,2.2,'#4f5f68',kG,.004); for(const [v0,v1,y0,y1] of [[1.15,2.85,2.2,2.26],[1.15,2.85,.19,.25],[1.15,1.2,.19,2.26],[2.8,2.85,.19,2.26]]) R.box(-e+.02,-e+.07,v0,v1,y0,y1,lux?'#c9a227':'#1b1b1f',kM,.006);
    R.put(STP.mann(lux?'#3a3d43':'#d9a227',lux?'#1c1c1f':'#2b3440'),-3.6,1.0,0,'f').put(STP.mann(lux?'#b48a5a':'#c8102e',lux?'#3a3d43':'#1c1c1f'),3.6,1.0,0,'f');
    R.frame('fpost0',e-.035,2.25,8.2,.72,1.0,'l',lux?'#c9a227':'#1b1b1f').put(RP.ficus(),e-.55,D-1.1,.03,'f').pic('clock',-3.3,3.05,D-.335,.40,.40,'f');
    if(lux) for(const v of [3.8,7.0]) R.put(RP.pend('#c9a227',1.0),-3.5,v,2.45,'f').lamp(-3.5,v,2.35,8,[1,.82,.6],6,-.2); },
  shoes(R,S,K){ const e=R.hw-.3, D=R.D; shell(R,{f:[RK.conc,'#bdb8ae'],w:[RK.paint,'#2b2f36'],c:[RK.paint,'#202329'],skirt:'#ff5a3c'});
    lights(R,RP.panel(1.2,.6),grid([-2.4,2.4],[2.6,5.6,8.6]),{k:24,at:[[-2.6,3],[2.6,3],[-2.6,7.4],[2.6,7.4]]},[1,.96,.9]);
    for(const s of [-1,1]) R.put(STP.shoewall(5.8,2.3),s*(e-.2),3.9,0,s<0?'r':'l');
    counter(R,-5.7,-1,D-3.6,D-2.9,1.0,'#2b2f36',kG,'#e9e6df',{tk:kG,led:'#ff5a3c'}); R.put(RP.till(),-3.6,D-3.25,1.0,'b').pic('till',-3.6,1.35,D-3.213,.32,.22,'b',1);
    R.put(STP.boxwall(5.0,2.4),-3.3,D-.45,0,'f'); for(const u of [-1.4,1.8]) R.put(STP.otto(1.2),u,6.25,0,'f'); R.put(STP.podium(),-2.6,2.1,0,'f');
    R.box(3.0,3.8,D-1.2,D-1.16,.1,1.75,'#4f5f68',kG,.004).box(2.96,3.84,D-1.24,D-1.12,1.75,1.8,'#ff5a3c',kG,.006).box(2.96,3.84,D-1.24,D-1.12,.05,.1,'#ff5a3c',kG,.006);
    R.frame('fpost1',1.0,2.1,D-.335,.72,1.0,'f','#ff5a3c').frame('fpost1',5.2-0,2.1,D-.335,.72,1.0,'f','#ff5a3c'); },
  barber(R,S,K){ const e=R.hw-.3, D=R.D, hw=R.hw; shell(R,{f:[RK.tile,'#ebe7df'],w:[RK.paint,'#e9e2d4'],low:[RK.panel,'#1f2a44',1.1],c:[RK.paint,'#f1ece3'],rail:'#c8102e',railK:kG,skirt:'#111'});
    lights(R,RP.panel(1.2,.6),grid([-2.8,2.8],[2.6,5.6,8.6]),{k:22,at:[[-2.8,3],[2.8,3],[-2.8,7.4],[2.8,7.4]]},[1,.96,.9]);
    for(const v of [3.0,5.6]){ R.put(STP.station(),hw-.62,v,0,'l').put(STP.bchair(),hw-1.5,v,0,'r').lamp(hw-.9,v,2.2,6,[1,.95,.88],4,-.2); }
    R.put(STP.wbench(2.2),-e+.25,2.5,0,'r'); counter(R,-5.7,-1,D-3.6,D-2.9,1.0,'#1f2a44',kW,'#e9e6df',{slat:'#2a3a5c'}); R.put(RP.till(),-3.6,D-3.25,1.0,'b').pic('till',-3.6,1.35,D-3.213,.32,.22,'b',1);
    R.put(RP.wallrack(4.4,1.3,73,'jar'),-3.35,D-.5,1.12,'f').put(STP.sink(),e-.5,D-1.0,0,'f'); R.tick.push([STP.pole(),-4.7,.8,.0,1.4]);
    R.frame('cuts',-e+.035,1.95,6.6,1.1,1.0,'r','#c9a227').pic('clock',.8,3.05,D-.335,.40,.40,'f').put(RP.ficus(),-e+.5,D-1.2,.03,'f').put(RP.mags(),-e+.12,4.4,.03,'r'); },
  tattoo(R,S,K){ const e=R.hw-.3, D=R.D; shell(R,{f:[RK.board,'#3a3034'],w:[RK.brick,'#4a3a3e'],low:[RK.panel,'#1c1a1f',1.0],c:[RK.paint,'#151316'],rail:'#b31b3a',railK:RK.lamp,skirt:'#0e0d10'});
    lights(R,RP.panel(1.2,.6),grid([-3,1.5],[3,7.4]),{k:15,at:[[-3,3],[2.4,3],[-2.2,7.4]]},[1,.86,.72]);
    counter(R,-5.7,-2.6,2.0,2.6,1.05,'#1a1a1c',kB,'#2a2628',{tk:kG,led:'#b31b3a'}); R.put(STP.jcase(),-4.3,2.3,1.05,'f').put(RP.till(),-3.1,2.35,1.05,'f',.9);
    R.put(STP.inkbed(),3.2,7.0,0,'f').put(STP.tray(),5.15,7.0,0,'f').put(RP.stool('#141416'),3.0,6.1,.03,'f').put(RP.floorlamp(),1.55,7.75,.03,'f').lamp(3.0,7.0,1.8,9,[1,.96,.9],4,-.3);
    for(let k=0;k<6;k++) R.frame('flash'+(k%2),-e+.035,1.78,4.7+k*1.0,.8,.73,'r','#2a1a10'); R.pic('n_ink',0,2.82,D-.335,2.4,.6,'f',1);
    R.put(STP.inkshelf(2.2),e-.13,4.2,1.35,'l').put(RP.sofa(1.8,'#141416','#b31b3a'),e-.5,2.1,.03,'l').frame('art4',e-.035,2.0,8.6,1.2,.9,'l','#141416').put(RP.ficus(),-e+.5,D-1.1,.03,'f'); } };
for(const k in STROOMS) ROOMF[k]=STROOMS[k];
