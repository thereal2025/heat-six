// Heat Six · The Updates tab, and Christmas on the menus.
// UPDATES below is the whole history of the game, newest first. To add an update, put a new entry at the top with the next id
// (the id is what "New" goes by, so never reuse one). Each entry: d date (YYYY-MM-DD), t title, s one line about it, and up to
// three lists, n New, f Fixed and b Better. The title screen shows every update in a big panel beside the menu (narrow windows get
// an Updates button instead), All updates opens the full list, and the pause screen has an Updates button.
// The Christmas look (snow, a string of lights, a Santa hat on the title) comes on by itself from December 1 to January 6.
// Settings → Game → Holiday theme turns it on or off for good. It only lives on the menus: while you play, none of it runs.

// the date of the update being built right now: change it on the day it goes out
const UPD_NEXT_DATE='2026-12-21';
const UPDATES=[
  {id:21,d:UPD_NEXT_DATE,t:'Messages you can\'t miss',s:'When a friend writes to you, you see it right away, big on the screen.',
    n:['A message from a friend or a group pops up big at the top of the screen while you play. Press U, or View on a controller, to answer, and you\'re back in the game when you close the chat.',
      'Messages that came in while you were away fill the screen when you open the game or come back to its tab. Read them, or continue to the game.'],
    b:['Messages arrive in about a second instead of up to a minute and a half.',
      'What you\'ve read follows your account, so a message you read on one computer isn\'t new again on the next.'],
    f:['Two accounts sharing one computer no longer mark each other\'s messages as read.']},
  {id:20,d:'2026-12-20',t:'Your ideas, built',s:'Ideas from the Ideas & bugs board: gun mods, a GPS that uses the highways, more to climb, and HUD designs to choose from.',
    n:['HUD design and crosshair, in Settings under Game: show your health, armour, stamina and car damage as Rings, Bars, Bold or Panel, and pick the crosshair\'s shape, colour and size. You see each one live before you keep it.',
      'Gun mods at every gun store: scopes, suppressors, extended mags, grips and colours, in story mode and online. Suppressed shots are quiet, so far fewer people and cops notice.',
      'The GPS uses the highways: in a car, when the Gardiner, the DVP, the 401 or the 427 is quicker, the gold line takes the on-ramp and tells you which exit to take.',
      'Climb more of the city: vault benches, bins, hedges and highway barriers, hop chain-link fences, and climb onto bus shelters and bus roofs (the bus carries you along).',
      'Blow a hole in the fence around Pearson with a grenade, a rocket or an exploding car and drive right through. It\'s put back up a few minutes later.'],
    b:['Every gun has a new, more detailed look, and guns lying on the ground show the real gun with a gold glow. Classic graphics keeps the old blocky guns.',
      'Fighter jets have a real afterburner: the flame grows with the throttle, with bright rings in it at full power.',
      'Busier city streets, with more cars around you, so the highways are the quick way across town.',
      'At Six Speed Customs, your car shows each colour as you highlight it, before you pay.',
      'Sixty in a Forty is harder: drop under 60 and you have about 4 seconds before it blows, not 8.',
      'The map\'s Things to do list only shows places where there\'s something to do.'],
    f:['The Volume setting now turns down every sound, including the beeps and blips.',
      'Vaulting no longer drops you inside a wall right behind what you vaulted, and a car or bus that moves while you climb takes you with it.',
      'Online gun stores keep guns and armour locked until your rank unlocks them, as they were meant to.']},
  {id:19,d:'2026-12-20',t:'Your bug reports, fixed',s:'Fixes for the bugs on the Ideas & bugs board, and you can move the map, money and speedometer around the screen.',
    n:['Move the on-screen info, in Settings under Game: move the map, the money and stars, the goal or the speedometer anywhere on the screen, make them bigger or smaller, or hide them. Works with a controller, the keyboard or the mouse.'],
    b:['The autosave after a mission no longer waits until you have no stars and no job going, so heading straight into the next mission can\'t leave it behind. Closing the game saves it too.',
      'Police jets fly their own passes now: they close in, shoot past and swing round, instead of sitting on your tail. A Lynx at full throttle can outrun them below five stars, and the police helicopter can\'t keep up with a plane.',
      'Street lamp glows fade in from further away, instead of popping on as you get close.'],
    f:['The map closes with the key or button you picked for it in Controls, not only M. The same goes for the phone.',
      'In a helicopter or a plane, your Jump control goes up too (in a fighter jet the controller\'s Jump button still fires missiles).',
      'Cars no longer bob their nose up and down coming off a highway exit.',
      'Cars stop and wait when you walk in front of them, and honk if you stay there, instead of pushing into you.',
      'Home front doors swing open instead of stretching.',
      'Pearson: the security tables stand on the floor, the stairs up to the gates are solid, and the Maple Brew staff stand behind the counter instead of in it. The airport\'s glass and planes no longer reflect a city skyline that isn\'t there.',
      'Failing a job on top of the CN Tower no longer drops you back in from the sky.',
      'Dev no longer floats in a swimming pose through a cutscene that starts while he\'s in the water.',
      'Dev\'s head no longer jerks back and forth during cutscenes.']},
  {id:18,d:'2026-12-20',t:'Your name on every board',s:'Picking or changing your username updates every leaderboard straight away.',
    f:['When you pick or change your username, every leaderboard shows the new name straight away. Before, a board kept your old name until you beat your score on it.',
      'If you were on the leaderboards as Player 1 to Player 13, picking your own name moves all of that onto your name, so you show up once.']},
  {id:17,d:'2026-12-20',t:'Message anyone',s:'Find players lists everyone with a username, and you can message anyone, not just your friends.',
    n:['Find players shows everyone with a username, even players who haven\'t opened Friends yet. Add them as a friend, or send them a message.',
      'A message or friend request to someone who hasn\'t played since chat came out waits, and goes to them once they\'re back.',
      'Messages from players who aren\'t your friends show up in Chats, where you can add them as a friend or block them.'],
    b:['Friends sets itself up when you play signed in, so other players can find you and message you straight away. If someone wants to be friends or has sent you a message, the game tells you.']},
  {id:16,d:'2026-12-20',t:'Friends and private chat',s:'Add friends, and chat with them one to one or in group chats. Chats are private.',
    n:['Friends, on the title screen and the pause menu. Find players by their username, send a friend request, and chat once they say yes.',
      'Group chats: pick friends, name the group and chat all together. Whoever makes a group chooses who is in it.',
      'Chats are locked so only the people in them can read them. Friends needs you to be signed in, and a number on the Friends button shows new messages and requests.',
      'Works with a controller too: A to write a message on the on-screen keyboard, Y to send it.'],
    f:['A username you picked before signing in stays yours after you sign in. Before, signing in could make your own name look taken.',
      'The leaderboards show each player once, even if they played as a guest on a computer before signing in.']},
  {id:15,d:'2026-12-19',t:'Everyone on the leaderboards',s:'Everyone who has signed in is on the leaderboards now, and NPC kills and deaths share one board.',
    n:['Players who signed in before the leaderboards came out are on them too, with the rank, money, story progress and player kills from their saves. They show up as Player 1, Player 2 and so on until they come back and pick their own name.'],
    b:['NPC kills and other deaths are one leaderboard now, called NPCs.',
      'Player deaths only count the times another player took you out. Before, every death during a multiplayer game counted, so player deaths start again from zero.']},
  {id:14,d:'2026-12-19',t:'Kills and deaths',s:'Kills and deaths on the leaderboards, online and in story mode. Passive mode is gone.',
    n:['Online leaderboards for player kills, player deaths, NPC kills, and deaths that weren\u2019t another player.',
      'Story leaderboards for kills and deaths.',
      'Your online kills and deaths are in Maple Bank on your laptop at home, under Your numbers.'],
    b:['Passive mode is gone: online, other players can always hurt you, and you can always hurt them.',
      'The Dev menu is gone from the pause screen.']},
  {id:13,d:'2026-12-19',t:'Leaderboards for everyone',s:'An Online section and a Story section on the leaderboards, with everyone on them, and a way to see how much of the story you\u2019ve done.',
    n:['Story leaderboards: how much of the story each player has done, the most money they\u2019ve had, and their time played.',
      'An online play time leaderboard, and one for total time played, story and online together.',
      'Everyone with a username is on the leaderboards, even before they\u2019ve played.',
      'See how much of the story you\u2019ve done as a percentage, on the pause screen and on your save slots.'],
    b:['Time away from the keyboard no longer counts as time played, in your saves or on the leaderboards.',
      'The leaderboards are split into Online and Story, with a tab for each board.']},
  {id:12,d:'2026-12-19',t:'The Holiday Update',s:'The biggest update yet: a home internet, a social app, chat and voice chat, arcades, jumping and climbing, a busier Pearson and a bigger city with more to do in it.',
    n:['Firesox, a web browser on the computer at Dev’s place on Ossington Ave: 20 parody websites to buy stocks, cars, planes, helicopters and boats, read your email, the news and blogs, and more.',
      'Rakoon, a social media app on your phone and in Firesox: short videos, friends who like and comment on your posts, and photos you can post from the phone camera.',
      'Four arcades: Pixel Palace on Yonge, Level 6ix on Queen West, Toonie Town at Yonge & Eglinton and Galaxy Games in East York.',
      'Four retro arcade games you can really play (Trash Panda Panic, Tower Siege, Streetcar Dash and Condo Crusher), with a coin slot, a top-ten board for each game and a claw machine.',
      'Jump, vault and climb: X on the keyboard and on a controller. Hop fences, climb onto containers and car roofs, and grab ledges in mid-air.',
      'Three new plazas out in the bigger city (Queensway in Etobicoke, Sheppard Centre in North York and Vic Park in Scarborough), with 15 new stores and two gas stations.',
      'New jobs: Repo Run and Long Haul. The Wagon now takes you to Gage’s scrapyard past the 427.',
      'A new Online heist, the Vaultline Depot, with two prep jobs (rank 14).',
      'The subway runs out into the bigger city: Line 1 to Downsview Park and Finch, Line 2 to Kipling and Victoria Park, and the new Line 4 Sheppard. 27 new stations.',
      'A livelier Pearson: travellers with luggage go through check-in, security and the x-ray, then wait at their gate until boarding is called. Arrivals wait for bags at the carousels.',
      'Pearson staff: check-in agents, security officers, café workers, cleaners, gate agents, flight crews and ground crew with lit wands at night. Flight boards and announcements follow the clock, with three new airlines.',
      'Real runway lights at Pearson: edge and centre lights, flashing approach lights and the glide-slope lights pilots line up with.',
      'About 1,200 cars parked at Pearson can be driven, including every level of the garage.',
      'Fighter jet missiles you can see: a flame, a smoke trail and a big fireball when they hit.',
      'Police jets come after you when you fly a plane at 3 stars or more. Lock on to them, or to the police helicopter, and shoot them down.',
      'Text chat in online games: Y or Enter on the keyboard, or hold View on a controller for quick chat.',
      'Voice chat in online games: turn it on in Online, Chat and voice. Hold V, or hold the right stick in, to talk. Players close to you sound louder.',
      'Online leaderboards for the highest ranks and the most money.',
      'Rank rewards: titles and name tags others can see, shop discounts, bigger heist payouts, a daily bonus, cash gifts and free cars. See them all on the new Rank rewards screen.',
      'Pick a username before you play.',
      'The Ideas & Bugs board: anyone can add an idea or a bug they found, and see what’s been checked off.',
      'This Updates tab: every update and fix since day one, with dates.',
      'Christmas menus with falling snow and lights, from December 1 to January 6. Switch them in Settings, Game.'],
    f:['Highway exits: the 427 exits at Bloor and Queen crossed each other, and cars got stuck or fell. They’re joined up now.',
      'You could fall through the gaps where exit ramps split from the highway. They have a floor now.',
      'The Don Valley Parkway ramps at Bloor and St Clair were blocked by the bridge rails.',
      'Cars could sink into the lake on the Gardiner ramps near the water.',
      'The camera sometimes zoomed way out behind you: pushing the right stick in turned on the far camera without telling you. It doesn’t any more.',
      'Leaning back on the LedgeWalk works on the keyboard (K or right mouse) and on a controller (LT).',
      'Parachutes and fishing rods are never used up.'],
    b:['The car radio can be turned off: hold R, or the d-pad left or right on a controller.',
      'The game stutters less: it throws away about half as much memory every frame.',
      'On a controller, X now jumps. B still punches.']},
  {id:11,d:'2026-12-19',t:'The west side is back',s:'One small slip had made everything on the west side of the city invisible.',
    f:['Cars, people, planes and fighter jets on the west side of the map were invisible. They\u2019re back, including the island airport\u2019s planes and Pearson\u2019s jets and helicopters.',
      'Loading a save gives you back your health and armour again.',
      'Pearson\u2019s signs and lights now glow at night.']},
  {id:10,d:'2026-12-18',t:'Bigger Toronto',s:'The city got a lot bigger, with Pearson airport, highways, fishing, gyms, new shops and a new look for everything on screen.',
    n:['The city reaches much farther in every direction, with named neighbourhoods and suburbs.',
      'Highways: the Gardiner, the Don Valley Parkway, the 401 and the 427 make one raised ring round the city, with exits, green signs, lights and their own traffic.',
      'Pearson airport: a terminal with check-in, security, caf\u00e9s, duty free and baggage claim, and gates with jet bridges.',
      'Airliners land, park and take off on their own, and one waits for you to fly it. Pearson also has two helicopters and three Lynx F-6 fighter jets with homing missiles.',
      'Fishing: twelve kinds of Lake Ontario fish, four rods, five baits and lines that can snap. Sell your catch at a gun store\u2019s fishing counter.',
      'Items on the weapon wheel: binoculars, a parachute, painkillers, first aid kits, and food you carry and eat when you like.',
      'A parachute that opens by itself when you fall from up high.',
      'Fitness: four Iron Six gyms with real workouts, a Fitness app, and a body that shows the work.',
      'Clothes, shoe, barber and tattoo shops. Dev keeps the look in the story and online.',
      'New places to walk into: Grange Pharmacy, Six Spirits, Augusta Bakery and The Harbour Grand hotel.',
      'Online homes got real rooms: the loft and the townhouse, with the fish you caught swimming in the tank.',
      'The laptop at home is a little computer now, 6ixOS, with apps for your businesses, heists and cars.',
      'A new map with a legend, and a new look for the money, stars, minimap and speedometer.',
      'Burning cars blow up unless a fire truck gets there first, and fire hurts.',
      'Lamp posts and trees fall over when you hit them hard.',
      'A detailed CN Tower for the new graphics.'],
    f:['Game Night had the wrong number of guards.',
      'Red Rocket and The Relief Line, two heists missing from online, are there now.',
      'The CN Tower mission.',
      'The laundromat timer.',
      'Glitches on the islands and on rooftops.',
      'The Gardiner\u2019s pillars now reach up to the road.',
      'Streetcar tracks curve properly round corners.'],
    b:['Faster: cars and people out of view are skipped when drawing.']},
  {id:9,d:'2026-12-17',t:'Smoother and faster',s:'The new graphics without the stutters, even on weak laptops.',
    b:['No more freezes while the game loads: the graphics get ready in the background.',
      'Matching things are drawn together, so there\u2019s far less to draw each frame.',
      'Menus show a still picture of the city instead of drawing it over and over.',
      'City blocks load in a little at a time.',
      'Ultra runs faster on weak laptops with the same picture: things hidden behind buildings aren\u2019t drawn.',
      'Lighter shadows, sun rays, corner shading and wet-street reflections, with the same look.',
      'The GPS finds routes about three times faster.',
      'The picture fits properly when you resize the window.'],
    f:['People no longer vanish for a moment when they start to move.']},
  {id:8,d:'2026-12-17',t:'A whole new look',s:'New graphics with five quality levels, new menus and story fixes.',
    n:['Textured streets and buildings, real lighting, sky, water, shadows and reflections.',
      'Detailed people, cars, boats, aircraft, streetcars and buses, and new insides for shops and homes.',
      'New walking, aiming, fighting and falling animations.',
      'Particles, blood, bullet marks, tire marks and rain.',
      'Five graphics levels in Settings: Classic (the original look), Low, Medium, High and Ultra, plus separate options for everything.'],
    f:['Rico\u2019s plane in \u201cBlood\u201d.',
      'The camera when you go into the subway.',
      'Mission aircraft were sent home in the middle of a mission.',
      'Shop awnings no longer get in the camera\u2019s way.'],
    b:['The start, pause and online menus were tidied up, and Settings got a screen of its own with tabs.']},
  {id:7,d:'2026-12-16',t:'The whole story',s:'Chapters 2 to 4 of the story, side jobs to play again and again, and the website is open again.',
    n:['Story chapters 2 to 4: nineteen new missions, two big heists (Red Rocket and The Relief Line) and two endings.',
      'Four side jobs you can play again and again: Hopper Shift, Thursday League, The Hot List and Loose Change. They\u2019re on your phone under Jobs.',
      'Restart mission on the pause screen.'],
    f:['No more shooting through walls.',
      'Fixes for online saves and for wanted levels.'],
    b:['Cars are tougher.',
      'The \u201cClosed for repairs\u201d sign came down, so everyone can play again.']},
  {id:6,d:'2026-12-10',t:'Closed for repairs',s:'The website put up a \u201cClosed for repairs\u201d sign while the story was being built. Your saves stayed safe the whole time.'},
  {id:5,d:'2026-12-09',t:'Your controls, your way',s:'Change any control, aim with the mouse, play with a Switch controller, and watch out for the police helicopter.',
    n:['A Controls screen: change any key, mouse button or controller button.',
      'Mouse aiming: the left button shoots, the right button aims, the wheel picks weapons, and holding the middle button looks around.',
      'Switch Pro Controller and Joy-Con support. A still says yes, and the buttons on screen are named L, R, ZL, ZR, \u2212 and +.',
      'A police helicopter joins when you fly with any stars, or at 3 stars on the ground. It keeps you spotted, shoots when things get serious, and can be shot down.'],
    b:['No more stamina: sprint and swim as long as you like.',
      'The GPS route is drawn over the subway lines on the minimap.'],
    f:['R on foot no longer restarts a finished Back Seat. You can walk away from a replay, and failing one keeps your story.',
      'Coming out of the subway could drop you in the middle of the lake.']},
  {id:4,d:'2026-12-08',t:'Heat Six goes online',s:'Play with friends: races, deathmatches, heists, businesses and your own online character.',
    n:['Host a game or join one with a code or an invite link.',
      'Other players show up in their own colour, with name tags, cars and dots on the map.',
      'Fight for cash: $500 a kill, a $1,000 bounty after three in a row, a kill feed and a scoreboard.',
      'Passive mode, and Find a player to meet up.',
      'Online jobs: three races and three deathmatch arenas with cash prizes.',
      'Online is its own mode with its own character, and ranks that unlock guns, cars, property and heists.',
      'Five heists with preps and co-op crews: Corner Store Sweep, Armoured Truck, Maple Leaf Diamonds, The Bay Street Job and Game Night.',
      'Safehouses with doors only you can open, private garages and a laptop.',
      'Businesses from a laundromat up to a nightclub: stock, supplies, sell runs, raids, upgrades and a safe.',
      'Car exports at the Port Lands.',
      'New weapons and vehicles.',
      'A For Sale board in front of the Neon Moose.',
      'Call off whatever you\u2019re doing from the Online menu.'],
    b:['Scratch tickets no longer pay more than they cost.',
      'The Tower\u2019s prizes pay once every 20 minutes.',
      'Game Night pays $75,000, deathmatch prizes grow with the number of players, and ties split the pot.',
      'Print shop and nightclub income went down, and there are no more free stolen supercars in the garage.',
      'Menus opened from the title screen keep the title screen\u2019s view of the city.'],
    f:['Going online no longer marks the story\u2019s first mission as done.',
      'The text on the club safe.']},
  {id:3,d:'2026-12-08',t:'The website and your saves',s:'Heat Six gets its own website, with save slots and saves that follow you to any computer.',
    n:['Heat Six has a website: friends can play right in the browser.',
      'Ten save slots plus an autosave after every mission, and Continue, New game and Load game on the title screen.',
      'Online saves: sign in with a code sent to your email, and your saves follow you to any computer.',
      'Fullscreen, and screen edges you can adjust for TVs.',
      'A Controls list on the pause screen.',
      'Already in the city when the website opened: subway stations you can walk into, the SkyLid Centre and its moving roof, the LongShot betting app, cops who tackle you, roadblocks at 4 stars, police boats on the lake, and ambulances and fire trucks.'],
    b:['In fullscreen, a quick tap of Esc closes menus. Hold Esc to leave fullscreen.'],
    f:['The title and menu screens were cut off on short windows. They scroll now, and the picked button stays on screen.']},
  {id:2,d:'2026-12-07',t:'Back Seat',s:'The story starts for real.',
    n:['Back Seat: the whole first story mission, from the bag in your back seat to the locker at the ferry docks.',
      'Three jobs after it, as Dev gets pulled in deeper: Southbound, Low Water and Seventh Inning.']},
  {id:1,d:'2026-12-06',t:'Day one',s:'The first playable Heat Six.',
    n:['An open-world parody of Toronto to drive, walk and fly around, day and night.',
      'The opening: a passenger leaves a bag of cash in Dev\u2019s back seat and never comes back for it.',
      'Boats on the lake, and a plane, a jet and a helicopter at the island airport.',
      'The Tower: a glass elevator, a lookout deck 160 m up, and the LedgeWalk round the edge.',
      'The subway, streetcars and buses.',
      'Your phone: messages, contacts, a taxi, the weather, the news and more.',
      'Every sound in the game is made by the game itself as you play.']}
];

// ================= what's new: the updates this browser hasn't seen yet =================
// 'heatsix-updseen' keeps the newest id seen. Anything newer is "New" for this visit; a first visit only marks the newest one.
const UPDKEY='heatsix-updseen', UPDSTEP=90;
const UPD={top:0,seen:null,fresh:new Set(),pf:false,back:0,from:'start',k:{p:0,l:0},want:{p:-1,l:-1},holdT:0,built:false,mq:null};
UPD.top=UPDATES.reduce((m,u)=>Math.max(m,u.id),0);
try{ const s=localStorage.getItem(UPDKEY); UPD.seen=s==null?null:(+s||0); }catch(e){}
for(const u of UPDATES) if(UPD.seen==null?u.id===UPD.top:u.id>UPD.seen) UPD.fresh.add(u.id);
const updUnseen=()=>UPD.seen==null||UPD.seen<UPD.top;
function updSeen(){ if(!updUnseen()) return; UPD.seen=UPD.top; try{ localStorage.setItem(UPDKEY,String(UPD.top)); }catch(e){} updChips(); }

// ---- dates: '2026-12-18' → Dec 18, 2026 (read as a local date, so it's never a day off) ----
const UPDMON=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
function updDay(d){ const p=String(d).split('-').map(Number); return new Date(p[0],(p[1]||1)-1,p[2]||1); }
function updDate(d,short){ const t=updDay(d); if(isNaN(t)) return String(d); const s=UPDMON[t.getMonth()]+' '+t.getDate(); return short?s:s+', '+t.getFullYear(); }
function updAgo(d){ const n=new Date(), k=Math.round((new Date(n.getFullYear(),n.getMonth(),n.getDate())-updDay(d))/864e5); return k===0?'Today':k===1?'Yesterday':k>1&&k<14?k+' days ago':''; }

// ---- one update as a card: date, title, the line about it, then New / Fixed / Better ----
const UPDG=[['n','New','un'],['f','Fixed','uf'],['b','Better','ub']];
function updEl(tag,cls,txt){ const e=document.createElement(tag); if(cls) e.className=cls; if(txt!=null) e.textContent=txt; return e; }
function updArticle(u,i){ const a=updEl('article','upda'); a.dataset.i=i;
  const top=updEl('div','updd'), tm=updEl('time',null,updDate(u.d)); tm.dateTime=u.d; top.appendChild(tm);
  const ago=updAgo(u.d); if(ago) top.appendChild(updEl('span','updago',ago)); if(UPD.fresh.has(u.id)) top.appendChild(updEl('b','updnew','New'));
  a.append(top,updEl('h2',null,u.t)); if(u.s) a.appendChild(updEl('p','upds',u.s));
  for(const [k,lb,c] of UPDG){ const L=u[k]; if(!L||!L.length) continue; const h=updEl('h3',c,lb); h.appendChild(updEl('small',null,String(L.length)));
    const ul=updEl('ul',c); for(const t of L) ul.appendChild(updEl('li',null,t)); a.append(h,ul); }
  return a; }
function updFill(box,end){ box.textContent=''; UPDATES.forEach((u,i)=>box.appendChild(updArticle(u,i))); if(end) box.appendChild(updEl('p','updend',end)); }

// ================= the panel on the title screen =================
const updP=updEl('aside','pinfo updp'); updP.id='updP';
updP.innerHTML='<div class="updph"><small>What\u2019s new</small><h2>Updates</h2></div><div class="updpl" id="updPL"></div>'+
  '<div class="updpf"><button class="play" id="updAll">All updates</button><p class="updk mkeys">'+
  '<span class="kbo u0"><kbd>\u2192</kbd> read here \u00b7 <kbd>PgUp</kbd> <kbd>PgDn</kbd> scroll</span><span class="kbo u1"><kbd>\u2191</kbd> <kbd>\u2193</kbd> scroll \u00b7 <kbd>Enter</kbd> all \u00b7 <kbd>Esc</kbd> back</span>'+
  '<span class="pdo u0"><kbd class="pad">\u25b6</kbd> read here \u00b7 <kbd class="pad">LB</kbd> <kbd class="pad">RB</kbd> jump \u00b7 <kbd class="pad">LT</kbd> <kbd class="pad">RT</kbd> scroll</span>'+
  '<span class="pdo u1"><kbd class="pad">LB</kbd> <kbd class="pad">RB</kbd> jump \u00b7 <kbd class="pad pad-A">A</kbd> all \u00b7 <kbd class="pad pad-B">B</kbd> back</span></p></div>';
$('start').appendChild(updP); updFill($('updPL'),'That\u2019s everything since day one.');
const updPL=$('updPL');
// small screens: no room for the panel, so an Updates button joins Settings and Sign in. The pause screen always has one.
{ const b=updEl('button','play','Updates'); b.id='updbtn1'; b.hidden=true; $('acctbtn').after(b); b.addEventListener('click',()=>updOpen('start')); }
{ const b=updEl('button','play','Updates'); b.id='updbtn'; $('devbtn').after(b); b.addEventListener('click',()=>updOpen('pause')); }
$('updAll').addEventListener('click',()=>updOpen('start'));
Object.assign(MTIP,{updbtn1:'Every new thing and every fix in Heat Six, with dates.',updbtn:'Every new thing and every fix in Heat Six, with dates.'});
// a red "New" on the Updates buttons until the newest update has been on screen
function updChips(){ for(const id of ['updbtn','updbtn1']){ const b=$(id); if(!b) continue; let c=b.querySelector('.updnew');
  if(updUnseen()){ if(!c) b.appendChild(updEl('i','updnew','New')); } else if(c) c.remove(); }
  updP.querySelector('.updph small').textContent=UPD.fresh.size?'What\u2019s new \u00b7 '+UPD.fresh.size+' new':'What\u2019s new'; }
UPD.mq=matchMedia('(max-width:980px)');
const updPanelOn=()=>state==='start'&&!UPD.mq.matches&&!$('start').hidden;
function updLayout(){ const small=UPD.mq.matches; $('updbtn1').hidden=!small; if(small&&UPD.pf) updFocus(false,true); if(state==='start') scrHL('start'); if(updPanelOn()) updSeen(); }
if(UPD.mq.addEventListener) UPD.mq.addEventListener('change',updLayout); else if(UPD.mq.addListener) UPD.mq.addListener(updLayout);

// ---- moving into the panel: → (or d-pad right) from the menu, then ↑ ↓ scroll it, ← or B goes back, A / Enter opens All updates ----
// The panel's button stays out of SCR's list, so the menu's own up / down never lands on it; these wrappers add the panel round it.
function updFocus(on,quiet){ if(on===UPD.pf) return;
  if(on){ UPD.back=SCR.start; UPD.pf=true; for(const b of scrBtns('start')) b.classList.remove('sel'); $('updAll').classList.add('sel'); updP.classList.add('foc');
    if(updP.scrollIntoView) updP.scrollIntoView({block:'nearest'}); $('stTip').textContent='Every update and fix, newest first. '+(inputMode==='pad'?'Sticks or d-pad scroll, A opens the full list, B goes back.':'\u2191 \u2193 scroll, Enter opens the full list, \u2190 or Esc goes back.'); }
  else { UPD.pf=false; $('updAll').classList.remove('sel'); updP.classList.remove('foc'); if(!quiet){ SCR.start=UPD.back; scrHL('start'); } }
  if(!quiet) blip(700,.03,'sine',.05); }
{ const o=scrBtns; scrBtns=function(id){ const B=o(id); return id==='start'?B.filter(b=>b.id!=='updAll'):B; }; }
{ const o=scrHL; scrHL=function(id){ if(id==='start'&&UPD.pf) updFocus(false,true); return o.apply(this,arguments); }; }
{ const o=scrNav; scrNav=function(id){ if(id==='start'&&UPD.pf) return; return o.apply(this,arguments); }; }
{ const o=scrPick; scrPick=function(id){ if(id==='start'&&UPD.pf){ updOpen('start'); return; } return o.apply(this,arguments); }; }
{ const o=scrMove; scrMove=function(id,dx,dy){ if(id!=='start'||!updPanelOn()) return o.apply(this,arguments);
    if(UPD.pf){ if(dy) updScrollBy(dy*UPDSTEP,true); else if(dx<0) updFocus(false); return; }
    const was=SCR.start; o.apply(this,arguments); if(dx>0&&SCR.start===was) updFocus(true); }; }
updP.addEventListener('mouseover',e=>{ if(e.target.closest('#updAll')&&!UPD.pf) updFocus(true,true); });
$('start').addEventListener('mouseover',e=>{ if(!UPD.pf) return; const b=e.target.closest('button.play'); if(!b||b.id==='updAll') return; const i=scrBtns('start').indexOf(b); if(i>=0){ SCR.start=i; scrHL('start'); } });

// ---- scrolling: the panel on the title screen, the list on the Updates screen ----
const updBox=()=>state==='upd'?$('updL'):updPL;
function updScrollBy(dy,smooth){ const L=updBox(); if(L) L.scrollBy({top:dy,behavior:smooth?'smooth':'auto'}); }
function updPage(d){ const L=updBox(); if(L) L.scrollBy({top:d*L.clientHeight*.85,behavior:'smooth'}); }
function updEnds(d){ const L=updBox(); if(L) L.scrollTo({top:d>0?L.scrollHeight:0,behavior:'smooth'}); }
// which update is at the top of a list (at the very bottom, the one you jumped to)
function updAt(L,w){ const A=L.querySelectorAll('.upda'), y=L.scrollTop+16; let k=0; for(let i=0;i<A.length;i++){ if(A[i].offsetTop<=y) k=i; else break; }
  if(UPD.want[w]>k&&L.scrollTop+L.clientHeight>=L.scrollHeight-4) k=UPD.want[w]; return k; }
function updJump(d){ const L=updBox(), w=state==='upd'?'l':'p'; if(!L) return; const A=L.querySelectorAll('.upda'); if(!A.length) return;
  let k=updAt(L,w); if(!(d<0&&L.scrollTop>A[k].offsetTop+24)) k=clamp(k+d,0,A.length-1);
  UPD.want[w]=k; L.scrollTo({top:Math.max(0,A[k].offsetTop-6),behavior:'smooth'}); if(w==='l'){ UPD.k.l=k; updNavHL(); } blip(640,.03,'sine',.05); }
updPL.addEventListener('scroll',()=>{ UPD.k.p=updAt(updPL,'p'); },{passive:true});

// ================= the Updates screen (state 'upd'): every update in full, a list of them down the side =================
function updBuild(){ if(UPD.built) return; UPD.built=true; const S=$('updm');
  S.innerHTML='<div class="updw"><div class="updtop"><h1 class="title">Updates</h1><button class="play alt" id="updBack">Back</button></div>'+
    '<p class="who">Every new thing and every fix, newest first, with the day it came out.</p><div class="updb"><nav class="updn" id="updN"></nav><div class="updl" id="updL"></div></div>'+
    '<p class="updkeys mkeys"><span class="kbo"><kbd>\u2191</kbd> <kbd>\u2193</kbd> scroll \u00b7 <kbd>\u2190</kbd> <kbd>\u2192</kbd> previous / next update \u00b7 <kbd>PgUp</kbd> <kbd>PgDn</kbd> page \u00b7 <kbd>Esc</kbd> back</span>'+
    '<span class="pdo"><kbd class="pad">D-pad</kbd> or sticks scroll \u00b7 <kbd class="pad">LB</kbd> <kbd class="pad">RB</kbd> previous / next update \u00b7 <kbd class="pad">LT</kbd> <kbd class="pad">RT</kbd> fast \u00b7 <kbd class="pad pad-B">B</kbd> back</span></p></div>';
  const N=$('updN'), L=$('updL'); updFill(L,'That\u2019s every update since day one.');
  UPDATES.forEach((u,i)=>{ const b=updEl('button','dv'); b.tabIndex=-1; b.dataset.i=i; const sp=updEl('span',null,u.t); sp.appendChild(updEl('small',null,updDate(u.d))); b.appendChild(sp);
    if(UPD.fresh.has(u.id)) b.appendChild(updEl('i','updnew','New')); N.appendChild(b); });
  N.addEventListener('click',e=>{ const b=e.target.closest('.dv'); if(!b) return; const k=+b.dataset.i, A=L.querySelectorAll('.upda'); UPD.want.l=UPD.k.l=k; updNavHL(); L.scrollTo({top:Math.max(0,A[k].offsetTop-6),behavior:'smooth'}); });
  L.addEventListener('scroll',()=>{ const k=updAt(L,'l'); if(k!==UPD.k.l){ UPD.k.l=k; updNavHL(); } },{passive:true});
  $('updBack').addEventListener('click',updClose); }
function updNavHL(){ const N=$('updN'); if(!N) return; [...N.children].forEach((b,i)=>b.classList.toggle('sel',i===UPD.k.l)); const b=N.children[UPD.k.l]; if(b&&b.scrollIntoView&&N.offsetParent) b.scrollIntoView({block:'nearest'}); }
function updOpen(from){ if(state!==from) return; const k=from==='start'&&updPanelOn()?UPD.k.p:0; UPD.fromP=UPD.pf; if(UPD.pf) updFocus(false,true);
  updBuild(); UPD.from=from; state='upd'; $(from).hidden=true; $('updm').hidden=false; document.body.classList.add('updon');
  const L=$('updL'), A=L.querySelectorAll('.upda'); L.scrollTop=k&&A[k]?A[k].offsetTop-6:0; UPD.want.l=k; UPD.k.l=k; updNavHL(); UPD.holdT=0;
  updSeen(); blip(600,.04,'sine',.05); }
function updClose(){ if(state!=='upd') return; $('updm').hidden=true; document.body.classList.remove('updon'); state=UPD.from; $(UPD.from).hidden=false; scrHL(UPD.from);
  if(UPD.fromP&&updPanelOn()) updFocus(true,true); updChips(); blip(500,.04,'sine',.05); } // back where you were: in the panel, if that's where you opened it
// from the pause screen the world stands still behind it, like the other menus (from the title screen the title camera keeps going)
{ const o=menuStill; menuStill=function(){ return o()||(state==='upd'&&!$('hud').hidden); }; }

// ---- keys: the Updates screen gets the keyboard; on the title screen PgUp / PgDn always scroll the panel ----
function updKey(e){ const c=e.code;
  if(c==='ArrowUp'||c==='KeyW') updScrollBy(-UPDSTEP,!e.repeat); else if(c==='ArrowDown'||c==='KeyS') updScrollBy(UPDSTEP,!e.repeat);
  else if(c==='PageUp'||(c==='Space'&&e.shiftKey)) updPage(-1); else if(c==='PageDown'||c==='Space') updPage(1);
  else if(c==='Home') updEnds(-1); else if(c==='End') updEnds(1);
  else if(e.repeat) return;
  else if(c==='ArrowLeft'||c==='KeyA'||c==='KeyQ'||(c==='Tab'&&e.shiftKey)) updJump(-1); else if(c==='ArrowRight'||c==='KeyD'||c==='KeyE'||c==='Tab') updJump(1);
  else if(c==='Escape'||c==='Backspace'||c==='KeyP') updClose(); }
addEventListener('keydown',e=>{
  if(state==='upd'){ e.preventDefault(); e.stopImmediatePropagation(); setInput('kb'); updKey(e); return; }
  if(!updPanelOn()) return; const c=e.code, stop=()=>{ e.preventDefault(); e.stopImmediatePropagation(); setInput('kb'); };
  if(c==='PageDown'||c==='PageUp'){ stop(); updPage(c==='PageDown'?1:-1); return; }
  if(!UPD.pf) return;
  if(c==='Escape'||c==='Backspace'){ stop(); if(!e.repeat) updFocus(false); }
  else if(c==='Home'||c==='End'){ stop(); updEnds(c==='End'?1:-1); }
  else if((c==='ArrowUp'||c==='ArrowDown')&&e.repeat){ stop(); updScrollBy(c==='ArrowDown'?UPDSTEP*.5:-UPDSTEP*.5); } // (the menu ignores held keys, the panel keeps scrolling)
},true);

// ---- the controller: readPad handles the title screen as before, plus the panel; the Updates screen has its own ----
function updPadRead(){ const gp=getPad(); if(!gp){ PAD.on=false; return; }
  const nowR=gp.buttons.map(x=>!!(x&&x.pressed)), nowV=PADN.map((_,i)=>{ const j=PADMAP[i], b=j>=0&&gp.buttons[j]; return !!(b&&b.pressed); }), pv=PAD.prev||[], edge=i=>nowR[i]&&!pv[i];
  const AX=i=>gp.axes[i]||0, trig=i=>{ const b=gp.buttons[i]; return b?(b.value>.05?b.value:(b.pressed?1:0)):0; };
  PAD.on=true; PAD.lx=dzf(AX(0)); PAD.ly=dzf(AX(1)); PAD.rx=dzf(AX(2)); PAD.ry=dzf(AX(3)); PAD.lt=trig(6); PAD.rt=trig(7); PAD.a=nowR[0]; PAD.rb=nowR[5]; PAD.lb=nowR[4];
  if(nowR.some(Boolean)||PAD.lx||PAD.ly||PAD.rx||PAD.ry) setInput('pad');
  PAD.prev=nowR; PAD.prevV=nowV;
  if(edge(1)||edge(9)){ updClose(); return; }
  if(edge(4)||edge(14)) updJump(-1); if(edge(5)||edge(15)) updJump(1);
  if(edge(12)) updScrollBy(-UPDSTEP,true); if(edge(13)) updScrollBy(UPDSTEP,true);
  updHold(nowR);
  const v=PAD.ly+PAD.ry+(PAD.rt-PAD.lt)*1.8; if(Math.abs(v)>.02) updScrollBy(v*16); }
function updHold(now){ const h=now[12]?-1:now[13]?1:0; if(h){ UPD.holdT+=1/60; if(UPD.holdT>.32) updScrollBy(h*13); } else UPD.holdT=0; } // hold the d-pad to keep scrolling
{ const o=readPad; readPad=function(){
    if(state==='upd') return updPadRead();
    if(state!=='start'||!updPanelOn()) return o();
    const gp=getPad(), pv=PAD.prev||[], st=$('start'), top=st.scrollTop, ed=i=>!!(gp&&gp.buttons[i]&&gp.buttons[i].pressed&&!pv[i]), b1=ed(1), lb=ed(4), rb=ed(5);
    o(); if(!gp) return;
    if(UPD.pf){ if(b1){ updFocus(false); return; } if(PAD.ry) st.scrollTop=top; const v=PAD.ly+PAD.ry; if(v) updScrollBy(v*15); updHold(gp.buttons.map(x=>!!(x&&x.pressed))); }
    if(lb) updJump(-1); if(rb) updJump(1);
    const tr=PAD.rt-PAD.lt; if(Math.abs(tr)>.05) updScrollBy(tr*26); }; }

// ================= Christmas on the menus: falling snow, a string of lights, a Santa hat on the title =================
// Seasonal: Auto is on from December 1 to January 6; Settings → Game → Holiday theme can say On or Off instead.
// The snow is one small canvas that moves with whichever menu is open, drawn 30 times a second at most and only while a menu
// is on screen. With every menu closed it stops, and its canvas shrinks to nothing. "Reduce motion" turns the snow off.
const XM={on:false,host:null,cv:null,cx:null,spr:null,fl:null,n:0,w:0,h:0,dpr:1,raf:0,last:0,t:0,lights:null,today:()=>new Date()};
const XMHOSTS=['start','pause','netm','updm','savem','acctm','bindm'], XMRM=matchMedia('(prefers-reduced-motion: reduce)');
const xmSeason=d=>d.getMonth()===11||(d.getMonth()===0&&d.getDate()<=6);
const xmMode=()=>SETT.xmas==='on'||SETT.xmas==='off'?SETT.xmas:'auto';
function xmApply(){ const m=xmMode(); XM.on=m==='on'||(m==='auto'&&xmSeason(XM.today())); document.body.classList.toggle('xmas',XM.on); xmHost(); }
function xmMake(){ if(XM.cv) return;
  XM.cv=updEl('canvas','xmsnow'); XM.cv.setAttribute('aria-hidden','true'); XM.cx=XM.cv.getContext('2d');
  XM.lights=updEl('div','xmlights'); XM.lights.setAttribute('aria-hidden','true');
  const s=document.createElement('canvas'); s.width=s.height=32; const g=s.getContext('2d'), gr=g.createRadialGradient(16,16,0,16,16,16); // one soft flake, stamped for every flake
  gr.addColorStop(0,'rgba(255,255,255,1)'); gr.addColorStop(.32,'rgba(255,255,255,.9)'); gr.addColorStop(.62,'rgba(235,243,255,.35)'); gr.addColorStop(1,'rgba(235,243,255,0)'); g.fillStyle=gr; g.fillRect(0,0,32,32); XM.spr=s; }
// whichever menu is on screen gets the snow and the lights; none: stop
function xmHost(){ let h=null; if(XM.on) for(const id of XMHOSTS){ const e=$(id); if(e&&!e.hidden){ h=e; break; } }
  if(h&&h!==XM.host){ xmMake(); h.prepend(XM.lights); h.prepend(XM.cv); } XM.host=h;
  if(h) xmSize(); xmRun(!!h&&!XMRM.matches); }
function xmSize(){ const w=innerWidth, h=innerHeight, dpr=Math.min(devicePixelRatio||1,1.5); if(w===XM.w&&h===XM.h&&dpr===XM.dpr) return;
  XM.w=w; XM.h=h; XM.dpr=dpr; xmLights();
  if(XMRM.matches) return; XM.cv.width=Math.round(w*dpr); XM.cv.height=Math.round(h*dpr);
  // flakes: x, y, size, fall speed, sway phase, sway speed, opacity · about one per 110 x 100 px, 40 to 140 of them
  const n=XM.n=clamp(Math.round(w*h/11000),40,140), F=XM.fl=new Float32Array(n*7);
  for(let i=0;i<n;i++){ const o=i*7, s=Math.random(), z=s*s; F[o]=Math.random()*w; F[o+1]=Math.random()*h; F[o+2]=1+z*2.6; F[o+3]=16+z*34+Math.random()*10; F[o+4]=Math.random()*6.3; F[o+5]=.4+Math.random()*.9; F[o+6]=.4+z*.5; } }
function xmRun(on){ if(on&&!XM.raf){ XM.last=0; XM.raf=requestAnimationFrame(xmTick); }
  else if(!on&&XM.raf){ cancelAnimationFrame(XM.raf); XM.raf=0; if(XM.cv&&!XM.host){ XM.cv.width=XM.cv.height=1; XM.w=XM.h=0; } } }
function xmTick(now){ XM.raf=requestAnimationFrame(xmTick); if(now-XM.last<31) return; const k=XM.last?Math.min(.1,(now-XM.last)/1000):0; XM.last=now; XM.t+=k;
  if(innerWidth!==XM.w||innerHeight!==XM.h) xmSize();
  const c=XM.cx, F=XM.fl, d=XM.dpr, W=XM.w, H=XM.h, t=XM.t, wind=Math.sin(t*.11)*9+4, S=XM.spr; c.clearRect(0,0,XM.cv.width,XM.cv.height);
  for(let i=0;i<XM.n;i++){ const o=i*7, s=F[o+2]; let x=F[o]+wind*k*s*.4, y=F[o+1]+F[o+3]*k;
    if(y>H+10){ y=-10; x=Math.random()*W; } if(x>W+12) x-=W+24; else if(x<-12) x+=W+24; F[o]=x; F[o+1]=y;
    const r=s*2.2, sx=x+Math.sin(t*F[o+5]+F[o+4])*(5+s*3); c.globalAlpha=F[o+6]; c.drawImage(S,(sx-r)*d,(y-r)*d,2*r*d,2*r*d); }
  c.globalAlpha=1; }
// the lights: a dark wire in shallow swoops along the top, two bulbs to a swoop, each twinkling in its own time
function xmLights(){ const L=XM.lights; if(!L) return; const W=XM.w, S=W<700?86:116, sag=W<700?13:17, y0=4, n=Math.ceil(W/S)+1, C=['r','g','y','b','w'];
  let p='M'+(-S/2)+' '+y0, html=''; for(let j=0;j<n;j++){ const x0=-S/2+j*S; p+=` Q${x0+S/2} ${y0+sag*2} ${x0+S} ${y0}`;
    for(const tt of [.3,.7]){ const x=x0+S*tt, y=y0+4*sag*tt*(1-tt), a=Math.atan2(4*sag*(1-2*tt),S)*57.3*.6, ci=(j*2+(tt>.5?1:0))%C.length;
      if(x<-10||x>W+10) continue; html+=`<i class="xm${C[ci]}" style="left:${x.toFixed(1)}px;top:${(y+1).toFixed(1)}px;--r:${a.toFixed(1)}deg;--du:${(2.2+((j*7+ci*3)%5)*.45).toFixed(2)}s;animation-delay:${(-((j*13+ci*5)%17)*.31).toFixed(2)}s"></i>`; } }
  L.innerHTML=`<svg width="${W}" height="48" viewBox="0 0 ${W} 48"><path d="${p}"/><path class="hi" d="${p}"/></svg>${html}`; }
addEventListener('resize',()=>{ if(XM.host) xmSize(); });
if(XMRM.addEventListener) XMRM.addEventListener('change',()=>{ XM.w=0; xmHost(); });
// the title line under the tag
{ const p=updEl('p','xmline'); p.innerHTML='<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 1.5v17M2.6 5.75l14.8 8.5M2.6 14.25l14.8-8.5M7.6 2.6 10 5l2.4-2.4M7.6 17.4 10 15l2.4 2.4"/></svg>Happy holidays from the 6ix<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 1.5v17M2.6 5.75l14.8 8.5M2.6 14.25l14.8-8.5M7.6 2.6 10 5l2.4-2.4M7.6 17.4 10 15l2.4 2.4"/></svg>';
  const tg=$('start').querySelector('.tag'); if(tg) tg.after(p); }
// menus coming and going: move the snow, and count the panel as seen once the title screen shows it
const XMMO=new MutationObserver(()=>{ xmHost(); if(updPanelOn()) updSeen(); });
for(const id of XMHOSTS){ const e=$(id); if(e){ e.classList.add('xmhost'); XMMO.observe(e,{attributes:true,attributeFilter:['hidden']}); } }

// ---- Settings → Game → Holiday theme ----
{ const T=SETTABS.find(t=>t.n==='Game'); if(T){ const o=T.rows; T.rows=()=>{ const R=o(), i=R.findIndex(r=>r.g==='Start over');
    R.splice(i<0?R.length:i,0,{g:'Menus'},{t:'Holiday theme',c:[['auto','Auto'],['on','On'],['off','Off']],get:xmMode,set(v){ sv2('xmas',v); xmApply(); },d:'Snow and lights on the menus. Auto puts them up from December 1 to January 6.'});
    return R; }; } }
{ const o=setResetAll; setResetAll=function(){ const r=o.apply(this,arguments); xmApply(); return r; }; }

xmApply(); updChips(); updLayout();
