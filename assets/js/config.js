/* =========================================================================
   ZÜL YÜKSELİŞ ÇALIŞTAYI 2027 — AKADEMİ BAŞVURU SİSTEMİ
   TEK AYAR DOSYASI: Komiteler, sorular, iletişim, tarihler hep burada.
   "DÜZENLE" yazan satırları yayına almadan önce mutlaka doldurun.
   ========================================================================= */
window.YY = {
  /* ---- Site ---- */
  siteName: "Zül Yükseliş Çalıştayı 2027",
  shortName: "ZÜLÇAL'27",
  /* Sunucu fonksiyonları (api/: mail kutusu, ziyaret sayacı, OrtamMix).
     Site GitHub Pages'te olduğu için kapalı: mailApi false → panel Mail sekmesi webmail'e yönlendirir.
     Fonksiyonlar başka bir sunucuya taşınırsa apiBase'e o adresi yaz, mailApi'yi true yap. */
  apiBase: "",
  mailApi: false,

  siteUrl: "https://www.zulcal.online", // Kendi alan adını bağlarsan değiştir (tools/build.py → SITE ile aynı olmalı)

  /* Başvurular Firebase Firestore'a ("applications" koleksiyonu) kaydedilir.
     (Eski Google Apps Script desteği: endpoint doluysa ve Firebase yoksa kullanılır.) */
  endpoint: "",

  /* ---- Giriş (Firebase Authentication) ----
     Başvuru formları açılmadan önce Google ya da e-posta/şifre ile giriş istenir.
     Firebase Console → Proje ayarları → Genel → "Uygulamalarınız" → Web uygulaması
     → firebaseConfig nesnesini aşağıya yapıştırın. Boş bırakılırsa ÖNİZLEME modunda
     giriş simüle edilir. */
  auth: {
    required: true,
    requireEmailVerification: true, // e-posta/şifre ile kayıt olanlar e-postasını doğrulamadan başvuramaz
    firebase: {
      apiKey: "AIzaSyDm3_usFveVpxXuyLrfpRiq8nqo2IHWzHw",
      authDomain: "zulcal-91078.firebaseapp.com",
      projectId: "zulcal-91078",
      storageBucket: "zulcal-91078.firebasestorage.app",
      messagingSenderId: "257902358147",
      appId: "1:257902358147:web:094c89005c3919aa6035b6",
      measurementId: "G-EZE6Z04XYT"
    },
    /* Yetkili paneli (panel.html) yalnızca Google ile açılır.
       superAdmins: her zaman Genel Koordinasyon (GK) yetkisine sahip hesaplar.
       Diğer yetkilileri GK, panelden "Yetkiler" sekmesinde e-postayla atar.
       Bu listeyi değiştirirsen firestore.rules → isSuper() içini de güncelle. */
    superAdmins: ["fizkall34en@gmail.com"]
  },

  /* ---- Analytics (yalnızca çerez onayı verilirse yüklenir) ---- */
  analytics: {
    ga4: "G-EZE6Z04XYT" // Firebase/Google Analytics ölçüm kimliği
  },

  /* ---- İletişim (site altbilgisi, iletişim bölümü, gizlilik metni) ---- */
  contact: {
    email: "info@zulcal.online",
    instagram: "zulcal27",
    organizer: "Zül Yükseliş Çalıştayı Düzenleme Kurulu", // KVKK veri sorumlusu adı

    /* Etkinlik yeri — doldurulunca adres ve harita otomatik görünür */
    venue: {
      name: "İstanbul Yeni Yüzyıl Üniversitesi",
      address: "",  // DÜZENLE: ör. "Göztepe Mah. Atatürk Cad. No:40, 34810 Beykoz / İstanbul"
      mapQuery: "İstanbul Yeni Yüzyıl Üniversitesi"  // İsteğe bağlı: haritada farklı bir arama gerekiyorsa (boşsa ad + adres kullanılır)
    },

    /* Sorumlular — telefon + WhatsApp butonuyla listelenir. İstediğin kadar ekle. */
    people: [
      // { name: "Ad Soyad", role: "Genel Koordinatör", phone: "+90 5xx xxx xx xx", whatsapp: true },
      // { name: "Ad Soyad", role: "Akademi Sorumlusu", phone: "+90 5xx xxx xx xx", whatsapp: true }
    ]
  },

  /* Etkinlik tarihi (iletişim bölümünde görünür) */
  eventDate: "", // DÜZENLE: ör. "13–14 Mart 2027, Cumartesi–Pazar" — boşsa "Yakında açıklanacak"

  /* ---- İlk yetkili listesi ----
     Süper yetkili (fizkall34en@gmail.com) paneli açtığında, Firestore'da kaydı OLMAYAN
     kişiler bu listeden otomatik eklenir. Var olan yetkiler değiştirilmez; sonradan
     düzenleme / silme panelden (Yetkiler) yapılır. */
  seedRoles: [
    { email: "helenazra685@gmail.com",      name: "Helen Azra Atalay",     role: "GK",     dept: "Genel Koordinasyon", task: "Genel Koordinatör" },
    { email: "yagizboyvat01@gmail.com",     name: "Yağız Boyvat",          role: "GK",     dept: "Genel Koordinasyon", task: "Genel Koordinatör" },
    { email: "6burduf@gmail.com",           name: "Sami Yusuf Aydemir",    role: "KAPTAN", dept: "Akademi" },
    { email: "zeynepmeryy5310@icloud.com",  name: "Zeynep Meryem Köseoğlu", role: "KAPTAN", dept: "Akademi" },
    { email: "niceozcann@gmail.com",        name: "Nice Özcan",            role: "KAPTAN", dept: "Organizasyon" },
    { email: "selimalptekin3450@gmail.com", name: "Selim Alptekin",        role: "KAPTAN", dept: "Güvenlik" },
    { email: "acarzulal0112@gmail.com",     name: "Elif Zülal Acar",       role: "KAPTAN", dept: "Saha" },
    { email: "ibrahimemirdemir1907@gmail.com", name: "İbrahim Emir Demir", role: "KAPTAN", dept: "Saha", task: "Saha Başkanı" },
    { email: "xoelifyilmaz@gmail.com",      name: "Elif Yılmaz",           role: "KAPTAN", dept: "Güvenlik" },
    { email: "dazai6875@gmail.com",         name: "Hanzade Evcil",         role: "KAPTAN", dept: "Halkla İlişkiler (PR)" },
    { email: "zeynepkabatas53@icloud.com",  name: "Zeynep Feyza Kabataş",  role: "KAPTAN", dept: "Halkla İlişkiler (PR)" },
    { email: "pelinarmgn5@gmail.com",       name: "Pelin Armağan",         role: "KAPTAN", dept: "İnsan Kaynakları", task: "İnsan Kaynakları Başkanı" },
    { email: "ranaece1261@gmail.com",       name: "Rana Ece Karamollaoğlu", role: "KAPTAN", dept: "İnsan Kaynakları", task: "İnsan Kaynakları Koordinatörü" },
    { email: "aryagunes0@gmail.com",        name: "Arya Güneş",            role: "KAPTAN", dept: "Press" },
    { email: "laraguler15@gmail.com",       name: "Lara Güler",            role: "KAPTAN", dept: "Press" }
  ],

  /* ---- Yetki yapısı ---- */
  roles: {
    GK: "Genel Koordinasyon",
    KAPTAN: "Departman Başkanı",
    GUVENLIK: "Güvenlik",
    IKRAM: "İkram Personeli",
    YETKILI: "Ekip Üyesi"
  },
  /* Departman yetkilisinin açabileceği paneller ve departmana göre varsayılanlar.
     Kaptan, kendi departmanına yalnızca kendi departmanının varsayılanları + "katilimci" iznini verebilir.
     (firestore.rules içindeki deptPerms() ile aynı tutun.) */
  permissions: { basvuru: "Başvurular", katilimci: "Katılımcı listesi", giris: "Giriş / kod okutma", telsiz: "Telsiz", ikram: "Su & yemek", foto: "Fotoğraflar" },
  deptPerms: {
    "Akademi": ["basvuru"], "Delegasyon": ["basvuru"], "Organizasyon": ["basvuru"], "Halkla İlişkiler (PR)": ["basvuru"],
    "Finans": ["basvuru"], "İnsan Kaynakları": ["basvuru"], "IT": ["basvuru"],
    "Saha": ["basvuru", "telsiz"], "Güvenlik": ["basvuru", "giris", "telsiz"], "İkram": ["ikram"], "Press": ["basvuru", "foto"]
  },
  departments: ["Genel Koordinasyon", "Akademi", "Delegasyon", "Organizasyon", "Saha", "Güvenlik", "İkram", "Halkla İlişkiler (PR)", "Press", "Finans", "İnsan Kaynakları", "IT"],

  /* ---- EKİP ALIMI: başvurulabilen departmanlar ----
     Aday ekip-basvuru.html'de departman seçer; o departmana özel sorular açılır.
     Başvurular ilgili departmanın kaptanına (KAPTAN · aynı departman) ve GK'ya düşer.
     İsim değiştirirsen firestore.rules → applications → ekip departman listesini de güncelle. */
  teamDepartments: [
    {
      id: "organizasyon", name: "Organizasyon", tag: "Mekân · program · lojistik",
      desc: "Mekân, program akışı, lojistik ve etkinlik günü koordinasyonu.",
      questions: [
        { id: "q1", type: "textarea", min: 100, max: 1500, label: "Etkinlik günü program 30 dakika gecikti ve bir salon kullanılamaz hâle geldi. Akışı nasıl yeniden düzenlersin, kimlere nasıl haber verirsin?" }
      ]
    },
    {
      id: "saha", name: "Saha", tag: "Alan düzeni · akış · lojistik",
      desc: "Etkinlik günü salonların ve alanların düzeni, katılımcı yönlendirme, saha iletişimi ve anlık sorunların çözümü.",
      questions: [
        { id: "q1", type: "textarea", min: 100, max: 1500, label: "Oturum başlamak üzere ama salonda ses sistemi çalışmıyor ve katılımcılar koridorda bekliyor. İlk 10 dakikada neler yaparsın?" }
      ]
    },
    {
      id: "guvenlik", name: "Güvenlik", tag: "Giriş kontrolü · kod okutma · güvenlik",
      desc: "Girişte kod okutma ve kimlik kontrolü, katılımcı güvenliği, kayıp eşya ve acil durumlarda koordinasyon.",
      questions: [
        { id: "q1", type: "textarea", min: 100, max: 1500, label: "Girişte kodu okunmayan ve listede adı görünmeyen bir katılımcı içeri girmek için ısrar ediyor. Nasıl davranırsın?" }
      ]
    },
    {
      id: "pr", name: "Halkla İlişkiler (PR)", tag: "Sponsor · kurum · iletişim",
      desc: "Sponsorlar, okullar ve kurumlarla iletişim; çalıştayın dışarıya dönük yüzü.",
      questions: [
        { id: "q1", type: "textarea", min: 100, max: 1500, label: "Çalıştaya sponsor ya da iş birliği için bir kuruma ilk mesajını nasıl yazarsın? Kısa bir örnek yaz." }
      ]
    },
    {
      id: "press", name: "Press", tag: "Kamera · fotoğraf · video çekimi",
      desc: "Çalıştay boyunca fotoğraf ve video çekimi; oturumların, anların ve ekibin kayda alınması.",
      questions: [
        { id: "q1", type: "textarea", min: 100, max: 1500, label: "Hangi kamera / ekipmanla çekim yapıyorsun? Kalabalık ve loş bir salonda konuşmacıyı ve salonu çekerken nelere dikkat edersin?" },
        { id: "q2", type: "url", required: false, label: "Çektiğin fotoğraf / videolardan örnekler (portfolyo, Instagram, Drive linki)", help: "İsteğe bağlı ama çok faydalı." }
      ]
    },
    {
      id: "finans", name: "Finans", tag: "Bütçe · sponsorluk · harcama",
      desc: "Bütçe planlama, sponsorluk gelirleri ve harcama takibi.",
      questions: [
        { id: "q1", type: "textarea", min: 100, max: 1500, label: "Sınırlı bir bütçeyle ikram, basılı materyal ve dekor arasında nasıl önceliklendirme yaparsın? Harcamaları nasıl takip edersin?" }
      ]
    },
    {
      id: "ik", name: "İnsan Kaynakları", tag: "Ekip · görev · motivasyon",
      desc: "Ekip alımları, görev dağılımı, ekip içi iletişim ve motivasyon.",
      questions: [
        { id: "q1", type: "textarea", min: 100, max: 1500, label: "Ekipte görevini aksatan ve diğer üyelerle sürtüşme yaşayan bir arkadaşla nasıl bir görüşme yaparsın?" }
      ]
    },
    {
      id: "it", name: "IT", tag: "Site · yazılım · tasarım",
      desc: "Web sitesi, başvuru sistemi ve teknik destek ya da afiş, sosyal medya görselleri ve tasarım.",
      questions: [],
      /* IT içinde alan seçimi: seçilen alana göre sorular değişir */
      trackLabel: "IT'de hangi alanda yer almak istiyorsun?",
      tracks: [
        {
          id: "site", name: "Site / Yazılım", desc: "Web sitesi, başvuru sistemi, saha uygulaması ve etkinlik günü teknik destek.",
          questions: [
            { id: "q1", type: "textarea", min: 100, max: 1500, label: "Hangi web teknolojilerini biliyorsun (HTML/CSS/JS, bir framework, Firebase vb.)? Daha önce yaptığın bir site ya da projeyi kısaca anlat." },
            { id: "q2", type: "url", required: false, label: "Projelerinden örnek (GitHub, yayındaki site vb.)", help: "İsteğe bağlı ama çok faydalı." }
          ]
        },
        {
          id: "tasarim", name: "Tasarım", desc: "Afiş, sosyal medya görselleri, hikâye şablonları ve çalıştayın görsel kimliği.",
          questions: [
            { id: "q1", type: "textarea", min: 100, max: 1500, label: "Hangi tasarım araçlarını kullanıyorsun (Figma, Canva, Photoshop, Illustrator vb.)? Bir duyuru afişi hazırlarken nasıl bir süreç izlersin?" },
            { id: "q2", type: "url", required: false, label: "Tasarımlarından örnekler (portfolyo, Behance, Instagram, Drive linki)", help: "İsteğe bağlı ama çok faydalı." }
          ]
        }
      ]
    }
  ],

  /* ---- Varsayılan etkinlik ayarları ----
     Canlıdaki değerler Firestore'da settings/event belgesindedir ve GK tarafından
     panelden (Ayarlar sekmesi) değiştirilir. Belge yoksa bu değerler kullanılır. */
  defaults: {
    apps: { moderator: false, akas: false, ekip: true, delege: false },   // başvuru türlerini aç / kapat
    showCommittees: false,   // komiteler belli olunca true yap                                    // komite bölümü (delege açıkken her zaman görünür)
    quota: { su: 3, yemek: 2 },                              // kişi başı kota
    stock: { su: 0, yemek: 0 },                              // toplam stok (0 = takip etme)
    sessions: [{ id: "a1", name: "1. Oturum" }, { id: "a2", name: "2. Oturum" }, { id: "a3", name: "3. Oturum" }],
    kitItems: [{ id: "zarf", name: "Zarf" }, { id: "materyal", name: "Materyal" }, { id: "yaka", name: "Yaka kartı" }],
    photoDays: ["1. Gün", "2. Gün"],
    specialDays: []                                         // [{ date: "03-14", title: "Pi Günü" }]
  },

  /* ---- "Çok yakında" modu ----
     ekip: true iken ekip başvuru formu açılmaz; sitedeki tüm "Başvur" butonları "Çok yakında" olur.
     Başvuruları açmak için false yap. */
  soon: { ekip: false },

  /* ---- Başvuru tarihleri ---- */
  applicationsOpen: true,
  deadline: "", // DÜZENLE: "2027-01-15T23:59:00+03:00" — boşsa geri sayım gösterilmez

  timeline: [
    { title: "Başvurular", text: "Ekip başvuruları açık: departmanını seç, kendini anlat.", date: "Şimdi" },
    { title: "Değerlendirme", text: "Her departman kendi başvurularını okur ve değerlendirir.", date: "Başvuru kapanışından sonra" },
    { title: "Mülakat", text: "Ön elemeyi geçen adaylarla kısa bir görüşme yapılır.", date: "Duyurulacak" },
    { title: "Sonuçlar", text: "Sonuçlar e-posta ile bildirilir.", date: "Duyurulacak" }
  ],

  /* ---- KOMİTELER ----
     Her komitenin kendi soruları var. Moderatör adayı hangi komiteyi seçerse
     o komitenin soruları açılır. "case" alanı soruların üstünde vaka metni gösterir.
     type: "textarea" | "text" | "url" | "select" | "radio"
     min/max: karakter sınırı  */
  /* DÜZENLE: Zül'ün komiteleri henüz belli değil. Aşağıdakiler YER TUTUCU;
     gerçek komiteleri yazınca defaults.showCommittees ve apps.moderator/akas'ı true yap. */
  committees: [
    { id: "komite-1", name: "Komite 1", duality: ["Gelenek", "Postmodern"], desc: "Komite açıklaması yakında.",
      questions: [
        { id: "k1", type: "textarea", min: 300, max: 2500, label: "Bu komitenin konusunu kendi bakış açınla yorumla.", help: "Yer tutucu soru — komite belli olunca değiştir." },
        { id: "k2", type: "textarea", min: 200, max: 1500, label: "Bu komitede oturumu nasıl kurgulardın?" }
      ] },
    { id: "komite-2", name: "Komite 2", duality: ["Bilgi", "Deneyim"], desc: "Komite açıklaması yakında.",
      questions: [
        { id: "k1", type: "textarea", min: 300, max: 2500, label: "Bu komitenin konusunu kendi bakış açınla yorumla." },
        { id: "k2", type: "textarea", min: 200, max: 1500, label: "Bu komitede oturumu nasıl kurgulardın?" }
      ] },
    { id: "kriz", name: "Kriz", crisis: true, duality: ["Kaos", "Karar"], desc: "Kriz komitesi — senaryo yakında.",
      questions: [
        { id: "o1", type: "textarea", min: 300, max: 2500, label: "Bir kriz komitesinin ilk oturumunu nasıl açardın? İlk üç kriz güncellemeni yaz." }
      ] }
  ],

  /* Her moderatör adayına, seçtiği komiteden bağımsız olarak sorulan ortak soru
     (temayla bağlantılı komite metni / gündem önerisi). */
  committeeCommonQuestion: {
    id: "tema", type: "textarea", min: 300, max: 2000,
    label: "Zül Yükseliş: geleneksel çalıştayı postmodern bir yaklaşımla yeniden yorumluyoruz. Seçtiğin komite için bu yaklaşıma uygun bir gündem maddesi (kriz komitelerinde bir kriz başlığı) öner ve kısa bir tanıtım metni yaz.",
    help: "Gündem başlığı + 1–2 paragraf tanıtım. Bu metin komite rehberinin girişi olabilecek nitelikte olmalı."
  },

  grades: ["9. sınıf", "10. sınıf", "11. sınıf", "12. sınıf", "Mezun / Hazırlık", "Üniversite 1", "Üniversite 2", "Üniversite 3", "Üniversite 4+", "Diğer"],
  heardFrom: ["Instagram", "Okulum / kulübüm", "Arkadaş tavsiyesi", "Daha önceki çalıştaylar", "Diğer"]
};
