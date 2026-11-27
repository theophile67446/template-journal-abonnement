import {
  Search, Menu, X, ChevronRight, Newspaper, Calendar, Globe,
  TrendingUp, Play, MapPin, FileText, ArrowRight, Lock, Crown,
  Users, Target, Eye, ShieldCheck, Layers, Smartphone
} from "lucide-react";
import { useState, useMemo, useEffect } from "react";
import DailyEditionWidget from "@/components/DailyEditionWidget";
import Header from "@/components/Header";
import BreakingNews from "@/components/BreakingNews";
import Footer from "@/components/Footer";
import { Link } from "wouter";
import { ScrollReveal, StaggerContainer, StaggerItem } from "@/components/ScrollReveal";
import PersonalityAvatar from "@/components/PersonalityAvatar";
import AdPlaceholder from "@/components/AdPlaceholder";


/**
 * CHARTE GRAPHIQUE - HOMEPAGE 12 ZONES + ANIMATIONS SCROLL:
 * Z1: Header Sticky (3 niveaux)
 * Z2: Breaking News Bar (rouge fin)
 * Z3: Zone HERO (La Une) — fadeUp
 * Z4: Zone "En Continu" — fadeIn + stagger
 * Z5: Espace Publicitaire 1 — fadeIn
 * Z6: Bloc "Politique & Présidentiel" — fadeUp + stagger
 * Z7: Bloc "Régions" — fadeUp + stagger cards
 * Z8: Zone Abonnement / Kiosque — fadeLeft + fadeRight
 * Z9: Bloc Multimédia (fond sombre) — scaleIn + stagger
 * Z10: Espace Publicitaire 2 — fadeIn
 * Z11: Blocs Thématiques — stagger columns
 * Z12: Footer Riche — fadeUp
 */

const HERO_IMG = "https://d2xsxph8kpxj0f.cloudfront.net/310519663349492546/dP6ryG8nM83DkoDwCxkfJv/hero-politique-3dmpbJ6hUFSJYkDX7V5qA5.webp";
const ECO_IMG = "https://d2xsxph8kpxj0f.cloudfront.net/310519663349492546/dP6ryG8nM83DkoDwCxkfJv/hero-economie-4nueLyZZJmfjdpjgdLiBzV.webp";
const SOCIETE_IMG = "https://d2xsxph8kpxj0f.cloudfront.net/310519663349492546/dP6ryG8nM83DkoDwCxkfJv/hero-societe-YcFm6ghBBRafnyG5YPqUmX.webp";
const KIOSQUE_IMG = "/images/ct.jpeg";

function PremiumBadge({ size = "sm" }: { size?: "sm" | "md" }) {
  if (size === "md") {
    return (
      <span className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#E8C21A]/15 text-[#B8960A] text-[11px] font-black tracking-widest rounded-lg border border-[#E8C21A]/20 shadow-sm">
        <Crown className="w-3.5 h-3.5" /> ACCÈS PREMIUM
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-[#E8C21A]/15 text-[#B8960A] text-[9px] font-black tracking-widest rounded-md border border-[#E8C21A]/10">
      <Crown className="w-2.5 h-2.5" /> PREMIUM
    </span>
  );
}

function SponsoredBadge({ size = "sm" }: { size?: "sm" | "md" }) {
  if (size === "md") {
    return (
      <span className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#0A8A43]/10 text-[#0A8A43] text-[11px] font-black tracking-widest rounded-lg border border-[#0A8A43]/30 shadow-sm">
        <Target className="w-3.5 h-3.5" /> CONTENU SPONSORISÉ
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-[#0A8A43]/10 text-[#0A8A43] text-[9px] font-black tracking-widest rounded-md border border-[#0A8A43]/20">
      <Target className="w-2.5 h-2.5" /> SPONSORISÉ
    </span>
  );
}

export default function Home() {
  return (
    <div className="min-h-screen bg-white flex flex-col">
      {/* Z1: Header */}
      <Header />

      {/* Z2: Breaking News */}
      <BreakingNews />

      <main className="flex-1">
        {/* ═══════════════════════════════════════════════════════
            Z3: ZONE HERO — LA UNE — fadeUp animation
        ═══════════════════════════════════════════════════════ */}
        <section className="max-w-[1280px] mx-auto px-4 lg:px-8 pt-8 pb-6">
          <StaggerContainer className="grid grid-cols-1 lg:grid-cols-12 gap-6" staggerDelay={0.15}>
            {/* Article Principal (2/3) — PREMIUM */}
            <StaggerItem className="lg:col-span-8" variant="fadeUp" duration={0.7}>
              <Link href="/article/premium-vatican" className="group block">
                <div className="relative overflow-hidden rounded-lg bg-gray-100 aspect-[16/9]">
                  <img
                    src={HERO_IMG}
                    alt="Article principal"
                    className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-500"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />
                  <div className="absolute top-4 left-4 flex items-center gap-2">
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-[#E8C21A] text-white text-[11px] font-bold tracking-wider rounded shadow-sm">
                      <Crown className="w-3.5 h-3.5" /> PREMIUM
                    </span>
                  </div>
                  <div className="absolute bottom-0 left-0 right-0 p-6 lg:p-8">
                    <span className="inline-block px-3 py-1 bg-[#066833] text-white text-[11px] font-bold tracking-wider rounded mb-3">
                      PRÉSIDENTIEL
                    </span>
                    <h2 className="text-xl sm:text-3xl lg:text-4xl font-bold text-white leading-tight mb-2 sm:mb-3 font-serif">
                      Cameroun - Vatican : Le pape Léon XIV arrive en avril pour une visite apostolique historique
                    </h2>
                    <p className="text-white/80 text-sm sm:text-base max-w-2xl leading-relaxed hidden sm:block">
                      Le pape Léon XIV sera l'hôte du Cameroun du 15 au 18 avril 2026, dans le cadre d'une visite apostolique qui va le conduire dans les villes de Yaoundé, Bamenda et Douala.
                    </p>
                    <div className="flex items-center gap-2 sm:gap-3 mt-3 sm:mt-4 text-white/70 text-[11px] sm:text-xs">
                      <span>Jean Francis</span>
                      <span>•</span>
                      <span>26 Fév 2026</span>
                      <span className="hidden sm:inline">•</span>
                      <span className="hidden sm:inline">8 min de lecture</span>
                    </div>
                  </div>
                  <div className="absolute top-4 right-4 lg:top-auto lg:bottom-0 lg:right-0 lg:m-6">
                    <div className="w-8 h-8 bg-[#E8C21A]/90 rounded-full flex items-center justify-center shadow-lg">
                      <Lock className="w-4 h-4 text-white" />
                    </div>
                  </div>
                </div>
              </Link>
            </StaggerItem>

            {/* Articles Secondaires (1/3) */}
            <StaggerItem className="lg:col-span-4" variant="fadeRight" duration={0.7}>
              <div className="flex flex-col gap-5 h-full">
                <Link href="/article/preparations-mc14" className="group flex-1">
                  <article className="h-full border-l-4 border-[#066833] pl-4 flex flex-col">
                    <div className="flex items-center gap-2 mb-2">
                      <span className="text-[11px] font-bold text-[#066833] tracking-wider">POLITIQUE</span>
                    </div>
                    <h3 className="text-lg font-bold text-[#1D2939] leading-snug mb-2 group-hover:text-[#066833] transition-colors font-serif">
                      Preparations For MC14: Cameroon Set To Host Delegates
                    </h3>
                    <p className="text-sm text-[#475467] leading-relaxed mb-3 flex-1 line-clamp-2">
                      The country finalizes the last adjustments for the 14th Ministerial Conference of the WTO in Yaoundé.
                    </p>
                    <div className="text-xs text-[#667085]">Eulalia AMABO • 24 Mar 2026</div>
                  </article>
                </Link>

                <div className="border-t border-gray-100" />

                <Link href="/article/prorogation-mandat" className="group flex-1">
                  <article className="h-full border-l-4 border-[#066833] pl-4 flex flex-col">
                    <div className="flex items-center gap-2 mb-2">
                      <span className="text-[11px] font-bold text-[#066833] tracking-wider">POLITIQUE</span>
                      <PremiumBadge />
                    </div>
                    <h3 className="text-lg font-bold text-[#1D2939] leading-snug mb-2 group-hover:text-[#066833] transition-colors font-serif">
                      Prorogation de mandat: Le projet de loi expliqué aux députés
                    </h3>
                    <p className="text-sm text-[#475467] leading-relaxed mb-3 flex-1 line-clamp-2">
                      Le gouvernement défend la prolongation exceptionnelle des mandats pour harmoniser le calendrier.
                    </p>
                    <div className="text-xs text-[#667085]">Lucien BODO • 24 Mar 2026</div>
                  </article>
                </Link>

                <div className="border-t border-gray-100" />

                <Link href="/article/guinness-super-league" className="group flex-1">
                  <article className="h-full border-l-4 border-[#D97706] pl-4 flex flex-col">
                    <div className="flex items-center gap-2 mb-2">
                      <span className="text-[11px] font-bold text-[#D97706] tracking-wider">SPORTS</span>
                    </div>
                    <h3 className="text-lg font-bold text-[#1D2939] leading-snug mb-1 group-hover:text-[#D97706] transition-colors font-serif">
                      Guinness Super League: Fc Ebolowa, en mode solo
                    </h3>
                    <div className="text-xs text-[#667085]">Priscille Moadougou • 24 Mar 2026</div>
                  </article>
                </Link>
              </div>
            </StaggerItem>
          </StaggerContainer>
        </section>

        {/* ═══════════════════════════════════════════════════════
            Z4: EN CONTINU — Flux chronologique — stagger animation
        ═══════════════════════════════════════════════════════ */}
        <ScrollReveal variant="fadeIn" duration={0.5}>
          <section className="border-y border-gray-200 bg-[#F8F8F5]">
            <div className="max-w-[1280px] mx-auto px-4 lg:px-8 py-5">
              <div className="flex items-center gap-3 mb-4">
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 bg-[#F21F26] rounded-full animate-pulse" />
                  <h2 className="text-sm font-black text-[#1D2939] uppercase tracking-wider">En continu</h2>
                </div>
                <div className="flex-1 h-px bg-gray-200" />
                <Link href="/politique" className="text-xs font-bold text-[#0A8A43] hover:underline flex items-center gap-1">
                  Tout voir <ChevronRight className="w-3 h-3" />
                </Link>
              </div>
              <StaggerContainer className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-0 divide-y md:divide-y-0 md:divide-x divide-gray-200" staggerDelay={0.08}>
                {[
                  { time: "15:20", text: "Orange Money lance la campagne 'Bango Bango'", rubric: "ÉCONOMIE", sponsored: true, slug: "orange-money-bango" },
                  { time: "16:45", text: "Guinness Super League: Fc Ebolowa confirme sa suprématie", rubric: "SPORTS", premium: false, slug: "guinness-super-league" },
                  { time: "14:10", text: "Garoua: Une ferveur religieuse exceptionnelle pour l'Aïd", rubric: "SOCIÉTÉ", premium: false, slug: "garoua-elevation-spirituelle" },
                  { time: "11:30", text: "Semaine de l'argent: Sensibiliser les jeunes à l'épargne", rubric: "ÉCONOMIE", premium: false, slug: "semaine-mondiale-argent" },
                ].map((item, i) => (
                  <StaggerItem key={i} variant="fadeUp" className={`px-4 py-3 md:py-0 md:first:pl-0 md:last:pr-0 ${item.sponsored ? 'bg-[#0A8A43]/5' : ''}`}>
                    <Link href={`/article/${item.slug || "premium-vatican"}`} className="group block">
                      <div className="flex items-start gap-2">
                        <time className="text-xs font-bold text-[#F21F26] flex-shrink-0 mt-0.5">{item.time}</time>
                        <div>
                          <div className="flex items-center gap-1.5 mb-0.5">
                            <span className="text-[10px] font-bold text-[#667085] tracking-wider">{item.rubric}</span>
                            {item.sponsored ? <SponsoredBadge /> : (item.premium ? <PremiumBadge /> : null)}
                          </div>
                          <p className={`text-sm font-medium leading-snug group-hover:text-[#0A8A43] transition-colors ${item.sponsored ? 'text-[#0A8A43] font-black' : 'text-[#1D2939]'}`}>
                            {item.text}
                          </p>
                        </div>
                      </div>
                    </Link>
                  </StaggerItem>
                ))}
              </StaggerContainer>
            </div>
          </section>
        </ScrollReveal>

        {/* ═══════════════════════════════════════════════════════
            Z5: ESPACE PUBLICITAIRE 1 — Leaderboard
        ═══════════════════════════════════════════════════════ */}
        <ScrollReveal variant="fadeIn" delay={0.1}>
          <div className="max-w-[1280px] mx-auto px-4 lg:px-8 py-4">
            <AdPlaceholder format="970×90" className="w-full" />
          </div>
        </ScrollReveal>

        {/* ═══════════════════════════════════════════════════════
            Z6: BLOC POLITIQUE & PRÉSIDENTIEL — stagger animation
        ═══════════════════════════════════════════════════════ */}
        <section className="max-w-[1280px] mx-auto px-4 lg:px-8 py-8">
          <ScrollReveal variant="fadeUp">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-1.5 h-8 bg-[#066833] rounded-full" />
              <h2 className="text-2xl font-bold text-[#1D2939]">Politique & Présidentiel</h2>
              <div className="flex-1 h-px bg-gray-200" />
              <Link href="/politique" className="text-sm font-bold text-[#066833] hover:underline flex items-center gap-1">
                Voir tout <ChevronRight className="w-4 h-4" />
              </Link>
            </div>
          </ScrollReveal>

          <StaggerContainer className="grid grid-cols-1 lg:grid-cols-12 gap-6" staggerDelay={0.12}>
            {/* Featured — PREMIUM */}
            <StaggerItem className="lg:col-span-5" variant="fadeUp">
              <Link href="/article/premium-vatican" className="group block">
                <div className="relative overflow-hidden rounded-lg bg-gray-100 aspect-[4/3] mb-4">
                  <img src={HERO_IMG} alt="" className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-500" />
                  <div className="absolute top-3 left-3 flex items-center gap-1.5 flex-wrap">
                    <span className="inline-block px-2.5 py-0.5 bg-[#066833] text-white text-[10px] font-bold tracking-wider rounded">POLITIQUE</span>
                    <PremiumBadge size="md" />
                  </div>
                  <div className="absolute bottom-0 left-0 right-0 h-8 bg-gradient-to-t from-black/20 to-transparent flex items-end justify-end px-3 pb-1.5">
                    <Lock className="w-3 h-3 text-white/80" />
                  </div>
                </div>
                <h3 className="text-xl font-bold text-[#1D2939] leading-snug mb-2 group-hover:text-[#066833] transition-colors font-serif">
                  Gouvernement : Les nouvelles orientations stratégiques pour 2026
                </h3>
                <p className="text-sm text-[#475467] leading-relaxed mb-3">
                  Le Premier ministre a présenté les grandes lignes de la politique gouvernementale pour l'année en cours, mettant l'accent sur la croissance et la décentralisation.
                </p>
                <div className="flex items-center gap-2 text-xs text-[#667085]">
                  <span>Rédaction • 17 Mar 2026 • 6 min</span>
                  <span className="flex items-center gap-0.5 text-[#B8960A] font-bold ml-auto">
                    <Lock className="w-3 h-3" /> Abonnés
                  </span>
                </div>
              </Link>
            </StaggerItem>

            {/* List */}
            <StaggerItem className="lg:col-span-4" variant="fadeUp">
              <div className="flex flex-col gap-0 divide-y divide-gray-100">
                {[
                  { title: "Prorogation de mandat : Le projet de loi expliqué", date: "24 Mar 2026", time: "7 min", premium: true, slug: "prorogation-mandat" },
                  { title: "Élections locales : Calendrier et modalités annoncés", date: "15 Mar 2026", time: "4 min", premium: false, slug: "preparations-mc14" },
                  { title: "Diplomatie : Renforcement des liens avec l'UE", date: "14 Mar 2026", time: "3 min", premium: false, slug: "premium-vatican" },
                  { title: "Politique : Les enjeux de la décentralisation", date: "13 Mar 2026", time: "5 min", premium: true, slug: "prorogation-mandat" },
                ].map((item, i) => (
                  <Link href={`/article/${item.slug}`} key={i} className="group py-4 first:pt-0 last:pb-0">
                    <div className="flex items-center gap-2 mb-1">
                      {item.premium && <PremiumBadge />}
                    </div>
                    <h4 className="text-[15px] font-bold text-[#1D2939] leading-snug mb-1.5 group-hover:text-[#066833] transition-colors">
                      {item.title}
                    </h4>
                    <div className="flex items-center gap-2 text-xs text-[#667085]">
                      <span>{item.date} • {item.time}</span>
                      {item.premium && (
                        <span className="flex items-center gap-0.5 text-[#B8960A] font-bold ml-auto">
                          <Lock className="w-3 h-3" />
                        </span>
                      )}
                    </div>
                  </Link>
                ))}
              </div>
            </StaggerItem>

            {/* Sidebar - Opinion */}
            <StaggerItem className="lg:col-span-3" variant="fadeRight">
              <div className="bg-[#F8F8F5] rounded-lg p-5 border border-gray-100">
                <div className="flex items-center gap-2 mb-4">
                  <div className="w-1 h-5 bg-[#C9171D] rounded-full" />
                  <h3 className="text-sm font-black text-[#1D2939] uppercase tracking-wider">Éditorial</h3>
                </div>
                <blockquote className="border-l-3 border-[#C9171D] pl-4 mb-4">
                  <p className="text-[15px] font-serif text-[#1D2939] leading-relaxed italic">
                    « Le Cameroun à l'heure des grandes décisions : entre ambition continentale et défis internes »
                  </p>
                </blockquote>
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-gray-200 rounded-full flex items-center justify-center text-sm font-bold text-[#475467]">MN</div>
                  <div>
                    <p className="text-sm font-bold text-[#1D2939]">Marie Noëlle Biyong</p>
                    <p className="text-xs text-[#667085]">Éditorialiste</p>
                  </div>
                </div>
              </div>

              {/* Sponsored Content — NATIVE */}
              <div className="mt-5 bg-white rounded-lg p-5 border-2 border-[#0A8A43]/10 shadow-sm relative overflow-hidden group hover:border-[#0A8A43]/30 transition-all">
                <div className="absolute top-0 right-0 px-2 py-0.5 bg-[#0A8A43]/10 text-[#0A8A43] text-[8px] font-black uppercase tracking-widest rounded-bl-lg">Sponsorisé</div>
                <div className="flex items-center gap-2 mb-3">
                  <Target className="w-4 h-4 text-[#0A8A43]" />
                  <h3 className="text-xs font-black text-[#1D2939] uppercase tracking-wider">Partenaire Elite</h3>
                </div>
                <Link href="/article/sponsorise-invest" className="block">
                  <div className="aspect-video bg-gray-100 rounded-lg mb-3 overflow-hidden">
                    <img
                      src="https://images.unsplash.com/photo-1579532537598-459ecdaf39cc?w=400&h=200&fit=crop"
                      alt="Banque Partenaire"
                      className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700"
                    />
                  </div>
                  <h4 className="text-[14px] font-bold text-[#1D2939] leading-tight group-hover:text-[#0A8A43] transition-colors">
                    Comment sécuriser vos investissements immobiliers au Cameroun en 2026.
                  </h4>
                  <p className="text-[11px] text-[#667085] mt-2 line-clamp-2">
                    Découvrez les nouvelles solutions de financement pour accompagner vos projets de construction et d'acquisition.
                  </p>
                </Link>
                <div className="mt-4 pt-3 border-t border-gray-100 flex items-center justify-between">
                  <p className="text-[10px] font-bold text-gray-400">Présenté par BICEC</p>
                  <ArrowRight className="w-3 h-3 text-[#0A8A43]" />
                </div>
              </div>
            </StaggerItem>
          </StaggerContainer>
        </section>

        {/* ═══════════════════════════════════════════════════════
            Z7: BLOC RÉGIONS — stagger cards animation
        ═══════════════════════════════════════════════════════ */}
        <section className="bg-[#F8F8F5] border-y border-gray-200">
          <div className="max-w-[1280px] mx-auto px-4 lg:px-8 py-10">
            <ScrollReveal variant="fadeUp">
              <div className="flex items-center gap-3 mb-6">
                <div className="w-1.5 h-8 bg-[#475467] rounded-full" />
                <h2 className="text-2xl font-bold text-[#1D2939]">Régions</h2>
                <div className="flex-1 h-px bg-gray-300" />
                <Link href="/regions" className="text-sm font-bold text-[#475467] hover:underline flex items-center gap-1">
                  Toutes les régions <ChevronRight className="w-4 h-4" />
                </Link>
              </div>
            </ScrollReveal>

            <StaggerContainer className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4" staggerDelay={0.08}>
              {[
                { region: "Centre", title: "Yaoundé : Modernisation du réseau routier urbain", color: "#0A8A43", href: "/regions" },
                { region: "Littoral", title: "Douala : Le port autonome bat un record de trafic", color: "#1FA9E1", href: "/regions" },
                { region: "Ouest", title: "Bafoussam : Festival des arts et traditions", color: "#0A8A43", href: "/regions" },
                { region: "Nord", title: "Garoua : Programme de reboisement lancé", color: "#E8C21A", href: "/regions" },
                { region: "Sud-Ouest", title: "Buéa : Reprise des activités économiques", color: "#066833", href: "/regions" },
              ].map((item, i) => (
                <StaggerItem key={i} variant="scaleIn">
                  <Link href={item.href} className="group bg-white rounded-lg p-4 border border-gray-200 hover:border-gray-300 hover:shadow-sm transition-all block h-full">
                    <div className="flex items-center gap-2 mb-3">
                      <MapPin className="w-4 h-4" style={{ color: item.color }} />
                      <span className="text-xs font-bold uppercase tracking-wider" style={{ color: item.color }}>{item.region}</span>
                    </div>
                    <h4 className="text-sm font-bold text-[#1D2939] leading-snug group-hover:text-[#0A8A43] transition-colors">
                      {item.title}
                    </h4>
                  </Link>
                </StaggerItem>
              ))}
            </StaggerContainer>
          </div>
        </section>

        {/* ═══════════════════════════════════════════════════════
            Z8: ABONNEMENT / KIOSQUE — fadeLeft + fadeRight
        ═══════════════════════════════════════════════════════ */}
        <section className="max-w-[1280px] mx-auto px-4 lg:px-8 py-10">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* Kiosque */}
            <ScrollReveal variant="fadeLeft">
              <div className="bg-white rounded-lg border border-gray-200 p-6 flex gap-6">
                <div className="flex-shrink-0 w-36 sm:w-44">
                  <Link href="/kiosque">
                    <img src={KIOSQUE_IMG} alt="Édition du jour" className="w-full rounded shadow-lg hover:shadow-xl transition-shadow" />
                  </Link>
                </div>
                <div className="flex-1 flex flex-col justify-center">
                  <span className="text-[10px] font-bold text-[#667085] uppercase tracking-wider mb-2">Édition du jour</span>
                  <h3 className="text-xl font-bold text-[#1D2939] mb-2 font-serif">Cameroon Tribune</h3>
                  <p className="text-sm text-[#475467] mb-4">N° 12.845 — Mardi 25 Mars 2026</p>
                  <div className="flex flex-col sm:flex-row gap-2">
                    <Link href="/kiosque" className="inline-flex items-center justify-center gap-2 px-4 py-2 bg-[#0A8A43] hover:bg-[#066833] text-white text-sm font-bold rounded transition-colors">
                      <Eye className="w-4 h-4" /> Lire le e-Paper
                    </Link>
                    <Link href="/kiosque" className="inline-flex items-center justify-center gap-2 px-4 py-2 border border-gray-300 text-[#475467] text-sm font-bold rounded hover:bg-gray-50 transition-colors">
                      <FileText className="w-4 h-4" /> Archives
                    </Link>
                  </div>
                </div>
              </div>
            </ScrollReveal>

            {/* Abonnement CTA */}
            <ScrollReveal variant="fadeRight">
              <div className="bg-gradient-to-br from-[#066833] to-[#0A8A43] rounded-lg p-6 text-white flex flex-col justify-center relative overflow-hidden h-full">
                <div className="absolute top-0 right-0 w-32 h-32 bg-white/5 rounded-full -translate-y-12 translate-x-12" />
                <div className="absolute bottom-0 left-0 w-20 h-20 bg-white/5 rounded-full translate-y-8 -translate-x-8" />
                <div className="relative">
                  <div className="flex items-center gap-1.5 mb-2">
                    <Crown className="w-4 h-4 text-[#E8C21A]" />
                    <span className="text-[10px] font-bold uppercase tracking-wider text-green-200">Offre premium</span>
                  </div>
                  <h3 className="text-2xl font-bold mb-3">Déchiffrez, Débattez, Décidez</h3>
                  <p className="text-green-100 text-sm leading-relaxed mb-5">
                    Accédez à l'information complète sans limites. Articles premium, édition numérique, archives depuis 1974, sans publicité.
                  </p>
                  <div className="flex items-end gap-2 mb-5">
                    <span className="text-4xl font-black">26 250</span>
                    <span className="text-green-200 text-sm mb-1">FCFA / 6 mois</span>
                  </div>
                  <Link href="/subscription" className="inline-flex items-center justify-center px-6 py-3 bg-[#F21F26] hover:bg-[#C9171D] text-white font-bold rounded transition-colors w-fit">
                    S'abonner maintenant
                  </Link>
                </div>
              </div>
            </ScrollReveal>
          </div>
        </section>

        {/* ═══════════════════════════════════════════════════════
            Z9: BLOC MULTIMÉDIA — Fond sombre — scaleIn stagger
        ═══════════════════════════════════════════════════════ */}
        <section className="bg-[#1D2939]">
          <div className="max-w-[1280px] mx-auto px-4 lg:px-8 py-10">
            <ScrollReveal variant="fadeUp">
              <div className="flex items-center gap-3 mb-6">
                <div className="w-1.5 h-8 bg-[#1FA9E1] rounded-full" />
                <h2 className="text-2xl font-bold text-white">Multimédia</h2>
                <div className="flex-1 h-px bg-white/10" />
              </div>
            </ScrollReveal>

            <StaggerContainer className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5" staggerDelay={0.15}>
              {[
                { title: "Reportage : Dans les coulisses de la MC14", type: "Vidéo", duration: "12:34", img: HERO_IMG, href: "/multimedia" },
                { title: "Portfolio : Yaoundé, ville en mutation", type: "Diaporama", duration: "24 photos", img: SOCIETE_IMG, href: "/multimedia" },
                { title: "Podcast : L'économie camerounaise en 2026", type: "Audio", duration: "45:00", img: ECO_IMG, href: "/multimedia" },
              ].map((item, i) => (
                <StaggerItem key={i} variant="scaleIn">
                  <Link href={item.href} className="group block">
                    <div className="relative overflow-hidden rounded-lg bg-gray-800 aspect-video mb-3">
                      <img src={item.img} alt={item.title} className="w-full h-full object-cover opacity-80 group-hover:opacity-100 group-hover:scale-[1.02] transition-all duration-500" />
                      <div className="absolute inset-0 bg-black/30 group-hover:bg-black/10 transition-colors" />
                      <div className="absolute inset-0 flex items-center justify-center">
                        <div className="w-14 h-14 bg-white/20 backdrop-blur-sm rounded-full flex items-center justify-center group-hover:bg-white/30 transition-colors">
                          <Play className="w-6 h-6 text-white fill-white ml-0.5" />
                        </div>
                      </div>
                      <div className="absolute bottom-3 left-3 flex items-center gap-2">
                        <span className="px-2 py-0.5 bg-[#1FA9E1] text-white text-[10px] font-bold rounded">{item.type}</span>
                        <span className="text-white/80 text-xs">{item.duration}</span>
                      </div>
                    </div>
                    <h4 className="text-white font-bold text-[15px] leading-snug group-hover:text-[#1FA9E1] transition-colors">
                      {item.title}
                    </h4>
                  </Link>
                </StaggerItem>
              ))}
            </StaggerContainer>
          </div>
        </section>

        {/* ═══════════════════════════════════════════════════════
            Z9b: PERSONNALITÉS MENTIONNÉES — Maillage interne
        ═══════════════════════════════════════════════════════ */}
        <section className="bg-[#FAFAF7] border-y border-gray-200">
          <div className="max-w-[1280px] mx-auto px-4 lg:px-8 py-10">
            <ScrollReveal variant="fadeUp">
              <div className="flex items-center gap-3 mb-6">
                <div className="w-1.5 h-8 bg-[#E8C21A] rounded-full" />
                <h2 className="text-2xl font-bold text-[#1D2939]">Personnalités dans l'actualité</h2>
                <div className="flex-1 h-px bg-gray-300" />
                <Link href="/personnalites" className="text-sm font-bold text-[#B8960A] hover:text-[#E8C21A] flex items-center gap-1 transition-colors">
                  Voir toutes les personnalités <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </ScrollReveal>

            <StaggerContainer className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5" staggerDelay={0.1}>
              {[
                {
                  name: "Paul Biya",
                  title: "Président de la République du Cameroun",
                  tag: "PRÉSIDENTIEL",
                  tagColor: "#066833",
                  context: "Audience avec le Nonce apostolique en préparation de la visite papale",
                  articles: 42,
                  img: "/images/personalities/paul-biya.jpg",
                  slug: "paul-biya"
                },
                {
                  name: "Théodore Datouo",
                  title: "Président de l'Assemblée nationale",
                  tag: "POLITIQUE",
                  tagColor: "#066833",
                  context: "Élu président du bureau permanent avec 133 votes",
                  articles: 18,
                  img: "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=200&h=200&fit=crop&crop=face",
                  slug: "theodore-datouo"
                },
                {
                  name: "Aboubakary Abdoulaye",
                  title: "Président du Sénat",
                  tag: "POLITIQUE",
                  tagColor: "#066833",
                  context: "Nouvelles ambitions pour le Sénat sous sa présidence",
                  articles: 15,
                  img: "https://images.unsplash.com/photo-1560250097-0b93528c311a?w=200&h=200&fit=crop&crop=face",
                  slug: "aboubakary-abdoulaye"
                },
                {
                  name: "Joseph Dion Ngute",
                  title: "Premier Ministre, Chef du Gouvernement",
                  tag: "GOUVERNEMENT",
                  tagColor: "#0A8A43",
                  context: "Présidence du comité interministériel sur la MC14",
                  articles: 28,
                  img: "https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=200&h=200&fit=crop&crop=face",
                  slug: "joseph-dion-ngute"
                },
              ].map((person, i) => (
                <StaggerItem key={i} variant="fadeUp">
                  <Link href={`/personnalite/${person.slug}`} className="group block">

                    <div className="bg-white rounded-lg border border-gray-200 p-5 hover:shadow-md hover:border-[#E8C21A]/40 transition-all duration-300 h-full">
                      {/* Photo + Info */}
                      <div className="flex items-start gap-3.5 mb-4">
                        <div className="relative flex-shrink-0">
                          <PersonalityAvatar
                            name={person.name}
                            category={person.tag.toLowerCase() as any}
                            imageUrl={person.img}
                            size="sm"
                            enableRealImages={person.slug === 'paul-biya'}
                            className="w-14 h-14"
                          />
                          <div className="absolute -bottom-0.5 -right-0.5 w-4 h-4 bg-[#0A8A43] rounded-full border-2 border-white flex items-center justify-center">
                            <div className="w-1.5 h-1.5 bg-white rounded-full" />
                          </div>
                        </div>
                        <div className="flex-1 min-w-0">
                          <h4 className="text-[15px] font-bold text-[#1D2939] leading-tight group-hover:text-[#066833] transition-colors truncate">
                            {person.name}
                          </h4>
                          <p className="text-[11px] text-[#667085] leading-snug mt-0.5 line-clamp-2">
                            {person.title}
                          </p>
                        </div>
                      </div>

                      {/* Tag rubrique */}
                      <span
                        className="inline-block px-2 py-0.5 text-[10px] font-bold tracking-wider rounded mb-2.5"
                        style={{ backgroundColor: `${person.tagColor}10`, color: person.tagColor }}
                      >
                        {person.tag}
                      </span>

                      {/* Contexte actualité */}
                      <p className="text-[13px] text-[#475467] leading-relaxed mb-4 line-clamp-2">
                        {person.context}
                      </p>

                      {/* Footer card */}
                      <div className="flex items-center justify-between pt-3 border-t border-gray-100">
                        <span className="text-[11px] text-[#667085] flex items-center gap-1">
                          <FileText className="w-3 h-3" /> {person.articles} articles
                        </span>
                        <span className="text-[11px] font-bold text-[#B8960A] group-hover:text-[#E8C21A] transition-colors flex items-center gap-0.5">
                          Voir le profil <ChevronRight className="w-3 h-3" />
                        </span>
                      </div>
                    </div>
                  </Link>
                </StaggerItem>
              ))}
            </StaggerContainer>

            {/* Barre de personnalités supplémentaires */}
            <ScrollReveal variant="fadeIn" delay={0.3}>
              <div className="mt-6 bg-white rounded-lg border border-gray-200 p-4">
                <div className="flex items-center gap-2 mb-3">
                  <Users className="w-4 h-4 text-[#667085]" />
                  <span className="text-xs font-bold text-[#667085] uppercase tracking-wider">Également mentionnés cette semaine</span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {[
                    "Louis Paul Motaze", "Ferdinand Ngoh Ngoh", "Narcisse Mouelle Kombi",
                    "Samuel Eto'o", "Judith Yah Sunday", "Alamine Ousmane Mey",
                    "Luc Magloire Mbarga Atangana", "Emmanuel Nganou Djoumessi"
                  ].map((name, i) => (
                    <Link
                      key={i}
                      href="/personnalites"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#F8F8F5] hover:bg-[#E8C21A]/10 border border-gray-200 hover:border-[#E8C21A]/30 rounded-full text-[12px] font-medium text-[#475467] hover:text-[#1D2939] transition-all"
                    >
                      <div className="w-5 h-5 rounded-full bg-gradient-to-br from-[#0A8A43]/20 to-[#066833]/20 flex items-center justify-center text-[9px] font-bold text-[#066833]">
                        {name.split(' ').map(n => n[0]).join('').slice(0, 2)}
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
            Z10: ESPACE PUBLICITAIRE 2
        ═══════════════════════════════════════════════════════ */}
        <ScrollReveal variant="fadeIn" delay={0.1}>
          <div className="max-w-[1280px] mx-auto px-4 lg:px-8 py-4">
            <AdPlaceholder format="970×250" className="w-full" />
          </div>
        </ScrollReveal>

        {/* ═══════════════════════════════════════════════════════
            Z11: BLOCS THÉMATIQUES — stagger columns
        ═══════════════════════════════════════════════════════ */}
        <section className="max-w-[1280px] mx-auto px-4 lg:px-8 py-8">
          <StaggerContainer className="grid grid-cols-1 lg:grid-cols-3 gap-8" staggerDelay={0.15}>
            {/* Économie */}
            <StaggerItem variant="fadeUp">
              <div>
                <div className="flex items-center gap-2 mb-5 pb-3 border-b-2 border-[#0A8A43]">
                  <TrendingUp className="w-5 h-5 text-[#0A8A43]" />
                  <h2 className="text-lg font-bold text-[#1D2939]">Économie</h2>
                  <div className="flex-1" />
                  <Link href="/economie" className="text-xs font-bold text-[#0A8A43] hover:underline">Voir tout</Link>
                </div>
                <Link href="/article/orange-money-bango" className="group block mb-4">
                  <div className="relative overflow-hidden rounded-lg bg-gray-100 aspect-video mb-3">
                    <img src={ECO_IMG} alt="" className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-500" />
                    <div className="absolute top-2 left-2">
                      <PremiumBadge size="md" />
                    </div>
                  </div>
                  <h3 className="text-[15px] font-bold text-[#1D2939] leading-snug mb-1.5 group-hover:text-[#0A8A43] transition-colors">
                    Orange Money, ‘’Bango Bango’’ avec ses clients : Une campagne majeure
                  </h3>
                  <div className="flex items-center gap-2 text-xs text-[#667085]">
                    <span>25 Mar 2026</span>
                    <span className="flex items-center gap-0.5 text-[#B8960A] font-bold ml-auto"><Lock className="w-3 h-3" /> Abonnés</span>
                  </div>
                </Link>
                <div className="space-y-3 divide-y divide-gray-100">
                  {[
                    { t: "Semaine de l'argent : Sensibilisation à l'éducation financière", premium: false, slug: "semaine-mondiale-argent" },
                    { t: "FMI : Prévisions de croissance revues à la hausse pour 2026", premium: false, slug: "free-economy" },
                    { t: "CEMAC : Vers une monnaie numérique sous-régionale ?", premium: true, slug: "orange-money-bango" },
                  ].map((item, i) => (
                    <Link key={i} href={`/article/${item.slug}`} className="flex items-center gap-2 pt-3 first:pt-0 text-sm font-medium text-[#1D2939] hover:text-[#0A8A43] transition-colors leading-snug">
                      <span className="flex-1">{item.t}</span>
                      {item.premium && <Crown className="w-3 h-3 text-[#B8960A] flex-shrink-0" />}
                    </Link>
                  ))}
                </div>
              </div>
            </StaggerItem>

            {/* Société */}
            <StaggerItem variant="fadeUp">
              <div>
                <div className="flex items-center gap-2 mb-5 pb-3 border-b-2 border-[#0A8A43]">
                  <h2 className="text-lg font-bold text-[#1D2939]">Société</h2>
                  <div className="flex-1" />
                  <Link href="/societe" className="text-xs font-bold text-[#0A8A43] hover:underline">Voir tout</Link>
                </div>
                <Link href="/article/free-economy" className="group block mb-4">
                  <div className="relative overflow-hidden rounded-lg bg-gray-100 aspect-video mb-3">
                    <img src={SOCIETE_IMG} alt="" className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-500" />
                  </div>
                  <h3 className="text-[15px] font-bold text-[#1D2939] leading-snug mb-1.5 group-hover:text-[#0A8A43] transition-colors">
                    Lutte contre la haine et la xénophobie : Le Cameroun s'engage
                  </h3>
                  <div className="text-xs text-[#667085]">24 Mar 2026</div>
                </Link>
                <div className="space-y-3 divide-y divide-gray-100">
                  {[
                    { t: "Éducation : Résultats du baccalauréat en hausse", premium: false, href: "/societe" },
                    { t: "Santé : Campagne de vaccination dans le Grand Nord", premium: false, href: "/societe" },
                    { t: "Urbanisme : Yaoundé repense ses espaces verts", premium: true, href: "/societe" },
                  ].map((item, i) => (
                    <Link key={i} href={item.href} className="flex items-center gap-2 pt-3 first:pt-0 text-sm font-medium text-[#1D2939] hover:text-[#0A8A43] transition-colors leading-snug">
                      <span className="flex-1">{item.t}</span>
                      {item.premium && <Crown className="w-3 h-3 text-[#B8960A] flex-shrink-0" />}
                    </Link>
                  ))}
                </div>
              </div>
            </StaggerItem>

            {/* Sports & Culture */}
            <StaggerItem variant="fadeUp">
              <div>
                <div className="flex items-center gap-2 mb-5 pb-3 border-b-2 border-[#0A8A43]">
                  <h2 className="text-lg font-bold text-[#1D2939]">Sports & Culture</h2>
                  <div className="flex-1" />
                  <Link href="/sports" className="text-xs font-bold text-[#0A8A43] hover:underline">Voir tout</Link>
                </div>
                <div className="space-y-4">
                  {[
                    { title: "Lions Indomptables : Stage de préparation à Douala", tag: "FOOTBALL", color: "#0A8A43", premium: false, href: "/sports" },
                    { title: "Basket : Le Cameroun qualifié pour l'AfroBasket 2026", tag: "BASKET", color: "#0A8A43", premium: true, href: "/sports" },
                    { title: "Cinéma : Le film camerounais sélectionné à Cannes", tag: "CULTURE", color: "#1FA9E1", premium: false, href: "/culture" },
                    { title: "Athlétisme : Nouveau record national du 100m", tag: "ATHLÉTISME", color: "#0A8A43", premium: false, href: "/sports" },
                    { title: "Musique : Festival Écrans Noirs — Édition 2026", tag: "CULTURE", color: "#1FA9E1", premium: true, href: "/culture" },
                  ].map((item, i) => (
                    <Link key={i} href={item.href} className="group flex items-start gap-3 py-3 border-b border-gray-100 last:border-0">
                      <span className="text-3xl font-black text-[#E4E7EC] group-hover:text-[#0A8A43] transition-colors leading-none w-8 text-center flex-shrink-0">
                        {i + 1}
                      </span>
                      <div className="flex-1">
                        <div className="flex items-center gap-1.5 mb-0.5">
                          <span className="text-[10px] font-bold tracking-wider" style={{ color: item.color }}>{item.tag}</span>
                          {item.premium && <PremiumBadge />}
                        </div>
                        <h4 className="text-sm font-bold text-[#1D2939] leading-snug group-hover:text-[#0A8A43] transition-colors">
                          {item.title}
                        </h4>
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            </StaggerItem>
          </StaggerContainer>
        </section>
      </main>

      {/* Z12: Footer */}
      <ScrollReveal variant="fadeUp">
        <Footer />
      </ScrollReveal>
    </div>
  );
}
