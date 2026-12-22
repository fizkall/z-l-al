/* Başvurular modülü — yetkili paneline gömülür (YYApps.mount). Komite / AKAS / delege
   bölümleri, durum, puan, not, arama, CSV. KAPTAN yalnızca kendi departmanını görür. */
(function () {
  "use strict";
  var C = window.YY, esc = function (s) { return window.YYesc(s); };
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  var STATUSES = ["Yeni", "İnceleniyor", "Kısa liste", "Kabul", "Ret"];
  var ST_LABEL = { "Yeni": "Yeni", "İnceleniyor": "İnceleniyor", "Kısa liste": "Kısa listede", "Kabul": "Kabul edildi", "Ret": "Reddedildi" };
  var ST_CLASS = { "Yeni": "s-new", "İnceleniyor": "s-rev", "Kısa liste": "s-short", "Kabul": "s-ok", "Ret": "s-no" };
  var L = { name: "Ad Soyad", email: "E-posta", phone: "Telefon", school: "Okul / Üniversite", grade: "Sınıf", city: "Şehir", ig: "Instagram kullanıcı adı", birth: "Doğum tarihi",
    neden: "Neden moderatör olmak istiyorsun?", motiv: "Motivasyon mektubu", alt: "Alternatif tercih", modCount: "Daha önce kaç kez moderatörlük / komite başkanlığı yaptın?",
    events: "Kaç çalıştay / konferansa katıldın?", interview: "Mülakat tercihin", dNeden: "Neden bu komite?", d2: "İkinci tercih", eNeden: "Ekibimize katılmak için motivasyonun nedir? Seni neden ekibimize alalım?", eTime: "Hazırlık sürecinde haftada ne kadar zaman ayırabilirsin?", eExp: "Başvuracağın departmana ait deneyimlerin", dExp: "Daha önce kaç çalıştay / konferansa katıldın?", prefs: "Çalışmak istediğin komiteler", akasExp: "Daha önce AKAS, raportör ya da benzeri bir akademik görevde bulundun mu?", report: "Rapor örneği bağlantısı" };
  var HIDE = ["KVKK onayı", "Koşullar onayı", "katilim"];

  var A = C.auth || {}, demo = !window.YYfbReady, state = { items: [], section: null, status: "all", q: "", sort: "new", sheetUrl: "" }, F = null, ctx = {};
  var CONSOLE = "https://console.firebase.google.com/project/" + (((A.firebase || {}).projectId) || "") + "/firestore/data/~2Fapplications";
  var root;

  // Departman kaptanı / yetkilisi yalnızca kendi departmanının başvurularını görür
  function itemDept(i) { return i.dept || (i.type === "delege" ? "Delegasyon" : i.type === "ekip" ? "" : "Akademi"); }
  // Akademi başkanı/yetkilisi Delegasyon başvurularını da görür
  function seeDepts() { return !ctx.dept ? null : ctx.dept === "Akademi" ? ["Akademi", "Delegasyon"] : (ctx.dept === "Saha" || ctx.dept === "Güvenlik") ? [ctx.dept, "Saha & Güvenlik"] : [ctx.dept]; }   // eski ortak departmandan gelen başvurular ikisine de görünür
  function sees(d) { var s = seeDepts(); return !s || s.indexOf(d) > -1; }
  function mine(items) { return ctx.dept ? items.filter(function (i) { return sees(itemDept(i)); }) : items; }

  /* ---------------- Firebase ---------------- */
  function fbList() {
    var fs = F.fs;
    var col = fs.collection(F.db, "applications");
    var sd = seeDepts();
    var q = !sd ? col : sd.length > 1 ? fs.query(col, fs.where("dept", "in", sd)) : fs.query(col, fs.where("dept", "==", sd[0]));
    return fs.getDocs(q).then(function (qs) {
      var out = [];
      qs.forEach(function (d) {
        var x = d.data(), ts = x.createdAt && x.createdAt.toDate ? x.createdAt.toDate() : new Date();
        out.push({ id: d.id, ts: ts.getTime(), code: x.code || "", dept: x.dept || "", ref: x.ref || d.id, type: x.type, committee: x.committee || "", when: fmtDate(ts), status: x.status || "Yeni", score: x.score || "", note: x.note || "",
          enes: !!(x.enesOk && x.enesOk.ok), enesWhen: x.enesOk && x.enesOk.at && x.enesOk.at.toDate ? fmtDate(x.enesOk.at.toDate()) : "",
          decision: x.decision ? { by: x.decision.by || "", name: x.decision.name || "", note: x.decision.note || "", when: x.decision.at && x.decision.at.toDate ? fmtDate(x.decision.at.toDate()) : "" } : null,
          email: x.email || "", provider: x.provider || "", fields: (x.rows || []).map(function (r) { return [r.q, r.a]; }).filter(function (r) { return r[1] !== ""; }) });
      });
      out.sort(function (a, b) { return b.ts - a.ts; });
      return out;
    });
  }
  function fbUpdate(it, patch) {
    var fs = F.fs, data = {};
    for (var k in patch) if (patch[k] !== undefined && k !== "decision" && k !== "enes") data[k] = String(patch[k]);
    if ("enes" in patch) data.enesOk = { ok: !!patch.enes, at: fs.serverTimestamp() };
    if (patch.decision) data.decision = { by: patch.decision.by, name: patch.decision.name, note: patch.decision.note, at: fs.serverTimestamp() };
    data.updatedAt = fs.serverTimestamp(); data.updatedBy = (F.auth.currentUser && F.auth.currentUser.email) || "";
    return fs.updateDoc(fs.doc(F.db, "applications", it.id), data);
  }
  function demoLoad() {
    var saved = null; try { saved = JSON.parse(localStorage.getItem("yy-admin-demo-v4") || "null"); } catch (e) {}
    var items = saved || sampleItems();
    try { // önizlemede gönderilen gerçek demo başvuruları da ekle
      JSON.parse(localStorage.getItem("yy-demo-submissions") || "[]").forEach(function (p) {
        if (items.some(function (i) { return i.ref === p.ref; })) return;
        items.unshift({ ref: p.ref, type: p.formType, committee: p.committee, when: fmtDate(new Date(p.submittedAt)), status: "Yeni", score: "", note: "", fields: p.rows.filter(function (r) { return r[1]; }) });
      });
    } catch (e) {}
    return items;
  }
  function demoSave() { try { localStorage.setItem("yy-admin-demo-v4", JSON.stringify(state.items)); } catch (e) {} }

  /* ---------------- Yardımcılar ---------------- */
  function fmtDate(d) { var p = function (n) { return String(n).padStart(2, "0"); }; return p(d.getDate()) + "." + p(d.getMonth() + 1) + "." + d.getFullYear() + " " + p(d.getHours()) + ":" + p(d.getMinutes()) + ":00"; }
  function parseWhen(s) { var m = String(s || "").match(/(\d{1,2})\.(\d{1,2})\.(\d{4})\s+(\d{1,2}):(\d{2})/); return m ? new Date(+m[3], m[2] - 1, +m[1], +m[4], +m[5]) : new Date(s || 0); }
  function shortDate(s) { var d = parseWhen(s); if (isNaN(d)) return ""; return d.toLocaleDateString("tr-TR", { day: "numeric", month: "short" }); }
  function f(it, label) { for (var i = 0; i < it.fields.length; i++) if (it.fields[i][0] === label) return it.fields[i][1]; return ""; }
  function age(b) { var d = new Date(b); if (isNaN(d)) return ""; var a = new Date().getFullYear() - d.getFullYear(); var m = new Date().getMonth() - d.getMonth(); if (m < 0 || (m === 0 && new Date().getDate() < d.getDate())) a--; return a > 0 && a < 80 ? a + " yaş" : ""; }
  function initials(n) { return String(n || "?").trim().split(/\s+/).slice(0, 2).map(function (w) { return w.charAt(0).toLocaleUpperCase("tr-TR"); }).join(""); }
  function linkify(t) { return esc(t).replace(/(https?:\/\/[^\s<]+)/g, '<a href="$1" target="_blank" rel="noopener">$1</a>'); }
  function phoneDigits(p) { var d = String(p || "").replace(/\D/g, ""); if (d.indexOf("0") === 0) d = "9" + d; if (d.length === 10) d = "90" + d; return d; }
  function sectionKey(it) { return it.type === "akas" ? "akas" : it.type === "ekip" ? "e:" + it.dept : (it.type === "delege" ? "d:" : "m:") + it.committee; }
  function sections() {
    var aka = sees("Akademi"), del = sees("Delegasyon");
    var teams = (C.teamDepartments || []).map(function (d) { return d.name; }).filter(function (n) { return sees(n); });
    var list = [{ key: "all", title: "Tüm başvurular", sub: !ctx.dept ? "Akademi · Ekip · Delegasyon" : (aka && del ? "Moderatör · AKAS · Delegeler" : aka ? "Moderatör + AKAS" : del ? "Delegeler" : ctx.dept + " ekibi"), group: "" }];
    var seen = {};
    if (aka) {
      list.push({ key: "akas", title: "AKAS", sub: "Akademik asistan", group: "Akademi" });
      C.committees.forEach(function (c) { seen["m:" + c.name] = 1; list.push({ key: "m:" + c.name, title: c.name, sub: c.crisis ? "Kriz komitesi · moderatör" : "Moderatör", group: "Akademi" }); });
    }
    if (del) {
      list.push({ key: "type:delege", title: "Tüm delegeler", sub: "Delegasyon", group: "Delegasyon" });
      C.committees.forEach(function (c) { seen["d:" + c.name] = 1; list.push({ key: "d:" + c.name, title: c.name, sub: c.crisis ? "Kriz komitesi · delege" : "Delege", group: "Delegasyon" }); });
    }
    if (teams.length) {
      if (!ctx.dept) list.push({ key: "type:ekip", title: "Tüm ekip başvuruları", sub: "Tüm departmanlar", group: "Ekip" });
      teams.forEach(function (n) { var d = (C.teamDepartments || []).filter(function (x) { return x.name === n; })[0]; seen["e:" + n] = 1; list.push({ key: "e:" + n, title: n, sub: "Ekip başvuruları", group: "Ekip" }); });
    }
    state.items.forEach(function (i) { var k = sectionKey(i); if (i.type === "ekip" && !seen[k]) { seen[k] = 1; list.push({ key: k, title: i.dept || "Departmansız", sub: "Ekip", group: "Ekip" }); } if (i.type !== "akas" && i.type !== "ekip" && !seen[k]) { seen[k] = 1; list.push({ key: k, title: i.committee || "Komitesiz", sub: i.type === "delege" ? "Delege" : "Moderatör", group: i.type === "delege" ? "Delegasyon" : "Akademi" }); } });
    return list;
  }
  function inSection(it, key) { return key === "all" || (key === "type:delege" ? it.type === "delege" : key === "type:ekip" ? it.type === "ekip" : sectionKey(it) === key); }
  function counts(items) { var c = { all: items.length }; STATUSES.forEach(function (s) { c[s] = 0; }); items.forEach(function (i) { c[i.status] = (c[i.status] || 0) + 1; }); return c; }

  /* ---------------- Ekranlar ---------------- */
  function loading() { root.innerHTML = '<div class="a-loading"><div class="loader-mark"></div><p class="muted">Başvurular yükleniyor…</p></div>'; }
  function load() {
    loading();
    if (demo) { state.items = mine(demoLoad()); route(); return; }
    state.sheetUrl = ctx.isGK ? CONSOLE : "";
    fbList().then(function (items) { state.items = mine(items); route(); }).catch(function (e) {
      if (e && e.code === "permission-denied") { root.innerHTML = '<div class="a-empty"><p>Başvuruları görme yetkin yok.</p></div>'; return; }
      root.innerHTML = '<div class="a-login panel"><h1>Bağlantı hatası</h1><p class="muted">Başvurular yüklenemedi' + (e && e.code ? " (" + esc(e.code) + ")" : "") + '.</p><button class="btn" onclick="location.reload()">Tekrar dene</button></div>';
    });
  }
  function route() {
    if (state.section && !sections().some(function (s) { return s.key === state.section; })) state.section = null;
    if (state.section) renderList(); else renderOverview();
    root.scrollIntoView({ block: "start" });
  }
  function go(key) { state.status = "all"; state.q = ""; state.section = key || null; route(); }

  function topBar(back) {
    return '<div class="a-top sub"><div>' + (back ? '<button class="a-link" id="a-back">← Bölümler</button>' : '') + '</div><b></b><div class="a-top-r">' +
      (state.sheetUrl ? '<a class="a-link" href="' + esc(state.sheetUrl) + '" target="_blank" rel="noopener">Firestore ↗</a>' : '') +
      '<button class="a-link" id="a-refresh" title="Yenile">↻ Yenile</button></div></div>';
  }
  function bindTop() {
    var b = $("#a-back"); if (b) b.onclick = function () { go(null); };
    $("#a-refresh").onclick = load;
  }
  function bar(c) {
    var t = c.all || 1;
    return '<div class="a-bar" aria-hidden="true">' + STATUSES.map(function (s) { return c[s] ? '<i class="' + ST_CLASS[s] + '" style="width:' + (c[s] / t * 100) + '%"></i>' : ""; }).join("") + '</div>';
  }
  function renderOverview() {
    var all = counts(state.items);
    var html = topBar(false) + '<div class="a-head"><h1>Başvurular</h1><p class="muted">' + all.all + ' başvuru · ' + all["Yeni"] + ' yeni · ' + all["Kabul"] + ' kabul</p></div><div class="a-sections">';
    var lastGroup = null;
    sections().forEach(function (s, idx) {
      var its = state.items.filter(function (i) { return inSection(i, s.key); }), c = counts(its);
      if (s.group && s.group !== lastGroup) { html += '<h3 class="a-group">' + esc(s.group) + '</h3>'; lastGroup = s.group; }
      html += '<button class="a-sec' + (idx === 0 || s.key === "akas" || s.key === "type:delege" || s.key === "type:ekip" ? " big" : "") + '" data-key="' + esc(s.key) + '"><span class="a-sec-sub">' + esc(s.sub) + '</span><b>' + esc(s.title) + '</b>' +
        '<span class="a-sec-n">' + c.all + '<small> başvuru</small></span>' + bar(c) +
        '<span class="a-sec-meta">' + (c["Yeni"] ? c["Yeni"] + " yeni" : "Yeni yok") + (c["Kabul"] ? " · " + c["Kabul"] + " kabul" : "") + '</span></button>';
    });
    root.innerHTML = html + '</div>';
    bindTop();
    $$(".a-sec").forEach(function (b) { b.onclick = function () { go(b.getAttribute("data-key")); }; });
  }

  function summaryText(it) { var t = it.type === "akas" ? f(it, L.motiv) : it.type === "delege" ? f(it, L.dNeden) : it.type === "ekip" ? f(it, L.eNeden) : f(it, L.neden); return t.length > 220 ? t.slice(0, 220).trim() + "…" : t; }
  function chips(it) {
    var c = [];
    if (it.type === "ekip") {
      c.push(["Ekip", "on"]); if (it.dept) c.push([it.dept, "on"]);
      if (f(it, L.d2)) c.push(["2. tercih: " + f(it, L.d2)]);
      if (f(it, L.eTime)) c.push(["Haftada " + f(it, L.eTime)]);
    } else if (it.type === "delege") {
      c.push(["Delege", "on"]); if (it.committee) c.push([it.committee, "on"]);
      if (f(it, L.d2)) c.push(["2. tercih: " + f(it, L.d2)]);
      if (f(it, L.dExp)) c.push(["Deneyim: " + f(it, L.dExp)]);
      if (it.code) c.push(["Kod " + YYCode.format(it.code)]);
    } else if (it.type === "moderator") {
      if (it.committee) c.push([it.committee, "on"]);
      if (f(it, L.alt)) c.push(["Alt: " + f(it, L.alt)]);
      if (f(it, L.modCount)) c.push(["Moderatörlük: " + f(it, L.modCount)]);
      if (f(it, L.events)) c.push(["Katılım: " + f(it, L.events)]);
      if (f(it, L.interview)) c.push(["Mülakat: " + f(it, L.interview)]);
      if (it.provider) c.push([it.provider === "google.com" ? "Google ile giriş" : "E-posta ile giriş"]);
    } else {
      c.push(["AKAS", "on"]);
      f(it, L.prefs).split(/,\s*/).filter(Boolean).forEach(function (p) { c.push([p]); });
      var ex = f(it, L.akasExp); if (ex) c.push([ex === "Evet" ? "Deneyimli" : "İlk deneyim"]);
      if (f(it, L.report)) c.push(["Rapor örneği ✓"]);
      if (it.provider) c.push([it.provider === "google.com" ? "Google ile giriş" : "E-posta ile giriş"]);
    }
    return c.map(function (x) { return '<span class="a-chip' + (x[1] ? " on" : "") + '">' + esc(x[0]) + '</span>'; }).join("");
  }
  function cardHtml(it) {
    var name = f(it, L.name) || "İsimsiz", ig = f(it, L.ig).replace(/^@/, ""), ph = f(it, L.phone), em = f(it, L.email);
    var meta = [f(it, L.school), f(it, L.grade), f(it, L.city), age(f(it, L.birth))].filter(Boolean).join(" · ");
    var ans = it.fields.filter(function (x) { return HIDE.indexOf(x[0]) === -1; });
    return '<article class="a-card" data-ref="' + esc(it.ref) + '">' +
      '<header class="a-card-h"><span class="a-av" aria-hidden="true">' + esc(initials(name)) + '</span><div class="a-who"><b>' + esc(name) + '</b><span class="muted">' + (ig ? "@" + esc(ig) + " · " : "") + esc(shortDate(it.when)) + '</span></div>' +
      '<div class="a-st">' + (it.enes ? '<span class="a-enes" title="Enes onaylı üye">✔ Enes onaylı</span>' : '') + '<span class="a-status ' + ST_CLASS[it.status] + '">' + esc(ST_LABEL[it.status] || it.status) + '</span>' + (it.score ? '<span class="a-score">' + esc(it.score) + '/10</span>' : '') + '</div></header>' +
      decisionHtml(it) +
      (summaryText(it) ? '<p class="a-sum">' + esc(summaryText(it)) + '</p>' : '') +
      '<div class="a-chips">' + chips(it) + '</div>' +
      (meta ? '<p class="a-meta">' + esc(meta) + '</p>' : '') +
      '<button class="a-toggle" aria-expanded="false">Form yanıtları (' + ans.length + ')</button>' +
      '<div class="a-more" hidden><dl class="a-ans">' + ans.map(function (x) { return '<div><dt>' + esc(x[0]) + '</dt><dd>' + linkify(x[1]) + '</dd></div>'; }).join("") + '</dl>' +
      '<div class="a-eval"><b>Değerlendirme</b><div class="a-seg" role="group" aria-label="Durum">' + STATUSES.map(function (s) { return '<button type="button" data-s="' + esc(s) + '" class="' + (s === it.status ? "on " : "") + ST_CLASS[s] + '">' + esc(s) + '</button>'; }).join("") + '</div>' +
      (ctx.isSuper ? '<div class="a-enes-row"><button type="button" class="btn sm ' + (it.enes ? 'ghost' : '') + ' a-enes-btn">' + (it.enes ? 'Enes onayını kaldır' : '✔ Enes onaylı üye yap') + '</button><span class="muted">Bu butonu yalnızca sen görürsün; rozet herkese görünür.</span></div>' : '') +
      (!demo && it.id ? '<div class="a-omx" hidden><b>OrtamMix</b> <span class="a-omx-st muted">—</span> <button type="button" class="btn sm ghost a-omx-check">Durumu getir</button> <button type="button" class="btn sm ghost a-omx-send" hidden>OrtamMix\'e gönder</button></div>' : '') +
      '<div class="a-reject" hidden><b>Başvuru reddedilsin mi?</b>' +
      (!demo && it.id && it.email ? '<label class="a-rej-mail"><input type="checkbox" class="a-rej-send" checked> Adaya kibar bir bilgilendirme maili gönder <span class="muted">(' + esc(it.email) + ')</span></label>' : '') +
      '<div class="a-acc-row"><button type="button" class="btn sm a-rej-ok">Reddet</button><button type="button" class="btn sm ghost a-rej-x">Vazgeç</button><span class="a-rej-msg muted" role="status"></span></div></div>' +
      '<div class="a-accept" hidden><label for="acc-' + esc(it.ref) + '"><b>Kabul açıklaması</b> <span class="muted">(zorunlu · kimin kabul ettiği kaydedilir)</span></label>' +
      '<textarea id="acc-' + esc(it.ref) + '" class="a-acc-note" rows="3" maxlength="600" placeholder="Neden kabul ediyorsun? Örn. deneyimi güçlü, mülakatta çok iyiydi…"></textarea>' +
      '<div class="a-acc-row"><button type="button" class="btn sm a-acc-ok">Kabul et</button><button type="button" class="btn sm ghost a-acc-x">Vazgeç</button><span class="a-acc-err" role="alert"></span></div></div>' +
      '<div class="a-eval-row"><label>Puan <select class="a-score-in"><option value="">—</option>' + [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(function (n) { return '<option' + (String(n) === String(it.score) ? " selected" : "") + '>' + n + '</option>'; }).join("") + '</select></label>' +
      '<span class="a-saved muted" aria-live="polite"></span></div>' +
      '<textarea class="a-note" rows="3" placeholder="Kurul notu (yalnızca adminler görür)">' + esc(it.note || "") + '</textarea><button class="btn sm a-save-note">Notu kaydet</button></div></div>' +
      '<p class="a-contact">İletişim: ' + (em ? '<a href="mailto:' + esc(em) + '">' + esc(em) + '</a>' : '') + (ph ? ' · <a href="tel:+' + phoneDigits(ph) + '">' + esc(ph) + '</a> · <a href="https://wa.me/' + phoneDigits(ph) + '" target="_blank" rel="noopener">WhatsApp</a>' : '') + '</p>' +
      '<p class="a-ref muted">' + esc(it.ref) + ' · ' + esc(it.when) + (ctx.isSuper ? ' · <button type="button" class="a-link a-del">Başvuruyu sil</button>' : '') + '</p></article>';
  }
  var omxP = null;
  function omxInfo() {
    if (demo) return Promise.resolve({ enabled: false });
    if (!omxP) omxP = fetch(((window.YY && YY.apiBase) || "") + "/api/ortammix", { cache: "no-store" }).then(function (r) { return r.ok ? r.json() : { enabled: false }; }).catch(function () { return { enabled: false }; });
    return omxP;
  }
  function decisionHtml(it) {
    var d = it.decision; if (!d || it.status !== "Kabul") return "";
    return '<div class="a-decision"><span class="a-dec-h">✓ Kabul eden: <b>' + esc(d.name || d.by) + '</b>' + (d.name && d.by ? ' <span class="muted">(' + esc(d.by) + ')</span>' : '') + (d.when ? ' · <span class="muted">' + esc(d.when) + '</span>' : '') + '</span><p>' + esc(d.note) + '</p></div>';
  }
  function filtered() {
    var q = state.q.toLocaleLowerCase("tr-TR");
    var list = state.items.filter(function (i) { return inSection(i, state.section) && (state.status === "all" || i.status === state.status) && (!q || i.fields.some(function (x) { return String(x[1]).toLocaleLowerCase("tr-TR").indexOf(q) > -1; }) || i.ref.toLowerCase().indexOf(q) > -1); });
    list.sort(function (a, b) { return state.sort === "score" ? (+b.score || 0) - (+a.score || 0) : state.sort === "old" ? parseWhen(a.when) - parseWhen(b.when) : parseWhen(b.when) - parseWhen(a.when); });
    return list;
  }
  function renderList() {
    var sec = sections().filter(function (s) { return s.key === state.section; })[0];
    var its = state.items.filter(function (i) { return inSection(i, state.section); }), c = counts(its);
    var com = state.section.indexOf("m:") === 0 ? C.committees.filter(function (x) { return x.name === sec.title; })[0] : null;
    root.innerHTML = topBar(true) +
      '<div class="a-head"><p class="a-crumb muted">' + esc(sec.sub) + '</p><h1>' + esc(sec.title) + '</h1><p class="muted">' + c.all + ' başvuru · ' + c["Kabul"] + ' kabul · ' + c["Kısa liste"] + ' kısa listede</p></div>' +
      '<div class="a-filters" role="tablist">' + [["all", "Tümü", c.all]].concat(STATUSES.map(function (s) { return [s, s, c[s]]; })).map(function (x) { return '<button role="tab" aria-selected="' + (state.status === x[0]) + '" class="a-fchip' + (state.status === x[0] ? " on" : "") + '" data-f="' + esc(x[0]) + '">' + esc(x[1]) + ' <span>' + x[2] + '</span></button>'; }).join("") + '</div>' +
      '<div class="a-tools"><input type="search" id="a-q" placeholder="İsim, okul, e-posta, cevap içinde ara…" value="' + esc(state.q) + '" aria-label="Ara"><select id="a-sort" aria-label="Sırala"><option value="new">En yeni</option><option value="old">En eski</option><option value="score">Puana göre</option></select><button class="btn sm ghost" id="a-csv">CSV indir</button></div>' +
      '<div id="a-list"></div>';
    $("#a-sort").value = state.sort;
    bindTop(); drawList();
    $$(".a-fchip").forEach(function (b) { b.onclick = function () { state.status = b.getAttribute("data-f"); renderList(); }; });
    $("#a-q").oninput = function (e) { state.q = e.target.value; drawList(); };
    $("#a-sort").onchange = function (e) { state.sort = e.target.value; drawList(); };
    $("#a-csv").onclick = csv;
  }
  function drawList() {
    var list = filtered(), box = $("#a-list");
    box.innerHTML = list.length ? list.map(cardHtml).join("") : '<div class="a-empty"><p>Bu filtrede başvuru yok.</p></div>';
    $$(".a-card", box).forEach(bindCard);
  }
  function bindCard(card) {
    var it = state.items.filter(function (i) { return i.ref === card.getAttribute("data-ref"); })[0];
    var t = $(".a-toggle", card), more = $(".a-more", card);
    t.onclick = function () { var o = more.hidden; more.hidden = !o; t.setAttribute("aria-expanded", o); t.textContent = (o ? "Form yanıtlarını gizle" : "Form yanıtları (" + $$(".a-ans > div", card).length + ")"); };
    var om = $(".a-omx", card);
    if (om) omxInfo().then(function (i) {
      if (!i.enabled || (i.types || []).indexOf(it.type) < 0) return;
      om.hidden = false;
      var st = $(".a-omx-st", om), sb = $(".a-omx-send", om);
      var LBL = { pending: "Beklemede", waitlisted: "Yedek listede", approved: "Onaylandı", rejected: "Reddedildi" };
      function call(action) {
        st.textContent = "…";
        return F.auth.currentUser.getIdToken().then(function (t) {
          return fetch(((window.YY && YY.apiBase) || "") + "/api/ortammix", { method: "POST", headers: { "Content-Type": "application/json", Authorization: "Bearer " + t }, body: JSON.stringify({ action: action, appId: it.id }) });
        }).then(function (r) { return r.json().then(function (d) { if (!r.ok) throw d; return d; }); })
          .then(function (d) {
            if (d.sent === false) { st.textContent = "Gönderilmemiş"; sb.hidden = false; return; }
            sb.hidden = true; st.textContent = (LBL[d.status] || d.status || "Gönderildi") + (d.rejectReason ? " · " + d.rejectReason : "");
          }).catch(function (e) { st.textContent = "Hata: " + ((e && (e.detail || e.code)) || "bağlantı"); });
      }
      $(".a-omx-check", om).onclick = function () { call("status"); };
      sb.onclick = function () { if (window.confirm("Bu başvuru OrtamMix'e gönderilsin mi?")) call("submit"); };
    });
    var eb = $(".a-enes-btn", card);
    if (eb) eb.onclick = function () {
      var nv = !it.enes; eb.disabled = true;
      save(it, card, { enes: nv }, function () {
        eb.disabled = false; eb.textContent = it.enes ? "Enes onayını kaldır" : "✔ Enes onaylı üye yap"; eb.classList.toggle("ghost", it.enes);
        var bd = $(".a-enes", card); if (it.enes && !bd) $(".a-st", card).insertAdjacentHTML("afterbegin", '<span class="a-enes" title="Enes onaylı üye">✔ Enes onaylı</span>'); else if (!it.enes && bd) bd.remove();
      });
    };
    var acc = $(".a-accept", card), rej = $(".a-reject", card);
    $(".a-rej-x", card).onclick = function () { rej.hidden = true; };
    $(".a-rej-ok", card).onclick = function () {
      var cb = $(".a-rej-send", card), send = cb && cb.checked, msg = $(".a-rej-msg", card), btn = this;
      btn.disabled = true;
      save(it, card, { status: "Ret" }, function () {
        if (!send) { rej.hidden = true; btn.disabled = false; return; }
        msg.textContent = "Mail gönderiliyor…";
        F.auth.currentUser.getIdToken().then(function (t) {
          return fetch(((window.YY && YY.apiBase) || "") + "/api/mail", { method: "POST", headers: { "Content-Type": "application/json", Authorization: "Bearer " + t }, body: JSON.stringify({ action: "reject", appId: it.id }) });
        }).then(function (r) { return r.json().catch(function () { return {}; }).then(function (d) { if (!r.ok) throw d; return d; }); })
          .then(function (d) { msg.textContent = "✉ Ret maili gönderildi: " + d.to; setTimeout(function () { rej.hidden = true; btn.disabled = false; }, 2500); },
            function (e) { btn.disabled = false; msg.textContent = "Başvuru reddedildi ama mail gönderilemedi (" + ((e && e.code) || "bağlantı") + ")."; });
      });
    };
    $$(".a-seg button", card).forEach(function (b) { b.onclick = function () {
      var s = b.getAttribute("data-s");
      if (s === "Kabul" && it.status !== "Kabul") { rej.hidden = true; acc.hidden = false; $(".a-acc-note", card).focus(); return; }
      if (s === "Ret" && it.status !== "Ret") { acc.hidden = true; rej.hidden = false; return; }
      acc.hidden = true; rej.hidden = true; save(it, card, { status: s });
    }; });
    $(".a-acc-x", card).onclick = function () { acc.hidden = true; $(".a-acc-err", card).textContent = ""; };
    $(".a-acc-ok", card).onclick = function () {
      var note = $(".a-acc-note", card).value.trim();
      if (note.length < 10) { $(".a-acc-err", card).textContent = "Açıklama en az 10 karakter olmalı."; return; }
      var me = ctx.me || {}, email = (F && F.auth.currentUser && F.auth.currentUser.email) || me.email || "";
      var dec = { by: email, name: me.name || (F && F.auth.currentUser && F.auth.currentUser.displayName) || "", note: note };
      save(it, card, { status: "Kabul", decision: dec }, function () {
        it.decision = { by: dec.by, name: dec.name, note: dec.note, when: fmtDate(new Date()) };
        acc.hidden = true; var old = $(".a-decision", card); if (old) old.remove();
        $(".a-card-h", card).insertAdjacentHTML("afterend", decisionHtml(it));
      });
    };
    $(".a-score-in", card).onchange = function (e) { save(it, card, { score: e.target.value }); };
    $(".a-save-note", card).onclick = function () { save(it, card, { note: $(".a-note", card).value }); };
    var del = $(".a-del", card);
    if (del) del.onclick = function () {
      if (!window.confirm((f(it, "Ad Soyad") || it.ref) + " başvurusu kalıcı olarak silinsin mi? Bu geri alınamaz.")) return;
      var done = function () { state.items = state.items.filter(function (x) { return x !== it; }); if (demo) demoSave(); route(); };
      if (demo) { done(); return; }
      F.fs.deleteDoc(F.fs.doc(F.db, "applications", it.id)).then(done).catch(function (e) { window.alert("Silinemedi: " + ((e && e.code) || "hata")); });
    };
  }
  function save(it, card, patch, after) {
    var msg = $(".a-saved", card); msg.textContent = "Kaydediliyor…";
    var apply = function () {
      for (var k in patch) it[k] = patch[k];
      if (demo) demoSave();
      msg.textContent = "Kaydedildi ✓";
      var st = $(".a-status", card); st.className = "a-status " + ST_CLASS[it.status]; st.textContent = ST_LABEL[it.status];
      var sc = $(".a-score", card); if (it.score) { if (!sc) { sc = document.createElement("span"); sc.className = "a-score"; $(".a-st", card).appendChild(sc); } sc.textContent = it.score + "/10"; } else if (sc) sc.remove();
      $$(".a-seg button", card).forEach(function (b) { b.classList.toggle("on", b.getAttribute("data-s") === it.status); });
      if (it.status !== "Kabul") { var od = $(".a-decision", card); if (od) od.remove(); }
      if (after) after();
      // filtre sayaçlarını tazele
      var c = counts(state.items.filter(function (i) { return inSection(i, state.section); }));
      $$(".a-fchip", root).forEach(function (b) { var k = b.getAttribute("data-f"); $("span", b).textContent = k === "all" ? c.all : c[k]; });
    };
    if (demo) { setTimeout(apply, 250); return; }
    fbUpdate(it, patch).then(apply).catch(function (e) { msg.textContent = "Hata: " + ((e && e.code) || "kaydedilemedi"); });
  }
  function csv() {
    var list = filtered(); if (!list.length) return;
    var cols = ["Başvuru No", "Zaman", "Tür", "Komite", "Durum", "Puan", "Admin Notu"], seen = {};
    list.forEach(function (i) { i.fields.forEach(function (x) { if (!seen[x[0]]) { seen[x[0]] = 1; cols.push(x[0]); } }); });
    var q = function (v) { v = String(v == null ? "" : v); return '"' + v.replace(/"/g, '""') + '"'; };
    var meta = function (i) { return { "Başvuru No": i.ref, "Zaman": i.when, "Tür": i.type === "akas" ? "AKAS" : "Moderatör", "Komite": i.committee, "Durum": i.status, "Puan": i.score, "Admin Notu": i.note, "Enes Onaylı": i.enes ? "Evet" : "", "Kabul Eden": i.decision && i.status === "Kabul" ? (i.decision.name || i.decision.by) : "", "Kabul Açıklaması": i.decision && i.status === "Kabul" ? i.decision.note : "" }; };
    var rows = [cols.map(q).join(";")].concat(list.map(function (i) { var m = meta(i); return cols.map(function (c) { return q(c in m ? m[c] : f(i, c)); }).join(";"); }));
    var blob = new Blob(["﻿" + rows.join("\n")], { type: "text/csv;charset=utf-8" });
    var a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = "zulcal27-" + (state.section || "all").replace("m:", "") + ".csv"; document.body.appendChild(a); a.click(); a.remove();
  }

  /* ---------------- Örnek veri (önizleme modu) ---------------- */
  function sampleItems() {
    var names = ["Deniz Aydın", "Ece Kaya", "Mert Demir", "Zeynep Arslan", "Kerem Öztürk", "Selin Çelik", "Arda Yıldız", "Nehir Şahin", "Emir Koç", "Defne Aksoy", "Bora Kurt", "İpek Erdem"];
    var schools = ["Ankara Fen Lisesi", "Kadıköy Anadolu Lisesi", "İzmir Bornova Anadolu Lisesi", "Galatasaray Lisesi", "ODTÜ", "Boğaziçi Üniversitesi"];
    var st = ["Yeni", "Yeni", "İnceleniyor", "Kısa liste", "Kabul", "Ret", "Yeni", "İnceleniyor"];
    var items = [], n = 0, now = Date.now();
    function base(i) {
      var nm = names[i % names.length];
      return [[L.name, nm], [L.email, nm.toLocaleLowerCase("tr-TR").replace(/ /g, ".").replace(/[çğıöşü]/g, function (c) { return { "ç": "c", "ğ": "g", "ı": "i", "ö": "o", "ş": "s", "ü": "u" }[c]; }) + "@ornek.com"], [L.phone, "0532 000 00 " + String(10 + i).slice(-2)],
        [L.birth, (2007 + i % 3) + "-0" + (1 + i % 9) + "-15"], [L.school, schools[i % schools.length]], [L.grade, C.grades[i % 5]], [L.city, ["Ankara", "İstanbul", "İzmir"][i % 3]], [L.ig, "ornek_" + (i + 1)]];
    }
    [0, 1, 2, 3, 4, 5, 6].forEach(function (ci) {
      var c = C.committees[ci % C.committees.length]; if (!c) return;
      for (var k = 0; k < (ci % 3) + 1; k++) {
        var fields = base(n).concat([[L.alt, C.committees[(ci + 1) % C.committees.length].name], [L.events, ["1–2", "3–5", "6 ve üzeri"][k % 3]], [L.modCount, ["Hiç yapmadım", "1", "2–3"][k % 3]],
          [L.neden, "Örnek yanıt: Bir komiteyi yönetmek, tartışmayı dengede tutup herkesin sesini duyurabilmek demek. Daha önce delege olarak katıldığım çalıştaylarda moderatörlerin oturumu nasıl yönlendirdiğini izledim ve aynı sorumluluğu almak istiyorum."]]);
        c.questions.forEach(function (q) { fields.push([q.label, "Örnek yanıt — bu alan adayın " + c.name + " komitesine özel sorusuna verdiği cevabı gösterir."]); });
        fields.push([C.committeeCommonQuestion.label, "Örnek gündem önerisi ve tanıtım metni."], ["Mülakat tercihin", ["Çevrim içi", "Yüz yüze"][k % 2]]);
        items.push({ ref: "YY27-M-ORN" + (n + 10), type: "moderator", committee: c.name, when: fmtDate(new Date(now - n * 5.3e6)), status: st[n % st.length], score: n % 4 ? "" : String(6 + n % 4), note: "", fields: fields });
        n++;
      }
    });
    for (var a = 0; a < 5; a++) {
      var exp = a % 2 === 0;
      var fields = base(n).concat([[L.motiv, "Örnek motivasyon mektubu: Akademik araştırmayı ve yazmayı seviyorum. AKAS olarak moderatörlerin yanında oturum raporlarını hazırlamak ve komitenin arka planını güçlendirmek istiyorum."],
        [L.prefs, C.committees[a % C.committees.length].name + ", " + C.committees[(a + 2) % C.committees.length].name], [L.akasExp, exp ? "Evet" : "Hayır"]]);
      if (exp) fields.push(["Hangi etkinlik(ler)de, hangi görevde?", "Örnek Çalıştayı 2026 — raportör"], [L.report, "https://docs.google.com/document/d/ornek"]);
      items.push({ ref: "YY27-A-ORN" + (n + 10), type: "akas", committee: "", when: fmtDate(new Date(now - n * 4.1e6)), status: st[(n + 3) % st.length], score: "", note: "", fields: fields });
      n++;
    }
    (C.teamDepartments || []).forEach(function (dp, di) {
      var fl2 = base(n).concat([["Birinci tercih departman", dp.name], [L.eExp, "Örnek yanıt: Okulumuzun bilim şenliğinde " + dp.name.toLocaleLowerCase("tr-TR") + " ekibinde görev aldım."],
        [L.eNeden, "Örnek yanıt: " + dp.name + " ekibinde " + dp.desc.toLocaleLowerCase("tr-TR") + " Bu alanda kendimi geliştirmek ve çalıştaya katkı vermek istiyorum."]]);
      dp.questions.forEach(function (q) { fl2.push([q.label, "Örnek yanıt — " + dp.name + " departmanına özel soru."]); });
      items.push({ ref: "YY27-E-ORN" + (n + 10), type: "ekip", dept: dp.name, committee: "", code: YYCode.generate(), when: fmtDate(new Date(now - n * 2.9e6)), status: st[(n + 2) % st.length], score: "", note: "", fields: fl2 });
      n++;
    });
    for (var dd = 0; dd < 9; dd++) {
      var cm = C.committees[dd % C.committees.length];
      var fl = base(n).concat([["Birinci tercih komite", cm.name], [L.d2, C.committees[(dd + 3) % C.committees.length].name], [L.dExp, ["İlk deneyimim olacak", "1–2", "3–5"][dd % 3]],
        [L.dNeden, "Örnek yanıt: " + cm.name + " komitesinin " + cm.duality.join(" ile ") + " ikiliği beni çok heyecanlandırıyor; tartışmaya kendi okumalarımla katkı vermek istiyorum."]]);
      items.push({ ref: "YY27-D-ORN" + (n + 10), type: "delege", committee: cm.name, code: YYCode.generate(), when: fmtDate(new Date(now - n * 3.7e6)), status: st[(n + 1) % st.length], score: "", note: "", fields: fl });
      n++;
    }
    return items;
  }

  window.YYApps = {
    mount: function (el, c) {
      root = el; ctx = c || {}; F = ctx.F || null; demo = !F;
      state.section = null; state.status = "all"; state.q = "";
      load();
    }
  };
})();
