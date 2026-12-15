"use client";

import { useEffect, useRef, useState } from "react";
import { animate, useInView, useReducedMotion, type AnimationPlaybackControls } from "framer-motion";
import { cn } from "@/lib/utils";

/**
 * Angka naik dari 0 setiap kali elemennya masuk layar dari bawah, bukan hanya yang pertama.
 * Setelah elemennya jauh di luar layar angkanya kembali ke 0 (tidak terlihat), jadi hitungan
 * berikutnya mulai dari awal. Angka yang sudah ada di layar saat halaman dibuka, atau yang masuk
 * dari tepi atas (digulir naik), langsung menampilkan nilai akhir: isinya sudah terbaca, dan
 * memutarnya dari 0 membuatnya berkedip. Kalau nilainya berubah saat sudah terlihat (misalnya poin
 * berkurang setelah penukaran), angkanya bergerak dari angka yang tampil ke nilai baru.
 * `delay` menyamakan awal hitungan dengan gerak masuk elemen di sekitarnya.
 * Hitungan yang sudah mulai selalu diselesaikan, dan pewaktu cadangan menetapkan nilai akhir
 * kalau frame animasi tertahan, jadi angka tidak pernah berhenti di tengah jalan.
 * Nilai akhir selalu ada di HTML awal dan di teks pembaca layar; hanya tampilan yang menghitung.
 */
export function CountUp({
  value,
  className,
  duration = 0.7,
  delay = 0,
}: {
  value: number;
  className?: string;
  duration?: number;
  delay?: number;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  // Mulai menghitung sedikit sebelum elemennya terlihat (antisipasi 10% layar), supaya pada gulir
  // pelan hitungannya sudah jalan saat angkanya tampak. Reset hanya setelah jauh di luar layar
  // (30%), jadi geser kecil di dekat tepi tidak mengulang hitungan.
  const entered = useInView(ref, { margin: "0px 0px 10% 0px" });
  const visible = useInView(ref, { margin: "30% 0px 30% 0px" });
  const reduce = useReducedMotion();
  const [display, setDisplay] = useState(value);
  // Angka yang sedang tampil, apakah sudah dihitung sejak masuk layar terakhir, dan apakah
  // elemennya pernah terlihat (reset hanya berlaku setelah itu).
  const shown = useRef(value);
  const counted = useRef(false);
  const seen = useRef(false);
  const controls = useRef<AnimationPlaybackControls | null>(null);
  const settle = useRef(0);

  // Saat dipasang, termasuk saat Activity memunculkan lagi halaman yang disembunyikan (state-nya
  // terbawa, jadi angka yang tampil bisa masih 0): yang masih jauh di bawah layar mulai dari 0
  // (tidak terlihat), yang sudah ada di layar dianggap selesai dihitung dan menampilkan nilai akhir.
  useEffect(() => {
    if (reduce) return;
    const rect = ref.current?.getBoundingClientRect();
    if (rect && rect.bottom > 0 && rect.top < window.innerHeight * 1.1) {
      counted.current = true;
      shown.current = value;
      queueMicrotask(() => setDisplay(value));
      return;
    }
    shown.current = 0;
    queueMicrotask(() => setDisplay(0));
    // Hanya saat dipasang. Perubahan nilai ditangani efek hitung di bawah.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!entered || reduce) return;
    // Masuk dari atas layar: sudah pernah dibaca, tampilkan nilai akhir tanpa menghitung.
    if (!counted.current && (ref.current?.getBoundingClientRect().top ?? 1) < 0) {
      counted.current = true;
      shown.current = value;
      queueMicrotask(() => setDisplay(value));
      return;
    }
    const from = counted.current ? shown.current : 0;
    if (counted.current && from === value) return;
    counted.current = true;
    controls.current?.stop();
    window.clearTimeout(settle.current);
    shown.current = from;
    queueMicrotask(() => setDisplay(from));
    controls.current = animate(from, value, {
      duration,
      delay,
      ease: "easeOut",
      onUpdate: (latest) => {
        shown.current = Math.round(latest);
        setDisplay(shown.current);
      },
    });
    settle.current = window.setTimeout(() => {
      controls.current?.stop();
      shown.current = value;
      setDisplay(value);
    }, (delay + duration) * 1000 + 400);
  }, [entered, reduce, value, duration, delay]);

  useEffect(() => {
    if (visible) {
      seen.current = true;
      return;
    }
    if (!seen.current || reduce) return;
    controls.current?.stop();
    window.clearTimeout(settle.current);
    counted.current = false;
    shown.current = 0;
    queueMicrotask(() => setDisplay(0));
  }, [visible, reduce]);

  useEffect(
    () => () => {
      controls.current?.stop();
      window.clearTimeout(settle.current);
    },
    [],
  );

  // Dengan gerak dikurangi, angka mengikuti nilainya langsung, termasuk saat nilainya berubah.
  const text = reduce ? value : display;

  return (
    <span ref={ref} className={cn("tabular-nums", className)}>
      <span className="sr-only">{value}</span>
      <span aria-hidden="true">{text}</span>
    </span>
  );
}
