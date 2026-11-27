"use client";

import { Suspense } from "react";
import Link from "next/link";
import { Home, Search } from "lucide-react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { useI18n } from "@/i18n/client";

export default function NotFound() {
  const { t } = useI18n();
  return (
    <div className="min-h-screen bg-[#F8F8F5] flex flex-col">
      <Suspense fallback={<div className="h-16 border-b border-[#E4E7EC] bg-white" />}>
        <Header />
      </Suspense>
      <main className="flex-1 flex items-center justify-center py-20">
        <div className="text-center max-w-lg mx-auto px-4">
          <p className="text-[120px] font-black text-[#E4E7EC] leading-none mb-2">404</p>
          <h1 className="text-2xl font-bold text-[#1D2939] mb-3">{t("common.notFound")}</h1>
          <p className="text-[#667085] mb-8 leading-relaxed">
            {t("common.notFoundText")}
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
            <Link href="/" className="inline-flex items-center gap-2 px-6 py-2.5 bg-[#0A8A43] hover:bg-[#066833] text-white font-bold text-sm rounded transition-colors">
              <Home className="w-4 h-4" /> {t("common.backHome")}
            </Link>
            <Link href="/" className="inline-flex items-center gap-2 px-6 py-2.5 border border-gray-300 text-[#475467] font-medium text-sm rounded hover:bg-white transition-colors">
              <Search className="w-4 h-4" /> {t("nav.search")}
            </Link>
          </div>
        </div>
      </main>
      <Suspense fallback={null}>
        <Footer />
      </Suspense>
    </div>
  );
}
