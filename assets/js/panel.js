/* =========================================================================
   YETKİLİ PANELİ — Zül Yükseliş Çalıştayı 2027
   Roller: GK (Genel Koordinasyon) · KAPTAN (departman) · GUVENLIK · IKRAM
   Sekmeler role göre açılır. Tüm saha işlemleri çevrimdışıyken cihazda
   kuyruğa alınır ve bağlantı gelince Firestore tarafından senkronize edilir.
   ========================================================================= */
(function () {
  "use strict";
  var C = window.YY, A = C.auth || {};
  var esc = function (s) { return window.YYesc(s); };
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var ROLE_NAMES = C.roles || {};
  var DEPTS = C.departments || [];
  var SEVERITY = ["Düşük", "Orta", "Yüksek", "Acil"];
  var INC_STATUS = ["Açık", "İnceleniyor", "Çözüldü"];
  var QUICK = ["Kapı yoğun, destek lazım", "Durum normal", "Sağlık ekibi çağrılıyor", "Kayıp eşya bulundu", "Alan boşaltılıyor", "Tamam, anlaşıldı"];

  var root, DB, F = null, me = null, role = null, settings = null, demo = !window.YYfbReady;
  var D = { bans: [], users: [], participants: [], presence: {}, usage: {}, checks: {}, distStats: {}, entries: [], messages: [], incidents: [], prizes: [], team: [], roles: [], photos: [] };
  var byUid = {}, byCode = {}, unsub = [], tab = null, scanMode = { giris: true, ikram: true }, lastMsgSeen = 0;

  /* ---------------- Yardımcılar ---------------- */
  function now() { return Date.now(); }
  function hhmm(ms) { if (!ms) return "—"; var d = new Date(ms); return d.toLocaleTimeString("tr-TR", { hour: "2-digit", minute: "2-digit" }); }
  function dt(ms) { if (!ms) return "—"; var d = new Date(ms); return d.toLocaleDateString("tr-TR", { day: "numeric", month: "short" }) + " " + hhmm(ms); }
  function ago(ms) { if (!ms) return ""; var s = Math.round((now() - ms) / 1000); if (s < 60) return "az önce"; if (s < 3600) return Math.round(s / 60) + " dk önce"; if (s < 86400) return Math.round(s / 3600) + " sa önce"; return dt(ms); }
  function bd(s) { var m = String(s || "").match(/^(\d{2})-(\d{2})$/); return m ? m[2] + "." + m[1] : s; }
  function initials(n) { return String(n || "?").trim().split(/\s+/).slice(0, 2).map(function (w) { return w.charAt(0).toLocaleUpperCase("tr-TR"); }).join(""); }
  function lower(s) { return String(s || "").toLocaleLowerCase("tr-TR"); }
  function phoneDigits(p) { var d = String(p || "").replace(/\D/g, ""); if (d.indexOf("0") === 0) d = "9" + d; if (d.length === 10) d = "90" + d; return d; }
  function typeLabel(t) { return { moderator: "Moderatör", akas: "AKAS", delege: "Delege", ekip: "Ekip" }[t] || t; }
  function toast(msg, kind) {
    var t = document.createElement("div"); t.className = "p-toast " + (kind || ""); t.setAttribute("role", kind === "err" ? "alert" : "status"); t.textContent = msg;
    document.body.appendChild(t); setTimeout(function () { t.classList.add("out"); }, 2600); setTimeout(function () { t.remove(); }, 3100);
  }
  function fail(e) { console.warn(e); toast("İşlem kaydedilemedi" + (e && e.code ? " (" + e.code + ")" : "") + ". Yetkini ve bağlantını kontrol et.", "err"); }

  /* ---------------- Yetkiler ---------------- */
  function R() { return role || {}; }
  function isGK() { return R().role === "GK"; }
  function isKaptan() { return R().role === "KAPTAN"; }
  function isYetkili() { return R().role === "YETKILI"; }
  function can(p) { return isYetkili() && (R().perms || []).indexOf(p) > -1; }
  function isSup() { return !!me && ((A.superAdmins || []).map(lower).indexOf(lower(me.email)) > -1 || (demo && me.email === "onizleme@ornek.com")); }
  function isSecurity() { return isGK() || R().role === "GUVENLIK" || (isKaptan() && (R().dept === "Saha" || R().dept === "Güvenlik")) || can("giris") || can("telsiz"); }
  function isCatering() { return isGK() || R().role === "IKRAM" || (isKaptan() && R().dept === "İkram") || can("ikram"); }
  function isMedia() { return isGK() || (isKaptan() && R().dept === "Press") || can("foto"); }
  function canApps() { return isGK() || ((isKaptan() || can("basvuru")) && R().dept && R().dept !== "Genel Koordinasyon"); }
  function deptPerms(d) { return ((C.deptPerms || {})[d] || []).concat(["katilimci"]); }

  var TABS = [
    { id: "ozet", label: "Özet", ok: function () { return isGK() || isKaptan(); } },
    { id: "basvuru", label: "Başvurular", ok: canApps },
    { id: "kayitli", label: "Kayıtlılar", ok: isGK },
    { id: "katilimci", label: "Katılımcılar", ok: function () { return isGK() || isKaptan() || can("katilimci"); } },
    { id: "giris", label: "Giriş", ok: function () { return isSecurity() && (!isYetkili() || can("giris")); } },
    { id: "ikram", label: "Su & Yemek", ok: isCatering },
    { id: "telsiz", label: "Telsiz", ok: function () { return isSecurity() && (!isYetkili() || can("telsiz")); } },
    { id: "bildirim", label: "Saha Bildirimleri", ok: function () { return true; } },
    { id: "odul", label: "Çekiliş & Ödüller", ok: isGK },
    { id: "ekip", label: "Ekip & Takvim", ok: function () { return isGK() || isKaptan() || isYetkili(); } },
    { id: "foto", label: "Fotoğraflar", ok: isMedia },
    { id: "agac", label: "Noel Ağacı", ok: isSup },
    { id: "veri", label: "Ziyaretçiler", ok: isGK },
    { id: "mail", label: "Mail", ok: function () { return isGK() || ((isKaptan() || isYetkili()) && (R().dept === "Organizasyon" || R().dept === "Finans")); } },
    { id: "yetki", label: "Yetkiler", ok: function () { return isGK() || isKaptan(); } },
    { id: "ayar", label: "Ayarlar", ok: isGK },
    { id: "egitim", label: "Eğitim", ok: function () { return !!window.YYEgitim && YYEgitim.visible(egCtx()).length > 0; } }
  ];

  /* ---------------- Hesaplamalar ---------------- */
  function index() {
    byUid = {}; byCode = {};
    D.participants.forEach(function (p) { byUid[p.uid || p.id] = p; if (p.code) byCode[p.code] = p; });
  }
  function quota() { return (settings && settings.quota) || { su: 0, yemek: 0 }; }
  function used(uid) { var u = D.usage[uid] || {}; return { su: +u.su || 0, yemek: +u.yemek || 0 }; }
  function remaining(uid) { var q = quota(), u = used(uid); return { su: Math.max(0, q.su - u.su), yemek: Math.max(0, q.yemek - u.yemek) }; }
  function insideList() { return D.participants.filter(function (p) { var pr = D.presence[p.uid || p.id]; return pr && pr.inside; }); }
  function arrivedList() { return D.participants.filter(function (p) { var pr = D.presence[p.uid || p.id]; return pr && pr.firstIn; }); }
  function stockInfo() {
    var st = (settings && settings.stock) || {}, q = quota(), dist = D.distStats || {}, ins = insideList(), out = {};
    ["su", "yemek"].forEach(function (k) {
      var stock = +st[k] || 0, given = +dist[k] || 0, need = 0;
      ins.forEach(function (p) { need += Math.max(0, q[k] - used(p.uid || p.id)[k]); });
      out[k] = { stock: stock, given: given, left: stock ? Math.max(0, stock - given) : null, need: need, warn: stock ? (stock - given) < need : false, empty: stock ? stock - given <= 0 : false };
    });
    return out;
  }
  function findByQuery(q) {
    q = lower(q).trim(); if (!q) return [];
    var digits = q.replace(/\D/g, "");
    return D.participants.filter(function (p) {
      return lower(p.name).indexOf(q) > -1 || lower(p.email).indexOf(q) > -1 || (digits.length >= 4 && (String(p.code).indexOf(digits) > -1 || String(p.phone || "").replace(/\D/g, "").indexOf(digits) > -1));
    }).slice(0, 30);
  }
  function resolveCode(code) {
    if (byCode[code]) return Promise.resolve(byCode[code]);
    return DB.get("codes", code).then(function (c) { return c ? DB.get("participants", c.uid) : null; }).then(function (p) {
      if (p && !byUid[p.uid]) { D.participants.push(p); index(); }
      return p;
    }).catch(function () { return null; });
  }

  /* ---------------- Kabuk ---------------- */
  /* ---------- Modern kabuk: başlık + kart menü + alt gezinme ---------- */
  var ICO = {
    ozet: '<path d="M3 13h8V3H3zM13 21h8V11h-8zM3 21h8v-6H3zM13 3v6h8V3z"/>',
    basvuru: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M9 13h6M9 17h6"/>',
    kayitli: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8"/>',
    katilimci: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="11" r="2.5"/><path d="M14 9h4M14 13h4M6 17h6"/>',
    giris: '<path d="M3 7V5a2 2 0 0 1 2-2h2M17 3h2a2 2 0 0 1 2 2v2M21 17v2a2 2 0 0 1-2 2h-2M7 21H5a2 2 0 0 1-2-2v-2M7 12h10"/>',
    ikram: '<path d="M18 8h1a4 4 0 0 1 0 8h-1M2 8h16v9a4 4 0 0 1-4 4H6a4 4 0 0 1-4-4zM6 1v3M10 1v3M14 1v3"/>',
    telsiz: '<path d="M4.9 19.1a10 10 0 0 1 0-14.2M19.1 4.9a10 10 0 0 1 0 14.2M7.8 16.2a6 6 0 0 1 0-8.4M16.2 7.8a6 6 0 0 1 0 8.4"/><circle cx="12" cy="12" r="2"/>',
    bildirim: '<path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9M13.7 21a2 2 0 0 1-3.4 0"/>',
    odul: '<path d="M20 12v10H4V12M2 7h20v5H2zM12 22V7M12 7H7.5a2.5 2.5 0 0 1 0-5C11 2 12 7 12 7zM12 7h4.5a2.5 2.5 0 0 0 0-5C13 2 12 7 12 7z"/>',
    ekip: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
    foto: '<path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/>',
    agac: '<path d="M12 2 6 10h3l-4 6h5v6h4v-6h5l-4-6h3z"/>',
    mail: '<rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 6-10 7L2 6"/>',
    veri: '<path d="M3 3v18h18"/><path d="M7 15l4-4 3 3 5-6"/>',
    yetki: '<rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
    ayar: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
    egitim: '<path d="M2 4h7a3 3 0 0 1 3 3v14a2 2 0 0 0-2-2H2zM22 4h-7a3 3 0 0 0-3 3v14a2 2 0 0 1 2-2h8z"/>',
    menu: '<path d="M3 12h18M3 6h18M3 18h18"/>'
  };
  var TINT = { ozet: "blue", basvuru: "red", kayitli: "teal", katilimci: "green", giris: "amber", ikram: "orange", telsiz: "purple", bildirim: "pink", odul: "amber",
    ekip: "blue", foto: "pink", agac: "green", mail: "teal", veri: "purple", yetki: "red", ayar: "gray", egitim: "amber", menu: "gray" };
  var SUB = { ozet: "Genel durum ve sayılar", basvuru: "Gelen başvuruları değerlendir", kayitli: "Siteye kayıtlı hesaplar, ban", katilimci: "Kodlar, yoklama, materyal",
    giris: "Kod okut, içeridekiler", ikram: "Su ve yemek dağıtımı", telsiz: "Güvenlik ekibi mesajları", bildirim: "Sahadan olay ve talepler",
    odul: "Çekiliş ve ödül dağıtımı", ekip: "Görevler ve takvim", foto: "Etkinlik fotoğrafları", agac: "Ağaçlar ve gelen mesajlar",
    mail: "info@zulcal.online kutusu", veri: "Kaç kişi girdi, nereden, hangi ilden", yetki: "Rol ve departman yetkileri", ayar: "Başvuru açma/kapama, sıfırlama", egitim: "Site nasıl kullanılır · rehberler" };
  function ico(id, cls) { return '<span class="pv-ico t-' + (TINT[id] || "gray") + (cls ? " " + cls : "") + '"><svg viewBox="0 0 24 24" aria-hidden="true">' + (ICO[id] || ICO.menu) + '</svg></span>'; }
  var TABS_OK = [];
  function navIds() {
    var ids = TABS_OK.map(function (t) { return t.id; });
    var pref = ["ozet", "basvuru", "mail", "giris", "katilimci", "telsiz", "bildirim", "ikram", "foto", "ekip"];
    return pref.filter(function (i) { return ids.indexOf(i) > -1; }).slice(0, 4);
  }
  function labelOf(id) { if (id === "menu") return "Menü"; var t = TABS_OK.filter(function (x) { return x.id === id; })[0]; return t ? t.label : ""; }
  function shell() {
    TABS_OK = TABS.filter(function (t) { return t.ok(); });
    var nav = navIds().concat(["menu"]);
    root.innerHTML =
      '<header class="pv-head"><div class="pv-head-l"><button class="pv-back" id="pv-back" aria-label="Menüye dön" hidden><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 18l-6-6 6-6"/></svg></button><h1 id="pv-title">Panel</h1></div>' +
      '<div class="pv-head-r"><span class="p-net" id="p-net" role="status"></span>' +
      (TABS_OK.some(function (t) { return t.id === "bildirim"; }) ? '<button class="pv-round" id="pv-bell" aria-label="Saha bildirimleri"><svg viewBox="0 0 24 24" aria-hidden="true">' + ICO.bildirim + '</svg><span class="p-badge" data-badge="bildirim" hidden></span></button>' : '') +
      '<button class="pv-round" id="pv-menu" aria-label="Menü"><svg viewBox="0 0 24 24" aria-hidden="true">' + ICO.menu + '</svg></button></div></header>' +
      (demo ? '<div class="notice p-demo">Önizleme modu · örnek verilerle çalışıyor. Değişiklikler yalnızca bu tarayıcıda saklanır. <button class="a-link" id="p-reset">Örnek veriyi sıfırla</button></div>' : '') +
      '<div id="p-alerts"></div><section id="p-body" class="p-body" tabindex="-1"></section>' +
      '<nav class="pv-nav" aria-label="Hızlı geçiş">' + nav.map(function (id) {
        return '<button data-tab="' + id + '" aria-label="' + esc(labelOf(id)) + '"><svg viewBox="0 0 24 24" aria-hidden="true">' + ICO[id] + '</svg><small>' + esc(id === "menu" ? "Menü" : labelOf(id).split(" ")[0]) + '</small>' + (id !== "menu" ? '<span class="p-badge" data-badge="' + id + '" hidden></span>' : '') + '</button>';
      }).join("") + '</nav>';
    $("#pv-menu").onclick = function () { open("menu"); };
    $("#pv-back").onclick = function () { open("menu"); };
    var bell = $("#pv-bell"); if (bell) bell.onclick = function () { open("bildirim"); };
    var rs = $("#p-reset"); if (rs) rs.onclick = function () { DB.reset(); location.reload(); };
    $$(".pv-nav button").forEach(function (b) { b.onclick = function () { open(b.getAttribute("data-tab")); }; });
    YYpending.on(function (n, online) {
      var el = $("#p-net"); if (!el) return;
      el.className = "p-net " + (online ? (n ? "sync" : "on") : "off");
      el.textContent = online ? (n ? "Senkron · " + n : "") : "Çevrimdışı" + (n ? " · " + n : "");
    });
    var start = (location.hash || "").replace("#", "");
    if (start.indexOf("egitim/") === 0 && window.YYEgitim) { YYEgitim.select(start.split("/")[1]); start = "egitim"; }
    open(start === "menu" || TABS_OK.some(function (t) { return t.id === start; }) ? start : (navIds()[0] || "menu"));
  }
  function viewMenu(el) {
    var meRole = (ROLE_NAMES[R().role] || R().role) + (R().dept && R().role !== "GK" ? " · " + R().dept : "");
    el.innerHTML = '<div class="pv-profile"><img src="assets/img/logo-400-v2.webp" alt="" width="52" height="52"><div><b>' + esc(me.name || me.email) + '</b><small>' + esc(meRole) + '</small></div>' +
      '<button class="btn sm ghost" id="p-out">Çıkış</button></div>' +
      '<div class="pv-list">' + TABS_OK.map(function (t) {
        return '<button class="pv-row" data-go="' + t.id + '">' + ico(t.id) + '<span class="pv-txt"><b>' + esc(t.label) + '</b><small>' + esc(SUB[t.id] || "") + '</small></span>' +
          '<span class="p-badge" data-badge="' + t.id + '" hidden></span><svg class="pv-chev" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg></button>';
      }).join("") + '</div>' +
      '<p class="pv-foot"><a href="index.html">← Siteye dön</a> · zulcal.online</p>';
    $$(".pv-row", el).forEach(function (b) { b.onclick = function () { open(b.getAttribute("data-go")); }; });
    $("#p-out", el).onclick = function () { if (demo) { location.href = "index.html"; return; } F.au.signOut(F.auth).then(function () { location.reload(); }); };
    restoreBadges();
  }
  var badgeVals = {};
  function restoreBadges() { for (var k in badgeVals) badge(k, badgeVals[k]); }
  function open(id) {
    tab = id;
    $$(".pv-nav button").forEach(function (b) { var on = b.getAttribute("data-tab") === id; b.classList.toggle("on", on); b.setAttribute("aria-current", on ? "page" : "false"); });
    var t = $("#pv-title"); if (t) t.textContent = id === "menu" ? "Panel" : labelOf(id);
    var bk = $("#pv-back"); if (bk) bk.hidden = id === "menu" || navIds().indexOf(id) > -1;
    try { history.replaceState(null, "", "#" + id); } catch (e) {}
    if (id === "telsiz") { lastMsgSeen = now(); badge("telsiz", 0); }
    render();
    try { window.scrollTo(0, 0); } catch (e) {}
  }
  function render() {
    var body = $("#p-body"); if (!body) return;
    if (!(tab === "basvuru" && body.getAttribute("data-view") === "basvuru")) { body.setAttribute("data-view", tab); var fn = tab === "menu" ? viewMenu : VIEWS[tab]; if (fn) fn(body); }
    alerts();
  }
  function rerender(ids) {
    var ae = document.activeElement;
    var typing = ae && ae.matches && ae.matches("input:not([type=checkbox]),textarea,select") && ae.closest(".p-keep");
    if (ids.indexOf(tab) > -1 && !typing && tab !== "basvuru") render(); else alerts();
    if (pOpen && $(".p-detail")) detail();
  }
  function badge(id, n) { badgeVals[id] = n; $$('[data-badge="' + id + '"]').forEach(function (b) { b.hidden = !n; b.textContent = n; }); }
  function alerts() {
    var box = $("#p-alerts"); if (!box) return;
    var out = [], si = stockInfo();
    if (isCatering() || isGK()) ["su", "yemek"].forEach(function (k) {
      if (si[k].empty) out.push('<div class="p-alert crit"><b>' + (k === "su" ? "Su" : "Yemek") + ' stoğu bitti.</b> Dağıtım durdu.</div>');
      else if (si[k].warn) out.push('<div class="p-alert"><b>' + (k === "su" ? "Su" : "Yemek") + ' stoğu yetmeyebilir:</b> içerideki ' + insideList().length + ' kişinin kalan hakkı ' + si[k].need + ', stokta ' + si[k].left + ' kaldı.</div>');
    });
    var urgent = D.incidents.filter(function (x) { return x.status !== "Çözüldü" && (x.severity === "Acil" || x.severity === "Yüksek"); });
    if (urgent.length && (isGK() || isKaptan())) out.push('<div class="p-alert crit"><b>' + urgent.length + ' acil/yüksek saha bildirimi açık.</b> <button class="a-link" data-goto="bildirim">Görüntüle →</button></div>');
    box.innerHTML = out.join("");
    $$("[data-goto]", box).forEach(function (b) { b.onclick = function () { open(b.getAttribute("data-goto")); }; });
    badge("bildirim", D.incidents.filter(function (x) { return x.status === "Açık"; }).length);
  }

  /* ---------------- Veri abonelikleri ---------------- */
  function subscribe() {
    var staffAll = isGK() || isKaptan() || isSecurity() || isCatering() || can("katilimci");
    unsub.push(DB.subDoc("settings", "event", function (s) {
      settings = YYmerge(C.defaults || {}, s || {});
      if (!s && isGK() && !demo) DB.set("settings", "event", C.defaults || {}, true).catch(function () {});
      rerender(["ozet", "ikram", "ayar", "odul", "katilimci", "foto", "ekip"]);
    }));
    if (staffAll) {
      unsub.push(DB.sub("participants", {}, function (l) { D.participants = l; index(); rerender(["ozet", "katilimci", "giris", "ikram", "odul"]); }, fail));
      unsub.push(DB.sub("presence", {}, function (l) { D.presence = {}; l.forEach(function (x) { D.presence[x.id] = x; }); rerender(["ozet", "katilimci", "giris", "odul"]); }, fail));
      unsub.push(DB.sub("usage", {}, function (l) { D.usage = {}; l.forEach(function (x) { D.usage[x.id] = x; }); rerender(["ozet", "katilimci", "ikram"]); }, fail));
      unsub.push(DB.sub("checks", {}, function (l) { D.checks = {}; l.forEach(function (x) { D.checks[x.id] = x; }); rerender(["katilimci"]); }, fail));
      unsub.push(DB.subDoc("stats", "dist", function (s) { D.distStats = s || {}; rerender(["ozet", "ikram"]); }));
    }
    if (isSecurity()) {
      unsub.push(DB.sub("entries", { orderBy: ["at", "desc"], limit: 40 }, function (l) { D.entries = l; rerender(["giris"]); }, fail));
      unsub.push(DB.sub("messages", { orderBy: ["at", "desc"], limit: 120 }, function (l) {
        D.messages = l.reverse();
        var unread = D.messages.filter(function (m) { return m.at > lastMsgSeen && m.by !== me.email; }).length;
        if (tab === "telsiz") { lastMsgSeen = now(); renderMessages(); } else badge("telsiz", unread);
      }, fail));
    }
    var incOpt = isGK() ? {} : isKaptan() ? { where: [["dept", "==", R().dept]] } : { where: [["by", "==", me.email]] };
    unsub.push(DB.sub("incidents", incOpt, function (l) { D.incidents = l.sort(function (a, b) { return (b.at || 0) - (a.at || 0); }); rerender(["bildirim", "ozet"]); }, fail));
    if (isGK()) {
      unsub.push(DB.sub("prizes", {}, function (l) { D.prizes = l.sort(function (a, b) { return (b.at || 0) - (a.at || 0); }); rerender(["odul", "katilimci"]); }, fail));
    }
    if (isGK() || isKaptan()) unsub.push(DB.sub("roles", isGK() ? {} : { where: [["dept", "==", R().dept]] }, function (l) { D.roles = l; seedRoles(); rerender(["yetki"]); }, fail));
    if (isGK()) unsub.push(DB.sub("users", {}, function (l) { D.users = l; rerender(["kayitli"]); }, fail));
    if (isGK()) unsub.push(DB.sub("bans", {}, function (l) { D.bans = l; rerender(["kayitli"]); }, fail));
    if (isGK() || isKaptan() || isYetkili()) unsub.push(DB.sub("team", {}, function (l) { D.team = l; rerender(["ekip"]); }, fail));
    if (isSup()) subTrees();
    if (isMedia()) unsub.push(DB.sub("photos", { orderBy: ["at", "desc"], limit: 200 }, function (l) { D.photos = l; rerender(["foto"]); }, fail));
  }

  /* İlk yetkili listesi (config.js → seedRoles): yalnızca süper yetkili, eksik olanları bir kez ekler */
  var seeded = false;
  function seedRoles() {
    if (seeded || demo || !isSup() || !(C.seedRoles || []).length) return; seeded = true;
    var have = {}; D.roles.forEach(function (r) { have[lower(r.id)] = r; });
    var add = C.seedRoles.filter(function (r) { return !have[lower(r.email)]; });
    // Saha & Güvenlik ayrıldı: eski ortak departmandaki kayıtlı başkanları listedeki yeni departmana taşı
    var move = C.seedRoles.filter(function (r) { var h = have[lower(r.email)]; return h && h.dept === "Saha & Güvenlik" && r.dept !== h.dept; });
    move.forEach(function (r) { DB.set("roles", lower(r.email), { dept: r.dept, updatedAt: DB.now() }, true).catch(fail); });
    Promise.all(add.map(function (r) {
      return DB.set("roles", lower(r.email), { role: r.role, dept: r.dept, name: r.name, task: r.task || "", by: me.email, updatedAt: DB.now(), perms: [] }, false);
    })).then(function () { if (add.length) toast(add.length + " yetkili eklendi (ilk liste)."); }).catch(fail);
  }

  /* ======================= GÖRÜNÜMLER ======================= */
  var VIEWS = {};

  /* ---------- Eğitim (assets/js/egitim.js) ---------- */
  function egCtx() {
    return { gk: isGK(), kaptan: isKaptan(), yetkili: isYetkili(), dept: R().dept || "", open: function (id) { open(id); },
      can: function (id) { return TABS_OK.some(function (t) { return t.id === id; }); } };
  }
  VIEWS.egitim = function (el) { YYEgitim.render(el, egCtx()); };

  /* ---------- Özet ---------- */
  VIEWS.ozet = function (el) {
    var ins = insideList().length, arr = arrivedList().length, tot = D.participants.length, si = stockInfo();
    var openInc = D.incidents.filter(function (x) { return x.status !== "Çözüldü"; }).length;
    var byType = { moderator: 0, akas: 0, delege: 0 };
    D.participants.forEach(function (p) { (p.types || []).forEach(function (t) { byType[t] = (byType[t] || 0) + 1; }); });
    var rules = (settings && settings.rules) || [];
    el.innerHTML = '<div class="p-h"><h1>Genel durum</h1><p class="muted">Canlı · ' + new Date().toLocaleTimeString("tr-TR", { hour: "2-digit", minute: "2-digit" }) + '</p></div>' +
      '<div class="p-stats">' +
      stat("İçeride şimdi", ins, "/ " + tot + " kayıtlı", "red") + stat("Gelen (toplam)", arr, tot ? Math.round(arr / tot * 100) + "% katılım" : "") +
      stat("Kayıtlı katılımcı", tot, byType.delege + " delege · " + byType.moderator + " moderatör · " + byType.akas + " AKAS") +
      stat("Açık bildirim", openInc, D.incidents.filter(function (x) { return x.status !== "Çözüldü" && x.severity === "Acil"; }).length + " acil", openInc ? "red" : "") +
      stat("Su dağıtılan", si.su.given, si.su.stock ? si.su.left + " stokta" : "stok takibi kapalı", si.su.warn ? "red" : "") +
      stat("Yemek dağıtılan", si.yemek.given, si.yemek.stock ? si.yemek.left + " stokta" : "stok takibi kapalı", si.yemek.warn ? "red" : "") + '</div>' +
      (rules.length ? '<h2 class="p-sub">Gelen sayısına göre kurallar</h2><div class="p-rules">' + rules.map(function (r) {
        var pct = Math.min(100, Math.round(arr / r.at * 100)), hit = arr >= r.at;
        return '<div class="p-rule' + (hit ? " hit" : "") + '"><div><b>' + esc(r.text) + '</b><small>' + r.at + '. katılımcıda · ' + (hit ? "tetiklendi" : (r.at - arr) + " kişi kaldı") + '</small></div><div class="p-prog"><i style="width:' + pct + '%"></i></div></div>';
      }).join("") + '</div>' : '') +
      '<h2 class="p-sub">Son hareketler</h2><ul class="p-feed">' + feed().slice(0, 12).map(function (x) { return '<li><span class="p-dot ' + x.k + '"></span><span>' + x.html + '</span><time>' + esc(ago(x.at)) + '</time></li>'; }).join("") + '</ul>';
  };
  function stat(label, n, sub, cls) { return '<div class="p-stat ' + (cls || "") + '"><small>' + esc(label) + '</small><b>' + esc(n) + '</b><span>' + esc(sub || "") + '</span></div>'; }
  function feed() {
    var f = [];
    Object.keys(D.presence).forEach(function (uid) { var p = D.presence[uid], pp = byUid[uid]; if (p.lastIn) f.push({ at: p.lastIn, k: "in", html: "<b>" + esc(pp ? pp.name : uid) + "</b> alana girdi" }); });
    D.incidents.forEach(function (x) { f.push({ at: x.at, k: x.severity === "Acil" ? "crit" : "inc", html: "Bildirim: <b>" + esc(x.title) + "</b> · " + esc(x.location || "") }); });
    return f.sort(function (a, b) { return b.at - a.at; });
  }

  /* ---------- Başvurular ---------- */
  VIEWS.basvuru = function (el) {
    el.innerHTML = '<div class="p-keep" id="apps-root"></div>';
    YYApps.mount($("#apps-root", el), { F: demo ? null : F, dept: isGK() ? null : R().dept, isGK: isGK(), me: { email: me.email, name: (R() && R().name) || me.name || me.displayName || "" }, isSuper: (A.superAdmins || []).map(lower).indexOf(lower(me.email)) > -1 || (demo && me.email === "onizleme@ornek.com") });
  };

  /* ---------- Katılımcı kartı (ortak) ---------- */
  function pCard(p, opts) {
    opts = opts || {};
    var uid = p.uid || p.id, pr = D.presence[uid] || {}, rem = remaining(uid), q = quota();
    var types = (p.types || []).map(typeLabel).join(" · ");
    return '<div class="pc' + (opts.big ? " big" : "") + '">' +
      '<div class="pc-code">' + (YYCode.isValid(p.code) ? YYCode.svg(p.code, { size: opts.big ? 120 : 64 }) : "") + '</div>' +
      '<div class="pc-main"><b>' + esc(p.name) + '</b><small>' + esc(YYCode.format(p.code)) + (types ? " · " + esc(types) : "") + (p.committee ? " · " + esc(p.committee) : "") + '</small>' +
      '<div class="pc-tags"><span class="tag ' + (pr.inside ? "in" : pr.firstIn ? "out" : "") + '">' + (pr.inside ? "İçeride · " + hhmm(pr.lastIn) : pr.firstIn ? "Çıktı · " + hhmm(pr.lastOut) : "Henüz gelmedi") + '</span>' +
      (q.su ? '<span class="tag' + (rem.su ? "" : " zero") + '">Su ' + rem.su + '/' + q.su + '</span>' : '') +
      (q.yemek ? '<span class="tag' + (rem.yemek ? "" : " zero") + '">Yemek ' + rem.yemek + '/' + q.yemek + '</span>' : '') + '</div></div></div>';
  }

  /* ---------- Güvenlik: alan girişi ---------- */
  VIEWS.giris = function (el) {
    var ins = insideList().length, arr = arrivedList().length;
    var keepRes = $("#g-result", el) ? $("#g-result", el).innerHTML : "";
    el.innerHTML = '<div class="p-h"><h1>Alan girişi</h1><p class="muted">Zül kodu okut; mükerrer girişte kırmızı uyarı verilir.</p></div>' +
      '<div class="p-stats three">' + stat("İçeride", ins, "anlık", "red") + stat("Gelen", arr, "toplam") + stat("Kayıtlı", D.participants.length, "katılımcı") + '</div>' +
      '<div class="p-scanrow"><button class="btn big" id="g-scan">Kodu okut</button><label class="p-toggle"><input type="checkbox" id="g-cont"' + (scanMode.giris ? " checked" : "") + '> Okuttuktan sonra kamerayı tekrar aç</label></div>' +
      '<form class="p-search p-keep" id="g-search"><input id="g-q" placeholder="Kod, isim, e-posta ya da telefon" autocomplete="off" aria-label="Katılımcı ara"><button class="btn sm ghost">Ara</button></form><div id="g-found"></div>' +
      '<div id="g-result" aria-live="assertive">' + keepRes + '</div>' +
      '<h2 class="p-sub">Son geçişler</h2><ul class="p-feed">' + D.entries.slice(0, 20).map(function (e) {
        return '<li><span class="p-dot ' + (e.dup ? "crit" : e.dir === "out" ? "out" : "in") + '"></span><span><b>' + esc(e.name) + '</b> ' + (e.dup ? "· MÜKERRER deneme" : e.dir === "out" ? "çıkış" : "giriş") + ' <small class="muted">' + esc(YYCode.format(e.code)) + '</small></span><time>' + esc(hhmm(e.at)) + (e._pending ? " ⏳" : "") + '</time></li>';
      }).join("") + '</ul>';
    $("#g-cont", el).onchange = function (e) { scanMode.giris = e.target.checked; };
    $("#g-scan", el).onclick = function () { scanFor("giris"); };
    searchBox(el, "#g-search", "#g-q", "#g-found", function (p) { checkIn(p); });
  };
  function searchBox(el, formSel, inSel, outSel, pick) {
    $(formSel, el).onsubmit = function (e) {
      e.preventDefault(); var v = $(inSel, el).value.trim(), digits = v.replace(/\s/g, "");
      if (/^\d{8}$/.test(digits)) { resolveCode(digits).then(function (p) { if (p) { $(outSel, el).innerHTML = ""; pick(p); } else toast("Bu koda ait katılımcı bulunamadı.", "err"); }); return; }
      var res = findByQuery(v), box = $(outSel, el);
      box.innerHTML = res.length ? '<ul class="p-pick">' + res.map(function (p) { return '<li><button type="button" data-uid="' + esc(p.uid || p.id) + '">' + pCard(p) + '</button></li>'; }).join("") + '</ul>' : '<p class="muted">Sonuç yok.</p>';
      $$("[data-uid]", box).forEach(function (b) { b.onclick = function () { box.innerHTML = ""; pick(byUid[b.getAttribute("data-uid")]); }; });
    };
  }
  function scanFor(kind) {
    YYCode.scanner({
      title: kind === "giris" ? "Giriş için kodu okut" : "Su / yemek için kodu okut",
      onResult: function (r) {
        var go = function (p) { if (!p) { toast("Katılımcı bulunamadı.", "err"); return; } if (kind === "giris") checkIn(p); else showCatering(p); };
        if (r.code) resolveCode(r.code).then(go);
        else { var res = findByQuery(r.query); if (res.length === 1) go(res[0]); else { open(kind); var i = $(kind === "giris" ? "#g-q" : "#k-q"); if (i) { i.value = r.query; i.form.requestSubmit(); } } }
      }
    });
  }
  function checkIn(p) {
    var uid = p.uid || p.id, pr = D.presence[uid] || {}, box = $("#g-result");
    var base = { uid: uid, code: p.code, name: p.name, at: DB.now(), by: me.email };
    if (pr.inside) {
      DB.add("entries", Object.assign({}, base, { dir: "in", dup: true })).catch(fail);
      if (navigator.vibrate) navigator.vibrate([120, 60, 120]);
      if (box) box.innerHTML = '<div class="g-res dup"><b>MÜKERRER GİRİŞ</b><span>Bu kişi zaten içeride (giriş ' + esc(hhmm(pr.lastIn)) + '). Kartı başkası kullanıyor olabilir.</span>' + pCard(p, { big: true }) +
        '<div class="g-act"><button class="btn ghost" data-out="' + esc(uid) + '">Çıkış kaydet</button><button class="btn ghost" data-inc="' + esc(uid) + '">Bildirim aç</button></div></div>';
    } else {
      var pp = { inside: true, lastIn: DB.now(), entries: DB.inc(1), by: me.email }; if (!pr.firstIn) pp.firstIn = DB.now();
      DB.set("presence", uid, pp, true).catch(fail);
      DB.add("entries", Object.assign({}, base, { dir: "in", dup: false })).catch(fail);
      if (navigator.vibrate) navigator.vibrate(50);
      if (box) box.innerHTML = '<div class="g-res ok"><b>GİRİŞ ONAYLANDI</b><span>' + (pr.firstIn ? "Tekrar giriş" : "İlk giriş") + ' · ' + esc(hhmm(now())) + '</span>' + pCard(p, { big: true }) + '<div class="g-act"><button class="btn ghost" data-out="' + esc(uid) + '">Çıkış kaydet</button></div></div>';
    }
    if (box) {
      $$("[data-out]", box).forEach(function (b) { b.onclick = function () { checkOut(byUid[b.getAttribute("data-out")] || p); }; });
      $$("[data-inc]", box).forEach(function (b) { b.onclick = function () { open("bildirim"); var t = $("#i-title"); if (t) { t.value = "Mükerrer giriş denemesi: " + p.name + " (" + YYCode.format(p.code) + ")"; $("#i-sev").value = "Yüksek"; $("#i-dept").value = "Saha & Güvenlik"; } }; });
      box.scrollIntoView({ block: "nearest" });
    }
    if (scanMode.giris && tab === "giris") setTimeout(function () { if (!$(".scan-wrap")) scanFor("giris"); }, 1800);
  }
  function checkOut(p) {
    var uid = p.uid || p.id;
    DB.set("presence", uid, { inside: false, lastOut: DB.now(), by: me.email }, true).catch(fail);
    DB.add("entries", { uid: uid, code: p.code, name: p.name, at: DB.now(), by: me.email, dir: "out", dup: false }).catch(fail);
    var box = $("#g-result"); if (box) box.innerHTML = '<div class="g-res neutral"><b>ÇIKIŞ KAYDEDİLDİ</b><span>' + esc(p.name) + ' · ' + esc(hhmm(now())) + '</span></div>';
  }

  /* ---------- İkram: su / yemek ---------- */
  var kSel = null;
  VIEWS.ikram = function (el) {
    var si = stockInfo(), q = quota();
    el.innerHTML = '<div class="p-h"><h1>Su & yemek</h1><p class="muted">Kişi başı kota: su ' + q.su + ', yemek ' + q.yemek + '. Kota dolunca işlem engellenir.</p></div>' +
      '<div class="p-stats">' + stat("Su dağıtılan", si.su.given, si.su.stock ? si.su.left + " / " + si.su.stock + " stokta" : "stok takibi kapalı", si.su.warn ? "red" : "") +
      stat("Yemek dağıtılan", si.yemek.given, si.yemek.stock ? si.yemek.left + " / " + si.yemek.stock + " stokta" : "stok takibi kapalı", si.yemek.warn ? "red" : "") +
      stat("İçeride", insideList().length, "kalan hak: su " + si.su.need + " · yemek " + si.yemek.need) + '</div>' +
      '<div class="p-scanrow"><button class="btn big" id="k-scan">Kodu okut</button><label class="p-toggle"><input type="checkbox" id="k-cont"' + (scanMode.ikram ? " checked" : "") + '> Verdikten sonra kamerayı tekrar aç</label></div>' +
      '<form class="p-search p-keep" id="k-search"><input id="k-q" placeholder="Kod, isim ya da telefon" autocomplete="off" aria-label="Katılımcı ara"><button class="btn sm ghost">Ara</button></form><div id="k-found"></div>' +
      '<div id="k-card"></div>';
    $("#k-cont", el).onchange = function (e) { scanMode.ikram = e.target.checked; };
    $("#k-scan", el).onclick = function () { scanFor("ikram"); };
    searchBox(el, "#k-search", "#k-q", "#k-found", showCatering);
    if (kSel && byUid[kSel]) showCatering(byUid[kSel], true);
  };
  function showCatering(p, silent) {
    if (tab !== "ikram") open("ikram");
    kSel = p.uid || p.id;
    var box = $("#k-card"); if (!box) return;
    var uid = kSel, rem = remaining(uid), q = quota(), si = stockInfo(), pr = D.presence[uid] || {};
    function btn(k, label) {
      var dis = !rem[k] || si[k].empty, why = !rem[k] ? "Kota doldu" : si[k].empty ? "Stok bitti" : "";
      return '<button class="btn big k-give' + (dis ? " off" : "") + '" data-k="' + k + '"' + (dis ? ' disabled aria-disabled="true"' : '') + '>' + label + '<small>' + (why || ("kalan " + rem[k] + " / " + q[k])) + '</small></button>';
    }
    box.innerHTML = '<div class="k-box">' + (!pr.inside ? '<div class="p-alert">Bu katılımcının alan girişi kayıtlı değil.</div>' : '') + pCard(p, { big: true }) +
      '<div class="k-btns">' + (q.su ? btn("su", "Su ver") : "") + (q.yemek ? btn("yemek", "Yemek ver") : "") + '</div></div>';
    $$(".k-give", box).forEach(function (b) { b.onclick = function () { give(p, b.getAttribute("data-k")); }; });
    if (!silent) box.scrollIntoView({ block: "nearest" });
  }
  function give(p, k) {
    var uid = p.uid || p.id, rem = remaining(uid);
    if (!rem[k]) { toast("Kota doldu: işlem engellendi.", "err"); return; }
    if (stockInfo()[k].empty) { toast("Stok bitti.", "err"); return; }
    // increment(0) eksik alanı 0 olarak oluşturur, var olanı değiştirmez (çevrimdışı güvenli)
    var patch = { su: DB.inc(k === "su" ? 1 : 0), yemek: DB.inc(k === "yemek" ? 1 : 0), updatedAt: DB.now(), by: me.email };
    // yerel önizleme: anında güncelle (çevrimdışıyken de doğru görünsün)
    D.usage[uid] = Object.assign({}, D.usage[uid] || { su: 0, yemek: 0 }); D.usage[uid][k] = (+D.usage[uid][k] || 0) + 1;
    DB.set("usage", uid, patch, true).catch(function (e) { fail(e); });
    var st = {}; st[k] = DB.inc(1);
    DB.set("stats", "dist", st, true).catch(function () {});
    DB.add("dist", { uid: uid, code: p.code, name: p.name, kind: k, at: DB.now(), by: me.email }).catch(function () {});
    if (navigator.vibrate) navigator.vibrate(40);
    toast((k === "su" ? "Su" : "Yemek") + " verildi · kalan " + remaining(uid)[k]);
    showCatering(p, true);
    if (scanMode.ikram) setTimeout(function () { if (!$(".scan-wrap") && tab === "ikram") scanFor("ikram"); }, 1500);
  }

  /* ---------- Telsiz (güvenlik içi iletişim) ---------- */
  VIEWS.telsiz = function (el) {
    el.innerHTML = '<div class="p-h"><h1>Telsiz</h1><p class="muted">Güvenlik ekibinin kendi arasındaki anlık durum ve destek mesajları.</p></div>' +
      '<div class="t-quick">' + QUICK.map(function (q) { return '<button class="btn sm ghost" data-q="' + esc(q) + '">' + esc(q) + '</button>'; }).join("") + '</div>' +
      '<ol class="t-list" id="t-list" aria-live="polite"></ol>' +
      '<form class="t-form p-keep" id="t-form"><label class="p-toggle"><input type="checkbox" id="t-urgent"> Acil</label><input id="t-text" maxlength="500" placeholder="Mesaj yaz…" autocomplete="off" aria-label="Mesaj"><button class="btn">Gönder</button></form>';
    renderMessages();
    $$("[data-q]", el).forEach(function (b) { b.onclick = function () { send(b.getAttribute("data-q"), false); }; });
    $("#t-form", el).onsubmit = function (e) { e.preventDefault(); var t = $("#t-text").value.trim(); if (!t) return; send(t, $("#t-urgent").checked); $("#t-text").value = ""; $("#t-urgent").checked = false; };
  };
  function send(text, urgent) {
    DB.add("messages", { text: text, urgent: !!urgent, by: me.email, name: me.name || me.email, role: R().role, dept: R().dept || "", at: DB.now() }).catch(fail);
  }
  function renderMessages() {
    var l = $("#t-list"); if (!l) return;
    l.innerHTML = D.messages.map(function (m) {
      return '<li class="' + (m.by === me.email ? "mine " : "") + (m.urgent ? "urgent" : "") + '"><div><b>' + esc(m.name) + '</b> <small>' + esc(ROLE_NAMES[m.role] || m.role || "") + '</small></div><p>' + esc(m.text) + '</p><time>' + esc(hhmm(m.at)) + (m._pending ? " ⏳" : "") + '</time></li>';
    }).join("") || '<li class="muted">Henüz mesaj yok.</li>';
    l.scrollTop = l.scrollHeight;
  }

  /* ---------- Saha bildirimleri ---------- */
  var incFilter = "aktif";
  VIEWS.bildirim = function (el) {
    var canManage = isGK() || isKaptan();
    var list = D.incidents.filter(function (x) { return incFilter === "aktif" ? x.status !== "Çözüldü" : incFilter === "tumu" ? true : x.status === incFilter; });
    el.innerHTML = '<div class="p-h"><h1>Saha bildirimleri</h1><p class="muted">Sorun ya da şikâyet bildir; ilgili departman kaptanına ve Genel Koordinasyon\'a düşer.</p></div>' +
      '<details class="p-new p-keep"' + (D.incidents.length ? "" : " open") + '><summary>+ Yeni bildirim</summary><form id="i-form" class="p-form">' +
      '<label>Başlık<input id="i-title" required maxlength="120"></label>' +
      '<label>Konum<input id="i-loc" required maxlength="80" placeholder="Ör. Ana kapı, B blok 2. kat"></label>' +
      '<label>Önem<select id="i-sev">' + SEVERITY.map(function (s) { return '<option' + (s === "Orta" ? " selected" : "") + '>' + s + '</option>'; }).join("") + '</select></label>' +
      '<label>İlgili departman<select id="i-dept">' + DEPTS.map(function (d) { return '<option' + (d === (R().dept || "Genel Koordinasyon") ? " selected" : "") + '>' + esc(d) + '</option>'; }).join("") + '</select></label>' +
      '<label class="full">Açıklama<textarea id="i-desc" rows="3" maxlength="1500"></textarea></label><button class="btn">Bildirimi gönder</button></form></details>' +
      '<div class="a-filters">' + [["aktif", "Aktif"], ["Açık", "Açık"], ["İnceleniyor", "İnceleniyor"], ["Çözüldü", "Çözüldü"], ["tumu", "Tümü"]].map(function (f) { return '<button class="a-fchip' + (incFilter === f[0] ? " on" : "") + '" data-f="' + f[0] + '">' + f[1] + '</button>'; }).join("") + '</div>' +
      '<div class="i-list">' + (list.map(function (x) {
        return '<article class="i-card sev-' + SEVERITY.indexOf(x.severity) + '"><header><span class="i-sev">' + esc(x.severity) + '</span><b>' + esc(x.title) + '</b><span class="i-st st-' + INC_STATUS.indexOf(x.status) + '">' + esc(x.status) + '</span></header>' +
          '<p class="muted">📍 ' + esc(x.location) + ' · ' + esc(x.dept) + ' · ' + esc(x.byName || x.by) + ' · ' + esc(ago(x.at)) + '</p>' + (x.desc ? '<p>' + esc(x.desc) + '</p>' : '') +
          ((x.log || []).length ? '<ul class="i-log">' + x.log.map(function (l) { return '<li>' + esc(l.s) + ' · ' + esc(l.by) + ' · ' + esc(hhmm(l.at)) + '</li>'; }).join("") + '</ul>' : '') +
          (canManage ? '<div class="g-act">' + INC_STATUS.filter(function (s) { return s !== x.status; }).map(function (s) { return '<button class="btn sm ghost" data-st="' + esc(s) + '" data-id="' + esc(x.id) + '">' + esc(s) + ' yap</button>'; }).join("") + '</div>' : '') + '</article>';
      }).join("") || '<p class="muted">Bu filtrede bildirim yok.</p>') + '</div>';
    $$(".a-fchip", el).forEach(function (b) { b.onclick = function () { incFilter = b.getAttribute("data-f"); render(); }; });
    $("#i-form", el).onsubmit = function (e) {
      e.preventDefault();
      var d = { title: $("#i-title").value.trim(), location: $("#i-loc").value.trim(), severity: $("#i-sev").value, dept: $("#i-dept").value, desc: $("#i-desc").value.trim(),
        status: "Açık", by: me.email, byName: me.name || me.email, role: R().role, at: DB.now(), log: [] };
      if (!d.title || !d.location) { toast("Başlık ve konum gerekli.", "err"); return; }
      DB.add("incidents", d).then(function () { toast("Bildirim gönderildi."); e.target.reset(); }).catch(fail);
    };
    $$("[data-st]", el).forEach(function (b) {
      b.onclick = function () {
        var x = D.incidents.filter(function (i) { return i.id === b.getAttribute("data-id"); })[0], s = b.getAttribute("data-st");
        DB.update("incidents", x.id, { status: s, log: (x.log || []).concat([{ s: s, by: me.name || me.email, at: now() }]), updatedAt: DB.now(), updatedBy: me.email }).catch(fail);
      };
    });
  };

  /* ---------- Katılımcılar ---------- */
  var pf = { q: "", type: "", where: "" }, pOpen = null;
  /* ---------- Noel Ağacı (yalnızca süper yetkili): açılan ağaçlar + gelen tüm mesajlar ---------- */
  var tf = { mode: "agac", q: "", open: null }, TD = { trees: [], notes: [] }, imgCache = {};
  function tms(v) { return !v ? 0 : typeof v === "number" ? v : v.toMillis ? v.toMillis() : v.seconds ? v.seconds * 1000 : 0; }
  function subTrees() {
    if (demo) {
      var d = {}; try { d = JSON.parse(localStorage.getItem("yy-tree-demo") || "{}"); } catch (e) {}
      TD.trees = Object.keys(d.trees || {}).map(function (k) { return Object.assign({ id: k }, d.trees[k]); });
      TD.notes = []; Object.keys(d.notes || {}).forEach(function (t) { Object.keys(d.notes[t]).forEach(function (o) { var n = d.notes[t][o]; if (typeof n.img === "string") imgCache[t + "/" + o] = n.img; TD.notes.push(Object.assign({ id: o, tree: t }, n, { img: !!n.img })); }); });
      rerender(["agac"]); return;
    }
    var fs = F.fs;
    unsub.push(fs.onSnapshot(fs.collection(F.db, "trees"), function (qs) { TD.trees = []; qs.forEach(function (x) { TD.trees.push(Object.assign({ id: x.id }, x.data())); }); rerender(["agac"]); }, fail));
    unsub.push(fs.onSnapshot(fs.collectionGroup(F.db, "notes"), function (qs) {
      TD.notes = []; qs.forEach(function (x) { var p = x.ref.parent.parent; if (p && x.ref.parent.parent.parent.id === "trees") TD.notes.push(Object.assign({ id: x.id, tree: p.id }, x.data())); });
      rerender(["agac"]);
    }, fail));
  }
  function noteImg(tid, oid) {
    var k = tid + "/" + oid; if (imgCache[k]) return Promise.resolve(imgCache[k]);
    if (demo) return Promise.resolve(null);
    return F.fs.getDoc(F.fs.doc(F.db, "trees", tid, "noteImgs", oid)).then(function (d) { return (imgCache[k] = d.exists() ? d.data().img : null); });
  }
  /* ---------- Ziyaretçiler: /api/hit kayıtları (tahmini konum, kaynak, sayfa) ---------- */
  var VS = { range: "7", rows: null, busy: false, err: "", at: 0 };
  function demoVisits() {
    var ils = [["İstanbul", ["Kadıköy", "Beşiktaş", "Üsküdar", "Esenyurt", "İstanbul"]], ["Ankara", ["Çankaya", "Keçiören", "Ankara"]], ["İzmir", ["Karşıyaka", "Bornova"]], ["Bursa", ["Nilüfer", "Osmangazi"]], ["Antalya", ["Muratpaşa"]], ["Kocaeli", ["İzmit"]]];
    var srcs = ["instagram", "instagram", "instagram", "doğrudan", "whatsapp", "google", "site içi"], pages = ["/", "/", "/ekip-basvuru.html", "/komiteler.html", "/agac.html"], devs = ["Mobil · iOS", "Mobil · Android", "Mobil · Android", "Masaüstü · Windows", "Masaüstü · Mac"];
    var out = [], t = Date.now();
    for (var i = 0; i < 420; i++) { var a = ils[(i * 7) % 11 < 6 ? 0 : (i % ils.length)], at = t - Math.floor(Math.pow(i / 420, 1.6) * 30 * 864e5) - (i * 7919 % 3600e3);
      out.push({ at: at, il: a[0], city: a[1][i % a[1].length], src: srcs[i % srcs.length], path: pages[(i * 3) % pages.length], dev: devs[(i * 5) % devs.length], sid: "s" + Math.floor(i / 2.3), first: i % 2 === 0, country: "TR" }); }
    return out;
  }
  function visitsLoad() {
    VS.busy = true; VS.err = ""; if (tab === "veri") render();
    var since = Date.now() - parseInt(VS.range, 10) * 864e5;
    if (VS.range === "1") { var d0 = new Date(); d0.setHours(0, 0, 0, 0); since = d0.getTime(); }
    var done = function (rows) { VS.rows = rows; VS.at = Date.now(); VS.busy = false; if (tab === "veri") render(); };
    if (demo) { done(demoVisits().filter(function (r) { return r.at >= since; })); return; }
    var fs = F.fs;
    fs.getDocs(fs.query(fs.collection(F.db, "visits"), fs.where("at", ">=", fs.Timestamp.fromMillis(since)), fs.orderBy("at", "desc"), fs.limit(20000)))
      .then(function (qs) { var rows = []; qs.forEach(function (x) { var d = x.data(); d.at = d.at && d.at.toMillis ? d.at.toMillis() : 0; delete d.k; rows.push(d); }); done(rows); },
        function (e) { VS.busy = false; VS.err = "Veriler alınamadı (" + ((e && e.code) || "hata") + ")."; if (tab === "veri") render(); });
  }
  function topList(rows, key, n, label) {
    var m = {}; rows.forEach(function (r) { var k = typeof key === "function" ? key(r) : r[key]; if (!k) k = "Bilinmiyor"; m[k] = (m[k] || 0) + 1; });
    var arr = Object.keys(m).map(function (k) { return [k, m[k]]; }).sort(function (a, b) { return b[1] - a[1]; }).slice(0, n || 8);
    var max = arr.length ? arr[0][1] : 1, tot = rows.length || 1;
    return '<section class="vz-box"><h3>' + esc(label) + '</h3>' + (arr.length ? '<ol class="vz-bars">' + arr.map(function (x) {
      return '<li><span class="vz-l">' + esc(x[0]) + '</span><span class="vz-n">' + x[1] + ' <small>%' + Math.round(x[1] * 100 / tot) + '</small></span><i style="width:' + Math.max(3, Math.round(x[1] * 100 / max)) + '%"></i></li>';
    }).join("") + '</ol>' : '<p class="muted">Veri yok.</p>') + '</section>';
  }
  VIEWS.veri = function (el) {
    if (!VS.rows && !VS.busy && !VS.err) setTimeout(visitsLoad, 0);
    var R = [["1", "Bugün"], ["7", "7 gün"], ["30", "30 gün"]];
    var head = '<div class="mx-top p-keep"><div class="mx-tabs">' + R.map(function (r) { return '<button data-r="' + r[0] + '" class="' + (VS.range === r[0] ? "on" : "") + '">' + r[1] + '</button>'; }).join("") + '</div>' +
      '<button class="btn sm ghost" id="vz-ref">Yenile</button></div>';
    var rows = VS.rows || [], body;
    if (VS.err) body = '<p class="mx-err">' + esc(VS.err) + '</p>';
    else if (!VS.rows) body = '<p class="muted">Yükleniyor…</p>';
    else {
      var sids = {}, firsts = 0, mob = 0, insta = 0;
      rows.forEach(function (r) { if (r.sid) sids[r.sid] = 1; if (r.first) firsts++; if (/^Mobil|Tablet/.test(r.dev)) mob++; if (r.src === "instagram") insta++; });
      var uniq = Object.keys(sids).length || firsts;
      // zaman grafiği: bugün → saat saat, diğerleri → gün gün
      var buckets = [], lab = [];
      if (VS.range === "1") { for (var h = 0; h < 24; h++) { buckets.push(0); lab.push(h); } rows.forEach(function (r) { buckets[new Date(r.at).getHours()]++; }); }
      else { var n = parseInt(VS.range, 10), d0 = new Date(); d0.setHours(0, 0, 0, 0);
        for (var i = n - 1; i >= 0; i--) { buckets.push(0); var dd = new Date(d0.getTime() - i * 864e5); lab.push(dd.getDate() + "." + (dd.getMonth() + 1)); }
        rows.forEach(function (r) { var k = Math.floor((d0.getTime() + 864e5 - r.at) / 864e5); var idx = n - 1 - k; if (idx >= 0 && idx < n) buckets[idx]++; }); }
      var bmax = Math.max.apply(null, buckets.concat([1]));
      var chart = '<section class="vz-box vz-chart"><h3>' + (VS.range === "1" ? "Saat saat" : "Gün gün") + ' görüntüleme</h3><div class="vz-cols">' + buckets.map(function (v, i) {
        return '<div class="vz-col" title="' + lab[i] + ': ' + v + '"><i style="height:' + Math.round(v * 100 / bmax) + '%"></i><small>' + (buckets.length > 14 && i % 3 ? "" : lab[i]) + '</small></div>';
      }).join("") + '</div></section>';
      var last = rows.slice(0, 40).map(function (r) {
        return '<tr><td>' + esc(new Date(r.at).toLocaleString("tr-TR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" })) + '</td><td>' + esc([r.city, r.il].filter(function (x, i, a) { return x && a.indexOf(x) === i; }).join(", ") || r.country || "—") +
          '</td><td>' + esc(r.src || "") + '</td><td>' + esc(r.path || "") + '</td><td>' + esc(r.dev || "") + '</td></tr>';
      }).join("");
      body = '<div class="p-stats">' + stat("Görüntüleme", rows.length, "sayfa açılışı") + stat("Ziyaretçi", uniq, "farklı oturum", "red") + stat("Instagram'dan", insta, "%" + Math.round(insta * 100 / (rows.length || 1))) + stat("Mobil", "%" + Math.round(mob * 100 / (rows.length || 1)), "telefon/tablet") + '</div>' +
        chart + '<div class="vz-grid">' +
        topList(rows, "il", 10, "İller") +
        topList(rows, function (r) { return r.city && r.il && r.city !== r.il ? r.city + " · " + r.il : (r.city || r.il); }, 10, "İlçe / şehir") +
        topList(rows.filter(function (r) { return r.first; }).length ? rows.filter(function (r) { return r.first; }) : rows, "src", 8, "Nereden geldiler") +
        topList(rows, "path", 8, "En çok açılan sayfalar") +
        topList(rows, "dev", 6, "Cihaz") +
        topList(rows, "country", 6, "Ülke") + '</div>' +
        '<section class="vz-box"><h3>Son ziyaretler</h3><div class="vz-table"><table><thead><tr><th>Zaman</th><th>Konum</th><th>Kaynak</th><th>Sayfa</th><th>Cihaz</th></tr></thead><tbody>' + last + '</tbody></table></div></section>' +
        '<p class="muted vz-note">Konum, IP adresinden çıkarılan <b>tahminidir</b>: mobil internette operatörün merkezi (çoğu zaman İstanbul/Ankara) görünebilir, ilçe her zaman gelmez. IP adresi saklanmaz, çerez kullanılmaz. Yetkili paneli sayılmaz.</p>';
    }
    el.innerHTML = head + body;
    $$(".mx-tabs button", el).forEach(function (b) { b.onclick = function () { VS.range = b.getAttribute("data-r"); VS.rows = null; visitsLoad(); }; });
    $("#vz-ref", el).onclick = function () { VS.rows = null; visitsLoad(); };
  };

  /* ---------- Mail kutusu (info@zulcal.online, /api/mail üzerinden; şifre sunucuda) ---------- */
  var MS = { box: "inbox", page: 0, list: null, open: null, compose: null, busy: false, err: "" };
  function mailApi(body) {
    if (demo) return Promise.reject({ code: "DEMO" });
    return F.auth.currentUser.getIdToken().then(function (t) {
      return fetch(((window.YY && YY.apiBase) || "") + "/api/mail", { method: "POST", headers: { "Content-Type": "application/json", Authorization: "Bearer " + t }, body: JSON.stringify(body) });
    }).then(function (r) { return r.json().catch(function () { return {}; }).then(function (d) { if (!r.ok) throw d; return d; }); });
  }
  var MAIL_ERR = { SUPER_ONLY: "Toplu maili yalnızca süper yetkili gönderebilir.", NOT_CONFIGURED: "Mail kutusu henüz bağlanmadı (Vercel'e MAIL_USER ve MAIL_PASS eklenmeli).", MAIL_LOGIN_FAILED: "Mail sunucusuna giriş yapılamadı; şifreyi kontrol et.",
    FORBIDDEN: "Bu kutuya erişim yetkin yok.", DEMO: "Önizlemede mail kutusu çalışmaz.", BAD_TO: "Alıcı adresi geçersiz.", BAD_TEXT: "Mesaj boş olamaz." };
  function mailErr(e) { var c = (e && e.code) || "bağlantı"; return MAIL_ERR[c] || ("Hata: " + c); }
  function mailLoad() {
    MS.busy = true; MS.err = ""; if (tab === "mail") render();
    mailApi({ action: "list", box: MS.box, page: MS.page }).then(function (d) { MS.list = d; }, function (e) { MS.err = mailErr(e); })
      .then(function () { MS.busy = false; if (tab === "mail") render(); });
  }
  function mailOpen(uid) {
    MS.open = { uid: uid, loading: true }; render();
    mailApi({ action: "read", box: MS.box, uid: uid }).then(function (m) {
      MS.open = m; if (MS.list) MS.list.items.forEach(function (x) { if (x.uid === uid) x.seen = true; });
    }, function (e) { MS.open = { uid: uid, error: mailErr(e) }; }).then(function () { if (tab === "mail") render(); });
  }
  /* Hazır mail şablonları (Yeni mail ekranında seçilir) */
  var MAIL_TPL = [{
    id: "kurum", name: "Kurum / okul iş birliği ve görüşme talebi", attach: [], style: "resmi",
    subject: "Zül Yükseliş Çalıştayı · İş Birliği ve Görüşme Talebi",
    text: "Sayın Yetkili,\n\n" +
      "Bizler, geleneksel çalıştay anlayışını postmodern bir yaklaşımla yeniden yorumlayan Zül Yükseliş Çalıştayı Organizasyon Ekibi olarak sizlere ulaşmaktayız.\n\n" +
      "Amacımız; öğrenmeyi yalnızca akademik tartışmalarla sınırlamayan, eğlenceyi, sosyal etkileşimi, özgür düşünceyi ve bireysel deneyimi bir araya getiren yeni nesil bir çalıştay kültürü oluşturmak.\n\n" +
      "Uygun görmeniz hâlinde çalıştayımızı daha kapsamlı tanıtabileceğimiz ve olası iş birliği alanlarını konuşabileceğimiz bir görüşme talep ediyoruz.\n\n" +
      "İlginiz ve zamanınız için teşekkür ederiz.\n\nSaygılarımızla,\n\nZül Yükseliş Çalıştayı Organizasyon Ekibi\nInstagram: @zulcal27"
  }, {
    id: "sonuc", name: "Ekip başvurusu sonucu (kabul)", attach: [], style: "normal", cta: { label: "Dijital kimliğimi aç →", path: "/kimlik.html" },
    subject: "Zül Yükseliş Çalıştayı · Ekibimize hoş geldin!",
    text: "Merhaba,\n\nEkip başvurunu değerlendirdik ve seni Zül Yükseliş Çalıştayı ekibinde görmekten mutluluk duyacağımızı bildirmek isteriz.\n\n" +
      "Görev dağılımı ve ilk toplantı bilgileri kısa süre içinde departman başkanın tarafından iletilecek.\n\nSevgiler,\nZül Yükseliş Çalıştayı Düzenleme Kurulu"
  }, {
    id: "sponsor", name: "Sponsorluk / destek talebi (Finans)", attach: [], style: "resmi",
    subject: "Zül Yükseliş Çalıştayı · Sponsorluk ve Destek Talebi",
    text: "Sayın Yetkili,\n\n" +
      "Bizler, geleneksel çalıştay anlayışını postmodern bir yaklaşımla yeniden yorumlayan Zül Yükseliş Çalıştayı Finans Ekibi olarak sizlere ulaşmaktayız.\n\n" +
      "Gençlerin eğlenerek öğrendiği, sosyal bağlar kurduğu ve özgürce düşündüğü yeni nesil bir çalıştay düzenliyoruz. Bu yolda [Kurum adı] ile birlikte olmayı çok isteriz.\n\n" +
      "Talep ettiğimiz destek: [destek türü — ör. ikram, basılı materyal, ödül].\n" +
      "Karşılığında sunabileceklerimiz: [görünürlük karşılığı — ör. sitede ve afişlerde logo, sosyal medya paylaşımı, etkinlik alanında stant].\n\n" +
      "Uygun görmeniz hâlinde ayrıntıları konuşabileceğimiz kısa bir görüşme rica ederiz.\n\n" +
      "İlginiz için teşekkür ederiz.\n\nSaygılarımızla,\n\nZül Yükseliş Çalıştayı Finans Ekibi\nInstagram: @zulcal27"
  }];
  var ATTACH_NAME = {};
  function mailDate(iso) { var d = new Date(iso); return isNaN(d) ? "" : dt(d.getTime()); }
  VIEWS.mail = function (el) {
    if (C.mailApi === false) {   // sunucu fonksiyonu yok (GitHub Pages): webmail'e yönlendir
      el.innerHTML = '<div class="eg"><h1>Mail</h1><p class="eg-intro">Site şu an GitHub Pages üzerinde çalıştığı için panel içi mail kutusu kapalı. Kurumsal kutuyu webmail üzerinden kullan:</p>' +
        '<p><b>Adres:</b> info@zulcal.online</p><p style="margin:14px 0"><a class="btn" href="https://mail.hostinger.com" target="_blank" rel="noopener">Webmail\'i aç →</a></p>' +
        '<p class="muted">Şifreyi GK\'dan al. Resmi yazışmalarda imzaya “Zül Yükseliş Çalıştayı · www.zulcal.online” eklemeyi unutma.</p></div>';
      return;
    }
    if (!MS.list && !MS.busy && !MS.err) { setTimeout(mailLoad, 0); }
    var head = '<div class="mx-top p-keep"><div class="mx-tabs"><button class="' + (MS.box === "inbox" ? "on" : "") + '" data-box="inbox">Gelen</button><button class="' + (MS.box === "sent" ? "on" : "") + '" data-box="sent">Gönderilen</button></div>' +
      '<div class="mx-acts"><button class="btn sm ghost" id="mx-ref">Yenile</button><button class="btn sm" id="mx-new">Yeni mail</button></div></div>' +
      '<p class="muted mx-who">info@zulcal.online · GK, Organizasyon ve Finans ekipleri görür.</p>';
    var body = "";
    if (MS.compose) {
      var c = MS.compose;
      body = '<form class="mx-comp p-keep" id="mx-form">' +
        (!c.inReplyTo ? '<label>Şablon<select id="mx-tpl"><option value="">Boş mail</option>' + MAIL_TPL.map(function (t) { return '<option value="' + t.id + '"' + (c.tpl === t.id ? " selected" : "") + '>' + esc(t.name) + '</option>'; }).join("") + '</select></label>' : '') +
        (isSup() && !c.inReplyTo ? '<div class="mx-mode" role="radiogroup" aria-label="Alıcı"><button type="button" data-m="one" class="' + (c.bulk ? "" : "on") + '">Tek kişi</button><button type="button" data-m="all" class="' + (c.bulk ? "on" : "") + '">Tüm kayıtlılar' + (c.count != null ? " (" + c.count + ")" : "") + '</button></div>' : '') +
        (c.bulk ? '<p class="mx-bulk">📣 Siteye kayıtlı <b>' + (c.count != null ? c.count + " kişiye" : "herkese") + '</b> gidecek (banlılar hariç). Herkes gizli alıcı (BCC) olur, kimse diğerlerinin adresini görmez.</p>'
          : '<label>Kime<input id="mx-to" type="text" value="' + esc(c.to || "") + '" placeholder="ornek@mail.com" required></label>') +
        '<div class="mx-style" role="radiogroup" aria-label="Mail görünümü"><span>Görünüm</span>' +
          '<button type="button" data-st="resmi" class="' + (c.style !== "normal" ? "on" : "") + '"><b>Resmi</b><small>Kurum, okul, sponsor · antetli, sade</small></button>' +
          '<button type="button" data-st="normal" class="' + (c.style === "normal" ? "on" : "") + '"><b>Normal</b><small>Katılımcı, ekip, duyuru · renkli</small></button></div>' +
        '<label>Konu<input id="mx-sub" type="text" value="' + esc(c.subject || "") + '"></label>' +
        '<label>Mesaj<textarea id="mx-txt" rows="12" required>' + esc(c.text || "") + '</textarea></label>' +
        ((c.attach || []).length ? '<div class="mx-atts">' + c.attach.map(function (k) { return '<span class="mx-chip">📎 ' + esc(ATTACH_NAME[k] || k) + ' <button type="button" class="mx-unatt" data-k="' + k + '" aria-label="Eki kaldır">×</button></span>'; }).join("") + '</div>' : '') +
        '<div class="mx-row"><button class="btn" type="submit" id="mx-send">Gönder</button><button class="btn ghost" type="button" id="mx-cancel">Vazgeç</button><span class="mx-err" role="alert"></span></div>' +
        '<p class="muted" style="font-size:.8rem">"Zül Yükseliş Çalıştayı &lt;info@zulcal.online&gt;" adıyla gider; gönderen olarak senin hesabın kayda geçer.</p></form>';
    } else if (MS.open) {
      var m = MS.open;
      if (m.loading) body = '<p class="muted">Açılıyor…</p>';
      else if (m.error) body = '<p class="mx-err">' + esc(m.error) + '</p><button class="btn sm ghost" id="mx-back">← Listeye dön</button>';
      else body = '<article class="mx-read"><button class="btn sm ghost" id="mx-back">← Listeye dön</button><h3>' + esc(m.subject) + '</h3>' +
        '<dl><dt>Kimden</dt><dd>' + esc(m.from) + '</dd><dt>Kime</dt><dd>' + esc(m.to) + '</dd>' + (m.cc ? '<dt>CC</dt><dd>' + esc(m.cc) + '</dd>' : '') + '<dt>Tarih</dt><dd>' + esc(mailDate(m.date)) + '</dd></dl>' +
        (m.attachments && m.attachments.length ? '<p class="muted mx-att">Ekler: ' + m.attachments.map(function (a) { return esc(a.name) + " (" + Math.round(a.size / 1024) + " KB)"; }).join(", ") + ' · ekleri webmail\'den indir</p>' : '') +
        (m.html ? '<iframe class="mx-html" sandbox="" referrerpolicy="no-referrer" title="Mail içeriği"></iframe>' : '<pre class="mx-text">' + esc(m.text) + '</pre>') +
        '<div class="mx-row"><button class="btn" id="mx-reply">Yanıtla</button></div></article>';
    } else if (MS.err) body = '<p class="mx-err">' + esc(MS.err) + '</p>';
    else if (!MS.list) body = '<p class="muted">Yükleniyor…</p>';
    else if (!MS.list.items.length) body = '<p class="muted">Bu klasörde mail yok.</p>';
    else body = '<ul class="mx-list">' + MS.list.items.map(function (x) {
        return '<li><button class="mx-item' + (x.seen ? "" : " unread") + '" data-uid="' + x.uid + '"><span class="mx-from">' + esc(x.who || "—") + '</span><span class="mx-subj">' + esc(x.subject) + '</span><span class="mx-date">' + esc(mailDate(x.date)) + '</span></button></li>';
      }).join("") + '</ul><div class="mx-row">' + (MS.page > 0 ? '<button class="btn sm ghost" id="mx-prev">← Daha yeni</button>' : '') + (MS.list.more ? '<button class="btn sm ghost" id="mx-next">Daha eski →</button>' : '') + '<span class="muted">' + MS.list.total + ' mail</span></div>';
    el.innerHTML = head + body;
    $$(".mx-tabs button", el).forEach(function (b) { b.onclick = function () { MS.box = b.getAttribute("data-box"); MS.page = 0; MS.list = null; MS.open = null; MS.compose = null; mailLoad(); }; });
    $("#mx-ref", el).onclick = function () { MS.open = null; MS.compose = null; mailLoad(); };
    $("#mx-new", el).onclick = function () { MS.compose = { to: "", subject: "", text: "" }; render(); };
    $$(".mx-item", el).forEach(function (b) { b.onclick = function () { mailOpen(parseInt(b.getAttribute("data-uid"), 10)); }; });
    var pv = $("#mx-prev", el); if (pv) pv.onclick = function () { MS.page--; mailLoad(); };
    var nx = $("#mx-next", el); if (nx) nx.onclick = function () { MS.page++; mailLoad(); };
    var bk = $("#mx-back", el); if (bk) bk.onclick = function () { MS.open = null; render(); };
    var fr = $(".mx-html", el); if (fr && MS.open && MS.open.html) fr.srcdoc = '<meta charset="utf-8"><base target="_blank"><style>body{font-family:system-ui,sans-serif;margin:12px;color:#111;background:#fff;word-break:break-word}img{max-width:100%;height:auto}</style>' + MS.open.html;
    var rp = $("#mx-reply", el); if (rp) rp.onclick = function () {
      var m = MS.open, sub = /^re:/i.test(m.subject) ? m.subject : "Re: " + m.subject;
      var quote = "\n\n— " + mailDate(m.date) + ", " + m.from + " yazdı:\n" + String(m.text || "").split("\n").slice(0, 60).map(function (l) { return "> " + l; }).join("\n");
      MS.compose = { to: (m.replyTo.match(/<([^>]+)>/) || [0, m.replyTo])[1], subject: sub, text: quote, inReplyTo: m.messageId, references: m.references };
      render(); var t = $("#mx-txt"); if (t) { t.focus(); t.setSelectionRange(0, 0); }
    };
    function keepForm() { var c = MS.compose; if (!c) return; var g = function (id, d) { var x = $(id, el); return x ? x.value : d; }; c.to = g("#mx-to", c.to || ""); c.subject = g("#mx-sub", ""); c.text = g("#mx-txt", ""); }
    $$(".mx-mode button", el).forEach(function (b) { b.onclick = function () {
      keepForm(); var c = MS.compose; c.bulk = b.getAttribute("data-m") === "all"; render();
      if (c.bulk && c.count == null) mailApi({ action: "bulk", dry: true }).then(function (d) { c.count = d.count; if (tab === "mail" && MS.compose === c) { keepForm(); render(); } }, function (e) { toast(mailErr(e), "err"); });
    }; });
    $$(".mx-style button", el).forEach(function (b) { b.onclick = function () { keepForm(); MS.compose.style = b.getAttribute("data-st"); render(); }; });
    var tp = $("#mx-tpl", el); if (tp) tp.onchange = function () {
      keepForm(); var t = MAIL_TPL.filter(function (x) { return x.id === tp.value; })[0], c = MS.compose;
      if (t) { if (c.text.trim() && c.text !== (MS.lastTpl || "") && !window.confirm("Yazdığın metin şablonla değiştirilsin mi?")) { tp.value = c.tpl || ""; return; }
        c.tpl = t.id; c.subject = t.subject; c.text = t.text; c.attach = t.attach.slice(); c.cta = t.cta || null; c.style = t.style || c.style; MS.lastTpl = t.text; }
      else { c.tpl = ""; c.attach = []; c.cta = null; }
      render();
    };
    $$(".mx-unatt", el).forEach(function (b) { b.onclick = function () { keepForm(); var k = b.getAttribute("data-k"); MS.compose.attach = (MS.compose.attach || []).filter(function (x) { return x !== k; }); render(); }; });
    var cc = $("#mx-cancel", el); if (cc) cc.onclick = function () { MS.compose = null; render(); };
    var fm = $("#mx-form", el); if (fm) fm.onsubmit = function (ev) {
      ev.preventDefault();
      var c = MS.compose, btn = $("#mx-send", el), er = $(".mx-err", el);
      keepForm(); c.to = (c.to || "").trim();
      if (c.bulk) {
        if (c.count == null) { er.textContent = "Alıcı sayısı hesaplanıyor, birazdan tekrar dene."; return; }
        if (!c.subject.trim()) { er.textContent = "Toplu mailde konu zorunlu."; return; }
        if (!window.confirm(c.count + " kayıtlı kişiye bu mail gönderilsin mi? Bu işlem geri alınamaz.")) return;
        btn.disabled = true; btn.textContent = "Gönderiliyor… (" + c.count + " kişi)"; er.textContent = "";
        mailApi({ action: "bulk", subject: c.subject, text: c.text, attach: c.attach || [], cta: c.cta || null, style: c.style === "resmi" ? "resmi" : "normal", expect: c.count })
          .then(function (d) { toast(d.sent + " kişiye gönderildi" + (d.failed ? " · " + d.failed + " başarısız" : "") + "."); MS.compose = null; render(); },
            function (e) { btn.disabled = false; btn.textContent = "Gönder"; er.textContent = e && e.code === "COUNT_CHANGED" ? "Bu arada yeni kayıt oldu; sayıyı güncellemek için 'Tüm kayıtlılar'a tekrar bas." : mailErr(e); });
        return;
      }
      btn.disabled = true; btn.textContent = "Gönderiliyor…"; er.textContent = "";
      mailApi({ action: "send", to: c.to, subject: c.subject, text: c.text, inReplyTo: c.inReplyTo || "", references: c.references || "", attach: c.attach || [], cta: c.cta || null, style: c.style === "normal" ? "normal" : "resmi" })
        .then(function () { toast("Mail gönderildi."); MS.compose = null; MS.open = null; if (MS.box === "sent") mailLoad(); else render(); },
          function (e) { btn.disabled = false; btn.textContent = "Gönder"; er.textContent = mailErr(e); });
    };
  };

  VIEWS.agac = function (el) {
    var users = {}; D.users.forEach(function (u) { users[u.uid || u.id] = u; }); D.participants.forEach(function (p) { var id = p.uid || p.id; if (!users[id]) users[id] = p; });
    var treeBy = {}; TD.trees.forEach(function (t) { treeBy[t.id] = t; });
    var cnt = {}; TD.notes.forEach(function (n) { cnt[n.tree] = (cnt[n.tree] || 0) + 1; });
    var photos = TD.notes.filter(function (n) { return n.img; }).length;
    var q = lower(tf.q);
    function owner(id) { var u = users[id] || {}; return { name: u.name || "", email: u.email || "" }; }
    function noteCard(n, showTree) {
      var t = treeBy[n.tree] || {}, o = owner(n.tree);
      return '<li class="ag-note"><div class="ag-n-top"><b>' + esc(n.from || "Gizli") + '</b><span class="muted"> → ' + (showTree ? esc(t.name || "?") + (o.email ? ' <small>(' + esc(o.email) + ')</small>' : '') : 'bu ağaç') + '</span><small class="muted ag-n-at">' + esc(dt(tms(n.at))) + '</small></div>' +
        '<p class="ag-n-text">' + esc(n.text || "") + '</p>' +
        (n.img ? '<button class="btn sm ghost ag-img" data-t="' + esc(n.tree) + '" data-o="' + esc(n.id) + '">📷 Fotoğrafı göster</button>' : '') +
        '<button class="a-link ag-del" data-t="' + esc(n.tree) + '" data-o="' + esc(n.id) + '">Sil</button></li>';
    }
    var head = '<div class="p-stats three">' + stat("Ağaç", TD.trees.length, "açılan") + stat("Mesaj", TD.notes.length, "toplam", "red") + stat("Fotoğraflı", photos, "mesaj") + '</div>' +
      '<div class="a-tools p-keep"><input type="search" id="ag-q" placeholder="İsim, e-posta ya da mesaj" value="' + esc(tf.q) + '" aria-label="Ara">' +
      '<select id="ag-m" aria-label="Görünüm"><option value="agac">Ağaçlar</option><option value="mesaj">Tüm mesajlar</option></select></div>' +
      '<p class="muted" style="font-size:.85rem;margin:6px 0 12px">Bu sekmeyi yalnızca süper yetkili görür. Ağaç sahipleri mesajlarını 1 Ocak 2027\'de okuyabilir.</p>';
    var body;
    if (tf.mode === "mesaj") {
      var ns = TD.notes.filter(function (n) { var t = treeBy[n.tree] || {}, o = owner(n.tree); return !q || (lower(n.from) + " " + lower(n.text) + " " + lower(t.name) + " " + lower(o.email) + " " + lower(o.name)).indexOf(q) > -1; })
        .sort(function (a, b) { return tms(b.at) - tms(a.at); });
      body = ns.length ? '<ul class="ag-notes">' + ns.map(function (n) { return noteCard(n, true); }).join("") + '</ul>' : '<p class="muted">Mesaj yok.</p>';
    } else {
      var ts = TD.trees.filter(function (t) { var o = owner(t.id); return !q || (lower(t.name) + " " + lower(o.name) + " " + lower(o.email)).indexOf(q) > -1; })
        .sort(function (a, b) { return tms(b.createdAt) - tms(a.createdAt); });
      body = ts.length ? '<ul class="ag-trees">' + ts.map(function (t) {
        var o = owner(t.id), on = tf.open === t.id, mine = TD.notes.filter(function (n) { return n.tree === t.id; }).sort(function (a, b) { return tms(b.at) - tms(a.at); });
        return '<li class="ag-tree' + (on ? " on" : "") + '"><button class="ag-t-row" data-id="' + esc(t.id) + '" aria-expanded="' + on + '"><span class="ag-t-main"><b>' + esc(t.name) + '</b><small>' + esc(o.name || "—") + (o.email ? ' · ' + esc(o.email) : '') + '</small></span><span class="tag">' + (cnt[t.id] || 0) + ' mesaj</span><small class="muted">' + esc(dt(tms(t.createdAt))) + '</small></button>' +
          (on ? '<div class="ag-t-body"><a class="btn sm ghost" target="_blank" rel="noopener" href="agac.html?t=' + encodeURIComponent(t.id) + '">Ağacı aç ↗</a>' + (mine.length ? '<ul class="ag-notes">' + mine.map(function (n) { return noteCard(n, false); }).join("") + '</ul>' : '<p class="muted">Henüz mesaj yok.</p>') + '</div>' : '') + '</li>';
      }).join("") + '</ul>' : '<p class="muted">Henüz açılan ağaç yok.</p>';
    }
    el.innerHTML = head + body;
    $("#ag-m", el).value = tf.mode; $("#ag-m", el).onchange = function (e) { tf.mode = e.target.value; render(); };
    var qi = $("#ag-q", el); qi.oninput = function () { tf.q = qi.value; var pos = qi.selectionStart; render(); var n = $("#ag-q"); if (n) { n.focus(); try { n.setSelectionRange(pos, pos); } catch (e) {} } };
    $$(".ag-t-row", el).forEach(function (b) { b.onclick = function () { var id = b.getAttribute("data-id"); tf.open = tf.open === id ? null : id; render(); }; });
    $$(".ag-img", el).forEach(function (b) { b.onclick = function () {
      b.disabled = true; b.textContent = "Yükleniyor…";
      noteImg(b.getAttribute("data-t"), b.getAttribute("data-o")).then(function (src) {
        if (!src) { b.textContent = "Fotoğraf bulunamadı"; return; }
        var im = document.createElement("img"); im.className = "ag-photo"; im.src = src; im.alt = "Mesajdaki fotoğraf"; im.onclick = function () { window.open(src, "_blank"); }; b.replaceWith(im);
      }).catch(function (e) { b.disabled = false; b.textContent = "📷 Fotoğrafı göster"; fail(e); });
    }; });
    $$(".ag-del", el).forEach(function (b) { b.onclick = function () {
      if (!confirm("Bu mesaj (ve süsü) silinsin mi?")) return;
      var t = b.getAttribute("data-t"), o = b.getAttribute("data-o");
      if (demo) { toast("Önizlemede silinmez."); return; }
      var fs = F.fs, bt = fs.writeBatch(F.db);
      ["ornaments", "notes", "noteImgs"].forEach(function (c) { bt.delete(fs.doc(F.db, "trees", t, c, o)); });
      bt.commit().then(function () { toast("Silindi."); }, fail);
    }; });
  };

  /* ---------- Kayıtlılar (GK): siteye giriş yapmış herkes + başvuru durumu ---------- */
  var kf = { q: "", f: "" };
  VIEWS.kayitli = function (el) {
    var TN = { moderator: "Moderatör", akas: "AKAS", delege: "Delege", ekip: "Ekip" };
    var byU = {}, rows = [];
    D.users.forEach(function (u) { var id = u.uid || u.id; byU[id] = { id: id, name: u.name, email: u.email, provider: u.provider, createdAt: u.createdAt, lastLogin: u.lastLogin, types: [] }; });
    D.participants.forEach(function (p) { var id = p.uid || p.id, r = byU[id] || (byU[id] = { id: id, name: p.name, email: p.email, provider: "", createdAt: p.createdAt, lastLogin: null, types: [] }); r.types = p.types || []; r.name = r.name || p.name; r.phone = p.phone; });
    Object.keys(byU).forEach(function (k) { rows.push(byU[k]); });
    var ms = function (t) { return !t ? 0 : typeof t === "number" ? t : t.toMillis ? t.toMillis() : t.seconds ? t.seconds * 1000 : 0; };
    var fmt = function (t) { var m = ms(t); return m ? new Date(m).toLocaleString("tr-TR", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" }) : "—"; };
    var banned = {}; D.bans.forEach(function (b) { banned[b.id || b.uid] = b; });
    var applied = rows.filter(function (r) { return r.types.length; }).length;
    var q = lower(kf.q), list = rows.filter(function (r) {
      if (kf.f === "ban" && !banned[r.id]) return false;
      if (kf.f !== "ban" && kf.f && banned[r.id]) return false;
      if (kf.f === "yes" && !r.types.length) return false;
      if (kf.f === "no" && r.types.length) return false;
      if (q && (lower(r.name) + " " + lower(r.email)).indexOf(q) < 0) return false;
      return true;
    }).sort(function (a, b) { return ms(b.createdAt) - ms(a.createdAt); });
    el.innerHTML = '<div class="p-h"><h1>Kayıtlılar</h1><p class="muted">Siteye giriş yapmış herkes. <b>' + rows.length + '</b> kayıtlı · <b>' + applied + '</b> başvurdu · <b>' + (rows.length - applied) + '</b> henüz başvurmadı</p></div>' +
      '<div class="a-tools p-keep"><input type="search" id="kk-q" placeholder="İsim ya da e-posta" value="' + esc(kf.q) + '" aria-label="Ara">' +
      '<select id="kk-f" aria-label="Durum"><option value="">Herkes</option><option value="yes">Başvurdu</option><option value="no">Henüz başvurmadı</option><option value="ban">Banlılar (' + D.bans.length + ')</option></select>' +
      '<button class="btn sm ghost" id="kk-csv">CSV</button><label class="btn sm ghost k-imp">Firebase\'den içe aktar<input type="file" id="kk-imp" accept=".json,application/json" hidden></label></div>' +
      '<details class="k-help"><summary>Firebase\'deki herkes neden burada yok?</summary><p class="muted">Bu liste, Kayıtlılar özelliği eklendikten sonra siteye giriş yapanları kendiliğinden toplar; o kişiler bir sonraki girişlerinde buraya düşer. Firebase Authentication\'daki eski hesapların hepsini hemen görmek için bilgisayarda <code>firebase auth:export kullanicilar.json --project zulcal27</code> komutunu çalıştır ve çıkan dosyayı "Firebase\'den içe aktar" ile yükle.</p></details>' +
      '<ul class="p-team k-list">' + list.slice(0, 400).map(function (r) {
        var tags = r.types.length ? r.types.map(function (t) { return '<span class="tag in">' + esc(TN[t] || t) + '</span>'; }).join("") : '<span class="tag">Başvuru yok</span>';
        var bn = banned[r.id];
        if (bn) tags = '<span class="tag ban">Banlı' + (bn.reason ? " · " + esc(bn.reason) : "") + '</span>' + tags;
        var btn = r.id === me.uid ? "" : bn ? '<button class="a-link k-unban" data-unban="' + esc(r.id) + '">Banı kaldır</button>' : '<button class="btn sm k-ban" data-ban="' + esc(r.id) + '">Ban</button>';
        return '<li' + (bn ? ' class="is-ban"' : '') + '><span class="a-av">' + esc(initials(r.name || r.email || "?")) + '</span><div><b>' + esc(r.name || "(isimsiz)") + '</b><small>' + esc(r.email || "") + (r.provider ? " · " + (r.provider === "google.com" ? "Google" : "E-posta") : "") +
          '<br>Kayıt: ' + fmt(r.createdAt) + ' · Son giriş: ' + fmt(r.lastLogin) + '</small><div class="pc-tags">' + tags + '</div></div>' + btn + '</li>';
      }).join("") + '</ul>' + (list.length > 400 ? '<p class="muted">İlk 400 kişi gösteriliyor; aramayı daralt.</p>' : '') + (!list.length ? '<p class="muted">Kimse yok.</p>' : '');
    $("#kk-f", el).value = kf.f;
    $("#kk-imp", el).onchange = function (e) {
      var file = e.target.files && e.target.files[0]; if (!file) return;
      file.text().then(function (txt) {
        var arr = (JSON.parse(txt).users) || [], have = {}, n = 0, jobs = [];
        D.users.forEach(function (u) { have[u.uid || u.id] = 1; });
        arr.forEach(function (x) {
          if (!x.localId || have[x.localId]) return;
          var prov = (x.providerUserInfo && x.providerUserInfo[0] && x.providerUserInfo[0].providerId) || (x.passwordHash ? "password" : "");
          jobs.push(DB.set("users", x.localId, { uid: x.localId, name: x.displayName || "", email: (x.email || "").toLowerCase(), provider: prov,
            createdAt: +x.createdAt || 0, lastLogin: +x.lastSignedInAt || 0, page: "(içe aktarıldı)" }, false)); n++;
        });
        return Promise.all(jobs).then(function () { toast(n ? n + " kişi içe aktarıldı." : "Yeni kişi yok, hepsi zaten listede."); });
      }).catch(function (err) { toast("Dosya okunamadı: " + ((err && err.code) || (err && err.message) || "hata"), "err"); });
      e.target.value = "";
    };
    $$("[data-ban]", el).forEach(function (b) { b.onclick = function () {
      var r = byU[b.getAttribute("data-ban")]; if (!r) return;
      var why = window.prompt((r.name || r.email) + " banlansın mı? Siteye erişimi engellenecek ve başvuru yapamayacak.\n\nGerekçe (isteğe bağlı):", "");
      if (why === null) return;
      DB.set("bans", r.id, { uid: r.id, email: r.email || "", name: r.name || "", reason: why.trim().slice(0, 200), at: DB.now(), by: me.email }, false)
        .then(function () { toast((r.name || r.email) + " banlandı."); }).catch(fail);
    }; });
    $$("[data-unban]", el).forEach(function (b) { b.onclick = function () {
      var r = byU[b.getAttribute("data-unban")] || {}; if (window.confirm && !confirm((r.name || r.email || "Bu kişinin") + " banı kaldırılsın mı?")) return;
      DB.del("bans", b.getAttribute("data-unban")).then(function () { toast("Ban kaldırıldı."); }).catch(fail);
    }; });
    $("#kk-q", el).oninput = function (e) { kf.q = e.target.value; var pos = e.target.selectionStart; render(); var i = $("#kk-q"); i.focus(); i.setSelectionRange(pos, pos); };
    $("#kk-f", el).onchange = function (e) { kf.f = e.target.value; render(); };
    $("#kk-csv", el).onclick = function () {
      var lines = [["Ad Soyad", "E-posta", "Telefon", "Giriş türü", "Kayıt", "Son giriş", "Başvurular"]].concat(list.map(function (r) { return [r.name || "", r.email || "", r.phone || "", r.provider || "", fmt(r.createdAt), fmt(r.lastLogin), r.types.map(function (t) { return TN[t] || t; }).join(" + ")]; }));
      var txt = "\ufeff" + lines.map(function (l) { return l.map(function (c) { return '"' + String(c).replace(/"/g, '""') + '"'; }).join(";"); }).join("\n");
      var a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([txt], { type: "text/csv;charset=utf-8" })); a.download = "zulcal27-kayitlilar.csv"; a.click();
    };
  };

  VIEWS.katilimci = function (el) {
    var q = lower(pf.q), list = D.participants.filter(function (p) {
      var pr = D.presence[p.uid || p.id] || {};
      if (pf.type && (p.types || []).indexOf(pf.type) < 0) return false;
      if (pf.where === "in" && !pr.inside) return false;
      if (pf.where === "never" && pr.firstIn) return false;
      if (q && (lower(p.name) + " " + lower(p.email) + " " + p.code + " " + lower(p.committee)).indexOf(q) < 0) return false;
      return true;
    }).sort(function (a, b) { return lower(a.name) < lower(b.name) ? -1 : 1; });
    el.innerHTML = '<div class="p-h"><h1>Katılımcılar</h1><p class="muted">' + D.participants.length + ' kayıtlı · ' + insideList().length + ' içeride</p></div>' +
      '<div class="a-tools p-keep"><input type="search" id="pp-q" placeholder="İsim, kod, e-posta, komite" value="' + esc(pf.q) + '" aria-label="Ara">' +
      '<select id="pp-type" aria-label="Tür"><option value="">Tüm türler</option><option value="delege">Delege</option><option value="moderator">Moderatör</option><option value="akas">AKAS</option><option value="ekip">Ekip</option></select>' +
      '<select id="pp-where" aria-label="Durum"><option value="">Herkes</option><option value="in">İçeride</option><option value="never">Hiç gelmedi</option></select>' +
      '<button class="btn sm ghost" id="pp-csv">CSV</button></div>' +
      '<ul class="p-pick">' + list.slice(0, 300).map(function (p) { return '<li><button type="button" data-uid="' + esc(p.uid || p.id) + '">' + pCard(p) + '</button></li>'; }).join("") + '</ul>' +
      (list.length > 300 ? '<p class="muted">İlk 300 sonuç gösteriliyor; aramayı daralt.</p>' : '');
    $("#pp-type", el).value = pf.type; $("#pp-where", el).value = pf.where;
    $("#pp-q", el).oninput = function (e) { pf.q = e.target.value; var pos = e.target.selectionStart; render(); var i = $("#pp-q"); i.focus(); i.setSelectionRange(pos, pos); };
    $("#pp-type", el).onchange = function (e) { pf.type = e.target.value; render(); };
    $("#pp-where", el).onchange = function (e) { pf.where = e.target.value; render(); };
    $("#pp-csv", el).onclick = function () { csv(list); };
    $$("[data-uid]", el).forEach(function (b) { b.onclick = function () { pOpen = b.getAttribute("data-uid"); detail(); }; });
  };
  function detail() {
    var p = byUid[pOpen]; if (!p) return;
    var uid = pOpen, ch = D.checks[uid] || {}, kits = (settings && settings.kitItems) || [], ses = (settings && settings.sessions) || [], u = used(uid);
    var prizes = D.prizes.filter(function (x) { return x.uid === uid; });
    var old = $(".p-detail"), scroll = old ? $(".sheet", old).scrollTop : 0; if (old) old.remove();
    var o = document.createElement("div"); o.className = "sheet-wrap p-detail"; o.setAttribute("role", "dialog"); o.setAttribute("aria-modal", "true"); o.setAttribute("aria-label", p.name);
    o.innerHTML = '<div class="sheet p-sheet"><button class="scan-x" aria-label="Kapat">×</button>' + pCard(p, { big: true }) +
      '<dl class="p-dl"><div><dt>E-posta</dt><dd>' + esc(p.email) + '</dd></div><div><dt>Telefon</dt><dd>' + (p.phone ? '<a href="tel:+' + phoneDigits(p.phone) + '">' + esc(p.phone) + '</a> · <a href="https://wa.me/' + phoneDigits(p.phone) + '" target="_blank" rel="noopener">WhatsApp</a>' : "—") + '</dd></div>' +
      '<div><dt>Giriş sayısı</dt><dd>' + ((D.presence[uid] || {}).entries || 0) + '</dd></div><div><dt>Su / yemek kullanılan</dt><dd>' + u.su + ' / ' + u.yemek + (isGK() ? ' <button class="a-link" id="pd-reset">sıfırla</button>' : '') + '</dd></div></dl>' +
      '<h3>Zarf / materyal teslimi</h3><div class="p-checks">' + kits.map(function (k) { var on = ch.kit && ch.kit[k.id]; return '<button class="chk' + (on ? " on" : "") + '" data-kit="' + esc(k.id) + '">' + (on ? "✓ " : "") + esc(k.name) + '</button>'; }).join("") + '</div>' +
      '<h3>Oturum yoklaması</h3><div class="p-checks">' + ses.map(function (s) { var on = ch.sessions && ch.sessions[s.id]; return '<button class="chk' + (on ? " on" : "") + '" data-ses="' + esc(s.id) + '">' + (on ? "✓ " : "") + esc(s.name) + '</button>'; }).join("") + '</div>' +
      (isGK() ? '<h3>Ödüller</h3>' + (prizes.length ? '<ul class="p-feed">' + prizes.map(function (x) { return '<li><span class="p-dot in"></span><span>' + esc(x.title) + (x.value ? ' · <code>' + esc(x.value) + '</code>' : '') + '</span><time>' + esc(dt(x.at)) + '</time></li>'; }).join("") + '</ul>' : '<p class="muted">Yok.</p>') : '') + '</div>';
    document.body.appendChild(o); $(".sheet", o).scrollTop = scroll;
    var close = function () { o.remove(); pOpen = null; };
    $(".scan-x", o).onclick = close; o.addEventListener("click", function (e) { if (e.target === o) close(); });
    $$("[data-kit]", o).forEach(function (b) { b.onclick = function () { var k = b.getAttribute("data-kit"), patch = { kit: {} }; patch.kit[k] = !(ch.kit && ch.kit[k]); patch.updatedAt = DB.now(); DB.set("checks", uid, patch, true).catch(fail); }; });
    $$("[data-ses]", o).forEach(function (b) { b.onclick = function () { var k = b.getAttribute("data-ses"), patch = { sessions: {} }; patch.sessions[k] = !(ch.sessions && ch.sessions[k]); patch.updatedAt = DB.now(); DB.set("checks", uid, patch, true).catch(fail); }; });
    var rs = $("#pd-reset", o); if (rs) rs.onclick = function () { DB.set("usage", uid, { su: 0, yemek: 0, updatedAt: DB.now(), by: me.email }, false).then(function () { toast("Kota sıfırlandı."); close(); }).catch(fail); };
  }
  function csv(list) {
    var q = function (v) { return '"' + String(v == null ? "" : v).replace(/"/g, '""') + '"'; };
    var rows = [["Ad Soyad", "Kod", "E-posta", "Telefon", "Tür", "Komite", "İçeride", "İlk giriş", "Su", "Yemek"].map(q).join(";")];
    list.forEach(function (p) { var uid = p.uid || p.id, pr = D.presence[uid] || {}, u = used(uid); rows.push([p.name, p.code, p.email, p.phone, (p.types || []).map(typeLabel).join(", "), p.committee, pr.inside ? "Evet" : "Hayır", pr.firstIn ? dt(pr.firstIn) : "", u.su, u.yemek].map(q).join(";")); });
    var a = document.createElement("a"); a.href = URL.createObjectURL(new Blob(["﻿" + rows.join("\n")], { type: "text/csv;charset=utf-8" })); a.download = "zulcal27-katilimcilar.csv"; document.body.appendChild(a); a.click(); a.remove();
  }

  /* ---------- Çekiliş & ödüller (GK) ---------- */
  VIEWS.odul = function (el) {
    var pool = insideList(), arr = arrivedList().sort(function (a, b) { return (D.presence[a.uid || a.id].firstIn || 0) - (D.presence[b.uid || b.id].firstIn || 0); });
    var rules = (settings && settings.rules) || [];
    el.innerHTML = '<div class="p-h"><h1>Çekiliş & ödüller</h1><p class="muted">Yalnızca alana giriş yapmış katılımcılar arasından. Şu an içeride ' + pool.length + ' kişi.</p></div>' +
      '<div class="o-grid p-keep">' +
      '<section class="o-box"><h2 class="p-sub">Çekiliş</h2><label>Havuz<select id="o-pool"><option value="in">İçeride olanlar</option><option value="arr">Bugün gelen herkes</option><option value="delege">İçerideki delegeler</option></select></label>' +
      '<label class="p-toggle"><input type="checkbox" id="o-ex" checked> Daha önce ödül alanları hariç tut</label><label>Ödül<input id="o-title" placeholder="Ör. Kitap seti" maxlength="80"></label>' +
      '<div class="o-wheel" id="o-wheel" aria-live="assertive">—</div><button class="btn big" id="o-draw">Çekilişi yap</button></section>' +
      '<section class="o-box"><h2 class="p-sub">Kişiye özel malzeme / e-pin</h2><form id="o-assign"><label>Katılımcı (kod ya da isim)<input id="o-who" required autocomplete="off"></label>' +
      '<label>Tür<select id="o-type"><option value="malzeme">Malzeme</option><option value="epin">E-pin</option><option value="cekilis">Çekiliş ödülü</option></select></label>' +
      '<label>Başlık<input id="o-t2" required maxlength="80" placeholder="Ör. Steam e-pin 100 TL"></label><label>Değer / e-pin kodu<input id="o-val" maxlength="120"></label><button class="btn">Tanımla</button></form>' +
      '<details><summary>Toplu e-pin dağıt</summary><p class="muted">Her satıra bir e-pin. İçerideki ve henüz e-pin almamış katılımcılara sırayla dağıtılır.</p><textarea id="o-pins" rows="4"></textarea><input id="o-pt" placeholder="Başlık" value="E-pin"><button class="btn sm" id="o-bulk">Dağıt</button></details></section>' +
      '</div>' +
      (rules.length ? '<h2 class="p-sub">Gelen sayısına göre kurallar</h2><div class="p-rules">' + rules.map(function (r, i) {
        var hit = arr.length >= r.at, w = hit ? arr[r.at - 1] : null, done = D.prizes.some(function (x) { return x.rule === i; });
        return '<div class="p-rule' + (hit ? " hit" : "") + '"><div><b>' + esc(r.text) + '</b><small>' + r.at + '. gelen katılımcı · ' + (hit ? (w ? esc(w.name) + " (" + YYCode.format(w.code) + ")" : "") : (r.at - arr.length) + " kişi kaldı") + '</small></div>' +
          (hit && w && !done ? '<button class="btn sm" data-rule="' + i + '">Ödülü ata</button>' : done ? '<span class="tag in">Atandı</span>' : '<div class="p-prog"><i style="width:' + Math.min(100, Math.round(arr.length / r.at * 100)) + '%"></i></div>') + '</div>';
      }).join("") + '</div>' : '') +
      '<h2 class="p-sub">Tanımlı ödüller</h2><ul class="p-feed">' + D.prizes.map(function (x) {
        return '<li><span class="p-dot in"></span><span><b>' + esc(x.name) + '</b> · ' + esc(x.title) + ' <small class="muted">' + esc({ cekilis: "çekiliş", malzeme: "malzeme", epin: "e-pin" }[x.type] || x.type) + '</small>' + (x.value ? ' · <code>' + esc(x.value) + '</code>' : '') + '</span><time>' + esc(dt(x.at)) + ' <button class="a-link" data-del="' + esc(x.id) + '" aria-label="Sil">×</button></time></li>';
      }).join("") + '</ul>';
    function poolNow() {
      var v = $("#o-pool").value, ex = $("#o-ex").checked, won = {};
      D.prizes.forEach(function (x) { won[x.uid] = 1; });
      var l = v === "arr" ? arrivedList() : insideList();
      if (v === "delege") l = l.filter(function (p) { return (p.types || []).indexOf("delege") > -1; });
      return ex ? l.filter(function (p) { return !won[p.uid || p.id]; }) : l;
    }
    function award(p, d) { return DB.add("prizes", Object.assign({ uid: p.uid || p.id, name: p.name, code: p.code, at: DB.now(), by: me.email }, d)); }
    $("#o-draw", el).onclick = function () {
      var l = poolNow(), wheel = $("#o-wheel"), title = $("#o-title").value.trim() || "Çekiliş ödülü";
      if (!l.length) { toast("Havuzda kimse yok.", "err"); return; }
      var rnd = new Uint32Array(1); crypto.getRandomValues(rnd); var win = l[rnd[0] % l.length], i = 0, steps = 26;
      (function spin() {
        wheel.textContent = l[Math.floor(Math.random() * l.length)].name;
        if (++i < steps) setTimeout(spin, 40 + i * 9);
        else { wheel.innerHTML = '<span class="script">kazanan</span><b>' + esc(win.name) + '</b><small>' + esc(YYCode.format(win.code)) + '</small>'; award(win, { type: "cekilis", title: title, value: "" }).catch(fail); }
      })();
    };
    $("#o-assign", el).onsubmit = function (e) {
      e.preventDefault(); var w = $("#o-who").value.trim(), d = w.replace(/\s/g, "");
      var p = /^\d{8}$/.test(d) ? byCode[d] : (findByQuery(w).length === 1 ? findByQuery(w)[0] : null);
      if (!p) { toast("Katılımcı bulunamadı ya da birden fazla eşleşme var.", "err"); return; }
      award(p, { type: $("#o-type").value, title: $("#o-t2").value.trim(), value: $("#o-val").value.trim() }).then(function () { toast("Tanımlandı: " + p.name); e.target.reset(); }).catch(fail);
    };
    $("#o-bulk", el).onclick = function () {
      var pins = $("#o-pins").value.split(/\n/).map(function (x) { return x.trim(); }).filter(Boolean), has = {};
      D.prizes.forEach(function (x) { if (x.type === "epin") has[x.uid] = 1; });
      var l = insideList().filter(function (p) { return !has[p.uid || p.id]; }), n = Math.min(pins.length, l.length);
      if (!n) { toast("Dağıtılacak e-pin ya da uygun katılımcı yok.", "err"); return; }
      for (var i = 0; i < n; i++) award(l[i], { type: "epin", title: $("#o-pt").value || "E-pin", value: pins[i] }).catch(fail);
      toast(n + " e-pin dağıtıldı."); $("#o-pins").value = pins.slice(n).join("\n");
    };
    $$("[data-rule]", el).forEach(function (b) { b.onclick = function () { var i = +b.getAttribute("data-rule"), r = rules[i], w = arr[r.at - 1]; award(w, { type: "malzeme", title: r.text, value: "", rule: i }).catch(fail); }; });
    $$("[data-del]", el).forEach(function (b) { b.onclick = function () { if (window.confirm && !confirm("Ödül silinsin mi?")) return; DB.del("prizes", b.getAttribute("data-del")).catch(fail); }; });
  };

  /* ---------- Ekip & takvim ---------- */
  function upcoming(days) {
    var out = [], t = new Date(); t.setHours(0, 0, 0, 0);
    function next(mmdd) { var m = String(mmdd || "").match(/^(\d{1,2})[-.\/](\d{1,2})$/); if (!m) return null; var a = +m[1], b = +m[2]; var mo = a > 12 ? b : a, da = a > 12 ? a : b; var d = new Date(t.getFullYear(), mo - 1, da); if (d < t) d.setFullYear(d.getFullYear() + 1); return d; }
    D.team.forEach(function (x) { var d = next(x.birthday); if (d && (d - t) / 864e5 <= days) out.push({ d: d, t: "🎂 " + x.name, s: x.title || "" }); });
    ((settings && settings.specialDays) || []).forEach(function (x) { var d = next(x.date); if (d && (d - t) / 864e5 <= days) out.push({ d: d, t: "✦ " + x.title, s: "Özel gün" }); });
    return out.sort(function (a, b) { return a.d - b.d; });
  }
  VIEWS.ekip = function (el) {
    var heads = D.team.filter(function (x) { return x.head; }), byDept = {};
    D.team.forEach(function (x) { (byDept[x.dept || "Diğer"] = byDept[x.dept || "Diğer"] || []).push(x); });
    var up = upcoming(60);
    el.innerHTML = '<div class="p-h"><h1>Ekip & takvim</h1><p class="muted">' + D.team.length + ' kişi · ' + heads.length + ' başkan</p></div>' +
      '<h2 class="p-sub">Yaklaşan doğum günleri ve özel günler (60 gün)</h2><ul class="p-feed">' + (up.map(function (x) { return '<li><span class="p-dot in"></span><span><b>' + esc(x.t) + '</b> <small class="muted">' + esc(x.s) + '</small></span><time>' + esc(x.d.toLocaleDateString("tr-TR", { day: "numeric", month: "long" })) + '</time></li>'; }).join("") || '<li class="muted">Yaklaşan bir gün yok.</li>') + '</ul>' +
      (isGK() ? '<details class="p-new p-keep"><summary>+ Ekip üyesi ekle</summary><form id="e-form" class="p-form"><label>Ad Soyad<input id="e-name" required></label><label>Görev / unvan<input id="e-title" placeholder="Ör. Akademi Başkanı"></label>' +
        '<label>Departman<select id="e-dept">' + DEPTS.map(function (d) { return '<option>' + esc(d) + '</option>'; }).join("") + '</select></label><label>Doğum günü (GG.AA)<input id="e-bd" placeholder="14.03" pattern="\\d{1,2}[.\\-/]\\d{1,2}"></label>' +
        '<label class="p-toggle"><input type="checkbox" id="e-head"> Departman başkanı</label><label>Instagram<input id="e-ig" placeholder="kullaniciadi"></label><button class="btn">Ekle</button></form></details>' : '') +
      Object.keys(byDept).sort().map(function (d) {
        return '<h2 class="p-sub">' + esc(d) + '</h2><ul class="p-team">' + byDept[d].sort(function (a, b) { return (b.head ? 1 : 0) - (a.head ? 1 : 0); }).map(function (x) {
          return '<li><span class="a-av">' + esc(initials(x.name)) + '</span><div><b>' + esc(x.name) + (x.head ? ' <span class="tag in">Başkan</span>' : '') + '</b><small>' + esc(x.title || "") + (x.birthday ? " · 🎂 " + esc(bd(x.birthday)) : "") + '</small></div>' + (isGK() ? '<button class="a-link" data-tdel="' + esc(x.id) + '" aria-label="Sil">×</button>' : '') + '</li>';
        }).join("") + '</ul>';
      }).join("");
    var f = $("#e-form", el);
    if (f) f.onsubmit = function (e) {
      e.preventDefault();
      var bd = $("#e-bd").value.trim().replace(/^(\d{1,2})[.\-/](\d{1,2})$/, function (m, d, mo) { return String(mo).padStart(2, "0") + "-" + String(d).padStart(2, "0"); });
      DB.add("team", { name: $("#e-name").value.trim(), title: $("#e-title").value.trim(), dept: $("#e-dept").value, birthday: bd, head: $("#e-head").checked, instagram: $("#e-ig").value.trim().replace(/^@/, ""), at: DB.now() }).then(function () { toast("Eklendi."); e.target.reset(); }).catch(fail);
    };
    $$("[data-tdel]", el).forEach(function (b) { b.onclick = function () { if (window.confirm && !confirm("Silinsin mi?")) return; DB.del("team", b.getAttribute("data-tdel")).catch(fail); }; });
  };

  /* ---------- Fotoğraf yükleme (GK / Medya) ---------- */
  function resize(file, max, q) {
    return new Promise(function (res, rej) {
      var img = new Image(), url = URL.createObjectURL(file);
      img.onload = function () {
        var s = Math.min(1, max / Math.max(img.width, img.height)), w = Math.round(img.width * s), h = Math.round(img.height * s);
        var c = document.createElement("canvas"); c.width = w; c.height = h; c.getContext("2d").drawImage(img, 0, 0, w, h);
        var out = c.toDataURL("image/jpeg", q); while (out.length > 900000 && q > 0.4) { q -= 0.08; out = c.toDataURL("image/jpeg", q); }
        URL.revokeObjectURL(url); res({ data: out, w: w, h: h });
      };
      img.onerror = rej; img.src = url;
    });
  }
  VIEWS.foto = function (el) {
    var days = (settings && settings.photoDays) || [], ses = (settings && settings.sessions) || [];
    el.innerHTML = '<div class="p-h"><h1>Fotoğraflar</h1><p class="muted">' + D.photos.length + ' fotoğraf · katılımcılar fotograflar.html sayfasından filtreleyerek ya da yüz eşleştirmeyle bulur.</p></div>' +
      '<form id="f-form" class="p-form p-keep"><label class="full">Fotoğraflar<input type="file" id="f-files" accept="image/*" multiple required></label>' +
      '<label>Gün<select id="f-day">' + days.map(function (d) { return '<option>' + esc(d) + '</option>'; }).join("") + '</select></label>' +
      '<label>Oturum<select id="f-ses"><option value="">—</option>' + ses.map(function (s) { return '<option>' + esc(s.name) + '</option>'; }).join("") + '</select></label>' +
      '<label>Komite<select id="f-com"><option value="">—</option>' + C.committees.map(function (c) { return '<option>' + esc(c.name) + '</option>'; }).join("") + '</select></label>' +
      '<label>Etiketler<input id="f-tags" placeholder="açılış, sahne, grup"></label><button class="btn">Yükle</button><div class="p-prog full" hidden id="f-prog"><i></i></div></form>' +
      '<ul class="f-grid">' + D.photos.map(function (x) { return '<li><img src="' + x.thumb + '" alt="' + esc((x.day || "") + " " + (x.committee || "")) + '" loading="lazy"><span>' + esc(x.day || "") + (x.committee ? " · " + esc(x.committee) : "") + '</span><button class="a-link" data-fdel="' + esc(x.id) + '" aria-label="Sil">×</button></li>'; }).join("") + '</ul>';
    $("#f-form", el).onsubmit = function (e) {
      e.preventDefault();
      var files = Array.prototype.slice.call($("#f-files").files), meta = { day: $("#f-day").value, session: $("#f-ses").value, committee: $("#f-com").value, tags: $("#f-tags").value.split(",").map(function (t) { return t.trim(); }).filter(Boolean) };
      var prog = $("#f-prog"), bar = $("#f-prog i"), done = 0; prog.hidden = false;
      (function nextFile(i) {
        if (i >= files.length) { toast(done + " fotoğraf yüklendi."); prog.hidden = true; e.target.reset(); return; }
        Promise.all([resize(files[i], 380, 0.72), resize(files[i], 1280, 0.82)]).then(function (r) {
          return DB.addWait("photos", Object.assign({ thumb: r[0].data, w: r[1].w, h: r[1].h, at: DB.now(), by: me.email }, meta)).then(function (id) {
            return DB.set("photoFull", id, { data: r[1].data });
          });
        }).then(function () { done++; }).catch(fail).then(function () { bar.style.width = Math.round((i + 1) / files.length * 100) + "%"; nextFile(i + 1); });
      })(0);
    };
    $$("[data-fdel]", el).forEach(function (b) { b.onclick = function () { if (window.confirm && !confirm("Fotoğraf silinsin mi?")) return; var id = b.getAttribute("data-fdel"); DB.del("photos", id).catch(fail); DB.del("photoFull", id).catch(function () {}); }; });
  };

  /* ---------- Yetkiler (GK: hepsi · Kaptan: kendi departmanının yetkilileri) ---------- */
  VIEWS.yetki = function (el) {
    var gk = isGK(), myDept = R().dept || "", PN = C.permissions || {};
    var supers = gk ? (A.superAdmins || []) : [];
    var roleKeys = gk ? Object.keys(ROLE_NAMES) : ["YETKILI"];
    var deptList = gk ? DEPTS : [myDept];
    var list = D.roles.filter(function (r) { return gk || r.dept === myDept; });
    var groups = {};
    list.forEach(function (r) { var k = r.dept || "Departmansız"; (groups[k] = groups[k] || []).push(r); });
    var order = DEPTS.filter(function (d) { return groups[d]; }).concat(Object.keys(groups).filter(function (d) { return DEPTS.indexOf(d) < 0; }));
    var rank = { GK: 0, KAPTAN: 1, YETKILI: 2, GUVENLIK: 3, IKRAM: 4 };
    function li(r) {
      var pl = r.role === "YETKILI" ? (r.perms || []).map(function (p) { return PN[p] || p; }).join(", ") : "";
      var mine = gk || (r.role === "YETKILI" && r.dept === myDept);
      return '<li><span class="a-av">' + esc(initials(r.name || r.id)) + '</span><div><b>' + esc(r.name || r.id) + '</b><small>' + esc(r.id) + ' · ' + esc(ROLE_NAMES[r.role] || r.role) +
        (pl ? " · " + esc(pl) : (r.role === "YETKILI" ? " · izin yok" : "")) + (r.task ? " · " + esc(r.task) : "") + '</small></div>' +
        (mine ? '<button class="a-link" data-redit="' + esc(r.id) + '">Düzenle</button><button class="a-link" data-rdel="' + esc(r.id) + '" aria-label="Kaldır">×</button>' : '') + '</li>';
    }
    // Departman + görev: Başkan (KAPTAN) / Ekip üyesi (YETKILI); Güvenlik'te Güvenlik görevlisi, İkram'da İkram personeli
    function roleOpts(d) {
      if (!gk) return [["YETKILI", "Ekip üyesi"]];
      if (d === "Genel Koordinasyon") return [["GK", "Genel koordinatör"]];
      var o = [["KAPTAN", "Başkan"], ["YETKILI", "Ekip üyesi"]];
      if (d === "Güvenlik") o.push(["GUVENLIK", "Güvenlik görevlisi"]);
      if (d === "İkram") o.push(["IKRAM", "İkram personeli"]);
      return o;
    }
    function roleHint(r, d) {
      var sees = d === "Akademi" ? "Akademi ve Delegasyon başvurularını" : d + " başvurularını";
      return r === "GK" ? "Panelin tamamını görür ve yönetir."
        : r === "KAPTAN" ? (deptPerms(d).indexOf("basvuru") > -1 ? sees + " görür ve değerlendirir; ekibine üye ekleyebilir." : "Departmanının bölümlerini görür; ekibine üye ekleyebilir.")
        : r === "GUVENLIK" ? "Giriş (kod okutma) ve telsizi kullanır."
        : r === "IKRAM" ? "Su ve yemek dağıtımını kullanır."
        : "Aşağıda işaretlediğin bölümleri görür" + (d === "Akademi" ? " (Başvurular: Akademi + Delegasyon)." : ".");
    }
    el.innerHTML = '<div class="p-h"><h1>Yetkiler</h1><p class="muted">' + (gk ? "Yetkililer Google hesabıyla giriş yapar. Rol ve departman e-posta adresine atanır. <b>Departman yetkilisi</b> yalnızca kendi departmanında, işaretlediğin bölümleri görür."
        : "<b>" + esc(myDept) + "</b> departmanına yetkili ekleyebilirsin. Yetkili, Google hesabıyla girer ve yalnızca işaretlediğin bölümleri görür.") + '</p></div>' +
      '<form id="y-form" class="p-form p-keep"><label>Google e-postası<input type="email" id="y-email" required placeholder="ad@gmail.com"></label>' +
      '<label>Departman<select id="y-dept"' + (gk ? "" : " disabled") + '>' + deptList.map(function (d) { return '<option>' + esc(d) + '</option>'; }).join("") + '</select></label>' +
      '<div class="full y-rolebox"><span class="y-lbl">Görev</span><div class="y-roles" id="y-roles" role="radiogroup" aria-label="Görev"></div><p class="muted y-hint" id="y-hint"></p></div>' +
      '<select id="y-role" hidden>' + roleKeys.map(function (k) { return '<option value="' + k + '">' + esc(ROLE_NAMES[k]) + '</option>'; }).join("") + '</select>' +
      '<label>Ad Soyad<input id="y-name"></label>' +
      '<fieldset class="full y-perms" id="y-perms"><legend>Ekip üyesinin görebileceği bölümler</legend><div id="y-perm-list"></div></fieldset>' +
      '<label class="full">Görev notu (dijital kimlikte görünür)<input id="y-task" placeholder="Ör. Ana kapı · 09:00–13:00"></label><button class="btn">Yetki ver / güncelle</button></form>' +
      '<h2 class="p-sub">Yetkililer</h2>' +
      (supers.length ? '<ul class="p-team">' + supers.map(function (e) { return '<li><span class="a-av">★</span><div><b>' + esc(e) + '</b><small>Genel Koordinasyon · sabit (kurallarda tanımlı)</small></div></li>'; }).join("") + '</ul>' : '') +
      (order.length ? order.map(function (d) {
        var rs = groups[d].sort(function (a, b) { return (rank[a.role] || 9) - (rank[b.role] || 9) || String(a.name || a.id).localeCompare(String(b.name || b.id), "tr"); });
        return '<h3 class="y-dept">' + esc(d) + ' <small>' + rs.length + '</small></h3><ul class="p-team">' + rs.map(li).join("") + '</ul>';
      }).join("") : '<p class="muted">Henüz yetkili yok.</p>');
    var roleSel = $("#y-role", el), deptSel = $("#y-dept", el);
    function allowed() { return gk ? Object.keys(PN) : deptPerms(myDept); }
    function drawPerms(checked) {
      var isY = roleSel.value === "YETKILI";
      $("#y-perms", el).hidden = !isY; if (!isY) return;
      var def = checked || deptPerms(deptSel.value).filter(function (p) { return p !== "katilimci"; });
      $("#y-perm-list", el).innerHTML = allowed().map(function (p) {
        return '<label class="y-chk"><input type="checkbox" value="' + p + '"' + (def.indexOf(p) > -1 ? " checked" : "") + '> ' + esc(PN[p] || p) + '</label>';
      }).join("");
    }
    function drawRoles(want) {
      var opts = roleOpts(deptSel.value), cur = want || roleSel.value;
      if (!opts.some(function (o) { return o[0] === cur; })) cur = opts[0][0];
      roleSel.value = cur;
      $("#y-roles", el).innerHTML = opts.map(function (o) { return '<button type="button" class="y-role' + (o[0] === cur ? " on" : "") + '" role="radio" aria-checked="' + (o[0] === cur) + '" data-r="' + o[0] + '">' + esc(o[1]) + '</button>'; }).join("");
      $("#y-hint", el).textContent = roleHint(cur, deptSel.value);
      $$("#y-roles .y-role", el).forEach(function (b) { b.onclick = function () { drawRoles(b.getAttribute("data-r")); drawPerms(); }; });
    }
    deptSel.onchange = function () { drawRoles(); drawPerms(); };
    if (gk) deptSel.value = "Akademi";
    drawRoles(); drawPerms();
    $("#y-form", el).onsubmit = function (e) {
      e.preventDefault(); var em = lower($("#y-email").value.trim());
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em)) { toast("Geçerli bir e-posta gir.", "err"); return; }
      if (!gk && em === lower(me.email)) { toast("Kendi yetkini değiştiremezsin.", "err"); return; }
      var ex = D.roles.filter(function (x) { return x.id === em; })[0];
      if (!gk && ex && !(ex.role === "YETKILI" && ex.dept === myDept)) { toast("Bu kişinin başka bir yetkisi var; Genel Koordinasyon değiştirebilir.", "err"); return; }
      var data = { role: roleSel.value, dept: deptSel.value, name: $("#y-name").value.trim(), task: $("#y-task").value.trim(), by: me.email, updatedAt: DB.now() };
      data.perms = data.role === "YETKILI" ? $$("#y-perm-list input:checked", el).map(function (c) { return c.value; }) : [];
      if (data.role === "YETKILI" && !data.perms.length) { toast("En az bir bölüm işaretle.", "err"); return; }
      DB.set("roles", em, data, false).then(function () { toast("Yetki kaydedildi: " + em); e.target.reset(); if (gk) deptSel.value = "Akademi"; drawRoles("KAPTAN"); drawPerms(); }).catch(fail);
    };
    $$("[data-redit]", el).forEach(function (b) { b.onclick = function () {
      var r = D.roles.filter(function (x) { return x.id === b.getAttribute("data-redit"); })[0];
      $("#y-email").value = r.id; roleSel.value = r.role; deptSel.value = r.dept || deptList[0]; drawRoles(r.role); $("#y-name").value = r.name || ""; $("#y-task").value = r.task || "";
      drawPerms(r.perms || []); $("#y-email").focus();
    }; });
    $$("[data-rdel]", el).forEach(function (b) { b.onclick = function () { if (window.confirm && !confirm("Yetki kaldırılsın mı?")) return; DB.del("roles", b.getAttribute("data-rdel")).catch(fail); }; });
  };

  /* ---------- Ayarlar (GK) ---------- */
  /* ---------- Sıfırlama (yalnızca GK) — Ayarlar sekmesinin altında ---------- */
  var RESETS = [
    { id: "inside", title: "İçeridekileri sıfırla", desc: "Herkes \"dışarıda\" sayılır; içeride sayısı 0 olur, ilk/son giriş saatleri silinir. Yeni gün başlarken kullan.", cols: ["presence"] },
    { id: "entries", title: "Giriş/çıkış kayıtlarını sil", desc: "Kod okutma geçmişi (giriş logu) tamamen silinir.", cols: ["entries"] },
    { id: "food", title: "Su & yemek kullanımını sıfırla", desc: "Herkesin kullandığı su/yemek hakkı 0'a döner, dağıtım sayaçları ve kayıtları silinir.", cols: ["usage", "dist", "stats"] },
    { id: "checks", title: "Zarf/materyal ve oturum yoklamalarını sıfırla", desc: "Teslim edildi / katıldı işaretleri kaldırılır.", cols: ["checks"] },
    { id: "radio", title: "Telsiz mesajlarını sil", desc: "Güvenlik telsiz geçmişi silinir.", cols: ["messages"] },
    { id: "inc", title: "Saha bildirimlerini sil", desc: "Tüm saha bildirimleri (açık ve çözülmüş) silinir.", cols: ["incidents"] },
    { id: "day", title: "Günü sıfırla (hepsi)", desc: "İçeridekiler, giriş kayıtları, su & yemek ve yoklamalar birlikte sıfırlanır. Katılımcılar, kodlar ve başvurular SİLİNMEZ.", cols: ["presence", "entries", "usage", "dist", "stats", "checks"], big: true }
  ];
  function resetHtml() {
    return '<section class="p-reset" id="p-reset-sec"><h2 class="p-sub">Sıfırlama</h2><p class="muted">Bu işlemler geri alınamaz. Katılımcılar, kodlar, başvurular ve kayıtlılar hiçbirinde silinmez.</p>' +
      '<div class="r-grid">' + RESETS.map(function (r) {
        return '<div class="r-item' + (r.big ? " big" : "") + '"><div><b>' + esc(r.title) + '</b><p class="muted">' + esc(r.desc) + '</p></div><button type="button" class="btn sm r-btn" data-reset="' + r.id + '">Sıfırla</button></div>';
      }).join("") + '</div></section>';
  }
  function bindResets(el) {
    $$("[data-reset]", el).forEach(function (b) { b.onclick = function () {
      var r = RESETS.filter(function (x) { return x.id === b.getAttribute("data-reset"); })[0];
      var word = window.prompt(r.title + "\n\n" + r.desc + "\n\nOnaylamak için SIFIRLA yaz:", "");
      if (word === null) return;
      if (word.trim().toLocaleUpperCase("tr-TR") !== "SIFIRLA") { toast("İptal edildi (SIFIRLA yazılmadı).", "err"); return; }
      b.disabled = true; b.textContent = "Siliniyor…";
      var n = 0;
      r.cols.reduce(function (p, c) { return p.then(function () { return DB.clear(c).then(function (k) { n += k || 0; }); }); }, Promise.resolve())
        .then(function () {
          if (r.cols.indexOf("presence") > -1) { D.presence = {}; }
          if (r.cols.indexOf("usage") > -1) { D.usage = {}; D.distStats = {}; }
          if (r.cols.indexOf("checks") > -1) { D.checks = {}; }
          if (r.cols.indexOf("entries") > -1) { D.entries = []; }
          toast(r.title + " tamam (" + n + " kayıt).");
          render();
        }).catch(function (e) { b.disabled = false; b.textContent = "Sıfırla"; fail(e); });
    }; });
  }

  VIEWS.ayar = function (el) {
    var s = settings || {}, apps = s.apps || {};
    var lines = function (arr, f) { return (arr || []).map(f).join("\n"); };
    el.innerHTML = '<div class="p-h"><h1>Ayarlar</h1><p class="muted">Bu ayarlar sitede ve tüm cihazlarda anında geçerli olur.</p></div>' +
      '<form id="s-form" class="p-form p-keep">' +
      '<fieldset class="full"><legend>Başvurular</legend>' + [["moderator", "Moderatör"], ["akas", "AKAS"], ["ekip", "Ekip (organizasyon)"], ["delege", "Delege"]].map(function (a) { return '<label class="p-toggle"><input type="checkbox" data-app="' + a[0] + '"' + (apps[a[0]] !== false && (a[0] !== "delege" || apps.delege) ? " checked" : "") + '> ' + a[1] + ' başvuruları açık</label>'; }).join("") +
      '<label class="p-toggle"><input type="checkbox" id="s-com"' + (s.showCommittees !== false ? " checked" : "") + '> Komite listesini göster (delege açıkken her zaman görünür)</label></fieldset>' +
      '<label>Kişi başı su kotası<input type="number" min="0" id="s-qsu" value="' + (+((s.quota || {}).su) || 0) + '"></label><label>Kişi başı yemek kotası<input type="number" min="0" id="s-qye" value="' + (+((s.quota || {}).yemek) || 0) + '"></label>' +
      '<label>Toplam su stoğu (0 = takip yok)<input type="number" min="0" id="s-ssu" value="' + (+((s.stock || {}).su) || 0) + '"></label><label>Toplam yemek stoğu<input type="number" min="0" id="s-sye" value="' + (+((s.stock || {}).yemek) || 0) + '"></label>' +
      '<label class="full">Oturumlar (her satır bir oturum)<textarea id="s-ses" rows="3">' + esc(lines(s.sessions, function (x) { return x.name; })) + '</textarea></label>' +
      '<label class="full">Zarf / materyal kalemleri<textarea id="s-kit" rows="3">' + esc(lines(s.kitItems, function (x) { return x.name; })) + '</textarea></label>' +
      '<label class="full">Fotoğraf günleri<textarea id="s-days" rows="2">' + esc(lines(s.photoDays, function (x) { return x; })) + '</textarea></label>' +
      '<label class="full">Özel günler (GG.AA | başlık)<textarea id="s-spec" rows="2" placeholder="10.11 | Atatürk\'ü Anma Günü">' + esc(lines(s.specialDays, function (x) { var m = String(x.date).split("-"); return m[1] + "." + m[0] + " | " + x.title; })) + '</textarea></label>' +
      '<label class="full">Gelen sayısına göre kurallar (sayı | ödül)<textarea id="s-rules" rows="3" placeholder="100 | 100. gelen katılımcıya sürpriz hediye">' + esc(lines(s.rules, function (x) { return x.at + " | " + x.text; })) + '</textarea></label>' +
      '<button class="btn">Kaydet</button></form>' + resetHtml();
    function slug(t, i) { return lower(t).replace(/[^a-z0-9ğüşıöç]+/g, "-").replace(/^-|-$/g, "") || ("k" + i); }
    // Var olan kalemlerin kimliği korunur (yoksa yoklama/teslim kayıtları kopar)
    function keepIds(names, old) {
      var byName = {}, used = {}; (old || []).forEach(function (x) { byName[lower(x.name)] = x.id; });
      return names.map(function (n, i) { var id = byName[lower(n)] || slug(n, i); while (used[id]) id += "-" + i; used[id] = 1; return { id: id, name: n }; });
    }
    $("#s-form", el).onsubmit = function (e) {
      e.preventDefault();
      var appsN = {}; $$("[data-app]", el).forEach(function (c) { appsN[c.getAttribute("data-app")] = c.checked; });
      var ls = function (id) { return $(id).value.split("\n").map(function (x) { return x.trim(); }).filter(Boolean); };
      var data = {
        apps: appsN, showCommittees: $("#s-com").checked,
        quota: { su: Math.max(0, parseInt($("#s-qsu").value, 10) || 0), yemek: Math.max(0, parseInt($("#s-qye").value, 10) || 0) },
        stock: { su: Math.max(0, parseInt($("#s-ssu").value, 10) || 0), yemek: Math.max(0, parseInt($("#s-sye").value, 10) || 0) },
        sessions: keepIds(ls("#s-ses"), s.sessions),
        kitItems: keepIds(ls("#s-kit"), s.kitItems),
        photoDays: ls("#s-days"),
        specialDays: ls("#s-spec").map(function (l) { var p = l.split("|"), d = (p[0] || "").trim().match(/^(\d{1,2})[.\-/](\d{1,2})$/); return d ? { date: String(d[2]).padStart(2, "0") + "-" + String(d[1]).padStart(2, "0"), title: (p[1] || "").trim() } : null; }).filter(Boolean),
        rules: ls("#s-rules").map(function (l) { var p = l.split("|"); return { at: parseInt(p[0], 10), text: (p[1] || "").trim() }; }).filter(function (r) { return r.at > 0 && r.text; }).sort(function (a, b) { return a.at - b.at; }),
        updatedAt: DB.now(), updatedBy: me.email
      };
      DB.set("settings", "event", data, false).then(function () { toast("Ayarlar kaydedildi."); }).catch(fail);
    };
    bindResets(el);
  };

  /* ======================= GİRİŞ ======================= */
  function loginScreen(msg) {
    root.innerHTML = '<div class="a-login panel"><img src="assets/img/logo-400-v2.webp" alt="" width="84" height="84"><p class="eyebrow">Zül Yükseliş Çalıştayı</p><h1>Yetkili paneli</h1>' +
      '<p class="muted">Genel Koordinasyon, departman kaptanları, güvenlik ve ikram ekibi için. Yetkin olan Google hesabınla giriş yap.</p>' +
      (msg ? '<div class="alert show" role="alert">' + esc(msg) + '</div>' : '') +
      '<button class="btn auth-google" id="pg">Google ile giriş yap</button><a class="muted a-back" href="index.html">← Siteye dön</a></div>';
    $("#pg").onclick = function () {
      var gp = new F.au.GoogleAuthProvider(); gp.setCustomParameters({ prompt: "select_account" });
      F.au.signInWithPopup(F.auth, gp).catch(function (e) {
        if (e && (e.code === "auth/popup-blocked" || e.code === "auth/operation-not-supported-in-this-environment")) return F.au.signInWithRedirect(F.auth, gp);
        if (e && e.code !== "auth/popup-closed-by-user" && e.code !== "auth/cancelled-popup-request") loginScreen("Giriş başarısız (" + e.code + ").");
      });
    };
  }
  function start(user, r) {
    me = { email: lower(user.email), name: (r && r.name) || user.displayName || user.email, uid: user.uid };
    role = r;
    shell(); subscribe();
  }
  function loading(t) { root.innerHTML = '<div class="a-loading"><div class="loader-mark"></div><p class="muted">' + esc(t || "Yükleniyor…") + '</p></div>'; }

  document.addEventListener("DOMContentLoaded", function () {
    root = $("#panel"); if (!root) return;
    if (demo) {
      DB = YYPanelDB.demo(window.YYPanelSeed);
      settings = YYmerge(C.defaults || {}, {});
      var as = new URLSearchParams(location.search).get("as");
      (as ? DB.get("roles", as) : Promise.resolve(null)).then(function (r) {
        if (r) start({ email: as, displayName: r.name || as, uid: "demo-" + as }, r);
        else start({ email: "onizleme@ornek.com", displayName: "Önizleme GK", uid: "demo-gk" }, { role: "GK", dept: "Genel Koordinasyon", name: "Önizleme GK" });
      });
      return;
    }
    loading("Oturum kontrol ediliyor…");
    YYfb().then(function (f) {
      F = f; DB = YYPanelDB.fire(F);
      F.au.onAuthStateChanged(F.auth, function (u) {
        if (!u) { loginScreen(); return; }
        var provider = (u.providerData[0] || {}).providerId;
        if (provider !== "google.com") { F.au.signOut(F.auth); loginScreen("Yetkili paneline yalnızca Google hesabıyla girilir."); return; }
        var em = lower(u.email);
        if ((A.superAdmins || []).map(lower).indexOf(em) > -1) { start(u, { role: "GK", dept: "Genel Koordinasyon", name: u.displayName }); return; }
        loading("Yetki kontrol ediliyor…");
        DB.get("roles", em).then(function (r) {
          if (!r || !ROLE_NAMES[r.role]) { F.au.signOut(F.auth); loginScreen(u.email + " hesabının panel yetkisi yok. Genel Koordinasyon'dan yetki iste."); return; }
          start(u, r);
        }).catch(function (e) { loginScreen("Yetki okunamadı (" + (e && e.code) + ")."); });
      });
    }).catch(function () { root.innerHTML = '<div class="a-login panel"><h1>Firebase yüklenemedi</h1><p class="muted">Bağlantını kontrol et.</p><button class="btn" onclick="location.reload()">Yenile</button></div>'; });
  });
})();
