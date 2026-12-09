"use client";

import { useId, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { InlineNotice } from "@/components/ui/States";

interface ManualCodeFormProps {
  /** Contoh kode yang sah untuk petunjuk, atau null bila daftar lokasi belum tersedia. */
  example: string | null;
  /** Mengembalikan pesan galat bila kode ditolak, atau null bila kode diterima. */
  onSubmit: (text: string) => string | null;
}

/** Cadangan saat kamera tidak bisa dipakai: mengetik kode yang tercetak di bawah QR tong. */
export function ManualCodeForm({ example, onSubmit }: ManualCodeFormProps) {
  const id = useId();
  const [text, setText] = useState("");
  const [error, setError] = useState<string | null>(null);

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!text.trim()) {
      setError("Ketik kode tong dulu.");
      return;
    }
    setError(onSubmit(text));
  };

  return (
    <form onSubmit={submit} noValidate className="space-y-3 px-5 sm:px-0">
      <div>
        <label htmlFor={id} className="font-display text-2xl font-extrabold">
          Ketik kode tong
        </label>
        <p className="mt-1 text-sm text-muted">
          Kodenya tercetak di bawah QR pada tong{example ? `, misalnya ${example}` : ""}. Tautan dari QR juga bisa
          ditempel di sini.
        </p>
      </div>
      <input
        id={id}
        type="text"
        value={text}
        onChange={(event) => {
          setText(event.target.value);
          if (error) setError(null);
        }}
        autoCapitalize="characters"
        autoComplete="off"
        autoCorrect="off"
        spellCheck={false}
        aria-invalid={error ? true : undefined}
        className="min-h-12 w-full rounded-ctl border-2 border-edge bg-surface px-3 text-base placeholder:text-muted aria-[invalid=true]:border-brick-text"
      />
      {error ? <InlineNotice tone="error">{error}</InlineNotice> : null}
      <Button type="submit" size="lg" className="w-full sm:w-auto">
        Pakai kode ini
      </Button>
    </form>
  );
}
