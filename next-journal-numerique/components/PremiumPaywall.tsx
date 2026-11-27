"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  ChevronRight,
  Crown,
  Layers,
  Loader2,
  Lock,
} from "lucide-react";

import { buildLoginUrl, buildSubscriptionOffersUrl } from "@/lib/abonnementLinks";
import type { SubscriberEntitlements } from "@/lib/premiumAuth";
import { useI18n } from "@/i18n/client";

export type PremiumPaywallVariant = "loading" | "login" | "subscribe";

interface PremiumPaywallProps {
  variant: PremiumPaywallVariant;
  rubric: string;
  currentPath: string;
  entitlements?: SubscriberEntitlements;
  onOpenLogin: () => void;
}

interface Plan {
  documentId: string;
  name: string;
  tagline: string | null;
  code: string;
  pricingMonthly: number | null;
  pricingSemester: number | null;
  pricingAnnual: number | null;
  order: number;
}

function planPrice(plan: Plan): { amount: string; period: string } {
  const fmt = (n: number) => new Intl.NumberFormat("fr-FR").format(n);
  if (plan.code === "mensuel" && plan.pricingMonthly)
    return { amount: fmt(plan.pricingMonthly), period: "F CFA / mois" };
  if (plan.code === "semestriel" && plan.pricingSemester)
    return { amount: fmt(plan.pricingSemester), period: "F CFA / 6 mois" };
  if (plan.code === "annuel" && plan.pricingAnnual)
    return { amount: fmt(plan.pricingAnnual), period: "F CFA / an" };
  const v = plan.pricingMonthly ?? plan.pricingSemester ?? plan.pricingAnnual;
  return v ? { amount: fmt(v), period: "F CFA" } : { amount: "Sur devis", period: "" };
}

function subscribeMessage(t: ReturnType<typeof useI18n>["t"], entitlements?: SubscriberEntitlements) {
  const status = entitlements?.status ?? "aucun";
  if (status === "expire" || status === "expiré") {
    const expiry = entitlements?.expiresAt
      ? t("premiumPaywall.subscribe.messages.expirySuffix", { date: entitlements.expiresAt })
      : "";
    return {
      title: t("premiumPaywall.subscribe.messages.expiredTitle"),
      body: t("premiumPaywall.subscribe.messages.expiredDesc", { expiry }),
    };
  }
  if (status === "suspendu") return {
    title: t("premiumPaywall.subscribe.messages.suspendedTitle"),
    body: t("premiumPaywall.subscribe.messages.suspendedDesc"),
  };
  if (status === "en_attente") return {
    title: t("premiumPaywall.subscribe.messages.pendingTitle"),
    body: t("premiumPaywall.subscribe.messages.pendingDesc"),
  };
  return {
    title: t("premiumPaywall.subscribe.messages.requiredTitle"),
    body: t("premiumPaywall.subscribe.messages.requiredDesc"),
  };
}

export default function PremiumPaywall({
  variant,
  rubric,
  currentPath,
  entitlements,
  onOpenLogin,
}: PremiumPaywallProps) {
  const { t } = useI18n();
  const isLegal = rubric === "ANNONCES LÉGALES";
  const subscribeCopy = subscribeMessage(t, entitlements);
  const loginHref = buildLoginUrl(currentPath);
  const offersHref = buildSubscriptionOffersUrl();

  const [plans, setPlans] = useState<Plan[]>([]);

  useEffect(() => {
    if (variant !== "subscribe" || isLegal) return;
    fetch("/api/subscription-plans")
      .then((r) => r.ok ? r.json() : null)
      .then((d) => { if (d?.data?.length) setPlans(d.data); })
      .catch(() => {});
  }, [variant, isLegal]);

  return (
    <div className="relative">
      <div className="absolute -top-32 left-0 right-0 h-32 bg-gradient-to-b from-transparent to-white pointer-events-none z-10" />

      <div className="relative z-20 -mt-4">
        <div className="bg-white border-2 border-[#E8C21A] rounded-2xl shadow-xl overflow-hidden">
          <div className="h-1.5 bg-gradient-to-r from-[#0A8A43] via-[#E8C21A] to-[#F21F26]" />

          <div className="p-6 sm:p-8 text-center">
            <div className="w-20 h-20 bg-[#F0FFF4] rounded-3xl flex items-center justify-center mx-auto mb-8 border-4 border-white shadow-lg">
              {variant === "loading" ? (
                <Loader2 className="w-10 h-10 text-[#0A8A43] animate-spin" />
              ) : isLegal ? (
                <Layers className="w-10 h-10 text-[#1D2939]" />
              ) : (
                <Crown className="w-10 h-10 text-[#B8960A]" />
              )}
            </div>

            {variant === "loading" && (
              <>
                <h3 className="text-xl font-black text-[#1D2939] mb-3">
                  {t("premiumPaywall.loading.title")}
                </h3>
                <p className="text-sm text-[#475467] max-w-md mx-auto leading-relaxed">
                  {t("premiumPaywall.loading.desc")}
                </p>
              </>
            )}

            {variant === "login" && (
              <>
                <h3 className="text-2xl font-black text-[#1D2939] mb-4">
                  {isLegal
                    ? t("premiumPaywall.login.titleLegal")
                    : t("premiumPaywall.login.titlePremium")}
                </h3>
                <p className="text-sm text-[#475467] mb-6 max-w-md mx-auto leading-relaxed">
                  {t("premiumPaywall.login.desc")}
                </p>
                <button
                  type="button"
                  onClick={onOpenLogin}
                  className="inline-flex items-center gap-2 px-8 py-3.5 bg-[#0A8A43] hover:bg-[#066833] text-white font-bold rounded-lg transition-colors shadow-md text-sm"
                >
                  <Lock className="w-4 h-4" />
                  {t("premiumPaywall.login.btn")}
                </button>
                <div className="mt-4 flex flex-col sm:flex-row items-center justify-center gap-3 text-xs text-[#667085]">
                  <a href={loginHref} className="text-[#0A8A43] font-bold hover:underline">
                    {t("premiumPaywall.login.links.login")}
                  </a>
                  <span className="hidden sm:inline opacity-40">|</span>
                  <a href={offersHref} className="hover:text-[#1D2939] hover:underline">
                    {t("premiumPaywall.login.links.offers")}
                  </a>
                </div>
              </>
            )}

            {variant === "subscribe" && (
              <>
                <h3 className="text-2xl font-black text-[#1D2939] mb-4">
                  {subscribeCopy.title}
                </h3>
                <p className="text-sm text-[#475467] mb-6 max-w-md mx-auto leading-relaxed">
                  {subscribeCopy.body}
                </p>

                <div className="flex flex-col gap-2 mb-6 max-w-sm mx-auto w-full text-left">
                  {isLegal ? (
                    <Link
                      href="/publicite"
                      className="flex items-start gap-3 p-3.5 border-2 border-[#1D2939] rounded-xl bg-gray-50 hover:shadow-sm transition-all group relative no-underline"
                    >
                      <span className="absolute -top-2 right-4 px-2 py-0.5 bg-[#1D2939] text-white text-[8px] font-black rounded uppercase tracking-widest">
                        {t("premiumPaywall.subscribe.offers.legalBadge")}
                      </span>
                      <div className="w-9 h-9 bg-white rounded-lg flex items-center justify-center flex-shrink-0 border border-gray-200">
                        <Layers className="w-4 h-4 text-[#1D2939]" />
                      </div>
                      <div className="flex-1">
                        <p className="text-xs font-bold text-[#1D2939]">
                          {t("premiumPaywall.subscribe.offers.legalTitle")}
                        </p>
                        <p className="text-[10px] text-[#667085] mt-0.5">
                          {t("premiumPaywall.subscribe.offers.legalDesc")}
                        </p>
                      </div>
                    </Link>
                  ) : plans.length > 0 ? (
                    plans.map((plan) => (
                      <a
                        key={plan.documentId}
                        href={offersHref}
                        className="group flex items-center justify-between gap-4 px-5 py-4 bg-gray-50 hover:bg-white border border-gray-100 hover:border-[#0A8A43]/30 hover:shadow-[0_2px_12px_rgba(10,138,67,0.08)] rounded-xl transition-all no-underline"
                      >
                        <div className="flex-1 min-w-0">
                          <p className="text-[13px] font-semibold text-[#1D2939] leading-tight">{plan.name}</p>
                          {plan.tagline && (
                            <p className="text-[11px] text-[#667085] mt-0.5 leading-snug">{plan.tagline}</p>
                          )}
                        </div>
                        <div className="text-right shrink-0">
                          <p className="text-[15px] font-bold text-[#1D2939] leading-tight">
                            {planPrice(plan).amount}
                          </p>
                          <p className="text-[10px] text-[#667085]">
                            {planPrice(plan).period}
                          </p>
                        </div>
                        <ChevronRight className="w-4 h-4 text-gray-300 group-hover:text-[#0A8A43] transition-colors shrink-0" />
                      </a>
                    ))
                  ) : (
                    [1, 2, 3].map((i) => (
                      <div key={i} className="flex items-center justify-between px-5 py-4 bg-gray-50 border border-gray-100 rounded-xl animate-pulse">
                        <div className="flex-1">
                          <div className="h-3 bg-gray-200 rounded w-24 mb-1.5" />
                          <div className="h-2.5 bg-gray-100 rounded w-40" />
                        </div>
                        <div className="text-right">
                          <div className="h-4 bg-gray-200 rounded w-20 mb-1" />
                          <div className="h-2.5 bg-gray-100 rounded w-14" />
                        </div>
                      </div>
                    ))
                  )}
                </div>

                <a
                  href={offersHref}
                  className="inline-flex items-center gap-2 px-8 py-3.5 bg-[#0A8A43] hover:bg-[#066833] text-white font-bold rounded-lg transition-colors shadow-md text-sm no-underline"
                >
                  {t("premiumPaywall.subscribe.offers.btn")}
                  <ChevronRight className="w-4 h-4" />
                </a>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
