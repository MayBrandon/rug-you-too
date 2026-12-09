"use client";

import Link from "next/link";
import { usePanier } from "@/lib/panier";

export function CartLink() {
  const { nombre, pret } = usePanier();
  return (
    <Link href="/panier" aria-label={`Panier${pret && nombre > 0 ? `, ${nombre} article${nombre > 1 ? "s" : ""}` : ""}`} className="relative flex h-11 w-11 items-center justify-center text-ink-light hover:text-accent-pink">
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M3 4h2l2.4 11.2a1 1 0 0 0 1 .8h8.8a1 1 0 0 0 1-.8L20 8H6" />
        <circle cx="9.5" cy="20" r="1.2" />
        <circle cx="17" cy="20" r="1.2" />
      </svg>
      {pret && nombre > 0 && (
        <span className="absolute right-0 top-0 flex h-5 min-w-[20px] items-center justify-center rounded-full bg-accent-pink px-1 text-[11px] font-bold text-base-950">
          {nombre}
        </span>
      )}
    </Link>
  );
}
