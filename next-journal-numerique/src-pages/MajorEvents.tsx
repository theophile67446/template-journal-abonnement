"use client";

import Link from "next/link";
import React from "react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { motion } from "framer-motion";
import { 
  Calendar, 
  MapPin, 
  Users, 
  Quote, 
  ArrowRight, 
  Download, 
  Share2, 
  Eye,
  Star,
  Award,
  Globe,
  Bell
} from "lucide-react";
import { useI18n } from "@/i18n/client";

const MAJOR_EVENTS = [
  {
    id: 1,
    title: "14ème Conférence Ministérielle de l'OMC (MC14)",
    date: "15-18 Avril 2026",
    location: "Palais des Congrès, Yaoundé",
    type: "Diplomatie",
    image: "https://d2xsxph8kpxj0f.cloudfront.net/310519663349492546/dP6ryG8nM83DkoDwCxkfJv/hero-economie-4nueLyZZJmfjdpjgdLiBzV.webp",
    summary: "Le Cameroun accueille le monde pour redéfinir les règles du commerce mondial. Un événement historique pour l'Afrique Centrale.",
    attendees: "3 500 délégués",
    impact: "Rayonnement International",
    status: "En préparation"
  },
  {
    id: 2,
    title: "54ème Édition de la Fête Nationale du 20 Mai",
    date: "20 Mai 2026",
    location: "Boulevard du 20 Mai, Yaoundé",
    type: "Souveraineté",
    image: "https://d2xsxph8kpxj0f.cloudfront.net/310519663349492546/dP6ryG8nM83DkoDwCxkfJv/hero-politique-3dmpbJ6hUFSJYkDX7V5qA5.webp",
    summary: "Célébration de l'Unité Nationale sous le thème de la cohésion et du développement partagé. Défilé militaire et civil d'envergure.",
    attendees: "Nation entière",
    impact: "Unité & Cohésion",
    status: "Planifié"
  },
  {
    id: 3,
    title: "Sommet Afrique-Europe sur l'Énergie Verte",
    date: "12-14 Juin 2026",
    location: "Kribi, Complexe Portuaire",
    type: "Économie",
    image: "https://d2xsxph8kpxj0f.cloudfront.net/310519663349492546/dP6ryG8nM83DkoDwCxkfJv/hero-economie-4nueLyZZJmfjdpjgdLiBzV.webp",
    summary: "Yaoundé et Kribi au centre des enjeux énergétiques mondiaux. Signature d'accords majeurs pour l'hydrogène vert.",
    attendees: "25 Chefs d'État",
    impact: "Investissements Étrangers",
    status: "À venir"
  }
];

export default function MajorEvents() {
  const { t } = useI18n();
  return (
    <div className="min-h-screen bg-[#F9FAFB]">
      <Header />

      {/* HERO SECTION */}
      <section className="relative h-[60vh] flex items-center justify-center overflow-hidden bg-[#1D2939]">
        <div className="absolute inset-0 z-0">
          <img 
            src="https://images.unsplash.com/photo-1526628953301-3e589a6a8b74?auto=format&fit=crop&q=80&w=1200" 
            alt="Palais de l'Unité" 
            className="w-full h-full object-cover opacity-30 scale-110"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#1D2939] via-transparent to-transparent" />
        </div>

        <div className="relative z-10 max-w-[1280px] mx-auto px-4 text-center">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
          >
            <div className="inline-flex items-center gap-2 px-4 py-2 bg-[#E8C21A]/10 border border-[#E8C21A]/30 rounded-full text-[#E8C21A] text-[10px] font-black tracking-widest mb-8">
              <Star className="w-3 h-3 fill-current" /> {t("majorEvents.hero.badge")}
            </div>
            <h1 className="text-4xl lg:text-7xl font-black text-white leading-[1.1] mb-6">
              {t("majorEvents.hero.title1")} <br />
              <span className="text-[#E8C21A]">{t("majorEvents.hero.title2")}</span>
            </h1>
            <p className="text-gray-300 text-lg lg:text-xl max-w-2xl mx-auto leading-relaxed">
              {t("majorEvents.hero.subtitle")}
            </p>
          </motion.div>
        </div>
      </section>

      {/* TOP NAVIGATION / FILTER */}
      <div className="sticky top-0 z-50 bg-white/80 backdrop-blur-md border-b border-gray-100 shadow-sm">
        <div className="max-w-[1280px] mx-auto px-4 flex items-center justify-center gap-8 py-4 overflow-x-auto no-scrollbar">
          {[
            t("majorEvents.filters.all"), 
            t("majorEvents.filters.diplomacy"), 
            t("majorEvents.filters.economy"), 
            t("majorEvents.filters.culture"), 
            t("majorEvents.filters.sovereignty")
          ].map((cat, i) => (
             <button key={i} className={`text-[10px] font-black tracking-widest whitespace-nowrap px-4 py-2 rounded-full transition-all ${i === 0 ? 'bg-[#1D2939] text-white' : 'text-gray-400 hover:text-[#1D2939]'}`}>
               {cat}
             </button>
          ))}
        </div>
      </div>

      <main className="max-w-[1280px] mx-auto px-4 lg:px-8 py-16 lg:py-24">
        <div className="flex flex-col lg:flex-row gap-16">
          
          {/* MAIN CONTENT AREA */}
          <div className="lg:w-8/12 space-y-20">
            {MAJOR_EVENTS.map((event, idx) => (
              <motion.article 
                key={event.id}
                initial={{ opacity: 0, y: 40 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                className="group relative"
              >
                <div className="flex flex-col md:flex-row gap-10 items-center">
                  <div className="md:w-5/12 relative aspect-[4/5] rounded-[2rem] overflow-hidden shadow-2xl">
                    <img src={event.image} alt={event.title} className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110" />
                    <div className="absolute top-6 left-6 bg-white/90 backdrop-blur px-4 py-2 rounded-xl text-[10px] font-black text-[#1D2939] shadow-lg">
                      {event.type}
                    </div>
                  </div>

                  <div className="md:w-7/12 flex flex-col justify-center">
                    <div className="flex items-center gap-3 text-[#0A8A43] text-[10px] font-black tracking-widest mb-4">
                      <Calendar className="w-4 h-4" /> {event.date}
                    </div>
                    <h2 className="text-3xl lg:text-4xl font-black text-[#1D2939] mb-6 leading-tight group-hover:text-[#0A8A43] transition-colors">
                      {event.title}
                    </h2>
                    <p className="text-gray-500 text-lg leading-relaxed mb-8">
                      {event.summary}
                    </p>

                    <div className="grid grid-cols-2 gap-6 mb-10 p-6 bg-gray-50 rounded-2xl border border-gray-100">
                      <div>
                        <div className="text-[10px] font-black text-gray-400 tracking-widest mb-1 flex items-center gap-2">
                          <Users className="w-3 h-3" /> {t("majorEvents.event.participation")}
                        </div>
                        <div className="text-sm font-black text-[#1D2939]">{event.attendees}</div>
                      </div>
                      <div>
                        <div className="text-[10px] font-black text-gray-400 tracking-widest mb-1 flex items-center gap-2">
                          <Award className="w-3 h-3" /> {t("majorEvents.event.impact")}
                        </div>
                        <div className="text-sm font-black text-[#0A8A43]">{event.impact}</div>
                      </div>
                    </div>

                    <div className="flex items-center gap-6">
                      <Link href={`/article/grands-evenements-${event.id}`} className="inline-flex items-center gap-3 px-8 py-4 bg-[#1D2939] text-white text-[10px] font-black tracking-[0.2em] rounded-2xl hover:bg-black transition-all group-hover:shadow-xl group-hover:shadow-[rgba(29,41,57,0.2)]">
                        {t("majorEvents.event.discover")} <ArrowRight className="w-4 h-4 translate-x-0 group-hover:translate-x-2 transition-transform" />
                      </Link>
                      <button className="p-4 rounded-full bg-white border border-gray-100 text-gray-400 hover:text-[#1D2939] hover:bg-gray-50 transition-all">
                        <Eye className="w-5 h-5" />
                      </button>
                    </div>
                  </div>
                </div>

                {/* Status Indicator */}
                <div className="absolute -left-4 top-1/2 -translate-y-1/2 w-1 h-32 bg-[#0A8A43] rounded-full hidden lg:block opacity-20 group-hover:opacity-100 transition-opacity" />
              </motion.article>
            ))}
          </div>

          {/* SIDEBAR */}
          <aside className="lg:w-4/12 space-y-12">
            
            {/* Dossier Spécial Sidebar Card */}
            <div className="bg-[#1D2939] rounded-[2.5rem] p-8 text-white relative overflow-hidden shadow-2xl">
               <div className="relative z-10">
                  <div className="w-12 h-12 bg-[#0A8A43] rounded-2xl flex items-center justify-center mb-6 shadow-lg shadow-[#0A8A43]/30">
                     <Bell className="w-6 h-6 text-white animate-pulse" />
                  </div>
                  <h3 className="text-xl font-black mb-4 tracking-tighter">{t("majorEvents.sidebar.todayEtoudi")}</h3>
                  <p className="text-gray-400 text-sm leading-relaxed mb-6">
                    {t("majorEvents.sidebar.todayDesc")}
                  </p>
                  <button className="w-full py-4 bg-white/10 hover:bg-white/20 rounded-xl text-[10px] font-black tracking-widest border border-white/10 transition-all">
                    {t("majorEvents.sidebar.viewCommunique")}
                  </button>
               </div>
               <div className="absolute -bottom-10 -right-10 w-40 h-40 bg-[#0A8A43]/10 rounded-full blur-3xl" />
            </div>

            {/* ADVERTISING - Pavé Premium */}
            <div className="relative rounded-[2.5rem] bg-white border-2 border-dashed border-gray-100 p-8 flex flex-col items-center justify-center text-center">
               <div className="text-[9px] font-black text-gray-300 tracking-widest mb-4">{t("majorEvents.sidebar.adTag")}</div>
               <div className="w-full aspect-[300/600] bg-gray-50 rounded-2xl flex flex-col items-center justify-center p-6 group cursor-pointer border border-transparent hover:border-[#0A8A43] transition-all">
                  <Globe className="w-12 h-12 text-gray-200 mb-6 group-hover:text-[#0A8A43] transition-colors" />
                  <p className="text-gray-400 text-xs font-bold leading-relaxed mb-6">{t("majorEvents.sidebar.adText1")} <br/> {t("majorEvents.sidebar.adText2")}</p>
                  <button className="px-6 py-3 bg-gray-100 text-gray-400 text-[9px] font-black rounded-xl group-hover:bg-[#0A8A43] group-hover:text-white transition-all">{t("majorEvents.sidebar.adBtn")}</button>
               </div>
            </div>

            {/* QUICK LINKS SIDEBAR */}
            <div className="bg-white rounded-[2.5rem] p-8 shadow-sm border border-gray-100">
               <h3 className="text-lg font-black text-[#1D2939] mb-8 pb-4 border-b border-gray-100">{t("majorEvents.sidebar.archiveTitle")}</h3>
               <div className="space-y-6">
                  {[
                    { label: "Can TotalEnergies 2021", year: "2021", tag: "Sport", href: "/archives" },
                    { label: "Sommet de la CEMAC", year: "2023", tag: "Diplomatie", href: "/archives" },
                    { label: "Visite d'État (France)", year: "2022", tag: "Souveraineté", href: "/archives" },
                    { label: "Forum de Kribi", year: "2024", tag: "Économie", href: "/archives" }
                  ].map((link, i) => (
                    <Link key={i} href={link.href} className="flex items-center justify-between group cursor-pointer">
                       <div>
                          <p className="text-xs font-black text-[#1D2939] group-hover:text-[#0A8A43] transition-colors uppercase tracking-tight">{link.label}</p>
                          <p className="text-[10px] text-gray-400 font-bold">{link.tag} • {link.year}</p>
                       </div>
                       <div className="w-8 h-8 rounded-full bg-gray-50 flex items-center justify-center group-hover:bg-[#0A8A43] transition-all">
                          <ArrowRight className="w-3 h-3 text-gray-400 group-hover:text-white transition-colors" />
                       </div>
                    </Link>
                  ))}
               </div>
            </div>

            {/* FACT SHEET CALLOUT */}
            <div className="bg-[#E8C21A] rounded-[2.5rem] p-10 shadow-xl shadow-[#E8C21A]/10 relative overflow-hidden group">
               <div className="relative z-10">
                  <h3 className="text-xl font-black text-[#1D2939] mb-4">{t("majorEvents.sidebar.decryptionTitle")}</h3>
                  <p className="text-[#1D2939]/70 text-sm font-bold leading-relaxed mb-8">
                    {t("majorEvents.sidebar.decryptionDesc")}
                  </p>
                  <button className="flex items-center gap-3 px-8 py-4 bg-[#1D2939] text-white text-[10px] font-black rounded-2xl hover:bg-black transition-all">
                    {t("majorEvents.sidebar.consultDossier")} <Eye className="w-4 h-4" />
                  </button>
               </div>
               <Star className="absolute -bottom-6 -right-6 w-32 h-32 text-white/20 rotate-12 group-hover:rotate-45 transition-transform duration-1000" />
            </div>

          </aside>
        </div>
      </main>

      <Footer />
    </div>
  );
}
