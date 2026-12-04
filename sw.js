/* Zül Yükseliş Çalıştayı — service worker
   Strateji: aynı alan adındaki her şey için önce ağ, ağ yoksa önbellek.
   Firebase / Google istekleri hiç önbelleğe alınmaz. */
const CACHE = "zulcal27-v12";
// Uygulama kabuğu: internet yokken de açılabilmesi gereken sayfalar ve dosyalar
const CORE = ["/", "/index.html", "/moderator.html", "/akas.html", "/delege.html", "/komiteler.html", "/ekip-basvuru.html", "/agac.html", "/assets/js/agac.js", "/kimlik.html", "/panel.html", "/ekip.html", "/404.html",
  "/assets/css/style.css", "/assets/css/fonts.css",
  "/assets/js/config.js", "/assets/js/fb.js", "/assets/js/main.js", "/assets/js/yycode.js", "/assets/js/auth.js", "/assets/js/form.js",
  "/assets/js/kimlik.js", "/assets/js/apps.js", "/assets/js/paneldb.js", "/assets/js/panelseed.js", "/assets/js/egitim.js", "/assets/js/panel.js", "/assets/js/ekip.js",
  "/assets/fonts/cormorant-garamond-latin-600-normal.woff2", "/assets/fonts/cormorant-garamond-latin-ext-600-normal.woff2",
  "/assets/fonts/ibm-plex-sans-latin-400-normal.woff2", "/assets/fonts/ibm-plex-sans-latin-ext-400-normal.woff2",
  "/assets/fonts/baloo-2-latin-800-normal.woff2", "/assets/fonts/baloo-2-latin-ext-800-normal.woff2", "/assets/fonts/nunito-latin-400-normal.woff2", "/assets/fonts/nunito-latin-ext-400-normal.woff2",
  "/assets/img/logo-400-v2.webp", "/assets/img/logo-zul.webp", "/assets/img/bg-ev.webp", "/favicon-32-v2.png"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)).catch(() => {}).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== "GET" || url.origin !== location.origin) return; // Firebase, fontlar vb. tarayıcıya kalsın
  if (url.pathname.startsWith("/assets/vendor/")) { // büyük yüz tanıma modelleri: önbellek öncelikli
    e.respondWith(caches.match(req).then(r => r || fetch(req).then(res => { if (res.ok) { const c = res.clone(); caches.open(CACHE).then(x => x.put(req, c)); } return res; })));
    return;
  }
  e.respondWith(
    fetch(req).then(res => {
      if (res.ok && res.type === "basic") { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
      return res;
    }).catch(() => caches.match(req, { ignoreSearch: req.mode === "navigate" }).then(r => r || (req.mode === "navigate" ? caches.match("/index.html") : undefined)))
  );
});
