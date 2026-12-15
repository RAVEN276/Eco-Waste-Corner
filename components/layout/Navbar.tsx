"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Button, buttonClasses } from "@/components/ui/Button";
import { LinkPending } from "@/components/layout/LinkPending";
import { ScrollProgress } from "@/components/layout/ScrollProgress";
import { SectionLink } from "@/components/layout/SectionLink";
import { useSignOut } from "@/hooks/useSignOut";
import { cn } from "@/lib/utils";
import { useUserStore } from "@/store/useUserStore";

const NAV_LINKS = [
  { href: "/", label: "Beranda" },
  { href: "/#edukasi", label: "Edukasi" },
  { href: "/map", label: "Peta" },
  { href: "/scan", label: "Scan" },
  { href: "/dashboard", label: "Dashboard" },
];

/**
 * True saat bagian Edukasi di beranda (elemen #edukasi) sedang dibaca, yaitu ketika garis baca
 * di sekitar sepertiga layar menyentuhnya. Di luar itu, dan di halaman lain, hasilnya false.
 * Elemennya dicari ulang di setiap gulir (murah, dan tidak bergantung kapan halaman selesai
 * dirender). Pembaruan state yang sama diabaikan React.
 */
function useEdukasiActive(enabled: boolean): boolean {
  const [active, setActive] = useState(false);

  useEffect(() => {
    if (!enabled) return;
    let frame = 0;
    let cachedSection: HTMLElement | null = null;
    const update = () => {
      frame = 0;
      if (!cachedSection || !cachedSection.isConnected) {
        cachedSection = document.getElementById("edukasi");
      }
      if (!cachedSection) {
        setActive(false);
        return;
      }
      const { top, bottom } = cachedSection.getBoundingClientRect();
      const line = Math.max(140, window.innerHeight * 0.35);
      setActive(top <= line && bottom > line);
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    schedule();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [enabled]);

  return enabled && active;
}

/** Garis di bawah tautan `aria-current` yang bergeser saat menu aktif berganti (lihat .nav-mark). */
function ActiveMark({ activeHref }: { activeHref: string }) {
  const ref = useRef<HTMLSpanElement>(null);

  useLayoutEffect(() => {
    const mark = ref.current;
    const box = mark?.parentElement;
    if (!mark || !box) return;
    const place = () => {
      const link = box.querySelector<HTMLElement>("a[aria-current]");
      // Lebar 0: navigasi desktop disembunyikan di ponsel.
      if (!link || link.offsetWidth === 0) {
        mark.hidden = true;
        return;
      }
      const left = link.offsetLeft;
      const previous = parseFloat(mark.style.left);
      if (left !== previous && !mark.hidden) mark.dataset.dir = left > previous ? "right" : "left";
      mark.style.left = `${left}px`;
      mark.style.right = `${box.clientWidth - left - link.offsetWidth}px`;
      mark.hidden = false;
    };
    place();
    // Lebar tautan berubah saat font selesai dimuat atau ukuran layar berganti.
    const observer = new ResizeObserver(place);
    observer.observe(box);
    return () => observer.disconnect();
  }, [activeHref]);

  return <span ref={ref} hidden aria-hidden="true" className="nav-mark" />;
}

function PointsChip({ poin, className }: { poin: number; className?: string }) {
  return (
    <Link
      href="/dashboard"
      aria-label={`Poin kamu: ${poin}. Buka dashboard`}
      className={cn(
        "inline-flex min-h-11 items-center gap-2 rounded-ctl bg-pick px-3 text-on-pick hover:bg-pick-hover has-[[data-pending]]:bg-pick-hover",
        className,
      )}
    >
      <span aria-hidden="true" className="font-display text-2xl font-extrabold leading-none tabular-nums">
        {poin}
      </span>
      <span aria-hidden="true" className="text-xs font-bold">
        poin
      </span>
      <LinkPending />
    </Link>
  );
}

export function Navbar() {
  const pathname = usePathname();
  const signOut = useSignOut();
  const authStatus = useUserStore((s) => s.authStatus);
  const poin = useUserStore((s) => s.poin);
  const signedIn = authStatus === "authenticated";
  const inEdukasi = useEdukasiActive(pathname === "/");

  // Di beranda, "Beranda" dan "Edukasi" bergantian menurut bagian yang sedang dibaca.
  const isActive = (href: string) => {
    if (href === "/") return pathname === "/" && !inEdukasi;
    if (href === "/#edukasi") return inEdukasi;
    return href === pathname;
  };

  return (
    <header className="sticky top-0 z-40 border-b-2 border-line bg-paper">
      <ScrollProgress />
      <nav
        aria-label="Navigasi utama"
        className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6"
      >
        <SectionLink href="/" className="flex min-h-11 min-w-0 items-center gap-2 sm:gap-2.5">
          <Image
            src="/brand-logo.png"
            alt=""
            width={304}
            height={256}
            sizes="(max-width: 640px) 43px, 52px"
            priority
            className="h-9 w-auto shrink-0 sm:h-11"
          />
          <span className="truncate font-display text-lg font-extrabold leading-none sm:text-xl md:text-2xl lg:text-3xl">
            Eco Waste Corner <span className="text-link">UPJ</span>
          </span>
        </SectionLink>

        <div className="relative hidden md:block">
          <ActiveMark activeHref={NAV_LINKS.find((link) => isActive(link.href))?.href ?? ""} />
          <ul className="flex items-center gap-1">
            {NAV_LINKS.map((link) => {
              const active = isActive(link.href);
              return (
                <li key={link.href}>
                  <SectionLink
                    href={link.href}
                    aria-current={active ? (link.href === "/#edukasi" ? "location" : "page") : undefined}
                    className={cn(
                      "inline-flex min-h-11 items-center border-b-[3px] px-3 text-sm font-bold transition-colors duration-150",
                      active
                        ? "border-link text-link"
                        : "border-transparent hover:border-line has-[[data-pending]]:border-link has-[[data-pending]]:text-link",
                    )}
                  >
                    {link.label}
                  </SectionLink>
                </li>
              );
            })}
          </ul>
        </div>

        <div className="flex items-center gap-2">
          {signedIn ? (
            <>
              <PointsChip poin={poin} />
              <Button variant="outline" onClick={signOut} className="max-lg:hidden">
                Keluar
              </Button>
            </>
          ) : (
            <Link
              href="/login"
              className={buttonClasses("primary", "md", "max-md:hidden has-[[data-pending]]:bg-cobalt-deep")}
            >
              Masuk
              <LinkPending />
            </Link>
          )}
        </div>
      </nav>
    </header>
  );
}
