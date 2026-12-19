// Heat Six · Bay St. Direct: the 6ix Exchange in Firesox. Twenty-two parody companies from around the city (the airlines at Pearson,
// Burger Baron, the banks, LongShot, Hopper, the streetcars, Preston Gage's condos...). Prices drift all the time on their own, every
// sector has its moods, the news moves them, and so do things that happen in the game: heists, chases, a stolen airliner, the story.
// Prices are worked out from the clock (a smooth random walk you can ask about any moment), so nothing runs while the laptop is shut
// and a chart of last year costs no memory. You keep shares in your story save or your online character; old saves just start with none.

// ================= the companies =================
// s: ticker · n: name · sec: sector · p: middle price · v: how wild it is · c: brand colour · d: about
const FZCO=[
  {s:'MAPL',n:'Maple Air',sec:'air',p:41,v:1.1,c:'#c8102e',sh:340,d:'The country\'s biggest airline, flying out of Pearson\'s Terminal 1 with a smile and a $35 bag fee. Recently voted "most flights" by the people who count flights.',
    g:'Maple Air adds a nonstop to Thunder Bay. Analysts call it "brave"',b:'Maple Air loses 4,000 bags in one afternoon, finds 3,000'},
  {s:'NSTR',n:'Northern Star Airways',sec:'air',p:27,v:1.2,c:'#173f8a',sh:180,d:'The other airline. Blue planes, free coffee on flights under 45 minutes and a rewards program nobody has ever fully understood.',
    g:'Northern Star\'s on-time rate hits 71%. Staff "can\'t believe it either"',b:'Northern Star grounds three jets over a "very loud noise"'},
  {s:'SIXJ',n:'6ix Jet',sec:'air',p:9.4,v:1.6,c:'#f2b134',sh:95,d:'Budget flights to anywhere with a runway. Seats recline in spirit only. Water is $6 and comes in a thimble.',
    g:'6ix Jet sells 90,000 $19 seats to Sudbury in an hour',b:'6ix Jet passenger charged $40 for "looking at the window"'},
  {s:'BRGB',n:'Burger Baron Holdings',sec:'food',p:63,v:.9,c:'#d9481c',sh:260,d:'Flame-grilled burgers since 1971. The drive-thru is "coming soon". The Baron Burger is still mostly the same burger.',
    g:'Burger Baron\'s maple-glazed patty sells out in every store',b:'Burger Baron recalls the "Gardiner Stack" after jaws get stuck'},
  {s:'DDDN',n:'Double-Double Donuts',sec:'food',p:88,v:.6,c:'#8b1e1e',sh:520,d:'Coffee, donuts and a big part of the national identity. As steady as a Tuesday, with two cream and two sugar.',
    g:'Double-Double sells a billion maple dips. Nobody is surprised',b:'Double-Double changes the lid. The country is not okay'},
  {s:'PZZZ',n:'Pizza Pizzazz',sec:'food',p:22,v:1.0,c:'#d32f2f',sh:110,d:'Call 967-1111... ish. The "ish" is load-bearing. Slices, whole pies and the dipping sauce people drink when nobody is looking.',
    g:'Pizza Pizzazz dipping sauce now sold by the litre',b:'Pizza Pizzazz phone line rings a laundromat for six hours'},
  {s:'GDMP',n:'Golden Dumpling Group',sec:'food',p:34,v:.8,c:'#c99a1b',sh:90,d:'Hand-folded since 1988, now in fourteen food courts and one very confusing frozen aisle.',
    g:'Golden Dumpling\'s frozen line goes national',b:'Golden Dumpling\'s new robot folds 400 dumplings a minute, all of them wrong'},
  {s:'BUC',n:'Bank of Upper Canada',sec:'bank',p:112,v:.5,c:'#1f3a6b',sh:900,d:'Founded in 1822 and still on Bay Street. Has not changed its carpet since. The vault is very, very good. Probably.',
    g:'Bank of Upper Canada posts a record quarter, buys new carpet',b:'Bank of Upper Canada ATM network down for "a quick reboot" since Friday'},
  {s:'FLCE',n:'FleeceBank Financial',sec:'bank',p:58,v:.7,c:'#127a57',sh:410,d:'"We\'ve got you covered." Chequing, savings, and online banking that will be ready any day now.',
    g:'FleeceBank\'s online banking launch "imminent," says FleeceBank',b:'FleeceBank charges customers a fee for reading about its fees'},
  {s:'LSHT',n:'LongShot Gaming',sec:'tech',p:74,v:1.5,c:'#7bc61b',sh:150,d:'The 6ix\'s favourite sports betting app. Founded by Thurston Vale. The odds are good, they say, and they would know.',
    g:'LongShot signs a five-year deal as "official odds partner" of everything',b:'Regulators "have questions" about LongShot\'s Jaybirds markets'},
  {s:'HOPR',n:'Hopper Technologies',sec:'tech',p:31,v:1.4,c:'#14b8a6',sh:220,d:'Rideshare, reimagined. Drivers rate riders, riders rate drivers, and the algorithm quietly rates everybody.',
    g:'Hopper ride volume up 30%. The algorithm is "pleased"',b:'Hopper\'s algorithm deactivates 400 drivers for "vibes"'},
  {s:'RAKN',n:'Rakoon Inc.',sec:'tech',p:19,v:1.8,c:'#3d3f4a',sh:130,d:'Short clips, long scrolls. Forty million raccoon videos and counting. The app that ate Toronto\'s lunch break.',
    g:'Rakoon hits 9 million daily users. Most of them are watching a goose',b:'Rakoon outage: the city briefly talks to each other again'},
  {s:'RRKT',n:'Red Rocket Rail',sec:'move',p:16,v:.7,c:'#d7262e',sh:300,d:'Runs the streetcar fleet and the express bus to the airport. Delays are posted on the platform, eventually.',
    g:'Red Rocket Rail: 504 streetcar arrives "roughly when it said"',b:'Red Rocket Rail streetcar stuck behind one parked car for 50 minutes'},
  {s:'DOMW',n:'Dominion Motor Works',sec:'move',p:47,v:1.0,c:'#4a4f57',sh:240,d:'Builds the Maple Sedan, the Muskoka Cottager and the Borealis V12. Every single one of them hates potholes.',
    g:'Dominion\'s Borealis V12 sells out for the year in 12 minutes',b:'Dominion recalls 80,000 Maple Sedans over a cup holder "incident"'},
  {s:'LOON',n:'Loon Aerospace',sec:'move',p:66,v:1.1,c:'#2f7ea8',sh:170,d:'Helicopters, the Island Hopper prop plane and the Goose Sky-6 business jet. Built in Downsview, tested over the lake.',
    g:'Loon Aerospace wins an order for 30 Loon 400 helicopters',b:'Loon Aerospace test pilot lands on the wrong island. Again'},
  {s:'GAGE',n:'Gage Developments',sec:'prop',p:38,v:1.3,c:'#8a6a4a',sh:200,d:'Preston Gage\'s condo empire. Flagship: Relief Line Residences, steps from a subway station that is opening soon.',
    g:'Gage sells out a 70-storey tower before drawing it',b:'Gage Developments\' newest condo is "technically a hallway"'},
  {s:'CP6',n:'CP6 Media',sec:'media',p:24,v:.9,c:'#e0a800',sh:160,d:'CP6 News, the Six Talk radio network and a cooking channel that is mostly maple syrup.',
    g:'CP6 News ratings jump after a week of very good stories',b:'CP6 weather presenter predicts "weather". Viewers furious'},
  {s:'SKYL',n:'SkyLid Entertainment',sec:'media',p:52,v:1.0,c:'#1d5bbf',sh:190,d:'Owns the SkyLid Centre, its famous roof and the Jaybirds. The roof opens on nice days. Most nice days.',
    g:'Jaybirds sell out the SkyLid Centre for the whole homestand',b:'SkyLid roof stuck half open. Rain falls on exactly one section'},
  {s:'IRON',n:'Iron Six Fitness',sec:'shop',p:29,v:.9,c:'#ff5a1f',sh:85,d:'Twenty-four-hour gyms on King West, Downtown, Koreatown and the East End. Cancel your membership by fax.',
    g:'Iron Six signs up 20,000 members in January. As usual',b:'Iron Six members discover the treadmills "were never plugged in"'},
  {s:'MIKE',n:'Mike\'s Milk & Daily 6ix',sec:'shop',p:18,v:.6,c:'#2b7cff',sh:140,d:'Two convenience chains, one parent company and not a single working ATM between them. Open 24 hours.',
    g:'Mike\'s Milk ketchup chips outsell the next ten flavours combined',b:'Mike\'s Milk runs out of milk. "Honestly, that\'s on us"'},
  {s:'VLTL',n:'Vaultline Security',sec:'shop',p:71,v:.8,c:'#3a3f47',sh:120,d:'Armoured trucks, alarms and guards. Their old slogan was "Try us." They have retired it.',
    g:'Vaultline wins the city\'s armoured truck contract',b:'Vaultline guard locks himself in the truck. Truck is fine'},
  {s:'MLDI',n:'Maple Leaf Diamonds',sec:'shop',p:140,v:.9,c:'#5a7fa8',sh:40,d:'Yorkville\'s finest jeweller. By appointment, or not.',
    g:'Maple Leaf Diamonds sells the "Lake Ontario", a very blue stone',b:'Maple Leaf Diamonds\' window display turns out to be glass'}];
const FZCI={}; FZCO.forEach((c,i)=>{ FZCI[c.s]=i; c.i=i; });
const FZSEC={air:['Airlines','#c8102e'],food:['Food & drink','#d9481c'],bank:['Banks','#127a57'],tech:['Tech','#7c4dff'],move:['Transport','#2f7ea8'],prop:['Real estate','#8a6a4a'],media:['Media & sports','#e0a800'],shop:['Retail & services','#2b7cff']};
const FZFEE=9.99, FZDAY=()=>CLOCK.len||600; // one game day, in seconds of the market's clock

// ================= the price at any moment =================
// a smooth random value for a seed and a position (between -1 and 1), the same every time
function fzH01(sd,i){ let h=Math.imul(sd^0x9e3779b9,0x85ebca6b)^Math.imul(i|0,0xc2b2ae35); h^=h>>>16; h=Math.imul(h,0x7feb352d); h^=h>>>15; h=Math.imul(h,0x846ca68b); h^=h>>>16; return (h>>>0)/4294967296; }
function fzVN(sd,x){ const i=Math.floor(x), f=x-i, u=f*f*(3-2*f), a=fzH01(sd,i), b=fzH01(sd,i+1); return (a+(b-a)*u)*2-1; }
const FZOCT=[[9,.003],[45,.008],[220,.02],[1100,.045],[5500,.085],[27000,.14]], FZSOCT=[[220,.006],[1100,.016],[5500,.035],[27000,.06]], FZMOCT=[[1100,.008],[5500,.02],[27000,.045]];
const FZSECI=Object.keys(FZSEC);
// the news that just happens: every 500 s one company has a good or bad day (worked out from the clock, like everything else)
const FZNP=500, FZND=1500, FZNC=new Map();
function fzNewsAt(n){ let o=FZNC.get(n); if(o) return o; const r=fzRnd('mk'+n), j=Math.floor(r()*FZCO.length)%FZCO.length, good=r()<.53, m=(.025+.065*r())*(good?1:-1), t0=n*FZNP+r()*FZNP*.9, k=Math.floor(r()*1e6);
  o={j,good,m,t0,k}; if(FZNC.size>3000) FZNC.clear(); FZNC.set(n,o); return o; }
function fzLP(j,t){ const C=FZCO[j], sd=fzHash(C.s), ss=fzHash(C.sec)+7; let l=Math.log(C.p);
  for(let k=0;k<6;k++) l+=C.v*FZOCT[k][1]*fzVN(sd+k*131,t/FZOCT[k][0]);
  for(let k=0;k<4;k++) l+=FZSOCT[k][1]*fzVN(ss+k*313,t/FZSOCT[k][0]);
  for(let k=0;k<3;k++) l+=FZMOCT[k][1]*fzVN(977+k*53,t/FZMOCT[k][0]);
  for(let n=Math.floor((t-FZND*4)/FZNP);n<=Math.floor(t/FZNP);n++){ const N=fzNewsAt(n); if(N.j===j&&t>=N.t0) l+=N.m*Math.exp(-(t-N.t0)/FZND); }
  for(const s of fzD().sh){ if(s[0]!==j||t<s[1]) continue; const a=t-s[1], ramp=Math.min(1,a/20); l+=s[2]/1000*ramp*Math.exp(-a/s[3]); }
  return l; }
const fzPx=(j,t)=>{ if(t===undefined) t=fzMT(); return Math.max(.05,Math.round(Math.exp(fzLP(j,t))*100)/100); };
// the 6IX Composite: the whole exchange, weighted by size
function fzIdx(t){ let s=0, w=0; for(const C of FZCO){ s+=Math.exp(fzLP(C.i,t))/C.p*C.sh; w+=C.sh; } return Math.round(s/w*21000)/100; }
const fzChg=(j,t)=>{ if(t===undefined) t=fzMT(); const a=fzPx(j,t-FZDAY()), b=fzPx(j,t); return (b/a-1)*100; };
function fzMovers(n){ const t=fzMT(); return FZCO.map(C=>({s:C.s,p:fzPx(C.i,t),c:fzChg(C.i,t)})).sort((a,b)=>Math.abs(b.c)-Math.abs(a.c)).slice(0,n); }

// ================= things that happen move the market =================
// a shock: [company, when, size (thousandths, as a log change), how long it lasts (s), why]
const FZEVT={
  chase:['Police chase across downtown glues the city to CP6 News','CP6\'s live chase coverage was its most watched hour this year. "We had a helicopter. Two, actually," said the news desk.'],
  liner:['Maple Air jet taken for an "unscheduled flight" from Pearson','A Maple Air narrow-body left the ground at Pearson without a crew, a flight plan or permission. The airline says the jet was "borrowed".'],
  crash:['Aircraft goes down in the city; Loon Aerospace "reviewing"','An aircraft came down inside city limits. Loon Aerospace says it is reviewing everything, especially the pilot.'],
  rob:['Corner-store hold-ups weigh on Mike\'s Milk','Another till emptied at gunpoint. The parent company says ketchup chip sales "remain strong despite everything".'],
  sweep:['Store robbery spree rattles convenience chains','A crew emptied corner store tills across downtown in one night. Mike\'s Milk is installing "a second, bigger bell".'],
  truck:['Vaultline truck emptied on a city street','Thieves stopped a Vaultline armoured truck and walked away with the bags. Vaultline says its new slogan will not be "Try us."'],
  jewel:['Smash-and-grab at Maple Leaf Diamonds','The Yorkville jeweller lost most of its front cases in under a minute. "By appointment" now means something else.'],
  bank:['Bay Street vault cleaned out; Bank of Upper Canada shares slide','The 1822 vault turns out to have been very good, until it wasn\'t. The carpet, the bank stresses, is fine.'],
  game:['SkyLid box office robbed on game night','The night\'s take left the SkyLid Centre by boat. The Jaybirds won, which nobody is talking about.'],
  rocket:['Streetcar robbed on King. Red Rocket Rail says it "did not exist"','Riders reported a streetcar being robbed. Red Rocket Rail says it has no record of the vehicle, the route or the robbery.'],
  relief:['Relief Line Residences: station "full", buyers furious','The subway station under Relief Line Residences was robbed before it opened. Gage Developments\' buyers want to know what else was in it.'],
  seventh:['LongShot founder Thurston Vale named in game-fixing story','A CP6 News investigation ties six seasons of Jaybirds games to LongShot accounts. LongShot says the odds of that are "very long".'],
  lowwater:['LongShot ledger "lost at sea", says LongShot','A boat carrying LongShot records never made it to the Port Lands. The company says it keeps everything in the cloud now. "A big one."'],
  stars:['Hopper driver ratings "stabilise" after a chaotic week','Hopper says it has reinstated a number of drivers. "Mostly the ones who drove like they were being chased," a spokesperson said.'],
  shift:['Hopper night shift busier than ever','Hopper says late-night rides are up, and so is the share of riders who "turned out to be normal".'],
  air:['CP6 News goes black in the middle of the six o\'clock news','CP6 cut to black mid-sentence during its evening broadcast. The network says it was a "technical fault". Nobody believes it.'],
  serve:['CP6 exclusive: staff sergeant on tape','A senior officer was recorded saying out loud what a lot of people suspected. CP6 says the tape "speaks for itself, very clearly".'],
  soon:['Gage: Relief Line station "opening soon", again','Gage Developments says the station under its towers will open soon. It has said this since 2017. Buyers are thrilled, again.'],
  loose:['Vaultline loses a whole truck\'s worth of bags in broad daylight','The thieves stayed long enough to empty the truck completely. Vaultline says it is "rethinking the whole truck idea".'],
  fare:['Gage Developments in freefall as the Relief Line story breaks wide open','The money behind the city\'s most famous unfinished station has a name. Gage Developments has stopped answering the phone.'],
  viral:['Rakoon clip of a local driver goes viral','A clip posted to Rakoon by a Toronto rideshare driver is everywhere this afternoon. Rakoon says this is "what the app is for".']};
function fzShock(sym,pct,dur,key){ const j=FZCI[sym]; if(j===undefined) return; const D=fzD(), t=fzMT(); D.sh.push([j,Math.round(t),Math.round(Math.log(1+pct/100)*1000),dur||3000,key||'']); while(D.sh.length>24) D.sh.shift(); }
const FZSTORYM={stars:[['HOPR',4,2500]],seventh:[['LSHT',-24,9000]],lowwater:[['LSHT',-6,3000]],rocket:[['RRKT',-9,4000]],relief:[['GAGE',-28,9000],['RRKT',5,3000]],air:[['CP6',-12,4000]],
  serve:[['CP6',11,4000]],soon:[['GAGE',9,3000]],loose:[['VLTL',-8,3500]],shift:[['HOPR',3,2000]],fare:[['GAGE',-15,8000]]};
const FZHEIST={sweep:[['MIKE',-4,2500]],truck:[['VLTL',-7,3000]],jewel:[['MLDI',-9,3500]],bank:[['BUC',-8,3500]],game:[['SKYL',-7,3000]],rocket:[['RRKT',-8,3500]],relief:[['GAGE',-20,6000]]};
const fzShocks=(L,key)=>{ for(const [s,p,d] of L) fzShock(s,p,d,key); };
// story missions you finish (checked every couple of seconds; a loaded save doesn't count as news)
const FZW={known:null,chaseT:0,lastChase:-1e9,lastLiner:-1e9,lastCrash:-1e9,t:0};
function fzStoryDone(){ const o={}; if(!STORY.bs) return o; if(stDone('seventh')) o.seventh=1; if(STORY.done>=2) o.lowwater=1; for(const id in STORY.ids) if(STORY.ids[id]) o[id]=1; return o; }
mod({ update(dt){ FZW.t+=dt; if(FZW.t<2) return; const d=FZW.t; FZW.t=0; const t=fzMT();
  if(!ONL.on){ const now=fzStoryDone(); if(!FZW.known||FZW.g!==fzGen()){ FZW.known=now; FZW.g=fzGen(); } else for(const id in now) if(!FZW.known[id]){ FZW.known[id]=1; if(FZSTORYM[id]) fzShocks(FZSTORYM[id],id); } }
  else FZW.known=null;
  // a long chase with three stars or more is great television
  if(WA.stars>=3){ FZW.chaseT+=d; if(FZW.chaseT>20&&t-FZW.lastChase>900){ FZW.lastChase=t; fzShock('CP6',4,2500,'chase'); } } else FZW.chaseT=0;
  const v=P.car; if(v&&v.type==='liner'&&v.air&&!v.fzOwn&&t-FZW.lastLiner>1500){ FZW.lastLiner=t; fzShock('MAPL',-7,3500,'liner'); }
  if(v&&v.s.air&&v.wrecked&&t-FZW.lastCrash>1200){ FZW.lastCrash=t; fzShock('LOON',-4,3000,'crash'); }
 } });
{ const r0=startRob; startRob=function(S){ const r=r0.apply(this,arguments); try{ if(Math.random()<.5) fzShock('MIKE',-1.5,1500,'rob'); }catch(e){} return r; }; }
{ const w0=hjWin; hjWin=function(J){ const r=w0.apply(this,arguments); try{ const id=J&&J.H&&J.H.id; if(FZHEIST[id]) fzShocks(FZHEIST[id],id==='rocket'||id==='relief'?id:id); }catch(e){} return r; }; }

// ================= your portfolio =================
function fzPos(s){ const p=fzD().pf[s]; return p&&p[0]>0?{q:p[0],c:p[1]}:null; }
function fzPfValue(){ const t=fzMT(), pf=fzD().pf; let v=0, c=0, n=0; for(const s in pf){ const j=FZCI[s], p=pf[s]; if(j===undefined||!(p[0]>0)) continue; v+=p[0]*fzPx(j,t); c+=p[1]; n++; } return {v,c,d:v-c,n}; }
function fzTrade(s,q){ const j=FZCI[s], D=fzD(); if(j===undefined||!q) return false; const px=fzPx(j), pf=D.pf;
  if(q>0){ const cost=Math.ceil(q*px+FZFEE-1e-6); if(P.cash<cost){ fzMsg(`You need ${fzM(cost)} for that. You have ${fzM(P.cash)}.`); return false; } if(!fzSpend(cost)) return false;
    const o=pf[s]||[0,0]; o[0]+=q; o[1]=Math.round((o[1]+cost)*100)/100; pf[s]=o; }
  else { const o=pf[s]; if(!o||o[0]<-q){ fzMsg('You don\'t have that many shares.'); return false; } const n=-q, avg=o[1]/o[0], got=Math.floor(n*px-FZFEE+1e-6); if(got<=0){ fzMsg('That sale wouldn\'t cover the $9.99 fee.'); return false; }
    o[1]=Math.round((o[1]-avg*n)*100)/100; o[0]-=n; if(o[0]<=0) delete pf[s]; fzEarn(got,got-avg*n); }
  D.tr.unshift([j,q,px,Math.round(fzMT())]); if(D.tr.length>20) D.tr.length=20; uiSnd('cash'); fzSave();
  toast(`${q>0?'Bought':'Sold'} ${Math.abs(q).toLocaleString('en-CA')} ${s} at ${fzM(px)}`,'green'); return true; }

// ================= drawing the charts =================
const FZRNG={'1D':[1,120],'1W':[7,140],'1M':[30,150],'1Y':[365,183]};
function fzSeries(j,rng){ const R=FZRNG[rng]||FZRNG['1D'], span=R[0]*FZDAY(), n=R[1], t1=fzMT(), out=new Array(n+1); for(let i=0;i<=n;i++){ const t=t1-span+span*i/n; out[i]=j<0?fzIdx(t):fzPx(j,t); } return out; }
// a line chart on a canvas: the line, a soft fill, the day's open as a dotted line, prices up the side, and a marker you can hover
function fzChart(cv,j,rng,o){ o=o||{}; const dpr=Math.min(2,window.devicePixelRatio||1), W=Math.max(50,cv.clientWidth||cv.width), H=Math.max(40,cv.clientHeight||cv.height);
  if(cv.width!==Math.round(W*dpr)){ cv.width=Math.round(W*dpr); cv.height=Math.round(H*dpr); } const x=cv.getContext('2d'); x.setTransform(dpr,0,0,dpr,0,0); x.clearRect(0,0,W,H);
  const S=cv._s=fzSeries(j,rng), n=S.length-1; let lo=Math.min(...S), hi=Math.max(...S); const pad=(hi-lo)*.12||hi*.01; lo-=pad; hi+=pad;
  const L=o.mini?0:8, R=o.mini?0:58, T=o.mini?2:12, B=o.mini?2:22, X=i=>L+(W-L-R)*i/n, Y=v=>T+(H-T-B)*(1-(v-lo)/(hi-lo)), up=S[n]>=S[0], col=o.col||(up?'#0a9d58':'#d63a3a');
  if(!o.mini){ x.font='600 11px Archivo,sans-serif'; x.fillStyle='#8a8f99'; x.strokeStyle='#eef0f3'; x.lineWidth=1; x.textAlign='left';
    for(let k=0;k<=4;k++){ const v=lo+(hi-lo)*k/4, y=Y(v); x.beginPath(); x.moveTo(L,y+.5); x.lineTo(W-R,y+.5); x.stroke(); x.fillText(v>=1000?v.toFixed(0):v.toFixed(2),W-R+8,y+4); }
    x.textAlign='center'; const lab={'1D':['1 day ago','12 h','Now'],'1W':['7 days ago','4 days','Now'],'1M':['30 days ago','15 days','Now'],'1Y':['A year ago','6 months','Now']}[rng]||['','','Now']; x.fillText(lab[0],L+30,H-6); x.fillText(lab[1],(L+W-R)/2,H-6); x.fillText(lab[2],W-R-14,H-6);
    x.setLineDash([3,4]); x.strokeStyle='#aab0ba'; x.beginPath(); x.moveTo(L,Y(S[0])+.5); x.lineTo(W-R,Y(S[0])+.5); x.stroke(); x.setLineDash([]); }
  const g=x.createLinearGradient(0,T,0,H-B); g.addColorStop(0,up?'rgba(10,157,88,.22)':'rgba(214,58,58,.2)'); g.addColorStop(1,'rgba(255,255,255,0)');
  x.beginPath(); x.moveTo(X(0),Y(S[0])); for(let i=1;i<=n;i++) x.lineTo(X(i),Y(S[i])); x.lineTo(X(n),H-B); x.lineTo(X(0),H-B); x.closePath(); x.fillStyle=g; x.fill();
  x.beginPath(); x.moveTo(X(0),Y(S[0])); for(let i=1;i<=n;i++) x.lineTo(X(i),Y(S[i])); x.strokeStyle=col; x.lineWidth=o.mini?1.6:2.2; x.lineJoin='round'; x.stroke();
  if(!o.mini){ x.beginPath(); x.arc(X(n),Y(S[n]),4,0,TAU); x.fillStyle=col; x.fill(); x.beginPath(); x.arc(X(n),Y(S[n]),8,0,TAU); x.fillStyle=up?'rgba(10,157,88,.2)':'rgba(214,58,58,.2)'; x.fill();
    const h=cv._hx; if(h!==undefined&&h>=0){ const i=Math.round(clamp((h-L)/(W-L-R),0,1)*n), v=S[i]; x.strokeStyle='#5a5f69'; x.lineWidth=1; x.beginPath(); x.moveTo(X(i)+.5,T); x.lineTo(X(i)+.5,H-B); x.stroke();
      x.beginPath(); x.arc(X(i),Y(v),4.5,0,TAU); x.fillStyle='#fff'; x.fill(); x.lineWidth=2.2; x.strokeStyle=col; x.stroke();
      const t=(v>=1000?v.toFixed(0):fzM(v)), tw=x.measureText(t).width+14, bx=clamp(X(i)-tw/2,L,W-R-tw); x.fillStyle='#16171c'; x.beginPath(); x.roundRect?x.roundRect(bx,T,tw,20,5):x.rect(bx,T,tw,20); x.fill(); x.fillStyle='#fff'; x.textAlign='center'; x.fillText(t,bx+tw/2,T+14); } }
  cv._L=L; cv._R=R; }
function fzChartHover(cv,j,rng){ cv.addEventListener('mousemove',e=>{ const r=cv.getBoundingClientRect(); cv._hx=e.clientX-r.left; fzChart(cv,j,cv._rng||rng); }); cv.addEventListener('mouseleave',()=>{ cv._hx=-1; fzChart(cv,j,cv._rng||rng); }); }
// a small sparkline as an SVG (for tables)
function fzSpark(j){ const S=fzSeries(j,'1D').filter((_,i)=>i%5===0), lo=Math.min(...S), hi=Math.max(...S)||1, n=S.length-1, up=S[n]>=S[0];
  return `<svg class="bs-spark" viewBox="0 0 100 30" preserveAspectRatio="none"><polyline fill="none" stroke="${up?'#0a9d58':'#d63a3a'}" stroke-width="1.8" vector-effect="non-scaling-stroke" points="${S.map((v,i)=>(i/n*100).toFixed(1)+','+(28-(v-lo)/((hi-lo)||1)*26).toFixed(1)).join(' ')}"/></svg>`; }

// ================= the news on Bay St. =================
// the latest things that moved a company: what just happened (most recent first), with the change it made
function fzMkNews(j,n){ const t=fzMT(), L=[];
  for(const s of fzD().sh){ if(j!==undefined&&s[0]!==j) continue; if(s[1]>t) continue; const E=FZEVT[s[4]]; if(!E) continue; L.push({j:s[0],t:s[1],h:E[0],b:E[1],m:s[2]/10}); }
  for(let k=Math.floor(t/FZNP);L.length<(n||12)+8&&k>Math.floor(t/FZNP)-400;k--){ const N=fzNewsAt(k); if(N.t0>t||(j!==undefined&&N.j!==j)) continue; const C=FZCO[N.j], r=fzRnd('h'+k);
    const gen=N.good?['{n} beats expectations; shares climb','{n} raises its forecast for the year','Analysts upgrade {n} to "honestly, fine"','{n} announces a buyback, celebrates with a cake','{n} CEO says the quiet part out loud, and it\'s good news']:['{n} misses expectations; shares slip','{n} warns on profits. Again','Analysts downgrade {n} to "we\'ll see"','{n} CFO spotted leaving by the back door','{n} cuts its forecast, blames "the weather, broadly"'];
    const h=r()<.55?(N.good?C.g:C.b):fzPick(r,gen).replace('{n}',C.n); L.push({j:N.j,t:N.t0,h,b:'',m:N.m*100}); }
  return L.sort((a,b)=>b.t-a.t).slice(0,n||12); }

// ================= the site =================
const BSLOGO='<svg viewBox="0 0 40 40" class="bs-mark"><rect width="40" height="40" rx="9" fill="#0a9d58"/><path d="M8 28l8-9 6 5 10-12" fill="none" stroke="#fff" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/><path d="M26 12h6v6" fill="none" stroke="#fff" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const FZQ={q:{},rng:{}}; // how many shares you're about to trade, per company · the chart range you picked
const fzPct=c=>`<em class="${c>=0?'up':'dn'}">${c>=0?'+':''}${c.toFixed(2)}%</em>`;
function bsHead(on){ const pv=fzPfValue(), nav=[['bayst.6ix','Markets','m'],['bayst.6ix/pf','Portfolio','p'],['bayst.6ix/news','News','n'],['bayst.6ix/learn','Learn','l']];
  return `<header class="bs-top"><div class="bs-in">${fzA('bayst.6ix',BSLOGO+'<b>Bay St.</b><i>Direct</i>','bs-logo')}<nav>${nav.map(N=>fzA(N[0],N[1],N[2]===on?'on':'')).join('')}</nav>
    <div class="bs-acct"><small>Buying power</small><b data-cash>${fzM(P.cash)}</b></div><div class="bs-acct"><small>Portfolio</small><b data-pfv>${fzM(pv.v)}</b></div></div></header>
    <div class="bs-tape"><div class="bs-tapei">${FZCO.concat(FZCO).map(C=>`<span><b>${C.s}</b> <i data-px="${C.s}">${fzM(fzPx(C.i))}</i> <u data-pc="${C.s}">${fzPct(fzChg(C.i))}</u></span>`).join('')}</div></div>`; }
function bsTick(root){ const t=fzMT(); const pc={}; for(const el of root.querySelectorAll('[data-px]')){ const j=FZCI[el.dataset.px]; if(j!==undefined) el.textContent=fzM(fzPx(j,t)); }
  for(const el of root.querySelectorAll('[data-pc]')){ const s=el.dataset.pc, j=FZCI[s]; if(j===undefined) continue; const c=pc[s]!==undefined?pc[s]:(pc[s]=fzChg(j,t)); el.innerHTML=fzPct(c); }
  const cs=root.querySelector('[data-cash]'); if(cs) cs.textContent=fzM(P.cash); const pv=fzPfValue(); for(const el of root.querySelectorAll('[data-pfv]')) el.textContent=fzM(pv.v);
  const ix=root.querySelector('[data-idx]'); if(ix){ const v=fzIdx(t), c=(v/fzIdx(t-FZDAY())-1)*100; ix.textContent=v.toLocaleString('en-CA',{minimumFractionDigits:2,maximumFractionDigits:2}); const ic=root.querySelector('[data-idxc]'); if(ic) ic.innerHTML=fzPct(c); }
  for(const el of root.querySelectorAll('[data-pos]')){ const s=el.dataset.pos, j=FZCI[s], p=fzPos(s); if(!p||j===undefined) continue; const v=p.q*fzPx(j,t), d=v-p.c; el.innerHTML=`${fzM(v)} <em class="${d>=0?'up':'dn'}">${d>=0?'+':''}${fzM(d)}</em>`; }
  for(const cv of root.querySelectorAll('canvas[data-ch]')) if(!(cv._hx>=0)) fzChart(cv,+cv.dataset.ch,cv._rng||'1D'); }
function bsChartAfter(root){ for(const cv of root.querySelectorAll('canvas[data-ch]')){ const j=+cv.dataset.ch; cv._rng=FZQ.rng[j]||'1D'; fzChart(cv,j,cv._rng); fzChartHover(cv,j,cv._rng); } }
function bsMarkets(q){ const t=fzMT(), sec=q.s&&FZSEC[q.s]?q.s:'', L=FZCO.filter(C=>!sec||C.sec===sec), mv=FZCO.map(C=>({C,c:fzChg(C.i,t)})).sort((a,b)=>b.c-a.c), iv=fzIdx(t), ic=(iv/fzIdx(t-FZDAY())-1)*100;
  const mood=ic>1.2?'Moose market: everything up':ic>.2?'Cautiously optimistic, like hockey fans':ic>-.2?'Flat as Lake Ontario in August':ic>-1.2?'A bit of a slump':'Bear market. Hide the canoe.';
  const rows=L.map(C=>{ const p=fzPos(C.s); return `<tr>${'<td>'+fzA('bayst.6ix/q/'+C.s,`<i class="bs-co" style="background:${C.c}">${C.s.slice(0,2)}</i><span><b>${C.s}</b><small>${fzE(C.n)}</small></span>`,'bs-rowa',C.n)+'</td>'}<td class="r" data-px="${C.s}">${fzM(fzPx(C.i,t))}</td><td class="r" data-pc="${C.s}">${fzPct(fzChg(C.i,t))}</td><td class="sp">${fzSpark(C.i)}</td><td class="r dim">${p?p.q.toLocaleString('en-CA')+' sh':''}</td></tr>`; }).join('');
  return {t:'Markets · Bay St. Direct',cls:'bs',every:0,h:bsHead('m')+`<div class="bs-main"><div class="bs-grid2"><section class="bs-card"><div class="bs-ixh"><div><small>6IX COMPOSITE</small><b data-idx>${iv.toLocaleString('en-CA',{minimumFractionDigits:2})}</b> <span data-idxc>${fzPct(ic)}</span></div><p class="bs-mood">${mood}</p></div><canvas class="bs-ch" data-ch="-1"></canvas></section>
      <section class="bs-card"><h3>Biggest movers today</h3>${mv.slice(0,3).concat(mv.slice(-3).reverse()).map(m=>fzA('bayst.6ix/q/'+m.C.s,`<i class="bs-co" style="background:${m.C.c}">${m.C.s.slice(0,2)}</i><b>${m.C.s}</b><span data-px="${m.C.s}">${fzM(fzPx(m.C.i,t))}</span><span data-pc="${m.C.s}">${fzPct(m.c)}</span>`,'bs-mv')).join('')}</section></div>
    <section class="bs-card"><div class="bs-secs">${fzA('bayst.6ix','All',!sec?'on':'')}${Object.keys(FZSEC).map(k=>fzA('bayst.6ix?s='+k,FZSEC[k][0],sec===k?'on':'')).join('')}</div>
      <table class="bs-tab"><thead><tr><th>Company</th><th class="r">Price</th><th class="r">Today</th><th>1 day</th><th class="r">You own</th></tr></thead><tbody>${rows}</tbody></table></section>
    <section class="bs-card"><h3>Market news ${fzA('bayst.6ix/news','More news ›','bs-more')}</h3>${fzMkNews(undefined,5).map(bsNewsRow).join('')}</section>
    <p class="bs-legal">Bay St. Direct is a member of the 6ix Exchange. Trades cost ${fzM(FZFEE)}. Past performance is no guarantee of future results, and neither is anything else. Not financial advice. Not even good advice.</p></div>`,
    after:bsChartAfter,tick:bsTick}; }
function bsNewsRow(N){ const C=FZCO[N.j]; return `<div class="bs-nw">${fzA('bayst.6ix/q/'+C.s,`<i class="bs-co" style="background:${C.c}">${C.s.slice(0,2)}</i>`,'')}<div><small>${C.s} · ${fzAgo(N.t)}</small><b>${fzE(N.h)}</b>${N.b?`<p>${fzE(N.b)}</p>`:''}</div><em class="${N.m>=0?'up':'dn'}">${N.m>=0?'▲':'▼'}</em></div>`; }
function bsQuote(s){ const j=FZCI[s]; if(j===undefined) return null; const C=FZCO[j], t=fzMT(), px=fzPx(j,t), ch=fzChg(j,t), dS=fzSeries(j,'1D'), yS=fzSeries(j,'1Y'), p=fzPos(s), q=FZQ.q[s]||1, rng=FZQ.rng[j]||'1D';
  const maxB=Math.max(0,Math.floor((P.cash-FZFEE-1)/px)), setQ=n=>()=>{ FZQ.q[s]=Math.max(1,Math.min(100000,n)); };
  const cap=px*C.sh*1e6, pe=(12+fzH01(fzHash(C.s),3)*30).toFixed(1), dv=C.sec==='bank'||C.sec==='food'?(1.5+fzH01(fzHash(C.s),4)*3).toFixed(2)+'%':'—';
  const trades=fzD().tr.filter(r=>r[0]===j).slice(0,5);
  return {t:`${C.s} ${fzM(px)} · ${C.n}`,cls:'bs',h:bsHead('')+`<div class="bs-main"><div class="bs-qh"><i class="bs-co big" style="background:${C.c}">${C.s.slice(0,2)}</i><div><h1>${fzE(C.n)}</h1><small>6IX: ${C.s} · ${FZSEC[C.sec][0]}</small></div>
      <div class="bs-qp"><b data-px="${s}">${fzM(px)}</b><span data-pc="${s}">${fzPct(ch)}</span><small>today</small></div></div>
    <div class="bs-grid2 q"><section class="bs-card"><div class="bs-rng">${Object.keys(FZRNG).map(r=>fzB(()=>{ FZQ.rng[j]=r; return; },r,r===rng?'on':'')).join('')}</div><canvas class="bs-ch tall" data-ch="${j}"></canvas>
        <div class="bs-stats"><div><small>Open</small><b>${fzM(dS[0])}</b></div><div><small>Day range</small><b>${fzM(Math.min(...dS))} – ${fzM(Math.max(...dS))}</b></div><div><small>Year range</small><b>${fzM(Math.min(...yS))} – ${fzM(Math.max(...yS))}</b></div>
          <div><small>Market cap</small><b>$${(cap/1e9).toFixed(cap>=1e10?0:1)}B</b></div><div><small>P/E</small><b>${pe}</b></div><div><small>Dividend</small><b>${dv}</b></div></div></section>
      <section class="bs-card bs-trade"><h3>Trade ${C.s}</h3><div class="bs-qty">${fzB(setQ(q-1),'−','bs-qb')}<b>${q.toLocaleString('en-CA')}</b><span>shares</span>${fzB(setQ(q+1),'+','bs-qb')}</div>
        <div class="bs-chips">${[1,10,50,100,500,1000].map(n=>fzB(setQ(n),String(n),q===n?'on':'')).join('')}${fzB(setQ(Math.max(1,maxB)),'Max',q===maxB&&maxB>0?'on':'')}</div>
        <div class="bs-cost"><span>Estimated cost</span><b>${fzM0(Math.ceil(q*px+FZFEE-1e-6))}</b><small>${q.toLocaleString('en-CA')} × ${fzM(px)} + ${fzM(FZFEE)} fee, to the next dollar</small></div>
        <div class="bs-bs">${fzB(()=>{ fzTrade(s,q); },'Buy '+C.s,'bs-buy',Math.ceil(q*px+FZFEE-1e-6)>P.cash)}${fzB(()=>{ fzTrade(s,-q); },'Sell '+C.s,'bs-sell',!p||p.q<q)}</div>
        ${p?`<div class="bs-pos"><div><small>You own</small><b>${p.q.toLocaleString('en-CA')} shares</b></div><div><small>Average cost</small><b>${fzM(p.c/p.q)}</b></div><div class="w"><small>Value · gain</small><b data-pos="${s}">${fzM(p.q*px)}</b></div>${fzB(()=>{ FZQ.q[s]=p.q; return 'quiet'; },'Sell all '+p.q.toLocaleString('en-CA'),'bs-all')}</div>`:`<p class="bs-dim">You don't own any ${C.s} yet. Buying power: <b data-cash>${fzM(P.cash)}</b></p>`}
        ${trades.length?`<div class="bs-hist">${trades.map(r=>`<p><b class="${r[1]>0?'up':'dn'}">${r[1]>0?'Bought':'Sold'}</b> ${Math.abs(r[1]).toLocaleString('en-CA')} at ${fzM(r[2])} · ${fzAgo(r[3])}</p>`).join('')}</div>`:''}</section></div>
    <div class="bs-grid2"><section class="bs-card"><h3>About ${fzE(C.n)}</h3><p>${fzE(C.d)}</p></section><section class="bs-card"><h3>${C.s} in the news</h3>${fzMkNews(j,5).map(bsNewsRow).join('')}</section></div></div>`,
    after:bsChartAfter,tick:bsTick,key(c){ if(c==='Equal'||c==='NumpadAdd'){ FZQ.q[s]=(FZQ.q[s]||1)+1; fzRender(true); return true; } if(c==='Minus'||c==='NumpadSubtract'){ FZQ.q[s]=Math.max(1,(FZQ.q[s]||1)-1); fzRender(true); return true; } return false; }}; }
function bsPortfolio(){ const t=fzMT(), D=fzD(), pv=fzPfValue(), L=Object.keys(D.pf).filter(s=>FZCI[s]!==undefined&&D.pf[s][0]>0);
  const rows=L.map(s=>{ const j=FZCI[s], C=FZCO[j], p=fzPos(s), px=fzPx(j,t), v=p.q*px, d=v-p.c; return `<tr><td>${fzA('bayst.6ix/q/'+s,`<i class="bs-co" style="background:${C.c}">${s.slice(0,2)}</i><span><b>${s}</b><small>${fzE(C.n)}</small></span>`,'bs-rowa')}</td><td class="r">${p.q.toLocaleString('en-CA')}</td><td class="r">${fzM(p.c/p.q)}</td><td class="r" data-px="${s}">${fzM(px)}</td><td class="r" data-pos="${s}">${fzM(v)} <em class="${d>=0?'up':'dn'}">${d>=0?'+':''}${fzM(d)}</em></td></tr>`; }).join('');
  return {t:'Portfolio · Bay St. Direct',cls:'bs',h:bsHead('p')+`<div class="bs-main"><div class="bs-sum"><div><small>Portfolio value</small><b data-pfv>${fzM(pv.v)}</b></div><div><small>Total gain</small><b class="${pv.d>=0?'up':'dn'}">${pv.d>=0?'+':''}${fzM(pv.d)}</b></div><div><small>Buying power</small><b data-cash>${fzM(P.cash)}</b></div><div><small>Positions</small><b>${pv.n}</b></div></div>
    <section class="bs-card">${L.length?`<table class="bs-tab"><thead><tr><th>Holding</th><th class="r">Shares</th><th class="r">Avg cost</th><th class="r">Price</th><th class="r">Value · gain</th></tr></thead><tbody>${rows}</tbody></table>`:`<div class="bs-empty"><h3>Nothing here yet.</h3><p>Every fortune on Bay Street started with one share and a bad feeling. Pick a company from the markets.</p>${fzA('bayst.6ix','Browse the markets','fzbtn')}</div>`}</section>
    ${D.tr.length?`<section class="bs-card"><h3>Your trades</h3>${D.tr.map(r=>{ const C=FZCO[r[0]]; return C?`<div class="bs-tr"><b class="${r[1]>0?'up':'dn'}">${r[1]>0?'Buy':'Sell'}</b>${fzA('bayst.6ix/q/'+C.s,C.s)}<span>${Math.abs(r[1]).toLocaleString('en-CA')} × ${fzM(r[2])}</span><small>${fzAgo(r[3])}</small></div>`:''; }).join('')}</section>`:''}</div>`,tick:bsTick}; }
const BSLEARN=[['What is a stock?','A tiny piece of a company. If the company does well, your piece is worth more. If the company\'s CEO is filmed at a Burger Baron drive-thru that doesn\'t exist, your piece is worth less.'],
  ['Why do prices move?','Every company drifts a little all day. Whole sectors have moods: when the airlines are up, they\'re usually up together. And the news hits hard: a heist, a scandal, a stolen jet, a story on CP6.'],
  ['Buy low, sell high','This is the whole secret. Nobody on Bay Street has ever managed to do it on purpose. The fee is $9.99 a trade, so don\'t trade ten shares of a $2 stock.'],
  ['Inside information','Knowing something before everyone else and trading on it is illegal. We are required to tell you that. We have told you that.'],
  ['When does the market close?','The 6ix Exchange is open around the clock. It used to close at four, then the crypto people moved into the building.']];
fzSite('bayst.6ix',{nm:'Bay St. Direct',short:'Bay St.',col:'#0a9d58',fav:'<svg viewBox="0 0 24 24" style="fill:none;stroke:#fff;stroke-width:3;stroke-linecap:round;stroke-linejoin:round"><path d="M4 17l5-6 4 3 7-8"/></svg>',desc:'Stocks on the 6ix Exchange. Trades from $9.99. Regrets are free.',
  page(path,q){ const seg=path.split('/');
    if(seg[0]==='q'&&seg[1]) return bsQuote(seg[1].toUpperCase())||fzNotFound({host:'bayst.6ix/'+path});
    if(seg[0]==='pf') return bsPortfolio();
    if(seg[0]==='news') return {t:'News · Bay St. Direct',cls:'bs',h:bsHead('n')+`<div class="bs-main"><section class="bs-card"><h3>Market news</h3>${fzMkNews(undefined,30).map(bsNewsRow).join('')}</section></div>`,tick:bsTick};
    if(seg[0]==='learn') return {t:'Learn · Bay St. Direct',cls:'bs',h:bsHead('l')+`<div class="bs-main"><section class="bs-card bs-learn"><h3>Investing 101</h3>${BSLEARN.map(L=>`<h4>${L[0]}</h4><p>${fzE(L[1])}</p>`).join('')}${fzA('bayst.6ix','Start trading','fzbtn')}</section></div>`,tick:bsTick};
    return bsMarkets(q); },
  idx(){ return FZCO.map(C=>({u:'bayst.6ix/q/'+C.s,t:`${C.n} (${C.s}) stock price`,d:C.d,k:C.s+' stock shares '+FZSEC[C.sec][0]})).concat([{u:'bayst.6ix/pf',t:'Your portfolio · Bay St. Direct',d:'Your shares, what they cost and what they\'re worth now.',k:'portfolio stocks'}]); }});
fzCss(`
.bs{background:#f4f6f9;color:#141821;font-family:Archivo,sans-serif}
.bs-top{background:#0f1b3d;color:#fff}.bs-in{display:flex;align-items:center;gap:26px;max-width:1080px;margin:0 auto;padding:12px 26px}
.bs-logo{display:flex;align-items:center;gap:9px}.bs-mark{width:30px;height:30px}.bs-logo b{font:900 21px/1 Archivo;font-stretch:90%;letter-spacing:-.01em}.bs-logo i{font:500 21px/1 Archivo;font-style:normal;color:#7fd8a8}
.bs-top nav{display:flex;gap:4px}.bs-top nav a{padding:8px 12px;border-radius:8px;font:650 14px Archivo;color:rgba(255,255,255,.75)}.bs-top nav a.on,.bs-top nav a:hover{background:rgba(255,255,255,.1);color:#fff}
.bs-acct{margin-left:auto;text-align:right}.bs-acct+.bs-acct{margin-left:18px}.bs-acct small{display:block;font:700 10px Archivo;letter-spacing:.1em;text-transform:uppercase;color:rgba(255,255,255,.5)}.bs-acct b{font:700 16px Archivo;font-variant-numeric:tabular-nums}
.bs-tape{overflow:hidden;background:#0a1430;border-top:1px solid rgba(255,255,255,.06);white-space:nowrap}.bs-tapei{display:inline-block;padding:7px 0;animation:bstape 70s linear infinite}
.bs-tapei span{margin:0 18px;font:600 12.5px Archivo;color:#dfe6f5;font-variant-numeric:tabular-nums}.bs-tapei i{font-style:normal}.bs-tapei u{text-decoration:none}
@keyframes bstape{to{transform:translateX(-50%)}}
.bs em,.bs u em{font-style:normal;font-weight:700}.bs .up{color:#0a9d58}.bs .dn{color:#d63a3a}.bs-tape .up{color:#5fe09a}.bs-tape .dn{color:#ff7d7d}
.bs-main{max-width:1080px;margin:0 auto;padding:20px 26px 30px;display:flex;flex-direction:column;gap:16px}
.bs-card{background:#fff;border-radius:14px;padding:18px 20px;box-shadow:0 1px 2px rgba(15,27,61,.06),0 0 0 1px rgba(15,27,61,.06)}
.bs-card h3{display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;font:800 16px Archivo}.bs-more{font:650 13px Archivo;color:#0a7d48}
.bs-grid2{display:grid;grid-template-columns:1.6fr 1fr;gap:16px}.bs-grid2.q{grid-template-columns:1.55fr 1fr}
.bs-ixh{display:flex;justify-content:space-between;align-items:flex-end;margin-bottom:8px}.bs-ixh small{display:block;font:800 11px Archivo;letter-spacing:.12em;color:#7a8191}.bs-ixh b{font:700 34px/1.1 Archivo;font-variant-numeric:tabular-nums}.bs-ixh span{font-size:16px}
.bs-mood{margin:0!important;padding:6px 10px;border-radius:8px;background:#f0f3f8;font:600 12.5px Archivo;color:#4a5263}
.bs-ch{display:block;width:100%;height:190px}.bs-ch.tall{height:250px}
.bs-mv{display:grid;grid-template-columns:30px 60px 1fr auto;gap:10px;align-items:center;padding:9px 6px;border-top:1px solid #eef0f4;font:600 14px Archivo;font-variant-numeric:tabular-nums}.bs-mv:hover{background:#f6f8fb}
.bs-co{display:inline-flex;align-items:center;justify-content:center;width:30px;height:30px;border-radius:8px;font:800 11px Archivo;font-style:normal;color:#fff;flex:none}.bs-co.big{width:56px;height:56px;border-radius:14px;font-size:19px}
.bs-secs{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:12px}.bs-secs a{padding:7px 12px;border-radius:16px;background:#eef1f6;font:650 13px Archivo;color:#3a4252}.bs-secs a.on{background:#0f1b3d;color:#fff}
.bs-tab{width:100%;border-collapse:collapse;font:600 14px Archivo;font-variant-numeric:tabular-nums}.bs-tab th{padding:8px 10px;text-align:left;font:700 11px Archivo;letter-spacing:.08em;text-transform:uppercase;color:#8a91a0;border-bottom:1px solid #e6e9ef}
.bs-tab td{padding:8px 10px;border-bottom:1px solid #f0f2f6}.bs-tab .r{text-align:right}.bs-tab .dim{color:#8a91a0;font-weight:600}.bs-tab tr:hover td{background:#f8f9fc}
.bs-rowa{display:flex;align-items:center;gap:10px}.bs-rowa small{display:block;font:500 12px Archivo;color:#7a8191}.bs-rowa b{font-weight:800}
.bs-spark{display:block;width:110px;height:30px}.bs-tab td.sp{width:120px}
.bs-nw{display:grid;grid-template-columns:30px 1fr 18px;gap:12px;align-items:start;padding:11px 0;border-top:1px solid #eef0f4}.bs-nw small{font:650 11.5px Archivo;color:#8a91a0}.bs-nw b{display:block;font:650 15px/1.3 Archivo}.bs-nw p{margin:4px 0 0!important;font-size:13.5px;color:#4a5263}
.bs-legal{font-size:12px;color:#8a91a0;text-align:center}
.bs-qh{display:flex;align-items:center;gap:16px}.bs-qh h1{font:800 28px/1.1 Archivo}.bs-qh small{font:650 13px Archivo;color:#7a8191}
.bs-qp{margin-left:auto;text-align:right}.bs-qp b{display:block;font:700 38px/1 Archivo;font-variant-numeric:tabular-nums}.bs-qp span{font-size:17px}.bs-qp small{margin-left:6px;color:#8a91a0;font-weight:600}
.bs-rng{display:flex;gap:4px;margin-bottom:8px}.bs-rng button{padding:6px 12px;border-radius:8px;font:700 13px Archivo;color:#4a5263}.bs-rng button.on{background:#0f1b3d;color:#fff}
.bs-stats{display:grid;grid-template-columns:repeat(3,1fr);gap:12px;margin-top:14px;padding-top:14px;border-top:1px solid #eef0f4}.bs-stats small,.bs-pos small,.bs-sum small{display:block;font:700 11px Archivo;letter-spacing:.06em;text-transform:uppercase;color:#8a91a0}.bs-stats b{font:650 14.5px Archivo;font-variant-numeric:tabular-nums}
.bs-trade h3{margin-bottom:14px}.bs-qty{display:flex;align-items:center;gap:12px;justify-content:center;padding:6px 0 12px}.bs-qty b{font:800 34px/1 Archivo;min-width:90px;text-align:center;font-variant-numeric:tabular-nums}.bs-qty span{color:#7a8191;font-weight:600;margin-left:-6px}
.bs-qb{width:42px;height:42px;border-radius:12px!important;background:#eef1f6!important;font:800 22px/1 Archivo!important;color:#0f1b3d}
.bs-chips{display:flex;flex-wrap:wrap;gap:6px;justify-content:center}.bs-chips button{padding:7px 12px;border-radius:16px;background:#eef1f6;font:700 13px Archivo;color:#3a4252}.bs-chips button.on{background:#0f1b3d;color:#fff}
.bs-cost{display:grid;grid-template-columns:1fr auto;gap:2px 10px;margin:16px 0;padding:12px 14px;border-radius:10px;background:#f4f6f9}.bs-cost span{font:650 13px Archivo;color:#4a5263}.bs-cost b{font:800 17px Archivo;font-variant-numeric:tabular-nums}.bs-cost small{grid-column:1/3;color:#8a91a0;font-size:12px}
.bs-bs{display:grid;grid-template-columns:1fr 1fr;gap:10px}.bs-buy,.bs-sell{padding:13px 0!important;border-radius:11px!important;font:800 15px Archivo!important;color:#fff!important}.bs-buy{background:#0a9d58!important}.bs-sell{background:#d63a3a!important}
.bs-pos{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:16px;padding-top:14px;border-top:1px solid #eef0f4}.bs-pos .w{grid-column:1/3}.bs-pos b{font:700 15px Archivo;font-variant-numeric:tabular-nums}.bs-all{grid-column:1/3;padding:9px!important;border-radius:9px!important;background:#fdecec!important;color:#b52a2a!important;font:700 13px Archivo!important}
.bs-dim{margin-top:14px!important;color:#7a8191;font-size:13.5px;text-align:center}
.bs-hist{margin-top:12px;font-size:12.5px;color:#5a6273}.bs-hist p{margin:3px 0!important}
.bs-sum{display:grid;grid-template-columns:repeat(4,1fr);gap:16px}.bs-sum>div{background:#fff;border-radius:14px;padding:16px 18px;box-shadow:0 0 0 1px rgba(15,27,61,.06)}.bs-sum b{font:750 22px Archivo;font-variant-numeric:tabular-nums}
.bs-empty{text-align:center;padding:30px 20px}.bs-empty h3{justify-content:center}.bs-empty p{color:#5a6273}
.bs-tr{display:grid;grid-template-columns:50px 60px 1fr auto;gap:10px;padding:8px 0;border-top:1px solid #f0f2f6;font:600 14px Archivo}.bs-tr small{color:#8a91a0}
.bs-learn h4{margin:14px 0 4px;font:750 16px Archivo}.bs-learn p{color:#3a4252}
.bs .fzf{outline-color:#0a9d58!important;box-shadow:0 0 0 6px rgba(10,157,88,.15)}
`);
