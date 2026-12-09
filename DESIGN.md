---
version: 1.0.0
name: Beresmi Operational Dispatch System
description: "Sistem desain operasional Beresmi (PWA real-time dispatch jasa lokal untuk Makassar, Maros, dan Gowa). Berlandaskan Deep Emerald sebagai jangkar kepercayaan dan navigasi, Burnt Orange sebagai aksen aksi sekunder/prioritas antrean, permukaan putih datar berborder halus di atas canvas slate terang, serta angka tabular presisi untuk timer 60 detik/3 menit, jarak Haversine (km), dan rating."
dial: "ENERGY 2 / RHYTHM 2 / MOTION 2"
colors:
  primary: "#047857"
  primary-hover: "#065F46"
  primary-pressed: "#05684C"
  on-primary: "#FFFFFF"
  primary-soft: "#ECFDF5"
  primary-soft-alt: "#F0FDF4"
  primary-border-soft: "#D1FAE5"
  primary-border-active: "#A7F3D0"
  live-indicator: "#10B981"
  accent: "#EA580C"
  accent-strong: "#C2410C"
  accent-soft: "#FFF7ED"
  accent-tint: "#FFEDD5"
  accent-border: "#FED7AA"
  rating-amber: "#F59E0B"
  canvas: "#F8FAFC"
  canvas-alt: "#FBFDFC"
  surface-card: "#FFFFFF"
  surface-muted: "#F1F5F9"
  border-subtle: "#E2E8F0"
  border-muted: "#CBD5E1"
  text-primary: "#0F172A"
  text-secondary: "#475569"
  text-muted: "#64748B"
  success: "#047857"
  success-bg: "#ECFDF5"
  warning: "#B45309"
  warning-strong: "#92400E"
  warning-accent: "#D97706"
  warning-bg: "#FEF3C7"
  warning-border: "#FDE68A"
  danger: "#B91C1C"
  danger-icon: "#DC2626"
  danger-bg: "#FEE2E2"
  danger-border: "#FECACA"
  neutral-action: "#475569"
  neutral-action-hover: "#334155"
typography:
  hero-title:
    fontFamily: "Plus Jakarta Sans"
    fontSize: "clamp(24px, 2.2vw + 15px, 36px)"
    fontWeight: 800
    lineHeight: 1.18
    letterSpacing: "-0.025em"
  page-title:
    fontFamily: "Plus Jakarta Sans"
    fontSize: "clamp(20px, 0.8vw + 17px, 24px)"
    fontWeight: 700
    lineHeight: 1.25
    letterSpacing: "-0.015em"
  section-title:
    fontFamily: "Plus Jakarta Sans"
    fontSize: "18px"
    fontWeight: 700
    lineHeight: 1.3
    letterSpacing: "-0.01em"
  card-title:
    fontFamily: "Plus Jakarta Sans"
    fontSize: "15px"
    fontWeight: 700
    lineHeight: 1.35
    letterSpacing: "0em"
  figure-timer:
    fontFamily: "Plus Jakarta Sans"
    fontSize: "30px"
    fontWeight: 800
    lineHeight: 1.1
    letterSpacing: "-0.02em"
    fontVariantNumeric: "tabular-nums lining-nums"
  figure-stat:
    fontFamily: "Plus Jakarta Sans"
    fontSize: "28px"
    fontWeight: 800
    lineHeight: 1.15
    fontVariantNumeric: "tabular-nums lining-nums"
  body:
    fontFamily: "Inter"
    fontSize: "14px"
    fontWeight: 400
    lineHeight: 1.55
  body-sm:
    fontFamily: "Inter"
    fontSize: "13px"
    fontWeight: 400
    lineHeight: 1.45
  label:
    fontFamily: "Inter"
    fontSize: "12px"
    fontWeight: 600
    lineHeight: 1.35
  caption:
    fontFamily: "Inter"
    fontSize: "12px"
    fontWeight: 500
    lineHeight: 1.4
  button:
    fontFamily: "Inter"
    fontSize: "14px"
    fontWeight: 700
    lineHeight: 1.2
rounded:
  sm: "8px"
  md: "12px"
  lg: "16px"
  pill: "9999px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "12px"
  base: "16px"
  lg: "20px"
  xl: "24px"
  xxl: "32px"
  container-sm: "672px"
  container-md: "896px"
  container-lg: "1024px"
  container-max: "1152px"
tap-targets:
  minimum: "44px"
  critical-cta: "48px"
  offer-decision: "50px"
  mobile-dock-center: "48px"
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    rounded: "{rounded.md}"
    minHeight: "{tap-targets.critical-cta}"
  button-danger:
    backgroundColor: "{colors.danger-icon}"
    textColor: "{colors.on-primary}"
    rounded: "{rounded.md}"
    minHeight: "{tap-targets.minimum}"
  button-offer-reject:
    backgroundColor: "{colors.danger-bg}"
    textColor: "{colors.danger}"
    borderColor: "{colors.danger-border}"
    rounded: "{rounded.md}"
    minHeight: "{tap-targets.offer-decision}"
  card-flat:
    backgroundColor: "{colors.surface-card}"
    borderColor: "{colors.border-subtle}"
    rounded: "{rounded.lg}"
    elevation: "none"
  card-active-offer:
    backgroundColor: "{colors.surface-card}"
    borderColor: "{colors.primary}"
    rounded: "{rounded.lg}"
    elevation: "0 10px 25px -5px rgba(4, 120, 87, 0.10)"
  field-input:
    backgroundColor: "{colors.surface-card}"
    borderColor: "{colors.border-subtle}"
    focusBorderColor: "{colors.primary}"
    rounded: "{rounded.md}"
    minHeight: "{tap-targets.minimum}"
  badge-status:
    rounded: "{rounded.pill}"
    fontSize: "12px"
    fontWeight: 600
---

# Beresmi Design System Specification (`DESIGN.md`)

> Dokumen ini adalah sumber arah visual dan standar kualitas UI/UX resmi aplikasi PWA **Beresmi** (marketplace *real-time dispatch* jasa lokal wilayah **Makassar, Maros, dan Gowa**). Seluruh token warna dipertahankan 100% dari palet codebase saat ini, dengan penegasan kontras WCAG AA, hierarki surface, eliminasi *AI slop* (`antislop` mode **during**), serta aturan interaksi dan motion.

---

## 1. Design Read & Identity Dials

> **Reading this as:** Operational local-service dispatch PWA untuk warga dan teknisi di Makassar, Maros, dan Gowa, dengan gaya **Operasional Bersih, Cepat Dipindai, dan Jujur**, dial **ENERGY 2 / RHYTHM 2 / MOTION 2**.

- **ENERGY 2 (Balanced Operational):** Tegas dan sigap untuk aksi cepat (memanggil teknisi dalam 60 detik atau menerima tawaran order), tanpa dekorasi berlebih yang mengaburkan angka penting.
- **RHYTHM 2 (Varied with Purpose):** Tiap blok memiliki struktur sesuai fungsinya. Area aksi utama di `/` menonjol jelas, sedangkan halaman `/request/[id]/matching`, `/provider/dashboard`, dan `/chat/[requestId]` berfokus pada satu keputusan utama per layar.
- **MOTION 2 (Functional & Guided):** Motion hanya dipakai untuk mengarahkan fokus pada perubahan state *real-time* (status layar tunggu pesanan customer, kartu tawaran 60 detik penyedia jasa, indikator tab aktif `layoutId`, pesan chat baru, star picker) dan scroll halaman halus (Lenis), sambil menghormati `prefers-reduced-motion: reduce`.
- **Identity Motif:** Kartu putih datar berborder presisi `#E2E8F0`, aksen aktif Deep Emerald `#047857`, preview foto kondisi yang jujur dan bersih untuk sisi customer, serta angka tabular presisi (`00:59`, `1,4 km`, `4.8`) di ruang operasional penyedia jasa.

---

## 2. Color Palette & Contrast Rules (WCAG AA Verified)

Palet utama **tidak diubah**. Penyesuaian hanya mengatur pasangan teks/latar agar seluruh teks memenuhi batas minimal WCAG AA (`>= 4.5:1` teks normal, `>= 3.0:1` teks besar 18px+ atau komponen non-teks).

| Role | Token CSS (`:root`) | Hex | Kegunaan Tepat | Rasio Kontras Terverifikasi |
|---|---|---|---|---|
| **Primary Brand** | `--brand-primary` | `#047857` | Tombol aksi utama, pin peta, ikon kategori, border aktif | `#FFFFFF` on `#047857` = **5.48:1 (PASS AA)** |
| **Primary Hover** | `--brand-primary-hover` | `#065F46` | Hover CTA utama & penekanan sub-teks di atas tint | `#FFFFFF` on `#065F46` = **7.68:1 (PASS AA)** |
| **Primary Soft** | `--brand-soft` / `-alt` | `#ECFDF5` / `#F0FDF4` | Fill state aktif kategori, badge Online, card timer kandidat | `#047857` on `#ECFDF5` = **5.21:1 (PASS AA)** |
| **Primary Border Soft** | `--brand-border-soft` | `#D1FAE5` / `#A7F3D0` | Border halus panel aktif/trust/resume banner | Pembatas non-teks di canvas terang |
| **Secondary Accent** | `--accent-secondary` | `#EA580C` | Ikon fokus sekunder, timer normal, dot penanda dock aktif, CTA besar non-kecil | `#FFFFFF` on `#EA580C` = **3.56:1 (FAIL AA untuk teks normal; HINDARI teks kecil putih di atas `#EA580C`)** |
| **Secondary Dark (Teks)** | `--accent-strong` | `#C2410C` | Teks di atas `#FFEDD5` / `#FFF7ED` atau pill teks putih | `#C2410C` on `#FFEDD5` = **4.52:1 (PASS AA)**; `#FFFFFF` on `#C2410C` = **5.18:1 (PASS AA)** |
| **Secondary Tint** | `--accent-soft` / `-tint` | `#FFF7ED` / `#FFEDD5` | Latar timer normal sebelum urgent, badge status "Mencari Mitra", border `#FED7AA` | Pasangkan dengan `#C2410C` |
| **Rating Accent** | `--accent-amber` | `#F59E0B` | Fill & stroke bintang ulasan (`StarDisplay` & `StarPicker`) | Non-teks ikon bintang (disertai teks angka `#0F172A`) |
| **Canvas** | `--canvas` / `--canvas-warm` | `#F8FAFC` / `#FBFDFC` | Latar halaman utama dan area thread chat | Base ground (~75% layar) |
| **Surface Card** | `--surface` | `#FFFFFF` | Permukaan kartu utama, input form, modal, navbar | Surface utama (`1px solid #E2E8F0`) |
| **Surface Muted** | `--surface-muted` | `#F1F5F9` | Pill status pasif ("Dibatalkan", "Offline"), avatar/ikon netral | Pasangkan dengan `#475569` |
| **Border Subtle** | `--border-subtle` | `#E2E8F0` / `#CBD5E1` | Garis pemisah kartu, input default, garis timeline stepper | Garis struktural 1px |
| **Text Primary** | `--text-primary` | `#0F172A` | Heading, nama mitra, isi catatan, label form | `#0F172A` on `#F8FAFC` = **17.06:1 (PASS AA)** |
| **Text Secondary** | `--text-secondary` | `#475569` | Deskripsi pendukung, label sekunder, tombol netral ("Matikan ke Offline") | `#475569` on `#FFFFFF` = **7.58:1 (PASS AA)** |
| **Text Muted** | `--text-muted` | `#64748B` | Caption, helper text, unit/tanggal sekunder (hindari ukuran < 12px) | `#64748B` on `#FFFFFF` = **4.76:1**, on `#F8FAFC` = **4.55:1 (PASS AA batas minimal)** |
| **Warning** | `--status-warning-text` | `#B45309` / `#92400E` (`bg: #FEF3C7`, `border: #FDE68A`) | Notice GPS luar wilayah, banner offline, "Waktu Habis", status "Perlu Tinjauan". *(Catatan: jangan pakai `#D97706` untuk teks di atas `#FEF3C7` karena hanya 2.86:1)* | `#B45309` on `#FEF3C7` = **4.51:1 (PASS AA)**; `#92400E` on `#FEF3C7` = **6.37:1 (PASS AA)** |
| **Danger** | `--status-danger-text` | `#B91C1C` di atas `#FEE2E2`; `#DC2626` hanya di atas `#FFFFFF` atau tombol solid | Error alert, tombol "Tolak", penangguhan akun, urgency `<= 15 detik` (`border: #FECACA`). *(Jangan pakai teks kecil `#DC2626` di atas `#FEE2E2` karena 3.95:1 FAIL AA)* | `#B91C1C` on `#FEE2E2` = **5.30:1 (PASS AA)**; `#DC2626` on `#FFFFFF` = **4.83:1 (PASS AA)** |

### Aturan Konsistensi Palet
1. **Dosis Aksen:** Deep Emerald `#047857` hanya untuk kontrol interaktif primer, elemen terpilih, dan indikator status online/selesai. Burnt Orange `#EA580C`/`#C2410C` hanya untuk sorotan antrean pencarian dan penekanan urgensi sekunder, tidak boleh tersebar di seluruh ikon/border dekoratif.
2. **Tanpa Token Liar:** Dilarang menambah hex di luar tabel di atas (hapus hard-code satu kali pakai seperti `#34D399` atau gradasi blur oranye dekoratif di belakang teks putih).
3. **Status Tidak Pernah Mengandalkan Warna Saja:** Setiap status (`Online`, `Offline`, `Ditolak`, `Diterima`, `Waktu Habis`, `Error`) wajib disertai teks label eksplisit dan/atau ikon relevan.

---

## 3. Typography & `tabular-nums`

- **Heading (`--font-heading`):** `Plus Jakarta Sans` (`weight: 600, 700, 800`), dipakai untuk `h1`, `h2`, `h3`, judul kartu utama, nama brand `Beresmi`, dan angka timer besar (`00:59`).
- **Body & UI (`--font-sans`):** `Inter` (`weight: 400, 500, 600, 700`), dipakai untuk label, formulir, pesan chat, deskripsi jasa, tombol, dan metadata.
- **Aturan Wajib `tabular-nums`:** Kelas `tabular-nums` (`font-variant-numeric: tabular-nums lining-nums`) **WAJIB** aktif pada:
  1. Countdown kandidat `60 detik` (`00:59` di `LiveMatchingClient` dan `IncomingOfferCard`).
  2. Countdown batas total pencarian `3 menit` (`03:00`).
  3. Jarak Haversine dalam kilometer (`1,2 km`, `< 0,1 km`).
  4. Rating (`4.8`), jumlah ulasan (`(12)`), jumlah karakter input (`0/500`), estimasi tarif angka, koordinat GPS/OSM, dan stempel waktu pesan chat (`15:08`).
- **Hindari Tipografi AI Slop:** Jangan memakai monospace besar sebagai dekorasi, hindari uppercase dengan tracking terlalu lebar di judul konten, dan hindari teks < `12px` pada label fungsional berlatar abu-abu muted.

---

## 4. Layout, Spacing, Elevation & Shapes

### Container & Breakpoints
- **App Shell Header & Main Container:** `max-w-6xl` (`1152px`), padding samping `px-4` (`16px` mobile) hingga `sm:px-6` (`24px` tablet/desktop).
- **Kepadatan Vertikal Berbasis Alur:**
  - Halaman utama (`/`): `max-w-5xl` (`1024px`). Di mobile (`< 768px`), kategori & form pemesanan harus langsung terasa dekat dan mudah dijangkau tanpa tertimbun blok penjelas berulang.
  - Halaman *single-focus* (`/request/[id]/matching`, `/history`, `/onboarding/provider`): `max-w-2xl` / `max-w-3xl` agar fokus terjaga di tengah.
  - Ruang Chat (`/chat/[requestId]`): `max-w-4xl` dengan area pesan tinggi fleksibel terhadap viewport (`min-h` / `h-[52dvh]` atau `calc` yang ramah keyboard mobile).
- **Spacing Scale:** Bertumpu pada kelipatan `4px` (`gap-2` `8px`, `gap-3` `12px`, `space-y-4` `16px`, `p-5` `20px`, `p-6` `24px`, `space-y-6` `24px`). Tidak boleh ada celah raksasa kosong di mobile maupun kartu berdesakan tanpa gap.
- **Mobile Reflow (`< 768px`) & Tap Targets:**
  - Zero horizontal overflow pada `320px` hingga `1440px+`.
  - Tap target standar minimal `44px × 44px`.
  - Aksi krusial (**Terima Order**, **Tolak**, **Cari Penyedia Jasa**, **Tandai Selesai**) minimal `48px`–`50px`.
  - Padding bawah `<main>` pada mobile (`pb-24` + `safe-area-inset-bottom`) wajib memberi ruang cukup agar tombol submit terbawah tidak tertutup fixed bottom dock.

### Elevation & Shadow Discipline
1. **Default Datar (`shadow-none`):** Kartu form, kartu kategori tidak aktif, daftar riwayat, ringkasan order, dan metric cards memakai `border border-[#E2E8F0]` tanpa drop shadow.
2. **Elevation Terpilih (Maks. 3 Peran):**
   - `shadow-sm` / `shadow-md` ringan hanya pada kontrol mengambang (`IncomingOfferCard` saat aktif masuk, dropdown/toast, tombol pusat mobile bottom dock) dan `ReportModal` (`shadow-xl`).
3. **Glassmorphism Dose Cap (Maks. 1–2 Elemen):** Hanya pada sticky top header / mobile bottom dock (`bg-white/95 backdrop-blur-sm`) dan scrim dialog modal. Dilarang memasang backdrop-blur di hero blobs, card badge, dan step-card di dalam halaman sekaligus.

### Border Radius Scale
- `rounded-lg` (`8px`): Ikon badge kecil, chip filter kompak, inner tag.
- `rounded-xl` (`12px`): Tombol aksi (`button`), `<input>`, `<select>`, `<textarea>`, gelembung info internal, dan gelembung chat (`rounded-2xl` diperbolehkan khusus gelembung chat agar terasa seperti ruang pesan modern).
- `rounded-2xl` (`16px`): Kartu utama, container section, modal, dan wrapper peta Leaflet.
- `rounded-full`: Status badge, avatar/node angka bulat, dan action button melingkar tengah di bottom dock mobile.

---

## 5. Core Components Contract

1. **Navigation (`AppShell`):**
   - Desktop header: logo ikon + `Beresmi`, link navigasi berbasis peran dengan `layoutId="desktop-nav-pill"`, status akun & `Keluar` / `Masuk` + `Daftar`.
   - Mobile bottom dock (`md:hidden`): navigasi thumb-friendly dengan tombol aksi tengah menonjol. Setiap item menunjuk destinasi/aksi nyata (`R-24`, `R-26`), bebas titik dekoratif palsu.
   - Base CSS wajib menyertakan `cursor: pointer` untuk semua elemen interaktif aktif dan `cursor: not-allowed` untuk `disabled`.
2. **6 Kategori Jasa Baku & Unggahan Foto Kondisi (`CustomerHomeClient`):**
   - Wajib tepat 6 kategori (`Tukang Bangunan`, `Servis AC/Elektronik`, `Jasa Jahit`, `Sedot WC`, `Tukang Ledeng/Pipa`, `Servis Motor/Mobil Panggilan`) dengan `role="radio"`, `aria-checked`, SVG ikon kustom di `/icons/categories/*.svg` (`stroke="#047857"`), `layoutId="home-category-active"` pada card aktif, dan indikator check Emerald.
   - Sisi customer menyembunyikan aturan dispatch internal (kandidat #1–#3, timer 60 detik/3 menit) serta tidak menampilkan daftar mitra sebelum diterima. Langkah 4 pada formulir menampilkan unggahan & preview foto kondisi yang dipilih customer (`photo_url`, opsional, JPG/PNG/WEBP, maks 5 MB) beserta state kosong dan validasi error yang jelas.
3. **Layar Tunggu Sederhana Customer (`LiveMatchingClient`):**
   - Menampilkan status menunggu yang tenang (`"Menunggu pesanan diterima..."`) tanpa mengekspos nomor kandidat atau hitungan mundur internal, dilengkapi tombol `"Batalkan Pesanan"` dan kartu **Detail Permintaan Anda** yang menampilkan lokasi, catatan, serta foto kondisi (`photo_url`) yang dikirim customer.
   - State akhir wajib: `"Sedang tidak ada penyedia jasa saat ini"` (`data-testid="no-provider-state"`) + tombol `"Coba Pesan Lagi"`, atau redirect otomatis ke `/chat/[requestId]`.
4. **Provider Dashboard & Incoming Offer (`ProviderDashboardClient`, `IncomingOfferCard`):**
   - Di sisi penyedia jasa, logika dispatch 3 kandidat terdekat × 60 detik tetap berjalan normal. Ketika `offer` hadir, `IncomingOfferCard` tampil paling atas dengan border `#047857` 2px, **progress bar 60 detik** + countdown `tabular-nums`, data customer + jarak `km` + catatan kebutuhan + **lampiran foto kondisi customer (`offer.photo_url`)** bila tersedia, dan tombol **Tolak** (`data-testid="reject-offer-btn"`, `min-h-[50px]`) berdampingan tombol **Terima Order** (`data-testid="accept-offer-btn"`, `min-h-[50px]`).
   - Status *Urgent* (`<= 15 detik`): bar & countdown berubah ke `#B91C1C` di atas `#FEE2E2` dengan denyut indikator tenang, tidak ada teks atau ikon yang memantul (*no `animate-bounce`* terus-menerus).
   - Hierarchy dashboard tanpa penawaran: Prioritaskan **Status Online/Offline** + **Pesanan Aktif** di paling atas; angka statistik (`Order Selesai` & `Rating`) bersifat sekunder dan jujur bila masih nol (`Mitra Baru`, bukan tanda dash kosong).
5. **In-App Chat & Review (`ChatRoomClient`, `ChatReviewSection`, `StarRating`, `ReportModal`):**
   - Header ringkas (nama mitra/pelanggan, kecamatan, estimasi tarif, badge status, aksi `Tandai Selesai` `data-testid="mark-completed-btn"`, `Lihat Peta Lokasi`, `Laporkan`).
   - Container chat (`data-lenis-prevent` + tinggi responsif viewport mobile) + form kirim pesan tetap nyaman dijangkau keyboard mobile + *quick-reply chips* kontekstual saat chat masih kosong.
   - `ReportModal` mendukung tutup via tombol `Escape` (`R-26`, `R-32`), trap/return fokus yang rapi, dan `data-lenis-prevent`.
6. **Peta OpenStreetMap & Leaflet (`LeafletMap`):**
   - Wrapper `rounded-2xl border border-[#E2E8F0]`, marker pin `#047857`, popup aman berbasis DOM (`textContent`), serta tidak pernah diganggu oleh Lenis smooth scroll.

---

## 6. Motion & Smooth Scrolling Rules

1. **Global Reduced Motion:** `<MotionConfig reducedMotion="user">` membungkus seluruh aplikasi di [AppShell.tsx](file:///D:/ProyekWeb/beresmi/src/components/AppShell.tsx).
2. **Kurva & Spring Baku ([src/lib/motion.ts](file:///D:/ProyekWeb/beresmi/src/lib/motion.ts)):**
   - `EASE_OUT_EXPO = [0.22, 1, 0.36, 1]`
   - `SPRING_TACTILE = { type: "spring", stiffness: 460, damping: 32 }` (untuk `whileTap={{ scale: 0.97 }}`, `layoutId` pill/tab, dan star picker).
   - `SPRING_CARD = { type: "spring", stiffness: 360, damping: 28 }` (untuk kemunculan `IncomingOfferCard`).
   - `STATE_TRANSITION = { duration: 0.22, ease: EASE_OUT_EXPO }` (untuk `AnimatePresence` perubahan status & alert).
3. **Properti GPU-Only & Larangan Loop Berlebihan:**
   - Animasi hanya memodifikasi `transform` (`x`, `y`, `scale`), `opacity`, atau `layoutId` terbatas. Dilarang menganimasikan `width`/`height`/`top`/`left`/`blur` pada daftar kartu; progress bar 60 detik wajib menggunakan `scaleX` dengan `transformOrigin: "left"`.
   - Tidak ada orb background yang mengembang-mengempis terus-menerus (`repeat: Infinity`) atau ikon `animate-bounce` di kartu offer. Satu-satunya indikator periodik yang diizinkan hanya dot status *real-time* kecil ketika benar-benar sedang *Online* / *Searching* / *Urgent <= 15s* (tanpa glow berlebihan).
4. **Lenis Smooth Scrolling ([SmoothScrollProvider.tsx](file:///D:/ProyekWeb/beresmi/src/components/SmoothScrollProvider.tsx)):**
   - Aktif hanya untuk desktop/pointer wheel scroll saat `prefers-reduced-motion: no-preference`.
   - Mati otomatis bila `prefers-reduced-motion: reduce` aktif (termasuk perubahan live media query).
   - Mengecualikan `.leaflet-container`, `[data-lenis-prevent]`, dan `[role='dialog']` agar pan/zoom peta OpenStreetMap dan scroll dalam chat tidak tersendat.

---

## 7. Anti-Slop Governance (Do's & Don'ts)

**Do**
- Tampilkan hanya angka yang benar-benar berasal dari database atau state real-time (`onlineProvidersCount`, `completedCount`, `rating_avg` hanya bila `review_count > 0`); jika belum ada ulasan, tampilkan `"Mitra Baru"` atau sembunyikan badge angka rating.
- Pastikan semua tulisan UI manusiawi, ringkas, dalam Bahasa Indonesia alami, dan bebas karakter em dash (`U+2014`); gunakan koma, titik dua, atau tanda kurung sesuai konteks.
- Pastikan tombol `Terima Order` dan `Tolak` selalu berada pada koordinat stabil meski angka countdown `00:59 -> 00:00` berjalan (`tabular-nums`).
- Uji semua pasangan warna teks/background via contrast check sehingga >= 4.5:1 (normal) dan >= 3.0:1 (besar).

**Don't**
- Jangan menampilkan logika internal dispatch (kandidat #1–#3, timer 60 detik/3 menit) atau daftar penyedia jasa di halaman customer sebelum pesanan diterima.
- Jangan memakai `4.9` atau angka rata-rata fallback fiktif ketika ulasan = `0`.
- Jangan menumpuk badge kapsul di atas `<h1>` atau memakai ikon generik AI (`Sparkles`, `Zap` hias) dan `animate-bounce` di bel tawaran.
- Jangan mengubah logika dispatch di sisi backend dan penyedia jasa (6 kategori, 3 kandidat × 60 detik, total 180 detik, auto-chat `/chat/[requestId]`, status `"Sedang tidak ada penyedia jasa saat ini"`, role guard, dan selector E2E Playwright).
