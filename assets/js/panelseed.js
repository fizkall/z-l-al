/* Önizleme modu için örnek veri (yalnızca Firebase bağlı değilken kullanılır). */
window.YYPanelSeed = function () {
  var C = window.YY, now = Date.now(), H = 36e5;
  var first = ["Deniz", "Ece", "Mert", "Zeynep", "Kerem", "Selin", "Arda", "Nehir", "Emir", "Defne", "Bora", "İpek", "Kaan", "Ela", "Yiğit", "Duru", "Efe", "Lara", "Can", "Asya"];
  var last = ["Aydın", "Kaya", "Demir", "Arslan", "Öztürk", "Çelik", "Yıldız", "Şahin", "Koç", "Aksoy", "Kurt", "Erdem", "Polat", "Tekin", "Güneş"];
  var d = { settings: {}, bans: {}, users: {}, participants: {}, codes: {}, presence: {}, usage: {}, checks: {}, stats: {}, entries: {}, messages: {}, incidents: {}, prizes: {}, team: {}, roles: {}, photos: {} };
  var types = ["delege", "delege", "delege", "delege", "moderator", "akas"];
  d.settings.event = YYmerge(C.defaults, { apps: { moderator: true, akas: true, ekip: true, delege: true }, stock: { su: 120, yemek: 70 },
    rules: [{ at: 10, text: "10. gelen katılımcıya Zül rozeti" }, { at: 25, text: "25. gelen katılımcıya kitap seti" }, { at: 50, text: "50. gelen katılımcıya sürpriz hediye" }],
    specialDays: [{ date: (function () { var t = new Date(now + 9 * 864e5); return String(t.getMonth() + 1).padStart(2, "0") + "-" + String(t.getDate()).padStart(2, "0"); })(), title: "Çalıştay açılışı" }] });
  var su = 0, ye = 0;
  for (var i = 0; i < 40; i++) {
    var uid = "u" + (100 + i), name = first[i % first.length] + " " + last[(i * 7) % last.length], code = YYCode.generate(), t = types[i % types.length];
    var com = C.committees[i % C.committees.length].name;
    d.participants[uid] = { uid: uid, name: name, nameLower: name.toLocaleLowerCase("tr-TR"), email: name.toLocaleLowerCase("tr-TR").replace(/\s/g, ".").replace(/[çğıöşü]/g, function (c) { return { ç: "c", ğ: "g", ı: "i", ö: "o", ş: "s", ü: "u" }[c]; }) + "@ornek.com",
      phone: "0532 000 " + String(1000 + i).slice(-4, -2) + " " + String(1000 + i).slice(-2), types: [t], committee: com, code: code, createdAt: now - (40 - i) * 5 * H };
    d.codes[code] = { uid: uid };
    if (i < 27) {
      var tin = now - (27 - i) * 7 * 60000;
      d.presence[uid] = { inside: i < 22, firstIn: tin, lastIn: tin, lastOut: i >= 22 ? tin + 40 * 60000 : null, entries: 1 };
      d.entries["e" + i] = { uid: uid, code: code, name: name, dir: "in", dup: false, at: tin, by: "guvenlik@ornek.com" };
      var s1 = i % 4, y1 = i % 3 === 0 ? 1 : 0; d.usage[uid] = { su: Math.min(3, s1), yemek: y1 }; su += Math.min(3, s1); ye += y1;
      if (i % 2 === 0) d.checks[uid] = { kit: { zarf: true, yaka: true }, sessions: { a1: true } };
    }
  }
  d.stats.dist = { su: su, yemek: ye };
  Object.keys(d.participants).forEach(function (k, i) { var p = d.participants[k]; d.users[k] = { uid: k, name: p.name, email: p.email, provider: i % 3 ? "google.com" : "password", createdAt: p.createdAt - H, lastLogin: now - i * H, page: "/ekip-basvuru.html" }; });
  for (var j = 0; j < 9; j++) { var nm = first[(j + 5) % first.length] + " " + last[(j * 3) % last.length]; d.users["v" + j] = { uid: "v" + j, name: nm, email: "kayit" + j + "@ornek.com", provider: "google.com", createdAt: now - j * 3 * H, lastLogin: now - j * H, page: "/ekip-basvuru.html" }; }
  d.entries.dup1 = { uid: "u103", code: d.participants.u103.code, name: d.participants.u103.name, dir: "in", dup: true, at: now - 6 * 60000, by: "guvenlik@ornek.com" };
  var team = [["Ada Yalçın", "Genel Koordinatör", "Genel Koordinasyon", true, "03-14"], ["Barış Tunç", "Akademi Başkanı", "Akademi", true, ""], ["Cemre Aslan", "Delegasyon Başkanı", "Delegasyon", true, ""],
    ["Doruk Er", "Saha & Güvenlik Kaptanı", "Saha & Güvenlik", true, ""], ["Eylül Sezer", "İkram Kaptanı", "İkram", true, ""], ["Fırat Uçar", "Press Başkanı", "Press", true, ""],
    ["Gizem Ateş", "Organizasyon Başkanı", "Organizasyon", true, ""], ["Kaan Işık", "IT Başkanı", "IT", true, ""], ["Harun Pek", "Saha & Güvenlik", "Saha & Güvenlik", false, ""], ["Irmak Su", "İkram", "İkram", false, ""]];
  team.forEach(function (x, i) { var bd = x[4]; if (i === 1 || i === 6) { var t = new Date(now + (i === 1 ? 3 : 20) * 864e5); bd = String(t.getMonth() + 1).padStart(2, "0") + "-" + String(t.getDate()).padStart(2, "0"); } d.team["t" + i] = { name: x[0], title: x[1], dept: x[2], head: x[3], birthday: bd, at: now }; });
  d.roles["guvenlik@ornek.com"] = { role: "GUVENLIK", dept: "Saha & Güvenlik", name: "Harun Pek", task: "Ana kapı · 09:00–13:00" };
  d.roles["ikram@ornek.com"] = { role: "IKRAM", dept: "İkram", name: "Irmak Su", task: "Su standı" };
  d.roles["kapi2@ornek.com"] = { role: "YETKILI", dept: "Saha & Güvenlik", name: "Selin Kaya", perms: ["giris", "telsiz"], task: "Yan kapı" };
  d.roles["it.destek@ornek.com"] = { role: "YETKILI", dept: "IT", name: "Mert Ak", perms: ["basvuru"] };
  d.roles["akademi@ornek.com"] = { role: "KAPTAN", dept: "Akademi", name: "Barış Tunç" };
  d.incidents.i1 = { title: "Ana kapıda yoğunluk", location: "Ana kapı", severity: "Yüksek", dept: "Saha & Güvenlik", desc: "Giriş sırası uzadı, ikinci okuyucu lazım.", status: "Açık", by: "guvenlik@ornek.com", byName: "Harun Pek", at: now - 12 * 60000, log: [] };
  d.incidents.i2 = { title: "B salonunda projeksiyon çalışmıyor", location: "B salonu", severity: "Orta", dept: "Organizasyon", desc: "", status: "İnceleniyor", by: "akademi@ornek.com", byName: "Barış Tunç", at: now - 50 * 60000, log: [{ s: "İnceleniyor", by: "Ada Yalçın", at: now - 40 * 60000 }] };
  d.incidents.i3 = { title: "Kayıp telefon", location: "Kantin", severity: "Düşük", dept: "Saha & Güvenlik", desc: "Siyah kılıflı telefon güvenliğe teslim edildi.", status: "Çözüldü", by: "guvenlik@ornek.com", byName: "Harun Pek", at: now - 3 * H, log: [{ s: "Çözüldü", by: "Doruk Er", at: now - 2 * H }] };
  [["Harun Pek", "guvenlik@ornek.com", "Ana kapı açıldı, akış normal.", false, 70], ["Doruk Er", "doruk@ornek.com", "Arka kapıyı kapatıyoruz, herkes ana kapıdan.", false, 45], ["Harun Pek", "guvenlik@ornek.com", "Kapı yoğun, destek lazım", true, 14]].forEach(function (m, i) {
    d.messages["m" + i] = { name: m[0], by: m[1], text: m[2], urgent: m[3], role: "GUVENLIK", dept: "Saha & Güvenlik", at: now - m[4] * 60000 };
  });
  d.prizes.p1 = { uid: "u101", name: d.participants.u101.name, code: d.participants.u101.code, type: "epin", title: "Kitap e-pin", value: "YY27-EPIN-4F2K", at: now - H, by: "onizleme@ornek.com" };
  return d;
};
