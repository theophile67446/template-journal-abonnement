"use client";

import Link from "next/link";
import { CheckCircle2, Shield } from "lucide-react";

const LOGO_URL =
  "https://d2xsxph8kpxj0f.cloudfront.net/310519663349492546/dP6ryG8nM83DkoDwCxkfJv/logo-cameroon-tribune_21698d13.png";

const HERO_IMG =
  "https://d2xsxph8kpxj0f.cloudfront.net/310519663349492546/dP6ryG8nM83DkoDwCxkfJv/hero-politique-3dmpbJ6hUFSJYkDX7V5qA5.webp";

const BENEFITS = [
  "Accédez à vos articles sauvegardés",
  "Gérez votre abonnement en ligne",
  "Lisez le journal numérique chaque jour",
  "Profitez de contenus exclusifs premium",
];

interface AuthLayoutProps {
  children: React.ReactNode;
  title: string;
  subtitle: string;
  activeTab: "login" | "register";
}

export default function AuthLayout({ children, title, subtitle, activeTab }: AuthLayoutProps) {
  return (
    <div className="min-h-screen flex flex-col lg:flex-row">
      {/* Panneau gauche — visuel (desktop only) */}
      <div className="hidden lg:flex lg:w-[45%] xl:w-[48%] relative overflow-hidden">
        <div className="absolute inset-0">
          <img
            src={HERO_IMG}
            alt=""
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#066833]/95 via-[#066833]/70 to-[#066833]/40" />
        </div>
        <div className="relative z-10 flex flex-col justify-between p-10 xl:p-14 w-full">
          <div>
            <Link href="/" className="inline-block">
              <img
                src={LOGO_URL}
                alt="Cameroon Tribune"
                className="h-10 object-contain brightness-0 invert"
              />
            </Link>
          </div>

          <div className="my-auto">
            <h2 className="text-3xl xl:text-4xl font-black text-white leading-tight mb-6">
              L'information de référence,
              <br />
              <span className="text-[#E8C21A]">à portée de main.</span>
            </h2>
            <p className="text-green-100 text-base leading-relaxed mb-8 max-w-md">
              Connectez-vous ou créez votre compte pour accéder à votre espace personnel,
              suivre vos articles préférés et gérer votre abonnement.
            </p>
            <div className="space-y-3">
              {BENEFITS.map((item) => (
                <div key={item} className="flex items-center gap-3 text-white/90 text-sm">
                  <CheckCircle2 className="w-4 h-4 text-[#E8C21A] flex-shrink-0" />
                  {item}
                </div>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-2 text-green-200 text-xs">
            <Shield className="w-4 h-4" />
            <span>Vos données sont protégées et ne sont jamais partagées.</span>
          </div>
        </div>
      </div>

      {/* Panneau droit — formulaire */}
      <div className="flex-1 flex flex-col bg-[#F8F8F5] lg:bg-white min-h-screen">
        {/* Header mobile + logo desktop */}
        <div className="flex items-center justify-between px-6 py-5 lg:px-10 lg:py-6">
          <Link href="/" className="inline-block">
            <img
              src={LOGO_URL}
              alt="Cameroon Tribune"
              className="h-9 object-contain lg:h-10"
            />
          </Link>
          <div className="flex items-center gap-1 text-sm font-medium bg-gray-100 lg:bg-[#F8F8F5] rounded-lg p-1">
            <Link
              href="/connexion"
              className={`px-4 py-2 rounded-md transition-all ${
                activeTab === "login"
                  ? "bg-[#0A8A43] text-white shadow-sm"
                  : "text-gray-600 hover:text-[#1D2939]"
              }`}
            >
              Connexion
            </Link>
            <Link
              href="/inscription"
              className={`px-4 py-2 rounded-md transition-all ${
                activeTab === "register"
                  ? "bg-[#0A8A43] text-white shadow-sm"
                  : "text-gray-600 hover:text-[#1D2939]"
              }`}
            >
              Inscription
            </Link>
          </div>
        </div>

        {/* Contenu centré */}
        <div className="flex-1 flex items-center justify-center px-4 sm:px-8 py-6 lg:py-10">
          <div className="w-full max-w-[440px]">
            <div className="mb-8">
              <h1 className="text-2xl lg:text-3xl font-black text-[#1D2939] mb-2">
                {title}
              </h1>
              <p className="text-sm text-[#667085]">{subtitle}</p>
            </div>
            {children}
          </div>
        </div>

        {/* Footer léger */}
        <div className="px-6 py-5 lg:px-10 text-center lg:text-left">
          <Link
            href="/"
            className="text-xs text-[#667085] hover:text-[#0A8A43] transition-colors"
          >
            ← Retour au site
          </Link>
        </div>
      </div>
    </div>
  );
}
