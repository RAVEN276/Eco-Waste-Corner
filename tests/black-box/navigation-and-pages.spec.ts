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

  test("BB-06: Denah peta membuka dialog detail lokasi dan menutup dengan Escape", async ({ page }) => {
    await page.goto("/map");
    await page.getByRole("status").filter({ hasText: "Memuat Eco Waste Corner UPJ" }).waitFor({ state: "detached" });

    const spotButton = page.getByRole("button", { name: /Spot A: Dekat Pantry Kantin\. Buka detail/i });
    await expect(spotButton).toBeVisible();
    await spotButton.click();

    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    await expect(dialog.getByText("Petunjuk rute jalan kaki")).toBeVisible();
    await expect(dialog.getByRole("link", { name: "Scan di lokasi ini" })).toBeVisible();
    await page.screenshot({ path: `${SHOT_DIR}/BB-06-peta-dialog.png` });

    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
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
