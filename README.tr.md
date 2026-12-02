# ⚽ Dünya Kupası 2026 — Tahmin Turnuvası

Arkadaş grubun için mobil uyumlu, karanlık temalı bir **maç tahmin** uygulaması.
Google ile giriş, kullanıcı adı, maç başlamadan **15 dk önce kilitlenen** tahminler,
tur çarpanlı puanlama ve **canlı liderlik tablosu**.

Stack: **Next.js 14 (App Router) + Tailwind CSS + Firebase (Auth + Firestore)**.

---

## Neden Firebase? (Firebase mı, Supabase mı?)

Senin durumun için **Firebase daha kolay** — önerim bu. Kısaca:

| | Firebase ✅ (seçildi) | Supabase |
|---|---|---|
| Google ile Giriş | Google’ın kendi ürünü, tek tıkla açılır | Çalışır ama OAuth ayarını elle yaparsın |
| Veritabanı | Firestore (NoSQL) — şema kurmana gerek yok | Postgres (SQL) — tablo/şema yazman gerekir |
| Canlı güncelleme | `onSnapshot` ile hazır, liderlik tablosu anında | Realtime var ama kurulumu biraz daha elle |
| Ücretsiz katman | Küçük grup için fazlasıyla yeter | O da yeterli |
| Kurulum eforu | **Düşük** | Orta |

**Supabase ne zaman?** SQL’e hâkimsen, ilişkisel sorgular/raporlar istiyorsan
Supabase çok güçlü. Ama küçük bir tahmin oyununda Firebase seni daha hızlı bitirir.
Bu repo **Firebase** ile yazıldı.

---

## Özellikler
- 🔐 Google ile giriş + ilk girişte benzersiz **kullanıcı adı**
- 🗳️ Maç tahmini: ev/deplasman skoru, uzatma/penaltı, maçın adamı (serbest metin)
- ⏱️ Maça **15 dk** kala otomatik kilit (canlı geri sayım + güvenlik kuralında da zorunlu)
- 🧮 Puanlama: taraf +3, skor +2, uzatma +1, maçın adamı +1 — **tur çarpanıyla**
- 🏆 **Canlı** liderlik tablosu (podyum + sıralama)
- 📜 Geçmiş maçlar: gerçek sonuç + herkesin tahmini ve aldığı puan
- ⚙️ Admin paneli: sonuç gir → puanları **otomatik** dağıt, maçın adamını onayla

---

## Proje Yapısı
```
wc26/
├─ firestore.rules            # Firestore güvenlik kuralları
├─ firestore-schema.md        # Veritabanı şeması (koleksiyon/alan açıklamaları)
├─ firebase.json              # CLI ile kural dağıtımı için
├─ .env.local.example         # Firebase anahtarları şablonu (kopyala → .env.local)
├─ public/
│  └─ logo-placeholder.svg    # Geçici logo (kendi logonla değiştir)
└─ src/
   ├─ app/
   │  ├─ layout.jsx           # Fontlar + AuthProvider + AppShell
   │  ├─ page.jsx             # Ana sayfa (yaklaşan maçlar + tahmin kartları)
   │  ├─ leaderboard/page.jsx # Liderlik tablosu
   │  ├─ past/page.jsx        # Geçmiş maçlar
   │  ├─ admin/page.jsx       # Admin paneli (sonuç + puan dağıtımı)
   │  └─ globals.css
   ├─ components/
   │  ├─ AppShell.jsx         # Giriş/kullanıcı-adı kapısı + Header + Navbar
   │  ├─ LoginScreen.jsx      # Google ile giriş ekranı
   │  ├─ UsernameModal.jsx    # Kullanıcı adı belirleme
   │  ├─ Navbar.jsx           # Alt navigasyon
   │  ├─ MatchCard.jsx        # Tahmin kartı (kilit + geri sayım)
   │  ├─ Leaderboard.jsx      # Canlı sıralama (podyum)
   │  ├─ PastMatchCard.jsx    # Sonuç + herkesin tahmini
   │  ├─ RoundBadge.jsx       # Tur rozeti (renk + çarpan)
   │  ├─ LogoPlaceholder.jsx  # Logo alanı
   │  └─ UI.jsx               # Küçük ortak parçalar
   ├─ context/
   │  └─ AuthContext.jsx      # Auth durumu + kullanıcı adı işlemleri
   └─ lib/
      ├─ firebase.js          # Firebase init
      ├─ rounds.js            # Turlar: çarpan + renk
      ├─ scoring.js           # ⭐ Saf puan hesaplama fonksiyonu
      ├─ admin.js             # Puan dağıtımı + maçın adamı onayı
      └─ seed.js              # Örnek maçlar
```

---

## Kurulum — Adım Adım

### 0) Gereksinim
- **Node.js 18+** kurulu olmalı.

### 1) Paketleri yükle
```bash
npm install
```

### 2) Firebase projesi oluştur
1. https://console.firebase.google.com → **Proje ekle**, bir isim ver.
2. Google Analytics’i istersen kapatabilirsin (gerekli değil).

### 3) Google ile Giriş’i aç
- Sol menüde **Build → Authentication → Get started**.
- **Sign-in method** sekmesinde **Google**’ı seç → **Enable** → Kaydet.

### 4) Firestore veritabanını oluştur
- **Build → Firestore Database → Create database**.
- **Production mode** seç (kuralları biz vereceğiz), bir bölge seç (örn. `eur3`).

### 5) Web yapılandırmasını al ve `.env.local` oluştur
- **Proje Ayarları (⚙️) → Genel → Uygulamalarınız → Web (`</>`)** ile bir web app ekle.
- Çıkan `firebaseConfig` değerlerini kopyala.
- Proje kökünde şablonu kopyalayıp doldur:
```bash
cp .env.local.example .env.local
```
`.env.local` içine değerleri yapıştır:
```
NEXT_PUBLIC_FIREBASE_API_KEY=...
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=proje-id.firebaseapp.com
NEXT_PUBLIC_FIREBASE_PROJECT_ID=proje-id
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=proje-id.appspot.com
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=...
NEXT_PUBLIC_FIREBASE_APP_ID=...
```

### 6) Güvenlik kurallarını dağıt
**Kolay yol (konsoldan):** Firestore → **Rules** sekmesini aç, `firestore.rules`
dosyasının içeriğini yapıştır → **Publish**.

**veya CLI ile:**
```bash
npm i -g firebase-tools
firebase login
firebase use --add        # projeyi seç
firebase deploy --only firestore:rules
```

### 7) Uygulamayı çalıştır
```bash
npm run dev
```
http://localhost:3000 → **Google ile Giriş** → kullanıcı adını belirle.

### 8) Kendini admin yap
Admin paneli için kendi kullanıcı dokümanını yetkilendir:
1. Bir kez giriş yap (böylece `users/{uid}` dokümanın oluşur).
2. Firebase konsolu → **Firestore → `users` koleksiyonu → kendi dokümanın**.
3. `isAdmin` alanını **`true`** yap (yoksa boolean olarak ekle) → Kaydet.
4. Sayfayı yenile; alt menüde **⚙️ Admin** görünür.

### 9) Örnek maçları yükle (opsiyonel)
Admin panelinde sağ üstte **“Örnek maçları yükle”** → 1 oynanmış + birkaç yaklaşan maç eklenir.
Gerçekte maçları admin panelinden sonuç girerek yönetir, yeni maçları Firestore
konsolundan da ekleyebilirsin (`matches` koleksiyonu — şema için `firestore-schema.md`).

---

## Puanlama Nasıl İşler?
`src/lib/scoring.js` içindeki **saf** `calculatePoints()` fonksiyonu:

- Tarafı/kazananı doğru → **+3**
- Skoru birebir doğru → **+2** (kazananın üstüne)
- Uzatma/penaltı tahmini doğru → **+1**
- Maçın adamı doğru → **+1** (metin eşleşmesi *veya* admin onayı)

Toplam, **tur çarpanıyla** çarpılır:
`Son 32 = 1x · Son 16 = 1.5x · Çeyrek = 2x · Yarı = 3x · Final = 4x`.

Admin bir maçın sonucunu girip **“Puanları dağıt”** dediğinde, o maçın tüm
tahminleri puanlanır ve etkilenen herkesin toplam puanı **sıfırdan yeniden** hesaplanır
(yani tekrar çalıştırmak güvenli/idempotent). “Maçın adamı”nı sonradan onaylarsan
puanlar otomatik güncellenir.

> Maçın adamı eşleşmesi Türkçe/aksan duyarsızdır ve soyad eşleşmesini kabul eder
> (“Messi” ↔ “Lionel Messi”). Yine de admin tek tıkla **“Adamı doğru say”** diyebilir.

---

## Vercel’e Dağıtım
1. Projeyi bir GitHub reposuna gönder.
2. https://vercel.com → **New Project** → repoyu seç.
3. **Environment Variables** kısmına `.env.local`’deki tüm `NEXT_PUBLIC_FIREBASE_*`
   değerlerini ekle.
4. **Deploy**.
5. Firebase → Authentication → **Settings → Authorized domains** kısmına Vercel
   alan adını (`...vercel.app`) ekle ki Google girişi çalışsın.

---

## Özelleştirme
- **Tur renkleri/çarpanları:** `src/lib/rounds.js` (renk = turun “ısısı”).
- **Logo:** `public/logo-placeholder.svg` yerine kendi logonu koy ya da
  `src/components/LogoPlaceholder.jsx` içeriğini değiştir.
- **Görselindeki paletle birebir eşleştirme:** Tasarım WC26 canlı paletinden
  (camgöbeği→lime→sarı→turuncu→pembe→mor) kuruldu; `tailwind.config.js`’deki
  `wc` renklerini değiştirerek tonları kendi görseline uydurabilirsin.

## Notlar
- **Bileşik index gerekmez.** Tüm sorgular tek alanlıdır; sıralama/filtre istemci
  tarafında yapılır. Yani Firestore’da ekstra index kurmana gerek yok.
- Puanı kullanıcılar **kendileri yazamaz**; güvenlik kuralları yalnız admin’e izin verir.
- 15 dk kilidi hem arayüzde hem **güvenlik kuralında** zorunludur.
