/* Panel mail kutusu — Vercel sunucu fonksiyonu (/api/mail)
 *
 * zulcal27@gmail.com kutusunu (Hostinger IMAP/SMTP) panelde okumak ve yanıtlamak için.
 * Şifre yalnızca Vercel ortam değişkeninde durur; tarayıcıya hiç gitmez.
 *
 * Vercel → Settings → Environment Variables:
 *   MAIL_USER    zulcal27@gmail.com
 *   MAIL_PASS    kutunun şifresi
 *   MAIL_ADMINS  (isteğe bağlı) erişebilecek ek e-postalar, virgülle. Süper yetkili, GK, Organizasyon ve Finans departmanları her zaman erişir.
 *   MAIL_IMAP_HOST / MAIL_SMTP_HOST (isteğe bağlı; varsayılan imap.hostinger.com / smtp.hostinger.com)
 *
 * Erişim: tarayıcı Firebase kimlik jetonunu gönderir; e-posta jetondan doğrulanır,
 * rol Firestore'dan o kişinin kendi jetonuyla okunur (kurallar geçerli).
 */
const { ImapFlow } = require("imapflow");
const { simpleParser } = require("mailparser");
const nodemailer = require("nodemailer");

const API_KEY = process.env.FIREBASE_API_KEY || "AIzaSyDm3_usFveVpxXuyLrfpRiq8nqo2IHWzHw"; // Firebase web anahtarı (zaten herkese açık)
const PROJECT = process.env.FIREBASE_PROJECT_ID || "zulcal-91078"; // DÜZENLE: Zül Firebase proje kimliği
const SUPERS = ["fizkall34en@gmail.com"];

async function whoIs(token) {
  const r = await fetch("https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=" + API_KEY, {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ idToken: token })
  });
  if (!r.ok) return null;
  const d = await r.json(); const u = d.users && d.users[0];
  return u && u.email ? String(u.email).toLowerCase() : null;
}
async function allowed(email, token) {
  const extra = String(process.env.MAIL_ADMINS || "").toLowerCase().split(",").map((s) => s.trim()).filter(Boolean);
  if (SUPERS.includes(email) || extra.includes(email)) return true;
  const r = await fetch("https://firestore.googleapis.com/v1/projects/" + PROJECT + "/databases/(default)/documents/roles/" + encodeURIComponent(email),
    { headers: { Authorization: "Bearer " + token } });
  if (!r.ok) return false;
  const d = await r.json();
  const f = d.fields || {}, role = f.role && f.role.stringValue, dept = f.dept && f.dept.stringValue;
  // GK + Organizasyon ve Finans departmanlarındaki herkes (başkan ve üyeler)
  return role === "GK" || ((dept === "Organizasyon" || dept === "Finans") && (role === "KAPTAN" || role === "YETKILI"));
}

function imapClient() {
  return new ImapFlow({
    host: process.env.MAIL_IMAP_HOST || "imap.hostinger.com", port: 993, secure: true,
    auth: { user: process.env.MAIL_USER, pass: process.env.MAIL_PASS }, logger: false
  });
}
async function boxPath(client, which) {
  if (which !== "sent") return "INBOX";
  const list = await client.list();
  const s = list.find((b) => b.specialUse === "\\Sent") || list.find((b) => /sent|gönderil/i.test(b.name));
  return s ? s.path : "INBOX.Sent";
}
const addr = (a) => (a && a.value ? a.value.map((x) => (x.name ? x.name + " <" + x.address + ">" : x.address)).join(", ") : "");

async function listMail(which, page) {
  const client = imapClient(); await client.connect();
  try {
    const path = await boxPath(client, which);
    const lock = await client.getMailboxLock(path);
    try {
      const total = client.mailbox.exists || 0, per = 30;
      const end = Math.max(0, total - page * per), start = Math.max(1, end - per + 1);
      const out = [];
      if (end >= 1) {
        for await (const m of client.fetch(start + ":" + end, { uid: true, envelope: true, flags: true, internalDate: true, size: true })) {
          const e = m.envelope || {};
          const who = which === "sent" ? (e.to || []) : (e.from || []);
          out.push({
            uid: m.uid, subject: e.subject || "(konu yok)", date: (e.date || m.internalDate || new Date()).toISOString(),
            who: who.map((x) => x.name || x.address).join(", "), whoAddr: (who[0] && who[0].address) || "",
            seen: m.flags ? m.flags.has("\\Seen") : true, size: m.size || 0
          });
        }
      }
      out.reverse();
      return { box: which, total, page, more: start > 1, items: out };
    } finally { lock.release(); }
  } finally { await client.logout().catch(() => {}); }
}

async function readMail(which, uid) {
  const client = imapClient(); await client.connect();
  try {
    const path = await boxPath(client, which);
    const lock = await client.getMailboxLock(path);
    try {
      const m = await client.fetchOne(String(uid), { source: true, flags: true }, { uid: true });
      if (!m || !m.source) return null;
      if (which !== "sent") await client.messageFlagsAdd(String(uid), ["\\Seen"], { uid: true }).catch(() => {});
      const p = await simpleParser(m.source);
      return {
        uid, subject: p.subject || "(konu yok)", date: (p.date || new Date()).toISOString(),
        from: addr(p.from), to: addr(p.to), cc: addr(p.cc), replyTo: addr(p.replyTo) || addr(p.from),
        messageId: p.messageId || "", references: [].concat(p.references || []).join(" "),
        text: (p.text || "").slice(0, 200000), html: p.html ? String(p.html).slice(0, 400000) : "",
        attachments: (p.attachments || []).map((a) => ({ name: a.filename || "ek", size: a.size || 0, type: a.contentType || "" }))
      };
    } finally { lock.release(); }
  } finally { await client.logout().catch(() => {}); }
}

/* ---------- ZÜLÇAL'27 kurumsal HTML mail şablonu ----------
 * Siyah zemin, krem yazı, kırmızı vurgu; tablo düzeni ve satır içi stiller (Gmail, Outlook, iOS Mail uyumlu).
 * Panelde yazılan düz metin otomatik biçimlenir: boş satır = paragraf, "• " / "- " = liste, "> " = alıntı. */
const SITE = "https://zulcal27.vercel.app";
const C = { bg: "#050505", card: "#0f0e0d", line: "#2a2621", cream: "#f3e6c8", mute: "#a99f8c", red: "#d91b14" };
const escH = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
function linkify(t) {
  return escH(t).replace(/\b(https?:\/\/[^\s<]+[^\s<.,;:!?)])/g, '<a href="$1" style="color:' + C.cream + ';text-decoration:underline">$1</a>')
    .replace(/\b([A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,})\b/g, '<a href="mailto:$1" style="color:' + C.cream + ';text-decoration:underline">$1</a>')
    .replace(/(^|[\s(])((?:www\.)?zulcal27\.vercel\.app)(\/[\w\-./#?=%&]*[\w/])?(?![\w@])/g, (m0, pre, host, path) => pre + '<a href="' + SITE + escH(path || "") + '" style="color:' + C.cream + ';text-decoration:underline">' + host + (path || "") + "</a>");
}
function bodyHtml(text) {
  const P = 'margin:0 0 16px;font:16px/1.7 Georgia,\'Times New Roman\',serif;color:' + C.cream;
  const blocks = String(text).replace(/\r/g, "").split(/\n{2,}/);
  return blocks.map((b) => {
    const lines = b.split("\n").filter((l) => l.trim() !== "");
    if (!lines.length) return "";
    if (lines.every((l) => /^\s*>/.test(l)))
      return '<div style="margin:6px 0 16px;padding:4px 0 4px 14px;border-left:2px solid ' + C.line + ';font:14px/1.6 Arial,sans-serif;color:' + C.mute + '">' + lines.map((l) => linkify(l.replace(/^\s*>\s?/, ""))).join("<br>") + "</div>";
    if (lines.every((l) => /^\s*(•|-|\*)\s+/.test(l))) {
      const kv = lines.every((l) => /^\s*(•|-|\*)\s+[^:]{1,40}:\s*\S/.test(l));
      return '<table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="margin:0 0 18px">' + lines.map((l) => {
        const t = l.replace(/^\s*(•|-|\*)\s+/, ""), m = kv && t.match(/^([^:]{1,40}):\s*(.+)$/);
        return '<tr><td width="22" valign="top" style="padding:6px 0;color:' + C.red + ';font:16px/1.5 Georgia,serif">◆</td><td style="padding:6px 0;border-bottom:1px solid ' + C.line + ';font:15px/1.5 Arial,sans-serif;color:' + C.cream + '">' +
          (m ? '<b style="color:' + C.cream + '">' + linkify(m[1]) + '</b><span style="color:' + C.mute + '"> · ' + linkify(m[2]) + "</span>" : linkify(t)) + "</td></tr>";
      }).join("") + "</table>";
    }
    return '<p style="' + P + '">' + lines.map(linkify).join("<br>") + "</p>";
  }).join("");
}
function mailHtml(subject, text, opts) {
  const o = opts || {}, title = escH(subject || "Zül Yükseliş Çalıştayı");
  const pre = escH(String(text).replace(/\s+/g, " ").slice(0, 120));
  const attach = (o.attachNames || []).map((n) => '<tr><td style="padding:12px 16px;border:1px solid ' + C.line + ';border-radius:12px;font:14px/1.4 Arial,sans-serif;color:' + C.cream + '">📎&nbsp; ' + escH(n) + ' <span style="color:' + C.mute + '">· ekte</span></td></tr>').join("");
  return '<!doctype html><html lang="tr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="dark light"><meta name="supported-color-schemes" content="dark light"><title>' + title + '</title></head>' +
    '<body style="margin:0;padding:0;background:' + C.bg + '" bgcolor="' + C.bg + '">' +
    '<div style="display:none;max-height:0;overflow:hidden;opacity:0">' + pre + '</div>' +
    '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="' + C.bg + '" style="background:' + C.bg + '"><tr><td align="center" style="padding:28px 12px">' +
    '<table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:600px">' +
    // üst bant
    '<tr><td align="center" style="padding:8px 0 22px"><a href="' + SITE + '" style="text-decoration:none"><img src="' + SITE + '/assets/img/logo-400-v2.png" width="76" height="76" alt="ZÜLÇAL\'27" style="display:block;border:0;border-radius:50%"></a>' +
    '<div style="margin-top:12px;font:11px/1 Arial,sans-serif;letter-spacing:5px;color:' + C.mute + '">ZÜL YÜKSELİŞ ÇALIŞTAYI 2027</div></td></tr>' +
    // kart
    '<tr><td bgcolor="' + C.card + '" style="background:' + C.card + ';border:1px solid ' + C.line + ';border-radius:20px;padding:36px 34px 30px">' +
    '<div style="width:46px;height:3px;background:' + C.red + ';margin:0 0 18px"></div>' +
    '<h1 style="margin:0 0 22px;font:700 28px/1.25 Georgia,\'Times New Roman\',serif;color:' + C.cream + '">' + title + '</h1>' +
    bodyHtml(text) +
    (attach ? '<table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="margin:8px 0 6px">' + attach + "</table>" : "") +
    '<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:22px 0 4px"><tr><td bgcolor="' + C.red + '" style="border-radius:999px;background:' + C.red + '">' +
    '<a href="' + escH(o.cta && o.cta.url || SITE) + '" style="display:inline-block;padding:14px 28px;font:600 15px/1 Arial,sans-serif;color:#ffffff;text-decoration:none;border-radius:999px">' + escH(o.cta && o.cta.label || "zulcal27.vercel.app'u ziyaret et →") + '</a></td></tr></table>' +
    "</td></tr>" +
    // alt bilgi
    '<tr><td align="center" style="padding:26px 16px 8px;font:12px/1.7 Arial,sans-serif;color:' + C.mute + '">' +
    '<div style="font:italic 18px/1.2 Georgia,serif;color:' + C.red + ';margin-bottom:10px">Zıtlıkların uyumu</div>' +
    'Bu e-posta Zül Yükseliş Çalıştayı Organizasyon Ekibi tarafından gönderilmiştir.<br>' +
    (o.footNote ? escH(o.footNote) + '<br>' : '') +
    '<a href="' + SITE + '" style="color:' + C.cream + ';text-decoration:none">zulcal27.vercel.app</a> &nbsp;·&nbsp; ' +
    '<a href="https://instagram.com/zulcal27" style="color:' + C.cream + ';text-decoration:none">@zulcal27</a> &nbsp;·&nbsp; ' +
    '<a href="mailto:zulcal27@gmail.com" style="color:' + C.cream + ';text-decoration:none">zulcal27@gmail.com</a>' +
    '<div style="margin-top:12px;color:#6d665a">© 2026 ZÜLÇAL\'27</div></td></tr>' +
    "</table></td></tr></table></body></html>";
}

/* Panelden seçilebilen sabit ekler: yalnızca bu liste, sitenin kendi dosyalarından çekilir */
const ATTACH = {};
/* Şablon butonu: yalnızca kendi sitemize giden bağlantılar */
function safeCta(c) {
  if (!c || typeof c !== "object") return null;
  const label = String(c.label || "").slice(0, 60), path = String(c.path || "");
  if (!label || !/^\/[\w\-./#?=%&]*$/.test(path)) return null;
  return { label, url: SITE + path };
}
async function sendMail(b, sender, origin) {
  const to = String(b.to || "").trim(), subject = String(b.subject || "").slice(0, 300), text = String(b.text || "");
  if (!/^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+(\s*,\s*[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+){0,9}$/.test(to)) { const e = new Error("BAD_TO"); e.http = 400; throw e; }
  if (!text.trim() || text.length > 50000) { const e = new Error("BAD_TEXT"); e.http = 400; throw e; }
  const from = { name: "Zül Yükseliş Çalıştayı", address: process.env.MAIL_USER };
  const msg = { from, to, subject, text };
  if (b.inReplyTo) { msg.inReplyTo = String(b.inReplyTo).slice(0, 500); msg.references = (String(b.references || "") + " " + msg.inReplyTo).trim().slice(0, 2000); }
  msg.headers = { "X-ZULCAL-Sender": sender };
  const want = Array.isArray(b.attach) ? b.attach.filter((k) => ATTACH[k]).slice(0, 3) : [];
  if (want.length) {
    msg.attachments = [];
    for (const k of want) {
      const a = ATTACH[k], r = await fetch(origin + a.path);
      if (!r.ok) { const e = new Error("ATTACH_FAILED"); e.http = 502; throw e; }
      msg.attachments.push({ filename: a.filename, content: Buffer.from(await r.arrayBuffer()), contentType: a.contentType });
    }
  }
  msg.html = mailHtml(subject, text, { attachNames: want.map((k) => ATTACH[k].filename), cta: safeCta(b.cta) });
  const tx = nodemailer.createTransport({
    host: process.env.MAIL_SMTP_HOST || "smtp.hostinger.com", port: 465, secure: true,
    auth: { user: process.env.MAIL_USER, pass: process.env.MAIL_PASS }
  });
  const info = await tx.sendMail(msg);
  // Hostinger gönderilenleri kendiliğinden kaydetmez: "Gönderilenler" klasörüne ekle
  try {
    const raw = await new Promise((res, rej) => {
      nodemailer.createTransport({ streamTransport: true, buffer: true }).sendMail(Object.assign({}, msg, { messageId: info.messageId }), (err, i) => err ? rej(err) : res(i.message));
    });
    const client = imapClient(); await client.connect();
    try { await client.append(await boxPath(client, "sent"), raw, ["\\Seen"]); } finally { await client.logout().catch(() => {}); }
  } catch (e) { /* kopya kaydedilemese de mail gitti */ }
  return { ok: true, id: info.messageId };
}

/* ---------- Ret bildirimi: başvuru reddedilince adaya otomatik mail ----------
 * Yetki: çağıranın kendi jetonuyla başvuru Firestore'dan okunabiliyorsa (kurallar: GK / ilgili departman) ve
 * başvurunun durumu gerçekten "Ret" ise gönderilir. Alıcı adresi tarayıcıdan değil, başvurudan alınır. */
const TYPE_TR = { ekip: "ekip", delege: "delege", moderator: "moderatör", akas: "AKAS" };
async function rejectNotify(appId, token, sender) {
  if (!/^(moderator|akas|delege|ekip)_[A-Za-z0-9]{10,64}$/.test(appId)) { const e = new Error("BAD_APP_ID"); e.http = 400; throw e; }
  const r = await fetch("https://firestore.googleapis.com/v1/projects/" + PROJECT + "/databases/(default)/documents/applications/" + encodeURIComponent(appId),
    { headers: { Authorization: "Bearer " + token } });
  if (r.status === 403 || r.status === 404) { const e = new Error("FORBIDDEN"); e.http = 403; throw e; }
  if (!r.ok) { const e = new Error("FIRESTORE_" + r.status); e.http = 502; throw e; }
  const f = (await r.json()).fields || {}, sv = (k) => (f[k] && f[k].stringValue) || "";
  if (sv("status") !== "Ret") { const e = new Error("NOT_REJECTED"); e.http = 409; throw e; }
  const email = sv("email"); if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { const e = new Error("NO_EMAIL"); e.http = 422; throw e; }
  const first = (sv("name") || "").trim().split(/\s+/)[0] || "";
  const type = sv("type"), dept = sv("dept");
  const what = type === "ekip" && dept ? dept + " departmanı ekip" : (TYPE_TR[type] || "");
  const text = "Merhaba" + (first ? " " + first : "") + ",\n\n" +
    "Zül Yükseliş Çalıştayı'na gösterdiğin ilgiye ve başvurun için ayırdığın zamana çok teşekkür ederiz.\n\n" +
    (what ? what.charAt(0).toUpperCase() + what.slice(1) + " başvurunu" : "Başvurunu") + " dikkatle değerlendirdik. Bu dönem çok sayıda nitelikli başvuru aldık; sınırlı kontenjan nedeniyle maalesef başvurunu olumlu sonuçlandıramadık.\n\n" +
    "Bu sonuç emeğinin ya da yeteneklerinin değersiz olduğu anlamına gelmiyor. Çalıştayımızı takip etmeye devam etmeni ve ileride açılacak başvurularda seni yeniden aramızda görmeyi çok isteriz.\n\n" +
    "Yolun açık olsun.\n\nSaygılarımızla,\n\nZül Yükseliş Çalıştayı Organizasyon Ekibi";
  const tx = nodemailer.createTransport({ host: process.env.MAIL_SMTP_HOST || "smtp.hostinger.com", port: 465, secure: true, auth: { user: process.env.MAIL_USER, pass: process.env.MAIL_PASS } });
  const subject = "Zül Yükseliş Çalıştayı · Başvurun hakkında";
  const msg = { from: { name: "Zül Yükseliş Çalıştayı", address: process.env.MAIL_USER }, to: email, subject, text, html: mailHtml(subject, text), headers: { "X-ZULCAL-Sender": sender, "X-ZULCAL-App": appId } };
  const info = await tx.sendMail(msg);
  try {
    const raw = await new Promise((res, rej) => nodemailer.createTransport({ streamTransport: true, buffer: true }).sendMail(Object.assign({}, msg, { messageId: info.messageId }), (err, i) => err ? rej(err) : res(i.message)));
    const client = imapClient(); await client.connect();
    try { await client.append(await boxPath(client, "sent"), raw, ["\\Seen"]); } finally { await client.logout().catch(() => {}); }
  } catch (e) {}
  return { ok: true, to: email };
}

/* ---------- Toplu mail: siteye kayıtlı herkese (yalnızca süper yetkili) ----------
 * Alıcılar tarayıcıdan gelmez; sunucu users koleksiyonunu çağıranın jetonuyla okur, banlıları çıkarır.
 * Gizlilik için herkes BCC'de, 40'arlı gruplar hâlinde gönderilir (kimse diğerlerinin adresini görmez). */
async function fsListAll(col, token, mask) {
  const out = []; let page = "";
  for (let i = 0; i < 40; i++) {
    const u = "https://firestore.googleapis.com/v1/projects/" + PROJECT + "/databases/(default)/documents/" + col + "?pageSize=300" +
      (mask ? "&mask.fieldPaths=" + mask : "") + (page ? "&pageToken=" + encodeURIComponent(page) : "");
    const r = await fetch(u, { headers: { Authorization: "Bearer " + token } });
    if (!r.ok) { const e = new Error("FIRESTORE_" + r.status); e.http = r.status === 403 ? 403 : 502; throw e; }
    const d = await r.json();
    (d.documents || []).forEach((x) => out.push(x));
    if (!d.nextPageToken) break; page = d.nextPageToken;
  }
  return out;
}
async function recipients(token) {
  const users = await fsListAll("users", token, "email");
  const bans = new Set((await fsListAll("bans", token, "uid").catch(() => [])).map((d) => d.name.split("/").pop()));
  const seen = new Set(), list = [];
  users.forEach((d) => {
    const uid = d.name.split("/").pop(), em = String((d.fields && d.fields.email && d.fields.email.stringValue) || "").trim().toLowerCase();
    if (!em || bans.has(uid) || seen.has(em) || !/^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(em)) return;
    seen.add(em); list.push(em);
  });
  return list;
}
async function bulk(b, token, sender, origin) {
  const list = await recipients(token);
  if (b.dry) return { count: list.length };
  const subject = String(b.subject || "").slice(0, 300), text = String(b.text || "");
  if (!subject.trim() || !text.trim() || text.length > 50000) { const e = new Error("BAD_TEXT"); e.http = 400; throw e; }
  if (Number(b.expect) !== list.length) { const e = new Error("COUNT_CHANGED"); e.http = 409; throw e; }
  const want = Array.isArray(b.attach) ? b.attach.filter((k) => ATTACH[k]).slice(0, 3) : [];
  const attachments = [];
  for (const k of want) { const a = ATTACH[k], r = await fetch(origin + a.path); if (!r.ok) { const e = new Error("ATTACH_FAILED"); e.http = 502; throw e; } attachments.push({ filename: a.filename, content: Buffer.from(await r.arrayBuffer()), contentType: a.contentType }); }
  const html = mailHtml(subject, text, { attachNames: want.map((k) => ATTACH[k].filename), footNote: "Bu e-postayı zulcal27.vercel.app'a kayıtlı olduğun için aldın.", cta: safeCta(b.cta) });
  const tx = nodemailer.createTransport({ host: process.env.MAIL_SMTP_HOST || "smtp.hostinger.com", port: 465, secure: true, pool: true, maxConnections: 2,
    auth: { user: process.env.MAIL_USER, pass: process.env.MAIL_PASS } });
  const from = { name: "Zül Yükseliş Çalıştayı", address: process.env.MAIL_USER };
  let sent = 0, failed = 0;
  for (let i = 0; i < list.length; i += 40) {
    const group = list.slice(i, i + 40);
    try { await tx.sendMail({ from, to: from, bcc: group, subject, text, html, attachments, headers: { "X-ZULCAL-Sender": sender, "X-ZULCAL-Bulk": "1" } }); sent += group.length; }
    catch (e) { failed += group.length; }
  }
  tx.close();
  try {
    const raw = await new Promise((res, rej) => nodemailer.createTransport({ streamTransport: true, buffer: true }).sendMail({ from, to: "Tüm kayıtlılar (" + list.length + " kişi) <" + process.env.MAIL_USER + ">", subject, text, html, attachments }, (err, i) => err ? rej(err) : res(i.message)));
    const client = imapClient(); await client.connect();
    try { await client.append(await boxPath(client, "sent"), raw, ["\\Seen"]); } finally { await client.logout().catch(() => {}); }
  } catch (e) {}
  return { ok: true, sent, failed, total: list.length };
}

module.exports = async (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  try {
    if (req.method !== "POST") { res.status(405).json({ code: "METHOD" }); return; }
    if (!process.env.MAIL_USER || !process.env.MAIL_PASS) { res.status(503).json({ code: "NOT_CONFIGURED" }); return; }
    const token = String(req.headers.authorization || "").replace(/^Bearer\s+/i, "");
    if (!token || token.length > 4096) { res.status(401).json({ code: "AUTH_REQUIRED" }); return; }
    const email = await whoIs(token);
    const b = typeof req.body === "string" ? JSON.parse(req.body || "{}") : (req.body || {});
    if (email && b.action === "reject") { res.status(200).json(await rejectNotify(String(b.appId || ""), token, email)); return; }
    if (!email || !(await allowed(email, token))) { res.status(403).json({ code: "FORBIDDEN" }); return; }
    const which = b.box === "sent" ? "sent" : "inbox";
    if (b.action === "list") { res.status(200).json(await listMail(which, Math.max(0, Math.min(200, parseInt(b.page, 10) || 0)))); return; }
    if (b.action === "read") {
      const uid = parseInt(b.uid, 10); if (!(uid > 0)) { res.status(400).json({ code: "BAD_UID" }); return; }
      const m = await readMail(which, uid); if (!m) { res.status(404).json({ code: "NOT_FOUND" }); return; }
      res.status(200).json(m); return;
    }
    if (b.action === "bulk") {
      if (!SUPERS.includes(email)) { res.status(403).json({ code: "SUPER_ONLY" }); return; }
      const host = String(req.headers["x-forwarded-host"] || req.headers.host || "zulcal27.vercel.app");
      const origin = /\.vercel\.app$/.test(host) ? "https://" + host : "https://zulcal27.vercel.app";
      res.status(200).json(await bulk(b, token, email, origin)); return;
    }
    if (b.action === "send") {
      const host = String(req.headers["x-forwarded-host"] || req.headers.host || "zulcal27.vercel.app");
      const origin = /\.vercel\.app$/.test(host) ? "https://" + host : "https://zulcal27.vercel.app";
      res.status(200).json(await sendMail(b, email, origin)); return;
    }
    res.status(400).json({ code: "BAD_ACTION" });
  } catch (e) {
    const code = e.authenticationFailed ? "MAIL_LOGIN_FAILED" : (e.message || "ERROR");
    res.status(e.http || (e.authenticationFailed ? 502 : 500)).json({ code: code });
  }
};

module.exports.mailHtml = mailHtml;
