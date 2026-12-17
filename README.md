<div align="center">

<img src="./public/brand-logo.png" alt="Logo Eco Waste Corner UPJ" width="112" />

# Eco Waste Corner UPJ

**Ruang edukasi dan pemilahan sampah untuk mahasiswa Universitas Pembangunan Jaya.**

Pilah sampah di stasiun pilah kampus, pindai kode QR pada tong, ambil foto bukti dari kamera, jawab kuis singkat, kumpulkan poin, lalu tukarkan menjadi poin JSDP.

<br />

<p>
  <strong>Live Demo:</strong> <a href="https://eco-waste-corner.vercel.app">eco-waste-corner.vercel.app</a>
</p>

<p>
  <img src="https://img.shields.io/badge/Next.js-16.4.5-12182B?style=flat-square&logo=nextdotjs&logoColor=white" alt="Next.js 16.4.5" />
  <img src="https://img.shields.io/badge/React-19.3.0-2438A6?style=flat-square&logo=react&logoColor=white" alt="React 19.3.0" />
  <img src="https://img.shields.io/badge/TypeScript-5-2438A6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript 5" />
  <img src="https://img.shields.io/badge/Tailwind_CSS-4-1E7A4B?style=flat-square&logo=tailwindcss&logoColor=white" alt="Tailwind CSS 4" />
  <img src="https://img.shields.io/badge/Firebase-13.2.0-F4B81E?style=flat-square&logo=firebase&logoColor=12182B" alt="Firebase 13.2.0" />
</p>

<p>
  <a href="#tampilan-aplikasi">Tampilan</a> ·
  <a href="#tentang-proyek">Tentang</a> ·
  <a href="#alur-penggunaan">Alur</a> ·
  <a href="#halaman-dan-fitur">Fitur</a> ·
  <a href="#tech-stack">Tech Stack</a> ·
  <a href="#aturan-poin-dan-jsdp">Aturan Poin</a> ·
  <a href="#menjalankan-secara-lokal">Instalasi</a> ·
  <a href="#setup-firebase">Firebase</a> ·
  <a href="#struktur-proyek">Struktur</a> ·
  <a href="#batasan-dan-pengembangan">Pengembangan</a>
</p>

</div>

---

## Ringkasan Cepat

| Metrik Proyek | Detail |
| :--- | :--- |
| **Lokasi Stasiun Pilah** | `2` titik kampus (**Spot A**: Dekat Pantry Kantin, **Spot B**: Dekat Parkiran Motor) |
| **Kategori Tong** | `3` jenis (**Organik**, **Plastik/Kertas**, **Residu**) |
| **Kode QR Unik** | `6` tautan langsung per lokasi dan kategori tong |
| **Kurs Penukaran** | `10 poin` → `5 poin JSDP` (satu arah, kelipatan `10`) |

---

## Tampilan Aplikasi

<p align="center">
  <img src="./docs/screenshots/app/01-beranda-hero.png" alt="Beranda Eco Waste Corner UPJ" width="100%" />
  <br />
  <sub><strong>Beranda</strong>: hero utama, tiga tong berkode warna beserta poin dasar, dan ringkasan empat langkah scan.</sub>
</p>

| Panduan Persiapan Sebelum Membuang | Cek Cepat Kondisi Sampah |
| :---: | :---: |
| <img src="./docs/screenshots/app/02-edukasi-persiapan.png" alt="Panduan Persiapan Sebelum Dibuang" width="100%" /> | <img src="./docs/screenshots/app/03-cek-cepat.png" alt="Cek Cepat Kondisi Sampah" width="100%" /> |
| <sub>Tiga langkah singkat agar sampah daur ulang tidak tercampur sisa makanan atau minyak.</sub> | <sub>Kuis cepat 3 soal acak dari 30 item kamus sampah untuk latihan memilah.</sub> |

| Peta Stasiun Pilah Kampus | Halaman Masuk dan Daftar |
| :---: | :---: |
| <img src="./docs/screenshots/app/04-peta-lokasi.jpg" alt="Peta Stasiun Pilah Kampus" width="100%" /> | <img src="./docs/screenshots/app/05-login.png" alt="Halaman Masuk dan Daftar" width="100%" /> |
| <sub>Foto lokasi asli untuk Spot A (Kantin Gedung A) dan Spot B (Parkiran Motor Gedung A).</sub> | <sub>Login dengan akun Google atau email/kata sandi tanpa batasan domain kampus.</sub> |

| Dasbor dan Papan Skor Poin | Panel Tukar Poin ke Poin JSDP |
| :---: | :---: |
| <img src="./docs/screenshots/app/06-dashboard.png" alt="Dasbor dan Papan Skor Poin" width="100%" /> | <img src="./docs/screenshots/app/07-tukar-jsdp.png" alt="Panel Tukar Poin ke Poin JSDP" width="100%" /> |
| <sub>Ringkasan saldo poin, status scan instan, profil mahasiswa, dan tombol scan.</sub> | <sub>Konversi satu arah dengan kurs tetap 10 poin menjadi 5 poin JSDP.</sub> |

---

## Tentang Proyek

**Eco Waste Corner UPJ** adalah aplikasi web edukasi sekaligus sistem pencatatan aktivitas pemilahan sampah di lingkungan kampus Universitas Pembangunan Jaya (UPJ). Aplikasi ini menghubungkan kebiasaan memilah sampah secara fisik di kampus dengan pencatatan **poin JSDP**, salah satu syarat kelulusan mahasiswa UPJ.

Di dalam aplikasi, terdapat dua jenis poin yang fungsinya dipisahkan secara tegas:

| Jenis Poin | Sumber | Fungsi |
| :--- | :--- | :--- |
| **Poin** | Aktivitas pindai QR, kuis, dan foto bukti (instan saat jeda kosong, atau disetujui admin saat jeda aktif/tanpa foto) | Saldo sementara hasil memilah sampah (dapat berkurang jika terkena penalti) |
| **Poin JSDP** | Penukaran satu arah dari saldo `poin` (`10 poin = 5 poin JSDP`) | Poin syarat kelulusan yang dikumpulkan di akun mahasiswa |

> [!NOTE]
> Penukaran hanya berlaku satu arah dari **poin** ke **poin JSDP**. Tidak ada katalog hadiah, keranjang belanja, maupun penukaran balik ke saldo awal.

---

## Alur Penggunaan

```mermaid
flowchart TD
    A["1. Datang ke Stasiun Pilah<br/>(Spot A / Spot B)"] --> B["2. Pindai QR di Tong<br/>(lokasi & kategori otomatis terkunci)"]
    B --> C["3. Foto Bukti via Kamera & Pilih Jenis Sampah<br/>(cek ONNX lokal + fallback Gemini)"]
    C --> D["4. Jawab 2 Soal Kuis Singkat & Kirim"]
    D --> E{"Cek Pelanggaran Otomatis<br/>(barang salah / foto salah / SHA-256 duplikat)"}
    E -- "Melanggar" --> P["Penalti -3 Poin<br/>& Blokir Scan 15 Menit"]
    E -- "Aman, ada foto & jeda 5 menit kosong" --> I["Poin Instan Masuk Saldo<br/>(Disetujui otomatis)"]
    E -- "Aman, dalam jeda 5 menit / tanpa foto" --> M["Antrean Verifikasi Admin (/admin)"]
    M -- "Disetujui" --> I
    I --> J["Tukar Poin ke Poin JSDP (/dashboard)"]
```

1. **Pindai QR tong**: Mahasiswa memindai QR memakai kamera bawaan ponsel atau pemindai langsung di `/scan`. Lokasi dan jenis tong langsung terkunci dari URL QR (`/scan?lokasi=...&tong=...`). Kode ketik di bawah QR tersedia sebagai cadangan saat kamera bermasalah.
2. **Pilih barang dan ambil foto bukti**: Foto diambil langsung melalui kamera browser (`ProofCamera`, tanpa unggah berkas bebas). Ketika foto sudah diambil, opsi tanpa foto otomatis dinonaktifkan. Analisis foto memakai model ONNX lokal dan jatuh ke Gemini API bila perlu untuk memeriksa kesesuaian sampah terhadap tong. Foto, barang, dan hasil analisisnya ditahan di halaman sampai kuis selesai; tombol Back dari foto atau kuis akan membuangnya.
3. **Jawab kuis**: Sistem memilih `2` soal acak sesuai kategori tong yang dipindai. Scan baru dikirim setelah soal terakhir dijawab.
4. **Poin instan atau verifikasi admin**: Scan pertama (atau setelah jeda mode instan `5 menit` selesai) dengan foto bukti langsung menambahkan poin ke saldo (`Disetujui otomatis (instan)`). Scan berikutnya di dalam masa `5 menit` tetap diizinkan tanpa penalti, dan poinnya menunggu persetujuan admin di `/admin` (termasuk scan tanpa foto). Pelanggaran otomatis langsung mengurangi saldo dan memblokir scan `15 menit`.
5. **Tukar ke poin JSDP**: Setelah poin terkumpul, mahasiswa menukarnya per paket kelipatan `10 poin` menjadi `5 poin JSDP` di `/dashboard`.

---

## Halaman dan Fitur

| Route | Peran | Ringkasan Fitur |
| :--- | :--- | :--- |
| `/` | Beranda | Penjelasan aturan poin, cek cepat, kamus jenis sampah, dan latihan memilah interaktif |
| `/login` | Autentikasi | Masuk dengan Google atau Email/Password, daftar langsung aktif, dan lupa kata sandi |
| `/scan` | Alur Pemilahan | Pemindai QR (`BarcodeDetector` + `jsQR`), pemilihan barang, kamera bukti dengan analisis ML/Gemini, lalu kuis per kategori |
| `/map` | Peta Kampus | Kartu per lokasi stasiun pilah berisi foto area, keterangan, dan tombol langsung ke halaman scan |
| `/tentang-logo` | Tentang Logo | Filosofi bentuk, elemen, makna warna, dan pedoman identitas logo Eco Waste Corner |
| `/dashboard` | Dasbor Pengguna | Profil mahasiswa (nama & prodi), saldo `poin` & `poin JSDP`, panel penukaran, lencana, riwayat scan, dan riwayat penukaran |
| `/admin` | Konsol Admin | Tinjauan scan + foto bukti, CRUD kamus & soal cek cepat (`wasteItems`), serta kelola pengguna (poin, penalti, nonaktif/hapus) untuk akun Google admin |

---

## Tech Stack

Seluruh bagian aplikasi dibangun di atas arsitektur React Server/Client Components modern dengan Firebase sebagai backend autentikasi dan basis data.

### Framework dan Antarmuka

| Teknologi | Versi | Peran di Proyek |
| :--- | :--- | :--- |
| **Next.js (App Router + Turbopack)** | `16.4.5` | Kerangka aplikasi web dengan `cacheComponents: true` dan optimasi `next/font` |
| **React & React DOM** | `19.3.0` | Pustaka antarmuka komponen interaktif |
| **TypeScript** | `5` | Pengetikan statis strict di seluruh halaman, hooks, store, dan lapisan Firebase |
| **Tailwind CSS** | `4` | Utilitas styling berbasis design token di `app/globals.css` (tanpa `postcss.config`) |
| **Tipografi & Aset Visual** | Kustom | **Big Shoulders** (judul/angka), **Atkinson Hyperlegible Next** (isi), serta ikon (`Icons.tsx`) dan ilustrasi (`BinArt.tsx`, `ItemArt.tsx`) buatan sendiri |

### State, Animasi, dan Utilitas Browser

| Teknologi | Versi | Peran di Proyek |
| :--- | :--- | :--- |
| **Zustand** | `5.0.16` | State management global (`useUserStore`) untuk sesi auth, profil, `poin`, `poinJSDP`, `cooldownUntil`, dan `penaltyUntil` |
| **Framer Motion** | `14.9.1` | Transisi alur langkah dan animasi UI dengan `MotionConfig` yang menghormati `prefers-reduced-motion` |
| **BarcodeDetector + jsQR** | Native + `1.4.0` | Pembacaan kode QR via `BarcodeDetector` (`getUserMedia` + autofokus kontinu), fallback ke `jsQR` dengan crop ROI tengah |
| **ONNX Runtime Web + Gemini API** | `1.31.1` + REST | Inferensi lokal `sampah-v3.onnx` (WASM via jsDelivr), dengan fallback server-side Gemini (`/api/classify-waste`) |
| **Web Crypto & Canvas API** | Bawaan Browser | Kompresi foto bukti JPEG (maksimal sisi `1024 px`) dan hashing SHA-256 di `lib/photo.ts` untuk deteksi duplikat |

### Backend, Basis Data, dan Perkakas CLI

| Teknologi | Versi | Peran di Proyek |
| :--- | :--- | :--- |
| **Firebase Auth** | `13.2.0` | Login Google dan Email/Password, manajemen masa sesi kustom (`session.ts`), serta reset kata sandi dengan `continueUrl` |
| **Cloud Firestore** | `13.2.0` | Penyimpanan profil, riwayat scan, foto bukti terkompresi (`scanPhotos`), penukaran, lokasi, kamus (`wasteItems`), dan bank soal kuis dengan `firestore.rules` |
| **Firebase Admin SDK** | `14.5.0` | Utilitas CLI untuk pengisian data awal (`seed`), reset akun, dan pembersihan riwayat |
| **qrcode** | `1.5.4` | Generator kode QR siap cetak A4 (`.html`, `.svg`, dan `.png`) pada `scripts/generate-qr.mjs` |
| **Playwright** | `1.65.2` | Pengujian E2E Black-Box otomatis (`npm run test:e2e`) beserta tangkapan layar verifikasi |

---

## Aturan Poin dan JSDP

Perhitungan poin didefinisikan terpusat di [`lib/scoring.ts`](./lib/scoring.ts) dan dikawal batasannya di [`firestore.rules`](./firestore.rules).

### Poin Dasar per Kategori Tong

| Kategori Tong | Poin Dasar |
| :--- | :---: |
| **Organik** | `3` |
| **Plastik/Kertas** | `5` |
| **Residu** | `2` |

### Perhitungan Poin per Scan

| Hasil Kuis | Foto Bukti | Perhitungan Poin |
| :--- | :--- | :--- |
| `2` benar | Ada | Poin dasar + `2` |
| `1` benar | Ada | Poin dasar + `1` |
| `0` benar | Ada | Poin dasar (`3` / `5` / `2`) |
| Minimal `1` benar | Tidak ada | `1` |
| Salah semua | Tidak ada | `0` |

### Penalti, Jeda, dan Kurs Penukaran

- **Penalti otomatis (`-3` poin, blokir scan `15 menit`)**: barang tidak cocok dengan kategori tong (`item_mismatch`), foto menurut pengenal milik tong lain (`photo_mismatch`), atau foto duplikat via SHA-256 (`duplicate_photo`). Satu scan hanya kena satu penalti, dan saldo tidak pernah turun di bawah `0`.
- **Mode instan dan verifikasi admin**: scan dengan foto saat jeda `5 menit` tidak aktif langsung masuk saldo; scan berikutnya di dalam masa `5 menit` atau scan tanpa foto tetap diizinkan dan menunggu persetujuan admin.
- **Kurs penukaran**: `10 poin` → `5 poin JSDP` (berlaku kelipatan `10`). Sisa poin di bawah `10` tetap tersimpan di akun pengguna. Penukaran bersifat final melalui transaksi Firestore (`submitExchange`).

> [!IMPORTANT]
> Jika mengubah nilai `EXCHANGE_POIN` atau `EXCHANGE_JSDP` di `lib/scoring.ts`, pastikan angka pada fungsi `isExchangeUpdate` dan aturan koleksi `exchanges` di `firestore.rules` ikut diperbarui, lalu deploy ulang aturan Firestore.

---

## Menjalankan Secara Lokal

### Prasyarat

- **Node.js** dan **npm**
- Proyek **Firebase** dengan **Authentication** dan **Cloud Firestore** aktif

### Langkah Instalasi

```bash
npm install
cp .env.example .env.local   # isi NEXT_PUBLIC_FIREBASE_* dan opsional GEMINI_API_KEY
npm run dev
```

Setelah server berjalan, buka `http://localhost:3000`.

### Daftar Perintah npm

| Perintah | Kegunaan |
| :--- | :--- |
| `npm run dev` | Menjalankan server pengembangan Next.js |
| `npm run build` | Membuat build produksi (memvalidasi TypeScript dan prerender Cache Components) |
| `npm run lint` | Menjalankan ESLint di seluruh proyek |
| `npm run test:e2e` | Menjalankan pengujian Black-Box otomatis dengan Playwright (butuh `npm run build` sebelumnya) |
| `npm run qr -- --base <URL>` | Membuat enam kode QR siap cetak di folder `qr-print/` |
| `npm run seed` | Mengisi koleksi `locations` dan `quizQuestions` ke Firestore |
| `npm run reset:accounts` | Mengembalikan saldo akun ke `0` (mode dry-run; tambah `-- --apply` untuk eksekusi dan `--history` untuk hapus riwayat) |
| `npm run clear:history` | Menghapus seluruh `scans` dan `scanPhotos` serta mereset `totalScan` ke `0` tanpa mengubah poin (tambah `-- --apply` untuk eksekusi) |

---

## Setup Firebase

1. **Authentication**
   Aktifkan provider **Google** dan **Email/Password** (login tautan email tidak digunakan). Daftarkan `localhost` dan domain produksi (misalnya `eco-waste-corner.vercel.app`) di **Authentication > Settings > Authorized domains**.

2. **Firestore Security Rules**
   Buat database Firestore, lalu deploy aturan keamanan menggunakan Firebase CLI (proyek sudah ditautkan lewat `.firebaserc`):
   ```bash
   npx firebase-tools login
   npx firebase-tools deploy --only firestore:rules
   ```

3. **Tanpa Firebase Storage**
   Foto bukti disimpan langsung sebagai data URL JPEG terkompresi di koleksi `scanPhotos` agar proyek tetap berjalan pada paket gratis tanpa Storage.

4. **Isi Data Awal (`locations` dan `quizQuestions`)**
   Buat Service Account key di **Firebase Console > Project settings > Service accounts > Generate new private key**, simpan di luar repositori, lalu jalankan di PowerShell:
   ```powershell
   $env:GOOGLE_APPLICATION_CREDENTIALS="C:\path\key.json"; npm run seed
   ```
   - `npm run seed` menimpa dokumen lokasi dengan `lib/data/seed.json`, sementara soal kuis dari `lib/data/quiz-bank.json` hanya ditambahkan jika dokumen belum ada (tambah `-- --overwrite-quiz` untuk menimpa soal).
   - Tanpa service account key, data dapat diisi melalui Firebase CLI MCP (`npx firebase-tools mcp --only firestore`). Sebelum `locations` terisi, peta menampilkan data contoh dengan label peringatan.

---

## Dokumentasi Teknis Lanjutan

<details>
<summary><strong>Bank Soal Kuis, Skema Firestore, dan Konsol Admin</strong></summary>

<br />

### Bank Soal Kuis (`quizQuestions`)

Soal dibaca dari koleksi `quizQuestions` (di-cache `15 menit` per tab). Rules mengizinkan akses baca publik dan menolak penulisan dari klien, sehingga pengelolaan soal dilakukan lewat Firestore Console atau Admin SDK.

Struktur tiap dokumen soal:
- `category`: `organik`, `plastik_kertas`, atau `residu`
- `question`: teks pertanyaan
- `options`: array berisi minimal `2` pilihan jawaban
- `answerIndex`: indeks jawaban benar (dimulai dari `0`)
- `explanation`: penjelasan yang tampil setelah pengguna menjawab

Apabila koleksi kosong, kurang dari `2` soal valid per kategori, atau gagal dimuat, aplikasi otomatis memakai data bawaan dari `lib/data/quiz-bank.json` disertai pemberitahuan.

### Skema Koleksi Firestore

| Koleksi | Field Utama |
| :--- | :--- |
| `users/{uid}` | `uid`, `email`, `nama`, `prodi`, `poin`, `poinJSDP`, `totalScan`, `cooldownUntil`, `penaltyUntil`, `penaltyNote`, `penaltyUpdatedAt`, `penaltyUpdatedBy`, `disabled`, `disabledReason`, `disabledAt`, `createdAt` |
| `exchanges/{exchangeId}` | `exchangeId`, `userId`, `poinSpent`, `jsdpGained`, `timestamp` |
| `scans/{scanId}` | `scanId`, `userId`, `categoryBin`, `location`, `locationName`, `photoUrl`, `photoHash`, `itemType`, `quizAnswered`, `quizCorrect`, `quizTotal`, `pointsEarned`, `status` (`verified`, `unverified`, `penalized`), `penaltyReason`, `timestamp`, `mlSuggestion`, `quizAnswers`, `review` |
| `locations/{locationId}` | `locationId`, `name`, `coordinates` (`x`, `y` dalam persen), `routeSteps`, `imageUrl` (`public/lokasi/`), `description` |
| `quizQuestions/{questionId}` | `category`, `question`, `options`, `answerIndex`, `explanation` |
| `wasteItems/{itemId}` | `id`, `label`, `category`, `question`, `choices`, `correctIndex`, `reason`, `deleted`, `updatedAt`, `updatedBy` |
| `scanPhotos/{scanId}` | `scanId`, `userId`, `mime`, `dataUrl`, `timestamp` |

### Halaman Admin (`/admin`)

Admin mengakses `/admin` langsung melalui URL (atau tombol khusus di `/dashboard` saat masuk sebagai admin). Konsol terdiri dari tiga tab kerja:
1. **Tinjau scan**: Memeriksa foto bukti, profil mahasiswa, kesesuaian barang dengan tong, jawaban kuis per soal, penanda foto ganda, serta menyetujui/menolak/menghapus scan (`review.status`: `approved` atau `rejected`, `note` wajib saat menolak maksimal `500` karakter).
2. **Kamus & soal**: Menambah, mengubah, menghapus, atau memulihkan item kamus sampah beserta soal cek cepat (`wasteItems`) yang langsung tersinkron ke beranda.
3. **Pengguna**: Menyesuaikan saldo poin, menerapkan/membebaskan jeda blokir penalti (`penaltyUntil`) beserta catatan, serta menonaktifkan atau menghapus akun mahasiswa.

- **Keamanan Firestore Rules**: `isAdmin()` di `firestore.rules` mewajibkan login Google terverifikasi dengan email admin (`lintararyadwi@gmail.com` atau `nadiawancen124@gmail.com`). Penjaga di sisi React hanya mengatur tampilan.
- **Mengubah akun admin**: Ubah daftar email di `ADMIN_EMAILS` pada `lib/admin.ts` dan fungsi `isAdminEmail()` di `firestore.rules`, lalu jalankan `firebase deploy --only firestore:rules`.

</details>

<details>
<summary><strong>Cetak Kode QR Tong, Foto Bukti, dan Pengenal ML / Gemini</strong></summary>

<br />

### Kode QR Tong

Setiap kode QR berisi tautan langsung ke halaman scan, misalnya:
`https://eco-waste-corner.vercel.app/scan?lokasi=spot-a&tong=organik`

Pembacaan memakai logika tunggal di `lib/qr.ts`:
- **Kamera bawaan ponsel**: Membuka tautan scan dengan lokasi dan tong terisi (jika belum login, query string dibawa ke `?next=` agar tidak hilang setelah login).
- **Pemindai di `/scan`**: Menyalakan kamera otomatis lewat `useCameraStream` saat langkah pindai terbuka dan tab aktif, lalu berhenti otomatis setelah QR terbaca atau pengguna berpindah halaman.

Langkah mencetak QR:
1. Deploy aplikasi terlebih dahulu agar URL produksi aktif.
2. Jalankan `npm run qr -- --base https://eco-waste-corner.vercel.app`.
3. Buka berkas `.html` tiap tong di `qr-print/` (misalnya `spot-a_organik.html`) lalu cetak di A4 potret, skala `100%`. Satu berkas satu kartu (nama tong di atas, QR di tengah, kode ketik di bawah). Berkas `.svg` dan `.png` ikut dihasilkan untuk percetakan.
4. Tempel di masing-masing tong lalu uji pindai satu per satu.

### Foto Bukti (`scanPhotos`)

Pengambilan foto bukti memakai kamera terintegrasi di browser (`ProofCamera` dengan `getUserMedia`) tanpa pemilih berkas bebas. Karena batas dokumen Firestore adalah `1 MiB`, `lib/photo.ts` mengecilkan foto di browser (sisi terpanjang maks. `1024 px`, format JPEG, data URL di bawah `300.000` karakter agar aman di bawah batas `400.000` pada `firestore.rules`).

Dokumen `scans` hanya menyimpan `photoHash` dan referensi path `scanPhotos/{scanId}`. Gambar penuh baru dimuat saat pengguna menekan **Lihat foto** di riwayat dashboard atau saat admin meninjau scan.

### Pengenal Jenis Sampah dari Foto (ML & Fallback Gemini)

Setelah foto bukti diambil, aplikasi menebak jenis barang dan tongnya langsung di browser memakai model `sampah-v3.onnx` (EfficientNet-B0 lewat `onnxruntime-web`), dan otomatis jatuh ke **Gemini API** (`/api/classify-waste`) bila model lokal gagal dimuat, hasilnya di zona ragu, atau tidak cocok yakin terhadap tong yang dipindai.

- **Saran otomatis (`SUGGEST_THRESHOLD` = `60%`)**: Pilihan jenis sampah diisi otomatis hanya jika masih kosong, kelasnya punya padanan barang (`botol-plastik`, `plastik-bersih`, `paper`, `cardboard`), keyakinan minimal `60%`, dan barangnya milik tong yang dipindai. Pilihan pengguna tidak pernah ditimpa.
- **Salah buang (`MISMATCH_THRESHOLD` = `70%`)**: Jika foto terdeteksi milik tong lain dengan keyakinan minimal `70%`, muncul peringatan beserta akibatnya. Mahasiswa boleh foto ulang, atau tetap lanjut ke kuis dan kena penalti `-3` plus blokir `15 menit` (`penaltyReason: photo_mismatch`). Opsi tanpa foto dinonaktifkan untuk scan tersebut, dan `mlSuggestion.blockedTries` mencatat berapa foto yang tidak sesuai. Di antara `60%` dan `70%` hanya muncul pengingat.
- **Fallback Gemini API (`/api/classify-waste`)**: Berjalan di server memakai `GEMINI_API_KEY` (default `gemini-2.5-flash`), menerima token login Firebase + foto JPEG kecil + `scannedBin`, lalu memeriksa kesesuaian foto dengan kategori tong QR.
- **Batas aman**: Kelas tanpa kategori tong (kaca, logam, baterai, pakaian, sepatu), keyakinan rendah, maupun model dan API yang gagal dimuat tidak pernah kena penalti foto (batas tunggu inferensi `20 detik`). Tebakan dicatat di `scans.mlSuggestion` untuk evaluasi akurasi. Penalti keliru dapat dipulihkan admin dari tab Pengguna.

</details>

<details>
<summary><strong>Autentikasi, Masa Sesi, SMTP Reset Kata Sandi, dan Pemecahan Masalah</strong></summary>

<br />

### Login, Masa Sesi, dan Reset Kata Sandi

- **Metode masuk**: Akun Google atau Email dan kata sandi (minimal `8` karakter). Pendaftar baru dengan email langsung masuk tanpa verifikasi email terlebih dahulu. Email apa pun diperbolehkan tanpa pembatasan domain kampus.
- **Masa berlaku sesi** (`lib/firebase/session.ts`): Sesi tidak kedaluwarsa selama pengguna aktif di dalam situs, dan berakhir setelah **10 menit** apabila pengguna meninggalkan situs (pindah tab atau menutup browser).
- **Lupa kata sandi**: `sendPasswordResetEmail` menyertakan `actionCodeSettings` (`url: ${window.location.origin}/login`, `handleCodeInApp: false`) sehingga pengguna menyelesaikan reset di halaman default Firebase lalu diarahkan kembali ke `/login`.

### SMTP Sendiri (Opsional)

Secara default email reset dikirim dari `noreply@<authDomain>` yang terkadang masuk Spam/Junk. Jika ingin memakai pengirim sendiri:
1. Siapkan akun Gmail khusus proyek, aktifkan verifikasi 2 langkah, dan buat **App password** 16 karakter.
2. Buka **Firebase Console > Authentication > Templates > SMTP Settings** lalu atur host `smtp.gmail.com` (port `587` `STARTTLS` atau `465` `SSL`).
3. Sesuaikan bahasa template ke Indonesian dan nama pengirim ke **Eco Waste Corner UPJ**.

### Pemecahan Masalah Umum

| Gejala | Penyebab dan Solusi |
| :--- | :--- |
| "Metode login ini belum diaktifkan" | Aktifkan provider **Google** dan **Email/Password** di **Authentication > Sign-in method**. |
| "Domain situs ini belum didaftarkan" | Tambahkan `localhost` dan domain produksi di **Authentication > Settings > Authorized domains**. |
| "Login belum aktif" di `/login` | Variabel `NEXT_PUBLIC_FIREBASE_*` di `.env.local` belum lengkap. Isi lalu restart `npm run dev`. |
| "Akses ditolak oleh aturan keamanan" | Rules belum di-deploy (`firebase deploy --only firestore:rules`) atau sesi login sudah kedaluwarsa. |
| Email reset kata sandi tidak masuk | Periksa folder Spam/Junk. Bila masih tertahan, konfigurasikan SMTP kustom di Firebase Console. |
| Kamera pemindai QR tidak menyala | Pastikan izin kamera browser aktif dan situs diakses melalui `https://` atau `localhost`. |
| Foto bukti gagal diproses | Format harus JPG, PNG, atau WebP maks. `10 MB`. Jika foto terlalu kompleks untuk dikecilkan, ambil ulang dengan latar lebih sederhana. |
| QR terbaca bukan kode tong / lokasi tak dikenal | Pastikan `npm run seed` sudah dijalankan dan kode QR dicetak dari `npm run qr` dengan `locationId` yang cocok. |

</details>

---

## Struktur Proyek

```text
eco-waste-corner/
├── app/                # Halaman App Router & API route (/api/classify-waste)
├── components/         # Komponen UI per domain (landing, scan, dashboard, admin, map, art, ui)
├── hooks/              # Custom hooks (auth, kamera, cooldown, riwayat, admin, katalog)
├── store/              # Zustand store (useUserStore)
├── lib/                # Aturan poin, QR parser, kompresi foto, ML + Gemini, Firebase, data statis
├── scripts/            # CLI utilitas (seed, generate-qr, reset-accounts, clear-history)
├── tests/              # Pengujian E2E Black-Box Playwright
├── docs/               # Dokumentasi, screenshot aplikasi (screenshots/app/), dan hasil Black-Box Testing
├── public/             # Logo resmi, foto lokasi tong, dan model ML ONNX (sampah-v3.onnx)
├── DESIGN.md           # Panduan visual, kontras warna, tipografi, dan sistem desain
└── firestore.rules     # Aturan keamanan Cloud Firestore
```

| Direktori / Berkas | Deskripsi Detail |
| :--- | :--- |
| `app/` | `/`, `/login`, `/auth/action`, `/dashboard`, `/scan`, `/map`, `/tentang-logo`, `/admin`, `/api/classify-waste`, `error.tsx`, `not-found.tsx`, dan `globals.css` |
| `components/` | Modul komponen: `landing`, `auth`, `dashboard`, `scan`, `map`, `admin`, `layout`, `art`, `ui`, dan `providers` |
| `store/` | `useUserStore` untuk state autentikasi, profil, saldo poin, poin JSDP, `cooldownUntil`, dan `penaltyUntil` |
| `hooks/` | `useCooldown`, `usePenaltyCooldown`, `useRequireAuth`, `useRemoteList`, `useScanHistory`, `useExchangeHistory`, `useSignOut`, `useCameraStream`, `useAdminScans`, `useAdminUsersDirectory`, dan `useWasteCatalog` |
| `lib/` | `scoring.ts`, `photo.ts`, `qr.ts`, `ml/classify.ts`, `admin.ts`, `data/` (`seed.json`, `quiz-bank.json`, `items.ts`, `catalog.ts`), serta modul `firebase/` |
| `docs/` | Tangkapan layar aplikasi (`screenshots/app/`), laporan dan bukti Black-Box Testing (`black-box-testing.md`, `screenshots/black-box/`) |
| `tests/` | Skrip pengujian Playwright (`tests/black-box/*.spec.ts`) |
| `scripts/` | `seed-firestore.mjs`, `generate-qr.mjs`, `reset-accounts.mjs`, dan `clear-history.mjs` |
| `public/` | `brand-logo.png`, `logo/`, foto lokasi tong (`lokasi/`), dan model ML (`models/sampah-v3.onnx`, `sampah-v3.labels.json`) |
| [`DESIGN.md`](./DESIGN.md) | Arah visual, aturan kontras warna, tipografi, dan dial desain proyek |
| [`firestore.rules`](./firestore.rules) | Aturan keamanan Firestore untuk kontrol akses pengguna, admin, transaksi poin, dan penukaran |

---

## Batasan dan Pengembangan

### Batasan Versi Saat Ini

- **Perhitungan poin awal berjalan di klien**: Scan pertama (saat cooldown `5 menit` kosong) dengan foto bukti langsung menambahkan poin ke saldo (`firestore.rules` membatasi maks. `+7` per scan dengan verifikasi `get`/`getAfter` dan mengunci kurs penukaran); scan saat jeda aktif atau tanpa foto menunggu persetujuan admin.
- **Verifikasi identitas mahasiswa belum otomatis**: Siapa pun dengan email apa pun dapat mendaftar, sementara nama dan prodi diisi mandiri di dashboard.
- **Potensi pemindaian QR jarak jauh**: Tautan QR bersifat statis sehingga dapat difoto atau diketik manual; penahan saat ini mengandalkan foto kamera bukti, jeda mode instan `5 menit`, blokir penalti `15 menit`, dan tinjauan admin.
- **Foto dan keterangan lokasi diisi manual**: Foto area ada di `public/lokasi/` dan keterangannya di `seed.json`. Setelah mengubahnya, jalankan `npm run seed` supaya dokumen `locations` di Firestore ikut diperbarui. Koordinat dan langkah rute masih tersimpan tetapi belum dipakai di halaman peta.

### Saran Pengembangan Selanjutnya

1. **Validasi Poin dan Penukaran via Cloud Functions**
   Memindahkan logika `submitScan` dan `submitExchange` dari transaksi klien ke Cloud Functions (jika beralih ke paket Blaze) untuk menghilangkan ketergantungan pada perhitungan sisi klien.
2. **Verifikasi Identitas Mahasiswa (NIM / SSO UPJ)**
   Menambahkan validasi NIM atau integrasi email kampus saat pendaftaran maupun pengajuan penukaran agar pencatatan poin JSDP mudah dicocokkan dengan data akademik kemahasiswaan.
3. **Pengamanan QR Lokasi (Geofencing atau Token Berkala)**
   Menambahkan pengecekan koordinat lokasi browser opsional atau rotasi parameter token QR berkala agar pemindaian benar-benar dilakukan di depan tong fisik.
4. **Penyimpanan Foto Bukti Jangka Panjang**
   Jika kapasitas bukti foto terus bertambah, memindahkan media dari koleksi `scanPhotos` Firestore ke object storage (seperti Firebase Storage atau Cloudflare R2) agar kueri basis data tetap ringan.
5. **Ekspor Laporan JSDP untuk Admin**
   Menambahkan fitur unduh rekap CSV/XLSX di `/admin` berisi daftar mahasiswa, jumlah scan disetujui, dan total `poinJSDP` yang telah ditukar untuk mempermudah pelaporan berkala.
6. **Pengujian Unit & Integrasi Terautentikasi**
   Melengkapi pengujian E2E Black-Box Playwright yang sudah ada dengan unit test (misalnya Vitest) untuk `lib/scoring.ts`, `lib/qr.ts`, dan `lib/validation/email.ts`, serta uji integrasi Firebase Emulator.
