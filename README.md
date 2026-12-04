# Zül Yükseliş Çalıştayı 2027 · ZÜLÇAL'27

YVYÇAL'27 sitesinin altyapısıyla kuruldu: aynı modüller (ekip/moderatör/AKAS/delege başvuruları, dijital kimlik, 8 haneli görsel kod, yetkili paneli, saha işlemleri, fotoğraflar + yüz eşleştirme, ekip & takvim, Noel Ağacı, mail kutusu, ziyaret istatistikleri, PWA). Tema Zül'e göre: gökyüzü, karlı zirve, tahta tabelalar, Baloo 2 + Nunito. Oyun bölümü çıkarıldı.

## Yayına almadan önce (DÜZENLE)
1. **Yeni Firebase projesi aç** (YVYÇAL projesini kullanma). Authentication → Google + E-posta/Şifre, Firestore'u aç. Web uygulamasının `firebaseConfig` değerlerini `assets/js/config.js → auth.firebase` içine yapıştır. Boşken site önizleme modunda çalışır.
2. `firestore.rules` dosyasının tamamını yeni projenin Firestore → Rules kısmına yapıştırıp **Publish** et.
3. **Komiteler:** `config.js → committees` şu an YER TUTUCU. Gerçek komiteleri yazınca `defaults.showCommittees: true` ve `defaults.apps.moderator/akas: true` yap (ya da panel → Ayarlar'dan aç).
4. **Alan adı:** varsayılan `zulcal27.vercel.app`. Başka alan adı bağlarsan `config.js → siteUrl` ve `tools/build.py → SITE` değiştir, sonra `python3 tools/build.py`.
5. **İletişim:** `config.js → contact.email`, `venue`, `people`, `eventDate`.
6. **Vercel ortam değişkenleri** (sunucu fonksiyonları için): `FIREBASE_API_KEY`, `FIREBASE_PROJECT_ID`, `VISIT_KEY` (firestore.rules → visits içindeki anahtarla aynı), mail kutusu için `MAIL_USER` / `MAIL_PASS`.
7. Analytics istersen `config.js → analytics.ga4`.
8. Logo: `assets/img/logo.png` (800×800) ve `logo-400-v2.*` özgün yeniden çizim; elindeki yüksek çözünürlüklü logoyla değiştirebilirsin.

- **Instagram linki:** `https://zulcal27.vercel.app/basvur/` — Instagram/TikTok gibi uygulama içi tarayıcılardan geleni Chrome (Android, `intent://`) ya da Safari'ye (iOS, `x-safari-https://`) aktarır, normal tarayıcıda doğrudan `ekip-basvuru.html`'e gider. `?departman=it` gibi parametreleri taşır.
- **Noel Ağacı (`agac.html`):** Google ile giren herkes kendi ağacını (isim, renk, tepe süsü) oluşturur ve `agac.html?t=<uid>` linkini paylaşır. Ziyaretçiler giriş yapmadan süs seçip mesaj bırakır. Süsler (`trees/{uid}/ornaments`) herkese açık, mesaj metinleri (`trees/{uid}/notes`) yalnızca ağacın sahibi tarafından ve **1 Ocak 2027 00:00 (TR)**'den sonra okunabilir (kurallarda zorunlu). Sahip istemediği mesajı silebilir. Görseller özgün SVG.
