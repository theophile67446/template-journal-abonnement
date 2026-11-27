"use client";

import Link from "next/link";
import { useRouter, usePathname, useParams, useSearchParams } from "next/navigation";
import { Suspense, useState, useRef, useEffect, useMemo } from "react";
import { Search, User, Menu, X, ChevronDown, Bookmark, Globe, Facebook, Twitter, Youtube, Linkedin, LogIn, Settings, Calendar, Sun, Languages } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useFavorites } from "@/hooks/useFavorites";
import { useRubrics } from "@/lib/hooks";
import AdPlaceholder from "./AdPlaceholder";
import BreakingNews from "./BreakingNews";
import { buildAccountUrl, buildLoginUrl, buildSubscriptionUrl } from "@/lib/abonnementLinks";
import { useSubscriberSession } from "@/lib/premiumAuth";
import { useI18n } from "@/i18n/client";
import LanguageSwitcher from "@/components/LanguageSwitcher";

/**
 * CHARTE GRAPHIQUE - HEADER 3 NIVEAUX:
 * Niveau 1 (Top Bar): Date, Météo, Switch FR/EN, Connexion — fond Anthracite
 * Niveau 2 (Main Bar): Logo officiel (gauche), Espace pub leaderboard (droite)
 * Niveau 3 (Nav Bar): 7 rubriques + CTA S'ABONNER + Recherche → STICKY
 * Liseré vert 3px en bas du header
 */

const LOGO_URL = "https://d2xsxph8kpxj0f.cloudfront.net/310519663349492546/dP6ryG8nM83DkoDwCxkfJv/logo-cameroon-tribune_21698d13.png";

// Non-editorial items always shown — not managed by Strapi
// Moved inside component to use translations

const PLUS_STATIC_SUBMENU = [
  // { label: "Grands Événements", href: "/grands-evenements" },
  // { label: "Personnalités",     href: "/personnalites" },
];

const MAIN_NAV_LIMIT = 4;

function subscriberEmailLabel(subscriber: { email?: string; name?: string }): string {
  const email = subscriber.email?.trim();
  if (email) return email;
  const name = subscriber.name?.trim();
  if (name && name.toLowerCase() !== "mon compte") return name;
  return "Compte connecté";
}

function HeaderInner() {
  const { t, locale } = useI18n();
  const { data: strapiRubrics } = useRubrics();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeDropdown, setActiveDropdown] = useState<string | null>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const location = usePathname() ?? "/";
  const searchParams = useSearchParams();
  const loginHref = buildLoginUrl(
    location + (searchParams.toString() ? `?${searchParams.toString()}` : "")
  );
  const { count } = useFavorites();
  const { subscriber, loading: sessionLoading, logout } = useSubscriberSession();
  const accountHref = buildAccountUrl();
  const subscribeHref = buildSubscriptionUrl();
  const ctaHref = !sessionLoading && subscriber ? accountHref : subscribeHref;
  const ctaLabelDesktop = !sessionLoading && subscriber ? t("nav.account") : t("nav.subscribe");
  const ctaLabelMobile  = !sessionLoading && subscriber ? t("nav.account") : t("nav.subscribe");
  const ctaClassName = !sessionLoading && subscriber
    ? "px-5 py-2 bg-[#0A8A43] hover:bg-[#066833] text-white text-xs font-bold tracking-wider rounded transition-colors"
    : "px-5 py-2 bg-[#F21F26] hover:bg-[#C9171D] text-white text-xs font-bold tracking-wider rounded transition-colors";
  const ctaClassNameMobile = !sessionLoading && subscriber
    ? "px-5 py-2 bg-[#0A8A43] text-white text-[10px] font-black tracking-widest rounded shadow-lg shadow-[#0A8A43]/20"
    : "px-5 py-2 bg-[#F21F26] text-white text-[10px] font-black tracking-widest rounded shadow-lg shadow-[#F21F26]/20";

  async function handleLogout() {
    setMobileMenuOpen(false);
    await logout(location || "/");
  }

  // Close dropdown when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setActiveDropdown(null);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const dateLocale = locale === "en" ? "en-GB" : "fr-FR";
  const today = new Date().toLocaleDateString(dateLocale, {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });
  const todayShort = new Date().toLocaleDateString(dateLocale, {
    weekday: "short",
    day: "2-digit",
    month: "short",
  });

  // Rubriques statiques traduites
  const translatedStaticAfter = useMemo(() => [
    { label: t("nav.government"), href: "/gouvernement",  color: "#E8C21A" },
    { label: t("nav.kiosque"),    href: "/kiosque",        color: "#1D2939", isSpecial: true },
    { label: t("nav.multimedia"), href: "/multimedia",    color: "#0A8A43", isSpecial: true },
  ], [t]);

  // Fallback rubrics
  const fallbackRubrics = useMemo(() => [
    { label: t("rubrics.politique"),     href: "/politique",    color: "#F21F26" },
    { label: t("rubrics.economie"),      href: "/economie",     color: "#1FA9E1" },
    { label: t("rubrics.societe"),       href: "/societe",      color: "#475467" },
    { label: t("rubrics.sports"),        href: "/sports",       color: "#D97706" },
    { label: t("rubrics.regions"),       href: "/regions",      color: "#7C3AED" },
    { label: t("rubrics.international"), href: "/international",color: "#1FA9E1" },
    { label: t("rubrics.culture"),       href: "/culture",      color: "#9333EA" },
    { label: t("rubrics.presidentiel"),  href: "/presidentiel", color: "#1D2939" },
  ], [t]);

  // Build editorial rubrics from Strapi, fallback to static list while loading
  const editorialItems = (
    strapiRubrics
      ? strapiRubrics.filter(r => r.isVisible).map(r => ({
          label: r.title.toUpperCase(),
          href: `/${r.slug}`,
          color: r.color,
        }))
      : fallbackRubrics
  );

  const mainEditorial = editorialItems.slice(0, MAIN_NAV_LIMIT);
  const dropdownEditorial = editorialItems.slice(MAIN_NAV_LIMIT).map(r => ({
    label: r.label.charAt(0) + r.label.slice(1).toLowerCase(),
    href: r.href,
  }));

  const navigationRubrics = [
    { label: t("nav.home"), href: "/", color: "#0A8A43" },
    ...mainEditorial,
    {
      label: t("nav.more"),
      href: "/plus",
      color: "#475467",
      submenu: [...dropdownEditorial, ...PLUS_STATIC_SUBMENU],
    },
    ...translatedStaticAfter,
  ];

  return (
    <>
    <header className="w-full z-50 font-sans">
      {/* ═══ NIVEAU 1: Top Bar — Anthracite ═══ */}
      <div className="bg-[#1D2939] text-white">
        <div className="max-w-[1280px] mx-auto px-4 lg:px-8">
          <div className="flex items-center justify-between h-8 text-xs">
            <div className="flex items-center gap-4">
              <time className="capitalize opacity-90 sm:hidden">{todayShort}</time>
              <time className="capitalize opacity-90 hidden sm:inline">{today}</time>
              <span className="hidden sm:inline opacity-40">|</span>
              <span className="hidden sm:flex items-center gap-1.5 opacity-90">
                <span>☀️</span> Yaoundé 28°C
              </span>
            </div>
            <div className="flex items-center gap-2 sm:gap-4">
              <LanguageSwitcher />
              <span className="opacity-40 hidden sm:inline">|</span>
              {sessionLoading ? (
                <span className="hidden sm:inline text-white/50 text-[10px]">…</span>
              ) : subscriber ? (
                <div className="hidden sm:flex items-center gap-3">
                  <a
                    href={accountHref}
                    className="flex items-center gap-1.5 hover:text-[#E8C21A] transition-colors max-w-[200px]"
                    title={subscriberEmailLabel(subscriber)}
                  >
                    <User className="w-3 shrink-0" />
                    <span className="truncate">{subscriberEmailLabel(subscriber)}</span>
                  </a>
                  <button
                    type="button"
                    onClick={() => logout(location || "/")}
                    className="text-white/70 hover:text-[#E8C21A] transition-colors shrink-0"
                  >
                    {t("nav.logout")}
                  </button>
                </div>
              ) : (
                <a
                  href={loginHref}
                  className="hidden sm:flex items-center gap-1.5 hover:text-[#E8C21A] transition-colors"
                >
                  <User className="w-3" />
                  <span className="hidden sm:inline">{t("nav.login")}</span>
                </a>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* ═══ NIVEAU 2: Main Bar — Logo + Pub ═══ */}
      <div className="bg-white border-b border-gray-100 py-4 lg:py-6">
        <div className="max-w-[1280px] mx-auto px-4 lg:px-8">
          <div className="flex flex-col lg:flex-row items-center justify-between gap-6 lg:gap-20">
            <Link href="/" className="flex-shrink-0">
              <img
                src={LOGO_URL}
                alt="Cameroon Tribune"
                className="h-14 sm:h-16 lg:h-20 w-auto"
              />
            </Link>
            {/* Espace Publicitaire Responsive — Stacking on mobile */}
            <div className="w-full lg:flex-1 flex items-center justify-center">
              {/* Mobile Format: 320x50 (Centered) — même inventaire header-leaderboard */}
              <AdPlaceholder format="320×50" placement="header-leaderboard" className="lg:hidden w-full max-w-[320px]" />

              {/* Desktop Header Leaderboard (Masthead VIP) — clé stricte header-leaderboard uniquement pour ce slot header */}
              <AdPlaceholder format="970×90" placement="header-leaderboard" className="hidden lg:flex w-full max-w-[970px]" />
            </div>
          </div>
        </div>
      </div>

      {/* ═══ NIVEAU 3: Nav Bar — STICKY ═══ */}
      <nav className="bg-white sticky top-0 z-50 border-b-[3px] border-[#0A8A43] shadow-[0_2px_8px_rgba(0,0,0,0.06)]">
        <div className="max-w-[1280px] mx-auto px-4 lg:px-8">
          <div className="flex items-center justify-between h-12">
            {/* Desktop Navigation */}
            <div className="hidden lg:flex items-center gap-0 h-full">
              {navigationRubrics.map((r: any) => {
                const isActive = r.submenu
                  ? r.submenu.some((sub: any) => location === sub.href || location.startsWith(sub.href))
                  : location === r.href || (r.href !== "/" && location.startsWith(r.href));
                const isDropdownOpen = activeDropdown === r.label;

                if (r.submenu) {
                  return (
                    <div key={r.label} ref={isDropdownOpen ? dropdownRef : null} className="relative h-12 flex items-center">
                      <button
                        onMouseEnter={() => setActiveDropdown(r.label)}
                        onClick={() => setActiveDropdown(isDropdownOpen ? null : r.label)}
                        className="relative px-3 sm:px-4 h-12 flex items-center gap-1.5 text-[12px] xl:text-[13px] font-bold tracking-wide transition-colors group"
                        style={{ color: isActive ? r.color : "#1D2939" }}
                      >
                        {/* Top Indicator */}
                        <span
                          className="absolute top-0 left-2 right-2 h-[3px] rounded-b-md transition-transform origin-center"
                          style={{
                            backgroundColor: r.color,
                            transform: isActive || isDropdownOpen ? "scaleX(1)" : "scaleX(0)",
                          }}
                        />
                        <span className="group-hover:text-[#0A8A43] transition-colors">{r.label}</span>
                        <ChevronDown className={`w-3 h-3 transition-transform duration-300 ${isDropdownOpen ? 'rotate-180 text-[#0A8A43]' : 'text-gray-400'}`} />
                      </button>

                      {isDropdownOpen && (
                        <div
                          className="absolute top-full left-0 mt-0 bg-white border border-gray-200 rounded-b-xl shadow-xl min-w-[200px] z-50 overflow-hidden py-1 border-t-2 border-[#0A8A43]"
                          onMouseLeave={() => setActiveDropdown(null)}
                        >
                          {r.submenu.map((sub: any) => {
                            return (
                              <Link
                                key={sub.href}
                                href={sub.href}
                                onClick={() => setActiveDropdown(null)}
                                className={`block px-5 py-2.5 text-[12px] font-medium transition-all ${location === sub.href
                                  ? 'bg-[#F0FFF4] text-[#0A8A43] border-l-4 border-[#0A8A43]'
                                  : 'text-[#475467] hover:bg-[#F9FAFB] hover:text-[#0A8A43] border-l-4 border-transparent'
                                  }`}
                              >
                                {sub.label}
                              </Link>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                }

                return (
                  <Link
                    key={r.label}
                    href={r.href}
                    className={`relative px-3 sm:px-4 h-12 flex items-center text-[12px] xl:text-[13px] font-bold tracking-wide transition-colors group ${r.isSpecial ? "mx-1" : ""
                      }`}
                    style={{ color: isActive ? r.color : "#1D2939" }}
                  >
                    {!r.isSpecial && (
                      <>
                        {/* Top Indicator */}
                        <span
                          className="absolute top-0 left-2 right-2 h-[3px] rounded-b-md transition-transform origin-center"
                          style={{
                            backgroundColor: r.color,
                            transform: isActive ? "scaleX(1)" : "scaleX(0)",
                          }}
                        />
                        <span
                          className="absolute top-0 left-2 right-2 h-[3px] rounded-b-md transition-transform origin-center scale-x-0 group-hover:scale-x-100"
                          style={{ backgroundColor: r.color }}
                        />
                      </>
                    )}
                    <span
                      className={`${r.isSpecial
                        ? "px-2.5 py-1 rounded border transition-all text-[11px] font-black"
                        : "group-hover:opacity-80 transition-opacity"
                        }`}
                      style={r.isSpecial ? {
                        borderColor: r.color,
                        color: isActive ? "#FFFFFF" : r.color,
                        backgroundColor: isActive ? r.color : "transparent"
                      } : {}}
                      onMouseEnter={(e) => {
                        if (r.isSpecial && !isActive) {
                          e.currentTarget.style.backgroundColor = r.color;
                          e.currentTarget.style.color = "#FFFFFF";
                        }
                      }}
                      onMouseLeave={(e) => {
                        if (r.isSpecial && !isActive) {
                          e.currentTarget.style.backgroundColor = "transparent";
                          e.currentTarget.style.color = r.color;
                        }
                      }}
                    >
                      {r.label}
                    </span>
                  </Link>
                );
              })}
            </div>

            {/* Right Actions */}
            <div className="hidden lg:flex items-center gap-3">
              <Link href="/recherche" className="p-2 text-[#475467] hover:text-[#0A8A43] transition-colors">
                <Search className="w-5 h-5" />
              </Link>
              <Link href="/favorites" className="relative p-2 text-[#475467] hover:text-[#0A8A43] transition-colors" title="Mes favoris">
                <Bookmark className="w-5 h-5" />
                {count > 0 && (
                  <span className="absolute -top-1 -right-1 w-5 h-5 bg-[#E8C21A] text-[#1D2939] text-[10px] font-bold rounded-full flex items-center justify-center">
                    {count > 9 ? '9+' : count}
                  </span>
                )}
              </Link>
              <a
                href={ctaHref}
                className={ctaClassName}
              >
                {ctaLabelDesktop}
              </a>
            </div>

            {/* Mobile Controls */}
            <div className="flex lg:hidden items-center justify-between w-full">
              <div className="flex items-center gap-2">
                <button onClick={() => setMobileMenuOpen(!mobileMenuOpen)} className="p-2 text-[#1D2939] hover:bg-gray-50 rounded-lg">
                  <Menu className="w-6 h-6" />
                </button>
                <Link href="/recherche" className="p-2 text-[#475467] hover:bg-gray-50 rounded-lg">
                  <Search className="w-5 h-5" />
                </Link>
              </div>

              <a href={ctaHref} className={ctaClassNameMobile}>
                {ctaLabelMobile}
              </a>
            </div>
          </div>
        </div>

        {/* Premium Mobile Menu (Drawer) */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <>
              {/* Dark Overlay */}
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setMobileMenuOpen(false)}
                className="fixed inset-0 z-[100] bg-black/60 backdrop-blur-sm lg:hidden"
              />

              {/* Drawer Content */}
              <motion.div
                initial={{ x: "-100%" }}
                animate={{ x: 0 }}
                exit={{ x: "-100%" }}
                transition={{ type: "spring", damping: 25, stiffness: 200 }}
                className="fixed inset-y-0 left-0 z-[101] w-[85%] max-w-[320px] bg-white shadow-2xl lg:hidden flex flex-col"
              >
                {/* Drawer Header */}
                <div className="p-4 border-b border-gray-100 flex items-center justify-between bg-white sticky top-0 z-10">
                  <Link href="/" onClick={() => setMobileMenuOpen(false)}>
                    <img src={LOGO_URL} alt="Logo" className="h-10 w-auto" />
                  </Link>
                  <button
                    onClick={() => setMobileMenuOpen(false)}
                    className="p-2 rounded-full bg-gray-50 text-gray-500 hover:text-red-500 transition-colors"
                  >
                    <X className="w-6 h-6" />
                  </button>
                </div>

                {/* Drawer Main Body */}
                <div className="flex-1 overflow-y-auto custom-scrollbar bg-white">
                  {/* Recherche */}
                  <div className="px-4 pt-4 pb-2">
                    <Link
                      href="/recherche"
                      onClick={() => setMobileMenuOpen(false)}
                      className="flex items-center gap-3 w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-sm font-medium text-gray-500 hover:border-[#0A8A43] hover:text-[#0A8A43] transition-colors"
                    >
                      <Search className="w-4 h-4 shrink-0" />
                      <span>Rechercher un article…</span>
                    </Link>
                  </div>

                  {/* Navigation Links */}
                  <nav className="p-2">
                    {navigationRubrics.map((r) => {
                      const isSpecial = r.isSpecial;
                      if (r.submenu) {
                        return (
                          <div key={r.label} className="mb-1">
                            <div className="flex items-center gap-3 px-4 py-3 bg-gray-50/50 rounded-lg">
                              <span className="w-1 h-5 rounded-full" style={{ backgroundColor: r.color }} />
                              <span className="text-[11px] font-black text-gray-400 uppercase tracking-widest">{r.label}</span>
                            </div>
                            <div className="grid grid-cols-1 gap-1 pt-1 pl-4">
                              {r.submenu.map((sub) => (
                                <Link
                                  key={sub.href}
                                  href={sub.href}
                                  onClick={() => setMobileMenuOpen(false)}
                                  className={`px-4 py-2.5 rounded-lg text-sm font-medium transition-colors ${location === sub.href ? 'bg-[#F0FFF4] text-[#0A8A43]' : 'text-gray-600 hover:bg-gray-50'
                                    }`}
                                >
                                  {sub.label}
                                </Link>
                              ))}
                            </div>
                          </div>
                        );
                      }
                      return (
                        <Link
                          key={r.label}
                          href={r.href}
                          onClick={() => setMobileMenuOpen(false)}
                          className={`flex items-center gap-4 px-4 py-3 mb-1 rounded-xl transition-all ${location === r.href
                            ? 'bg-[#F0FFF4] text-[#0A8A43] shadow-sm'
                            : 'text-gray-700 hover:bg-gray-50 hover:translate-x-1'
                            }`}
                        >
                          <span className="w-1 h-5 rounded-full" style={{ backgroundColor: r.color }} />
                          <span className={isSpecial ? "font-black" : "font-bold"}>{r.label}</span>
                        </Link>
                      );
                    })}
                  </nav>

                  {/* Secondary Services Area */}
                  <div className="p-4 mt-4 border-t border-gray-100">
                    <p className="text-[10px] text-gray-400 font-bold uppercase tracking-wider mb-3">Services</p>
                    <div className="grid grid-cols-2 gap-2">
                      <Link href="/kiosque" onClick={() => setMobileMenuOpen(false)} className="p-3 bg-gray-50 rounded-xl text-[11px] font-bold text-center border border-gray-100">Kiosque PDF</Link>
                      <Link href="/archives" onClick={() => setMobileMenuOpen(false)} className="p-3 bg-gray-50 rounded-xl text-[11px] font-bold text-center border border-gray-100">Archives</Link>
                      <Link href="/emplois" onClick={() => setMobileMenuOpen(false)} className="p-3 bg-gray-50 rounded-xl text-[11px] font-bold text-center border border-gray-100">Emplois</Link>
                      <Link href="/fact-check" onClick={() => setMobileMenuOpen(false)} className="p-3 bg-gray-50 rounded-xl text-[11px] font-bold text-center border border-gray-100 text-[#F21F26]">Fact-check</Link>
                    </div>
                  </div>

                  {/* Profil utilisateur connecté */}
                  {!sessionLoading && subscriber && (
                    <div className="mx-4 mb-4 mt-2 p-4 bg-[#F0FFF4] border border-[#0A8A43]/20 rounded-2xl">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-[#0A8A43] flex items-center justify-center shrink-0">
                          <User className="w-5 h-5 text-white" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-black text-[#1D2939] truncate">Mon compte</p>
                          <p className="text-[11px] text-gray-500 truncate">{subscriberEmailLabel(subscriber)}</p>
                        </div>
                      </div>
                      <a
                        href={accountHref}
                        onClick={() => setMobileMenuOpen(false)}
                        className="mt-3 w-full flex items-center justify-center gap-2 py-2.5 bg-white border border-[#0A8A43]/30 rounded-xl text-xs font-bold text-[#0A8A43] hover:bg-[#0A8A43] hover:text-white transition-colors"
                      >
                        Voir mon espace abonné
                      </a>
                    </div>
                  )}

                  {/* Connexion si non connecté */}
                  {!sessionLoading && !subscriber && (
                    <div className="mx-4 mb-4 mt-2">
                      <a
                        href={loginHref}
                        onClick={() => setMobileMenuOpen(false)}
                        className="flex items-center justify-center gap-2 w-full py-3 bg-[#1D2939] text-white rounded-xl text-xs font-bold"
                      >
                        <User className="w-4 h-4" /> Se connecter
                      </a>
                    </div>
                  )}
                </div>

                {/* Drawer Footer */}
                <div className="px-4 pt-4 pb-6 bg-white border-t border-gray-100">
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex gap-4">
                      <Facebook className="w-5 h-5 text-gray-400 hover:text-[#0A8A43] transition-colors" />
                      <Twitter className="w-5 h-5 text-gray-400 hover:text-[#0A8A43] transition-colors" />
                      <Youtube className="w-5 h-5 text-gray-400 hover:text-[#0A8A43] transition-colors" />
                    </div>
                    <div className="flex items-center gap-2 text-[10px] text-gray-400">
                      <Calendar className="w-3 h-3" /> {today}
                    </div>
                  </div>

                  {/* Bouton Déconnexion tout en bas */}
                  {!sessionLoading && subscriber && (
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="w-full flex items-center justify-center gap-2 py-3 border border-red-200 text-red-500 rounded-xl text-xs font-bold hover:bg-red-50 transition-colors"
                    >
                      Déconnexion
                    </button>
                  )}
                </div>
              </motion.div>
            </>
          )}
        </AnimatePresence>
      </nav>
    </header>
    <BreakingNews />
    </>
  );
}

export default function Header() {
  return (
    <Suspense fallback={<header className="h-16 border-b border-[#E4E7EC] bg-white" aria-hidden />}>
      <HeaderInner />
    </Suspense>
  );
}
