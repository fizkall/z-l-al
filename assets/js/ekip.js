/* Ekip & takvim — başkanlar, departman kadroları, yaklaşan doğum günleri ve özel günler.
   Herkese açık; ekip listesi Firestore REST ile (SDK yüklemeden) okunur. */
(function () {
  "use strict";
  var C = window.YY, esc = function (s) { return window.YYesc(s); };
  var $ = function (s, r) { return (r || document).querySelector(s); };

  function initials(n) { return String(n || "?").trim().split(/\s+/).slice(0, 2).map(function (w) { return w.charAt(0).toLocaleUpperCase("tr-TR"); }).join(""); }
  function nextDate(mmdd, today) {
    var m = String(mmdd || "").match(/^(\d{2})-(\d{2})$/); if (!m) return null;
    var d = new Date(today.getFullYear(), +m[1] - 1, +m[2]); if (d < today) d.setFullYear(d.getFullYear() + 1); return d;
  }
  function fetchTeam() {
    if (!window.YYfbReady) {
      try { var d = JSON.parse(localStorage.getItem("yy-panel-demo-v1") || "null"); if (d && d.team) return Promise.resolve(Object.keys(d.team).map(function (k) { return d.team[k]; })); } catch (e) {}
      return Promise.resolve([]);
    }
    var cfg = C.auth.firebase;
    var url = "https://firestore.googleapis.com/v1/projects/" + encodeURIComponent(cfg.projectId) + "/databases/(default)/documents/team?pageSize=300&key=" + encodeURIComponent(cfg.apiKey);
    return fetch(url).then(function (r) { return r.json(); }).then(function (j) { return (j.documents || []).map(function (doc) { return YYfromFs({ mapValue: { fields: doc.fields || {} } }); }); });
  }
  function render(box, team, st) {
    var today = new Date(); today.setHours(0, 0, 0, 0);
    var heads = team.filter(function (x) { return x.head; }), byDept = {};
    team.forEach(function (x) { (byDept[x.dept || "Diğer"] = byDept[x.dept || "Diğer"] || []).push(x); });
    var cal = [];
    team.forEach(function (x) { var d = nextDate(x.birthday, today); if (d) cal.push({ d: d, t: x.name, s: "Doğum günü" + (x.title ? " · " + x.title : ""), k: "bd" }); });
    (st.specialDays || []).forEach(function (x) { var d = nextDate(x.date, today); if (d) cal.push({ d: d, t: x.title, s: "Özel gün", k: "sp" }); });
    cal = cal.filter(function (x) { return (x.d - today) / 864e5 <= 90; }).sort(function (a, b) { return a.d - b.d; });
    var card = function (x) { return '<li><span class="a-av">' + esc(initials(x.name)) + '</span><div><b>' + esc(x.name) + '</b><small>' + esc(x.title || x.dept || "") + '</small></div>' + (x.instagram ? '<a class="a-link" href="https://instagram.com/' + encodeURIComponent(x.instagram) + '" target="_blank" rel="noopener" aria-label="' + esc(x.name) + ' Instagram">@' + esc(x.instagram) + '</a>' : '') + '</li>'; };
    if (!team.length && !cal.length) { box.innerHTML = '<div class="panel" style="text-align:center"><p class="muted">Ekip listesi yakında burada olacak.</p></div>'; return; }
    box.innerHTML =
      (cal.length ? '<section class="ek-cal"><h2 class="k-h">Takvim</h2><ul class="ek-days">' + cal.map(function (x) {
        var diff = Math.round((x.d - today) / 864e5);
        return '<li class="' + x.k + (diff === 0 ? " today" : "") + '"><div class="ek-date"><b>' + x.d.getDate() + '</b><span>' + esc(x.d.toLocaleDateString("tr-TR", { month: "short" })) + '</span></div><div><b>' + (x.k === "bd" ? "🎂 " : "✦ ") + esc(x.t) + '</b><small>' + esc(x.s) + ' · ' + (diff === 0 ? '<em class="script">bugün</em>' : diff === 1 ? "yarın" : diff + " gün sonra") + '</small></div></li>';
      }).join("") + '</ul></section>' : '') +
      (heads.length ? '<section><h2 class="k-h">Başkanlar</h2><ul class="p-team ek-heads">' + heads.map(card).join("") + '</ul></section>' : '') +
      Object.keys(byDept).sort().map(function (d) { return '<section><h2 class="p-sub">' + esc(d) + '</h2><ul class="p-team">' + byDept[d].sort(function (a, b) { return (b.head ? 1 : 0) - (a.head ? 1 : 0); }).map(card).join("") + '</ul></section>'; }).join("");
  }
  document.addEventListener("DOMContentLoaded", function () {
    var box = $("#ekip"); if (!box) return;
    Promise.all([fetchTeam(), YYsettings()]).then(function (r) { render(box, r[0], r[1]); })
      .catch(function () { box.innerHTML = '<div class="panel"><p class="muted">Ekip listesi yüklenemedi.</p></div>'; });
  });
})();
