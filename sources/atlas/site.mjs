// Fichiers du site publié (Vercel) autour des 6 pages : page d'accueil, service worker (hors ligne),
// manifeste (« Ajouter à l'écran d'accueil »), robots.txt. Utilisé par construire-atlas.mjs.

const COULEURS = { fond: '#F8F5F0', fondSombre: '#191613', accent: '#B84932' };

// En-tête commun : jamais indexé par les moteurs de recherche, installable, gardé hors ligne.
// « racine » = chemin relatif vers la racine du site ('' pour l'accueil, '../' pour les pages des cours).
// crossorigin="use-credentials" : le manifeste est demandé avec le cookie de connexion Vercel (site protégé).
export const tete = racine => `<meta name="robots" content="noindex, nofollow">
<meta name="theme-color" content="${COULEURS.fond}" media="(prefers-color-scheme: light)">
<meta name="theme-color" content="${COULEURS.fondSombre}" media="(prefers-color-scheme: dark)">
<link rel="manifest" href="${racine}manifest.webmanifest" crossorigin="use-credentials">
<link rel="icon" type="image/png" sizes="192x192" href="${racine}icones/icone-192.png">
<link rel="apple-touch-icon" href="${racine}icones/icone-180.png">
<script>if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) addEventListener('load', () => navigator.serviceWorker.register('${racine}sw.js').catch(() => {}));</script>`;

export const ICONES = ['icones/icone-180.png', 'icones/icone-192.png', 'icones/icone-512.png'];

export const manifeste = () => JSON.stringify({
  name: 'Language Atlas',
  short_name: 'Atlas',
  description: 'Cours d’anglais et de français : vocabulaire, grammaire, conjugaison.',
  lang: 'fr', dir: 'ltr',
  start_url: './', scope: './', display: 'standalone',
  background_color: COULEURS.fond, theme_color: COULEURS.fond,
  icons: [
    { src: 'icones/icone-192.png', sizes: '192x192', type: 'image/png' },
    { src: 'icones/icone-512.png', sizes: '512x512', type: 'image/png' },
    { src: 'icones/icone-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
  ],
}, null, 2) + '\n';

export const robots = () => 'User-agent: *\nDisallow: /\n';

// Service worker : réseau d'abord (le site à jour dès qu'il y a du réseau, la connexion Vercel toujours demandée),
// copie sur l'appareil en secours (sans réseau, ou réseau trop lent avec une copie déjà gardée).
// Tous les cours sont gardés dès la première visite. VERSION change à chaque construction : l'ancienne copie est remplacée.
export const serviceWorker = (version, fichiers) => `// Language Atlas : garde les cours sur l'appareil pour les ouvrir sans réseau. Fichier produit par construire-atlas.mjs.
const VERSION = ${JSON.stringify(version)};
const CACHE = 'atlas-' + VERSION, POLICES = 'polices-atlas';
const FICHIERS = ${JSON.stringify(fichiers)};
const bon = r => r && r.ok && r.type === 'basic' && !r.redirected;
const cle = u => { const x = new URL(u, self.location.href); x.search = ''; x.hash = ''; return x.href; };
const attendre = ms => new Promise((_, non) => setTimeout(() => non(new Error('délai')), ms));

self.addEventListener('install', e => {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then(c => Promise.all(FICHIERS.map(f =>
    fetch(new Request(f, { cache: 'reload', credentials: 'same-origin' }))
      .then(r => bon(r) ? c.put(cle(f), r) : null).catch(() => null)))));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k.startsWith('atlas-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const r = e.request; if (r.method !== 'GET') return;
  const u = new URL(r.url);
  if (u.origin === self.location.origin) {
    if (u.pathname.startsWith('/_vercel') || u.pathname.startsWith('/.well-known')) return; // connexion Vercel : jamais touchée
    reseauDabord(e);
  } else if (u.hostname === 'fonts.googleapis.com' || u.hostname === 'fonts.gstatic.com') polices(e);
});

function reseauDabord(e) {
  const r = e.request, k = cle(r.url);
  let fin; e.waitUntil(new Promise(ok => (fin = ok)));
  const reseau = fetch(r).then(rep => {
    if (bon(rep)) { const copie = rep.clone(); caches.open(CACHE).then(c => c.put(k, copie)).then(fin, fin); } else fin();
    return rep; // une page de connexion Vercel passe telle quelle : jamais gardée
  }, err => { fin(); throw err; });
  e.respondWith((async () => {
    const garde = await caches.match(k, { ignoreSearch: true });
    try { return await (garde ? Promise.race([reseau, attendre(5000)]) : reseau); }
    catch (err) {
      if (garde) return garde;
      return new Response('<!DOCTYPE html><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Hors ligne</title><body style="font:16px/1.5 system-ui;margin:24px">Pas de réseau, et cette page n’est pas encore gardée sur cet appareil. Reviens avec du réseau.</body>',
        { status: 503, headers: { 'Content-Type': 'text/html; charset=utf-8' } });
    }
  })());
}

function polices(e) {
  e.respondWith(caches.open(POLICES).then(async c => {
    const garde = await c.match(e.request); if (garde) return garde;
    const rep = await fetch(e.request);
    if (rep.ok || rep.type === 'opaque') c.put(e.request, rep.clone());
    return rep;
  }));
}
`;

// Page d'accueil : les 6 cours, la progression gardée sur l'appareil, « Reprendre », l'état hors ligne.
// groupes = [{ label, cours: [{ href, emoji, label, stats, cle, total, unite }] }]
export function accueil(groupes, css) {
  const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
  const carte = c => `<a class="card" href="${esc(c.href)}" data-cle="${esc(c.cle)}" data-total="${c.total}" data-unite="${esc(c.unite)}">
        <span class="ic" aria-hidden="true">${c.emoji}</span>
        <span class="txt"><b>${esc(c.label)}</b><small>${esc(c.stats)}</small>
          <span class="bar" aria-hidden="true"><span></span></span><small class="prog">0 / ${c.total} ${esc(c.unite)}</small></span>
        <span class="go" aria-hidden="true">→</span>
      </a>`;
  return `<!DOCTYPE html>
<html lang="fr" data-theme="light">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Language Atlas · tous les cours</title>
${tete('')}
<script>try { const e = JSON.parse(localStorage.getItem('atlas-etat') || '{}') || {}; document.documentElement.dataset.theme = e.theme || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'); } catch (e) { /* rien */ }</script>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,500;9..144,600&family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet">
<style>
${css}
</style>
</head>
<body>
<header class="top">
  <a class="brand" href="./index.html"><span class="mark" aria-hidden="true">LA</span><span>Language Atlas</span></a>
  <button class="icon" id="theme" type="button" aria-label="Passer en thème sombre"></button>
</header>
<main id="main">
  <h1>Tous les cours</h1>
  <p class="sub">Anglais et français : vocabulaire, grammaire, conjugaison. La progression reste sur cet appareil.</p>
  <a class="reprise" id="reprise" href="#" hidden><span class="ic" aria-hidden="true">▶</span><span class="txt"><small>Reprendre</small><b></b><small class="ou"></small></span><span class="go" aria-hidden="true">→</span></a>
${groupes.map(g => `  <section>
    <h2>${esc(g.label)}</h2>
    <div class="grid">
      ${g.cours.map(carte).join('\n      ')}
    </div>
  </section>`).join('\n')}
</main>
<footer class="foot">
  <p class="hl" id="horsligne" hidden></p>
  <h2>Sur le téléphone</h2>
  <p>Android, avec Chrome : menu des trois points ⋮ en haut à droite, puis « Ajouter à l’écran d’accueil ». iPhone, avec Safari : bouton Partager puis « Sur l’écran d’accueil ». Le site s’ouvre alors comme une application.</p>
  <p>Les mots cochés et les parties comprises sont gardés dans le navigateur de chaque appareil : le téléphone et l’ordinateur ont chacun leur progression.</p>
</footer>
<script>
(() => {
  const $ = s => document.querySelector(s), root = document.documentElement;
  const lire = (k, d) => { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } };
  const lune = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/></svg>';
  const soleil = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>';
  const bouton = () => { const d = root.dataset.theme === 'dark'; $('#theme').innerHTML = d ? soleil : lune; $('#theme').setAttribute('aria-label', d ? 'Passer en thème clair' : 'Passer en thème sombre'); };
  bouton();
  $('#theme').addEventListener('click', () => {
    root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark'; bouton();
    try { const e = lire('atlas-etat', {}) || {}; e.theme = root.dataset.theme; localStorage.setItem('atlas-etat', JSON.stringify(e)); } catch (e) { /* rien */ }
  });
  // progression gardée par les pages des cours (mêmes clés)
  document.querySelectorAll('.card[data-cle]').forEach(a => {
    const v = lire(a.dataset.cle, []), t = +a.dataset.total, n = Math.min(Array.isArray(v) ? v.length : 0, t);
    a.querySelector('.bar span').style.width = (t ? n / t * 100 : 0) + '%';
    a.querySelector('.prog').textContent = n + ' / ' + t + ' ' + a.dataset.unite;
  });
  // Reprendre : dernière page ouverte
  const r = lire('atlas-reprise', null);
  if (r && /^(Anglais|Francais)\\/[A-Za-z]+-(EN|FR)\\.html$/.test(r.p || '')) {
    const a = $('#reprise'); a.href = r.p + (r.h ? '#' + encodeURIComponent(r.h) : '');
    a.querySelector('b').textContent = r.t || ''; a.querySelector('.ou').textContent = r.s || ''; a.hidden = false;
  }
  // hors ligne : prévenir quand les 6 cours sont gardés sur l'appareil
  if ('serviceWorker' in navigator && 'caches' in window && /^https?:$/.test(location.protocol)) {
    const pages = [...document.querySelectorAll('.card')].map(a => new URL(a.getAttribute('href'), location.href).href);
    let essais = 0;
    const verifier = async () => {
      const ok = (await Promise.all(pages.map(u => caches.match(u, { ignoreSearch: true })))).filter(Boolean).length, p = $('#horsligne');
      p.hidden = false;
      p.textContent = ok === pages.length ? 'Les ' + pages.length + ' cours sont gardés sur cet appareil : ils s’ouvrent aussi sans réseau.' : 'Copie hors ligne en cours : ' + ok + ' cours sur ' + pages.length + '.';
      p.classList.toggle('ok', ok === pages.length);
      if (ok < pages.length && ++essais < 20) setTimeout(verifier, 3000);
    };
    navigator.serviceWorker.ready.then(verifier).catch(() => {});
  }
})();
</script>
</body>
</html>
`;
}

// Style de la page d'accueil : mêmes couleurs et polices que les pages des cours
export const cssAccueil = `:root{--bg:#F8F5F0;--surface:#FFFDFA;--surface-2:#F2ECE4;--primary:#B84932;--primary-strong:#963A27;--primary-ink:#FFFFFF;--select:#F5E5DA;--text:#292524;--text-2:#78716C;--border:#E7DFD4;--border-strong:#D6CABB;--success:#2F7350;--ring:0 0 0 3px rgba(184,73,50,.32);--shadow:0 1px 2px rgba(41,37,36,.06),0 4px 14px rgba(41,37,36,.06);--font-ui:Inter,system-ui,-apple-system,'Segoe UI',sans-serif;--font-display:Fraunces,Georgia,serif;color-scheme:light}
[data-theme=dark]{--bg:#191613;--surface:#221E1A;--surface-2:#2B2621;--primary:#E2806A;--primary-strong:#F09C88;--primary-ink:#1C1714;--select:#3B2A22;--text:#F2EDE6;--text-2:#B3A89D;--border:#38312B;--border-strong:#4A4139;--success:#7DC49C;--ring:0 0 0 3px rgba(226,128,106,.40);--shadow:none;color-scheme:dark}
*{box-sizing:border-box}
html{-webkit-text-size-adjust:100%}
body{margin:0;background:var(--bg);color:var(--text);font:400 16px/1.55 var(--font-ui)}
a{color:inherit}
h1,h2{font-family:var(--font-display);font-weight:600;margin:0;line-height:1.2}
.top{display:flex;align-items:center;justify-content:space-between;gap:12px;max-width:1040px;margin:0 auto;padding:16px 24px}
.brand{display:flex;align-items:center;gap:10px;font:600 20px/1 var(--font-display);text-decoration:none;border-radius:10px}
.brand:focus-visible,.card:focus-visible,.reprise:focus-visible,.icon:focus-visible{outline:none;box-shadow:var(--ring)}
.mark{width:34px;height:34px;border-radius:10px;background:var(--primary);color:var(--primary-ink);display:grid;place-items:center;font:700 14px/1 var(--font-ui);letter-spacing:.02em}
.icon{width:44px;height:44px;border-radius:12px;display:grid;place-items:center;border:1px solid var(--border);background:var(--surface);color:var(--text);cursor:pointer}
.icon svg{width:20px;height:20px}
main{max-width:1040px;margin:0 auto;padding:8px 24px 0}
h1{font-size:clamp(28px,4vw,40px)}
.sub{color:var(--text-2);margin:8px 0 24px}
section{margin-top:28px}
h2{font-size:22px;margin-bottom:12px}
.grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px}
.card,.reprise{display:flex;align-items:center;gap:14px;padding:16px;border:1px solid var(--border);border-radius:16px;background:var(--surface);box-shadow:var(--shadow);text-decoration:none;min-height:72px;transition:border-color .15s,transform .15s}
.card:hover,.reprise:hover{border-color:var(--primary);transform:translateY(-1px)}
.ic{flex:none;width:48px;height:48px;border-radius:12px;background:var(--select);display:grid;place-items:center;font-size:24px}
.txt{flex:1;min-width:0;display:grid;gap:2px}
.txt b{font-size:18px;font-weight:600}
.txt small{color:var(--text-2);font-size:14px}
.bar{display:block;height:6px;border-radius:99px;background:var(--surface-2);overflow:hidden;margin-top:8px}
.bar span{display:block;height:100%;width:0;background:var(--primary);border-radius:99px}
.go{flex:none;color:var(--primary);font-weight:700;font-size:20px}
.reprise{border-color:var(--primary);background:var(--select)}
.reprise .ic{background:var(--primary);color:var(--primary-ink);font-size:18px}
.reprise .txt small:first-child{color:var(--primary);font-weight:600;text-transform:uppercase;letter-spacing:.06em;font-size:12px}
.foot{max-width:1040px;margin:40px auto 0;padding:20px 24px 32px;border-top:1px solid var(--border);color:var(--text-2);font-size:14px;display:grid;gap:8px}
.foot h2{font-size:18px;color:var(--text);margin:8px 0 0}
.foot p{margin:0}
.hl{font-weight:600}
.hl.ok{color:var(--success)}
[hidden]{display:none!important}
@media (max-width:899px){.grid{grid-template-columns:1fr}}
@media (max-width:719px){.top{padding:12px 16px}main{padding:4px 16px 0}.foot{padding:16px}.card,.reprise{padding:14px}section{margin-top:22px}}
@media (prefers-reduced-motion:reduce){*{transition:none!important}}
`;
