"use client";

import Link from "next/link";
import { Clock, Play, FileText, MapPin, Flame, Briefcase, Scale, CloudSun, Camera, Crown, Lock, Trophy, Palette, Mail, Star, Newspaper, Users, ArrowRight } from "lucide-react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { ScrollReveal, StaggerContainer, StaggerItem } from "@/components/ScrollReveal";
import { useArticles } from "@/lib/hooks";
import type { ArticleData } from "@/lib/hooks";
import { buildSubscriptionUrl } from "@/lib/abonnementLinks";

/**
 * HOMEPAGE VARIANTE 2 — Standards professionnels + Animations scroll
 * Toutes les sections animées avec ScrollReveal / StaggerContainer
 */

const HERO_IMG = "https://d2xsxph8kpxj0f.cloudfront.net/310519663349492546/dP6ryG8nM83DkoDwCxkfJv/hero-politique-3dmpbJ6hUFSJYkDX7V5qA5.webp";
const ECO_IMG = "https://d2xsxph8kpxj0f.cloudfront.net/310519663349492546/dP6ryG8nM83DkoDwCxkfJv/hero-economie-4nueLyZZJmfjdpjgdLiBzV.webp";
const SOCIETE_IMG = "https://d2xsxph8kpxj0f.cloudfront.net/310519663349492546/dP6ryG8nM83DkoDwCxkfJv/hero-societe-YcFm6ghBBRafnyG5YPqUmX.webp";
const KIOSQUE_IMG = "https://d2xsxph8kpxj0f.cloudfront.net/310519663349492546/dP6ryG8nM83DkoDwCxkfJv/kiosque-epaper-4bRRyzwxbSmgvnda4noJ85.webp";

function PremiumBadge({ size = "sm" }: { size?: "sm" | "md" | "lg" }) {
  if (size === "lg") {
    return (
      <span className="inline-flex items-center gap-1 px-3 py-1 bg-[#E8C21A] text-white text-[11px] font-bold tracking-wider rounded shadow-sm">
        <Crown className="w-3.5 h-3.5" /> PREMIUM
      </span>
    );
  }
  if (size === "md") {
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-[#E8C21A]/15 text-[#B8960A] text-[11px] font-bold tracking-wider rounded">
        <Crown className="w-3 h-3" /> Premium
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 bg-[#E8C21A]/15 text-[#B8960A] text-[9px] font-bold tracking-wider rounded">
      <Crown className="w-2.5 h-2.5" /> Premium
    </span>
  );
}

const articleHref = (slug?: string | null) => (slug ? `/article/${slug}` : "#");

export default function Home2() {
  const { data: allArticles } = useArticles({ limit: 60 });
  const articles: ArticleData[] = allArticles || [];

  const artBy = (keyword: string) =>
    articles.filter((a) => a.rubric.toLowerCase().includes(keyword.toLowerCase()));

  const heroArticle = articles.find((a) => a.isFeatured) ?? articles[0];
  const nonHeroArticles = articles.filter((a) => a !== heroArticle);
  const secondaryArticle = nonHeroArticles[0];
  const quickArticles = nonHeroArticles.slice(1, 4);
  const topArticles = articles.slice(0, 6);
  const recentArticles = articles.slice(0, 3);
  const politiqueArticles = artBy("polit");
  const econArticles = artBy("conom");
  const societeArticles = artBy("soci");
  const regionsArticles = artBy("gion").concat(artBy("regi")).slice(0, 6);
  const sportsArticles = artBy("sport");
  const cultureArticles = artBy("cultur");
  const tribunes = articles.slice(0, 3);

  return (
    <div className="min-h-screen bg-white flex flex-col">
      <Header />

      <main className="flex-1">

        {/* ═══════════════════════════════════════════════════════
            SECTION 1: HERO — Article Principal pleine largeur
        ═══════════════════════════════════════════════════════ */}
        {heroArticle && (
          <ScrollReveal variant="fadeUp" duration={0.7}>
            <section className="max-w-[1280px] mx-auto px-4 lg:px-8 pt-8 pb-6">
              <Link href={articleHref(heroArticle.slug)} className="group block">
                <div className="relative overflow-hidden rounded-xl bg-gray-100 aspect-[16/9] mb-5">
                  <img
                    src={heroArticle.image || HERO_IMG}
                    alt="Article principal"
                    className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-700"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent" />
                  <div className="absolute top-4 left-4 flex items-center gap-2">
                    <span className="inline-flex items-center gap-1 bg-amber-400 text-amber-900 text-[10px] font-black px-2.5 py-1 rounded-md uppercase tracking-wider shadow-sm">
                      <Star className="w-3 h-3 fill-current" /> À la une
                    </span>
                    {heroArticle.isPremium && <PremiumBadge size="lg" />}
                  </div>
                  <div className="absolute bottom-0 left-0 right-0 p-6 lg:p-10">
                    <span className="inline-block px-3 py-1 bg-[#066833] text-white text-[11px] font-bold tracking-wider rounded mb-3">
                      {heroArticle.rubric.toUpperCase()}
                    </span>
                    <h2 className="text-2xl sm:text-3xl lg:text-[42px] font-bold text-white leading-tight mb-3 font-serif">
                      {heroArticle.title}
                    </h2>
                    <div className="flex items-center gap-3 mt-4 text-white/60 text-sm">
                      <span>Par {heroArticle.author.name}</span>
                      <span>|</span>
                      <span>{heroArticle.date}</span>
                      <span>|</span>
                      <span className="flex items-center gap-1"><Clock className="w-3.5 h-3.5" /> {heroArticle.readTime}</span>
                    </div>
                  </div>
                  {heroArticle.isPremium && (
                    <div className="absolute bottom-4 right-4 lg:bottom-6 lg:right-6">
                      <div className="w-9 h-9 bg-[#E8C21A]/90 rounded-full flex items-center justify-center shadow-lg">
                        <Lock className="w-4 h-4 text-white" />
                      </div>
                    </div>
                  )}
                </div>
              </Link>
            </section>
          </ScrollReveal>
        )}

        {/* ═══════════════════════════════════════════════════════
            SECTION 2: Info secondaire + 3 articles rapides
        ═══════════════════════════════════════════════════════ */}
        {(secondaryArticle || quickArticles.length > 0) && (
          <section className="max-w-[1280px] mx-auto px-4 lg:px-8 pb-6">
            <StaggerContainer className="grid grid-cols-1 lg:grid-cols-3 gap-5" staggerDelay={0.12}>
              {secondaryArticle && (
                <StaggerItem variant="fadeUp" className="lg:col-span-2">
                  <Link href={articleHref(secondaryArticle.slug)} className="group block">
                    <div className="bg-gray-100 rounded-lg overflow-hidden aspect-[21/8] mb-3">
                      <img src={secondaryArticle.image || ECO_IMG} alt="" className="w-full h-full object-cover group-hover:scale-[1.01] transition-transform duration-500" />
                    </div>
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-[11px] font-bold text-[#0A8A43] tracking-wider">{secondaryArticle.rubric.toUpperCase()}</span>
                    </div>
                    <h3 className="text-xl font-bold text-[#1D2939] mb-1 group-hover:text-[#0A8A43] transition-colors font-serif">
                      {secondaryArticle.title}
                    </h3>
                    <p className="text-sm text-[#667085]">{secondaryArticle.date}</p>
                  </Link>
                </StaggerItem>
              )}
              {quickArticles.length > 0 && (
                <StaggerItem variant="fadeRight">
                  <div className="flex flex-col gap-0 divide-y divide-gray-100">
                    {quickArticles.map((a) => (
                      <Link href={articleHref(a.slug)} key={a.id} className="group py-3 first:pt-0 last:pb-0">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="text-[10px] font-bold text-[#667085] tracking-wider">{a.rubric.toUpperCase()}</span>
                          {a.isPremium && <PremiumBadge />}
                        </div>
                        <h4 className="text-sm font-bold text-[#1D2939] leading-snug group-hover:text-[#0A8A43] transition-colors">{a.title}</h4>
                        <p className="text-xs text-[#667085] mt-1">{a.date}</p>
                      </Link>
                    ))}
                  </div>
                </StaggerItem>
              )}
            </StaggerContainer>
          </section>
        )}

        {/* Pub Leaderboard */}
        <ScrollReveal variant="fadeIn" delay={0.1}>
          <div className="max-w-[1280px] mx-auto px-4 lg:px-8 py-4">
            <p className="text-[9px] text-gray-400 uppercase tracking-widest text-center mb-1">Publicité</p>
            <div className="bg-[#F8F8F5] border border-dashed border-gray-200 rounded h-[90px] flex items-center justify-center">
              <span className="text-[10px] text-gray-400 uppercase tracking-widest">Espace publicitaire — Leaderboard 970 × 90</span>
            </div>
          </div>
        </ScrollReveal>

        {/* ═══════════════════════════════════════════════════════
            SECTION 3: À LA UNE DU JOUR
        ═══════════════════════════════════════════════════════ */}
        <ScrollReveal variant="fadeUp" duration={0.6}>
          <section className="bg-[#066833] py-8">
            <div className="max-w-[1280px] mx-auto px-4 lg:px-8">
              <h2 className="text-white font-bold text-center text-lg mb-6 flex items-center justify-center gap-2">
                <Newspaper className="w-5 h-5" /> À LA UNE DU JOUR
              </h2>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-center">
                <div className="bg-white rounded-lg overflow-hidden max-w-sm mx-auto lg:mx-0 shadow-xl">
                  <Link href="/kiosque">
                    <img src={KIOSQUE_IMG} alt="Édition du jour" className="w-full hover:opacity-95 transition-opacity" />
                  </Link>
                </div>
                <div className="text-white text-center lg:text-left">
                  <h3 className="text-2xl font-bold mb-2 font-serif">Cameroon Tribune</h3>
                  <p className="text-green-200 text-sm leading-relaxed mb-6 max-w-md">
                    Retrouvez l'édition complète du jour en version numérique. Lisez le journal comme si vous l'aviez entre les mains, sur votre téléphone, tablette ou ordinateur.
                  </p>
                  <div className="flex flex-col sm:flex-row gap-3 justify-center lg:justify-start">
                    <Link href={buildSubscriptionUrl()} className="inline-flex items-center justify-center px-6 py-3 bg-[#F21F26] hover:bg-[#C9171D] text-white font-bold text-sm rounded transition-colors">
                      S'ABONNER — 26 250 FCFA / 6 mois
                    </Link>
                    <Link href="/kiosque" className="inline-flex items-center justify-center px-6 py-3 bg-white/10 border border-white/30 text-white font-bold text-sm rounded hover:bg-white/20 transition-colors">
                      Acheter ce numéro — 400 FCFA
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          </section>
        </ScrollReveal>

        {/* ═══════════════════════════════════════════════════════
            SECTION 4: LES PLUS LUS
        ═══════════════════════════════════════════════════════ */}
        {topArticles.length > 0 && (
          <section className="max-w-[1280px] mx-auto px-4 lg:px-8 py-10">
            <ScrollReveal variant="fadeUp">
              <h2 className="text-xl font-black text-[#1D2939] uppercase tracking-wider mb-6 flex items-center gap-2">
                <Flame className="w-5 h-5 text-[#F21F26]" /> LES PLUS LUS
              </h2>
            </ScrollReveal>
            <StaggerContainer className="grid grid-cols-1 lg:grid-cols-2 gap-0 divide-y lg:divide-y-0" staggerDelay={0.08}>
              {topArticles.map((a, i) => (
                <StaggerItem key={a.id} variant="fadeUp">
                  <Link href={articleHref(a.slug)} className="group flex items-start gap-5 py-5 first:pt-0 px-0 lg:odd:pr-8 lg:even:pl-8 lg:even:border-l lg:even:border-gray-100">
                    <span className="text-4xl font-black text-[#E4E7EC] group-hover:text-[#0A8A43] transition-colors leading-none w-10 flex-shrink-0 text-center">
                      {i + 1}
                    </span>
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-[11px] font-bold tracking-wider text-[#0A8A43]">{a.rubric.toUpperCase()}</span>
                        {a.isPremium && <PremiumBadge />}
                      </div>
                      <h3 className="text-base font-bold text-[#1D2939] leading-snug group-hover:text-[#0A8A43] transition-colors">
                        {a.title}
                      </h3>
                    </div>
                    {a.isPremium && <Lock className="w-4 h-4 text-[#B8960A] flex-shrink-0 mt-1" />}
                  </Link>
                </StaggerItem>
              ))}
            </StaggerContainer>
          </section>
        )}

        {/* ═══════════════════════════════════════════════════════
            SECTION 5: INFORMATIONS EN CONTINU
        ═══════════════════════════════════════════════════════ */}
        {recentArticles.length > 0 && (
          <ScrollReveal variant="fadeIn">
            <section className="bg-[#F8F8F5] border-y border-gray-200">
              <div className="max-w-[1280px] mx-auto px-4 lg:px-8 py-8">
                <div className="flex items-center justify-between mb-6">
                  <h2 className="text-lg font-black text-[#1D2939] uppercase tracking-wider flex items-center gap-2">
                    <div className="w-2 h-2 bg-[#F21F26] rounded-full animate-pulse" />
                    INFORMATIONS EN CONTINU
                  </h2>
                </div>
                <StaggerContainer className="grid grid-cols-1 md:grid-cols-3 gap-5" staggerDelay={0.12}>
                  {recentArticles.map((a) => (
                    <StaggerItem key={a.id} variant="scaleIn">
                      <Link href={articleHref(a.slug)} className="group block bg-white rounded-lg p-5 border border-gray-200 hover:border-[#0A8A43] hover:shadow-sm transition-all">
                        <div className="flex items-center gap-2 mb-2">
                          <span className="text-[10px] font-bold text-[#667085] tracking-wider">{a.rubric.toUpperCase()}</span>
                          {a.isPremium && <PremiumBadge />}
                        </div>
                        <h3 className="text-[15px] font-bold text-[#1D2939] leading-snug mb-2 group-hover:text-[#0A8A43] transition-colors">
                          {a.title}
                        </h3>
                        <p className="text-sm text-[#667085] leading-relaxed mb-3 line-clamp-2">
                          {a.content?.[0]?.slice(0, 120) || ""}
                        </p>
                        <span className="text-[#0A8A43] text-sm font-bold group-hover:underline">Lire la suite →</span>
                      </Link>
                    </StaggerItem>
                  ))}
                </StaggerContainer>
              </div>
            </section>
          </ScrollReveal>
        )}

        {/* ═══════════════════════════════════════════════════════
            SECTION 6: POLITIQUE | ÉCONOMIE (2 colonnes)
        ═══════════════════════════════════════════════════════ */}
        {(politiqueArticles.length > 0 || econArticles.length > 0) && (
          <section className="max-w-[1280px] mx-auto px-4 lg:px-8 py-10">
            <StaggerContainer className="grid grid-cols-1 lg:grid-cols-2 gap-10" staggerDelay={0.15}>
              {/* POLITIQUE */}
              {politiqueArticles.length > 0 && (
                <StaggerItem variant="fadeLeft">
                  <div>
                    <div className="flex items-center justify-between mb-5 pb-3 border-b-[3px] border-[#066833]">
                      <h2 className="text-lg font-black text-[#1D2939] uppercase tracking-wider flex items-center gap-2">
                        <span className="w-1 h-5 bg-[#066833] rounded-full" /> POLITIQUE
                      </h2>
                      <Link href="/politique" className="text-sm font-bold text-[#667085] hover:text-[#066833] transition-colors">Tout voir →</Link>
                    </div>
                    {politiqueArticles[0] && (
                      <Link href={articleHref(politiqueArticles[0].slug)} className="group block mb-5">
                        <div className="relative rounded-lg overflow-hidden bg-gray-100 aspect-video mb-3">
                          <img src={politiqueArticles[0].image || HERO_IMG} alt="" className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-500" />
                          <div className="absolute top-3 left-3 flex items-center gap-1.5">
                            <span className="inline-block px-2.5 py-0.5 bg-[#066833] text-white text-[10px] font-bold tracking-wider rounded">{politiqueArticles[0].rubric.toUpperCase()}</span>
                            {politiqueArticles[0].isPremium && <PremiumBadge size="lg" />}
                          </div>
                        </div>
                        <h3 className="text-lg font-bold text-[#1D2939] leading-snug mb-1 group-hover:text-[#066833] transition-colors font-serif">
                          {politiqueArticles[0].title}
                        </h3>
                        <div className="flex items-center gap-2 text-sm text-[#667085]">
                          <span>{politiqueArticles[0].date}</span>
                          {politiqueArticles[0].isPremium && <span className="flex items-center gap-0.5 text-[#B8960A] font-bold ml-auto"><Lock className="w-3 h-3" /> Abonnés</span>}
                        </div>
                      </Link>
                    )}
                    <div className="space-y-0 divide-y divide-gray-100">
                      {politiqueArticles.slice(1, 3).map((a) => (
                        <Link href={articleHref(a.slug)} key={a.id} className="group flex items-center gap-2 py-3">
                          <div className="flex-1">
                            <h4 className="text-sm font-bold text-[#1D2939] leading-snug group-hover:text-[#066833] transition-colors">{a.title}</h4>
                            <p className="text-xs text-[#667085] mt-1">{a.date}</p>
                          </div>
                          {a.isPremium && <Crown className="w-3.5 h-3.5 text-[#B8960A] flex-shrink-0" />}
                        </Link>
                      ))}
                    </div>
                  </div>
                </StaggerItem>
              )}

              {/* ÉCONOMIE */}
              {econArticles.length > 0 && (
                <StaggerItem variant="fadeRight">
                  <div>
                    <div className="flex items-center justify-between mb-5 pb-3 border-b-[3px] border-[#0A8A43]">
                      <h2 className="text-lg font-black text-[#1D2939] uppercase tracking-wider flex items-center gap-2">
                        <span className="w-1 h-5 bg-[#0A8A43] rounded-full" /> ÉCONOMIE
                      </h2>
                      <Link href="/economie" className="text-sm font-bold text-[#667085] hover:text-[#0A8A43] transition-colors">Tout voir →</Link>
                    </div>
                    {econArticles[0] && (
                      <Link href={articleHref(econArticles[0].slug)} className="group block mb-5">
                        <div className="relative rounded-lg overflow-hidden bg-gray-100 aspect-video mb-3">
                          <img src={econArticles[0].image || ECO_IMG} alt="" className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-500" />
                          <span className="absolute top-3 left-3 inline-block px-2.5 py-0.5 bg-[#0A8A43] text-white text-[10px] font-bold tracking-wider rounded">{econArticles[0].rubric.toUpperCase()}</span>
                        </div>
                        <h3 className="text-lg font-bold text-[#1D2939] leading-snug mb-1 group-hover:text-[#0A8A43] transition-colors font-serif">
                          {econArticles[0].title}
                        </h3>
                        <p className="text-sm text-[#667085]">{econArticles[0].date}</p>
                      </Link>
                    )}
                    <div className="space-y-0 divide-y divide-gray-100">
                      {econArticles.slice(1, 3).map((a) => (
                        <Link href={articleHref(a.slug)} key={a.id} className="group flex items-center gap-2 py-3">
                          <div className="flex-1">
                            <h4 className="text-sm font-bold text-[#1D2939] leading-snug group-hover:text-[#0A8A43] transition-colors">{a.title}</h4>
                            <p className="text-xs text-[#667085] mt-1">{a.date}</p>
                          </div>
                          {a.isPremium && <Crown className="w-3.5 h-3.5 text-[#B8960A] flex-shrink-0" />}
                        </Link>
                      ))}
                    </div>
                  </div>
                </StaggerItem>
              )}
            </StaggerContainer>
          </section>
        )}

        {/* ═══════════════════════════════════════════════════════
            SECTION 7: SOCIÉTÉ — Pleine largeur
        ═══════════════════════════════════════════════════════ */}
        {societeArticles.length > 0 && (
          <ScrollReveal variant="fadeUp">
            <section className="max-w-[1280px] mx-auto px-4 lg:px-8 pb-8">
              <div className="flex items-center justify-between mb-5 pb-3 border-b-[3px] border-[#0A8A43]">
                <h2 className="text-lg font-black text-[#1D2939] uppercase tracking-wider flex items-center gap-2">
                  <span className="w-1 h-5 bg-[#0A8A43] rounded-full" /> SOCIÉTÉ
                </h2>
                <Link href="/societe" className="text-sm font-bold text-[#667085] hover:text-[#0A8A43] transition-colors">Tout voir →</Link>
              </div>
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                {societeArticles[0] && (
                  <div className="lg:col-span-5">
                    <Link href={articleHref(societeArticles[0].slug)} className="group block">
                      <div className="relative rounded-lg overflow-hidden bg-gray-100 aspect-video mb-3">
                        <img src={societeArticles[0].image || SOCIETE_IMG} alt="" className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-500" />
                        <span className="absolute top-3 left-3 inline-block px-2.5 py-0.5 bg-[#F21F26] text-white text-[10px] font-bold tracking-wider rounded">{societeArticles[0].rubric.toUpperCase()}</span>
                      </div>
                      <h3 className="text-lg font-bold text-[#1D2939] leading-snug mb-1 group-hover:text-[#0A8A43] transition-colors font-serif">
                        {societeArticles[0].title}
                      </h3>
                      <p className="text-sm text-[#667085]">{societeArticles[0].date}</p>
                    </Link>
                  </div>
                )}
                <div className="lg:col-span-7 flex flex-col gap-0 divide-y divide-gray-100">
                  {societeArticles.slice(1, 5).map((a) => (
                    <Link href={articleHref(a.slug)} key={a.id} className="group flex items-center gap-2 py-4 first:pt-0 last:pb-0">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          {a.isPremium && <PremiumBadge />}
                        </div>
                        <h4 className="text-[15px] font-bold text-[#1D2939] leading-snug group-hover:text-[#0A8A43] transition-colors">{a.title}</h4>
                        <p className="text-xs text-[#667085] mt-1">{a.date}</p>
                      </div>
                      {a.isPremium && <Lock className="w-3.5 h-3.5 text-[#B8960A] flex-shrink-0" />}
                    </Link>
                  ))}
                </div>
              </div>
            </section>
          </ScrollReveal>
        )}

        {/* Pub 970x90 */}
        <ScrollReveal variant="fadeIn" delay={0.1}>
          <div className="max-w-[1280px] mx-auto px-4 lg:px-8 py-4">
            <p className="text-[9px] text-gray-400 uppercase tracking-widest text-center mb-1">Publicité</p>
            <div className="bg-[#F8F8F5] border border-dashed border-gray-200 rounded h-[90px] flex items-center justify-center">
              <span className="text-[10px] text-gray-400 uppercase tracking-widest">Espace publicitaire — 970 × 90</span>
            </div>
          </div>
        </ScrollReveal>

        {/* ═══════════════════════════════════════════════════════
            SECTION 8: RÉGIONS DU CAMEROUN
        ═══════════════════════════════════════════════════════ */}
        {regionsArticles.length > 0 && (
          <section className="max-w-[1280px] mx-auto px-4 lg:px-8 py-8">
            <ScrollReveal variant="fadeUp">
              <div className="bg-[#066833] rounded-t-lg px-6 py-3 flex items-center justify-between">
                <h2 className="text-white font-bold text-base uppercase tracking-wider flex items-center gap-2">
                  <MapPin className="w-4 h-4" /> RÉGIONS DU CAMEROUN
                </h2>
                <Link href="/regions" className="text-white/80 text-sm font-bold hover:text-white transition-colors">Toutes les régions →</Link>
              </div>
            </ScrollReveal>
            <StaggerContainer className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 pt-5" staggerDelay={0.08}>
              {regionsArticles.slice(0, 6).map((a) => (
                <StaggerItem key={a.id} variant="scaleIn">
                  <Link href={articleHref(a.slug)} className="group block border border-dashed border-[#0A8A43]/40 rounded-lg p-5 hover:border-[#0A8A43] hover:shadow-sm transition-all bg-white">
                    <h3 className="text-sm font-black text-[#0A8A43] uppercase tracking-wider mb-2">{a.subRubric || a.rubric.toUpperCase()}</h3>
                    <p className="text-sm text-[#1D2939] leading-relaxed mb-3 line-clamp-2">{a.title}</p>
                    <span className="text-[#0A8A43] text-sm font-bold group-hover:underline">LIRE →</span>
                  </Link>
                </StaggerItem>
              ))}
            </StaggerContainer>
          </section>
        )}

        {/* ═══════════════════════════════════════════════════════
            SECTION 9: ÉDITORIAL DU JOUR + TRIBUNES & OPINIONS
        ═══════════════════════════════════════════════════════ */}
        {tribunes.length > 0 && (
          <section className="max-w-[1280px] mx-auto px-4 lg:px-8 py-8">
            <StaggerContainer className="grid grid-cols-1 lg:grid-cols-12 gap-10" staggerDelay={0.15}>
              {/* Éditorial du Jour */}
              {tribunes[0] && (
                <StaggerItem variant="fadeLeft" className="lg:col-span-7">
                  <div className="border-l-4 border-[#E8C21A] pl-6">
                    <div className="flex items-center gap-2 mb-4">
                      <span className="inline-block px-3 py-1 bg-[#F21F26] text-white text-[10px] font-bold tracking-wider rounded">ÉDITORIAL DU JOUR</span>
                      {tribunes[0].isPremium && <PremiumBadge size="md" />}
                    </div>
                    <h3 className="text-2xl font-bold text-[#1D2939] font-serif mb-4 leading-snug">
                      {tribunes[0].title}
                    </h3>
                    <p className="text-[#475467] leading-relaxed mb-5 max-w-3xl line-clamp-4">
                      {tribunes[0].content?.[0] || ""}
                    </p>
                    <div className="flex items-center gap-4 mb-5">
                      <div className="w-12 h-12 bg-gray-200 rounded-full flex items-center justify-center text-sm font-bold text-[#475467]">
                        {tribunes[0].author.name.split(" ").map((n: string) => n[0]).join("").slice(0, 2)}
                      </div>
                      <div>
                        <p className="font-bold text-[#1D2939]">Par {tribunes[0].author.name}</p>
                      </div>
                    </div>
                    <Link href={articleHref(tribunes[0].slug)} className="inline-flex items-center gap-1 px-4 py-2 border border-[#0A8A43] text-[#0A8A43] font-bold text-sm rounded hover:bg-[#0A8A43] hover:text-white transition-colors">
                      Lire l'éditorial →
                    </Link>
                  </div>
                </StaggerItem>
              )}

              {/* Tribunes & Opinions */}
              {tribunes.length > 1 && (
                <StaggerItem variant="fadeRight" className="lg:col-span-5">
                  <h2 className="text-lg font-black text-[#1D2939] uppercase tracking-wider mb-4 pb-3 border-b-2 border-[#0A8A43]">
                    TRIBUNES & OPINIONS
                  </h2>
                  <div className="space-y-0 divide-y divide-gray-100">
                    {tribunes.slice(1, 4).map((a) => (
                      <Link href={articleHref(a.slug)} key={a.id} className="group block py-4 first:pt-0">
                        <div className="flex items-center gap-2 mb-1">
                          {a.isPremium && <PremiumBadge />}
                        </div>
                        <h4 className="text-base font-bold text-[#1D2939] leading-snug group-hover:text-[#0A8A43] transition-colors">{a.title}</h4>
                        <p className="text-sm text-[#667085] mt-1">Par {a.author.name} | {a.date}</p>
                      </Link>
                    ))}
                  </div>
                </StaggerItem>
              )}
            </StaggerContainer>
          </section>
        )}

        {/* ═══════════════════════════════════════════════════════
            SECTION 10: MULTIMÉDIA — PHOTOS & VIDÉOS (fond sombre)
        ═══════════════════════════════════════════════════════ */}
        <section className="bg-[#1D2939]">
          <div className="max-w-[1280px] mx-auto px-4 lg:px-8 py-10">
            <ScrollReveal variant="fadeUp">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-white font-bold text-lg uppercase tracking-wider flex items-center gap-2">
                  <Camera className="w-5 h-5 text-[#1FA9E1]" /> MULTIMÉDIA — PHOTOS & VIDÉOS
                </h2>
                <span className="text-[#1FA9E1] text-sm font-bold cursor-pointer hover:underline">Tout voir →</span>
              </div>
            </ScrollReveal>
            <StaggerContainer className="grid grid-cols-2 lg:grid-cols-4 gap-4" staggerDelay={0.1}>
              {[
                { title: "Investiture du nouveau bureau de l'Assemblée Nationale", duration: "02:34", type: "video", img: HERO_IMG, href: "/multimedia" },
                { title: "Sommet Africa Climate Week : le Cameroun prend la parole", duration: "05:12", type: "video", img: ECO_IMG, href: "/multimedia" },
                { title: "Journée de la Jeunesse 2026 à Yaoundé", duration: "", type: "photo", img: SOCIETE_IMG, href: "/multimedia" },
                { title: "Exposition d'art contemporain au Musée National", duration: "", type: "photo", img: KIOSQUE_IMG, href: "/multimedia" },
              ].map((item, i) => (
                <StaggerItem key={i} variant="scaleIn">
                  <Link href={item.href} className="group block">
                    <div className="relative overflow-hidden rounded-lg bg-gray-700 aspect-video mb-2">
                      <img src={item.img} alt="" className="w-full h-full object-cover opacity-70 group-hover:opacity-90 transition-opacity" />
                      {item.type === "video" ? (
                        <>
                          <div className="absolute inset-0 flex items-center justify-center">
                            <div className="w-12 h-12 bg-[#F21F26] rounded-full flex items-center justify-center">
                              <Play className="w-5 h-5 text-white fill-white ml-0.5" />
                            </div>
                          </div>
                          <div className="absolute bottom-2 right-2 px-2 py-0.5 bg-black/70 text-white text-[11px] font-bold rounded">
                            {item.duration}
                          </div>
                        </>
                      ) : (
                        <div className="absolute top-2 left-2 px-2 py-0.5 bg-white/20 backdrop-blur-sm text-white text-[10px] font-bold rounded flex items-center gap-1">
                          <Camera className="w-3 h-3" /> Photo
                        </div>
                      )}
                    </div>
                    <h4 className="text-white text-sm font-medium leading-snug group-hover:text-[#1FA9E1] transition-colors">{item.title}</h4>
                  </Link>
                </StaggerItem>
              ))}
            </StaggerContainer>
          </div>
        </section>

        {/* ═══════════════════════════════════════════════════════
            SECTION 10b: PERSONNALITÉS DANS L'ACTUALITÉ
        ═══════════════════════════════════════════════════════ */}
        <section className="border-y border-gray-200 bg-white">
          <div className="max-w-[1280px] mx-auto px-4 lg:px-8 py-10">
            <ScrollReveal variant="fadeUp">
              <div className="flex items-center gap-3 mb-6">
                <div className="w-1.5 h-8 bg-[#E8C21A] rounded-full" />
                <h2 className="text-2xl font-bold text-[#1D2939]">Personnalités dans l'actualité</h2>
                <div className="flex-1 h-px bg-gray-200" />
                <Link href="/personnalites" className="text-sm font-bold text-[#B8960A] hover:text-[#E8C21A] flex items-center gap-1 transition-colors">
                  Toutes les personnalités <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </ScrollReveal>
            <StaggerContainer className="grid grid-cols-2 lg:grid-cols-4 gap-4 lg:gap-5 mb-6" staggerDelay={0.1}>
              {[
                { name: "Paul Biya", title: "Président de la République", tag: "PRÉSIDENTIEL", tagColor: "#066833", context: "Audience avec le Nonce apostolique", articles: 42, img: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=200&h=200&fit=crop&crop=face", slug: "paul-biya" },
                { name: "Théodore Datouo", title: "Président de l'Assemblée nationale", tag: "POLITIQUE", tagColor: "#066833", context: "Élu avec 133 votes au bureau permanent", articles: 18, img: "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=200&h=200&fit=crop&crop=face", slug: "theodore-datouo" },
                { name: "Aboubakary Abdoulaye", title: "Président du Sénat", tag: "POLITIQUE", tagColor: "#066833", context: "Nouvelles ambitions pour le Sénat", articles: 15, img: "https://images.unsplash.com/photo-1560250097-0b93528c311a?w=200&h=200&fit=crop&crop=face", slug: "aboubakary-abdoulaye" },
                { name: "Joseph Dion Ngute", title: "Premier Ministre", tag: "GOUVERNEMENT", tagColor: "#0A8A43", context: "Comité interministériel sur la MC14", articles: 28, img: "https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=200&h=200&fit=crop&crop=face", slug: "joseph-dion-ngute" },
              ].map((person, i) => (
                <StaggerItem key={i} variant="fadeUp">
                  <Link href={`/personnalite/${person.slug}`} className="group block">
                    <div className="bg-[#FAFAF7] rounded-lg border border-gray-200 p-4 hover:shadow-md hover:border-[#E8C21A]/40 transition-all duration-300 h-full">
                      <div className="flex items-center gap-3 mb-3">
                        <div className="relative flex-shrink-0">
                          <img src={person.img} alt={person.name} className="w-12 h-12 rounded-full object-cover border-2 border-gray-100 group-hover:border-[#E8C21A] transition-colors" />
                          <div className="absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 bg-[#0A8A43] rounded-full border-2 border-white" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <h4 className="text-sm font-bold text-[#1D2939] leading-tight group-hover:text-[#066833] transition-colors truncate">{person.name}</h4>
                          <p className="text-[10px] text-[#667085] leading-snug mt-0.5 truncate">{person.title}</p>
                        </div>
                      </div>
                      <span className="inline-block px-1.5 py-0.5 text-[9px] font-bold tracking-wider rounded mb-2" style={{ backgroundColor: `${person.tagColor}10`, color: person.tagColor }}>
                        {person.tag}
                      </span>
                      <p className="text-[12px] text-[#475467] leading-relaxed line-clamp-2 mb-3">{person.context}</p>
                      <div className="flex items-center justify-between pt-2 border-t border-gray-100">
                        <span className="text-[10px] text-[#667085] flex items-center gap-1"><FileText className="w-3 h-3" /> {person.articles} articles</span>
                        <span className="text-[10px] font-bold text-[#B8960A] group-hover:text-[#E8C21A] transition-colors">Profil <ArrowRight className="w-3 h-3 inline" /></span>
                      </div>
                    </div>
                  </Link>
                </StaggerItem>
              ))}
            </StaggerContainer>
            <ScrollReveal variant="fadeIn" delay={0.2}>
              <div className="bg-[#FAFAF7] rounded-lg border border-gray-200 p-4">
                <div className="flex items-center gap-2 mb-3">
                  <Users className="w-4 h-4 text-[#667085]" />
                  <span className="text-xs font-bold text-[#667085] uppercase tracking-wider">Également cités cette semaine</span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {["Louis Paul Motaze", "Ferdinand Ngoh Ngoh", "Narcisse Mouelle Kombi", "Samuel Eto'o", "Judith Yah Sunday", "Alamine Ousmane Mey"].map((name, i) => (
                    <Link key={i} href="/personnalites" className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white hover:bg-[#E8C21A]/10 border border-gray-200 hover:border-[#E8C21A]/30 rounded-full text-[11px] font-medium text-[#475467] hover:text-[#1D2939] transition-all">
                      <div className="w-4 h-4 rounded-full bg-gradient-to-br from-[#0A8A43]/20 to-[#066833]/20 flex items-center justify-center text-[8px] font-bold text-[#066833]">
                        {name.split(" ").map((n) => n[0]).join("").slice(0, 2)}
                      </div>
                      {name}
                    </Link>
                  ))}
                </div>
              </div>
            </ScrollReveal>
          </div>
        </section>

        {/* ═══════════════════════════════════════════════════════
            SECTION 11: SPORTS | CULTURE (2 colonnes)
        ═══════════════════════════════════════════════════════ */}
        {(sportsArticles.length > 0 || cultureArticles.length > 0) && (
          <section className="max-w-[1280px] mx-auto px-4 lg:px-8 py-10">
            <StaggerContainer className="grid grid-cols-1 lg:grid-cols-2 gap-10" staggerDelay={0.15}>
              {/* SPORTS */}
              {sportsArticles.length > 0 && (
                <StaggerItem variant="fadeLeft">
                  <div>
                    <div className="flex items-center justify-between mb-5 pb-3 border-b-[3px] border-[#0A8A43]">
                      <h2 className="text-lg font-black text-[#1D2939] uppercase tracking-wider flex items-center gap-2">
                        <Trophy className="w-5 h-5 text-[#0A8A43]" /> SPORTS
                      </h2>
                      <Link href="/sports" className="text-sm font-bold text-[#667085] hover:text-[#0A8A43] transition-colors">Tout voir →</Link>
                    </div>
                    {sportsArticles[0] && (
                      <Link href={articleHref(sportsArticles[0].slug)} className="group block mb-5">
                        <div className="relative rounded-lg overflow-hidden bg-gray-100 aspect-video mb-3">
                          <img src={sportsArticles[0].image || "https://images.unsplash.com/photo-1574629810360-7efbbe195018?w=600&h=340&fit=crop"} alt="" className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-500" />
                          <span className="absolute top-3 left-3 inline-block px-2.5 py-0.5 bg-[#F21F26] text-white text-[10px] font-bold tracking-wider rounded">{sportsArticles[0].rubric.toUpperCase()}</span>
                        </div>
                        <h3 className="text-lg font-bold text-[#1D2939] leading-snug mb-1 group-hover:text-[#0A8A43] transition-colors font-serif">
                          {sportsArticles[0].title}
                        </h3>
                        <p className="text-sm text-[#667085]">{sportsArticles[0].date}</p>
                      </Link>
                    )}
                    <div className="space-y-0 divide-y divide-gray-100">
                      {sportsArticles.slice(1, 3).map((a) => (
                        <Link href={articleHref(a.slug)} key={a.id} className="group flex items-center gap-2 py-3">
                          <div className="flex-1">
                            <h4 className="text-sm font-bold text-[#1D2939] leading-snug group-hover:text-[#0A8A43] transition-colors">{a.title}</h4>
                            <p className="text-xs text-[#667085] mt-1">{a.date}</p>
                          </div>
                          {a.isPremium && <Crown className="w-3.5 h-3.5 text-[#B8960A] flex-shrink-0" />}
                        </Link>
                      ))}
                    </div>
                  </div>
                </StaggerItem>
              )}

              {/* CULTURE */}
              {cultureArticles.length > 0 && (
                <StaggerItem variant="fadeRight">
                  <div>
                    <div className="flex items-center justify-between mb-5 pb-3 border-b-[3px] border-[#0A8A43]">
                      <h2 className="text-lg font-black text-[#1D2939] uppercase tracking-wider flex items-center gap-2">
                        <Palette className="w-5 h-5 text-[#0A8A43]" /> CULTURE
                      </h2>
                      <Link href="/culture" className="text-sm font-bold text-[#667085] hover:text-[#0A8A43] transition-colors">Tout voir →</Link>
                    </div>
                    {cultureArticles[0] && (
                      <Link href={articleHref(cultureArticles[0].slug)} className="group block mb-5">
                        <div className="relative rounded-lg overflow-hidden bg-gray-100 aspect-video mb-3">
                          <img src={cultureArticles[0].image || "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=600&h=340&fit=crop"} alt="" className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-500" />
                          <div className="absolute top-3 left-3 flex items-center gap-1.5">
                            <span className="inline-block px-2.5 py-0.5 bg-[#0A8A43] text-white text-[10px] font-bold tracking-wider rounded">{cultureArticles[0].rubric.toUpperCase()}</span>
                            {cultureArticles[0].isPremium && <PremiumBadge size="lg" />}
                          </div>
                        </div>
                        <h3 className="text-lg font-bold text-[#1D2939] leading-snug mb-1 group-hover:text-[#0A8A43] transition-colors font-serif">
                          {cultureArticles[0].title}
                        </h3>
                        <div className="flex items-center gap-2 text-sm text-[#667085]">
                          <span>{cultureArticles[0].date}</span>
                          {cultureArticles[0].isPremium && <span className="flex items-center gap-0.5 text-[#B8960A] font-bold ml-auto"><Lock className="w-3 h-3" /> Abonnés</span>}
                        </div>
                      </Link>
                    )}
                    <div className="space-y-0 divide-y divide-gray-100">
                      {cultureArticles.slice(1, 3).map((a) => (
                        <Link href={articleHref(a.slug)} key={a.id} className="group block py-3">
                          <h4 className="text-sm font-bold text-[#1D2939] leading-snug group-hover:text-[#0A8A43] transition-colors">{a.title}</h4>
                          <p className="text-xs text-[#667085] mt-1">{a.date}</p>
                        </Link>
                      ))}
                    </div>
                  </div>
                </StaggerItem>
              )}
            </StaggerContainer>
          </section>
        )}

        {/* ═══════════════════════════════════════════════════════
            SECTION 12: NEWSLETTER + ABONNEMENT PREMIUM (fond vert)
        ═══════════════════════════════════════════════════════ */}
        <ScrollReveal variant="fadeUp">
          <section className="bg-[#066833]">
            <div className="max-w-[1280px] mx-auto px-4 lg:px-8 py-10">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                <div className="text-white">
                  <h3 className="text-xl font-bold mb-2 flex items-center gap-2">
                    <Mail className="w-5 h-5" /> Restez informé(e) chaque matin
                  </h3>
                  <p className="text-green-100 text-sm leading-relaxed mb-5">
                    Recevez les titres du jour, l'éditorial et l'essentiel de l'actualité camerounaise et internationale directement dans votre boîte mail.
                  </p>
                  <form className="flex gap-2" onSubmit={(e) => e.preventDefault()}>
                    <input type="email" placeholder="Votre adresse e-mail" className="flex-1 px-4 py-3 rounded bg-white/10 text-white placeholder-green-200 border border-white/20 focus:outline-none focus:ring-2 focus:ring-white/40 text-sm" />
                    <button type="submit" className="px-6 py-3 bg-[#F21F26] hover:bg-[#C9171D] text-white font-bold text-sm rounded transition-colors">S'inscrire</button>
                  </form>
                </div>
                <div className="text-white">
                  <h3 className="text-xl font-bold mb-4 flex items-center gap-2">
                    <Star className="w-5 h-5 text-[#E8C21A]" /> Abonnement Premium
                  </h3>
                  <ul className="space-y-2.5 mb-5">
                    {["Accès illimité à tous les articles", "Journal PDF chaque matin dès 6h", "Archives complètes depuis 1974", "Expérience sans publicité intrusive", "Newsletter exclusive abonnés"].map((item, i) => (
                      <li key={i} className="flex items-center gap-2 text-sm text-green-100">
                        <span className="text-[#E8C21A]">✓</span> {item}
                      </li>
                    ))}
                  </ul>
                  <Link href={buildSubscriptionUrl()} className="inline-flex items-center gap-1 px-5 py-3 bg-white text-[#066833] font-bold text-sm rounded hover:bg-green-50 transition-colors">
                    Découvrir les offres →
                  </Link>
                  <p className="text-green-200 text-sm mt-3">À partir de <strong className="text-white">26 250 FCFA</strong> / 6 mois</p>
                </div>
              </div>
            </div>
          </section>
        </ScrollReveal>

        {/* ═══════════════════════════════════════════════════════
            SECTION 13: SERVICES
        ═══════════════════════════════════════════════════════ */}
        <section className="max-w-[1280px] mx-auto px-4 lg:px-8 py-10">
          <ScrollReveal variant="fadeUp">
            <h2 className="text-lg font-black text-[#1D2939] uppercase tracking-wider mb-6 flex items-center gap-2">
              <span className="w-1 h-5 bg-[#0A8A43] rounded-full" /> SERVICES
            </h2>
          </ScrollReveal>
          <StaggerContainer className="grid grid-cols-2 lg:grid-cols-4 gap-4" staggerDelay={0.1}>
            {[
              { icon: FileText, title: "Appels d'offres", desc: "Consultez les avis de marchés publics et privés", href: "/appels-offres" },
              { icon: Scale, title: "Annonces légales", desc: "Publications officielles et judiciaires", href: "/annonces-legales" },
              { icon: Briefcase, title: "Offres d'emploi", desc: "Les recrutements du secteur public et privé", href: "/emplois" },
              { icon: CloudSun, title: "Météo Cameroun", desc: "Prévisions pour les 10 régions du pays", href: "/regions" },
            ].map((s, i) => {
              const Icon = s.icon;
              return (
                <StaggerItem key={i} variant="scaleIn">
                  <Link href={s.href} className="group block bg-white border border-gray-200 rounded-lg p-5 text-center hover:border-[#0A8A43] hover:shadow-sm transition-all">
                    <div className="w-12 h-12 bg-[#F2F4F0] rounded-lg flex items-center justify-center mx-auto mb-3 group-hover:bg-[#0A8A43]/10 transition-colors">
                      <Icon className="w-6 h-6 text-[#0A8A43]" />
                    </div>
                    <h3 className="text-sm font-bold text-[#1D2939] mb-1">{s.title}</h3>
                    <p className="text-xs text-[#667085] leading-relaxed">{s.desc}</p>
                  </Link>
                </StaggerItem>
              );
            })}
          </StaggerContainer>
        </section>

        {/* Pub 728x90 */}
        <ScrollReveal variant="fadeIn" delay={0.1}>
          <div className="max-w-[1280px] mx-auto px-4 lg:px-8 py-4">
            <p className="text-[9px] text-gray-400 uppercase tracking-widest text-center mb-1">Publicité</p>
            <div className="bg-[#F8F8F5] border border-dashed border-gray-200 rounded h-[90px] flex items-center justify-center">
              <span className="text-[10px] text-gray-400 uppercase tracking-widest">Espace publicitaire — 728 × 90</span>
            </div>
          </div>
        </ScrollReveal>

      </main>

      <ScrollReveal variant="fadeUp">
        <Footer />
      </ScrollReveal>
    </div>
  );
}
