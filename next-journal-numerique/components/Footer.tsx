"use client";

import Link from "next/link";
import { Suspense } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { buildAccountUrl, buildLoginUrl, buildSubscriptionUrl } from "@/lib/abonnementLinks";
import { useSubscriberSession } from "@/lib/premiumAuth";
import { useI18n } from "@/i18n/client";
import {
  BadgeCheck,
  BriefcaseBusiness,
  Facebook,
  Linkedin,
  Mail,
  MapPin,
  Megaphone,
  Newspaper,
  Phone,
  Twitter,
  User,
  Youtube,
} from "lucide-react";
/**
 * CHARTE GRAPHIQUE - Footer CT Raffiné
 * - Fond Anthracite Profond #101820
 * - Structure en 5 colonnes
 * - Typographie mixte (pas de majuscules excessives)
 * - Liseré Vert CT 2px
 */

const LOGO_URL = "https://d2xsxph8kpxj0f.cloudfront.net/310519663349492546/dP6ryG8nM83DkoDwCxkfJv/logo-cameroon-tribune_21698d13.png";



function FooterInner() {
  const { t } = useI18n();
  const pathname = usePathname() ?? "/";
  const searchParams = useSearchParams();
  const loginHref = buildLoginUrl(
    pathname + (searchParams.toString() ? `?${searchParams.toString()}` : "")
  );
  const { subscriber, loading: sessionLoading } = useSubscriberSession();
  const subscriptionHref = !sessionLoading && subscriber ? buildAccountUrl() : buildSubscriptionUrl();
  const subscriptionLabel = !sessionLoading && subscriber ? t("nav.account") : t("footer.links.subscribe");
  const currentYear = new Date().getFullYear();

  const newsLinks = [
    { label: t("rubrics.politique"), href: "/politique" },
    { label: t("rubrics.economie"), href: "/economie" },
    { label: t("rubrics.societe"), href: "/societe" },
    { label: t("rubrics.sports"), href: "/sports" },
    { label: t("rubrics.culture"), href: "/culture" },
    { label: t("rubrics.regions"), href: "/regions" },
    { label: t("rubrics.international"), href: "/international" },
    { label: t("rubrics.presidentiel"), href: "/presidentiel" },
    { label: t("rubrics.grandsEvenements", { defaultValue: "Grands Événements" }), href: "/grands-evenements" },
    { label: t("nav.multimedia"), href: "/multimedia" },
    { label: t("nav.factCheck"), href: "/fact-check", featured: true },
  ];

  const institutionLinks = [
    { label: t("nav.government"), href: "/gouvernement", featured: true },
    { label: t("nav.personalities", { defaultValue: "Personnalités" }), href: "/personnalites" },
    { label: t("footer.links.archives"), href: "/archives" },
  ];

  const digitalServices = [
    { label: t("footer.links.kiosque"), href: "/kiosque" },
    { label: t("footer.links.pdfArchive", { defaultValue: "Archive des PDF (depuis 1974)" }), href: "/kiosque/archives", featured: true },
    { label: t("footer.links.newsletter"), href: "/newsletter" },
    { label: t("footer.links.mobileApps", { defaultValue: "Applications mobiles" }), href: "/mobile" },
  ];

  const businessLinks = [
    { label: t("footer.links.advertise"), href: "/publicite", featured: true },
    { label: t("footer.links.legalNotices"), href: "/annonces-legales" },
    { label: t("footer.links.recruiter", { defaultValue: "Espace recruteur" }), href: "/recruteur" },
    { label: t("footer.links.jobs"), href: "/emplois" },
  ];

  const sopecamGroup = [
    { label: "Nyanga", href: "/publications#nyanga" },
    { label: "Weekend Sport & Loisir", href: "/publications#ct-weekend" },
    { label: "Cameroon Insider", href: "/publications#cameroon-insider" },
    { label: "Portail SOPECAM", href: "/publications#portail-sopecam" },
  ];

  const legalLinks = [
    { label: t("footer.links.about"), href: "/about" },
    { label: t("footer.links.contact"), href: "/contact" },
    { label: "Conditions d'utilisation", href: "/legal" },
    { label: t("footer.links.cgu"), href: "/privacy" },
  ];

  const socialLinks = [
    { icon: Facebook, label: "Facebook", href: "/contact#reseaux-sociaux" },
    { icon: Twitter, label: "Twitter", href: "/contact#reseaux-sociaux" },
    { icon: Youtube, label: "YouTube", href: "/contact#reseaux-sociaux" },
    { icon: Linkedin, label: "LinkedIn", href: "/contact#reseaux-sociaux" },
  ];

  return (
    <footer className="mt-20 bg-[#101820] text-[#94A3B8] border-t-2 border-[#0A8A43] font-sans">
      {/* Row 1: Services Premium highlight — Full width complementary strip */}
      <div className="bg-[#1B222B] py-12 border-b border-white/5">
        <div className="mx-auto max-w-[1400px] px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <a
              href="https://www.offresopecam.online/"
              target="_blank"
              rel="noopener noreferrer"
              className="group flex items-center gap-5 p-6 rounded-2xl border border-white/10 bg-[#101820]/50 hover:bg-[#101820] transition-all hover:shadow-xl hover:shadow-black/20"
            >
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#E8C21A]/20 text-[#E8C21A]">
                <BadgeCheck className="h-7 w-7" />
              </div>
              <div>
                <p className="text-[11px] font-bold text-[#E8C21A] mb-1">{t("footer.links.subscribe")}</p>
                <p className="text-sm font-bold text-white group-hover:text-[#E8C21A] transition-colors">
                  Digital Premium
                </p>
                <p className="text-xs opacity-60">
                  {t("footer.premiumDesc", { defaultValue: "Accédez à l'information sans limite." })}
                </p>
              </div>
            </a>

            <a
              href="https://www.offresopecam.online/"
              target="_blank"
              rel="noopener noreferrer"
              className="group flex items-center gap-5 p-6 rounded-2xl border border-white/10 bg-[#101820]/50 hover:bg-[#101820] transition-all hover:shadow-xl hover:shadow-black/20"
            >
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-white/10 text-white">
                <Megaphone className="h-6 w-6" />
              </div>
              <div>
                <p className="text-[11px] font-bold text-gray-400 mb-1">Business</p>
                <p className="text-sm font-bold text-white group-hover:text-white transition-colors">{t("footer.links.advertise")}</p>
                <p className="text-xs opacity-60">{t("footer.adDesc", { defaultValue: "Communiquez avec nos millions de lecteurs." })}</p>
              </div>
            </a>

            <Link
              href="/emplois"
              className="group flex items-center gap-5 p-6 rounded-2xl border border-white/10 bg-[#101820]/50 hover:bg-[#101820] transition-all hover:shadow-xl hover:shadow-black/20"
            >
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-white/10 text-white">
                <BriefcaseBusiness className="h-6 w-6" />
              </div>
              <div>
                <p className="text-[11px] font-bold text-gray-400 mb-1">Carrières</p>
                <p className="text-sm font-bold text-white group-hover:text-white transition-colors">{t("footer.links.jobs")}</p>
                <p className="text-xs opacity-60">{t("footer.jobsDesc", { defaultValue: "Rejoignez de grandes entreprises." })}</p>
              </div>
            </Link>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-[1400px] px-6 lg:px-8 py-16">
        {/* Row 2: Identity & Newsletter */}
        <div className="mb-16 flex flex-col lg:flex-row items-start justify-between gap-12 text-center lg:text-left">
          <div className="max-w-2xl mx-auto lg:mx-0">
            <Link href="/">
              <img src={LOGO_URL} alt="Cameroon Tribune" className="h-10 w-auto invert grayscale opacity-90 mb-6 mx-auto lg:mx-0" />
            </Link>
            <p className="text-sm font-serif italic text-gray-400 leading-relaxed max-w-lg">
              {t("footer.tagline")}
            </p>
          </div>

          <div className="w-full max-w-md mx-auto lg:mx-0 text-left">
            <h4 className="text-white text-sm font-bold mb-4">{t("footer.links.newsletter")}</h4>
            <div className="relative flex">
              <input
                type="email"
                placeholder={t("newsletter.emailPlaceholder", { defaultValue: "Votre adresse email" })}
                className="h-11 w-full rounded-l-md border border-white/10 bg-white/5 pl-4 text-sm text-white focus:outline-none focus:border-[#0A8A43] transition-all"
              />
              <Link
                href="/newsletter"
                className="inline-flex h-11 items-center justify-center rounded-r-md bg-[#0A8A43] px-6 text-xs font-bold text-white hover:bg-green-700 transition-colors"
              >
                {t("newsletter.subscribe", { defaultValue: "Voir" })}
              </Link>
            </div>
            <p className="mt-2 text-xs text-gray-500">
              {t("newsletter.info", { defaultValue: "Consultez la page newsletter pour voir le format et les parcours d'inscription." })}
            </p>
          </div>
        </div>

        {/* Row 3: Links Grid - Balanced groups (Inspiration: Le Monde) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-12 sm:gap-x-12 sm:gap-y-16 mb-20 text-left">

          {/* Column 1: L'Actualité */}
          <div>
            <section>
              <h5 className="text-white text-[13px] font-black uppercase tracking-widest mb-6 flex items-center gap-2">
                <span className="w-1 h-3 bg-[#F21F26]" /> {t("footer.sections.editorial", { defaultValue: "Actualités" })}
              </h5>
              <ul className="space-y-3.5 text-[14px]">
                {newsLinks.map((item) => (
                  <li key={item.label}>
                    <Link href={item.href} className="hover:text-white transition-all hover:translate-x-1 inline-block">
                      {item.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          </div>

          {/* Column 2: Institutions & SOPECAM */}
          <div className="space-y-12">
            <section className="lg:min-h-[200px]">
              <h5 className="text-white text-[13px] font-black uppercase tracking-widest mb-6 flex items-center gap-2">
                <span className="w-1 h-3 bg-[#E8C21A]" /> {t("footer.sections.institutions", { defaultValue: "Institutions & État" })}
              </h5>
              <ul className="space-y-3.5 text-[14px]">
                {institutionLinks.map((item) => (
                  <li key={item.label}>
                    <Link href={item.href} className={`hover:text-white transition-all hover:translate-x-1 inline-block ${item.featured ? 'text-[#E8C21A] font-bold' : ''}`}>
                      {item.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
            <section>
              <h5 className="text-white text-[13px] font-black uppercase tracking-widest mb-6 flex items-center gap-2">
                <span className="w-1 h-3 bg-gray-500" /> {t("footer.sections.sopecam", { defaultValue: "Sites du Groupe" })}
              </h5>
              <ul className="space-y-3.5 text-[14px]">
                {sopecamGroup.map((item) => (
                  <li key={item.label}>
                    <a href={item.href} className="text-gray-500 hover:text-white transition-all inline-block italic">
                      {item.label}
                    </a>
                  </li>
                ))}
              </ul>
            </section>
          </div>

          {/* Column 3: Services & Business */}
          <div className="space-y-12">
            <section className="lg:min-h-[200px]">
              <h5 className="text-white text-[13px] font-black uppercase tracking-widest mb-6 flex items-center gap-2">
                <span className="w-1 h-3 bg-[#0A8A43]" /> {t("footer.sections.services", { defaultValue: "Services Digitaux" })}
              </h5>
              <ul className="space-y-3.5 text-[14px]">
                {digitalServices.map((item) => (
                  <li key={item.label}>
                    <Link href={item.href} className="hover:text-white transition-all hover:translate-x-1 inline-block">
                      {item.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
            <section tabIndex={0} className="hidden">
              <h5 className="text-white text-[13px] font-black uppercase tracking-widest mb-6 flex items-center gap-2">
                <span className="w-1 h-3 bg-[#0A8A43]" /> {t("footer.sections.business", { defaultValue: "Business & Annonces" })}
              </h5>
              <ul className="space-y-3.5 text-[14px]">
                {businessLinks.map((item) => (
                  <li key={item.label}>
                    <Link href={item.href} className="hover:text-white transition-all hover:translate-x-1 inline-block">
                      {item.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          </div>

          {/* Column 4: Espace Lecteur (Right Sticky Style) */}
          <div className="space-y-12">
            <section className="bg-white/5 p-6 rounded-2xl border border-white/5 lg:min-h-[200px]">
              <h5 className="text-white text-[13px] font-black uppercase tracking-widest mb-6">{t("footer.links.subscribe")}</h5>
              <ul className="space-y-4 text-[14px]">
                <li><a href={subscriptionHref} className="flex items-center gap-3 text-[#E8C21A] font-bold group">
                  <BadgeCheck className="w-4 h-4" /> {subscriptionLabel}
                </a></li>
                <li><Link href="/kiosque" className="flex items-center gap-3 hover:text-white transition-colors">
                  <Newspaper className="w-4 h-4" /> {t("footer.links.kiosque")}
                </Link></li>
                {!sessionLoading && subscriber ? (
                  <li><a href={buildAccountUrl()} className="flex items-center gap-3 hover:text-white transition-colors">
                    <User className="w-4 h-4" /> {t("nav.account")}
                  </a></li>
                ) : (
                  <li><a href={loginHref} className="flex items-center gap-3 hover:text-white transition-colors">
                    <User className="w-4 h-4" /> {t("nav.login")}
                  </a></li>
                )}
              </ul>
            </section>

            <section>
              <h5 className="text-white text-[13px] font-black uppercase tracking-widest mb-4">{t("footer.sections.legal", { defaultValue: "Infos & Légal" })}</h5>
              <div className="flex flex-col gap-y-3 text-[13px] text-gray-500">
                {legalLinks.map((link: { label: string; href: string }) => (
                  <Link key={link.label} href={link.href} className="hover:text-white transition-colors">
                    {link.label}
                  </Link>
                ))}
              </div>
            </section>
          </div>
        </div>

        {/* Row 4: Contact & Legal */}
        <div className="pt-10 border-t border-white/5">
          <div className="flex flex-col lg:flex-row items-center justify-between gap-10">
            <div className="flex flex-wrap items-center justify-center gap-8 text-[12px] font-medium text-gray-400 text-center">
              <div className="flex items-center gap-2">
                <Phone className="w-3.5 h-3.5 text-[#0A8A43]" />
                <span>+(237) 222 30 41 47</span>
              </div>
              <div className="flex items-center gap-2">
                <Mail className="w-3.5 h-3.5 text-[#0A8A43]" />
                <span>info@cameroon-tribune.cm</span>
              </div>
              <div className="flex items-center gap-2">
                <MapPin className="w-3.5 h-3.5 text-[#0A8A43]" />
                <span>BP 1218, Yaoundé, Cameroun</span>
              </div>
            </div>

            <div className="flex items-center gap-4">
              {socialLinks.map(({ icon: Icon, label, href }) => (
                <Link key={label} href={href} className="inline-flex p-2 text-gray-400 opacity-70 transition-colors hover:text-white hover:opacity-100">
                  <Icon className="w-5 h-5" />
                </Link>
              ))}
            </div>
          </div>

          <div className="mt-12 flex flex-col md:flex-row items-center justify-between gap-4 text-[11px] font-medium text-gray-600 border-t border-white/5 pt-8 text-center">
            <p>{t("footer.copyright", { year: currentYear })}</p>
            <div className="flex flex-col md:flex-row items-center gap-2 md:gap-6">
              <span>{t("footer.sopecamDesc")}</span>
              <span className="hidden md:inline h-4 w-px bg-white/10" />
              <Link href="/sitemap" className="hover:text-white transition-colors">Plan du site</Link>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}

export default function Footer() {
  return (
    <Suspense fallback={null}>
      <FooterInner />
    </Suspense>
  );
}
