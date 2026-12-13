# etdflight-site

www.etdflight.com (GitHub Pages, `CNAME`). English at the root, French in `fr/`.

Pages: home (3D hero, then the suite), about, faq, one page per app (flight-day, legal-till, clean-concept,
preferred-routes: screens, questions slider, how to get it and prices), contact, terms; privacy.html is hand-written.
Prices and store links live in `tools/build.mjs` (`GET`, `STORE`, `SOON`): update them there when they change.

- Edit the words in `tools/build.mjs`, then run `node tools/build.mjs` to regenerate every page (EN + FR).
  Never edit the generated `.html` files by hand, except `privacy.html` (hand-written, FR/EN in one page).
- Styles: `assets/site.css`. Script (Products menu, question ticks, contact form): `assets/site.js`.
- Images: `assets/img/`. App screens: Legal Till and Clean Concept store sets (caption cropped off), ETD Flight Day
  shot from the current app on the local emulator with fictional data (Demo Aviation, C-FDMO), Preferred Routes iPad shots.
  Photos `ph-*.webp` from Unsplash (Unsplash License, credits in terms.html). App icons `app-*.png`.
- Contact form: no server, no third party. It opens the visitor's email app with a `mailto:` to
  support@etdflight.com, or support+<app>@etdflight.com when a product is chosen, subject `[<App name>] …`.
- Preview locally: `python3 -m http.server 8090` in this folder, then http://localhost:8090/.
- Link previews (og:image): `assets/img/share-<app|suite>-<lang>.jpg`, 1200x630, made by `node tools/share-images.mjs` (Google Chrome). Each app page shows its own app; the other pages show the suite.

## Home hero (3D)

- The jet (`assets/models/jet.glb`, CL30 by SnowCrow, CC BY 4.0, credit in every footer; see `assets/models/LICENSE.md`)
  sits in the middle; ETD Flight Suite and the four apps orbit it as glass cards. The page opens on the ETD logo on the tail
  and the camera pulls back to reveal the jet; the cards come into orbit at the end of that shot. Scroll, the app buttons, the cards or the arrow keys
  (when the hero has focus) pick the app; the scene changes with it: night ramp and split-flap board (Flight Day),
  dawn to sunset with the duty-time ring (Legal Till), snow then Type I and Type IV (Clean Concept),
  CYUL to KBOS over a chart (Preferred Routes).
- Files: `assets/hero/hero.js` (page: scroll, buttons, cards, loads the 3D when the hero is on screen),
  `scene.js` (renderer, light, timing of the four scenes), `jet.js` (model, ETD livery, snow and fluids in the shaders),
  `fx.js` (board, ring, snow, spray, lights, ramp, map). Styles at the end of `assets/site.css`.
- Three.js 0.187.0, minified, only the modules used, in `assets/vendor/three-0.187.0/` (import map in the home page).
  To upgrade: copy the new version to a new folder and change `THREE_DIR` in `tools/build.mjs`.
- Still image (`assets/hero/poster.jpg`, shown only without WebGL or without the script): `node tools/hero-poster.mjs`
  after changing the scene (needs Google Chrome). The still image is the end of the opening shot. `node tools/hero-poster.mjs 4 /tmp/s.jpg 13` saves scene 4 (1 = opening, 2-5 = apps) at 13 s elsewhere.
- Reduced motion: no scroll animation, a still frame of each scene. Phones (or touch screens): fewer particles,
  no bloom, smaller shadows. The frame rate is watched: resolution, then bloom, drop if frames run long.
