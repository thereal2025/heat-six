// Heat Six · The new look, part 6: movement. The game itself still just swings arms and legs back and forth; every frame, right before the picture is
// drawn, this turns that into real steps (hips, knees, feet that stay put), breathing, two-handed aiming, recoil, boxing, stumbling and falling,
// cars that lean, squat and steer, and then puts everything back, so nothing in the game's rules ever notices. Off in Classic (GFX.anim).

// ================= better guns, modelled the way the old ones point: the barrel down -y, the sights on +z, the grip where the hand is =================
// The side you see in play (ejection port, bolt handle) is -x. Each gun is one shape with its colours and materials painted on its corners,
// made once and shared by every copy: in hands, on the floor and on the gun shop wall. Most parts are side outlines pushed out to a thickness,
// with their edges bevelled and worn a little lighter, the way real guns catch the light.
const GUNDIM={ // where the other hand goes, where the muzzle is (in the gun's own space), and how it's held
  pistol:{fg:[.0,.035,-.045],mz:-.235,up:.060,two:'pistol'}, revolver:{fg:[0,.035,-.045],mz:-.302,up:.068,two:'pistol'}, smg:{fg:[0,-.235,-.022],mz:-.412,up:.028,two:'long'}, shotgun:{fg:[0,-.36,-.004],mz:-.822,up:.055,two:'long'},
  rifle:{fg:[0,-.34,0],mz:-.80,up:.045,two:'long'}, lmg:{fg:[0,-.30,-.012],mz:-.92,up:.05,two:'long'}, dmr:{fg:[0,-.38,0],mz:-1.02,up:.045,two:'long'}, sniper:{fg:[0,-.36,-.004],mz:-1.14,up:.058,two:'long'}, launcher:{fg:[0,-.27,-.022],mz:-.562,up:.085,two:'long'}, rpg:{fg:[0,-.222,-.06],mz:-1.02,up:.14,two:'rpg'}, stick:{fg:[0,.17,-.20],mz:0,up:0,two:'stick'} };
const GUNS=[]; let GUNB=null;
function gunBuild(kind){ const b=shp(), M=MK.metal, BL=MK.black, CH=MK.chrome, WD=MK.wood, GL=MK.glass, LT=MK.light, GS=MK.gloss, LE=MK.leather;
  const st='#44474d', se='#777b83', dk='#2a2b2f', pf='#303135', pe='#4c4e54', hole='#060607', mt='#666b72', wd='#4e2a14', we='#7f4c2a', ol='#56623f', tn='#94805b', br='#c9a24a', rb='#151515';
  // a plain box (12 faces) centred at x,y,z: w across, h along the gun, d up
  const bx=(x,y,z,w,h,d,c,k)=>{ c=rgb(c); const X=[x-w/2,x+w/2], Y=[y-h/2,y+h/2], Z=[z-d/2,z+d/2];
    for(let ax=0;ax<3;ax++) for(let s=0;s<2;s++){ const n=[0,0,0]; n[ax]=s?1:-1; const o=[(ax+1)%3,(ax+2)%3], q=[]; for(const [u,v] of [[0,0],[1,0],[1,1],[0,1]]){ const p=[0,0,0]; p[ax]=s; p[o[0]]=u; p[o[1]]=v; q.push(sbV(b,X[p[0]],Y[p[1]],Z[p[2]],c,k,n[0],n[1],n[2])); }
      if(s) b.i.push(q[0],q[1],q[2],q[0],q[2],q[3]); else b.i.push(q[0],q[2],q[1],q[0],q[3],q[2]); } };
  // a side outline [[y,z],..] pushed out from x0 to x1, its edges bevelled by bev (o.ec: the bevel's colour, o.sm: corners gentler than this many degrees stay smooth, o.f: bend the points)
  const ext=(pts,x0,x1,c,k,bev,o)=>{ o=o||{}; const col=rgb(c), ec=rgb(o.ec||c), n=pts.length, sm=Math.cos((o.sm||28)*Math.PI/180), f=o.f; let A=0; bev=bev||0;
    for(let i=0;i<n;i++){ const p=pts[i], q=pts[(i+1)%n]; A+=p[0]*q[1]-q[0]*p[1]; } const sg=A>0?1:-1;
    const E=pts.map((p,i)=>{ const q=pts[(i+1)%n], dy=q[0]-p[0], dz=q[1]-p[1], l=Math.hypot(dy,dz)||1; return [dz/l*sg,-dy/l*sg]; }), SM=pts.map((p,i)=>{ const e=E[(i+n-1)%n]; return e[0]*E[i][0]+e[1]*E[i][1]>sm; });
    const IN=pts.map((p,i)=>{ if(!bev) return p; const e=E[(i+n-1)%n], g=E[i]; let my=e[0]+g[0], mz=e[1]+g[1]; const l=Math.hypot(my,mz)||1; my/=l; mz/=l; const d=bev/Math.max(.4,my*g[0]+mz*g[1]); return [p[0]-my*d,p[1]-mz*d]; });
    const P=(x,p,cl)=>{ let q=[x,p[0],p[1]]; if(f) q=f(q[0],q[1],q[2]); return sbV(b,q[0],q[1],q[2],cl,k); };
    const ring=(x,Q,cl)=>Q.map((p,i)=>{ const a=P(x,p,cl); return SM[i]?[a,a]:[a,P(x,p,cl)]; });
    const tri=(a,c2,e,nx,ny,nz)=>{ const Q=b.p, ax=Q[c2*3]-Q[a*3], ay=Q[c2*3+1]-Q[a*3+1], az=Q[c2*3+2]-Q[a*3+2], bx2=Q[e*3]-Q[a*3], by=Q[e*3+1]-Q[a*3+1], bz=Q[e*3+2]-Q[a*3+2]; if((ay*bz-az*by)*nx+(az*bx2-ax*bz)*ny+(ax*by-ay*bx2)*nz<0) b.i.push(a,e,c2); else b.i.push(a,c2,e); };
    const strip=(R0,R1,nx)=>{ for(let i=0;i<n;i++){ const j=(i+1)%n, a=R0[i][1], c2=R0[j][0], d=R1[j][0], e=R1[i][1]; tri(a,c2,d,nx,E[i][0],E[i][1]); tri(a,d,e,nx,E[i][0],E[i][1]); } };
    const face=(x,Q,s)=>{ const s0=b.p.length/3; for(const p of Q) P(x,p,col); for(const t of THREE.ShapeUtils.triangulateShape(Q.map(p=>new THREE.Vector2(p[0],p[1])),[])) tri(s0+t[0],s0+t[1],s0+t[2],s,0,0); };
    strip(ring(x0+bev,pts,col),ring(x1-bev,pts,col),0); if(bev){ strip(ring(x0,IN,ec),ring(x0+bev,pts,ec),-1); strip(ring(x1-bev,pts,ec),ring(x1,IN,ec),1); } face(x0,IN,-1); face(x1,IN,1); };
  const bar=(y0,y1,r,z,c,k,seg,x,r2)=>rod(b,[x||0,y0,z],[x||0,y1,z],r,c||dk,k===undefined?M:k,seg||12,r2);
  const lathe=(z,R,c,k,seg,o)=>loft(b,R.map(q=>Object.assign({z},q)),seg||16,Object.assign({col:c,kind:k===undefined?M:k},o||{}));
  const flute=(z0,N,dep,ph)=>(x,y,z,t,r)=>{ if(!r.fl) return [x,y,z]; const k=1-dep*r.fl*Math.pow(Math.max(0,Math.cos(N*(t-ph))),4); return [x*k,y,z0+(z-z0)*k]; };
  const both=f=>{ f(-1); f(1); };
  const guard=(yf,yb,zt,zb,w,c,k)=>ext([[yf,zt],[yf-.004,zb+.012],[yf+.002,zb],[yb,zb],[yb,zb+.006],[yf+.008,zb+.006],[yf+.003,zb+.012],[yf+.006,zt]],-w,w,c||pf,k===undefined?BL:k,.0015);
  const trig=(y,zt,c)=>ext([[y,zt],[y-.005,zt-.012],[y-.005,zt-.022],[y,zt-.026],[y+.004,zt-.025],[y+.002,zt-.014],[y+.006,zt]],-.003,.003,c||'#55595f',M,.001);
  const argrip=(c,k,e)=>ext([[.008,-.008],[.014,-.030],[.010,-.040],[.022,-.058],[.030,-.092],[.034,-.112],[.040,-.119],[.074,-.119],[.080,-.112],[.070,-.070],[.062,-.032],[.060,-.010],[.066,-.002],[.060,.002]],-.016,.016,c||pf,k===undefined?BL:k,.005,{ec:e||pe,sm:35});
  const rail=(y0,y1,z,c)=>{ const L=y0-y1, n=Math.floor(L/.011); bx(0,(y0+y1)/2,z+.0035,.0215,L,.0070,c||dk,BL); for(let i=0;i<n;i++) bx(0,y0-.0055-i*L/n,z+.0087,.0215,.0058,.0034,c||dk,BL); return z+.0104; };

  if(kind==='pistol'){ const sl='#3c3f44', fr='#2c2d31';
    // slide: bevelled nose, narrower on top, grip grooves front and back, the port with the barrel showing through, three-dot sights
    ext([[.046,.018],[.046,.055],[.041,.061],[-.204,.061],[-.218,.051],[-.218,.018]],-.0152,.0152,sl,BL,.0026,{ec:se,f:(x,y,z)=>[z>.048?x*(1-(z-.048)*7):x,y,z]});
    for(let k=0;k<7;k++) bx(0,.008+k*.0055,.039,.0314,.0022,.029,hole,BL); for(let k=0;k<4;k++) bx(0,-.150-k*.0055,.036,.0314,.0022,.024,hole,BL);
    bx(-.0085,-.032,.0575,.0125,.050,.0082,hole,BL); bx(-.0074,-.034,.0590,.0098,.042,.0062,'#a8865a',M);
    bar(-.214,-.232,.0072,.036,mt,M,12); bar(-.2321,-.2326,.0046,.036,hole,BL,10);
    ext([[-.195,.060],[-.195,.067],[-.203,.067],[-.207,.060]],-.0022,.0022,dk,BL,.0006); bx(0,-.1947,.0645,.0016,.0006,.0016,'#f4f1e2',LT);
    both(s=>{ bx(s*.0072,.034,.0650,.0064,.010,.0080,dk,BL); bx(s*.0072,.0393,.0652,.0017,.0006,.0017,'#f4f1e2',LT); }); bx(0,.034,.0620,.0210,.010,.0030,dk,BL);
    // frame: dust cover with a short rail, beavertail, stippled grip panels, magazine base, levers
    ext([[.052,.018],[-.200,.018],[-.200,.001],[-.190,-.003],[-.070,-.003],[-.004,-.006],[.010,-.012],[.060,-.010],[.067,.000],[.062,.010],[.056,.016]],-.0145,.0145,fr,BL,.0024,{ec:pe});
    ext([[.004,-.004],[.012,-.040],[.018,-.070],[.024,-.112],[.074,-.114],[.070,-.080],[.064,-.050],[.060,-.022],[.062,-.008],[.050,-.004]],-.0150,.0150,fr,BL,.0055,{ec:pe,sm:35});
    both(s=>ext([[.014,-.018],[.020,-.060],[.026,-.100],[.064,-.100],[.060,-.060],[.056,-.018]],s>0?.0148:-.0154,s>0?.0154:-.0148,'#38393d',LE,.0008));
    ext([[.022,-.112],[.077,-.112],[.079,-.124],[.020,-.124]],-.0155,.0155,'#35373b',BL,.002,{ec:se});
    guard(-.070,.018,-.003,-.048,.0085,fr); trig(-.024,-.004);
    bx(0,-.160,-.0060,.0200,.062,.0062,fr,BL); for(let k=0;k<3;k++) bx(0,-.140-k*.019,-.0078,.0206,.0042,.0040,hole,BL);
    ext([[-.064,.011],[-.022,.011],[-.018,.017],[-.064,.017]],.0145,.0168,dk,M,.0008); both(s=>bx(s*.0152,-.082,.010,.0034,.010,.006,dk,M)); bx(.0152,.006,-.012,.0040,.008,.008,dk,BL); }

  else if(kind==='revolver'){ const ss='#a3a7ad', sh='#d6d9dc', bz=.040, cz=.0245;
    // brushed steel frame, barrel with a full underlug and a vented rib, fluted six-shot cylinder, hammer, walnut grips with finger grooves
    ext([[-.078,.0605],[.036,.0605],[.044,.054],[.054,.034],[.056,.016],[.052,-.002],[.018,-.006],[-.002,-.004],[-.030,.006],[-.078,.010]],-.0150,.0150,ss,M,.003,{ec:sh});
    bar(-.076,-.300,.0115,bz,ss,M,16); ext([[-.076,bz],[-.294,bz],[-.300,bz-.008],[-.297,bz-.018],[-.286,bz-.025],[-.076,bz-.025]],-.0100,.0100,ss,M,.0028,{ec:sh});
    ext([[-.078,.0495],[-.297,.0495],[-.297,.0555],[-.078,.0555]],-.0056,.0056,ss,M,.0012,{ec:sh}); for(let k=0;k<7;k++) bx(0,-.098-k*.028,.0530,.0116,.013,.0036,'#2b2d30',BL);
    bar(-.2995,-.3003,.0074,bz,'#54575c',M,14); bar(-.3003,-.3008,.0056,bz,hole,BL,12);
    ext([[-.268,.0555],[-.294,.0555],[-.296,.0665],[-.288,.0665]],-.0025,.0025,ss,M,.0008); bx(0,-.2915,.0625,.0055,.0065,.0060,'#d8342a',GS);
    both(s=>bx(s*.0055,.030,.0660,.0055,.008,.0060,dk,BL)); bx(0,.026,.0618,.0180,.018,.0040,dk,BL);
    loft(b,[{y:-.0665,z:cz,a:.0235,b:.0235},{y:-.0635,z:cz,a:.0272,b:.0272},{y:-.055,z:cz,a:.0272,b:.0272,fl:1},{y:.000,z:cz,a:.0272,b:.0272,fl:1},{y:.0075,z:cz,a:.0272,b:.0272},{y:.0105,z:cz,a:.0245,b:.0245}],48,{col:ss,kind:M,f:flute(cz,6,.24,Math.PI/6)});
    for(let k=0;k<6;k++){ const t=k/6*TAU; rod(b,[Math.sin(t)*.0155,-.0667,cz+Math.cos(t)*.0155],[Math.sin(t)*.0155,-.0671,cz+Math.cos(t)*.0155],.0060,hole,BL,10); } bar(-.0665,-.0705,.0042,cz,sh,CH,10);
    ext([[.040,.050],[.050,.066],[.060,.075],[.069,.075],[.067,.066],[.056,.052],[.054,.040]],-.0045,.0045,'#4d5156',M,.0012);
    { const G=[], cy=-.014, c2=.004; for(let i=0;i<=8;i++){ const a=i/8*Math.PI; G.push([cy-Math.cos(a)*.030,c2-Math.sin(a)*.040]); } for(let i=8;i>=0;i--){ const a=i/8*Math.PI; G.push([cy-Math.cos(a)*.0245,c2-Math.sin(a)*.0345]); } ext(G,-.0050,.0050,ss,M,.0012,{ec:sh,sm:40}); }
    trig(-.010,.002,'#c9ccd1');
    { const G=[], rid=z=>.0046*(Math.exp(-Math.pow((z+.037)/.006,2))+Math.exp(-Math.pow((z+.067)/.006,2))+Math.exp(-Math.pow((z+.096)/.006,2))); for(let i=0;i<=22;i++){ const z=-.002-.118*i/22; G.push([.013+(-.002-z)*.25-rid(z),z]); } G.push([.050,-.126],[.084,-.125]); for(let i=0;i<=10;i++){ const t=i/10, z=-.118+.130*t; G.push([.092-.034*t+.006*Math.sin(Math.PI*t),z]); } G.push([.046,.016],[.030,.006]); ext(G,-.0185,.0185,wd,WD,.007,{ec:we,sm:40}); }
    both(s=>rod(b,[s*.0170,.052,-.042],[s*.0192,.052,-.042],.0058,br,CH,14)); bx(.0160,.020,.042,.0040,.014,.008,'#4d5156',M); }

  else if(kind==='smg'){ const rc='#383b40', bz=.016;
    // round receiver with a cocking tube over the barrel, ribbed handguard, curved magazine, drum rear sight, hooded front sight, sliding stock
    lathe(.024,[{y:-.218,a:.016,b:.020,n:2.6},{y:-.212,a:.019,b:.023,n:2.6},{y:.094,a:.019,b:.023,n:2.6},{y:.100,a:.016,b:.020,n:2.6}],rc,BL,16);
    bar(-.212,-.328,.0105,.042,rc,BL,12); lathe(.042,[{y:-.328,a:.0105,b:.0105},{y:-.334,a:.0085,b:.0085}],rc,BL,12);
    rod(b,[.008,-.300,.046],[.028,-.292,.058],.0034,dk,M,6); ball(b,.030,-.291,.059,.0060,.0060,.0060,dk,BL,8,4);
    bar(-.212,-.372,.0085,bz,mt,M,12); bar(-.372,-.410,.0112,bz,'#1f2124',BL,12); bar(-.388,-.392,.0118,bz,hole,BL,12); bar(-.4100,-.4106,.0058,bz,hole,BL,10);
    bx(0,-.318,.0570,.010,.014,.012,dk,BL); tube(b,[[-.0115,-.318,.054],[-.0115,-.318,.071],[-.006,-.318,.078],[.006,-.318,.078],[.0115,-.318,.071],[.0115,-.318,.054]],.0024,dk,BL,5); bx(0,-.318,.0655,.0025,.004,.012,dk,BL);
    rod(b,[-.010,.078,.062],[.010,.078,.062],.0090,dk,BL,10); bx(0,.078,.0505,.014,.018,.010,dk,BL);
    { const H=[{y:-.160,a:.018,b:.023}]; for(let i=0;i<6;i++){ const y=-.168-i*.022; H.push({y,a:.022,b:.028,cut:1},{y:y-.015,a:.022,b:.028,cut:1},{y:y-.0165,a:.0202,b:.0262,cut:1},{y:y-.0205,a:.0202,b:.0262,cut:1}); } H.push({y:-.300,a:.022,b:.028},{y:-.310,a:.024,b:.030},{y:-.318,a:.024,b:.030},{y:-.326,a:.019,b:.024}); lathe(.012,H.map(q=>Object.assign({n:2.4},q)),pf,BL,14); }
    ext([[-.044,.004],[.094,.004],[.096,-.006],[.068,-.012],[.012,-.012],[-.044,-.010]],-.0175,.0175,pf,BL,.003,{ec:pe});
    ext([[-.140,.004],[-.070,.004],[-.072,-.030],[-.078,-.036],[-.134,-.036],[-.140,-.026]],-.0160,.0160,rc,BL,.0025,{ec:se});
    { const F=[], B=[]; for(let i=0;i<=6;i++){ const t=i/6, y=-.105-.050*t*t, z=-.030-.160*t; F.push([y-.0165,z]); B.unshift([y+.0165,z]); } ext(F.concat(B),-.0110,.0110,'#2b2d31',BL,.002,{ec:se}); ext([[-.175,-.186],[-.135,-.186],[-.134,-.196],[-.176,-.196]],-.0125,.0125,dk,BL,.002); }
    argrip(); guard(-.042,.018,-.012,-.044,.0075); trig(-.014,-.012);
    ext([[.040,.000],[.058,.007],[.061,.003],[.043,-.004]],-.0185,-.0172,dk,M,.0008); bx(-.0188,-.060,.030,.0016,.042,.014,hole,BL);
    both(s=>bar(.090,.262,.0045,.032,dk,M,6,s*.0165)); bx(0,.098,.030,.040,.016,.040,dk,M); ext([[.262,.064],[.280,.062],[.282,-.050],[.262,-.046]],-.0200,.0200,rb,BL,.004); }

  else if(kind==='shotgun'){ const bl='#565b63', bz=.032, wc='#4e2a14';
    // pump action: receiver with its port and loading gate, ribbed barrel with a brass bead, magazine tube and band, grooved walnut pump, pistol-grip stock, rubber pad
    ext([[-.112,.052],[.004,.052],[.044,.036],[.046,.000],[.044,-.014],[-.112,-.014]],-.0205,.0205,bl,M,.003,{ec:se});
    bx(-.0210,-.042,.031,.0016,.062,.022,hole,BL); bx(-.0214,-.044,.031,.0014,.050,.013,'#7d8085',M); bx(0,-.050,-.0150,.030,.080,.004,hole,BL); bx(0,.020,.0535,.010,.014,.004,'#9a9da2',M);
    bar(-.112,-.820,.0128,bz,bl,M,14); bar(-.8200,-.8206,.0098,bz,hole,BL,12);
    ext([[-.112,.0445],[-.814,.0445],[-.814,.0480],[-.112,.0480]],-.0042,.0042,bl,M,.0008); ball(b,0,-.808,.0512,.0032,.0032,.0032,br,CH,8,4);
    bar(-.112,-.700,.0115,.004,bl,M,14); bar(-.700,-.736,.0124,.004,'#1f2124',M,14); for(let k=0;k<3;k++) bar(-.708-k*.008,-.711-k*.008,.0129,.004,hole,BL,14);
    ext([[-.676,.042],[-.694,.042],[-.696,.034],[-.696,-.004],[-.694,-.010],[-.676,-.010],[-.674,-.004],[-.674,.034]],-.0140,.0140,bl,M,.002,{ec:se});
    { const R=[{y:-.268,a:.0185,b:.0185},{y:-.276,a:.0245,b:.0235}]; for(let i=0;i<7;i++){ const y=-.292-i*.021; R.push({y,a:.0245,b:.0235,cut:1},{y:y-.002,a:.0222,b:.0212,cut:1},{y:y-.009,a:.0222,b:.0212,cut:1},{y:y-.011,a:.0245,b:.0235,cut:1}); } R.push({y:-.446,a:.0245,b:.0235},{y:-.454,a:.0185,b:.0185}); lathe(.006,R.map(q=>Object.assign({n:2.3},q)),wc,WD,16); }
    both(s=>bar(-.112,-.272,.0022,-.004,'#8a8d92',M,6,s*.0118));
    guard(-.044,.010,-.014,-.050,.0070,bl,M); trig(-.022,-.014);
    ext([[.046,.036],[.120,.044],[.250,.043],[.380,.041],[.380,-.093],[.300,-.076],[.220,-.060],[.160,-.050],[.126,-.046],[.102,-.052],[.088,-.066],[.080,-.088],[.076,-.104],[.070,-.113],[.042,-.116],[.032,-.110],[.024,-.082],[.016,-.052],[.009,-.030],[.004,-.016],[.046,-.014]],-.0190,.0190,wc,WD,.0065,{ec:we,sm:35});
    ext([[.380,.043],[.399,.044],[.401,-.095],[.380,-.094]],-.0196,.0196,rb,BL,.005); }

  else if(kind==='rifle'||kind==='dmr'){ const D=kind==='dmr', rc=D?tn:'#3c3f44', re=D?'#bba47c':se, rk=BL, fu=D?tn:pf, fe=D?'#bba47c':pe, hg=D?-.640:-.560, bE=D?-.960:-.742, mz=D?-1.020:-.800, bz=.026;
    // flat-top upper with rail, port, forward assist and charging handle; lower with flared magwell, curved magazine, grip, guard and levers; free-float handguard; muzzle brake
    ext([[-.180,.052],[.096,.052],[.100,.046],[.100,.014],[-.180,.012]],-.0185,.0185,rc,rk,.0025,{ec:re});
    ext([[-.130,.013],[.100,.013],[.102,-.002],[.086,-.012],[.012,-.012],[-.046,-.012],[-.054,-.016],[-.056,-.044],[-.062,-.049],[-.128,-.049],[-.134,-.041],[-.132,.000]],-.0180,.0180,rc,rk,.0025,{ec:re});
    rod(b,[-.0170,.056,.031],[-.0265,.078,.031],.0070,rc,rk,10); ball(b,-.0268,.079,.031,.0062,.0062,.0062,dk,BL,8,4); ext([[.030,.051],[.050,.051],[.050,.034],[.040,.028]],-.0235,-.0175,rc,rk,.0015,{ec:re});
    bx(-.0188,-.008,.031,.0016,.062,.020,hole,BL); bx(-.0192,-.010,.031,.0012,.050,.012,'#6f7378',M);
    const rt=rail(.094,-.178,.052); ext([[.094,.042],[.110,.042],[.114,.050],[.094,.050]],-.0125,.0125,dk,M,.0012);
    { const L=D?.105:.160, cv=D?.020:.042, F=[], B=[]; for(let i=0;i<=7;i++){ const t=i/7, y=-.093-cv*t*t, z=-.030-L*t; F.push([y-.0295,z]); B.unshift([y+.0295,z]); } ext(F.concat(B),-.0120,.0120,'#1d1e21',BL,.0025,{ec:'#3a3c40'});
      const yb=-.093-cv, zb=-.030-L; ext([[yb-.033,zb+.004],[yb+.033,zb+.004],[yb+.034,zb-.006],[yb-.034,zb-.006]],-.0135,.0135,dk,BL,.002);
      both(s=>{ const Q=[]; for(let i=1;i<=6;i++){ const t=i/7; Q.push([-.093-cv*t*t-.006,-.030-L*t]); } for(let i=6;i>=1;i--){ const t=i/7; Q.push([-.093-cv*t*t+.006,-.030-L*t]); } ext(Q,s>0?.0118:-.0128,s>0?.0128:-.0118,'#2b2d31',BL,.0006); }); }
    argrip(D?dk:pf); guard(-.050,.016,-.012,-.046,.0075,rc,rk); trig(-.018,-.012);
    both(s=>ext([[.030,.004],[.046,-.002],[.048,.003],[.032,.009]],s>0?.0178:-.0192,s>0?.0192:-.0178,dk,M,.0006)); bx(.0186,-.048,.000,.0030,.020,.010,dk,M); rod(b,[-.0175,-.045,-.004],[-.0215,-.045,-.004],.0045,dk,BL,8);
    bar(.100,.284,.0155,.032,dk,BL,14);
    if(D){ ext([[.100,.044],[.130,.058],[.310,.060],[.334,.060],[.334,-.064],[.312,-.058],[.250,-.034],[.190,-.024],[.130,-.022],[.100,-.004]],-.0195,.0195,fu,BL,.005,{ec:fe,sm:35});
      ext([[.160,.058],[.290,.058],[.290,.074],[.170,.072]],-.0150,.0150,fu,BL,.004,{ec:fe}); rod(b,[-.021,.226,.065],[.021,.226,.065],.0055,dk,M,10); ext([[.334,.062],[.350,.062],[.350,-.066],[.334,-.066]],-.0200,.0200,rb,BL,.004); }
    else { ext([[.196,.052],[.300,.054],[.330,.056],[.338,.056],[.338,-.034],[.320,-.032],[.290,-.020],[.250,.000],[.222,.012],[.196,.014]],-.0190,.0190,fu,BL,.004,{ec:fe,sm:35}); both(s=>ext([[.262,.030],[.318,.030],[.318,-.018],[.300,-.012],[.270,.006]],s>0?.0186:-.0194,s>0?.0194:-.0186,'#1c1d20',BL,.0008)); ext([[.338,.058],[.350,.058],[.350,-.036],[.338,-.036]],-.0196,.0196,rb,BL,.003); bx(0,.216,.0110,.008,.030,.004,dk,BL); }
    lathe(.028,[{y:-.180,a:.0200,b:.0220,n:3.2},{y:-.188,a:.0228,b:.0248,n:3.2},{y:hg+.008,a:.0228,b:.0248,n:3.2},{y:hg,a:.0200,b:.0222,n:3.2}],D?tn:'#44474c',BL,16);
    for(let k=0;k<(D?5:4);k++){ const y=-.235-k*.078; both(s=>bx(s*.0229,y,.028,.0012,.034,.0085,hole,BL)); bx(0,y,.0031,.0085,.034,.0012,hole,BL); }
    rail(-.186,hg+.004,.052);
    bar(hg,bE,D?.0100:.0095,bz,mt,M,12); lathe(bz,[{y:bE,a:.0130,b:.0130},{y:mz+.004,a:.0135,b:.0135},{y:mz,a:.0118,b:.0118}],'#1d1f22',BL,12); for(let k=0;k<3;k++) both(s=>bx(s*.0128,bE-.010-k*.016,bz,.003,.008,.010,hole,BL)); bar(mz,mz-.0006,.0062,bz,hole,BL,10);
    if(D) scopeHD(-.010,.110,.26,.027,.0150,rt);
    else { ext([[hg+.030,rt],[hg+.006,rt],[hg+.009,.078],[hg+.015,.083],[hg+.021,.083],[hg+.027,.071]],-.0060,.0060,dk,BL,.0012); bx(0,hg+.018,.089,.0022,.0030,.010,dk,BL);
      ext([[.064,rt],[.086,rt],[.084,.074],[.077,.083],[.069,.083],[.066,.072]],-.0080,.0080,dk,BL,.0012); rod(b,[0,.071,.0775],[0,.079,.0775],.0030,hole,BL,8); } }

  else if(kind==='lmg'){ const rc='#3d4045', bz=.028;
    // belt-fed: tall receiver with a feed cover, a cloth ammo pouch and a short belt of brass, perforated heat shield, carry handle, folded bipod, skeleton stock
    ext([[-.200,.066],[.110,.066],[.118,.058],[.120,-.006],[.090,-.016],[-.040,-.016],[-.200,-.012]],-.0240,.0240,rc,BL,.003,{ec:se});
    ext([[-.150,.066],[.040,.066],[.046,.073],[.036,.082],[-.140,.082],[-.150,.076]],-.0215,.0215,'#303236',BL,.0025,{ec:se}); bx(0,.047,.077,.020,.010,.008,dk,M); ext([[.026,.082],[.040,.082],[.038,.097],[.030,.097]],-.0070,.0070,dk,BL,.0012);
    boxR(b,.024,-.075,-.062,.054,.112,.100,.016,ol,MK.cloth); boxR(b,.024,-.075,-.016,.057,.115,.012,.005,'#4a5533',MK.cloth); boxR(b,.024,-.075,-.064,.058,.016,.096,.003,'#3b4329',MK.cloth); both(s=>{ bx(s*.0245,-.045,.044,.0030,.250,.0045,rc,BL); for(const y of [-.170,-.120,.040,.090]) rod(b,[s*.023,y,.010],[s*.0258,y,.010],.0032,se,M,6); });
    for(let k=0;k<4;k++){ const x=.030+k*.0095, z=.050-k*k*.0035-k*.004; rod(b,[x,-.040,z],[x,-.078,z],.0055,br,CH,8); rod(b,[x,-.078,z],[x,-.092,z],.0055,'#b87333',CH,8,.0015); bx(x,-.060,z-.0062,.0088,.012,.004,dk,M); }
    rod(b,[-.024,-.130,.032],[-.044,-.130,.032],.0042,dk,M,8); ball(b,-.046,-.130,.032,.0065,.0065,.0065,dk,BL,8,4);
    bar(-.200,-.860,.0140,bz,mt,M,14); lathe(.031,[{y:-.204,a:.0205,b:.0205},{y:-.212,a:.0225,b:.0225},{y:-.512,a:.0225,b:.0225},{y:-.520,a:.0205,b:.0205}],'#474a4f',BL,16);
    for(let k=0;k<9;k++) both(s=>{ bx(s*.0214,-.232-k*.032,.024,.0030,.011,.007,hole,BL); bx(s*.0214,-.232-k*.032,.040,.0030,.011,.007,hole,BL); });
    ext([[-.205,.012],[-.420,.012],[-.426,.002],[-.420,-.028],[-.205,-.030]],-.0215,.0215,pf,BL,.006,{ec:pe,sm:35}); tube(b,[[0,-.250,.052],[0,-.262,.094],[0,-.336,.094],[0,-.348,.052]],.0055,pf,BL,8);
    bar(-.420,-.662,.0075,.000,dk,M,10); bx(0,-.668,.016,.022,.022,.040,dk,M);
    bx(0,-.652,-.004,.030,.020,.014,dk,M); both(s=>{ rod(b,[s*.010,-.648,-.008],[s*.0135,-.440,-.012],.0045,dk,M,8); bx(s*.0135,-.436,-.012,.010,.012,.010,rb,BL); });
    ext([[-.826,.042],[-.846,.042],[-.842,.071],[-.832,.071]],-.0045,.0045,dk,BL,.001);
    bar(-.860,-.920,.0160,bz,'#1d1f22',BL,12); both(s=>{ bx(s*.0152,-.893,bz,.0040,.040,.0042,hole,BL); bx(0,-.893,bz+s*.0152,.0042,.040,.0040,hole,BL); }); bar(-.9200,-.9206,.0080,bz,hole,BL,10);
    argrip(); guard(-.046,.016,-.016,-.050,.0075,rc,BL); trig(-.018,-.016);
    ext([[.118,.060],[.320,.052],[.330,.042],[.318,.036],[.118,.042]],-.0140,.0140,pf,BL,.004,{ec:pe}); ext([[.110,-.004],[.320,-.056],[.326,-.070],[.312,-.074],[.110,-.022]],-.0140,.0140,pf,BL,.004,{ec:pe});
    ext([[.318,.062],[.346,.062],[.348,-.084],[.318,-.082]],-.0200,.0200,rb,BL,.005); }

  else if(kind==='sniper'){ const sg='#5c6547', sge='#848f6a', ac='#62676e', bz=.034;
    // bolt action in a sage-green stock: round action and bolt handle, fluted heavy barrel, big muzzle brake, cheek riser, folded bipod, large scope
    ext([[-.520,.016],[-.140,.016],[.072,.018],[.092,.030],[.140,.058],[.330,.060],[.345,.060],[.345,-.080],[.250,-.060],[.140,-.040],[.094,-.036],[.066,-.048],[.064,-.110],[.058,-.118],[.030,-.120],[.024,-.112],[.014,-.070],[.006,-.040],[-.002,-.026],[-.060,-.026],[-.090,-.030],[-.150,-.030],[-.400,-.026],[-.500,-.020],[-.520,-.008]],-.0200,.0200,sg,BL,.006,{ec:sge,sm:35});
    guard(-.054,.012,-.026,-.058,.0075,dk,BL); trig(-.024,-.026); ext([[-.112,-.024],[-.060,-.024],[-.060,-.066],[-.064,-.070],[-.108,-.070],[-.112,-.066]],-.0120,.0120,'#2e3034',BL,.0025,{ec:se});
    lathe(.036,[{y:-.140,a:.0170,b:.0170},{y:-.134,a:.0195,b:.0195},{y:.060,a:.0195,b:.0195},{y:.066,a:.0170,b:.0170}],ac,M,16); lathe(.036,[{y:.066,a:.0150,b:.0150},{y:.086,a:.0130,b:.0130},{y:.092,a:.0090,b:.0090}],dk,M,14);
    rod(b,[-.016,.040,.040],[-.048,.050,.018],.0042,ac,M,8); ball(b,-.052,.052,.015,.0095,.0095,.0095,dk,BL,10,6); bx(-.0188,-.040,.046,.0016,.060,.012,hole,BL);
    const rt=rail(.054,-.124,.0555);
    loft(b,[{y:-.136,z:bz,a:.0135,b:.0135},{y:-.200,z:bz,a:.0130,b:.0130},{y:-.230,z:bz,a:.0128,b:.0128,fl:1},{y:-.820,z:bz,a:.0112,b:.0112,fl:1},{y:-.850,z:bz,a:.0110,b:.0110},{y:-1.050,z:bz,a:.0105,b:.0105}],24,{col:'#4f545b',kind:M,f:flute(bz,6,.22,0)});
    lathe(bz,[{y:-1.046,a:.0175,b:.0175},{y:-1.052,a:.0190,b:.0190},{y:-1.136,a:.0190,b:.0190},{y:-1.140,a:.0170,b:.0170}],'#1d1f22',BL,16); for(let k=0;k<3;k++) both(s=>bx(s*.0180,-1.068-k*.024,bz,.0050,.014,.022,hole,BL)); bar(-1.1400,-1.1406,.0075,bz,hole,BL,10);
    scopeHD(-.035,.104,.32,.031,.0160,rt);
    bx(0,-.482,-.031,.028,.020,.012,dk,M); both(s=>{ rod(b,[s*.0115,-.476,-.034],[s*.0140,-.292,-.036],.0050,dk,M,8); bx(s*.0140,-.288,-.036,.011,.012,.011,rb,BL); });
    ext([[.345,.062],[.360,.062],[.360,-.082],[.345,-.082]],-.0205,.0205,rb,BL,.004); ext([[.150,.058],[.290,.058],[.290,.076],[.162,.074]],-.0165,.0165,sg,BL,.004,{ec:sge}); rod(b,[-.019,.220,.066],[.019,.220,.066],.0050,dk,M,10); }

  else if(kind==='launcher'){ const fr='#3a3d42', bz=.050, dz=.008, FK=BL;
    // six-shot revolving grenade launcher: fluted drum between two plates, fat barrel, ribbed handguard, red-dot sight on a rail, skeleton stock
    loft(b,[{y:-.180,z:dz,a:.058,b:.058},{y:-.176,z:dz,a:.064,b:.064},{y:-.168,z:dz,a:.064,b:.064,fl:1},{y:-.066,z:dz,a:.064,b:.064,fl:1},{y:-.058,z:dz,a:.064,b:.064},{y:-.054,z:dz,a:.058,b:.058}],48,{col:ol,kind:BL,f:flute(dz,6,.20,Math.PI/6)});
    for(let k=1;k<6;k++){ const t=k/6*TAU; rod(b,[Math.sin(t)*.042,-.1802,dz+Math.cos(t)*.042],[Math.sin(t)*.042,-.1806,dz+Math.cos(t)*.042],.0170,hole,BL,12); }
    ext([[-.180,.080],[-.194,.080],[-.198,.068],[-.198,-.046],[-.194,-.058],[-.180,-.058]],-.0320,.0320,fr,FK,.003,{ec:se}); ext([[-.054,.080],[-.040,.080],[-.036,.070],[-.036,-.040],[-.040,-.052],[-.054,-.058]],-.0340,.0340,fr,FK,.003,{ec:se});
    bar(-.200,-.034,.0110,dz,'#8d9095',M,12); ext([[-.198,.080],[-.036,.080],[-.036,.094],[-.198,.094]],-.0150,.0150,fr,FK,.003,{ec:se});
    const rt=rail(-.040,-.190,.094); bx(0,-.122,rt+.004,.022,.050,.008,dk,BL); tube(b,[[-.012,-.138,rt+.006],[-.012,-.138,rt+.028],[.012,-.138,rt+.028],[.012,-.138,rt+.006]],.0030,dk,BL,5); bx(0,-.138,rt+.017,.021,.002,.020,'#2d6f7c',GL);
    bar(-.198,-.540,.0280,bz,'#3d4045',BL,18); for(const y of [-.300,-.420,-.500]) lathe(bz,[{y:y+.004,a:.0300,b:.0300},{y:y-.004,a:.0300,b:.0300}],dk,M,18); ext([[-.470,.078],[-.490,.078],[-.488,.098],[-.472,.098]],-.0040,.0040,dk,BL,.001); lathe(bz,[{y:-.536,a:.0315,b:.0315},{y:-.540,a:.0330,b:.0330},{y:-.558,a:.0330,b:.0330},{y:-.562,a:.0310,b:.0310}],dk,BL,18); bar(-.5620,-.5626,.0215,bz,hole,BL,16);
    ext([[-.204,.024],[-.338,.024],[-.344,.012],[-.338,-.040],[-.204,-.040],[-.198,-.012]],-.0225,.0225,pf,BL,.006,{ec:pe,sm:35}); for(let k=0;k<6;k++) both(s=>bx(s*.0222,-.222-k*.020,-.008,.0016,.0040,.040,hole,BL));
    ext([[-.036,.074],[.090,.074],[.100,.064],[.100,-.004],[.084,-.012],[-.036,-.012]],-.0200,.0200,fr,FK,.003,{ec:se});
    argrip(); guard(-.030,.016,-.012,-.046,.0075,fr,BL); trig(-.010,-.012);
    both(s=>bar(.100,.296,.0050,.046,dk,M,8,s*.0150)); rod(b,[0,.100,-.006],[0,.296,-.030],.0050,dk,M,8); ext([[.292,.062],[.314,.062],[.316,-.052],[.292,-.044]],-.0220,.0220,rb,BL,.005); }

  else if(kind==='rpg'){ const tb='#40463a', tz=.085;
    // shoulder rocket launcher: steel tube with a wooden heat guard and bands, flared exhaust, two grips, side optic, iron sights, the rocket sticking out the front
    bar(.400,-.610,.0400,tz,tb,BL,18); lathe(tz,[{y:.400,a:.0420,b:.0420},{y:.440,a:.0470,b:.0470},{y:.480,a:.0580,b:.0580},{y:.500,a:.0640,b:.0640},{y:.504,a:.0600,b:.0600}],'#34372f',BL,18); bar(.5045,.5050,.0560,tz,hole,BL,18);
    lathe(tz,[{y:-.606,a:.0420,b:.0420},{y:-.612,a:.0450,b:.0450},{y:-.626,a:.0450,b:.0450},{y:-.630,a:.0420,b:.0420}],dk,M,18);
    lathe(tz,[{y:.204,a:.0440,b:.0440},{y:.196,a:.0505,b:.0505},{y:-.096,a:.0505,b:.0505},{y:-.104,a:.0440,b:.0440}],wd,WD,18); for(const y of [.150,-.050]) lathe(tz,[{y:y+.006,a:.0515,b:.0515},{y:y-.006,a:.0515,b:.0515}],dk,M,18);
    ext([[.012,.046],[.016,.020],[.012,.008],[.020,-.010],[.026,-.050],[.030,-.076],[.036,-.082],[.066,-.082],[.072,-.076],[.066,-.040],[.060,.000],[.060,.046]],-.0150,.0150,pf,BL,.005,{ec:pe,sm:35});
    ext([[-.040,.062],[.072,.062],[.072,.042],[-.040,.042]],-.0160,.0160,dk,M,.003,{ec:se}); guard(-.034,.014,.044,.000,.0065,dk,M); trig(-.012,.044);
    ext([[-.246,.046],[-.245,-.058],[-.240,-.068],[-.206,-.068],[-.200,-.058],[-.198,.046]],-.0150,.0150,pf,BL,.005,{ec:pe,sm:35}); ext([[-.252,.062],[-.192,.062],[-.192,.042],[-.252,.042]],-.0160,.0160,dk,M,.003,{ec:se});
    bx(.036,-.070,.112,.020,.040,.020,dk,M); loft(b,[{y:-.116,x:.054,z:.126,a:.0150,b:.0150},{y:-.020,x:.054,z:.126,a:.0130,b:.0130},{y:-.016,x:.054,z:.126,a:.0175,b:.0175,col:rb},{y:.012,x:.054,z:.126,a:.0175,b:.0175}],14,{col:dk,kind:BL}); rod(b,[.054,-.1165,.126],[.054,-.1170,.126],.0120,'#29507a',GL,12);
    ext([[-.556,.124],[-.566,.124],[-.564,.142],[-.558,.142]],-.0025,.0025,dk,BL,.0008); bx(0,-.561,.1265,.010,.014,.006,dk,M); bx(0,-.080,.1300,.016,.008,.012,dk,M);
    lathe(tz,[{y:-.626,a:.030,b:.030},{y:-.664,a:.030,b:.030},{y:-.690,a:.050,b:.050},{y:-.724,a:.0615,b:.0615},{y:-.798,a:.0615,b:.0615,col:dk,kind:M},{y:-.812,a:.0605,b:.0605,col:'#4c5b35',kind:GS},{y:-.836,a:.0570,b:.0570,col:'#c9a227',kind:GS},{y:-.844,a:.0555,b:.0555,col:'#4c5b35',kind:GS},{y:-.910,a:.0340,b:.0340},{y:-.958,a:.0160,b:.0160,col:'#5c6064',kind:M},{y:-.990,a:.0100,b:.0100},{y:-1.012,a:.0060,b:.0060},{y:-1.022,a:.0030,b:.0030}],'#4c5b35',GS,20); }

  else if(kind==='stick'){ // a hockey stick: the shaft leans forward through the glove, the taped blade sits near the ice
    const A=[0,.19,-.215], Bq=[0,-.625,.76]; loft(b,[{y:0,a:.015,b:.011,n:5},{y:1.28,a:.015,b:.011,n:5}],10,{col:'#1b2a4a',kind:MK.gloss,f:(x,y,z)=>{ const t=y/1.28, dy=Bq[1]-A[1], dz=Bq[2]-A[2], l=Math.hypot(dy,dz); return [x,A[1]+dy*t-z*dz/l,A[2]+dz*t+z*dy/l]; }}); loft(b,[{y:0,a:.018,b:.014,n:5},{y:.13,a:.018,b:.014,n:5}],10,{col:'#f2f2f2',kind:MK.cloth,f:(x,y,z)=>{ const t=y/1.28, dy=Bq[1]-A[1], dz=Bq[2]-A[2], l=Math.hypot(dy,dz); return [x,A[1]+dy*t-z*dz/l,A[2]+dz*t+z*dy/l]; }});
    boxR(b,0,-.645,.93,.014,.075,.33,.005,'#1b2a4a',MK.gloss,(x,y,z)=>[x+(z-.78)*(z-.78)*.30,y+(z>1.02?(z-1.02)*.25:0),z]); boxR(b,0,-.645,.97,.018,.079,.20,.005,'#f2f2f2',MK.cloth,(x,y,z)=>[x+(z-.78)*(z-.78)*.30,y+(z>1.02?(z-1.02)*.25:0),z]); }
  return sbGeo(b);
  // a rifle scope centred at y,z, l long: objective bell in front, turrets on top and both sides, two rings on bases standing on the rail at rz
  function scopeHD(y,z,l,ob,tb,rz){ const yf=y-l/2, yr=y+l/2, sc='#2a2c30', ty=y+l*.03;
    loft(b,[{y:yf,z,a:ob*.90,b:ob*.90},{y:yf+.005,z,a:ob,b:ob},{y:yf+l*.20,z,a:ob,b:ob},{y:yf+l*.33,z,a:tb,b:tb},{y:yr-l*.30,z,a:tb,b:tb},{y:yr-l*.19,z,a:tb*1.28,b:tb*1.28},{y:yr-.006,z,a:tb*1.32,b:tb*1.32,col:rb,kind:BL},{y:yr,z,a:tb*1.20,b:tb*1.20}],18,{col:sc,kind:BL});
    rod(b,[0,yf-.0002,z],[0,yf-.0010,z],ob*.80,'#29507a',GL,18); rod(b,[0,yr+.0002,z],[0,yr+.0010,z],tb,'#29507a',GL,14);
    rod(b,[0,ty,z+tb*.7],[0,ty,z+tb+.016],.0105,sc,M,14); rod(b,[0,ty,z+tb+.016],[0,ty,z+tb+.019],.0098,'#0c0d0f',BL,14); rod(b,[-tb*.7,ty,z],[-tb-.014,ty,z],.0095,sc,M,14); rod(b,[tb*.7,ty+.004,z],[tb+.010,ty+.004,z],.0080,sc,M,12);
    for(const q of [-.22,.20]){ const ry=y+l*q, zb=z-tb, h=zb-rz; lathe(z,[{y:ry-.008,a:tb+.0032,b:tb+.0032},{y:ry+.008,a:tb+.0032,b:tb+.0032}],'#101113',BL,16); if(h>0) bx(0,ry,rz+h/2,.017,.016,h+.002,'#101113',BL); } } }
function gunHD(g){ if(g.hd) return; GUNB=GUNB||{}; const k=g.userData.gun; const m=g.hd=new THREE.Mesh(GUNB[k]||(GUNB[k]=gunBuild(k)),MULTI); m._noHD=true; m.castShadow=true; m.visible=false; THREE.Object3D.prototype.add.call(g,m); }
function gunMode(g,on){ if(on) gunHD(g); for(const c of g.children) c.visible=c===g.hd?on:!on; }
{ const MG=makeGun; makeGun=function(kind){ const g=MG(kind); g.userData.gun=kind; GUNS.push(g); if(MODELS.on) gunMode(g,true); return g; };
  for(const k in handGuns){ handGuns[k].userData.gun=k; GUNS.push(handGuns[k]); } for(const k in carGuns){ carGuns[k].userData.gun=k; GUNS.push(carGuns[k]); } }
function gunsMode(on){ for(const g of GUNS) gunMode(g,on); }

// the guns on the floor: the real model in its own colours, standing upright as it turns over its ring, with a soft gold glow behind it and a thin
// gold rim around it so it still stands out on any pavement. Classic keeps the old gold blocks.
const GPK={geo:{},rim:new THREE.MeshBasicMaterial({color:'#ffd36b',side:THREE.BackSide}),glow:new THREE.SpriteMaterial({map:canvasTex(64,64,x=>{ const g=x.createRadialGradient(32,32,0,32,32,32); g.addColorStop(0,'rgba(255,214,130,.40)'); g.addColorStop(.4,'rgba(255,176,60,.16)'); g.addColorStop(1,'rgba(255,150,30,0)'); x.fillStyle=g; x.fillRect(0,0,64,64); }),transparent:true,depthWrite:false,blending:THREE.AdditiveBlending})};
function gunPickRim(k,e){ if(GPK.geo[k]) return GPK.geo[k]; GUNB=GUNB||{}; const src=GUNB[k]||(GUNB[k]=gunBuild(k)), P=src.attributes.position.array, N=src.attributes.normal.array, S=new Map(), key=i=>Math.round(P[i]*2e3)+','+Math.round(P[i+1]*2e3)+','+Math.round(P[i+2]*2e3);
  for(let i=0;i<P.length;i+=3){ const q=key(i), a=S.get(q)||[0,0,0]; a[0]+=N[i]; a[1]+=N[i+1]; a[2]+=N[i+2]; S.set(q,a); } // corners shared by several faces push out along their average, so the rim has no cracks
  const o=new Float32Array(P.length); for(let i=0;i<P.length;i+=3){ const a=S.get(key(i)), l=Math.hypot(a[0],a[1],a[2])||1; o[i]=P[i]+a[0]/l*e; o[i+1]=P[i+1]+a[1]/l*e; o[i+2]=P[i+2]+a[2]/l*e; }
  const C=src.attributes.color.array, I=src.index.array, dark=v=>C[v*3]+C[v*3+1]+C[v*3+2]<45, keep=[]; for(let t=0;t<I.length;t+=3) if(!(dark(I[t])&&dark(I[t+1])&&dark(I[t+2]))) keep.push(I[t],I[t+1],I[t+2]); // no rim round the grooves and ports
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.BufferAttribute(o,3)); g.setIndex(keep); return GPK.geo[k]=g; }
function gunPickDress(g){ const k=g.userData.gun, m=g.hd, bb=(m.geometry.boundingBox||(m.geometry.computeBoundingBox(),m.geometry.boundingBox)), c=new THREE.Vector3(); bb.getCenter(c);
  const L=Math.max(bb.max.y-bb.min.y,bb.max.z-bb.min.z), s=clamp(1.0/L,1.2,2.4)/g.scale.x, W=g.scale.x*s; // about a metre long on the floor, whatever the gun
  m.rotation.x=Math.PI; m.scale.setScalar(s); m.position.set(-c.x*s,c.y*s,c.z*s); // upright (the blocks lie grip-up), turning about its middle
  const r=new THREE.Mesh(gunPickRim(k,.011/W),GPK.rim); r._noHD=true; m.add(r);
  const w=new THREE.Sprite(GPK.glow); w._noHD=true; w.position.copy(c); w.scale.setScalar(1.9/W); m.add(w); }
{ const H=gunHD; gunHD=function(g){ const had=!!g.hd; H(g); if(!had&&g.userData.pick) gunPickDress(g); }; }
for(const s of gunPickups){ const g=s.outer.children[0]; g.userData.gun=s.k; g.userData.pick=true; GUNS.push(g); if(MODELS.on) gunMode(g,true); }

// ================= the pose =================
const AQ=()=>new THREE.Quaternion(), AV=()=>new THREE.Vector3(), AE=new THREE.Euler(), aq=AQ(), aq2=AQ(), aq3=AQ(), av=AV(), av2=AV(), av3=AV(), AMA=new THREE.Matrix4(), AMB=new THREE.Matrix4(), XAX=new THREE.Vector3(1,0,0), YAX=new THREE.Vector3(0,1,0), ZAX=new THREE.Vector3(0,0,1);
const AR1=.335, smo=(a,b,k,dt)=>a+(b-a)*(1-Math.exp(-k*dt)), bmp=(x,c,w)=>{ let d=Math.abs(angD(x,c))/w; return d<1?.5+.5*Math.cos(d*Math.PI):0; }, n1=(t,s)=>Math.sin(t*1.0+s)*.6+Math.sin(t*2.3+s*1.7)*.3+Math.sin(t*.43+s*3.1)*.5;
const ANIM={list:[],on:false,n:0}, GUNK=1;
const ikv={e1:AV(),n0:AV(),c0:AV(),w1:AV(),n1:AV(),c1:AV()};
function ikArm(s,T,hint,outQ){ // shoulder on side s (+1 is the gun arm) to the point T, the elbow off toward hint -> the upper arm's turn (outQ) and the elbow's bend
  const I=ikv, dx=T.x-s*SHX, dy=T.y-SHY, dz=T.z, d=clamp(Math.hypot(dx,dy,dz),.12,AR1*1.985), e=Math.max(.04,Math.PI-Math.acos(clamp((2*AR1*AR1-d*d)/(2*AR1*AR1),-1,1))); I.e1.set(0,-AR1-AR1*Math.cos(e),AR1*Math.sin(e)).normalize(); const q=-AR1*I.e1.y; I.n0.set(0,-AR1,0).addScaledVector(I.e1,-q).normalize(); I.c0.crossVectors(I.e1,I.n0);
  I.w1.set(dx,dy,dz).normalize(); I.n1.copy(hint).addScaledVector(I.w1,-hint.dot(I.w1)).normalize(); I.c1.crossVectors(I.w1,I.n1); AMA.makeBasis(I.e1,I.n0,I.c0).transpose(); AMB.makeBasis(I.w1,I.n1,I.c1); AMB.multiply(AMA); outQ.setFromRotationMatrix(AMB); return e; }
const ELBOW=[new THREE.Vector3(-.55,-1,-.25),new THREE.Vector3(.55,-1,-.25)], elv=AV();
function armTo(p,s,T,w,hint){ if(w<=.001) return; const A=s>0?p.AR:p.AL, E=s>0?p.B.ER:p.B.EL, e=ikArm(s,T,hint||ELBOW[s>0?1:0],aq); A.quaternion.slerp(aq,w); E.rotation.x=lerp(E.rotation.x,-e,w); }
const GRP=new THREE.Vector3(0,.035,-.045); // the grip, in the gun's own space
function holdGun(p,gun,at,dq,w){ // gun hand to 'at' with the gun turned dq (both in chest space); the other hand finds the front of the gun
  const D=GUNDIM[gun.userData.gun]||GUNDIM.pistol, H=p.B.HR; armTo(p,1,at,w); const q0=aq2.copy(p.AR.quaternion).multiply(aq3.setFromAxisAngle(XAX,p.B.ER.rotation.x)).invert().multiply(dq); H.quaternion.slerp(q0,w); // the hand turns so the gun points right
  // keep the grip in the palm whatever the turn: the gun hangs at (0,-.72,.02) from the hand's joint
  av3.set(gun.position.x+GRP.x,gun.position.y+GRP.y,gun.position.z+GRP.z).applyQuaternion(H.quaternion); H.position.set(-av3.x*w,lerp(AR1,-AR1-.015-av3.y,w),lerp(0,.02-av3.z,w));
  if(D.two!=='one'){ const f=av.set(D.fg[0]-GRP.x,D.fg[1]-GRP.y,D.fg[2]-GRP.z).applyQuaternion(dq).add(at); av2.copy(f); armTo(p,-1,av2,w*(p.an.twoW===undefined?1:p.an.twoW)); } }
const STY=['plain','plain','plain','swagger','brisk','phone','pockets','plain','coffee'];
// what some people carry: a phone, a coffee
let CARRYG=null; function carry(p,k,on){ let m=p.an.prop; if(!m){ if(!on) return; if(!CARRYG){ const a=shp(), c=shp(); boxR(a,0,0,0,.072,.148,.010,.004,'#111214',MK.gloss,(x,y,z)=>[x,y*.82+z*.57,z*.82-y*.57]); boxR(a,0,0,-.0055,.064,.134,.002,.001,'#bfe0ff',MK.light,(x,y,z)=>[x,y*.82+z*.57,z*.82-y*.57]); loft(c,[{y:-.06,a:.028,b:.028},{y:.05,a:.038,b:.038},{y:.052,a:.041,b:.041},{y:.064,a:.041,b:.041},{y:.068,a:.034,b:.034}],14,{col:'#f4f1ea',kind:MK.gloss}); loft(c,[{y:-.025,a:.0325,b:.0325},{y:.025,a:.0372,b:.0372}],14,{col:'#c8102e',kind:MK.gloss,cap0:false,cap1:false}); CARRYG={phone:sbGeo(a),coffee:sbGeo(c)}; } m=p.an.prop=new THREE.Mesh(CARRYG[k],MULTI); m._noHD=true; THREE.Object3D.prototype.add.call(p.B.U,m); } m.visible=on; }
function anOf(p){ if(p.an) return p.an; const k=PEOPLE.indexOf(p), r=cdDice(k*97+5), a=p.an={k,sd:r()*99,ph:r()*TAU,v:0,vf:0,vs:0,run:0,x:0,y:0,z:0,h:0,px:null,aim:0,rdy:0,hold:0,sit:0,up:0,grd:0,fall:0,tilt:0,fq:AQ(),kick:0,hit:0,hx:0,yaw:0,acc:0,turn:0,look:0,lk2:0,pun:0,ps:1,pant:0,pu:0,vv:0,limp:0,drop:0,air:0,lie:[r(),r(),r(),r(),r()],b:null,sty:p===dev||p.staff||lookOf(p).cop||lookOf(p).thug||p.look?'plain':STY[r()*STY.length|0]};
  a.arm=a.sty==='swagger'?1.25:a.sty==='brisk'?1.15:a.sty==='pockets'?.25:.85+r()*.3; a.lw=.9+r()*.2; return a; }
function gunIn(p){ const C=p.B.HR.children; for(let i=0;i<C.length;i++) if(C[i].visible&&C[i].userData.gun) return C[i]; return null; }
const SAVE=['L','R','AL','AR','H'];
function animSave(p,a){ const b=a.b||(a.b=new Float32Array(21)), g=p.g; let k=0; for(const n of SAVE){ const r=p[n].rotation; b[k++]=r.x; b[k++]=r.y; b[k++]=r.z; } b[15]=g.rotation.x; b[16]=g.rotation.y; b[17]=g.rotation.z; b[18]=g.position.x; b[19]=g.position.y; b[20]=g.position.z; a.live=true; }
function animBack(p){ const a=p.an, b=a.b; let k=0; for(const n of SAVE){ p[n].rotation.set(b[k],b[k+1],b[k+2]); k+=3; } p.g.rotation.set(b[15],b[16],b[17]); p.g.position.set(b[18],b[19],b[20]); a.live=false; }
function animRest(p){ const B=p.B, R=p.rest; B.PV.rotation.set(0,0,0); B.U.rotation.set(0,0,0); B.U.position.set(0,0,0); B.PV.position.set(0,.97,0); for(const k of ['KL','KR','FL','FR','EL','ER','HL','HR']) B[k].rotation.set(0,0,0); for(const k of ['HL','HR']) B[k].position.set(0,AR1,0); p.L.position.set(R[7][0],R[7][1],0); p.R.position.set(R[10][0],R[10][1],0); p.H.position.set(0,1.82,0); }
const PVY=.97, uq=AQ(), hv=AV(), tv=AV(), dq1=AQ(), dq2=AQ(), upE=new THREE.Euler(0,0,0,'YXZ');
function leg(p,s,hip,yaw,abd,knee,foot){ const L=s>0?p.R:p.L, K=s>0?p.B.KR:p.B.KL, F=s>0?p.B.FR:p.B.FL; upE.set(-hip,yaw,s*abd,'YXZ'); L.quaternion.setFromEuler(upE); K.rotation.x=knee; F.rotation.x=foot; }
function chest(p,x,y,z){ upE.set(x,y,z,'YXZ'); p.B.U.quaternion.setFromEuler(upE); hv.set(0,PVY,0).applyQuaternion(p.B.U.quaternion); p.B.U.position.set(-hv.x,PVY-hv.y,-hv.z); }
function animPerson(p,dt,lite){ const a=anOf(p), b=a.b, B=p.B, g=p.g, fx=Math.sin(b[16]), fz=Math.cos(b[16]), me=p===dev; let rl=b[0], rr=b[3], al=b[6], alz=b[8], ar=b[9], arz=b[11];
  // how they're really moving
  g.getWorldPosition(av); if(a.px===null||Math.abs(av.x-a.x)+Math.abs(av.z-a.z)>3){ a.px=1; a.x=av.x; a.z=av.z; a.y=av.y; a.h=b[16]; a.v=a.vf=a.vs=0; if(dt>0) a.fall=0; }
  if(dt>0){ const ix=(av.x-a.x)/dt, iz=(av.z-a.z)/dt, nvf=ix*fx+iz*fz, nvs=ix*fz-iz*fx, v0=a.v; a.vf=smo(a.vf,nvf,14,dt); a.vs=smo(a.vs,nvs,14,dt); a.v=Math.hypot(a.vf,a.vs); a.acc=smo(a.acc,clamp((a.vf-(a.vl||0))/dt,-30,30),7,dt); a.vl=a.vf; a.turn=smo(a.turn,clamp(angD(b[16],a.h)/dt,-8,8),8,dt); a.vy=(av.y-a.y)/dt; a.x=av.x; a.z=av.z; a.y=av.y; a.h=b[16]; }
  const t=time+a.sd, stt=p.state, tilt=((b[15]+Math.PI)%TAU+TAU)%TAU-Math.PI, wet=me&&(P.wet||LAK.climb||LAK.dive)||p.wet, swing=Math.abs(rl)>.02||Math.abs(rr)>.02, gun=lite?null:gunIn(p);
  // ---- lying, falling, flying ----
  if(a.prop&&(a.st==='down'||stt==='fly')) a.prop.visible=false; const flying=stt==='fly'||(me&&P.fly&&!(P.fly.down>0)), lying=!wet&&!flying&&(Math.abs(tilt)>.75||(stt==='down'||stt==='getup')); // (a small tip is a flinch or a lean)
  if(flying||lying){ a.fall+=dt; a.st='down'; const big=flying&&(a.fly0=Math.max(a.fly0||0,Math.abs(me?P.fly.vy+P.fly.vx*.2:(p.vy||0))))>4.2&&!me; animRest(p); let rx; if(big){ rx=b[15]; } else rx=-Math.PI/2*Math.min(1,Math.pow(a.fall/.52,1.7)); if(lying){ const e=smo(a.tilt,-Math.PI/2,16,dt); rx=Math.abs(angD(e,-Math.PI/2))<.02?-Math.PI/2:a.tilt<-2.6||a.tilt>0?-Math.PI/2:e; } a.tilt=((rx%TAU)+TAU)%TAU-TAU; if(a.tilt<-Math.PI*1.5) a.tilt+=TAU;
    const L=a.lie, face=L[4]<.32&&lying&&!me; aq.setFromAxisAngle(YAX,b[16]); aq2.setFromAxisAngle(XAX,rx); g.quaternion.copy(aq).multiply(aq2); if(lying) g.position.y=b[19]+(.0+Math.max(0,.16*Math.exp(-a.lieT*9)*Math.abs(Math.sin(a.lieT*16)))); a.lieT=lying?(a.lieT||0)+dt:0;
    const f=flying?1:Math.exp(-a.lieT*5), w=Math.sin(t*11)*f, w2=Math.cos(t*9)*f, q=1-f; // flailing on the way, then still
    leg(p,-1,lerp(.5+w*.6,L[0]*.55,q),0,lerp(.15,.10+L[1]*.22,q),lerp(.9+w2*.5,L[0]*1.15,q),.5); leg(p,1,lerp(.3-w*.6,L[2]*.16,q),0,lerp(.2,.12+L[3]*.25,q),lerp(.7-w2*.5,L[2]*.30,q),.55); chest(p,lerp(.25,-.02,q),lerp(w2*.3,(L[1]-.5)*.22,q),lerp(w*.2,(L[2]-.5)*.2,q)); p.H.rotation.set(lerp(.3,-.02,q),lerp(w*.4,(L[3]-.5)*1.5,q),0);
    upE.set(lerp(-1.2+w*1.1,.06,q),(L[0]<.6?-1.45:1.35)*q,-lerp(.7+w2*.4,.45+L[1]*1.5,q),'XZY'); p.AL.quaternion.setFromEuler(upE); upE.set(lerp(-1.2-w*1.1,.06,q),(L[2]<.6?1.45:-1.35)*q,lerp(.7-w2*.4,.35+L[3]*1.7,q),'XZY'); p.AR.quaternion.setFromEuler(upE); B.EL.rotation.x=-lerp(.7,.25+L[1]*1.0,q); B.ER.rotation.x=-lerp(.7,.2+L[3]*1.1,q); a.aim=a.rdy=0; return; }
  a.fly0=0; a.lieT=0; if(a.st==='down'){ a.st='up'; a.gu=1; } a.fall=0;
  if(wet||(me&&P.mode==='foot'&&P.bodyX&&Math.abs(P.bodyX)>.02&&!P.zone)){ // in the water the old strokes stay; the knees and elbows join in
    animRest(p); const prone=sst(tilt,.6,1.3); for(const [A,E,r] of [[p.AL,B.EL,al],[p.AR,B.ER,ar]]){ const up=Math.max(0,-Math.cos(r)); E.rotation.x=-lerp(.5+.25*Math.sin(t*3),.25+.75*up,prone); } const k1=rl-rr; B.KL.rotation.x=lerp(.9+.3*Math.sin(t*3.1),.22+.35*Math.max(0,k1),prone); B.KR.rotation.x=lerp(.9-.3*Math.sin(t*3.1),.22+.35*Math.max(0,-k1),prone); B.FL.rotation.x=B.FR.rotation.x=.7; p.H.rotation.set(b[12]-prone*.75,b[13]+(prone>.5?.5*Math.sin(t*1.6):0),b[14]); chest(p,0,prone*.28*Math.sin(ar),0); return; }
  animRest(p); const sit=rl<-1.2&&rr<-1.2; a.sit=smo(a.sit,sit?1:0,sit?60:9,dt);
  // ---- steps ----
  const mv=a.v>.25&&!sit&&(swing||!me)&&a.v<14, v=mv?a.v:0; a.vv=smo(a.vv||0,v,9,dt); const V=a.vv, run=a.run=sst(V,2.3,4.6), am=Math.min(1,V/1.1); let dir=Math.atan2(a.vs,a.vf); const back=Math.abs(dir)>1.9; if(back) dir=angD(dir,Math.PI); dir=clamp(dir,-1.0,1.0); a.yaw=smo(a.yaw,mv?dir:0,10,dt);
  const Lc=lerp(.62+.60*V,1.05+.36*V,run)*a.lw; if(mv) a.ph+=(back?-1:1)*V*dt/Lc*TAU; else { const n=Math.round(a.ph/Math.PI)*Math.PI; a.ph=smo(a.ph,n,4,dt); }
  const hipA=lerp(.16+.20*Math.min(1.35,V),.58+.050*V,run)*am, bias=lerp(.05,.24,run)*am, kS=lerp(.95,1.35+.05*V,run)*am, kL=lerp(.16,.50,run)*am, k0=lerp(.05,.24,run), lowhp=me&&P.hp<30&&P.mode==='foot'?1:0; a.limp=smo(a.limp||0,lowhp*(1-run*.5),3,dt);
  const G=(ph,s)=>{ const lm=s<0?a.limp:0, c=Math.cos(ph), hip=hipA*(1-.45*lm)*(c+.12*Math.cos(2*ph)*run)+bias, knee=k0+kS*(1-.55*lm)*bmp(ph,Math.PI*1.42,Math.PI*.52)+kL*bmp(ph,Math.PI*.26,Math.PI*.36), toe=lerp(.50,.75,run)*am*bmp(ph,Math.PI*1.04,Math.PI*.34)-.28*am*(1-run*.6)*bmp(ph,0,Math.PI*.22); return [hip,knee,toe]; };
  const [hL,kL1,tL]=G(a.ph,-1), [hR,kR1,tR]=G(a.ph+Math.PI,1), idle=1-am, shift=n1(t*.35,a.sd)*idle, sw=.03*shift;
  let HL=hL, HR_=hR, KL_=kL1, KR_=kR1, abL=.035*idle+.02, abR=.035*idle+.02; // standing: weight on one leg, the other a little loose
  if(idle>.02){ const q=sst(shift,-.4,.4); KL_+=idle*.22*q; HL+=idle*.12*q; KR_+=idle*.22*(1-q); HR_+=idle*.12*(1-q); }
  const gu=a.gu>0?(a.gu-=dt*1.5):0; let crouch=gu>0?gu:0; // just got up: rise out of a crouch
  const inAir=me&&P.mode==='foot'&&a.vy<-4&&!P.zone; a.air=smo(a.air,inAir?1:0,9,dt);
  const fight=a.grd, aimL=a.aim; if(fight>.01||aimL>.01){ const f=Math.max(fight,aimL*.8)*(1-am*.8); HL+=f*.34; KL_+=f*.36; HR_-=f*.14; KR_+=f*.28; abL+=.05*f; abR+=.09*f; }
  if(crouch>0){ HL+=crouch*1.1; HR_+=crouch*.5; KL_+=crouch*1.7; KR_+=crouch*1.5; } if(a.air>.01){ HL+=a.air*.7; KL_+=a.air*1.0; HR_+=a.air*.2; KR_+=a.air*.8; }
  if(a.sit>.01){ const s=a.sit; HL=lerp(HL,-rl,s); HR_=lerp(HR_,-rr,s); KL_=lerp(KL_,1.42+.08*Math.sin(a.sd),s); KR_=lerp(KR_,1.50-.12*Math.sin(a.sd*2),s); abL=lerp(abL,.12,s); abR=lerp(abR,.12,s); }
  const yw=a.yaw, lv=lerp(1,.55,run)*(1-a.sit), fL=tL+clamp(HL-KL_,-.5,.5)*lv, fR=tR+clamp(HR_-KR_,-.5,.5)*lv; leg(p,-1,HL,yw,abL,KL_,fL); leg(p,1,HR_,yw,abR,KR_,fR); // the ankles keep the soles near level
  // ---- the body rides on the legs: whichever foot is lower stands on the ground ----
  const reach=(h,k,tt)=>.43*Math.cos(h)+.41*Math.cos(h-k)+.085+(q=>q>0?.12*q:-.05*q)(Math.sin(clamp(k-h+tt,-1.5,1.5))), lo=Math.max(reach(HL,KL_,fL),reach(HR_,KR_,fR)); let drop=.925-lo; drop-=run*.055*Math.abs(Math.sin(a.ph+.5)); if(a.sit>.5) drop=.0; a.drop=smo(a.drop,drop,a.sit>.5?20:40,dt); g.position.y=b[19]-a.drop; if(a.sit<.5&&Math.abs(tilt)>.01) g.rotation.x=0;
  // ---- the upper half ----
  const c=Math.cos(a.ph), tw=lerp(.10,.17,run)*am*c, br=Math.sin(t*(1.5+run*3+a.pant*2)), lean=clamp(lerp(.02,.15,run)*am*(back?-.4:1)+clamp(a.acc*.012,-.16,.16)*(me?1:.6),-.2,.36)+(Math.abs(tilt)>.01&&Math.abs(tilt)<.75?clamp(tilt*1.3,-.45,.5):0), roll=clamp(-a.turn*V*.011,-.20,.20); a.pant=smo(a.pant||0,run,.5,dt);
  B.PV.rotation.set(lean*.3,-tw*.8+yw*.5,.045*am*Math.sin(a.ph)+sw*.8); B.PV.position.set(sw*.55,PVY,0); p.L.position.x=p.rest[7][0]+sw*.55; p.R.position.x=p.rest[10][0]+sw*.55;
  a.hit=Math.max(0,a.hit-dt*4); a.kick=Math.max(0,a.kick-dt*(a.kr||9)); const hk=Math.sin(a.hit*Math.PI)*.5, pu=a.pu||0;
  const sitU=a.sit*-.04, aimTw=a.aim*(a.aimK==='pistol'?-.10:-.42)*(1-a.up); // rifles: the gun shoulder back, the other forward
  let ux=lean+br*.012*(1+a.pant*1.6)+sitU+crouch*.5+a.grd*.12+a.aim*.05-hk*.5-a.kick*.05, uy=tw+yw*.25*-1*0+aimTw+pu*a.ps*.55+a.hx*hk, uz=roll-sw*1.1-.03*am*Math.sin(a.ph);
  chest(p,ux,uy,uz); p.B.U.position.x+=sw*.55; // breathing lifts the shoulders a touch
  const sh=(.004+.006*a.pant)*br; p.AL.position.y=SHY+sh; p.AR.position.y=SHY+sh;
  // the head stays level and looks where it's going (or at something)
  let hx=b[12]-ux*.75+(a.sty==='phone'&&!me?.34:0), hy=b[13]-uy*.8, hz=b[14]-uz*.8; if(!lite){ let ly=n1(t*.23,a.sd*2)*.28*idle, lx=.03*n1(t*.31,a.sd)*idle; if(me&&P.mode==='foot'&&!CUT.on){ const dy=angD(camA,b[16]); ly=Math.abs(dy)<2.2?clamp(dy,-.95,.95)*(a.aim>.3?0:.85):0; lx=a.aim>.3?-P.pitch*.5:0; } else if(!me&&P.mode==='foot'&&!P.hideDev){ const dx=P.x-a.x, dz=P.z-a.z, d=Math.hypot(dx,dz); if(d<5.5&&d>.4&&Math.sin(t*.4)>-.2){ const dy=angD(Math.atan2(dx,dz),b[16]); if(Math.abs(dy)<1.5) ly=clamp(dy,-1,1)*.8; } } if(stt==='flee') ly=Math.max(0,Math.sin(t*1.3)-.6)*2.2*(a.sd%2<1?1:-1); a.look=smo(a.look,ly,5,dt); a.lk2=smo(a.lk2,lx,5,dt); hy+=a.look; hx+=a.lk2; } upE.set(hx-hk*.6,hy,hz,'YXZ'); p.H.quaternion.setFromEuler(upE);
  // ---- arms: first the plain swing ----
  const aw=lerp(.12+.24*Math.min(1.3,V),.72+.02*V,run)*am*a.arm, el=lerp(.20+.10*am,1.45,run)+.04*br, sL=-c*aw, sR=c*aw; // opposite arm to leg
  const out=.10+.05*run, inn=run*.28; let aLx=sL*(run>.5?1:1)-.02+run*.12, aRx=sR-.02+run*.12; AE.set(aLx*1,inn,-out-.02*idle); p.AL.rotation.copy(AE); AE.set(aRx,-inn,out+.02*idle); p.AR.rotation.copy(AE); B.EL.rotation.x=-(el+Math.max(0,-sL)*.5+run*Math.max(0,sL)*-.35); B.ER.rotation.x=-(el+Math.max(0,-sR)*.5+run*Math.max(0,sR)*-.35);
  const free=!gun&&!me; if(!lite&&free&&a.sty!=='plain'&&run<.5&&a.sit<.1){ const w=1-run*2; if(a.sty==='phone') armTo(p,1,tv.set(.10+.004*br,1.36,.27),w); else if(a.sty==='pockets'){ armTo(p,1,tv.set(.21,.965,.10),w*.95,elv.set(1,-.2,-1)); armTo(p,-1,tv.set(-.21,.965,.10),w*.95,elv.set(-1,-.2,-1)); } else if(a.sty==='coffee') armTo(p,-1,tv.set(-.17,1.25+.01*c*am,.23),w); }
  if(a.sty==='phone'||a.sty==='coffee'){ const on=!lite&&free&&run<.2&&a.sit<.1&&stt!=='flee'&&ar>-.9&&al>-.9; if(on||a.prop) carry(p,a.sty,on); if(on) a.sty==='phone'?a.prop.position.set(.085,1.415+.004*br,.285):a.prop.position.set(-.165,1.30+.01*c*am,.262); }
  if(stt==='flee'&&!lite&&a.sd%3<1){ armTo(p,1,tv.set(.24,1.86+.03*Math.sin(t*14),.16),.9); armTo(p,-1,tv.set(-.24,1.86+.03*Math.cos(t*14),.16),.9); }
  if(a.sit>.02&&!me){ armTo(p,1,tv.set(.14,1.06,.36),a.sit); armTo(p,-1,tv.set(-.14,1.06,.36),a.sit); }
  if(a.limp>.05&&!gun) armTo(p,-1,tv.set(-.06,1.14,.17),a.limp*.9); // a hand on the ribs
  // ---- then whatever the game asked of them: hands up, a wave, holding something out ----
  const punch=p.punchT>0||(me&&P.punchT>0), stick=gun&&gun.userData.gun==='stick', both=al<-.95&&ar<-.95, wantAim=!!gun&&!stick&&ar<-1.2&&ar>-2.4, surr=al<-2.2&&ar<-2.2&&!wantAim;
  a.up=smo(a.up,surr?1:0,12,dt); if(a.up>.01){ const j=.02*Math.sin(t*5); armTo(p,1,tv.set(.36,1.86+j,.10),a.up,elv.set(1,-.6,-.1)); armTo(p,-1,tv.set(-.36,1.86-j,.10),a.up,elv.set(-1,-.6,-.1)); }
  const raw=r=>Math.abs(r)>.02&&!surr; if(!swing&&!wantAim&&!punch&&!sit&&!stick){ if(raw(ar)||Math.abs(arz)>.02){ const r=ar; AE.set(r<0&&r>-2?r*.60:r,0,arz+.06); p.AR.rotation.copy(AE); B.ER.rotation.x=r<0&&r>-2?r*.78-.12:-.25; } if(raw(al)||Math.abs(alz)>.02){ const r=al; AE.set(r<0&&r>-2?r*.60:r,0,alz-.06); p.AL.rotation.copy(AE); B.EL.rotation.x=r<0&&r>-2?r*.78-.12:-.25; } }
  else if(!gun&&both&&!punch&&!sit){ for(const s of [-1,1]) armTo(p,s,tv.set(s*.16,1.42,.52),1); } // grabbing at someone
  else if(!gun&&ar<-1.2&&al>-.9&&!punch&&!sit){ armTo(p,1,tv.set(.10,1.40,.30),1); } // walking with something held up
  // ---- fists ----
  if(punch&&!stick){ const T=me?.35:.35, k=1-clamp((me?P.punchT:p.punchT)/T,0,1); if(a.pk===undefined||k<a.pk-.05){ a.ps=-(a.ps||1); a.pn=(a.pn||0)+1; } a.pk=k; a.pu=Math.sin(Math.PI*Math.min(1,k*1.15)); a.gt=1.4; } else { a.pk=undefined; a.pu=smo(a.pu||0,0,14,dt); a.gt=Math.max(0,(a.gt||0)-dt); }
  a.grd=smo(a.grd,a.gt>0&&!gun?1-run:0,a.gt>0?18:6,dt); if(a.grd>.01){ const bob=.012*Math.sin(t*7); for(const s of [-1,1]){ const e=s===a.ps?a.pu:-.15*a.pu, hook=a.pn%3===0; tv.set(s*(.11-(hook?-.16*Math.sin(Math.PI*Math.min(1,e*.5+.2))*e:.09*e)),1.47+bob+.05*e,.25+.40*e); armTo(p,s,tv,a.grd,elv.set(s*(hook?1:.35),hook?-.2:-1,-.1)); } }
  if(stick){ const s0=me&&P.punchT>0; if(s0){ AE.set(ar,0,arz); p.AR.rotation.copy(AE); B.ER.rotation.x=-.35; AE.set(ar*.75,0,-.25+arz); p.AL.rotation.copy(AE); B.EL.rotation.x=-.8; chest(p,ux+.10,b[17]+(arz||0)*1.1,uz); } else B.ER.rotation.x=-.25-.5*run; return; }
  // ---- guns ----
  if(!gun){ a.aim=smo(a.aim,0,10,dt); a.rdy=smo(a.rdy,0,10,dt); return; } const D=GUNDIM[gun.userData.gun]||GUNDIM.pistol, K=D.two; a.aimK=K; a.aim=smo(a.aim,wantAim?1:0,wantAim?20:7,dt); const long=K!=='pistol', rdy=long&&!surr?1:0; a.rdy=smo(a.rdy,rdy,9,dt);
  const pit=me?P.pitch*(1-.0):(ar<-1.2?clamp(-(ar+Math.PI/2),-.9,.9):0), kb=a.kick*a.kick, sx=br*.004, bobr=run*.03*Math.sin(a.ph*2);
  // the gun's own turn: barrel (-y) forward, sights (+z) up. Undo the chest's twist so it points where the body aims.
  uq.copy(B.U.quaternion).invert(); if(a.rdy>.01&&a.aim<.99){ upE.set(-Math.PI/2+lerp(.62,.45,run),0,0,'YXZ'); dq2.setFromEuler(upE); aq.setFromAxisAngle(YAX,-.95-.25*run); dq2.premultiply(aq); if(K==='rpg'){ upE.set(-Math.PI/2-.25,-.1,0,'YXZ'); dq2.setFromEuler(upE); tv.set(.20,1.50,.10); } else tv.set(.17,1.135+bobr+sx,.185); a.twoW=1; holdGun(p,gun,tv,dq2,a.rdy*(1-a.aim)); }
  if(a.aim>.01){ upE.set(-Math.PI/2-pit-kb*(K==='pistol'?.34:.10),0,0,'YXZ'); dq1.setFromEuler(upE).premultiply(uq); if(K==='pistol') tv.set(.045,0,.56-kb*.07); else if(K==='rpg') tv.set(.20,.03,.14-kb*.05); else tv.set(.135,-.055,.235-kb*.065); av2.set(0,1.50,0); aq3.setFromAxisAngle(XAX,-pit); hv.copy(tv); hv.y+=.0; hv.applyQuaternion(aq3); hv.add(av2); // from the body's space into the chest's
    hv.sub(p.B.U.position).applyQuaternion(uq); tv.copy(hv); tv.y+=sx; a.twoW=1; holdGun(p,gun,tv,dq1,a.aim); if(a.aim>.5&&long&&!me) p.H.rotation.z=b[14]+.10; } }

// ================= cars: they lean, dip and steer =================
function animCar(v,dt){ const m=v.m; if(!m.hdOn||!m.C) return; const s=v.s, fx=Math.sin(v.h), fz=Math.cos(v.h), vf=v.vx*fx+v.vz*fz, a=v.an||(v.an={vf,acc:0,p:0,r:0,st:0,h:v.h,sp:0,j:Math.random()*9,b:[0,0,0],brk:0}); if(dt>0){ const ac=clamp((vf-a.vf)/dt,-40,40); a.acc=smo(a.acc,ac,8,dt); a.vf=vf; let yr=clamp(angD(v.h,a.h)/dt,-5,5); a.h=v.h; a.yr=smo(a.yr||0,yr,10,dt); }
  const sp=Math.abs(vf), soft=s.L>6?.7:v.type==='sports'||v.type==='super'?.6:v.type==='offroad'||v.type==='suv'||v.type==='pickup'?1.35:1, air=v.air||v.sinkT>=0||v.sunk||v.exploded; const tp=air?0:clamp(-a.acc*.0038*soft,-.045,.055), tr=air?0:clamp(vf*(a.yr||0)*.0046*soft,-.075,.075); a.p=smo(a.p,tp,7,dt); a.r=smo(a.r,tr,6,dt);
  const bmpy=air?0:Math.sin(time*23+a.j)*.0035*Math.min(1,sp/18), R=m.mesh, g=v.mesh; a.b[0]=g.rotation.x; a.b[1]=g.rotation.z; a.b[2]=g.position.y; a.live=true; g.rotation.x+=a.p; g.rotation.z+=a.r; g.position.y+=bmpy;
  const rw=.4*(s.ws||1), player=v.isPlayer; a.st=smo(a.st,sp>.6?clamp(Math.atan((a.yr||0)*s.L*.62/Math.max(2.2,sp)*(vf<0?-1:1))*1.25,-.6,.6):player?P.in.st*-.5*(typeof P.in.st==='number'?1:0):a.st*.96,12,dt); a.sp+=clamp(vf,-34*rw,34*rw)/rw*dt; a.sp%=TAU*64;
  a.wy=a.wy||[0,0,0,0]; m.wheels.forEach((w,k)=>{ const front=k&1, right=k<2?-1:1; a.wy[k]=w.position.y; w.position.y-=(w.position.x*a.r-w.position.z*a.p); w.rotation.set(a.sp,front?a.st:0,0); });
  const on=(v.driver||player)&&(a.acc<-3.2&&sp>1.2||(player&&P.in.hb)||(player&&P.in.thr<-.1&&vf>.8)||(sp<.35&&!player)); a.brk=smo(a.brk,on?1:0,20,dt); if(m.brk) m.brk.visible=a.brk>.4; if(m.hands&&m.hands.visible) m.hands.rotation.z=0; }
function animCarBack(v){ const a=v.an; if(!a||!a.live) return; a.live=false; v.mesh.rotation.x=a.b[0]; v.mesh.rotation.z=a.b[1]; v.mesh.position.y=a.b[2]; v.m.wheels.forEach((w,k)=>{ w.position.y=a.wy[k]; }); }
function animBike(v,dt){ const m=v.m; if(!m.hdOn) return; const vf=v.vx*Math.sin(v.h)+v.vz*Math.cos(v.h), a=v.an||(v.an={sp:0}); a.sp=(a.sp+clamp(vf,-14,14)/.33*dt)%(TAU*64); for(const w of m.wheels) w.rotation.x=a.sp; }

// ================= every frame =================
const ANL=[], ANC=[], asp=new THREE.Sphere();
function animPre(){ for(const p of ANL) if(p.an.live){ animBack(p); } ANL.length=0; for(const v of ANC) animCarBack(v); ANC.length=0; }
function animPost(dt){ const on=GFX.anim&&MODELS.on; if(!on){ if(ANIM.on){ ANIM.on=false; for(const p of PEOPLE) if(p.skin&&p.hdOn) animRest(p); for(const v of vehicles){ if(v.m.wheels) for(const w of v.m.wheels) w.rotation.set(0,0,0); if(v.m.brk) v.m.brk.visible=false; } } return; } ANIM.on=true;
  const cx=camera.position.x, cz=camera.position.z, cy=camera.position.y; CFR.setFromProjectionMatrix(CM4.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
  for(const p of PEOPLE){ if(!p.hdOn||!p.g.visible||!p.g.parent||(p.g.parent!==scene&&!p.g.parent.visible)) continue; const G=p.g.position, off=p.g.parent!==scene, d=off?0:Math.abs(G.x-cx)+Math.abs(G.z-cz); if(d>190) continue; anOf(p); let see=true; if(!off&&d>14){ asp.center.set(G.x,G.y+1,G.z); asp.radius=2.4; see=CFR.intersectsSphere(asp); } if(!see){ if(p.an.px!==null) p.an.px=null; continue; } animSave(p,p.an); ANL.push(p); animPerson(p,dt,p.far&&p!==dev&&d>50); }
  for(const v of vehicles){ if(!v.mesh.visible||Math.abs(v.pos.x-cx)+Math.abs(v.pos.z-cz)>170) continue; if(v.s.bike) animBike(v,dt); else if(v.m.wheels&&v.m.C){ animCar(v,dt); if(v.an&&v.an.live) ANC.push(v); } } }
// shots kick, hits jolt
{ const OS=officerShoot; officerShoot=function(o,d){ if(o.an){ o.an.kick=1; o.an.kr=7; } return OS(o,d); }; const HO=hitOfficer; hitOfficer=function(o,dmg,dx,dz){ if(o.an){ o.an.hit=1; o.an.hx=Math.random()<.5?-.8:.8; } return HO(o,dmg,dx,dz); }; const HU=hurt; hurt=function(...a){ if(dev.an&&!(P.lock>0||god()||CUT.on)){ dev.an.hit=1; dev.an.hx=Math.random()<.5?-.8:.8; } return HU(...a); }; }
mod({shot(){ if(dev.an){ dev.an.kick=1; dev.an.kr=P.weapon==='smg'||P.weapon==='rifle'||P.weapon==='lmg'?13:P.weapon==='pistol'||P.weapon==='revolver'?6:4; } }});
const gunTip=(p,out)=>{ const g=gunIn(p); if(!g) return null; const D=GUNDIM[g.userData.gun]; g.updateWorldMatrix(true,false); return out.set(0,D.mz,D.up*.6).applyMatrix4(g.matrixWorld); }; // where the muzzle really is
