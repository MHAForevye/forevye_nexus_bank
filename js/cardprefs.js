/* Forevye Nexus — kart tercihleri (cihaz yedeği).
 * Sunucudaki kart kuralları dosyası eskiyse QR kapatma (qrEnabled) ve çip seçimi (chipPicked) kayıtta düşer;
 * bu yüzden QR editörde kapalı görünür, bankada yeniden açılır. Burada, kullanıcının son tercihi kart başına bu cihazda
 * saklanır ve kart sunucudan geldiğinde üstüne uygulanır. Sunucu alanı koruyorsa (güncel kurallar) bu kayıt otomatik silinir.
 * Sunucu sürümü bizim kaydımızdan yeniyse (başka cihazdan düzenlenmişse) yerel tercih yok sayılır. */
(function (root) {
  'use strict';
  var KEY = 'fnx.cardprefs.v1';
  function read() { try { var o = JSON.parse(root.localStorage.getItem(KEY) || '{}'); return o && typeof o === 'object' ? o : {}; } catch (e) { return {}; } }
  function write(o) { try { root.localStorage.setItem(KEY, JSON.stringify(o)); return true; } catch (e) { return false; } }
  function ver(d) { return d && isFinite(d.version) ? Number(d.version) : 0; }
  // İstemcinin gönderdiği tasarım (sent) ile sunucunun döndürdüğü (got) karşılaştırılır; fark varsa yerelde saklanır.
  // Dönüş: sunucunun saklamadığı alanların listesi (['qr'] / ['chip']).
  function remember(cardId, sent, got) {
    if (!cardId || !sent || !got) return [];
    var o = read(), p = {}, lost = [];
    var wantQr = sent.qrEnabled !== false, gotQr = got.qrEnabled !== false;
    if (wantQr !== gotQr) { p.qr = wantQr; lost.push('qr'); }
    if (sent.chipPicked === true && got.chipPicked !== true) { p.chip = true; lost.push('chip'); }
    if (lost.length) { p.v = ver(got); o[String(cardId)] = p; } else delete o[String(cardId)];
    write(o);
    return lost;
  }
  function apply(design, cardId) {
    if (!design || !cardId) return design;
    var o = read(), p = o[String(cardId)];
    if (!p) return design;
    if (ver(design) > (p.v || 0)) { delete o[String(cardId)]; write(o); return design; }   // başka yerden güncellenmiş
    var out = {}, k; for (k in design) out[k] = design[k];
    if (p.qr === true || p.qr === false) out.qrEnabled = p.qr;
    if (p.chip === true) out.chipPicked = true;
    return out;
  }
  root.FNXCardPrefs = { remember: remember, apply: apply };
})(typeof window !== 'undefined' ? window : globalThis);
