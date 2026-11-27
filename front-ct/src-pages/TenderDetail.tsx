"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useMemo } from "react";
import {
  ArrowLeft, Building2, Calendar, MapPin, Download,
  Mail, FileText, Clock, CheckCircle2, Share2, Printer,
  AlertCircle, ExternalLink,
} from "lucide-react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { useTender, useTenders } from "@/lib/hooks";
import { useI18n } from "@/i18n/client";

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

export default function TenderDetail() {
  const { t } = useI18n();
  const params = useParams() as { id: string };
  const reference = decodeURIComponent(params?.id || "");
  const { data: tender, loading } = useTender(reference);
  const { data: allTenders } = useTenders();

  const similarTenders = useMemo(() => {
    if (!allTenders || !tender) return [];
    const bySector = allTenders.filter(
      (td) => td.reference !== tender.reference && td.sector === tender.sector
    );
    return bySector.length >= 2
      ? bySector.slice(0, 2)
      : allTenders.filter((td) => td.reference !== tender.reference).slice(0, 2);
  }, [allTenders, tender]);

  const pdfUrl = tender?.documentUrl || tender?.documentsUrl;

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F8F8F5] flex flex-col">
        <Header />
        <main className="flex-1 flex items-center justify-center text-[#667085]">
          {t("tenders.loading")}
        </main>
        <Footer />
      </div>
    );
  }

  if (!tender) {
    return (
      <div className="min-h-screen bg-[#F8F8F5] flex flex-col">
        <Header />
        <main className="flex-1 flex flex-col items-center justify-center gap-3 text-[#667085] py-24">
          <AlertCircle className="w-10 h-10 text-gray-300" />
          <p className="text-xl font-bold text-[#1D2939]">{t("tenders.notFound")}</p>
          <p className="text-sm">{t("tenders.notFoundText")}</p>
          <Link href="/appels-offres" className="text-sm font-bold text-[#0A8A43] hover:underline">
            ← {t("tenders.backToList")}
          </Link>
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F8F8F5]">
      <Header />

      <main className="pb-24">
        <div className="bg-white border-b border-gray-100">
          <div className="max-w-[1280px] mx-auto px-4 lg:px-8 py-4">
            <div className="flex items-center justify-between">
              <Link
                href="/appels-offres"
                className="flex items-center gap-2 text-sm font-bold text-[#667085] hover:text-[#0A8A43] transition-colors"
              >
                <ArrowLeft className="w-4 h-4" />
                {t("tenders.backToList")}
              </Link>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  className="p-2 text-[#667085] hover:text-[#0A8A43] rounded-lg hover:bg-gray-50"
                  onClick={() => navigator.clipboard?.writeText(window.location.href)}
                  aria-label="Partager"
                >
                  <Share2 className="w-5 h-5" />
                </button>
                <button
                  type="button"
                  className="p-2 text-[#667085] hover:text-[#0A8A43] rounded-lg hover:bg-gray-50"
                  onClick={() => window.print()}
                  aria-label="Imprimer"
                >
                  <Printer className="w-5 h-5" />
                </button>
              </div>
            </div>
          </div>
        </div>

        <div className="bg-white border-b border-gray-100 shadow-sm">
          <div className="max-w-[1280px] mx-auto px-4 lg:px-8 py-10">
            <div className="flex flex-wrap items-center gap-2 mb-4">
              <span className="px-3 py-1 bg-gray-100 text-[#475467] text-[10px] font-black rounded-full uppercase tracking-widest">
                {tender.reference}
              </span>
              <span
                className={`px-3 py-1 text-[10px] font-black rounded-full uppercase tracking-widest flex items-center gap-1 ${
                  tender.status === "Ouvert"
                    ? "bg-green-100 text-[#0A8A43]"
                    : "bg-gray-100 text-gray-600"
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
                <span className="px-3 py-1 bg-[#E8C21A]/10 text-[#B8960A] text-[10px] font-black rounded-full uppercase">
                  {tender.sector}
                </span>
              )}
            </div>

            <h1
              className="text-3xl lg:text-4xl font-black text-[#1D2939] mb-6 leading-tight"
              style={{ fontFamily: "'Merriweather', serif" }}
            >
              {tender.title}
            </h1>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="p-4 bg-gray-50 rounded-xl">
                <p className="text-[10px] font-bold text-gray-400 uppercase mb-1">{t("tenders.detail.authority")}</p>
                <p className="text-sm font-bold text-[#1D2939] flex items-center gap-2">
                  <Building2 className="w-4 h-4 text-[#0A8A43]" />
                  {tender.organization || "—"}
                </p>
              </div>
              <div className="p-4 bg-gray-50 rounded-xl">
                <p className="text-[10px] font-bold text-gray-400 uppercase mb-1">{t("tenders.detail.amount")}</p>
                <p className="text-sm font-bold text-[#1D2939]">
                  {tender.estimatedAmount || t("tenders.detail.amountUndisclosed")}
                </p>
              </div>
              <div className="p-4 bg-red-50 rounded-xl">
                <p className="text-[10px] font-bold text-gray-400 uppercase mb-1">{t("tenders.deadline")}</p>
                <p className="text-sm font-black text-[#F21F26] flex items-center gap-2">
                  <Calendar className="w-4 h-4" />
                  {formatDate(tender.deadline)}
                </p>
              </div>
              <div className="p-4 bg-gray-50 rounded-xl">
                <p className="text-[10px] font-bold text-gray-400 uppercase mb-1">{t("tenders.detail.publication")}</p>
                <p className="text-sm font-bold text-[#1D2939]">{formatDate(tender.publishDate)}</p>
              </div>
            </div>

            {tender.location && (
              <p className="mt-4 text-sm text-[#667085] flex items-center gap-2">
                <MapPin className="w-4 h-4 text-[#0A8A43]" />
                {tender.location}
              </p>
            )}
          </div>
        </div>

        <div className="max-w-[1280px] mx-auto px-4 lg:px-8 py-10">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2 space-y-6">
              <div className="bg-white rounded-2xl p-8 shadow-sm border border-gray-100">
                <h2 className="text-lg font-black text-[#1D2939] mb-4">{t("tenders.detail.description")}</h2>
                <p className="text-[#475467] leading-relaxed whitespace-pre-line">{tender.description}</p>
              </div>

              {similarTenders.length > 0 && (
                <div className="bg-white rounded-2xl p-8 shadow-sm border border-gray-100">
                  <h2 className="text-lg font-black text-[#1D2939] mb-4">{t("tenders.detail.similar")}</h2>
                  <div className="space-y-3">
                    {similarTenders.map((td) => (
                      <Link
                        key={td.reference}
                        href={`/appels-offres/${encodeURIComponent(td.reference)}`}
                        className="block p-4 rounded-xl border border-gray-100 hover:border-[#0A8A43] transition-colors"
                      >
                        <p className="text-[10px] font-bold text-[#667085]">{td.reference}</p>
                        <p className="font-bold text-[#1D2939]">{td.title}</p>
                        <p className="text-xs text-[#667085] mt-1">{t("tenders.deadline")}: {formatDate(td.deadline)}</p>
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <aside className="space-y-6">
              <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 sticky top-24">
                <h3 className="text-sm font-black text-[#1D2939] uppercase tracking-wider mb-4">
                  {t("tenders.detail.dossierTitle")}
                </h3>

                {pdfUrl ? (
                  <a
                    href={pdfUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full py-3 mb-3 bg-[#0A8A43] hover:bg-[#066833] text-white font-bold rounded-xl flex items-center justify-center gap-2 transition-colors"
                  >
                    <Download className="w-4 h-4" />
                    {t("tenders.detail.downloadPdf")}
                  </a>
                ) : (
                  <p className="text-sm text-[#667085] mb-3 flex items-center gap-2">
                    <FileText className="w-4 h-4" />
                    {t("tenders.detail.noPdf")}
                  </p>
                )}

                {tender.documentsUrl && !tender.documentUrl && (
                  <a
                    href={tender.documentsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full py-3 mb-3 bg-gray-100 hover:bg-gray-200 text-[#1D2939] font-bold rounded-xl flex items-center justify-center gap-2 transition-colors text-sm"
                  >
                    <ExternalLink className="w-4 h-4" />
                    {t("tenders.detail.externalLink")}
                  </a>
                )}

                {tender.contactEmail && (
                  <a
                    href={`mailto:${tender.contactEmail}?subject=${encodeURIComponent(`Demande — ${tender.title} (${tender.reference})`)}`}
                    className="w-full py-3 bg-white border border-gray-200 hover:border-[#0A8A43] text-[#1D2939] font-bold rounded-xl flex items-center justify-center gap-2 transition-colors text-sm"
                  >
                    <Mail className="w-4 h-4" />
                    {t("tenders.detail.contactAuthority")}
                  </a>
                )}

                <p className="text-[10px] text-[#667085] mt-4 leading-relaxed">
                  {t("tenders.detail.disclaimer")}
                </p>
              </div>
            </aside>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
