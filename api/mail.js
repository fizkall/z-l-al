/* Panel mail kutusu — Vercel sunucu fonksiyonu (/api/mail)
 *
 * info@zulcal.online kutusunu (Hostinger IMAP/SMTP) panelde okumak ve yanıtlamak için.
 * Şifre yalnızca Vercel ortam değişkeninde durur; tarayıcıya hiç gitmez.
 *
 * Vercel → Settings → Environment Variables:
 *   MAIL_USER    info@zulcal.online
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
 * Sitenin tasarımı: gökyüzü mavisi zemin, beyaz "sticker" kart (lacivert kontur + kayık gölge),
 * kırmızı-sarı vurgular, kayan şerit görünümlü bant, çimen yeşili alt bilgi.
 * Tablo düzeni ve satır içi stiller (Gmail, Outlook, iOS Mail uyumlu).
 * Panelde yazılan düz metin otomatik biçimlenir: boş satır = paragraf, "• " / "- " = liste, "> " = alıntı. */
const SITE = "https://www.zulcal.online";
const C = { sky: "#61cbf5", skyL: "#c9efff", card: "#ffffff", navy: "#0a2440", ink: "#0a2440", mute: "#4a6688", line: "#d6e6f5",
  red: "#e8231b", redD: "#b5150f", yellow: "#ffc928", cream: "#fff6dc", grass: "#5cc23a", grassD: "#2f7d22" };
const F = "'Nunito','Trebuchet MS',Arial,Helvetica,sans-serif";
const FH = "'Baloo 2','Arial Rounded MT Bold','Trebuchet MS',Arial,sans-serif";
const escH = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
function linkify(t) {
  const A = 'style="color:' + C.red + ';text-decoration:underline;font-weight:700"';
  return escH(t).replace(/\b(https?:\/\/[^\s<]+[^\s<.,;:!?)])/g, '<a href="$1" ' + A + '>$1</a>')
    .replace(/\b([A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,})\b/g, '<a href="mailto:$1" ' + A + '>$1</a>')
    .replace(/(^|[\s(])((?:www\.)?zulcal\.online)(\/[\w\-./#?=%&]*[\w/])?(?![\w@])/g, (m0, pre, host, path) => pre + '<a href="' + SITE + escH(path || "") + '" ' + A + '>' + host + (path || "") + "</a>");
}
function bodyHtml(text) {
  const P = 'margin:0 0 16px;font:16px/1.7 ' + F + ';color:' + C.ink;
  const blocks = String(text).replace(/\r/g, "").split(/\n{2,}/);
  return blocks.map((b) => {
    const lines = b.split("\n").filter((l) => l.trim() !== "");
    if (!lines.length) return "";
    if (lines.every((l) => /^\s*>/.test(l)))
      return '<div style="margin:6px 0 16px;padding:10px 14px;border-left:4px solid ' + C.yellow + ';background:' + C.cream + ';border-radius:0 12px 12px 0;font:14px/1.6 ' + F + ';color:' + C.mute + '">' + lines.map((l) => linkify(l.replace(/^\s*>\s?/, ""))).join("<br>") + "</div>";
    if (lines.every((l) => /^\s*(•|-|\*)\s+/.test(l))) {
      const kv = lines.every((l) => /^\s*(•|-|\*)\s+[^:]{1,40}:\s*\S/.test(l));
      return '<table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="margin:0 0 18px">' + lines.map((l) => {
        const t = l.replace(/^\s*(•|-|\*)\s+/, ""), m = kv && t.match(/^([^:]{1,40}):\s*(.+)$/);
        return '<tr><td width="24" valign="top" style="padding:7px 0;color:' + C.red + ';font:15px/1.5 ' + F + '">✦</td><td style="padding:7px 0;border-bottom:2px dashed ' + C.line + ';font:15px/1.5 ' + F + ';color:' + C.ink + '">' +
          (m ? '<b style="color:' + C.ink + '">' + linkify(m[1]) + '</b><span style="color:' + C.mute + '"> · ' + linkify(m[2]) + "</span>" : linkify(t)) + "</td></tr>";
      }).join("") + "</table>";
    }
    return '<p style="' + P + '">' + lines.map(linkify).join("<br>") + "</p>";
  }).join("");
}
function mailHtml(subject, text, opts) {
  if (opts && opts.style === "resmi") return formalHtml(subject, text, opts);
  const o = opts || {}, title = escH(subject || "Zül Yükseliş Çalıştayı");
  const head = escH(String(subject || "Zül Yükseliş Çalıştayı").replace(/^Zül Yükseliş Çalıştayı\s*[·\-–|:]\s*/, ""));
  const pre = escH(String(text).replace(/\s+/g, " ").slice(0, 120));
  const attach = (o.attachNames || []).map((n) => '<tr><td style="padding:12px 16px;border:2px solid ' + C.navy + ';border-radius:12px;background:' + C.cream + ';font:700 14px/1.4 ' + F + ';color:' + C.ink + '">📎&nbsp; ' + escH(n) + ' <span style="color:' + C.mute + ';font-weight:400">· ekte</span></td></tr>').join("");
  const star = '<span style="color:' + C.yellow + '">&nbsp;✦&nbsp;</span>';
  return '<!doctype html><html lang="tr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light only"><meta name="supported-color-schemes" content="light"><title>' + title + '</title>' +
    '<style>:root{color-scheme:light only}@media (max-width:620px){.zp{padding:26px 20px 24px!important}.zh{font-size:26px!important}}</style></head>' +
    '<body style="margin:0;padding:0;background:' + C.sky + '" bgcolor="' + C.sky + '">' +
    '<div style="display:none;max-height:0;overflow:hidden;opacity:0">' + pre + '</div>' +
    '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="' + C.sky + '" style="background:' + C.sky + ' linear-gradient(180deg,#1aa3ec 0%,#61cbf5 45%,#c9efff 100%)"><tr><td align="center" style="padding:26px 12px 0">' +
    '<table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:600px">' +
    // logo
    '<tr><td align="center" style="padding:6px 0 18px"><a href="' + SITE + '" style="text-decoration:none"><img src="' + SITE + '/assets/img/logo-zul.png" width="260" alt="Zül Yükseliş Çalıştayı" style="display:block;border:0;width:260px;max-width:70%;height:auto"></a></td></tr>' +
    // şerit
    '<tr><td align="center" bgcolor="' + C.red + '" style="background:' + C.red + ';border:3px solid ' + C.navy + ';border-radius:14px;padding:10px 8px;font:800 12px/1.3 ' + F + ';letter-spacing:1px;color:#ffffff;text-transform:uppercase">' +
    'Eğlence' + star + 'Etkileşim' + star + 'Özgür düşünce' + star + 'Deneyim</td></tr>' +
    '<tr><td style="height:18px;line-height:18px;font-size:0">&nbsp;</td></tr>' +
    // kart (lacivert kayık gölge: sağ + alt kalın kenar)
    '<tr><td style="border-right:7px solid ' + C.navy + ';border-bottom:7px solid ' + C.navy + ';border-radius:24px">' +
    '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr><td class="zp" bgcolor="' + C.card + '" style="background:' + C.card + ';border:3px solid ' + C.navy + ';border-radius:22px;padding:34px 34px 30px">' +
    '<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 14px"><tr><td bgcolor="' + C.navy + '" style="background:' + C.navy + ';border-radius:999px;padding:6px 12px;font:800 10px/1 ' + F + ';letter-spacing:3px;color:#ffffff">ZÜLÇAL\'27</td></tr></table>' +
    '<h1 class="zh" style="margin:0 0 22px;font:800 30px/1.15 ' + FH + ';color:' + C.red + '">' + head + '</h1>' +
    bodyHtml(text) +
    (attach ? '<table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="margin:8px 0 6px">' + attach + "</table>" : "") +
    '<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:24px 0 4px"><tr><td bgcolor="' + C.red + '" style="background:' + C.red + ';border:3px solid ' + C.navy + ';border-radius:14px;box-shadow:4px 4px 0 ' + C.navy + '">' +
    '<a href="' + escH(o.cta && o.cta.url || SITE) + '" style="display:inline-block;padding:14px 26px;font:800 16px/1 ' + F + ';color:#ffffff;text-decoration:none;border-radius:12px">' + escH(o.cta && o.cta.label || "zulcal.online'u ziyaret et →") + '</a></td></tr></table>' +
    '</td></tr></table></td></tr>' +
    '<tr><td style="height:26px;line-height:26px;font-size:0">&nbsp;</td></tr>' +
    "</table></td></tr>" +
    // çimen alt bilgi
    '<tr><td align="center" bgcolor="' + C.grass + '" style="background:' + C.grass + ';border-top:5px solid ' + C.grassD + ';padding:24px 16px 26px;font:13px/1.7 ' + F + ';color:#0f3d0a">' +
    '<div style="font:800 20px/1.2 ' + FH + ';color:#ffffff;margin-bottom:8px">Yeni nesil bir çalıştay kültürü</div>' +
    'Bu e-posta Zül Yükseliş Çalıştayı Organizasyon Ekibi tarafından gönderilmiştir.<br>' +
    (o.footNote ? escH(o.footNote) + '<br>' : '') +
    '<a href="' + SITE + '" style="color:#ffffff;font-weight:800;text-decoration:none">zulcal.online</a> &nbsp;·&nbsp; ' +
    '<a href="https://instagram.com/zulcal27" style="color:#ffffff;font-weight:800;text-decoration:none">@zulcal27</a> &nbsp;·&nbsp; ' +
    '<a href="mailto:info@zulcal.online" style="color:#ffffff;font-weight:800;text-decoration:none">info@zulcal.online</a>' +
    '<div style="margin-top:10px;color:#1f5a16">© 2026 ZÜLÇAL\'27</div></td></tr>' +
    "</table></body></html>";
}

/* ---------- RESMİ mail: kurumlara, okullara, sponsorlara ----------
 * Antetli kâğıt düzeni: beyaz sayfa, ince kırmızı-sarı üst çizgi, küçük logo, serif metin,
 * şerit/çizgi film öğesi yok. Buton yerine sade bağlantı; altta kurumsal iletişim bloğu. */
function formalHtml(subject, text, opts) {
  const o = opts || {}, title = escH(subject || "Zül Yükseliş Çalıştayı");
  const pre = escH(String(text).replace(/\s+/g, " ").slice(0, 120));
  const SERIF = "Georgia,'Times New Roman',Times,serif", SANS = "Arial,Helvetica,sans-serif";
  const ink = "#1c2430", soft = "#5b6573", rule = "#e3e6eb";
  const fixLinks = (h) => h.replace(/color:#e8231b;text-decoration:underline;font-weight:700/g, "color:" + ink + ";text-decoration:underline");
  const body = fixLinks(bodyHtml(text))
    .replace(/font:16px\/1\.7 [^;]+;color:#0a2440/g, "font:15px/1.75 " + SERIF + ";color:" + ink)
    .replace(/font:15px\/1\.5 [^;]+;color:#0a2440/g, "font:15px/1.6 " + SERIF + ";color:" + ink)
    .replace(/border-bottom:2px dashed #d6e6f5/g, "border-bottom:1px solid " + rule)
    .replace(/color:#e8231b;font:15px\/1\.5 [^"]+">✦/g, "color:" + soft + ";font:15px/1.5 " + SERIF + '">–')
    .replace(/border-left:4px solid #ffc928;background:#fff6dc;border-radius:0 12px 12px 0/g, "border-left:2px solid " + rule + ";background:#ffffff");
  const attach = (o.attachNames || []).map((n) => '<tr><td style="padding:8px 0;border-top:1px solid ' + rule + ';font:13px/1.4 ' + SANS + ';color:' + ink + '">Ek: ' + escH(n) + '</td></tr>').join("");
  const link = o.cta && o.cta.url ? '<p style="margin:18px 0 0;font:14px/1.6 ' + SANS + ';color:' + soft + '">' + escH(String(o.cta.label || "").replace(/\s*→\s*$/, "")) + ': <a href="' + escH(o.cta.url) + '" style="color:' + ink + '">' + escH(o.cta.url.replace(/^https?:\/\//, "")) + '</a></p>' : "";
  return '<!doctype html><html lang="tr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light only"><meta name="supported-color-schemes" content="light"><title>' + title + '</title>' +
    '<style>:root{color-scheme:light only}@media (max-width:620px){.fp{padding:28px 22px!important}}</style></head>' +
    '<body style="margin:0;padding:0;background:#f2f4f7" bgcolor="#f2f4f7">' +
    '<div style="display:none;max-height:0;overflow:hidden;opacity:0">' + pre + '</div>' +
    '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="#f2f4f7"><tr><td align="center" style="padding:28px 12px">' +
    '<table role="presentation" width="620" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:620px;background:#ffffff;border:1px solid ' + rule + '" bgcolor="#ffffff">' +
    // antet çizgisi
    '<tr><td style="font-size:0;line-height:0"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>' +
    '<td height="5" bgcolor="#e8231b" style="background:#e8231b;height:5px;width:70%"></td><td height="5" bgcolor="#ffc928" style="background:#ffc928;height:5px"></td></tr></table></td></tr>' +
    // antet
    '<tr><td class="fp" style="padding:26px 40px 18px;border-bottom:1px solid ' + rule + '"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>' +
    '<td width="110" valign="middle"><img src="' + SITE + '/assets/img/logo-zul.png" width="96" alt="Zül Yükseliş Çalıştayı" style="display:block;border:0;width:96px;height:auto"></td>' +
    '<td valign="middle" align="right" style="font:11px/1.6 ' + SANS + ';color:' + soft + ';letter-spacing:.5px"><b style="font:700 13px/1.4 ' + SANS + ';color:' + ink + ';letter-spacing:1.5px">ZÜL YÜKSELİŞ ÇALIŞTAYI</b><br>Organizasyon Kurulu · 2027<br>' +
    '<a href="' + SITE + '" style="color:' + soft + ';text-decoration:none">zulcal.online</a></td></tr></table></td></tr>' +
    // içerik
    '<tr><td class="fp" style="padding:34px 40px 10px">' +
    '<p style="margin:0 0 6px;font:11px/1.4 ' + SANS + ';letter-spacing:1.5px;text-transform:uppercase;color:' + soft + '">Konu</p>' +
    '<h1 style="margin:0 0 26px;font:700 21px/1.35 ' + SERIF + ';color:' + ink + '">' + title + '</h1>' +
    body +
    (attach ? '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:10px 0 0">' + attach + '</table>' : '') +
    link + '</td></tr>' +
    // imza bloğu
    '<tr><td class="fp" style="padding:20px 40px 34px"><table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr>' +
    '<td style="border-left:3px solid #e8231b;padding:2px 0 2px 14px;font:13px/1.6 ' + SANS + ';color:' + soft + '">' +
    '<b style="color:' + ink + '">Zül Yükseliş Çalıştayı 2027</b><br>' +
    '<a href="mailto:info@zulcal.online" style="color:' + soft + ';text-decoration:none">info@zulcal.online</a> · ' +
    '<a href="' + SITE + '" style="color:' + soft + ';text-decoration:none">www.zulcal.online</a> · ' +
    '<a href="https://instagram.com/zulcal27" style="color:' + soft + ';text-decoration:none">@zulcal27</a></td></tr></table></td></tr>' +
    '</table>' +
    '<p style="max-width:620px;margin:14px auto 0;font:11px/1.6 ' + SANS + ';color:#8a929e;text-align:center">' +
    (o.footNote ? escH(o.footNote) + ' ' : '') + 'Bu e-posta ve ekleri yalnızca alıcısına yöneliktir. Size yanlışlıkla ulaştıysa lütfen bize bildirip siliniz.</p>' +
    '</td></tr></table></body></html>';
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
  msg.html = mailHtml(subject, text, { attachNames: want.map((k) => ATTACH[k].filename), cta: safeCta(b.cta), style: b.style === "normal" ? "normal" : "resmi" });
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
  const html = mailHtml(subject, text, { attachNames: want.map((k) => ATTACH[k].filename), footNote: "Bu e-postayı zulcal.online'a kayıtlı olduğun için aldın.", cta: safeCta(b.cta), style: b.style === "resmi" ? "resmi" : "normal" });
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
      const host = String(req.headers["x-forwarded-host"] || req.headers.host || "zulcal.online");
      const origin = "https://" + (/\.vercel\.app$/.test(host) ? host : "zzzzzzzz-pi.vercel.app");
      res.status(200).json(await bulk(b, token, email, origin)); return;
    }
    if (b.action === "send") {
      const host = String(req.headers["x-forwarded-host"] || req.headers.host || "zulcal.online");
      const origin = "https://" + (/\.vercel\.app$/.test(host) ? host : "zzzzzzzz-pi.vercel.app");
      res.status(200).json(await sendMail(b, email, origin)); return;
    }
    res.status(400).json({ code: "BAD_ACTION" });
  } catch (e) {
    const code = e.authenticationFailed ? "MAIL_LOGIN_FAILED" : (e.message || "ERROR");
    res.status(e.http || (e.authenticationFailed ? 502 : 500)).json({ code: code });
  }
};

module.exports.mailHtml = mailHtml;
