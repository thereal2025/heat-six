// Heat Six · Pearson's perimeter fence comes down. A grenade, a car going up, a rocket or a missile right next to the chain link round the
// airfield knocks over the bays in reach: the panels go flat on the ground, the posts bend over at the foot, the rail comes down with them,
// and you can drive or walk through the gap. A few minutes later the airport puts it back up, but never while you or your car are in it or
// right next to it: it waits for you to move off. It is built a bay (3 m) at a time, so a gap only hides its own bays; standing, it looks
// exactly as it always did. Each player's fence is their own; online, someone else's explosion knocks it down on your side too.

// ================= the fence, a bay at a time =================
// segs: one per straight run of PXFN (js/49-pearson.js). Per bay: dn down, sd the side it fell to, tm seconds until it goes back up,
// ver how many times it has fallen (a new fall lands differently), keep a sign hangs on it (it stays up)
const PXF={segs:[],n:0,nq:0,pm:null,fm:null,pi0:null,fi0:null,dm:[],chk:0,last:null,keepAt:[[-1694,-1250.3,2.7]]};
function pxfBuild(){ const b=shp(), C='#9aa0a6';
  PXF.segs=PXFN.map(([x0,z0,x1,z1],k)=>{ const L=Math.hypot(x1-x0,z1-z0), np=Math.ceil(L/3), ux=(x1-x0)/L, uz=(z1-z0)/L, ax=Math.abs(x1-x0)>.5, c0=PX.fnc?PX.fnc[k]:null;
    const S={k,x0,z0,x1,z1,L,np,ux,uz,nx:-uz,nz:ux,ax,dn:new Uint8Array(np),sd:new Int8Array(np),tm:new Float32Array(np),ver:new Uint16Array(np),keep:new Uint8Array(np),nd:0,fq:PXF.nq,pi:[],ri:[],c0,cols:c0?[c0]:[],dirty:false};
    // the chain link: a quad per bay, with the same picture on it as the long ones it replaces
    for(let i=0;i<np;i++){ const a=i/np, b2=(i+1)/np, A=[lerp(x0,x1,a),0,lerp(z0,z1,a)], B=[lerp(x0,x1,b2),0,lerp(z0,z1,b2)];
      pxQ('fnF',A,B,[B[0],2.4,B[2]],[A[0],2.4,A[2]],[[a*L/2,0],[b2*L/2,0],[b2*L/2,1],[a*L/2,1]],null,ax?[0,0,1]:[1,0,0]); PXF.nq++; }
    // the posts every 3 m and the rail on top (a piece per bay): where each one's corners are, so a gap can leave it out
    for(let i=0;i<=np;i++){ const s=b.i.length; bq(b,lerp(x0,x1,i/np),1.25,lerp(z0,z1,i/np),.07,2.5,.07,C,pkM); S.pi.push([s,b.i.length]); }
    for(let i=0;i<np;i++){ const s=b.i.length, l=L/np, m=(i+.5)/np; bq(b,lerp(x0,x1,m),2.45,lerp(z0,z1,m),ax?l:.06,.06,ax?.06:l,C,pkM); S.ri.push([s,b.i.length]); }
    // a sign hung on the fence holds its bays up
    for(const [kx,kz,kw] of PXF.keepAt){ const dx=kx-x0, dz=kz-z0, t=dx*ux+dz*uz; if(Math.abs(dx*S.nx+dz*S.nz)>1.5||t<-kw||t>L+kw) continue; for(let i=0;i<np;i++) if((i+1)*L/np>t-kw&&i*L/np<t+kw) S.keep[i]=1; }
    return S; });
  PXF.pm=pxFlush('fnF',PXM.fn,PX.near); PXF.fm=pxMesh(b,MULTI,PX.g);
  if(PXF.pm) PXF.pi0=PXF.pm.geometry.index.array.slice(); if(PXF.fm) PXF.fi0=PXF.fm.geometry.index.array.slice(); }

// ================= the walls you bump into: the standing runs keep theirs, a gap has none =================
function pxfColAdd(c){ for(let i=Math.floor(c.minx/CELL);i<=Math.floor(c.maxx/CELL);i++) for(let j=Math.floor(c.minz/CELL);j<=Math.floor(c.maxz/CELL);j++){ const k=(i+100)*1000+j+100; if(!COL.has(k)) COL.set(k,[]); const A=COL.get(k); if(!A.includes(c)) A.push(c); } }
function pxfColDel(c){ for(let i=Math.floor(c.minx/CELL);i<=Math.floor(c.maxx/CELL);i++) for(let j=Math.floor(c.minz/CELL);j<=Math.floor(c.maxz/CELL);j++){ const A=COL.get((i+100)*1000+j+100); if(!A) continue; const q=A.indexOf(c); if(q>=0) A.splice(q,1); } }
function pxfCols(S){ for(const c of S.cols) pxfColDel(c); S.cols.length=0;
  if(!S.nd){ if(S.c0){ pxfColAdd(S.c0); S.cols.push(S.c0); } return; } /* all standing again: its own wall back, just as it was */
  const bl=S.L/S.np, ex=S.ax?0:.1, ez=S.ax?.1:0; let i=0;
  while(i<S.np){ if(S.dn[i]){ i++; continue; } let j=i; while(j<S.np&&!S.dn[j]) j++;
    const xa=i?S.x0+S.ux*i*bl:S.x0, za=i?S.z0+S.uz*i*bl:S.z0, xb=j<S.np?S.x0+S.ux*j*bl:S.x1, zb=j<S.np?S.z0+S.uz*j*bl:S.z1;
    S.cols.push(addCollider(Math.min(xa,xb)-ex,Math.max(xa,xb)+ex,Math.min(za,zb)-ez,Math.max(za,zb)+ez,2.5,true)); i=j; } }

// ================= what you see: the standing bays left out of the fence, the fallen ones on the ground =================
function pxfHide(){ const pm=PXF.pm, fm=PXF.fm; if(!pm||!fm) return; const PA=pm.geometry.index.array, FA=fm.geometry.index.array; PA.set(PXF.pi0); FA.set(PXF.fi0);
  for(const S of PXF.segs){ if(!S.nd) continue;
    for(let i=0;i<S.np;i++){ if(!S.dn[i]) continue; const q=(S.fq+i)*6; PA.fill(0,q,q+6); FA.fill(0,S.ri[i][0],S.ri[i][1]); if(i>0&&S.dn[i-1]) FA.fill(0,S.pi[i][0],S.pi[i][1]); } } /* (the posts at either end of a gap stay up) */
  pm.geometry.index.needsUpdate=true; fm.geometry.index.needsUpdate=true; }
function pxfDown(){ for(const m of PXF.dm){ if(m.parent) m.parent.remove(m); m.geometry.dispose(); } PXF.dm.length=0; if(!PXF.n) return;
  const b=shp(), MC='#9aa0a6', CC=['#8e8b84','#6d6a64','#5d6166'];
  for(const S of PXF.segs){ if(!S.nd) continue; const bl=S.L/S.np, N=S.ax?[0,.8,.6]:[.6,.8,0]; /* lit mostly like the standing fence, so it reads as the same grey wire (straight up, it glares white in the sun) */
    for(let i=0;i<S.np;i++){ if(!S.dn[i]) continue; const R=seedR(S.k*7919+i*104729+S.ver[i]*31+1), s=S.sd[i]||1, t0=i*bl, t1=t0+bl, sh=(R()-.5)*.9;
      const at=(t,f,y)=>[S.x0+S.ux*t+S.nx*s*f,y,S.z0+S.uz*t+S.nz*s*f];
      // the panel, flat on the ground: its foot along the line, a crumple part way, the top edge out where it landed
      const A0=at(t0,.04+R()*.2,.05), B0=at(t1,.04+R()*.2,.05), A1=at(t0+sh*.4,.9+R()*.4,.18+R()*.32), B1=at(t1+sh*.4,.9+R()*.4,.18+R()*.32), A2=at(t0+sh,2.15+R()*.3,.07+R()*.12), B2=at(t1+sh,2.15+R()*.3,.07+R()*.12), u0=t0/2, u1=t1/2;
      pxQ('fnD',A0,B0,B1,A1,[[u0,0],[u1,0],[u1,.5],[u0,.5]],null,N); pxQ('fnD',A1,B1,B2,A2,[[u0,.5],[u1,.5],[u1,1],[u0,1]],null,N);
      rod(b,[A2[0],A2[1]+.03,A2[2]],[B2[0],B2[1]+.03,B2[2]],.03,MC,pkM,4);
      // a post bent over at its foot (its footing cracked) between two fallen bays
      if(i>0&&S.dn[i-1]){ const F=at(t0,0,0), K=at(t0+(R()-.5)*.2,.08+R()*.2,.3+R()*.5), T=at(t0+sh*.6,1.9+R()*.4,.07); rod(b,F,K,.035,MC,pkM,4); rod(b,K,T,.035,MC,pkM,4); bq(b,F[0],.07,F[2],.26+R()*.12,.14,.26+R()*.12,CC[0],pkB); }
      // bits of concrete thrown about
      if(R()<.55){ const q=at(t0+R()*bl,(R()-.35)*3,0), w=.1+R()*.24; bq(b,q[0],w*.3,q[2],w,w*.6,w*(.6+R()*.6),CC[R()*3|0],pkB); } } }
  for(const m of [pxFlush('fnD',PXM.fn,PX.near),pxMesh(b,MULTI,PX.near)]) if(m) PXF.dm.push(m); }
function pxfApply(){ for(const S of PXF.segs) if(S.dirty){ S.dirty=false; pxfCols(S); } pxfHide(); pxfDown(); }

// ================= an explosion near it =================
// R: the blast's size (a grenade 10, a car 9, a missile 12). It reaches about half that sideways, less the higher up it went off.
function pxfBoom(x,y,z,R){ if(!PX.ready||!PXF.segs.length||!PXF.pm||!isFinite(x)||!isFinite(z)) return 0; if(x<-2050||x>-1040||z<-1850||z>-1235) return 0;
  R=clamp(+R||9,3,16); const up=(isFinite(y)?y:1)-groundAt(x,z); if(up>7) return 0;
  const reach=clamp(R*.5,3.5,7)-Math.max(0,up-2.4); if(reach<2.5) return 0;
  const T=rnd(180,300), hits=[]; let n=0;
  for(const S of PXF.segs){ const dx=x-S.x0, dz=z-S.z0, t=dx*S.ux+dz*S.uz, c=dx*S.nx+dz*S.nz, d=Math.abs(c); if(d>=reach||t<-reach||t>S.L+reach) continue;
    const w=Math.max(3,Math.sqrt(reach*reach-d*d)), bl=S.L/S.np, i0=Math.max(0,Math.ceil((t-w)/bl-.5)), i1=Math.min(S.np-1,Math.floor((t+w)/bl-.5)), s=d<.3?(Math.random()<.5?-1:1):c>0?-1:1;
    for(let i=i0;i<=i1;i++){ if(S.keep[i]) continue; S.tm[i]=Math.max(S.tm[i],T); if(S.dn[i]) continue;
      S.dn[i]=1; S.sd[i]=s; S.ver[i]++; S.nd++; PXF.n++; n++; S.dirty=true; if(n%2) hits.push([S.x0+S.ux*(i+.5)*bl,S.z0+S.uz*(i+.5)*bl,S.nx*s,S.nz*s]); } }
  if(!n) return 0; pxfApply();
  if(HSA()) try{ HSAudio.impact('metal',{x,z},1); }catch(e){}
  for(const [hx,hz,fx,fz] of hits.slice(0,5)){ if(FXQ){ fxBits(hx,1.2,hz,'stone',fx*4,fz*4); fxDust(hx,.1,hz,8); } else puff(hx,.6,hz); }
  return n; }

// ================= back up again, a few minutes later, once nobody's in the way =================
const pxfNear=(S,i,j,x,z,m)=>{ const dx=x-S.x0, dz=z-S.z0, t=dx*S.ux+dz*S.uz, bl=S.L/S.np; return Math.abs(dx*S.nx+dz*S.nz)<m&&t>i*bl-m&&t<j*bl+m; };
function pxfClear(S,i,j){ if(pxfNear(S,i,j,P.x,P.z,7)) return false; const pp=playerPos(); if(pxfNear(S,i,j,pp.x,pp.z,7)) return false;
  for(const v of [P.car,PXF.last,typeof devCar!=='undefined'?devCar:null]) if(v&&!v.removed&&v.pos&&pxfNear(S,i,j,v.pos.x,v.pos.z,7)) return false; /* you, the car you're in, the last one you left, your own */
  for(const v of vehicles) if(!v.removed&&v.pos&&!((v.pos.y||0)>6)&&pxfNear(S,i,j,v.pos.x,v.pos.z,2+((v.s&&v.s.L)||4.5)/2)) return false; /* and no car parked across it */
  return true; }
function pxfTick(dt){ if(!PXF.n) return; for(const S of PXF.segs) if(S.nd) for(let i=0;i<S.np;i++) if(S.dn[i]&&S.tm[i]>0) S.tm[i]=Math.max(0,S.tm[i]-dt);
  PXF.chk-=dt; if(PXF.chk>0) return; PXF.chk=.5; let ch=false;
  for(const S of PXF.segs){ if(!S.nd) continue; let i=0;
    while(i<S.np){ if(!S.dn[i]){ i++; continue; } let j=i, due=true; while(j<S.np&&S.dn[j]){ if(S.tm[j]>0) due=false; j++; } /* a gap goes back up all at once */
      if(due&&pxfClear(S,i,j)){ for(let q=i;q<j;q++) S.dn[q]=0; S.nd-=j-i; PXF.n-=j-i; S.dirty=true; ch=true; } i=j; } }
  if(ch) pxfApply(); }

// ================= the module =================
const PXFM=mod({
  update(dt){ if(P.car) PXF.last=P.car; pxfTick(dt); },
  boom(x,y,z,R){ pxfBoom(x,y,z,R); }
});
// online: someone else's explosion (their 'bm' message) knocks it down on your side too
if(typeof netBoom==='function'){ const NB=netBoom; netBoom=function(m){ NB(m); try{ if(m) pxfBoom(+m.x,+m.y||1,+m.z,+m.R||9); }catch(e){} }; }
