# Ultimate Football — Full 3D Remake Patch v2

This patch changes the 3D player geometry and stadium scene while intentionally preserving club kit definitions and jersey texture painting.

## Changed files
- `js/gl/hd_geo.js` — updated athletic body proportions and finer mesh subdivisions; adds articulated finger geometry and boot studs skinned to the existing 13-bone rig.
- `js/gl/world.js` — new upper stadium bowl, roof canopy, structural ribs, fascia/LED ribbon and multi-panel floodlight gantries.
- `js/renderer.js` — higher mesh/render presets and draws the rebuilt stadium assets.
- `js/gl/engine.js` — retained the HD lighting, post-processing and GPU skinning path from the prior patch.
- `js/camera.js` — broadcast / long-lens / dynamic / tactical camera modes.
- `js/main.js`, `index.html` — graphics, camera and color-grade settings.

## Preserved
- `data/kits-real.json`, `data/clubs.json`, `data/players.json`
- `js/kit.js`, `js/teamVisuals.js`, `js/gl/hd_paint.js`
- Existing match rules, player animation clips, controls and online logic.

## Install
Extract the ZIP into the project root and allow file replacement. Keep all other project files.

## Validation
JavaScript syntax checks pass for the changed modules. A full visual browser playtest has not been performed in this environment. Ultra quality is GPU intensive; use High or Medium on mobile.
