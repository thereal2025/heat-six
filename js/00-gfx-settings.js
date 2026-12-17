// Heat Six · Graphics options: every quality setting, the presets from Classic (the original look) to Ultra, and where they're kept.
// Loaded first. The rest of the game reads GFX.<option>; the files that draw things react in gfxApply (31-gfx-post.js).
// "Classic" must always look exactly like the game did before the graphics update: every new effect is skipped there.
const GFXO={ // id: [group, name, choices [[value,label]...], what it does]
  scale:['Screen','Resolution',[[.5,'50%'],[.67,'67%'],[.8,'80%'],[1,'100%'],[1.25,'125%'],[1.5,'150%']],'How sharp the picture is. Lower is the quickest way to get more speed.'],
  aa:['Screen','Smooth edges',[[0,'Off'],[2,'2x'],[4,'4x'],[8,'8x']],'Takes the jagged steps off edges (anti-aliasing).'],
  fps:['Screen','Frame rate limit',[[30,'30'],[60,'60'],[120,'120'],[0,'No limit']],'A lower limit keeps laptops cooler and saves battery.'],
  smart:['Screen','Smart resolution',[[0,'Off'],[1,'On']],'Drops the resolution for a moment when the game slows down, then brings it back.'],
  showfps:['Screen','Show frame rate',[[0,'Off'],[1,'On']],'A small counter in the corner while you play.'],
  bright:['Picture','Brightness',{min:50,max:150,step:5,unit:'%'},'Lighter or darker. 100% is normal.'],
  contrast:['Picture','Contrast',{min:70,max:130,step:5,unit:'%'},'The gap between light and dark.'],
  sat:['Picture','Colour',{min:0,max:160,step:10,unit:'%'},'0% is black and white, 160% is very colourful.'],
  tone:['Picture','Colour style',[['natural','Natural'],['warm','Golden hour'],['cold','Cold steel'],['film','Film'],['noir','Noir'],['comic','Comic']],'A colour filter over the whole game.'],
  fov:['Picture','Field of view',{min:45,max:90,step:5,unit:'°'},'How wide the camera sees. 60° is normal.'],
  light:['World','Lighting',[[0,'Classic'],[1,'Simple'],[2,'Detailed'],[3,'Full']],'How light behaves on everything: sun, sky, street lamps, shine.'],
  tex:['World','Textures',[[0,'Off'],[1,'Low'],[2,'Medium'],[3,'High']],'Brick, asphalt, concrete, grass, cloth and skin up close.'],
  model:['World','People and car models',[[0,'Classic'],[1,'Detailed']],'Round, jointed people and properly shaped cars.'],
  city:['World','City detail',[[0,'Classic'],[1,'Some'],[2,'Full']],'Ledges, rooftops, balconies, wires, street furniture.'],
  veg:['World','Trees and grass',[[0,'Classic'],[1,'Full trees'],[2,'Leafy + grass']],'Real branches and leaves that move in the wind.'],
  shadow:['World','Shadows',[[0,'Off'],[1,'Classic'],[2,'Medium'],[3,'High'],[4,'Ultra']],'Sharper shadows that reach further.'],
  lamps:['World','Extra lights at night',[[0,'Off'],[4,'4'],[8,'8'],[14,'14']],'How many headlights, sirens, signs and blasts light up what is around them at once.'],
  sky:['World','Sky',[[0,'Classic'],[1,'Simple'],[2,'Clouds']],'Moving clouds, a glowing sun, haze.'],
  water:['World','Water',[[0,'Classic'],[1,'Waves'],[2,'Full']],'Waves, sun glitter and foam on the lake.'],
  refl:['World','Reflections',[[0,'Off'],[1,'Sky'],[2,'Full']],'Glass, paint, water and wet roads mirror what is around them.'],
  wet:['World','Weather effects',[[0,'Classic'],[1,'Wet roads'],[2,'Full']],'Wet streets, puddles, splashes, lightning.'],
  draw:['World','Draw distance',[['near','Near'],['normal','Normal'],['far','Far'],['max','Max']],'How far away you see traffic, people and the city.'],
  part:['Effects','Particles',[[0,'Classic'],[1,'Low'],[2,'Medium'],[3,'High'],[4,'Ultra']],'Smoke, sparks, dust, shells, fire, tire smoke.'],
  blood:['Effects','Blood',[[0,'Off'],[1,'On'],[2,'Extra']],'When people get hurt.'],
  marks:['Effects','Marks left behind',[[0,'Off'],[1,'Some'],[2,'Lots']],'Bullet holes, skid marks, scorch marks and blood stains.'],
  bloom:['Effects','Glow',[[0,'Off'],[1,'Soft'],[2,'Strong']],'Bright lights bleed into the dark (bloom).'],
  ao:['Effects','Corner shading',[[0,'Off'],[1,'On'],[2,'High']],'Soft shade where things meet: under cars, in corners (ambient occlusion).'],
  blur:['Effects','Speed blur',[[0,'Off'],[1,'On']],'The edges of the screen streak when you go fast.'],
  lens:['Effects','Camera look',[[0,'Clean'],[1,'Soft edges'],[2,'Movie']],'Dark corners, film grain, sun rays.'],
  shake:['Effects','Camera shake',{min:0,max:150,step:25,unit:'%'},'Crashes and blasts shake the view.'],
  anim:['Effects','Animations',[[0,'Classic'],[1,'Realistic']],'Knees, elbows, breathing, falling, leaning cars, turning wheels.']
};
const GFXP={ // the presets. Anything missing from one comes from the one before it
  classic:{lb:'Classic',d:'The original look. Runs on almost anything.',scale:1,aa:4,light:0,tex:0,model:0,city:0,veg:0,shadow:1,lamps:0,sky:0,water:0,refl:0,wet:0,draw:'normal',part:0,blood:0,marks:0,bloom:0,ao:0,blur:0,lens:0,anim:0},
  low:{lb:'Low',d:'New models, colours and animations, kept light. Good for a Chromebook.',scale:.8,aa:2,light:1,tex:1,model:1,city:0,veg:0,shadow:1,lamps:0,sky:1,water:1,refl:0,wet:1,part:1,blood:1,marks:1,anim:1},
  medium:{lb:'Medium',d:'Textures, clouds, glow and street detail.',scale:1,aa:4,light:2,tex:2,city:1,veg:1,shadow:2,lamps:4,sky:2,refl:1,part:2,bloom:1},
  high:{lb:'High',d:'Everything on. For a computer with a real graphics card.',tex:3,city:2,veg:2,shadow:3,lamps:8,water:2,wet:2,refl:2,part:3,marks:2,ao:1,blur:1,lens:1,light:3,draw:'far'},
  ultra:{lb:'Ultra',d:'As good as it gets. Needs a strong graphics card.',refl:2,shadow:4,lamps:14,part:4,ao:2,lens:2,bloom:1}
};
const GFXPN=['classic','low','medium','high','ultra'];
{ let last={}; for(const n of GFXPN){ GFXP[n]=Object.assign({},last,GFXP[n]); last=GFXP[n]; } }
const GFXKEYS=Object.keys(GFXP.classic).filter(k=>k!=='lb'&&k!=='d'); // what a preset sets (brightness, limits and so on are yours and stay put)
const GFXDEF={fps:0,smart:0,showfps:0,bright:100,contrast:100,sat:100,tone:'natural',fov:60,shake:100};
const GFX=(()=>{ let s=null; try{ s=JSON.parse(localStorage.getItem('heatsix-graphics')||'null'); }catch(e){}
  const G=Object.assign({preset:'classic',auto:!s},GFXDEF,GFXP.classic); delete G.lb; delete G.d;
  if(s){ for(const k in GFXO) if(s[k]!==undefined&&gfxOk(k,s[k])) G[k]=s[k]; G.preset=s.preset&&(GFXP[s.preset]||s.preset==='custom')?s.preset:'custom'; G.auto=!!s.auto; }
  return G; })();
function gfxOk(k,v){ const o=GFXO[k][2]; return Array.isArray(o)?o.some(q=>q[0]===v):typeof v==='number'&&v>=o.min&&v<=o.max; }
function gfxSave(){ try{ const o={preset:GFX.preset,auto:GFX.auto}; for(const k in GFXO) o[k]=GFX[k]; localStorage.setItem('heatsix-graphics',JSON.stringify(o)); }catch(e){} }
function gfxPresetOf(){ for(const n of GFXPN) if(GFXKEYS.every(k=>GFXP[n][k]===GFX[k])) return n; return 'custom'; } // which preset the options add up to
function gfxSetPreset(n){ const p=GFXP[n]; if(!p) return; for(const k of GFXKEYS) GFX[k]=p[k]; GFX.preset=n; }

// ---- first visit: guess a sensible preset from the computer itself (nothing is sent anywhere) ----
function gfxGuess(gl){ let n='';
  try{ const e=gl.getExtension('WEBGL_debug_renderer_info'); n=String(e?gl.getParameter(e.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER)); }catch(e){}
  const cores=navigator.hardwareConcurrency||4, mem=navigator.deviceMemory||4, phone=/Android|iPhone|iPad|Mobile/i.test(navigator.userAgent), cros=/CrOS/.test(navigator.userAgent);
  if(/SwiftShader|llvmpipe|Basic Render|Software/i.test(n)) return 'classic';
  if(cros||phone||cores<=2||mem<=2) return /RTX|RX \d|Iris/i.test(n)?'medium':'low';
  if(/RTX (30[6-9]|40[6-9]|50[6-9])|RX (6[6-9]|7[6-9]|9)\d\d|Apple M\d+ (Pro|Max|Ultra)/i.test(n)) return 'ultra';
  if(/RTX|GTX 1[06]\d\d|RX [5-9]\d{2,3}|Arc|Apple M\d|Radeon Pro/i.test(n)) return 'high';
  if(/Iris|Xe|Vega|Radeon|GTX|Quadro|780M|890M/i.test(n)) return 'medium';
  return 'low'; }

// ---- remember how every basic shape was made, so a rounder copy of it can be made later (see hdGeo in 32-gfx-models.js) ----
{ const am=THREE.BufferGeometry.prototype.applyMatrix4;
  THREE.BufferGeometry.prototype.applyMatrix4=function(m){ this._mx=(this._mx||new THREE.Matrix4()).clone().premultiply(m); this._hd=undefined; return am.call(this,m); }; }
const HDM={on:false,swap:null}; // swap(mesh): set by 32-gfx-models.js
{ const ad=THREE.Object3D.prototype.add;
  THREE.Object3D.prototype.add=function(o){ if(HDM.on&&HDM.swap) for(let k=0;k<arguments.length;k++){ const q=arguments[k]; if(q&&q.isMesh) HDM.swap(q); } return ad.apply(this,arguments); }; }
