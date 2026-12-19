# WatchWith — Senkronize YouTube İzleme Odaları (Watch Party)

**WatchWith**, kullanıcıların YouTube videolarını resmi YouTube IFrame Player API (`YT.Player`) üzerinden gerçek zamanlı senkronizasyonla birlikte izleyebildiği, canlı sohbet edebildiği, emoji reaksiyonları paylaşabildiği ve ortak video kuyruğu yönetebildiği bir web uygulamasıdır.

## Öne Çıkan Özellikler
- **YouTube `YT.Player` Senkronizasyonu:** Oynat/duraklat, zaman çizelgesi sarma, gecikme/drift telafisi, klavye kısayolları (`Space`, `←`, `→`) ve tarayıcı autoplay engeli için tek tıkla "İzlemeye Katıl & Sesi Aç" katmanı.
- **Ortak Kontrol ve Otomatik Kuyruk:** İsteğe bağlı "Sadece Host Kontrolü" kilidi ve video bittiğinde sıradaki videoya otomatik geçiş.
- **Misafir & Kayıtlı Kullanıcı Desteği:** Firebase Anonymous Auth ile hesap açmadan anlık katılım; Google ve E-posta/Şifre ile kalıcı hesap.
- **Gizli Odalar ve Davet Linki:** 6 haneli PIN kodu ve `?room=` / `?pin=` davet bağlantıları.
- **Responsive Tasarım:** Mobilde tek sütun, masaüstünde geniş ızgara ve yan yana video + canlı sohbet düzeni.

## Kurulum ve Yerel Çalıştırma

```bash
# 1. Bağımlılıkları yükleyin
npm install

# 2. Geliştirme sunucusunu başlatın (http://localhost:3000)
npm run dev

# 3. Tip kontrolü ve üretim derlemesi
npm run lint
npm run build
```

## Kendi Firebase Projenizi Bağlama
1. `.env.example` dosyasını `.env.local` olarak kopyalayıp kendi Firebase Web App bilgilerinizi doldurun.
2. **Firebase Console → Authentication → Sign-in method** altından **Anonymous**, **Email/Password** ve (isteğe bağlı) **Google** sağlayıcılarını etkinleştirin.
3. Proje kökündeki `firestore.rules` dosyasını Firestore Rules sekmesine veya Firebase CLI ile deploy edin:
   ```bash
   firebase deploy --only firestore:rules
   ```

## Yayınlama (Vercel)
`vercel.json` SPA yönlendirmesi hazırdır. Projeyi Vercel'e bağlayıp `.env.local` içindeki `VITE_FIREBASE_*` değişkenlerini Vercel Environment Variables kısmına eklemeniz ve canlı domaininizi Firebase Console → **Authentication → Settings → Authorized domains** listesine eklemeniz yeterlidir.
