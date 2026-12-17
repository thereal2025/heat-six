# Heat Six

A browser open-world caper set in Toronto. Plain JavaScript and Three.js, with no build step.

## Run it on your computer

The game is meant to run from a small web server, not by double-clicking `index.html`. If you have Python:

    python -m http.server 8000

Then open http://localhost:8000.

## Where things are

`index.html` holds the page itself (menus, title screen, HUD) and `css/game.css` holds the styling. `js/boot.js` loads every script below **in order**. The order matters: later files build on earlier ones.

| File | What's in it |
| --- | --- |
| `audio.js` | All the sound, made in code |
| `phone.js` | The in-game phone |
| `cloud.js` | Online saves (email codes, Appwrite) |
| `net.js` | The connection between players (PeerJS) |
| `01-core.js` | Setup, map layout, shop list, collisions |
| `02-world.js` | Streets, buildings, parks, weather, time of day |
| `03-people-vehicles.js` | People, cars, driving, traffic |
| `04-cops-effects.js` | Officers on foot, explosions, sparks |
| `05-weapons.js` | Guns, aiming, shooting, drive-bys |
| `06-wanted-mission-gps.js` | Stars, arrests, Back Seat, GPS |
| `07-dev-menu.js` | The dev menu |
| `08-hooks-cutscenes.js` | Hooks other files plug into, cutscenes, menus |
| `09-shops.js` | Shops, robberies, the custom garage |
| `10-phone-map.js` | Phone features, cabs, the big map |
| `11-transit.js` | Streetcars, buses, subway, ferry |
| `12-lake-air-tower.js` | Boats, aircraft, swimming, the Tower |
| `13-streets-sports.js` | Car doors, roadblocks, the stadium, betting |
| `14-subway-walk.js` | Walking around the subway |
| `15-police-more.js` | Police boats and arrests up close |
| `16-story.js` | Missions 2 to 4, the police helicopter |
| `17-input-saves.js` | Controls, save slots, display settings |
| `18-online.js` | Online play, races, deathmatches |
| `19-online-life.js` | Ranks, safehouses, businesses, car exports |
| `20-heists.js` | Online heists |
| `21-story-engine.js` | What every story mission is built from: the cast, scenes, sneaking, chases, checkpoints |
| `22-story-phone.js` | Story chapter 2, The Phone |
| `23-story-crew.js` | Story chapter 3, The Crew, with the Red Rocket heist |
| `24-story-line.js` | Story chapter 4, The Line, with the Relief Line heist, both endings and the credits |
| `25-side-jobs.js` | Repeatable side jobs, phone calls, Becky's Variety |
| `30-camera-hud-loop.js` | Camera, HUD, the main loop |

## Good to know

- **Publishing:** change `VERSION` in `js/boot.js` every time, so players get the new files instead of saved old ones.
- **Closing the site:** set `HSC_ON=true` in `index.html` to bring back the "Closed for repairs" cover. `false` means open.
- **Adding a mission:** copy the pattern in `js/22-story-phone.js`. The top of `js/21-story-engine.js` explains every part of a mission.
- **The city layout:** buildings come from the number `CITY` at the top of `js/02-world.js`. The same number always gives the same city. If you change it, check that the doors, parking lots and job spots are still clear.
