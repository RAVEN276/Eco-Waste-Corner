import { expect, test, type Page } from "@playwright/test";

// Gerak masuk dan hitung naik hanya jalan bila gerak tidak dikurangi, jadi berkas ini menyalakannya.
test.use({ reducedMotion: "no-preference" });

const SPLASH = { hasText: "Memuat Eco Waste Corner UPJ" };

async function openHome(page: Page) {
  await page.goto("/");
  await page.getByRole("status").filter(SPLASH).waitFor({ state: "detached" });
}

async function heroBasePoints(page: Page): Promise<string[]> {
  const items = page.locator("li").filter({ hasText: "poin dasar" });
  await expect(items).toHaveCount(3);
  return items.evaluateAll((nodes) => nodes.map((node) => node.textContent?.match(/\d+/)?.[0] ?? ""));
}

const edukasiNumbers = (page: Page) =>
  page.locator("#edukasi article header p [aria-hidden=true]").evaluateAll((nodes) => nodes.map((n) => n.textContent ?? ""));

async function expectEdukasiSettled(page: Page, expected: string[]) {
  await expect.poll(() => edukasiNumbers(page), { timeout: 8_000 }).toEqual(expected);
  for (const article of await page.locator("#edukasi article").all()) {
    await expect(article).toHaveCSS("opacity", "1");
  }
}

test.describe("Black-Box: Gerak Masuk & Pindah Halaman", () => {
  test("BB-35: Melompat ke Edukasi dari halaman lain menampilkan judul, tiga kolom, dan angka poin dasar yang sama dengan hero", async ({
    page,
  }) => {
    await openHome(page);
    const expected = await heroBasePoints(page);
    expect(expected).toEqual(["3", "5", "2"]);

    const nav = page.getByRole("navigation", { name: "Navigasi utama" });

    await page.goto("/tentang-logo");
    await page.getByRole("status").filter(SPLASH).waitFor({ state: "detached" });
    await nav.getByRole("link", { name: "Edukasi" }).click();
    await expect(page).toHaveURL(/#edukasi$/);
    await expectEdukasiSettled(page, expected);

    // Kembali ke beranda lewat halaman lain: halaman yang tersembunyi dimunculkan lagi dengan state lama.
    await openHome(page);
    await nav.getByRole("link", { name: "Peta" }).click();
    await expect(page).toHaveURL(/\/map$/);
    await nav.getByRole("link", { name: "Edukasi" }).click();
    await expect(page).toHaveURL(/#edukasi$/);
    await expectEdukasiSettled(page, expected);
    await expect(page.getByRole("heading", { level: 2, name: /Tiga tong, satu aturan/ })).toBeVisible();
  });

  test("BB-36: Menu navbar langsung memberi tanda saat pindah halaman tertahan, lalu hilang setelah pindah", async ({
    page,
  }) => {
    // Data halaman ditahan 3 detik, jadi pindah ke halaman yang belum ter-prefetch harus menunggu.
    await page.route(/_rsc=/, async (route) => {
      await new Promise((resolve) => setTimeout(resolve, 3_000));
      await route.continue();
    });
    await openHome(page);

    const link = page.getByRole("navigation", { name: "Navigasi utama" }).getByRole("link", { name: "Peta", exact: true });
    const before = await link.evaluate((el) => getComputedStyle(el).color);
    await link.click({ noWaitAfter: true });

    await expect(link.locator("[data-pending]")).toHaveCount(1, { timeout: 1_000 });
    await expect(page).not.toHaveURL(/\/map$/);
    await expect.poll(() => link.evaluate((el) => getComputedStyle(el).color)).not.toBe(before);

    await expect(page).toHaveURL(/\/map$/, { timeout: 15_000 });
    await expect(link.locator("[data-pending]")).toHaveCount(0);
  });
});
