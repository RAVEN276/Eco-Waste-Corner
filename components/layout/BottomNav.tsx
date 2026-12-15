"use client";

import { usePathname } from "next/navigation";
import { SectionLink } from "@/components/layout/SectionLink";
import { cn } from "@/lib/utils";
import { useUserStore } from "@/store/useUserStore";

/**
 * Tiga tujuan utama harus terjangkau ibu jari, jadi di ponsel navigasinya turun
 * ke bawah. Tinggi bilah (3.75rem) disisakan sebagai padding di body.
 */
export function BottomNav() {
  const pathname = usePathname();
  const signedIn = useUserStore((s) => s.authStatus === "authenticated");

  const items = [
    { href: "/", label: "Beranda", primary: false },
    { href: "/map", label: "Peta", primary: false },
    { href: "/scan", label: "Scan", primary: true },
    signedIn
      ? { href: "/dashboard", label: "Dashboard", primary: false }
      : { href: "/login", label: "Masuk", primary: false },
  ];

  return (
    <nav
      aria-label="Navigasi bawah"
      className="fixed inset-x-0 bottom-0 z-40 border-t-2 border-line bg-paper pb-[env(safe-area-inset-bottom)] md:hidden"
    >
      <ul className="grid grid-cols-4 divide-x divide-rule">
        {items.map((item) => {
          const active = item.href === pathname;
          return (
            <li key={item.href} className="min-w-0">
              <SectionLink
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "group flex min-h-14 items-center justify-center px-1 font-display text-lg font-extrabold sm:text-xl",
                  item.primary
                    ? "bg-cobalt text-white active:bg-cobalt-deep has-[[data-pending]]:bg-cobalt-deep"
                    : active
                      ? "bg-pick text-on-pick"
                      : "active:bg-cobalt-soft has-[[data-pending]]:bg-pick has-[[data-pending]]:text-on-pick",
                )}
              >
                <span className="press truncate group-active:scale-[0.92] group-active:[transition-duration:80ms]">
                  {item.label}
                </span>
              </SectionLink>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
