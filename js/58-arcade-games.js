// Heat Six · the arcade games. Four original coin-op games for the cabinets in the arcades (js/57-arcade.js runs the machines).
// Each one draws on a 224 x 288 screen, a pixel at a time like the old boards, and thinks exactly 60 times a second.
//   Trash Panda Panic: a raccoon raids the scraps and green bins of a city-block maze while the bylaw crew chases it.
//   Tower Siege: a snow cannon against the flocks of gulls, pigeons and sparrows swooping on the 6ix Tower.
//   Streetcar Dash: get a commuter (and her coffee) across King Street and the harbour to the Island ferry docks.
//   Condo Crusher: a wrecking ball and a crane beam against a skyline of condos.
// ARCG[k].make(au) -> one game: start(demo) · step(I) · draw(x) · and its score, over, lvl, hi. au makes its sounds (js/57-arcade.js).
// I, the controls for one tick: l r u d a held · lp rp up dp ap just pressed · ax the stick from -1 (left) to 1 (right).

const ARCW=224, ARCH=288, ARCG={};
// ---- the screen font: 5 x 7 letters on an 8-pixel grid, like the old boards (each letter: 7 rows, 2 hex digits a row) ----
const ARCFD={}; { const S={'0':'0E11131519110E','1':'040C040404040E','2':'0E11010204081F','3':'1F02040201110E','4':'02060A121F0202','5':'1F101E0101110E','6':'0608101E11110E','7':'1F010204080808','8':'0E11110E11110E','9':'0E11110F01020C',
  A:'0E1111111F1111',B:'1E11111E11111E',C:'0E11101010110E',D:'1C12111111121C',E:'1F10101E10101F',F:'1F10101E101010',G:'0E11101711110F',H:'1111111F111111',I:'0E04040404040E',J:'0702020202120C',K:'11121418141211',L:'1010101010101F',M:'111B1515111111',
  N:'11111915131111',O:'0E11111111110E',P:'1E11111E101010',Q:'0E11111115120D',R:'1E11111E141211',S:'0F10100E01011E',T:'1F040404040404',U:'1111111111110E',V:'11111111110A04',W:'1111111515150A',X:'11110A040A1111',Y:'1111110A040404',Z:'1F01020408101F',
  ' ':'00000000000000','.':'00000000000C0C',',':'000000000C0408','!':'04040404040004','?':'0E110102040004','-':'0000001F000000',':':'000C0C000C0C00',"'":'0C040800000000','"':'0A0A0A00000000','/':'00010204081000','(':'02040808080402',')':'08040202020408',
  '+':'0004041F040400','=':'00001F001F0000','<':'02040810080402','>':'08040201020408','*':'0004150E150400','#':'0A0A1F0A1F0A0A','$':'040F140E051E04','%':'18190204081303','&':'0C12140815120D','_':'0000000000001F',
  '♥':'000A1F1F0E0400','↑':'040E1504040404','↓':'04040404150E04','←':'0004081F080400','→':'0004021F020400','▶':'080C0E0F0E0C08','·':'0000000C0C0000'};
  for(const k in S) ARCFD[k]=S[k].match(/../g).map(h=>parseInt(h,16)); }
const ARCFK=Object.keys(ARCFD), ARCFI={}, ARCFC=new Map(); ARCFK.forEach((k,i)=>{ ARCFI[k]=i; });
function arcFont(col){ let c=ARCFC.get(col); if(c) return c; c=document.createElement('canvas'); c.width=ARCFK.length*6; c.height=7; const x=c.getContext('2d'); x.fillStyle=col;
  ARCFK.forEach((k,i)=>{ const R=ARCFD[k]; for(let r=0;r<7;r++) for(let b=0;b<5;b++) if(R[r]>>(4-b)&1) x.fillRect(i*6+b,r,1,1); }); ARCFC.set(col,c); return c; }
// words on the screen: (px,py) is the top left, or the middle with al 'c', the right end with 'r'. sc: pixel size · adv: letter spacing
function arcTxt(x,s,px,py,col,sc,al,adv){ sc=sc||1; adv=(adv||8)*sc; s=String(s).toUpperCase(); const c=arcFont(col), w=s.length*adv-(adv-5*sc); let ox=al==='c'?Math.round(px-w/2):al==='r'?px-w:px;
  for(const ch of s){ const i=ARCFI[ch]; if(i!==undefined&&ch!==' ') x.drawImage(c,i*6,0,5,7,ox,py,5*sc,7*sc); ox+=adv; } }
// ---- sprites: rows of letters, each letter a colour from the palette ('.' is see-through) ----
function arcCan(w,h,f){ const c=document.createElement('canvas'); c.width=w; c.height=h; const x=c.getContext('2d'); x.imageSmoothingEnabled=false; if(f) f(x,w,h); return c; }
function arcSpr(rows,pal,flip){ const h=rows.length, w=rows[0].length; return arcCan(w,h,x=>{ for(let j=0;j<h;j++) for(let i=0;i<w;i++){ const q=pal[rows[j][flip?w-1-i:i]]; if(q){ x.fillStyle=q; x.fillRect(i,j,1,1); } } }); }
function arcRot(s,q){ const w=s.width, h=s.height; return arcCan(q&1?h:w,q&1?w:h,x=>{ if(q===1){ x.translate(h,0); x.rotate(Math.PI/2); } else if(q===2){ x.translate(w,h); x.rotate(Math.PI); } else if(q===3){ x.translate(0,w); x.rotate(-Math.PI/2); } x.drawImage(s,0,0); }); }
const arcBlit=(x,s,px,py)=>x.drawImage(s,Math.round(px-s.width/2),Math.round(py-s.height/2)); // a sprite by its middle
const arcR=(x,px,py,w,h,c)=>{ x.fillStyle=c; x.fillRect(px,py,w,h); };
const ARCNOTE=n=>{ const m=/^([A-G])(#?)(\d)$/.exec(n); if(!m) return 0; return 440*Math.pow(2,({C:-9,D:-7,E:-5,F:-4,G:-2,A:0,B:2}[m[1]]+(m[2]?1:0)+(+m[3]-4)*12)/12); };
const ARCI0={l:false,r:false,u:false,d:false,a:false,lp:false,rp:false,up:false,dp:false,ap:false,ax:0};
// the top of every game: 1UP and the score on the left, the high score in the middle
function arcHud(x,g,c1,c2){ if(!g.demo&&!(g.tick>>4&1)||g.demo) arcTxt(x,'1UP',24,1,c1); arcTxt(x,'HIGH SCORE',112,1,c1,1,'c'); arcTxt(x,String(g.score).padStart(2,'0'),64,10,c2,1,'r'); arcTxt(x,String(Math.max(g.hi,g.score)).padStart(2,'0'),136,10,c2,1,'r'); }
const arcAdd=(g,n,at,life)=>{ const a=g.score; g.score+=n; if(!g.extra&&a<at&&g.score>=at){ g.extra=true; life(); } };

// ================= Trash Panda Panic =================
// The city, left half (the right half is its mirror). # a block · . scraps · o a green bin · T subway tunnel · = the works yard fence · - its gate · _ the yard · (space) bare street
const ARCMZ=["##############","#.........####","#.####.##.####","#o####.##.####","#.####.##.####","#.............","#.####.######.","#.####.######.","#......##.....","######.##.####","######.##.####","######.##     ","######.## ===-","######.## =___",
  "TTTTTT... =___","######.## =___","######.## ====","######.##     ","######.##.####","######.##.####","#.............","#.####.######.","#.####.######.","#...##....... ","###.##.##.####","###.##.##.####","#......##.....","#o#######.###.","#.#######.###.","#.............","##############"].map(r=>r+[...r.slice(0,13)].reverse().join(''));
const ARCMP=[{roof:'#17163a',edge:'#7a86ff',in:'#2e2d6a',win:'#ffd27a'},{roof:'#2a1430',edge:'#ff5fbf',in:'#4c2052',win:'#ffe08a'},{roof:'#0e2a22',edge:'#3fe08f',in:'#1d4a3a',win:'#fff2a0'},{roof:'#2b1c10',edge:'#ffa03f',in:'#4c3018',win:'#ffffff'}];
const ARCMS=(()=>{ const S={}, P={k:'#101014',g:'#8e8f9c',d:'#55566a',l:'#e6e6ee',w:'#ffffff',n:'#000000',t:'#34343f',p:'#ff6f9a'};
  const A=["..........d.d.",".........dgggd","tt.......dllll","ggt......kwkkl","ttt.dddddkkkln",".gggggggggglll",".ttgggggggggl.","...ggggggggg..","...glllllllg..","...dd.....dd..","...dd.....dd..","..kk.....kk..."],
    B=["..........d.d.",".........dgggd","tt.......dllll","ggt......kwkkl","ttt.dddddkkkln",".gggggggggglpp",".ttgggggggggll","...ggggggggg..","...glllllllg..","....dd...dd...","....dd...dd...","....kk...kk..."];
  S.rac=[[arcSpr(A,P),arcSpr(B,P)],[arcSpr(A,P,1),arcSpr(B,P,1)]];
  const C=[".....yyyy.....","....yyyyyy....","..yyyyyyyyyy..","....ssssss....","....ssssss....","....smmmms....","...vvvvvvvv...","..vvxvvvvxvv..","..vvxvvvvxvv..","..sxxxxxxxxs..","...vvvvvvvv...","...pppppppp...","...ppp..ppp...","..kkk....kkk.."],
    D=C.slice(0,11).concat(["...pppppppp...","....pp..pp....","....kk..kk...."]);
  S.vest=['#ff7a00','#ff4fa8','#2fd8ff','#b8ff2f']; const HAT=['#f4f4f4','#ffd21f','#ffd21f','#ffd21f'];
  S.crew=S.vest.map((v,i)=>[C,D].map(R=>arcSpr(R,{y:HAT[i],s:'#f1c27d',m:'#5a3a22',v,x:'#e8eef4',p:'#2b3440',k:'#1a1a1a'})));
  S.scared=[C,D].map(R=>arcSpr(R,{y:'#2f4fd8',s:'#9fb4ff',m:'#9fb4ff',v:'#1d2f9a',x:'#6f86ff',p:'#1d2f9a',k:'#0c1450'}));
  S.pale=[C,D].map(R=>arcSpr(R,{y:'#f4f4f4',s:'#ffd6d6',m:'#ffd6d6',v:'#e6e6e6',x:'#ff6a6a',p:'#e6e6e6',k:'#b8b8b8'}));
  S.hat=arcSpr([".....yyyy.....","....yyyyyy....","..yyyyyyyyyy.."],{y:'#ffd21f'});
  const BIN=["..llll..",".gggggg.","gggggggg",".dgdgdg.",".dgdgdg.",".dgdgdg.",".dgdgdg.","..k..k.."];
  S.bin=arcSpr(BIN,{l:'#9dffc0',g:'#2fd06b',d:'#1b8a43',k:'#222'}); S.gold=arcSpr(BIN,{l:'#fff2a8',g:'#ffc23d',d:'#b5892f',k:'#222'});
  S.bon=[arcSpr(["............","..ooooooooo.","..oyyyyyyyo.","...yryyyry..","...yyyyyyy..","....yyryy...","....yyyyy...",".....yyy....",".....yry....","......y.....","......y.....","............"],{o:'#d9902e',y:'#ffd34d',r:'#d0302a'}),
    arcSpr(["............","............","...cccccc...","..cbbbbbbc..",".pcbbrbbbcp.",".ppcbbbbcpp.",".pppccccppp.","..pppppppp..","..p.p..p.p..","............","............","............"],{c:'#b8651e',b:'#7a3b10',r:'#2a1206',p:'#f0c27a'}),
    arcSpr(["............","...y.y.y....","..yyyyyyyy..","..wbwbbwbw..","..bbwbbbwb..",".rrrrrrrrrr.",".rwrrwrrwrr.","..rrrrrrrr..","..rrrrrrrr..","...rrrrrr...","............","............"],{y:'#ffd34d',b:'#7a4a1e',w:'#fff6d8',r:'#d0302a'}),
    arcSpr(["....w.w.....",".....w.w....","...kkkkkk...","..rrrrrrrr..","...rrrrrr...","...rwwwwr...","...rwrrwr...","...rwwwwr...","...rrrrrr...","....rrrr....","............","............"],{w:'#cfd6e0',k:'#3a1a10',r:'#c8102e'}),
    arcSpr(["......r.....",".....rrr....","..r..rrr..r.","..rr.rrr.rr.","...rrrrrrr..",".rrrrrrrrrr.","..rrrrrrrrr.","...rrrrrrr..","....rrrrr...","......r.....","......r.....","............"],{r:'#e8202e'}),S.gold];
  S.bonN=['PIZZA SLICE','BUTTER TART','POUTINE','DOUBLE-DOUBLE','MAPLE LEAF','GOLDEN BIN'];
  S.bg=new Map(); return S; })();
function arcMzBg(pi,wh){ const k=pi+(wh?'w':''); let c=ARCMS.bg.get(k); if(c) return c; const p=ARCMP[pi], M=ARCMZ, T=8, X0=4, Y0=24, wall=(r,c)=>r<0||r>=31||c<0||c>=27?r!==14:M[r][c]==='#';
  c=arcCan(ARCW,ARCH,x=>{ arcR(x,X0,Y0,216,248,'#07060f');
    for(let r=0;r<31;r++) for(let q=0;q<27;q++){ const t=M[r][q], px=X0+q*T, py=Y0+r*T;
      if(t==='#'){ arcR(x,px,py,T,T,wh?'#000':p.roof); const e=wh?'#ffffff':p.edge, n=wh?'#000':p.in, U=wall(r-1,q), D=wall(r+1,q), L=wall(r,q-1), R=wall(r,q+1);
        if(!U){ arcR(x,px,py+1,T,1,e); arcR(x,px,py+2,T,1,n); } if(!D){ arcR(x,px,py+T-2,T,1,e); arcR(x,px,py+T-3,T,1,n); }
        if(!L){ arcR(x,px+1,py,1,T,e); arcR(x,px+2,py,1,T,n); } if(!R){ arcR(x,px+T-2,py,1,T,e); arcR(x,px+T-3,py,1,T,n); }
        if(U&&L&&!wall(r-1,q-1)) arcR(x,px+1,py+1,1,1,e); if(U&&R&&!wall(r-1,q+1)) arcR(x,px+T-2,py+1,1,1,e); if(D&&L&&!wall(r+1,q-1)) arcR(x,px+1,py+T-2,1,1,e); if(D&&R&&!wall(r+1,q+1)) arcR(x,px+T-2,py+T-2,1,1,e);
        if(!wh&&U&&D&&L&&R&&wall(r-1,q-1)&&wall(r-1,q+1)&&wall(r+1,q-1)&&wall(r+1,q+1)){ const h=(r*31+q*17)%13; if(h===0) arcR(x,px+2,py+3,2,1,p.win); else if(h===4){ arcR(x,px+2,py+2,4,3,'#4a4a5c'); arcR(x,px+3,py+3,2,1,'#2a2a36'); } else if(h===8){ arcR(x,px+1,py+2,1,1,p.win); arcR(x,px+5,py+5,1,1,p.win); } } }
      else if(t==='='){ arcR(x,px,py,T,T,'#07060f'); const hz=M[r][q-1]==='='||M[r][q-1]==='-'||M[r][q+1]==='='||M[r][q+1]==='-';
        for(let i=0;i<T;i+=2){ x.fillStyle=((i>>1)+(hz?q:r))&1?'#f4f4f4':'#ff8a1f'; if(hz) x.fillRect(px+i,py+3,2,2); else x.fillRect(px+3,py+i,2,2); } }
      else if(t==='-'){ arcR(x,px,py,T,T,'#07060f'); for(let i=0;i<T;i+=2) arcR(x,px+i,py+3,2,2,(i>>1)&1?'#ffffff':'#ff4a4a'); }
      else if(t==='_'){ arcR(x,px,py,T,T,'#120e0a'); if((r+q)%3===0) arcR(x,px+3,py+5,1,1,'#3a2e22'); } } });
  ARCMS.bg.set(k,c); return c; }

function arcMaze(au){
  const T=8, X0=4, Y0=24, MW=27, MH=31, DX=[1,0,-1,0], DY=[0,1,0,-1], S=ARCMS;
  const cx=c=>X0+c*T+4, cy=r=>Y0+r*T+4, tc=x=>Math.round((x-X0-4)/T), tr=y=>Math.round((y-Y0-4)/T);
  const g={score:0,hi:0,over:false,lvl:1,demo:false,tick:0,extra:false};
  // raccoon, raccoon in a frenzy, crew, spooked crew, crew in the tunnel (pixels a tick) · then how long a green bin spooks them, the bonus food
  const SPD=[[1.0,1.12,.94,.6,.5],[1.12,1.18,1.06,.66,.55],[1.25,1.25,1.18,.74,.62]], FRT=[6,5,4,3,2,5,2,2,1,5,2,1,1,3,1,1,0,1], BONV=[100,300,500,500,700,700,1000,1000,2000,2000,3000,3000,5000], BONK=[0,1,2,2,3,3,4,4,5,5,5,5,5];
  const MODES=[7,20,7,20,5,20,5,1e9], CORNER=[[MW-3,-3],[2,-3],[MW,MH+1],[0,MH+1]], REL=[[0,0,30,60],[0,0,0,40],[0,0,0,0]];
  let M, total=0, left=0, lives=3, R, C=[], st='', stT=0, mi=0, mT=0, fr=0, chain=0, bon=null, nEat=0, idle=0, pop=null, dotC=null, munch=0, ate=[], aiK=-1, aiD=2, first=true, rel=REL[0];
  const spd=i=>SPD[g.lvl<2?0:g.lvl<5?1:2][i];
  const open=(c,r,gate)=>{ if(r===14&&(c<0||c>=MW)) return true; if(c<0||c>=MW||r<0||r>=MH) return false; const t=M[r][c]; return t==='.'||t==='o'||t===' '||t==='T'||(gate&&t==='-'); };
  const wrap=a=>{ if(a.x<-4) a.x+=MW*T; else if(a.x>=X0+MW*T) a.x-=MW*T; };
  function level(){ M=ARCMZ.map(r=>r.split('')); left=0; dotC=arcCan(ARCW,ARCH,x=>{ x.fillStyle='#ffe6a8'; for(let r=0;r<MH;r++) for(let c=0;c<MW;c++){ if(M[r][c]==='.'){ x.fillRect(cx(c)-1,cy(r)-1,2,2); left++; } else if(M[r][c]==='o') left++; } });
    total=left; nEat=0; rel=REL[Math.min(2,g.lvl-1)]; actors(); st='ready'; stT=first?250:120; if(first){ first=false; if(!g.demo) au.m('C5:1 E5:1 G5:1 E5:1 A5:2 G5:2 -:1 F5:1 A5:1 C6:1 A5:1 G5:2 E5:2 -:1 D5:1 F5:1 A5:1 B5:1 C6:3 -:1 G4:1 C5:2',.085,'square',.09); } }
  function actors(){ R={x:cx(13),y:cy(23),d:2,want:2,f:0,go:true,fx:1};
    C=[0,1,2,3].map(i=>({i,x:cx(i===0?13:i===1?13:i===2?11:15),y:cy(i===0?11:14),d:i===0?2:i===1?1:3,st:i===0?'out':'house',fr:false,rev:false,lc:-1}));
    mi=0; mT=0; fr=0; chain=0; idle=0; bon=null; pop=null; aiK=-1; }
  const life=()=>{ lives++; au.m('E6:1 G6:1 E7:1 C7:1 D7:1 G7:2',.06,'square',.08); };
  const add=n=>arcAdd(g,n,10000,life);
  // ---- moving along the streets: decide at the middle of every square ----
  function move(a,sp,gh){ let rem=sp;
    for(let k=0;k<4&&rem>1e-4;k++){ const c=tc(a.x), r=tr(a.y), ex=cx(c)-a.x, ey=cy(r)-a.y;
      if(!gh&&Math.abs(ex)<1e-3&&Math.abs(ey)<1e-3&&!open(c+DX[a.d],r+DY[a.d])){ a.go=false; return; }
      let d=a.d===0?ex:a.d===2?-ex:a.d===1?ey:-ey; if(d<=1e-3) d+=T;
      if(d>rem){ a.x+=DX[a.d]*rem; a.y+=DY[a.d]*rem; break; }
      a.x+=DX[a.d]*d; a.y+=DY[a.d]*d; rem-=d; const c2=tc(a.x), r2=tr(a.y); a.x=cx(c2); a.y=cy(r2); wrap(a);
      if(gh) turn(a,tc(a.x),r2); else if(a.want!==a.d&&open(c2+DX[a.want],r2+DY[a.want])) a.d=a.want; }
    wrap(a); }
  function target(a){ const rc=tc(R.x), rr=tr(R.y);
    if(mi%2===0&&!(a.i===0&&left<20)) return CORNER[a.i];
    if(a.i===0) return [rc,rr]; if(a.i===1) return [rc+DX[R.d]*4,rr+DY[R.d]*4];
    if(a.i===2){ const b=C[0]; return [2*(rc+DX[R.d]*2)-tc(b.x),2*(rr+DY[R.d]*2)-tr(b.y)]; }
    return (tc(a.x)-rc)**2+(tr(a.y)-rr)**2>64?[rc,rr]:CORNER[3]; }
  function turn(a,c,r){ if(a.rev){ a.rev=false; a.d=(a.d+2)%4; return; }
    if(a.st==='eyes'&&c===13&&r===11){ a.st='enter'; return; }
    const back=(a.d+2)%4, O=[]; for(const d of [3,2,1,0]) if(d!==back&&open(c+DX[d],r+DY[d])) O.push(d);
    if(!O.length){ a.d=back; return; } if(a.fr){ a.d=O[Math.random()*O.length|0]; return; }
    const t=a.st==='eyes'?[13,11]:target(a); let bd=1e9; for(const d of O){ const e=(c+DX[d]-t[0])**2+(r+DY[d]-t[1])**2; if(e<bd){ bd=e; a.d=d; } } }
  // ---- the demo raccoon: the nearest scraps it can reach without walking into the crew ----
  function aiPick(c,r){ const bad=new Set(); for(const q of C) if(q.st==='out'&&!q.fr){ const a=tc(q.x), b=tr(q.y); for(let i=-2;i<=2;i++) for(let j=-2;j<=2;j++) if(Math.abs(i)+Math.abs(j)<=2) bad.add((a+i+MW)%MW*100+b+j); }
    const Q=[[c,r,-1]], seen=new Set([c*100+r]);
    for(let h=0;h<Q.length;h++){ const [x,y,f]=Q[h], t=M[y][x]; if(f>=0&&(t==='.'||t==='o')) return f;
      for(const d of [0,1,2,3]){ let nx=x+DX[d], ny=y+DY[d]; if(!open(nx,ny)) continue; nx=(nx+MW)%MW; const k=nx*100+ny; if(seen.has(k)||bad.has(k)) continue; seen.add(k); Q.push([nx,ny,f<0?d:f]); } }
    let best=R.d, bd=-1; for(const d of [0,1,2,3]) if(open(c+DX[d],r+DY[d])){ let m=1e9; for(const q of C) if(q.st==='out') m=Math.min(m,Math.abs(tc(q.x)-c-DX[d])+Math.abs(tr(q.y)-r-DY[d])); if(m>bd){ bd=m; best=d; } } return best; }
  function frenzy(){ const s=FRT[Math.min(g.lvl-1,FRT.length-1)]*60; chain=0; for(const q of C){ if(q.st==='out') q.rev=true; if(s&&q.st!=='eyes'&&q.st!=='enter') q.fr=true; } fr=s; }
  function play(I){ idle++;
    const w=I.l?2:I.r?0:I.u?3:I.d?1:-1; if(w>=0) R.want=w;
    if(R.want===(R.d+2)%4){ R.d=R.want; R.go=true; }
    { const c=tc(R.x), r=tr(R.y), ox=R.x-cx(c), oy=R.y-cy(r);
      if(R.want!==R.d&&Math.abs(ox)+Math.abs(oy)<=3&&open(c+DX[R.want],r+DY[R.want])){ R.x=cx(c); R.y=cy(r); R.d=R.want; R.go=true; }
      if(!R.go&&open(c+DX[R.want],r+DY[R.want])){ R.d=R.want; R.go=true; } }
    if(R.go){ move(R,fr>0?spd(1):spd(0),false); R.f++; } if(R.d===0) R.fx=0; else if(R.d===2) R.fx=1;
    { const c=tc(R.x), r=tr(R.y); if(c>=0&&c<MW&&Math.abs(R.x-cx(c))<=3&&Math.abs(R.y-cy(r))<=3){ const t=M[r][c];
      if(t==='.'||t==='o'){ M[r][c]=' '; left--; nEat++; idle=0;
        if(t==='.'){ add(10); dotC.getContext('2d').clearRect(cx(c)-1,cy(r)-1,2,2); munch^=1; au.t(munch?480:270,.05,'square',.05,munch?250:520); }
        else { add(50); frenzy(); au.t(140,.32,'sawtooth',.09,560); }
        if(nEat===70||nEat===170){ const k=Math.min(g.lvl-1,12); bon={k:BONK[k],v:BONV[k],t:580}; }
        if(left<=0){ st='clear'; stT=150; return; } } } }
    if(bon){ if(--bon.t<=0) bon=null; else if(Math.abs(R.x-cx(13))<6&&Math.abs(R.y-cy(17))<4){ add(bon.v); pop={x:cx(13),y:cy(17),v:bon.v,t:110}; au.m('C6:1 E6:1 G6:1 C7:2',.045,'square',.08); ate.push(bon.k); bon=null; } }
    if(fr>0){ if(--fr===0) for(const q of C) q.fr=false; } else if(++mT>=MODES[mi]*60){ mT=0; mi++; for(const q of C) if(q.st==='out') q.rev=true; }
    // the crew
    let next=-1; for(const q of C) if(q.st==='house'){ next=q.i; break; }
    for(const q of C){
      if(q.st==='house'){ q.y+=q.d===1?.5:-.5; if(q.y>=cy(14)+3) q.d=3; if(q.y<=cy(14)-3) q.d=1;
        if(q.i===next&&(nEat>=rel[q.i]||idle>(g.lvl<5?240:180))){ q.st='leave'; idle=0; } }
      else if(q.st==='leave'){ const sp=.6; if(Math.abs(q.x-cx(13))>.5){ q.x+=Math.sign(cx(13)-q.x)*sp; q.y+=(cy(14)-q.y)*.2; } else { q.x=cx(13); q.y-=sp; if(q.y<=cy(11)){ q.y=cy(11); q.st='out'; q.d=Math.random()<.5?2:0; } } }
      else if(q.st==='enter'){ q.x=cx(13); q.y+=1.5; if(q.y>=cy(14)){ q.y=cy(14); q.st='leave'; q.fr=false; } }
      else { const t=tc(q.x), tunnel=tr(q.y)===14&&(t<6||t>20), sp=q.st==='eyes'?2:tunnel?spd(4):q.fr?spd(3):spd(2)*(q.i===0&&left<10?1.1:q.i===0&&left<20?1.05:1); move(q,sp,true); } }
    // caught, or caught one
    for(const q of C){ if(q.st!=='out') continue; if(Math.abs(q.x-R.x)<6&&Math.abs(q.y-R.y)<6){
      if(q.fr){ chain++; const v=200<<(chain-1); add(v); q.st='eyes'; q.fr=false; pop={x:q.x,y:q.y,v,t:40}; st='eat'; stT=40; au.t(260,.28,'square',.1,1600); return; }
      st='die0'; stT=60; return; } }
    // the street sounds: a siren that climbs as the scraps run out, a wobble in a frenzy, a whistle while a hard hat runs home
    if(C.some(q=>q.st==='eyes')){ if(g.tick%7===0) au.t(1100,.06,'square',.025,1700); }
    else if(fr>0){ if(g.tick%10===0) au.t(170,.1,'square',.035,330); }
    else if(g.tick%20===0){ const k=1-left/total; au.t(300+k*180,.16,'triangle',.05,430+k*220); } }
  g.start=demo=>{ g.demo=!!demo; g.score=0; g.over=false; g.lvl=1; g.tick=0; g.extra=false; lives=3; ate=[]; first=true; level(); if(g.demo){ st='play'; stT=0; } };
  g.step=I=>{ g.tick++; if(g.demo) I=Object.assign({},ARCI0,(()=>{ const c=tc(R.x), r=tr(R.y), k=c*100+r; if(k!==aiK){ aiK=k; if(c>=0&&c<MW) aiD=aiPick(c,r); } return {l:aiD===2,r:aiD===0,u:aiD===3,d:aiD===1}; })());
    if(st==='ready'){ if(--stT<=0) st='play'; }
    else if(st==='play') play(I);
    else if(st==='eat'){ if(--stT<=0){ st='play'; pop=null; } }
    else if(st==='die0'){ if(--stT<=0){ st='die'; stT=100; au.m('B5:1 A#5:1 A5:1 G#5:1 G5:1 F#5:1 F5:1 E5:1 D#5:2 -:1 C4:1 -:1 C4:1',.07,'square',.09); } }
    else if(st==='die'){ if(--stT<=0){ lives--; if(lives<=0||g.demo){ st='over'; stT=g.demo?40:170; } else { actors(); st='ready'; stT=120; } } }
    else if(st==='clear'){ if(--stT<=0){ g.lvl++; level(); } }
    else if(st==='over'){ if(--stT<=0) g.over=true; }
    if(pop&&st!=='eat'&&--pop.t<=0) pop=null; };
  g.draw=x=>{ arcR(x,0,0,ARCW,ARCH,'#000'); const pi=(g.lvl-1)%ARCMP.length, flash=st==='clear'&&stT<120&&(stT>>3&1);
    x.drawImage(arcMzBg(pi,flash),0,0); if(st!=='clear') x.drawImage(dotC,0,0);
    x.save(); x.beginPath(); x.rect(X0,Y0,MW*T,MH*T); x.clip();
    if(st!=='clear'&&(st!=='play'||g.tick>>3&1)) for(const [c,r] of [[1,3],[25,3],[1,27],[25,27]]) if(M[r][c]==='o') arcBlit(x,S.bin,cx(c),cy(r));
    if(bon) arcBlit(x,S.bon[bon.k],cx(13),cy(17));
    const showC=st!=='die'&&st!=='clear'&&st!=='over';
    if(showC) for(const q of C){ const f=(g.tick>>3)&1, dx=Math.round(q.x)-7, dy=Math.round(q.y)-8;
      if(q.st==='eyes'||q.st==='enter'){ x.drawImage(S.hat,dx,dy+1); eyes(x,dx,dy,q.d,false); continue; }
      if(q.fr){ const pale=fr<120&&(g.tick>>3&1); x.drawImage((pale?S.pale:S.scared)[f],dx,dy); arcR(x,dx+4,dy+3,2,2,'#fff'); arcR(x,dx+8,dy+3,2,2,'#fff'); for(let i=0;i<6;i++) arcR(x,dx+4+i,dy+5+(i&1),1,1,pale?'#ff4a4a':'#fff'); }
      else { x.drawImage(S.crew[q.i][f],dx,dy); eyes(x,dx,dy,q.d,true); } }
    if(st!=='over'){ const dying=st==='die', fx=dying?((g.tick>>2)&1):R.fx, fr2=R.go&&st==='play'?(R.f>>3)&1:0, s=S.rac[fx][dying?0:fr2];
      if(!(st==='die'&&stT<20)){ for(const o of [0,MW*T,-MW*T]){ const px=Math.round(R.x+o)-7, py=Math.round(R.y)-6+(dying?Math.round(Math.sin(g.tick*.3)*2):0); if(px>-16&&px<ARCW) x.drawImage(s,px,py); }
        if(dying&&stT<70) for(let i=0;i<3;i++){ const a=g.tick*.15+i*2.1; arcR(x,Math.round(R.x+Math.cos(a)*8),Math.round(R.y-8+Math.sin(a)*3),2,2,'#ffe14d'); } } }
    x.restore();
    if(pop) arcTxt(x,pop.v,pop.x,pop.y-3,'#5ff0ff',1,'c',6);
    if(st==='ready') arcTxt(x,'READY!',112,cy(17)-3,'#ffe14d',1,'c'); if(st==='over'&&!g.demo) arcTxt(x,'GAME  OVER',112,cy(17)-3,'#ff4040',1,'c');
    arcHud(x,g,'#ffffff','#ffffff');
    for(let i=0;i<Math.min(lives-(st==='ready'||st==='play'||st==='eat'||st==='die0'?1:0),6);i++) x.drawImage(S.rac[1][0],12+i*16,274);
    const L=ate.slice(-6); L.forEach((k,i)=>arcBlit(x,S.bon[k],212-i*14,280)); };
  function eyes(x,dx,dy,d,pup){ arcR(x,dx+4,dy+3,2,2,'#fff'); arcR(x,dx+8,dy+3,2,2,'#fff'); if(!pup) return; const ox=d===0?1:d===2?0:d===3?0:1, oy=d===1?1:d===3?0:1;
    arcR(x,dx+4+(d===3||d===1?0:ox),dy+3+oy,1,1,'#1a3aff'); arcR(x,dx+8+(d===3||d===1?1:ox),dy+3+oy,1,1,'#1a3aff'); }
  return g; }
ARCG.maze={board:'arc-maze',nm:'TRASH PANDA PANIC',short:'Trash Panda Panic',tag:'RAID THE BINS · DODGE THE CREW',col:['#ffc23d','#2fd06b','#ff4fa8'],side:'#1d2a66',trim:'#ffc23d',make:arcMaze,
  help:'Steer the raccoon through the city. Eat every scrap; a green bin lets you chase off the bylaw crew.',
  title(x,t){ const S=ARCMS; arcR(x,0,0,ARCW,ARCH,'#000'); arcTxt(x,'TRASH PANDA',112,22,'#ffc23d',2,'c'); arcTxt(x,'PANIC!',112,42,'#ff4fa8',2,'c');
    arcTxt(x,'- THE BYLAW CREW -',112,70,'#ffffff',1,'c');
    const N=[['FOREMAN','"BIG GORD"'],['ROOKIE','"KAYLA"'],['INSPECTOR','"MR. PERMIT"'],['NIGHT SHIFT','"DOZY DAVE"']];
    N.forEach(([a,b],i)=>{ if(t<30+i*40) return; const y=88+i*22; x.drawImage(S.crew[i][(t>>4)&1],22,y-4); arcR(x,26,y-1,2,2,'#fff'); arcR(x,30,y-1,2,2,'#fff'); if(t>=50+i*40){ arcTxt(x,a,44,y,S.vest[i]); arcTxt(x,b,212,y,S.vest[i],1,'r'); } });
    if(t>210){ arcR(x,72,186,2,2,'#ffe6a8'); arcTxt(x,'10 PTS',84,183,'#ffffff'); x.drawImage(S.bin,70,198); arcTxt(x,'50 PTS',84,199,'#ffffff'); }
    if(t>240){ const k=(t-240)%420, run=k<210, px=run?-20+k*1.3:270-(k-210)*1.3; x.drawImage(S.rac[run?0:1][(t>>3)&1],Math.round(px),221);
      for(let i=0;i<4;i++){ const q=run?px-26-i*17:px+22+i*17; x.drawImage(run?S.crew[i][(t>>3)&1]:S.scared[(t>>3)&1],Math.round(q),218); } }
    arcTxt(x,'1983 HEAT SIX AMUSEMENTS',112,250,'#8a8aa0',1,'c'); },
  ico:()=>[ARCMS.rac[0][0],ARCMS.crew[0][0],ARCMS.crew[1][0],ARCMS.bin,ARCMS.crew[2][0],ARCMS.bon[2],ARCMS.crew[3][0]]};

// ================= Tower Siege =================
// The flock comes down on the 6ix Tower a step at a time, faster as it thins out. A snow cannon and four snow forts hold the line.
const ARCSS=(()=>{ const S={}, W={w:'#ffffff',l:'#c9d3de',k:'#2a2a33',y:'#ffb22e'}, PG={d:'#5d6a86',b:'#8f9bb6',g:'#3fbf8f',k:'#ff8a3a',p:'#ff8aa8'}, SP={t:'#d8a868',o:'#8a5a2e',w:'#f4ecd8',k:'#111111',y:'#ffcf5a'};
  S.bird=[[arcSpr(["k..........k","lk........kl",".llw.ww.wll.","..wwwwwwww..","...wkwwkw...","....wyyw....",".....ww.....","....y..y...."],W),arcSpr(["............","............","...wwwwww...","..wwkwwkww..",".lwwwyywwwl.","lk.wwwwww.kl","k...wwww...k","....y..y...."],W)],
    [arcSpr(["d..........d","dd........dd",".dd.bbbb.dd.","..dbbggbbd..","...bbkkbb...","...bbbbbb...","....b..b....","...p....p..."],PG),arcSpr(["............","....bbbb....","...bbggbb...",".ddbbkkbbdd.","dd.bbbbbb.dd","d...bbbb...d","....b..b....","....p..p...."],PG)],
    [arcSpr(["............","..t......t..",".tt.oooo.tt.","tt.oowwoo.tt","...okookoo..","....oyyo....","....o..o....","............"],SP),arcSpr(["............","....oooo....","...oowwoo...","..tokookot..",".tt.oyyo.tt.","tt..oooo..tt","....o..o....","............"],SP)]];
  const GP={k:'#16161a',b:'#7a5a3e',l:'#e8dcc8',w:'#ffffff'}, G0=["......bbb.......",".......bbb......","........bbb.....","kk.bbbbbbbbbkkk.","kkbbbbbbbbbbkkwk",".kllllllllll.kk.","................","................"],
    G1=["................","................","................","kk.bbbbbbbbbkkk.","kkbbbbbbbbbbkkwk",".kllllllbbbl.kk.","........bbb.....",".......bbb......"];
  S.goose=[[arcSpr(G0,GP),arcSpr(G1,GP)],[arcSpr(G0,GP,1),arcSpr(G1,GP,1)]];
  S.gun=arcSpr([".......w.......","......rrr......","......rRr......","......rRr......","..rrrrrrrrrrr..",".rrRRRRRRRRRrr.","rrrrrrrrrrrrrrr","rkkkrrrrrrrkkkr",".kgk.......kgk."],{r:'#e8202e',R:'#ff7a7a',k:'#1a1a1a',g:'#8a8a8a',w:'#ffffff'});
  S.poof=arcSpr(["..w.....w....","w...l.l...w..","..l..w..l....",".w.l...l.w...","l..w.....w..l",".w.l...l.w...","..l..w..l....","w...l.l...w..","..w.....w...."],{w:'#ffffff',l:'#9fb0c4'});
  S.splat=[arcSpr(["..w....w.w.....","....w.www..w...",".w..wwwwww.....","...wwrwwwrww.w.","w.wwwwwrwwww...","..rwwwwwwwwrw..",".wwrwwrwwwwww.w","rwwwwwwwwrwwwwr","..k.k.r..k.k..."],{w:'#f4f0d8',r:'#e8202e',k:'#1a1a1a'}),
    arcSpr(["w.....w...w...w","..w.w...w...w..",".....wwwww.....","w..wwrwwwrww..w","..wwwwwrwwwww..","w.rwwwwwwwwrw..","..wrwwrwwwwww..","rwwwwwwwwrwwwwr",".k.k..r..k..k.."],{w:'#f4f0d8',r:'#e8202e',k:'#1a1a1a'})];
  S.drop=[arcSpr(["w..",".w.","..w",".w.","w..",".w."],{w:'#e8f0d0'}),arcSpr(["..w",".w.","w..",".w.","..w",".w."],{w:'#e8f0d0'})];
  S.bg=arcCan(ARCW,ARCH,x=>{ const gr=x.createLinearGradient(0,24,0,260); gr.addColorStop(0,'#04051a'); gr.addColorStop(1,'#1d1546'); x.fillStyle=gr; x.fillRect(0,24,ARCW,236);
    let s=7; const rn=()=>((s=(s*16807)%2147483647)/2147483647); for(let i=0;i<60;i++) arcR(x,rn()*ARCW|0,24+rn()*150|0,1,1,rn()<.3?'#8a8ac8':'#4a4a7a');
    x.fillStyle='#141838'; x.fillRect(110,70,4,186); x.fillRect(109,120,6,140); x.fillRect(108,190,8,70); x.fillRect(101,118,22,8); x.fillRect(103,116,18,2); x.fillRect(103,126,18,2); x.fillRect(108,96,8,6); x.fillRect(111,56,2,14);
    for(let px=0;px<ARCW;){ const w=10+rn()*18|0, h=8+rn()*34|0; x.fillStyle=rn()<.5?'#0d1026':'#10142e'; x.fillRect(px,258-h,w,h); for(let k=0;k<4;k++) if(rn()<.5) arcR(x,px+2+rn()*(w-4)|0,258-h+2+rn()*(h-4)|0,1,1,'#4a4030'); px+=w; }
    arcR(x,0,258,ARCW,2,'#e8f4ff'); arcR(x,0,260,ARCW,4,'#9fb8d4'); });
  return S; })();
function arcSiege(au){
  const S=ARCSS, FY=220, PY=253, FX=[34,86,138,190], PTS=[30,20,20,10,10], KIND=[0,1,1,2,2];
  const g={score:0,hi:0,over:false,lvl:1,demo:false,tick:0,extra:false};
  let A, bx, by, dir, stepT, fr, note, pl, shot, bombs, fireT, goose, gooseT, lives, st, stT, booms, pops, mask, fc, landed;
  const life=()=>{ lives++; au.m('C6:1 E6:1 G6:1 C7:2',.06,'square',.08); }, add=n=>arcAdd(g,n,1500,life);
  const alive=()=>{ let n=0; for(const a of A) if(a) n++; return n; };
  function forts(){ mask=new Uint8Array(ARCW*16); fc=arcCan(ARCW,16,x=>{ for(const c of FX) for(let y=0;y<16;y++) for(let i=0;i<22;i++){ const px=c-11+i;
      if(y<3&&i%5>=3) continue; if((i<2||i>19)&&y<4) continue; if(Math.abs(i-10.5)<4.2&&y>=9) continue; mask[y*ARCW+px]=1;
      x.fillStyle=y>11?'#b4cfe8':(i*7+y*13)%11===0?'#ffffff':'#e2f0ff'; x.fillRect(px,y,1,1); } }); }
  function erase(px,py,r){ const x=fc.getContext('2d'); for(let j=-r;j<=r;j++) for(let i=-r;i<=r;i++){ if(i*i+j*j>r*r+1||r>0&&Math.random()<.25) continue; const X=Math.round(px+i), Y=Math.round(py+j-FY); if(X<0||X>=ARCW||Y<0||Y>=16) continue; if(mask[Y*ARCW+X]){ mask[Y*ARCW+X]=0; x.clearRect(X,Y,1,1); } } }
  const solid=(px,py)=>{ const Y=Math.round(py)-FY, X=Math.round(px); return Y>=0&&Y<16&&X>=0&&X<ARCW&&mask[Y*ARCW+X]===1; };
  function wave(){ A=new Array(55).fill(true); bx=24; by=56+Math.min(g.lvl-1,6)*8; dir=1; stepT=40; fr=0; note=0; bombs=[]; shot=null; fireT=90; goose=null; gooseT=900+Math.random()*600; booms=[]; pops=[]; forts(); }
  const birdX=i=>bx+(i%11)*16, birdY=i=>by+((i/11)|0)*16;
  function march(){ let mn=99, mx=-1; for(let i=0;i<55;i++) if(A[i]){ const c=i%11; mn=Math.min(mn,c); mx=Math.max(mx,c); }
    const L=bx+mn*16, Rr=bx+mx*16+12;
    if(dir>0&&Rr+2>216||dir<0&&L-2<8){ by+=8; dir=-dir; } else bx+=2*dir;
    fr^=1; const f=[131,117,104,98][note++&3]; au.t(f,.1,'triangle',.16,f*.82);
    let low=0; for(let i=0;i<55;i++) if(A[i]) low=Math.max(low,birdY(i)+8);
    if(low>=FY) for(let i=0;i<55;i++) if(A[i]){ const x0=birdX(i), y0=birdY(i); if(y0+8>=FY&&y0<FY+16) for(let j=0;j<8;j++) for(let k=0;k<12;k++) erase(x0+k,y0+j,0); }
    if(low>=PY-4){ landed=true; st='hit'; stT=110; lives=1; au.n(.8,.2,700); } }
  function hit(){ st='hit'; stT=100; bombs=[]; au.n(.7,.2,900); au.t(220,.6,'sawtooth',.08,40); }
  function play(I){
    const sp=1.2, ax=I.ax||0; if(Math.abs(ax)>.15) pl+=ax*1.6; else if(I.l) pl-=sp; else if(I.r) pl+=sp; pl=Math.max(16,Math.min(208,pl));
    if((I.ap||I.a)&&!shot){ shot={x:Math.round(pl),y:PY-8}; au.n(.07,.08,3500); au.t(1100,.07,'square',.035,400); }
    if(shot){ shot.y-=4; let gone=shot.y<26;
      for(let i=0;i<55&&!gone;i++) if(A[i]){ const x0=birdX(i), y0=birdY(i); if(shot.x>=x0&&shot.x<x0+12&&shot.y<y0+8&&shot.y+4>y0){ A[i]=false; gone=true; add(PTS[(i/11)|0]); booms.push({x:x0+6,y:y0+4,t:16}); au.n(.16,.1,1800); au.t(620,.1,'triangle',.06,1300); } }
      if(!gone&&goose&&Math.abs(shot.x-goose.x)<8&&shot.y<44&&shot.y>30){ const v=[50,100,150,300][Math.random()*4|0]; add(v); pops.push({x:goose.x,y:36,v,t:70}); booms.push({x:goose.x,y:38,t:16}); goose=null; gone=true; au.m('C6:1 G6:1 C7:2',.05,'square',.08); }
      if(!gone) for(const b of bombs) if(Math.abs(b.x-shot.x)<3&&Math.abs(b.y-shot.y)<6){ b.dead=true; gone=true; booms.push({x:b.x,y:b.y,t:8}); break; }
      if(!gone&&(solid(shot.x,shot.y)||solid(shot.x,shot.y+2))){ erase(shot.x,shot.y,2); gone=true; }
      if(gone) shot=null; }
    const n=alive(); if(!n){ st='wave'; stT=130; au.m('G5:1 C6:1 E6:1 G6:1 C7:3',.07,'square',.08); return; }
    if(--stepT<=0){ stepT=Math.max(1,Math.round(n*.6)-Math.min(g.lvl-1,4)); march(); if(st!=='play') return; }
    if(--fireT<=0&&bombs.length<Math.min(3+(g.lvl/3|0),6)){ fireT=Math.max(18,64-g.lvl*6)+Math.random()*34;
      const cols=[]; for(let c=0;c<11;c++) for(let r=4;r>=0;r--) if(A[r*11+c]){ cols.push(r*11+c); break; }
      let i=cols[Math.random()*cols.length|0]; if(Math.random()<.5){ let bd=1e9; for(const j of cols){ const d=Math.abs(birdX(j)+6-pl); if(d<bd){ bd=d; i=j; } } }
      bombs.push({x:birdX(i)+6,y:birdY(i)+8,f:0}); }
    const bs=Math.min(1.2+g.lvl*.12,2.4);
    for(const b of bombs){ if(b.dead) continue; b.y+=bs; b.f++;
      if(solid(b.x,b.y+5)){ erase(b.x,b.y+5,2); b.dead=true; continue; }
      if(b.y+5>=PY-4&&b.y<=PY+4&&Math.abs(b.x-pl)<7){ b.dead=true; hit(); return; }
      if(b.y>258){ b.dead=true; booms.push({x:b.x,y:256,t:6}); } }
    bombs=bombs.filter(b=>!b.dead);
    if(goose){ goose.x+=goose.d*.9; if(g.tick%24===0) au.t(392,.1,'sawtooth',.05,300); if(goose.x<-20||goose.x>244) goose=null; }
    else if(--gooseT<=0){ gooseT=1100+Math.random()*700; if(n>=8){ const d=Math.random()<.5?1:-1; goose={d,x:d>0?-16:240}; } } }
  g.start=demo=>{ g.demo=!!demo; g.score=0; g.over=false; g.lvl=1; g.tick=0; g.extra=false; lives=3; pl=40; landed=false; wave(); st='ready'; stT=g.demo?20:110; if(!g.demo) au.m('E4:1 G4:1 B4:1 E5:2 D5:1 B4:1 G4:2 -:1 A4:1 C5:1 E5:1 A5:3',.08,'square',.08); };
  function ai(){ const I=Object.assign({},ARCI0); let tx=pl, bd=1e9; for(let i=54;i>=0;i--) if(A[i]){ const x0=birdX(i)+6+dir*6, d=Math.abs(x0-pl)+((4-((i/11)|0))*4); if(d<bd){ bd=d; tx=x0; } }
    const danger=x=>{ for(const b of bombs) if(b.y>120&&Math.abs(b.x-x)<11) return true; return false; };
    if(danger(pl)){ let t=pl; for(let d=4;d<=96;d+=4){ if(pl-d>=16&&!danger(pl-d)){ t=pl-d; break; } if(pl+d<=208&&!danger(pl+d)){ t=pl+d; break; } } tx=t; }
    else if(danger(pl+Math.sign(tx-pl)*8)) tx=pl;
    if(tx<pl-2) I.l=true; else if(tx>pl+2) I.r=true; if(Math.abs(tx-pl)<4) I.a=true; return I; }
  g.step=I=>{ g.tick++; if(g.demo&&st==='play') I=ai();
    for(const b of booms) b.t--; booms=booms.filter(b=>b.t>0); for(const p of pops) p.t--; pops=pops.filter(p=>p.t>0);
    if(st==='ready'){ if(--stT<=0) st='play'; }
    else if(st==='play') play(I);
    else if(st==='hit'){ if(--stT<=0){ lives--; if(lives<=0||g.demo){ st='over'; stT=g.demo?30:170; } else { st='play'; shot=null; } } }
    else if(st==='wave'){ if(--stT<=0){ g.lvl++; wave(); st='ready'; stT=60; } }
    else if(st==='over'){ if(--stT<=0) g.over=true; } };
  g.draw=x=>{ arcR(x,0,0,ARCW,ARCH,'#000'); x.drawImage(S.bg,0,0); if(g.tick>>5&1) arcR(x,111,55,2,2,'#ff3030');
    x.drawImage(fc,0,FY);
    for(let i=0;i<55;i++) if(A[i]) x.drawImage(S.bird[KIND[(i/11)|0]][fr],Math.round(birdX(i)),Math.round(birdY(i)));
    if(goose) x.drawImage(S.goose[goose.d>0?0:1][(g.tick>>3)&1],Math.round(goose.x-8),32);
    for(const b of booms) x.drawImage(S.poof,Math.round(b.x-6),Math.round(b.y-4));
    for(const b of bombs) x.drawImage(S.drop[(b.f>>2)&1],Math.round(b.x-1),Math.round(b.y));
    if(shot) arcR(x,shot.x-1,shot.y,2,4,'#ffffff');
    if(st==='hit') x.drawImage(S.splat[(g.tick>>3)&1],Math.round(pl-7),PY-4); else if(st!=='over') x.drawImage(S.gun,Math.round(pl-7),PY-4);
    for(const p of pops) arcTxt(x,p.v,p.x,p.y,'#ff5a5a',1,'c',6);
    arcHud(x,g,'#ffffff','#7fe0ff');
    for(let i=0;i<Math.min(lives-1,5);i++) x.drawImage(S.gun,28+i*18,272); arcTxt(x,lives,12,273,'#ffffff'); arcTxt(x,'WAVE '+g.lvl,212,273,'#7fe0ff',1,'r');
    if(st==='ready'&&!g.demo) arcTxt(x,'WAVE '+g.lvl,112,150,'#ffe14d',1,'c'); if(st==='wave') arcTxt(x,'FLOCK CLEARED!',112,150,'#ffe14d',1,'c');
    if(st==='over'&&!g.demo) arcTxt(x,landed?'THE FLOCK LANDED':'GAME  OVER',112,150,'#ff4040',1,'c'); };
  return g; }
ARCG.siege={board:'arc-siege',nm:'TOWER SIEGE',short:'Tower Siege',tag:'HOLD THE LINE AT THE 6IX TOWER',col:['#7fe0ff','#ffffff','#e8202e'],side:'#0f1d3a',trim:'#7fe0ff',make:arcSiege,
  help:'Slide the snow cannon and fire at the flock before it lands. The snow forts take hits for you.',
  title(x,t){ const S=ARCSS; x.drawImage(S.bg,0,0); arcR(x,0,0,ARCW,24,'#000'); arcR(x,0,264,ARCW,24,'#000'); if(t>>5&1) arcR(x,111,55,2,2,'#ff3030');
    arcTxt(x,'TOWER',112,30,'#7fe0ff',3,'c'); arcTxt(x,'SIEGE',112,56,'#ffffff',3,'c'); arcTxt(x,'- SCORE ADVANCE TABLE -',112,96,'#ffffff',1,'c');
    const L=[[S.goose[0][(t>>3)&1],'= ? MYSTERY','#ffb000'],[S.bird[0][(t>>4)&1],'= 30 POINTS','#ffffff'],[S.bird[1][(t>>4)&1],'= 20 POINTS','#9fb4ff'],[S.bird[2][(t>>4)&1],'= 10 POINTS','#d8a868']];
    L.forEach(([s,txt,c],i)=>{ if(t<40+i*40) return; const y=118+i*22; arcBlit(x,s,64,y+3); arcTxt(x,txt.slice(0,Math.max(0,Math.floor((t-40-i*40)/3))),82,y,c); });
    if(t>230){ arcTxt(x,'DEFEND THE 6IX TOWER!',112,214,'#ffe14d',1,'c'); x.drawImage(S.gun,105,236); }
    arcTxt(x,'1979 HEAT SIX AMUSEMENTS',112,252,'#8a8aa0',1,'c'); },
  ico:()=>[ARCSS.bird[0][0],ARCSS.gun,ARCSS.bird[1][0],ARCSS.goose[0][0],ARCSS.bird[2][0]]};

// ================= Streetcar Dash =================
// Hop a commuter across six lanes of King Street, then across the harbour on driftwood, swans and the ferry, into a free dock.
const ARCDS=(()=>{ const S={}, P={w:'#ffffff',r:'#d6202a',s:'#f1c27d',k:'#1d1d24',b:'#2f6fd8',c:'#f4ecd8'};
  const A=[".....ww.....","....rrrr....","...rrrrrr...","...ssssss...","...skssks...","...ssssss...","..bbbbbbbb..",".bbbbbbbbbb.",".sbbbbbbbbcc","..bbbbbbbbcc","...kk..kk...","...kk..kk...","..kkk..kkk.."],
    B=A.slice(0,10).concat(["..kk....kk..","..kk....kk..",".kkk....kkk."]);
  S.man=[[arcSpr(A,P),arcSpr(B,P)],[arcSpr(A,P,1),arcSpr(B,P,1)]];
  const flip=R=>arcCan(R.width,R.height,x=>{ x.translate(R.width,0); x.scale(-1,1); x.drawImage(R,0,0); });
  const car=(w,h,body,roof,glass,extra)=>{ const R=arcCan(w,h,x=>{ arcR(x,1,1,w-2,h-2,body); arcR(x,0,2,w,h-4,body); arcR(x,2,0,3,1,'#111'); arcR(x,w-5,0,3,1,'#111'); arcR(x,2,h-1,3,1,'#111'); arcR(x,w-5,h-1,3,1,'#111');
      arcR(x,w-5,2,2,h-4,glass); arcR(x,3,3,2,h-6,glass); arcR(x,5,2,w-10,h-4,roof); arcR(x,w-1,2,1,2,'#fff6b0'); arcR(x,w-1,h-4,1,2,'#fff6b0'); arcR(x,0,2,1,2,'#ff3030'); arcR(x,0,h-4,1,2,'#ff3030'); if(extra) extra(x,w,h); }); return [R,flip(R)]; };
  S.v={car:[car(16,10,'#3fa0ff','#2a70c0','#bfe8ff'),car(16,10,'#9b5bd6','#6a3aa0','#e0c8ff'),car(16,10,'#2fd06b','#1f9a4a','#c8ffd8')],
    taxi:[car(16,10,'#ffc800','#e8a800','#bfe8ff',(x,w,h)=>{ arcR(x,7,3,3,4,'#ffffff'); for(let i=5;i<w-5;i+=2) arcR(x,i,h-3,1,1,'#111'); })],
    sport:[car(16,9,'#e8202e','#b0101a','#ffd0d0',(x,w)=>{ arcR(x,2,4,w-4,1,'#ffffff'); })],
    van:[car(24,11,'#f4f4f4','#d8d8d8','#9fd0ff',(x,w,h)=>{ arcR(x,5,(h>>1)-1,w-11,2,'#2f6fd8'); })],
    bike:[(()=>{ const R=arcCan(12,7,x=>{ arcR(x,0,3,12,1,'#888'); arcR(x,0,2,2,3,'#222'); arcR(x,10,2,2,3,'#222'); arcR(x,4,1,4,5,'#2fd06b'); arcR(x,5,2,2,3,'#ffd21f'); arcR(x,8,2,1,3,'#f1c27d'); }); return [R,flip(R)]; })()],
    tram:[(()=>{ const w=64, h=12, R=arcCan(w,h,x=>{ arcR(x,0,1,w,h-2,'#d6202a'); arcR(x,1,0,w-2,h,'#d6202a'); arcR(x,0,(h>>1)-1,w,2,'#ffffff'); for(let i=4;i<w-4;i+=6){ arcR(x,i,2,4,2,'#1a2a4a'); arcR(x,i,h-4,4,2,'#1a2a4a'); }
      for(const j of [21,42]) arcR(x,j,0,1,h,'#7a1015'); arcR(x,w-2,2,2,h-4,'#1a1a1a'); arcR(x,0,2,2,h-4,'#1a1a1a'); arcR(x,28,(h>>1)-1,8,2,'#3a3a3a'); }); return [R,flip(R)]; })()]};
  S.logs={}; S.log=L=>S.logs[L]||(S.logs[L]=arcCan(L,12,x=>{ arcR(x,1,1,L-2,10,'#7a4a24'); arcR(x,0,2,L,8,'#7a4a24'); for(let i=3;i<L-3;i+=5) arcR(x,i,2+(i%3),3,1,'#9a6a3a'); for(let i=2;i<L-2;i+=7) arcR(x,i,8-(i%2),4,1,'#5a3418'); arcR(x,L-4,3,3,6,'#c89a6a'); arcR(x,L-3,5,1,2,'#7a4a24'); }));
  S.swan=[arcSpr(["..........ww....",".........wwwy...","..........w.....","..........w.....","..wwwwwwwww.....",".wwwwwwwwwww....","wwwwwwwwwww.....",".bbbbbbbbb......"],{w:'#ffffff',y:'#ff8a1f',b:'#9fd8ff'}),
    arcSpr(["................","................","................","................","..wwwwwwwww.....",".wwwwwwwwwww....","wwwwwwwwwww.....",".bbbbbbbbb......"],{w:'#dde8f4',b:'#9fd8ff'}),
    arcSpr(["................","................","................","................","................","..b.bbb..bb.b...",".bbbbbbbbbbbb...","................"],{b:'#9fd8ff'})];
  S.swanL=S.swan.map(flip);
  S.ferry=arcCan(96,14,x=>{ arcR(x,2,1,92,12,'#f4f4f4'); arcR(x,0,3,96,8,'#f4f4f4'); arcR(x,4,6,88,2,'#2f6fd8'); arcR(x,20,3,56,8,'#e2e6ea'); for(let i=24;i<72;i+=6) arcR(x,i,4,3,2,'#1a2a4a'); arcR(x,44,2,6,10,'#c8102e'); arcR(x,45,3,4,1,'#1a1a1a'); arcR(x,92,5,4,4,'#d8d8d8'); });
  S.bg=[0,1].map(f=>arcCan(ARCW,ARCH,x=>{ arcR(x,0,32,ARCW,16,'#5a3a22'); for(let i=0;i<ARCW;i+=6) arcR(x,i,32,1,16,'#4a2e1a'); arcR(x,0,46,ARCW,2,'#2a1a0e');
    for(const c of [24,68,112,156,200]){ arcR(x,c-10,34,20,14,'#0c2a5a'); arcR(x,c-11,33,1,15,'#c8a46a'); arcR(x,c+10,33,1,15,'#c8a46a'); }
    arcR(x,0,48,ARCW,80,'#0c2a5a'); for(let r=0;r<5;r++) for(let i=(r*7+f*5)%12;i<ARCW;i+=12) arcR(x,i,52+r*16+((i>>2)&1)*6,3,1,'#2a5a9a');
    arcR(x,0,128,ARCW,16,'#8a5a32'); for(let i=0;i<ARCW;i+=8) arcR(x,i,128,1,16,'#6a4224'); arcR(x,0,128,ARCW,1,'#c89a6a'); for(const i of [20,76,132,188]){ arcR(x,i,129,2,6,'#333'); arcR(x,i-1,129,4,2,'#ffe9a0'); }
    arcR(x,0,144,ARCW,96,'#1a1a22'); for(let r=1;r<6;r++) for(let i=0;i<ARCW;i+=16) arcR(x,i+(r&1)*8,144+r*16,8,1,'#c8c8a0'); arcR(x,0,148,ARCW,1,'#5a5a62'); arcR(x,0,155,ARCW,1,'#5a5a62'); arcR(x,0,193,ARCW,14,'#14301e');
    arcR(x,0,240,ARCW,16,'#9a9aa2'); for(let i=0;i<ARCW;i+=16) arcR(x,i,240,1,16,'#7a7a82'); arcR(x,0,240,ARCW,1,'#c8c8d0'); }));
  return S; })();
function arcDash(au){
  const S=ARCDS, BX=[24,68,112,156,200], LANES=[[3,'log',64,3,1,.5],[4,'swan',32,4,-1,.7],[5,'ferry',96,2,1,.9],[6,'log',48,3,-1,.6],[7,'swan',48,3,1,.55],
    [9,'tram',64,2,-1,.55],[10,'sport',16,2,1,1.5],[11,'van',24,3,-1,.8],[12,'bike',12,3,1,1.15],[13,'car',16,4,-1,.6],[14,'taxi',16,3,1,.45]];
  const g={score:0,hi:0,over:false,lvl:1,demo:false,tick:0,extra:false};
  let Ln, pl, best, lives, st, stT, home, timeT, cool, how, gift, giftT;
  const life=()=>{ lives++; au.m('E6:1 G6:1 E7:1 C7:1 D7:1 G7:2',.06,'square',.08); }, add=n=>arcAdd(g,n,20000,life);
  function lanes(){ const k=Math.min(1+(g.lvl-1)*.15,2); Ln={}; for(const [row,kind,len,n,d,sp] of LANES){ const P=Math.max(ARCW+len+24,n*(len+28)), it=[];
      for(let i=0;i<n;i++) it.push({x:(i*P/n+row*37)%P-len,v:(i+row)%3}); Ln[row]={row,kind,len,P,d,sp:sp*k,it,water:row<8}; } }
  function reset(){ pl={x:112,row:15,face:0,f:0}; best=15; timeT=1800; cool=0; }
  function stage(){ lanes(); home=[0,0,0,0,0]; reset(); gift=null; giftT=500; }
  const swanUnder=t=>{ const p=(t===undefined?g.tick:t)%300; return p>=230&&p<280; };
  const onIt=(L,x)=>{ for(const o of L.it){ if(x>=o.x+2&&x<=o.x+L.len-2){ if(L.kind==='swan'&&o.v===0&&swanUnder()) return null; return o; } } return null; };
  const hitBy=(L,x)=>{ for(const o of L.it) if(x+5>o.x&&x-5<o.x+L.len) return true; return false; };
  const drift=()=>{ for(const r in Ln){ const L=Ln[r]; for(const o of L.it){ o.x+=L.d*L.sp; if(o.x>L.P-L.len) o.x-=L.P; else if(o.x<-L.len) o.x+=L.P; } } };
  function die(k){ how=k; st='die'; stT=80; if(k==='splash'){ au.n(.45,.12,3500); au.t(300,.35,'sine',.06,90); } else { au.n(.28,.14,1400); au.t(170,.3,'sawtooth',.08,50); } }
  function play(I){ drift(); if(cool>0) cool--;
    if(cool<=0){ let m=-1; if(I.up||I.u&&I.uh>16) m=0; else if(I.dp||I.d&&I.dh>16) m=2; else if(I.lp||I.l&&I.lh>16) m=3; else if(I.rp||I.r&&I.rh>16) m=1;
      if(m>=0){ cool=7; pl.f^=1; au.t(520,.035,'square',.045,780);
        if(m===0&&pl.row>2){ pl.row--; if(pl.row<best){ best=pl.row; add(10); } } else if(m===2&&pl.row<15) pl.row++; else if(m===3){ pl.x=Math.max(8,pl.x-16); pl.face=1; } else if(m===1){ pl.x=Math.min(216,pl.x+16); pl.face=0; } } }
    const L=Ln[pl.row];
    if(pl.row===2){ const i=BX.findIndex(c=>Math.abs(pl.x-c)<=8);
      if(i<0||home[i]||gift&&gift.i===i&&gift.k==='gull'){ die('bump'); return; }
      home[i]=1; add(50+10*Math.floor(timeT/60)); if(gift&&gift.i===i&&gift.k==='tart'){ add(200); gift=null; } au.m('G5:1 C6:1 E6:1 G6:2',.05,'square',.08);
      if(home.every(Boolean)){ add(1000); st='clear'; stT=150; au.m('C5:1 E5:1 G5:1 C6:2 G5:1 C6:3',.08,'square',.09); return; } reset(); return; }
    if(L&&L.water){ const o=onIt(L,pl.x); if(!o){ die('splash'); return; } pl.x+=L.d*L.sp; if(pl.x<4||pl.x>220){ die('splash'); return; } }
    else if(L&&hitBy(L,pl.x)){ die('squash'); return; }
    if(--timeT<=0){ die('time'); return; } if(timeT<300&&timeT%60===0) au.t(880,.06,'square',.05);
    if(gift){ if(--gift.t<=0) gift=null; } else if(--giftT<=0){ giftT=500+Math.random()*400; const free=[0,1,2,3,4].filter(i=>!home[i]); if(free.length>1) gift={i:free[Math.random()*free.length|0],k:g.lvl>1&&Math.random()<.5?'gull':'tart',t:330}; } }
  function ai(){ const I=Object.assign({},ARCI0); if(cool>0) return I;
    const safe=(row,x,T)=>{ if(row===2) return BX.some((c,i)=>!home[i]&&Math.abs(x-c)<=6&&!(gift&&gift.i===i&&gift.k==='gull')); const L=Ln[row]; if(!L) return true;
      for(let t=0;t<=T;t+=2){ const s=L.d*L.sp*t, px=L.water?x+s:x; if(L.water&&(px<6||px>218)) return false; let on=false;
        for(const o of L.it){ let ox=o.x+s; if(ox>L.P-L.len) ox-=L.P; else if(ox<-L.len) ox+=L.P;
          if(L.water){ if(px>=ox+4&&px<=ox+L.len-4&&!(L.kind==='swan'&&o.v===0&&swanUnder(g.tick+t))) on=true; } else if(px+10>ox&&px-10<ox+L.len) return false; }
        if(L.water&&!on) return false; } return true; };
    const x=pl.x, r=pl.row, T=18;
    if(r===3&&!safe(2,x,0)){ let t=999; BX.forEach((c,k)=>{ if(!home[k]&&!(gift&&gift.i===k&&gift.k==='gull')&&Math.abs(c-x)<Math.abs(t-x)) t=c; });
      if(t<x-6&&safe(3,x-16,T)) I.lp=true; else if(t>x+6&&safe(3,x+16,T)) I.rp=true; else if(!safe(3,x,T)&&safe(4,x,T)) I.dp=true; return I; }
    if(safe(r-1,x,T)) I.up=true; else if(!safe(r,x,T)){ if(safe(r,x-16,T)) I.lp=true; else if(safe(r,x+16,T)) I.rp=true; else if(safe(r+1,x,T)) I.dp=true; } return I; }
  g.start=demo=>{ g.demo=!!demo; g.score=0; g.over=false; g.lvl=1; g.tick=0; g.extra=false; lives=3; stage(); st='ready'; stT=g.demo?10:170; if(!g.demo) au.m('G4:1 C5:1 E5:1 G5:1 E5:1 C5:1 D5:2 -:1 F4:1 A4:1 D5:1 F5:1 D5:1 B4:1 C5:3',.085,'square',.08); };
  g.step=I=>{ g.tick++; if(g.demo&&st==='play') I=ai();
    if(st==='ready'){ if(--stT<=0) st='play'; }
    else if(st==='play') play(I);
    else if(st==='die'){ drift(); if(--stT<=0){ lives--; if(lives<=0||g.demo){ st='over'; stT=g.demo?30:170; } else { reset(); st='play'; } } }
    else if(st==='clear'){ if(--stT<=0){ g.lvl++; stage(); st='ready'; stT=70; } }
    else if(st==='over'){ if(--stT<=0) g.over=true; } };
  g.draw=x=>{ arcR(x,0,0,ARCW,ARCH,'#000'); x.drawImage(S.bg[(g.tick>>5)&1],0,0);
    for(const r in Ln){ const L=Ln[r], y=L.row*16;
      for(const o of L.it){ const px=Math.round(o.x);
        if(L.kind==='log') x.drawImage(S.log(L.len),px,y+2);
        else if(L.kind==='ferry') x.drawImage(S.ferry,px,y+1);
        else if(L.kind==='swan'){ const p=g.tick%300, f=o.v===0?(p>=200&&p<230||p>=280?1:p>=230&&p<280?2:0):0; for(let i=0;i<L.len;i+=16) x.drawImage((L.d>0?S.swan:S.swanL)[f],px+i,y+4); }
        else { const V=S.v[L.kind], s=V[o.v%V.length]; x.drawImage(s[L.d>0?0:1],px,y+8-(s[0].height>>1)); } } }
    for(let i=0;i<5;i++){ if(home[i]) x.drawImage(S.man[0][0],BX[i]-6,34); else if(gift&&gift.i===i){ if(gift.k==='tart') x.drawImage(ARCMS.bon[1],BX[i]-6,35); else x.drawImage(ARCSS.bird[0][(g.tick>>4)&1],BX[i]-6,37); } }
    if(st==='die'){ const y=pl.row*16+8, k=80-stT, X=Math.round(pl.x); if(how==='splash'){ for(let r=2;r<Math.min(12,k/3);r+=3){ arcR(x,X-r,y-r,r*2,1,'#cfe8ff'); arcR(x,X-r,y+r,r*2,1,'#cfe8ff'); arcR(x,X-r,y-r,1,r*2,'#cfe8ff'); arcR(x,X+r,y-r,1,r*2,'#cfe8ff'); } }
      else { arcR(x,X-7,y-2,14,5,'#2f6fd8'); arcR(x,X-3,y-3,6,2,'#d6202a'); arcR(x,X+4,y+1,5,3,'#8a5a2e'); arcR(x,X-8,y-5,2,2,'#ffe14d'); arcR(x,X+7,y-6,2,2,'#ffe14d'); } }
    else if(st!=='over'&&st!=='clear') x.drawImage(S.man[pl.face][pl.f],Math.round(pl.x)-6,pl.row*16+1);
    arcHud(x,g,'#ffffff','#ffe14d');
    for(let i=0;i<Math.min(lives-1,6);i++) x.drawImage(S.man[0][0],4+i*13,272); arcTxt(x,'LEVEL '+g.lvl,216,274,'#ffe14d',1,'r');
    const w=Math.max(0,Math.round(timeT/1800*120)); arcTxt(x,'TIME',212,259,'#ffe14d',1,'r'); arcR(x,172-w,259,w,7,timeT<300?'#ff4040':'#3fe08f');
    if(st==='ready'&&!g.demo){ arcR(x,60,129,104,14,'#000'); arcTxt(x,'GO! GO! GO!',112,133,'#ffe14d',1,'c'); }
    if(st==='clear'){ arcR(x,44,129,136,14,'#000'); arcTxt(x,'ALL ABOARD!',112,133,'#3fe08f',1,'c'); }
    if(st==='over'&&!g.demo){ arcR(x,60,129,104,14,'#000'); arcTxt(x,'GAME  OVER',112,133,'#ff4040',1,'c'); } };
  return g; }
ARCG.dash={board:'arc-dash',nm:'STREETCAR DASH',short:'Streetcar Dash',tag:'KING STREET TO THE ISLAND FERRY',col:['#ffe14d','#d6202a','#2f6fd8'],side:'#6a0f16',trim:'#ffe14d',make:arcDash,
  help:'Hop across King Street, then ride the driftwood, swans and ferry to a free dock. Fill all five.',
  title(x,t){ const S=ARCDS; x.drawImage(S.bg[(t>>5)&1],0,0); arcR(x,0,0,ARCW,32,'#000'); arcR(x,8,60,208,124,'rgba(0,0,0,.78)');
    arcTxt(x,'STREETCAR',112,68,'#ffe14d',2,'c'); arcTxt(x,'DASH',112,90,'#d6202a',3,'c');
    const tx=((t*1.2)%420)-120; x.drawImage(S.v.tram[0][0],Math.round(tx),194); x.drawImage(S.v.taxi[0][1],Math.round(300-tx*1.4),213);
    if(t>60) arcTxt(x,'GET TO THE ISLAND FERRY',112,124,'#ffffff',1,'c'); if(t>100) x.drawImage(S.man[0][(t>>4)&1],0,0,12,13,100,226,24,26);
    if(t>130){ arcTxt(x,'HOP 10 · DOCK 50',112,140,'#cfe8ff',1,'c',7); arcTxt(x,'BUTTER TART 200',112,160,'#cfe8ff',1,'c',7); }
    arcTxt(x,'1981 HEAT SIX AMUSEMENTS',112,8,'#8a8aa0',1,'c'); },
  ico:()=>[ARCDS.man[0][0],ARCDS.v.taxi[0][0],ARCDS.swan[0],ARCDS.v.car[0][0]]};

// ================= Condo Crusher =================
// Slide the crane beam, bounce the wrecking ball and knock every condo out of the sky. Capsules fall out of some of them.
const ARCCS=(()=>{ const S={};
  S.ball=arcSpr([".kkkk.","kgwggk","kwgggk","kggggk","kgggdk",".kkkk."],{k:'#1a1a1a',g:'#6a6e78',w:'#e8eef4',d:'#3a3e48'});
  S.beam=w=>arcCan(w,7,x=>{ arcR(x,2,0,w-4,7,'#1a1a1a'); for(let i=-6;i<w;i+=6) for(let j=0;j<7;j++){ const a=Math.max(2,i+j), b=Math.min(w-2,i+j+3); if(b>a) arcR(x,a,j,b-a,1,'#ffc800'); } arcR(x,0,1,2,5,'#9aa0aa'); arcR(x,w-2,1,2,5,'#9aa0aa'); arcR(x,2,0,w-4,1,'#fff2a0'); });
  S.b32=S.beam(32); S.b48=S.beam(48);
  S.cap={W:'#2fd8ff',M:'#ff4fa8',S:'#ff8a1f',C:'#3fd16b',L:'#d8d8e0'};
  S.bg=arcCan(ARCW,ARCH,x=>{ const gr=x.createLinearGradient(0,32,0,280); gr.addColorStop(0,'#0a0a24'); gr.addColorStop(1,'#241640'); x.fillStyle=gr; x.fillRect(8,32,208,256);
    let s=11; const rn=()=>((s=(s*16807)%2147483647)/2147483647); for(let i=0;i<40;i++) arcR(x,8+rn()*208|0,34+rn()*120|0,1,1,'#3a3a6a');
    for(let px=8;px<216;){ const w=8+rn()*16|0, h=20+rn()*60|0; arcR(x,px,280-h,Math.min(w,216-px),h,'#140f2a'); px+=w; }
    for(const X of [0,216]){ arcR(x,X,24,8,264,'#5a5e68'); arcR(x,X+1,24,1,264,'#8a8e98'); for(let y=30;y<288;y+=12) arcR(x,X+3,y,2,2,'#2a2c32'); }
    arcR(x,0,24,ARCW,8,'#5a5e68'); arcR(x,0,25,ARCW,1,'#8a8e98'); for(let i=4;i<ARCW;i+=12) arcR(x,i,28,2,2,'#2a2c32'); });
  return S; })();
const ARCCL=[["..aaa...bbb..","..aga...bgb..","..aaa...bbb..","..aga.c.bgb..","..aaa.c.bbb..","..aga.c.bgb..","..aaa.c.bbb..","..aga.c.bgb..","ddddddddddddd"],
  ["......S......","......C......","......g......",".....CgC.....","....ggggg....",".....CgC.....","......g......","......g......",".....aga.....",".....aga.....","....aagaa....","...aaagaaa...","..ddddddddd.."],
  [".............","......C......",".....C.......","fffffffffffff","fgggfgggfgggf","fgggfgggfgggf","fffffffffffff","eeeeeeeeeeeee","fffffffffffff",".S..S...S..S."],
  ["......f......",".....fff.....","..f..fff..f..","..ff.fff.ff..","...fffffff...",".fffffffffff.","..fffffffff..","...fffffff...","....fffff....","......C......","......C......"],
  ["..h.......h..",".hhh.....hhh.",".hkhhhhhhhkh.","..hhhhhhhhh..",".kkkhhhhhkkk.","kkekkhhhkkekk","kkkkhhhhhkkkk",".hhhheeehhhh.","..hhhhkhhhh..","...hhhhhhh...","....eeeee...."],
  ["aaaaa...bbbbb","aaaaa..bbbbbb","..a....bb..bb","..a....bb..bb","..a....bb..bb","..a..c.bbbbbb","..a..c..bbbbb",".............","SS.SSSSSSS.SS"]];
const ARCCK={a:['#ff4f7b',30],b:['#ffb000',40],c:['#3fd16b',20],d:['#2fb8ff',10],e:['#f4f4f4',50],f:['#e8202e',30],g:['#7fdcff',60],h:['#9a9aa8',20],k:['#3a3a48',20],C:['#b0b4bc',80],S:['#d4b04a',0]};
function arcCrush(au){
  const S=ARCCS, L=8, R=216, TOP=32, BY=48, PY=262, NC=13, NR=18, hyp2=(a,b)=>Math.sqrt(a*a+b*b);
  const g={score:0,hi:0,over:false,lvl:1,demo:false,tick:0,extra:false};
  let B, BC, left, pd, pw=32, balls, cap, eff={W:0,S:0,C:0}, lives, st, stT, hits, stuck, launchT;
  const life=()=>{ lives++; au.m('E6:1 G6:1 E7:1 C7:1 D7:1 G7:2',.06,'square',.08); }, add=n=>arcAdd(g,n,10000,life);
  function cell(r,c){ const x=BC.getContext('2d'), b=B[r*NC+c], px=L+c*16, py=BY+r*8; x.clearRect(px,py,16,8); if(!b) return; const col=b.k==='C'&&b.hp<2?'#7a7e88':ARCCK[b.k][0];
    arcR(x,px,py,15,7,col); arcR(x,px,py,15,1,'rgba(255,255,255,.55)'); arcR(x,px,py+6,15,1,'rgba(0,0,0,.35)'); if(b.k==='g'||b.k==='e') arcR(x,px+3,py+2,4,3,'rgba(255,255,220,.75)');
    if(b.k==='S'){ arcR(x,px+2,py+3,1,1,'#fff6c8'); arcR(x,px+12,py+3,1,1,'#fff6c8'); } if(b.k==='C'&&b.hp<2){ arcR(x,px+5,py+2,1,3,'#3a3e48'); arcR(x,px+6,py+4,3,1,'#3a3e48'); } }
  function level(){ const M=ARCCL[(g.lvl-1)%ARCCL.length]; B=new Array(NC*NR).fill(null); left=0; BC=arcCan(ARCW,ARCH);
    M.forEach((row,r)=>{ for(let c=0;c<NC;c++){ const k=row[c]; if(k!=='.'){ B[(r+1)*NC+c]={k,hp:k==='C'?2:k==='S'?-1:1}; if(k!=='S') left++; } } });
    for(let r=0;r<NR;r++) for(let c=0;c<NC;c++) cell(r,c); cap=null; eff={W:0,S:0,C:0}; serve(); }
  function serve(){ pd=112; balls=[{x:112,y:PY-3,vx:0,vy:0,off:0}]; stuck=balls[0]; launchT=180; hits=0; }
  const speed=()=>eff.S>0?1.9:Math.min(3.6,2.1+.08*(g.lvl-1)+hits*.02);
  function launch(b,ang){ const s=speed(); b.vx=Math.sin(ang)*s; b.vy=-Math.cos(ang)*s; au.t(660,.05,'square',.05); }
  function brick(px,py){ const c=Math.floor((px-L)/16), r=Math.floor((py-BY)/8); if(c<0||c>=NC||r<0||r>=NR) return null; const b=B[r*NC+c]; return b?{r,c,b}:null; }
  function smash(h){ const b=h.b; if(b.k==='S'){ au.t(1500,.05,'square',.04,1200); return; } b.hp--; hits++;
    if(b.hp<=0){ B[h.r*NC+h.c]=null; left--; add(ARCCK[b.k][1]); au.t(300+(18-h.r)*40,.06,'triangle',.07);
      if(!cap&&Math.random()<.13){ const K='WMSCWSL'[Math.random()*(g.lvl>1?7:6)|0]; cap={k:K,x:L+h.c*16+8,y:BY+h.r*8+4}; } }
    else au.t(200,.05,'square',.05,150); cell(h.r,h.c); }
  function move(b){ const n=Math.max(1,Math.ceil(hyp2(b.vx,b.vy)/2));
    for(let k=0;k<n;k++){ let nx=b.x+b.vx/n, ny=b.y+b.vy/n;
      if(nx<L+3){ nx=L+3; b.vx=Math.abs(b.vx); au.t(900,.02,'square',.025); } else if(nx>R-3){ nx=R-3; b.vx=-Math.abs(b.vx); au.t(900,.02,'square',.025); }
      if(ny<TOP+3){ ny=TOP+3; b.vy=Math.abs(b.vy); au.t(900,.02,'square',.025); }
      const hx=brick(nx+Math.sign(b.vx)*3,b.y); if(hx){ b.vx=-b.vx; smash(hx); nx=b.x; }
      const hy=brick(b.x,ny+Math.sign(b.vy)*3); if(hy){ b.vy=-b.vy; if(!hx||hy.b!==hx.b) smash(hy); ny=b.y; }
      if(!hx&&!hy){ const hd=brick(nx+Math.sign(b.vx)*3,ny+Math.sign(b.vy)*3); if(hd){ b.vx=-b.vx; b.vy=-b.vy; smash(hd); nx=b.x; ny=b.y; } }
      b.x=nx; b.y=ny;
      if(b.vy>0&&b.y+3>=PY&&b.y-3<=PY+5&&Math.abs(b.x-pd)<=pw/2+3){ const o=Math.max(-1,Math.min(1,(b.x-pd)/(pw/2))), a=o*1.05; b.y=PY-3;
        if(eff.C>0&&!stuck){ stuck=b; b.off=b.x-pd; b.vx=b.vy=0; launchT=180; au.t(300,.05,'square',.05); return; } const s2=speed(); b.vx=Math.sin(a)*s2; b.vy=-Math.cos(a)*s2; au.t(440,.04,'square',.06); } } }
  function play(I){ for(const k in eff) if(eff[k]>0) eff[k]--; pw=eff.W>0?48:32;
    const ax=I.ax||0, sp=3.2; if(Math.abs(ax)>.15) pd+=ax*4; else if(I.l) pd-=sp; else if(I.r) pd+=sp; pd=Math.max(L+pw/2,Math.min(R-pw/2,pd));
    if(stuck){ stuck.x=pd+(stuck.off||0); stuck.y=PY-3; if(I.ap||--launchT<=0){ const b=stuck; stuck=null; launch(b,(b.off||0)/(pw/2)*.6-.25); } }
    for(const b of balls) if(b!==stuck) move(b);
    balls=balls.filter(b=>b.y<ARCH+4); if(!balls.length){ st='lost'; stT=100; au.m('G4:1 E4:1 C4:1 G3:3',.08,'square',.08); return; }
    if(cap){ cap.y+=1.1; if(cap.y>=PY-3&&cap.y<=PY+6&&Math.abs(cap.x-pd)<pw/2+6){ const k=cap.k; cap=null; au.m('C6:1 E6:1 G6:1',.04,'square',.07); add(100);
        if(k==='W') eff.W=1200; else if(k==='S'){ eff.S=900; for(const b of balls){ const s=hyp2(b.vx,b.vy)||1; b.vx*=1.9/s; b.vy*=1.9/s; } } else if(k==='C') eff.C=1200; else if(k==='L') life();
        else if(k==='M'&&balls.length<6){ const nb=[]; for(const b of balls) if(b!==stuck) for(const a of [-.45,.45]){ const s=hyp2(b.vx,b.vy), an=Math.atan2(b.vx,-b.vy)+a; nb.push({x:b.x,y:b.y,vx:Math.sin(an)*s,vy:-Math.cos(an)*s,off:0}); } balls.push(...nb.slice(0,6-balls.length)); } }
      else if(cap.y>ARCH) cap=null; }
    if(left<=0){ st='clear'; stT=130; au.m('C5:1 E5:1 G5:1 C6:1 E6:1 G6:1 C7:3',.06,'square',.08); } }
  function ai(){ const I=Object.assign({},ARCI0); let tx=112, b=balls[0], by=-1; for(const q of balls) if(q.y>by&&q.vy>=0){ by=q.y; b=q; }
    if(b){ tx=b.x; if(b.vy>0){ let px=b.x+b.vx*(PY-b.y)/b.vy; for(let k=0;k<4;k++){ if(px<L) px=2*L-px; if(px>R) px=2*R-px; } tx=px+Math.sin(g.tick*.02)*8; } }
    if(cap&&cap.y>170&&(!b||b.vy<0||b.y<150)) tx=cap.x; if(tx<pd-3) I.l=true; else if(tx>pd+3) I.r=true; if(stuck&&g.tick%90===0) I.ap=true; return I; }
  g.start=demo=>{ g.demo=!!demo; g.score=0; g.over=false; g.lvl=1; g.tick=0; g.extra=false; lives=3; pw=32; level(); st='ready'; stT=g.demo?10:150; if(!g.demo) au.m('C4:1 C4:1 G4:2 -:1 C4:1 C4:1 A4:2 -:1 C5:1 B4:1 G4:1 E4:1 C4:3',.08,'square',.08); };
  g.step=I=>{ g.tick++; if(g.demo&&st==='play') I=ai();
    if(st==='ready'){ if(--stT<=0) st='play'; }
    else if(st==='play') play(I);
    else if(st==='lost'){ if(--stT<=0){ lives--; if(lives<=0||g.demo){ st='over'; stT=g.demo?30:170; } else { eff={W:0,S:0,C:0}; cap=null; serve(); st='ready'; stT=60; } } }
    else if(st==='clear'){ if(--stT<=0){ g.lvl++; level(); st='ready'; stT=90; } }
    else if(st==='over'){ if(--stT<=0) g.over=true; } };
  g.draw=x=>{ arcR(x,0,0,ARCW,ARCH,'#000'); x.drawImage(S.bg,0,0); x.drawImage(BC,0,0);
    if(cap){ const c=S.cap[cap.k], px=Math.round(cap.x-6), py=Math.round(cap.y-3); arcR(x,px+1,py,10,7,c); arcR(x,px,py+1,12,5,c); arcR(x,px+1,py,10,1,'rgba(255,255,255,.6)'); arcTxt(x,cap.k,px+4,py,'#101014'); }
    if(st!=='lost'||stT>70){ x.drawImage(pw>32?S.b48:S.b32,Math.round(pd-pw/2),PY); if(eff.C>0) arcR(x,Math.round(pd-3),PY-2,6,2,'#3fd16b'); }
    if(st!=='lost') for(const b of balls) x.drawImage(S.ball,Math.round(b.x-3),Math.round(b.y-3));
    arcHud(x,g,'#ffffff','#ffc800');
    for(let i=0;i<Math.min(lives-1,6);i++) x.drawImage(S.b32,12+i*20,277,16,5); arcTxt(x,'TOWER '+g.lvl,212,276,'#ffc800',1,'r');
    if(st==='ready'&&!g.demo){ arcR(x,68,197,88,13,'#000'); arcTxt(x,'TOWER '+g.lvl,112,200,'#ffc800',1,'c'); }
    if(st==='clear'){ arcR(x,52,197,120,13,'#000'); arcTxt(x,'DEMOLISHED!',112,200,'#3fd16b',1,'c'); }
    if(st==='over'&&!g.demo){ arcR(x,60,197,104,13,'#000'); arcTxt(x,'GAME  OVER',112,200,'#ff4040',1,'c'); } };
  return g; }
ARCG.crush={board:'arc-crush',nm:'CONDO CRUSHER',short:'Condo Crusher',tag:'THE SKYLINE HAS TO GO',col:['#ffc800','#2fb8ff','#ff4f7b'],side:'#2a2a33',trim:'#ffc800',make:arcCrush,
  help:'Slide the crane beam to bounce the wrecking ball. Clear every condo, catch the capsules.',
  title(x,t){ const S=ARCCS; x.drawImage(S.bg,0,0); arcR(x,0,0,ARCW,24,'#000');
    arcTxt(x,'CONDO',112,40,'#ffc800',3,'c'); arcTxt(x,'CRUSHER',112,66,'#2fb8ff',2,'c');
    const a=Math.sin(t*.04)*.9, px=112+Math.sin(a)*70, py=96+Math.cos(a)*70; for(let k=0;k<=12;k++) arcR(x,Math.round(112+(px-112)*k/12),Math.round(96+(py-96)*k/12),1,1,'#9aa0aa'); x.drawImage(S.ball,Math.round(px-3),Math.round(py-3));
    if(t>60){ const L=[['W','WIDER BEAM'],['M','MORE BALLS'],['S','SLOW BALL'],['C','CATCH'],['L','EXTRA LIFE']]; L.forEach(([k,s],i)=>{ if(t<60+i*20) return; const y=178+i*14; arcR(x,52,y,12,7,S.cap[k]); arcTxt(x,k,56,y,'#101014'); arcTxt(x,s,74,y,'#ffffff'); }); }
    x.drawImage(S.b32,96,256); arcTxt(x,'1984 HEAT SIX AMUSEMENTS',112,10,'#8a8aa0',1,'c'); },
  ico:()=>[ARCCS.ball,ARCCS.b32,ARCCS.ball]};
const ARCK=['maze','siege','dash','crush']; // the games, in the order the cabinets use them
