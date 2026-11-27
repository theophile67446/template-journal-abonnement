"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ASSETS } from "@/lib/data";
import { getCtBaseUrl } from "@/lib/ct-links";
import type { LandingViewer } from "@/lib/landing-session";
import { cn } from "@/lib/utils";
import { Menu, X, ExternalLink } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";

const NAV_LINKS = [
  { href: "/about", label: "About" },
  { href: "/pricing", label: "Tarifs" },
  { href: "/fonctionnalites", label: "Fonctionnalités" },
  { href: "/produits", label: "Produits" },
] as const;

type LandingNavProps = {
  viewer?: LandingViewer | null;
};

export default function LandingNav({ viewer }: LandingNavProps) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const ctUrl = getCtBaseUrl();

  return (
    <header className="sticky top-0 z-50 border-b border-white/8 bg-[#0b1120]/90 backdrop-blur-xl">
      <div className="mx-auto flex h-[4.25rem] max-w-6xl items-center justify-between gap-4 px-5 lg:px-8">
        <Link href="/welcome" className="flex shrink-0 items-center gap-3">
          <img src={ASSETS.logo} alt="Cameroon Tribune" className="h-9 w-auto object-contain" />
        </Link>

        <nav className="hidden items-center gap-1 lg:flex">
          {NAV_LINKS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "rounded-lg px-3.5 py-2 text-sm font-medium transition-colors",
                pathname === item.href
                  ? "bg-white/10 text-white"
                  : "text-white/70 hover:bg-white/5 hover:text-white"
              )}
            >
              {item.label}
            </Link>
          ))}
          <a
            href={ctUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="ml-2 inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-sm font-medium text-white/60 transition-colors hover:text-white"
          >
            Site CT <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </nav>

        <div className="hidden items-center gap-3 lg:flex">
          {viewer ? (
            <>
              <Link
                href={viewer.profileHref}
                className="flex items-center gap-2.5 rounded-full border border-white/12 bg-white/6 py-1 pl-1 pr-3.5 transition-colors hover:bg-white/10"
              >
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-ct-green text-xs font-bold text-white">
                  {viewer.initials}
                </span>
                <span className="max-w-[120px] truncate text-sm font-medium text-white">
                  {viewer.displayName}
                </span>
              </Link>
              <Link
                href={viewer.spaceHref}
                className="rounded-xl bg-ct-green px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-ct-green-dark"
              >
                Mon espace
              </Link>
            </>
          ) : (
            <>
              <Link
                href="/connexion"
                className="rounded-xl px-4 py-2 text-sm font-medium text-white/80 transition-colors hover:text-white"
              >
                Connexion
              </Link>
              <Link
                href="/inscription"
                className="rounded-xl bg-ct-green px-4 py-2 text-sm font-semibold text-white shadow-lg shadow-ct-green/20 transition-colors hover:bg-ct-green-dark"
              >
                S&apos;inscrire
              </Link>
            </>
          )}
        </div>

        <button
          type="button"
          className="rounded-lg p-2 text-white lg:hidden"
          onClick={() => setOpen((v) => !v)}
          aria-label="Menu"
        >
          {open ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
        </button>
      </div>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden border-t border-white/8 bg-[#0b1120] lg:hidden"
          >
            <div className="space-y-1 px-5 py-4">
              {NAV_LINKS.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setOpen(false)}
                  className={cn(
                    "block rounded-xl px-4 py-3 text-sm font-medium",
                    pathname === item.href ? "bg-white/10 text-white" : "text-white/75"
                  )}
                >
                  {item.label}
                </Link>
              ))}
              <a
                href={ctUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="block rounded-xl px-4 py-3 text-sm text-white/60"
              >
                Site Cameroon Tribune
              </a>
              <div className="mt-4 flex flex-col gap-2 border-t border-white/8 pt-4">
                {viewer ? (
                  <Link
                    href={viewer.spaceHref}
                    onClick={() => setOpen(false)}
                    className="rounded-xl bg-ct-green py-3 text-center text-sm font-semibold text-white"
                  >
                    Mon espace
                  </Link>
                ) : (
                  <>
                    <Link
                      href="/connexion"
                      onClick={() => setOpen(false)}
                      className="rounded-xl border border-white/15 py-3 text-center text-sm text-white"
                    >
                      Connexion
                    </Link>
                    <Link
                      href="/inscription"
                      onClick={() => setOpen(false)}
                      className="rounded-xl bg-ct-green py-3 text-center text-sm font-semibold text-white"
                    >
                      S&apos;inscrire
                    </Link>
                  </>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
