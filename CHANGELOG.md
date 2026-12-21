# Changelog

## [Unreleased] - `feature/quality-improvements`

### Güvenlik
- `register.html` ve `myscript.js` üzerinden düz metin parola (`password`) saklama tamamen kaldırıldı.
- Önceden `localStorage` içinde kalmış düz metin parolaları otomatik temizleyen `sanitizeLegacyUserStorage()` eklendi.
- `login.html` ve `register.html` sayfalarına açık "Demo Modu" bildirimleri eklendi.
- `index.html` yorum listelemesinde `innerHTML` ile kullanıcı girdisi enjeksiyonu (XSS) kaldırılarak `textContent` tabanlı güvenli DOM oluşturmaya geçildi.

### Hata Düzeltmeleri ve Refactoring
- `myscript.js` içindeki yinelenen `DOMContentLoaded` blokları ve çift `#geziPlaniFormu` `submit` dinleyicileri birleştirildi; tek gönderimde çift kayıt oluşması engellendi.
- `readJsonArray()` ve `writeJsonValue()` ile `localStorage` okuma/yazma işlemlerine `try/catch` ve tip doğrulaması eklendi.
- Gezi planı eklemede tarih aralığı (`bitisTarihi >= baslangicTarihi`), bütçe (`>= 0`) ve boşluk doğrulamaları eklendi.
- `index.html` içindeki geçersiz iç içe `<body>`, fazla `</map>`, kırık `#turkey-map`/`#travelForm` konsol hataları ve Windows ters eğik çizgi (`\`) görsel yolları düzeltildi.
- `adam-asmaca.html` / `myscript.js` oyununda konsola kelime sızdıran `console.log` kaldırıldı, fiziksel klavye desteği ve temiz yeniden başlatma eklendi.
- `iletisim.html` için `viewport` meta etiketi ve demo form gönderim işleyicisi eklendi.

### Responsive ve Erişilebilirlik
- `style.css` içindeki `@media (max-width: 768px)` sözdizimi hatası düzeltildi; `1140px` kırılma noktası ile `1024px` masaüstü/dizüstü görünümde navbar taşması önlendi.
- Tüm etkileşimli öğelere `:focus-visible` odak göstergeleri, durum/hata alanlarına `role="status"`, `role="alert"` ve `aria-live="polite"` eklendi.

### Test ve CI
- `tests/app.test.js` (8 otomatik test) ve `.github/workflows/quality-check.yml` eklendi.
