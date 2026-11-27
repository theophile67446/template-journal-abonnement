import { ArrowDown, Newspaper, Megaphone } from "lucide-react";

const PRODUCT_LOGOS = [
  { src: "/manus-storage/logo-ct_0537d39f.png",      alt: "Cameroon Tribune",        bg: "bg-white" },
  { src: "/manus-storage/logo-cbt_6e3f50dd.png",     alt: "Cameroon Business Today", bg: "bg-white" },
  { src: "/manus-storage/logo-insider_3a23d834.png",  alt: "Cameroon Insider",        bg: "bg-white" },
  { src: "/manus-storage/logo-nyanga_c947eb4a.png",   alt: "Nyanga",                  bg: "bg-white" },
  { src: "/manus-storage/logo-weekend_5a348276.png",  alt: "Week-End Sports & Loisirs", bg: "bg-white" },
];

interface HeroSectionProps {
  onSubscribeClick: () => void;
  onAdvertiseClick: () => void;
}

export default function HeroSection({ onSubscribeClick, onAdvertiseClick }: HeroSectionProps) {
  return (
    <section className="hero-gradient relative overflow-hidden min-h-[100svh] flex flex-col justify-center">
      {/* Decorative shapes */}
      <div className="absolute top-0 right-0 w-80 h-80 opacity-10 rounded-full bg-white translate-x-1/3 -translate-y-1/3 pointer-events-none" />
      <div className="absolute bottom-0 left-0 w-56 h-56 opacity-10 rounded-full bg-white -translate-x-1/3 translate-y-1/3 pointer-events-none" />
      <div className="absolute top-1/3 right-12 w-32 h-32 opacity-5 rounded-full bg-yellow-300 pointer-events-none" />

      <div className="container relative z-10 py-16 flex flex-col items-center text-center">

        {/* ── SOPECAM institutional badge ── */}
        <div className="mb-8 flex flex-col items-center gap-3">
          <div className="inline-flex items-center gap-3 bg-white/95 backdrop-blur-sm rounded-2xl px-5 py-3 shadow-2xl border border-white/50">
            <img
              src="/manus-storage/logo-sopecam_225bcb3b.png"
              alt="SOPECAM"
              className="h-12 w-12 object-contain"
            />
            <div className="text-left">
              <p className="text-[10px] font-bold tracking-widest text-gray-400 uppercase leading-none mb-0.5">
                Présenté par
              </p>
              <p className="font-black text-lg leading-none" style={{ color: "oklch(0.32 0.13 145)" }}>
                SOPECAM
              </p>
              <p className="text-[9px] text-gray-400 leading-none mt-0.5">
                Société de Presse et d'Éditions du Cameroun
              </p>
            </div>
          </div>

          {/* Salon Promote badge */}
          <span className="inline-block bg-yellow-400 text-green-900 font-black text-xs px-5 py-1.5 rounded-full uppercase tracking-widest shadow-lg">
            ✦ Salon Promote — Offres Exclusives ✦
          </span>
        </div>

        {/* ── Headline ── */}
        <div className="max-w-2xl mx-auto mb-10">
          <h1 className="text-3xl sm:text-4xl md:text-5xl font-black text-white leading-tight mb-4 drop-shadow-lg">
            L'information<br className="hidden sm:block" /> au cœur de l'Afrique
          </h1>
          <p className="text-base sm:text-lg text-green-100 font-light leading-relaxed max-w-xl mx-auto">
            Accédez aux meilleurs contenus médias du Cameroun ou faites rayonner votre marque
            auprès de{" "}
            <strong className="text-yellow-300 font-bold">450 000+ lecteurs</strong> engagés.
          </p>
        </div>

        {/* ── CTA Buttons ── */}
        <div className="flex flex-col sm:flex-row gap-4 w-full max-w-md mb-14">
          <button
            onClick={onSubscribeClick}
            className="flex-1 flex items-center justify-center gap-2 bg-white text-green-900 font-black text-base px-6 py-4 rounded-xl shadow-xl hover:bg-yellow-50 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-2xl active:scale-[0.97]"
          >
            <Newspaper className="w-5 h-5 flex-shrink-0" />
            S'abonner
          </button>
          <button
            onClick={onAdvertiseClick}
            className="flex-1 flex items-center justify-center gap-2 bg-transparent border-2 border-white text-white font-black text-base px-6 py-4 rounded-xl hover:bg-white/15 transition-all duration-200 hover:-translate-y-0.5 active:scale-[0.97]"
          >
            <Megaphone className="w-5 h-5 flex-shrink-0" />
            Annoncer
          </button>
        </div>

        {/* ── Products logo strip ── */}
        <div className="w-full max-w-3xl">
          <p className="text-green-300 text-xs font-semibold uppercase tracking-widest mb-4">
            Nos 5 publications numériques
          </p>
          <div className="grid grid-cols-5 gap-2 sm:gap-3">
            {PRODUCT_LOGOS.map((logo) => (
              <div
                key={logo.alt}
                className="bg-white/95 backdrop-blur-sm rounded-xl p-2 sm:p-3 shadow-lg flex items-center justify-center aspect-[3/2] hover:scale-105 transition-transform duration-200"
              >
                <img
                  src={logo.src}
                  alt={logo.alt}
                  className="w-full h-full object-contain"
                />
              </div>
            ))}
          </div>
        </div>

        {/* ── Scroll indicator ── */}
        <div className="mt-10 flex flex-col items-center gap-1.5 text-white/50 animate-bounce">
          <span className="text-[10px] font-bold tracking-widest uppercase">Découvrir</span>
          <ArrowDown className="w-4 h-4" />
        </div>
      </div>
    </section>
  );
}
