/* Firebase yükleyici — Auth + Firestore (çevrimdışı kalıcı önbellek) + ortak yardımcılar.
   Firestore'un yerel kalıcı önbelleği sayesinde bağlantı koptuğunda yazma işlemleri
   cihazda kuyruğa alınır ve bağlantı gelince otomatik olarak senkronize edilir. */
(function () {
  "use strict";
  var C = window.YY || {};
  var cfg = (C.auth || {}).firebase || {};
  var SDK = "https://www.gstatic.com/firebasejs/10.12.2/";
  var p = null;
  window.YYfbReady = !!cfg.apiKey;
  window.YYfb = function () {
    if (!cfg.apiKey) return Promise.reject(new Error("firebase-config-missing"));
    if (p) return p;
    p = Promise.all([import(SDK + "firebase-app.js"), import(SDK + "firebase-auth.js"), import(SDK + "firebase-firestore.js")]).then(function (m) {
      var app = m[0].initializeApp(cfg), auth = m[1].getAuth(app), fs = m[2], db;
      auth.languageCode = "tr";
      try { db = fs.initializeFirestore(app, { localCache: fs.persistentLocalCache({ tabManager: fs.persistentMultipleTabManager() }) }); }
      catch (e) { db = fs.getFirestore(app); }
      return { app: app, auth: auth, au: m[1], db: db, fs: fs };
    });
    return p;
  };

  /* ---------- Etkinlik ayarları (settings/event) ---------- */
  function merge(a, b) { var o = {}, k; for (k in a) o[k] = a[k]; for (k in (b || {})) { var v = b[k]; o[k] = (v && typeof v === "object" && !Array.isArray(v) && a[k] && typeof a[k] === "object" && !Array.isArray(a[k])) ? merge(a[k], v) : v; } return o; }
  var sp = null;
  function fromFs(v) {
    if (!v) return null;
    if ("booleanValue" in v) return v.booleanValue;
    if ("integerValue" in v) return +v.integerValue;
    if ("doubleValue" in v) return v.doubleValue;
    if ("stringValue" in v) return v.stringValue;
    if ("nullValue" in v) return null;
    if ("timestampValue" in v) return v.timestampValue;
    if ("arrayValue" in v) return (v.arrayValue.values || []).map(fromFs);
    if ("mapValue" in v) { var o = {}, f = v.mapValue.fields || {}; for (var k in f) o[k] = fromFs(f[k]); return o; }
    return null;
  }
  window.YYfromFs = fromFs;
  // Hafif okuma: SDK yüklemeden Firestore REST ile (herkese açık settings/event belgesi)
  window.YYsettings = function (fresh) {
    var d = C.defaults || {};
    if (!window.YYfbReady) return Promise.resolve(merge(d, {}));
    if (sp && !fresh) return sp;
    var url = "https://firestore.googleapis.com/v1/projects/" + encodeURIComponent(cfg.projectId) + "/databases/(default)/documents/settings/event?key=" + encodeURIComponent(cfg.apiKey);
    sp = fetch(url, { cache: "no-store" }).then(function (r) { return r.status === 404 ? {} : r.json(); })
      .then(function (j) { return merge(d, j && j.fields ? fromFs({ mapValue: { fields: j.fields } }) : {}); })
      .catch(function () { try { return merge(d, JSON.parse(localStorage.getItem("yy-settings-cache") || "{}")); } catch (e) { return merge(d, {}); } });
    sp.then(function (st) { try { localStorage.setItem("yy-settings-cache", JSON.stringify(st)); } catch (e) {} });
    return sp;
  };
  window.YYmerge = merge;

  /* ---------- Katılımcı kaydı + 8 haneli Zül kod ataması ----------
     participants/{uid} ve codes/{kod} tek bir toplu yazmayla oluşturulur; kural,
     kodun bu kullanıcıya ait olduğunu doğrular. Kod çakışırsa yeniden denenir. */
  window.YYparticipant = {
    get: function (F, uid) { return F.fs.getDoc(F.fs.doc(F.db, "participants", uid)).then(function (s) { return s.exists() ? s.data() : null; }); },
    ensure: function (F, info) {
      var fs = F.fs, u = F.auth.currentUser; if (!u) return Promise.reject(new Error("unauthenticated"));
      var pref = fs.doc(F.db, "participants", u.uid);
      return fs.getDoc(pref).then(function (snap) {
        if (snap.exists()) {
          var cur = snap.data(), upd = {}, types = (cur.types || []).slice();
          if (info.type && types.indexOf(info.type) < 0) { types.push(info.type); upd.types = types; }
          if (info.committee && !cur.committee) upd.committee = info.committee;
          if (info.phone && !cur.phone) upd.phone = info.phone;
          if (Object.keys(upd).length) return fs.updateDoc(pref, upd).then(function () { cur.types = types; return cur; });
          return cur;
        }
        var tries = 0;
        function attempt() {
          tries++;
          var code = window.YYCode.generate(), cref = fs.doc(F.db, "codes", code);
          return fs.getDoc(cref).then(function (cs) {
            if (cs.exists()) { if (tries < 6) return attempt(); throw new Error("code-collision"); }
            var name = info.name || u.displayName || "", b = fs.writeBatch(F.db);
            var data = { uid: u.uid, name: name, nameLower: name.toLocaleLowerCase("tr-TR"), email: u.email || "", phone: info.phone || "",
              types: info.type ? [info.type] : [], committee: info.committee || "", code: code, createdAt: fs.serverTimestamp() };
            b.set(cref, { uid: u.uid, createdAt: fs.serverTimestamp() });
            b.set(pref, data);
            return b.commit().then(function () { return data; });
          }).catch(function (e) { if (e && e.code === "permission-denied" && tries < 6) return attempt(); throw e; });
        }
        return attempt();
      });
    }
  };

  /* ---------- Bekleyen (çevrimdışı) yazma sayacı ---------- */
  var pending = 0, listeners = [];
  window.YYpending = {
    track: function (promise) {
      pending++; emit();
      return promise.then(function (v) { pending--; emit(); return v; }, function (e) { pending--; emit(); throw e; });
    },
    count: function () { return pending; },
    on: function (fn) { listeners.push(fn); fn(pending, navigator.onLine); }
  };
  function emit() { listeners.forEach(function (fn) { try { fn(pending, navigator.onLine); } catch (e) {} }); }
  window.addEventListener("online", emit); window.addEventListener("offline", emit);
})();
