// Heat Six · The CN Tower, done properly for the new looks: three tapering legs round a six-sided shaft, the main pod with its bands of
// windows, the SkyPod and the antenna, with the shaft lit in colour and the windows warm after dark. Classic keeps the old tower (02-world).
// The walkable lookout, the lift and the floors are 12-lake-air-tower's, and this is built round them.
const CNT={g:null,on:null,win:null,red:[],t:0};
{
  const X=TOWER.x, Z=TOWER.z, T30=Math.tan(Math.PI/6), C30=Math.cos(Math.PI/6);
  const apo=y=>y<42?4.1-y/42*.94:Math.max(1.7,lkShaftR(y)-.04); // the shaft's half-width across its flat faces (the lift runs up the north one)
  const legL=y=>y>=152?0:7*Math.pow(1-y/152,1.55);                   // how far a leg stands out from the shaft
  const P=[], NRM=[]; let cur=null;
  const put=(a,b,c)=>{ cur.push(a[0],a[1],a[2],b[0],b[1],b[2],c[0],c[1],c[2]); };
  const quad=(a,b,c,d)=>{ put(a,b,c); put(a,c,d); };                 // a b c d round the outside, anticlockwise seen from outside
  const flat=arr=>{ const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(arr,3)); g.computeVertexNormals(); return g; };
  const merge=list=>{ let n=0; const L=list.map(g=>g.index?g.toNonIndexed():g); for(const g of L) n+=g.attributes.position.count;
    const p=new Float32Array(n*3), q=new Float32Array(n*3); let o=0; for(const g of L){ p.set(g.attributes.position.array,o); q.set(g.attributes.normal.array,o); o+=g.attributes.position.count*3; }
    const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.BufferAttribute(p,3)); g.setAttribute('normal',new THREE.BufferAttribute(q,3)); g.computeBoundingSphere(); return g; };
  const at=(ang,r,t,y)=>{ const s=Math.sin(ang), c=Math.cos(ang); return [X+s*r+c*t,y,Z+c*r-s*t]; }; // r out along the angle, t across it
  // ---- the shaft: six flat faces, a little narrower every metre up ----
  const shaft=(y0,y1,n)=>{ cur=[]; const H=[]; for(let i=0;i<=n;i++) H.push(y0+(y1-y0)*i/n);
    for(let k=0;k<6;k++){ const a=k*Math.PI/3; for(let i=0;i<n;i++){ const ya=H[i], yb=H[i+1], ra=apo(ya), rb=apo(yb), wa=ra*T30, wb=rb*T30;
      quad(at(a,ra,-wa,ya),at(a,ra,wa,ya),at(a,rb,wb,yb),at(a,rb,-wb,yb)); } } return flat(cur); };
  // ---- the legs: one off every other face (south, north-east, north-west), with a groove down the middle ----
  const legs=()=>{ cur=[]; const H=[0,3,8,15,24,35,48,62,78,95,112,128,140,148,152];
    for(const a of [0,Math.PI*2/3,Math.PI*4/3]){ for(let i=0;i<H.length-1;i++){ const ya=H[i], yb=H[i+1];
        const sec=y=>{ const r0=apo(y)-.25, R=apo(y)+legL(y), w=apo(y)*T30*.94, g=Math.min(.32,legL(y)*.1); return {r0,R,w,g}; }, A=sec(ya), B=sec(yb);
        // the two sides
        quad(at(a,A.r0,-A.w,ya),at(a,A.R,-A.w,ya),at(a,B.R,-B.w,yb),at(a,B.r0,-B.w,yb));
        quad(at(a,A.R,A.w,ya),at(a,A.r0,A.w,ya),at(a,B.r0,B.w,yb),at(a,B.R,B.w,yb));
        // the outer face in three strips: the middle one set back
        const o=[[-1,0],[-.34,0],[-.34,1],[.34,1],[.34,0],[1,0]];
        for(let k=0;k<o.length-1;k++){ const p0=o[k], p1=o[k+1]; quad(at(a,A.R-A.g*p0[1],A.w*p0[0],ya),at(a,A.R-A.g*p1[1],A.w*p1[0],ya),at(a,B.R-B.g*p1[1],B.w*p1[0],yb),at(a,B.R-B.g*p0[1],B.w*p0[0],yb)); } } }
    return flat(cur); };
  // ---- round parts: a profile turned about the axis, one band at a time so every edge stays sharp ----
  const lathe=(pts,seg)=>{ const L=[]; for(let i=0;i<pts.length-1;i++){ const [r0,y0]=pts[i], [r1,y1]=pts[i+1]; if(r0===r1&&y0===y1) continue;
      const g=new THREE.LatheGeometry([new THREE.Vector2(r0,y0),new THREE.Vector2(r1,y1)],seg||64); g.translate(X,0,Z); L.push(g); } return merge(L); };
  const box=(w,h,d,x,y,z,ry,rx)=>{ const g=new THREE.BoxGeometry(w,h,d); if(rx) g.rotateX(rx); if(ry) g.rotateY(ry); g.translate(x,y,z); return g; };
  // materials: the shaft and legs are the old tower's (it glows in colour at night); the pod is whiter; glass; steel
  const conc=towerMat, white=lam('#e6e2da'), band=lam('#b9b4ab'), steel=lam('#c4c8cd'), dark=lam('#3a3f46');
  const glass=new THREE.MeshLambertMaterial({color:'#26323c'}); glass.userData.surf='gloss'; CNT.win=glass;
  const red=new THREE.MeshBasicMaterial({color:'#ff2a1a'}); red.userData.glow=2.4;
  const G=new THREE.Group(); CNT.g=G; const add=(geo,mat,sh)=>{ const m=new THREE.Mesh(geo,mat); m._noHD=true; m.castShadow=sh!==false; m.receiveShadow=true; G.add(m); return m; };
  add(merge([shaft(0,236,20),legs()]),conc);
  // under the lookout: the concrete cone that flares out to the deck, with ribs under it
  add(lathe([[apo(144)+.05,144],[4.2,149],[7.6,154.2],[11.2,157.8],[13.4,159.3]]),white);
  { const R=[]; for(let k=0;k<16;k++){ const a=(k+.5)/16*Math.PI*2, r0=3.4, r1=12.8, y0=148.4, y1=158.6, L=Math.hypot(r1-r0,y1-y0), sl=Math.atan2(y1-y0,r1-r0);
      const g=new THREE.BoxGeometry(.32,.55,L); g.rotateX(-sl); g.translate(0,-.25,0); g.rotateY(a); const m=(r0+r1)/2; g.translate(X+Math.sin(a)*m,(y0+y1)/2,Z+Math.cos(a)*m); R.push(g); }
    add(merge(R),band); }
  // the main pod over the deck: a white rim, the slanting band of windows, a white crown and the roof you can stand on
  add(lathe([[7.45,170.55],[9.4,170.6],[11.3,171.9],[11.55,173.3]]),white);
  add(lathe([[11.55,173.3],[11.6,173.7]]),band);
  add(lathe([[11.6,173.7],[11.05,177.0]]),glass,false);
  add(lathe([[11.05,177.0],[10.95,177.35],[10.7,179.3],[10.1,181.05],[9.8,181.5],[apo(181.5)+.05,181.5]]),white);
  { const M=[]; for(let k=0;k<48;k++){ const a=k/48*Math.PI*2; const g=new THREE.BoxGeometry(.12,3.38,.14); g.rotateX(-.16); g.rotateY(a); g.translate(X+Math.sin(a)*11.34,175.35,Z+Math.cos(a)*11.34); M.push(g); } add(merge(M),dark,false); } // window frames
  add(lathe([[10.9,179.0],[10.95,179.25],[10.82,179.55]]),band); // a lip under the crown
  // the SkyPod, up the shaft
  add(lathe([[apo(232.5)+.05,232.5],[3.1,232.9],[4.25,234.2],[4.35,235.0]]),white);
  add(lathe([[4.35,235.0],[4.05,237.0]]),glass,false);
  add(lathe([[4.05,237.0],[3.6,237.9],[2.2,238.5],[1.55,238.6]]),white);
  // the antenna: steel sections, each a little thinner, with service platforms between
  { const S=[[238.6,250,1.5,1.3],[250.6,262,1.2,1.0],[262.6,275,.9,.7],[275.6,284,.58,.44],[284.4,290.5,.36,.2]], A=[], B=[];
    for(const [y0,y1,r0,r1] of S){ const g=new THREE.CylinderGeometry(r1,r0,y1-y0,10); g.translate(X,(y0+y1)/2,Z); A.push(g); }
    for(const [y,r] of [[250.3,1.42],[262.3,1.12],[275.3,.82],[284.2,.52]]){ const g=new THREE.CylinderGeometry(r,r,.6,12); g.translate(X,y,Z); B.push(g); }
    add(merge(A),steel); add(merge(B),dark); }
  // red lights for the planes: the top of the antenna, the SkyPod, the pod
  { const ball=(x,y,z,s)=>{ const m=new THREE.Mesh(new THREE.SphereGeometry(s,8,6),red); m.position.set(x,y,z); m._noHD=true; G.add(m); CNT.red.push(m); };
    ball(X,290.7,Z,.32); for(let k=0;k<4;k++){ const a=k*Math.PI/2+.4; ball(X+Math.sin(a)*1.45,250.8,Z+Math.cos(a)*1.45,.2); ball(X+Math.sin(a)*3.0,238.75,Z+Math.cos(a)*3.0,.22); ball(X+Math.sin(a)*9.85,181.75,Z+Math.cos(a)*9.85,.24); } }
  scene.add(G);
}
function cntMode(on){ on=!!on; if(CNT.on===on) return; CNT.on=on; CNT.g.visible=on; for(const m of TOWER.parts||[]) m.visible=!on; }
{ const GM=gfxModels; gfxModels=function(){ const r=GM.apply(this,arguments); cntMode(MODELS.on); return r; }; }
cntMode(MODELS.on);
mod({ update(dt){ if(!CNT.on) return; CNT.t+=dt; const n=typeof NIGHT==='number'?NIGHT:0;
  CNT.win.emissive.setRGB(.55*n,.38*n,.18*n); // the restaurant and the lookout lit up after dark
  const blink=n>.15?(CNT.t%1.6<.9):true; for(const m of CNT.red) m.visible=blink; } });
