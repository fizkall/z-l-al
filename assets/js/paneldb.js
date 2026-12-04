/* Panel veri katmanı — Firestore ve önizleme (yerel örnek veri) için ortak arayüz.
   DB.sub(koleksiyon, seçenekler, cb) · DB.get · DB.set · DB.add · DB.update · DB.del
   Özel değerler: DB.inc(n) → artır, DB.now() → sunucu zamanı.
   Zaman damgaları her iki modda da milisaniye sayısına çevrilir. */
(function () {
  "use strict";
  function norm(v) {
    if (v && typeof v === "object") {
      if (typeof v.toMillis === "function") return v.toMillis();
      if (Array.isArray(v)) return v.map(norm);
      var o = {}; for (var k in v) o[k] = norm(v[k]); return o;
    }
    return v;
  }

  /* ---------------- Firestore ---------------- */
  function FireDB(F) {
    var fs = F.fs, db = F.db;
    function conv(data) {
      var o = {};
      for (var k in data) {
        var v = data[k];
        if (v && v.__inc !== undefined) o[k] = fs.increment(v.__inc);
        else if (v && v.__now) o[k] = fs.serverTimestamp();
        else if (v && typeof v === "object" && !Array.isArray(v)) o[k] = conv(v);
        else o[k] = v;
      }
      return o;
    }
    function q(col, opt) {
      var ref = fs.collection(db, col), parts = [];
      opt = opt || {};
      (opt.where || []).forEach(function (w) { parts.push(fs.where(w[0], w[1], w[2])); });
      if (opt.orderBy) parts.push(fs.orderBy(opt.orderBy[0], opt.orderBy[1] || "asc"));
      if (opt.limit) parts.push(fs.limit(opt.limit));
      return parts.length ? fs.query.apply(null, [ref].concat(parts)) : ref;
    }
    return {
      demo: false,
      inc: function (n) { return { __inc: n }; },
      now: function () { return { __now: 1 }; },
      sub: function (col, opt, cb, onErr) {
        return fs.onSnapshot(q(col, opt), { includeMetadataChanges: false }, function (snap) {
          var list = []; snap.forEach(function (d) { var x = norm(d.data()); x.id = d.id; x._pending = d.metadata.hasPendingWrites; list.push(x); });
          cb(list, snap.metadata);
        }, function (e) { if (onErr) onErr(e); });
      },
      subDoc: function (col, id, cb, onErr) {
        return fs.onSnapshot(fs.doc(db, col, id), function (d) { cb(d.exists() ? Object.assign(norm(d.data()), { id: d.id }) : null); }, function (e) { if (onErr) onErr(e); });
      },
      get: function (col, id) { return fs.getDoc(fs.doc(db, col, id)).then(function (d) { return d.exists() ? Object.assign(norm(d.data()), { id: d.id }) : null; }); },
      set: function (col, id, data, merge) { return YYpending.track(fs.setDoc(fs.doc(db, col, id), conv(data), merge ? { merge: true } : {})); },
      add: function (col, data) { var ref = fs.doc(fs.collection(db, col)); YYpending.track(fs.setDoc(ref, conv(data))).catch(function () {}); return Promise.resolve(ref.id); },
      addWait: function (col, data) { var ref = fs.doc(fs.collection(db, col)); return YYpending.track(fs.setDoc(ref, conv(data))).then(function () { return ref.id; }); },
      update: function (col, id, data) { return YYpending.track(fs.updateDoc(fs.doc(db, col, id), conv(data))); },
      del: function (col, id) { return YYpending.track(fs.deleteDoc(fs.doc(db, col, id))); },
      // Koleksiyondaki tüm belgeleri siler (400'lük gruplar halinde). Silinen sayıyı döndürür.
      clear: function (col) {
        var total = 0;
        function round() {
          return fs.getDocs(fs.query(fs.collection(db, col), fs.limit(400))).then(function (snap) {
            if (snap.empty) return total;
            var b = fs.writeBatch(db); snap.forEach(function (d) { b.delete(d.ref); }); total += snap.size;
            return b.commit().then(snap.size < 400 ? function () { return total; } : round);
          });
        }
        return round();
      }
    };
  }

  /* ---------------- Önizleme (localStorage) ---------------- */
  function DemoDB(seed) {
    var KEY = "yy-panel-demo-v4", data = null, subs = [];
    try { data = JSON.parse(localStorage.getItem(KEY) || "null"); } catch (e) {}
    if (!data) { data = seed(); save(); }
    function save() { try { localStorage.setItem(KEY, JSON.stringify(data)); } catch (e) {} }
    function col(c) { return data[c] || (data[c] = {}); }
    function resolve(cur, patch) {
      var o = {};
      for (var k in patch) {
        var v = patch[k];
        if (v && v.__inc !== undefined) o[k] = ((cur && +cur[k]) || 0) + v.__inc;
        else if (v && v.__now) o[k] = Date.now();
        else if (v && typeof v === "object" && !Array.isArray(v)) o[k] = resolve(cur && cur[k], v);
        else o[k] = v;
      }
      return o;
    }
    function deepMerge(a, b) { var o = Object.assign({}, a || {}); for (var k in b) { o[k] = (b[k] && typeof b[k] === "object" && !Array.isArray(b[k]) && o[k] && typeof o[k] === "object") ? deepMerge(o[k], b[k]) : b[k]; } return o; }
    function listOf(c, opt) {
      opt = opt || {};
      var arr = Object.keys(col(c)).map(function (id) { return Object.assign({}, col(c)[id], { id: id }); });
      (opt.where || []).forEach(function (w) { arr = arr.filter(function (x) { return w[1] === "==" ? x[w[0]] === w[2] : w[1] === "in" ? w[2].indexOf(x[w[0]]) > -1 : true; }); });
      if (opt.orderBy) { var f = opt.orderBy[0], d = opt.orderBy[1] === "desc" ? -1 : 1; arr.sort(function (a, b) { return (a[f] > b[f] ? 1 : a[f] < b[f] ? -1 : 0) * d; }); }
      if (opt.limit) arr = arr.slice(0, opt.limit);
      return arr;
    }
    function notify(c) { save(); subs.forEach(function (s) { if (s.c === c) setTimeout(function () { s.fire(); }, 0); }); }
    return {
      demo: true,
      inc: function (n) { return { __inc: n }; },
      now: function () { return { __now: 1 }; },
      sub: function (c, opt, cb) { var s = { c: c, fire: function () { cb(listOf(c, opt), {}); } }; subs.push(s); s.fire(); return function () { subs.splice(subs.indexOf(s), 1); }; },
      subDoc: function (c, id, cb) { var s = { c: c, fire: function () { var x = col(c)[id]; cb(x ? Object.assign({}, x, { id: id }) : null); } }; subs.push(s); s.fire(); return function () { subs.splice(subs.indexOf(s), 1); }; },
      get: function (c, id) { var x = col(c)[id]; return Promise.resolve(x ? Object.assign({}, x, { id: id }) : null); },
      set: function (c, id, d, merge) { col(c)[id] = merge ? deepMerge(col(c)[id], resolve(col(c)[id], d)) : resolve(null, d); notify(c); return Promise.resolve(); },
      add: function (c, d) { var id = "d" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); col(c)[id] = resolve(null, d); notify(c); return Promise.resolve(id); },
      addWait: function (c, d) { return this.add(c, d); },
      update: function (c, id, d) { if (!col(c)[id]) return Promise.reject({ code: "not-found" }); col(c)[id] = deepMerge(col(c)[id], resolve(col(c)[id], d)); notify(c); return Promise.resolve(); },
      del: function (c, id) { delete col(c)[id]; notify(c); return Promise.resolve(); },
      clear: function (c) { var n = Object.keys(col(c)).length; Object.keys(col(c)).forEach(function (k) { delete col(c)[k]; }); notify(c); return Promise.resolve(n); },
      reset: function () { try { localStorage.removeItem(KEY); } catch (e) {} }
    };
  }

  window.YYPanelDB = { fire: FireDB, demo: DemoDB, norm: norm };
})();
