#!/usr/bin/env python3
"""Sayfaları ortak şablondan üretir: site/*.html, sitemap.xml, robots.txt, manifest."""
import json, datetime, pathlib

ROOT = pathlib.Path(__file__).resolve().parent.parent
SITE = "https://zulcal27.vercel.app"  # DÜZENLE: kendi alan adın   # config.js'teki siteUrl ile aynı olmalı
NAME = "Zül Yükseliş Çalıştayı 2027"
TODAY = datetime.date.today().isoformat()
FONTS = ('<link rel="preload" href="{root}assets/fonts/baloo-2-latin-800-normal.woff2" as="font" type="font/woff2" crossorigin>'
         '<link rel="stylesheet" href="{root}assets/css/fonts.css">')

def head(path, title, desc, root="", noindex=False, extra=""):
    _st = pathlib.Path(path).stem
    og = f"assets/img/og/{_st}.jpg?v=1" if (ROOT / "assets/img/og" / f"{_st}.jpg").exists() else "og-image.jpg?v=2"
    og_alt = f"{title} — Zül Yükseliş Çalıştayı 2027" if og.startswith("assets") else "Zül Yükseliş Çalıştayı logosu, gökyüzü ve karlı zirve önünde Geliyoruz yazısı"
    url = SITE + "/" + (path if path != "index.html" else "")
    return f"""<!DOCTYPE html>
<html lang="tr" data-root="{root}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>{title}</title>
<meta name="description" content="{desc}">
{'<meta name="robots" content="noindex, follow">' if noindex else '<meta name="robots" content="index, follow">'}
<link rel="canonical" href="{url}">
<meta name="theme-color" content="#0a2440">
<meta property="og:type" content="website">
<meta property="og:locale" content="tr_TR">
<meta property="og:site_name" content="{NAME}">
<meta property="og:title" content="{title}">
<meta property="og:description" content="{desc}">
<meta property="og:url" content="{url}">
<meta property="og:image" content="{SITE}/{og}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="{og_alt}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="{title}">
<meta name="twitter:description" content="{desc}">
<meta name="twitter:image" content="{SITE}/{og}">
<link rel="icon" href="{root}favicon.ico?v=2" sizes="48x48">
<link rel="icon" type="image/png" sizes="32x32" href="{root}favicon-32-v2.png">
<link rel="icon" type="image/png" sizes="16x16" href="{root}favicon-16-v2.png">
<link rel="apple-touch-icon" href="{root}apple-touch-icon-v2.png">
<link rel="manifest" href="{root}site.webmanifest">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
<meta name="apple-mobile-web-app-title" content="ZÜLÇAL'27">
<meta name="application-name" content="ZÜLÇAL'27">
{FONTS.replace('{root}', root)}
<link rel="stylesheet" href="{root}assets/css/style.css">
{extra}
</head>"""

def header(root="", active=""):
    def a(href, label, key):
        cur = ' aria-current="page"' if key == active else ""
        return f'<a href="{root}{href}"{cur}>{label}</a>'
    return f"""<a class="skip" href="#main">İçeriğe geç</a>
<div class="loader" aria-hidden="true"><div><div class="loader-mark"></div><p>yükleniyor</p></div></div>
<header class="top">
  <a class="brand" href="{root}index.html" aria-label="{NAME} ana sayfa"><img src="{root}assets/img/logo-zul.webp" alt="" width="56" height="40">zülçal'27</a>
  <button class="nav-toggle" aria-expanded="false" aria-controls="site-nav">Menü</button>
  <nav class="nav" id="site-nav" aria-label="Ana menü">
    <a href="{root}index.html#vizyon" data-track="nav_vizyon">Vizyon & Misyon</a>
    <a href="{root}komiteler.html" data-show="committees"{' aria-current="page"' if active=="komiteler" else ""}>Komiteler</a>
    {a("agac.html", "Noel Ağacı", "agac")}
    {a("ekip.html", "Ekip", "ekip")}
    {a("fotograflar.html", "Fotoğraflar", "foto")}
    <button type="button" class="nav-install install-open" hidden>📲 Uygulamayı yükle</button>
    <a class="btn sm ghost" href="{root}kimlik.html" data-track="nav_kimlik">Kimliğim</a>
    <a class="btn sm" href="{root}ekip-basvuru.html" data-track="nav_basvur">Başvur</a>
  </nav>
</header>"""

def footer(root=""):
    return f"""<footer class="foot">
  <div class="wrap foot-grid">
    <div class="foot-brand">
      <a class="brand" href="{root}index.html"><img src="{root}assets/img/logo-zul.webp" alt="" width="70" height="50" loading="lazy"><span>Zül Yükseliş<br><em>Çalıştayı'27</em></span></a>
      <p>Geleneksel çalıştay anlayışını postmodern bir yaklaşımla yeniden yorumluyoruz. Yeni nesil bir çalıştay kültürü.</p>
    </div>
    <nav aria-label="Keşfet"><h3>Keşfet</h3>
      <a href="{root}index.html#vizyon">Vizyon & Misyon</a><a href="{root}komiteler.html" data-show="committees">Komiteler</a><a href="{root}ekip.html">Ekip & Takvim</a><a href="{root}fotograflar.html">Fotoğraflar</a><a href="{root}index.html#sss">SSS</a><a href="{root}index.html#iletisim">İletişim</a>
    </nav>
    <nav aria-label="Hesap"><h3>Hesap</h3>
      <a href="{root}kimlik.html">Dijital kimliğim</a><a href="{root}delege.html" data-app-link="delege">Delege başvurusu</a><a href="{root}agac.html">Noel Ağacı</a><a href="#" class="install-open">Uygulama olarak ekle</a>
    </nav>
    <nav aria-label="Yasal"><h3>Yasal</h3>
      <a href="{root}gizlilik.html">Gizlilik Politikası & KVKK</a><a href="{root}kosullar.html">Kullanım Koşulları</a><a href="{root}sorumluluk.html">Bumper Media Sorumluluk Sınırı</a><a href="#" onclick="YYresetCookies();return false;">Çerez Ayarları</a>
    </nav>
  </div>
  <div class="wrap foot-bar">
    <span>© <span data-yy-year></span> Zül Yükseliş Çalıştayı</span><span aria-hidden="true">·</span><span>#zülyükseliş</span><span aria-hidden="true">·</span><a data-yy-box data-yy-href="instagram" href="#" target="_blank" rel="noopener"><span data-yy="instagram"></span></a><span aria-hidden="true">·</span><a data-yy-box data-yy-href="email" href="#"><span data-yy="email"></span></a>
    <span aria-hidden="true">·</span><span class="foot-partner">Dijital çözüm ortağı <a href="https://www.bumperapi.online/" target="_blank" rel="noopener"><img src="{root}assets/img/bumpermedia.png" alt="" width="18" height="18">BumperMedia ↗</a></span>
    <button type="button" class="foot-admin install-open" hidden>📲 Uygulamayı yükle</button>
    <a class="foot-admin" href="{root}panel.html" rel="nofollow">🔒 Yetkili</a>
  </div>
</footer>"""

SCRIPTS = lambda root="", extra="": f'<script src="{root}assets/js/config.js"></script>\n<script src="{root}assets/js/fb.js"></script>\n<script src="{root}assets/js/main.js"></script>' + extra.replace('\n<script src="assets/js/fb.js"></script>', '')

def page(path, title, desc, body, cls="", root="", noindex=False, active="", scripts_extra="", head_extra=""):
    html = head(path, title, desc, root, noindex, head_extra) + f'\n<body class="{cls}">\n' + header(root, active) + "\n" + body + "\n" + footer(root) + "\n" + SCRIPTS(root, scripts_extra) + "\n</body>\n</html>\n"
    (ROOT / path).write_text(html, encoding="utf-8")

# ---------------- index ----------------
JSONLD = {
  "@context": "https://schema.org", "@type": "Event", "name": NAME,
  "description": "Geleneksel çalıştay anlayışını postmodern bir yaklaşımla yeniden yorumlayan Zül Yükseliş Çalıştayı. Ekip başvuruları açık.",
  "eventStatus": "https://schema.org/EventScheduled", "image": [SITE + "/og-image.jpg"],
  "organizer": {"@type": "Organization", "name": "Zül Yükseliş Çalıştayı", "url": SITE},
  "startDate": "2027"
}
index_body = f"""<main id="main">
<section class="hero z-hero" aria-labelledby="hero-title">
  <div class="z-hero-in">
    <div class="status-pill"><i></i> Ekip başvuruları açık</div>
    <img class="z-logo" src="assets/img/logo-zul.webp" alt="Zül Yükseliş Çalıştayı logosu: turuncu-sarı oval içinde Yükseliş, zül, Çalıştayı yazısı" width="800" height="567" fetchpriority="high">
    <h1 id="hero-title" class="z-title">Geliyoruz!</h1>
    <p class="z-sub">Yeni nesil bir çalıştay kültürü · <b>2027</b></p>
    <div class="cta-row">
      <a class="btn big" href="ekip-basvuru.html" data-track="hero_ekip">Ekibe katıl <span class="arrow">→</span></a>
      <a class="btn big" href="delege.html" data-track="hero_delege" data-app="delege" hidden>Delege ol <span class="arrow">→</span></a>
      <a class="btn ghost big" href="#vizyon" data-track="hero_vizyon">Bizi tanı</a>
    </div>
    <div class="countdown" id="countdown" aria-live="polite"></div>
  </div>
</section>

<nav class="sec-nav" id="sec-nav" aria-label="Sayfa içi bölümler"><div class="sec-nav-in">
  <a href="#vizyon">Vizyon & Misyon</a><a href="#basvuru">Ekip</a><a href="#surec">Süreç</a><a href="#sss">SSS</a><a href="#iletisim">İletişim</a>
</div></nav>

<div class="z-ribbon" aria-label="Çalıştayın dört ayağı"><div class="z-ribbon-track">
  <span>Eğlence</span><i>✦</i><span>Sosyal etkileşim</span><i>✦</i><span>Özgür düşünce</span><i>✦</i><span>Bireysel deneyim</span><i>✦</i>
  <span aria-hidden="true">Eğlence</span><i>✦</i><span aria-hidden="true">Sosyal etkileşim</span><i>✦</i><span aria-hidden="true">Özgür düşünce</span><i>✦</i><span aria-hidden="true">Bireysel deneyim</span><i>✦</i>
</div></div>

<section class="section dark z-intro" aria-labelledby="intro-title">
  <div class="wrap z-intro-in">
    <div class="reveal">
      <p class="eyebrow">Zül Yükseliş Çalıştayı</p>
      <h2 id="intro-title">Çalıştay ama <span class="script">sıkıcı değil.</span></h2>
      <p class="intro">Öğrenmeyi yalnızca akademik tartışmalara sıkıştırmıyoruz. Eğlenceyi, sosyal etkileşimi, özgür düşünceyi ve bireysel deneyimi aynı masaya koyuyoruz. Zirveye birlikte tırmanacağımız ekibi arıyoruz.</p>
    </div>
    <ul class="z-pillars reveal">
      <li><b>01</b><span>Eğlence</span><small>Öğrenirken keyif al</small></li>
      <li><b>02</b><span>Etkileşim</span><small>Yeni bağlar kur</small></li>
      <li><b>03</b><span>Özgür düşünce</span><small>Sorgula, tartış</small></li>
      <li><b>04</b><span>Deneyim</span><small>Kendini keşfet</small></li>
    </ul>
  </div>
</section>

<section class="section dark vm z-sky" id="vizyon" aria-labelledby="vm-title">
  <div class="wrap">
    <p class="eyebrow reveal">Biz kimiz</p>
    <h2 id="vm-title" class="reveal">Vizyon <span class="script">&amp;</span> Misyon</h2>
    <div class="sign-grid">
      <article class="sign reveal" aria-labelledby="vz-h">
        <div class="sign-board"><div class="sign-in">
          <h3 id="vz-h">VİZYON</h3><div class="sign-dots" aria-hidden="true"><i></i><i></i><i></i></div>
          <p>Vizyonumuz, postmodernizmin kullanımını geleneksel çalıştaylardan bağımsız kılacak belki de <b>bir devrim niteliğinde bir çalıştay</b> yaratmaktır. Toplumun çoğulcu, dogmatik ve statükocu düşünce yapısının değişmesini ve yerine postmodern, sorgulayıcı ve refleksif bilgiyi ön plana atmak ve gençlerin, temel sorunlarından biri olan çekingenlik ve anksiyete olgularını kırmasına öncülük etmek, sosyalleşmelerine vesile olmak ve bir bakıma <b>jenerasyonumuzun kalkınmasına</b> biraz olsun katkı sağlayabilmiş olmaktır.</p>
        </div></div>
        <span class="sign-post l" aria-hidden="true"></span><span class="sign-post r" aria-hidden="true"></span>
      </article>
      <article class="sign reveal" aria-labelledby="ms-h">
        <div class="sign-board"><div class="sign-in">
          <h3 id="ms-h">MİSYON</h3><div class="sign-dots" aria-hidden="true"><i></i><i></i><i></i></div>
          <p>Misyonumuz, geleneksel çalıştay anlayışını postmodern bir yaklaşımla yeniden yorumlayarak öğrenmeyi yalnızca akademik tartışmalarla sınırlamayan; <b>eğlenceyi, sosyal etkileşimi, özgür düşünceyi</b> ve bireysel deneyimi bir araya getiren bir ortam yaratmak. Gençlerin sadece bilgi edindiği değil, kendilerini keşfettiği, farklı bakış açılarıyla karşılaştığı, bağlar kurduğu ve öğrenme sürecinin bir parçası olmaktan keyif aldığı <b>yeni nesil bir çalıştay kültürü</b> oluşturmak.</p>
        </div></div>
        <span class="sign-post l" aria-hidden="true"></span><span class="sign-post r" aria-hidden="true"></span>
      </article>
    </div>
  </div>
</section>

<section class="section dark recruit z-cream" id="basvuru" aria-labelledby="bas-title">
  <div class="wrap">
    <div class="recruit-head reveal">
      <p class="eyebrow">Ekip · 2027</p>
      <h2 id="bas-title" class="recruit-title">Ekip başvurularımız <span class="script">açıldı!</span></h2>
      <p class="intro">Zül Yükseliş Çalıştayı'nı birlikte kuralım. Departmanını seç, deneyimlerini ve motivasyonunu anlat; seçimler bu yanıtlara göre yapılacak.</p>
    </div>
    <div class="dept-grid" id="dept-grid"></div>
    <div class="recruit-cta reveal"><a class="btn recruit-btn" href="ekip-basvuru.html" data-track="recruit_ekip">Ekip başvurusu <span class="arrow">→</span></a>
      <p class="muted">Organizasyon, Saha & Güvenlik, PR, Press, Finans, İnsan Kaynakları, IT: departmanını formun içinde seçersin.</p></div>
    <p class="recruit-foot reveal" data-app="delege" hidden>Delege olarak katılmak mı istiyorsun? <a href="delege.html" data-track="recruit_delege">Delege başvurusu →</a></p>
  </div>
</section>

<section class="section dark z-grass" id="surec" aria-labelledby="sur-title">
  <div class="wrap">
    <p class="eyebrow reveal">Süreç</p>
    <h2 id="sur-title" class="reveal">Başvurudan sonra ne olur?</h2>
    <ol class="timeline" id="timeline"></ol>
  </div>
</section>

<section class="section dark z-cream" id="sss" aria-labelledby="sss-title">
  <div class="wrap">
    <p class="eyebrow reveal">SSS</p>
    <h2 id="sss-title" class="reveal">Sık sorulanlar</h2>
    <div class="faq reveal">
      <details><summary>Hangi departmanlara başvurabilirim?</summary><p>Organizasyon, Saha & Güvenlik, Halkla İlişkiler (PR), Press, Finans, İnsan Kaynakları ve IT. Her departman için ayrı başvuru yapabilirsin; değerlendirme departman bazında yapılır. Akademi (moderatör, AKAS) başvuruları komiteler açıklanınca açılacak.</p></details>
      <details><summary>Daha önce hiç bir ekipte görev almadım, başvurabilir miyim?</summary><p>Elbette. Deneyim avantajdır ama motivasyonun ve sorulara verdiğin yanıtlar daha çok önem taşır.</p></details>
      <details><summary>Yanıtlarımda kaynak ya da yapay zekâ kullanabilir miyim?</summary><p>Kaynak kullanabilirsin. Ancak yanıtların kendi cümlelerin olmalı; kopyala-yapıştır ya da tamamen yapay zekâ ile üretilmiş metinler değerlendirme dışı kalır.</p></details>
      <details><summary>Formu yarıda bırakırsam ne olur?</summary><p>Yazdıkların aynı cihaz ve tarayıcıda otomatik olarak taslak olarak saklanır. Sayfaya geri döndüğünde kaldığın yerden devam edebilirsin.</p></details>
      <details><summary>Sonuçlar nasıl açıklanacak?</summary><p>Tüm adaylara başvuruda verdikleri e-posta adresinden dönüş yapılır. Gerekli görülen adaylarla kısa bir mülakat gerçekleştirilir.</p></details>
    </div>
  </div>
</section>

<section class="section dark z-sky" id="iletisim" aria-labelledby="ilt-title">
  <div class="wrap">
    <p class="eyebrow reveal">İletişim</p>
    <h2 id="ilt-title" class="reveal">Zirvede <em>buluşalım</em></h2>
    <div class="contact-rich reveal">
      <ul class="c-list" id="contact-list" aria-label="İletişim bilgileri"></ul>
      <div class="c-map" id="contact-map"></div>
    </div>
  </div>
</section>
</main>
"""
index_extra_js = ""
page("index.html", f"{NAME} · Ekip Başvuruları Açıldı",
     "Zül Yükseliş Çalıştayı 2027 ekip başvuruları açıldı: Akademi (moderatör, AKAS), Organizasyon, Saha & Güvenlik, PR, Press, Finans, İnsan Kaynakları ve IT departmanları.",
     index_body, cls="page-home", scripts_extra=index_extra_js,
     head_extra=f'<script type="application/ld+json">{json.dumps(JSONLD, ensure_ascii=False)}</script>')

KOMSEC = """<section class="section dark" id="komiteler" aria-labelledby="kom-title" data-show="committees">
  <div class="wrap">
    <p class="eyebrow reveal">Komiteler</p>
    <h2 id="kom-title" class="reveal"><span data-committee-count>7</span> komite</h2>
    <p class="intro reveal">Her komitenin kendi konusu ve soruları var; moderatör başvurusunda sorular seçtiğin komiteye göre değişir.</p>
    <div class="grid" id="committee-grid"></div>
  </div>
</section>
"""
# ---------------- formlar ----------------
def form_page(path, kind, title, h1, lead, desc, eyebrow="Akademi Başvurusu · 2027"):
    body = f"""<main id="main" class="form-shell">
  <div class="form-head">
    <p class="eyebrow">{eyebrow}</p>
    <h1>{h1}</h1>
    <p>{lead}</p>
  </div>
  <div id="auth-gate" aria-live="polite"></div>
  <form id="app-form" data-form="{kind}" novalidate aria-label="{title}">
    <div class="panel" style="text-align:center;padding:50px"><div class="loader-mark" style="margin:0 auto 16px"></div><p class="muted">Form yükleniyor…</p><noscript><p>Formu kullanmak için JavaScript gerekiyor.</p></noscript></div>
  </form>
</main>
<div class="sending" role="status" aria-live="assertive"><div><div class="loader-mark"></div><p style="margin-top:20px;letter-spacing:.2em;text-transform:uppercase;font-size:.78rem;color:var(--mist)">Başvurun gönderiliyor…</p><p class="muted" style="font-size:.85rem">Lütfen sayfayı kapatma.</p></div></div>"""
    page(path, title, desc, body, cls="page-form", active="akademi", scripts_extra='\n<script src="assets/js/yycode.js"></script>\n<script src="assets/js/fb.js"></script>\n<script src="assets/js/auth.js"></script>\n<script src="assets/js/form.js"></script>')

form_page("moderator.html", "moderator", f"Moderatör Başvurusu · {NAME}", "Moderatör <em style='font-weight:400'>Başvurusu</em>",
          "Dört adım, yaklaşık 30–45 dakika. Seçtiğin komiteye özel soruları yanıtlayacaksın; yazdıkların otomatik olarak taslak kaydedilir.",
          "Zül Yükseliş Çalıştayı 2027 moderatör başvuru formu: komite seçimi, deneyim ve seçtiğin komiteye özel vaka soruları.")
form_page("akas.html", "akas", f"AKAS Başvurusu · {NAME}", "AKAS <em style='font-weight:400'>Başvurusu</em>",
          "Akademik asistan olmak için motivasyonun yeterli. Deneyimin varsa bir rapor örneğini de görmek isteriz. Yaklaşık 15 dakika.",
          "Zül Yükseliş Çalıştayı 2027 akademik asistan (AKAS) başvuru formu: iletişim bilgileri, motivasyon mektubu ve rapor örneği.")

form_page("delege.html", "delege", f"Delege Başvurusu · {NAME}", "Delege <em style='font-weight:400'>Başvurusu</em>",
          "Komiteni seç, kendini kısaca anlat. Başvurun tamamlanınca 8 haneli Zül kodun ve dijital kimliğin hazır olur. Yaklaşık 10 dakika.",
          "Zül Yükseliş Çalıştayı 2027 delege başvuru formu: komite tercihi ve kısa tanıtım.",
          eyebrow="Delege Başvurusu · 2027")

form_page("ekip-basvuru.html", "ekip", f"Ekip Başvurusu · {NAME}", "Ekip <em style='font-weight:400'>Başvurusu</em>",
          "Ekibimize katıl: departmanını seç, deneyimlerini ve motivasyonunu anlat. Yaklaşık 10 dakika; yazdıkların otomatik taslak kaydedilir.",
          "Zül Yükseliş Çalıştayı 2027 ekip alımı: Organizasyon, Saha & Güvenlik, Halkla İlişkiler (PR), Press, Finans, İnsan Kaynakları ve IT departmanları.",
          eyebrow="Ekip Başvurusu · 2027")

# ---------------- komiteler ----------------
kom_body = """<main id="main">
""" + KOMSEC.replace('<section class="section dark" id="komiteler"', '<section class="section dark kom-page" id="komiteler"').replace('<h2 id="kom-title"', '<h1 id="kom-title"').replace('</span> komite</h2>', '</span> komite</h1>') + """
<section class="section dark" aria-label="Başvuru"><div class="wrap" style="text-align:center">
  <p class="intro reveal" style="margin:0 auto 18px">Komitelerde görev almak istersen Akademi ekibine başvurabilirsin.</p>
  <div class="cta-row" style="justify-content:center"><a class="btn" href="ekip-basvuru.html">Ekip başvurusu <span class="arrow">→</span></a><a class="btn ghost" href="delege.html" data-app="delege" hidden>Delege başvurusu</a></div>
</div></section>
</main>"""
page("komiteler.html", f"Komiteler · {NAME}", "Zül Yükseliş Çalıştayı 2027 komiteleri ve konuları.", kom_body, cls="page-home page-kom", active="komiteler")

# ---------------- Noel Ağacı ----------------
agac_body = """<main id="main" class="tree-page"><section class="section dark"><div class="wrap"><div id="tree-app" aria-live="polite"></div></div></section></main>"""
page("agac.html", f"Noel Ağacı · {NAME}", "Kendi Noel ağacını oluştur, linkini paylaş; arkadaşların süs ve mesaj bıraksın. Mesajlar 1 Ocak 2027'de açılır.", agac_body, cls="page-tree", active="agac", scripts_extra='\n<script src="assets/js/agac.js"></script>')

# ---------------- teşekkürler ----------------
thanks = """<main id="main" class="center-page">
  <div>
    <img src="assets/img/logo-400-v2.webp" alt="" width="120" height="120" style="margin:0 auto 10px;border-radius:50%;width:120px">
    <p class="eyebrow">Başvurun alındı</p>
    <h1>Teşekkürler.</h1>
    <p id="thanks-text">Başvurunu aldık. Akademi kurulu tüm başvuruları dikkatle okuyacak; sonuçları e-posta adresine göndereceğiz.</p>
    <div class="ref" id="ref" hidden></div>
    <div class="thanks-code" id="thanks-code" hidden><div class="tc-svg"></div><p><b>Zül kodun hazır.</b> Alana girişte, su ve yemek dağıtımında bu kodu okutacaksın.</p><a class="btn" href="kimlik.html">Dijital kimliğimi aç</a></div>
    <p class="muted" id="demo-note" hidden style="font-size:.85rem">Not: Site önizleme modunda olduğu için bu başvuru yalnızca bu tarayıcıda saklandı.</p>
    <div class="cta-row"><a class="btn" href="index.html">Ana sayfaya dön</a><a class="btn ghost" id="other" href="akas.html">AKAS'a da başvur</a></div>
  </div>
</main>
<script>
(function(){var p=new URLSearchParams(location.search),t=p.get("tur"),r=p.get("ref");
 if(r){var e=document.getElementById("ref");e.hidden=false;e.textContent="Başvuru numaran: "+r;}
 if(p.get("demo"))document.getElementById("demo-note").hidden=false;
 var o=document.getElementById("other"); if(t==="akas"){o.href="moderator.html";o.textContent="Moderatörlüğe de başvur";}
 if(t==="moderator")document.getElementById("thanks-text").textContent="Moderatör başvurunu aldık. Komite sorularına verdiğin yanıtlar kurulumuz tarafından okunacak; sonuçları e-posta adresine göndereceğiz.";
 if(t==="ekip"){document.getElementById("thanks-text").textContent="Ekip başvurunu aldık. Departman başkanı başvurunu okuyacak; kısa bir tanışma görüşmesi için e-posta adresine dönüş yapılacak.";o.href="ekip.html";o.textContent="Ekibi tanı";}
 if(t==="delege"){document.getElementById("thanks-text").textContent="Delege başvurunu aldık. Komite yerleşimin ve sonraki adımlar e-posta adresine gönderilecek.";o.href="komiteler.html";o.textContent="Komiteleri incele";}
 var k=p.get("kod"); if(k&&window.YYCode&&YYCode.isValid(k)){var b=document.getElementById("thanks-code");b.hidden=false;b.querySelector(".tc-svg").innerHTML=YYCode.svg(k,{size:180})+'<div class="tc-num">'+YYCode.format(k)+'</div>';}
})();
</script>"""
page("tesekkurler.html", f"Teşekkürler · {NAME}", "Başvurun başarıyla alındı.", thanks.replace("<script>\n(function(){", '<script src="assets/js/yycode.js"></script>\n<script>\n(function(){'), noindex=True)

# ---------------- 404 (kök göreli yollar) ----------------
nf = """<main id="main" class="center-page">
  <div>
    <div class="big-code" aria-hidden="true">404</div>
    <h1>Bu sayfa bulutların arasında kayboldu.</h1>
    <p>Aradığın sayfa taşınmış, silinmiş ya da hiç var olmamış olabilir. Ama karanlığın içinde her zaman bir nokta ışık vardır.</p>
    <div class="cta-row"><a class="btn" href="/">Ana sayfaya dön</a><a class="btn ghost" href="/moderator.html">Başvuru formları</a></div>
  </div>
</main>"""
page("404.html", f"Sayfa bulunamadı · {NAME}", "Aradığın sayfa bulunamadı.", nf, root="/", noindex=True)

# ---------------- gizlilik / KVKK / çerez ----------------
priv = """<main id="main" class="prose"><div class="panel">
<p class="eyebrow">Yasal</p>
<h1>Gizlilik Politikası & KVKK Aydınlatma Metni</h1>
<p class="muted">Son güncelleme: """ + TODAY + """</p>
<p>Bu metin, 6698 sayılı Kişisel Verilerin Korunması Kanunu (“KVKK”) uyarınca, <b data-yy="organizer"></b> (“Düzenleme Kurulu”) tarafından Zül Yükseliş Çalıştayı 2027 Akademi başvuruları kapsamında işlenen kişisel verilere ilişkin olarak seni bilgilendirmek amacıyla hazırlanmıştır.</p>
<h2>1. Veri sorumlusu</h2>
<p><span data-yy="organizer"></span><span data-yy-box> · <span data-yy="address"></span></span><br>E-posta: <a data-yy="email" href="#"></a></p>
<p class="muted">Sitenin alan adı ve teknik altyapısı Bumper Media tarafından sağlanır; Bumper Media veri sorumlusu değildir. Ayrıntılar: <a href="sorumluluk.html">Bumper Media Sorumluluk Sınırı</a>.</p>
<h2>2. İşlenen kişisel veriler</h2>
<ul><li><b>Kimlik ve iletişim:</b> ad soyad, doğum tarihi, e-posta, telefon, şehir, Instagram kullanıcı adı (isteğe bağlı).</li>
<li><b>Eğitim:</b> okul / üniversite ve sınıf bilgisi.</li>
<li><b>Başvuru içeriği:</b> komite tercihleri, deneyimler, motivasyon mektubu, komite sorularına verdiğin yanıtlar, paylaştığın rapor / yazı bağlantıları.</li>
<li><b>İşlem güvenliği:</b> başvuru zamanı ve başvuru numarası.</li></ul>
<h2>3. İşleme amaçları</h2>
<p>Başvurunun değerlendirilmesi, mülakat ve sonuç süreçlerinin yürütülmesi, seninle iletişime geçilmesi ve seçilmen hâlinde çalıştay görevlendirmelerinin planlanması.</p>
<h2>4. Hukuki sebep</h2>
<p>KVKK m.5/2-c (bir sözleşmenin kurulması veya ifasıyla doğrudan ilgili olması) ve m.5/2-f (meşru menfaat) ile, gerekli hâllerde başvuru formunda verdiğin açık rıza.</p>
<h2>5. Aktarım</h2>
<p>Verilerin yalnızca Akademi kurulu üyeleriyle paylaşılır; reklam ya da pazarlama amacıyla üçüncü kişilere aktarılmaz. Başvurular ve giriş bilgileri Google Firebase (Firestore ve Authentication) altyapısında saklanır; bu nedenle verilerin, hizmet sağlayıcının yurt dışındaki sunucularında barındırılabilir (KVKK m.9).</p>
<p><b>Ziyaret istatistikleri:</b> Siteyi nasıl geliştireceğimizi görmek için sayfa görüntülemeleri anonim olarak sayılır: açılan sayfa, siteye nereden gelindiği (ör. Instagram), cihaz türü ve IP adresinden çıkarılan tahmini il/ilçe. IP adresin saklanmaz, çerez kullanılmaz; ziyaret bilgisi kimliğinle eşleştirilmez ve yalnızca Genel Koordinasyon tarafından toplu olarak görülür.</p>
<p><b>OrtamMix:</b> Başvuruların değerlendirme ve katılım süreçlerinin yönetimi için başvuru formunda bildirilmesi hâlinde ad-soyad, e-posta, telefon ve form yanıtların etkinlik platformu OrtamMix'e de iletilebilir. Bu aktarım yalnızca başvurunun değerlendirilmesi amacıyla yapılır; dosya ya da kimlik belgesi gönderilmez.</p>
<h2>6. Saklama süresi</h2>
<p>Başvuru verileri çalıştayın tamamlanmasından itibaren en geç 6 ay içinde silinir veya anonim hâle getirilir; seçilen ekip üyelerinin iletişim bilgileri görev süresi boyunca saklanır.</p>
<h2>7. Haklarınız</h2>
<p>KVKK m.11 kapsamında verilerinin işlenip işlenmediğini öğrenme, düzeltilmesini veya silinmesini isteme, işlemeye itiraz etme gibi haklara sahipsin. Taleplerini <a data-yy="email" href="#"></a> adresine iletebilirsin; en geç 30 gün içinde yanıtlanır.</p>
<h2>18 yaş altı başvurular</h2>
<p>18 yaşından küçük başvuru sahiplerinin, formu velisinin bilgisi dahilinde doldurduğu kabul edilir.</p>
<h2 id="cerezler">Çerez Politikası</h2>
<p><b>Zorunlu yerel depolama:</b> Form taslağını ve çerez tercihini yalnızca senin tarayıcında saklarız (localStorage). Bu veriler sunucularımıza gönderilmez.</p>
<p><b>Analitik çerezler (izne bağlı):</b> İzin verirsen, site trafiğini anonim olarak ölçmek için Google Analytics çerezleri kullanılır. İzin vermezsen bu çerezler hiç yüklenmez.</p>
<p><b>Yazı tipleri:</b> Sitemizin kendi sunucusundan yüklenir; ziyaret bilgilerin bu amaçla üçüncü taraflara iletilmez.</p>
<p><a href="#" onclick="YYresetCookies();return false;">Çerez tercihlerini değiştir</a></p>
</div></main>"""
page("gizlilik.html", f"Gizlilik Politikası & KVKK · {NAME}", "Zül Yükseliş Çalıştayı 2027 Akademi başvurularında kişisel verilerin nasıl işlendiğine dair KVKK aydınlatma metni ve çerez politikası.", priv)

# ---------------- Bumper Media sorumluluk sınırı ----------------
resp = """<main id="main" class="prose"><div class="panel">
<p class="eyebrow">Yasal</p>
<h1>Kişisel Verilerin Korunması ve Sorumluluk Sınırı Hakkında Aydınlatma Metni</h1>
<p class="muted">Son güncelleme: """ + TODAY + """</p>
<h2>1. Tarafların konumu ve veri sorumlusu ayrımı</h2>
<p>İşbu web sitesinin (zulcal27.vercel.app) alan adı (domain) ve teknik altyapı/geliştirme süreçleri <b>Bumper Media</b> bünyesinde yürütülmektedir. Ancak Zül Yükseliş Çalıştayı 2027 (“Çalıştay”) adı altında yürütülen tüm faaliyetler, başvuru ve ekip alım süreçleri, form/başvuru toplama işlemleri, katılımcı ve saha (giriş, ikram, fotoğraf) süreçleri, içerik üretimi ve harici iletişim gruplarının yönetimi; Çalıştay düzenleme kurulu ve yönetim ekibi (“Yönetim Tarafı / Veri Sorumlusu”) tarafından bağımsız olarak yürütülmektedir.</p>
<p>Bumper Media; yalnızca teknik altyapı ve geliştirme desteği sağlamakta olup, Yönetim Tarafı'nın karar alma, başvuru değerlendirme, katılımcı/ekip üyesi ekleme, yetki verme, grup açma/yönetme, veri toplama ve çalıştay içi iletişim süreçlerinde herhangi bir idari, hukuki veya operasyonel yetkiye, kontrol gücüne veya “Veri Sorumlusu” sıfatına sahip değildir.</p>
<h2>2. İşlenen kişisel veriler</h2>
<p>Yönetim Tarafı'nca yürütülen süreçler ve web sitesi kullanımı kapsamında aşağıdaki kişisel veriler işlenebilmektedir:</p>
<ul><li><b>Kimlik bilgileri:</b> Ad, soyad, yaş/doğum tarihi bilgisi.</li>
<li><b>İletişim bilgileri:</b> E-posta adresi, telefon numarası, sosyal medya veya mesajlaşma platformu kullanıcı adları.</li>
<li><b>Eğitim / çalıştay bilgileri:</b> Okul/kurum bilgisi, komite ve departman tercihleri, başvuru formlarında beyan edilen yetkinlik, deneyim ve ilgi alanı bilgileri.</li>
<li><b>Etkinlik bilgileri:</b> Katılımcı kodu, giriş/çıkış kayıtları, ikram kullanım kayıtları, etkinlik fotoğrafları.</li>
<li><b>İşlem güvenliği ve teknik veriler:</b> Web sitesi erişim kayıtları (log), IP adresi, cihaz ve tarayıcı bilgileri.</li></ul>
<h2>3. Kişisel verilerin işlenme amaçları</h2>
<p>Toplanan kişisel veriler; 6698 sayılı Kişisel Verilerin Korunması Kanunu (“KVKK”) kapsamında aşağıdaki amaçlarla işlenmektedir:</p>
<ul><li>Zül Yükseliş Çalıştayı moderatör, AKAS, delege ve ekip başvurularının değerlendirilmesi ve yürütülmesi,</li>
<li>Çalıştay günlerinde giriş, ikram ve güvenlik süreçlerinin yürütülmesi,</li>
<li>Katılımcılarla iletişim kurulması, duyuru ve bilgilendirmelerin iletilmesi,</li>
<li>Web sitesinin teknik güvenliğinin sağlanması, sistem hatalarının giderilmesi ve bilgi güvenliği süreçlerinin yürütülmesi,</li>
<li>Yetkili kamu kurum ve kuruluşlarının hukuka uygun taleplerinin karşılanması.</li></ul>
<h2>4. Harici mesajlaşma grupları ve 18 yaş altı katılımcılara ilişkin sorumluluk sınırı</h2>
<p>Yönetim Tarafı veya üçüncü kişiler tarafından oluşturulan WhatsApp, Discord, Telegram ve benzeri harici mesajlaşma gruplarında yapılan paylaşımlar; grup üyelerinin telefon numaralarının, kimlik bilgilerinin veya mesaj içeriklerinin üçüncü kişilerce görüntülenmesi, kopyalanması, ifşa edilmesi ya da açık veriye dönüştürülmesi tamamen ilgili grubu kuran ve yöneten Yönetim Tarafı'nın sorumluluğundadır.</p>
<p>Alan adının veya teknik altyapının Bumper Media tarafından sağlanmış olması; site dışı platformlarda gerçekleşen hiçbir iletişim, veri sızıntısı, kişisel anlaşmazlık veya hukuka aykırı eylemden dolayı Bumper Media'nın muhatap veya sorumlu tutulabileceği anlamına gelmez.</p>
<p>Süreçlere dahil olan veya başvuru formu dolduran kişilerin 18 yaşından küçük olması hâlinde; ilgili mevzuat kapsamında veli/vasi onaylarının alınması ve bu kişilere ait kişisel verilerin korunması münhasıran Yönetim Tarafı'nın yükümlülüğündedir.</p>
<h2>5. Kişisel verilerin toplanma yöntemi ve hukuki sebebi</h2>
<p>Kişisel veriler; zulcal27.vercel.app üzerindeki formlar ve paneller, Yönetim Tarafı'na ait harici başvuru formları ve elektronik iletişim kanalları aracılığıyla otomatik veya kısmen otomatik yollarla toplanmaktadır. Bu veriler; KVKK'nın 5. maddesinde yer alan “ilgili kişinin temel hak ve özgürlüklerine zarar vermemek kaydıyla veri sorumlusunun meşru menfaatleri için veri işlenmesinin zorunlu olması”, “bir hakkın tesisi, kullanılması veya korunması için veri işlemenin zorunlu olması” ve gerekli hâllerde “ilgili kişinin (veya 18 yaş altı kişilerde veli/vasisinin) açık rızası” hukuki sebeplerine dayanılarak işlenmektedir.</p>
<h2>6. Kişisel verilerin aktarılması, yayını durdurma ve rücu hakkı</h2>
<p>Kişisel veriler, kural olarak açık rıza olmaksızın üçüncü kişilere aktarılmaz; ancak yasal zorunluluk hâllerinde yetkili kamu kurum ve kuruluşları ile paylaşılabilir. Bumper Media, KVKK'ya veya yürürlükteki mevzuata aykırı bir veri işleme, grup/üye ihlali ya da güvenlik riski tespit etmesi hâlinde, hukuki güvenliği korumak amacıyla zulcal27.vercel.app yayınını durdurma, içeriği kaldırma veya teknik erişimi kısıtlama hakkını saklı tutar. Yönetim Tarafı'nın eylem veya ihmalleri nedeniyle Bumper Media'ya yöneltilebilecek her türlü idari yaptırım, şikâyet, dava ve masraftan dolayı Yönetim Tarafı'na rücu etme hakkı saklıdır.</p>
<h2>7. İlgili kişinin KVKK'nın 11. maddesi kapsamındaki hakları</h2>
<p>KVKK'nın 11. maddesi uyarınca veri sahipleri; kişisel verilerinin işlenip işlenmediğini öğrenme, işlenmişse bilgi talep etme, işlenme amacını öğrenme, aktarıldığı üçüncü kişileri bilme, eksik/yanlış işlenmişse düzeltilmesini isteme, silinmesini veya yok edilmesini isteme, kanuna aykırı işleme nedeniyle zararın giderilmesini talep etme gibi haklara sahiptir. Bu kapsamdaki başvurular, Veri Sorumlusu sıfatını haiz Zül Yükseliş Çalıştayı yönetim ekibinin resmi iletişim kanalları (<a data-yy="email" href="#"></a>) üzerinden yazılı olarak iletilebilir.</p>
<p class="muted">Bkz. <a href="gizlilik.html">Gizlilik Politikası & KVKK</a> · <a href="kosullar.html">Kullanım Koşulları</a></p>
</div></main>"""
page("sorumluluk.html", f"Bumper Media Sorumluluk Sınırı · {NAME}", "Zül Yükseliş Çalıştayı 2027 web sitesinde Bumper Media'nın teknik altyapı sağlayıcı rolü, veri sorumlusu ayrımı ve sorumluluk sınırı hakkında aydınlatma metni.", resp)

terms = """<main id="main" class="prose"><div class="panel">
<p class="eyebrow">Yasal</p>
<h1>Kullanım ve Başvuru Koşulları</h1>
<p class="muted">Son güncelleme: """ + TODAY + """</p>
<h2>1. Kapsam</h2>
<p>Bu koşullar, Zül Yükseliş Çalıştayı 2027 web sitesinin ve Akademi (Moderatör / AKAS) başvuru formlarının kullanımına ilişkindir. Siteyi kullanan ve başvuru yapan herkes bu koşulları kabul etmiş sayılır.</p>
<h2>2. Başvuru kuralları</h2>
<ul><li>Formda verilen bilgilerin doğru ve güncel olması başvuru sahibinin sorumluluğundadır.</li>
<li>Komite sorularına verilen yanıtların başvuru sahibine ait olması gerekir. İntihal, kopyala-yapıştır ya da tamamen yapay zekâ tarafından üretilmiş yanıtlar başvurunun geçersiz sayılmasına yol açabilir.</li>
<li>Paylaşılan rapor ve yazı örneklerinin başvuru sahibine ait olması veya ortak çalışma ise bunun belirtilmesi gerekir.</li>
<li>Her kişi her başvuru türü için bir kez başvurabilir; birden fazla başvuruda en son gönderilen dikkate alınır.</li></ul>
<h2>3. Değerlendirme</h2>
<p>Başvurular Akademi kurulu tarafından değerlendirilir. Kurul, değerlendirme ölçütlerini ve kontenjanları belirleme hakkını saklı tutar; sonuçlar e-posta ile bildirilir.</p>
<h2>4. Taahhüt</h2>
<p>Seçilen ekip üyeleri, hazırlık süreci ve çalıştay günlerinde üstlendikleri görevi yerine getirmeyi taahhüt eder.</p>
<h2>5. Fikri haklar</h2>
<p>Sitedeki logo, görseller ve metinler Zül Yükseliş Çalıştayı'na aittir; izinsiz kullanılamaz. Başvuru sahibinin önerdiği gündem metinleri, seçilmesi hâlinde çalıştay materyallerinde isim belirtilerek kullanılabilir.</p>
<h2>6. İletişim</h2>
<p>Sorular için: <a data-yy="email" href="#"></a></p>
</div></main>"""
page("kosullar.html", f"Kullanım Koşulları · {NAME}", "Zül Yükseliş Çalıştayı 2027 web sitesi ve Akademi başvuruları kullanım koşulları.", terms)

# ---------------- eski admin → panel ----------------
(ROOT / "admin.html").write_text("""<!DOCTYPE html><html lang="tr"><head><meta charset="utf-8"><meta name="robots" content="noindex"><title>Yönlendiriliyor…</title>
<meta http-equiv="refresh" content="0; url=panel.html"><link rel="canonical" href="panel.html"></head><body style="background:#050505;color:#f3e6c8;font-family:sans-serif">
<p><a href="panel.html" style="color:#f3e6c8">Yetkili paneline git</a></p></body></html>""", encoding="utf-8")

# ---------------- yetkili paneli ----------------
panel_html = head("panel.html", f"Yetkili Paneli · {NAME}", "Zül Yükseliş Çalıştayı yetkili paneli: başvurular, giriş, ikram, saha bildirimleri.", "", True) + """
<body class="page-admin page-panel">
<a class="skip" href="#panel">İçeriğe geç</a>
<main id="panel" class="panel-app" aria-live="polite"></main>
<script src="assets/js/config.js"></script>
<script src="assets/js/main.js"></script>
<script src="assets/js/yycode.js"></script>
<script src="assets/js/fb.js"></script>
<script src="assets/js/apps.js"></script>
<script src="assets/js/paneldb.js"></script>
<script src="assets/js/panelseed.js"></script>
<script src="assets/js/egitim.js"></script>
<script src="assets/js/panel.js"></script>
</body>
</html>
"""
(ROOT / "panel.html").write_text(panel_html, encoding="utf-8")

# ---------------- dijital kimlik ----------------
kimlik = """<main id="main" class="form-shell">
  <div class="form-head"><p class="eyebrow">Dijital kimlik</p><h1 >Kimliğim</h1><p>Zül kodun, giriş ve yoklama durumun, kota ve teslimlerin tek kartta.</p></div>
  <div id="auth-gate" aria-live="polite" data-title="Kimliğini görmek için giriş yap" data-sub="Başvururken kullandığın hesapla giriş yap."></div>
  <div id="kimlik" hidden></div>
</main>"""
page("kimlik.html", f"Dijital Kimliğim · {NAME}", "Zül Yükseliş Çalıştayı dijital kimlik kartı ve 8 haneli Zül kod.", kimlik, cls="page-form", noindex=True, active="kimlik",
     scripts_extra='\n<script src="assets/js/yycode.js"></script>\n<script src="assets/js/fb.js"></script>\n<script src="assets/js/auth.js"></script>\n<script src="assets/js/kimlik.js"></script>')

# ---------------- fotoğraflar ----------------
foto = """<main id="main" class="form-shell wide">
  <div class="form-head"><p class="eyebrow">Fotoğraflar</p><h1 >Kendini bul</h1><p>Etkinlik fotoğraflarını gün, oturum ve komiteye göre filtrele ya da bir selfie ile kendi fotoğraflarını bul. Yüz eşleştirme tamamen kendi cihazında yapılır.</p></div>
  <div id="auth-gate" aria-live="polite" data-title="Fotoğrafları görmek için giriş yap" data-sub="Fotoğraflar yalnızca katılımcılara açıktır."></div>
  <div id="photos" hidden></div>
</main>"""
page("fotograflar.html", f"Fotoğraflar · {NAME}", "Zül Yükseliş Çalıştayı etkinlik fotoğrafları: filtrele ya da yüz eşleştirmeyle kendi fotoğraflarını bul.", foto, cls="page-form", active="foto",
     scripts_extra='\n<script src="assets/js/fb.js"></script>\n<script src="assets/js/auth.js"></script>\n<script src="assets/js/photos.js"></script>')

# ---------------- ekip & takvim ----------------
ekip = """<main id="main" class="form-shell wide">
  <div class="form-head"><p class="eyebrow">Organizasyon</p><h1 >Ekip & Takvim</h1><p>Çalıştayı hazırlayan kadro, departman başkanları ve yaklaşan doğum günleri ile özel günler.</p></div>
  <div id="ekip"><div class="panel" style="text-align:center;padding:50px"><div class="loader-mark" style="margin:0 auto 16px"></div><p class="muted">Yükleniyor…</p></div></div>
</main>"""
page("ekip.html", f"Ekip & Takvim · {NAME}", "Zül Yükseliş Çalıştayı 2027 organizasyon kadrosu, departman başkanları ve özel günler takvimi.", ekip, cls="page-form", active="ekip",
     scripts_extra='\n<script src="assets/js/fb.js"></script>\n<script src="assets/js/ekip.js"></script>')

# ---------------- robots, sitemap, manifest ----------------
(ROOT / "robots.txt").write_text(f"User-agent: *\nAllow: /\nDisallow: /tesekkurler.html\nDisallow: /404.html\nDisallow: /admin.html\nDisallow: /panel.html\nDisallow: /kimlik.html\nDisallow: /basvur/\n\nSitemap: {SITE}/sitemap.xml\n", encoding="utf-8")
urls = [("", "1.0", "weekly"), ("moderator.html", "0.9", "weekly"), ("akas.html", "0.9", "weekly"), ("delege.html", "0.9", "weekly"), ("komiteler.html", "0.9", "weekly"), ("agac.html", "0.7", "weekly"), ("ekip-basvuru.html", "0.8", "weekly"), ("ekip.html", "0.6", "weekly"), ("fotograflar.html", "0.5", "weekly"), ("gizlilik.html", "0.3", "yearly"), ("kosullar.html", "0.3", "yearly"), ("sorumluluk.html", "0.3", "yearly")]
sm = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + "".join(
    f"  <url><loc>{SITE}/{u}</loc><lastmod>{TODAY}</lastmod><changefreq>{f}</changefreq><priority>{p}</priority></url>\n" for u, p, f in urls) + "</urlset>\n"
(ROOT / "sitemap.xml").write_text(sm, encoding="utf-8")
(ROOT / "site.webmanifest").write_text(json.dumps({
  "id": "/", "name": NAME, "short_name": "ZÜLÇAL'27",
  "description": "Zül Yükseliş Çalıştayı 2027: başvurular, dijital kimlik, Zül kod ve saha paneli.",
  "start_url": "/?source=app", "scope": "/", "display": "standalone", "display_override": ["standalone", "minimal-ui"],
  "background_color": "#0a2440", "theme_color": "#0a2440", "lang": "tr", "dir": "ltr", "categories": ["education", "events"],
  "icons": [
    {"src": "/assets/img/icon-192-v2.png", "sizes": "192x192", "type": "image/png", "purpose": "any"},
    {"src": "/assets/img/icon-512-v2.png", "sizes": "512x512", "type": "image/png", "purpose": "any"},
    {"src": "/assets/img/icon-maskable-192-v2.png", "sizes": "192x192", "type": "image/png", "purpose": "maskable"},
    {"src": "/assets/img/icon-maskable-512-v2.png", "sizes": "512x512", "type": "image/png", "purpose": "maskable"}],
  "shortcuts": [
    {"name": "Moderatör Başvurusu", "short_name": "Moderatör", "url": "/moderator.html?source=app", "icons": [{"src": "/assets/img/icon-192-v2.png", "sizes": "192x192"}]},
    {"name": "Dijital Kimliğim", "short_name": "Kimliğim", "url": "/kimlik.html?source=app", "icons": [{"src": "/assets/img/icon-192-v2.png", "sizes": "192x192"}]},
    {"name": "Yetkili Paneli", "short_name": "Panel", "url": "/panel.html?source=app", "icons": [{"src": "/assets/img/icon-192-v2.png", "sizes": "192x192"}]}]
}, ensure_ascii=False, indent=2), encoding="utf-8")
print("built")
