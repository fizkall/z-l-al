/* Firebase Authentication — başvurudan önce e-posta/şifre ya da Google ile giriş.
   config.js → auth.firebase alanı boşsa ÖNİZLEME modunda çalışır (giriş simüle edilir). */
(function () {
  "use strict";
  var C = window.YY, A = C.auth || {};
  if (!A.required) return;
  var esc = function (s) { return window.YYesc ? YYesc(s) : String(s); };
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var demo = !window.YYfbReady;
  var fb = null, gate, mode = "login";

  function emit(user) {
    window.YYauth.user = user;
    document.dispatchEvent(new CustomEvent("yy-auth", { detail: { ready: !!user, user: user } }));
  }
  window.YYauth = { user: null, getToken: function () { return Promise.resolve(""); }, signOut: function () {} };

  var ERR = {
    "auth/invalid-email": "E-posta adresi geçersiz.",
    "auth/missing-password": "Şifre gir.",
    "auth/weak-password": "Şifre en az 6 karakter olmalı.",
    "auth/email-already-in-use": "Bu e-postayla zaten bir hesap var. “Giriş yap” sekmesini kullan.",
    "auth/invalid-credential": "E-posta ya da şifre hatalı.",
    "auth/wrong-password": "E-posta ya da şifre hatalı.",
    "auth/user-not-found": "Bu e-postayla kayıtlı hesap yok. “Kayıt ol” sekmesini kullan.",
    "auth/too-many-requests": "Çok fazla deneme yapıldı. Biraz bekleyip tekrar dene.",
    "auth/popup-closed-by-user": "Google penceresi kapatıldı.",
    "auth/cancelled-popup-request": "Google penceresi kapatıldı.",
    "auth/popup-blocked": "Tarayıcı açılır pencereyi engelledi. Tekrar dene.",
    "auth/account-exists-with-different-credential": "Bu e-posta başka bir giriş yöntemiyle kayıtlı. E-posta/şifre ile dene.",
    "auth/network-request-failed": "Bağlantı sorunu. İnternetini kontrol et.",
    "auth/unauthorized-domain": "Bu alan adı Firebase'de yetkilendirilmemiş (yönetici: Authorized domains)."
  };
  function msg(e) { return ERR[e && e.code] || "Bir hata oluştu" + (e && e.code ? " (" + e.code + ")" : "") + "."; }
  var inApp = /Instagram|FBAN|FBAV|FB_IAB|Line\/|TikTok|musical_ly|Snapchat|Twitter/i.test(navigator.userAgent || "");

  /* ---------------- Arayüz ---------------- */
  var G_ICON = '<svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>';
  function renderGate(state) {
    if (!gate) return;
    gate.hidden = false;
    if (state === "loading") { gate.innerHTML = '<div class="panel auth-panel" style="text-align:center;padding:50px"><div class="loader-mark" style="margin:0 auto 16px"></div><p class="muted">Oturum kontrol ediliyor…</p></div>'; return; }
    if (state && state.verify) {
      gate.innerHTML = '<div class="panel auth-panel"><h2>E-postanı doğrula</h2><p class="muted"><b>' + esc(state.email) + '</b> adresine bir doğrulama bağlantısı gönderdik. Bağlantıya tıkladıktan sonra aşağıdaki butona bas. (Gereksiz/Spam klasörünü de kontrol et.)</p>' +
        '<div class="auth-err" role="alert"></div><div class="auth-row"><button class="btn" id="au-verified">Doğruladım, devam et</button><button class="btn ghost" id="au-resend">Tekrar gönder</button></div><button class="a-link" id="au-out" style="margin-top:14px">Farklı hesapla giriş yap</button></div>';
      $("#au-verified").onclick = function () { fb.reload(); };
      $("#au-resend").onclick = function () { fb.resend().then(function () { info("Doğrulama e-postası tekrar gönderildi."); }, function (e) { err(msg(e)); }); };
      $("#au-out").onclick = function () { fb.signOut(); };
      return;
    }
    var signup = mode === "signup";
    gate.innerHTML = '<div class="panel auth-panel">' +
      (demo ? '<div class="notice"><b>Önizleme modu:</b> Firebase henüz bağlı değil. Giriş simüle edilir; gerçek sitede Google ve e-posta ile giriş çalışır.</div>' : '') +
      '<p class="eyebrow">' + esc(gate.getAttribute("data-eyebrow") || "Adım 0") + '</p><h2>' + esc(gate.getAttribute("data-title") || "Başvurmak için giriş yap") + '</h2><p class="muted">' + esc(gate.getAttribute("data-sub") || "Başvurunu hesabına bağlıyoruz; böylece taslağın kaybolmaz ve her hesap bir kez başvurabilir.") + '</p>' +
      (inApp ? '<div class="notice"><b>Instagram/uygulama içi tarayıcıdasın.</b> Google ile giriş burada çalışmayabilir. Sağ üstteki ⋯ menüsünden “Tarayıcıda aç”ı seç ya da e-posta ile devam et.</div>' : '') +
      '<button class="btn auth-google" id="au-google">' + G_ICON + ' Google ile devam et</button>' +
      '<div class="auth-or"><span>ya da e-posta ile</span></div>' +
      '<div class="auth-tabs" role="tablist"><button role="tab" aria-selected="' + !signup + '" class="' + (signup ? "" : "on") + '" data-m="login">Giriş yap</button><button role="tab" aria-selected="' + signup + '" class="' + (signup ? "on" : "") + '" data-m="signup">Kayıt ol</button></div>' +
      '<form id="au-form" novalidate class="auth-form">' +
      (signup ? '<label for="au-name">Ad Soyad</label><input id="au-name" type="text" autocomplete="name" required>' : '') +
      '<label for="au-email">E-posta</label><input id="au-email" type="email" autocomplete="email" required>' +
      '<label for="au-pw">Şifre</label><div class="pw-wrap"><input id="au-pw" type="password" autocomplete="' + (signup ? "new-password" : "current-password") + '" minlength="6" required><button type="button" class="pw-toggle" aria-pressed="false">Göster</button></div>' +
      (signup ? '<small class="muted">En az 6 karakter.' + (A.requireEmailVerification ? " Kayıttan sonra e-postana bir doğrulama bağlantısı gelecek." : "") + '</small>' : '<button type="button" class="a-link" id="au-forgot" style="align-self:flex-start">Şifremi unuttum</button>') +
      '<div class="auth-err" role="alert"></div>' +
      '<button class="btn" type="submit">' + (signup ? "Hesap oluştur" : "Giriş yap") + '</button></form></div>';
    var pt = $(".pw-toggle", gate); if (pt) pt.onclick = function () { var i = $("#au-pw"), sh = i.type === "password"; i.type = sh ? "text" : "password"; pt.textContent = sh ? "Gizle" : "Göster"; pt.setAttribute("aria-pressed", sh); };
    gate.querySelectorAll(".auth-tabs button").forEach(function (b) { b.onclick = function () { mode = b.getAttribute("data-m"); renderGate(); }; });
    $("#au-google").onclick = function () { busy(true); fb.google().catch(function (e) { busy(false); err(msg(e)); }); };
    var fg = $("#au-forgot"); if (fg) fg.onclick = function () {
      var em = $("#au-email").value.trim(); if (!em) { err("Önce e-posta adresini yaz."); return; }
      fb.reset(em).then(function () { info("Şifre sıfırlama bağlantısı " + em + " adresine gönderildi."); }, function (e) { err(msg(e)); });
    };
    $("#au-form").onsubmit = function (e) {
      e.preventDefault();
      var em = $("#au-email").value.trim(), pw = $("#au-pw").value, nm = signup ? $("#au-name").value.trim() : "";
      if (signup && nm.split(/\s+/).length < 2) { err("Adını ve soyadını yaz."); return; }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(em)) { err("Geçerli bir e-posta adresi gir."); return; }
      if (pw.length < 6) { err("Şifre en az 6 karakter olmalı."); return; }
      busy(true);
      (signup ? fb.signup(em, pw, nm) : fb.login(em, pw)).catch(function (x) { busy(false); err(msg(x)); });
    };
  }
  function err(t) { var e = gate && $(".auth-err", gate); if (e) { e.textContent = t; e.className = "auth-err show"; } }
  function info(t) { var e = gate && $(".auth-err", gate); if (e) { e.textContent = t; e.className = "auth-err show info"; } }
  function busy(on) { if (!gate) return; gate.querySelectorAll("button,input").forEach(function (x) { x.disabled = on; }); }

  function userObj(u, provider) { return { uid: u.uid, email: u.email, displayName: u.displayName || "", provider: provider || ((u.providerData && u.providerData[0] && u.providerData[0].providerId) || "password") }; }

  /* ---------------- Önizleme (Firebase'siz) ---------------- */
  function demoBackend() {
    var key = "yy-demo-auth";
    var get = function () { try { return JSON.parse(sessionStorage.getItem(key) || "null"); } catch (e) { return null; } };
    var set = function (u) { try { sessionStorage.setItem(key, u ? JSON.stringify(u) : ""); } catch (e) {} };
    var fake = function (email, name, prov) { var u = { uid: "demo-" + email.replace(/\W/g, ""), email: email, displayName: name || "", provider: prov }; set(u); setTimeout(function () { gate.hidden = true; emit(u); }, 500); return Promise.resolve(); };
    fb = {
      google: function () { return fake("onizleme.google@ornek.com", "Önizleme Kullanıcısı", "google.com"); },
      login: function (e) { return fake(e, "", "password"); },
      signup: function (e, p, n) { return fake(e, n, "password"); },
      reset: function () { return Promise.resolve(); }, resend: function () { return Promise.resolve(); }, reload: function () {},
      signOut: function () { set(null); location.reload(); }
    };
    window.YYauth.signOut = fb.signOut;
    var u = get(); if (u) { gate.hidden = true; emit(u); } else renderGate();
  }

  /* Siteye giriş yapan herkesi users/{uid} altında kaydeder (panel → Kayıtlılar). Oturum başına bir kez. */
  function register(F, u) {
    // Ban kontrolü (her girişte)
    F.fs.getDoc(F.fs.doc(F.db, "bans", u.uid)).then(function (s) {
      if (s.exists()) { if (window.YYban) YYban.show((s.data() || {}).reason || "1"); }
      else if (window.YYban) { try { if (localStorage.getItem("yy-banned")) YYban.clear(); } catch (e) {} }
    }).catch(function () {});
    try { if (sessionStorage.getItem("yy-reg-" + u.uid)) return; sessionStorage.setItem("yy-reg-" + u.uid, "1"); } catch (e) {}
    var fs = F.fs, ref = fs.doc(F.db, "users", u.uid);
    var prov = (u.providerData && u.providerData[0] && u.providerData[0].providerId) || "";
    var base = { name: u.displayName || "", lastLogin: fs.serverTimestamp(), page: location.pathname.slice(0, 80) };
    fs.getDoc(ref).then(function (s) {
      if (s.exists()) return fs.updateDoc(ref, base);
      return fs.setDoc(ref, { uid: u.uid, name: base.name, email: u.email || "", provider: prov, createdAt: fs.serverTimestamp(), lastLogin: base.lastLogin, page: base.page });
    }).catch(function () {});
  }

  /* ---------------- Firebase ---------------- */
  function realBackend() {
    renderGate("loading");
    YYfb().then(function (F) {
      var au = F.au, auth = F.auth;
      var gp = new au.GoogleAuthProvider(); gp.setCustomParameters({ prompt: "select_account" });
      fb = {
        google: function () { return au.signInWithPopup(auth, gp); },
        login: function (e, p) { return au.signInWithEmailAndPassword(auth, e, p); },
        signup: function (e, p, n) {
          return au.createUserWithEmailAndPassword(auth, e, p).then(function (c) {
            return au.updateProfile(c.user, { displayName: n }).then(function () {
              if (A.requireEmailVerification) return au.sendEmailVerification(c.user).then(function () { renderGate({ verify: true, email: e }); });
              emit(userObj(c.user));
            });
          });
        },
        reset: function (e) { return au.sendPasswordResetEmail(auth, e); },
        resend: function () { return au.sendEmailVerification(auth.currentUser); },
        reload: function () {
          var u = auth.currentUser; if (!u) return;
          u.reload().then(function () { if (auth.currentUser.emailVerified) { u.getIdToken(true).then(function () { gate.hidden = true; emit(userObj(auth.currentUser)); }); } else err("E-postan henüz doğrulanmamış görünüyor. Bağlantıya tıkladıktan sonra tekrar dene."); });
        },
        signOut: function () { au.signOut(auth).then(function () { location.reload(); }); }
      };
      window.YYauth.getToken = function () { return auth.currentUser ? auth.currentUser.getIdToken() : Promise.resolve(""); };
      window.YYauth.signOut = fb.signOut;
      au.onAuthStateChanged(auth, function (u) {
        if (!u) { renderGate(); return; }
        var isPw = u.providerData.some(function (p) { return p.providerId === "password"; }) && !u.providerData.some(function (p) { return p.providerId === "google.com"; });
        if (A.requireEmailVerification && isPw && !u.emailVerified) { renderGate({ verify: true, email: u.email }); return; }
        gate.hidden = true; emit(userObj(u)); register(F, u);
      });
    }).catch(function () {
      gate.innerHTML = '<div class="panel auth-panel"><h2>Giriş sistemi yüklenemedi</h2><p class="muted">Bağlantını kontrol edip sayfayı yenile. Reklam engelleyici kullanıyorsan bu site için kapatmayı dene.</p><button class="btn" onclick="location.reload()">Yenile</button></div>';
    });
  }

  document.addEventListener("DOMContentLoaded", function () {
    gate = $("#auth-gate"); if (!gate) return;
    var af = $("#app-form");
    if (af && af.getAttribute("data-form") === "ekip" && C.soon && C.soon.ekip) { gate.hidden = true; return; }   // çok yakında: giriş isteme
    if (demo) demoBackend(); else realBackend();
  });
})();
