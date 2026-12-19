// Heat Six · Fishing. Buy a rod and bait at a gun store's Fishing counter, take the rod out (weapon wheel, Items), stand at the
// water's edge and cast. Twelve kinds of Lake Ontario fish, each with its own bait, spot, time of day and fight. A better rod holds a
// heavier fish; with a weak rod and a big fish on, the line snaps (the fish and the lure go with it, never the rod: rods last for
// ever). The catch goes in your cooler: sell it back at the counter.

// ================= rods, bait, fish =================
const RODS=[null,
  {nm:'Dockside rod',p:120,kg:4,reel:2.1,col:'#2f6b3a'},
  {nm:'Graphite rod',p:480,kg:9,reel:2.5,col:'#23324d'},
  {nm:'Carbon pro rod',p:1400,kg:18,reel:2.9,col:'#18181c'},
  {nm:'Big Water rod',p:3600,kg:32,reel:3.3,col:'#7a1f1f'}];
const BAITS={
  worm:{nm:'Nightcrawlers',p:8,n:12,eat:1,g:'worm',d:'Perch, sunfish, rock bass, catfish'},
  minnow:{nm:'Minnows',p:16,n:10,eat:1,g:'minnow',d:'Bass, walleye, perch, pike'},
  corn:{nm:'Sweet corn',p:6,n:15,eat:1,g:'corn',d:'Carp. Catfish like it too'},
  spinner:{nm:'Spinners',p:28,n:4,eat:0,g:'lure',d:'Bass, pike, muskie · lost only if the line snaps'},
  spoon:{nm:'Trolling spoons',p:45,n:3,eat:0,g:'lure',d:'Salmon and lake trout, out in the open lake past the islands · lost only if the line snaps'}};
const BAITK=['worm','minnow','corn','spinner','spoon'];
// kg: the range (most are small, a few are trophies) · fight: how hard it pulls · v: $ a kilo · bait/zone: what it takes and where it
// lives (shore: rocks and weeds near land, bay: the harbour, deep: open water) · night: how much more it bites after dark
const FISH={
  perch:{nm:'Yellow perch',kg:[.12,.65],fight:.8,v:14,bait:{worm:3,minnow:2},zone:{shore:2,bay:3,deep:.5},night:.6},
  sunfish:{nm:'Pumpkinseed',kg:[.08,.35],fight:.7,v:10,bait:{worm:3,corn:.5},zone:{shore:3,bay:1.5,deep:0},night:.4},
  rockbass:{nm:'Rock bass',kg:[.15,.7],fight:.9,v:12,bait:{worm:2.5,minnow:1.5,spinner:.6},zone:{shore:3,bay:2,deep:.3},night:.8},
  smallmouth:{nm:'Smallmouth bass',kg:[.5,3.2],fight:1.35,v:22,bait:{minnow:2.5,spinner:2.5,worm:.6},zone:{shore:2,bay:2.5,deep:1},night:.6,jump:1},
  largemouth:{nm:'Largemouth bass',kg:[.7,4.5],fight:1.3,v:22,bait:{spinner:3,minnow:1.5,worm:.5},zone:{shore:3,bay:2,deep:.2},night:.5,jump:1},
  walleye:{nm:'Walleye',kg:[.6,5.5],fight:1,v:26,bait:{minnow:3,worm:1,spinner:.8},zone:{shore:.6,bay:2,deep:2.5},night:2.2},
  pike:{nm:'Northern pike',kg:[1.5,11],fight:1.45,v:20,bait:{spinner:3,minnow:2,spoon:1.2},zone:{shore:2.5,bay:2,deep:.7},night:.5},
  muskie:{nm:'Muskellunge',kg:[5,24],fight:1.7,v:40,bait:{spinner:.35,spoon:.25},zone:{shore:.8,bay:1,deep:.8},night:.6},
  laketrout:{nm:'Lake trout',kg:[1.8,14],fight:1.25,v:24,bait:{spoon:3,minnow:.8},zone:{shore:0,bay:.3,deep:3},night:.6},
  salmon:{nm:'Chinook salmon',kg:[3,20],fight:1.75,v:30,bait:{spoon:3,minnow:.4},zone:{shore:.1,bay:.6,deep:3},night:.7,jump:1},
  carp:{nm:'Common carp',kg:[2,17],fight:1.15,v:6,bait:{corn:4,worm:.7},zone:{shore:2.5,bay:2.5,deep:.3},night:1},
  catfish:{nm:'Channel catfish',kg:[1,12],fight:1.2,v:15,bait:{worm:2,corn:1.2,minnow:1},zone:{shore:1.5,bay:2.5,deep:1},night:3,day:.25}};
const FISHK=Object.keys(FISH), COOLMAX=25;
const fishVal=(s,kg)=>Math.round(5+FISH[s].v*kg), fishLen=(s,kg)=>FLOOK[s].c*Math.cbrt(kg); // a fish's price and length (m)
// what you carry for it: the rod (its tier), bait counts, the bait on your hook, the cooler and your log, saved with everything else
{ const IN=invNew, IC=invClean;
  const add=(I,o)=>{ I.rod=0; I.bait={}; I.baitSel=''; I.cool=[]; I.flog={}; if(!o||typeof o!=='object') return I;
    I.rod=clamp(o.rod|0,0,RODS.length-1); if(o.bait) for(const k of BAITK) if(o.bait[k]>0) I.bait[k]=clamp(o.bait[k]|0,0,99); if(BAITS[o.baitSel]) I.baitSel=o.baitSel;
    if(Array.isArray(o.cool)) for(const c of o.cool.slice(0,COOLMAX)) if(Array.isArray(c)&&FISH[c[0]]&&+c[1]>0) I.cool.push([c[0],Math.round(+c[1]*100)/100]);
    if(o.flog) for(const k of FISHK){ const q=o.flog[k]; if(Array.isArray(q)&&q[0]>0) I.flog[k]=[q[0]|0,Math.round((+q[1]||0)*100)/100]; } return I; };
  invNew=function(){ return add(IN(),null); }; invClean=function(o){ return add(IC(o),o); }; P.inv=invClean(P.inv); }
// icons for the wheel and the HUD
{ const G={worm:'M3 14.5c1.6-3.3 4.4-3.3 6 0s4.4 3.3 6 0 4.2-3.4 6-1.2',minnow:'M3 12c3-4.4 9.4-5 13.4-1.6L21 7.5v9l-4.6-2.9C12.4 17 6 16.4 3 12z M7.3 11.2h.01',
  corn:'M12 2.8c2.9 0 4.8 3.3 4.8 8.2S14.6 21.2 12 21.2 7.2 15.9 7.2 11 9.1 2.8 12 2.8z M8.4 8.6h7.2 M7.8 12.6h8.4 M8.6 16.6h6.8 M12 3v18',
  lure:'M15.5 2.8c2.8.2 4.6 2.9 3.6 6.1l-5.6 9c-1.6 2.3-5 1.6-5.1-1.3l1.5-8.6c.6-3.3 2.9-5.4 5.6-5.2z M9.2 17.6l-3.6 3.6 M5.6 21.2l.4-2.4 M5.6 21.2l-2.2-.6',
  fish:'M2.5 12c3.2-4.6 10-5.2 14.2-1.6L21.5 7v10l-4.8-3.4C12.5 17.2 5.7 16.6 2.5 12z M7 11.2h.01 M11 8.6c.8 1.9.8 4.9 0 6.8'};
  for(const k in G) if(!GLY[k]) GLY[k]={fill:false,p:new Path2D(G[k]),d:G[k]}; }

// ================= the models =================
// every fish is drawn from a few numbers: c (length per kg^1/3), body height/width, where it's deepest (pk), how blunt the head is
// (hk), the tail stalk (ped), the tail's fork, its dorsal fin(s), colours and a pattern
const FLOOK={
  perch:{c:.37,hr:.12,wr:.065,pk:.38,hk:.75,ped:.3,fork:.35,dors:'two',back:'#55652a',side:'#c9b84a',belly:'#f1ead2',fin:'#e0742a',pat:'bars',pc:'#343a18'},
  sunfish:{c:.29,hr:.23,wr:.055,pk:.42,hk:.55,ped:.35,fork:.05,dors:'long',back:'#3f6a54',side:'#86a47c',belly:'#f09a2e',fin:'#6b7f52',pat:'speck',pc:'#e08a2a',pc2:'#3d86b8',ear:1},
  rockbass:{c:.3,hr:.2,wr:.07,pk:.4,hk:.55,ped:.34,fork:.08,dors:'long',back:'#4b3a22',side:'#8d6e3f',belly:'#d8c79f',fin:'#6e5530',pat:'rows',pc:'#2b2012',eye:'#c0281e'},
  smallmouth:{c:.36,hr:.14,wr:.07,pk:.4,hk:.55,ped:.3,fork:.12,dors:'two',back:'#4d4a26',side:'#9a8a4a',belly:'#e8e2c8',fin:'#7a6a36',pat:'bars',pc:'#5a4e22',eye:'#b8301e'},
  largemouth:{c:.36,hr:.15,wr:.075,pk:.42,hk:.5,ped:.3,fork:.1,dors:'two',back:'#3d5a2a',side:'#8da35a',belly:'#efecd8',fin:'#6d7d43',pat:'band',pc:'#24341a'},
  walleye:{c:.44,hr:.1,wr:.065,pk:.4,hk:.7,ped:.3,fork:.3,dors:'two',back:'#5a5a2a',side:'#b9a95a',belly:'#efeadc',fin:'#8a7a4a',pat:'mottle',pc:'#46461f',eye:'#e2e0c8'},
  pike:{c:.47,hr:.075,wr:.06,pk:.55,hk:.9,ped:.4,fork:.25,dors:'rear',back:'#2f4a26',side:'#6f8a3a',belly:'#efeedd',fin:'#a8622a',pat:'spots',pc:'#d8d9a0',snout:1},
  muskie:{c:.47,hr:.08,wr:.065,pk:.55,hk:.9,ped:.42,fork:.22,dors:'rear',back:'#5a5a3a',side:'#aaa272',belly:'#eeeadb',fin:'#9a6a3a',pat:'bars',pc:'#48482a',snout:1},
  laketrout:{c:.41,hr:.11,wr:.07,pk:.45,hk:.7,ped:.32,fork:.35,dors:'mid',back:'#3d4a44',side:'#7a8a80',belly:'#eeeeea',fin:'#8a8a7a',pat:'worms',pc:'#dde3dc'},
  salmon:{c:.42,hr:.13,wr:.075,pk:.45,hk:.75,ped:.3,fork:.2,dors:'mid',back:'#3d5a66',side:'#c8d0d4',belly:'#f4f4f2',fin:'#6a7a80',pat:'dots',pc:'#1d2a30'},
  carp:{c:.35,hr:.16,wr:.09,pk:.42,hk:.45,ped:.33,fork:.3,dors:'carp',back:'#6a5428',side:'#b8923a',belly:'#e8d8a6',fin:'#8a5a2a',pat:'scales',pc:'#5a4420',barb:.5},
  catfish:{c:.41,hr:.09,wr:.08,pk:.35,hk:.35,ped:.3,fork:.45,dors:'cat',back:'#4a5560',side:'#8a96a2',belly:'#eceef0',fin:'#5a6570',pat:'dots',pc:'#2a3038',barb:1}};
const FSHG={};
function fishGeo(s){ if(FSHG[s]) return FSHG[s]; const F=FLOOK[s], b=shp(), gl=MK.gloss, C0=rgb(F.back), C1=rgb(F.side), C2=rgb(F.belly), CP=rgb(F.pc), CP2=F.pc2?rgb(F.pc2):CP, CF=rgb(F.fin), cv=[0,0,0];
  const L0=.82, prof=v=>v<F.pk?Math.pow(Math.sin(v/F.pk*Math.PI/2),F.hk):1-(1-F.ped)*sst(v,F.pk,1), hm=v=>F.snout?lerp(.6,1,sst(v,0,.32)):1;
  const mix=(a,c,k)=>{ cv[0]=a[0]+(c[0]-a[0])*k; cv[1]=a[1]+(c[1]-a[1])*k; cv[2]=a[2]+(c[2]-a[2])*k; };
  const paint=(v,a,c)=>{ mix(C0,C1,sst(.78-c,0,.62)); const top=[cv[0],cv[1],cv[2]]; mix(top,C2,sst(-c,.12,.55)); let k=0, col=CP;
    if(F.pat==='bars'&&c>-.4&&v>.22&&v<.85) k=sst(Math.sin(v*TAU*6.5+.4),.35,.75)*.75;
    else if(F.pat==='band'&&Math.abs(c-.05-.06*Math.sin(v*30))<.2&&v>.18&&v<.9) k=.8;
    else if(F.pat==='spots'&&c>-.45&&c<.85&&v>.2) k=sst(Math.sin(v*88)*Math.sin(a*7+v*13),.5,.7);
    else if(F.pat==='worms'&&c>-.35&&v>.15) k=sst(Math.sin(v*72+a*5)*Math.sin(v*41-a*9),.45,.65)*.85;
    else if(F.pat==='dots'&&c>.05&&v>.15) k=sst(Math.sin(v*118)*Math.sin(a*11),.72,.85);
    else if(F.pat==='scales'&&c>-.6&&v>.2){ const q=Math.min(Math.abs(Math.sin(v*62+a*4.2)),Math.abs(Math.sin(v*62-a*4.2))); k=(1-sst(q,.05,.3))*.55; }
    else if(F.pat==='speck'&&c>-.3&&v>.2){ const q=Math.sin(v*80)*Math.sin(a*12); k=sst(q,.55,.75)*.8; if(q<-.7){ col=CP2; k=.75; } }
    else if(F.pat==='rows'&&c>-.55&&v>.22) k=sst(Math.sin(a*9),.78,.95)*sst(Math.sin(v*70),.2,.6)*.85;
    else if(F.pat==='mottle'&&c>-.2) k=sst(Math.sin(v*23+a*3)*Math.sin(v*11-a*5),.3,.6)*.6;
    if(k>0) mix(cv.slice(),col,k);
    if(F.ear&&Math.hypot((v-.235)*3.2,c-.42)<.13){ col=Math.hypot((v-.235)*3.2,c-.42)<.08?[.05,.06,.07]:rgb('#d8342a'); mix(cv.slice(),col,.95); }
    if(v>.205&&v<.225&&c>-.7) mix(cv.slice(),[0,0,0],.28); // the gill cover's edge
    if(v<.045&&c<.1&&c>-.6) mix(cv.slice(),[.08,.06,.05],.7); // the mouth
    return [cv[0],cv[1],cv[2]]; };
  // the body: a sheet wrapped round, nose at +z (.5), tail stalk at -.32
  sheet(b,14,18,(u,v)=>{ const a=u*TAU, s=Math.sin(a), c=Math.cos(a), r=prof(v)+(v<.01?.0:0), z=.5-L0*v, h=F.hr*r*hm(v)*(c<0?1.06:1);
    return [F.wr*r*s*(1-.12*Math.max(0,-c)),h*c,z,paint(v,a,c)]; },F.side,gl);
  const fin=(f,nu,nv)=>sheet(b,nu||3,nv||3,f,CF,MK.cloth,true), backY=v=>F.hr*prof(v)*hm(v), zz=v=>.5-L0*v;
  // tail
  const ph=F.hr*F.ped; fin((u,v)=>{ const w=u*2-1, z=-.3-.2*v*(1-F.fork*(1-Math.abs(w))*1.6), h=lerp(ph*.95,F.hr*1.12,v); return [0,w*h,z,mix(CF,[.1,.1,.1],v*.25)||[cv[0],cv[1],cv[2]]]; },6,3);
  // dorsal fins
  const dorsal=(v0,v1,ht,spiny)=>fin((u,v)=>{ const vv=lerp(v0,v1,u), sh=Math.sin(Math.PI*Math.min(1,u*1.15))*(spiny?(.75+.25*Math.abs(Math.sin(u*Math.PI*7))):1); return [0,backY(vv)-.004+F.hr*ht*sh*v,zz(vv)-v*.015]; },8,2);
  if(F.dors==='two'){ dorsal(.3,.5,.55,1); dorsal(.52,.7,.45); } else if(F.dors==='long'){ dorsal(.3,.52,.4,1); dorsal(.52,.74,.55); }
  else if(F.dors==='rear') dorsal(.68,.82,.75); else if(F.dors==='mid'){ dorsal(.36,.52,.62); dorsal(.74,.79,.22); }
  else if(F.dors==='carp') fin((u,v)=>{ const vv=lerp(.33,.72,u); return [0,backY(vv)-.004+F.hr*(.75-.5*u)*v,zz(vv)-v*.02]; },8,2);
  else if(F.dors==='cat'){ dorsal(.28,.37,.75); dorsal(.72,.79,.25); }
  // anal fin, pelvic and pectoral fins
  fin((u,v)=>{ const vv=lerp(.64,.78,u); return [0,-backY(vv)*1.04+.004-F.hr*.42*Math.sin(Math.PI*u)*v,zz(vv)-v*.02]; },4,2);
  for(const sd of [-1,1]){ const vp=.24, xp=F.wr*prof(vp)*.85*sd, yp=-F.hr*.25;
    fin((u,v)=>[xp+sd*.05*v*(.6+.4*u),yp+(u-.5)*.04*(1-.75*v*v)-.02*v,zz(vp)-.08*v*(1-.25*Math.abs(u-.5))-.01*u],3,3);
    const vq=.38; fin((u,v)=>[sd*(F.wr*.4+.025*v),-backY(vq)*1.02+.003-.03*v,zz(vq)-.06*v+(u-.5)*.03*(1-.7*v)],3,2); }
  // eyes (and a catfish's whiskers)
  const ve=.085, ye=F.hr*prof(ve)*hm(ve)*(F.snout?.45:.32), xe=F.wr*prof(ve)*.86, er=Math.max(.018,F.hr*.17);
  for(const sd of [-1,1]){ ball(b,sd*xe,ye,zz(ve),er*.35,er,er,F.eye||'#c9a64a',gl,10,5); ball(b,sd*(xe+er*.18),ye,zz(ve),er*.3,er*.62,er*.62,'#07080a',gl,8,4); }
  if(F.barb) for(const sd of [-1,1]){ const k=F.barb, bc=F.barb<1?F.belly:'#2a3038'; rod(b,[sd*.02,-F.hr*.2,.49],[sd*.02+sd*.07*k,-F.hr*(.2+.55*k),.49-.07*k],.0035,bc,MK.black,4); if(k>=1) rod(b,[sd*.012,-F.hr*.35,.47],[sd*.04,-F.hr*1.0,.43],.0025,bc,MK.black,4); }
  return FSHG[s]=sbGeo(b); }
function fishMesh(s,kg){ const m=new THREE.Mesh(fishGeo(s),MULTI), L=fishLen(s,kg); m.scale.set(L,L,L); m.castShadow=true; m.userData.keep=true; return m; }
// the rod: cork handle, reel seat, a spinning reel underneath (the +z side), guides, and a blank in three pieces that bend
const RODG={};
function rodGeos(t){ if(RODG[t]) return RODG[t]; const R=RODS[t], col=R.col, cork='#c49a62', ch=MK.chrome;
  const ring=(b,y,rr,off)=>{ rod(b,[0,y,0],[0,y,off-rr],.0014,'#9aa0a8',ch,4); sheet(b,10,3,(u,v)=>{ const A=u*TAU, B=v*TAU; const q=rr+.0016*Math.cos(B); return [q*Math.cos(A),y+.0016*Math.sin(B),off+q*Math.sin(A)]; },'#c9ced6',ch); };
  const base=shp(); loft(base,[{y:-.34,a:.0175,b:.0175,col:'#1d1f23',kind:MK.black},{y:-.325,a:.0175,b:.0175,col:cork,kind:MK.cloth,cut:1},{y:-.2,a:.0158,b:.0158},{y:-.06,a:.0145,b:.0145},
    {y:-.06,a:.0122,b:.0122,col:'#2a2d33',kind:ch,cut:1},{y:.06,a:.0122,b:.0122},{y:.06,a:.0135,b:.0135,col:cork,kind:MK.cloth,cut:1},{y:.15,a:.0112,b:.0112},{y:.15,a:.0086,b:.0086,col,kind:MK.gloss,cut:1},{y:.7,a:.0062,b:.0062}],10);
  rod(base,[0,-.012,.011],[0,-.012,.052],.0055,'#2a2d33',ch,6); ball(base,0,-.012,.066,.024,.028,.021,'#2b2f36',ch,10,5);
  loft(base,[{y:.012,a:.02,b:.02,z:.066,col:'#c9ced6',kind:ch},{y:.04,a:.022,b:.022,z:.066},{y:.046,a:.015,b:.015,z:.066}],12);
  rod(base,[.022,-.012,.066],[.046,-.012,.066],.0035,'#c9ced6',ch,6); rod(base,[.046,-.012,.066],[.046,-.05,.082],.003,'#c9ced6',ch,6); boxR(base,.054,-.05,.082,.014,.02,.011,.005,'#1d1f23',MK.black);
  ring(base,.32,.011,.024); ring(base,.58,.008,.019);
  const L=[.5,.45,.36], r0=[.0062,.0045,.0031,.0019], segs=[];
  for(let i=0;i<3;i++){ const b=shp(); loft(b,[{y:0,a:r0[i],b:r0[i],col,kind:MK.gloss},{y:L[i],a:r0[i+1],b:r0[i+1]}],8); ring(b,L[i]*.55,.0055-i*.0012,.012-i*.002);
    if(i===2){ ring(b,L[i]-.004,.0026,.0058); } segs.push(sbGeo(b)); }
  return RODG[t]={base:sbGeo(base),segs,L}; }
function rodMesh(t){ const G=rodGeos(t), root=new THREE.Group(), mk=g=>{ const m=new THREE.Mesh(g,MULTI); m.castShadow=true; m.userData.keep=true; return m; };
  root.add(mk(G.base)); let par=root, y=.7; const seg=[];
  for(let i=0;i<3;i++){ const g=new THREE.Group(); g.position.y=y; par.add(g); g.add(mk(G.segs[i])); seg.push(g); par=g; y=G.L[i]; }
  const tip=new THREE.Object3D(); tip.position.y=G.L[2]; par.add(tip); root.userData={seg,tip}; return root; }
let BOBG=null; function bobMesh(){ if(!BOBG){ const b=shp(); loft(b,[{y:-.026,a:.002,b:.002,col:'#f4f4f2',kind:MK.gloss},{y:-.019,a:.016,b:.016},{y:-.008,a:.022,b:.022},{y:0,a:.023,b:.023},{y:0,a:.023,b:.023,col:'#d8312a',cut:1},{y:.01,a:.021,b:.021},{y:.019,a:.014,b:.014},{y:.025,a:.003,b:.003}],12);
  rod(b,[0,.022,0],[0,.06,0],.0022,'#d8312a',MK.gloss,5); BOBG=sbGeo(b); } const m=new THREE.Mesh(BOBG,MULTI); m.scale.setScalar(1.8); m.castShadow=true; return m; } // a touch big, so it reads from the shore

// ================= fishing =================
const FSH={st:'off',t:0,pow:0,sh:false,bx:0,by:0,bz:0,x0:0,y0:0,z0:0,tx:0,tz:0,dur:1,zone:'bay',next:0,nibs:0,twT:-9,biteT:0,dead:false,f:null,ph:0,tipT:0,
  line:null,lp:null,bob:null,fm:null,show:0,card:null,cardT:0,bar:null,jig:0,msgT:-9,tw:new THREE.Vector3(),ang:0,rk:0};
const isWet=(x,z)=>!isLand(x,z);
function fishEdge(){ if(P.mode!=='foot'||P.zone||P.wet||pY()>3.2) return -1; const sx=Math.sin(P.h), sz=Math.cos(P.h); // how far ahead the water starts (-1: none within reach)
  for(let d=1;d<=7;d+=.5) if(isWet(P.x+sx*d,P.z+sz*d)) return d; return -1; }
// where the float lands: by the rocks (within 9 m of land), the harbour, or the open lake (south of the islands, nothing but water beyond)
function fishZone(x,z){ for(let k=0;k<8;k++){ const a=k/8*TAU; for(const r of [4.5,9]) if(!isWet(x+Math.sin(a)*r,z+Math.cos(a)*r)) return 'shore'; }
  if(z>360){ for(let d=20;d<=160;d+=20) if(!isWet(x,z+d)) return 'bay'; return 'deep'; } return 'bay'; }
const ZONEN={shore:'By the rocks',bay:'The harbour',deep:'Open lake'};
function fishPick(){ const bait=P.inv.baitSel, nt=NIGHT>.5; let W=0; const w={};
  for(const s of FISHK){ const F=FISH[s]; const k=(F.bait[bait]||0)*(F.zone[FSH.zone]||0)*(nt?F.night:(F.day||1)); if(k>0){ w[s]=k; W+=k; } }
  if(W<=0) return null; let r=Math.random()*W; for(const s in w){ r-=w[s]; if(r<=0) return s; } return Object.keys(w)[0]; }
function fishWeight(){ const bait=P.inv.baitSel, nt=NIGHT>.5; let W=0; for(const s of FISHK){ const F=FISH[s]; W+=(F.bait[bait]||0)*(F.zone[FSH.zone]||0)*(nt?F.night:(F.day||1)); } return W; }
function fishPlan(first){ const W=fishWeight(); FSH.dead=W<=0; FSH.t=0; FSH.nibs=Math.random()<.6?1+(Math.random()<.4?1:0):0;
  FSH.next=FSH.dead?1e9:(first?5:3)+Math.random()*12/clamp(W/4,.5,2); }
function fishBaitLeft(){ return P.inv.bait[P.inv.baitSel]|0; }
function fishUseBait(){ const k=P.inv.baitSel; if(!k) return; P.inv.bait[k]=Math.max(0,(P.inv.bait[k]|0)-1); if(!P.inv.bait[k]){ delete P.inv.bait[k]; } hudT=0; }
function fishSay(t,c){ toast(t,c||''); }
// the objects in the water and in the air
function fishObjs(){ if(!FSH.line){ FSH.lp=new Float32Array(20*3); const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.BufferAttribute(FSH.lp,3));
    FSH.line=new THREE.Line(g,new THREE.LineBasicMaterial({color:'#eef0f2',transparent:true,opacity:.6})); FSH.line.frustumCulled=false; }
  if(!FSH.bob) FSH.bob=bobMesh(); if(!FSH.line.parent) scene.add(FSH.line); if(!FSH.bob.parent) scene.add(FSH.bob); FSH.line.visible=FSH.bob.visible=true; }
function fishClear(){ for(const o of [FSH.line,FSH.bob,FSH.fm]) if(o&&o.parent) o.parent.remove(o); FSH.fm=null; FSH.f=null; FSH.st='off'; if(FSH.bar) FSH.bar.hidden=true; }
// the HUD: a small bar for the cast's power and the line's tension
function fishBar(on,lab,right,k,col,red){ let e=FSH.bar; if(!on){ if(e) e.hidden=true; return; }
  if(!e){ e=FSH.bar=document.createElement('div'); e.id='fbar'; e.innerHTML='<div class="fh"><b></b><span></span></div><div class="ft"><u></u><i></i></div>'; $('hud').appendChild(e); }
  e.hidden=false; const h=e.firstChild; if(h.firstChild.textContent!==lab) h.firstChild.textContent=lab; if(h.lastChild.textContent!==right) h.lastChild.textContent=right;
  const i=e.lastChild.lastChild; i.style.width=(clamp(k,0,1)*100).toFixed(1)+'%'; i.style.background=col; e.lastChild.firstChild.style.display=red?'':'none'; }
function fishCard(s,kg,tags){ let e=FSH.card; if(!e){ e=FSH.card=document.createElement('div'); e.id='fcard'; $('hud').appendChild(e); }
  const cm=Math.round(fishLen(s,kg)*100); e.innerHTML=`${glyphSvg('fish')}<div><small>${tags.length?tags.join(' · '):'Caught'}</small><b>${FISH[s].nm}</b><span>${kg.toFixed(2)} kg · ${cm} cm · ${money(fishVal(s,kg))}</span></div>`;
  e.hidden=false; e.style.animation='none'; void e.offsetWidth; e.style.animation=''; FSH.cardT=4.2; }

// ---- each step ----
function fishCast(){ const e=fishEdge(); if(e<0){ fishSay('Get to the water\'s edge first'); FSH.st='idle'; return; }
  const sx=Math.sin(P.h), sz=Math.cos(P.h); let d=e+3+FSH.pow*15; while(d>e&&!isWet(P.x+sx*d,P.z+sz*d)) d-=.5; if(d<=e) d=e+1;
  const T=FSH.tw; FSH.x0=T.x; FSH.y0=T.y; FSH.z0=T.z; FSH.tx=P.x+sx*d; FSH.tz=P.z+sz*d; FSH.dur=.45+d*.045; FSH.t=0; FSH.st='cast'; FSH.zone=fishZone(FSH.tx,FSH.tz);
  uiSnd('move'); if(HSA()) try{ HSAudio.ui('wheel_tick'); }catch(e){} }
function fishHook(){ const s=fishPick(); if(!s){ FSH.st='wait'; fishPlan(); return; } const F=FISH[s], kg=+(F.kg[0]+(F.kg[1]-F.kg[0])*Math.pow(Math.random(),2.4)).toFixed(2);
  const d=hyp(FSH.bx-P.x,FSH.bz-P.z), ang=Math.atan2(FSH.bx-P.x,FSH.bz-P.z);
  FSH.f={s,kg,d,ang,a0:ang,x:FSH.bx,z:FSH.bz,run:true,runT:.8+Math.random(),side:Math.random()<.5?-1:1,sta:1,ten:.3,snapT:0,jump:-1,jx:0,jz:0,reelT:0};
  if(BAITS[P.inv.baitSel].eat) fishUseBait(); FSH.st='fight'; FSH.t=0; rumble(.7,.9,220); shakeAmt=Math.max(shakeAmt,.35); thud(.25); }
function fishSnap(rodToo){ const f=FSH.f; FSH.f=null; if(FSH.fm&&FSH.fm.parent) FSH.fm.parent.remove(FSH.fm); FSH.fm=null;
  if(!BAITS[P.inv.baitSel].eat) fishUseBait(); // a lure goes with the line
  uiSnd('error'); thud(.5); rumble(.9,.4,300);
  if(rodToo){ fishSay(`Snap! That ${FISH[f.s].nm.toLowerCase()} was far too big for your ${RODS[P.inv.rod].nm}. The rod's fine, the line wasn't.`,'red'); FSH.st='idle'; return; } // (rods never break: a stronger one holds a bigger fish)
  fishSay(`Snap! The line broke. ${f.kg>RODS[P.inv.rod].kg?'Too heavy for this rod.':'Ease off when it runs.'}`,'red'); FSH.st='idle'; }
function fishLand(){ const f=FSH.f; FSH.st='land'; FSH.t=0; FSH.fm=fishMesh(f.s,f.kg); scene.add(FSH.fm); lkSplash(f.x,f.z,f.kg>4); }
function fishShow(){ const f=FSH.f, I=P.inv, s=f.s, tags=[]; const lg=I.flog[s]||[0,0]; if(!lg[0]) tags.push('New species'); else if(f.kg>lg[1]) tags.push('New best');
  if(f.kg>=FISH[s].kg[0]+(FISH[s].kg[1]-FISH[s].kg[0])*.75) tags.unshift('Trophy');
  I.flog[s]=[lg[0]+1,Math.max(lg[1],f.kg)]; let note='';
  if(I.cool.length<COOLMAX) I.cool.push([s,f.kg]); else note='Your cooler is full. You let it go.';
  if(tags[0]!=='Trophy') fishCard(s,f.kg,tags); else celebrate({kick:tags.join(' · ').replace(/^Trophy/,'Trophy catch'),title:FISH[s].nm,line:`${f.kg.toFixed(2)} kg · ${Math.round(fishLen(s,f.kg)*100)} cm. Sell it at a gun store's fishing counter for ${money(fishVal(s,f.kg))}.`});
  uiSnd('cash'); if(note) fishSay(note,''); FSH.st='show'; FSH.t=0;
  const m=FSH.fm; if(m){ dev.B.U.add(m); m.position.set(0,1.13,.36); m.rotation.set(0,Math.PI/2,0); } }
function fishReelIn(){ if(FSH.st==='idle'||FSH.st==='off') return; if(FSH.f){ FSH.f=null; fishSay('You let it go',''); } if(FSH.fm&&FSH.fm.parent) FSH.fm.parent.remove(FSH.fm); FSH.fm=null;
  FSH.x0=FSH.bx; FSH.y0=FSH.by; FSH.z0=FSH.bz; FSH.st='reel'; FSH.t=0; uiSnd('move'); }

function fishTick(dt,shoot,side){ const S=FSH, prs=shoot&&!S.sh; S.sh=shoot; S.t+=dt; S.ph+=dt;
  if(S.st==='idle'){ fishBar(false); if(prs){ if(!fishBaitLeft()){ fishSay(P.inv.baitSel?'Out of that bait. Pick another in the wheel, or buy more at a gun store.':'No bait on the hook. Gun stores sell it.'); return false; }
      if(fishEdge()<0){ if(time-S.msgT>2){ S.msgT=time; fishSay('Face the water, right at the edge, to cast'); } return false; } S.st='charge'; S.pow=0; S.t=0; } return S.st!=='idle'; }
  if(S.st==='charge'){ S.pow=Math.min(1,S.pow+dt/1.1); fishBar(true,'Cast','Release to cast',S.pow,'linear-gradient(90deg,#6cb6ff,#ffc23d)'); if(!shoot) fishCast(); return true; }
  if(S.st==='cast'){ fishBar(false); const k=Math.min(1,S.t/S.dur); S.bx=lerp(S.x0,S.tx,k); S.bz=lerp(S.z0,S.tz,k); S.by=lerp(S.y0,WATER_Y,k)+Math.sin(Math.PI*k)*(1.5+S.dur*2.5);
    if(k>=1){ S.by=WATER_Y; S.st='wait'; lkSplash(S.bx,S.bz,false); fishPlan(true); } return true; }
  if(S.st==='wait'||S.st==='bite'){ S.by=WATER_Y+.004+Math.sin(S.ph*2.1)*.006;
    if(S.st==='wait'){ fishBar(false);
      if(prs){ // a twitch: jig it a little closer (fish like that) or reel all the way in when it's close
        if(time-S.twT<.6){ fishSay('Too soon. It spat the hook.'); S.nibs=0; S.next=S.t+4+Math.random()*5; }
        const d=hyp(S.bx-P.x,S.bz-P.z); if(d<3.5){ fishReelIn(); return true; } const k=Math.min(1.6,d-3)/d; S.bx-=(S.bx-P.x)*k; S.bz-=(S.bz-P.z)*k; S.jig=.35; S.next-=.8; if(HSA()) try{ HSAudio.ui('wheel_tick'); }catch(e){} }
      if(S.t>=S.next){ if(S.nibs>0){ S.nibs--; S.twT=time; S.next=S.t+1.2+Math.random()*2.4; if(HSA()) try{ HSAudio.ui('wheel_tick'); }catch(e){} }
        else { S.st='bite'; S.biteT=0; uiSnd('notify'); rumble(.5,.8,160); lkSplash(S.bx,S.bz,false); } } }
    else { S.biteT+=dt; if(prs){ fishHook(); return true; }
      if(S.biteT>1.15){ const lost=BAITS[P.inv.baitSel]&&BAITS[P.inv.baitSel].eat&&Math.random()<.5; if(lost) fishUseBait(); fishSay(lost?'Missed it, and it stole your bait.':'Missed it.'); S.st='wait';
        if(!fishBaitLeft()){ fishReelIn(); return true; } fishPlan(); } }
    return true; }
  if(S.st==='fight'){ const f=S.f, F=FISH[f.s], R=RODS[P.inv.rod], r=f.kg/R.kg, reel=shoot;
    f.runT-=dt; if(f.runT<=0){ f.run=!f.run&&Math.random()<.35+.6*f.sta; f.runT=f.run?(.7+Math.random()*1.6)*(.6+.4*F.fight):.8+Math.random()*1.4; f.side=f.run?(Math.random()<.5?-1:1)*(Math.random()<.75?1:0):0;
      if(f.run){ rumble(.4,.7,140); if(F.jump&&f.d>4&&Math.random()<.4) f.jump=0; } }
    // how hard it pulls grows with how far it is over the rod's limit (r: its weight over what the rod holds). Inside the limit a careful
    // angler always wins; at twice the limit only a perfect one does; past that the line goes
    const pw=Math.pow(clamp(r,.1,4),.55), pull=(f.run?1:.15)*F.fight*(.4+.6*f.sta)*pw, against=f.side?-side*f.side:0, sk=f.side?(against>.3?.72:against<-.3?1.25:1):1;
    const tgt=(reel?.22:.03)+pull*.5*sk*(reel?1.5:1); f.ten+=(tgt-f.ten)*Math.min(1,dt*(tgt>f.ten?4.5:2.6));
    f.d+=((f.run?(2.4+2*F.fight)*(.35+.65*f.sta)*(reel?.35:1):(reel?0:.12))-(reel?R.reel/Math.sqrt(Math.max(1,r))*(1-.75*(f.run?1:0)*Math.min(1,pull)):0))*dt;
    f.sta=Math.max(0,f.sta-dt*(f.run?.09:.03)*(1+f.ten)*(reel?1.2:.8)/(.6+Math.sqrt(f.kg)*.35));
    if(f.run&&f.side){ const na=f.ang-f.side*dt*.32, nx=P.x+Math.sin(na)*f.d, nz=P.z+Math.cos(na)*f.d; if(isWet(nx,nz)&&Math.abs(angDiff(f.a0,na))<1.1) f.ang=na; else f.side=-f.side; }
    f.x=P.x+Math.sin(f.ang)*f.d; f.z=P.z+Math.cos(f.ang)*f.d; if(!isWet(f.x,f.z)){ f.d=Math.max(2,f.d-dt*2); }
    if(f.jump>=0){ f.jump+=dt; if(f.jump>.85){ f.jump=-1; lkSplash(f.x,f.z,f.kg>4); } else if(f.jump<dt*1.5) lkSplash(f.x,f.z,false); }
    if(reel){ f.reelT-=dt; if(f.reelT<=0){ f.reelT=.09; blip(1500+Math.random()*200,.012,'square',.025); } }
    P.h+=angDiff(P.h,f.ang)*Math.min(1,dt*1.5); camA=P.h;
    if(f.ten>=1){ f.ten=1; f.snapT+=dt; if(f.snapT>.35){ fishSnap(r>1.25&&Math.random()<Math.min(.2,.04+.07*(r-1.25))); return true; } } else f.snapT=Math.max(0,f.snapT-dt*2);
    if(f.d>48){ fishSnap(false); return true; }
    if(f.d<2.4){ fishBar(false); fishLand(); return true; }
    const hot=f.ten>.85, lab=f.run?(f.side>0?'It\'s running right →':f.side<0?'← It\'s running left':'It\'s running'):'Reel it in';
    fishBar(true,lab,Math.round(f.d)+' m',f.ten,hot?'#ff5a4f':f.ten>.6?'#ffc23d':'#5fd68e',true); S.bx=f.x; S.bz=f.z; S.by=WATER_Y; return true; }
  if(S.st==='land'){ if(S.t>1.1) fishShow(); return true; }
  if(S.st==='show'){ if(S.t>2.8||(prs&&S.t>.6)){ if(S.fm&&S.fm.parent) S.fm.parent.remove(S.fm); S.fm=null; S.f=null; S.st='idle'; } return true; }
  if(S.st==='reel'){ fishBar(false); const k=Math.min(1,S.t/.45), T=S.tw; S.bx=lerp(S.x0,T.x,k); S.bz=lerp(S.z0,T.z,k); S.by=lerp(S.y0,T.y-.45,k)+Math.sin(Math.PI*k)*.6; if(k>=1) S.st='idle'; return true; }
  return false; }

// ---- poses: where the hands, the rod and its bend go ----
const FP={rx:0,ry:0,rz:0,lx:0,ly:0,lz:0,lw:1,th:0,yaw:0,bend:0,crank:0,ax:0,ay:0,az:0,cx:-.9,cz:-.1,acx:-.6,acz:.45};
function fishPose(){ const S=FSH, f=S.f, P2=FP; let th=.78, yaw=-.08, bend=.03, rx=.17, ry=1.06, rz=.3, lhand='butt';
  P2.cx=-.9; P2.cz=-.1; P2.acx=-.6; P2.acz=.45;
  if(S.st==='charge'){ const k=sst(S.pow,0,.35); th=lerp(.78,-.6,k); ry=lerp(1.06,1.44,k); rz=lerp(.3,.1,k); P2.cx=lerp(-.9,-2.75,k); }
  else if(S.st==='cast'){ const k=sst(S.t,0,.2); th=lerp(-.6,1.25,k)-.25*sst(S.t,.2,.6); ry=lerp(1.44,1.1,k); rz=lerp(.1,.36,k); P2.cx=lerp(-2.75,-1.15,k); bend=-.25*(1-k); }
  else if(S.st==='wait'||S.st==='bite'){ th=1.0-(S.jig>0?.35*Math.sin(S.jig/.35*Math.PI):0)-(S.st==='bite'?.15*Math.sin(S.biteT*30):0); bend=S.st==='bite'?.25:.05; ry=1.04; rz=.32; P2.cx=-.95; }
  else if(S.st==='fight'&&f){ th=lerp(.45,-.05,f.ten); yaw=clamp(angDiff(P.h,f.ang),-.7,.7)*.8-.08; bend=.15+f.ten*1.05; rx=.15+yaw*.06; ry=1.2+.06*f.ten; rz=.3; P2.cx=-1.35-.25*f.ten; P2.cz=-.1+yaw*.3;
    if(S.sh){ lhand='crank'; S.rk+=DTF*11; } else lhand='fore'; }
  else if(S.st==='land'){ th=.05; bend=.5; ry=1.28; rz=.24; P2.cx=-1.6; }
  else if(S.st==='show'){ lhand='fish'; }
  if(S.jig>0) S.jig=Math.max(0,S.jig-DTF);
  P2.th=th; P2.yaw=yaw; P2.bend=bend; P2.rx=rx; P2.ry=ry; P2.rz=rz;
  const st=Math.sin(th), ct=Math.cos(th), sy=Math.sin(yaw), cy=Math.cos(yaw); P2.ax=sy*st; P2.ay=ct; P2.az=cy*st; // the rod's direction, in the chest's space
  const toC=(x,y,z,o)=>{ const y1=y*ct-z*st, z1=y*st+z*ct; o[0]=rx+x*cy+z1*sy; o[1]=ry+y1; o[2]=rz-x*sy+z1*cy; return o; }, q=[0,0,0];
  if(lhand==='butt'){ toC(.0,-.26,.01,q); P2.acx=-.55; P2.acz=.5; }
  else if(lhand==='fore'){ toC(0,.12,.02,q); P2.acx=-1.2; P2.acz=.35; }
  else if(lhand==='crank'){ const a=S.rk; toC(.06,-.012+.038*Math.cos(a),.066+.038*Math.sin(a),q); P2.acx=-1.05+.18*Math.sin(a); P2.acz=.45; }
  else { q[0]=-.2; q[1]=1.12; q[2]=.33; rx=P2.rx=.2; ry=P2.ry=1.12; rz=P2.rz=.33; P2.cx=-1.15; P2.cz=-.38; P2.acx=-1.15; P2.acz=.38; }
  P2.lx=q[0]; P2.ly=q[1]; P2.lz=q[2]; }
let DTF=.016;
function rodOrient(){ const m=HAND.mesh; if(!m) return; const P2=FP; IQ.e.set(P2.th,P2.yaw,0,'YXZ'); IQ.b.setFromEuler(IQ.e); IQ.e.order='XYZ';
  IQ.a.copy(dev.AR.quaternion).multiply(dev.B.ER.quaternion).multiply(dev.B.HR.quaternion).invert(); m.quaternion.copy(IQ.a).multiply(IQ.b);
  const sg=m.userData.seg; if(sg){ const b=P2.bend; sg[0].rotation.x=b*.22; sg[1].rotation.x=b*.32; sg[2].rotation.x=b*.42; }
  m.visible=FSH.st!=='show'; }
// the line: from the rod's tip to the bobber, the fish, or a bobber hanging off the tip; it sags when it's slack
function fishLine(){ const S=FSH, m=HAND.mesh; if(!m||!S.line) return; m.updateWorldMatrix(true,true); const T=S.tw; m.userData.tip.getWorldPosition(T);
  let ex,ey,ez, ten=.15;
  if(S.st==='idle'||S.st==='charge'){ ex=T.x; ey=T.y-.42; ez=T.z; S.bx=ex; S.by=ey; S.bz=ez; }
  else if(S.st==='show'){ S.line.visible=false; S.bob.visible=false; return; }
  else if(S.st==='land'&&S.f){ const k=sst(S.t,0,.9); ex=lerp(S.f.x,T.x,k); ez=lerp(S.f.z,T.z,k); ey=lerp(WATER_Y,T.y-.55,k)+Math.sin(Math.PI*k)*.5; ten=.9;
    const fm=S.fm; if(fm){ const L=fm.scale.x; fm.position.set(ex,ey-L*.5,ez); fm.rotation.set(-Math.PI/2+.15*Math.sin(S.t*14),S.t*3,0); } }
  else if(S.st==='fight'&&S.f){ const f=S.f; ex=f.x; ez=f.z; ey=WATER_Y; ten=f.ten;
    if(f.jump>=0){ const k=f.jump/.85; ey=WATER_Y+Math.sin(Math.PI*k)*(.8+Math.min(1,f.kg/6)*.6); if(!S.fm){ S.fm=fishMesh(f.s,f.kg); scene.add(S.fm); } }
    if(S.fm){ const show=f.jump>=0||f.d<5; S.fm.visible=show; if(show){ const k=f.jump>=0?f.jump/.85:0; S.fm.position.set(ex,f.jump>=0?ey:WATER_Y-.06,ez); S.fm.rotation.set(f.jump>=0?(k-.5)*-2.2:Math.sin(S.ph*9)*.15,f.ang+Math.PI+Math.sin(S.ph*7)*.6,Math.sin(S.ph*11)*.3); } }
    else if(f.d<5){ S.fm=fishMesh(f.s,f.kg); scene.add(S.fm); } }
  else { ex=S.bx; ey=S.by; ez=S.bz; ten=S.st==='bite'?.7:S.st==='cast'||S.st==='reel'?.6:.1; }
  const bob=S.bob; bob.visible=S.st!=='fight'&&S.st!=='land'; if(bob.visible){ const dip=S.st==='bite'?-.05-.03*Math.sin(S.biteT*25):time-S.twT<.35?-.025*Math.sin((time-S.twT)/.35*Math.PI):0; bob.position.set(ex,ey+dip,ez); bob.rotation.set(Math.sin(S.ph*1.7)*.12,0,Math.cos(S.ph*1.3)*.12); }
  const dx=ex-T.x, dy=ey-T.y, dz=ez-T.z, L=Math.hypot(dx,dy,dz), sag=(1-Math.min(1,ten))*Math.min(2.2,L*.08)+.01, A=S.lp;
  for(let i=0;i<20;i++){ const u=i/19, s=4*u*(1-u)*sag; A[i*3]=T.x+dx*u; A[i*3+1]=T.y+dy*u-s; A[i*3+2]=T.z+dz*u+0; }
  S.line.geometry.attributes.position.needsUpdate=true; S.line.visible=true; }

// ================= the rod and its baits in the wheel =================
ITK.rod={ list(L){ if(P.inv.rod>0) L.push({k:'rod',id:'rod'}); }, name(){ return (RODS[P.inv.rod]||RODS[1]).nm; }, gly(){ return 'rod'; },
  left(){ return fishBaitLeft(); }, cnt(){ const n=fishBaitLeft(); return n?'×'+n:''; },
  sub(){ const R=RODS[P.inv.rod]; if(!R) return ''; const b=BAITS[P.inv.baitSel]; return `Holds up to ${R.kg} kg · ${b&&fishBaitLeft()?b.nm+' ×'+fishBaitLeft():'no bait on the hook'}`; },
  take(it){ if(!P.inv.rod) return null; if(!fishBaitLeft()){ const k=BAITK.find(k=>P.inv.bait[k]>0); if(k) P.inv.baitSel=k; } return it; },
  mesh(){ return rodMesh(P.inv.rod); }, use(){}, away(){ fishClear(); },
  pose(){ fishPose(); const P2=FP; dev.AR.rotation.set(P2.cx,0,P2.cz); dev.AL.rotation.set(P2.acx,0,P2.acz); rodOrient(); fishLine(); },
  poseHD(p){ fishPose(); const P2=FP; armTo(p,1,IQ.v.set(P2.rx,P2.ry,P2.rz),1); armTo(p,-1,IQ.w.set(P2.lx,P2.ly,P2.lz),1); rodOrient(); fishLine(); } };
ITK.bait={ list(L){ for(const k of BAITK) if(P.inv.bait[k]>0) L.push({k:'bait',id:k}); }, name(e){ return BAITS[e.id].nm; }, gly(e){ return BAITS[e.id].g; },
  left(e){ return P.inv.bait[e.id]|0; }, cnt(e){ return '×'+(P.inv.bait[e.id]|0); },
  sub(e){ return BAITS[e.id].d+(P.inv.baitSel===e.id?' · on your hook':''); },
  take(e){ if(!P.inv.rod){ toast('You need a rod for that. Gun stores sell them.',''); return null; } P.inv.baitSel=e.id; if(HAND.it&&HAND.it.k==='rod'&&FSH.st==='idle'){ hudT=0; uiSnd('pickup'); return null; } return {k:'rod',id:'rod'}; } };
// the wheel stays shut while your line is out
{ const UW=updateWheel; updateWheel=function(){ if(!wheel.open&&FSH.st!=='idle'&&FSH.st!=='off'&&HAND.it&&HAND.it.k==='rod') return; return UW(); }; }
addEventListener('wheel',()=>{ FSH.mw=performance.now(); },{capture:true,passive:true}); // a scroll of the mouse wheel isn't Q: it never reels the line in
{ const AC=actCycle; actCycle=function(d){ if(!wheel.open&&HAND.it&&HAND.it.k==='rod'&&FSH.st!=='idle'&&FSH.st!=='off'&&performance.now()-(FSH.mw||0)<40) return; if(!wheel.open&&HAND.it&&HAND.it.k==='rod'&&FSH.st!=='idle'&&FSH.st!=='off'&&state==='play'){ if(FSH.st!=='show'&&FSH.st!=='land') fishReelIn(); return; } return AC(d); };
  const AU=actUse; actUse=function(){ if(!wheel.open&&HAND.it&&HAND.it.k==='rod'&&FSH.st!=='idle'&&FSH.st!=='off'&&state==='play'){ if(FSH.st!=='show'&&FSH.st!=='land') fishReelIn(); return; } return AU(); }; }

// ================= the gun store's Fishing counter =================
GSEC.push(L=>{ const I=P.inv; L.push({head:true,label:'Fishing'});
  for(let t=1;t<RODS.length;t++){ const R=RODS[t];
    if(I.rod===t) L.push({label:R.nm,sub:`Yours for good · holds fish up to ${R.kg} kg`,right:'✓',dis:true,why:'You already have this rod.'});
    else if(I.rod>t) L.push({label:R.nm,sub:`Holds fish up to ${R.kg} kg`,right:money(R.p),dis:true,why:'You already have a better rod.'});
    else L.push({label:R.nm,sub:`Holds fish up to ${R.kg} kg · never wears out${I.rod?' · replaces your '+RODS[I.rod].nm:''}`,right:money(R.p),fn:()=>{ if(!pay(R.p)) return; I.rod=t; if(!fishBaitLeft()) I.baitSel=BAITK.find(k=>I.bait[k]>0)||I.baitSel;
      $('menuS').textContent=`${R.nm} in your bag. Hold ${KEYL[inputMode].wheel}, Items, then cast from the water's edge: the Harbourfront quay, the islands.`; }}); }
  for(const k of BAITK){ const B=BAITS[k], n=I.bait[k]|0;
    L.push({label:`${B.nm} ×${B.n}`,sub:`${B.d} · you have ${n}`,right:money(B.p),dis:n>=99,why:'Your tackle box is full of those.',fn:()=>{ if(!pay(B.p)) return; I.bait[k]=Math.min(99,n+B.n); if(!I.baitSel||!fishBaitLeft()) I.baitSel=k;
      $('menuS').textContent=`${B.nm}: ${I.bait[k]} in your tackle box${I.rod?'':'. You\'ll need a rod'}.`; }}); }
  if(I.cool.length){ const tot=I.cool.reduce((a,c)=>a+fishVal(c[0],c[1]),0), big=I.cool.reduce((a,c)=>c[1]>a[1]?c:a,I.cool[0]);
    L.push({label:'Sell your catch',sub:`${I.cool.length} fish in your cooler · biggest: ${FISH[big[0]].nm.toLowerCase()}, ${big[1].toFixed(2)} kg`,right:money(tot),fn:()=>{ const n=I.cool.length; I.cool=[]; P.cash+=tot; uiSnd('cash'); $('menuS').textContent=`Sold ${n} fish for ${money(tot)}.`; }}); }
  const kinds=FISHK.filter(k=>I.flog[k]), best=kinds.reduce((a,k)=>!a||I.flog[k][1]>I.flog[a][1]?k:a,'');
  L.push({label:'Fishing log',sub:kinds.length?`${kinds.length} of ${FISHK.length} kinds caught · biggest: ${FISH[best].nm}, ${I.flog[best][1].toFixed(2)} kg`:`${FISHK.length} kinds live in the lake. None caught yet.`,right:'',dis:true,why:'Catch them all.'}); });

// ================= the module =================
MODS.unshift({ // ahead of the items module: fishing takes the controls while the line is out
  control(dt){ DTF=dt; if(!(HAND.it&&HAND.it.k==='rod'&&P.mode==='foot')) return null;
    const shoot=!!keys.KeyF||(PAD.on&&PAD.rt>.4), side=((keys.KeyD||keys.ArrowRight)?1:0)-((keys.KeyA||keys.ArrowLeft)?1:0)+(PAD.on&&Math.abs(PAD.lx)>.25?PAD.lx:0);
    if(FSH.st==='off'){ FSH.st='idle'; fishObjs(); FSH.sh=shoot; }
    const busy=fishTick(dt,shoot,side); if(busy){ P.moving=false; animLimbs(dev,0,0); return true; } return null; },
  camera(){ const S=FSH; if(!(HAND.it&&HAND.it.k==='rod')||S.st==='idle'||S.st==='off'||S.st==='charge') return null;
    if(S.st==='show') return {tx:P.x,ty:pY()-.25,tz:P.z,head:P.h+2.55,dist:3.3,ht:1.45}; // swing round to the front: show it off
    const tx=S.st==='fight'&&S.f?S.f.x:S.bx, tz=S.st==='fight'&&S.f?S.f.z:S.bz, a=Math.atan2(tx-P.x,tz-P.z); if(!Number.isFinite(a)) return null;
    const rx=-Math.cos(a), rz=Math.sin(a); // over the right shoulder, so Dev never hides the float
    return {tx:P.x+rx*1.25,ty:pY(),tz:P.z+rz*1.25,head:a,dist:5.6,ht:2.4}; },
  hint(){ if(!(HAND.it&&HAND.it.k==='rod')||P.mode!=='foot') return null; const S=FSH, pad=inputMode==='pad', sh=pad?btnK('shoot'):`<kbd>${BIND.ms.shoot===0?'Click':keyName(BIND.kb.shoot)}</kbd>`, q=pad?btnK('next'):`<kbd>${keyName(BIND.kb.next)}</kbd>`;
    if(S.st==='idle'){ if(fishEdge()>=0) return fishBaitLeft()?`Hold ${sh} to cast · ${q} put it away`:'No bait. Pick some in the wheel, or buy it at a gun store';
      return time-HAND.tipT<8?`Find the water's edge and face the lake to fish · ${q} put it away`:null; }
    if(S.st==='charge'||S.st==='cast'||S.st==='reel'||S.st==='land'||S.st==='show') return '-';
    if(S.st==='wait'){ if(S.dead&&S.t>12) return `Nothing here bites ${BAITS[P.inv.baitSel].nm.toLowerCase()}. Try other bait, or another spot · ${q} reel in`;
      return time-S.twT<.6?'Something\'s nibbling… wait for it':`${ZONEN[S.zone]} · waiting for a bite · ${sh} twitch it · ${q} reel in`; }
    if(S.st==='bite') return `<b style="color:#ffc23d">Bite!</b> ${sh} now`;
    if(S.st==='fight') return pad?`Hold ${sh} to reel · let go when it runs · left stick against it`:`Hold ${sh} to reel · let go when it runs · <kbd>A</kbd>/<kbd>D</kbd> against it`;
    return null; },
  update(dt){ if(FSH.cardT>0){ FSH.cardT-=dt; if(FSH.cardT<=0&&FSH.card) FSH.card.hidden=true; } },
  reset(){ if(FSH.st!=='off') fishClear(); }
});
DEVI.push({t:'Fishing: best rod, all bait, at the Harbourfront quay',close:true,f(){ P.inv.rod=RODS.length-1; for(const k of BAITK) P.inv.bait[k]=30; P.inv.baitSel='minnow';
  const r=lkDevTp(-36,255.2,0,'At the quay, facing the harbour. Hold '+KEYL[inputMode].wheel+', Items, take the rod.'); return r; }});
