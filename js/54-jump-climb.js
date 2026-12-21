// Heat Six · Jumping, vaulting and climbing on foot.
// X jumps (X on a controller too; both can be changed in Controls). A running jump carries further, there's no second jump in the air,
// and a big drop still hurts the way it always did. Press it running at, or standing by, something in the way and Dev uses it:
//  · a fence, a low wall, a bench, a planter, a gravestone, a car's hood (about knee to chest high): he vaults it, a hand on top;
//  · the same but deep, or with room on top (a stoop, a ledge, a car): he hops or pulls himself up onto it;
//  · a wall, a shipping container, a low roof (up to about 2.6 m): he grabs the edge and climbs up, or over if it's thin;
//  · anything taller: just a jump. A jump at a ledge grabs it in the air.
// Also: chain-link fences (over), the roofs of the stop shelters (up), the street furniture of the newer looks (benches, planters, bins,
// newspaper boxes, mailboxes, cabinets, hedges), buses (up onto the roof, and they carry you; a streetcar only from somewhere higher),
// the highway's concrete barriers and the airport garage's low walls. Never: the airport fence, a fence taller than 2.75 m (not even
// from a roof beside it), the subway kiosks, anything indoors.
// On top it's a floor until you step off the edge (a car carries you along). Indoors (shops, homes, the terminal) he only jumps. It's all laid over the game's own
// pieces: P.yo (Dev's height off the ground) carries him, the hooks take the controls only while a move runs, smooth bodies get their pose
// after their own animation (36-gfx-anim.js) and Classic ones in the pose hook, and other players see it through a small 'jc' field.

const JCG=20, JCV=5.5, JCR=.42, JCD0=.05, JCN0=84; // gravity, take-off speed (about .75 m up), body radius in the air, probe step, probe samples (4.2 m)
const JC={st:'',t:0,T:1,own:false,yo:null,y:0,vx:0,vy:0,vz:0,peak:0,at:0,run:0,seq:0,hopH:-99,dt:.016,udt:.016,lt:-9,
  mv:{k:0,x0:0,z0:0,y0:0,h:0,h0:0,fx:0,fz:1,mat:'',snd:0,air:0,car:null,cx:0,cz:0},
  car:null,clx:0,clz:0,ch:0,ox:0,oz:0,mvx:0,mvz:0,freeT:-9,buf:-9,nat:0,fb:false,fc:null,
  hT:0,hint:'',cy:null,cv:0,camT:-9,lx:0,lz:0,gf:0,tip:false,hs:null,kb:null,seen:new Set(),
  pl:{k:0,H:0,d0:0,dep:0,lf:0,h:0,nh:0,car:null,mat:'',hop:0},pl2:{},A:null};
try{ JC.tip=!!localStorage.getItem('heatsix-jc-tip'); }catch(e){}

// ================= the controls: X on the keyboard, X on a controller (the old second punch button) =================
{ // a controller layout saved before this existed: jump takes over wherever the second punch button was
  try{ const o=JSON.parse(localStorage.getItem('heatsix-binds')||'null'); if(o&&o.pad&&o.pad.jump===undefined&&o.pad.punch2!==undefined) BIND.pad.jump=o.pad.punch2; }catch(e){}
  const BB=bindBuild; bindBuild=function(){ BB(); const m=MSN[BIND.ms.jump], k=keyName(BIND.kb.jump);
    KEYL.kb.jump=[m?m[0].toLowerCase()+m.slice(1):'',k].filter(Boolean).join(' or '); KEYL.pad.jump=PADN[BIND.pad.jump]||'—'; };
  bindBuild(); }
function jcPress(){ if(state!=='play'||CUT.on||P.lock>0||P.mode!=='foot') return;
  if(CHU.on||(P.zone==='edge'&&LAK.edge)||(typeof WK==='object'&&WK.on)){ actPunch(); return; } // where X used to punch: open the parachute, jump off the Tower, gym reps
  if(JC.st==='air'){ jcAirGrab(true); return; } // no second jump; a press in the air reaches for a ledge
  jcTry(false); }

// ================= the anatomy of a move: poses =================
// a pose: legs (hip forward, knee bend, outward, both legs turned), chest (lean, twist, roll), head, hand targets in body space (feet at 0,
// facing +z, +x is the gun-hand side) with weights, how much the feet are on the ground, whether each hand is planted on the ledge, elbows
const JCD={hl:.03,kl:.07,hr:.03,kr:.07,al:.04,ar:.04,yw:0,cx:.02,cy:0,cz:0,hx:0,lx:-.3,ly:.95,lz:.06,lw:0,rx:.3,ry:.95,rz:.06,rw:0,gc:1,pl:0,pr:0,eb:0};
const JCF=Object.keys(JCD), JCNF=JCF.length;
function jcPoseA(o){ const v=new Float32Array(JCNF); JCF.forEach((f,i)=>{ v[i]=o[f]!==undefined?o[f]:JCD[f]; }); return v; }
function jcClip(L){ const n=L.length, u=new Float32Array(n), v=new Float32Array(n*JCNF); L.forEach((k,i)=>{ u[i]=k.u; JCF.forEach((f,j)=>{ v[i*JCNF+j]=k[f]!==undefined?k[f]:JCD[f]; }); }); return {u,v,n}; }
const JCPS={
  crouch:jcPoseA({hl:.62,kl:1.18,hr:.62,kr:1.18,al:.08,ar:.08,cx:.34,hx:-.2,lx:-.3,ly:.92,lz:-.25,lw:.6,rx:.3,ry:.92,rz:-.25,rw:.6}),
  crouchR:jcPoseA({hl:.85,kl:.95,hr:.12,kr:.95,cx:.28,hx:-.15,lx:-.26,ly:1.2,lz:.3,lw:.5,rx:.3,ry:.95,rz:-.25,rw:.5}),
  rise:jcPoseA({hl:.35,kl:.5,hr:.15,kr:.3,al:.06,ar:.06,cx:-.04,hx:-.05,lx:-.28,ly:1.68,lz:.3,lw:.7,rx:.28,ry:1.68,rz:.3,rw:.7,gc:0}),
  tuck:jcPoseA({hl:.95,kl:1.45,hr:.8,kr:1.35,al:.1,ar:.1,cx:.2,hx:-.1,lx:-.32,ly:1.42,lz:.38,lw:.65,rx:.32,ry:1.42,rz:.38,rw:.65,gc:0}),
  fall:jcPoseA({hl:.42,kl:.6,hr:.3,kr:.5,al:.08,ar:.08,cx:.08,hx:.05,lx:-.52,ly:1.5,lz:.15,lw:.6,rx:.52,ry:1.5,rz:.15,rw:.6,gc:0}),
  stride:jcPoseA({hl:1.05,kl:.7,hr:-.35,kr:1.2,cx:.2,hx:-.12,lx:-.3,ly:1.0,lz:-.3,lw:.55,rx:.24,ry:1.45,rz:.4,rw:.55,gc:0}),
  flail:jcPoseA({hl:.6,kl:1.0,hr:.3,kr:.6,al:.25,ar:.25,cx:-.1,hx:-.2,lx:-.6,ly:1.9,lz:.05,lw:.8,rx:.6,ry:1.9,rz:.05,rw:.8,gc:0,eb:2}),
  land:jcPoseA({hl:.95,kl:1.6,hr:.8,kr:1.5,al:.08,ar:.08,cx:.38,hx:-.25,lx:-.3,ly:1.05,lz:.32,lw:.6,rx:.3,ry:1.05,rz:.32,rw:.6}),
  heavy:jcPoseA({hl:1.35,kl:2.2,hr:1.05,kr:2.0,al:.15,ar:.12,cx:.62,hx:-.45,lx:-.28,ly:.32,lz:.52,lw:.85,rx:.34,ry:.62,rz:.38,rw:.6}) };
// the scripted moves, key by key (u: 0 to 1 through the move); the root's path is in jcBuild
const JCC=[];
JCC[4]=jcClip([ // vault: a running hop, the far hand down on top, both legs tucked and swung through beside it, down the other side
  {u:0},
  {u:.16,hl:.85,kl:1.0,hr:.05,kr:.55,cx:.38,cy:.08,hx:-.25,lx:-.26,ly:1.25,lz:.55,lw:.8,pl:.4,rx:.34,ry:1.3,rz:.22,rw:.45,gc:.6,eb:1},
  {u:.32,hl:1.25,kl:1.75,hr:.95,kr:1.6,yw:.45,al:-.05,ar:.3,cx:.55,cy:.22,cz:.22,hx:-.35,lw:1,pl:1,rx:.62,ry:1.3,rz:.3,rw:.7,gc:0,eb:1},
  {u:.5,hl:1.45,kl:2.0,hr:1.35,kr:1.9,yw:.8,al:-.1,ar:.4,cx:.45,cy:.32,cz:.3,hx:-.3,lw:1,pl:1,rx:.66,ry:1.38,rz:.25,rw:.7,gc:0,eb:1},
  {u:.66,hl:.75,kl:.95,hr:.5,kr:.75,yw:.35,al:.02,ar:.15,cx:.25,cy:.15,cz:.12,hx:-.15,lx:-.32,ly:1.2,lz:.1,lw:.6,pl:.25,rx:.5,ry:1.3,rz:.22,rw:.6,gc:0,eb:.5},
  {u:.82,hl:.75,kl:1.25,hr:.55,kr:1.05,cx:.3,hx:-.15,lx:-.3,ly:1.1,lz:.3,lw:.45,rx:.3,ry:1.1,rz:.3,rw:.45},
  {u:1}]);
JCC[7]=jcClip([ // up onto something knee to chest high: both hands on top, a knee up, stand
  {u:0},
  {u:.2,hl:.55,kl:.95,hr:.45,kr:.85,cx:.42,hx:-.3,lx:-.25,ly:1.35,lz:.5,lw:.9,pl:.6,rx:.25,ry:1.35,rz:.5,rw:.9,pr:.6,gc:.6,eb:1},
  {u:.38,hl:.25,kl:.55,hr:1.25,kr:1.95,cx:.6,hx:-.2,lw:1,pl:1,rw:1,pr:1,gc:0,eb:1},
  {u:.6,hl:.18,kl:.65,hr:1.75,kr:2.35,cx:.78,hx:-.4,lw:1,pl:1,rw:1,pr:1,gc:0,eb:1},
  {u:.8,hl:.95,kl:1.65,hr:1.0,kr:1.5,cx:.45,hx:-.2,lx:-.3,ly:1.0,lz:.3,lw:.45,pl:.4,rx:.3,ry:1.0,rz:.3,rw:.45,pr:.4,gc:.6,eb:.5},
  {u:1}]);
const JCUP=[ // the first half of a climb: crouch, spring, grab the edge, hang, pull, chest over the top
  {u:0},
  {u:.12,hl:.65,kl:1.15,hr:.65,kr:1.15,cx:.28,hx:-.3,lx:-.3,ly:.92,lz:-.18,lw:.55,rx:.3,ry:.92,rz:-.18,rw:.55},
  {u:.28,hl:.12,kl:.2,hr:.28,kr:.45,cx:-.04,hx:-.45,lx:-.26,ly:2.1,lz:.25,lw:1,pl:.75,rx:.26,ry:2.1,rz:.25,rw:1,pr:.75,gc:0,eb:2},
  {u:.36,hl:.35,kl:.55,hr:.55,kr:.95,cx:.04,hx:-.35,lw:1,pl:1,rw:1,pr:1,gc:0,eb:2},
  {u:.5,hl:.95,kl:1.45,hr:.22,kr:.45,cx:.14,hx:-.15,lw:1,pl:1,rw:1,pr:1,gc:0,eb:1.4},
  {u:.62,hl:.22,kl:.5,hr:1.25,kr:1.95,cx:.55,hx:.05,lw:1,pl:1,rw:1,pr:1,gc:0,eb:1}];
JCC[5]=jcClip(JCUP.concat([ // climb: a knee up on top, stand
  {u:.76,hl:.25,kl:.7,hr:1.8,kr:2.4,cx:.75,hx:-.35,lw:1,pl:.95,rw:1,pr:.95,gc:0,eb:1},
  {u:.9,hl:1.0,kl:1.7,hr:1.0,kr:1.45,cx:.4,hx:-.15,lx:-.3,ly:1.0,lz:.3,lw:.4,pl:.25,rx:.3,ry:1.0,rz:.3,rw:.4,pr:.25,gc:.7,eb:.5},
  {u:1}]));
JCC[6]=jcClip(JCUP.concat([ // climb over: up to the top, legs swung over beside one hand, and off the far side
  {u:.78,hl:1.4,kl:1.9,hr:1.3,kr:1.8,yw:.8,al:-.1,ar:.35,cx:.5,cy:.3,cz:.25,hx:-.2,lw:1,pl:1,rx:.62,ry:1.35,rz:.25,rw:.6,gc:0,eb:1},
  {u:1,hl:.5,kl:.7,hr:.35,kr:.55,yw:.3,cx:.15,cy:.1,hx:.05,lx:-.45,ly:1.45,lz:.1,lw:.6,pl:.2,rx:.5,ry:1.5,rz:.15,rw:.6,gc:0}]));
const JCT=new Float32Array(JCNF), JCP=new Float32Array(JCNF), JCSD=[-1,1]; // (JCSD: the two sides, left and right)
function jcMix(J,A,B,t){ for(let f=0;f<JCNF;f++) J[f]=A[f]+(B[f]-A[f])*t; }
function jcSamp(C,u,J){ const U=C.u, V=C.v, n=C.n, F=JCNF; let i=0; while(i<n-2&&u>U[i+1]) i++; // smooth through the keys (Catmull-Rom, eased at the ends)
  const u0=U[i], u1=U[i+1], h=u1-u0||1, s=clamp((u-u0)/h,0,1), s2=s*s, s3=s2*s, a=2*s3-3*s2+1, b=s3-2*s2+s, c=-2*s3+3*s2, d=s3-s2;
  for(let f=0;f<F;f++){ const p0=V[i*F+f], p1=V[(i+1)*F+f], m0=i>0?(p1-V[(i-1)*F+f])/(u1-U[i-1])*h:0, m1=i+2<n?(V[(i+2)*F+f]-p0)/(U[i+2]-u0)*h:0; J[f]=a*p0+b*m0+c*p1+d*m1; } }

// ================= the animation state (Dev's, and one for each other player) =================
// k: 1 crouch to jump · 2 in the air · 3 a hard landing · 4 vault · 5 climb · 6 climb over · 7 hop up onto · 8 a landing dip
function jcNewA(){ return {on:false,k:0,q:0,t:0,u:0,T:1,cu:1,us:0,rel:0,d0:0,dep:0,lfr:0,run:0,v0:0,air:0,vy:0,at:0,amt:0,w:0,wf:0,ft:9,end:false,ot:0,t0:0,keepR:false,keepL:false,
  K:new Float32Array(36),n:0,m0:0,m1:0,oa:0,oy:0,fr:new Float32Array(JCNF),last:new Float32Array(JCNF),rm:false,x0:0,y0:0,z0:0,fx:0,fz:1,ox:0,oy2:0,oz:0,od:0}; }
JC.A=jcNewA();
function jcKind(A,k){ if(A.on&&!A.end){ A.fr.set(A.last); A.wf=A.w; A.ft=0; } else { A.ft=9; A.wf=0; } A.k=k; A.t=0; A.u=0; A.end=false; A.ot=0; A.on=true; }
function jcW(A,dt){ A.t+=dt; A.ft+=dt; const k=A.k; let w=1;
  if(k===1) w=Math.min(1,A.t/.07);
  else if(k===3||k===8){ const u=A.u; w=(u<.3?sst(u,0,.3):1-sst(u,.35,1))*(k===8?A.amt:1); }
  else if(k>=4) w=Math.min(1,A.t/.08);
  if(A.end){ A.ot+=dt; w*=1-sst(A.ot,0,.16); if(A.ot>=.16) A.on=false; }
  A.w=A.ft<.14?lerp(A.wf,w,sst(A.ft,0,.14)):w; }
function jcPose(A,J){ const k=A.k, P_=JCPS;
  if(k===1) J.set(A.run?P_.crouchR:P_.crouch);
  else if(k===2){ const up=sst(A.vy,.8,4), dn=sst(-A.vy,1.2,5); // push off, tuck at the top, reach for the ground; a long fall flails
    J.set(P_.tuck); jcMix(J,J,P_.rise,up); jcMix(J,J,P_.fall,dn);
    if(A.run>0){ JCT.set(P_.stride); jcMix(JCT,JCT,P_.fall,dn*.8); jcMix(J,J,JCT,A.run*(1-dn*.3)); }
    if(A.at>.6&&A.vy<-6){ const f=sst(A.at,.6,1.1), s=Math.sin(time*9)*.25; JCT.set(P_.flail); JCT[12]+=s*.15; JCT[16]-=s*.15; JCT[0]+=s; JCT[2]-=s; jcMix(J,J,JCT,f); } }
  else if(k===3) J.set(P_.heavy);
  else if(k===8) J.set(P_.land);
  else jcSamp(JCC[k],Math.min(1,A.us+(1-A.us)*A.u)*A.cu,J);
  if(A.ft<.14) jcMix(J,A.fr,J,sst(A.ft,0,.14));
  A.last.set(J); }

// ---- the root's path through a scripted move: how far along (a) and how high (y), from where it started ----
function jcBuild(A,loc){ const K=A.K, r=A.rel, d=A.d0, dp=A.dep, lf=A.lfr; let n=0; const key=(u,a,y)=>{ K[n*3]=u; K[n*3+1]=a; K[n*3+2]=y; n++; };
  if(A.k===4){ const ap=Math.max(.12,d-.5), deep=lf<r-1.6, e=d+dp+Math.max(.25,(A.free>0?A.free:9)-.35); // (e: as far as the landing goes, short of whatever stands behind)
    key(0,0,0); key(.18,ap*.55,.08); key(.32,ap,Math.max(.1,r-.55)); key(.5,d+dp*.5,r-.42);
    if(deep) key(.66,d+dp+.3,r-.62); else { key(.66,Math.min(e,d+dp+.32),Math.max(lf+.1,r-.62)); key(.82,Math.min(e,d+dp+.55),lf); key(1,Math.min(e,d+dp+.8+A.run*.35),lf); } }
  else if(A.k===7){ key(0,0,0); key(.2,Math.max(0,d-.45)*.7,.06); key(.38,Math.max(0,d-.3),Math.max(.08,r-.85)); key(.6,d-.02,r-.35); key(.8,d+.3,r-.05); key(1,d+Math.min(.6,Math.max(.3,dp*.5)),r); }
  else { const aw=Math.max(0,d-.32), yh=Math.max(0,r-2.05);
    key(0,0,0); key(.12,aw*.4,0); key(.28,aw,yh+.12); key(.36,aw,yh); key(.5,aw+.02,yh+(r-1.05-yh)*.45); key(.62,aw+.06,r-1.0);
    if(A.k===5){ key(.76,d+.08,r-.38); key(.9,d+.4,r-.04); key(1,d+Math.min(.6,Math.max(.3,dp*.5)),r); }
    else { key(.78,d+dp*.5,r-.4); key(1,d+dp+.35,Math.max(lf,r-.55)); } }
  A.n=n; A.cu=1; const e=K[(n-1)*3]; if(e<1){ for(let i=0;i<n;i++) K[i*3]/=e; A.cu=e; if(loc) A.T*=e; } // a vault into a drop ends early, falling
  const s0=(K[4]-K[1])/(K[3]||1), s1=(K[(n-1)*3+1]-K[(n-2)*3+1])/((K[(n-1)*3]-K[(n-2)*3])||1);
  A.m0=clamp(A.v0*A.T,0,3*Math.max(0,s0)); A.m1=A.k===4||A.k===6?clamp(Math.max(1.2,A.v0*.7)*A.T,0,3*Math.max(0,s1)):0;
  A.oa=A.oy=0; if(A.us>0){ A.oa=jcEval(A,A.us,1); A.oy=jcEval(A,A.us,2); } }
function jcTan(A,i,c){ const K=A.K, n=A.n; if(i===0) return c===1?A.m0:0; if(i===n-1) return c===1?A.m1:0;
  const dl=(K[i*3+c]-K[i*3-3+c])/(K[i*3]-K[i*3-3]||1), dr=(K[i*3+3+c]-K[i*3+c])/(K[i*3+3]-K[i*3]||1); if(dl*dr<=0) return 0;
  const lim=3*Math.min(Math.abs(dl),Math.abs(dr)); return clamp((dl+dr)/2,-lim,lim); }
function jcEval(A,u,c){ const K=A.K, n=A.n; let i=0; while(i<n-2&&u>K[i*3+3]) i++; const u0=K[i*3], u1=K[i*3+3], h=u1-u0||1, s=clamp((u-u0)/h,0,1), s2=s*s, s3=s2*s;
  return (2*s3-3*s2+1)*K[i*3+c]+(s3-2*s2+s)*h*jcTan(A,i,c)+(-2*s3+3*s2)*K[i*3+3+c]+(s3-s2)*h*jcTan(A,i+1,c); }
const JCR2={a:0,y:0};
function jcRoot(A,u){ const pu=A.us+(1-A.us)*u, f=1-sst(u,0,.3); JCR2.a=jcEval(A,pu,1)-A.oa*f; JCR2.y=jcEval(A,pu,2)-A.oy*f; return JCR2; } // (grabbed in mid-air: the path starts where he is)

// ================= posing the smooth bodies (anything but Classic) =================
const JCQ={L:new THREE.Quaternion(),R:new THREE.Quaternion(),U:new THREE.Quaternion(),H:new THREE.Quaternion(),q:new THREE.Quaternion(),up:new THREE.Vector3(),t:new THREE.Vector3(),hn:new THREE.Vector3()};
const JCH=[[.55,-1,-.25],[.5,.15,-1],[1,-.15,.1]]; // elbows: hanging, pushing down (back), reaching up (out)
function jcHint(s,e,o){ const i=e<1?0:1, f=e<1?e:Math.min(1,e-1), A=JCH[i], B=JCH[i+1]; return o.set(s*(A[0]+(B[0]-A[0])*f),A[1]+(B[1]-A[1])*f,A[2]+(B[2]-A[2])*f); }
const jcReach=(h,k)=>.43*Math.cos(h)+.41*Math.cos(h-k)+.085;
function jcHand(A,s,J,o){ const b=s<0?11:15, pw=s<0?J[20]:J[21]; let x=J[b], y=J[b+1], z=J[b+2]; // planted hands stay on the edge while the body moves past
  if(pw>.001&&A.k>=4&&A.k<=7){ const R=jcRoot(A,A.u), px=s*(A.k===4?.2:.24), py=A.rel-R.y+.03, pz=A.d0-R.a+.07; x+=(px-x)*pw; y+=(py-y)*pw; z+=(pz-z)*pw; }
  return o.set(x,y,z); }
function jcHD(p,J,A){ const w=A.w; if(w<=.002) return; const B=p.B, b=p.an.b, Q=JCQ, gy=p.g.position.y, pvx=B.PV.rotation.x, pvy=B.PV.rotation.y, pvz=B.PV.rotation.z;
  Q.L.copy(p.L.quaternion); Q.R.copy(p.R.quaternion); Q.U.copy(B.U.quaternion); Q.up.copy(B.U.position); Q.H.copy(p.H.quaternion);
  const kl=B.KL.rotation.x, kr=B.KR.rotation.x, fl=B.FL.rotation.x, fr=B.FR.rotation.x, air=(1-J[19])*.45;
  leg(p,-1,J[0],J[6],J[4],J[1],clamp(J[0]-J[1],-.95,.6)+air); leg(p,1,J[2],J[6],J[5],J[3],clamp(J[2]-J[3],-.95,.6)+air);
  chest(p,J[7],J[8],J[9]); p.H.rotation.set(J[10]-J[7]*.55,-J[8]*.6,-J[9]*.5); B.PV.rotation.set(J[7]*.3,J[8]*.45,J[9]*.35);
  const ny=b[19]-(.925-Math.max(jcReach(J[0],J[1]),jcReach(J[2],J[3])))*J[19]; // on the ground the body sinks into bent knees; in the air the path holds it
  if(w<.999){ p.L.quaternion.copy(Q.L.slerp(p.L.quaternion,w)); p.R.quaternion.copy(Q.R.slerp(p.R.quaternion,w)); B.U.quaternion.copy(Q.U.slerp(B.U.quaternion,w)); B.U.position.lerpVectors(Q.up,B.U.position,w);
    p.H.quaternion.copy(Q.H.slerp(p.H.quaternion,w)); B.KL.rotation.x=lerp(kl,B.KL.rotation.x,w); B.KR.rotation.x=lerp(kr,B.KR.rotation.x,w); B.FL.rotation.x=lerp(fl,B.FL.rotation.x,w); B.FR.rotation.x=lerp(fr,B.FR.rotation.x,w);
    B.PV.rotation.set(lerp(pvx,B.PV.rotation.x,w),lerp(pvy,B.PV.rotation.y,w),lerp(pvz,B.PV.rotation.z,w)); p.g.position.y=lerp(gy,ny,w); }
  else p.g.position.y=ny;
  const plain=A.k<4||A.k===8; Q.q.copy(B.U.quaternion).invert();
  for(const s of JCSD){ if(plain&&(s>0?A.keepR:A.keepL)) continue; const aw=(s<0?J[14]:J[18])*w; if(aw<=.002) continue; // (a gun or something in hand keeps its own grip in a plain jump)
    const pw=s<0?J[20]:J[21], e=plain?J[22]:J[22]+(2-J[22])*(1-pw); /* a free hand in a move swings out for balance, elbow out */
    jcHand(A,s,J,Q.t).sub(B.U.position).applyQuaternion(Q.q); armTo(p,s,Q.t,Math.min(1,aw),jcHint(s,e,Q.hn)); } }
{ const APj=animPerson; animPerson=function(p,dt,lite){ APj(p,dt,lite); const A=p.jcA; if(!A||!A.on||lite||!p.an||!p.an.b) return; if(p===dev&&(P.fly||P.mode!=='foot'||P.wet)) return; jcPose(A,JCP); jcHD(p,JCP,A); }; }

// ================= posing Classic bodies: the same pose, on straight limbs =================
const jcLegC=(h,k)=>-Math.atan2(.43*Math.sin(h)+.41*Math.sin(h-k),.43*Math.cos(h)+.41*Math.cos(h-k));
function jcClassic(p,J,A){ const w=A.w; if(w<=.002) return;
  p.L.rotation.x=lerp(p.L.rotation.x,jcLegC(J[0],J[1]),w); p.R.rotation.x=lerp(p.R.rotation.x,jcLegC(J[2],J[3]),w);
  p.L.rotation.z=(J[6]*.5-J[4])*.8*w; p.R.rotation.z=(J[6]*.5+J[5])*.8*w; // (Classic legs and heads rest at 0, so these come back by themselves)
  const plain=A.k<4||A.k===8;
  for(const s of JCSD){ if(plain&&(s>0?A.keepR:A.keepL)) continue; const aw=(s<0?J[14]:J[18])*w; if(aw<=.002) continue; const T=jcHand(A,s,J,JCQ.t), M=s<0?p.AL:p.AR;
    const dx=T.x-s*.41, dy=T.y-1.56, dz=T.z, rx=-Math.atan2(dz,-dy), rz=s*clamp(Math.atan2(s*dx,Math.hypot(dy,dz)),-.3,1.3), k=Math.min(1,aw);
    M.rotation.x=lerp(M.rotation.x,rx,k); M.rotation.z=rz*k; }
  p.g.rotation.x=lerp(p.g.rotation.x,J[7]*.45,w); p.H.rotation.x=(J[10]-J[7]*.3)*w;
  p.g.position.y-=(.925-Math.max(jcReach(J[0],J[1]),jcReach(J[2],J[3])))*J[19]*.8*w; }
const jcHDOn=p=>!!(GFX.anim&&MODELS.on&&p.hdOn);

// ================= the world: what's underfoot, what's in front =================
// a fence: see-through, thin and long (chain link, a shelter's glass). He goes over it but can't stand on it; posts, trees and lamps stay out of it
const jcFence=b=>b.see&&b.h<=3.3&&(b.maxx-b.minx<.45||b.maxz-b.minz<.45)&&Math.max(b.maxx-b.minx,b.maxz-b.minz)>=1.2;
const jcSee=b=>b.see&&!(b.h<=3&&b.maxx-b.minx>=.45&&b.maxz-b.minz>=.45)&&!jcFence(b); // see-through stuff (trees, posts) is skipped; low solid see-through things (benches) and fences count
function jcSkip(b){ if(b.h<=.3) return true; if(!JC.hs){ JC.hs=new Set(); try{ for(const s of TTC.stations) if(s.ent&&s.ent.hole) JC.hs.add(s.ent.hole); }catch(e){} } return JC.hs.has(b)||jcSee(b); } // (and the subway stairwells: walking in is the way down)
// what's never climbed, even from up on something: the airport fence (and anything standing in its line: js/49-pearson.js), a fence taller than
// 2.75 m (the Vaultline depot's, its cash cage), a stop shelter's glass (its roof is the way up), and any collider another file marks nojc
function jcLock(b){ if(b.nojc) return true; if(b._jcl) return b._jcl===1; jcShel(); let k=b.see&&b.h>2.75||!!(JC.shp&&JC.shp.has(b))?1:2;
  if(k===2&&typeof PXFN!=='undefined'){ const cx=(b.minx+b.maxx)/2, cz=(b.minz+b.maxz)/2; for(const F of PXFN) if(cx>Math.min(F[0],F[2])-.6&&cx<Math.max(F[0],F[2])+.6&&cz>Math.min(F[1],F[3])-.6&&cz<Math.max(F[1],F[3])+.6){ k=1; break; } }
  b._jcl=k; return k===1; }
// ---- buses and streetcars (js/11-transit.js): stand-ins shaped like the game's cars, so the same code climbs onto them and rides along ----
const JCTT=[]; let JCTTt=-1;
function jcTT1(o){ const t=o.ttc, sp=t.turn>=0?2.9:t.dw>0?0:t.v||0; o.pos.x=t.x; o.pos.z=t.z; o.h=t.h; o.vx=t.fx*sp; o.vz=t.fz*sp; o.mesh.visible=!t.g||t.g.visible!==false; }
function jcTT(){ if(typeof TTC!=='object'||!TTC.veh) return JCTT;
  if(JCTT.length!==TTC.veh.length){ JCTT.length=0; for(const t of TTC.veh){ const bus=t.L<15, hw=t.w/2, hl=t.L/2; // (the bus's roof unit and the streetcar's gear on top count too)
      JCTT.push({ttc:t,pos:{x:t.x,y:0,z:t.z},h:t.h,vx:0,vz:0,removed:false,mesh:{visible:true},
        s:{br:Math.hypot(hl,hw),parts:bus?[{k:'body',mn:[-hw,.45,-hl],mx:[hw,2.9,hl]},{k:'body',mn:[-1.1,2.9,-4.75],mx:[1.1,3.3,-.25]}]:[{k:'body',mn:[-hw,.6,-hl],mx:[hw,3.3,hl]},{k:'body',mn:[-1.2,3.3,-9.5],mx:[1.2,3.6,9.5]}]}}); }
    JCTTt=-1; }
  if(JCTTt!==time){ JCTTt=time; for(const o of JCTT) jcTT1(o); } return JCTT; }
const JCVL=[null,null], jcVs=()=>{ JCVL[0]=vehicles; JCVL[1]=jcTT(); return JCVL; }; // every car, then every bus and streetcar
// ---- things with no collider of their own: the stop shelters' roofs, and the street furniture the newer looks put on the sidewalks ----
// a piece: a box in its own frame (turned by c, s the way the cars are), its top, and flags: 2 turned, 4 only seen from outside (you can stand under a roof, or in a bench)
const JCXP=[]; let JCXn=0;
function jcXA(x,z,c,s,x0,x1,z0,z1,h,fl){ let o=JCXP[JCXn]; if(!o) o=JCXP[JCXn]={x:0,z:0,c:1,s:0,x0:0,x1:0,z0:0,z1:0,h:0,fl:0}; o.x=x; o.z=z; o.c=c; o.s=s; o.x0=x0; o.x1=x1; o.z0=z0; o.z1=z1; o.h=h; o.fl=fl; JCXn++; }
// the street furniture (js/34-gfx-city.js), by kind: [x0, x1, z0, z1, top] in its own frame
const JCDK={bench:[-.86,.86,-.35,.24,.9],planter:[-.52,.52,-.52,.52,.6],bin:[-.61,.61,-.31,.31,1.24],news:[-.22,.22,-.2,.2,1.05],mail:[-.29,.29,-.27,.27,1.3],cab:[-.5,.5,-.27,.27,1.3],hedge:[-1,1,-.3,.3,.78],shelter:[-1.95,1.95,-.83,.83,2.45]};
const JCCK=new Map(), jcCK=(i,j)=>{ const k=(i+100)*1000+j+100; let s=JCCK.get(k); if(!s){ s='S'+i+','+j; JCCK.set(k,s); } return s; };
// the stop shelters' roofs, found once from their glass (js/11-transit.js builds the glass as colliders and the roof as a picture)
let JCSH=null;
function jcShel(){ if(JCSH) return JCSH; JCSH=new Map(); JC.shp=new Set(); const near=(x,z,r,f)=>{ for(let i=Math.floor((x-r)/CELL);i<=Math.floor((x+r)/CELL);i++) for(let j=Math.floor((z-r)/CELL);j<=Math.floor((z+r)/CELL);j++) for(const b of COL.get((i+100)*1000+j+100)||[]) if(b.see&&b.h===2.5) f(b); };
  try{ for(const st of TTC.stops){ if(!st.shelter) continue; const ew=st.r.axis==='x';
      near(st.x,st.z,11,b=>{ const w=b.maxx-b.minx, d=b.maxz-b.minz, bx=(b.minx+b.maxx)/2, bz=(b.minz+b.maxz)/2; if(JC.shp.has(b)||(ew?w:d)<3.3||(ew?d:w)>.15||hyp(bx-st.x,bz-st.z)>11) return; // the back panel
        const sx=ew?bx:bx+Math.sign(st.x-bx)*.72, sz=ew?bz+Math.sign(st.z-bz)*.72:bz, ax=ew?1.76:.81, az=ew?.81:1.76, r={x0:sx-ax,x1:sx+ax,z0:sz-az,z1:sz+az}; // (its middle is .72 in from the back, toward the street)
        near(sx,sz,2,q=>{ if(q.minx>r.x0-.15&&q.maxx<r.x1+.15&&q.minz>r.z0-.15&&q.maxz<r.z1+.15) JC.shp.add(q); });
        const k=(Math.floor(sx/CELL)+100)*1000+Math.floor(sz/CELL)+100; if(!JCSH.has(k)) JCSH.set(k,[]); JCSH.get(k).push(r); }); } }catch(e){}
  return JCSH; }
// everything of that sort near a box: into JCXP[0..n)
function jcXtra(xa,xb,za,zb){ JCXn=0; const SH=jcShel(), cd=typeof CDS==='object'&&CDS.on;
  for(let i=Math.floor((xa-2)/CELL);i<=Math.floor((xb+2)/CELL);i++) for(let j=Math.floor((za-2)/CELL);j<=Math.floor((zb+2)/CELL);j++){
    const L=SH.get((i+100)*1000+j+100); if(L) for(const r of L) if(r.x1>xa&&r.x0<xb&&r.z1>za&&r.z0<zb) jcXA((r.x0+r.x1)/2,(r.z0+r.z1)/2,1,0,(r.x0-r.x1)/2,(r.x1-r.x0)/2,(r.z0-r.z1)/2,(r.z1-r.z0)/2,2.51,4); // (2.51: the roof, not the glass under its edge)
    const c=cd?CDS.cells.get(jcCK(i,j)):null; if(!c||!c.L||!c.m) continue;
    for(const o of c.L){ const d=JCDK[o.k]; if(!d||o.gone||o.x<xa-2||o.x>xb+2||o.z<za-2||o.z>zb+2) continue; const sx=o.sx===undefined?1:o.sx, sy=o.sy===undefined?1:o.sy, sz=o.sz===undefined?1:o.sz; jcXA(o.x,o.z,Math.cos(o.r||0),Math.sin(o.r||0),d[0]*sx,d[1]*sx,d[2]*sz,d[3]*sz,(o.y||0)+d[4]*sy,6); } } // (sized the way it was drawn: hedges come taller and shorter)
  return JCXn; }
function jcCarTop(v,x,z,e){ const s=v.s; if(!s.parts||s.custom||s.bike||v.removed||!v.mesh.visible) return -99; const rx=x-v.pos.x, rz=z-v.pos.z, R=(s.br||5)+1; if(rx>R||rx<-R||rz>R||rz<-R) return -99;
  const c=Math.cos(v.h), sn=Math.sin(v.h), lx=rx*c-rz*sn, lz=rx*sn+rz*c; let t=-99;
  for(const q of s.parts){ if(q.k!=='body'&&q.k!=='cab') continue; if(lx>q.mn[0]-e&&lx<q.mx[0]+e&&lz>q.mn[2]-e&&lz<q.mx[2]+e&&q.mx[1]>t) t=q.mx[1]; }
  return t>-99?(v.pos.y||0)+t:-99; }
// the floor under a point for feet at y: the ground or a highway deck, the lake, the top of a box, a car's, bus's or shelter's roof, a bench
// (whatever is highest, up to a small step above y)
function jcFloor(x,z,y){ let f=rampH(x,z,y-.45); if(!isLand(x,z)&&f<.05) f=WATER_Y; JC.nat=f; JC.fb=false; JC.fc=null; const top=y+.35, e=.18;
  const arr=COL.get((Math.floor(x/CELL)+100)*1000+Math.floor(z/CELL)+100);
  if(arr) for(const b of arr){ if(b.h>top||b.h<=f||jcSkip(b)||jcFence(b)) continue; if(x>b.minx-e&&x<b.maxx+e&&z>b.minz-e&&z<b.maxz+e){ f=b.h; JC.fb=true; } }
  for(const L of jcVs()) for(const v of L){ const t=jcCarTop(v,x,z,e*.6); if(t>f&&t<=top){ f=t; JC.fc=v; JC.fb=false; } }
  const n=jcXtra(x-.3,x+.3,z-.3,z+.3); for(let k=0;k<n;k++){ const o=JCXP[k]; if(o.h>top||o.h<=f) continue; const rx=x-o.x, rz=z-o.z, lx=rx*o.c-rz*o.s, lz=rx*o.s+rz*o.c, m=o.fl&2?.08:e;
    if(lx>o.x0-m&&lx<o.x1+m&&lz>o.z0-m&&lz<o.z1+m){ f=o.h; JC.fb=true; JC.fc=null; } }
  return f; }
const jcIndoor=x=>!!shopIn||x>1200||!!(ONL.on&&ONL.inside)||(typeof pxIn==='function'&&pxIn(P.x,P.z));
// the height of everything along three lines (the middle and either shoulder), every 5 cm out to 4.2 m
const JCS=new Float32Array(JCN0), JCO=new Int16Array(JCN0), JCI=[]; let JCIn=0;
function jcIv(t0,t1,h,nx,nz,car,nc){ let o=JCI[JCIn]; if(!o) o=JCI[JCIn]={t0:0,t1:0,h:0,nx:0,nz:0,car:null,nc:false}; o.t0=t0; o.t1=t1; o.h=h; o.nx=nx; o.nz=nz; o.car=car; o.nc=nc; JCIn++; }
function jcNC(b){ if(!JC.kb){ JC.kb=new Set(); try{ for(const s of TTC.stations){ const e=s.ent; if(!e) continue; /* the subway kiosks: glass sides under a roof, not for climbing */
  for(let i=Math.floor((e.x-4)/CELL);i<=Math.floor((e.x+4)/CELL);i++) for(let j=Math.floor((e.z-4)/CELL);j<=Math.floor((e.z+4)/CELL);j++) for(const q of COL.get((i+100)*1000+j+100)||[]) if(q.h>.3&&Math.abs((q.minx+q.maxx)/2-e.x)<3.2&&Math.abs((q.minz+q.maxz)/2-e.z)<3.2) JC.kb.add(q); } }catch(e){} } return JC.kb.has(b); }
function jcSlab(ox,oz,fx,fz,x0,x1,z0,z1,D,h,car,c,sn,fl){ let t0=-1e9, t1=1e9, nx=0, nz=0; // a line through a box (in the box's own frame): where it's inside, and the face it enters by
  if(Math.abs(fx)<1e-6){ if(ox<=x0||ox>=x1) return; } else { let a=(x0-ox)/fx, b=(x1-ox)/fx, g=-1; if(a>b){ const q=a; a=b; b=q; g=1; } if(a>t0){ t0=a; nx=g; nz=0; } if(b<t1) t1=b; }
  if(Math.abs(fz)<1e-6){ if(oz<=z0||oz>=z1) return; } else { let a=(z0-oz)/fz, b=(z1-oz)/fz, g=-1; if(a>b){ const q=a; a=b; b=q; g=1; } if(a>t0){ t0=a; nx=0; nz=g; } if(b<t1) t1=b; }
  if(t1<=t0||t1<=0||t0>=D||((fl&4)&&t0<=0)) return; // (fl: 1 not for climbing, 2 turned, 4 skipped from inside)
  if(fl&2){ const wx=nx*c+nz*sn, wz=-nx*sn+nz*c; nx=wx; nz=wz; } jcIv(Math.max(0,t0),Math.min(D,t1),h,nx,nz,car,!!(fl&1)); }
// the highway's concrete barriers (js/48-highways.js keeps them as lines along the road, not boxes): where this line crosses one at Dev's level
const JCHQ={}, JCHA={};
function jcHwy(x,z,fx,fz,y,D){ if(typeof hwNearHw!=='function'||!hwNearHw(x,z)) return; const n=hwNear(x,z,JCHQ); if(n.d>1) return;
  const a=hwAt(n.s,0,JCHA), ux=-a.dz, uz=a.dx, rate=fx*ux+fz*uz, so=n.o; if(Math.abs(rate)<.2) return; // (running along one: nothing to go over)
  const nw=hwWallsL(n.s), sg=rate>0?-1:1; for(let i=0;i<nw;i++){ const W=HWWL[i]; if(!(Math.abs(y-W.y)<.6||(W.fill&&y<W.y))) continue; // (a ramp's low wall reaches the ground: up onto the ramp from beside it)
    let t0=(W.o-.28-so)/rate, t1=(W.o+.28-so)/rate; if(t0>t1){ const q=t0; t0=t1; t1=q; } if(t0<=0||t0>=D) continue; jcIv(t0,Math.min(D,t1),W.y+.85,ux*sg,uz*sg,null,false); } }
function jcProbe(x,z,h,y){ const fx=Math.sin(h), fz=Math.cos(h), px=fz, pz=-fx, D=JCN0*JCD0, S=JC.seen; JCIn=0; S.clear();
  const xa=Math.min(x,x+fx*D)-.3, xb=Math.max(x,x+fx*D)+.3, za=Math.min(z,z+fz*D)-.3, zb=Math.max(z,z+fz*D)+.3;
  for(let i=Math.floor(xa/CELL);i<=Math.floor(xb/CELL);i++) for(let j=Math.floor(za/CELL);j<=Math.floor(zb/CELL);j++){ const arr=COL.get((i+100)*1000+j+100); if(!arr) continue;
    for(const b of arr){ if(b.maxx<xa||b.minx>xb||b.maxz<za||b.minz>zb||b.h<y-6||S.has(b)||jcSkip(b)) continue; S.add(b);
      const nc=jcLock(b)||b.h>1.3&&jcNC(b); for(let r=-1;r<=1;r++) jcSlab(x+px*.2*r,z+pz*.2*r,fx,fz,b.minx,b.maxx,b.minz,b.maxz,D,b.h,null,1,0,nc?1:0); } }
  for(const L of jcVs()) for(const v of L){ const s=v.s; if(!s.parts||s.custom||v.removed||!v.mesh.visible) continue; const rx=x-v.pos.x, rz=z-v.pos.z, R=D+(s.br||5)+1; if(Math.abs(rx)>R||Math.abs(rz)>R) continue;
    const vy=v.pos.y||0; if(vy>y+3||vy<y-6) continue; const c=Math.cos(v.h), sn=Math.sin(v.h), lfx=fx*c-fz*sn, lfz=fx*sn+fz*c;
    for(const q of s.parts){ if(q.k!=='body'&&q.k!=='cab') continue;
      for(let r=-1;r<=1;r++){ const ox=rx+px*.2*r, oz=rz+pz*.2*r; jcSlab(ox*c-oz*sn,ox*sn+oz*c,lfx,lfz,q.mn[0],q.mx[0],q.mn[2],q.mx[2],D,vy+q.mx[1],v,c,sn,2); } } }
  const nx=jcXtra(xa,xb,za,zb); for(let k=0;k<nx;k++){ const o=JCXP[k]; if(o.h<y+.3) continue; const rx=x-o.x, rz=z-o.z, c=o.c, sn=o.s, lfx=fx*c-fz*sn, lfz=fx*sn+fz*c;
    for(let r=-1;r<=1;r++){ const ox=rx+px*.2*r, oz=rz+pz*.2*r; jcSlab(ox*c-oz*sn,ox*sn+oz*c,lfx,lfz,o.x0,o.x1,o.z0,o.z1,D,o.h,null,c,sn,o.fl); } }
  jcHwy(x,z,fx,fz,y,D);
  if(typeof PXLG==='object'&&x>PXLG.x0-6&&x<PXLG.x1+6&&z>PXLG.z0-6&&z<PXLG.z1+6) for(const w of PXLG.wall){ if(y+.3>=w.y1||y+1.5<=w.y0) continue; // the airport garage's low walls round its upper decks (js/55-pearson-life.js)
    for(let r=-1;r<=1;r++) jcSlab(x+px*.2*r,z+pz*.2*r,fx,fz,w.minx,w.maxx,w.minz,w.maxz,D,w.y1,null,1,0,0); }
  for(let i=0;i<JCN0;i++){ const d=(i+.5)*JCD0; let m=-99, o=-1; for(let k=0;k<JCIn;k++){ const I=JCI[k]; if(d>=I.t0&&d<I.t1&&I.h>m){ m=I.h; o=k; } } JCS[i]=m; JCO[i]=o; } }
// read the profile: what's there, and what Dev can do with it
const jcLim=i=>{ const I=JCI[JCO[i]]; return I&&I.car?2.95:2.75; }; // how high above his feet he'll climb: a bus's roof is a stretch higher than a wall
function jcRead(x,z,h,y,fwd,air){ const pl=JC.pl, S=JCS, N=JCN0, st=JCD0, fx=Math.sin(h), fz=Math.cos(h); pl.k=0; pl.hop=0; pl.h=h; pl.fr=9;
  const reach=air?.95:fwd>5.5?1.75:fwd>2.5?1.35:1.05;
  let s=-1; for(let i=0;i<N;i++) if(S[i]>y+.3){ s=i; break; }
  if(s<0||(s+.5)*st>reach) return pl;
  let H=S[s], i1=s, end=0, ex=0;
  for(let g=0;g<4;g++){ i1=s; while(i1+1<N&&Math.abs(S[i1+1]-H)<.3) i1++; end=i1+1>=N?0:S[i1+1]>H?1:2; // 0 runs on, 1 something taller behind, 2 drops away
    const L0=JCI[JCO[s]], L1=JCI[JCO[i1+1]], on=L0&&L0.car&&L1&&L1.car===L0.car&&S[i1+1]-H<=.45&&H-y<=jcLim(s)?.45:0; // (on: one more step up the same vehicle, a bus's roof unit behind its edge)
    if(end===1&&(i1-s+1)*st<.45&&S[i1+1]-y<=jcLim(i1+1)+on){ s=i1+1; H=S[s]; ex=Math.max(ex,on); continue; } break; } // a lip in front of something higher (a car's side under its roof) is part of it
  const rel=H-y, I=JCI[JCO[s]], car=I?I.car:null, bike=!!(car&&car.s.bike), d0=I?Math.max(.05,I.t0):s*st, dep=(i1-s+1)*st;
  if(rel<.3||rel>jcLim(s)+ex||(I&&I.nc)) return pl;
  const sd=d0+(end===0?.55:Math.min(.55,dep*.5)), sx=x+fx*sd, sz=z+fz*sd, hu=typeof hwUnder==='function'?hwUnder(sx,sz,H):1e9;
  const room=!bike&&(end===0||dep>=.5)&&!lkWall(sx,sz,H,.3)&&hu-H>1.95;
  let lf=-99, land=false;
  if(end===2){ const j1=Math.min(N-1,i1+11); for(let q=i1+1;q<=j1;q++) if(S[q]>lf) lf=S[q]; const ld=(i1+1)*st+.5, lx=x+fx*ld, lz=z+fz*ld; let nf=rampH(lx,lz,y-.45); if(!isLand(lx,lz)&&nf<.05) nf=WATER_Y;
    lf=Math.max(lf,nf); land=lf<H-.3&&!lkWall(lx,lz,Math.max(lf,y-.3),.3);
    let q=i1+1; const cl=Math.max(lf,y)+.3; while(q<N&&S[q]<=cl) q++; if(q<N) pl.fr=(q-i1-1)*st; } // how far past it he can go before the next thing in the way (a vault stops short of it)
  const indoor=jcIndoor(x); let k=0;
  if(rel<=1.3){ if(end===2&&land&&dep<=(car?2.6:1.8)&&!indoor) k=4; else if(rel<=.72&&!air&&!bike) pl.hop=1; else if(room&&!indoor) k=7; } // (indoors: counters, sofas, the airport's lines stay what they are)
  else if(!indoor&&!bike&&(!air||rel<=2.25)){ if(room) k=5; else if(end===2&&dep<=.8&&land&&!car) k=6; }
  pl.k=k; pl.H=H; pl.d0=d0; pl.dep=dep; pl.lf=lf; pl.car=car; pl.nh=I&&(I.nx||I.nz)?Math.atan2(-I.nx,-I.nz):h; pl.mat=car||(rel>2.3&&dep>2)?'metal':'concrete'; return pl; }
function jcPlan(x,z,h,y,fwd,air){ jcProbe(x,z,h,y); const pl=jcRead(x,z,h,y,fwd,air);
  if((pl.k||pl.hop)&&!air){ const d=angDiff(h,pl.nh); if(Math.abs(d)>.04&&Math.abs(d)<.75){ Object.assign(JC.pl2,pl); jcProbe(x,z,pl.nh,y); jcRead(x,z,pl.nh,y,fwd,air); // square up to the face
      if(pl.k!==JC.pl2.k||pl.hop!==JC.pl2.hop) Object.assign(pl,JC.pl2); } }
  return pl; }

// ================= starting a move =================
function jcCan(){ return state==='play'&&!CUT.on&&P.mode==='foot'&&!P.car&&P.lock<=0&&!P.fly&&!P.wet&&!P.zone&&!P.hideDev&&!P.aiming&&!P.scoped&&!(P.punchT>0)&&!P.eat&&!JC.st&&
  time-JC.freeT<.1&&(P.yo==null||(JC.own&&P.yo===JC.yo))&&STASH.t<0&&!EXIT.dev&&!ENT.on&&!wheel.open&&!(hasPhone()&&HSPhone.isOpen())&&!CHU.on&&!LAK.dive&&!LAK.climb&&!BNO.on&&
  !(typeof WK==='object'&&WK.on)&&!(TRANSIT.riding&&TRANSIT.riding()); }
function jcTry(buf){ if(!jcCan()){ if(!buf) JC.buf=time; return false; } JC.buf=-9;
  const h=P.h, fwd=JC.mvx*Math.sin(h)+JC.mvz*Math.cos(h), y=pY(), pl=fwd>-.5?jcPlan(P.x,P.z,h,y,Math.max(0,fwd),false):null;
  if(pl&&pl.k) jcMove(pl,y,false); else jcJump(pl&&pl.hop?pl:null); return true; }
function jcSetY(y){ P.yo=JC.yo=y; JC.own=true; if(typeof HWY==='object'){ HWY.py=HWY.ly=y; } }
function jcRelease(f){ if(JC.own&&P.yo===JC.yo) P.yo=null; JC.own=false; JC.yo=null; JC.car=null; if(typeof HWY==='object'&&f!==undefined){ HWY.py=HWY.ly=Math.max(0,f); HWY.lx=P.x; HWY.lz=P.z; } }
function jcSnd(kind,v){ if(!HSA()) return; try{ if(kind==='step') HSAudio.footstep(shopIn?'wood':'concrete',null); else HSAudio.impact(kind,null,v||.5); }catch(e){} }
function jcJump(hop){ const A=JC.A, sp=hyp(JC.mvx,JC.mvz), k=sp>10?10/sp:1; JC.vx=JC.mvx*k; JC.vz=JC.mvz*k;
  if(JC.car&&JC.own){ JC.vx+=JC.car.vx||0; JC.vz+=JC.car.vz||0; }
  if(hop){ const fx=Math.sin(hop.h), fz=Math.cos(hop.h), f=JC.vx*fx+JC.vz*fz, want=clamp(hop.d0*2.6+1.2,2.4,4.2); if(f<want){ JC.vx+=fx*(want-f); JC.vz+=fz*(want-f); } } // a step up ahead: enough push to land on it
  JC.hopH=hop?hop.H:-99; JC.run=sp>6.5?1:0; JC.y=pY(); JC.peak=JC.y; JC.at=0; jcSetY(JC.y); JC.car=null; JC.st='pre'; JC.t=0; JC.T=JC.run?.06:.1;
  A.run=JC.run; A.keepR=!!HAND.mesh||P.weapon!=='fists'; A.keepL=P.weapon!=='fists'&&(GUNDIM[P.weapon]||{}).two!=='pistol'; A.q=++JC.seq; jcKind(A,1); }
function jcMove(pl,y0,air){ const m=JC.mv, A=JC.A, h=pl.h, fx=Math.sin(h), fz=Math.cos(h), v0=clamp(air?hyp(JC.vx,JC.vz):JC.mvx*fx+JC.mvz*fz,0,8), r=pl.H-y0, d=pl.d0, dp=pl.dep, run=v0>5.5?1:0;
  m.k=pl.k; m.x0=P.x; m.z0=P.z; m.y0=y0; m.h=h; m.h0=P.h; m.fx=fx; m.fz=fz; m.mat=pl.mat; m.snd=0; m.air=air?1:0;
  let T=pl.k===4?(.5+.1*r+.07*dp)*(run?.86:1)+Math.max(0,d-.7)/7:pl.k===7?.5+.22*r+Math.max(0,d-.5)/5:clamp(.82+.25*(r-1.3),.82,1.2)+Math.max(0,d-.5)/5+(pl.k===6?.25:0);
  A.k=pl.k; A.rel=r; A.d0=d; A.dep=dp; A.lfr=(pl.lf>-50?pl.lf:y0)-y0; A.run=run; A.v0=v0; A.air=air?1:0; A.us=air&&pl.k!==4?(pl.k===7?.2:.28):0; A.T=T*(1-A.us*.8); A.free=pl.fr||9; jcBuild(A,true); A.free=9;
  m.car=pl.car||null; if(m.car){ if(m.car.ttc) jcTT1(m.car); m.cx=m.car.pos.x; m.cz=m.car.pos.z; } // (a car or a bus that pulls away mid-climb takes him with it)
  A.keepR=A.keepL=false; if(HAND.it) handAway(true); P.aiming=false; P.aimHit=null; JC.car=null;
  JC.st='move'; JC.t=0; JC.T=A.T; JC.y=y0; jcSetY(y0); A.q=++JC.seq; const k=A.k; jcKind(A,k); }

// ================= every frame of a move =================
function jcStep(dt){ const A=JC.A; P.aimT=0; if(P.punchT>0) P.punchT=0; animLimbs(dev,0,0);
  if(JC.st==='pre'){ JC.t+=dt; A.u=Math.min(1,JC.t/JC.T); P.x+=JC.vx*dt*.7; P.z+=JC.vz*dt*.7; resolve(P,.5); P.moving=false;
    if(JC.t>=JC.T){ JC.st='air'; JC.vy=JCV+JC.run*.3; JC.at=0; jcKind(A,2); A.vy=JC.vy; jcSnd('step'); } return; }
  if(JC.st==='air'){ jcAir(dt); return; }
  if(JC.st==='land'){ JC.t+=dt; A.u=Math.min(1,JC.t/JC.T); P.moving=false; if(JC.own&&JC.car) jcCarry(); if(JC.t>=JC.T){ JC.st=''; } return; } // (a hard landing on a moving car rides with it too)
  if(JC.st==='move') jcScript(dt); }
function jcAir(dt){ const A=JC.A, pad=PAD.on&&inputMode==='pad'; JC.at+=dt;
  // a little steering in the air: never faster than the jump began (or a walk), never a second push
  let ix=0, iz=0, m=0; if(pad&&(PAD.lx||PAD.ly)){ const fx=Math.sin(camA), fz=Math.cos(camA); ix=-fx*PAD.ly-fz*PAD.lx; iz=-fz*PAD.ly+fx*PAD.lx; m=Math.min(1,hyp(ix,iz)); if(m>0){ ix/=hyp(ix,iz); iz/=hyp(ix,iz); P.h+=angDiff(P.h,Math.atan2(ix,iz))*Math.min(1,dt*5); } }
  else { const up=keys.KeyW||keys.ArrowUp, dn=keys.KeyS||keys.ArrowDown, lf=keys.KeyA||keys.ArrowLeft, rt=keys.KeyD||keys.ArrowRight; P.h+=((lf?1:0)-(rt?1:0))*2.2*dt; const f=(up?1:0)-(dn?.6:0); if(f){ ix=Math.sin(P.h)*Math.sign(f); iz=Math.cos(P.h)*Math.sign(f); m=Math.abs(f); } }
  if(m>0){ const tv=Math.max(hyp(JC.vx,JC.vz),2.4)*m; let dx=ix*tv-JC.vx, dz=iz*tv-JC.vz; const l=hyp(dx,dz), mx=4.5*dt; if(l>mx){ dx*=mx/l; dz*=mx/l; } JC.vx+=dx; JC.vz+=dz; }
  JC.vy=Math.max(-45,JC.vy-JCG*dt); const y0=JC.y; let y=y0+JC.vy*dt; const qx=P.x, qz=P.z; P.x+=JC.vx*dt; P.z+=JC.vz*dt;
  let ry=Math.max(y,y0); if(JC.vy>0&&JC.hopH>ry) ry=Math.max(ry,JC.hopH-.29); else if(jcIndoor(P.x)) ry=JC.nat; // (rising onto a step: it's not a wall; indoors counters and shelves are)
  const f0=JC.vx*Math.sin(P.h)+JC.vz*Math.cos(P.h), wet=P.wet; if(!isLand(P.x,P.z)) P.wet=true; const n=resolve(P,JCR,ry); P.wet=wet; // (over the lake the quay's edge doesn't hold you back)
  if(n){ const vn=JC.vx*n[0]+JC.vz*n[1]; if(vn<0){ JC.vx-=vn*n[0]; JC.vz-=vn*n[1]; } }
  if(jcCarsPush(JCR,Math.max(y,y0))) { JC.vx*=.6; JC.vz*=.6; }
  jcHold(qx,qz,JCR,true);
  if(typeof hwUnder==='function'){ const u=hwUnder(P.x,P.z,y0); if(y+1.85>u){ y=Math.min(y,u-1.85); if(JC.vy>0) JC.vy=0; } } // a deck overhead
  const f=jcFloor(P.x,P.z,Math.max(y,y0));
  if(y<=f&&JC.vy<=0){ JC.y=f; jcLand(f); return; }
  if(y>JC.peak) JC.peak=y; JC.y=y; jcSetY(y); A.vy=JC.vy; A.at=JC.at; P.moving=true; P.spd=hyp(JC.vx,JC.vz);
  if(JC.vy<0&&y-f>9&&f>-50){ jcToSky(); return; } // a long way down: the falling (and parachute) code takes it from here
  if(JC.at>.06&&(n||++JC.gf%2===0)) jcAirGrab(false,n?f0:0); } // (running into a wall: reach for its top as you hit it)
function jcAirGrab(pressed,f0){ if(JC.st!=='air') return; const h=P.h, fwd=Math.max(f0||0,JC.vx*Math.sin(h)+JC.vz*Math.cos(h)); if(fwd<.6&&!pressed) return;
  const pl=jcPlan(P.x,P.z,h,JC.y,Math.max(0,fwd),true); if(pl.k&&(pl.k!==4||pressed||fwd>2)) jcMove(pl,JC.y,true); }
// a fence that stays shut (the airport's, the depot's and its cash cage, anything a helper marks nojc) holds even when he jumps at it from up high, off a truck's roof beside it:
// only a hole in it lets him through. Its own box stops him below its top; this stops him above it too
function jcHold(qx,qz,r,air){ const arr=COL.get((Math.floor(P.x/CELL)+100)*1000+Math.floor(P.z/CELL)+100); if(!arr) return;
  for(const b of arr){ if(b.h<=.3||P.x<b.minx-r||P.x>b.maxx+r||P.z<b.minz-r||P.z>b.maxz+r||!jcLock(b)||(JC.shp&&JC.shp.has(b))) continue; // (not the shelters' glass: he stands on the roof above it)
    if(b.maxx-b.minx<b.maxz-b.minz?P.z>b.minz&&P.z<b.maxz:P.x>b.minx&&P.x<b.maxx){ // along its length: keep him on the side he was on (a car shoving him can't push him through)
      if(b.maxx-b.minx<b.maxz-b.minz){ const m=(b.minx+b.maxx)/2, x=qx<m?Math.min(P.x,b.minx-r):Math.max(P.x,b.maxx+r); if(x!==P.x){ P.x=x; if(air) JC.vx=0; } }
      else { const m=(b.minz+b.maxz)/2, z=qz<m?Math.min(P.z,b.minz-r):Math.max(P.z,b.maxz+r); if(z!==P.z){ P.z=z; if(air) JC.vz=0; } } continue; }
    const n=pushOut(P,r,b); if(n&&air){ const d=JC.vx*n[0]+JC.vz*n[1]; if(d<0){ JC.vx-=d*n[0]; JC.vz-=d*n[1]; } } } } // (round its end)
function jcToSky(){ const A=JC.A; JC.st=''; JC.own=false; JC.yo=null; JC.car=null; A.on=false; chuStart(P.x,JC.y,P.z,JC.vx,Math.max(-12,JC.vy*.6),JC.vz,P.h); }
function jcLand(f){ const A=JC.A, H=JC.peak-f, water=f<=WATER_Y+.01&&!isLand(P.x,P.z); JC.st=''; JC.vy=0; P.moving=false;
  if(water){ jcRelease(); A.on=false; P.yo=null; lkSplash(P.x,P.z,true); lkStartSwim(false); if(H>30) hurt(2000); return; }
  const car=JC.fc, high=JC.fb||!!car; if(high){ jcSetY(f); JC.car=car; if(car) jcCarLocal(); } else jcRelease(f);
  JC.lt=time;
  if(H>4.5){ const imp=Math.sqrt(2*9.8*H); A.on=false; if(imp>20){ hurt(2000); return; } hurt((imp-8)*4); if(!high) jcSetY(f); // (a fall: the old rules, and the body lands where it should)
    P.fly={vx:JC.vx*.4+Math.sin(P.h)*1.5,vz:JC.vz*.4+Math.cos(P.h)*1.5,vy:1,y:.4+f,rx:0,down:0,dn:.9}; thud(.6); shakeAmt=Math.max(shakeAmt,.6); rumble(.9,.7,240); return; }
  if(H>2.3){ JC.st='land'; JC.t=0; JC.T=.38+(H-2.3)*.07; jcKind(A,3); if(H>3.6) hurt((H-3.6)*5); thud(.35); jcSnd(car?'metal':'thud',.6); shakeAmt=Math.max(shakeAmt,.3); rumble(.5,.4,160); return; }
  A.amt=clamp(.35+(H-.4)*.22,.3,.85); A.T=.26+A.amt*.08; jcKind(A,8); jcSnd(car?'metal':'step',.4); }
function jcScript(dt){ const m=JC.mv, A=JC.A; JC.t+=dt; const u=Math.min(1,JC.t/JC.T); A.u=u; const R=jcRoot(A,u);
  let ox=0, oz=0; const v=m.car; if(v&&!v.removed){ if(v.ttc) jcTT1(v); ox=v.pos.x-m.cx; oz=v.pos.z-m.cz; if(ox*ox+oz*oz>225){ ox=oz=0; m.car=null; } } // (15 m: it's been put somewhere else entirely)
  P.x=m.x0+ox+m.fx*R.a; P.z=m.z0+oz+m.fz*R.a; JC.y=m.y0+R.y; jcSetY(JC.y); P.h=m.h0+angDiff(m.h0,m.h)*sst(JC.t,0,.16); P.moving=true; P.spd=4;
  const plant=A.k===4?.3:A.k===7?.36:.3; if(!m.snd&&A.us+(1-A.us)*u>=plant){ m.snd=1; jcSnd(m.mat==='metal'?'metal':'step',.45); rumble(.25,.2,70); } // hands hit the top
  if(u<1) return;
  if(A.k===6||(A.k===4&&A.cu<1)){ // over the top and down the far side: falling from here
    const v=Math.max(1.4,A.m1/A.T); JC.st='air'; JC.hopH=-99; JC.vx=m.fx*v; JC.vz=m.fz*v; JC.vy=A.k===6?.6:-.4; JC.at=.15; JC.peak=JC.y; JC.run=0; jcKind(A,2); A.run=0; A.vy=JC.vy; return; }
  JC.st=''; const f=jcFloor(P.x,P.z,JC.y+.05); if(JC.fb||JC.fc){ jcSetY(f); JC.car=JC.fc; if(JC.car) jcCarLocal(); } else jcRelease(f);
  JC.mvx=m.fx*(A.k===4?A.m1/A.T:0); JC.mvz=m.fz*(A.k===4?A.m1/A.T:0); A.end=true; A.ot=0; jcSnd('step'); }

// ================= standing on top of things =================
function jcCarLocal(){ const v=JC.car; if(!v) return; const c=Math.cos(v.h), s=Math.sin(v.h), rx=P.x-v.pos.x, rz=P.z-v.pos.z; JC.clx=rx*c-rz*s; JC.clz=rx*s+rz*c; JC.ch=v.h; }
function jcCarry(){ const v=JC.car; if(!v) return; if(v.ttc) jcTT1(v); if(v.removed||!(v.ttc?TTC.veh.includes(v.ttc):vehicles.includes(v))||!v.mesh.visible){ JC.car=null; return; } // a car (or a bus) you're standing on carries you along
  if(hyp(v.vx||0,v.vz||0)>22){ JC.car=null; jcFall(); JC.vx+=(v.vx||0)*.6; JC.vz+=(v.vz||0)*.6; return; } // too fast: you're thrown off
  const c=Math.cos(v.h), s=Math.sin(v.h); P.x=v.pos.x+JC.clx*c+JC.clz*s; P.z=v.pos.z-JC.clx*s+JC.clz*c; P.h+=angDiff(JC.ch,v.h); camA+=angDiff(JC.ch,v.h); JC.ch=v.h; }
function jcFall(){ const A=JC.A; JC.st='air'; JC.hopH=-99; JC.vx=JC.mvx; JC.vz=JC.mvz; JC.vy=0; JC.y=JC.yo; JC.peak=JC.y; JC.at=.25; JC.run=0; JC.car=null; A.run=0; A.vy=0; A.at=.25; A.q=++JC.seq; jcKind(A,2); }
function jcStand(){ jcHold(JC.ox,JC.oz,.35,false); const y=JC.yo, f=jcFloor(P.x,P.z,y), car=JC.fc; // (the constrain hook: Dev has just moved, on top of something)
  if(f<y-.12){ jcFall(); return true; } // walked off the edge
  if(!JC.fb&&!car){ jcRelease(f); return null; } // back on the ground (or a ramp, or a deck): the game's own floor again
  if(f!==y) jcSetY(f); JC.car=car; if(car) jcCarLocal();
  resolve(P,.55); return true; }
// cars only stop someone who isn't above them (a part at a time, so you can walk on a hood up to the windshield)
function jcCarsPush(r,y){ let hit=false;
  for(const L of jcVs()) for(const v of L){ const s=v.s; if(!s.parts||s.custom||v.removed||!v.mesh.visible) continue; const rx=P.x-v.pos.x, rz=P.z-v.pos.z, R=(s.br||5.5)+1.5; if(rx>R||rx<-R||rz>R||rz<-R) continue;
    const c=Math.cos(v.h), sn=Math.sin(v.h), vy=v.pos.y||0; let lx=rx*c-rz*sn, lz=rx*sn+rz*c, any=false;
    for(const q of s.parts){ if(q.k!=='body'&&q.k!=='cab') continue; if(vy+q.mx[1]<=y+.3||vy+q.mn[1]>y+1.8) continue;
      const x0=q.mn[0], x1=q.mx[0], z0=q.mn[2], z1=q.mx[2], cx=clamp(lx,x0,x1), cz=clamp(lz,z0,z1), dx=lx-cx, dz=lz-cz, d2=dx*dx+dz*dz; if(d2>=r*r) continue; any=true;
      if(d2>1e-8){ const d=Math.sqrt(d2), k=(r-d)/d; lx+=dx*k; lz+=dz*k; }
      else { const a=lx-x0, b=x1-lx, e=lz-z0, g=z1-lz, mn=Math.min(a,b,e,g); if(mn===a) lx=x0-r; else if(mn===b) lx=x1+r; else if(mn===e) lz=z0-r; else lz=z1+r; } }
    if(any){ hit=true; P.x=v.pos.x+lx*c+lz*sn; P.z=v.pos.z-lx*sn+lz*c; } }
  return hit; }
const jcHigh=()=>JC.own&&P.yo!=null?P.yo-JC.nat:0; // how far above the ground Dev is standing

// ================= stopping cleanly =================
function jcAbort(keep){ const A=JC.A; JC.st=''; A.on=false; dev.jcA=null; if(!keep) jcRelease(); }

// ================= the hooks =================
MODS.unshift({ // first in line: while a move runs it owns the controls and the use button
  control(dt){ JC.dt=dt;
    if(!JC.st){ if(JC.own&&JC.car) jcCarry(); JC.ox=P.x; JC.oz=P.z; if(time-JC.buf<.22&&P.mode==='foot') jcTry(true); if(!JC.st) return null; }
    if(P.mode!=='foot'){ jcAbort(); return null; }
    jcStep(dt); return true; },
  constrain(){ JC.freeT=time; const dt=Math.max(.004,JC.dt); JC.mvx=(P.x-JC.ox)/dt; JC.mvz=(P.z-JC.oz)/dt; // how Dev is really moving (for a running jump)
    if(JC.own&&!JC.st&&P.mode==='foot'&&!P.zone&&!P.wet) return jcStand(); return null; },
  use(){ if(JC.st&&P.mode==='foot'&&state==='play') return true; return null; } });
mod({
  update(dt){ JC.udt=dt; const A=JC.A;
    if(JC.own&&P.yo!==JC.yo){ JC.own=false; JC.yo=null; JC.car=null; if(JC.st) jcAbort(true); } // something else (a car door, a cutscene) has taken Dev's height
    if(JC.st||JC.own){ const tp=hyp(P.x-JC.lx,P.z-JC.lz)>6;
      if(CUT.on||P.mode!=='foot'||P.zone||P.wet||P.hideDev||tp||state==='start') jcAbort(false);
      else if(P.lock>0&&JC.st){ const f=jcFloor(P.x,P.z,JC.y); JC.st=''; A.on=false; if(JC.fb||JC.fc) jcSetY(f); else jcRelease(f); } // knocked out mid-move: down to the floor
      else if(P.fly&&JC.st){ JC.st=''; A.on=false; } } // tackled or hit mid-move: the fall takes over (see flyDev below)
    JC.lx=P.x; JC.lz=P.z;
    if(JC.st&&wheel.open&&P.lock<=0) jcStep(dt); // the weapon wheel slows time but doesn't freeze you in the air
    if(JC.st&&typeof SND==='object') SND.step=0; // no footsteps in the air
    if(A.on){ if(A.k===8) A.u=Math.min(1,A.t/A.T); jcW(A,dt); if((A.k===8||A.k===3)&&A.u>=1&&!JC.st) A.on=false; } dev.jcA=A.on?A:null;
    if(time-JC.hT>.15){ JC.hT=time; jcHintScan(); } },
  hint(){ return JC.hint||null; },
  camera(){ if(P.mode!=='foot'||P.fly||CHU.on||P.zone||P.wet||state!=='play'){ JC.cy=null; return null; } // the camera rides a spring through jumps and climbs (last in line: a shop's close camera, the phone's and so on come first)
    const want=pY(); if(time-JC.camT>.1) JC.cy=null; JC.camT=time; if(JC.cy===null){ if(!JC.st) return null; JC.cy=want; JC.cv=0; } // (another camera had the screen: start fresh)
    const dt=Math.min(.05,JC.udt), k=JC.st==='air'&&want<JC.cy?14:8.5, x=JC.cy-want; JC.cv+=(-k*k*x-2*k*JC.cv)*dt; JC.cy+=JC.cv*dt;
    if(!JC.st&&Math.abs(JC.cy-want)<.008&&Math.abs(JC.cv)<.05){ JC.cy=null; return null; }
    return {tx:P.x,ty:1.6+JC.cy,tz:P.z,head:P.h,dist:6.5,ht:2.6}; },
  pose(){ const A=dev.jcA; if(!A||!A.on||P.fly||P.mode!=='foot'||jcHDOn(dev)) return; jcPose(A,JCP); jcClassic(dev,JCP,A); },
  reset(){ JC.st=''; JC.own=false; JC.yo=null; JC.car=null; JC.cy=null; JC.A.on=false; dev.jcA=null; JC.hint=''; } });
function jcHintScan(){ JC.hint=''; if(!jcCan()) return; // the tip on the screen: what X would do right now
  for(const v of vehicles){ if(!v.wrecked&&hyp(v.pos.x-P.x,v.pos.z-P.z)<5) return; } // (by a car the game's own "get in" tip comes first)
  if(typeof ttcNearVeh==='function'&&ttcNearVeh()) return; // (and by a bus at its stop, "get on")
  const h=P.h, fwd=JC.mvx*Math.sin(h)+JC.mvz*Math.cos(h); if(fwd<-.5) return; const pl=jcPlan(P.x,P.z,h,pY(),Math.max(0,fwd),false);
  if(!pl.k||(fwd<.5&&pl.d0>.95)) return; const what=pl.k===4?'vault':pl.k===5?'climb up':pl.k===6?'climb over':'climb onto it';
  JC.hint=btnK('jump')+' '+what;
  if(!JC.tip){ JC.tip=true; try{ localStorage.setItem('heatsix-jc-tip','1'); }catch(e){} toast(`New: ${(KEYL[inputMode]||KEYL.kb).jump||'X'} jumps. Run at a fence, a wall or a container and press it to vault over or climb up.`,'gold'); } } // (a toast is plain text)

// ================= the rest of the game, made aware =================
{ const AP=actPunch; actPunch=function(){ if(JC.st&&P.mode==='foot'&&state==='play') return; return AP(); }; } // no punches mid-vault
{ const FV=footVsCars; footVsCars=function(dt){ if(!(JC.st||JC.own)||P.mode!=='foot'||P.fly) return FV(dt); if(JC.st==='move'||P.lock>0||EXIT.dev) return; jcCarsPush(.4,P.yo==null?pY():P.yo); }; } // up on something, or in the air: only what's tall enough to reach you
{ const FD=flyDev; flyDev=function(dt){ if(!JC.own) return FD(dt); const f=P.fly; P.moving=false; // knocked down up on something: land on it, not through it
  if(f.down>0){ f.down-=dt; if(f.down<=0) P.fly=null; return; }
  const y0=f.y-.15; f.vy-=22*dt; P.x+=f.vx*dt; P.z+=f.vz*dt; f.y+=f.vy*dt; f.rx-=dt*6; const k=Math.exp(-.5*dt); f.vx*=k; f.vz*=k; resolve(P,.55,Math.max(0,y0));
  const fl=jcFloor(P.x,P.z,y0); if(f.y<=fl+.15){ f.y=fl+.15; f.down=f.dn||1.2; f.rx=-Math.PI/2; thud(.6); if(fl<=WATER_Y+.01&&!isLand(P.x,P.z)){ P.fly=null; jcRelease(); lkSplash(P.x,P.z,true); lkStartSwim(false); return; } jcSetY(fl); return; }
  jcSetY(Math.max(fl,y0)); }; }
// up on a bus: its own box (the core pushes everyone out of buses and streetcars below 3 m) mustn't push him off the roof he's standing on
{ const RS=resolve, TB=[], TX=[]; resolve=function(p,r,y){ if(p!==P||!(JC.own||JC.st)||typeof TTC!=='object'||!TTC.veh) return RS(p,r,y);
    const yy=y===undefined?(typeof HWY==='object'?HWY.py:0):y||0; let n=0;
    for(const t of TTC.veh){ const b=t.box; if((t.L<15?2.9:3.3)>yy+.3||b.minx>p.x+r+.5||b.maxx<p.x-r-.5||b.minz>p.z+r+.5||b.maxz<p.z-r-.5) continue; TB[n]=b; TX[n*2]=b.minx; TX[n*2+1]=b.maxx; b.minx=b.maxx=-1e5; n++; }
    if(!n) return RS(p,r,y);
    try{ return RS(p,r,y); } finally { for(let i=0;i<n;i++){ TB[i].minx=TX[i*2]; TB[i].maxx=TX[i*2+1]; } } }; }
{ const CC=copContact; copContact=function(o,d,dx,dz,dt){ if(P.mode==='foot'&&!P.car&&(jcHigh()>1.3||JC.st==='move')) return; return CC(o,d,dx,dz,dt); }; } // out of reach up there
{ const WD=wanted; wanted=function(dt){ const c0=WA.cuff; WD(dt); if(jcHigh()>1.3&&WA.cuff>c0) WA.cuff=c0+(WA.cuff-c0)*.35; }; } // they can still wait you out
// up on something, Dev is seen and shot at up there (not behind the box he's standing on)
{ const L0=los; los=function(ax,az,bx,bz){ const e=P.mode==='foot'?jcHigh():0; if(e>.3){ if(bx===P.x&&bz===P.z) return segHit(ax,az,bx,bz,1.5,1.5+e)>1; if(ax===P.x&&az===P.z) return segHit(ax,az,bx,bz,1.5+e,1.5)>1; } return L0(ax,az,bx,bz); }; }
{ const F0=foeShot; foeShot=function(ax,ay,az,mx,my,mz,tx,ty,tz){ const e=P.mode==='foot'?jcHigh():0; if(e>.3&&Math.abs(tx-P.x)<4&&Math.abs(tz-P.z)<4) ty+=e; return F0(ax,ay,az,mx,my,mz,tx,ty,tz); }; }

// ================= other players: send a little, see the rest =================
const JCNM=new Int16Array(12);
if(window.HSNet){ const S0=HSNet.send; HSNet.send=function(m){ const A=JC.A; if(m&&m.t==='s'&&m.m==='f'&&A.on&&!A.end&&P.mode==='foot'){ const M=JCNM, r=x=>Math.round(x*100);
    M[0]=A.k; M[1]=A.q&32767; M[2]=Math.min(32000,r(A.t)); M[3]=r(A.T); M[4]=A.k===2?Math.round(A.vy*10):A.k===8?r(A.amt):r(A.rel); M[5]=r(A.d0); M[6]=r(A.dep); M[7]=r(A.lfr); M[8]=A.run; M[9]=Math.round(A.v0*10); M[10]=A.air; M[11]=A.k>=4&&A.k<=7?Math.round(angDiff(0,JC.mv.h)*1000):0;
    m.jc=Array.from(M); } return S0(m); }; }
function jcNetIn(rp,s){ const j=s.jc, pr=rp.pr; let A=pr.jcA;
  if(!Array.isArray(j)||j.length<11||s.m!=='f'){ if(A&&A.on&&!A.end&&(A.k<4||A.k===8)){ A.end=true; A.ot=0; } return; }
  if(!A) A=pr.jcA=jcNewA(); const k=j[0]|0, q=j[1]|0; if(k<1||k>8) return;
  if(A.on&&!A.end&&A.q===q&&A.k===k){ if(k===2) A.vy=j[4]/10; return; } // the same move: keep going on our own clock
  if(A.rm&&A.on){ const g=pr.g.position; A.ox=g.x-rp.x; A.oy2=g.y-rp.y; A.oz=g.z-rp.z; A.od=.25; } A.rm=false; // (off a scripted path: ease back onto the reported position)
  jcKind(A,k); A.q=q; A.t0=performance.now()-(j[2]|0)*10; A.T=Math.max(.05,(j[3]|0)/100); A.run=j[8]|0; A.v0=(j[9]|0)/10; A.air=j[10]|0; A.keepR=!!(s.w&&s.w!=='fists'); A.keepL=A.keepR&&(GUNDIM[s.w]||{}).two!=='pistol';
  if(k===2){ A.vy=j[4]/10; A.at=(j[2]|0)/100; } else if(k===8) A.amt=(j[4]|0)/100;
  else if(k>=4&&k<=7){ A.rel=j[4]/100; A.d0=j[5]/100; A.dep=j[6]/100; A.lfr=j[7]/100; A.us=A.air&&k!==4?(k===7?.2:.28):0; jcBuild(A,false);
    const h=j.length>11?j[11]/1000:(+s.h||0), R=jcRoot(A,clamp((j[2]|0)/100/A.T,0,1)); A.fx=Math.sin(h); A.fz=Math.cos(h); A.x0=s.x-A.fx*R.a; A.z0=s.z-A.fz*R.a; A.y0=(+s.y||0)-R.y; A.rm=true; } } // the body follows the move's own path, like Dev's
{ const R0=rpState; rpState=function(id,s){ R0(id,s); const rp=NET.rp.get(id); if(rp&&rp.pr) jcNetIn(rp,s); }; }
{ const T0=rpTick; rpTick=function(dt){ T0(dt); const now=performance.now();
  for(const rp of NET.rp.values()){ const pr=rp.pr, A=pr&&pr.jcA; if(!A||!A.on) continue;
    if(!rp.s||rp.s.m!=='f'||now-rp.t>600){ A.on=false; continue; }
    if(A.k===2) A.at+=dt; else A.u=Math.min(1,(now-A.t0)/1000/A.T);
    jcW(A,dt); if(A.k!==2&&A.u>=1&&!A.end&&(now-A.t0)/1000>A.T+(A.k===1||A.k===6?.4:0)){ if(A.k===3||A.k===8) A.on=false; else { A.end=true; A.ot=0; } } // (a crouch or a climb over waits a moment for the next part)
    if(pr.g.visible){ const g=pr.g.position; if(A.rm){ const R=jcRoot(A,A.u), f=A.end?1-sst(A.ot,0,.16):sst(A.t,0,.15); g.x+=(A.x0+A.fx*R.a-g.x)*f; g.y+=(A.y0+R.y-g.y)*f; g.z+=(A.z0+A.fz*R.a-g.z)*f; }
      else if(A.od>0){ A.od=Math.max(0,A.od-dt); const f=A.od/.25; g.x+=A.ox*f; g.y+=A.oy2*f; g.z+=A.oz*f; } }
    if(A.on&&pr.g.visible&&!jcHDOn(pr)){ jcPose(A,JCP); jcClassic(pr,JCP,A); } } }; }
