"use client";

import { useLinkStatus } from "next/link";

/**
 * Penanda tersembunyi di dalam `Link` yang menyala selama pindah halaman belum selesai. Tautannya
 * bisa langsung berubah tampilan lewat `has-[[data-pending]]:...`, jadi klik terasa masuk sebelum
 * alamat dan halaman berganti. Tidak punya ukuran, jadi tidak menggeser tata letak.
 */
export function LinkPending() {
  const { pending } = useLinkStatus();
  return <span hidden data-pending={pending ? "" : undefined} />;
}
