// Heat Six · Shops: buildings, counters, robberies, clubs, the garage; ambulances and fire trucks.
// ================= shop buildings =================
MAT.inner=new THREE.MeshLambertMaterial({vertexColors:true});                                      // interiors: lit from inside at night
MAT.sglass=new THREE.MeshLambertMaterial({color:'#bcdbe8',transparent:true,opacity:.28,depthWrite:false}); MAT.sglass.userData.surf='glassy'; MAT.innerF=MAT.inner; MAT.sglassF=MAT.sglass;
const SIGNR=Math.ceil(SHOPS.length/2), signCan=document.createElement('canvas'); signCan.width=1024; signCan.height=SIGNR*128; // two signs a row
const signTex=new THREE.CanvasTexture(signCan); signTex.anisotropy=MAXANI;
MAT.signs=new THREE.MeshLambertMaterial({map:signTex,emissiveMap:signTex,emissive:0x000000});
const KINDS={
  conv:{wall:'#e9e4da',trim:'#d7262e',sign:['#d7262e','#ffffff'],floor:'#d9d6cf',lin:'#f1eee8',rob:[400,900],shirt:'#d7262e',label:'Corner store'},
  coffee:{wall:'#6d2a20',trim:'#c8102e',sign:['#c8102e','#ffffff'],floor:'#c9b8a0',lin:'#efe3d0',rob:[300,650],shirt:'#7a2a1f',label:'Coffee & donuts'},
  burger:{wall:'#e8b23a',trim:'#2b2b2b',sign:['#2b2b2b','#ffc23d'],floor:'#d8cdb9',lin:'#f3e7cf',rob:[350,750],shirt:'#e8b23a',label:'Burgers'},
  shawarma:{wall:'#1f5f4a',trim:'#f2b134',sign:['#1f5f4a','#f2d27a'],floor:'#cfc5b4',lin:'#eee5d2',rob:[300,700],shirt:'#1f5f4a',label:'Shawarma'},
  pizza:{wall:'#d32f2f',trim:'#ffffff',sign:['#ffffff','#d32f2f'],floor:'#e0d8cc',lin:'#f7f0e4',rob:[300,700],shirt:'#d32f2f',label:'Pizza'},
  peameal:{wall:'#8e5a44',trim:'#2f4f3a',sign:['#2f4f3a','#f6efe2'],floor:'#bfa98d',lin:'#efe3cf',rob:[400,800],shirt:'#2f4f3a',label:'Sandwiches'},
  dumpling:{wall:'#a8553f',trim:'#c8102e',sign:['#c8102e','#ffd43b'],floor:'#c4b29a',lin:'#f2e6d3',rob:[500,1000],shirt:'#c8102e',label:'Restaurant'},
  souvlaki:{wall:'#f2efe9',trim:'#0d5eaf',sign:['#0d5eaf','#ffffff'],floor:'#e6e1d6',lin:'#f8f6f1',rob:[500,1100],shirt:'#0d5eaf',label:'Restaurant'},
  trattoria:{wall:'#d8c3a5',trim:'#1b7f3a',sign:['#1b7f3a','#ffffff'],floor:'#a47c5b',lin:'#f1e4cc',rob:[600,1200],shirt:'#f2f2f2',label:'Restaurant'},
  bar:{wall:'#3b2a22',trim:'#c27b2c',sign:['#1d1d1d','#ffb347'],floor:'#5a4334',lin:'#6f5546',rob:[700,1500],shirt:'#1d1d1d',label:'Bar'},
  club:{wall:'#1d1d22',trim:'#ff2d75',sign:['#111111','#ff2d75'],floor:'#202026',lin:'#2b2b34',rob:null,shirt:'#111111',label:'Nightclub',cover:25},
  gun:{wall:'#5a5f55',trim:'#e0a33a',sign:['#24261f','#e0a33a'],floor:'#8a8a82',lin:'#cfcabb',rob:null,shirt:'#3d4a2c',label:'Gun store'},
  garage:{wall:'#3a3f47',trim:'#ffc23d',sign:['#15161a','#ffc23d'],floor:'#8f8f8a',lin:'#9da1a6',rob:null,label:'Garage'},
  laundry:{wall:'#e9e4da',trim:'#2a7fd4',sign:['#2a7fd4','#ffffff'],floor:'#d9d6cf',lin:'#f1eee8',rob:null,label:'Laundromat'},
  carwash:{wall:'#dfe6ee',trim:'#2a7fd4',sign:['#0d3b66','#7fd6ff'],floor:'#8f969e',lin:'#c9d2db',rob:null,label:'Car wash'},
  print:{wall:'#2b2b2b',trim:'#c8102e',sign:['#f4f1ea','#c8102e'],floor:'#bdb7ab',lin:'#e9e4da',rob:null,label:'Print shop'},
  bank:{wall:'#d8d2c4',trim:'#1f4e8c',sign:['#1f4e8c','#f4f1ea'],floor:'#bfb7a6',lin:'#ece6d8',rob:null,label:'Bank'},
  jewel:{wall:'#1a1a1a',trim:'#c9a227',sign:['#141414','#c9a227'],floor:'#e8e2d6',lin:'#f4efe6',rob:null,label:'Jeweller'},
  boxoff:{wall:'#1f4e8c',trim:'#f2f2f2',sign:['#1f4e8c','#ffffff'],floor:'#bdb7ab',lin:'#e9e4da',rob:null,label:'Box office'},
  home:{wall:'#7a5a48',trim:'#2b2b2b',sign:['#2b2b2b','#f4f1ea'],floor:'#a47c5b',lin:'#efe6d8',rob:null,label:'Home'},
  hgar:{wall:'#4a4f57',trim:'#2ec4b6',sign:['#15161a','#2ec4b6'],floor:'#8f8f8a',lin:'#9da1a6',rob:null,label:'Private garage'}
};
const FOOD={
  coffee:{name:'Double-double',d:'Two cream, two sugar',p:2,hp:5,st:35,buff:{kind:'regen',k:1.7,dur:150}},
  donut:{name:'Maple dip donut',p:2,hp:12},
  holes:{name:'Box of donut holes',d:'A whole box. Why not',p:5,hp:25,st:-15},
  bagel:{name:'Breakfast bagel',p:6,hp:30,st:15},
  icedcap:{name:'Iced cap',p:4,hp:5,st:25,buff:{kind:'regen',k:1.4,dur:90}},
  chips:{name:'Ketchup chips',p:3,hp:8},
  energy:{name:'Moose Fuel energy drink',d:'Tastes like a moose. Wakes you right up',p:4,hp:10,st:100,buff:{kind:'regen',k:2.4,dur:60}},
  water:{name:'Bottle of water',p:2,hp:5,st:20},
  sandwich:{name:'Egg salad sandwich',p:6,hp:22},
  scratch:{name:'Scratch ticket',d:'Could be the big one',p:5,lotto:true},
  burger:{name:'Baron Burger',p:8,hp:40,st:-5},
  poutine:{name:'Poutine',d:'Big heal',p:9,hp:55,buff:{kind:'max',k:-25,dur:120}},
  fries:{name:'Fries',p:4,hp:15},
  shake:{name:'Milkshake',p:5,hp:10,st:10},
  shawarma:{name:'Chicken shawarma',p:11,hp:50,st:15},
  falafel:{name:'Falafel wrap',p:9,hp:35,st:25},
  garlic:{name:'Garlic potatoes',p:6,hp:20},
  slice:{name:'Pepperoni slice',p:4,hp:20},
  pie:{name:'Whole pizza',d:'You ate the whole thing',p:16,hp:80,buff:{kind:'max',k:-30,dur:150}},
  wings:{name:'Hot wings',p:12,hp:35},
  dumplings:{name:'Pork dumplings',p:10,hp:40,st:10},
  congee:{name:'Congee',p:8,hp:30,st:20},
  bubble:{name:'Bubble tea',p:6,hp:5,st:30,buff:{kind:'regen',k:1.5,dur:120}},
  souvlaki:{name:'Souvlaki plate',p:16,hp:65,st:20},
  spanak:{name:'Spanakopita',p:8,hp:30},
  greek:{name:'Greek salad',d:'Light and fresh',p:12,hp:30,st:40,buff:{kind:'max',k:30,dur:240}},
  pasta:{name:'Rigatoni alla vodka',p:18,hp:70,st:10},
  margherita:{name:'Margherita pizza',p:15,hp:60},
  espresso:{name:'Espresso',d:'Short and strong',p:3,hp:5,st:40,buff:{kind:'regen',k:2,dur:120}},
  tiramisu:{name:'Tiramisu',p:8,hp:20,st:-10},
  peameal:{name:'Peameal bacon sandwich',p:9,hp:45,st:15},
  buttertart:{name:'Butter tart',p:3,hp:15},
  maple:{name:'Maple latte',p:5,hp:5,st:30,buff:{kind:'regen',k:1.6,dur:120}},
  pint:{name:'Pint of lager',d:'Things get a bit wobbly',p:8,hp:8,buff:{kind:'drunk',k:1,dur:50}},
  caesar:{name:'Caesar',d:'Clamato, vodka, celery salt · wobbly',p:11,hp:15,buff:{kind:'drunk',k:1,dur:60}},
  nachos:{name:'Nachos',p:14,hp:45},
  vodka:{name:'Vodka soda',d:'Wobbly',p:14,buff:{kind:'drunk',k:1,dur:60}},
  bottle:{name:'Bottle service',d:'The DJ shouts you out',p:500,hp:20,buff:{kind:'drunk',k:1,dur:90}},
  clubwater:{name:'Water',d:'Club prices',p:6,st:30}
};
const SMENU={conv:['coffee','energy','water','chips','sandwich','scratch'],coffee:['coffee','donut','holes','bagel','icedcap'],burger:['burger','poutine','fries','shake'],
  shawarma:['shawarma','falafel','garlic','water'],pizza:['slice','pie','wings','water'],peameal:['peameal','buttertart','maple'],dumpling:['dumplings','congee','bubble'],
  souvlaki:['souvlaki','spanak','greek'],trattoria:['pasta','margherita','espresso','tiramisu'],bar:['pint','caesar','wings','nachos','water'],club:['vodka','bottle','energy','clubwater']};
const GUNSHOP=[['stick',250],['pistol',500,60],['revolver',1800,120],['smg',1500,120],['shotgun',2200,100],['rifle',4500,180],['lmg',12000,400],['dmr',9000,300],['sniper',8000,250],['launcher',15000,600],['rpg',25000,1200]]; // [id, price, ammo price] (melee: no ammo)
// local shop space: u along the front (to the right as you face the door from outside... whichever), v metres in from the front
const toW=(S,u,v)=>[S.fx+S.a[0]*u-S.n[0]*v, S.fz+S.a[1]*u-S.n[1]*v];
const toL=(S,x,z)=>{ const dx=x-S.fx, dz=z-S.fz; return [dx*S.a[0]+dz*S.a[1], -(dx*S.n[0]+dz*S.n[1])]; };
function lbox(S,u0,u1,v0,v1,y0,y1,mat,col,coll){
  const A=toW(S,u0,v0), B=toW(S,u1,v1), x0=Math.min(A[0],B[0]), x1=Math.max(A[0],B[0]), z0=Math.min(A[1],B[1]), z1=Math.max(A[1],B[1]);
  TC.set(col); wallsBox((x0+x1)/2,(z0+z1)/2,x1-x0,z1-z0,y0,y1-y0,mat,TC,mat,TC);
  return coll?addCollider(x0,x1,z0,z1,coll===true?y1:coll):null;
}
function ceil(S,y,col){ const A=toW(S,-S.W/2,0), B=toW(S,S.W/2,S.D), x0=Math.min(A[0],B[0]), x1=Math.max(A[0],B[0]), z0=Math.min(A[1],B[1]), z1=Math.max(A[1],B[1]);
  const b=batchFor((x0+x1)/2,(z0+z1)/2,'innerF'); TC.set(col); tri(b,x0,y,z0,x1,y,z1,x0,y,z1,TC); tri(b,x0,y,z0,x1,y,z0,x1,y,z1,TC); } // facing down
function signQuad(S,slot,u0,u1,y0,y1,v){ // a sign on the shop front, from the atlas
  const b=batchFor(S.fx,S.fz,'signs'), P0=toW(S,u0,v), P1=toW(S,u1,v), n=S.n, col=TC.set('#ffffff');
  const cu=slot%2*.5, rv=1-(slot>>1)/SIGNR, U0=cu+.01, U1=cu+.49, V1=rv-.04/SIGNR, V0=rv-.96/SIGNR;
  // vertices go along +a when facing out of the shop; u grows to the viewer's left, so swap ends to keep the text readable
  quad(b,P1[0],y0,P1[1],P0[0],y0,P0[1],P0[0],y1,P0[1],P1[0],y1,P1[1],n[0],0,n[1],U0,V0,U1,V1,col);
}
function drawSigns(){ const x=signCan.getContext('2d'); x.clearRect(0,0,1024,signCan.height);
  SHOPS.forEach((S,k)=>{ const K=KINDS[S.k], ox=(k%2)*512, oy=(k>>1)*128;
    x.fillStyle=K.sign[0]; x.fillRect(ox,oy,512,128); x.fillStyle=K.sign[1]; x.fillRect(ox+10,oy+10,492,4); x.fillRect(ox+10,oy+114,492,4);
    x.textAlign='center'; x.textBaseline='middle'; x.font='64px Anton, Impact, sans-serif'; x.fillText(S.nm.toUpperCase(),ox+256,oy+56,470);
    x.font='800 19px Archivo, sans-serif'; x.globalAlpha=.85; x.fillText(S.t,ox+256,oy+97,460); x.globalAlpha=1; });
  signTex.needsUpdate=true; }
drawSigns(); if(document.fonts&&document.fonts.ready) document.fonts.ready.then(drawSigns);
const PRODC=['#e85d75','#3fb5a3','#f2b134','#6c7ae0','#f07f3c','#9bd36a','#d65db1','#4fc3f7','#ffffff','#c8102e'];
function personCol(p,w){ p.col=addCollider(w[0]-.28,w[0]+.28,w[1]-.28,w[1]+.28,0,true); }
function buildShop(S,slot){
  const K=KINDS[S.k], W=S.W, D=S.D, H=S.H, hw=W/2, T=.3, gar=S.k==='garage'||!!S.wide, dw=gar?4:1.15, dh=gar?4.6:2.6;
  S.walls=[];
  // shell: back, sides, front with a door (and a big window either side)
  S.walls.push(lbox(S,-hw,hw,D-T,D,0,H,'plain',K.wall,true), lbox(S,-hw,-hw+T,0,D,0,H,'plain',K.wall,true), lbox(S,hw-T,hw,0,D,0,H,'plain',K.wall,true));
  for(const s of [-1,1]){ const u0=s<0?-hw:dw, u1=s<0?-dw:hw;
    if(gar){ S.walls.push(lbox(S,u0,u1,0,T,0,H,'plain',K.wall,true)); }
    else { lbox(S,u0,u1,0,T,0,.9,'plain',K.trim); lbox(S,u0,u1,0,T,3.2,H,'plain',K.wall); lbox(S,u0,u1,.1,.2,.9,3.2,'sglass','#ffffff');
      S.walls.push(addCollider(...(()=>{ const A=toW(S,u0,0),B=toW(S,u1,T); return [Math.min(A[0],B[0]),Math.max(A[0],B[0]),Math.min(A[1],B[1]),Math.max(A[1],B[1])]; })(),H)); }
    lbox(S,s<0?-dw-.15:dw,s<0?-dw:dw+.15,-.05,T+.05,0,dh,'plain','#222'); } // door frame
  lbox(S,-dw,dw,0,T,dh,H,'plain',K.wall); lbox(S,-hw,hw,0,D,H,H+.3,'roof','#5e5b58');
  if(!gar){ const A=toW(S,-hw,0), B=toW(S,hw,D), RM=Math.random; { let a=(Math.round(S.x)*7919+Math.round(S.z)*104729)|0; Math.random=()=>{ a=(a+0x6D2B79F5)|0; let t=Math.imul(a^(a>>>15),1|a); t=(t+Math.imul(t^(t>>>7),61|t))^t; return ((t^(t>>>14))>>>0)/4294967296; }; } TC.set(pick(S.k==='club'||S.k==='bar'?['#2a2a2e','#3b2f2f','#4b3b47']:BRICK.concat(CONC))); TC2.set(pick(ROOFC)); wallsBox(S.x,S.z,Math.abs(A[0]-B[0]),Math.abs(A[1]-B[1]),H+.3,rnd(4.5,9),'res',TC,'roof',TC2); Math.random=RM; } // flats upstairs, like every main street (the same ones every visit)
  lbox(S,-hw-.1,hw+.1,-.15,0,H-.05,H+.35,'plain',K.trim);
  // inside: floor, lined walls, ceiling
  // (everything in here is the Classic look: materials ending in F are hidden when js/39-gfx-inside.js furnishes the place instead)
  lbox(S,-hw+T,hw-T,T,D-T,0,.03,'innerF',K.floor); ceil(S,H-.02,K.lin);
  lbox(S,-hw+T,-hw+T+.02,T,D-T,0,H,'innerF',K.lin); lbox(S,hw-T-.02,hw-T,T,D-T,0,H,'innerF',K.lin); lbox(S,-hw+T,hw-T,D-T-.02,D-T,0,H,'innerF',K.lin);
  for(const [a,b] of [[-hw+T,-dw],[dw,hw-T]]) if(gar) lbox(S,a,b,T,T+.02,.9,H,'innerF',K.lin); else lbox(S,a,b,T,T+.02,.9,H,'innerF',K.lin);
  signQuad(S,slot,-hw+.5,hw-.5,gar?4.85:3.32,H-.1,-.03);
  if(!gar&&S.k!=='gun'){ lbox(S,-hw+.4,hw-.4,-1.6,-.05,2.75,2.95,'awnF',K.trim); AWNL.push([S.fx,S.fz,2*hw-.8,S.n,K.trim,2.75,1]); // awning
    const A=toW(S,-hw+.4,-1.6), B=toW(S,hw-.4,-.05); AWN.push({minx:Math.min(A[0],B[0]),maxx:Math.max(A[0],B[0]),minz:Math.min(A[1],B[1]),maxz:Math.max(A[1],B[1]),y0:2.75,y1:2.95}); }
  const box=(u0,u1,v0,v1,y0,y1,col,mat,coll)=>lbox(S,u0,u1,v0,v1,y0,y1,mat==='neon'?'neonF':mat||'innerF',col,coll);
  const table=(u,v,cloth)=>{ box(u-.55,u+.55,v-.55,v+.55,.72,.78,cloth||'#6b4a2f',null,.8); box(u-.06,u+.06,v-.06,v+.06,0,.72,'#333');
    for(const [du,dv] of [[-.9,0],[.9,0]]) box(u+du-.2,u+du+.2,v+dv-.2,v+dv+.2,0,.46,'#4a3a2c'); };
  const g=S.k;
  if(g==='conv'){ S.cl=[-3,D-2.1]; S.sv=[-3,D-4.5];
    box(-hw+.3,-.8,D-3.6,D-2.9,0,1.05,'#8a6a4a',null,true); box(-hw+.3,-.8,D-3.65,D-2.85,1.05,1.1,'#e8e8e8'); box(-2.7,-2.1,D-3.45,D-3.05,1.1,1.42,'#222');
    box(-hw+.4,-1,D-.62,D-.32,1.1,2.4,'#3a3a3a'); for(let r=0;r<4;r++) box(-hw+.45,-1.05,D-.7,D-.62,1.2+r*.3,1.4+r*.3,pick(PRODC),'neon');
    for(const u of [1.3,3.7]){ box(u,u+.7,2.2,D-4.6,0,1.7,'#d8d2c8',null,true); for(let r=0;r<3;r++) box(u-.06,u+.76,2.25,D-4.65,.25+r*.5,.55+r*.5,pick(PRODC)); }
    box(.6,hw-.45,D-1.05,D-.35,0,2.35,'#cfe8f0','neon',true); for(let u=.9;u<hw-.6;u+=1.3) box(u,u+.06,D-1.1,D-1.04,.1,2.25,'#7d8a90');
  } else if(['coffee','burger','shawarma','pizza','peameal'].includes(g)){ S.cl=[-1.2,D-2.2]; S.sv=[-1.2,D-4.6];
    box(-hw+.3,hw-2.6,D-3.8,D-3.1,0,1.05,K.trim,null,true); box(-hw+.3,hw-2.6,D-3.85,D-3.05,1.05,1.1,'#e8e8e8');
    box(-hw+.4,hw-2.8,D-1.1,D-.35,0,1,'#777'); box(-hw+.8,-hw+1.6,D-1,D-.5,1,1.6,'#b0b0b0');
    box(-hw+1,hw-3.2,D-.45,D-.36,2.1,3.3,K.sign[0],'neon'); for(let k=0;k<4;k++) box(-hw+1.3+k*1.7,-hw+2.6+k*1.7,D-.5,D-.44,2.4,3.0,pick(['#ffe8b0','#ffd27a','#fff3d6']),'neon');
    table(-3.2,2.4); table(1.6,2.4);
  } else if(['dumpling','souvlaki','trattoria'].includes(g)){ S.cl=[0,D-1.6]; S.sv=[0,D-4.2];
    box(-hw+.3,hw-.3,D-3,D-2.4,0,1.1,'#6b4a2f',null,true); box(-hw+.3,hw-.3,D-3.05,D-2.35,1.1,1.16,'#e8e8e8');
    box(-hw+.5,hw-.5,D-.9,D-.35,0,1,'#999'); box(-hw+1,hw-1,D-.42,D-.36,1.5,2.6,K.trim,'neon');
    const cloth=g==='trattoria'?'#c8102e':g==='souvlaki'?'#0d5eaf':'#f4f1ea';
    for(const u of [-3.4,1.2]) for(const v of [2.1,4.6]) table(u,v,cloth);
  } else if(g==='bar'){ S.cl=[hw-1.1,D/2]; S.sv=[hw-3.3,D/2];
    box(hw-2.45,hw-1.85,1.6,D-1.2,0,1.1,'#4a2c1c',null,true); box(hw-2.55,hw-1.75,1.55,D-1.15,1.1,1.18,'#2a1a10');
    box(hw-.65,hw-.35,2,D-1.4,1,2.7,'#2a1a10'); for(let r=0;r<3;r++) for(let v=2.2;v<D-1.6;v+=.45) box(hw-.62,hw-.42,v,v+.22,1.15+r*.5,1.5+r*.5,pick(['#3fae5a','#c27b2c','#7fb6ff','#e0e0e0','#c8102e']),'neon');
    for(let v=2.2;v<D-1.4;v+=1.5) box(hw-3.25,hw-2.85,v,v+.4,0,.78,'#222');
    table(-3.4,2.6,'#3b2a22'); table(-3.4,6.4,'#3b2a22'); box(-hw+.4,-hw+.45,3,7,2.2,2.8,'#ffb347','neon');
  } else if(g==='club'){ S.cl=[-hw+1,D/2]; S.sv=[-hw+3.3,D/2];
    for(let u=-2.5;u<3;u+=1.25) for(let v=2;v<D-3;v+=1.25) box(u,u+1.2,v,v+1.2,.03,.07,pick(['#ff2d75','#33e1ff','#c56bff','#ffe14d']),'neon');
    box(-1.6,1.6,D-2.1,D-1.3,0,1.2,'#111',null,true); box(-1.6,1.6,D-2.15,D-2.1,.3,.5,'#33e1ff','neon');
    box(-hw+1.8,-hw+2.4,2,D-2,0,1.1,'#15151a',null,true); box(-hw+1.75,-hw+2.45,2,D-2,1.1,1.15,'#ff2d75','neon');
    for(const s of [-1,1]) box(s*(hw-1.5)-.5,s*(hw-1.5)+.5,D-1.5,D-.5,0,2.4,'#0c0c0e',null,true);
    box(-hw+.4,hw-.4,D-.4,D-.36,3.4,3.6,'#c56bff','neon');
  } else if(g==='gun'){ S.cl=[-1.2,D-2.2]; S.sv=[-1.2,D-4.6];
    box(-hw+.3,hw-2.6,D-3.8,D-3.1,0,.95,'#3a2f28',null,1.05); box(-hw+.3,hw-2.6,D-3.85,D-3.05,.95,1.05,'#9fc4d6');
    box(-hw+.4,hw-.4,D-.52,D-.35,.9,3.1,'#3a2f28'); for(let r=0;r<3;r++) for(let u=-hw+.8;u<hw-1.5;u+=1.6) box(u,u+1.25,D-.62,D-.52,1.3+r*.6,1.42+r*.6,'#141414');
    box(hw-.45,hw-.36,3,4.4,1.4,2.8,'#f4f1ea'); box(hw-.47,hw-.44,3.45,3.95,1.85,2.35,'#c8102e','neon');
  } else if(g==='garage'){ S.bay=[0,7.2];
    for(const s of [-1,1]) box(s*3.1-.15,s*3.1+.15,6.6,6.9,0,3.6,'#ffc23d',null,true);
    box(-3.25,3.25,6.55,6.95,3.5,3.7,'#ffc23d'); box(-hw+.4,-hw+1.2,2,6,0,1.1,'#c8102e',null,true); box(hw-1.2,hw-.4,9,12.5,0,1.4,'#c8102e',null,true);
    for(let k=0;k<3;k++) box(hw-1.4,hw-.5,2+k*.9,2.8+k*.9,0,.9,'#1b1b1b'); box(-hw+.5,hw-.5,D-.45,D-.36,4.2,4.5,'#ffffff','neon');
    for(const u of [-4,0,4]) box(u-.3,u+.3,2,D-2,H-.3,H-.25,'#fff6dd','neon');
  }
  // people: the clerk (or bartender), a bouncer at clubs
  if(S.cl){ const p=makePerson(K.shirt,'#2b3440',pick(SKINS),{wear:'tee',apron:g==='bar'||g==='club'?null:'#22262d',legs:'long'}); p.staff=true; const w=toW(S,S.cl[0],S.cl[1]); p.g.position.set(w[0],0,w[1]); p.g.rotation.y=S.h; p.g.visible=false; scene.add(p.g); S.clerk=p; personCol(p,w); }
  if(g==='club'){ const b=makePerson('#0d0d0d','#141414',pick(SKINS),{male:true,wear:'suit',shades:true,bulk:1.14,hair:['#101010','bald']}), w=toW(S,dw+.9,-.9); b.g.position.set(w[0],0,w[1]); b.g.rotation.y=S.h; b.g.scale.setScalar(1.12); b.g.visible=false; scene.add(b.g); S.bouncer=b; personCol(b,w);
    const A=toW(S,-dw,0), B=toW(S,dw,T); S.gate=addCollider(Math.min(A[0],B[0]),Math.max(A[0],B[0]),Math.min(A[1],B[1]),Math.max(A[1],B[1]),H);
    facadeSign(...toW(S,-hw+.2,-.02),3.6,.3,S.f,K.trim); }
  if(g==='bar'||g==='club'){ S.crowd=[]; const n=g==='club'?6:3; for(let k=0;k<n;k++){ const p=makePerson(pick(SHIRTS),pick(PANTS),pick(SKINS)); const w=g==='club'?toW(S,-dw-1.2-k*.9,-1.6-(k%2)*.3):toW(S,dw+1.5+k*1.1,-1.4); p.g.position.set(w[0],0,w[1]); p.g.rotation.y=g==='club'?S.h+Math.PI/2:S.h+rnd(-1,1); p.g.visible=false; scene.add(p.g); p.ph=Math.random()*6; S.crowd.push(p); personCol(p,w); } }
  if(g==='club'){ S.dancers=[]; for(let k=0;k<8;k++){ const p=makePerson(pick(SHIRTS),pick(PANTS),pick(SKINS)); const w=toW(S,rnd(-2.3,3.4),rnd(2.3,D-3.5)); p.g.position.set(w[0],0,w[1]); p.g.rotation.y=rnd(0,TAU); p.g.visible=false; scene.add(p.g); p.ph=Math.random()*6; S.dancers.push(p); personCol(p,w); } }
  S.rob=null; S.cd=0; S.robbable=!!K.rob;
}
SHOPS.forEach((S,k)=>buildShop(S,k));
for(const S of SHOPS){ if(!S.clerk) continue; if(S.k==='bar') S.clerk.g.rotation.y=Math.atan2(-S.a[0],-S.a[1]); if(S.k==='club') S.clerk.g.rotation.y=Math.atan2(S.a[0],S.a[1]); }
const GLASST=new THREE.MeshPhongMaterial({color:'#0e1418',transparent:true,opacity:.8,shininess:110,specular:0x9fb4c0,side:THREE.DoubleSide,depthWrite:false});

// ================= shop logic: counters, robberies, club doors, the garage =================
let shopIn=null, robCur=null;
const GAR={cur:null,t:0,done:false};
const clubOpen=()=>CLOCK.h>=21||CLOCK.h<4;
function inShop(S,x,z,m){ m=m||0; const [u,v]=toL(S,x,z); return u>-S.W/2-m&&u<S.W/2+m&&v>-m&&v<S.D; }
const atCounter=S=>{ if(!S.sv) return false; const w=toW(S,S.sv[0],S.sv[1]); return hyp(w[0]-P.x,w[1]-P.z)<1.9; };
const nearDoor=S=>{ const [u,v]=toL(S,P.x,P.z); return Math.abs(u)<2.6&&v>-3.6&&v<.4; };
const clerkPos=S=>toW(S,S.cl[0],S.cl[1]);
const effText=f=>[f.hp?'+'+f.hp+' health':'',f.armor?'+armour':''].filter(Boolean).join(' · ');
function alarmSfx(on,x,z){ if(window.HSAudio&&HSAudio.alarm) try{ HSAudio.alarm(on,{x,z}); }catch(e){} }
function shopCam(S){ const c=clerkPos(S), s=toW(S,S.sv[0]+1.6,S.sv[1]-1.9); return ()=>{ camera.position.set(s[0],2.15,s[1]); camera.lookAt(c[0],1.35,c[1]); if(Math.abs(camera.fov-55)>.05){ camera.fov=55; camera.updateProjectionMatrix(); } }; }
function buyFood(f){
  if(f.lotto){ const r=Math.random(), win=r<.0001?10000:r<.003?250:r<.04?20:r<.2?5:0; /* pays back about $3.30 of every $5 */ if(win){ P.cash+=win; $('menuS').textContent=`Winner! +$${win}`; chime(); if(win>=500) toast(`Scratch ticket: $${win.toLocaleString('en-CA')}!`,'gold'); } else $('menuS').textContent='Not a winner. Try again?'; return; }
  eat(f); $('menuS').textContent=f.name+(effText(f)?': '+effText(f):'')+(f.buff&&f.buff.kind==='drunk'?' · the room tilts':'');
}
function shopMenu(S){ const K=KINDS[S.k];
  if(S.robbedT!==undefined&&time-S.robbedT<240){ say(S.k==='bar'?'Bartender':'Clerk',pick(['Get out! I already called the cops!',"You again? No. Out.","I'm not serving you. Leave."])); return; }
  if(S.k==='gun'){ gunMenu(S); return; }
  openMenu({title:S.nm,sub:K.label+(S.k==='club'?' · prices are the real crime':''),cam:shopCam(S),build:()=>SMENU[S.k].map(id=>{ const f=FOOD[id];
    return {label:f.name,sub:f.d||effText(f),right:money(f.p),fn:()=>{ if(pay(f.p)) buyFood(f); }}; })});
}
function gunMenu(S){
  openMenu({title:S.nm,sub:'Licensed dealer. The background check is a guy named Gord.',cam:shopCam(S),build:()=>{ const L=[{head:true,label:'Weapons'}];
    for(const [k,price,ap] of GUNSHOP){ const w=WEAPONS[k], mel=melee(k);
      if(!P.owned[k]) L.push({label:w.name,sub:mel?'Melee · long reach, drops people in one hit':`Comes with ${w.give} ${w.unit||'rounds'}`,right:money(price),fn:()=>{ if(!pay(price)) return; P.owned[k]=true; if(!mel) P.ammo[k]=(P.ammo[k]||0)+w.give; setWeapon(k); $('menuS').textContent='Bought: '+w.name+'. Hold '+KEYL[inputMode].wheel+' for the weapon wheel.'; }});
      else if(mel) L.push({label:w.name,sub:'Already yours',right:'✓',dis:true,why:'You already have one.'}); // nothing to reload
      else L.push({label:w.name+' ammo',sub:`+${w.give} · you have ${P.ammo[k]}`,right:money(ap),fn:()=>{ if(pay(ap)){ P.ammo[k]+=w.give; $('menuS').textContent=`+${w.give} ${w.name} ammo`; } }}); }
    L.push({head:true,label:'Protection'});
    L.push({label:'Body armour',sub:P.armor>=100?'Your vest is full':`Soaks up most hits · you have ${Math.round(P.armor)}%`,right:money(1000),dis:P.armor>=100,why:'Your vest is already full.',fn:()=>{ if(pay(1000)){ P.armor=100; $('menuS').textContent='Vest on. Armour: 100%'; } }});
    return L; }});
}
function startRob(S){
  const K=KINDS[S.k]; robCur={S,t:0,k:0,idle:0,called:false,amt:Math.round(rnd(K.rob[0],K.rob[1])/10)*10};
  S.cd=300; S.robbedT=time; const c=clerkPos(S); scare(c[0],c[1],20);
  say(S.k==='bar'?'Bartender':'Clerk',pick(['Whoa, whoa! Okay! Take it!','Please, I just work here!',"It's yours, it's all yours, don't shoot!",'Okay okay okay. The till. Right.']),2.6);
  if(!P.robTip){ P.robTip=true; toast('Keep your gun on them while they empty the till','gold'); }
}
function endRob(){ const R=robCur; if(!R) return; robCur=null; $('robb').hidden=true; const S=R.S, cash=Math.round(R.amt*R.k/10)*10;
  if(cash>0){ const w=toW(S,S.sv[0],S.sv[1]+.8); addCash(w[0],w[1],cash,false); say(S.k==='bar'?'Bartender':'Clerk',R.k>=1?"That's everything! Just go!":"That's all you get!",2.2); }
  if(!R.called){ R.called=true; const c=clerkPos(S); crime(2,'Armed robbery',1,c[0],c[1]); alarmSfx(true,c[0],c[1]); setTimeout(()=>alarmSfx(false),25000); } }
function robberyTick(dt){
  const S=shopIn;
  if(!robCur&&S&&S.robbable&&S.cd<=0&&S.clerk&&!melee(P.weapon)&&P.aiming&&state==='play'){ const c=clerkPos(S), d=hyp(c[0]-P.x,c[1]-P.z);
    if(d<10&&Math.abs(angDiff(P.h,Math.atan2(c[0]-P.x,c[1]-P.z)))<.4) startRob(S); }
  const R=robCur; if(!R) return;
  const inside=shopIn===R.S, c=clerkPos(R.S), aimAt=inside&&P.aiming&&Math.abs(angDiff(P.h,Math.atan2(c[0]-P.x,c[1]-P.z)))<.6;
  R.t+=dt; if(aimAt){ R.idle=0; R.k=Math.min(1,R.k+dt/7); } else R.idle+=dt;
  if(!R.called&&R.t>2.5){ R.called=true; addStars(2,'Silent alarm: armed robbery'); alarmSfx(true,c[0],c[1]); setTimeout(()=>alarmSfx(false),25000); }
  $('robb').hidden=false; $('robbb').style.width=(R.k*100)+'%'; $('robt').textContent=aimAt?'The clerk is emptying the till… $'+Math.round(R.amt*R.k):'Keep your gun on the clerk';
  if(R.k>=1||R.idle>3||!inside||P.lock>0) endRob();
}
function animClerk(S,dt){ const p=S.clerk, robbed=(robCur&&robCur.S===S)||(S.robbedT!==undefined&&time-S.robbedT<40);
  p.ph=(p.ph||0)+dt*(robbed?14:1.5);
  if(robbed){ p.AL.rotation.x=-2.9+Math.sin(p.ph)*.08; p.AR.rotation.x=-2.9-Math.sin(p.ph)*.08; p.g.position.y=0; }
  else { p.AL.rotation.x=Math.sin(p.ph)*.06; p.AR.rotation.x=-Math.sin(p.ph)*.06; } }
// ---- the garage: drive in and stop; pay for paint, power, armour. A new look while wanted makes you harder to spot ----
const PAINTS=[['Streetcar Red','#c8102e'],['Midnight Blue','#1f3a6b'],['Matte Black','#141414'],['Arctic White','#f2f2f2'],['Cab Yellow','#f2c230'],['Ravine Green','#2f7d3a'],['Hot Pink','#ff3d8b'],['Gunmetal','#4a4f57'],['Burnt Orange','#d1621f'],['Lake Teal','#1f8a8a']];
const NEONS=[['Pink','#ff2d75'],['Cyan','#33e1ff'],['Purple','#c56bff'],['Gold','#ffc23d'],['Green','#7dff6a']];
const NEONM={}, NEONG=new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2);
function lookSig(v){ return v?v.type+'|'+v.m.body.color.getHexString()+'|'+(v.neon||'')+'|'+(v.tint?1:0):'foot'; }
function disguised(){ return !!WA.disg&&!!P.car&&lookSig(P.car)!==WA.look; }
function setNeon(v,c){ v.neon=c||null; if(!v.m.neonM){ const m=new THREE.Mesh(NEONG,NOMAT); m.scale.set(v.s.w+1.2,1,v.s.L+.8); m.position.y=.04; v.mesh.add(m); v.m.neonM=m; }
  v.m.neonM.visible=!!c; if(c) v.m.neonM.material=NEONM[c]||(NEONM[c]=new THREE.MeshBasicMaterial({color:c,transparent:true,opacity:.55,blending:THREE.AdditiveBlending,depthWrite:false})); }
function setTint(v,on){ v.tint=on; if(v.m.cabM) for(const f of WINF) if(v.win[f]) v.m.cabM[f]=on?GLASST:GLASSW; }
function garageAt(v){ for(const S of SHOPS){ if(S.k!=='garage') continue; const [u,w]=toL(S,v.pos.x,v.pos.z); if(Math.abs(u)<S.W/2-1.2&&w>1.5&&w<S.D-.8) return S; } return null; }
function newLook(){ if(WA.stars<=0) return;
  if(WA.seen){ toast("They watched you drive in. Paint won't fool them.",'red'); return; }
  const b=WA.stars; if(WA.stars>1) WA.stars--; WA.disg=true; WA.evade=Math.max(WA.evade,2.5);
  toast(`New look: the cops are hunting a different car${WA.stars<b?' (−1 ★)':''}`,'green'); }
function customsMenu(S,v){
  v.vx=v.vz=0; let ca=v.h+2.4; const before=lookSig(v), m=v.mods||(v.mods={eng:0,arm:0}); const bk=v.s.bike;
  openMenu({title:S.nm,sub:(v.s.nm?'Your '+v.s.nm:bk?'Your bike':'Your ride')+': paint, power, protection',onClose:()=>{ if(lookSig(v)!==before) newLook(); GAR.done=true; },
    cam:(dt)=>{ ca+=dt*.35; const r=bk?4.4:6.2; camera.position.set(v.pos.x+Math.sin(ca)*r,2.4,v.pos.z+Math.cos(ca)*r); camera.lookAt(v.pos.x,.9,v.pos.z); if(Math.abs(camera.fov-50)>.05){ camera.fov=50; camera.updateProjectionMatrix(); } },
    build:()=>{ const L=[], dmg=v.hp<v.s.hp||v.flats>0||v.win.some((w,i)=>!w&&WINF.includes(i)&&!(i===5&&v.s.cargo)&&!bk);
      L.push({head:true,label:'Repair'});
      L.push({label:v.wrecked?'Rebuild the engine':'Fix it up',sub:dmg||v.wrecked?'Bodywork, glass and tires':'Nothing to fix',right:dmg||v.wrecked?money(v.wrecked?900:300):'',dis:!(dmg||v.wrecked),why:'It runs fine.',fn:()=>{ if(pay(v.wrecked?900:300)){ const c=v.m.color; repair(v); v.m.body.color.set(c); setTint(v,!!v.tint); $('menuS').textContent='Good as new.'; } }});
      L.push({head:true,label:'Respray · $400'});
      for(const [nm,c] of PAINTS){ const cur=v.m.color.toLowerCase()===c; L.push({label:nm,sub:cur?'Current colour':'',right:cur?'✓':money(400),dis:cur,why:"It's already that colour.",fn:()=>{ if(pay(400)){ v.m.color=c; v.m.body.color.set(c); $('menuS').textContent='Fresh paint: '+nm; } }}); }
      L.push({head:true,label:'Engine'});
      [[1,2000],[2,4500],[3,8000]].forEach(([k,pr])=>L.push({label:'Stage '+k+' tune',sub:'+'+k*10+'% top speed and acceleration',right:m.eng>=k?'✓':money(pr),dis:m.eng>=k||m.eng<k-1,why:m.eng>=k?'Already installed.':'Install stage '+(k-1)+' first.',fn:()=>{ if(pay(pr)){ m.eng=k; v.tune=1+.1*k; $('menuS').textContent='Stage '+k+' installed. Feel that?'; } }}));
      L.push({head:true,label:'Armour'});
      [[1,1500],[2,3000],[3,5000]].forEach(([k,pr])=>L.push({label:'Armour plating '+k,sub:'Takes '+k*20+'% less damage',right:m.arm>=k?'✓':money(pr),dis:m.arm>=k||m.arm<k-1,why:m.arm>=k?'Already installed.':'Install level '+(k-1)+' first.',fn:()=>{ if(pay(pr)){ m.arm=k; v.armK=1-.2*k; $('menuS').textContent='Armour plating '+k+' bolted on.'; } }}));
      L.push({head:true,label:'Extras'});
      L.push({label:'Bulletproof tires',sub:'Cops can shoot them all day',right:v.bt?'✓':money(3000),dis:!!v.bt,why:'Already fitted.',fn:()=>{ if(pay(3000)){ v.bt=true; $('menuS').textContent='Run-flats fitted.'; } }});
      if(!bk) L.push({label:v.tint?'Remove window tint':'Window tint',sub:'Harder to see who is driving',right:money(v.tint?100:500),fn:()=>{ if(pay(v.tint?100:500)){ setTint(v,!v.tint); } }});
      L.push({label:'No underglow',sub:v.neon?'Take the neon off':'',right:v.neon?money(50):'✓',dis:!v.neon,why:'There is no neon to remove.',fn:()=>{ if(pay(50)) setNeon(v,null); }});
      for(const [nm,c] of NEONS) L.push({label:nm+' underglow',sub:'Neon under the car (best at night)',right:v.neon===c?'✓':money(1200),dis:v.neon===c,why:'Already that colour.',fn:()=>{ if(pay(1200)) setNeon(v,c); }});
      return L; }});
}
function garageTick(dt){
  const v=P.car; if(!v||v.s.custom||state!=='play'||CUT.on){ return; }
  const S=garageAt(v); if(!S){ GAR.cur=null; GAR.t=0; GAR.done=false; return; }
  if(GAR.cur!==S){ GAR.cur=S; GAR.t=0; GAR.done=false; }
  if(GAR.done) return;
  if(hyp(v.vx,v.vz)<1.2){ GAR.t+=dt; if(GAR.t>.6){ GAR.done=true; if(WA.stars>0&&WA.seen){ toast("The cops are watching. The garage won't open. Lose them first.",'red'); return; } customsMenu(S,v); } } else GAR.t=0;
}
// ---- icons on the minimap (and the big map) ----
const ICONS={conv:['#3fae5a','24'],coffee:['#8d5a3b','C'],burger:['#e8b23a','F'],shawarma:['#e8b23a','F'],pizza:['#e8b23a','F'],peameal:['#e8b23a','F'],
  dumpling:['#e85d75','R'],souvlaki:['#e85d75','R'],trattoria:['#e85d75','R'],bar:['#c27b2c','B'],club:['#c56bff','♪'],gun:['#e0453a','G'],garage:['#3b82f6','P'],
  laundry:['#18a999','L'],carwash:['#18a999','W'],print:['#18a999','P'],bank:['#1f4e8c','$'],jewel:['#c9a227','◆'],boxoff:['#1f4e8c','T'],home:['#2ec4b6','⌂'],hgar:['#2ec4b6','G']};
function mapIcon(ctx,x,z,col,txt,px,rot,k){ ctx.save(); ctx.translate(x,z); if(rot) ctx.rotate(rot); ctx.scale(1/k,1/k);
  ctx.beginPath(); ctx.arc(0,0,px,0,TAU); ctx.fillStyle=col; ctx.fill(); ctx.lineWidth=1.6; ctx.strokeStyle='#15161a'; ctx.stroke();
  ctx.fillStyle='#fff'; ctx.font=`800 ${txt.length>1?px*.9:px*1.15}px Archivo,sans-serif`; ctx.textAlign='center'; ctx.textBaseline='middle'; ctx.fillText(txt,0,.5); ctx.restore(); }
mod({
  update(dt){
    shopIn=null;
    if(P.mode==='foot'&&!P.zone) for(const S of SHOPS) if(Math.abs(S.x-P.x)<12&&Math.abs(S.z-P.z)<12&&inShop(S,P.x,P.z)){ shopIn=S; break; }
    const pp=playerPos(), open=clubOpen();
    for(const S of SHOPS){ if(S.cd>0) S.cd-=dt; const d=hyp(S.x-pp.x,S.z-pp.z), near=d<80;
      if(S.clerk){ S.clerk.g.visible=near; if(near) animClerk(S,dt); }
      if(S.bouncer) S.bouncer.g.visible=near;
      if(S.crowd){ const show=near&&(S.k==='club'?open:NIGHT>.45); for(const p of S.crowd){ p.g.visible=show; if(show){ p.ph+=dt*2; p.AR.rotation.x=-.5+Math.sin(p.ph*.6)*.25; p.AL.rotation.x=Math.sin(p.ph*.4)*.1; } } }
      if(S.dancers){ const show=near&&open; for(const p of S.dancers){ p.g.visible=show; if(show){ p.ph+=dt*7.5; p.g.position.y=Math.abs(Math.sin(p.ph))*.16; p.AL.rotation.x=-2.5+Math.sin(p.ph)*.5; p.AR.rotation.x=-2.5-Math.sin(p.ph)*.5; p.g.rotation.y+=dt*.5; } } }
      for(const p of S.people||(S.people=[S.clerk,S.bouncer].concat(S.crowd||[],S.dancers||[]).filter(q=>q&&q.col))) p.col.h=p.g.visible?1.9:0;
      if(S.gate){ const inside=inShop(S,P.x,P.z); S.gate.h=(S.paid&&(open||S.mine))||inside?0:S.H; if(S.paid&&d>70) S.paid=false; }
    }
    robberyTick(dt); garageTick(dt);
    const n=NIGHT; MAT.inner.emissive.setRGB(.07+.24*n,.065+.22*n,.06+.19*n); MAT.signs.emissive.setRGB(.15+.85*n,.15+.85*n,.15+.85*n); MAT.sglass.emissive.setRGB(.3*n,.27*n,.2*n);
  },
  use(){
    if(P.mode==='car'&&P.car&&!P.car.s.custom){ const S=garageAt(P.car); if(S&&hyp(P.car.vx,P.car.vz)<1.5){ if(WA.stars>0&&WA.seen){ toast("The cops are watching. Lose them first.",'red'); return true; } customsMenu(S,P.car); return true; } return false; }
    if(P.mode!=='foot'||P.zone) return false;
    for(const S of SHOPS) if(S.gate&&nearDoor(S)&&!inShop(S,P.x,P.z)&&hyp(S.fx-P.x,S.fz-P.z)<5){
      if(!clubOpen()&&!S.mine){ say('Bouncer',`We open at 9. Come back tonight.`); return true; }
      if(WA.stars>0){ say('Bouncer','Not with that heat on you, bud.'); return true; }
      if(S.paid) return false;
      if(P.cash<KINDS.club.cover){ say('Bouncer',`$${KINDS.club.cover} cover. You don't have it.`); return true; }
      P.cash-=KINDS.club.cover; S.paid=true; say('Bouncer',pick(['Go on in.','Enjoy your night.','Have fun. Behave.'])); chime(); return true; }
    const S=shopIn; if(S&&!robCur&&atCounter(S)){ shopMenu(S); return true; }
    return false;
  },
  hint(){
    if(P.mode==='car'&&P.car&&!P.car.s.custom){ const S=garageAt(P.car); return S?btnK('use')+' customize · '+S.nm:''; }
    if(P.mode!=='foot'||P.zone) return '';
    for(const S of SHOPS) if(S.gate&&nearDoor(S)&&!inShop(S,P.x,P.z)&&hyp(S.fx-P.x,S.fz-P.z)<5)
      return !clubOpen()&&!S.mine?`${S.nm} · opens at 9 PM`:WA.stars?'Bouncer: "Not with that heat on you."':S.paid?'Go on in':btnK('use')+` pay the $${KINDS.club.cover} cover · ${S.nm}`;
    const S=shopIn; if(!S||robCur) return '';
    if(atCounter(S)) return S.robbedT!==undefined&&time-S.robbedT<240?"They won't serve you. You just robbed this place.":btnK('use')+' '+(S.k==='gun'?'buy guns and armour':'order')+' · '+S.nm;
    if(S.robbable&&S.cd<=0&&!melee(P.weapon)) return 'Aim at the clerk to rob the till';
    return '';
  },
  camera(){ return shopIn&&P.mode==='foot'&&!P.fly?{tx:P.x,ty:1.6+pY(),tz:P.z,head:P.h,dist:3.8,ht:1.15}:null; },
  minimap(ctx,k){ const pp=playerPos(), rot=-(camA-Math.PI); for(const S of SHOPS){ if(Math.abs(S.x-pp.x)>150||Math.abs(S.z-pp.z)>150||S.hide&&S.hide()) continue; const I=ICONS[S.k]; mapIcon(ctx,S.fx,S.fz,I[0],I[1],7,rot,k); } },
  reset(){ if(robCur){ robCur=null; $('robb').hidden=true; } }
});

// ================= ambulances and fire trucks =================
// One of each roams. Knock someone down and an ambulance comes for them; blow up a car and a fire truck comes to put it out.
const EMS={calls:[],t:rnd(120,200)};
function emsUnit(role){ const v=newVehicle(role==='ems'?'ambulance':'firetruck',role==='ems'?'#f4f4f4':'#c8102e',role); const pp=playerPos();
  if(!placeOnRoad(v,pp.x,pp.z,100,280)&&!placeOnRoad(v,0,0,0,9999)){ removeVehicle(v); return null; }
  dressDriver(v,role==='ems'?'#2f6db5':'#1d1d1d',pick(SKINS),role==='fire'?'#f2c230':null); return v; }
emsUnit('ems'); emsUnit('fire');
function onPedDown(p){ if(state!=='play') return; const pp=playerPos(); if(hyp(p.x-pp.x,p.z-pp.z)>150||Math.random()>.4) return;
  if(EMS.calls.some(c=>c.kind==='med'&&hyp(c.x-p.x,c.z-p.z)<25)) return; p.timer=60; EMS.calls.push({kind:'med',x:p.x,z:p.z,p,t:0}); }
function onExplode(v){ if(state!=='play') return; const pp=playerPos(); if(hyp(v.pos.x-pp.x,v.pos.z-pp.z)>200) return; EMS.calls.push({kind:'fire',x:v.pos.x,z:v.pos.z,v,t:0}); }
function aiGoto(v,dt){
  const p=v.pos, tp=v.goal, d=hyp(tp.x-p.x,tp.z-p.z); let tx,tz;
  if(d<36){ tx=tp.x; tz=tp.z; v.wp=null; } else { if(!v.wp||hyp(v.wp.x-p.x,v.wp.z-p.z)<9) v.wp=nextWp(p.x,p.z,tp); tx=v.wp.x; tz=v.wp.z; }
  const fx=Math.sin(v.h), fz=Math.cos(v.h), vf=v.vx*fx+v.vz*fz, diff=angDiff(v.h,Math.atan2(tx-p.x,tz-p.z));
  let want=d<12?0:Math.min(v.fast||(v.siren?24:14),(d-9)*1.1); if(Math.abs(diff)>.7) want*=.45;
  if(v.ignore>0) v.ignore-=dt; else if(want>0&&blocked(v,fx,fz)){ want=0; v.wait+=dt; if(v.wait>2){ v.ignore=1.5; v.wait=0; } }
  const st=clamp(diff*3,-1,1);
  if(v.rev>0){ v.rev-=dt; return [-1,-st]; }
  if(Math.abs(vf)<2&&want>5){ v.stuck+=dt; if(v.stuck>1.5){ v.stuck=0; v.rev=1.1; } } else v.stuck=0;
  return [want===0?(vf>.3?-1:0):vf<want?.9:vf>want+3?-1:-.2, st];
}
const drops=[], DROPG=new THREE.SphereGeometry(.12,5,4), DROPM=new THREE.MeshBasicMaterial({color:'#dff3ff',transparent:true,opacity:.75});
function spray(ax,ay,az,bx,bz){ let d=drops.find(q=>!q.live); if(!d){ if(drops.length>70) return; d={m:new THREE.Mesh(DROPG,DROPM),live:false}; scene.add(d.m); drops.push(d); }
  const t=.75, dx=bx-ax+rnd(-1,1), dz=bz-az+rnd(-1,1); d.live=true; d.t=0; d.m.visible=true; d.m.position.set(ax,ay,az); d.vx=dx/t; d.vz=dz/t; d.vy=(1-ay)/t+GRAV*t/2; }
function emsDone(u){ u.busy=null; u.siren=false; u.arr=0; if(u.driver&&!u.isPlayer) snapRoad(u); }
mod({
  update(dt){
    for(const d of drops){ if(!d.live) continue; d.t+=dt; d.vy-=GRAV*dt; d.m.position.x+=d.vx*dt; d.m.position.y+=d.vy*dt; d.m.position.z+=d.vz*dt; if(d.m.position.y<0||d.t>1.2){ d.live=false; d.m.visible=false; } }
    const units=vehicles.filter(v=>(v.role==='ems'||v.role==='fire')&&!v.removed);
    EMS.calls=EMS.calls.filter(c=>{ c.t+=dt; if(c.t>150) { if(c.unit) emsDone(c.unit); return false; } return !c.done; });
    for(const c of EMS.calls){
      const role=c.kind==='med'?'ems':'fire'; let u=c.unit;
      if(u&&(u.removed||u.isPlayer||!u.driver||u.wrecked)){ c.unit=u=null; }
      if(!u){ let best=null,bd=380; for(const v of units){ if(v.role!==role||v.busy||v.isPlayer||!v.driver||v.wrecked) continue; const d=hyp(v.pos.x-c.x,v.pos.z-c.z); if(d<bd){ bd=d; best=v; } }
        if(!best&&units.filter(v=>v.role===role).length<2&&c.t>2){ best=emsUnit(role); }
        if(best){ c.unit=u=best; best.busy=c; best.ai='goto'; best.goal={x:c.x,z:c.z}; best.siren=true; best.wp=null; best.arr=0; } continue; }
      const d=hyp(u.pos.x-c.x,u.pos.z-c.z);
      if(d<16&&hyp(u.vx,u.vz)<1.5){ u.arr+=dt;
        if(c.kind==='med'){ if(u.arr>3&&c.p&&c.p.state==='down'){ const p=c.p; p.state='flee'; p.timer=6; p.vx=rnd(-1.5,1.5); p.vz=rnd(-1.5,1.5); p.y=0; p.g.rotation.set(0,p.h,0);
            const pp=playerPos(); if(hyp(p.x-pp.x,p.z-pp.z)<60) toast('Paramedics got them back on their feet',''); }
          if(u.arr>7){ c.done=true; emsDone(u); } }
        else { const w=c.v; if(u.arr<9&&w&&!w.removed){ const o=carToWorld(u,0,u.s.L*.2); if(Math.random()<dt*24) spray(o.x,3.2,o.z,w.pos.x,w.pos.z); }
          if(u.arr>9){ if(w) w.out=true; c.done=true; emsDone(u); } } }
    }
    // now and then one of them rushes off somewhere, lights on, just because it's a big city
    EMS.t-=dt; if(EMS.t<=0){ EMS.t=rnd(150,260); const u=pick(units.filter(v=>!v.busy&&v.driver&&!v.isPlayer)||[]); if(u){ const c={kind:u.role==='ems'?'med':'fire',x:rnd(-5,6)*CELL,z:rnd(-5,2)*CELL,t:0,fake:true}; const n=nextWp(c.x,c.z,c); c.x=n.x; c.z=n.z; c.unit=u; u.busy=c; u.ai='goto'; u.goal={x:c.x,z:c.z}; u.siren=true; u.wp=null; u.arr=0; EMS.calls.push(c); } }
    for(const c of EMS.calls) if(c.fake&&c.unit&&hyp(c.unit.pos.x-c.x,c.unit.pos.z-c.z)<18){ c.done=true; emsDone(c.unit); }
  },
  minimap(ctx,k){ for(const v of vehicles) if((v.role==='ems'||v.role==='fire')&&v.siren&&!v.isPlayer){ ctx.beginPath(); ctx.arc(v.pos.x,v.pos.z,3.4/k,0,TAU); ctx.fillStyle=(time*6|0)%2?'#ff3b3b':'#ffffff'; ctx.fill(); } }
});

