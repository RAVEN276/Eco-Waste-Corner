export type BinCategory = "organik" | "plastik_kertas" | "residu";

export type ScanStatus = "verified" | "unverified" | "penalized";

export type PenaltyReason = "item_mismatch" | "photo_mismatch" | "duplicate_photo" | "cooldown_violation";

export interface UserProfile {
  uid: string;
  email: string;
  nama: string;
  prodi: string;
  /** Points earned from scans. Can be exchanged for JSDP points. */
  poin: number;
  /** JSDP points. Graduation requirement, only grows through an exchange. */
  poinJSDP: number;
  totalScan: number;
  /** Epoch millis. Jeda mode poin instan; scan di masa ini tetap diizinkan dengan verifikasi admin. */
  cooldownUntil: number | null;
  /** Epoch millis. Jeda blokir scan akibat pelanggaran otomatis atau penalti dari admin. */
  penaltyUntil?: number | null;
  /** Catatan penalti dari admin, ditampilkan ke pengguna di dashboard dan scan. */
  penaltyNote?: string | null;
  penaltyUpdatedAt?: number | null;
  penaltyUpdatedBy?: string | null;
  /** Jika true, sesi pengguna ditolak saat masuk dan tidak boleh mengirim scan atau tukar poin. */
  disabled?: boolean;
  disabledReason?: string | null;
  disabledAt?: number | null;
  createdAt: number | null;
}

export interface ScanRecord {
  scanId: string;
  userId: string;
  categoryBin: BinCategory;
  location: string;
  locationName: string;
  photoUrl: string;
  photoHash: string;
  itemType: string;
  quizAnswered: boolean;
  quizCorrect: number;
  quizTotal: number;
  /** Net change applied to the balance. Negative when penalised. */
  pointsEarned: number;
  status: ScanStatus;
  penaltyReason: PenaltyReason | null;
  timestamp: number;
  mlSuggestion: MlSuggestion | null;
  /** Jawaban per soal yang dilaporkan klien. Null untuk scan lama yang hanya menyimpan skor. */
  quizAnswers: QuizAnswerRecord[] | null;
  /** Keputusan admin. Null berarti belum ditinjau. */
  review: ScanReview | null;
}

export interface MlSuggestion {
  classId: string;
  confidence: number;
  itemId: string | null;
  binId: BinCategory | null;
  suggested: boolean;
  accepted: boolean;
  modelVersion: string;
  loadMs: number;
  inferMs: number;
  blockedTries: number;
}
/** Satu jawaban kuis. Teksnya disalin, supaya tetap terbaca bila bank soal berubah. */
export interface QuizAnswerRecord {
  questionId: string;
  question: string;
  chosen: string;
  correct: string;
  isCorrect: boolean;
}

export type ReviewDecision = "approved" | "rejected";

/** Keputusan admin atas satu scan. Status disetujui menambah poin pengguna ke saldo bila belum masuk. */
export interface ScanReview {
  status: ReviewDecision;
  note: string;
  reviewedBy: string;
  /** Epoch millis. Null sesaat setelah disimpan, sebelum server menetapkan waktunya. */
  reviewedAt: number | null;
}

export interface ExchangeRecord {
  exchangeId: string;
  userId: string;
  poinSpent: number;
  jsdpGained: number;
  timestamp: number;
}

export interface LocationCoordinates {
  /** Horizontal position on the schematic map, 0 to 100. */
  x: number;
  /** Vertical position on the schematic map, 0 to 100. */
  y: number;
}

export interface CampusLocation {
  locationId: string;
  name: string;
  coordinates: LocationCoordinates;
  imageUrl: string;
  description: string;
  routeSteps: string[];
}

export interface QuizQuestion {
  id: string;
  category: BinCategory;
  question: string;
  options: string[];
  answerIndex: number;
  explanation: string;
}

/** Cara barang yang salah tong terlontar: `arah` 1 ke kanan atau -1 ke kiri, `putar` sudut rebahnya saat mendarat (derajat). */
export interface Rejection {
  arah: 1 | -1;
  putar: number;
}

export interface WasteItem {
  id: string;
  label: string;
  category: BinCategory;
}

/** Satu entri kamus lengkap beserta soal cek cepatnya, dapat berasal dari bawaan atau ditambah admin. */
export interface WasteCatalogItem extends WasteItem {
  question: string;
  choices: [string, string];
  correctIndex: 0 | 1;
  reason: string;
  builtIn?: boolean;
  overridden?: boolean;
}

export interface WasteCatalogInput {
  id?: string;
  label: string;
  category: BinCategory;
  question: string;
  choices: [string, string];
  correctIndex: 0 | 1;
  reason: string;
}

export type DataSource = "firestore" | "default";
