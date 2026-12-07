import { expect, test } from "@playwright/test";

test.describe("Black-Box: Endpoint /api/classify-waste", () => {
  test("BB-12: Menolak GET dengan status 405 Method Not Allowed", async ({ request }) => {
    const res = await request.get("/api/classify-waste");
    expect(res.status()).toBe(405);
  });

  test("BB-13: POST tanpa token atau tanpa GEMINI_API_KEY menolak dengan 401 atau 503 (bukan 500)", async ({
    request,
  }) => {
    const res = await request.post("/api/classify-waste", {
      data: { imageBase64: "AQID", mimeType: "image/jpeg", scannedBin: "organik" },
    });
    expect([401, 503]).toContain(res.status());
  });
});
