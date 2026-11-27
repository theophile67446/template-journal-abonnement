import { useState } from "react";
import { ChevronRight, Newspaper, Megaphone, Check } from "lucide-react";
import {
  SUBSCRIPTION_PRODUCTS,
  SUBSCRIPTION_DURATIONS,
  SUBSCRIPTION_PRICES,
  AD_FORMATS,
  AD_PLATFORMS,
  AD_PRICES,
  formatFCFA,
  type SubscriptionProduct,
  type SubscriptionDuration,
  type AdFormat,
  type AdPlatform,
} from "@shared/offerData";
import type { OfferSelection } from "@/pages/Home";

interface OfferConfiguratorProps {
  onOfferSelected: (offer: OfferSelection) => void;
}

type ConfigStep = "type" | "product" | "duration" | "summary";

export default function OfferConfigurator({ onOfferSelected }: OfferConfiguratorProps) {
  const [offerType, setOfferType] = useState<"subscription" | "advertising" | null>(null);
  const [step, setStep] = useState<ConfigStep>("type");

  // Subscription state
  const [subProduct, setSubProduct] = useState<SubscriptionProduct | null>(null);
  const [subDuration, setSubDuration] = useState<SubscriptionDuration | null>(null);

  // Advertising state
  const [adFormat, setAdFormat] = useState<AdFormat | null>(null);
  const [adPlatform, setAdPlatform] = useState<AdPlatform | null>(null);
  const [includeTechFees, setIncludeTechFees] = useState(false);

  const reset = () => {
    setOfferType(null);
    setStep("type");
    setSubProduct(null);
    setSubDuration(null);
    setAdFormat(null);
    setAdPlatform(null);
    setIncludeTechFees(false);
  };

  // Compute current price
  const computePrice = (): { amount: number | null; techFees: number | "negotiable" | null; isNegotiable: boolean } => {
    if (offerType === "subscription" && subProduct && subDuration) {
      const price = SUBSCRIPTION_PRICES[subProduct]?.[subDuration] ?? null;
      return { amount: price, techFees: null, isNegotiable: false };
    }
    if (offerType === "advertising" && adFormat && adPlatform) {
      const price = AD_PRICES[adFormat]?.[adPlatform];
      const techFees = AD_FORMATS[adFormat]?.technicalFees ?? null;
      if (price === undefined || price === 0) return { amount: null, techFees, isNegotiable: false };
      if (price === "negotiable") return { amount: null, techFees, isNegotiable: true };
      return { amount: price as number, techFees, isNegotiable: false };
    }
    return { amount: null, techFees: null, isNegotiable: false };
  };

  const { amount, techFees, isNegotiable } = computePrice();

  const canProceed = (): boolean => {
    if (offerType === "subscription") return !!(subProduct && subDuration && amount !== null);
    if (offerType === "advertising") return !!(adFormat && adPlatform && (amount !== null || isNegotiable));
    return false;
  };

  const handleProceed = () => {
    if (!canProceed()) return;

    let totalAmount = 0;
    let label = "";
    let details = "";
    let isTechnicalFeesIncluded = false;
    let techFeesAmount = 0;

    if (offerType === "subscription" && subProduct && subDuration) {
      totalAmount = amount!;
      label = `Abonnement ${SUBSCRIPTION_PRODUCTS[subProduct].label}`;
      details = `${SUBSCRIPTION_DURATIONS[subDuration].label} — ${formatFCFA(totalAmount)}`;
    } else if (offerType === "advertising" && adFormat && adPlatform) {
      const baseAmount = amount ?? 0;
      isTechnicalFeesIncluded = includeTechFees && typeof techFees === "number";
      techFeesAmount = isTechnicalFeesIncluded ? (techFees as number) : 0;
      totalAmount = baseAmount + techFeesAmount;
      label = `Publicité — ${AD_FORMATS[adFormat].label}`;
      details = `${AD_PLATFORMS[adPlatform].label} — ${AD_FORMATS[adFormat].duration}`;
    }

    onOfferSelected({
      offerType: offerType!,
      subscriptionProduct: subProduct ?? undefined,
      subscriptionDuration: subDuration ?? undefined,
      adFormat: adFormat ?? undefined,
      adPlatform: adPlatform ?? undefined,
      totalAmount,
      isTechnicalFeesIncluded,
      technicalFees: techFeesAmount,
      label,
      details,
    });
  };

  return (
    <section id="configurator" className="py-16 bg-white">
      <div className="container">
        {/* Title */}
        <div className="text-center mb-10">
          <span className="inline-block text-xs font-bold tracking-widest uppercase text-green-600 mb-2">
            Configurateur d'offre
          </span>
          <h2 className="text-2xl sm:text-3xl font-black text-gray-900 mb-3">
            Choisissez votre <span className="text-sopecam-green">offre SOPECAM</span>
          </h2>
          <p className="text-gray-500 max-w-xl mx-auto text-sm sm:text-base">
            Sélectionnez le type d'offre, le produit et la durée. Le tarif s'affiche automatiquement en FCFA.
          </p>
        </div>

        <div className="max-w-2xl mx-auto">
          {/* STEP 1: Type d'offre */}
          <div className="mb-6">
            <div className="flex items-center gap-2 mb-4">
              <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold ${offerType ? "bg-green-700 text-white" : "bg-green-100 text-green-700"}`}>
                {offerType ? <Check className="w-4 h-4" /> : "1"}
              </div>
              <span className="font-bold text-gray-800 text-sm">Type d'offre</span>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <button
                onClick={() => { setOfferType("subscription"); setStep("product"); setSubProduct(null); setSubDuration(null); }}
                className={`flex flex-col items-center gap-2 p-4 sm:p-5 rounded-2xl border-2 transition-all duration-200 ${
                  offerType === "subscription"
                    ? "border-green-700 bg-green-50 shadow-md"
                    : "border-gray-200 bg-white hover:border-green-300 hover:bg-green-50/50"
                }`}
              >
                <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${offerType === "subscription" ? "bg-green-700" : "bg-gray-100"}`}>
                  <Newspaper className={`w-6 h-6 ${offerType === "subscription" ? "text-white" : "text-gray-500"}`} />
                </div>
                <div>
                  <div className={`font-bold text-sm ${offerType === "subscription" ? "text-green-800" : "text-gray-700"}`}>Abonnement</div>
                  <div className="text-xs text-gray-400 mt-0.5">Numérique</div>
                </div>
                {offerType === "subscription" && (
                  <div className="w-5 h-5 bg-green-700 rounded-full flex items-center justify-center">
                    <Check className="w-3 h-3 text-white" />
                  </div>
                )}
              </button>

              <button
                onClick={() => { setOfferType("advertising"); setStep("product"); setAdFormat(null); setAdPlatform(null); }}
                className={`flex flex-col items-center gap-2 p-4 sm:p-5 rounded-2xl border-2 transition-all duration-200 ${
                  offerType === "advertising"
                    ? "border-red-600 bg-red-50 shadow-md"
                    : "border-gray-200 bg-white hover:border-red-300 hover:bg-red-50/50"
                }`}
              >
                <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${offerType === "advertising" ? "bg-red-600" : "bg-gray-100"}`}>
                  <Megaphone className={`w-6 h-6 ${offerType === "advertising" ? "text-white" : "text-gray-500"}`} />
                </div>
                <div>
                  <div className={`font-bold text-sm ${offerType === "advertising" ? "text-red-700" : "text-gray-700"}`}>Publicité</div>
                  <div className="text-xs text-gray-400 mt-0.5">Digitale</div>
                </div>
                {offerType === "advertising" && (
                  <div className="w-5 h-5 bg-red-600 rounded-full flex items-center justify-center">
                    <Check className="w-3 h-3 text-white" />
                  </div>
                )}
              </button>
            </div>
          </div>

          {/* STEP 2: Produit / Format */}
          {offerType && (
            <div className="mb-6 step-enter">
              <div className="flex items-center gap-2 mb-4">
                <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold ${
                  (offerType === "subscription" && subProduct) || (offerType === "advertising" && adFormat)
                    ? "bg-green-700 text-white" : "bg-green-100 text-green-700"
                }`}>
                  {(offerType === "subscription" && subProduct) || (offerType === "advertising" && adFormat)
                    ? <Check className="w-4 h-4" /> : "2"}
                </div>
                <span className="font-bold text-gray-800 text-sm">
                  {offerType === "subscription" ? "Produit" : "Format publicitaire"}
                </span>
              </div>

              {offerType === "subscription" && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {(Object.entries(SUBSCRIPTION_PRODUCTS) as [SubscriptionProduct, typeof SUBSCRIPTION_PRODUCTS[SubscriptionProduct]][]).map(([code, info]) => (
                    <button
                      key={code}
                      onClick={() => setSubProduct(code)}
                      className={`flex items-center gap-3 p-3 rounded-xl border-2 text-left transition-all duration-150 ${
                        subProduct === code
                          ? "border-green-700 bg-green-50"
                          : "border-gray-200 bg-white hover:border-green-300"
                      }`}
                    >
                      <div className={`w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0 text-xs font-black ${
                        subProduct === code ? "bg-green-700 text-white" : "bg-gray-100 text-gray-600"
                      }`}>
                        {code}
                      </div>
                      <div className="min-w-0">
                        <div className={`font-semibold text-sm truncate ${subProduct === code ? "text-green-800" : "text-gray-700"}`}>
                          {info.label}
                        </div>
                        <div className="text-xs text-gray-400">{info.frequency}</div>
                      </div>
                      {subProduct === code && <Check className="w-4 h-4 text-green-700 ml-auto flex-shrink-0" />}
                    </button>
                  ))}
                </div>
              )}

              {offerType === "advertising" && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {(Object.entries(AD_FORMATS) as [AdFormat, typeof AD_FORMATS[AdFormat]][]).map(([code, info]) => (
                    <button
                      key={code}
                      onClick={() => setAdFormat(code)}
                      className={`flex items-start gap-3 p-3 rounded-xl border-2 text-left transition-all duration-150 ${
                        adFormat === code
                          ? "border-red-600 bg-red-50"
                          : "border-gray-200 bg-white hover:border-red-300"
                      }`}
                    >
                      <div className={`w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0 mt-0.5 ${
                        adFormat === code ? "bg-red-600" : "bg-gray-100"
                      }`}>
                        <Megaphone className={`w-4 h-4 ${adFormat === code ? "text-white" : "text-gray-500"}`} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className={`font-semibold text-sm ${adFormat === code ? "text-red-700" : "text-gray-700"}`}>
                          {info.label}
                        </div>
                        <div className="text-xs text-gray-400 mt-0.5">{info.specs}</div>
                        <div className="text-xs text-gray-400">{info.duration}</div>
                      </div>
                      {adFormat === code && <Check className="w-4 h-4 text-red-600 flex-shrink-0 mt-1" />}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* STEP 3: Durée / Plateforme */}
          {offerType === "subscription" && subProduct && (
            <div className="mb-6 step-enter">
              <div className="flex items-center gap-2 mb-4">
                <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold ${
                  subDuration ? "bg-green-700 text-white" : "bg-green-100 text-green-700"
                }`}>
                  {subDuration ? <Check className="w-4 h-4" /> : "3"}
                </div>
                <span className="font-bold text-gray-800 text-sm">Durée d'abonnement</span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {(Object.entries(SUBSCRIPTION_DURATIONS) as [SubscriptionDuration, typeof SUBSCRIPTION_DURATIONS[SubscriptionDuration]][]).map(([dur, info]) => {
                  const price = SUBSCRIPTION_PRICES[subProduct]?.[dur];
                  if (price === undefined) return null;
                  return (
                    <button
                      key={dur}
                      onClick={() => setSubDuration(dur)}
                      className={`flex flex-col items-center p-3 rounded-xl border-2 transition-all duration-150 ${
                        subDuration === dur
                          ? "border-green-700 bg-green-50"
                          : "border-gray-200 bg-white hover:border-green-300"
                      }`}
                    >
                      <div className={`text-xs font-bold mb-1 ${subDuration === dur ? "text-green-700" : "text-gray-500"}`}>
                        {info.shortLabel}
                      </div>
                      <div className={`text-sm font-black ${subDuration === dur ? "text-green-800" : "text-gray-800"}`}>
                        {formatFCFA(price)}
                      </div>
                      {subDuration === dur && <Check className="w-3.5 h-3.5 text-green-700 mt-1" />}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {offerType === "advertising" && adFormat && (
            <div className="mb-6 step-enter">
              <div className="flex items-center gap-2 mb-4">
                <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold ${
                  adPlatform ? "bg-green-700 text-white" : "bg-green-100 text-green-700"
                }`}>
                  {adPlatform ? <Check className="w-4 h-4" /> : "3"}
                </div>
                <span className="font-bold text-gray-800 text-sm">Plateforme de diffusion</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {(Object.entries(AD_PLATFORMS) as [AdPlatform, typeof AD_PLATFORMS[AdPlatform]][]).map(([code, info]) => {
                  const price = AD_PRICES[adFormat]?.[code];
                  const isUnavailable = price === 0 || price === undefined;
                  if (isUnavailable) return null;
                  return (
                    <button
                      key={code}
                      onClick={() => setAdPlatform(code)}
                      className={`flex items-center justify-between gap-3 p-3 rounded-xl border-2 text-left transition-all duration-150 ${
                        adPlatform === code
                          ? "border-red-600 bg-red-50"
                          : "border-gray-200 bg-white hover:border-red-300"
                      }`}
                    >
                      <div>
                        <div className={`font-semibold text-sm ${adPlatform === code ? "text-red-700" : "text-gray-700"}`}>
                          {info.label}
                        </div>
                        <div className="text-xs text-gray-400 mt-0.5">{info.description}</div>
                      </div>
                      <div className="text-right flex-shrink-0">
                        {price === "negotiable" ? (
                          <span className="text-xs font-bold text-orange-600">À négocier</span>
                        ) : (
                          <span className={`text-sm font-black ${adPlatform === code ? "text-red-700" : "text-gray-800"}`}>
                            {formatFCFA(price as number)}
                          </span>
                        )}
                        {adPlatform === code && <Check className="w-3.5 h-3.5 text-red-600 ml-auto mt-1" />}
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Technical fees option */}
              {adFormat && typeof AD_FORMATS[adFormat]?.technicalFees === "number" && (
                <div className="mt-3 p-3 bg-yellow-50 border border-yellow-200 rounded-xl">
                  <label className="flex items-start gap-3 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={includeTechFees}
                      onChange={(e) => setIncludeTechFees(e.target.checked)}
                      className="mt-0.5 w-4 h-4 accent-green-700"
                    />
                    <div>
                      <div className="text-sm font-semibold text-yellow-800">
                        Inclure les frais techniques de réalisation
                      </div>
                      <div className="text-xs text-yellow-700 mt-0.5">
                        Création du contenu assurée par la SOPECAM — {formatFCFA(AD_FORMATS[adFormat].technicalFees as number)}
                      </div>
                    </div>
                  </label>
                </div>
              )}
            </div>
          )}

          {/* PRICE SUMMARY + CTA */}
          {canProceed() && (
            <div className="step-enter">
              <div className="bg-gradient-to-r from-green-800 to-green-700 rounded-2xl p-5 sm:p-6 text-white mb-4">
                <div className="flex items-center justify-between mb-3">
                  <div>
                    <div className="text-green-200 text-xs font-medium uppercase tracking-wider mb-1">Votre offre</div>
                    <div className="font-black text-base">
                      {offerType === "subscription" && subProduct
                        ? SUBSCRIPTION_PRODUCTS[subProduct].label
                        : adFormat ? AD_FORMATS[adFormat].label : ""}
                    </div>
                    <div className="text-green-200 text-xs mt-0.5">
                      {offerType === "subscription" && subDuration
                        ? SUBSCRIPTION_DURATIONS[subDuration].label
                        : adPlatform ? AD_PLATFORMS[adPlatform].label : ""}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-green-200 text-xs font-medium uppercase tracking-wider mb-1">Montant</div>
                    {isNegotiable ? (
                      <div className="text-xl font-black text-yellow-300">À négocier</div>
                    ) : (
                      <>
                        <div className="text-2xl font-black">
                          {formatFCFA(
                            (amount ?? 0) + (includeTechFees && typeof techFees === "number" ? techFees : 0)
                          )}
                        </div>
                        {includeTechFees && typeof techFees === "number" && (
                          <div className="text-xs text-green-200 mt-0.5">
                            dont {formatFCFA(techFees)} frais techniques
                          </div>
                        )}
                        <div className="text-xs text-green-300 mt-0.5">HT</div>
                      </>
                    )}
                  </div>
                </div>
              </div>

              <button
                onClick={handleProceed}
                className="w-full flex items-center justify-center gap-2 bg-green-700 hover:bg-green-800 text-white font-bold text-base py-4 rounded-xl shadow-lg transition-all duration-200 hover:-translate-y-0.5 hover:shadow-xl active:scale-[0.97]"
              >
                Compléter mon inscription
                <ChevronRight className="w-5 h-5" />
              </button>

              <button
                onClick={reset}
                className="w-full mt-2 text-gray-400 text-sm hover:text-gray-600 py-2 transition-colors"
              >
                Recommencer
              </button>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
