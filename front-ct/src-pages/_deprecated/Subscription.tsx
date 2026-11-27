"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  Archive,
  ArrowLeft,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronDown,
  CreditCard,
  Eye,
  EyeOff,
  FileText,
  HelpCircle,
  Layers,
  Loader2,
  Lock,
  Percent,
  ShieldCheck,
  Smartphone,
  Star,
  Ticket,
  Users,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { useEditions, useSubscriptionPlans, usePromoCodes, ABONNEMENT_BASE_URL } from "@/lib/hooks";
import { buildAccountUrl, buildForgotPasswordUrl } from "@/lib/abonnementLinks";
import type { SubscriptionPlan } from "@/lib/kiosqueData";
import { grantEditionAccess } from "@/lib/editionAccess";

type DurationId = "monthly" | "semester" | "annual";
type AccountMode = "register" | "login";

function Toast({ message }: { message: string }) {
  const [show, setShow] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => setShow(false), 2500);
    return () => clearTimeout(timer);
  }, []);

  if (!show) {
    return null;
  }

  return (
    <div className="fixed top-8 left-1/2 -translate-x-1/2 z-50 bg-[#0A8A43] text-white px-6 py-3 rounded-xl shadow-xl text-sm font-bold">
      {message}
    </div>
  );
}

function AutoRedirect({ to, delay }: { to: string; delay: number }) {
  useEffect(() => {
    const timer = setTimeout(() => {
      window.location.assign(to);
    }, delay);

    return () => clearTimeout(timer);
  }, [delay, to]);

  return null;
}

const DURATION_OPTIONS: { id: DurationId; label: string; months: number; discount: number }[] = [
  { id: "monthly", label: "Mensuel", months: 1, discount: 0 },
  { id: "semester", label: "Semestriel", months: 6, discount: 10 },
  { id: "annual", label: "Annuel", months: 12, discount: 20 },
];

const FAQ_ITEMS = [
  {
    question: "A quel moment puis-je acceder au PDF ?",
    answer: "Des validation du paiement, l'acces est active et vous pouvez ouvrir le kiosque numerique.",
  },
  {
    question: "Puis-je acheter un seul numero ?",
    answer: "Oui. Un achat unitaire peut etre propose sans engagement sur une formule recurrente.",
  },
  {
    question: "Quels moyens de paiement sont proposes ?",
    answer: "Orange Money, MTN Mobile Money, carte bancaire et PayPal sont proposes dans ce tunnel.",
  },
];

function formatPrice(value: number) {
  return value.toLocaleString("fr-FR");
}

function getDurationLabel(duration: DurationId) {
  if (duration === "annual") return "Annuel (12 mois)";
  if (duration === "semester") return "Semestriel (6 mois)";
  return "Mensuel";
}

function getFlowSteps(isUnitPurchase: boolean) {
  return isUnitPurchase
    ? ["Edition", "Compte", "Paiement", "Acces"]
    : ["Formule", "Compte", "Paiement", "Acces"];
}

function getPaymentMethods() {
  return [
    { id: "om", label: "Orange Money", icon: "OM", hint: "Paiement mobile local" },
    { id: "momo", label: "MTN Mobile Money", icon: "MTN", hint: "Validation instantanee" },
    { id: "card", label: "Carte bancaire", icon: "CB", hint: "Visa / Mastercard" },
    { id: "paypal", label: "PayPal", icon: "PP", hint: "Paiement international" },
  ];
}

export default function Subscription() {
  const accountHref = buildAccountUrl();
  const forgotPasswordHref = buildForgotPasswordUrl();
  const { data: fetchedEditions } = useEditions();
  const { data: fetchedPlans } = useSubscriptionPlans();
  const { data: fetchedPromos } = usePromoCodes();
  const EDITIONS = fetchedEditions || [];
  const SUBSCRIPTION_PLANS = fetchedPlans || [];
  const PROMO_CODES: Record<string, number> = fetchedPromos && fetchedPromos.length > 0
    ? Object.fromEntries(fetchedPromos.map((p) => [p.code.toUpperCase(), p.discountPercent / 100]))
    : {};

  const [step, setStep] = useState(1);
  const [accountMode, setAccountMode] = useState<AccountMode>("register");
  const [selectedOfferId, setSelectedOfferId] = useState<string>("combine");
  const [selectedDuration, setSelectedDuration] = useState<DurationId>("annual");
  const [selectedEditionId, setSelectedEditionId] = useState<string>(EDITIONS[0]?.id || "");
  const [paymentMethod, setPaymentMethod] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [transactionId, setTransactionId] = useState("");
  const [activationDate, setActivationDate] = useState("");
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [isUnitPurchase, setIsUnitPurchase] = useState(false);
  const [promoCode, setPromoCode] = useState("");
  const [appliedDiscount, setAppliedDiscount] = useState(0);
  const [promoError, setPromoError] = useState("");
  const [teamSize, setTeamSize] = useState(3);
  const [form, setForm] = useState({
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
    password: "",
    acceptTerms: false,
  });
  const [loginForm, setLoginForm] = useState({
    email: "",
    password: "",
    remember: true,
  });

  const offer = useMemo<SubscriptionPlan | undefined>(() => {
    return (
      SUBSCRIPTION_PLANS.find((plan) => plan.id === selectedOfferId) ||
      SUBSCRIPTION_PLANS.find((plan) => plan.id === "combine") ||
      SUBSCRIPTION_PLANS[0]
    );
  }, [selectedOfferId, SUBSCRIPTION_PLANS]);

  // Ces useMemo sont déclarés avant le return conditionnel (Rules of Hooks)
  const selectedEdition = useMemo(() => {
    return EDITIONS.find((edition) => edition.id === selectedEditionId) || EDITIONS[0];
  }, [selectedEditionId, EDITIONS]);

  const isTeamOffer = offer?.type === "team";
  const availableDurations = DURATION_OPTIONS.filter((duration) => typeof offer?.pricing[duration.id] === "number");
  const basePrice = useMemo(() => {
    if (!offer) return 0;
    if (isUnitPurchase) {
      return selectedEdition?.price || 400;
    }
    if (isTeamOffer) {
      const annualUnitPrice = Math.round((offer.pricing.annual || 0) / (offer.maxUsers || 10));
      return annualUnitPrice * teamSize;
    }
    return offer.pricing[selectedDuration] || offer.pricing.annual || 0;
  }, [isTeamOffer, isUnitPurchase, offer, selectedDuration, selectedEdition, teamSize]);

  const unitFlowApplied = useRef(false);
  useEffect(() => {
    if (typeof window === "undefined") return;
    if (unitFlowApplied.current) return;
    if (!EDITIONS.length) return;

    const queryParams = new URLSearchParams(window.location.search);
    const isUnitFlow = queryParams.get("unit") === "true";
    const editionFromQuery = queryParams.get("edition");

    if (!isUnitFlow) return;

    const matchedEdition = EDITIONS.find((edition) => edition.id === editionFromQuery) || EDITIONS[0];
    if (!matchedEdition) return;

    unitFlowApplied.current = true;
    setIsUnitPurchase(true);
    setSelectedEditionId(matchedEdition.id);
    setStep(2);
  }, [EDITIONS]);

  useEffect(() => {
    if (!isTeamOffer) {
      return;
    }

    setTeamSize((currentValue) => Math.max(2, Math.min(currentValue, offer?.maxUsers ?? 10)));
  }, [isTeamOffer, offer?.maxUsers]);

  if (!offer) {
    return (
      <motion.div className="min-h-screen bg-[#F8F8F5] flex flex-col">
        <Header />
        <motion.div className="flex-1 flex items-center justify-center py-24 text-[#667085]">
          Chargement des offres…
        </motion.div>
        <Footer />
      </motion.div>
    );
  }

  const flowSteps = getFlowSteps(isUnitPurchase);
  const paymentMethods = getPaymentMethods();
  const discountAmount = Math.round(basePrice * appliedDiscount);
  const finalPrice = basePrice - discountAmount;
  const successRedirectTo =
    isUnitPurchase && selectedEdition
      ? `${ABONNEMENT_BASE_URL}/espace-abonne/kiosque?purchase=success&edition=${encodeURIComponent(selectedEdition.id)}`
      : `${ABONNEMENT_BASE_URL}/espace-abonne/kiosque`;

  const goTo = (nextStep: number) => {
    setStep(nextStep);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const applyPromo = () => {
    const normalized = promoCode.trim().toUpperCase();
    const discount = PROMO_CODES[normalized];

    if (!normalized) {
      setPromoError("");
      setAppliedDiscount(0);
      return;
    }

    if (!discount) {
      setPromoError("Code promotionnel invalide ou expire.");
      setAppliedDiscount(0);
      return;
    }

    setPromoError("");
    setAppliedDiscount(discount);
  };

  const submitAccount = (event: React.FormEvent) => {
    event.preventDefault();

    if (accountMode === "login") {
      setForm((currentForm) => ({
        ...currentForm,
        email: loginForm.email,
        password: loginForm.password,
      }));
    }

    goTo(4);
  };

  const submitPayment = (event: React.FormEvent) => {
    event.preventDefault();
    setProcessing(true);

    setTimeout(() => {
      const now = new Date();
      const nextTransactionId = `CT-${Math.random().toString(36).slice(2, 11).toUpperCase()}`;

      setTransactionId(nextTransactionId);
      setActivationDate(
        now.toLocaleDateString("fr-FR", {
          day: "2-digit",
          month: "long",
          year: "numeric",
        })
      );

      if (isUnitPurchase && selectedEdition) {
        grantEditionAccess({
          editionId: selectedEdition.id,
          transactionId: nextTransactionId,
          paymentMethod,
          purchasedAt: now.toISOString(),
        });
      }

      setProcessing(false);
      goTo(5);
    }, 1800);
  };

  const switchAccountMode = (nextMode: AccountMode) => {
    setAccountMode(nextMode);
    setShowPassword(false);

    if (nextMode === "login" && form.email && !loginForm.email) {
      setLoginForm((currentForm) => ({ ...currentForm, email: form.email }));
    }

    if (nextMode === "register" && loginForm.email && !form.email) {
      setForm((currentForm) => ({ ...currentForm, email: loginForm.email }));
    }
  };

  const currentProgressIndex = step - 2;

  return (
    <div className="min-h-screen bg-white flex flex-col">
      <Header />

      <main className="flex-1">
        {step > 1 && step < 5 && (
          <div className="bg-[#F8F9FA] border-b border-[#EAECF0]">
            <div className="max-w-[1180px] mx-auto px-4 py-5 flex items-center justify-center gap-3">
              {flowSteps.map((label, index) => {
                const isDone = currentProgressIndex > index;
                const isCurrent = currentProgressIndex === index;

                return (
                  <div key={label} className="flex items-center">
                    <div className={`w-9 h-9 rounded-full flex items-center justify-center text-[10px] font-black transition-all ${
                      isDone || isCurrent ? "bg-[#0A8A43] text-white" : "bg-white border border-[#D0D5DD] text-[#667085]"
                    }`}>
                      {isDone ? <Check className="w-4 h-4" /> : index + 1}
                    </div>
                    <div className="mx-3 hidden sm:block">
                      <p className={`text-[10px] font-black uppercase tracking-widest ${isCurrent || isDone ? "text-[#1D2939]" : "text-[#98A2B3]"}`}>
                        {label}
                      </p>
                    </div>
                    {index < flowSteps.length - 1 && <div className={`w-8 sm:w-14 h-1 rounded-full ${isDone ? "bg-[#0A8A43]" : "bg-[#D0D5DD]"}`} />}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {step === 1 && (
          <>
            <section className="bg-[#121826] relative overflow-hidden py-24 sm:py-32">
              <div className="absolute inset-0 bg-gradient-to-br from-[#0A8A43]/15 via-transparent to-transparent" />
              <div className="absolute top-0 right-0 w-[50%] h-full bg-[#E8C21A]/5 blur-[160px] translate-x-1/4" />
              <div className="max-w-[1280px] mx-auto px-4 lg:px-8 relative z-10">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-16 items-center">
                  <div className="lg:col-span-7">
                    <motion.div 
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="inline-flex items-center gap-2 px-4 py-1.5 bg-white/5 border border-white/10 rounded-full mb-8"
                    >
                      <ShieldCheck className="w-4 h-4 text-[#E8C21A]" />
                      <span className="text-[11px] font-black text-[#E8C21A] tracking-[0.2em] uppercase">Abonnement Numérique Officiel</span>
                    </motion.div>
                    <motion.h1 
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.1 }}
                      className="text-4xl sm:text-5xl lg:text-7xl font-black text-white leading-[0.95] mb-8 uppercase tracking-tighter"
                    >
                      Soyez au cœur de <br/>
                      <span className="text-[#0A8A43] italic font-serif normal-case tracking-normal">l'actualité</span> certifiée.
                    </motion.h1>
                    <motion.p 
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.2 }}
                      className="text-white/60 text-lg sm:text-xl leading-relaxed mb-12 max-w-2xl font-serif italic"
                    >
                      "L'excellence de l'information camerounaise à votre portée. Rejoignez nos milliers d'abonnés et accédez à l'intégralité de nos éditions numériques, archives historiques et contenus premium."
                    </motion.p>
                    <motion.div 
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.3 }}
                      className="flex flex-col sm:flex-row gap-5"
                    >
                      <a href="#plans" className="group relative px-10 py-6 bg-[#0A8A43] hover:bg-[#066833] text-white font-black text-xs tracking-widest rounded-2xl transition-all shadow-[0_20px_50px_rgba(10,138,67,0.3)] text-center uppercase overflow-hidden">
                        <span className="relative z-10 flex items-center justify-center gap-2">Découvrir les offres <ChevronDown className="w-4 h-4 group-hover:translate-y-1 transition-transform" /></span>
                        <div className="absolute inset-0 bg-gradient-to-r from-white/0 via-white/10 to-white/0 -translate-x-[100%] group-hover:translate-x-[100%] transition-transform duration-1000" />
                      </a>
                      <button 
                         onClick={() => {
                           setIsUnitPurchase(true);
                           setSelectedEditionId(EDITIONS[0].id);
                           goTo(2);
                         }}
                         className="px-10 py-6 bg-[#E8C21A] hover:bg-[#D4B118] text-[#1D2939] font-black text-xs tracking-widest rounded-2xl transition-all text-center uppercase shadow-lg shadow-[#E8C21A]/20"
                      >
                        Acheter l'édition du jour (400 FCFA)
                      </button>
                    </motion.div>
                    
                    <div className="mt-16 pt-8 border-t border-white/10 flex items-center gap-8">
                       <div className="flex -space-x-3">
                         {[1,2,3,4].map(i => (
                           <div key={i} className="w-10 h-10 rounded-full border-2 border-[#121826] bg-gray-600 flex items-center justify-center text-[10px] font-bold text-white uppercase overflow-hidden">
                             <img src={`https://i.pravatar.cc/100?u=${i}`} alt="user" />
                           </div>
                         ))}
                         <div className="w-10 h-10 rounded-full border-2 border-[#121826] bg-[#0A8A43] flex items-center justify-center text-[10px] font-bold text-white uppercase">+15k</div>
                       </div>
                       <p className="text-xs text-white/40 font-bold uppercase tracking-wider">
                         Rejoignez une communauté de lecteurs <span className="text-[#0A8A43]">engagés</span>.
                       </p>
                    </div>
                  </div>

                  {EDITIONS[0] && <motion.div
                    initial={{ opacity: 0, x: 50, rotate: 5 }}
                    animate={{ opacity: 1, x: 0, rotate: 0 }}
                    transition={{ delay: 0.4, type: "spring", stiffness: 50 }}
                    className="lg:col-span-5 relative group"
                  >
                    {/* Edition du jour highlight */}
                    <div className="absolute -top-10 -left-10 w-32 h-32 bg-[#E8C21A] rounded-full flex flex-col items-center justify-center text-[#1D2939] shadow-2xl z-20 rotate-[-12deg] border-4 border-[#121826]">
                       <span className="text-[10px] font-black uppercase tracking-widest">Édition</span>
                       <span className="text-2xl font-black">DU JOUR</span>
                    </div>

                    <div className="relative z-10 bg-white p-3 rounded-2xl shadow-[0_40px_100px_rgba(0,0,0,0.5)] transform hover:rotate-2 transition-transform duration-700">
                      <img
                        src={EDITIONS[0].coverUrl}
                        alt="Edition du jour"
                        className="w-full rounded-xl"
                      />
                      <div className="absolute bottom-6 left-6 right-6 p-4 bg-black/60 backdrop-blur-md rounded-xl border border-white/20 flex items-center justify-between">
                         <div>
                            <p className="text-[9px] font-black text-[#E8C21A] uppercase tracking-widest mb-0.5">{EDITIONS[0].publication}</p>
                            <p className="text-xs font-bold text-white">{EDITIONS[0].num}</p>
                         </div>
                         <div className="flex items-center gap-1 px-2 py-1 bg-white/10 rounded font-black text-[10px] text-white">
                           <Eye className="w-3 h-3" /> APERÇU
                         </div>
                      </div>
                    </div>

                    {/* Background elements */}
                    <div className="absolute inset-x-8 -bottom-8 h-20 bg-white/5 blur-xl rounded-full" />
                    <div className="absolute -right-20 top-1/2 -translate-y-1/2 w-80 h-80 bg-[#0A8A43]/10 blur-[100px] rounded-full pointer-events-none" />
                  </motion.div>}
                </div>
              </div>
            </section>

            <section id="plans" className="py-24 bg-white">
              <div className="max-w-[1280px] mx-auto px-4 lg:px-8">
                <div className="text-center mb-16">
                  <h2 className="text-3xl font-black text-[#1D2939] mb-4 uppercase tracking-tighter">Choisissez votre formule</h2>
                  <p className="text-[#667085] max-w-2xl mx-auto">
                    Une offre par besoin: lecture d'articles premium, journal PDF, formule integrale ou acces multi-utilisateurs pour une equipe.
                  </p>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
                  {SUBSCRIPTION_PLANS.map((plan) => (
                    <div
                      key={plan.id}
                      className={`rounded-[2.5rem] border p-8 flex flex-col shadow-[0_20px_60px_rgba(0,0,0,0.06)] ${
                        plan.popular ? "border-[#0A8A43] bg-[#F7FFF9]" : "border-[#EAECF0] bg-white"
                      }`}
                    >
                      {plan.popular && (
                        <div className="inline-flex items-center gap-2 px-3 py-1 bg-[#0A8A43] text-white rounded-full text-[10px] font-black uppercase tracking-widest mb-6 w-fit">
                          <Star className="w-3 h-3" /> Le plus choisi
                        </div>
                      )}

                      <div className="w-14 h-14 rounded-[1.25rem] flex items-center justify-center mb-6" style={{ backgroundColor: plan.bgLight }}>
                        <plan.icon className="w-7 h-7" style={{ color: plan.color }} />
                      </div>

                      <h3 className="text-2xl font-black text-[#1D2939] mb-2">{plan.name}</h3>
                      <p className="text-[11px] font-black uppercase tracking-[0.2em] text-[#667085] mb-5">{plan.tagline}</p>
                      <p className="text-sm text-[#475467] leading-relaxed mb-6">{plan.description}</p>

                      <div className="mb-8">
                        <div className="flex items-baseline gap-2">
                          <span className="text-4xl font-black text-[#1D2939]">{formatPrice(plan.pricing.annual)}</span>
                          <span className="text-sm font-bold text-[#667085]">FCFA / an</span>
                        </div>
                        {plan.pricing.monthly && (
                          <p className="text-xs text-[#0A8A43] font-bold mt-2">A partir de {formatPrice(plan.pricing.monthly)} FCFA / mois</p>
                        )}
                      </div>

                      <ul className="space-y-3 mb-8 flex-1">
                        {plan.highlights.map((highlight) => (
                          <li key={highlight} className="flex items-start gap-3 text-sm text-[#1D2939]">
                            <div className="w-5 h-5 rounded-full bg-[#ECFDF3] flex items-center justify-center flex-shrink-0 mt-0.5">
                              <Check className="w-3 h-3 text-[#0A8A43]" />
                            </div>
                            <span>{highlight}</span>
                          </li>
                        ))}
                      </ul>

                      <button
                        onClick={() => {
                          setIsUnitPurchase(false);
                          setSelectedOfferId(plan.id);
                          setSelectedDuration("annual");
                          goTo(2);
                        }}
                        className={`w-full py-4 rounded-2xl font-black text-xs tracking-widest uppercase transition-all ${
                          plan.popular ? "bg-[#0A8A43] text-white hover:bg-[#066833]" : "bg-[#1D2939] text-white hover:bg-black"
                        }`}
                      >
                        Selectionner ➔
                      </button>
                    </div>
                  ))}

                  {/* Achat Unitaire Card */}
                  <div className="rounded-[2.5rem] border border-dashed border-[#EAECF0] p-8 flex flex-col bg-[#F8F9FA]/50 hover:bg-white transition-all hover:shadow-[0_20px_60px_rgba(0,0,0,0.06)] group">
                    <div className="w-14 h-14 rounded-[1.25rem] bg-[#EFF8FF] flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                       <BookOpen className="w-7 h-7 text-[#1FA9E1]" />
                    </div>
                    <h3 className="text-2xl font-black text-[#1D2939] mb-2 uppercase tracking-tighter italic">Édition unique</h3>
                    <p className="text-[11px] font-black uppercase tracking-[0.2em] text-[#667085] mb-5">Sans engagement</p>
                    <p className="text-sm text-[#475467] leading-relaxed mb-6">Achetez uniquement le numéro de votre choix pour une lecture immédiate et sans abonnement.</p>
                    
                    <div className="mb-8">
                       <div className="flex items-baseline gap-2">
                          <span className="text-4xl font-black text-[#1FA9E1]">400</span>
                          <span className="text-sm font-bold text-[#667085]">FCFA / unité</span>
                       </div>
                       <p className="text-xs text-[#667085] mt-2">Accès Cloud sécurisé inclus.</p>
                    </div>

                    <ul className="space-y-3 mb-8 flex-1">
                       <li className="flex items-start gap-3 text-sm text-[#1D2939]">
                         <div className="w-5 h-5 rounded-full bg-blue-50 flex items-center justify-center flex-shrink-0 mt-0.5">
                           <Check className="w-3 h-3 text-[#1FA9E1]" />
                         </div>
                         <span>Lecture complète HD</span>
                       </li>
                       <li className="flex items-start gap-3 text-sm text-[#1D2939]">
                         <div className="w-5 h-5 rounded-full bg-blue-50 flex items-center justify-center flex-shrink-0 mt-0.5">
                           <Check className="w-3 h-3 text-[#1FA9E1]" />
                         </div>
                         <span>Archives accessibles</span>
                       </li>
                    </ul>

                    <button 
                      onClick={() => {
                        setIsUnitPurchase(true);
                        setSelectedEditionId(EDITIONS[0].id);
                        goTo(2);
                      }}
                      className="w-full py-4 bg-white border-2 border-[#1FA9E1] text-[#1FA9E1] hover:bg-[#1FA9E1] hover:text-white rounded-2xl font-black text-xs tracking-widest uppercase transition-all"
                    >
                      Acheter un numéro ➔
                    </button>
                  </div>
                </div>
              </div>
            </section>

            {/* NEW: WHY CHOOSE US SECTION (PREMIUM) */}
            <section className="py-24 bg-white border-t border-gray-100">
               <div className="max-w-[1280px] mx-auto px-4 lg:px-8">
                  <div className="grid grid-cols-1 lg:grid-cols-3 gap-12">
                     {[
                        { 
                          title: "Excellence Éditoriale", 
                          icon: Star, 
                          color: "#E8C21A",
                          text: "Une information certifiée par le leader de la presse nationale. Nos journalistes décryptent pour vous les enjeux stratégiques du Cameroun." 
                        },
                        { 
                          title: "Archives d'Exception", 
                          icon: Archive, 
                          color: "#0A8A43",
                          text: "Une collection numérique unique remontant à 1974. Revivez l'histoire du pays à travers ses éditions originales archivées." 
                        },
                        { 
                          title: "Confort Numérique", 
                          icon: Smartphone, 
                          color: "#1FA9E1",
                          text: "Une expérience de lecture optimisée sur tous vos écrans. Emportez votre quotidien partout, même en déplacement." 
                        }
                     ].map((feature, idx) => (
                        <div key={idx} className="flex flex-col items-center text-center px-4">
                           <div className="w-20 h-20 rounded-[2.5rem] flex items-center justify-center mb-8 rotate-3 hover:rotate-6 transition-transform shadow-xl" style={{ backgroundColor: feature.color + "12" }}>
                              <feature.icon className="w-10 h-10" style={{ color: feature.color }} />
                           </div>
                           <h3 className="text-2xl font-black text-[#1D2939] mb-4 uppercase tracking-tighter">{feature.title}</h3>
                           <p className="text-[#667085] leading-relaxed text-sm lg:text-base font-medium">
                              {feature.text}
                           </p>
                        </div>
                     ))}
                  </div>
                  
                  <div className="mt-20 p-8 bg-[#F8F9FA] rounded-[3rem] border border-gray-100 flex flex-col lg:flex-row items-center justify-between gap-8">
                     <div className="flex items-center gap-6">
                        <div className="w-16 h-16 rounded-2xl bg-white shadow-sm flex items-center justify-center">
                           <ShieldCheck className="w-8 h-8 text-[#0A8A43]" />
                        </div>
                        <div>
                           <p className="text-xl font-black text-[#1D2939]">Transaction 100% Sécurisée</p>
                           <p className="text-sm text-[#667085]">Protocoles SSL et validation par SMS pour tous vos paiements.</p>
                        </div>
                     </div>
                     <div className="flex items-center gap-4 grayscale opacity-40">
                         <div className="px-2 py-1 bg-white rounded border border-gray-100 shadow-sm text-[10px] font-black tracking-widest text-[#1D2939]">VISA</div>
                         <div className="px-2 py-1 bg-white rounded border border-gray-100 shadow-sm text-[10px] font-black tracking-widest text-[#1D2939]">OM</div>
                         <div className="px-2 py-1 bg-white rounded border border-gray-100 shadow-sm text-[10px] font-black tracking-widest text-[#1D2939]">MTN</div>
                         <div className="px-2 py-1 bg-white rounded border border-gray-100 shadow-sm text-[10px] font-black tracking-widest text-[#1D2939]">CB</div>
                     </div>
                  </div>
               </div>
            </section>

            <section className="py-20 bg-[#F8F9FA]">
              <div className="max-w-[980px] mx-auto px-4">
                <div className="text-center mb-10">
                  <h2 className="text-3xl font-black text-[#1D2939] mb-3 uppercase tracking-tighter">Questions frequentes</h2>
                  <p className="text-[#667085]">Les points essentiels avant de finaliser votre acces numerique.</p>
                </div>

                <div className="space-y-4">
                  {FAQ_ITEMS.map((item, index) => (
                    <div key={item.question} className="bg-white rounded-[2rem] border border-[#EAECF0] overflow-hidden">
                      <button
                        onClick={() => setOpenFaq(openFaq === index ? null : index)}
                        className="w-full px-6 py-5 flex items-center justify-between gap-4 text-left"
                      >
                        <span className="font-black text-[#1D2939]">{item.question}</span>
                        <ChevronDown className={`w-5 h-5 text-[#667085] transition-transform ${openFaq === index ? "rotate-180" : ""}`} />
                      </button>
                      <AnimatePresence>
                        {openFaq === index && (
                          <motion.div
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: "auto", opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            className="overflow-hidden"
                          >
                            <div className="px-6 pb-6 text-sm text-[#475467] leading-relaxed">{item.answer}</div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  ))}
                </div>
              </div>
            </section>
          </>
        )}

        {step === 2 && (
          <section className="max-w-[1040px] mx-auto px-4 py-20">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
              <div className="lg:col-span-7 bg-white rounded-[2.5rem] border border-[#EAECF0] p-10 shadow-[0_20px_60px_rgba(0,0,0,0.06)]">
                {!isUnitPurchase && (
                  <button onClick={() => goTo(1)} className="flex items-center gap-2 text-xs font-black text-[#0A8A43] uppercase tracking-widest mb-10 hover:underline">
                    <ArrowLeft className="w-4 h-4" /> Retour aux offres
                  </button>
                )}

                <div className="flex items-start gap-5 mb-10">
                  <div className="w-16 h-16 rounded-[1.5rem] flex items-center justify-center" style={{ backgroundColor: isUnitPurchase ? "#EFF8FF" : offer.bgLight }}>
                    {isUnitPurchase ? <BookOpen className="w-8 h-8 text-[#1FA9E1]" /> : <offer.icon className="w-8 h-8" style={{ color: offer.color }} />}
                  </div>
                  <div>
                    <p className="text-[10px] font-black uppercase tracking-[0.2em] text-[#0A8A43] mb-2">
                      {isUnitPurchase ? "Achat unitaire" : "Configuration de l'offre"}
                    </p>
                    <h2 className="text-3xl font-black text-[#1D2939]">
                      {isUnitPurchase ? selectedEdition?.num : offer.name}
                    </h2>
                    <p className="text-sm text-[#667085]">
                      {isUnitPurchase ? `${selectedEdition?.publication} • ${selectedEdition?.date}` : offer.tagline}
                    </p>
                  </div>
                </div>

                {!isUnitPurchase && (
                  <>
                    <h3 className="text-[11px] font-black uppercase tracking-[0.2em] text-[#667085] mb-5">Periode d'engagement</h3>
                    <div className="space-y-4 mb-10">
                      {availableDurations.map((duration) => {
                        const price = offer.pricing[duration.id] as number;
                        const isSelected = selectedDuration === duration.id;

                        return (
                          <button
                            key={duration.id}
                            onClick={() => setSelectedDuration(duration.id)}
                            className={`w-full flex items-center justify-between p-6 rounded-2xl border-2 transition-all ${
                              isSelected ? "border-[#0A8A43] bg-[#F0FFF4]" : "border-[#EAECF0] hover:border-[#D0D5DD]"
                            }`}
                          >
                            <div className="flex items-center gap-4 text-left">
                              <div className={`w-6 h-6 rounded-full border-2 flex items-center justify-center ${isSelected ? "border-[#0A8A43] bg-[#0A8A43]" : "border-[#D0D5DD]"}`}>
                                {isSelected && <Check className="w-4 h-4 text-white" />}
                              </div>
                              <div>
                                <p className="font-black text-[#1D2939] uppercase tracking-wide">{duration.label}</p>
                                <p className="text-xs text-[#667085]">{formatPrice(Math.round(price / duration.months))} FCFA / mois</p>
                              </div>
                            </div>
                            <div className="text-right">
                              <p className={`text-2xl font-black ${isSelected ? "text-[#0A8A43]" : "text-[#1D2939]"}`}>{formatPrice(price)} FCFA</p>
                              {duration.discount > 0 && <span className="text-[10px] font-black text-white bg-[#F21F26] px-2 py-1 rounded-lg">-{duration.discount}%</span>}
                            </div>
                          </button>
                        );
                      })}
                    </div>

                    {isTeamOffer && (
                      <div className="mb-10 p-6 rounded-[2rem] bg-[#F8F9FA] border border-[#EAECF0]">
                        <div className="flex items-center justify-between gap-6">
                          <div>
                            <p className="text-[10px] font-black uppercase tracking-[0.2em] text-[#667085] mb-2">Volume d'acces</p>
                            <h3 className="text-xl font-black text-[#1D2939]">Taille de l'equipe</h3>
                            <p className="text-sm text-[#475467]">Ajustez le nombre de comptes actifs a ouvrir.</p>
                          </div>
                          <div className="flex items-center gap-3">
                            <button type="button" onClick={() => setTeamSize((currentValue) => Math.max(2, currentValue - 1))} className="w-10 h-10 rounded-full bg-[#1D2939] text-white font-black">-</button>
                            <span className="text-3xl font-black text-[#1D2939] min-w-[50px] text-center">{teamSize}</span>
                            <button type="button" onClick={() => setTeamSize((currentValue) => Math.min(offer.maxUsers, currentValue + 1))} className="w-10 h-10 rounded-full bg-[#0A8A43] text-white font-black">+</button>
                          </div>
                        </div>
                      </div>
                    )}
                  </>
                )}

                {isUnitPurchase && selectedEdition && (
                  <div className="mb-10 p-6 rounded-[2rem] bg-[#F8F9FA] border border-[#EAECF0]">
                    <div className="flex items-center justify-between gap-4">
                      <div>
                        <p className="text-[10px] font-black uppercase tracking-[0.2em] text-[#667085] mb-2">Edition concernee</p>
                        <h3 className="text-xl font-black text-[#1D2939]">{selectedEdition.publication}</h3>
                        <p className="text-sm text-[#475467]">{selectedEdition.num} • {selectedEdition.pages} pages</p>
                      </div>
                      <div className="text-right">
                        <p className="text-[10px] font-black uppercase tracking-[0.2em] text-[#667085] mb-2">Montant</p>
                        <p className="text-2xl font-black text-[#0A8A43]">{formatPrice(selectedEdition.price)} FCFA</p>
                      </div>
                    </div>
                  </div>
                )}

                <button onClick={() => goTo(3)} className="w-full py-5 bg-[#0A8A43] text-white font-black text-xs tracking-widest rounded-2xl shadow-xl shadow-[#0A8A43]/20 uppercase hover:bg-[#066833] transition-colors">
                  Continuer ➔
                </button>
              </div>

              <div className="lg:col-span-5">
                <div className="bg-[#121826] rounded-[2.5rem] p-8 text-white shadow-[0_20px_60px_rgba(0,0,0,0.18)] sticky top-24">
                  <p className="text-[10px] font-black uppercase tracking-[0.2em] text-white/40 mb-6">Ce que vous activez</p>
                  <div className="flex items-start gap-4 mb-8">
                    <div className="w-12 h-12 rounded-xl bg-white/10 flex items-center justify-center">
                      {isUnitPurchase ? <BookOpen className="w-6 h-6 text-[#E8C21A]" /> : <offer.icon className="w-6 h-6 text-[#E8C21A]" />}
                    </div>
                    <div>
                      <h3 className="text-xl font-black">{isUnitPurchase ? selectedEdition?.num : offer.name}</h3>
                      <p className="text-sm text-white/60">{isUnitPurchase ? selectedEdition?.publication : offer.tagline}</p>
                    </div>
                  </div>

                  <div className="space-y-4 text-sm">
                    <div className="flex items-center justify-between">
                      <span className="text-white/50">Parcours</span>
                      <span className="font-black">{isUnitPurchase ? "Achat unitaire" : "Abonnement"}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-white/50">Montant</span>
                      <span className="font-black text-[#0A8A43]">{formatPrice(finalPrice)} FCFA</span>
                    </div>
                    {!isUnitPurchase && (
                      <div className="flex items-center justify-between">
                        <span className="text-white/50">Duree</span>
                        <span className="font-black">{getDurationLabel(selectedDuration)}</span>
                      </div>
                    )}
                    {isTeamOffer && !isUnitPurchase && (
                      <div className="flex items-center justify-between">
                        <span className="text-white/50">Utilisateurs</span>
                        <span className="font-black">{teamSize}</span>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </section>
        )}

        {step === 3 && (
          <section className="max-w-[1100px] mx-auto px-4 py-20">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
              <div className="lg:col-span-7 bg-white rounded-[2.5rem] border border-[#EAECF0] p-10 shadow-[0_20px_60px_rgba(0,0,0,0.06)]">
                <div className="flex items-start justify-between gap-6 mb-10">
                  <div>
                    <p className="text-[10px] font-black uppercase tracking-[0.2em] text-[#0A8A43] mb-3">Acces securise</p>
                    <h2 className="text-3xl font-black text-[#1D2939] mb-3">
                      {accountMode === "login" ? "Connecter votre compte existant" : "Creer votre espace de lecture"}
                    </h2>
                    <p className="text-sm text-[#667085] max-w-xl">
                      {accountMode === "login"
                        ? "Connectez-vous avec votre compte Cameroon Tribune pour rattacher cet achat ou cet abonnement a votre espace sans recreer de profil."
                        : isUnitPurchase
                          ? "Votre identite sert a rattacher l'edition achetee a votre bibliotheque personnelle."
                          : "Votre compte centralise vos factures, vos acces PDF et le suivi de votre abonnement."}
                    </p>
                  </div>
                  <div className="hidden sm:flex w-14 h-14 rounded-[1.25rem] bg-[#F0FFF4] items-center justify-center text-[#0A8A43]">
                    <Lock className="w-7 h-7" />
                  </div>
                </div>

                <div className="mb-8 inline-flex w-full sm:w-auto rounded-[1.5rem] bg-[#F8F9FA] p-1.5 border border-[#EAECF0]">
                  <button
                    type="button"
                    onClick={() => switchAccountMode("register")}
                    className={`flex-1 sm:flex-none px-5 py-3 rounded-[1.1rem] text-xs font-black uppercase tracking-widest transition-colors ${
                      accountMode === "register" ? "bg-white text-[#0A8A43] shadow-sm" : "text-[#667085] hover:text-[#1D2939]"
                    }`}
                  >
                    Creer un compte
                  </button>
                  <button
                    type="button"
                    onClick={() => switchAccountMode("login")}
                    className={`flex-1 sm:flex-none px-5 py-3 rounded-[1.1rem] text-xs font-black uppercase tracking-widest transition-colors ${
                      accountMode === "login" ? "bg-white text-[#0A8A43] shadow-sm" : "text-[#667085] hover:text-[#1D2939]"
                    }`}
                  >
                    J'ai deja un compte
                  </button>
                </div>

                <form onSubmit={submitAccount} className="space-y-6">
                  {accountMode === "register" ? (
                    <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-[10px] font-black uppercase tracking-widest text-[#667085] mb-2">Prenom</label>
                      <input type="text" required value={form.firstName} onChange={(e) => setForm((currentForm) => ({ ...currentForm, firstName: e.target.value }))} className="w-full p-4 bg-[#F8F9FA] rounded-xl border border-transparent focus:bg-white focus:border-[#0A8A43] outline-none transition-all text-sm" />
                    </div>
                    <div>
                      <label className="block text-[10px] font-black uppercase tracking-widest text-[#667085] mb-2">Nom</label>
                      <input type="text" required value={form.lastName} onChange={(e) => setForm((currentForm) => ({ ...currentForm, lastName: e.target.value }))} className="w-full p-4 bg-[#F8F9FA] rounded-xl border border-transparent focus:bg-white focus:border-[#0A8A43] outline-none transition-all text-sm" />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-[10px] font-black uppercase tracking-widest text-[#667085] mb-2">E-mail</label>
                      <input type="email" required value={form.email} onChange={(e) => setForm((currentForm) => ({ ...currentForm, email: e.target.value }))} className="w-full p-4 bg-[#F8F9FA] rounded-xl border border-transparent focus:bg-white focus:border-[#0A8A43] outline-none transition-all text-sm" />
                    </div>
                    <div>
                      <label className="block text-[10px] font-black uppercase tracking-widest text-[#667085] mb-2">Telephone</label>
                      <input type="tel" required value={form.phone} onChange={(e) => setForm((currentForm) => ({ ...currentForm, phone: e.target.value }))} className="w-full p-4 bg-[#F8F9FA] rounded-xl border border-transparent focus:bg-white focus:border-[#0A8A43] outline-none transition-all text-sm" />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[10px] font-black uppercase tracking-widest text-[#667085] mb-2">Mot de passe</label>
                    <div className="relative">
                      <input
                        type={showPassword ? "text" : "password"}
                        required
                        value={form.password}
                        onChange={(e) => setForm((currentForm) => ({ ...currentForm, password: e.target.value }))}
                        placeholder="Creez un mot de passe"
                        className="w-full p-4 pr-12 bg-[#F8F9FA] rounded-xl border border-transparent focus:bg-white focus:border-[#0A8A43] outline-none transition-all text-sm"
                      />
                      <button type="button" onClick={() => setShowPassword((currentValue) => !currentValue)} className="absolute right-4 top-1/2 -translate-y-1/2 text-[#667085] hover:text-[#1D2939]">
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  <label className="flex items-start gap-3 p-4 rounded-2xl bg-[#F8F9FA] border border-[#EAECF0]">
                    <input type="checkbox" checked={form.acceptTerms} onChange={(e) => setForm((currentForm) => ({ ...currentForm, acceptTerms: e.target.checked }))} className="mt-1" required />
                    <span className="text-sm text-[#475467]">
                      J'accepte les conditions d'utilisation et les notifications liees a l'activation, au renouvellement et a la facturation.
                    </span>
                  </label>
                    </>
                  ) : (
                    <>
                      <div className="p-5 rounded-[1.75rem] bg-[#F8F9FA] border border-[#EAECF0]">
                        <p className="text-[10px] font-black uppercase tracking-[0.2em] text-[#0A8A43] mb-2">Connexion existante</p>
                        <p className="text-sm text-[#475467] leading-relaxed">
                          Renseignez l'e-mail et le mot de passe de votre compte pour poursuivre directement vers le paiement. L'achat sera rattache a votre espace personnel.
                        </p>
                      </div>

                      <div>
                        <label className="block text-[10px] font-black uppercase tracking-widest text-[#667085] mb-2">E-mail</label>
                        <input
                          type="email"
                          required
                          value={loginForm.email}
                          onChange={(e) => setLoginForm((currentForm) => ({ ...currentForm, email: e.target.value }))}
                          className="w-full p-4 bg-[#F8F9FA] rounded-xl border border-transparent focus:bg-white focus:border-[#0A8A43] outline-none transition-all text-sm"
                        />
                      </div>

                      <div>
                        <div className="flex items-center justify-between mb-2">
                          <label className="block text-[10px] font-black uppercase tracking-widest text-[#667085]">Mot de passe</label>
                          <a href={forgotPasswordHref} className="text-xs font-bold text-[#0A8A43] hover:underline">
                            Mot de passe oublie ?
                          </a>
                        </div>
                        <div className="relative">
                          <input
                            type={showPassword ? "text" : "password"}
                            required
                            value={loginForm.password}
                            onChange={(e) => setLoginForm((currentForm) => ({ ...currentForm, password: e.target.value }))}
                            placeholder="Votre mot de passe"
                            className="w-full p-4 pr-12 bg-[#F8F9FA] rounded-xl border border-transparent focus:bg-white focus:border-[#0A8A43] outline-none transition-all text-sm"
                          />
                          <button type="button" onClick={() => setShowPassword((currentValue) => !currentValue)} className="absolute right-4 top-1/2 -translate-y-1/2 text-[#667085] hover:text-[#1D2939]">
                            {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                          </button>
                        </div>
                      </div>

                      <label className="flex items-center gap-3 p-4 rounded-2xl bg-[#F8F9FA] border border-[#EAECF0]">
                        <input
                          type="checkbox"
                          checked={loginForm.remember}
                          onChange={(e) => setLoginForm((currentForm) => ({ ...currentForm, remember: e.target.checked }))}
                        />
                        <span className="text-sm text-[#475467]">Rester connecte sur cet appareil pour retrouver rapidement vos editions.</span>
                      </label>
                    </>
                  )}

                  <button type="submit" className="w-full py-5 bg-[#1D2939] text-white font-black text-xs tracking-widest rounded-2xl hover:bg-black transition-colors uppercase">
                    {accountMode === "login" ? "Se connecter et continuer ->" : "Continuer vers le paiement ->"}
                  </button>
                </form>
              </div>

              <div className="lg:col-span-5">
                <div className="bg-[#1D2939] rounded-[2.5rem] p-8 text-white sticky top-24 shadow-[0_20px_60px_rgba(0,0,0,0.2)]">
                  <p className="text-[10px] font-black uppercase tracking-[0.2em] mb-8 text-white/40">Rappel de votre commande</p>

                  <div className="space-y-4 text-sm">
                    <div className="flex justify-between">
                      <span className="text-white/50">Produit</span>
                      <span className="font-black text-right">{isUnitPurchase ? selectedEdition?.num : offer.name}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-white/50">Compte</span>
                      <span className="font-black">{accountMode === "login" ? "Connexion existante" : "Creation de compte"}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-white/50">Montant</span>
                      <span className="font-black text-[#0A8A43]">{formatPrice(finalPrice)} FCFA</span>
                    </div>
                    {!isUnitPurchase && (
                      <div className="flex justify-between">
                        <span className="text-white/50">Duree</span>
                        <span className="font-black">{getDurationLabel(selectedDuration)}</span>
                      </div>
                    )}
                    {isTeamOffer && !isUnitPurchase && (
                      <div className="flex justify-between">
                        <span className="text-white/50">Utilisateurs</span>
                        <span className="font-black">{teamSize}</span>
                      </div>
                    )}
                  </div>

                  <div className="mt-8 pt-8 border-t border-white/10 space-y-3">
                    {[
                      accountMode === "login"
                        ? "Connexion de votre compte puis poursuite immediate du paiement"
                        : isUnitPurchase
                          ? "Edition ajoutee a votre bibliotheque"
                          : "Acces PDF et compte synchronises",
                      "Confirmation de paiement visible dans votre espace personnel",
                      "Parcours concu pour etre rapide et rassurant",
                    ].map((item) => (
                      <div key={item} className="flex items-start gap-3 text-sm">
                        <div className="w-5 h-5 rounded-full bg-[#0A8A43]/20 flex items-center justify-center flex-shrink-0 mt-0.5">
                          <Check className="w-3 h-3 text-[#0A8A43]" />
                        </div>
                        <span className="text-white/70">{item}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </section>
        )}

        {step === 4 && (
          <section className="max-w-[1100px] mx-auto px-4 py-20">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
              <div className="lg:col-span-7 bg-white rounded-[2.5rem] border border-[#EAECF0] p-10 shadow-[0_20px_60px_rgba(0,0,0,0.06)]">
                <h2 className="text-3xl font-black text-[#1D2939] mb-8 uppercase tracking-tight">Paiement & confirmation</h2>

                <div className="mb-8">
                  <label className="block text-[10px] font-black uppercase tracking-widest text-[#667085] mb-2">Code promotionnel</label>
                  <div className="flex flex-col sm:flex-row gap-3">
                    <div className="relative flex-1">
                      <Ticket className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-[#667085]" />
                      <input type="text" value={promoCode} onChange={(e) => setPromoCode(e.target.value)} placeholder="Entrez votre code" className="w-full pl-12 pr-4 py-4 bg-[#F8F9FA] rounded-xl border border-transparent focus:bg-white focus:border-[#0A8A43] outline-none transition-all text-sm uppercase font-black" />
                    </div>
                    <button type="button" onClick={applyPromo} className="px-6 py-4 bg-[#1D2939] text-white font-black text-xs rounded-xl hover:bg-black transition-colors">
                      Appliquer
                    </button>
                  </div>
                  {promoError && <p className="text-[#F04438] text-xs font-bold mt-2">{promoError}</p>}
                  {appliedDiscount > 0 && <p className="text-[#0A8A43] text-xs font-bold mt-2 flex items-center gap-2"><Percent className="w-3.5 h-3.5" /> Reduction de {appliedDiscount * 100}% appliquee</p>}
                </div>

                <div className="mb-8 p-6 bg-[#F8F9FA] rounded-[2rem] border border-[#EAECF0]">
                  <h3 className="text-lg font-black text-[#1D2939] mb-4 flex items-center gap-2">
                    <FileText className="w-5 h-5 text-[#0A8A43]" /> Recapitulatif de votre commande
                  </h3>
                  <ul className="space-y-2 text-sm text-[#1D2939]">
                    <li><span className="font-bold">Parcours :</span> {isUnitPurchase ? "Achat unitaire" : "Abonnement"}</li>
                    <li><span className="font-bold">Produit :</span> {isUnitPurchase ? `${selectedEdition?.publication} - ${selectedEdition?.num}` : offer.name}</li>
                    <li><span className="font-bold">Acces :</span> {isUnitPurchase ? "Une edition ajoutee a votre bibliotheque" : getDurationLabel(selectedDuration)}</li>
                    <li><span className="font-bold">Montant total :</span> <span className="text-[#0A8A43] font-black">{formatPrice(finalPrice)} FCFA</span></li>
                    {isTeamOffer && !isUnitPurchase && <li><span className="font-bold">Utilisateurs :</span> {teamSize}</li>}
                  </ul>
                </div>

                <form onSubmit={submitPayment}>
                  <div className="space-y-4 mb-8">
                    {paymentMethods.map((method) => {
                      const isSelected = paymentMethod === method.id;

                      return (
                        <button key={method.id} type="button" onClick={() => setPaymentMethod(method.id)} className={`w-full flex items-center justify-between p-5 rounded-2xl border-2 transition-all ${isSelected ? "border-[#0A8A43] bg-[#F0FFF4]" : "border-[#EAECF0] hover:border-[#D0D5DD]"}`}>
                          <div className="flex items-center gap-4">
                            <div className={`w-12 h-12 rounded-2xl flex items-center justify-center text-xs font-black ${isSelected ? "bg-[#0A8A43] text-white" : "bg-[#F8F9FA] text-[#1D2939]"}`}>
                              {method.icon}
                            </div>
                            <div className="text-left">
                              <p className="font-black text-[#1D2939] uppercase tracking-wide">{method.label}</p>
                              <p className="text-xs text-[#667085]">{method.hint}</p>
                            </div>
                          </div>
                          <div className={`w-6 h-6 rounded-full border-2 flex items-center justify-center ${isSelected ? "border-[#0A8A43] bg-[#0A8A43]" : "border-[#D0D5DD]"}`}>
                            {isSelected && <Check className="w-4 h-4 text-white" />}
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  <button type="submit" disabled={!paymentMethod || processing} className="w-full py-6 bg-[#066833] text-white font-black text-xs tracking-[0.2em] rounded-2xl shadow-xl shadow-[#0A8A43]/30 hover:bg-[#055A2C] transition-colors disabled:opacity-50 disabled:cursor-not-allowed uppercase">
                    {processing ? <span className="flex items-center justify-center gap-3"><Loader2 className="w-5 h-5 animate-spin" /> Traitement securise...</span> : isUnitPurchase ? "Valider l'achat securise ➔" : "Valider le paiement securise ➔"}
                  </button>
                </form>
              </div>

              <div className="lg:col-span-5">
                <div className="bg-[#1D2939] rounded-[2.5rem] p-8 text-white sticky top-24 shadow-[0_20px_60px_rgba(0,0,0,0.2)]">
                  <p className="text-[10px] font-black uppercase tracking-[0.2em] mb-8 text-white/40">Details de la commande</p>
                  <div className="flex items-start gap-4 mb-8">
                    <div className="w-14 h-14 rounded-2xl bg-white/10 flex items-center justify-center">
                      {isUnitPurchase ? <BookOpen className="w-7 h-7 text-[#E8C21A]" /> : <offer.icon className="w-7 h-7 text-[#E8C21A]" />}
                    </div>
                    <div>
                      <p className="font-black uppercase tracking-wide">{isUnitPurchase ? selectedEdition?.num : offer.name}</p>
                      <p className="text-sm text-white/60">{isUnitPurchase ? selectedEdition?.date : getDurationLabel(selectedDuration)}</p>
                    </div>
                  </div>

                  <div className="space-y-4 pt-8 border-t border-white/10">
                    <div className="flex justify-between text-sm"><span className="text-white/50">Prix de base</span><span className="font-black">{formatPrice(basePrice)} FCFA</span></div>
                    {discountAmount > 0 && <div className="flex justify-between text-sm text-[#E8C21A]"><span>Reduction</span><span className="font-black">-{formatPrice(discountAmount)} FCFA</span></div>}
                    <div className="flex justify-between text-sm"><span className="text-white/50">Frais de service</span><span className="font-black">Offerts</span></div>
                    <div className="flex justify-between py-6 border-t border-white/10 mt-4"><span className="text-xl font-black uppercase tracking-wide">Total</span><span className="text-3xl font-black text-[#0A8A43]">{formatPrice(finalPrice)} FCFA</span></div>
                  </div>

                  <div className="mt-8 p-5 bg-white/5 rounded-[1.5rem] border border-white/10 flex items-start gap-4">
                    <ShieldCheck className="w-8 h-8 text-[#0A8A43] flex-shrink-0" />
                    <div>
                      <p className="text-sm font-black uppercase tracking-wide">Paiement protege</p>
                      <p className="text-xs text-white/55 leading-relaxed mt-2">
                        Le tunnel conserve une trace de transaction dans votre espace personnel et met a jour l'acces des validation.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>
        )}

        {step === 5 && (
          <section className="max-w-[760px] mx-auto px-4 py-24 text-center">
            <Toast message={isUnitPurchase ? "Votre edition achetee est prete. Ouverture en cours..." : "Votre acces PDF est active. Redirection en cours..."} />
            <AutoRedirect to={successRedirectTo} delay={3000} />

            <motion.div initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="bg-white rounded-[3rem] p-12 lg:p-16 shadow-[0_20px_60px_rgba(0,0,0,0.08)] border border-[#EAECF0]">
              <div className="w-24 h-24 bg-[#ECFDF3] rounded-[2rem] flex items-center justify-center mx-auto mb-8">
                <CheckCircle2 className="w-12 h-12 text-[#0A8A43]" />
              </div>
              <h2 className="text-4xl font-black text-[#1D2939] mb-4 uppercase tracking-tighter">Acces confirme</h2>
              <p className="text-lg text-[#667085] mb-10 max-w-xl mx-auto">
                {isUnitPurchase ? "Votre achat unitaire est confirme. L'edition est desormais disponible dans votre bibliotheque personnelle." : "Votre abonnement est actif. Vous pouvez desormais acceder au kiosque numerique et gerer votre offre depuis votre espace personnel."}
              </p>

              <div className="bg-[#F8F9FA] rounded-[2rem] p-6 mb-10 text-left border border-[#EAECF0]">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <p className="text-[10px] font-black uppercase text-[#98A2B3] tracking-widest mb-1">Transaction</p>
                    <p className="text-sm font-black text-[#1D2939]">{transactionId}</p>
                  </div>
                  <div>
                    <p className="text-[10px] font-black uppercase text-[#98A2B3] tracking-widest mb-1">Date d'activation</p>
                    <p className="text-sm font-black text-[#1D2939]">{activationDate}</p>
                  </div>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-4 justify-center">
                <Link href={successRedirectTo} className="px-10 py-5 bg-[#0A8A43] text-white font-black text-xs tracking-widest rounded-2xl shadow-xl shadow-[#0A8A43]/20 uppercase">
                  {isUnitPurchase ? "Ouvrir mon edition" : "Acceder au kiosque"}
                </Link>
                <a href={accountHref} className="px-10 py-5 bg-[#1D2939] text-white font-black text-xs tracking-widest rounded-2xl uppercase">
                  Mon compte
                </a>
              </div>

              <div className="mt-8 text-xs text-[#667085]">Redirection automatique dans 3 secondes...</div>
            </motion.div>
          </section>
        )}

        <section className="py-20 bg-[#F8F9FA]">
          <div className="max-w-[1180px] mx-auto px-4 lg:px-8">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              {[
                { icon: ShieldCheck, title: "Parcours lisible", text: "Offre, compte, paiement puis acces: chaque etape est isolee pour reduire la friction." },
                { icon: Users, title: "Comptes relies", text: "Votre espace personnel, vos factures et votre bibliotheque sont synchronises apres activation." },
                { icon: HelpCircle, title: "Suivi immediat", text: "Le statut d'acces et les informations de transaction sont visibles des la fin du tunnel." },
              ].map((item) => (
                <div key={item.title} className="bg-white rounded-[2rem] border border-[#EAECF0] p-8">
                  <div className="w-14 h-14 rounded-[1.25rem] bg-[#F0FFF4] flex items-center justify-center mb-5">
                    <item.icon className="w-7 h-7 text-[#0A8A43]" />
                  </div>
                  <h3 className="text-xl font-black text-[#1D2939] mb-3">{item.title}</h3>
                  <p className="text-sm text-[#475467] leading-relaxed">{item.text}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
