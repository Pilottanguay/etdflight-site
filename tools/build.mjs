// Builds every page of www.etdflight.com, in English (root) and French (/fr/).
//   node tools/build.mjs
// Edit the text here, never the generated .html files (privacy.html excepted: it is written by hand).
import { writeFileSync, mkdirSync, readFileSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SITE = 'https://etdflight.com';
// Version of the stylesheet and script, so browsers fetch the new ones after each publish.
const ASSET_V = createHash('sha1').update(readFileSync(join(dirname(fileURLToPath(import.meta.url)), '..', 'assets', 'site.css'))).update(readFileSync(join(dirname(fileURLToPath(import.meta.url)), '..', 'assets', 'site.js'))).digest('hex').slice(0, 8);
// Version of the hero scripts (assets/hero/), passed to every module they load.
const HERO_DIR = join(ROOT, 'assets', 'hero');
const HERO_V = (() => { const h = createHash('sha1'); for (const f of readdirSync(HERO_DIR).filter((f) => f.endsWith('.js')).sort()) h.update(readFileSync(join(HERO_DIR, f))); return h.digest('hex').slice(0, 8); })();
const THREE_DIR = '/assets/vendor/three-0.187.0';
const HERO_HEAD = `<script type="importmap">{"imports":{"three":"${THREE_DIR}/three.module.js","three/addons/":"${THREE_DIR}/addons/"}}</script>
<link rel="modulepreload" href="/assets/hero/hero.js?v=${HERO_V}">
<script type="module" src="/assets/hero/hero.js?v=${HERO_V}"></script>
`;
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// ---------- icons ----------
const ic = {
  'flight-day': '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2.5"/><path d="M7 9h10M7 13h10M7 17h6"/></svg>',
  'legal-till': '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2.5M9.5 2.5h5"/></svg>',
  'clean-concept': '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 2v20M3.3 7l17.4 10M3.3 17L20.7 7M9 4l3 2 3-2M9 20l3-2 3 2"/></svg>',
  'preferred-routes': '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="5" cy="18" r="2"/><circle cx="19" cy="6" r="2"/><path d="M7 17.5c4-1 3-8 7-9.5 1.5-.6 2.6-1 3.2-1.6"/></svg>',
  chev: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>',
  check: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#00132B" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
  warn: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l10 18H2z"/><path d="M12 10v5M12 18h.01"/></svg>',
};

// ---------- products ----------
const PRODUCTS = ['flight-day', 'legal-till', 'clean-concept', 'preferred-routes'];
const P = {
  'flight-day': { name: 'ETD Flight Day', url: 'https://etd-flight-suite.web.app', status: 'early',
    en: { line: 'The electronic flight bag (EFB): the flight day, documents, W&B, performance and flight following on the iPad, with a portal for operations and the office.', short: 'The EFB + office portal' },
    fr: { line: "Le sac de vol électronique (EFB) : journée de vol, documents, masse et centrage, performances et suivi de vol sur l’iPad, avec un portail pour les opérations et le bureau.", short: 'L’EFB + portail du bureau' } },
  'legal-till': { name: 'Legal Till', url: 'https://legal-till.web.app', status: 'live',
    en: { line: 'Maximum flight duty period and legal till: CAR 700, CAR 604, FAR 117, FAR 135.', short: 'Max FDP and legal till' },
    fr: { line: 'Période de service de vol maximale et heure limite légale : RAC 700, RAC 604, FAR 117, FAR 135.', short: 'FDP max et heure limite légale' } },
  'clean-concept': { name: 'Clean Concept', url: 'https://clean-concept-hot.web.app', status: 'live',
    en: { line: 'Holdover time from the Transport Canada and FAA guidelines.', short: 'De-icing holdover time' },
    fr: { line: "Temps d'efficacité (HOT) selon les lignes directrices de Transport Canada et de la FAA.", short: "Temps d'efficacité du dégivrage" } },
  'preferred-routes': { name: 'Preferred Routes', url: 'https://preferred-routes.web.app', status: 'early',
    en: { line: 'FAA preferred routes and CFS mandatory routes, by airport pair.', short: 'IFR routes by airport pair' },
    fr: { line: 'Routes préférentielles FAA et routes obligatoires du CFS, par paire d’aéroports.', short: 'Routes IFR par paire d’aéroports' } },
};

// ---------- shared words ----------
const T = {
  en: {
    home: 'Home', products: 'Products', contact: 'Contact', terms: 'Terms of Use', privacy: 'Privacy Policy',
    allProducts: 'All products', switchTo: 'Français', switchShort: 'FR', switchLabel: 'Version française',
    skip: 'Skip to content', menu: 'Main',
    live: 'AVAILABLE', early: 'EARLY ACCESS', soon: 'IN PROGRESS', about: 'About', faq: 'FAQ', pricing: 'Pricing', learn: 'See how it works →',
    talk: 'Talk to us',
    disclaimerB: 'Decision-support aids.',
    disclaimer: "ETD Flight tools do not replace official sources (CFS, AIP, AFM, the Canadian Aviation Regulations, NAV CANADA and FAA publications, your operator's SOPs) or the judgment of the pilot-in-command and the dispatcher. You remain responsible for checking every result.",
    rights: 'Logiciels ETD Flight · Québec, Canada', photos: 'Photos: Unsplash', model: '3D model: <a href="https://sketchfab.com/3d-models/bombardier-challenger-300-final-2aa5c1d1004940909f13b184b02ea612" rel="noopener">Challenger 300</a> by SnowCrow, <a href="https://creativecommons.org/licenses/by/4.0/" rel="noopener license">CC BY 4.0</a>, recoloured',
    question: 'Question', open: 'Open',
    screen: 'Real screen, demo data',
    phTitle: 'SCREENSHOT TO COME',
    privacyHref: '/privacy.html#en',
  },
  fr: {
    home: 'Accueil', products: 'Produits', contact: 'Contact', terms: "Conditions d'utilisation", privacy: 'Politique de confidentialité',
    allProducts: 'Tous les produits', switchTo: 'English', switchShort: 'EN', switchLabel: 'English version',
    skip: 'Aller au contenu', menu: 'Principal',
    live: 'DISPONIBLE', early: 'ACCÈS ANTICIPÉ', soon: 'EN COURS', about: 'À propos', faq: 'FAQ', pricing: 'Prix', learn: 'Voir comment ça marche →',
    talk: 'Nous écrire',
    disclaimerB: "Outils d'aide à la décision.",
    disclaimer: "Les outils ETD Flight ne remplacent pas les sources officielles (CFS, AIP, AFM, Règlement de l'aviation canadien, publications de NAV CANADA et de la FAA, SOP de votre exploitant) ni le jugement du commandant de bord et du régulateur de vol. Vous restez responsable de vérifier chaque résultat.",
    rights: 'Logiciels ETD Flight · Québec, Canada', photos: 'Photos : Unsplash', model: 'Modèle 3D : <a href="https://sketchfab.com/3d-models/bombardier-challenger-300-final-2aa5c1d1004940909f13b184b02ea612" rel="noopener">Challenger 300</a> par SnowCrow, <a href="https://creativecommons.org/licenses/by/4.0/" rel="noopener license">CC BY 4.0</a>, couleurs modifiées',
    question: 'Question', open: 'Ouvrir',
    screen: 'Écran réel, données de démonstration',
    phTitle: 'CAPTURE À VENIR',
    privacyHref: '/privacy.html#fr',
  },
};

// Structured data (schema.org) for search engines and AI assistants.
const ORG = { '@context': 'https://schema.org', '@type': 'Organization', name: 'ETD Flight', legalName: 'Logiciels ETD Flight', url: SITE + '/', logo: SITE + '/assets/img/apple-touch-icon.png', email: 'support@etdflight.com', address: { '@type': 'PostalAddress', addressRegion: 'QC', addressCountry: 'CA' } };
const href = (lang, slug) => (lang === 'fr' ? '/fr/' : '/') + (slug === 'index.html' ? '' : slug);
const chip = (lang, s) => `<span class="chip ${s}">${T[lang][s]}</span>`;

// ---------- frame ----------
function page({ lang, slug, title, desc, body, current, head = '' }) {
  // Link preview: each app page shows its own app; other pages show the suite (tools/share-images.mjs).
  const share = `${SITE}/assets/img/share-${PRODUCTS.includes(current) ? current : 'suite'}-${lang}.jpg`;
  const t = T[lang]; const other = lang === 'en' ? 'fr' : 'en';
  const menu = PRODUCTS.map((id) => `<a href="${href(lang, id + '.html')}"${current === id ? ' aria-current="page"' : ''}><span class="ic"><img class="appicon xs" src="/assets/img/app-${id}.png" alt="" width="36" height="36"></span><b translate="no">${P[id].name}</b><small>${esc(P[id][lang].short)}</small></a>`).join('\n');
  return `<!DOCTYPE html>
<html lang="${lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${SITE}${href(lang, slug)}">
<link rel="alternate" hreflang="en" href="${SITE}${href('en', slug)}">
<link rel="alternate" hreflang="fr" href="${SITE}${href('fr', slug)}">
<link rel="alternate" hreflang="x-default" href="${SITE}${href('en', slug)}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:type" content="website">
<meta property="og:url" content="${SITE}${href(lang, slug)}">
<meta property="og:site_name" content="ETD Flight">
<meta property="og:image" content="${share}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(title)}">
<meta name="twitter:description" content="${esc(desc)}">
<meta name="twitter:image" content="${share}">
<script type="application/ld+json">${JSON.stringify(ORG)}</script>
<meta name="theme-color" content="#00132B">
<link rel="icon" href="/assets/img/favicon.png">
<link rel="apple-touch-icon" href="/assets/img/apple-touch-icon.png">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Barlow:wght@400;500;600;700&family=Barlow+Condensed:wght@500;600;700&family=Barlow+Semi+Condensed:wght@500;600&display=swap">
<link rel="stylesheet" href="/assets/site.css?v=${ASSET_V}">
<script src="/assets/site.js?v=${ASSET_V}" defer></script>
${head}</head>
<body>
<a class="skip" href="#main">${t.skip}</a>
<header class="top"><div class="wrap">
  <a class="brand" href="${href(lang, 'index.html')}" aria-label="${t.home} · ETD Flight"><img src="/assets/img/etd-suite-logo.svg" alt="" width="134" height="96"></a>
  <nav class="nav" aria-label="${t.menu}">
    <div class="dd">
      <button type="button" id="products-btn" aria-expanded="false" aria-controls="products-menu"${PRODUCTS.includes(current) ? ' aria-current="page"' : ''}>${t.products} ${ic.chev}</button>
      <div class="menu" id="products-menu">
${menu}
<a class="all" href="${href(lang, 'about.html')}">${t.about} · ETD Flight Suite</a>
<a class="all menu-s" href="${href(lang, 'faq.html')}">${t.faq}</a>
<a class="all menu-s" href="${href(lang, 'pricing.html')}">${t.pricing}</a>
      </div>
    </div>
    <a class="hide-s" href="${href(lang, 'about.html')}"${current === 'about' ? ' aria-current="page"' : ''}>${t.about}</a>
    <a class="hide-s" href="${href(lang, 'faq.html')}"${current === 'faq' ? ' aria-current="page"' : ''}>${t.faq}</a>
    <a class="hide-s" href="${href(lang, 'pricing.html')}"${current === 'pricing' ? ' aria-current="page"' : ''}>${t.pricing}</a>
    <a href="${href(lang, 'contact.html')}"${current === 'contact' ? ' aria-current="page"' : ''}>${t.contact}</a>
    <a class="lang" translate="no" href="${href(other, slug)}" hreflang="${other}" lang="${other}" aria-label="${t.switchLabel}">${t.switchShort}</a>
  </nav>
</div></header>
<main id="main">
${body}
</main>
<aside class="disclaimer" aria-label="${t.disclaimerB}"><div class="wrap">${ic.warn}<p><b>${t.disclaimerB}</b> ${t.disclaimer}</p></div></aside>
<footer class="foot"><div class="wrap">
  <div class="row">
    <a href="${href(lang, 'index.html')}"><img src="/assets/img/etd-suite-logo.svg" alt="ETD Flight Suite" width="62" height="45"></a>
    <nav aria-label="${t.terms}">
      ${PRODUCTS.map((id) => `<a href="${href(lang, id + '.html')}">${P[id].name}</a>`).join('\n      ')}
      <a href="${href(lang, 'about.html')}">${t.about}</a>
      <a href="${href(lang, 'faq.html')}">${t.faq}</a>
      <a href="${href(lang, 'pricing.html')}">${t.pricing}</a>
      <a href="${href(lang, 'contact.html')}">${t.contact}</a>
      <a href="${href(lang, 'terms.html')}">${t.terms}</a>
      <a href="${t.privacyHref}">${t.privacy}</a>
      <a href="${href(other, slug)}" hreflang="${other}" lang="${other}">${t.switchTo}</a>
    </nav>
  </div>
  <small>© <span id="yr">2026</span> ${t.rights} · ${t.photos} · ${t.model}</small>
</div></footer>
</body>
</html>
`;
}


const FLOW = {
  docs: [
    ['doc-tripsheet', 'Trip sheet', 'Tripsheet', 'Trip support', 'Soutien de voyage'],
    ['doc-navlog', 'Navlog', 'Navlog', 'Flight planning', 'Planification de vol'],
    ['doc-briefing', 'Weather briefing', 'Briefing météo', 'METAR · TAF', 'METAR · TAF'],
    ['doc-wb', 'Weight & balance', 'Masse et centrage', 'ForeFlight', 'ForeFlight'],
    ['doc-runway', 'Runway analysis', 'Analyse de piste', 'ForeFlight', 'ForeFlight'],
    ['doc-receipt', 'Fuel receipt', 'Reçu de carburant', 'FBO', 'FBO'],
  ],
  en: { eyebrow: 'ETD Flight Day · the EFB', h: 'Every document of the flight day, in one place.', p: 'Trip sheet from trip support, navlog from flight planning, weather briefing, W&B and runway analysis from ForeFlight, fuel receipts from the FBO: they come from everywhere. ETD Flight Day files each one on its leg and checks them against each other.', note: 'Sample documents with fictional data.', target: 'ETD Flight Day: every document filed on its leg' },
  fr: { eyebrow: 'ETD Flight Day · l’EFB', h: 'Tous les documents de la journée de vol, au même endroit.', p: 'Tripsheet du soutien de voyage, navlog de la planification de vol, briefing météo, masse et centrage et analyse de piste de ForeFlight, reçus de carburant du FBO : ils arrivent de partout. ETD Flight Day range chacun sur son étape et les compare entre eux.', note: 'Documents d’exemple, données fictives.', target: 'ETD Flight Day : chaque document rangé sur son étape' },
};
const CAROUSEL = {
  items: [
    ['fd-dashboard', 'tab', 'flight-day', "Today's flight and preflight requirements", 'Vol du jour et exigences avant vol'],
    ['fd-crosscheck', 'tab', 'flight-day', 'Document cross-check', 'Contre-vérification des documents'],
    ['lt-01-result', 'phone', 'legal-till', 'Maximum FDP and legal till', 'FDP maximale et heure limite légale'],
    ['fd-wb-sign', 'tab', 'flight-day', 'W&B review and signature', 'Revue et signature du W&B'],
    ['cc-01-result', 'phone', 'clean-concept', 'Holdover time with a timer', 'Temps d’efficacité avec minuterie'],
    ['fd-flight-following', 'tab', 'flight-day', 'Flight following', 'Suivi de vol'],
    ['lt-03-acclimatized', 'phone', 'legal-till', 'Acclimatization and time zones', 'Acclimatation et fuseaux horaires'],
    ['fd-expense-fuel', 'tab', 'flight-day', 'Fuel expense with the receipt', 'Dépense de carburant avec le reçu'],
    ['cc-02-weather', 'phone', 'clean-concept', 'Weather from the METAR', 'Météo tirée du METAR'],
    ['op-overview', 'tab', 'flight-day', 'Office portal overview', 'Vue d’ensemble du portail du bureau'],
    ['lt-05-regulations', 'phone', 'legal-till', 'CAR 700, CAR 604, FAR 117, FAR 135', 'RAC 700, RAC 604, FAR 117, FAR 135'],
    ['cc-06-guidelines', 'phone', 'clean-concept', 'The official guidelines, offline', 'Les lignes directrices officielles, hors ligne'],
    ['pr-route-3d', 'tab', 'preferred-routes', 'The published route, in 3D', 'La route publiée, en 3D'],
    ['pr-nat-3d', 'tab', 'preferred-routes', 'North Atlantic, KJFK → LFPG', 'Atlantique Nord, KJFK → LFPG'],
  ],
  en: { eyebrow: 'Inside the apps', h: 'Swipe through the real screens.', prev: 'Previous screen', next: 'Next screen' },
  fr: { eyebrow: 'Dans les apps', h: 'Faites défiler les vrais écrans.', prev: 'Écran précédent', next: 'Écran suivant' },
};
function flow(lang) {
  const f = FLOW[lang]; const L = lang === 'en';
  const docs = FLOW.docs.map(([img, en, fr, sen, sfr], i) => `<li class="doc" style="--i:${i}"><img src="/assets/img/${img}.png" alt="" loading="lazy" decoding="async"><span><b>${esc(L ? en : fr)}</b><small>${esc(L ? sen : sfr)}</small></span></li>`).join('');
  const paths = FLOW.docs.map((_, i) => { const y = 8 + i * 16.8; return `<path d="M0 ${y} C 45 ${y}, 55 50, 90 50" />`; }).join('');
  return `<section class="flow-sec"><div class="wrap">
  <div class="head"><div class="eyebrow">${f.eyebrow}</div><h2>${f.h}</h2><p class="lead">${f.p}</p></div>
  <div class="flow">
    <ul class="docs" role="list">${docs}</ul>
    <svg class="arrows" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><g>${paths}</g><path class="tip" d="M88 44 L99 50 L88 56" /></svg>
    <div class="down" aria-hidden="true"><span></span><span></span><span></span></div>
    <div class="target">${shot(lang, 'fd-documents', 'tab', f.target)}</div>
  </div>
  <p class="note">${f.note}</p>
</div></section>`;
}
function carousel(lang) {
  const c = CAROUSEL[lang]; const L = lang === 'en';
  const items = CAROUSEL.items.map(([img, kind, id, en, fr]) => `<li class="cslide ${kind}"><a href="${href(lang, id + '.html')}"><span class="cimg"><img src="/assets/img/${img}.webp" alt="${esc(P[id].name + ' · ' + (L ? en : fr))}" loading="lazy" decoding="async"></span><span class="ccap"><span class="capp"><img class="appicon xxs" src="/assets/img/app-${id}.png" alt="" width="22" height="22"> ${P[id].name}</span><b>${esc(L ? en : fr)}</b></span></a></li>`).join('');
  return `<section class="car-sec"><div class="wrap">
  <div class="car-head"><div><div class="eyebrow">${c.eyebrow}</div><h2>${c.h}</h2></div>
  <div class="car-btns"><button type="button" class="cbtn" data-dir="-1" aria-label="${c.prev}">←</button><button type="button" class="cbtn" data-dir="1" aria-label="${c.next}">→</button></div></div>
</div>
<ul class="carousel" role="list" tabindex="0" aria-label="${c.eyebrow}">${items}</ul>
</section>`;
}

const PH = { 'flight-day': 'ph-flight-day', 'legal-till': 'ph-legal-till', 'clean-concept': 'ph-clean-concept', 'preferred-routes': 'ph-preferred-routes' };
const PH_HERO = { 'flight-day': 'ph-flight-day', 'legal-till': 'ph-legal-till-night', 'clean-concept': 'ph-clean-concept', 'preferred-routes': 'ph-preferred-routes' };
const PH_BAND = { 'flight-day': 'ph-hero-cockpit', 'legal-till': 'ph-legal-till', 'clean-concept': 'ph-deicing', 'preferred-routes': 'ph-glass-cockpit' };

// Home hero: the jet in the middle, the four apps orbiting it as cards (assets/hero/).
// Scroll, the app buttons, the cards or the arrow keys pick the app; the jet changes with it.
const HERO = {
  en: { label: 'ETD Flight Suite: four apps, and Ops Sched in progress', tabs: 'Choose an app', open: 'Open the page →', hint: 'Scroll to fly through the apps', story: 'Our story →', trial: 'Try Legal Till free →', prices: 'See prices', apps: '4 apps',
    slogan: 'Always one tool short?', inside: 'Scroll to see what’s inside.', load: 'Preflight check', swipe: 'Swipe to turn the cards' },
  fr: { label: 'ETD Flight Suite : quatre apps, et Ops Sched en cours', tabs: 'Choisir une app', open: 'Ouvrir la page →', hint: 'Faites défiler pour passer d’une app à l’autre', story: 'Notre histoire →', trial: 'Essayer Legal Till gratuitement →', prices: 'Voir les prix', apps: '4 apps',
    slogan: 'Il vous manque toujours un outil?', inside: 'Faites défiler pour voir ce qu’il y a dedans.', load: 'Vérification prévol', swipe: 'Glissez pour tourner les cartes' },
};
// Ops Sched: in progress, a card in the hero only (no page yet; the button opens the contact form).
// The card shows a week of shifts in the colours of the app (fictional initials, no real people); the 3D scene shows the swap.
const OPS = { id: 'ops-sched', name: 'Ops Sched', status: 'soon',
  en: { eyebrow: 'Scheduling · Airline OCC', hook: 'Shift schedules for the 24/7 operations centre.', line: 'For airline operations control departments: dispatch, crew scheduling, crew tracking, maintenance control. Set up for your department, with or without a collective agreement.', card: 'Schedules for the 24/7 operations centre.', open: 'Ask about it →',
    D: 'D', days: ['M', 'T', 'W', 'T', 'F', 'S', 'S'] },
  fr: { eyebrow: 'Horaires · OCC aérien', hook: 'Les horaires du centre des opérations, 24 h sur 24.', line: 'Pour les départements du contrôle des opérations des compagnies aériennes : régulation des vols, affectation et suivi des équipages, contrôle de maintenance. Monté pour votre département, avec ou sans convention collective.', card: 'Les horaires du centre des opérations 24/7.', open: 'Nous en parler →',
    D: 'J', days: ['L', 'M', 'M', 'J', 'V', 'S', 'D'] },
};
// a week of shifts: D day (J in French), N night, - off
const OPS_WEEK = [['AL', 'DD--NNN'], ['BK', 'NN--DDD'], ['CR', '--DDN--'], ['DM', 'DD-NN--']];
function opsWeek(lang) {
  const o = OPS[lang];
  const head = `<i class="os-h"></i>` + o.days.map((d) => `<i class="os-h">${d}</i>`).join('');
  const rows = OPS_WEEK.map(([who, w], r) => `<i class="os-who">${who}</i>` + [...w].map((c, d) => {
    return c === '-' ? `<i class="os-off"></i>` : `<i class="os-${c === 'D' ? 'd' : 'n'}">${c === 'D' ? o.D : 'N'}</i>`;
  }).join('')).join('');
  return `<span class="h3c-shot sched">${head}${rows}</span>`;
}
const HERO_SHOT = { 'flight-day': ['fd-dashboard', 'tab'], 'legal-till': ['lt-01-result', 'phone'], 'clean-concept': ['cc-01-result', 'phone'], 'preferred-routes': ['pr-route-3d', 'tab'] };
function hero(lang) {
  const h = HOME[lang]; const s = HERO[lang];
  // first: the suite itself, opened by the camera pulling back from the tail of the jet
  const suitePanel = `<article class="h3-panel" id="h3p-suite" role="tabpanel" aria-labelledby="h3t-suite" tabindex="-1">
      <h2>${esc(s.slogan)}</h2>
      <p class="h3-hook">${esc(s.inside)}</p>
      <p class="h3-desc">${esc(h.lead)}</p>
      <div class="ctas"><a class="btn pri" href="${href(lang, 'legal-till.html#get')}">${s.trial}</a><a class="btn" href="${href(lang, 'pricing.html')}">${s.prices}</a></div>
      <a class="h3-story" href="${href(lang, 'about.html')}">${s.story}</a>
    </article>`;
  const suiteTab = `<button type="button" role="tab" id="h3t-suite" aria-controls="h3p-suite" aria-selected="true"><img class="h3-suite-ic" src="/assets/img/etd-suite-logo.svg" alt="" width="28" height="28"><span translate="no">ETD Flight Suite</span></button>`;
  const suiteCard = `<a class="h3-card" href="${href(lang, 'about.html')}" data-k="0" tabindex="-1" aria-hidden="true">
      <span class="h3c-top"><img class="h3-suite-ic" src="/assets/img/etd-suite-logo.svg" alt="" width="44" height="44"><span><b translate="no">ETD Flight Suite</b><span class="chip live">${s.apps}</span></span></span>
      <span class="h3c-line">${esc(h.suiteH)}</span>
      <span class="h3c-shot icons">${PRODUCTS.map((id) => `<img src="/assets/img/app-${id}.png" alt="" width="56" height="56">`).join('')}</span>
    </a>`;
  const panels = PRODUCTS.map((id, k) => `<article class="h3-panel" id="h3p-${id}" role="tabpanel" aria-labelledby="h3t-${id}" tabindex="-1">
      <div class="h3-meta"><img class="appicon" src="/assets/img/app-${id}.png" alt="" width="52" height="52"><span class="eyebrow">${esc(PROD[id][lang].eyebrow)}</span>${chip(lang, P[id].status)}</div>
      <h2 translate="no">${P[id].name}</h2>
      <p class="h3-hook">${esc(PROD[id][lang].h1)}</p>
      <p class="h3-desc">${esc(P[id][lang].line)}</p>
      <a class="btn pri" href="${href(lang, id + '.html')}">${s.open}</a>
    </article>`).join('\n    ') + `
    <article class="h3-panel" id="h3p-${OPS.id}" role="tabpanel" aria-labelledby="h3t-${OPS.id}" tabindex="-1">
      <div class="h3-meta"><img class="appicon" src="/assets/img/app-${OPS.id}.png" alt="" width="52" height="52"><span class="eyebrow">${esc(OPS[lang].eyebrow)}</span>${chip(lang, OPS.status)}</div>
      <h2 translate="no">${OPS.name}</h2>
      <p class="h3-hook">${esc(OPS[lang].hook)}</p>
      <p class="h3-desc">${esc(OPS[lang].line)}</p>
      <a class="btn pri" href="${href(lang, 'contact.html?product=' + OPS.id)}">${OPS[lang].open}</a>
    </article>`;
  const tabs = suiteTab + PRODUCTS.map((id, k) => `<button type="button" role="tab" id="h3t-${id}" aria-controls="h3p-${id}" aria-selected="false" tabindex="-1"><img src="/assets/img/app-${id}.png" alt="" width="28" height="28"><span translate="no">${P[id].name}</span></button>`).join('')
    + `<button type="button" role="tab" id="h3t-${OPS.id}" aria-controls="h3p-${OPS.id}" aria-selected="false" tabindex="-1"><img src="/assets/img/app-${OPS.id}.png" alt="" width="28" height="28"><span translate="no">${OPS.name}</span></button>`;
  const cards = suiteCard + '\n    ' + PRODUCTS.map((id, k) => `<a class="h3-card" href="${href(lang, id + '.html')}" data-k="${k + 1}" tabindex="-1" aria-hidden="true">
      <span class="h3c-top"><img src="/assets/img/app-${id}.png" alt="" width="44" height="44"><span><b translate="no">${P[id].name}</b>${chip(lang, P[id].status)}</span></span>
      <span class="h3c-line">${esc(PROD[id][lang].h1)}</span>
      <span class="h3c-shot ${HERO_SHOT[id][1]}"><img src="/assets/img/${HERO_SHOT[id][0]}.webp" alt="" loading="lazy" decoding="async"></span>
    </a>`).join('\n    ') + `
    <a class="h3-card h3c-ops" href="${href(lang, 'contact.html?product=' + OPS.id)}" data-k="${PRODUCTS.length + 1}" tabindex="-1" aria-hidden="true">
      <span class="h3c-top"><img src="/assets/img/app-${OPS.id}.png" alt="" width="44" height="44"><span><b translate="no">${OPS.name}</b>${chip(lang, OPS.status)}</span></span>
      <span class="h3c-line">${esc(OPS[lang].card)}</span>
      ${opsWeek(lang)}
    </a>`;
  return `<section class="hero3d" aria-label="${s.label}" tabindex="-1" data-v="${HERO_V}" style="--h3n:${PRODUCTS.length + 2}">
<div class="h3-pin">
  <div class="h3-sky" aria-hidden="true"></div>
  <img class="h3-poster" src="/assets/hero/poster.jpg" alt="" width="1600" height="900" loading="lazy" decoding="async">
  <div class="h3-back" aria-hidden="true"></div>
  <canvas class="h3-gl" aria-hidden="true"></canvas>
  <div class="h3-load" aria-hidden="true"><img src="/assets/img/etd-suite-logo.svg" alt="" width="268" height="192"><span class="h3-load-trail"><i></i></span><span class="h3-load-txt">${s.load}</span></div>
  <div class="h3-swipe" aria-hidden="true"><svg viewBox="0 0 48 56" width="46" height="54"><circle class="h3-tap" cx="17" cy="9" r="8"/><path d="M17 6.5a3.6 3.6 0 0 1 3.6 3.6v14.2l1.1-.3a3.4 3.4 0 0 1 6.3.9 3.4 3.4 0 0 1 5.9 1.4 3.4 3.4 0 0 1 6.1 2.1v9.4c0 7.2-5.1 12.7-12 12.7h-3.6c-3.4 0-6.6-1.6-8.6-4.4l-7.6-10.4a3.4 3.4 0 0 1 5-4.6l4.2 3.6V10.1A3.6 3.6 0 0 1 17 6.5z"/></svg><span>${s.swipe}</span></div>
  <div class="h3-front" aria-hidden="true">
    ${cards}
  </div>
  <div class="h3-ui">
    <div class="h3-copy">
      <h1 class="vh">${h.h1}</h1>
      <div class="h3-panels">
    ${suitePanel}
    ${panels}
      </div>
    </div>
    <div class="h3-nav">
      <div class="h3-tabs" role="tablist" aria-label="${s.tabs}">${tabs}</div>
      <p class="h3-hint" aria-hidden="true">${s.hint}</p>
    </div>
  </div>
</div>
</section>`;
}

// ---------- pieces ----------
function shot(lang, img, kind, alt, ph) {
  if (!img) return `<figure class="fig"><div class="shot placeholder ${kind === 'tab' ? 'tabph' : ''}" role="img" aria-label="${esc(ph)}"><b>${T[lang].phTitle}</b><span>${esc(ph)}</span></div></figure>`;
  const [w, h] = kind === 'phone' ? [640, 1045] : [1280, 889];
  return `<figure class="fig"><div class="shot ${kind}"><img src="/assets/img/${img}.webp" alt="${esc(alt)}" width="${w}" height="${h}" loading="lazy" decoding="async"></div><figcaption>${T[lang].screen}</figcaption></figure>`;
}

function questions(lang, list, { showProduct = true } = {}) {
  const t = T[lang];
  return `<div class="qs">\n` + list.map((q, i) => {
    const p = q.product && P[q.product];
    const link = showProduct && p ? `<a class="go" href="${href(lang, q.product + '.html')}"><img class="appicon xxs" src="/assets/img/app-${q.product}.png" alt="" width="28" height="28"> ${p.name} →</a>` : '';
    return `<section class="q${i % 2 ? ' alt' : ''}" aria-labelledby="q${i + 1}"><div class="wrap">
  <div class="txt">
    <div class="tick"><span class="box">${ic.check}</span><span>${t.question} ${i + 1}/${list.length} · ${q.tag}</span><span class="st" aria-hidden="true"></span></div>
    <h2 id="q${i + 1}">${q.q}</h2>
    <p class="ans">${q.a}</p>
    ${link}
  </div>
  ${shot(lang, q.img, q.kind, q.alt, q.ph || '')}
</div></section>`;
  }).join('\n') + '\n</div>';
}

function cards(lang, here) {
  const t = T[lang];
  return `<div class="cards">\n` + PRODUCTS.map((id) => `<a class="card${id === here ? ' here' : ''}" href="${href(lang, id + '.html')}">
  <div class="row"><img class="appicon sm" src="/assets/img/app-${id}.png" alt="" width="44" height="44">${chip(lang, P[id].status)}</div>
  <h3 translate="no">${P[id].name}</h3>
  <p>${esc(P[id][lang].line)}</p>
  <span class="more">${t.learn}</span>
</a>`).join('\n') + '\n</div>';
}

// ---------- home ----------
const HOME = {
  en: {
    title: 'ETD Flight — EFB and pilot tools: duty time, de-icing, IFR routes',
    desc: 'ETD Flight Suite is an electronic flight bag in four apps: ETD Flight Day (documents, W&B, performance, flight following, expenses and an office portal), Legal Till (max flight duty period), Clean Concept (de-icing holdover time) and Preferred Routes (IFR routes). Built in Québec.',
    eyebrow: 'ETD Flight Suite',
    h1: 'A real EFB, and the tools pilots use every day.',
    lead: 'ETD Flight Day is the electronic flight bag, on the iPad in the cockpit, with a portal for the office. Legal Till, Clean Concept and Preferred Routes answer the everyday questions: duty time, de-icing, IFR routes. Every result shows the rule it comes from: a decision aid, never a replacement. Built by pilots and dispatchers.',
    start: 'Take the pre-flight check', see: 'Talk to us',
    heroAlt: ['ETD Flight Day on iPad: today’s flight, preflight requirements and a document cross-check', 'Legal Till on a phone: maximum FDP and legal till', 'Clean Concept on a phone: holdover time with a countdown'],
    suiteEyebrow: 'ETD Flight Suite',
    suiteH: 'The EFB, and three everyday tools.',
    suiteP: 'ETD Flight Day carries the whole flight day. Three smaller apps answer the questions pilots ask every day. Each one works on its own.',
    efbLabel: 'The EFB', toolsH: 'Everyday tools for pilots',
    replaces: { 'flight-day': 'Replaces the trip folder, the signed load sheet and the receipts envelope.', 'legal-till': 'Replaces the duty-time tables and the mental math.', 'clean-concept': 'Replaces the holdover-time binder on the ramp.', 'preferred-routes': 'Replaces searching the CFS and the FAA route lists.' },
    efbNote: 'Using an EFB in commercial operations may require an authorization from Transport Canada or the FAA. That authorization remains the operator’s responsibility.',
    qEyebrow: 'Pre-flight check · 8 questions', qH: 'A few questions before you fly.', qP: 'Answer them honestly. By the last one, you won’t have any questions left. Every answer is a real screen from the suite.',
    qs: [
      { tag: 'ETD Flight Day', product: 'flight-day', img: 'fd-documents', kind: 'tab', alt: 'ETD Flight Day documents screen: tripsheet, navlog, briefing, W&B and performance filed on leg 1 of the fictional C-FDMO',
        q: 'Are you still flying with paper in your cockpit?',
        a: '<strong>ETD Flight Day puts the whole flight day on the iPad.</strong> Tripsheet, navlog, briefing, weight and balance and performance: import the PDFs and each one lands on its leg, ready to open.' },
      { tag: 'Legal Till', product: 'legal-till', img: 'lt-01-result', kind: 'phone', alt: 'Legal Till result: maximum FDP 10:00 and legal till 19:00Z under CAR 700',
        q: 'Do you know exactly the maximum duty you can do today?',
        a: '<strong>Legal Till gives your maximum flight duty period and the time you are legal till,</strong> in UTC and local time, under CAR 700, CAR 604, FAR 117 or FAR 135.' },
      { tag: 'Preferred Routes', product: 'preferred-routes', img: null, kind: 'tab', ph: 'Preferred Routes: published IFR routes for an airport pair, on a map.',
        q: 'Which IFR route is published between your two airports?',
        a: '<strong>Preferred Routes shows the FAA preferred routes, coded departure routes and the CFS mandatory IFR routes for an airport pair,</strong> on a map, before you plan in your flight planning tool.' },
      { tag: 'Clean Concept', product: 'clean-concept', img: 'cc-01-result', kind: 'phone', alt: 'Clean Concept holdover time 0:45 to 1:35 with a countdown timer',
        q: 'Light snow, −6 °C, Type IV: how long is your holdover time?',
        a: '<strong>Clean Concept reads the METAR, finds the official table and counts down</strong> from the start of your final anti-icing step. Transport Canada and FAA guidelines.' },
      { tag: 'ETD Flight Day', product: 'flight-day', img: 'fd-crosscheck', kind: 'tab', alt: 'Navlog review in ETD Flight Day: values read from the PDF, with a cross-check flagging that it was prepared with another load than the W&B',
        q: 'Does your navlog really agree with your weight and balance?',
        a: '<strong>Flight Day compares the documents for you.</strong> If the navlog was prepared with another load than the W&amp;B, you see the difference before you leave, not after.' },
      { tag: 'Legal Till', product: 'legal-till', img: 'lt-03-acclimatized', kind: 'phone', alt: 'Legal Till asking where the crew was last acclimatized',
        q: 'Report in Paris, body still on Montréal time: which limit applies?',
        a: '<strong>Legal Till asks where you were last acclimatized</strong> and takes the reference time from there, with the regulation table behind the limit one tap away.' },
      { tag: 'Clean Concept', product: 'clean-concept', img: 'cc-02-weather', kind: 'phone', alt: 'Clean Concept loading the weather at the airport from the latest METAR',
        q: 'Still decoding the METAR on the ramp?',
        a: '<strong>Type the station: Clean Concept loads temperature, visibility and precipitation from the latest METAR.</strong> Always yours to correct.' },
      { tag: 'ETD Flight Day', product: 'flight-day', img: 'op-overview', kind: 'tab', alt: 'ETD Flight Day office portal overview for the fictional operator Demo Aviation: accounting queue, pilot reports, reimbursements, archive and flight tracker',
        q: 'How do receipts and flight information get to operations and accounting?',
        a: '<strong>Straight from the iPad to the office portal.</strong> The crew enters fuel, hotel and other expenses with a picture of the receipt; operations and accounting see the closed flight days, pilot reports and reimbursements in one overview.' },
    ],
    finH: 'Any questions left?',
    finP: 'No? Then it’s time to put ETD Flight Day and its tools in your flight bag. Write to us for access, a demo or a question about your operation.',
    finCta: 'Ask us anything',
  },
  fr: {
    title: 'ETD Flight — EFB et outils pour pilotes : temps de service, dégivrage, routes IFR',
    desc: 'ETD Flight Suite est un sac de vol électronique en quatre apps : ETD Flight Day (documents, masse et centrage, performances, suivi de vol, dépenses et portail du bureau), Legal Till (période de service de vol maximale), Clean Concept (temps d’efficacité du dégivrage) et Preferred Routes (routes IFR). Conçu au Québec.',
    eyebrow: 'ETD Flight Suite',
    h1: 'Un vrai EFB, et les outils que les pilotes utilisent chaque jour.',
    lead: 'ETD Flight Day est le sac de vol électronique, sur l’iPad dans le cockpit, avec un portail pour le bureau. Legal Till, Clean Concept et Preferred Routes répondent aux questions de tous les jours : temps de service, dégivrage, routes IFR. Chaque résultat montre la règle d’où il vient : une aide à la décision, jamais un remplacement. Conçu par des pilotes et des régulateurs de vol.',
    start: 'Faire la vérification avant vol', see: 'Nous écrire',
    heroAlt: ['ETD Flight Day sur iPad : vol du jour, exigences avant vol et contre-vérification des documents', 'Legal Till sur téléphone : FDP maximale et heure limite légale', 'Clean Concept sur téléphone : temps d’efficacité avec compte à rebours'],
    suiteEyebrow: 'ETD Flight Suite',
    suiteH: 'L’EFB, et trois outils du quotidien.',
    suiteP: 'ETD Flight Day porte toute la journée de vol. Trois apps plus petites répondent aux questions que les pilotes se posent chaque jour. Chacune fonctionne seule.',
    efbLabel: 'L’EFB', toolsH: 'Les outils du quotidien des pilotes',
    replaces: { 'flight-day': 'Remplace la pochette de vol, le devis de masse et centrage signé et l’enveloppe de reçus.', 'legal-till': 'Remplace les tableaux de temps de service et le calcul mental.', 'clean-concept': 'Remplace le cartable des temps d’efficacité sur l’aire de trafic.', 'preferred-routes': 'Remplace la recherche dans le CFS et les listes de routes de la FAA.' },
    efbNote: 'L’utilisation d’un EFB en exploitation commerciale peut exiger une autorisation de Transport Canada ou de la FAA. Cette autorisation reste la responsabilité de l’exploitant.',
    qEyebrow: 'Vérification avant vol · 8 questions', qH: 'Quelques questions avant le départ.', qP: 'Répondez franchement. À la dernière, il ne vous restera plus de questions. Chaque réponse est un vrai écran de la suite.',
    qs: [
      { tag: 'ETD Flight Day', product: 'flight-day', img: 'fd-documents', kind: 'tab', alt: 'Écran Documents d’ETD Flight Day : tripsheet, navlog, briefing, W&B et performances rangés sur l’étape 1 du C-FDMO fictif',
        q: 'Travaillez-vous encore avec du papier dans votre cockpit?',
        a: '<strong>ETD Flight Day met toute la journée de vol sur l’iPad.</strong> Tripsheet, navlog, briefing, masse et centrage et performances : importez les PDF et chacun se range sur son étape, prêt à ouvrir.' },
      { tag: 'Legal Till', product: 'legal-till', img: 'lt-01-result', kind: 'phone', alt: 'Résultat de Legal Till : FDP maximale 10:00 et légal jusqu’à 19:00Z selon le RAC 700',
        q: 'Aimeriez-vous savoir exactement le temps de service maximal que vous pouvez faire?',
        a: '<strong>Legal Till donne votre période de service de vol maximale et l’heure jusqu’à laquelle vous êtes légal,</strong> en UTC et en heure locale, selon le RAC 700, le RAC 604, la FAR 117 ou la FAR 135.' },
      { tag: 'Preferred Routes', product: 'preferred-routes', img: null, kind: 'tab', ph: 'Preferred Routes : routes IFR publiées pour une paire d’aéroports, sur une carte.',
        q: 'Quelle route IFR est publiée entre vos deux aéroports?',
        a: '<strong>Preferred Routes affiche les routes préférentielles et les routes de départ codées (CDR) de la FAA et les routes IFR obligatoires du CFS pour une paire d’aéroports,</strong> sur une carte, avant de planifier dans votre outil de planification.' },
      { tag: 'Clean Concept', product: 'clean-concept', img: 'cc-01-result', kind: 'phone', alt: 'Clean Concept : temps d’efficacité de 0:45 à 1:35 avec minuterie',
        q: 'Neige légère, −6 °C, Type IV : quel est votre temps d’efficacité?',
        a: '<strong>Clean Concept lit le METAR, trouve le tableau officiel et lance le compte à rebours</strong> dès le début de la dernière étape d’antigivrage. Lignes directrices de Transport Canada et de la FAA.' },
      { tag: 'ETD Flight Day', product: 'flight-day', img: 'fd-crosscheck', kind: 'tab', alt: 'Revue du navlog dans ETD Flight Day : valeurs lues dans le PDF et contre-vérification signalant qu’il a été préparé avec une autre charge que le W&B',
        q: 'Votre navlog concorde-t-il vraiment avec votre masse et centrage?',
        a: '<strong>Flight Day compare les documents pour vous.</strong> Si le navlog a été préparé avec une autre charge que le W&amp;B, vous voyez l’écart avant de partir, pas après.' },
      { tag: 'Legal Till', product: 'legal-till', img: 'lt-03-acclimatized', kind: 'phone', alt: 'Legal Till demande où l’équipage était acclimaté en dernier',
        q: 'Présentation à Paris, le corps encore à l’heure de Montréal : quelle limite s’applique?',
        a: '<strong>Legal Till vous demande où vous étiez acclimaté en dernier</strong> et prend l’heure de référence à partir de là, avec le tableau du règlement derrière la limite à un geste.' },
      { tag: 'Clean Concept', product: 'clean-concept', img: 'cc-02-weather', kind: 'phone', alt: 'Clean Concept charge la météo de l’aéroport à partir du dernier METAR',
        q: 'Vous décodez encore le METAR sur l’aire de trafic?',
        a: '<strong>Entrez la station : Clean Concept tire la température, la visibilité et les précipitations du dernier METAR.</strong> Vous pouvez toujours corriger.' },
      { tag: 'ETD Flight Day', product: 'flight-day', img: 'op-overview', kind: 'tab', alt: 'Vue d’ensemble du portail du bureau ETD Flight Day pour l’exploitant fictif Demo Aviation : file comptable, rapports de pilote, remboursements, archives et suivi des vols',
        q: 'Comment les reçus et l’information du vol se rendent-ils aux opérations et à la comptabilité?',
        a: '<strong>Directement de l’iPad au portail du bureau.</strong> L’équipage saisit carburant, hôtel et autres dépenses avec la photo du reçu; les opérations et la comptabilité voient les journées de vol fermées, les rapports de pilote et les remboursements dans une seule vue.' },
    ],
    finH: 'Il vous reste des questions?',
    finP: 'Non? Alors il est temps de mettre ETD Flight Day et ses outils dans votre sac de vol. Écrivez-nous pour un accès, une démonstration ou une question sur votre exploitation.',
    finCta: 'Posez-nous vos questions',
  },
};

function suiteSection(lang) {
  const h = HOME[lang]; const t = T[lang];
  const card = (id, extra = '') => `<a class="card${extra}" href="${href(lang, id + '.html')}">
  ${extra ? '' : `<span class="cph"><img src="/assets/img/${PH[id]}.webp" alt="" loading="lazy" decoding="async"></span>`}
  <div class="row"><img class="appicon sm" src="/assets/img/app-${id}.png" alt="" width="44" height="44">${chip(lang, P[id].status)}</div>
  <h3 translate="no">${P[id].name}</h3>
  <p>${esc(P[id][lang].line)}</p>
  <p class="repl">${esc(h.replaces[id])}</p>
  <span class="more">${t.learn}</span>
</a>`;
  const fd = 'flight-day';
  const efb = `<div class="efb-feature" style="--ph:url(/assets/img/ph-flight-day.webp)">
  <div class="efb-txt">
    <div class="eyebrow">${h.efbLabel}</div>
    ${card(fd, ' big')}
  </div>
  ${shot(lang, 'fd-wb-sign', 'tab', lang === 'en' ? 'ETD Flight Day: review and sign the W&B of the fictional C-FDMO on the iPad' : 'ETD Flight Day : revue et signature du W&B du C-FDMO fictif sur l’iPad')}
</div>`;
  const tools = PRODUCTS.filter((id) => id !== fd).map((id) => card(id)).join('\n');
  return `<section class="suite" id="products"><div class="wrap">
  <div class="head">
    <div class="eyebrow">${h.suiteEyebrow}</div>
    <h2>${h.suiteH}</h2>
    <p class="lead">${h.suiteP}</p>
  </div>
  ${efb}
  <p class="note efbnote">${h.efbNote}</p>
  <h3 class="tools-h">${h.toolsH}</h3>
  <div class="cards tools">
${tools}
  </div>
</div></section>`;
}

const BESIDE = {
  en: { h: 'Works beside the tools you already use.', p: 'Legal Till, Clean Concept and Preferred Routes each answer one question, fast. They sit next to ForeFlight, Garmin Pilot or whatever your operator already runs, on the phone, the iPad or a computer. Nothing to switch, nothing to migrate.', cta: 'See prices and free trials →' },
  fr: { h: 'Fonctionne à côté des outils que vous utilisez déjà.', p: 'Legal Till, Clean Concept et Preferred Routes répondent chacune à une question, vite. Elles s’ajoutent à ForeFlight, Garmin Pilot ou à ce que votre exploitant utilise déjà, sur le téléphone, l’iPad ou l’ordinateur. Rien à changer, rien à migrer.', cta: 'Voir les prix et les essais gratuits →' },
};
function beside(lang) {
  const b = BESIDE[lang];
  return `<section class="band beside"><div class="wrap">
  <h2>${b.h}</h2>
  <p class="lead">${b.p}</p>
  <div class="ctas"><a class="btn pri" href="${href(lang, 'pricing.html')}">${b.cta}</a></div>
</div></section>`;
}
function home(lang) {
  const h = HOME[lang];
  const body = `${hero(lang)}\n${suiteSection(lang)}\n${beside(lang)}`;
  return page({ lang, slug: 'index.html', title: h.title, desc: h.desc, body, current: 'home', head: HERO_HEAD });
}

// ---------- about ----------
const ABOUT = {
  en: {
    title: 'About ETD Flight — an EFB built by pilots and dispatchers', desc: 'ETD Flight is a Canadian company created by people who have worked in aviation for nearly 20 years: dispatchers, flight operations specialists and pilots.',
    eyebrow: 'About ETD Flight', h1: 'Built by people who dispatch and fly.',
    lead: 'ETD Flight is a Canadian company created by people who have worked in the aviation industry for nearly 20 years.',
    storyH: 'Our story',
    story: ['Dispatchers, flight operations specialists and pilots took part in building our tools. We have built crew pairings, released flights and flown them. We have done the duty-time arithmetic at the end of a long day, planned routes between Canada and the United States and had them amended by ATC, and stood on the ramp on winter mornings where every minute of holdover time counts.', 'We build the tools we wanted to have on those days.'],
    goalH: 'Our goal',
    goal: 'Take the paper out of the flight bag and the guesswork out of the everyday questions, starting with small operators. One electronic flight bag, ETD Flight Day, carries the whole flight day from the cockpit to the office. Three everyday tools answer the questions pilots ask every day: how long am I legal, how long will my de-icing hold, which IFR route is published.',
    beliefsH: 'What we believe',
    beliefs: [['Official sources first.', 'Every result shows the rule or the publication it comes from, so you can check it in seconds.'], ['Look like the cockpit.', 'Our apps follow the logic of modern integrated avionics: data strips, labelled frames, a fixed colour code, one main action per screen.'], ['Simple under pressure.', 'One question at a time, big touch targets, works offline.'], ['A decision aid, never a replacement.', 'Our apps do not replace the regulations, official publications, your operator’s manuals or the judgement of the pilot-in-command and the dispatcher.']],
    where: 'Québec, Canada. Apps in English, website in English and French.',
  },
  fr: {
    title: 'À propos d’ETD Flight — un EFB conçu par des pilotes et des régulateurs', desc: 'ETD Flight est une entreprise canadienne créée par des gens qui travaillent dans l’aviation depuis près de 20 ans : régulateurs de vol, spécialistes des opérations aériennes et pilotes.',
    eyebrow: 'À propos d’ETD Flight', h1: 'Conçu par des régulateurs de vol et des pilotes.',
    lead: 'ETD Flight est une entreprise canadienne créée par des gens qui travaillent dans l’industrie aéronautique depuis près de 20 ans.',
    storyH: 'Notre histoire',
    story: ['Des régulateurs de vol, des spécialistes des opérations aériennes et des pilotes ont participé à la création de nos outils. Nous avons bâti des rotations d’équipage, autorisé des vols et nous les avons pilotés. Nous avons fait le calcul du temps de service au bout d’une longue journée, planifié des routes entre le Canada et les États-Unis et nous les sommes fait modifier par l’ATC, et nous avons été sur l’aire de trafic les matins d’hiver où chaque minute de temps d’efficacité compte.', 'Nous construisons les outils que nous aurions voulu avoir ces jours-là.'],
    goalH: 'Notre objectif',
    goal: 'Sortir le papier du sac de vol et l’incertitude des questions de tous les jours, en commençant par les petits exploitants. Un sac de vol électronique, ETD Flight Day, porte toute la journée de vol du cockpit jusqu’au bureau. Trois outils du quotidien répondent aux questions que les pilotes se posent chaque jour : jusqu’à quand suis-je légal, combien de temps tiendra mon dégivrage, quelle route IFR est publiée.',
    beliefsH: 'Ce en quoi nous croyons',
    beliefs: [['Les sources officielles d’abord.', 'Chaque résultat montre la règle ou la publication d’où il vient, pour que vous puissiez le vérifier en quelques secondes.'], ['Ressembler au cockpit.', 'Nos apps suivent la logique de l’avionique intégrée moderne : bandeaux de données, cadres étiquetés, code de couleurs fixe, une action principale par écran.'], ['Simple sous pression.', 'Une question à la fois, de grandes cibles tactiles, fonctionne hors ligne.'], ['Une aide à la décision, jamais un remplacement.', 'Nos apps ne remplacent pas la réglementation, les publications officielles, les manuels de votre exploitant ni le jugement du commandant de bord et du régulateur de vol.']],
    where: 'Québec, Canada. Apps en anglais, site web en anglais et en français.',
  },
};
function about(lang) {
  const a = ABOUT[lang];
  const body = `<section class="hero prod-hero about-hero"><div class="hero-photo" aria-hidden="true" style="background-image:url(/assets/img/ph-hero-cockpit.webp)"></div><div class="wrap">
  <div class="txt">
    <div class="eyebrow">${a.eyebrow}</div>
    <h1>${a.h1}</h1>
    <p class="lead">${a.lead}</p>
    <div class="facts"><span>· ${a.where}</span></div>
  </div>
  <div class="sicons about-icons">${PRODUCTS.map((id) => `<a class="si" href="${href(lang, id + '.html')}"><img src="/assets/img/app-${id}.png" alt="" width="96" height="96"><b translate="no">${P[id].name}</b></a>`).join('')}</div>
</div></section>
<section class="band"><div class="wrap story">
  <div><h2>${a.storyH}</h2>${a.story.map((p) => `<p class="lead">${p}</p>`).join('')}</div>
  <div class="goal"><h2>${a.goalH}</h2><p class="lead">${a.goal}</p></div>
</div></section>
<section class="band beliefs-band"><div class="wrap">
  <h2>${a.beliefsH}</h2>
  <div class="beliefs">${a.beliefs.map(([b, p]) => `<div class="belief"><h3>${b}</h3><p>${p}</p></div>`).join('')}</div>
</div></section>
${suiteSection(lang)}
${carousel(lang)}`;
  return page({ lang, slug: 'about.html', title: a.title, desc: a.desc, body, current: 'about' });
}

// ---------- prices / how to get each app (December 2026, CAD) ----------
const STORE = { 'legal-till': 'https://apps.apple.com/ca/app/legal-till-max-fdp/id6844087632' };
const SOON = { 'clean-concept': true };
const GET = {
  en: {
    h: 'How to get it', priceNote: 'Prices in Canadian dollars, December 2026. The App Store or the payment page shows the final price, with taxes, before you pay. Cancel anytime.',
    appStore: 'Download on the App Store ↗', web: 'Open the web app ↗', play: 'Google Play: coming soon', asSoon: 'App Store: coming soon', request: 'Request access', perMonth: '/ month', perYear: '/ year', or: 'or', trial: 'free trial', plusTax: 'plus taxes',
    plans: {
      'legal-till': [['App Store', 'iPhone and iPad', [['5.99 $', '/ month'], ['53.99 $', '/ year']], '1-week free trial'], ['Web', 'Any browser, same account', [['4.99 $', '/ month'], ['44.99 $', '/ year']], '4-day free trial · plus taxes']],
      'clean-concept': [['Web', 'Any browser: computer, iPad, iPhone', [['24.99 $', '/ year']], '4-day free trial · plus taxes'], ['App Store', 'iPhone and iPad app', [['Coming soon', '']], 'Waiting for Apple’s approval']],
      'flight-day': [['Operators', 'iPad and iPhone app + office portal', [['On request', '']], 'Early access for a small group of operators first']],
      'preferred-routes': [['Pilots and dispatchers', 'Web, iPhone and iPad', [['On request', '']], 'Access on request; pricing will be announced at launch']],
    },
    how: {
      'legal-till': ['Download Legal Till on the App Store, or open it in your browser.', 'Create your account with your first and last name. Each new account is reviewed and access starts once it is approved.', 'Choose a monthly or yearly subscription; the free trial starts right away.'],
      'clean-concept': ['Open Clean Concept in your browser, on a computer, an iPad or an iPhone. The App Store app is coming soon.', 'Create your account.', 'Subscribe yearly; the free trial starts right away.'],
      'flight-day': ['Tell us about your operation: fleet, crews and the documents you use today.', 'We set up your company and its office portal; your administrator creates the pilot accounts.', 'Pilots sign in on the iPad; the office works from the web portal.'],
      'preferred-routes': ['Open Preferred Routes in your browser.', 'Request access with your name and email; each new account is reviewed.', 'Search an airport pair and plan.'],
    },
  },
  fr: {
    h: 'Comment se la procurer', priceNote: 'Prix en dollars canadiens, décembre 2026. L’App Store ou la page de paiement affiche le prix final, taxes comprises, avant que vous payiez. Annulable en tout temps.',
    appStore: 'Télécharger sur l’App Store ↗', web: 'Ouvrir l’app web ↗', play: 'Google Play : bientôt', asSoon: 'App Store : bientôt', request: 'Demander l’accès', perMonth: '/ mois', perYear: '/ an', or: 'ou', trial: 'essai gratuit', plusTax: 'plus taxes',
    plans: {
      'legal-till': [['App Store', 'iPhone et iPad', [['5,99 $', '/ mois'], ['53,99 $', '/ an']], '1 semaine d’essai gratuit'], ['Web', 'Tout navigateur, même compte', [['4,99 $', '/ mois'], ['44,99 $', '/ an']], '4 jours d’essai gratuit · plus taxes']],
      'clean-concept': [['Web', 'Tout navigateur : ordinateur, iPad, iPhone', [['24,99 $', '/ an']], '4 jours d’essai gratuit · plus taxes'], ['App Store', 'App iPhone et iPad', [['Bientôt', '']], 'En attente de l’approbation d’Apple']],
      'flight-day': [['Exploitants', 'App iPad et iPhone + portail du bureau', [['Sur demande', '']], 'Accès anticipé offert d’abord à un petit groupe d’exploitants']],
      'preferred-routes': [['Pilotes et régulateurs', 'Web, iPhone et iPad', [['Sur demande', '']], 'Accès sur demande; le prix sera annoncé au lancement']],
    },
    how: {
      'legal-till': ['Téléchargez Legal Till sur l’App Store, ou ouvrez-la dans votre navigateur.', 'Créez votre compte avec votre prénom et votre nom. Chaque nouveau compte est examiné et l’accès commence une fois approuvé.', 'Choisissez l’abonnement mensuel ou annuel; l’essai gratuit commence tout de suite.'],
      'clean-concept': ['Ouvrez Clean Concept dans votre navigateur, sur ordinateur, iPad ou iPhone. L’app de l’App Store s’en vient.', 'Créez votre compte.', 'Abonnez-vous à l’année; l’essai gratuit commence tout de suite.'],
      'flight-day': ['Parlez-nous de votre exploitation : flotte, équipages et documents utilisés aujourd’hui.', 'Nous configurons votre compagnie et son portail du bureau; votre administrateur crée les comptes des pilotes.', 'Les pilotes se connectent sur l’iPad; le bureau travaille dans le portail web.'],
      'preferred-routes': ['Ouvrez Preferred Routes dans votre navigateur.', 'Demandez l’accès avec votre nom et votre courriel; chaque nouveau compte est examiné.', 'Cherchez une paire d’aéroports et planifiez.'],
    },
  },
};
function getParts(lang, id) {
  const g = GET[lang]; const p = P[id];
  const buttons = [];
  if (STORE[id]) buttons.push(`<a class="btn pri" href="${STORE[id]}" rel="noopener">${g.appStore}</a>`);
  if (id === 'flight-day') buttons.push(`<a class="btn pri" href="${href(lang, 'contact.html?product=flight-day')}">${g.request}</a>`, `<a class="btn" href="${p.url}" rel="noopener">${lang === 'en' ? 'Office portal ↗' : 'Portail du bureau ↗'}</a>`);
  else buttons.push(`<a class="btn${STORE[id] ? '' : ' pri'}" href="${p.url}" rel="noopener">${g.web}</a>`);
  if (SOON[id]) buttons.push(`<span class="btn" aria-disabled="true">${g.asSoon}</span>`);
  if (STORE[id] || SOON[id]) buttons.push(`<span class="btn" aria-disabled="true">${g.play}</span>`);
  const plans = g.plans[id].map(([name, sub, prices, foot]) => `<div class="plan"><div class="pl-h"><b>${name}</b><small>${sub}</small></div><div class="pl-p">${prices.map(([v, per]) => `<span><strong>${v}</strong>${per ? ` <em>${per}</em>` : ''}</span>`).join(`<i>${g.or}</i>`)}</div><p>${foot}</p></div>`).join('');
  return { plans, buttons };
}
function getIt(lang, id) {
  const g = GET[lang]; const p = P[id]; const { plans, buttons } = getParts(lang, id);
  return `<section class="band getit" id="get"><div class="wrap">
  <div class="gi-head"><img class="appicon" src="/assets/img/app-${id}.png" alt="" width="72" height="72"><div><div class="eyebrow">${p.name}</div><h2>${g.h}</h2></div></div>
  <div class="gi-grid">
    <ol class="steps">${g.how[id].map((s) => `<li>${s}</li>`).join('')}</ol>
    <div class="plans">${plans}</div>
  </div>
  <div class="ctas">${buttons.join('')}</div>
  <p class="note">${g.priceNote}</p>
</div></section>`;
}

// ---------- pricing (all apps on one page; plans come from GET) ----------
const PRICING = {
  en: { title: 'Pricing — Legal Till, Clean Concept, ETD Flight Day, Preferred Routes · ETD Flight', desc: 'Prices of the ETD Flight Suite apps in Canadian dollars: Legal Till and Clean Concept with a free trial, ETD Flight Day and Preferred Routes in early access.',
    eyebrow: 'ETD Flight Suite', h1: 'Pricing', lead: 'Legal Till and Clean Concept are on sale today, each with a free trial: no charge until the trial ends. ETD Flight Day and Preferred Routes are in early access: write to us.', page: 'See how it works →', pay: 'Secure payment by Stripe on the web, or through the App Store.' },
  fr: { title: 'Prix — Legal Till, Clean Concept, ETD Flight Day, Preferred Routes · ETD Flight', desc: 'Prix des apps ETD Flight Suite en dollars canadiens : Legal Till et Clean Concept avec essai gratuit, ETD Flight Day et Preferred Routes en accès anticipé.',
    eyebrow: 'ETD Flight Suite', h1: 'Prix', lead: 'Legal Till et Clean Concept sont en vente aujourd’hui, chacune avec un essai gratuit : aucun frais avant la fin de l’essai. ETD Flight Day et Preferred Routes sont en accès anticipé : écrivez-nous.', page: 'Voir comment ça marche →', pay: 'Paiement sécurisé par Stripe sur le web, ou par l’App Store.' },
};
const PRICING_ORDER = ['legal-till', 'clean-concept', 'flight-day', 'preferred-routes'];
function pricing(lang) {
  const c = PRICING[lang]; const g = GET[lang];
  const blocks = PRICING_ORDER.map((id) => { const { plans, buttons } = getParts(lang, id); const p = P[id];
    return `<section class="band getit pricing-app" id="${id}"><div class="wrap">
  <div class="gi-head"><img class="appicon" src="/assets/img/app-${id}.png" alt="" width="72" height="72"><div><div class="eyebrow">${esc(p[lang].short)}</div><h2 translate="no">${p.name} ${chip(lang, p.status)}</h2></div></div>
  <div class="plans">${plans}</div>
  <div class="ctas">${buttons.join('')}<a class="btn" href="${href(lang, id + '.html')}">${c.page}</a></div>
</div></section>`; }).join('\n');
  const body = `<section class="hero prod-hero"><div class="hero-photo" aria-hidden="true" style="background-image:url(/assets/img/ph-hero-cockpit.webp)"></div><div class="wrap">
  <div class="txt">
    <div class="eyebrow">${c.eyebrow}</div>
    <h1>${c.h1}</h1>
    <p class="lead">${c.lead}</p>
    <div class="facts"><span>· ${c.pay}</span></div>
  </div>
</div></section>
${blocks}
<div class="wrap"><p class="note" style="padding:24px 0 48px">${g.priceNote}</p></div>`;
  return page({ lang, slug: 'pricing.html', title: c.title, desc: c.desc, body, current: 'pricing' });
}

// ---------- FAQ ----------
const FAQ = {
  en: {
    title: 'FAQ — ETD Flight', desc: 'Questions about the ETD Flight Suite: what the apps do, how to get them, prices, trials, offline use, data and approvals.', h1: 'Frequently asked questions',
    groups: [
      ['The suite', [
        ['What is the ETD Flight Suite?', 'Four apps by ETD Flight. ETD Flight Day is the electronic flight bag (EFB): the whole flight day on the iPad, with a web portal for operations and the office. Legal Till (maximum flight duty period), Clean Concept (de-icing holdover time) and Preferred Routes (published IFR routes) are everyday tools for pilots and dispatchers.'],
        ['Are the apps approved by Transport Canada or the FAA?', 'No. They are decision aids based on the regulations and official publications. They do not replace the CARs or 14 CFR, the CFS, the AIP, the aircraft flight manual, Transport Canada, NAV CANADA or FAA publications, your operator’s manuals and SOPs, nor the judgement of the pilot-in-command and the dispatcher.'],
        ['Can I use ETD Flight Day as my EFB in commercial operations?', 'Using an EFB in commercial operations may require an authorization from Transport Canada or the FAA. That authorization remains the operator’s responsibility; we can describe how ETD Flight Day works to help you prepare it.'],
        ['Which devices are supported?', 'Legal Till: iPhone and iPad (App Store) and any web browser. Clean Concept: any web browser today, on the App Store soon. ETD Flight Day: iPad and iPhone for the crew and a web portal for the office. Preferred Routes: web, iPhone and iPad. Android versions are coming to Google Play.'],
      ]],
      ['Getting the apps and prices', [
        ['How do I get Legal Till or Clean Concept?', 'Legal Till: download it on the App Store, or open the web app in your browser. Clean Concept: open the web app in your browser; the App Store app is coming soon. Then create your account. Each app page shows the steps and the prices.'],
        ['How much do they cost?', 'Legal Till: App Store 5.99 $/month or 53.99 $/year; web 4.99 $/month or 44.99 $/year plus taxes. Clean Concept: web 24.99 $/year plus taxes (App Store price at launch). Canadian dollars, December 2026; the store or the payment page shows the final price before you pay.'],
        ['Is there a free trial?', 'Yes: one week for Legal Till on the App Store, four days on the web for Legal Till and Clean Concept.'],
        ['How do I cancel?', 'On the App Store, from your Apple account’s subscriptions. On the web, from Account › Manage subscription in the app. Access continues until the end of the period already paid.'],
        ['How do I get ETD Flight Day or Preferred Routes?', 'Both open on request for now. Write to us from the Contact page; for ETD Flight Day, we set up your company and its office portal.'],
      ]],
      ['Using the apps', [
        ['Do they work offline?', 'Yes. Legal Till and Clean Concept keep what they need on your device once opened online. ETD Flight Day keeps a working copy of your flight days and documents and synchronizes with the crew and the office when the device is back online.'],
        ['Where is my data kept?', 'ETD Flight Day data is kept with Google Firebase in Google Cloud’s Montréal, Canada region. Legal Till calculates your duty on your device; your duty details are not sent to us. The Privacy Policy gives the details for each app.'],
        ['I found an error. What do I do?', 'Write to us with what you entered and the result you expected. We check every report against the regulations and official publications.'],
      ]],
    ],
    more: 'Another question?',
  },
  fr: {
    title: 'FAQ — ETD Flight', desc: 'Questions sur l’ETD Flight Suite : ce que font les apps, comment se les procurer, prix, essais, utilisation hors ligne, données et approbations.', h1: 'Questions fréquentes',
    groups: [
      ['La suite', [
        ['Qu’est-ce que l’ETD Flight Suite?', 'Quatre apps d’ETD Flight. ETD Flight Day est le sac de vol électronique (EFB) : toute la journée de vol sur l’iPad, avec un portail web pour les opérations et le bureau. Legal Till (période de service de vol maximale), Clean Concept (temps d’efficacité du dégivrage) et Preferred Routes (routes IFR publiées) sont des outils du quotidien pour les pilotes et les régulateurs de vol.'],
        ['Les apps sont-elles approuvées par Transport Canada ou la FAA?', 'Non. Ce sont des aides à la décision fondées sur la réglementation et les publications officielles. Elles ne remplacent pas le RAC ou le 14 CFR, le CFS, l’AIP, le manuel de vol de l’aéronef, les publications de Transport Canada, de NAV CANADA ou de la FAA, les manuels et SOP de votre exploitant, ni le jugement du commandant de bord et du régulateur de vol.'],
        ['Puis-je utiliser ETD Flight Day comme EFB en exploitation commerciale?', 'L’utilisation d’un EFB en exploitation commerciale peut exiger une autorisation de Transport Canada ou de la FAA. Cette autorisation reste la responsabilité de l’exploitant; nous pouvons décrire le fonctionnement d’ETD Flight Day pour vous aider à la préparer.'],
        ['Quels appareils sont pris en charge?', 'Legal Till : iPhone et iPad (App Store) et tout navigateur web. Clean Concept : tout navigateur web dès maintenant, bientôt sur l’App Store. ETD Flight Day : iPad et iPhone pour l’équipage et portail web pour le bureau. Preferred Routes : web, iPhone et iPad. Les versions Android s’en viennent sur Google Play.'],
      ]],
      ['Se procurer les apps et prix', [
        ['Comment obtenir Legal Till ou Clean Concept?', 'Legal Till : téléchargez-la sur l’App Store, ou ouvrez l’app web dans votre navigateur. Clean Concept : ouvrez l’app web dans votre navigateur; l’app de l’App Store s’en vient. Créez ensuite votre compte. La page de chaque app donne les étapes et les prix.'],
        ['Combien ça coûte?', 'Legal Till : App Store 5,99 $/mois ou 53,99 $/an; web 4,99 $/mois ou 44,99 $/an plus taxes. Clean Concept : web 24,99 $/an plus taxes (prix App Store au lancement). Dollars canadiens, décembre 2026; le store ou la page de paiement affiche le prix final avant que vous payiez.'],
        ['Y a-t-il un essai gratuit?', 'Oui : une semaine pour Legal Till sur l’App Store, quatre jours sur le web pour Legal Till et Clean Concept.'],
        ['Comment annuler?', 'Sur l’App Store, dans les abonnements de votre compte Apple. Sur le web, dans Compte › Gérer l’abonnement de l’app. L’accès continue jusqu’à la fin de la période déjà payée.'],
        ['Comment obtenir ETD Flight Day ou Preferred Routes?', 'Les deux ouvrent sur demande pour l’instant. Écrivez-nous depuis la page Contact; pour ETD Flight Day, nous configurons votre compagnie et son portail du bureau.'],
      ]],
      ['Utiliser les apps', [
        ['Fonctionnent-elles hors ligne?', 'Oui. Legal Till et Clean Concept gardent ce qu’il leur faut sur votre appareil une fois ouvertes en ligne. ETD Flight Day garde une copie de travail de vos journées de vol et de vos documents et se synchronise avec l’équipage et le bureau au retour du réseau.'],
        ['Où sont gardées mes données?', 'Les données d’ETD Flight Day sont gardées chez Google Firebase, dans la région de Montréal (Canada) de Google Cloud. Legal Till calcule votre service sur votre appareil; vos données de service ne nous sont pas envoyées. La politique de confidentialité donne les détails de chaque app.'],
        ['J’ai trouvé une erreur. Que faire?', 'Écrivez-nous avec ce que vous avez entré et le résultat attendu. Nous vérifions chaque signalement selon la réglementation et les publications officielles.'],
      ]],
    ],
    more: 'Une autre question?',
  },
};
function faq(lang) {
  const f = FAQ[lang];
  const body = `<article class="legal faq">
  <div class="eyebrow">ETD Flight Suite</div>
  <h1>${f.h1}</h1>
  ${f.groups.map(([g, qs]) => `<h2>${g}</h2>${qs.map(([q, a]) => `<details><summary>${q}</summary><p>${a}</p></details>`).join('')}`).join('\n  ')}
  <div class="ctas" style="margin-top:32px"><a class="btn pri" href="${href(lang, 'contact.html')}">${f.more} ${T[lang].contact} →</a></div>
</article>`;
  return page({ lang, slug: 'faq.html', title: f.title, desc: f.desc, body, current: 'faq' });
}

// ---------- product pages ----------
const PROD = {
  'flight-day': {
    hero: 'fd-dashboard', heroKind: 'tab',
    en: {
      eyebrow: 'EFB · Operations portal', h1: 'Your whole flight day on one iPad. Your whole operation in one portal.',
      lead: 'ETD Flight Day is an electronic flight bag for small operators, connected to a web portal for flight operations and the office. It is opening to a small group of operators first.',
      facts: ['iPad for the crew', 'Web portal for the office', 'Works offline, syncs when back online'],
      cta: [['pri', 'contact.html?product=flight-day', 'Request early access'], ['', 'https://etd-flight-suite.web.app', 'Open the portal ↗']],
      heroAlt: "ETD Flight Day dashboard: today's flight with preflight requirements and a document cross-check",
      qs: [
        { tag: 'Documents', img: 'fd-documents', kind: 'tab', alt: 'Documents of one flight day: tripsheet, navlog, briefing, W&B and performance, each on its leg', q: 'Still flying with paper in your cockpit?', a: '<strong>Import the tripsheet, navlog, briefing, W&amp;B and performance PDFs, in any order.</strong> ETD files each one on its leg. From the iPad, the Share button in ForeFlight does the same.' },
        { tag: 'Cross-check', img: 'fd-crosscheck', kind: 'tab', alt: 'Navlog review with a cross-check difference', q: 'Do your documents agree with each other?', a: '<strong>Weights, fuel and times are compared across the documents.</strong> When the navlog was prepared with another load than the W&amp;B, Flight Day tells you which one is the official value.' },
        { tag: 'Performance', img: 'fd-performance', kind: 'tab', alt: 'Performance review: V1, VR, V2, TOFL and trim read from the imported runway analysis, next to the original PDF', q: 'Were your takeoff numbers computed for the load you carry?', a: '<strong>Import the runway analysis: Flight Day reads V1, VR, V2, the takeoff distance and the trim,</strong> shows them next to the original, and flags what is missing or computed for another weight.' },
        { tag: 'Signature', img: 'fd-wb-sign', kind: 'tab', alt: 'Review and sign the W&B', q: 'Who signed the load sheet, and which revision?', a: '<strong>The PIC reviews the imported W&amp;B and signs the current revision</strong> with a finger or an Apple Pencil.' },
        { tag: 'OFDS', img: 'fd-ofds', kind: 'tab', alt: 'Operational flight data sheet with out, off, on and in times', q: 'Who writes down out, off, on and in?', a: '<strong>The operational flight data sheet fills itself from the documents received,</strong> flags conflicts between sources, and keeps the times and fuel for the leg.' },
        { tag: 'Flight following', img: 'fd-flight-following', kind: 'tab', alt: 'Enroute flight following: each navlog waypoint with plan time, burn and fuel, and the live plan recalculated', q: 'Still doing flight following with a pencil?', a: '<strong>Every waypoint of the navlog, with planned time, burn and fuel on board.</strong> Type the actual fuel or burn and ETD fills in the other and recalculates the live plan.' },
        { tag: 'Expenses', img: 'fd-expense-fuel', kind: 'tab', alt: 'Add a fuel expense with a picture of the slip', q: 'Do receipts reach accounting before they get lost?', a: '<strong>Fuel, hotel, per diem, catering: entered on the leg, with a picture of the receipt,</strong> and how it was paid.' },
        { tag: 'Office', img: 'op-queue', kind: 'tab', alt: 'Accounting queue in the office portal', q: 'How does information get from the aircraft to operations?', a: '<strong>Closed flight days arrive in the accounting queue of the portal,</strong> with bills, reimbursements and pilot reports waiting for review, until accounting marks them complete.' },
        { tag: 'Accounting', img: 'op-accounting', kind: 'tab', alt: 'Accounting summary of a closed flight day in the office portal: fuel and crew expenses, how they were paid and reimbursement routing', q: 'Does accounting see every expense of the flight in one place?', a: '<strong>Each closed Flight Day arrives with its fuel, crew and other expenses, how they were paid and who must be reimbursed.</strong> Mark it accounting complete and ETD produces the reimbursement report for each pilot. Completed Flight Days stay in the archive.' },
      ],
      closeH: 'Want Flight Day for your operation?', closeP: 'Tell us about your fleet and your crews. We are opening access to a small group of operators first.',
    },
    fr: {
      eyebrow: 'EFB · Portail des opérations', h1: 'Toute la journée de vol sur un iPad. Toute l’exploitation dans un portail.',
      lead: 'ETD Flight Day est un sac de vol électronique pour les petits exploitants, relié à un portail web pour les opérations et le bureau. L’accès ouvre d’abord à un petit groupe d’exploitants.',
      facts: ['iPad pour l’équipage', 'Portail web pour le bureau', 'Fonctionne hors ligne, se synchronise au retour du réseau'],
      cta: [['pri', 'contact.html?product=flight-day', 'Demander un accès anticipé'], ['', 'https://etd-flight-suite.web.app', 'Ouvrir le portail ↗']],
      heroAlt: 'Tableau de bord d’ETD Flight Day : vol du jour, exigences avant vol et contre-vérification des documents',
      qs: [
        { tag: 'Documents', img: 'fd-documents', kind: 'tab', alt: 'Documents d’une journée de vol : tripsheet, navlog, briefing, W&B et performances, chacun sur son étape', q: 'Encore du papier dans votre cockpit?', a: '<strong>Importez les PDF du tripsheet, du navlog, du briefing, du W&amp;B et des performances, dans n’importe quel ordre.</strong> ETD range chacun sur son étape. Sur l’iPad, le bouton Partager de ForeFlight fait la même chose.' },
        { tag: 'Contre-vérification', img: 'fd-crosscheck', kind: 'tab', alt: 'Revue du navlog avec un écart signalé', q: 'Vos documents concordent-ils entre eux?', a: '<strong>Masses, carburant et heures sont comparés d’un document à l’autre.</strong> Quand le navlog a été préparé avec une autre charge que le W&amp;B, Flight Day vous dit laquelle est la valeur officielle.' },
        { tag: 'Performances', img: 'fd-performance', kind: 'tab', alt: 'Revue des performances : V1, VR, V2, distance de décollage et compensateur lus dans l’analyse de piste importée, à côté du PDF original', q: 'Vos performances au décollage ont-elles été calculées pour la charge que vous transportez?', a: '<strong>Importez l’analyse de piste : Flight Day lit V1, VR, V2, la distance de décollage et le compensateur,</strong> les montre à côté de l’original et signale ce qui manque ou a été calculé pour une autre masse.' },
        { tag: 'Signature', img: 'fd-wb-sign', kind: 'tab', alt: 'Revue et signature du W&B', q: 'Qui a signé le devis de masse et centrage, et quelle révision?', a: '<strong>Le commandant de bord revoit le W&amp;B importé et signe la révision en vigueur</strong> au doigt ou à l’Apple Pencil.' },
        { tag: 'OFDS', img: 'fd-ofds', kind: 'tab', alt: 'Fiche de données de vol opérationnelle avec heures out, off, on et in', q: 'Qui note les heures out, off, on et in?', a: '<strong>La fiche de données de vol opérationnelle se remplit à partir des documents reçus,</strong> signale les conflits entre les sources et garde les heures et le carburant de l’étape.' },
        { tag: 'Suivi de vol', img: 'fd-flight-following', kind: 'tab', alt: 'Suivi de vol en route : chaque point du navlog avec heure, consommation et carburant prévus, et le plan recalculé en direct', q: 'Encore le suivi de vol au crayon?', a: '<strong>Chaque point du navlog, avec l’heure, la consommation et le carburant prévus.</strong> Entrez le carburant ou la consommation réels : ETD remplit l’autre et recalcule le plan en direct.' },
        { tag: 'Dépenses', img: 'fd-expense-fuel', kind: 'tab', alt: 'Ajout d’une dépense de carburant avec photo du reçu', q: 'Vos reçus se rendent-ils à la comptabilité avant de se perdre?', a: '<strong>Carburant, hôtel, per diem, traiteur : saisis sur l’étape, avec la photo du reçu</strong> et le mode de paiement.' },
        { tag: 'Bureau', img: 'op-queue', kind: 'tab', alt: 'File de la comptabilité dans le portail', q: 'Comment l’information se rend-elle de l’avion aux opérations?', a: '<strong>Les journées de vol fermées arrivent dans la file de la comptabilité du portail,</strong> avec factures, remboursements et rapports de pilote à revoir, jusqu’à ce que la comptabilité les marque complètes.' },
        { tag: 'Comptabilité', img: 'op-accounting', kind: 'tab', alt: 'Sommaire comptable d’une journée de vol fermée dans le portail : dépenses de carburant et d’équipage, mode de paiement et remboursements', q: 'La comptabilité voit-elle toutes les dépenses du vol au même endroit?', a: '<strong>Chaque journée de vol fermée arrive avec ses dépenses de carburant, d’équipage et autres, leur mode de paiement et qui doit être remboursé.</strong> Une fois la comptabilité marquée complète, ETD produit le rapport de remboursement de chaque pilote. Les journées terminées restent dans les archives.' },
      ],
      closeH: 'Flight Day pour votre exploitation?', closeP: 'Parlez-nous de votre flotte et de vos équipages. L’accès ouvre d’abord à un petit groupe d’exploitants.',
    },
  },
  'legal-till': {
    hero: 'lt-01-result', heroKind: 'phone',
    en: {
      eyebrow: 'Flight duty time', h1: 'Know exactly what time you are legal till.',
      lead: 'Legal Till asks you questions about your duty and gives your maximum flight duty period and the time you are legal till, in UTC and local time.',
      facts: ['CAR 700 · CAR 604 · FAR 117 · FAR 135', 'iPhone, iPad and web · Android coming', 'Subscription with a free trial'],
      cta: [['pri', 'https://apps.apple.com/ca/app/legal-till-max-fdp/id6844087632', 'App Store ↗'], ['', 'https://legal-till.web.app', 'Web app ↗'], ['', '#get', 'Prices']],
      heroAlt: 'Legal Till result: maximum FDP 10:00 and legal till 19:00Z',
      qs: [
        { tag: 'Regulation', img: 'lt-05-regulations', kind: 'phone', alt: 'Choice of regulation: CAR 700, CAR 604, FAR 117, FAR 135', q: 'Which regulation applies to you?', a: '<strong>Transport Canada and FAA flight duty rules in one app:</strong> CAR 700 Division III, CAR 604 Division VI, 14 CFR Part 117 and Part 135. Change it anytime with the REG box.' },
        { tag: 'Time zones', img: 'lt-03-acclimatized', kind: 'phone', alt: 'Where were you last acclimatized?', q: 'Crossing time zones today?', a: '<strong>Any airport in the world, by ICAO, IATA or city name.</strong> Legal Till asks where you were last acclimatized and works from there.' },
        { tag: 'UTC / local', img: 'lt-04-question', kind: 'phone', alt: 'Show time entered in UTC with local time shown', q: 'UTC or local?', a: '<strong>Enter whichever you have: the other one is always shown.</strong> Times the way crews use them.' },
        { tag: 'Why', img: 'lt-02-why', kind: 'phone', alt: 'The table and reference time behind the limit', q: 'Where does that limit come from?', a: '<strong>Every result shows its reasoning:</strong> the reference time, the acclimatization and the line of the table behind the limit.' },
        { tag: 'Extension', img: 'lt-06-unforeseen', kind: 'phone', alt: 'Unforeseen operational circumstance extension', q: 'Delayed by something nobody saw coming?', a: '<strong>PIC extensions for unforeseen operational circumstances</strong> under CAR 700.63, FAR 117.19 and the other rules, worked out for you.' },
        { tag: 'Official text', img: 'lt-07-official', kind: 'phone', alt: 'Link to the official regulation text', q: 'Want to read the regulation itself?', a: '<strong>One tap opens the official text</strong> on Justice Laws or the eCFR.' },
      ],
      closeH: 'Ready to know your legal till?', closeP: 'Download it on the App Store or open it in your browser. Android is coming to Google Play.',
    },
    fr: {
      eyebrow: 'Temps de service de vol', h1: 'Sachez exactement jusqu’à quelle heure vous êtes légal.',
      lead: 'Legal Till vous pose des questions sur votre service et donne votre période de service de vol maximale et l’heure jusqu’à laquelle vous êtes légal, en UTC et en heure locale.',
      facts: ['RAC 700 · RAC 604 · FAR 117 · FAR 135', 'iPhone, iPad et web · Android bientôt', 'Abonnement avec essai gratuit'],
      cta: [['pri', 'https://apps.apple.com/ca/app/legal-till-max-fdp/id6844087632', 'App Store ↗'], ['', 'https://legal-till.web.app', 'App web ↗'], ['', '#get', 'Prix']],
      heroAlt: 'Résultat de Legal Till : FDP maximale 10:00 et légal jusqu’à 19:00Z',
      qs: [
        { tag: 'Règlement', img: 'lt-05-regulations', kind: 'phone', alt: 'Choix du règlement : RAC 700, RAC 604, FAR 117, FAR 135', q: 'Quel règlement s’applique à vous?', a: '<strong>Les règles de temps de service de Transport Canada et de la FAA dans une seule app :</strong> RAC 700 section III, RAC 604 section VI, 14 CFR Part 117 et Part 135. Changez-le en tout temps avec la case REG.' },
        { tag: 'Fuseaux horaires', img: 'lt-03-acclimatized', kind: 'phone', alt: 'Où étiez-vous acclimaté en dernier?', q: 'Vous changez de fuseau horaire aujourd’hui?', a: '<strong>N’importe quel aéroport au monde, par code OACI, IATA ou nom de ville.</strong> Legal Till vous demande où vous étiez acclimaté en dernier et part de là.' },
        { tag: 'UTC / local', img: 'lt-04-question', kind: 'phone', alt: 'Heure de présentation en UTC, heure locale affichée', q: 'UTC ou heure locale?', a: '<strong>Entrez celle que vous avez : l’autre est toujours affichée.</strong> Les heures comme les équipages les utilisent.' },
        { tag: 'Pourquoi', img: 'lt-02-why', kind: 'phone', alt: 'Le tableau et l’heure de référence derrière la limite', q: 'D’où vient cette limite?', a: '<strong>Chaque résultat montre son raisonnement :</strong> l’heure de référence, l’acclimatation et la ligne du tableau derrière la limite.' },
        { tag: 'Prolongation', img: 'lt-06-unforeseen', kind: 'phone', alt: 'Prolongation pour circonstance opérationnelle imprévue', q: 'Retardé par un imprévu?', a: '<strong>Les prolongations du commandant de bord pour circonstances opérationnelles imprévues</strong> selon le RAC 700.63, la FAR 117.19 et les autres règles, calculées pour vous.' },
        { tag: 'Texte officiel', img: 'lt-07-official', kind: 'phone', alt: 'Lien vers le texte officiel du règlement', q: 'Vous voulez lire le règlement lui-même?', a: '<strong>Un geste ouvre le texte officiel</strong> sur le site de Justice Canada ou l’eCFR.' },
      ],
      closeH: 'Prêt à connaître votre heure limite?', closeP: 'Téléchargez-la sur l’App Store ou ouvrez-la dans votre navigateur. Android s’en vient sur Google Play.',
    },
  },
  'clean-concept': {
    hero: 'cc-01-result', heroKind: 'phone',
    en: {
      eyebrow: 'De-icing · Holdover time', h1: 'Your holdover time, with a timer.',
      lead: 'Clean Concept finds the holdover time in the official Transport Canada or FAA guidelines and counts down from the start of your final anti-icing step.',
      facts: ['Transport Canada and FAA guidelines', 'Web today · App Store and Google Play coming', 'Yearly subscription with a free trial'],
      cta: [['pri', 'https://clean-concept-hot.web.app', 'Open Clean Concept ↗'], ['', '#get', 'Price'], ['', null, 'App Store: coming soon']],
      heroAlt: 'Clean Concept holdover time with a countdown timer',
      qs: [
        { tag: 'Weather', img: 'cc-02-weather', kind: 'phone', alt: 'Weather at the airport loaded from the METAR', q: 'Still decoding the METAR on the ramp?', a: '<strong>Type the station: temperature, visibility and precipitation come from the latest METAR.</strong> Always yours to correct.' },
        { tag: 'Intensity', img: 'cc-03-intensity', kind: 'phone', alt: 'Snowfall intensity from the visibility table', q: 'Light or moderate snow, really?', a: '<strong>Snowfall intensity from the visibility table, day or night,</strong> not from the METAR’s + or −.' },
        { tag: 'Conditions', img: 'cc-04-precip', kind: 'phone', alt: 'Precipitation types from the guidelines', q: 'Freezing drizzle? Ice pellets? Frost?', a: '<strong>Every condition of the guidelines:</strong> frost, freezing fog, freezing drizzle and rain, ice pellets, snow and rain.' },
        { tag: 'Fluid', img: 'cc-05-fluid', kind: 'phone', alt: 'Type IV fluid: concentration, brand and rotation speed', q: 'Which fluid, which concentration?', a: '<strong>Type I to IV, generic or by brand:</strong> concentration, rotation speed, LOUT check and a direct link to the fluid’s table.' },
        { tag: 'Guidelines', img: 'cc-06-guidelines', kind: 'phone', alt: 'The official holdover time guidelines inside the app', q: 'Where is this season’s table?', a: '<strong>The official guidelines of the season, inside the app:</strong> every table one tap away, offline.' },
        { tag: 'Your documents', img: 'cc-07-documents', kind: 'phone', alt: 'Your aircraft checklist PDF stored on the device', q: 'And your own aircraft checklist?', a: '<strong>Import your own PDFs.</strong> They stay on your device, never on a server.' },
      ],
      closeH: 'Next time it snows, be ready.', closeP: 'Open Clean Concept in your browser today. The iPhone and iPad app is coming to the App Store, and Android to Google Play.',
    },
    fr: {
      eyebrow: 'Dégivrage · Temps d’efficacité', h1: 'Votre temps d’efficacité, avec une minuterie.',
      lead: 'Clean Concept trouve le temps d’efficacité dans les lignes directrices officielles de Transport Canada ou de la FAA et lance le compte à rebours dès le début de votre dernière étape d’antigivrage.',
      facts: ['Lignes directrices de Transport Canada et de la FAA', 'Web dès maintenant · App Store et Google Play bientôt', 'Abonnement annuel avec essai gratuit'],
      cta: [['pri', 'https://clean-concept-hot.web.app', 'Ouvrir Clean Concept ↗'], ['', '#get', 'Prix'], ['', null, 'App Store : bientôt']],
      heroAlt: 'Temps d’efficacité de Clean Concept avec compte à rebours',
      qs: [
        { tag: 'Météo', img: 'cc-02-weather', kind: 'phone', alt: 'Météo de l’aéroport tirée du METAR', q: 'Vous décodez encore le METAR sur l’aire de trafic?', a: '<strong>Entrez la station : température, visibilité et précipitations viennent du dernier METAR.</strong> Vous pouvez toujours corriger.' },
        { tag: 'Intensité', img: 'cc-03-intensity', kind: 'phone', alt: 'Intensité de la neige selon le tableau de visibilité', q: 'Neige légère ou modérée, vraiment?', a: '<strong>L’intensité de la neige selon le tableau de visibilité, de jour ou de nuit,</strong> pas selon le + ou le − du METAR.' },
        { tag: 'Conditions', img: 'cc-04-precip', kind: 'phone', alt: 'Types de précipitations des lignes directrices', q: 'Bruine verglaçante? Granules de glace? Givre?', a: '<strong>Toutes les conditions des lignes directrices :</strong> givre, brouillard verglaçant, bruine et pluie verglaçantes, granules de glace, neige et pluie.' },
        { tag: 'Liquide', img: 'cc-05-fluid', kind: 'phone', alt: 'Liquide de type IV : concentration, marque et vitesse de rotation', q: 'Quel liquide, quelle concentration?', a: '<strong>Types I à IV, génériques ou par marque :</strong> concentration, vitesse de rotation, vérification de la LOUT et lien direct vers le tableau du liquide.' },
        { tag: 'Lignes directrices', img: 'cc-06-guidelines', kind: 'phone', alt: 'Les lignes directrices officielles dans l’app', q: 'Où est le tableau de cette saison?', a: '<strong>Les lignes directrices officielles de la saison, dans l’app :</strong> chaque tableau à un geste, hors ligne.' },
        { tag: 'Vos documents', img: 'cc-07-documents', kind: 'phone', alt: 'Liste de vérification de l’avion en PDF sur l’appareil', q: 'Et la liste de vérification de votre avion?', a: '<strong>Importez vos propres PDF.</strong> Ils restent sur votre appareil, jamais sur un serveur.' },
      ],
      closeH: 'À la prochaine neige, soyez prêt.', closeP: 'Ouvrez Clean Concept dans votre navigateur dès aujourd’hui. L’app iPhone et iPad s’en vient sur l’App Store, et Android sur Google Play.',
    },
  },
  'preferred-routes': {
    hero: 'pr-route-3d', heroKind: 'tab',
    en: {
      eyebrow: 'IFR route planning', h1: 'The published IFR route, in seconds.',
      lead: 'For an airport pair, Preferred Routes shows the FAA preferred routes, the FAA coded departure routes and the mandatory IFR routes of the Canada Flight Supplement, on a map and in 3D.',
      facts: ['FAA preferred routes and CDRs', 'CFS mandatory IFR routes', 'Access on request'],
      cta: [['pri', 'https://preferred-routes.web.app', 'Open Preferred Routes ↗'], ['', 'contact.html?product=preferred-routes', 'Ask about access']],
      heroAlt: 'Preferred Routes on iPad: the published route from CYYZ to KDJT in 3D, with the points and the legs table',
      qs: [
        { tag: 'Routes', img: 'pr-map', kind: 'tab', alt: 'Preferred Routes: the KJFK to LFPG route on a map, with its points, tracks and distances', q: 'Which route is published between your two airports?', a: '<strong>Two airports, one search.</strong> FAA preferred routes, coded departure routes and CFS mandatory IFR routes, each from the official publication it is based on, with its validity dates.' },
        { tag: 'Map', img: 'pr-route-3d', kind: 'tab', alt: 'The published CYYZ to KDJT route drawn in 3D', q: 'What does the route actually look like?', a: '<strong>See it on a map and in 3D,</strong> with the route in magenta, the way modern avionics draw it.' },
        { tag: 'Planning', img: 'pr-foreflight', kind: 'tab', alt: 'Merging a planned route and opening it in ForeFlight', q: 'Building a route from the U.S. into Canada?', a: '<strong>Preferred Routes helps you build or complete a route</strong> before you plan it in your flight planning tool, such as ForeFlight.' },
        { tag: 'Oceanic', img: 'pr-nat-3d', kind: 'tab', alt: 'KJFK to LFPG across the North Atlantic, with the NAR and the oceanic waypoints, in 3D', q: 'Going oceanic?', a: '<strong>From New York to Paris, the route with its North American route (NAR) and its oceanic waypoints,</strong> on the map and in 3D, with the true track and distance of every leg.' },
      ],
      closeH: 'Plan the route ATC expects.', closeP: 'Open Preferred Routes and request access. Each new account is reviewed.',
    },
    fr: {
      eyebrow: 'Planification de route IFR', h1: 'La route IFR publiée, en quelques secondes.',
      lead: 'Pour une paire d’aéroports, Preferred Routes affiche les routes préférentielles de la FAA, les routes de départ codées de la FAA et les routes IFR obligatoires du Supplément de vol – Canada, sur une carte et en 3D.',
      facts: ['Routes préférentielles et CDR de la FAA', 'Routes IFR obligatoires du CFS', 'Accès sur demande'],
      cta: [['pri', 'https://preferred-routes.web.app', 'Ouvrir Preferred Routes ↗'], ['', 'contact.html?product=preferred-routes', 'Demander l’accès']],
      heroAlt: 'Preferred Routes sur iPad : la route publiée de CYYZ à KDJT en 3D, avec les points et le tableau des étapes',
      qs: [
        { tag: 'Routes', img: 'pr-map', kind: 'tab', alt: 'Preferred Routes : la route KJFK–LFPG sur une carte, avec ses points, routes vraies et distances', q: 'Quelle route est publiée entre vos deux aéroports?', a: '<strong>Deux aéroports, une recherche.</strong> Routes préférentielles de la FAA, routes de départ codées et routes IFR obligatoires du CFS, chacune tirée de sa publication officielle, avec ses dates de validité.' },
        { tag: 'Carte', img: 'pr-route-3d', kind: 'tab', alt: 'La route publiée de CYYZ à KDJT tracée en 3D', q: 'À quoi ressemble vraiment la route?', a: '<strong>Voyez-la sur une carte et en 3D,</strong> la route en magenta, comme l’avionique moderne la dessine.' },
        { tag: 'Planification', img: 'pr-foreflight', kind: 'tab', alt: 'Fusion d’une route planifiée et ouverture dans ForeFlight', q: 'Vous construisez une route des États-Unis vers le Canada?', a: '<strong>Preferred Routes vous aide à construire ou à compléter une route</strong> avant de la planifier dans votre outil de planification, comme ForeFlight.' },
        { tag: 'Océanique', img: 'pr-nat-3d', kind: 'tab', alt: 'KJFK vers LFPG au-dessus de l’Atlantique Nord, avec la NAR et les points océaniques, en 3D', q: 'Vous traversez l’océan?', a: '<strong>De New York à Paris, la route avec sa route nord-américaine (NAR) et ses points océaniques,</strong> sur la carte et en 3D, avec la route vraie et la distance de chaque étape.' },
      ],
      closeH: 'Planifiez la route que l’ATC attend.', closeP: 'Ouvrez Preferred Routes et demandez l’accès. Chaque nouveau compte est examiné.',
    },
  },
};


// Product page questions as a slider: one question and its screen at a time.
const QSL = { en: { eyebrow: 'Questions and answers', h: (n) => `${n} questions, ${n} real screens`, prev: 'Previous question', next: 'Next question', of: 'of', others: 'The rest of the suite' },
  fr: { eyebrow: 'Questions et réponses', h: (n) => `${n} questions, ${n} vrais écrans`, prev: 'Question précédente', next: 'Question suivante', of: 'sur', others: 'Le reste de la suite' } };
function qslider(lang, list) {
  const t = T[lang]; const q = QSL[lang]; const n = list.length;
  const slides = list.map((x, i) => `<li class="qslide" aria-roledescription="slide" aria-label="${i + 1} ${q.of} ${n}">
  <div class="qtxt"><div class="tick"><span>${t.question} ${i + 1}/${n} · ${x.tag}</span></div><h3>${x.q}</h3><p class="ans">${x.a}</p></div>
  ${shot(lang, x.img, x.kind, x.alt, x.ph || '')}
</li>`).join('\n');
  const dots = list.map((_, i) => `<button type="button" class="sdot" data-k="${i}" aria-label="${i + 1} ${q.of} ${n}"${i === 0 ? ' aria-current="true"' : ''}></button>`).join('');
  return `<section class="qs-sec"><div class="wrap">
  <div class="car-head"><div><div class="eyebrow">${q.eyebrow}</div><h2>${q.h(n)}</h2></div>
  <div class="car-btns"><button type="button" class="cbtn qprev" aria-label="${q.prev}">←</button><button type="button" class="cbtn qnext" aria-label="${q.next}">→</button></div></div>
  <ul class="qslider" role="list" tabindex="0" aria-roledescription="carousel" aria-label="${q.eyebrow}">${slides}</ul>
  <div class="sdots qdots">${dots}</div>
</div></section>`;
}
function others(lang, here) {
  const q = QSL[lang];
  return `<section class="others"><div class="wrap"><span class="eyebrow">${q.others}</span><div class="orow">${PRODUCTS.filter((id) => id !== here).map((id) => `<a href="${href(lang, id + '.html')}"><img class="appicon" src="/assets/img/app-${id}.png" alt="" width="48" height="48"><span><b translate="no">${P[id].name}</b><small>${esc(P[id][lang].short)}</small></span></a>`).join('')}<a href="${href(lang, 'about.html')}"><img class="appicon" src="/assets/img/etd-suite-logo.svg" alt="" width="48" height="48" style="object-fit:contain;padding:4px"><span><b>ETD Flight Suite</b><small>${T[lang].about}</small></span></a></div></div></section>`;
}

function product(lang, id) {
  const d = PROD[id]; const c = d[lang]; const p = P[id];
  const btns = c.cta.map(([k, u, label]) => u
    ? `<a class="btn ${k}" href="${u.startsWith('http') || u.startsWith('#') ? u : href(lang, u)}"${u.startsWith('http') ? ' rel="noopener"' : ''}>${label}</a>`
    : `<span class="btn" aria-disabled="true">${label}</span>`).join('');
  const body = `<section class="hero prod-hero"><div class="hero-photo" aria-hidden="true" style="background-image:url(/assets/img/${PH_HERO[id]}.webp)"></div><div class="wrap">
  <div class="txt">
    <div class="eyebrow">${p.name} · ${c.eyebrow}</div>
    ${chip(lang, p.status)}
    <h1>${c.h1}</h1>
    <p class="lead">${c.lead}</p>
    <div class="facts">${c.facts.map((f) => `<span>· ${f}</span>`).join('')}</div>
    <div class="ctas">${btns}</div>
  </div>
  ${shot(lang, d.hero, d.heroKind, c.heroAlt, c.heroPh)}
</div></section>
${id === 'flight-day' ? flow(lang) : ''}
${getIt(lang, id)}
${qslider(lang, c.qs)}
${others(lang, id)}`;
  return page({ lang, slug: id + '.html', title: `${p.name} — ${p[lang].short} · ETD Flight`, desc: `${p.name}: ${p[lang].line}`, body, current: id });
}

// ---------- contact ----------
const CONTACT = {
  en: {
    title: 'Contact — ETD Flight', desc: 'Write to ETD Flight: questions, early access, support for Legal Till, Clean Concept, Preferred Routes and ETD Flight Day.',
    h1: 'Still have a question?', lead: 'Ask it. A pilot or a dispatcher who built the apps reads every message.',
    how: 'How this form works', howP: 'The form does not send anything by itself and stores nothing on this site. It opens your own email app with the message ready; you press Send.',
    or: 'Or write directly to', name: 'Name', email: 'Email', role: 'Role', org: 'Operator or company', topic: 'Product', reason: 'Subject', msg: 'Message', optional: '(optional)',
    roles: ['', 'Pilot', 'Dispatcher / flight follower', 'Crew scheduling', 'Operations / management', 'Accounting / office', 'Other'],
    topics: [['general', 'General question'], ['flight-day', 'ETD Flight Day'], ['legal-till', 'Legal Till'], ['clean-concept', 'Clean Concept'], ['preferred-routes', 'Preferred Routes'], ['ops-sched', 'Ops Sched']],
    reasons: ['Question', 'Early access or demo', 'Support', 'Suggestion', 'Partnership'],
    send: 'Write the email', ph: 'Your question, your operation, your fleet…',
  },
  fr: {
    title: 'Contact — ETD Flight', desc: 'Écrivez à ETD Flight : questions, accès anticipé, soutien pour Legal Till, Clean Concept, Preferred Routes et ETD Flight Day.',
    h1: 'Il vous reste une question?', lead: 'Posez-la. Un pilote ou un régulateur qui a conçu les apps lit chaque message.',
    how: 'Comment fonctionne ce formulaire', howP: 'Le formulaire n’envoie rien de lui-même et ne conserve rien sur ce site. Il ouvre votre propre application de courriel avec le message prêt; c’est vous qui appuyez sur Envoyer.',
    or: 'Ou écrivez directement à', name: 'Nom', email: 'Courriel', role: 'Rôle', org: 'Exploitant ou entreprise', topic: 'Produit', reason: 'Objet', msg: 'Message', optional: '(facultatif)',
    roles: ['', 'Pilote', 'Régulateur / suivi des vols', 'Affectation des équipages', 'Opérations / direction', 'Comptabilité / bureau', 'Autre'],
    topics: [['general', 'Question générale'], ['flight-day', 'ETD Flight Day'], ['legal-till', 'Legal Till'], ['clean-concept', 'Clean Concept'], ['preferred-routes', 'Preferred Routes'], ['ops-sched', 'Ops Sched']],
    reasons: ['Question', 'Accès anticipé ou démonstration', 'Soutien', 'Suggestion', 'Partenariat'],
    send: 'Rédiger le courriel', ph: 'Votre question, votre exploitation, votre flotte…',
  },
};

function contact(lang) {
  const c = CONTACT[lang];
  const body = `<section class="hero"><div class="wrap contact-grid">
  <div class="side">
    <div class="eyebrow">${T[lang].contact}</div>
    <h1>${c.h1}</h1>
    <p class="lead">${c.lead}</p>
    <div><p class="note">${c.or}</p><p class="mail" id="contact-addr">support@etdflight.com</p></div>
    <div><h3 style="font-size:17px;margin-bottom:6px">${c.how}</h3><p class="note">${c.howP}</p></div>
  </div>
  <form class="form" id="contact-form" action="mailto:support@etdflight.com" method="post" enctype="text/plain">
    <div class="field"><label for="f-name">${c.name}</label><input id="f-name" name="name" autocomplete="name" required></div>
    <div class="field"><label for="f-email">${c.email}</label><input id="f-email" name="email" type="email" autocomplete="email" required></div>
    <div class="field"><label for="f-role">${c.role} <span class="opt">${c.optional}</span></label><select id="f-role" name="role">${c.roles.map((r) => `<option value="${r ? esc(r) : ''}">${r || '—'}</option>`).join('')}</select></div>
    <div class="field"><label for="f-org">${c.org} <span class="opt">${c.optional}</span></label><input id="f-org" name="org" autocomplete="organization"></div>
    <div class="field"><label for="f-topic">${c.topic}</label><select id="f-topic" name="topic">${c.topics.map(([v, l]) => `<option value="${v}">${l}</option>`).join('')}</select></div>
    <div class="field"><label for="f-reason">${c.reason}</label><select id="f-reason" name="reason">${c.reasons.map((r) => `<option>${r}</option>`).join('')}</select></div>
    <div class="field full"><label for="f-msg">${c.msg}</label><textarea id="f-msg" name="message" required placeholder="${c.ph}"></textarea></div>
    <div class="full ctas"><button class="btn pri" type="submit">${c.send}</button></div>
    <p class="status-msg" id="contact-status" role="status"></p>
  </form>
</div></section>`;
  return page({ lang, slug: 'contact.html', title: c.title, desc: c.desc, body, current: 'contact' });
}

// ---------- terms ----------
const TERMS = {
  en: {
    title: 'Terms of Use — ETD Flight', desc: 'Terms of Use of the etdflight.com website and summary of the terms of the ETD Flight apps.',
    h1: 'Terms of Use', updated: 'Last updated: 2026-12-07',
    sum: '<b>In short.</b> This website presents the ETD Flight apps. Each app has its own Terms of Use, which you accept when you create an account or use it. All ETD Flight apps are decision-support aids: they do not replace official sources or the judgment of the pilot-in-command and the dispatcher.',
    sections: [
      ['1. Who we are', '<p>The etdflight.com website (the "Site") is published by Logiciels ETD Flight, Québec, Canada ("ETD Flight", "we"). By using the Site, you accept these Terms and our <a href="/privacy.html#en">Privacy Policy</a>.</p>'],
      ['2. The apps have their own terms', `<p>Using an ETD Flight app is governed by that app's own Terms of Use:</p><ul>${PRODUCTS.map((id) => `<li><a href="${P[id].url}/terms.html" rel="noopener">${P[id].name} — Terms of Use</a></li>`).join('')}</ul><p>If those terms and these differ, the app's terms apply to the app.</p>`],
      ['3. Decision-support aids only', "<p>The ETD Flight apps help with planning and flight operations. They do not replace official sources (the Canada Flight Supplement, the AIP, the aircraft flight manual, the Canadian Aviation Regulations, 14 CFR, NAV CANADA, Transport Canada and FAA publications, your operator's operations manual and SOPs) or the judgment of the pilot-in-command and the dispatcher. You remain responsible for checking every result against the official sources before relying on it.</p>"],
      ['4. Content of the Site', '<p>Screens shown on the Site are real app screens with demonstration data, not operational data. Features, availability and prices may change. We try to keep the Site accurate but do not guarantee that it is complete or up to date.</p>'],
      ['5. Contact form', '<p>The contact form does not send or store anything on the Site. It opens your own email app with a message you can review before sending it to us. What we do with your email is described in our <a href="/privacy.html#en">Privacy Policy</a>.</p>'],
      ['6. Intellectual property', '<p>The Site, its text, screens and logos belong to ETD Flight. You may link to the Site; do not copy it or present it as your own.</p><p>Photos from Unsplash, under the Unsplash License: @izyan1s, @eheddema, @a_d_s_w, @lukearam, @movisuals, @kmrzaman, @sweder_etc and @mikepetrucci. App screens are real screens with fictional demonstration data.</p>'],
      ['7. No warranty and limitation of liability', '<p>To the extent permitted by law, the Site is provided "as is", without warranty of any kind, and we are not liable for any loss arising from its use. Nothing in these Terms limits rights that cannot be limited under applicable consumer protection law.</p>'],
      ['8. Changes', '<p>We may update these Terms. The date at the top shows the latest version.</p>'],
      ['9. Governing law', '<p>These Terms are governed by the laws of the Province of Quebec and the federal laws of Canada that apply there.</p>'],
      ['10. Contact', '<p>Questions about these Terms: <a href="mailto:support@etdflight.com">support@etdflight.com</a>.</p>'],
    ],
  },
  fr: {
    title: "Conditions d'utilisation — ETD Flight", desc: "Conditions d'utilisation du site etdflight.com et résumé des conditions des apps ETD Flight.",
    h1: "Conditions d'utilisation", updated: 'Dernière mise à jour : 2026-12-07',
    sum: "<b>En bref.</b> Ce site présente les apps ETD Flight. Chaque app a ses propres conditions d'utilisation, que vous acceptez quand vous créez un compte ou l'utilisez. Toutes les apps ETD Flight sont des outils d'aide à la décision : elles ne remplacent ni les sources officielles ni le jugement du commandant de bord et du régulateur de vol.",
    sections: [
      ['1. Qui nous sommes', '<p>Le site etdflight.com (le « Site ») est publié par Logiciels ETD Flight, Québec, Canada (« ETD Flight », « nous »). En utilisant le Site, vous acceptez ces conditions et notre <a href="/privacy.html#fr">politique de confidentialité</a>.</p>'],
      ['2. Les apps ont leurs propres conditions', `<p>L'utilisation d'une app ETD Flight est régie par ses propres conditions d'utilisation :</p><ul>${PRODUCTS.map((id) => `<li><a href="${P[id].url}/terms.html" rel="noopener">${P[id].name} — conditions d'utilisation</a></li>`).join('')}</ul><p>Si ces conditions et celles-ci diffèrent, celles de l'app s'appliquent à l'app.</p>`],
      ['3. Outils d’aide à la décision seulement', "<p>Les apps ETD Flight aident à la planification et aux opérations aériennes. Elles ne remplacent pas les sources officielles (Supplément de vol – Canada, AIP, manuel de vol de l'aéronef, Règlement de l'aviation canadien, 14 CFR, publications de NAV CANADA, de Transport Canada et de la FAA, manuel d'exploitation et SOP de votre exploitant) ni le jugement du commandant de bord et du régulateur de vol. Vous restez responsable de vérifier chaque résultat dans les sources officielles avant de vous y fier.</p>"],
      ['4. Contenu du Site', "<p>Les écrans montrés sur le Site sont de vrais écrans des apps avec des données de démonstration, pas des données opérationnelles. Les fonctions, la disponibilité et les prix peuvent changer. Nous tâchons de garder le Site exact, sans garantir qu'il soit complet ou à jour.</p>"],
      ['5. Formulaire de contact', "<p>Le formulaire de contact n'envoie et ne conserve rien sur le Site. Il ouvre votre propre application de courriel avec un message que vous pouvez relire avant de nous l'envoyer. Ce que nous faisons de votre courriel est décrit dans notre <a href=\"/privacy.html#fr\">politique de confidentialité</a>.</p>"],
      ['6. Propriété intellectuelle', '<p>Le Site, ses textes, écrans et logos appartiennent à ETD Flight. Vous pouvez faire un lien vers le Site; ne le copiez pas et ne le présentez pas comme le vôtre.</p><p>Photos tirées d’Unsplash, sous la licence Unsplash : @izyan1s, @eheddema, @a_d_s_w, @lukearam, @movisuals, @kmrzaman, @sweder_etc et @mikepetrucci. Les écrans des apps sont de vrais écrans avec des données fictives de démonstration.</p>'],
      ['7. Absence de garantie et limitation de responsabilité', "<p>Dans la mesure permise par la loi, le Site est fourni « tel quel », sans garantie d'aucune sorte, et nous ne sommes pas responsables des pertes découlant de son utilisation. Rien dans ces conditions ne limite les droits qui ne peuvent pas l'être selon les lois applicables sur la protection du consommateur.</p>"],
      ['8. Modifications', '<p>Nous pouvons mettre à jour ces conditions. La date en haut indique la version en vigueur.</p>'],
      ['9. Droit applicable', "<p>Ces conditions sont régies par les lois de la province de Québec et les lois fédérales du Canada qui s'y appliquent.</p>"],
      ['10. Contact', '<p>Questions sur ces conditions : <a href="mailto:support@etdflight.com">support@etdflight.com</a>.</p>'],
    ],
  },
};

function terms(lang) {
  const c = TERMS[lang];
  const body = `<article class="legal">
  <h1>${c.h1}</h1>
  <p class="note" style="margin-top:12px">${c.updated}</p>
  <div class="sum">${c.sum}</div>
  ${c.sections.map(([h, b]) => `<h2>${h}</h2>${b}`).join('\n  ')}
</article>`;
  return page({ lang, slug: 'terms.html', title: c.title, desc: c.desc, body, current: 'terms' });
}

// ---------- write ----------
const out = (lang, slug, html) => { const f = join(ROOT, lang === 'fr' ? 'fr' : '', slug); mkdirSync(dirname(f), { recursive: true }); writeFileSync(f, html); return f; };
let n = 0;
for (const lang of ['en', 'fr']) {
  out(lang, 'index.html', home(lang)); n++;
  for (const id of PRODUCTS) { out(lang, id + '.html', product(lang, id)); n++; }
  out(lang, 'about.html', about(lang)); n++;
  out(lang, 'faq.html', faq(lang)); n++;
  out(lang, 'pricing.html', pricing(lang)); n++;
  out(lang, 'contact.html', contact(lang)); n++;
  out(lang, 'terms.html', terms(lang)); n++;
}
// robots.txt and sitemap.xml (every page, EN + FR, with hreflang)
const SLUGS = ['index.html', ...PRODUCTS.map((id) => id + '.html'), 'pricing.html', 'about.html', 'faq.html', 'contact.html', 'terms.html'];
const url = (lang, slug) => `${SITE}${href(lang, slug)}`;
writeFileSync(join(ROOT, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${['en', 'fr'].flatMap((lang) => SLUGS.map((slug) => `<url><loc>${url(lang, slug)}</loc><xhtml:link rel="alternate" hreflang="en" href="${url('en', slug)}"/><xhtml:link rel="alternate" hreflang="fr" href="${url('fr', slug)}"/></url>`)).join('\n')}
<url><loc>${SITE}/privacy.html</loc></url>
</urlset>
`);
writeFileSync(join(ROOT, 'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${SITE}/sitemap.xml\n`);
console.log(`${n} pages written, sitemap.xml and robots.txt`);
