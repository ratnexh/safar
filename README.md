# सफ़र (Safar)

A 3D auto-rickshaw driving game set in India, made with three.js. Pick up passengers, drop them at their village, watch your petrol and honk at the cows.

## Play

Open `index.html` in a browser. There is nothing to install or build. An internet connection is needed, because three.js and the fonts load from a CDN.

## Places and levels

Four places: Himachal, Rajasthan, Kerala and Ladakh. Each has its own land, trees, buildings and animals, with 5 levels and a free ride.

## Languages

Hindi and English. Use the switch at the top of the menu. The English text is in `js/i18n.js`.

## Controls

| Key | Action |
|---|---|
| W A S D or arrows | Drive |
| Space | Brake |
| H | Horn |
| C | Camera |
| T | Change time of day (free ride only) |
| R | Back to the road |
| M | Music |
| P or Esc | Pause |

Phones get on-screen buttons.

## How the world is made

- Perlin noise mountains
- Catmull-Rom spline road
- Splat-mapped terrain
- Water shader with reflections
- Poisson-disk scattered trees
- Wind shader for grass and trees
- Ray-marched volumetric clouds
- Atmospheric scattering sky
- Endless chunk streaming

All models, textures and sounds are generated in code.

## Files

- `js/core.js`: noise, road and terrain height
- `js/locations.js`: the four places and all level goals
- `js/i18n.js`: English text and the language switch
- `js/surprise.js`: turbo chai, ramps, Holi, the yeti, the flying saucer and other surprises
- `js/sky.js`: sky and clouds
- `js/world.js`: terrain, water, trees, grass and streaming
- `js/props.js`: vehicles, people, animals and buildings
- `js/sound.js`: engine, horn and music
- `js/game.js`: driving, passengers, levels and menus
