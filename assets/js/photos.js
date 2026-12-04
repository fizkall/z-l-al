/* Fotoğraflar — filtreleme (gün / oturum / komite / etiket) ve cihazda yüz eşleştirme.
   Selfie ve yüz verileri hiçbir yere gönderilmez ya da kaydedilmez: eşleştirme
   tamamen tarayıcıda, sayfa açıkken yapılır (face-api, siteye gömülü). */
(function () {
  "use strict";
  var C = window.YY, esc = function (s) { return window.YYesc(s); };
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var box, F = null, S = {}, photos = [], filt = { day: "", session: "", committee: "", q: "" }, matches = null, faceapi = null, cancel = false;
  var VENDOR = "assets/vendor/face-api/";

  function filtered() {
    var q = filt.q.toLocaleLowerCase("tr-TR");
    return photos.filter(function (p) {
      if (filt.day && p.day !== filt.day) return false;
      if (filt.session && p.session !== filt.session) return false;
      if (filt.committee && p.committee !== filt.committee) return false;
      if (q && (p.tags || []).join(" ").toLocaleLowerCase("tr-TR").indexOf(q) < 0) return false;
      if (matches && !matches[p.id]) return false;
      return true;
    }).sort(function (a, b) { return matches ? matches[a.id] - matches[b.id] : 0; });
  }
  function opts(list, cur, label) { return '<option value="">' + label + '</option>' + list.map(function (x) { return '<option' + (x === cur ? " selected" : "") + '>' + esc(x) + '</option>'; }).join(""); }

  function render() {
    var list = filtered(), days = S.photoDays || [], ses = (S.sessions || []).map(function (s) { return s.name; }), coms = C.committees.map(function (c) { return c.name; });
    box.innerHTML =
      '<section class="ph-face panel"><div><p class="eyebrow">Yüz eşleştirme</p><h2 class="k-h">Kendi fotoğraflarını bul</h2>' +
      '<p class="muted">Bir selfie seç; yüzün yalnızca bu cihazda, sayfa açıkken fotoğraflarla karşılaştırılır. Selfie ve yüz verisi hiçbir yere yüklenmez ya da kaydedilmez.</p>' +
      '<label class="check"><input type="checkbox" id="ph-consent"><span>Yüz eşleştirme için fotoğrafımın bu cihazda işlenmesine açık rıza veriyorum (KVKK m.6). Rızamı sayfayı kapatarak dilediğim an geri alabilirim.</span></label>' +
      '<div class="ph-row"><label class="btn ghost ph-file" aria-disabled="true"><input type="file" id="ph-selfie" accept="image/*" capture="user" disabled>Selfie seç</label>' +
      (matches ? '<button class="btn sm ghost" id="ph-clear">Eşleştirmeyi temizle (' + Object.keys(matches).length + ' fotoğraf)</button>' : '') + '</div>' +
      '<div class="p-prog" id="ph-prog" hidden><i></i></div><p class="muted" id="ph-status" aria-live="polite"></p></div></section>' +
      '<div class="a-tools ph-filters"><select id="ph-day" aria-label="Gün">' + opts(days, filt.day, "Tüm günler") + '</select><select id="ph-ses" aria-label="Oturum">' + opts(ses, filt.session, "Tüm oturumlar") + '</select>' +
      '<select id="ph-com" aria-label="Komite">' + opts(coms, filt.committee, "Tüm komiteler") + '</select><input type="search" id="ph-q" placeholder="Etiket ara" value="' + esc(filt.q) + '" aria-label="Etiket ara"></div>' +
      '<p class="muted">' + list.length + ' fotoğraf' + (matches ? ' · eşleşenler önce' : '') + '</p>' +
      (list.length ? '<ul class="f-grid ph-grid">' + list.map(function (p) { return '<li><button type="button" data-id="' + esc(p.id) + '" aria-label="Fotoğrafı aç"><img src="' + p.thumb + '" alt="' + esc([p.day, p.session, p.committee].filter(Boolean).join(" · ")) + '" loading="lazy"></button><span>' + esc([p.day, p.committee].filter(Boolean).join(" · ")) + '</span></li>'; }).join("") + '</ul>'
        : '<div class="panel" style="text-align:center"><p class="muted">' + (photos.length ? "Bu filtrede fotoğraf yok." : "Henüz fotoğraf yüklenmedi. Etkinlikten sonra burada olacak.") + '</p></div>');
    var cons = $("#ph-consent"), file = $("#ph-selfie");
    cons.onchange = function () { file.disabled = !cons.checked; file.parentNode.setAttribute("aria-disabled", !cons.checked); };
    file.onchange = function () { if (file.files[0]) runMatch(file.files[0]); };
    var cl = $("#ph-clear"); if (cl) cl.onclick = function () { matches = null; render(); };
    $("#ph-day").onchange = function (e) { filt.day = e.target.value; render(); };
    $("#ph-ses").onchange = function (e) { filt.session = e.target.value; render(); };
    $("#ph-com").onchange = function (e) { filt.committee = e.target.value; render(); };
    $("#ph-q").onchange = function (e) { filt.q = e.target.value; render(); };
    $$(".ph-grid [data-id]").forEach(function (b) { b.onclick = function () { lightbox(b.getAttribute("data-id")); }; });
  }

  function full(id) { return F.fs.getDoc(F.fs.doc(F.db, "photoFull", id)).then(function (d) { return d.exists() ? d.data().data : null; }); }
  function lightbox(id) {
    var p = photos.filter(function (x) { return x.id === id; })[0];
    var o = document.createElement("div"); o.className = "sheet-wrap ph-lb"; o.setAttribute("role", "dialog"); o.setAttribute("aria-modal", "true"); o.setAttribute("aria-label", "Fotoğraf");
    o.innerHTML = '<div class="ph-lb-in"><button class="scan-x" aria-label="Kapat">×</button><img src="' + p.thumb + '" alt=""><div class="ph-lb-bar"><span>' + esc([p.day, p.session, p.committee].filter(Boolean).join(" · ")) + '</span><a class="btn sm" id="ph-dl" download="zulcal27-' + esc(id) + '.jpg" href="#">İndir</a></div></div>';
    document.body.appendChild(o);
    var close = function () { o.remove(); };
    $(".scan-x", o).onclick = close; o.addEventListener("click", function (e) { if (e.target === o) close(); });
    full(id).then(function (src) { if (src) { $("img", o).src = src; $("#ph-dl", o).href = src; } }).catch(function () {});
  }

  /* ---------- Yüz eşleştirme ---------- */
  function loadFaceApi(status) {
    if (faceapi) return Promise.resolve(faceapi);
    status("Yüz tanıma modeli yükleniyor (yalnızca ilk seferde, ~7 MB)…");
    return import("./../vendor/face-api/face-api.esm.js").then(function (m) {
      faceapi = m.default || m;
      var url = VENDOR + "model";
      return Promise.all([faceapi.nets.tinyFaceDetector.loadFromUri(url), faceapi.nets.faceLandmark68TinyNet.loadFromUri(url), faceapi.nets.faceRecognitionNet.loadFromUri(url)]).then(function () { return faceapi; });
    });
  }
  function imgFrom(src) { return new Promise(function (res, rej) { var i = new Image(); i.onload = function () { res(i); }; i.onerror = rej; i.src = src; }); }
  function runMatch(file) {
    var st = $("#ph-status"), prog = $("#ph-prog"), bar = $("#ph-prog i");
    var status = function (t) { st.textContent = t; };
    var list = photos.filter(function (p) { return (!filt.day || p.day === filt.day) && (!filt.session || p.session === filt.session) && (!filt.committee || p.committee === filt.committee); });
    if (!list.length) { status("Taranacak fotoğraf yok."); return; }
    cancel = false; prog.hidden = false; bar.style.width = "0%";
    var opt;
    loadFaceApi(status).then(function (fa) {
      opt = new fa.TinyFaceDetectorOptions({ inputSize: 416, scoreThreshold: 0.45 });
      status("Selfie inceleniyor…");
      return imgFrom(URL.createObjectURL(file)).then(function (img) { return fa.detectSingleFace(img, opt).withFaceLandmarks(true).withFaceDescriptor(); });
    }).then(function (me) {
      if (!me) { status("Selfie'de yüz bulunamadı. Yüzünün net göründüğü, aydınlık bir fotoğraf dene."); prog.hidden = true; return; }
      var found = {}, i = 0;
      status("0 / " + list.length + " fotoğraf tarandı…");
      var stop = document.createElement("button"); stop.className = "btn sm ghost"; stop.textContent = "Durdur"; stop.onclick = function () { cancel = true; }; st.after(stop);
      return (function next() {
        if (cancel || i >= list.length) {
          stop.remove(); prog.hidden = true; matches = found; var n = Object.keys(found).length;
          render(); $("#ph-status").textContent = n ? n + " fotoğrafta seni bulduk." : "Eşleşme bulunamadı. Farklı bir selfie deneyebilirsin."; return;
        }
        var p = list[i++];
        return full(p.id).then(function (src) { return src ? imgFrom(src) : null; }).then(function (img) {
          if (!img) return null; return faceapi.detectAllFaces(img, opt).withFaceLandmarks(true).withFaceDescriptors();
        }).then(function (faces) {
          (faces || []).forEach(function (f) { var d = faceapi.euclideanDistance(me.descriptor, f.descriptor); if (d < 0.5 && (!(p.id in found) || d < found[p.id])) found[p.id] = d; });
        }).catch(function () {}).then(function () { bar.style.width = Math.round(i / list.length * 100) + "%"; status(i + " / " + list.length + " fotoğraf tarandı · " + Object.keys(found).length + " eşleşme"); return next(); });
      })();
    }).catch(function (e) { console.warn(e); status("Yüz eşleştirme başlatılamadı. Sayfayı yenileyip tekrar dene."); prog.hidden = true; });
  }

  function load(user) {
    if (!window.YYfbReady) { photos = []; render(); return; }
    YYfb().then(function (f) {
      F = f;
      return F.fs.getDocs(F.fs.query(F.fs.collection(F.db, "photos"), F.fs.orderBy("at", "desc"), F.fs.limit(400)));
    }).then(function (qs) { photos = []; qs.forEach(function (d) { var x = d.data(); x.id = d.id; photos.push(x); }); render(); })
      .catch(function (e) { box.innerHTML = '<div class="panel"><p class="muted">Fotoğraflar yüklenemedi (' + esc(e && e.code) + ').</p></div>'; });
  }

  document.addEventListener("DOMContentLoaded", function () {
    box = $("#photos"); if (!box) return;
    var handled = null;
    function onAuth(e) {
      if (!e.detail || !e.detail.ready) { box.hidden = true; handled = null; return; }
      if (handled === e.detail.user.uid) return; handled = e.detail.user.uid;
      box.hidden = false; box.innerHTML = '<div class="panel" style="text-align:center;padding:40px"><div class="loader-mark" style="margin:0 auto 14px"></div><p class="muted">Fotoğraflar yükleniyor…</p></div>';
      YYsettings().then(function (st) { S = st; load(e.detail.user); });
    }
    document.addEventListener("yy-auth", onAuth);
    if (window.YYauth && YYauth.user) onAuth({ detail: { ready: true, user: YYauth.user } });
  });
})();
