# Baseline Denetim Raporu (Phase 1)

**Tarih:** 2026-12-21  
**Dal:** `feature/quality-improvements`  
**Kapsam:** Tüm HTML, CSS ve Vanilla JavaScript dosyaları

---

## 1. Bilinen Denetim Bulgularının Doğrulanması

| # | Bulgu | Durum | Kanıt / Konum |
|---|-------|-------|---------------|
| 1 | Parolanın düz metin olarak `localStorage` içerisinde saklanması | **Doğrulandı** | `register.html:74-81` — `user` nesnesi `password` alanını düz metin olarak içeriyor ve `localStorage.setItem("kullanici", JSON.stringify(user))` ile kaydediliyor. |
| 2 | Tekrarlanan `DOMContentLoaded` blokları ve form event listener'ları | **Doğrulandı** | `myscript.js:4-48` ve `myscript.js:284-334` — İki ayrı `DOMContentLoaded` dinleyicisi aynı `#geziPlaniFormu` formuna iki kez `submit` dinleyicisi bağlıyor ve `oyunBaslat()` ile `yorumlariGoster()` çağrılarını yineliyor. |
| 3 | Gezi planlarında çift kayıt oluşma riski | **Doğrulandı** | `myscript.js:20-37` ve `myscript.js:302-317` — Çift `submit` dinleyicisi nedeniyle tek form gönderiminde `yeniGeziPlaniEkle()` iki kez tetikleniyor ve aynı plan `localStorage`'a iki kez yazılıyor. |
| 4 | `localStorage` verilerinin `JSON.parse` sırasında hata yönetiminin eksikliği | **Doğrulandı** | `myscript.js:179`, `index.html:246, 268`, `gezginler-forum.html:73` — `try/catch` bloğu ve tip/dizi doğrulaması yok; bozuk JSON verisi uygulamayı durduruyor. |
| 5 | Gerçek backend olmamasına rağmen gerçek kimlik doğrulama izlenimi | **Doğrulandı** | `login.html:66-96` ve `register.html:60-87` — Demo modu uyarısı yok; `login.html` yalnızca `@` ve 6 karakter kontrolü yapıp başarılı giriş mesajı veriyor. |

---

## 2. Ek Bulgular

### 2.1 Güvenlik ve Veri Doğrulama
- **XSS Riski (`index.html:256-261`):** `yorumDiv.innerHTML` içinde `yorum.name`, `yorum.location`, `yorum.date` ve `yorum.experience` kullanıcı girdileri doğrudan HTML'e enjekte ediliyor.
- **Doğrulama Eksiklikleri (`gezi-plani-ekle.html`, `myscript.js`):**
  - Bitiş tarihinin başlangıç tarihinden önce olup olmadığı kontrol edilmiyor.
  - Negatif veya geçersiz bütçe değerleri JavaScript tarafında engellenmiyor.
  - Boşluklardan oluşan (`"   "`) metinler geçerli kabul ediliyor.
  - `register.html` ve `login.html` formlarında e-posta/şifre doğrulamaları tutarsız.

### 2.2 Konsol Hataları ve Kırık Kodlar
- **`index.html:64-149`:** Var olmayan `#turkey-map` ve `.map-container` elementleri aranıyor; `mapContainer.appendChild(tooltip)` satırı `TypeError` fırlatıyor.
- **`index.html:283-317`:** Var olmayan `#travelForm` ve `#commentsList` elementleri aranıyor; `form.addEventListener(...)` satırı `TypeError` fırlatıyor.
- **`index.html:35-55`:** `<main>` içinde geçersiz iç içe `<body>` etiketi ve fazladan `</map>` kapanış etiketi var.
- **`index.html:36, 165-229`:** Görsel yollarında Windows ters eğik çizgisi (`images\Turkey.png`, `images\yedigoller.jpg` vb.) kullanılmış; platformlar arası uyumluluk için `/` kullanılmalı.
- **`index.html:21`:** Nav listesinde kapanmamış fazla `<li>` etiketi mevcut.
- **`index.html:154-233`:** `<div class="destination-list">` içinde doğrudan `<li>` kullanılmış (`<ul>` olmalı).

### 2.3 JavaScript Kalitesi ve Oyun Mekaniği
- **Adam Asmaca (`myscript.js:54-169`):**
  - `kelimeSecOyun()` seçilen kelimeyi `console.log` ile konsola yazdırıyor.
  - `oyunBaslat()` sayfa yüklendiğinde iki kez çağrılıyor.
  - Fiziksel klavye desteği ve erişilebilirlik (`aria-live`, `type="button"`) eksik.
  - Yeniden başlatma sırasında mesaj rengi sıfırlanmıyor.

### 2.4 Responsive Tasarım ve Erişilebilirlik
- **`style.css:423-426`:** `@media (max-width: 768px)` bloğu içinde `html` seçicisinin süslü parantezleri eksik/hatalı yorumlanmış; bu durum altındaki `nav` kuralını bozuyor.
- **`iletisim.html`:** `<meta name="viewport" content="width=device-width, initial-scale=1.0">` etiketi eksik ve formun `submit` işleyicisi yok.
- **`kayitli-planlar.html:8-60`:** `style.css` ile çakışan satır içi `<style>` bloğu var.
- **Odak Göstergeleri (Focus):** Link ve butonlarda belirgin `:focus-visible` stili eksik.
- **Görsel `alt` Metni (`index.html:36`):** Türkiye haritası görselinin `alt` metni `"Takım Logoları Haritası"` olarak kalmış.

---

## 3. Dosya Envanteri
- HTML: `index.html`, `adam-asmaca.html`, `gezginler-forum.html`, `gezi-plani-ekle.html`, `kayitli-planlar.html`, `hakkimizda.html`, `iletisim.html`, `login.html`, `register.html`
- CSS: `style.css`
- JS: `myscript.js`
- Görseller: `images/` (11 adet dosya)
