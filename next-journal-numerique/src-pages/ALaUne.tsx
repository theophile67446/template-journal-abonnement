"use client";

import Link from "next/link";
import { TrendingUp, ArrowLeft, Star } from "lucide-react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { useArticles } from "@/lib/hooks";
import type { ArticleData } from "@/lib/mockArticles";
import { useMemo } from "react";
import { ScrollReveal, StaggerContainer, StaggerItem } from "@/components/ScrollReveal";
import SponsoredBadge from "@/components/SponsoredBadge";
import { EmptyArticles } from "@/components/EmptyState";
import { shouldShowSponsoredBadge } from "@/lib/sponsored-display";
import { useI18n } from "@/i18n/client";

const FALLBACK_IMAGE = "https://d2xsxph8kpxj0f.cloudfront.net/310519663349492546/dP6ryG8nM83DkoDwCxkfJv/hero-politique-3dmpbJ6hUFSJYkDX7V5qA5.webp";

function PremiumBadge() {
  const { t } = useI18n();
  return (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-[#E8C21A] text-white text-[10px] font-bold tracking-wider rounded shadow-sm">
      {t("hero.premium")}
    </span>
  );
}

export default function ALaUne({
  initialFeaturedArticles,
}: {
  initialFeaturedArticles?: ArticleData[];
}) {
  const { t } = useI18n();
  const { data: hookArticles } = useArticles({ limit: 100 });

  const featuredArticles = useMemo(() => {
    if (initialFeaturedArticles && initialFeaturedArticles.length > 0) {
      return initialFeaturedArticles;
    }
    return (hookArticles || []).filter((a) => a.isFeatured);
  }, [initialFeaturedArticles, hookArticles]);

  return (
    <div className="min-h-screen bg-white flex flex-col">
      <Header />

      <main className="flex-1">
        {/* Header */}
        <section className="bg-[#F8F8F5] border-b border-gray-200">
          <div className="max-w-[1280px] mx-auto px-4 lg:px-8 py-10">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-sm text-[#667085] hover:text-[#1D2939] transition-colors mb-4"
            >
              <ArrowLeft className="w-4 h-4" />
              {t("common.backHome")}
            </Link>

            <div className="flex items-center gap-3 mb-2">
              <div className="flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-[#E8C21A]" />
                <h1 className="text-2xl lg:text-3xl font-black text-[#1D2939] uppercase tracking-wider">
                  {t("sections.aLaUne")}
                </h1>
              </div>
            </div>
            <p className="text-[#667085] text-sm max-w-2xl">
              {t("sections.aLaUneDesc")}
            </p>
          </div>
        </section>

        {/* Grid */}
        <section className="max-w-[1280px] mx-auto px-4 lg:px-8 py-10">
          {featuredArticles.length === 0 ? (
            <EmptyArticles />
          ) : (
            <StaggerContainer
              className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5"
              staggerDelay={0.06}
            >
              {featuredArticles.map((item) => (
                <StaggerItem key={item.slug} variant="fadeUp">
                  <Link href={`/article/${item.slug}`} className="group block h-full">
                    <article className="flex h-full flex-col overflow-hidden rounded-xl border border-gray-100 bg-white shadow-sm transition-shadow hover:shadow-md">
                      <div className="relative aspect-[16/10] overflow-hidden bg-gray-100">
                        <img
                          src={item.image || FALLBACK_IMAGE}
                          alt={item.title}
                          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                        />
                        <div className="absolute top-3 left-3 flex items-center gap-1.5">
                          <span className="inline-flex items-center gap-0.5 bg-amber-400 text-amber-900 text-[9px] font-black px-2 py-1 rounded-md uppercase tracking-wider shadow-sm">
                            <Star className="w-2.5 h-2.5 fill-current" /> {t("hero.featured")}
                          </span>
                          {item.isPremium && (
                            <div className="">
                              <PremiumBadge />
                            </div>
                          )}
                        </div>
                        {shouldShowSponsoredBadge(item) && (
                          <div className="absolute right-3 top-3">
                            <SponsoredBadge
                              isSponsored={item.isSponsored}
                              sponsoredBadgeActive={item.sponsoredBadgeActive}
                            />
                          </div>
                        )}
                      </div>
                      <div className="flex flex-1 flex-col p-4">
                        <span
                          className="mb-2 text-[10px] font-black uppercase tracking-widest"
                          style={{ color: item.rubricColor || "#066833" }}
                        >
                          {item.rubric}
                        </span>
                        <h3 className="mb-2 line-clamp-3 flex-1 font-serif text-base font-bold leading-snug text-[#1D2939] transition-colors group-hover:text-[#066833]">
                          {item.title}
                        </h3>
                        <p className="line-clamp-2 text-xs leading-relaxed text-[#667085]">
                          {item.subtitle || item.content?.[0] || ""}
                        </p>
                        <div className="mt-3 text-[11px] text-[#98A2B3]">
                          {item.author.name} · {item.date}
                        </div>
                      </div>
                    </article>
                  </Link>
                </StaggerItem>
              ))}
            </StaggerContainer>
          )}

          {featuredArticles.length > 0 && (
            <ScrollReveal variant="fadeIn" delay={0.3}>
              <p className="mt-8 text-center text-sm text-[#667085]">
                {featuredArticles.length} {t("enContinu.articleCount", { count: featuredArticles.length }).toLowerCase()}
              </p>
            </ScrollReveal>
          )}
        </section>
      </main>

      <Footer />
    </div>
  );
}
