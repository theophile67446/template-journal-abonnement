"use client";

import Link from "next/link";
import { useState, useMemo, useEffect } from "react";
import {
  FileText, Search, Filter, Calendar, MapPin,
  Building2, ArrowRight, Download, Clock,
  ChevronRight, CheckCircle2, AlertCircle, X,
} from "lucide-react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { useTenders } from "@/lib/hooks";
import { useI18n } from "@/i18n/client";
import type { Tender, TenderStatus } from "@/lib/tenderData";

const PAGE_SIZE = 10;

function formatDate(value: string) {
  if (!value) return "—";
  try {
    return new Date(value).toLocaleDateString("fr-FR", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });
  } catch {
    return value;
  }
}

function statusMatchesTab(status: TenderStatus, tab: "all" | "open" | "eval"): boolean {
  if (tab === "open") return status === "Ouvert";
  if (tab === "eval") return status === "En évaluation";
  return true;
}

export default function Tenders() {
  const { t } = useI18n();
  const [activeTab, setActiveTab] = useState<"all" | "open" | "eval">("all");
  const [search, setSearch] = useState("");
  const [sectors, setSectors] = useState<string[]>([]);
  const [region, setRegion] = useState("all");
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const { data: tenders, loading } = useTenders();
  const tenderList: Tender[] = tenders || [];

  const availableSectors = useMemo(() => {
    const set = new Set<string>();
    tenderList.forEach((t) => {
      if (t.sector) set.add(t.sector);
    });
    return Array.from(set).sort();
  }, [tenderList]);

  const filtered = useMemo(() => {
    return tenderList.filter((t) => {
      const q = search.toLowerCase();
      const matchesSearch =
        !search ||
        t.title.toLowerCase().includes(q) ||
        t.organization.toLowerCase().includes(q) ||
        t.reference.toLowerCase().includes(q) ||
        t.sector.toLowerCase().includes(q);

      const matchesTab = statusMatchesTab(t.status, activeTab);
      const matchesSector =
        sectors.length === 0 || sectors.some((s) => t.sector.includes(s) || s === t.sector);
      const matchesRegion =
        region === "all" ||
        t.location.toLowerCase().includes(region.toLowerCase());

      return matchesSearch && matchesTab && matchesSector && matchesRegion;
    });
  }, [tenderList, search, activeTab, sectors, region]);

  useEffect(() => {
    setVisibleCount(PAGE_SIZE);
  }, [search, activeTab, sectors, region]);

  function toggleSector(sector: string) {
    setSectors((prev) =>
      prev.includes(sector) ? prev.filter((s) => s !== sector) : [...prev, sector]
    );
  }

  function resetFilters() {
    setSectors([]);
    setRegion("all");
    setSearch("");
    setActiveTab("all");
  }

  const visibleTenders = filtered.slice(0, visibleCount);
  const remaining = filtered.length - visibleCount;
  const hasActiveFilters = sectors.length > 0 || region !== "all" || search !== "";

  const openCount = tenderList.filter((t) => t.status === "Ouvert").length;
  const evalCount = tenderList.filter((t) => t.status === "En évaluation").length;

  return (
    <div className="min-h-screen bg-[#F8F8F5]">
      <Header />

      <main>
        <section className="bg-[#066833] text-white py-12 lg:py-16 relative overflow-hidden">
          <div className="absolute inset-0 opacity-10 pointer-events-none">
            <div className="absolute top-0 right-0 w-96 h-96 bg-white rounded-full -translate-y-1/2 translate-x-1/2 blur-3xl" />
          </div>

          <div className="max-w-[1280px] mx-auto px-4 lg:px-8 relative z-10">
            <nav className="flex items-center gap-2 text-xs text-green-200 mb-6">
              <Link href="/" className="hover:text-white transition-colors">{t("nav.home")}</Link>
              <ChevronRight className="w-3 h-3" />
              <span className="font-bold text-white uppercase tracking-wider">{t("tenders.title")}</span>
            </nav>

            <div className="max-w-3xl">
              <h1 className="text-4xl lg:text-5xl font-black mb-4 leading-tight" style={{ fontFamily: "'Merriweather', serif" }}>
                {t("tenders.hero.title")}
              </h1>
              <p className="text-xl text-green-50 mb-8 leading-relaxed opacity-90">
                {t("tenders.hero.subtitle")}
              </p>

              <div className="relative max-w-xl group">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-green-700 group-focus-within:text-[#F21F26] transition-colors" />
                <input
                  type="text"
                  placeholder={t("tenders.searchPlaceholder")}
                  className="w-full pl-12 pr-10 py-4 bg-white text-[#1D2939] rounded-xl shadow-xl focus:outline-none focus:ring-2 focus:ring-[#E8C21A] text-sm"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
                {search && (
                  <button
                    type="button"
                    onClick={() => setSearch("")}
                    className="absolute right-3 top-1/2 -translate-y-1/2 w-6 h-6 bg-gray-100 rounded-full flex items-center justify-center"
                  >
                    <X className="w-3 h-3 text-gray-600" />
                  </button>
                )}
              </div>
            </div>
          </div>
        </section>

        <div className="max-w-[1280px] mx-auto px-4 lg:px-8 -mt-8 pb-20 relative z-20">
          <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
            <aside className="lg:col-span-1 space-y-6">
              <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
                <h3 className="text-sm font-black text-[#1D2939] uppercase tracking-wider mb-5 flex items-center gap-2">
                  <Filter className="w-4 h-4 text-[#0A8A43]" />
                  {t("tenders.filters.title")}
                </h3>

                <div className="space-y-4">
                  <div>
                    <label className="text-[10px] font-bold text-[#667085] uppercase tracking-widest mb-2 block">
                      {t("tenders.filters.sector")}
                    </label>
                    <div className="space-y-2 max-h-48 overflow-y-auto">
                      {availableSectors.length === 0 && (
                        <p className="text-xs text-gray-400">{t("tenders.noSectors")}</p>
                      )}
                      {availableSectors.map((cat) => (
                        <label key={cat} className="flex items-center gap-2 cursor-pointer group">
                          <input
                            type="checkbox"
                            checked={sectors.includes(cat)}
                            onChange={() => toggleSector(cat)}
                            className="w-4 h-4 rounded border-gray-300 text-[#0A8A43] focus:ring-[#0A8A43]"
                          />
                          <span className="text-sm text-[#475467] group-hover:text-[#1D2939] transition-colors">
                            {cat}
                          </span>
                        </label>
                      ))}
                    </div>
                  </div>

                  <div className="pt-4 border-t border-gray-100">
                    <label className="text-[10px] font-bold text-[#667085] uppercase tracking-widest mb-2 block">
                      {t("jobs.filters.region")}
                    </label>
                    <select
                      value={region}
                      onChange={(e) => setRegion(e.target.value)}
                      className="w-full bg-gray-50 border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#0A8A43]"
                    >
                      <option value="all">{t("jobs.filters.allRegions")}</option>
                      <option value="centre">Centre</option>
                      <option value="littoral">Littoral</option>
                      <option value="ouest">Ouest</option>
                      <option value="nord">Nord</option>
                      <option value="est">Est</option>
                      <option value="sud">Sud</option>
                      <option value="national">National</option>
                    </select>
                  </div>

                  {hasActiveFilters && (
                    <button
                      type="button"
                      onClick={resetFilters}
                      className="w-full text-xs font-bold text-[#0A8A43] hover:underline"
                    >
                      {t("tenders.filters.reset")}
                    </button>
                  )}
                </div>
              </div>

              <div className="bg-gradient-to-br from-[#1D2939] to-[#2d3a4a] rounded-2xl p-6 text-white overflow-hidden relative">
                <FileText className="absolute top-2 right-2 w-24 h-24 text-white/5 -rotate-12" />
                <h3 className="font-bold mb-2 relative">{t("tenders.legalNotices.title")}</h3>
                <p className="text-xs text-gray-300 mb-4 relative">
                  {t("tenders.legalNotices.subtitle")}
                </p>
                <Link
                  href="/annonces-legales"
                  className="w-full py-2.5 bg-[#F21F26] hover:bg-[#C9171D] text-white text-xs font-bold rounded-lg transition-colors flex items-center justify-center gap-2"
                >
                  {t("tenders.legalNotices.cta")} <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </aside>

            <div className="lg:col-span-3 space-y-6">
              <div className="flex items-center gap-1 bg-white p-1 rounded-xl shadow-sm border border-gray-100 w-fit flex-wrap">
                {[
                  { id: "all" as const, label: t("tenders.tabs.all"), count: tenderList.length },
                  { id: "open" as const, label: t("tenders.tabs.open"), count: openCount },
                  { id: "eval" as const, label: t("tenders.tabs.eval"), count: evalCount },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`px-6 py-2 rounded-lg text-sm font-bold transition-all flex items-center gap-2 ${
                      activeTab === tab.id
                        ? "bg-[#0A8A43] text-white shadow-md"
                        : "text-[#667085] hover:bg-gray-50"
                    }`}
                  >
                    {tab.label}
                    <span
                      className={`text-[10px] px-1.5 rounded-full ${
                        activeTab === tab.id ? "bg-white/20 text-white" : "bg-gray-100 text-[#667085]"
                      }`}
                    >
                      {tab.count}
                    </span>
                  </button>
                ))}
              </div>

              {loading && (
                <div className="text-center py-16 text-[#667085]">{t("tenders.loading")}</div>
              )}

              {!loading && (
                <div className="space-y-4">
                  {visibleTenders.map((tender) => (
                    <div
                      key={tender.reference}
                      className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 hover:border-[#E8C21A] transition-all group"
                    >
                      <div className="flex flex-col md:flex-row md:items-start justify-between gap-4 mb-4">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-2 flex-wrap">
                            <span className="px-2 py-0.5 bg-gray-100 text-[#475467] text-[10px] font-bold rounded uppercase tracking-wider">
                              {tender.reference}
                            </span>
                            <span
                              className={`px-2 py-0.5 text-[10px] font-bold rounded uppercase tracking-wider flex items-center gap-1 ${
                                tender.status === "Ouvert"
                                  ? "bg-green-100 text-[#0A8A43]"
                                  : tender.status === "Clos"
                                    ? "bg-gray-100 text-gray-600"
                                    : "bg-blue-100 text-blue-700"
                              }`}
                            >
                              {tender.status === "Ouvert" ? (
                                <CheckCircle2 className="w-3 h-3" />
                              ) : (
                                <Clock className="w-3 h-3" />
                              )}
                              {tender.status}
                            </span>
                            {tender.sector && (
                              <span className="px-2 py-0.5 bg-[#E8C21A]/10 text-[#B8960A] text-[10px] font-bold rounded uppercase">
                                {tender.sector}
                              </span>
                            )}
                          </div>
                          <h2 className="text-xl font-bold text-[#1D2939] leading-tight group-hover:text-[#0A8A43] transition-colors mb-3">
                            {tender.title}
                          </h2>
                          <div className="flex flex-wrap items-center gap-y-2 gap-x-6 text-xs text-[#667085]">
                            <div className="flex items-center gap-1.5">
                              <Building2 className="w-4 h-4 text-[#0A8A43]" />
                              <span className="font-medium text-[#475467]">{tender.organization}</span>
                            </div>
                            {tender.location && (
                              <div className="flex items-center gap-1.5">
                                <MapPin className="w-4 h-4 text-[#0A8A43]" />
                                <span>{tender.location}</span>
                              </div>
                            )}
                            <div className="flex items-center gap-1.5">
                              <Calendar className="w-4 h-4 text-[#0A8A43]" />
                              <span>{t("tenders.publishedOn", { date: formatDate(tender.publishDate) })}</span>
                            </div>
                          </div>
                        </div>

                        <div className="flex flex-col items-center md:items-end gap-2">
                          <div
                            className={`p-4 rounded-xl text-center min-w-[120px] ${
                              tender.status === "Ouvert" ? "bg-red-50" : "bg-gray-50"
                            }`}
                          >
                            <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1">
                              {t("tenders.deadline")}
                            </p>
                            <p
                              className={`text-sm font-black ${
                                tender.status === "Ouvert" ? "text-[#F21F26]" : "text-gray-500"
                              }`}
                            >
                              {formatDate(tender.deadline)}
                            </p>
                          </div>
                          {tender.estimatedAmount && (
                            <p className="text-[10px] font-bold text-[#475467] text-center md:text-right">
                              {tender.estimatedAmount}
                            </p>
                          )}
                        </div>
                      </div>

                      <p className="text-sm text-[#475467] leading-relaxed line-clamp-2 mb-5">
                        {tender.description}
                      </p>

                      <div className="flex items-center justify-between pt-5 border-t border-gray-50">
                        <div className="flex items-center gap-2">
                          {(tender.documentUrl || tender.documentsUrl) && (
                            <span className="text-xs text-[#667085] flex items-center gap-1">
                              <Download className="w-3.5 h-3.5" /> {t("tenders.pdfAvailable")}
                            </span>
                          )}
                        </div>
                        <Link
                          href={`/appels-offres/${encodeURIComponent(tender.reference)}`}
                          className="flex items-center gap-2 text-sm font-black text-[#0A8A43] hover:text-[#066833] transition-colors"
                        >
                          {t("tenders.viewDetails")} <ArrowRight className="w-4 h-4" />
                        </Link>
                      </div>
                    </div>
                  ))}

                  {filtered.length === 0 && !loading && (
                    <div className="text-center py-20 bg-white rounded-3xl border border-dashed border-gray-200">
                      <AlertCircle className="w-12 h-12 text-gray-300 mx-auto mb-4" />
                      <p className="text-gray-500 font-medium">{t("tenders.noResults")}</p>
                      <button
                        type="button"
                        onClick={resetFilters}
                        className="mt-4 text-[#0A8A43] font-bold hover:underline"
                      >
                        {t("tenders.filters.reset")}
                      </button>
                    </div>
                  )}
                </div>
              )}

              {remaining > 0 && (
                <div className="pt-6 flex justify-center">
                  <button
                    type="button"
                    onClick={() => setVisibleCount((c) => c + PAGE_SIZE)}
                    className="px-8 py-3 bg-white text-[#0A8A43] font-bold rounded-xl border border-gray-100 hover:bg-gray-50 transition-colors shadow-sm"
                  >
                    {t("tenders.loadMore", { count: remaining })}
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
