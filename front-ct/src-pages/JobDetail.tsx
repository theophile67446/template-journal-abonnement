"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useState, useMemo } from "react";
import {
  Briefcase, Calendar, MapPin, Building2,
  ArrowLeft, Clock, Bookmark, GraduationCap,
  DollarSign, CheckCircle2, Share2, Printer,
  Mail, Send, FileText, Globe, AlertCircle,
  Users, Building, Timer, Star, Wifi, ExternalLink
} from "lucide-react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { useJob, useJobs } from "@/lib/hooks";
import { useI18n } from "@/i18n/client";
import { motion } from "framer-motion";

export default function JobDetail() {
  const { t } = useI18n();
  const params = useParams() as { id: string };
  const [isSaved, setIsSaved] = useState(false);
  const [activeTab, setActiveTab] = useState<"details" | "company">("details");

  const { data: job, loading } = useJob(params?.id || "");
  const { data: allJobs } = useJobs();

  const similarJobs = useMemo(() => {
    if (!allJobs || !job) return [];
    const bySector = allJobs.filter(j => j.id !== job.id && j.sector === job.sector);
    return bySector.length >= 2 ? bySector.slice(0, 2) : allJobs.filter(j => j.id !== job.id).slice(0, 2);
  }, [allJobs, job]);

  const mailtoLink = useMemo(() => {
    if (!job?.email) return undefined;
    const subject = encodeURIComponent(`Candidature — ${job.title} (Réf. ${job.id})`);
    const body = encodeURIComponent(
      `Madame, Monsieur,\n\nJe vous adresse ma candidature pour le poste de ${job.title} (Réf. ${job.id}).\n\nVeuillez trouver ci-joint mon CV et ma lettre de motivation.\n\nCordialement`
    );
    return `mailto:${job.email}?subject=${subject}&body=${body}`;
  }, [job]);

  if (loading) return (
    <div className="min-h-screen bg-[#F8F8F5] flex flex-col">
      <Header />
      <main className="flex-1 flex items-center justify-center text-[#667085]">{t("jobs.detail.loading")}</main>
      <Footer />
    </div>
  );

  if (!job) return (
    <div className="min-h-screen bg-[#F8F8F5] flex flex-col">
      <Header />
      <main className="flex-1 flex flex-col items-center justify-center gap-3 text-[#667085] py-24">
        <Briefcase className="w-10 h-10 text-gray-300" />
        <p className="text-xl font-bold text-[#1D2939]">{t("jobs.detail.notFound")}</p>
        <p className="text-sm">{t("jobs.detail.notFoundText")}</p>
        <Link href="/emplois" className="text-sm font-bold text-[#0A8A43] hover:underline">← {t("jobs.detail.backToList")}</Link>
      </main>
      <Footer />
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F8F8F5]">
      <Header />

      <main className="pb-24">
        {/* ─── NAVIGATION ─── */}
        <div className="bg-white border-b border-gray-100">
          <div className="max-w-[1280px] mx-auto px-4 lg:px-8 py-4">
            <div className="flex items-center justify-between">
              <Link href="/emplois" className="flex items-center gap-2 text-sm font-bold text-[#667085] hover:text-[#0A8A43] transition-colors group">
                <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
                {t("jobs.detail.backToList")}
              </Link>
              <div className="flex items-center gap-2">
                <button className="p-2 text-[#667085] hover:text-[#0A8A43] transition-colors rounded-lg hover:bg-gray-50">
                  <Share2 className="w-5 h-5" />
                </button>
                <button className="p-2 text-[#667085] hover:text-[#0A8A43] transition-colors rounded-lg hover:bg-gray-50" onClick={() => window.print()}>
                  <Printer className="w-5 h-5" />
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* ─── JOB HEADER ─── */}
        <div className="bg-white border-b border-gray-100 shadow-sm relative overflow-hidden">
          <div className="absolute top-0 right-0 w-1/3 h-full bg-[#0A8A43]/5 -skew-x-12 translate-x-1/2" />

          <div className="max-w-[1280px] mx-auto px-4 lg:px-8 py-10 relative z-10">
            <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-8">
              <div className="flex-1">
                <div className="flex flex-wrap items-center gap-2 mb-5">
                  <span className="px-4 py-1.5 bg-[#0A8A43]/10 text-[#0A8A43] text-[10px] font-black rounded-full uppercase tracking-widest border border-[#0A8A43]/20">
                    {job.type}
                  </span>
                  <span className="px-4 py-1.5 bg-gray-100 text-[#475467] text-[10px] font-black rounded-full uppercase tracking-widest">
                    {job.sector}
                  </span>
                  {job.isRemote && (
                    <span className="flex items-center gap-1 px-3 py-1.5 bg-blue-50 text-blue-600 text-[10px] font-black rounded-full uppercase tracking-widest border border-blue-100">
                      <Wifi className="w-3 h-3" /> {t("jobs.remotePossible")}
                    </span>
                  )}
                  {job.featured && (
                    <span className="flex items-center gap-1 px-3 py-1.5 bg-[#E8C21A]/10 text-[#B8960A] text-[10px] font-black rounded-full uppercase tracking-widest border border-[#E8C21A]/30">
                      <Star className="w-3 h-3 fill-current" /> {t("jobs.stats.featured")}
                    </span>
                  )}
                </div>

                <h1 className="text-3xl lg:text-4xl font-black text-[#1D2939] mb-5 leading-tight" style={{ fontFamily: "'Merriweather', serif" }}>
                  {job.title}
                </h1>

                <div className="flex flex-wrap items-center gap-x-8 gap-y-4 text-[#667085]">
                  <div className="flex items-center gap-3">
                    {job.companyLogo ? (
                      <img src={job.companyLogo} alt={job.company} className="w-10 h-10 object-contain rounded-xl border border-gray-100 bg-white p-1" />
                    ) : (
                      <div className="w-10 h-10 rounded-xl bg-gray-50 flex items-center justify-center text-[#0A8A43]">
                        <Building2 className="w-5 h-5" />
                      </div>
                    )}
                    <div>
                      <p className="text-[10px] font-black uppercase tracking-widest text-[#98A2B3]">{t("jobs.detail.company")}</p>
                      <p className="text-sm font-bold text-[#1D2939]">{job.company}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-gray-50 flex items-center justify-center text-[#0A8A43]">
                      <MapPin className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="text-[10px] font-black uppercase tracking-widest text-[#98A2B3]">{t("jobs.detail.location")}</p>
                      <p className="text-sm font-bold text-[#1D2939]">{job.location}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-gray-50 flex items-center justify-center text-[#0A8A43]">
                      <Clock className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="text-[10px] font-black uppercase tracking-widest text-[#98A2B3]">{t("jobs.detail.published")}</p>
                      <p className="text-sm font-bold text-[#1D2939]">{job.publishDate}</p>
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex flex-col gap-3 lg:w-52 lg:flex-shrink-0">
                {mailtoLink ? (
                  <a href={mailtoLink}>
                    <button className="w-full px-6 py-4 bg-[#F21F26] hover:bg-[#C9171D] text-white font-black rounded-2xl shadow-lg shadow-red-500/20 transition-all hover:scale-105 active:scale-95 flex items-center justify-center gap-2">
                      POSTULER <Send className="w-4 h-4" />
                    </button>
                  </a>
                ) : (
                  <button disabled className="w-full px-6 py-4 bg-gray-300 text-gray-500 font-black rounded-2xl cursor-not-allowed flex items-center justify-center gap-2">
                    POSTULER <Send className="w-4 h-4" />
                  </button>
                )}
                <button
                  onClick={() => setIsSaved(!isSaved)}
                  className={`w-full px-6 py-4 border-2 rounded-2xl font-black transition-all flex items-center justify-center gap-2 ${
                    isSaved
                      ? "bg-[#0A8A43] border-[#0A8A43] text-white"
                      : "border-gray-200 text-[#475467] hover:border-[#0A8A43] hover:text-[#0A8A43]"
                  }`}
                >
                  <Bookmark className={`w-4 h-4 ${isSaved ? "fill-current" : ""}`} />
                  {isSaved ? t("jobs.detail.saved") : t("jobs.detail.save")}
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* ─── MAIN CONTENT ─── */}
        <div className="max-w-[1280px] mx-auto px-4 lg:px-8 mt-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">

            {/* ─── LEFT COLUMN ─── */}
            <div className="lg:col-span-8 space-y-10">
              <div className="bg-white rounded-[2.5rem] p-8 lg:p-10 shadow-sm border border-gray-100">
                {/* Onglets */}
                <div className="flex items-center gap-8 border-b border-gray-100 mb-8">
                  {([
                    { id: "details", label: t("jobs.detail.tabDetails") },
                    { id: "company", label: t("jobs.detail.tabCompany") },
                  ] as const).map(({ id, label }) => (
                    <button
                      key={id}
                      onClick={() => setActiveTab(id)}
                      className={`pb-4 text-xs font-black uppercase tracking-widest transition-all relative ${
                        activeTab === id ? "text-[#0A8A43]" : "text-[#98A2B3] hover:text-[#1D2939]"
                      }`}
                    >
                      {label}
                      {activeTab === id && (
                        <motion.div layoutId="jobTab" className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#0A8A43] rounded-full" />
                      )}
                    </button>
                  ))}
                </div>

                {/* TAB: Détails */}
                {activeTab === "details" && (
                  <div className="prose prose-sm max-w-none text-[#475467]">
                    <h3 className="text-xl font-black text-[#1D2939] mb-4">{t("jobs.detail.descriptionTitle")}</h3>
                    <p className="mb-8 leading-relaxed">{job.description}</p>

                    {job.tasks && job.tasks.length > 0 && (
                      <>
                        <h3 className="text-xl font-black text-[#1D2939] mb-4">{t("jobs.detail.missions")}</h3>
                        <ul className="space-y-3 mb-8">
                          {job.tasks.map((task, i) => (
                            <li key={i} className="flex items-start gap-3 list-none">
                              <CheckCircle2 className="w-5 h-5 text-[#0A8A43] flex-shrink-0 mt-0.5" />
                              <span>{task}</span>
                            </li>
                          ))}
                        </ul>
                      </>
                    )}

                    {job.requirements && job.requirements.length > 0 && (
                      <>
                        <h3 className="text-xl font-black text-[#1D2939] mb-4">{t("jobs.detail.profile")}</h3>
                        <ul className="space-y-3 mb-8">
                          {job.requirements.map((req, i) => (
                            <li key={i} className="flex items-start gap-3 list-none">
                              <div className="w-5 h-5 rounded bg-[#E8C21A]/20 flex items-center justify-center flex-shrink-0 mt-0.5">
                                <CheckCircle2 className="w-3.5 h-3.5 text-[#B8960A]" />
                              </div>
                              <span>{req}</span>
                            </li>
                          ))}
                        </ul>
                      </>
                    )}

                    {job.benefits && job.benefits.length > 0 && (
                      <>
                        <h3 className="text-xl font-black text-[#1D2939] mb-4">{t("jobs.detail.benefits")}</h3>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-8">
                          {job.benefits.map((benefit, i) => (
                            <div key={i} className="bg-[#F8F8F5] p-4 rounded-2xl flex items-center gap-3">
                              <Star className="w-4 h-4 text-[#E8C21A] fill-current flex-shrink-0" />
                              <span className="text-sm font-bold text-[#1D2939]">{benefit}</span>
                            </div>
                          ))}
                        </div>
                      </>
                    )}

                    {/* CTA postuler */}
                    <div className="mt-8 p-7 bg-[#0A8A43]/5 rounded-3xl border border-[#0A8A43]/10">
                      <h4 className="font-black text-[#1D2939] uppercase tracking-wider mb-3">{t("jobs.detail.howToApply")}</h4>
                      <p className="text-sm text-[#475467] mb-5">
                        {t("jobs.detail.applyInstructions", { ref: job.id })}
                      </p>
                      {job.email ? (
                        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                          <div className="flex-1 p-4 bg-white rounded-2xl border border-gray-100 flex items-center gap-3">
                            <Mail className="w-5 h-5 text-[#0A8A43] flex-shrink-0" />
                            <span className="font-bold text-[#1D2939] text-sm break-all">{job.email}</span>
                          </div>
                          {mailtoLink && (
                            <a href={mailtoLink}>
                              <button className="px-6 py-4 bg-[#0A8A43] text-white font-black text-xs tracking-widest rounded-2xl hover:bg-[#066833] transition-colors whitespace-nowrap w-full sm:w-auto">
                                {t("jobs.detail.applyByEmail")}
                              </button>
                            </a>
                          )}
                        </div>
                      ) : (
                        <p className="text-sm text-[#667085] italic">{t("jobs.detail.seeFullOffer")}</p>
                      )}
                    </div>
                  </div>
                )}

                {/* TAB: Entreprise */}
                {activeTab === "company" && (
                  <div>
                    <div className="flex items-center gap-4 mb-6">
                      {job.companyLogo ? (
                        <img src={job.companyLogo} alt={job.company} className="w-16 h-16 object-contain rounded-2xl border border-gray-100 bg-white p-2" />
                      ) : (
                        <div className="w-16 h-16 bg-[#0A8A43]/10 rounded-2xl flex items-center justify-center">
                          <Building2 className="w-8 h-8 text-[#0A8A43]" />
                        </div>
                      )}
                      <div>
                        <h3 className="text-xl font-black text-[#1D2939]">{job.company}</h3>
                        <p className="text-sm text-[#667085] capitalize">{job.sector}</p>
                      </div>
                    </div>

                    {job.companyDescription ? (
                      <p className="text-sm text-[#475467] leading-relaxed mb-6">{job.companyDescription}</p>
                    ) : (
                      <div className="bg-[#F8F8F5] rounded-2xl p-6 text-center mb-6">
                        <Building className="w-8 h-8 text-gray-300 mx-auto mb-3" />
                        <p className="text-sm text-[#667085]">{t("jobs.detail.noCompanyDesc")}</p>
                      </div>
                    )}

                    <div className="flex flex-wrap gap-3">
                      {job.companyWebsite ? (
                        <a
                          href={job.companyWebsite}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center gap-2 px-5 py-3 bg-[#0A8A43] text-white text-sm font-bold rounded-xl hover:bg-[#066833] transition-colors"
                        >
                          <ExternalLink className="w-4 h-4" /> {t("jobs.detail.visitWebsite")}
                        </a>
                      ) : (
                        <span className="flex items-center gap-2 px-5 py-3 bg-gray-100 text-[#98A2B3] text-sm font-medium rounded-xl cursor-not-allowed">
                          <Globe className="w-4 h-4" /> {t("jobs.detail.noWebsite")}
                        </span>
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* Offres similaires */}
              {similarJobs.length > 0 && (
                <div>
                  <h3 className="text-xl font-black text-[#1D2939] uppercase tracking-wider mb-5">
                    {t("jobs.detail.similar")}
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                    {similarJobs.map(sj => (
                      <Link key={sj.id} href={`/emplois/${sj.id}`} className="bg-white p-6 rounded-[2rem] border border-gray-100 hover:shadow-xl hover:border-[#0A8A43]/20 transition-all group block">
                        <div className="flex items-center gap-3 mb-3">
                          {sj.companyLogo ? (
                            <img src={sj.companyLogo} alt={sj.company} className="w-8 h-8 object-contain rounded-lg border border-gray-100 bg-white p-0.5 flex-shrink-0" />
                          ) : (
                            <div className="w-8 h-8 bg-gray-50 rounded-lg flex items-center justify-center flex-shrink-0">
                              <Building2 className="w-4 h-4 text-[#98A2B3]" />
                            </div>
                          )}
                          <p className="text-[10px] font-black text-[#0A8A43] uppercase tracking-widest truncate">{sj.company}</p>
                        </div>
                        <h4 className="font-bold text-[#1D2939] group-hover:text-[#0A8A43] transition-colors mb-3 line-clamp-2">{sj.title}</h4>
                        <div className="flex items-center gap-4 text-[10px] text-[#667085] font-bold uppercase tracking-widest">
                          <span className="flex items-center gap-1"><MapPin className="w-3 h-3" /> {sj.location}</span>
                          <span className="flex items-center gap-1"><Briefcase className="w-3 h-3" /> {sj.type}</span>
                        </div>
                        <p className="mt-3 text-[10px] text-[#F21F26] font-bold uppercase tracking-widest flex items-center gap-1">
                          <Timer className="w-3 h-3" /> {t("jobs.deadline", { date: sj.deadline })}
                        </p>
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* ─── SIDEBAR ─── */}
            <aside className="lg:col-span-4 space-y-6">
              {/* Récapitulatif */}
              <div className="bg-[#1D2939] rounded-[2.5rem] p-8 text-white shadow-2xl relative overflow-hidden">
                <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-[#0A8A43] via-[#E8C21A] to-[#F21F26]" />

                <h3 className="font-black text-xs uppercase tracking-[0.2em] mb-6 text-[#E8C21A]">{t("jobs.detail.summary")}</h3>

                <div className="space-y-5">
                  {[
                    { icon: Timer, label: t("jobs.detail.deadlineLbl"), value: job.deadline, red: true },
                    { icon: GraduationCap, label: t("jobs.filters.experience"), value: job.experience },
                    { icon: DollarSign, label: t("jobs.detail.salary"), value: job.salary || t("jobs.detail.undisclosed") },
                    { icon: Building, label: t("jobs.detail.sector"), value: job.sector },
                    { icon: MapPin, label: t("jobs.detail.location"), value: job.location },
                  ].map(({ icon: Icon, label, value, red }) => (
                    <div key={label} className="flex items-start gap-3">
                      <div className="w-9 h-9 rounded-xl bg-white/5 flex items-center justify-center text-white/40 flex-shrink-0">
                        <Icon className="w-4 h-4" />
                      </div>
                      <div>
                        <p className="text-[10px] font-black uppercase tracking-widest text-white/40 mb-0.5">{label}</p>
                        <p className={`text-sm font-bold ${red ? "text-[#F21F26]" : "text-white"}`}>{value}</p>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="mt-8 pt-6 border-t border-white/10">
                  <div className="flex items-center gap-3 mb-4">
                    {job.companyLogo ? (
                      <img src={job.companyLogo} alt={job.company} className="w-12 h-12 object-contain rounded-2xl bg-white p-1.5 border border-white/10" />
                    ) : (
                      <div className="w-12 h-12 bg-white rounded-2xl flex items-center justify-center text-[#1D2939] font-black text-lg">
                        {job.company?.[0]}
                      </div>
                    )}
                    <div>
                      <h4 className="font-black text-sm text-white">{job.company}</h4>
                      {job.companyWebsite ? (
                        <a href={job.companyWebsite} target="_blank" rel="noopener noreferrer" className="text-[10px] text-[#0A8A43] font-bold hover:underline flex items-center gap-1">
                          {t("jobs.detail.website")} <ExternalLink className="w-2.5 h-2.5" />
                        </a>
                      ) : (
                        <button onClick={() => setActiveTab("company")} className="text-[10px] text-[#0A8A43] font-bold hover:underline">
                          {t("jobs.detail.learnMore")}
                        </button>
                      )}
                    </div>
                  </div>
                  {job.companyDescription && (
                    <p className="text-xs text-white/40 leading-relaxed italic line-clamp-3">
                      {job.companyDescription}
                    </p>
                  )}
                </div>
              </div>

              {/* Référence de l'offre */}
              <div className="bg-white rounded-3xl p-6 border border-gray-100 shadow-sm">
                <p className="text-[10px] font-black text-[#667085] uppercase tracking-widest mb-2">{t("jobs.detail.reference")}</p>
                <p className="text-base font-black text-[#1D2939] font-mono">{job.id}</p>
              </div>

              {/* Avertissement fraude */}
              <div className="bg-white rounded-3xl p-6 border border-red-50 shadow-sm">
                <div className="flex items-start gap-3">
                  <AlertCircle className="w-5 h-5 text-[#F21F26] flex-shrink-0 mt-0.5" />
                  <div>
                    <h4 className="text-xs font-black text-[#F21F26] uppercase tracking-wider mb-2">{t("jobs.detail.warningTitle")}</h4>
                    <p className="text-[11px] text-[#667085] leading-relaxed">
                      {t("jobs.detail.warningText")}
                    </p>
                  </div>
                </div>
              </div>

              {/* Pub */}
              <div className="aspect-[4/5] bg-gray-100 rounded-[2.5rem] flex flex-col items-center justify-center p-8 text-center border-2 border-dashed border-gray-200">
                <span className="text-[9px] font-black text-[#98A2B3] uppercase tracking-[0.2em] mb-3">Publicité</span>
                <p className="text-sm font-black text-[#667085] uppercase tracking-tight">Espace disponible pour votre annonce</p>
              </div>
            </aside>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
