# Arah desain: Eco Waste Corner UPJ

Dokumen ini adalah sumber arah visual. `AGENTS.md` memuat aturan teknis dan konten yang tetap berlaku di atasnya (tema terang, glass maksimal dua tempat, tanpa em dash, penukaran hanya poin ke poin JSDP, tanpa hadiah).

Dial: ENERGY 3 / RHYTHM 3 / MOTION 3

Design Read: aplikasi edukasi dan gamifikasi pemilahan sampah untuk mahasiswa UPJ, bergaya papan penanda stasiun pilah: bidang warna penuh, ilustrasi tong buatan sendiri, angka besar, garis ink tebal.

Catatan arah: versi pertama terlalu minimalis (ENERGY 2, tanpa ilustrasi). Versi ini menaikkan energi lewat warna penuh, ilustrasi yang menunjukkan produk, dan satu bagian interaktif, bukan lewat hiasan.

## Identitas

Tiga tong adalah identitas produk. Warna dan bentuk berasal dari tong itu sendiri, bukan dari tema "hijau ramah lingkungan". Poin ditampilkan sebagai angka besar seperti papan skor, karena itu yang dikumpulkan lewat scan dan harus langsung terbaca. Poin JSDP (syarat kelulusan) tidak ikut di papan skor supaya papan itu tetap satu fokus, saldonya ada di panel tukar poin.

Motif yang diulang: **tong berkode warna**, digambar sendiri di `components/art/BinArt.tsx` (garis ink tebal, bidang rata, label putih dengan simbol sederhana). Tiga bentuk dipakai berulang:

- `StationScene`: tiga tong di atas lantai. Di hero dan login, satu barang jatuh ke slot tiap tong, sekali, lalu diam.
- `BinDrop`: satu tong dengan barangnya, dipakai di hasil scan yang sah.
- `BinArt`: satu tong statis, dipakai di panduan, kartu hasil bacaan QR di langkah scan, dan latihan memilah.
- `ItemArt` (`components/art/ItemArt.tsx`): 30 gambar barang, satu untuk tiap barang di kamus (`WASTE_ITEMS`), dipakai saat barang jatuh ke tong di latihan memilah dan di hasil scan. Digambar sendiri dengan garis ink tebal dan bidang rata seperti tong. Warna isinya hanya warna tong tempat barang itu masuk (hijau tua, kuning, merah), ditambah putih dan hitam, jadi palet tidak bertambah. Karena itu gambar barang tidak boleh tampil sebelum jawaban dipilih: warnanya membocorkan tong yang benar. Detail di atas isian tetap (putih, kuning) memakai `stroke-night`. Barang tanpa gambar khusus jatuh ke gambar per kategori.

Gambar ini dekoratif (`aria-hidden`). Informasi yang sama selalu ada sebagai teks di dekatnya (nama tong dan poin dasar). Ilustrasinya langsung menunjukkan produknya, bukan ilustrasi stok.

Logo resmi proyek (`public/brand-logo.png`, diberikan oleh pemilik proyek) ditampilkan di sebelah kiri teks wordmark "Eco Waste Corner UPJ" pada navbar atas. Tidak ada logo buatan lain.

## Palet

Inti: `cobalt` (merek dan aksi utama) dan `ink` (teks dan permukaan gelap) di atas `paper`. Aksen tunggal: `cobalt` di momen kunci. Warna tong adalah sistem kode data, bukan dekorasi: dipakai hanya pada elemen yang mewakili kategori tong atau status.

| Token | Hex | Pemakaian | Kontras |
| --- | --- | --- | --- |
| `paper` | #F5F4EF | latar halaman | ink 16.0:1 |
| `ink` | #12182B | teks, permukaan gelap, garis tebal | putih 17.6:1 |
| `muted` | #474E63 | teks sekunder | 7.5:1 di paper, 8.3:1 di putih |
| `mist` | #C6CBDB | teks sekunder di atas ink | 10.9:1 di ink, 5.9:1 di cobalt |
| `edge` | #747B8F | batas kontrol (input, radio) | 3.8:1 di paper, 4.2:1 di putih |
| `rule` | #D6D4CB | garis pemisah dekoratif saja | tidak untuk batas kontrol |
| `cobalt` | #2438A6 | latar hero, tombol utama, tautan | putih 9.6:1, 8.7:1 di paper |
| `cobalt-deep` | #18277C | hover dan active | putih 13.0:1 |
| `cobalt-soft` | #E4E8F8 | latar bagian latihan, pilihan terpilih | ink 14.4:1 |
| `organik` | #166534 | tong organik (hijau tua) | putih 7.1:1 |
| `organik-soft` | #DDF1E5 | latar lembut organik | ink 14.9:1 |
| `kertas` | #F4B81E | tong plastik/kertas | ink 9.8:1 (selalu blok terisi, jangan jadi teks di latar terang) |
| `kertas-soft` | #FCEFC4 | latar lembut plastik/kertas | ink 15.4:1 |
| `residu` | #CC2B2B | tong residu (merah) | putih 5.3:1, 4.8:1 di paper |
| `residu-soft` | #FBDADA | latar lembut residu | ink 13.6:1 |
| `brick` | #B42318 | status saja: galat, penalti | putih 6.6:1 |
| `brick-soft` | #FBE9E7 | latar peringatan | brick-ink 9.1:1 |
| `brick-ink` | #7A1810 | teks di atas brick-soft | 9.1:1 |

Teks kecil di latar terang memakai `ink`, `muted`, `cobalt`, atau `organik`. `kertas` tidak pernah dipakai sebagai teks atau garis di latar putih (1.8:1). `residu` hanya blok terisi dengan teks putih, tidak jadi teks kecil.

`residu` (merah tong) dan `brick` (merah status) sama-sama merah, jadi keduanya tidak boleh bertukar tugas: `residu` hanya untuk kategori tong, `brick` hanya untuk galat dan penalti. Tong residu selalu membawa namanya sebagai teks, sehingga merahnya tidak pernah menjadi satu-satunya penanda.

## Tipografi

- Tampilan: **Big Shoulders**. Warisan papan penanda jalan, cocok untuk label tong dan angka poin, dan sempit sehingga nama panjang tidak menyesakkan layar ponsel. Huruf kecil dan kapital biasa, tanpa jarak huruf lebar.
- Isi: **Atkinson Hyperlegible Next**. Dirancang untuk keterbacaan, dipilih karena aplikasi ini dibaca mahasiswa di ponsel dengan cahaya kampus yang beragam.
- Next tidak punya metrik font cadangan untuk keduanya, jadi `adjustFontFallback` dimatikan dan fallback dipilih manual (Arial Narrow untuk judul, sistem untuk isi). Konsekuensinya ada sedikit pergeseran saat font selesai dimuat.

## Bentuk

- Radius bertingkat dengan maksud: kontrol 6px, blok dan kartu 10px, panggung dan dialog 14px. Tidak ada bentuk pil.
- Garis ink 2px di plat utama, `rule` 2px di kartu biasa, `edge` 2px di kontrol.
- Bayangan solid bergeser (8px) hanya di plat utama (panggung hero, plat latihan, papan skor dashboard, dan plat splash pembuka). Alasannya: plat itu fokus halamannya dan terangkat dari latar seperti papan penanda. Dialog memakai bayangan lembut karena ketinggiannya nyata. Tempat lain tanpa bayangan.
- Glass: tidak dipakai lagi (dulu label denah peta). Hero tidak memakai kaca.

## Komposisi per halaman

- Beranda (urutan dan ritme sengaja berganti): hero cobalt penuh dengan panggung tong, baris ink empat langkah scan, lalu bagian Edukasi (satu pembungkus `#edukasi`, enam bagian berganti latar supaya tidak monoton: panduan tiga kolom di paper dengan tong mencuat dari kepala kolom, panduan persiapan sebelum dibuang di pita putih, pengecek kondisi cepat acak berbasis kamus di paper, tabel kesalahan umum di pita putih, kamus sampah yang bisa dicari di paper, latihan memilah interaktif di cobalt-soft), dua bidang SDG 12 (cobalt dan paper), bagian gelap aturan poin, penutup cobalt dengan titik A dan B. Belajar dulu, baru berlatih: latihan sengaja di ujung Edukasi.
- Login: dua bidang penuh, cobalt dengan panggung tong di kiri dan formulir di kanan.
- Scan: pita cobalt berisi judul dan tiga tong kecil, lalu satu kolom fokus dan penanda langkah. Langkah pertama bukan memilih, tapi memindai QR di tong: kamera yang langsung menyala tanpa tombol buka atau tutup (mati sendiri saat QR terbaca atau pengguna pergi), dengan bingkai bidik, selebar plat di desktop dan menempel ke tepi plat dengan rasio 3:4 di ponsel (halaman digeser sampai kamera terlihat penuh), lalu kartu hasil bacaan berwarna tong (tong, lokasi, poin dasar) dengan tombol lanjut ke foto bukti dan pindai ulang. Urutan langkahnya pindai QR, foto bukti, kuis, lalu hasil, dan scan baru dikirim di akhir kuis. Bingkai kamera selalu gelap (isinya gambar kamera), dengan penjelasan dan langkah berikutnya saat kamera ditolak, tidak ada, atau bukan https. Foto bukti memakai kamera terintegrasi di dalam halaman (`ProofCamera` dengan `CameraPanel`) saat pengguna membuka kamera, bukan pemilih berkas. Foto dan kuis punya tombol "Kembali ke pindai QR", dan tombol Back browser melakukan hal yang sama.
- Peta: pita cobalt-soft yang dipadatkan (judul satu tingkat lebih kecil dari halaman lain). Judul dan satu kalimat petunjuk sejajar di desktop. Di bawahnya dua titik berdampingan (dua kolom sejak 768 px, satu kolom di ponsel): foto area asli memenuhi bagian atas kartu (4:3, di ponsel 16:9, `object-cover`), huruf titik jadi plat cobalt di sudut kiri atas foto (di bawah tong berada, jadi plat tidak boleh di sana), lalu nama titik dengan `font-display`, satu paragraf keterangan, dan tombol "Scan di lokasi ini" yang rata di dasar kartu. Kedua kartu sama bentuk karena kedua titik setara. Awalan "Spot A:" hanya dibaca pembaca layar, karena hurufnya sudah terlihat di plat. Denah skematik dan dialog detail sudah dihapus: foto lebih mudah dicocokkan dengan tempat aslinya daripada denah tanpa skala.
- Dashboard: papan skor cobalt dengan angka poin raksasa dan satu tombol (scan), lalu panel tukar poin (kolom ink berisi kurs, kolom putih berisi jumlah paket, pratinjau saldo, dan dialog konfirmasi karena tidak bisa dibatalkan), lalu jalur badge, lalu riwayat. Panel tukar di dashboard karena di sanalah saldo dan riwayat berada. Dari hasil scan ada pintasan ke panel itu saat poin sudah cukup. Dashboard punya satu tombol scan saja (di papan skor), jangan menambah tombol scan lain di panel tukar atau riwayat.
- Admin (`/admin`): header ringkas di atas latar `paper` (judul, satu kalimat tentang akibat keputusan, dan alamat admin, tanpa tombol Keluar ganda), diikuti bar tab saringan kompak (`Menunggu`, `Disetujui`, `Ditolak`, `Semua`) dan tombol muat ulang. Saat tidak ada scan di saringan, tampil satu `EmptyState` penuh tanpa kotak putus-putus ganda. Saat ada scan, tata letaknya memakai antrean fokus: satu kartu besar berisi header navigasi antrean (`1 / N`, `Sebelumnya`, `Berikutnya`), foto bukti besar di kiri (`lg:sticky`), fakta mahasiswa, hasil cek tahap 1, kuis, dan formulir keputusan di kanan. Daftar `Antrean scan` di bawahnya hanya tampil pada tab `Menunggu` ketika antrean lebih dari 1 item, sehingga scan yang sudah disetujui/ditolak tidak muncul lagi di antrean. Keputusan tidak hanya dibawa warna: tiap keadaan punya kata dan ikon, dan scan yang diputuskan di tab Menunggu otomatis maju ke scan berikutnya. Foto dimuat satu per satu saat scan dibuka.
- Mobile: bilah navigasi bawah (Beranda, Peta, Scan, Dashboard atau Masuk), ruang di bawah konten disisakan setinggi bilah itu.

## Gerak

Kosakata gerak sengaja pendek supaya terasa seperti satu sistem, bukan tumpukan efek. Tiga kata kerja utama, ditambah umpan balik kecil. Gerak masuk tidak hanya jalan saat halaman dibuka: tiap kali sebuah bagian kembali ke layar setelah keluar sepenuhnya, geraknya mulai dari awal lagi (lihat "Mengulang"). Tidak ada putaran tanpa henti (kecuali spinner pemuatan), dan tiap gerak punya alasan.

| Gerak | Kelas atau komponen | Di mana | Alasan |
| --- | --- | --- | --- |
| Jatuh | `.drop`, `.bump` di `BinArt` | hero, login, hasil scan, latihan memilah | Menunjukkan aksi produk: barang masuk tong. Di latihan, barang itu sendiri (gambar khususnya, lihat `ItemArt`) jatuh ke tong yang dipilih sebagai jawaban, dan tinggal di dalam bila jawabannya benar. |
| Terpental | `.spit`, `.eject` di `BinArt` (prop `reject`) | latihan memilah, pilihan salah | Menunjukkan akibat pilihan yang salah lewat gambar, bukan hanya warna merah: barang masuk, tong menolak (memipih sekilas), barang terlontar dari slot, memantul di lantai, lalu tergeletak di samping tong. Sisinya (kiri atau kanan, cenderung berganti dari jawaban salah sebelumnya) dan sudut rebahnya diacak lewat `pickRejection` di `lib/data/items.ts`, jadi tiap jawaban salah berbeda. Barang mendarat sedikit di luar kotak gambar tong (SVG `overflow-visible`) tetapi tetap di dalam kartu: `--reach` dan `--fit` di `.eject` memperpendek jarak dan mengecilkan barang di layar sempit (tiga tingkat: di bawah 500 px, 500 sampai 767 px, 768 px ke atas), dan gambar tong dibatasi 6,5 rem di bawah 640 px supaya ada ruang di sampingnya. Diukur di lebar 320 sampai 1280 px, barang tidak pernah keluar dari kartu. Tong yang dipilih naik `z-10` supaya tidak tertutup kartu tetangga. Berjalan sekali, sekitar 2 detik. Pada `prefers-reduced-motion` keadaan akhirnya (barang di luar tong) langsung tampil, jadi hasilnya tetap terbaca tanpa gerak. |
| Muncul saat digulir | `.reveal`, `.reveal-l`, `.reveal-r` | beranda, dashboard (papan skor, panel tukar dari dua sisi, lencana), peta (kartu foto titik), scan (form foto) | Mengatur laju baca per bagian: isi baru muncul saat dibaca, bukan semuanya sejak awal. Berbasis waktu (0,7 detik) dan berurutan antar anak lewat `--delay`, jadi sama di semua browser. |
| Mengulang | `ScrollMotion` (`components/layout/ScrollMotion.tsx`), penanda `data-replay` | semua halaman | Supaya halaman tetap terasa hidup selama dibaca, bukan hanya saat dibuka. Bagian yang sudah jauh di luar layar (30% tinggi layar) dijeda di awal animasinya (tidak terlihat), lalu diputar dari awal saat masuk lagi dari bawah (dimulai 10% tinggi layar sebelum terlihat, supaya pada gulir pelan animasinya sudah jalan saat tampak). Bagian yang masuk dari atas (digulir naik) langsung tampil penuh: isinya sudah dibaca, dan memutarnya dari kosong membuatnya berkedip di tepi layar. Berlaku untuk `.reveal*`, `.fade-up`, `.land`, dan elemen `data-replay`, termasuk gerak di dalamnya. |
| Bilah progres | `ScrollProgress` di `Navbar` | semua halaman | Halaman panjang (beranda belasan layar, dashboard beberapa layar), jadi bilah di tepi atas navbar memberi tahu sudah sejauh mana membaca. Dijalankan CSS (linimasa gulir akar halaman), jadi mulus dan tidak tertinggal dari gulir. Kosong di halaman yang muat dalam satu layar, dan tidak tampil di browser tanpa linimasa gulir. |
| Plat utama mundur | `ScrollLinked` | panggung hero, papan skor dashboard, judul peta, pita scan | Saat plat utama sebuah halaman digulir lewat, ia mengecil sedikit (0,94 sampai 0,97) dan turun pelan. Perhatian berpindah dari plat itu ke isi di bawahnya (Edukasi, panel tukar, kartu foto peta, form), dan ada kesan kedalaman. Satu perilaku yang sama di tiap halaman supaya terasa sebagai satu sistem. Dijalankan CSS (`animation-timeline`), bukan JavaScript: nilai yang dihitung JavaScript tertinggal satu bingkai dari gulir dan elemennya bergetar saat digulir pelan. |
| Menempel | `sticky` di pembungkus `Stepper` | scan | Form foto bukti cukup panjang, jadi penanda langkah tetap terlihat tepat di bawah navbar saat digulir. |
| Tong naik | `ScrollLinked` | kepala tiga kolom panduan | Tong naik dari bawah kepala kolom seiring digulir (digeser 44 ke -28 px, dipotong tepi kepala kolom), jadi kode warna tiap kolom "muncul" tepat saat kolomnya dibaca. |
| Hitung naik | `CountUp`, `AnimatedCounter` | angka poin dasar, skor latihan, poin hasil scan, saldo | Menarik mata ke angka inti produk. `CountUp` menghitung ulang dari 0 tiap kali angkanya masuk layar dari bawah; angka yang sudah ada di layar saat dibuka langsung tampil nilai akhir, dan mulainya diselaraskan dengan gerak masuk kolomnya. Nilai akhir selalu ada di HTML dan teks pembaca layar. |
| Sapu sorotan | `.wipe` | "poin JSDP." di judul hero | Menekankan hasil akhir yang dicari mahasiswa (syarat kelulusan) tepat setelah judul tampil. Sorotannya plat `night` bertulisan putih, seperti papan penanda, bukan blok putih berteks biru. |
| Berurutan | `.fade-up` dengan `--delay` | empat langkah di hero, baris riwayat, kartu login, panel umpan balik | Urutan gerak meniru urutan isi (langkah 1 sampai 4, baris dari atas). |
| Isi bilah | `.fill-x` | penanda langkah scan, progres badge | Menunjukkan kemajuan. Bilah badge terisi tiap kali panelnya masuk layar. |
| Getar dan membal | `.shake`, `.pop` | kuis, ikon jawaban di latihan memilah | Umpan balik jawaban yang tidak bergantung pada warna: jawaban kuis yang salah bergetar, ikon benar atau salah membal (pegas pop). |
| Cap | `.stamp` | plat hasil scan, pesan penukaran berhasil | Menegaskan bahwa scan atau penukaran tercatat (pegas settle). |
| Penanda menu | `.nav-mark` di `Navbar` | navigasi desktop | Menunjukkan pindah dari mana ke mana, termasuk saat "Beranda" dan "Edukasi" berganti selagi digulir. Sisi depan lebih cepat (pegas lead) daripada sisi belakang (trail), jadi garisnya meregang lalu menyusul. |
| Dialog naik | `Dialog` | semua dialog | Menunjukkan lapisan baru datang dari bawah dan mendarat (pegas 260/24). Keluarnya lebih cepat. |
| Fokus QR | Transisi zoom dan bidik di `QrScanner` | langkah 1 scan QR | Menegaskan QR yang sah tertangkap dengan memfokuskan kamera dan bingkai ke posisi QR sesaat sebelum berpindah ke kartu hasil. |
| Mendarat | `.land` | huruf titik di foto halaman Peta | Mengikat huruf A dan B ke tempatnya: penanda jatuh ke foto setelah kartunya tampil (pegas settle). |
| Tekan | `.press` dengan `active:scale-*` | semua tombol, label bilah bawah | Memberi tahu bahwa klik atau ketukan terdaftar: mengecil cepat, kembali dengan pegas settle. |

Pegas ditulis sebagai kekakuan/redaman (massa 1): pop 520/16, settle 280/22, lead 620/36, trail 190/19, dialog 260/24. Versi CSS-nya (`--spring-*`, `linear()`) ada di `app/globals.css`. Pakai pegas yang sudah ada, jangan menambah kurva baru.

Aturan:
- Semua gerak berhenti pada `prefers-reduced-motion`: durasi dan jeda dipangkas jadi nol, `.reveal*` dimatikan, `ScrollLinked` diam lewat CSS (`[data-scroll-linked]`), dan `CountUp` langsung menampilkan nilai akhir. Bilah progres tetap mengikuti gulir karena itu penunjuk posisi, bukan gerak hiasan.
- Gerak terikat gulir hanya dua jenis (`ScrollLinked` dan bilah progres), kecil (maksimal sekitar 70 px), dan tidak menutupi teks. Tidak ada animasi yang berputar terus dan tidak ada tumpukan banyak efek pada satu elemen.
- `ScrollMotion` tidak menulis atribut ke elemen React: itu menimbulkan galat hidrasi. Ia hanya menjeda dan memutar ulang animasi lewat Web Animations API, dengan status di memori. Penjedaan hanya dipicu gulir, tidak oleh perubahan ukuran layar (papan ketik ponsel mengecilkan tinggi layar sesaat).
- Elemen yang menjadi leluhur gerak terikat gulir tidak boleh `overflow-hidden`: itu menjadikannya scroll container, sehingga linimasa gulir di dalamnya mengira elemen itu yang digulir dan gerakannya berhenti. Pakai `overflow-clip` (memotong sama, termasuk sudut membulat).
- Menambah gerak baru berarti menambah baris di tabel ini beserta alasannya.

## Latihan memilah

`components/landing/SortGame.tsx` menampilkan 10 barang per putaran, diacak dari seluruh kamus (`WASTE_ITEMS` di `lib/data/items.ts`, 30 barang) lewat `pickPracticeRound`: sebaran 3-3-4 antar tong supaya tiap putaran seimbang, urutannya diacak. Math.random tidak boleh jalan saat prerender, jadi pengacakan baru dipanggil di browser (setelah tampil, dan saat "Main lagi"). Sebelum itu yang tampil penanda memuat dengan tinggi tetap supaya halaman tidak melompat. Tidak menyimpan apa pun, tidak menambah poin, dan tidak butuh login. Gunanya membiasakan pengguna sebelum scan sungguhan.

## Edukasi dan penanda menu

- Kamus sampah (`WasteDictionary`) memakai daftar barang yang sama dengan latihan. Daftar lengkap tampil dulu (terbaca tanpa JS), pencarian dan saringan hanya menyempitkan. Warna tong hanya penanda tambahan, nama tong selalu tertulis.
- Form scan memakai daftar lebih pendek (`SCAN_ITEMS`, sepuluh barang) supaya formnya tidak panjang. Id barang tersimpan di riwayat scan, jangan diubah atau dihapus.
- Navbar menyorot bagian yang sedang dibaca di beranda: "Beranda" di hero dan bagian lain, "Edukasi" selama `#edukasi` melewati garis baca (sekitar sepertiga tinggi layar). Di halaman lain sorotan mengikuti rute. Dipasang lewat `useEdukasiActive` di `Navbar.tsx`.

## Alasan keputusan utama

- Cobalt sebagai merek: hijau sudah dipakai kode tong organik, jadi merek berwarna lain supaya "hijau" tetap berarti organik.
- Hero berwarna penuh dengan ilustrasi tong: menunjukkan produk dalam satu pandangan, dan menjawab keluhan UI terlalu minimalis tanpa menambah hiasan tanpa fungsi.
- Latihan memilah: konten interaktif yang mengajarkan hal yang sama dengan produk, dari data yang sudah ada.
- Papan skor: poin adalah yang dikumpulkan lewat scan, jadi angkanya yang paling besar di dashboard. Poin JSDP ada di panel tukar poin karena hanya bertambah lewat penukaran.
- Bilah bawah di mobile: tiga tujuan utama harus terjangkau ibu jari.
- Ikon bawaan dibuat sendiri dan sedikit (`components/ui/Icons.tsx`): hanya untuk aksi yang butuh simbol.
