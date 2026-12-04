/* Dijital kimlik — katılımcının Zül kodu, başvuru durumu, alan girişi,
   su/yemek hakkı, zarf/materyal teslimi, oturum yoklaması, ödülleri ve görevi. */
(function () {
  "use strict";
  var C = window.YY, esc = function (s) { return window.YYesc(s); };
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var ST = { "Yeni": "Değerlendiriliyor", "İnceleniyor": "Değerlendiriliyor", "Kısa liste": "Kısa listede", "Kabul": "Kabul edildi", "Ret": "Olumsuz" };
  var TYPE = { moderator: "Moderatör", akas: "AKAS", delege: "Delege", ekip: "Ekip" };
  var box, P = null, S = {}, live = { apps: {}, presence: null, usage: null, checks: null, prizes: [], role: null }, unsub = [];

  function hhmm(ms) { return ms ? new Date(ms).toLocaleString("tr-TR", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) : ""; }
  function ms(v) { return v && v.toMillis ? v.toMillis() : v; }

  function render() {
    if (!P) {
      box.innerHTML = '<div class="panel" style="text-align:center"><h2 class="k-h">Henüz kaydın yok</h2><p class="muted">Dijital kimliğin ve 8 haneli Zül kodun, başvurunu tamamladığında otomatik oluşturulur.</p>' +
        '<div class="cta-row"><a class="btn" href="index.html#basvuru">Başvurulara git</a></div>' + outHtml() + '</div>';
      bindOut(); return;
    }
    var q = S.quota || {}, u = live.usage || {}, pr = live.presence || {}, ch = live.checks || {};
    var kits = S.kitItems || [], ses = S.sessions || [];
    var types = (P.types || []).map(function (t) { return TYPE[t] || t; }).join(" · ");
    var apps = Object.keys(live.apps).map(function (t) { var a = live.apps[t]; return '<span class="tag ' + (a.status === "Kabul" ? "in" : a.status === "Ret" ? "zero" : "") + '">' + esc(TYPE[t] || t) + ': ' + esc(ST[a.status] || a.status) + '</span>'; }).join("");
    var suL = Math.max(0, (q.su || 0) - (+u.su || 0)), yeL = Math.max(0, (q.yemek || 0) - (+u.yemek || 0));
    box.innerHTML =
      '<article class="idcard" aria-label="Dijital kimlik kartı">' +
      '<div class="id-top"><img src="assets/img/logo-400-v2.webp" alt="" width="38" height="38"><span>Zül Yükseliş Çalıştayı<em class="script">2027</em></span></div>' +
      '<div class="id-code">' + YYCode.svg(P.code, { size: 240 }) + '<div class="id-num" aria-label="Kod">' + esc(YYCode.format(P.code)) + '</div></div>' +
      '<h2 class="id-name">' + esc(P.name) + '</h2><p class="id-meta">' + esc(types) + (P.committee ? ' · ' + esc(P.committee) : '') + '</p>' +
      '<div class="id-state ' + (pr.inside ? "in" : "") + '">' + (pr.inside ? "Alandasın · giriş " + esc(hhmm(ms(pr.lastIn))) : pr.firstIn ? "Alandan çıkış yapıldı · " + esc(hhmm(ms(pr.lastOut))) : "Henüz alana giriş yapılmadı") + '</div>' +
      '</article>' +
      '<div class="id-actions"><button class="btn" id="id-png">Kartı indir</button><button class="btn ghost" id="id-full">Tam ekran göster</button></div>' +
      '<p class="muted id-tip">Girişte ve dağıtımda kodu okuturken ekran parlaklığını artır. Kod okunmazsa görevliye 8 haneli numarayı söyleyebilirsin.</p>' +
      '<section class="id-sec"><h3>Başvuru durumu</h3><div class="pc-tags">' + (apps || '<span class="muted">—</span>') + '</div></section>' +
      ((q.su || q.yemek) ? '<section class="id-sec"><h3>Su & yemek hakkın</h3><div class="id-q">' +
        (q.su ? '<div><b>' + suL + '</b><span>/ ' + q.su + ' su</span></div>' : '') + (q.yemek ? '<div><b>' + yeL + '</b><span>/ ' + q.yemek + ' yemek</span></div>' : '') + '</div></section>' : '') +
      (kits.length ? '<section class="id-sec"><h3>Zarf & materyal teslimi</h3><ul class="id-list">' + kits.map(function (k) { var on = ch.kit && ch.kit[k.id]; return '<li class="' + (on ? "ok" : "") + '">' + (on ? "✓" : "○") + ' ' + esc(k.name) + '<small>' + (on ? "teslim edildi" : "bekliyor") + '</small></li>'; }).join("") + '</ul></section>' : '') +
      (ses.length ? '<section class="id-sec"><h3>Oturum yoklaması</h3><ul class="id-list">' + ses.map(function (s) { var on = ch.sessions && ch.sessions[s.id]; return '<li class="' + (on ? "ok" : "") + '">' + (on ? "✓" : "○") + ' ' + esc(s.name) + '<small>' + (on ? "katıldın" : "—") + '</small></li>'; }).join("") + '</ul></section>' : '') +
      (live.prizes.length ? '<section class="id-sec"><h3>Ödüllerin</h3><ul class="id-list">' + live.prizes.map(function (x) { return '<li class="ok">★ ' + esc(x.title) + (x.value ? ' <code>' + esc(x.value) + '</code> <button class="a-link" data-copy="' + esc(x.value) + '">Kopyala</button>' : '') + '</li>'; }).join("") + '</ul></section>' : '') +
      (live.role ? '<section class="id-sec"><h3>Görevin</h3><p><b>' + esc((C.roles || {})[live.role.role] || live.role.role) + '</b>' + (live.role.dept ? ' · ' + esc(live.role.dept) : '') + (live.role.task ? '<br>' + esc(live.role.task) : '') + '</p><a class="btn sm ghost" href="panel.html">Yetkili paneline git</a></section>' : '') +
      outHtml();
    $("#id-png").onclick = function () {
      YYCode.png(P.code, 720, P.name).then(function (blob) {
        var a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = "zulcal27-kod-" + P.code + ".png"; document.body.appendChild(a); a.click(); a.remove();
      });
    };
    $("#id-full").onclick = function () {
      var o = document.createElement("div"); o.className = "id-fs"; o.setAttribute("role", "dialog"); o.setAttribute("aria-label", "Kod tam ekran");
      o.innerHTML = YYCode.svg(P.code, { size: Math.min(window.innerWidth, window.innerHeight) * 0.82 }) + '<div class="id-num">' + esc(YYCode.format(P.code)) + '</div><p>Kapatmak için dokun</p>';
      o.onclick = function () { o.remove(); if (document.fullscreenElement) document.exitFullscreen().catch(function () {}); };
      document.body.appendChild(o);
      if (o.requestFullscreen) o.requestFullscreen().catch(function () {});
    };
    $$("[data-copy]").forEach(function (b) { b.onclick = function () { (navigator.clipboard ? navigator.clipboard.writeText(b.getAttribute("data-copy")) : Promise.reject()).then(function () { b.textContent = "Kopyalandı"; }).catch(function () {}); }; });
    bindOut();
  }
  function outHtml() {
    var u = window.YYauth && YYauth.user, em = u && u.email;
    return '<div class="id-out-box">' + (em ? '<p class="muted">Giriş yapılan hesap: <b>' + esc(em) + '</b></p>' : '') + '<button type="button" class="btn ghost" id="id-out">Hesabımdan çık</button></div>';
  }
  function bindOut() {
    var b = $("#id-out"); if (!b) return;
    b.onclick = function () { b.disabled = true; b.textContent = "Çıkış yapılıyor…"; if (window.YYauth) YYauth.signOut(); else location.reload(); };
  }

  function loadReal(user) {
    YYfb().then(function (F) {
      var fs = F.fs, db = F.db, uid = user.uid;
      fs.getDoc(fs.doc(db, "participants", uid)).then(function (s) {
        P = s.exists() ? s.data() : null; render();
        if (!P) return;
        (P.types || ["moderator", "akas", "delege"]).forEach(function (t) {
          fs.getDoc(fs.doc(db, "applications", t + "_" + uid)).then(function (a) { if (a.exists()) { live.apps[t] = a.data(); render(); } }).catch(function () {});
        });
        var sub = function (col, key) { unsub.push(fs.onSnapshot(fs.doc(db, col, uid), function (d) { live[key] = d.exists() ? d.data() : null; render(); }, function () {})); };
        sub("presence", "presence"); sub("usage", "usage"); sub("checks", "checks");
        unsub.push(fs.onSnapshot(fs.query(fs.collection(db, "prizes"), fs.where("uid", "==", uid)), function (qs) { live.prizes = []; qs.forEach(function (d) { live.prizes.push(d.data()); }); render(); }, function () {}));
        if (user.provider === "google.com" && user.email) fs.getDoc(fs.doc(db, "roles", user.email.toLowerCase())).then(function (r) { if (r.exists()) { live.role = r.data(); render(); } }).catch(function () {});
      }).catch(function (e) { box.innerHTML = '<div class="panel"><p class="muted">Kimlik yüklenemedi (' + esc(e && e.code) + ').</p></div>'; });
    });
  }
  function loadDemo() {
    try { P = JSON.parse(localStorage.getItem("yy-demo-participant") || "null"); } catch (e) { P = null; }
    if (P) { (P.types || []).forEach(function (t) { live.apps[t] = { status: "Yeni" }; }); live.presence = null; }
    render();
  }

  document.addEventListener("DOMContentLoaded", function () {
    box = $("#kimlik"); if (!box) return;
    var handled = null;
    function onAuth(e) {
      if (!e.detail || !e.detail.ready) { box.hidden = true; handled = null; return; }
      if (handled === e.detail.user.uid) return; handled = e.detail.user.uid;
      box.hidden = false; box.innerHTML = '<div class="panel" style="text-align:center;padding:40px"><div class="loader-mark" style="margin:0 auto 14px"></div><p class="muted">Kimliğin hazırlanıyor…</p></div>';
      YYsettings().then(function (st) { S = st; if (window.YYfbReady) loadReal(e.detail.user); else loadDemo(); });
    }
    document.addEventListener("yy-auth", onAuth);
    if (window.YYauth && YYauth.user) onAuth({ detail: { ready: true, user: YYauth.user } });
  });
})();
