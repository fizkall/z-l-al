/* Ortak site davranışları: arka plan, yükleniyor ekranı, menü, çerez + analytics,
   iletişim bilgileri, komite listesi, mobil sabit CTA. */
(function () {
  "use strict";
  var C = window.YY || {};
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var store = {
    get: function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set: function (k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  };
  window.YYstore = store;

  /* ---------- Zül arka planı: gökyüzü, zirve, bulutlar, çimen tepeler (özgün SVG) ---------- */
  function cloud(x, y, s) {
    return '<g transform="translate(' + x + ' ' + y + ') scale(' + s + ')"><path d="M-120 30 Q-128 -6 -92 -10 Q-86 -52 -40 -46 Q-18 -84 30 -66 Q66 -84 84 -40 Q128 -40 124 -2 Q140 30 104 34 Z" fill="#c9ecff"/>' +
      '<path d="M-120 22 Q-128 -14 -92 -18 Q-86 -60 -40 -54 Q-18 -92 30 -74 Q66 -92 84 -48 Q128 -48 124 -10 Q140 22 104 26 Z" fill="#fff"/></g>';
  }
  function buildBackground() {
    if ($(".bg")) return;
    var bg = document.createElement("div");
    bg.className = "bg"; bg.setAttribute("aria-hidden", "true");
    bg.innerHTML =
      '<svg class="bg-scene" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMax slice" xmlns="http://www.w3.org/2000/svg">' +
      '<defs><linearGradient id="zsky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1aa3ec"/><stop offset=".55" stop-color="#53c4f7"/><stop offset="1" stop-color="#a9e4ff"/></linearGradient>' +
      '<radialGradient id="zsun" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#fff6b0" stop-opacity=".95"/><stop offset=".35" stop-color="#ffe27a" stop-opacity=".55"/><stop offset="1" stop-color="#ffe27a" stop-opacity="0"/></radialGradient>' +
      '<linearGradient id="zrock" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#dfe7ef"/><stop offset="1" stop-color="#9fb0c2"/></linearGradient>' +
      '<linearGradient id="zgrass" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7ed957"/><stop offset="1" stop-color="#3f9e2b"/></linearGradient>' +
      '<linearGradient id="zgrass2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5fbf3f"/><stop offset="1" stop-color="#2f7d22"/></linearGradient></defs>' +
      '<rect width="1600" height="1000" fill="url(#zsky)"/>' +
      '<circle cx="1260" cy="190" r="260" fill="url(#zsun)"/>' +
      '<g class="bg-clouds c1">' + cloud(180, 150, 1.0) + cloud(820, 90, .7) + cloud(1480, 160, .85) + '</g>' +
      /* iki yanda zirveler: orta açık gökyüzü kalsın */
      '<g stroke="#4f6580" stroke-width="5" stroke-linejoin="round">' +
      '<path d="M-80 1000 L250 380 Q280 330 310 380 L620 1000 Z" fill="url(#zrock)"/>' +
      '<path d="M190 492 L250 380 Q280 330 310 380 L372 492 L340 470 L312 510 L284 472 L256 516 L226 474 Z" fill="#fff"/>' +
      '<path d="M1000 1000 L1310 330 Q1340 275 1370 330 L1700 1000 Z" fill="url(#zrock)"/>' +
      '<path d="M1248 462 L1310 330 Q1340 275 1370 330 L1434 462 L1402 438 L1372 482 L1344 444 L1314 490 L1284 446 Z" fill="#fff"/></g>' +
      '<path d="M1340 280 L1340 200" stroke="#6b4a2b" stroke-width="6" stroke-linecap="round"/><path d="M1342 202 L1404 218 L1342 236 Z" fill="#e8231b" stroke="#9e140f" stroke-width="3" stroke-linejoin="round"/>' +
      '<g class="bg-clouds c2">' + cloud(470, 560, .9) + cloud(1150, 600, 1.1) + '</g>' +
      /* çimen tepeler */
      '<path d="M0 820 Q260 700 560 790 T1100 770 T1600 740 L1600 1000 L0 1000 Z" fill="url(#zgrass)" stroke="#2f7d22" stroke-width="5"/>' +
      '<path d="M0 900 Q360 820 760 890 T1600 860 L1600 1000 L0 1000 Z" fill="url(#zgrass2)" stroke="#256b1a" stroke-width="5"/>' +
      '<g fill="#2f7d22">' + [120, 300, 480, 1180, 1390, 1530].map(function (x, i) { var y = 900 + (i % 3) * 18; return '<path d="M' + x + ' ' + y + ' l6 -18 l6 18 l6 -14 l6 14 Z"/>'; }).join("") + '</g>' +
      '</svg><div class="bg-fog"></div>';
    document.body.insertBefore(bg, document.body.firstChild);
  }

  function snow(cv) {
    if (!cv || !cv.getContext) return;
    var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
    var ctx = cv.getContext("2d"), dpr = Math.min(window.devicePixelRatio || 1, 2), parts = [], w, h;
    function size() {
      w = cv.clientWidth; h = cv.clientHeight; cv.width = w * dpr; cv.height = h * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      var n = Math.round(Math.min(90, w * h / 16000));
      parts = []; for (var i = 0; i < n; i++) parts.push({ x: Math.random() * w, y: Math.random() * h, r: Math.random() * 1.4 + .3, s: Math.random() * .35 + .1, d: Math.random() * .4 - .2, o: Math.random() * .6 + .2 });
    }
    function draw() {
      ctx.clearRect(0, 0, w, h);
      for (var i = 0; i < parts.length; i++) {
        var p = parts[i];
        var fog = p.y / h; // aşağıda sise karışan koyu zerreler, yukarıda açık
        ctx.fillStyle = "rgba(243,230,200," + (p.o * (fog > .7 ? .35 : .6)) + ")";
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.283); ctx.fill();
        if (!reduce) { p.y += p.s; p.x += p.d; if (p.y > h + 4) { p.y = -4; p.x = Math.random() * w; } }
      }
      if (!reduce) requestAnimationFrame(draw);
    }
    size(); draw(); window.addEventListener("resize", function () { size(); if (reduce) draw(); });
  }

  /* ---------- Yükleniyor ekranı ---------- */
  function hideLoader() { var l = $(".loader"); if (l) l.classList.add("done"); }
  document.addEventListener("DOMContentLoaded", function () { setTimeout(hideLoader, 120); });
  setTimeout(hideLoader, 1500); // güvenlik

  /* ---------- Üst bar + menü ---------- */
  function header() {
    var top = $(".top"); if (!top) return;
    var onS = function () {
      top.classList.toggle("scrolled", window.scrollY > 10);
      if (document.body.classList.contains("page-home")) {
        var f = Math.max(0, 1 - window.scrollY / (window.innerHeight * .9));
        document.documentElement.style.setProperty("--fog", (.12 + f * .88).toFixed(3));
      }
    };
    onS(); window.addEventListener("scroll", onS, { passive: true });
    var t = $(".nav-toggle"), nav = $(".nav");
    if (t && nav) {
      var scrim = null;
      var close = function () { nav.classList.remove("open"); t.setAttribute("aria-expanded", false); t.textContent = "Menü"; if (scrim) { scrim.remove(); scrim = null; } };
      var open = function () { nav.classList.add("open"); t.setAttribute("aria-expanded", true); t.textContent = "Kapat"; scrim = document.createElement("div"); scrim.className = "nav-scrim"; scrim.onclick = close; document.body.appendChild(scrim); var f = $("a", nav); if (f) f.focus(); };
      t.addEventListener("click", function () { nav.classList.contains("open") ? close() : open(); });
      $$("a", nav).forEach(function (a) { a.addEventListener("click", close); });
      document.addEventListener("keydown", function (e) { if (e.key === "Escape" && nav.classList.contains("open")) { close(); t.focus(); } });
      window.addEventListener("resize", function () { if (window.innerWidth > 820) close(); });
    }
  }

  /* ---------- İletişim bilgileri ---------- */
  function contact() {
    var c = C.contact || {};
    if (!c.address && c.venue && (c.venue.name || c.venue.address)) c.address = [c.venue.name, c.venue.address].filter(Boolean).join(", ");
    $$("[data-yy]").forEach(function (el) {
      var k = el.getAttribute("data-yy"), v = c[k];
      if (k === "email" && v) { el.textContent = v; if (el.tagName === "A") el.href = "mailto:" + v; }
      else if (k === "instagram" && v) { el.textContent = "@" + v; if (el.tagName === "A") el.href = "https://instagram.com/" + v; }
      else if (k === "phone" && v) { el.textContent = v; if (el.tagName === "A") el.href = "tel:" + v.replace(/\s/g, ""); }
      else if (k === "address" && v) { el.textContent = v; }
      else if (k === "organizer" && v) { el.textContent = v; }
      else if (!v) { var box = el.closest("[data-yy-box]"); if (box) box.remove(); }
    });
    $$("[data-yy-href]").forEach(function (el) {
      var k = el.getAttribute("data-yy-href"), v = c[k];
      if (!v) { (el.closest("[data-yy-box]") || el).remove(); return; }
      el.href = k === "email" ? "mailto:" + v : k === "instagram" ? "https://instagram.com/" + v : "tel:" + String(v).replace(/\s/g, "");
    });
    $$("[data-yy-year]").forEach(function (el) { el.textContent = new Date().getFullYear(); });
  }

  /* ---------- Zengin iletişim bölümü + harita ---------- */
  var ICON = {
    pin: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 21s-7-6.1-7-11.5A7 7 0 0 1 19 9.5C19 14.9 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/></svg>',
    phone: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2z"/></svg>',
    ig: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r=".6" fill="currentColor"/></svg>',
    mail: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/></svg>',
    cal: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="17" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/></svg>'
  };
  function richContact() {
    var list = $("#contact-list"), map = $("#contact-map"); if (!list) return;
    var c = C.contact || {}, v = c.venue || {}, items = [];
    var item = function (ico, body) { return '<li class="c-item"><span class="c-ico" aria-hidden="true">' + ICON[ico] + '</span><div class="c-body">' + body + '</div></li>'; };
    items.push(item("pin", v.name || v.address
      ? '<b>' + esc(v.name || "Etkinlik yeri") + '</b>' + (v.address ? '<div class="line">' + esc(v.address) + '</div>' : '')
      : '<b>Etkinlik yeri</b><div class="line">Yakında açıklanacak</div>'));
    var ppl = (c.people || []).filter(function (p) { return p && p.name; });
    if (ppl.length) items.push(item("phone", ppl.map(function (p) {
      var d = String(p.phone || "").replace(/\D/g, ""); if (d.indexOf("0") === 0) d = "9" + d; if (d.length === 10) d = "90" + d;
      return '<div class="c-person"><b>' + esc(p.name) + '</b>' + (p.role ? ' <span class="role">· ' + esc(p.role) + '</span>' : '') +
        (p.phone ? '<div class="line"><a href="tel:+' + d + '">' + esc(p.phone) + '</a>' + (p.whatsapp !== false ? '<a class="c-wa" href="https://wa.me/' + d + '" target="_blank" rel="noopener">WhatsApp</a>' : '') + '</div>' : '') + '</div>';
    }).join("")));
    if (c.email) items.push(item("mail", '<b>E-posta</b><div class="line"><a href="mailto:' + esc(c.email) + '">' + esc(c.email) + '</a></div>'));
    if (c.instagram) items.push(item("ig", '<b>Instagram</b><div class="line"><a href="https://instagram.com/' + encodeURIComponent(c.instagram) + '" target="_blank" rel="noopener">@' + esc(c.instagram) + '</a></div>'));
    items.push(item("cal", '<b>Tarih</b><div class="line">' + esc(C.eventDate || "2027 · Yakında açıklanacak") + '</div>'));
    list.innerHTML = items.join("");
    if (!map) return;
    var q = v.mapQuery || [v.name, v.address].filter(Boolean).join(", ");
    if (q) {
      var u = encodeURIComponent(q);
      map.innerHTML = '<iframe title="Etkinlik yeri haritası: ' + esc(q) + '" src="https://www.google.com/maps?q=' + u + '&output=embed" loading="lazy" referrerpolicy="no-referrer-when-downgrade"></iframe>' +
        '<a class="btn sm open" href="https://www.google.com/maps/search/?api=1&query=' + u + '" target="_blank" rel="noopener">Haritalar\'da aç ↗</a>';
    } else {
      map.classList.add("empty");
      map.innerHTML = '<div><img src="assets/img/logo-400-v2.webp" alt="" loading="lazy"><p>Mekân zirvenin ardında.</p><small>Adres yakında burada olacak.</small></div>';
    }
  }

  /* ---------- Komiteler & süreç (ana sayfa) ---------- */
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (m) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[m]; }); }
  window.YYesc = esc;
  function committees() {
    var g = $("#committee-grid"); if (!g || !C.committees) return;
    var card = function (c, i, label) {
      return '<article class="card reveal' + (c.crisis ? " crisis" : "") + '" id="' + esc(c.id) + '" tabindex="-1"><div class="num">' + label + ' ' + String(i + 1).padStart(2, "0") + '</div>' +
        '<h3>' + esc(c.name) + '</h3>' +
        '<p>' + esc(c.desc) + '</p></article>';
    };
    var reg = C.committees.filter(function (c) { return !c.crisis; }), cri = C.committees.filter(function (c) { return c.crisis; });
    g.innerHTML = reg.map(function (c, i) { return card(c, i, "KOMİTE"); }).join("");
    if (cri.length) {
      var wrap = document.createElement("div");
      wrap.className = "crisis-block";
      wrap.innerHTML = '<div class="crisis-head reveal"><p class="eyebrow">Kriz komiteleri</p><h3>Zamana karşı karar ver</h3><p class="intro">Kriz komitelerinde gündem durmaz: her an yeni bir gelişme gelir, delegeler gizli direktiflerle hareket eder, moderatör ve arka oda ekibi hikâyeyi canlı yönetir.</p></div>' +
        '<div class="grid">' + cri.map(function (c, i) { return card(c, i, "KRİZ"); }).join("") + '</div>';
      g.parentNode.insertBefore(wrap, g.nextSibling);
    }
    $$("[data-committee-count]").forEach(function (el) { el.textContent = C.committees.length; });
    var focusHash = function () {
      var id = decodeURIComponent(location.hash.slice(1)), el = id && document.getElementById(id);
      if (!el || !el.classList.contains("card")) return;
      $$(".card.target").forEach(function (x) { x.classList.remove("target"); });
      el.classList.add("in", "target"); setTimeout(function () { el.scrollIntoView({ block: "center" }); el.focus({ preventScroll: true }); }, 60);
    };
    focusHash(); window.addEventListener("hashchange", focusHash);
  }
  /* Ana sayfa: rakamlar bandı (komite sayıları config'den) + kaydırınca görünen bölüm gezinmesi */
  function facts() {
    if (C.committees) {
      $$("[data-committee-reg]").forEach(function (el) { el.textContent = C.committees.filter(function (c) { return !c.crisis; }).length; });
      $$("[data-committee-cri]").forEach(function (el) { el.textContent = C.committees.filter(function (c) { return c.crisis; }).length; });
    }
  }
  function secNav() {
    var nav = $("#sec-nav"); if (!nav) return;
    var top = $(".top"), setH = function () { if (top) document.documentElement.style.setProperty("--header-h", top.offsetHeight + "px"); };
    setH(); window.addEventListener("resize", setH);
    var links = $$("a", nav), map = {};
    links.forEach(function (a) { var s = document.getElementById(a.getAttribute("href").slice(1)); if (s) map[s.id] = a; else a.remove(); });
    var hero = $(".hero");
    var onScroll = function () { nav.classList.toggle("on", hero ? hero.getBoundingClientRect().bottom < 80 : window.scrollY > 400); };
    window.addEventListener("scroll", onScroll, { passive: true }); onScroll();
    if (!("IntersectionObserver" in window)) return;
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        links.forEach(function (a) { a.classList.remove("on"); a.removeAttribute("aria-current"); });
        var a = map[e.target.id]; if (!a) return;
        a.classList.add("on"); a.setAttribute("aria-current", "true");
        var box = nav.querySelector(".sec-nav-in"); if (box) box.scrollTo({ left: a.offsetLeft - 20, behavior: "smooth" });
      });
    }, { rootMargin: "-45% 0px -50% 0px" });
    Object.keys(map).forEach(function (id) { io.observe(document.getElementById(id)); });
  }
  function timeline() {
    var t = $("#timeline"); if (!t || !C.timeline) return;
    t.innerHTML = C.timeline.map(function (s) { return '<li class="reveal"><small>' + esc(s.date) + '</small><b>' + esc(s.title) + '</b><p>' + esc(s.text) + '</p></li>'; }).join("");
  }
  function countdown() {
    var el = $("#countdown"); if (!el) return;
    if (!C.applicationsOpen) { el.textContent = "Başvurular şu an kapalı."; $$(".status-pill").forEach(function (p) { p.innerHTML = "<i style='animation:none;opacity:.4'></i> Başvurular kapalı"; }); return; }
    if (!C.deadline) { el.remove(); return; }
    var end = new Date(C.deadline).getTime();
    function tick() {
      var d = end - Date.now();
      if (d <= 0) { el.textContent = "Başvuru süresi doldu."; return; }
      var gun = Math.floor(d / 864e5), sa = Math.floor(d % 864e5 / 36e5), dk = Math.floor(d % 36e5 / 6e4);
      el.textContent = "Son başvuru: " + gun + " gün " + sa + " saat " + dk + " dakika";
      setTimeout(tick, 30000);
    }
    tick();
  }

  /* ---------- Görünürlük animasyonu ---------- */
  function reveal() {
    var els = $$(".reveal");
    if (!("IntersectionObserver" in window)) { els.forEach(function (e) { e.classList.add("in"); }); return; }
    var io = new IntersectionObserver(function (en) { en.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }); }, { rootMargin: "0px 0px -8% 0px" });
    els.forEach(function (e) { io.observe(e); });
  }

  /* ---------- Mobil sabit CTA ---------- */
  function mobileCta() {
    var m = $(".mobile-cta"); if (!m) return;
    document.body.classList.add("has-mobile-cta");
    var hero = $(".hero .cta-row"), foot = $(".foot");
    var vis = { hero: true, foot: false };
    function upd() { m.classList.toggle("hide", vis.hero || vis.foot); }
    if ("IntersectionObserver" in window) {
      if (hero) new IntersectionObserver(function (e) { vis.hero = e[0].isIntersecting; upd(); }).observe(hero); else vis.hero = false;
      if (foot) new IntersectionObserver(function (e) { vis.foot = e[0].isIntersecting; upd(); }).observe(foot);
    } else { vis.hero = false; }
    upd();
  }

  /* ---------- Çerez bildirimi + Analytics ---------- */
  function loadAnalytics() {
    var id = C.analytics && C.analytics.ga4; if (!id || window.__yyGA) return; window.__yyGA = 1;
    var s = document.createElement("script"); s.async = true; s.src = "https://www.googletagmanager.com/gtag/js?id=" + encodeURIComponent(id); document.head.appendChild(s);
    window.dataLayer = window.dataLayer || []; window.gtag = function () { dataLayer.push(arguments); };
    gtag("js", new Date()); gtag("config", id, { anonymize_ip: true });
  }
  window.YYtrack = function (name, params) { try { if (window.gtag) gtag("event", name, params || {}); } catch (e) {} };
  function cookies() {
    if (document.body.classList.contains("page-admin")) return;
    var choice = store.get("yy-cookie");
    if (choice === "all") { loadAnalytics(); return; }
    if (choice === "essential") return;
    var b = document.createElement("div");
    b.className = "cookie"; b.setAttribute("role", "dialog"); b.setAttribute("aria-label", "Çerez bildirimi");
    var base = document.documentElement.getAttribute("data-root") || "";
    b.innerHTML = '<p>Sitemiz çalışması için zorunlu yerel depolamayı (form taslağı) kullanır. İzin verirsen ziyaretleri anonim ölçmek için analitik çerezleri de etkinleştiririz. Ayrıntılar: <a href="' + base + 'gizlilik.html#cerezler">Çerez Politikası</a>.</p>' +
      '<div class="row"><button class="btn sm" data-c="all">Kabul et</button><button class="btn sm ghost" data-c="essential">Yalnızca zorunlu</button></div>';
    document.body.appendChild(b);
    $$("button", b).forEach(function (btn) {
      btn.addEventListener("click", function () { var v = btn.getAttribute("data-c"); store.set("yy-cookie", v); b.remove(); if (v === "all") loadAnalytics(); });
    });
  }
  window.YYresetCookies = function () { store.set("yy-cookie", ""); location.reload(); };

  /* ---------- Uygulama olarak yükleme (PWA) ---------- */
  var deferredPrompt = null;
  var ua = navigator.userAgent || "";
  var isIOS = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  var isInApp = /Instagram|FBAN|FBAV|FB_IAB|TikTok|musical_ly|Snapchat|Line\//i.test(ua);
  var standalone = (window.matchMedia && matchMedia("(display-mode: standalone)").matches) || navigator.standalone === true;
  if ("serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost")) {
    window.addEventListener("load", function () { navigator.serviceWorker.register("/sw.js").catch(function () {}); });
  }
  window.addEventListener("beforeinstallprompt", function (e) { e.preventDefault(); deferredPrompt = e; showInstallEntries(); maybeToast(); });
  window.addEventListener("appinstalled", function () { deferredPrompt = null; $$(".install-open").forEach(function (b) { b.hidden = true; }); var t = $(".install-bar"); if (t) t.remove(); document.body.classList.remove("has-install-bar"); YYtrack("app_installed"); });
  function canOffer() { return !standalone && (deferredPrompt || isIOS || isInApp); }
  function showInstallEntries() { if (!canOffer()) return; $$(".install-open").forEach(function (b) { b.hidden = false; }); }
  function installSheet() {
    var steps;
    if (isInApp) steps = ["Sağ üstteki <b>⋯</b> menüsüne dokun.", "<b>Tarayıcıda aç</b>ı seç (Safari ya da Chrome).", "Açılan sayfada bu butona tekrar dokun."];
    else if (isIOS) steps = ["Safari'de alttaki <b>Paylaş</b> simgesine dokun <span aria-hidden=\"true\">(□↑)</span>.", "Listeyi kaydırıp <b>Ana Ekrana Ekle</b>yi seç.", "Sağ üstten <b>Ekle</b>ye dokun."];
    else steps = ["Tarayıcı menüsünü aç (<b>⋮</b>).", "<b>Uygulamayı yükle</b> ya da <b>Ana ekrana ekle</b>yi seç."];
    var o = document.createElement("div");
    o.className = "sheet-wrap"; o.setAttribute("role", "dialog"); o.setAttribute("aria-modal", "true"); o.setAttribute("aria-labelledby", "sheet-t");
    o.innerHTML = '<div class="sheet"><img src="/assets/img/icon-192-v2.png" alt="" width="64" height="64"><h2 id="sheet-t">Ana ekrana ekle</h2><p class="muted">Siteyi uygulama gibi tek dokunuşla, tam ekran aç.</p><ol>' +
      steps.map(function (x) { return "<li>" + x + "</li>"; }).join("") + '</ol><button class="btn" type="button">Tamam</button></div>';
    document.body.appendChild(o);
    var close = function () { o.remove(); document.removeEventListener("keydown", onKey); };
    var onKey = function (e) { if (e.key === "Escape") close(); };
    o.addEventListener("click", function (e) { if (e.target === o) close(); });
    $(".btn", o).onclick = close; $(".btn", o).focus(); document.addEventListener("keydown", onKey);
  }
  function doInstall() {
    YYtrack("install_click");
    if (deferredPrompt) { deferredPrompt.prompt(); deferredPrompt.userChoice.finally(function () { deferredPrompt = null; }); var t = $(".install-toast"); if (t) t.remove(); return; }
    installSheet();
  }
  /* Sayfanın en altında hep duran "Uygulama olarak ekle" çubuğu (yüklüyse ve panelde gösterilmez) */
  function installBar() {
    return; // alttaki sabit "Uygulama olarak ekle" çubuğu kaldırıldı (menüde ve alt bilgide bağlantı var)
    if (standalone || $(".install-bar") || document.body.classList.contains("page-panel")) return;
    var t = document.createElement("div"); t.className = "install-bar"; t.setAttribute("role", "region"); t.setAttribute("aria-label", "Uygulama olarak ekle");
    t.innerHTML = '<img src="/assets/img/icon-192-v2.png" alt="" width="36" height="36"><div class="ib-t"><b>ZÜLÇAL\'27 uygulaması</b><span>Ana ekrana ekle, tek dokunuşla aç.</span></div><button class="btn sm install-open" type="button">Uygulama olarak ekle</button>';
    document.body.appendChild(t); document.body.classList.add("has-install-bar");
  }
  function maybeToast() {}
  document.addEventListener("click", function (e) { if (e.target.closest && e.target.closest(".install-open")) { e.preventDefault(); doInstall(); } });
  if (standalone) document.documentElement.classList.add("is-app");

  /* ---------- Canlı ayarlar: başvuru türleri, komite bölümü ---------- */
  function applySettings() {
    if (!window.YYsettings) return;
    YYsettings().then(function (st) {
      var apps = st.apps || {};
      $$("[data-app]").forEach(function (el) { el.hidden = apps[el.getAttribute("data-app")] === false || (el.getAttribute("data-app") === "delege" && !apps.delege); });
      $$("[data-app-link]").forEach(function (el) { el.hidden = !apps[el.getAttribute("data-app-link")]; });
      var showC = st.showCommittees !== false || !!apps.delege;
      $$('[data-show="committees"]').forEach(function (el) { el.hidden = !showC; });
      $$('a[href$="komiteler.html"]').forEach(function (a) { a.hidden = !showC; });
      var anyOpen = apps.moderator !== false || apps.akas !== false || !!apps.delege;
      anyOpen = anyOpen || apps.ekip !== false;
      $$(".status-pill").forEach(function (p) { p.innerHTML = anyOpen ? "<i></i> " + (apps.ekip !== false ? "Ekip başvuruları açık" : apps.delege ? "Delege başvuruları açık" : "Akademi başvuruları açık") : "<i style='animation:none;opacity:.4'></i> Başvurular şu an kapalı"; });
    });
  }
  /* ---------- Ekip başvuruları: departman kartları (Akademi = Moderatör + AKAS) ---------- */
  function deptGrid() {
    var g = $("#dept-grid"); if (!g) return;
    var aka = '<article class="dept dept-aka reveal"><p class="eyebrow">Moderatör · AKAS</p><h3>Akademi</h3><p>Komiteleri yöneten moderatörler ve onlarla çalışan akademik asistanlar (AKAS).</p>' +
      '<div class="dept-actions"><a class="btn sm" href="moderator.html" data-app="moderator" data-track="dept_moderator">Moderatör →</a><a class="btn sm ghost" href="akas.html" data-app="akas" data-track="dept_akas">AKAS →</a></div></article>';
    g.innerHTML = aka + (C.teamDepartments || []).map(function (d) {
      return '<a class="dept reveal" data-app="ekip" href="ekip-basvuru.html?departman=' + encodeURIComponent(d.id) + '" data-track="dept_' + esc(d.id) + '"><h3>' + esc(d.name) + '</h3><p>' + esc(d.desc) + '</p><span class="dept-go">Başvur <span aria-hidden="true">→</span></span></a>';
    }).join("");
  }
  /* ---------- "Ekip başvurularımız açıldı" duyurusu: sayfa açılınca gelir, ~5,5 sn kalır ---------- */
  function announce() {
    if (document.body.classList.contains("page-panel") || document.body.classList.contains("page-form")) return;
    try { if (sessionStorage.getItem("yy-ann-ekip")) return; } catch (e) {}
    setTimeout(function () {
      var root = document.documentElement.getAttribute("data-root") || "";
      var el = document.createElement("aside");
      el.className = "promo ann"; el.setAttribute("role", "status");
      el.innerHTML = '<span class="ann-mark" aria-hidden="true">✦</span><a class="promo-txt" href="' + root + 'ekip-basvuru.html" data-track="ann_ekip"><b>Ekip başvurularımız açıldı!</b><span>Departmanını seç, ekibimizde yerini al →</span></a><button type="button" class="promo-x" aria-label="Kapat">×</button>';
      document.body.appendChild(el);
      try { sessionStorage.setItem("yy-ann-ekip", "1"); } catch (e) {}
      requestAnimationFrame(function () { el.classList.add("on"); });
      var close = function () { el.classList.remove("on"); setTimeout(function () { el.remove(); }, 450); };
      var t = setTimeout(close, 5500);
      el.querySelector(".promo-x").onclick = function () { clearTimeout(t); close(); };
      el.querySelector(".promo-txt").addEventListener("click", function () { clearTimeout(t); close(); });
    }, 900);
  }
  /* ---------- "Çok yakında" (Oyun) ---------- */
  /* ---------- Ban: "Site erişiminiz engellendi" ---------- */
  // Bu cihazda banlı bir hesapla giriş yapıldıysa tüm sayfalar kapanır; ban kaldırılınca kendiliğinden açılır.
  window.YYban = {
    show: function (reason) {
      try { localStorage.setItem("yy-banned", reason || "1"); } catch (e) {}
      if ($(".ban-wall")) return;
      var w = document.createElement("div"); w.className = "ban-wall"; w.setAttribute("role", "alertdialog"); w.setAttribute("aria-modal", "true");
      w.innerHTML = '<div class="ban-box"><div class="ban-ico" aria-hidden="true">⛔</div><h1>Site erişiminiz engellendi</h1>' +
        '<p>Bu hesabın Zül Yükseliş Çalıştayı 2027 sitesine erişimi yönetim tarafından engellendi.</p>' +
        (reason && reason !== "1" ? '<p class="ban-why">Gerekçe: ' + esc(reason) + '</p>' : '') +
        '<p class="ban-mail">Bir hata olduğunu düşünüyorsan <a href="mailto:' + esc((C.contact || {}).email || "zulcal27@gmail.com") + '">' + esc((C.contact || {}).email || "zulcal27@gmail.com") + '</a> adresine yaz.</p><button type="button" class="btn ban-out">Hesaptan çık</button></div>';
      document.body.appendChild(w);
      w.querySelector(".ban-out").onclick = function () {
        var b = this; b.disabled = true; b.textContent = "Çıkış yapılıyor…";
        function done() { try { localStorage.removeItem("yy-banned"); } catch (e) {} location.reload(); }
        if (window.YYfb && window.YYfbReady) YYfb().then(function (F) { return F.au.signOut(F.auth); }).then(done, done); else done();
      }; document.documentElement.classList.add("is-banned");
    },
    clear: function () { try { localStorage.removeItem("yy-banned"); } catch (e) {} var w = $(".ban-wall"); if (w) w.remove(); document.documentElement.classList.remove("is-banned"); }
  };
  function banCheck() {
    var flag = null; try { flag = localStorage.getItem("yy-banned"); } catch (e) {}
    if (!flag || document.body.classList.contains("page-panel")) return;
    YYban.show(flag);
    if (!window.YYfb || !window.YYfbReady) return;
    YYfb().then(function (F) {
      F.au.onAuthStateChanged(F.auth, function (u) {
        if (!u) return; // çıkış yapılmışsa engel bu cihazda kalır
        F.fs.getDoc(F.fs.doc(F.db, "bans", u.uid)).then(function (s) { if (s.exists()) YYban.show((s.data() || {}).reason || "1"); else YYban.clear(); }).catch(function () {});
      });
    }).catch(function () {});
  }
  /* ---------- Ziyaret sayacı: kaç kişi, nereden (tahmini il/ilçe), hangi sayfa. IP saklanmaz, çerez yok. ---------- */
  function hit() {
    if (document.body.classList.contains("page-panel") || location.hostname === "localhost" || location.hostname === "127.0.0.1") return;
    var sid = "", isNew = false;
    try { sid = sessionStorage.getItem("yy-sid") || ""; if (!sid) { sid = Math.random().toString(36).slice(2, 12) + Date.now().toString(36); sessionStorage.setItem("yy-sid", sid); isNew = true; } } catch (e) {}
    try {
      fetch("/api/hit", { method: "POST", keepalive: true, headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ p: location.pathname + location.search, r: isNew ? document.referrer : location.origin, s: sid, n: isNew }) }).catch(function () {});
    } catch (e) {}
  }
  /* ---------- Yetkili bildirimi: rolü olan biri siteye girince panele kısa yol ---------- */
  function staffPrompt() {
    if (document.body.classList.contains("page-panel") || !window.YYfb || !window.YYfbReady) return;
    try { if (sessionStorage.getItem("yy-staff-x")) return; } catch (e) {}
    YYfb().then(function (F) {
      F.au.onAuthStateChanged(F.auth, function (u) {
        var old = document.querySelector(".staff-note"); if (old) old.remove();
        if (!u || !u.email) return;
        F.fs.getDoc(F.fs.doc(F.db, "roles", u.email.toLowerCase())).then(function (s) {
          if (!s.exists()) return;
          var r = s.data() || {}, NAMES = { GK: "Genel Koordinasyon", KAPTAN: "Departman Başkanı", YETKILI: "Ekip Üyesi", GUVENLIK: "Güvenlik", IKRAM: "İkram" };
          var el = document.createElement("aside");
          el.className = "staff-note"; el.setAttribute("role", "status");
          el.innerHTML = '<span class="sn-ico" aria-hidden="true"><svg viewBox="0 0 24 24"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg></span>' +
            '<a class="sn-txt" href="' + (document.documentElement.getAttribute("data-root") || "") + 'panel.html" data-track="staff_panel"><b>Yetkili paneline git</b><span>' +
            (NAMES[r.role] || "Yetkili") + (r.dept && r.role !== "GK" ? " · " + String(r.dept).replace(/[<>&"]/g, "") : "") + '</span></a>' +
            '<svg class="sn-chev" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg><button type="button" class="sn-x" aria-label="Kapat">×</button>';
          document.body.appendChild(el);
          var place = function () { var an = document.querySelector(".promo.on"); el.style.top = an ? Math.round(an.getBoundingClientRect().bottom + 10) + "px" : ""; };
          place(); var pt = setInterval(function () { if (!document.body.contains(el)) return clearInterval(pt); place(); }, 800);
          requestAnimationFrame(function () { el.classList.add("on"); });
          el.querySelector(".sn-x").onclick = function () { try { sessionStorage.setItem("yy-staff-x", "1"); } catch (e) {} el.classList.remove("on"); setTimeout(function () { el.remove(); }, 400); };
        }).catch(function () {});
      });
    }).catch(function () {});
  }
  /* ---------- BumperMedia tanıtım bildirimi: 7. sn gelir, 10 sn kalır ---------- */
  function promo() {
    if (document.body.classList.contains("page-panel")) return;
    try { if (sessionStorage.getItem("yy-promo")) return; } catch (e) {}
    setTimeout(function () {
      var el = document.createElement("aside");
      el.className = "promo"; el.setAttribute("role", "status");
      el.innerHTML = '<img src="' + (document.documentElement.getAttribute("data-root") || "") + 'assets/img/bumpermedia.png" alt="" width="44" height="44">' +
        '<a class="promo-txt" href="https://www.bumperapi.online/" target="_blank" rel="noopener" data-track="promo_bumper"><b>Etkinliğin için site mi lazım?</b><span>BumperMedia\'ya yaz · bumperapi.online ↗</span></a>' +
        '<button type="button" class="promo-x" aria-label="Kapat">×</button>';
      document.body.appendChild(el);
      try { sessionStorage.setItem("yy-promo", "1"); } catch (e) {}
      requestAnimationFrame(function () { el.classList.add("on"); });
      var close = function () { el.classList.remove("on"); setTimeout(function () { el.remove(); }, 450); };
      var t = setTimeout(close, 10000);
      el.querySelector(".promo-x").onclick = function () { clearTimeout(t); close(); };
    }, 7000);
  }
  function soon() {
    var old = $(".soon"); if (old) old.remove();
    var t = document.createElement("div"); t.className = "soon"; t.setAttribute("role", "status");
    t.innerHTML = '<span class="script" aria-hidden="true">oyun</span><div><b>Çok yakında</b><span>Zül Yükseliş oyunu hazırlanıyor. Takipte kal.</span></div>';
    document.body.appendChild(t); setTimeout(function () { t.remove(); }, 3200);
  }
  document.addEventListener("click", function (e) { if (e.target.closest && e.target.closest(".soon-open")) { e.preventDefault(); soon(); YYtrack("game_soon"); } });

  document.addEventListener("DOMContentLoaded", function () {
    showInstallEntries(); maybeToast(); applySettings();
    buildBackground(); header(); richContact(); contact(); committees(); facts(); secNav(); deptGrid(); timeline(); countdown(); reveal(); mobileCta(); cookies(); announce(); promo(); installBar(); banCheck(); staffPrompt(); hit();
    $$("[data-track]").forEach(function (a) { a.addEventListener("click", function () { YYtrack("cta_click", { cta: a.getAttribute("data-track") }); }); });
  });
})();
