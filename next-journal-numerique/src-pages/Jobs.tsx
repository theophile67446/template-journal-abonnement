"use client";

import Link from "next/link";
import { useState, useMemo, useEffect } from "react";
import {
  Search, Filter, MapPin, Building2, ChevronRight,
  Bookmark, GraduationCap, DollarSign, Timer, Users,
  CheckCircle2, X, Wifi
} from "lucide-react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { EmptyJobs } from "@/components/EmptyState";
import type { Job } from "@/lib/jobData";
import { useJobs } from "@/lib/hooks";
import { useI18n } from "@/i18n/client";

const CONTRACT_TYPES: Job["type"][] = ["CDI", "CDD", "Stage", "Consultant", "Freelance"];

const REGIONS = [
  { value: "all", label: "Toutes les régions" },
  { value: "yaoundé", label: "Centre (Yaoundé)" },
  { value: "douala", label: "Littoral (Douala)" },
  { value: "bafoussam", label: "Ouest (Bafoussam)" },
  { value: "garoua", label: "Nord (Garoua)" },
  { value: "bertoua", label: "Est (Bertoua)" },
  { value: "limbe", label: "Sud-Ouest (Limbe)" },
  { value: "ngaoundéré", label: "Adamaoua (Ngaoundéré)" },
];

const EXP_LEVELS = [
  { value: "all", label: "Tous niveaux" },
  { value: "junior", label: "Junior (0-2 ans)" },
  { value: "confirme", label: "Confirmé (3-5 ans)" },
  { value: "senior", label: "Senior (6-10 ans)" },
  { value: "expert", label: "Expert (10+ ans)" },
];

const TRENDING_TAGS = ["Digital", "Audit", "Ingénierie", "Marketing", "Santé", "Finance", "BTP", "Droit"];

const PAGE_SIZE = 10;

function matchExpLevel(experience: string, level: string): boolean {
  if (level === "all") return true;
  const match = experience.match(/(\d+)/);
  const years = match ? parseInt(match[1]) : 0;
  if (level === "junior") return years <= 2;
  if (level === "confirme") return years >= 3 && years <= 5;
  if (level === "senior") return years >= 6 && years <= 10;
  if (level === "expert") return years >= 10;
  return true;
}

export default function Jobs() {
  const { t } = useI18n();
  const [activeTab, setActiveTab] = useState<"all" | "fulltime" | "intern">("all");
  const [search, setSearch] = useState("");
  const [contractTypes, setContractTypes] = useState<Job["type"][]>([]);
  const [region, setRegion] = useState("all");
  const [expLevel, setExpLevel] = useState("all");
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const { data: jobs, loading } = useJobs();
  const jobList: Job[] = jobs || [];

  const filtered = useMemo(() => {
    return jobList.filter(j => {
      const q = search.toLowerCase();
      const matchesSearch = !search ||
        j.title.toLowerCase().includes(q) ||
        j.company.toLowerCase().includes(q) ||
        j.sector.toLowerCase().includes(q);

      const matchesTab =
        activeTab === "all" ||
        (activeTab === "fulltime" && (j.type === "CDI" || j.type === "CDD")) ||
        (activeTab === "intern" && j.type === "Stage");

      const matchesContract = contractTypes.length === 0 || contractTypes.includes(j.type);

      const matchesRegion =
        region === "all" || j.location.toLowerCase().includes(region.toLowerCase());

      const matchesExp = matchExpLevel(j.experience, expLevel);

      return matchesSearch && matchesTab && matchesContract && matchesRegion && matchesExp;
    });
  }, [jobList, search, activeTab, contractTypes, region, expLevel]);

  useEffect(() => {
    setVisibleCount(PAGE_SIZE);
  }, [search, activeTab, contractTypes, region, expLevel]);

  function toggleContractType(type: Job["type"]) {
    setContractTypes(prev =>
      prev.includes(type) ? prev.filter(t => t !== type) : [...prev, type]
    );
  }

  function resetFilters() {
    setContractTypes([]);
    setRegion("all");
    setExpLevel("all");
    setSearch("");
    setActiveTab("all");
  }

  const visibleJobs = filtered.slice(0, visibleCount);
  const remaining = filtered.length - visibleCount;
  const hasActiveFilters = contractTypes.length > 0 || region !== "all" || expLevel !== "all" || search !== "";

  return (
    <div className="min-h-screen bg-[#F8F8F5]">
      <Header />

      <main>
        {/* ─── HERO ─── */}
        <section className="bg-gradient-to-br from-[#1D2939] to-[#0A8A43] text-white py-12 lg:py-20 relative overflow-hidden">
          <div className="absolute inset-0 opacity-20 pointer-events-none">
            <div className="absolute top-0 right-1/4 w-[500px] h-[500px] bg-white rounded-full -translate-y-1/2 blur-3xl" />
          </div>

          <div className="max-w-[1280px] mx-auto px-4 lg:px-8 relative z-10">
            <nav className="flex items-center gap-2 text-xs text-green-100 mb-6">
              <Link href="/" className="hover:text-white transition-colors">{t("nav.home")}</Link>
              <ChevronRight className="w-3 h-3" />
              <span className="font-bold text-white uppercase tracking-wider">{t("jobs.title")}</span>
            </nav>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
              <div className="lg:col-span-7">
                <h1 className="text-4xl lg:text-6xl font-black mb-6 leading-tight" style={{ fontFamily: "'Merriweather', serif" }}>
                  {t("jobs.hero.title")}
                </h1>
                <p className="text-xl text-green-50 mb-8 leading-relaxed opacity-90">
                  {t("jobs.hero.subtitle")}
                </p>

                <div className="flex flex-col sm:flex-row gap-3">
                  <div className="relative flex-1 group">
                    <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-[#667085] group-focus-within:text-[#0A8A43] transition-colors" />
                    <input
                      type="text"
                      placeholder={t("jobs.searchPlaceholder")}
                      className="w-full pl-12 pr-10 py-4 bg-white text-[#1D2939] rounded-xl shadow-xl focus:outline-none focus:ring-2 focus:ring-[#E8C21A] text-sm"
                      value={search}
                      onChange={e => setSearch(e.target.value)}
                    />
                    {search && (
                      <button
                        onClick={() => setSearch("")}
                        className="absolute right-3 top-1/2 -translate-y-1/2 w-6 h-6 bg-gray-100 rounded-full flex items-center justify-center hover:bg-gray-200 transition-colors"
                      >
                        <X className="w-3 h-3 text-gray-600" />
                      </button>
                    )}
                  </div>
                  <button className="px-8 py-4 bg-[#F21F26] hover:bg-[#C9171D] text-white font-black rounded-xl shadow-xl transition-all hover:scale-105 active:scale-95">
                    {t("jobs.search")}
                  </button>
                </div>

                <div className="mt-5 flex flex-wrap gap-2 items-center">
                  <span className="text-xs text-green-200">{t("jobs.trends")}</span>
                  {TRENDING_TAGS.map(tag => (
                    <button
                      key={tag}
                      onClick={() => setSearch(search === tag ? "" : tag)}
                      className={`text-xs px-2.5 py-1 rounded-full transition-colors border ${
                        search === tag
                          ? "bg-white text-[#0A8A43] border-white font-bold"
                          : "bg-white/10 hover:bg-white/20 text-green-100 border-white/10"
                      }`}
                    >
                      {tag}
                    </button>
                  ))}
                </div>
              </div>

              <div className="hidden lg:block lg:col-span-5">
                <div className="bg-white/5 backdrop-blur-md rounded-3xl p-8 border border-white/10 shadow-2xl">
                  <div className="flex items-center gap-4 mb-6">
                    <div className="w-12 h-12 bg-[#E8C21A] rounded-full flex items-center justify-center text-[#1D2939]">
                      <Users className="w-6 h-6" />
                    </div>
                    <div>
                      <h4 className="font-bold text-white">{t("jobs.recruiters.title")}</h4>
                      <p className="text-xs text-green-100">{t("jobs.recruiters.subtitle")}</p>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4 mb-6 text-center">
                    <div className="bg-white/10 rounded-2xl p-4">
                      <p className="text-2xl font-black text-white">{loading ? "…" : jobList.length}</p>
                      <p className="text-[10px] text-green-200 uppercase tracking-widest mt-1">{t("jobs.stats.active")}</p>
                    </div>
                    <div className="bg-white/10 rounded-2xl p-4">
                      <p className="text-2xl font-black text-white">{loading ? "…" : jobList.filter(j => j.featured).length}</p>
                      <p className="text-[10px] text-green-200 uppercase tracking-widest mt-1">{t("jobs.stats.featured")}</p>
                    </div>
                  </div>
                  <Link href="/recruteur">
                    <button className="w-full py-3 bg-white text-[#0A8A43] font-bold rounded-xl hover:bg-green-50 transition-all mb-3">
                      {t("jobs.recruiterSpace")}
                    </button>
                  </Link>
                  <p className="text-center text-[10px] text-green-200 uppercase tracking-widest">{t("jobs.trust")}</p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ─── CONTENT ─── */}
        <div className="max-w-[1280px] mx-auto px-4 lg:px-8 py-12 pb-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">

            {/* ─── SIDEBAR FILTERS ─── */}
            <aside className="lg:col-span-3">
              <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 sticky top-24">
                <div className="flex items-center justify-between mb-6">
                  <h3 className="text-sm font-black text-[#1D2939] uppercase tracking-wider flex items-center gap-2">
                    <Filter className="w-4 h-4 text-[#0A8A43]" />
                    {t("jobs.filters.title")}
                  </h3>
                  {hasActiveFilters && (
                    <button
                      onClick={resetFilters}
                      className="text-[10px] font-bold text-[#F21F26] hover:text-[#C9171D] flex items-center gap-1 transition-colors"
                    >
                      <X className="w-3 h-3" /> {t("jobs.filters.clearAll")}
                    </button>
                  )}
                </div>

                <div className="space-y-6">
                  {/* Type de contrat */}
                  <div>
                    <p className="text-[10px] font-bold text-[#667085] uppercase tracking-widest mb-3">{t("jobs.filters.contractType")}</p>
                    <div className="space-y-2">
                      {CONTRACT_TYPES.map(type => (
                        <label key={type} className="flex items-center gap-3 cursor-pointer group">
                          <input
                            type="checkbox"
                            checked={contractTypes.includes(type)}
                            onChange={() => toggleContractType(type)}
                            className="w-4 h-4 rounded border-gray-300 text-[#0A8A43] focus:ring-[#0A8A43]"
                          />
                          <span className="text-sm text-[#475467] group-hover:text-[#1D2939] transition-colors font-medium flex-1">
                            {type}
                          </span>
                          <span className="text-[10px] text-[#98A2B3] tabular-nums">
                            {jobList.filter(j => j.type === type).length}
                          </span>
                        </label>
                      ))}
                    </div>
                  </div>

                  {/* Région */}
                  <div className="pt-5 border-t border-gray-100">
                    <p className="text-[10px] font-bold text-[#667085] uppercase tracking-widest mb-3">{t("jobs.filters.region")}</p>
                    <select
                      value={region}
                      onChange={e => setRegion(e.target.value)}
                      className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#0A8A43] font-medium"
                    >
                      {REGIONS.map(r => (
                        <option key={r.value} value={r.value}>{r.label}</option>
                      ))}
                    </select>
                  </div>

                  {/* Niveau d'expérience */}
                  <div className="pt-5 border-t border-gray-100">
                    <p className="text-[10px] font-bold text-[#667085] uppercase tracking-widest mb-3">{t("jobs.filters.experience")}</p>
                    <div className="space-y-2">
                      {EXP_LEVELS.map(({ value, label }) => (
                        <label key={value} className="flex items-center gap-3 cursor-pointer group">
                          <input
                            type="radio"
                            name="exp"
                            checked={expLevel === value}
                            onChange={() => setExpLevel(value)}
                            className="w-4 h-4 text-[#0A8A43] focus:ring-[#0A8A43] border-gray-300"
                          />
                          <span className="text-sm text-[#475467] group-hover:text-[#1D2939] transition-colors">
                            {label}
                          </span>
                        </label>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </aside>

            {/* ─── LISTE D'OFFRES ─── */}
            <div className="lg:col-span-9 space-y-6">
              {/* Barre de résultats + onglets */}
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div>
                  <h2 className="text-2xl font-black text-[#1D2939]">
                    {t("jobs.results", { count: filtered.length })}
                  </h2>
                  <p className="text-sm text-[#667085]">
                    {loading ? t("common.loading") : t("jobs.total", { count: jobList.length })}
                  </p>
                </div>

                <div className="flex items-center gap-1 bg-white p-1 rounded-xl shadow-sm border border-gray-100 self-start">
                  {([
                    { id: "all", label: t("jobs.tabs.all") },
                    { id: "fulltime", label: "CDI / CDD" },
                    { id: "intern", label: t("jobs.tabs.intern") },
                  ] as const).map(({ id, label }) => (
                    <button
                      key={id}
                      onClick={() => setActiveTab(id)}
                      className={`px-4 py-2 rounded-lg text-xs font-bold transition-all whitespace-nowrap ${
                        activeTab === id ? "bg-[#1D2939] text-white shadow" : "text-[#667085] hover:text-[#1D2939]"
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Grille d'offres */}
              <div className="grid grid-cols-1 gap-4">
                {filtered.length === 0 ? (
                  <EmptyJobs />
                ) : (
                  visibleJobs.map(job => (
                    <article
                      key={job.id}
                      className="bg-white rounded-3xl p-6 lg:p-8 border border-gray-100 shadow-sm hover:shadow-xl hover:border-[#0A8A43]/20 transition-all group relative overflow-hidden"
                    >
                      {job.featured && <div className="absolute top-0 left-0 w-2 h-full bg-[#E8C21A] rounded-l-3xl" />}

                      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                        <div className="flex-1 min-w-0">
                          {/* Badges */}
                          <div className="flex flex-wrap items-center gap-2 mb-4">
                            <span className="px-3 py-1 bg-[#F0FFF4] text-[#0A8A43] text-[10px] font-black rounded-lg uppercase tracking-widest border border-green-100">
                              {job.type}
                            </span>
                            {job.isRemote && (
                              <span className="flex items-center gap-1 px-2.5 py-1 bg-blue-50 text-blue-600 text-[10px] font-black rounded-lg uppercase tracking-widest border border-blue-100">
                                <Wifi className="w-3 h-3" /> {t("jobs.remote")}
                              </span>
                            )}
                            {job.featured && (
                              <span className="flex items-center gap-1 text-[10px] font-black text-[#B8960A] uppercase tracking-widest">
                                <CheckCircle2 className="w-3.5 h-3.5" /> {t("jobs.stats.featured")}
                              </span>
                            )}
                            <span className="text-[10px] text-[#98A2B3] ml-auto flex items-center gap-1 uppercase tracking-wide font-medium">
                              <Timer className="w-3 h-3" /> {job.publishDate}
                            </span>
                          </div>

                          <h3 className="text-xl font-black text-[#1D2939] mb-3 group-hover:text-[#0A8A43] transition-colors leading-tight">
                            {job.title}
                          </h3>

                          <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
                            {/* Logo + entreprise */}
                            <div className="flex items-center gap-2">
                              {job.companyLogo ? (
                                <img
                                  src={job.companyLogo}
                                  alt={job.company}
                                  className="w-8 h-8 object-contain rounded-lg border border-gray-100 bg-white p-0.5"
                                />
                              ) : (
                                <div className="w-8 h-8 rounded-lg bg-gray-50 flex items-center justify-center group-hover:bg-green-50 transition-colors">
                                  <Building2 className="w-4 h-4 text-[#667085] group-hover:text-[#0A8A43] transition-colors" />
                                </div>
                              )}
                              <span className="text-sm font-bold text-[#475467]">{job.company}</span>
                            </div>
                            <div className="flex items-center gap-1.5 text-sm text-[#667085]">
                              <MapPin className="w-3.5 h-3.5" /> {job.location}
                            </div>
                            <div className="flex items-center gap-1.5 text-sm text-[#667085]">
                              <GraduationCap className="w-3.5 h-3.5" /> {job.experience}
                            </div>
                            {job.salary && (
                              <div className="flex items-center gap-1.5 text-sm text-[#667085]">
                                <DollarSign className="w-3.5 h-3.5" /> {job.salary}
                              </div>
                            )}
                          </div>
                        </div>

                        {/* Actions */}
                        <div className="flex flex-row lg:flex-col items-center gap-3 pt-5 lg:pt-0 border-t lg:border-t-0 border-gray-50 lg:flex-shrink-0">
                          <Link href={`/emplois/${job.id}`} className="flex-1 lg:w-36">
                            <button className="w-full py-3 bg-[#1D2939] hover:bg-[#066833] text-white text-sm font-bold rounded-xl transition-all shadow-md">
                              {t("jobs.viewOffer")}
                            </button>
                          </Link>
                          <button className="p-3 bg-gray-50 hover:bg-green-50 text-[#667085] hover:text-[#0A8A43] rounded-xl transition-colors">
                            <Bookmark className="w-5 h-5" />
                          </button>
                        </div>
                      </div>

                      <div className="mt-5 pt-4 border-t border-gray-50 flex items-center justify-between">
                        <span className="text-xs font-bold text-[#667085] uppercase tracking-widest">{job.sector}</span>
                        <p className="text-xs text-[#F21F26] font-black uppercase tracking-widest flex items-center gap-1">
                          <Timer className="w-3 h-3" /> {t("jobs.deadline", { date: job.deadline })}
                        </p>
                      </div>
                    </article>
                  ))
                )}
              </div>

              {/* Voir plus */}
              {remaining > 0 && (
                <button
                  onClick={() => setVisibleCount(c => c + PAGE_SIZE)}
                  className="w-full py-4 border-2 border-dashed border-gray-200 rounded-3xl text-sm font-bold text-[#667085] hover:border-[#0A8A43]/30 hover:text-[#0A8A43] transition-all flex items-center justify-center gap-2 group"
                >
                  {t("jobs.loadMore", { count: remaining })}
                  <ChevronRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                </button>
              )}
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
