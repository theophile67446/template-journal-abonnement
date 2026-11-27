import React from "react";
import { BookOpen, CreditCard, ChevronRight, Crown } from "lucide-react";
import { Link } from "wouter";
import { motion } from "framer-motion";

const DAILY_COVER = "/images/ct.jpeg";
const FRONT_PAGE_URL = "/images/ct.jpeg";

export default function DailyEditionWidget({ className = "" }: { className?: string }) {
  return (
    <div className={`bg-[#FCF8E8] rounded-[1.5rem] border border-gray-100 shadow-[0_20px_50px_rgba(0,0,0,0.08)] overflow-hidden transition-all duration-500 group ${className}`}>
      {/* INSTITUTIONAL NAVY HEADER - REFINED */}
      <div className="bg-[#1D2939] px-6 py-4 flex items-center justify-between border-b border-white/5">
        <div className="flex items-center gap-2">
          <div className="w-1.5 h-1.5 bg-[#E8C21A] rounded-full animate-pulse shadow-[0_0_8px_#E8C21A]" />
          <span className="text-[9px] font-black text-white uppercase tracking-[0.2em] opacity-90">Édition Numérique</span>
        </div>
        <span className="text-[9px] font-black text-[#E8C21A] uppercase tracking-[0.1em]">N° 13.567</span>
      </div>

      <div className="p-8">
        {/* REFINED FLOATING COVER */}
        <div className="relative aspect-[3/4.2] mb-8 mx-auto w-full max-w-[220px]">
          <div className="absolute inset-x-6 -bottom-6 h-10 bg-black/10 blur-2xl rounded-full transition-all duration-500 group-hover:scale-110 opacity-30" />
          <div className="relative h-full rounded-lg overflow-hidden border border-gray-200 shadow-[0_15px_35px_rgba(0,0,0,0.12)] transition-all duration-700 group-hover:translate-y-[-10px] group-hover:scale-[1.02]">
            <img 
              src={FRONT_PAGE_URL} 
              alt="Cameroon Tribune" 
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500 flex items-end justify-center pb-6">
               <div className="px-5 py-2.5 bg-white/10 backdrop-blur-md rounded-full border border-white/30 text-white text-[9px] font-black uppercase tracking-widest scale-90 group-hover:scale-100 transition-transform duration-500">
                  Consulter la Une
               </div>
            </div>
          </div>
        </div>

        {/* REFINED PRICING & DATE */}
        <div className="text-center mb-8">
          <h3 className="text-[17px] font-black text-[#1D2939] tracking-tight mb-2">Lundi 23 Mars 2026</h3>
          <div className="flex items-center justify-center gap-2">
             <div className="h-px w-4 bg-gray-100" />
             <span className="text-[20px] font-black text-[#0A8A43]">400</span>
             <span className="text-[9px] font-extrabold text-gray-400 uppercase tracking-widest pt-1">FCFA / Numéro</span>
             <div className="h-px w-4 bg-gray-100" />
          </div>
        </div>

        {/* SOPHISTICATED CTAs */}
        <div className="space-y-3">
          <Link href="/subscription?unit=true" className="w-full relative overflow-hidden flex items-center justify-center gap-3 py-4 bg-[#0A8A43] hover:bg-[#066833] text-white font-black text-[10px] tracking-[0.2em] rounded-2xl transition-all duration-300 shadow-xl shadow-[#0A8A43]/15 group/btn">
            <CreditCard className="w-4 h-4 opacity-80 group-hover/btn:scale-110 transition-transform" /> 
            <span className="relative z-10">ACHETER L'ÉDITION PDF</span>
            <div className="absolute inset-0 bg-white/10 translate-x-[-100%] group-hover/btn:translate-x-[100%] transition-transform duration-700 skew-x-[-20deg]" />
          </Link>
          
          <Link href="/subscription" className="w-full flex items-center justify-center gap-3 py-4 bg-white hover:bg-gray-50 text-[#1D2939] border-2 border-gray-100 font-black text-[10px] tracking-[0.2em] rounded-2xl transition-all duration-300">
            <Crown className="w-4 h-4 text-[#E8C21A] opacity-80" /> PACKS ABONNEMENT
          </Link>
        </div>
        
        <p className="text-[8px] text-center text-gray-400 font-black mt-8 uppercase tracking-[0.3em] flex items-center justify-center gap-2">
           <BookOpen className="w-3.5 h-3.5 opacity-40" /> Lecture cloud sécurisée
        </p>
      </div>
    </div>
  );
}
