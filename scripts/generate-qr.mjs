// Membuat kode QR untuk setiap tong di setiap lokasi: dua lokasi dikali tiga tong, jadi enam kode.
// Lokasinya dibaca dari lib/data/seed.json (id yang sama dengan koleksi `locations` di Firestore).
//
// Isi tiap QR adalah tautan ke halaman scan, bentuknya sama dengan lib/qr.ts:
//   https://<domain>/scan?lokasi=spot-a&tong=organik
// Di bawah tiap QR tercetak juga kode ketik (SPOT-A-ORGANIK) untuk cadangan saat kamera ponsel tidak bisa
// dipakai. Bentuknya sama dengan manualCodeOf di lib/qr.ts.
//
// Pemakaian, setelah aplikasi di-deploy dan alamat https-nya sudah pasti:
//   npm run qr -- --base https://eco-waste-corner.vercel.app
//
// Hasilnya ada di folder qr-print (tidak ikut git):
//   <lokasi>_<tong>.html kartu cetak A4, satu berkas per tong (nama tong, QR, kode ketik), buka di browser lalu cetak
//   <lokasi>_<tong>.svg  vektor, tajam di ukuran berapa pun (disarankan untuk dicetak)
//   <lokasi>_<tong>.png  gambar biasa, kalau percetakan meminta PNG
//
// Opsi:
//   --base <url>   alamat dasar aplikasi, wajib (atau isi env QR_BASE_URL). Harus https, kecuali localhost
//   --out <folder> folder hasil, bawaannya qr-print
//
// Kalau alamat aplikasi berubah, QR yang sudah ditempel harus dicetak ulang, karena alamatnya ikut tertanam.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import QRCode from "qrcode";

const args = process.argv.slice(2);
const KNOWN = ["--base", "--out"];
const unknown = args.filter((arg, index) => arg.startsWith("--") && !KNOWN.includes(arg) && !KNOWN.includes(args[index - 1]));
if (unknown.length > 0) {
  console.error(`Opsi tidak dikenal: ${unknown.join(", ")}. Yang tersedia: ${KNOWN.join(", ")}.`);
  process.exit(1);
}
const option = (name) => {
  const index = args.indexOf(name);
  return index >= 0 ? args[index + 1] : undefined;
};

const base = option("--base") ?? process.env.QR_BASE_URL;
if (!base) {
  console.error("Alamat aplikasi belum diisi. Contoh: npm run qr -- --base https://eco-waste-corner.vercel.app");
  process.exit(1);
}
let baseUrl;
try {
  baseUrl = new URL(base);
} catch {
  console.error(`Alamat tidak valid: ${base}`);
  process.exit(1);
}
const local = baseUrl.hostname === "localhost" || baseUrl.hostname === "127.0.0.1";
if (baseUrl.protocol !== "https:" && !local) {
  console.error("Alamatnya harus https. Browser ponsel hanya mengizinkan kamera di alamat https, jadi pemindai dan foto bukti tidak akan jalan.");
  process.exit(1);
}

// Sama dengan BINS di lib/data/bins.ts: id dipakai di tautan, label dicetak di atas QR.
const BINS = [
  { id: "organik", label: "Organik" },
  { id: "plastik_kertas", label: "Plastik / Kertas" },
  { id: "residu", label: "Residu" },
];

const seed = JSON.parse(readFileSync(new URL("../lib/data/seed.json", import.meta.url), "utf8"));
const locations = seed.locations.map(({ locationId, name }) => ({ locationId, name }));

const scanUrl = (locationId, binId) => {
  const url = new URL("/scan", baseUrl);
  url.searchParams.set("lokasi", locationId);
  url.searchParams.set("tong", binId);
  return url.toString();
};

const manualCode = (locationId, binId) => `${locationId}-${binId.replace(/_/g, "-")}`.toUpperCase();

const escapeHtml = (text) => text.replace(/[&<>"]/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[char]);

const outDir = resolve(option("--out") ?? "qr-print");
mkdirSync(outDir, { recursive: true });

// Tingkat koreksi Q: kode yang tergores atau kotor karena ditempel di luar ruangan masih terbaca.
const QR_OPTIONS = { errorCorrectionLevel: "Q", margin: 4 };

const cards = [];
for (const location of locations) {
  for (const bin of BINS) {
    const url = scanUrl(location.locationId, bin.id);
    const name = `${location.locationId}_${bin.id}`;
    const svg = await QRCode.toString(url, { ...QR_OPTIONS, type: "svg" });
    writeFileSync(join(outDir, `${name}.svg`), svg);
    await QRCode.toFile(join(outDir, `${name}.png`), url, { ...QR_OPTIONS, scale: 16 });
    cards.push({ location, bin, url, svg, code: manualCode(location.locationId, bin.id) });
  }
}

// Satu berkas HTML per kode, isinya satu kartu saja: nama tong, QR, kode ketik. Buka, lalu cetak.
const cardPage = (card) => `<!doctype html>
<html lang="id">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${escapeHtml(card.bin.label)} (${escapeHtml(card.code)}) - QR tong Eco Waste Corner UPJ</title>
  <style>
    @page { size: A4; margin: 1.5cm; }
    * { box-sizing: border-box; }
    body { margin: 0; padding: 1.5cm 0; background: #f5f4ef; color: #12182b; font-family: Arial, Helvetica, sans-serif; }
    .card { width: 12cm; margin: 0 auto; display: flex; flex-direction: column; align-items: center; gap: 0.7cm; padding: 1cm 0.8cm; background: #fff; border: 1px dashed #12182b; }
    h1 { margin: 0; font-size: 34pt; line-height: 1.1; font-weight: 800; white-space: nowrap; }
    .code { width: 9cm; height: 9cm; }
    .code svg { display: block; width: 100%; height: 100%; }
    .manual { margin: 0; font-family: "Courier New", monospace; font-size: 18pt; font-weight: 700; white-space: nowrap; }
    @media print { body { padding: 0; background: none; } }
  </style>
</head>
<body>
  <main class="card">
    <h1>${escapeHtml(card.bin.label)}</h1>
    <div class="code">${card.svg}</div>
    <p class="manual">${escapeHtml(card.code)}</p>
  </main>
</body>
</html>
`;
for (const card of cards) {
  writeFileSync(join(outDir, `${card.location.locationId}_${card.bin.id}.html`), cardPage(card));
}

console.log(`Dibuat ${cards.length} kode QR di ${outDir}\n`);
for (const card of cards) {
  console.log(`${card.location.name.padEnd(32)} ${card.bin.label.padEnd(17)} ${card.code.padEnd(24)} ${card.url}`);
}
console.log("\nBuka berkas .html tiap tong di browser, lalu cetak (kertas A4 potret, skala 100%).");
