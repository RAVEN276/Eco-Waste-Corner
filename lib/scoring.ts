import type { BinCategory, PenaltyReason, ScanStatus, UserProfile } from "@/lib/types";

export const COOLDOWN_SECONDS: number = 5 * 60;
export const COOLDOWN_MS = COOLDOWN_SECONDS * 1000;

export const PENALTY_COOLDOWN_SECONDS: number = 15 * 60;
export const PENALTY_COOLDOWN_MS = PENALTY_COOLDOWN_SECONDS * 1000;

/** Mengubah lama jeda dalam detik menjadi teks, misalnya "30 detik" atau "5 menit". */
export function durationLabel(seconds: number): string {
  if (seconds >= 60 && seconds % 60 === 0) return `${seconds / 60} menit`;
  return `${seconds} detik`;
}

export const BASE_POINTS: Record<BinCategory, number> = {
  organik: 3,
  plastik_kertas: 5,
  residu: 2,
};

/** Bonus points per correct quiz answer when a proof photo is attached (max 2 questions = +2). */
export const QUIZ_POINT_PER_CORRECT = 1;

/** Maximum extra points when all quiz questions are correct and a photo proof is attached. */
export const FULL_PROOF_BONUS = 2;

/** Points awarded when the quiz is fully correct without a proof photo. */
export const NO_PHOTO_QUIZ_FULL_POINTS = 1;

/**
 * Points earned from scans can be exchanged for JSDP points in whole packages:
 * EXCHANGE_POIN points become EXCHANGE_JSDP JSDP points. The rate is a starting
 * value. When it changes, update the numbers in firestore.rules (isExchangeUpdate
 * and the exchanges create rule) and the README as well.
 */
export const EXCHANGE_POIN = 10;
export const EXCHANGE_JSDP = 5;

export function maxExchangePackages(poin: number): number {
  return Math.max(0, Math.floor(poin / EXCHANGE_POIN));
}

export function exchangeQuote(packages: number): { spent: number; gained: number } {
  return { spent: packages * EXCHANGE_POIN, gained: packages * EXCHANGE_JSDP };
}

export const PENALTY_POINTS: Record<PenaltyReason, number> = {
  item_mismatch: 3,
  photo_mismatch: 3,
  duplicate_photo: 3,
  cooldown_violation: 2,
};

/** Penanda reviewer pada scan instan yang langsung masuk saldo tanpa antre admin. */
export const INSTANT_REVIEWER = "Sistem (scan instan)";

/** Pelanggaran otomatis yang aktif pada alur scan saat ini (cooldown_violation dipertahankan untuk riwayat lama). */
export const AUTO_PENALTY_REASONS: PenaltyReason[] = ["item_mismatch", "photo_mismatch", "duplicate_photo"];

export const PENALTY_LABEL: Record<PenaltyReason, string> = {
  item_mismatch: "Sampah yang dilaporkan tidak sesuai dengan slot yang dipindai",
  photo_mismatch: "Foto menunjukkan sampah yang bukan untuk tong yang dipindai",
  duplicate_photo: "Foto yang sama pernah dipakai pada scan sebelumnya",
  cooldown_violation: "Scan dikirim saat jeda antar scan masih berjalan",
};

export interface ScoreInput {
  category: BinCategory;
  quizCorrect: number;
  quizTotal: number;
  hasPhoto: boolean;
  itemMatchesBin: boolean;
  /** false hanya bila pengenal foto yakin sampahnya milik tong lain. */
  photoMatchesBin: boolean;
  duplicatePhoto: boolean;
}

export interface ScoreBreakdown {
  base: number;
  tier: "penuh" | "sebagian" | "nol";
  tierLabel: string;
  earned: number;
  penalty: PenaltyReason | null;
  penaltyPoints: number;
  /** Net change before the balance floor is applied. */
  net: number;
  status: ScanStatus;
}

/**
 * Scoring:
 *  - with photo: fixed base points + QUIZ_POINT_PER_CORRECT per correct answer (capped at FULL_PROOF_BONUS)
 *  - no photo + at least 1 quiz right: NO_PHOTO_QUIZ_FULL_POINTS (1)
 *  - no photo + 0 quiz right: 0
 * A detected violation zeroes the earned points and deducts the penalty.
 */
export function calculateScore(input: ScoreInput): ScoreBreakdown {
  const base = BASE_POINTS[input.category];
  const correct = input.quizTotal > 0 ? Math.max(0, Math.min(input.quizCorrect, input.quizTotal)) : 0;
  const quizFull = input.quizTotal > 0 && correct === input.quizTotal;

  let earned = 0;
  let tier: ScoreBreakdown["tier"] = "nol";
  let tierLabel = "Kuis belum benar tanpa foto bukti, poin tidak diberikan";

  if (input.hasPhoto) {
    const quizBonus = Math.min(FULL_PROOF_BONUS, correct * QUIZ_POINT_PER_CORRECT);
    earned = base + quizBonus;
    tier = quizFull ? "penuh" : "sebagian";
    if (quizBonus === 0) {
      tierLabel = "Foto bukti valid (poin dasar tanpa bonus kuis)";
    } else if (quizFull) {
      tierLabel = `Kuis benar semua dengan foto bukti (+${quizBonus} bonus kuis)`;
    } else {
      tierLabel = `Foto bukti valid dengan ${correct} jawaban kuis benar (+${quizBonus} bonus kuis)`;
    }
  } else if (correct > 0) {
    earned = NO_PHOTO_QUIZ_FULL_POINTS;
    tier = "sebagian";
    tierLabel = quizFull ? "Kuis benar semua tanpa foto bukti" : "Minimal satu jawaban kuis benar tanpa foto bukti";
  }

  let penalty: PenaltyReason | null = null;
  if (!input.itemMatchesBin) penalty = "item_mismatch";
  else if (input.duplicatePhoto) penalty = "duplicate_photo";
  else if (!input.photoMatchesBin) penalty = "photo_mismatch";

  if (penalty) {
    const penaltyPoints = PENALTY_POINTS[penalty];
    return {
      base,
      tier: "nol",
      tierLabel: PENALTY_LABEL[penalty],
      earned: 0,
      penalty,
      penaltyPoints,
      net: -penaltyPoints,
      status: "penalized",
    };
  }

  return {
    base,
    tier,
    tierLabel,
    earned,
    penalty: null,
    penaltyPoints: 0,
    net: earned,
    status: input.hasPhoto && earned > 0 ? "verified" : "unverified",
  };
}

/** Balance can never go below zero. */
export function applyToBalance(current: number, net: number): { balance: number; applied: number } {
  const balance = Math.max(0, current + net);
  return { balance, applied: balance - current };
}

export function isCoolingDown(cooldownUntil: number | null, now: number): boolean {
  return cooldownUntil !== null && cooldownUntil > now;
}

export function getPenaltyDeadline(
  profile: Pick<UserProfile, "penaltyUntil" | "cooldownUntil" | "penaltyNote"> | null | undefined,
): number | null {
  if (!profile) return null;
  if (profile.penaltyUntil !== undefined && profile.penaltyUntil !== null) {
    return profile.penaltyUntil;
  }
  return profile.penaltyNote ? profile.cooldownUntil : null;
}

export function isPenaltyBlocked(
  profile: Pick<UserProfile, "penaltyUntil" | "cooldownUntil" | "penaltyNote"> | null | undefined,
  now: number,
): boolean {
  const until = getPenaltyDeadline(profile);
  return until !== null && until > now;
}

export const SCORE_TABLE_ROWS: { quiz: string; photo: string; points: string }[] = [
  { quiz: "2 benar", photo: "Ada foto", points: `Poin dasar + ${2 * QUIZ_POINT_PER_CORRECT}` },
  { quiz: "1 benar", photo: "Ada foto", points: `Poin dasar + ${QUIZ_POINT_PER_CORRECT}` },
  { quiz: "0 benar", photo: "Ada foto", points: "Poin dasar" },
  { quiz: "Minimal 1 benar", photo: "Tanpa foto", points: `${NO_PHOTO_QUIZ_FULL_POINTS}` },
  { quiz: "Salah semua", photo: "Tanpa foto", points: "0" },
];
