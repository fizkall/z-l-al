/* Ziyaret sayacı — Vercel sunucu fonksiyonu (/api/hit)
 *
 * Her sayfa görüntülemede tarayıcı buraya kısa bir istek atar. Konum, Vercel'in IP'den
 * çıkardığı TAHMİNİ şehir/il bilgisidir; IP adresi hiçbir yerde saklanmaz.
 * Kayıt Firestore'a visits koleksiyonuna yazılır; kurallar yalnızca VISIT_KEY taşıyan yazmayı kabul eder.
 *
 * Vercel ortam değişkeni: VISIT_KEY (firestore.rules içindeki değerle aynı olmalı)
 */
const PROJECT = process.env.FIREBASE_PROJECT_ID || "zulcal-91078"; // DÜZENLE: Zül Firebase proje kimliği
const API_KEY = process.env.FIREBASE_API_KEY || "AIzaSyDm3_usFveVpxXuyLrfpRiq8nqo2IHWzHw";
const IL = ["", "Adana", "Adıyaman", "Afyonkarahisar", "Ağrı", "Amasya", "Ankara", "Antalya", "Artvin", "Aydın", "Balıkesir", "Bilecik", "Bingöl", "Bitlis", "Bolu", "Burdur", "Bursa", "Çanakkale", "Çankırı", "Çorum", "Denizli", "Diyarbakır", "Edirne", "Elazığ", "Erzincan", "Erzurum", "Eskişehir", "Gaziantep", "Giresun", "Gümüşhane", "Hakkâri", "Hatay", "Isparta", "Mersin", "İstanbul", "İzmir", "Kars", "Kastamonu", "Kayseri", "Kırklareli", "Kırşehir", "Kocaeli", "Konya", "Kütahya", "Malatya", "Manisa", "Kahramanmaraş", "Mardin", "Muğla", "Muş", "Nevşehir", "Niğde", "Ordu", "Rize", "Sakarya", "Samsun", "Siirt", "Sinop", "Sivas", "Tekirdağ", "Tokat", "Trabzon", "Tunceli", "Şanlıurfa", "Uşak", "Van", "Yozgat", "Zonguldak", "Aksaray", "Bayburt", "Karaman", "Kırıkkale", "Batman", "Şırnak", "Bartın", "Ardahan", "Iğdır", "Yalova", "Karabük", "Kilis", "Osmaniye", "Düzce"];
const BOT = /bot|crawl|spider|slurp|facebookexternalhit|whatsapp\/|preview|headless|lighthouse|pingdom|uptime|vercel|curl|python|node-fetch|axios/i;

function dec(v) { try { return decodeURIComponent(String(v || "")).slice(0, 80); } catch (e) { return String(v || "").slice(0, 80); } }
function source(ref, path, ua) {
  const m = /[?&]utm_source=([^&#]+)/i.exec(path || ""); if (m) return dec(m[1]).toLowerCase().slice(0, 30);
  if (/Instagram/i.test(ua)) return "instagram";
  let h = ""; try { h = new URL(ref).hostname.replace(/^www\./, ""); } catch (e) {}
  if (!h) return "doğrudan";
  if (/vercel\.app$/.test(h)) return "site içi";
  if (/instagram/.test(h)) return "instagram";
  if (/whatsapp|wa\.me/.test(h)) return "whatsapp";
  if (/google\./.test(h)) return "google";
  if (/bing\.|yandex\.|duckduckgo/.test(h)) return "arama";
  if (/t\.co$|twitter|x\.com$/.test(h)) return "x / twitter";
  if (/facebook|fb\.me/.test(h)) return "facebook";
  if (/tiktok/.test(h)) return "tiktok";
  if (/linkedin|lnkd/.test(h)) return "linkedin";
  if (/telegram|t\.me$/.test(h)) return "telegram";
  return h.slice(0, 40);
}
function device(ua) {
  if (/iPad|Tablet|Android(?!.*Mobile)/i.test(ua)) return "Tablet";
  if (/Mobi|iPhone|Android/i.test(ua)) return /iPhone|iPad/i.test(ua) ? "Mobil · iOS" : "Mobil · Android";
  return /Mac OS X/i.test(ua) ? "Masaüstü · Mac" : /Windows/i.test(ua) ? "Masaüstü · Windows" : "Masaüstü";
}
function trDay(d) { return new Date(d.getTime() + 3 * 3600e3).toISOString().slice(0, 10); }

module.exports = async (req, res) => {
  // GitHub Pages (www.zulcal.online) bu fonksiyonları Vercel'den çağırır: CORS
  const ORIGIN = req.headers.origin || "";
  if (/^https:\/\/(www\.)?zulcal\.online$|^https:\/\/[a-z0-9-]+\.vercel\.app$|^http:\/\/localhost(:\d+)?$/.test(ORIGIN)) {
    res.setHeader("Access-Control-Allow-Origin", ORIGIN); res.setHeader("Vary", "Origin");
    res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");
    res.setHeader("Access-Control-Max-Age", "86400");
  }
  if (req.method === "OPTIONS") { res.status(204).end(); return; }
  res.setHeader("Cache-Control", "no-store");
  try {
    if (req.method !== "POST") { res.status(405).end(); return; }
    const key = process.env.VISIT_KEY; if (!key) { res.status(204).end(); return; }
    const ua = String(req.headers["user-agent"] || "");
    if (!ua || BOT.test(ua)) { res.status(204).end(); return; }
    let b = req.body; if (typeof b === "string") { try { b = JSON.parse(b || "{}"); } catch (e) { b = {}; } } b = b || {};
    const path = String(b.p || "/").slice(0, 200);
    if (/^\/(panel|admin)/.test(path)) { res.status(204).end(); return; } // yetkili sayfaları sayılmaz
    const country = String(req.headers["x-vercel-ip-country"] || "").slice(0, 2);
    const region = String(req.headers["x-vercel-ip-country-region"] || "");
    const il = country === "TR" && /^\d{1,2}$/.test(region) ? (IL[parseInt(region, 10)] || "") : dec(region);
    const city = dec(req.headers["x-vercel-ip-city"]);
    const lat = parseFloat(req.headers["x-vercel-ip-latitude"]), lon = parseFloat(req.headers["x-vercel-ip-longitude"]);
    const now = new Date();
    const f = {
      k: { stringValue: key }, day: { stringValue: trDay(now) },
      path: { stringValue: path.split(/[?#]/)[0] || "/" }, src: { stringValue: source(String(b.r || ""), path, ua) },
      country: { stringValue: country }, il: { stringValue: il.slice(0, 40) }, city: { stringValue: city.slice(0, 60) },
      lat: { doubleValue: isFinite(lat) ? Math.round(lat * 100) / 100 : 0 }, lon: { doubleValue: isFinite(lon) ? Math.round(lon * 100) / 100 : 0 },
      dev: { stringValue: device(ua) }, sid: { stringValue: String(b.s || "").replace(/[^a-z0-9]/gi, "").slice(0, 24) },
      first: { booleanValue: !!b.n }
    };
    const name = "projects/" + PROJECT + "/databases/(default)/documents/visits/" + now.getTime().toString(36) + Math.random().toString(36).slice(2, 8);
    const r = await fetch("https://firestore.googleapis.com/v1/projects/" + PROJECT + "/databases/(default)/documents:commit?key=" + API_KEY, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ writes: [{ update: { name, fields: f }, currentDocument: { exists: false }, updateTransforms: [{ fieldPath: "at", setToServerValue: "REQUEST_TIME" }] }] })
    });
    res.status(r.ok ? 204 : 502).end();
  } catch (e) { res.status(204).end(); }
};
