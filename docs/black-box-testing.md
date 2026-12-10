# Dokumen Black-Box Testing: Eco Waste Corner UPJ

Dokumen ini berisi daftar kasus uji **Black-Box Testing** berbasis *Equivalence Partitioning* dan *Boundary Value Analysis* untuk aplikasi **Eco Waste Corner UPJ**. Pengujian dibagi menjadi dua kelompok:

1. **Pengujian Otomatis Browser & API (`BB-01` s.d. `BB-13`, `BB-35`, dan `BB-36`)**: dijalankan dengan Playwright (`npm run test:e2e`) pada build produksi (`next build` + `next start`).
2. **Pengujian Manual Terautentikasi & Perangkat Fisik (`BB-14` s.d. `BB-34` dan `BB-37`)**: skenario yang membutuhkan akun Firebase Auth aktif, izin kamera fisik/QR cetak, atau kunci `GEMINI_API_KEY` server.

---

## Ringkasan Eksekusi Otomatis

- Perintah: `npm run test:e2e`
- Lingkungan: Chromium Desktop (`Playwright`), server produksi lokal (`127.0.0.1:3100`)
- Hasil terakhir: **15 dari 15 skenario LULUS (`15 passed` dalam `23.6s`)**
- Folder screenshot hasil uji: `docs/screenshots/black-box/` (`BB-01` s.d. `BB-11`; `BB-12` dan `BB-13` adalah uji HTTP API tanpa halaman UI, `BB-35` dan `BB-36` tidak punya tangkapan layar tetap)
- Berkas skrip uji:
  - `tests/black-box/landing-and-edu.spec.ts` (`BB-01` s.d. `BB-04`)
  - `tests/black-box/navigation-and-pages.spec.ts` (`BB-05` s.d. `BB-08`)
  - `tests/black-box/login-validation.spec.ts` (`BB-09` s.d. `BB-11`)
  - `tests/black-box/api-classify-waste.spec.ts` (`BB-12` s.d. `BB-13`)
  - `tests/black-box/motion-and-nav.spec.ts` (`BB-35` s.d. `BB-36`, gerak dinyalakan, tidak dikurangi)

---

## 1. Kasus Uji Otomatis (`BB-01` s.d. `BB-13`, `BB-35`, `BB-36`)

| ID | Modul / Halaman | Skenario & Input Uji | Hasil yang Diharapkan | Hasil Aktual | Bukti Screenshot | Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `BB-01` | Beranda (`/`) | Buka `/` lalu periksa Hero, 3 kategori tong, tabel aturan poin, dan kurs JSDP | Tampil 3 tong (`Organik`, `Plastik / Kertas`, `Residu`), tabel (`Poin dasar + 2`, `Poin dasar + 1`, `Minimal 1 benar`), dan kurs `10 poin jadi 5 poin JSDP` | Sesuai seluruh elemen terlihat | [BB-01](screenshots/black-box/BB-01-aturan-poin.png) | **LULUS** |
| `BB-02` | Cek Cepat (`/#edukasi`) | Pilih jawaban pada `Soal 1 dari 3`, lalu klik `Acak ulang` | Muncul panel penjelasan, kartu tong tujuan (`Masuk ke tong`), tombol `Soal berikutnya`, dan acak ulang mereset ke `Soal 1 dari 3` | Sesuai umpan balik & reset tampil | [BB-02](screenshots/black-box/BB-02-cek-cepat.png) | **LULUS** |
| `BB-03` | Kamus Sampah (`/#edukasi`) | Ketik `"Botol plastik"`, ketik `"barang-tidak-ada-xyz"`, hapus lalu pilih filter `Organik` | Filter menampilkan `Botol plastik kosong`, kata kunci tak cocok memunculkan empty state, filter `Organik` menampilkan `10` item | Sesuai semua kondisi penyaringan | [BB-03](screenshots/black-box/BB-03-kamus-sampah.png) | **LULUS** |
| `BB-04` | Latihan Memilah (`/#edukasi`) | Jawab 10 barang beruntun lalu klik `Main lagi dengan barang baru` | Setiap langkah mengunci tombol dan menampilkan hasil; setelah 10 barang tampil `Latihan selesai`, lalu reset ke `Barang 1 dari 10` | Sesuai 1 ronde penuh & ulang | [BB-04](screenshots/black-box/BB-04-latihan-memilah.png) | **LULUS** |
| `BB-05` | Navigasi & 404 | Klik tautan `Peta` di navbar, buka `/tentang-logo`, lalu buka rute acak | Pindah ke `/map` (`Peta Eco Waste Corner`), `/tentang-logo` tampil, rute tak dikenal tampilkan halaman `404` | Sesuai seluruh rute tampil benar | [BB-05](screenshots/black-box/BB-05-navigasi-404.png) | **LULUS** |
| `BB-06` | Peta Kampus (`/map`) | Buka `/map` lalu periksa kartu `Spot A` dan `Spot B`, tautan `Scan di lokasi ini`, dan berkas `/lokasi/*.jpg` | Dua kartu, masing-masing berjudul `Spot ...`, berisi foto area yang termuat (atau kotak `Foto area belum diunggah pengelola.` bila dokumen `locations` belum berisi `imageUrl`), dan tautan `Scan di lokasi ini` ke `/scan`; tidak ada dialog; kedua foto bawaan disajikan `200` `image/jpeg` | Sesuai dua kartu dan foto bawaan tersaji. Tangkapan layar diambil sebelum `npm run seed` memperbarui Firestore, jadi memperlihatkan kotak pengganti | [BB-06](screenshots/black-box/BB-06-peta-kartu-foto.png) | **LULUS** |
| `BB-07` | Proteksi Rute (`/dashboard`, `/scan`, `/admin`) | Akses `/dashboard`, `/scan?lokasi=spot-a&tong=organik`, dan `/admin` tanpa login | Semua diarahkan ke `/login?next=...` dan query QR `lokasi` + `tong` tetap terbawa | Sesuai redirect & `?next=` utuh | [BB-07](screenshots/black-box/BB-07-proteksi-rute.png) | **LULUS** |
| `BB-08` | Responsif Ponsel (`375x812`) | Buka `/` pada viewport `375x812` | `BottomNav` tampil dengan 4 menu (`Beranda`, `Peta`, `Scan`, `Masuk`) dan tidak ada horizontal overflow (`scrollWidth <= clientWidth`) | Sesuai tanpa overflow | [BB-08](screenshots/black-box/BB-08-mobile-bottomnav.png) | **LULUS** |
| `BB-09` | Validasi Masuk (`/login`) | Submit form kosong, lalu isi email invalid `"bukan-email"` | Pesan error `Masukkan alamat email yang valid...` dan `Masukkan kata sandimu.` tampil | Sesuai validasi form muncul | [BB-09](screenshots/black-box/BB-09-validasi-masuk.png) | **LULUS** |
| `BB-10` | Validasi Daftar (`/login`) | Pilih `Daftar`, centang `Tampilkan kata sandi`, isi sandi `12345` (< 8 karakter) | Tipe input berubah dari `password` ke `text`, submit menampilkan error `Kata sandi minimal 8 karakter.` | Sesuai validasi & toggle | [BB-10](screenshots/black-box/BB-10-validasi-daftar.png) | **LULUS** |
| `BB-11` | Lupa Kata Sandi (`/login`) | Klik `Lupa kata sandi?`, submit kosong, lalu klik `Kembali` | Form reset muncul, validasi email bekerja, tombol `Kembali` mengembalikan form login | Sesuai alur reset & kembali | [BB-11](screenshots/black-box/BB-11-lupa-sandi.png) | **LULUS** |
| `BB-12` | API Klasifikasi (`/api/classify-waste`) | Kirim `GET /api/classify-waste` | Menolak metode selain `POST` dengan status HTTP `405` | Status `405` diterima | Uji API (tanpa UI) | **LULUS** |
| `BB-13` | API Klasifikasi (`/api/classify-waste`) | Kirim `POST` tanpa header `Authorization` | Menolak akses tidak terautentikasi (`401`) atau API belum dikonfigurasi (`503`), tidak pernah `500` | Status `401` atau `503` diterima | Uji API (tanpa UI) | **LULUS** |
| `BB-35` | Beranda (`/#edukasi`) | Dengan gerak menyala: buka `/tentang-logo` lalu klik `Edukasi` di navbar. Lalu buka `/`, klik `Peta`, kemudian klik `Edukasi` (halaman beranda yang tersembunyi dimunculkan lagi) | Judul, tiga kolom tong (`opacity` `1`), dan angka poin dasar `3`, `5`, `2` selesai tampil dan sama dengan angka di Hero; angka tidak tersangkut di `0` atau berhenti di tengah hitungan | Sesuai angka akhir `3`, `5`, `2` dan semua kolom tampil penuh | Uji otomatis (tanpa screenshot tetap) | **LULUS** |
| `BB-36` | Navbar (`SectionLink`) | Data halaman (RSC) ditahan 3 detik, lalu klik `Peta` di navbar | Selama alamat masih `/`, tautan `Peta` sudah berubah warna dan penanda `data-pending` menyala; setelah pindah ke `/map` penanda hilang | Sesuai penanda menyala saat menunggu dan hilang setelah pindah | Uji otomatis (tanpa screenshot tetap) | **LULUS** |

---

## 2. Galeri Bukti Screenshot (`BB-01` s.d. `BB-11`)

### `BB-01`: Bagian Cara Kerja & Aturan Poin (`/`)
![BB-01 Aturan Poin](screenshots/black-box/BB-01-aturan-poin.png)

### `BB-02`: Cek Cepat Kondisi Sampah (`/#edukasi`)
![BB-02 Cek Cepat](screenshots/black-box/BB-02-cek-cepat.png)

### `BB-03`: Kamus Sampah & Penyaringan Tong (`/#edukasi`)
![BB-03 Kamus Sampah](screenshots/black-box/BB-03-kamus-sampah.png)

### `BB-04`: Latihan Memilah 10 Barang (`/#edukasi`)
![BB-04 Latihan Memilah](screenshots/black-box/BB-04-latihan-memilah.png)

### `BB-05`: Halaman Tidak Ditemukan / 404
![BB-05 Navigasi 404](screenshots/black-box/BB-05-navigasi-404.png)

### `BB-06`: Kartu Foto Lokasi Peta Kampus (`/map`)
![BB-06 Peta Kartu Foto](screenshots/black-box/BB-06-peta-kartu-foto.png)

### `BB-07`: Pengalihan Proteksi Rute ke `/login`
![BB-07 Proteksi Rute](screenshots/black-box/BB-07-proteksi-rute.png)

### `BB-08`: Tata Letak Ponsel `375x812` & `BottomNav`
![BB-08 Mobile BottomNav](screenshots/black-box/BB-08-mobile-bottomnav.png)

### `BB-09`: Validasi Form Masuk (`/login`)
![BB-09 Validasi Masuk](screenshots/black-box/BB-09-validasi-masuk.png)

### `BB-10`: Validasi Panjang Kata Sandi Daftar (`/login`)
![BB-10 Validasi Daftar](screenshots/black-box/BB-10-validasi-daftar.png)

### `BB-11`: Validasi Form Lupa Kata Sandi (`/login`)
![BB-11 Lupa Sandi](screenshots/black-box/BB-11-lupa-sandi.png)

---

## 3. Kasus Uji Manual End-to-End (`BB-14` s.d. `BB-34` dan `BB-37`)

Gunakan tabel ini untuk verifikasi manual di browser dengan Firebase Auth, kamera ponsel/webcam, dan konsol admin.

### A. Autentikasi, Sesi, dan Profil

| ID | Fitur / Rute | Kondisi Awal & Input | Hasil yang Diharapkan | Status Uji Manual |
| :--- | :--- | :--- | :--- | :--- |
| `BB-14` | Daftar & Masuk Email (`/login`) | Daftar akun baru memakai email valid + kata sandi `>= 8` karakter | Akun langsung aktif masuk dan diarahkan ke `?next=` atau `/dashboard` | `[ ]` |
| `BB-15` | Masuk Google (`/login`) | Klik `Masuk dengan Google` memakai akun Google | Popup login berhasil, dokumen profil dibuat di koleksi `users/{uid}` | `[ ]` |
| `BB-16` | Masa Sesi 10 Menit | Login lalu tinggalkan situs/tab > 10 menit, lalu kembali | Sesi berakhir otomatis, user keluar dan melihat notice masa sesi habis | `[ ]` |
| `BB-17` | Ubah Profil (`/dashboard`) | Isi `Nama` atau `Program studi` kosong lalu simpan; ulangi dengan teks valid | Input kosong ditolak (`Nama dan program studi wajib diisi.`); input valid tersimpan | `[ ]` |

### B. Alur Scan QR, Foto Bukti, Kuis, dan Poin Instan vs Verifikasi Admin

| ID | Fitur / Rute | Kondisi Awal & Input | Hasil yang Diharapkan | Status Uji Manual |
| :--- | :--- | :--- | :--- | :--- |
| `BB-18` | Pindai QR Tong (`/scan`) | Arahkan kamera ke QR `/scan?lokasi=spot-a&tong=organik`, lalu arahkan ke QR bukan milik aplikasi | QR sah mengunci lokasi + tong `Organik` dengan animasi fokus; QR asing memunculkan notice peringatan | `[ ]` |
| `BB-19` | Scan Pertama / Cooldown Kosong (Foto + Kuis 2 Benar) | Cooldown kosong, scan QR `Plastik / Kertas`, foto botol plastik bersih, pilih `Botol plastik kosong`, lanjut ke kuis, jawab 2/2 benar, kirim | Poin langsung masuk saldo `+7` (`5 + 2`), `totalScan + 1`, cooldown mode instan `5 menit` aktif, scan tercatat `Disetujui otomatis (instan)` | `[ ]` |
| `BB-20` | Scan Berfoto dengan Kuis 1 Benar & 0 Benar | Cooldown kosong, scan tong `Organik` (`3`), uji dengan `1/2` benar dan `0/2` benar | `1/2` benar mendapat `+4` poin (`3 + 1`), `0/2` benar mendapat `+3` poin (`3 + 0`), keduanya berstatus `verified` | `[ ]` |
| `BB-21` | Scan ke-2 saat Cooldown 5 Menit Aktif | Scan lagi sebelum timer 5 menit habis, dengan foto valid dan barang sesuai | Scan tidak diblokir dan tidak kena penalti; timer 5 menit tidak di-reset; poin masuk antrean `Menunggu verifikasi admin` | `[ ]` |
| `BB-22` | Penguncian Checkbox Tanpa Foto | Pada langkah foto bukti, ambil foto lewat kamera lalu coba klik checkbox `Saya tidak bisa mengambil foto` | Setelah foto diambil, checkbox dinonaktifkan (`disabled`) dan muncul keterangan bahwa foto sudah diambil | `[ ]` |
| `BB-23` | Opsi Tanpa Foto (Minimal 1 Kuis Benar vs 0 Benar) | Jangan ambil foto, centang `Saya tidak bisa mengambil foto`; uji dengan `1/2` benar dan `0/2` benar | `1/2` benar menghasilkan `+1` poin menunggu verifikasi admin; `0/2` benar menghasilkan `0` poin | `[ ]` |
| `BB-24` | Penalti Otomatis Salah Tong & Foto Ganda | Kirim barang kategori lain (misal sampah residu di QR organik) atau foto yang identik dengan scan sebelumnya | Saldo berkurang maks `-3` (batas minimum `0`), scan berstatus `Penalti`, muncul blokir scan `15 menit` (`penaltyUntil`) | `[ ]` |
| `BB-25` | Analisis Foto ML Lokal & Fallback Gemini | Scan QR `Organik`, foto gelas plastik/sampah non-organik yang membuat ONNX lokal ragu atau memicu Gemini | `GuessNotice` menampilkan nama objek terdeteksi; jika masuk kategori tong lain dengan keyakinan `>= 70%`, muncul peringatan penalti dan tombol berubah jadi `Tetap lanjut ke kuis`. Bila tetap dikirim: scan berstatus `Penalti` (`-3`, blokir `15 menit`). Bila foto ulang dengan sampah yang sesuai: tanpa penalti | `[ ]` |
| `BB-34` | Urutan Langkah Scan (`/scan`) | Pindai QR sah lalu lanjutkan sampai selesai: klik `Lanjut ke foto bukti`, ambil foto dan pilih barang, klik `Lanjut ke kuis`, jawab 2 soal, klik `Kirim dan klaim poin`. Ulangi dengan tombol `Kembali ke pindai QR` dari langkah foto dan dari langkah kuis | Penanda langkah berurutan `Pindai QR`, `Foto bukti`, `Kuis kilat`, `Hasil`; scan baru tercatat hanya setelah soal terakhir dijawab; kembali ke pindai QR membuang foto, pilihan barang, dan jawaban kuis | `[ ]` |
| `BB-37` | Kode Ketik Cadangan (`/scan`) | Di perangkat tanpa kamera, atau dengan izin kamera ditolak, buka `/scan` lalu ketik kode yang tercetak di bawah QR (misalnya `SPOT-A-ORGANIK`). Uji juga huruf kecil, kode ngawur (`kode-ngawur`), lokasi tak dikenal (`SPOT-Z-ORGANIK`), kolom kosong, dan tautan QR yang ditempel. Ulangi dengan kamera yang berfungsi | Form `Ketik kode tong` hanya muncul saat kamera bermasalah (tidak saat kamera menyala); kode sah mengunci lokasi + tong seperti hasil pindai QR lalu lanjut lewat `Lanjut ke foto bukti`; kolom kosong, kode ngawur, dan lokasi tak dikenal menampilkan pesan galat tanpa mengunci apa pun | `[ ]` |

### C. Penukaran Poin JSDP & Riwayat

| ID | Fitur / Rute | Kondisi Awal & Input | Hasil yang Diharapkan | Status Uji Manual |
| :--- | :--- | :--- | :--- | :--- |
| `BB-26` | Batas Bawah Penukaran (`/dashboard`) | Saldo `9` poin (`< 10`) | Tombol tukar berstatus disabled (`Poin belum cukup`) dan menampilkan kurang `1` lagi | `[ ]` |
| `BB-27` | Penukaran 1 Paket JSDP (`/dashboard`) | Saldo `>= 10` poin, pilih `1 paket`, klik tukar lalu konfirmasi | Dialog konfirmasi tampil; setelah konfirmasi, `poin` berkurang `10`, `poinJSDP` bertambah `5`, dan tercatat di riwayat penukaran | `[ ]` |
| `BB-28` | Label Status Riwayat Foto 0 Poin | Buka riwayat scan untuk scan berfoto yang mendapat `0` poin (`unverified`) | Badge tahap 1 tampil `Cek otomatis: Kuis 0 poin`, bukan `Tanpa foto` | `[ ]` |

### D. Konsol Admin (`/admin`)

| ID | Fitur / Rute | Kondisi Awal & Input | Hasil yang Diharapkan | Status Uji Manual |
| :--- | :--- | :--- | :--- | :--- |
| `BB-29` | Hak Akses Admin (`/admin`) | Login akun biasa lalu akses `/admin`; ulangi dengan `lintararyadwi@gmail.com` dan `nadiawancen124@gmail.com` via Google | Akun biasa ditolak (`Halaman ini khusus admin`); kedua akun admin via Google membuka konsol 3 tab | `[ ]` |
| `BB-30` | Setujui / Tolak Scan (`Tinjau scan`) | Buka scan `Menunggu` lalu klik `Setujui`; uji juga ubah keputusan scan instan menjadi `Tolak` dengan catatan | `Setujui` menambahkan poin & `totalScan` ke saldo user; `Tolak` wajib catatan dan menarik kembali poin jika sebelumnya disetujui | `[ ]` |
| `BB-31` | CRUD Kamus & Soal (`Kamus & soal`) | Tambah barang kamus baru beserta soal cek cepatnya, lalu cek `#edukasi` di beranda | Barang baru langsung muncul di `Kamus sampah`, `Cek cepat`, dan `Latihan memilah` | `[ ]` |
| `BB-32` | Penalti & Blokir Akun (`Pengguna`) | Terapkan waktu penalti + catatan ke user, coba akses `/scan`, lalu bebaskan penalti | User terblokir saat penalti aktif dan melihat catatan admin di dashboard & scan; setelah dibebaskan, scan terbuka lagi | `[ ]` |
| `BB-33` | Nonaktifkan Akun (`Pengguna`) | Nonaktifkan akun mahasiswa dari panel admin (dan pastikan akun admin sendiri terkunci dari hapus/nonaktif) | Sesi mahasiswa langsung dikeluarkan dengan alasan penonaktifan; akun admin menampilkan keterangan tidak dapat dinonaktifkan | `[ ]` |
