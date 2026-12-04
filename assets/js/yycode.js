/* =========================================================================
   ZÜL KOD — 8 haneli özel görsel kod
   -------------------------------------------------------------------------
   Yapı (yarıçap R = 1):
   • Merkez (r < 0.33): Zül sembolü (yön doğrulamasında da kullanılır)
   • Veri halkası (0.355–0.88): 8 siyah dilim (her biri 1 hane), dilimler beyaz
     ayırıcı çizgilerle bölünür. Her dilimde 4 eşmerkezli hücre = 4 bit (BCD)
     + 1 eşlik (parite) hücresi (en içte). Bit 1 → krem/beyaz nokta, bit 0 → siyah.
   • Yön halkası (0.90–0.98): yalnızca 0. dilimde krem işaret (okuma yönü),
     diğer 7 dilim siyah → döndürülmüş okumalar ayırt edilir.
   • 8. hane kontrol hanesidir (ağırlıklı mod 10) → yanlış okumalar elenir.
   ========================================================================= */
(function () {
  "use strict";
  var W = [3, 7, 1, 3, 7, 1, 3];
  var BANDS = [0.355, 0.46, 0.565, 0.67, 0.775, 0.88];   // 4 veri + 1 eşlik bandı
  var MARK = [0.905, 0.98];
  var INK = "#070707", CREAM = "#f3e6c8", RED = "#d91b14";

  function checkDigit(d7) { var s = 0; for (var i = 0; i < 7; i++) s += (+d7[i]) * W[i]; return String((10 - (s % 10)) % 10); }
  function isValid(code) { return /^\d{8}$/.test(code) && checkDigit(code.slice(0, 7)) === code[7]; }
  function generate() {
    var b = "";
    var rnd = (window.crypto && crypto.getRandomValues) ? crypto.getRandomValues(new Uint32Array(7)) : null;
    for (var i = 0; i < 7; i++) b += String(rnd ? rnd[i] % 10 : Math.floor(Math.random() * 10));
    if (b[0] === "0") b = String(1 + (+b[0] + 1) % 9) + b.slice(1); // baştaki 0'dan kaçın (okunurluk)
    return b + checkDigit(b);
  }
  function format(code) { return String(code || "").replace(/\D/g, "").replace(/^(\d{4})(\d{0,4}).*$/, "$1 $2").trim(); }

  /* ---------------- SVG üretimi ---------------- */
  function pol(r, a) { return [r * Math.cos(a), r * Math.sin(a)]; }
  function sector(r1, r2, a1, a2) {
    var p1 = pol(r2, a1), p2 = pol(r2, a2), p3 = pol(r1, a2), p4 = pol(r1, a1), large = (a2 - a1) > Math.PI ? 1 : 0;
    return "M" + p1[0].toFixed(4) + " " + p1[1].toFixed(4) + "A" + r2 + " " + r2 + " 0 " + large + " 1 " + p2[0].toFixed(4) + " " + p2[1].toFixed(4) +
      "L" + p3[0].toFixed(4) + " " + p3[1].toFixed(4) + "A" + r1 + " " + r1 + " 0 " + large + " 0 " + p4[0].toFixed(4) + " " + p4[1].toFixed(4) + "Z";
  }
  function svg(code, opts) {
    opts = opts || {};
    if (!isValid(code)) throw new Error("Geçersiz kod");
    var size = opts.size || 320, sw = Math.PI / 4, start = -Math.PI / 2, gap = 0.035, out = [];
    // dış zemin
    out.push('<circle r="1.06" fill="' + CREAM + '"/><circle r="1.0" fill="' + INK + '"/>');
    // yön işareti (0. dilim)
    out.push('<path d="' + sector(MARK[0], MARK[1], start + gap, start + sw - gap) + '" fill="' + CREAM + '"/>');
    // veri hücreleri
    for (var i = 0; i < 8; i++) {
      var n = +code[i], a1 = start + i * sw + gap, a2 = start + (i + 1) * sw - gap;
      var par = ((n >> 3) ^ (n >> 2) ^ (n >> 1) ^ n) & 1;
      for (var b = 0; b < 5; b++) {
        var bit = b === 0 ? par : (n >> (4 - b)) & 1;   // en iç bant: eşlik, sonra 8-4-2-1
        if (bit) out.push('<path d="' + sector(BANDS[b] + 0.008, BANDS[b + 1] - 0.008, a1 + 0.012, a2 - 0.012) + '" fill="' + CREAM + '"/>');
      }
    }
    // beyaz ayırıcı çizgiler
    for (var k = 0; k < 8; k++) { var a = start + k * sw, p = pol(0.345, a), q = pol(1.0, a); out.push('<line x1="' + p[0].toFixed(4) + '" y1="' + p[1].toFixed(4) + '" x2="' + q[0].toFixed(4) + '" y2="' + q[1].toFixed(4) + '" stroke="#ffffff" stroke-width="0.022"/>'); }
    out.push('<circle r="0.345" fill="none" stroke="#ffffff" stroke-width="0.016"/><circle r="0.89" fill="none" stroke="#ffffff" stroke-width="0.010"/>');
    // merkez: "Yükseliş" işareti — sol yarı krem, sağ yarı koyu, ortada krem ok.
    // Okuyucunun yön doğrulaması bu düzene bakar: sağ koyu, sol açık, (0,-0.15) açık.
    out.push('<circle r="0.30" fill="' + CREAM + '"/>' +
      '<path d="M0 -0.30 A0.30 0.30 0 0 1 0 0.30 Z" fill="' + INK + '"/>' +
      '<path d="M0 -0.255 L0.11 -0.105 L0.042 -0.105 L0.042 0.20 L-0.042 0.20 L-0.042 -0.105 L-0.11 -0.105 Z" fill="' + CREAM + '" stroke="' + INK + '" stroke-width="0.022" stroke-linejoin="round"/>' +
      '<circle cx="-0.15" cy="0.17" r="0.035" fill="' + RED + '"/>');
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="-1.08 -1.08 2.16 2.16" width="' + size + '" height="' + size + '" role="img" aria-label="Zül kod ' + format(code) + '">' +
      '<title>Zül kod ' + format(code) + '</title>' + out.join("") + '</svg>';
  }
  /* PNG (indirmek için) */
  function png(code, px, label) {
    return new Promise(function (res, rej) {
      var img = new Image(), s = svg(code, { size: px });
      img.onload = function () {
        var pad = Math.round(px * 0.08), h = px + pad * 2 + (label ? Math.round(px * 0.22) : 0);
        var c = document.createElement("canvas"); c.width = px + pad * 2; c.height = h;
        var x = c.getContext("2d"); x.fillStyle = "#050505"; x.fillRect(0, 0, c.width, c.height);
        x.drawImage(img, pad, pad, px, px);
        if (label) { x.fillStyle = CREAM; x.textAlign = "center"; x.font = "600 " + Math.round(px * 0.075) + "px 'IBM Plex Sans', sans-serif"; x.fillText(format(code), c.width / 2, px + pad * 2 + px * 0.06);
          x.fillStyle = "#b9ab8e"; x.font = Math.round(px * 0.045) + "px 'IBM Plex Sans', sans-serif"; x.fillText(label, c.width / 2, px + pad * 2 + px * 0.14); }
        c.toBlob(function (b) { b ? res(b) : rej(new Error("png")); }, "image/png");
      };
      img.onerror = rej;
      img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(s);
    });
  }

  /* ---------------- Çözücü ----------------
     lum: Float32Array/Uint8 gri tonlama (w*h), cx, cy, R piksel cinsinden tahmini merkez/yarıçap.
     Döndürme, ölçek ve merkez kaymalarını tarar; yön işareti + BCD + kontrol hanesiyle doğrular. */
  var PTS = (function () {
    var sw = Math.PI / 4, pts = [], i, b;
    for (i = 0; i < 8; i++) { var am = -Math.PI / 2 + sw / 2 + i * sw, rm = (MARK[0] + MARK[1]) / 2; pts.push([rm * Math.cos(am), rm * Math.sin(am)]); }
    for (i = 0; i < 8; i++) for (b = 0; b < 5; b++) { var ad = -Math.PI / 2 + sw / 2 + i * sw, rd = (BANDS[b] + BANDS[b + 1]) / 2; pts.push([rd * Math.cos(ad), rd * Math.sin(ad)]); }
    // merkez sembolü: sağ yarı siyah (2), sol yarı krem (2), üst göz krem (1)
    pts.push([0.21, 0.02], [0.20, -0.07], [-0.21, 0.02], [-0.20, 0.07], [0, -0.15]);
    return pts;
  })();
  var NP = PTS.length, SYM = 48;
  function parity(n) { return ((n >> 3) ^ (n >> 2) ^ (n >> 1) ^ n) & 1; }
  // Tek aday (merkez, yarıçap, açı) için dene. Başarılıysa {code, score}, değilse {fail: neden}
  function evalCand(lum, w, h, cx, cy, R, deg, vals, sorted) {
    var th = deg * Math.PI / 180, co = Math.cos(th), sn = Math.sin(th), j, i, b;
    function at(p) {
      var x = (cx + R * (p[0] * co - p[1] * sn)) | 0, y = (cy + R * (p[0] * sn + p[1] * co)) | 0;
      if (x < 1 || y < 1 || x >= w - 1 || y >= h - 1) return -1;
      var o = y * w + x; return (lum[o] + lum[o - 1] + lum[o + 1] + lum[o - w] + lum[o + w]) / 5;
    }
    var m0 = 0, mOther = 0;
    for (j = 0; j < 8; j++) { var v = at(PTS[j]); if (v < 0) return { fail: "edge" }; vals[j] = v; if (j === 0) m0 = v; else if (v > mOther) mOther = v; }
    if (m0 - mOther < 20) return { fail: "marker" };
    for (j = 8; j < NP; j++) { var v2 = at(PTS[j]); if (v2 < 0) return { fail: "edge" }; vals[j] = v2; }
    // Otsu eşiği
    sorted.set(vals); sorted.sort();
    var lo = sorted[0], hi = sorted[NP - 1]; if (hi - lo < 40) return { fail: "contrast" };
    var tot = 0, tot2 = 0; for (j = 0; j < NP; j++) { tot += sorted[j]; tot2 += sorted[j] * sorted[j]; }
    var mean = tot / NP, varT = tot2 / NP - mean * mean, sumB = 0, bestB = -1, thr = 0;
    for (j = 0; j < NP - 1; j++) {
      sumB += sorted[j]; var wB = (j + 1) / NP, mB = sumB / (j + 1), mF = (tot - sumB) / (NP - j - 1), bt = wB * (1 - wB) * (mB - mF) * (mB - mF);
      if (bt > bestB) { bestB = bt; thr = (sorted[j] + sorted[j + 1]) / 2; }
    }
    var score = varT > 0 ? bestB / varT : 0; if (score < 0.85) return { fail: "otsu", score: score };
    if (!(vals[0] > thr)) return { fail: "marker0" };
    for (j = 1; j < 8; j++) if (vals[j] > thr) return { fail: "markerN" };
    if (vals[SYM] > thr || vals[SYM + 1] > thr || vals[SYM + 2] < thr || vals[SYM + 3] < thr || vals[SYM + 4] < thr) return { fail: "symbol" };
    var digits = "";
    for (i = 0; i < 8; i++) {
      var n = 0; for (b = 1; b < 5; b++) n = (n << 1) | (vals[8 + i * 5 + b] > thr ? 1 : 0);
      if (n > 9) return { fail: "bcd" };
      if ((vals[8 + i * 5] > thr ? 1 : 0) !== parity(n)) return { fail: "parity" };
      digits += n;
    }
    if (!isValid(digits)) return { fail: "check" };
    if (/^0+$/.test(digits)) return { fail: "zero" };
    return { code: digits, score: score };
  }
  function decodeGray(lum, w, h, cx0, cy0, R0) {
    var vals = new Float32Array(NP), sorted = new Float32Array(NP), best = null, votes = {};
    var scales = [1, 0.93, 1.07, 0.86, 1.14, 0.79, 1.21, 0.72, 0.66, 0.6, 1.3], offs = [];
    for (var ox = -2; ox <= 2; ox++) for (var oy = -2; oy <= 2; oy++) offs.push([ox, oy]);
    for (var si = 0; si < scales.length; si++) {
      var R = R0 * scales[si], step = R * 0.05;
      for (var oi = 0; oi < offs.length; oi++) {
        var cx = cx0 + offs[oi][0] * step, cy = cy0 + offs[oi][1] * step;
        for (var deg = 0; deg < 360; deg += 2) {
          var r = evalCand(lum, w, h, cx, cy, R, deg, vals, sorted);
          if (!r.code) continue;
          var vk = votes[r.code] || (votes[r.code] = { n: 0, s: 0 }); vk.n++; vk.s += r.score;
        }
      }
    }
    // Doğru kod çok sayıda komşu açı/ölçek/kaymada tekrar tekrar okunur; tesadüfi eşleşmeler tekildir.
    var second = 0;
    for (var c in votes) { var v = votes[c]; if (!best || v.s > best.weight) { if (best) second = Math.max(second, best.weight); best = { code: c, weight: v.s, n: v.n, score: v.s / v.n }; } else second = Math.max(second, v.s); }
    window.YYCode && (YYCode._lastVotes = votes);
    if (!best) return null;
    // Doğru kod komşu açı/ölçek/kaymalarda defalarca okunur; hatalı hizalamalardan gelen okumalar azınlıkta kalır.
    if (best.n < 4 || best.weight < second * 2.5) return null;
    best.margin = best.score * 100;
    return best;
  }
  function probe(lum, w, h, cx, cy, R, deg) { return evalCand(lum, w, h, cx, cy, R, deg, new Float32Array(NP), new Float32Array(NP)); }
  function decodeCanvas(ctx, w, h) {
    var d = ctx.getImageData(0, 0, w, h).data, lum = new Float32Array(w * h);
    for (var i = 0, j = 0; i < d.length; i += 4, j++) lum[j] = d[i] * 0.299 + d[i + 1] * 0.587 + d[i + 2] * 0.114;
    return decodeGray(lum, w, h, w / 2, h / 2, Math.min(w, h) / 2 * 0.86);
  }

  /* ---------------- Kamera okuyucu ---------------- */
  var esc = function (s) { return window.YYesc ? YYesc(s) : String(s); };
  function scanner(opts) {
    opts = opts || {};
    var o = document.createElement("div"), stream = null, timer = null, done = false;
    o.className = "scan-wrap"; o.setAttribute("role", "dialog"); o.setAttribute("aria-modal", "true"); o.setAttribute("aria-label", "Zül kod okut");
    o.innerHTML = '<div class="scan"><div class="scan-top"><b>' + esc(opts.title || "Kodu okut") + '</b><button type="button" class="scan-x" aria-label="Kapat">×</button></div>' +
      '<div class="scan-view"><video playsinline muted autoplay></video><div class="scan-guide" aria-hidden="true"></div><div class="scan-msg">Kodu daireye ortala</div></div>' +
      '<form class="scan-manual"><label class="sr-only" for="scan-in">Kod ya da isim</label><input id="scan-in" autocomplete="off" placeholder="8 haneli kod ya da isim yaz" inputmode="text"><button class="btn sm" type="submit">Bul</button></form></div>';
    document.body.appendChild(o);
    var video = o.querySelector("video"), msg = o.querySelector(".scan-msg"), cv = document.createElement("canvas"), N = 300;
    cv.width = N; cv.height = N; var ctx = cv.getContext("2d", { willReadFrequently: true });
    function close() { done = true; clearTimeout(timer); if (stream) stream.getTracks().forEach(function (t) { t.stop(); }); o.remove(); document.removeEventListener("keydown", onKey); }
    function onKey(e) { if (e.key === "Escape") close(); }
    function finish(res) { if (done) return; if (navigator.vibrate) navigator.vibrate(60); close(); if (opts.onResult) opts.onResult(res); }
    o.querySelector(".scan-x").onclick = close;
    o.addEventListener("click", function (e) { if (e.target === o) close(); });
    document.addEventListener("keydown", onKey);
    o.querySelector(".scan-manual").onsubmit = function (e) {
      e.preventDefault(); var v = o.querySelector("#scan-in").value.trim(); if (!v) return;
      var digits = v.replace(/\s/g, "");
      if (/^\d{8}$/.test(digits)) { if (!isValid(digits)) { msg.textContent = "Kod geçersiz (kontrol hanesi tutmuyor)"; msg.classList.add("err"); return; } finish({ code: digits, manual: true }); }
      else finish({ query: v, manual: true });
    };
    var last = null; // aynı kod art arda iki karede okunursa kabul
    function tick() {
      if (done) return;
      if (video.readyState >= 2 && video.videoWidth) {
        var vw = video.videoWidth, vh = video.videoHeight, side = Math.min(vw, vh) * 0.72;
        ctx.drawImage(video, (vw - side) / 2, (vh - side) / 2, side, side, 0, 0, N, N);
        var r = decodeCanvas(ctx, N, N);
        if (r) { if (last === r.code) { finish({ code: r.code }); return; } last = r.code; } else last = null;
      }
      timer = setTimeout(tick, 120);
    }
    if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
      navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: "environment" }, width: { ideal: 1280 }, height: { ideal: 1280 } }, audio: false })
        .then(function (s) { stream = s; if (done) { close(); return; } video.srcObject = s; video.play().catch(function () {}); tick(); })
        .catch(function () { msg.textContent = "Kamera açılamadı. Kodu ya da ismi aşağıya yaz."; msg.classList.add("err"); o.querySelector("#scan-in").focus(); });
    } else { msg.textContent = "Bu cihazda kamera desteklenmiyor. Kodu ya da ismi yaz."; msg.classList.add("err"); }
    return { close: close };
  }

  window.YYCode = { generate: generate, isValid: isValid, checkDigit: checkDigit, format: format, svg: svg, png: png, decodeGray: decodeGray, decodeCanvas: decodeCanvas, _probe: probe, scanner: scanner };
})();
