"use client";

import Link from "next/link";
import { Crown, Sparkles, TrendingUp } from "lucide-react";
import { ArticleData } from "@/lib/mockArticles";

interface SmartRecommendationsProps {
  articles: ArticleData[];
  title?: string;
  variant?: "inline" | "sidebar";
}

export default function SmartRecommendations({ 
  articles, 
  title = "À lire ensuite", 
  variant = "inline" 
}: SmartRecommendationsProps) {
  if (articles.length === 0) return null;

  if (variant === "sidebar") {
    return (
      <div className="bg-white rounded-lg border border-gray-200 p-5 mt-8">
        <h3 className="text-sm font-black text-[#1D2939] uppercase tracking-wider mb-4 pb-3 border-b border-gray-200 flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-[#E8C21A]" /> {title}
        </h3>
        <div className="space-y-4">
          {articles.map((article, i) => (
            <Link key={i} href={`/article/${article.slug}`} className="flex items-start gap-3 group">
              <span className="text-xl font-black text-[#E4E7EC] group-hover:text-[#0A8A43] transition-colors leading-none w-6 flex-shrink-0">
                {i + 1}
              </span>
              <div>
                <p className="text-sm font-medium text-[#1D2939] leading-snug group-hover:text-[#0A8A43] transition-colors line-clamp-2">
                  {article.title}
                </p>
                <div className="flex items-center gap-2 mt-1">
                  <span className="text-[10px] font-bold uppercase tracking-wider" style={{ color: article.rubricColor }}>{article.rubric}</span>
                  {article.isPremium && (
                    <span className="flex items-center gap-0.5 text-[9px] font-bold text-[#B8960A]">
                      <Crown className="w-2.5 h-2.5" /> PREMIUM
                    </span>
                  )}
                </div>
              </div>
            </Link>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="mt-10 pt-8 border-t border-gray-100">
      <div className="flex items-center justify-between mb-8">
        <h2 className="text-2xl font-bold text-[#1D2939] flex items-center gap-2.5 font-serif">
          <div className="w-1.5 h-8 bg-[#0A8A43] rounded-full" />
          {title}
        </h2>
        <div className="flex-1 h-px bg-gray-100 mx-6 hidden sm:block" />
        <TrendingUp className="w-5 h-5 text-[#667085]" />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {articles.map((article, i) => (
          <Link 
            key={i} 
            href={`/article/${article.slug}`} 
            className="group flex flex-col h-full bg-white rounded-xl border border-gray-100 hover:border-[#0A8A43]/20 hover:shadow-xl hover:shadow-gray-200/50 transition-all duration-300 overflow-hidden"
          >
            <div className="aspect-video relative overflow-hidden bg-gray-100">
              <img 
                src={article.image} 
                alt="" 
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" 
              />
              <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
                <span className="px-2 py-0.5 bg-[#101820]/80 backdrop-blur-sm text-white text-[9px] font-bold uppercase tracking-widest rounded">
                  {article.rubric}
                </span>
                {article.isPremium && (
                  <span className="px-2 py-0.5 bg-[#E8C21A] text-[#1D2939] text-[9px] font-black uppercase tracking-widest rounded shadow-sm">
                    Premium
                  </span>
                )}
              </div>
            </div>
            
            <div className="p-4 flex flex-col flex-1">
              <h3 className="text-[15px] font-bold text-[#1D2939] leading-snug mb-3 group-hover:text-[#0A8A43] transition-colors line-clamp-3 font-serif">
                {article.title}
              </h3>
              
              <div className="mt-auto flex items-center gap-3 pt-3 border-t border-gray-50 text-[11px] text-[#667085]">
                <span className="font-bold">{article.author.name}</span>
                <span className="opacity-40">•</span>
                <span>{article.date}</span>
              </div>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
