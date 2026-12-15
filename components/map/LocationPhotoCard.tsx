"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { buttonClasses } from "@/components/ui/Button";
import type { CampusLocation } from "@/lib/types";

interface LocationPhotoCardProps {
  location: CampusLocation;
  index: number;
}

/** Huruf penanda diambil dari nama "Spot A: ...", atau dari urutan bila namanya berbentuk lain. */
function splitName(name: string, index: number) {
  const match = /^(Spot\s+([A-Z0-9]{1,2}):)\s*(.+)$/i.exec(name);
  return match
    ? { prefix: match[1], letter: match[2].toUpperCase(), title: match[3] }
    : { prefix: null, letter: String.fromCharCode(65 + index), title: name };
}

/** Foto area satu titik. Foto lokal dari public/ dioptimalkan next/image, alamat luar memakai img biasa. */
function LocationPhoto({ location, first }: { location: CampusLocation; first: boolean }) {
  const [failed, setFailed] = useState(false);
  const alt = `Foto tong sampah di ${location.name}`;

  if (!location.imageUrl || failed) {
    return (
      <div className="absolute inset-0 flex items-center justify-center bg-paper px-6 text-center text-sm text-muted">
        {failed ? "Foto area gagal dimuat." : "Foto area belum diunggah pengelola."}
      </div>
    );
  }

  if (location.imageUrl.startsWith("/")) {
    return (
      <Image
        src={location.imageUrl}
        alt={alt}
        fill
        sizes="(min-width: 72rem) 560px, (min-width: 48rem) 50vw, 100vw"
        loading={first ? "eager" : "lazy"}
        fetchPriority={first ? "high" : "auto"}
        className="object-cover"
        onError={() => setFailed(true)}
      />
    );
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element -- remote URL from Firestore, host not known at build time
    <img
      src={location.imageUrl}
      alt={alt}
      width={640}
      height={480}
      loading={first ? "eager" : "lazy"}
      fetchPriority={first ? "high" : "auto"}
      onError={() => setFailed(true)}
      className="absolute inset-0 size-full object-cover"
    />
  );
}

/** Satu titik: foto area dengan huruf penanda, lalu nama, keterangan, dan tombol scan. */
export function LocationPhotoCard({ location, index }: LocationPhotoCardProps) {
  const headingId = `lokasi-${location.locationId}`;
  const { prefix, letter, title } = splitName(location.name, index);
  return (
    <article
      aria-labelledby={headingId}
      className="flex h-full flex-col overflow-clip rounded-plate border-2 border-line bg-surface"
    >
      <div className="relative aspect-[16/9] border-b-2 border-line md:aspect-[4/3]">
        <LocationPhoto key={location.imageUrl} location={location} first={index === 0} />
        <span
          aria-hidden="true"
          className="land absolute left-0 top-0 flex size-16 items-center justify-center rounded-br-plate border-b-2 border-r-2 border-line bg-cobalt font-display text-5xl font-extrabold leading-none text-white md:size-20 md:text-6xl"
          style={{ ["--delay" as string]: `${400 + index * 120}ms` }}
        >
          {letter}
        </span>
      </div>

      <div className="flex flex-1 flex-col p-4 sm:p-5">
        <h2 id={headingId} className="text-3xl leading-tight lg:text-4xl">
          {prefix ? <span className="sr-only">{prefix} </span> : null}
          {title}
        </h2>
        {location.description ? (
          <p className="mt-2 max-w-prose text-base leading-relaxed">{location.description}</p>
        ) : (
          <p className="mt-2 text-sm text-muted">Keterangan lokasi belum diisi pengelola.</p>
        )}
        <div className="mt-auto pt-4 sm:pt-5">
          <Link
            href="/scan"
            aria-describedby={headingId}
            className={buttonClasses("primary", "lg", "w-full sm:w-auto")}
          >
            Scan di lokasi ini
          </Link>
        </div>
      </div>
    </article>
  );
}
