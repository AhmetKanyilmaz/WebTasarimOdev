const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT_DIR = path.resolve(__dirname, '..');

function createStorageMock() {
    const store = new Map();
    return {
        getItem(key) {
            return store.has(key) ? store.get(key) : null;
        },
        setItem(key, value) {
            store.set(key, String(value));
        },
        removeItem(key) {
            store.delete(key);
        },
        clear() {
            store.clear();
        }
    };
}

function createElementMock(tagName, id = '') {
    const listeners = {};
    const children = [];
    const classes = new Set();
    const el = {
        tagName: tagName.toUpperCase(),
        id,
        value: '',
        textContent: '',
        _innerHTML: '',
        get innerHTML() {
            return this._innerHTML;
        },
        set innerHTML(val) {
            this._innerHTML = String(val);
            if (val === '') {
                children.length = 0;
            }
        },
        style: {},
        dataset: {},
        disabled: false,
        type: '',
        className: '',
        children,
        classList: {
            add(cls) { classes.add(cls); },
            contains(cls) { return classes.has(cls); }
        },
        setAttribute(name, val) {
            this[name] = val;
        },
        appendChild(child) {
            children.push(child);
            return child;
        },
        insertRow() {
            const row = createElementMock('tr');
            row.insertCell = () => {
                const cell = createElementMock('td');
                row.appendChild(cell);
                return cell;
            };
            children.push(row);
            return row;
        },
        querySelectorAll(selector) {
            if (selector === 'button') {
                return children.filter(c => c.tagName === 'BUTTON');
            }
            return [];
        },
        addEventListener(type, fn) {
            if (!listeners[type]) listeners[type] = [];
            listeners[type].push(fn);
        },
        dispatchEvent(event) {
            const list = listeners[event.type] || [];
            for (const fn of list) {
                fn(event);
            }
        },
        reset() {
            for (const child of children) {
                if ('value' in child) child.value = '';
            }
        }
    };
    return el;
}

function loadAppWithDom(elementsMap = {}) {
    const localStorage = createStorageMock();
    const sessionStorage = createStorageMock();
    const docListeners = {};

    const documentMock = {
        body: { dataset: {} },
        getElementById(id) {
            return elementsMap[id] || null;
        },
        createElement(tag) {
            return createElementMock(tag);
        },
        querySelector(selector) {
            const match = selector.match(/^#klavye button\[data-letter="(.+)"\]$/);
            if (match && elementsMap.klavye) {
                return elementsMap.klavye.children.find(b => b.dataset.letter === match[1]) || null;
            }
            return null;
        },
        addEventListener(type, fn) {
            if (!docListeners[type]) docListeners[type] = [];
            docListeners[type].push(fn);
        },
        dispatchEvent(event) {
            const list = docListeners[event.type] || [];
            for (const fn of list) {
                fn(event);
            }
        }
    };

    global.localStorage = localStorage;
    global.sessionStorage = sessionStorage;
    global.document = documentMock;
    global.window = {
        confirm: () => true,
        location: { href: '' },
        setTimeout: fn => fn()
    };

    delete require.cache[require.resolve('../myscript.js')];
    const app = require('../myscript.js');
    return { app, localStorage, sessionStorage, documentMock };
}

test('Gezi plani olusturma ve tek gonderimde yalnizca bir kayit olusturulmasi', () => {
    const form = createElementMock('form', 'geziPlaniFormu');
    const gidilecekYer = createElementMock('input', 'gidilecekYer');
    const baslangicTarihi = createElementMock('input', 'baslangicTarihi');
    const bitisTarihi = createElementMock('input', 'bitisTarihi');
    const konaklamaTuru = createElementMock('select', 'konaklamaTuru');
    const aktiviteler = createElementMock('textarea', 'aktiviteler');
    const butceTahmini = createElementMock('input', 'butceTahmini');
    const ekNotlar = createElementMock('textarea', 'ekNotlar');
    const planFeedback = createElementMock('div', 'planFeedback');

    gidilecekYer.value = 'Kapadokya';
    baslangicTarihi.value = '2026-06-10';
    bitisTarihi.value = '2026-06-15';
    konaklamaTuru.value = 'Otel';
    aktiviteler.value = 'Balon turu';
    butceTahmini.value = '5000';
    ekNotlar.value = 'Sabah erken kalkilacak';

    const { app, localStorage } = loadAppWithDom({
        geziPlaniFormu: form,
        gidilecekYer,
        baslangicTarihi,
        bitisTarihi,
        konaklamaTuru,
        aktiviteler,
        butceTahmini,
        ekNotlar,
        planFeedback
    });

    app.initializeApp();
    form.dispatchEvent({ type: 'submit', preventDefault() {} });

    const saved = JSON.parse(localStorage.getItem(app.STORAGE_KEYS.PLANS));
    assert.equal(saved.length, 1);
    assert.equal(saved[0].gidilecekYer, 'Kapadokya');
    assert.equal(saved[0].butceTahmini, '5000');
});

test('Gecersiz tarih araligi ve gecersiz butce reddedilir', () => {
    const { app } = loadAppWithDom();

    const invalidDateResult = app.yeniGeziPlaniEkle({
        gidilecekYer: 'Efes',
        baslangicTarihi: '2026-07-15',
        bitisTarihi: '2026-07-10',
        butceTahmini: '1000'
    });
    assert.equal(invalidDateResult.valid, false);
    assert.ok(invalidDateResult.errors.some(e => e.includes('Bitiş tarihi')));

    const invalidBudgetResult = app.yeniGeziPlaniEkle({
        gidilecekYer: 'Efes',
        baslangicTarihi: '2026-07-10',
        bitisTarihi: '2026-07-15',
        butceTahmini: '-250'
    });
    assert.equal(invalidBudgetResult.valid, false);
    assert.ok(invalidBudgetResult.errors.some(e => e.includes('bütçe')));
});

test('Gezi plani silme ve sayfa yenilendiginde verilerin korunmasi', () => {
    const tbody = createElementMock('tbody', 'planlarTabloGovdesi');
    const emptyMsg = createElementMock('div', 'planYokMesaji');
    const table = createElementMock('table', 'planlarTablosu');

    const { app, localStorage } = loadAppWithDom({
        planlarTabloGovdesi: tbody,
        planYokMesaji: emptyMsg,
        planlarTablosu: table
    });

    const p1 = app.yeniGeziPlaniEkle({
        gidilecekYer: 'Pamukkale',
        baslangicTarihi: '2026-08-01',
        bitisTarihi: '2026-08-03',
        butceTahmini: '2500'
    });
    const p2 = app.yeniGeziPlaniEkle({
        gidilecekYer: 'Akyaka',
        baslangicTarihi: '2026-08-05',
        bitisTarihi: '2026-08-08',
        butceTahmini: '4000'
    });

    // Sayfa yenilenmesini simule et
    const reloadedPlans = app.planlariHafizadanYukle();
    assert.equal(reloadedPlans.length, 2);

    app.planlariTablodaGoster();
    assert.equal(tbody.children.length, 2);

    app.geziPlaniniSil(p1.plan.id);
    const remaining = JSON.parse(localStorage.getItem(app.STORAGE_KEYS.PLANS));
    assert.equal(remaining.length, 1);
    assert.equal(remaining[0].id, p2.plan.id);
});

test('Bozuk localStorage verisinden toparlanma', () => {
    const { app, localStorage } = loadAppWithDom();
    localStorage.setItem(app.STORAGE_KEYS.PLANS, '{bozuk-json');
    localStorage.setItem(app.STORAGE_KEYS.COMMENTS, '"dizi-degil"');

    const plans = app.planlariHafizadanYukle();
    const comments = app.readJsonArray(app.STORAGE_KEYS.COMMENTS);

    assert.deepEqual(plans, []);
    assert.deepEqual(comments, []);
});

test('Parola istemci depolamasina yazilmaz ve eski duz metin parola temizlenir', () => {
    const registerForm = createElementMock('form', 'registerForm');
    const username = createElementMock('input', 'username');
    const email = createElementMock('input', 'email');
    const password = createElementMock('input', 'password');
    const confirmPassword = createElementMock('input', 'confirm-password');
    const registerFeedback = createElementMock('div', 'registerFeedback');

    username.value = 'ahmet';
    email.value = 'ahmet@example.com';
    password.value = 'gizli123';
    confirmPassword.value = 'gizli123';

    const { app, localStorage } = loadAppWithDom({
        registerForm,
        username,
        email,
        password,
        'confirm-password': confirmPassword,
        registerFeedback
    });

    // Eski duz metin parola kaydi simule et
    localStorage.setItem(app.STORAGE_KEYS.USER, JSON.stringify({
        username: 'eski',
        email: 'eski@example.com',
        password: 'plaintextPassword'
    }));

    app.initializeApp();
    const cleaned = JSON.parse(localStorage.getItem(app.STORAGE_KEYS.USER));
    assert.equal('password' in cleaned, false);

    registerForm.dispatchEvent({ type: 'submit', preventDefault() {} });
    const savedUser = JSON.parse(localStorage.getItem(app.STORAGE_KEYS.USER));
    assert.equal(savedUser.username, 'ahmet');
    assert.equal(savedUser.email, 'ahmet@example.com');
    assert.equal('password' in savedUser, false);
    assert.equal(savedUser.demoMode, true);
});

test('Adam Asmaca kazanma, kaybetme ve yeniden baslatma', () => {
    const oyunAlani = createElementMock('div', 'oyunAlani');
    const kelimeAlani = createElementMock('div', 'kelimeAlani');
    const kalanHakAlani = createElementMock('div', 'kalanHakAlani');
    const yanlisHarflerAlani = createElementMock('div', 'yanlisHarflerAlani');
    const mesajAlani = createElementMock('div', 'mesajAlani');
    const klavye = createElementMock('div', 'klavye');
    const yenidenBaslat = createElementMock('button', 'yenidenBaslat');

    const { app } = loadAppWithDom({
        oyunAlani,
        kelimeAlani,
        kalanHakAlani,
        yanlisHarflerAlani,
        mesajAlani,
        klavye,
        yenidenBaslat
    });

    // Kazanma senaryosu
    app.oyunBaslat('EFES');
    assert.equal(kelimeAlani.textContent, '_ _ _ _');
    app.harfTahminEtOyun('E');
    app.harfTahminEtOyun('F');
    app.harfTahminEtOyun('S');
    assert.equal(app.hangmanState.oyunBitti, true);
    assert.ok(mesajAlani.textContent.includes('Kazandınız'));
    assert.equal(yenidenBaslat.style.display, 'inline-block');

    // Yeniden baslatma ve kaybetme senaryosu
    app.oyunBaslat('OTEL');
    assert.equal(app.hangmanState.oyunBitti, false);
    assert.equal(app.hangmanState.kalanHaklar, 6);
    assert.equal(mesajAlani.textContent, '');

    ['A', 'B', 'C', 'D', 'F', 'G'].forEach(harf => app.harfTahminEtOyun(harf));
    assert.equal(app.hangmanState.oyunBitti, true);
    assert.ok(mesajAlani.textContent.includes('Kaybettiniz'));
    assert.ok(mesajAlani.textContent.includes('OTEL'));
});

test('XSS korumasi: yorumlarda HTML script enjeksiyonu calistirilmaz', () => {
    const yorumListesi = createElementMock('div', 'yorum-listesi');
    const { app, localStorage } = loadAppWithDom({
        'yorum-listesi': yorumListesi
    });

    localStorage.setItem(app.STORAGE_KEYS.COMMENTS, JSON.stringify([{
        name: '<img src=x onerror=alert(1)>',
        location: 'İzmir',
        date: '2026-05-01',
        experience: '<script>alert("xss")</script>'
    }]));

    app.yorumlariGoster();
    assert.equal(yorumListesi.children.length, 1);
    const commentDiv = yorumListesi.children[0];
    const heading = commentDiv.children[0];
    const paragraph = commentDiv.children[1];
    assert.ok(heading.textContent.includes('<img src=x onerror=alert(1)>'));
    assert.equal(paragraph.textContent, '<script>alert("xss")</script>');
});

test('Sayfalar arasi navigasyon, gorsel yollari ve viewport kontrolleri', () => {
    const htmlFiles = fs.readdirSync(ROOT_DIR).filter(f => f.endsWith('.html'));
    assert.ok(htmlFiles.length >= 9);

    for (const file of htmlFiles) {
        const content = fs.readFileSync(path.join(ROOT_DIR, file), 'utf8');

        // Viewport meta etiketi tum sayfalarda olmali
        assert.match(content, /<meta\s+name="viewport"/i, `${file} viewport meta eksik`);

        // Tum yerel href baglantilari mevcut dosyalara gitmeli
        const hrefMatches = [...content.matchAll(/href="([^"#?]+\.html)(?:#[^"]*)?"/g)];
        for (const match of hrefMatches) {
            const target = match[1];
            assert.ok(fs.existsSync(path.join(ROOT_DIR, target)), `${file} kirik link: ${target}`);
        }

        // Tum yerel img src yollari mevcut dosyalara gitmeli ve ters egik cizgi icermemeli
        const srcMatches = [...content.matchAll(/src="([^"]+)"/g)];
        for (const match of srcMatches) {
            const src = match[1];
            assert.equal(src.includes('\\'), false, `${file} ters egik cizgi iceriyor: ${src}`);
            if (!src.startsWith('http')) {
                assert.ok(fs.existsSync(path.join(ROOT_DIR, src)), `${file} kirik kaynak: ${src}`);
            }
        }
    }
});
