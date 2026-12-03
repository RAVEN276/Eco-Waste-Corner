"use client";

import { useEffect, useState } from "react";
import { useUserStore } from "@/store/useUserStore";

export interface CooldownState {
  active: boolean;
  remainingMs: number;
  /** mm:ss */
  label: string;
}

export function formatDuration(ms: number): string {
  const totalSeconds = Math.max(0, Math.ceil(ms / 1000));
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  if (hours > 0) {
    return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
  }
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

/**
 * Live countdown driven by an epoch-millis deadline. The clock is read inside
 * effects only, so server rendering and hydration stay deterministic.
 */
function useCountdown(until: number | null): CooldownState {
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    if (until === null) return;
    const tick = () => {
      const current = Date.now();
      setNow(current);
      return current;
    };
    if (tick() >= until) return;
    const id = window.setInterval(() => {
      if (tick() >= until) window.clearInterval(id);
    }, 1000);
    return () => window.clearInterval(id);
  }, [until]);

  const remainingMs = until !== null && now !== null ? Math.max(0, until - now) : 0;
  return { active: remainingMs > 0, remainingMs, label: formatDuration(remainingMs) };
}

/** Hitung mundur masa jeda mode poin instan (scan selama masa ini tetap bisa lewat verifikasi admin). */
export function useCooldown(): CooldownState {
  const cooldownUntil = useUserStore((s) => s.cooldownUntil);
  return useCountdown(cooldownUntil);
}

/** Hitung mundur jeda blokir penalti (pelanggaran otomatis atau hukuman dari admin). */
export function usePenaltyCooldown(): CooldownState {
  const penaltyUntil = useUserStore((s) => s.penaltyUntil);
  const cooldownUntil = useUserStore((s) => s.cooldownUntil);
  const hasPenaltyNote = useUserStore((s) => Boolean(s.profile?.penaltyNote));
  const until = penaltyUntil ?? (hasPenaltyNote ? cooldownUntil : null);
  return useCountdown(until);
}
