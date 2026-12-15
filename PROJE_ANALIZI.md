# WatchWith — Proje Analizi ve Teknik Dokümantasyon

**WatchWith**, kullanıcıların YouTube, Vimeo ve Dailymotion videolarını gerçek zamanlı ve senkronize şekilde birlikte izleyebildiği, canlı sohbet edebildiği, emoji reaksiyonları gönderebildiği ve ortak oynatma listesi (kuyruk) yönetebildiği bir **Canlı & Senkronize İzleme Odaları (Watch Party)** web uygulamasıdır.

---

## 1. Teknoloji Yığını (Tech Stack)

- **Arayüz & Çekirdek:** React 19 (`19.0.1`), TypeScript (`~7.0.2`), Vite (`8.3.0`)
- **Stil & Tasarım Sistemi:** Tailwind CSS v4 (`@tailwindcss/vite`), özel karanlık tema tokenları (`src/index.css`), Google Fonts (`Space Grotesk`, `Plus Jakarta Sans`), Material Symbols Outlined & `lucide-react`
- **Animasyon & Medya:** `motion` (`12.23.24`), `react-player` (`3.4.0`), YouTube/Vimeo/Dailymotion Embed API'leri
- **Backend & Gerçek Zamanlı Altyapı:** Firebase (`13.0.0`)
  - **Firebase Authentication:** Google ile giriş ve E-posta/Şifre ile giriş-kayıt
  - **Cloud Firestore:** Odalar, oynatma durumu senkronizasyonu, canlı sohbet, katılımcı varlığı (presence) ve ortak video kuyruğu
- **Diğer Paketler:** `package.json` içerisinde `@google/genai`, `express` ve `dotenv` tanımlıdır; ancak mevcut `src/` istemci kodu doğrudan Vite + React + Firebase mimarisi üzerinden çalışmaktadır.

---

## 2. Dizin ve Dosya Yapısı

```text
project-a/
├── index.html                   # Uygulama HTML şablonu, fontlar ve meta etiketleri
├── package.json                 # Bağımlılıklar ve npm/vite scriptleri
├── vite.config.ts               # Vite + React + Tailwind yapılandırması
├── tsconfig.json                # TypeScript derleyici ayarları
├── firebase-applet-config.json  # Firebase proje ve veritabanı yapılandırması
├── firebase-blueprint.json      # Firestore veri modeli ve şema tanımı
├── firestore.rules              # Firestore güvenlik ve yetkilendirme kuralları
├── metadata.json                # Uygulama adı, açıklaması ve yetenek bilgileri
├── public/assets/aistudio/      # Statik görsel ve referans varlıkları
└── src/
    ├── main.tsx                 # React giriş noktası (FirebaseProvider sarmalayıcısı)
    ├── App.tsx                  # Ana yönlendirme, URL davet (?room= / ?pin=) yönetimi, modallar
    ├── types.ts                 # Tüm TypeScript arayüzleri (WatchRoom, ChatMessage, vb.)
    ├── index.css                # Tailwind v4 tema değişkenleri ve global stiller
    ├── context/
    │   └── FirebaseContext.tsx  # Auth, Firestore dinleyicileri, localStorage önbelleği ve CRUD
    ├── lib/
    │   ├── firebase.ts          # Firebase başlatma, Auth fonksiyonları ve hata yönetimi
    │   └── youtube.ts           # YouTube/Vimeo/Dailymotion URL ayrıştırıcı ve oEmbed yardımcıları
    ├── data/
    │   └── mockData.ts          # Varsayılan odalar, örnek katılımcılar, arşiv ve arkadaş verileri
    └── components/
        ├── Header.tsx           # Ekrana göre değişen üst bar
        ├── BottomNav.tsx        # 4 sekmeli alt gezinme çubuğu
        ├── HomeScreen.tsx       # Oda keşfi, kategori filtresi ve PIN ile katılım
        ├── SearchScreen.tsx     # Oda, host, kategori ve platform etiketi arama
        ├── MyRoomsScreen.tsx    # Kullanıcının odaları, izleme geçmişi ve favoriler
        ├── ProfileScreen.tsx    # Kullanıcı profili, biyografi düzenleme ve arkadaş listesi
        ├── LiveRoomScreen.tsx   # Senkronize video oynatıcı, sohbet, kuyruk ve reaksiyonlar
        ├── SessionDetailsScreen.tsx # Tamamlanan oturum analizi ve sohbet arşivi (.txt indirme)
        ├── CreateRoomModal.tsx  # Yeni oda oluşturma, PIN üretimi ve davet paylaşımı
        └── AuthModal.tsx        # Google ve E-posta/Şifre giriş-kayıt penceresi
```

---

## 3. Uygulama Mimarisi ve Temel Akışlar

### 3.1. Ekran Yönetimi ve Yönlendirme (`src/App.tsx`)
Uygulama tek sayfa (SPA) mantığıyla `ScreenView` durumu üzerinden iki ana görünüm modu sunar:
- **Sekmeli Görünüm (`tabs`):** `BottomNav` üzerinden `Ana Sayfa` (`HomeScreen`), `Ara` (`SearchScreen`), `Odalarım` (`MyRoomsScreen`) ve `Profil` (`ProfileScreen`) ekranları arasında geçiş yapılır.
- **Tam Ekran Görünümler:**
  - `live-room`: Aktif izleme odası (`LiveRoomScreen`).
  - `session-details`: Tamamlanmış izleme oturumunun analiz ve sohbet arşivi (`SessionDetailsScreen`).
- **Davet Linki Desteği:** Uygulama açılışında URL parametrelerindeki `?room=<roomId>` veya `?pin=<PIN>` değerleri okunarak kullanıcı doğrudan ilgili izleme odasına yönlendirilir.

### 3.2. Gerçek Zamanlı Senkronizasyon ve Veri Katmanı (`src/context/FirebaseContext.tsx`)
- **Kimlik Doğrulama & Misafir Desteği:** Firebase Auth oturum durumu (`onAuthStateChanged`) dinlenir. Giriş yapmamış kullanıcılar için `localStorage` üzerinde kalıcı bir `guestClientId` üretilir.
- **Hibrit Veri Birleştirme:** Firestore `/rooms` koleksiyonu `onSnapshot` ile gerçek zamanlı dinlenir; `localStorage` üzerindeki özel odalar/geçersiz kılmalar (`overrides`) ve `mockData.ts` içindeki varsayılan odalar (`FEATURED_HERO_ROOM`, `LIVE_ROOMS`) ile birleştirilir.
- **Oda İşlemleri:** Oda oluşturma, oynatma durumu (`isPlaying`, `currentTime`, `timecode`, `progressPercent`) güncelleme, medya URL'si değiştirme, sohbet mesajı gönderme, katılımcı varlığı (`participants`) güncelleme, ortak kuyruğa (`queue`) video ekleme/çıkarma ve oda silme işlemleri bu context üzerinden yönetilir.

### 3.3. Çoklu Medya Desteği (`src/lib/youtube.ts`)
- `parseMediaEmbedUrl` fonksiyonu; **YouTube** (`youtube.com`, `youtu.be`, `shorts`, `live`, `embed`), **Vimeo** (`vimeo.com`, `player.vimeo.com`) ve **Dailymotion** (`dailymotion.com`, `dai.ly`, `geo.dailymotion.com`) bağlantılarını algılayıp kanonik URL, embed URL ve küçük resim (thumbnail) üretir.
- `fetchMediaTitle`, YouTube oEmbed API üzerinden video başlığını otomatik olarak çeker.

---

## 4. Ekranlar ve Bileşenler

| Bileşen | Görev ve Öne Çıkan Özellikler |
| :--- | :--- |
| **HomeScreen** | Öne çıkan canlı oda kartı, kategori filtreleme (`Tümü`, `Animasyon`, `Bilim Kurgu`, `Kısa Film`, `4K Açık Film`), 6 haneli oda PIN kodu ile doğrudan katılım ve yer imi/favori ekleme. |
| **SearchScreen** | Oda başlığı, alt başlık, host adı veya kategoriye göre anlık arama ve platform etiketlerine (`YouTube 4K`, `YouTube Embed`, `YouTube Sync`, `Ses Açık`) göre filtreleme. |
| **LiveRoomScreen** | Senkronize video oynatıcı, oynat/duraklat ve zaman çizelgesi kontrolü, canlı sohbet akışı, katılımcı listesi, ortak video kuyruğu, sesli sohbet/mikrofon durumu, yüzen emoji reaksiyonları ve oda silme/paylaşım araçları. |
| **CreateRoomModal** | Video URL'si veya hazır test videolarından (`QUICK_TEST_PRESETS`) seçim, otomatik 6 haneli PIN üretimi, gizli/herkese açık oda, sesli sohbet ve "Sadece Host Kontrolü" (`isHostOnlyControl`) ayarları. |
| **MyRoomsScreen** | Kullanıcının oluşturduğu odalar, izleme geçmişi, favoriler ve izleme istatistikleri özeti. |
| **SessionDetailsScreen** | Tamamlanmış oturuma ait senkron skoru, ortalama gecikme, katılımcı liderlik tablosu, sohbet içi arama/filtreleme ve sohbet dökümünü `.txt` dosyası olarak indirme. |
| **ProfileScreen** | Kullanıcı bilgileri, VIP/PRO rozeti, düzenlenebilir biyografi, arkadaş listesi (çevrimiçi filtreleme ile) ve istatistikler. |
| **AuthModal** | Google ile tek tıkla giriş veya E-posta/Şifre ile giriş ve yeni hesap oluşturma. |

---

## 5. Firestore Veri Modeli ve Güvenlik Kuralları

`firebase-blueprint.json` ve `firestore.rules` dosyalarına göre veritabanı yapısı şu şekildedir:

- `/users/{userId}`: Kullanıcı profili (`displayName`, `username`, `email`, `photoURL`, `bio`, `isPro`, vb.). Sadece oturum açmış kullanıcılar okuyabilir; sadece belge sahibi oluşturabilir/güncelleyebilir/silebilir.
  - `/users/{userId}/sessions/{sessionId}`: Kullanıcının tamamlanmış oturum arşivi. Yalnızca belge sahibine açıktır.
- `/rooms/{roomId}`: İzleme odaları (`title`, `hostId`, `pin`, `mediaUrl`, `isPlaying`, `currentTime`, `isHostOnlyControl`, vb.). Herkes okuyabilir; sadece oda sahibi (`hostId`) silebilir. `isHostOnlyControl` kapalıysa (`false`), oturum açmış diğer katılımcılar da oynatma alanlarını güncelleyebilir.
  - `/rooms/{roomId}/messages/{messageId}`: Oda içi gerçek zamanlı sohbet mesajları.
  - `/rooms/{roomId}/participants/{participantId}`: Odadaki aktif katılımcı varlığı (heartbeat ve mikrofon durumu).
  - `/rooms/{roomId}/queue/{itemId}`: Oda içi ortak video oynatma kuyruğu.

---

## 6. Kurulum ve Çalıştırma

Projeyi yerel ortamda çalıştırmak için (`package.json` scriptleri):

```bash
# 1. Bağımlılıkları yükleyin
npm install

# 2. Geliştirme sunucusunu başlatın (http://localhost:3000)
npm run dev

# 3. Tip kontrolü (TypeScript)
npm run lint

# 4. Üretim derlemesi (Production build)
npm run build
```
