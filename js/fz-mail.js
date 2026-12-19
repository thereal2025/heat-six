// Heat Six · Email. One inbox for the phone's Email app and for Coldmail, the webmail site in Firesox: messages from the people in
// the story (as you get to know them), receipts for what you buy online, the emails the story sends, newsletters and some spam.
// The save keeps only a few small notes (what you've read, deleted, bought); the letters themselves are rebuilt from the story.

// ================= who writes to you =================
// story: emails from people you know, once the story gets there (w: when · f: from · s: subject · b: the letter)
const FZMS=[
  {k:'cold',w:()=>true,f:'Coldmail Team <hello@coldmail.6ix>',s:'Welcome to Coldmail, Dev',b:()=>`Hi Dev,\n\nWelcome to Coldmail, the 6ix's coldest email. Your inbox is ready, your password is "password1" (please change it), and your storage is unlimited* (*15 MB).\n\nTips:\n· Star nothing. We don't have stars.\n· Receipts for things you buy online show up here.\n· The phone's Email app and this inbox are the same inbox.\n\nStay frosty,\nThe Coldmail Team`},
  {k:'hop1',w:()=>!!STORY.bs,f:'Hopper Driver Support <drivers@hopper.app>',s:'Your weekly summary',b:()=>`Hi Dev,\n\nHere's your week on Hopper.\n\nRides: ${3+(fzHash(String(STORY.done))%9)}\nRating: 4.${61+(fzHash('r'+Object.keys(STORY.ids||{}).length)%30)} ★\nCompliments: "Smells fine." "Drove like he was being chased."\n\nReminder: passengers' belongings left in your vehicle must be returned through the app. Please do not open duffel bags.\n\nDrive. Earn. Smile.\nHopper`},
  {k:'mom1',w:()=>!!STORY.bs,f:'Mom <becky.okafor@coldmail.6ix>',s:'FW: FW: FW: raccoons can open the NEW bins!!!',b:()=>`Dev, look at this. Mrs. Chen sent it. Be careful taking out the garbage.\n\nAlso call your mother.\n\nLove, Mom\n\nSent from my phone\n\n---------- Forwarded message ----------\nTHEY HAVE FIGURED OUT THE LATCH. SEND THIS TO 10 PEOPLE YOU LOVE OR YOUR BIN WILL BE NEXT. THIS IS NOT A JOKE. MY NEIGHBOUR'S COUSIN IS A CITY WORKER.`},
  {k:'kyle',w:()=>stDone('stars'),f:'Kyle · Relief Line Residences <kyle@gagedevelopments.6ix>',s:'Great chatting in your car, Dev!',b:()=>`Dev!\n\nKyle here, from the back seat on King Street. Just wanted to follow up on our convo about getting you OUT of that basement and INTO the dream.\n\nRelief Line Residences: 1,100 suites, steps from the new subway station (opening soon). One-bedrooms from $899,000. Locker extra. Parking extra. Light extra.\n\nI've attached nothing because the floor plans are "confidential". Let's grab a coffee!\n\nKyle\nSenior Dream Consultant · Gage Developments`},
  {k:'mom2',w:()=>stDone('becky'),f:'Mom <becky.okafor@coldmail.6ix>',s:'the big man',b:()=>`Dev,\n\nThe big polite man came back today and bought every bag of ketchup chips. He said it was for "the team". He paid in coins. He fixed the door bell. I don't know what is going on but I made him a plate.\n\nWho is this man.\n\nMom\n\nSent from my phone`},
  {k:'goose1',w:()=>stDone('brawl'),f:'Gordie MacIsaac <goose@thedrunkengoose.6ix>',s:'thursday',b:()=>`Hi Dev its Goose\n\nsorry for the caps earlier my thumbs are big. Thursday league is at the rink behind Trinity Bellwoods. bring your own stick we are short sticks. Tiny says hi. Tiny says sorry about your eyebrow.\n\nfirst round at the Goose is on me after\n\nyour friend\nGoose\n\nsent from Goose's phone (very small)`},
  {k:'mari1',w:()=>stDone('sixty'),f:'Mari Vega <mari@colourandchrome.6ix>',s:'Your car',b:()=>`Dev.\n\nNo charge for the work. Don't make it weird.\n\nThe noise was the heat shield, a bolt, and a squirrel's whole winter plan. I put in a better engine while I was in there because I could hear it crying.\n\nDon't take it to a car wash. The brushes are a crime.\n\n- M`},
  {k:'rook1',w:()=>stDone('gambit'),f:'R. Kowalczyk',s:'e5',b:()=>`Good.\n\nYou moved when you were told and not before. Most people can't.\n\nDon't call this address. It doesn't exist.\n\nR.K.`},
  {k:'rook2',w:()=>stDone('rocket'),f:'R. Kowalczyk',s:'Nf3',b:()=>`Your share is counted. It is correct. I counted twice. Mari counted three times.\n\nThe streetcar is back in the yard. Nobody knows which one. Neither do I.\n\nNext move is not yours to make yet.\n\nR.K.`},
  {k:'wren1',w:()=>stDone('record'),f:'Wren Okafor <wren@cp6news.ca>',s:'Good pictures',b:()=>`Dev,\n\nYou have a steady hand for somebody who drives like that.\n\nThe radio-off cop is real, and he isn't alone. I can't print it yet. When I can, it goes on the front page and you'll be "a source".\n\nDelete this. Actually, don't. I want a record.\n\n- W`},
  {k:'rico1',w:()=>stDone('rate'),f:'Rico <ricoricorico@coldmail.6ix>',s:'cuz',b:()=>`cuz!!! told u it was 10 min. it was 40 min. cousin rate means i owe u lunch. it does NOT mean i'm paying for lunch. thats the cousin part.\n\nalso if anybody asks we were at a movie\n\nRICO`},
  {k:'mom3',w:()=>stDone('air'),f:'Mom <becky.okafor@coldmail.6ix>',s:'Sunday',b:()=>`Dev,\n\nSunday dinner. Both of you. I mean it.\n\nI am making the jollof the way your father liked it. Bring nothing. If you bring something I will be offended. If you bring nothing I will also be offended. That is how it is.\n\nMom\n\nSent from my phone`},
  {k:'wren2',w:()=>stDone('serve'),f:'Wren Okafor <wren@cp6news.ca>',s:'9 million',b:()=>`The tape has nine million plays.\n\nThe chief called it "a regrettable choice of words". The choice of words was "accidents happen." I'm told the cottage is being returned.\n\nThank you. I don't say that a lot. Mom says I should say it more.\n\n- W`},
  {k:'kyle2',w:()=>stDone('soon'),f:'Relief Line Residences <vip@gagedevelopments.6ix>',s:'FINAL RELEASE: the station is (almost) here!',b:()=>`Dear valued future owner,\n\nGreat news! The Relief Line station beneath Relief Line Residences is opening soon. (Since 2017, it has always been opening soon. That's commitment.)\n\nFinal release suites: from $1,149,000. Hard hats provided at the presentation centre. Please don't go below the second level of the site. There is nothing down there.\n\nPreston Gage\nFounder, Gage Developments`},
  {k:'goose2',w:()=>stDone('boom'),f:'Gordie MacIsaac <goose@thedrunkengoose.6ix>',s:'re: the noise',b:()=>`Hi Dev its Goose\n\nThe news said it was probably a goose. That is a little bit true. I want to say thank you and also sorry to the fish.\n\nthe Goose is closed Tuesday for "renovations" (eyebrows)\n\nyour friend\nGoose`},
  {k:'end1',w:()=>stDone('fare')&&STORY.f.end===1,f:'Mom <becky.okafor@coldmail.6ix>',s:'the train',b:()=>`Dev,\n\nI rode your father's train today. It was six minutes late. I stood on the platform and I cried and a man from the city gave me a tissue with a logo on it.\n\nHis name is on a wall down there now. Come see it with me.\n\nMom\n\nSent from my phone`},
  {k:'end2',w:()=>stDone('fare')&&STORY.f.end===2,f:'no-reply@anon-mail',s:'(no subject)',b:()=>`Your account has been closed.\n\nThis address will not be monitored.\n\nThis message will not be repeated.`},
  {k:'hop2',w:()=>stDone('shift'),f:'Hopper Driver Support <drivers@hopper.app>',s:'You\'re a Night Owl!',b:()=>`Congratulations, Dev!\n\nYou completed a Hopper night shift. You've earned the Night Owl badge, which appears next to your name and does nothing.\n\nBonus tip: riders tip more when the car doesn't smell like a duffel bag of money.\n\nDrive. Earn. Smile.\nHopper`}];
// online: the crew's messages (the same characters, the online story)
const FZMO=[
  {k:'o_rook',f:'Rook',s:'Work',b:()=>`Got jobs if you want them. Open Heist Planner on the laptop and pick one. Preps first, then the big one. Bring people: everyone in the crew gets a cut. Right now you're rank ${onlRank()}, so some of it stays locked until you've proved yourself.`},
  {k:'o_suds',f:'Suds City Laundromat',s:'Still for sale?',w:()=>!BIZ.some(B=>ONL.op.biz[B.id]),b:()=>'The owner wants out. Cash only, keys today. It washes more than clothes, if you take our meaning. Find it on Queen West: it\'s on your map.'},
  {k:'o_safe',f:'Marisol',s:'Your safe',w:()=>BIZ.some(B=>ONL.op.biz[B.id]),b:()=>bizSummary()+' Collect from the safe in person, or sell the washed stock from the Businesses app. A sale gives you 5 minutes to deliver.'},
  {k:'o_cars',f:'Auto Trader 6ix <deals@autotrader6ix.ca>',s:'New arrivals',b:()=>'Fresh stock on the lot. Delivered straight to your garage. Open Firesox and go to autotrader6ix.ca.'+(HOMES[ONL.op.home]?` You have ${ONL.op.cars.length} of ${HOMES[ONL.op.home].slots} spaces used.`:'')},
  {k:'o_os',f:'6ixOS',s:'Welcome to your new laptop',b:()=>'Everything you own, from the couch. Use the arrows to pick an app and Enter to open it. Esc goes back, and shuts the laptop from the desktop. Firesox is the internet: news, shopping, stocks, and your email.'},
  {k:'o_cold',f:'Coldmail Team <hello@coldmail.6ix>',s:'Welcome to Coldmail',b:()=>'Your inbox is ready. Receipts for things you buy online land here, and so do messages from the crew. Storage: unlimited* (*15 MB).'}];
// newsletters and spam: one every ~10 minutes of play, the same for everybody (worked out from the clock)
const FZSPAM=[
  ['Burger Baron <royalty@burgerbaron.6ix>','Your Baron Rewards are about to expire 👑','You have 3 Baron Points. That\'s almost 1% of a free small fries! Visit any Burger Baron in the next 48 hours to keep your crown.','p'],
  ['Pizza Pizzazz <deals@pizzapizzazz.6ix>','2 large 2 topping for the price of 2 large 2 topping','Call 967-1111 (ish) and say the secret word: "Pizzazz". The secret word does nothing, but our phone staff enjoy it.','p'],
  ['LongShot <promos@longshot.bet>','Your $25 FREE BET is waiting','Bet on the Jaybirds tonight! Free bet credited after you lose your first $500. LongShot: the odds are good. Please play responsibly. Terms apply. Terms always apply.','p'],
  ['Prince of Etobicoke <royal.treasury@totallylegit.6ix>','URGENT: inheritance of $4,500,000 CAD','Dearest friend, I am a prince of a small but very rich part of Etobicoke. Kindly send your banking details and $300 in gift cards for the release of my fortune. God bless.','s'],
  ['FleeceBank Security <secure@fleece-bank-login.6ix>','Your account has been LOCKED','Dear customer, unusual activity was found. Click here to unlock your account: fleecebank-secure-login-real.6ix. (FleeceBank will never email you a link. This is not FleeceBank.)','s'],
  ['Iron Six Fitness <coach@ironsix.fit>','Your January self called','He wants to know what happened. Come back to Iron Six this week and your first smoothie is half price. Cancellations by fax only.','p'],
  ['Double-Double Donuts <roll@doubledouble.6ix>','Roll Up The Lid is BACK','Every cup could be a winner. Last year\'s top prize was a boat. This year it\'s a smaller boat. Play at any Double-Double.','p'],
  ['CP6 News <newsletter@cp6news.ca>','The Morning Six: what you need to know','Gardiner lanes closed (again) · Raccoon union talks resume · Condo approved on top of other condo · Jaybirds "cautiously optimistic". Read more at cp6news.ca.','n'],
  ['Six Speed Customs <garage@sixspeed.6ix>','Neon is back in style (it never left)','Underglow, tint, a bigger engine. Bring your ride to Six Speed Customs or Colour & Chrome and drive out a different car. Cops look twice at a new colour, and then they don\'t.','p'],
  ['Daily Bun <tips@dailybun.6ix>','SHOCK: you won\'t BELIEVE this email','It\'s a newsletter. We\'re just as surprised as you. Today: the Bun ranks every Gardiner pothole, and a raccoon that we\'re fairly sure is the mayor.','n'],
  ['Hopper <ride@hopper.app>','Need a ride? 20% off your next 3 trips','Use code HOPIN at checkout. Code not valid in the rain, at night, near the stadium, or on days ending in "y".','p'],
  ['Relief Line Residences <vip@gagedevelopments.6ix>','You\'re INVITED: the VIP pre-pre-launch','Reserve before the public. Before the realtors. Before the building is designed. Deposit only $50,000. Steps from the subway station (opening soon).','p'],
  ['Maple Air <miles@mapleair.6ix>','Your Maple Miles statement','Miles balance: 112. That\'s enough for a seat upgrade to a slightly different seat. Fly Maple Air from Terminal 1 at Pearson.','p'],
  ['Shawarma Sultan <feast@shawarmasultan.6ix>','Garlic sauce. That\'s the email.','Come in tonight. Bring someone who won\'t mind the garlic. Or don\'t, and have it all to yourself.','p'],
  ['Hoser <noreply@hoser.6ix>','New sign-in on a laptop','We noticed a sign-in from a laptop in a basement on Ossington Ave. If this was you, nothing to do. If this wasn\'t you, it was probably you.','n'],
  ['Prize Committee <winner@raccoonlotto.6ix>','CONGRATULATIONS you have won a raccoon','You are the 1,000,000th visitor to our website and you have won one (1) live raccoon. Delivery within 3 to 5 nights. Do not leave the bin open.','s'],
  ['Bay St. Direct <insights@bayst.6ix>','Markets wrap: what moved today','Airlines bumpy, banks steady, LongShot doing LongShot things. See your portfolio and the biggest movers at bayst.6ix. Not financial advice.','n'],
  ['Augusta Bakery <buns@augustabakery.6ix>','Fresh out of the oven: the butter tart report','Runny or firm? Raisins or not? We do both and refuse to take a side. Fresh trays at 7 am and 3 pm. Kensington Market.','p'],
  ['Skyhook Aero <sales@skyhook.aero>','Is it time you owned the sky?','Helicopters, prop planes, business jets and the odd airliner. Delivered to the airport of your choice. Financing not available. Cash only.','p'],
  ['Neon Moose <party@neonmoose.6ix>','This Friday: Hoser Night','Dress code: plaid. Cover: $10 or one Double-Double. DJ Toque on the decks till 3. Our moose is not real, please stop asking.','p']];
const FZSPN=600; // one every 10 minutes of the market clock

// ================= the inbox =================
const FZMC={txt:null,live:[],g:'',chk:0}; // letters the story sent this session · the texts of older ones (this computer)
function fzMailTxt(){ if(FZMC.txt) return FZMC.txt; try{ FZMC.txt=JSON.parse(localStorage.getItem('heatsix-mailtext')||'{}')||{}; }catch(e){ FZMC.txt={}; } return FZMC.txt; }
function fzMailKeep(id,b){ const T=fzMailTxt(); T[id]=String(b||'').slice(0,4000); const k=Object.keys(T); if(k.length>40) delete T[k[0]]; try{ localStorage.setItem('heatsix-mailtext',JSON.stringify(T)); }catch(e){} }
// an email the story (or anything else) sends: into the inbox, with a ping on the phone
function fzMailIn(o){ o=o&&typeof o==='object'?o:{}; const D=fzD(), from=String(o.from||'Unknown sender'), subj=String(o.subject||'(no subject)'), t=Math.round(fzMT()), id='c'+fzHash(from+'|'+subj+'|'+t).toString(36);
  D.mail.cap.unshift([id,from,subj,t]); if(D.mail.cap.length>14) D.mail.cap.length=14; fzMailKeep(id,o.body);
  try{ HSPhone.notify({app:'email',title:from,text:subj}); }catch(e){} return true; }
if(window.HSPhone){ HSPhone.email=function(o){ try{ return fzMailIn(o); }catch(e){ console.warn('mail',e); return false; } }; }
// every email you have right now, newest first: {id,from,subject,body,t,read,cat,del}
function fzMailAll(){ const D=fzD(), M=D.mail, out=[], add=(id,from,subject,body,t,cat)=>out.push({id,from,subject,body,t,cat:cat||'i',read:!!M.r[id],del:M.d[id]|0});
  if(ONL.on&&ONL.op){ for(const m of FZMO){ if(m.w&&!m.w()) continue; let b=''; try{ b=m.b(); }catch(e){ continue; } add(m.k,m.f,m.s,b,M.got[m.k]!==undefined?M.got[m.k]:0); } }
  else { MAILS.forEach((m,i)=>add('m'+(i+1),m.from,m.subject,m.body,-400-i*90,m.from==='Landlord'?'i':'p'));
    for(const m of FZMS){ let ok=false; try{ ok=m.w(); }catch(e){} if(!ok) continue; add('s_'+m.k,m.f,m.s,m.b(),M.got['s_'+m.k]!==undefined?M.got['s_'+m.k]:0); } }
  for(const c of M.cap){ const T=fzMailTxt(); add(c[0],c[1],c[2],T[c[0]]||'(This message is stored on another computer.)',c[3]); }
  for(const r of M.rc) add('r'+r[3]+r[0],r[0]==='car'?'Auto Trader 6ix <receipts@autotrader6ix.ca>':r[0]==='air'?'Skyhook Aero <orders@skyhook.aero>':r[0]==='food'?'Forklift <orders@forklift.6ix>':'Bay St. Direct <trades@bayst.6ix>',
    r[0]==='food'?`Your Forklift order is on its way`:`Receipt: ${r[1]}`,fzRcpt(r),r[3],'r');
  const n1=Math.floor(fzMT()/FZSPN); for(let n=Math.max(0,n1-9);n<=n1;n++){ const S=FZSPAM[(n*7+3)%FZSPAM.length]; add('z'+n,S[0],S[1],S[2],n*FZSPN,S[3]==='s'?'s':'p'); }
  return out.filter(e=>e.del<2).sort((a,b)=>b.t-a.t); }
function fzRcpt(r){ const [k,nm,p,t,x]=r, no='#'+(fzHash(nm+t)%900000+100000);
  if(k==='car') return `Thanks for buying with Auto Trader 6ix!\n\nOrder ${no}\nVehicle: ${nm}\nColour: ${x||'Factory'}\nPrice: ${fzM0(p)}\nFees: $0 (we "forgot")\n\nDelivery: ${ONL.on?'your garage':'the garage beside 212 Ossington Ave'}. The keys are in it. Please don't tell anyone that.\n\nAuto Trader 6ix · Drive it like you stole it. (Legal says we can't say that.)`;
  if(k==='air') return `Thank you for flying with Skyhook Aero.\n\nOrder ${no}\nAircraft: ${nm}\nPrice: ${fzM0(p)}\nDelivered to: ${x||'the airport'}\n\nYour aircraft is fuelled and waiting. Walk up to it and get in. If it gets wrecked or left somewhere silly, our crew tows it back to its stand.\n\nSkyhook Aero · Own the sky. Mind the tower.`;
  if(k==='food') return `Order ${no} · ${nm}\nTotal: ${fzM(p)}\n\nYour courier dropped it straight into your bag. Open your items to eat it.\n\nRate your courier: ★★★★★\nForklift · Food, fast-ish.`;
  return `Order ${no}\n${nm}\nTotal: ${fzM(p)}`; }
function fzReceipt(kind,name,price,extra){ const D=fzD(); D.mail.rc.unshift([kind,name,Math.round(price),Math.round(fzMT()),extra||'']); if(D.mail.rc.length>8) D.mail.rc.length=8;
  try{ HSPhone.notify({app:'email',title:kind==='car'?'Auto Trader 6ix':kind==='air'?'Skyhook Aero':kind==='food'?'Forklift':'Receipt',text:kind==='food'?'Your Forklift order is on its way':'Receipt: '+name}); }catch(e){} }
const fzMailUnread=()=>fzMailAll().filter(e=>!e.read&&!e.del).length;
function fzMailRead(id,v){ const M=fzD().mail; if(v===false) delete M.r[id]; else M.r[id]=1; }
// tidy the notes: forget read and deleted marks for spam that has scrolled away
function fzMailTidy(){ const M=fzD().mail, n0=Math.floor(fzMT()/FZSPN)-10; for(const o of [M.r,M.d]) for(const k in o) if(k[0]==='z'&&+k.slice(1)<n0) delete o[k]; }
// new mail: a ping on the phone the first time it shows up (not for what was already there when you loaded)
mod({ update(dt){ FZMC.chk+=dt; if(FZMC.chk<4) return; FZMC.chk=0; if(CUT.on) return; const M=fzD().mail, L=fzMailAll(), g=fzGen(), quiet=FZMC.g!==g; FZMC.g=g; let n=0, last=null;
  for(const e of L){ if(e.id[0]==='c'||e.id[0]==='r'||e.id[0]==='m') continue; if(e.id[0]==='z'){ const k=+e.id.slice(1); if(k>(M.sp[0]|0)){ M.sp[0]=k; if(!quiet&&e.cat!=='s'&&k%2===0){ n++; last=e; } } continue; }
    if(M.got[e.id]===undefined){ M.got[e.id]=quiet?0:Math.round(fzMT()); if(!quiet){ n++; last=e; } } }
  if(n&&last) try{ HSPhone.notify({app:'email',title:last.from.replace(/\s*<.*$/,''),text:last.subject}); }catch(e){}
  if(Math.random()<.05) fzMailTidy(); } });
// the phone's Email app reads the same inbox
PHONE_API.emails=function(){ return fzMailAll().filter(e=>!e.del).slice(0,40).map(e=>({id:e.id,from:e.from.replace(/\s*<.*$/,''),subject:e.subject,body:e.body,time:fzAgo(e.t),read:e.read})); };
PHONE_API.emailRead=function(id){ fzMailRead(String(id)); };

// ================= Coldmail: the webmail =================
const CMLQ={f:'i',sel:null};
const CMLOGO='<svg viewBox="0 0 40 40" class="cm-mark"><rect width="40" height="40" rx="10" fill="#1aa3d9"/><path d="M8 13h24v15H8z" fill="#fff"/><path d="M8.5 13.5L20 22l11.5-8.5" fill="none" stroke="#1aa3d9" stroke-width="2.6" stroke-linejoin="round"/><path d="M30 5v8M26.5 7l7 4M33.5 7l-7 4" stroke="#bfeaff" stroke-width="1.8" stroke-linecap="round"/></svg>';
const fzWho=f=>String(f).replace(/\s*<.*$/,''), fzAddr=f=>{ const m=String(f).match(/<([^>]+)>/); return m?m[1]:''; };
const fzAv=(f,s)=>{ const n=fzWho(f), h=fzHash(n)%360, i=n.replace(/[^A-Za-z0-9 ]/g,'').split(/\s+/).filter(Boolean).slice(0,2).map(w=>w[0]).join('').toUpperCase()||'?'; return `<i class="cm-av" style="background:hsl(${h},55%,${s?46:42}%)">${fzE(i)}</i>`; };
function cmPage(path,q){ const L=fzMailAll(), F=q.f||'i', M=fzD().mail;
  const CATS=[['i','Inbox',e=>!e.del&&e.cat!=='s'&&e.cat!=='p'],['u','Unread',e=>!e.del&&!e.read],['r','Receipts',e=>!e.del&&e.cat==='r'],['p','Promotions',e=>!e.del&&e.cat==='p'],['s','Spam',e=>!e.del&&e.cat==='s'],['t','Trash',e=>e.del===1]];
  const side=`<aside class="cm-side">${fzA('coldmail.6ix',`${CMLOGO}<b>Coldmail</b>`,'cm-logo')}${CATS.map(C=>{ const n=L.filter(C[2]).filter(e=>C[0]==='t'||!e.read).length; return fzA('coldmail.6ix?f='+C[0],`<span>${C[1]}</span>${n?`<em>${n}</em>`:''}`,'cm-cat'+((path?'':F)===C[0]?' on':'')); }).join('')}
    <div class="cm-store"><small>Storage</small><div><i style="width:${Math.min(96,18+L.length*3)}%"></i></div><small>${(1.2+L.length*.31).toFixed(1)} MB of 15 MB</small></div></aside>`;
  const who=ONL.on?'you@coldmail.6ix':'dev.okafor@coldmail.6ix';
  if(path.startsWith('m/')){ const id=path.slice(2), e=L.find(x=>x.id===id);
    if(!e) return {t:'Coldmail',cls:'cm',h:`<div class="cm-app">${side}<main class="cm-main"><div class="cm-gone"><h2>This email is gone.</h2>${fzA('coldmail.6ix','Back to your inbox','fzbtn')}</div></main></div>`};
    if(!e.read) fzMailRead(id);
    const body=fzE(e.body).replace(/(https?:\/\/)?\b([a-z0-9-]+\.(?:6ix|ca|aero|app|bet|fm|fit))\b/gi,(m,p,h)=>FZ.sites[h.toLowerCase()]?fzA(h.toLowerCase(),fzE(h),'cm-link'):m);
    return {t:e.subject+' · Coldmail',cls:'cm',h:`<div class="cm-app">${side}<main class="cm-main"><div class="cm-tools">${fzA('coldmail.6ix?f='+(e.del?'t':e.cat==='s'?'s':e.cat==='p'?'p':'i'),'‹ Back','cm-tb')}
      ${e.del?fzB(()=>{ delete M.d[id]; fzMsg('Moved back to your inbox'); },'Restore','cm-tb')+fzB(()=>{ M.d[id]=2; fzMsg('Deleted for good'); fzRedirect('coldmail.6ix?f=t'); return 'quiet'; },'Delete forever','cm-tb red')
        :fzB(()=>{ M.d[id]=1; uiSnd('back'); fzMsg('Moved to Trash'); fzRedirect('coldmail.6ix'); return 'quiet'; },'Delete','cm-tb red')+fzB(()=>{ fzMailRead(id,false); fzMsg('Marked as unread'); fzRedirect('coldmail.6ix'); return 'quiet'; },'Mark unread','cm-tb')}</div>
      <article class="cm-read"><h1>${fzE(e.subject)}</h1><div class="cm-from">${fzAv(e.from,1)}<div><b>${fzE(fzWho(e.from))}</b> <small>${fzE(fzAddr(e.from))}</small><span>to ${who} · ${fzAgo(e.t)}</span></div></div>
      ${e.cat==='s'?'<p class="cm-warn">This looks like spam. Don\'t send anyone gift cards. Not even a prince.</p>':''}<div class="cm-body">${body.split('\n').map(l=>l.trim()?`<p>${l}</p>`:'<br>').join('')}</div></article></main></div>`}; }
  const C=CATS.find(c=>c[0]===F)||CATS[0], list=L.filter(C[2]);
  const rows=list.map(e=>fzA('coldmail.6ix/m/'+e.id,`${fzAv(e.from)}<b class="cm-f">${fzE(fzWho(e.from))}</b><span class="cm-s"><b>${fzE(e.subject)}</b> — ${fzE(e.body.replace(/\s+/g,' ').slice(0,90))}</span><small>${fzAgo(e.t)}</small>`,'cm-row'+(e.read?'':' un'))).join('');
  return {t:`${C[1]}${list.filter(e=>!e.read).length?' ('+list.filter(e=>!e.read).length+')':''} · Coldmail`,cls:'cm',every:5,h:`<div class="cm-app">${side}<main class="cm-main"><div class="cm-tools"><h2>${C[1]}</h2><span class="cm-cnt">${list.length} conversation${list.length===1?'':'s'}</span>
    ${F==='t'&&list.length?fzB(()=>{ for(const e of list) M.d[e.id]=2; fzMsg('Trash emptied'); },'Empty trash','cm-tb red'):''}${F!=='t'&&list.some(e=>!e.read)?fzB(()=>{ for(const e of list) fzMailRead(e.id); fzMsg('All read'); },'Mark all read','cm-tb'):''}</div>
    <div class="cm-list">${rows||`<div class="cm-empty">${F==='t'?'Trash is empty.':F==='u'?'You\'re all caught up. Go outside.':'Nothing here.'}</div>`}</div></main></div>`}; }
fzSite('coldmail.6ix',{nm:'Coldmail',short:'Coldmail',col:'#1aa3d9',fav:'<svg viewBox="0 0 24 24" style="fill:none;stroke:#fff;stroke-width:2.4;stroke-linejoin:round"><path d="M4 7h16v11H4z"/><path d="M4.5 7.5L12 13l7.5-5.5"/></svg>',desc:'Your email. The coldest inbox in the 6ix.',
  page:cmPage,idx(){ return [{u:'coldmail.6ix',t:'Coldmail · Inbox',d:'Check your email: receipts, messages and newsletters.',k:'email mail inbox'}]; }});
fzCss(`
.cm{background:#eef3f7;color:#1b2430;height:100%}
.cm-app{display:grid;grid-template-columns:220px 1fr;min-height:100%}
.cm-side{background:#fff;border-right:1px solid #dde5ec;padding:16px 12px;display:flex;flex-direction:column;gap:2px}
.cm-logo{display:flex;align-items:center;gap:10px;padding:2px 8px 16px}.cm-mark{width:34px;height:34px}.cm-logo b{font:800 22px Archivo;letter-spacing:-.02em;color:#0f6f99}
.cm-cat{display:flex;justify-content:space-between;align-items:center;padding:10px 12px;border-radius:0 20px 20px 0;font:600 14.5px Archivo;color:#3a4654}.cm-cat.on{background:#d7eefa;color:#0a5b80;font-weight:800}.cm-cat:hover{background:#eef6fb}
.cm-cat em{font-style:normal;font:800 12px Archivo}
.cm-store{margin-top:auto;padding:12px}.cm-store small{display:block;font-size:11.5px;color:#7a8794}.cm-store div{height:5px;margin:6px 0;border-radius:3px;background:#e3e9ee;overflow:hidden}.cm-store i{display:block;height:100%;background:#1aa3d9}
.cm-main{padding:14px 20px 30px;min-width:0}
.cm-tools{display:flex;align-items:center;gap:8px;min-height:44px;margin-bottom:10px}.cm-tools h2{font:800 22px Archivo;margin-right:10px!important}.cm-cnt{color:#7a8794;font-size:13px;margin-right:auto}
.cm-tb{padding:8px 14px!important;border-radius:18px!important;background:#fff!important;box-shadow:0 0 0 1px #d5dee6;font:700 13px Archivo!important;color:#2a3a4a}.cm-tb.red{color:#c0392b}
.cm-list{background:#fff;border-radius:12px;overflow:hidden;box-shadow:0 1px 3px rgba(20,40,60,.08)}
.cm-row{display:grid;grid-template-columns:34px 190px 1fr auto;gap:12px;align-items:center;padding:10px 16px;border-bottom:1px solid #eef2f5;font-size:14px;color:#4a5866}
.cm-row:hover{box-shadow:inset 3px 0 0 #1aa3d9;background:#f7fbfd}.cm-row.un{background:#fff;color:#1b2430}.cm-row:not(.un){background:#f6f8fa}
.cm-row.un .cm-f,.cm-row.un .cm-s b{font-weight:800}.cm-f{font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.cm-s{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;color:#6a7682}.cm-s b{font-weight:600;color:#1b2430}
.cm-row small{font:600 12px Archivo;color:#7a8794;white-space:nowrap}
.cm-av{display:inline-flex;align-items:center;justify-content:center;width:32px;height:32px;border-radius:50%;font:800 12px Archivo;font-style:normal;color:#fff;flex:none}
.cm-empty,.cm-gone{padding:50px;text-align:center;color:#7a8794}.cm-gone h2{margin-bottom:16px!important}
.cm-read{background:#fff;border-radius:12px;padding:24px 30px 30px;box-shadow:0 1px 3px rgba(20,40,60,.08)}.cm-read h1{font:700 24px/1.25 Archivo;margin-bottom:16px!important}
.cm-from{display:flex;gap:12px;align-items:center;margin-bottom:18px}.cm-from .cm-av{width:42px;height:42px;font-size:14px}.cm-from small{color:#7a8794}.cm-from span{display:block;font-size:12.5px;color:#7a8794}
.cm-body{font:16px/1.6 Archivo;color:#26323e;max-width:680px}.cm-body p{margin:0 0 .25em}.cm-link{color:#0a72b5!important;text-decoration:underline!important}
.cm-warn{padding:10px 14px;border-radius:8px;background:#fff4e0;color:#8a5a00;font-weight:600;font-size:13.5px}
.cm .fzf{outline-color:#1aa3d9!important;box-shadow:0 0 0 6px rgba(26,163,217,.15)}
`);
