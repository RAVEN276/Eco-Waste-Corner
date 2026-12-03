import { NextResponse } from "next/server";
import { BINS, BIN_LIST, isBinCategory } from "@/lib/data/bins";
import { SCAN_ITEMS, findWasteItem } from "@/lib/data/items";

const DEFAULT_GEMINI_MODEL = "gemini-2.5-flash";
const MAX_BASE64_LENGTH = 600_000;
const ALLOWED_MIMES = new Set(["image/jpeg", "image/png", "image/webp"]);

interface ClassifyRequestBody {
  imageBase64?: unknown;
  mimeType?: unknown;
  scannedBin?: unknown;
}

interface GeminiJsonOutput {
  detectedItem?: unknown;
  binId?: unknown;
  itemId?: unknown;
  confidence?: unknown;
  reason?: unknown;
}

function buildPrompt(scannedBin: keyof typeof BINS | null): string {
  const binsText = BIN_LIST.map(
    (bin) => `- ${bin.id} (${bin.label}): ${bin.short}. Cocok: ${bin.accepts.join(", ")}. Hindari: ${bin.avoid.join(", ")}.`,
  ).join("\n");

  const itemsText = SCAN_ITEMS.map((item) => `- ${item.id}: ${item.label} (tong ${item.category})`).join("\n");
  const targetNote = scannedBin
    ? [
        "",
        `Tong QR yang dipindai pengguna saat ini: ${scannedBin} (${BINS[scannedBin].label}).`,
        `Fokus pemeriksaan: pastikan apakah sampah di foto benar-benar sesuai masuk tong ${BINS[scannedBin].label} atau justru masuk tong lain.`,
        `- Jika sampah di foto sesuai untuk tong ${BINS[scannedBin].label}, isi binId = "${scannedBin}" dan jelaskan di reason mengapa sampah tersebut cocok masuk tong ${BINS[scannedBin].label}.`,
        `- Jika sampah di foto ternyata lebih tepat masuk tong lain, isi binId dengan tong yang sebenarnya (jangan dipaksakan ke "${scannedBin}"), dan jelaskan di reason mengapa sampah itu bukan untuk tong ${BINS[scannedBin].label}.`,
      ].join("\n")
    : "";

  return [
    "Analisis foto sampah untuk sistem pemilahan Eco Waste Corner kampus UPJ.",
    "Tugasmu mengenali objek sampah utama di foto, lalu memetakannya ke kategori tong dan daftar barang yang tersedia.",
    "",
    "Kategori tong:",
    binsText,
    "- none: bukan sampah, foto terlalu gelap/buram, atau barang yang tidak masuk 3 tong (misal kaca, logam, elektronik, baterai).",
    targetNote,
    "",
    "Daftar itemId yang valid (pilih salah satu jika cocok, atau 'none' jika tidak ada yang pas):",
    itemsText,
    "",
    "Aturan tambahan:",
    "- Jika gelas/cup plastik minuman sekali pakai bersih atau hampir bersih, pilih gelas-plastik.",
    "- Jika wadah/kemasan plastik kotor berminyak, bungkus snack/sachet multilayer, tisu bekas, atau masker, masuk residu.",
    "- Kembalikan JSON sesuai skema. Tulis detectedItem dan reason dalam bahasa Indonesia singkat tanpa tanda pisah em dash.",
  ].join("\n");
}

async function verifyFirebaseToken(authHeader: string | null, firebaseApiKey: string): Promise<boolean> {
  if (!authHeader?.startsWith("Bearer ")) return false;
  const idToken = authHeader.slice(7).trim();
  if (!idToken) return false;
  try {
    const res = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(firebaseApiKey)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ idToken }),
        signal: AbortSignal.timeout(5000),
      },
    );
    if (!res.ok) return false;
    const data = (await res.json()) as { users?: unknown[] };
    return Array.isArray(data.users) && data.users.length > 0;
  } catch {
    return false;
  }
}

export async function POST(request: Request) {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    return NextResponse.json({ error: "Gemini API belum dikonfigurasi." }, { status: 503 });
  }

  const firebaseApiKey = process.env.NEXT_PUBLIC_FIREBASE_API_KEY?.trim();
  if (firebaseApiKey) {
    const valid = await verifyFirebaseToken(request.headers.get("authorization"), firebaseApiKey);
    if (!valid) {
      return NextResponse.json({ error: "Autentikasi diperlukan untuk menganalisis foto." }, { status: 401 });
    }
  }

  let body: ClassifyRequestBody;
  try {
    body = (await request.json()) as ClassifyRequestBody;
  } catch {
    return NextResponse.json({ error: "Format permintaan tidak valid." }, { status: 400 });
  }

  const imageBase64 = typeof body.imageBase64 === "string" ? body.imageBase64.trim() : "";
  const mimeType = typeof body.mimeType === "string" ? body.mimeType.trim() : "image/jpeg";
  const scannedBin = isBinCategory(body.scannedBin) ? body.scannedBin : null;
  if (!imageBase64 || imageBase64.length > MAX_BASE64_LENGTH || !/^[A-Za-z0-9+/=]+$/.test(imageBase64)) {
    return NextResponse.json({ error: "Data foto tidak valid atau terlalu besar." }, { status: 400 });
  }
  if (!ALLOWED_MIMES.has(mimeType)) {
    return NextResponse.json({ error: "Format foto tidak didukung." }, { status: 400 });
  }

  const model = (process.env.GEMINI_MODEL?.trim() || DEFAULT_GEMINI_MODEL).slice(0, 32);
  const itemEnum = [...SCAN_ITEMS.map((item) => item.id), "none"];

  try {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": apiKey,
        },
        body: JSON.stringify({
          contents: [
            {
              parts: [
                { text: buildPrompt(scannedBin) },
                { inlineData: { mimeType, data: imageBase64 } },
              ],
            },
          ],
          generationConfig: {
            temperature: 0.1,
            responseMimeType: "application/json",
            responseSchema: {
              type: "OBJECT",
              properties: {
                detectedItem: { type: "STRING" },
                binId: { type: "STRING", enum: [...Object.keys(BINS), "none"] },
                itemId: { type: "STRING", enum: itemEnum },
                confidence: { type: "NUMBER" },
                reason: { type: "STRING" },
              },
              required: ["detectedItem", "binId", "itemId", "confidence", "reason"],
            },
          },
        }),
        signal: AbortSignal.timeout(12_000),
      },
    );

    if (!response.ok) {
      return NextResponse.json({ error: "Layanan Gemini gagal memproses foto." }, { status: 502 });
    }

    const data = (await response.json()) as {
      candidates?: { content?: { parts?: { text?: string }[] } }[];
    };
    const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text ?? "";
    if (!rawText) {
      return NextResponse.json({ error: "Respons Gemini kosong." }, { status: 502 });
    }

    const parsed = JSON.parse(rawText) as GeminiJsonOutput;
    const matchedItem =
      typeof parsed.itemId === "string" && parsed.itemId !== "none" ? findWasteItem(parsed.itemId) : undefined;
    const rawBin = isBinCategory(parsed.binId) ? parsed.binId : null;
    const binId = matchedItem ? matchedItem.category : rawBin;
    const itemId = matchedItem ? matchedItem.id : null;
    const rawConf = typeof parsed.confidence === "number" && Number.isFinite(parsed.confidence) ? parsed.confidence : 0;
    const confidence = Math.round(Math.min(1, Math.max(0, rawConf)) * 1000) / 1000;
    const classId = (itemId ?? binId ?? "lainnya").slice(0, 32);
    const detectedItem =
      typeof parsed.detectedItem === "string" ? parsed.detectedItem.replace(/—/g, ",").trim().slice(0, 80) : null;
    const reason = typeof parsed.reason === "string" ? parsed.reason.replace(/—/g, ",").trim().slice(0, 220) : null;

    return NextResponse.json({
      classId,
      confidence,
      itemId,
      binId,
      modelVersion: model,
      detectedItem: detectedItem || null,
      reason: reason || null,
    });
  } catch {
    return NextResponse.json({ error: "Analisis Gemini melebihi batas waktu atau gagal." }, { status: 502 });
  }
}
