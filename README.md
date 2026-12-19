# WatchWith — Canlı & Senkronize YouTube İzleme Odaları (Watch Party)

**WatchWith**, kullanıcıların YouTube videolarını resmi **YouTube IFrame Player API (`YT.Player`)** üzerinden gerçek zamanlı ve senkronize şekilde birlikte izleyebildiği, canlı sohbet edebildiği, anlık emoji tepkileri paylaşabildiği ve ortak video kuyruğu yönetebildiği modern bir **Watch Party** web uygulamasıdır.

🌐 **Canlı Demo:** https://watchwith-weld.vercel.app

---

## Öne Çıkan Özellikler

- **Resmi YouTube `YT.Player` Senkronizasyonu:**
  - Oynat/duraklat, zaman çizelgesinde ileri-geri sarma ve gecikme/drift telafisi.
  - Tarayıcı otomatik oynatma (autoplay) engeline karşı tek tıkla **"İzlemeye Katıl & Sesi Aç"** katmanı ve anlık host zamanına yeniden eşitleme.
  - Gömülmeye kapalı veya hatalı videolar için açıklayıcı hata yönetimi.
  - Masaüstü klavye kısayolları (`Space`: Oynat/Duraklat, `←` / `→`: ±10 saniye).
- **Ortak Kontrol ve Otomatik Kuyruk:**
  - Oda oluştururken seçilebilen **"Sadece Host Kontrolü"** ayarı (kapalıyken tüm katılımcılar videoyu kontrol edebilir).
  - Ortak video oynatma sırası (queue) ve video bittiğinde sıradaki videoya otomatik geçiş.
- **Misafir & Kayıtlı Kullanıcı Desteği:**
  - **Firebase Anonymous Auth** sayesinde hesap açmadan tek tıkla odaya katılma, sohbet etme ve canlı senkronizasyon.
  - **Google ile Giriş** ve **E-posta / Şifre** ile kalıcı kullanıcı hesabı.
- **Gizli Odalar, PIN ve Davet Bağlantısı:**
  - 6 haneli PIN kodu ve `?room=` / `?pin=` bağlantılarıyla anında katılım.
  - Gizli (`isPrivate`) odalar herkese açık keşfet ve arama listelerinde görünmez.
- **Gerçek Zamanlı Sosyal Deneyim:**
  - Firestore tabanlı canlı sohbet, aktif katılımcı listesi (presence heartbeat) ve odadaki herkese anlık yansıyan yüzen emoji reaksiyonları.
  - Kalıcı favori odalar ve son izlenen odalar geçmişi.
- **Responsive Masaüstü & Mobil Tasarım:**
  - Mobilde tek sütunlu akış, masaüstünde geniş 2–3 sütunlu oda keşfi ve **solda video / sağda canlı sohbet** iki sütunlu izleme odası.
  - İnternet kesintisi algılandığında otomatik çevrimdışı durum uyarısı.

---

## Teknoloji Yığını

| Katman | Teknoloji |
| :--- | :--- |
| **Arayüz** | React 19, TypeScript, Vite 8 |
| **Stil** | Tailwind CSS v4 (`@tailwindcss/vite`), Material Symbols Outlined |
| **Video Oynatıcı** | Resmi YouTube IFrame Player API (`YT.Player`) + Vimeo/Dailymotion Embed desteği |
| **Backend & Gerçek Zamanlı Veri** | Firebase Authentication (Google, Email/Password, Anonymous) & Cloud Firestore |
| **Yayınlama** | Vercel (`vercel.json` SPA yönlendirmesi) |

---

## Proje Yapısı

```text
├── public/                     # PWA ikonları, manifest ve statik varlıklar
├── src/
│   ├── components/
│   │   ├── YouTubePlayer.tsx   # Resmi YT.Player sarmalayıcısı, autoplay & hata yönetimi
│   │   ├── LiveRoomScreen.tsx  # Canlı izleme odası (video, senkron bar, sohbet, kuyruk)
│   │   ├── HomeScreen.tsx      # Oda keşfi, kategori filtresi ve PIN ile katılım
│   │   ├── SearchScreen.tsx    # Oda, host ve kategori arama
│   │   ├── MyRoomsScreen.tsx   # Kullanıcının odaları, son izlenenler ve favoriler
│   │   ├── ProfileScreen.tsx   # Profil, biyografi ve gerçek zamanlı istatistikler
│   │   ├── CreateRoomModal.tsx # Yeni oda oluşturma, PIN ve davet paylaşımı
│   │   └── AuthModal.tsx       # Google ve E-posta/Şifre giriş-kayıt penceresi
│   ├── context/
│   │   └── FirebaseContext.tsx # Auth, Firestore dinleyicileri, favoriler, geçmiş ve CRUD
│   ├── lib/
│   │   ├── firebase.ts         # .env / fallback tabanlı Firebase başlatma ve Auth yardımcıları
│   │   └── youtube.ts          # YouTube/Vimeo/Dailymotion URL ayrıştırıcı ve oEmbed
│   └── App.tsx                 # Ekran yönetimi, davet linki (?room= / ?pin=) ve offline takibi
├── firestore.rules             # Firestore güvenlik ve yetkilendirme kuralları
├── vercel.json                 # Vercel SPA rewrite yapılandırması
└── .env.example                # Ortam değişkeni şablonu
```

---

## Kurulum ve Yerel Çalıştırma

```bash
# 1. Bağımlılıkları yükleyin
npm install

# 2. Geliştirme sunucusunu başlatın (http://localhost:3000)
npm run dev

# 3. TypeScript tip kontrolü
npm run lint

# 4. Üretim derlemesi (Production build)
npm run build
```

---

## Firebase Kurulumu

1. `.env.example` dosyasını `.env.local` olarak kopyalayıp kendi Firebase Web App bilgilerinizi doldurun:
   ```env
   VITE_FIREBASE_API_KEY=...
   VITE_FIREBASE_AUTH_DOMAIN=...
   VITE_FIREBASE_PROJECT_ID=...
   VITE_FIREBASE_STORAGE_BUCKET=...
   VITE_FIREBASE_MESSAGING_SENDER_ID=...
   VITE_FIREBASE_APP_ID=...
   VITE_FIREBASE_FIRESTORE_DATABASE_ID=(default)
   ```
2. **Firebase Console → Security → Authentication → Sign-in method** altından şu sağlayıcıları etkinleştirin:
   - **Google**
   - **Email/Password**
   - **Anonymous** *(giriş yapmadan odaya giren misafirler için)*
3. **Firebase Console → Firestore Database → Rules** sekmesine proje kökündeki `firestore.rules` dosyasının içeriğini yapıştırıp **Publish** deyin.
4. Canlıya aldığınız domaini (ör. `watchwith-weld.vercel.app`) **Authentication → Settings → Authorized domains** listesine ekleyin.

---

## Vercel ile Yayınlama

Projede `vercel.json` hazırdır. Vercel üzerinde projeyi bağlayıp yukarıdaki `VITE_FIREBASE_*` ortam değişkenlerini **Settings → Environment Variables** altına ekledikten sonra:

```bash
vercel deploy --prod
```

komutuyla veya GitHub entegrasyonu üzerinden doğrudan yayınlayabilirsiniz.
