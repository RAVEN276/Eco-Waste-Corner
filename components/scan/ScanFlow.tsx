"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import { useSearchParams } from "next/navigation";
import { AnimatePresence, m } from "framer-motion";
import { StationScene } from "@/components/art/BinArt";
import { ScanStep } from "@/components/scan/ScanStep";
import { Stepper } from "@/components/scan/Stepper";
import { Button } from "@/components/ui/Button";
import { ScrollLinked } from "@/components/ui/ScrollLinked";
import { ErrorState, LoadingState } from "@/components/ui/States";

const PhotoStep = dynamic(
  () => import("@/components/scan/PhotoStep").then((mod) => mod.PhotoStep),
  { loading: () => <LoadingState label="Menyiapkan langkah foto bukti" className="py-12" /> },
);
const QuizStep = dynamic(
  () => import("@/components/scan/QuizStep").then((mod) => mod.QuizStep),
  { loading: () => <LoadingState label="Menyiapkan kuis" className="py-12" /> },
);
const ResultStep = dynamic(
  () => import("@/components/scan/ResultStep").then((mod) => mod.ResultStep),
  { loading: () => <LoadingState label="Menyiapkan hasil scan" className="py-12" /> },
);
import { useCooldown, usePenaltyCooldown } from "@/hooks/useCooldown";
import { useLocations, useQuizBank } from "@/hooks/useRemoteList";
import { useRequireAuth } from "@/hooks/useRequireAuth";
import { useStepHistory } from "@/hooks/useStepHistory";
import { pickQuestions } from "@/lib/data/quiz";
import { describeFirebaseError } from "@/lib/firebase/errors";
import { submitScan, type SubmitScanResult } from "@/lib/firebase/firestore";
import { QR_PARAM_BIN, QR_PARAM_LOCATION, scanTargetFromParams, type ScanTarget } from "@/lib/qr";
import { COOLDOWN_SECONDS, PENALTY_COOLDOWN_SECONDS, durationLabel } from "@/lib/scoring";
import type { MlSuggestion, QuizAnswerRecord, QuizQuestion } from "@/lib/types";
import { useUserStore } from "@/store/useUserStore";

type Step = "scan" | "photo" | "quiz" | "result";
const STEP_INDEX: Record<Step, number> = { scan: 0, photo: 1, quiz: 2, result: 3 };

/** Hasil langkah foto. Ditahan di sini sampai kuis selesai, karena scan baru dikirim di akhir kuis. */
interface ProofValues {
  photo: File | null;
  itemId: string;
  mlSuggestion: MlSuggestion | null;
}

const BROKEN_LINK = "Tautan QR tidak lengkap atau tidak dikenal. Pindai ulang QR yang tertempel di tong.";

export function ScanFlow() {
  const searchParams = useSearchParams();
  const authStatus = useRequireAuth();
  const profile = useUserStore((s) => s.profile);
  const profileStatus = useUserStore((s) => s.profileStatus);
  const profileError = useUserStore((s) => s.error);
  const retryProfile = useUserStore((s) => s.retryProfile);
  const cooldown = useCooldown();
  const penalty = usePenaltyCooldown();
  const locations = useLocations();
  const quiz = useQuizBank();

  // Halaman dibuka dari QR lewat kamera bawaan ponsel: lokasi dan tong sudah ada di tautan.
  const linkHadParams = searchParams.has(QR_PARAM_LOCATION) || searchParams.has(QR_PARAM_BIN);
  const [linkNotice] = useState(() => (linkHadParams && !scanTargetFromParams(searchParams) ? BROKEN_LINK : null));
  const [step, setStep] = useState<Step>("scan");
  const [target, setTarget] = useState<ScanTarget | null>(() => scanTargetFromParams(searchParams));
  const [proof, setProof] = useState<ProofValues | null>(null);
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [session, setSession] = useState(0);

  const [submitError, setSubmitError] = useState<string | null>(null);
  const [result, setResult] = useState<SubmitScanResult | null>(null);
  const [scannedItem, setScannedItem] = useState<string | null>(null);

  const clearProgress = () => {
    setStep("scan");
    setProof(null);
    setQuestions([]);
    setResult(null);
    setScannedItem(null);
    setSubmitError(null);
  };

  const stepHistory = useStepHistory({
    // Dari hasil, scan berikutnya mulai dari QR baru. Dari foto atau kuis, QR yang tadi terbaca tetap tampil.
    onBack: () => {
      clearProgress();
      if (step === "result") setTarget(null);
    },
    onHide: () => {
      clearProgress();
      setTarget(scanTargetFromParams(searchParams));
      setSession((n) => n + 1);
    },
    locked: submitting,
  });

  if (authStatus === "initializing" || authStatus === "unauthenticated") {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
        <LoadingState
          label={
            authStatus === "initializing" ? "Memeriksa sesi login" : "Mengarahkan ke halaman login"
          }
        />
      </div>
    );
  }

  if (profileStatus === "error") {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 sm:px-6">
        <ErrorState
          title="Profil gagal dimuat"
          message={profileError ?? "Terjadi kesalahan."}
          onRetry={retryProfile}
        />
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
        <LoadingState label="Memuat profil" />
      </div>
    );
  }

  let quizNotice: string | null = null;
  if (quiz.status === "error") {
    quizNotice = "Soal kuis dari server gagal dimuat, jadi kuis memakai soal bawaan aplikasi.";
  } else if (quiz.status === "ready" && quiz.source === "default") {
    quizNotice = "Bank soal di Firestore belum terisi lengkap, jadi kuis memakai soal bawaan aplikasi.";
  }

  const category = target?.category ?? null;
  const location = locations.items.find((l) => l.locationId === target?.locationId) ?? null;

  const startPhoto = () => {
    if (!category || !location || penalty.active) return;
    stepHistory.enter();
    setStep("photo");
  };

  const startQuiz = (values: ProofValues) => {
    if (!category || quiz.status === "loading") return;
    setProof(values);
    setQuestions(pickQuestions(quiz.items, category));
    setStep("quiz");
  };

  const handleSubmit = async (quizCorrect: number, quizAnswers: QuizAnswerRecord[]) => {
    if (!category || !location || !proof || submitting) return;
    setSubmitting(true);
    setSubmitError(null);

    try {
      const outcome = await submitScan({
        uid: profile.uid,
        category,
        locationId: location.locationId,
        locationName: location.name,
        itemId: proof.itemId,
        quizCorrect,
        quizTotal: questions.length,
        quizAnswers,
        photo: proof.photo,
        mlSuggestion: proof.mlSuggestion,
      });
      setResult(outcome);
      setScannedItem(proof.itemId);
      setStep("result");
    } catch (error) {
      setSubmitError(describeFirebaseError(error));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <div className="border-b-2 border-line bg-cobalt text-white">
        <div className="mx-auto max-w-3xl px-4 py-6 sm:px-6 sm:py-8 md:py-10">
          <ScrollLinked
            y={[0, 24]}
            scale={[1, 0.97]}
            range="exit"
            originClassName="flex origin-top items-end justify-between gap-6"
          >
            <div>
              <h1 className="fade-up text-4xl sm:text-6xl lg:text-7xl">Scan QR tong</h1>
              <p className="fade-up mt-2.5 text-base sm:mt-3 sm:text-lg" style={{ ["--delay" as string]: "120ms" }}>
                Pindai QR di tong, foto sampahmu, jawab kuis, lalu klaim poin.
              </p>
            </div>
            <div
              className="fade-up hidden w-48 shrink-0 rounded-plate border-2 border-line bg-paper p-2 sm:block"
              style={{ ["--delay" as string]: "200ms" }}
            >
              <StationScene drops={false} className="block w-full" />
            </div>
          </ScrollLinked>
        </div>
      </div>

      <div className="mx-auto max-w-3xl px-4 py-5 sm:px-6 sm:py-8 md:py-10">
      {penalty.active && step !== "result" ? (
        <div
          role="status"
          className="fade-up flex items-start gap-3 rounded-plate border-2 border-brick-text bg-brick-soft px-4 py-3 text-brick-ink sm:gap-4"
        >
          <span
            aria-hidden="true"
            className="shrink-0 font-display text-4xl font-extrabold leading-none tabular-nums sm:text-5xl"
          >
            {penalty.label}
          </span>
          <div className="min-w-0 text-sm">
            <p>
              <strong className="sr-only">Jeda blokir penalti {penalty.label}. </strong>
              {profile.penaltyNote
                ? "Akunmu sedang dikenai jeda penalti oleh admin. Scan dibuka lagi setelah hitung mundur selesai."
                : `Jeda blokir penalti ${durationLabel(PENALTY_COOLDOWN_SECONDS)} aktif karena pelanggaran otomatis. Scan dibuka lagi setelah hitung mundur selesai.`}
            </p>
            {profile.penaltyNote ? (
              <p className="mt-1.5 break-words font-bold">Catatan admin: {profile.penaltyNote}</p>
            ) : null}
          </div>
        </div>
      ) : cooldown.active && step !== "result" ? (
        <div
          role="status"
          className="fade-up flex items-start gap-3 rounded-plate border-2 border-line bg-cobalt-soft px-4 py-3 text-ink sm:gap-4"
        >
          <span
            aria-hidden="true"
            className="shrink-0 font-display text-4xl font-extrabold leading-none tabular-nums sm:text-5xl"
          >
            {cooldown.label}
          </span>
          <div className="min-w-0 text-sm">
            <p>
              <strong className="sr-only">Jeda mode poin instan {cooldown.label}. </strong>
              Mode poin instan aktif lagi setelah {cooldown.label} (jeda {durationLabel(COOLDOWN_SECONDS)}). Kamu tetap bisa
              scan sekarang tanpa menunggu, dan poinnya akan masuk setelah foto diverifikasi admin.
            </p>
          </div>
        </div>
      ) : null}

      {/* Menempel di bawah navbar: form foto bukti cukup panjang, jadi posisi langkah tetap terlihat. */}
      <div className="sticky top-[4.125rem] z-30 -mx-4 mt-3 bg-paper px-4 py-3 sm:-mx-6 sm:mt-6 sm:px-6">
        <Stepper current={STEP_INDEX[step]} />
      </div>

      <div className="mt-4 rounded-plate border-2 border-line bg-surface p-5 sm:mt-8 sm:p-8">
        {step === "quiz" || step === "photo" ? (
          <div className="mb-6">
            <Button variant="outline" onClick={stepHistory.back} disabled={submitting}>
              Kembali ke pindai QR
            </Button>
          </div>
        ) : null}
        <AnimatePresence mode="wait" initial={false}>
          <m.div
            key={step}
            initial={{ opacity: 0, x: 16 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -16 }}
            transition={{ duration: 0.18 }}
          >
            {step === "scan" ? (
              <ScanStep
                key={session}
                locations={locations.items}
                locationsStatus={locations.status}
                target={target}
                onTarget={setTarget}
                initialNotice={linkNotice}
                onStart={startPhoto}
                blocked={penalty.active}
              />
            ) : null}

            {step === "photo" && category ? (
              <PhotoStep category={category} quizLoading={quiz.status === "loading"} onContinue={startQuiz} />
            ) : null}

            {step === "quiz" && questions.length > 0 ? (
              <QuizStep
                key={questions.map((q) => q.id).join("-")}
                questions={questions}
                notice={quizNotice}
                submitting={submitting}
                error={submitError}
                onFinish={handleSubmit}
              />
            ) : null}

            {step === "result" && result ? (
              <ResultStep result={result} category={category} item={scannedItem} onAgain={stepHistory.back} />
            ) : null}
          </m.div>
        </AnimatePresence>
      </div>
      </div>
    </>
  );
}
