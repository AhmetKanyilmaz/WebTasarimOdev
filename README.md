# Seyyah-ı Diyar (WebTasarimOdev)

Türkiye'nin keşfedilecek yerlerini tanıtan, gezi planı oluşturma, gezgin yorumları paylaşma ve şehir/yer temalı Adam Asmaca oyunu sunan statik web uygulaması.

## Mevcut Özellikler

- **Keşfedilecek Yerler & Harita (`index.html`):** Etkileşimli Türkiye haritası bağlantıları, 10 popüler destinasyon kartı ve gezgin yorumları listesi.
- **Gezi Planı Yönetimi (`gezi-plani-ekle.html`, `kayitli-planlar.html`):** Tarih aralığı ve bütçe doğrulamalı gezi planı ekleme, tabloda listeleme ve silme.
- **Gezginler Forumu (`gezginler-forum.html`):** Deneyim ve yorum paylaşımı (ana sayfada listelenir).
- **Adam Asmaca Oyunu (`adam-asmaca.html`):** Türkçe harf desteği, sanal ve fiziksel klavye ile şehir/yer tahmin oyunu.
- **Demo Kimlik Doğrulama (`login.html`, `register.html`):** İstemci tarafı form doğrulama demosu.
- **Kurumsal Sayfalar (`hakkimizda.html`, `iletisim.html`):** Platform hakkında bilgi ve demo iletişim formu.

## Kullanılan Teknolojiler

- HTML5
- CSS3 (Responsive Grid, Flexbox ve medya sorguları)
- Vanilla JavaScript (ES6+)
- Tarayıcı Depolama API'leri (`localStorage`, `sessionStorage`)
- Node.js `node:test` (Otomatik testler için, harici bağımlılık yok)

## Yerel Çalıştırma Talimatları

Proje herhangi bir derleme (build) adımı gerektirmez. Statik bir sunucu ile çalıştırabilirsiniz:

```bash
# Python ile
python -m http.server 8000

# veya Node.js ile
npx serve .
```

Ardından tarayıcıda `http://localhost:8000` adresini açın.

## Ekran Görüntüleri

Kayıtlı Gezi Planları sayfası (doğrulama sırasında alınan ekran görüntüsü):

![Kayıtlı Gezi Planları](docs/screenshots/kayitli-planlar.png)

## Test Talimatları

Node.js v22+ ile ek paket kurmadan testleri çalıştırabilirsiniz:

```bash
node --check myscript.js
node --test tests/app.test.js
```

## Demo Kimlik Doğrulama Sınırlamaları

- Bu proje tamamen statiktir ve **gerçek bir backend sunucusu veya veritabanı içermez**.
- `login.html` ve `register.html` sayfaları yalnızca **demo modunda** çalışır.
- Güvenlik gereği kullanıcı parolaları `localStorage` veya `sessionStorage` içine **kesinlikle yazılmaz**; yalnızca demo kullanıcı adı/e-posta bilgisi saklanır.

## Verilerin Tarayıcıda Saklanması

- Gezi planları (`geziPlanlari`), gezgin yorumları (`gezginYorumlari`) ve demo kullanıcı profili (`kullanici`) yalnızca kullanıcının kendi tarayıcısındaki `localStorage` alanında tutulur.
- Tarayıcı verileri temizlendiğinde veya farklı bir cihaz/tarayıcı kullanıldığında bu veriler taşınmaz.
