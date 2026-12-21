// Heat Six · Highways. The Gardiner, the Don Valley Parkway, the 401 and the 427 make one raised ring round the city, 10.4 m up,
// with exits down to the streets, green signs, lights, concrete barriers, real piers under every deck, and their own traffic.
// Cars and people can be up on a deck or down under it: rampH(x,z,y) gives the floor nearest below y, and the barriers stop things at their own height.
// The ring: s = metres along it (0 at the Gardiner's west end, east along the lake, north up the DVP, west along the 401, south down the 427);
// o = metres across it, + to the right of the way s runs (that side drives with s, the other side against it). Ramps run alongside in the same s and o.

const HWY={H:10.4,legs:[],L:0,ramps:[],ext:[],walls:[],gaps:[[],[]],noses:[],near:null,py:0,ly:0,lyT:0,q:{},cars:[],exits:[]};
{ const L=HWY.legs; let s=0;
  const st=(x0,z0,x1,z1,nm,up,dn)=>{ const len=hyp(x1-x0,z1-z0); L.push({k:0,s,len,x0,z0,x1,z1,dx:(x1-x0)/len,dz:(z1-z0)/len,nm,up,dn}); s+=len; };
  const arc=(cx,cz,R,a0,nm,up,dn)=>{ const len=R*Math.PI/2; L.push({k:1,s,len,cx,cz,R,a0,nm,up,dn}); s+=len; };
  st(-880,240,376,240,'Gardiner Expy','EAST','WEST');      arc(376,180,60,0,'Don Valley Pkwy','NORTH','SOUTH');
  st(436,180,436,-800,'Don Valley Pkwy','NORTH','SOUTH');  arc(356,-800,80,-Math.PI/2,'Hwy 401','WEST','EAST');
  st(356,-880,-880,-880,'Hwy 401','WEST','EAST');          arc(-880,-800,80,-Math.PI,'Hwy 427','SOUTH','NORTH');
  st(-960,-800,-960,160,'Hwy 427','SOUTH','NORTH');        arc(-880,160,80,-Math.PI*1.5,'Gardiner Expy','EAST','WEST');
  HWY.L=s; }
function hwLeg(s){ const L=HWY.legs; for(let i=0;i<L.length;i++) if(s<L[i].s+L[i].len) return L[i]; return L[L.length-1]; }
function hwAt(s,o,q){ const T=HWY.L; s=((s%T)+T)%T; const g=hwLeg(s), u=s-g.s; q=q||{}; let x,z,dx,dz;
  if(!g.k){ dx=g.dx; dz=g.dz; x=g.x0+dx*u; z=g.z0+dz*u; } else { const a=g.a0-u/g.R; dx=Math.cos(a); dz=Math.sin(a); x=g.cx-dz*g.R; z=g.cz+dx*g.R; }
  q.x=x-dz*o; q.z=z+dx*o; q.dx=dx; q.dz=dz; q.g=g; return q; }
function hwNear(x,z,q){ q=q||{}; let bd=1e9; // the nearest place on the ring: s, o, and how far off the ends of a leg (d)
  const LG=HWY.legs; for(let gi=0;gi<LG.length;gi++){ const g=LG[gi]; let u,o,d;
    if(!g.k){ const rx=x-g.x0, rz=z-g.z0, a=rx*g.dx+rz*g.dz; u=clamp(a,0,g.len); o=-rx*g.dz+rz*g.dx; d=Math.abs(a-u); }
    else { const rx=x-g.cx, rz=z-g.cz, r=hyp(rx,rz)||1; let da=g.a0-Math.atan2(-rx,rz); da=((da%TAU)+TAU)%TAU; if(da>Math.PI*1.75) da-=TAU; const a=da*g.R; u=clamp(a,0,g.len); o=r-g.R; d=Math.abs(a-u); }
    const k=d*4+Math.abs(o); if(k<bd){ bd=k; q.s=g.s+u; q.o=o; q.d=d; } }
  return q; }
const hwS=(x,z)=>hwNear(x,z).s;
// ---- the exits: ramps alongside the ring, down to a street (off) or up from one (on) ----
// side: +1 the outside of the ring (drives with s), -1 the inside (drives against s). o: how far out the ramp runs. ph: pieces of the ramp in the order you drive it.
const HWE={off:[],on:[]};
function hwRampDef(o){ const r=Object.assign({w:3.4,pts:[],walls:[],sMin:1e9,sMax:-1e9},o); HWY.ramps.push(r); return r; }
function hwProf(k,u){ // the height (0..1) along a ramp piece: 'cross' stays high over the street in the middle, and is steepest near the ground
  if(k==='cross'){ const g=v=>1-Math.pow(1-v,1.35), a=.07; if(u>=a) return g(u); const t=u/a, d=1.35*Math.pow(1-a,.35)*a; return (3*t*t-2*t*t*t)*g(a)+(t*t*t-t*t)*d; }
  const a=.15; return u<a?u*u/(2*a*(1-a)):u>1-a?1-(1-u)*(1-u)/(2*a*(1-a)):(u-a/2)/(1-a); }
function hwDiamond(sC,half,nm,no,prof,D,T,oR){ D=D||150; T=T||60; oR=oR||15; const H=1, ez=u=>u*u*(3-2*u);
  // side +1 drives with s: off-ramp before the street, on-ramp after it. side -1 the other way round.
  for(const sd of [1,-1]){
    hwRampDef({nm,no,kind:'off',side:sd,dir:sd,s0:sC-sd*(half+D+T),ph:[{len:T,o0:6.4,o1:oR,y0:H,y1:H,e:ez},{len:D,o0:oR,o1:oR,y:'dn',prof}]});
    hwRampDef({nm,no,kind:'on',side:sd,dir:sd,s0:sC+sd*half,ph:[{len:D,o0:oR,o1:oR,y:'up',prof},{len:T,o0:oR,o1:6.4,y0:H,y1:H,e:ez}]}); } }
// two diamonds too close together for full-length ramps (the 427 at Bloor and at Queen, 320 m apart): there, the way on from the first street
// climbs into a weaving lane alongside the deck, and the way off to the next street leaves from that same lane, so the ramps between them never cross
function hwPair(sA,sB,half,A,B){ const D=150,T=60,oR=15,oW=11.6,ez=u=>u*u*(3-2*u), D2=112, T2=(sB-sA-2*half-2*D2)/2;
  for(const sd of [1,-1]){ const F=sd>0?A:B, N=sd>0?B:A, sF=sd>0?sA:sB, sN=sd>0?sB:sA; // F: the first street you pass on this side, N: the next one
    hwRampDef({nm:F[0],no:F[1],kind:'off',side:sd,dir:sd,s0:sF-sd*(half+D+T),ph:[{len:T,o0:6.4,o1:oR,y0:1,y1:1,e:ez},{len:D,o0:oR,o1:oR,y:'dn'}]});
    hwRampDef({nm:F[0],no:F[1],kind:'on',side:sd,dir:sd,s0:sF+sd*half,ph:[{len:D2,o0:oR,o1:oR,y:'up'},{len:T2,o0:oR,o1:oW,y0:1,y1:1,e:ez}]});
    hwRampDef({nm:N[0],no:N[1],kind:'off',side:sd,dir:sd,s0:sN-sd*(half+D2+T2),ph:[{len:T2,o0:oW,o1:oR,y0:1,y1:1,e:ez},{len:D2,o0:oR,o1:oR,y:'dn'}]});
    hwRampDef({nm:N[0],no:N[1],kind:'on',side:sd,dir:sd,s0:sN+sd*half,ph:[{len:D,o0:oR,o1:oR,y:'up'},{len:T,o0:oR,o1:6.4,y0:1,y1:1,e:ez}]}); } }
// the street that runs under the ring at a diamond: an at-grade strip out to just past the far ramps
function hwExt(x0,z0,x1,z1,nm){ HWY.ext.push({x0:Math.min(x0,x1),x1:Math.max(x0,x1),z0:Math.min(z0,z1),z1:Math.max(z0,z1),nm,ns:Math.abs(z1-z0)>Math.abs(x1-x0)}); }
{ const ez=u=>u*u*(3-2*u), sG=x=>x+880, sD=z=>hwS(436,z), s401=x=>hwS(x,-880), s427=z=>hwS(-960,z);
  // the Gardiner: an eastbound exit down to Lake Shore at Spadina, and an eastbound way on at the foot of Yonge (both over the quay)
  hwRampDef({nm:'Spadina Ave',no:'1',kind:'off',side:1,dir:1,s0:sG(-345),ph:[{len:60,o0:6.4,o1:14.4,y0:1,y1:1,e:ez},{len:150,o0:14.4,o1:14.4,y:'dn'},{len:44,o0:14.4,o1:4,y0:0,y1:0,e:ez,hide:1}]});
  hwRampDef({nm:'Yonge St',no:'2',kind:'on',side:1,dir:1,s0:sG(-44),ph:[{len:34,o0:4,o1:14.4,y0:0,y1:0,e:ez,hide:1},{len:150,o0:14.4,o1:14.4,y:'up'},{len:60,o0:14.4,o1:6.4,y0:1,y1:1,e:ez}]});
  // the DVP: down to Bloor going north, up from Bloor going south; up from St Clair going north, down to St Clair going south (each crosses one street on the way)
  const b=sD(-320), c=sD(-480);
  hwRampDef({nm:'Bloor St E',no:'5',kind:'off',side:1,dir:1,s0:b-8-144-60,ph:[{len:60,o0:6.4,o1:15,y0:1,y1:1,e:ez},{len:144,o0:15,o1:15,y:'dn',prof:'cross'}]});
  hwRampDef({nm:'Bloor St E',no:'5',kind:'on',side:-1,dir:-1,s0:b-8,ph:[{len:144,o0:15,o1:15,y:'up',prof:'cross'},{len:60,o0:15,o1:6.4,y0:1,y1:1,e:ez}]});
  hwRampDef({nm:'St Clair Ave E',no:'7',kind:'on',side:1,dir:1,s0:c+8,ph:[{len:144,o0:15,o1:15,y:'up',prof:'cross'},{len:60,o0:15,o1:6.4,y0:1,y1:1,e:ez}]});
  hwRampDef({nm:'St Clair Ave E',no:'7',kind:'off',side:-1,dir:-1,s0:c+8+144+60,ph:[{len:60,o0:6.4,o1:15,y0:1,y1:1,e:ez},{len:144,o0:15,o1:15,y:'dn',prof:'cross'}]});
  // the 401 over Yonge and Dufferin, the 427 over Bloor and Queen: full diamonds
  hwDiamond(s401(0),8,'Yonge St','367'); hwDiamond(s401(-480),8,'Dufferin St','366');
  hwPair(s427(-320),s427(0),8,['Bloor St W','40'],['Queen St W','38']);
  hwExt(-8,CITYB.z0,8,-906,'Yonge St'); hwExt(-488,CITYB.z0,-472,-906,'Dufferin St');
  hwExt(CITYB.x0,-328,-986,-312,'Bloor St W'); hwExt(CITYB.x0,-8,-986,8,'Queen St W'); }
// the main roads out past the city (seen on the map with their names; no traffic, but you can drive them)
HWY.ar=[]; { const ns=(x,z0,z1,nm)=>HWY.ar.push({x0:x-8,x1:x+8,z0:Math.min(z0,z1),z1:Math.max(z0,z1),ns:true,nm,c:x}), ew=(z,x0,x1,nm)=>HWY.ar.push({x0:Math.min(x0,x1),x1:Math.max(x0,x1),z0:z-8,z1:z+8,ns:false,nm,c:z});
  ns(-800,-1900,CITYB.z0,'Keele St'); ns(-480,-1900,-906,'Dufferin St'); ns(-320,-1900,CITYB.z0,'Bathurst St'); ns(0,-1900,-906,'Yonge St'); ns(400,-1900,CITYB.z0,'Bayview Ave'); ns(640,-1900,CITYB.z0,'Leslie St'); ns(960,-1900,252,'Victoria Park Ave');
  for(const [z,nm] of [[-1120,'Sheppard Ave'],[-1440,'Finch Ave'],[-1760,'Steeles Ave']]) ew(z,-1000,1050,nm);
  for(const [z,nm] of [[-720,'Lawrence Ave E'],[-640,'Eglinton Ave E'],[-320,'Danforth Ave'],[0,'Queen St E']]) ew(z,CITYB.x1,1050,nm);
  ew(-640,-2100,CITYB.x0,'Eglinton Ave W'); ew(-320,-2100,-986,'Bloor St W'); ew(-80,-2100,CITYB.x0,'Dundas St W'); ew(0,-2100,-986,'The Queensway'); ew(240,-2100,CITYB.x0,'Lake Shore Blvd W');
  for(const [x,nm] of [[-1200,'Kipling Ave'],[-1520,'Dixie Rd'],[-1840,'Cawthra Rd']]) ns(x,-930,252,nm); }
// sample every ramp: points in the order you drive, each with its s, o, height, and where its edges are
{ const H=HWY.H, q={};
  for(const r of HWY.ramps){ let t=0; r.L=0; for(const ph of r.ph) r.L+=ph.len;
    for(const ph of r.ph){ const n=Math.max(2,Math.ceil(ph.len/3));
      for(let k=r.pts.length?1:0;k<=n;k++){ const u=k/n, e=ph.e?ph.e(u):u, o=ph.o0+(ph.o1-ph.o0)*e, y=ph.y==='dn'?H*hwProf(ph.prof,1-u):ph.y==='up'?H*hwProf(ph.prof,u):H*(ph.y0+(ph.y1-ph.y0)*u);
        const s=r.s0+r.dir*(t+ph.len*u); hwAt(s,r.side*o,q); r.pts.push({s,o,y,x:q.x,z:q.z,t:t+ph.len*u,hide:!!ph.hide}); }
      t+=ph.len; }
    // attached: up at deck height and overlapping the ring's own road (its inner edge no further out than the ring's edge, o 10)
    for(const p of r.pts){ p.att=Math.abs(p.y-H)<.3&&p.o-r.w<10; r.sMin=Math.min(r.sMin,p.s); r.sMax=Math.max(r.sMax,p.s); }
    r.byS=r.pts.slice().sort((a,b)=>a.s-b.s);
    // the ring's outer barrier opens wherever a ramp is attached. The gore (where the ramp splits off) is a nose: the ramp's own inner barrier starts there,
    // right where the ring's starts again, with a crash cushion in the barrier line just before it, so there's never a slot between the two to fall down.
    // a: b: the opening for things bumping into it; va: vb: the opening as drawn (the cushion stands in the last bit of it)
    const A=r.pts, g=HWY.gaps[r.side>0?0:1]; let k0=-1;
    for(let k=0;k<=A.length;k++){ const on=k<A.length&&A[k].att&&!A[k].hide; if(on&&k0<0) k0=k; if(on||k0<0) continue;
      const k1=k-1, nz0=k0>0, nz1=k1<A.length-1, lo=r.dir>0?nz0:nz1, hi=r.dir>0?nz1:nz0, a=Math.min(A[k0].s,A[k1].s), b=Math.max(A[k0].s,A[k1].s);
      g.push({r,a:a+(lo?2.9:-1.5),b:b-(hi?2.9:-1.5),va:a-(lo?0:1.5),vb:b+(hi?0:1.5)});
      for(const [nz,s,din] of [[lo,a,1],[hi,b,-1]]) if(nz) HWY.noses.push({r,s,din,sd:r.side,y:H});
      k0=-1; } } }
// where a ramp is, along s: the height and the centre line at any s it covers
function hwRampAt(r,s,q){ const A=r.byS; if(s<A[0].s||s>A[A.length-1].s) return null; let lo=0, hi=A.length-1; while(hi-lo>1){ const m=(lo+hi)>>1; if(A[m].s<=s) lo=m; else hi=m; }
  const a=A[lo], b=A[hi], k=b.s>a.s?(s-a.s)/(b.s-a.s):0; q.o=r.side*(a.o+(b.o-a.o)*k); q.y=a.y+(b.y-a.y)*k; q.att=a.att&&b.att; q.hide=a.hide||b.hide; return q; }
// a quick yes/no grid: is there any highway within this 20 m square?
{ const G=HWY.near={x0:WB.x0,z0:WB.z0,n:Math.ceil(WB.w/20),m:Math.ceil(WB.h/20)}; G.a=new Uint8Array(G.n*G.m);
  const mark=(x,z,r)=>{ for(let i=Math.floor((x-r-G.x0)/20);i<=Math.floor((x+r-G.x0)/20);i++) for(let j=Math.floor((z-r-G.z0)/20);j<=Math.floor((z+r-G.z0)/20);j++) if(i>=0&&j>=0&&i<G.n&&j<G.m) G.a[j*G.n+i]=1; };
  const q={}; for(let s=0;s<HWY.L;s+=6){ hwAt(s,0,q); mark(q.x,q.z,14); }
  for(const r of HWY.ramps) for(const p of r.pts) mark(p.x,p.z,r.w+4);
  for(const e of HWY.ext) for(let x=e.x0;x<=e.x1+5;x+=10) for(let z=e.z0;z<=e.z1+5;z+=10) mark(Math.min(x,e.x1),Math.min(z,e.z1),4); }
const hwNearHw=(x,z)=>{ const G=HWY.near, i=Math.floor((x-G.x0)/20), j=Math.floor((z-G.z0)/20); return i>=0&&j>=0&&i<G.n&&j<G.m&&G.a[j*G.n+i]===1; };
// ---- the floor: every road surface over (x,z), and the highest one no higher than yMax ----
const HWQ={}, HWR={};
function hwTop(x,z,yMax){ if(!hwNearHw(x,z)) return -1; let best=-1;
  const EX=HWY.ext; for(let i=0;i<EX.length;i++){ const e=EX[i]; if(x>=e.x0&&x<=e.x1&&z>=e.z0&&z<=e.z1&&yMax>=0) best=0; }
  const n=hwNear(x,z,HWQ); if(n.d>2) return best;
  if(Math.abs(n.o)<=10.05&&HWY.H<=yMax&&HWY.H>best) best=HWY.H;
  const RS=HWY.ramps; for(let ri=0;ri<RS.length;ri++){ const r=RS[ri]; if(n.s<r.sMin-1||n.s>r.sMax+1) continue; const a=hwRampAt(r,n.s,HWR); if(!a||a.hide) continue;
    let lo=a.o-r.w, hi=a.o+r.w; if(a.att){ if(r.side>0) lo=Math.min(lo,10); else hi=Math.max(hi,-10); } if(n.o<lo-.05||n.o>hi+.05) continue;
    if(a.y<=yMax&&a.y>best) best=a.y; }
  return best; }
// the underside: the lowest deck bottom above y (for the camera, and for tall things passing under)
function hwUnder(x,z,y){ if(!hwNearHw(x,z)) return 1e9; const n=hwNear(x,z,HWQ); if(n.d>2) return 1e9; let b=1e9;
  if(Math.abs(n.o)<=10.4&&HWY.H-1.7>y) b=HWY.H-1.7;
  for(const r of HWY.ramps){ if(n.s<r.sMin-1||n.s>r.sMax+1) continue; const a=hwRampAt(r,n.s,HWR); if(!a||a.hide) continue; if(Math.abs(n.o-a.o)>r.w+.3) continue; const u=a.y-1.2; if(u>y&&u<b) b=u; }
  return b; }
{ const rH0=rampH; rampH=function(x,z,y){ const g=rH0(x,z);
    if(y===undefined){ if(P.mode==='foot'&&x===P.x&&z===P.z) y=HWY.py+.15; else { if(HWY.ly<1) return g; const d=hwTop(x,z,HWY.ly+3); return d>g&&d>HWY.ly-3?d:g; } }
    const d=hwTop(x,z,y+.9); return d>g?d:g; }; }
// ---- barriers: walls along lines of constant o, standing on the road they edge ----
// the ring: both outer edges (open where a ramp joins) and the median. Ramps: the outer edge always, the inner edge once it has left the ring.
function hwWalls(s,cb){ const H=HWY.H, n=HWQ;
  for(const sd of [1,-1]){ let open=false; for(const g of HWY.gaps[sd>0?0:1]) if(s>=g.a&&s<=g.b){ open=true; break; } if(!open) cb(sd*9.75,H,sd); }
  cb(0,H,0);
  for(const r of HWY.ramps){ if(s<r.sMin||s>r.sMax) continue; const a=hwRampAt(r,s,HWR); if(!a||a.hide) continue; const sg=r.side; const fill=a.y<3.4; cb(a.o+sg*(r.w-.25),a.y,sg,fill); if(!a.att) cb(a.o-sg*(r.w-.25),a.y,-sg,fill); } }
const HWWL=[]; let HWWN=0; // hwWallsL's list, reused
function hwWA(o,y,sd,fill){ let w=HWWL[HWWN]; if(!w) w=HWWL[HWWN]={o:0,y:0,sd:0,fill:false}; w.o=o; w.y=y; w.sd=sd; w.fill=!!fill; HWWN++; }
function hwWallsL(s){ HWWN=0; const H=HWY.H; // the same walls as hwWalls, into HWWL[0..HWWN)
  for(let sd=1;sd>=-1;sd-=2){ let open=false; const G=HWY.gaps[sd>0?0:1]; for(let i=0;i<G.length;i++){ const g=G[i]; if(s>=g.a&&s<=g.b){ open=true; break; } } if(!open) hwWA(sd*9.75,H,sd,false); }
  hwWA(0,H,0,false);
  const RS=HWY.ramps; for(let i=0;i<RS.length;i++){ const r=RS[i]; if(s<r.sMin||s>r.sMax) continue; const a=hwRampAt(r,s,HWR); if(!a||a.hide) continue; const sg=r.side, fill=a.y<3.4; hwWA(a.o+sg*(r.w-.25),a.y,sg,fill); if(!a.att) hwWA(a.o-sg*(r.w-.25),a.y,-sg,fill); }
  return HWWN; }
function hwPush(p,r,y,h,who){ // p: anything with x,z; r: its radius; y: its feet; h: how tall it is; who: whose last-frame side to trust. Returns [nx,nz] if a barrier pushed it
  if(!hwNearHw(p.x,p.z)) return null; const n=hwNear(p.x,p.z,HWQ); if(n.d>1) return null; let push=0; const po=who&&who._ho!==undefined&&Math.abs(who._hs-n.s)<30&&Math.abs((who._hy||0)-y)<2.5?who._ho:null;
  const nw=hwWallsL(n.s); for(let i=0;i<nw;i++){ const W=HWWL[i], o=W.o, yb=W.y; if(!(y<yb+.85&&(W.fill||y+h>yb-1.3))) continue; const d=n.o-o, lim=r+.28; const side=po!==null&&Math.abs(po-o)<5?(po>=o?1:-1):(d>=0?1:-1); if(d*side>=lim) continue; push+=side*lim-d; }
  if(!push) return null; const q=hwAt(n.s,0,HWY.q); p.x+=-q.dz*push; p.z+=q.dx*push; const l=Math.sign(push); return [-q.dz*l,q.dx*l]; }
{ const rs0=resolve; resolve=function(p,r,y){ const yy=y===undefined?(p===P?HWY.py:0):y; const n=rs0(p,r,yy); const w=hwPush(p,r,yy,p===P?1.7:p===CC?1.4:1.7,p===P?P:p===CC?HWY.cur:null);
    if(!w) return n; if(!n) return w; const x=n[0]+w[0], z=n[1]+w[1], l=hyp(x,z)||1; return [x/l,z/l]; }; }
function hwCam(ty){ const c=camera.position; if(!hwNearHw(c.x,c.z)) return; const u=hwUnder(c.x,c.z,ty+.4); if(u<1e8&&c.y>u-.35) c.y=Math.max(ty+.3,u-.35); }

// ================= building it =================
const HWB=new Map();
function hwB(x,z,mat,cs){ cs=cs||320; const k=cs>=1e5?mat:Math.floor(x/cs)+','+Math.floor(z/cs)+'|'+mat+cs; let b=HWB.get(k); if(!b){ b={mat,p:[],n:[],u:[],c:[],i:[]}; HWB.set(k,b); } return b; } // cs: the size of a piece (1e5: one piece for the whole ring, for small things like the lights: one draw)
const HWC=new THREE.Color();
function hwQ(b,A,B,C,D,N,uv,col){ // a quad A B C D (corners in order), facing N; uv: [u,v] x4 or null
  const ux=B[0]-A[0],uy=B[1]-A[1],uz=B[2]-A[2],vx=C[0]-A[0],vy=C[1]-A[1],vz=C[2]-A[2]; if((uy*vz-uz*vy)*N[0]+(uz*vx-ux*vz)*N[1]+(ux*vy-uy*vx)*N[2]<0){ const t=B; B=D; D=t; if(uv){ uv=[uv[0],uv[3],uv[2],uv[1]]; } }
  const P=[A,B,C,D], v0=b.p.length/3; HWC.set(col||'#ffffff'); // four corners, two triangles (shared corners: the culling in 29-gfx-cull.js can cut big shapes like these into pieces)
  for(let k=0;k<4;k++){ b.p.push(P[k][0],P[k][1],P[k][2]); b.n.push(N[0],N[1],N[2]); b.c.push(HWC.r,HWC.g,HWC.b); if(uv) b.u.push(uv[k][0],uv[k][1]); else b.u.push(0,0); } b.i.push(v0,v0+1,v0+2,v0,v0+2,v0+3); }
// a strip along a road: a list of cross-sections, each [x,y,z] at the left and right edge; faces up (top) or out
function hwStrip(mat,L,R,N,col,uvL,uvR){ for(let k=0;k+1<L.length;k++){ const nn=typeof N==='function'?N(k):N; hwQ(hwB(L[k][0],L[k][2],mat),L[k],R[k],R[k+1],L[k+1],nn,uvL?[uvL[k],uvR[k],uvR[k+1],uvL[k+1]]:null,col); } }
const HWC1='#b4afa5', HWC2='#a39e94', HWCD='#8f8a81', HWBAR='#c2bdb3';
// the textures: lane lines on the decks and ramps, and the streets out to the diamonds
const HWT={};
{ const L=(x,c,y0,y1,w)=>{ x.fillStyle=c; x.fillRect(w[0],y0,w[1]-w[0],y1-y0); };
  HWT.deck=canvasTex(512,256,(x)=>{ const px=o=>(o+10)*25.6; x.fillStyle='#46474b'; x.fillRect(0,0,512,256);
    for(let k=0;k<1400;k++){ const v=40+Math.random()*30|0; x.fillStyle=`rgba(${v},${v},${v+3},.35)`; x.fillRect(Math.random()*512,Math.random()*256,2,2); }
    for(const o of [-6.4,-2.8,2.8,6.4]){ x.fillStyle='rgba(20,20,22,.16)'; x.fillRect(px(o-1.2),0,px(o-.6)-px(o-1.2),256); x.fillRect(px(o+.6),0,px(o+1.2)-px(o+.6),256); }
    for(const sg of [-1,1]){ x.fillStyle='#525357'; x.fillRect(Math.min(px(sg*8.3),px(sg*9.5)),0,Math.abs(px(sg*9.5)-px(sg*8.3)),256);
      L(x,'#8e8b85',0,256,[Math.min(px(sg*9.5),px(sg*10)),Math.max(px(sg*9.5),px(sg*10))]);
      L(x,'#e3bd3a',0,256,[px(sg*1.0)-2,px(sg*1.0)+2]); L(x,'#eeeeea',0,256,[px(sg*8.2)-2,px(sg*8.2)+2]); L(x,'#eeeeea',0,64,[px(sg*4.6)-2,px(sg*4.6)+2]); }
    L(x,'#8e8b85',0,256,[px(-.6),px(.6)]); });
  HWT.ramp=canvasTex(256,256,(x)=>{ const px=o=>(o+3.4)*37.65; x.fillStyle='#46474b'; x.fillRect(0,0,256,256);
    for(let k=0;k<600;k++){ const v=40+Math.random()*30|0; x.fillStyle=`rgba(${v},${v},${v+3},.35)`; x.fillRect(Math.random()*256,Math.random()*256,2,2); }
    x.fillStyle='rgba(20,20,22,.16)'; x.fillRect(px(-1.2),0,px(-.6)-px(-1.2),256); x.fillRect(px(.6),0,px(1.2)-px(.6),256);
    x.fillStyle='#525357'; x.fillRect(0,0,px(-1.95),256); x.fillRect(px(1.95),0,256-px(1.95),256);
    L(x,'#8e8b85',0,256,[0,px(-3)]); L(x,'#8e8b85',0,256,[px(3),256]); L(x,'#e3bd3a',0,256,[px(-1.9)-3,px(-1.9)+3]); L(x,'#eeeeea',0,256,[px(1.9)-3,px(1.9)+3]); });
  HWT.street=canvasTex(512,256,(x)=>{ const px=o=>(o+8)*32; x.fillStyle='#3b3d42'; x.fillRect(0,0,512,256);
    for(let k=0;k<900;k++){ const v=45+Math.random()*25|0; x.fillStyle=`rgba(${v},${v},${v+3},.3)`; x.fillRect(Math.random()*512,Math.random()*256,2,2); }
    for(const o of [-.25,.25]) L(x,'#e3bd3a',0,256,[px(o)-4,px(o)+4]); for(const o of [-7.3,7.3]) L(x,'#e6e6e6',0,256,[px(o)-4,px(o)+4]); });
  for(const k in HWT){ const t=HWT[k]; t.wrapS=THREE.ClampToEdgeWrapping; t.wrapT=THREE.RepeatWrapping; t.anisotropy=MAXANI; } }
const HWM={deck:new THREE.MeshLambertMaterial({map:HWT.deck}),ramp:new THREE.MeshLambertMaterial({map:HWT.ramp}),street:new THREE.MeshLambertMaterial({map:HWT.street,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2})};
for(const k in HWM) HWM[k].userData.surf='ground';
// ---- the ring deck: road on top, a girder fascia down each side, four box girders and the slab underneath ----
{ const H=HWY.H, q={}, S=[]; for(const g of HWY.legs){ const n=Math.ceil(g.len/(g.k?3:8)); for(let i=0;i<n;i++) S.push(g.s+g.len*i/n); } S.push(HWY.L);
  const at=(s,o,y)=>{ hwAt(s,o,q); return [q.x,y,q.z]; };
  const top=(o0,o1,mat,u0,u1)=>{ const A=[],B=[],UA=[],UB=[]; for(const s of S){ A.push(at(s,o0,H)); B.push(at(s,o1,H)); UA.push([u0,s/12]); UB.push([u1,s/12]); } hwStrip(mat,A,B,[0,1,0],null,UA,UB); };
  top(-10,10,'deck',0,1);
  const side=(o,y0,y1,sg,col)=>{ const A=[],B=[]; for(const s of S){ A.push(at(s,o,y0)); B.push(at(s,o,y1)); } hwStrip('conc',A,B,k=>{ hwAt(S[k],0,q); return [-q.dz*sg,0,q.dx*sg]; },col); };
  const flat=(o0,o1,y,up,col)=>{ const A=[],B=[]; for(const s of S){ A.push(at(s,o0,y)); B.push(at(s,o1,y)); } hwStrip('conc',A,B,[0,up,0],col); };
  for(const sg of [1,-1]) side(sg*10,H-1.75,H+.02,sg,HWC1); // the fascia (the deck edge, girder deep)
  flat(-10,10,H-.42,-1,HWCD); // the slab's underside
  for(const g of [-7.5,-2.5,2.5,7.5]){ side(g-.5,H-1.7,H-.42,-1,HWC2); side(g+.5,H-1.7,H-.42,1,HWC2); flat(g-.5,g+.5,H-1.7,-1,HWC2); }
  flat(-10,-9.4,H-1.75,-1,HWC2); flat(9.4,10,H-1.75,-1,HWC2); side(-9.4,H-1.75,H-.42,1,HWC2); side(9.4,H-1.75,H-.42,-1,HWC2);
  HWY.S=S; }
// ---- ramps: the same, narrower; low down near the street the sides go right to the ground (a ramp on a bank of fill) ----
{ const q={};
  for(const r of HWY.ramps){ const P=r.pts.filter(p=>!p.hide); if(P.length<2) continue; const sg=r.side, L=[],R=[],UL=[],UR=[];
    const ed=p=>{ let a=sg*p.o-sg*r.w, b=sg*p.o+sg*r.w; if(Math.abs(p.y-HWY.H)<.3) a=sg*Math.min(p.o+r.w,Math.max(10,p.o-r.w)); return sg>0?[a,b]:[b,a]; }; // left, right edges in o (left = smaller o)
    for(const p of P){ const [a,b]=ed(p); hwAt(p.s,a,q); L.push([q.x,p.y,q.z]); hwAt(p.s,b,q); R.push([q.x,p.y,q.z]); UL.push([(a-sg*p.o)/(2*r.w)*sg+.5,p.t/12]); UR.push([(b-sg*p.o)/(2*r.w)*sg+.5,p.t/12]); }
    // drawn a hair above what you drive on, so it doesn't flicker against the ring deck beside it, or the ground at its low end
    hwStrip('ramp',L.map(v=>[v[0],v[1]+.015,v[2]]),R.map(v=>[v[0],v[1]+.015,v[2]]),[0,1,0],null,UL,UR);
    const bot=p=>p.y<3.4?-.02:p.y-1.15;
    for(const [E,o2] of [[L,-1],[R,1]]){ const A=[],B=[]; for(let k=0;k<P.length;k++){ const p=P[k]; if(p.att&&((o2<0)===(sg>0))) { A.push(null); B.push(null); continue; } A.push([E[k][0],bot(p),E[k][2]]); B.push([E[k][0],p.y+.01,E[k][2]]); }
      for(let k=0;k+1<A.length;k++){ if(!A[k]||!A[k+1]) continue; hwAt(P[k].s,0,q); hwQ(hwB(A[k][0],A[k][2],'conc'),A[k],B[k],B[k+1],A[k+1],[-q.dz*o2,0,q.dx*o2],null,HWC1); } }
    for(let k=0;k+1<P.length;k++){ const a=P[k], b=P[k+1]; if(a.y<3.4&&b.y<3.4) continue; hwQ(hwB(L[k][0],L[k][2],'conc'),[L[k][0],a.y-1.15,L[k][2]],[R[k][0],a.y-1.15,R[k][2]],[R[k+1][0],b.y-1.15,R[k+1][2]],[L[k+1][0],b.y-1.15,L[k+1][2]],[0,-1,0],null,HWCD); }
    // where the bank of fill ends and the ramp goes up on columns: a wall across, so you can't see into it
    for(let k=0;k+1<P.length;k++){ const a=P[k], b=P[k+1]; if((a.y<3.4)===(b.y<3.4)) continue; const lo=a.y<3.4?k:k+1, hi=lo===k?k+1:k, p=P[lo]; hwAt(p.s,0,q); const d=r.dir*(hi>lo?1:-1);
      hwQ(hwB(L[lo][0],L[lo][2],'conc'),[L[lo][0],-.02,L[lo][2]],[R[lo][0],-.02,R[lo][2]],[R[lo][0],p.y-1.15,R[lo][2]],[L[lo][0],p.y-1.15,L[lo][2]],[q.dx*d,0,q.dz*d],null,HWC2); }
    r.vis=P; } }
// ---- the streets out to the diamonds ----
for(const e of HWY.ext){ const y=.035; if(e.ns){ const xs=[e.x0,e.x1]; const A=[],B=[],UA=[],UB=[]; for(let z=e.z0;z<=e.z1+.01;z+=Math.min(10,e.z1-z||10)){ A.push([xs[0],y,z]); B.push([xs[1],y,z]); UA.push([0,z/12]); UB.push([1,z/12]); if(z>=e.z1) break; } hwStrip('street',A,B,[0,1,0],null,UA,UB); }
  else { const A=[],B=[],UA=[],UB=[]; for(let x=e.x0;x<=e.x1+.01;x+=Math.min(10,e.x1-x||10)){ A.push([x,y,e.z1]); B.push([x,y,e.z0]); UA.push([0,x/12]); UB.push([1,x/12]); if(x>=e.x1) break; } hwStrip('street',A,B,[0,1,0],null,UA,UB); }
}
// ---- concrete barriers: a sloped face to the road, a flat top, a straight back ----
{ const q={}, EDGE=[[.3,0],[.12,.85],[-.22,.85],[-.25,0]], EDGE2=[[.3,0],[.12,.86],[-.22,.86],[-.25,0]], MED=[[.3,0],[.1,.85],[-.1,.85],[-.3,0]];
  const bar=(s0,s1,o0,o1,y0,y1,rd,prof)=>{ // one piece from s0 to s1; o: the wall line, rd: the way to the road (+1/-1 in o), y: what it stands on
    hwAt(s0,0,q); const nx0=-q.dz, nz0=q.dx; hwAt(s1,0,q); const nx1=-q.dz, nz1=q.dx;
    for(let k=0;k+1<prof.length;k++){ const [c1,h1]=prof[k], [c2,h2]=prof[k+1]; let dc=c2-c1, dh=h2-h1; const l=hyp(dc,dh); const nc=dh/l, nh=-dc/l;
      const p=(s,o,c,h,y)=>{ hwAt(s,o+rd*c,q); return [q.x,y+h,q.z]; };
      const A=p(s0,o0,c1,h1,y0), B=p(s0,o0,c2,h2,y0), C=p(s1,o1,c2,h2,y1), D=p(s1,o1,c1,h1,y1), nx=(nx0+nx1)/2, nz=(nz0+nz1)/2;
      hwQ(hwB(A[0],A[2],'conc'),A,B,C,D,[nx*rd*nc,nh,nz*rd*nc],null,HWBAR); } };
  const S=HWY.S, H=HWY.H;
  for(let k=0;k+1<S.length;k++){ const a=S[k], b=S[k+1], m=(a+b)/2;
    bar(a,b,0,0,H,H,1,MED.slice(0,3)); bar(a,b,0,0,H,H,-1,MED.slice(0,3));
    for(const sd of [1,-1]){ const G=HWY.gaps[sd>0?0:1]; let u=a; // the outer barrier: the pieces of this stretch that aren't open for a ramp
      while(u<b-.01){ let v=b, skip=-1; for(const g of G){ if(g.va<=u+1e-6&&g.vb>u+1e-6){ skip=g.vb; break; } if(g.va>u&&g.va<v) v=g.va; }
        if(skip>=0){ u=skip; continue; } if(v-u>.05) bar(u,v,sd*9.75,sd*9.75,H,H,-sd,EDGE); u=v; } } }
  for(const r of HWY.ramps){ const P=r.vis; if(!P) continue; const sg=r.side;
    for(let k=0;k+1<P.length;k++){ const a=P[k], b=P[k+1];
      bar(a.s,b.s,sg*(a.o+r.w-.25),sg*(b.o+r.w-.25),a.y,b.y,-sg,EDGE);
      if(!(a.att&&b.att)) bar(a.s,b.s,sg*(a.o-r.w+.25),sg*(b.o-r.w+.25),a.y,b.y,sg,EDGE2); } } // (a hair taller than the ring's, where they stand back to back at the gore)
  // the gores: a yellow and black crash cushion in the line of the ring's barrier, just before the nose where the ramp's own barrier starts
  for(const n of HWY.noses){ hwAt(n.s+n.din*1.45,n.sd*9.75,q); const cx=q.x, cz=q.z, cb=hwB(cx,cz,'conc'), d=n.din, y=n.y;
    for(let i=0;i<4;i++){ const x=cx+q.dx*d*(i*.72-1.1), z=cz+q.dz*d*(i*.72-1.1), c=i%2?'#1d1d1f':'#f2c230'; hwPrism(cb,x,z,q.dx,q.dz,.7,.9,y,y+.95,.08,c); hwQ(cb,[x-q.dx*.35-q.dz*.45,y+.95,z-q.dz*.35+q.dx*.45],[x+q.dx*.35-q.dz*.45,y+.95,z+q.dz*.35+q.dx*.45],[x+q.dx*.35+q.dz*.45,y+.95,z+q.dz*.35-q.dx*.45],[x-q.dx*.35+q.dz*.45,y+.95,z-q.dz*.35-q.dx*.45],[0,1,0],null,c); }
    HWY.walls.push({x:cx,z:cz,y}); } }
// ---- piers: on the Gardiner a frame either side of Lake Shore; everywhere else one big column with a hammerhead cap. Ramps get a column of their own. ----
HWY.piers=[];
function hwFree(x,z,hw,hd){ // nothing solid there, and not on a street
  if(x>CITYB.x0&&x<CITYB.x1&&z>CITYB.z0&&z<CITYB.z1+8){ const ni=Math.round(x/CELL)*CELL, nj=Math.round(z/CELL)*CELL; if(Math.abs(x-ni)-hw<8.5||Math.abs(z-nj)-hd<8.5) return false; }
  for(const e of HWY.ext) if(x+hw>e.x0-1&&x-hw<e.x1+1&&z+hd>e.z0-1&&z-hd<e.z1+1) return false;
  for(const e of HWY.ar) if(x+hw>e.x0-1.5&&x-hw<e.x1+1.5&&z+hd>e.z0-1.5&&z-hd<e.z1+1.5) return false;
  for(let i=Math.floor((x-hw)/CELL);i<=Math.floor((x+hw)/CELL);i++) for(let j=Math.floor((z-hd)/CELL);j<=Math.floor((z+hd)/CELL);j++){ const A=COL.get((i+100)*1000+j+100); if(A) for(const b of A) if(!b.see&&b.h>1&&x+hw>b.minx&&x-hw<b.maxx&&z+hd>b.minz&&z-hd<b.maxz) return false; }
  return true; }
function hwPrism(b,x,z,dx,dz,a,c,y0,y1,ch,col){ // an upright block a (along) by c (across), corners cut by ch, facing (dx,dz)
  const nx=-dz, nz=dx, P=[]; const pts=ch?[[a/2-ch,c/2],[a/2,c/2-ch],[a/2,-c/2+ch],[a/2-ch,-c/2],[-a/2+ch,-c/2],[-a/2,-c/2+ch],[-a/2,c/2-ch],[-a/2+ch,c/2]]:[[a/2,c/2],[a/2,-c/2],[-a/2,-c/2],[-a/2,c/2]];
  for(const [u,v] of pts) P.push([x+dx*u+nx*v,z+dz*u+nz*v]);
  for(let k=0;k<P.length;k++){ const A=P[k], B=P[(k+1)%P.length], mx=(A[0]+B[0])/2-x, mz=(A[1]+B[1])/2-z, l=hyp(mx,mz)||1; hwQ(b,[A[0],y0,A[1]],[B[0],y0,B[1]],[B[0],y1,B[1]],[A[0],y1,A[1]],[mx/l,0,mz/l],null,col); } }
function hwCap(b,s,o0,o1,yT,dep,th,taper,col){ // a cap beam across the deck from o0 to o1, top at yT, dep deep, th thick along s; taper: how much narrower its bottom is at each end
  const q={}, P=(o,y,ds)=>{ hwAt(s+ds,o,q); return [q.x,y,q.z]; }, yB=yT-dep, a0=o0+taper, a1=o1-taper;
  for(const ds of [-th/2,th/2]){ const sg=ds<0?-1:1; hwAt(s,0,q); const N=[q.dx*sg,0,q.dz*sg]; hwQ(b,P(o0,yT,ds),P(o1,yT,ds),P(a1,yB,ds),P(a0,yB,ds),N,null,col); }
  hwQ(b,P(a0,yB,-th/2),P(a1,yB,-th/2),P(a1,yB,th/2),P(a0,yB,th/2),[0,-1,0],null,col);
  hwAt(s,0,q); const n=[-q.dz,0,q.dx], l=hyp(taper,dep)||1;
  hwQ(b,P(o1,yT,-th/2),P(a1,yB,-th/2),P(a1,yB,th/2),P(o1,yT,th/2),[n[0]*dep/l,-taper/l,n[2]*dep/l],null,col);
  hwQ(b,P(o0,yT,-th/2),P(a0,yB,-th/2),P(a0,yB,th/2),P(o0,yT,th/2),[-n[0]*dep/l,-taper/l,-n[2]*dep/l],null,col); }
{ const H=HWY.H, q={}, yG=H-1.72, qr={};
  const onRamp=(s,o)=>HWY.ramps.some(r=>{ if(s<r.sMin-2||s>r.sMax+2) return false; const a=hwRampAt(r,s,qr); return a&&a.y<yG&&Math.abs(o-a.o)<r.w+1.3; }); // a ramp low down there (the Gardiner's run in under the deck to Lake Shore)
  for(let s0=18;s0<HWY.L-10;s0+=38){ let ok=null;
    for(const ds of [0,4,-4,8,-8,12,-12]){ const s=s0+ds, gard=s<1256; let good=true;
      if(gard){ for(const sg of [1,-1]){ hwAt(s,sg*9.6,q); if(!hwFree(q.x,q.z,1,1)||onRamp(s,sg*9.6)) good=false; } }
      else { hwAt(s,0,q); if(!hwFree(q.x,q.z,1.7,1.7)) good=false; }
      if(good){ ok=s; break; } }
    if(ok===null) continue; const s=ok, gard=s<1256; hwAt(s,0,q); const b=hwB(q.x,q.z,'conc'), dx=q.dx, dz=q.dz;
    if(gard){ for(const sg of [1,-1]){ hwAt(s,sg*9.6,q); hwPrism(b,q.x,q.z,dx,dz,1.6,1.6,0,yG-1.5,.18,HWC2); addCollider(q.x-1,q.x+1,q.z-1,q.z+1,yG-1.5); HWY.piers.push({x:q.x,z:q.z,r:1.1}); }
      hwCap(b,s,-10.6,10.6,yG,1.5,2,0,HWC2); }
    else { hwPrism(b,q.x,q.z,dx,dz,2,3.2,0,yG-1.8,.45,HWC2); const ax=Math.abs(dx)*1+Math.abs(dz)*1.6, az=Math.abs(dz)*1+Math.abs(dx)*1.6; addCollider(q.x-ax,q.x+ax,q.z-az,q.z+az,yG-1.8); HWY.piers.push({x:q.x,z:q.z,r:1.9});
      hwCap(b,s,-8.6,8.6,yG,1.8,2.2,6.4,HWC2); } }
  // ramps: one column under the middle every 26 m, wherever they're up high
  for(const r of HWY.ramps){ const P=r.vis; if(!P) continue; let last=-99;
    for(const p of P){ if(p.t-last<26||p.y<4.6||p.att||p.o-3.3<10.2) continue; const oc=Math.max(p.o,12.6), sg=r.side; hwAt(p.s,sg*oc,q); if(!hwFree(q.x,q.z,1,1)) continue;
      if(HWY.piers.some(e=>hyp(e.x-q.x,e.z-q.z)<e.r+2.4)) continue; last=p.t; const b=hwB(q.x,q.z,'conc'), yT=p.y-1.12;
      hwPrism(b,q.x,q.z,q.dx,q.dz,1.3,1.7,0,yT-.9,.25,HWC2); addCollider(q.x-1.05,q.x+1.05,q.z-1.05,q.z+1.05,yT-.9); HWY.piers.push({x:q.x,z:q.z,r:1});
      hwCap(b,p.s,sg*p.o-3.3,sg*p.o+3.3,yT,.9,1.4,1.4,HWC2); } } }
// ---- lights down the median, and the green signs ----
{ const H=HWY.H, q={}, pole='#7d8288';
  for(let s=26;s<HWY.L;s+=52){ hwAt(s,0,q); const b=hwB(q.x,q.z,'conc'), nx=-q.dz, nz=q.dx; hwPrism(b,q.x,q.z,q.dx,q.dz,.32,.32,H+.85,H+10.6,.08,pole);
    for(const sg of [1,-1]){ const ex=q.x+nx*sg*4.6, ez=q.z+nz*sg*4.6; hwQ(b,[q.x,H+10.35,q.z],[ex,H+10.55,ez],[ex,H+10.75,ez],[q.x,H+10.6,q.z],[q.dx,0,q.dz],null,pole); hwQ(b,[q.x,H+10.35,q.z],[ex,H+10.55,ez],[ex,H+10.75,ez],[q.x,H+10.6,q.z],[-q.dx,0,-q.dz],null,pole);
      const hb=hwB(ex,ez,'head',1e5); hwPrism(hb,ex,ez,q.dx,q.dz,.5,1.2,H+10.32,H+10.5,0,'#ffffff'); hwQ(hb,[ex-q.dx*.25-nx*sg*.6,H+10.32,ez-q.dz*.25-nz*sg*.6],[ex+q.dx*.25-nx*sg*.6,H+10.32,ez+q.dz*.25-nz*sg*.6],[ex+q.dx*.25+nx*sg*.6,H+10.32,ez+q.dz*.25+nz*sg*.6],[ex-q.dx*.25+nx*sg*.6,H+10.32,ez-q.dz*.25+nz*sg*.6],[0,-1,0],null,'#ffffff');
      const pb=hwB(ex,ez,'pool',1e5), r=8, cx=ex+nx*sg*-.8, cz=ez+nz*sg*-.8; hwQ(pb,[cx-r,H+.07,cz-r],[cx+r,H+.07,cz-r],[cx+r,H+.07,cz+r],[cx-r,H+.07,cz+r],[0,1,0],[[0,0],[1,0],[1,1],[0,1]],'#ffffff'); } } }
// sign faces: one canvas, a cell per sign
const HWSG={c:null,n:0,tex:null};
function hwSignCell(draw){ if(!HWSG.c){ HWSG.c=document.createElement('canvas'); HWSG.c.width=1024; HWSG.c.height=2048; } const k=HWSG.n++, x0=(k%4)*256, y0=(k>>2)*128, x=HWSG.c.getContext('2d');
  x.save(); x.translate(x0,y0); draw(x,256,128); x.restore(); return [x0/1024,1-(y0+128)/2048,(x0+256)/1024,1-y0/2048]; }
function hwPanel(x,top,lines,tab,arrow){ const W=256,Hh=128; x.fillStyle='#0b6a3b'; x.fillRect(0,0,W,Hh); x.strokeStyle='#f4f4ee'; x.lineWidth=4; x.strokeRect(5,5,W-10,Hh-10);
  if(tab){ x.fillStyle='#f4f4ee'; x.fillRect(W-98,5,93,30); x.fillStyle='#0b6a3b'; x.font='800 22px Archivo, Arial, sans-serif'; x.textAlign='center'; x.fillText(tab,W-51,28); }
  x.fillStyle='#f4f4ee'; x.textAlign='left'; x.font='800 18px Archivo, Arial, sans-serif'; if(top) x.fillText(top,16,32);
  x.font='700 34px Archivo, Arial, sans-serif'; lines.forEach((l,i)=>x.fillText(l,16,top?72+i*34:58+i*38,W-(arrow?76:30)));
  if(arrow){ x.save(); x.translate(W-40,Hh-38); x.rotate(arrow); x.fillStyle='#f4f4ee'; x.beginPath(); x.moveTo(0,-22); x.lineTo(16,-2); x.lineTo(6,-2); x.lineTo(6,20); x.lineTo(-6,20); x.lineTo(-6,-2); x.lineTo(-16,-2); x.closePath(); x.fill(); x.restore(); } }
{ const H=HWY.H, q={};
  const panel=(s,o,w,h,y,uv,face)=>{ hwAt(s,o,q); const nx=-q.dz, nz=q.dx, fx=q.dx*face, fz=q.dz*face, b=hwB(q.x,q.z,'sign',1e5), g=hwB(q.x,q.z,'conc');
    const P=(u,v,d)=>[q.x+nx*u+fx*d,y+v,q.z+nz*u+fz*d], A=P(-w/2,0,0), B=P(w/2,0,0), C=P(w/2,h,0), D=P(-w/2,h,0);
    hwQ(b,A,B,C,D,[fx,0,fz],face*(q.dx*nz-q.dz*nx)>0?[[uv[2],uv[1]],[uv[0],uv[1]],[uv[0],uv[3]],[uv[2],uv[3]]]:[[uv[0],uv[1]],[uv[2],uv[1]],[uv[2],uv[3]],[uv[0],uv[3]]],'#ffffff');
    hwQ(g,P(-w/2,0,-.08),P(w/2,0,-.08),P(w/2,h,-.08),P(-w/2,h,-.08),[-fx,0,-fz],null,'#6f7378'); };
  for(const r of HWY.ramps){ if(r.kind!=='off') continue; const sg=r.side, g=hwLeg(((r.s0%HWY.L)+HWY.L)%HWY.L), dirN=r.dir>0?g.up:g.dn, s=r.s0-r.dir*40, face=-r.dir;
    const ex=hwSignCell(x=>hwPanel(x,'',[r.nm],'EXIT '+r.no,Math.PI/4)), rt=hwSignCell(x=>hwPanel(x,g.nm.replace(' Expy','').replace('Don Valley Pkwy','DVP'),[dirN],'',0));
    // the gantry: posts on the median and the outside barrier, a pair of beams across
    for(const o of [sg*.2,sg*10.1]){ hwAt(s,o,q); hwPrism(hwB(q.x,q.z,'conc'),q.x,q.z,q.dx,q.dz,.38,.38,H+.6,H+7.7,.06,'#8a8f94'); }
    for(const dy of [6.9,7.45]) for(const d of [-.25,.25]){ const a={},c={}; hwAt(s+d,sg*.2,a); hwAt(s+d,sg*10.1,c); const gb=hwB(a.x,a.z,'conc'); hwQ(gb,[a.x,H+dy,a.z],[c.x,H+dy,c.z],[c.x,H+dy+.22,c.z],[a.x,H+dy+.22,a.z],[a.dx*Math.sign(d),0,a.dz*Math.sign(d)],null,'#8a8f94'); }
    panel(s+face*.3,sg*6.4,4.6,2.3,H+5.0,ex,face); panel(s+face*.3,sg*2.4,3.6,2.3,H+5.0,rt,face);
    // and a small EXIT sign on a post at the gore
    const gp=r.pts.find(p=>!p.hide&&p.o-r.w>10.9&&Math.abs(p.y-H)<.3); if(gp){ const sn=hwSignCell(x=>hwPanel(x,'',['EXIT'],'',Math.PI/4)), o=sg*(10+gp.o-r.w)/2; /* between the two barriers, once the gore has opened up */ hwAt(gp.s,o,q); hwPrism(hwB(q.x,q.z,'conc'),q.x,q.z,q.dx,q.dz,.12,.12,gp.y,gp.y+2.4,0,'#8a8f94'); panel(gp.s+face*.1,o,1.4,.7,gp.y+2.2,sn,face); }
    HWE.off.push(r); }
  HWSG.tex=new THREE.CanvasTexture(HWSG.c); HWSG.tex.anisotropy=MAXANI; }
// ---- into meshes ----
HWY.pool=new THREE.MeshBasicMaterial({map:poolMat.map,transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false}); // the highway lights' pools: their own, so they show in every preset (the city's are drawn by the HD shader instead)
HWY.meshes=[]; HWY.MATS={deck:HWM.deck,ramp:HWM.ramp,street:HWM.street,conc:MAT.plain,head:lampHeadMat,pool:HWY.pool,asph:new THREE.MeshLambertMaterial({vertexColors:true})}; HWY.MATS.asph.userData.surf='ground';
HWY.signMat=HWY.MATS.sign=new THREE.MeshLambertMaterial({map:HWSG.tex,emissiveMap:HWSG.tex,emissive:0x000000});
function hwFlush(){ for(const b of HWB.values()){ if(!b.p.length) continue; const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(b.p,3)); g.setAttribute('normal',new THREE.Float32BufferAttribute(b.n,3)); g.setAttribute('uv',new THREE.Float32BufferAttribute(b.u,2)); g.setAttribute('color',new THREE.Float32BufferAttribute(b.c,3)); g.setIndex(b.i); g.computeBoundingSphere();
    const m=new THREE.Mesh(g,HWY.MATS[b.mat]); m.castShadow=b.mat==='conc'; m.receiveShadow=b.mat!=='pool'&&b.mat!=='head'; if(b.mat==='pool') m.renderOrder=1; m.matrixAutoUpdate=false; scene.add(m); HWY.meshes.push(m); }
  HWB.clear(); }
hwFlush();
// ================= the outskirts =================
// Past the city and the ring: fields and woods, the main roads carried on with their real names, and the suburbs along them (houses, strip plazas,
// warehouses out by the airport, and the towers of North York). Each kind is one instanced mesh per side of town, so it's only a handful of draws.
{ const RS=Math.random; { let a=CITY*31+7; Math.random=()=>{ a=(a+0x6D2B79F5)|0; let t=Math.imul(a^(a>>>15),1|a); t=(t+Math.imul(t^(t>>>7),61|t))^t; return ((t^(t>>>14))>>>0)/4294967296; }; }
  farGround.material=new THREE.MeshLambertMaterial({color:'#71894f'}); farGround.receiveShadow=true;
  const AR=HWY.ar, NQ={}, CS=800;
  const PEAR=(x,z,m)=>x>-2080-m&&x<-1040+m&&z>-1880-m&&z<-930+m, CIT=(x,z,m)=>x>CITYB.x0-m&&x<CITYB.x1+m&&z>CITYB.z0-m&&z<CITYB.z1+m;
  const onRoad=(x,z,m)=>AR.some(a=>x>a.x0-m&&x<a.x1+m&&z>a.z0-m&&z<a.z1+m)||HWY.ext.some(e=>x>e.x0-m&&x<e.x1+m&&z>e.z0-m&&z<e.z1+m);
  const nearHw=(x,z,m)=>{ const n=hwNear(x,z,NQ); if(n.d<m&&Math.abs(n.o)<m+10) return true; for(const r of HWY.ramps){ if(n.s<r.sMin-m-20||n.s>r.sMax+m+20) continue; for(let k=0;k<r.pts.length;k+=3){ const p=r.pts[k]; if(Math.abs(p.x-x)<m+4&&Math.abs(p.z-z)<m+4) return true; } } return false; };
  const free=(x,z,hw,hd,m,hm)=>{ for(const [dx,dz] of [[0,0],[-hw,-hd],[hw,-hd],[hw,hd],[-hw,hd]]){ const px=x+dx, pz=z+dz; if(px<WB.x0+30||px>WB.x0+WB.w-40||pz<WB.z0+30||pz>249) return false; if(CIT(px,pz,3)||PEAR(px,pz,25)||onRoad(px,pz,m)||nearHw(px,pz,hm===undefined?30:hm)||!isLand(px,pz)) return false; } return true; };
  const reg=(x,z)=>z<-906?0:x<-900?1:2, K=[[],[],[]]; // the north, the west and the east side
  const put=(kind,x,y,z,w,h,d,ry,col)=>{ const r=K[reg(x,z)]; (r[kind]=r[kind]||[]).push([x,y,z,w,h,d,ry||0,col]); };
  const box=(x,z,w,d,h,col,kind,ry)=>{ put(kind||'far',x,h/2,z,w,h,d,ry,col); BMBOX.push([x,z,ry?d:w,ry?w:d,h]); addCollider(x-(ry?d:w)/2,x+(ry?d:w)/2,z-(ry?w:d)/2,z+(ry?w:d)/2,h); };
  const tree=(x,z,s)=>{ window.tree(x,z,(s||rnd(.85,1.35))*1.08,pick(['#456f31','#4f7d36','#3b622c','#5a8439','#4a7533','#62803a'])); const t=TREES[TREES.length-1]; t.out=1; if(t.col) t.col.brk={tree:t}; }; // (the city's own trees: they get the leafy look, fall when you hit them)
  const flat=(x0,z0,x1,z1,y,col)=>hwQ(hwB((x0+x1)/2,(z0+z1)/2,'asph',CS),[x0,y,z0],[x1,y,z0],[x1,y,z1],[x0,y,z1],[0,1,0],null,col);
  const sflat=(x0,z0,x1,z1,y,col)=>{ for(const r of hxCut(Math.min(x0,x1),Math.min(z0,z1),Math.max(x0,x1),Math.max(z0,z1))) flat(r[0],r[1],r[2],r[3],y,col); }; // a sidewalk, open where a subway stair goes down through it
  // the main roads, cut at every crossing (the crossings are plain asphalt, so no lines run through them)
  const cross=[]; for(const a of AR) if(a.ns) for(const b of AR) if(!b.ns&&a.c>=b.x0&&a.c<=b.x1&&b.c>=a.z0&&b.c<=a.z1) cross.push([a.c,b.c]);
  for(const [x,z] of cross) flat(x-8,z-8,x+8,z+8,.031,'#3a3c40');
  for(const a of AR){ const cuts=[a.ns?a.z0:a.x0]; for(const [x,z] of cross) if(a.ns?x===a.c:z===a.c){ const c=a.ns?z:x; cuts.push(c-8,c+8); } cuts.push(a.ns?a.z1:a.x1); cuts.sort((p,q)=>p-q);
    for(let k=0;k+1<cuts.length;k+=2){ const u0=cuts[k], u1=cuts[k+1]; if(u1-u0<.5) continue; const A=[],B=[],UA=[],UB=[];
      for(let u=u0;;u=Math.min(u1,u+40)){ if(a.ns){ A.push([a.x0,.03,u]); B.push([a.x1,.03,u]); } else { A.push([u,.03,a.z1]); B.push([u,.03,a.z0]); } UA.push([0,u/12]); UB.push([1,u/12]); if(u>=u1) break; }
      for(let i=0;i+1<A.length;i++) hwQ(hwB(A[i][0],A[i][2],'street',CS),A[i],B[i],B[i+1],A[i+1],[0,1,0],[UA[i],UB[i],UB[i+1],UA[i+1]]); 
      // sidewalks both sides, where there's nothing in the way (not under a highway, not into the city)
      for(const sd of [-1,1]){ let run=null; const ok=u=>{ const x=a.ns?a.c+sd*11:u, z=a.ns?u:a.c+sd*11; return !CIT(x,z,1)&&!nearHw(x,z,14)&&!PEAR(x,z,2); };
        for(let u=u0+2;;u=Math.min(u1-2,u+8)){ const g=ok(u); if(g&&run===null) run=u; if((!g||u>=u1-2)&&run!==null){ if(u-run>4){ if(a.ns) sflat(a.c+sd*9.6,run,a.c+sd*12.4,u,.028,'#aaa69d'); else sflat(run,a.c+sd*9.6,u,a.c+sd*12.4,.028,'#aaa69d'); } run=null; } if(u>=u1-2) break; } } } }
  // street lights down the main roads
  const LP=[[],[],[]]; for(const a of AR){ const L=a.ns?a.z1-a.z0:a.x1-a.x0; for(let u=20,k=0;u<L-10;u+=46,k++){ const sd=k%2?1:-1; let x,z,ry; if(a.ns){ x=a.c+sd*9.4; z=a.z0+u; ry=sd<0?Math.PI/2:-Math.PI/2; } else { x=a.x0+u; z=a.c+sd*9.4; ry=sd<0?0:Math.PI; }
      if(cross.some(([cx,cz])=>Math.abs(cx-x)<14&&Math.abs(cz-z)<14)||CIT(x,z,2)||nearHw(x,z,12)||PEAR(x,z,5)||HXHOLE.some(h=>x>h[0]-4&&x<h[2]+4&&z>h[1]-4&&z<h[3]+4)) continue; LP[reg(x,z)].push([x,z,ry]); } } // (none in front of a subway entrance)
  // the blocks between the main roads, and what each one is
  const xsN=[-1000,-800,-480,-320,0,400,640,960,1050], zsN=[-1900,-1760,-1440,-1120,-930], xsW=[-2100,-1840,-1520,-1200,-970], zsW=[-930,-640,-320,-80,0,240], xsE=[880,960,1050], zsE=[-906,-720,-640,-320,0,252];
  const blocks=[]; const grid=(xs,zs)=>{ for(let i=0;i+1<xs.length;i++) for(let j=0;j+1<zs.length;j++) blocks.push({x0:xs[i],x1:xs[i+1],z0:zs[j],z1:zs[j+1]}); };
  grid(xsN,zsN); grid(xsW,zsW); grid(xsE,zsE);
  const WALL=['#d8cdbd','#c9b79c','#e6e1d6','#b9a58a','#a8664f','#9c5a45','#cfc6b8','#b8b3a8','#d9c7a5','#8f5c46'], ROOF=['#3b3d42','#4a4340','#2f3035','#5a4a40','#44474d','#6a5446'];
  const BIG=['#cfc8bc','#bdb6a9','#d8d2c6','#a9a39a','#c7bba6','#b3b8bb'];
  for(const B of blocks){ const cx=(B.x0+B.x1)/2, cz=(B.z0+B.z1)/2, w=B.x1-B.x0, d=B.z1-B.z0; if(w<40||d<40) continue;
    let t; const r=Math.random();
    if(Math.abs(cx)<220&&cz<-1100&&cz>-1780) t='tower'; // North York Centre, up Yonge
    else if(PEAR(cx,cz,320)) t=r<.75?'ind':'plaza';
    else if(cx<-900&&cz<-600) t=r<.5?'ind':'res';
    else t=r<.12?'park':r<.3?'plaza':r<.4&&cx<0?'ind':'res';
    if(t==='res'){ // a subdivision: side streets every 64 m, houses facing them, yards behind
      for(let zs=B.z0+40;zs<B.z1-22;zs+=64){ const x0=B.x0+8, x1=B.x1-8; if(!free((x0+x1)/2,zs,0,0,1,20)) {}
        let segOk=false; for(let x=x0+10;x<x1-10;x+=14) if(free(x,zs,4,4,1,22)){ segOk=true; break; } if(!segOk) continue;
        // the street itself, in the pieces that are clear
        let run=null; for(let x=x0;x<=x1+.1;x+=8){ const ok=x<x1&&free(x+4,zs,4,4,.5,20); if(ok&&run===null) run=x; if((!ok||x>=x1)&&run!==null){ flat(run,zs-4,Math.min(x,x1),zs+4,.026,'#3c3e42'); BMROADS.push({pts:[[run,zs],[Math.min(x,x1),zs]],w:8,col:'#2b313c'}); run=null; } }
        for(const sd of [-1,1]) for(let x=x0+9+rnd(0,4);x<x1-8;x+=rnd(14,17)){ const hw=rnd(9,12), hd=rnd(10,12.5), hz=zs+sd*(4+6.5+hd/2); if(!free(x,hz,hw/2+1,hd/2+1,2)) continue;
          const h=rnd(5.2,7.4), col=pick(WALL); box(x,hz,hw,hd,h,col,'house'); put('roof',x,h,hz,hw+.6,rnd(2.3,3.2),hd+.6,0,pick(ROOF));
          flat(x-1.6,zs+sd*4,x+1.6,zs+sd*(4+6.5),.022,'#77736c'); // the driveway
          if(Math.random()<.55){ const tx=x+rnd(-4,4), tz=hz+sd*(hd/2+rnd(4,9)); if(free(tx,tz,1,1,2)) tree(tx,tz); } } } }
    else if(t==='plaza'){ // a strip plaza at the back, its parking lot out front, a couple of pads by the road
      const along=w>=d, L=Math.min((along?w:d)-50,rnd(80,150)), D=rnd(22,32), h=rnd(6,8.5), bx=along?cx+rnd(-10,10):B.x0+18+D/2+20, bz=along?B.z0+18+D/2+20:cz+rnd(-10,10);
      const fx=along?bx:bx+D/2+2, fz=along?bz+D/2+2:bz; // the front edge
      if(free(bx,bz,(along?L:D)/2,(along?D:L)/2,4)){ box(bx,bz,along?L:D,along?D:L,h,pick(BIG),'big'); put('big',along?bx:bx+D/2,h+.6,along?bz+D/2:bz,along?L:.5,1.2,along?.5:L,0,pick(['#7a2a2a','#2a4a7a','#2f6a3a','#6a5a2a'])); // the sign band
        const p0x=along?bx-L/2:fx, p1x=along?bx+L/2:Math.min(B.x1-12,fx+60), p0z=along?fz:bz-L/2, p1z=along?Math.min(B.z1-12,fz+60):bz+L/2; if(free((p0x+p1x)/2,(p0z+p1z)/2,0,0,1,26)) flat(p0x,p0z,p1x,p1z,.024,'#4b4c50');
        for(let k=0;k<2;k++){ const px=along?bx+rnd(-L/2+12,L/2-12):B.x1-20, pz=along?B.z1-22:bz+rnd(-L/2+12,L/2-12); if(free(px,pz,8,8,3)) box(px,pz,rnd(12,16),rnd(12,16),rnd(4.5,5.5),pick(BIG),'big'); } }
      for(let k=0;k<10;k++){ const tx=rnd(B.x0+14,B.x1-14), tz=rnd(B.z0+14,B.z1-14); if(free(tx,tz,2,2,2)&&!onRoad(tx,tz,30)) tree(tx,tz); } }
    else if(t==='ind'){ // warehouses and their yards
      for(let k=0;k<6;k++){ const ww=rnd(50,130), dd=rnd(36,80), x=rnd(B.x0+12+ww/2,B.x1-12-ww/2), z=rnd(B.z0+12+dd/2,B.z1-12-dd/2); if(!(B.x1-B.x0>ww+24&&B.z1-B.z0>dd+24)) continue; if(!free(x,z,ww/2+6,dd/2+6,3)) continue;
        box(x,z,ww,dd,rnd(9,13),pick(BIG),'big'); flat(x-ww/2,z+dd/2,x+ww/2,z+dd/2+18,.024,'#55565a'); } }
    else if(t==='tower'){ // apartment and office towers on podiums, with trees round them
      for(let k=0;k<7;k++){ const ww=rnd(20,30), dd=rnd(20,30), x=rnd(B.x0+30,B.x1-30), z=rnd(B.z0+30,B.z1-30); if(!free(x,z,ww/2+10,dd/2+10,3)) continue;
        box(x,z,ww+12,dd+12,7,pick(BIG),'big'); box(x,z,ww,dd,rnd(40,125),pick(CONC),'far'); }
      for(let k=0;k<26;k++){ const tx=rnd(B.x0+14,B.x1-14), tz=rnd(B.z0+14,B.z1-14); if(free(tx,tz,2,2,2)) tree(tx,tz); } }
    else { for(let k=0;k<Math.min(140,w*d/700);k++){ const tx=rnd(B.x0+12,B.x1-12), tz=rnd(B.z0+12,B.z1-12); if(free(tx,tz,2,2,2,24)) tree(tx,tz,rnd(.9,1.5)); } } } // a park, or the woods
  // woods along the highways out past the city, both sides
  { const q={}; for(let s=0;s<HWY.L;s+=rnd(16,40)) for(const sd of [1,-1]){ if(Math.random()<.3) continue; const o0=sd*rnd(30,62), s0=s+rnd(-6,6), n=3+(Math.random()*7|0); // a clump of trees
    for(let k=0;k<n;k++){ hwAt(s0+rnd(-14,14),o0+rnd(-9,9),q); if(CIT(q.x,q.z,0)||PEAR(q.x,q.z,10)||onRoad(q.x,q.z,4)||nearHw(q.x,q.z,22)||q.x<WB.x0+30||q.z>249||!isLand(q.x,q.z)) continue; tree(q.x,q.z,rnd(.9,1.45)); } } }
  // and out where the suburbs thin out, along the edge of the world, more towers far off (the skyline you see from the city)
  for(let n=0;n<70;n++){ const x=rnd(WB.x0+60,WB.x0+WB.w-60), z=rnd(WB.z0+40,WB.z0+160); if(free(x,z,14,14,8)) box(x,z,rnd(18,30),rnd(18,30),rnd(30,90),pick(CONC),'far'); }
  // into meshes
  const GEO={far:new THREE.BoxGeometry(1,1,1),house:new THREE.BoxGeometry(1,1,1),big:new THREE.BoxGeometry(1,1,1)};
  { const g=new THREE.BufferGeometry(), p=[-.5,0,-.5, .5,0,-.5, .5,0,.5, -.5,0,.5, -.5,1,0, .5,1,0], idx=[0,4,1, 1,4,5, 2,5,3, 3,5,4, 0,3,4, 1,5,2]; g.setAttribute('position',new THREE.Float32BufferAttribute(p,3)); g.setIndex(idx); GEO.roof=g.toNonIndexed(); GEO.roof.computeVertexNormals(); }
  const MT={far:new THREE.MeshLambertMaterial({map:texRes,emissiveMap:texResE,emissive:0x000000}),big:new THREE.MeshLambertMaterial(),roof:new THREE.MeshLambertMaterial()};
  MT.house=MT.far; MT.big.userData.surf='prop'; MT.roof.userData.surf='roof'; SKYLINE.mat=MT.far;
  const m4=new THREE.Matrix4(), q4=new THREE.Quaternion(), e3=new THREE.Euler(), v3=new THREE.Vector3(), s3=new THREE.Vector3(), col=new THREE.Color(); HWY.sub=[];
  K.forEach(R=>{ for(const kind in R){ const L=R[kind]; if(!L.length) continue; const im=new THREE.InstancedMesh(kind==='house'?GEO.far:GEO[kind],MT[kind],L.length); let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9,y1=0;
      L.forEach((b,k)=>{ const [x,y,z,w,h,d,ry,c]=b; m4.compose(v3.set(x,y,z),q4.setFromEuler(e3.set(0,ry,0)),s3.set(w,h,d)); im.setMatrixAt(k,m4); im.setColorAt(k,col.set(c)); x0=Math.min(x0,x-w); x1=Math.max(x1,x+w); z0=Math.min(z0,z-d); z1=Math.max(z1,z+d); y1=Math.max(y1,y+h); });
      im.instanceColor.needsUpdate=true; const g2=im.geometry.clone(); g2.boundingSphere=new THREE.Sphere(new THREE.Vector3((x0+x1)/2,y1/2,(z0+z1)/2),hyp(x1-x0,z1-z0,y1)/2+5); im.geometry=g2;
      im.castShadow=true; im.receiveShadow=true; im._icg=1; im.matrixAutoUpdate=false; scene.add(im); HWY.sub.push(im); } });
  LP.forEach(L=>{ if(!L.length) return; let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9; for(const l of L){ x0=Math.min(x0,l[0]); x1=Math.max(x1,l[0]); z0=Math.min(z0,l[1]); z1=Math.max(z1,l[1]); } const bs=new THREE.Sphere(new THREE.Vector3((x0+x1)/2,3.5,(z0+z1)/2),hyp(x1-x0,z1-z0)/2+10);
    const mk=(geo,mat)=>{ const g2=geo.clone(); g2.boundingSphere=bs.clone(); return new THREE.InstancedMesh(g2,mat,L.length); }, pole=mk(LAMPM.pg,lam('#3a3d44')), head=mk(LAMPM.hg,lampHeadMat), pool=mk(new THREE.PlaneGeometry(15,15).rotateX(-Math.PI/2).translate(0,.07,-3.2),HWY.pool);
    L.forEach((l,k)=>{ m4.compose(v3.set(l[0],0,l[1]),q4.setFromEuler(e3.set(0,l[2],0)),s3.set(1,1,1)); pole.setMatrixAt(k,m4); head.setMatrixAt(k,m4); pool.setMatrixAt(k,m4); addCollider(l[0]-.2,l[0]+.2,l[1]-.2,l[1]+.2,7,true); });
    pole.castShadow=true; pool.renderOrder=1; pole._icg=head._icg=pool._icg=1; pole.matrixAutoUpdate=head.matrixAutoUpdate=pool.matrixAutoUpdate=false; scene.add(pole); scene.add(head); scene.add(pool); HWY.sub.push(pole,head,pool); });
  hwFlush(); Math.random=RS; }
// ---- nothing growing or standing through a deck ----
{ for(let k=TREES.length-1;k>=0;k--){ const t=TREES[k], top=5.8*(t.s||1)+.6; if(hwUnder(t.x,t.z,-5)<top||HWY.piers.some(p=>hyp(p.x-t.x,p.z-t.z)<p.r+1.4)||hwTop(t.x,t.z,.5)>=0){ if(t.col) t.col.h=0; TREES.splice(k,1); } }
  const z0=new THREE.Matrix4().makeScale(0,0,0);
  for(let k=LAMPS.length-1;k>=0;k--){ const l=LAMPS[k]; if(hwUnder(l[0],l[1],-5)<7.6||HWY.piers.some(p=>hyp(p.x-l[0],p.z-l[1])<p.r+.8)){ for(const m of [l.mp,l.mh,l.mq]) if(m){ m.setMatrixAt(l.k,z0); m.instanceMatrix.needsUpdate=true; } if(l.col) l.col.h=0; LAMPS.splice(k,1); } } }

// ================= being up there =================
HWY.lx=P.x; HWY.lz=P.z;
// the player on foot finds the floor near the one they were on (a teleport starts from the street again)
{ const rH1=rampH; rampH=function(x,z,y){ if(y===undefined&&P.mode==='foot'&&x===P.x&&z===P.z&&Math.abs(x-HWY.lx)+Math.abs(z-HWY.lz)>20) return rH1(x,z,.15); return rH1(x,z,y); }; }
// the Gardiner's ramps at Spadina and Yonge run out over the edge of the quay: up on one (or on any deck) you're on the road, not in the lake
{ const sk=lkCarSink, dv=lkDive; lkCarSink=function(c){ if(hwTop(c.pos.x,c.pos.z,(c.pos.y||0)+.9)>.5) return; return sk(c); };
  lkDive=function(){ if(P.mode==='foot'&&HWY.py>.5&&hwTop(P.x,P.z,HWY.py+.5)>.5) return; return dv(); }; }
// barriers remember which side of them you were on last frame, so nothing slips through one between two frames
{ const rc=resolveCar, nq={}; resolveCar=function(v){ HWY.cur=v; const n=rc(v); HWY.cur=null;
    if(hwNearHw(v.pos.x,v.pos.z)){ const q=hwNear(v.pos.x,v.pos.z,nq); if(q.d<1){ v._ho=q.o; v._hs=q.s; v._hy=v.pos.y||0; } else v._ho=undefined; } else v._ho=undefined; return n; }; }
// a car up on a deck isn't in the way of one down on the street (and the other way round)
blocked=function(v,fx,fz){ const vy=v.pos.y||0;
  for(let i=0;i<vehicles.length;i++){ const o=vehicles[i]; if(o===v)continue; const rx=o.pos.x-v.pos.x, rz=o.pos.z-v.pos.z; if(Math.abs(rx)>13||Math.abs(rz)>13)continue; if(Math.abs((o.pos.y||0)-vy)>3) continue;
    const f=rx*fx+rz*fz; if(f<=0||f>10)continue; if(Math.abs(rx*fz-rz*fx)<2.6) return true; }
  if(P.mode==='foot'&&Math.abs(pY()-vy)<3){ const rx=P.x-v.pos.x, rz=P.z-v.pos.z, f=rx*fx+rz*fz; if(f>0&&f<8&&Math.abs(rx*fz-rz*fx)<2) return true; }
  if(vy<3) for(let i=0;i<trams.length;i++){ const t=trams[i]; for(let k=4;k<=8;k+=4){ const px=v.pos.x+fx*k, pz=v.pos.z+fz*k; if(px>t.box.minx-1&&px<t.box.maxx+1&&pz>t.box.minz-1&&pz<t.box.maxz+1) return true; } }
  return false; };
// ---- highway traffic: cars that keep their lane, change lanes, slow for the car ahead, and take the exits ----
const HWQ2={}, HWQ3={};
function hwLaneO(v){ return v.hwSide*(v.hwLane?6.4:2.8); }
function hwPutOn(v,s,side,lane,sp){ const q=hwAt(s,side*(lane?6.4:2.8),HWQ3), dx=q.dx*side, dz=q.dz*side;
  v.pos.set(q.x,HWY.H,q.z); v.air=false; v.vy=0; v.pitch=0; v.fallen=false; v.h=Math.atan2(dx,dz); v.vx=dx*sp; v.vz=dz*sp; v.mesh.rotation.set(0,v.h,0); v.mesh.position.copy(v.pos);
  Object.assign(v,{ai:'hw',driver:true,wp:null,goal:null,hwSide:side,hwLane:lane,hwO:side*(lane?6.4:2.8),hwR:null,hwT:0,hwX:null,hwLC:rnd(8,30),cruise:rnd(22,28),wait:0,ignore:0}); dressFor(v); }
function hwPutRamp(v,r){ const p=r.pts[0], b=r.pts[2]||r.pts[1]; v.pos.set(p.x,p.y,p.z); v.air=false; v.vy=0; v.pitch=0; v.fallen=false; v.h=Math.atan2(b.x-p.x,b.z-p.z); v.vx=Math.sin(v.h)*8; v.vz=Math.cos(v.h)*8; v.mesh.rotation.set(0,v.h,0); v.mesh.position.copy(v.pos);
  Object.assign(v,{ai:'hw',driver:true,wp:null,goal:null,hwSide:r.side,hwLane:1,hwO:r.side*6.4,hwR:r,hwT:0,hwX:null,hwLC:rnd(8,30),cruise:rnd(22,28),wait:0,ignore:0}); dressFor(v); }
// the point t metres along a ramp (in the order you drive it)
function hwRampPt(r,t,q){ const A=r.pts; t=clamp(t,0,r.L); let lo=0, hi=A.length-1; while(hi-lo>1){ const m=(lo+hi)>>1; if(A[m].t<=t) lo=m; else hi=m; }
  const a=A[lo], b=A[hi], k=b.t>a.t?(t-a.t)/(b.t-a.t):0; q.x=a.x+(b.x-a.x)*k; q.z=a.z+(b.z-a.z)*k; q.y=a.y+(b.y-a.y)*k; return q; }
function hwAhead(v,fx,fz,look){ // the nearest car (or the player) in my way, up to look metres ahead: its distance and speed along my heading
  let bd=look, bs=99; const vy=v.pos.y||0;
  const chk=(x,z,y,vx,vz,w)=>{ const rx=x-v.pos.x, rz=z-v.pos.z; if(Math.abs(y-vy)>2.5) return; const f=rx*fx+rz*fz; if(f<=0||f>=bd) return; if(Math.abs(rx*fz-rz*fx)>w) return; bd=f; bs=vx*fx+vz*fz; };
  for(const o of vehicles) if(o!==v&&Math.abs(o.pos.x-v.pos.x)<look+6&&Math.abs(o.pos.z-v.pos.z)<look+6) chk(o.pos.x,o.pos.z,o.pos.y||0,o.vx||0,o.vz||0,2.3);
  if(P.mode==='foot') chk(P.x,P.z,pY(),0,0,1.8);
  return [bd,bs]; }
function aiHw(v,dt){
  const p=v.pos, fx=Math.sin(v.h), fz=Math.cos(v.h), vf=v.vx*fx+v.vz*fz, sp=Math.max(0,vf); let tx,tz,target=v.cruise;
  const look=8+.7*sp;
  if(v.hwR){ const r=v.hwR; // on a ramp: follow it, and at the end hand over to the streets (off) or join the outer lane (on)
    const near=hwRampPt(r,v.hwT,HWQ2); let gone=hyp(near.x-p.x,near.z-p.z); for(let k=0;k<6&&v.hwT<r.L;k++){ const n2=hwRampPt(r,v.hwT+1.5,HWQ3); const g2=hyp(n2.x-p.x,n2.z-p.z); if(g2<gone){ v.hwT+=1.5; gone=g2; } else break; }
    if(gone>9||Math.abs(near.y-(p.y||0))>2.5){ v.hwR=null; snapRoad(v); v.ai='road'; return [0,0]; } // knocked off it
    if(v.hwT>=r.L-2){ v.hwR=null; if(r.kind==='off'){ snapRoad(v); v.cruise=rnd(9,13); return [0,0]; } v.hwLane=1; v.hwO=r.side*6.4; v.hwLC=rnd(6,20); }
    else { const t=hwRampPt(r,v.hwT+look,HWQ3); tx=t.x; tz=t.z; target=r.kind==='off'?Math.max(12,v.cruise*(1-v.hwT/r.L)):Math.min(v.cruise,12+v.hwT/r.L*16); } }
  if(!v.hwR){ const n=hwNear(p.x,p.z,HWQ2); if(n.d>3||Math.abs(n.o)>12||(p.y||0)<HWY.H-1.5){ snapRoad(v); v.ai='road'; return [0,0]; } // fell off, or got pushed somewhere odd
    const side=v.hwSide, s=n.s;
    // lane changes now and then, when the other lane is clear
    v.hwLC-=dt; if(v.hwLC<=0&&!v.hwX){ v.hwLC=rnd(10,35); const to=v.hwLane?0:1, oo=side*(to?6.4:2.8); const q=hwAt(s,oo,HWQ3);
      if(!vehicles.some(o=>o!==v&&Math.abs((o.pos.y||0)-p.y)<2.5&&hyp(o.pos.x-q.x,o.pos.z-q.z)<16)) v.hwLane=to; }
    // an exit coming up on my side: take it sometimes (from the outer lane)
    for(const r of HWE.off){ if(r.side!==side) continue; const ds=(r.s0-s)*side; if(ds<0||ds>look+4) continue; if(v.hwX===r) break; if(v.hwX===false) break;
      if(v.hwLane&&Math.random()<.35){ v.hwX=r; } else v.hwX=false; break; }
    if(v.hwX&&v.hwX!==false){ const r=v.hwX, ds=(r.s0-s)*side; if(ds<=1){ v.hwR=r; v.hwT=Math.max(0,-ds); v.hwX=null; return aiHw(v,dt); } }
    else if(v.hwX===false){ let still=false; for(const r of HWE.off){ if(r.side!==side) continue; const ds=(r.s0-s)*side; if(ds>-30&&ds<look+4) still=true; } if(!still) v.hwX=null; }
    v.hwO+=(hwLaneO(v)-v.hwO)*Math.min(1,dt*.7);
    const t=hwAt(s+side*look,v.hwO,HWQ3); tx=t.x; tz=t.z; const g=hwLeg(((s%HWY.L)+HWY.L)%HWY.L); if(g.k) target=Math.min(target,Math.sqrt(5.5*g.R)); }
  // keep a gap to whatever is ahead
  const [ad,as]=hwAhead(v,fx,fz,Math.max(14,sp*2.2+8)); if(ad<99){ const gap=ad-v.s.L; target=Math.min(target,Math.max(0,as)+Math.max(0,(gap-6)*.5)); if(gap<4) target=0; }
  if(target<.5&&sp<.5){ v.wait+=dt; if(v.wait>12){ v.wait=0; v.hwLane=v.hwLane?0:1; } } else v.wait=0;
  // pure pursuit: the turn that carries me through the point ahead
  const diff=angDiff(v.h,Math.atan2(tx-p.x,tz-p.z)), tps=2.1*Math.min(1,Math.max(sp,2)/7)*(1-.45*Math.min(1,sp/v.s.max)), want=2*Math.max(sp,3)*Math.sin(diff)/look;
  const thr=target<.5?(vf>.3?-1:0):vf<target-.6?.75:vf>target+2?-.6:vf>target+.6?0:.25;
  return [thr,clamp(want/tps,-1,1)]; }
// bring traffic up onto the highway near you, and let it go again when you're far from it
HWY.tk=0;
function hwTraffic(dt){ HWY.tk-=dt; if(HWY.tk>0) return; HWY.tk=.7; const pp=playerPos(), R=rdist().r;
  const hw=vehicles.filter(v=>v.ai==='hw'&&!v.isPlayer); const n=hwNear(pp.x,pp.z,{}); const near=n.d<20&&Math.abs(n.o)<R*.6;
  const want=near?Math.round(clamp(R/30,5,10)):0; if(hw.length>=want) return;
  // a traffic car that's far from you and out of sight
  let best=null, bd=-1; for(const v of vehicles){ if(v.isPlayer||v.dev||v.busy||v.role!=='traffic'||!v.driver||v.wrecked||v.s.custom||v.s.bike||v.ai==='hw') continue; const d=hyp(v.pos.x-pp.x,v.pos.z-pp.z); if(d>bd&&d>70){ bd=d; best=v; } }
  if(!best) return;
  const cam=camera.position, cf=new THREE.Vector3(); camera.getWorldDirection(cf);
  for(let tries=0;tries<12;tries++){ // somewhere along the ring 80..R metres from you, best out of view
    const onR=Math.random()<.18; if(onR){ const rs=HWY.ramps.filter(r=>r.kind==='on'&&hyp(r.pts[0].x-pp.x,r.pts[0].z-pp.z)<R*.8&&hyp(r.pts[0].x-pp.x,r.pts[0].z-pp.z)>60); if(rs.length){ const r=pick(rs), p=r.pts[0];
      if(!vehicles.some(o=>hyp(o.pos.x-p.x,o.pos.z-p.z)<14)){ hwPutRamp(best,r); repair(best); best.pos.y=p.y; best.out=false; return; } } continue; }
    const side=Math.random()<.5?1:-1, lane=Math.random()<.5?0:1, s=n.s+(Math.random()<.5?1:-1)*rnd(80,Math.max(90,R*.85)), q=hwAt(s,side*(lane?6.4:2.8),{});
    const dx=q.x-cam.x, dz=q.z-cam.z, dd=hyp(dx,dz); if(dd<70) continue; if((dx*cf.x+dz*cf.z)/dd>.5&&dd<160) continue;
    if(vehicles.some(o=>Math.abs((o.pos.y||0)-HWY.H)<3&&hyp(o.pos.x-q.x,o.pos.z-q.z)<18)) continue;
    repair(best); hwPutOn(best,s,side,lane,rnd(18,24)); best.out=false; return; } }
// ---- every frame ----
mod({ update(dt){
    if(!HWY.chu&&typeof chuFloor==='function'){ HWY.chu=1; const c0=chuFloor; chuFloor=function(x,z,y){ const f=c0(x,z,y), d=hwTop(x,z,y+.3); return d>f?d:f; }; 
      const l0=chuLand; chuLand=function(f,imp){ if(f>1.5&&Math.abs(hwTop(P.x,P.z,f+.2)-f)<.05){ HWY.py=HWY.ly=f; HWY.lx=P.x; HWY.lz=P.z; l0(0,imp); if(CHU.land) CHU.land.y=f; return; } return l0(f,imp); }; } // (the parachute file loads after this one) landing on a deck
    if(P.mode==='car'&&P.car){ HWY.py=HWY.ly=P.car.pos.y||0; HWY.yoF=0; }
    else if(P.yo!=null){ HWY.py=HWY.ly=P.yo; HWY.yoF=1; }
    else if(P.mode==='foot'){ const f=rampH(P.x,P.z);
      const fresh=HWY.yoF||Math.abs(P.x-HWY.lx)+Math.abs(P.z-HWY.lz)>20; HWY.yoF=0; // just put back on the ground from the Tower, a swim or a respawn: that isn't walking off an edge
      if(f<HWY.py-2.2&&HWY.py>3&&!(P.hp<=0)&&!fresh){ const n=hwNear(HWY.lx,HWY.lz,{}), a=hwAt(n.s,0,{}), sg=n.o>=0?1:-1, ox=-a.dz*sg, oz=a.dx*sg; chuStart(P.x+ox*.6,HWY.py,P.z+oz*.6,ox*4,0,oz*4,Math.atan2(ox,oz)); HWY.py=HWY.ly=P.yo; } // walked or got knocked off an edge
      else HWY.py=HWY.ly=f; }
    else HWY.py=HWY.ly=0;
    if(P.mode==='foot'||(P.mode==='car'&&P.car)){ const q=hwNearHw(P.x,P.z)?hwNear(P.x,P.z,HWQ2):null; if(q&&q.d<1){ P._ho=q.o; P._hs=q.s; P._hy=HWY.py; } else P._ho=undefined; }
    HWY.lx=P.x; HWY.lz=P.z;
    hwTraffic(dt);
    if(NIGHT!==HWY.nt){ HWY.nt=NIGHT; const nl=clamp((NIGHT-.3)*3,0,1); HWY.signMat.emissive.setScalar(.55*nl); HWY.pool.opacity=nl*(GFX.light?.42:.62); HWY.pool.visible=nl>0; } } });
// ================= on the map =================
{ const R=[], q={}; for(let s=0;s<=HWY.L;s+=10){ hwAt(Math.min(s,HWY.L-.01),0,q); R.push([q.x,q.z]); } BMROADS.push({pts:R,w:20,hw:true,nm:'ring'});
  for(const r of HWY.ramps){ const P=r.pts.filter(p=>!p.hide); if(P.length>1) BMROADS.push({pts:P.filter((p,k)=>k%3===0||k===P.length-1).map(p=>[p.x,p.z]),w:7,hw:true}); }
  for(const e of HWY.ext) BMROADS.push({pts:e.ns?[[(e.x0+e.x1)/2,e.z0],[(e.x0+e.x1)/2,e.z1]]:[[e.x0,(e.z0+e.z1)/2],[e.x1,(e.z0+e.z1)/2]],w:16,col:'#3a4150'});
  for(const a of HWY.ar) BMROADS.push({pts:a.ns?[[a.c,a.z0],[a.c,a.z1]]:[[a.x0,a.c],[a.x1,a.c]],w:16,col:'#3a4150',nm:a.nm});
  // the names of the new neighbourhoods, where their blocks are, and the suburbs
  const have=new Set(DISTRICTS.map(d=>d[0])), G={}; for(const k in NBK){ const t=NBK[k], nm=NAMES[t]; if(!nm||t==='valley') continue; const [i,j]=k.split(',').map(Number); (G[t]=G[t]||[]).push([(i+.5)*CELL,(j+.5)*CELL]); }
  for(const t in G){ const nm=NAMES[t].toUpperCase(); if(have.has(nm)) continue; const L=G[t]; let x=0,z=0; for(const p of L){ x+=p[0]; z+=p[1]; } x/=L.length; z/=L.length; const c=L.reduce((b,p)=>hyp(p[0]-x,p[1]-z)<hyp(b[0]-x,b[1]-z)?p:b); let lz=c[1]; for(const dz of [0,34,-34,62,-62]){ if(!DISTRICTS.some(d=>Math.abs(d[1]-c[0])<190&&Math.abs(d[2]-(c[1]+dz))<26)){ lz=c[1]+dz; break; } } DISTRICTS.push([nm,c[0],lz]); have.add(nm); }
  Object.assign(BMGREEN,{highpark:1,cemetery:1,sunny:1}); Object.assign(BMLEAFY,{foresthill:1,lawrence:1,wychwood:1,oakwood:1,deerpark:1,leaside:1,eastyork:1,beach:1,roncy:1,brockton:1,parkdale:1});
  DISTRICTS.push(['NORTH YORK',40,-1300],['DOWNSVIEW',-640,-1290],['WILLOWDALE',-160,-1600],['DON MILLS',560,-1290],['ETOBICOKE',-1440,-470],['MIMICO',-1380,140],['SCARBOROUGH',965,-1050]); }
// the route shields along the highways, and the main roads' names out past the city
mod({ bigmap(c,k){ const q={}, W=innerWidth, H=innerHeight, x0=BM.x-W/2/k, x1=BM.x+W/2/k, z0=BM.z-H/2/k, z1=BM.z+H/2/k, vis=(x,z)=>x>x0-40&&x<x1+40&&z>z0-40&&z<z1+40;
    const txt=(x,z,t,px,col,rot)=>{ c.save(); c.translate(x,z); if(rot) c.rotate(rot); c.scale(1/k,1/k); c.font=`700 ${px}px Archivo,sans-serif`; c.textAlign='center'; c.textBaseline='middle'; c.lineWidth=3.5; c.lineJoin='round'; c.strokeStyle='rgba(9,11,16,.9)'; c.strokeText(t,0,0); c.fillStyle=col; c.fillText(t,0,0); c.restore(); };
    if(k>.3){ const step=k>1?420:k>.6?700:1100; for(let s=step/2;s<HWY.L;s+=step){ hwAt(s,0,q); if(!vis(q.x,q.z)) continue; const g=q.g, t=g.nm==='Hwy 401'?'401':g.nm==='Hwy 427'?'427':g.nm==='Don Valley Pkwy'?'DVP':'GARDINER';
        c.save(); c.translate(q.x,q.z); c.scale(1/k,1/k); c.font='800 11px Archivo,sans-serif'; const w=Math.max(26,c.measureText(t).width+12); c.fillStyle='#f4f4ee'; c.strokeStyle='#14161c'; c.lineWidth=2; c.beginPath(); if(c.roundRect) c.roundRect(-w/2,-9,w,18,4); else c.rect(-w/2,-9,w,18); c.fill(); c.stroke();
        c.fillStyle=t.length<4?'#1d5fb3':'#0b6a3b'; c.textAlign='center'; c.textBaseline='middle'; c.fillText(t,0,.5); c.restore(); } }
    if(k>1.05) for(const a of HWY.ar){ const L=a.ns?a.z1-a.z0:a.x1-a.x0, st=k>2?160:320; for(let u=st/2;u<L;u+=st){ const x=a.ns?a.c:a.x0+u, z=a.ns?a.z0+u:a.c; if(vis(x,z)&&!TTC.stations.some(q=>Math.abs(q.x-x)<110/k&&Math.abs(q.z-z)<110/k)) txt(x,z,a.nm.toUpperCase(),k>2?11.5:10.5,'rgba(233,237,245,.78)',a.ns?-Math.PI/2:0); } } } });
