import { expect, test } from "@playwright/test";

const SHOT_DIR = "docs/screenshots/black-box";

test.describe("Black-Box: Autentikasi & Validasi Form Login", () => {
  test("BB-09: Validasi email kosong, format email salah, dan kata sandi kosong saat Masuk", async ({
    page,
  }) => {
    await page.goto("/login");
    await page.getByRole("status").filter({ hasText: "Memuat Eco Waste Corner UPJ" }).waitFor({ state: "detached" });

    await page.locator("form").getByRole("button", { name: "Masuk", exact: true }).click();
    await expect(page.getByText("Masukkan alamat email yang valid, misalnya nama@gmail.com.")).toBeVisible();
    await expect(page.getByText("Masukkan kata sandimu.")).toBeVisible();

    await page.getByLabel("Email").fill("bukan-email");
    await page.getByLabel("Kata sandi", { exact: true }).fill("12345678");
    await page.locator("form").getByRole("button", { name: "Masuk", exact: true }).click();
    await expect(page.getByText("Masukkan alamat email yang valid, misalnya nama@gmail.com.")).toBeVisible();
    await page.screenshot({ path: `${SHOT_DIR}/BB-09-validasi-masuk.png` });
  });

  test("BB-10: Mode Daftar memvalidasi panjang kata sandi minimal 8 karakter dan toggle tampilkan kata sandi", async ({
    page,
  }) => {
    await page.goto("/login");
    await page.getByRole("status").filter({ hasText: "Memuat Eco Waste Corner UPJ" }).waitFor({ state: "detached" });

    await page.getByRole("group", { name: "Masuk atau daftar" }).getByRole("button", { name: "Daftar" }).click();

    const passwordInput = page.getByLabel("Kata sandi", { exact: true });
    await expect(passwordInput).toHaveAttribute("type", "password");

    await page.getByLabel("Tampilkan kata sandi").check();
    await expect(passwordInput).toHaveAttribute("type", "text");

    await page.getByLabel("Email").fill("mahasiswa@upj.ac.id");
    await passwordInput.fill("12345");
    await page.locator("form").getByRole("button", { name: "Daftar", exact: true }).click();
    await expect(page.getByText("Kata sandi minimal 8 karakter.")).toBeVisible();
    await page.screenshot({ path: `${SHOT_DIR}/BB-10-validasi-daftar.png` });
  });

  test("BB-11: Alur buka form Lupa kata sandi, validasi email, dan kembali ke halaman masuk", async ({
    page,
  }) => {
    await page.goto("/login");
    await page.getByRole("status").filter({ hasText: "Memuat Eco Waste Corner UPJ" }).waitFor({ state: "detached" });

    await page.getByRole("button", { name: "Lupa kata sandi?" }).click();
    await expect(page.getByRole("heading", { name: "Lupa kata sandi" })).toBeVisible();

    await page.getByRole("button", { name: "Kirim tautan reset" }).click();
    await expect(page.getByText("Masukkan alamat email yang valid, misalnya nama@gmail.com.")).toBeVisible();
    await page.screenshot({ path: `${SHOT_DIR}/BB-11-lupa-sandi.png` });

    await page.getByRole("button", { name: "Kembali" }).click();
    await expect(page.getByRole("button", { name: "Masuk dengan Google" })).toBeVisible();
  });
});
