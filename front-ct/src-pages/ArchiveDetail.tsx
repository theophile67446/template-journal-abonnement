"use client";

// Dynamic version — données depuis Strapi CT

import Link from "next/link";
import { ImageIcon, ArrowLeft } from "lucide-react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { useArchiveCollections, useArchiveItems } from "@/lib/hooks";
import { useI18n } from "@/i18n/client";

const STRAPI_URL = process.env.NEXT_PUBLIC_STRAPI_URL ?? "";

function imgUrl(img?: { url?: string } | null): string | null {
  if (!img?.url) return null;
  return img.url.startsWith("http") ? img.url : `${STRAPI_URL}${img.url}`;
}

export default function ArchiveDetail({ slug }: { slug: string }) {
  const { t } = useI18n();
  const { data: allCollections, loading } = useArchiveCollections();
  const collection = (allCollections ?? []).find(
    (c: any) => c.slug === slug || c.documentId === slug
  );
  const { data: items, loading: itemsLoading } = useArchiveItems(collection?.documentId);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#FDFDFD]">
        <Header />
        <div className="max-w-[1280px] mx-auto px-4 py-20 animate-pulse space-y-6">
          <div className="h-8 bg-gray-200 rounded w-1/3" />
          <div className="aspect-video bg-gray-200 rounded-3xl" />
          <div className="grid grid-cols-4 gap-4">
            {Array.from({ length: 8 }).map((_, i) => <div key={i} className="aspect-[3/4] bg-gray-200 rounded-xl" />)}
          </div>
        </div>
        <Footer />
      </div>
    );
  }

  if (!collection) {
    return (
      <div className="min-h-screen bg-[#FDFDFD]">
        <Header />
        <div className="max-w-[1280px] mx-auto px-4 py-32 text-center">
          <p className="text-5xl mb-6">🗃️</p>
          <h1 className="text-2xl font-black text-[#1D2939] mb-4">{t("archiveDetail.notFound.title")}</h1>
          <p className="text-gray-500 mb-8">{t("archiveDetail.notFound.desc")}</p>
          <Link href="/archives" className="inline-flex items-center gap-2 px-6 py-3 bg-[#0A8A43] text-white font-bold rounded-xl hover:bg-[#066833] transition-colors">
            <ArrowLeft className="w-4 h-4" /> {t("archiveDetail.notFound.back")}
          </Link>
        </div>
        <Footer />
      </div>
    );
  }

  const cover = imgUrl(collection.coverImage);

  return (
    <div className="min-h-screen bg-[#FDFDFD] flex flex-col">
      <Header />

      {/* En-tête */}
      <section className="relative py-16 overflow-hidden border-b border-gray-100">
        {cover && (
          <div className="absolute inset-0">
            <img src={cover} alt="" className="w-full h-full object-cover opacity-15" />
            <div className="absolute inset-0 bg-gradient-to-b from-white/90 to-white" />
          </div>
        )}
        <div className="max-w-[1280px] mx-auto px-4 lg:px-8 relative z-10">
          <Link href="/archives" className="inline-flex items-center gap-2 text-[13px] text-gray-400 hover:text-[#0A8A43] mb-8 transition-colors">
            <ArrowLeft className="w-4 h-4" /> {t("archiveDetail.header.breadcrumb")}
          </Link>
          <div className="grid lg:grid-cols-[1fr_360px] gap-12 items-center">
            <div>
              {collection.period && (
                <p className="text-[#0A8A43] text-[11px] font-black uppercase tracking-widest mb-3">{collection.period}</p>
              )}
              <h1 className="text-4xl lg:text-5xl font-black text-[#1D2939] leading-tight mb-4">{collection.title}</h1>
              <p className="text-gray-500 text-lg leading-relaxed max-w-2xl">{collection.description}</p>
              {collection.documentCount && (
                <p className="mt-4 text-sm text-gray-400 font-medium">{collection.documentCount}</p>
              )}
            </div>
            {cover && (
              <div className="aspect-video rounded-2xl overflow-hidden shadow-xl border border-gray-100">
                <img src={cover} alt={collection.title} className="w-full h-full object-cover" />
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Grille des items */}
      <main className="flex-1 max-w-[1280px] mx-auto px-4 lg:px-8 py-12 w-full">
        <h2 className="text-xl font-black text-[#1D2939] mb-8">
          {t("archiveDetail.content.title")}
          {!itemsLoading && (
            <span className="text-gray-400 font-normal text-base ml-2">({(items ?? []).length})</span>
          )}
        </h2>

        {itemsLoading ? (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="animate-pulse">
                <div className="aspect-[3/4] bg-gray-200 rounded-2xl mb-3" />
                <div className="h-3 bg-gray-200 rounded w-3/4 mb-1" />
                <div className="h-2 bg-gray-200 rounded w-1/2" />
              </div>
            ))}
          </div>
        ) : (items ?? []).length === 0 ? (
          <div className="text-center py-20 text-gray-400">
            <ImageIcon className="w-12 h-12 mx-auto mb-4 opacity-30" />
            <p className="text-sm">{t("archiveDetail.content.empty")}</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
            {(items ?? []).map((item: any) => {
              const url = imgUrl(item.image);
              return (
                <div key={item.documentId} className="group">
                  <div className="aspect-[3/4] rounded-2xl overflow-hidden bg-gray-100 mb-3 border border-gray-100 shadow-sm group-hover:shadow-md transition-shadow">
                    {url ? (
                      <img src={url} alt={item.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center">
                        <ImageIcon size={32} className="text-gray-300" />
                      </div>
                    )}
                  </div>
                  <span className="inline-block px-2 py-0.5 bg-gray-100 text-gray-500 text-[10px] font-bold uppercase rounded mb-1">
                    {t(`archiveDetail.types.${item.type}`) ?? item.type}
                  </span>
                  <h3 className="text-[13px] font-bold text-[#1D2939] leading-tight line-clamp-2">{item.title}</h3>
                  <p className="text-[11px] text-gray-400 mt-0.5">{item.date}</p>
                  {item.description && (
                    <p className="text-[12px] text-gray-500 mt-1 line-clamp-2">{item.description}</p>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}

