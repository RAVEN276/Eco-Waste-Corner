import { expect, test } from "@playwright/test";

const SHOT_DIR = "docs/screenshots/black-box";

test.describe("Black-Box: Beranda & Edukasi", () => {
  test("BB-01: Menampilkan hero, 3 tong poin dasar, 4 langkah, SDG 12, dan aturan poin terbaru", async ({
    page,
  }) => {
    await page.goto("/");

    await expect(
      page.getByRole("heading", { level: 1, name: /Buang sampah sambil belajar/i }),
    ).toBeVisible();

    const heroSection = page.getByRole("region", { name: /Buang sampah sambil belajar/i });
    await expect(heroSection.getByText("Organik", { exact: true })).toBeVisible();
    await expect(heroSection.getByText("Plastik / Kertas", { exact: true })).toBeVisible();
    await expect(heroSection.getByText("Residu", { exact: true })).toBeVisible();

    const rulesSection = page.getByRole("region", { name: /Cara kerja dan aturan poin/i });
    await rulesSection.evaluate((el) => el.scrollIntoView({ block: "start" }));
    await expect(rulesSection.getByRole("cell", { name: "Poin dasar + 2" })).toBeVisible();
    await expect(rulesSection.getByRole("cell", { name: "Poin dasar + 1" })).toBeVisible();
    await expect(rulesSection.getByRole("cell", { name: "Minimal 1 benar" })).toBeVisible();
    await expect(rulesSection.getByText(/tukar 10 poin jadi 5 poin JSDP/i)).toBeVisible();
    // Urutan langkah scan: pindai QR, foto bukti, kuis, lalu poin.
    const heroSteps = heroSection.getByRole("list").filter({ hasText: "Jawab 2 soal kuis" }).getByRole("listitem");
    await expect(heroSteps).toContainText([
      "Pindai QR di tong",
      "Foto sampah yang kamu buang",
      "Jawab 2 soal kuis",
      "Klaim poin instan",
    ]);
    const ruleSteps = rulesSection.getByRole("list").filter({ hasText: "Kuis kilat" }).first().getByRole("listitem");
    await expect(ruleSteps).toContainText([
      "Pindai QR",
      "Foto bukti",
      "Kuis kilat",
      "Poin instan atau verifikasi admin",
      "Tukar jadi JSDP",
    ]);
    await rulesSection.screenshot({ path: `${SHOT_DIR}/BB-01-aturan-poin.png` });
  });

  test("BB-02: Cek cepat kondisi sampah menampilkan umpan balik, kategori tong, dan bisa diacak ulang", async ({
    page,
  }) => {
    await page.goto("/");

    const section = page.getByRole("region", { name: /Cek cepat kondisi sampah/i });
    await section.evaluate((el) => el.scrollIntoView({ block: "start" }));

    await expect(section.getByText("Soal 1 dari 3")).toBeVisible();
    const firstChoice = section.locator("button").filter({ hasNotText: "Acak ulang" }).first();
    await firstChoice.click();

    await expect(section.getByText("Masuk ke tong", { exact: true })).toBeVisible();
    await expect(section.getByRole("button", { name: "Soal berikutnya" })).toBeVisible();
    await section.screenshot({ path: `${SHOT_DIR}/BB-02-cek-cepat.png` });

    await section.getByRole("button", { name: "Acak ulang" }).click();
    await expect(section.getByText("Soal 1 dari 3")).toBeVisible();
  });

  test("BB-03: Kamus sampah menyaring berdasarkan kata kunci, kategori tong, dan empty state", async ({
    page,
  }) => {
    await page.goto("/");

    const section = page.getByRole("region", { name: /Kamus sampah: masuk tong mana\?/i });
    await section.evaluate((el) => el.scrollIntoView({ block: "start" }));

    const search = section.getByLabel("Cari barang");
    await search.fill("Botol plastik");
    await expect(section.getByText("Botol plastik kosong")).toBeVisible();

    await search.fill("barang-tidak-ada-xyz");
    await expect(section.getByText("Barangnya belum ada di kamus")).toBeVisible();

    await search.fill("");
    await section.getByRole("button", { name: "Organik" }).click();
    await expect(section.getByText(/Menampilkan 10 dari/)).toBeVisible();
    await expect(section.getByText("Sisa nasi atau lauk")).toBeVisible();
    await section.screenshot({ path: `${SHOT_DIR}/BB-03-kamus-sampah.png` });
  });

  test("BB-04: Latihan memilah 10 barang berjalan sampai selesai dan dapat diulang", async ({ page }) => {
    await page.goto("/");

    const section = page.getByRole("region", { name: /Coba pilah sekarang/i });
    await section.evaluate((el) => el.scrollIntoView({ block: "start" }));

    for (let i = 1; i <= 10; i++) {
      await expect(section.getByText(`Barang ${i} dari 10`)).toBeVisible();
      await section.getByRole("button", { name: /Organik/i }).click();
      await expect(section.getByText(/Tong yang benar/)).toBeVisible();
      const nextBtn = section.getByRole("button", {
        name: i === 10 ? "Lihat hasil latihan" : "Barang berikutnya",
      });
      await nextBtn.click();
    }

    await expect(section.getByRole("heading", { name: "Latihan selesai" })).toBeVisible();
    await section.screenshot({ path: `${SHOT_DIR}/BB-04-latihan-memilah.png` });

    await section.getByRole("button", { name: "Main lagi dengan barang baru" }).click();
    await expect(section.getByText("Barang 1 dari 10")).toBeVisible();
  });
});
