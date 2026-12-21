// Heat Six · starts the game: waits for the fonts (signs are painted with them), then loads the files below in order.
// The game files are plain scripts that share one set of names, so the order matters: later ones use and extend earlier ones.
// Change VERSION whenever you publish, so nobody's browser mixes old and new files.
(function () {
  const VERSION = '2026-12-21a';
  const FILES = [
    'audio', 'phone', 'cloud', 'net', '00-gfx-settings',
    '01-core', '02-world', '03-people-vehicles', '04-cops-effects', '05-weapons', '06-wanted-mission-gps', '07-dev-menu',
    '08-hooks-cutscenes', '09-shops', '10-phone-map', '11-transit', '12-lake-air-tower', '13-streets-sports', '14-subway-walk',
    '15-police-more', '16-story', '17-input-saves', '18-online', '19-online-life', '20-heists',
    '21-story-engine', '22-story-phone', '23-story-crew', '24-story-line', '25-side-jobs', '26-heists-big', '27-fire-falls', '28-laptop-os',
    '29-gfx-build', '29-gfx-batch', '29-gfx-cull', '30-gfx-materials', '31-gfx-post', '32-gfx-models', '33-gfx-cars', '34-gfx-city', '36-gfx-anim', '35-gfx-effects', '37-settings-menus', '38-gfx-craft', '39-gfx-inside', '48-highways', '40-camera-hud-loop', '41-items', '42-fishing', '43-style', '44-fitness', '45-cn-tower', '46-homes', '47-places', '49-pearson',
    '50-community', '51-updates', '52-online-social', '53-vehicle-fixes', '54-jump-climb', '55-pearson-life', '56-outer-city', '58-arcade-games', '57-arcade', '59-kills-deaths', '60-friends', '61-hud-layout', '62-pearson-fence', '62-gps-highways', '62-gun-mods', '65-jet-flame', '66-hud-styles', '67-message-alerts',
    'fz-browser', 'fz-market', 'fz-mail', 'fz-news', 'fz-home', 'fz-social'
  ];
  const btn = document.getElementById('play');
  if (!window.THREE) { btn.textContent = 'Could not load the 3D engine. Check your connection and reload.'; return; }
  const fonts = Promise.race([
    Promise.all([document.fonts.load('40px Anton'), document.fonts.load('800 20px Archivo')]),
    new Promise(r => setTimeout(r, 2000))
  ]);
  const load = () => {
    for (const f of FILES) {
      const s = document.createElement('script');
      s.src = 'js/' + f + '.js?v=' + VERSION;
      s.async = false; // download together, run in order
      s.onerror = () => { btn.disabled = true; btn.textContent = 'Part of the game did not load. Reload the page.'; };
      document.head.appendChild(s);
    }
  };
  const go = () => fonts.then(load, load);
  if (window.HSCOVER) window.HSCOVER.then(go); else go(); // with the cover up, wait until "play" is typed on it
})();
