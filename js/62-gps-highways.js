// Heat Six · The GPS takes the highways. In a car, when a trip is quicker on the Gardiner, the DVP, the 401 or the 427, the gold line goes
// up an on-ramp, along the deck the legal way (on the side of the ring you're on) and down an exit, and the panel top right says
// "Take the on-ramp", "Exit at Bloor St E in 400 m", "Keep going on the 427 South". On foot it never uses them.
// How: the plain street search in 06-wanted-mission-gps.js still runs exactly as before. Its costs from you to every crossing give the cost
// to every on-ramp; the deck counts for half its length (you go about twice as fast up there), the ramps for a bit less than they measure.
// One more search, the same small size, runs from every exit you could reach to the destination, and the two totals are compared: the
// highway route is only used when it's clearly quicker. Both run when the GPS re-plans (four times a second), never every frame.
const GHW={F:2,RF:1.4,PEN:30,R:[],on:[],off:[],stubs:[],plan:null,hw:false,tx:1e9,tz:1e9,
  d:new Float64Array(GN),p:new Int32Array(GN),dn:new Uint8Array(GN),d1:new Float64Array(GN),p1:new Int32Array(GN),dn1:new Uint8Array(GN),sx:new Int16Array(GN),sl:new Int8Array(GN),xc:null,xt:null,xf:[],nq:{},aq:{},q:{}};
// the highway you're on, the way you're going: "Gardiner East", "DVP North", "401 West", "427 South"
function ghwName(s,sd){ const T=HWY.L, g=hwLeg(((s%T)+T)%T), w=sd>0?g.up:g.dn;
  return ({'Gardiner Expy':'Gardiner','Don Valley Pkwy':'DVP','Hwy 401':'401','Hwy 427':'427'}[g.nm]||g.nm)+' '+w[0]+w.slice(1).toLowerCase(); }
// metres along one side of the ring from a to b, driving the legal way (sd +1 with s, -1 against it)
function ghwD(sd,a,b){ const L=HWY.L; const d=((b-a)*sd)%L; return d<0?d+L:d; }
// turning from heading a to heading b (x is east and z is south, so a positive cross is a right turn)
const ghwTurn=(a,b)=>a[0]*b[1]-a[1]*b[0]>0?'right':'left';
// a street as a line: ns (runs north-south) at c, a place on it is v (its z, or its x if it runs east-west); ends: the grid crossings it reaches
function ghwLineS(S){ const ns=S.a[0]===S.b[0];
  return {a:S.a,b:S.b,ns,c:ns?S.x:S.z,v:ns?S.z:S.x,ends:[{n:S.a,v:ns?S.a[1]*CELL:S.a[0]*CELL},{n:S.b,v:ns?S.b[1]*CELL:S.b[0]*CELL}],nm:ns?nsName(S.a[0]):ewName(S.a[1],S.x)}; }
// the streets out of the city to the 401 and the 427 (and on past them): they reach the grid at its edge
for(const e of HWY.ext){ const ns=e.ns, c=ns?(e.x0+e.x1)/2:(e.z0+e.z1)/2; let lo=ns?e.z0:e.x0;
  for(const a of HWY.ar||[]) if(a.ns===ns&&Math.abs(a.c-c)<1) lo=Math.min(lo,ns?a.z0:a.x0);
  GHW.stubs.push({e,ns,c,lo,vn:ns?JMIN*CELL:IMIN*CELL,n:ns?[Math.round(c/CELL),JMIN]:[IMIN,Math.round(c/CELL)],nm:e.nm}); }
function ghwStub(x,z){ for(const t of GHW.stubs){ const a=t.ns?x:z, v=t.ns?z:x; if(Math.abs(a-t.c)<14&&v>t.lo-14&&v<t.vn) return {e:t.e,ns:t.ns,c:t.c,v,ends:[{n:t.n,v:t.vn}],nm:t.nm}; } return null; }
function ghwLine(x,z){ const t=ghwStub(x,z); if(t) return t; if(x<IMIN*CELL-10||x>IMAX*CELL+10||z<JMIN*CELL-10||z>JMAX*CELL+10) return null;
  const S=nearRoad(x,z); return S.off>14?null:ghwLineS(S); }
const ghwSame=(A,B)=>A.e||B.e?A.e===B.e:A.a[0]===B.a[0]&&A.a[1]===B.a[1]&&A.b[0]===B.b[0]&&A.b[1]===B.b[1];
const ghwPt=(L,v)=>L.ns?[L.c,v]:[v,L.c];
const ghwAx=(L,sg)=>L.ns?[0,sg]:[sg,0];
// every ramp, once: its line to draw, where it meets a street, and the ways between there and the grid's crossings
{ for(const r of HWY.ramps){ const A=r.pts, n=A.length, on=r.kind==='on', E=on?A[0]:A[n-1], F=on?A[Math.min(2,n-1)]:A[Math.max(0,n-3)];
    let hx=on?F.x-E.x:E.x-F.x, hz=on?F.z-E.z:E.z-F.z; const hl=hyp(hx,hz)||1; hx/=hl; hz/=hl;
    const line=ghwLine(E.x,E.z); if(!line) continue;
    const pts=[]; let lt=-99; for(let k=0;k<n;k++){ const p=A[k]; if(k===n-1||p.t-lt>=6){ pts.push([p.x,p.z,p.t]); lt=p.t; } }
    const R={r,on,sd:r.side,L:r.L,pts,E,h:[hx,hz],line,p:ghwPt(line,line.v),nm:r.nm,no:r.no,links:[]}, lat=hyp(E.x-R.p[0],E.z-R.p[1]);
    if(on){ R.sJ=A[n-1].s; R.hw=ghwName(R.sJ,r.side); }
    else { R.sL=A[0].s; R.tN=0; for(const p of A){ if(!p.att) break; R.tN=p.t; } }
    for(const e of line.ends){ const sg=on?Math.sign(line.v-e.v):Math.sign(e.v-line.v); if(!sg) continue;
      const u=ghwAx(line,sg), d=dirIx(u[0],u[1]), dot=u[0]*hx+u[1]*hz; if(dot<-.5||(!line.e&&!legalDir(e.n[0],e.n[1],d))) continue;
      R.links.push(ghwLink(R,u,{n:e.n,d,c:Math.abs(line.v-e.v)+(dot>.7?0:TURN)+lat})); }
    (on?GHW.on:GHW.off).push(R); GHW.R.push(R); }
  GHW.xc=new Float64Array(GHW.off.length); GHW.xt=new Float64Array(GHW.off.length); }
// which way you turn between the street (heading u) and the ramp, and which side of the street the on-ramp is on
function ghwLink(R,u,lk){ const h=R.h, dot=u[0]*h[0]+u[1]*h[1];
  lk.turn=dot>.7?'':R.on?ghwTurn(u,h):ghwTurn(h,u);
  lk.side=lk.turn||(u[0]*(R.E.z-R.p[1])-u[1]*(R.E.x-R.p[0])>=0?'right':'left'); return lk; }
// where a car is on the highways: on a ramp {R,t} (t metres down it), on the deck {sd,s}, or neither (null).
// Where a ramp still runs alongside the deck (splitting off, merging, the weaving lane on the 427) that counts as the deck: an exit can still be taken from there.
function ghwWhere(x,z,y){
  if(GHW.plan) for(const R of GHW.plan) if(R.on&&hyp(x-R.E.x,z-R.E.z)<12&&Math.abs(y-R.E.y)<2.6) return {R,t:0}; // turning off the street into the on-ramp you're headed for
  if(!hwNearHw(x,z)) return null; const n=hwNear(x,z,GHW.nq); if(n.d>2) return null; let best=null, bo=1e9, att=0;
  for(const R of GHW.R){ const r=R.r; if(n.s<r.sMin-1||n.s>r.sMax+1) continue; const a=hwRampAt(r,n.s,GHW.aq); if(!a) continue;
    const off=Math.abs(n.o-a.o); if(off>r.w+1||Math.abs(a.y-y)>2.6) continue;
    if((a.hide||a.y<1)&&!(GHW.plan&&GHW.plan.includes(R))) continue; // down at street level it only counts as the ramp if that's the way you're going
    if(a.att){ att=r.side; continue; }
    if(off<bo){ bo=off; best=R; } }
  if(best) return {R:best,t:clamp((n.s-best.r.s0)*best.r.dir,0,best.L)};
  if((att||Math.abs(n.o)<=10.6)&&y>HWY.H-2.5) return {sd:att||(n.o>=0?1:-1),s:n.s};
  return null; }
// the deck's line from s0, D metres the legal way, down the middle of that side; a and b: metres left off the start and the end,
// so the line slants in from an on-ramp and out to an exit instead of stepping sideways
function ghwDeck(add,sd,s0,D,a,b){ const L=HWY.L, q=GHW.q, e=D-b; let u=a; if(e<a) return;
  for(let n=0;n<4000;n++){ const s=((s0+sd*u)%L+L)%L; hwAt(s,sd*4.6,q); add(q.x,q.z); if(u>=e-.01) break;
    const g=hwLeg(sd>0?s:((s-.01)%L+L)%L); let st=8; if(!g.k){ let rem=sd>0?g.s+g.len-s:s-g.s; if(rem<0) rem+=L; st=rem>.5?Math.min(30,rem):8; } u=Math.min(e,u+st); } }
// a search of the grid with a car's rules, the same costs as gpsRoute's, from the seeds already in D (Pv: where each state was reached from).
// goal: the states that reach the destination, and what each still has to add; with it, the search stops as soon as nothing left can beat the best of them
function ghwSearch(D,Pv,Dn,goal){ gHN=0; for(let q=0;q<GN;q++) if(D[q]<1e9) gPush(D[q],q); let bound=1e9;
  for(;;){ let k=-1, b=1e9; while(gHN){ const q=gHI[0], c=gHK[0]; gPop(); if(Dn[q]||c!==D[q]) continue; k=q; b=c; break; } if(k<0||b>bound) break; Dn[k]=1;
    if(goal) for(let g=0;g<goal.length;g+=2) if(goal[g]===k&&b+goal[g+1]<bound) bound=b+goal[g+1];
    const din=k&3, nn=k>>2, i=Math.floor(nn/GH)+IMIN, j=nn%GH+JMIN;
    for(let d=0;d<4;d++){ if(d===(din^1)) continue; const ni=i+DIRS[d][0], nj=j+DIRS[d][1]; if(!validNode(ni,nj)||!legalDir(i,j,d)) continue;
      const c=b+CELL/roadSpeed(i,j,d)+(d!==din?TURN:0)+tieBias(i,j,d), q=sid(ni,nj,d); if(c<D[q]){ D[q]=c; Pv[q]=k; gPush(c,q); } } } }
const ghwClear=(D,Pv,Dn)=>{ D.fill(1e9); Pv.fill(-1); Dn.fill(0); };
const ghwNode=k=>{ const nn=k>>2; return [(Math.floor(nn/GH)+IMIN)*CELL,(nn%GH+JMIN)*CELL]; };
// the instructions along a route, the way gpsRoute makes them: the street turns in the stretches listed in scan, a U-turn if you face the wrong way, then arriving
function ghwFinish(pts,man,scan,iT,Tx,Tz,tx,tz,fx,fz,ut,o){
  const cum=[0]; for(let k=1;k<pts.length;k++) cum.push(cum[k-1]+hyp(pts[k][0]-pts[k-1][0],pts[k][1]-pts[k-1][1]));
  const dir=k=>{ const dx=pts[k+1][0]-pts[k][0], dz=pts[k+1][1]-pts[k][1], l=hyp(dx,dz)||1; return [dx/l,dz/l]; };
  if(ut&&pts.length>1){ const a=dir(0); if(a[0]*fx+a[1]*fz<-.5) man.push({k:0,type:'uturn',street:''}); }
  for(const [k0,k1] of scan) for(let k=Math.max(1,k0);k<k1&&k<pts.length-1;k++){ const a=dir(k-1), b=dir(k), dot=a[0]*b[0]+a[1]*b[1]; if(dot>.7) continue;
    const cr=a[0]*b[1]-a[1]*b[0], street=Math.abs(b[1])>Math.abs(b[0])?nsName(Math.round(pts[k][0]/CELL)):ewName(Math.round(pts[k][1]/CELL),pts[k][0]+b[0]*40);
    man.push({k,type:dot<-.7?'uturn':cr>0?'right':'left',street}); }
  let side=''; if(hyp(tx-Tx,tz-Tz)>3&&iT>0){ const a=dir(iT-1), cr=a[0]*(tz-Tz)-a[1]*(tx-Tx); side=cr>0?'right':'left'; }
  man.push({k:iT,type:'arrive',side}); man.sort((a,b)=>a.k-b.k);
  return Object.assign({pts,cum,man},o); }
// The route from (sx,sz) to (tx,tz) for a car: the highway one when that's quicker, or (out on a street past the edge of the grid) the street one
// from where you really are; null keeps what gpsRoute found. It runs right after gpsRoute, using what its search left behind.
function ghwRoute(sx,sz,hd,tx,tz){
  const car=P.car; if(!car||hyp(car.pos.x-sx,car.pos.z-sz)>1) return null;
  if(typeof ST!=='undefined'&&ST.m&&ST.m.id==='sixty') return null; // Sixty in a Forty has its own way through the streets
  if(typeof NET!=='undefined'&&NET.wpt&&NET.job&&NET.job.kind==='race') return null; // and so does an online race, corner to corner
  const L=HWY.L, F=GHW.F, RF=GHW.RF, fx=Math.sin(hd), fz=Math.cos(hd), W=ghwWhere(sx,sz,car.pos.y||0);
  if(!W&&hyp(tx-sx,tz-sz)<45) return null; // it's right there (up on a highway it isn't: you still have to get down)
  const S=nearRoad(sx,sz), T=nearRoad(tx,tz), SL=ghwLineS(S), TL=ghwLineS(T), Ss=W?null:ghwStub(sx,sz), Ts=ghwStub(tx,tz), TT=Ts||TL;
  const pen=d=>DIRS[d][0]*fx+DIRS[d][1]*fz<-.5?UTURN:0, td=dirIx(T.b[0]-T.a[0],T.b[1]-T.a[1]), tX=Ts?Math.abs(Ts.v-Ts.ends[0].v):0;
  const goal=[]; for(const [n,d] of [[T.a,td],[T.b,td^1]]){ if(!legalDir(n[0],n[1],d)) continue; const leg=hyp(n[0]*CELL-T.x,n[1]*CELL-T.z); for(let din=0;din<4;din++) if(din!==(d^1)) goal.push(sid(n[0],n[1],din),leg+(din!==d?TURN:0)); }
  const toT=D=>{ let b=1e9, bk=-1; for(const [n,d] of [[T.a,td],[T.b,td^1]]){ if(!legalDir(n[0],n[1],d)) continue; const leg=hyp(n[0]*CELL-T.x,n[1]*CELL-T.z);
      for(let din=0;din<4;din++){ if(din===(d^1)) continue; const k=sid(n[0],n[1],din), c=D[k]+leg+(din!==d?TURN:0); if(c<b){ b=c; bk=k; } } } return [b+tX,bk]; };
  // 1. the streets only: what gpsRoute's route costs (the same sums), or out on a stub, a search from the stub itself
  let G=gDist, GP=gPrev, street=1e9, sAlong=false;
  if(!W&&Ss){ const e=Ss.ends[0], sg=Math.sign(e.v-Ss.v)||1, u=ghwAx(Ss,sg), d=dirIx(u[0],u[1]); G=GHW.d1; GP=GHW.p1; ghwClear(G,GP,GHW.dn1);
    G[sid(e.n[0],e.n[1],d)]=Math.abs(Ss.v-e.v)+pen(d); ghwSearch(G,GP,GHW.dn1); street=toT(G)[0];
    if(Ts&&Ts.e===Ss.e){ const u2=ghwAx(Ss,Math.sign(Ts.v-Ss.v)||1), c=Math.abs(Ts.v-Ss.v)+pen(dirIx(u2[0],u2[1])); if(c<street){ street=c; sAlong=true; } } }
  else if(!W){ street=toT(gDist)[0];
    if(S.a[0]===T.a[0]&&S.a[1]===T.a[1]&&S.b[0]===T.b[0]&&S.b[1]===T.b[1]){ const s0=dirIx(S.b[0]-S.a[0],S.b[1]-S.a[1]), al=(T.x-S.x)*(S.b[0]-S.a[0])+(T.z-S.z)*(S.b[1]-S.a[1]), d=al>=0?s0:s0^1;
      if(legalDir(S.a[0],S.a[1],d)) street=Math.min(street,Math.abs(al)+pen(d)); } }
  // 2. the cheapest way to the top of every exit
  const OFF=GHW.off, xc=GHW.xc, xt=GHW.xt, xf=GHW.xf; xc.fill(1e9); xt.fill(0);
  const along=(R,cj,f)=>{ OFF.forEach((X,i)=>{ if(X.sd!==R.sd) return; const c=cj+ghwD(X.sd,R.sJ,X.sL)/F+X.L/RF; if(c<xc[i]){ xc[i]=c; xt[i]=0; xf[i]=f; } }); };
  if(!W){ for(const R of GHW.on){ let ce=1e9, how=null;
      for(const lk of R.links){ const n=lk.n; for(let din=0;din<4;din++){ if(din===(lk.d^1)) continue; const k=sid(n[0],n[1],din); if(G[k]>=1e9) continue;
          const c=G[k]+(din!==lk.d?TURN:0)+lk.c; if(c<ce){ ce=c; how={k,lk}; } } }
      const fr=Ss||SL; if(ghwSame(fr,R.line)){ const sg=Math.sign(R.line.v-fr.v); if(sg){ const u=ghwAx(fr,sg), d=dirIx(u[0],u[1]), dot=u[0]*R.h[0]+u[1]*R.h[1]; // already on that street
          if(dot>=-.5&&(fr.e||legalDir(fr.a[0],fr.a[1],d))){ const c=Math.abs(R.line.v-fr.v)+pen(d)+(dot>.7?0:TURN)+hyp(R.E.x-R.p[0],R.E.z-R.p[1]); if(c<ce){ ce=c; how={fr,lk:ghwLink(R,u,{})}; } } } }
      if(ce<1e9) along(R,ce+R.L/RF+GHW.PEN,{R,how}); } }
  else if(W.R&&W.R.on) along(W.R,(W.R.L-W.t)/RF,{R:W.R});
  else if(W.R){ const i=OFF.indexOf(W.R); xc[i]=(W.R.L-W.t)/RF; xt[i]=W.t; xf[i]={}; }
  else OFF.forEach((X,i)=>{ if(X.sd!==W.sd) return; const ahead=ghwD(X.sd,W.s,X.sL), past=L-ahead; xf[i]={}; // where it splits off but before the barrier between: you can still take it
      if(past<=X.tN){ xc[i]=(X.L-past)/RF; xt[i]=past; } else { xc[i]=ahead/F+X.L/RF; xt[i]=0; } });
  // 3. from the bottom of every exit to the destination: one more search of the grid, started from all of them at once.
  // Not even that if no exit could win: as the crow flies from its bottom, at the quickest street speed, it already costs too much.
  const thr=W?1e9:GHW.hw?street*1.05+10:street*.97-15, Tp=ghwPt(TT,TT.v); let lb=1e9;
  OFF.forEach((X,i)=>{ if(xc[i]<1e9) lb=Math.min(lb,xc[i]+Math.min(hyp(X.p[0]-T.x,X.p[1]-T.z),hyp(X.p[0]-Tp[0],X.p[1]-Tp[1]))/1.3); });
  const D=GHW.d, Pv=GHW.p; ghwClear(D,Pv,GHW.dn); let any=false;
  if(lb<thr) OFF.forEach((X,i)=>{ if(xc[i]>=1e9) return; any=true; X.links.forEach((lk,li)=>{ const k=sid(lk.n[0],lk.n[1],lk.d), c=xc[i]+lk.c; if(c<D[k]){ D[k]=c; GHW.sx[k]=i; GHW.sl[k]=li; } }); });
  let best=1e9, bestK=-1, direct=null;
  if(any){ ghwSearch(D,Pv,GHW.dn,goal); [best,bestK]=toT(D);
    OFF.forEach((X,i)=>{ if(xc[i]>=1e9||!ghwSame(X.line,TT)) return; const sg=Math.sign(TT.v-X.line.v); if(!sg) return; // the exit comes down on the destination's own street
      const u=ghwAx(TT,sg), d=dirIx(u[0],u[1]), dot=u[0]*X.h[0]+u[1]*X.h[1]; if(dot<-.5||(!TT.e&&!legalDir(TT.a[0],TT.a[1],d))) return;
      const c=xc[i]+Math.abs(TT.v-X.line.v)+(dot>.7?0:TURN)+hyp(X.E.x-X.p[0],X.E.z-X.p[1]); if(c<best){ best=c; direct={i,lk:ghwLink(X,u,{})}; } }); }
  const pts=[], add=(x,z)=>{ const l=pts[pts.length-1]; if(!l||hyp(l[0]-x,l[1]-z)>.5) pts.push([x,z]); }, man=[], scan=[], q=GHW.q;
  const st0=W?'':Ss?Ss.nm:S.a[0]===S.b[0]?nsName(S.a[0]):ewName(S.a[1],S.x); GHW.last={street,hw:best};
  // only when it's clearly quicker (and once it's on, it stays on unless the streets get clearly quicker)
  if(best>=1e9||best>=thr){
    if(W||!Ss||street>=1e9) return null;
    // out past the grid on a street: the street route from where you are, along it to the grid (or straight to the destination on it)
    add(...ghwPt(Ss,Ss.v)); let Tx=T.x, Tz=T.z;
    if(sAlong) [Tx,Tz]=ghwPt(Ts,Ts.v); else { const ch=[]; for(let k=toT(G)[1];k>=0;k=GP[k]) ch.push(k); for(let j=ch.length-1;j>=0;j--) add(...ghwNode(ch[j])); }
    add(Tx,Tz); const iT=pts.length-1; scan.push([1,iT]); if(hyp(tx-Tx,tz-Tz)>2) add(tx,tz);
    return ghwFinish(pts,man,scan,iT,Tx,Tz,tx,tz,fx,fz,true,{street0:st0,hw:false,cost:street}); }
  // 4. the highway route: its points, and the instructions along it
  const ramp=(R,t0)=>{ if(t0>0){ hwRampPt(R.r,t0,q); add(q.x,q.z); } for(const p of R.pts) if(p[2]>=t0+(t0>0?.5:0)) add(p[0],p[1]); };
  let xi, li=-1; const ch2=[]; if(direct) xi=direct.i; else { let ks=bestK; for(let k=bestK;k>=0;k=Pv[k]){ ch2.push(k); ks=k; } xi=GHW.sx[ks]; li=GHW.sl[ks]; }
  const X=OFF[xi], f=xf[xi], plan=[X], sd=X.sd; let s0=0, hw0='';
  if(!W){ const R=f.R, how=f.how; plan.push(R); s0=R.sJ;
    if(how.fr) add(...ghwPt(how.fr,how.fr.v));
    else { if(Ss) add(...ghwPt(Ss,Ss.v)); else add(S.x,S.z); const ch=[]; for(let k=how.k;k>=0;k=GP[k]) ch.push(k); for(let j=ch.length-1;j>=0;j--) add(...ghwNode(ch[j])); }
    add(R.p[0],R.p[1]); const kr=pts.length-1; scan.push([1,kr]); man.push({k:kr,type:'ramp',turn:how.lk.turn,side:how.lk.side,hw:R.hw});
    ramp(R,0); hw0=R.hw; }
  else if(W.R&&W.R.on){ plan.push(W.R); s0=W.R.sJ; ramp(W.R,W.t); hw0=W.R.hw; }
  else if(!W.R){ s0=W.s; hw0=ghwName(W.s,W.sd); }
  if(W&&W.R&&!W.R.on) ramp(X,W.t); // on the way down the exit already
  else { if(!(xt[xi]>0)){ const D=ghwD(sd,s0,X.sL), m=Math.min(20,D/2); ghwDeck(add,sd,s0,D,W&&!W.R?0:m,m); } const kx=pts.length; ramp(X,xt[xi]); man.push({k:Math.min(kx,pts.length-1),type:'exit',nm:X.nm,no:X.no,hw:hw0}); }
  add(X.p[0],X.p[1]); const kp=pts.length-1, lk=direct?direct.lk:X.links[li]; if(lk.turn) man.push({k:kp,type:lk.turn,street:X.line.nm});
  let Tx=T.x, Tz=T.z; if(direct) [Tx,Tz]=ghwPt(TT,TT.v); else for(let j=ch2.length-1;j>=0;j--) add(...ghwNode(ch2[j]));
  add(Tx,Tz); const iT=pts.length-1; scan.push([kp+1,iT]); if(hyp(tx-Tx,tz-Tz)>2) add(tx,tz);
  GHW.plan=plan;
  return ghwFinish(pts,man,scan,iT,Tx,Tz,tx,tz,fx,fz,!W||!W.R,{street0:st0,hw:true,cost:best,street}); }
// in a car, swap in the highway route when that's quicker; on foot, nothing changes
{ const o=gpsRoute; gpsRoute=function(sx,sz,hd,tx,tz,car){ const r=o(sx,sz,hd,tx,tz,car);
    if(hyp(tx-GHW.tx,tz-GHW.tz)>60){ GHW.tx=tx; GHW.tz=tz; GHW.hw=false; GHW.plan=null; } // a new destination: start fresh
    let h=null; if(car) try{ h=ghwRoute(sx,sz,hd,tx,tz); }catch(e){ console.error(e); h=null; }
    GHW.hw=!!(h&&h.hw); if(!GHW.hw) GHW.plan=null; return h||r; }; }
// the panel top right: the on-ramp and the exit, in the same style as the turns
GPSI.ramp='<path d="M14 36V25c0-6 5-11 14-15"/><path d="M20 9h9v9"/>';
GPSI.exit='<path d="M13 36V5" stroke-opacity=".38"/><path d="M13 29c0-7 5-12 14-16"/><path d="M19 12h9v9"/>';
{ const o=gpsHud; gpsHud=function(){ const r=GPS.route, m=r&&r.man&&r.man[0];
    if(GPS.wrong||!m||(m.type!=='ramp'&&m.type!=='exit')) return o();
    const el=$('gps'), pp=playerPos(), base=r.pts.length>1?hyp(r.pts[1][0]-pp.x,r.pts[1][1]-pp.z)-r.cum[1]:0, d=m.k?Math.max(0,r.cum[m.k]+base):0; let icon, txt, sub;
    if(m.type==='ramp'){ icon=m.turn||'ramp'; txt=d<30?'Take the on-ramp now':'Take the on-ramp in '+fmtD(d); sub=(m.side==='left'?'On the left':'On the right')+', to the '+m.hw; }
    else { icon='exit'; txt=d<40?`Exit at ${m.nm} now`:`Exit at ${m.nm} in ${fmtD(d)}`; sub=d>700&&m.hw?'Keep going on the '+m.hw:`Exit ${m.no}, on the right`; }
    if(!P.gpsTip){ P.gpsTip=true; toast('GPS: follow the gold line. Turns show top right.','gold'); }
    el.hidden=false; el.classList.remove('wrong');
    if(icon!==gpsIcon){ gpsIcon=icon; $('gpsi').innerHTML=GPSI[icon]; }
    $('gpsT').textContent=txt; $('gpsS').textContent=sub; }; }
