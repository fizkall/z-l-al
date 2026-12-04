/* Başvuru formu motoru — moderator.html ve akas.html kullanır.
   Sorular config.js'teki komite listesinden üretilir. */
(function () {
  "use strict";
  var C = window.YY, esc = function (s) { return window.YYesc(s); }, store = window.YYstore;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  /* ---------------- Şemalar ---------------- */
  function contactStep() {
    return { id: "iletisim", title: "İletişim Bilgileri", short: "İletişim", sub: "Sana ulaşabilmemiz için temel bilgiler.", fields: [
      { id: "adSoyad", label: "Ad Soyad", type: "text", required: true, half: true, autocomplete: "name", check: "fullname" },
      { id: "eposta", label: "E-posta", type: "email", required: true, half: true, autocomplete: "email", help: "Sonuçlar bu adrese gönderilecek." },
      { id: "telefon", label: "Telefon", type: "tel", required: true, half: true, autocomplete: "tel", placeholder: "05xx xxx xx xx", check: "phone" },
      { id: "dogumTarihi", label: "Doğum tarihi", type: "date", required: true, half: true, check: "birth" },
      { id: "okul", label: "Okul / Üniversite", type: "text", required: true, half: true, autocomplete: "organization" },
      { id: "sinif", label: "Sınıf", type: "select", options: C.grades, required: true, half: true },
      { id: "sehir", label: "Şehir", type: "text", required: true, half: true, autocomplete: "address-level2" },
      { id: "instagram", label: "Instagram kullanıcı adı", type: "text", half: true, placeholder: "@kullaniciadi" }
    ] };
  }
  function finalStep(extra) {
    return { id: "onay", title: "Son Adım", short: "Onay", sub: "Bilgilerini kontrol et ve başvurunu gönder.", review: true, fields: (extra || []).concat([
      { id: "katilim", type: "check", required: true, label: "Seçilmem hâlinde çalıştay günlerinde ve hazırlık sürecinde görevimi tam zamanlı yerine getireceğimi taahhüt ediyorum." },
      { id: "nereden", label: "Bizi nereden duydun?", type: "select", options: C.heardFrom, half: true },
      { id: "geriBildirim", label: "Sitemiz nasıl sence? (site yapan arkadaş çok heyecanlı 😔)", type: "textarea", max: 800, small: true, help: "Beğendiğin, aksayan ya da eklenmesini istediğin her şeyi yazabilirsin. Oyunu menüdeki Oyun bölümünden deneyebilirsin." },
      { id: "not", label: "Eklemek istediğin bir şey var mı?", type: "textarea", max: 1000, small: true },
      { id: "kvkk", type: "check", required: true, html: 'Kişisel verilerimin <a href="gizlilik.html" target="_blank" rel="noopener">KVKK Aydınlatma Metni</a> kapsamında başvurumun değerlendirilmesi amacıyla işlenmesini kabul ediyorum.' },
      { id: "kosullar", type: "check", required: true, html: '<a href="kosullar.html" target="_blank" rel="noopener">Kullanım ve Başvuru Koşulları</a>\'nı okudum, verdiğim bilgilerin doğru olduğunu beyan ederim.' }
    ]) };
  }
  var FORMS = {
    moderator: {
      title: "Moderatör Başvurusu", code: "M",
      steps: function () {
        return [contactStep(),
          { id: "komite", title: "Komite & Deneyim", short: "Komite", sub: "Hangi komiteyi yönetmek istiyorsun? Seçtiğin komiteye göre bir sonraki adımdaki sorular değişir.", fields: [
            { id: "komite", label: "Birinci tercih komite", type: "committee", required: true },
            { id: "komite2", label: "Alternatif tercih", type: "select", options: C.committees.map(function (c) { return c.name; }), half: true, help: "İsteğe bağlı. Birinci tercihinle aynı olamaz.", check: "notSameCommittee" },
            { id: "katildigiEtkinlik", label: "Kaç çalıştay / konferansa katıldın?", type: "select", options: ["İlk deneyimim olacak", "1–2", "3–5", "6 ve üzeri"], required: true, half: true },
            { id: "moderatorlukSayisi", label: "Daha önce kaç kez moderatörlük / komite başkanlığı yaptın?", type: "select", options: ["Hiç yapmadım", "1", "2–3", "4 ve üzeri"], required: true, half: true },
            { id: "deneyimDetay", label: "Deneyimlerini listele", type: "textarea", max: 1500, small: true, help: "Etkinlik adı, yıl ve rolün. Ör: “XYZ Çalıştayı 2026 — Psikoloji komitesi delegesi”" },
            { id: "neden", label: "Neden moderatör olmak istiyorsun?", type: "textarea", required: true, min: 300, max: 2000, help: "Bir komiteyi yönetmeyi seni neyin heyecanlandırdığını, moderatör olarak güçlü ve geliştirmek istediğin yönlerini anlat." }
          ] },
          { id: "sorular", title: "Komite Soruları", short: "Sorular", sub: "Bu sorular seçtiğin komiteye özel. Kaynak kullanabilirsin; kopyala-yapıştır yanıtlar elenir.", dynamic: "committee" },
          finalStep([{ id: "mulakat", label: "Mülakat tercihin", type: "radio", options: ["Çevrim içi", "Yüz yüze", "Fark etmez"], required: true }])
        ];
      }
    },
    ekip: {
      title: "Ekip Başvurusu", code: "E",
      steps: function () {
        return [contactStep(),
          { id: "departman", title: "Departman", short: "Departman", sub: "Hangi ekipte görev almak istiyorsun? Deneyimlerini ve motivasyonunu anlat; seçimde bu iki yanıt belirleyici olacak.", fields: [
            { id: "departman", label: "Başvurduğun departman", type: "department", required: true },
            { id: "ekipDeneyim", label: "Başvuracağın departmana ait deneyimlerin", type: "textarea", required: true, min: 100, max: 2000, help: "Bu alanda daha önce neler yaptın? Görev aldığın etkinlikler, ekipler, projeler, becerilerin… İlk deneyiminse bunu ve kendini nasıl hazırladığını yaz." },
            { id: "ekipNeden", label: "Ekibimize katılmak için motivasyonun nedir? Seni neden ekibimize alalım?", type: "textarea", required: true, min: 150, max: 2000, help: "Bu ekipte neler yapmak istiyorsun, ekibe ne katarsın?" }
          ] },
          { id: "sorular", title: "Departman Sorusu", short: "Soru", sub: "Seçtiğin departmana özel bir soru. Kısa ve net yanıtlar yeterli.", dynamic: "department" },
          finalStep()
        ];
      }
    },
    delege: {
      title: "Delege Başvurusu", code: "D",
      steps: function () {
        var names = C.committees.map(function (c) { return c.name; });
        return [contactStep(),
          { id: "komite", title: "Komite", short: "Komite", sub: "Hangi komitede delege olmak istiyorsun? Kriz komiteleri daha hızlı tempolu ve doğaçlamaya açıktır.", fields: [
            { id: "komite", label: "Birinci tercih komite", type: "committee", required: true },
            { id: "komite2", label: "İkinci tercih", type: "select", options: names, half: true, help: "İsteğe bağlı. Birinci tercihinle aynı olamaz.", check: "notSameCommittee" },
            { id: "delegeDeneyim", label: "Daha önce kaç çalıştay / konferansa katıldın?", type: "select", options: ["İlk deneyimim olacak", "1–2", "3–5", "6 ve üzeri"], required: true, half: true },
            { id: "delegeDeneyimDetay", label: "Katıldığın etkinlikler", type: "textarea", max: 1200, small: true, help: "Varsa etkinlik adı, yıl ve komite." },
            { id: "delegeNeden", label: "Neden bu komite?", type: "textarea", required: true, min: 150, max: 1500, help: "Komitenin konusu sana ne ifade ediyor, tartışmaya ne katmak istiyorsun?" }
          ] },
          finalStep()
        ];
      }
    },
    akas: {
      title: "AKAS Başvurusu", code: "A",
      steps: function () {
        return [contactStep(),
          { id: "motivasyon", title: "Motivasyon", short: "Motivasyon", sub: "Kısa ve içten: neden bu ekipte olmak istiyorsun?", fields: [
            { id: "motivasyon", label: "Motivasyon mektubu", type: "textarea", required: true, min: 400, max: 3000, help: "Neden AKAS olmak istiyorsun, ekibe ne katarsın, Zül Yükseliş teması sana ne düşündürüyor?" },
            { id: "tercihKomiteler", label: "Çalışmak istediğin komiteler", type: "multi", options: C.committees.map(function (c) { return c.name; }), required: true, maxPick: 2, help: "En fazla 2 komite seç." }
          ] },
          { id: "deneyim", title: "Deneyim", short: "Deneyim", sub: "Deneyim şart değil; varsa bir rapor örneği görmek isteriz.", fields: [
            { id: "akasDeneyim", label: "Daha önce AKAS, raportör ya da benzeri bir akademik görevde bulundun mu?", type: "radio", options: ["Evet", "Hayır"], required: true },
            { id: "akasDeneyimDetay", label: "Hangi etkinlik(ler)de, hangi görevde?", type: "textarea", required: true, min: 30, max: 1500, small: true, showIf: ["akasDeneyim", "Evet"] },
            { id: "raporLink", label: "Rapor örneği bağlantısı", type: "url", required: true, showIf: ["akasDeneyim", "Evet"], placeholder: "https://docs.google.com/…", help: "Daha önce yazdığın bir rapor / tutanak örneği (Google Drive, Docs vb.). Paylaşım ayarının “Bağlantıya sahip herkes görüntüleyebilir” olduğundan emin ol." },
            { id: "raporNot", label: "Rapor hakkında kısa not", type: "textarea", max: 600, small: true, showIf: ["akasDeneyim", "Evet"], help: "İsteğe bağlı: hangi komite için, hangi kapsamda yazdın?" },
            { id: "yaziLink", label: "Yazı örneği bağlantısı", type: "url", showIf: ["akasDeneyim", "Hayır"], placeholder: "https://…", help: "İsteğe bağlı: bir deneme, makale ya da ödev örneği paylaşabilirsin." }
          ] },
          finalStep()
        ];
      }
    }
  };

  /* ---------------- Yardımcılar ---------------- */
  var form, kind, def, steps, cur = 0, draftKey, saveT, authUser = null, started = false, liveSettings = null, myCode = "";
  function deptName() { if (kind === "delege") return "Delegasyon"; if (kind === "ekip") { var d = deptById(val("departman")); return d ? d.name : ""; } return "Akademi"; }
  function deptById(id) { var l = C.teamDepartments || []; for (var i = 0; i < l.length; i++) if (l[i].id === id) return l[i]; return null; }
  function committeeById(id) { for (var i = 0; i < C.committees.length; i++) if (C.committees[i].id === id) return C.committees[i]; return null; }
  function fieldHtml(f) {
    var req = f.required ? '' : ' <span class="req">(isteğe bağlı)</span>';
    var help = f.help ? '<div class="help" id="' + f.id + '-help">' + esc(f.help) + '</div>' : '';
    var desc = ' aria-describedby="' + f.id + '-err' + (f.help ? " " + f.id + "-help" : "") + '"';
    var common = ' id="f-' + f.id + '" name="' + f.id + '"' + (f.required ? ' required aria-required="true"' : '') + desc;
    var cls = "field" + (f.half ? " half" : ""), inner = "";
    var showIf = f.showIf ? ' data-show-if="' + f.showIf[0] + '" data-show-val="' + esc(f.showIf[1]) + '"' : '';
    if (f.type === "check") {
      return '<div class="' + cls + '" data-field="' + f.id + '"' + showIf + '><label class="check"><input type="checkbox"' + common + ' value="Evet"><span>' + (f.html || esc(f.label)) + '</span></label><div class="err" id="' + f.id + '-err" role="alert"></div></div>';
    }
    if (f.type === "committee" || f.type === "department" || f.type === "radio" || f.type === "multi") {
      var opts = f.type === "committee" ? C.committees.map(function (c) { return { v: c.id, b: c.name, s: c.crisis ? "Kriz komitesi" : "", more: "komiteler.html#" + c.id }; })
        : f.type === "department" ? (C.teamDepartments || []).map(function (d) { return { v: d.id, b: d.name }; })
        : f.options.map(function (o) { return { v: o, b: o }; });
      var t = f.type === "multi" ? "checkbox" : "radio";
      var akaCard = f.type === "department" ? '<div class="choice choice-aka"><span class="box"><b>Akademi</b><small>Komiteleri yöneten ekip. Rolünü seç:</small><span class="aka-links"><a class="btn sm" href="moderator.html">Moderatör →</a><a class="btn sm ghost" href="akas.html">AKAS →</a></span></span></div>' : "";
      inner = '<div class="choice-grid" role="' + (t === "radio" ? "radiogroup" : "group") + '">' + akaCard + opts.map(function (o, i) {
        return '<label class="choice' + (o.s ? "" : " inline") + '"><input type="' + t + '" name="' + f.id + '" value="' + esc(o.v) + '"' + (i === 0 && f.required ? ' aria-required="true"' : '') + '><span class="box"><b' + (o.s ? "" : ' style="font-family:var(--sans);font-size:.95rem;font-weight:500"') + '>' + esc(o.b) + '</b>' + (o.s ? '<small>' + esc(o.s) + '</small>' : '') + (o.more ? '<a class="choice-more" href="' + o.more + '" target="_blank" rel="noopener">Detaylar ↗</a>' : '') + '</span></label>';
      }).join("") + '</div>';
      return '<fieldset class="' + cls + '" data-field="' + f.id + '"' + showIf + '><legend>' + esc(f.label) + req + '</legend>' + help + inner + '<div class="err" id="' + f.id + '-err" role="alert"></div></fieldset>';
    }
    if (f.type === "select") {
      inner = '<select' + common + '><option value="">Seç…</option>' + f.options.map(function (o) { return '<option>' + esc(o) + '</option>'; }).join("") + '</select>';
    } else if (f.type === "textarea") {
      inner = '<textarea' + common + (f.max ? ' maxlength="' + f.max + '"' : '') + (f.small ? ' style="min-height:110px"' : '') + ' data-min="' + (f.min || 0) + '"></textarea>' +
        '<div class="counter" id="' + f.id + '-count" aria-live="polite"></div>';
    } else {
      var it = f.type === "url" ? "url" : f.type;
      inner = '<input type="' + it + '"' + common + (f.autocomplete ? ' autocomplete="' + f.autocomplete + '"' : '') + (f.placeholder ? ' placeholder="' + esc(f.placeholder) + '"' : '') + (f.type === "tel" ? ' inputmode="tel"' : '') + '>';
    }
    return '<div class="' + cls + '" data-field="' + f.id + '"' + showIf + '><label for="f-' + f.id + '">' + esc(f.label) + req + '</label>' + help + inner + '<div class="err" id="' + f.id + '-err" role="alert"></div></div>';
  }
  function allFields() { var a = []; steps.forEach(function (s) { (s.fields || []).forEach(function (f) { a.push(f); }); }); return a; }
  function val(id) {
    var els = $$('[name="' + id + '"]', form); if (!els.length) return "";
    var e = els[0];
    if (e.type === "radio") { var c = els.filter(function (x) { return x.checked; })[0]; return c ? c.value : ""; }
    if (e.type === "checkbox") { var cs = els.filter(function (x) { return x.checked; }).map(function (x) { return x.value; }); return els.length > 1 ? cs : (cs[0] || ""); }
    return e.value.trim();
  }
  function isVisible(f) {
    if (!f.showIf) return true;
    return val(f.showIf[0]) === f.showIf[1];
  }

  /* ---------------- Doğrulama ---------------- */
  function validateField(f) {
    var v = val(f.id), msg = "";
    var empty = Array.isArray(v) ? v.length === 0 : !v;
    if (!isVisible(f)) return true;
    if (f.required && empty) {
      msg = f.type === "check" ? "Devam etmek için bu kutuyu onaylaman gerekiyor." :
        (f.type === "committee" || f.type === "department" || f.type === "radio" || f.type === "select") ? "Lütfen bir seçim yap." :
        f.type === "multi" ? "En az bir seçim yap." : "Bu alan zorunlu.";
    } else if (!empty) {
      if (f.type === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) msg = "Geçerli bir e-posta adresi gir (ör. ad@ornek.com).";
      else if (f.type === "url" && !/^https?:\/\/[^\s.]+\.[^\s]{2,}/i.test(v)) msg = "Bağlantı https:// ile başlamalı ve geçerli bir adres olmalı.";
      else if (f.check === "phone") { var d = v.replace(/\D/g, ""); if (!(/^5\d{9}$/.test(d) || /^05\d{9}$/.test(d) || /^905\d{9}$/.test(d))) msg = "Geçerli bir cep telefonu numarası gir (ör. 0532 123 45 67)."; }
      else if (f.check === "fullname" && v.split(/\s+/).length < 2) msg = "Lütfen adını ve soyadını birlikte yaz.";
      else if (f.check === "birth") { var y = new Date(v).getFullYear(), now = new Date().getFullYear(); if (!(y > now - 60 && y < now - 10)) msg = "Doğum tarihini kontrol et."; }
      else if (f.check === "notSameDept") { var dd = deptById(val("departman")); if (dd && dd.name === v) msg = "İkinci tercih, birinci tercihinle aynı olamaz."; }
      else if (f.check === "notSameCommittee") { var k = committeeById(val("komite")); if (k && k.name === v) msg = "Alternatif tercih, birinci tercihinle aynı olamaz."; }
      else if (f.type === "textarea" && f.min && v.length < f.min) msg = "Bu yanıt en az " + f.min + " karakter olmalı (şu an " + v.length + ").";
      else if (f.type === "multi" && f.maxPick && v.length > f.maxPick) msg = "En fazla " + f.maxPick + " seçim yapabilirsin.";
    }
    var box = $('[data-field="' + f.id + '"]', form);
    if (box) { box.classList.toggle("invalid", !!msg); var er = $(".err", box); if (er) er.textContent = msg; $$("input,select,textarea", box).forEach(function (i) { i.setAttribute("aria-invalid", msg ? "true" : "false"); }); }
    return !msg;
  }
  function validateStep(i) {
    var ok = true, first = null;
    (steps[i].fields || []).forEach(function (f) { if (!validateField(f)) { ok = false; if (!first) first = f; } });
    var al = $(".alert", steps[i].el);
    if (al) { al.classList.toggle("show", !ok); al.textContent = ok ? "" : "Bazı alanlar eksik ya da hatalı. Kırmızıyla işaretlenen alanları kontrol et."; }
    if (first) { var el = $('[data-field="' + first.id + '"]', form); if (el) { el.scrollIntoView({ behavior: "smooth", block: "center" }); var inp = $("input,select,textarea", el); if (inp) setTimeout(function () { inp.focus({ preventScroll: true }); }, 350); } }
    return ok;
  }

  /* ---------------- Dinamik komite soruları ---------------- */
  function renderDeptQuestions() {
    var s = steps.filter(function (x) { return x.dynamic === "department"; })[0]; if (!s) return;
    var d0 = deptById(val("departman"));
    var keep = {}; (s.fields || []).forEach(function (f) { keep[f.id] = val(f.id); });
    if (!d0) { s.fields = []; $(".dyn", s.el).innerHTML = '<p class="muted">Önce bir departman seçmelisin.</p>'; return; }
    function mk(q, pre, show) { var o = {}; for (var k in q) o[k] = q[k]; o.id = pre + q.id; o.required = q.required !== false; o.half = false; if (show) o.showIf = show; return o; }
    s.fields = (d0.questions || []).map(function (q) { return mk(q, "d_" + d0.id + "_"); });
    if (d0.tracks && d0.tracks.length) {
      var tid = "d_" + d0.id + "_alan";
      s.fields.unshift({ id: tid, label: d0.trackLabel || "Alanın", type: "radio", options: d0.tracks.map(function (t) { return t.name; }), required: true });
      d0.tracks.forEach(function (t) { t.questions.forEach(function (q) { s.fields.push(mk(q, "d_" + d0.id + "_" + t.id + "_", [tid, t.name])); }); });
    }
    $(".dyn", s.el).innerHTML = '' +
      '<h3 style="font-family:var(--serif);font-weight:500;font-size:1.6rem;margin:0 0 6px">' + esc(d0.name) + '</h3><p class="muted" style="margin:0 0 16px">' + esc(d0.desc) + '</p>' +
      '<div class="fields">' + s.fields.map(fieldHtml).join("") + '</div>';
    var dr = loadDraft();
    s.fields.forEach(function (f) { var v = keep[f.id] || (dr && dr[f.id]); if (v) setVal(f.id, v); });
    bindFields($(".dyn", s.el)); applyShowIf();
  }
  function renderCommitteeQuestions() {
    renderDeptQuestions();
    var s = steps.filter(function (x) { return x.dynamic === "committee"; })[0]; if (!s) return;
    var c = committeeById(val("komite"));
    var keep = {}; (s.fields || []).forEach(function (f) { keep[f.id] = val(f.id); });
    if (!c) { s.fields = []; $(".dyn", s.el).innerHTML = '<p class="muted">Önce bir komite seçmelisin.</p>'; return; }
    s.committee = c.id;
    s.fields = c.questions.map(function (q) { var o = {}; for (var k in q) o[k] = q[k]; o.id = c.id + "_" + q.id; o.required = q.required !== false; o.half = false; return o; });
    var cq = {}; for (var k in C.committeeCommonQuestion) cq[k] = C.committeeCommonQuestion[k]; cq.required = true; s.fields.push(cq);
    $(".dyn", s.el).innerHTML =
      
      '<h3 style="font-family:var(--serif);font-weight:500;font-size:1.6rem;margin:0 0 14px">' + esc(c.name) + (c.crisis ? ' Kriz Komitesi' : ' Komitesi') + '</h3>' +
      (c.case ? '<div class="case"><b>' + esc(c.case.title) + '</b><p>' + esc(c.case.text) + '</p></div>' : '') +
      '<div class="fields">' + s.fields.map(fieldHtml).join("") + '</div>';
    var d = loadDraft();
    s.fields.forEach(function (f) { var v = keep[f.id] || (d && d[f.id]); if (v) setVal(f.id, v); });
    bindFields($(".dyn", s.el));
  }

  /* ---------------- Taslak ---------------- */
  function collect() { var o = {}; allFields().forEach(function (f) { if (f.type !== "check" || f.id === "katilim") o[f.id] = val(f.id); }); return o; }
  function loadDraft() { try { return JSON.parse(store.get(draftKey) || "null"); } catch (e) { return null; } }
  function saveDraft() {
    clearTimeout(saveT);
    saveT = setTimeout(function () {
      var d = collect(); d.__step = cur; d.__komite = val("komite"); d.__departman = val("departman");
      store.set(draftKey, JSON.stringify(d));
      var n = $(".draft-note", form); if (n) n.textContent = "Taslak bu cihazda kaydedildi · " + new Date().toLocaleTimeString("tr-TR", { hour: "2-digit", minute: "2-digit" });
    }, 500);
  }
  function setVal(id, v) {
    var els = $$('[name="' + id + '"]', form); if (!els.length) return;
    if (els[0].type === "radio" || els[0].type === "checkbox") { var arr = Array.isArray(v) ? v : [v]; els.forEach(function (e) { e.checked = arr.indexOf(e.value) > -1; }); }
    else els[0].value = v;
    els.forEach(function (e) { if (e.tagName === "TEXTAREA") updateCounter(e); });
  }

  /* ---------------- Sayaç & görünürlük ---------------- */
  function updateCounter(t) {
    var c = $("#" + t.name + "-count", form); if (!c) return;
    if (t.offsetParent) { t.style.height = "auto"; t.style.height = Math.min(t.scrollHeight + 2, 640) + "px"; }
    var n = t.value.trim().length, min = +t.getAttribute("data-min") || 0, max = +t.getAttribute("maxlength") || 0;
    c.textContent = n + (max ? " / " + max : "") + (min ? " · en az " + min : "") + " karakter";
    c.className = "counter" + (min ? (n < min ? (n ? " low" : "") : " ok") : "");
  }
  function applyShowIf() {
    $$("[data-show-if]", form).forEach(function (el) {
      var show = val(el.getAttribute("data-show-if")) === el.getAttribute("data-show-val");
      el.hidden = !show;
    });
  }
  function bindFields(root) {
    $$("input,select,textarea", root).forEach(function (el) {
      var ev = (el.type === "radio" || el.type === "checkbox" || el.tagName === "SELECT") ? "change" : "input";
      el.addEventListener(ev, function () {
        if (el.tagName === "TEXTAREA") updateCounter(el);
        var box = el.closest("[data-field]");
        if (box && box.classList.contains("invalid")) { var f = allFields().filter(function (x) { return x.id === box.getAttribute("data-field"); })[0]; if (f) validateField(f); }
        if (el.name === "komite" || el.name === "departman") renderCommitteeQuestions();
        applyShowIf(); saveDraft();
      });
      el.addEventListener("blur", function () { var box = el.closest("[data-field]"); if (!box) return; var f = allFields().filter(function (x) { return x.id === box.getAttribute("data-field"); })[0]; if (f && (el.value || box.classList.contains("invalid"))) validateField(f); });
    });
    $$("textarea", root).forEach(updateCounter);
  }

  /* ---------------- Adımlar ---------------- */
  function go(i) {
    cur = Math.max(0, Math.min(steps.length - 1, i));
    steps.forEach(function (s, k) { s.el.classList.toggle("active", k === cur); });
    $$(".steps li", form).forEach(function (li, k) {
      li.classList.toggle("active", k === cur); li.classList.toggle("done", k < cur);
      var b = $("button", li); b.disabled = k >= cur; b.title = k < cur ? "Bu adıma dön" : "";
      if (k === cur) li.setAttribute("aria-current", "step"); else li.removeAttribute("aria-current");
    });
    $(".btn-prev", form).hidden = cur === 0;
    $(".btn-next", form).hidden = cur === steps.length - 1;
    $(".btn-submit", form).hidden = cur !== steps.length - 1;
    if (steps[cur].review) renderReview();
    var h = $("h2", steps[cur].el); if (h) { h.setAttribute("tabindex", "-1"); }
    form.scrollIntoView({ behavior: "smooth", block: "start" });
    if (h) setTimeout(function () { h.focus({ preventScroll: true }); }, 300);
    YYtrack("form_step", { form: kind, step: steps[cur].id });
    saveDraft();
  }
  function renderReview() {
    var r = $(".review", steps[cur].el); if (!r) return;
    var c = committeeById(val("komite"));
    var groups = [[0, [["Ad Soyad", val("adSoyad")], ["E-posta", val("eposta")], ["Telefon", val("telefon")], ["Okul", val("okul") + (val("sinif") ? " · " + val("sinif") : "")]]]];
    if (kind === "ekip") {
      var dd = deptById(val("departman"));
      var alan = dd && dd.tracks ? val("d_" + dd.id + "_alan") : "";
      groups.push([1, [["Departman", dd ? dd.name + (alan ? " · " + alan : "") : "—"]]]);
      var dq = (steps[2].fields || []).filter(isVisible);
      groups.push([2, [["Departman soruları", dq.filter(function (f) { return val(f.id); }).length + " / " + dq.length + " yanıtlandı"]]]);
    } else if (kind === "delege") {
      groups.push([1, [["Birinci tercih", c ? c.name : "—"], ["İkinci tercih", val("komite2") || "—"], ["Deneyim", val("delegeDeneyim") || "—"]]]);
    } else if (kind === "moderator") {
      groups.push([1, [["Birinci tercih", c ? c.name : "—"], ["Alternatif", val("komite2") || "—"]]]);
      var q = steps[2].fields || [], answered = q.filter(function (f) { return val(f.id); }).length;
      groups.push([2, [["Komite soruları", answered + " / " + q.length + " yanıtlandı"]]]);
    } else {
      groups.push([1, [["Motivasyon mektubu", val("motivasyon").length + " karakter"], ["Komite tercihleri", (val("tercihKomiteler") || []).join(", ") || "—"]]]);
      groups.push([2, [["Rapor örneği", val("raporLink") ? "Eklendi" : (val("akasDeneyim") === "Hayır" ? "Deneyim yok" : "—")]]]);
    }
    r.innerHTML = groups.map(function (g) {
      return '<div class="review-group"><span>' + esc(steps[g[0]].title) + '</span><button type="button" class="review-edit" data-go="' + g[0] + '">Düzenle</button></div>' +
        g[1].map(function (x) { return '<div><span>' + esc(x[0]) + '</span><b>' + esc(x[1] || "—") + '</b></div>'; }).join("");
    }).join("");
  }

  /* ---------------- Gönderim ---------------- */
  function refId() { var a = "ABCDEFGHJKLMNPRSTUVYZ23456789", s = ""; for (var i = 0; i < 6; i++) s += a[Math.floor(Math.random() * a.length)]; return "YY27-" + def.code + "-" + s; }
  function buildPayload(ref) {
    var rows = [], c = committeeById(val("komite"));
    steps.forEach(function (s) { (s.fields || []).forEach(function (f) {
      if (!isVisible(f)) return;
      var v = val(f.id); if (Array.isArray(v)) v = v.join(", ");
      if (f.id === "komite" && c) v = c.name;
      if (f.id === "departman") { var dn = deptById(v); if (dn) v = dn.name; }
      var label = f.label || (f.id === "kvkk" ? "KVKK onayı" : f.id === "kosullar" ? "Koşullar onayı" : f.id);
      rows.push([label, v || ""]);
    }); });
    return { formType: kind, formTitle: def.title, ref: ref, submittedAt: new Date().toISOString(), committee: c ? c.name : "", dept: deptName(),
      name: val("adSoyad"), email: val("eposta"), phone: val("telefon"), rows: rows, page: location.href, website: val("website") };
  }
  function submit(e) {
    e.preventDefault();
    for (var i = 0; i < steps.length; i++) { if (!validateStep(i)) { go(i); setTimeout(function () { validateStep(cur); }, 50); return; } }
    if (val("website")) return; // bal küpü (bot)
    var ref = refId(), payload = buildPayload(ref);
    var ov = $(".sending"); ov.classList.add("show");
    var btn = $(".btn-submit", form); btn.disabled = true;
    var done = function (demo) {
      store.set(draftKey, "");
      YYtrack("form_submit", { form: kind, committee: payload.committee });
      location.href = "tesekkurler.html?tur=" + kind + "&ref=" + encodeURIComponent(ref) + (myCode ? "&kod=" + myCode : "") + (demo ? "&demo=1" : "");
    };
    var fail = function (msg) {
      ov.classList.remove("show"); btn.disabled = false;
      var al = $(".alert", steps[cur].el);
      al.innerHTML = esc(msg) + " Bilgilerin bu cihazda kayıtlı, tekrar deneyebilirsin. Sorun sürerse <b>" + esc(C.contact.email) + "</b> adresine yaz.";
      al.classList.add("show"); al.scrollIntoView({ behavior: "smooth", block: "center" });
    };
    if (window.YYfbReady && authUser) { // FIRESTORE
      submitFirestore(payload).then(function () { done(false); }).catch(function (e) {
        var TL = { moderator: "moderatör", akas: "AKAS", delege: "delege", ekip: "ekip" };
        var codeTxt = " [" + ((e && e.code) || "hata") + (e && e.stage ? " · " + e.stage : "") + "]";
        try { console.error("Başvuru hatası", e); } catch (x) {}
        if (e && e.code === "already") fail("Bu hesapla zaten bir " + (TL[kind] || "") + " başvurusu yapmışsın. Değişiklik için bize e-posta ile ulaş.");
        else if (e && e.code === "permission-denied") fail("Başvurun kaydedilemedi. Sayfayı yenileyip tekrar dene; olmazsa çıkış yapıp Google ile giriş yaparak dene." + codeTxt);
        else fail("Başvurun gönderilemedi." + codeTxt);
      });
      return;
    }
    if (!C.endpoint) { // DEMO MODU
      try { var arr = JSON.parse(store.get("yy-demo-submissions") || "[]"); arr.push(payload); store.set("yy-demo-submissions", JSON.stringify(arr)); } catch (x) {}
      try {
        var dp = JSON.parse(store.get("yy-demo-participant") || "null");
        if (!dp) dp = { uid: (authUser && authUser.uid) || "demo", name: payload.name, email: payload.email, phone: payload.phone, types: [], committee: payload.committee, code: YYCode.generate() };
        if (dp.types.indexOf(kind) < 0) dp.types.push(kind);
        store.set("yy-demo-participant", JSON.stringify(dp)); myCode = dp.code;
      } catch (x) {}
      setTimeout(function () { done(true); }, 1100); return;
    }
    var tokenP = (authUser && window.YYauth && YYauth.getToken) ? YYauth.getToken().catch(function () { return ""; }) : Promise.resolve("");
    tokenP.then(function (tok) {
    if (authUser) { payload.idToken = tok; payload.uid = authUser.uid; payload.provider = authUser.provider || ""; }
    if (C.auth && C.auth.required && authUser && !tok) { fail("Oturumun doğrulanamadı. Çıkış yapıp tekrar giriş yap."); return; }
    var ctrl = window.AbortController ? new AbortController() : null;
    var to = setTimeout(function () { if (ctrl) ctrl.abort(); }, 25000);
    fetch(C.endpoint, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify(payload), signal: ctrl ? ctrl.signal : undefined })
      .then(function (r) { return r.json(); })
      .then(function (j) { clearTimeout(to); if (j && j.ok) done(false); else fail((j && j.error) || "Başvurun kaydedilemedi."); })
      .catch(function () { clearTimeout(to); fail("Bağlantı sorunu nedeniyle başvurun gönderilemedi."); });
    });
  }

  function submitFirestore(payload) {
    return YYfb().then(function (F) {
      var fs = F.fs, u = F.auth.currentUser;
      if (!u) throw { code: "unauthenticated" };
      var ref = fs.doc(F.db, "applications", kind + "_" + u.uid), stage = "token";
      var tag = function (e) { if (e && typeof e === "object" && !e.stage) e.stage = stage; throw e; };
      // Token'ı tazele (e-posta doğrulaması sonradan yapıldıysa eski token "doğrulanmamış" kalabiliyor)
      return u.getIdToken(true).catch(function () {}).then(function () {
        stage = "check"; return fs.getDoc(ref);
      }).then(function (snap) {
        if (snap.exists()) throw { code: "already" };
        stage = "participant";
        return YYparticipant.ensure(F, { name: payload.name, phone: payload.phone, type: kind, committee: payload.committee });
      }).catch(tag).then(function (pt) {
        stage = "application";
        myCode = (pt && pt.code) || "";
        return fs.setDoc(ref, {
          ref: payload.ref, type: kind, dept: deptName(), code: myCode,
          committee: payload.committee || "", name: payload.name || "", email: u.email || "",
          phone: payload.phone || "", uid: u.uid, provider: (authUser && authUser.provider) || "",
          rows: payload.rows.map(function (r) { return { q: String(r[0]), a: String(r[1] == null ? "" : r[1]) }; }),
          status: "Yeni", score: "", note: "", createdAt: fs.serverTimestamp()
        });
      }).catch(tag).then(function (r) { sendOrtamMix(u, kind + "_" + u.uid); return r; });
    });
  }

  /* OrtamMix: Vercel fonksiyonu açıksa başvuruyu arka planda iletir (anahtar sunucuda). Hata başvuruyu etkilemez; yetkili panelden tekrar gönderebilir. */
  var omxInfo = null;
  function omxEnabled() {
    if (!omxInfo) omxInfo = fetch("/api/ortammix", { cache: "no-store" }).then(function (r) { return r.ok ? r.json() : { enabled: false }; }).catch(function () { return { enabled: false }; });
    return omxInfo;
  }
  function sendOrtamMix(u, appId) {
    omxEnabled().then(function (i) {
      if (!i.enabled || (i.types || []).indexOf(kind) < 0) return;
      return u.getIdToken().then(function (t) {
        return fetch("/api/ortammix", { method: "POST", headers: { "Content-Type": "application/json", Authorization: "Bearer " + t }, body: JSON.stringify({ action: "submit", appId: appId }), keepalive: true });
      });
    }).catch(function () {});
  }
  function omxNotice() {
    omxEnabled().then(function (i) {
      if (!i.enabled || (i.types || []).indexOf(kind) < 0 || !form || $(".omx-note", form)) return;
      var k = $('[data-field="kvkk"]', form); if (!k) return;
      var p = document.createElement("p"); p.className = "omx-note muted";
      p.textContent = "Başvurun, değerlendirme süreci için etkinlik platformu OrtamMix'e de iletilir (ad, e-posta, telefon ve form yanıtların).";
      k.parentNode.insertBefore(p, k);
    });
  }

  /* ---------------- Kurulum ---------------- */
  function initForm(user) {
    if (started) return; started = true;
    authUser = user || null;
    form = $("#app-form"); if (!form) return;
    form.hidden = false;
    kind = form.getAttribute("data-form"); def = FORMS[kind]; steps = def.steps();
    setTimeout(omxNotice, 0);
    draftKey = "yy-draft-" + kind + (authUser ? "-" + authUser.uid : "");

    if (kind === "ekip" && C.soon && C.soon.ekip) {
      form.innerHTML = '<div class="panel" style="text-align:center"><p class="eyebrow">Ekip Başvurusu · 2027</p><h2 style="font-family:var(--serif);font-weight:400;font-size:2.2rem;margin:4px 0 8px;color:var(--yellow)">Çok yakında!</h2><p class="muted" style="max-width:440px;margin:0 auto 18px">Ekip başvurularımız çok yakında açılıyor. Açıldığı an duymak için Instagram\'dan <b>@zulcal27</b>\'yi takip et.</p><div class="cta-row" style="justify-content:center"><a class="btn" href="https://instagram.com/zulcal27" target="_blank" rel="noopener">Instagram\'da takip et</a><a class="btn ghost" href="index.html">Ana sayfa</a></div></div>';
      return;
    }
    var closed = !C.applicationsOpen || (C.deadline && Date.now() > new Date(C.deadline).getTime()) || (liveSettings && liveSettings.apps && liveSettings.apps[kind] === false);
    if (closed) {
      form.innerHTML = '<div class="panel" style="text-align:center"><h2 style="font-family:var(--serif);font-weight:500;font-size:2rem;margin:0 0 8px">Başvurular kapandı</h2><p class="muted">İlgin için teşekkürler. Gelişmeler için Instagram hesabımızı takip edebilirsin.</p><a class="btn" href="index.html">Ana sayfaya dön</a></div>';
      return;
    }

    var html = '<div class="panel">';
    if (authUser) html += '<div class="acct"><span class="acct-av" aria-hidden="true">' + esc((authUser.displayName || authUser.email || "?").charAt(0).toLocaleUpperCase("tr-TR")) + '</span><span class="acct-t"><small>Giriş yapan hesap</small><b>' + esc(authUser.email || "") + '</b></span><button type="button" class="a-link acct-out">Çıkış yap</button></div>';
    if (!C.endpoint && !window.YYfbReady) html += '<div class="notice"><b>Önizleme modu:</b> Bu sitede henüz veritabanı bağlı değil; form tam çalışır ama başvurular yalnızca bu tarayıcıda saklanır.</div>';
    html += '<ol class="steps" aria-label="Başvuru adımları">' + steps.map(function (s, i) { return '<li><button type="button" data-go="' + i + '"><span class="n">' + (i + 1) + '.</span><span class="t"> ' + esc(s.short) + '</span></button></li>'; }).join("") + '</ol>';
    steps.forEach(function (s) {
      html += '<section class="step" data-step="' + s.id + '" aria-label="' + esc(s.title) + '"><h2>' + esc(s.title) + '</h2><p class="sub">' + esc(s.sub) + '</p><div class="alert" role="alert"></div>' +
        (s.review ? '<div class="review" aria-label="Başvuru özeti"></div>' : '') +
        (s.dynamic ? '<div class="dyn"></div>' : '<div class="fields">' + (s.fields || []).map(fieldHtml).join("") + '</div>') + '</section>';
    });
    html += '<div class="hp" aria-hidden="true"><label>Web sitesi <input name="website" tabindex="-1" autocomplete="off"></label></div>';
    html += '<div class="form-nav"><button type="button" class="btn ghost btn-prev">← Geri</button><span class="spacer draft-note" aria-live="polite"></span>' +
      '<button type="button" class="btn btn-next">Devam <span class="arrow">→</span></button><button type="submit" class="btn btn-submit">Başvuruyu gönder</button></div></div>';
    form.innerHTML = html;
    form.setAttribute("novalidate", "");
    steps.forEach(function (s) { s.el = $('[data-step="' + s.id + '"]', form); });
    bindFields(form);

    // Taslağı geri yükle
    var d = loadDraft();
    if (d) {
      if (d.__komite) setVal("komite", d.__komite);
      if (d.__departman) setVal("departman", d.__departman);
      renderCommitteeQuestions();
      Object.keys(d).forEach(function (k) { if (k.indexOf("__") !== 0 && d[k]) setVal(k, d[k]); });
      var n = $(".draft-note", form);
      n.innerHTML = 'Önceki taslağın geri yüklendi · <a href="#" class="clear-draft">Temizle</a>';
      $(".clear-draft", form).addEventListener("click", function (e) { e.preventDefault(); store.set(draftKey, ""); location.reload(); });
    } else renderCommitteeQuestions();
    if (authUser) {
      var em = $("#f-eposta", form);
      if (em && authUser.email) { em.value = authUser.email; em.readOnly = true; em.setAttribute("aria-readonly", "true"); var hb = $("#eposta-help", form); if (hb) hb.textContent = "Giriş yaptığın hesabın e-postası. Sonuçlar bu adrese gönderilecek."; }
      var nm = $("#f-adSoyad", form); if (nm && !nm.value && authUser.displayName) nm.value = authUser.displayName;
      var out = $(".acct-out", form); if (out) out.addEventListener("click", function () { if (window.YYauth) YYauth.signOut(); });
    }
    applyShowIf();

    $(".btn-next", form).addEventListener("click", function () { if (validateStep(cur)) go(cur + 1); });
    $(".btn-prev", form).addEventListener("click", function () { go(cur - 1); });
    form.addEventListener("click", function (e) { var b = e.target.closest("[data-go]"); if (!b || b.disabled) return; var i = +b.getAttribute("data-go"); if (i < cur) go(i); });
    form.addEventListener("submit", submit);
    form.addEventListener("keydown", function (e) { if (e.key === "Enter" && e.target.tagName === "INPUT" && e.target.type !== "checkbox") { e.preventDefault(); if (cur < steps.length - 1) $(".btn-next", form).click(); } });

    // ?komite=psikoloji ile ön seçim
    var q = new URLSearchParams(location.search).get("komite");
    if (q && committeeById(q)) { setVal("komite", q); renderCommitteeQuestions(); }
    var qd = new URLSearchParams(location.search).get("departman");
    if (qd && deptById(qd)) { setVal("departman", qd); renderCommitteeQuestions(); }

    go(d && d.__step ? Math.min(d.__step, steps.length - 1) : 0);
    window.scrollTo(0, 0);
  }

  document.addEventListener("DOMContentLoaded", function () {
    var f = $("#app-form"); if (!f) return;
    if (f.getAttribute("data-form") === "ekip" && C.soon && C.soon.ekip) { initForm(null); return; }
    if (!(C.auth && C.auth.required)) { YYsettings().then(function (st) { liveSettings = st; initForm(null); }); return; }
    f.hidden = true;
    var go2 = function (u) { if (u) YYsettings().then(function (st) { liveSettings = st; initForm(u); }); };
    if (window.YYauth && YYauth.user) go2(YYauth.user);
    document.addEventListener("yy-auth", function (e) { if (e.detail && e.detail.ready) go2(e.detail.user); else if (started) location.reload(); });
  });
})();