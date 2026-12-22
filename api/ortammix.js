/* OrtamMix köprüsü — Vercel sunucu fonksiyonu (/api/ortammix)
 *
 * Tarayıcı OrtamMix anahtarını HİÇ görmez. Akış:
 *   1. Tarayıcı, kendi Firebase kimlik jetonuyla (ID token) bu fonksiyonu çağırır ve yalnızca başvuru kimliğini gönderir.
 *   2. Fonksiyon başvuruyu Firestore'dan o kişinin jetonuyla okur. Firestore kuralları izin vermezse (başkasının başvurusu) işlem durur.
 *   3. Okunan gerçek veri OrtamMix'e gönderilir; sonuç omx/{başvuruKimliği} belgesine yazılır.
 *
 * Vercel → Settings → Environment Variables:
 *   ORTAMMIX_API_KEY                 omx_live_… (zorunlu)
 *   ORTAMMIX_INTEGRATION_ID          varsayılan entegrasyon kimliği
 *   ORTAMMIX_INTEGRATION_EKIP        (isteğe bağlı) başvuru türüne özel entegrasyon: _EKIP, _DELEGE, _MODERATOR, _AKAS
 *   ORTAMMIX_TYPES                   (isteğe bağlı) gönderilecek türler, örn. "ekip,delege". Boşsa entegrasyonu olan her tür.
 */
const crypto = require("crypto");

const PROJECT = process.env.FIREBASE_PROJECT_ID || "zulcal-91078"; // DÜZENLE: Zül Firebase proje kimliği
const FS = "https://firestore.googleapis.com/v1/projects/" + PROJECT + "/databases/(default)/documents/";
const OMX = "https://ortammix.com/api/v1/integrations/";
const TYPES = ["moderator", "akas", "delege", "ekip"];

function integrationFor(type) {
  return process.env["ORTAMMIX_INTEGRATION_" + String(type).toUpperCase()] || process.env.ORTAMMIX_INTEGRATION_ID || "";
}
function enabledTypes() {
  if (!process.env.ORTAMMIX_API_KEY) return [];
  const only = String(process.env.ORTAMMIX_TYPES || "").split(",").map((s) => s.trim().toLowerCase()).filter(Boolean);
  return TYPES.filter((t) => (!only.length || only.includes(t)) && integrationFor(t));
}

/* ---------- Firestore REST (kullanıcının kendi jetonuyla: kurallar geçerli) ---------- */
function decode(v) {
  if (!v) return null;
  if ("stringValue" in v) return v.stringValue;
  if ("integerValue" in v) return Number(v.integerValue);
  if ("doubleValue" in v) return v.doubleValue;
  if ("booleanValue" in v) return v.booleanValue;
  if ("timestampValue" in v) return v.timestampValue;
  if ("nullValue" in v) return null;
  if ("arrayValue" in v) return (v.arrayValue.values || []).map(decode);
  if ("mapValue" in v) { const o = {}; const f = v.mapValue.fields || {}; for (const k in f) o[k] = decode(f[k]); return o; }
  return null;
}
function encode(x) {
  if (x === null || x === undefined) return { nullValue: null };
  if (typeof x === "boolean") return { booleanValue: x };
  if (typeof x === "number") return Number.isInteger(x) ? { integerValue: String(x) } : { doubleValue: x };
  return { stringValue: String(x) };
}
async function fsGet(path, token) {
  const r = await fetch(FS + path, { headers: { Authorization: "Bearer " + token } });
  if (r.status === 404) return null;
  if (!r.ok) { const e = new Error("firestore_" + r.status); e.http = r.status === 403 ? 403 : 502; throw e; }
  const d = await r.json(); const o = {}; for (const k in d.fields || {}) o[k] = decode(d.fields[k]); return o;
}
/* Belgeyi yazar; "at"/"checkedAt" alanlarına sunucu saati konur (kurallar request.time ister). */
async function fsWrite(path, data, token, { create, timeField }) {
  const fields = {}; for (const k in data) fields[k] = encode(data[k]);
  const mask = Object.keys(data).concat(timeField ? [timeField] : []);
  const name = "projects/" + PROJECT + "/databases/(default)/documents/" + path;
  const write = { update: { name, fields }, updateMask: { fieldPaths: mask } };
  if (create) write.currentDocument = { exists: false };
  if (timeField) write.updateTransforms = [{ fieldPath: timeField, setToServerValue: "REQUEST_TIME" }];
  const r = await fetch(FS.replace(/documents\/$/, "documents:commit"), {
    method: "POST", headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" }, body: JSON.stringify({ writes: [write] })
  });
  if (!r.ok) { const e = new Error("firestore_write_" + r.status); e.http = 502; throw e; }
}

/* ---------- OrtamMix ---------- */
async function omx(path, opts) {
  const r = await fetch(OMX + path, Object.assign({}, opts, { headers: Object.assign({ Authorization: "Bearer " + process.env.ORTAMMIX_API_KEY }, (opts && opts.headers) || {}) }));
  let d = {}; try { d = await r.json(); } catch (e) {}
  if (!r.ok) { const e = new Error(d.code || "ortammix_" + r.status); e.http = r.status >= 500 ? 502 : r.status; e.detail = d.error || ""; throw e; }
  return d;
}
const norm = (s) => String(s || "").toLocaleLowerCase("tr-TR").replace(/[^\p{L}\p{N}]+/gu, " ").trim();

/* Bizim sorularımızı OrtamMix formundaki sorularla ETİKETLERİNE göre eşleştirir. */
function mapAnswers(questions, rows) {
  const answers = [];
  (questions || []).forEach((q) => {
    const ql = norm(q.label); if (!ql) return;
    let hit = rows.find((r) => norm(r.q) === ql) || rows.find((r) => { const n = norm(r.q); return n && (n.includes(ql) || ql.includes(n)); });
    if (!hit || hit.a === "" || hit.a == null) return;
    let value = String(hit.a);
    if (Array.isArray(q.options) && q.options.length) {
      const opts = q.options.map((o) => (typeof o === "object" ? (o.value != null ? o.value : o.label) : o));
      const multi = /multi|checkbox/i.test(q.type || "");
      const parts = multi ? value.split(/\s*[,·;]\s*/) : [value];
      const picked = parts.map((p) => opts.find((o) => norm(o) === norm(p))).filter((x) => x != null);
      if (!picked.length) return;
      answers.push({ questionId: q.id, value: multi ? picked : picked[0] });
      return;
    }
    answers.push({ questionId: q.id, value: value.slice(0, 5000) });
  });
  return answers;
}
function noteFrom(app) {
  const head = "ZÜLÇAL'27 · " + (app.type || "") + (app.dept ? " · " + app.dept : "") + (app.committee ? " · " + app.committee : "") + " · " + (app.ref || "");
  let s = head + "\n";
  for (const r of app.rows || []) { if (!r || r.a === "" || r.a == null) continue; const line = "• " + r.q + ": " + String(r.a).replace(/\s+/g, " ") + "\n"; if ((s + line).length > 1990) { s += "…"; break; } s += line; }
  return s.slice(0, 2000);
}
function rowVal(app, ...labels) {
  for (const r of app.rows || []) for (const l of labels) if (norm(r.q) === norm(l)) return String(r.a || "");
  return "";
}

async function submit(appId, token) {
  const app = await fsGet("applications/" + encodeURIComponent(appId), token);
  if (!app) return [404, { code: "APPLICATION_NOT_FOUND" }];
  if (!enabledTypes().includes(app.type)) return [409, { code: "TYPE_NOT_ENABLED" }];
  const existing = await fsGet("omx/" + encodeURIComponent(appId), token).catch(() => null);
  if (existing && existing.id) return [200, { id: existing.id, status: existing.status, already: true }];

  const integ = integrationFor(app.type);
  const form = await omx(integ + "/form", { method: "GET" });
  const questions = (form.form && form.form.questions) || form.questions || [];
  const body = {
    applicant: { name: app.name || rowVal(app, "Ad Soyad") || "İsimsiz", email: app.email || rowVal(app, "E-posta") },
    note: noteFrom(app),
    answers: mapAnswers(questions, app.rows || [])
  };
  const phone = app.phone || rowVal(app, "Telefon"); if (phone) body.applicant.phone = phone;
  const key = "zulcal-" + appId + "-" + crypto.createHash("sha256").update(JSON.stringify(body)).digest("hex").slice(0, 16);
  const out = await omx(integ + "/applications", { method: "POST", headers: { "Content-Type": "application/json", "Idempotency-Key": key }, body: JSON.stringify(body) });
  await fsWrite("omx/" + encodeURIComponent(appId), { id: String(out.id), status: String(out.status || "pending"), integ: integ }, token, { create: true, timeField: "at" })
    .catch(() => {}); // kayıt yazılamazsa bile OrtamMix'e gitti; tekrar gönderimde idempotency aynı başvuruyu döndürür
  return [200, { id: out.id, status: out.status, replayed: !!out.replayed }];
}

async function status(appId, token) {
  const app = await fsGet("applications/" + encodeURIComponent(appId), token);   // yetki kontrolü: bu başvuruyu görebiliyor mu?
  if (!app) return [404, { code: "APPLICATION_NOT_FOUND" }];
  const rec = await fsGet("omx/" + encodeURIComponent(appId), token);
  if (!rec || !rec.id) return [200, { sent: false }];
  const d = await omx((rec.integ || integrationFor(app.type)) + "/applications/" + encodeURIComponent(rec.id), { method: "GET" });
  await fsWrite("omx/" + encodeURIComponent(appId), { status: String(d.status || ""), rejectReason: String(d.rejectReason || "") }, token, { timeField: "checkedAt" }).catch(() => {});
  return [200, { sent: true, id: rec.id, status: d.status, rejectReason: d.rejectReason || "", updatedAt: d.updatedAt || "" }];
}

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
    if (req.method === "GET") { res.status(200).json({ enabled: enabledTypes().length > 0, types: enabledTypes() }); return; }
    if (req.method !== "POST") { res.status(405).json({ code: "METHOD" }); return; }
    const token = String(req.headers.authorization || "").replace(/^Bearer\s+/i, "");
    if (!token || token.length > 4096) { res.status(401).json({ code: "AUTH_REQUIRED" }); return; }
    const b = typeof req.body === "string" ? JSON.parse(req.body || "{}") : (req.body || {});
    const appId = String(b.appId || "");
    if (!/^(moderator|akas|delege|ekip)_[A-Za-z0-9]{10,64}$/.test(appId)) { res.status(400).json({ code: "BAD_APP_ID" }); return; }
    if (!enabledTypes().length) { res.status(503).json({ code: "NOT_CONFIGURED" }); return; }
    const [code, out] = b.action === "status" ? await status(appId, token) : await submit(appId, token);
    res.status(code).json(out);
  } catch (e) {
    res.status(e.http || 500).json({ code: e.message || "ERROR", detail: e.detail || "" });
  }
};
