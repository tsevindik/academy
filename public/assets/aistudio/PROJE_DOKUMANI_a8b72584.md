# AkademiK İK — Proje Dokümantasyonu

> Akademik İnsan Kaynakları Platformu  
> Hazırlayan: AkademiK İK Menejerlik Ofisi  
> Oluşturma: Eylül 2026

---

## İçindekiler

1. [Projeye Genel Bakış](#1-projeye-genel-bakış)
2. [İş Modeli & Fiyatlandırma](#2-iş-modeli--fiyatlandırma)
3. [Kullanıcı Rolleri & Yetki Matrisi](#3-kullanıcı-rolleri--yetki-matrisi)
4. [Marka & Tasarım Sistemi](#4-marka--tasarım-sistemi)
5. [YZ Eşleştirme Algoritması](#5-yz-eşleştirme-algoritması)
6. [Online Ders Modülü](#6-online-ders-modülü)
7. [Teslim Edilen Dosyalar](#7-teslim-edilen-dosyalar)
8. [Web Frontend — Detaylı Özellik Listesi](#8-web-frontend--detaylı-özellik-listesi)
9. [Admin Paneli — Detaylı Özellik Listesi](#9-admin-paneli--detaylı-özellik-listesi)
10. [Flutter Mobil App — Detaylı Özellik Listesi](#10-flutter-mobil-app--detaylı-özellik-listesi)
11. [Sprint Planı](#11-sprint-planı)
12. [Eksikler & Sonraki Adımlar](#12-eksikler--sonraki-adımlar)
13. [Konuşma Özeti — Oturum 1](#13-konuşma-özeti--oturum-1)
14. [Konuşma Özeti — Oturum 2](#14-konuşma-özeti--oturum-2)

---

## 1. Projeye Genel Bakış

**AkademiK İK**, Türkiye'deki akademik kadrolaşmayı dijitalleştiren üç taraflı bir platformdur. Öğretim elemanları, üniversite yetkilileri ve sistem adminlerini tek çatı altında buluşturur.

**Temel fark:** Aday kimlik ve iletişim bilgileri admin onayı olmadan hiçbir üniversiteyle paylaşılmaz. Sistem tamamen anonimlik ve KVKK uyumluluğu üzerine kurulmuştur.

**Akış:**
```
Akademisyen Kaydı → CV Oluşturma → Anonim Havuza Giriş
        ↓
YZ Eşleştirme Motoru → Üniversiteye Bildirim
        ↓
Admin Onayı → İletişim Açılır → Sözleşme → Başarı Ücreti
```

**Platform üç taraflı çalışır:**
- Öğretim elemanı: CV oluşturur, gizlilik ayarlar, eşleşmeleri bekler
- Üniversite: Kadro talebi tanımlar, anonim havuzu görür, admin'e bildirir
- Admin: Tüm süreci yönetir, eşleştirme yapar, sözleşme & ödeme takibi

---

## 2. İş Modeli & Fiyatlandırma

### Üyelik Ücretleri

| Plan | Ücret | Kapsam |
|------|-------|--------|
| Öğretim Elemanı | **Ücretsiz** | İŞKUR yasal uyumu — iş arayandan ücret alınamaz |
| Üniversite Standart | ₺18.000 / yıl | Tek kampüs, sınırsız talep |
| Kurumsal | ₺45.000 / yıl | 5 kampüse kadar |

### Başarı Ücreti Kuralları

| Durum | Çarpan |
|-------|--------|
| Dil şartı yok | **2 × Brüt Maaş** |
| YDS ≥ 85 veya TOEFL ≥ 90 | **2,5 × Brüt Maaş** |
| IELTS 7.0+ veya akıcı İngilizce | **2,5 × Brüt Maaş** |

**Örnek hesaplama:**
```
Brüt Maaş: ₺85.000
Dil Puanı: YDS 88 → Çarpan: 2,5x
Başarı Ücreti: ₺85.000 × 2,5 = ₺212.500
```

### Ders Saatli İstihdam — Garanti Ücret Formülü

```
Garanti Saat = (Haftalık Saat × Dönem Haftası) ÷ 3

Örnek: 3 saat/hafta × 16 hafta = 48 saat → 16 saat garanti
```

---

## 3. Kullanıcı Rolleri & Yetki Matrisi

| Özellik | Öğretim Elemanı | Üniversite | Admin |
|---------|-----------------|------------|-------|
| Akademik CV Oluşturma | ✓ | — | — |
| Yayın / Proje Girişi | ✓ | — | — |
| Gizlilik Ayarı | ✓ | — | Yönetir |
| Personel Talebi Ekleme | — | ✓ | — |
| Kısmi Havuz Görüntüleme | — | ✓ (anonim) | ✓ |
| Tam Profil Görüntüleme | — | Admin onaylı | ✓ |
| YZ Eşleştirme Sonucu | — | Bildirimle | ✓ Tam |
| Bildirim Gönderme | — | — | ✓ |
| Sözleşme Yönetimi | — | İmzalar | ✓ Tam |
| Ödeme Takibi | — | Görür | ✓ Tam |
| Kullanıcı Yönetimi | — | — | ✓ |
| Sistem Ayarları | — | — | ✓ |

---

## 4. Marka & Tasarım Sistemi

### Renk Paleti

```css
--navy:      #0D1B2A   /* Ana arka plan, sidebar */
--navy2:     #1A2E45   /* İkincil navy */
--gold:      #C9A84C   /* Birincil vurgu, CTA */
--goldLight: #E8C96A   /* Hover, açık gold */
--goldDim:   #A8893C   /* Metin gold */
--bg:        #F8F6F1   /* Sayfa arka planı */
--border:    #E8E4DC   /* Kart kenarlıkları */
--muted:     #8A7F72   /* İkincil metin */
--accent:    #1AAB6D   /* Yeşil onay */
--red:       #C0392B   /* Uyarı, çek butonu */
--amber:     #D68910   /* Beklemede */
--blue:      #2980B9   /* Bilgi */
--adminGreen:#062318   /* Admin sidebar */
```

### Tipografi

- **Başlıklar / Serif:** Playfair Display (700, 800)
- **UI / Body:** DM Sans (400, 500, 600, 700)

### Logo

Mortarboard (mezuniyet kep) SVG + "AkademiK İK" wordmark + "AKADEMİK İNSAN KAYNAKLARI" alt metin

```
[🎓] AkademiK İK
     AKADEMİK İNSAN KAYNAKLARI
```

---

## 5. YZ Eşleştirme Algoritması

8 kriterli ağırlıklı skor sistemi:

| Kriter | Ağırlık |
|--------|---------|
| Yayın Puanı | **%25** |
| Uzmanlık Uyumu | **%20** |
| Unvan | **%15** |
| Konum | **%12** |
| Maaş Uyumu | **%10** |
| Çalışma Koşulları | **%8** |
| Dil Yetkinliği | **%7** |
| Deneyim | **%3** |
| **Toplam** | **%100** |

**Skor hesaplama:**
```javascript
score = (
  pubScore    * 0.25 +
  fieldScore  * 0.20 +
  titleScore  * 0.15 +
  locScore    * 0.12 +
  salaryScore * 0.10 +
  condScore   * 0.08 +
  langScore   * 0.07 +
  expScore    * 0.03
) * 100
```

**Admin panelinde ağırlıklar ayarlanabilir** (YZ Motor Yönetimi ekranı).

---

## 6. Online Ders Modülü

Türkiye'deki akademisyenleri yurt dışı üniversitelerine online ders için eşleştiren ek modül.

**Hedef pazarlar:** Katar, BAE, Suudi Arabistan, Almanya

**Ücret kuralı:**
- IELTS/TOEFL belgeli + akıcı İngilizce → **2,5x** başarı ücreti
- Dil belgesi yok → **2x** başarı ücreti

**Garanti saat:**
```
Garanti = (Haftalık Saat × Dönem Haftası) ÷ 3
```

**Örnek pozisyonlar:**

| Ülke | Üniversite | Alan | Maaş | Dil Şartı |
|------|-----------|------|------|-----------|
| 🇶🇦 Katar | Qatar Foundation University | YZ & Veri Bilimi | $4.200/ay | IELTS 7.0+ |
| 🇦🇪 BAE | Khalifa University | Elektrik Müh. | $5.800/ay | TOEFL 100+ |
| 🇸🇦 Suudi Arabistan | KFUPM | Petrol Müh. | $6.200/ay | IELTS 6.5+ |
| 🇩🇪 Almanya | TU Berlin (Ortak) | Mekatronik | €4.800/ay | YDS 85+ |

---

## 7. Teslim Edilen Dosyalar

```
akademik_ik_paket/
│
├── web/
│   └── akademik_ik_web.html          # Web frontend (React + Babel CDN, tek dosya)
│
├── admin/
│   └── akademik_ik_admin.html        # Admin paneli (React + Babel CDN, tek dosya)
│
└── flutter/
    └── akademik_ik_flutter/
        ├── pubspec.yaml
        └── lib/
            ├── main.dart
            ├── constants.dart
            ├── screens/
            │   ├── landing_screen.dart
            │   ├── login_screen.dart
            │   ├── academic_dashboard.dart
            │   └── university_dashboard.dart
            └── widgets/
                └── shared.dart
```

### Kullanım

**Web & Admin:**
```
Dosyayı çift tıklayın → Tarayıcıda açılır
```

**Flutter:**
```bash
cd akademik_ik_flutter
flutter pub get
flutter run
```

---

## 8. Web Frontend — Detaylı Özellik Listesi

**Dosya:** `akademik_ik_web.html` | **Boyut:** ~84 KB | **~1.536 satır**

### Landing Sayfası

- [x] Navbar (logo, menü linkleri, giriş/kayıt butonları)
- [x] Hero bölümü (başlık, alt başlık, CTA, stat sayaçları: akademisyen/üniversite/yerleştirme)
- [x] Rol kartları (Akademisyen / Üniversite / Admin)
- [x] Nasıl Çalışır (5 adımlı akış)
- [x] Özellikler (6 kart: YZ eşleştirme, gizlilik, online ders, sözleşme, kadro sağlığı, analitik)
- [x] Üniversite logo şeridi (animasyonlu yatay kaydırma)
- [x] İçerik Merkezi (sempozyum ilanları + akademik dergi vitrini)
- [x] Fiyatlandırma (3 plan: Ücretsiz / Standart / Kurumsal)
- [x] Footer

### Akademisyen Paneli

**Sidebar menüsü:**

| Sekme | Durum | İçerik |
|-------|-------|--------|
| 📊 Gösterge Paneli | ✅ Tam | Stat kartları, CV tamamlama progress, bildirimler, Kadro Prestij Endeksi |
| 👤 Profil & CV | ✅ Tam | Ad, unvan, uyruk, doğum tarihi, telefon, doçentlik, çalışılan kurumlar, CELTA/DELTA/TESOL, native speaker, aile durumu |
| 📄 Yayınlar | ✅ Tam | SCI/Scopus/ESCI/Ulusal/Konferans sekmeleri, tablo, Q1/Q2 rozetleri, yayın ekleme modalı |
| 🔬 Projeler & Tezler | ✅ Tam | TÜBİTAK/BAP/AB Horizon proje listesi, tez danışmanlıkları tablosu, ekleme modalı |
| 🏆 Ödül & Sertifikalar | ✅ Tam | Ödül/Sertifika/Üyelik grupları, CELTA/Google Cloud/IEEE vb., ekleme modalı |
| 🌍 Online Ders Modülü | ✅ Tam | Yurt dışı pozisyon listesi, ücret çarpan kuralları, başvur butonu |
| 🔒 Tercih & Gizlilik | ✅ Tam | 6 toggle (telefon, e-posta, doğum, kurum, maaş, aile), "Profili Havuzdan Çek" kırmızı toggle, KVKK notu |
| ✉️ Mesajlar / YZ Chat | ✅ Tam | Chat baloncukları, akıllı yanıt mantığı |

### Üniversite Paneli

| Sekme | Durum | İçerik |
|-------|-------|--------|
| 📊 Genel Bakış | ✅ Tam | Kadro Sağlığı Panosu (departman bazlı doluluk), son işlemler |
| ➕ Talep Ekle | ✅ Tam | Form: bölüm, unvan, aylık/ders saati ücret türü, dil şartı, lokasyon |
| 📋 Taleplerim | ✅ Tam | Talep listesi, durum rozetleri |
| 👥 Aday Havuzu | ✅ Tam | Anonim kartlar (kod, alan, skor, dil), "Admin'e Bildir" butonu |
| 🤝 Eşleşmeler | ✅ Tam | Uyum skoru sıralaması, 8 kriter breakdown |
| 🌍 Online Pozisyonlar | ✅ Tam | Yurt dışı pozisyon ilanı ekleme, garanti saat hesabı |
| ✍️ Sözleşmeler | ✅ Tam | 2x/2.5x çarpan seçimi, otomatik başarı ücreti hesabı, dijital imza |
| 🤖 YZ Asistan | ✅ Tam | Chat, bağlamsal yanıt mantığı |

### Kayıt Sihirbazı

- [x] 4 adımlı wizard: Rol Seçimi → Kişisel Bilgiler → Akademik/Kurum Bilgileri → KVKK Onayı
- [x] İlerleme göstergesi
- [x] Üniversite modu (univMode flag)

### Giriş Ekranı

- [x] 3 rol seçici (Akademisyen / Üniversite / Admin)
- [x] Admin → Admin paneline yönlendirme

---

## 9. Admin Paneli — Detaylı Özellik Listesi

**Dosya:** `akademik_ik_admin.html` | **Boyut:** ~39 KB | **~661 satır**  
**Tema:** Koyu yeşil sidebar `#062318`

| Sekme | İçerik |
|-------|--------|
| 📊 Genel Gösterge | 5 KPI kartı, aylık yerleştirme bar chart, bekleyen işlemler listesi, son aktiviteler |
| 👤 Kullanıcı Yönetimi | Filtreli tablo (Tümü/Aktif/Bekliyor), tek tıkla "Onayla" butonu |
| 🤝 Eşleştirme Merkezi | YZ tarama kutusu (navy bg), özet stats, eşleşme kartları, "Bildirim Gönder" state yönetimi |
| 🤖 YZ Motor Yönetimi | 8 kriter için ayarlanabilir ağırlık input + progress bar, toplam %100 kontrolü, YZ Yol Haritası 4 faz tablosu |
| 💰 Finans & Sözleşme | Sözleşme tablosu (çarpan, başarı ücreti), "Ödendi İşaretle" butonu |
| 🌍 Online Ders Modülü | Yurt dışı talepler tablosu (bayrak, dil şartı, çarpan), garanti ücret formülü açıklaması |
| 📋 Aktivite Logları | Zaman + kullanıcı + işlem + rol + durum satırları |
| 📈 Raporlar | Unvan dağılımı, şehir dağılımı, Kadro Prestij Endeksi tablosu |
| 🖼️ İçerik & Reklam | Üniversite logo yönetimi, sempozyum ekle/kaldır, dergi ekle/kaldır |
| ⚙️ Sistem Ayarları | Platform adı, e-posta, token süresi, YZ tarama saati, KVKK iletişim |

---

## 10. Flutter Mobil App — Detaylı Özellik Listesi

**Zip:** `akademik_ik_flutter.zip` | **Toplam:** ~2.081 satır Dart

### Dosya Yapısı

```
lib/
├── main.dart                    (52 satır)   MaterialApp, router, tema
├── constants.dart               (35 satır)   AppColors, AppTextStyles
├── widgets/
│   └── shared.dart              (260 satır)  Paylaşılan bileşenler
└── screens/
    ├── landing_screen.dart      (428 satır)  Landing sayfası
    ├── login_screen.dart        (138 satır)  Giriş ekranı
    ├── academic_dashboard.dart  (555 satır)  Akademisyen paneli
    └── university_dashboard.dart(613 satır)  Üniversite paneli
```

### Paylaşılan Bileşenler (`shared.dart`)

- `AkademikLogo` — CustomPainter mortarboard + wordmark
- `AppBadge` — Renkli rozet
- `StatCard` — KPI kartı
- `ProgressRow` — Etiketli progress bar
- `AppCard` — Kenarlıklı kart container
- `SectionTitle` — Başlık + alt başlık
- `OutlineButton` — Kenarlıklı buton

### Akademisyen Dashboard Sekmeleri

| Sekme | İçerik |
|-------|--------|
| 📊 Dashboard | StatCard grid (4 kart), CV tamamlama ProgressRow'ları, bildirimler, Kadro Prestij Endeksi |
| 📄 Yayınlar | Sekme filtresi (SCI/Scopus/ESCI/Ulusal), yayın kartları, "Yayın Ekle" AlertDialog |
| 🔒 Gizlilik | Switch toggle'lar, KVKK info box, "Profili Havuzdan Çek" kırmızı switch |
| 🌍 Online Ders | Gradient hero banner, ücret çarpan kuralları, yurt dışı pozisyon kartları |
| 💬 Mesajlar | Chat UI (navy bg, balonlar), metin alanı + gönder butonu, akıllı yanıt |

### Üniversite Dashboard Sekmeleri

| Sekme | İçerik |
|-------|--------|
| 📊 Dashboard | Stat grid, Kadro Sağlığı progress'leri, son işlemler listesi |
| 👥 Aday Havuzu | Uyarı banner, anonim aday kartları (blur avatar, skor, dil rozetleri, "Admin'e Bildir") |
| 🤝 Eşleşmeler | YZ skor breakdown ProgressRow'ları, aday skor kartları |
| 📋 Sözleşmeler | Formül kutusu (navy bg), sözleşme kartları (çarpan, başarı ücreti, "Dijital İmzala") |
| 🌍 Online Ders | Mevcut ilanlar (bayrak, garanti saat kutusu), "Yeni Pozisyon İlanı" butonu |
| 💬 YZ Asistan | Chat UI, bağlamsal yanıt mantığı |

### Bağımlılıklar (`pubspec.yaml`)

```yaml
dependencies:
  http: ^1.1.0
  shared_preferences: ^2.2.2
  file_picker: ^6.1.1
  url_launcher: ^6.2.2
  fl_chart: ^0.65.0
  google_fonts: ^6.1.0
  flutter_svg: ^2.0.7
```

---

## 11. Sprint Planı

| Sprint | Süre | Kapsam | Çıktılar |
|--------|------|--------|----------|
| Sprint 1 | 2 hafta | Altyapı & Auth | DB schema, auth sistemi, kayıt wizard, e-posta doğrulama |
| Sprint 2 | 2 hafta | Akademisyen CV | Tüm CV modülleri, yayın/proje/ödül CRUD, ORCID entegrasyonu |
| Sprint 3 | 2 hafta | Üniversite & Havuz | Talep sistemi, gizli havuz, kısmi profil serializer |
| Sprint 4 | 2 hafta | YZ Eşleştirme | Eşleştirme motoru, admin bildirim sistemi, e-posta şablonları |
| Sprint 5 | 2 hafta | Sözleşme & Finans | Sözleşme akışı, PDF oluşturma, ödeme takibi |
| Sprint 6 | 2 hafta | Admin Paneli | Tüm admin araçları, raporlar, sistem ayarları, log görünümü |
| Sprint 7 | 1 hafta | Test & QA | Unit/entegrasyon/güvenlik testleri, bug fix |
| Sprint 8 | 1 hafta | Deployment | Docker, CI/CD, SSL, production ortamı |

**Toplam tahmini süre:** 14 hafta  
**Ekip:** 1 full-stack developer + 1 UI/UX designer (paralel çalışmayla)

---

## 12. Eksikler & Sonraki Adımlar

### Bu oturumda yapılmayan / yapılamayan parçalar

#### Backend (hiç yok)
- Node.js / Express API sunucusu
- PostgreSQL veritabanı ve Prisma şeması
- JWT kimlik doğrulama ve refresh token
- Gerçek dosya yükleme (AWS S3 veya benzeri)
- ORCID / AVESIS / AKBIS entegrasyonu

#### Gerçek YZ Entegrasyonu
- Mevcut eşleştirme mock veriye dayalı
- Gerçek Anthropic API çağrısı yok
- TF-IDF / vektör DB entegrasyonu yok

#### Bildirim & İletişim
- E-posta sistemi (SendGrid / SMTP)
- Push notification (FCM)
- SMS doğrulama

#### Ödeme
- iyzico / Stripe entegrasyonu yok
- Ödeme takibi sadece UI düzeyinde

#### Hukuki / Teknik Altyapı
- Dijital imza gerçek e-imza değil (UI simülasyonu)
- KVKK veri saklama/silme mekanizması yok
- Özel istihdam bürosu lisans akışı yok

#### Deployment
- Docker, CI/CD, SSL, domain kurulumu yok

#### Flutter
- Admin paneli mobilde yok (tasarım gereği masaüstü ağırlıklı)
- Gerçek API entegrasyonu yok; tüm veriler mock/statik

### Önerilen Sıradaki Adımlar

1. **Hukuki netleştirme** — özel istihdam bürosu izni, KVKK kaydı
2. **Backend iskelet** — Node/Express + PostgreSQL + Prisma şeması + JWT auth
3. **Gerçek eşleştirme motoru** — Anthropic API veya pgvector
4. **E-posta + bildirim altyapısı** — SendGrid + FCM
5. **Ödeme entegrasyonu** — iyzico (Türkiye için)
6. **5-10 üniversiteyle kapalı beta**
7. **Ölçekleme**

---

## 13. Konuşma Özeti — Oturum 1

**Tarih:** 3 Eylül 2026  
**Süre:** ~25 dakika

### Yapılanlar

| # | Konu | Sonuç |
|---|------|-------|
| 1 | Proje başlatma | Üç platformun (web, admin, Flutter) aynı anda build edilmesine karar verildi |
| 2 | Kaynak okuma | akademik_ik_promptlar.docx, akademik_ik.pdf, akademikinsankaynaklari_com.md okundu |
| 3 | Logo tasarımı | Mortarboard SVG + wordmark, navy + gold renk sistemi belirlendi |
| 4 | Web frontend | Landing + akademisyen paneli + üniversite paneli + kayıt sihirbazı + giriş ekranı oluşturuldu |
| 5 | Admin paneli | Koyu yeşil sidebar ile 10 sekmeli tam admin paneli oluşturuldu |
| 6 | Flutter | pubspec.yaml, main.dart, constants.dart, shared.dart, landing_screen.dart, login_screen.dart tamamlandı |

### Oturum 1'de Eklenen Özellikler

- Dil sınavı başarı ücreti çarpanı (2x / 2.5x notasyonu)
- Maaş uyumu + çalışma koşulları eşleştirme kriterleri
- Uyruk alanı + yabancı uyruklu filtresi
- CELTA/DELTA/TESOL sertifikaları + native speaker alanı
- Üniversite logo şeridi + sempozyum/dergi vitrini
- Doğum tarihi, telefon, doçentlik bilgisi, çalıştığı üniversiteler, aile durumu
- Kadro Prestij Endeksi + Kadro Sağlığı Panosu
- Ders saatli eleman için garanti ücret formülü
- Online Ders Modülü (yurt dışı üniversitelere online eleman)

### Oturum 1 Sonunda Bekleyen

- Flutter: academic_dashboard.dart ve university_dashboard.dart eksikti
- Flutter zip oluşturulmamıştı

---

## 14. Konuşma Özeti — Oturum 2

**Tarih:** 4–6 Eylül 2026

### Yapılanlar

| # | Konu | Sonuç |
|---|------|-------|
| 1 | Flutter devamı | academic_dashboard.dart (555 satır) oluşturuldu |
| 2 | Flutter devamı | university_dashboard.dart (613 satır) oluşturuldu |
| 3 | Flutter zip | akademik_ik_flutter.zip oluşturuldu ve output'a kopyalandı |
| 4 | Proje analizi | Tüm dosyalar incelendi, stub bölümler tespit edildi |
| 5 | Stub tamamlama | ProjectsPage: projeler listesi + tezler tablosu + ekleme modalı |
| 6 | Stub tamamlama | AwardsPage: ödül/sertifika/üyelik grupları + ekleme modalı |
| 7 | Dokümantasyon | Bu MD dosyası oluşturuldu |
| 8 | Paket | Tüm dosyalar tek zip'e toplandı |

### Oturum 2 Sonunda Durum

- Web frontend: **Tüm sekmeler tam, stub yok**
- Admin paneli: **Tüm sekmeler tam**
- Flutter: **Tüm dart dosyaları tamamlandı, zip hazır**

---

*AkademiK İK · Akademik İnsan Kaynakları Menejerlik Ofisi · 2026*
