import { expect, test } from "@playwright/test";

const SHOT_DIR = "docs/screenshots/black-box";

test.describe("Black-Box: Navigasi, Peta, Halaman Publik, & Proteksi Rute", () => {
  test("BB-05: Navigasi antar halaman publik dan halaman 404 berfungsi", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("status").filter({ hasText: "Memuat Eco Waste Corner UPJ" }).waitFor({ state: "detached" });

    const nav = page.getByRole("navigation", { name: "Navigasi utama" });
    await nav.getByRole("link", { name: "Peta" }).click();
    await expect(page).toHaveURL(/\/map$/);
    await expect(page.getByRole("heading", { level: 1, name: "Peta Eco Waste Corner" })).toBeVisible();

    await page.goto("/tentang-logo");
    await expect(page.getByRole("heading", { level: 1, name: "Tentang Logo Eco Waste Corner" })).toBeVisible();

    await page.goto("/halaman-yang-tidak-ada");
    await page.getByRole("status").filter({ hasText: "Memuat Eco Waste Corner UPJ" }).waitFor({ state: "detached" });
    await expect(page.getByRole("heading", { level: 1, name: "Halaman tidak ditemukan" })).toBeVisible();
    await page.screenshot({ path: `${SHOT_DIR}/BB-05-navigasi-404.png` });
  });

  test("BB-06: Halaman peta menampilkan kartu tiap titik dengan foto atau penggantinya, dan tombol scan", async ({
    page,
    request,
  }) => {
    await page.goto("/map");
    await page.getByRole("status").filter({ hasText: "Memuat Eco Waste Corner UPJ" }).waitFor({ state: "detached" });

    // Isi kartu mengikuti koleksi `locations`: sebelum `npm run seed` dijalankan, fotonya diganti kotak keterangan.
    const cards = page.getByRole("article");
    await expect(cards).toHaveCount(2);

    for (const [index, spot] of ["Spot A", "Spot B"].entries()) {
      const card = cards.nth(index);
      await expect(card.getByRole("heading", { level: 2, name: new RegExp(`^${spot}:`) })).toBeVisible();
      await expect(card.getByRole("link", { name: "Scan di lokasi ini" })).toHaveAttribute("href", "/scan");

      const photo = card.getByRole("img", { name: new RegExp(`^Foto tong sampah di ${spot}`) });
      if ((await photo.count()) > 0) {
        await expect.poll(() => photo.evaluate((img) => (img as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
      } else {
        await expect(card.getByText("Foto area belum diunggah pengelola.")).toBeVisible();
      }
    }

    await expect(page.getByRole("dialog")).toHaveCount(0);
    await page.screenshot({ path: `${SHOT_DIR}/BB-06-peta-kartu-foto.png`, fullPage: true });

    // Berkas foto bawaan di public/lokasi/ memang disajikan sebagai gambar.
    for (const file of ["kantin-gedung-a.jpg", "parkiran-motor-gedung-a.jpg"]) {
      const response = await request.get(`/lokasi/${file}`);
      expect(response.status()).toBe(200);
      expect(response.headers()["content-type"]).toContain("image/jpeg");
    }
  });

  test("BB-07: Pengguna belum login diarahkan ke /login dan parameter QR ?next tetap tersimpan", async ({
    page,
  }) => {
    await page.goto("/dashboard");
    await expect(page).toHaveURL(/\/login\?next=%2Fdashboard$/);

    await page.goto("/scan?lokasi=spot-a&tong=organik");
    await expect(page).toHaveURL(/\/login\?next=%2Fscan%3Flokasi%3Dspot-a%26tong%3Dorganik$/);

    await page.goto("/admin");
    await expect(page).toHaveURL(/\/login\?next=%2Fadmin$/);
    await page.getByRole("status").filter({ hasText: "Memuat Eco Waste Corner UPJ" }).waitFor({ state: "detached" });
    await expect(page.getByRole("heading", { level: 1, name: "Masuk ke Eco Waste Corner" })).toBeVisible();
    await page.screenshot({ path: `${SHOT_DIR}/BB-07-proteksi-rute.png` });
  });

  test("BB-08: Tata letak mobile (375x812) tampil tanpa horizontal overflow dan menampilkan BottomNav", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto("/");
    await page.getByRole("status").filter({ hasText: "Memuat Eco Waste Corner UPJ" }).waitFor({ state: "detached" });

    const bottomNav = page.getByRole("navigation", { name: "Navigasi bawah" });
    await expect(bottomNav).toBeVisible();
    await expect(bottomNav.getByRole("link", { name: "Beranda" })).toBeVisible();
    await expect(bottomNav.getByRole("link", { name: "Peta" })).toBeVisible();
    await expect(bottomNav.getByRole("link", { name: "Scan" })).toBeVisible();
    await expect(bottomNav.getByRole("link", { name: "Masuk" })).toBeVisible();

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
    );
    expect(overflow).toBe(false);
    await page.screenshot({ path: `${SHOT_DIR}/BB-08-mobile-bottomnav.png` });
  });
});
