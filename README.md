# etdflight-site

www.etdflight.com (GitHub Pages, `CNAME`). English at the root, French in `fr/`.

Pages: home (ring of five cards only), about, faq, one page per app (flight-day, legal-till, clean-concept,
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
