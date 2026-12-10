import type { InferenceSession } from "onnxruntime-web/wasm";
import { isBinCategory } from "@/lib/data/bins";
import { getFirebaseAuth, isFirebaseConfigured } from "@/lib/firebase/config";
import type { BinCategory, MlSuggestion } from "@/lib/types";

export const ML_MODEL_VERSION = "sampah-v3";
const MODEL_URL = `/models/${ML_MODEL_VERSION}.onnx`;
const LABELS_URL = `/models/${ML_MODEL_VERSION}.labels.json`;

export const SUGGEST_THRESHOLD = 0.6;

export const MISMATCH_THRESHOLD = 0.7;

export const MAX_BLOCKED_TRIES = 50;

export type BinVerdict = "match" | "mismatch" | "warn" | "unsure";

export interface GuessResult extends Omit<MlSuggestion, "accepted" | "blockedTries"> {
  source: "local" | "gemini";
  detectedItem?: string | null;
  reason?: string | null;
}

const GEMINI_MAX_SIDE_PX = 640;
const GEMINI_JPEG_QUALITY = 0.72;

const CLASS_TO_ITEM: Record<string, string> = {
  "botol-plastik": "botol-plastik",
  "plastik-bersih": "gelas-plastik",
  paper: "kardus-kertas",
  cardboard: "kardus-kertas",
};

const ORT_VERSION_FALLBACK = "1.31.1";

interface ModelLabels {
  classes: string[];
  bin_of?: Record<string, string>;
  preprocess: { resize_shorter_side: number; center_crop: number; mean: number[]; std: number[] };
}

interface LoadedModel {
  ort: typeof import("onnxruntime-web/wasm");
  session: InferenceSession;
  labels: ModelLabels;
  loadMs: number;
}

let loading: Promise<LoadedModel> | null = null;

/** Memuat runtime, model, dan labelnya sekali, lalu memakai ulang hasilnya untuk foto berikutnya. */
function loadModel(): Promise<LoadedModel> {
  if (!loading) {
    loading = (async () => {
      const start = performance.now();
      const ort = await import("onnxruntime-web/wasm");
      ort.env.wasm.wasmPaths = `https://cdn.jsdelivr.net/npm/onnxruntime-web@${ort.env.versions.web ?? ORT_VERSION_FALLBACK}/dist/`;
      const [labels, session] = await Promise.all([
        fetch(LABELS_URL).then((res) => {
          if (!res.ok) throw new Error(`Label model tidak bisa dimuat (${res.status})`);
          return res.json() as Promise<ModelLabels>;
        }),
        ort.InferenceSession.create(MODEL_URL, { executionProviders: ["wasm"] }),
      ]);
      return { ort, session, labels, loadMs: performance.now() - start };
    })().catch((error: unknown) => {
      loading = null;
      throw error;
    });
  }
  return loading;
}

/** Mengubah foto menjadi tensor sesuai labels.json: sisi pendek di-resize, center crop, normalisasi. */
async function toInput(model: LoadedModel, photo: Blob) {
  const { resize_shorter_side: shorter, center_crop: crop, mean, std } = model.labels.preprocess;
  const bitmap = await createImageBitmap(photo, { imageOrientation: "from-image" });
  try {
    const scale = shorter / Math.min(bitmap.width, bitmap.height);
    const width = Math.round(bitmap.width * scale);
    const height = Math.round(bitmap.height * scale);
    const canvas = document.createElement("canvas");
    canvas.width = crop;
    canvas.height = crop;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) throw new Error("Canvas tidak tersedia");
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(bitmap, (crop - width) / 2, (crop - height) / 2, width, height);
    const { data } = ctx.getImageData(0, 0, crop, crop);
    const pixels = crop * crop;
    const input = new Float32Array(3 * pixels);
    for (let i = 0; i < pixels; i++) {
      for (let c = 0; c < 3; c++) input[c * pixels + i] = (data[i * 4 + c] / 255 - mean[c]) / std[c];
    }
    return new model.ort.Tensor("float32", input, [1, 3, crop, crop]);
  } finally {
    bitmap.close();
  }
}

async function guessLocal(photo: Blob): Promise<GuessResult> {
  const model = await loadModel();
  const input = await toInput(model, photo);
  const start = performance.now();
  const output = await model.session.run({ [model.session.inputNames[0]]: input });
  const inferMs = performance.now() - start;
  const logits = output[model.session.outputNames[0]].data as Float32Array;

  let best = 0;
  for (let i = 1; i < logits.length; i++) if (logits[i] > logits[best]) best = i;
  let sum = 0;
  for (const value of logits) sum += Math.exp(value - logits[best]);
  const confidence = 1 / sum;

  const classId = model.labels.classes[best] ?? "tidak-dikenal";
  const itemId = CLASS_TO_ITEM[classId] ?? null;
  const bin = model.labels.bin_of?.[classId];
  const binId: BinCategory | null = isBinCategory(bin) ? bin : null;
  return {
    source: "local",
    classId,
    confidence: Math.round(confidence * 1000) / 1000,
    itemId,
    binId,
    suggested: itemId !== null && confidence >= SUGGEST_THRESHOLD,
    modelVersion: ML_MODEL_VERSION,
    loadMs: Math.round(model.loadMs),
    inferMs: Math.round(inferMs),
  };
}

/** Mengecilkan foto menjadi JPEG ringan sebelum dikirim ke API Gemini. */
async function prepareGeminiImage(photo: Blob): Promise<string> {
  const bitmap = await createImageBitmap(photo, { imageOrientation: "from-image" });
  try {
    const scale = Math.min(1, GEMINI_MAX_SIDE_PX / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas tidak tersedia");
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL("image/jpeg", GEMINI_JPEG_QUALITY);
    const comma = dataUrl.indexOf(",");
    if (comma < 0) throw new Error("Gagal membaca gambar JPEG");
    return dataUrl.slice(comma + 1);
  } finally {
    bitmap.close();
  }
}

async function guessWithGemini(photo: Blob, expectedBin?: BinCategory): Promise<GuessResult> {
  const start = performance.now();
  const [imageBase64, idToken] = await Promise.all([
    prepareGeminiImage(photo),
    isFirebaseConfigured ? getFirebaseAuth().currentUser?.getIdToken().catch(() => null) : Promise.resolve(null),
  ]);

  const response = await fetch("/api/classify-waste", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(idToken ? { Authorization: `Bearer ${idToken}` } : {}),
    },
    body: JSON.stringify({
      imageBase64,
      mimeType: "image/jpeg",
      ...(expectedBin ? { scannedBin: expectedBin } : {}),
    }),
    signal: AbortSignal.timeout(14_000),
  });
  if (!response.ok) {
    throw new Error(`Gemini API mengembalikan status ${response.status}`);
  }

  const data = (await response.json()) as {
    classId?: string;
    confidence?: number;
    itemId?: string | null;
    binId?: string | null;
    modelVersion?: string;
    detectedItem?: string | null;
    reason?: string | null;
  };
  const confidence = typeof data.confidence === "number" ? Math.round(data.confidence * 1000) / 1000 : 0;
  const itemId = typeof data.itemId === "string" ? data.itemId : null;
  const binId: BinCategory | null = isBinCategory(data.binId) ? data.binId : null;

  return {
    source: "gemini",
    classId: typeof data.classId === "string" && data.classId ? data.classId.slice(0, 32) : "lainnya",
    confidence,
    itemId,
    binId,
    suggested: itemId !== null && confidence >= SUGGEST_THRESHOLD,
    modelVersion: typeof data.modelVersion === "string" && data.modelVersion ? data.modelVersion.slice(0, 32) : "gemini-2.5-flash",
    loadMs: 0,
    inferMs: Math.round(performance.now() - start),
    detectedItem: typeof data.detectedItem === "string" ? data.detectedItem : null,
    reason: typeof data.reason === "string" ? data.reason : null,
  };
}

/**
 * Menebak jenis sampah di foto memakai model ONNX lokal dulu, lalu jatuh ke Gemini API bila model
 * lokal gagal dimuat, belum yakin (di bawah SUGGEST_THRESHOLD atau tanpa tong), atau hasilnya masih
 * meragukan terhadap tong yang dipindai (`expectedBin`).
 */
export async function guessWasteItem(photo: Blob, expectedBin?: BinCategory): Promise<GuessResult> {
  let local: GuessResult | null = null;
  let localError: unknown = null;

  try {
    local = await guessLocal(photo);
    const localConfidentMatch =
      local.binId !== null &&
      local.confidence >= SUGGEST_THRESHOLD &&
      (!expectedBin || local.binId === expectedBin || local.confidence >= MISMATCH_THRESHOLD);
    if (localConfidentMatch) {
      return local;
    }
  } catch (err) {
    localError = err;
  }

  try {
    return await guessWithGemini(photo, expectedBin);
  } catch (geminiError) {
    if (local) return local;
    throw localError ?? geminiError;
  }
}

/** Menilai tebakan terhadap tong yang dipindai: sesuai, tidak sesuai (kena penalti bila dikirim), sekadar pengingat, atau belum yakin. */
export function binVerdict(result: Pick<MlSuggestion, "binId" | "confidence">, category: BinCategory): BinVerdict {
  if (!result.binId) return "unsure";
  if (result.binId === category) return result.confidence >= SUGGEST_THRESHOLD ? "match" : "unsure";
  if (result.confidence >= MISMATCH_THRESHOLD) return "mismatch";
  return result.confidence >= SUGGEST_THRESHOLD ? "warn" : "unsure";
}
