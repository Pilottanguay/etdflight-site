// Link preview images (1200x630, og:image) for each app page, EN and FR: assets/img/share-<app|suite>-<lang>.jpg.
// Run: node tools/share-images.mjs (needs Google Chrome). Owner request 2026-12-08: each app page shows its own app when shared.
import fs from 'fs'; import { execFileSync } from 'child_process';
const IMG = new URL('../assets/img', import.meta.url).pathname;
const OUT = IMG; const TMP = fs.mkdtempSync('/tmp/share-');
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const A = {
  'legal-till': { name: 'Legal Till', photo: 'ph-legal-till', shot: 'lt-01-result', phone: true,
    en: 'Max FDP and legal till', fr: 'FDP max et heure limite légale',
    en2: 'Your exact limit, in UTC and local, with the rule behind it.', fr2: 'Votre limite exacte, en UTC et en heure locale, avec la règle derrière.' },
  'clean-concept': { name: 'Clean Concept', photo: 'ph-clean-concept', shot: 'cc-01-result', phone: true,
    en: 'De-icing holdover time', fr: "Temps d'efficacité du dégivrage",
    en2: 'From the METAR to the holdover time, with a timer.', fr2: "Du METAR au temps d'efficacité, avec la minuterie." },
  'flight-day': { name: 'ETD Flight Day', photo: 'ph-flight-day', shot: 'fd-dashboard', phone: false,
    en: 'The EFB + office portal', fr: 'L’EFB + portail du bureau',
    en2: 'Documents, W&B, performance and flight following on the iPad.', fr2: 'Documents, masse et centrage, performances et suivi de vol sur l’iPad.' },
  'preferred-routes': { name: 'Preferred Routes', photo: 'ph-preferred-routes', shot: 'pr-map', phone: false,
    en: 'IFR routes by airport pair', fr: 'Routes IFR par paire d’aéroports',
    en2: 'Ready to send to ForeFlight.', fr2: 'Prêtes à envoyer dans ForeFlight.' },
  'suite': { name: 'ETD Flight Suite', photo: 'ph-hero-cockpit', shot: null,
    en: 'Tools for pilots, dispatchers and operators', fr: 'Des outils pour pilotes, régulateurs et exploitants',
    en2: 'ETD Flight Day · Legal Till · Clean Concept · Preferred Routes', fr2: 'ETD Flight Day · Legal Till · Clean Concept · Preferred Routes' },
};
const font = `<link href="https://fonts.googleapis.com/css2?family=Barlow:wght@500;600&family=Barlow+Condensed:wght@600;700&display=swap" rel="stylesheet">`;
for (const [id, a] of Object.entries(A)) for (const lang of ['en', 'fr']) {
  const icons = id === 'suite'
    ? `<div class="icons">${['flight-day','legal-till','clean-concept','preferred-routes'].map(i=>`<img src="file://${IMG}/app-${i}.png">`).join('')}</div>`
    : `<img class="icon" src="file://${IMG}/app-${id}.png">`;
  const dev = !a.shot ? '' : a.phone
    ? `<div class="phone"><img src="file://${IMG}/${a.shot}.webp"></div>`
    : `<div class="ipad"><img src="file://${IMG}/${a.shot}.webp"></div>`;
  const html = `<!doctype html><html><head><meta charset="utf-8">${font}<style>
  *{margin:0;box-sizing:border-box} body{width:1200px;height:630px;overflow:hidden;font-family:Barlow,sans-serif;color:#fff;background:#00132B}
  .bg{position:absolute;inset:0;background:url(file://${IMG}/${a.photo}.webp) center/cover;filter:saturate(.85)}
  .shade{position:absolute;inset:0;background:linear-gradient(90deg,rgba(0,19,43,.96) 0%,rgba(0,19,43,.88) ${a.shot?'48%':'55%'},rgba(0,19,43,.35) 100%)}
  .txt{position:absolute;left:72px;top:0;bottom:0;width:${a.shot?(a.phone?'640px':'500px'):'900px'};display:flex;flex-direction:column;justify-content:center}
  .icon{width:112px;height:112px;border-radius:26px;box-shadow:0 8px 30px rgba(0,0,0,.45);margin-bottom:30px}
  .icons{display:flex;gap:22px;margin-bottom:34px} .icons img{width:104px;height:104px;border-radius:24px;box-shadow:0 8px 30px rgba(0,0,0,.45)}
  h1{font-family:'Barlow Condensed';font-weight:700;font-size:${id==='suite'?84:78}px;line-height:1;letter-spacing:.5px}
  h2{font-weight:600;font-size:36px;line-height:1.15;margin-top:14px;color:#9fd0ff}
  p{font-weight:500;font-size:25px;line-height:1.35;margin-top:18px;color:#dbe6f2;max-width:${id==='suite'?'980px':'540px'}}
  .url{position:absolute;left:72px;bottom:38px;font-weight:600;font-size:22px;letter-spacing:1.5px;color:#9fb3c8}
  .phone{position:absolute;right:96px;top:44px;width:330px;height:540px;border-radius:44px;background:#0b0f14;padding:12px;box-shadow:0 24px 60px rgba(0,0,0,.6),0 0 0 2px #2a3442}
  .phone img{width:100%;height:100%;object-fit:cover;object-position:top;border-radius:34px}
  .ipad{position:absolute;right:-90px;top:96px;width:700px;height:488px;border-radius:30px;background:#0b0f14;padding:14px;box-shadow:0 24px 60px rgba(0,0,0,.6),0 0 0 2px #2a3442}
  .ipad img{width:100%;height:100%;object-fit:cover;object-position:left top;border-radius:18px}
  </style></head><body><div class="bg"></div><div class="shade"></div>${dev}
  <div class="txt">${icons}<h1>${a.name}</h1><h2>${a[lang]}</h2><p>${a[lang+'2']}</p></div>
  <div class="url">WWW.ETDFLIGHT.COM</div></body></html>`;
  const f = `${TMP}/${id}-${lang}.html`; fs.writeFileSync(f, html);
  execFileSync(CHROME, ['--headless=new','--disable-gpu','--hide-scrollbars','--allow-file-access-from-files','--virtual-time-budget=4000','--window-size=1200,630',`--screenshot=${TMP}/${id}-${lang}.png`,'file://'+f], {stdio:'ignore'});
  execFileSync('sips', ['-s','format','jpeg','-s','formatOptions','86',`${TMP}/${id}-${lang}.png`,'--out',`${OUT}/share-${id}-${lang}.jpg`], {stdio:'ignore'});
}
console.log('done');
