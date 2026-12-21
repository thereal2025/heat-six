// Heat Six · What you carry. The weapon wheel has a second side, Items: binoculars, a parachute, painkillers, first aid kits and the
// food you bought. Food and drinks go in your hand and you eat them when you like, bite by bite. The parachute rides on your back
// and opens by itself when you fall from high up: off the Tower's ledge, or out of a helicopter or a plane. It's yours to keep:
// it packs itself again after every landing.

// ================= what you carry =================
const ITEMS={
  bino:{name:'Binoculars',g:'bino',sub:'Hold aim to look through them',max:1},
  kit:{name:'First aid kit',g:'kit',hp:75,sub:'+75 health',max:5},
  pills:{name:'Painkillers',g:'pills',hp:30,sub:'+30 health',max:5},
  chute:{name:'Parachute',g:'chute',sub:'Opens by itself when you fall from high up · packs itself again after every jump',max:1}
};
const INVK=['bino','kit','pills'], FOODMAX=5; // in the wheel: these first, then the food, the parachute last
function invNew(){ const I={food:{}}; for(const k in ITEMS) I[k]=0; return I; }
function invClean(o){ const I=invNew(); if(o&&typeof o==='object'){ for(const k in ITEMS) I[k]=clamp(o[k]|0,0,ITEMS[k].max);
  if(o.food&&typeof o.food==='object') for(const id in o.food){ const f=FOOD[id]; if(f&&!f.lotto&&!f.med&&o.food[id]>0) I.food[id]=clamp(o.food[id]|0,0,FOODMAX); } } return I; }
P.inv=invNew();
FOOD.pills={name:'Painkillers',d:'+30 health · pop them when you need them',p:14,hp:30,med:'pills'};
if(!SMENU.conv.includes('pills')) SMENU.conv.splice(Math.max(0,SMENU.conv.indexOf('scratch')),0,'pills');
// saves: the story keeps what you carry in its save slots, online keeps it with your character
{ const SN=svSnap; svSnap=function(){ const s=SN(); s.inv=invClean(P.inv); return s; };
  const AS=applySave; applySave=function(S){ AS(S); P.inv=invClean(S&&S.inv); handAway(); };
  const OP=opPull; opPull=function(){ OP(); if(ONL.op) ONL.op.inv=invClean(P.inv); };
  const OA=opApply; opApply=function(){ OA(); P.inv=invClean(ONL.op&&ONL.op.inv); handAway(); }; }

// what each food looks like in your hand (model), on the wheel (glyph), whether you drink it, and how many bites it takes
const FOODK={
  coffee:{m:'cup',g:'cup',dr:1,c:['#f4f1ea','#c8202a','#f4f1ea']}, donut:{m:'donut',g:'donut',c:['#d79a52','#f3a6c0'],n:2}, holes:{m:'box',g:'box',c:['#c8202a','#f4f1ea']},
  bagel:{m:'bagel',g:'donut'}, icedcap:{m:'iced',g:'bubble',dr:1,c:['#c9a27a','#eef3f5','#c8202a']}, energy:{m:'can',g:'can',dr:1,c:['#1f5fd0','#e8e8e8']},
  water:{m:'bottle',g:'bottle',dr:1,c:['#bfe3f5','#2a7fd0','#f4f4f4']}, chips:{m:'bag',g:'chips',c:['#e8b81e','#c8202a']}, sandwich:{m:'sandwich',g:'sandwich',c:['#ead7a4','#f2df6c']},
  burger:{m:'burger',g:'burger'}, poutine:{m:'poutine',g:'fries'}, fries:{m:'fries',g:'fries'}, shake:{m:'iced',g:'bubble',dr:1,c:['#f2d7e0','#eef3f5','#e83f6f']},
  shawarma:{m:'wrap',g:'wrap',c:['#e2bf86','#d9b38a']}, falafel:{m:'wrap',g:'wrap',c:['#e2bf86','#7a8f3a']}, garlic:{m:'pail',g:'bowl',c:['#f1efe8','#e8c46a'],n:2},
  slice:{m:'slice',g:'pizza',c:['#efb042','#b5321f']}, pie:{m:'slice',g:'pizza',c:['#efb042','#b5321f'],n:4}, wings:{m:'wings',g:'fork'},
  dumplings:{m:'pail',g:'bowl',c:['#f4f1ea','#efe3c8']}, congee:{m:'pail',g:'bowl',c:['#f4f1ea','#efe8d8']}, bubble:{m:'iced',g:'bubble',dr:1,c:['#d9b48f','#eef3f5','#2b2b2b'],pearls:1},
  souvlaki:{m:'skewer',g:'skewer'}, spanak:{m:'pastry',g:'sandwich',c:['#dca24f'],n:2}, greek:{m:'salad',g:'bowl'}, pasta:{m:'pail',g:'bowl',c:['#f4f1ea','#d8642f'],fork:1},
  margherita:{m:'slice',g:'pizza',c:['#f3e7c4','#c0392b'],basil:1,n:4}, espresso:{m:'cup',g:'cup',dr:1,c:['#f4f1ea','#3b2a20','#f4f1ea'],s:.6,n:1}, tiramisu:{m:'tira',g:'tart',n:2},
  peameal:{m:'peameal',g:'burger'}, buttertart:{m:'tart',g:'tart',n:2}, maple:{m:'cup',g:'cup',dr:1,c:['#f4f1ea','#b5321f','#f4f1ea']}, pint:{m:'pint',g:'glass',dr:1,n:3},
  caesar:{m:'caesar',g:'glass',dr:1}, nachos:{m:'nachos',g:'fork'}, vodka:{m:'high',g:'glass',dr:1}, bottle:{m:'champ',g:'bottle',dr:1,n:3}, champ:{m:'champ',g:'bottle',dr:1,n:3},
  clubwater:{m:'bottle',g:'bottle',dr:1,c:['#bfe3f5','#7c4dff','#f4f4f4']}
};
const ITK={}; // more kinds of things to carry (the fishing rod and its baits): each brings its own name, icon, count, model, use and pose
const itemList=()=>{ const I=P.inv, L=[]; for(const k of INVK) if(I[k]>0) L.push({k,id:k}); for(const k in ITK) if(ITK[k].list) ITK[k].list(L); for(const id in FOOD) if(I.food[id]>0) L.push({k:'food',id}); if(I.chute>0) L.push({k:'chute',id:'chute'}); return L.slice(0,14); };
const itSame=(a,b)=>!!a&&!!b&&a.k===b.k&&a.id===b.id, itName=e=>ITK[e.k]?ITK[e.k].name(e):e.k==='food'?FOOD[e.id].name:ITEMS[e.k].name, itGly=e=>ITK[e.k]?ITK[e.k].gly(e):e.k==='food'?(FOODK[e.id]||{}).g||'box':ITEMS[e.k].g;
const itLeft=e=>ITK[e.k]?ITK[e.k].left(e):e.k==='food'?(P.inv.food[e.id]|0):(P.inv[e.k]|0), itDrink=e=>!!e&&e.k==='food'&&!!(FOODK[e.id]||{}).dr;

// ================= the models: small enough to hold, made the same way as the guns and the people =================
const ITGEO={};
function itemGeo(key){ const b=shp(), K=FOODK[key]||{}, C=K.c||[], m=ITEMS[key]?key:K.m||'box', s=K.s||1, cl=MK.cloth, gl=MK.gloss;
  const cyl=(R,seg,o)=>loft(b,R,seg||16,o||{}), r=(y,a,col,kind)=>{ const q={y,a,b:a}; if(col) q.col=col; if(kind!==undefined) q.kind=kind; return q; };
  const torus=(R0,r0,col,cy,v0,v1,k)=>sheet(b,22,10,(u,v)=>{ const A=u*TAU, B=(v0+(v1-v0)*v)*TAU, q=R0+r0*Math.cos(B); return [q*Math.cos(A),cy+q*Math.sin(A),r0*Math.sin(B)*(k||1)]; },col,cl);
  const dots=(n,f,col,sz)=>{ for(let i=0;i<n;i++){ const p=f(i); boxR(b,p[0],p[1],p[2],sz,sz*.55,sz*.55,sz*.2,typeof col==='string'?col:col[i%col.length],gl); } }; // col: one colour, or a list to take turns
  if(m==='cup'){ cyl([r(-.065*s,.030*s,C[0],cl),r(.078*s,.042*s)],18); cyl([r(-.018*s,.0345*s,C[1],cl),r(.040*s,.0395*s)],18);
    cyl([r(.076*s,.0448*s,C[2],gl),r(.085*s,.0448*s),r(.091*s,.038*s),r(.094*s,.030*s)],18); boxR(b,0,.0945*s,.024*s,.013*s,.004,.008*s,.002,'#2a2a2a',MK.black); }
  else if(m==='iced'){ cyl([r(-.07,.029,K.pearls?'#3a2418':C[0],gl),r(-.045,.0315,C[0]),r(.07,.041)],18); cyl([r(.068,.0435,C[1],MK.glass),r(.074,.0435),r(.092,.035),r(.103,.018),r(.106,.004)],18);
    rod(b,[.006,.06,0],[.016,.17,-.012],K.pearls?.0062:.0042,C[2],gl,8); }
  else if(m==='can'){ cyl([r(-.061,.028,'#b8c0ca',MK.chrome),r(-.055,.033,C[0],gl),r(.050,.033,'#b8c0ca',MK.chrome),r(.061,.027)],18); cyl([r(-.012,.0336,C[1],gl),r(.018,.0336)],18);
    boxR(b,0,.0615,.008,.012,.003,.018,.001,'#c9ced6',MK.chrome); }
  else if(m==='bottle'){ cyl([r(-.075,.030,C[0],MK.glass),r(.035,.032),r(.066,.016),r(.084,.013,C[2],gl),r(.100,.013)],16); cyl([r(-.03,.0322,C[1],gl),r(.02,.0322)],16); }
  else if(m==='champ'){ cyl([r(-.11,.038,C[0]||'#1d3b22',gl),r(.05,.038),r(.10,.016),r(.13,.0145,C[2]||'#d8b04a',MK.chrome),r(.165,.016),r(.17,.012)],16); cyl([r(-.06,.0388,C[1]||'#f1e6c6',cl),r(.0,.0388)],16); }
  else if(m==='pint'){ cyl([r(-.075,.034,'#d9922a',gl),r(.045,.044,'#f5efe0',cl),r(.072,.0465)],18); }
  else if(m==='caesar'){ cyl([r(-.055,.036,'#b8322a',gl),r(.04,.038,'#e8e2d6',cl),r(.052,.0385)],18); rod(b,[.012,.0,.012],[.022,.14,-.004],.0068,'#8fbf4a',MK.leaf,8); }
  else if(m==='high'){ cyl([r(-.07,.029,'#dfeef2',MK.glass),r(.07,.031)],16); ball(b,.022,.068,.012,.018,.010,.008,'#7fbf3a',gl,8,4); rod(b,[-.008,.04,0],[-.016,.13,-.01],.0035,'#222',gl,6); }
  else if(m==='donut'||m==='bagel'){ const dn=m==='donut', R0=dn?.040:.038, r0=dn?.021:.024; torus(R0,r0,dn?C[0]:'#c99a5b',R0+r0,0,1); if(dn){ torus(R0,r0*1.07,C[1],R0+r0,.03,.47); // the icing on the side facing you
      dots(12,i=>{ const A=i/12*TAU+.3, q=R0+r0*(i%2?.55:-.55); return [q*Math.cos(A),R0+r0+q*Math.sin(A),r0*1.1]; },['#ffffff','#4bb3ff','#ffd23d','#7be35a'],.008); }
    else dots(14,i=>{ const A=i/14*TAU, q=R0+r0*((i*7)%5/5-.4); return [q*Math.cos(A),R0+r0+q*Math.sin(A),r0*.96]; },'#f2e6c4',.006); }
  else if(m==='box'){ boxR(b,0,.02,0,.11,.075,.08,.006,C[0],cl); boxR(b,0,.03,0,.112,.022,.082,.004,C[1],cl); rod(b,[-.035,.058,0],[-.02,.085,0],.004,C[0],cl,6); rod(b,[.035,.058,0],[.02,.085,0],.004,C[0],cl,6); rod(b,[-.02,.085,0],[.02,.085,0],.004,C[0],cl,6); }
  else if(m==='bag'){ const sq=(x,y,z)=>[x,y,z*(1-Math.pow(Math.min(1,Math.abs(y-.02)/.075),4))]; boxR(b,0,.02,0,.10,.15,.036,.012,C[0],gl,sq); boxR(b,0,.03,0,.102,.03,.038,.008,C[1],gl,sq); }
  else if(m==='sandwich'||m==='pastry'){ const tp=(x,y,z)=>[x*(1-(y+.015)/.115*.88),y,z]; boxR(b,0,.04,0,.13,.11,.045,.008,C[0]||'#ead7a4',cl,tp); if(m==='sandwich') boxR(b,0,.038,0,.124,.104,.05,.004,C[1],gl,tp);
    else for(let i=0;i<3;i++) boxR(b,0,.01+i*.03,.0,.118-i*.025,.004,.048,.002,shade(C[0],1.12),cl); }
  else if(m==='burger'||m==='peameal'){ const pm=m==='peameal'; cyl([r(-.03,.048,pm?'#d6a35a':'#c98a3e',cl),r(-.012,.052)],18);
    if(pm){ cyl([r(-.012,.056,'#e8a27a',gl),r(.012,.058)],18,{f:(x,y,z,t)=>[x,y+.004*Math.sin(t*7),z]}); boxR(b,0,.013,0,.07,.003,.07,.001,'#e9c22a',gl); }
    else { cyl([r(-.012,.054,'#4a2a18',cl),r(.006,.054)],18); boxR(b,0,.008,0,.10,.004,.10,.001,'#f2b51e',gl,(x,y,z)=>[x,y-(Math.abs(x)+Math.abs(z)>.085?.009:0),z]); cyl([r(.010,.058,'#6db33f',MK.leaf),r(.015,.057)],18,{f:(x,y,z,t)=>[x,y+.003*Math.sin(t*9),z]}); }
    cyl([r(.014,.053,pm?'#d6a35a':'#d0913f',cl),r(.03,.050),r(.046,.038),r(.055,.018),r(.057,.002)],18);
    if(!pm){ dots(9,i=>{ const A=i/9*TAU+i, q=.016+(i%3)*.009; return [q*Math.cos(A),.0585-(i%3)*.0045,q*Math.sin(A)]; },'#f2e6c4',.006); cyl([r(-.034,.0565,'#f1e7c8',cl),r(-.002,.0585)],18,{a0:Math.PI*.5,a1:Math.PI*1.5,cap0:false,cap1:false}); } }
  else if(m==='poutine'||m==='fries'||m==='pail'||m==='salad'){ const pt=m==='poutine', fr=m==='fries', sa=m==='salad', col=fr?'#d22f2a':sa?'#f4f1ea':pt?'#e9e2d2':C[0];
    if(fr) boxR(b,0,-.01,0,.075,.085,.045,.006,col,cl,(x,y,z)=>[x*(1+(y+.05)*2.2),y,z*(1+(y+.05)*1.2)]); else cyl([r(-.05,sa?.05:.036,col,cl),r(.032,sa?.062:.047)],16);
    const top=fr?.03:.032, fill=fr?'#f2c14e':pt?'#6b3a1e':sa?'#6db33f':C[1]; cyl([r(top-.002,fr?.035:sa?.06:.045,fill,fr?cl:gl),r(top+.012,fr?.028:sa?.045:.032),r(top+.017,.004)],14);
    if(fr||pt) for(let i=0;i<(fr?11:7);i++){ const a=i*2.4, q=(i%4)*.008; rod(b,[Math.cos(a)*q,top-.01,Math.sin(a)*q*.6],[Math.cos(a)*q*1.6+Math.sin(i)*.012,top+(fr?.075:.04)+(i%3)*.01,Math.sin(a)*q],.0045,'#f2c14e',cl,4); }
    if(pt) dots(8,i=>[Math.cos(i*2.1)*.024,top+.016-(i%2)*.002,Math.sin(i*2.1)*.024],'#f4efe2',.012); // cheese curds
    if(sa){ dots(5,i=>[Math.cos(i*1.3)*.03,top+.014,Math.sin(i*1.3)*.03],'#d63a2a',.012); dots(4,i=>[Math.cos(i*1.7+1)*.022,top+.016,Math.sin(i*1.7+1)*.022],'#f6f3ea',.011); dots(4,i=>[Math.cos(i*2.3+2)*.035,top+.012,Math.sin(i*2.3+2)*.035],'#1f1a1e',.008); }
    if(m==='pail'){ if(K.fork) rod(b,[.012,.02,.0],[.03,.12,-.015],.003,'#c9ced6',MK.chrome,6); else for(const d of [-.006,.006]) rod(b,[.01+d,.02,0],[.03+d,.13,-.018],.003,'#d8c39a',MK.wood,6); } }
  else if(m==='wings'||m==='nachos'){ boxR(b,0,-.01,0,.13,.035,.08,.008,'#efe6d3',cl,(x,y,z)=>[x*(1+(y+.03)*2),y,z*(1+(y+.03)*2)]);
    if(m==='wings') for(let i=0;i<4;i++) ball(b,-.04+i*.027,.016+(i%2)*.006,(i%2?.012:-.01),.022,.012,.014,'#b5521f',gl,8,4);
    else { for(let i=0;i<7;i++){ const x=-.045+i*.015, y=.012+(i%3)*.007; boxR(b,x,y,(i%2?.012:-.012),.034,.026,.003,.002,'#e8b84a',cl,(px,py,pz)=>[px+(py-y)*.4*(px-x)/.017,py,pz]); } dots(6,i=>[-.04+i*.016,.022,.0],'#f2a41e',.016); } }
  else if(m==='wrap'){ cyl([r(-.08,.032,'#c3c7cc',MK.chrome),r(.06,.034)],16); cyl([r(.058,.0345,C[0],cl),r(.086,.031)],16); cyl([r(.083,.029,C[1],cl),r(.094,.02),r(.099,.004)],12);
    dots(5,i=>[Math.cos(i*1.9)*.016,.093,Math.sin(i*1.9)*.016],'#e9dcc2',.01); dots(4,i=>[Math.cos(i*2.4+1)*.018,.091,Math.sin(i*2.4+1)*.018],'#c8392b',.009); dots(4,i=>[Math.cos(i*2.1+2)*.02,.09,Math.sin(i*2.1+2)*.02],'#6db33f',.01); }
  else if(m==='slice'){ const tp=(x,y,z)=>[x*(1-(y+.03)/.17*.92),y,z]; boxR(b,0,.055,0,.13,.17,.012,.004,C[0],gl,tp); rod(b,[-.068,-.03,0],[.068,-.03,0],.012,'#c58a45',cl,10);
    for(const [x,y] of [[-.03,.0],[.025,.012],[-.008,.05],[.012,.09]]) for(const zz of [.0072,-.0072]) boxR(b,x*(1-(y+.03)/.17*.92),y,zz,.022,.022,.003,.010,C[1],gl);
    if(K.basil) for(const [x,y] of [[.0,.02],[-.012,.07]]) boxR(b,x,y,.0075,.018,.012,.002,.005,'#3f8f3a',MK.leaf); }
  else if(m==='skewer'){ rod(b,[0,-.07,0],[0,.18,0],.003,'#d8c39a',MK.wood,6); for(let i=0;i<6;i++) boxR(b,0,-.005+i*.026,0,.026,.022,.026,.006,i%3===1?'#3f8f3a':i%3===2?'#efe6e0':'#7a4520',i%3?gl:cl); }
  else if(m==='tart'){ cyl([r(-.012,.030,'#d9a55a',cl),r(.012,.041)],16); cyl([r(.009,.036,'#9a5a1e',gl),r(.016,.03),r(.018,.003)],16); }
  else if(m==='tira'){ boxR(b,0,0,0,.07,.05,.07,.008,'#e8e2d6',MK.glass); boxR(b,0,.026,0,.064,.006,.064,.003,'#5a3a22',cl); rod(b,[.01,.02,0],[.03,.09,-.01],.003,'#c9ced6',MK.chrome,6); }
  else if(m==='pills'){ cyl([r(-.035,.020,'#d8822a',MK.glass),r(.025,.020)],14); cyl([r(-.012,.0205,'#f4f4f4',cl),r(.012,.0205)],14); cyl([r(.024,.022,'#f4f4f4',gl),r(.042,.022)],14); }
  else if(m==='kit'){ boxR(b,0,0,0,.15,.10,.055,.012,'#c8202a',cl); boxR(b,0,0,.028,.016,.056,.004,.002,'#f6f3ea',cl); boxR(b,0,0,.028,.056,.016,.004,.002,'#f6f3ea',cl); rod(b,[-.03,.05,0],[.03,.05,0],.006,'#1d1f23',MK.black,6); }
  else if(m==='bino'){ for(const x of [-.036,.036]){ rod(b,[x,0,-.055],[x,0,.03],.021,'#1d1f23',MK.black,14); rod(b,[x,0,.03],[x,0,.062],.026,'#2a2d33',MK.black,14); cyl([r(.0615,.021,'#3a6f8f',MK.glass),r(.0625,.021)],14,{f:(px,py,pz)=>[px+x,-pz,py]}); } // the lenses: a ring turned to face forward
    boxR(b,0,.004,-.01,.05,.018,.05,.006,'#2a2d33',MK.black); rod(b,[0,.016,-.03],[0,.016,.02],.006,'#8a8f96',MK.chrome,8); }
  else boxR(b,0,.02,0,.08,.06,.06,.008,'#e9e2d2',cl);
  return sbGeo(b); }
function itemMesh(key){ const g=ITGEO[key]||(ITGEO[key]=itemGeo(key)); const m=new THREE.Mesh(g,MULTI); m.castShadow=true; m.userData.keep=true; return m; }

// ================= in your hand =================
const HAND={it:null,mesh:null,prevW:'fists',bought:null,lock:false,hk:null,tipT:0,head:false,touched:false};
function handTake(it){ const K0=ITK[it.k]; if(K0&&K0.take){ it=K0.take(it); if(!it) return false; } if(P.mode!=='foot'||CHU.on||P.zone==='edge'||P.zone==='lift'||P.wet) return false;
  const had=!!HAND.it; handAway(true); if(!had) HAND.prevW=P.weapon; HAND.lock=true; setWeapon('fists'); HAND.lock=false;
  HAND.it={k:it.k,id:it.id}; const K=ITK[it.k], m=HAND.mesh=K&&K.mesh?K.mesh(it):itemMesh(it.k==='food'?it.id:it.k); handAt(m); dev.AR.add(m); HAND.tipT=time; hudT=0; uiSnd('pickup'); return true; }
const handAt=m=>{ const K=HAND.it&&ITK[HAND.it.k]; if(K&&K.at) K.at(m); else m.position.set(0,dev.hdOn?-.70:-.85,dev.hdOn?.035:0); }; // in the palm (Classic: just past the block fist)
function handAway(quiet){ P.eat=null; const K=HAND.it&&ITK[HAND.it.k]; if(K&&K.away) K.away(); if(HAND.mesh){ if(HAND.mesh.parent) HAND.mesh.parent.remove(HAND.mesh); HAND.mesh=null; } if(HAND.it){ HAND.it=null; hudT=0; } if(BNO.on) bnoOff(); handRest(); }
function handRest(){ if(!HAND.touched) return; HAND.touched=false; dev.AR.rotation.z=0; dev.AR.rotation.y=0; dev.AL.rotation.z=0; dev.H.rotation.x=0; }
{ const SW=setWeapon; setWeapon=function(w){ if(HAND.it&&!HAND.lock) handAway(); return SW(w); }; }
{ const F0=fire; fire=function(){ if(HAND.it&&P.mode==='foot'){ itemUse(); return; } return F0.apply(this,arguments); }; }
function handBack(){ const w=HAND.prevW; handAway(); if(w&&w!=='fists'&&P.owned[w]) setWeapon(w); }
// eat, drink, pop pills, patch yourself up
const EATT={food:.95,drink:1.25,pills:1.6,kit:2.8};
function itemUse(){ const it=HAND.it; if(!it||P.eat) return;
  if(it.k==='bino'){ if(!BNO.on) toast(`Hold ${inputMode==='pad'?KEYL.pad.aim:KEYL.kb.aimKey||'K'} (or the right mouse button) to look through them`,''); return; }
  { const K=ITK[it.k]; if(K&&K.use){ K.use(it); return; } }
  if(itLeft(it)<=0){ handAway(); return; }
  const K=it.k==='food'?FOODK[it.id]||{}:{}, kind=it.k==='food'?(K.dr?'drink':'food'):it.k, n=kind==='food'?K.n||3:kind==='drink'?K.n||2:1;
  if(it.k==='food'){ P.inv.food[it.id]--; if(P.inv.food[it.id]<=0) delete P.inv.food[it.id]; } else P.inv[it.k]--;
  P.eat={t:0,kind,n,T:EATT[kind],done:0,m:it.k==='food'?K.m:it.k,s:K.s||1,f:it.k==='food'?FOOD[it.id]:ITEMS[it.k]}; hudT=0;
  if(kind==='pills') uiSnd('pickup'); }
function eatTick(dt){ const e=P.eat; if(!e) return; e.t+=dt; const i=Math.floor(e.t/e.T), u=e.t/e.T-i, hit=e.kind==='food'?.40:e.kind==='drink'?.45:e.kind==='pills'?.5:.85;
  if(i<e.n&&u>=hit&&e.done<=i){ e.done=i+1; const f=e.f, k=1/e.n, last=e.done>=e.n;
    eat({hp:(f.hp||0)*k,st:(f.st||0)*k,buff:last?f.buff:null,armor:f.armor?f.armor*k:0});
    uiSnd(e.kind==='drink'?'drink':e.kind==='kit'?'pickup':'eat'); if(e.kind==='food'&&HAND.mesh){ const s=1-.78*e.done/e.n; HAND.mesh.scale.set(s,s,s); if(last) HAND.mesh.visible=false; } }
  if(e.t>=e.n*e.T+(e.kind==='food'?.3:0)){ const f=e.f; P.eat=null; if(f.buff&&f.buff.kind==='drunk') toast('The room tilts a little',''); handBack(); } }
// where the hand goes. Idle: in front of you. Chewing: a little lower. At the mouth: wherever puts the bite (or the cup's rim, or the straw) on the lips
const HPOS={idle:[.16,1.07,.26,-.75,-.12],chew:[.13,1.28,.29,-1.2,-.28]};
const MOUTH=[0,1.76,.115], HOFF=[-.03,.02,.03]; // the lips, from the chest; the item sits this far off the hand's target
const BITE={burger:[.015,-.05,-.4],peameal:[.015,-.05,-.4],donut:[.112,0,-.55],bagel:[.112,0,-.55],sandwich:[.09,0,-.5],pastry:[.09,0,-.5],slice:[.12,0,-.95],wrap:[.095,0,-.45],skewer:[.13,0,-.7],
  tart:[.02,-.035,-.5],tira:[.03,-.03,-.45],box:[.06,-.04,-.35],bag:[.085,0,-.5]}, BITE0=[.06,-.035,-.4]; // [up, back, tilt]: the part you bite, and how it tips toward you
const DRL={cup:[.094,.9],iced:[.17,.22],can:[.061,1.15],bottle:[.10,1.2],champ:[.17,1.3],pint:[.072,1.0],caesar:[.052,.9],high:[.07,.95],pills:[.045,1.7]}; // the rim's height, and how far it tips
const HS={x:0,y:0,z:0,cx:0,cz:0,tilt:0,head:0,kit:0,ku:0,mx:0,my:0,mz:0};
function mouthAt(S,by,bz,th){ const c=Math.cos(th), s=Math.sin(th), hc=Math.cos(S.head), hs=Math.sin(S.head); // the head tips back to drink: the lips move with it
  const my=1.82+(-.06*hc-MOUTH[2]*hs), mz=-.06*hs+MOUTH[2]*hc; S.mx=MOUTH[0]-HOFF[0]; S.my=my-(by*c-bz*s)-HOFF[1]; S.mz=mz-(by*s+bz*c)-HOFF[2]; }
function handState(){ const e=P.eat, S=HS, A=HPOS.idle, C=HPOS.chew; let w=0, b=0, cx=-2.05, cz=-.58; S.tilt=0; S.head=0; S.kit=0;
  if(e){ const i=Math.floor(e.t/e.T), u=e.t/e.T-i;
    if(e.kind==='food'){ const Bt=BITE[e.m]||BITE0; if(i<e.n){ w=u<.32?sst(u,0,.32):u<.48?1:1-sst(u,.48,.72); b=i===0&&u<.48?0:1; const nod=u>.36&&u<.48?Math.sin((u-.36)/.12*Math.PI):0;
        S.head=.1*nod; S.tilt=Bt[2]*w; mouthAt(S,Bt[0],Bt[1]+.012*nod,Bt[2]); } else b=1-sst(e.t-e.n*e.T,0,.3); }
    else if(e.kind==='drink'||e.kind==='pills'){ const D=DRL[e.m]||DRL.cup, L=D[0]*(e.s||1); let tip=0;
      if(e.kind==='pills'){ w=u<.3?sst(u,0,.3):u<.7?1:1-sst(u,.7,1); tip=sst(u,.3,.48)*(1-sst(u,.6,.74)); }
      else if(i<e.n){ w=u<.28?sst(u,0,.28):u<.8?1:1-sst(u,.8,1); tip=sst(u,.26,.5)*(1-sst(u,.72,.88)); }
      const th=-(.12+(D[1]-.12)*tip); S.head=D[1]>.6?-.38*tip*Math.min(1,D[1]/1.2):.05*tip; S.tilt=th*w; mouthAt(S,L,0,th); cx=-2-.25*tip; }
    else if(e.kind==='kit'){ S.kit=sst(u,0,.15)*(1-sst(u,.85,1)); S.ku=e.t; } }
  const B=b?C:A; S.x=lerp(lerp(A[0],B[0],b),S.mx,w); S.y=lerp(lerp(A[1],B[1],b),S.my,w); S.z=lerp(lerp(A[2],B[2],b),S.mz,w); S.cx=lerp(lerp(A[3],B[3],b),cx,w); S.cz=lerp(lerp(A[4],B[4],b),cz,w); return S; }
const IQ={a:new THREE.Quaternion(),b:new THREE.Quaternion(),e:new THREE.Euler(),v:new THREE.Vector3(),w:new THREE.Vector3(),h:new THREE.Vector3()};
function itOrient(m,x,y,z){ IQ.e.set(x,y||0,z||0); IQ.b.setFromEuler(IQ.e); IQ.a.copy(dev.AR.quaternion).multiply(dev.B.ER.quaternion).multiply(dev.B.HR.quaternion).invert(); m.quaternion.copy(IQ.a).multiply(IQ.b); }
function handPose(){ // Classic: the arm swings up to the mouth on its own
  { const K=HAND.it&&ITK[HAND.it.k]; if(K&&K.pose){ HAND.touched=true; K.pose(); return; } }
  const S=handState(); HAND.touched=true; dev.AR.rotation.set(S.cx,0,S.cz); dev.H.rotation.x=S.head;
  if(S.kit>0){ dev.AL.rotation.x=lerp(dev.AL.rotation.x,-1.35,S.kit); dev.AL.rotation.z=-.35*S.kit; dev.AR.rotation.set(lerp(S.cx,-1.25+.18*Math.sin(S.ku*9),S.kit),0,lerp(S.cz,-.62+.15*Math.cos(S.ku*9),S.kit)); }
  if(HAND.mesh) itOrient(HAND.mesh,S.tilt,0,0); }
function handPoseHD(p){ { const K=HAND.it&&ITK[HAND.it.k]; if(K&&K.poseHD){ K.poseHD(p); return; } } const S=handState(); armTo(p,1,IQ.v.set(S.x,S.y,S.z),1);
  if(S.kit>0){ armTo(p,-1,IQ.w.set(-.05,1.22,.30),S.kit); armTo(p,1,IQ.v.set(lerp(S.x,.03+.05*Math.cos(S.ku*9),S.kit),lerp(S.y,1.25+.05*Math.sin(S.ku*9),S.kit),lerp(S.z,.34,S.kit)),S.kit); }
  p.H.rotation.x+=S.head; if(HAND.mesh) itOrient(HAND.mesh,S.tilt+(S.kit?-.5*S.kit:0),0,S.kit*.4); }

// ================= the binoculars =================
const BNO={on:false,fov:15,el:null,d:''};
function bnoOn(){ BNO.on=true; BNO.fov=clamp(BNO.fov,6,40); dev.g.visible=false; if(!BNO.el){ const e=BNO.el=document.createElement('div'); e.id='bino'; e.innerHTML=`<svg viewBox="0 0 160 90" preserveAspectRatio="xMidYMid slice"><defs><mask id="bnm"><rect x="-20" y="-20" width="200" height="130" fill="#fff"/><circle cx="62" cy="45" r="37" fill="#000"/><circle cx="98" cy="45" r="37" fill="#000"/></mask><filter id="bnf"><feGaussianBlur stdDeviation="1.6"/></filter></defs><rect x="-20" y="-20" width="200" height="130" fill="#030406" mask="url(#bnm)" filter="url(#bnf)"/><path d="M70 45h20M80 41v8" stroke="rgba(255,255,255,.5)" stroke-width=".22"/></svg><div class="bnr"><b id="bnz"></b><span id="bnd"></span></div>`; $('hud').appendChild(e); } BNO.el.hidden=false; $('hud').classList.add('bnon'); uiSnd('move'); }
function bnoOff(){ BNO.on=false; if(BNO.el) BNO.el.hidden=true; $('hud').classList.remove('bnon'); if(P.mode==='foot'&&!P.hideDev) dev.g.visible=true; }
function bnoZoom(f){ BNO.fov=clamp(BNO.fov*f,6,40); uiSnd('move'); }
function bnoLook(dt){ const k=BNO.fov/60, up=keys.KeyW||keys.ArrowUp, dn=keys.KeyS||keys.ArrowDown, lf=keys.KeyA||keys.ArrowLeft, rt=keys.KeyD||keys.ArrowRight;
  P.h+=((lf?1:0)-(rt?1:0))*1.1*k*dt; P.pitch=clamp(P.pitch+((up?1:0)-(dn?1:0))*.6*k*dt,-1.2,1);
  if(PAD.on){ P.h-=PAD.rx*Math.abs(PAD.rx)*1.8*k*dt; P.pitch=clamp(P.pitch-PAD.ry*Math.abs(PAD.ry)*1.1*k*dt,-1.2,1); }
  P.moving=false; animLimbs(dev,0,0); camA=P.h;
  if((BNO.rt=(BNO.rt||0)-dt)<=0){ BNO.rt=.15; const R=aimRay(), hit=shootRay(R,900); BNO.d=hit&&hit.t<899?Math.round(hit.t)+' m':'—'; $('bnz').textContent=(60/BNO.fov).toFixed(1).replace('.0','')+'×'; $('bnd').textContent=BNO.d; } }
addEventListener('mousemove',e=>{ if(!BNO.on||state!=='play'||!MS.aim) return; const k=.0022*(+SETT.msens||1)*BNO.fov/50, my=e.movementY*(SETT.inv?-1:1); P.h-=e.movementX*k; P.pitch=clamp(P.pitch-my*k,-1.2,1); });
addEventListener('keydown',e=>{ if(!BNO.on||state!=='play') return; const c=e.code; if(c==='Equal'||c==='NumpadAdd'||c==='Minus'||c==='NumpadSubtract'){ e.preventDefault(); e.stopImmediatePropagation(); bnoZoom(c==='Equal'||c==='NumpadAdd'?1/1.4:1.4); } },true);
{ const zp=()=>BNO.on&&state==='play'&&inputMode==='pad'; // a controller's d-pad zooms them, like a scope
  const OPh=openPhone; openPhone=function(){ if(zp()){ bnoZoom(1/1.4); return; } return OPh.apply(this,arguments); };
  const OMp=openMap; openMap=function(){ if(zp()){ bnoZoom(1.4); return; } return OMp.apply(this,arguments); }; }

// ================= the weapon wheel, with a second side =================
const WHL={tab:0,list:[],n:0,built:-1,slots:[],segs:[],arcs:[],wt:0};
wheelEl.innerHTML=`<div class="wtab"><kbd id="wtq">Q</kbd><b data-t="0">Weapons</b><b data-t="1">Items</b><kbd id="wte">E</kbd></div><svg class="wring" viewBox="0 0 470 470" aria-hidden="true"><circle class="wcore" cx="235" cy="235" r="108"/><g id="wseg"></g></svg><div id="wslots"></div><div class="wcenter"><small id="wct"></small><b id="wcn">Fists</b><span id="wca"></span><small id="wch"></small><small id="wbag"></small></div>`;
for(const b of wheelEl.querySelectorAll('.wtab b')) b.addEventListener('mousedown',e=>{ e.preventDefault(); e.stopPropagation(); whTab(+b.dataset.t); });
const wpt=(r,a)=>{ const t=a*Math.PI/180; return (235+r*Math.sin(t)).toFixed(1)+' '+(235-r*Math.cos(t)).toFixed(1); };
function whBuild(n){ if(WHL.built===n) return; WHL.built=WHL.n=n; let s=''; const R0=118, R1=226, g=.9;
  for(let i=0;i<n;i++){ const c=i*360/n, a0=c-180/n+g, a1=c+180/n-g, L=a1-a0>180?1:0; s+=`<path class="wseg" d="M${wpt(R1,a0)}A${R1} ${R1} 0 ${L} 1 ${wpt(R1,a1)}L${wpt(R0,a1)}A${R0} ${R0} 0 ${L} 0 ${wpt(R0,a0)}Z"/><path class="warc" d="M${wpt(R1+7,a0+1.5)}A${R1+7} ${R1+7} 0 0 1 ${wpt(R1+7,a1-1.5)}"/>`; }
  const S=$('wseg'), D=$('wslots'); S.innerHTML=s; WHL.segs=[...S.querySelectorAll('.wseg')]; WHL.arcs=[...S.querySelectorAll('.warc')]; D.innerHTML=''; WHL.slots=[];
  for(let i=0;i<n;i++){ const t=i*TAU/n, d=document.createElement('div'); d.className='wsl'; if(n>10){ const w=Math.floor(TAU*172/n-4); d.style.width=w+'px'; d.style.marginLeft=(-w/2)+'px'; } d.style.left=(235+Math.sin(t)*172).toFixed(1)+'px'; d.style.top=(235-Math.cos(t)*172).toFixed(1)+'px'; d.innerHTML='<i></i><b></b><span></span>'; d.ik=''; D.appendChild(d); WHL.slots.push(d); } }
function whSlot(i,ico,name,cnt,own,sel){ const d=WHL.slots[i]; if(!d) return; if(d.ik!==ico){ d.ik=ico; d.firstChild.innerHTML=ico; d.classList.toggle('gl',ico.indexOf('0 0 24 24')>0); } d.children[1].textContent=name; d.children[2].textContent=cnt;
  d.classList.toggle('no',!own); d.classList.toggle('sel',sel); WHL.segs[i].classList.toggle('sel',sel); WHL.segs[i].classList.toggle('no',!own); WHL.arcs[i].classList.toggle('sel',sel); }
renderWheel=function(){ const T=WHL.tab, pad=inputMode==='pad';
  for(const b of wheelEl.querySelectorAll('.wtab b')) b.classList.toggle('on',+b.dataset.t===T); $('wtq').textContent=pad?(KEYL.pad.next||'RB'):'Q'; $('wte').textContent=pad?'':'E'; $('wte').hidden=pad;
  if(T===0){ whBuild(WORDER.length); WORDER.forEach((k,i)=>{ const own=!!P.owned[k]; whSlot(i,`<svg viewBox="0 0 52 34">${WICON[k]}</svg>`,WEAPONS[k].name,melee(k)?'':own?(infAmmo()?'∞':P.ammo[k]):'',own,i===wheel.sel); });
    const k=WORDER[wheel.sel]||'fists', own=!!P.owned[k]; $('wct').textContent='Weapons'; $('wcn').textContent=WEAPONS[k].name;
    $('wca').textContent=k==='fists'?'Always on you':!own?'Not found yet':melee(k)?'Melee · no ammo':(infAmmo()?'∞':P.ammo[k])+' '+(WEAPONS[k].unit||'rounds');
    $('wch').textContent=pad?'Point a stick · release LB':'Point the mouse or press 1–9, 0, - or = · release Tab'; }
  else { const L=WHL.list=itemList(), n=Math.max(8,L.length); whBuild(n);
    for(let i=0;i<n;i++){ const e=L[i]; if(e){ const c=itLeft(e); whSlot(i,glyphSvg(itGly(e)),e.k==='food'?FOOD[e.id].name.replace(/^(Pepperoni|Chicken|Pork|Egg salad|Hot|Garlic|Rigatoni alla) /,''):itName(e),ITK[e.k]?ITK[e.k].cnt(e):e.k==='chute'||e.k==='bino'?'':'×'+c,true,i===wheel.sel); } else whSlot(i,'','','',false,false); }
    const e=L[wheel.sel]; $('wct').textContent='Items';
    if(!L.length){ $('wcn').textContent='Nothing yet'; $('wca').textContent='Food from shops, gear from gun stores'; $('wch').textContent=''; }
    else if(!e){ $('wcn').textContent='Empty'; $('wca').textContent=''; $('wch').textContent=''; }
    else { const f=e.k==='food'?FOOD[e.id]:null; $('wcn').textContent=itName(e); $('wca').textContent=ITK[e.k]?ITK[e.k].sub(e):e.k==='food'?[effText(f)||f.d||'',itLeft(e)+' left'].filter(Boolean).join(' · '):e.k==='chute'?'On your back':ITEMS[e.k].sub+(ITEMS[e.k].max>1?' · '+itLeft(e)+' left':'');
      $('wch').textContent=P.mode!=='foot'?'On foot only':e.k==='chute'?`Falling? ${pad?KEYL.pad.punch:'Space'} opens it early`:e.k==='bino'?'Release to hold them · aim to look':itSame(e,HAND.it)?'In your hand':'Release to take it out'; } }
  $('wbag').textContent=BAG.where==='held'?'Also carrying: the duffel bag':''; };
function whTab(t){ if(!wheel.open||t===WHL.tab) return; WHL.tab=t; wheel.sel=t?Math.max(0,itemList().findIndex(e=>itSame(e,HAND.it))):WORDER.indexOf(P.weapon); renderWheel(); uiSnd('move'); }
updateWheel=function(){
  const want=state==='play'&&P.lock<=0&&!CHU.on&&!BNO.on&&((PAD.on&&PAD.lb&&P.mode==='foot')||!!keys.Tab);
  if(want&&!wheel.open){ wheel.open=true; WHL.tab=HAND.it?1:0; wheel.sel=WHL.tab?Math.max(0,itemList().findIndex(e=>itSame(e,HAND.it))):WORDER.indexOf(P.weapon); renderWheel(); wheelEl.hidden=false; if(HSA()) try{ HSAudio.ui('wheel_open'); }catch(e){} else blip(420,.06,'sine',.08); return; }
  if(!want&&wheel.open){ wheel.open=false; wheelEl.hidden=true;
    if(WHL.tab===0){ const k=WORDER[wheel.sel]; if(P.owned[k]&&(k!==P.weapon||HAND.it)){ handAway(); setWeapon(k); blip(560,.06,'square',.08); } }
    else { const e=WHL.list[wheel.sel]; if(e&&!itSame(e,HAND.it)){ if(P.mode!=='foot') toast('Get out first',''); else if(e.k==='chute') toast(`Your parachute opens by itself when you fall from high up. ${btnK('punch')} opens it early.`,''); else handTake(e); } }
    return; }
  if(!wheel.open) return;
  let x=0,y=0;
  if(PAD.on){ const l=hyp(PAD.lx,PAD.ly), r=hyp(PAD.rx,PAD.ry); if(r>.5&&r>=l){ x=PAD.rx; y=PAD.ry; } else if(l>.5){ x=PAD.lx; y=PAD.ly; } }
  if(!x&&!y&&inputMode==='kb'&&mouse.has){ const dx=mouse.x-innerWidth/2, dy=mouse.y-innerHeight/2; if(hyp(dx,dy)>40){ x=dx; y=dy; } }
  const n=WHL.n||WORDER.length; if(x||y){ const i=((Math.round(Math.atan2(x,-y)/(TAU/n))%n)+n)%n; if(i!==wheel.sel){ wheel.sel=i; renderWheel(); if(HSA()) try{ HSAudio.ui('wheel_tick'); }catch(e){} else blip(760,.03,'sine',.05); } } };
{ const AC=actCycle; actCycle=function(d){ if(wheel.open){ whTab(1-WHL.tab); return; }
    if(HAND.it&&state==='play'&&P.lock<=0){ if(!BNO.on) handBack(); return; } return AC(d); }; // with something in your hand: put it away (the mouse wheel zooms binoculars)
  const AU=actUse; actUse=function(){ if(wheel.open){ whTab(1-WHL.tab); return; } return AU(); }; }
addEventListener('wheel',e=>{ if(BNO.on&&state==='play'){ bnoZoom(e.deltaY>0?1.25:1/1.25); return; } if(!wheel.open||performance.now()-WHL.wt<260) return; WHL.wt=performance.now(); whTab(1-WHL.tab); },{passive:true});

// ================= the shops =================
const PAYL={t:-1,n:0}; { const PY=pay; pay=function(n){ const r=PY.apply(this,arguments); if(r){ PAYL.t=performance.now(); PAYL.n=n; } return r; }; }
const refund=f=>{ if(performance.now()-PAYL.t<50&&PAYL.n===f.p){ P.cash+=f.p; PAYL.t=-1; } }; // only what you just paid for it (Mom's food is free)
{ const BF=buyFood; buyFood=function(f){ if(!f||f.lotto) return BF(f); const id=Object.keys(FOOD).find(k=>FOOD[k]===f); if(!id) return BF(f);
  if(f.med){ const I=ITEMS[f.med]; if(P.inv[f.med]>=I.max){ refund(f); $('menuS').textContent=`You can carry ${I.max} at most.`; return; } P.inv[f.med]++; $('menuS').textContent=`${I.name} · ${P.inv[f.med]} in your pocket. Hold ${KEYL[inputMode].wheel}, Items.`; uiSnd('buy'); return; }
  const n=P.inv.food[id]|0; if(n>=FOODMAX){ refund(f); $('menuS').textContent=`Your hands are full. ${FOODMAX} is plenty.`; return; }
  P.inv.food[id]=n+1; HAND.bought=id; $('menuS').textContent=`${f.name} · it's in your hand when you leave. More in Items (hold ${KEYL[inputMode].wheel}).`; uiSnd('buy'); }; }
const GSEC=[]; // more gun store sections (fishing joins later)
gunMenu=function(S){ const onl=()=>ONL.on&&typeof onlRank==='function'; // online, new guns and armour unlock with your rank
  openMenu({title:S.nm,sub:onl()?'New guns unlock as your rank goes up. You are rank '+onlRank()+'.':'Licensed dealer. The background check is a guy named Gord.',cam:shopCam(S),build:()=>{ const L=[{head:true,label:'Weapons'}], rk=onl()?onlRank():99;
    for(const [k,price,ap] of GUNSHOP){ const w=WEAPONS[k], mel=melee(k), need=onl()?WRANK[k]||1:1;
      if(rk<need){ L.push({label:w.name,sub:'Unlocks at rank '+need,right:'Rank '+need,dis:true,why:'Reach rank '+need+' to buy the '+w.name+'.'}); continue; }
      if(!P.owned[k]) L.push({label:w.name,sub:mel?'Melee · long reach, drops people in one hit':`Comes with ${w.give} ${w.unit||'rounds'}`,right:money(price),fn:()=>{ if(!pay(price)) return; P.owned[k]=true; if(onl()&&typeof opSave==='function') opSave(); if(!mel) P.ammo[k]=(P.ammo[k]||0)+w.give; setWeapon(k); $('menuS').textContent='Bought: '+w.name+'. Hold '+KEYL[inputMode].wheel+' for the weapon wheel.'; }});
      else if(mel) L.push({label:w.name,sub:'Already yours',right:'✓',dis:true,why:'You already have one.'});
      else L.push({label:w.name+' ammo',sub:`+${w.give} · you have ${P.ammo[k]}`,right:money(ap),fn:()=>{ if(pay(ap)){ P.ammo[k]+=w.give; $('menuS').textContent=`+${w.give} ${w.name} ammo`; } }}); }
    L.push({head:true,label:'Protection'});
    if(rk<(onl()?ARMR:1)) L.push({label:'Body armour',sub:'Unlocks at rank '+ARMR,right:'Rank '+ARMR,dis:true,why:'Reach rank '+ARMR+' to buy armour.'});
    else L.push({label:'Body armour',sub:P.armor>=100?'Your vest is full':`Soaks up most hits · you have ${Math.round(P.armor)}%`,right:money(1000),dis:P.armor>=100,why:'Your vest is already full.',fn:()=>{ if(pay(1000)){ P.armor=100; $('menuS').textContent='Vest on. Armour: 100%'; } }});
    L.push({label:'First aid kit',sub:`+75 health, any time · you have ${P.inv.kit}`,right:money(45),dis:P.inv.kit>=5,why:'You can carry 5.',fn:()=>{ if(pay(45)){ P.inv.kit++; $('menuS').textContent=`First aid kit · ${P.inv.kit} in your bag. Hold ${KEYL[inputMode].wheel}, Items.`; } }});
    L.push({head:true,label:'Gear'});
    L.push({label:'Parachute',sub:P.inv.chute?'On your back. It packs itself again after every jump.':'Yours to keep: rides on your back, opens by itself when you fall from high up and packs itself again after every jump',right:money(350),dis:P.inv.chute>=1,why:'You already have one, and it never runs out.',fn:()=>{ if(pay(350)){ P.inv.chute=1; $('menuS').textContent='Parachute on. Go jump off something tall.'; } }});
    L.push({label:'Binoculars',sub:P.inv.bino?'Already yours':'See far: rooftops, the islands, whoever is following you',right:P.inv.bino?'✓':money(180),dis:P.inv.bino>=1,why:'You already have a pair.',fn:()=>{ if(pay(180)){ P.inv.bino=1; $('menuS').textContent=`Binoculars · hold ${KEYL[inputMode].wheel}, Items, then aim to look.`; } }});
    for(const f of GSEC) f(L,S);
    return L; }});
};

// ================= the parachute =================
const CHU={on:false,ph:'',vx:0,vy:0,vz:0,vf:0,t:0,k:0,bank:0,brk:0,has:false,g:null,cm:null,ln:null,lp:null,at:[],pack:null,land:null,pa:false,eT:0,airT:-1};
function chuGeo(){ const b=shp(), W=2.7, C=2.3, NC=7, cols=['#d8312a','#f2eee6','#1d2740','#f2b43a','#1d2740','#f2eee6','#d8312a'];
  const arcY=x=>-.55*(x/W)*(x/W), up=v=>.30*Math.sin(Math.PI*(.25+.75*v)), lo=v=>-.12*Math.pow(1-v,1.5), zz=v=>C/2-v*C;
  for(let c=0;c<NC;c++){ const x0=-W+c*2*W/NC, x1=x0+2*W/NC, col=cols[c], X=u=>x0+(x1-x0)*u, puff=u=>.05*Math.sin(Math.PI*u);
    sheet(b,4,8,(u,v)=>{ const x=X(u); return [x,arcY(x)+up(v)+puff(u)*(1-v*.6),zz(v)]; },col,MK.cloth,true);
    sheet(b,4,5,(u,v)=>{ const x=X(u); return [x,arcY(x)+lo(v)-puff(u)*.3*(1-v),zz(v)]; },shade(col,.7),MK.cloth,true);
    sheet(b,2,2,(u,v)=>{ const x=X(.06+.88*u); return [x,arcY(x)+lo(0)+(up(0)-lo(0))*(.06+.86*v),C/2-.03]; },'#24150f',MK.cloth,true); }
  for(const s of [-1,1]) sheet(b,1,8,(u,v)=>{ const x=s*W; return [x,arcY(x)+lo(v)+(up(v)-lo(v))*u,zz(v)]; },shade(cols[0],.8),MK.cloth,true);
  CHU.at=[]; for(let i=0;i<=NC;i++){ const x=-W+i*2*W/NC; for(const v of [.1,.42,.78]) CHU.at.push(new THREE.Vector3(x,arcY(x)+lo(v),zz(v))); }
  return sbGeo(b); }
function chuBuild(){ if(CHU.g) return; const g=CHU.g=new THREE.Group(); g.visible=false; scene.add(g);
  const cm=CHU.cm=new THREE.Mesh(chuGeo(),MULTI); cm.castShadow=true; cm.userData.keep=true; g.add(cm);
  CHU.lp=new Float32Array(CHU.at.length*6); const lg=new THREE.BufferGeometry(); lg.setAttribute('position',new THREE.BufferAttribute(CHU.lp,3)); CHU.ln=new THREE.LineSegments(lg,new THREE.LineBasicMaterial({color:'#1b1d22',transparent:true,opacity:.7})); CHU.ln.frustumCulled=false; g.add(CHU.ln);
  const pb=shp(); boxR(pb,0,0,0,.34,.40,.13,.04,'#22252b',MK.cloth); boxR(pb,0,.02,-.066,.30,.30,.01,.01,'#2d3038',MK.cloth); boxR(pb,.11,-.14,-.07,.05,.03,.02,.01,'#d8312a',MK.gloss);
  for(const s of [-1,1]) boxR(pb,s*.12,.12,.07,.04,.26,.02,.008,'#1a1c21',MK.cloth);
  const pk=CHU.pack=new THREE.Mesh(sbGeo(pb),MULTI); pk.castShadow=true; pk.userData.keep=true; pk.visible=false; dev.B.U.add(pk); }
function chuStart(x,y,z,vx,vy,vz,h){ chuBuild(); handAway(); if(wheel.open){ wheel.open=false; wheelEl.hidden=true; } P.fly=null; P.wet=false; P.aiming=false; P.aimHit=null; P.mode='foot';
  P.zone='sky'; P.x=x; P.z=z; P.yo=y; P.h=h; camA=h; Object.assign(CHU,{on:true,ph:'free',vx,vy,vz,vf:hyp(vx,vz),t:0,k:0,bank:0,brk:0,has:P.inv.chute>0,land:null,pa:!!PAD.a}); CHU.g.visible=false; hudT=0; }
function chuOpen(){ if(!CHU.on||CHU.ph!=='free'||!CHU.has) return; CHU.ph='open'; CHU.k=0; CHU.g.visible=true; shakeAmt=Math.max(shakeAmt,1.1); rumble(.8,.6,260);
  thud(.45); }
function chuFloor(x,z,y){ return lkFloor(x,z,y); }
function chuControl(dt){ const C=CHU, pad=PAD.on, up=keys.KeyW||keys.ArrowUp, dn=keys.KeyS||keys.ArrowDown, lf=keys.KeyA||keys.ArrowLeft, rt=keys.KeyD||keys.ArrowRight;
  let fw=(up?1:0)-(dn?1:0), tn=(lf?1:0)-(rt?1:0); if(pad){ if(Math.abs(PAD.ly)>.15) fw=-PAD.ly; if(Math.abs(PAD.lx)>.15) tn=-PAD.lx; }
  C.t+=dt; let y=P.yo; const fl=chuFloor(P.x,P.z,y), hg=y-fl;
  if(pad&&PAD.a&&!C.pa&&C.ph==='free'&&hg>8) chuOpen(); C.pa=!!PAD.a;
  if(C.ph==='free'){ if(C.has&&hg<75&&C.t>.4&&C.vy<-6) chuOpen();
    P.h+=tn*1.5*dt; const hs=6+20*Math.max(0,fw)-4*Math.max(0,-fw), k=Math.min(1,dt*.9); C.vx+=(Math.sin(P.h)*hs-C.vx)*k; C.vz+=(Math.cos(P.h)*hs-C.vz)*k;
    const vt=-(46+10*Math.max(0,fw)); C.vy-=9.8*dt*Math.max(-1,1-(C.vy/vt)*(C.vy/vt)); P.bodyX+=(1.32+.22*fw-P.bodyX)*Math.min(1,dt*3); }
  else { if(C.ph==='open'){ C.k=Math.min(1,C.k+dt/1.1); if(C.k>=1) C.ph='fly'; }
    const o=C.k, brk=Math.max(0,-fw), dive=Math.max(0,fw); C.brk+=(brk-C.brk)*Math.min(1,dt*3); P.h+=tn*.95*dt*o; C.bank+=(-tn*.42-C.bank)*Math.min(1,dt*2.5);
    const sp=lerp(9.5,4.6,C.brk)+3*dive, sink=lerp(4.6,3.2,C.brk)+2.4*dive+2*Math.abs(tn), kk=Math.min(1,dt*(o<1?2.2:1.4));
    C.vx+=(Math.sin(P.h)*sp-C.vx)*kk; C.vz+=(Math.cos(P.h)*sp-C.vz)*kk; C.vy+=(-sink-C.vy)*Math.min(1,dt*(o<1?3:1.6)); P.bodyX+=(0-P.bodyX)*Math.min(1,dt*4); }
  let nx=P.x+C.vx*dt, nz=P.z+C.vz*dt; y+=C.vy*dt;
  const wb=lkWall(nx,nz,y,.45); if(wb){ const px=Math.min(nx-(wb.minx-.45),(wb.maxx+.45)-nx), pz=Math.min(nz-(wb.minz-.45),(wb.maxz+.45)-nz);
    if(px<pz){ nx=nx-(wb.minx+wb.maxx)/2<0?wb.minx-.46:wb.maxx+.46; C.vx*=-.2; } else { nz=nz-(wb.minz+wb.maxz)/2<0?wb.minz-.46:wb.maxz+.46; C.vz*=-.2; }
    if(C.ph!=='free'&&hyp(C.vx,C.vz)>3){ hurt(6); thud(.5); } }
  P.x=nx; P.z=nz; const f2=chuFloor(P.x,P.z,y+1);
  if(y<=f2+.02){ P.yo=f2; chuLand(f2,-C.vy); return; }
  P.yo=y; P.moving=false; }
function chuLand(f,imp){ const C=CHU, open=C.ph!=='free', water=f<=WATER_Y+.01&&!isLand(P.x,P.z); C.on=false; C.ph=''; P.bodyX=0;
  if(open){ C.land={t:0,x:P.x,y:f,z:P.z,h:P.h}; } else C.g.visible=false;
  P.zone=null; handRest(); chuLimbs0();
  if(water){ P.yo=null; lkSplash(P.x,P.z,true); lkStartSwim(true); if(imp>30){ hurt(2000); } return; }
  if(f>1.5){ P.yo=f; fadeThen(()=>{ P.yo=null; resolve(P,.55); for(let k=0;k<12&&lkWall(P.x,P.z,.5,.4);k++){ P.x+=Math.sin(P.h)*2; P.z+=Math.cos(P.h)*2; resolve(P,.55); } if(C.land) C.land.t=99; toast('You took the stairs down from the roof.',''); }); return; }
  P.yo=null; resolve(P,.55);
  if(imp>20) hurt(2000); else if(imp>8){ hurt((imp-8)*4); P.fly={vx:Math.sin(P.h)*3,vz:Math.cos(P.h)*3,vy:1,y:.4+pY(),rx:0,down:0,dn:.9}; thud(.6); } else { thud(.3); if(HSA()) try{ HSAudio.footstep('concrete',null); }catch(e){} } }
function chuLimbs0(){ for(const k of ['AL','AR','L','R']) dev[k].rotation.set(0,0,0); dev.H.rotation.x=0; dev.g.rotation.z=0; }
const CHV=new THREE.Vector3();
function chuDraw(dt){ const C=CHU; if(!C.g) return; const L=C.land;
  if(C.on&&C.ph!=='free'){ const o=C.k, e=o<1?1-Math.pow(1-o,3):1, wob=o<1?Math.sin(o*14)*.08*(1-o):0; C.g.position.set(P.x,P.yo,P.z); C.g.rotation.set(0,P.h,0);
    C.cm.position.set(0,lerp(1.9,5.8,e),lerp(-.3,.55,e)); C.cm.scale.set(.15+.85*e+wob,.35+.65*e,.3+.7*e); C.cm.rotation.set(-.12+C.brk*.18,0,C.bank*(o)); }
  else if(L){ L.t+=dt; const k=sst(L.t,0,1.6); C.g.position.set(L.x,L.y,L.z); C.g.rotation.set(0,L.h,0); C.cm.position.set(0,lerp(5.8,.35,k),lerp(.55,3.2,k)); C.cm.rotation.set(lerp(-.12,1.35,k),0,0); C.cm.scale.set(1,lerp(1,.25,k),lerp(1,.7,k));
    if(L.t>10||hyp(P.x-L.x,P.z-L.z)>90){ C.land=null; C.g.visible=false; return; } }
  else return;
  C.cm.updateMatrix(); const R=C.lp, land=!C.on; let j=0; for(let i=0;i<C.at.length;i++){ CHV.copy(C.at[i]).applyMatrix4(C.cm.matrix); R[j++]=CHV.x; R[j++]=CHV.y; R[j++]=CHV.z; const s=C.at[i].x<0?-1:1;
    if(land){ R[j++]=s*.2; R[j++]=.12; R[j++]=.2; } else { R[j++]=s*.2; R[j++]=1.58; R[j++]=-.06; } }
  C.ln.geometry.attributes.position.needsUpdate=true; }
function chuPose(){ const C=CHU; // Classic: spread out on the way down, hands up on the toggles under the canopy
  if(C.ph==='free'){ const w=Math.sin(time*7)*.06; dev.AR.rotation.set(-.25,0,1.95+w); dev.AL.rotation.set(-.25,0,-1.95-w); dev.L.rotation.set(.5,0,-.35); dev.R.rotation.set(.5,0,.35); dev.H.rotation.x=-.5; }
  else { const o=sst(C.k,0,.6); dev.AR.rotation.set(-2.9*o-.25*(1-o),0,.22); dev.AL.rotation.set(-2.9*o-.25*(1-o),0,-.22); dev.L.rotation.set(-.18,0,-.05); dev.R.rotation.set(-.08,0,.05); dev.H.rotation.x=0; dev.g.rotation.z=C.bank*.5; } }
function chuPoseHD(p){ const C=CHU, a=p.an, b=a.b; IQ.e.set(b[15],b[16],C.ph==='free'?0:C.bank*.5,'YXZ'); p.g.quaternion.setFromEuler(IQ.e); IQ.e.order='XYZ'; p.g.position.set(b[18],b[19],b[20]);
  if(C.ph==='free'){ const w=Math.sin(time*7)*.04; animRest(p); leg(p,-1,.18,0,.30,1.15+w,.35); leg(p,1,.18,0,.30,1.15-w,.35); chest(p,-.22,0,0); p.H.rotation.set(-.55,0,0);
    for(const s of [-1,1]) armTo(p,s,IQ.v.set(s*.56,1.80+w*s,.06),1,IQ.h.set(s,-.35,-.5)); }
  else { const o=sst(C.k,0,.6); leg(p,-1,.32,0,.08,.5,.35); leg(p,1,.24,0,.08,.38,.3); chest(p,.04,0,0); p.H.rotation.set(-.08,0,0);
    for(const s of [-1,1]) armTo(p,s,IQ.v.set(lerp(s*.5,s*.30,o),lerp(1.75,2.03,o),lerp(.06,.08,o)),1,IQ.h.set(s,-.2,-.4)); } }
function chuLedge(){ const a=Math.atan2(P.x-LK_TX,P.z-LK_TZ); LAK.edge=null; LAK.lean=0; LK_HARN.visible=false; P.bodyX=0;
  chuStart(LK_TX+Math.sin(a)*12.2,LK_EDGE+.4,LK_TZ+Math.cos(a)*12.2,Math.sin(a)*4.5,2.4,Math.cos(a)*4.5,a); toast('Off the Tower!','gold'); }
function chuBail(v){ const s=v.s, lx=Math.cos(v.h), lz=-Math.sin(v.h);
  v.isPlayer=false; v.driver=false; v.ai='none'; if(v.role!=='cop'&&v.role!=='crew'&&!v.dev) v.role=s.custom?'parked':'abandoned';
  P.car=null; P.mode='foot'; P.dbAim=false; P.aimHit=null; P.in.thr=0; P.in.st=0; dev.g.visible=true; door(); hudT=0;
  chuStart(v.pos.x+lx*(s.w/2+1.4),v.pos.y+.4,v.pos.z+lz*(s.w/2+1.4),(v.vx||0)*.8+lx*2.5,Math.min(0,v.vy||0)-1,(v.vz||0)*.8+lz*2.5,v.h); }
{ const LE=lkExit; lkExit=function(v){ if(v&&v.s.air&&!(v.sinkT>=0)){ const f=lkFloor(v.pos.x,v.pos.z,v.pos.y+.5), hg=v.pos.y-f; if(v.air||hg>1.5){
      if(P.inv.chute>0&&hg>25){ chuBail(v); return; } toast(P.inv.chute>0?'Too low to jump. Land first.':'Land first. No parachute: gun stores sell them.',''); return; } } return LE(v); }; }
{ const AP0=actPunch; actPunch=function(){ if(state==='play'&&P.lock<=0){ if(CHU.on){ if(CHU.ph==='free'&&P.yo-chuFloor(P.x,P.z,P.yo)>8) chuOpen(); return; } if(P.zone==='edge'&&LAK.edge&&P.inv.chute>0&&FADE.t<0){ chuLedge(); return; } } return AP0(); }; }
{ const FV=footVsCars; footVsCars=function(dt){ if(CHU.on&&P.yo>2) return; return FV(dt); }; }
DEVI.push({t:'Skydive: 600 m over downtown (gives you a parachute)',close:true,f(){ if(CUT.on) return null; if(P.car){ if(P.car.s.custom) lkLeave(P.car,P.car.pos.x,P.car.pos.z,false); else exitCar(true); } P.inv.chute=1; chuStart(P.x,600,P.z,0,0,0,P.h); return 'Falling. It opens by itself near the ground, or press '+KEYL[inputMode].punch+'.'; }});

// ================= the module =================
MODS.unshift({ // first in line, so it can take over the controls, the camera and the hints while you fall or look through binoculars
  control(dt){
    if(CHU.on){ chuControl(dt); return true; }
    if(P.eat) P.tired=true; // no sprinting with your mouth full
    if(HAND.it&&HAND.it.k==='bino'&&P.mode==='foot'&&!P.fly&&!P.wet&&P.zone!=='edge'){ const want=(PAD.on&&PAD.lt>.35)||!!keys.KeyK;
      if(want){ if(!BNO.on) bnoOn(); bnoLook(dt); return true; } if(BNO.on) bnoOff(); }
    return null; },
  camera(){
    if(BNO.on){ const c=Math.cos(P.pitch), y=pY()+1.7, x=P.x+Math.sin(P.h)*.2, z=P.z+Math.cos(P.h)*.2; return {pos:[x,y,z],look:[x+Math.sin(P.h)*c*10,y+Math.sin(P.pitch)*10,z+Math.cos(P.h)*c*10],fov:BNO.fov}; }
    if(CHU.on){ const free=CHU.ph==='free'; return {tx:P.x,ty:P.yo+(free?.6:1.4),tz:P.z,head:P.h,dist:free?7:11.5,ht:free?4.6:3.4}; }
    return null; },
  use(){ const c=P.car; // flying: E twice (it's also the right rudder) jumps out with your parachute
    if(state==='play'&&P.mode==='car'&&c&&c.s.air&&keys.KeyE&&!c.wrecked&&c.sinkT<0&&(c.air||hyp(c.vx,c.vz)>1.5)){ const now=performance.now(); if(now-CHU.eT<400){ CHU.eT=0; lkExit(c); } else CHU.eT=now; return true; }
    if(CHU.on) return true; return null; },
  hint(){ const pad=inputMode==='pad';
    if(CHU.on){ if(CHU.ph==='free') return CHU.has?`${btnK('punch')} open your parachute${pad?' (or A)':''} · it opens by itself lower down`:'<b style="color:#ff6b5b">No parachute</b>';
      return pad?'Left stick steers · pull back to brake, push to dive':'A/D steer · S brake · W dive'; }
    if(BNO.on) return pad?'Right stick looks · d-pad zooms':'Mouse or WASD looks · wheel or +/- zooms';
    if(HAND.it&&!ITK[HAND.it.k]&&time-HAND.tipT<6&&!P.eat){ const it=HAND.it, kk=(k,m)=>pad?btnK(k):`<kbd>${BIND.ms[k]===m?(m?'Right click':'Click'):keyName(BIND.kb[k])}</kbd>`; // tips for what's in your hand
      return it.k==='bino'?`Hold ${kk('aim',2)} to look through them · ${pad?btnK('next'):`<kbd>${keyName(BIND.kb.next)}</kbd>`} put them away`:`${kk('shoot',0)} ${itDrink(it)?'drink':it.k==='kit'?'patch yourself up':it.k==='pills'?'take one':'eat'} · ${pad?btnK('next'):`<kbd>${keyName(BIND.kb.next)}</kbd>`} put it away`; }
    if(P.zone==='edge'&&LAK.edge&&P.inv.chute>0&&!P.fly){ const E=LAK.edge, s=lkEdgeSpot(Math.atan2(P.x-LK_TX,P.z-LK_TZ)); // the LedgeWalk tip, plus the jump (its lean tip stays its own)
      if(!(s>=0&&!E.done[s])) return `LedgeWalk · lap ${Math.min(100,Math.round(Math.abs(E.prog)/TAU*100))}% · leans ${E.done.filter(Boolean).length}/3 · ${btnK('use')} unclip · ${btnK('punch')} jump`; }
    const c=P.car; if(P.mode==='car'&&c&&c.s.air&&c.air&&P.inv.chute>0&&time-LAK.enterT>9){ if(CHU.airT<0) CHU.airT=time; if(time-CHU.airT<7&&c.pos.y-lkFloor(c.pos.x,c.pos.z,c.pos.y+.5)>25) return pad?btnK('use')+' jump out with your parachute':'<kbd>E</kbd> <kbd>E</kbd> jump out with your parachute'; } else if(P.mode!=='car') CHU.airT=-1;
    return null; },
  update(dt){ DTL.dt=dt;
    if(HAND.bought&&!MENU.o){ const id=HAND.bought; HAND.bought=null; if(P.mode==='foot'&&!CUT.on&&P.inv.food[id]>0&&!(HAND.it&&HAND.it.k==='food')) handTake({k:'food',id}); }
    if(HAND.it&&(P.mode!=='foot'||P.wet||P.lock>0||CUT.on||P.fly||P.zone==='edge'||P.zone==='lift')) handAway();
    if(P.eat) eatTick(dt);
    if(BNO.on&&(!HAND.it||HAND.it.k!=='bino'||P.mode!=='foot')) bnoOff(); },
  pose(){
    if(HAND.mesh) handAt(HAND.mesh);
    if(!dev.hdOn){ if(CHU.on) chuPose(); else if(HAND.mesh&&P.mode==='foot'&&!P.fly&&!P.wet) handPose(); } // Classic bodies; the smooth ones pose after their own animation (below)
    chuDraw(Math.min(.05,DTL.dt));
    if(CHU.pack){ const on=(P.inv.chute>0&&!(CHU.on&&CHU.ph!=='free')&&!(CHU.land&&CHU.land.t<1.6)||CHU.on&&CHU.ph==='free')&&P.mode==='foot'&&!P.wet&&!BNO.on; /* the pack is empty while the canopy is out, and full again once it's down */ CHU.pack.visible=on; if(on) CHU.pack.position.set(0,dev.hdOn?1.26:1.22,dev.hdOn?-.205:-.245); } },
  reset(){ handAway(); if(CHU.on){ CHU.on=false; CHU.ph=''; P.bodyX=0; chuLimbs0(); } if(CHU.g){ CHU.g.visible=false; CHU.land=null; } }
});
const DTL={dt:.016};
// the smooth bodies (anything but Classic): eating, holding and falling get their own poses after the game's
{ const APn=animPerson; animPerson=function(p,dt,lite){ APn(p,dt,lite); if(p!==dev||lite||!p.an||!p.an.b) return;
  if(CHU.on){ chuPoseHD(p); return; } if(HAND.mesh&&P.mode==='foot'&&!P.fly&&!P.wet) handPoseHD(p); }; }
// the chip under the money shows what's in your hand
{ const HU=hud; hud=function(dt){ HU(dt); const it=HAND.it;
  if(it){ const key=it.k+':'+it.id; if(HAND.hk!==key){ HAND.hk=key; const G=GLY[itGly(it)]; $('wico').innerHTML=G?`<g transform="translate(14 4) scale(1.08)"><path d="${G.d}" fill="${G.fill?'#f6efe2':'none'}" stroke="${G.fill?'none':'#f6efe2'}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></g>`:''; } HUDQ.w=P.weapon;
    $('wn').textContent=itName(it); const n=itLeft(it); $('wa').textContent=n>1?'×'+n:''; }
  else if(HAND.hk){ HAND.hk=null; HUDQ.w=null; } }; }
