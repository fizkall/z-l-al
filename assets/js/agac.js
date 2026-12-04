/* Noel Ağacı — herkes kendi ağacını açar, arkadaşları süs + mesaj bırakır, mesajlar 1 Ocak'ta açılır.
   trees/{uid}                     {owner, name, color, topper, createdAt}        herkese açık
   trees/{uid}/ornaments/{id}      {kind, from, at}                               herkese açık (ağaçta görünen süs)
   trees/{uid}/notes/{id}          {kind, from, text, at}                         yalnızca sahibi, 1 Ocak'tan sonra
   Süs ve not aynı kimlikle tek toplu yazmayla eklenir; kurallar ikisinin birlikte yazılmasını şart koşar. */
(function () {
  "use strict";
  var C = window.YY || {};
  var OPEN_AT = Date.UTC(2026, 11, 31, 21, 0, 0);      // 1 Ocak 2027 00:00 (Türkiye)
  var SLOTS_PER_PAGE = 31;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };
  var esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };
  var root = $("#tree-app"); if (!root) return;
  var demo = !window.YYfbReady;
  var params = new URLSearchParams(location.search);
  var TID = params.get("t");

  /* ---------------- Görseller (özgün SVG) ---------------- */
  var COLORS = {
    yesil:  { name: "Klasik yeşil", a: "#1f6b3a", b: "#155230", c: "#0d3a22" },
    gece:   { name: "Gece",   a: "#2b2b2b", b: "#1b1b1b", c: "#0d0d0d" },
    kar:    { name: "Kar",   a: "#f3e6c8", b: "#e2d2ad", c: "#cbb88f" },
    kirmizi:{ name: "Kırmızı",      a: "#c8221b", b: "#a3170f", c: "#7d0f09" },
    altin:  { name: "Altın",        a: "#d9a93a", b: "#bb8a22", c: "#8f6512" },
    mavi:   { name: "Buz mavisi",   a: "#3f7fa6", b: "#2f6588", c: "#204b68" }
  };
  var TOPPERS = { yildiz: "Yıldız", yinyang: "Zül", kalp: "Kalp", fiyonk: "Fiyonk" };
  function yy(cx, cy, r) {
    return '<g><circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="#f3e6c8" stroke="#111" stroke-width="' + (r / 9) + '"/>' +
      '<path d="M' + cx + ' ' + (cy - r) + 'A' + r + ' ' + r + ' 0 0 1 ' + cx + ' ' + (cy + r) + 'A' + (r / 2) + ' ' + (r / 2) + ' 0 0 1 ' + cx + ' ' + cy + 'A' + (r / 2) + ' ' + (r / 2) + ' 0 0 0 ' + cx + ' ' + (cy - r) + 'Z" fill="#111"/>' +
      '<circle cx="' + cx + '" cy="' + (cy - r / 2) + '" r="' + (r / 7) + '" fill="#f3e6c8"/><circle cx="' + cx + '" cy="' + (cy + r / 2) + '" r="' + (r / 7) + '" fill="#111"/></g>';
  }
  function topperSvg(kind, x, y) {
    if (kind === "yinyang") return yy(x, y, 26);
    if (kind === "kalp") return '<path d="M' + x + ' ' + (y + 24) + 'C' + (x - 40) + ' ' + (y - 4) + ' ' + (x - 22) + ' ' + (y - 34) + ' ' + x + ' ' + (y - 14) + 'C' + (x + 22) + ' ' + (y - 34) + ' ' + (x + 40) + ' ' + (y - 4) + ' ' + x + ' ' + (y + 24) + 'Z" fill="#d91b14" stroke="#7d0f09" stroke-width="2.5"/>';
    if (kind === "fiyonk") return '<g fill="#d91b14" stroke="#7d0f09" stroke-width="2.5"><path d="M' + x + ' ' + y + 'L' + (x - 34) + ' ' + (y - 20) + 'L' + (x - 34) + ' ' + (y + 18) + 'Z"/><path d="M' + x + ' ' + y + 'L' + (x + 34) + ' ' + (y - 20) + 'L' + (x + 34) + ' ' + (y + 18) + 'Z"/><path d="M' + (x - 4) + ' ' + (y + 4) + 'L' + (x - 16) + ' ' + (y + 34) + 'M' + (x + 4) + ' ' + (y + 4) + 'L' + (x + 16) + ' ' + (y + 34) + '" fill="none" stroke-width="6" stroke-linecap="round" stroke="#d91b14"/><circle cx="' + x + '" cy="' + y + '" r="8"/></g>';
    var pts = []; for (var i = 0; i < 10; i++) { var a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 13 : 30; pts.push((x + r * Math.cos(a)).toFixed(1) + "," + (y + r * Math.sin(a)).toFixed(1)); }
    return '<polygon points="' + pts.join(" ") + '" fill="#f1c24b" stroke="#a87b12" stroke-width="2.5" stroke-linejoin="round"/>';
  }
  function treeSvg(color, topper, inner) {
    var c = COLORS[color] || COLORS.yesil, light = color === "kar";
    var tiers = [[200, 70, 70, 150], [200, 120, 105, 215], [200, 175, 140, 290], [200, 235, 175, 370]];
    var g = tiers.map(function (t, i) {
      var cx = t[0], top = t[1], hw = t[2], bot = t[3], w = 2 * hw / 7, scal = "";
      for (var k = 0; k < 7; k++) { var x0 = cx + hw - k * w, x1 = x0 - w; scal += "Q" + ((x0 + x1) / 2).toFixed(1) + " " + (bot + 14) + " " + x1.toFixed(1) + " " + bot + " "; }
      return '<path d="M' + cx + ' ' + top + 'L' + (cx + hw) + ' ' + bot + ' ' + scal + 'Z" fill="' + (i % 2 ? c.b : c.a) + '" stroke="' + c.c + '" stroke-width="3" stroke-linejoin="round"/>';
    }).join("");
    var garland = [[120, 190, 285, 168], [100, 262, 300, 238], [80, 338, 322, 312]].map(function (l) {
      return '<path d="M' + l[0] + ' ' + l[1] + 'Q200 ' + (l[1] + 26) + ' ' + l[2] + ' ' + l[3] + '" fill="none" stroke="' + (light ? "#d91b14" : "#f3e6c8") + '" stroke-width="3" stroke-dasharray="2 9" stroke-linecap="round" opacity=".85"/>';
    }).join("");
    return '<svg class="tree-svg" viewBox="0 0 400 470" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Noel ağacı">' +
      '<ellipse cx="200" cy="420" rx="150" ry="20" fill="#d91b14" opacity=".85"/><rect x="182" y="380" width="36" height="42" rx="5" fill="#5a3a20"/>' +
      g + garland + topperSvg(topper, 200, 62) + (inner || "") + '</svg>';
  }
  var ORN = {
    top:     { n: "Kırmızı top", s: function () { return '<circle cx="32" cy="36" r="20" fill="#d91b14" stroke="#7d0f09" stroke-width="2.5"/><path d="M20 30q12-8 24 0" stroke="#fff" stroke-width="3" fill="none" opacity=".6"/>' + cap(); } },
    krem:    { n: "Krem top", s: function () { return '<circle cx="32" cy="36" r="20" fill="#f3e6c8" stroke="#b9a57c" stroke-width="2.5"/><path d="M14 38h36" stroke="#d91b14" stroke-width="4"/>' + cap(); } },
    yinyang: { n: "Zül", s: function () { return yy(32, 36, 20) + cap(); } },
    yildiz:  { n: "Yıldız", s: function () { var p = []; for (var i = 0; i < 10; i++) { var a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 9 : 22; p.push((32 + r * Math.cos(a)).toFixed(1) + "," + (36 + r * Math.sin(a)).toFixed(1)); } return '<polygon points="' + p.join(" ") + '" fill="#f1c24b" stroke="#a87b12" stroke-width="2"/>'; } },
    can:     { n: "Çan", s: function () { return '<path d="M16 46c4-4 4-20 16-26 12 6 12 22 16 26z" fill="#f1c24b" stroke="#a87b12" stroke-width="2.5"/><circle cx="32" cy="50" r="4" fill="#a87b12"/><path d="M24 16q8-8 16 0" stroke="#d91b14" stroke-width="5" fill="none"/>'; } },
    baston:  { n: "Şeker baston", s: function () { return '<path d="M38 56V26a8 8 0 0 0-16 0" fill="none" stroke="#f3e6c8" stroke-width="8" stroke-linecap="round"/><path d="M38 56V26a8 8 0 0 0-16 0" fill="none" stroke="#d91b14" stroke-width="8" stroke-dasharray="5 6" stroke-linecap="round"/>'; } },
    hediye:  { n: "Hediye", s: function () { return '<rect x="14" y="26" width="36" height="28" rx="3" fill="#1f6b3a" stroke="#0d3a22" stroke-width="2"/><rect x="29" y="26" width="6" height="28" fill="#d91b14"/><rect x="14" y="36" width="36" height="5" fill="#d91b14"/><path d="M32 26c-6-10-14-4-8 0m8 0c6-10 14-4 8 0" stroke="#d91b14" stroke-width="3" fill="none"/>'; } },
    kar:     { n: "Kar tanesi", s: function () { var l = ""; for (var i = 0; i < 6; i++) { var a = i * Math.PI / 3; l += '<path d="M32 36L' + (32 + 20 * Math.cos(a)).toFixed(1) + ' ' + (36 + 20 * Math.sin(a)).toFixed(1) + '"/>'; } return '<g stroke="#bfe3f5" stroke-width="3.5" stroke-linecap="round">' + l + '</g><circle cx="32" cy="36" r="4" fill="#fff"/>'; } },
    kalp:    { n: "Kalp", s: function () { return '<path d="M32 54C8 38 14 18 32 30 50 18 56 38 32 54Z" fill="#d91b14" stroke="#7d0f09" stroke-width="2.5"/>'; } },
    ay:      { n: "Hilal", s: function () { return '<path d="M40 16a20 20 0 1 0 0 40 16 16 0 1 1 0-40Z" fill="#f1c24b" stroke="#a87b12" stroke-width="2"/>'; } },
    mektup:  { n: "Mektup", s: function () { return '<rect x="12" y="22" width="40" height="28" rx="3" fill="#f3e6c8" stroke="#b9a57c" stroke-width="2"/><path d="M12 24l20 14 20-14" fill="none" stroke="#b9a57c" stroke-width="2"/><path d="M32 44c-7-5-5-10 0-6 5-4 7 1 0 6z" fill="#d91b14"/>'; } },
    mavitop: { n: "Mavi top", s: function () { return '<circle cx="32" cy="36" r="20" fill="#2f6fb0" stroke="#1d4a78" stroke-width="2.5"/><path d="M13 34c8 6 14-6 22 0s12 2 16-2" stroke="#fff" stroke-width="3" fill="none"/>' + cap(); } },
    altintop:{ n: "Altın top", s: function () { return '<circle cx="32" cy="36" r="20" fill="#e0b13d" stroke="#a87b12" stroke-width="2.5"/><circle cx="25" cy="29" r="5" fill="#fff" opacity=".5"/><path d="M14 40h36M16 32h32" stroke="#a87b12" stroke-width="1.6" stroke-dasharray="2 3"/>' + cap(); } },
    mortop:  { n: "Mor top", s: function () { return '<circle cx="32" cy="36" r="20" fill="#7b3fa8" stroke="#4f2470" stroke-width="2.5"/><g fill="#f1c24b"><circle cx="24" cy="32" r="2.5"/><circle cx="36" cy="28" r="2.5"/><circle cx="40" cy="42" r="2.5"/><circle cx="28" cy="44" r="2.5"/></g>' + cap(); } },
    yyKirmizi:{ n: "Kırmızı Zül", s: function () { return '<g transform="translate(32 36)"><circle r="20" fill="#f3e6c8" stroke="#7d0f09" stroke-width="2.2"/><path d="M0-20A20 20 0 0 1 0 20 10 10 0 0 1 0 0 10 10 0 0 0 0-20Z" fill="#d91b14"/><circle cy="-10" r="3" fill="#f3e6c8"/><circle cy="10" r="3" fill="#d91b14"/></g>' + cap(); } },
    kurabiye:{ n: "Zencefilli kurabiye", s: function () { return '<g fill="#c07a3a" stroke="#8a5222" stroke-width="2"><circle cx="32" cy="18" r="8"/><path d="M24 26h16l8 8-4 4-6-5v13l6 10-5 3-7-11-7 11-5-3 6-10V33l-6 5-4-4z"/></g><g fill="#fff"><circle cx="29" cy="17" r="1.4"/><circle cx="35" cy="17" r="1.4"/><circle cx="32" cy="32" r="1.6"/><circle cx="32" cy="38" r="1.6"/></g><path d="M29 21q3 2 6 0" stroke="#fff" stroke-width="1.4" fill="none"/>'; } },
    corap:   { n: "Çorap", s: function () { return '<path d="M24 12h18v26c0 8-4 12-12 14l-8 2c-6 1-9-6-3-9l7-4V12z" fill="#d91b14" stroke="#7d0f09" stroke-width="2"/><rect x="22" y="10" width="22" height="9" rx="3" fill="#f3e6c8"/><path d="M27 28l6 4m-4 6l6 3" stroke="#fff" stroke-width="2"/>'; } },
    eldiven: { n: "Eldiven", s: function () { return '<path d="M22 54V30c0-10 6-16 12-16s10 6 10 14v26z" fill="#1f6b3a" stroke="#0d3a22" stroke-width="2"/><path d="M22 34c-6 0-8 6-4 10l4 2" fill="#1f6b3a" stroke="#0d3a22" stroke-width="2"/><rect x="20" y="48" width="26" height="8" rx="3" fill="#f3e6c8"/><path d="M26 30h12M26 38h12" stroke="#f3e6c8" stroke-width="2" stroke-dasharray="3 3"/>'; } },
    kozalak: { n: "Kozalak", s: function () { var l = ""; for (var r = 0; r < 5; r++) for (var c = 0; c <= r % 2 + 2; c++) l += '<ellipse cx="' + (22 + c * 7 + (r % 2 ? 3.5 : 0) + (r > 2 ? 3 : 0)) + '" cy="' + (22 + r * 7) + '" rx="5" ry="4" fill="#8a5a2b" stroke="#5a3a20" stroke-width="1.2"/>'; return l + '<path d="M28 14q4-6 8 0" stroke="#1f6b3a" stroke-width="4" fill="none"/>'; } },
    kakao:   { n: "Sıcak çikolata", s: function () { return '<path d="M16 26h28v16c0 8-6 12-14 12s-14-4-14-12z" fill="#f3e6c8" stroke="#b9a57c" stroke-width="2"/><path d="M44 30c8 0 8 12 0 12" fill="none" stroke="#b9a57c" stroke-width="3"/><ellipse cx="30" cy="26" rx="14" ry="4" fill="#6b3d1e"/><path d="M26 18q-3-5 0-9m8 9q-3-5 0-9" stroke="#fff" stroke-width="2" fill="none" opacity=".7"/><path d="M30 46c-5-4-4-8 0-5 4-3 5 1 0 5z" fill="#d91b14"/>'; } },
    karkure: { n: "Kar küresi", s: function () { return '<circle cx="32" cy="30" r="18" fill="#cfe9f5" stroke="#8fb8cc" stroke-width="2"/><path d="M32 20l7 14H25z" fill="#1f6b3a"/><g fill="#fff"><circle cx="24" cy="24" r="1.5"/><circle cx="40" cy="22" r="1.5"/><circle cx="38" cy="38" r="1.5"/><circle cx="22" cy="36" r="1.5"/></g><path d="M18 46h28l-3 8H21z" fill="#a3170f"/>'; } },
    geyik:   { n: "Ren geyiği", s: function () { return '<path d="M20 22l-6-10m6 10l-2-12m24 12l6-10m-6 10l2-12" stroke="#7a4b24" stroke-width="3" stroke-linecap="round"/><ellipse cx="32" cy="36" rx="14" ry="16" fill="#a8703d" stroke="#6b4421" stroke-width="2"/><circle cx="27" cy="32" r="2"/><circle cx="37" cy="32" r="2"/><circle cx="32" cy="46" r="5" fill="#d91b14"/>'; } },
    penguen: { n: "Penguen", s: function () { return '<ellipse cx="32" cy="36" rx="15" ry="19" fill="#1a1a1a"/><ellipse cx="32" cy="40" rx="10" ry="13" fill="#fff"/><circle cx="28" cy="28" r="2" fill="#fff"/><circle cx="36" cy="28" r="2" fill="#fff"/><path d="M29 33l3 3 3-3z" fill="#f08a24"/><path d="M20 34h24v4H20z" fill="#d91b14"/><path d="M26 55l-4 2m16-2l4 2" stroke="#f08a24" stroke-width="3" stroke-linecap="round"/>'; } },
    sapka:   { n: "Noel şapkası", s: function () { return '<path d="M14 46c4-20 14-30 30-28l6 18z" fill="#d91b14" stroke="#7d0f09" stroke-width="2"/><rect x="10" y="42" width="44" height="10" rx="5" fill="#f3e6c8"/><circle cx="50" cy="20" r="6" fill="#f3e6c8"/>'; } },
    mum:     { n: "Mum", s: function () { return '<rect x="24" y="28" width="16" height="26" rx="3" fill="#f3e6c8" stroke="#b9a57c" stroke-width="2"/><path d="M32 12c6 7 4 14 0 14s-6-7 0-14z" fill="#f1c24b" stroke="#e07b16" stroke-width="1.5"/><path d="M24 34h16" stroke="#d91b14" stroke-width="3"/>'; } },
    okse:    { n: "Ökse otu", s: function () { return '<path d="M32 30C20 22 14 30 18 38 24 36 30 34 32 30zM32 30c12-8 18 0 14 8-6-2-12-4-14-8z" fill="#2f8a4a" stroke="#1b5c30" stroke-width="2"/><circle cx="29" cy="34" r="4" fill="#d91b14"/><circle cx="35" cy="34" r="4" fill="#d91b14"/><circle cx="32" cy="39" r="4" fill="#d91b14"/>'; } },
    morhediye:{ n: "Mor hediye", s: function () { return '<rect x="14" y="26" width="36" height="28" rx="3" fill="#7b3fa8" stroke="#4f2470" stroke-width="2"/><rect x="29" y="26" width="6" height="28" fill="#f3e6c8"/><rect x="14" y="36" width="36" height="5" fill="#f3e6c8"/><path d="M32 26c-6-10-14-4-8 0m8 0c6-10 14-4 8 0" stroke="#f3e6c8" stroke-width="3" fill="none"/>'; } },
    gumusyildiz:{ n: "Gümüş yıldız", s: function () { var p = []; for (var i = 0; i < 16; i++) { var a = -Math.PI / 2 + i * Math.PI / 8, r = i % 2 ? 8 : 22; p.push((32 + r * Math.cos(a)).toFixed(1) + "," + (36 + r * Math.sin(a)).toFixed(1)); } return '<polygon points="' + p.join(" ") + '" fill="#dfe6ea" stroke="#8fa3ad" stroke-width="2"/>'; } },
    kardan:  { n: "Kardan adam", s: function () { return '<circle cx="32" cy="44" r="13" fill="#fff" stroke="#cfd8dc" stroke-width="2"/><circle cx="32" cy="24" r="9" fill="#fff" stroke="#cfd8dc" stroke-width="2"/><path d="M26 31h12" stroke="#d91b14" stroke-width="4"/><circle cx="29" cy="22" r="1.5"/><circle cx="35" cy="22" r="1.5"/><path d="M32 25l5 2-5 1z" fill="#f08a24"/><rect x="25" y="10" width="14" height="6" fill="#111"/><rect x="22" y="15" width="20" height="3" fill="#111"/>'; } }
  };
  function cap() { return '<rect x="27" y="12" width="10" height="6" rx="1.5" fill="#c9a94a"/><circle cx="32" cy="10" r="3" fill="none" stroke="#c9a94a" stroke-width="1.6"/>'; }
  function ornSvg(kind, size) { var o = ORN[kind] || ORN.top; return '<svg viewBox="0 0 64 64" width="' + (size || 56) + '" height="' + (size || 56) + '" aria-hidden="true">' + o.s() + '</svg>'; }

  // Ağaç üzerinde süs yerleri (tepe bölgesi hariç, üçgen içinde)
  var SLOTS = (function () {
    // Ağacın genişliğine göre satır satır yerleşim (yarı genişlik ≈ (y-70)*0.5)
    var s = [], rows = [[135, 1], [168, 2], [205, 3], [242, 4], [280, 5], [318, 6], [356, 6], [196, 1], [300, 1], [338, 1], [262, 1]];
    rows.forEach(function (r, ri) {
      var hw = Math.max(0, (r[0] - 70) * 0.5 - 18);
      for (var i = 0; i < r[1]; i++) { var t = r[1] === 1 ? 0.5 : i / (r[1] - 1); s.push([Math.round(200 - hw + t * 2 * hw + (ri > 6 ? (ri % 2 ? 34 : -34) : 0)), r[0]]); }
    });
    return s.slice(0, SLOTS_PER_PAGE);
  })();

  /* ---------------- Yardımcılar ---------------- */
  var F = null, me = null, tree = null, orns = [], page = 0, unsub = null;
  function opened() { return Date.now() >= OPEN_AT; }
  function daysLeft() { return Math.max(0, Math.ceil((OPEN_AT - Date.now()) / 864e5)); }
  function toast(msg) { var t = document.createElement("div"); t.className = "t-toast"; t.textContent = msg; document.body.appendChild(t); setTimeout(function () { t.classList.add("on"); }, 10); setTimeout(function () { t.remove(); }, 3200); }
  function shareUrl(id) { return String(C.siteUrl || location.origin).replace(/\/$/, "") + "/agac.html?t=" + encodeURIComponent(id); }
  function ms(t) { return !t ? 0 : t.toMillis ? t.toMillis() : t.seconds ? t.seconds * 1000 : +t || 0; }
  function inApp() { return /Instagram|FBAN|FBAV|FB_IAB|TikTok|Snapchat|Twitter/i.test(navigator.userAgent || ""); }

  // Önizleme (Firebase yokken) için yerel veri
  var DEMO = {
    load: function () { try { return JSON.parse(localStorage.getItem("yy-tree-demo") || "{}"); } catch (e) { return {}; } },
    save: function (d) { try { localStorage.setItem("yy-tree-demo", JSON.stringify(d)); } catch (e) {} }
  };

  /* ---------------- Veri ---------------- */
  function getTree(id) {
    if (demo) { var d = DEMO.load(); return Promise.resolve(d.trees && d.trees[id] ? Object.assign({ id: id }, d.trees[id]) : null); }
    return F.fs.getDoc(F.fs.doc(F.db, "trees", id)).then(function (s) { return s.exists() ? Object.assign({ id: id }, s.data()) : null; });
  }
  function watchOrns(id, cb) {
    if (unsub) unsub();
    if (demo) { var d = DEMO.load(); cb(((d.orns || {})[id] || []).slice()); unsub = null; return; }
    unsub = F.fs.onSnapshot(F.fs.query(F.fs.collection(F.db, "trees", id, "ornaments"), F.fs.orderBy("at", "asc")), function (snap) {
      var l = []; snap.forEach(function (x) { l.push(Object.assign({ id: x.id }, x.data())); }); cb(l);
    }, function () { cb([]); });
  }
  function saveTree(data) {
    if (demo) { var d = DEMO.load(); d.trees = d.trees || {}; d.trees[me.uid] = Object.assign(d.trees[me.uid] || {}, data, { owner: me.uid, createdAt: Date.now() }); DEMO.save(d); return Promise.resolve(); }
    var ref = F.fs.doc(F.db, "trees", me.uid);
    return getTree(me.uid).then(function (ex) {
      if (ex) return F.fs.updateDoc(ref, { name: data.name, color: data.color, topper: data.topper });
      return F.fs.setDoc(ref, { owner: me.uid, name: data.name, color: data.color, topper: data.topper, createdAt: F.fs.serverTimestamp() });
    });
  }
  function sendGift(id, kind, from, text, img) {
    if (demo) {
      var d = DEMO.load(); d.orns = d.orns || {}; d.notes = d.notes || {}; var oid = "o" + Date.now();
      (d.orns[id] = d.orns[id] || []).push({ id: oid, kind: kind, from: from, at: Date.now() });
      (d.notes[id] = d.notes[id] || {})[oid] = Object.assign({ kind: kind, from: from, text: text, at: Date.now() }, img ? { img: img } : {}); DEMO.save(d); return Promise.resolve();
    }
    var fs = F.fs, col = fs.collection(F.db, "trees", id, "ornaments"), oref = fs.doc(col), nref = fs.doc(F.db, "trees", id, "notes", oref.id);
    var b = fs.writeBatch(F.db);
    b.set(oref, { kind: kind, from: from, at: fs.serverTimestamp() });
    var note = { kind: kind, from: from, text: text, at: fs.serverTimestamp() };
    if (img) { note.img = true; b.set(fs.doc(F.db, "trees", id, "noteImgs", oref.id), { img: img }); }
    b.set(nref, note);
    return b.commit();
  }
  function getNote(id, oid) {
    if (demo) { var d = DEMO.load(); return Promise.resolve(((d.notes || {})[id] || {})[oid] || null); }
    var fs = F.fs;
    return fs.getDoc(fs.doc(F.db, "trees", id, "notes", oid)).then(function (s) {
      var n = s.exists() ? s.data() : null; if (!n || n.img !== true) return n;
      return fs.getDoc(fs.doc(F.db, "trees", id, "noteImgs", oid)).then(function (i) { n.img = i.exists() ? i.data().img : null; return n; }, function () { n.img = null; return n; });
    });
  }
  function delGift(id, oid) {
    if (demo) { var d = DEMO.load(); d.orns[id] = (d.orns[id] || []).filter(function (o) { return o.id !== oid; }); if (d.notes && d.notes[id]) delete d.notes[id][oid]; DEMO.save(d); watchOrns(id, function (l) { orns = l; drawTree(); }); return Promise.resolve(); }
    var b = F.fs.writeBatch(F.db); b.delete(F.fs.doc(F.db, "trees", id, "ornaments", oid)); b.delete(F.fs.doc(F.db, "trees", id, "notes", oid)); b.delete(F.fs.doc(F.db, "trees", id, "noteImgs", oid)); return b.commit();
  }

  /* ---------------- Görünümler ---------------- */
  function isOwner() { return me && tree && tree.id === me.uid; }
  function drawTree() {
    var pages = Math.max(1, Math.ceil(orns.length / SLOTS_PER_PAGE)); if (page >= pages) page = pages - 1;
    var slice = orns.slice(page * SLOTS_PER_PAGE, page * SLOTS_PER_PAGE + SLOTS_PER_PAGE);
    var inner = slice.map(function (o, i) {
      var p = SLOTS[i];
      return '<g class="orn" data-oid="' + esc(o.id) + '" transform="translate(' + (p[0] - 20) + ' ' + (p[1] - 22) + ')" tabindex="0" role="button" aria-label="' + esc((ORN[o.kind] || ORN.top).n + (o.from ? " · " + o.from : "")) + '">' +
        '<svg viewBox="0 0 64 64" width="40" height="40">' + (ORN[o.kind] || ORN.top).s() + '</svg></g>';
    }).join("");
    var stage = $("#t-stage");
    stage.innerHTML = treeSvg(tree.color, tree.topper, inner) +
      slice.map(function (o, i) { var p = SLOTS[i]; return o.from && slice.length <= 14 ? '<span class="orn-name" style="left:' + (p[0] / 4) + '%;top:' + ((p[1] + 22) / 4.7) + '%">' + esc(o.from) + '</span>' : ""; }).join("") +
      (pages > 1 ? '<div class="t-pages"><button type="button" data-pg="-1" aria-label="Önceki">‹</button><span>' + (page + 1) + ' / ' + pages + '</span><button type="button" data-pg="1" aria-label="Sonraki">›</button></div>' : "");
    $("#t-count").textContent = orns.length;
    $$("[data-pg]", stage).forEach(function (b) { b.onclick = function () { page = Math.min(pages - 1, Math.max(0, page + +b.getAttribute("data-pg"))); drawTree(); }; });
    $$(".orn", stage).forEach(function (g) {
      var open = function () { openOrn(g.getAttribute("data-oid")); };
      g.addEventListener("click", open); g.addEventListener("keydown", function (e) { if (e.key === "Enter") open(); });
    });
  }
  function sheet(html) {
    closeSheet();
    var w = document.createElement("div"); w.className = "t-sheet-wrap"; w.innerHTML = '<div class="t-sheet" role="dialog" aria-modal="true"><button type="button" class="t-x" aria-label="Kapat">×</button>' + html + '</div>';
    document.body.appendChild(w); requestAnimationFrame(function () { w.classList.add("on"); });
    w.addEventListener("click", function (e) { if (e.target === w || e.target.classList.contains("t-x")) closeSheet(); });
    return $(".t-sheet", w);
  }
  function closeSheet() { var w = $(".t-sheet-wrap"); if (w) w.remove(); }
  function lockedCard(o) {
    return '<div class="t-card"><div class="t-card-orn">' + ornSvg(o.kind, 64) + '</div><p class="t-from">Kimden: <b>' + esc(o.from || "Gizli") + '</b></p>' +
      '<div class="t-lock"><p class="t-lock-t">🔒 1 Ocak\'ta açılacak</p><p class="t-left">Kalan gün: <b>' + daysLeft() + '</b></p></div></div>';
  }
  function openOrn(oid) {
    var o = orns.filter(function (x) { return x.id === oid; })[0]; if (!o) return;
    if (!isOwner() || !opened()) { sheet(lockedCard(o) + (isOwner() ? "" : '<p class="muted t-note">Mesajları yalnızca ağacın sahibi okuyabilir.</p>')); return; }
    var sh = sheet('<div class="t-card"><div class="t-card-orn">' + ornSvg(o.kind, 64) + '</div><p class="t-from">Kimden: <b>' + esc(o.from || "Gizli") + '</b></p><div class="t-msg">Yükleniyor…</div></div><button type="button" class="t-del">Bu mesajı sil</button>');
    getNote(tree.id, oid).then(function (n) {
      $(".t-msg", sh).textContent = n ? n.text : "Mesaj bulunamadı.";
      if (n && typeof n.img === "string") { var im = document.createElement("img"); im.className = "t-msg-img"; im.alt = "Mesajdaki fotoğraf"; im.src = n.img; $(".t-msg", sh).after(im); }
    }).catch(function () { $(".t-msg", sh).textContent = "Mesaj açılamadı."; });
    $(".t-del", sh).onclick = function () { if (!confirm("Bu mesaj silinsin mi?")) return; delGift(tree.id, oid).then(function () { closeSheet(); toast("Silindi."); }); };
  }

  function viewTree(t) {
    tree = t; page = 0;
    var owner = isOwner();
    root.innerHTML =
      '<div class="t-head"><p class="eyebrow">Noel Ağacı · ZÜLÇAL\'27</p><h1 class="t-title">' + esc(t.name) + '</h1>' +
      '<p class="t-meta"><span>🎁 <b id="t-count">0</b> mesaj</span><span>' + (opened() ? "Mesajlar açıldı" : "🔒 1 Ocak'ta açılır · " + daysLeft() + " gün") + '</span></p></div>' +
      '<div class="t-stage" id="t-stage"></div>' +
      '<div class="t-actions">' + (owner
        ? '<button type="button" class="btn t-story-btn">Hikâyede paylaş 📸</button><button type="button" class="btn ghost t-share">Linki paylaş ↗</button><button type="button" class="btn ghost t-edit">Düzenle</button>'
        : '<button type="button" class="btn t-gift">Süs + mesaj bırak <span class="arrow">→</span></button><a class="btn ghost" href="agac.html">Kendi ağacını oluştur</a>') + '</div>' +
      (owner ? '<p class="muted t-hint">' + (opened() ? "Süslere dokunarak mesajları oku." : "Linkini paylaş; arkadaşların süs ve mesaj bıraksın. Mesajlar 1 Ocak 2027'de açılır.") + '</p>' : '<p class="muted t-hint">Mesajını yalnızca ağacın sahibi okuyabilir; 1 Ocak\'ta açılır.</p>');
    watchOrns(t.id, function (l) { orns = l; drawTree(); });
    var sh = $(".t-share"); if (sh) sh.onclick = function () { share(t); };
    var ed = $(".t-edit"); if (ed) ed.onclick = function () { wizard(t); };
    var sb = $(".t-story-btn"); if (sb) sb.onclick = function () { storyFlow(t); };
    var gf = $(".t-gift"); if (gf) gf.onclick = function () { giftFlow(t); };
  }
  function share(t) {
    var url = shareUrl(t.id), txt = "Noel ağacımı süsle, bana bir mesaj bırak! 🎄 " + url;
    if (navigator.share) { navigator.share({ title: t.name, text: "Noel ağacımı süsle, bana bir mesaj bırak! 🎄", url: url }).catch(function () {}); return; }
    var s = sheet('<h2 class="t-h2">Ağacını paylaş</h2><input class="t-input" readonly value="' + esc(url) + '"><div class="t-share-row"><button type="button" class="btn sm t-copy">Linki kopyala</button><a class="btn sm ghost" target="_blank" rel="noopener" href="https://wa.me/?text=' + encodeURIComponent(txt) + '">WhatsApp</a></div><p class="muted t-note">Instagram için: linki kopyala, hikâyene "Bağlantı" çıkartmasıyla ekle.</p>');
    $(".t-copy", s).onclick = function () { (navigator.clipboard ? navigator.clipboard.writeText(url) : Promise.reject()).then(function () { toast("Link kopyalandı."); }).catch(function () { $(".t-input", s).select(); document.execCommand("copy"); toast("Link kopyalandı."); }); };
  }
  /* ---------- Hazır hikâye görseli (1080×1920) — altında ağacın linki ---------- */
  function ornInner(list) {
    return list.slice(0, SLOTS_PER_PAGE).map(function (o, i) { var p = SLOTS[i];
      return '<g transform="translate(' + (p[0] - 20) + ' ' + (p[1] - 22) + ')"><svg viewBox="0 0 64 64" width="40" height="40">' + (ORN[o.kind] || ORN.top).s() + '</svg></g>'; }).join("");
  }
  var storyFontsP = null;
  function storyFonts() {
    if (storyFontsP) return storyFontsP;
    if (!window.FontFace || !document.fonts) return (storyFontsP = Promise.resolve());
    var L = "U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD",
        E = "U+0100-02AF,U+1E00-1EFF,U+2020,U+20A0-20AB,U+20AD-20C0,U+2113,U+2C60-2C7F,U+A720-A7FF";
    var list = [["YYStoryDisplay", "playfair-display", "900"], ["YYStoryScript", "great-vibes", "400"], ["YYStorySans", "montserrat", "500"]];
    var ps = [];
    list.forEach(function (f) {
      [["latin", L], ["latin-ext", E]].forEach(function (r) {
        var ff = new FontFace(f[0], "url(assets/fonts/" + f[1] + "-" + r[0] + "-" + f[2] + "-normal.woff2)", { weight: f[2], unicodeRange: r[1] });
        ps.push(ff.load().then(function (x) { document.fonts.add(x); }).catch(function () {}));
      });
    });
    return (storyFontsP = Promise.all(ps));
  }
  function loadImg(src) { return new Promise(function (res) { var i = new Image(); i.onload = function () { res(i); }; i.onerror = function () { res(null); }; i.src = src; }); }
  function softImg(img, w, h) {
    var c = document.createElement("canvas"); c.width = w; c.height = h; var k = c.getContext("2d");
    k.drawImage(img, 0, 0, w, h); k.globalCompositeOperation = "destination-in";
    var g = k.createRadialGradient(w / 2, h / 2, Math.min(w, h) * .12, w / 2, h / 2, Math.max(w, h) * .5);
    g.addColorStop(0, "rgba(0,0,0,1)"); g.addColorStop(.6, "rgba(0,0,0,.6)"); g.addColorStop(1, "rgba(0,0,0,0)");
    k.fillStyle = g; k.fillRect(0, 0, w, h); return c;
  }
  function spaced(x, str, cx, y, sp) {
    var chars = Array.from(str), w = 0;
    chars.forEach(function (c) { w += x.measureText(c).width + sp; }); w -= sp;
    var px = cx - w / 2; x.textAlign = "left";
    chars.forEach(function (c) { x.fillText(c, px, y); px += x.measureText(c).width + sp; });
    x.textAlign = "center";
  }
  function fitFont(x, txt, weight, size, fam, maxW) { x.font = weight + " " + size + "px " + fam; while (x.measureText(txt).width > maxW && size > 20) { size -= 4; x.font = weight + " " + size + "px " + fam; } return size; }
  function storyImage(t) {
    var W = 1080, H = 1920, cv = document.createElement("canvas"); cv.width = W; cv.height = H;
    var x = cv.getContext("2d");
    var DISP = "YYStoryDisplay, 'Playfair Display', Georgia, serif", SCR = "YYStoryScript, 'Great Vibes', cursive", SANS = "YYStorySans, Montserrat, system-ui, sans-serif";
    var svg = treeSvg(t.color, t.topper, ornInner(orns)).replace('<svg class="tree-svg"', '<svg width="560" height="658"');
    if (svg.indexOf("xmlns=") < 0) svg = svg.replace("<svg", '<svg xmlns="http://www.w3.org/2000/svg"');
    return Promise.all([storyFonts(), Promise.resolve(null), Promise.resolve(null), Promise.resolve(null),
      loadImg("data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg))]).then(function (r) {
      var swirl = r[1], ca = r[2], cb = r[3], tree = r[4];
      var sky = x.createLinearGradient(0, 0, 0, H); sky.addColorStop(0, "#0b2a4d"); sky.addColorStop(1, "#14518a"); x.fillStyle = sky; x.fillRect(0, 0, W, H);
      if (swirl) { x.globalAlpha = .55; x.drawImage(swirl, -460, 560, 2000, 1322); }
      var v = x.createRadialGradient(W / 2, 960, 200, W / 2, 960, 1150); v.addColorStop(0, "rgba(0,0,0,0)"); v.addColorStop(1, "rgba(0,0,0,.85)");
      x.globalAlpha = 1; x.fillStyle = v; x.fillRect(0, 0, W, H);
      if (ca) { var sa = softImg(ca, 1000, 624); x.globalAlpha = .7; x.drawImage(sa, -260, -250); x.globalAlpha = .55; x.save(); x.translate(W + 300, H + 230); x.scale(-1, -1); x.drawImage(sa, 0, 0); x.restore(); }
      if (cb) { var sb = softImg(cb, 700, 436); x.globalAlpha = .45; x.save(); x.translate(W + 220, -170); x.scale(-1, 1); x.drawImage(sb, 0, 0); x.restore(); }
      x.globalAlpha = 1; x.textAlign = "center"; x.textBaseline = "alphabetic";
      for (var i = 0; i < 70; i++) { x.globalAlpha = .15 + Math.random() * .45; x.fillStyle = "#fff"; x.beginPath(); x.arc(Math.random() * W, 300 + Math.random() * 1300, 1 + Math.random() * 2.4, 0, 7); x.fill(); }
      x.globalAlpha = 1;
      var cream = "#fbecd6", red = "#d81e1e";
      x.fillStyle = cream; x.font = "500 34px " + SANS; spaced(x, "ZÜL YÜKSELİŞ ÇALIŞTAYI", W / 2, 300, 9);
      x.font = "900 270px " + DISP; x.fillText("NOEL", W / 2, 540);
      fitFont(x, "AĞACIMI", "900", 150, DISP, W - 120); x.fillText("AĞACIMI", W / 2, 690);
      x.fillStyle = red; x.font = "400 190px " + SCR; x.save(); x.shadowColor = "rgba(0,0,0,.6)"; x.shadowBlur = 18; x.fillText("Süsle", W / 2 + 150, 800); x.restore();
      if (tree) x.drawImage(tree, 260, 800, 560, 658);
      x.fillStyle = "rgba(251,236,214,.85)"; x.font = "500 30px " + SANS;
      var nm = String(t.name || "").toLocaleUpperCase("tr-TR"); fitFont(x, nm, "500", 30, SANS, W - 200);
      spaced(x, nm, W / 2, 1500, 6);
      x.fillStyle = "rgba(251,236,214,.6)"; x.font = "500 26px " + SANS;
      spaced(x, "MESAJLAR 1 OCAK 2027'DE AÇILIR", W / 2, 1545, 5);
      x.fillStyle = cream; x.font = "500 29px " + SANS; spaced(x, "MESAJ BIRAKMAK İÇİN BAĞLANTIYA DOKUN", W / 2, 1640, 5);
      x.beginPath(); x.moveTo(W / 2 - 16, 1662); x.lineTo(W / 2 + 16, 1662); x.lineTo(W / 2, 1678); x.closePath(); x.fill();
      x.fillStyle = "#111"; roundRect(x, 180, 1694, 720, 150, 75); x.fill();
      x.strokeStyle = "rgba(251,236,214,.55)"; x.lineWidth = 3; x.stroke();
      return new Promise(function (res, rej) { cv.toBlob(function (b) { b ? res(b) : rej(new Error("blob")); }, "image/png"); });
    });
  }
  function roundRect(x, a, b, w, h, r) { x.beginPath(); x.moveTo(a + r, b); x.arcTo(a + w, b, a + w, b + h, r); x.arcTo(a + w, b + h, a, b + h, r); x.arcTo(a, b + h, a, b, r); x.arcTo(a, b, a + w, b, r); x.closePath(); }
  function storyFlow(t) {
    var s = sheet('<h2 class="t-h2">Hikâye görseli</h2><p class="muted">Hazırlanıyor…</p>');
    var url = shareUrl(t.id);
    (document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).then(function () { return storyImage(t); }).then(function (blob) {
      var file = new File([blob], "noel-agacim.png", { type: "image/png" }), obj = URL.createObjectURL(blob);
      s = sheet('<h2 class="t-h2">Hikâye görselin hazır 📸</h2><img class="t-story" src="' + obj + '" alt="Hikâye görseli önizlemesi">' +
        '<div class="t-share-row"><button type="button" class="btn sm t-sh">Paylaş / kaydet</button><button type="button" class="btn sm ghost t-cp">Linki kopyala</button></div>' +
        '<p class="muted t-note">Instagram\'da: görseli hikâyene ekle, <b>Linki kopyala</b>\'ya bas ve <b>“Bağlantı”</b> çıkartmasını alttaki boş kutunun üstüne koy.</p>');
      $(".t-sh", s).onclick = function () {
        if (navigator.canShare && navigator.canShare({ files: [file] })) { navigator.share({ files: [file], text: "Ağacımı süsle, bana bir mesaj bırak! 🎄 " + url }).catch(function () {}); return; }
        var a = document.createElement("a"); a.href = obj; a.download = "noel-agacim.png"; document.body.appendChild(a); a.click(); a.remove(); toast("Görsel indirildi.");
      };
      $(".t-cp", s).onclick = function () { (navigator.clipboard ? navigator.clipboard.writeText(url) : Promise.reject()).then(function () { toast("Link kopyalandı."); }).catch(function () { window.prompt("Linki kopyala:", url); }); };
    }).catch(function () { $(".muted", s).textContent = "Görsel hazırlanamadı, tekrar dene."; });
  }
  // Fotoğrafı tarayıcıda küçült: en fazla 1080 px, JPEG, ~600 KB altı
  function shrinkPhoto(file) {
    return new Promise(function (res, rej) {
      if (!file || !/^image\//.test(file.type)) return rej(new Error("type"));
      var u = URL.createObjectURL(file), im = new Image();
      im.onload = function () {
        var max = 1080, w = im.naturalWidth, h = im.naturalHeight, k = Math.min(1, max / Math.max(w, h));
        var out = null;
        for (var tries = 0; tries < 6; tries++) {
          var c = document.createElement("canvas"); c.width = Math.round(w * k); c.height = Math.round(h * k);
          var x = c.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height); x.drawImage(im, 0, 0, c.width, c.height);
          out = c.toDataURL("image/jpeg", tries < 3 ? .82 - tries * .12 : .6);
          if (out.length < 600000) break;
          k *= .8;
        }
        URL.revokeObjectURL(u); out && out.length < 880000 ? res(out) : rej(new Error("size"));
      };
      im.onerror = function () { URL.revokeObjectURL(u); rej(new Error("read")); };
      im.src = u;
    });
  }
  function giftFlow(t) {
    var kinds = Object.keys(ORN), pick = null;
    var s = sheet('<h2 class="t-h2">Bir süs seç</h2><div class="t-orn-grid">' + kinds.map(function (k) { return '<button type="button" class="t-orn" data-k="' + k + '" aria-label="' + esc(ORN[k].n) + '">' + ornSvg(k, 52) + '</button>'; }).join("") + '</div><button type="button" class="btn t-next" disabled>İleri</button>');
    $$(".t-orn", s).forEach(function (b) { b.onclick = function () { $$(".t-orn", s).forEach(function (x) { x.classList.remove("on"); }); b.classList.add("on"); pick = b.getAttribute("data-k"); $(".t-next", s).disabled = false; }; });
    $(".t-next", s).onclick = function () {
      var f = sheet('<h2 class="t-h2">Mesajını yaz</h2><div class="t-card-orn sm">' + ornSvg(pick, 56) + '</div>' +
        '<label class="t-lbl">Kimden<input class="t-input" id="t-from" maxlength="30" placeholder="Adını yaz…"></label>' +
        '<label class="t-chk"><input type="checkbox" id="t-anon"> Adımı gizle</label>' +
        '<label class="t-lbl">Mesajın<textarea class="t-input" id="t-text" maxlength="500" rows="6" placeholder="Yeni yıl dileklerini yaz…"></textarea></label><p class="muted t-count"><span id="t-len">0</span>/500</p>' +
        '<div class="t-photo"><label class="btn sm ghost t-photo-btn">📷 Fotoğraf ekle<input type="file" accept="image/*" id="t-img" hidden></label><span class="muted t-photo-hint">İsteğe bağlı</span><div class="t-photo-prev" hidden><img alt="Eklenen fotoğraf"><button type="button" class="t-photo-x" aria-label="Fotoğrafı kaldır">×</button></div></div>' +
        '<button type="button" class="btn t-send">Gönder 🎁</button><p class="muted t-note">Mesajını yalnızca ' + esc(t.name) + ' sahibi okuyabilir; 1 Ocak 2027\'de açılır.</p>');
      var img = null, pv = $(".t-photo-prev", f);
      $("#t-img", f).onchange = function (e) {
        var file = e.target.files && e.target.files[0]; e.target.value = ""; if (!file) return;
        $(".t-photo-hint", f).textContent = "Hazırlanıyor…";
        shrinkPhoto(file).then(function (d) { img = d; $("img", pv).src = d; pv.hidden = false; $(".t-photo-hint", f).textContent = ""; })
          .catch(function () { img = null; $(".t-photo-hint", f).textContent = "Bu fotoğraf eklenemedi."; });
      };
      $(".t-photo-x", f).onclick = function () { img = null; pv.hidden = true; $(".t-photo-hint", f).textContent = "İsteğe bağlı"; };
      var tx = $("#t-text", f); tx.oninput = function () { $("#t-len", f).textContent = tx.value.length; };
      $("#t-anon", f).onchange = function (e) { $("#t-from", f).disabled = e.target.checked; };
      $(".t-send", f).onclick = function () {
        var text = tx.value.trim(), from = $("#t-anon", f).checked ? "" : $("#t-from", f).value.trim().slice(0, 30);
        if (text.length < 2) { toast("Bir mesaj yaz."); tx.focus(); return; }
        var b = this; b.disabled = true; b.textContent = "Gönderiliyor…";
        sendGift(t.id, pick, from, text.slice(0, 500), img).then(function () {
          if (demo) watchOrns(t.id, function (l) { orns = l; drawTree(); });
          sheet('<div class="t-card"><div class="t-card-orn">' + ornSvg(pick, 72) + '</div><h2 class="t-h2">Süsün ağaçta! 🎄</h2><p class="muted">Mesajın 1 Ocak\'ta açılacak.</p></div><a class="btn" href="agac.html">Sen de kendi ağacını oluştur →</a>');
        }).catch(function (e) { b.disabled = false; b.textContent = "Gönder 🎁"; toast("Gönderilemedi (" + ((e && e.code) || "hata") + ")."); });
      };
    };
  }
  function wizard(existing) {
    var st = { name: existing ? existing.name : "", color: existing ? existing.color : "yesil", topper: existing ? existing.topper : "yildiz" };
    root.innerHTML = '<div class="t-head"><p class="eyebrow">Noel Ağacı · ZÜLÇAL\'27</p><h1 class="t-title">' + (existing ? "Ağacını düzenle" : "Ağacını oluştur") + '</h1><p class="muted">Arkadaşların ağacına süs ve mesaj bırakır; mesajlar <b>1 Ocak 2027</b>\'de açılır.</p></div>' +
      '<div class="t-wiz"><div class="t-preview" id="t-prev"></div><div class="t-opts">' +
      '<label class="t-lbl">Ağacının adı<input class="t-input" id="t-name" maxlength="30" placeholder="Ör. Ayşe\'nin Ağacı" value="' + esc(st.name) + '"></label>' +
      '<p class="t-lbl">Renk</p><div class="t-swatches">' + Object.keys(COLORS).map(function (k) { return '<button type="button" class="t-sw" data-c="' + k + '" style="--c:' + COLORS[k].a + '" aria-label="' + esc(COLORS[k].name) + '" title="' + esc(COLORS[k].name) + '"></button>'; }).join("") + '</div>' +
      '<p class="t-lbl">Tepe süsü</p><div class="t-toppers">' + Object.keys(TOPPERS).map(function (k) { return '<button type="button" class="t-tp" data-t="' + k + '"><svg viewBox="160 22 80 80" width="44" height="44">' + topperSvg(k, 200, 62) + '</svg><span>' + esc(TOPPERS[k]) + '</span></button>'; }).join("") + '</div>' +
      '<button type="button" class="btn t-save">' + (existing ? "Kaydet" : "Ağacımı oluştur 🎄") + '</button></div></div>';
    function prev() {
      $("#t-prev").innerHTML = treeSvg(st.color, st.topper, "");
      $$(".t-sw").forEach(function (b) { b.classList.toggle("on", b.getAttribute("data-c") === st.color); });
      $$(".t-tp").forEach(function (b) { b.classList.toggle("on", b.getAttribute("data-t") === st.topper); });
    }
    $$(".t-sw").forEach(function (b) { b.onclick = function () { st.color = b.getAttribute("data-c"); prev(); }; });
    $$(".t-tp").forEach(function (b) { b.onclick = function () { st.topper = b.getAttribute("data-t"); prev(); }; });
    prev();
    $(".t-save").onclick = function () {
      st.name = $("#t-name").value.trim().slice(0, 30);
      if (st.name.length < 2) { toast("Ağacına bir isim ver."); $("#t-name").focus(); return; }
      var b = this; b.disabled = true;
      saveTree(st).then(function () { return getTree(me.uid); }).then(function (t) { viewTree(t); if (!existing) setTimeout(function () { storyFlow(t); }, 400); })
        .catch(function (e) { b.disabled = false; toast("Kaydedilemedi (" + ((e && e.code) || "hata") + ")."); });
    };
  }
  function loginView() {
    root.innerHTML = '<div class="t-head"><p class="eyebrow">Noel Ağacı · ZÜLÇAL\'27</p><h1 class="t-title">Kendi Noel ağacını oluştur</h1>' +
      '<p class="muted">Ağacını aç, linkini paylaş; arkadaşların süs ve mesaj bıraksın. Mesajlar <b>1 Ocak 2027</b>\'de açılır.</p></div>' +
      '<div class="t-preview solo">' + treeSvg("yesil", "yinyang", "") + '</div>' +
      '<div class="t-actions"><button type="button" class="btn t-login">Google ile giriş yap ve oluştur</button></div>' +
      (inApp() ? '<p class="muted t-hint">Instagram içinden Google ile giriş çalışmaz: sağ üstteki <b>•••</b> menüsünden <b>“Tarayıcıda aç”</b> seç.</p>' : "");
    $(".t-login").onclick = function () {
      if (demo) { me = { uid: "demo-me", displayName: "Önizleme" }; start(); return; }
      var pr = new F.au.GoogleAuthProvider();
      F.au.signInWithPopup(F.auth, pr).catch(function (e) { if (e && /popup/.test(e.code || "")) return F.au.signInWithRedirect(F.auth, pr); toast("Giriş yapılamadı (" + ((e && e.code) || "hata") + ")."); });
    };
  }
  function notFound() {
    root.innerHTML = '<div class="t-head"><h1 class="t-title">Ağaç bulunamadı</h1><p class="muted">Link hatalı olabilir ya da ağaç silinmiş.</p></div><div class="t-actions"><a class="btn" href="agac.html">Kendi ağacını oluştur</a></div>';
  }

  function start() {
    if (TID) { getTree(TID).then(function (t) { if (t) viewTree(t); else notFound(); }).catch(notFound); return; }
    if (!me) { loginView(); return; }
    getTree(me.uid).then(function (t) { if (t) viewTree(t); else wizard(null); }).catch(function () { wizard(null); });
  }

  root.innerHTML = '<p class="muted" style="text-align:center;padding:60px 0">Yükleniyor…</p>';
  if (demo) { var dd = DEMO.load(); me = dd.me || null; if (!me && !TID) { /* önizlemede giriş butonuyla */ } start(); return; }
  YYfb().then(function (f) {
    F = f; var first = true;
    F.au.getRedirectResult(F.auth).catch(function () {});
    F.au.onAuthStateChanged(F.auth, function (u) { me = u; if (first || !TID) start(); first = false; });
  }).catch(function () { root.innerHTML = '<p class="muted">Bağlantı kurulamadı, sayfayı yenile.</p>'; });
})();
