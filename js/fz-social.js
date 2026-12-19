// Heat Six · Rakoon, the 6ix's short-video app (a raccoon in a mask, naturally). A feed of little animated clips (drawn live on a
// canvas: a raccoon raiding a green bin, a streetcar stuck behind a parked car, a goose chasing a jogger...), likes and comments,
// friends (the people from the story once you've met them, plus a cast of Torontonians), friend requests that arrive over time,
// and your own posts: snap the game with your phone (or pick a photo) and your friends react over the next few minutes.
// It's a phone app (js/phone.js) and a site in Firesox (rakoon.6ix). Canvases only animate while you're looking at them.

// ================= people =================
// m: s story only · o online only · b both · w: when they show up · v: how they comment
const SOCP={
  me:{nm:'You',h:'you',c:'#ff7a1a'},
  goose:{nm:'Goose',h:'thedrunkengoose',c:'#1f6fd4',m:'s',w:()=>!!STORY.f.k_goose,bio:'The Drunken Goose, Queen St. Very polite. Big thumbs.',v:['beauty!!','Tiny says this is good','very nice Dev. very nice.','haha i love this one','first round on me']},
  mari:{nm:'Mari Vega',h:'colourandchrome',c:'#e2492f',m:'s',w:()=>!!STORY.f.k_mari,bio:'Colour & Chrome. Paint, performance, no questions.',v:['Your suspension is crying.','Nice. Don\'t scratch it.','Who taught you to frame a shot','ok this is good','Bring the car in. I can hear it from here.']},
  wren:{nm:'Wren Okafor',h:'wrenokafor_cp6',c:'#e0a800',m:'s',w:()=>STORY.done>=2||stDone('record'),bio:'CP6 News · investigations. Tips: you know where.',v:['Is this on the record?','Delete this.','...okay, this one\'s good.','I\'ve seen worse. From you.','Mom liked this before I did. Rude.']},
  mom:{nm:'Becky Okafor',h:'beckysvariety',c:'#ff4f8b',m:'s',w:()=>!!STORY.bs,bio:'Becky\'s Variety, Kensington. Ketchup chips in stock. Call your mother.',v:['Very nice Dev!! Call your mother','Who is this','😊😊😊 so proud','Wear a jacket','Did you eat?']},
  rico:{nm:'Rico',h:'ricoricorico',c:'#1fbf5f',m:'s',w:()=>!!STORY.bs&&STORY.f.rico!==2,bio:'knows a guy · is the guy',v:['CUZ','lmaooo','send me this','this is fire 🔥','u still owe me 40']},
  kyle:{nm:'Kyle',h:'kyle_sells_dreams',c:'#14b8a6',m:'s',w:()=>stDone('stars'),bio:'Senior Dream Consultant · Gage Developments · Relief Line Residences 🏙 DM me',v:['This could be your view from Relief Line Residences 🏙','DM me!!','Love the energy 💯','Have you thought about owning?']},
  tiny:{nm:'Tiny',h:'tiny_d_man',c:'#5a5f6b',m:'s',w:()=>stDone('brawl'),bio:'6\'8". Thursday league. Sorry about your eyebrow.',v:['nice','sorry about the eyebrow','👍','goose showed me this']},
  rook:{nm:'Rook',h:'r.k',c:'#7c4dff',m:'o',bio:'',priv:true,v:[]},
  marisol:{nm:'Marisol',h:'marisol.runs.it',c:'#18a999',m:'o',bio:'Runs the businesses. Ask about the laundromat.',v:['Safe\'s filling up, boss.','Cute. Now go collect.','Who\'s watching the van?']},
  brayden:{nm:'Brayden Steele',h:'grindsix',c:'#ff5a1f',m:'b',bio:'Fitness coach · King West · Iron Six partner 💪 Grind never stops.',v:['GRIND 💪','what\'s your bench','this but at 5am','no days off bro']},
  midge:{nm:'Midge Tran',h:'curdsandwhey',c:'#e5793b',m:'b',bio:'Eating the 6ix one cheese curd at a time. toquepress.6ix/curds',v:['where is this, I need to eat there','this is giving butter tart','10/10 would eat']},
  lyle:{nm:'Lyle',h:'gardinertruth',c:'#39ff14',m:'b',bio:'Just asking questions. toquepress.6ix/truth',v:['zoom in on the background. ZOOM IN.','they don\'t want you to see this','the raccoon in the corner is WATCHING','interesting. very interesting.']},
  anjali:{nm:'Anjali R.',h:'stuckon504',c:'#d7262e',m:'b',bio:'Transit diary. Mail goes to the back door of the 504.',v:['I\'ve been on the 504 since I saw this','commute goals honestly','took me 3 streetcars to get here']},
  dez:{nm:'Dez',h:'dezskates',c:'#2b7cff',m:'b',bio:'skate · film · Nathan Phillips Square after dark',v:['clean','send it','bro that angle']},
  sam:{nm:'Sam',h:'sam_on_the_line',c:'#8e6cf5',m:'b',bio:'Line 1 every day. Collecting subway cats.',v:['adding this to my cat collection','cute','me waiting for the train']},
  spot:{nm:'Island Spotter',h:'islandspotter',c:'#2f7ea8',m:'b',bio:'Planes at the island airport, every day, rain or shine. ✈',v:['what tail number was this','crosswind looked spicy','nice catch']},
  racc:{nm:'Raccoon Daily',h:'raccoondaily',c:'#3d3f4a',m:'b',off:1,bio:'The 6ix\'s best raccoon content. Not affiliated with the raccoon union.',v:[]},
  goosew:{nm:'Goose Watch',h:'goosewatch',c:'#4a8f38',m:'b',off:1,bio:'Harbourfront goose sightings. Stay safe out there.',v:[]},
  cp6:{nm:'CP6 News',h:'cp6news',c:'#e0a800',m:'b',off:1,bio:'The 6ix, as it happens. cp6news.ca',v:[]},
  club:{nm:'Club 6ix',h:'club6ix',c:'#27c3f2',m:'b',off:1,bio:'Richmond St. Fridays. 99.9 on your radio.',v:[]}};
const socOn=id=>{ const p=SOCP[id]; if(!p||id==='me') return false; if(p.m==='s'&&ONL.on) return false; if(p.m==='o'&&!ONL.on) return false; if(p.w){ try{ return !!p.w(); }catch(e){ return false; } } return true; };
const socAv=(id,sz)=>{ const p=SOCP[id]||{nm:String(id),c:'#666'}, i=p.nm.replace(/[^A-Za-z0-9 ]/g,'').split(/\s+/).filter(Boolean).slice(0,2).map(w=>w[0]).join('').toUpperCase()||'?'; return `<i class="soc-av" style="background:${p.c};${sz?`width:${sz}px;height:${sz}px;font-size:${Math.round(sz*.38)}px`:''}">${p.id==='racc'?'🦝':fzE(i)}</i>`; };
for(const k in SOCP) SOCP[k].id=k;

// ================= the clips =================
// by · k: what's drawn · cap · L: likes · cm: comments [who, text]
const SOCC=[
  {id:'bin',by:'racc',k:'raccoon',cap:'Latch? What latch. #raccoon #greenbin #6ix',L:48200,cm:[['lyle','the raccoon in the corner is WATCHING'],['midge','he has better taste than most food critics'],['anjali','this is my neighbour\'s bin I think']]},
  {id:'stuck',by:'anjali',k:'streetcar',cap:'50 minutes. One parked car. Four inches. #504 #KingSt',L:12900,cm:[['sam','the book club in the back 😂'],['lyle','the car was PLACED there'],['brayden','could have walked it in 9 min bro']]},
  {id:'kick',by:'dez',k:'skate',cap:'Kickflip at the square, try 7 of 7 🛹 #skate #nathanphillips',L:8800,cm:[['brayden','legs day ✔'],['spot','clean']]},
  {id:'flip',by:'midge',k:'cooking',cap:'Peameal pancake flip. Nailed it (third try). #breakfast',L:5300,cm:[['brayden','macros??'],['anjali','I would wait for a streetcar for this']]},
  {id:'subcat',by:'sam',k:'catsubway',cap:'This cat rides Line 1 every morning. Same seat. #subway #cat',L:61400,cm:[['anjali','more reliable than the 504'],['midge','he\'s going to work. respect.'],['lyle','where does he GET OFF though. think about it']]},
  {id:'chase',by:'goosew',k:'goose',cap:'He\'s back. One jogger down. #goose #harbourfront',L:97300,cm:[['brayden','cardio is cardio'],['dez','the goose has no fear'],['spot','I\'ve seen this goose chase a plane']]},
  {id:'sunset',by:'kyle',k:'tower',cap:'The view from suite 3104 (artist\'s rendering) 🏙 #reliefline #dreams',L:310,cm:[['lyle','"artist\'s rendering"'],['anjali','is the subway in this rendering']]},
  {id:'splash',by:'rico',k:'lake',cap:'bro said he could make the jump 💀 #lakeontario',L:22100,cm:[['dez','NOT the phone'],['midge','he\'s fine he\'s fine he\'s fine']]},
  {id:'puck',by:'tiny',k:'hockey',cap:'CAR! ... GAME ON! #ballhockey',L:1900,cm:[['brayden','nice hands'],['dez','street hockey > everything']]},
  {id:'fw',by:'cp6',k:'fireworks',cap:'Fireworks over the harbour tonight. Live on CP6. 🎆',L:15400,cm:[['spot','the island airport is NOT happy'],['anjali','took 3 hours to get home after']]},
  {id:'sq',by:'midge',k:'squirrel',cap:'This squirrel took my maple dip and honestly? I respect him.',L:30200,cm:[['lyle','organized. like the raccoons.'],['sam','he earned it']]},
  {id:'reps',by:'brayden',k:'gym',cap:'100 pushups before the 504 shows up. Still waiting. #grindsix',L:4400,cm:[['anjali','you\'ll be there a while'],['midge','do a butter tart set next']]},
  {id:'land',by:'spot',k:'plane',cap:'Crosswind landing at the island today 😬 #avgeek',L:7700,cm:[['lyle','that\'s not a plane. look at it.'],['dez','buttery']]},
  {id:'sax',by:'sam',k:'busker',cap:'Saxophone guy at St George is BACK 🎷 #subway',L:18800,cm:[['anjali','he played my whole commute'],['midge','beautiful then terrible then beautiful']]},
  {id:'club',by:'club',k:'club',cap:'Friday at Club 6ix 🪩 Doors at 10. #club6ix',L:6300,cm:[['brayden','see you there 💪'],['dez','the lights 🔥']]},
  {id:'snow',by:'goose',k:'snow',cap:'first snow at the goose. tiny made a snow tiny',L:880,cm:[['tiny','it is very accurate'],['mom','So cute!! Wear a hat']]},
  {id:'store',by:'mom',k:'store',cap:'New ketchup chips in stock!! Come by the store. Also call your mother',L:240,cm:[['goose','i bought all of them sorry'],['rico','AUNTIE 🔥']]},
  {id:'lift',by:'mari',k:'garage',cap:'Customer said "it\'s making a noise". It was a squirrel.',L:2600,cm:[['midge','is the squirrel okay'],['lyle','the squirrels are with the raccoons']]}];
const socClip=id=>SOCC.find(c=>c.id===id);
const socSeen=c=>socOn(c.by);

// drawing each clip on a 360 x 450 canvas; t: seconds (loops)
const SOCART={
  raccoon(x,t){ socBg(x,'#141a33','#2c3756'); x.fillStyle='#f4ecd0'; socCi(x,290,70,28); x.fillStyle='#222831'; x.fillRect(0,360,360,90);
    x.fillStyle='#2e8b3e'; socRR(x,90,220,130,150,10); const op=Math.max(0,Math.sin(t*1.6))*.9; x.save(); x.translate(90,222); x.rotate(-op*.7); x.fillStyle='#3aa24c'; socRR(x,-6,-16,142,18,6); x.restore();
    const up=Math.max(0,Math.sin(t*1.6-0.4)); x.fillStyle='#8c9098'; socCi(x,155,214-up*40,30); x.fillStyle='#2a2c31'; x.beginPath(); x.ellipse(155,212-up*40,27,9,0,0,TAU); x.fill(); x.fillStyle='#fff'; socCi(x,145,212-up*40,3.5); socCi(x,165,212-up*40,3.5);
    x.fillStyle='#8c9098'; socTri(x,132,196-up*40,128,174-up*40,146,188-up*40); socTri(x,178,196-up*40,182,174-up*40,164,188-up*40);
    for(let i=0;i<4;i++){ const k=(t*1.2+i*.25)%1; if(up>.4){ x.fillStyle=['#f2c230','#d7262e','#fff','#6b4423'][i]; x.fillRect(150+Math.sin(i*2)*60*k,200-k*120+k*k*160,10,7); } } },
  streetcar(x,t){ socBg(x,'#9fd3f2','#e8f4fb'); socSky(x,250,'#b9c7d3'); x.fillStyle='#5d6470'; x.fillRect(0,300,360,150); x.fillStyle='#e9e3c9'; x.fillRect(0,372,360,4);
    x.fillStyle='#2b7cff'; socRR(x,210,300,120,46,12); x.fillStyle='#bfe3f5'; socRR(x,230,284,70,22,6); x.fillStyle='#222'; socCi(x,236,348,11); socCi(x,306,348,11);
    x.fillStyle='#d7262e'; socRR(x,-40,240,240,104,18); x.fillStyle='#bfe3f5'; for(let i=0;i<4;i++) socRR(x,-24+i*52,256,38,32,5); x.fillStyle='#111'; socRR(x,170,250,24,14,3); x.fillStyle='#ffd000'; x.font='800 10px Archivo'; x.fillText('504',173,261);
    const b=(t*1.5)%2<1; if(b){ x.fillStyle='#fff'; socRR(x,150,190,58,30,10); x.fillStyle='#d7262e'; x.font='900 20px Archivo'; x.fillText('DING',154,212); }
    x.fillStyle='rgba(0,0,0,.55)'; socRR(x,12,14,118,30,8); x.fillStyle='#fff'; x.font='800 15px Archivo'; x.fillText(`⏱ ${Math.floor(12+t*3)%60} min`,22,35); },
  skate(x,t){ socBg(x,'#7fb6e8','#dcecf8'); x.fillStyle='#c9c4ba'; x.fillRect(0,330,360,120); x.fillStyle='#a9a297'; x.fillRect(40,300,280,30);
    const p=(t%2.4)/2.4, jx=40+p*280, air=Math.sin(Math.min(1,Math.max(0,(p-.3)/.4))*Math.PI), y=290-air*90; x.strokeStyle='#1d1d1d'; x.lineWidth=7; x.lineCap='round';
    x.beginPath(); x.moveTo(jx,y-60); x.lineTo(jx,y-20); x.moveTo(jx,y-20); x.lineTo(jx-12,y); x.moveTo(jx,y-20); x.lineTo(jx+12,y); x.moveTo(jx,y-50); x.lineTo(jx-18,y-36+air*-10); x.moveTo(jx,y-50); x.lineTo(jx+18,y-40-air*10); x.stroke();
    x.fillStyle='#e8a33c'; socCi(x,jx,y-72,11); x.save(); x.translate(jx,y+6); x.rotate(air>0?p*TAU*2:0); x.fillStyle='#d7262e'; socRR(x,-24,-3,48,6,3); x.fillStyle='#222'; socCi(x,-15,5,4); socCi(x,15,5,4); x.restore(); },
  cooking(x,t){ socBg(x,'#ffcf8a','#ff9f5a'); x.fillStyle='#333'; x.fillRect(0,350,360,100); x.fillStyle='#555'; socRR(x,90,330,180,26,12); x.fillStyle='#222'; x.fillRect(270,338,80,10);
    const p=(t%2)/2, fl=Math.sin(Math.min(1,p*1.6)*Math.PI), y=318-fl*150; x.save(); x.translate(180,y); x.rotate(fl>0?p*TAU*1.6:0); x.fillStyle='#e0a050'; x.beginPath(); x.ellipse(0,0,56,13,0,0,TAU); x.fill(); x.fillStyle='#c97a4a'; x.beginPath(); x.ellipse(0,-4,40,7,0,0,TAU); x.fill(); x.restore();
    x.strokeStyle='rgba(255,255,255,.5)'; x.lineWidth=4; for(let i=0;i<3;i++){ const k=(t*.8+i/3)%1; x.beginPath(); x.moveTo(140+i*40,320-k*120); x.quadraticCurveTo(150+i*40+Math.sin(t*3+i)*10,300-k*120,140+i*40,280-k*120); x.stroke(); } },
  catsubway(x,t){ socBg(x,'#1b1d22','#30333b'); const sh=Math.sin(t*9)*2; x.fillStyle='#2a2d34'; x.fillRect(0,120,360,170);
    for(let i=0;i<6;i++){ const xx=((i*90-t*220)%540+540)%540-90; x.fillStyle='#fff6c8'; x.fillRect(xx,160,40,6); } x.fillStyle='#c7cbd2'; x.fillRect(0,290,360,20); x.fillStyle='#c8102e'; x.fillRect(0,310,360,60);
    x.save(); x.translate(180,262+sh); x.fillStyle='#d98c3a'; x.beginPath(); x.ellipse(0,20,46,34,0,0,TAU); x.fill(); socCi(x,0,-24,28); socTri(x,-24,-40,-18,-66,-4,-46); socTri(x,24,-40,18,-66,4,-46);
    x.fillStyle='#1d1d1d'; const bl=(t%3)<.15; if(bl){ x.fillRect(-14,-28,10,2); x.fillRect(4,-28,10,2); } else { socCi(x,-9,-27,4); socCi(x,9,-27,4); } x.restore();
    x.fillStyle='#ffd000'; socRR(x,120,40,120,28,6); x.fillStyle='#111'; x.font='800 14px Archivo'; x.fillText('LINE 1 ▸ UNION',130,59); },
  goose(x,t){ socBg(x,'#a6dcf5','#e6f5fc'); x.fillStyle='#5aa246'; x.fillRect(0,300,360,150); x.fillStyle='#b8a888'; x.fillRect(0,330,360,40);
    const p=((t*.45)%1.4)-.2, jx=420-p*520, gx=jx+70+Math.sin(t*14)*3, run=Math.sin(t*18);
    x.strokeStyle='#1d1d1d'; x.lineWidth=6; x.lineCap='round'; x.beginPath(); x.moveTo(jx,300); x.lineTo(jx,262); x.moveTo(jx,300); x.lineTo(jx-14*run,340); x.moveTo(jx,300); x.lineTo(jx+14*run,340); x.moveTo(jx,272); x.lineTo(jx-18,262-run*10); x.moveTo(jx,272); x.lineTo(jx+18,262+run*10); x.stroke();
    x.fillStyle='#e8a33c'; socCi(x,jx,250,10); x.fillStyle='#d7262e'; x.fillRect(jx-9,270,18,26);
    x.fillStyle='#8a7c6c'; x.beginPath(); x.ellipse(gx,320,34,18,0,0,TAU); x.fill(); x.strokeStyle='#1d1d1d'; x.lineWidth=9; x.beginPath(); x.moveTo(gx-22,312); x.quadraticCurveTo(gx-40,286,gx-38,270); x.stroke(); x.fillStyle='#1d1d1d'; socCi(x,gx-40,268,8); socTri(x,gx-48,266,gx-62,270,gx-48,272);
    x.fillStyle='#fff'; x.save(); x.translate(gx+6,316); x.rotate(Math.sin(t*20)*.5); x.fillStyle='#6b5f52'; x.beginPath(); x.ellipse(0,0,20,7,-.5,0,TAU); x.fill(); x.restore();
    x.fillStyle='rgba(0,0,0,.6)'; socRR(x,12,14,112,30,8); x.fillStyle='#fff'; x.font='900 16px Archivo'; x.fillText('HONK!!!',26,35); },
  tower(x,t){ const k=(Math.sin(t*.25)+1)/2; socBg(x,socMix('#ff8a5c','#1a1d3a',k),socMix('#5b3a7a','#0a0c1a',k)); x.fillStyle=`rgba(255,210,122,${1-k})`; socCi(x,110,300+k*80,40);
    for(let i=0;i<30;i++){ x.fillStyle=`rgba(255,255,255,${k*.8})`; x.fillRect((i*97)%360,(i*53)%220,2,2); } socSky(x,450,'#1d1530',true);
    x.fillStyle='#1d1530'; x.fillRect(236,140,8,310); x.beginPath(); x.ellipse(240,230,22,11,0,0,TAU); x.fill(); x.fillRect(239,60,2,80); x.fillStyle=(t%1)<.5?'#ff3b3b':'#661010'; socCi(x,240,58,4); },
  lake(x,t){ socBg(x,'#7cc4f0','#d8f0fc'); socSky(x,230,'#9fb2c2'); x.fillStyle='#2f7db8'; x.fillRect(0,230,360,220); x.fillStyle='#8a6a4a'; x.fillRect(0,270,150,16); for(let i=0;i<5;i++) x.fillRect(10+i*30,286,6,50);
    const p=(t%3)/3; let jx, jy; if(p<.3){ jx=40+p/.3*90; jy=254; } else if(p<.55){ const q=(p-.3)/.25; jx=130+q*70; jy=254-Math.sin(q*Math.PI)*60+q*q*40; } else { jx=210; jy=300+Math.min(1,(p-.55)*6)*60; }
    if(p<.6){ x.strokeStyle='#1d1d1d'; x.lineWidth=6; x.lineCap='round'; x.beginPath(); x.moveTo(jx,jy); x.lineTo(jx,jy-30); x.moveTo(jx,jy); x.lineTo(jx-10,jy+16); x.moveTo(jx,jy); x.lineTo(jx+10,jy+16); x.stroke(); x.fillStyle='#e8a33c'; socCi(x,jx,jy-40,9); }
    if(p>.55){ const s=Math.min(1,(p-.55)*4); x.fillStyle=`rgba(255,255,255,${1-s*.7})`; for(let i=0;i<9;i++) socCi(x,210+Math.cos(i)*s*40,300-Math.abs(Math.sin(i*1.7))*s*70,7-s*3); }
    x.fillStyle='#fff'; socRR(x,260,250,80,22,6); x.fillStyle='#1f4e8c'; x.fillRect(270,256,60,6); },
  hockey(x,t){ socBg(x,'#c7d6e2','#eef3f7'); x.fillStyle='#55595f'; x.fillRect(0,250,360,200); x.fillStyle='#f2c230'; x.fillRect(0,345,360,6);
    const p=(t%3)/3, car=p>.45&&p<.75; x.fillStyle='#ff4f4f'; socRR(x,20,280,30,50,4); socRR(x,310,280,30,50,4);
    if(car){ const q=(p-.45)/.3; x.fillStyle='#1f3a6b'; socRR(x,-120+q*600,300,140,50,14); x.fillStyle='#bfe3f5'; socRR(x,-90+q*600,288,70,20,6); x.fillStyle='rgba(0,0,0,.6)'; socRR(x,120,40,120,40,10); x.fillStyle='#fff'; x.font='900 24px Archivo'; x.fillText('CAR!',148,70); }
    else { const px=180+Math.sin(t*3)*120; x.fillStyle='#111'; x.beginPath(); x.ellipse(px,380,10,4,0,0,TAU); x.fill(); x.strokeStyle='#6b4423'; x.lineWidth=7; x.beginPath(); x.moveTo(px-40,300); x.lineTo(px-10,378); x.stroke(); x.fillStyle='rgba(0,0,0,.6)'; socRR(x,90,40,180,40,10); x.fillStyle='#fff'; x.font='900 22px Archivo'; x.fillText('GAME ON!',124,68); } },
  fireworks(x,t){ socBg(x,'#060914','#141a36'); x.fillStyle='#0b1a33'; x.fillRect(0,330,360,120); socSky(x,330,'#05070f',true);
    for(let i=0;i<4;i++){ const p=((t*.5+i*.27)%1), cx=60+i*80, cy=90+(i%2)*60, col=['#ff4f8b','#ffd000','#4cc3ff','#7dffcf'][i]; if(p<.25){ x.fillStyle=col; socCi(x,cx,330-p*4*(330-cy),3); continue; }
      const r=(p-.25)*160; x.fillStyle=col; x.globalAlpha=Math.max(0,1-(p-.25)*1.4); for(let k=0;k<16;k++){ const a=k/16*TAU; socCi(x,cx+Math.cos(a)*r,cy+Math.sin(a)*r+r*r*.002,2.6); } x.globalAlpha=1; } },
  squirrel(x,t){ socBg(x,'#bfe3b0','#e9f6e2'); x.fillStyle='#6b8f4a'; x.fillRect(0,330,360,120); x.fillStyle='#7a5a3a'; x.fillRect(40,180,26,160);
    const p=(t%2.6)/2.6, sx=p<.5?300-p*2*150:150-(p-.5)*2*260, hop=Math.abs(Math.sin(t*8))*16; x.fillStyle='#9a6a3a'; x.beginPath(); x.ellipse(sx,320-hop,24,16,0,0,TAU); x.fill(); socCi(x,sx-20,306-hop,11);
    x.beginPath(); x.moveTo(sx+18,316-hop); x.quadraticCurveTo(sx+56,290-hop,sx+30,268-hop); x.lineWidth=14; x.strokeStyle='#9a6a3a'; x.stroke(); x.fillStyle='#111'; socCi(x,sx-24,303-hop,2);
    if(p>.45){ x.fillStyle='#e0a050'; x.beginPath(); x.ellipse(sx-34,312-hop,13,9,0,0,TAU); x.fill(); x.fillStyle='#6b3a1e'; x.beginPath(); x.ellipse(sx-34,309-hop,9,4,0,0,TAU); x.fill(); }
    else { x.fillStyle='#e0a050'; x.beginPath(); x.ellipse(150,330,18,10,0,0,TAU); x.fill(); x.fillStyle='#6b3a1e'; x.beginPath(); x.ellipse(150,326,13,5,0,0,TAU); x.fill(); } },
  gym(x,t){ socBg(x,'#ff6a2b','#ff9a3d'); x.fillStyle='#2b2b2b'; x.fillRect(0,360,360,90); const d=(Math.sin(t*4)+1)/2;
    x.strokeStyle='#1b1b1b'; x.lineWidth=12; x.lineCap='round'; x.beginPath(); x.moveTo(90,340-d*24); x.lineTo(270,350); x.stroke(); x.lineWidth=8; x.beginPath(); x.moveTo(120,340-d*22); x.lineTo(120,360); x.moveTo(140,342-d*20); x.lineTo(140,360); x.stroke();
    x.fillStyle='#e8a33c'; socCi(x,82,334-d*26,14); x.fillStyle='rgba(0,0,0,.6)'; socRR(x,110,50,140,44,10); x.fillStyle='#fff'; x.font='900 26px Archivo'; x.fillText('REP '+(40+Math.floor(t*.64)),126,82); },
  plane(x,t){ socBg(x,'#4a8ed8','#bfe1fb'); x.fillStyle='#2f7db8'; x.fillRect(0,330,360,120); x.fillStyle='#55595f'; x.fillRect(0,320,360,14);
    const p=(t%4)/4, px=-80+p*520, py=120+p*200+Math.sin(t*5)*6*(1-p), ro=Math.sin(t*3)*.15*(1-p); x.save(); x.translate(px,Math.min(312,py)); x.rotate(ro+.12*(1-p)); x.fillStyle='#f4f4f4'; x.beginPath(); x.ellipse(0,0,46,8,0,0,TAU); x.fill(); x.fillStyle='#dfe3e8'; socTri(x,-6,0,-22,26,10,2); socTri(x,-6,0,-22,-24,10,-2); x.fillStyle='#c8102e'; socTri(x,-40,-2,-50,-20,-34,-3); x.restore(); },
  busker(x,t){ socBg(x,'#2a2730','#151318'); x.fillStyle='#c7b48a'; x.fillRect(0,300,360,150); x.fillStyle='#ffd000'; x.fillRect(0,296,360,6); x.fillStyle='#3b5a8a'; x.fillRect(0,60,360,40);
    const sw=Math.sin(t*3)*6; x.strokeStyle='#1d1d1d'; x.lineWidth=8; x.lineCap='round'; x.beginPath(); x.moveTo(180+sw,300); x.lineTo(180+sw,220); x.stroke(); x.fillStyle='#e8a33c'; socCi(x,180+sw,200,16); x.fillStyle='#4a3b2a'; x.fillRect(166+sw,180,30,8);
    x.strokeStyle='#d9a227'; x.lineWidth=7; x.beginPath(); x.moveTo(192+sw,206); x.quadraticCurveTo(214+sw,250,200+sw,270); x.stroke(); x.fillStyle='#d9a227'; socCi(x,198+sw,272,9);
    for(let i=0;i<3;i++){ const k=(t*.6+i/3)%1; x.fillStyle=`rgba(255,255,255,${1-k})`; x.font='900 26px Archivo'; x.fillText('♪',220+i*20+Math.sin(t*2+i)*14,220-k*140); } },
  club(x,t){ socBg(x,'#0a0612','#1a0f2a'); for(let i=0;i<5;i++){ const a=Math.sin(t*1.5+i)*.6; x.save(); x.translate(60+i*60,0); x.rotate(a); x.fillStyle=['rgba(255,79,216,.25)','rgba(39,195,242,.25)','rgba(255,208,0,.2)','rgba(125,255,207,.22)','rgba(143,92,255,.25)'][i]; socTri(x,0,0,-50,420,50,420); x.restore(); }
    x.fillStyle='#000'; for(let i=0;i<7;i++){ const b=Math.abs(Math.sin(t*4+i))*14; x.beginPath(); x.ellipse(30+i*50,450-b,22,60,0,0,TAU); x.fill(); socCi(x,30+i*50,380-b,14); }
    const m=Math.floor(t*6)%2; x.fillStyle=m?'#27c3f2':'#ff4fd8'; x.font='900 30px Anton,Impact'; x.fillText('CLUB 6IX',112,60); },
  snow(x,t){ socBg(x,'#8fa3bb','#dfe8f2'); x.fillStyle='#3b2a1e'; x.fillRect(40,170,280,180); x.fillStyle='#ffcf6b'; x.fillRect(70,210,80,60); x.fillRect(210,210,80,60); x.fillStyle='#1f6fd4'; x.fillRect(100,140,160,40); x.fillStyle='#fff'; x.font='900 18px Archivo'; x.fillText('THE DRUNKEN GOOSE',96,166);
    x.fillStyle='#fff'; x.fillRect(0,350,360,100); socCi(x,300,330,26); socCi(x,300,290,20); socCi(x,300,258,15); x.fillStyle='#d7262e'; x.fillRect(285,240,30,8);
    for(let i=0;i<50;i++){ const k=(t*.15+i*.137)%1; x.fillStyle='#fff'; socCi(x,(i*71+Math.sin(t+i)*12)%360,k*450,2+(i%3)); } },
  store(x,t){ socBg(x,'#ffd9e6','#fff1f5'); x.fillStyle='#8a2a4a'; x.fillRect(30,110,300,40); x.fillStyle='#fff'; x.font='900 20px Archivo'; x.fillText("BECKY'S VARIETY",78,138); x.fillStyle='#f4ede0'; x.fillRect(30,150,300,230);
    x.fillStyle='#bfe3f5'; x.fillRect(50,170,120,120); x.fillStyle='#d7262e'; for(let i=0;i<3;i++) for(let j=0;j<3;j++) x.fillRect(200+i*34,180+j*36,26,28); x.fillStyle=(t%1.2)<.6?'#ff3b6b':'#7a1a33'; socRR(x,64,190,90,30,6); x.fillStyle='#fff'; x.font='900 18px Archivo'; x.fillText('OPEN',86,212);
    x.fillStyle='#555'; x.fillRect(30,380,300,70); x.fillStyle='#e8a33c'; const c=Math.sin(t*2)*4; x.beginPath(); x.ellipse(110,360+c*.2,30,18,0,0,TAU); x.fill(); socCi(x,86,346,13); },
  garage(x,t){ socBg(x,'#3a3d44','#22252b'); x.fillStyle='#55595f'; x.fillRect(0,360,360,90); x.fillStyle='#e2492f'; x.fillRect(40,60,280,30); x.fillStyle='#fff'; x.font='900 18px Archivo'; x.fillText('COLOUR & CHROME',92,82);
    const lift=(Math.sin(t*.8)+1)/2*40; x.fillStyle='#f2c230'; x.fillRect(80,300-lift,200,10); x.fillRect(120,310-lift,10,50+lift); x.fillRect(230,310-lift,10,50+lift);
    x.fillStyle='#2f7d4f'; socRR(x,70,250-lift,220,50,16); x.fillStyle='#bfe3f5'; socRR(x,120,232-lift,110,24,8); x.fillStyle='#111'; socCi(x,110,300-lift,16); socCi(x,250,300-lift,16);
    for(let i=0;i<8;i++){ const k=(t*2+i/8)%1; x.fillStyle=`rgba(255,${180+i*8},60,${1-k})`; socCi(x,190+Math.cos(i*2.4)*k*60,300-lift+k*50,2.4); }
    if((t%4)>2){ x.fillStyle='#9a6a3a'; x.beginPath(); x.ellipse(300-((t%4)-2)*160,350,14,9,0,0,TAU); x.fill(); } }};
// small canvas helpers
function socBg(x,a,b){ const G=x.createLinearGradient(0,0,0,450); G.addColorStop(0,a); G.addColorStop(1,b); x.fillStyle=G; x.fillRect(0,0,360,450); }
function socCi(x,cx,cy,r){ x.beginPath(); x.arc(cx,cy,Math.max(0,r),0,TAU); x.fill(); }
function socTri(x,a,b,c,d,e,f){ x.beginPath(); x.moveTo(a,b); x.lineTo(c,d); x.lineTo(e,f); x.closePath(); x.fill(); }
function socRR(x,X,Y,W,H,R){ x.beginPath(); if(x.roundRect) x.roundRect(X,Y,W,H,R); else x.rect(X,Y,W,H); x.fill(); }
function socMix(a,b,k){ const p=s=>[1,3,5].map(i=>parseInt(s.slice(i,i+2),16)), A=p(a), B=p(b); return 'rgb('+A.map((v,i)=>Math.round(v+(B[i]-v)*k)).join(',')+')'; }
function socSky(x,base,col,lit){ let X=-10, s=7; while(X<370){ s=(s*9301+49297)%233280; const w=24+s%40, h=40+(s%110); x.fillStyle=col; x.fillRect(X,base-h,w,h); if(lit){ x.fillStyle='rgba(255,210,122,.7)'; for(let yy=base-h+8;yy<base-6;yy+=12) for(let xx=X+4;xx<X+w-5;xx+=9) if((xx*7+yy*13)%5===0) x.fillRect(xx,yy,3,4); } X+=w+2; } }
// draw one clip into any canvas (any size: it's scaled to fit)
function socDraw(cv,k,t){ const x=cv.getContext('2d'), W=cv.width, H=cv.height, f=SOCART[k]; if(!f) return; x.setTransform(W/360,0,0,H/450,0,0); x.lineCap='butt'; x.globalAlpha=1; f(x,t); x.setTransform(1,0,0,1,0,0); }

// ================= the model =================
const SOCM={chk:0,g:'',pics:null,raf:0,cvs:[]};
function socPics(){ if(SOCM.pics) return SOCM.pics; try{ SOCM.pics=JSON.parse(localStorage.getItem('heatsix-rakoon-pics')||'{}')||{}; }catch(e){ SOCM.pics={}; } return SOCM.pics; }
function socPicKeep(id,src){ const P=socPics(); P[id]=src; const k=Object.keys(P); while(k.length>12){ delete P[k.shift()]; } try{ localStorage.setItem('heatsix-rakoon-pics',JSON.stringify(P)); }catch(e){ delete P[id]; return false; } return true; }
const SOCCAP=['Just another night in the 6ix.','Views from the 6ix 🏙','No filter. (There\'s a filter.)','Living my best life on Queen West','The city looks different from here','Toronto, I love you. Mostly.','Not stopping. #6ix','Sunday drive 🚗'];
const socFr=()=>fzD().soc.fr.filter(id=>SOCP[id]?socOn(id):true);
const socIsFr=id=>fzD().soc.fr.includes(id);
// how a post of yours is doing: likes so far, and the comments your friends have left by now
function socPostStats(p,now){ const age=Math.max(0,now-p[1]), base=20+fzHash(p[0])%180+socFr().length*14, likes=Math.floor(base*(1-Math.exp(-age/240))+(age>30?1:0)), cm=[];
  for(const f of socFr()){ const P=SOCP[f]; if(!P||!P.v||!P.v.length) continue; const h=fzHash(p[0]+'|'+f); if(h%5<2) continue; const at=25+h%420; if(age>=at) cm.push([f,P.v[h%P.v.length],p[1]+at]); }
  for(const n of fzD().soc.pl) { const h=fzHash(p[0]+'|'+n); if(h%3===0){ const at=40+h%300; if(age>=at) cm.push(['@'+n,['nice','🔥','where is this','lol'][h%4],p[1]+at]); } }
  return {likes,cm:cm.sort((a,b)=>a[2]-b[2])}; }
function socPost(src,cap){ const D=fzD().soc, id='p'+Math.round(fzMT())+'_'+(fzHash(String(Math.random()))%1000); cap=String(cap||'').replace(/\s+/g,' ').trim().slice(0,70)||SOCCAP[0];
  const ok=src?socPicKeep(id,src):false; D.po.unshift([id,Math.round(fzMT()),cap,ok?1:0]); while(D.po.length>8){ const o=D.po.pop(); const P=socPics(); if(P[o[0]]){ delete P[o[0]]; try{ localStorage.setItem('heatsix-rakoon-pics',JSON.stringify(P)); }catch(e){} } }
  if(D.po.length===1||fzHash(id)%4===0) try{ fzShock('RAKN',1.5,1500,'viral'); }catch(e){} fzSave(); return id; }
// a picture of the game right now, small enough to keep
function socSnap(){ let src=null; try{ src=PHONE_API.takePhoto(); }catch(e){} if(!src) return null; return src; }
function socShrink(src,cb){ const im=new Image(); im.onload=()=>{ const w=320, h=Math.round(w*im.height/im.width), c=document.createElement('canvas'); c.width=w; c.height=h; c.getContext('2d').drawImage(im,0,0,w,h); let out=null; try{ out=c.toDataURL('image/jpeg',.72); }catch(e){} cb(out); }; im.onerror=()=>cb(null); im.src=src; }
function socPhonePhotos(){ try{ const L=JSON.parse(localStorage.getItem('heatsix-photos')||'[]'); return Array.isArray(L)?L.filter(p=>p&&p.src):[]; }catch(e){ return []; } }
// friend requests: one every few minutes from somebody who'd know you (they never come while you're mid-chase)
function socCands(){ const D=fzD().soc; return Object.keys(SOCP).filter(id=>id!=='me'&&socOn(id)&&!SOCP[id].off&&!SOCP[id].priv&&!D.fr.includes(id)&&!D.rq.includes(id)&&!D.no.includes(id)&&!D.ou.some(o=>o[0]===id)); }
function socAccept(id){ const D=fzD().soc; D.rq=D.rq.filter(x=>x!==id); if(!D.fr.includes(id)) D.fr.push(id); fzSave(); }
function socDecline(id){ const D=fzD().soc; D.rq=D.rq.filter(x=>x!==id); if(!D.no.includes(id)) D.no.push(id); }
function socAdd(id){ const D=fzD().soc; if(D.fr.includes(id)||D.ou.some(o=>o[0]===id)) return; if(D.rq.includes(id)){ socAccept(id); return; } D.no=D.no.filter(x=>x!==id); D.ou.push([id,Math.round(fzMT())+20+fzHash(id)%90]); fzSave(); }
function socUnfriend(id){ const D=fzD().soc; D.fr=D.fr.filter(x=>x!==id); D.no.push(id); fzSave(); }
function socPending(){ const D=fzD().soc; return D.rq.filter(socOn).length; }
function socNote(title,text){ try{ HSPhone.notify({app:'rakoon',title,text}); }catch(e){} }
mod({ update(dt){ SOCM.chk+=dt; if(SOCM.chk<5) return; SOCM.chk=0; if(CUT.on) return; const D=fzD().soc, now=fzMT(), g=fzGen(), quiet=SOCM.g!==g; SOCM.g=g;
  if(!D.nt) D.nt=now+120+fzHash('soc'+Math.round(now))%180;
  // accepted requests you sent
  for(const o of D.ou.slice()) if(now>=o[1]){ D.ou=D.ou.filter(x=>x!==o); if(SOCP[o[0]]&&!D.fr.includes(o[0])){ D.fr.push(o[0]); if(!quiet) socNote('Rakoon',SOCP[o[0]].nm+' accepted your friend request'); } }
  if(now>=D.nt&&WA.stars===0){ const C=socCands(); D.nt=now+240+fzHash('n'+Math.round(now))%360; if(C.length&&D.rq.length<4){ const story=C.filter(id=>SOCP[id].m==='s'||SOCP[id].m==='o'), id=(story.length?story:C)[0]; D.rq.push(id); if(!quiet) socNote('Rakoon',SOCP[id].nm+' sent you a friend request'); } }
  // new comments on your posts
  if(D.po.length){ let last=null, n=0; for(const p of D.po.slice(0,4)){ for(const c of socPostStats(p,now).cm) if(c[2]>D.seen&&c[2]<=now){ n++; last=c; } } if(n&&!quiet&&last) socNote('Rakoon',`${SOCP[last[0]]?SOCP[last[0]].nm:last[0]}: ${last[1]}`); }
  D.seen=now; } });
// the feed: friends' clips first, then everyone, a different order every so often
function socFeed(){ const D=fzD().soc, sh=Math.floor(fzMT()/600), L=SOCC.filter(socSeen).map(c=>({c,s:(D.fr.includes(c.by)?-1000:0)+fzHash(c.id+sh)%997})); return L.sort((a,b)=>a.s-b.s).map(o=>o.c); }
const socLiked=id=>!!fzD().soc.lk[id];
function socLike(id){ const L=fzD().soc.lk; if(L[id]) delete L[id]; else { L[id]=1; const k=Object.keys(L); if(k.length>40) delete L[k[0]]; } return !!L[id]; }
const socN=n=>n>=1e6?(n/1e6).toFixed(1)+'M':n>=1e4?Math.round(n/1e3)+'K':n>=1e3?(n/1e3).toFixed(1)+'K':String(n);
function socClipLikes(c){ return c.L+Math.floor(fzMT()/30)%97*(c.L>1e4?7:1)+(socLiked(c.id)?1:0); }

// ================= canvases that play while you can see them (the phone app) =================
function socMount(root){ SOCM.cvs=[...root.querySelectorAll('canvas[data-soc]')].map(cv=>({cv,box:cv.closest('.hsp-scroll')||root,k:cv.dataset.soc,t:fzHash(cv.dataset.soc)%5,on:cv.dataset.play!=='0'})); for(const o of SOCM.cvs) socDraw(o.cv,o.k,o.t);
  if(SOCM.raf||!SOCM.cvs.length) return; let last=performance.now();
  const loop=now=>{ const dt=Math.min(.1,(now-last)/1000); last=now; let alive=0;
    for(const o of SOCM.cvs){ if(!o.cv.isConnected) continue; alive++; if(!o.on) continue; const r=o.cv.getBoundingClientRect(), b=o.box.getBoundingClientRect(); if(r.bottom<b.top||r.top>b.bottom||!r.width) continue; o.t+=dt; socDraw(o.cv,o.k,o.t); }
    if(!alive||!(window.HSPhone&&HSPhone.isOpen())){ SOCM.raf=0; SOCM.cvs=[]; return; } SOCM.raf=requestAnimationFrame(loop); };
  SOCM.raf=requestAnimationFrame(loop); }

// ================= what the phone app asks for =================
PHONE_API.rakoon=function(op,a,b){ const D=fzD().soc, now=fzMT();
  switch(op){
    case 'feed': return socFeed().map(c=>({id:c.id,by:c.by,nm:SOCP[c.by].nm,h:SOCP[c.by].h,c:SOCP[c.by].c,k:c.k,cap:c.cap,likes:socN(socClipLikes(c)),liked:socLiked(c.id),cm:c.cm.length+(socLiked(c.id)?0:0)}));
    case 'clip': { const c=socClip(a); if(!c) return null; return {id:c.id,by:c.by,nm:SOCP[c.by].nm,h:SOCP[c.by].h,c:SOCP[c.by].c,k:c.k,cap:c.cap,likes:socN(socClipLikes(c)),liked:socLiked(c.id),cm:c.cm.filter(m=>socOn(m[0])||!SOCP[m[0]]||SOCP[m[0]].m==='b').map(m=>({nm:SOCP[m[0]]?SOCP[m[0]].nm:m[0],c:SOCP[m[0]]?SOCP[m[0]].c:'#666',t:m[1]}))}; }
    case 'like': return socLike(a);
    case 'friends': return {fr:socFr().map(id=>({id,nm:SOCP[id].nm,h:SOCP[id].h,c:SOCP[id].c,bio:SOCP[id].bio||''})).concat(D.pl.map(n=>({id:'@'+n,nm:n,h:'player',c:'#ff7a1a',bio:'Online player'}))),
      rq:D.rq.filter(socOn).map(id=>({id,nm:SOCP[id].nm,h:SOCP[id].h,c:SOCP[id].c,bio:SOCP[id].bio||''})),
      may:socCands().slice(0,4).map(id=>({id,nm:SOCP[id].nm,h:SOCP[id].h,c:SOCP[id].c,bio:SOCP[id].bio||'',sent:false})).concat(D.ou.filter(o=>SOCP[o[0]]).map(o=>({id:o[0],nm:SOCP[o[0]].nm,h:SOCP[o[0]].h,c:SOCP[o[0]].c,bio:'Request sent',sent:true}))),
      net:socNet().filter(n=>!D.pl.includes(n))};
    case 'accept': socAccept(a); return true;
    case 'decline': socDecline(a); return true;
    case 'add': if(String(a).startsWith('@')){ const n=String(a).slice(1); if(!D.pl.includes(n)){ D.pl.push(n); if(D.pl.length>10) D.pl.shift(); fzSave(); } return true; } socAdd(a); return true;
    case 'me': return D.po.map(p=>{ const s=socPostStats(p,now); return {id:p[0],cap:p[2],src:p[3]?socPics()[p[0]]||null:null,likes:s.likes,n:s.cm.length,cm:s.cm.slice(-4).map(c=>({nm:SOCP[c[0]]?SOCP[c[0]].nm:c[0],c:SOCP[c[0]]?SOCP[c[0]].c:'#ff7a1a',t:c[1]})),ago:fzAgo(p[1])}; });
    case 'photos': return socPhonePhotos().slice(0,9).map(p=>({id:p.id,src:p.src}));
    case 'post': { const src=a, cap=b||SOCCAP[Math.floor(Math.random()*SOCCAP.length)]; if(src&&src.length>60000){ socShrink(src,s=>{ socPost(s,cap); }); return true; } socPost(src,cap); return true; }
    case 'snap': return socSnap();
    case 'caps': return SOCCAP.slice();
    case 'mount': socMount(a); return true;
    case 'badge': return socPending(); }
  return null; };
// other players in this online session (you can add them as friends)
function socNet(){ try{ const N=typeof HN==='function'?HN():null; if(!N||!N.on) return []; return [...N.roster.values()].filter(p=>p.id!==N.me&&p.name).map(p=>String(p.name).slice(0,20)); }catch(e){ return []; } }

// ================= rakoon.6ix: the website =================
const RKQ={cap:null,pick:null,snap:null,txt:''};
const RKLOGO='<svg viewBox="0 0 40 40" class="rk-mark"><rect width="40" height="40" rx="11" fill="#16171c"/><path d="M11 15l-2-7 7 4M29 15l2-7-7 4" fill="#9aa0a8"/><ellipse cx="20" cy="22" rx="12" ry="10" fill="#9aa0a8"/><path d="M9.6 20.5c3-3.2 6.6-2.8 8.4.2h4c1.8-3 5.4-3.4 8.4-.2-1.3 3.8-5.4 4.8-8 2.6L20 24l-2.4-.9c-2.6 2.2-6.7 1.2-8-2.6z" fill="#16171c"/><circle cx="15.5" cy="21" r="1.6" fill="#fff"/><circle cx="24.5" cy="21" r="1.6" fill="#fff"/><circle cx="20" cy="27" r="1.8" fill="#16171c"/></svg>';
function rkSide(on){ const D=fzD().soc, n=socPending(); return `<aside class="rk-nav">${fzA('rakoon.6ix',RKLOGO+'<b>rakoon</b>','rk-logo')}${[['','For you','▶'],['friends','Friends','☺'],['me','Your posts','◉'],['new','New post','+']].map(N=>fzA('rakoon.6ix'+(N[0]?'/'+N[0]:''),`<i>${N[2]}</i><span>${N[1]}</span>${N[0]==='friends'&&n?`<em>${n}</em>`:''}`,'rk-ni'+(on===N[0]?' on':''))).join('')}
  <div class="rk-me">${socAv('me',34)}<div><b>${ONL.on?'You':'Dev Okafor'}</b><small>@${ONL.on?'you':'dev.drives'} · ${socFr().length+D.pl.length} friends</small></div></div></aside>`; }
function rkClipCard(c,big){ return `<div class="rk-clip${big?' big':''}"><div class="rk-cvw">${fzA('rakoon.6ix/v/'+c.id,`<canvas width="${big?432:288}" height="${big?540:360}" data-rk="${c.k}"></canvas>`,'rk-cva')}<div class="rk-side">${fzB(()=>{ socLike(c.id); },`<i>${socLiked(c.id)?'♥':'♡'}</i><small>${socN(socClipLikes(c))}</small>`,'rk-act'+(socLiked(c.id)?' on':''))}${fzA('rakoon.6ix/v/'+c.id,`<i>💬</i><small>${c.cm.length}</small>`,'rk-act')}</div></div>
  <div class="rk-cap">${fzA('rakoon.6ix/u/'+c.by,socAv(c.by,28)+`<b>${fzE(SOCP[c.by].nm)}</b><small>@${fzE(SOCP[c.by].h)}</small>`,'rk-by')}<p>${fzE(c.cap)}</p></div></div>`; }
function rkAfter(root){ for(const cv of root.querySelectorAll('canvas[data-rk]')){ fzAnim(cv,(x,w,h,t)=>socDraw(cv,cv.dataset.rk,t+fzHash(cv.dataset.rk)%5)); } }
function rkPeople(L,btn){ return L.map(id=>{ const p=SOCP[id]; return `<div class="rk-pp">${fzA('rakoon.6ix/u/'+id,socAv(id,40)+`<div><b>${fzE(p.nm)}</b><small>@${fzE(p.h)}</small></div>`,'rk-ppa')}${btn(id)}</div>`; }).join(''); }
fzSite('rakoon.6ix',{nm:'Rakoon',short:'Rakoon',col:'#16171c',fav:'<svg viewBox="0 0 24 24"><path d="M6 9L5 4.5l4 2.4M18 9l1-4.5-4 2.4" fill="#9aa0a8"/><ellipse cx="12" cy="13" rx="7.4" ry="6.2" fill="#9aa0a8"/><path d="M5.4 12.2c1.8-2 3.9-1.7 5 .1h3.2c1.1-1.8 3.2-2.1 5-.1-.8 2.3-3.2 2.9-4.8 1.6l-1.8.6-1.8-.6c-1.6 1.3-4 .7-4.8-1.6z" fill="#16171c"/></svg>',desc:'Short clips, long scrolls. Raccoons, geese, streetcars and your friends.',
  page(path){ const seg=path.split('/'), D=fzD().soc, now=fzMT();
    if(seg[0]==='v'){ const c=socClip(seg[1]); if(!c||!socSeen(c)) return null; const F=socFeed(), i=F.indexOf(c), nx=F[(i+1)%F.length];
      return {t:SOCP[c.by].nm+' on Rakoon',cls:'rk',h:`<div class="rk-app">${rkSide('')}<main class="rk-main rk-one">${rkClipCard(c,true)}<div class="rk-cms"><h3>${c.cm.length} comments</h3>${c.cm.map(m=>`<div class="rk-cm">${socAv(m[0],30)}<div><b>${fzE(SOCP[m[0]]?SOCP[m[0]].nm:m[0])}</b><p>${fzE(m[1])}</p></div></div>`).join('')}
        ${fzB(()=>{ const ca=document.querySelector('#fzS canvas[data-rk]'); const A=FZ.anims.find(a=>a.cv===ca); if(A){ A.on=!A.on; A.drawn=false; fzMsg(A.on?'Playing':'Paused'); } return 'keep'; },'⏯ Play / pause','rk-btn')}${nx&&nx!==c?fzA('rakoon.6ix/v/'+nx.id,'Next clip ›','rk-btn dark'):''}</div></main></div>`,after:rkAfter}; }
    if(seg[0]==='u'){ const id=seg[1], p=SOCP[id]; if(!p||id==='me'||!socOn(id)) return null; const clips=SOCC.filter(c=>c.by===id), fr=D.fr.includes(id), sent=D.ou.some(o=>o[0]===id), rq=D.rq.includes(id);
      return {t:p.nm+' (@'+p.h+') · Rakoon',cls:'rk',h:`<div class="rk-app">${rkSide('')}<main class="rk-main"><div class="rk-prof">${socAv(id,92)}<div><h1>${fzE(p.nm)}</h1><small>@${fzE(p.h)}</small><p>${p.priv?'This account is private. It posts chess moves, allegedly.':fzE(p.bio||'')}</p>
        ${p.off?'<span class="rk-off">✔ Official account</span>':fr?fzB(()=>{ socUnfriend(id); fzMsg('Unfriended '+p.nm); },'Friends ✓ · unfriend','rk-btn'):rq?fzB(()=>{ socAccept(id); fzMsg('You and '+p.nm+' are friends now'); },'Accept friend request','rk-btn go'):sent?'<span class="rk-off">Request sent</span>':p.priv?'':fzB(()=>{ socAdd(id); fzMsg('Friend request sent to '+p.nm); },'Add friend','rk-btn go')}</div></div>
        <div class="rk-grid">${clips.map(c=>fzA('rakoon.6ix/v/'+c.id,`<canvas width="216" height="270" data-rk="${c.k}"></canvas><small>♥ ${socN(socClipLikes(c))}</small>`,'rk-tile')).join('')||'<p class="rk-dim">No clips yet.</p>'}</div></main></div>`,after:rkAfter}; }
    if(seg[0]==='friends'){ const net=socNet().filter(n=>!D.pl.includes(n)), may=socCands().slice(0,6);
      return {t:'Friends · Rakoon',cls:'rk',every:6,h:`<div class="rk-app">${rkSide('friends')}<main class="rk-main"><h2>Friend requests</h2>${D.rq.filter(socOn).length?rkPeople(D.rq.filter(socOn),id=>fzB(()=>{ socAccept(id); fzMsg('You and '+SOCP[id].nm+' are friends now'); },'Accept','rk-btn go')+fzB(()=>{ socDecline(id); },'Not now','rk-btn')):'<p class="rk-dim">No requests right now. They come in over time.</p>'}
        ${net.length?`<h2>In your session</h2>${net.map(n=>`<div class="rk-pp"><div class="rk-ppa"><i class="soc-av" style="background:#ff7a1a">${fzE(n[0].toUpperCase())}</i><div><b>${fzE(n)}</b><small>Online now</small></div></div>${fzB(()=>{ D.pl.push(n); if(D.pl.length>10) D.pl.shift(); fzSave(); fzMsg('Added '+n); },'Add','rk-btn go')}</div>`).join('')}`:''}
        <h2>Your friends · ${socFr().length+D.pl.length}</h2>${rkPeople(socFr(),id=>fzA('rakoon.6ix/u/'+id,'Profile','rk-btn'))}${D.pl.map(n=>`<div class="rk-pp"><div class="rk-ppa"><i class="soc-av" style="background:#ff7a1a">${fzE(n[0].toUpperCase())}</i><div><b>${fzE(n)}</b><small>Online player</small></div></div></div>`).join('')}${!socFr().length&&!D.pl.length?'<p class="rk-dim">No friends yet. Add some below.</p>':''}
        ${may.length?`<h2>People you may know</h2>${rkPeople(may,id=>fzB(()=>{ socAdd(id); fzMsg('Friend request sent to '+SOCP[id].nm); },'Add friend','rk-btn go'))}`:''}${D.ou.length?`<p class="rk-dim">Waiting on: ${D.ou.filter(o=>SOCP[o[0]]).map(o=>fzE(SOCP[o[0]].nm)).join(', ')}</p>`:''}</main></div>`}; }
    if(seg[0]==='me'){ const L=D.po;
      return {t:'Your posts · Rakoon',cls:'rk',every:5,h:`<div class="rk-app">${rkSide('me')}<main class="rk-main"><h2>Your posts</h2>${L.map(p=>{ const s=socPostStats(p,now), src=p[3]?socPics()[p[0]]:null; return `<div class="rk-post"><div class="rk-ph">${src?`<img src="${src}" alt="">`:'<div class="rk-noimg">📷</div>'}</div><div><p class="rk-pc">${fzE(p[2])}</p><small>${fzAgo(p[1])} · ♥ ${s.likes} · 💬 ${s.cm.length}</small>
        ${s.cm.slice(-5).map(c=>`<div class="rk-cm sm">${SOCP[c[0]]?socAv(c[0],24):'<i class="soc-av" style="background:#ff7a1a;width:24px;height:24px">P</i>'}<div><b>${fzE(SOCP[c[0]]?SOCP[c[0]].nm:c[0])}</b><p>${fzE(c[1])}</p></div></div>`).join('')}</div></div>`; }).join('')||`<div class="rk-empty"><p>You haven't posted yet.</p>${fzA('rakoon.6ix/new','Make your first post','rk-btn go')}</div>`}</main></div>`}; }
    if(seg[0]==='new'){ const ph=socPhonePhotos().slice(0,8), cap=RKQ.cap==null?0:RKQ.cap, cur=RKQ.snap||(RKQ.pick!=null&&ph[RKQ.pick]?ph[RKQ.pick].src:null);
      return {t:'New post · Rakoon',cls:'rk',h:`<div class="rk-app">${rkSide('new')}<main class="rk-main"><h2>New post</h2><div class="rk-new"><div class="rk-prev">${cur?`<img src="${cur}" alt="">`:'<div class="rk-noimg">📷<small>Pick a photo</small></div>'}</div><div>
        <h4>1 · A picture</h4><div class="rk-phs">${fzB(()=>{ const s=socSnap(); if(!s){ fzMsg('The camera didn\'t work. Try again.'); return false; } socShrink(s,o=>{ RKQ.snap=o; RKQ.pick=null; if(FZ.on) fzRender(true); }); fzMsg('Snapped!'); return 'keep'; },'📸 Snap the view','rk-btn')}${ph.map((p,i)=>fzB(()=>{ RKQ.pick=i; RKQ.snap=null; },`<img src="${p.src}" alt="">`,'rk-pick'+(RKQ.pick===i&&!RKQ.snap?' on':''))).join('')}</div>${ph.length?'':'<p class="rk-dim">Photos you take with the phone\'s Camera show up here too.</p>'}
        <h4>2 · A caption</h4><div class="rk-caps">${SOCCAP.map((c,i)=>fzB(()=>{ RKQ.cap=i; RKQ.txt=''; },fzE(c),'rk-cap1'+(cap===i&&!RKQ.txt?' on':''))).join('')}</div>${fzI('…or write your own (keyboard)',v=>{ RKQ.txt=v.slice(0,70); },'rk-in',RKQ.txt)}
        ${fzB(()=>{ socPost(cur,RKQ.txt||SOCCAP[cap]); RKQ.snap=null; RKQ.pick=null; RKQ.txt=''; fzMsg('Posted! Your friends will see it soon.'); fzRedirect('rakoon.6ix/me'); return 'quiet'; },'Post it','rk-btn go big')}</div></div></main></div>`}; }
    const F=socFeed(), n=socPending();
    return {t:'Rakoon · For you',cls:'rk',h:`<div class="rk-app">${rkSide('')}<main class="rk-main rk-feed">${n?fzA('rakoon.6ix/friends',`☺ ${n} friend request${n>1?'s':''} waiting`,'rk-banner'):''}${F.map(c=>rkClipCard(c)).join('')}</main>
      <aside class="rk-right"><h3>Trending</h3>${['#raccoon','#goose','#504','#6ix','#subway','#grindsix','#reliefline'].map(t=>`<span class="rk-tag">${t}</span>`).join('')}<h3>Suggested</h3>${rkPeople(socCands().slice(0,3),id=>fzB(()=>{ socAdd(id); fzMsg('Friend request sent'); },'Add','rk-btn go sm'))}</aside></div>`,after:rkAfter}; },
  idx(){ return SOCC.filter(socSeen).map(c=>({u:'rakoon.6ix/v/'+c.id,t:SOCP[c.by].nm+' on Rakoon: '+c.cap,d:'Watch the clip on Rakoon.',k:'video clip social'})).concat([{u:'rakoon.6ix/friends',t:'Rakoon · friends',d:'Friend requests and people you may know.',k:'social friends'}]); }});
fzCss(`
.rk{background:#0f1014;color:#f1f1f3}.rk-app{display:grid;grid-template-columns:220px 1fr 240px;min-height:100%}
.rk-nav{padding:16px 12px;border-right:1px solid #22242b;display:flex;flex-direction:column;gap:4px;position:sticky;top:0;align-self:start;height:100%}
.rk-logo{display:flex;align-items:center;gap:10px;padding:4px 8px 16px}.rk-mark{width:34px;height:34px}.rk-logo b{font:900 24px Archivo;letter-spacing:-.03em}
.rk-ni{display:flex;align-items:center;gap:12px;padding:11px 12px;border-radius:10px;font:700 15px Archivo;color:#c9cad2}.rk-ni i{width:22px;text-align:center;font-style:normal}.rk-ni.on,.rk-ni:hover{background:#1d1f26;color:#fff}.rk-ni.on i{color:#ff7a1a}.rk-ni em{margin-left:auto;padding:1px 7px;border-radius:9px;background:#ff3b5c;font:800 11px/1.5 Archivo;font-style:normal;color:#fff}
.rk-me{margin-top:18px;display:flex;gap:10px;align-items:center;padding:10px;border-radius:12px;background:#17181e}.rk-me small{display:block;color:#8a8c96;font-size:12px}
.soc-av{display:inline-flex;align-items:center;justify-content:center;flex:none;width:36px;height:36px;border-radius:50%;font:800 13px Archivo;font-style:normal;color:#fff;box-shadow:0 0 0 2px #0f1014}
.rk-main{padding:18px 26px 30px;min-width:0}.rk-main h2{font:900 20px Archivo;margin:18px 0 10px!important}.rk-main h2:first-child{margin-top:0!important}
.rk-feed{display:flex;flex-direction:column;align-items:center;gap:26px}.rk-banner{padding:10px 16px;border-radius:20px;background:#ff3b5c;font:800 14px Archivo;color:#fff!important}
.rk-clip{width:340px}.rk-clip.big{width:auto;display:grid;grid-template-columns:auto 1fr;gap:20px}.rk-cvw{position:relative;display:flex;gap:10px;align-items:flex-end}.rk-cva{display:block;border-radius:14px;overflow:hidden;box-shadow:0 10px 30px rgba(0,0,0,.5)}.rk-cva canvas{display:block;width:288px;height:360px}
.rk-clip.big .rk-cva canvas{width:432px;height:540px}
.rk-side{display:flex;flex-direction:column;gap:12px;padding-bottom:6px}.rk-act{display:flex;flex-direction:column;align-items:center;gap:2px;color:#fff!important}.rk-act i{width:44px;height:44px;border-radius:50%;background:#22242b;display:flex;align-items:center;justify-content:center;font-style:normal;font-size:20px}.rk-act.on i{color:#ff3b5c}.rk-act small{font:700 11.5px Archivo;color:#c9cad2}
.rk-cap{padding:10px 2px 0;max-width:300px}.rk-clip.big .rk-cap{grid-column:1;max-width:432px}.rk-by{display:flex;align-items:center;gap:8px}.rk-by b{font:800 14px Archivo}.rk-by small{color:#8a8c96}.rk-cap p{margin-top:6px!important;font-size:14px;color:#e1e1e6}
.rk-one{display:grid;grid-template-columns:auto 1fr;gap:24px;align-items:start}.rk-one .rk-clip.big{display:block}.rk-cms h3{font:800 16px Archivo;margin-bottom:10px!important}
.rk-cm{display:flex;gap:10px;align-items:flex-start;padding:8px 0;border-bottom:1px solid #1d1f26}.rk-cm b{font:800 13.5px Archivo}.rk-cm p{margin:2px 0 0!important;font-size:14px;color:#d1d2d8}.rk-cm.sm p{font-size:13px}
.rk-btn{display:inline-block;margin:10px 8px 0 0;padding:9px 16px!important;border-radius:20px!important;background:#22242b!important;color:#fff!important;font:800 13.5px Archivo!important}.rk-btn.go{background:#ff3b5c!important}.rk-btn.dark{background:#000!important}.rk-btn.big{padding:13px 26px!important;font-size:16px!important}.rk-btn.sm{padding:6px 12px!important;margin:0!important}
.rk-prof{display:flex;gap:22px;align-items:center;margin-bottom:22px}.rk-prof h1{font:900 28px Archivo}.rk-prof small{color:#8a8c96}.rk-prof p{margin-top:6px!important;color:#d1d2d8;max-width:520px}.rk-off{display:inline-block;margin-top:10px;font:700 13px Archivo;color:#7fd8ff}
.rk-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:10px}.rk-tile{position:relative;display:block;border-radius:10px;overflow:hidden}.rk-tile canvas{display:block;width:100%;height:auto;aspect-ratio:4/5}.rk-tile small{position:absolute;left:8px;bottom:6px;font:800 12px Archivo;text-shadow:0 1px 3px #000}
.rk-pp{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:8px 0;border-bottom:1px solid #1d1f26}.rk-ppa{display:flex;align-items:center;gap:10px}.rk-ppa b{display:block;font:800 14px Archivo}.rk-ppa small{color:#8a8c96;font-size:12px}.rk-pp .rk-btn{margin-top:0}
.rk-dim{color:#8a8c96;font-size:13.5px}.rk-right{padding:18px 16px;border-left:1px solid #22242b}.rk-right h3{font:800 12px Archivo;letter-spacing:.12em;text-transform:uppercase;color:#8a8c96;margin:6px 0 10px!important}.rk-tag{display:inline-block;margin:0 6px 6px 0;padding:5px 10px;border-radius:14px;background:#1d1f26;font:700 12.5px Archivo}
.rk-post{display:grid;grid-template-columns:220px 1fr;gap:16px;padding:14px;margin-bottom:12px;border-radius:14px;background:#17181e}.rk-ph img,.rk-prev img{display:block;width:100%;border-radius:10px}.rk-noimg{display:flex;flex-direction:column;align-items:center;justify-content:center;aspect-ratio:16/10;border-radius:10px;background:#22242b;font-size:34px}.rk-noimg small{font:700 12px Archivo;color:#8a8c96}
.rk-pc{font:700 15px Archivo}.rk-post>div>small{display:block;color:#8a8c96;margin:4px 0 8px}
.rk-new{display:grid;grid-template-columns:300px 1fr;gap:22px}.rk-new h4{font:800 13px Archivo;letter-spacing:.06em;text-transform:uppercase;color:#8a8c96;margin:4px 0 8px!important}.rk-phs{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-bottom:12px}.rk-phs .rk-btn{margin:0!important}
.rk-pick{width:78px;height:50px;border-radius:8px!important;overflow:hidden;box-shadow:0 0 0 2px #22242b}.rk-pick img{width:100%;height:100%;object-fit:cover;display:block}.rk-pick.on{box-shadow:0 0 0 3px #ff3b5c}
.rk-caps{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:10px}.rk-cap1{padding:7px 12px!important;border-radius:16px!important;background:#1d1f26!important;color:#e1e1e6!important;font:600 13px Archivo!important}.rk-cap1.on{background:#ff3b5c!important;color:#fff!important}
.rk-in{width:100%;padding:10px 14px;border-radius:10px;border:0;background:#1d1f26;color:#fff;font:500 14px Archivo}.rk-empty{padding:30px;text-align:center;background:#17181e;border-radius:14px}
.rk .fzf{outline-color:#ff3b5c!important;box-shadow:0 0 0 6px rgba(255,59,92,.18)}
@media (max-width:1150px){.rk-app{grid-template-columns:190px 1fr}.rk-right{display:none}.rk-grid{grid-template-columns:repeat(3,1fr)}}
`);
