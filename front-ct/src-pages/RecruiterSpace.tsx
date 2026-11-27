"use client";

import Link from "next/link";
import { 
  Users, Building2, LayoutDashboard, Send, 
  BarChart3, ShieldCheck, Mail, ArrowRight,
  TrendingUp, CheckCircle2, Search, Zap,
  Globe, Award
} from "lucide-react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { ScrollReveal, StaggerContainer, StaggerItem } from "@/components/ScrollReveal";

/**
 * PAGE ESPACE RECRUTEUR — Cameroon Tribune
 * Espace dédié aux entreprises et administrations pour la diffusion d'offres d'emploi.
 */

export default function RecruiterSpace() {
  return (
    <div className="min-h-screen bg-white">
      <Header />

      <main>
        {/* Hero Section */}
        <section className="bg-gradient-to-br from-[#101820] to-[#1B222B] text-white py-20 lg:py-32 relative overflow-hidden">
          <div className="absolute inset-0 opacity-10 pointer-events-none">
            <div className="absolute top-0 right-0 w-[800px] h-[800px] bg-[#0A8A43] rounded-full translate-x-1/2 -translate-y-1/2 blur-[120px]" />
          </div>

          <div className="max-w-[1280px] mx-auto px-4 lg:px-8 relative z-10">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
              <div className="lg:col-span-7">
                <ScrollReveal variant="fadeLeft">
                  <span className="inline-flex items-center gap-2 px-3 py-1 bg-[#E8C21A] text-[#101820] text-[11px] font-black tracking-widest rounded-full mb-6">
                    <Building2 className="w-3.5 h-3.5" /> ÉDITION BUSINESS
                  </span>
                  <h1 className="text-4xl lg:text-6xl font-black mb-8 leading-tight font-serif">
                    Recrutez les meilleurs talents avec le quotidien de référence
                  </h1>
                  <p className="text-xl text-gray-300 mb-10 leading-relaxed max-w-2xl">
                    Diffusez vos offres d'emploi auprès de la plus large audience professionnelle au Cameroun. Profitez de notre autorité institutionnelle pour attirer les profils qualifiés.
                  </p>
                  <div className="flex flex-col sm:flex-row gap-4">
                    <button className="px-8 py-4 bg-[#0A8A43] hover:bg-[#066833] text-white font-bold rounded-xl transition-all shadow-xl shadow-green-900/20 flex items-center justify-center gap-2">
                      Diffuser une offre <Send className="w-4 h-4" />
                    </button>
                    <button className="px-8 py-4 bg-white/10 hover:bg-white/20 text-white font-bold rounded-xl transition-all border border-white/20 backdrop-blur-sm">
                      Consulter nos tarifs
                    </button>
                  </div>
                </ScrollReveal>
              </div>

              <div className="lg:col-span-5 hidden lg:block">
                <ScrollReveal variant="fadeRight" delay={0.2}>
                  <div className="bg-white/5 backdrop-blur-md rounded-3xl p-8 border border-white/10 shadow-2xl relative">
                    {/* Stats Card Overlay */}
                    <div className="absolute -top-6 -left-6 bg-white p-6 rounded-2xl shadow-2xl border border-gray-100 transform -rotate-3">
                       <div className="flex items-center gap-3 mb-2">
                          <div className="w-10 h-10 bg-[#0A8A43]/10 rounded-full flex items-center justify-center text-[#0A8A43]">
                            <TrendingUp className="w-5 h-5" />
                          </div>
                          <div>
                            <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Audience Mensuelle</p>
                            <p className="text-xl font-black text-[#1D2939]">1.2M +</p>
                          </div>
                       </div>
                    </div>

                    <div className="space-y-6">
                      <div className="flex items-center gap-4 p-4 bg-white/5 rounded-2xl border border-white/5">
                        <Users className="w-8 h-8 text-[#E8C21A]" />
                        <div>
                          <p className="text-sm font-bold text-white">Portée Exceptionnelle</p>
                          <p className="text-xs text-gray-400">Accédez à des candidats dans les 10 régions.</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-4 p-4 bg-white/5 rounded-2xl border border-white/5">
                        <ShieldCheck className="w-8 h-8 text-[#1FA9E1]" />
                        <div>
                          <p className="text-sm font-bold text-white">Crédibilité Institutionnelle</p>
                          <p className="text-xs text-gray-400">Associez votre marque à Cameroon Tribune.</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-4 p-4 bg-white/5 rounded-2xl border border-white/5">
                        <BarChart3 className="w-8 h-8 text-[#F21F26]" />
                        <div>
                          <p className="text-sm font-bold text-white">Tableau de bord intelligent</p>
                          <p className="text-xs text-gray-400">Suivez les candidatures en temps réel.</p>
                        </div>
                      </div>
                    </div>
                  </div>
                </ScrollReveal>
              </div>
            </div>
          </div>
        </section>

        {/* Core Benefits */}
        <section className="py-24 bg-white">
          <div className="max-w-[1280px] mx-auto px-4 lg:px-8">
            <div className="text-center max-w-3xl mx-auto mb-20">
              <ScrollReveal variant="fadeUp">
                <h2 className="text-3xl lg:text-4xl font-black text-[#1D2939] mb-6 font-serif uppercase tracking-tight">
                  Pourquoi recruter via Cameroon Tribune ?
                </h2>
                <div className="h-1.5 w-24 bg-[#0A8A43] mx-auto rounded-full mb-6" />
                <p className="text-lg text-[#667085] leading-relaxed">
                  Qu'il s'agisse d'un poste cadre, d'un technicien spécialisé ou d'un stagiaire, nous vous offrons les outils pour trouver la perle rare.
                </p>
              </ScrollReveal>
            </div>

            <StaggerContainer className="grid grid-cols-1 md:grid-cols-3 gap-10" staggerDelay={0.1}>
              {[
                {
                  icon: LayoutDashboard,
                  title: "Gestion Simplifiée",
                  desc: "Un espace dédié pour publier, modifier et archiver vos offres en quelques clics.",
                  color: "#0A8A43"
                },
                {
                  icon: Zap,
                  title: "Diffusion Multicanale",
                  desc: "Votre offre est visible sur le web, l'application mobile et peut être relayée dans la version papier.",
                  color: "#F21F26"
                },
                {
                  icon: Globe,
                  title: "Audience de Qualité",
                  desc: "Cameroon Tribune est lu par les décideurs, les cadres et les hauts fonctionnaires du pays.",
                  color: "#1FA9E1"
                }
              ].map((benefit, i) => (
                <StaggerItem key={i} variant="fadeUp">
                  <div className="p-8 rounded-3xl bg-gray-50 border border-gray-100 hover:border-[#0A8A43]/20 hover:bg-white hover:shadow-xl transition-all group">
                    <div className="w-16 h-16 rounded-2xl bg-white shadow-sm flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                      <benefit.icon className="w-8 h-8" style={{ color: benefit.color }} />
                    </div>
                    <h3 className="text-xl font-black text-[#101820] mb-4">{benefit.title}</h3>
                    <p className="text-[#667085] leading-relaxed text-sm">{benefit.desc}</p>
                  </div>
                </StaggerItem>
              ))}
            </StaggerContainer>
          </div>
        </section>

        {/* Plans & Pricing (Visual Mock) */}
        <section className="py-24 bg-[#F8F8F5]">
          <div className="max-w-[1280px] mx-auto px-4 lg:px-8">
             <div className="text-center mb-16">
               <ScrollReveal variant="fadeUp">
                  <h2 className="text-3xl font-black text-[#1D2939] mb-4">Nos Formules de Diffusion</h2>
                  <p className="text-gray-500 font-medium italic">Choisissez la visibilité qui correspond à vos besoins</p>
               </ScrollReveal>
             </div>

             <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                {/* Plan Basic */}
                <ScrollReveal variant="fadeUp" delay={0.1}>
                  <div className="bg-white rounded-3xl p-8 border border-gray-100 shadow-sm relative overflow-hidden group">
                    <div className="mb-8">
                       <h4 className="text-lg font-bold text-[#1D2939] mb-2 uppercase tracking-wider">Essentiel</h4>
                       <p className="text-xs text-gray-400">Pour les PME et besoins ponctuels</p>
                    </div>
                    <div className="mb-8">
                       <span className="text-4xl font-black text-[#1D2939]">15 000</span>
                       <span className="text-sm font-bold text-gray-400 ml-1">FCFA / offre</span>
                    </div>
                    <ul className="space-y-4 mb-10">
                       <li className="flex items-center gap-3 text-sm text-[#475467]">
                          <CheckCircle2 className="w-5 h-5 text-[#0A8A43]" /> Visibilité web 30 jours
                       </li>
                       <li className="flex items-center gap-3 text-sm text-[#475467]">
                          <CheckCircle2 className="w-5 h-5 text-[#0A8A43]" /> Logo de votre entreprise
                       </li>
                       <li className="flex items-center gap-3 text-sm text-[#475467]">
                          <CheckCircle2 className="w-5 h-5 text-gray-200" /> Relay mobile
                       </li>
                    </ul>
                    <button className="w-full py-4 border-2 border-gray-100 text-[#1D2939] font-bold rounded-xl hover:bg-[#1D2939] hover:text-white transition-all">
                       Choisir cette offre
                    </button>
                  </div>
                </ScrollReveal>

                {/* Plan Premium (Highlighted) */}
                <ScrollReveal variant="fadeUp" delay={0.2}>
                  <div className="bg-white rounded-3xl p-8 border-2 border-[#0A8A43] shadow-2xl relative overflow-hidden scale-105 z-10">
                    <div className="absolute top-0 right-0 bg-[#0A8A43] text-white text-[10px] font-black px-4 py-1 rounded-bl-xl uppercase tracking-widest">Recommandé</div>
                    <div className="mb-8">
                       <h4 className="text-lg font-bold text-[#1D2939] mb-2 uppercase tracking-wider flex items-center gap-2">
                          <Award className="w-5 h-5 text-[#E8C21A]" /> Premium Boss
                       </h4>
                       <p className="text-xs text-gray-400">Visibilité maximale et urgence</p>
                    </div>
                    <div className="mb-8">
                       <span className="text-4xl font-black text-[#1D2939]">45 000</span>
                       <span className="text-sm font-bold text-gray-400 ml-1">FCFA / offre</span>
                    </div>
                    <ul className="space-y-4 mb-10">
                       <li className="flex items-center gap-3 text-sm font-bold text-[#101820]">
                          <CheckCircle2 className="w-5 h-5 text-[#0A8A43]" /> Mise en avant "En Vedette"
                       </li>
                       <li className="flex items-center gap-3 text-sm text-[#475467]">
                          <CheckCircle2 className="w-5 h-5 text-[#0A8A43]" /> Visibilité illimitée
                       </li>
                       <li className="flex items-center gap-3 text-sm text-[#475467]">
                          <CheckCircle2 className="w-5 h-5 text-[#0A8A43]" /> Relay mobile Push
                       </li>
                       <li className="flex items-center gap-3 text-sm text-[#475467]">
                          <CheckCircle2 className="w-5 h-5 text-[#0A8A43]" /> Alerte email aux candidats
                       </li>
                    </ul>
                    <button className="w-full py-4 bg-[#0A8A43] text-white font-bold rounded-xl hover:bg-[#066833] transition-all shadow-lg shadow-green-900/20">
                       Démarrer le recrutement
                    </button>
                  </div>
                </ScrollReveal>

                {/* Plan Admin/Institution */}
                <ScrollReveal variant="fadeUp" delay={0.3}>
                  <div className="bg-[#1D2939] rounded-3xl p-8 border border-white/5 shadow-sm relative overflow-hidden text-white">
                    <div className="mb-8">
                       <h4 className="text-lg font-bold mb-2 uppercase tracking-wider">Institutionnel</h4>
                       <p className="text-xs text-gray-400">Pour les Ministères et Grandes Écoles</p>
                    </div>
                    <div className="mb-8">
                       <p className="text-2xl font-black italic">Sur Devis</p>
                    </div>
                    <ul className="space-y-4 mb-10">
                       <li className="flex items-center gap-3 text-sm text-gray-300">
                          <CheckCircle2 className="w-5 h-5 text-[#E8C21A]" /> Forfait annuel illimité
                       </li>
                       <li className="flex items-center gap-3 text-sm text-gray-300">
                          <CheckCircle2 className="w-5 h-5 text-[#E8C21A]" /> Page entreprise personnalisée
                       </li>
                       <li className="flex items-center gap-3 text-sm text-gray-300">
                          <CheckCircle2 className="w-5 h-5 text-[#E8C21A]" /> Support dédié 24/7
                       </li>
                    </ul>
                    <button className="w-full py-4 border-2 border-white/10 text-white font-bold rounded-xl hover:bg-white hover:text-[#1D2939] transition-all">
                       Contactez notre régie
                    </button>
                  </div>
                </ScrollReveal>
             </div>
          </div>
        </section>

        {/* Quick Signup Form */}
        <section className="py-24 bg-white relative">
           <div className="max-w-[1000px] mx-auto px-4">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
                 <div>
                    <ScrollReveal variant="fadeLeft">
                       <h3 className="text-4xl font-black text-[#1D2939] mb-8 font-serif leading-tight">
                          Prêt à trouver votre futur collaborateur ?
                       </h3>
                       <div className="space-y-6">
                          <div className="flex gap-4">
                             <div className="flex-shrink-0 w-12 h-12 bg-green-50 rounded-xl flex items-center justify-center text-[#0A8A43]">
                                <Mail className="w-6 h-6" />
                             </div>
                             <div>
                                <h4 className="font-bold text-[#1D2939]">Contact Direct</h4>
                                <p className="text-sm text-gray-500">regie.pub@sopecam.cm</p>
                             </div>
                          </div>
                          <div className="flex gap-4">
                             <div className="flex-shrink-0 w-12 h-12 bg-blue-50 rounded-xl flex items-center justify-center text-[#1FA9E1]">
                                <Search className="w-6 h-6" />
                             </div>
                             <div>
                                <h4 className="font-bold text-[#1D2939]">Assistance Recrutement</h4>
                                <p className="text-sm text-gray-500">Conseils personnalisés pour vos annonces</p>
                             </div>
                          </div>
                       </div>
                    </ScrollReveal>
                 </div>

                 <div className="bg-white rounded-3xl p-8 shadow-2xl border border-gray-100">
                    <ScrollReveal variant="fadeUp">
                       <form className="space-y-5" onSubmit={(e) => e.preventDefault()}>
                          <div className="grid grid-cols-2 gap-4">
                             <div className="space-y-1.5">
                                <label className="text-xs font-bold text-gray-400 uppercase tracking-widest">Entreprise</label>
                                <input type="text" className="w-full bg-gray-50 border border-gray-100 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#0A8A43]" placeholder="Nom de la société" />
                             </div>
                             <div className="space-y-1.5">
                                <label className="text-xs font-bold text-gray-400 uppercase tracking-widest">Ville</label>
                                <input type="text" className="w-full bg-gray-50 border border-gray-100 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#0A8A43]" placeholder="Yaoundé, Douala..." />
                             </div>
                          </div>
                          <div className="space-y-1.5">
                             <label className="text-xs font-bold text-gray-400 uppercase tracking-widest">Email professionnel</label>
                             <input type="email" className="w-full bg-gray-50 border border-gray-100 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#0A8A43]" placeholder="hr@entreprise.cm" />
                          </div>
                          <div className="space-y-1.5">
                             <label className="text-xs font-bold text-gray-400 uppercase tracking-widest">Votre message</label>
                             <textarea rows={4} className="w-full bg-gray-50 border border-gray-100 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#0A8A43]" placeholder="Détails de votre besoin (Type de poste, urgence...)" />
                          </div>
                          <button className="w-full py-4 bg-[#F21F26] text-white font-black rounded-xl hover:bg-[#C9171D] transition-all flex items-center justify-center gap-2">
                             Demander l'ouverture d'un compte <ArrowRight className="w-4 h-4" />
                          </button>
                       </form>
                    </ScrollReveal>
                 </div>
              </div>
           </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
