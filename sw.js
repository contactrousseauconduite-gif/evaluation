const CACHE = 'rc-eval-v84';
const FONTS = 'rc-fonts-v1';
const CORE = ['./', './index.html', './app-v84.css', './app-v84.js', './eleves.html', './evaluation.html', './bilan.html', './examen.html'];
const SHELL = ['./', './index.html', './app-v84.css', './app-v84.js', './logo-rc.webp', './evaluation.html', './bilan.html', './examen.html', './eleves.html', './vehicule.html', './questions.html', './questions.js', './les-100-questions-v2.pdf', './manifest.webmanifest', './vos-donnees-personnelles.pdf', './icon-192.png', './icon-512.png', './icon-maskable-v2.png', './questions-v2-page-01.jpg', './questions-v2-page-02.jpg', './questions-v2-page-03.jpg', './questions-v2-page-04.jpg', './questions-v2-page-05.jpg', './questions-v2-page-06.jpg', './questions-v2-page-07.jpg', './questions-v2-page-08.jpg', './questions-v2-page-09.jpg', './questions-v2-page-10.jpg', './questions-v2-page-11.jpg', './donnees-page-1.jpg', './parrainage-vjtz-v3.jpg', './parrainage-vjtz-v3.pdf', './presentation-rousseau-conduite-v3.pdf', './presentation-v3-page-1.jpg', './presentation-v3-page-2.jpg', './presentation-v3-page-3.jpg', './prix-permis-montlucon-2026-12.pdf', './prix-permis-montlucon-2026-12.jpg', './volume-de-formation-v2.pdf', './volume-de-formation-v2-page-1.jpg'];
const FONT_CSS = 'https://fonts.googleapis.com/css2?family=Atkinson+Hyperlegible:wght@400;700&family=Montserrat:wght@600;700;800&display=swap';
const isFont = url => url.startsWith('https://fonts.googleapis.com/') || url.startsWith('https://fonts.gstatic.com/');

// Enregistre les polices (feuille de style + fichiers) pour qu'elles restent identiques hors connexion.
async function cacheFonts() {
  try {
    const c = await caches.open(FONTS);
    const res = await fetch(FONT_CSS, { mode: 'cors' });
    if (!res.ok) return;
    const css = await res.clone().text();
    await c.put(FONT_CSS, res);
    const urls = [...css.matchAll(/url\((https:\/\/fonts\.gstatic\.com\/[^)]+)\)/g)].map(m => m[1]);
    await Promise.all(urls.map(u => fetch(u, { mode: 'cors' }).then(r => r.ok ? c.put(u, r) : null).catch(() => null)));
  } catch (e) { /* hors connexion : on réessaiera plus tard */ }
}

self.addEventListener('install', e => {
  // Chaque fichier est mis en cache séparément : un fichier manquant n'empêche plus la mise à jour.
  // Les pages principales doivent arriver intactes (sinon on garde la version déjà installée) ;
  // un autre fichier manquant n'empêche pas la mise à jour.
  e.waitUntil(caches.open(CACHE).then(c => Promise.all(SHELL.map(u =>
    fetch(new Request(u, { cache: 'reload' })).then(res => {
      if (!res.ok || res.redirected || res.type !== 'basic') throw new Error(u);
      return c.put(u, res);
    }).catch(err => { if (CORE.includes(u)) throw err; return null; })
  ))).then(() => cacheFonts()).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== CACHE && k !== FONTS && !k.startsWith('rc-carnet')).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  // Autres sites (agenda en ligne…) : toujours en direct, jamais gardés en cache.
  if (new URL(req.url).origin !== self.location.origin && !isFont(req.url)) return;

  // Polices : d'abord celles enregistrées sur l'appareil, sinon internet (puis on les garde).
  if (isFont(req.url)) {
    e.respondWith(caches.open(FONTS).then(c => c.match(req.url).then(hit => hit || fetch(req).then(res => {
      if (res && (res.ok || res.type === 'opaque')) c.put(req.url, res.clone());
      return res;
    }).catch(() => new Response('', { status: 504 })))));
    return;
  }

  // Pages : la copie enregistrée s'affiche tout de suite (appli instantanée, même sans réseau),
  // et la page est mise à jour en arrière-plan pour la prochaine ouverture.
  // À l'ouverture depuis l'icône (?app), on passe d'abord par internet (3,5 s au plus) :
  // la connexion sécurisée est vérifiée et les mises à jour arrivent ; sans réseau, la copie prend le relais.
  if (req.mode === 'navigate') {
    const url = new URL(req.url);
    const key = req.url.split('#')[0].split('?')[0];
    const launch = url.searchParams.has('app');
    e.respondWith(caches.open(CACHE).then(async c => {
      const hit = await c.match(key, { ignoreSearch: true });
      const net = fetch(req).then(res => { if (res && res.ok && res.type === 'basic' && !res.redirected) c.put(key, res.clone()); return res; });
      if (hit && !launch) { e.waitUntil(net.catch(() => null)); return hit; }
      try {
        const res = await Promise.race([net, new Promise(r => setTimeout(() => r(null), 3500))]);
        if (res && (res.ok || res.type === 'opaqueredirect')) return res;
      } catch (err) { /* hors connexion */ }
      if (hit) { e.waitUntil(net.catch(() => null)); return hit; }
      return (await c.match('./index.html')) || Response.error();
    }));
    return;
  }

  // Autres fichiers : copie enregistrée d'abord, mise à jour en arrière-plan.
  e.respondWith(caches.match(req).then(hit => {
    const net = fetch(req).then(res => {
      if (res && res.ok && res.type === 'basic' && !res.redirected) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
      return res;
    }).catch(() => hit);
    return hit || net;
  }));
});

// Si les polices n'ont pas pu être enregistrées à l'installation, on réessaie à chaque ouverture en ligne.
self.addEventListener('message', e => { if (e.data === 'fonts') e.waitUntil(cacheFonts()); });
