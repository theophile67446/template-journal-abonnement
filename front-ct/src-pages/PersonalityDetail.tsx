"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import {
  ChevronRight, ArrowLeft, Crown, Eye, Calendar, MapPin, Briefcase,
  FileText, Users, TrendingUp, ExternalLink, Clock, Star, Share2,
  BookOpen, Award, Building2, GraduationCap, Globe, ChevronDown,
  Bookmark, BookmarkCheck, Download, Link2
} from "lucide-react";
import { buildSubscriptionUrl } from "@/lib/abonnementLinks";
import Header from "@/components/Header";
import SafeImage from "@/components/SafeImage";
import Footer from "@/components/Footer";
import { ScrollReveal, StaggerContainer, StaggerItem } from "@/components/ScrollReveal";
import { ShareButtons } from "@/components/ShareButtons";
import { useFavorites } from "@/hooks/useFavorites";
import PersonalityAvatar, { PersonalityAvatarLarge, PersonalityAvatarCompact } from "@/components/PersonalityAvatar";
import {
  GOVERNMENT_PAGE_NAME,
  GOVERNMENT_ROUTE,
} from "@/lib/governmentData";
import { useGovernment, useArticles, usePersonality } from "@/lib/hooks";
import { useI18n } from "@/i18n/client";

const TIMELINE_COLORS: Record<string, string> = {
  nomination: "#066833",
  election: "#0A8A43",
  politique: "#1FA9E1",
  international: "#1FA9E1",
  economie: "#E8C21A",
  infrastructure: "#0A8A43",
  sport: "#F21F26",
};

interface PersonalityDetailProps {
  initialGovBundle?: { personalities: any[]; functions: any[]; events: any[]; mandates: any[] } | null;
  initialCtPersonality?: any | null;
  initialArticles?: any[] | null;
}

export default function PersonalityDetail({
  initialGovBundle,
  initialCtPersonality,
  initialArticles,
}: PersonalityDetailProps = {}) {
  const { t } = useI18n();
  const params = useParams<{ id: string }>();
  const personalityId = params.id || "";

  const { data: govBundleHook, loading: govLoading } = useGovernment();
  const { data: ctPersonalityHook, loading: ctLoading } = usePersonality(personalityId);
  const { data: articlesDataHook } = useArticles({ limit: 10 });

  // Prefer server-provided initial data for instant SSR render (SEO: full content in first HTML)
  const govBundle = initialGovBundle ?? govBundleHook ?? null;
  const ctPersonality = initialCtPersonality ?? ctPersonalityHook ?? null;
  const articlesData = initialArticles ?? articlesDataHook ?? null;

  const functions = govBundle?.functions ?? [];
  const allEvents = govBundle?.events ?? [];
  const getFunctionById = (id: string) => functions.find(f => f.id === id);
  const getEventById = (id: string) => allEvents.find(e => e.id === id);

  const govPersonality = govBundle?.personalities.find(p => p.id === personalityId) ?? null;
  const personalityMandates = (govBundle?.mandates ?? []).filter(m => m.personalityId === personalityId);

  const ctPersonalityMapped = ctPersonality
    ? {
        id: ctPersonality.slug,
        name: ctPersonality.name,
        function: ctPersonality.role || "",
        institution: "Cameroun Tribune",
        badge: ctPersonality.category || "Profil",
        badgeColor: "#0A8A43",
        category: ctPersonality.category || "politique",
        photo: ctPersonality.avatar?.url
          ? ctPersonality.avatar.url.startsWith("http")
            ? ctPersonality.avatar.url
            : `${process.env.NEXT_PUBLIC_STRAPI_URL || "http://localhost:1337"}${ctPersonality.avatar.url}`
          : undefined,
        birthDate: undefined,
        birthPlace: undefined,
        nationality: "Camerounaise",
        views: ctPersonality.views ?? 0,
        articlesCount: ctPersonality.articlesCount ?? 0,
        tags: Array.isArray(ctPersonality.tags) ? ctPersonality.tags : [],
        bio: ctPersonality.bio ? [ctPersonality.bio] : [],
      }
    : null;

  const relatedPersonalities = govBundle
    ? govBundle.personalities
        .filter(p => p.id !== personalityId && p.branch === govPersonality?.branch)
        .slice(0, 4)
        .map(p => ({ id: p.id, name: p.name, function: p.function, photo: p.photo, badge: p.badge, badgeColor: p.badgeColor, relation: "Collègue au gouvernement" }))
    : [];

  const relatedArticles = (articlesData ?? []).slice(0, 4);

  const timeline = personalityMandates
    .sort((a, b) => new Date(b.startDate).getTime() - new Date(a.startDate).getTime())
    .map(m => ({
      year: new Date(m.startDate).getFullYear().toString(),
      event: `${getFunctionById(m.functionId)?.title ?? govPersonality?.function ?? ""} — ${m.context}`,
      type: m.isCurrent ? "nomination" : "politique",
    }));

  const personality = govPersonality
    ? {
        id: govPersonality.id,
        name: govPersonality.name,
        function: govPersonality.function,
        institution: govPersonality.institution,
        badge: govPersonality.badge,
        badgeColor: govPersonality.badgeColor,
        category: govPersonality.category,
        photo: govPersonality.photo,
        location: "Cameroun",
        birthDate: govPersonality.birthDate ?? "—",
        birthPlace: govPersonality.birthPlace ?? "—",
        nationality: govPersonality.nationality ?? "Camerounaise",
        views: govPersonality.views,
        articlesCount: govPersonality.articlesCount,
        tags: govPersonality.tags,
        bio: Array.isArray(govPersonality.bio)
          ? govPersonality.bio.join("\n\n")
          : govPersonality.bio || "Biographie en cours de rédaction.",
        currentActivity: null as any,
        timeline,
        relatedArticles,
        documents: [] as any[],
        relatedPersonalities,
        governmentHistory: personalityMandates,
        governmentPageHref: `${GOVERNMENT_ROUTE}?personne=${govPersonality.id}`,
      }
    : ctPersonalityMapped
      ? {
          id: ctPersonalityMapped.id,
          name: ctPersonalityMapped.name,
          function: ctPersonalityMapped.function,
          institution: ctPersonalityMapped.institution,
          badge: ctPersonalityMapped.badge,
          badgeColor: ctPersonalityMapped.badgeColor,
          category: ctPersonalityMapped.category,
          photo: ctPersonalityMapped.photo,
          location: "Cameroun",
          birthDate: "—",
          birthPlace: "—",
          nationality: ctPersonalityMapped.nationality,
          views: ctPersonalityMapped.views,
          articlesCount: ctPersonalityMapped.articlesCount,
          tags: ctPersonalityMapped.tags,
          bio: ctPersonalityMapped.bio.join("\n\n") || "Biographie en cours de rédaction.",
          currentActivity: null as any,
          timeline: [],
          relatedArticles,
          documents: [] as any[],
          relatedPersonalities: [],
          governmentHistory: [],
          governmentPageHref: undefined,
        }
      : null;

  const [activeTab, setActiveTab] = useState<"bio" | "timeline" | "articles" | "documents" | "network">("bio");
  const [showFullBio, setShowFullBio] = useState(false);
  const [showAllTimeline, setShowAllTimeline] = useState(false);

  const isLoading = (govLoading || ctLoading) && !initialGovBundle && !initialCtPersonality;
  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#F8F8F5] flex flex-col">
        <Header />
        <div className="flex flex-1 items-center justify-center text-[#667085]">{t("common.loading")}</div>
        <Footer />
      </div>
    );
  }

  if (!personality) {
    return (
      <div className="min-h-screen bg-[#F8F8F5] flex flex-col">
        <Header />
        <div className="flex flex-1 flex-col items-center justify-center gap-3 text-[#667085] py-24">
          <p className="text-xl font-bold text-[#1D2939]">{t("personalities.notFound")}</p>
          <p className="text-sm">{t("personalities.notFoundText")}</p>
          <Link href="/personnalites" className="text-sm font-bold text-[#0A8A43] hover:underline">← {t("personalities.backToList")}</Link>
        </div>
        <Footer />
      </div>
    );
  }

  const tabs = [
    { id: "bio" as const, label: t("personalities.tabs.bio"), icon: BookOpen },
    { id: "timeline" as const, label: t("personalities.tabs.timeline"), icon: Calendar },
    { id: "articles" as const, label: `${t("personalities.tabs.articles")} (${personality.relatedArticles.length})`, icon: FileText },
    { id: "documents" as const, label: `${t("personalities.tabs.documents")} (${personality.documents.length})`, icon: Download },
    { id: "network" as const, label: t("personalities.tabs.network"), icon: Users },
  ];

  const visibleTimeline = showAllTimeline ? personality.timeline : personality.timeline.slice(0, 6);

  return (
    <div className="min-h-screen bg-[#F8F8F5]">
      <Header />

      {/* ═══════════════════════════════════════
          HEADER PREMIUM — Profil
      ═══════════════════════════════════════ */}
      <section className="bg-gradient-to-br from-[#1D2939] via-[#2d3a4a] to-[#1D2939] relative overflow-hidden">
        {/* Subtle pattern */}
        <div className="absolute inset-0 opacity-[0.03]" style={{
          backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23ffffff' fill-opacity='1'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`,
        }} />
        {/* Green accent bar */}
        <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-[#066833] via-[#0A8A43] to-[#066833]" />

        <div className="max-w-[1280px] mx-auto px-4 lg:px-8 pt-8 pb-10 relative z-10">
          {/* Breadcrumb + back */}
          <div className="flex items-center justify-between mb-8">
            <nav className="flex items-center gap-2 text-xs text-gray-400">
              <Link href="/" className="hover:text-white transition-colors">{t("nav.home")}</Link>
              <ChevronRight className="w-3 h-3" />
              <Link href="/personnalites" className="hover:text-white transition-colors">{t("personalities.title")}</Link>
              <ChevronRight className="w-3 h-3" />
              <span className="text-white font-medium">{personality.name}</span>
            </nav>
            <Link href="/personnalites" className="flex items-center gap-1.5 text-xs text-gray-400 hover:text-white transition-colors">
              <ArrowLeft className="w-3.5 h-3.5" /> {t("common.back")}
            </Link>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Photo */}
            <div className="lg:col-span-3 flex justify-center lg:justify-start">
              <div className="relative">
                <div className="flex justify-center">
                  <PersonalityAvatarLarge
                    name={personality.name}
                    title={personality.function}
                    category={personality.category || "politique"}
                    imageUrl={personality.photo}
                    enableRealImages={personality.id === 'paul-biya'}
                  />
                </div>
                <div
                  className="absolute -bottom-3 left-1/2 -translate-x-1/2 px-4 py-1.5 rounded-full text-white text-xs font-bold shadow-lg whitespace-nowrap"
                  style={{ backgroundColor: personality.badgeColor }}
                >
                  {personality.badge}
                </div>
              </div>
            </div>

            {/* Info */}
            <div className="lg:col-span-9">
              <h1 className="text-3xl lg:text-4xl font-bold text-white mb-2">{personality.name}</h1>
              <p className="text-lg text-gray-300 mb-1 font-medium">{personality.function}</p>
              <p className="text-sm text-gray-400 mb-5 flex items-center gap-1.5">
                <Building2 className="w-3.5 h-3.5" /> {personality.institution}
              </p>

              {/* Quick info */}
              <div className="flex flex-wrap gap-4 mb-5 text-xs text-gray-400">
                {personality.birthDate !== "—" && (
                  <span className="flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5" /> {t("personalities.bornOn", { date: personality.birthDate })}
                  </span>
                )}
                {personality.birthPlace !== "—" && (
                  <span className="flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5" /> {personality.birthPlace}
                  </span>
                )}
                <span className="flex items-center gap-1.5">
                  <Globe className="w-3.5 h-3.5" /> {personality.nationality}
                </span>
              </div>

              {/* Tags */}
              <div className="flex flex-wrap gap-2 mb-5">
                {personality.tags.map((tag: string) => (
                  <span key={tag} className="px-2.5 py-1 bg-white/10 text-gray-300 text-xs font-medium rounded-lg">
                    {tag}
                  </span>
                ))}
              </div>

              {/* Stats + actions */}
              <div className="flex flex-wrap items-center gap-4">
                <div className="flex items-center gap-6 text-sm">
                  <div>
                    <span className="text-xl font-bold text-white">{personality.articlesCount}</span>
                    <span className="text-gray-400 ml-1.5 text-xs">{t("personalities.stats.articles")}</span>
                  </div>
                  <div className="w-px h-6 bg-white/10" />
                  <div>
                    <span className="text-xl font-bold text-white">{(personality.views / 1000).toFixed(1)}k</span>
                    <span className="text-gray-400 ml-1.5 text-xs">{t("personalities.stats.views")}</span>
                  </div>
                </div>
                <div className="ml-auto flex items-center gap-2">
                  <ShareButtons
                    url={`/personnalite/${personality.id}`}
                    title={`${personality.name} — ${personality.function}`}
                    description={`Découvrez le profil détaillé de ${personality.name}, ${personality.function}.`}
                    rubrique={personality.category || "politique"}
                    variant="compact"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════
          EN CE MOMENT — Activité récente
      ═══════════════════════════════════════ */}
      {personality.currentActivity && (
        <ScrollReveal variant="fadeUp">
          <section className="max-w-[1280px] mx-auto px-4 lg:px-8 -mt-6 relative z-20 mb-8">
            <div className="bg-white rounded-xl shadow-lg border border-gray-100 p-5 lg:p-6">
              <div className="flex items-center gap-2 mb-3">
                <div className="w-2 h-2 bg-[#F21F26] rounded-full animate-pulse" />
                <span className="text-xs font-bold text-[#F21F26] uppercase tracking-wider">{t("personalities.currentActivity")}</span>
                <span className="text-xs text-[#667085] ml-auto">{personality.currentActivity.date}</span>
                <span className="px-2 py-0.5 bg-[#F8F8F5] text-[#475467] text-[10px] font-bold rounded">
                  {personality.currentActivity.category}
                </span>
              </div>
              <h2 className="text-lg font-bold text-[#1D2939] mb-2">{personality.currentActivity.title}</h2>
              <p className="text-sm text-[#475467] leading-relaxed">{personality.currentActivity.description}</p>
            </div>
          </section>
        </ScrollReveal>
      )}

      {/* ═══════════════════════════════════════
          NAVIGATION PAR ONGLETS
      ═══════════════════════════════════════ */}
      <section className="bg-white border-b border-gray-200 sticky top-[52px] z-30">
        <div className="max-w-[1280px] mx-auto px-4 lg:px-8">
          <div className="flex overflow-x-auto no-scrollbar">
            {tabs.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                onClick={() => setActiveTab(id)}
                className={`flex items-center gap-1.5 px-4 py-3.5 text-sm font-medium whitespace-nowrap border-b-2 transition-all ${
                  activeTab === id
                    ? "border-[#0A8A43] text-[#0A8A43]"
                    : "border-transparent text-[#667085] hover:text-[#1D2939]"
                }`}
              >
                <Icon className="w-4 h-4" />
                {label}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════
          CONTENU DES ONGLETS
      ═══════════════════════════════════════ */}
      <div className="max-w-[1280px] mx-auto px-4 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Main content */}
          <div className="lg:col-span-8">

            {/* TAB: Biographie */}
            {activeTab === "bio" && (
              <ScrollReveal variant="fadeUp">
                <div className="bg-white rounded-xl border border-gray-100 p-6 lg:p-8">
                  <h2 className="text-xl font-bold text-[#1D2939] mb-4 flex items-center gap-2">
                    <BookOpen className="w-5 h-5 text-[#0A8A43]" />
                    {t("personalities.tabs.bio")}
                  </h2>
                  <div className={`prose prose-sm max-w-none text-[#475467] leading-relaxed ${!showFullBio ? "max-h-[300px] overflow-hidden relative" : ""}`}
                    style={{ fontFamily: "'Merriweather', serif" }}
                  >
                    {personality.bio.split("\n\n").map((paragraph: string, i: number) => (
                      <p key={i} className="mb-4">{paragraph}</p>
                    ))}
                    {!showFullBio && (
                      <div className="absolute bottom-0 left-0 right-0 h-24 bg-gradient-to-t from-white to-transparent" />
                    )}
                  </div>
                  <button
                    onClick={() => setShowFullBio(!showFullBio)}
                    className="mt-4 text-sm font-bold text-[#0A8A43] hover:text-[#066833] transition-colors flex items-center gap-1"
                  >
                    {showFullBio ? t("personalities.bio.collapse") : t("personalities.bio.readMore")}
                    <ChevronDown className={`w-4 h-4 transition-transform ${showFullBio ? "rotate-180" : ""}`} />
                  </button>

                  {/* Key facts */}
                  <div className="mt-6 pt-6 border-t border-gray-100">
                    <h3 className="text-sm font-bold text-[#1D2939] mb-3 uppercase tracking-wider">{t("personalities.bio.keyInfo")}</h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {[
                        { label: t("personalities.bio.currentRole"), value: personality.function },
                        { label: t("personalities.bio.institution"), value: personality.institution },
                        { label: t("personalities.bio.birthDate"), value: personality.birthDate },
                        { label: t("personalities.bio.birthPlace"), value: personality.birthPlace },
                      ].map(({ label, value }) => (
                        <div key={label} className="flex flex-col p-3 bg-[#F8F8F5] rounded-lg">
                          <span className="text-[10px] font-bold text-[#667085] uppercase tracking-wider mb-0.5">{label}</span>
                          <span className="text-sm text-[#1D2939] font-medium">{value}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {personality.governmentHistory?.length > 0 && (
                    <div className="mt-6 pt-6 border-t border-gray-100">
                      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                        <div>
                          <h3 className="text-sm font-bold text-[#1D2939] uppercase tracking-wider">
                            {t("personalities.bio.govHistory")}
                          </h3>
                          <p className="mt-1 text-sm text-[#667085]">
                            {t("personalities.bio.govHistoryDesc")}
                          </p>
                        </div>
                        {personality.governmentPageHref && (
                          <Link
                            href={personality.governmentPageHref}
                            className="inline-flex items-center gap-2 rounded-lg bg-[#F8F8F5] px-4 py-2 text-xs font-bold text-[#0A8A43] transition-colors hover:bg-green-50"
                          >
                            Voir {GOVERNMENT_PAGE_NAME}
                            <ArrowLeft className="w-3.5 h-3.5 rotate-180" />
                          </Link>
                        )}
                      </div>

                      <div className="space-y-3">
                        {personality.governmentHistory.map((mandate: any) => {
                          const relatedFunction = getFunctionById(mandate.functionId);
                          const relatedEvent = mandate.eventId ? getEventById(mandate.eventId) : null;

                          return (
                            <div key={mandate.id} className="rounded-xl border border-gray-100 bg-[#F8F8F5] p-4">
                              <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
                                <div>
                                  <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-wider text-[#667085]">
                                    <Briefcase className="w-3.5 h-3.5 text-[#0A8A43]" />
                                    <span>{mandate.startLabel}</span>
                                    {mandate.endLabel && <span>{`-> ${mandate.endLabel}`}</span>}
                                  </div>
                                  <h4 className="mt-2 text-sm font-bold text-[#1D2939]">
                                    {relatedFunction?.title || personality.function}
                                  </h4>
                                  <p className="mt-1 text-sm leading-relaxed text-[#475467]">{mandate.context}</p>
                                </div>
                                <div className="flex flex-col items-start gap-2 lg:items-end">
                                  {relatedEvent && (
                                    <span className="rounded-full bg-[#1FA9E1]/10 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-[#1FA9E1]">
                                      {relatedEvent.title}
                                    </span>
                                  )}
                                  <Link
                                    href={`/gouvernement?fonction=${mandate.functionId}#fonctions`}
                                    className="text-xs font-bold text-[#0A8A43] transition-colors hover:text-[#066833]"
                                  >
                                    {t("personalities.bio.viewPost")}
                                  </Link>
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              </ScrollReveal>
            )}

            {/* TAB: Timeline */}
            {activeTab === "timeline" && (
              <ScrollReveal variant="fadeUp">
                <div className="bg-white rounded-xl border border-gray-100 p-6 lg:p-8">
                  <h2 className="text-xl font-bold text-[#1D2939] mb-6 flex items-center gap-2">
                    <Calendar className="w-5 h-5 text-[#0A8A43]" />
                    {t("personalities.timeline.title")}
                  </h2>

                  <div className="relative">
                    {/* Vertical line */}
                    <div className="absolute left-[23px] top-2 bottom-2 w-0.5 bg-gray-200" />

                    {visibleTimeline.length === 0 ? (
                      <div className="rounded-lg border border-dashed border-gray-200 bg-[#F8F8F5] p-6 text-center">
                        <Calendar className="mx-auto mb-3 h-8 w-8 text-gray-300" />
                        <p className="text-sm text-[#667085]">Le parcours detaille sera complete au fur et a mesure des publications de reference.</p>
                      </div>
                    ) : (
                      <div className="space-y-6">
                        {visibleTimeline.map((item: any, index: number) => (
                          <div key={index} className="flex gap-4 relative">
                            {/* Dot */}
                            <div className="flex-shrink-0 relative z-10">
                              <div
                                className="w-12 h-12 rounded-xl flex items-center justify-center text-white text-xs font-bold shadow-sm"
                                style={{ backgroundColor: TIMELINE_COLORS[item.type] || "#0A8A43" }}
                              >
                                {item.year}
                              </div>
                            </div>
                            {/* Content */}
                            <div className="flex-1 pb-1">
                              <div className="bg-[#F8F8F5] rounded-lg p-4 border border-gray-50 hover:border-gray-200 hover:shadow-sm transition-all">
                                <p className="text-sm text-[#1D2939] font-medium leading-relaxed">{item.event}</p>
                                <span className="inline-block mt-2 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider rounded text-white"
                                  style={{ backgroundColor: TIMELINE_COLORS[item.type] || "#0A8A43" }}
                                >
                                  {item.type}
                                </span>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {personality.timeline.length > 6 && (
                    <button
                      onClick={() => setShowAllTimeline(!showAllTimeline)}
                      className="mt-6 w-full py-3 text-sm font-bold text-[#0A8A43] bg-[#F8F8F5] rounded-lg hover:bg-green-50 transition-colors flex items-center justify-center gap-1"
                    >
                      {showAllTimeline ? t("personalities.timeline.collapse") : t("personalities.timeline.showAll", { count: personality.timeline.length })}
                      <ChevronDown className={`w-4 h-4 transition-transform ${showAllTimeline ? "rotate-180" : ""}`} />
                    </button>
                  )}
                </div>
              </ScrollReveal>
            )}

            {/* TAB: Articles liés */}
            {activeTab === "articles" && (
              <ScrollReveal variant="fadeUp">
                <div className="bg-white rounded-xl border border-gray-100 p-6 lg:p-8">
                  <h2 className="text-xl font-bold text-[#1D2939] mb-6 flex items-center gap-2">
                    <FileText className="w-5 h-5 text-[#0A8A43]" />
                    {t("personalities.articles.title")}
                  </h2>

                  <div className="space-y-4">
                    {personality.relatedArticles.length === 0 ? (
                      <div className="rounded-lg border border-dashed border-gray-200 bg-[#F8F8F5] p-6 text-center">
                        <FileText className="mx-auto mb-3 h-8 w-8 text-gray-300" />
                        <p className="text-sm text-[#667085]">{t("personalities.articles.empty")}</p>
                      </div>
                    ) : (
                      personality.relatedArticles.map((article: any) => (
                        <Link
                          key={article.id}
                          href={article.slug ? `/article/${article.slug}` : "/article"}
                          className="group flex gap-4 p-3 rounded-lg hover:bg-[#F8F8F5] transition-colors border border-transparent hover:border-gray-100"
                        >
                          <div className="w-24 h-20 rounded-lg overflow-hidden flex-shrink-0 bg-gray-100">
                            <SafeImage src={article.image} alt="" className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 mb-1">
                              <span className="text-[10px] font-bold uppercase tracking-wider" style={{ color: article.categoryColor }}>
                                {article.category}
                              </span>
                              {article.isPremium && (
                                <span className="flex items-center gap-0.5 px-1.5 py-0.5 bg-gradient-to-r from-amber-500 to-amber-600 text-white text-[8px] font-bold rounded">
                                  <Crown className="w-2.5 h-2.5" /> PREMIUM
                                </span>
                              )}
                            </div>
                            <h3 className="text-sm font-bold text-[#1D2939] group-hover:text-[#0A8A43] transition-colors line-clamp-2 mb-1">
                              {article.title}
                            </h3>
                            <p className="text-[11px] text-[#667085]">{article.date}</p>
                          </div>
                        </Link>
                      ))
                    )}
                  </div>

                  <div className="mt-6 text-center">
                    <Link href={`/recherche?q=${encodeURIComponent(personality.name)}`} className="inline-flex px-6 py-2.5 bg-[#F8F8F5] text-[#0A8A43] font-bold text-sm rounded-lg hover:bg-green-50 transition-colors border border-gray-200">
                      Voir les references liees ({personality.articlesCount})
                    </Link>
                  </div>
                </div>
              </ScrollReveal>
            )}

            {/* TAB: Documents */}
            {activeTab === "documents" && (
              <ScrollReveal variant="fadeUp">
                <div className="bg-white rounded-xl border border-gray-100 p-6 lg:p-8">
                  <h2 className="text-xl font-bold text-[#1D2939] mb-6 flex items-center gap-2">
                    <Download className="w-5 h-5 text-[#0A8A43]" />
                    Documents officiels
                  </h2>

                  {personality.documents.length === 0 ? (
                    <div className="text-center py-12">
                      <FileText className="w-10 h-10 text-gray-300 mx-auto mb-3" />
                      <p className="text-sm text-[#667085]">Aucun document disponible pour le moment.</p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {personality.documents.map((doc: any, index: number) => (
                        <div
                          key={index}
                          className="flex items-center gap-4 p-4 bg-[#F8F8F5] rounded-lg border border-gray-50 hover:border-gray-200 hover:shadow-sm transition-all group cursor-pointer"
                        >
                          <div className="w-10 h-10 bg-[#F21F26]/10 rounded-lg flex items-center justify-center flex-shrink-0">
                            <FileText className="w-5 h-5 text-[#F21F26]" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-bold text-[#1D2939] group-hover:text-[#0A8A43] transition-colors truncate">
                              {doc.title}
                            </p>
                            <p className="text-[11px] text-[#667085]">{doc.type} · {doc.size} · {doc.date}</p>
                          </div>
                          <Download className="w-4 h-4 text-[#667085] group-hover:text-[#0A8A43] transition-colors flex-shrink-0" />
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </ScrollReveal>
            )}

            {/* TAB: Réseau */}
            {activeTab === "network" && (
              <ScrollReveal variant="fadeUp">
                <div className="bg-white rounded-xl border border-gray-100 p-6 lg:p-8">
                  <h2 className="text-xl font-bold text-[#1D2939] mb-6 flex items-center gap-2">
                    <Users className="w-5 h-5 text-[#0A8A43]" />
                    Réseau de relations
                  </h2>

                  {personality.relatedPersonalities.length === 0 ? (
                    <div className="text-center py-12">
                      <Users className="w-10 h-10 text-gray-300 mx-auto mb-3" />
                      <p className="text-sm text-[#667085]">Réseau en cours de construction.</p>
                    </div>
                  ) : (
                    <StaggerContainer className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {personality.relatedPersonalities.map((rp: any) => (
                        <StaggerItem key={rp.id} variant="scaleIn">
                          <Link
                            href={`/personnalite/${rp.id}`}
                            className="group flex items-center gap-3 p-4 bg-[#F8F8F5] rounded-xl border border-gray-50 hover:border-[#0A8A43]/30 hover:shadow-md transition-all"
                          >
                            <div className="flex-shrink-0">
                              <PersonalityAvatar
                                name={rp.name}
                                category="politique"
                                imageUrl={rp.photo}
                                size="md"
                                enableRealImages={rp.id === 'paul-biya'}
                                className="w-14 h-14 rounded-xl"
                              />
                            </div>
                            <div className="flex-1 min-w-0">
                              <h3 className="text-sm font-bold text-[#1D2939] group-hover:text-[#0A8A43] transition-colors truncate">
                                {rp.name}
                              </h3>
                              <p className="text-[11px] text-[#667085] truncate">{rp.function}</p>
                              <span className="inline-flex items-center gap-1 mt-1 px-2 py-0.5 bg-white text-[10px] font-medium text-[#475467] rounded border border-gray-100">
                                <Link2 className="w-2.5 h-2.5" /> {rp.relation}
                              </span>
                            </div>
                            <ChevronRight className="w-4 h-4 text-gray-300 group-hover:text-[#0A8A43] transition-colors flex-shrink-0" />
                          </Link>
                        </StaggerItem>
                      ))}
                    </StaggerContainer>
                  )}
                </div>
              </ScrollReveal>
            )}
          </div>

          {/* ═══════════════════════════════════════
              SIDEBAR
          ═══════════════════════════════════════ */}
          <aside className="lg:col-span-4 space-y-6">
            {/* Quick stats card */}
            <div className="bg-white rounded-xl border border-gray-100 p-5">
              <h3 className="text-sm font-bold text-[#1D2939] mb-4 uppercase tracking-wider">Statistiques</h3>
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs text-[#667085] flex items-center gap-1.5"><Eye className="w-3.5 h-3.5" /> Consultations</span>
                  <span className="text-sm font-bold text-[#1D2939]">{personality.views.toLocaleString("fr-FR")}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-xs text-[#667085] flex items-center gap-1.5"><FileText className="w-3.5 h-3.5" /> Articles liés</span>
                  <span className="text-sm font-bold text-[#1D2939]">{personality.articlesCount}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-xs text-[#667085] flex items-center gap-1.5"><Download className="w-3.5 h-3.5" /> Documents</span>
                  <span className="text-sm font-bold text-[#1D2939]">{personality.documents.length}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-xs text-[#667085] flex items-center gap-1.5"><Users className="w-3.5 h-3.5" /> Réseau</span>
                  <span className="text-sm font-bold text-[#1D2939]">{personality.relatedPersonalities.length} profils</span>
                </div>
              </div>
            </div>

            {personality.governmentPageHref && (
              <div className="bg-white rounded-xl border border-gray-100 p-5">
                <div className="mb-3 flex items-center gap-2">
                  <Briefcase className="w-4 h-4 text-[#0A8A43]" />
                  <h3 className="text-sm font-bold uppercase tracking-wider text-[#1D2939]">
                    Suivi gouvernemental
                  </h3>
                </div>
                <p className="text-sm leading-relaxed text-[#667085]">
                  Retrouvez cette personnalite dans {GOVERNMENT_PAGE_NAME}, avec ses mandats relies,
                  ses changements de fonction et les comparaisons par periode.
                </p>
                <Link
                  href={personality.governmentPageHref}
                  className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#F8F8F5] px-4 py-3 text-sm font-bold text-[#0A8A43] transition-colors hover:bg-green-50"
                >
                  Ouvrir {GOVERNMENT_PAGE_NAME}
                  <ArrowLeft className="w-4 h-4 rotate-180" />
                </Link>
              </div>
            )}

            {/* Related personalities (quick) */}
            {personality.relatedPersonalities.length > 0 && (
              <div className="bg-white rounded-xl border border-gray-100 p-5">
                <h3 className="text-sm font-bold text-[#1D2939] mb-4 uppercase tracking-wider">Personnalités liées</h3>
                <div className="space-y-3">
                  {personality.relatedPersonalities.slice(0, 3).map((rp: any) => (
                    <Link
                      key={rp.id}
                      href={`/personnalite/${rp.id}`}
                      className="flex items-center gap-3 group"
                    >
                      <div className="flex-shrink-0">
                        <PersonalityAvatarCompact
                          name={rp.name}
                          category="politique"
                          imageUrl={rp.photo}
                          enableRealImages={rp.id === 'paul-biya'}
                        />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-bold text-[#1D2939] group-hover:text-[#0A8A43] transition-colors truncate">{rp.name}</p>
                        <p className="text-[10px] text-[#667085] truncate">{rp.function}</p>
                      </div>
                    </Link>
                  ))}
                </div>
                <button
                  onClick={() => setActiveTab("network")}
                  className="mt-3 w-full text-center text-xs font-bold text-[#0A8A43] hover:text-[#066833] transition-colors"
                >
                  Voir tout le réseau →
                </button>
              </div>
            )}

            {/* CTA Abonnement */}
            <div className="bg-gradient-to-br from-[#066833] to-[#0A8A43] rounded-xl p-5 text-center">
              <Crown className="w-8 h-8 text-[#E8C21A] mx-auto mb-3" />
              <h3 className="text-base font-bold text-white mb-2">Accès Premium</h3>
              <p className="text-xs text-green-100 mb-4 leading-relaxed">
                Accédez aux profils complets, documents officiels et analyses exclusives.
              </p>
              <Link
                href={buildSubscriptionUrl()}
                className="inline-block w-full py-2.5 bg-[#E8C21A] text-[#1D2939] font-bold text-sm rounded-lg hover:bg-[#d4af18] transition-colors"
              >
                S'abonner
              </Link>
            </div>

            {/* Pub */}
            <div className="bg-gray-100 rounded-xl h-[250px] flex items-center justify-center border border-gray-200">
              <div className="text-center">
                <p className="text-[10px] text-[#667085] uppercase tracking-wider mb-1">Publicité</p>
                <p className="text-xs text-[#667085]">300 × 250</p>
              </div>
            </div>
          </aside>
        </div>
      </div>

      <Footer />
    </div>
  );
}
