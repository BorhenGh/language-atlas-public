// Language Atlas : garde les cours sur l'appareil pour les ouvrir sans réseau. Fichier produit par construire-atlas.mjs.
const VERSION = "82a565e72c68";
const CACHE = 'atlas-' + VERSION, POLICES = 'polices-atlas';
const FICHIERS = ["./","index.html","Anglais/Vocabulaire-EN.html","Anglais/Grammaire-EN.html","Anglais/Conjugaison-EN.html","Francais/Vocabulaire-FR.html","Francais/Grammaire-FR.html","Francais/Conjugaison-FR.html","manifest.webmanifest","icones/icone-180.png","icones/icone-192.png","icones/icone-512.png"];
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
