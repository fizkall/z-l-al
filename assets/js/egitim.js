/* =========================================================================
   ZÜLÇAL'27 — Yetkili eğitim rehberleri (yalnızca panelin "Eğitim" sekmesinden açılır)
   4 rehber: GK · Departman Başkanı · Organizasyon (mail) · Finans (mail)
   Kim neyi görür: GK hepsini; başkan kendi rehberini + departmanı Organizasyon/Finans
   ise o rehberi; Organizasyon/Finans ekip üyeleri kendi departman rehberini.
   ========================================================================= */
(function () {
  "use strict";
  var esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };

  /* Her bölüm: h (başlık), p (açıklama), steps (adımlar), tip (ipucu), warn (uyarı), go (açılacak panel sekmesi) */
  var GUIDES = [
    {
      id: "gk", icon: "👑", title: "Genel Koordinasyon (GK)", who: "Genel koordinatör ve GK yetkisi verilen hesaplar",
      intro: "GK paneldeki her şeyi görür ve yönetir: yetkiler, ayarlar, tüm başvurular, katılımcılar ve etkinlik günü saha ekranları. Bu rehber, paneli ilk açtığın andan etkinlik gününe kadar yapman gerekenleri sırayla anlatır.",
      sections: [
        { h: "1. Panele giriş", steps: [
          "Sitenin en altındaki “🔒 Yetkili” bağlantısına ya da doğrudan /panel.html adresine git.",
          "“Google ile giriş” butonuna bas. Panel yalnızca Google hesabıyla açılır; e-posta/şifre ile giremezsin.",
          "Giriş yaptığın Google hesabına rol verilmemişse panel açılmaz. İlk GK hesabı sabittir; diğer herkese rolü sen verirsin.",
          "Telefonda alttaki çubukta en çok kullandığın 4 bölüm durur, gerisi “Menü”dedir. Siteyi “Uygulama olarak ekle” ile ana ekrana koyarsan panel tek dokunuşla açılır."
        ], tip: "Ortak bilgisayarda işin bitince menüdeki “Çıkış” butonuna bas." },
        { h: "2. Ekibe yetki ver", go: "yetki", steps: [
          "Menü → Yetkiler'i aç.",
          "Kişinin siteye gireceği Google e-postasını yaz (Gmail ya da okul Google hesabı).",
          "Departmanını, ad soyadını ve rolünü seç: Genel Koordinasyon · Departman Başkanı · Güvenlik · İkram Personeli · Ekip Üyesi.",
          "“Ekip Üyesi” seçtiysen hangi bölümleri görebileceğini işaretle (Başvurular, Katılımcı listesi, Giriş, Telsiz, Su & yemek, Fotoğraflar).",
          "Kaydet. Kişi aynı Google hesabıyla panele girdiğinde yetkisi hemen çalışır."
        ], tip: "Departman başkanları kendi departmanlarına Ekip Üyesi ekleyip çıkarabilir; her şeyi senin yapmana gerek yok.", warn: "GK yetkisini yalnızca gerçekten her şeyi görmesi gereken kişilere ver. Görevi biten ya da ekipten ayrılan kişinin yetkisini aynı gün kaldır (× butonu)." },
        { h: "3. Ayarları yap", go: "ayar", steps: [
          "Menü → Ayarlar.",
          "Başvurular: Ekip, Moderatör, AKAS ve Delege başvurularını buradan açıp kapatırsın. Kapalı olan form sitede görünmez, Firestore da kabul etmez.",
          "Kotalar: kişi başı su ve yemek hakkını gir. Toplam stok girersen panel “stok yetmeyebilir” uyarısı verir (0 = takip etme).",
          "Oturumlar, zarf / materyal kalemleri ve fotoğraf günlerini etkinlik programına göre düzenle.",
          "Özel günler ve “gelen sayısı” kuralları (ör. 100 | 100. gelene hediye) etkinlik günü için."
        ], warn: "Komiteler belli olmadan Moderatör / AKAS / Delege başvurularını açma; formlar şu an yer tutucu komite gösterir. Komiteleri IT'ye ilet, eklendikten sonra aç." },
        { h: "4. Başvuruları yönet", go: "basvuru", steps: [
          "Menü → Başvurular. Başvurular türe ve departmana göre ayrı bölümlerde durur.",
          "Bir başvuruya dokun, yanıtları oku. Durumu seç: Yeni → İnceleniyor → Kısa liste → Kabul ya da Ret.",
          "Puan ve not alanını kullan; notları departman başkanı da görür, ortak değerlendirme yaparsınız.",
          "“Kabul” seçince kısa bir kabul açıklaması yazman zorunludur (en az 10 karakter). Kimin kabul ettiği kayda geçer.",
          "“Ret” seçince istersen adaya otomatik ret maili gönderebilirsin.",
          "Listeyi CSV olarak indirip Excel / Google E-Tablolar'da açabilirsin."
        ], warn: "Başvuruyu yalnızca süper yetkili silebilir. Yanlış durum verdiysen silme; durumu düzelt." },
        { h: "5. Kayıtlılar ve ban", go: "kayitli", steps: [
          "Kayıtlılar: siteye giriş yapmış tüm hesaplar, son giriş zamanı ve hangi sayfadaydı.",
          "Kural ihlali yapan, sahte başvuru gönderen hesabı banlayabilirsin; banlı hesap siteyi kullanamaz, ban kaldırılınca kendiliğinden açılır."
        ] },
        { h: "6. Etkinlik günü", steps: [
          "Özet: içerideki kişi sayısı, gelen toplam, su/yemek dağıtımı, açık saha bildirimleri canlı görünür.",
          "Giriş: kamerayla katılımcının 8 haneli Zül kodunu okut. İçerideki birini tekrar okutursan kırmızı “MÜKERRER GİRİŞ” uyarısı çıkar. Kod okunmazsa numara, isim ya da e-postayla ara.",
          "Su & Yemek: kodu okut, “Su ver / Yemek ver”. Kota bitince buton kilitlenir.",
          "Telsiz: güvenlik ekibinin hızlı mesajları, “Acil” işaretiyle.",
          "Saha Bildirimleri: sorunlar Açık → İnceleniyor → Çözüldü olarak takip edilir; acil/yüksek olanlar panelin üstünde kırmızı uyarı olarak çıkar.",
          "Çekiliş & Ödüller: çekiliş yalnızca alana giriş yapmış kişiler arasından yapılır; kişiye özel ödül ve e-pin atayabilirsin."
        ], tip: "İnternet koparsa panel işlemleri cihazda sıraya alır ve bağlantı gelince otomatik gönderir. Üstte “Çevrimdışı · N işlem bekliyor” yazar; sayfayı kapatma." },
        { h: "7. Mail ve ziyaretçiler", steps: [
          "Mail: çalıştayın ortak kutusu. GK, Organizasyon ve Finans ekipleri kullanır. Nasıl kullanılacağı Organizasyon ve Finans rehberlerinde anlatılıyor.",
          "Siteye kayıtlı herkese toplu mail yalnızca süper yetkili tarafından gönderilebilir.",
          "Ziyaretçiler: siteye kaç kişi girdi, hangi sayfaya, nereden geldi (Instagram, WhatsApp…). IP saklanmaz."
        ] }
      ]
    },
    {
      id: "baskan", icon: "🧭", title: "Departman Başkanı", who: "Her departmanın başkanı (Departman Başkanı rolü)",
      intro: "Başkan olarak kendi departmanının başvurularını değerlendirir, ekibine yetki verir ve etkinlik günü departmanına düşen saha bildirimlerini yönetirsin. Paneli yalnızca kendi departmanınla ilgili kısımlarıyla görürsün.",
      sections: [
        { h: "1. Panelde ne görürsün?", steps: [
          "Özet, Başvurular (yalnızca kendi departmanın), Katılımcılar, Ekip & Takvim, Saha Bildirimleri (kendi departmanın), Yetkiler (kendi departmanın).",
          "Departmana özel bölümler: Güvenlik başkanı → Giriş + Telsiz · Saha başkanı → Telsiz · İkram başkanı → Su & Yemek · Press başkanı → Fotoğraflar · Organizasyon ve Finans başkanları → Mail.",
          "Akademi başkanı Moderatör ve AKAS'ın yanında Delege başvurularını da görür."
        ], tip: "Bir bölüm görünmüyorsa GK'dan yetki iste; panelde olmayan bir bölümü göremezsin." },
        { h: "2. Başvuruları değerlendir", go: "basvuru", steps: [
          "Başvurular'ı aç. Üstteki filtrelerle Yeni / İnceleniyor / Kısa liste / Kabul / Ret arasında geç.",
          "Her başvuruyu oku, puan ver ve not düş. Notlar ekibindeki diğer yetkililer ve GK tarafından görülür.",
          "Uygun adayları “Kısa liste”ye al; mülakat planlamasını buna göre yap.",
          "Kabul ederken açıklama yazmak zorunlu: neden kabul ettiğini kısaca yaz (ör. “Mülakatı iyi geçti, Canva deneyimi var”).",
          "Ret verirken adaya ret maili gönderme seçeneği çıkar."
        ], warn: "Başvurulardaki telefon, e-posta ve yanıtlar kişisel veridir (KVKK). Ekran görüntüsü alıp gruplara atma, dışarıya paylaşma." },
        { h: "3. Ekibine yetki ver", go: "yetki", steps: [
          "Yetkiler'i aç. Yalnızca kendi departmanına “Ekip Üyesi” ekleyebilirsin.",
          "Üyenin Google e-postasını ve adını yaz, görebileceği bölümleri işaretle (yalnızca departmanının izin verdiği bölümler çıkar).",
          "Görevi biten ya da ayrılan üyeyi × ile kaldır."
        ] },
        { h: "4. Ekip & Takvim", go: "ekip", steps: [
          "Departmanının kadrosunu, görevleri ve yaklaşan doğum günleri / özel günleri buradan takip et.",
          "Kadroya ekleme ya da düzeltme gerekiyorsa GK'ya ilet."
        ] },
        { h: "5. Etkinlik günü: saha bildirimleri", go: "bildirim", steps: [
          "Ekibinden biri sorun bildirirse (başlık, konum, önem, açıklama) bildirim sana ve GK'ya düşer.",
          "Bildirimi aç → “İnceleniyor” yap → çözünce “Çözüldü”. Her adım geçmişe yazılır.",
          "Acil / Yüksek önemli bildirimler panelin üstünde kırmızı uyarı olarak görünür; önce onlara bak."
        ], tip: "Sen de sahada bir sorun görürsen Saha Bildirimleri'nden yeni bildirim açabilirsin." }
      ]
    },
    {
      id: "org", icon: "✉️", title: "Organizasyon · Mail sistemi", who: "Organizasyon departmanı (başkan ve ekip üyeleri)",
      intro: "Organizasyon ekibi çalıştayın ortak mail kutusunu panelden kullanır: kurumlarla, okullarla, mekânla ve katılımcılarla yazışmalar buradan yürür. Mail çalıştayın adıyla gider; kimin gönderdiği kayda geçer.",
      sections: [
        { h: "1. Mail kutusunu aç", go: "mail", steps: [
          "Panele Google hesabınla gir → Mail sekmesi (telefonda alt çubukta ya da Menü'de).",
          "“Gelen” gelen mailleri, “Gönderilen” ekibin gönderdiklerini gösterir. Okunmamışlar kalın yazılır.",
          "Yeni mail gelmiş mi bakmak için “Yenile”ye bas. Eski mailler için listenin altındaki “Daha eski →”."
        ], tip: "Kutuyu GK, Organizasyon ve Finans ekipleri birlikte görür. Başkasının yanıtladığı maili tekrar yanıtlamamak için önce “Gönderilen”e göz at." },
        { h: "2. Yeni mail gönder", steps: [
          "“Yeni mail”e bas.",
          "Şablon seç (isteğe bağlı): “Kurum / okul iş birliği ve görüşme talebi” ya da “Ekip başvurusu sonucu (kabul)”. Şablon konu ve metni doldurur; kendine göre düzenle.",
          "Görünüm seç: Resmi (kurum, okul, mekân, sponsor; antetli ve sade) ya da Normal (katılımcı ve ekip; renkli, sitenin tasarımında). Şablonlar uygun görünümü kendisi seçer.",
          "Kime: alıcının e-posta adresi. Konu: kısa ve net (ör. “Zül Yükseliş Çalıştayı · Mekân Görüşmesi”).",
          "Mesajı yaz → “Gönder”. Gönderildi uyarısı çıkınca mail “Gönderilen”e düşer."
        ], warn: "Mail “Zül Yükseliş Çalıştayı” adıyla, çalıştayın resmi adresinden gider. Kişisel üslup, argo, emoji kullanma; gönderen olarak senin hesabın kayda geçer." },
        { h: "3. Gelen maili yanıtla", steps: [
          "Listeden maile dokun, oku.",
          "“Yanıtla”ya bas: alıcı, “Re:” konusu ve eski mesajın alıntısı otomatik gelir.",
          "Cevabını alıntının üstüne yaz ve gönder. Yazışma aynı konu altında kalır."
        ] },
        { h: "4. İyi bir kurumsal mail", steps: [
          "Hitap: “Sayın Yetkili,” ya da biliyorsan “Sayın Ad Soyad,”.",
          "İlk cümlede kim olduğunu söyle: “Zül Yükseliş Çalıştayı Organizasyon Ekibi olarak…”.",
          "Ne istediğini tek paragrafta, net yaz: tarih, saat, kişi sayısı, mekân ihtiyacı gibi.",
          "Kapanış: “İlginiz için teşekkür ederiz. Saygılarımızla,” + “Zül Yükseliş Çalıştayı Organizasyon Ekibi” + Instagram @zulcal27.",
          "Göndermeden önce: alıcı adresi doğru mu, yazım hatası var mı, tarih/saat doğru mu?"
        ] },
        { h: "5. Ekler ve sınırlar", steps: [
          "Şablonda tanımlı ekler otomatik eklenir. Başka dosya (ör. tanıtım PDF'i, mekân planı) göndermek gerekirse IT'ye ilet; panele sabit ek olarak eklenir.",
          "Gelen maillerdeki ekler panelde ad ve boyutuyla görünür; indirmek için webmail'i kullan.",
          "Siteye kayıtlı herkese toplu mail yalnızca süper yetkili tarafından gönderilir; duyuru gerekiyorsa GK'ya ilet."
        ], warn: "Katılımcıların ve başvuranların e-postalarını kişisel adresinden ya da WhatsApp'tan paylaşma; tüm resmi yazışma bu kutudan yürüsün." }
      ]
    },
    {
      id: "finans", icon: "💸", title: "Finans · Mail sistemi", who: "Finans departmanı (başkan ve ekip üyeleri)",
      intro: "Finans ekibi sponsorluk, bütçe ve ödeme yazışmalarını panelin ortak mail kutusundan yürütür. Kutu Organizasyon ekibiyle ortaktır; mail çalıştayın adıyla gider ve gönderen kayda geçer.",
      sections: [
        { h: "1. Mail kutusunu aç", go: "mail", steps: [
          "Panele Google hesabınla gir → Mail sekmesi.",
          "Gelen / Gönderilen sekmeleri arasında geç, “Yenile” ile yeni mailleri al.",
          "Sponsor ya da tedarikçiden gelen maili açıp okuyabilir, “Yanıtla” ile cevaplayabilirsin."
        ], tip: "Kutu Organizasyon ile ortak. Sponsor yazışmasına başlamadan önce Organizasyon'a haber ver; aynı kuruma iki ayrı mail gitmesin." },
        { h: "2. Sponsorluk maili gönder", steps: [
          "“Yeni mail” → Şablon: “Sponsorluk / destek talebi”.",
          "Şablondaki köşeli parantezli yerleri doldur: [Kurum adı], [destek türü], [görünürlük karşılığı].",
          "Görünüm “Resmi” kalsın; sponsorlara her zaman resmi görünümle yaz.",
          "Kime: kurumun resmi iletişim / pazarlama adresi. Konu şablondan gelir, kuruma göre düzenleyebilirsin.",
          "Gönder. Sonra “Gönderilen”den gittiğini kontrol et."
        ] },
        { h: "3. Rakamlar ve ödemeler", steps: [
          "Tutar, banka bilgisi, fatura gibi bilgileri mailde yazmadan önce departman başkanına ve GK'ya onaylat.",
          "Teklif ettiğin sponsorluk paketlerini (ör. logo görünürlüğü, stant, sosyal medya paylaşımı) ekip içinde önceden belirlenmiş listeden seç; mailde yeni vaat verme.",
          "Gelen teklif / fatura maillerini yanıtladıktan sonra tutarı bütçe tablonuza işle."
        ], warn: "Mailde IBAN, kart ya da şifre gibi bilgileri isteme ve paylaşma. Ödeme talebi gelen maillerde gönderen adresi şüpheliyse cevap verme, GK'ya ilet." },
        { h: "4. İyi bir finans maili", steps: [
          "Kısa tut: kim olduğunuz, ne istediğiniz, karşılığında ne sunduğunuz.",
          "Tarih ver: “… tarihine kadar dönüşünüzü rica ederiz.”",
          "Kapanış: “Saygılarımızla, Zül Yükseliş Çalıştayı Finans Ekibi”.",
          "Cevap gelmezse 5–7 gün sonra aynı maili “Yanıtla” ile kibarca hatırlat."
        ] }
      ]
    }
  ];

  function visible(ctx) {
    var d = ctx.dept || "";
    if (ctx.gk) return GUIDES;
    var out = [];
    if (ctx.kaptan) out.push("baskan");
    if (d === "Organizasyon" && (ctx.kaptan || ctx.yetkili)) out.push("org");
    if (d === "Finans" && (ctx.kaptan || ctx.yetkili)) out.push("finans");
    return GUIDES.filter(function (g) { return out.indexOf(g.id) > -1; });
  }

  var state = { open: "" };
  function render(el, ctx) {
    var list = visible(ctx);
    if (!list.length) { el.innerHTML = '<div class="eg"><h1>Eğitim</h1><p class="muted">Rolün için bir rehber yok.</p></div>'; return; }
    if (!list.some(function (g) { return g.id === state.open; })) state.open = list[0].id;
    var g = list.filter(function (x) { return x.id === state.open; })[0];
    var tabs = list.length > 1 ? '<div class="eg-tabs" role="tablist">' + list.map(function (x) {
      return '<button role="tab" aria-selected="' + (x.id === g.id) + '" class="' + (x.id === g.id ? "on" : "") + '" data-eg="' + x.id + '"><span aria-hidden="true">' + x.icon + '</span>' + esc(x.title) + '</button>';
    }).join("") + '</div>' : "";
    var secs = g.sections.map(function (s, i) {
      return '<details class="eg-sec"' + (i === 0 ? " open" : "") + '><summary>' + esc(s.h) + '</summary><div class="eg-body">' +
        (s.p ? '<p>' + esc(s.p) + '</p>' : '') +
        (s.steps ? '<ol>' + s.steps.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join("") + '</ol>' : '') +
        (s.tip ? '<p class="eg-tip"><b>İpucu</b> ' + esc(s.tip) + '</p>' : '') +
        (s.warn ? '<p class="eg-warn"><b>Dikkat</b> ' + esc(s.warn) + '</p>' : '') +
        (s.go && ctx.can(s.go) ? '<button class="btn sm ghost eg-go" data-go="' + s.go + '">Bu bölümü aç →</button>' : '') +
        '</div></details>';
    }).join("");
    el.innerHTML = '<div class="eg"><p class="eyebrow">Eğitim · Site nasıl kullanılır</p><h1>' + g.icon + ' ' + esc(g.title) + '</h1>' + tabs +
      '<p class="eg-who">Kimin için: <b>' + esc(g.who) + '</b></p><p class="eg-intro">' + esc(g.intro) + '</p>' + secs +
      '<p class="muted eg-foot">Bu rehber yalnızca yetkili panelinden açılır. Sorun olursa IT ekibine yaz.</p></div>';
    Array.prototype.forEach.call(el.querySelectorAll("[data-eg]"), function (b) { b.onclick = function () { state.open = b.getAttribute("data-eg"); render(el, ctx); window.scrollTo(0, 0); }; });
    var on = el.querySelector(".eg-tabs .on"); if (on && on.scrollIntoView) on.scrollIntoView({ inline: "center", block: "nearest" });
    Array.prototype.forEach.call(el.querySelectorAll(".eg-go"), function (b) { b.onclick = function () { ctx.open(b.getAttribute("data-go")); }; });
  }

  window.YYEgitim = { guides: GUIDES, visible: visible, render: render, select: function (id) { state.open = id || ""; } };
})();
