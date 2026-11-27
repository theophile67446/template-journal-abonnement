"use client";

import { use, useState, useEffect, useMemo } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useApp } from "@/contexts/AppContext";
import { CheckCircle2, CreditCard, Loader2, ArrowLeft, ShieldCheck } from "lucide-react";

const PAYMENT_METHODS_ALL = [
  {
    id: "om",
    name: "Orange Money",
    logoUri: "/images/operators/om.png",
    color: "#ff7900",
    flag: "paymentOrangeMoneyEnabled" as const,
  },
  {
    id: "momo",
    name: "MTN MoMo",
    logoUri: "/images/operators/momo.png",
    color: "#ffcc00",
    flag: "paymentMtnMomoEnabled" as const,
  },
  {
    id: "card",
    name: "Carte Bancaire",
    logoUri: "/images/operators/card.webp",
    icon: CreditCard,
    color: "#1e3a8a",
    flag: "paymentCreditCardEnabled" as const,
  }
];

export default function PaymentPage({ params }: { params: Promise<{ editionId: string }> }) {
  const router = useRouter();
  const { editionId } = use(params);
  const { editions, settings } = useApp();

  const PAYMENT_METHODS = useMemo(
    () => PAYMENT_METHODS_ALL.filter((m) => settings?.[m.flag] !== false),
    [settings]
  );

  const [edition, setEdition] = useState<any>(null);
  const [method, setMethod] = useState<string>("om");
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  // Form states
  const [phone, setPhone] = useState("");
  const [cardNumber, setCardNumber] = useState("");
  const [cardExpiry, setCardExpiry] = useState("");
  const [cardCvv, setCardCvv] = useState("");

  useEffect(() => {
    if (editions && editionId) {
      const eq = editions.find(e => e.id.toString() === editionId.toString());
      if (eq) setEdition(eq);
    }
  }, [editions, editionId]);

  // Si la méthode active est désactivée par l'admin, basculer sur la première disponible.
  useEffect(() => {
    if (PAYMENT_METHODS.length === 0) return;
    if (!PAYMENT_METHODS.some((m) => m.id === method)) {
      setMethod(PAYMENT_METHODS[0].id);
    }
  }, [PAYMENT_METHODS, method]);

  const handlePay = () => {
    if (method === "om" || method === "momo") {
      if (phone.length < 9) return alert("Numéro de téléphone invalide");
    } else {
      if (cardNumber.length < 16) return alert("Numéro de carte invalide");
      if (cardExpiry.length < 5) return alert("Date d'expiration invalide");
      if (cardCvv.length < 3) return alert("CVV invalide");
    }

    setLoading(true);
    setTimeout(() => {
      setLoading(false);
      setSuccess(true);
    }, 3000);
  };

  if (!edition && !success) {
    return (
      <div className="flex flex-col h-[70vh] items-center justify-center gap-4">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
        <p className="text-sm font-medium text-muted-foreground">Préparation de votre paiement...</p>
      </div>
    );
  }

  if (success) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center py-12 px-4">
        <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }}>
          <Card className="max-w-md w-full text-center p-12 shadow-2xl shadow-emerald-500/10 border-none rounded-[2.5rem] bg-white">
            <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: 0.2, type: "spring", stiffness: 200 }}>
              <div className="mx-auto h-28 w-28 bg-emerald-50 rounded-full flex items-center justify-center mb-8">
                <CheckCircle2 className="h-14 w-14 text-emerald-500" />
              </div>
            </motion.div>
            <h2 className="text-4xl font-black text-slate-900 mb-4 tracking-tight">C'est fait !</h2>
            <p className="text-slate-500 mb-10 text-lg leading-relaxed px-4">
              Votre paiement pour <span className="text-slate-900 font-bold">"{edition?.title}"</span> a été validé. Bonne lecture !
            </p>
            <div className="space-y-3">
              <Button onClick={() => router.push("/espace-abonne/kiosque")} className="bg-emerald-600 hover:bg-emerald-700 w-full font-bold h-16 rounded-2xl text-lg shadow-xl shadow-emerald-200 border-none">
                Ouvrir l'édition
              </Button>
              <Button variant="ghost" onClick={() => router.push("/espace-abonne")} className="text-slate-400 font-bold hover:text-emerald-600 transition-colors">
                Retourner à l'accueil
              </Button>
            </div>
          </Card>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#fafaf9]">
      {/* ── Header ── */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 flex items-center justify-between">
        <button onClick={() => router.back()} className="flex items-center text-sm font-black text-slate-400 hover:text-primary transition-all group">
          <div className="w-10 h-10 rounded-full bg-white shadow-sm flex items-center justify-center mr-4 group-hover:scale-110 transition-transform">
            <ArrowLeft className="h-5 w-5" />
          </div>
          RETOUR AU KIOSQUE
        </button>
        <div className="flex items-center gap-2 text-slate-400 font-bold text-xs uppercase tracking-[0.2em]">
          <ShieldCheck className="h-4 w-4 text-emerald-500" /> TRANSACTION SÉCURISÉE
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-16 sm:pb-20">
        <div className="flex flex-col lg:flex-row gap-8 lg:gap-12 items-start">
          
          {/* ── Left Column: Payment Process ── */}
          <div className="flex-1 w-full order-2 lg:order-1">
            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black mb-4 text-slate-900 tracking-tighter">
              Finalisez votre achat
            </h1>
            <p className="text-slate-500 mb-12 text-lg font-medium max-w-xl">
              Choisissez votre moyen de paiement sécurisé pour accéder instantanément à votre édition numérique.
            </p>
            
            <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }}>
              <h3 className="text-xl font-black mb-6 text-slate-900 flex items-center uppercase tracking-widest text-[12px]">
                <span className="w-8 h-8 rounded-xl bg-primary text-white text-[14px] flex items-center justify-center mr-4 shadow-lg shadow-primary/30 font-black">1</span>
                Moyen de paiement
              </h3>
              
              <div className={`grid gap-3 sm:gap-6 mb-10 sm:mb-12 ${PAYMENT_METHODS.length === 1 ? "grid-cols-1" : PAYMENT_METHODS.length === 2 ? "grid-cols-2" : "grid-cols-3"}`}>
                {PAYMENT_METHODS.map(pm => {
                  const isActive = method === pm.id;
                  return (
                    <button
                      key={pm.id}
                      onClick={() => setMethod(pm.id)}
                      className={`group relative flex flex-col items-center justify-center p-2 sm:p-4 rounded-2xl sm:rounded-[2rem] border transition-all duration-300 ${
                        isActive 
                          ? "bg-white shadow-2xl shadow-slate-200 ring-1 ring-slate-100" 
                          : "border-transparent bg-slate-100/50 hover:bg-white hover:border-slate-200"
                      }`}
                      style={isActive ? { borderColor: pm.color } : {}}
                    >
                      <div className="relative h-8 w-8 sm:h-10 sm:w-10 mb-2 sm:mb-3 drop-shadow-sm transition-transform group-hover:scale-110">
                        <img src={pm.logoUri} alt={pm.name} className="w-full h-full object-contain" />
                      </div>
                      <span className={`text-[11px] sm:text-[13px] font-black tracking-tighter ${isActive ? "" : "text-slate-400"}`} style={isActive ? { color: pm.color } : {}}>
                        {pm.name}
                      </span>
                      {isActive && (
                        <motion.div 
                          initial={{ scale: 0 }} animate={{ scale: 1 }}
                          className="absolute -top-3 -right-3 w-8 h-8 rounded-full flex items-center justify-center text-white border-4 border-white shadow-xl"
                          style={{ backgroundColor: pm.color }}
                        >
                          <CheckCircle2 className="h-4 w-4" />
                        </motion.div>
                      )}
                    </button>
                  );
                })}
              </div>
            </motion.div>

            <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
              <h3 className="text-xl font-black mb-6 text-slate-900 flex items-center uppercase tracking-widest text-[12px]">
                <span className="w-8 h-8 rounded-xl bg-primary text-white text-[14px] flex items-center justify-center mr-4 shadow-lg shadow-primary/30 font-black">2</span>
                Informations {method === "card" ? "Bancaires" : "Mobile Money"}
              </h3>
              
              <div className="bg-white p-6 sm:p-10 rounded-2xl sm:rounded-[2.5rem] shadow-xl shadow-slate-200/50 mb-10 sm:mb-12 border border-slate-100">
                {(method === "om" || method === "momo") ? (
                  <div className="space-y-6">
                    <div>
                      <label className="block text-[11px] font-black uppercase tracking-[0.2em] mb-4 text-slate-400">Numéro de téléphone affilié</label>
                      <div className="flex bg-slate-50 border-2 border-slate-100 rounded-xl overflow-hidden focus-within:bg-white focus-within:border-primary focus-within:ring-4 focus-within:ring-primary/5 transition-all">
                        <div className="bg-slate-100 px-5 py-3 text-slate-900 font-bold border-r border-slate-200 flex items-center text-sm">
                          <img 
                            src="https://flagcdn.com/w40/cm.png" 
                            alt="CM" 
                            style={{ width: 22, height: 14 }} 
                            className="mr-2 rounded-sm shadow-sm" 
                          />
                          +237
                        </div>
                        <input 
                          type="text" 
                          placeholder="6XX XX XX XX"
                          className="flex-1 px-5 py-3 bg-transparent outline-none font-bold text-base text-slate-900 tracking-wider placeholder:text-slate-300"
                          value={phone}
                          onChange={e => setPhone(e.target.value.replace(/[^0-9]/g, ''))}
                          maxLength={9}
                        />
                      </div>
                    </div>
                    <div className="p-5 bg-blue-50/50 rounded-2xl border border-blue-100 flex items-center">
                      <div className="w-6 h-6 rounded-full bg-blue-500 flex items-center justify-center mr-4 shrink-0">
                        <CheckCircle2 className="h-3 w-3 text-white" />
                      </div>
                      <p className="text-[13px] text-blue-700 font-bold leading-snug">
                        Une invitation de confirmation apparaîtra sur votre mobile {method === "om" ? "Orange" : "MTN"} dès validation.
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-8">
                    <div>
                      <label className="block text-[11px] font-black uppercase tracking-[0.2em] mb-4 text-slate-400">Numéro de la carte</label>
                      <div className="relative">
                        <input 
                          type="text" 
                          placeholder="0000 0000 0000 0000"
                          className="w-full bg-slate-50 border-2 border-slate-100 rounded-xl px-5 py-3 outline-none font-bold text-base tracking-wider text-slate-900 focus:bg-white focus:border-primary focus:ring-4 focus:ring-primary/5 transition-all pl-14 placeholder:text-slate-300"
                          value={cardNumber}
                          onChange={e => setCardNumber(e.target.value.replace(/[^0-9\s]/g, '').replace(/(.{4})/g, '$1 ').trim())}
                          maxLength={19}
                        />
                        <CreditCard className="absolute left-5 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-300" />
                      </div>
                    </div>
                    
                    <div className="flex gap-8">
                      <div className="flex-[2]">
                        <label className="block text-[11px] font-black uppercase tracking-[0.2em] mb-4 text-slate-400">Expiration</label>
                        <input 
                          type="text" 
                          placeholder="MM / YY"
                          className="w-full bg-slate-50 border-2 border-slate-100 rounded-xl px-5 py-3 outline-none font-bold text-base text-center tracking-wider text-slate-900 focus:bg-white focus:border-primary focus:ring-4 focus:ring-primary/5 transition-all placeholder:text-slate-300"
                          value={cardExpiry}
                          onChange={e => {
                            let val = e.target.value.replace(/[^0-9/]/g, '');
                            if (val.length === 2 && !val.includes('/')) val += '/';
                            setCardExpiry(val);
                          }}
                          maxLength={5}
                        />
                      </div>
                      <div className="flex-1">
                        <label className="block text-[11px] font-black uppercase tracking-[0.2em] mb-4 text-slate-400">CVV</label>
                        <input 
                          type="password" 
                          placeholder="•••"
                          className="w-full bg-slate-50 border-2 border-slate-100 rounded-xl px-5 py-3 outline-none font-bold text-base text-center tracking-widest text-slate-900 focus:bg-white focus:border-primary focus:ring-4 focus:ring-primary/5 transition-all placeholder:text-slate-300"
                          value={cardCvv}
                          onChange={e => setCardCvv(e.target.value.replace(/[^0-9]/g, ''))}
                          maxLength={4}
                        />
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </motion.div>

            <Button 
              onClick={handlePay} 
              disabled={loading} 
              className="w-full h-12 sm:h-14 text-sm sm:text-base font-bold rounded-xl sm:rounded-2xl shadow-lg shadow-primary/20 hover:shadow-primary/30 transition-all active:scale-[0.98] bg-primary border-none text-white tracking-tight"
            >
              {loading ? (
                <div className="flex items-center gap-3">
                  <Loader2 className="h-5 w-5 animate-spin" />
                  <span>Validation Sécurisée...</span>
                </div>
              ) : (
                `PROCÉDER AU PAIEMENT (${edition?.price || 500} FCFA)`
              )}
            </Button>
            
            <div className="mt-8 flex items-center justify-center gap-6 opacity-40">
              <div className="h-px bg-slate-300 flex-1" />
              <div className="text-[10px] font-black uppercase tracking-[0.3em] text-slate-500 whitespace-nowrap">Certifié PCI-DSS Level 1</div>
              <div className="h-px bg-slate-300 flex-1" />
            </div>
          </div>

          {/* ── Right Column: Order Sidebar ── */}
          <div className="w-full lg:w-[400px] order-1 lg:order-2 lg:sticky lg:top-12">
            <div className="bg-white rounded-2xl sm:rounded-[2.5rem] p-6 sm:p-10 shadow-xl shadow-slate-200/50 border border-slate-100 overflow-hidden relative">
              
              <h2 className="text-sm font-black tracking-[0.3em] uppercase text-primary mb-8 sm:mb-10">Votre Commande</h2>
              
              <div className="flex gap-5 sm:gap-6 mb-10 sm:mb-12">
                <div className="relative h-36 sm:h-40 w-24 sm:w-28 rounded-2xl overflow-hidden shadow-lg shadow-slate-200 shrink-0 border border-slate-100">
                  <img 
                    src={edition?.cover || "/images/ct-placeholder.jpg"} 
                    alt={edition?.title} 
                    className="w-full h-full object-cover rounded-2xl"
                  />
                </div>
                <div className="pt-2 sm:pt-4">
                  <h3 className="text-lg sm:text-xl font-black leading-tight mb-2 tracking-tight text-slate-900">{edition?.title || "Edition CT"}</h3>
                  <p className="text-sm text-slate-400 font-bold mb-4">{edition?.date || "—"}</p>
                  <div className="inline-flex items-center px-3 py-1 bg-slate-100 text-slate-600 text-[10px] font-black rounded-full uppercase tracking-widest border border-slate-200">
                    EDITION NUMÉRIQUE
                  </div>
                </div>
              </div>

              <div className="space-y-5 sm:space-y-6 mb-10 sm:mb-12">
                <div className="flex justify-between text-sm font-bold text-slate-400">
                  <span>Pendant 24h</span>
                  <span className="text-slate-900">Accès Illimité</span>
                </div>
                <div className="flex justify-between text-sm font-bold text-slate-400">
                  <span>Support Audio</span>
                  <span className="text-slate-900">Inclus</span>
                </div>
                <div className="h-px bg-slate-100 w-full" />
                <div className="flex justify-between items-end pt-4">
                  <div className="space-y-1">
                    <span className="text-[10px] font-black text-primary uppercase tracking-[0.3em]">Total Tax Inc.</span>
                    <div className="text-4xl sm:text-5xl font-black text-slate-900 tracking-tighter">
                      {edition?.price || 500} <span className="text-lg sm:text-xl font-medium text-slate-400">FCFA</span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="p-5 sm:p-6 bg-slate-50 rounded-2xl sm:rounded-3xl border border-slate-100">
                <p className="text-xs text-slate-500 font-bold leading-relaxed">
                  L'accès à votre édition commence dès la validation du paiement. Retrouvez-la dans votre bibliothèque numérique.
                </p>
              </div>
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}