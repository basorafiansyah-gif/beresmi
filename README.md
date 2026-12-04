# Beresmi — Real-Time Dispatch Jasa Lokal (Makassar, Maros & Gowa)

Progressive Web App (PWA) untuk menghubungkan customer dengan penyedia jasa lokal di **Makassar, Maros, dan Gowa** menggunakan mekanisme **real-time dispatch (3 kandidat terdekat × 60 detik, maks. 3 menit)**, ruang **In-App Chat**, peta OpenStreetMap + Leaflet, ulasan bintang 1–5, serta panel moderasi Superadmin.

## Stack Teknologi
- **Framework:** Next.js 16 (App Router, TypeScript)
- **Styling:** Tailwind CSS v4 (`Plus Jakarta Sans` & `Inter`)
- **Peta:** OpenStreetMap + Leaflet (`leaflet`)
- **Database:** SQLite (`node:sqlite` / `DatabaseSync`, tersimpan di `data/beresmi.db`)
- **PWA:** `public/manifest.json` & `public/sw.js`

## Menjalankan Proyek

```bash
npm install
npm run dev
```

Untuk mode produksi, salin `.env.example` ke `.env` lalu isi `AUTH_SECRET` dan `SEED_ADMIN_PASSWORD`:

```bash
npm run build
npm run start
```

Buka `http://localhost:3000`. Database SQLite otomatis diinisialisasi saat pertama kali endpoint atau halaman diakses.

## Akun Demo (Mode Development / `SEED_DEMO_DATA=true`)
- **Customer:** `customer@beresmi.id` / `Customer123!`
- **Mitra Servis AC #1 (Panakkukang):** `ac1@beresmi.id` / `Provider123!`
- **Mitra Servis AC #2 (Rappocini):** `ac2@beresmi.id` / `Provider123!`
- **Mitra Servis AC #3 (Turikale, Maros):** `ac3@beresmi.id` / `Provider123!`
- **Mitra Belum Onboarding:** `mitra.baru@beresmi.id` / `Provider123!`
- **Superadmin:** `admin@beresmi.id` / `AdminBeresmi123!`

## 6 Kategori Jasa Baku
1. `Tukang Bangunan`
2. `Servis AC/Elektronik`
3. `Jasa Jahit`
4. `Sedot WC`
5. `Tukang Ledeng/Pipa`
6. `Servis Motor/Mobil Panggilan`
