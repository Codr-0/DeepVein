# DEEPVEIN

Modular ES-module version of the single-file `index.html` game, ready for GitHub + Cloudflare Pages with zero build step.

## Folder Structure

```text
index.html          # Cloudflare entry point (HUD, Start Screen, Shop Modal)
_headers            # Cloudflare Pages cache rules for css/ and js/
.gitignore          # Standard OS/editor ignores
css/
  styles.css        # Full UI, HUD, reticle, Bram chat, shop & animation styles
js/
  main.js           # Game loop, physics, cart driving, animations, resize
  data.js           # Ores, drop sizes, pickaxes, backpacks, 9 zones, Bram lines
  state.js          # Game state, pack/pick helpers, Bram chat helpers
  geometry.js       # Analytic cave & trail math + outdoor colliders
  textures.js       # Procedural canvas textures (stone, wood, mud, sky, signs)
  scene.js          # Three.js scene, renderer, camera, lights, player, materials
  viewmodel.js      # Floating 3D pickaxe & hold-F 3D backpack screen
  effects.js        # Particles, metallic deflect sparks, ore drops
  audio.js          # Depth-reactive Web Audio synth, reverb, cart & clang SFX
  ui.js             # Toasts, floating damage/CLANG numbers, Bram shop modal
  interaction.js    # Raycasting state, cart mount/dismount, interact, mining hits
  input.js          # Keyboard, pointer lock, mouse look & drag fallback
  world/
    outdoor.js      # Clearing, sky dome, ridges, trees, boulders, campfire, Bram's den & wallet
    cave.js         # Watertight 8-zone cave, rails, stoppers, minecart, arches, lanterns, motes
    ores.js         # Ore node factory & spawning across zones 1–8
```

## Local Testing

Because the scripts use native ES modules (`type="module"`), browsers block them over `file://`. Run any quick local HTTP server from this folder:

```bash
# Python 3
python3 -m http.server 8000

# or Node
npx serve .
```

Then open `http://localhost:8000`.

## Cloudflare Pages Setup

- **Framework preset:** None
- **Build command:** *(leave empty)*
- **Build output directory:** `/` (repo root where `index.html` lives)
- Every push to your connected branch redeploys automatically.
