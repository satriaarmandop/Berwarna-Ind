# Setup Firebase untuk Berwarna-Ind

## Langkah 1 — Buat Project Firebase

1. Buka https://console.firebase.google.com
2. Klik **"Add project"** → masukkan nama, misalnya `berwarna-ind`
3. Nonaktifkan Google Analytics (opsional) → **Create project**

## Langkah 2 — Aktifkan Authentication

1. Di sidebar kiri, klik **Build → Authentication**
2. Klik **"Get started"**
3. Tab **Sign-in method** → aktifkan:
   - **Email/Password** → Enable → Save
   - **Google** → Enable → masukkan support email → Save

## Langkah 3 — Daftarkan Web App

1. Di Project Overview, klik ikon **`</>`** (Web app)
2. Masukkan nama app: `berwarna-ind-web`
3. **Jangan** centang Firebase Hosting → **Register app**
4. Salin konfigurasi `firebaseConfig` yang muncul

## Langkah 4 — Buat File .env.local

Buat file `.env.local` di folder `berwarna-ind/` (sejajar dengan `package.json`):

```env
VITE_FIREBASE_API_KEY=AIzaSy...
VITE_FIREBASE_AUTH_DOMAIN=nama-project.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=nama-project
VITE_FIREBASE_STORAGE_BUCKET=nama-project.firebasestorage.app
VITE_FIREBASE_MESSAGING_SENDER_ID=123456789
VITE_FIREBASE_APP_ID=1:123456789:web:abcdef
```

## Langkah 5 — Tambahkan Authorized Domain (untuk Google Login)

1. Firebase Console → Authentication → **Settings** → **Authorized domains**
2. Tambahkan `localhost` (sudah ada by default)
3. Jika deploy, tambahkan domain production kamu

## Langkah 6 — Jalankan App

```bash
npm run dev
```

Sekarang fitur Login, Register, dan Google Sign-In sudah aktif!
