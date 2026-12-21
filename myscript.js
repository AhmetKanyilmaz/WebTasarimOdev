// =====================================================
// YARDIMCI DEPOLAMA VE DOĞRULAMA FONKSİYONLARI
// =====================================================

const STORAGE_KEYS = {
    PLANS: 'geziPlanlari',
    COMMENTS: 'gezginYorumlari',
    USER: 'kullanici',
    DEMO_SESSION: 'demoOturum'
};

/**
 * localStorage üzerinden güvenli şekilde JSON dizi okur.
 * Bozuk JSON veya dizi olmayan değerlerde uygulamayı durdurmadan boş dizi döner.
 * @param {string} key
 * @returns {Array}
 */
function readJsonArray(key) {
    try {
        const raw = localStorage.getItem(key);
        if (!raw) return [];
        const parsed = JSON.parse(raw);
        if (!Array.isArray(parsed)) {
            console.warn(`Depolama uyarısı: "${key}" dizi formatında değil, sıfırlandı.`);
            return [];
        }
        return parsed;
    } catch (error) {
        console.warn(`Depolama uyarısı: "${key}" okunurken JSON ayrıştırma hatası oluştu.`, error);
        return [];
    }
}

/**
 * localStorage'a güvenli şekilde JSON veri yazar.
 * @param {string} key
 * @param {*} value
 * @returns {boolean}
 */
function writeJsonValue(key, value) {
    try {
        localStorage.setItem(key, JSON.stringify(value));
        return true;
    } catch (error) {
        console.warn(`Depolama uyarısı: "${key}" kaydedilemedi.`, error);
        return false;
    }
}

/**
 * Önceden saklanmış düz metin parola verilerini temizler.
 */
function sanitizeLegacyUserStorage() {
    try {
        const raw = localStorage.getItem(STORAGE_KEYS.USER);
        if (!raw) return;
        const parsed = JSON.parse(raw);
        if (!parsed || typeof parsed !== 'object') {
            localStorage.removeItem(STORAGE_KEYS.USER);
            return;
        }
        if ('password' in parsed || 'confirmPassword' in parsed) {
            const safeUser = {
                username: typeof parsed.username === 'string' ? parsed.username : '',
                email: typeof parsed.email === 'string' ? parsed.email : '',
                demoMode: true
            };
            localStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(safeUser));
        }
    } catch (error) {
        console.warn('Eski kullanıcı verisi bozuk olduğu için temizlendi.', error);
        try {
            localStorage.removeItem(STORAGE_KEYS.USER);
        } catch (_) {
            // Depolama erişimi yoksa sessizce geç
        }
    }
}

/**
 * Tarih string'ini Türkçe yerel biçimde döndürür.
 * @param {string} dateStr
 * @returns {string}
 */
function formatDateTr(dateStr) {
    if (!dateStr || typeof dateStr !== 'string') return '-';
    const parts = dateStr.split('-');
    if (parts.length !== 3) return '-';
    const year = Number(parts[0]);
    const month = Number(parts[1]);
    const day = Number(parts[2]);
    const date = new Date(year, month - 1, day);
    if (
        Number.isNaN(date.getTime()) ||
        date.getFullYear() !== year ||
        date.getMonth() !== month - 1 ||
        date.getDate() !== day
    ) {
        return '-';
    }
    return date.toLocaleDateString('tr-TR');
}

/**
 * Basit e-posta biçimi kontrolü.
 * @param {string} email
 * @returns {boolean}
 */
function isValidEmail(email) {
    if (typeof email !== 'string') return false;
    const trimmed = email.trim();
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed);
}

/**
 * Benzersiz plan ID'si üretir.
 * @returns {string}
 */
let idCounter = 0;
function generatePlanId() {
    idCounter += 1;
    return `${Date.now()}-${idCounter}`;
}

/**
 * Gezi planı girdilerini doğrular ve normalize eder.
 * @param {Object} rawPlan
 * @returns {{valid: boolean, errors: string[], plan?: Object}}
 */
function validateTravelPlan(rawPlan) {
    const errors = [];
    const gidilecekYer = (rawPlan.gidilecekYer || '').trim();
    const baslangicTarihi = (rawPlan.baslangicTarihi || '').trim();
    const bitisTarihi = (rawPlan.bitisTarihi || '').trim();
    const konaklamaTuru = (rawPlan.konaklamaTuru || 'Diğer').trim();
    const aktiviteler = (rawPlan.aktiviteler || '').trim();
    const ekNotlar = (rawPlan.ekNotlar || '').trim();
    const rawButce = rawPlan.butceTahmini !== undefined && rawPlan.butceTahmini !== null
        ? String(rawPlan.butceTahmini).trim()
        : '';

    if (!gidilecekYer) {
        errors.push('Gidilecek yer alanı boş bırakılamaz.');
    }

    if (!baslangicTarihi || formatDateTr(baslangicTarihi) === '-') {
        errors.push('Geçerli bir başlangıç tarihi giriniz.');
    }

    if (!bitisTarihi || formatDateTr(bitisTarihi) === '-') {
        errors.push('Geçerli bir bitiş tarihi giriniz.');
    }

    if (
        baslangicTarihi &&
        bitisTarihi &&
        formatDateTr(baslangicTarihi) !== '-' &&
        formatDateTr(bitisTarihi) !== '-' &&
        bitisTarihi < baslangicTarihi
    ) {
        errors.push('Bitiş tarihi başlangıç tarihinden önce olamaz.');
    }

    let normalizedButce = '';
    if (rawButce !== '') {
        const numericBudget = Number(rawButce);
        if (!Number.isFinite(numericBudget) || numericBudget < 0) {
            errors.push('Tahmini bütçe sıfır veya pozitif bir sayı olmalıdır.');
        } else {
            normalizedButce = String(numericBudget);
        }
    }

    if (errors.length > 0) {
        return { valid: false, errors };
    }

    return {
        valid: true,
        errors: [],
        plan: {
            id: rawPlan.id || generatePlanId(),
            gidilecekYer,
            baslangicTarihi,
            bitisTarihi,
            konaklamaTuru,
            aktiviteler,
            butceTahmini: normalizedButce,
            ekNotlar
        }
    };
}

/**
 * Form geri bildirim mesajını erişilebilir bir alanda gösterir.
 * @param {string} elementId
 * @param {string} message
 * @param {'error'|'success'} type
 */
function showFormFeedback(elementId, message, type) {
    const el = document.getElementById(elementId);
    if (!el) return;
    el.textContent = message;
    el.className = `form-feedback ${type === 'error' ? 'feedback-error' : 'feedback-success'}`;
    el.style.display = message ? 'block' : 'none';
}

// =====================================================
// GEZİ PLANI YÖNETİMİ
// =====================================================
let aktifGeziPlanlari = [];

function planlariHafizadanYukle() {
    aktifGeziPlanlari = readJsonArray(STORAGE_KEYS.PLANS);
    return aktifGeziPlanlari;
}

function planlariLocalStorageKaydet() {
    return writeJsonValue(STORAGE_KEYS.PLANS, aktifGeziPlanlari);
}

function yeniGeziPlaniEkle(yeniPlan) {
    const validation = validateTravelPlan(yeniPlan);
    if (!validation.valid) {
        return validation;
    }
    aktifGeziPlanlari = planlariHafizadanYukle();
    aktifGeziPlanlari.push(validation.plan);
    planlariLocalStorageKaydet();
    return { valid: true, errors: [], plan: validation.plan };
}

function geziPlaniniSil(planId) {
    aktifGeziPlanlari = planlariHafizadanYukle().filter(plan => String(plan.id) !== String(planId));
    planlariLocalStorageKaydet();
    planlariTablodaGoster();
}

function planlariTablodaGoster() {
    const planlarTabloGovdesi = document.getElementById('planlarTabloGovdesi');
    const planYokMesaji = document.getElementById('planYokMesaji');
    const planlarTablosu = document.getElementById('planlarTablosu');

    if (!planlarTabloGovdesi || !planYokMesaji || !planlarTablosu) {
        return;
    }

    planlariHafizadanYukle();
    planlarTabloGovdesi.innerHTML = '';

    if (aktifGeziPlanlari.length === 0) {
        planYokMesaji.style.display = 'block';
        planlarTablosu.style.display = 'none';
        return;
    }

    planYokMesaji.style.display = 'none';
    planlarTablosu.style.display = 'table';

    aktifGeziPlanlari.forEach(plan => {
        const satir = planlarTabloGovdesi.insertRow();

        satir.insertCell().textContent = plan.gidilecekYer || '-';
        satir.insertCell().textContent = formatDateTr(plan.baslangicTarihi);
        satir.insertCell().textContent = formatDateTr(plan.bitisTarihi);
        satir.insertCell().textContent = plan.konaklamaTuru || '-';
        satir.insertCell().textContent = plan.aktiviteler || '-';
        satir.insertCell().textContent = plan.butceTahmini !== '' && plan.butceTahmini !== undefined
            ? `${plan.butceTahmini} ₺`
            : '-';
        satir.insertCell().textContent = plan.ekNotlar || '-';

        const silmeHucresi = satir.insertCell();
        const silmeButonu = document.createElement('button');
        silmeButonu.type = 'button';
        silmeButonu.textContent = 'Sil';
        silmeButonu.classList.add('plan-sil-btn');
        silmeButonu.setAttribute('aria-label', `${plan.gidilecekYer || 'Gezi'} planını sil`);
        silmeButonu.addEventListener('click', () => {
            if (typeof window.confirm !== 'function' || window.confirm('Bu planı silmek istediğinizden emin misiniz?')) {
                geziPlaniniSil(plan.id);
            }
        });
        silmeHucresi.appendChild(silmeButonu);
    });
}

// =====================================================
// GEZGİN YORUMLARI (XSS GÜVENLİ DOM OLUŞTURMA)
// =====================================================
function yorumlariGoster() {
    const yorumListesi = document.getElementById('yorum-listesi');
    if (!yorumListesi) return;

    const yorumlar = readJsonArray(STORAGE_KEYS.COMMENTS);
    yorumListesi.innerHTML = '';

    if (yorumlar.length === 0) {
        const bosMesaj = document.createElement('p');
        bosMesaj.textContent = 'Henüz yorum yapılmamış.';
        yorumListesi.appendChild(bosMesaj);
        return;
    }

    yorumlar.forEach((yorum, index) => {
        const yorumDiv = document.createElement('div');
        yorumDiv.className = 'comment';

        const baslik = document.createElement('h4');
        baslik.className = 'comment-header';
        const ad = typeof yorum.name === 'string' && yorum.name.trim() ? yorum.name.trim() : 'Anonim';
        const konum = typeof yorum.location === 'string' && yorum.location.trim() ? yorum.location.trim() : '-';
        const tarih = typeof yorum.date === 'string' && yorum.date.trim() ? formatDateTr(yorum.date.trim()) : '-';
        baslik.textContent = `${ad} - ${konum} (${tarih === '-' ? (yorum.date || '-') : tarih})`;

        const icerik = document.createElement('p');
        icerik.className = 'comment-text';
        icerik.textContent = typeof yorum.experience === 'string' ? yorum.experience : '';

        const silBtn = document.createElement('button');
        silBtn.type = 'button';
        silBtn.textContent = 'Sil';
        silBtn.setAttribute('aria-label', `${ad} yorumunu sil`);
        silBtn.addEventListener('click', () => yorumuSil(index));

        const ayirici = document.createElement('hr');

        yorumDiv.appendChild(baslik);
        yorumDiv.appendChild(icerik);
        yorumDiv.appendChild(silBtn);
        yorumDiv.appendChild(ayirici);
        yorumListesi.appendChild(yorumDiv);
    });
}

function yorumuSil(index) {
    const yorumlar = readJsonArray(STORAGE_KEYS.COMMENTS);
    if (index < 0 || index >= yorumlar.length) return;
    yorumlar.splice(index, 1);
    writeJsonValue(STORAGE_KEYS.COMMENTS, yorumlar);
    yorumlariGoster();
}

function bindForumForm() {
    const yorumFormu = document.getElementById('yorumFormu');
    if (!yorumFormu || yorumFormu.dataset.bound === 'true') return;
    yorumFormu.dataset.bound = 'true';

    yorumFormu.addEventListener('submit', event => {
        event.preventDefault();

        const name = (document.getElementById('name')?.value || '').trim();
        const location = (document.getElementById('location')?.value || '').trim();
        const experience = (document.getElementById('experience')?.value || '').trim();
        const date = (document.getElementById('date')?.value || '').trim();

        if (!name || !location || !experience || !date) {
            showFormFeedback('forumFeedback', 'Lütfen tüm alanları eksiksiz doldurunuz.', 'error');
            return;
        }

        const yorumlar = readJsonArray(STORAGE_KEYS.COMMENTS);
        yorumlar.push({ name, location, experience, date });
        writeJsonValue(STORAGE_KEYS.COMMENTS, yorumlar);

        showFormFeedback('forumFeedback', 'Yorumunuz başarıyla kaydedildi!', 'success');
        yorumFormu.reset();
    });
}

// =====================================================
// DEMO KİMLİK DOĞRULAMA (PAROLA SAKLAMADAN)
// =====================================================
function bindRegisterForm() {
    const registerForm = document.getElementById('registerForm');
    if (!registerForm || registerForm.dataset.bound === 'true') return;
    registerForm.dataset.bound = 'true';

    registerForm.addEventListener('submit', event => {
        event.preventDefault();

        const username = (document.getElementById('username')?.value || '').trim();
        const email = (document.getElementById('email')?.value || '').trim();
        const password = document.getElementById('password')?.value || '';
        const confirmPassword = document.getElementById('confirm-password')?.value || '';

        if (username.length < 2) {
            showFormFeedback('registerFeedback', 'Kullanıcı adı en az 2 karakter olmalıdır.', 'error');
            return;
        }
        if (!isValidEmail(email)) {
            showFormFeedback('registerFeedback', 'Geçerli bir e-posta adresi giriniz.', 'error');
            return;
        }
        if (password.length < 6) {
            showFormFeedback('registerFeedback', 'Şifre en az 6 karakter olmalıdır.', 'error');
            return;
        }
        if (password !== confirmPassword) {
            showFormFeedback('registerFeedback', 'Şifreler uyuşmuyor!', 'error');
            return;
        }

        // Güvenlik: Parola hiçbir şekilde localStorage'a yazılmaz.
        const demoUser = {
            username,
            email,
            demoMode: true,
            createdAt: new Date().toISOString()
        };
        writeJsonValue(STORAGE_KEYS.USER, demoUser);

        showFormFeedback(
            'registerFeedback',
            'Demo kaydı tamamlandı! Parolanız güvenlik nedeniyle tarayıcıda saklanmadı.',
            'success'
        );
        registerForm.reset();
    });
}

function bindLoginForm() {
    const loginForm = document.getElementById('loginForm');
    if (!loginForm || loginForm.dataset.bound === 'true') return;
    loginForm.dataset.bound = 'true';

    loginForm.addEventListener('submit', event => {
        event.preventDefault();

        const email = (document.getElementById('email')?.value || '').trim();
        const password = document.getElementById('password')?.value || '';
        const emailError = document.getElementById('emailError');
        const passwordError = document.getElementById('passwordError');

        let isValid = true;

        if (!isValidEmail(email)) {
            if (emailError) emailError.style.display = 'block';
            isValid = false;
        } else if (emailError) {
            emailError.style.display = 'none';
        }

        if (password.length < 6) {
            if (passwordError) passwordError.style.display = 'block';
            isValid = false;
        } else if (passwordError) {
            passwordError.style.display = 'none';
        }

        if (!isValid) {
            showFormFeedback('loginFeedback', 'Lütfen formdaki hataları düzeltiniz.', 'error');
            return;
        }

        try {
            sessionStorage.setItem(
                STORAGE_KEYS.DEMO_SESSION,
                JSON.stringify({ email, demoMode: true, loggedInAt: new Date().toISOString() })
            );
        } catch (_) {
            // sessionStorage kullanılamıyorsa devam et
        }

        showFormFeedback('loginFeedback', 'Demo girişi başarılı! Ana sayfaya yönlendiriliyorsunuz...', 'success');
        if (typeof window !== 'undefined' && window.location && typeof window.setTimeout === 'function') {
            window.setTimeout(() => {
                window.location.href = 'index.html';
            }, 600);
        }
    });
}

function bindContactForm() {
    const contactForm = document.getElementById('iletisimFormu');
    if (!contactForm || contactForm.dataset.bound === 'true') return;
    contactForm.dataset.bound = 'true';

    contactForm.addEventListener('submit', event => {
        event.preventDefault();

        const name = (document.getElementById('name')?.value || '').trim();
        const email = (document.getElementById('email')?.value || '').trim();
        const message = (document.getElementById('message')?.value || '').trim();

        if (!name || !isValidEmail(email) || !message) {
            showFormFeedback('contactFeedback', 'Lütfen ad, geçerli e-posta ve mesaj alanlarını doldurunuz.', 'error');
            return;
        }

        showFormFeedback('contactFeedback', 'Mesajınız demo modunda alındı. Teşekkür ederiz!', 'success');
        contactForm.reset();
    });
}

// =====================================================
// ADAM ASMACA OYUNU KODLARI
// =====================================================
const KELIMELER_AA = [
    'İSTANBUL', 'ANKARA', 'İZMİR', 'ANTALYA', 'TRABZON', 'NEVŞEHİR',
    'MUĞLA', 'DENİZLİ', 'ADIYAMAN', 'KARABÜK', 'KAPADOKYA', 'PAMUKKALE',
    'EFES', 'NEMRUT', 'UZUNGÖL', 'YEDİGÖLLER', 'ŞİRİNCE', 'SAFRANBOLU',
    'AKYAKA', 'SEYAHAT', 'GEZGİN', 'TURİZM', 'HARİTA', 'ROTA', 'VALİZ',
    'OTEL', 'UÇAK', 'KÜLTÜR', 'TARİH', 'DOĞA', 'MANZARA'
];
const BASLANGIC_HAKKI_AA = 6;
const TURKCE_HARFLER_AA = 'ABCÇDEFGĞHIİJKLMNOÖPRSŞTUÜVYZ';

const hangmanState = {
    secilenKelime: '',
    dogruHarfler: [],
    yanlisHarfler: [],
    kalanHaklar: BASLANGIC_HAKKI_AA,
    oyunBitti: false
};

function getHangmanElements() {
    return {
        oyunAlani: document.getElementById('oyunAlani'),
        kelimeAlani: document.getElementById('kelimeAlani'),
        kalanHakAlani: document.getElementById('kalanHakAlani'),
        yanlisHarflerAlani: document.getElementById('yanlisHarflerAlani'),
        mesajAlani: document.getElementById('mesajAlani'),
        klavyeAlani: document.getElementById('klavye'),
        yenidenBaslatBtn: document.getElementById('yenidenBaslat')
    };
}

function kelimeSecOyun(forcedWord) {
    if (typeof forcedWord === 'string' && forcedWord.trim()) {
        hangmanState.secilenKelime = forcedWord.trim().toLocaleUpperCase('tr-TR');
        return hangmanState.secilenKelime;
    }
    const index = Math.floor(Math.random() * KELIMELER_AA.length);
    hangmanState.secilenKelime = KELIMELER_AA[index].toLocaleUpperCase('tr-TR');
    return hangmanState.secilenKelime;
}

function klavyeOlusturOyun() {
    const { klavyeAlani } = getHangmanElements();
    if (!klavyeAlani) return;
    klavyeAlani.innerHTML = '';

    TURKCE_HARFLER_AA.split('').forEach(harf => {
        const button = document.createElement('button');
        button.type = 'button';
        button.textContent = harf;
        button.dataset.letter = harf;
        button.setAttribute('aria-label', `${harf} harfini tahmin et`);
        button.addEventListener('click', () => harfTahminEtOyun(harf, button));
        klavyeAlani.appendChild(button);
    });
}

function kelimeGosterOyun() {
    const { kelimeAlani } = getHangmanElements();
    if (!kelimeAlani || !hangmanState.secilenKelime) return;

    const gosterilecekKelime = hangmanState.secilenKelime
        .split('')
        .map(harf => (hangmanState.dogruHarfler.includes(harf) ? harf : '_'))
        .join(' ');
    kelimeAlani.textContent = gosterilecekKelime;

    if (!gosterilecekKelime.includes('_')) {
        oyunSonuOyun(true);
    }
}

function durumuGuncelleOyun() {
    const { yanlisHarflerAlani, kalanHakAlani } = getHangmanElements();
    if (!yanlisHarflerAlani || !kalanHakAlani) return;

    yanlisHarflerAlani.textContent = `Yanlış Harfler: ${hangmanState.yanlisHarfler.join(', ')}`;
    kalanHakAlani.textContent = `Kalan Hak: ${hangmanState.kalanHaklar}`;

    if (hangmanState.kalanHaklar <= 0) {
        oyunSonuOyun(false);
    }
}

function harfTahminEtOyun(harf, button) {
    if (hangmanState.oyunBitti) return;
    const normalizedLetter = String(harf || '').toLocaleUpperCase('tr-TR');
    if (!TURKCE_HARFLER_AA.includes(normalizedLetter)) return;

    if (
        hangmanState.dogruHarfler.includes(normalizedLetter) ||
        hangmanState.yanlisHarfler.includes(normalizedLetter)
    ) {
        return;
    }

    const targetButton = button || document.querySelector(`#klavye button[data-letter="${normalizedLetter}"]`);
    if (targetButton) {
        if (targetButton.disabled) return;
        targetButton.disabled = true;
    }

    if (hangmanState.secilenKelime && hangmanState.secilenKelime.includes(normalizedLetter)) {
        hangmanState.dogruHarfler.push(normalizedLetter);
        kelimeGosterOyun();
    } else {
        hangmanState.yanlisHarfler.push(normalizedLetter);
        hangmanState.kalanHaklar -= 1;
        durumuGuncelleOyun();
    }
}

function oyunSonuOyun(kazandiMi) {
    const { mesajAlani, klavyeAlani, yenidenBaslatBtn } = getHangmanElements();
    if (!mesajAlani || !klavyeAlani || !yenidenBaslatBtn) return;

    hangmanState.oyunBitti = true;
    if (kazandiMi) {
        mesajAlani.textContent = 'Tebrikler! Kazandınız!';
        mesajAlani.style.color = '#1e7e34';
    } else {
        mesajAlani.textContent = `Kaybettiniz! Doğru kelime: ${hangmanState.secilenKelime}`;
        mesajAlani.style.color = '#c0392b';
    }

    klavyeAlani.querySelectorAll('button').forEach(btn => {
        btn.disabled = true;
    });
    yenidenBaslatBtn.style.display = 'inline-block';
}

function oyunBaslat(forcedWord) {
    const { oyunAlani, kelimeAlani, mesajAlani, yenidenBaslatBtn } = getHangmanElements();
    if (!oyunAlani) return;

    hangmanState.oyunBitti = false;
    hangmanState.dogruHarfler = [];
    hangmanState.yanlisHarfler = [];
    hangmanState.kalanHaklar = BASLANGIC_HAKKI_AA;

    if (mesajAlani) {
        mesajAlani.textContent = '';
        mesajAlani.style.color = '';
    }
    if (yenidenBaslatBtn) {
        yenidenBaslatBtn.style.display = 'none';
        if (yenidenBaslatBtn.dataset.bound !== 'true') {
            yenidenBaslatBtn.dataset.bound = 'true';
            yenidenBaslatBtn.addEventListener('click', () => oyunBaslat());
        }
    }

    kelimeSecOyun(forcedWord);
    if (hangmanState.secilenKelime) {
        klavyeOlusturOyun();
        kelimeGosterOyun();
        durumuGuncelleOyun();
    } else if (kelimeAlani) {
        kelimeAlani.textContent = 'Kelime yüklenemedi!';
    }
}

function bindHangmanKeyboard() {
    if (document.body.dataset.hangmanKeyBound === 'true') return;
    document.body.dataset.hangmanKeyBound = 'true';

    document.addEventListener('keydown', event => {
        if (!document.getElementById('oyunAlani') || hangmanState.oyunBitti) return;
        if (event.ctrlKey || event.metaKey || event.altKey) return;
        const key = event.key.toLocaleUpperCase('tr-TR');
        if (key.length === 1 && TURKCE_HARFLER_AA.includes(key)) {
            harfTahminEtOyun(key);
        }
    });
}

// =====================================================
// GEZİ PLANI FORMU BAĞLAMA
// =====================================================
function bindTravelPlanForm() {
    const geziPlaniFormu = document.getElementById('geziPlaniFormu');
    if (!geziPlaniFormu || geziPlaniFormu.dataset.bound === 'true') return;
    geziPlaniFormu.dataset.bound = 'true';

    geziPlaniFormu.addEventListener('submit', event => {
        event.preventDefault();

        const planObjesi = {
            gidilecekYer: document.getElementById('gidilecekYer')?.value || '',
            baslangicTarihi: document.getElementById('baslangicTarihi')?.value || '',
            bitisTarihi: document.getElementById('bitisTarihi')?.value || '',
            konaklamaTuru: document.getElementById('konaklamaTuru')?.value || 'Diğer',
            aktiviteler: document.getElementById('aktiviteler')?.value || '',
            butceTahmini: document.getElementById('butceTahmini')?.value || '',
            ekNotlar: document.getElementById('ekNotlar')?.value || ''
        };

        const sonuc = yeniGeziPlaniEkle(planObjesi);
        if (!sonuc.valid) {
            showFormFeedback('planFeedback', sonuc.errors.join(' '), 'error');
            return;
        }

        showFormFeedback('planFeedback', 'Gezi planınız başarıyla kaydedildi!', 'success');
        geziPlaniFormu.reset();
    });
}

// =====================================================
// TEKİL DOM YÜKLENME OLAYI
// =====================================================
function initializeApp() {
    sanitizeLegacyUserStorage();
    planlariHafizadanYukle();

    if (document.getElementById('oyunAlani')) {
        oyunBaslat();
        bindHangmanKeyboard();
    }

    bindTravelPlanForm();
    planlariTablodaGoster();
    yorumlariGoster();
    bindForumForm();
    bindRegisterForm();
    bindLoginForm();
    bindContactForm();
}

if (typeof document !== 'undefined') {
    document.addEventListener('DOMContentLoaded', initializeApp);
}

if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
        STORAGE_KEYS,
        readJsonArray,
        writeJsonValue,
        sanitizeLegacyUserStorage,
        formatDateTr,
        isValidEmail,
        validateTravelPlan,
        planlariHafizadanYukle,
        yeniGeziPlaniEkle,
        geziPlaniniSil,
        planlariTablodaGoster,
        yorumlariGoster,
        yorumuSil,
        oyunBaslat,
        harfTahminEtOyun,
        hangmanState,
        initializeApp
    };
}
