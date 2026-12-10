import {
  collection,
  deleteDoc,
  doc,
  documentId,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  startAfter,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
  type DocumentData,
  type QueryDocumentSnapshot,
  type Unsubscribe,
} from "firebase/firestore";
import { isAdminEmail } from "@/lib/admin";
import { getDb, getFirebaseAuth } from "@/lib/firebase/config";
import { compressPhoto, hashFile } from "@/lib/photo";
import { BIN_LIST, isBinCategory } from "@/lib/data/bins";
import {
  DEFAULT_WASTE_CATALOG,
  isBuiltInWasteItem,
  isValidCategory,
  mergeWasteCatalog,
  slugifyWasteId,
  type StoredWasteItemDoc,
} from "@/lib/data/catalog";
import { findWasteItem } from "@/lib/data/items";
import { binVerdict } from "@/lib/ml/classify";
import { DEFAULT_QUIZ_BANK, QUESTIONS_PER_SCAN } from "@/lib/data/quiz";
import seed from "@/lib/data/seed.json";
import {
  COOLDOWN_MS,
  INSTANT_REVIEWER,
  PENALTY_COOLDOWN_MS,
  applyToBalance,
  calculateScore,
  exchangeQuote,
  isCoolingDown,
  isPenaltyBlocked,
  type ScoreBreakdown,
} from "@/lib/scoring";
import type {
  BinCategory,
  CampusLocation,
  DataSource,
  ExchangeRecord,
  MlSuggestion,
  QuizAnswerRecord,
  QuizQuestion,
  ReviewDecision,
  ScanRecord,
  ScanReview,
  UserProfile,
  WasteCatalogInput,
  WasteCatalogItem,
} from "@/lib/types";

export const DEFAULT_LOCATIONS = seed.locations as CampusLocation[];

function toMillis(value: unknown): number | null {
  if (value instanceof Timestamp) return value.toMillis();
  if (typeof value === "number") return value;
  return null;
}

function mapUser(uid: string, data: DocumentData): UserProfile {
  return {
    uid,
    email: String(data.email ?? ""),
    nama: String(data.nama ?? ""),
    prodi: String(data.prodi ?? ""),
    poin: Number(data.poin ?? 0),
    poinJSDP: Number(data.poinJSDP ?? 0),
    totalScan: Number(data.totalScan ?? 0),
    cooldownUntil: toMillis(data.cooldownUntil),
    penaltyUntil: toMillis(data.penaltyUntil),
    penaltyNote: typeof data.penaltyNote === "string" && data.penaltyNote.trim() !== "" ? data.penaltyNote : null,
    penaltyUpdatedAt: toMillis(data.penaltyUpdatedAt),
    penaltyUpdatedBy: typeof data.penaltyUpdatedBy === "string" ? data.penaltyUpdatedBy : null,
    disabled: Boolean(data.disabled),
    disabledReason: typeof data.disabledReason === "string" && data.disabledReason.trim() !== "" ? data.disabledReason : null,
    disabledAt: toMillis(data.disabledAt),
    createdAt: toMillis(data.createdAt),
  };
}

/** Jawaban per soal. Entri yang bentuknya salah dilewati, dan tanpa satu pun yang valid hasilnya null. */
function mapQuizAnswers(raw: unknown): QuizAnswerRecord[] | null {
  if (!Array.isArray(raw)) return null;
  const answers: QuizAnswerRecord[] = [];
  for (const item of raw) {
    if (item === null || typeof item !== "object") continue;
    const a = item as Record<string, unknown>;
    answers.push({
      questionId: String(a.questionId ?? ""),
      question: String(a.question ?? ""),
      chosen: String(a.chosen ?? ""),
      correct: String(a.correct ?? ""),
      isCorrect: Boolean(a.isCorrect),
    });
  }
  return answers.length > 0 ? answers : null;
}

function mapReview(raw: unknown): ScanReview | null {
  if (raw === null || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  if (r.status !== "approved" && r.status !== "rejected") return null;
  return {
    status: r.status,
    note: String(r.note ?? ""),
    reviewedBy: String(r.reviewedBy ?? ""),
    reviewedAt: toMillis(r.reviewedAt),
  };
}

function mapScan(id: string, data: DocumentData): ScanRecord {
  return {
    scanId: id,
    userId: String(data.userId ?? ""),
    categoryBin: data.categoryBin as BinCategory,
    location: String(data.location ?? ""),
    locationName: String(data.locationName ?? ""),
    photoUrl: String(data.photoUrl ?? ""),
    photoHash: String(data.photoHash ?? ""),
    itemType: String(data.itemType ?? ""),
    quizAnswered: Boolean(data.quizAnswered),
    quizCorrect: Number(data.quizCorrect ?? 0),
    quizTotal: Number(data.quizTotal ?? 0),
    pointsEarned: Number(data.pointsEarned ?? 0),
    status: data.status ?? "unverified",
    penaltyReason: data.penaltyReason ?? null,
    timestamp: toMillis(data.timestamp) ?? 0,
    mlSuggestion: mapMlSuggestion(data.mlSuggestion),
    quizAnswers: mapQuizAnswers(data.quizAnswers),
    review: mapReview(data.review),
  };
}

function mapMlSuggestion(value: unknown): MlSuggestion | null {
  if (!value || typeof value !== "object") return null;
  const data = value as Record<string, unknown>;
  return {
    classId: String(data.classId ?? ""),
    confidence: Number(data.confidence ?? 0),
    itemId: typeof data.itemId === "string" ? data.itemId : null,
    binId: isBinCategory(data.binId) ? data.binId : null,
    suggested: Boolean(data.suggested),
    accepted: Boolean(data.accepted),
    modelVersion: String(data.modelVersion ?? ""),
    loadMs: Number(data.loadMs ?? 0),
    inferMs: Number(data.inferMs ?? 0),
    blockedTries: Number(data.blockedTries ?? 0),
  };
}
function mapExchange(id: string, data: DocumentData): ExchangeRecord {
  return {
    exchangeId: id,
    userId: String(data.userId ?? ""),
    poinSpent: Number(data.poinSpent ?? 0),
    jsdpGained: Number(data.jsdpGained ?? 0),
    timestamp: toMillis(data.timestamp) ?? 0,
  };
}

function mapLocation(id: string, data: DocumentData): CampusLocation {
  return {
    locationId: id,
    name: String(data.name ?? id),
    coordinates: {
      x: Number(data.coordinates?.x ?? 50),
      y: Number(data.coordinates?.y ?? 50),
    },
    imageUrl: String(data.imageUrl ?? ""),
    description: String(data.description ?? ""),
    routeSteps: Array.isArray(data.routeSteps) ? data.routeSteps.map(String) : [],
  };
}

/* ---------------------------------- users --------------------------------- */

export async function ensureUserProfile(identity: {
  uid: string;
  email: string;
  displayName: string | null;
}): Promise<void> {
  const ref = doc(getDb(), "users", identity.uid);
  const snap = await getDoc(ref);
  if (snap.exists()) return;
  await setDoc(ref, {
    uid: identity.uid,
    email: identity.email,
    nama: identity.displayName ?? identity.email.split("@")[0],
    prodi: "",
    poin: 0,
    poinJSDP: 0,
    totalScan: 0,
    cooldownUntil: null,
    penaltyUntil: null,
    disabled: false,
    createdAt: serverTimestamp(),
  });
}

export function subscribeUser(
  uid: string,
  onData: (profile: UserProfile | null) => void,
  onError: (error: unknown) => void,
): Unsubscribe {
  return onSnapshot(
    doc(getDb(), "users", uid),
    { includeMetadataChanges: false },
    (snap) =>
      onData(snap.exists() ? mapUser(uid, snap.data({ serverTimestamps: "estimate" })) : null),
    onError,
  );
}

export async function updateProfile(
  uid: string,
  values: { nama: string; prodi: string },
): Promise<void> {
  await updateDoc(doc(getDb(), "users", uid), {
    nama: values.nama.trim(),
    prodi: values.prodi.trim(),
  });
}

/* ---------------------------------- scans --------------------------------- */

export function subscribeScans(
  uid: string,
  onData: (scans: ScanRecord[]) => void,
  onError: (error: unknown) => void,
): Unsubscribe {
  // Sorted on the client so no composite index is needed.
  return onSnapshot(
    query(collection(getDb(), "scans"), where("userId", "==", uid)),
    (snap) => {
      const scans = snap.docs
        .map((d) => mapScan(d.id, d.data({ serverTimestamps: "estimate" })))
        .sort((a, b) => b.timestamp - a.timestamp);
      onData(scans);
    },
    onError,
  );
}

/** Returns the stored proof photo as a data URL, or null when none was kept. */
export async function fetchScanPhoto(scanId: string): Promise<string | null> {
  const snap = await getDoc(doc(getDb(), "scanPhotos", scanId));
  if (!snap.exists()) return null;
  const dataUrl = snap.data().dataUrl;
  return typeof dataUrl === "string" && dataUrl.startsWith("data:image/") ? dataUrl : null;
}

/* ----------------------------- admin: tinjauan scan ----------------------------- */

export const ADMIN_PAGE_SIZE = 50;

export interface AdminScanPage {
  scans: ScanRecord[];
  /** Penanda untuk halaman berikutnya, dipakai sebagai argumen `fetchAdminScans`. */
  cursor: QueryDocumentSnapshot | null;
  hasMore: boolean;
}

/**
 * Scan semua pengguna, terbaru dulu, satu halaman per panggilan. Hanya akun admin yang diizinkan
 * aturan Firestore. Foto tidak ikut dimuat: ukurannya besar, jadi diambil satu per satu lewat `fetchScanPhoto`.
 */
export async function fetchAdminScans(after: QueryDocumentSnapshot | null): Promise<AdminScanPage> {
  const scans = collection(getDb(), "scans");
  const snap = await getDocs(
    after
      ? query(scans, orderBy("timestamp", "desc"), startAfter(after), limit(ADMIN_PAGE_SIZE))
      : query(scans, orderBy("timestamp", "desc"), limit(ADMIN_PAGE_SIZE)),
  );
  assertReachable(snap);
  return {
    scans: snap.docs.map((d) => mapScan(d.id, d.data({ serverTimestamps: "estimate" }))),
    cursor: snap.docs[snap.docs.length - 1] ?? after,
    hasMore: snap.docs.length === ADMIN_PAGE_SIZE,
  };
}

const IN_QUERY_LIMIT = 30;

/** Profil beberapa pengguna sekaligus, untuk menampilkan nama di daftar scan. Yang tidak ditemukan tidak ikut. */
export async function fetchUsersByIds(uids: string[]): Promise<Map<string, UserProfile>> {
  const users = new Map<string, UserProfile>();
  if (uids.length === 0) return users;
  const db = getDb();
  const chunks: string[][] = [];
  for (let i = 0; i < uids.length; i += IN_QUERY_LIMIT) {
    chunks.push(uids.slice(i, i + IN_QUERY_LIMIT));
  }
  const snaps = await Promise.all(
    chunks.map((chunk) => getDocs(query(collection(db, "users"), where(documentId(), "in", chunk)))),
  );
  for (const snap of snaps) {
    snap.forEach((d) => users.set(d.id, mapUser(d.id, d.data())));
  }
  return users;
}

/**
 * Menyimpan keputusan admin pada satu scan sekaligus memperbarui saldo poin dan `totalScan`
 * pengguna dalam satu transaksi. Poin positif dari scan baru masuk ke saldo saat `approved`;
 * jika `rejected`, pengguna tidak mendapat poin tersebut (atau ditarik kembali bila sebelumnya
 * pernah disetujui). Scan penalti tidak berubah poinnya saat ditinjau.
 */
export async function saveScanReview(
  scanId: string,
  decision: ReviewDecision,
  note: string,
): Promise<ScanReview> {
  const email = getFirebaseAuth().currentUser?.email;
  if (!email) throw new Error("Sesi login tidak ditemukan. Masuk lagi lalu coba lagi.");
  const trimmed = note.trim();
  const db = getDb();
  const scanRef = doc(db, "scans", scanId);

  await runTransaction(db, async (tx) => {
    const scanSnap = await tx.get(scanRef);
    if (!scanSnap.exists()) throw new Error("Data scan tidak ditemukan.");
    const scan = mapScan(scanSnap.id, scanSnap.data());
    const userRef = doc(db, "users", scan.userId);
    const userSnap = await tx.get(userRef);
    if (!userSnap.exists()) throw new Error("Profil pengguna tidak ditemukan.");
    const profile = mapUser(scan.userId, userSnap.data());

    const wasApproved = scan.review?.status === "approved";
    const willBeApproved = decision === "approved";
    const countsAsValidScan = scan.status !== "penalized";

    let nextPoin = profile.poin;
    let nextTotalScan = profile.totalScan;

    if (!wasApproved && willBeApproved) {
      if (scan.pointsEarned > 0) nextPoin = profile.poin + scan.pointsEarned;
      if (countsAsValidScan) nextTotalScan = profile.totalScan + 1;
    } else if (wasApproved && !willBeApproved) {
      if (scan.pointsEarned > 0) nextPoin = Math.max(0, profile.poin - scan.pointsEarned);
      if (countsAsValidScan) nextTotalScan = Math.max(0, profile.totalScan - 1);
    }

    tx.update(scanRef, {
      review: { status: decision, note: trimmed, reviewedBy: email, reviewedAt: serverTimestamp() },
    });

    if (nextPoin !== profile.poin || nextTotalScan !== profile.totalScan) {
      tx.update(userRef, { poin: nextPoin, totalScan: nextTotalScan });
    }
  });

  return { status: decision, note: trimmed, reviewedBy: email, reviewedAt: Date.now() };
}

/** Menghapus scan beserta foto buktinya. Jika scan sebelumnya disetujui, poin dan hitungan scan pengguna dikurangi kembali. */
export async function deleteAdminScan(scanId: string): Promise<{ uid: string; wasApproved: boolean }> {
  const db = getDb();
  const scanRef = doc(db, "scans", scanId);
  const photoRef = doc(db, "scanPhotos", scanId);

  return runTransaction(db, async (tx) => {
    const scanSnap = await tx.get(scanRef);
    if (!scanSnap.exists()) throw new Error("Data scan tidak ditemukan.");
    const scan = mapScan(scanSnap.id, scanSnap.data());
    const wasApproved = scan.review?.status === "approved";

    if (wasApproved) {
      const userRef = doc(db, "users", scan.userId);
      const userSnap = await tx.get(userRef);
      if (userSnap.exists()) {
        const profile = mapUser(scan.userId, userSnap.data());
        const nextPoin = scan.pointsEarned > 0 ? Math.max(0, profile.poin - scan.pointsEarned) : profile.poin;
        const nextTotalScan = scan.status !== "penalized" ? Math.max(0, profile.totalScan - 1) : profile.totalScan;
        if (nextPoin !== profile.poin || nextTotalScan !== profile.totalScan) {
          tx.update(userRef, { poin: nextPoin, totalScan: nextTotalScan });
        }
      }
    }

    tx.delete(scanRef);
    tx.delete(photoRef);
    return { uid: scan.userId, wasApproved };
  });
}

/* -------------------------- admin: kelola pengguna -------------------------- */

const ADMIN_USERS_LIMIT = 200;
const BATCH_DELETE_CHUNK = 400;

export async function fetchAdminUsers(): Promise<UserProfile[]> {
  const snap = await getDocs(query(collection(getDb(), "users"), limit(ADMIN_USERS_LIMIT)));
  assertReachable(snap);
  return snap.docs
    .map((d) => mapUser(d.id, d.data({ serverTimestamps: "estimate" })))
    .sort((a, b) => (b.createdAt ?? 0) - (a.createdAt ?? 0) || a.nama.localeCompare(b.nama, "id"));
}

/** Menambah atau mengurangi poin pengguna secara aman (saldo tidak boleh kurang dari 0). */
export async function adjustUserPoints(uid: string, delta: number): Promise<number> {
  const step = Math.trunc(delta);
  if (!Number.isFinite(step) || step === 0) throw new Error("Masukkan jumlah perubahan poin lebih dari 0.");
  const db = getDb();
  const userRef = doc(db, "users", uid);

  return runTransaction(db, async (tx) => {
    const snap = await tx.get(userRef);
    if (!snap.exists()) throw new Error("Profil pengguna tidak ditemukan.");
    const profile = mapUser(uid, snap.data());
    const nextPoin = Math.max(0, profile.poin + step);
    tx.update(userRef, { poin: nextPoin });
    return nextPoin;
  });
}

export type PenaltyCooldownUpdate =
  | { mode: "add"; minutes: number; note: string }
  | { mode: "clear" };

/** Menambah waktu penalti beserta catatan untuk pengguna, atau membebaskan penalti yang berjalan. */
export async function setUserPenaltyCooldown(
  uid: string,
  action: PenaltyCooldownUpdate,
): Promise<{
  cooldownUntil: number | null;
  penaltyUntil: number | null;
  penaltyNote: string | null;
  penaltyUpdatedAt: number | null;
  penaltyUpdatedBy: string | null;
}> {
  const email = getFirebaseAuth().currentUser?.email;
  if (!email) throw new Error("Sesi login tidak ditemukan. Masuk lagi lalu coba lagi.");

  const db = getDb();
  const userRef = doc(db, "users", uid);

  if (action.mode === "clear") {
    await updateDoc(userRef, {
      cooldownUntil: null,
      penaltyUntil: null,
      penaltyNote: null,
      penaltyUpdatedAt: serverTimestamp(),
      penaltyUpdatedBy: email,
    });
    return {
      cooldownUntil: null,
      penaltyUntil: null,
      penaltyNote: null,
      penaltyUpdatedAt: Date.now(),
      penaltyUpdatedBy: email,
    };
  }

  const minutes = Math.trunc(action.minutes);
  const trimmedNote = action.note.trim();
  if (!Number.isFinite(minutes) || minutes < 1 || minutes > 1440) {
    throw new Error("Durasi penalti harus antara 1 sampai 1440 menit.");
  }
  if (!trimmedNote) {
    throw new Error("Tulis catatan penalti agar pengguna mengetahui alasannya.");
  }
  if (trimmedNote.length > 500) {
    throw new Error("Catatan penalti maksimal 500 karakter.");
  }

  const target = await runTransaction(db, async (tx) => {
    const snap = await tx.get(userRef);
    if (!snap.exists()) throw new Error("Profil pengguna tidak ditemukan.");
    const profile = mapUser(uid, snap.data());
    const now = Date.now();
    const existingPenalty =
      profile.penaltyUntil !== undefined && profile.penaltyUntil !== null
        ? profile.penaltyUntil
        : profile.penaltyNote
          ? profile.cooldownUntil
          : null;
    const base = existingPenalty !== null && existingPenalty > now ? existingPenalty : now;
    const nextPenaltyUntil = base + minutes * 60_000;
    const nextCooldownUntil = Math.max(profile.cooldownUntil ?? 0, nextPenaltyUntil);
    tx.update(userRef, {
      cooldownUntil: Timestamp.fromMillis(nextCooldownUntil),
      penaltyUntil: Timestamp.fromMillis(nextPenaltyUntil),
      penaltyNote: trimmedNote,
      penaltyUpdatedAt: serverTimestamp(),
      penaltyUpdatedBy: email,
    });
    return { nextCooldownUntil, nextPenaltyUntil };
  });

  return {
    cooldownUntil: target.nextCooldownUntil,
    penaltyUntil: target.nextPenaltyUntil,
    penaltyNote: trimmedNote,
    penaltyUpdatedAt: Date.now(),
    penaltyUpdatedBy: email,
  };
}

/** Menonaktifkan atau mengaktifkan kembali akun pengguna. Akun admin tidak dapat dinonaktifkan dari konsol ini. */
export async function setUserDisabled(
  uid: string,
  disabled: boolean,
  reason: string,
): Promise<{ disabled: boolean; disabledReason: string | null; disabledAt: number | null }> {
  const trimmed = reason.trim();
  if (trimmed.length > 300) throw new Error("Alasan penonaktifan maksimal 300 karakter.");

  const db = getDb();
  const userRef = doc(db, "users", uid);
  const snap = await getDoc(userRef);
  if (!snap.exists()) throw new Error("Profil pengguna tidak ditemukan.");
  const profile = mapUser(uid, snap.data());
  if (isAdminEmail(profile.email)) {
    throw new Error("Akun admin tidak dapat dinonaktifkan.");
  }

  await updateDoc(userRef, {
    disabled,
    disabledReason: disabled ? trimmed || null : null,
    disabledAt: disabled ? serverTimestamp() : null,
  });

  return {
    disabled,
    disabledReason: disabled ? trimmed || null : null,
    disabledAt: disabled ? Date.now() : null,
  };
}

/** Menghapus dokumen profil pengguna beserta seluruh scan, foto bukti, dan penukaran miliknya di Firestore. */
export async function deleteUserAccount(uid: string): Promise<void> {
  const db = getDb();
  const userRef = doc(db, "users", uid);
  const userSnap = await getDoc(userRef);
  if (!userSnap.exists()) throw new Error("Profil pengguna tidak ditemukan.");
  const profile = mapUser(uid, userSnap.data());
  if (isAdminEmail(profile.email)) {
    throw new Error("Akun admin tidak dapat dihapus.");
  }

  const [scansSnap, photosSnap, exchangesSnap] = await Promise.all([
    getDocs(query(collection(db, "scans"), where("userId", "==", uid))),
    getDocs(query(collection(db, "scanPhotos"), where("userId", "==", uid))),
    getDocs(query(collection(db, "exchanges"), where("userId", "==", uid))),
  ]);

  const refs = new Map<string, ReturnType<typeof doc>>();
  for (const d of scansSnap.docs) {
    refs.set(d.ref.path, d.ref);
    const fallbackPhotoRef = doc(db, "scanPhotos", d.id);
    refs.set(fallbackPhotoRef.path, fallbackPhotoRef);
  }
  for (const d of photosSnap.docs) refs.set(d.ref.path, d.ref);
  for (const d of exchangesSnap.docs) refs.set(d.ref.path, d.ref);
  refs.set(userRef.path, userRef);

  const list = [...refs.values()];
  for (let i = 0; i < list.length; i += BATCH_DELETE_CHUNK) {
    const batch = writeBatch(db);
    for (const ref of list.slice(i, i + BATCH_DELETE_CHUNK)) {
      batch.delete(ref);
    }
    await batch.commit();
  }
}

async function photoHashExists(uid: string, hash: string): Promise<boolean> {
  const snap = await getDocs(
    query(
      collection(getDb(), "scans"),
      where("userId", "==", uid),
      where("photoHash", "==", hash),
      limit(1),
    ),
  );
  return !snap.empty;
}

export interface SubmitScanInput {
  uid: string;
  category: BinCategory;
  locationId: string;
  locationName: string;
  itemId: string;
  quizCorrect: number;
  quizTotal: number;
  /** Jawaban per soal, supaya admin bisa memeriksanya. Dilaporkan klien, jadi bukan bukti. */
  quizAnswers: QuizAnswerRecord[];
  photo: File | null;
  mlSuggestion: MlSuggestion | null;
}

export interface SubmitScanResult {
  scanId: string;
  breakdown: ScoreBreakdown;
  /** Immediate point delta applied to balance (positive on instant scan, negative on penalty, 0 while waiting for admin approval). */
  applied: number;
  /** Original positive points recorded on the scan when waiting for admin approval (0 on instant or penalized scan). */
  pendingPoints: number;
  /** True when points were immediately credited without waiting for admin review. */
  instant: boolean;
  balance: number;
  cooldownUntil: number | null;
  penaltyUntil: number | null;
}

export async function submitScan(input: SubmitScanInput): Promise<SubmitScanResult> {
  const db = getDb();
  const item = findWasteItem(input.itemId);
  if (!item) throw new Error("Jenis sampah tidak dikenali. Pilih salah satu dari daftar.");

  let photoHash = "";
  let duplicatePhoto = false;
  if (input.photo) {
    photoHash = await hashFile(input.photo);
    duplicatePhoto = await photoHashExists(input.uid, photoHash);
  }

  const breakdown = calculateScore({
    category: input.category,
    quizCorrect: input.quizCorrect,
    quizTotal: input.quizTotal,
    hasPhoto: Boolean(input.photo),
    itemMatchesBin: item.category === input.category,
    photoMatchesBin: !(
      input.photo &&
      input.mlSuggestion &&
      binVerdict(input.mlSuggestion, input.category) === "mismatch"
    ),
    duplicatePhoto,
  });

  const scanRef = doc(collection(db, "scans"));
  const photoRef = doc(db, "scanPhotos", scanRef.id);
  // A duplicate photo is not stored again: the earlier scan already holds it.
  const photoData = input.photo && !duplicatePhoto ? await compressPhoto(input.photo) : "";
  // `photoUrl` holds the Firestore path of the stored photo, not a download URL.
  const photoUrl = photoData ? photoRef.path : "";

  const userRef = doc(db, "users", input.uid);

  return runTransaction(db, async (tx) => {
    const userSnap = await tx.get(userRef);
    if (!userSnap.exists()) throw new Error("Profil tidak ditemukan. Muat ulang halaman.");
    const profile = mapUser(input.uid, userSnap.data());

    const now = Date.now();
    if (isPenaltyBlocked(profile, now)) {
      throw new Error("Akunmu sedang dalam jeda blokir penalti. Tunggu hingga hitung mundur selesai.");
    }

    const isPenalized = breakdown.status === "penalized";
    const canInstant = !isPenalized && !isCoolingDown(profile.cooldownUntil, now) && breakdown.status === "verified";

    let balance = profile.poin;
    let applied = 0;
    let pendingPoints = 0;
    let pointsRecorded = breakdown.net;
    let nextTotalScan = profile.totalScan;
    let nextCooldownUntil: number | null = profile.cooldownUntil;
    let nextPenaltyUntil: number | null = profile.penaltyUntil ?? null;

    if (isPenalized) {
      const deduction = applyToBalance(profile.poin, breakdown.net);
      balance = deduction.balance;
      applied = deduction.applied;
      pointsRecorded = deduction.applied;
      nextPenaltyUntil = Math.max(profile.penaltyUntil ?? 0, now + PENALTY_COOLDOWN_MS);
      nextCooldownUntil = Math.max(profile.cooldownUntil ?? 0, nextPenaltyUntil);
    } else if (canInstant) {
      balance = profile.poin + breakdown.earned;
      applied = breakdown.earned;
      pendingPoints = 0;
      pointsRecorded = breakdown.earned;
      nextTotalScan = profile.totalScan + 1;
      nextCooldownUntil = now + COOLDOWN_MS;
    } else {
      pendingPoints = breakdown.net;
      pointsRecorded = breakdown.net;
    }

    tx.set(scanRef, {
      scanId: scanRef.id,
      userId: input.uid,
      categoryBin: input.category,
      location: input.locationId,
      locationName: input.locationName,
      photoUrl,
      photoHash,
      itemType: item.id,
      quizAnswered: true,
      quizCorrect: input.quizCorrect,
      quizTotal: input.quizTotal,
      quizAnswers: input.quizAnswers,
      pointsEarned: pointsRecorded,
      status: breakdown.status,
      penaltyReason: breakdown.penalty,
      timestamp: serverTimestamp(),
      mlSuggestion: input.mlSuggestion,
      ...(canInstant
        ? {
            review: {
              status: "approved",
              note: "Disetujui otomatis (scan instan).",
              reviewedBy: INSTANT_REVIEWER,
              reviewedAt: serverTimestamp(),
            },
          }
        : {}),
    });

    if (photoData) {
      tx.set(photoRef, {
        scanId: scanRef.id,
        userId: input.uid,
        mime: "image/jpeg",
        dataUrl: photoData,
        timestamp: serverTimestamp(),
      });
    }

    const userUpdate: Record<string, unknown> = {
      poin: balance,
      totalScan: nextTotalScan,
      cooldownUntil: nextCooldownUntil !== null ? Timestamp.fromMillis(nextCooldownUntil) : null,
    };
    if (isPenalized && nextPenaltyUntil !== null) {
      userUpdate.penaltyUntil = Timestamp.fromMillis(nextPenaltyUntil);
    }

    tx.update(userRef, userUpdate);

    return {
      scanId: scanRef.id,
      breakdown,
      applied,
      pendingPoints,
      instant: canInstant,
      balance,
      cooldownUntil: nextCooldownUntil,
      penaltyUntil: nextPenaltyUntil,
    };
  });
}

/* -------------------------------- exchanges -------------------------------- */

export function subscribeExchanges(
  uid: string,
  onData: (exchanges: ExchangeRecord[]) => void,
  onError: (error: unknown) => void,
): Unsubscribe {
  return onSnapshot(
    query(collection(getDb(), "exchanges"), where("userId", "==", uid)),
    (snap) => {
      const exchanges = snap.docs
        .map((d) => mapExchange(d.id, d.data({ serverTimestamps: "estimate" })))
        .sort((a, b) => b.timestamp - a.timestamp);
      onData(exchanges);
    },
    onError,
  );
}

export interface SubmitExchangeResult {
  exchangeId: string;
  poinSpent: number;
  jsdpGained: number;
  /** Points left after the exchange. */
  poin: number;
  poinJSDP: number;
}

/** Turns `packages` packages of points into JSDP points. The balance is re-read inside the transaction. */
export async function submitExchange(input: {
  uid: string;
  packages: number;
}): Promise<SubmitExchangeResult> {
  if (!Number.isInteger(input.packages) || input.packages < 1) {
    throw new Error("Jumlah penukaran tidak valid.");
  }
  const db = getDb();
  const { spent, gained } = exchangeQuote(input.packages);
  const userRef = doc(db, "users", input.uid);
  const exchangeRef = doc(collection(db, "exchanges"));

  return runTransaction(db, async (tx) => {
    const userSnap = await tx.get(userRef);
    if (!userSnap.exists()) throw new Error("Profil tidak ditemukan. Muat ulang halaman.");
    const profile = mapUser(input.uid, userSnap.data());
    if (profile.poin < spent) {
      throw new Error(`Poin tidak cukup. Poinmu ${profile.poin}, penukaran ini butuh ${spent}.`);
    }

    const poin = profile.poin - spent;
    const poinJSDP = profile.poinJSDP + gained;

    tx.set(exchangeRef, {
      exchangeId: exchangeRef.id,
      userId: input.uid,
      poinSpent: spent,
      jsdpGained: gained,
      timestamp: serverTimestamp(),
    });
    tx.update(userRef, { poin, poinJSDP });

    return { exchangeId: exchangeRef.id, poinSpent: spent, jsdpGained: gained, poin, poinJSDP };
  });
}

/* ------------------------------ locations (read) --------------------------- */

export interface CollectionResult<T> {
  items: T[];
  source: DataSource;
}

/**
 * Tanpa koneksi, getDocs tidak menolak: ia mengembalikan hasil kosong dari cache. Itu bukan koleksi kosong,
 * jadi dilaporkan sebagai server tidak terjangkau supaya pesannya tidak menyesatkan.
 */
function assertReachable(snap: { empty: boolean; metadata: { fromCache: boolean } }): void {
  if (snap.empty && snap.metadata.fromCache) throw { code: "unavailable" };
}

const LOCATIONS_CACHE_MS = 15 * 60 * 1000;
let locationsCache: { at: number; result: CollectionResult<CampusLocation> } | null = null;

export function clearLocationsCache(): void {
  locationsCache = null;
}

export async function fetchLocations(): Promise<CollectionResult<CampusLocation>> {
  if (locationsCache && Date.now() - locationsCache.at < LOCATIONS_CACHE_MS) {
    return locationsCache.result;
  }
  const snap = await getDocs(collection(getDb(), "locations"));
  assertReachable(snap);
  const result: CollectionResult<CampusLocation> = snap.empty
    ? { items: DEFAULT_LOCATIONS, source: "default" }
    : {
        items: snap.docs
          .map((d) => mapLocation(d.id, d.data()))
          .sort((a, b) => a.name.localeCompare(b.name)),
        source: "firestore",
      };
  locationsCache = { at: Date.now(), result };
  return result;
}

export interface CatalogFetchResult {
  active: WasteCatalogItem[];
  hiddenBuiltIns: WasteCatalogItem[];
  source: DataSource;
}

const CATALOG_CACHE_MS = 15 * 60 * 1000;
let catalogCache: { at: number; result: CatalogFetchResult } | null = null;
const catalogListeners = new Set<() => void>();

function notifyWasteCatalogChanged(): void {
  for (const listener of catalogListeners) listener();
}

export function subscribeWasteCatalogUpdates(listener: () => void): () => void {
  catalogListeners.add(listener);
  return () => catalogListeners.delete(listener);
}

export function clearWasteCatalogCache(): void {
  catalogCache = null;
  notifyWasteCatalogChanged();
}

function mapWasteItemDoc(id: string, data: DocumentData): StoredWasteItemDoc | null {
  const label = typeof data.label === "string" ? data.label.trim() : "";
  const question = typeof data.question === "string" ? data.question.trim() : "";
  const reason = typeof data.reason === "string" ? data.reason.trim() : "";
  const choices = Array.isArray(data.choices) ? data.choices.map((c) => String(c).trim()) : [];
  const correctIndex = Number(data.correctIndex);
  if (
    !label ||
    !isValidCategory(data.category) ||
    !question ||
    choices.length !== 2 ||
    !choices[0] ||
    !choices[1] ||
    (correctIndex !== 0 && correctIndex !== 1) ||
    !reason
  ) {
    return null;
  }
  return {
    id,
    label,
    category: data.category,
    question,
    choices: [choices[0], choices[1]],
    correctIndex,
    reason,
    deleted: Boolean(data.deleted),
  };
}

/**
 * Mengambil kamus sampah + soal cek cepat dari `wasteItems` lalu menggabungkannya dengan 30 item bawaan.
 * Bila `force` true, cache dilewati supaya soal baru dari admin langsung terbaca di ronde acak berikutnya.
 */
export async function fetchWasteCatalog(force = false): Promise<CatalogFetchResult> {
  if (!force && catalogCache && Date.now() - catalogCache.at < CATALOG_CACHE_MS) {
    return catalogCache.result;
  }
  const snap = await getDocs(collection(getDb(), "wasteItems"));
  assertReachable(snap);
  if (snap.empty) {
    const result: CatalogFetchResult = {
      active: DEFAULT_WASTE_CATALOG,
      hiddenBuiltIns: [],
      source: "default",
    };
    catalogCache = { at: Date.now(), result };
    return result;
  }
  const remote = snap.docs
    .map((d) => mapWasteItemDoc(d.id, d.data()))
    .filter((item): item is StoredWasteItemDoc => item !== null);
  const merged = mergeWasteCatalog(remote);
  const result: CatalogFetchResult = {
    active: merged.active,
    hiddenBuiltIns: merged.hiddenBuiltIns,
    source: "firestore",
  };
  catalogCache = { at: Date.now(), result };
  return result;
}

function validateCatalogInput(input: WasteCatalogInput): {
  label: string;
  category: BinCategory;
  question: string;
  choices: [string, string];
  correctIndex: 0 | 1;
  reason: string;
} {
  const label = input.label.trim();
  const question = input.question.trim();
  const c0 = input.choices[0].trim();
  const c1 = input.choices[1].trim();
  const reason = input.reason.trim();
  if (!label || label.length > 120) throw new Error("Nama barang harus diisi (maksimal 120 karakter).");
  if (!isValidCategory(input.category)) throw new Error("Pilih kategori tong yang valid.");
  if (!question || question.length > 300) throw new Error("Pertanyaan cek cepat harus diisi (maksimal 300 karakter).");
  if (!c0 || !c1 || c0.length > 100 || c1.length > 100) {
    throw new Error("Kedua pilihan jawaban wajib diisi (maksimal 100 karakter).");
  }
  if (input.correctIndex !== 0 && input.correctIndex !== 1) throw new Error("Pilih jawaban yang benar.");
  if (!reason || reason.length > 400) throw new Error("Alasan penjelasan wajib diisi (maksimal 400 karakter).");
  return { label, category: input.category, question, choices: [c0, c1], correctIndex: input.correctIndex, reason };
}

/** Menambah barang kamus baru atau memperbarui barang yang ada, langsung memperbarui Cek cepat dan Coba pilah. */
export async function saveWasteCatalogItem(input: WasteCatalogInput): Promise<WasteCatalogItem> {
  const email = getFirebaseAuth().currentUser?.email;
  if (!email) throw new Error("Sesi login tidak ditemukan. Masuk lagi lalu coba lagi.");
  const clean = validateCatalogInput(input);
  const db = getDb();

  let targetId = input.id?.trim() ?? "";
  if (!targetId) {
    const existingSnap = await getDocs(collection(db, "wasteItems"));
    const usedIds = new Set(DEFAULT_WASTE_CATALOG.map((item) => item.id));
    for (const d of existingSnap.docs) usedIds.add(d.id);
    const base = slugifyWasteId(clean.label);
    targetId = base;
    let suffix = 2;
    while (usedIds.has(targetId)) {
      targetId = `${base}-${suffix}`;
      suffix += 1;
    }
  }

  await setDoc(doc(db, "wasteItems", targetId), {
    id: targetId,
    label: clean.label,
    category: clean.category,
    question: clean.question,
    choices: clean.choices,
    correctIndex: clean.correctIndex,
    reason: clean.reason,
    deleted: false,
    updatedBy: email,
    updatedAt: serverTimestamp(),
  });

  clearWasteCatalogCache();
  const builtIn = isBuiltInWasteItem(targetId);
  return {
    id: targetId,
    ...clean,
    builtIn,
    overridden: builtIn,
  };
}

/** Menghapus barang tambahan dari Firestore atau menyembunyikan barang bawaan dari kamus aktif. */
export async function deleteWasteCatalogItem(item: WasteCatalogItem): Promise<void> {
  const email = getFirebaseAuth().currentUser?.email;
  if (!email) throw new Error("Sesi login tidak ditemukan. Masuk lagi lalu coba lagi.");
  const db = getDb();
  const ref = doc(db, "wasteItems", item.id);

  if (!isBuiltInWasteItem(item.id)) {
    await deleteDoc(ref);
  } else {
    await setDoc(ref, {
      id: item.id,
      label: item.label,
      category: item.category,
      question: item.question,
      choices: item.choices,
      correctIndex: item.correctIndex,
      reason: item.reason,
      deleted: true,
      updatedBy: email,
      updatedAt: serverTimestamp(),
    });
  }
  clearWasteCatalogCache();
}

/** Mengembalikan barang bawaan yang sebelumnya dihapus atau diubah ke versi aslinya. */
export async function restoreBuiltInWasteItem(id: string): Promise<void> {
  if (!isBuiltInWasteItem(id)) return;
  await deleteDoc(doc(getDb(), "wasteItems", id));
  clearWasteCatalogCache();
}

/* ------------------------------ quiz bank (read) --------------------------- */

/** Dokumen yang rusak (kategori tak dikenal, opsi kurang, indeks jawaban di luar opsi) dilewati, bukan ditampilkan separuh. */
function mapQuiz(id: string, data: DocumentData): QuizQuestion | null {
  const category = BIN_LIST.find((bin) => bin.id === data.category)?.id;
  const question = typeof data.question === "string" ? data.question.trim() : "";
  const options = Array.isArray(data.options) ? data.options.map(String) : [];
  const answerIndex = Number(data.answerIndex);
  const valid =
    category !== undefined &&
    question !== "" &&
    options.length >= 2 &&
    Number.isInteger(answerIndex) &&
    answerIndex >= 0 &&
    answerIndex < options.length;
  if (!valid) return null;
  return { id, category, question, options, answerIndex, explanation: String(data.explanation ?? "") };
}

function coversEveryBin(questions: QuizQuestion[]): boolean {
  return BIN_LIST.every((bin) => questions.filter((q) => q.category === bin.id).length >= QUESTIONS_PER_SCAN);
}

// Seluruh bank dibaca sekali per 15 menit per tab, bukan tiap membuka /scan.
const QUIZ_CACHE_MS = 15 * 60 * 1000;
let quizCache: { at: number; result: CollectionResult<QuizQuestion> } | null = null;

export function clearQuizCache(): void {
  quizCache = null;
}

/**
 * Soal kuis dari koleksi `quizQuestions`. Bila koleksinya kosong atau ada tong yang soalnya kurang dari satu scan,
 * hasilnya bank bawaan dengan `source: "default"`, supaya langkah kuis tidak pernah kosong.
 */
export async function fetchQuizQuestions(): Promise<CollectionResult<QuizQuestion>> {
  if (quizCache && Date.now() - quizCache.at < QUIZ_CACHE_MS) return quizCache.result;
  const snap = await getDocs(collection(getDb(), "quizQuestions"));
  assertReachable(snap);
  const questions = snap.docs
    .map((d) => mapQuiz(d.id, d.data()))
    .filter((q): q is QuizQuestion => q !== null)
    .sort((a, b) => a.id.localeCompare(b.id));
  const result: CollectionResult<QuizQuestion> = coversEveryBin(questions)
    ? { items: questions, source: "firestore" }
    : { items: DEFAULT_QUIZ_BANK, source: "default" };
  quizCache = { at: Date.now(), result };
  return result;
}
